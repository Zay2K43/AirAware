import "@/styles/global.css";
import { TestBanner } from "@/components/test-banner";
import { t } from "@/lib/messages";
import { testMetadata } from "@/lib/search-engines";
import { siteViewport } from "@/lib/viewport";

export const metadata = testMetadata;
export const viewport = siteViewport;

export default function NotFound() {
  return (
    <html lang="en">
      <body>
        <TestBanner />
        <main>
          <h1>{t("en", "app.name")}</h1>
          <p>{t("en", "notFound.message")}</p>
          <p lang="es">{t("es", "notFound.message")}</p>
        </main>
      </body>
    </html>
  );
}
