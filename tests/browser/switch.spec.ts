import { expect, test, type Page } from "@playwright/test";
import en from "../../messages/en.json" with { type: "json" };
import { loadSample } from "./data";

const header = (page: Page) => page.getByRole("banner").getByRole("link");
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("airaware.v1") ?? "{}"));

test("the header offers only the other language, marked as that language", async ({ page }) => {
  await page.goto("/en/");
  await expect(header(page)).toHaveText(["Español"]);
  await expect(header(page)).toHaveAttribute("lang", "es");
  await page.goto("/es/");
  await expect(header(page)).toHaveText(["English"]);
  await expect(header(page)).toHaveAttribute("lang", "en");
});

test("switching keeps the page and the choices, and saves the language", async ({ page }) => {
  await loadSample(page, "orange-ozone-day");
  await page.goto("/en/");
  await page.locator('input[value="central"]').click();
  await page.locator('input[value="sports"]').click();
  await page.locator('input[value="16"]').click();
  await header(page).click();
  await expect(page).toHaveURL(/\/es\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.locator("[data-answer]")).toBeVisible();
  await expect(page.locator("[data-question]")).toHaveCount(0);
  expect((await saved(page)).language).toBe("es");
});

test("switching on another page stays on that page", async ({ page }) => {
  await page.goto("/en/");
  await page.getByRole("link", { name: en["page.privacy"] }).click();
  await expect(page).toHaveURL(/\/en\/privacy\/$/);
  await header(page).click();
  await expect(page).toHaveURL(/\/es\/privacy\/$/);
});

test("switching works from the rules page and from 'page not found'", async ({ page }) => {
  await page.goto("/en/rules/");
  await header(page).click();
  await expect(page).toHaveURL(/\/es\/rules\/$/);
  await page.goto("/fr/");
  await page.getByRole("banner").getByRole("link", { name: "Español" }).click();
  await expect(page).toHaveURL(/\/es\/$/);
});

test.describe("the saved language", () => {
  test.use({ locale: "es-MX" });
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("airaware.v1", JSON.stringify({ language: "en" })));
  });

  test("wins over the browser's at /", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/en\/$/);
  });

  test("never redirects a language address", async ({ page }) => {
    await page.goto("/es/");
    await page.waitForLoadState("networkidle");
    await expect(page).toHaveURL(/\/es\/$/);
  });
});
