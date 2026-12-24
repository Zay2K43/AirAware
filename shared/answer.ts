// The screen only ever displays this object. The rules engine creates it.
import type { MessageKey } from "../src/lib/messages";
import type { Category, Pollutant } from "./data-format";

export type Because = "ozone" | "pm25" | "heat";
/** How the better time compares with the chosen time. */
export type Relation = "earlier" | "later" | "matches" | "flexible";

export type BetterTime =
  | { type: "hours"; startsAt: string; endsAt: string; because: Because; relation: Relation }
  | { type: "part"; part: "morning" | "midday" | "afternoon"; because: Because; relation: Relation }
  | { type: "morning"; because: Because; relation: Relation }
  | { type: "similar" }
  | { type: "none"; reason: "goodAllDay" | "indoors" | "noTimingData" | "noHeatData" };

export type Action = "asPlanned" | "watch" | "heatBreaks" | "ease" | "indoors";

export type Advice = { messageKey: MessageKey; ruleId: string; ruleVersion: string; source: string };

/** The times of the data behind an answer. Null means it was missing or too old to use. */
export type Why = { forecastIssued: string; readingAt: string | null; modelFrom: string | null; heatAt: string | null };

export type Answer = {
  kind: "answer";
  /** Houston date. */
  day: string;
  air: { category: Category; aqi: number | null; pollutant: Pollutant; from: "forecast" | "reading" };
  mainProblem: "none" | "air" | "heat";
  action: Action;
  advice: [Advice] | [Advice, Advice];
  betterTime: BetterTime;
  notes: MessageKey[];
  why: Why;
};

export type Result = Answer | { kind: "notEnoughData" } | { kind: "dayOver" };
