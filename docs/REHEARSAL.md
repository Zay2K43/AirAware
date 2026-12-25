# Failure rehearsal

Do one row at a time on the live test site, during the day. Fill in the last two columns, then tell me before starting the next.

**Site:** https://zay2k43.github.io/AirAware/ (reload it after each step).
**"Break it" for rows 1 to 4 and 6:** GitHub → **Actions** → **collect** → **Run workflow** → type the word in the practice box → green button.
**Put it back (same rows):** run **collect** again with the box empty.

The data alerts wait 2 hours before emailing, and only work once Healthchecks.io is set up (docs/ALERTS.md). A normal scheduled run can repair a broken source before the email is due. To test an email, disable nothing else: run the practice every 30 minutes for 2 hours, or skip the email column.

| # | What we break | How | What the screen should show | Which email | How to prove it is back | Real result | Time taken |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | AirNow | practice `airnow` | The same advice: the last good forecast is kept. The run's page says airnow failed. | `airnow-forecast` | Run page shows airnowForecast ok | | |
| 2 | Heat | practice `heat` | The same advice until the heat forecast is 12 hours old, then "Heat is not included". | `heat` | nwsHeat ok | | |
| 3 | Ozone | practice `ozone` | The same better time until the forecast run is 30 hours old, then "can't compare times". | `ozone` | noaaOzone ok | | |
| 4 | Fine particles | practice `particles` | As row 3. | `particles` | noaaPm25 ok | | |
| 5 | The schedule | Actions → collect → **⋯** → **Disable workflow** | No change at first. After the data ages out: "We don't have enough current data." | `run` after about 2 to 3 hours | **Enable workflow**, then **Run workflow**; the "Air data from" time moves | | |
| 6 | An invalid data file | practice `invalid-file` | No change: publishing refuses the file and keeps the live one. The run ends with a red step, which GitHub emails you about. The next morning's audit also reports this one file. | GitHub "run failed" | The next normal run is green | | |
| 7 | Pause, then resume | docs/PAUSE.md | "We don't have enough current data.", then advice again | none | Advice is back | Works (tested 2026-12-23) | pause 74 s, resume 54 s |
| 8 | Go back to an earlier app version, then return | docs/MAINTAINER-GUIDE.md, "Go back" | The earlier screen, then the newest | none | The newest screen is back | | |
