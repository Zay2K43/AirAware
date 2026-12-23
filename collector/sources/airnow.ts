// AirNow's daily file: the official air category. Nothing is worked out here, only copied.
import type { Category, Forecast, Pollutant, Reading } from "../../shared/data-format";
import { houstonDate, houstonToUtc } from "../../src/lib/time";
import type { Part, Source } from "../types";

export const airNowFile = "https://files.airnowtech.org/airnow/today/reportingarea.dat";
export const reportingArea = "Houston-Galveston-Brazoria";

const categoryNames: Record<string, Category> = {
  Good: "good",
  Moderate: "moderate",
  "Unhealthy for Sensitive Groups": "usg",
  Unhealthy: "unhealthy",
  "Very Unhealthy": "veryUnhealthy",
  Hazardous: "hazardous",
};
const pollutantNames: Record<string, Pollutant> = { OZONE: "ozone", "PM2.5": "pm25", PM10: "pm10", NO2: "no2", CO: "co", SO2: "so2" };

const known = <T>(names: Record<string, T>, value: string, what: string): T => {
  if (!Object.hasOwn(names, value)) throw new Error(`unknown ${what}: ${value}`);
  return names[value]!;
};

function isoDate(text: string): string {
  const match = /^(\d{2})\/(\d{2})\/(\d{2})$/.exec(text);
  if (!match) throw new Error(`unreadable date: ${text}`);
  return `20${match[3]}-${match[1]}-${match[2]}`;
}

function number(text: string): number | null {
  if (!text) return null;
  if (!/^\d+$/.test(text)) throw new Error(`unreadable AQI: ${text}`);
  return Number(text);
}

const zoneName = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", timeZoneName: "short" });
const zoneOf = (iso: string) => zoneName.formatToParts(new Date(iso)).find((p) => p.type === "timeZoneName")!.value;

/** The UTC instant for a local clock time and its CST or CDT label. */
function toUtc(date: string, time: string, zone: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) throw new Error(`unreadable time: ${time}`);
  const guess = Date.parse(houstonToUtc(date, Number(match[1]), Number(match[2])));
  // When clocks go back one clock time happens twice, and only the label says which.
  for (const shift of [0, 3_600_000, -3_600_000]) {
    const iso = new Date(guess + shift).toISOString();
    if (zoneOf(iso) === zone && houstonDate(iso) === date) return iso;
  }
  throw new Error(`unexpected time zone: ${zone}`);
}

export function parseAirNow(file: string, now: string): Part {
  const lines = file.split(/\r?\n/).filter((line) => line.includes(`|${reportingArea}|`));
  if (!lines.length) throw new Error("no lines for Houston's reporting area");

  const today = houstonDate(now);
  const tomorrow = houstonDate(new Date(Date.parse(houstonToUtc(today, 12)) + 24 * 3_600_000).toISOString());
  const forecasts: Forecast[] = [];
  const newest = new Map<Pollutant, Reading>();
  const credits = { F: new Set<string>(), O: new Set<string>() };

  for (const line of lines) {
    const f = line.split("|");
    if (f.length !== 17) throw new Error("malformed line");
    const [issued, valid, time, zone, , type, primary, area, state, , , name, aqi, category, , , credit] = f as string[];
    if (area !== reportingArea || state !== "TX") continue;
    if (type !== "F" && type !== "O") continue;
    const entry = {
      pollutant: known(pollutantNames, name!, "pollutant"),
      category: known(categoryNames, category!, "category"),
      aqi: number(aqi!) as Forecast["aqi"],
    };
    if (type === "O") {
      const observedAt = toUtc(isoDate(valid!), time!, zone!);
      const before = newest.get(entry.pollutant);
      if (!before || observedAt > before.observedAt) newest.set(entry.pollutant, { observedAt, ...entry });
    } else {
      const validDate = isoDate(valid!);
      if (validDate !== today && validDate !== tomorrow) continue;
      forecasts.push({ validDate, issuedDate: isoDate(issued!), ...entry, isPrimary: primary === "Y" });
    }
    if (credit) credits[type].add(credit);
  }

  const readings = [...newest.values()];
  const creditFor = (type: "F" | "O") => [...credits[type], "EPA AirNow"].join(", ");
  const info = { issuedAt: null, validFrom: null, validTo: null, note: null };
  return {
    info: {
      ...(forecasts.length && {
        airnowForecast: { ...info, issuedDate: forecasts.map((f) => f.issuedDate).sort().at(-1)!, credit: creditFor("F") },
      }),
      ...(readings.length && { airnowReading: { ...info, issuedDate: null, credit: creditFor("O") } }),
    },
    forecasts,
    readings,
  };
}

export const airnow: Source = {
  id: "airnow",
  statuses: ["airnowForecast", "airnowReading"],
  credit: "EPA AirNow",
  read: async ({ download, now }) => parseAirNow(await download(airNowFile), now),
};
