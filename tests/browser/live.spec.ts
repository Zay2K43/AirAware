// The page stays open for hours: it has to keep up with the clock and the data.
import { expect, test, type Page } from "@playwright/test";
import en from "../../messages/en.json" with { type: "json" };
import es from "../../messages/es.json" with { type: "json" };
import { buildSample, type SampleName } from "../../shared/samples";
import { houstonToUtc } from "../../src/lib/time";
import { today } from "./data";

const answer = (page: Page) => page.locator("[data-answer]");
const announced = (page: Page) => page.getByRole("status");

/** A clock that can be moved, and a data file that can be swapped or broken. */
async function open(page: Page, at = houstonToUtc(today, 6, 45)) {
  const server: { sample: SampleName | "broken"; downloads: number } = { sample: "orange-ozone-day", downloads: 0 };
  await page.clock.install({ time: new Date(at) });
  await page.route("**/data/airaware.json", (route) => {
    server.downloads++;
    return server.sample === "broken" ? route.abort() : route.fulfill({ json: buildSample(server.sample, today, at) });
  });
  await page.goto("/en/");
  await page.locator('input[value="central"]').click();
  await page.locator('input[value="sports"]').click();
  await page.locator('input[value="16"]').click();
  await expect(answer(page)).toBeVisible();
  return server;
}
const comeBack = (page: Page) => page.evaluate(() => void document.dispatchEvent(new Event("visibilitychange")));

test("downloads the data again every 5 minutes", async ({ page }) => {
  const server = await open(page);
  server.sample = "red-ozone-day";
  await page.clock.fastForward("05:01");
  await expect(answer(page)).toContainText(en["headline.indoors"]);
  await expect(announced(page)).toHaveText(en["headline.indoors"]);
});

test("downloads the data again when the parent comes back to the tab", async ({ page }) => {
  const server = await open(page);
  server.sample = "red-ozone-day";
  await comeBack(page);
  await expect(answer(page)).toContainText(en["headline.indoors"]);
});

test("keeps what it has when a new download fails", async ({ page }) => {
  const server = await open(page);
  server.sample = "broken";
  const before = server.downloads;
  await page.clock.fastForward("05:01");
  await expect.poll(() => server.downloads).toBeGreaterThan(before);
  await expect(answer(page)).toBeVisible();
});

test("stops the advice when the data is paused", async ({ page }) => {
  const server = await open(page);
  server.sample = "paused";
  await comeBack(page);
  await expect(answer(page)).toHaveCount(0);
  await expect(page.getByText(en["data.noAdvice"])).toBeVisible();
});

test("recovers when the first download failed", async ({ page }) => {
  let broken = true;
  await page.clock.install({ time: new Date(houstonToUtc(today, 6, 45)) });
  await page.route("**/data/airaware.json", (route) => (broken ? route.abort() : route.fulfill({ json: buildSample("good-day", today) })));
  await page.goto("/en/");
  await expect(page.getByText(en["data.noAdvice"])).toBeVisible();
  broken = false;
  await page.clock.fastForward("05:01");
  await expect(page.locator('input[value="central"]')).toBeVisible();
});

test("asks for a new time when the chosen one passes, and says so once", async ({ page }) => {
  await open(page, houstonToUtc(today, 15, 58));
  await page.clock.fastForward("03:00");
  await expect(answer(page)).toHaveCount(0);
  await expect(page.locator('[data-question="startHour"]')).toBeVisible();
  await expect(page.locator('[data-question="areaId"]')).toHaveCount(0);
  await expect(announced(page)).toHaveText(en["time.passed"]);
});

test("moves on when data grows too old while the page is open", async ({ page }) => {
  const server = await open(page);
  server.sample = "broken";
  await page.clock.fastForward("49:00:00");
  await expect(answer(page)).toHaveCount(0);
  await expect(page.getByText(en["data.noAdvice"])).toBeVisible();
});

test("installs no service worker", async ({ page }) => {
  await open(page);
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
});

test("links to AirNow's page for the Houston reporting area", async ({ page }) => {
  await page.route("**/data/airaware.json", (route) => route.abort());
  await page.goto("/en/");
  await expect(page.getByRole("link", { name: en["link.airnow"] })).toHaveAttribute(
    "href",
    "https://www.airnow.gov/?reportingArea=Houston-Galveston-Brazoria&stateCode=TX",
  );
});

test("says today's hours are over when the chosen time has passed and none is left", async ({ page }) => {
  await open(page, houstonToUtc(today, 15, 58));
  await page.clock.fastForward("04:00:00");
  await expect(page.getByText(en["state.dayOver"]).first()).toBeVisible();
  await expect(announced(page)).toHaveText(en["state.dayOver"]);
});

test("shows the safety sentence even when the screen itself breaks", async ({ page }) => {
  await page.addInitScript(() => {
    Intl.DateTimeFormat.prototype.formatToParts = () => {
      throw new Error("made-up crash");
    };
  });
  await page.route("**/data/airaware.json", (route) => route.fulfill({ json: buildSample("good-day", today) }));
  await page.goto("/es/");
  await expect(page.getByText(es["safety.sentence"].text)).toBeVisible();
  await expect(page.getByRole("link", { name: es["link.airnow"].text })).toBeVisible();
});
