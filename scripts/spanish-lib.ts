import * as z from "zod/mini";
import { fingerprint } from "../shared/fingerprint";

export type Approval = { role: string; date: string; fingerprint: string };
export type Spanish = Record<string, { text: string; status: string; approval?: Approval }>;

export const reviewSchema = z.object({
  role: z.string().check(z.minLength(1)),
  date: z.iso.date(),
  items: z.array(
    z.object({ key: z.string(), decision: z.enum(["approve", "correct"]), correction: z.optional(z.string()), fingerprint: z.string() }),
  ),
});

/** Every message that does not have an approval for exactly the English and Spanish it has now. */
export function drafts(en: Record<string, string>, es: Spanish): string[] {
  return Object.keys(en).filter((key) => {
    const entry = es[key];
    return !(entry?.status === "approved" && entry.approval?.fingerprint === fingerprint(en[key]!, entry.text));
  });
}

const blanks = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join(" ");

export function applyReview(en: Record<string, string>, es: Spanish, input: unknown): { result: Spanish; changes: string[] } {
  const review = reviewSchema.parse(input);
  const result = structuredClone(es);
  const changes: string[] = [];
  for (const item of review.items) {
    const entry = result[item.key];
    const english = en[item.key];
    if (!entry || english === undefined) {
      changes.push(`${item.key}: skipped, there is no such message any more`);
      continue;
    }
    if (item.fingerprint !== fingerprint(english, entry.text)) {
      changes.push(`${item.key}: skipped, it changed since it was reviewed`);
      continue;
    }
    let change = "approved";
    if (item.decision === "correct") {
      const text = item.correction?.trim() ?? "";
      if (!text || blanks(text) !== blanks(english)) {
        changes.push(`${item.key}: skipped, the correction must keep ${blanks(english) || "some text"}`);
        continue;
      }
      change = `${entry.text} -> ${text}`;
      entry.text = text;
    }
    entry.status = "approved";
    entry.approval = { role: review.role, date: review.date, fingerprint: fingerprint(english, entry.text) };
    changes.push(`${item.key}: ${change}`);
  }
  return { result, changes };
}
