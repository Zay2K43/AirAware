import { expect, test } from "@playwright/test";

const english = "Test version. Do not use for decisions.";
const spanish = "Versión de prueba. No la use para tomar decisiones.";

for (const { path, texts } of [
  { path: "/en/", texts: [english] },
  { path: "/es/", texts: [spanish] },
  // The language is unknown on the "not found" page, so it shows both.
  { path: "/fr/", texts: [english, spanish] },
]) {
  test(`${path} has the test banner and asks search engines to stay away`, async ({ page }) => {
    await page.goto(path);
    for (const text of texts) await expect(page.getByText(text)).toBeVisible();
    const robots = await page
      .locator('meta[name="robots"]')
      .evaluateAll((tags) => tags.map((tag) => tag.getAttribute("content")).join(","));
    expect(robots).toContain("noindex");
    expect(robots).toContain("nofollow");
  });
}
