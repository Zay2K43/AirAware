// Every other file gets Houston times from here. Times are stored in UTC and never offset by hand.
import type { Language } from "./language";

const zone = "America/Chicago";

const parts = new Intl.DateTimeFormat("en-CA", {
  timeZone: zone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function read(time: string | Date) {
  const found = Object.fromEntries(parts.formatToParts(new Date(time)).map((p) => [p.type, p.value]));
  return { date: `${found.year}-${found.month}-${found.day}`, hour: Number(found.hour), minute: Number(found.minute) };
}

export const houstonDate = (time: string | Date) => read(time).date;
export const houstonHour = (time: string | Date) => read(time).hour;

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/** The UTC time for a clock time in Houston. Works on both sides of a clock change. */
export function houstonToUtc(date: string, hour: number, minute = 0): string {
  const wanted = Date.parse(`${date}T00:00:00Z`) + (hour * 60 + minute) * 60_000;
  let guess = wanted;
  // Compare what Houston's clock shows with what we want, and correct. Twice covers a clock change.
  for (let i = 0; i < 2; i++) {
    const shown = read(new Date(guess));
    guess += wanted - (Date.parse(`${shown.date}T00:00:00Z`) + (shown.hour * 60 + shown.minute) * 60_000);
  }
  return new Date(guess).toISOString();
}

/** "4 pm" or "12:30 pm"; "4 p. m." in Spanish. */
export function clockTime(time: string | Date, language: Language): string {
  const { hour, minute } = read(time);
  const half = hour < 12 ? "am" : "pm";
  const suffix = language === "es" ? `${half[0]}. m.` : half;
  const clock = `${hour % 12 || 12}${minute ? `:${String(minute).padStart(2, "0")}` : ""}`;
  return `${clock} ${suffix}`;
}

/** "December 23" or "23 de diciembre". */
export function dayName(date: string, language: Language): string {
  return new Intl.DateTimeFormat(language === "es" ? "es-US" : "en-US", { timeZone: "UTC", month: "long", day: "numeric" }).format(
    new Date(`${date}T12:00:00Z`),
  );
}
