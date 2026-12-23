// Made-up rules for tests.
import type { Rule } from "../../shared/rules";

export const rule = (id: string, level: string, duration: "short" | "long", effort?: "light" | "mixed" | "hard"): Rule => ({
  id,
  version: "0.1-draft",
  effectiveDate: "2026-12-23",
  source: "made up",
  sourceDate: "2026-12-23",
  when: { level, duration, ...(effort ? { effort } : {}) },
  action: "watch",
  message: "test.message",
  approvedBy: [],
});
