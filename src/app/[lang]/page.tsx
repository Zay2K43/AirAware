import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const lang = (await params).lang as Language;
  return (
    <main>
      <h1>{t(lang, "app.name")}</h1>
      <p>{t(lang, "app.tagline")}</p>
    </main>
  );
}
