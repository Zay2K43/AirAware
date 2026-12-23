// Picks a better time. It never changes the action or the advice messages.
import type { Because, BetterTime, Relation } from "../../shared/answer";
import type { AirData } from "../../shared/data-format";
import type { RuleTables } from "../../shared/rules";
import { partNames, type PartName, type Settings } from "../../shared/settings";
import { houstonDate, houstonHour, houstonToUtc } from "../lib/time";
import { adviceFor, touchedHours, type Activity } from "./advice";
import type { AirLevel } from "./air-level";
import type { HeatLevel } from "./heat";
import { findRule } from "./lookup";

export type Mode = Settings["timing"]["mode"];

export type TimingInput = {
  data: AirData;
  areaId: string;
  day: string;
  now: string;
  start: number | "flexible";
  activity: Activity;
  air: AirLevel;
  heat: Map<number, HeatLevel> | null;
  rules: RuleTables;
  settings: Settings;
};

/** `hours` are the hours a flexible choice should be advised for, when a time is suggested. */
export type Timing = { betterTime: BetterTime; hours: number[] | null };

type Option = { start: number; end: number; part?: PartName; level: number; value: number };

const none = (reason: "goodAllDay" | "indoors" | "noTimingData" | "noHeatData"): Timing => ({ betterTime: { type: "none", reason }, hours: null });
const similar: Timing = { betterTime: { type: "similar" }, hours: null };
const range = (start: number, end: number) => Array.from({ length: Math.max(0, end - start) }, (_, i) => start + i);

/** Start hours from now until the end of the day. */
export function hoursLeft(day: string, now: string, { first, last }: Settings["allowedHours"]): number[] {
  return range(first, last).filter((hour) => houstonToUtc(day, hour) >= now);
}

export function pickBetterTime(input: TimingInput): Timing {
  const { data, areaId, day, now, start, activity, air, heat, rules, settings } = input;
  const { allowedHours, timing } = settings;
  const flexible = start === "flexible";
  const left = hoursLeft(day, now, allowedHours);
  const length = touchedHours(0, activity).length;

  // A. When not to suggest a time, in this order.
  const chosen = flexible ? null : adviceFor(air, heat, touchedHours(start, activity), activity, rules);
  const airOnly = findRule(rules.air, air.category, activity.duration, activity.effort).action;
  if ((chosen ? chosen.action : airOnly) === "indoors") return none("indoors");

  const needed = flexible ? left : touchedHours(start, activity);
  if (!heat || needed.some((hour) => !heat.has(hour))) return none("noHeatData");

  if (air.category === "good" && left.length && [...left, ...needed].every((hour) => heat.get(hour) === "low")) return none("goodAllDay");

  const pollutant = air.pollutant === "ozone" || air.pollutant === "pm25" ? air.pollutant : null;
  const modeled = new Map<number, number>();
  for (const hour of data.areas[areaId] ?? []) {
    const value = pollutant === "pm25" ? hour.modelPm25Ugm3 : hour.modelOzonePpb;
    if (houstonDate(hour.at) === day && value !== undefined) modeled.set(houstonHour(hour.at), value);
  }

  // Morning mode either just says "morning", or compares by heat without any NOAA value.
  const byHeatOnly = timing.mode === "morning";
  if (!byHeatOnly) {
    const issuedAt = data.sources[pollutant === "pm25" ? "noaaPm25" : "noaaOzone"].issuedAt;
    const tooOld = !issuedAt || Date.parse(now) - Date.parse(issuedAt) > settings.ageLimits.noaaRunMaxHours * 3_600_000;
    if (!pollutant || tooOld || left.some((hour) => !modeled.has(hour))) return none("noTimingData");
  }

  // B. The options. An hour with no heat value is never suggested.
  const score = (hours: number[]) => ({
    level: adviceFor(air, heat, hours, activity, rules).strictness,
    value: byHeatOnly ? 0 : Math.max(...hours.map((hour) => modeled.get(hour)!)),
  });
  const fits = (hours: number[]) => hours.length >= length && hours.every((hour) => left.includes(hour) && heat.has(hour));
  const part = (name: PartName): Option | null => {
    const hours = range(timing.parts[name].start, timing.parts[name].end).filter((hour) => left.includes(hour));
    return fits(hours) ? { start: hours[0], end: hours[0] + hours.length, part: name, ...score(hours) } : null;
  };

  const saysMorning = byHeatOnly && air.pollutant === "ozone" && !["good", "moderate"].includes(air.category);
  const morning = saysMorning ? part("morning") : null;

  const options: Option[] = morning
    ? [morning]
    : timing.mode === "parts"
      ? partNames.map(part).filter((option) => option !== null)
      : left
          .filter((hour) => fits(touchedHours(hour, activity)))
          .map((hour) => ({ start: hour, end: hour + length, ...score(touchedHours(hour, activity)) }));
  // With one option there is nothing to compare. "Morning" is the exception: it is advice, not a comparison.
  if (options.length < (morning ? 1 : 2)) return none("noTimingData");

  // C. Lowest level, then lowest modeled value, then earliest.
  const ranked = [...options].sort((a, b) => a.level - b.level || a.value - b.value || a.start - b.start);
  const worst = ranked[ranked.length - 1];
  const minDifference = pollutant === "pm25" ? timing.minDifference.pm25Ugm3 : timing.minDifference.ozonePpb;
  // The parent's own time wins unless another is clearly better.
  const own =
    !flexible &&
    ranked.find((o) => start >= o.start && start + length <= o.end && o.level === ranked[0].level && o.value - ranked[0].value < minDifference);
  const best = own || ranked[0];

  // D. Decide. The chosen time already beats everything we could suggest: claim nothing.
  if (chosen && chosen.strictness < best.level) return none("noTimingData");
  // "Indoors" comes before "similar", so it can never come with a time.
  if (best.level >= rules.strictness.indoors!) return none("indoors");

  if (!morning) {
    const values = options.map((option) => option.value);
    const sameLevel = best.level === worst.level;
    if (sameLevel && (byHeatOnly || Math.max(...values) - Math.min(...values) < minDifference)) {
      // Every option can hold one hot hour while other hours are cool. That is not "similar".
      const hourly = new Set(left.filter((hour) => heat.has(hour)).map((hour) => score([hour]).level));
      return hourly.size > 1 ? none("noTimingData") : similar;
    }
  }

  let { start: from, end: to } = best;
  if (!best.part) {
    const joins = (hour: number) => {
      if (!fits(range(hour, hour + 1).concat(range(from, to)))) return false;
      const near = score([hour]);
      return near.level <= best.level && near.value <= best.value + minDifference;
    };
    while (joins(from - 1)) from--;
    while (joins(to)) to++;
  }
  const window = range(from, to);

  let reference = { level: worst.level, value: worst.value };
  if (!flexible) {
    const hours = touchedHours(start, activity);
    // A time that has passed may have no NOAA value: then there is nothing to compare it with.
    if (!byHeatOnly && !hours.every((hour) => modeled.has(hour))) return none("noTimingData");
    reference = { level: chosen!.strictness, value: score(hours).value };
  }
  // If heat levels set the options apart, heat is the reason, whatever the pollutant does.
  const heatDecided = byHeatOnly || worst.level > best.level || reference.level > best.level;
  const because: Because = morning ? "ozone" : heatDecided ? "heat" : pollutant!;

  let relation: Relation = "flexible";
  if (!flexible) {
    const inside = start >= from && start + length <= to;
    const asGood = !morning && reference.level <= best.level && reference.value - best.value < minDifference;
    relation = inside || asGood ? "matches" : start > from ? "earlier" : "later";
  }

  const hours = flexible ? window : null;
  if (morning) return { betterTime: { type: "morning", because, relation }, hours };
  if (best.part) return { betterTime: { type: "part", part: best.part, because, relation }, hours };
  return { betterTime: { type: "hours", startsAt: houstonToUtc(day, from), endsAt: houstonToUtc(day, to), because, relation }, hours };
}
