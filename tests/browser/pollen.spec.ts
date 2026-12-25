import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { loadSample } from "./data";

test("shows the counts on the preview page, and only there", async ({ page }) => {
  await page.goto("/preview/pollen/");
  const weekday = page.locator("[data-pollen]").first();
  await expect(weekday).toContainText("Pollen and mold in Houston");
  await expect(weekday).toContainText("Today's count");
  await expect(weekday).toContainText("This is one sample for the whole city. It does not change the advice above.");
  await expect(page.locator('[data-pollen]:has-text("Friday\'s count")').first()).toBeVisible();
  await expect(page.getByText("Pollen count unavailable.").first()).toBeVisible();
  await expect(page.locator('[data-pollen]:has-text("viernes")').first()).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("the live screens and their code say nothing about pollen", async ({ page }) => {
  // Addresses only: reading a response while it is still arriving makes the test depend on timing.
  const files = new Set<string>();
  page.on("request", (request) => {
    if (/\.(js|css)$/.test(new URL(request.url()).pathname)) files.add(request.url());
  });
  await loadSample(page, "orange-ozone-day");
  for (const lang of ["en", "es"]) {
    await page.goto(`/${lang}/`);
    await expect(page.locator("body")).not.toContainText(/pollen|polen/i);
  }
  expect(files.size).toBeGreaterThan(0);
  const code = await Promise.all([...files].map(async (url) => (await page.request.get(url)).text()));
  expect(code.join("\n")).not.toMatch(/pollen and mold|polen y moho/i);
});
