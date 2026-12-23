import { describe, expect, it } from "vitest";
import type { AirData, Hour } from "../../shared/data-format";
import { buildSample } from "../../shared/samples";
import { settings } from "../../shared/settings";
import { rules } from "../lib/rules";
import { houstonToUtc } from "../lib/time";
import { adviceFor } from "./advice";
import type { AirLevel } from "./air-level";
import { heatByHour, heatLevel, type HeatLevel } from "./heat";
import { data } from "./test-data";

const day = "2027-04-12";
const now = houstonToUtc(day, 6, 45);
const air = (category: AirLevel["category"]): AirLevel => ({ kind: "level", category, aqi: 40, pollutant: "ozone", from: "forecast", notes: [] });
const sports = settings.activities[2];
const heat = (...levels: (HeatLevel | undefined)[]) =>
  new Map(levels.flatMap((level, i) => (level ? [[16 + i, level] as const] : [])));
const advise = (category: AirLevel["category"], map: Map<number, HeatLevel> | null) => adviceFor(air(category), map, [16, 17], sports, rules);

describe("heat levels", () => {
  for (const measure of ["wbgtF", "heatIndexF"] as const) {
    it.each([
      [77.6, "low"], [77.7, "moderate"], [77.8, "moderate"],
      [88.7, "moderate"], [88.8, "high"], [88.9, "high"],
      [99.8, "high"], [99.9, "extreme"], [100, "extreme"],
    ])(`${measure} %f is %s`, (value, level) => {
      expect(heatLevel(value, rules.heat.cutoffs[measure])).toBe(level);
    });
  }

  it("keeps the fake cutoffs marked as test values", () => {
    for (const cutoffs of Object.values(rules.heat.cutoffs)) {
      expect(cutoffs).toEqual({ status: "test", moderate: 77.7, high: 88.8, extreme: 99.9 });
    }
  });
});

describe("heat for each hour", () => {
  const issued = (minutes: number) => {
    const base = data();
    const at = new Date(Date.parse(now) - minutes * 60_000).toISOString();
    return { ...base, sources: { ...base.sources, nwsHeat: { ...base.sources.nwsHeat, issuedAt: at } } };
  };

  it("uses heat data up to 12 hours old, and no older", () => {
    expect(heatByHour(issued(719), "central", day, now, settings, rules)).not.toBeNull();
    expect(heatByHour(issued(720), "central", day, now, settings, rules)).not.toBeNull();
    expect(heatByHour(issued(721), "central", day, now, settings, rules)).toBeNull();
  });

  it("never treats an hour without a value as low", () => {
    const base = data();
    const hours = base.areas.central.map((h) => (h.at === houstonToUtc(day, 16) ? { at: h.at } : h));
    const map = heatByHour({ ...base, areas: { central: hours } }, "central", day, now, settings, rules)!;
    expect(map.has(16)).toBe(false);
    expect(map.get(15)).toBe("low");
  });

  it("never mixes two heat measures in one day", () => {
    const base = data();
    const hours = base.areas.central.map((h, i): Hour => (i === 15 ? { ...h, heat: { measure: "heatIndexF", value: 70 } } : h));
    expect(heatByHour({ ...base, areas: { central: hours } }, "central", day, now, settings, rules)).toBeNull();
  });

  it("matches the samples: mild is low all day, hot is low until 11 am and high in the afternoon", () => {
    const mild = heatByHour(data(), "central", day, now, settings, rules)!;
    expect(new Set(mild.values())).toEqual(new Set(["low"]));
    const hot = heatByHour(data({} as AirData, "hot-day"), "central", day, now, settings, rules)!;
    expect([6, 10].map((h) => hot.get(h))).toEqual(["low", "low"]);
    expect(hot.get(15)).toBe("high");
    expect(buildSample("hot-day", day)).toBeTruthy();
  });
});

describe("advice for the chosen time", () => {
  const keys = (result: ReturnType<typeof advise>) => result.advice.map((a) => a.messageKey);

  it("follows air when air is stricter", () => {
    expect(advise("usg", heat("low", "low"))).toMatchObject({ action: "ease", mainProblem: "air" });
    expect(keys(advise("usg", heat("low", "low")))).toEqual(["air.usg.long"]);
  });

  it("follows heat when heat is stricter, never adding them", () => {
    expect(advise("moderate", heat("high", "high"))).toMatchObject({ action: "ease", mainProblem: "heat" });
    expect(keys(advise("moderate", heat("high", "high")))).toEqual(["heat.high.long"]);
  });

  it("shows both messages on a tie, air first", () => {
    expect(advise("usg", heat("high", "high"))).toMatchObject({ action: "ease", mainProblem: "air" });
    expect(keys(advise("usg", heat("high", "high")))).toEqual(["air.usg.long", "heat.high.long"]);
    expect(advise("good", heat("low", "low"))).toMatchObject({ action: "asPlanned", mainProblem: "none" });
    expect(keys(advise("good", heat("low", "low")))).toEqual(["air.good.long"]);
  });

  it("uses the strictest hour the activity touches", () => {
    expect(advise("good", heat("low", "extreme"))).toMatchObject({ action: "indoors", mainProblem: "heat" });
  });

  it("uses air only, and says so, when there is no heat", () => {
    expect(advise("usg", null)).toMatchObject({ action: "ease", mainProblem: "air", heatMissing: true });
  });

  it("still counts the heat it does know when another touched hour has none", () => {
    expect(advise("usg", heat("extreme", undefined))).toMatchObject({ action: "indoors", mainProblem: "heat", heatMissing: true });
    expect(advise("usg", heat(undefined, "low"))).toMatchObject({ action: "ease", mainProblem: "air", heatMissing: true });
  });
});
