// Usage: npm run spanish:apply -- review.txt          shows the changes
//        npm run spanish:apply -- review.txt --save   writes them
import { readFile, writeFile } from "node:fs/promises";
import en from "../messages/en.json";
import es from "../messages/es.json";
import { applyReview, drafts, type Spanish } from "./spanish-lib";

const [file, save] = process.argv.slice(2);
if (!file) {
  console.error("Say which file holds the pasted review.");
  process.exit(1);
}
const { result, changes } = applyReview(en, es as Spanish, JSON.parse(await readFile(file, "utf8")));
console.log(changes.join("\n") || "Nothing to change.");
if (save === "--save") {
  await writeFile("messages/es.json", `${JSON.stringify(result, null, 2)}\n`);
  console.log(`Saved. ${drafts(en, result).length} messages are still drafts.`);
} else {
  console.log("Nothing saved yet. Run again with --save to write these changes.");
}
