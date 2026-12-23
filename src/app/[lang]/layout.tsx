import type { Metadata } from "next";
import { languages } from "@/lib/language";

export const metadata: Metadata = { title: "AirAware" };

// Only /en/ and /es/ are built. Any other language shows "page not found".
export const dynamicParams = false;
export function generateStaticParams() {
  return languages.map((lang) => ({ lang }));
}

export default async function LanguageLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  return (
    <html lang={lang}>
      <body>{children}</body>
    </html>
  );
}
