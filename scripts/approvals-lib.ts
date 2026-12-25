import * as z from "zod/mini";
import { isApproved } from "../shared/approvals";
import type { RuleTables } from "../shared/rules";
import type { Settings } from "../shared/settings";
import { drafts, type Spanish } from "./spanish-lib";

export const rejectedSchema = z.array(z.object({ answer: z.string(), comment: z.string() }));

export const launchSchema = z.array(z.object({ id: z.string(), label: z.string(), done: z.boolean() }));

export type Release = {
  rules: RuleTables;
  settings: Settings;
  areas: { id: string; status: "test" | "approved" }[];
  en: Record<string, string>;
  es: Spanish;
  rejected: z.infer<typeof rejectedSchema>;
  /** Step 11.4: the boxes only people can tick. */
  launch: z.infer<typeof launchSchema>;
  /** Only looked at while pollen is switched on. */
  pollen: { words: string; holidays: string };
};

/** Every "status": "test" anywhere inside a value, named by where it is. */
function testValues(value: unknown, path: string): string[] {
  if (!value || typeof value !== "object") return [];
  const own = (value as { status?: unknown }).status === "test" ? [path] : [];
  return [...own, ...Object.entries(value).flatMap(([key, inner]) => testValues(inner, path ? `${path}.${key}` : key))];
}

const allRules = ({ rules }: Release) => [...rules.air, ...rules.heat.rules];

/** Why the family version may not be built. An empty list means it may. */
export function familyBlockers(release: Release): string[] {
  const reasons: string[] = [];
  for (const rule of allRules(release)) {
    if (!isApproved(rule, release.en)) reasons.push(`Rule ${rule.id} needs approval from two different clinicians.`);
    if (rule.needsClinicianText) reasons.push(`Rule ${rule.id} still needs clinician text.`);
  }
  for (const name of testValues(release.rules.heat.cutoffs, "")) reasons.push(`Heat cutoff ${name} is still a test value.`);
  for (const area of release.areas) if (area.status === "test") reasons.push(`Area ${area.id} is still a test point.`);
  for (const name of testValues(release.settings, "")) reasons.push(`Setting ${name} is still a test value.`);
  if (release.settings.privacy.status !== "approved") reasons.push("The privacy text is still a draft.");
  const spanish = drafts(release.en, release.es);
  if (spanish.length) reasons.push(`${spanish.length} Spanish messages are not approved.`);
  for (const { answer, comment } of release.rejected) reasons.push(`A clinician rejected the answer ${answer}: ${comment}`);
  if (!release.launch.length) reasons.push("The launch checklist is empty.");
  for (const box of release.launch) if (!box.done) reasons.push(`Launch checklist: ${box.label}`);
  if (release.settings.features.pollen) {
    if (release.pollen.words !== "approved") reasons.push("Pollen is on, but the pollen words are not approved.");
    if (release.pollen.holidays !== "approved") reasons.push("Pollen is on, but the holiday list is only a test list.");
  }
  return reasons;
}

export function statusReport(release: Release): string {
  const rules = allRules(release);
  const done = rules.filter((rule) => isApproved(rule, release.en)).length;
  const messages = Object.keys(release.en).length;
  const blockers = familyBlockers(release);
  return [
    `Rules approved by two clinicians: ${done} of ${rules.length}`,
    `Spanish messages approved: ${messages - drafts(release.en, release.es).length} of ${messages}`,
    `Privacy page: ${release.settings.privacy.status}`,
    `Rejected answers waiting: ${release.rejected.length}`,
    blockers.length ? `\nStill missing (${blockers.length}):\n${blockers.map((b) => `- ${b}`).join("\n")}` : "\nNothing is missing. The family version can be built.",
  ].join("\n");
}
