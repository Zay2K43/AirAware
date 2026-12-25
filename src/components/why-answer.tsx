import Link from "next/link";
import type { Answer } from "../../shared/answer";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { clockTime, dayName, houstonDate } from "@/lib/time";
import { Expandable } from "./expandable";
import styles from "./answer-card.module.css";

/** The rules and data behind an answer. It shows what the engine reports and works nothing out. */
export function WhyAnswer({ lang, answer, tomorrow }: { lang: Language; answer: Answer; tomorrow: boolean }) {
  const { why, day } = answer;
  // A time from another day says which day.
  const when = (time: string) =>
    houstonDate(time) === day ? clockTime(time, lang) : `${dayName(houstonDate(time), lang)}, ${clockTime(time, lang)}`;
  return (
    <div data-why>
      <Expandable summary={t(lang, "why.summary")}>
        <div className={styles.why}>
          {tomorrow && <p>{t(lang, "day.answerIsFor", { date: dayName(day, lang) })}</p>}
          {answer.advice.map((item) => (
            <dl key={item.ruleId} className={styles.rule}>
              <dt>{t(lang, "why.ruleId")}</dt>
              <dd>{item.ruleId}</dd>
              <dt>{t(lang, "why.version")}</dt>
              <dd>{item.ruleVersion}</dd>
              <dt>{t(lang, "why.source")}</dt>
              <dd>{item.source === "awaiting clinicians" ? t(lang, "rules.sourceWaiting") : item.source}</dd>
            </dl>
          ))}
          <p>{t(lang, "why.forecast", { date: dayName(why.forecastIssued, lang) })}</p>
          {why.readingAt && <p>{t(lang, "why.reading", { time: when(why.readingAt) })}</p>}
          {why.modelFrom && <p>{t(lang, "why.model", { time: when(why.modelFrom) })}</p>}
          {why.heatAt && <p>{t(lang, "why.heat", { time: when(why.heatAt) })}</p>}
          <p>{t(lang, "why.area")}</p>
          <p>{t(lang, "why.computer")}</p>
          <p>{t(lang, "why.credits")}</p>
          <p>
            <Link href={`/${lang}/rules/`}>{t(lang, "page.rules")}</Link>
          </p>
        </div>
      </Expandable>
    </div>
  );
}
