import { describe, expect, it } from "vitest";
import { settings } from "./settings";

describe("settings", () => {
  it("allows activity from 6 am to 8 pm", () => {
    expect(settings.allowedHours).toEqual({ first: 6, last: 20 });
  });

  it("describes the three activities", () => {
    expect(settings.activities.map((a) => [a.id, a.minutes, a.duration, a.effort])).toEqual([
      ["recess", 60, "short", "mixed"],
      ["park", 120, "long", "light"],
      ["sports", 120, "long", "hard"],
    ]);
  });
});
