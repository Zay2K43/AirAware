// Heat level for each hour. An hour with no value is left out, never treated as low.
import type { AirData } from "../../shared/data-format";
import type { Cutoffs, RuleTables } from "../../shared/rules";
import type { Settings } from "../../shared/settings";
import { houstonDate, houstonHour } from "../lib/time";

export const heatLevels = ["low", "moderate", "high", "extreme"] as const;
export type HeatLevel = (typeof heatLevels)[number];

export function heatLevel(value: number, cutoffs: Cutoffs): HeatLevel {
  if (value >= cutoffs.extreme) return "extreme";
  if (value >= cutoffs.high) return "high";
  if (value >= cutoffs.moderate) return "moderate";
  return "low";
}

/** Houston hour to heat level for one area and day. Null when the heat data can't be used at all. */
export function heatByHour(data: AirData, areaId: string, day: string, now: string, settings: Settings, rules: RuleTables): Map<number, HeatLevel> | null {
  const { issuedAt } = data.sources.nwsHeat;
  const maxAge = settings.ageLimits.weatherServiceMaxHours * 3_600_000;
  // Decided by the time on the values, not by the source's status.
  if (!issuedAt || Date.parse(now) - Date.parse(issuedAt) > maxAge) return null;

  const hours = (data.areas[areaId] ?? []).filter((h) => h.heat && houstonDate(h.at) === day);
  if (!hours.length || new Set(hours.map((h) => h.heat!.measure)).size > 1) return null;

  const levels = new Map<number, HeatLevel>();
  for (const { at, heat } of hours) {
    const hour = houstonHour(at);
    const level = heatLevel(heat!.value, rules.heat.cutoffs[heat!.measure]);
    // One clock hour repeats when clocks go back: keep the hotter one.
    const before = levels.get(hour);
    if (!before || heatLevels.indexOf(level) > heatLevels.indexOf(before)) levels.set(hour, level);
  }
  return levels;
}
