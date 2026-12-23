// Runs every source and puts the results into one data file. One failing never stops the others.
import { sourceIds, type AirData, type Hour, type Source as Entry } from "../shared/data-format";
import { assertPlausible } from "./plausible";
import type { Context, Source } from "./types";

const notRead: Entry = { status: "failed", issuedAt: null, issuedDate: null, fetchedAt: null, validFrom: null, validTo: null, credit: "", note: "no source is set up" };

export async function buildData(sources: Source[], context: Context): Promise<{ data: AirData; anyRead: boolean }> {
  const entries = Object.fromEntries(sourceIds.map((id) => [id, notRead])) as AirData["sources"];
  const data: AirData = {
    schema: "1.0",
    generatedAt: context.now,
    paused: { active: false, reason: null, since: null },
    sources: entries,
    region: { name: "Houston-Galveston-Brazoria", forecasts: [], readings: [] },
    areas: {},
  };
  const hours = new Map<string, Map<string, Hour>>();
  let anyRead = false;

  const results = await Promise.allSettled(
    sources.map(async (source) => {
      const part = await source.read(context);
      assertPlausible(part);
      return part;
    }),
  );
  results.forEach((result, i) => {
    const source = sources[i]!;
    if (result.status === "rejected") {
      const note = result.reason instanceof Error ? result.reason.message : String(result.reason);
      context.log(`FAIL ${source.id}: ${note}`);
      for (const id of source.statuses) entries[id] = { ...notRead, credit: source.credit, note };
      return;
    }
    anyRead = true;
    context.log(`ok   ${source.id}`);
    const part = result.value;
    for (const id of source.statuses) {
      const info = part.info[id];
      entries[id] = info
        ? { status: "ok", fetchedAt: context.now, ...info, credit: info.credit ?? source.credit }
        : { ...notRead, credit: source.credit, note: "the source returned nothing for this" };
    }
    data.region.forecasts.push(...(part.forecasts ?? []));
    data.region.readings.push(...(part.readings ?? []));
    for (const [area, list] of Object.entries(part.hours ?? {})) {
      const byTime = hours.get(area) ?? new Map<string, Hour>();
      hours.set(area, byTime);
      for (const hour of list) byTime.set(hour.at, { ...byTime.get(hour.at), ...hour });
    }
  });

  for (const [area, byTime] of hours) data.areas[area] = [...byTime.values()].sort((a, b) => a.at.localeCompare(b.at));
  return { data, anyRead };
}
