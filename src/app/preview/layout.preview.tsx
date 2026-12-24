import "@/styles/global.css";
import { TestBanner } from "@/components/test-banner";
import { testMetadata } from "@/lib/search-engines";
import { siteViewport } from "@/lib/viewport";

export const metadata = testMetadata;
export const viewport = siteViewport;

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <TestBanner lang="en" />
        {children}
      </body>
    </html>
  );
}
