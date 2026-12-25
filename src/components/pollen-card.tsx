// Background information only. The advice never reads it, and it is not on any live screen.
import { countTooOld, pollenKinds, type PollenCounts } from "../../shared/pollen";
import words from "../../messages/pollen.json";
import type { Language } from "@/lib/language";
import { dayName } from "@/lib/time";
import { Card } from "./card";
import styles from "./pollen-card.module.css";

type Props = { lang: Language; counts: PollenCounts | null; today: string; holidays: string[] };

export function PollenCard({ lang, counts, today, holidays }: Props) {
  const text = words[lang];
  const fill = (sentence: string, values: Record<string, string>) => sentence.replace(/\{(\w+)\}/g, (_, name) => values[name]!);
  const usable = counts && !countTooOld(counts.sampleDate, today, holidays) ? counts : null;
  const weekday = (date: string) =>
    new Intl.DateTimeFormat(lang === "es" ? "es-US" : "en-US", { weekday: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));

  return (
    <div data-pollen lang={lang}>
      <Card>
        <h2 className={styles.heading}>{text.heading}</h2>
        {!usable ? (
          <p>{text.unavailable}</p>
        ) : (
          <>
            <p>
              {fill(usable.sampleDate === today ? text.today : text.earlier, {
                date: dayName(usable.sampleDate, lang),
                weekday: weekday(usable.sampleDate),
              })}
            </p>
            <dl className={styles.counts}>
              {pollenKinds.map((kind) => (
                <div key={kind}>
                  <dt>{text[kind]}</dt>
                  <dd>
                    <strong>{text[usable[kind].label]}</strong>, {fill(text.count, { count: usable[kind].count.toLocaleString(lang === "es" ? "es-US" : "en-US") })}
                  </dd>
                </div>
              ))}
            </dl>
            <p className={styles.quiet}>{fill(text.credit, { credit: usable.credit })}</p>
          </>
        )}
        <p>{text.note}</p>
      </Card>
    </div>
  );
}
