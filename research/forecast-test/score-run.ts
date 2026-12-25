// Step 8.3: scores the 2026 archive and writes SUMMARY.md. Run: npm run score
import { readFile, writeFile } from "node:fs/promises";
import { expectedHours, summarize } from "./lib";
import monitors from "./monitors.json" with { type: "json" };
import marks from "./pass-marks.json" with { type: "json" };
import { parseForecast, requireAgreed, score, summaryMarkdown } from "./score";
import { measuredByDay, readReadings } from "./measured";

requireAgreed(marks.status);

const readings = readReadings(await readFile("research/forecast-test/data/ozone-2026.csv", "utf8"));
const forecasts = parseForecast(await readFile("research/forecast-test/noaa-2026.csv", "utf8"));
// Only days that reached Moderate or worse are scored.
const days = summarize(readings, monitors, expectedHours("2026-03-01", "2026-11-30")).moderateDays;
const scores = score({ forecasts, measured: measuredByDay(readings), days, monitors, placeOf: (m) => m.id });
await writeFile("research/forecast-test/SUMMARY.md", summaryMarkdown(scores, "Forecast test, March to November 2026"));
console.log("wrote research/forecast-test/SUMMARY.md");
