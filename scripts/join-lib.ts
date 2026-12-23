import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseAirData } from "../shared/data-format";

async function read(path: string): Promise<{ text: string; generatedAt: string } | null> {
  try {
    const text = await readFile(path, "utf8");
    const result = parseAirData(JSON.parse(text));
    // Made-up sample days are for tests and /preview/ only.
    if (!result.ok || Object.values(result.data.sources).some((s) => s.credit === "Made-up sample")) return null;
    return { text, generatedAt: result.data.generatedAt };
  } catch {
    return null;
  }
}

/** Puts the newest valid data file into the build, so publishing never goes back to older data. */
export async function joinSite(build: string, candidates: string[]): Promise<string> {
  const valid = (await Promise.all(candidates.map(read))).filter((file) => file !== null);
  const newest = valid.sort((a, b) => Date.parse(b.generatedAt) - Date.parse(a.generatedAt))[0];
  if (!newest) throw new Error("no valid data file: the live site is left as it is");
  await mkdir(join(build, "data"), { recursive: true });
  await writeFile(join(build, "data/airaware.json"), newest.text);
  return newest.generatedAt;
}
