import { mkdir, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { parseAirData, type AirData } from "../shared/data-format";

/** Writes to a temporary file first. An invalid result never replaces a good one. */
export async function writeDataFile(path: string, data: AirData): Promise<void> {
  const text = JSON.stringify(data);
  const checked = parseAirData(JSON.parse(text));
  if (!checked.ok) throw new Error(`the new data file is not valid: ${checked.detail}`);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(`${path}.tmp`, text);
  await rename(`${path}.tmp`, path);
}
