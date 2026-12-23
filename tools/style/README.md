# Style tools (developer only)

Formatting and checking tools for the clean-up described in `docs/STYLE_GUIDE.md`. The game never imports these and
the build does not use them.

Formatting is main's: `npm run js:fix` (Prettier's defaults) and `npm run py:fix` (Black, 88 columns). Setup for the
checks, once per checkout: `npm ci` in the project root and in this folder, and `pip install -r requirements-dev.txt`.

## Commit check

`check_commit.py` checks the files of a commit: Black and Prettier formatting, where new files are placed, an opening
comment and a length limit for new code. Setup, once per checkout (Windows):

```powershell
python -m venv dependencies/style-venv
dependencies/style-venv/Scripts/python.exe -m pip install black==26.12.0
npm ci
```

Run it on the staged files with `python tools/style/check_commit.py`, or on everything committed after a commit with
`--since <ref>`. `--install` makes Git run it before every commit (`pre-commit`).

## Comparing programs

Format everything in scope, then prove the program did not change (compares with the last commit):

```powershell
runtime/ai/node.exe tools/style/format_all.mjs
runtime/ai/node.exe tools/style/same_program.mjs <files>
```

`same_program.mjs` minifies the old and new JS/CSS with esbuild and requires identical output; Python files are
compared by syntax tree (`same_program.py`). `--base <ref>` compares with another commit.

For the hand clean-up, `--renames` also accepts clearer local names and named constants:

```powershell
node tools/style/same_program.mjs --renames <files>
```

Before comparing, `canonical_js.mjs` (JS) and `canonical_py.py` (Python) give every name that only the file can see a
neutral name from its scope and declaration order, and write constants set to a plain literal into their reads. Names
others can see keep theirs, so renaming one is still reported: exports, a classic script's top-level names, Python
module-level and class-level names and parameters, property names. Splitting functions or removing code is not
proven by this; it needs the tests.
