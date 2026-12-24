// Downloads 2026 ozone readings for the chosen monitors, one file at a time. Safe to stop and run again.
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { createDownload } from "../../collector/download";
import { expectedHours, hourlyUrl, pickReadings } from "./lib";
import monitors from "./monitors.json" with { type: "json" };

const folder = "research/forecast-test/data";
const output = `${folder}/ozone-2026.csv`;
const doneFile = `${folder}/hours-done.txt`;

await mkdir(folder, { recursive: true });
const done = new Set((await readFile(doneFile, "utf8").catch(() => "")).split("\n"));
if (done.size <= 1) await writeFile(output, "at,monitor,ppb,flag\n");

const download = createDownload();
const hours = expectedHours("2026-03-01", "2026-11-30");
let failed = 0;
for (const [i, at] of hours.entries()) {
  if (done.has(at)) continue;
  try {
    const rows = pickReadings(await download(hourlyUrl(at)), monitors);
    await appendFile(output, rows.map((r) => `${r.at},${r.monitor},${r.ppb ?? ""},${r.flag}\n`).join(""));
    await appendFile(doneFile, `${at}\n`);
  } catch (error) {
    failed++;
    console.log(`${at}: ${(error as Error).message}`);
  }
  if (i % 500 === 0) console.log(`${i} of ${hours.length}`);
  await new Promise((resolve) => setTimeout(resolve, 100));
}
console.log(`finished; ${failed} hours could not be downloaded`);
