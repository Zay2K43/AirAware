import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { Card } from "./card";
import { ChoiceButton } from "./choice-button";
import styles from "./day-choice.module.css";

/** Today or tomorrow. Shown only when the data covers tomorrow. */
export function DayChoice({ lang, tomorrow, onChange }: { lang: Language; tomorrow: boolean; onChange: (tomorrow: boolean) => void }) {
  return (
    <Card>
      <fieldset className={styles.days}>
        <legend>{t(lang, "day.legend")}</legend>
        <ChoiceButton name="day" value="today" label={t(lang, "day.today")} checked={!tomorrow} onChange={() => onChange(false)} />
        <ChoiceButton name="day" value="tomorrow" label={t(lang, "day.tomorrow")} checked={tomorrow} onChange={() => onChange(true)} />
      </fieldset>
    </Card>
  );
}
