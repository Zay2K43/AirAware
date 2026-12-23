// The gallery's answers, worked out by the engine from the made-up sample days at 6:45 am.
import { getAnswer } from "../../engine/answer";
import type { Answer, Result } from "../../../shared/answer";
import type { Choices } from "../../../shared/choices";
import { parseAirData } from "../../../shared/data-format";
import { buildSample, type SampleName } from "../../../shared/samples";
import { settings } from "../../../shared/settings";
import { rules } from "@/lib/rules";
import { houstonToUtc } from "@/lib/time";
import { testAnswer } from "@/lib/test-answer";

const day = "2027-04-12";
export const previewNow = houstonToUtc(day, 6, 45);
const plan: Choices = { areaId: "central", activityId: "sports", startHour: 16 };

function run(name: SampleName, now = previewNow, choices = plan): Result {
  const parsed = parseAirData(buildSample(name, day, previewNow));
  if (!parsed.ok) throw new Error(parsed.detail);
  return getAnswer(parsed.data, choices, now, rules, settings);
}

export const previews = [run("good-day"), run("orange-ozone-day"), run("purple-day")];

/** Every screen for missing, old and finished data. */
export const states: { id: string; title: string; result: Result }[] = [
  { id: "notEnoughData", title: "Not enough data", result: run("missing-airnow") },
  { id: "dayOver", title: "Day over", result: run("orange-ozone-day", houstonToUtc(day, 20)) },
  { id: "noTimingData", title: "No timing data", result: run("missing-noaa") },
  { id: "noHeatData", title: "No heat data", result: run("missing-heat") },
  { id: "noReading", title: "No recent reading", result: run("old-reading") },
  { id: "similar", title: "Similar all day", result: run("flat-day") },
  { id: "goodAllDay", title: "Good all day", result: run("good-day") },
  { id: "indoors", title: "Indoors", result: run("purple-day") },
];

const orange = testAnswer(day);
const window = (start: number, end: number): Answer => ({
  ...orange,
  betterTime: { type: "hours", startsAt: houstonToUtc(day, start), endsAt: houstonToUtc(day, end), because: "ozone", relation: "earlier" },
});

/** One made-up answer for each form the panel can take, including forms today's settings never produce. */
export const panelPreviews: Answer[] = [
  window(7, 11),
  window(17, 20),
  window(9, 11),
  ...(["morning", "midday", "afternoon"] as const).map(
    (part): Answer => ({ ...orange, betterTime: { type: "part", part, because: "pm25", relation: "earlier" } }),
  ),
  { ...orange, betterTime: { type: "morning", because: "heat", relation: "earlier" } },
];
