import { describe, expect, it } from "vitest";
import es from "../messages/es.json";
import { applyReview, drafts, type Spanish } from "./spanish-lib";
import { fingerprint } from "../shared/fingerprint";

const en = { "a.one": "Go ahead at {time}.", "a.two": "Stop." };
const spanish = (): Spanish => ({ "a.one": { text: "Siga a las {time}.", status: "draft" }, "a.two": { text: "Pare.", status: "draft" } });
const print = (key: keyof typeof en, text = spanish()[key]!.text) => fingerprint(en[key], text);
const review = (items: object[]) => ({ role: "Spanish reviewer", date: "2027-01-10", items });

describe("Spanish approval", () => {
  it("counts an approval and records who, when and what", () => {
    const { result, changes } = applyReview(en, spanish(), review([{ key: "a.one", decision: "approve", fingerprint: print("a.one") }]));
    expect(result["a.one"]).toEqual({
      text: "Siga a las {time}.",
      status: "approved",
      approval: { role: "Spanish reviewer", date: "2027-01-10", fingerprint: print("a.one") },
    });
    expect(drafts(en, result)).toEqual(["a.two"]);
    expect(changes).toEqual(["a.one: approved"]);
  });

  it.each([
    ["the English changes", { ...en, "a.one": "Go at {time}." }, "Siga a las {time}."],
    ["the Spanish changes", en, "Vaya a las {time}."],
  ])("reopens it when %s", (_, english, text) => {
    const { result } = applyReview(en, spanish(), review([{ key: "a.one", decision: "approve", fingerprint: print("a.one") }]));
    result["a.one"]!.text = text;
    expect(drafts(english, result)).toContain("a.one");
  });

  it("does not count an approval with the wrong fingerprint", () => {
    const { result, changes } = applyReview(en, spanish(), review([{ key: "a.one", decision: "approve", fingerprint: "0000" }]));
    expect(result["a.one"]!.status).toBe("draft");
    expect(changes[0]).toContain("changed since it was reviewed");
  });

  it("applies a correction as the reviewer's own wording", () => {
    const item = { key: "a.one", decision: "correct", correction: "Adelante a las {time}.", fingerprint: print("a.one") };
    const { result, changes } = applyReview(en, spanish(), review([item]));
    expect(result["a.one"]!.text).toBe("Adelante a las {time}.");
    expect(drafts(en, result)).toEqual(["a.two"]);
    expect(changes).toEqual(["a.one: Siga a las {time}. -> Adelante a las {time}."]);
  });

  it("refuses a correction that loses a blank", () => {
    const item = { key: "a.one", decision: "correct", correction: "Adelante.", fingerprint: print("a.one") };
    const { result, changes } = applyReview(en, spanish(), review([item]));
    expect(result["a.one"]!.text).toBe("Siga a las {time}.");
    expect(changes[0]).toContain("{time}");
  });

  it("keeps EPA's Spanish category names", () => {
    expect(["good", "moderate", "usg", "unhealthy", "veryUnhealthy", "hazardous"].map((c) => es[`category.${c}` as keyof typeof es].text)).toEqual(
      ["Bueno", "Moderado", "Insalubre para grupos sensibles", "Insalubre", "Muy insalubre", "Peligroso"],
    );
  });
});
