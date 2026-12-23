# Release policy

Only push to GitHub when publishing a requested release. Always commit and push the corresponding game source to the existing repository, preserve unrelated work, and verify the push. Keep ordinary edits local.

Do not upload future releases to Google Drive. Android updates use the existing GitHub release channel; publish the webapp normally.

The native Windows desktop version is permanently deprecated by the user. Never update, build, export, publish, or restore its installers, patcher or launchers. Remove native desktop-only source and artifacts when explicitly asked. Supported release targets are Android APK and the webapp only; the webapp remains supported in desktop browsers. Do not export Xcode/iOS projects. Preserve saves/profile.json and shared campaign code, assets, runtime data, and build dependencies used by Android or the webapp. Desktop progress migration is supported through the webapp Settings importer.

Every release must verify the main-menu bottom-left version label against `VERSION` in both Android and web candidates. The label uses generated `replay-version.js`; `tools/build_android.py` refreshes it, so never hard-code a version in the UI. Keep this check in release verification.

When publishing itch.io updates, hide the previous ZIP and select the new ZIP as playable. Retain old uploads for recovery. The user has authorized this for all future releases.

# Clean code and organization (every session, every commit; user, 2026-12-23)
Code you write or touch must read like the rest of the repository. Follow `docs/STYLE_GUIDE.md`: clear names, named constants instead of magic numbers, small functions, a short comment at the top of each file and wherever something is not obvious, no copies of existing helpers. Look at the neighbouring code and reuse what is there first.

Put files where they belong (`docs/STYLE_GUIDE.md` section 9; folder map in `README.md`): campaign Python in `game/<area>/`, client modules in `android/web/src/<feature>/`, styles in `android/web/styles/*.scss` (never edit the built `mobile.css` or `vector-backgrounds.css`), tests in `tests/python`, `tests/js` or `tests/e2e`. Nothing new in the project root or `_legacy/`. One-off scripts, notes and captures stay in your scratch folder and are not committed. Delete code your change makes unused.

A pre-commit hook (`tools/style/check_commit.py`) refuses unformatted or misplaced files and prints how to fix each one. Fix the file and commit again. Never skip the hook (`--no-verify`, `git commit-tree`) or loosen it to get a commit through. After renaming or moving anything, also run a real web build: build tools find some source by its exact wording.

# Report review cutoff

Only review Discord, behaviour flags and replays submitted after 2026-10-17T17:59:10Z. See REPORT-REVIEW-CUTOFF.json. Refresh this cutoff after each successfully published release.

# Aggregate statistics release migration

Before the next statistics Worker deployment, run `node tools/snapshot_global_stats.mjs before D:/<release-output>/stats-before.json` immediately before deployment. Stop deployment if the snapshot fails. Keep the existing STATS Durable Object namespace, class and `global-v1` object identity. The v2 Worker transactionally preserves the exact cutover totals in `migration:aggregate-v2` and continues those totals without re-adding them on restart. Deploy the Worker before new clients, then run the same script with `verify` and the snapshot path. Do not publish clients if verification fails. Older client uploads receive 426 rather than mixing cumulative totals with increments. The v0.1.83 migration was published and verified successfully; its preserved baseline and verification are recorded in releases/stats-0.1.83-before.json and releases/stats-0.1.83-before.json.verified.json. Never re-add that baseline.
