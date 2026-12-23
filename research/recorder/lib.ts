// Small calculations used by the recorder and its report. No network here.

export function looksLikeWebPage(body: string): boolean {
  return body.trimStart().startsWith("<");
}

/** Lines for Houston's reporting area in AirNow's "|" separated file. */
export function houstonLines(file: string): string[] {
  return file.split(/\r?\n/).filter((line) => {
    const fields = line.split("|");
    return fields[7]?.startsWith("Houston") && fields[8] === "TX";
  });
}

/** Splits a time range (milliseconds) into windows, because NOAA returns at most 20 hours per request. */
export function timeWindows(from: number, to: number, hours: number): [number, number][] {
  const size = hours * 3_600_000;
  const windows: [number, number][] = [];
  for (let start = from; start < to; start += size) {
    windows.push([start === from ? start : start + 1, Math.min(start + size, to)]);
  }
  return windows;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function findGaps(times: string[], limitMinutes: number) {
  const sorted = [...times].sort();
  return sorted.slice(1).flatMap((to, i) => {
    const from = sorted[i];
    const minutes = Math.round((Date.parse(to) - Date.parse(from)) / 60_000);
    return minutes > limitMinutes ? [{ from, to, minutes }] : [];
  });
}

const houston = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Chicago",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** For each Houston date: the source's issue time in the last fetch made by 6:45 am. */
export function runAtMorning(rows: { fetchedAt: string; issuedAt: string }[]) {
  const result: Record<string, string> = {};
  for (const row of [...rows].sort((a, b) => a.fetchedAt.localeCompare(b.fetchedAt))) {
    const [date, clock] = houston.format(new Date(row.fetchedAt)).split(", ");
    if (clock <= "06:45") result[date] = row.issuedAt;
  }
  return result;
}
