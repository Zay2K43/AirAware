import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { Notice } from "./notice";
import styles from "./not-enough-data.module.css";

export const airNowLinks: Record<Language, string> = {
  en: "https://www.airnow.gov/?reportingArea=Houston-Galveston-Brazoria&stateCode=TX",
  es: "https://espanol.airnow.gov/",
};

export function NotEnoughData({ lang }: { lang: Language }) {
  return (
    <Notice heading={t(lang, "data.notEnough")}>
      <p>{t(lang, "data.noAdvice")}</p>
      <p>
        <a className={styles.link} href={airNowLinks[lang]}>{t(lang, "link.airnow")}</a>
      </p>
    </Notice>
  );
}
