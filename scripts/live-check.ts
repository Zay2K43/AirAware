// Usage: npm run live-check -- <folder for the records>
// Loads the live site the way a visitor would and adds one row to this month's file.
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import config from "../config/collector.json" with { type: "json" };
import { createDownload } from "../collector/download";
import { parseAirData, type AirData } from "../shared/data-format";
import { settings } from "../shared/settings";
import { getAnswer } from "../src/engine/answer";
import { rules } from "../src/lib/rules";
import { checkLive, csvHeader, csvRow, summarizeChecks } from "./live-lib";

const folder = process.argv[2] ?? "live-records";
const now = new Date().toISOString();

async function load(): Promise<AirData | null> {
  try {
    // The page is a web page, which the data downloader refuses, so it is fetched directly.
    const page = await fetch(new URL("../en/", config.liveData), { signal: AbortSignal.timeout(20_000) });
    if (!page.ok || !(await page.text()).includes("AirAware")) return null;
    const result = parseAirData(JSON.parse(await createDownload()(config.liveData)));
    return result.ok ? result.data : null;
  } catch {
    return null;
  }
}

const check = checkLive(await load(), now, (data, choices) => getAnswer(data, choices, now, rules, settings));
await mkdir(folder, { recursive: true });
const file = `${folder}/${now.slice(0, 7)}.csv`;
const before = await readFile(file, "utf8").catch(() => `${csvHeader}\n`);
await writeFile(file, `${before}${csvRow(now, check)}\n`);
console.log(check.pass ? "pass" : "FAIL", check.reason);

// On Mondays, the week just ended. It may reach back into last month's file.
if (new Date(now).getUTCDay() === 1) {
  const months = new Set([new Date(Date.parse(now) - 7 * 24 * 3_600_000).toISOString().slice(0, 7), now.slice(0, 7)]);
  const files = await Promise.all([...months].map((month) => readFile(`${folder}/${month}.csv`, "utf8").catch(() => "")));
  const summary = summarizeChecks(files.join("\n"), now);
  await writeFile(`${folder}/summary-${now.slice(0, 10)}.md`, summary);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summary);
}
