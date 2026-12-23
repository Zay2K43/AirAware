// Made-up answers for the gallery. Step 4.7 builds these with the engine instead.
import type { Answer, Result } from "../../../shared/answer";
import { placeholderAnswer } from "@/lib/placeholder-answer";
import { houstonToUtc } from "@/lib/time";

const orange = placeholderAnswer("2027-04-12");

const good: Answer = {
  ...orange,
  air: { category: "good", aqi: 42, pollutant: "ozone", from: "forecast" },
  mainProblem: "none",
  action: "asPlanned",
  advice: [{ messageKey: "air.good.long", ruleId: "air-good-long", ruleVersion: "0.1-draft" }],
  betterTime: { type: "none", reason: "goodAllDay" },
};

const indoors: Answer = {
  ...orange,
  air: { category: "veryUnhealthy", aqi: 215, pollutant: "ozone", from: "reading" },
  action: "indoors",
  advice: [{ messageKey: "air.veryUnhealthy.long", ruleId: "air-veryUnhealthy-long", ruleVersion: "0.1-draft" }],
  betterTime: { type: "none", reason: "indoors" },
};

export const previews = [good, orange, indoors];

export const previewNow = houstonToUtc("2027-04-12", 6, 45);

const window = (start: number, end: number): Answer => ({
  ...orange,
  betterTime: { type: "hours", startsAt: houstonToUtc("2027-04-12", start), endsAt: houstonToUtc("2027-04-12", end), because: "ozone", relation: "earlier" },
});

const similar: Answer = { ...orange, betterTime: { type: "similar" } };

/** Every screen for missing, old and finished data. */
export const states: { id: string; title: string; result: Result }[] = [
  { id: "notEnoughData", title: "Not enough data", result: { kind: "notEnoughData" } },
  { id: "dayOver", title: "Day over", result: { kind: "dayOver" } },
  { id: "noTimingData", title: "No timing data", result: { ...orange, betterTime: { type: "none", reason: "noTimingData" }, notes: ["note.noTimingData"] } },
  { id: "noHeatData", title: "No heat data", result: { ...orange, betterTime: { type: "none", reason: "noHeatData" }, notes: ["note.noHeatData"] } },
  { id: "noReading", title: "No recent reading", result: { ...orange, notes: ["note.noReading"] } },
  { id: "similar", title: "Similar all day", result: similar },
  { id: "goodAllDay", title: "Good all day", result: good },
  { id: "indoors", title: "Indoors", result: indoors },
];

/** One answer for each form the panel can take. */
export const panelPreviews: Answer[] = [
  window(7, 11),
  window(17, 20),
  window(9, 11),
  ...(["morning", "midday", "afternoon"] as const).map(
    (part): Answer => ({ ...orange, betterTime: { type: "part", part, because: "pm25", relation: "earlier" } }),
  ),
  { ...orange, betterTime: { type: "morning", because: "heat", relation: "earlier" } },
];
