// Today's official air level. AirNow alone sets it. The time is always passed in.
import { categories, type AirData, type Category, type Pollutant } from "../../shared/data-format";
import type { Settings } from "../../shared/settings";
import { addDays, houstonDate } from "../lib/time";

export type AirLevel = {
  kind: "level";
  category: Category;
  aqi: number | null;
  pollutant: Pollutant;
  from: "forecast" | "reading";
  notes: "note.noReading"[];
};

export function getAirLevel(data: AirData, now: string, settings: Settings, day = houstonDate(now)): AirLevel | { kind: "notEnoughData" } {
  const today = houstonDate(now);
  const oldestIssue = addDays(today, -settings.ageLimits.airnowForecastMaxIssueDaysAgo);
  const forecasts = data.region.forecasts.filter((f) => f.validDate === day && f.issuedDate >= oldestIssue && f.issuedDate <= today);
  if (!forecasts.length) return { kind: "notEnoughData" };

  const maxAge = settings.ageLimits.airnowReadingMaxHours * 3_600_000;
  // A reading describes the air today. It says nothing about another day.
  const readings = day === today ? data.region.readings.filter((r) => Date.parse(now) - Date.parse(r.observedAt) <= maxAge) : [];

  const primary = new Set(forecasts.filter((f) => f.isPrimary).map((f) => f.pollutant));
  const candidates = [
    ...forecasts.map((f) => ({ ...f, from: "forecast" as const })),
    ...readings.map((r) => ({ ...r, from: "reading" as const })),
  ];
  // Worst category first; ties go to AirNow's primary pollutant, then the higher number, then ozone.
  const rank = (c: (typeof candidates)[number]) => [
    categories.indexOf(c.category),
    primary.has(c.pollutant) ? 1 : 0,
    c.aqi ?? -1,
    c.pollutant === "ozone" ? 1 : 0,
    c.from === "forecast" ? 1 : 0,
  ];
  const [worst] = candidates.sort((a, b) => {
    const left = rank(a);
    const right = rank(b);
    const i = left.findIndex((value, at) => value !== right[at]);
    return i < 0 ? 0 : right[i] - left[i];
  });

  return {
    kind: "level",
    category: worst.category,
    aqi: worst.aqi,
    pollutant: worst.pollutant,
    from: worst.from,
    notes: readings.length || day !== today ? [] : ["note.noReading"],
  };
}
