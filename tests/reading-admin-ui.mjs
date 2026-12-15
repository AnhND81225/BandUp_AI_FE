import assert from "node:assert/strict";
import { fixture as common } from "./rounded-ui.mjs";
const root = "/api/v1/admin/content/";
const source = {
  id: "11111111-2222-4333-8444-555555555555",
  title: "Practice rights",
  checked_at: "2026-01-01",
  rights_status: "VERIFIED",
  allowed_uses: ["DISPLAY"],
};
let row,
  stale = false;
const changes = [];
export function fixture(req, url) {
  const path = url.pathname.slice(root.length);
  if (!url.pathname.startsWith(root)) return common(req, url);
  if (path === "knowledge/sources")
    return {
      body: [
        source,
        { ...source, id: "excluded", rights_status: "ADMIN_UPLOADED", title: "RAG only" },
      ],
    };
  if (path === "items") return { body: row ? [row] : [] };
  if (path === "items/item/versions/version")
    return { body: { ...row, version: row.version + Number(stale) } };
  if (req.method() !== "POST") return common(req, url);
  const input = req.postDataJSON();
  assert.equal(req.headers()["x-csrf-token"], "synthetic-csrf");
  assert.match(req.headers()["idempotency-key"], /^[a-f0-9-]{36}$/);
  changes.push(path.split("/").at(-1));
  if (path === "bank") {
    assert.equal(input.type, "READING");
    assert.equal(input.questions[0].answer, 1);
    assert.equal(input.reading.evidence.q1.quote, "The library opened.");
    assert.equal(input.reading.vocabulary[0].lemma, "library");
    row = {
      ...input,
      id: "version",
      item_id: "item",
      revision: 1,
      version: 0,
      state: "DRAFT",
      author_id: "settings-fixture",
      reviewer_id: input.reviewerId,
      source_id: input.sourceId,
      body: { ...input, ...input.reading, prompt: input.reading.passage },
    };
  } else {
    assert.equal(input.expectedVersion, row.version);
    assert.ok(input.reason || input.evidence);
    row.version++;
    row.state = {
      submit: "IN_REVIEW",
      review: input.approved ? "APPROVED" : "REJECTED",
      publish: "PUBLISHED",
      retire: "RETIRED",
    }[changes.at(-1)];
  }
  return { body: { state: row.state, versionId: row.id, version: row.version } };
}
export async function checkBank(page, origin, artifacts) {
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = async (name) => button(name).click();
  await page.goto(origin + "/#admin");
  await click("Content");
  await click("New passage");
  const form = page.locator(".reading-bank");
  const input = (name) => form.locator('[name="' + name + '"]');
  await input("source").selectOption(source.id);
  assert.equal(await input("source").locator("option").count(), 2);
  await click("Add question");
  await click("Remove question 1");
  await click("Add word");
  await click("Remove word 1");
  for (const [name, value] of Object.entries({
    title: "Town library",
    reviewer: "settings-fixture",
    objective: "Find the subject",
    difficulty: "A2",
    ref: "Test reference",
    passage: "The library opened.",
    q1prompt: "What opened?",
    q1choices: "Museum\nLibrary",
    q1answer: "2",
    q1quote: "Invented",
    q1explanation: "Only the library opened.",
    w0lemma: "library",
    w0sense: "A place to borrow books",
    w0context: "The library opened.",
  }))
    await input(name).fill(value);
  await click("Save Reading draft");
  await form.getByText(/different reviewer/).waitFor();
  await input("reviewer").fill("reviewer");
  await click("Save Reading draft");
  await form.getByText(/exactly once/).waitFor();
  assert.equal(changes.length, 0);
  await input("q1quote").fill("The library opened.");
  for (const width of [320, 390, 768, 1024, 1280, 1680]) {
    await page.setViewportSize({ width, height: 950 });
    assert.ok(await form.evaluate((e) => e.scrollWidth <= e.clientWidth + 1), "Overflow " + width);
    if (width === 390 || width === 1680)
      await form.screenshot({ path: artifacts + "/reading-bank-" + width + ".png" });
  }
  await click("Save Reading draft");
  const open = () => click("Preview Town library");
  stale = true;
  await open();
  await form.getByText(/revision changed/).waitFor();
  stale = false;
  async function change(label) {
    await open();
    await form.getByText("Library · Correct").waitFor();
    assert.ok(await button(label).isDisabled());
    await form.getByLabel("Reading decision evidence or reason").fill("Fixture decision");
    await click(label);
    await form.getByRole("article").waitFor({ state: "detached" });
  }
  await change("Submit for review");
  await open();
  await form.getByRole("article").waitFor();
  assert.equal(await button("Approve Reading").count(), 0);
  row.author_id = "other";
  row.reviewer_id = "settings-fixture";
  await click("Refresh passages");
  await change("Approve Reading");
  await change("Publish Reading");
  await change("Retire Reading");
  assert.deepEqual(changes, ["bank", "submit", "review", "publish", "retire"]);
  console.log(
    "PASS Reading bank author, independent review, stale revision, publish, retirement and six widths",
  );
}
