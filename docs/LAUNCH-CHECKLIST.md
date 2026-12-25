# Launch checklist (step 11.4)

A calm yes or no. If one box can't be ticked, delay the family test. Don't skip the box.

These are decisions for people. When one is really done, change its `"done": false` to `true` in
`config/launch-checklist.json`. The family version cannot be built while any box is unticked.

| Box | Where the proof is |
| --- | --- |
| Four weeks of dry run with zero answers more lenient than AirNow guidance. | The four Monday summaries on the **records** branch, folder audit/ |
| Both clinicians approved the air table, the heat cutoffs and all wording. | `npm run approvals:status` |
| A fluent reviewer approved every Spanish message. | `npm run approvals:status` |
| The accessibility pass has no blocking problem. | docs/ACCESSIBILITY-PASS.md |
| A lawyer reviewed the disclaimer, the privacy text and the FDA position. | The lawyer's written reply (keep it outside this public repository) |
| AirNow replied in writing about using its live readings. | AirNow's reply (keep it outside this public repository) |
| The name AirAware is cleared before any QR code is printed. | Your own record |
| Ethics board advice is in place before recruiting, if the results may be published. | The ethics board's reply, or a note that nothing will be published |
| Live-site checks are at 99% or better. | The **records** branch, folder live/ |
| `npm run build:family` succeeds | The last check: it lists whatever is still missing. |

Then publish the family version (docs/FAMILY.md) and start the four-week test with about 20
families. Add no new features during those four weeks. Fix only what is broken. Afterward, compare
the results with the targets in section 2 of the requirements document.
