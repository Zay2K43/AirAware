# Accessibility check by hand

The automatic checks cannot tell whether a real person can use AirAware with a screen reader. You do these tests; fill in the table; then send me the results.

**Site:** https://zay2k43.github.io/AirAware/
**Time of day:** test between 6 am and 6 pm Houston time, so there are still times to choose.

**The full flow** (used in several tests):
1. Open the site and choose a place.
2. Choose an activity.
3. Choose a time.
4. Read the answer from the headline to the safety sentence ("Symptoms matter more than this forecast…").
5. Open **Why this answer?**
6. Change the time using the buttons at the top.
7. Switch language with the link at the top, then open **Rules and sources** and **Privacy** at the bottom.

## Results

| # | Test | Device | Language | Result (pass / fail) | Problem |
| --- | --- | --- | --- | --- | --- |
| 1a | VoiceOver | | English | | |
| 1b | VoiceOver | | Spanish | | |
| 2a | TalkBack | | English | | |
| 2b | TalkBack | | Spanish | | |
| 3 | Keyboard only | | English | | |
| 4 | Text at 200% | | English | | |
| 4b | Text at 200% | | Spanish | | |
| 5 | Grayscale | | English | | |
| 6a | Safari 27 | | | | |
| 6b | Safari 26 | | | | |
| 6c | Safari 18 | | | | |
| 6d | Chrome 159 | | | | |
| 6e | Chrome 158 | | | | |
| 6f | Chrome 157 | | | | |

## 1. VoiceOver on an iPhone

**Set the shortcut first**, so you can always turn it off: Settings → Accessibility → Accessibility Shortcut → tick **VoiceOver**. Now pressing the side button three times quickly turns it on and off.

- **Move:** swipe right for the next item, left for the previous one.
- **Select:** tap twice anywhere.
- **Scroll:** swipe up with three fingers.
- **Stop it talking:** tap once with two fingers.
- **Turn off:** press the side button three times.

Do the full flow in English, then in Spanish. Try it with your eyes closed, or with Screen Curtain on (tap three times with three fingers).

**You should hear:**
- "AirAware", the banner, then "Where?" and each choice with whether it is selected.
- A time that has passed is announced as dimmed or unavailable, with "This time has already passed today."
- After the third choice, the answer's headline, read by itself.
- The air category in words (for example "Moderate"). Never only a color.
- "Why this answer?" as collapsed, then expanded after you select it.
- On the Spanish page, a Spanish voice.

**Fail it if:** you cannot make a choice, you do not learn what the answer is, something is read as "button" with no name, or the Spanish page is read with an English accent.

## 2. TalkBack on an Android phone

**Turn on:** Settings → Accessibility → TalkBack. Turn on its shortcut there too: holding both volume buttons for three seconds then turns it on and off.

- **Move:** swipe right or left.
- **Select:** tap twice.
- **Scroll:** swipe with two fingers.
- **Turn off:** hold both volume buttons.

Do the same flow, in both languages. Expect the same things as in test 1.

## 3. Computer with only the keyboard

Do not touch the mouse or trackpad. On a Mac in Safari, hold **Option** while pressing Tab.

- **Tab** moves forward, **Shift + Tab** back.
- **Space** selects a choice. **Arrow keys** move between choices. **Enter** confirms a time and opens links and buttons.

**You should see:** first a "Skip to main content" link; a clear outline around whatever you are on, always; the list of times staying open while you arrow through it. **Fail it if** you lose sight of where you are, or cannot reach or leave something.

## 4. Text at 200%

- iPhone Safari: tap the page menu in the address bar and raise the zoom to 200%.
- Android Chrome: menu → Settings → Accessibility → Text scaling (or Page zoom) → 200%.
- Computer: press Cmd and + (Ctrl and + on Windows) until the menu shows 200%.

Do the full flow in both languages. **You should see** larger text that wraps onto more lines, with no sideways scrolling and nothing cut off or overlapping.

## 5. Grayscale

- iPhone: Settings → Accessibility → Display & Text Size → Color Filters → Grayscale.
- Mac: System Settings → Accessibility → Display → Color filters → Grayscale.

Open https://zay2k43.github.io/AirAware/preview/ which shows all six categories. **You should be able to** tell every category apart by its words and by the number of filled bars. Then do one full flow. Turn grayscale off afterwards.

## 6. Current and older Safari and Chrome

As of 24 December 2026 the current versions are **Safari 27** (27.3) and **Chrome 159**. The previous two major versions are **Safari 26 and 18** (Apple skipped 19 to 25) and **Chrome 158 and 157**. Check again on the day you test: these change monthly. To see a version: iPhone Settings → General → About (Safari matches iOS); in Chrome, Settings → About Chrome.

Honest ways to try older versions:
- **Older phones:** borrow one that still runs iOS 26 or 18. This is the best test.
- **Older Chrome on a computer:** Google publishes old builds for testing at https://googlechromelabs.github.io/chrome-for-testing/.
- **A device-testing service** such as BrowserStack rents real older phones. You would need an account, and the service would see the public site address and what you type into it. It is your choice.

The automatic "iPhone" test in this project uses Safari's engine on a computer. It does **not** count as any of these rows.

In each browser, do the full flow once. **You should see** the same answer and layout.

## When you are done

Send me the filled table with this:

> Here are my results from docs/ACCESSIBILITY-PASS.md. Sort the problems into "blocks someone from getting an answer" and "can wait". Fix the blocking ones one at a time, and show me each fix. List the others in docs/PROGRESS.md under Open questions.
