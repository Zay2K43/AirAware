// The words for a better time. It never works a time out: that is the engine's job.
import type { Answer } from "../../shared/answer";
import { settings } from "../../shared/settings";
import type { Language } from "./language";
import { t } from "./messages";
import { clockTime, houstonHour, houstonToUtc } from "./time";

export function betterTimeText(lang: Language, answer: Answer, now: string): { text: string; reason: string } | null {
  const { betterTime, action, day } = answer;
  if (action === "indoors" || betterTime.type === "similar" || betterTime.type === "none") return null;
  const reason = t(lang, `panel.${betterTime.because}`);
  if (betterTime.type === "part") return { reason, text: t(lang, `panel.${betterTime.part}Part`) };
  if (betterTime.type === "morning") return { reason, text: t(lang, "panel.morning") };

  const { startsAt, endsAt } = betterTime;
  const { first, last } = settings.allowedHours;
  let firstLeft = first;
  while (firstLeft < last && houstonToUtc(day, firstLeft) < now) firstLeft++;
  const start = clockTime(startsAt, lang);
  const end = clockTime(endsAt, lang);
  // Spanish says "la 1" but "las 2", so one o'clock has its own sentence.
  const one = (time: string) => houstonHour(time) % 12 === 1;

  if (Date.parse(startsAt) <= Date.parse(houstonToUtc(day, firstLeft))) {
    return { reason, text: t(lang, one(endsAt) ? "panel.beforeOne" : "panel.before", { end }) };
  }
  if (houstonHour(endsAt) === last) {
    return { reason, text: t(lang, one(startsAt) ? "panel.afterOne" : "panel.after", { start }) };
  }
  return { reason, text: t(lang, "panel.range", { start, end }) };
}
