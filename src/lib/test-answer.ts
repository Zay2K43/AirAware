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
    advice: [{ messageKey: "air.usg.long", ruleId: "air-usg-long", ruleVersion: "0.1-draft", source: "EPA-456/F-14-003" }],
    betterTime: { type: "hours", startsAt: houstonToUtc(day, 6), endsAt: houstonToUtc(day, 11), because: "ozone", relation: "earlier" },
    notes: [],
    why: { forecastIssued: day, readingAt: null, modelFrom: null, heatAt: null },
  };
}
