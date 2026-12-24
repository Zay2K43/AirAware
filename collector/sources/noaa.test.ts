import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { areas } from "../../shared/areas";
import { houstonDate, houstonHour } from "../../src/lib/time";
import { noaaOzone } from "./noaa-ozone";
import { noaaPm25 } from "./noaa-pm25";
import { buildData } from "../build";
import { getAnswer } from "../../src/engine/answer";
import { rules } from "../../src/lib/rules";
import { buildSample } from "../../shared/samples";
import { parseAirData } from "../../shared/data-format";
import { settings } from "../../shared/settings";
import { houstonToUtc } from "../../src/lib/time";

const saved = JSON.parse(readFileSync("collector/fixtures/noaa-ozone.json", "utf8"));
const [from, to] = saved.timeInfo.timeExtent as [number, number];
const now = new Date(from).toISOString();

type Sample = { locationId: number; value: string; attributes: Record<string, number> };
/** Answers the service's two kinds of request from the saved real response. */
function service(samples: Sample[] = saved.samples, extent: [number, number] = [from, to]) {
  return async (url: string) => {
    if (url.endsWith("?f=json")) return JSON.stringify({ timeInfo: { timeExtent: extent } });
    const [start, end] = new URL(url).searchParams.get("time")!.split(",").map(Number);
    return JSON.stringify({ samples: samples.filter((s) => s.attributes.idp_validtime! >= start! && s.attributes.idp_validtime! <= end!) });
  };
}
const read = (download = service(), at = now) => noaaOzone.read({ now: at, download, log: () => {} });
const sample = (hour: number, value: string): Sample => ({
  locationId: 0,
  value,
  attributes: { idp_validtime: from + hour * 3_600_000, idp_validendtime: from + (hour + 1) * 3_600_000, idp_issueddate: from - 3_600_000 },
});

describe("NOAA hourly ozone", () => {
  it("reads every area from the saved real response, at most 48 hours ahead", async () => {
    const part = await read();
    expect(Object.keys(part.hours!)).toEqual(areas.map((a) => a.id));
    expect(part.hours!.central).toHaveLength(48);
    const first = part.hours!.central![0]!;
    expect(first.at).toBe(now);
    expect(first.modelOzonePpb).toBeGreaterThan(0);
    expect(first).not.toHaveProperty("modelPm25Ugm3");
  });

  // Checked on 24 December 2026 against NOAA's own GRIB files: the value the service labels 13:00
  // is exactly the file's average for 12:00 to 13:00, for ozone and for fine particles.
  it("treats the service's time as the end of the averaged hour, and stores its start", async () => {
    const part = await read(service([sample(1, "30"), sample(48, "40")]));
    const [first, last] = part.hours!.central!;
    // labelled 14:00 UTC on 23 December, so it covers 13:00 to 14:00: the 7 am hour in Houston
    expect([houstonDate(first!.at), houstonHour(first!.at)]).toEqual(["2026-12-23", 7]);
    expect([houstonDate(last!.at), houstonHour(last!.at)]).toEqual(["2026-12-25", 6]);
  });

  it("saves the model run time and the hours really covered", async () => {
    const part = await read(service([sample(1, "30"), sample(6, "40")]));
    expect(part.info.noaaOzone).toMatchObject({
      issuedAt: new Date(from - 3_600_000).toISOString(),
      validFrom: now,
      validTo: new Date(from + 6 * 3_600_000).toISOString(),
    });
  });

  it("leaves out an hour that is already over", async () => {
    const part = await read(service([sample(0, "30"), sample(1, "31")]));
    expect(part.hours!.central).toEqual([{ at: now, modelOzonePpb: 31 }]);
  });

  it("leaves out 'no data' and never stores it as zero", async () => {
    const part = await read(service([sample(1, "NoData"), sample(2, "-9999"), sample(3, ""), sample(4, "41.26")]));
    expect(part.hours!.central).toEqual([{ at: new Date(from + 3 * 3_600_000).toISOString(), modelOzonePpb: 41.3 }]);
  });

  it("copes with a short run, and fails a missing one", async () => {
    const short = await read(service(saved.samples, [from, from + 10 * 3_600_000]));
    expect(short.hours!.central!.length).toBeLessThanOrEqual(11);
    await expect(read(service([]))).rejects.toThrow(/no values/);
    await expect(read(async () => JSON.stringify({ error: { message: "Invalid URL" } }))).rejects.toThrow(/Invalid URL/);
    await expect(read(async () => "{}")).rejects.toThrow(/time range/);
  });
});

describe("NOAA hourly fine particles", () => {
  const pm = JSON.parse(readFileSync("collector/fixtures/noaa-pm25.json", "utf8"));
  const context = (fail: string) => {
    const ozone = service();
    const particles = service(pm.samples, pm.timeInfo.timeExtent);
    return {
      now,
      log: () => {},
      download: async (url: string) => {
        if (url.includes(fail)) throw new Error("HTTP 500");
        return url.includes("apm25") ? particles(url) : ozone(url);
      },
    };
  };

  it("reads the saved real response into its own field", async () => {
    const part = await noaaPm25.read(context("nothing"));
    const first = part.hours!.central![0]!;
    expect(first.modelPm25Ugm3).toBeGreaterThan(0);
    expect(first).not.toHaveProperty("modelOzonePpb");
    expect(part.info.noaaPm25!.issuedAt).not.toBeNull();
  });

  it.each([
    ["ozone_1hr", "noaaOzone", "noaaPm25", "modelPm25Ugm3"],
    ["apm25", "noaaPm25", "noaaOzone", "modelOzonePpb"],
  ] as const)("works on when %s fails", async (fail, failed, ok, field) => {
    const { data } = await buildData([noaaOzone, noaaPm25], context(fail));
    expect([data.sources[failed].status, data.sources[ok].status]).toEqual(["failed", "ok"]);
    expect(data.areas.central![0]).toHaveProperty(field);
  });
});

describe("a smoke day", () => {
  const day = "2027-04-12";
  const at = houstonToUtc(day, 6, 45);
  const without = (id: "noaaOzone" | "noaaPm25", field: "modelOzonePpb" | "modelPm25Ugm3") => {
    const parsed = parseAirData(buildSample("smoke-day", day, at));
    if (!parsed.ok) throw new Error(parsed.detail);
    const file = parsed.data;
    file.sources[id] = { ...file.sources[id], status: "failed", issuedAt: null };
    for (const hour of Object.values(file.areas).flat()) delete hour[field];
    const result = getAnswer(file, { areaId: "central", activityId: "sports", startHour: 16 }, at, rules, settings);
    if (result.kind !== "answer") throw new Error(result.kind);
    return result.notes;
  };

  it("can't compare times without fine particles, but doesn't need ozone", () => {
    expect(without("noaaPm25", "modelPm25Ugm3")).toContain("note.noTimingData");
    expect(without("noaaOzone", "modelOzonePpb")).not.toContain("note.noTimingData");
  });
});
