# Forecast test (stage 8)

Research code only; the app does not use it.

**Moderate or worse day:** an 8-hour average of measured ozone, starting in that Houston day and with at least 6 hours present, reached 55 ppb or more at one of the chosen monitors.

- `download.ts`, `report.ts` → `REPORT.md`: what the monitors measured in 2026.
- `noaa_archive.py`: what NOAA had forecast, run on GitHub (**Actions → research noaa archive**).
- `pass-marks.json`: the marks, written down before any scoring.
