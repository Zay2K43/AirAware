// npm run collect: read every source and write public/data/airaware.json.
import { buildData } from "./build";
import { createDownload } from "./download";
import { sources } from "./sources";
import { writeDataFile } from "./write";

const log = (line: string) => console.log(line);
const { data, anyRead } = await buildData(sources, { now: new Date().toISOString(), download: createDownload(), log });

if (!anyRead) {
  log("Nothing could be read. The old file is left as it was.");
  process.exit(1);
}
await writeDataFile("public/data/airaware.json", data);
log(`wrote public/data/airaware.json: ${Object.entries(data.sources).map(([id, s]) => `${id} ${s.status}`).join(", ")}`);
