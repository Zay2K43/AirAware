// The stricter of air and heat decides. They are never averaged or added.
import type { Action, Advice, Answer } from "../../shared/answer";
import type { Rule, RuleTables } from "../../shared/rules";
import type { Settings } from "../../shared/settings";
import type { MessageKey } from "../lib/messages";
import type { AirLevel } from "./air-level";
import type { HeatLevel } from "./heat";
import { findRule } from "./lookup";

export type Activity = Settings["activities"][number];

export type HourAdvice = {
  action: Action;
  strictness: number;
  mainProblem: Answer["mainProblem"];
  advice: Answer["advice"];
  heatMissing: boolean;
};

const toAdvice = (rule: Rule): Advice => ({ messageKey: rule.message as MessageKey, ruleId: rule.id, ruleVersion: rule.version, source: rule.source });

/** Every hour the activity touches, starting on the hour. */
export function touchedHours(start: number, activity: Activity): number[] {
  return Array.from({ length: Math.ceil(activity.minutes / 60) }, (_, i) => start + i);
}

/** Advice for an activity that covers these hours, using the strictest of them. */
export function adviceFor(air: AirLevel, heat: Map<number, HeatLevel> | null, hours: number[], activity: Activity, rules: RuleTables): HourAdvice {
  const { duration, effort } = activity;
  const airRule = findRule(rules.air, air.category, duration, effort);
  const airNumber = rules.strictness[airRule.action]!;
  const heatMissing = !heat || hours.some((hour) => !heat.has(hour));

  // A gap never hides the heat we do know: the worst known hour still counts, and a note says some is missing.
  const heatRule = hours
    .filter((hour) => heat?.has(hour))
    .map((hour) => findRule(rules.heat.rules, heat!.get(hour)!, duration, effort))
    .reduce<Rule | null>((worst, rule) => (!worst || rules.strictness[rule.action]! > rules.strictness[worst.action]! ? rule : worst), null);
  const heatNumber = heatRule ? rules.strictness[heatRule.action]! : -1;

  if (heatRule && heatNumber > airNumber) {
    return { action: heatRule.action, strictness: heatNumber, mainProblem: "heat", advice: [toAdvice(heatRule)], heatMissing };
  }
  const tie = heatRule && heatNumber === airNumber && airNumber > 0;
  return {
    action: airRule.action,
    strictness: airNumber,
    mainProblem: airNumber > 0 ? "air" : "none",
    advice: tie ? [toAdvice(airRule), toAdvice(heatRule)] : [toAdvice(airRule)],
    heatMissing,
  };
}
