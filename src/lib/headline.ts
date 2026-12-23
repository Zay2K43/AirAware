// Which sentence matches an answer. Display only: the answer is already decided.
import type { Answer } from "../../shared/answer";
import type { MessageKey } from "./messages";

export function headlineKey({ action, betterTime }: Answer) {
  if (action === "indoors") return "headline.indoors" satisfies MessageKey;
  if (betterTime.type === "similar") return "headline.similar" satisfies MessageKey;
  if (betterTime.type === "none") return `headline.${betterTime.reason}` satisfies MessageKey;
  return `headline.${betterTime.relation}` satisfies MessageKey;
}

export function reasonKey({ mainProblem, air }: Answer) {
  if (mainProblem !== "air") return `reason.${mainProblem}` satisfies MessageKey;
  if (air.pollutant === "ozone" || air.pollutant === "pm25") return `reason.${air.pollutant}` satisfies MessageKey;
  return "reason.other" satisfies MessageKey;
}
