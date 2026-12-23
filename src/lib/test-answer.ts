// A made-up answer for display tests.
import type { Answer } from "../../shared/answer";
import { houstonToUtc } from "./time";

export function testAnswer(day: string): Answer {
  return {
    kind: "answer",
    day,
    air: { category: "usg", aqi: 112, pollutant: "ozone", from: "forecast" },
    mainProblem: "air",
    action: "ease",
    advice: [{ messageKey: "air.usg.long", ruleId: "air-usg-long", ruleVersion: "0.1-draft" }],
    betterTime: { type: "hours", startsAt: houstonToUtc(day, 6), endsAt: houstonToUtc(day, 11), because: "ozone", relation: "earlier" },
    notes: [],
  };
}
