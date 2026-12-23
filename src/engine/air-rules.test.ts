import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import es from "../../messages/es.json";
import actions from "../../rules/actions.json";
import air from "../../rules/air.json";
import { categories } from "../../shared/data-format";
import { durations, ruleTableSchema } from "../../shared/rules";
import { findRule } from "./lookup";

const { rules } = ruleTableSchema.parse(air);
const find = (level: string, duration: "short" | "long") => findRule(rules, level, duration, "mixed");
const strictness = (level: string, duration: "short" | "long") => actions[find(level, duration).action];

describe("air rules", () => {
  it.each([
    ["good", "asPlanned", "asPlanned"],
    ["moderate", "watch", "watch"],
    ["usg", "watch", "ease"],
    ["unhealthy", "ease", "indoors"],
    ["veryUnhealthy", "indoors", "indoors"],
    ["hazardous", "indoors", "indoors"],
  ])("%s: short %s, long %s", (level, short, long) => {
    expect([find(level, "short").action, find(level, "long").action]).toEqual([short, long]);
  });

  it("never gets less strict as the air gets worse", () => {
    for (const duration of durations) {
      const numbers = categories.map((c) => strictness(c, duration));
      expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    }
  });

  it("points to the asthma action plan from usg upward, in both languages", () => {
    for (const level of categories.slice(categories.indexOf("usg"))) {
      for (const duration of durations) {
        const key = find(level, duration).message as keyof typeof en;
        expect(en[key]).toMatch(/asthma action plan/);
        expect(es[key].text).toMatch(/plan de acción contra el asma/);
      }
    }
  });

  it("gives every rule its own message, marked unapproved", () => {
    expect(rules).toHaveLength(12);
    expect(new Set(rules.map((r) => r.message)).size).toBe(12);
    for (const rule of rules) expect(rule).toMatchObject({ version: "0.1-draft", source: "EPA-456/F-14-003", sourceDate: "2014-08", approvedBy: [] });
  });

  it("flags Hazardous as waiting for clinicians' wording", () => {
    for (const duration of durations) expect(find("hazardous", duration).needsClinicianText).toBe(true);
  });
});
