// Usage: npm run review:pack. Takes a picture of each answer in the real app and makes the PDF.
import { spawnSync } from "node:child_process";
import { copyFile, mkdir, readFile, rm } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { buildSample } from "../shared/samples";
import { rules } from "../src/lib/rules";
import { reviewDay, reviewItems } from "./review-lib";
import { serveSite } from "./site";

const en = JSON.parse(await readFile("messages/en.json", "utf8")) as Record<string, string>;
const made = "preview/clinical-review";
await rm(`public/${made}`, { recursive: true, force: true });

// The pictures come from a build without a base path, served here.
const env = { ...process.env, NEXT_PUBLIC_BASE_PATH: "", BUILD_KIND: "test" };
if (spawnSync("npx", ["next", "build"], { stdio: "inherit", env }).status !== 0) process.exit(1);
for (const folder of [`public/${made}/img`, `out/${made}/img`]) await mkdir(folder, { recursive: true });

const server = serveSite("out", 4175);
const site = "http://127.0.0.1:4175";
const browser = await chromium.launch();
const items = reviewItems(rules, en).filter((item) => item.case);
for (const item of items) {
  const { sample, changes, now, choices } = item.case!;
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await page.clock.setFixedTime(new Date(now));
  await page.route("**/data/airaware.json", (route) => route.fulfill({ json: buildSample(sample, reviewDay, now, changes) }));
  await page.goto(`${site}/en/`);
  await page.waitForLoadState("networkidle");
  // With no current data there are no questions to answer.
  if (await page.locator('input[value="central"]').count()) {
    for (const value of [choices.areaId, choices.activityId, String(choices.startHour)]) await page.locator(`input[value="${value}"]`).click();
  }
  await page.locator("main").screenshot({ path: `public/${made}/img/${item.id}.png` });
  await copyFile(`public/${made}/img/${item.id}.png`, `out/${made}/img/${item.id}.png`);
  await page.close();
}

const page = await browser.newPage();
await page.goto(`${site}/${made}/`);
await page.waitForFunction(() => [...document.images].every((image) => image.complete && image.naturalWidth > 0));
await page.pdf({ path: `public/${made}/review.pdf`, format: "Letter", printBackground: true, margin: { top: "12mm", bottom: "12mm", left: "10mm", right: "10mm" } });
await copyFile(`public/${made}/review.pdf`, `out/${made}/review.pdf`);
await browser.close();
server.close();
console.log(`Made ${items.length} pictures and review.pdf in public/${made}/`);
if (items.length < 30) process.exit(1);
