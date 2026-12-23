import { expect, test } from "@playwright/test";
import en from "../../messages/en.json" with { type: "json" };
import es from "../../messages/es.json" with { type: "json" };
import { useSample } from "./data";

test("shows how old the data is", async ({ page }) => {
  await useSample(page, "good-day");
  await page.goto("/en/");
  await expect(page.getByText("Air data from 6 am.")).toBeVisible();
});

test("shows the date too when the data is not from today", async ({ page }) => {
  await useSample(page, "all-old");
  await page.goto("/en/");
  await expect(page.getByText("Air data from April 9, 6:45 am.")).toBeVisible();
});

for (const [name, setup] of [
  ["paused", (page) => useSample(page, "paused")],
  ["an unknown version", (page) => useSample(page, "unknown-version")],
  ["a broken file", (page) => useSample(page, "broken")],
  ["a failed download", (page) => page.route("**/data/airaware.json", (route) => route.fulfill({ status: 500 }))],
] as [string, (page: import("@playwright/test").Page) => Promise<unknown>][]) {
  test(`${name}: says there is not enough data, keeps the safety sentence, gives no advice`, async ({ page }) => {
    await setup(page);
    await page.goto("/en/");
    await expect(page.getByRole("heading", { name: en["data.notEnough"] })).toBeVisible();
    await expect(page.getByRole("link", { name: en["link.airnow"] })).toHaveAttribute("href", /airnow\.gov/);
    await expect(page.getByText(en["safety.sentence"])).toBeVisible();
    await expect(page.getByText(en["answer.placeholder"])).toHaveCount(0);
  });
}

test("the Spanish page links to AirNow in Spanish", async ({ page }) => {
  await useSample(page, "paused");
  await page.goto("/es/");
  await expect(page.getByRole("link", { name: es["link.airnow"].text })).toHaveAttribute("href", "https://espanol.airnow.gov/");
});
