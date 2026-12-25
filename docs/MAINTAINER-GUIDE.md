# Looking after AirAware

For someone who has never seen this project. Everything happens on github.com, in the **AirAware** repository. "Actions" is the tab listing the jobs that run by themselves. A "run" is one time a job ran: green tick means it worked, red cross means it did not.

## Weekly check (10 minutes)

1. Open the site in English and Spanish. Make a choice and read the answer. Check the "Air data from" time is today's.
2. Open **Actions**. The newest **collect**, **audit** and **live-check** runs should be green.
3. In the branch list choose **records**, open **audit** and **live**, and read Monday's summaries. "Too-lenient answers" must be 0.
4. Read any GitHub or Healthchecks.io emails you skipped.

## When an alert email arrives

| Email | Do this |
| --- | --- |
| **audit** failed | Follow docs/AUDIT.md. If an answer was too lenient, pause first. |
| `run` (nothing published) | Actions → **collect**. If it is switched off, press **Enable workflow**. Then **Run workflow**. |
| `airnow-forecast`, `airnow-reading`, `heat`, `ozone`, `particles` | Follow the table in docs/ALERTS.md. |
| `audit` from Healthchecks.io only | The audit did not run. Actions → **audit** → **Run workflow**. |
| Any other "run failed" from GitHub | Open the run, copy the red lines, and ask for help. If advice could be wrong, pause first. |

## Pause and resume

1. Actions → **Pause or resume advice** → **Run workflow**.
2. Choose **pause** or **resume**, type a short reason with no names, and press the green button.
3. Reload the site after two minutes. Details: docs/PAUSE.md.

When in doubt, pause. Parents still get the safety sentence and the AirNow link.

## Go back to an earlier version

1. Open **Pull requests**, then **Closed**. Find the change that caused the problem.
2. Open it and press **Revert**, then **Create pull request**.
3. Wait for the green tick on **check**, then press **Merge pull request**.
4. Wait for **deploy** to finish, then reload the site.
5. To return to the newest version, revert that revert the same way.

If the family version is live, also run **Actions → publish for families** after step 3 (docs/FAMILY.md).

## Keep the schedule running

To stop it happening at all: GitHub counts changes to the repository. If nothing has changed for
about six weeks, merge any small change (for example, the date of your last review in
docs/PROGRESS.md) through a pull request.

GitHub switches timed jobs off in a public repository after about 60 days without activity. It emails you first.

1. If that email arrives, open **Actions**, pick each job it names and press **Enable workflow**.
2. The weekly check also catches this: an old "Air data from" time means a job has stopped.

## Yearly review (before March, and when agency guidance changes)

1. Ask your developer to run `npm run approvals:status`. It lists the approvals still missing.
2. Have both clinicians review again at `/preview/clinical-review/`, checking the current EPA and National Weather Service guidance.
3. Check every source still works: run **collect** and read its run page.
4. Have the privacy page and disclaimer reviewed if anything changed.
5. Write the date of the review in docs/PROGRESS.md.

## Words used here

- **Repository:** the folder of the project on GitHub.
- **Pull request:** a proposed change, checked before it is added.
- **Merge:** add the change.
- **Branch:** a separate copy of the files. **records** is the branch that holds the logs.
- **Deploy:** put the newest tested app online.
- **Revert:** undo a change by adding its opposite.
