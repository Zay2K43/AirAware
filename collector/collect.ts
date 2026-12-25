// npm run collect: read every source and write public/data/airaware.json.
import { appendFile, mkdir, writeFile } from "node:fs/promises";
import config from "../config/collector.json" with { type: "json" };
import { buildData } from "./build";
import { carryOver, previousFrom } from "./carry";
import { createDownload } from "./download";
import { breakFor } from "./practice";
import { sources } from "./sources";
import { airNowFile } from "./sources/airnow";
import { summarize } from "./summary";
import { writeDataFile } from "./write";

const log = (line: string) => console.log(line);
const fetchText = breakFor(process.env.PRACTICE_BREAK, createDownload());
// AirNow's own file is kept as it was read, so the daily audit can compare what was published with it.
let airNowText: string | undefined;
const download = async (url: string) => {
  const text = await fetchText(url);
  if (url === airNowFile) airNowText = text;
  return text;
};
const previous = await previousFrom(download, config.liveData);
if (!previous) log("The live data file could not be used: nothing to fall back on.");
const now = new Date().toISOString();
const built = await buildData(sources, { now, download, log });
const data = carryOver(built.data, previous, now);

// On GitHub this appears on the run's page.
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summarize(data, data.generatedAt));

if (!built.anyRead && !previous) {
  log("Nothing could be read. The old file is left as it was.");
  process.exit(1);
}
await writeDataFile("public/data/airaware.json", data);
// A rehearsal of an unreadable file: publishing must refuse it and keep what is live.
if (process.env.PRACTICE_BREAK === "invalid-file") await writeFile("public/data/airaware.json", "{ broken on purpose for practice");
if (airNowText !== undefined) {
  await mkdir("collector/state", { recursive: true });
  await writeFile("collector/state/reportingarea.dat", airNowText);
}
log(`wrote public/data/airaware.json: ${Object.entries(data.sources).map(([id, s]) => `${id} ${s.status}`).join(", ")}`);
