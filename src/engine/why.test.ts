import { describe, expect, it } from "vitest";
import type { SampleName } from "../../shared/samples";
import { settings } from "../../shared/settings";
import { rules } from "../lib/rules";
import { houstonToUtc } from "../lib/time";
import { getAnswer } from "./answer";
import { data } from "./test-data";

const day = "2027-04-12";
const now = houstonToUtc(day, 6, 45);
function answer(name: SampleName) {
  const file = data({}, name, day);
  const result = getAnswer(file, { areaId: "central", activityId: "sports", startHour: 16 }, now, rules, settings);
  if (result.kind !== "answer") throw new Error(result.kind);
  return { result, file };
}
const all = [...rules.air, ...rules.heat.rules];

describe("what an answer says about itself", () => {
  it.each(["good-day", "orange-ozone-day", "purple-day", "hot-day", "smoke-day"] as const)(
    "names the rule, version and source of every message: %s",
    (name) => {
      for (const advice of answer(name).result.advice) {
        const rule = all.find((r) => r.id === advice.ruleId)!;
        expect([advice.ruleVersion, advice.source, advice.messageKey]).toEqual([rule.version, rule.source, rule.message]);
      }
    },
  );

  it("gives the times of the data it used", () => {
    const { result, file } = answer("orange-ozone-day");
    expect(result.why).toEqual({
      forecastIssued: file.sources.airnowForecast.issuedDate,
      readingAt: file.region.readings[0]!.observedAt,
      modelFrom: file.sources.noaaOzone.issuedAt,
      heatAt: file.sources.nwsHeat.issuedAt,
    });
  });

  it("leaves out what was missing or too old", () => {
    expect(answer("missing-heat").result.why.heatAt).toBeNull();
    expect(answer("missing-noaa").result.why.modelFrom).toBeNull();
    expect(answer("old-reading").result.why.readingAt).toBeNull();
  });
});
