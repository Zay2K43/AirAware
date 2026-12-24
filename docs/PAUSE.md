# Pause or resume advice

While paused, the app shows "We don't have enough current data." in both languages, with the AirNow link.

## From a phone

1. Open the repository on github.com and sign in.
2. Tap **Actions**.
3. Tap **Pause or resume advice**.
4. Tap **Run workflow**.
5. Choose **pause** or **resume** and type a short reason. It is public: no names.
6. Tap the green **Run workflow**. Reload the app after a few minutes.

A pause stays until you resume. Scheduled runs keep it.

## How long it takes

Measured on 2026-12-23 on the test site, from starting the workflow until a fresh download showed the change: **pause 74 seconds, resume 54 seconds**. An open page picks it up at its next download, within 5 minutes, or as soon as you return to it. The pause stayed through a collector run.
