// Usage: npm run sample -- orange-ozone-day
import { mkdir, writeFile } from "node:fs/promises";
import { buildSample, sampleNames, type SampleName } from "../shared/samples";
import { houstonDate } from "../src/lib/time";

const name = process.argv[2] as SampleName;
if (!sampleNames.includes(name)) {
  console.error(`Choose one of: ${sampleNames.join(", ")}`);
  process.exit(1);
}
const now = new Date().toISOString();
await mkdir("public/data", { recursive: true });
await writeFile("public/data/airaware.json", JSON.stringify(buildSample(name, houstonDate(now), now)));
console.log(`Wrote the made-up "${name}" to public/data/airaware.json`);
