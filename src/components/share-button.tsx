"use client";

import { useState } from "react";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { withBasePath } from "@/lib/paths";
import styles from "./share-button.module.css";

/** Sends the app's name and address, never an answer or a choice. */
export function ShareButton({ lang }: { lang: Language }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = new URL(withBasePath(`${lang}/`), window.location.origin).href;
    try {
      if (navigator.share) return await navigator.share({ title: t(lang, "app.name"), url });
    } catch (error) {
      // The parent closed the share menu: that is not a problem.
      if ((error as Error).name === "AbortError") return;
    }
    await navigator.clipboard.writeText(url).then(
      () => setCopied(true),
      () => {},
    );
  }

  return (
    <div className={styles.share}>
      <button type="button" className={styles.button} onClick={share}>
        {t(lang, "share.button")}
      </button>
      {/* Polite, and not a second "status": the page has one of those, for the answer. */}
      <span aria-live="polite">{copied && t(lang, "share.copied")}</span>
    </div>
  );
}
