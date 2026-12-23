import en from "../../messages/en.json";
import es from "../../messages/es.json";
import { blanks } from "./blanks";
import type { Language } from "./language";

export type MessageKey = keyof typeof en;

type Values<K> = K extends keyof typeof blanks
  ? [values: Record<(typeof blanks)[K][number], string>]
  : [];

/** A whole sentence from the catalog, with any blanks filled in. */
export function t<K extends MessageKey>(language: Language, key: K, ...rest: Values<K>): string {
  const text: string = language === "es" ? es[key].text : en[key];
  const values: Record<string, string> = rest[0] ?? {};
  return text.replace(/\{(\w+)\}/g, (blank, name) => values[name] ?? blank);
}
