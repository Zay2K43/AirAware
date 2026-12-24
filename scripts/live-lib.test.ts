import { describe, expect, it } from "vitest";
import { parseAirData, type AirData } from "../shared/data-format";
import { buildSample, type SampleName } from "../shared/samples";
import { settings } from "../shared/settings";
import { getAnswer } from "../src/engine/answer";
import { rules } from "../src/lib/rules";
import { houstonToUtc } from "../src/lib/time";
import { checkLive, summarizeChecks, type Engine } from "./live-lib";

const day = "2027-04-12";
const now = houstonToUtc(day, 6, 45);
const engine: Engine = (data, choices) => getAnswer(data, choices, now, rules, settings);
function sample(name: SampleName): AirData {
  const parsed = parseAirData(buildSample(name, day, now));
  if (!parsed.ok) throw new Error(parsed.detail);
  return parsed.data;
}

describe("the hourly check of the live site", () => {
  it("passes fresh data", () => {
    expect(checkLive(sample("good-day"), now, engine)).toMatchObject({ pass: true, reason: "" });
  });

  it.each(["old-airnow", "all-old", "old-reading", "missing-heat", "missing-noaa", "paused"] as const)(
    "passes old or missing data that is correctly withheld: %s",
    (name) => {
      expect(checkLive(sample(name), now, engine).pass).toBe(true);
    },
  );

  it("fails old data that is still shown", () => {
    // An engine that ignores age: it answers from the fresh sample whatever it is given.
    const careless: Engine = (_, choices) => engine(sample("good-day"), choices);
    const result = checkLive(sample("all-old"), now, careless);
    expect(result.pass).toBe(false);
    expect(result.reason).toContain("airnowForecast");
    expect(result.reason).toContain("nwsHeat");
  });

  it("fails an unreachable site or an unreadable file", () => {
    expect(checkLive(null, now, engine)).toMatchObject({ pass: false, reason: "the live page or data file could not be loaded" });
  });

  it("reports each source's age in hours", () => {
    expect(checkLive(sample("good-day"), now, engine).ages.nwsHeat).toBe("1.0");
  });
});

describe("the weekly summary", () => {
  const row = (hour: number, pass: boolean) => `${new Date(Date.parse(now) - hour * 3_600_000).toISOString()},${pass ? "pass" : "fail"},,,,,,`;

  it("gives the share that passed against the target, and separately the hours not checked", () => {
    const csv = ["time,result", ...Array.from({ length: 160 }, (_, i) => row(i, i !== 3)), row(400, false)].join("\n");
    const text = summarizeChecks(csv, now);
    expect(text).toContain("99.4% of 160 checks passed (target 99%)");
    expect(text).toContain("8 of 168 hours had no check");
  });

  it("says so when there were none", () => {
    expect(summarizeChecks("time,result\n", now)).toContain("No checks ran");
  });
});
