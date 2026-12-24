import { expect, test } from "@playwright/test";

test("a clinician can decide, answer and copy, with nothing sent or stored", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/preview/clinical-review/");
  expect(await page.locator("[data-item]").count()).toBeGreaterThanOrEqual(30);
  await expect(page.locator("[data-question]")).toHaveCount(9);
  const sent: string[] = [];
  page.on("request", (request) => sent.push(request.url()));

  await page.getByLabel("Your role (not your name)").fill("pulmonologist");
  await page.getByLabel("Clinician 2").check();
  await page.locator('[data-question="hazardous"] textarea').fill("Same as purple.");
  const first = page.locator('[data-item="air-good-recess"]');
  await expect(first).toContainText("air-good-short version 0.1-draft");
  await first.getByLabel("Reject").check();
  await first.getByLabel("Comment").fill("Too short.");
  await page.getByRole("button", { name: "Copy my review" }).click();

  const review = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  expect(review).toMatchObject({ role: "pulmonologist", clinician: 2, questions: { hazardous: "Same as purple." } });
  expect(review.items).toEqual([{ id: "air-good-recess", fingerprint: expect.stringMatching(/^[0-9a-f]{16}$/), decision: "reject", comment: "Too short." }]);
  expect(sent).toEqual([]);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});
