// National Weather Service: hourly heat for each area.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import * as z from "zod/mini";
import type { Hour } from "../../shared/data-format";
import type { Context, Source } from "../types";

export type Measure = "wbgtF" | "heatIndexF";
type Area = { id: string; latitude: number; longitude: number };

const api = "https://api.weather.gov";
const hourMs = 3_600_000;
const gridDays = 7;

const values = z.object({
  uom: z.optional(z.string()),
  values: z.array(z.object({ validTime: z.string(), value: z.nullable(z.number()) })),
});
const gridSchema = z.object({ updateTime: z.string(), temperature: values, heatIndex: values, wetBulbGlobeTemperature: values });

/** "2027-04-12T18:00:00+00:00/PT3H" means three hours starting at 18:00 UTC. */
export function coveredHours(validTime: string): string[] {
  const [start, length = ""] = validTime.split("/");
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?)?$/.exec(length);
  const count = match ? Number(match[1] ?? 0) * 24 + Number(match[2] ?? 0) : 0;
  const first = Date.parse(start!);
  if (!count || Number.isNaN(first)) throw new Error(`unreadable time range: ${validTime}`);
  return Array.from({ length: count }, (_, i) => new Date(first + i * hourMs).toISOString());
}

/** Hour to degrees Fahrenheit. Hours without a value are left out. */
function fahrenheit(series: z.infer<typeof values>): Map<string, number> {
  const result = new Map<string, number>();
  if (!series.values.some((v) => v.value !== null)) return result;
  if (series.uom !== "wmoUnit:degC" && series.uom !== "wmoUnit:degF") throw new Error(`unknown temperature unit: ${series.uom}`);
  for (const { validTime, value } of series.values) {
    if (value === null) continue;
    const degrees = series.uom === "wmoUnit:degF" ? value : (value * 9) / 5 + 32;
    for (const at of coveredHours(validTime)) result.set(at, Math.round(degrees * 10) / 10);
  }
  return result;
}

export function readGrid(input: unknown, measure: Measure, now: string): { hours: Hour[]; issuedAt: string; usedTemperature: boolean } {
  const grid = gridSchema.parse(input);
  const chosen = fahrenheit(measure === "wbgtF" ? grid.wetBulbGlobeTemperature : grid.heatIndex);
  let usedTemperature = false;
  // The Weather Service leaves heat index empty when it isn't hot: the temperature says the same then.
  if (measure === "heatIndexF") {
    for (const [at, value] of fahrenheit(grid.temperature)) {
      if (chosen.has(at)) continue;
      chosen.set(at, value);
      usedTemperature = true;
    }
  }
  const first = Math.floor(Date.parse(now) / hourMs) * hourMs;
  const hours = [...chosen]
    .filter(([at]) => Date.parse(at) >= first && Date.parse(at) < first + 48 * hourMs)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([at, value]): Hour => ({ at, heat: { measure, value } }));
  return { hours, issuedAt: new Date(grid.updateTime).toISOString(), usedTemperature };
}

type Saved = Record<string, { url: string; madeAt: string }>;

async function readState(path: string): Promise<Saved> {
  try {
    return JSON.parse(await readFile(path, "utf8")) as Saved;
  } catch {
    return {};
  }
}

const json = async (download: Context["download"], url: string) => JSON.parse(await download(url));

async function lookUp({ latitude, longitude }: Area, download: Context["download"]): Promise<string> {
  const url: unknown = (await json(download, `${api}/points/${latitude},${longitude}`))?.properties?.forecastGridData;
  if (typeof url !== "string" || !url.startsWith(`${api}/`)) throw new Error("no grid address for this point");
  return url;
}

export function nwsHeat({ areas, measure, statePath }: { areas: Area[]; measure: Measure; statePath: string }): Source {
  const credit = "National Weather Service";
  return {
    id: "weather service heat",
    statuses: ["nwsHeat"],
    credit,
    async read({ now, download }) {
      const saved = await readState(statePath);

      async function readArea(area: Area) {
        const known = saved[area.id];
        const fresh = known && Date.parse(now) - Date.parse(known.madeAt) < gridDays * 24 * hourMs;
        const grid = async (url: string) => readGrid((await json(download, url)).properties, measure, now);
        if (fresh) {
          // A saved address that stops working is looked up again, once.
          const result = await grid(known.url).catch(() => null);
          if (result) return result;
        }
        const url = await lookUp(area, download);
        saved[area.id] = { url, madeAt: now };
        return grid(url);
      }

      const results = await Promise.all(
        areas.map((area) =>
          readArea(area).catch((error: Error) => {
            throw new Error(`area ${area.id}: ${error.message}`);
          }),
        ),
      );
      await mkdir(dirname(statePath), { recursive: true });
      await writeFile(statePath, JSON.stringify(saved, null, 1));

      // The oldest of the six update times, so no area looks newer than it is.
      const issuedAt = results.map((r) => r.issuedAt).sort()[0]!;
      const times = results.flatMap((r) => r.hours.map((h) => h.at)).sort();
      return {
        info: {
          nwsHeat: {
            issuedAt,
            issuedDate: null,
            validFrom: times[0] ?? null,
            validTo: times.at(-1) ?? null,
            note: results.some((r) => r.usedTemperature) ? "Temperature is used where heat index is empty." : null,
          },
        },
        hours: Object.fromEntries(areas.map((area, i) => [area.id, results[i]!.hours])),
      };
    },
  };
}
