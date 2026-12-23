import { TestBanner } from "@/components/test-banner";
import { testMetadata } from "@/lib/search-engines";

export const metadata = testMetadata;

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
