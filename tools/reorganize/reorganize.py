"""Re-runnable project reorganization (layout from NinjaPhase's PR #13, Dec 18 2026).

Moves every tracked file into the folder layout, then formats code the same way the PR did.
Run from the root of a checkout:

    python tools/reorganize/reorganize.py move      # git mv into the new layout (moves.tsv + rules)
    python tools/reorganize/reorganize.py check     # lists tracked files still at an old place

moves.tsv lists "old path<TAB>new path". Files that are not listed (new since the list was made) are placed by RULES
below; anything else at an old place is reported so a line can be added to moves.tsv.
"""

import os
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
MOVES = HERE / "moves.tsv"

# (pattern on the old path, new path template). First match wins. Only for files not in moves.tsv.
RULES = [
    (r"^android/(test_[^/]+\.(?:mjs|cjs|js))$", r"_legacy/tests/android/\1"),
    (r"^android/fixtures/(.+)$", r"_legacy/tests/android/fixtures/\1"),
    (r"^tools/(test_[^/]+\.py)$", r"_legacy/tests/game/\1"),
    (r"^tools/(test_[^/]+\.(?:mjs|cjs))$", r"_legacy/tests/frontend/\1"),
    (r"^tools/tests/(.+)$", r"_legacy/tests/tools/\1"),
    (r"^tools/fixtures/(.+)$", r"_legacy/tests/tools/fixtures/\1"),
    (r"^android/web/i18n/(.+)$", r"android/web/public/i18n/\1"),
    (r"^android/web/patch-notes/(.+)$", r"android/web/public/patch-notes/\1"),
]

# Old places that must be empty of code after a move: a file here that is neither listed nor ruled is reported.
OLD_CODE_PLACES = [
    re.compile(r"^[^/]+\.py$"),
    re.compile(r"^android/[^/]+\.(?:py|mjs|cjs)$"),
    re.compile(r"^android/web/[^/]+\.(?:js|json)$"),
    re.compile(r"^tools/test_[^/]+$"),
]
# Files that stay at the top of android/web or the project root on purpose.
STAY = {
    "android/net_test_harness.mjs",
    "android/web/mobile.js",
    "android/web/package.json",
    "setup.py",
}


def git(*args, capture=True):
    result = subprocess.run(["git", *args], capture_output=capture, text=True, encoding="utf-8")
    if result.returncode:
        sys.exit(f"git {' '.join(args[:3])} failed: {result.stderr.strip()}")
    return result.stdout


def tracked():
    return git("ls-files", "-z").split("\0")[:-1]


def load_moves():
    moves = {}
    for line in MOVES.read_text(encoding="utf-8").splitlines():
        if line and not line.startswith("#"):
            old, new = line.split("\t")
            moves[old] = new
    return moves


def plan():
    moves = load_moves()
    files = set(tracked())
    pairs, unplaced = [], []
    for path in sorted(files):
        if path in moves:
            if moves[path] != path:
                pairs.append((path, moves[path]))
            continue
        for pattern, template in RULES:
            if re.match(pattern, path):
                pairs.append((path, re.sub(pattern, template, path)))
                break
        else:
            if path not in STAY and any(p.match(path) for p in OLD_CODE_PLACES):
                unplaced.append(path)
    return pairs, unplaced


def move():
    pairs, unplaced = plan()
    if unplaced:
        print("Not placed (add them to moves.tsv first):", *unplaced, sep="\n  ")
        sys.exit(1)
    taken = set(tracked())
    for old, new in pairs:
        if new in taken:
            sys.exit(f"{new} already exists (from {old})")
    for old, new in pairs:
        Path(new).parent.mkdir(parents=True, exist_ok=True)
    # git mv in batches per target folder: far faster than one call per file on a big checkout.
    by_dir = {}
    for old, new in pairs:
        if Path(old).name == Path(new).name:
            by_dir.setdefault(str(Path(new).parent).replace("\\", "/"), []).append(old)
        else:
            git("mv", old, new)
    for folder, olds in by_dir.items():
        for start in range(0, len(olds), 200):
            git("mv", *olds[start : start + 200], folder + "/")
    print(f"moved {len(pairs)} files")


def check():
    pairs, unplaced = plan()
    for old, new in pairs:
        print(f"{old} -> {new}")
    for path in unplaced:
        print(f"NOT PLACED {path}")
    return 1 if pairs or unplaced else 0


def main():
    command = sys.argv[1] if len(sys.argv) > 1 else "check"
    if command == "move":
        move()
    elif command == "check":
        sys.exit(check())
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
