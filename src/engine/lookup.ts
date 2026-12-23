// Looks a situation up in a rule table. No side effects, no screens, no health numbers.
import type { Duration, Effort, Rule } from "../../shared/rules";

export function matchingRules(table: Rule[], level: string, duration: Duration, effort: Effort): Rule[] {
  return table.filter((r) => r.when.level === level && r.when.duration === duration && (r.when.effort ?? effort) === effort);
}

/** The one rule for a situation. It never guesses. */
export function findRule(table: Rule[], level: string, duration: Duration, effort: Effort): Rule {
  const found = matchingRules(table, level, duration, effort);
  if (found.length === 1) return found[0];
  const problem = found.length ? "More than one rule" : "No rule";
  throw new Error(`${problem} for ${level}, ${duration}, ${effort}`);
}
