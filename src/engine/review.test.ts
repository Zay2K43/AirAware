// Cases found by a second review of the engine. Each one once gave a wrong or misleading answer.
import { describe, expect, it } from "vitest";
import type { Choices } from "../../shared/choices";
import type { AirData, Category } from "../../shared/data-format";
import { settings } from "../../shared/settings";
import { headlineKey } from "../lib/headline";
import { rules } from "../lib/rules";
import { houstonHour, houstonToUtc } from "../lib/time";
import { getAnswer } from "./answer";
import { data } from "./test-data";

const day = "2027-04-12";
type Hourly = (h: number) => number | undefined;
type Over = { heat?: Hourly; ozone?: Hourly; category?: Category; start?: Choices["startHour"]; activity?: Choices["activityId"]; now?: string };

function run({ heat = () => 70, ozone = () => 40, category = "good", start = 16, activity = "sports", now = houstonToUtc(day, 6, 45) }: Over = {}) {
  const base = data({}, "good-day", day);
  const hours = base.areas.central!.map((hour) => {
    const h = houstonHour(hour.at);
    const value = heat(h);
    return { at: hour.at, modelOzonePpb: ozone(h), modelPm25Ugm3: 6, ...(value === undefined ? {} : { heat: { measure: "wbgtF", value } }) };
  });
  const file = {
    ...base,
    region: { ...base.region, forecasts: base.region.forecasts.map((f) => ({ ...f, category })), readings: [] },
    areas: { central: hours },
  } as unknown as AirData;
  const result = getAnswer(file, { areaId: "central", activityId: activity, startHour: start }, now, rules, settings);
  if (result.kind !== "answer") throw new Error(result.kind);
  return result;
}

describe("a missing heat hour never hides the heat we do know", () => {
  it("for a flexible choice", () => {
    const result = run({ start: "flexible", heat: (h) => (h === 19 ? undefined : 101) });
    expect(result).toMatchObject({ action: "indoors", mainProblem: "heat" });
    expect(result.notes).toContain("note.someHeatMissing");
    expect(result.notes).not.toContain("note.noHeatData");
  });

  it("for a fixed time", () => {
    const result = run({ start: 14, heat: (h) => (h === 15 ? undefined : h === 14 ? 92 : 70) });
    expect(result).toMatchObject({ action: "ease", mainProblem: "heat" });
    expect(result.notes).toContain("note.someHeatMissing");
    // the headline must not call heat advice "air quality advice"
    expect(headlineKey(result)).toBe("headline.noTimingData");
  });

  it("says heat is not included only when none of it is", () => {
    const { notes } = run({ start: 14, heat: (h) => (h === 14 || h === 15 ? undefined : 70) });
    expect(notes).toContain("note.noHeatData");
    expect(notes).not.toContain("note.someHeatMissing");
  });
});

it("does not crash when a chosen time has passed and has no NOAA value", () => {
  const result = run({ category: "usg", start: 6, activity: "recess", now: houstonToUtc(day, 8, 30), ozone: (h) => (h < 8 ? undefined : h < 12 ? 40 : 90) });
  expect(result.betterTime).toEqual({ type: "none", reason: "noTimingData" });
});

it("does not say 'move indoors' over advice to go ahead", () => {
  const result = run({ start: 7, heat: (h) => (h >= 10 ? 101 : 70) });
  expect(result).toMatchObject({ action: "asPlanned", betterTime: { type: "none", reason: "noTimingData" } });
  expect(headlineKey(result)).not.toBe("headline.indoors");
});

it("gives heat as the reason when heat chose the time, even if ozone is higher then", () => {
  const result = run({ start: 7, ozone: (h) => (h < 11 ? 40 : 20), heat: (h) => (h >= 11 ? 92 : 70) });
  expect(result.betterTime).toMatchObject({ part: "morning", because: "heat" });
});

it("does not move an activity for a difference smaller than the minimum", () => {
  const result = run({ category: "usg", start: 8, ozone: (h) => (h < 11 ? 70 : h < 15 ? 90 : 69) });
  expect(result.betterTime).toMatchObject({ part: "morning", relation: "matches" });
});

it("does not say 'similar all day' when some hours are much hotter than others", () => {
  for (const start of [7, "flexible"] as const) {
    expect(run({ start, heat: (h) => (h >= 10 ? 92 : 70) }).betterTime.type).not.toBe("similar");
  }
});

it("does not call it a good day when the last hour of a late activity is hot", () => {
  const result = run({ start: 19, heat: (h) => (h === 20 ? 92 : 70) });
  expect(result.action).toBe("ease");
  expect(result.betterTime).not.toEqual({ type: "none", reason: "goodAllDay" });
});
