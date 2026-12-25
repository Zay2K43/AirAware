// Research only (steps 8.3 and 11.3). Pure functions: no network, no files, same numbers every run.
import { settings } from "../../shared/settings";
import type { AirData } from "../../shared/data-format";
import { pickBetterTime } from "../../src/engine/better-time";
import type { HeatLevel } from "../../src/engine/heat";
import { rules } from "../../src/lib/rules";
import { addDays, houstonDate, houstonHour, houstonToUtc } from "../../src/lib/time";
import type { Monitor } from "./lib";
import marks from "./pass-marks.json" with { type: "json" };

export type Day = Map<string, Map<number, number>>;
/** Houston day, then place, then Houston hour. */
export type Forecasts = Map<string, Day>;
/** Monitor, then Houston day, then Houston hour. */
export type Measured = Map<string, Map<string, Map<number, number>>>;

const { first, last } = settings.allowedHours;
const allowed = Array.from({ length: last - first }, (_, i) => first + i);
const enoughDays = 20;
const lengths = [60, 120] as const;
const modes = ["hours", "parts"] as const;

export function requireAgreed(status: string) {
  if (status !== "agreed") {
    throw new Error('Scoring has not started: agree the pass marks with the clinicians first, then set "status": "agreed" in pass-marks.json and commit that on its own.');
  }
}

function add(map: Forecasts, day: string, place: string, hour: number, value: number) {
  const places = map.get(day) ?? new Map();
  map.set(day, places.set(place, (places.get(place) ?? new Map()).set(hour, value)));
}

/** noaa-2026.csv: day, run, start of the hour (UTC), place, ppb. */
export function parseForecast(csv: string): Forecasts {
  const found: Forecasts = new Map();
  for (const line of csv.trim().split("\n").slice(1)) {
    const [day, , at, place, ppb] = line.split(",");
    if (ppb) add(found, day!, place!, houstonHour(at!), Number(ppb));
  }
  return found;
}

type Published = { generatedAt: string; areas: Record<string, { at: string; modelOzonePpb?: number }[]> };

/** What a parent would have seen at 6:45 am: the newest file published by then. */
export function forecastAt645(files: Published[], day: string): Day | null {
  const limit = Date.parse(houstonToUtc(day, 6, 45));
  const earliest = Date.parse(houstonToUtc(addDays(day, -1), 6, 45));
  const usable = files.filter((f) => Date.parse(f.generatedAt) <= limit && Date.parse(f.generatedAt) > earliest);
  const newest = usable.sort((a, b) => Date.parse(a.generatedAt) - Date.parse(b.generatedAt)).at(-1);
  if (!newest) return null;
  const found: Forecasts = new Map();
  for (const [area, hours] of Object.entries(newest.areas)) {
    for (const hour of hours) {
      if (houstonDate(hour.at) === day && hour.modelOzonePpb !== undefined) add(found, day, area, houstonHour(hour.at), hour.modelOzonePpb);
    }
  }
  return found.get(day) ?? null;
}

/** The hours the app's own time picker would suggest to a parent who is flexible, or null. */
function suggest(forecast: Map<number, number>, day: string, mode: (typeof modes)[number], minutes: number): number[] | null {
  const now = houstonToUtc(day, first);
  const data = {
    sources: { noaaOzone: { issuedAt: now } },
    areas: { x: [...forecast].map(([hour, ppb]) => ({ at: houstonToUtc(day, hour), modelOzonePpb: ppb })) },
  } as unknown as AirData;
  return pickBetterTime({
    data,
    areaId: "x",
    day,
    now,
    start: "flexible",
    activity: settings.activities.find((a) => a.minutes === minutes)!,
    air: { kind: "level", category: "moderate", aqi: null, pollutant: "ozone", from: "forecast", notes: [] },
    // There is no heat history, so every hour is the same for heat: ozone alone is compared.
    heat: new Map<number, HeatLevel>(allowed.map((hour) => [hour, "low"])),
    rules,
    settings: { ...settings, timing: { ...settings.timing, mode } },
  }).hours;
}

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
const peakHour = (values: Map<number, number>) => allowed.filter((h) => values.has(h)).reduce((best, h) => (values.get(h)! > values.get(best)! ? h : best));
const at = (values: Map<number, number>, hours: number[]) => (hours.every((h) => values.has(h)) ? mean(hours.map((h) => values.get(h)!)) : null);

type Row = { monitor: string; day: string; mode: (typeof modes)[number]; minutes: number; offBy: number; better: boolean | null; gain: number | null };

export type Result = {
  mode: string;
  minutes: number;
  days: number;
  suggested: number;
  peakWithin: number[];
  better: number;
  gain: number;
  passes: boolean[];
};

export type Scores = {
  results: Result[];
  skipped: number;
  monitorDays: number;
  byMonitor: [string, Result[]][];
  byMonth: [string, Result[]][];
  areas: { differingDays: number; comparedDays: number; spreadPpb: number };
  minDifference: { ppb: number | null; shares: { ppb: number; pairs: number; right: number }[] };
};

function totals(rows: Row[]): Result[] {
  return modes.flatMap((mode) =>
    lengths.map((minutes): Result => {
      const mine = rows.filter((r) => r.mode === mode && r.minutes === minutes);
      const judged = mine.filter((r) => r.better !== null);
      const share = (count: number, of: number) => (of ? count / of : 0);
      const peakWithin = [1, 2, 3].map((n) => share(mine.filter((r) => r.offBy <= n).length, mine.length));
      const better = share(judged.filter((r) => r.better).length, judged.length);
      const gain = judged.length ? mean(judged.map((r) => r.gain!)) : 0;
      const [peak, lower, beats] = marks.marks;
      const passes = [mine.length > 0 && peakWithin[1]! >= peak!.atLeast!, judged.length > 0 && better >= lower!.atLeast!, judged.length > 0 && gain > beats!.moreThan!];
      return { mode, minutes, days: mine.length, suggested: judged.length, peakWithin, better, gain: Math.round(gain * 10) / 10, passes };
    }),
  );
}

export function score(input: { forecasts: Forecasts; measured: Measured; days: string[]; monitors: Monitor[]; placeOf: (m: Monitor) => string }): Scores {
  const rows: Row[] = [];
  const pairs = [2, 5, 8, 10, 15].map((ppb) => ({ ppb, pairs: 0, right: 0 }));
  let skipped = 0;
  let monitorDays = 0;
  let differingDays = 0;
  let comparedDays = 0;
  const spreads: number[] = [];

  for (const day of [...input.days].sort()) {
    const windows = new Set<string>();
    let places = 0;
    const peaks: number[] = [];
    for (const monitor of input.monitors) {
      const forecast = input.forecasts.get(day)?.get(input.placeOf(monitor));
      const truth = input.measured.get(monitor.id)?.get(day);
      // At most two of the allowed hours may be missing. Nothing is ever filled in.
      if (!forecast || !truth || allowed.filter((h) => truth.has(h)).length < allowed.length - 2 || allowed.some((h) => !forecast.has(h))) {
        skipped++;
        continue;
      }
      monitorDays++;
      places++;
      peaks.push(truth.get(peakHour(truth))!);
      windows.add(String(suggest(forecast, day, "parts", 120)));

      for (const hour of allowed) {
        for (const other of allowed) {
          const difference = forecast.get(other)! - forecast.get(hour)!;
          if (!truth.has(hour) || !truth.has(other) || difference <= 0) continue;
          for (const row of pairs) {
            if (difference < row.ppb) continue;
            row.pairs++;
            if (truth.get(other)! > truth.get(hour)!) row.right++;
          }
        }
      }

      for (const mode of modes) {
        for (const minutes of lengths) {
          const chosen = suggest(forecast, day, mode, minutes);
          const offBy = Math.abs(peakHour(forecast) - peakHour(truth));
          let better: boolean | null = null;
          let gain: number | null = null;
          const value = chosen && at(truth, chosen);
          // The fixed rule: go at the first allowed start in the morning.
          const fixed = at(truth, allowed.slice(0, minutes / 60));
          if (chosen && value !== null && value !== undefined && fixed !== null) {
            // The day's peak hours: the worst stretch of the same length.
            const stretches = allowed.flatMap((start) => at(truth, allowed.filter((h) => h >= start && h < start + chosen.length)) ?? []);
            better = value < Math.max(...stretches);
            gain = fixed - value;
          }
          rows.push({ monitor: monitor.name, day, mode, minutes, offBy, better, gain });
        }
      }
    }
    if (places > 1) {
      comparedDays++;
      if (windows.size > 1) differingDays++;
      spreads.push(Math.max(...peaks) - Math.min(...peaks));
    }
  }

  const grouped = (key: (r: Row) => string): [string, Result[]][] =>
    [...new Set(rows.map(key))].sort().map((name) => [name, totals(rows.filter((r) => key(r) === name))]);

  return {
    results: totals(rows),
    skipped,
    monitorDays,
    byMonitor: grouped((r) => r.monitor),
    byMonth: grouped((r) => r.day.slice(0, 7)),
    areas: { differingDays, comparedDays, spreadPpb: spreads.length ? Math.round(mean(spreads)) : 0 },
    // The smallest forecast difference that puts two hours in the right order 4 times in 5.
    minDifference: { ppb: pairs.find((p) => p.pairs && p.right / p.pairs >= 0.8)?.ppb ?? null, shares: pairs },
  };
}

const percent = (share: number) => `${Math.round(share * 100)}%`;
const verdict = (passes: boolean) => (passes ? "PASS" : "FAIL");

export function summaryMarkdown(scores: Scores, title: string): string {
  const days = Math.max(0, ...scores.results.map((r) => r.days));
  const byMode = (mode: string) => scores.results.filter((r) => r.mode === mode);
  const table = (groups: [string, Result[]][]) => [
    "| | Mode | Minutes | Days | Peak within 2 h | Really better | Gain over morning, ppb |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    ...groups.flatMap(([name, results]) =>
      results.map((r) => `| ${name} | ${r.mode} | ${r.minutes} | ${r.days} | ${percent(r.peakWithin[1]!)} | ${percent(r.better)} | ${r.gain} |`),
    ),
  ];
  return [
    `# ${title}`,
    "",
    ...(days < enoughDays ? [`**Too few days to judge** (${days} scored days; at least ${enoughDays} are needed). The numbers below are not a result.`, ""] : []),
    "## Pass or fail",
    "",
    ...modes.flatMap((mode) =>
      marks.marks.map(
        (mark, i) => `- **${mode === "hours" ? "Exact hours" : "Parts of the day"}, ${verdict(byMode(mode).every((r) => r.passes[i]))}:** ${mark.measure}.`,
      ),
    ),
    "",
    "## The numbers",
    "",
    "| Mode | Minutes | Days | With a suggestion | Peak within 1 / 2 / 3 h | Really better | Gain over morning, ppb |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    ...scores.results.map(
      (r) => `| ${r.mode} | ${r.minutes} | ${r.days} | ${r.suggested} | ${r.peakWithin.map(percent).join(" / ")} | ${percent(r.better)} | ${r.gain} |`,
    ),
    "",
    `"Days" counts one monitor on one day. ${scores.monitorDays} were scored and ${scores.skipped} were skipped for missing values.`,
    "Heat is not part of this test, because there is no heat history.",
    "",
    "## Do the areas differ?",
    "",
    `The suggested time differed between areas on ${scores.areas.differingDays} of ${scores.areas.comparedDays} days, and the monitors' highest readings were ${scores.areas.spreadPpb} ppb apart on average.`,
    "",
    "## Smallest difference worth showing",
    "",
    scores.minDifference.ppb === null
      ? "No difference tested put two hours in the right order 4 times in 5."
      : `${scores.minDifference.ppb} ppb: the smallest tested difference in the forecast that put two hours in the right order at least 4 times in 5.`,
    "",
    "| Forecast difference of at least | Pairs of hours | Right order |",
    "| --- | --- | --- |",
    ...scores.minDifference.shares.map((s) => `| ${s.ppb} ppb | ${s.pairs} | ${percent(s.pairs ? s.right / s.pairs : 0)} |`),
    "",
    "## By monitor",
    "",
    ...table(scores.byMonitor),
    "",
    "## By month",
    "",
    ...table(scores.byMonth),
    "",
  ].join("\n");
}
