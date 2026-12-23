import type { Metadata } from "next";
import { t } from "./messages";

/** Keeps the test version out of search results. */
export const testMetadata: Metadata = {
  title: t("en", "app.name"),
  robots: { index: false, follow: false },
};
