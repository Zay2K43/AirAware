import { describe, expect, it } from "vitest";
import type { Category, Hour, Pollutant } from "../../shared/data-format";
import { settings, type Settings } from "../../shared/settings";
import { rules } from "../lib/rules";
import { houstonHour, houstonToUtc } from "../lib/time";
import { adviceFor, touchedHours } from "./advice";
import type { AirLevel } from "./air-level";
import { pickBetterTime, type Mode } from "./better-time";
import { heatByHour } from "./heat";
import { data } from "./test-data";

const day = "2027-04-12";
const at = (hour: number, minute = 0) => houstonToUtc(day, hour, minute);
const [recess, , sports] = settings.activities;

type Over = {
  mode?: Mode;
  category?: Category;
  pollutant?: Pollutant;
  ozone?: (h: number) => number | undefined;
  pm25?: (h: number) => number | undefined;
  heat?: ((h: number) => number | undefined) | null;
  start?: number | "flexible";
  now?: string;
  activity?: typeof recess;
  noaaAgeHours?: number;
};

/** Ozone low before 11, highest 3 to 5 pm. */
const peak = (h: number) => (h >= 15 && h < 17 ? 90 : h >= 11 && h < 20 ? 70 : 35);
const cool = () => 70;

function pick(over: Over = {}) {
  const { mode = "parts", category = "usg", pollutant = "ozone", ozone = peak, pm25 = () => 6, heat = cool, start = 16, now = at(6, 45), activity = sports, noaaAgeHours = 6 } = over;
  const base = data();
  const hours = base.areas.central.map((hour): Hour => {
    const h = houstonHour(hour.at);
    const value = heat?.(h);
    return {
      at: hour.at,
      modelOzonePpb: ozone(h) as Hour["modelOzonePpb"],
      modelPm25Ugm3: pm25(h) as Hour["modelPm25Ugm3"],
      ...(value === undefined ? {} : { heat: { measure: "wbgtF", value } }),
    };
  });
  const issuedAt = new Date(Date.parse(now) - noaaAgeHours * 3_600_000).toISOString();
  const file = {
    ...base,
    areas: { central: hours },
    sources: {
      ...base.sources,
      noaaOzone: { ...base.sources.noaaOzone, issuedAt },
      noaaPm25: { ...base.sources.noaaPm25, issuedAt },
      nwsHeat: { ...base.sources.nwsHeat, issuedAt: heat ? now : null },
    },
  };
  const air: AirLevel = { kind: "level", category, aqi: 40, pollutant, from: "forecast", notes: [] };
  const chosen: Settings = { ...settings, timing: { ...settings.timing, mode } };
  const levels = heatByHour(file, "central", day, now, chosen, rules);
  return pickBetterTime({ data: file, areaId: "central", day, now, start, activity, air, heat: levels, rules, settings: chosen });
}
const better = (over?: Over) => pick(over).betterTime;
const modes: Mode[] = ["hours", "parts", "morning"];

describe.each(modes)("%s mode: when not to suggest a time", (mode) => {
  it("never suggests a time with indoors, whether air or heat caused it", () => {
    expect(better({ mode, category: "unhealthy" })).toEqual({ type: "none", reason: "indoors" });
    expect(better({ mode, category: "good", heat: (h) => (h >= 16 ? 100 : 70) })).toEqual({ type: "none", reason: "indoors" });
  });

  it("for a flexible choice, says indoors at once only when the air alone does", () => {
    expect(better({ mode, category: "veryUnhealthy", start: "flexible" })).toEqual({ type: "none", reason: "indoors" });
    expect(better({ mode, category: "good", start: "flexible", heat: (h) => (h >= 16 ? 100 : 70) })).not.toEqual({ type: "none", reason: "indoors" });
  });

  it("says when heat data is unusable", () => {
    expect(better({ mode, heat: null })).toEqual({ type: "none", reason: "noHeatData" });
    expect(better({ mode, heat: (h) => (h === 17 ? undefined : 70) })).toEqual({ type: "none", reason: "noHeatData" });
    expect(better({ mode, start: "flexible", heat: (h) => (h === 9 ? undefined : 70) })).toEqual({ type: "none", reason: "noHeatData" });
  });

  it("says good all day", () => {
    expect(better({ mode, category: "good" })).toEqual({ type: "none", reason: "goodAllDay" });
  });
});

describe.each(["hours", "parts"] as const)("%s mode: missing NOAA data", (mode) => {
  const noTiming = { type: "none", reason: "noTimingData" };

  it("needs values for the main pollutant, a fresh enough run and every hour left", () => {
    expect(better({ mode, ozone: () => undefined })).toEqual(noTiming);
    expect(better({ mode, ozone: (h) => (h === 19 ? undefined : 50) })).toEqual(noTiming);
    expect(better({ mode, noaaAgeHours: 31 })).toEqual(noTiming);
    expect(better({ mode, noaaAgeHours: 30 })).not.toEqual(noTiming);
  });

  it("does not compare a pollutant NOAA doesn't cover", () => {
    expect(better({ mode, pollutant: "no2" })).toEqual(noTiming);
  });

  it("has no option left late in the evening", () => {
    expect(better({ mode, start: "flexible", now: at(19) })).toEqual(noTiming);
  });
});

describe("parts mode", () => {
  it("picks the morning on an orange day", () => {
    expect(better()).toEqual({ type: "part", part: "morning", because: "ozone", relation: "earlier" });
  });

  it("names heat when heat decided it", () => {
    expect(better({ category: "good", heat: (h) => (h >= 13 && h < 18 ? 92 : 70) })).toMatchObject({ part: "morning", because: "heat", relation: "earlier" });
  });

  it("can point later, matches the chosen time, or speaks to a flexible choice", () => {
    const eveningLow = (h: number) => (h >= 15 ? 30 : 80);
    expect(better({ start: 7, ozone: eveningLow })).toMatchObject({ part: "afternoon", relation: "later" });
    expect(better({ start: 7 })).toMatchObject({ part: "morning", relation: "matches" });
    expect(better({ start: "flexible" })).toMatchObject({ part: "morning", relation: "flexible" });
  });

  it("says similar when the difference is too small", () => {
    expect(better({ category: "moderate", ozone: (h) => 55 + (h % 2) })).toEqual({ type: "similar" });
  });

  it("leaves out a part without enough time left", () => {
    expect(better({ now: at(9, 30), ozone: peak })).toMatchObject({ part: "midday" });
  });

  it("makes no claim when the chosen time already beats every part", () => {
    // One very hot hour in each part still left, and a cool two hours at 8 am.
    const heat = (h: number) => (h === 7 || h === 13 || h === 17 ? 92 : 70);
    expect(better({ category: "good", start: 8, heat })).toEqual({ type: "none", reason: "noTimingData" });
  });

  it("never says similar when only one option is left: there is nothing to compare", () => {
    expect(better({ start: "flexible", now: at(15, 30) })).toEqual({ type: "none", reason: "noTimingData" });
  });

  it("uses the hours of the part for a flexible choice", () => {
    expect(pick({ start: "flexible" }).hours).toEqual([7, 8, 9, 10]);
  });
});

describe("hours mode", () => {
  it("grows the best start into a window of similar hours", () => {
    expect(better({ mode: "hours" })).toEqual({ type: "hours", startsAt: at(7), endsAt: at(11), because: "ozone", relation: "earlier" });
  });

  it("matches when the activity fits inside the window", () => {
    expect(better({ mode: "hours", start: 8 })).toMatchObject({ relation: "matches" });
  });

  it("works with a 7 pm clock", () => {
    expect(better({ mode: "hours", activity: recess, start: "flexible", now: at(19), ozone: () => 70 })).toEqual({ type: "none", reason: "noTimingData" });
    const late = pick({ mode: "hours", activity: recess, start: "flexible", now: at(17, 30), ozone: (h) => (h === 19 ? 30 : 70) });
    expect(late.betterTime).toMatchObject({ startsAt: at(19), endsAt: at(20) });
    expect(late.hours).toEqual([19]);
  });
});

describe("morning mode", () => {
  it("says morning when ozone is orange or worse, without NOAA data", () => {
    expect(better({ mode: "morning", ozone: () => undefined })).toEqual({ type: "morning", because: "ozone", relation: "earlier" });
    expect(better({ mode: "morning", start: 7 })).toMatchObject({ relation: "matches" });
    expect(better({ mode: "morning", start: "flexible" })).toMatchObject({ relation: "flexible" });
  });

  it("otherwise compares hours by heat level only", () => {
    const heat = (h: number) => (h >= 13 && h < 18 ? 92 : 70);
    expect(better({ mode: "morning", category: "moderate", ozone: () => undefined, heat })).toMatchObject({ type: "hours", because: "heat", relation: "earlier" });
    expect(better({ mode: "morning", category: "moderate" })).toEqual({ type: "similar" });
  });

  it("compares by heat when too little of the morning is left", () => {
    expect(better({ mode: "morning", now: at(9, 30) })).toEqual({ type: "similar" });
  });
});

describe("the better time never changes the advice", () => {
  it.each(modes)("in %s mode the action is the same with or without it", (mode) => {
    const air: AirLevel = { kind: "level", category: "usg", aqi: 40, pollutant: "ozone", from: "forecast", notes: [] };
    const heat = new Map(Array.from({ length: 24 }, (_, h) => [h, "low" as const]));
    const before = adviceFor(air, heat, touchedHours(16, sports), sports, rules);
    const result = pick({ mode });
    expect(result.hours).toBeNull(); // a fixed time is always advised as chosen
    expect(adviceFor(air, heat, touchedHours(16, sports), sports, rules)).toEqual(before);
  });
});
