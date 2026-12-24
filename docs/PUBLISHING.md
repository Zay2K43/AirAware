# How fresh data reaches a phone

1. **App release** (`deploy.yml`, when a change is merged): the checks run, the app is built, and the finished build is saved on the GitHub release named `app-live`.
2. **Data** (`collect.yml`, at :07 and :37): the sources are read and the data file is stored for 90 days.
3. **Publishing** (`publish.yml`, used by both): takes the saved build, adds the newest valid data file (never a made-up sample, never older than what is live) and puts it on GitHub Pages. Only one publication runs at a time.

## How long it takes

From the end of a collector run until a browser receives the new file, measured on 2026-12-23:

| Test | Time |
| --- | --- |
| 1 | 110 seconds |
| 2 | 53 seconds |
| 3 | 55 seconds |

So usually one to two minutes. GitHub Pages may keep a copy for up to about ten minutes. (A first third test was thrown away because the measuring computer fell asleep.)
