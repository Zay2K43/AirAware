import { expect, test } from "@playwright/test";
import en from "../../messages/en.json" with { type: "json" };

test("a reviewer can approve, correct and copy, with nothing sent", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/preview/review-es/");
  await expect(page.locator("[data-message]")).toHaveCount(Object.keys(en).length);
  const sent: string[] = [];
  page.on("request", (request) => sent.push(request.url()));

  await page.getByLabel("Your role (not your name)").fill("Spanish reviewer");
  await page.locator('[data-message="app.tagline"]').getByLabel("Approve").check();
  await page.locator('[data-message="safety.sentence"]').getByLabel("Correction").fill("Texto nuevo.");
  await page.getByRole("button", { name: "Copy my review" }).click();

  const review = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  expect(review.role).toBe("Spanish reviewer");
  expect(review.items.map((i: { key: string; decision: string }) => [i.key, i.decision])).toEqual([
    ["app.tagline", "approve"],
    ["safety.sentence", "correct"],
  ]);
  expect(review.items[0].fingerprint).toMatch(/^[0-9a-f]{16}$/);
  expect(sent).toEqual([]);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});
