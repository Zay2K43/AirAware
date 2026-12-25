# Progress

| Step | Date | What was done | Open questions |
| --- | --- | --- | --- |
| 0.2 | 2026-12-23 | Added the rulebook and pointer files. | None |
| 1.1 | 2026-12-23 | Set up the empty app in English and Spanish with one check command. Pinned TypeScript 6.0 and ESLint 9, because the lint tools do not support newer ones yet. | In step 1.2 the base path must be /AirAware (capital letters matter). |
| 1.2 | 2026-12-23 | Added automatic publishing to GitHub Pages, the test-version banner, a search-engine block and a base path helper. | None |
| 1.3 | 2026-12-23 | Added the hourly data recorder. NOAA returns at most 20 hours per request, so it asks in 18-hour windows. Rulebook: the copilot may now merge. | Run the report on or after 2027-01-06. Owner also allowed the copilot to merge pull requests. |
| 2.1 | 2026-12-23 | Added color, size and spacing tokens, six reusable pieces and the /preview/ page. Press feedback is a color change, not movement. | Owner may still ask for look changes. |
| 2.2 | 2026-12-23 | Moved all wording into messages/en.json and es.json with a typed lookup, and a check that fails on a missing or mismatched sentence. | All Spanish is a draft until a fluent reviewer approves it. |
| 2.3 | 2026-12-23 | Added the page frame: header, language links, safety sentence, data-age slot, footer, and the Rules and Privacy pages. | None |
| 2.4 | 2026-12-23 | Added the wording guard: blocked safety claims and medicine words in both languages, plus a reading-level warning. | Some sentences read above grade 6; see the check warnings. |
| 3.1 | 2026-12-23 | Defined the data file format, Houston time helpers and 16 made-up sample days. | None |
| 3.2 | 2026-12-23 | The app now downloads the data file, shows its age, and says so when there is not enough data. | None |
| 3.3 | 2026-12-23 | Added the three questions (area, activity, time). Passed hours cannot be chosen. Choices are not saved yet and never leave the page. | Keyboard users press Enter to close a question after arrowing through it. |
| 3.4 | 2026-12-23 | Added the answer card with a labeled sample answer: headline, reason, air category, adjustment. Three versions on /preview/. | Sample answer until step 4.7. |
| 3.5 | 2026-12-23 | Added the better-time panel in every form. It never shows numbers, categories or AQI. | None |
| 3.6 | 2026-12-23 | Built all eight missing, old and finished screens, a full gallery on /preview/, and one screen reader announcement. | Read the gallery and note confusing wording. |
| 3.7 | 2026-12-23 | Design polish: calmer headline wrapping, even summary buttons, gray loading shapes, footer line. A fade was tried and removed: advice should appear at full contrast. | Reviewed by the builder; show it to someone and ask if they would trust it. |
| 4.1 | 2026-12-23 | Defined the advice rule format, the lookup, and a check for broken, overlapping or missing rules. | None |
| 4.2 | 2026-12-23 | The engine finds today's air level from AirNow and refuses old data. | Age limits are test values. |
| 4.3 | 2026-12-23 | Added the twelve air quality rules, data only. | Send rules/air.json to the clinicians. Compare it with section 7 of the requirements document. |
| 4.4 | 2026-12-23 | Added the heat table (fake cutoffs 77.7, 88.8, 99.9, marked test) and the stricter-one-wins logic. | Clinicians must give real heat cutoffs. Ask them whether heat advice alone should also mention the action plan. |
| 4.5 | 2026-12-23 | Added the timing settings (parts mode), checks for them and for the areas, and docs/SETTINGS.md. | All timing values are test values. |
| 4.6 | 2026-12-23 | The engine picks a better time, separately from the advice. | It checks "indoors" before "similar", and suggests nothing when the chosen time already beats every option. |
| 4.7 | 2026-12-23 | Real choices now give answers worked out from the rules. Removed the sample answer. | Sample days only until stage 6. |
| 4.7 fix | 2026-12-23 | With only one time option left, the app no longer says conditions are similar all day. | None |
| 4.8 | 2026-12-23 | Added random tests (1,000 days per rule) for the safety rules. Proven: weakening a rule makes them fail. | They found no bug in the engine. |
| 5.1 | 2026-12-23 | Choices are remembered on the device only, under airaware.v1. A passed time is asked again. | None |
| 4 review | 2026-12-23 | A second review found wrong or misleading answers (and one blank-page crash). Fixed, with a test for each. A missing heat hour no longer hides the other heat hours. | Spanish reviewer: check note.someHeatMissing. Clinicians: (1) the plan says to use air only when heat is missing; the app now still counts the heat it does know, which is stricter. Please confirm. (2) "…or go earlier" in the orange-day advice can appear under "Later is better today." Should the wording change? |
| 5.2 | 2026-12-23 | One language button in the header keeps the page and choices and is remembered. "/" uses the saved language first. | With browser storage blocked, switching language asks the questions again. |
| 5.3 | 2026-12-23 | The open page keeps up: rechecks every minute, downloads every 5 minutes and on return, keeps the last file if a download fails. | None |
| 6.1 | 2026-12-23 | The collector frame: sources run side by side, a failure is recorded and the rest carry on, a bad result never replaces a good file. | Stage 6 is being built before the two-week recorder ends; choices that depend on it are re-checked then. |
| 6.2 | 2026-12-23 | The collector reads AirNow: Houston forecasts and readings, copied exactly. | On 2026-12-23 AirNow’s file had no Houston readings, only forecasts. Watch this over the recorder’s two weeks. |
| 6.3 | 2026-12-23 | The collector reads hourly heat (WBGT) for all six areas. | Confirm the WBGT choice with the recorder report. Clinicians: see the heat index question in docs/SETTINGS.md. |
| 6.4 | 2026-12-23 | The collector reads NOAA hourly ozone for all six areas. A value’s hour is its start time (idp_validtime; its end time is one hour later), checked against a saved response. | Model output only: it never sets the category. |
| 6.5 | 2026-12-23 | The collector reads NOAA hourly fine particles. Ozone and particles fail separately. | The values do change hour to hour (checked in the saved response), so the plan’s stop condition did not apply. |
| 7.1 | 2026-12-23 | GitHub runs the collector twice an hour, keeps each file for 90 days and shows a table of sources on the run page. | Check tomorrow that close to 48 runs happened. |
| 7.2 | 2026-12-23 | New data is published with the last tested app build, without rebuilding. The live site now shows real data, not the made-up sample. | Timing measurements in docs/PUBLISHING.md. |
| 7.3 | 2026-12-23 | When a source fails, its last good values are kept with their original times; past hours and past forecasts are dropped. | None |
| 7.4 | 2026-12-23 | Each successful publish sends signals to Healthchecks.io, once you add the addresses. Timing test for 7.2 finished (docs/PUBLISHING.md). | You: make the account and add the six secrets (docs/ALERTS.md), then we do the two email tests. |
| 7.5 | 2026-12-23 | A pause switch you can use from your phone (docs/PAUSE.md). A fault can never lift a pause. | You: try it once from your phone. |
| 7.6 | 2026-12-23 | Every hour the live site is checked from outside; rows go to monthly files on the records branch, with a Monday summary. | You: after a day, look at the live folder on the records branch. |
| 7.5 fix | 2026-12-23 | A YAML slip in publish.yml stopped all publishing for a short time. Fixed, with a test that reads the workflow files. | None |
| 7.5 test | 2026-12-23 | Tried the pause switch on the live test site: paused in 74 s, stayed paused through a collector run, resumed in 54 s. | You: try it once from your phone. |
| 8.1 | 2026-12-24 | 2026 ozone readings for six monitors (2 to 7% of hours missing) and a report: 64 days were Moderate or worse somewhere. | You: check the monitor list in research/forecast-test/monitors.json. |
| 9.1 | 2026-12-23 | "Why this answer?" shows the rules, their source and the data times. | Spanish reviewer: the new why.* messages are drafts. |
| 9.2 | 2026-12-23 | The Rules and sources page is generated from the rule files, with every rule marked Draft and test values marked. | You: send it to one clinician and ask if anything is unclear. |
| 9.3 | 2026-12-23 | Privacy page in both languages, marked as a draft, and a test that fails if anything contacts another site, sets a cookie or stores something else. | You: send the text to the lawyer or privacy reviewer now. |
| 9.4 | 2026-12-23 | Spanish review page at /preview/review-es/ and `npm run spanish:apply`. An approval counts only while both texts are unchanged. | You: send that page to your Spanish reviewer; save what they paste back to a file and run the command. |
| 10.1 | 2026-12-23 | Automatic checks for accessibility (every page and state), 44 px controls, 200% text, size, speed, and the Safari engine. Fixed: on an iPhone the answer could be scrolled off screen; one link was too small to tap. | Nothing. |
| 10.2 | 2026-12-24 | Test and family versions are separate. `npm run build:family` refuses with a list until every approval is in; publishing for families is a manual, typed confirmation. | You: run `npm run approvals:status` for your to-do list. |
| 10.3 | 2026-12-24 | Clinical review pack: 40 pictures, 9 questions, a PDF, and `npm run review:apply`. It is rebuilt every time the site is published. | You: send /preview/clinical-review/ to two clinicians; tell them who is 1 and who is 2; save what each pastes back to a file. |
| 10.4 | 2026-12-24 | Hand-testing checklist written (docs/ACCESSIBILITY-PASS.md). The tests themselves are not done. | You: run them on an iPhone and an Android phone, fill in the table, send me the results. |
| 8.2 fix | 2026-12-24 | NOAA hourly values were stored one hour late. Fixed: the live service labels an hour by its end. | Nothing. |
| 8.3 part 1 | 2026-12-24 | Pass marks written down before any scoring. **Scoring has not started.** | You: agree the three marks in research/forecast-test/pass-marks.json with the clinicians, then tell me. |
| 11.1 | 2026-12-24 | Daily audit of everything published, against a hand-written minimum and a second AirNow reader. The four-week dry run starts when the first scheduled audit passes. | You: add the `audit` check at healthchecks.io and the HC_AUDIT secret. |
| audit 0-10 | 2026-12-24 | A second review of stages 0 to 10 against the plan found gaps, now fixed: AirNow link, evening "hours are over" message, error screen, untranslated source, one missing clinician screen, and smaller items. | You: give docs/SPANISH-NOTES.md to the Spanish reviewer. |
| 11.2 | 2026-12-24 | Rehearsal sheet and maintainer guide written; a practice box on the collect job can break one source safely. Only pause and resume have been rehearsed. | You: do the rows in docs/REHEARSAL.md with me, one at a time, and have someone else follow the guide to pause and resume. |
| 12.1 | 2026-12-24 | Calendar reminder on chosen days, made on the phone. | You: open the downloaded file on an iPhone and an Android phone. |
| 12.2 | 2026-12-24 | Share button on the home page: app name and address only. | You: share from the Spanish page to yourself. |
| 12.3 | 2026-12-24 | Home-screen icon and a description per language. No offline copy. | You: add it to an iPhone and an Android home screen; then try it in airplane mode. |
| 12.4 | 2026-12-24 | "Tomorrow" choice above the start times, only when all three sources cover tomorrow. Safety rules run for both days. | You: check in the evening that the answer says it is for tomorrow. The daily audit checks tomorrow's answers too. |
| 13.1, 13.2 | 2026-12-24 | Pollen room in the data, an off switch, and a display seen only at /preview/pollen/. Made-up numbers; the holiday list is a test list; Spanish is draft. 13.3 stays locked. | You: ask the City of Houston for written permission if you want real counts. |
| 8.2 data | 2026-12-25 | NOAA forecasts for March to November 2026 collected for six areas and six monitors: 0 of 275 days missing; within 1 ppb of the live service. | Recheck the 6:45 am run choice when the recorder report exists (after 2027-01-06). |
| 11.1 dry run | 2026-12-25 | **Correction:** the first audit (2026-12-24) said ok, but 5 of its 6 files had no copy of AirNow's file, so it does not count. The audit now fails a day that is not fully checked. | The four weeks count from the first pass after this change. |
| review 11-13 | 2026-12-25 | A second review of stages 11 to 13 found gaps, now fixed: the audit passing unchecked files, Spanish "morning" reading as "tomorrow", a "today" header on tomorrow's screen, a missing launch checklist and smaller items. Pollen is connected to nothing until 13.3. | You: tick boxes in config/launch-checklist.json only when really done. Step 11.3 code comes next. |
| 8.3 code, 11.3 code | 2026-12-25 | Scoring written and tested on made-up numbers. It refuses to run until the pass marks are agreed; no real score has been seen. | You: agree the marks with the clinicians. Also check how they are read, in research/forecast-test/README.md. |
| finding | 2026-12-25 | On Christmas Day AirNow's newest Houston forecast was from December 23. The test setting accepts one day old at most, so the app gave no advice (correct under that rule). Weekends could do the same. | You and the clinicians: decide `ageLimits.airnowForecastMaxIssueDaysAgo` (docs/SETTINGS.md), after watching some weekends in the dry run. |
