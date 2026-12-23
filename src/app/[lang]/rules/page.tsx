import { Card } from "@/components/card";
import { PageFrame } from "@/components/page-frame";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";

export default async function RulesPage({ params }: PageProps<"/[lang]/rules">) {
  const lang = (await params).lang as Language;
  return (
    <PageFrame lang={lang} path="rules/" heading={t(lang, "page.rules")}>
      <Card>
        <p>{t(lang, "page.beingWritten")}</p>
      </Card>
    </PageFrame>
  );
}
