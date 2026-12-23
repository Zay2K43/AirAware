import type { Metadata } from "next";

export const metadata: Metadata = { title: "AirAware" };

export default function RootAddressLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
