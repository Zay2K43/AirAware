// Temporary research tool (step 1.3). Saves real responses from the public sources.
// Usage: npm run record -- <output folder> [--full]
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import areas from "../../config/areas.json";
import { looksLikeWebPage, timeWindows } from "./lib";

const userAgent = "AirAware (https://github.com/Zay2K43/AirAware)";
const airnowUrl = "https://files.airnowtech.org/airnow/today/reportingarea.dat";
const noaaBase = "https://mapservices.weather.noaa.gov/raster/rest/services/air_quality";
const noaaServices = { noaaOzone: "ndgd_ozone_1hr_avg_time_bc", noaaPm25: "ndgd_apm25_hr01_bc" };

const output = process.argv[2] ?? "recorder-output";
const saveFull = process.argv.includes("--full");

export type LogRow = {
  source: string;
  fetchedAt: string;
  ok: boolean;
  responseMs: number;
  bytes: number;
  issuedAt: string | null;
  error?: string;
};
const log: LogRow[] = [];

async function download(url: string): Promise<string> {
  const response = await fetch(url, { headers: { "User-Agent": userAgent }, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = await response.text();
  if (!body.trim()) throw new Error("empty response");
  if (looksLikeWebPage(body)) throw new Error("got a web page instead of data");
  return body;
}

function downloadJson(url: string) {
  return download(url).then((body) => {
    const data = JSON.parse(body);
    if (data.error) throw new Error(`service error: ${data.error.message}`);
    return { data, bytes: body.length };
  });
}

/** Runs one request group. A failure is logged and the other sources carry on. */
async function record(source: string, work: () => Promise<{ bytes: number; issuedAt: string | null }>) {
  const fetchedAt = new Date().toISOString();
  const started = Date.now();
  try {
    const result = await work();
    log.push({ source, fetchedAt, ok: true, responseMs: Date.now() - started, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    log.push({ source, fetchedAt, ok: false, responseMs: Date.now() - started, bytes: 0, issuedAt: null, error: message });
  }
}

const save = (name: string, content: string) => writeFile(join(output, name), content);

async function airnow() {
  const body = await download(airnowUrl);
  await save("reportingarea.dat", body);
  return { bytes: body.length, issuedAt: null };
}

async function weather(area: (typeof areas)[number]) {
  const point = await downloadJson(`https://api.weather.gov/points/${area.latitude},${area.longitude}`);
  const grid = await downloadJson(point.data.properties.forecastGridData);
  const all = grid.data.properties;
  const kept = Object.fromEntries(
    Object.entries(all).filter(([key]) =>
      /^(updateTime|temperature|relativeHumidity|heatIndex|apparentTemperature)$|wetBulb/i.test(key),
    ),
  );
  await save(`nws-${area.id}.json`, JSON.stringify(kept));
  if (saveFull && area.id === "central") await save("nws-central-full.json", JSON.stringify(grid.data));
  return { bytes: grid.bytes, issuedAt: new Date(all.updateTime).toISOString() };
}

async function noaa(source: string, service: string) {
  const url = `${noaaBase}/${service}/ImageServer`;
  const info = await downloadJson(`${url}?f=json`);
  const [from, to] = info.data.timeInfo.timeExtent as [number, number];
  const geometry = JSON.stringify({
    points: areas.map((area) => [area.longitude, area.latitude]),
    spatialReference: { wkid: 4326 },
  });
  const samples: { attributes: { idp_issueddate: number } }[] = [];
  let bytes = info.bytes;
  for (const [start, end] of timeWindows(from, to, 18)) {
    const query = new URLSearchParams({
      geometry,
      geometryType: "esriGeometryMultipoint",
      returnFirstValueOnly: "false",
      time: `${start},${end}`,
      outFields: "idp_validtime,idp_validendtime,idp_issueddate,idp_fcst_hour",
      f: "json",
    });
    const window = await downloadJson(`${url}/getSamples?${query}`);
    samples.push(...window.data.samples);
    bytes += window.bytes;
  }
  if (samples.length === 0) throw new Error("no samples");
  await save(`${source}.json`, JSON.stringify({ timeInfo: info.data.timeInfo, areaIds: areas.map((a) => a.id), samples }));
  const newest = Math.max(...samples.map((s) => s.attributes.idp_issueddate));
  return { bytes, issuedAt: new Date(newest).toISOString() };
}

await mkdir(output, { recursive: true });
await record("airnow", airnow);
for (const area of areas) await record(`nws-${area.id}`, () => weather(area));
for (const [source, service] of Object.entries(noaaServices)) await record(source, () => noaa(source, service));
await save("log.json", JSON.stringify(log, null, 1));
for (const row of log) console.log(row.ok ? "ok  " : "FAIL", row.source, row.bytes, "bytes", row.error ?? "");
// The run fails only if nothing at all could be read.
if (log.every((row) => !row.ok)) process.exit(1);
