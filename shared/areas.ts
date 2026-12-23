// config/areas.json, checked as soon as it is loaded.
import * as z from "zod/mini";
import file from "../config/areas.json" with { type: "json" };

export const areasSchema = z
  .array(
    z.object({
      id: z.string().check(z.minLength(1)),
      name: z.object({ en: z.string().check(z.minLength(1)), es: z.string().check(z.minLength(1)) }),
      // A rough box around Houston, to catch a mistyped point.
      latitude: z.number().check(z.gte(29.3), z.lte(30.3)),
      longitude: z.number().check(z.gte(-96), z.lte(-94.8)),
      status: z.enum(["test", "approved"]),
    }),
  )
  .check(z.refine((areas) => new Set(areas.map((a) => a.id)).size === areas.length, "an area id is repeated"));

export const areas = areasSchema.parse(file);
