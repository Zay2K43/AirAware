import { afterEach, describe, expect, it, vi } from "vitest";
import { withBasePath } from "./paths";

afterEach(() => vi.unstubAllEnvs());

describe("withBasePath", () => {
  it("leaves the path alone when there is no base path", () => {
    vi.stubEnv("NEXT_PUBLIC_BASE_PATH", "");
    expect(withBasePath("/data/airaware.json")).toBe("/data/airaware.json");
    expect(withBasePath("data/airaware.json")).toBe("/data/airaware.json");
  });

  it("puts the base path in front", () => {
    vi.stubEnv("NEXT_PUBLIC_BASE_PATH", "/AirAware");
    expect(withBasePath("/data/airaware.json")).toBe("/AirAware/data/airaware.json");
    expect(withBasePath("data/airaware.json")).toBe("/AirAware/data/airaware.json");
  });
});
