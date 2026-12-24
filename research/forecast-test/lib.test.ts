import { describe, expect, it } from "vitest";
import { expectedHours, hourlyUrl, pickReadings, summarize, type Reading } from "./lib";

const monitors = [{ id: "482010024", name: "Aldine", area: "north" }];
const line = (id: string, parameter: string, value: string) => `07/15/26|18:00|${id}|Site|-6|${parameter}|PPB|${value}|Agency`;

describe("reading AirNow's hourly files", () => {
  it("builds the address for an hour in GMT", () => {
    expect(hourlyUrl("2026-03-01T06:00:00.000Z")).toBe("https://files.airnowtech.org/airnow/2026/20260301/HourlyData_2026030106.dat");
  });

  it("keeps only chosen monitors' ozone, in UTC, and marks impossible values without filling them in", () => {
    const text = [line("482010024", "OZONE", "41"), line("482010024", "NO2", "9"), line("999", "OZONE", "80")].join("\r\n");
    expect(pickReadings(text, monitors)).toEqual([{ at: "2026-07-15T18:00:00.000Z", monitor: "482010024", ppb: 41, flag: "" }]);
    expect(pickReadings(line("482010024", "OZONE", "-5"), monitors)[0]).toMatchObject({ ppb: null, flag: "impossible" });
    expect(pickReadings(line("482010024", "OZONE", ""), monitors)[0]).toMatchObject({ ppb: null, flag: "missing" });
  });

  it("expects every hour of the Houston days asked for", () => {
    const hours = expectedHours("2026-03-01", "2026-11-30");
    expect(hours[0]).toBe("2026-03-01T06:00:00.000Z");
    expect(hours.at(-1)).toBe("2026-12-01T05:00:00.000Z");
    // 275 days, one hour short for spring forward and one extra for falling back
    expect(hours).toHaveLength(275 * 24);
  });
});

describe("the report", () => {
  const hours = expectedHours("2026-07-15", "2026-07-16");
  const readings = (value: (i: number) => number | null): Reading[] =>
    hours.map((at, i) => ({ at, monitor: "482010024", ppb: value(i), flag: value(i) === null ? "missing" : "" }));

  it("counts hours received and missing", () => {
    const [monitor] = summarize(readings((i) => (i < 4 ? null : 30)), monitors, hours).monitors;
    expect(monitor).toMatchObject({ expected: 48, received: 44, missing: 4 });
  });

  it("calls a Houston day Moderate or worse when an 8-hour average reaches 55 ppb", () => {
    expect(summarize(readings((i) => (i >= 10 && i < 18 ? 55 : 30)), monitors, hours).moderateDays).toEqual(["2026-07-15"]);
    expect(summarize(readings((i) => (i >= 10 && i < 17 ? 55 : 30)), monitors, hours).moderateDays).toEqual([]);
  });

  it("needs at least 6 of the 8 hours", () => {
    expect(summarize(readings((i) => (i >= 10 && i < 15 ? 90 : null)), monitors, hours).moderateDays).toEqual([]);
    expect(summarize(readings((i) => (i >= 10 && i < 16 ? 90 : null)), monitors, hours).moderateDays).toEqual(["2026-07-15"]);
  });
});
