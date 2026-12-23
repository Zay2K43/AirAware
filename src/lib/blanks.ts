/** Messages that have blanks, and which ones. `npm run check` keeps this in step with the catalogs. */
export const blanks = {
  "data.airFrom": ["time"],
  "air.aqi": ["value"],
  "adjust.atTime": ["time"],
} as const;
