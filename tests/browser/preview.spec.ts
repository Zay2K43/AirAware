import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 360, height: 800 } });

test("preview shows all six categories and has no accessibility problems", async ({ page }) => {
  await page.goto("/preview/");
  for (const name of ["Good", "Moderate", "Unhealthy for Sensitive Groups", "Unhealthy", "Very Unhealthy", "Hazardous"]) {
    await expect(page.locator("[data-badges]").getByText(name, { exact: true })).toBeVisible();
  }
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("choices are tall enough to tap, work by keyboard and fit at 200% text", async ({ page }) => {
  await page.goto("/preview/");
  for (const choice of await page.locator("[data-choice]").all()) {
    expect((await choice.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await page.getByRole("radio", { name: "Central Houston" }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: "North" })).toBeChecked();

  // A wide font too, so this catches what happens on phones with wider system fonts.
  await page.addStyleTag({ content: "html { font-size: 200% } body { font-family: Verdana, sans-serif }" });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
