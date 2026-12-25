// The whole answer for one plan. The data, the time, the rules and the settings are all passed in.
import type { Answer, Result } from "../../shared/answer";
import type { Choices } from "../../shared/choices";
import type { AirData } from "../../shared/data-format";
import type { RuleTables } from "../../shared/rules";
import type { Settings } from "../../shared/settings";
import { houstonDate } from "../lib/time";
import { adviceFor, touchedHours } from "./advice";
import { getAirLevel } from "./air-level";
import { hoursLeft, pickBetterTime } from "./better-time";
import { heatByHour } from "./heat";

/** `day` is the Houston date being planned: today, unless the parent chose tomorrow. */
export function getAnswer(data: AirData, choices: Choices, now: string, rules: RuleTables, settings: Settings, day = houstonDate(now)): Result {
  const air = getAirLevel(data, now, settings, day);
  if (air.kind === "notEnoughData") return { kind: "notEnoughData" };

  const { areaId, startHour } = choices;
  const activity = settings.activities.find((a) => a.id === choices.activityId)!;
  const flexible = startHour === "flexible";
  let left = hoursLeft(day, now, settings.allowedHours);
  // A flexible activity has to finish inside the allowed hours.
  if (flexible) left = left.filter((hour) => hour + activity.minutes / 60 <= settings.allowedHours.last);
  if (!left.length) return { kind: "dayOver" };

  const heat = heatByHour(data, areaId, day, now, settings, rules);
  const timing = pickBetterTime({ data, areaId, day, now, start: startHour, activity, air, heat, rules, settings });

  // A fixed time is advised as chosen. A flexible one uses the suggested time, or the whole rest of the day.
  const hours = flexible
    ? (timing.hours ?? hoursLeft(day, now, settings.allowedHours))
    : touchedHours(startHour, activity);
  const { action, mainProblem, advice, heatMissing } = adviceFor(air, heat, hours, activity, rules);

  const notes: Answer["notes"] = [...air.notes];
  if (heatMissing) notes.push(hours.some((hour) => heat?.has(hour)) ? "note.someHeatMissing" : "note.noHeatData");
  if (timing.betterTime.type === "none" && timing.betterTime.reason === "noTimingData") notes.push("note.noTimingData");

  // The data times the answer rests on, for "Why this answer?".
  const age = (time: string) => (Date.parse(now) - Date.parse(time)) / 3_600_000;
  const forecastIssued = data.region.forecasts
    .filter((f) => f.validDate === day)
    .map((f) => f.issuedDate)
    .sort()
    .at(-1)!;
  const readingAt = (day === houstonDate(now) ? data.region.readings : [])
    .map((r) => r.observedAt)
    .filter((time) => age(time) <= settings.ageLimits.airnowReadingMaxHours)
    .sort()
    .at(-1);
  const modelRun = data.sources[air.pollutant === "pm25" ? "noaaPm25" : "noaaOzone"].issuedAt;
  const modelUsed = modelRun && age(modelRun) <= settings.ageLimits.noaaRunMaxHours;

  return {
    kind: "answer",
    day,
    air: { category: air.category, aqi: air.aqi, pollutant: air.pollutant, from: air.from },
    mainProblem,
    action,
    advice,
    betterTime: timing.betterTime,
    notes,
    why: {
      forecastIssued,
      readingAt: readingAt ?? null,
      modelFrom: modelUsed ? modelRun : null,
      heatAt: heat ? data.sources.nwsHeat.issuedAt : null,
    },
  };
}
