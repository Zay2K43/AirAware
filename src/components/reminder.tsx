"use client";

import { useState } from "react";
import { reminderFile, weekdays, type Weekday } from "@/lib/calendar";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { withBasePath } from "@/lib/paths";
import { Card } from "./card";
import { Expandable } from "./expandable";
import styles from "./reminder.module.css";

/** A day's name in the page's language. January 3, 2027 was a Sunday. */
const dayName = (index: number, lang: Language) =>
  new Intl.DateTimeFormat(lang === "es" ? "es-US" : "en-US", { weekday: "long", timeZone: "UTC" }).format(Date.UTC(2027, 0, 3 + index));

/** Downloads a calendar file made right here. Nothing is sent or stored. */
export function Reminder({ lang }: { lang: Language }) {
  const [days, setDays] = useState<Weekday[]>([]);
  const [time, setTime] = useState("06:45");
  const ready = days.length > 0 && time !== "";

  function download() {
    const link = new URL(withBasePath(`${lang}/`), window.location.origin).href;
    const file = new Blob([reminderFile({ days, time, link, now: new Date().toISOString() })], { type: "text/calendar" });
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(file);
    anchor.download = "airaware.ics";
    anchor.click();
    URL.revokeObjectURL(anchor.href);
  }

  return (
    <div data-reminder className={styles.alone}>
      <Card>
        <Expandable summary={t(lang, "reminder.summary")}>
          <fieldset className={styles.days}>
            <legend>{t(lang, "reminder.days")}</legend>
            {weekdays.map((day, index) => (
              <label key={day} className={styles.day}>
                <input
                  type="checkbox"
                  checked={days.includes(day)}
                  onChange={(event) => setDays(event.target.checked ? [...days, day] : days.filter((d) => d !== day))}
                />
                {dayName(index, lang)}
              </label>
            ))}
          </fieldset>
          <label className={styles.time}>
            {t(lang, "reminder.time")}
            <input type="time" value={time} onChange={(event) => setTime(event.target.value)} />
          </label>
          <button type="button" className={styles.button} disabled={!ready} aria-describedby={ready ? undefined : "reminder-why"} onClick={download}>
            {t(lang, "reminder.download")}
          </button>
          {!ready && <p id="reminder-why">{t(lang, "reminder.chooseDay")}</p>}
          <p>{t(lang, "reminder.note")}</p>
        </Expandable>
      </Card>
    </div>
  );
}
