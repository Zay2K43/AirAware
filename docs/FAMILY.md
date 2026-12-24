# Test version and family version

The **test version** is what is online now. It has the banner, asks search engines to stay away and has the preview pages.

The **family version** has none of those, and cannot be built until everything is approved.

- See what is missing: `npm run approvals:status`
- Publish for families: on GitHub open **Actions → publish for families → Run workflow** and type `PUBLISH FOR FAMILIES`.

After that, merging changes no longer replaces the live site. Run the same workflow again to publish an update.

To go back to the test version: `gh release edit app-live --title "Live app build"`, then run the **deploy** workflow.
