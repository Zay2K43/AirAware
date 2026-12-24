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

describe("the pause switch", () => {
  const now = "2027-04-12T12:00:00.000Z";
  const paused = (text: string) => JSON.parse(text).paused as { active: boolean; reason: string | null };
  const live = (active: boolean) =>
    JSON.stringify({ ...JSON.parse(older), paused: { active, reason: active ? "checking a rule" : null, since: active ? now : null } });
  const on = JSON.stringify({ active: true, reason: "checking a rule", since: now });

  async function publish(pauseFile: string | null, ...contents: string[]) {
    const { build, files, published } = await setUp(...contents);
    const path = join(build, "..", "pause.json");
    if (pauseFile !== null) await writeFile(path, pauseFile);
    await joinSite(build, files, { pauseFile: path, liveFile: files[0]! });
    return published();
  }

  it("pauses even when a newer collected file says otherwise", async () => {
    expect(paused(await publish(on, live(false), newer))).toMatchObject({ active: true, reason: "checking a rule" });
  });

  it("resumes only when the pause file says so", async () => {
    const off = JSON.stringify({ active: false, reason: null, since: null });
    expect(paused(await publish(off, live(true), newer)).active).toBe(false);
  });

  it.each([null, "not json", '{"active":"yes"}'])("never lifts a pause because the pause file is %s", async (file) => {
    expect(paused(await publish(file, live(true), newer)).active).toBe(true);
    expect(paused(await publish(file, live(false), newer)).active).toBe(false);
  });

  it("publishes nothing when neither the pause file nor the live file can be read", async () => {
    await expect(publish(null, "<html>", newer)).rejects.toThrow(/pause state/);
  });
});
