import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseAirNow } from "./airnow";

const file = readFileSync("collector/fixtures/reportingarea.dat", "utf8");
const now = "2026-12-23T21:00:00.000Z"; // 3 pm in Houston on the day the file was saved
const houston = "Houston-Galveston-Brazoria";
const line = (fields: Partial<Record<"issued" | "valid" | "time" | "zone" | "type" | "pollutant" | "aqi" | "category", string>>) => {
  const f = { issued: "12/23/26", valid: "12/23/26", time: "", zone: "CST", type: "F", pollutant: "OZONE", aqi: "", category: "Good", ...fields };
  return `${f.issued}|${f.valid}|${f.time}|${f.zone}|0|${f.type}|Y|${houston}|TX|29.7510|-95.3510|${f.pollutant}|${f.aqi}|${f.category}|No|secret discussion|Texas Commission on Environmental Quality`;
};
const reading = (fields: Parameters<typeof line>[0]) => line({ type: "O", time: "14:00", aqi: "35", ...fields });

describe("AirNow forecasts", () => {
  const part = parseAirNow(file, now);

  it("keeps Houston's forecast for today and tomorrow, exactly as given", () => {
    expect(part.forecasts).toHaveLength(6);
    expect(part.forecasts![0]).toEqual({
      validDate: "2026-12-23",
      issuedDate: "2026-12-23",
      pollutant: "ozone",
      category: "good",
      aqi: null,
      isPrimary: true,
    });
    expect([...new Set(part.forecasts!.map((f) => f.validDate))]).toEqual(["2026-12-23", "2026-12-24"]);
    expect(part.forecasts!.map((f) => f.pollutant)).toEqual(["ozone", "pm25", "pm10", "ozone", "pm25", "pm10"]);
  });

  it("decides today by the valid date and the Houston clock", () => {
    // 11 pm on the 23rd in Houston is already the 24th in UTC.
    const late = parseAirNow(file, "2026-12-24T05:00:00.000Z");
    expect(late.forecasts![0]!.validDate).toBe("2026-12-23");
  });

  it("saves the issue date, no issue time, the credit, and no discussion", () => {
    expect(part.info.airnowForecast).toMatchObject({
      issuedDate: "2026-12-23",
      issuedAt: null,
      credit: "Texas Commission on Environmental Quality, EPA AirNow",
    });
    expect(JSON.stringify(parseAirNow(line({}), now))).not.toContain("secret discussion");
  });

  it("copies the category and number without working one out from the other", () => {
    const [forecast] = parseAirNow(line({ category: "Unhealthy for Sensitive Groups", aqi: "55" }), now).forecasts!;
    expect(forecast).toMatchObject({ category: "usg", aqi: 55 });
  });
});

describe("AirNow readings", () => {
  it("keeps the newest reading for each pollutant, in UTC", () => {
    const text = [reading({ time: "13:00", aqi: "20" }), reading({ time: "14:00" }), reading({ pollutant: "PM2.5", time: "12:00" })].join("\n");
    expect(parseAirNow(text, now).readings).toEqual([
      { observedAt: "2026-12-23T20:00:00.000Z", pollutant: "ozone", category: "good", aqi: 35 },
      { observedAt: "2026-12-23T18:00:00.000Z", pollutant: "pm25", category: "good", aqi: 35 },
    ]);
  });

  it.each([
    ["4/12/27", "CDT", "14:00", "2027-04-12T19:00:00.000Z"],
    ["12/23/26", "CST", "14:00", "2026-12-23T20:00:00.000Z"],
    // the hour that happens twice when clocks go back
    ["11/07/27", "CDT", "1:00", "2027-11-07T06:00:00.000Z"],
    ["11/07/27", "CST", "1:00", "2027-11-07T07:00:00.000Z"],
  ])("converts %s %s %s", (valid, zone, time, utc) => {
    const padded = valid.padStart(8, "0");
    expect(parseAirNow(reading({ valid: padded, zone, time }), now).readings![0]!.observedAt).toBe(utc);
  });

  it("is left out, not invented, when the file has none", () => {
    const part = parseAirNow(file, now);
    expect(part.readings).toEqual([]);
    expect(part.info.airnowReading).toBeUndefined();
  });

  it("ignores yesterday's records", () => {
    expect(parseAirNow([line({}), line({ type: "Y", category: "Nonsense" })].join("\n"), now).forecasts).toHaveLength(1);
  });
});

describe("AirNow failures", () => {
  it.each([
    ["a malformed line", `${line({})}\n12/23/26|12/23/26|${houston}|TX`, /malformed/],
    ["no Houston lines", line({}).replace(houston, "Austin"), /no lines for Houston/],
    ["an unknown category", line({ category: "Spicy" }), /unknown category: Spicy/],
    ["an unknown pollutant", line({ pollutant: "PM1" }), /unknown pollutant: PM1/],
    ["a number that is not one", line({ aqi: "abc" }), /AQI/],
    ["a bad date", line({ valid: "tomorrow" }), /date/],
    ["an unknown time zone", reading({ zone: "XYZ" }), /time zone/],
  ])("reports %s", (_, text, message) => {
    expect(() => parseAirNow(text, now)).toThrow(message);
  });
});
