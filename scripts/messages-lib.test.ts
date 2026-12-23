import { describe, expect, it } from "vitest";
import { checkCatalogs, findHardcodedText } from "./messages-lib";

const es = (text: string, status = "draft") => ({ text, status });

describe("checkCatalogs", () => {
  it("accepts matching catalogs", () => {
    expect(checkCatalogs({ a: "At {time}." }, { a: es("A las {time}.") }, { a: ["time"] })).toEqual([]);
  });

  it("names a key missing from either language", () => {
    expect(checkCatalogs({ a: "A" }, {}, {}).join()).toContain('"a" is missing from es.json');
    expect(checkCatalogs({}, { b: es("B") }, {}).join()).toContain('"b" is missing from en.json');
  });

  it("fails when the blanks differ between languages", () => {
    expect(checkCatalogs({ a: "At {time}." }, { a: es("En {area}.") }, { a: ["time"] }).join()).toContain("blanks differ");
  });

  it("fails on an unknown blank, a wrong blank list and a bad status", () => {
    expect(checkCatalogs({ a: "{name}" }, { a: es("{name}") }, { a: ["name"] }).join()).toContain("{name} is not allowed");
    expect(checkCatalogs({ a: "{time}" }, { a: es("{time}") }, {}).join()).toContain("blanks.ts");
    expect(checkCatalogs({ a: "A" }, { a: es("A", "done") }, {}).join()).toContain("status");
  });
});

describe("findHardcodedText", () => {
  it("finds text typed straight into a component", () => {
    expect(findHardcodedText("x.tsx", "export const X = () => <p>Hello</p>;")).toEqual(['x.tsx:1 "Hello"']);
    expect(findHardcodedText("x.tsx", 'export const X = () => <nav aria-label="Menu" />;')).toHaveLength(1);
    expect(findHardcodedText("x.tsx", 'export const X = () => <p>{"Hi"}</p>;')).toHaveLength(1);
  });

  it("allows text that comes from the catalog, and punctuation", () => {
    const source = 'export const X = () => <p className="a">{t("en", "app.name")} · 4</p>;';
    expect(findHardcodedText("x.tsx", source)).toEqual([]);
  });
});
