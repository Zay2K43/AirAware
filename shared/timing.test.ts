import { describe, expect, it } from "vitest";
import areasFile from "../config/areas.json";
import file from "../config/settings.json";
import { areasSchema } from "./areas";
import { settingsSchema } from "./settings";

const clone = <T>(value: T): T => structuredClone(value);
const settingsWith = (change: (s: typeof file) => void) => {
  const copy = clone(file);
  change(copy);
  return settingsSchema.safeParse(copy).success;
};
const areasWith = (change: (a: typeof areasFile) => void) => {
  const copy = clone(areasFile);
  change(copy);
  return areasSchema.safeParse(copy).success;
};

describe("timing settings", () => {
  it("accepts the real files", () => {
    expect(settingsWith(() => {})).toBe(true);
    expect(areasWith(() => {})).toBe(true);
    expect(file.timing).toEqual({
      mode: "parts",
      status: "test",
      parts: { morning: { start: 6, end: 11 }, midday: { start: 11, end: 15 }, afternoon: { start: 15, end: 20 } },
      minDifference: { status: "test", ozonePpb: 5, pm25Ugm3: 5 },
    });
  });

  it("rejects an unknown mode", () => {
    expect(settingsWith((s) => (s.timing.mode = "hour"))).toBe(false);
  });

  it("rejects parts that overlap", () => {
    expect(settingsWith((s) => (s.timing.parts.midday.start = 10))).toBe(false);
  });

  it("rejects a gap between parts", () => {
    expect(settingsWith((s) => (s.timing.parts.midday.start = 12))).toBe(false);
  });

  it("rejects parts that do not fill the allowed hours", () => {
    expect(settingsWith((s) => (s.timing.parts.morning.start = 7))).toBe(false);
    expect(settingsWith((s) => (s.timing.parts.afternoon.end = 19))).toBe(false);
  });

  it("rejects a repeated area id", () => {
    expect(areasWith((a) => (a[1].id = a[0].id))).toBe(false);
  });

  it("rejects a point outside Houston", () => {
    expect(areasWith((a) => (a[0].latitude = 30.4))).toBe(false);
    expect(areasWith((a) => (a[0].latitude = 29.2))).toBe(false);
    expect(areasWith((a) => (a[0].longitude = -96.1))).toBe(false);
    expect(areasWith((a) => (a[0].longitude = -94.7))).toBe(false);
  });
});
