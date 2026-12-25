// A repeating calendar entry, made on the phone. It holds a title and the app's address, nothing else.
import { addDays, houstonDate } from "./time";

export const weekdays = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"] as const;
export type Weekday = (typeof weekdays)[number];

/** Houston's clock rules, so the reminder stays at the same local time all year. */
const zone = [
  "BEGIN:VTIMEZONE",
  "TZID:America/Chicago",
  "BEGIN:DAYLIGHT",
  "DTSTART:20070311T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU",
  "TZOFFSETFROM:-0600",
  "TZOFFSETTO:-0500",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "DTSTART:20071104T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU",
  "TZOFFSETFROM:-0500",
  "TZOFFSETTO:-0600",
  "END:STANDARD",
  "END:VTIMEZONE",
];

/** Calendar lines are at most 75 characters; a longer one carries on after a space. */
const fold = (line: string) => line.match(/.{1,74}/g)!.join("\r\n ");

const title = "Check AirAware";

export function reminderFile({ days, time, link, now }: { days: Weekday[]; time: string; link: string; now: string }): string {
  let first = houstonDate(now);
  while (!days.includes(weekdays[new Date(`${first}T12:00:00Z`).getUTCDay()]!)) first = addDays(first, 1);
  const plain = (text: string) => text.replace(/[-:]/g, "");
  const chosen = weekdays.filter((day) => days.includes(day));

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//AirAware//Reminder//EN",
    ...zone,
    "BEGIN:VEVENT",
    `UID:airaware-${chosen.join("")}-${plain(time)}@airaware`,
    `DTSTAMP:${plain(now).slice(0, 15)}Z`,
    `DTSTART;TZID=America/Chicago:${plain(first)}T${plain(time)}00`,
    "DURATION:PT5M",
    `RRULE:FREQ=WEEKLY;BYDAY=${chosen.join(",")}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${link}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${title}`,
    "TRIGGER:PT0S",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map((line) => (line ? fold(line) : line))
    .join("\r\n");
}
