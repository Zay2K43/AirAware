import { describe, expect, it } from "vitest";
import { addDays, clockTime, houstonDate, houstonHour, houstonToUtc } from "./time";

describe("Houston time", () => {
  it("is correct just before and after clocks change on March 14, 2027", () => {
    expect(clockTime("2027-03-14T07:59:00Z", "en")).toBe("1:59 am");
    expect(clockTime("2027-03-14T08:00:00Z", "en")).toBe("3 am");
    expect(houstonToUtc("2027-03-13", 6)).toBe("2027-03-13T12:00:00.000Z");
    expect(houstonToUtc("2027-03-14", 6)).toBe("2027-03-14T11:00:00.000Z");
  });

  it("is correct just before and after clocks change on November 7, 2027", () => {
    expect(houstonHour("2027-11-07T06:59:00Z")).toBe(1);
    expect(houstonHour("2027-11-07T07:00:00Z")).toBe(1);
    expect(houstonToUtc("2027-11-06", 16)).toBe("2027-11-06T21:00:00.000Z");
    expect(houstonToUtc("2027-11-07", 16)).toBe("2027-11-07T22:00:00.000Z");
  });

  it("gives the Houston date, not the UTC one", () => {
    expect(houstonDate("2026-12-24T03:00:00Z")).toBe("2026-12-23");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("writes times in both languages", () => {
    expect(clockTime("2026-12-23T22:00:00Z", "en")).toBe("4 pm");
    expect(clockTime("2026-12-23T18:30:00Z", "en")).toBe("12:30 pm");
    expect(clockTime("2026-12-23T22:00:00Z", "es")).toBe("4 p. m.");
  });
});
