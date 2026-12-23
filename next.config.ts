import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Build plain files that GitHub Pages can host. There is no server.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  // Lets one "page not found" screen work with two separate page layouts.
  experimental: { globalNotFound: true },
};

export default nextConfig;
