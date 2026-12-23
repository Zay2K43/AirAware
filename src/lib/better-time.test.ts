import { describe, expect, it } from "vitest";
import type { Answer, BetterTime } from "../../shared/answer";
import { betterTimeText } from "./better-time";
import { placeholderAnswer } from "./placeholder-answer";
import { houstonToUtc } from "./time";

const day = "2027-04-12";
const at = (hour: number, minute = 0) => houstonToUtc(day, hour, minute);
const base = placeholderAnswer(day);
const hours = (start: number, end: number): BetterTime => ({ type: "hours", startsAt: at(start), endsAt: at(end), because: "ozone", relation: "earlier" });
const text = (betterTime: BetterTime, now = at(6, 45), lang: "en" | "es" = "en", over: Partial<Answer> = {}) =>
  betterTimeText(lang, { ...base, betterTime, ...over }, now)?.text ?? null;

describe("betterTimeText", () => {
  it("says Before when the window starts at the first hour still left", () => {
    expect(text(hours(7, 11))).toBe("Before 11 am");
    expect(text(hours(6, 11), at(5))).toBe("Before 11 am");
    expect(text(hours(15, 17), at(14, 30))).toBe("Before 5 pm");
  });

  it("says After when the window ends at the last allowed hour", () => {
    expect(text(hours(17, 20))).toBe("After 5 pm");
  });

  it("gives both ends for any other window", () => {
    expect(text(hours(9, 11))).toBe("9 am to 11 am");
  });

  it("names each part of the day, and the morning", () => {
    const part = (name: "morning" | "midday" | "afternoon"): BetterTime => ({ type: "part", part: name, because: "ozone", relation: "later" });
    expect(text(part("morning"))).toBe("Morning, 6 to 11 am");
    expect(text(part("midday"))).toBe("Midday, 11 am to 3 pm");
    expect(text(part("afternoon"))).toBe("Afternoon, 3 to 8 pm");
    expect(text({ type: "morning", because: "ozone", relation: "earlier" })).toBe("Morning");
  });

  it("gets Spanish right for one o'clock", () => {
    expect(text(hours(7, 11), at(6, 45), "es")).toBe("Antes de las 11 a. m.");
    expect(text(hours(7, 13), at(6, 45), "es")).toBe("Antes de la 1 p. m.");
    expect(text(hours(13, 20), at(6, 45), "es")).toBe("Después de la 1 p. m.");
  });

  it("gives the reason for each cause", () => {
    const reason = (because: "ozone" | "pm25" | "heat") => betterTimeText("en", { ...base, betterTime: { type: "morning", because, relation: "earlier" } }, at(6))!.reason;
    expect(reason("ozone")).toBe("Ozone is forecast to be lower then.");
    expect(reason("pm25")).toBe("Fine particles are forecast to be lower then.");
    expect(reason("heat")).toBe("Heat is forecast to be lower then.");
  });

  it("shows nothing for similar or none, and never for indoors", () => {
    expect(text({ type: "similar" })).toBeNull();
    expect(text({ type: "none", reason: "noTimingData" })).toBeNull();
    expect(text(hours(7, 11), at(6, 45), "en", { action: "indoors" })).toBeNull();
  });
});
