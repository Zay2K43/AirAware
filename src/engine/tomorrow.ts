// Whether tomorrow can be planned at all. The advice itself comes from the same engine as today's.
import type { AirData } from "../../shared/data-format";
import type { RuleTables } from "../../shared/rules";
import type { Settings } from "../../shared/settings";
import { addDays, houstonDate, houstonHour } from "../lib/time";
import { getAirLevel } from "./air-level";
import { heatByHour } from "./heat";

/** True only when the forecast, the heat and the model for the main pollutant all cover tomorrow's hours. */
export function tomorrowAvailable(data: AirData, areaId: string, now: string, rules: RuleTables, settings: Settings): boolean {
  const day = addDays(houstonDate(now), 1);
  const air = getAirLevel(data, now, settings, day);
  if (air.kind === "notEnoughData" || (air.pollutant !== "ozone" && air.pollutant !== "pm25")) return false;

  const { issuedAt } = data.sources[air.pollutant === "pm25" ? "noaaPm25" : "noaaOzone"];
  if (!issuedAt || Date.parse(now) - Date.parse(issuedAt) > settings.ageLimits.noaaRunMaxHours * 3_600_000) return false;

  const key = air.pollutant === "pm25" ? "modelPm25Ugm3" : "modelOzonePpb";
  const modeled = new Set(
    (data.areas[areaId] ?? []).filter((h) => houstonDate(h.at) === day && h[key] !== undefined).map((h) => houstonHour(h.at)),
  );
  const heat = heatByHour(data, areaId, day, now, settings, rules);
  const { first, last } = settings.allowedHours;
  return Array.from({ length: last - first }, (_, i) => first + i).every((hour) => modeled.has(hour) && heat?.has(hour));
}
