// Made-up days for tests and previews. No value here is real.
import { areas } from "./areas";
import { addDays, houstonHour, houstonToUtc } from "../src/lib/time";

export const sampleNames = [
  "good-day", "orange-ozone-day", "red-ozone-day", "purple-day", "hot-day", "smoke-day", "flat-day",
  "missing-airnow", "old-airnow", "old-reading", "missing-noaa", "missing-heat", "all-old", "paused",
  "unknown-version", "broken",
] as const;
export type SampleName = (typeof sampleNames)[number];

type Shape = (hour: number) => number;
/** Low in the morning, highest from 3 to 5 pm. */
const afternoonPeak = (low: number, mid: number, high: number): Shape => (h) =>
  h >= 15 && h < 17 ? high : h >= 11 && h < 20 ? mid : low;

const mildHeat: Shape = () => 70;
const hotHeat: Shape = (h) => (h >= 13 && h < 18 ? 92 : h >= 11 && h < 20 ? 82 : 72);

export type Day = { category: string; aqi: number; pollutant: "ozone" | "pm25"; ozone: Shape; pm25: Shape; heat: Shape };
const good: Day = { category: "good", aqi: 42, pollutant: "ozone", ozone: afternoonPeak(20, 30, 40), pm25: () => 6, heat: mildHeat };
const orange: Day = { ...good, category: "usg", aqi: 112, ozone: afternoonPeak(35, 70, 90) };

const days: Partial<Record<SampleName, Day>> = {
  "good-day": good,
  "red-ozone-day": { ...good, category: "unhealthy", aqi: 160, ozone: afternoonPeak(45, 90, 120) },
  "purple-day": { ...good, category: "veryUnhealthy", aqi: 215, ozone: afternoonPeak(60, 110, 150) },
  "hot-day": { ...good, heat: hotHeat },
  "smoke-day": { ...good, category: "usg", aqi: 130, pollutant: "pm25", pm25: (h) => (h < 11 ? 22 : h < 15 ? 45 : 55) },
  "flat-day": { ...good, category: "moderate", aqi: 70, ozone: (h) => 55 + (h % 2) },
};

/**
 * @param date the Houston date the sample is "today" for
 * @param now when the file was "made"; 6:45 am Houston time unless given
 */
export function buildSample(name: SampleName, date: string, now = houstonToUtc(date, 6, 45), changes: Partial<Day> = {}): unknown {
  const day = { ...(days[name] ?? orange), ...changes };
  const before = (hours: number) => new Date(Date.parse(now) - hours * 3_600_000).toISOString();
  const allOld = name === "all-old";
  const noAirnow = name === "missing-airnow";
  const oldAirnow = name === "old-airnow" || allOld;
  const noNoaa = name === "missing-noaa";
  const noHeat = name === "missing-heat";
  const issuedDate = addDays(date, oldAirnow ? -3 : 0);
  const readingAt = before(allOld ? 72 : name === "old-reading" ? 5 : 0.75);

  const source = (credit: string, issuedAt: string | null, failed = false) => ({
    status: failed ? "failed" : "ok",
    issuedAt,
    issuedDate: null,
    fetchedAt: now,
    validFrom: null,
    validTo: null,
    credit,
    note: failed ? "made-up failure" : null,
  });

  const start = Date.parse(houstonToUtc(date, 0));
  const hours = Array.from({ length: 48 }, (_, i) => {
    const at = new Date(start + i * 3_600_000).toISOString();
    const h = houstonHour(at);
    return {
      at,
      ...(noNoaa ? {} : { modelOzonePpb: day.ozone(h), modelPm25Ugm3: day.pm25(h) }),
      // An hour with no heat number is left out, as the real service sometimes does.
      ...(noHeat || Number.isNaN(day.heat(h)) ? {} : { heat: { measure: "wbgtF", value: day.heat(h) } }),
    };
  });

  const forecasts = [date, addDays(date, 1)].map((validDate) => ({
    validDate,
    issuedDate,
    pollutant: day.pollutant,
    category: day.category,
    aqi: day.aqi,
    isPrimary: true,
  }));
  const noaaIssued = before(allOld ? 72 : 6);

  const file = {
    schema: "1.0",
    generatedAt: now,
    paused: name === "paused" ? { active: true, reason: "made-up pause", since: now } : { active: false, reason: null, since: null },
    sources: {
      airnowForecast: { ...source("Made-up sample", null, noAirnow), issuedDate: noAirnow ? null : issuedDate },
      airnowReading: source("Made-up sample", null, noAirnow),
      noaaOzone: source("Made-up sample", noNoaa ? null : noaaIssued, noNoaa),
      noaaPm25: source("Made-up sample", noNoaa ? null : noaaIssued, noNoaa),
      nwsHeat: source("Made-up sample", noHeat ? null : before(allOld ? 72 : 1), noHeat),
    },
    region: {
      name: "Houston-Galveston-Brazoria",
      forecasts: noAirnow ? [] : forecasts,
      readings: noAirnow
        ? []
        : [{ observedAt: readingAt, pollutant: day.pollutant, category: "good", aqi: 30, }],
    },
    areas: Object.fromEntries(areas.map((area) => [area.id, hours])),
  };

  if (name === "unknown-version") return { ...file, schema: "9.0" };
  if (name === "broken") return { ...file, generatedAt: "not a time", sources: {} };
  return file;
}
