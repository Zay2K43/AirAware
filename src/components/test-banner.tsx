import { languages, type Language } from "@/lib/language";
import { t } from "@/lib/messages";
import styles from "./test-banner.module.css";

/** Shown at the top of every page. Without a language it shows both. */
export function TestBanner({ lang }: { lang?: Language }) {
  if (process.env.NEXT_PUBLIC_BUILD_KIND === "family") return null;
  return (
    <aside className={styles.banner} aria-label={t(lang ?? "en", "app.name")}>
      {(lang ? [lang] : languages).map((code) => (
        <p key={code} lang={code}>
          {t(code, "banner.test")}
        </p>
      ))}
    </aside>
  );
}
