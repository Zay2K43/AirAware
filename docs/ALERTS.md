# Alerts

Healthchecks.io emails you when a signal stops arriving. Each check expects one every 30 minutes, with 2 hours of grace: one late run stays quiet, and a real outage sends an email within 3 hours. It receives only the signal, nothing about visitors.

## To switch alerts on

1. Make a free account at healthchecks.io.
2. Create six checks named `run`, `airnow-forecast`, `airnow-reading`, `heat`, `ozone` and `particles`, each with period 30 minutes and grace 2 hours.
3. On GitHub: **Settings**, **Secrets and variables**, **Actions**, **New repository secret**. Add each check's address as `HC_RUN`, `HC_AIRNOW_FORECAST`, `HC_AIRNOW_READING`, `HC_HEAT`, `HC_OZONE` and `HC_PARTICLES`.

## What each email means, and the first thing to do

| Check | Means | First thing to do |
| --- | --- | --- |
| run | Nothing was published for over 2 hours. | GitHub, **Actions**, **collect**: is it switched on, and what does the newest run say? Start one with **Run workflow**. |
| airnow-forecast | AirNow's forecast has not been read. Without it the app gives no advice. | Open the newest collect run and read the note for `airnowForecast`. If advice could be wrong, pause (docs/PAUSE.md). |
| airnow-reading | No current Houston reading. The app says it uses the forecast only. | Often AirNow simply has no Houston reading. Check airnow.gov. |
| heat | The Weather Service has not been read. Heat drops out after 12 hours. | Read the note for `nwsHeat`. It usually recovers by itself. |
| ozone | NOAA ozone has not been read. The app may stop comparing times. | Read the note for `noaaOzone`. |
| particles | NOAA fine particles have not been read. | Read the note for `noaaPm25`. |

## Real tests

Not done yet: they need the account above. (a) Switch the schedule off until the `run` email arrives. (b) Break one source until its email arrives. Write the times here.
