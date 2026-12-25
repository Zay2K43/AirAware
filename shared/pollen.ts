// Pollen and mold counts: built, and switched off. Made-up numbers only until the City agrees in writing.
// Kept apart from data-format.ts on purpose: the advice engine reads that format, so it can never see these.
import * as z from "zod/mini";

export const pollenKinds = ["tree", "grass", "weed", "mold"] as const;
export const pollenLabels = ["low", "medium", "heavy", "extremelyHeavy"] as const;

const count = z.object({ count: z.int().check(z.gte(0)), label: z.enum(pollenLabels) });
const counts = z.object({ sampleDate: z.iso.date(), credit: z.string(), tree: count, grass: count, weed: count, mold: count });
const status = z.enum(["ok", "failed", "not_expected"]);
const inFile = z.object({ pollen: counts, sources: z.object({ pollen: z.object({ status }) }) });

export type PollenCounts = z.infer<typeof counts>;
export type PollenStatus = z.infer<typeof status>;

const dayNumber = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();
const working = (date: string, holidays: string[]) => ![0, 6].includes(dayNumber(date)) && !holidays.includes(date);
const dayBefore = (date: string) => new Date(Date.parse(`${date}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

/** Whether today's count is there, is not due (weekend or holiday), or is missing. */
export function pollenStatus(today: string, sampleDate: string | null, holidays: string[]): PollenStatus {
  if (!working(today, holidays)) return "not_expected";
  return sampleDate === today ? "ok" : "failed";
}

/** Older than the last day a count was expected. */
export function countTooOld(sampleDate: string, today: string, holidays: string[]): boolean {
  let expected = today;
  while (!working(expected, holidays)) expected = dayBefore(expected);
  return sampleDate < expected;
}

/** Adds the counts to a data file. With the switch off the file is returned untouched. */
export function withPollen(file: unknown, pollen: PollenCounts, today: string, holidays: string[], enabled: boolean): unknown {
  if (!enabled) return file;
  const data = file as { sources: object };
  return { ...data, pollen, sources: { ...data.sources, pollen: { status: pollenStatus(today, pollen.sampleDate, holidays) } } };
}

/** The pollen part of a data file, or null when it has none or it can't be trusted. */
export function parsePollen(file: unknown): { counts: PollenCounts; status: PollenStatus } | null {
  const result = inFile.safeParse(file);
  return result.success ? { counts: result.data.pollen, status: result.data.sources.pollen.status } : null;
}

/** Made-up days: a normal weekday, and a Sunday that still has Friday's count. */
export function pollenSample(name: "weekday" | "weekend"): { today: string; counts: PollenCounts } {
  const sampleDate = name === "weekday" ? "2027-04-12" : "2027-04-09";
  return {
    today: name === "weekday" ? sampleDate : "2027-04-11",
    counts: {
      sampleDate,
      credit: "Made-up sample",
      tree: { count: 120, label: "medium" },
      grass: { count: 12, label: "low" },
      weed: { count: 60, label: "heavy" },
      mold: { count: 25000, label: "extremelyHeavy" },
    },
  };
}
