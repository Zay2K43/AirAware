export const languages = ["en", "es"] as const;
export type Language = (typeof languages)[number];

/** Spanish if the browser's first language starts with "es", otherwise English. */
export function pickLanguage(browserLanguage: string | undefined): Language {
  return browserLanguage?.toLowerCase().startsWith("es") ? "es" : "en";
}
