import type { AirData } from "../../shared/data-format";
import type { Language } from "./language";
import { clockTime, dayName, houstonDate } from "./time";

/** When the official air data is from: the newest reading, else the forecast's date. */
export function dataAge(data: AirData, now: string, language: Language): string | null {
  const newest = data.region.readings.map((r) => r.observedAt).sort().at(-1);
  if (newest) {
    const time = clockTime(newest, language);
    const date = houstonDate(newest);
    return date === houstonDate(now) ? time : `${dayName(date, language)}, ${time}`;
  }
  const issued = data.region.forecasts.map((f) => f.issuedDate).sort().at(-1);
  return issued ? dayName(issued, language) : null;
}
