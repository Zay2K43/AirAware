// The one shape of public/data/airaware.json: the app reads it and the collector writes it.
import * as z from "zod/mini";

export const pollutants = ["ozone", "pm25", "pm10", "no2", "co", "so2"] as const;
/** In order from best to worst. */
export const categories = ["good", "moderate", "usg", "unhealthy", "veryUnhealthy", "hazardous"] as const;
export const sourceIds = ["airnowForecast", "airnowReading", "noaaOzone", "noaaPm25", "nwsHeat"] as const;

const time = z.iso.datetime();
const date = z.iso.date();
// Three different number types, so one can never be put where another belongs.
const aqi = z.number().brand<"Aqi">();
const ozonePpb = z.number().brand<"OzonePpb">();
const pm25Ugm3 = z.number().brand<"Pm25Ugm3">();

const source = z.object({
  status: z.enum(["ok", "stale", "failed", "not_expected"]),
  issuedAt: z.nullable(time),
  issuedDate: z.nullable(date),
  fetchedAt: z.nullable(time),
  validFrom: z.nullable(time),
  validTo: z.nullable(time),
  credit: z.string(),
  note: z.nullable(z.string()),
});

const forecast = z.object({
  validDate: date,
  issuedDate: date,
  pollutant: z.enum(pollutants),
  category: z.enum(categories),
  aqi: z.nullable(aqi),
  isPrimary: z.boolean(),
});

const reading = z.object({
  observedAt: time,
  pollutant: z.enum(pollutants),
  category: z.enum(categories),
  aqi: z.nullable(aqi),
});

const hour = z.object({
  at: time,
  modelOzonePpb: z.optional(ozonePpb),
  modelPm25Ugm3: z.optional(pm25Ugm3),
  heat: z.optional(z.object({ measure: z.enum(["wbgtF", "heatIndexF"]), value: z.number() })),
});

export const airDataSchema = z.object({
  schema: z.literal("1.0"),
  generatedAt: time,
  paused: z.object({ active: z.boolean(), reason: z.nullable(z.string()), since: z.nullable(time) }),
  sources: z.object({
    airnowForecast: source,
    airnowReading: source,
    noaaOzone: source,
    noaaPm25: source,
    nwsHeat: source,
  }),
  region: z.object({ name: z.string(), forecasts: z.array(forecast), readings: z.array(reading) }),
  areas: z.record(z.string(), z.array(hour)),
});

export type AirData = z.infer<typeof airDataSchema>;
export type Source = z.infer<typeof source>;
export type Forecast = z.infer<typeof forecast>;
export type Reading = z.infer<typeof reading>;
export type Hour = z.infer<typeof hour>;
export type Aqi = z.infer<typeof aqi>;
export type Ozone = z.infer<typeof ozonePpb>;
export type Pm25 = z.infer<typeof pm25Ugm3>;
export type Pollutant = (typeof pollutants)[number];
export type Category = (typeof categories)[number];

export type ParseResult =
  | { ok: true; data: AirData }
  | { ok: false; reason: "invalid" | "unknownVersion"; detail: string };

export function parseAirData(input: unknown): ParseResult {
  const version = (input as { schema?: unknown } | null)?.schema;
  if (typeof version === "string" && version !== "1.0") {
    return { ok: false, reason: "unknownVersion", detail: `unknown data version ${version}` };
  }
  const result = airDataSchema.safeParse(input);
  if (result.success) return { ok: true, data: result.data };
  const detail = result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
  return { ok: false, reason: "invalid", detail };
}
