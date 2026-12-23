"use client";

import { dataAge } from "@/lib/air-age";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { useAirData } from "@/lib/use-air-data";
import { useNow } from "@/lib/use-now";
import { Card } from "./card";
import { NotEnoughData } from "./not-enough-data";
import { PageFrame } from "./page-frame";

export function HomeScreen({ lang }: { lang: Language }) {
  const air = useAirData();
  const now = useNow();
  const age = air.status === "ready" && now ? dataAge(air.data, now, lang) : null;
  return (
    <PageFrame lang={lang} dataAge={age && t(lang, "data.airFrom", { time: age })}>
      {air.status === "loading" && <p role="status">{t(lang, "data.loading")}</p>}
      {air.status === "unavailable" && (
        <div role="status">
          <NotEnoughData lang={lang} />
        </div>
      )}
      {air.status === "ready" && (
        <Card>
          <p>{t(lang, "answer.placeholder")}</p>
        </Card>
      )}
    </PageFrame>
  );
}
