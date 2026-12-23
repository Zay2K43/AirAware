# AirAware

A free Houston web app that helps parents of children with asthma time outdoor activity. Work in progress.

| To | Type |
| --- | --- |
| Install (once) | `npm install` then `npx playwright install chromium` |
| Run | `npm run dev` |
| Check | `npm run check` |

## The live site
https://zay2k43.github.io/AirAware/

Every change merged into `main` is tested and then put online. If a test fails, the previous version stays up. New data is added to the last tested build twice an hour; see docs/PUBLISHING.md.

### Going back to an earlier version
1. On GitHub, open **Pull requests**, then **Closed**, and open the change that caused the problem.
2. Click **Revert**, then create and merge the pull request it offers.
3. The older version is online again a few minutes later. Nothing is erased, so you can bring the change back the same way.

## Fresh data
The `collect` job runs at 7 and 37 minutes past every hour. GitHub may start scheduled jobs late, and it switches schedules off in public repositories after 60 days without any activity. The alerts from step 7.4 catch both.
