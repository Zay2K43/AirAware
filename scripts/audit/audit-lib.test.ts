import { describe, expect, it } from "vitest";
import { buildSample } from "../../shared/samples";
import { rules } from "../../src/lib/rules";
import { auditDay, readStored, weekSummary } from "./audit-lib";

const day = "2027-04-12";
const data = () => buildSample("orange-ozone-day", day) as { region: { forecasts: { aqi: number }[] } };
// AirNow's own lines for the same made-up day: issued, valid, time, zone, offset, F/O, primary, area, state, lat, lon, pollutant, AQI, category, action day, discussion, agency.
const line = (type: "F" | "O", valid: string, time: string, category: string, aqi: number) =>
  `04/12/27|${valid}|${time}|CDT|0|${type}|Y|Houston-Galveston-Brazoria|TX|29.7|-95.3|OZONE|${aqi}|${category}|No||Agency`;
const raw = [
  line("F", "04/12/27", "", "Unhealthy for Sensitive Groups", 112),
  line("F", "04/13/27", "", "Unhealthy for Sensitive Groups", 112),
  line("O", "04/12/27", "06:00", "Good", 30),
].join("\r\n");
const file = (changes: Partial<{ data: unknown; raw: string | null }> = {}) => ({ name: "airaware-2027-04-12T1145Z", data: data(), raw, ...changes });

describe("the daily audit", () => {
  it("passes a day with nothing wrong, and counts what it checked", () => {
    const result = auditDay(day, [file()], rules);
    expect(result).toMatchObject({ status: "ok", files: 1, tooLenient: [], differences: [], notCompared: [] });
    expect(result.answers).toBeGreaterThan(100);
  });

  it("catches a rule that is deliberately too lenient, naming file, area, activity and rule", () => {
    const lenient = structuredClone(rules);
    lenient.air.find((r) => r.id === "air-usg-long")!.action = "asPlanned";
    const result = auditDay(day, [file()], lenient);
    expect(result.status).toBe("failed");
    expect(result.tooLenient.join("\n")).toMatch(/airaware-2027-04-12T1145Z.*central.*sports.*air-usg-long/);
  });

  it("catches a published number that differs from AirNow's", () => {
    const changed = data();
    changed.region.forecasts[0]!.aqi = 92;
    const result = auditDay(day, [file({ data: changed })], rules);
    expect(result.status).toBe("failed");
    expect(result.differences.join("\n")).toContain("AQI 92");
  });

  it("judges the advice by AirNow's own file, not by what was published", () => {
    const worse = raw.replaceAll("Unhealthy for Sensitive Groups|No", "Very Unhealthy|No");
    const result = auditDay(day, [file({ raw: worse })], rules);
    expect(result.tooLenient.length).toBeGreaterThan(0);
    expect(result.differences.length).toBeGreaterThan(0);
  });

  it("checks tomorrow's answers too, against AirNow's forecast for tomorrow", () => {
    const worse = raw.replace("04/13/27||CDT|0|F|Y|Houston-Galveston-Brazoria|TX|29.7|-95.3|OZONE|112|Unhealthy for Sensitive Groups", "04/13/27||CDT|0|F|Y|Houston-Galveston-Brazoria|TX|29.7|-95.3|OZONE|215|Very Unhealthy");
    const found = auditDay(day, [file({ raw: worse })], rules).tooLenient;
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((line) => line.includes("tomorrow"))).toBe(true);
  });

  it("reports a day with no files as missing, not as passed", () => {
    expect(auditDay(day, [], rules).status).toBe("missing");
  });

  const lenient = () => {
    const changed = structuredClone(rules);
    for (const rule of changed.air) rule.action = "asPlanned";
    return changed;
  };

  it("still checks the advice when AirNow's copy has no Houston lines, and fails the file", () => {
    const result = auditDay(day, [file({ raw: "a new layout nobody expected" })], lenient());
    expect(result.status).toBe("failed");
    expect(result.tooLenient.length).toBeGreaterThan(0);
    expect(result.differences.join("\n")).toContain("no Houston lines");
  });

  it("checks the advice against the published levels when there is no copy at all", () => {
    expect(auditDay(day, [file({ raw: null })], lenient()).tooLenient.length).toBeGreaterThan(0);
  });

  it("does not call a day fine when one of several files was not compared", () => {
    const second = { ...file({ raw: null }), name: "airaware-2027-04-12T1215Z" };
    expect(auditDay(day, [file(), second], rules).status).toBe("notCompared");
  });

  it("accepts a missing copy when AirNow itself could not be read", () => {
    const failed = data() as unknown as { sources: Record<string, { status: string }> };
    failed.sources.airnowForecast!.status = failed.sources.airnowReading!.status = "failed";
    const second = { name: "airaware-2027-04-12T1215Z", data: failed, raw: null };
    expect(auditDay(day, [file(), second], rules).status).toBe("ok");
  });

  it("names an unreadable file and still checks the others", () => {
    const broken = readStored("airaware-2027-04-12T1215Z", "{ broken on purpose", null);
    const result = auditDay(day, [broken, file()], rules);
    expect(result.status).toBe("failed");
    expect(result.differences.join("\n")).toContain("airaware-2027-04-12T1215Z");
    expect(result.answers).toBeGreaterThan(100);
  });

  it("reports the longest stretch of the day with no file", () => {
    // One file at 6:45 am Houston time: the longest gap is the rest of the day.
    expect(auditDay(day, [file()], rules).longestGapHours).toBe(17.3);
    expect(weekSummary([auditDay(day, [file()], rules)])).toContain("| Longest time with no file | 17.3 hours |");
  });

  it("says when a file could not be compared, and does not call that a pass", () => {
    const result = auditDay(day, [file({ raw: null })], rules);
    expect(result.status).toBe("notCompared");
    expect(result.notCompared).toEqual(["airaware-2027-04-12T1145Z"]);
  });

  it("adds up a week", () => {
    const ok = auditDay(day, [file()], rules);
    const missing = auditDay("2027-04-11", [], rules);
    expect(weekSummary([ok, missing])).toContain(`| Files checked | 1 |`);
    expect(weekSummary([ok, missing])).toContain("2027-04-11");
  });
});
