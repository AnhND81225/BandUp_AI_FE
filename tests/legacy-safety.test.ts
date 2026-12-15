import { readdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";

test("M0 disables every anonymous paid AI route without calling a provider", async () => {
  const probe = createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const port = (probe.address() as { port: number }).port;
  await new Promise<void>((resolve) => probe.close(() => resolve()));
  const server = spawn(process.execPath, ["--import", "tsx", "server.ts"], {
    env: {
      PATH: process.env.PATH,
      NODE_ENV: "production",
      PORT: String(port),
      DOTENV_CONFIG_PATH: "/dev/null",
    },
    stdio: "ignore",
  });
  try {
    let ready = false;
    for (let i = 0; i < 50; i++) {
      try {
        await fetch(`http://127.0.0.1:${port}`);
        ready = true;
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 100));
      }
    }
    assert.ok(ready, "Prototype did not start");
    for (const route of ["coach", "writing-check", "speaking-reply", "revision-check"]) {
      const response = await fetch(`http://127.0.0.1:${port}/api/ai/${route}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: "test",
          essay: "test",
          learnerTurn: "test",
          revision: "test",
        }),
      });
      assert.equal(response.status, 410);
      assert.equal(response.headers.get("content-type")?.split(";")[0], "application/problem+json");
      assert.equal((await response.json()).title, "Legacy AI endpoint disabled");
    }
  } finally {
    server.kill("SIGTERM");
  }
});

test("production JavaScript excludes Admin mock operations and role simulator", () => {
  const scripts = readdirSync("dist/assets").filter((file) => file.endsWith(".js"));
  assert.ok(scripts.length > 0, "Run the production build first");
  const bundle = scripts.map((file) => readFileSync(`dist/assets/${file}`, "utf8")).join("\n");
  assert.ok(!bundle.includes("simulate-role"));
  assert.ok(!bundle.includes("Demo workspace."));
  assert.ok(bundle.includes("/admin/me/permissions"));
});

test("production routes are split into deferred page chunks with a small entry graph", () => {
  const scripts = readdirSync("dist/assets").filter((file) => file.endsWith(".js"));
  assert.ok(scripts.some((file) => file.startsWith("CatalogWritingView-")));
  assert.ok(scripts.some((file) => file.startsWith("AdminAccessView-")));
  assert.ok(scripts.some((file) => file.startsWith("ExamCenterView-")));
  const entry = scripts.find((file) => file.startsWith("index-"));
  assert.ok(entry);
  const source = readFileSync(`dist/assets/${entry}`, "utf8");
  assert.ok(!source.includes("Submission not confirmed"));
  assert.ok(!source.includes("Content governance"));
});

// Exclude both dormant UI and its domain fixture graph, even when a route is typed by hand.
test("M8 production has no shared prototype learner, essay or Reading/Listening modules", () => {
  const scripts = readdirSync("dist/assets").filter((file) => file.endsWith(".js"));
  const bundle = scripts.map((file) => readFileSync(`dist/assets/${file}`, "utf8")).join("\n");
  for (const marker of [
    "As urban populations continue to expand",
    "City planners are facing traffic problems",
    "DEFAULT_ESSAY",
    "bandup_saved_drafts",
  ]) {
    assert.ok(!bundle.includes(marker), `Unexpected prototype marker: ${marker}`);
  }
  assert.ok(
    !scripts.some((file) =>
      /^(ReadingStudioView|ListeningStudioView|WritingStudioView|KnowledgePrototypeView)-/.test(
        file,
      ),
    ),
  );
  assert.ok(bundle.includes("Replay evidence") && bundle.includes("Show evidence"));
});
