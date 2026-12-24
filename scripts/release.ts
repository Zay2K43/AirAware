// Reads the files the family lock looks at.
import { readFile } from "node:fs/promises";
import en from "../messages/en.json";
import es from "../messages/es.json";
import { areas } from "../shared/areas";
import { settings } from "../shared/settings";
import { rules } from "../src/lib/rules";
import { rejectedSchema, type Release } from "./approvals-lib";
import type { Spanish } from "./spanish-lib";

export async function currentRelease(): Promise<Release> {
  const rejected = rejectedSchema.parse(JSON.parse(await readFile("config/review-rejections.json", "utf8")));
  return { rules, settings, areas, en, es: es as Spanish, rejected };
}
