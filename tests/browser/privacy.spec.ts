// The privacy promise, checked: only our own site is contacted, no cookie, one storage entry.
import { expect, test } from "@playwright/test";
import en from "../../messages/en.json" with { type: "json" };
import es from "../../messages/es.json" with { type: "json" };
import { loadSample } from "./data";

test("the whole app, in both languages, keeps the privacy promise", async ({ page, context, baseURL }) => {
  const own = new URL(baseURL!).origin;
  const requests: string[] = [];
  context.on("request", (request) => requests.push(request.url()));
  await loadSample(page, "orange-ozone-day");

  await page.goto("/");
  await page.waitForURL(/\/en\/$/);
  await page.locator('input[value="central"]').click();
  await page.locator('input[value="sports"]').click();
  await page.locator('input[value="16"]').click();
  await page.locator("[data-why] summary").click();
  for (const link of [en["page.rules"], en["page.privacy"]]) {
    await page.getByRole("contentinfo").getByRole("link", { name: link }).click();
    await page.waitForLoadState("networkidle");
  }
  await page.getByRole("banner").getByRole("link").click();
  await expect(page).toHaveURL(/\/es\/privacy\/$/);
  await page.getByRole("contentinfo").getByRole("link", { name: es["page.rules"].text }).click();
  await page.goto("/es/");
  await expect(page.locator("[data-answer]")).toBeVisible();
  await page.waitForLoadState("networkidle");

  expect(requests.length).toBeGreaterThan(10);
  expect(requests.filter((url) => new URL(url).origin !== own && !url.startsWith("data:"))).toEqual([]);
  expect(await context.cookies()).toEqual([]);
  const stored = await page.evaluate(() => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage).filter((k) => !k.startsWith("__next")) }));
  expect(stored).toEqual({ local: ["airaware.v1"], session: [] });
});

for (const lang of ["en", "es"] as const) {
  test(`/${lang}/privacy/ says it is a draft and links to the host's statement`, async ({ page }) => {
    const word = (key: keyof typeof en) => (lang === "en" ? en[key] : es[key].text);
    await page.goto(`/${lang}/privacy/`);
    for (const key of ["privacy.collect", "privacy.device", "privacy.none", "privacy.host", "privacy.draft"] as const) {
      await expect(page.getByText(word(key))).toBeVisible();
    }
    await expect(page.getByRole("link", { name: word("privacy.hostLink") })).toHaveAttribute("href", /docs\.github\.com/);
  });
}
