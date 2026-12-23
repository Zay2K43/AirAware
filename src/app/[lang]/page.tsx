import { Card } from "@/components/card";
import { PageFrame } from "@/components/page-frame";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const lang = (await params).lang as Language;
  return (
    <PageFrame lang={lang}>
      <Card>
        <p>{t(lang, "answer.placeholder")}</p>
      </Card>
    </PageFrame>
  );
}
