import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fixture as common } from "./rounded-ui.mjs";
const id = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const attempt = "/api/v1/practice/attempts/" + id(54);
const evaluation = "/api/v1/assessments/" + id(94);
const suggestion = "A garden needs funding for fencing, soil and tools.";
let saved = "",
  writes = 0;
export function fixture(request, url) {
  if (request.method() !== "GET" && /\/(practice|assessments)\//.test(url.pathname)) writes++;
  const result = common(request, url);
  const task = result?.body?.content ?? result?.body;
  if (task?.type === "WRITING_TASK_2") {
    Object.assign(task, {
      title: "Writing Task 2 · Discuss & Opinion",
      prompt:
        "Some people believe that unused urban land should become community gardens. Others think the cost is too high. Discuss both views and give your opinion.",
      minWords: 250,
      minutes: 40,
    });
  }
  if (url.pathname === attempt) saved = result.body.text;
  if (url.pathname === evaluation) {
    const body = structuredClone(result.body);
    body.feedback.findings[1].suggestion = suggestion;
    return { body };
  }
  return result;
}
export async function check(page, origin, artifacts) {
  const button = (name) => page.getByRole("button", { name, exact: true });
  const capture = async (name, width) => {
    await page.mouse.move(0, 0);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1040 });
    await page.evaluate(async () => {
      window.scrollTo(0, 0);
      await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.screenshot({
      path: artifacts + "/writing-" + name + "-" + width + ".png",
      animations: "disabled",
      fullPage: width === 390,
    });
  };
  await page.goto(origin + "/#writing-studio?content=" + id(2) + "&version=" + id(12));
  const editor = page.locator("#essay-editor");
  await editor.fill("An opening sentence.");
  const progress = page.getByRole("progressbar", { name: "Word count progress" });
  assert.equal(await progress.getAttribute("value"), "3");
  const essay = common({ method: () => "GET" }, new URL(origin + attempt)).body.text;
  await editor.fill("word ".repeat(250));
  await page.getByText("Minimum reached").waitFor();
  await editor.fill(essay);
  await editor.blur();
  await page.getByText("130 more to reach 250").waitFor();
  await page.getByText("Saved on server", { exact: true }).first().waitFor();
  for (const w of [1440, 390]) await capture("draft", w);
  await page.setViewportSize({ width: 1440, height: 1040 });
  await page.goto(origin + "/#assessment?attempt=" + id(54) + "&evaluation=" + id(94));
  const text = page.locator(".review-essay p");
  await button("Apply fix").waitFor();
  const before = writes;
  assert.equal(await text.textContent(), saved);
  await button("Apply fix").click();
  await page.locator(".review-example.suggested").getByText(suggestion).waitFor();
  await button("Apply fix").click();
  const revised = saved
    .replace("Many neighbourhoods has", "Many neighbourhoods have")
    .replace("Some projects cost a lot.", suggestion);
  assert.equal(await text.textContent(), revised);
  await button("Original").click();
  assert.equal(await text.textContent(), saved);
  await button("Revised").click();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    button("Download revision").click(),
  ]);
  assert.equal(await readFile(await file.path(), "utf8"), revised);
  await button("Undo").click();
  assert.equal(
    await text.textContent(),
    saved.replace("Many neighbourhoods has", "Many neighbourhoods have"),
  );
  for (const w of [1440, 390]) await capture("feedback", w);
  assert.equal(writes, before);
  await page.reload();
  await button("Apply fix").waitFor();
  assert.equal(await text.textContent(), saved);
  assert.equal(await button("Download revision").count(), 0);
  console.log(
    "PASS word target, two fixes, compare, UTF-8 download, undo and immutable submission",
  );
}
