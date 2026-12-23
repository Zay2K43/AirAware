"use client";

import { useState } from "react";
import type { Choices } from "../../shared/choices";
import { dataAge } from "@/lib/air-age";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { placeholderAnswer } from "@/lib/placeholder-answer";
import { houstonDate } from "@/lib/time";
import { useAirData } from "@/lib/use-air-data";
import { useNow } from "@/lib/use-now";
import { AnswerCard } from "./answer-card";
import { NotEnoughData } from "./not-enough-data";
import { PageFrame } from "./page-frame";
import { Questions } from "./questions";

export function HomeScreen({ lang }: { lang: Language }) {
  const air = useAirData();
  const now = useNow();
  const [choices, setChoices] = useState<Partial<Choices>>({});
  const chosen = choices.areaId && choices.activityId && choices.startHour !== undefined;
  const age = air.status === "ready" && now ? dataAge(air.data, now, lang) : null;
  return (
    <PageFrame lang={lang} dataAge={age && t(lang, "data.airFrom", { time: age })}>
      {air.status === "loading" && <p role="status">{t(lang, "data.loading")}</p>}
      {air.status === "unavailable" && (
        <div role="status">
          <NotEnoughData lang={lang} />
        </div>
      )}
      {air.status === "ready" && now && (
        <>
          <Questions lang={lang} now={now} choices={choices} onChange={setChoices} />
          {/* Step 4.7 replaces the sample with an answer worked out from the rules. */}
          {chosen && (
            <AnswerCard lang={lang} answer={placeholderAnswer(houstonDate(now))} startHour={choices.startHour!} now={now} sample />
          )}
        </>
      )}
    </PageFrame>
  );
}
