import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import air from "../../rules/air.json" with { type: "json" };
import heat from "../../rules/heat.json" with { type: "json" };
import en from "../../messages/en.json" with { type: "json" };
import es from "../../messages/es.json" with { type: "json" };

const ids = [...air.rules, ...heat.rules].map((r) => r.id);

for (const lang of ["en", "es"] as const) {
  const word = (key: keyof typeof en) => (lang === "en" ? en[key] : es[key].text);

  test(`/${lang}/rules/ shows every rule as a draft, with no accessibility problems`, async ({ page }) => {
    await page.goto(`/${lang}/rules/`);
    await expect(page.locator("[data-rule]")).toHaveCount(ids.length);
    expect(await page.locator("[data-rule]").evaluateAll((all) => all.map((e) => (e as HTMLElement).dataset.rule))).toEqual(ids);
    await expect(page.locator("[data-rule] [data-draft]")).toHaveCount(ids.length);
    await expect(page.getByText(word("rules.testValue")).first()).toBeVisible();
    await expect(page.getByText(word("why.credits"))).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test("fits a phone without scrolling sideways", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/es/rules/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
