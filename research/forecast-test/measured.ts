// The saved readings, arranged for scoring.
import { houstonDate, houstonHour } from "../../src/lib/time";
import type { Reading } from "./lib";
import type { Measured } from "./score";

export function readReadings(csv: string): Reading[] {
  return csv
    .trim()
    .split("\n")
    .slice(1)
    .map((line) => {
      const [at, monitor, ppb, flag] = line.split(",");
      return { at: at!, monitor: monitor!, ppb: ppb ? Number(ppb) : null, flag: flag as Reading["flag"] };
    });
}

/** Missing and impossible readings are left out, never filled in. */
export function measuredByDay(readings: Reading[]): Measured {
  const found: Measured = new Map();
  for (const { at, monitor, ppb } of readings) {
    if (ppb === null) continue;
    const days = found.get(monitor) ?? new Map<string, Map<number, number>>();
    const day = houstonDate(at);
    found.set(monitor, days.set(day, (days.get(day) ?? new Map<number, number>()).set(houstonHour(at), ppb)));
  }
  return found;
}
