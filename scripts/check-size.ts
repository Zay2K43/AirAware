// Part of `npm run check`, after the build: what a parent's phone downloads, compressed.
import { readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { buildSample, sampleNames } from "../shared/samples";
import { overBudget, pageFiles } from "./size-lib";

const base = process.env.PAGES_BASE_PATH ?? "";
const files = pageFiles(await readFile("out/en/index.html", "utf8"));
if (!files.length) throw new Error("Found no scripts or styles in out/en/index.html.");
let code = 0;
for (const file of files) code += gzipSync(await readFile(`out${file.slice(base.length)}`)).length;

// The largest of the made-up days, each of which has every hour and every area filled in.
const data = Math.max(...sampleNames.map((name) => gzipSync(JSON.stringify(buildSample(name, "2027-04-12"))).length));

const sizes = [
  { name: "App code (scripts and styles)", bytes: code, limit: 200 * 1024 },
  { name: "Data file", bytes: data, limit: 50 * 1024 },
];
for (const { name, bytes, limit } of sizes) console.log(`${name}: ${(bytes / 1024).toFixed(1)} KB compressed, limit ${limit / 1024} KB`);
const problems = overBudget(sizes);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
