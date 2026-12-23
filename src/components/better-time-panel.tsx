import type { Answer } from "../../shared/answer";
import { betterTimeText } from "@/lib/better-time";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { HighlightPanel } from "./highlight-panel";
import styles from "./better-time-panel.module.css";

/** NOAA's hourly numbers are model output, so none are shown here, and never a category. */
export function BetterTimePanel({ lang, answer, now }: { lang: Language; answer: Answer; now: string }) {
  const better = betterTimeText(lang, answer, now);
  if (!better) return null;
  return (
    <HighlightPanel>
      <div data-panel>
        <p className={styles.label}>{t(lang, "panel.label")}</p>
        <p className={styles.time}>{better.text}</p>
        <p className={styles.reason}>{better.reason}</p>
      </div>
    </HighlightPanel>
  );
}
