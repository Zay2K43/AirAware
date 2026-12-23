import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildSample } from "../shared/samples";
import { joinSite } from "./join-lib";

const real = (generatedAt: string) => {
  const file = buildSample("good-day", "2027-04-12", generatedAt) as { sources: Record<string, { credit: string }> };
  for (const source of Object.values(file.sources)) source.credit = "EPA AirNow";
  return JSON.stringify(file);
};
const older = real("2027-04-12T10:07:00.000Z");
const newer = real("2027-04-12T11:37:00.000Z");

async function setUp(...contents: string[]) {
  const folder = await mkdtemp(join(tmpdir(), "join-"));
  const build = join(folder, "out");
  const files = await Promise.all(
    contents.map(async (text, i) => {
      const path = join(folder, `${i}.json`);
      await writeFile(path, text);
      return path;
    }),
  );
  const published = () => readFile(join(build, "data/airaware.json"), "utf8");
  return { build, files, published };
}

describe("joining the app build with a data file", () => {
  it.each([[[older, newer]], [[newer, older]]])("keeps the newer of two files, in either order", async (contents) => {
    const { build, files, published } = await setUp(...contents);
    await joinSite(build, files);
    expect(await published()).toBe(newer);
  });

  it("skips a file that is broken, missing or made up", async () => {
    const sample = JSON.stringify(buildSample("good-day", "2027-04-12", "2027-04-12T23:00:00.000Z"));
    const { build, files, published } = await setUp("<html>", '{"schema":"1.0"}', sample, older);
    await joinSite(build, [...files, "/no/such/file.json"]);
    expect(await published()).toBe(older);
  });

  it("refuses to publish when no file is valid", async () => {
    const { build, files, published } = await setUp("{}");
    await expect(joinSite(build, files)).rejects.toThrow(/no valid data file/);
    await expect(published()).rejects.toThrow();
  });
});
