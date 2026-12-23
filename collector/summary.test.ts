import { describe, expect, it } from "vitest";
import { buildSample } from "../shared/samples";
import { parseAirData } from "../shared/data-format";
import { summarize } from "./summary";

const now = "2027-04-12T11:45:00.000Z";
const parsed = parseAirData(buildSample("good-day", "2027-04-12", now));
if (!parsed.ok) throw new Error(parsed.detail);

describe("the run summary", () => {
  it("lists every source with its status, its age and why it failed", () => {
    const data = structuredClone(parsed.data);
    data.sources.noaaOzone = { ...data.sources.noaaOzone, status: "failed", issuedAt: null, note: "HTTP 500 | (host)\nagain" };
    const text = summarize(data, now);
    for (const id of Object.keys(data.sources)) expect(text).toContain(`| ${id} |`);
    expect(text).toContain("| nwsHeat | ok | 1.0 hours |");
    expect(text).toContain("| noaaOzone | failed | no data | HTTP 500 / (host) again |");
  });

  it("gives a forecast's age by its issue date", () => {
    expect(summarize(parsed.data, now)).toMatch(/\| airnowForecast \| ok \| issued 2027-04-1\d \|/);
  });
});
