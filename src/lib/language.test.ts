import { describe, expect, it } from "vitest";
import { pickLanguage } from "./language";

describe("pickLanguage", () => {
  it("chooses Spanish for any Spanish browser", () => {
    expect(pickLanguage("es")).toBe("es");
    expect(pickLanguage("es-MX")).toBe("es");
    expect(pickLanguage("ES-us")).toBe("es");
  });

  it("chooses English for everything else", () => {
    expect(pickLanguage("en-US")).toBe("en");
    expect(pickLanguage("fr")).toBe("en");
    expect(pickLanguage(undefined)).toBe("en");
  });
});
