import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { areas } from "../../shared/areas";
import { houstonDate, houstonHour } from "../../src/lib/time";
import { noaaOzone } from "./noaa-ozone";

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

  it("uses the start of each value's hour, which converts to the right Houston hour", async () => {
    const part = await read(service([sample(0, "30"), sample(47, "40")]));
    const [first, last] = part.hours!.central!;
    // the saved run starts at 13:00 UTC on 23 December: 7 am in Houston
    expect([houstonDate(first!.at), houstonHour(first!.at)]).toEqual(["2026-12-23", 7]);
    expect([houstonDate(last!.at), houstonHour(last!.at)]).toEqual(["2026-12-25", 6]);
  });

  it("saves the model run time and the hours really covered", async () => {
    const part = await read(service([sample(0, "30"), sample(5, "40")]));
    expect(part.info.noaaOzone).toMatchObject({
      issuedAt: new Date(from - 3_600_000).toISOString(),
      validFrom: now,
      validTo: new Date(from + 6 * 3_600_000).toISOString(),
    });
  });

  it("leaves out 'no data' and never stores it as zero", async () => {
    const part = await read(service([sample(0, "NoData"), sample(1, "-9999"), sample(2, ""), sample(3, "41.26")]));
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
