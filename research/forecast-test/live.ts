// Step 11.3: the same score, on what AirAware really published. Run: npm run score:live -- 2027-03-01 2027-03-21
// Needs the GitHub command line (gh), signed in. Stored files are kept for 90 days.
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDownload } from "../../collector/download";
import { addDays, houstonDate } from "../../src/lib/time";
import { expectedHours, hourlyUrl, pickReadings, summarize, type Reading } from "./lib";
import { measuredByDay } from "./measured";
import monitors from "./monitors.json" with { type: "json" };
import marks from "./pass-marks.json" with { type: "json" };
import { forecastAt645, requireAgreed, score, summaryMarkdown, type Forecasts } from "./score";

requireAgreed(marks.status);
const [from, to] = process.argv.slice(2);
if (!from || !to || from > to) throw new Error("Give the first and last day, for example: npm run score:live -- 2027-03-01 2027-03-21");
// Files published before this day stored NOAA hours one hour late.
if (from < "2026-12-25") throw new Error("Stored files can be scored from 2026-12-25 on.");

const repo = "Zay2K43/AirAware";
const gh = (args: string[]) => execFileSync("gh", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const list = gh(["api", "--paginate", `repos/${repo}/actions/artifacts?per_page=100`, "--jq", ".artifacts[] | select(.expired | not) | [.name, .workflow_run.id] | @tsv"]);
const folder = await mkdtemp(join(tmpdir(), "airaware-live-"));

const files = [];
for (const line of list.trim().split("\n")) {
  const [name, id] = line.split("\t") as [string, string];
  const stamp = /^airaware-(\d{4}-\d{2}-\d{2})T(\d{2})(\d{2})Z$/.exec(name);
  if (!stamp) continue;
  const day = houstonDate(`${stamp[1]}T${stamp[2]}:${stamp[3]}:00Z`);
  if (day < addDays(from, -1) || day > to) continue;
  gh(["run", "download", id, "-R", repo, "-n", name, "-D", join(folder, name)]);
  try {
    files.push(JSON.parse(await readFile(join(folder, name, "airaware.json"), "utf8")));
  } catch {
    console.log(`${name}: could not be read, so it is not used`);
  }
}

const forecasts: Forecasts = new Map();
for (let day = from; day <= to; day = addDays(day, 1)) {
  const found = forecastAt645(files, day);
  if (found) forecasts.set(day, found);
  else console.log(`${day}: nothing had been published by 6:45 am`);
}

const download = createDownload();
const hours = expectedHours(from, to);
const readings: Reading[] = [];
for (const at of hours) {
  try {
    readings.push(...pickReadings(await download(hourlyUrl(at)), monitors));
  } catch (error) {
    console.log(`${at}: ${(error as Error).message}`);
  }
}

const days = summarize(readings, monitors, hours).moderateDays;
const scores = score({ forecasts, measured: measuredByDay(readings), days, monitors, placeOf: (m) => m.area });
await writeFile(
  "research/forecast-test/LIVE-SUMMARY.md",
  `${summaryMarkdown(scores, `Live forecast test, ${from} to ${to}`)}
## Beside the 2026 archive

The live files hold the forecast at each area's point, not at each monitor. Compare these numbers
with SUMMARY.md and explain any large difference here before changing any setting.
`,
);
console.log("wrote research/forecast-test/LIVE-SUMMARY.md");
