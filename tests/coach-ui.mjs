import assert from "node:assert/strict";
import { fixture as common } from "./rounded-ui.mjs";
const attempt = "10000000-0000-4000-8000-000000000001";
const thread = { id: "thread", kind: "COACH", attempt_id: attempt };
const messages = [];
const jobs = [];
let job = { id: "job", state: "QUEUED", errorCode: null, result: null, version: 1 };
let unavailable = false,
  posts = 0,
  polls = 0,
  finish = false;
export function fixture(request, url) {
  const path = url.pathname.slice(7);
  if (path === "/content/knowledge") {
    const items = ["Agreement", "Verb forms"].map((title, i) => ({
      title,
      id: String(i),
      versionId: "one",
      track: url.searchParams.get("track"),
    }));
    return { body: { items, nextCursor: null } };
  }
  if (path.startsWith("/content/knowledge/")) {
    const id = path.split("/").pop();
    return {
      body: {
        id,
        track: "Academic",
        versionId: "one",
        chunks: [{ text: id === "0" ? "First explanation" : "Second explanation" }],
      },
    };
  }
  if (path === "/ai/coach/threads") {
    assert.equal(url.searchParams.get("attemptId"), attempt);
    return { body: [thread] };
  }
  if (unavailable && path === "/ai/coach/threads/thread") return { status: 503, body: {} };
  if (path === "/ai/coach/threads/thread") return { body: { ...thread, messages, jobs } };
  if (path === "/ai/coach/threads/thread/messages" && request.method() === "POST") {
    posts++;
    job = { ...job, state: "QUEUED", id: posts === 1 ? "job" : "job-" + posts };
    jobs.unshift(job);
    messages.push({
      id: "question-" + posts,
      role: "USER",
      text: request.postDataJSON().text,
      jobId: job.id,
    });
    return { body: job };
  }
  if (path === "/ai/jobs/" + job.id) {
    polls++;
    if (polls === 1 && process.argv.includes("--expired-coach"))
      return { status: 401, body: { code: "UNAUTHORIZED" } };
    job.state = finish ? "COMPLETED" : "RUNNING";
    if (finish && messages.at(-1)?.role === "USER")
      messages.push({
        id: "reply-" + posts,
        responseLanguage: posts === 2 ? "vi" : undefined,
        groundingStatus: "GROUNDED",
        providerMode: "SIMULATED",
        learnerContextNotice: "PROFILE_CONTEXT_UNAVAILABLE",
        citations: [
          {
            chunkId: "one",
            documentVersionId: "v1",
            label: "Position",
            quote: "Support your position with examples.",
            attribution: "Fixture only",
            url: "javascript:alert(1)",
          },
        ],
        role: "ASSISTANT",
        text:
          posts === 2
            ? "Hãy thêm ví dụ cụ thể."
            : "Start with your position, then give one concrete example.",
        jobId: job.id,
      });
    return { body: job };
  }
  return common(request, url);
}
export async function check(page, origin, artifacts) {
  const button = (name) => page.getByRole("button", { name, exact: true });
  const dialog = page.getByRole("dialog", { name: "AI Coach", exact: true });
  const input = page.locator("#coach-question");
  await page.goto(origin + "/#ai-studio");
  await button("Show AI Coach").click();
  await page.getByRole("link", { name: "Choose a writing task", exact: true }).waitFor();
  assert.equal(await page.getByText("Saved AI Coach", { exact: true }).count(), 0);
  assert.equal(await input.count(), 0);
  await page.getByText("Find a reviewed explanation").click();
  await page.getByLabel("Topic across skills").fill("verbs");
  await button("Find reference").click();
  await page.getByText("First explanation").waitFor();
  const verbForms = button("Verb forms");
  if (process.argv.includes("--expired-coach")) {
    // Cover keyboard activation during session recovery. The normal run checks pointer activation.
    await verbForms.waitFor({ state: "visible" });
    await verbForms.press("Enter");
  } else {
    await verbForms.click();
  }
  await page.getByText("Second explanation").waitFor();
  assert.equal(posts, 0);
  await page.evaluate(
    (id) => sessionStorage.setItem("bandup_last_attempt:settings-fixture", id),
    attempt,
  );
  await page.reload();
  await button("Show AI Coach").click();
  const question = "How can I make my introduction clearer?";
  await input.fill(question);
  await button("Expand AI Coach").click();
  await dialog.waitFor();
  assert.equal(await input.count(), 1);
  assert.equal(await input.inputValue(), question);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.equal(await input.inputValue(), question);
  const pending = page.waitForResponse((response) => response.url().endsWith("/ai/jobs/job"));
  await button("Send question to AI Coach").click();
  const initial = await pending;
  if (process.argv.includes("--expired-coach")) {
    assert.equal(initial.status(), 401);
    await page.reload();
    await button("Show AI Coach").click();
    await page.getByRole("log").getByText(question).waitFor();
    finish = true;
    await page.getByText(/Start with your position/).waitFor();
    assert.equal(posts, 1);
    assert.ok(polls >= 2);
    console.log("PASS F08");
    return;
  }
  assert.equal(await input.inputValue(), "");
  await page.getByRole("log").getByText(question).waitFor();
  assert.equal(await button("Send question to AI Coach").isDisabled(), true);
  await page.reload();
  await button("Show AI Coach").click();
  await page.getByRole("log").getByText(question).waitFor();
  if (process.argv.includes("--slow-coach")) {
    // Reproduce a job still pending after the previous 30-second browser deadline.
    const before = polls;
    await new Promise((resolve) => setTimeout(resolve, 31000));
    assert.ok(polls > before);
    assert.equal(posts, 1);
    assert.equal(await button("Send question to AI Coach").isDisabled(), true);
  }
  finish = true;
  await page.getByText(/Start with your position/).waitFor();
  assert.equal(posts, 1);
  assert.ok(polls >= 2);
  await button("Expand AI Coach").click();
  await dialog.waitFor();
  await dialog.getByText(/Start with your position/).waitFor();
  await dialog.getByText("Simulated reply").waitFor();
  await dialog.getByText("Sources (1)").click();
  await dialog.getByText("Support your position with examples.").waitFor();
  assert.equal(await dialog.getByRole("link", { name: "Open source" }).count(), 0);
  await page.screenshot({ path: artifacts + "/coach-full.png" });
  await button("Close full screen").click();
  await page.locator(".ui-coach-panel").screenshot({ path: artifacts + "/coach-panel.png" });
  await page.setViewportSize({ width: 320, height: 640 });
  await button("AI Coach").click();
  await dialog.waitFor();
  await dialog.getByText(/Start with your position/).waitFor();
  assert.equal(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth), true);
  await page.screenshot({ path: artifacts + "/coach-mobile.png" });
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await page.setViewportSize({ width: 1280, height: 800 });
  const followup = "Tôi nên bổ sung gì cho lập luận trên?";
  unavailable = true;
  await input.fill(followup);
  await button("Send question to AI Coach").click();
  const log = page.getByRole("log");
  await log.getByText(/Your message is saved/).waitFor();
  assert.equal(await log.getByText(/Start with your position/).count(), 0);
  assert.equal(await input.inputValue(), "");
  unavailable = false;
  await button("Refresh saved conversation").click();
  await log.getByText("Hãy thêm ví dụ cụ thể.").waitFor();
  assert.equal(posts, 2);
  assert.equal(await log.getByText("Simulated reply").count(), 2);
  assert.equal(await log.getByText("Hãy thêm ví dụ cụ thể.").getAttribute("lang"), "vi");
  await button("Expand AI Coach").click();
  await dialog.waitFor();
  await page.screenshot({ path: artifacts + "/coach-bilingual.png", animations: "disabled" });
  await page.reload();
  await button("Show AI Coach").click();
  await log.getByText(followup).waitFor();
  await log.getByText("Hãy thêm ví dụ cụ thể.").waitFor();
  await log.getByText(/Start with your position/).waitFor();
  unavailable = true;
  await input.fill("Keep this draft");
  await button("Refresh saved conversation").click();
  await page.getByText(/Could not verify saved replies/).waitFor();
  await page.getByRole("log").getByText(question).waitFor();
  assert.equal(await page.getByText(/Start with your position|Hãy thêm|Sources \(1\)/).count(), 0);
  assert.equal(await input.inputValue(), "Keep this draft");
  unavailable = false;
  await button("Refresh saved conversation").click();
  await page.getByText(/Start with your position/).waitFor();
  assert.equal(posts, 2);
  await log.getByText("Hãy thêm ví dụ cụ thể.").waitFor();
  await log.getByText(followup).waitFor();
  const refusal = messages.at(-1);
  refusal.providerMode = "POLICY";
  refusal.responseKind = "PRIVACY";
  refusal.text = "I can’t share another learner’s private work.";
  await button("Refresh saved conversation").click();
  await log.getByText("Material checked (1)").waitFor();
  await log.getByText("No AI answer generated").waitFor();
  assert.equal(await log.getByText("Simulated reply").count(), 1);
  assert.equal(await log.getByText("Sources (1)").count(), 1);
  assert.equal(await log.getByText("PRIVACY").count(), 0);
  for (const message of messages) {
    if (message.role === "ASSISTANT") message.groundingStatus = "UNAVAILABLE";
  }
  job.state = "REVIEW_NEEDED";
  job.errorCode = "AI_OUTPUT_INVALID";
  await button("Refresh saved conversation").click();
  await page.getByText(/The reply needs review/).waitFor();
  assert.equal(posts, 2);
  await page
    .getByText(/We can’t verify the sources/)
    .first()
    .waitFor();
  assert.equal(await page.getByText(/Start with your position|Hãy thêm|Sources \(1\)/).count(), 0);
  assert.equal(
    await log
      .getByText(/AI_OUTPUT_INVALID|Material checked|No AI answer generated|I can’t share/)
      .count(),
    0,
  );
  for (const [code, reason] of [
    ["COACH_PROVIDER_TIMEOUT", /provider timed out/],
    ["COACH_PROVIDER_IO_UNKNOWN", /connection was interrupted/],
    ["AI_CALL_OUTCOME_UNKNOWN", /provider outcome is unknown/],
    ["COACH_LANGUAGE_MISMATCH", /language did not match/],
    ["COACH_AGREEMENT_UNVERIFIED", /could not verify how the reply/],
    ["COACH_AGREEMENT_INCONSISTENT", /conflicting advice/],
    ["COACH_REFERENCE_MISMATCH", /wrong example or topic/],
    ["COACH_EDIT_SCOPE_INVALID", /changed more than you requested/],
    ["COACH_CITATION_NULL", /a citation was missing/],
    ["COACH_CITATION_SOURCE_MISSING", /a source reference was missing/],
    ["COACH_EVIDENCE_ID_MISSING", /no evidence reference was provided/],
    ["COACH_EVIDENCE_ID_UNKNOWN", /the evidence reference did not match a passage/],
    ["COACH_REWRITE_FORMAT_INVALID", /the rewritten example did not follow the requested format/],
    ["COACH_CITATION_SOURCE_UNKNOWN", /the source reference was invalid for this question/],
    ["COACH_CITATION_CHUNK_UNKNOWN", /the cited passage was not retrieved/],
    ["COACH_CITATION_VERSION_MISMATCH", /the source version did not match/],
    ["COACH_CITATION_QUOTE_EMPTY", /the quotation was empty/],
    ["COACH_CITATION_QUOTE_MISMATCH", /the quotation did not match the source exactly/],
    ["COACH_CITATION_SOURCE_REJECTED", /the source could not be reverified/],
    ["COACH_CITATIONS_MISSING", /sources could not be verified/],
  ]) {
    job.errorCode = code;
    await button("Refresh saved conversation").click();
    await log.getByText(reason).waitFor();
    assert.equal(await log.getByText(code, { exact: false }).count(), 0);
    assert.equal(posts, 2);
    if (code === "COACH_CITATION_QUOTE_MISMATCH")
      await page.screenshot({
        path: artifacts + "/coach-citation-review.png",
        animations: "disabled",
      });
    if (code === "COACH_PROVIDER_TIMEOUT")
      await page.screenshot({
        path: artifacts + "/coach-timeout.png",
        animations: "disabled",
      });
    if (code === "COACH_LANGUAGE_MISMATCH")
      await page.screenshot({
        path: artifacts + "/coach-language-review.png",
        animations: "disabled",
      });
  }
  job.state = "FAILED";
  job.errorCode = "RAG_NO_CONTEXT";
  await button("Refresh saved conversation").click();
  await log.getByText(/No verified source is available/).waitFor();
  assert.equal(await log.getByText(/RAG_NO_CONTEXT/).count(), 0);
  assert.equal(posts, 2);
  console.log("Coach history, draft, pending reload and mobile passed");
}
