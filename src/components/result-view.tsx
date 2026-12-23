import type { Result } from "../../shared/answer";
import type { Choices } from "../../shared/choices";
import type { Language } from "@/lib/language";
import { t } from "@/lib/messages";
import { AnswerCard } from "./answer-card";
import { NotEnoughData } from "./not-enough-data";
import { Notice } from "./notice";

type Props = {
  lang: Language;
  result: Result;
  startHour: Choices["startHour"];
  now: string;
  sample?: boolean;
};

/** The screen for each kind of result. Old or missing data is normal, not an error. */
export function ResultView({ lang, result, ...card }: Props) {
  if (result.kind === "notEnoughData") return <NotEnoughData lang={lang} />;
  if (result.kind === "dayOver") return <Notice heading={t(lang, "state.dayOver")} />;
  return <AnswerCard lang={lang} answer={result} {...card} />;
}
