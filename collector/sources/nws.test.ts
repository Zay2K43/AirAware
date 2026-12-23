import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { settings } from "../../shared/settings";
import { coveredHours, nwsHeat, readGrid } from "./nws";

const saved = JSON.parse(readFileSync("collector/fixtures/nws-grid-central.json", "utf8"));
const degC = (values: [string, number | null][]) => ({ uom: "wmoUnit:degC", values: values.map(([validTime, value]) => ({ validTime, value })) });
const grid = (over: object) => ({ updateTime: "2027-04-12T10:00:00+00:00", temperature: degC([]), heatIndex: degC([]), wetBulbGlobeTemperature: degC([]), ...over });
const from = "2027-04-12T11:00:00.000Z";

describe("time ranges", () => {
  it("turns a 3-hour value into three hours", () => {
    expect(coveredHours("2027-04-12T18:00:00+00:00/PT3H")).toEqual(["2027-04-12T18:00:00.000Z", "2027-04-12T19:00:00.000Z", "2027-04-12T20:00:00.000Z"]);
  });
  it("crosses midnight, days and a clock change", () => {
    expect(coveredHours("2027-04-12T23:00:00+00:00/PT2H").at(-1)).toBe("2027-04-13T00:00:00.000Z");
    expect(coveredHours("2027-04-12T00:00:00+00:00/P1DT2H")).toHaveLength(26);
    // clocks go back at 7:00 UTC: UTC hours carry straight on
    expect(coveredHours("2027-11-07T05:00:00+00:00/PT4H")).toHaveLength(4);
  });
  it("refuses one it cannot read", () => {
    expect(() => coveredHours("tomorrow")).toThrow(/time range/);
  });
});

describe("one area's grid", () => {
  it("converts Celsius to Fahrenheit and keeps the next 48 hours at most", () => {
    const { hours } = readGrid(grid({ wetBulbGlobeTemperature: degC([["2027-04-12T09:00:00+00:00/P4D", 25]]) }), "wbgtF", from);
    expect(hours[0]).toEqual({ at: from, heat: { measure: "wbgtF", value: 77 } });
    expect(hours).toHaveLength(48);
  });

  it("reads the saved real response", () => {
    const { hours, issuedAt } = readGrid(saved, "wbgtF", "2026-12-23T21:00:00.000Z");
    expect(hours.length).toBeGreaterThanOrEqual(36);
    expect(issuedAt).toBe(new Date(saved.updateTime).toISOString());
  });

  it("leaves out an hour with no value, and refuses an unknown unit", () => {
    expect(readGrid(grid({ wetBulbGlobeTemperature: degC([["2027-04-12T12:00:00+00:00/PT1H", null]]) }), "wbgtF", from).hours).toEqual([]);
    const kelvin = { uom: "wmoUnit:K", values: [{ validTime: "2027-04-12T12:00:00+00:00/PT1H", value: 300 }] };
    expect(() => readGrid(grid({ wetBulbGlobeTemperature: kelvin }), "wbgtF", from)).toThrow(/unit/);
  });

  it("uses the temperature when heat index is empty on a cool hour, and says so", () => {
    const cool = grid({
      temperature: degC([["2027-04-12T12:00:00+00:00/PT2H", 20]]),
      heatIndex: degC([["2027-04-12T12:00:00+00:00/PT1H", null]]),
    });
    const { hours, usedTemperature } = readGrid(cool, "heatIndexF", from);
    expect(hours.map((h) => h.heat!.value)).toEqual([68, 68]);
    expect(usedTemperature).toBe(true);
  });
});

describe("the heat source", () => {
  const areas = [
    { id: "central", latitude: 29.76, longitude: -95.37 },
    { id: "north", latitude: 29.95, longitude: -95.4 },
  ];
  const gridUrl = (id: string) => `https://api.weather.gov/gridpoints/HGX/${id}`;
  const points = (id: string) => JSON.stringify({ properties: { forecastGridData: gridUrl(id) } });
  const body = JSON.stringify({ properties: grid({ wetBulbGlobeTemperature: degC([["2027-04-12T12:00:00+00:00/PT1H", 20]]) }) });
  async function setUp(fail: (url: string) => boolean = () => false) {
    const state = join(await mkdtemp(join(tmpdir(), "nws-")), "grid-points.json");
    const asked: string[] = [];
    const download = async (url: string) => {
      asked.push(url);
      if (fail(url)) throw new Error("HTTP 404");
      if (url.includes("/points/")) return points(url.includes("29.76") ? "1,1" : "2,2");
      return body;
    };
    const source = nwsHeat({ areas, measure: "wbgtF", statePath: state });
    expect(source.credit).toBe("National Weather Service");
    return { asked, state, run: (now = from) => source.read({ now, download, log: () => {} }) };
  }

  it("reads every area and remembers the grid lookup for 7 days", async () => {
    const { run, asked, state } = await setUp();
    const part = await run();
    expect(Object.keys(part.hours!)).toEqual(["central", "north"]);
    expect(part.info.nwsHeat).toMatchObject({ issuedAt: "2027-04-12T10:00:00.000Z" });
    expect(JSON.parse(await readFile(state, "utf8")).central).toEqual({ url: gridUrl("1,1"), madeAt: from });

    asked.length = 0;
    await run("2027-04-18T11:00:00.000Z");
    expect(asked.filter((u) => u.includes("/points/"))).toHaveLength(0);
    await run("2027-04-20T11:00:00.000Z");
    expect(asked.filter((u) => u.includes("/points/"))).toHaveLength(2);
  });

  it("looks a failing saved address up again, once", async () => {
    const { run, state, asked } = await setUp((url) => url.endsWith("/old"));
    await writeFile(state, JSON.stringify({ central: { url: gridUrl("old"), madeAt: from } }));
    expect(Object.keys((await run()).hours!)).toContain("central");
    expect(asked.filter((u) => u.includes("29.76"))).toHaveLength(1);
  });

  it("fails as a whole, naming the area, when one area fails", async () => {
    const { run } = await setUp((url) => url.includes("2,2"));
    await expect(run()).rejects.toThrow(/north/);
  });

  it("uses the measure chosen in the settings", () => {
    expect(settings.heat.measure).toBe("wbgtF");
  });
});
