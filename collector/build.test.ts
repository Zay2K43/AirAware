import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseAirData } from "../shared/data-format";
import { buildData } from "./build";
import { createDownload } from "./download";
import type { Context, Source } from "./types";
import { writeDataFile } from "./write";

const context: Context = { now: "2027-04-12T11:45:00.000Z", download: async () => "", log: () => {} };
const info = { issuedAt: null, issuedDate: null, validFrom: null, validTo: null, note: null };

const works: Source = {
  id: "stand-in heat",
  statuses: ["nwsHeat"],
  credit: "Stand-in",
  read: async () => ({
    info: { nwsHeat: { ...info, issuedAt: "2027-04-12T11:00:00.000Z" } },
    hours: { central: [{ at: "2027-04-12T12:00:00.000Z", heat: { measure: "wbgtF", value: 70 } }] },
  }),
};
const fails: Source = {
  id: "stand-in ozone",
  statuses: ["noaaOzone"],
  credit: "Stand-in",
  read: async () => {
    throw new Error("the service is down");
  },
};
const ozone = (value: number): Source => ({
  id: "stand-in ozone",
  statuses: ["noaaOzone"],
  credit: "Stand-in",
  read: async () => ({
    info: { noaaOzone: info },
    hours: { central: [{ at: "2027-04-12T12:00:00.000Z", modelOzonePpb: value as never }] },
  }),
});

describe("building the data file", () => {
  it("keeps going when one source fails, and says why", async () => {
    const lines: string[] = [];
    const { data } = await buildData([works, fails], { ...context, log: (line) => lines.push(line) });
    expect(parseAirData(data).ok).toBe(true);
    expect(data.sources.nwsHeat).toMatchObject({ status: "ok", credit: "Stand-in", fetchedAt: context.now });
    expect(data.sources.noaaOzone).toMatchObject({ status: "failed", note: "the service is down", fetchedAt: null });
    expect(data.areas.central).toHaveLength(1);
    expect(lines.join("\n")).toContain("stand-in ozone: the service is down");
  });

  it("marks sources nobody provides as failed", async () => {
    const { data } = await buildData([works], context);
    expect(data.sources.airnowForecast.status).toBe("failed");
  });

  it("merges two sources into the same hour", async () => {
    const { data } = await buildData([works, ozone(40)], context);
    expect(data.areas.central).toEqual([expect.objectContaining({ modelOzonePpb: 40, heat: { measure: "wbgtF", value: 70 } })]);
  });

  it.each([-1, 501, Number.NaN])("fails a source that reports an impossible value: %s", async (value) => {
    const { data } = await buildData([works, ozone(value)], context);
    expect(data.sources.noaaOzone.status).toBe("failed");
    expect(data.sources.noaaOzone.note).toContain("impossible");
    expect(data.areas.central![0]).not.toHaveProperty("modelOzonePpb");
  });

  it("says when nothing at all could be read", async () => {
    expect((await buildData([fails], context)).anyRead).toBe(false);
    expect((await buildData([works, fails], context)).anyRead).toBe(true);
  });
});

describe("writing the file", () => {
  it("replaces the old file only with a valid one, and leaves no temporary file", async () => {
    const folder = await mkdtemp(join(tmpdir(), "collect-"));
    const file = join(folder, "airaware.json");
    const { data } = await buildData([works], context);
    await writeDataFile(file, data);
    const good = await readFile(file, "utf8");
    await expect(writeDataFile(file, { ...data, generatedAt: "yesterday" })).rejects.toThrow(/generatedAt/);
    expect(await readFile(file, "utf8")).toBe(good);
    expect(await readdir(folder)).toEqual(["airaware.json"]);
  });
});

describe("the download helper", () => {
  const reply = (body: string, status = 200) => async () => new Response(body, { status });
  const get = (fetcher: typeof fetch) => createDownload(fetcher, 0)("https://example.com/data?key=SECRET");

  it("returns the body and names the app", async () => {
    let agent = "";
    const body = await get(async (_, init) => {
      agent = new Headers(init?.headers).get("User-Agent")!;
      return new Response("1|2|3");
    });
    expect(body).toBe("1|2|3");
    expect(agent).toBe("AirAware (https://github.com/Zay2K43/AirAware)");
  });

  it.each([
    ["an error code", reply("x", 500), /HTTP 500/],
    ["an empty response", reply("  "), /empty/],
    ["a web page", reply("<!DOCTYPE html><p>Sorry"), /web page/],
    ["a timeout", async () => Promise.reject(new DOMException("late", "TimeoutError")), /timed out/],
    ["a network fault", async () => Promise.reject(new TypeError("fetch failed https://example.com/?key=SECRET")), /could not connect/],
  ])("treats %s as a failure, without printing the address", async (_, fetcher, message) => {
    const error = await get(fetcher as typeof fetch).catch((e: Error) => e.message);
    expect(error).toMatch(message);
    expect(error).not.toContain("SECRET");
  });

  it("tries at most three times in all", async () => {
    let calls = 0;
    await get(async () => {
      calls++;
      return new Response("", { status: 503 });
    }).catch(() => {});
    expect(calls).toBe(3);
  });
});
