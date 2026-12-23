import { expect, test } from "@playwright/test";

for (const [lang, line] of [
  ["en", "Find the better time to be active outside today."],
  ["es", "Encuentre el mejor momento para estar activo al aire libre hoy."],
]) {
  test(`/${lang}/ is marked as ${lang}`, async ({ page }) => {
    await page.goto(`/${lang}/`);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.getByText(line)).toBeVisible();
  });
}

test.describe("a Spanish browser", () => {
  test.use({ locale: "es-MX" });
  test("is sent from / to /es/", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/es\/$/);
  });
});

test("an English browser is sent from / to /en/", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/en\/$/);
});

test.describe("with scripts turned off", () => {
  test.use({ javaScriptEnabled: false });
  test("/ shows both language links", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("main").getByRole("link", { name: "English" })).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: "Español" })).toBeVisible();
  });
});

test("an unknown language shows page not found", async ({ page }) => {
  const response = await page.goto("/fr/");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("Page not found.")).toBeVisible();
});
