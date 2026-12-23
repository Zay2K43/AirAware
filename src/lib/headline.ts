// Which sentence matches an answer. Display only: the answer is already decided.
import type { Answer } from "../../shared/answer";
import type { MessageKey } from "./messages";

export function headlineKey({ action, betterTime, mainProblem }: Answer) {
  if (action === "indoors") return "headline.indoors" satisfies MessageKey;
  if (betterTime.type === "similar") return "headline.similar" satisfies MessageKey;
  // With some heat missing, the heat we know can still set the advice: don't call it air advice.
  if (betterTime.type === "none" && betterTime.reason === "noHeatData" && mainProblem === "heat") return "headline.noTimingData" satisfies MessageKey;
  if (betterTime.type === "none") return `headline.${betterTime.reason}` satisfies MessageKey;
  return `headline.${betterTime.relation}` satisfies MessageKey;
}

export function reasonKey({ mainProblem, air }: Answer) {
  if (mainProblem !== "air") return `reason.${mainProblem}` satisfies MessageKey;
  if (air.pollutant === "ozone" || air.pollutant === "pm25") return `reason.${air.pollutant}` satisfies MessageKey;
  return "reason.other" satisfies MessageKey;
}
