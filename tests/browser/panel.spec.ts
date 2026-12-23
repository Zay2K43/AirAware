import { expect, test } from "@playwright/test";
import en from "../../messages/en.json" with { type: "json" };
import es from "../../messages/es.json" with { type: "json" };

test("the preview shows every form of the panel in both languages", async ({ page }) => {
  await page.goto("/preview/");
  for (const text of ["Before 11 am", "After 5 pm", "9 am to 11 am", "Morning, 6 to 11 am", "Midday, 11 am to 3 pm", "Afternoon, 3 to 8 pm", "Morning", "Antes de las 11 a. m.", "Después de las 5 p. m."]) {
    await expect(page.locator("[data-panel]").getByText(text, { exact: true }).first()).toBeVisible();
  }
});

test("no panel ever shows a category, a category color or AQI", async ({ page }) => {
  await page.goto("/preview/");
  const panels = page.locator("[data-panel]");
  expect(await panels.count()).toBeGreaterThan(10);
  await expect(panels.locator("[data-category]")).toHaveCount(0);
  const names = Object.entries(en).filter(([k]) => k.startsWith("category.")).map(([, v]) => v)
    .concat(Object.entries(es).filter(([k]) => k.startsWith("category.")).map(([, v]) => v.text));
  for (const text of await panels.allInnerTexts()) {
    expect(text).not.toMatch(/AQI|ICA/);
    for (const name of names) expect(text).not.toContain(name);
  }
});
