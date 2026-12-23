import { describe, expect, expectTypeOf, it } from "vitest";
import { parseAirData, type Aqi, type Ozone } from "./data-format";
import { buildSample, sampleNames } from "./samples";

describe("samples", () => {
  for (const name of sampleNames.filter((n) => n !== "broken" && n !== "unknown-version")) {
    it(`${name} passes the format check`, () => {
      const result = parseAirData(buildSample(name, "2027-04-12"));
      expect(result.ok).toBe(true);
    });
  }

  it("rejects an unknown version and a broken file, saying why", () => {
    const unknown = parseAirData(buildSample("unknown-version", "2027-04-12"));
    const broken = parseAirData(buildSample("broken", "2027-04-12"));
    expect(unknown).toMatchObject({ ok: false, reason: "unknownVersion" });
    expect(broken).toMatchObject({ ok: false, reason: "invalid" });
    if (!broken.ok) expect(broken.detail).toContain("generatedAt");
  });

  it("covers all six areas for 48 hours", () => {
    const data = buildSample("good-day", "2027-04-12") as { areas: Record<string, unknown[]> };
    expect(Object.keys(data.areas)).toHaveLength(6);
    for (const hours of Object.values(data.areas)) expect(hours).toHaveLength(48);
  });
});

describe("the two kinds of numbers", () => {
  it("cannot be swapped: the type check fails", () => {
    expectTypeOf<Ozone>().not.toExtend<Aqi>();
    expectTypeOf<Aqi>().not.toExtend<Ozone>();
    const never = (ozone: Ozone) => {
      // @ts-expect-error a modeled concentration is not an AQI value
      const aqi: Aqi = ozone;
      return aqi;
    };
    expect(never).toBeTypeOf("function");
  });
});
