import assert from "node:assert/strict";
import { fixture as common } from "./reading-admin-ui.mjs";
let saved,
  failCoverage = false;
export function fixture(req, url) {
  const path = url.pathname;
  if (path.endsWith("/bank/templates")) return { body: [] };
  if (failCoverage && path.endsWith("/bank/coverage"))
    return { status: 503, body: { message: "Unavailable" } };
  if (path.endsWith("/bank/coverage"))
    return {
      body: [
        {
          skillId: "grammar.agreement",
          label: "Agreement",
          diagnostics: 0,
          transfers: 1,
          shortest: null,
          levels: ["B1"],
        },
      ],
    };
  if (path.endsWith("/bank/evidence")) return { body: [] };
  if (path.endsWith("/content/bank") && req.method() === "POST") {
    assert.equal(req.headers()["x-csrf-token"], "synthetic-csrf");
    assert.ok(req.headers()["idempotency-key"]);
    saved = req.postDataJSON();
    return { body: { state: "DRAFT", id: "sample" } };
  }
  if (path === "/api/v1/content/items" && url.searchParams.get("cursor") === "second")
    return { body: { items: [], nextCursor: null } };
  if (path === "/api/v1/content/items")
    return {
      body: {
        items: [
          {
            id: "a",
            versionId: "b",
            type: "DIAGNOSTIC",
            track: "Academic",
            revision: 1,
            title: "Team sports",
            minutes: 5,
            objective: "Match verb forms",
            difficulty: "B1",
            questions: [
              {
                id: "q1",
                skillId: "grammar.agreement",
                prompt: "They ___",
                choices: ["run", "runs"],
              },
            ],
          },
        ],
        nextCursor: "second",
      },
    };
  if (path === "/api/v1/practice/diagnostics") return { body: [] };
  return common(req, url);
}
export async function check(page, origin) {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(origin + "/?width=" + width + "#admin");
    await page.getByRole("button", { name: "Content", exact: true }).click();
    await page.getByRole("navigation", { name: "Content tools" }).getByRole("button", { name: "Diagnostics", exact: true }).click();
    const panel = page
      .locator("details")
      .filter({ has: page.locator("summary").getByText("Diagnostic bank & skill coverage") })
      .first();
    await page.getByText("Diagnostic bank & skill coverage", { exact: true }).click();
    await page.getByText("Missing diagnostic", { exact: true }).waitFor();
    const form = panel.locator("form").first();
    const source = form.getByLabel("Verified display source");
    assert.equal(await source.locator("option").count(), 2);
    await source.selectOption({ index: 1 });
    await form.getByLabel("Topic or title").fill("Team sports");
    await form.getByLabel("Independent reviewer ID").fill("reviewer");
    await form.getByLabel("Learning objective").fill("Subject agreement");
    await form.getByLabel("Prompt").fill("They ___");
    failCoverage = true;
    await panel.getByText("Refresh coverage").click();
    await panel.getByText(/Previous counts may be outdated/).waitFor();
    assert.equal(await form.getByLabel("Prompt").inputValue(), "They ___");
    failCoverage = false;
    await form.getByLabel("Choice 1").fill("runs");
    await form.getByLabel("Choice 2").fill("RUNS");
    await form.getByLabel("Answer explanation").fill("Use a plural verb.");
    await form.getByLabel("Coverage review reference").fill("Synthetic");
    await form.getByText("Save diagnostic draft").click();
    await form.getByText(/Use distinct prompts/).waitFor();
    await form.getByLabel("Choice 2").fill("run");
    await form.getByLabel("Answer 2", { exact: true }).check();
    await form.getByText("Save diagnostic draft").click();
    await form.getByText(/Draft saved/).waitFor();
    assert.equal(saved.type, "DIAGNOSTIC");
    assert.equal(saved.questions[0].answer, 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.goto(origin + "/?width=" + width + "#diagnostic");
    await page.getByText("Team sports", { exact: true }).waitFor();
    await page.getByText("Load more checks").click();
    await page.getByText("Load more checks").waitFor({ state: "hidden" });
    await page.getByLabel("Topic or skill").fill("Other topic");
    await page.getByText("0 of 1 loaded checks match").waitFor();
    await page.getByLabel("Topic or skill").fill("agreement");
    await page.getByText("Team sports", { exact: true }).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  console.log(
    "PASS M19 diagnostic draft, duplicate prevention, source filter and learner search at 390 and 1440 px",
  );
}
