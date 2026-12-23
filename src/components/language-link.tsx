"use client";

import Link from "next/link";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { save } from "@/lib/storage";

/** The same page in another language, named in that language. Pressing it remembers the choice. */
export function LanguageLink({ code, path }: { code: Language; path: string }) {
  return (
    <Link href={`/${code}/${path}`} lang={code} onClick={() => save({ language: code })}>
      {t(code, `language.${code}`)}
    </Link>
  );
}
