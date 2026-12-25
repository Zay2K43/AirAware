import { expect, test, type Page } from "@playwright/test";
import en from "../../messages/en.json" with { type: "json" };
import es from "../../messages/es.json" with { type: "json" };
import { loadSample } from "./data";

/** Replaces the phone's share menu: "works", "cancelled" or "none". */
async function open(page: Page, lang: "en" | "es", menu: "works" | "cancelled" | "none") {
  await page.addInitScript((kind) => {
    const shared: unknown[] = [];
    Object.assign(window, { shared, copied: "" });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value:
        kind === "none"
          ? undefined
          : async (data: unknown) => {
              shared.push(data);
              if (kind === "cancelled") throw new DOMException("cancelled", "AbortError");
            },
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (text: string) => void Object.assign(window, { copied: text }) },
    });
  }, menu);
  await loadSample(page, "orange-ozone-day");
  await page.goto(`/${lang}/`);
  for (const value of ["central", "sports", "16"]) await page.locator(`input[value="${value}"]`).click();
  return page.getByRole("contentinfo").getByRole("button");
}
const state = (page: Page) =>
  page.evaluate(() => {
    const { shared, copied } = window as unknown as { shared: { title: string; url: string }[]; copied: string };
    return { shared, copied };
  });

test("shares only the app's name and its address in this language", async ({ page, baseURL }) => {
  const button = await open(page, "es", "works");
  await expect(button).toHaveText(es["share.button"].text);
  await button.click();
  expect((await state(page)).shared).toEqual([{ title: "AirAware", url: `${baseURL}/es/` }]);
});

test("copies the link where there is no share menu", async ({ page, baseURL }) => {
  await (await open(page, "en", "none")).click();
  await expect(page.getByRole("contentinfo")).toContainText(en["share.copied"]);
  expect((await state(page)).copied).toBe(`${baseURL}/en/`);
});

test("does nothing when the parent cancels", async ({ page }) => {
  await (await open(page, "en", "cancelled")).click();
  await expect(page.getByRole("contentinfo")).not.toContainText(en["share.copied"]);
  expect((await state(page)).copied).toBe("");
});

test("is offered on the home page only", async ({ page }) => {
  await page.goto("/en/rules/");
  await expect(page.getByRole("contentinfo").getByRole("button")).toHaveCount(0);
});
