import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import en from "../../messages/en.json" with { type: "json" };
import { houstonToUtc } from "../../src/lib/time";
import { today, loadSample } from "./data";

const answer = (page: Page) => page.locator("[data-answer]");
const radio = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });

async function open(page: Page, now?: string) {
  await loadSample(page, "orange-ozone-day", now);
  await page.goto("/en/");
}

test("three taps make the answer area appear, without changing the address", async ({ page }) => {
  await open(page);
  const address = page.url();
  await radio(page, "Central Houston").check();
  await radio(page, "Sports practice or game").check();
  await expect(answer(page)).toHaveCount(0);
  await radio(page, "4 pm").click();
  await expect(answer(page)).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(0);
  expect(page.url()).toBe(address);

  await page.getByRole("button", { name: /Central Houston/ }).click();
  await expect(radio(page, "Central Houston")).toBeChecked();
  await expect(radio(page, "4 pm")).toHaveCount(0);
  await radio(page, "North").click();
  await expect(page.getByRole("button", { name: /North/ })).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(0);
});

test("at 3:20 pm, 3 pm and earlier cannot be chosen, and say why", async ({ page }) => {
  await open(page, houstonToUtc(today, 15, 20));
  for (const time of ["6 am", "2 pm", "3 pm"]) await expect(radio(page, time)).toBeDisabled();
  await expect(radio(page, "3 pm")).toHaveAccessibleDescription(en["time.passed" as keyof typeof en]);
  await expect(radio(page, "4 pm")).toBeEnabled();
  await expect(radio(page, "7 pm")).toBeEnabled();
  await expect(radio(page, "I'm flexible")).toBeEnabled();
});

test("the whole flow works with only the keyboard", async ({ page, browserName }) => {
  // Safari moves between every control with Option and Tab.
  const tab = browserName === "webkit" ? "Alt+Tab" : "Tab";
  await open(page);
  await expect(radio(page, "Central Houston")).toBeVisible();
  // the skip link, the language button, then the first question
  for (let i = 0; i < 3; i++) await page.keyboard.press(tab);
  await expect(radio(page, "Central Houston")).toBeFocused();
  await page.keyboard.press("Space");
  await page.keyboard.press(tab);
  await page.keyboard.press("Space");
  // Then today or tomorrow, which sits above the start times.
  await page.keyboard.press(tab);
  await expect(radio(page, "Today")).toBeFocused();
  await page.keyboard.press(tab);
  await expect(radio(page, "I'm flexible")).toBeFocused();
  // Arrow keys browse the times without closing the list. 6 am has passed, so it is skipped.
  await page.keyboard.press("ArrowDown");
  await expect(radio(page, "7 am")).toBeChecked();
  await expect(answer(page)).toBeVisible();
  await page.keyboard.press("Enter");
  const summary = page.getByRole("button", { name: /7 am/ });
  await expect(summary).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(radio(page, "7 am")).toBeFocused();
});

test("choosing has no accessibility problems, before and after", async ({ page }) => {
  await open(page, houstonToUtc(today, 15, 20));
  await expect(radio(page, "4 pm")).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await radio(page, "Central Houston").check();
  await radio(page, "Recess or PE").check();
  await radio(page, "4 pm").click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
