import type { Metadata } from "next";

export const metadata: Metadata = { title: "AirAware" };

export default function NotFound() {
  return (
    <html lang="en">
      <body>
        <main>
          <h1>AirAware</h1>
          <p>Page not found.</p>
          <p lang="es">No se encontró la página.</p>
        </main>
      </body>
    </html>
  );
}
