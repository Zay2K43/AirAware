// Turns the rule files into what the public page shows. Nothing about a rule is typed by hand here.
import type { Rule, RuleTables } from "../../shared/rules";
import type { Language } from "./language";
import { t, type MessageKey } from "./messages";

export const isApproved = (rule: Rule) => new Set(rule.approvedBy.map((a) => a.clinician)).size === 2;

export function ruleCards(tables: RuleTables, lang: Language) {
  const card = (rule: Rule, kind: "category" | "heat") => ({
    id: rule.id,
    kind,
    level: t(lang, (kind === "category" ? `category.${rule.when.level}` : `rules.heatLevel.${rule.when.level}`) as "category.good"),
    activity: t(lang, `rules.${rule.when.duration}`),
    effort: rule.when.effort ? t(lang, `rules.effort.${rule.when.effort}`) : null,
    action: t(lang, `rules.action.${rule.action}`),
    advice: t(lang, rule.message as MessageKey as "air.usg.long"),
    source: rule.source === "awaiting clinicians" ? t(lang, "rules.sourceWaiting") : rule.source,
    sourceDate: rule.sourceDate,
    version: rule.version,
    draft: !isApproved(rule),
  });
  return [...tables.air.map((rule) => card(rule, "category")), ...tables.heat.rules.map((rule) => card(rule, "heat"))];
}
