import { describe, expect, it } from "vitest";
import { houstonLines, looksLikeWebPage, median, runAtMorning, timeWindows, findGaps } from "./lib";

describe("looksLikeWebPage", () => {
  it("catches an error page served in place of data", () => {
    expect(looksLikeWebPage("  <!DOCTYPE html><html>")).toBe(true);
    expect(looksLikeWebPage('{"a":1}')).toBe(false);
    expect(looksLikeWebPage("12/23/26|12/23/26|")).toBe(false);
  });
});

describe("houstonLines", () => {
  it("keeps only the Houston area in Texas", () => {
    const file = [
      "12/23/26|12/23/26||CST|0|F|Y|Houston-Galveston-Brazoria|TX|29|-95|OZONE||Good",
      "12/23/26|12/23/26||CST|0|F|Y|Houston County|AL|31|-85|OZONE||Good",
      "12/23/26|12/23/26||CST|0|F|Y|Dallas-Fort Worth|TX|32|-96|OZONE||Good",
    ].join("\n");
    expect(houstonLines(file)).toHaveLength(1);
    expect(houstonLines(file)[0]).toContain("Houston-Galveston-Brazoria");
  });
});

describe("timeWindows", () => {
  it("splits a long range into windows that never skip an hour", () => {
    const hour = 3_600_000;
    const windows = timeWindows(0, 40 * hour, 18);
    expect(windows).toEqual([
      [0, 18 * hour],
      [18 * hour + 1, 36 * hour],
      [36 * hour + 1, 40 * hour],
    ]);
  });
});

describe("median and gaps", () => {
  it("finds the middle value", () => {
    expect(median([5, 1, 9])).toBe(5);
    expect(median([1, 3])).toBe(2);
    expect(median([])).toBeNull();
  });

  it("reports only stretches longer than the limit", () => {
    const times = ["2026-12-23T00:17:00Z", "2026-12-23T01:20:00Z", "2026-12-23T05:17:00Z"];
    expect(findGaps(times, 90)).toEqual([{ from: times[1], to: times[2], minutes: 237 }]);
  });
});

describe("runAtMorning", () => {
  it("picks the newest run fetched at or before 6:45 am Houston time", () => {
    const rows = [
      { fetchedAt: "2026-12-23T11:17:00Z", issuedAt: "2026-12-22T12:00:00Z" },
      { fetchedAt: "2026-12-23T12:17:00Z", issuedAt: "2026-12-23T06:00:00Z" },
      // 6:45 am Central is 12:45 UTC in winter, so this one is too late.
      { fetchedAt: "2026-12-23T13:17:00Z", issuedAt: "2026-12-23T12:00:00Z" },
    ];
    expect(runAtMorning(rows)).toEqual({ "2026-12-23": "2026-12-23T06:00:00Z" });
  });
});
