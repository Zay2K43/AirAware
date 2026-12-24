import { describe, expect, it } from "vitest";
import { parseAirData, type AirData } from "../shared/data-format";
import { settings } from "../shared/settings";
import { getAnswer } from "../src/engine/answer";
import { rules } from "../src/lib/rules";
import { houstonToUtc } from "../src/lib/time";
import { buildData } from "./build";
import { carryOver, previousFrom } from "./carry";
import type { Context, Part, Source, SourceId } from "./types";

const day = "2027-04-12";
const at = (hour: number, date = day) => houstonToUtc(date, hour);
const info = (issuedAt: string | null, issuedDate: string | null = null) => ({ issuedAt, issuedDate, validFrom: null, validTo: null, note: null });
const source = (ids: SourceId[], part: Part | null): Source => ({
  id: ids.join(),
  statuses: ids,
  credit: "Real",
  read: async () => {
    if (!part) throw new Error("service is down");
    return part;
  },
});

const hours = (from: number, field: object) => Array.from({ length: 30 }, (_, i) => ({ at: new Date(Date.parse(at(from)) + i * 3_600_000).toISOString(), ...field }));

function sources(now: string, down: SourceId[] = [], date = day): Source[] {
  const up = (ids: SourceId[], part: Part) => source(ids, down.includes(ids[0]!) ? null : part);
  const forecast = (validDate: string) => ({ validDate, issuedDate: date, pollutant: "ozone" as const, category: "moderate" as const, aqi: null, isPrimary: true });
  return [
    up(["airnowForecast", "airnowReading"], {
      info: { airnowForecast: info(null, date), airnowReading: info(null) },
      forecasts: [forecast(date), forecast(date === day ? "2027-04-13" : "2027-04-14")],
      readings: [{ observedAt: now, pollutant: "ozone", category: "good", aqi: null }],
    }),
    up(["nwsHeat"], { info: { nwsHeat: info(now) }, hours: { central: hours(6, { heat: { measure: "wbgtF", value: 70 } }) } }),
    up(["noaaOzone"], { info: { noaaOzone: info(now) }, hours: { central: hours(6, { modelOzonePpb: 40 }) } }),
    up(["noaaPm25"], { info: { noaaPm25: info(now) }, hours: { central: hours(6, { modelPm25Ugm3: 5 }) } }),
  ];
}

async function run(now: string, previous: AirData | null, down: SourceId[] = [], date = day) {
  const context: Context = { now, download: async () => "", log: () => {} };
  const { data } = await buildData(sources(now, down, date), context);
  const result = carryOver(data, previous, now);
  expect(parseAirData(result).ok).toBe(true);
  return result;
}
const answer = (data: AirData, now: string) => getAnswer(data, { areaId: "central", activityId: "sports", startHour: "flexible" }, now, rules, settings);
const everything: SourceId[] = ["airnowForecast", "nwsHeat", "noaaOzone", "noaaPm25"];

describe("keeping the last good values", () => {
  it("copies a failed source's values with their original times, then recovers", async () => {
    const good = await run(at(7), null);
    const failed = await run(at(8), good, ["nwsHeat"]);
    expect(failed.sources.nwsHeat).toMatchObject({ status: "failed", note: "service is down", issuedAt: at(7), fetchedAt: at(7) });
    expect(failed.areas.central![0]).toMatchObject({ at: at(8), heat: { value: 70 } });
    expect(failed.generatedAt).toBe(at(8));

    const back = await run(at(9), failed);
    expect(back.sources.nwsHeat).toMatchObject({ status: "ok", issuedAt: at(9), note: null });
  });

  it("drops hours that are already past", async () => {
    const failed = await run(at(10), await run(at(7), null), everything);
    expect(failed.areas.central![0]!.at).toBe(at(10));
  });

  it("survives several failed runs in a row without ever renewing a time", async () => {
    let data = await run(at(7), null);
    for (const hour of [8, 9, 10]) data = await run(at(hour), data, everything);
    for (const id of everything) expect(data.sources[id].fetchedAt).toBe(at(7));
    expect(data.region.readings[0]!.observedAt).toBe(at(7));
  });

  it("uses values marked failed while they are young enough, and not after", async () => {
    let data = await run(at(6), null);
    data = await run(at(8), data, ["nwsHeat"]);
    expect(answer(data, at(8))).toMatchObject({ kind: "answer", notes: [] });
    // 13 hours after the last good heat read
    data = await run(at(19), data, ["nwsHeat"]);
    const late = getAnswer(data, { areaId: "central", activityId: "recess", startHour: 19 }, at(19), rules, settings);
    expect(late).toMatchObject({ kind: "answer", notes: expect.arrayContaining(["note.noHeatData"]) });
  });

  it("works with no previous file", async () => {
    const data = await run(at(7), null, ["nwsHeat"]);
    expect(data.sources.nwsHeat).toMatchObject({ status: "failed", fetchedAt: null });
  });

  it("never carries yesterday's forecast as today's, even past midnight", async () => {
    const good = await run(at(20), null);
    const next = await run(at(1, "2027-04-13"), good, ["airnowForecast"]);
    // yesterday's forecast for today is gone; yesterday's forecast FOR tomorrow is now today's, honestly dated
    expect(next.region.forecasts.map((f) => [f.validDate, f.issuedDate])).toEqual([["2027-04-13", day]]);
    expect(answer(next, at(6, "2027-04-13")).kind).toBe("answer");
    const later = await run(at(1, "2027-04-14"), next, ["airnowForecast"]);
    expect(later.region.forecasts).toEqual([]);
  });
});

describe("reading the live file", () => {
  const download = (body: string | Error) => async () => {
    if (body instanceof Error) throw body;
    return body;
  };

  it("ignores one that is missing, invalid or made up", async () => {
    const good = await run(at(7), null);
    expect(await previousFrom(download(JSON.stringify(good)), "u")).toEqual(good);
    expect(await previousFrom(download(new Error("HTTP 404")), "u")).toBeNull();
    expect(await previousFrom(download("{}"), "u")).toBeNull();
    const made = { ...good, sources: { ...good.sources, nwsHeat: { ...good.sources.nwsHeat, credit: "Made-up sample" } } };
    expect(await previousFrom(download(JSON.stringify(made)), "u")).toBeNull();
  });
});
