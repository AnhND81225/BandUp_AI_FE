import assert from "node:assert/strict";
import { fixture as common } from "./rounded-ui.mjs";
const id = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const titles = [
  "Urban green spaces",
  "Studying abroad",
  "The future of public transport",
  "Community gardens",
  "Access to education",
  "Remote work",
  "Museums and culture",
  "Clean energy",
  "City libraries",
];
let offline = false;
export function fixture(request, url) {
  const p = url.pathname,
    s = url.searchParams;
  if (p === "/api/v1/practice/attempts/" + id(51))
    return {
      body: { id: id(51), state: "DRAFT", contentVersionId: id(11), text: "one two three" },
    };
  if (p === "/api/v1/practice/attempts" && s.has("writingOnly")) {
    if (offline) return { status: 503, body: { detail: "Unavailable" } };
    return {
      body: common(request, url).body.map((a, i) => ({
        ...a,
        title: titles[i],
        contentVersionId: id(11 + i),
      })),
    };
  }
  const type = s.get("type");
  if (p === "/api/v1/practice/attempts") return { body: [] };
  if (p === "/api/v1/content/items" && (type === "READING" || type === "LISTENING")) {
    return {
      body: {
        items: titles.slice(0, 4).map((title, i) => ({
          title,
          type,
          track: "Academic",
          id: id(i + 1),
          versionId: id(i + 11),
          minutes: 15,
          prompt: "Practice",
          difficulty: i % 2 ? "Hard" : "Medium",
          ...(type === "LISTENING" ? { durationMs: 2000, audioHash: "a".repeat(64) } : {}),
          questions: [
            { id: "q1", prompt: "Which city?", choices: ["Paris", "London"] },
            { id: "q2", prompt: "When?", choices: ["Today", "Tomorrow"] },
          ],
        })),
        nextCursor: null,
        levels: ["Medium", "Hard"],
      },
    };
  }
  if (p === "/api/v1/content/items") {
    const base = common(request, new URL(url.origin + p)).body.items;
    const items = titles
      .map((title, i) => ({
        ...base[i % 2],
        id: id(i + 1),
        versionId: id(11 + i),
        title,
        difficulty: i % 2 ? "Hard" : "Medium",
      }))
      .filter(
        (t) =>
          t.versionId > (s.get("cursor") || "") &&
          (!s.has("type") || t.type === s.get("type")) &&
          (!s.has("difficulty") || t.difficulty === s.get("difficulty")) &&
          t.title.toLowerCase().includes((s.get("q") || "").toLowerCase()),
      );
    const n = Number(s.get("limit"));
    return {
      body: {
        items: items.slice(0, n),
        nextCursor: items.length > n ? items[n - 1].versionId : null,
        levels: ["Medium", "Hard"],
      },
    };
  }
  return common(request, url);
}
export async function check(page, origin, artifacts) {
  const shot = async (name, width) => {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 1024 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    await page.screenshot({
      path: artifacts + "/library-" + name + ".png",
      animations: "disabled",
    });
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      name,
    );
  };
  await page.goto(origin + "/#assessment");
  await page.getByRole("button", { name: "Choose a writing task", exact: true }).click();
  await page.waitForURL("**/#learning-hub?skill=writing");
  await page.getByRole("heading", { name: "Writing tasks", exact: true }).waitFor();
  const lib = page.locator(".practice-library"),
    rows = lib.locator("article");
  await rows.nth(7).waitFor();
  assert.ok(
    (await lib.getByRole("link", { name: "Resume" }).getAttribute("href")).includes(id(51)),
  );
  assert.ok(
    (await lib.getByRole("link", { name: "Review" }).getAttribute("href")).includes("assessment"),
  );
  await lib.getByText("Saved progress").click();
  await lib.getByText("3 words").waitFor();
  await shot("desktop", 1440);
  await lib.getByText("Saved progress").click();
  await shot("mobile", 390);
  await shot("small", 320);
  await lib.getByRole("button", { name: "Next", exact: true }).click();
  await lib.getByText(titles[8]).waitFor();
  await lib.getByRole("button", { name: "Previous" }).click();
  await rows.nth(7).waitFor();
  await lib.getByLabel("Difficulty").selectOption("Hard");
  await rows.nth(4).waitFor({ state: "detached" });
  await lib.getByLabel("Progress").selectOption("SUBMITTED");
  await rows.nth(1).waitFor({ state: "detached" });
  await lib.getByRole("searchbox").fill("abroad");
  await lib.getByText(titles[1]).waitFor();
  await lib.getByRole("button", { name: /Try again/ }).click({ trial: true });
  await shot("filtered", 1440);
  await lib.getByRole("searchbox").fill("unmatched");
  await lib.getByText("Clear filters").click();
  await rows.nth(7).waitFor();
  offline = true;
  await page.reload();
  await lib.getByText("Retry").waitFor();
  assert.equal(await lib.getByLabel("Progress").isDisabled(), true);
  offline = false;
  await lib.getByText("Retry").click();
  await lib.getByText("Resume").waitFor();
  for (const skill of ["reading", "listening"]) {
    await page.goto(origin + "/#" + skill + "-studio");
    await lib
      .getByRole("button", { name: skill === "reading" ? "Start passage" : "Start listening" })
      .first()
      .waitFor();
    await shot(skill, 1440);
    await shot(skill + "-mobile", 390);
  }
  await page.goto(origin + "/#speaking-studio");
  await page.getByLabel("Speaking part").selectOption("Part 3");
  assert.equal(await page.locator(".speaking-timer button[aria-pressed]").count(), 1);
  await shot("speaking", 1440);
  await shot("speaking-mobile", 390);
  console.log(
    "PASS library paging, resume, review, search, filters, retry, speaking and responsive layouts",
  );
}
