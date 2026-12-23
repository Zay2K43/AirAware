import "@/styles/global.css";
import { TestBanner } from "@/components/test-banner";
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
          <h1>AirAware</h1>
          <p>Page not found.</p>
          <p lang="es">No se encontró la página.</p>
        </main>
      </body>
    </html>
  );
}
