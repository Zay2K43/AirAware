// Part of `npm run check`, after the build: no forbidden word reaches a family.
import { readdir, readFile } from "node:fs/promises";
import en from "../messages/en.json";
import es from "../messages/es.json";
import blocked from "./wording/blocked-words.json";
import exceptions from "./wording/exceptions.json";
import { findBlocked, gradeLevel, pageProblems, pageText, validateExceptions, type Exception } from "./wording-lib";

const spanish = Object.fromEntries(Object.entries(es).map(([key, message]) => [key, message.text]));

const allowed = exceptions as Exception[];
const errors = validateExceptions(allowed);

const catalogs = { en: Object.entries(en), es: Object.entries(es).map(([key, m]) => [key, m.text]) };
for (const language of ["en", "es"] as const) {
  for (const [key, text] of catalogs[language]) {
    for (const word of findBlocked(text, blocked[language])) {
      if (!allowed.some((e) => e.key === key && e.word === word)) errors.push(`"${word}" (${language}) in message ${key}`);
    }
  }
}

// Pages hold both languages in places, so every list applies to every page.
const everyWord = [...blocked.en, ...blocked.es];
for (const file of await readdir("out", { recursive: true })) {
  if (!file.endsWith(".html")) continue;
  const text = pageText(await readFile(`out/${file}`, "utf8"));
  for (const word of pageProblems(text, everyWord, allowed, file.startsWith("es") ? spanish : en)) errors.push(`"${word}" on page ${file}`);
}

for (const [key, text] of catalogs.en) {
  const grade = gradeLevel(text);
  // Very short labels score unreliably, so only real sentences are rated.
  if (grade > 6 && text.split(" ").length >= 6) console.warn(`Warning: ${key} reads at about grade ${grade.toFixed(1)}`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("Wording OK.");
