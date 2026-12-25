import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import es from "../../messages/es.json";
import type { AirData } from "../../shared/data-format";
import { settings } from "../../shared/settings";
import { rules } from "../lib/rules";
import { houstonDate, houstonToUtc } from "../lib/time";
import { getAnswer } from "./answer";
import { data } from "./test-data";
import { tomorrowAvailable } from "./tomorrow";

const today = "2027-04-12";
const next = "2027-04-13";
// Late enough to plan ahead, while the sample's 5:45 am heat data is still under 12 hours old.
const evening = houstonToUtc(today, 17);
const sample = () => data({}, "orange-ozone-day", today);
const choices = { areaId: "central", activityId: "sports", startHour: 16 } as const;
const available = (file: AirData, now = evening) => tomorrowAvailable(file, "central", now, rules, settings);
/** Takes one thing away from tomorrow's hours. */
const without = (key: "heat" | "modelOzonePpb", file = sample()): AirData => ({
  ...file,
  areas: { central: file.areas.central!.map((h) => (houstonDate(h.at) === next && h.at === houstonToUtc(next, 10) ? { ...h, [key]: undefined } : h)) },
});

describe("when tomorrow can be chosen", () => {
  it("needs a forecast, heat and hourly model values covering tomorrow", () => {
    expect(available(sample())).toBe(true);
    const file = sample();
    const noForecast = { ...file, region: { ...file.region, forecasts: file.region.forecasts.filter((f) => f.validDate !== next) } };
    expect(available(noForecast)).toBe(false);
    expect(available(without("heat"))).toBe(false);
    expect(available(without("modelOzonePpb"))).toBe(false);
  });

  it("is hidden when the model run or the heat data is too old", () => {
    const file = sample();
    const old = houstonToUtc("2027-04-10", 6);
    expect(available({ ...file, sources: { ...file.sources, noaaOzone: { ...file.sources.noaaOzone, issuedAt: old } } })).toBe(false);
    expect(available({ ...file, sources: { ...file.sources, nwsHeat: { ...file.sources.nwsHeat, issuedAt: old } } })).toBe(false);
  });
});

describe("tomorrow's answer", () => {
  it("is for tomorrow and uses the forecast only, never today's reading", () => {
    const file = sample();
    const reading = { observedAt: evening, pollutant: "ozone", category: "hazardous", aqi: 400 };
    const bad = { ...file, region: { ...file.region, readings: [reading] } } as unknown as AirData;
    const answer = getAnswer(bad, choices, evening, rules, settings, next);
    expect(answer).toMatchObject({ kind: "answer", day: next, air: { category: "usg", from: "forecast" } });
    if (answer.kind !== "answer") return;
    expect(answer.notes).not.toContain("note.noReading");
    expect(answer.why.readingAt).toBeNull();
  });
});

describe("words for tomorrow", () => {
  const keys = Object.keys(en).filter((key) => /^(app|headline|reason|air|heat|note|better|adjust|question|panel)\./.test(key) && !key.endsWith(".tomorrow"));
  const todays = keys.filter((key) => /\btoday\b/i.test(en[key as keyof typeof en]));

  it("has a full sentence for tomorrow wherever the sentence says today", () => {
    expect(todays.length).toBeGreaterThan(8);
    for (const key of todays) {
      const tomorrow = `${key}.tomorrow`;
      expect(en[tomorrow as keyof typeof en], tomorrow).toMatch(/tomorrow/i);
      expect(es[tomorrow as keyof typeof es]?.text, tomorrow).toMatch(/mañana/i);
      expect(es[tomorrow as keyof typeof es].text).not.toMatch(/\bhoy\b/i);
    }
  });
});
