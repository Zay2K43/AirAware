import type { Metadata } from "next";

/** Keeps the test version out of search results. */
export const testMetadata: Metadata = {
  title: "AirAware",
  robots: { index: false, follow: false },
};
