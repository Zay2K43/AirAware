import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import en from "../../messages/en.json" with { type: "json" };
import es from "../../messages/es.json" with { type: "json" };

const pages = ["", "en/", "es/", "en/rules/", "es/rules/", "en/privacy/", "es/privacy/", "not-a-page/"];

function sentences(path: string) {
  if (path.startsWith("en/")) return [en["safety.sentence"]];
  if (path.startsWith("es/")) return [es["safety.sentence"].text];
  return [en["safety.sentence"], es["safety.sentence"].text];
}

for (const scripts of [true, false]) {
  test.describe(`scripts ${scripts ? "on" : "off"}`, () => {
    test.use({ javaScriptEnabled: scripts });
    for (const path of pages) {
      // With scripts on, "/" moves on to a language page at once.
      if (scripts && path === "") continue;
      test(`/${path} shows the safety sentence`, async ({ page }) => {
        await page.goto(`/${path}`);
        for (const sentence of sentences(path)) await expect(page.getByText(sentence)).toBeVisible();
        await expect(page.locator("h1")).toHaveCount(1);
      });
    }
  });
}

for (const path of pages.filter(Boolean)) {
  test(`/${path} has no accessibility problems`, async ({ page }) => {
    await page.goto(`/${path}`);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test("the first Tab offers to skip to the main content", async ({ page }) => {
  await page.goto("/en/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: en["skip.toContent" as keyof typeof en] })).toBeFocused();
});
