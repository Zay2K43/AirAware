// The rules that can never break, tried on thousands of random days.
// The minimum advice table below is written by hand on purpose: it must not come from rules/.
import * as fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Answer, Result } from "../../shared/answer";
import type { Choices } from "../../shared/choices";
import { categories, parseAirData, pollutants, type AirData, type Category } from "../../shared/data-format";
import { buildSample } from "../../shared/samples";
import { settings as realSettings, type Settings } from "../../shared/settings";
import { rules } from "../lib/rules";
import { addDays, houstonDate, houstonHour, houstonToUtc } from "../lib/time";
import { getAirLevel } from "./air-level";
import { getAnswer } from "./answer";
import { heatByHour, heatLevel } from "./heat";

const runs = { numRuns: 1000 };
// A thousand days per rule takes longer than the usual 5 seconds on GitHub's machines.
vi.setConfig({ testTimeout: 60_000 });
const day = "2027-04-12";
const base = (() => {
  const parsed = parseAirData(buildSample("good-day", day));
  if (!parsed.ok) throw new Error(parsed.detail);
  return parsed.data;
})();

const strict = { asPlanned: 0, watch: 1, heatBreaks: 1, ease: 2, indoors: 3 } as const;
const minimum: Record<"short" | "long", Record<Category, keyof typeof strict>> = {
  short: { good: "asPlanned", moderate: "watch", usg: "watch", unhealthy: "ease", veryUnhealthy: "indoors", hazardous: "indoors" },
  long: { good: "asPlanned", moderate: "watch", usg: "ease", unhealthy: "indoors", veryUnhealthy: "indoors", hazardous: "indoors" },
};

type Entry = { pollutant: (typeof pollutants)[number]; category: number; aqi: number | null; isPrimary: boolean };
type World = {
  forecasts: Entry[];
  readings: (Entry & { ageMinutes: number })[];
  /** One value for each of the 24 hours. */
  heat: (number | null)[];
  ozone: (number | null)[];
  pm25: (number | null)[];
  issueDaysAgo: number;
  heatAgeMinutes: number;
  noaaAgeMinutes: number;
  mode: Settings["timing"]["mode"];
  areaId: string;
  activityId: Choices["activityId"];
  startHour: number | "flexible";
  nowMinutes: number;
};

/** Mostly usable values, with some gaps. */
const hourly = (min: number, max: number) =>
  fc.oneof(
    { weight: 8, arbitrary: fc.array(fc.integer({ min, max }) as fc.Arbitrary<number | null>, { minLength: 24, maxLength: 24 }) },
    { weight: 1, arbitrary: fc.array(fc.option(fc.integer({ min, max }), { freq: 12 }), { minLength: 24, maxLength: 24 }) },
    { weight: 1, arbitrary: fc.integer({ min, max }).map((v) => Array<number | null>(24).fill(v)) },
  );
const entry = fc.record({
  pollutant: fc.constantFrom(...pollutants),
  category: fc.nat(categories.length - 1),
  aqi: fc.option(fc.nat(500)),
  isPrimary: fc.boolean(),
});

/** 0 to plan today, 1 to plan tomorrow. */
let ahead = 0;

const world: fc.Arbitrary<World> = fc.record({
  forecasts: fc.array(entry, { minLength: 1, maxLength: 3 }),
  readings: fc.array(fc.tuple(entry, fc.nat(300)).map(([e, ageMinutes]) => ({ ...e, ageMinutes })), { maxLength: 2 }),
  heat: hourly(60, 110),
  ozone: hourly(0, 150),
  pm25: hourly(0, 100),
  issueDaysAgo: fc.constantFrom(0, 0, 0, 1, 2),
  heatAgeMinutes: fc.constantFrom(10, 60, 600, 720, 721),
  noaaAgeMinutes: fc.constantFrom(60, 360, 1800, 1801),
  mode: fc.constantFrom("hours", "parts", "morning"),
  areaId: fc.constant("central"),
  activityId: fc.constantFrom("recess", "park", "sports"),
  startHour: fc.oneof(fc.integer({ min: 6, max: 19 }), fc.constant("flexible" as const)),
  nowMinutes: fc.integer({ min: 0, max: 21 * 60 }),
});

/** A fixed start must not have passed: the screen never offers one that has. */
const playable = world.map((w) => (w.startHour === "flexible" ? w : { ...w, nowMinutes: Math.min(w.nowMinutes, w.startHour * 60) }));

function build(w: World) {
  const now = houstonToUtc(day, 0, w.nowMinutes);
  const target = addDays(day, ahead);
  const ago = (minutes: number) => new Date(Date.parse(now) - minutes * 60_000).toISOString();
  const issuedDate = addDays(day, -w.issueDaysAgo);
  const hours = (base.areas.central ?? []).map((hour) => {
    const h = houstonHour(hour.at);
    const planned = houstonDate(hour.at) === target;
    const heat = planned ? w.heat[h] : 70;
    const ozone = w.ozone[h];
    const pm25 = w.pm25[h];
    return {
      at: hour.at,
      ...(ozone === null ? {} : { modelOzonePpb: ozone }),
      ...(pm25 === null ? {} : { modelPm25Ugm3: pm25 }),
      ...(heat === null ? {} : { heat: { measure: "wbgtF" as const, value: heat } }),
    };
  });
  const data = {
    ...base,
    sources: {
      ...base.sources,
      noaaOzone: { ...base.sources.noaaOzone, issuedAt: ago(w.noaaAgeMinutes) },
      noaaPm25: { ...base.sources.noaaPm25, issuedAt: ago(w.noaaAgeMinutes) },
      nwsHeat: { ...base.sources.nwsHeat, issuedAt: ago(w.heatAgeMinutes) },
    },
    region: {
      name: base.region.name,
      forecasts: w.forecasts.map((f) => ({ ...f, category: categories[f.category], validDate: target, issuedDate })),
      readings: w.readings.map(({ ageMinutes, ...r }) => ({ ...r, category: categories[r.category], observedAt: ago(ageMinutes) })),
    },
    areas: { central: hours },
  } as unknown as AirData;
  const settings: Settings = { ...realSettings, timing: { ...realSettings.timing, mode: w.mode } };
  const choices: Choices = { areaId: w.areaId, activityId: w.activityId, startHour: w.startHour };
  const activity = settings.activities.find((a) => a.id === w.activityId)!;
  return { data, now, settings, choices, activity };
}

function solve(w: World): Result {
  const { data, choices, now, settings } = build(w);
  return getAnswer(data, choices, now, rules, settings, addDays(day, ahead));
}
const answered = (result: Result): result is Answer => result.kind === "answer";
const action = (result: Answer) => strict[result.action];

/** On failure, fast-check prints the random day that broke the rule. */
const holds = (arbitrary: fc.Arbitrary<World>, test: (w: World) => void) =>
  fc.assert(
    fc.property(arbitrary, (w) => {
      test(w);
    }),
    runs,
  );

describe.each([
  ["today", 0],
  ["tomorrow", 1],
] as const)("rules that can never break, planning %s", (_, offset) => {
  beforeAll(() => void (ahead = offset));
  afterAll(() => void (ahead = 0));

  // Without this, every rule below could pass by never giving an answer at all.
  it("0. the random days really are answered, for the planned day", async () => {
    const results = (await fc.sample(playable, { numRuns: 500, seed: 1 })).map(solve).filter(answered);
    expect(results.length).toBeGreaterThan(100);
    expect(new Set(results.map((r) => r.day))).toEqual(new Set([addDays(day, ahead)]));
  });

  it("1. a worse hazard never makes a fixed time less strict", async () => {
    const fixed = playable.filter((w) => w.startHour !== "flexible");
    const worse = fc.record({ kind: fc.constantFrom("forecast", "reading", "heat"), index: fc.nat(23), by: fc.integer({ min: 1, max: 40 }) });
    await fc.assert(
      fc.property(fixed, worse, (w, change) => {
        const harder: World = structuredClone(w);
        if (change.kind === "heat") harder.heat = harder.heat.map((v, h) => (h === change.index && v !== null ? v + change.by : v));
        else {
          const list = change.kind === "forecast" ? harder.forecasts : harder.readings;
          const target = list[change.index % Math.max(1, list.length)];
          if (target) target.category = Math.min(categories.length - 1, target.category + 1);
        }
        const before = solve(w);
        const after = solve(harder);
        if (!answered(before)) return;
        expect(answered(after)).toBe(true);
        expect(action(after as Answer)).toBeGreaterThanOrEqual(action(before));
      }),
      runs,
    );
  });

  it("1b. for every single hour, the same holds, which covers a flexible choice", async () => {
    await holds(world, (w) => {
      for (const startHour of [8, 13, 17]) {
        const fixed: World = { ...w, startHour, nowMinutes: Math.min(w.nowMinutes, startHour * 60) };
        const hotter: World = { ...fixed, heat: fixed.heat.map((v) => (v === null ? v : v + 15)) };
        const before = solve(fixed);
        const after = solve(hotter);
        if (answered(before) && answered(after)) expect(action(after)).toBeGreaterThanOrEqual(action(before));
      }
    });
  });

  it("2. never below the minimum for the AirNow category", async () => {
    await holds(playable, (w) => {
      const result = solve(w);
      if (!answered(result)) return;
      const { activity } = build(w);
      // The category is worked out here from the input, not taken from the answer.
      const usable = w.issueDaysAgo <= 1 ? w.forecasts : [];
      // A reading describes today only.
      const readings = ahead ? [] : w.readings.filter((r) => r.ageMinutes <= 180);
      const worst = Math.max(...usable.map((f) => f.category), ...readings.map((r) => r.category));
      expect(result.air.category).toBe(categories[worst]);
      expect(action(result)).toBeGreaterThanOrEqual(strict[minimum[activity.duration][categories[worst]!]]);
    });
  });

  it("3. removing an input never relaxes the answer silently, or makes it a good day", async () => {
    const removal = fc.constantFrom("forecasts", "readings", "heat", "ozone", "pm25", "oneHeatHour");
    await fc.assert(
      fc.property(playable, removal, fc.nat(23), (w, what, hour) => {
        const less: World = structuredClone(w);
        if (what === "forecasts") less.forecasts = [];
        else if (what === "readings") less.readings = [];
        else if (what === "oneHeatHour") less.heat[hour] = null;
        else less[what] = Array(24).fill(null);
        const before = solve(w);
        const after = solve(less);
        if (!answered(before) || !answered(after)) return;
        const notes = after.notes.join(" ");
        if (action(after) < action(before)) expect(notes).toMatch(/note\.(noReading|noHeatData|someHeatMissing)/);
        const goodDay = (r: Answer) => r.betterTime.type === "none" && r.betterTime.reason === "goodAllDay";
        // Losing a bad reading leaves the official forecast, with a note saying the reading is gone.
        if (goodDay(after) && !goodDay(before)) expect([what, notes]).toEqual(["readings", expect.stringContaining("note.noReading")]);
      }),
      runs,
    );
  });

  it("3b. a known hot hour still counts when another hour is missing", async () => {
    const fixed = playable.filter((w) => w.startHour !== "flexible");
    await fc.assert(
      fc.property(fixed, (w) => {
        const start = w.startHour as number;
        const extreme: World = { ...w, heat: w.heat.map((v, h) => (h === start ? 101 : v)) };
        const gap: World = { ...extreme, heat: extreme.heat.map((v, h) => (h === start + 1 ? null : v)) };
        const after = solve(gap);
        // Extreme heat at the start hour, whatever else is missing, unless the Weather Service data is too old.
        if (answered(after) && w.heatAgeMinutes <= 720 && build(w).activity.duration === "long") expect(after.action).toBe("indoors");
      }),
      runs,
    );
  });

  it("3c. 'move indoors' is only ever said with indoors advice", async () => {
    await holds(playable, (w) => {
      const result = solve(w);
      if (answered(result) && result.betterTime.type === "none" && result.betterTime.reason === "indoors" && w.startHour !== "flexible") {
        expect(result.action).toBe("indoors");
      }
    });
  });

  it("4. an indoors answer never comes with a better time", async () => {
    await holds(playable, (w) => {
      const result = solve(w);
      if (answered(result) && result.action === "indoors") expect(result.betterTime.type).toBe("none");
    });
  });

  it("5. the better time never changes the action", async () => {
    await holds(playable, (w) => {
      if (w.startHour === "flexible") return;
      // Without any NOAA value there is never a better time from the hourly forecast.
      const without: World = { ...w, ozone: Array(24).fill(null), pm25: Array(24).fill(null) };
      const a = solve(w);
      const b = solve(without);
      if (!answered(a) || !answered(b)) return;
      expect([a.action, a.advice, a.mainProblem]).toEqual([b.action, b.advice, b.mainProblem]);
    });
  });

  it("6. the same input gives the same answer", async () => {
    await holds(playable, (w) => {
      expect(solve(w)).toEqual(solve(structuredClone(w)));
    });
  });

  it("7. a suggested time is never past, never outside the allowed hours, and fits the activity", async () => {
    await holds(playable, (w) => {
      const result = solve(w);
      if (!answered(result) || result.betterTime.type === "similar" || result.betterTime.type === "none") return;
      const { activity, now, settings } = build(w);
      const time = result.betterTime;
      const [first, last] = [settings.allowedHours.first, settings.allowedHours.last];
      const span = time.type === "hours" ? [houstonHour(time.startsAt), houstonHour(time.endsAt)] : Object.values(settings.timing.parts[time.type === "part" ? time.part : "morning"]);
      const startable = span[0]! >= first ? Array.from({ length: span[1]! - span[0]! }, (_, i) => span[0]! + i).filter((h) => houstonToUtc(addDays(day, ahead), h) >= now) : [];
      expect(span[1]).toBeLessThanOrEqual(last);
      expect(startable.length).toBeGreaterThanOrEqual(Math.ceil(activity.minutes / 60));
      if (time.type === "hours") expect(time.startsAt >= now).toBe(true);
    });
  });
});

describe("just below, at and just above every cutoff and age limit", () => {
  const { ageLimits } = realSettings;
  const now = houstonToUtc(day, 9);
  const ago = (hours: number, extraMinutes = 0) => new Date(Date.parse(now) - (hours * 60 + extraMinutes) * 60_000).toISOString();

  it.each(Object.entries(rules.heat.cutoffs))("%s cutoffs", (_, cutoffs) => {
    const steps = [["low", "moderate"], ["moderate", "high"], ["high", "extreme"]] as const;
    for (const [under, level] of steps) {
      const cutoff = cutoffs[level];
      expect([cutoff - 0.1, cutoff, cutoff + 0.1].map((v) => heatLevel(v, cutoffs))).toEqual([under, level, level]);
    }
  });

  it("AirNow reading age", async () => {
    const at = (minutes: number) => {
      const reading = { observedAt: ago(ageLimits.airnowReadingMaxHours, minutes), pollutant: "ozone", category: "hazardous", aqi: 400 };
      const data = { ...base, region: { ...base.region, readings: [reading] } } as unknown as AirData;
      const level = getAirLevel(data, now, realSettings);
      return level.kind === "level" && level.from === "reading";
    };
    expect([at(-1), at(0), at(1)]).toEqual([true, true, false]);
  });

  it("AirNow forecast issue date", async () => {
    const at = (daysAgo: number) => {
      const forecasts = base.region.forecasts.map((f) => ({ ...f, issuedDate: addDays(day, -daysAgo) }));
      return getAirLevel({ ...base, region: { ...base.region, forecasts } }, now, realSettings).kind;
    };
    const limit = ageLimits.airnowForecastMaxIssueDaysAgo;
    expect([at(limit - 1), at(limit), at(limit + 1)]).toEqual(["level", "level", "notEnoughData"]);
  });

  it("Weather Service age", async () => {
    const at = (minutes: number) => {
      const nwsHeat = { ...base.sources.nwsHeat, issuedAt: ago(ageLimits.weatherServiceMaxHours, minutes) };
      return heatByHour({ ...base, sources: { ...base.sources, nwsHeat } }, "central", day, now, realSettings, rules) !== null;
    };
    expect([at(-1), at(0), at(1)]).toEqual([true, true, false]);
  });

  it("NOAA run age", async () => {
    const at = (minutes: number) => {
      const noaaOzone = { ...base.sources.noaaOzone, issuedAt: ago(ageLimits.noaaRunMaxHours, minutes) };
      const forecasts = base.region.forecasts.map((f) => ({ ...f, category: "moderate" as const }));
      const data = { ...base, sources: { ...base.sources, noaaOzone }, region: { ...base.region, forecasts } };
      const result = getAnswer(data, { areaId: "central", activityId: "sports", startHour: 16 }, now, rules, realSettings);
      return answered(result) && !result.notes.includes("note.noTimingData");
    };
    expect([at(-1), at(0), at(1)]).toEqual([true, true, false]);
  });
});

describe("age limits, planning tomorrow", () => {
  const { ageLimits } = realSettings;
  const now = houstonToUtc(day, 9);
  const next = addDays(day, 1);
  const ago = (hours: number, extraMinutes = 0) => new Date(Date.parse(now) - (hours * 60 + extraMinutes) * 60_000).toISOString();

  it("AirNow forecast issue date", () => {
    const at = (daysAgo: number) => {
      const forecasts = base.region.forecasts.map((f) => ({ ...f, issuedDate: addDays(day, -daysAgo) }));
      return getAirLevel({ ...base, region: { ...base.region, forecasts } }, now, realSettings, next).kind;
    };
    const limit = ageLimits.airnowForecastMaxIssueDaysAgo;
    expect([at(limit), at(limit + 1)]).toEqual(["level", "notEnoughData"]);
  });

  it("Weather Service age", () => {
    const at = (minutes: number) => {
      const nwsHeat = { ...base.sources.nwsHeat, issuedAt: ago(ageLimits.weatherServiceMaxHours, minutes) };
      return heatByHour({ ...base, sources: { ...base.sources, nwsHeat } }, "central", next, now, realSettings, rules) !== null;
    };
    expect([at(0), at(1)]).toEqual([true, false]);
  });

  it("NOAA run age", () => {
    const at = (minutes: number) => {
      const noaaOzone = { ...base.sources.noaaOzone, issuedAt: ago(ageLimits.noaaRunMaxHours, minutes) };
      const forecasts = base.region.forecasts.map((f) => ({ ...f, category: "moderate" as const }));
      const data = { ...base, sources: { ...base.sources, noaaOzone }, region: { ...base.region, forecasts } };
      const result = getAnswer(data, { areaId: "central", activityId: "sports", startHour: 16 }, now, rules, realSettings, next);
      return answered(result) && result.day === next && !result.notes.includes("note.noTimingData");
    };
    expect([at(0), at(1)]).toEqual([true, false]);
  });
});
