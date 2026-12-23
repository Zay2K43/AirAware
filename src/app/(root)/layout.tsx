import { TestBanner } from "@/components/test-banner";
import { testMetadata } from "@/lib/search-engines";

export const metadata = testMetadata;

export default function RootAddressLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <TestBanner />
        {children}
      </body>
    </html>
  );
}
