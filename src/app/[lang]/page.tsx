import type { Language } from "@/lib/language";

const setupLine: Record<Language, string> = {
  en: "Setup works.",
  es: "La configuración funciona.",
};

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  return (
    <main>
      <h1>AirAware</h1>
      <p>{setupLine[lang as Language]}</p>
    </main>
  );
}
