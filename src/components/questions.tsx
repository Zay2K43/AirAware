"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { areas } from "../../shared/areas";
import type { Choices } from "../../shared/choices";
import { settings } from "../../shared/settings";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { clockTime, houstonDate, houstonToUtc } from "@/lib/time";
import { Card } from "./card";
import { ChoiceButton } from "./choice-button";
import styles from "./questions.module.css";

type Key = keyof Choices;
const keys: Key[] = ["areaId", "activityId", "startHour"];
type Option = { value: string; label: string; disabled?: boolean };

type Props = {
  lang: Language;
  /** The current time, so hours that have passed can't be chosen. */
  now: string;
  /** The day being planned. */
  day: string;
  choices: Partial<Choices>;
  onChange: (choices: Partial<Choices>) => void;
  /** Shown above the start times. */
  dayChoice?: React.ReactNode;
};

const isComplete = (choices: Partial<Choices>) => keys.every((key) => choices[key] !== undefined);

/** Three questions, one below the other. Once answered, they shrink into one row of buttons. */
export function Questions({ lang, now, day, choices, onChange, dayChoice }: Props) {
  // "all" while first answering; a question's key while changing it; null when shrunk.
  // A returning parent who only needs a new time starts shrunk, with that question open below.
  const [editing, setEditing] = useState<Key | "all" | null>(() => (choices.areaId && choices.activityId ? null : "all"));
  const focusNext = useRef<Key | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const shrunk = editing !== "all";

  // Keep keyboard users in place when the thing they were on goes away.
  useEffect(() => {
    const key = focusNext.current;
    if (!key) return;
    focusNext.current = null;
    const target = editing === null ? `[data-summary="${key}"]` : `[data-question="${key}"] input:checked`;
    root.current?.querySelector<HTMLElement>(target)?.focus();
    // The list that was just closed may have left the page scrolled past the answer. Safari doesn't move back by itself.
    if (editing === null && root.current!.getBoundingClientRect().top < 0) root.current!.scrollIntoView();
  }, [editing]);

  const date = day;
  const { first, last } = settings.allowedHours;
  const times: Option[] = [{ value: "flexible", label: t(lang, "time.flexible") }];
  for (let hour = first; hour < last; hour++) {
    const start = houstonToUtc(date, hour);
    times.push({ value: String(hour), label: clockTime(start, lang), disabled: start < now });
  }

  const questions: { key: Key; title: string; options: Option[] }[] = [
    { key: "areaId", title: t(lang, "question.area"), options: areas.map((a) => ({ value: a.id, label: a.name[lang] })) },
    { key: "activityId", title: t(lang, "question.activity"), options: settings.activities.map((a) => ({ value: a.id, label: t(lang, a.labelKey) })) },
    { key: "startHour", title: t(lang, date > houstonDate(now) ? "question.time.tomorrow" : "question.time"), options: times },
  ];

  const withValue = (key: Key, value: string): Partial<Choices> => ({
    ...choices,
    [key]: key === "startHour" && value !== "flexible" ? Number(value) : value,
  });

  /** A tap, Space or Enter: the parent is done with this question. */
  function done(key: Key, value: string) {
    const next = withValue(key, value);
    onChange(next);
    if (editing === "all" && !isComplete(next)) return;
    focusNext.current = key;
    setEditing(null);
  }

  return (
    <div ref={root} className={styles.questions}>
      {shrunk && (
        <div className={styles.summary} role="group" aria-label={t(lang, "choices.change")}>
          {questions.filter(({ key }) => choices[key] !== undefined).map(({ key, title, options }) => (
            <button
              key={key}
              type="button"
              data-summary={key}
              aria-expanded={editing === key}
              onClick={() => {
                focusNext.current = key;
                setEditing(key);
              }}
            >
              <span className="visually-hidden">{title}</span> {options.find((o) => o.value === String(choices[key]))?.label}
            </button>
          ))}
        </div>
      )}
      {questions
        .filter(({ key }) => !shrunk || editing === key || choices[key] === undefined)
        .map(({ key, title, options }) => (
          <Fragment key={key}>
          {key === "startHour" && dayChoice}
          <Card>
            <Question
              name={key}
              title={title}
              options={options}
              selected={choices[key] === undefined ? "" : String(choices[key])}
              passedReason={t(lang, "time.passed")}
              onSelect={(value) => onChange(withValue(key, value))}
              onDone={(value) => done(key, value)}
            />
          </Card>
          </Fragment>
        ))}
    </div>
  );
}

type QuestionProps = {
  name: Key;
  title: string;
  options: Option[];
  selected: string;
  passedReason: string;
  onSelect: (value: string) => void;
  onDone: (value: string) => void;
};

function Question({ name, title, options, selected, passedReason, onSelect, onDone }: QuestionProps) {
  // Arrow keys move through radio buttons and "click" each one. That is browsing, not deciding.
  const browsing = useRef(false);
  const reasonId = `${name}-passed`;
  return (
    <fieldset
      className={name === "startHour" ? styles.times : styles.list}
      data-question={name}
      onPointerDown={() => (browsing.current = false)}
      onKeyDown={(event) => {
        browsing.current = event.key.startsWith("Arrow");
        const input = event.target as HTMLInputElement;
        if (event.key === "Enter" && input.checked) {
          event.preventDefault();
          onDone(input.value);
        }
      }}
    >
      <legend>{title}</legend>
      {options.map((option) => (
        <ChoiceButton
          key={option.value}
          name={name}
          value={option.value}
          label={option.label}
          checked={selected === option.value}
          disabled={option.disabled}
          aria-describedby={option.disabled ? reasonId : undefined}
          onChange={() => onSelect(option.value)}
          onClick={() => !browsing.current && onDone(option.value)}
        />
      ))}
      <span id={reasonId} hidden>
        {passedReason}
      </span>
    </fieldset>
  );
}
