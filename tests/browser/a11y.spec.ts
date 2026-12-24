// Every page and every state, in both languages: WCAG 2.2 AA, tap targets and 200% text.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { SampleName } from "../../shared/samples";
import { loadSample, morning, today } from "./data";
import { houstonToUtc } from "../../src/lib/time";

const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const evening = houstonToUtc(today, 21);

type Screen = { name: string; path: string; sample?: SampleName; now?: string; plan?: boolean };
const perLanguage = (lang: string): Screen[] => [
  ...(
    ["good-day", "orange-ozone-day", "purple-day", "hot-day", "flat-day", "missing-heat", "missing-noaa", "old-reading"] as const
  ).map((sample) => ({ name: `/${lang}/ ${sample}`, path: `/${lang}/`, sample, plan: true })),
  ...(["missing-airnow", "all-old", "paused", "broken"] as const).map((sample) => ({ name: `/${lang}/ ${sample}`, path: `/${lang}/`, sample })),
  { name: `/${lang}/ day over`, path: `/${lang}/`, sample: "orange-ozone-day", now: evening },
  { name: `/${lang}/ no choices yet`, path: `/${lang}/`, sample: "orange-ozone-day" },
  { name: `/${lang}/rules/`, path: `/${lang}/rules/` },
  { name: `/${lang}/privacy/`, path: `/${lang}/privacy/` },
];
const screens: Screen[] = [
  ...perLanguage("en"),
  ...perLanguage("es"),
  { name: "page not found", path: "/en/not-a-page/" },
  { name: "/preview/", path: "/preview/" },
  { name: "/preview/review-es/", path: "/preview/review-es/" },
  { name: "/preview/clinical-review/", path: "/preview/clinical-review/" },
];

async function open(page: Page, screen: Screen) {
  if (screen.sample) await loadSample(page, screen.sample, screen.now ?? morning);
  await page.goto(screen.path);
  if (screen.plan) {
    for (const value of ["central", "sports", "16"]) await page.locator(`input[value="${value}"]`).click();
    await expect(page.locator("[data-answer]")).toBeVisible();
  } else {
    await page.waitForLoadState("networkidle");
  }
  for (const summary of await page.locator("summary").all()) await summary.click();
}

/** Controls shorter than 44 px. Links inside a sentence are exempt. */
const small = (page: Page) =>
  page.locator("button, summary, label:has(input[type=radio]), label:has(input[type=checkbox]), a, textarea, input[type=text], input:not([type])").evaluateAll((all) =>
    all
      .filter((element) => {
        const box = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        const inSentence = element.tagName === "A" && style.display === "inline" && element.parentElement!.textContent!.trim() !== element.textContent!.trim();
        // The skip link sits off screen until it is focused.
        return box.width > 0 && box.bottom > 0 && !inSentence && box.height < 43.5;
      })
      .map((element) => `${element.tagName} "${element.textContent!.trim().slice(0, 30)}" ${Math.round(element.getBoundingClientRect().height)}px`),
  );

/** Anything wider than the screen, or text hidden inside its own box. */
const cutOff = (page: Page) =>
  page.evaluate(() => {
    const problems = [];
    const over = document.documentElement.scrollWidth - window.innerWidth;
    if (over > 0) problems.push(`page scrolls sideways by ${over}px`);
    for (const element of document.querySelectorAll<HTMLElement>("body *")) {
      const style = getComputedStyle(element);
      const hides = [style.overflowX, style.overflowY].some((value) => value === "hidden" || value === "clip");
      // Boxes one pixel wide are text meant only for screen readers.
      if (hides && element.clientWidth > 1 && (element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1)) {
        problems.push(`cut off: ${element.tagName} "${element.textContent!.trim().slice(0, 30)}"`);
      }
    }
    return problems;
  });

for (const screen of screens) {
  test(`${screen.name} passes the accessibility checks`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await open(page, screen);
    expect((await new AxeBuilder({ page }).withTags(tags).analyze()).violations).toEqual([]);
    expect(await small(page)).toEqual([]);
    await page.addStyleTag({ content: "html { font-size: 200% } body { font-family: Verdana, sans-serif }" });
    expect(await cutOff(page)).toEqual([]);
  });
}
