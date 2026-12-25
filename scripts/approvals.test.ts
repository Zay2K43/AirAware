import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import es from "../messages/es.json";
import { isApproved, ruleFingerprint } from "../shared/approvals";
import { areas } from "../shared/areas";
import { fingerprint } from "../shared/fingerprint";
import type { Rule } from "../shared/rules";
import { settings } from "../shared/settings";
import { rules } from "../src/lib/rules";
import { familyBlockers, statusReport, type Release } from "./approvals-lib";
import type { Spanish } from "./spanish-lib";

const english = en as Record<string, string>;

const approve = (rule: Rule, clinicians: (1 | 2)[] = [1, 2]): Rule => ({
  ...rule,
  needsClinicianText: false,
  approvedBy: clinicians.map((clinician) => ({ role: "pulmonologist", clinician, date: "2027-01-10", fingerprint: ruleFingerprint(rule, english) })),
});

/** The repo as it would be with every approval in place. */
function ready(): Release {
  const spanish = Object.fromEntries(
    Object.entries(es).map(([key, value]) => [
      key,
      { text: value.text, status: "approved", approval: { role: "r", date: "2027-01-10", fingerprint: fingerprint(english[key]!, value.text) } },
    ]),
  ) as Spanish;
  const cutoffs = structuredClone(rules.heat.cutoffs);
  cutoffs.wbgtF.status = cutoffs.heatIndexF.status = "approved";
  const good = structuredClone(settings);
  good.privacy.status = good.ageLimits.status = good.timing.status = good.timing.minDifference.status = "approved";
  return {
    rules: { ...rules, air: rules.air.map((r) => approve(r)), heat: { cutoffs, rules: rules.heat.rules.map((r) => approve(r)) } },
    settings: good,
    areas: areas.map((a) => ({ ...a, status: "approved" as const })),
    en: english,
    es: spanish,
    rejected: [],
    launch: [{ id: "dry-run", label: "Four weeks of dry run", done: true }],
    pollen: { words: "approved", holidays: "approved" },
  };
}

const blocked = (change: (release: Release) => void) => {
  const release = ready();
  change(release);
  return familyBlockers(release);
};

describe("the family build lock", () => {
  it("stays shut while a launch checklist box is unticked", () => {
    expect(blocked((r) => (r.launch[0]!.done = false)).join()).toContain("Four weeks of dry run");
    expect(blocked((r) => (r.launch = [])).join()).toContain("launch checklist is empty");
  });

  it("stays shut if pollen is switched on with draft words or a test holiday list", () => {
    const off = blocked((r) => (r.pollen = { words: "draft", holidays: "test" }));
    expect(off).toEqual([]);
    const on = blocked((r) => {
      r.settings.features.pollen = true;
      r.pollen = { words: "draft", holidays: "test" };
    }).join();
    expect(on).toContain("pollen words");
    expect(on).toContain("holiday list");
  });

  it("opens when every approval is in place", () => {
    expect(familyBlockers(ready())).toEqual([]);
  });

  it.each<[string, (r: Release) => void, string]>([
    ["one clinician only", (r) => (r.rules.air[0] = approve(r.rules.air[0]!, [1])), "air-good-short"],
    ["the same clinician twice", (r) => (r.rules.air[0] = approve(r.rules.air[0]!, [1, 1])), "air-good-short"],
    ["a rule edited after approval", (r) => (r.rules.air[0]!.action = "indoors"), "air-good-short"],
    ["its English edited after approval", (r) => (r.en = { ...r.en, "air.good.short": "Go." }), "air-good-short"],
    ["a test heat cutoff", (r) => (r.rules.heat.cutoffs.wbgtF.status = "test"), "cutoff"],
    ["a test area", (r) => (r.areas[0]!.status = "test"), r0()],
    ["a test setting", (r) => (r.settings.timing.minDifference.status = "test"), "timing.minDifference"],
    ["a rule that needs clinician text", (r) => (r.rules.heat.rules[0]!.needsClinicianText = true), "clinician text"],
    ["a Spanish draft", (r) => (r.es["app.tagline"]!.status = "draft"), "Spanish"],
    ["a draft privacy page", (r) => (r.settings.privacy.status = "draft"), "privacy"],
    ["a rejected answer", (r) => r.rejected.push({ answer: "orange-recess", comment: "too mild" }), "orange-recess"],
  ])("blocks for %s", (_, change, word) => {
    const reasons = blocked(change);
    expect(reasons.length).toBeGreaterThan(0);
    expect(reasons.join("\n")).toContain(word);
  });

  it("an edit cancels the approval", () => {
    const rule = approve(rules.air[0]!);
    expect(isApproved(rule, english)).toBe(true);
    expect(isApproved({ ...rule, source: "other" }, english)).toBe(false);
  });

  it("says in plain words what is done and what is missing", () => {
    const report = statusReport({ ...ready(), rules });
    expect(report).toContain("Rules approved by two clinicians: 0 of 20");
    expect(report).toContain("Spanish messages approved");
  });
});

function r0() {
  return areas[0]!.id;
}
