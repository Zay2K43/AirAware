import { languages, type Language } from "@/lib/language";
import styles from "./test-banner.module.css";

const warning: Record<Language, string> = {
  en: "Test version. Do not use for decisions.",
  es: "Versión de prueba. No la use para tomar decisiones.",
};

/** Shown at the top of every page. Without a language it shows both. */
export function TestBanner({ lang }: { lang?: Language }) {
  return (
    <aside className={styles.banner} aria-label="AirAware">
      {(lang ? [lang] : languages).map((code) => (
        <p key={code} lang={code}>
          {warning[code]}
        </p>
      ))}
    </aside>
  );
}
