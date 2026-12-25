"use client";

import { useState } from "react";
import type { Choices } from "../../shared/choices";
import { dataAge } from "@/lib/air-age";
import { headlineKey } from "@/lib/headline";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { rules } from "@/lib/rules";
import { readSaved, save } from "@/lib/storage";
import { houstonDate, houstonToUtc } from "@/lib/time";
import { getAnswer } from "../engine/answer";
import { settings } from "../../shared/settings";
import { useAirData } from "@/lib/use-air-data";
import { useNow } from "@/lib/use-now";
import { ResultView } from "./result-view";
import { NotEnoughData } from "./not-enough-data";
import { Loading } from "./loading";
import { PageFrame } from "./page-frame";
import { Questions } from "./questions";
import { Reminder } from "./reminder";
import { ShareButton } from "./share-button";

export function HomeScreen({ lang }: { lang: Language }) {
  const air = useAirData();
  const now = useNow();
  // Nothing drawn before the data arrives depends on these, so reading them here is fine.
  const [picked, setPicked] = useState<Partial<Choices>>(() => {
    const { areaId, activityId, startHour } = readSaved();
    return { areaId, activityId, startHour };
  });
  // A start time that has passed is asked again.
  const passed = now && typeof picked.startHour === "number" && houstonToUtc(houstonDate(now), picked.startHour) < now;
  const choices = passed ? { ...picked, startHour: undefined } : picked;
  function choose(next: Partial<Choices>) {
    setPicked(next);
    save(next);
  }
  const chosen = choices.areaId && choices.activityId && choices.startHour !== undefined;
  // Once every start time has passed there is nothing left to ask.
  const over = now && picked.areaId && picked.activityId && houstonToUtc(houstonDate(now), settings.allowedHours.last - 1) < now;
  const result =
    air.status === "ready" && now && (chosen || over)
      ? getAnswer(air.data, { ...(choices as Choices), ...(over && { startHour: "flexible" }) }, now, rules, settings)
      : null;
  // What a screen reader is told. It is read out only when the words change.
  const announcement =
    air.status === "loading"
      ? t(lang, "data.loading")
      : air.status === "unavailable"
        ? t(lang, "data.notEnough")
        : !result
          ? passed
            ? t(lang, "time.passed")
            : ""
          : result.kind === "answer"
            ? t(lang, headlineKey(result))
            : t(lang, result.kind === "dayOver" ? "state.dayOver" : "data.notEnough");
  const age = air.status === "ready" && now ? dataAge(air.data, now, lang) : null;
  return (
    <PageFrame lang={lang} dataAge={age && t(lang, "data.airFrom", { time: age })} footer={<ShareButton lang={lang} />}>
      <p role="status" className="visually-hidden">
        {announcement}
      </p>
      {air.status === "loading" && <Loading />}
      {air.status === "unavailable" && <NotEnoughData lang={lang} />}
      {air.status === "ready" && now && (
        <>
          <Questions lang={lang} now={now} choices={choices} onChange={choose} />
          {result && <ResultView lang={lang} result={result} startHour={choices.startHour ?? "flexible"} now={now} />}
          {result?.kind === "answer" && <Reminder lang={lang} />}
        </>
      )}
    </PageFrame>
  );
}
