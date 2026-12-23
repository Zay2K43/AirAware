// The shape of the advice rule tables in rules/*.json. Clinicians own their contents.
import * as z from "zod/mini";

export const actions = ["asPlanned", "watch", "heatBreaks", "ease", "indoors"] as const;
export const durations = ["short", "long"] as const;
export const efforts = ["light", "mixed", "hard"] as const;
export type Duration = (typeof durations)[number];
export type Effort = (typeof efforts)[number];

const text = z.string().check(z.minLength(1));

export const approvalSchema = z.object({
  role: text,
  clinician: z.union([z.literal(1), z.literal(2)]),
  date: z.iso.date(),
  fingerprint: text,
});

export const ruleSchema = z.object({
  id: text,
  version: text,
  effectiveDate: z.iso.date(),
  source: text,
  sourceDate: text,
  when: z.object({ level: text, duration: z.enum(durations), effort: z.optional(z.enum(efforts)) }),
  action: z.enum(actions),
  message: text,
  approvedBy: z.array(approvalSchema),
  needsClinicianText: z.optional(z.boolean()),
});

export const ruleTableSchema = z.object({ rules: z.array(ruleSchema) });

const cutoffsSchema = z.object({
  status: z.enum(["test", "approved"]),
  moderate: z.number(),
  high: z.number(),
  extreme: z.number(),
});

export const heatTableSchema = z.object({
  cutoffs: z.object({ wbgtF: cutoffsSchema, heatIndexF: cutoffsSchema }),
  rules: z.array(ruleSchema),
});

/** How strict each action is. Air and heat are compared by this number only. */
export const strictnessSchema = z.record(z.enum(actions), z.int());

export type Rule = z.infer<typeof ruleSchema>;
export type Strictness = z.infer<typeof strictnessSchema>;
export type Cutoffs = z.infer<typeof cutoffsSchema>;
export type RuleTables = {
  air: Rule[];
  heat: z.infer<typeof heatTableSchema>;
  strictness: Strictness;
};
