// Reads one value per area point, for every hour a NOAA forecast service offers. Model output, not AQI.
import * as z from "zod/mini";
import { areas } from "../../shared/areas";
import type { Context, Info } from "../types";

const base = "https://mapservices.weather.noaa.gov/raster/rest/services/air_quality";
const hourMs = 3_600_000;
// The service labels each hourly average with the END of its hour (checked against NOAA's GRIB files).
// The app names an hour by its start.
const startOf = (labelled: number) => labelled - hourMs;

const answer = z.object({
  samples: z.array(
    z.object({
      locationId: z.int(),
      value: z.nullable(z.string()),
      attributes: z.object({ idp_validtime: z.number(), idp_validendtime: z.number(), idp_issueddate: z.number() }),
    }),
  ),
});

async function ask(download: Context["download"], url: string) {
  const data = JSON.parse(await download(url));
  if (data?.error) throw new Error(`service error: ${data.error.message}`);
  return data;
}

export type Sampled = { info: Info; values: Record<string, { at: string; value: number }[]> };

export async function sampleService(service: string, { now, download }: Context): Promise<Sampled> {
  const url = `${base}/${service}/ImageServer`;
  // The hours covered are read on every run; they differ from what the service's page says.
  const extent = (await ask(download, `${url}?f=json`))?.timeInfo?.timeExtent;
  if (!Array.isArray(extent) || extent.length !== 2) throw new Error("the service gave no time range");
  const first = Math.floor(Date.parse(now) / hourMs) * hourMs;
  const from = Math.max(first + hourMs, extent[0] as number);
  const to = Math.min(first + 49 * hourMs, extent[1] as number);

  const geometry = JSON.stringify({ points: areas.map((a) => [a.longitude, a.latitude]), spatialReference: { wkid: 4326 } });
  const newest = new Map<string, z.infer<typeof answer>["samples"][number]>();
  // One request returns at most 20 hours.
  for (let start = from; start < to; start += 18 * hourMs) {
    const query = new URLSearchParams({
      geometry,
      geometryType: "esriGeometryMultipoint",
      returnFirstValueOnly: "false",
      time: `${start},${Math.min(start + 18 * hourMs, to)}`,
      outFields: "idp_validtime,idp_validendtime,idp_issueddate",
      f: "json",
    });
    for (const sample of answer.parse(await ask(download, `${url}/getSamples?${query}`)).samples) {
      const { idp_validtime: at, idp_issueddate: issued } = sample.attributes;
      if (startOf(at) < first || startOf(at) >= first + 48 * hourMs) continue;
      const key = `${sample.locationId}@${at}`;
      if ((newest.get(key)?.attributes.idp_issueddate ?? -Infinity) < issued) newest.set(key, sample);
    }
  }

  const values: Sampled["values"] = {};
  const used: z.infer<typeof answer>["samples"] = [];
  for (const sample of newest.values()) {
    const area = areas[sample.locationId];
    // "No data" is left out, never stored as zero.
    const value = sample.value?.trim() ? Number(sample.value) : Number.NaN;
    if (!area || Number.isNaN(value) || value === -9999) continue;
    (values[area.id] ??= []).push({ at: new Date(startOf(sample.attributes.idp_validtime)).toISOString(), value: Math.round(value * 10) / 10 });
    used.push(sample);
  }
  if (!used.length) throw new Error("no values");
  for (const list of Object.values(values)) list.sort((a, b) => a.at.localeCompare(b.at));

  const iso = (ms: number) => new Date(ms).toISOString();
  return {
    values,
    info: {
      // The oldest run among the values used, so nothing looks newer than it is.
      issuedAt: iso(Math.min(...used.map((s) => s.attributes.idp_issueddate))),
      issuedDate: null,
      validFrom: iso(startOf(Math.min(...used.map((s) => s.attributes.idp_validtime)))),
      validTo: iso(Math.max(...used.map((s) => s.attributes.idp_validtime))),
      note: null,
    },
  };
}
