import { describe, expect, it } from "vitest";
import { houstonToUtc } from "../../src/lib/time";
import marks from "./pass-marks.json" with { type: "json" };
import { forecastAt645, parseForecast, requireAgreed, score, summaryMarkdown, type Forecasts, type Measured } from "./score";

const monitors = [{ id: "m1", name: "Monitor one", area: "central" }];
const day = "2027-04-12";
const hours = Array.from({ length: 14 }, (_, i) => i + 6);
/** Low in the morning, high in the afternoon. */
const rising = (hour: number) => (hour < 11 ? 30 : hour < 15 ? 55 : 80);
const falling = (hour: number) => 110 - rising(hour);
const forecast = (shape: (h: number) => number, days = [day]): Forecasts =>
  new Map(days.map((d) => [d, new Map([["central", new Map(hours.map((h) => [h, shape(h)]))]])]));
const measured = (shape: (h: number) => number, days = [day], missing: number[] = []): Measured =>
  new Map([["m1", new Map(days.map((d) => [d, new Map(hours.filter((h) => !missing.includes(h)).map((h) => [h, shape(h)]))]))]]);
const run = (f: Forecasts, m: Measured, days = [day]) => score({ forecasts: f, measured: m, days, monitors, placeOf: (x) => x.id === "m1" ? "central" : x.area });

describe("scoring the timing options", () => {
  it("passes a forecast that matches what was measured", () => {
    const result = run(forecast(rising), measured(rising)).results.find((r) => r.mode === "parts" && r.minutes === 120)!;
    expect(result).toMatchObject({ days: 1, suggested: 1, peakWithin: [1, 1, 1], better: 1, gain: 0, passes: [true, true, false] });
  });

  it("fails a forecast that has the day backwards", () => {
    const result = run(forecast(falling), measured(rising)).results.find((r) => r.mode === "parts" && r.minutes === 120)!;
    expect(result.passes).toEqual([false, false, false]);
    expect(result.gain).toBeLessThan(0);
  });

  it("beats the morning rule when the morning is not the cleanest", () => {
    const result = run(forecast(falling), measured(falling)).results.find((r) => r.mode === "hours" && r.minutes === 60)!;
    expect(result.gain).toBeGreaterThan(0);
  });

  it("skips a day with too many measured hours missing, and says so", () => {
    const result = run(forecast(rising), measured(rising, [day], [6, 7, 8]));
    expect(result.skipped).toBe(1);
    expect(result.results[0]).toMatchObject({ days: 0, passes: [false, false, false] });
  });

  it("gives the same numbers twice, and says when there are too few days to judge", () => {
    const text = () => summaryMarkdown(run(forecast(rising), measured(rising)), "Test");
    expect(text()).toBe(text());
    expect(text()).toContain("Too few days to judge");
    for (const mark of marks.marks) expect(text()).toContain(mark.measure);
  });
});

describe("the order of work", () => {
  it("refuses to score until the pass marks are agreed", () => {
    expect(() => requireAgreed("proposed")).toThrow("agree");
    expect(() => requireAgreed("agreed")).not.toThrow();
  });
});

describe("reading forecasts", () => {
  it("reads the archive file by Houston day, place and hour, leaving blanks out", () => {
    const csv = `day,run,at,place,ppb\n${day},x,2027-04-12T11:00Z,central,30\n${day},x,2027-04-12T12:00Z,central,\n`;
    expect([...parseForecast(csv).get(day)!.get("central")!]).toEqual([[6, 30]]);
  });

  it("takes the newest file published by 6:45 am, never a later one", () => {
    const file = (at: string, ppb: number) => ({ generatedAt: at, areas: { central: [{ at: houstonToUtc(day, 10), modelOzonePpb: ppb }] } });
    const files = [file(houstonToUtc(day, 5), 40), file(houstonToUtc(day, 6, 30), 41), file(houstonToUtc(day, 7), 99)];
    expect(forecastAt645(files, day)!.get("central")!.get(10)).toBe(41);
    expect(forecastAt645([file(houstonToUtc(day, 7), 99)], day)).toBeNull();
  });
});
