import Link from "next/link";
import { Card } from "@/components/card";
import { PageFrame } from "@/components/page-frame";
import { t } from "@/lib/messages";
import { SendToLanguage } from "./send-to-language";

export default function ChooseLanguagePage() {
  return (
    <PageFrame>
      <SendToLanguage />
      {/* These links still work if scripts are turned off. */}
      <Card>
        <p>
          <Link href="/en/">{t("en", "language.en")}</Link>
        </p>
        <p lang="es">
          <Link href="/es/">{t("es", "language.es")}</Link>
        </p>
      </Card>
    </PageFrame>
  );
}
