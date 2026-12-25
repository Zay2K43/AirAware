import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import en from "../../messages/en.json" with { type: "json" };
import es from "../../messages/es.json" with { type: "json" };
import { loadSample } from "./data";

async function answer(page: Page, lang: "en" | "es") {
  await loadSample(page, "orange-ozone-day");
  await page.goto(`/${lang}/`);
  for (const value of ["central", "sports", "16"]) await page.locator(`input[value="${value}"]`).click();
  return page.locator("[data-reminder]");
}

test("builds the file on the phone once a day is chosen, and sends nothing", async ({ page }) => {
  const reminder = await answer(page, "es");
  await reminder.locator("summary").click();
  const button = reminder.getByRole("button", { name: es["reminder.download"].text });
  await expect(button).toBeDisabled();
  await expect(reminder.getByText(es["reminder.chooseDay"].text)).toBeVisible();
  await expect(reminder.locator('input[type="time"]')).toHaveValue("06:45");

  await reminder.getByRole("checkbox", { name: "lunes" }).check();
  await expect(button).toBeEnabled();
  const sent: string[] = [];
  page.on("request", (request) => sent.push(request.url()));
  const [download] = await Promise.all([page.waitForEvent("download"), button.click()]);
  expect(download.suggestedFilename()).toBe("airaware.ics");
  const text = readFileSync(await download.path(), "utf8");
  expect(text).toContain("BYDAY=MO");
  expect(text).toContain("/es/");
  expect(sent.filter((url) => url.startsWith("http"))).toEqual([]);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("offers the reminder under an English answer, closed at first", async ({ page }) => {
  const reminder = await answer(page, "en");
  await expect(reminder.locator("summary")).toHaveText(en["reminder.summary"]);
  await expect(reminder.getByRole("button")).toBeHidden();
});
