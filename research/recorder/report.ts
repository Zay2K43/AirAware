// Usage: npm run recorder:report -- <folder of downloaded runs>
import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { findGaps, houstonLines, median, runAtMorning } from "./lib";
import type { LogRow } from "./record";

const folder = process.argv[2] ?? "recorder-runs";
const files = await readdir(folder, { recursive: true });
const runs = files.filter((f) => f.endsWith("log.json")).map((f) => dirname(join(folder, f)));
if (runs.length === 0) throw new Error(`No runs found in ${folder}`);

const rows: LogRow[] = [];
const houstonNames = new Set<string>();
let latestHouston: string[] = [];
let latestAirnow = "";
const wbgt: Record<string, { runs: number; withValues: number }> = {};
const hoursAhead: Record<string, number[]> = {};

const read = (run: string, name: string) => readFile(join(run, name), "utf8").catch(() => null);

for (const run of runs) {
  const log: LogRow[] = JSON.parse((await read(run, "log.json"))!);
  rows.push(...log);
  const airnow = await read(run, "reportingarea.dat");
  if (airnow) {
    const lines = houstonLines(airnow);
    lines.forEach((line) => houstonNames.add(line.split("|")[7]));
    if (log[0].fetchedAt > latestAirnow) {
      latestAirnow = log[0].fetchedAt;
      latestHouston = lines;
    }
  }
  for (const row of log.filter((r) => r.ok && r.source.startsWith("nws-"))) {
    const grid = JSON.parse((await read(run, `${row.source}.json`))!);
    const entry = (wbgt[row.source.slice(4)] ??= { runs: 0, withValues: 0 });
    entry.runs += 1;
    const values: { value: number | null }[] = grid.wetBulbGlobeTemperature?.values ?? [];
    if (values.some((v) => v.value !== null)) entry.withValues += 1;
  }
  for (const source of ["noaaOzone", "noaaPm25"]) {
    const text = await read(run, `${source}.json`);
    const row = log.find((r) => r.source === source);
    if (text && row) {
      const end = JSON.parse(text).timeInfo.timeExtent[1];
      (hoursAhead[source] ??= []).push(Math.round((end - Date.parse(row.fetchedAt)) / 3_600_000));
    }
  }
}

console.log(`Runs read: ${runs.length}\n\n## Sources`);
for (const source of [...new Set(rows.map((r) => r.source))]) {
  const mine = rows.filter((r) => r.source === source);
  const ok = mine.filter((r) => r.ok);
  const delay = median(ok.filter((r) => r.issuedAt).map((r) => (Date.parse(r.fetchedAt) - Date.parse(r.issuedAt!)) / 3_600_000));
  console.log(
    `- ${source}: ${ok.length}/${mine.length} succeeded (${((100 * ok.length) / mine.length).toFixed(1)}%)` +
      (delay === null ? "" : `, usual age when fetched ${delay.toFixed(1)} h`),
  );
}

const gaps = findGaps(rows.filter((r) => r.source === "airnow").map((r) => r.fetchedAt), 90);
console.log(`\n## Gaps over 90 minutes\n${gaps.map((g) => `- ${g.from} to ${g.to} (${g.minutes} min)`).join("\n") || "- none"}`);
console.log(`\n## Houston in the AirNow file\nNames: ${[...houstonNames].join(", ")}\n\n\`\`\`\n${latestHouston.join("\n")}\n\`\`\``);
console.log("\n## WBGT (runs with real values)");
for (const [area, e] of Object.entries(wbgt)) console.log(`- ${area}: ${e.withValues}/${e.runs}`);
console.log("\n## NOAA run available at 6:45 am Houston time");
for (const source of ["noaaOzone", "noaaPm25"]) {
  const seen = rows.filter((r) => r.source === source && r.ok && r.issuedAt) as { fetchedAt: string; issuedAt: string }[];
  for (const [date, issued] of Object.entries(runAtMorning(seen))) console.log(`- ${date} ${source}: issued ${issued}`);
}
console.log("\n## Hours ahead NOAA covered");
for (const [source, hours] of Object.entries(hoursAhead)) {
  console.log(`- ${source}: ${Math.min(...hours)} to ${Math.max(...hours)}, usual ${median(hours)}`);
}
