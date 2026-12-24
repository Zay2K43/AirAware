import type { NextConfig } from "next";

const kind = process.env.BUILD_KIND ?? "test";
if (kind !== "test" && kind !== "family") throw new Error(`BUILD_KIND must be "test" or "family", not "${kind}".`);
// So that setting BUILD_KIND by hand cannot skip the approval lock.
if (kind === "family" && process.env.AIRAWARE_LOCK_PASSED !== "yes") throw new Error("Build the family version with: npm run build:family");

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_KIND: kind },
  // Preview pages are named page.preview.tsx, so only the test version has them.
  pageExtensions: kind === "test" ? ["preview.tsx", "tsx", "ts"] : ["tsx", "ts"],
  // Build plain files that GitHub Pages can host. There is no server.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  // Lets one "page not found" screen work with two separate page layouts.
  experimental: { globalNotFound: true },
};

export default nextConfig;
