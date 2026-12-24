import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import * as z from "zod/mini";
import { parseAirData, type AirData } from "../shared/data-format";

const pauseSchema = z.object({ active: z.boolean(), reason: z.nullable(z.string()), since: z.nullable(z.iso.datetime()) });

async function read(path: string): Promise<{ data: AirData; generatedAt: string } | null> {
  try {
    const result = parseAirData(JSON.parse(await readFile(path, "utf8")));
    // Made-up sample days are for tests and /preview/ only.
    if (!result.ok || Object.values(result.data.sources).some((s) => s.credit === "Made-up sample")) return null;
    return { data: result.data, generatedAt: result.data.generatedAt };
  } catch {
    return null;
  }
}

/** The switch as written by the pause workflow. If it can't be read, what is live now stays: a fault never lifts a pause. */
async function pauseState(pauseFile: string, liveFile: string): Promise<AirData["paused"]> {
  try {
    return pauseSchema.parse(JSON.parse(await readFile(pauseFile, "utf8")));
  } catch {
    const live = await read(liveFile);
    if (!live) throw new Error("the pause state is unknown: the live site is left as it is");
    return live.data.paused;
  }
}

/** Puts the newest valid data file into the build, so publishing never goes back to older data. */
export async function joinSite(build: string, candidates: string[], pause?: { pauseFile: string; liveFile: string }): Promise<string> {
  const valid = (await Promise.all(candidates.map(read))).filter((file) => file !== null);
  const newest = valid.sort((a, b) => Date.parse(b.generatedAt) - Date.parse(a.generatedAt))[0];
  if (!newest) throw new Error("no valid data file: the live site is left as it is");
  const data = pause ? { ...newest.data, paused: await pauseState(pause.pauseFile, pause.liveFile) } : newest.data;
  await mkdir(join(build, "data"), { recursive: true });
  await writeFile(join(build, "data/airaware.json"), JSON.stringify(data));
  return newest.generatedAt;
}
