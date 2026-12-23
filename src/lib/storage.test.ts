import { readdir, readFile } from "node:fs/promises";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readSaved, save, storageKey } from "./storage";

function fakeStorage(initial?: string) {
  const items = new Map(initial === undefined ? [] : [[storageKey, initial]]);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  });
  return items;
}
afterEach(() => vi.unstubAllGlobals());

const full = { areaId: "central", activityId: "sports", startHour: 16, language: "es" } as const;

describe("saved choices", () => {
  it("uses one entry named airaware.v1", () => {
    const items = fakeStorage();
    save(full);
    expect([...items.keys()]).toEqual(["airaware.v1"]);
    expect(readSaved()).toEqual(full);
  });

  it("adds to what is already saved", () => {
    fakeStorage();
    save(full);
    save({ startHour: "flexible" });
    expect(readSaved()).toEqual({ ...full, startHour: "flexible" });
  });

  it.each([
    ["an unknown area", { ...full, areaId: "moon" }, "areaId"],
    ["an unknown activity", { ...full, activityId: "chess" }, "activityId"],
    ["an impossible time", { ...full, startHour: 3 }, "startHour"],
    ["an unknown language", { ...full, language: "fr" }, "language"],
  ])("drops only %s", (_, stored, dropped) => {
    fakeStorage(JSON.stringify(stored));
    const expected: Record<string, unknown> = { ...full };
    delete expected[dropped];
    expect(readSaved()).toEqual(expected);
  });

  it.each(["not json", "7", "null", "[]"])("ignores a damaged entry: %s", (text) => {
    fakeStorage(text);
    expect(readSaved()).toEqual({});
  });

  it("works without complaint when storage is blocked", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });
    expect(readSaved()).toEqual({});
    expect(() => save(full)).not.toThrow();
  });

  it("is the only file that touches local storage", async () => {
    const files = (await readdir("src", { recursive: true })).filter((f) => /\.tsx?$/.test(f) && !f.includes(".test."));
    const users = [];
    for (const file of files) {
      if (/\blocalStorage\b/.test(await readFile(`src/${file}`, "utf8"))) users.push(file);
    }
    expect(users).toEqual(["lib/storage.ts"]);
  });
});
