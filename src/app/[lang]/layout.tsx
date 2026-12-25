import "@/styles/global.css";
import { TestBanner } from "@/components/test-banner";
import { testMetadata } from "@/lib/search-engines";
import { siteViewport } from "@/lib/viewport";
import { withBasePath } from "@/lib/paths";
import { languages, type Language } from "@/lib/language";

// Adding the app to a home screen: one description per language. There is no offline copy.
export async function generateMetadata({ params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  return {
    ...testMetadata,
    manifest: withBasePath(`manifest-${lang}.webmanifest`),
    icons: { apple: withBasePath("icons/icon-180.png"), icon: withBasePath("icons/icon-192.png") },
  };
}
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
