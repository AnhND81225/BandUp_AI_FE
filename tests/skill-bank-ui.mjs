import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fixture as common } from "./reading-admin-ui.mjs";
import { wave } from "./clip.mjs";

// Read the author catalogue in the test process only. Never bundle it in the client.
const templates = JSON.parse(
  readFileSync(process.argv[process.argv.indexOf("--skill-bank") + 1], "utf8"),
);
const writes = [];
export function fixture(req, url) {
  const path = url.pathname;
  if (path === "/api/v1/admin/content/bank/templates") return { body: templates };
  if (
    req.method() === "POST" &&
    ["/api/v1/admin/content/bank", "/api/v1/admin/content/items"].includes(path)
  ) {
    assert.equal(req.headers()["x-csrf-token"], "synthetic-csrf");
    assert.ok(req.headers()["idempotency-key"]);
    writes.push(req.postDataJSON());
    return { body: { state: "DRAFT", versionId: "version" } };
  }
  return common(req, url);
}
export async function check(page, origin) {
  await page.goto(origin + "/#admin");
  await page.getByRole("button", { name: "Content", exact: true }).click();
  await page.getByRole("navigation", { name: "Content tools" }).getByRole("button", { name: "Templates", exact: true }).click();
  const panel = page
    .locator("details")
    .filter({ has: page.getByText("Four-skill practice templates", { exact: true }) })
    .last();
  await page.getByText("Four-skill practice templates", { exact: true }).click();
  const input = (name) => panel.locator('[name="' + name + '"]');
  for (const { theme, activity, draft } of templates) {
    await panel.getByLabel("Topic and track").selectOption(theme);
    await panel.getByRole("button", { name: activity, exact: true }).click();
    assert.equal(await input("source").locator("option").count(), 2);
    await input("source").selectOption({ index: 1 });
    await input("reviewer").fill("reviewer");
    if (draft.questions) await input("ref").fill("Browser fixture");
    if (draft.listening) {
      const audio = Buffer.alloc(384044);
      wave.copy(audio, 0, 0, 44);
      audio.writeUInt32LE(audio.length - 8, 4);
      audio.writeUInt32LE(audio.length - 44, 40);
      await input("audio").setInputFiles({
        name: "demo.wav",
        mimeType: "audio/wav",
        buffer: audio,
      });
    }
    await panel.locator('button[type="submit"]').click();
    await panel.getByText(/Draft saved/).waitFor();
    const { sourceId, reviewerId, coverageReviewRef, ...saved } = writes.at(-1);
    if (saved.listening) delete saved.listening.wave;
    assert.deepEqual(saved, draft);
  }
  assert.equal(writes.length, templates.length);
  await page.goto(origin + "/#ai-studio");
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("Choose a scenario").click();
  for (const [name, keyword] of [
    ["Repair cafe", "volunteer"],
    ["Night bus", "hospital"],
    ["Rooftop garden", "watering"],
    ["Library of things", "drill"],
  ]) {
    await button(name).click();
    assert.ok((await page.locator("#voice-topic").inputValue()).includes(keyword));
  }
  console.log("Verified template round trips", writes.length);
}
