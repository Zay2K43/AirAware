// The clinical review: which answers a clinician sees, and what their decisions change.
import * as z from "zod/mini";
import { isApproved, ruleFingerprint } from "../shared/approvals";
import { categories, parseAirData, type Category } from "../shared/data-format";
import { fingerprint } from "../shared/fingerprint";
import type { Choices } from "../shared/choices";
import { buildSample, type Day, type SampleName } from "../shared/samples";
import type { Rule, RuleTables } from "../shared/rules";
import { settings, type ActivityId } from "../shared/settings";
import { getAnswer } from "../src/engine/answer";
import { heatLevels, type HeatLevel } from "../src/engine/heat";
import { headlineKey, reasonKey } from "../src/lib/headline";
import { houstonToUtc } from "../src/lib/time";
import { rejectedSchema } from "./approvals-lib";

/** A fixed day, so the same pack comes out every time. */
export const reviewDay = "2027-04-12";

export type Case = { sample: SampleName; changes: Partial<Day>; now: string; choices: Choices };
export type Item = {
  id: string;
  title: string;
  /** Missing for a rule that no answer ever shows by itself. */
  case?: Case;
  category?: Category;
  heatLevel?: HeatLevel;
  rules: { id: string; version: string }[];
  /** The words of the advice, for items without a picture. */
  words: string[];
  fingerprint: string;
};

const aqi: Record<Category, number> = { good: 42, moderate: 75, usg: 112, unhealthy: 165, veryUnhealthy: 230, hazardous: 320 };
/** Ozone that is lower in the morning and higher the worse the category. */
const ozoneFor = (category: Category) => {
  const high = 40 + categories.indexOf(category) * 25;
  return (h: number) => (h >= 15 && h < 17 ? high : h >= 11 && h < 20 ? high - 10 : Math.round(high / 2));
};

/** A temperature just inside a level, whatever the cutoffs are. */
function heatFor(level: HeatLevel, rules: RuleTables) {
  const { moderate, high, extreme } = rules.heat.cutoffs[settings.heat.measure];
  const value = { low: moderate - 5, moderate: moderate + 0.5, high: high + 0.5, extreme: extreme + 0.5 }[level];
  return () => value;
}

type Spec = { id: string; title: string; sample?: SampleName; category?: Category; heat?: HeatLevel; activity: ActivityId; hour?: number; at?: number; gapAt?: number };

const specs: Spec[] = [
  ...categories.flatMap((category) =>
    (["recess", "park", "sports"] as const).map((activity): Spec => ({ id: `air-${category}-${activity}`, title: `Air ${category}, ${activity}`, category, heat: "low", activity })),
  ),
  ...heatLevels.slice(1).flatMap((heat) =>
    (["recess", "sports"] as const).map((activity): Spec => ({ id: `heat-${heat}-${activity}`, title: `Heat ${heat} on a good air day, ${activity}`, category: "good", heat, activity })),
  ),
  { id: "tie-moderate-recess", title: "Air and heat ask for the same, recess", category: "moderate", heat: "moderate", activity: "recess" },
  { id: "tie-moderate-sports", title: "Air and heat ask for the same, sports", category: "moderate", heat: "moderate", activity: "sports" },
  { id: "tie-unhealthy-sports", title: "Orange air with high heat", category: "usg", heat: "high", activity: "sports" },
  { id: "red-with-extreme-heat", title: "Red air with extreme heat", category: "unhealthy", heat: "extreme", activity: "park" },
  { id: "smoke", title: "Smoke (fine particle) day", sample: "smoke-day", activity: "sports" },
  { id: "flat", title: "Conditions similar all day", sample: "flat-day", activity: "park", hour: -1 },
  { id: "flexible-orange", title: "Orange day, flexible time", category: "usg", heat: "low", activity: "park", hour: -1 },
  { id: "hot-afternoon", title: "Hot afternoon", sample: "hot-day", activity: "sports" },
  ...(["missing-airnow", "old-airnow", "old-reading", "missing-noaa", "missing-heat", "all-old", "paused"] as const).map(
    (sample): Spec => ({ id: sample, title: `Data problem: ${sample}`, sample, activity: "sports" }),
  ),
  { id: "heat-gap", title: "Some heat hours are missing", category: "usg", heat: "high", activity: "sports", gapAt: 17 },
  { id: "day-over", title: "Evening, after today's hours", category: "usg", heat: "low", activity: "sports", hour: -1, at: 21 },
];

const withGap = (heat: () => number, gapAt?: number) => (hour: number) => (hour === gapAt ? Number.NaN : heat());

export function reviewItems(rules: RuleTables, en: Record<string, string>): Item[] {
  const byId = new Map<string, Rule>([...rules.air, ...rules.heat.rules].map((r) => [r.id, r]));
  const answers = specs.map((spec): Item => {
    const now = houstonToUtc(reviewDay, spec.at ?? 6, spec.at ? 0 : 45);
    const changes: Partial<Day> = {
      ...(spec.category && { category: spec.category, aqi: aqi[spec.category], ozone: ozoneFor(spec.category) }),
      ...(spec.heat && { heat: withGap(heatFor(spec.heat, rules), spec.gapAt) }),
    };
    const choices: Choices = { areaId: "central", activityId: spec.activity, startHour: spec.hour === -1 ? "flexible" : (spec.hour ?? 16) };
    const sample = spec.sample ?? "good-day";
    const parsed = parseAirData(buildSample(sample, reviewDay, now, changes));
    const result = parsed.ok ? getAnswer(parsed.data, choices, now, rules, settings) : { kind: "notEnoughData" as const };

    let words: string[];
    let used: Rule[] = [];
    if (result.kind === "answer") {
      used = result.advice.map((a) => byId.get(a.ruleId)!);
      const keys = [headlineKey(result), reasonKey(result), `category.${result.air.category}`, ...result.advice.map((a) => a.messageKey), ...result.notes];
      words = keys.map((key) => en[key]!);
    } else {
      words = result.kind === "dayOver" ? [en["state.dayOver"]!] : [en["data.notEnough"]!, en["data.noAdvice"]!];
    }
    const seen = [spec.id, JSON.stringify(result), ...words, ...used.map((r) => ruleFingerprint(r, en))];
    return {
      id: spec.id,
      title: spec.title,
      case: { sample, changes, now, choices },
      category: result.kind === "answer" ? result.air.category : undefined,
      heatLevel: spec.heat,
      rules: used.map(({ id, version }) => ({ id, version })),
      words,
      fingerprint: fingerprint(...seen),
    };
  });

  const shown = new Set(answers.flatMap((i) => i.rules.map((r) => r.id)));
  const alone = [...byId.values()]
    .filter((rule) => !shown.has(rule.id))
    .map((rule): Item => ({
      id: `rule-${rule.id}`,
      title: `Wording of rule ${rule.id} (never the only reason for an answer)`,
      rules: [{ id: rule.id, version: rule.version }],
      words: [en[rule.message]!],
      fingerprint: ruleFingerprint(rule, en),
    }));
  return [...answers, ...alone];
}

export const reviewSchema = z.object({
  role: z.string().check(z.minLength(1)),
  clinician: z.union([z.literal(1), z.literal(2)]),
  date: z.iso.date(),
  questions: z.record(z.string(), z.string()),
  items: z.array(z.object({ id: z.string(), fingerprint: z.string(), decision: z.enum(["approve", "reject"]), comment: z.string() })),
});

/** The latest decision each clinician has given on each item. */
export const reviewsSchema = z.array(reviewSchema);
export type Reviews = z.infer<typeof reviewsSchema>;

/** A rejection stands until the same clinician approves that answer. */
export const rejectionsIn = (reviews: Reviews): z.infer<typeof rejectedSchema> =>
  reviews.flatMap((review) =>
    review.items
      .filter((i) => i.decision === "reject")
      .map((i) => ({ answer: i.id, comment: `clinician ${review.clinician}: ${i.comment || "no comment"}` })),
  );

export function applyClinicalReview(before: Reviews, rules: RuleTables, en: Record<string, string>, input: unknown) {
  const review = reviewSchema.parse(input);
  const items = reviewItems(rules, en);
  const changes: string[] = [];

  const previous = before.find((r) => r.clinician === review.clinician);
  const decisions = new Map(previous?.items.map((i) => [i.id, i]));
  for (const decision of review.items) {
    const item = items.find((i) => i.id === decision.id);
    if (item?.fingerprint !== decision.fingerprint) {
      changes.push(`${decision.id}: skipped, it changed since it was reviewed`);
      continue;
    }
    decisions.set(decision.id, decision);
    if (decision.decision === "reject") changes.push(`${decision.id}: REJECTED. ${decision.comment}`);
  }
  const merged = { ...review, questions: { ...previous?.questions, ...review.questions }, items: [...decisions.values()] };
  const reviews = [...before.filter((r) => r.clinician !== review.clinician), merged].sort((a, b) => a.clinician - b.clinician);

  // A clinician approves a rule when they have approved every item that shows it, as it is now.
  const approvals = (rule: Rule) =>
    reviews.flatMap(({ clinician, role, date, items: decided }) => {
      const mine = items.filter((i) => i.rules.some((r) => r.id === rule.id));
      const all = mine.every((i) => decided.some((d) => d.id === i.id && d.decision === "approve" && d.fingerprint === i.fingerprint));
      return all && mine.length ? [{ role, clinician, date, fingerprint: ruleFingerprint(rule, en) }] : [];
    });
  const update = (rule: Rule): Rule => ({ ...rule, approvedBy: approvals(rule) });
  const next: RuleTables = { ...rules, air: rules.air.map(update), heat: { ...rules.heat, rules: rules.heat.rules.map(update) } };

  const count = [...next.air, ...next.heat.rules].filter((r) => isApproved(r, en)).length;
  changes.push(`Rules approved by both clinicians: ${count} of ${next.air.length + next.heat.rules.length}`);
  return { reviews, rules: next, changes };
}

/** Puts approvals into a rule file, leaving the rest of its text as it was. */
export function writeApprovals(file: string, rules: Pick<Rule, "id" | "approvedBy">[]): string {
  return file
    .split("\n")
    .map((line) => {
      const rule = rules.find((r) => line.includes(`"id": "${r.id}"`));
      return rule ? line.replace(/"approvedBy": \[[^\]]*\]/, () => `"approvedBy": ${JSON.stringify(rule.approvedBy)}`) : line;
    })
    .join("\n");
}
