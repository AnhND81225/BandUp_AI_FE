import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fixture as common } from "./rounded-ui.mjs";

let thread;
export function fixture(request, url) {
  const path = url.pathname.slice(7);
  if (path === "/ai/coach/threads")
    return { body: thread && url.searchParams.get("attemptId") === thread.attempt_id ? [thread] : [] };
  if (thread && path === "/ai/coach/threads/" + thread.id) return { body: thread };
  return common(request, url);
}

export async function check(page, origin) {
  const dir = process.argv[process.argv.indexOf("--coach-v5") + 1];
  const button = (name) => page.getByRole("button", { name, exact: true });
  const report = {};
  await page.goto(origin + "/#ai-studio");
  for (let n = 1; n <= 10; n++) {
    const prefix = "C" + String(n).padStart(2, "0");
    const rows = JSON.parse(await readFile(join(dir, prefix + ".json"), "utf8"));
    for (const row of rows) {
      if (row.errors.length) break;
      thread = row.thread;
      try {
        if (row === rows[0]) {
          await page.evaluate(
            (id) => sessionStorage.setItem("bandup_last_attempt:settings-fixture", id),
            thread.attempt_id,
          );
          await page.reload();
          await button("Show AI Coach").click();
        } else await button("Refresh saved conversation").click();
        const reply = thread.messages.at(-1);
        const messages = page.getByRole("log").locator(".coach-assistant");
        const item = messages.nth(thread.messages.length / 2 - 1);
        await item.locator("p[lang]").waitFor();
        assert.equal(await messages.count(), thread.messages.length / 2);
        assert.equal(await item.locator("p[lang]").textContent(), reply.text);
        assert.equal(await item.locator("p[lang]").getAttribute("lang"), reply.responseLanguage);
        const label = reply.responseKind === "ANSWER" ? "Sources (1)" : "Material checked (1)";
        await item.getByText(label, { exact: true }).click();
        assert.equal(await item.locator("blockquote").textContent(), reply.citations[0].quote);
        if (row === rows.at(-1)) await page.screenshot({ path: join(dir, prefix + ".png") });
        report[row.id] = "PASS";
      } catch (error) {
        console.error(row.id, error.message.slice(0, 220));
        report[row.id] = "FAIL";
        break;
      }
    }
    await writeFile(join(dir, "browser.json"), JSON.stringify(report));
  }
  assert.equal(Object.values(report).filter((s) => s === "PASS").length, 50);
}
