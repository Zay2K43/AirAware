import { describe, expect, it } from "vitest";
import { findRule } from "./lookup";
import { rule } from "./test-rules";

describe("findRule", () => {
  const table = [rule("a", "low", "short"), rule("b", "low", "long", "hard"), rule("c", "low", "long", "light")];

  it("finds the one matching rule", () => {
    expect(findRule(table, "low", "short", "mixed").id).toBe("a");
    expect(findRule(table, "low", "long", "hard").id).toBe("b");
  });

  it("never guesses", () => {
    expect(() => findRule(table, "high", "short", "mixed")).toThrow(/No rule for high, short, mixed/);
    expect(() => findRule(table, "low", "long", "mixed")).toThrow(/No rule/);
    expect(() => findRule([...table, rule("d", "low", "short")], "low", "short", "hard")).toThrow(/More than one rule/);
  });
});
