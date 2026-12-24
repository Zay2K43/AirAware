// The outside check of the live site: is everything a visitor sees young enough, or else withheld?
import type { Result } from "../shared/answer";
import type { Choices } from "../shared/choices";
import { sourceIds, type AirData } from "../shared/data-format";
import { settings } from "../shared/settings";
import { addDays, houstonDate } from "../src/lib/time";

/** What the app would answer for these choices right now. */
export type Engine = (data: AirData, choices: Choices) => Result;

type Ages = Record<(typeof sourceIds)[number], string>;
export type Check = { pass: boolean; ages: Ages; reason: string };

export function checkLive(data: AirData | null, now: string, engine: Engine): Check {
  const ages = Object.fromEntries(sourceIds.map((id) => [id, ""])) as Ages;
  if (!data) return { pass: false, ages, reason: "the live page or data file could not be loaded" };

  const hoursSince = (time: string) => (Date.parse(now) - Date.parse(time)) / 3_600_000;
  const newestReading = data.region.readings.map((r) => r.observedAt).sort().at(-1);
  for (const id of sourceIds) {
    const from = id === "airnowReading" ? newestReading : (data.sources[id].issuedAt ?? data.sources[id].issuedDate);
    ages[id] = from ? (id === "airnowForecast" ? from.slice(0, 10) : hoursSince(from).toFixed(1)) : "";
  }
  // Paused: the app shows no advice at all.
  if (data.paused.active) return { pass: true, ages, reason: "paused" };

  const { ageLimits } = settings;
  const today = houstonDate(now);
  const forecastOld = !data.region.forecasts.some(
    (f) => f.validDate === today && f.issuedDate >= addDays(today, -ageLimits.airnowForecastMaxIssueDaysAgo),
  );
  const tooOld = (time: string | null | undefined, limit: number) => !time || hoursSince(time) > limit;
  const old = {
    airnowReading: tooOld(newestReading, ageLimits.airnowReadingMaxHours),
    nwsHeat: tooOld(data.sources.nwsHeat.issuedAt, ageLimits.weatherServiceMaxHours),
    noaaOzone: tooOld(data.sources.noaaOzone.issuedAt, ageLimits.noaaRunMaxHours),
    noaaPm25: tooOld(data.sources.noaaPm25.issuedAt, ageLimits.noaaRunMaxHours),
  };

  const shown = new Set<string>();
  for (const areaId of Object.keys(data.areas)) {
    for (const activity of settings.activities) {
      const result = engine(data, { areaId, activityId: activity.id, startHour: "flexible" });
      if (result.kind !== "answer") continue;
      if (forecastOld) shown.add("airnowForecast");
      if (old.airnowReading && (result.air.from === "reading" || !result.notes.includes("note.noReading"))) shown.add("airnowReading");
      if (old.nwsHeat && !result.notes.includes("note.noHeatData")) shown.add("nwsHeat");
      // A time picked by pollutant needs that pollutant's hourly forecast.
      const time = result.betterTime;
      if ((time.type === "hours" || time.type === "part") && time.because !== "heat") {
        if (old[time.because === "pm25" ? "noaaPm25" : "noaaOzone"]) shown.add(time.because === "pm25" ? "noaaPm25" : "noaaOzone");
      }
    }
  }
  return { pass: !shown.size, ages, reason: shown.size ? `old data still shown: ${[...shown].join(" ")}` : "" };
}

export const csvHeader = `time,result,${sourceIds.join(",")},reason`;
export const csvRow = (now: string, { pass, ages, reason }: Check) =>
  [now, pass ? "pass" : "fail", ...sourceIds.map((id) => ages[id]), reason.replaceAll(",", ";")].join(",");

export function summarizeChecks(csv: string, now: string): string {
  const weekAgo = Date.parse(now) - 7 * 24 * 3_600_000;
  const rows = csv
    .split("\n")
    .map((line) => line.split(","))
    .filter(([time]) => Date.parse(time!) > weekAgo && Date.parse(time!) <= Date.parse(now));
  if (!rows.length) return "No checks ran in the last 7 days.\n";
  const passed = rows.filter(([, result]) => result === "pass").length;
  const hours = new Set(rows.map(([time]) => time!.slice(0, 13))).size;
  return `Week ending ${now.slice(0, 10)}: ${((100 * passed) / rows.length).toFixed(1)}% of ${rows.length} checks passed (target 99%). ${168 - hours} of 168 hours had no check.\n`;
}
