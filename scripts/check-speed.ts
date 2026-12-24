// Part of `npm run check`: how long a returning parent waits for an answer on a mid-range phone with 4G.
import { cp, mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, devices } from "@playwright/test";
import { buildSample } from "../shared/samples";
import { houstonDate, houstonToUtc } from "../src/lib/time";
import { serveSite } from "./site";

const limitMs = 2500;
const port = 4174;
const today = houstonDate(new Date());
const morning = houstonToUtc(today, 6, 45);

const folder = await mkdtemp(join(tmpdir(), "airaware-speed-"));
await cp("out", folder, { recursive: true });
await mkdir(join(folder, "data"), { recursive: true });
await writeFile(join(folder, "data", "airaware.json"), JSON.stringify(buildSample("orange-ozone-day", today, morning)));
// GitHub Pages lets a browser reuse files for ten minutes.
const server = serveSite(folder, port, { "Cache-Control": "max-age=600" });
const browser = await chromium.launch();
const url = `http://127.0.0.1:${port}/en/`;

async function measure() {
  const context = await browser.newContext({ ...devices["Pixel 5"] });
  const first = await context.newPage();
  await first.clock.setFixedTime(new Date(morning));
  await first.goto(url);
  for (const value of ["central", "sports", "16"]) await first.locator(`input[value="${value}"]`).click();
  await first.locator("[data-answer]").waitFor();
  await first.close();

  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(morning));
  const session = await context.newCDPSession(page);
  // A mid-range phone: processor four times slower, 4G at 9 Mbit/s down with a 170 ms round trip.
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await session.send("Network.emulateNetworkConditions", { offline: false, latency: 170, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 });
  await page.goto(url, { waitUntil: "commit" });
  const handle = await page.waitForFunction(() => document.querySelector("[data-answer]") && performance.now(), null, { polling: "raf" });
  const ms = (await handle.jsonValue()) as number;
  await context.close();
  return ms;
}

const runs = [await measure(), await measure(), await measure()].sort((a, b) => a - b);
await browser.close();
server.close();
await rm(folder, { recursive: true });

const middle = runs[1]!;
console.log(`Returning visit to visible answer: ${(middle / 1000).toFixed(2)} s (middle of three), limit ${limitMs / 1000} s`);
if (middle > limitMs) {
  console.error("Too slow.");
  process.exit(1);
}
