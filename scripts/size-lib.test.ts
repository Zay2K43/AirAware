import { describe, expect, it } from "vitest";
import { overBudget, pageFiles } from "./size-lib";

describe("size budgets", () => {
  it("finds the scripts and styles a modern browser downloads", () => {
    const html = `<link rel="stylesheet" href="/_next/a.css" data-precedence="next"/><link rel="preload" as="script" href="/_next/b.js"/>
      <script src="/_next/b.js" async=""></script><script src="/_next/old.js" noModule=""></script><script>inline()</script>
      <link rel="icon" href="/favicon.ico"/>`;
    expect(pageFiles(html)).toEqual(["/_next/a.css", "/_next/b.js"]);
  });

  it("fails only above the limit", () => {
    expect(overBudget([{ name: "code", bytes: 200 * 1024, limit: 200 * 1024 }])).toEqual([]);
    expect(overBudget([{ name: "code", bytes: 200 * 1024 + 1, limit: 200 * 1024 }])).toEqual(["code is over its limit"]);
  });
});
