import { expect, test, type Page } from "@playwright/test";
import en from "../../messages/en.json" with { type: "json" };
import { houstonToUtc } from "../../src/lib/time";
import { loadSample, today } from "./data";

const answer = (page: Page) => page.locator("[data-answer]");
const question = (page: Page, key: string) => page.locator(`[data-question="${key}"]`);

async function choose(page: Page) {
  await page.locator('input[value="central"]').click();
  await page.locator('input[value="sports"]').click();
  await page.locator('input[value="16"]').click();
  await expect(answer(page)).toBeVisible();
}

async function store(page: Page, value: string) {
  await page.addInitScript((text) => localStorage.setItem("airaware.v1", text), value);
}

test("a returning parent sees the answer right away", async ({ page }) => {
  await loadSample(page, "orange-ozone-day");
  await page.goto("/en/");
  await choose(page);
  await page.reload();
  await expect(answer(page)).toBeVisible();
  await expect(page.locator("[data-question]")).toHaveCount(0);
  await expect(page.locator('[data-summary="startHour"]')).toContainText("4 pm");
});

test("when the saved time has passed, only the time is asked", async ({ page }) => {
  await loadSample(page, "orange-ozone-day", houstonToUtc(today, 17, 30));
  await store(page, JSON.stringify({ areaId: "central", activityId: "sports", startHour: 16 }));
  await page.goto("/en/");
  await expect(question(page, "startHour")).toBeVisible();
  await expect(question(page, "areaId")).toHaveCount(0);
  await expect(question(page, "activityId")).toHaveCount(0);
  await expect(answer(page)).toHaveCount(0);
  await page.locator('input[value="18"]').click();
  await expect(answer(page)).toBeVisible();
});

test("an area that no longer exists is asked again, never guessed", async ({ page }) => {
  await loadSample(page, "orange-ozone-day");
  await store(page, JSON.stringify({ areaId: "moon", activityId: "sports", startHour: 16 }));
  await page.goto("/en/");
  await expect(question(page, "areaId")).toBeVisible();
  await expect(question(page, "areaId").locator("input:checked")).toHaveCount(0);
  await expect(answer(page)).toHaveCount(0);
  await page.locator('input[value="north"]').click();
  await expect(answer(page)).toBeVisible();
});

test("a damaged entry asks all three questions", async ({ page }) => {
  await loadSample(page, "orange-ozone-day");
  await store(page, "{oops");
  await page.goto("/en/");
  await expect(page.locator("[data-question]")).toHaveCount(3);
  await choose(page);
});

test("the app works fully when storage is blocked", async ({ page }) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  await loadSample(page, "orange-ozone-day");
  await page.goto("/en/");
  await choose(page);
  expect(errors).toEqual([]);
});

test("no request ever carries the area, activity or time", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (request) => sent.push(`${request.url()} ${JSON.stringify(request.headers())} ${request.postData() ?? ""}`));
  await loadSample(page, "orange-ozone-day");
  await page.goto("/en/");
  await choose(page);
  await page.reload();
  await expect(answer(page)).toBeVisible();
  await page.getByRole("link", { name: en["page.rules"] }).click();
  await page.waitForLoadState("networkidle");
  expect(sent.length).toBeGreaterThan(3);
  for (const request of sent) expect(request).not.toMatch(/central|sports|startHour|areaId|activityId|[?&=]16\b/);
});
