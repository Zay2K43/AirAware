"use client";

import { useState } from "react";
import type { Choices } from "../../shared/choices";
import { dataAge } from "@/lib/air-age";
import { headlineKey } from "@/lib/headline";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { placeholderAnswer } from "@/lib/placeholder-answer";
import { houstonDate } from "@/lib/time";
import { useAirData } from "@/lib/use-air-data";
import { useNow } from "@/lib/use-now";
import { ResultView } from "./result-view";
import { NotEnoughData } from "./not-enough-data";
import { PageFrame } from "./page-frame";
import { Questions } from "./questions";

export function HomeScreen({ lang }: { lang: Language }) {
  const air = useAirData();
  const now = useNow();
  const [choices, setChoices] = useState<Partial<Choices>>({});
  const chosen = choices.areaId && choices.activityId && choices.startHour !== undefined;
  const result = chosen && now ? placeholderAnswer(houstonDate(now)) : null;
  // What a screen reader is told. It is read out only when the words change.
  const announcement =
    air.status === "loading"
      ? t(lang, "data.loading")
      : air.status === "unavailable"
        ? t(lang, "data.notEnough")
        : result
          ? t(lang, headlineKey(result))
          : "";
  const age = air.status === "ready" && now ? dataAge(air.data, now, lang) : null;
  return (
    <PageFrame lang={lang} dataAge={age && t(lang, "data.airFrom", { time: age })}>
      <p role="status" className="visually-hidden">
        {announcement}
      </p>
      {air.status === "loading" && <p aria-hidden="true">{t(lang, "data.loading")}</p>}
      {air.status === "unavailable" && <NotEnoughData lang={lang} />}
      {air.status === "ready" && now && (
        <>
          <Questions lang={lang} now={now} choices={choices} onChange={setChoices} />
          {/* Step 4.7 replaces the sample with an answer worked out from the rules. */}
          {chosen && (
            <ResultView lang={lang} result={result!} startHour={choices.startHour!} now={now} sample />
          )}
        </>
      )}
    </PageFrame>
  );
}
