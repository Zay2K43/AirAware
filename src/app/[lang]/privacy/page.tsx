import { Card } from "@/components/card";
import { PageFrame } from "@/components/page-frame";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { settings } from "../../../../shared/settings";
import styles from "./privacy.module.css";

const hostStatement = "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement";

export default async function PrivacyPage({ params }: PageProps<"/[lang]/privacy">) {
  const lang = (await params).lang as Language;
  return (
    <PageFrame lang={lang} path="privacy/" heading={t(lang, "page.privacy")}>
      <Card>
        {settings.privacy.status === "draft" && <p className={styles.draft}>{t(lang, "privacy.draft")}</p>}
        <p>{t(lang, "privacy.collect")}</p>
        <p>{t(lang, "privacy.device")}</p>
        <p>{t(lang, "privacy.none")}</p>
        <p>{t(lang, "privacy.host")}</p>
        <p>
          <a className={styles.link} href={hostStatement}>
            {t(lang, "privacy.hostLink")}
          </a>
        </p>
      </Card>
    </PageFrame>
  );
}
