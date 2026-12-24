import { expect, test, type Page } from "@playwright/test";
import en from "../../messages/en.json" with { type: "json" };
import es from "../../messages/es.json" with { type: "json" };
import { loadSample } from "./data";

async function choose(page: Page, lang: "en" | "es", time = "16") {
  await loadSample(page, "orange-ozone-day");
  await page.goto(`/${lang}/`);
  await page.locator('input[value="central"]').click();
  await page.locator('input[value="sports"]').click();
  await page.locator(`input[value="${time}"]`).click();
}

const message = (key: string) => (en as Record<string, string>)[key];

test("tapping three choices shows the orange answer in the fixed order", async ({ page }) => {
  await choose(page, "en");
  const parts = [
    page.getByRole("heading", { name: message("headline.earlier") }),
    page.getByText(message("reason.ozone")),
    page.getByText(message("air.usg.long")),
    page.getByText(en["safety.sentence"]),
    page.getByText("Air data from"),
  ];
  // Positions are measured from the top of the screen, which may be scrolled, so only their order counts.
  let above = -Infinity;
  for (const part of parts) {
    const top = (await part.boundingBox())!.y;
    expect(top).toBeGreaterThan(above);
    above = top;
  }
  await expect(page.locator("[data-panel]").getByText(message("panel.morningPart"))).toBeVisible();
  await expect(page.getByText("If it stays at 4 pm")).toBeVisible();
});

for (const time of ["16", "flexible"]) {
  test(`on a small phone the answer is on screen after the last tap: ${time}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 600 });
    await choose(page, "en", time);
    await expect(page.locator("[data-answer] h2")).toBeInViewport({ ratio: 1 });
  });
}

test("the category, number and color match the answer", async ({ page }) => {
  await choose(page, "en");
  const card = page.locator("[data-answer]");
  await expect(card.locator("[data-category]")).toHaveAttribute("data-category", "usg");
  await expect(card.locator("[data-category]")).toHaveText(en["category.usg"]);
  await expect(card.getByText("AQI 112")).toBeVisible();
  await expect(card.getByText(message("air.regionNote"))).toBeVisible();
});

test("a flexible choice is labeled for the activity, in Spanish too", async ({ page }) => {
  await choose(page, "es", "flexible");
  await expect(page.getByText((es as Record<string, { text: string }>)["adjust.activity"].text)).toBeVisible();
});

test("the preview shows a good day, an orange day and an indoors day", async ({ page }) => {
  await page.goto("/preview/");
  const examples = page.locator("[data-examples]");
  await expect(examples.locator("[data-answer]")).toHaveCount(3);
  for (const key of ["headline.goodAllDay", "headline.earlier", "headline.indoors"]) {
    await expect(examples.getByRole("heading", { name: message(key) })).toBeVisible();
  }
});
