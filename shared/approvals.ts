// When a rule counts as approved. Used when building, never in the browser.
import { fingerprint } from "./fingerprint";
import type { Rule } from "./rules";

/** Everything a clinician signs: the rule itself and its English words. */
export function ruleFingerprint(rule: Rule, en: Record<string, string>): string {
  const { id, version, effectiveDate, source, sourceDate, when, action, message } = rule;
  return fingerprint(JSON.stringify([id, version, effectiveDate, source, sourceDate, when.level, when.duration, when.effort ?? null, action, message]), en[message] ?? "");
}

/** Two different clinicians, both of whom saw the rule as it is now. */
export function isApproved(rule: Rule, en: Record<string, string>): boolean {
  const current = ruleFingerprint(rule, en);
  return new Set(rule.approvedBy.filter((a) => a.fingerprint === current).map((a) => a.clinician)).size === 2;
}
