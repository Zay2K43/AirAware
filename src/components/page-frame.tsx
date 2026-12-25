import Link from "next/link";
import { LanguageLink } from "./language-link";
import { languages, type Language } from "@/lib/language";
import { t } from "@/lib/messages";
import styles from "./page-frame.module.css";

export type PagePath = "" | "rules/" | "privacy/";

type Props = {
  /** Left out where the visitor's language is unknown: the frame then shows both. */
  lang?: Language;
  path?: PagePath;
  /** Shown as the page's heading. The home page leaves it out and uses the app name. */
  heading?: string;
  /** How old the data is. Filled in from step 3.2. */
  dataAge?: React.ReactNode;
  children: React.ReactNode;
  /** Extra controls at the bottom. Only the home page has one. */
  footer?: React.ReactNode;
  /** True while the parent is planning tomorrow. */
  tomorrow?: boolean;
};

/** The same top, middle and bottom on every screen, always with the safety sentence. */
export function PageFrame({ lang, path = "", heading, dataAge, children, footer, tomorrow }: Props) {
  const main = lang ?? "en";
  const shown = lang ? [lang] : languages;
  const AppName = heading ? "p" : "h1";
  return (
    <>
      <a href="#content" className={styles.skip}>
        {t(main, "skip.toContent")}
      </a>
      <header className={styles.header}>
        <div className="column">
          <AppName className={styles.name}>{t(main, "app.name")}</AppName>
          <p className={styles.tagline}>{t(main, tomorrow ? "app.tagline.tomorrow" : "app.tagline")}</p>
          <nav aria-label={t(main, "nav.language")} className={styles.languages}>
            {/* Only the other one. Where the language is unknown, both. */}
            {languages
              .filter((code) => code !== lang)
              .map((code) => (
                <LanguageLink key={code} code={code} path={path} />
              ))}
          </nav>
        </div>
      </header>
      <main id="content" className={styles.main} tabIndex={-1}>
        {heading && <h1 className={styles.heading}>{heading}</h1>}
        {children}
        {/* Never collapsed or hidden, and part of the static page, so it shows without scripts. */}
        <div className={styles.safety}>
          {shown.map((code) => (
            <p key={code} lang={code}>
              {t(code, "safety.sentence")}
            </p>
          ))}
        </div>
        <div className={styles.dataAge}>{dataAge}</div>
      </main>
      <footer className="column">
        <nav aria-label={t(main, "nav.more")} className={styles.footer}>
          <Link href={`/${main}/rules/`}>{t(main, "page.rules")}</Link>
          <Link href={`/${main}/privacy/`}>{t(main, "page.privacy")}</Link>
        </nav>
        {footer}
      </footer>
    </>
  );
}
