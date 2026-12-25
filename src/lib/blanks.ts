/** Messages that have blanks, and which ones. `npm run check` keeps this in step with the catalogs. */
export const blanks = {
  "why.forecast": ["date"],
  "why.reading": ["time"],
  "why.model": ["time"],
  "why.heat": ["time"],
  "data.airFrom": ["time"],
  "rules.from": ["value"],
  "air.aqi": ["value"],
  "panel.before": ["end"],
  "panel.beforeOne": ["end"],
  "panel.after": ["start"],
  "panel.afterOne": ["start"],
  "panel.range": ["start", "end"],
  "adjust.atTime": ["time"],
  "day.answerIsFor": ["date"],
} as const;
