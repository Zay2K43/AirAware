// Usage: npm run review:apply -- review.txt          shows what would change
//        npm run review:apply -- review.txt --save   records it
import { readFile, writeFile } from "node:fs/promises";
import en from "../messages/en.json";
import saved from "../config/clinical-reviews.json";
import { rules } from "../src/lib/rules";
import { applyClinicalReview, rejectionsIn, reviewsSchema, writeApprovals } from "./review-lib";

const [file, save] = process.argv.slice(2);
if (!file) {
  console.error("Say which file holds the pasted review.");
  process.exit(1);
}
const result = applyClinicalReview(reviewsSchema.parse(saved), rules, en, JSON.parse(await readFile(file, "utf8")));
console.log(result.changes.join("\n"));
const rejected = rejectionsIn(result.reviews);
console.log(rejected.length ? `\nRejected answers:\n${rejected.map((r) => `- ${r.answer}: ${r.comment}`).join("\n")}` : "\nNo rejected answers.");
if (save !== "--save") {
  console.log("\nNothing saved yet. Run again with --save to record this.");
  process.exit(0);
}
await writeFile("config/clinical-reviews.json", `${JSON.stringify(result.reviews, null, 2)}\n`);
await writeFile("config/review-rejections.json", `${JSON.stringify(rejected, null, 2)}\n`);
for (const [path, list] of [["rules/air.json", result.rules.air], ["rules/heat.json", result.rules.heat.rules]] as const) {
  await writeFile(path, writeApprovals(await readFile(path, "utf8"), list));
}
console.log("Saved.");
