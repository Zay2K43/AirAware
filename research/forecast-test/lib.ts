// Research only (step 8.1). Pure functions: no network, no files.
import { houstonDate, houstonToUtc, addDays } from "../../src/lib/time";

export type Monitor = { id: string; name: string; area: string };
export type Reading = { at: string; monitor: string; ppb: number | null; flag: "" | "missing" | "impossible" };

const hourMs = 3_600_000;

export function hourlyUrl(at: string): string {
  const stamp = at.slice(0, 13).replace(/[-T]/g, "");
  return `https://files.airnowtech.org/airnow/${stamp.slice(0, 4)}/${stamp.slice(0, 8)}/HourlyData_${stamp}.dat`;
}

/** The lines we want from one file. Fields: date, GMT time, station, name, offset, parameter, units, value, source. */
export function pickReadings(file: string, monitors: Monitor[]): Reading[] {
  const wanted = new Set(monitors.map((m) => m.id));
  return file.split(/\r?\n/).flatMap((line) => {
    const [date, time, id, , , parameter, , value] = line.split("|");
    if (parameter !== "OZONE" || !wanted.has(id!)) return [];
    const [month, day, year] = date!.split("/");
    const at = new Date(`20${year}-${month}-${day}T${time}:00Z`).toISOString();
    const number = value?.trim() ? Number(value) : Number.NaN;
    const flag = Number.isNaN(number) ? "missing" : number < 0 || number > 500 ? "impossible" : "";
    return [{ at, monitor: id!, ppb: flag ? null : number, flag } as Reading];
  });
}

/** Every hour of these Houston days, in UTC. */
export function expectedHours(first: string, last: string): string[] {
  const end = Date.parse(houstonToUtc(addDays(last, 1), 0));
  const hours = [];
  for (let at = Date.parse(houstonToUtc(first, 0)); at < end; at += hourMs) hours.push(new Date(at).toISOString());
  return hours;
}

export function summarize(readings: Reading[], monitors: Monitor[], hours: string[]) {
  const moderate = new Set<string>();
  const perMonitor = monitors.map((monitor) => {
    const values = new Map(readings.filter((r) => r.monitor === monitor.id && r.ppb !== null).map((r) => [r.at, r.ppb!]));
    const days = new Set<string>();
    // 8-hour averages starting at each hour of the day, with at least 6 of the 8 hours present.
    for (const start of hours) {
      const window = Array.from({ length: 8 }, (_, i) => values.get(new Date(Date.parse(start) + i * hourMs).toISOString())).filter((v) => v !== undefined);
      if (window.length >= 6 && window.reduce((a, b) => a + b, 0) / window.length >= 55) days.add(houstonDate(start));
    }
    for (const day of days) moderate.add(day);
    const received = hours.filter((h) => values.has(h)).length;
    return { ...monitor, expected: hours.length, received, missing: hours.length - received, moderateDays: [...days].sort() };
  });
  return { monitors: perMonitor, moderateDays: [...moderate].sort() };
}
