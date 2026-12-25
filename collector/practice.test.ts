import { describe, expect, it } from "vitest";
import { airNowFile } from "./sources/airnow";
import { breakFor } from "./practice";

const urls = {
  airnow: airNowFile,
  heat: "https://api.weather.gov/points/29.76,-95.37",
  ozone: "https://mapservices.weather.noaa.gov/raster/rest/services/air_quality/ndgd_ozone_1hr_avg_time_bc/ImageServer?f=json",
  particles: "https://mapservices.weather.noaa.gov/raster/rest/services/air_quality/ndgd_apm25_hr01_bc/ImageServer?f=json",
};

describe("breaking one source for a rehearsal", () => {
  it.each(Object.keys(urls) as (keyof typeof urls)[])("breaks %s and nothing else", async (name) => {
    const download = breakFor(name, async () => "real");
    for (const [other, url] of Object.entries(urls)) {
      if (other === name) await expect(download(url)).rejects.toThrow("practice");
      else await expect(download(url)).resolves.toBe("real");
    }
  });

  it("changes nothing when no rehearsal is asked for", async () => {
    await expect(breakFor("", async () => "real")(urls.airnow)).resolves.toBe("real");
    await expect(breakFor(undefined, async () => "real")(urls.heat)).resolves.toBe("real");
  });

  it("refuses a name it does not know, so a typing mistake is noticed", () => {
    expect(() => breakFor("ozne", async () => "real")).toThrow("airnow, heat, ozone, particles, invalid-file");
  });
});
