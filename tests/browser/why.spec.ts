import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import en from "../../messages/en.json" with { type: "json" };
import es from "../../messages/es.json" with { type: "json" };
import { loadSample } from "./data";

async function open(page: Page, lang: "en" | "es", sample: Parameters<typeof loadSample>[1] = "orange-ozone-day") {
  await loadSample(page, sample);
  await page.goto(`/${lang}/`);
  await page.locator('input[value="central"]').click();
  await page.locator('input[value="sports"]').click();
  await page.locator('input[value="16"]').click();
  return page.locator("[data-why]");
}

test("is closed at first and opens by keyboard", async ({ page }) => {
  const why = await open(page, "en");
  const summary = why.locator("summary");
  await expect(summary).toHaveText(en["why.summary"]);
  await expect(why.getByText(en["why.area"])).toBeHidden();
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(why.getByText(en["why.area"])).toBeVisible();
  await expect(why.locator("dd")).toHaveText(["air-usg-long", "0.1-draft", "EPA-456/F-14-003"]);
  await expect(why.locator("dt")).toHaveText([en["why.ruleId"], en["why.version"], en["why.source"]]);
  for (const start of ["AirNow forecast issued", "Latest air reading", "Hourly ozone and particle forecast from", "Heat forecast updated"]) {
    await expect(why).toContainText(start);
  }
  await expect(why.getByRole("link", { name: en["page.rules"] })).toHaveAttribute("href", /\/en\/rules\/$/);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("is in Spanish on the Spanish page", async ({ page }) => {
  const why = await open(page, "es");
  await why.locator("summary").click();
  await expect(why.getByText(es["why.area"].text)).toBeVisible();
  await expect(why.locator("dt")).toHaveText(["Regla", "Versión", "Fuente"]);
  await expect(why.locator("dd").first()).toHaveText("air-usg-long");
});

test("translates a source that is still waiting, on the Spanish page", async ({ page }) => {
  const why = await open(page, "es", "hot-day");
  await why.locator("summary").click();
  await expect(why.locator("dd").first()).toHaveText(/^heat-/);
  await expect(why).toContainText(es["rules.sourceWaiting"].text);
  await expect(why).not.toContainText("awaiting clinicians");
});

test("leaves out the heat line when heat is missing", async ({ page }) => {
  const why = await open(page, "en", "missing-heat");
  await why.locator("summary").click();
  await expect(why.getByText(en["why.area"])).toBeVisible();
  await expect(why).not.toContainText("Heat forecast updated");
});
