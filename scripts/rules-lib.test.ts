import { describe, expect, it } from "vitest";
import { rule } from "../src/engine/lookup.test";
import { checkTable } from "./rules-lib";

const messages = { "test.message": "Test." };
const full = [rule("a", "low", "short"), rule("b", "low", "long")];
const check = (table: unknown) => checkTable("t.json", table, ["low"], messages).join("\n");

describe("checkTable", () => {
  it("accepts a complete table", () => {
    expect(check({ rules: full })).toBe("");
  });

  it("fails on a malformed rule", () => {
    expect(check({ rules: [{ ...full[0], action: "run" }, full[1]] })).toContain("action");
  });

  it("fails on a message key that is not in the catalog", () => {
    expect(check({ rules: [{ ...full[0], message: "nope" }, full[1]] })).toContain('message "nope"');
  });

  it("fails when two rules match the same situation", () => {
    expect(check({ rules: [...full, rule("c", "low", "long", "hard")] })).toContain("More than one rule");
  });

  it("fails when a situation has no rule", () => {
    expect(check({ rules: [full[0]] })).toContain("No rule for low, long");
  });
});
