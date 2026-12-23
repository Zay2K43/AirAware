import { durations, efforts, ruleTableSchema } from "../shared/rules";
import { matchingRules } from "../src/engine/lookup";

/** Problems with one rule table: its shape, its messages, overlaps and gaps. */
export function checkTable(name: string, table: unknown, levels: readonly string[], messages: Record<string, string>): string[] {
  const parsed = ruleTableSchema.safeParse(table);
  if (!parsed.success) return parsed.error.issues.map((i) => `${name}: ${i.path.join(".")}: ${i.message}`);
  const { rules } = parsed.data;
  const errors: string[] = [];
  for (const rule of rules) {
    if (!(rule.message in messages)) errors.push(`${name}: ${rule.id}: message "${rule.message}" is not in the catalog`);
    if (!levels.includes(rule.when.level)) errors.push(`${name}: ${rule.id}: unknown level "${rule.when.level}"`);
  }
  for (const level of levels) {
    for (const duration of durations) {
      const found = efforts.map((effort) => matchingRules(rules, level, duration, effort).length);
      if (found.some((n) => n === 0)) errors.push(`${name}: No rule for ${level}, ${duration}`);
      if (found.some((n) => n > 1)) errors.push(`${name}: More than one rule for ${level}, ${duration}`);
    }
  }
  return errors;
}
