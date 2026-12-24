// "I ran" signals for Healthchecks.io. It emails when a signal stops arriving.
// Only the signal is sent: no data and nothing about visitors. The addresses are secrets.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseAirData, type AirData } from "../shared/data-format";
import type { SourceId } from "./types";

const checks: [name: string, variable: string, source: SourceId | null][] = [
  ["run", "HC_RUN", null],
  ["airnow-forecast", "HC_AIRNOW_FORECAST", "airnowForecast"],
  ["airnow-reading", "HC_AIRNOW_READING", "airnowReading"],
  ["heat", "HC_HEAT", "nwsHeat"],
  ["ozone", "HC_OZONE", "noaaOzone"],
  ["particles", "HC_PARTICLES", "noaaPm25"],
];

export async function sendSignals(
  data: AirData,
  env: Record<string, string | undefined>,
  send: (url: string) => Promise<void>,
  log: (line: string) => void,
): Promise<void> {
  for (const [name, variable, source] of checks) {
    if (source && data.sources[source].status !== "ok") continue;
    const url = env[variable];
    if (!url) {
      log(`${name}: no address set`);
      continue;
    }
    try {
      await send(url);
      log(`${name}: signal sent`);
    } catch {
      // Alerts never block publishing, and the address is never printed.
      log(`${name}: signal not sent`);
    }
  }
}

async function ping(url: string) {
  const response = await fetch(url, { method: "POST", signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = parseAirData(JSON.parse(await readFile(process.argv[2]!, "utf8")));
  if (result.ok) await sendSignals(result.data, process.env, ping, console.log);
}
