import { describe, expect, it } from "vitest";
import { findBlocked, gradeLevel, pageText, validateExceptions } from "./wording-lib";

const words = ["safe", "seguro", "sin riesgo"];

describe("findBlocked", () => {
  it("catches a blocked word in each language, in any letter case", () => {
    expect(findBlocked("Find a SAFE time.", words)).toEqual(["safe"]);
    expect(findBlocked("Es Seguro salir.", words)).toEqual(["seguro"]);
    expect(findBlocked("Juegue sin riesgo.", words)).toEqual(["sin riesgo"]);
  });

  it("ignores a longer word that only contains a blocked one", () => {
    expect(findBlocked("The safety sentence. Asegurado.", words)).toEqual([]);
  });
});

describe("validateExceptions", () => {
  it("rejects an exception without a written reason", () => {
    expect(validateExceptions([{ key: "a", word: "safe", reason: " " }])).toHaveLength(1);
    expect(validateExceptions([{ key: "a", word: "safe", reason: "Quoted from AirNow." }])).toEqual([]);
  });
});

describe("pageText and gradeLevel", () => {
  it("keeps only the words a visitor reads", () => {
    expect(pageText('<style>.safe{}</style><p>Hello <b>there</b></p><script>var safe</script>')).toBe("Hello there");
  });

  it("rates long words and sentences as harder", () => {
    expect(gradeLevel("The cat sat.")).toBeLessThan(3);
    expect(gradeLevel("Meteorological considerations necessitate comprehensive organizational deliberation.")).toBeGreaterThan(12);
  });
});
