import { sessionSignal } from "../../services/api";
import { useEffect, useState } from "react";
import { DEFAULT_ESSAY_V1 } from "../../data/mockCurriculum";
import { useSavedDraft } from "../../hooks/useSavedDraft";
import { WRITING_TASKS, TASK1_TRANSPORT_DATA } from "../../data/writingTasks";
import { WritingIssue } from "../../types/bandup";
import { usePrototypeStore } from "../../store/usePrototypeStore";

export function WritingStudioView() {
  const {
    profile,
    navigate,
    route,
    essayDraft: task2Draft,
    setEssayDraft: setTask2Draft,
    draftSaveStatus: task2SaveStatus,
    writingIssues: task2Issues,
    setWritingIssues: setTask2Issues,
    setAssessment,
  } = usePrototypeStore();

  const isTask1 = route === "writing-task1";
  const task = isTask1 ? WRITING_TASKS.task1 : WRITING_TASKS.task2;
  const task1Draft = useSavedDraft("bandup_draft_task1_v1", "");
  const [task1Issues, setTask1Issues] = useState<WritingIssue[]>([]);
  const essayDraft = isTask1 ? task1Draft.text : task2Draft;
  const setEssayDraft = isTask1 ? task1Draft.setText : setTask2Draft;
  const saveStatus = isTask1 ? task1Draft.saveStatus : task2SaveStatus;
  const writingIssues = isTask1 ? task1Issues : task2Issues;
  const setWritingIssues = isTask1 ? setTask1Issues : setTask2Issues;

  const [revision, setRevision] = useState<"v2" | "v1">("v2");
  const [pinnedIdeas, setPinnedIdeas] = useState<string[]>([task.ideas[0]]);
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(task.minutes * 60);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [checkSuccess, setCheckSuccess] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const activeText = revision === "v2" ? essayDraft : DEFAULT_ESSAY_V1;
  const wordCount = activeText.trim().split(/\s+/).filter(Boolean).length;

  const toggleIdea = (idea: string) => {
    setPinnedIdeas((prev) =>
      prev.includes(idea) ? prev.filter((i) => i !== idea) : [...prev, idea],
    );
  };

  const handleApplyFix = (issueId: string, findText?: string, replaceText?: string) => {
    if (!findText || !replaceText) return;
    if (revision !== "v2") setRevision("v2");
    if (essayDraft.includes(findText)) {
      setEssayDraft(essayDraft.replace(findText, replaceText));
    }
    setWritingIssues((prev) =>
      prev.map((iss) => (iss.id === issueId ? { ...iss, resolved: true } : iss)),
    );
  };

  const handleCheckDraft = async () => {
    if (!activeText.trim()) {
      setCheckError("Write a draft before requesting feedback.");
      return;
    }
    setChecking(true);
    setCheckError(null);
    setCheckSuccess(null);
    try {
      const res = await fetch("/api/ai/writing-check", {
        signal: sessionSignal(),
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt:
            task.prompt +
            (isTask1
              ? " Data: Car 60% to 45%, Bus 20% to 25%, Rail 15% to 20%, Bicycle 5% to 10% (2010 to 2020)."
              : ""),
          taskType: task.number,
          essay: activeText,
          targetBand: profile.targetBand,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to evaluate essay right now.");
      }

      if (Array.isArray(data.issues)) {
        setWritingIssues(
          data.issues.map(
            (
              iss: {
                criterion: string;
                paragraph: string;
                excerpt: string;
                hint1: string;
                hint2: string;
                findText?: string;
                replaceText?: string;
              },
              idx: number,
            ) => ({
              id: `ai-iss-${idx}`,
              criterion: iss.criterion,
              paragraph: iss.paragraph,
              excerpt: iss.excerpt,
              hint1: iss.hint1,
              hint2: iss.hint2,
              findText: iss.findText,
              replaceText: iss.replaceText,
            }),
          ),
        );
      }

      setAssessment({
        estimatedBand: data.estimatedBand || "6.5",
        summary: data.summary || "Draft evaluated across all 4 IELTS criteria.",
        essayText: activeText,
        title: task.title,
        criteria: {
          tr: {
            key: "tr",
            label: isTask1 ? "Task Achievement" : "Task Response",
            score: data.taskResponse?.score || "7.0",
            why: data.taskResponse?.why || "",
            how: data.taskResponse?.how || "",
          },
          cc: {
            key: "cc",
            label: "Coherence & Cohesion",
            score: data.coherence?.score || "6.0",
            why: data.coherence?.why || "",
            how: data.coherence?.how || "",
          },
          lr: {
            key: "lr",
            label: "Lexical Resource",
            score: data.lexical?.score || "6.5",
            why: data.lexical?.why || "",
            how: data.lexical?.how || "",
          },
          gra: {
            key: "gra",
            label: "Grammar & Accuracy",
            score: data.grammar?.score || "6.5",
            why: data.grammar?.why || "",
            how: data.grammar?.how || "",
          },
        },
      });

      setCheckSuccess(`Draft analyzed · Est. Band ${data.estimatedBand}`);
    } catch (error) {
      setCheckError(error instanceof Error ? error.message : "Failed to check draft.");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface">
      {/* Studio Contextual Header */}
      <header className="sticky top-0 z-20 bg-surface border-b border-border px-lg md:px-xl py-md flex flex-wrap items-center justify-between gap-md">
        <div className="flex items-center gap-md min-w-0">
          <button
            type="button"
            onClick={() => navigate("ai-studio")}
            aria-label="Back to AI Studio"
            className="inline-flex items-center justify-center w-9 h-9 rounded bg-surface border border-border text-on-surface-secondary hover:bg-surface-subtle hover:text-on-surface transition-colors duration-150 shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-sm">
              <h1 className="font-headline text-title-md text-on-surface truncate">
                Writing Studio · Task {task.number}
              </h1>
              <span className="hidden sm:inline-flex items-center px-sm py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-sm shrink-0">
                Goal {profile.targetBand.replace("Band ", "")}
              </span>
            </div>
            <span className="font-label text-label-sm text-on-surface-secondary truncate">
              Self-correction mode · Progressive AI hints
            </span>
          </div>
        </div>

        <div className="flex items-center gap-md shrink-0">
          <div className="inline-flex items-center gap-xs px-md py-sm rounded bg-surface-subtle border border-border font-label text-label-md text-on-surface tabular-nums">
            <span
              className="material-symbols-outlined text-[16px] text-on-surface-secondary"
              aria-hidden="true"
            >
              timer
            </span>
            <span>
              {mins}:{secs}
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate("assessment")}
            disabled={!checkSuccess}
            className="hidden sm:inline-flex items-center gap-xs px-md py-sm rounded bg-surface border border-border text-on-surface font-label text-label-md hover:bg-surface-subtle whitespace-nowrap"
          >
            Full Feedback
          </button>
          <button
            type="button"
            disabled={checking || !activeText.trim()}
            onClick={handleCheckDraft}
            className="inline-flex items-center gap-xs px-lg py-sm rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-95 disabled:opacity-60 transition-opacity duration-150 shrink-0 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              auto_awesome
            </span>
            <span>{checking ? "Checking..." : "Check Draft"}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-w-0">
        {/* LEFT PANEL: Prompt, Brainstorming & Outline */}
        <aside className="lg:col-span-3 bg-surface border-b lg:border-b-0 lg:border-r border-border p-lg flex flex-col gap-lg">
          <section className="flex flex-col gap-sm">
            <span className="font-label text-label-md text-primary">Task {task.number} Prompt</span>
            <div className="p-md rounded-md bg-background border border-border">
              <p className="font-body text-body-sm text-on-surface text-pretty">{task.prompt}</p>
            </div>
            {isTask1 ? (
              <table className="w-full text-body-sm border-collapse">
                <caption className="text-left font-label text-label-sm py-sm">
                  Commuters by transport mode (%)
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="text-left">
                      Mode
                    </th>
                    <th scope="col">2010</th>
                    <th scope="col">2020</th>
                  </tr>
                </thead>
                <tbody>
                  {TASK1_TRANSPORT_DATA.map(([mode, before, after]) => (
                    <tr key={mode} className="border-t border-border">
                      <th scope="row" className="text-left py-sm">
                        {mode}
                      </th>
                      <td className="text-center">{before}%</td>
                      <td className="text-center">{after}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
          </section>

          <section className="flex flex-col gap-sm pt-md border-t border-border">
            <div className="flex items-center justify-between gap-sm">
              <span className="font-label text-label-md text-on-surface">Brainstorm Ideas</span>
              <span className="font-label text-label-sm text-on-ai-container">Tap to pin</span>
            </div>
            <div className="flex flex-col gap-xs">
              {task.ideas.map((idea) => {
                const active = pinnedIdeas.includes(idea);
                return (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => toggleIdea(idea)}
                    className={`text-left p-sm rounded font-body text-body-sm transition-colors duration-150 ${
                      active
                        ? "border border-primary bg-primary-container text-on-surface"
                        : "border border-border bg-surface hover:border-primary text-on-surface-secondary"
                    }`}
                  >
                    {idea}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="flex flex-col gap-sm pt-md border-t border-border">
            <span className="font-label text-label-md text-on-surface">Essay Outline</span>
            <ol className="flex flex-col gap-sm">
              {task.outline.map(([title, detail]) => (
                <li key={title} className="p-sm rounded bg-background border border-border">
                  <span className="font-label text-label-sm text-on-surface">{title}</span>
                  <p className="font-body text-body-sm text-on-surface-secondary">{detail}</p>
                </li>
              ))}
            </ol>
          </section>
        </aside>

        {/* CENTER PANEL: Distraction-Free Editor */}
        <section className="lg:col-span-6 p-lg md:p-xl flex flex-col gap-lg min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-md pb-md border-b border-border">
            <div className="flex items-center gap-sm">
              <label
                htmlFor="revision-select"
                className="font-label text-label-sm text-on-surface-secondary"
              >
                Revision:
              </label>
              <select
                id="revision-select"
                value={revision}
                onChange={(e) => setRevision(e.target.value as "v2" | "v1")}
                className="rounded border border-border bg-surface px-md py-xs font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="v2">Draft v2 (Current)</option>
                {!isTask1 ? <option value="v1">Sample original draft (read-only)</option> : null}
              </select>
              {revision === "v1" ? (
                <button
                  type="button"
                  onClick={() => {
                    setRevision("v2");
                  }}
                  className="font-label text-label-sm text-primary hover:underline"
                >
                  Return to current draft
                </button>
              ) : null}
            </div>

            <span className="font-label text-label-md text-on-surface-secondary tabular-nums">
              {wordCount} / {task.minWords} words
            </span>
          </div>

          {checkError ? (
            <div className="p-md rounded-md bg-error-container border border-border flex items-center justify-between gap-md">
              <span className="font-body text-body-sm text-on-error-container">{checkError}</span>
              <button
                type="button"
                onClick={() => setCheckError(null)}
                className="font-label text-label-sm text-on-error-container underline"
              >
                Dismiss
              </button>
            </div>
          ) : null}

          {checkSuccess ? (
            <div className="p-md rounded-md bg-success-container border border-border flex items-center justify-between gap-md">
              <span className="font-label text-label-md text-on-success-container">
                {checkSuccess}
              </span>
              <button
                type="button"
                onClick={() => navigate("assessment")}
                className="font-label text-label-md text-primary hover:underline whitespace-nowrap"
              >
                Open Full Assessment →
              </button>
            </div>
          ) : null}

          <div className="flex-1 bg-surface border border-border rounded-lg p-lg md:p-xl shadow-sm flex flex-col gap-md">
            <label htmlFor="essay-editor" className="sr-only">
              Essay editor
            </label>
            <textarea
              id="essay-editor"
              rows={14}
              value={activeText}
              readOnly={revision === "v1"}
              onChange={(e) => setEssayDraft(e.target.value)}
              className="w-full flex-1 border-0 bg-transparent p-0 font-body text-body-lg text-on-surface leading-relaxed focus:ring-0 focus:outline-none resize-none"
            />

            <div className="pt-md border-t border-border flex flex-wrap items-center justify-between gap-sm">
              <span className="font-body text-body-sm text-on-surface-secondary">
                {writingIssues.filter((i) => !i.resolved).length} phrases flagged in AI Coach · Edit
                directly above to resolve
              </span>
              <span role="status" className="font-label text-label-sm text-on-surface-secondary">
                {saveStatus}
              </span>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Contextual AI Feedback & Progressive Hints */}
        <aside className="lg:col-span-3 bg-surface border-t lg:border-t-0 lg:border-l border-border p-lg flex flex-col gap-lg">
          <div className="flex items-center justify-between gap-sm pb-md border-b border-border">
            <div className="flex items-center gap-sm">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-ai-container text-on-ai-container">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  auto_awesome
                </span>
              </span>
              <div className="flex flex-col">
                <span className="font-title text-title-md text-on-surface">AI Feedback</span>
                <span className="font-label text-label-sm text-on-surface-secondary">
                  Guided self-correction
                </span>
              </div>
            </div>
          </div>

          {writingIssues.map((issue) => {
            const revealed = !!revealedHints[issue.id];
            const isGrammar = issue.criterion.toLowerCase().includes("grammar");
            return (
              <article
                key={issue.id}
                className="p-md rounded-md border border-border bg-background flex flex-col gap-sm"
              >
                <div className="flex items-center justify-between gap-sm">
                  <span
                    className={`px-sm py-xs rounded-full font-label text-label-sm ${
                      isGrammar
                        ? "bg-warning-container text-on-warning-container"
                        : "bg-primary-container text-on-primary-container"
                    }`}
                  >
                    {issue.criterion}
                  </span>
                  <span className="font-label text-label-sm text-on-surface-secondary">
                    {issue.paragraph}
                  </span>
                </div>

                <p className="font-body text-body-sm text-on-surface">
                  "
                  <span
                    className={`underline decoration-2 ${
                      isGrammar ? "decoration-warning" : "decoration-primary"
                    }`}
                  >
                    {issue.excerpt}
                  </span>
                  "
                </p>

                <p className="font-body text-body-sm text-on-surface-secondary">
                  {revealed ? issue.hint2 : issue.hint1}
                </p>

                <div className="flex flex-wrap items-center gap-xs pt-xs">
                  {!revealed ? (
                    <button
                      type="button"
                      onClick={() => setRevealedHints((prev) => ({ ...prev, [issue.id]: true }))}
                      className="px-sm py-xs rounded bg-ai-container text-on-ai-container font-label text-label-sm hover:opacity-90"
                    >
                      Next Hint
                    </button>
                  ) : null}

                  {issue.findText && issue.replaceText ? (
                    <button
                      type="button"
                      disabled={issue.resolved}
                      onClick={() => handleApplyFix(issue.id, issue.findText, issue.replaceText)}
                      className="px-sm py-xs rounded bg-surface border border-border text-on-surface font-label text-label-sm hover:bg-surface-subtle disabled:opacity-60"
                    >
                      {issue.resolved ? "Fixed" : "Test My Fix"}
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}

          <div className="mt-auto p-md rounded-md bg-ai-container border border-border flex flex-col gap-xs">
            <span className="font-label text-label-md text-on-ai-container">
              Live Criterion Check
            </span>
            <p className="font-body text-body-sm text-on-surface text-pretty">
              {isTask1
                ? "Summarise the main trends, compare the figures accurately and include a clear overview."
                : "Use precise topic sentences and natural transitions. Request Check Draft for feedback on your current text."}
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}
