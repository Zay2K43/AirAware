import { describe, expect, it } from "vitest";
import type { AirData, Category, Forecast, Pollutant, Reading } from "../../shared/data-format";
import { settings } from "../../shared/settings";
import { houstonToUtc } from "../lib/time";
import { getAirLevel } from "./air-level";
import { data } from "./test-data";

const today = "2027-04-12";
const now = houstonToUtc(today, 9);
const minutesAgo = (m: number) => new Date(Date.parse(now) - m * 60_000).toISOString();

const forecast = (category: Category, over: Partial<Record<keyof Forecast, unknown>> = {}) =>
  ({ validDate: today, issuedDate: today, pollutant: "ozone", category, aqi: 40, isPrimary: true, ...over }) as Forecast;
const reading = (category: Category, age = 30, pollutant: Pollutant = "ozone", aqi: number | null = 40) =>
  ({ observedAt: minutesAgo(age), pollutant, category, aqi }) as Reading;
const level = (forecasts: Forecast[], readings: Reading[] = [], at = now) =>
  getAirLevel(data({ region: { name: "x", forecasts, readings } } as Partial<AirData>), at, settings);

describe("getAirLevel", () => {
  it("uses the worse of the forecast and the reading", () => {
    expect(level([forecast("good")], [reading("usg")])).toMatchObject({ category: "usg", from: "reading" });
    expect(level([forecast("unhealthy")], [reading("good")])).toMatchObject({ category: "unhealthy", from: "forecast" });
  });

  it("never uses another day's forecast as today's", () => {
    expect(level([forecast("good", { validDate: "2027-04-13" })])).toEqual({ kind: "notEnoughData" });
    expect(level([forecast("good", { validDate: "2027-04-11" })])).toEqual({ kind: "notEnoughData" });
  });

  it("needs a forecast: a fresh reading alone is not enough", () => {
    expect(level([], [reading("good")])).toEqual({ kind: "notEnoughData" });
  });

  it("accepts a forecast issued today or yesterday, not before", () => {
    expect(level([forecast("good", { issuedDate: "2027-04-12" })])).toMatchObject({ kind: "level" });
    expect(level([forecast("good", { issuedDate: "2027-04-11" })])).toMatchObject({ kind: "level" });
    expect(level([forecast("good", { issuedDate: "2027-04-10" })])).toEqual({ kind: "notEnoughData" });
  });

  it.each([
    [179, "usg", []],
    [180, "usg", []],
    [181, "good", ["note.noReading"]],
  ])("a reading %i minutes old", (age, category, notes) => {
    expect(level([forecast("good")], [reading("usg", age)])).toMatchObject({ category, notes });
  });

  it("notes a missing reading", () => {
    expect(level([forecast("good")])).toMatchObject({ notes: ["note.noReading"] });
  });

  it("breaks a tie by AirNow's primary, then the higher number, then ozone", () => {
    const pm = (over = {}) => forecast("moderate", { pollutant: "pm25", isPrimary: false, ...over });
    const ozone = (over = {}) => forecast("moderate", { isPrimary: false, ...over });
    expect(level([ozone(), pm({ isPrimary: true })])).toMatchObject({ pollutant: "pm25" });
    expect(level([ozone({ aqi: 60 }), pm({ aqi: 90 })])).toMatchObject({ pollutant: "pm25", aqi: 90 });
    expect(level([pm(), ozone()])).toMatchObject({ pollutant: "ozone" });
  });

  it("accepts a category with no number", () => {
    expect(level([forecast("usg", { aqi: null })])).toMatchObject({ category: "usg", aqi: null });
  });

  it("changes day at midnight in Houston", () => {
    const only = [forecast("good", { validDate: "2027-04-12", issuedDate: "2027-04-12" })];
    expect(level(only, [], houstonToUtc("2027-04-12", 23, 59))).toMatchObject({ kind: "level" });
    expect(level(only, [], houstonToUtc("2027-04-13", 0, 1))).toEqual({ kind: "notEnoughData" });
  });
});
