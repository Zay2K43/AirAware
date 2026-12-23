# AirAware rulebook

## What we are building
A free, Houston-only web app in English and Spanish for parents of school-age children with asthma. It answers one question: when is the better time for this activity today, and how should we adjust the plan if the time can't move?
One scheduled job collects public data and writes one small JSON file. The app is plain static files. It reads that JSON file and applies fixed, written rules in the browser.

## How to work with me
- I am a student and a beginner. Explain things in plain words.
- Do only the step I paste. Do not start later steps or add extra features.
- Before changing anything, create a git branch named step-X-Y for the step number, then tell me which files you will add or change.
- If my prompt conflicts with this rulebook or with existing code, stop and ask me.
- When you finish, run the check command and fix what fails. Never delete, skip or weaken a test to make it pass. Never say a check passed unless you ran it.
- Then commit, push the branch and open a pull request. Once its checks pass, merge it (I gave this permission on 2026-12-23; it does not cover clinician, translator or legal approvals).
- End by telling me what changed, how I can see it, and anything you assumed.
- Add a row to docs/PROGRESS.md for every step.

## Safety rules that can never be broken
1. Never use the word "safe", or a Spanish word for it, in text a user can read.
2. Never give advice that is more lenient than official AirNow guidance.
3. The worst factor decides. Never average or add air quality and heat.
4. Suggest a shorter, easier or earlier activity before suggesting indoors, unless official guidance says indoors.
5. Never mention or advise on medicine. Say to follow the child's asthma action plan.
6. Show the safety sentence on every screen, in every state, including errors.
7. Missing or old data never counts as good data.
8. AirNow sets the air quality category. NOAA hourly numbers are model output. Never label or color a NOAA number as an Air Quality Index (AQI) value.
9. Never invent a health threshold. A cutoff that clinicians have not approved is stored in a rules or settings file with "status": "test".
10. The app never uses an AI model to write advice.

## Privacy rules
- No accounts, logins, database, analytics, ads, cookies, remote fonts, embedded maps or location requests.
- The user's area, activity, time and language stay in the browser's local storage. The area, activity and time never go in the page address or over the network.
- Keys live only in GitHub Secrets or in a local .env file that git ignores.
- Do not add an outside service, or a package that is not listed below, until you have told me what it does and what data it receives, and I have said yes.
- Do not collect, store or show City of Houston pollen or mold data until I tell you that written permission is on file.
- This repository is public. Never write a personal name, email, phone number or address in it.

## Technology
- Next.js 16 static export (output: "export"), React 19, TypeScript in strict mode, npm, Node.js LTS.
- Approved packages: next, react, react-dom, typescript, their type packages, eslint and its Next.js config, tsx, zod, vitest, fast-check, @playwright/test, @axe-core/playwright.
- One package.json for the whole project.
- Folders:
  - src/app: pages
  - src/components: things you can see on a page
  - src/engine: the advice rules engine, with no screen code in it
  - src/lib: small helpers
  - shared: data types and checks used by both the app and the collector
  - rules: advice rule tables, owned by clinicians
  - config: areas and settings
  - messages: en.json and es.json, all visible wording
  - collector: the job that reads public data
  - research: one-time experiments, never shipped
  - scripts: small command-line helpers
  - docs: notes and guides
- Store every time in UTC. Show times in the America/Chicago time zone with the browser's built-in Intl tools. Never hard-code a UTC offset.
- All visible text comes from the messages folder as whole sentences. Never build a sentence from pieces. Only times, area names and measured numbers are filled in.
- No service worker.

## Design standard for every screen
- AirAware must look like a real, finished product released in 2026 by a professional team. It must never look like a school project, a template or a coding demo.
- The look is modern, sleek, clean and calm, and it fits a health tool that worried parents rely on.
- Every screen has one clear main thing to look at. Use size, weight and white space to show what matters, before adding a box, line or color.
- Use only the colors, sizes, spacing and pieces from step 2.1. If something new is needed, add it there first and tell me.
- Line everything up. Equal things have equal size and spacing.
- Use one set of simple line icons with the same line thickness, stored in the project. No emoji as icons.
- Design every state, not only the perfect one: pressed, selected, focused, disabled, loading, missing data and long Spanish text.
- Avoid the usual signs of a generic or AI-made page: purple gradients, glass effects, glowing edges, boxes inside boxes, everything centered, filler slogans and decoration without a purpose.
- Easy reading and accessibility win over style whenever they conflict.
- After any change to a screen, look at it yourself at 360 px and 1280 px wide, in both languages. Fix what looks off before you say you are done.

## A step is done when
- npm run check passes, and new behavior has tests.
- New text exists in English and Spanish. A Spanish draft is fine and is marked "draft".
- docs/PROGRESS.md is updated.
