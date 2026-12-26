import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

export async function benchmark(page, open, dir, uuid, onExport) {
  const id = uuid(301),
    caseId = uuid(302);
  const data = ["baseline", "hybrid"].map((variant, i) => ({
    reportId: id,
    reportVersion: 3,
    reviewVersion: 0,
    variant,
    embeddingProvider: "SIMULATED",
    embeddingModel: "Synthetic · IELTS",
    comparable: true,
    cases: 200,
    Recall5: i ? 0.86 : 0.72,
    Precision5: i ? 0.31 : 0.22,
    MRR: i ? 0.79 : 0.64,
    Ndcg10: i ? 0.83 : 0.71,
    Faithfulness: i ? 0.93 : 0.82,
    CitationAccuracy: i ? 0.89 : 0.76,
    searchMsP50: 9 + i,
    searchMsP95: 24 + i,
    searchMsP99: 43 + i,
    embeddingMsP50: 65,
    embeddingMsP95: 112,
    embeddingMsP99: 146,
    rankingMsP50: 12,
    rankingMsP95: 23,
    rankingMsP99: 28,
    answerMsP50: 980,
    answerMsP95: 1600,
    answerMsP99: 1730,
    judgeMsP50: 530,
    judgeMsP95: 780,
    judgeMsP99: 904,
    linkedEmbeddingEstimatedCostUsd: null,
    unknownCostCalls: 200,
    pending: 1,
    ...Object.fromEntries(
      [
        "Recall5",
        "Precision5",
        "MRR",
        "Ndcg10",
        "Faithfulness",
        "CitationAccuracy",
        "embeddingMs",
        "searchMs",
        "answerMs",
        "judgeMs",
        "rankingMs",
      ].map((k) => [k + "Samples", k.endsWith("Ms") ? 200 : 180]),
    ),
  }));
  const filtered = data.map((r) => ({
    ...r,
    cases: 40,
    purpose: "COACH",
    skillId: "writing.task2",
  }));
  const matches = (u) =>
    u.searchParams.get("purpose") === "COACH" && u.searchParams.get("skill") === "writing.task2";
  let submitted = false;
  await page.route("**/api/v1/admin/**", async (route) => {
    const u = new URL(route.request().url()),
      p = u.pathname;
    const json = (data) => route.fulfill({ json: data });
    if (p.endsWith("/me/permissions"))
      return json({
        roles: ["KNOWLEDGE_PUBLISHER", "CONTENT_REVIEWER"],
        permissions: ["admin:access", "content:publish", "content:review"],
      });
    if (p.endsWith("/rag/reports"))
      return json([
        {
          id,
          state: "COMPLETED",
          provider_mode: "SIMULATED",
          metrics: { answerableCases: 180, noContextCases: 20 },
          outcomes: [],
          model: "Synthetic",
        },
      ]);
    if (p.endsWith("/reports/" + id)) {
      if (u.searchParams.get("skill") === "offline") return route.abort();
      return json(matches(u) ? filtered : data);
    }
    if (p.endsWith("/results")) return json([{ caseId, variant: "hybrid", top10: [uuid(350)] }]);
    if (p.endsWith("/reviews"))
      return json(
        submitted
          ? []
          : [
              {
                id: uuid(304),
                caseId,
                version: 0,
                variant: "hybrid",
                disputed: true,
                query: "When does the reading room open?",
                reference: "8:15 on weekdays.",
                result: {
                  sources: [{ text: "The reading room opens at 8:15 on weekdays." }],
                  claims: 1,
                  pairs: 1,
                  supported: 0,
                  correct: 0,
                  details: [
                    {
                      claim: { statement: "It opens at nine.", quote: "nine", source: 1 },
                      verified: false,
                      judge: { grounded: false, citedSourceSupports: false },
                    },
                  ],
                },
              },
            ],
      );
    if (p.endsWith("/review")) {
      assert.ok(route.request().headers()["idempotency-key"]);
      assert.ok(route.request().headers()["x-xsrf-token"]);
      assert.deepEqual(route.request().postDataJSON(), {
        expectedVersion: 0,
        supported: 0,
        correct: 0,
        evidence: "Wrong opening time.",
      });
      submitted = true;
      return json({ reviewed: true });
    }
    if (p.endsWith("/export")) return route.continue();
    return route.fallback();
  });
  onExport((request, response) => {
    const u = new URL(request.url, "http://localhost");
    const format = u.searchParams.get("format");
    const rows =
      u.searchParams.get("scope") === "cases" ? [{ caseId }] : matches(u) ? filtered : data;
    response.writeHead(200, {
      "Content-Type": format === "json" ? "application/json" : "text/csv",
      "Content-Disposition": 'attachment; filename="rag.' + format + '"',
    });
    response.end(
      format === "json" ? JSON.stringify(rows) : "reportId,caseId\r\n" + id + "," + caseId,
    );
  });
  await open("rag-benchmark");
  await page.getByText("Advanced content workflows", { exact: true }).click();
  await page.getByText("Evaluation and release gates", { exact: true }).click();
  await page.locator("summary").filter({ hasText: id }).click();
  await page.getByRole("button", { name: "Compare retrieval" }).click();
  const panel = page.getByRole("region", { name: "RAG benchmark" });
  await panel.getByText("86%", { exact: true }).waitFor();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await panel.screenshot({
      path: resolve(dir, "benchmark-" + width + ".png"),
      animations: "disabled",
    });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await panel.getByLabel("Skill ID").fill("offline");
  await panel.getByRole("button", { name: "Apply filters" }).click();
  await panel.getByRole("alert").waitFor();
  await panel.getByLabel("Skill ID").fill("writing.task2");
  await panel.getByLabel("Flow", { exact: true }).selectOption("COACH");
  await panel.getByRole("button", { name: "Apply filters" }).click();
  await panel.getByText("40 cases", { exact: true }).waitFor();
  await panel.getByText("Per-case result IDs").click();
  await panel.getByText(new RegExp(uuid(350))).waitFor();
  for (const name of ["Summary · JSON", "Case IDs · CSV"]) {
    const href = await panel.getByRole("link", { name }).getAttribute("href");
    assert.ok(matches(new URL(href, "http://localhost")));
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      panel.getByRole("link", { name }).click(),
    ]);
    const file = await readFile(await download.path(), "utf8");
    if (name.endsWith("JSON")) assert.deepEqual(JSON.parse(file), filtered);
    else assert.ok(file.includes(caseId));
  }
  await panel.getByRole("button", { name: "Review queue" }).click();
  await panel.getByLabel("Review evidence").fill("Wrong opening time.");
  await panel
    .locator("article")
    .last()
    .screenshot({ path: resolve(dir, "review.png") });
  page.once("dialog", (d) => d.accept());
  await Promise.all([
    page.waitForResponse((r) => r.url().includes("/reports/" + id + "?")),
    panel.getByRole("button", { name: "Submit decision" }).click(),
  ]);
  assert.equal(submitted, true);
  console.log("PASS Admin RAG comparison, downloads, review and mobile");
}
