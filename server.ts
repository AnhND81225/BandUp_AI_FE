import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "1mb" }));

// M0: disable anonymous paid-provider routes until authenticated Java cutover.
app.all("/api/ai/*", (_req, res) => {
  res.status(410).type("application/problem+json").json({
    type: "about:blank", title: "Legacy AI endpoint disabled", status: 410,
  });
});

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error(
      "GEMINI_API_KEY is not configured. Please check Settings > Secrets."
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function handleApiError(res: express.Response, error: unknown) {
  const statusCode =
    typeof error === "object" && error !== null && "statusCode" in error
      ? Number((error as { statusCode?: number }).statusCode) || 500
      : 500;
  const message =
    error instanceof Error ? error.message : "Unexpected Gemini API error.";
  res.status(statusCode).json({ error: message });
}

app.post("/api/ai/coach", async (req, res) => {
  try {
    const { context, question, learnerProfile } = req.body as {
      context?: string;
      question?: string;
      learnerProfile?: Record<string, unknown>;
    };
    if (!question || !question.trim()) {
      res.status(400).json({ error: "Please enter a question for AI Coach." });
      return;
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Context screen: ${context ?? "Today's Plan"}
Learner profile: ${JSON.stringify(learnerProfile ?? {})}
Learner question: ${question.trim()}`,
      config: {
        systemInstruction:
          "You are BandUp AI Coach, a concise, supportive IELTS Academic tutor. Answer in 2-4 crisp, actionable sentences tailored to the learner's current IELTS target band and recent Mistake DNA patterns. Never invent fake test scores; clearly label estimates.",
      },
    });

    res.json({ reply: response.text ?? "Focus on replacing mechanical linkers with natural concession clauses." });
  } catch (error) {
    handleApiError(res, error);
  }
});

app.post("/api/ai/writing-check", async (req, res) => {
  try {
    const { prompt, essay, targetBand, taskType } = req.body as {
      prompt?: string;
      essay?: string;
      targetBand?: string;
      taskType?: number;
    };
    if (!essay || !essay.trim()) {
      res.status(400).json({ error: "Essay text cannot be empty." });
      return;
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Target Band: ${targetBand ?? "7.5"}
Task ${taskType === 1 ? 1 : 2} Prompt: ${prompt ?? ""}
Learner Essay:
${essay}`,
      config: {
        systemInstruction:
          `You are an IELTS Academic Writing Task ${taskType === 1 ? 1 : 2} coach using guided self-correction. Evaluate the draft across the 4 IELTS criteria (${taskType === 1 ? "Task Achievement: accurate data comparisons and a clear overview, minimum 150 words" : "Task Response: a clear position and developed arguments, minimum 250 words"}, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy). Return the task criterion in the taskResponse field. Provide realistic estimated practice bands (0.5 increments), concise criterion notes, and 2-3 specific guided self-correction hints.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            estimatedBand: { type: Type.STRING },
            summary: { type: Type.STRING },
            taskResponse: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.STRING },
                why: { type: Type.STRING },
                how: { type: Type.STRING },
              },
              required: ["score", "why", "how"],
            },
            coherence: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.STRING },
                why: { type: Type.STRING },
                how: { type: Type.STRING },
              },
              required: ["score", "why", "how"],
            },
            lexical: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.STRING },
                why: { type: Type.STRING },
                how: { type: Type.STRING },
              },
              required: ["score", "why", "how"],
            },
            grammar: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.STRING },
                why: { type: Type.STRING },
                how: { type: Type.STRING },
              },
              required: ["score", "why", "how"],
            },
            issues: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  criterion: { type: Type.STRING },
                  paragraph: { type: Type.STRING },
                  excerpt: { type: Type.STRING },
                  hint1: { type: Type.STRING },
                  hint2: { type: Type.STRING },
                  findText: { type: Type.STRING },
                  replaceText: { type: Type.STRING },
                },
                required: ["criterion", "paragraph", "excerpt", "hint1", "hint2"],
              },
            },
          },
          required: [
            "estimatedBand",
            "summary",
            "taskResponse",
            "coherence",
            "lexical",
            "grammar",
            "issues",
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? "{}").trim());
    res.json(parsed);
  } catch (error) {
    handleApiError(res, error);
  }
});

app.post("/api/ai/speaking-reply", async (req, res) => {
  try {
    const { part, cueCard, learnerTurn, mode } = req.body as {
      part?: string;
      cueCard?: string;
      learnerTurn?: string;
      mode?: string;
    };
    if (!learnerTurn || !learnerTurn.trim()) {
      res.status(400).json({ error: "Please provide a spoken or typed response." });
      return;
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Part: ${part ?? "Part 2"}
Mode: ${mode ?? "guided"}
Prompt: ${cueCard ?? ""}
Candidate response: ${learnerTurn}`,
      config: {
        systemInstruction:
          "You are Oliver, a friendly British IELTS Speaking Examiner. Respond naturally with one realistic examiner follow-up question and concise lexical/pronunciation feedback.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            examinerReply: { type: Type.STRING },
            strengthTag: { type: Type.STRING },
            coachTip: { type: Type.STRING },
          },
          required: ["examinerReply", "strengthTag", "coachTip"],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? "{}").trim());
    res.json(parsed);
  } catch (error) {
    handleApiError(res, error);
  }
});

app.post("/api/ai/revision-check", async (req, res) => {
  try {
    const { original, revision, goal } = req.body as {
      original?: string;
      revision?: string;
      goal?: string;
    };
    if (!revision || !revision.trim()) {
      res.status(400).json({ error: "Please enter a revision first." });
      return;
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Goal: ${goal ?? "Natural concession without mechanical linkers"}
Original: ${original ?? ""}
Learner revision: ${revision}`,
      config: {
        systemInstruction:
          "Evaluate the learner's IELTS sentence revision in 1-2 encouraging, specific sentences.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            passed: { type: Type.BOOLEAN },
            title: { type: Type.STRING },
            feedback: { type: Type.STRING },
          },
          required: ["passed", "title", "feedback"],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? "{}").trim());
    res.json(parsed);
  } catch (error) {
    handleApiError(res, error);
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== "production") {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BandUp AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
