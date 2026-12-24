// Writes REPORT.md from the downloaded readings.
import { readFile, writeFile } from "node:fs/promises";
import { expectedHours, summarize, type Reading } from "./lib";
import monitors from "./monitors.json" with { type: "json" };

const csv = await readFile("research/forecast-test/data/ozone-2026.csv", "utf8");
const readings = csv
  .trim()
  .split("\n")
  .slice(1)
  .map((line): Reading => {
    const [at, monitor, ppb, flag] = line.split(",");
    return { at: at!, monitor: monitor!, ppb: ppb ? Number(ppb) : null, flag: flag as Reading["flag"] };
  });

const result = summarize(readings, monitors, expectedHours("2026-03-01", "2026-11-30"));
const months = ["03", "04", "05", "06", "07", "08", "09", "10", "11"];
const inMonth = (days: string[], month: string) => days.filter((d) => d.slice(5, 7) === month).length;

await writeFile(
  "research/forecast-test/REPORT.md",
  [
    "# 2026 ozone readings (preliminary AirNow data)",
    "",
    "March 1 to November 30, 2026, Houston days. A day counts as **Moderate or worse** when an 8-hour average starting in that day (at least 6 hours present) reached 55 ppb or more at a chosen monitor. Missing and impossible readings are marked and never filled in.",
    "",
    "| Area | Monitor | Hours expected | Received | Missing |",
    "| --- | --- | --- | --- | --- |",
    ...result.monitors.map((m) => `| ${m.area} | ${m.name} | ${m.expected} | ${m.received} | ${m.missing} |`),
    "",
    "## Moderate-or-worse days per month",
    "",
    `| Monitor | ${["Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"].join(" | ")} | Total |`,
    `| --- |${" --- |".repeat(10)}`,
    ...result.monitors.map((m) => `| ${m.name} | ${months.map((x) => inMonth(m.moderateDays, x)).join(" | ")} | ${m.moderateDays.length} |`),
    `| **Any monitor** | ${months.map((x) => inMonth(result.moderateDays, x)).join(" | ")} | ${result.moderateDays.length} |`,
    "",
  ].join("\n"),
);
console.log("wrote research/forecast-test/REPORT.md");
