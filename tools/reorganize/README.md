# Reorganizing the project (branch `reorganize`, Dec 22 2026)

The folder layout from NinjaPhase's PR #13, rebuilt on top of main so main's work since the PR is kept.
The steps can be run again on a newer main; each is one commit.

1. **Move** (`reorganize.py move`, then `reorganize.py check` must list nothing): pure renames from `moves.tsv`
   plus the rules in `reorganize.py` for files added later. Add a line to `moves.tsv` for any new client module or
   root Python file the check reports.
2. **Configs**: `.prettierignore`, `pyproject.toml` and the `.gitignore` paths for `android/web/public/`.
3. **Format**: black `-l 88` on Python (not `_legacy`, `third_party`, `runtime`, `android/web/pyodide`) and
   `prettier --write .` (Prettier 3.10.3). JSON data, the patch notes sheets and `android/web/src/generated/` are
   left alone (see `.prettierignore`).
4. **Code edits**: the PR's own edits (game_path, imports, build tools, new tests) without its formatting. Made by
   formatting the PR's base the same way and taking the difference to the PR (`filter_p.py`), then cherry-picking
   that onto step 3. Conflicts were import lists and main's newer code: main's side kept, imports re-pointed.
5. **Imports**: `fix_imports.py --write` points relative imports in `android/web`, `multiplayer` and `mod-maker` at
   the moved files; `check_imports.py` lists imports whose name a module does not export (lines that Prettier split
   as `export const a = 1,\n b = 2` show as false alarms).
6. **Assets** (`split_assets.py`): `assets/img`, `assets/audio` and `assets/data` (was `data/`). Served paths stay as they
   were: `tools/asset_paths.py` maps them, and mods, saves and the servers depend on it.
7. **Styles** (`split_styles.py [<commit>]`): cuts `mobile.css` into the ordered parts of `android/web/styles/mobile/`; the other
   stylesheets become `.scss` as they are. `tools/build_styles.mjs` compiles them (sync build and dev server).
8. **Bundle**: `tools/bundle_client.mjs`, run last by both release builds through `tools/client_bundle.py`.
9. **Type hints**: `game/core/game_types.py`, and mypy's settings in `pyproject.toml`.

`same_code.py <commit>` and `same_code.mjs <commit>` compare every campaign and client module with a commit of the old layout and
print what is not the same program, ignoring formatting, type hints and moved paths.

Old saves, old mods and the old tests:

- `python tests/compat/saves.py --reference <old checkout>`: saves made by old releases, continued in both versions.
- `runtime/ai/node.exe tests/compat/mods.mjs <old checkout> <mods>`: mods loaded and played in both versions.
- `python _legacy/run/run.py [--shard 1/2] [--baseline results.json] [--text <old checkout>]`: the archived tests, in the new
  layout; `--text` gives the old source text to tests that search the code for exact lines.

Checks used: `python -m pytest` (tests/python), `python -m mypy`, `runtime/ai/node.exe node_modules/vitest/vitest.mjs run`,
`python tools/build_android.py --sync-only`, `python tools/patch_notes.py check`, and a real New Run in
`npm run dev` (Vite needs Node 20+: `runtime/ai/node.exe` is Node 24).
