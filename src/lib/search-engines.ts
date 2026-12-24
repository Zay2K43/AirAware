import type { Metadata } from "next";
import { t } from "./messages";

/** Keeps the test version out of search results. The family version may be found. */
export const testMetadata: Metadata = {
  title: t("en", "app.name"),
  ...(process.env.NEXT_PUBLIC_BUILD_KIND !== "family" && { robots: { index: false, follow: false } }),
};
