"use client";

import { useParams } from "next/navigation";
import { NotEnoughData } from "@/components/not-enough-data";
import { PageFrame } from "@/components/page-frame";
import type { Language } from "@/lib/language";

/** If the screen itself breaks: no advice, the AirNow link and, as everywhere, the safety sentence. */
export default function ErrorScreen() {
  const lang: Language = useParams().lang === "es" ? "es" : "en";
  return (
    <PageFrame lang={lang}>
      <NotEnoughData lang={lang} />
    </PageFrame>
  );
}
