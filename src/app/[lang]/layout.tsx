import "@/styles/global.css";
import { TestBanner } from "@/components/test-banner";
import { testMetadata } from "@/lib/search-engines";
import { siteViewport } from "@/lib/viewport";
import { languages, type Language } from "@/lib/language";

export const metadata = testMetadata;
export const viewport = siteViewport;

// Only /en/ and /es/ are built. Any other language shows "page not found".
export const dynamicParams = false;
export function generateStaticParams() {
  return languages.map((lang) => ({ lang }));
}

export default async function LanguageLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  return (
    <html lang={lang}>
      <body>
        <TestBanner lang={lang as Language} />
        {children}
      </body>
    </html>
  );
}
