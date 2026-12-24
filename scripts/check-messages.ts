// Part of `npm run check`: both languages match, and components take their words from the catalog.
import { readdir, readFile } from "node:fs/promises";
import en from "../messages/en.json";
import es from "../messages/es.json";
import { blanks } from "../src/lib/blanks";
import { checkCatalogs, findHardcodedText } from "./messages-lib";
import { drafts, type Spanish } from "./spanish-lib";

const errors = checkCatalogs(en, es, blanks);
for (const file of await readdir("src", { recursive: true })) {
  // The preview pages hold made-up text for reviewers and are removed from the family version.
  if (!file.endsWith(".tsx") || file.startsWith("app/preview/")) continue;
  errors.push(...findHardcodedText(`src/${file}`, await readFile(`src/${file}`, "utf8")));
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`Messages OK: ${Object.keys(en).length} in two languages.`);
const waiting = drafts(en, es as Spanish);
console.log(`Spanish drafts waiting for review: ${waiting.length}${waiting.length ? ` (${waiting.join(", ")})` : ""}`);
