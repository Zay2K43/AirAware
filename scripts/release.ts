// Reads the files the family lock looks at.
import { readFile } from "node:fs/promises";
import holidays from "../config/city-holidays.json";
import en from "../messages/en.json";
import pollenWords from "../messages/pollen.json";
import es from "../messages/es.json";
import { areas } from "../shared/areas";
import { settings } from "../shared/settings";
import { rules } from "../src/lib/rules";
import { launchSchema, rejectedSchema, type Release } from "./approvals-lib";
import type { Spanish } from "./spanish-lib";

export async function currentRelease(): Promise<Release> {
  const rejected = rejectedSchema.parse(JSON.parse(await readFile("config/review-rejections.json", "utf8")));
  const launch = launchSchema.parse(JSON.parse(await readFile("config/launch-checklist.json", "utf8")));
  const pollen = { words: pollenWords.status, holidays: holidays.status };
  return { rules, settings, areas, en, es: es as Spanish, rejected, launch, pollen };
}
