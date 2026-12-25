import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import { isApproved } from "../shared/approvals";
import { categories } from "../shared/data-format";
import { rules } from "../src/lib/rules";
import { applyClinicalReview, rejectionsIn, reviewItems, writeApprovals, type Reviews } from "./review-lib";

const english = en as Record<string, string>;
const items = reviewItems(rules, english);
const answers = items.filter((i) => i.case);
const review = (clinician: 1 | 2, list = items, decision: "approve" | "reject" = "approve") => ({
  role: "pulmonologist",
  clinician,
  date: "2027-01-10",
  questions: {},
  items: list.map((i) => ({ id: i.id, fingerprint: i.fingerprint, decision, comment: "" })),
});
const apply = (...inputs: unknown[]) =>
  inputs.reduce<{ reviews: Reviews; rules: typeof rules }>(
    (state, input) => applyClinicalReview(state.reviews, state.rules, english, input),
    { reviews: [], rules },
  );
const approvedIds = (tables: typeof rules) => [...tables.air, ...tables.heat.rules].filter((r) => isApproved(r, english)).map((r) => r.id);

describe("the clinical review pack", () => {
  it("shows at least 30 different answers", () => {
    expect(answers.length).toBeGreaterThanOrEqual(30);
    expect(new Set(answers.map((i) => i.fingerprint)).size).toBe(answers.length);
  });

  it("covers every category, heat level, activity, a tie and every missing-data state", () => {
    const seen = (f: (i: (typeof items)[number]) => unknown) => new Set(answers.map(f));
    for (const category of categories) expect(seen((i) => i.category)).toContain(category);
    for (const level of ["low", "moderate", "high", "extreme"]) expect(seen((i) => i.heatLevel)).toContain(level);
    for (const id of ["recess", "park", "sports"]) expect(seen((i) => i.case!.choices.activityId)).toContain(id);
    expect(answers.some((i) => i.rules.length === 2)).toBe(true);
    for (const sample of ["missing-airnow", "old-airnow", "old-reading", "missing-noaa", "missing-heat", "all-old", "paused"]) {
      expect(seen((i) => i.case!.sample)).toContain(sample);
    }
  });

  it("shows the screen where only some heat hours are missing", () => {
    expect(answers.some((i) => i.words.includes(english["note.someHeatMissing"]!))).toBe(true);
  });

  it("puts every rule in front of the clinician", () => {
    const shown = new Set(items.flatMap((i) => i.rules.map((r) => r.id)));
    expect([...shown].sort()).toEqual([...rules.air, ...rules.heat.rules].map((r) => r.id).sort());
  });

  it("approves every rule once two clinicians approve everything", () => {
    expect(approvedIds(apply(review(1)).rules)).toEqual([]);
    expect(approvedIds(apply(review(1), review(2)).rules)).toHaveLength(20);
  });

  it("does not approve a rule while any answer that uses it is unreviewed", () => {
    const skipped = answers.find((i) => i.rules.some((r) => r.id === "air-usg-long"))!;
    const rest = items.filter((i) => i !== skipped);
    expect(approvedIds(apply(review(1, rest), review(2, rest)).rules)).not.toContain("air-usg-long");
  });

  it("blocks on a rejected answer until that answer is approved again", () => {
    const one = items.filter((i) => i.rules.some((r) => r.id === "air-usg-long")).slice(0, 1);
    const rejected = apply(review(1), review(2), review(2, one, "reject"));
    expect(rejectionsIn(rejected.reviews).map((r) => r.answer)).toEqual([one[0]!.id]);
    expect(approvedIds(rejected.rules)).not.toContain("air-usg-long");

    const resolved = applyClinicalReview(rejected.reviews, rejected.rules, english, review(2, one));
    expect(rejectionsIn(resolved.reviews)).toEqual([]);
    expect(approvedIds(resolved.rules)).toContain("air-usg-long");
  });

  it("asks for a new review of only the answers a change affects", () => {
    const changed = structuredClone(rules);
    changed.air.find((r) => r.id === "air-veryUnhealthy-long")!.source = "new source";
    const after = reviewItems(changed, english);
    const differ = items.filter((i) => after.find((a) => a.id === i.id)!.fingerprint !== i.fingerprint);
    expect(differ.length).toBeGreaterThan(0);
    for (const item of differ) expect(item.rules.map((r) => r.id)).toContain("air-veryUnhealthy-long");
  });

  it("ignores a decision on an answer that has changed since", () => {
    const stale = review(1);
    stale.items[0]!.fingerprint = "0000";
    const result = applyClinicalReview([], rules, english, stale);
    expect(result.changes.join("\n")).toContain(`${items[0]!.id}: skipped`);
  });

  it("writes approvals into the rule file without disturbing anything else", () => {
    const text = '{\n  "rules": [\n    {"id": "a", "version": "1", "approvedBy": []},\n    {"id": "b", "version": "1", "approvedBy": []}\n  ]\n}\n';
    const written = writeApprovals(text, [{ id: "b", approvedBy: [{ role: "r", clinician: 1, date: "2027-01-10", fingerprint: "f" }] }]);
    expect(written).toBe(
      text.replace('{"id": "b", "version": "1", "approvedBy": []}', '{"id": "b", "version": "1", "approvedBy": [{"role":"r","clinician":1,"date":"2027-01-10","fingerprint":"f"}]}'),
    );
  });
});
