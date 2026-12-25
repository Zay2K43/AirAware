# The daily audit

Every early morning GitHub checks everything published the day before:

- No answer for any area, activity or time was more lenient than the minimum in `scripts/audit/minimum-advice.json`. That table is written by hand, not copied from the app's rules.
- The published category and AQI match AirNow's own file, read by a second, separate reader.

- Every file was actually checked. A file that can't be read, or that has no copy of AirNow's file to compare with, makes the audit fail.

The weekly summary also shows the longest time with no file. A long gap means the collector ran late.

Results are on the `records` branch in `audit/`, with a summary every Monday.

## If it fails

GitHub emails you that the **audit** run failed (and Healthchecks.io does too, once set up).

1. Open GitHub, **Actions**, **audit**, the failed run. It names the file, area, activity and rule.
2. If an answer was too lenient, **pause advice now** (docs/PAUSE.md).
3. Then tell me what the run says.

## To switch on the second email

At healthchecks.io add a check named `audit` with a period of 1 day, and save its address as the GitHub secret `HC_AUDIT`.

## To prove the alarm works

**Actions**, **audit**, **Run workflow**, type `yes` in the practice box. The run fails on purpose and you should get the email.
