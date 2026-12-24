import { describe, expect, it } from "vitest";
import { settings } from "../../shared/settings";
import { rules } from "./rules";
import { isApproved, ruleCards } from "./rules-page";

describe("the rules on the public page", () => {
  it("lists every rule in the files, and nothing else", () => {
    expect(ruleCards(rules, "en").map((c) => c.id)).toEqual([...rules.air, ...rules.heat.rules].map((r) => r.id));
  });

  it("shows each rule's own words and facts", () => {
    const card = ruleCards(rules, "en").find((c) => c.id === "air-usg-long")!;
    expect(card.advice).toContain("Take more breaks");
    expect(card).toMatchObject({ level: "Unhealthy for Sensitive Groups", source: "EPA-456/F-14-003", sourceDate: "2014-08", draft: true });
    expect(ruleCards(rules, "es").find((c) => c.id === "air-usg-long")!.advice).toContain("pausas");
  });

  it("changes when a rule changes", () => {
    const copy = structuredClone(rules);
    copy.air[0] = { ...copy.air[0]!, version: "9.9", message: "air.hazardous.long" };
    const [card] = ruleCards(copy, "en");
    expect(card!.version).toBe("9.9");
    expect(card!.advice).not.toBe(ruleCards(rules, "en")[0]!.advice);
  });

  it("calls a rule approved only with two different clinicians", () => {
    const by = (clinician: 1 | 2) => ({ role: "pulmonologist", clinician, date: "2027-01-10", fingerprint: "x" });
    expect(isApproved({ ...rules.air[0]!, approvedBy: [by(1), by(1)] })).toBe(false);
    expect(isApproved({ ...rules.air[0]!, approvedBy: [by(1), by(2)] })).toBe(true);
  });

  it("knows which activity lengths exist", () => {
    expect(new Set(settings.activities.map((a) => a.duration))).toEqual(new Set(["short", "long"]));
  });
});
