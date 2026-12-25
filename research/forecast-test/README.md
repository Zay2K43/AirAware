# Forecast test (stage 8)

Research code only; the app does not use it.

**Moderate or worse day:** an 8-hour average of measured ozone, starting in that Houston day and with at least 6 hours present, reached 55 ppb or more at one of the chosen monitors.

- `download.ts`, `report.ts` → `REPORT.md`: what the monitors measured in 2026.
- `noaa_archive.py`: what NOAA had forecast, run on GitHub (**Actions → research noaa archive**).
- `pass-marks.json`: the marks, written down before any scoring.
- `score.ts`: the contest between exact hours, parts of the day and the morning rule.
  `npm run score` (archive, step 8.3) and `npm run score:live -- FIRST LAST` (step 11.3) refuse to
  run until the marks say `"status": "agreed"`, committed on its own.

How the marks are read: one "day" is one monitor on one Moderate-or-worse day. "The day's peak
hours" are the worst stretch of the same length as the suggestion. The morning rule is a start at
6 am for the length of the activity.
