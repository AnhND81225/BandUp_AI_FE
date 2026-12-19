import assert from "node:assert/strict";
import { fixture as common } from "./rounded-ui.mjs";
const id = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
let position = 3,
  saved = {},
  revision = 0;
export function fixture(request, url) {
  if (url.pathname.startsWith("/api/v1/practice/exams/" + id(911))) {
    if (request.method() !== "GET") {
      const input = request.postDataJSON();
      assert.equal(input.expectedRevision, revision);
      assert.deepEqual(input.answers, {});
      assert.equal(input.writing, "A separate essay.");
      saved = { writing: input.writing };
      revision++;
      if (request.method() === "POST") {
        position = 4;
        saved = {};
        revision = 0;
      }
    }
    return {
      body: {
        id: id(911),
        state: "ACTIVE",
        sectionCount: 4,
        title: "Four skills",
        expiresAt: new Date(Date.now() + 60000).toISOString(),
        serverNow: new Date().toISOString(),
        section: {
          position,
          revision,
          answers: saved,
          content: {
            type: position === 3 ? "WRITING" : "SPEAKING",
            title: "Transport",
            questions: [],
            prompt: "Discuss buses.",
          },
        },
      },
    };
  }
  if (url.pathname === "/api/v1/admin/content/items")
    return {
      body: [
        {
          id: id(888),
          item_id: id(889),
          state: "DRAFT",
          bankStatus: "SOURCE_REQUIRED",
          type: "READING",
          track: "Academic",
          revision: 1,
          title: "Library hours",
          author_id: "settings-fixture",
        },
      ],
    };
  return common(request, url);
}
export async function check(page, origin, artifacts) {
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.goto(origin + "/#settings");
  await page.getByLabel("Daily reminder time").fill("00:00");
  await button("Set reminder").click();
  await page.goto(origin + "/#today");
  await button("Dismiss for today").click();
  await page.reload();
  await page.getByRole("heading", { name: "Learning Journey", exact: true }).waitFor();
  assert.equal(await button("Dismiss for today").count(), 0);
  await page.goto(origin + "/#admin");
  await button("Content").click();
  await page.getByText(/Content readiness/).click();
  const bank = page.locator("details").filter({ hasText: "Content readiness" }).first();
  await bank.getByText("Reading", { exact: true }).click();
  await bank.getByText(/Library hours.*Check display rights/).waitFor();
  await bank.screenshot({ path: artifacts + "/m12-readiness.png" });
  await bank.locator("select").selectOption("General Training");
  assert.equal(await bank.getByText(/Library hours/).count(), 0);
  await page.goto(origin + "/#ai-studio");
  await button("Choose a scenario").click();
  await button("Housing").click();
  assert.match(await page.locator("#voice-topic").inputValue(), /tenant/);
  await page.goto(origin + "/#writing-studio?content=" + id(2) + "&version=" + id(12));
  await page.getByText("Brainstorm & outline", { exact: true }).click();
  await page.getByLabel("What position will you defend?").fill("Libraries should stay open later.");
  await button("Append to draft").click();
  assert.match(await page.locator("#essay-editor").inputValue(), /Libraries/);
  await page.goto(origin + "/#exam-center?attempt=" + id(911));
  await page.getByRole("textbox",{name:"Your essay",exact:true}).fill("A separate essay.");
  await button("Save essay").click();
  await page.getByText("Response saved").waitFor();
  await page.reload();
  assert.equal(

    await page.getByRole("textbox",{name:"Your essay",exact:true}).inputValue(),
    "A separate essay.",
  );
  page.once("dialog", (dialog) => dialog.accept());
  await button("Submit Writing").click();
  await button("Record response").waitFor();
  assert.equal(await button("Record response").isDisabled(), true);
  assert.equal(await page.locator("#coach-question").count(), 0);
  console.log("PASS four-skill Writing save, reload, lock and Speaking consent");
  console.log(
    "PASS M12 reminder, admin readiness and track filter, roleplay selection, outline insertion",
  );
}
