// The only file that uses the browser's local storage. Nothing here ever leaves the device.
import * as z from "zod/mini";
import { areas } from "../../shared/areas";
import type { Choices } from "../../shared/choices";
import { activityIds, settings } from "../../shared/settings";
import { languages, type Language } from "./language";

export const storageKey = "airaware.v1";
export type Saved = Partial<Choices & { language: Language }>;

const { first, last } = settings.allowedHours;
const fields = {
  areaId: z.enum(areas.map((area) => area.id)),
  activityId: z.enum(activityIds),
  startHour: z.union([z.literal("flexible"), z.int().check(z.gte(first), z.lt(last))]),
  language: z.enum(languages),
};

/** What was saved before. Anything missing or no longer valid is left out, never guessed. */
export function readSaved(): Saved {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
    if (typeof stored !== "object" || stored === null) return {};
    const saved: Record<string, unknown> = {};
    for (const [name, field] of Object.entries(fields)) {
      const result = field.safeParse((stored as Record<string, unknown>)[name]);
      if (result.success) saved[name] = result.data;
    }
    return saved as Saved;
  } catch {
    return {};
  }
}

export function save(changes: Saved): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ ...readSaved(), ...changes }));
  } catch {
    // Blocked or full storage: the app simply doesn't remember.
  }
}
