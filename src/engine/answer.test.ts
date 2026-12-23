import { describe, expect, it } from "vitest";
import type { Answer } from "../../shared/answer";
import type { Choices } from "../../shared/choices";
import type { SampleName } from "../../shared/samples";
import { settings } from "../../shared/settings";
import { rules } from "../lib/rules";
import { houstonHour, houstonToUtc } from "../lib/time";
import { getAnswer } from "./answer";
import { data } from "./test-data";

const day = "2027-04-12";
const now = houstonToUtc(day, 6, 45);
const plan: Choices = { areaId: "central", activityId: "sports", startHour: 16 };
const run = (name: SampleName, choices: Partial<Choices> = {}, at = now) =>
  getAnswer(data({}, name, day), { ...plan, ...choices }, at, rules, settings);
const answer = (name: SampleName, choices?: Partial<Choices>) => {
  const result = run(name, choices);
  if (result.kind !== "answer") throw new Error(result.kind);
  return result;
};
/** The better time is before the chosen 4 pm. */
const earlier = (result: Answer) => {
  const time = result.betterTime;
  expect(time).toMatchObject({ relation: "earlier" });
  if (time.type === "hours") expect(houstonHour(time.startsAt)).toBeLessThan(16);
};

describe("expected results at 6:45 am, Central, sports practice at 4 pm", () => {
  it("good-day", () => {
    expect(answer("good-day")).toMatchObject({ action: "asPlanned", betterTime: { type: "none", reason: "goodAllDay" }, notes: [] });
  });

  it("orange-ozone-day", () => {
    const result = answer("orange-ozone-day");
    expect(result).toMatchObject({ action: "ease", mainProblem: "air", air: { pollutant: "ozone", category: "usg", aqi: 112 } });
    earlier(result);
  });

  it("red-ozone-day", () => {
    expect(answer("red-ozone-day")).toMatchObject({ action: "indoors", betterTime: { type: "none", reason: "indoors" } });
    expect(answer("red-ozone-day", { activityId: "recess" }).action).toBe("ease");
  });

  it("purple-day: indoors for every activity", () => {
    for (const activityId of ["recess", "park", "sports"] as const) expect(answer("purple-day", { activityId }).action).toBe("indoors");
  });

  it("hot-day", () => {
    const result = answer("hot-day");
    expect(result).toMatchObject({ action: "ease", mainProblem: "heat", betterTime: { because: "heat" } });
    earlier(result);
  });

  it("smoke-day", () => {
    expect(answer("smoke-day")).toMatchObject({ action: "ease", mainProblem: "air", air: { pollutant: "pm25" } });
  });

  it("flat-day", () => {
    expect(answer("flat-day")).toMatchObject({ action: "watch", betterTime: { type: "similar" } });
  });

  it("missing-noaa", () => {
    expect(answer("missing-noaa")).toMatchObject({ action: "ease", betterTime: { type: "none", reason: "noTimingData" }, notes: ["note.noTimingData"] });
  });

  it("missing-heat", () => {
    expect(answer("missing-heat")).toMatchObject({ action: "ease", mainProblem: "air", betterTime: { type: "none", reason: "noHeatData" }, notes: ["note.noHeatData"] });
  });

  it("old-reading", () => {
    expect(answer("old-reading")).toMatchObject({ action: "ease", notes: ["note.noReading"] });
  });

  it.each(["missing-airnow", "old-airnow", "all-old"] as const)("%s", (name) => {
    expect(run(name)).toEqual({ kind: "notEnoughData" });
  });
});

describe("the end of the day", () => {
  it("is over when no start time is left", () => {
    expect(run("orange-ozone-day", { activityId: "recess", startHour: "flexible" }, houstonToUtc(day, 19, 1))).toEqual({ kind: "dayOver" });
    expect(run("orange-ozone-day", {}, houstonToUtc(day, 19, 1))).toEqual({ kind: "dayOver" });
  });

  it("is over for a flexible activity that no longer fits", () => {
    const at = houstonToUtc(day, 18, 30);
    expect(run("orange-ozone-day", { startHour: "flexible" }, at)).toEqual({ kind: "dayOver" });
    expect(run("orange-ozone-day", { activityId: "recess", startHour: "flexible" }, at).kind).toBe("answer");
  });

  it("asks for AirNow before anything else", () => {
    expect(run("missing-airnow", {}, houstonToUtc(day, 23))).toEqual({ kind: "notEnoughData" });
  });
});

describe("a flexible choice", () => {
  it("is advised for the suggested time", () => {
    const result = answer("hot-day", { startHour: "flexible" });
    expect(result).toMatchObject({ action: "asPlanned", betterTime: { relation: "flexible" } });
  });

  it("without a suggestion, is advised for the strictest hour left", () => {
    const file = data({}, "hot-day", day);
    const noNoaa = { ...file, sources: { ...file.sources, noaaOzone: { ...file.sources.noaaOzone, issuedAt: null } } };
    expect(getAnswer(noNoaa, { ...plan, startHour: "flexible" }, now, rules, settings)).toMatchObject({ action: "ease", mainProblem: "heat" });
  });
});
