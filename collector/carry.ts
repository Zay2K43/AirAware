// When a source fails, its last good values are kept with their original times. Old data stays old:
// the app decides by those times whether it is still young enough to use.
import { parseAirData, type AirData, type Hour } from "../shared/data-format";
import { houstonDate } from "../src/lib/time";
import type { Context, SourceId } from "./types";

/** The file that is live now, or null if it can't be used. */
export async function previousFrom(download: Context["download"], url: string): Promise<AirData | null> {
  try {
    const result = parseAirData(JSON.parse(await download(url)));
    if (!result.ok || Object.values(result.data.sources).some((s) => s.credit === "Made-up sample")) return null;
    return result.data;
  } catch {
    return null;
  }
}

const hourField: Partial<Record<SourceId, "heat" | "modelOzonePpb" | "modelPm25Ugm3">> = {
  nwsHeat: "heat",
  noaaOzone: "modelOzonePpb",
  noaaPm25: "modelPm25Ugm3",
};

export function carryOver(fresh: AirData, previous: AirData | null, now: string): AirData {
  const data = structuredClone(fresh);
  const today = houstonDate(now);
  const thisHour = new Date(Math.floor(Date.parse(now) / 3_600_000) * 3_600_000).toISOString();
  // Hours that are already past are of no use to anyone.
  for (const [area, hours] of Object.entries(data.areas)) data.areas[area] = hours.filter((hour) => hour.at >= thisHour);
  if (!previous) return data;

  for (const id of Object.keys(data.sources) as SourceId[]) {
    const last = previous.sources[id];
    // fetchedAt is set only when there are values from a good read, however long ago.
    if (data.sources[id].status !== "failed" || !last.fetchedAt) continue;
    data.sources[id] = { ...last, status: "failed", note: data.sources[id].note };

    // A forecast keeps its own date, so yesterday's can never pass as today's.
    if (id === "airnowForecast") data.region.forecasts = previous.region.forecasts.filter((f) => f.validDate >= today);
    if (id === "airnowReading") data.region.readings = previous.region.readings;

    const field = hourField[id];
    if (!field) continue;
    for (const [area, hours] of Object.entries(previous.areas)) {
      const byTime = new Map((data.areas[area] ?? []).map((hour) => [hour.at, hour]));
      for (const hour of hours) {
        if (hour.at < thisHour || hour[field] === undefined) continue;
        byTime.set(hour.at, { ...byTime.get(hour.at), at: hour.at, [field]: hour[field] } as Hour);
      }
      data.areas[area] = [...byTime.values()].sort((a, b) => a.at.localeCompare(b.at));
    }
  }
  return data;
}
