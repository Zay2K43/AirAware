import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import en from "../../messages/en.json" with { type: "json" };
import es from "../../messages/es.json" with { type: "json" };
import { buildSample } from "../../shared/samples";
import { houstonToUtc } from "../../src/lib/time";
import { today } from "./data";

const day = (page: Page, value: "today" | "tomorrow") => page.locator(`input[name="day"][value="${value}"]`);
const answer = (page: Page) => page.locator("[data-answer]");

// 7:30 pm: the last start time of the day has passed.
async function open(page: Page, at = houstonToUtc(today, 19, 30), lang = "en") {
  const server = { old: false };
  await page.clock.install({ time: new Date(at) });
  await page.route("**/data/airaware.json", (route) => {
    const made = buildSample("orange-ozone-day", today, at) as { sources: { noaaOzone: { issuedAt: string } } };
    if (server.old) made.sources.noaaOzone.issuedAt = houstonToUtc("2027-04-09", 6);
    return route.fulfill({ json: made });
  });
  await page.goto(`/${lang}/`);
  return server;
}
async function choose(page: Page) {
  await page.locator('input[value="central"]').click();
  await page.locator('input[value="sports"]').click();
}
/** Once the questions have shrunk, the choice is with the start times. */
const openTimes = (page: Page) => page.locator('[data-summary="startHour"]').click();
const comeBack = (page: Page) => page.evaluate(() => void document.dispatchEvent(new Event("visibilitychange")));

test("when today's hours are over, offers tomorrow and says which day the answer is for", async ({ page }) => {
  await open(page);
  await choose(page);
  await expect(page.getByText(en["state.dayOver"]).first()).toBeVisible();
  await page.getByRole("button", { name: en["day.planTomorrow"] }).click();
  await page.locator('input[value="16"]').click();
  await expect(answer(page)).toContainText("This answer is for tomorrow, April 13.");
  await expect(page.getByRole("banner")).not.toContainText(/today/i);
  await expect(answer(page)).not.toContainText(/today/i);
  await answer(page).locator("summary").click();
  await expect(answer(page).locator("[data-why]")).toContainText("This answer is for tomorrow");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("in Spanish, never says hoy about tomorrow, and starts with today next time", async ({ page }) => {
  await open(page, houstonToUtc(today, 9), "es");
  await choose(page);
  await page.locator('input[value="16"]').click();
  await openTimes(page);
  await expect(day(page, "today")).toBeChecked();
  await day(page, "tomorrow").check();
  await expect(answer(page)).toContainText("mañana");
  await expect(answer(page)).not.toContainText(/\bhoy\b/i);
  await page.reload();
  await openTimes(page);
  await expect(day(page, "today")).toBeChecked();
});

test("goes back to today and says so when tomorrow's data gets too old", async ({ page }) => {
  const server = await open(page, houstonToUtc(today, 9));
  await choose(page);
  await page.locator('input[value="16"]').click();
  await openTimes(page);
  await day(page, "tomorrow").check();
  server.old = true;
  await comeBack(page);
  await expect(page.getByText(en["day.gone"]).first()).toBeVisible();
  await expect(day(page, "tomorrow")).toHaveCount(0);
  await expect(answer(page)).not.toContainText("This answer is for tomorrow");
});

test("stops saying tomorrow can't be planned once it can again", async ({ page }) => {
  const server = await open(page, houstonToUtc(today, 9));
  await choose(page);
  await page.locator('input[value="16"]').click();
  await openTimes(page);
  await day(page, "tomorrow").check();
  server.old = true;
  await comeBack(page);
  await expect(page.getByText(en["day.gone"]).first()).toBeVisible();
  server.old = false;
  await comeBack(page);
  await expect(page.getByText(en["day.gone"])).toHaveCount(0);
});

test("after midnight the chosen day is simply today", async ({ page }) => {
  await open(page, houstonToUtc(today, 23, 58));
  await choose(page);
  await page.getByRole("button", { name: en["day.planTomorrow"] }).click();
  await page.locator('input[value="16"]').click();
  await expect(answer(page)).toContainText("This answer is for tomorrow");
  await page.clock.runFor("05:00");
  await expect(answer(page)).not.toContainText("This answer is for tomorrow");
  await expect(answer(page)).toBeVisible();
});

test("is not offered until an area is chosen", async ({ page }) => {
  await open(page, houstonToUtc(today, 9));
  await expect(page.locator('input[name="day"]')).toHaveCount(0);
  await expect(page.getByText(es["day.tomorrow"].text)).toHaveCount(0);
});
