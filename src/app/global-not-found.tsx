import "@/styles/global.css";
import { Card } from "@/components/card";
import { PageFrame } from "@/components/page-frame";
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
        <PageFrame>
          <Card>
            <p>{t("en", "notFound.message")}</p>
            <p lang="es">{t("es", "notFound.message")}</p>
          </Card>
        </PageFrame>
      </body>
    </html>
  );
}
