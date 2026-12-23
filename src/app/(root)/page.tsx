import Link from "next/link";
import { t } from "@/lib/messages";
import { SendToLanguage } from "./send-to-language";

export default function ChooseLanguagePage() {
  return (
    <main>
      <h1>{t("en", "app.name")}</h1>
      <SendToLanguage />
      {/* These links still work if scripts are turned off. */}
      <ul>
        <li>
          <Link href="/en/">{t("en", "language.en")}</Link>
        </li>
        <li lang="es">
          <Link href="/es/">{t("es", "language.es")}</Link>
        </li>
      </ul>
    </main>
  );
}
