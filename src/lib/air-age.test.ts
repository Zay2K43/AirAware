import { describe, expect, it } from "vitest";
import { parseAirData, type AirData } from "../../shared/data-format";
import { buildSample, type SampleName } from "../../shared/samples";
import { dataAge } from "./air-age";

const sample = (name: SampleName) => {
  const result = parseAirData(buildSample(name, "2027-04-12"));
  if (!result.ok) throw new Error(result.detail);
  return result.data as AirData;
};
const now = "2027-04-12T11:45:00Z";

describe("dataAge", () => {
  it("uses the newest reading", () => {
    expect(dataAge(sample("good-day"), now, "en")).toBe("6 am");
    expect(dataAge(sample("good-day"), now, "es")).toBe("6 a. m.");
  });

  it("falls back to the forecast's issue date", () => {
    const data = sample("good-day");
    data.region.readings = [];
    expect(dataAge(data, now, "en")).toBe("April 12");
  });

  it("is empty when there is neither", () => {
    expect(dataAge(sample("missing-airnow"), now, "en")).toBeNull();
  });
});
