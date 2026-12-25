// config/settings.json, checked as soon as it is loaded, so a bad file fails the build.
import * as z from "zod/mini";
import file from "../config/settings.json" with { type: "json" };

export const activityIds = ["recess", "park", "sports"] as const;
export type ActivityId = (typeof activityIds)[number];

const hour = z.int().check(z.gte(0), z.lte(24));

export const partNames = ["morning", "midday", "afternoon"] as const;
export type PartName = (typeof partNames)[number];

const part = z.object({ start: hour, end: hour });
const status = z.enum(["test", "approved"]);

const timing = z.object({
  mode: z.enum(["hours", "parts", "morning"]),
  status,
  parts: z.object({ morning: part, midday: part, afternoon: part }),
  minDifference: z.object({ status, ozonePpb: z.number().check(z.positive()), pm25Ugm3: z.number().check(z.positive()) }),
});

const shape = z.object({
  // Parts of the app that are built but switched off.
  features: z.object({ pollen: z.boolean() }),
  // Draft until a lawyer or privacy reviewer has read the privacy page.
  privacy: z.object({ status: z.enum(["draft", "approved"]) }),
  // Which heat number the collector reads. The two are never mixed.
  heat: z.object({ measure: z.enum(["wbgtF", "heatIndexF"]) }),
  timing,
  allowedHours: z.object({ first: hour, last: hour }),
  ageLimits: z.object({
    status: z.enum(["test", "approved"]),
    airnowForecastMaxIssueDaysAgo: z.int().check(z.gte(0)),
    airnowReadingMaxHours: z.number().check(z.positive()),
    noaaRunMaxHours: z.number().check(z.positive()),
    weatherServiceMaxHours: z.number().check(z.positive()),
  }),
  activities: z.array(
    z.object({
      id: z.enum(activityIds),
      labelKey: z.enum(["activity.recess", "activity.park", "activity.sports"]),
      minutes: z.int().check(z.positive()),
      duration: z.enum(["short", "long"]),
      effort: z.enum(["light", "mixed", "hard"]),
    }),
  ),
});

// The parts of the day must cover the allowed hours exactly, with no gap and no overlap.
export const settingsSchema = shape.check(
  z.refine(({ allowedHours, timing }) => {
    let next = allowedHours.first;
    for (const name of partNames) {
      const { start, end } = timing.parts[name];
      if (start !== next || end <= start) return false;
      next = end;
    }
    return next === allowedHours.last;
  }, "the parts of the day must fill the allowed hours exactly"),
);

export type Settings = z.infer<typeof settingsSchema>;
export const settings: Settings = settingsSchema.parse(file);
