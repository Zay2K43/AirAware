import type { Page } from "@playwright/test";
import { buildSample, type SampleName } from "../../shared/samples";
import { houstonDate, houstonToUtc } from "../../src/lib/time";

export const today = "2027-04-12";
export const morning = houstonToUtc(today, 6, 45);

/** Serves a made-up day to the page and sets its clock. */
export async function loadSample(page: Page, name: SampleName, now = morning) {
  await page.clock.setFixedTime(new Date(now));
  await page.route("**/data/airaware.json", (route) => route.fulfill({ json: buildSample(name, houstonDate(now)) }));
}
