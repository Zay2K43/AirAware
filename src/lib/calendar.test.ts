import { describe, expect, it } from "vitest";
import { reminderFile, weekdays } from "./calendar";

const link = "https://zay2k43.github.io/AirAware/es/";
const at = "2027-03-10T18:00:00.000Z"; // a Wednesday, four days before the clocks change
const file = (days: string[], time = "06:45") => reminderFile({ days: days as never, time, link, now: at });
const line = (text: string, start: string) => text.split("\r\n").find((l) => l.startsWith(start));

describe("the reminder file", () => {
  it("repeats weekly on the chosen days, at the chosen Houston time", () => {
    const text = file(["MO", "FR"], "07:30");
    expect(line(text, "RRULE:FREQ=WEEKLY")).toBe("RRULE:FREQ=WEEKLY;BYDAY=MO,FR");
    // The first chosen day from Wednesday the 10th is Friday the 12th.
    expect(line(text, "DTSTART;")).toBe("DTSTART;TZID=America/Chicago:20270312T073000");
    expect(line(text, "DURATION")).toBe("DURATION:PT5M");
    expect(text).toContain("BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:Check AirAware\r\nTRIGGER:PT0S\r\nEND:VALARM");
  });

  it("stays at the same local time across the clock change of March 14, 2027", () => {
    const text = file(["MO"]);
    // A local time with a named zone, never a UTC time, plus the rules for that zone.
    expect(line(text, "DTSTART;")).toBe("DTSTART;TZID=America/Chicago:20270315T064500");
    expect(text).toContain("BEGIN:VTIMEZONE\r\nTZID:America/Chicago");
    expect(text).toContain("RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU");
    expect(text).toContain("RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU");
  });

  it("starts at the same wall time before the change, with both offsets the right way round", () => {
    const text = reminderFile({ days: ["MO"], time: "06:45", link, now: "2027-03-01T12:00:00.000Z" });
    expect(line(text, "DTSTART;")).toBe("DTSTART;TZID=America/Chicago:20270301T064500");
    expect(text).toContain("BEGIN:DAYLIGHT\r\nDTSTART:20070311T020000\r\nRRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU\r\nTZOFFSETFROM:-0600\r\nTZOFFSETTO:-0500");
    expect(text).toContain("BEGIN:STANDARD\r\nDTSTART:20071104T020000\r\nRRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU\r\nTZOFFSETFROM:-0500\r\nTZOFFSETTO:-0600");
  });

  it("holds only the title and the app's address: nothing about health or the plan", () => {
    const text = file(["TU"]);
    expect(line(text, "SUMMARY")).toBe("SUMMARY:Check AirAware");
    expect(line(text, "DESCRIPTION:http")).toBe(`DESCRIPTION:${link}`);
    expect(text).not.toMatch(/asthma|asma|symptom|air quality|central|sports|recess|park/i);
  });

  it("is a valid calendar with short lines", () => {
    const text = file([...weekdays]);
    expect(text.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(text.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(text.split("\r\n").every((l) => l.length <= 75)).toBe(true);
  });
});
