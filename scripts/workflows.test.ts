// GitHub only reads workflow files after a merge, so a YAML slip would otherwise go unnoticed.
import { readdir, readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const folder = ".github/workflows";

describe("workflow files", () => {
  it("never puts a colon and a space in an unquoted one-line value, which YAML cannot read", async () => {
    const broken: string[] = [];
    for (const file of await readdir(folder)) {
      let block = -1; // indentation of an open "|" block, whose text may hold anything
      for (const [i, line] of (await readFile(`${folder}/${file}`, "utf8")).split("\n").entries()) {
        const indent = line.search(/\S/);
        if (block >= 0 && (indent < 0 || indent > block)) continue;
        block = -1;
        const value = /^\s*(?:- )?[\w.-]+: (.*)$/.exec(line)?.[1];
        if (value === undefined) continue;
        if (/^[|>]/.test(value)) block = line.indexOf(line.trim().replace(/^- /, ""));
        else if (!/^["'[{$]/.test(value) && /: |:$/.test(value.replace(/\s+#.*$/, ""))) broken.push(`${file}:${i + 1}`);
      }
    }
    expect(broken).toEqual([]);
  });
});

// A workflow that runs the checks without a browser the tests need stops publishing.
it("installs both test browsers wherever the checks run", async () => {
  const running = [];
  for (const file of await readdir(folder)) {
    const text = await readFile(`${folder}/${file}`, "utf8");
    if (!text.includes("npm run check\n")) continue;
    running.push(file);
    expect(text, file).toContain("playwright install --with-deps chromium webkit\n");
  }
  expect(running.sort()).toEqual(["check.yml", "deploy.yml", "family.yml"]);
});
