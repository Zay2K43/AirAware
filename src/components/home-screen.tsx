"use client";

import { useState } from "react";
import type { Choices } from "../../shared/choices";
import { dataAge } from "@/lib/air-age";
import { forDay, headlineKey } from "@/lib/headline";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { rules } from "@/lib/rules";
import { readSaved, save } from "@/lib/storage";
import { addDays, houstonDate, houstonToUtc } from "@/lib/time";
import { getAnswer } from "../engine/answer";
import { tomorrowAvailable } from "../engine/tomorrow";
import { settings } from "../../shared/settings";
import { useAirData } from "@/lib/use-air-data";
import { useNow } from "@/lib/use-now";
import { DayChoice } from "./day-choice";
import { ResultView } from "./result-view";
import { NotEnoughData } from "./not-enough-data";
import { Loading } from "./loading";
import { PageFrame } from "./page-frame";
import { Questions } from "./questions";
import { Reminder } from "./reminder";
import { ShareButton } from "./share-button";
import styles from "./day-choice.module.css";

export function HomeScreen({ lang }: { lang: Language }) {
  const air = useAirData();
  const now = useNow();
  // Nothing drawn before the data arrives depends on these, so reading them here is fine.
  const [picked, setPicked] = useState<Partial<Choices>>(() => {
    const { areaId, activityId, startHour } = readSaved();
    return { areaId, activityId, startHour };
  });
  // The chosen later day, as a date. It is never saved: every visit starts with today.
  const [planned, setPlanned] = useState<string | null>(null);
  const [gone, setGone] = useState(false);
  const today = now ? houstonDate(now) : "";
  const offered = Boolean(
    now && air.status === "ready" && picked.areaId && tomorrowAvailable(air.data, picked.areaId, now, rules, settings),
  );
  const tomorrow = now && planned === addDays(today, 1) ? offered : false;
  // The data no longer covers the chosen day: go back to today and say so.
  if (now && planned === addDays(today, 1) && !offered) {
    setPlanned(null);
    setGone(true);
  }
  // It can be planned again, so stop saying it can't.
  if (gone && offered) setGone(false);
  const day = tomorrow ? planned! : today;
  function plan(next: boolean) {
    setPlanned(next ? addDays(today, 1) : null);
    setGone(false);
  }
  // A start time that has passed is asked again.
  const passed = now && typeof picked.startHour === "number" && houstonToUtc(day, picked.startHour) < now;
  const choices = passed ? { ...picked, startHour: undefined } : picked;
  function choose(next: Partial<Choices>) {
    setPicked(next);
    save(next);
  }
  const chosen = choices.areaId && choices.activityId && choices.startHour !== undefined;
  // Once every start time has passed there is nothing left to ask.
  const over = now && picked.areaId && picked.activityId && houstonToUtc(day, settings.allowedHours.last - 1) < now;
  const result =
    air.status === "ready" && now && (chosen || over)
      ? getAnswer(air.data, { ...(choices as Choices), ...(over && { startHour: "flexible" }) }, now, rules, settings, day)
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
            ? t(lang, forDay(headlineKey(result), Boolean(tomorrow)))
            : t(lang, result.kind === "dayOver" ? "state.dayOver" : "data.notEnough");
  const age = air.status === "ready" && now ? dataAge(air.data, now, lang) : null;
  return (
    <PageFrame lang={lang} dataAge={age && t(lang, "data.airFrom", { time: age })} footer={<ShareButton lang={lang} />} tomorrow={Boolean(tomorrow)}>
      <p role="status" className="visually-hidden">
        {announcement}
      </p>
      {air.status === "loading" && <Loading />}
      {air.status === "unavailable" && <NotEnoughData lang={lang} />}
      {air.status === "ready" && now && (
        <>
          {gone && <p role="alert">{t(lang, "day.gone")}</p>}
          <Questions
            lang={lang}
            now={now}
            day={day}
            choices={choices}
            onChange={choose}
            dayChoice={offered && !over && <DayChoice lang={lang} tomorrow={Boolean(tomorrow)} onChange={plan} />}
          />
          {result && <ResultView lang={lang} result={result} startHour={choices.startHour ?? "flexible"} now={now} />}
          {result?.kind === "dayOver" && offered && !tomorrow && (
            <button type="button" className={styles.plan} onClick={() => plan(true)}>
              {t(lang, "day.planTomorrow")}
            </button>
          )}
          {result?.kind === "answer" && <Reminder lang={lang} />}
        </>
      )}
    </PageFrame>
  );
}
