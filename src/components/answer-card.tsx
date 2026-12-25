import type { Answer } from "../../shared/answer";
import type { Choices } from "../../shared/choices";
import { forDay, headlineKey, reasonKey } from "@/lib/headline";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { clockTime, dayName, houstonDate, houstonToUtc } from "@/lib/time";
import { BetterTimePanel } from "./better-time-panel";
import { Card } from "./card";
import { CategoryBadge } from "./category-badge";
import { InfoIcon } from "./icons";
import { WhyAnswer } from "./why-answer";
import styles from "./answer-card.module.css";

type Props = {
  lang: Language;
  answer: Answer;
  startHour: Choices["startHour"];
  /** The current time. */
  now: string;
};

/** Missing heat matters enough to stand out. */
const heatNote = (note: string) => note === "note.noHeatData" || note === "note.someHeatMissing";

/** Displays an answer in its fixed order. It decides nothing. */
export function AnswerCard({ lang, answer, startHour, now }: Props) {
  const { air } = answer;
  const tomorrow = answer.day > houstonDate(now);
  return (
    <Card>
      <div className={styles.answer} data-answer>
        {tomorrow && <p className={styles.important}>{t(lang, "day.answerIsFor", { date: dayName(answer.day, lang) })}</p>}
        <h2 className={styles.headline}>{t(lang, forDay(headlineKey(answer), tomorrow))}</h2>

        <BetterTimePanel lang={lang} answer={answer} now={now} />

        {answer.notes.map((note) => (
          // Missing heat can matter more than air, so its note gets a box.
          <p key={note} className={heatNote(note) ? styles.important : styles.quiet}>
            {heatNote(note) && <InfoIcon />}
            <span>{t(lang, note as "note.noReading")}</span>
          </p>
        ))}

        <div className={styles.reason}>
          <p>{t(lang, forDay(reasonKey(answer), tomorrow))}</p>
          <CategoryBadge category={air.category} label={t(lang, `category.${air.category}`)} />
          {air.aqi !== null && <p>{t(lang, "air.aqi", { value: String(air.aqi) })}</p>}
          <p className={styles.quiet}>{t(lang, "air.regionNote")}</p>
          {air.from === "reading" && <p className={styles.quiet}>{t(lang, "air.preliminary")}</p>}
        </div>

        <div className={styles.adjust} data-advice>
          <h3 className={styles.label}>
            {startHour === "flexible" ? t(lang, "adjust.activity") : t(lang, "adjust.atTime", { time: clockTime(houstonToUtc(answer.day, startHour), lang) })}
          </h3>
          {answer.advice.map((item) => (
            <p key={item.ruleId}>{t(lang, item.messageKey as "air.usg.long")}</p>
          ))}
        </div>

        <WhyAnswer lang={lang} answer={answer} tomorrow={tomorrow} />
      </div>
    </Card>
  );
}
