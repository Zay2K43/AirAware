// Part of `npm run check`: every rule table that exists is complete and unambiguous.
import { readdir, readFile } from "node:fs/promises";
import messages from "../messages/en.json";
import actions from "../rules/actions.json";
// Loading these two checks them: a bad settings or areas file stops the check here.
import "../shared/areas";
import "../shared/settings";
import { categories } from "../shared/data-format";
import { heatTableSchema, strictnessSchema } from "../shared/rules";
import { checkTable } from "./rules-lib";

/** The levels each table has to cover. */
const levels: Record<string, readonly string[]> = {
  "air.json": categories,
  "heat.json": ["low", "moderate", "high", "extreme"],
};

strictnessSchema.parse(actions);
heatTableSchema.parse(JSON.parse(await readFile("rules/heat.json", "utf8")));
const errors: string[] = [];
for (const file of await readdir("rules")) {
  if (!file.endsWith(".json") || file === "actions.json") continue;
  if (!levels[file]) errors.push(`${file}: unknown rule table`);
  else errors.push(...checkTable(file, JSON.parse(await readFile(`rules/${file}`, "utf8")), levels[file], messages));
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("Rule tables OK.");
