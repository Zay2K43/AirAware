import { expect, test } from "@playwright/test";
import en from "../../messages/en.json" with { type: "json" };
import es from "../../messages/es.json" with { type: "json" };

const messages = {
  en: en as Record<string, string>,
  es: Object.fromEntries(Object.entries(es).map(([key, value]) => [key, value.text])),
};

type Part = "advice" | "panel" | "category";
// Each state: the sentences it must show, and the parts it must not have.
const states: Record<string, { says: string[]; without: Part[] }> = {
  notEnoughData: { says: ["data.notEnough", "data.noAdvice", "link.airnow"], without: ["advice", "panel", "category"] },
  dayOver: { says: ["state.dayOver"], without: ["advice", "panel", "category"] },
  noTimingData: { says: ["headline.noTimingData", "note.noTimingData", "air.usg.long"], without: ["panel"] },
  noHeatData: { says: ["headline.noHeatData", "note.noHeatData", "air.usg.long"], without: ["panel"] },
  noReading: { says: ["note.noReading", "air.usg.long"], without: [] },
  similar: { says: ["headline.similar", "air.moderate.long"], without: ["panel"] },
  goodAllDay: { says: ["headline.goodAllDay", "air.good.long"], without: ["panel"] },
  indoors: { says: ["headline.indoors", "air.veryUnhealthy.long"], without: ["panel"] },
};
const selectors: Record<Part, string> = { advice: "[data-advice]", panel: "[data-panel]", category: "[data-category]" };

for (const lang of ["en", "es"] as const) {
  for (const [state, { says, without }] of Object.entries(states)) {
    test(`${state} in ${lang}`, async ({ page }) => {
      await page.goto("/preview/");
      const box = page.locator(`[data-state="${state}"][lang="${lang}"]`);
      for (const key of [...says, "safety.sentence"]) {
        await expect(box.getByText(messages[lang][key], { exact: true })).toBeVisible();
      }
      for (const part of without) await expect(box.locator(selectors[part])).toHaveCount(0);
      expect((await box.innerText()).toLowerCase()).not.toContain("error");
    });
  }
}
