import { describe, expect, it } from "vitest";
import { t } from "./messages";

describe("t", () => {
  it("returns the sentence in the chosen language", () => {
    expect(t("en", "category.good")).toBe("Good");
    expect(t("es", "category.good")).toBe("Bueno");
  });

  it("fills in the blanks", () => {
    expect(t("en", "data.airFrom", { time: "7 am" })).toBe("Air data from 7 am.");
  });

  it("makes a wrong key or a missing value a type error", () => {
    // These lines never run. `npm run typecheck` fails if they stop being errors.
    const never = () => {
      // @ts-expect-error no such key
      t("en", "no.such.key");
      // @ts-expect-error the {time} value is missing
      t("en", "data.airFrom");
    };
    expect(never).toBeTypeOf("function");
  });
});
