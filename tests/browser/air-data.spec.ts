import { expect, test } from "@playwright/test";
import en from "../../messages/en.json" with { type: "json" };
import es from "../../messages/es.json" with { type: "json" };
import { loadSample } from "./data";

test("while loading, shows gray shapes and tells screen readers", async ({ page }) => {
  await page.route("**/data/airaware.json", () => {}); // never answers
  await page.goto("/en/");
  await expect(page.locator("[data-loading]")).toBeVisible();
  await expect(page.getByRole("status")).toHaveText(en["data.loading" as keyof typeof en]);
});

test("shows how old the data is", async ({ page }) => {
  await loadSample(page, "good-day");
  await page.goto("/en/");
  await expect(page.getByText("Air data from 6 am.")).toBeVisible();
});

test("shows the date too when the data is not from today", async ({ page }) => {
  await loadSample(page, "all-old");
  await page.goto("/en/");
  await expect(page.getByText("Air data from April 9, 6:45 am.")).toBeVisible();
});

for (const [name, setup] of [
  ["paused", (page) => loadSample(page, "paused")],
  ["an unknown version", (page) => loadSample(page, "unknown-version")],
  ["a broken file", (page) => loadSample(page, "broken")],
  ["a failed download", (page) => page.route("**/data/airaware.json", (route) => route.fulfill({ status: 500 }))],
] as [string, (page: import("@playwright/test").Page) => Promise<unknown>][]) {
  test(`${name}: says there is not enough data, keeps the safety sentence, gives no advice`, async ({ page }) => {
    await setup(page);
    await page.goto("/en/");
    await expect(page.getByRole("heading", { name: en["data.notEnough"] })).toBeVisible();
    await expect(page.getByRole("link", { name: en["link.airnow"] })).toHaveAttribute("href", /airnow\.gov/);
    await expect(page.getByText(en["safety.sentence"])).toBeVisible();
    await expect(page.locator("[data-answer]")).toHaveCount(0);
  });
}

test("the Spanish page links to AirNow in Spanish", async ({ page }) => {
  await loadSample(page, "paused");
  await page.goto("/es/");
  await expect(page.getByRole("link", { name: es["link.airnow"].text })).toHaveAttribute("href", "https://espanol.airnow.gov/");
});
