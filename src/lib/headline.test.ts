import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import type { Answer, BetterTime } from "../../shared/answer";
import { headlineKey, reasonKey } from "./headline";
import { placeholderAnswer } from "./placeholder-answer";

const base = placeholderAnswer("2027-04-12");
const withTime = (betterTime: BetterTime, over: Partial<Answer> = {}): Answer => ({ ...base, betterTime, ...over });
const hours = (relation: "earlier" | "later" | "matches" | "flexible"): BetterTime => ({ type: "part", part: "morning", because: "ozone", relation });

describe("headlineKey", () => {
  it.each([
    [hours("earlier"), "headline.earlier"],
    [hours("later"), "headline.later"],
    [hours("matches"), "headline.matches"],
    [hours("flexible"), "headline.flexible"],
    [{ type: "similar" }, "headline.similar"],
    [{ type: "none", reason: "goodAllDay" }, "headline.goodAllDay"],
    [{ type: "none", reason: "indoors" }, "headline.indoors"],
    [{ type: "none", reason: "noTimingData" }, "headline.noTimingData"],
    [{ type: "none", reason: "noHeatData" }, "headline.noHeatData"],
  ] as [BetterTime, string][])("%o", (betterTime, key) => {
    expect(headlineKey(withTime(betterTime))).toBe(key);
  });

  it("says indoors whenever the action is indoors", () => {
    expect(headlineKey(withTime(hours("earlier"), { action: "indoors" }))).toBe("headline.indoors");
  });
});

describe("reasonKey", () => {
  it("names the main problem", () => {
    expect(reasonKey(base)).toBe("reason.ozone");
    expect(reasonKey({ ...base, air: { ...base.air, pollutant: "pm25" } })).toBe("reason.pm25");
    expect(reasonKey({ ...base, air: { ...base.air, pollutant: "no2" } })).toBe("reason.other");
    expect(reasonKey({ ...base, mainProblem: "heat" })).toBe("reason.heat");
    expect(reasonKey({ ...base, mainProblem: "none" })).toBe("reason.none");
  });
});

describe("the answer card", () => {
  it("only displays: it never imports the engine or the rule tables", async () => {
    const source = await readFile("src/components/answer-card.tsx", "utf8");
    expect(source).not.toMatch(/from "[^"]*(engine|rules\/)/);
  });
});
