import { Card } from "@/components/card";
import { PageFrame } from "@/components/page-frame";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";

export default async function PrivacyPage({ params }: PageProps<"/[lang]/privacy">) {
  const lang = (await params).lang as Language;
  return (
    <PageFrame lang={lang} path="privacy/" heading={t(lang, "page.privacy")}>
      <Card>
        <p>{t(lang, "page.beingWritten")}</p>
      </Card>
    </PageFrame>
  );
}
