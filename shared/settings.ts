// config/settings.json, checked as soon as it is loaded, so a bad file fails the build.
import * as z from "zod/mini";
import file from "../config/settings.json" with { type: "json" };

export const activityIds = ["recess", "park", "sports"] as const;
export type ActivityId = (typeof activityIds)[number];

const hour = z.int().check(z.gte(0), z.lte(24));

export const settingsSchema = z.object({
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

export type Settings = z.infer<typeof settingsSchema>;
export const settings: Settings = settingsSchema.parse(file);
