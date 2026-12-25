// Checks one day of published data files against a minimum written by hand and against AirNow's own file.
import { parseAirData, type AirData } from "../../shared/data-format";
import type { RuleTables } from "../../shared/rules";
import { settings } from "../../shared/settings";
import { getAnswer } from "../../src/engine/answer";
import { tomorrowAvailable } from "../../src/engine/tomorrow";
import { addDays, houstonDate, houstonToUtc } from "../../src/lib/time";
import { readAirNow, type Level, type Line } from "./airnow-reader";
import minimum from "./minimum-advice.json" with { type: "json" };

const strictness = { asPlanned: 0, watch: 1, heatBreaks: 1, ease: 2, indoors: 3 };
const order: Level[] = ["good", "moderate", "usg", "unhealthy", "veryUnhealthy", "hazardous"];

export type Stored = { name: string; data: unknown; raw: string | null };
export type DayResult = {
  day: string;
  status: "ok" | "failed" | "missing" | "notCompared";
  files: number;
  answers: number;
  tooLenient: string[];
  differences: string[];
  notCompared: string[];
};

/** Published values that AirNow's own file does not say. */
function compare(name: string, data: AirData, lines: Line[]): string[] {
  const problems: string[] = [];
  const check = (what: string, found: Line | undefined, category: string, aqi: number | null) => {
    if (!found) problems.push(`${name}: ${what} was published but is not in AirNow's file`);
    else if (found.category !== category || found.aqi !== aqi) problems.push(`${name}: ${what} says ${category} AQI ${aqi}, AirNow says ${found.category} AQI ${found.aqi}`);
  };
  if (data.sources.airnowForecast.status === "ok") {
    for (const f of data.region.forecasts) {
      check(`forecast ${f.validDate} ${f.pollutant}`, lines.find((l) => l.kind === "F" && l.date === f.validDate && l.pollutant === f.pollutant), f.category, f.aqi);
    }
  }
  if (data.sources.airnowReading.status === "ok") {
    for (const r of data.region.readings) {
      check(`reading ${r.observedAt} ${r.pollutant}`, lines.find((l) => l.kind === "O" && l.at === Date.parse(r.observedAt) && l.pollutant === r.pollutant), r.category, r.aqi);
    }
  }
  return problems;
}

/** The worst level AirNow itself shows for the day: that day's forecasts and, for today, recent readings. */
function worstLevel(data: AirData, lines: Line[] | null, day: string, now: number): Level | null {
  const recent = (at: number) => day === houstonDate(new Date(now).toISOString()) && now - at <= settings.ageLimits.airnowReadingMaxHours * 3_600_000;
  const found = lines
    ? lines.filter((l) => (l.kind === "F" ? l.date === day : recent(l.at!))).map((l) => l.category)
    : [...data.region.forecasts.filter((f) => f.validDate === day), ...data.region.readings.filter((r) => recent(Date.parse(r.observedAt)))].map((x) => x.category);
  return found.length ? order[Math.max(...found.map((c) => order.indexOf(c)))]! : null;
}

export function auditDay(day: string, files: Stored[], rules: RuleTables): DayResult {
  const tooLenient = new Set<string>();
  const differences: string[] = [];
  const notCompared: string[] = [];
  let answers = 0;

  for (const file of files) {
    const parsed = parseAirData(file.data);
    if (!parsed.ok) {
      differences.push(`${file.name}: the published file does not pass the format check`);
      continue;
    }
    const data = parsed.data;
    const lines = file.raw === null ? null : readAirNow(file.raw);
    if (lines) differences.push(...compare(file.name, data, lines));
    else notCompared.push(file.name);

    const now = data.generatedAt;
    if (houstonDate(now) !== day) continue;
    const { first, last } = settings.allowedHours;
    // Today's answers, and tomorrow's wherever the app would offer them.
    for (const [target, label] of [[day, ""], [addDays(day, 1), "tomorrow, "]] as const) {
      const level = worstLevel(data, lines, target, Date.parse(now));
      const starts = [...Array.from({ length: last - first }, (_, i) => first + i).filter((h) => houstonToUtc(target, h) >= now), "flexible" as const];
      for (const areaId of Object.keys(data.areas)) {
        if (target !== day && !tomorrowAvailable(data, areaId, now, rules, settings)) continue;
        for (const activity of settings.activities) {
          for (const startHour of starts) {
            const result = getAnswer(data, { areaId, activityId: activity.id, startHour }, now, rules, settings, target);
            if (result.kind !== "answer") continue;
            answers++;
            if (!level || strictness[result.action] >= strictness[minimum[activity.duration][level] as keyof typeof strictness]) continue;
            // One line per file, day, area, activity and rule, not one per hour.
            tooLenient.add(`${file.name}: ${label}${areaId}, ${activity.id}, rule ${result.advice.map((a) => a.ruleId).join(" + ")}: said ${result.action} on a ${level} day`);
          }
        }
      }
    }
  }

  const status = !files.length ? "missing" : tooLenient.size || differences.length ? "failed" : notCompared.length === files.length ? "notCompared" : "ok";
  return { day, status, files: files.length, answers, tooLenient: [...tooLenient], differences, notCompared };
}

export function weekSummary(days: DayResult[]): string {
  const sum = (count: (d: DayResult) => number) => days.reduce((total, d) => total + count(d), 0);
  const missing = days.filter((d) => d.status === "missing").map((d) => d.day);
  return [
    `# Audit, ${days.map((d) => d.day).sort()[0]} to ${days.map((d) => d.day).sort().at(-1)}`,
    "",
    "| What | Count |",
    "| --- | --- |",
    `| Days audited | ${days.length} |`,
    `| Files checked | ${sum((d) => d.files)} |`,
    `| Answers checked | ${sum((d) => d.answers)} |`,
    `| Too-lenient answers | ${sum((d) => d.tooLenient.length)} |`,
    `| Value differences | ${sum((d) => d.differences.length)} |`,
    `| Files not compared with AirNow | ${sum((d) => d.notCompared.length)} |`,
    `| Days with no files | ${missing.length}${missing.length ? ` (${missing.join(", ")})` : ""} |`,
    "",
  ].join("\n");
}
