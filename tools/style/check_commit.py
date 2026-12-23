"""The commit check: formatting and file placement of the files being committed (docs/STYLE_GUIDE.md).

The Git pre-commit hook (tools/style/pre-commit) runs it on every commit; it reads the staged text, so files other
sessions are still editing never count. Exit code 1 lists what to fix.

    python tools/style/check_commit.py              the staged files
    python tools/style/check_commit.py --since REF  everything committed after REF
    python tools/style/check_commit.py --install    puts the hook into this repository
"""

import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[2]
NODE = ROOT / "runtime/ai/node.exe"
PRETTIER = ROOT / "node_modules/prettier/bin/prettier.cjs"
STYLE_PYTHON = ROOT / "dependencies/style-venv/Scripts/python.exe"

FIX_PYTHON = "dependencies/style-venv/Scripts/python.exe -m black -l 88"
FIX_WEB = "runtime/ai/node.exe node_modules/prettier/bin/prettier.cjs --write"

PYTHON_FOLDERS = ("game/", "tests/", "tools/")
WEB_SUFFIXES = (".js", ".mjs", ".cjs", ".css", ".scss", ".html")
WEB_FOLDERS = ("android/web/", "mod-maker/", "multiplayer/", "tests/", "tools/")
# Written by tools/build_styles.mjs from android/web/styles/, in its own layout.
BUILT_FILES = ("android/web/mobile.css", "android/web/vector-backgrounds.css")
CODE_SUFFIXES = (".py", ".js", ".mjs", ".cjs", ".java")
MAX_NEW_FILE_LINES = 1500


def git(*arguments: str) -> bytes:
    return subprocess.run(
        ["git", *arguments], cwd=ROOT, capture_output=True, check=True
    ).stdout


def changed_files(since: str | None) -> tuple[dict[str, bytes], set[str]]:
    """{path: committed text} of the changed files, and which of them are new."""
    scope = [since, "HEAD"] if since else ["--cached"]
    revision = "HEAD:" if since else ":"
    rows = git("diff", *scope, "--name-status", "-M", "-z", "--diff-filter=AMR")
    fields = iter(rows.decode("utf8").split("\0"))
    texts, new = {}, set()
    for status in fields:
        if not status:
            break
        path = next(fields)
        if status.startswith("R"):
            path = next(fields)
        if status != "M":
            new.add(path)
        if path.endswith(CODE_SUFFIXES + WEB_SUFFIXES):
            texts[path] = git("show", revision + path)
    return texts, new


def placement_problem(path: str) -> str | None:
    """Why a new file does not belong at this path, or None."""
    parts = PurePosixPath(path).parts
    name = parts[-1]
    if len(parts) == 1:
        return "new files do not go in the project root; use the folder of their area"
    if parts[0] == "_legacy":
        return "_legacy/ is an archive; new tests go in tests/python or tests/js"
    if parts[0] == "game" and len(parts) == 2 and name.endswith(".py"):
        return "put it in a folder of game/ (cards, core, modding, progression, relics, run)"
    if name.endswith((".js", ".mjs")) and (
        parts[:-1] in (("android", "web"), ("android", "web", "src"))
    ):
        return "put it in a feature folder of android/web/src/"
    is_test = name.startswith("test_") or ".test." in name
    if is_test and parts[0] in ("android", "game", "tools"):
        return "tests go in tests/python, tests/js or tests/e2e"
    return None


def new_file_problems(path: str, text: str) -> list[str]:
    """Placement, opening comment and length of a new file."""
    problems = [placement_problem(path)]
    if path.endswith(CODE_SUFFIXES) and "/generated/" not in path:
        opening = text.lstrip("\ufeff").splitlines()[:8]
        marks = ("#", '"""', "//", "/*")
        if not any(line.lstrip().startswith(marks) for line in opening):
            problems.append("start it with a short comment saying what it is for")
        if text.count("\n") > MAX_NEW_FILE_LINES:
            problems.append(f"over {MAX_NEW_FILE_LINES} lines: split it by area")
    return [problem for problem in problems if problem]


def rejected(command: list, paths: list[str], folder: Path) -> list[str]:
    """The paths the formatter names in its report (one run for all files)."""
    result = subprocess.run([*command, *paths], cwd=folder, capture_output=True)
    if result.returncode == 0:
        return []
    report = (result.stdout + result.stderr).decode("utf8", "replace")
    report = report.replace("\\", "/")
    named = [path for path in paths if path in report]
    return named or [f"{paths[0]} (and others): {report.strip()[:300]}"]


def unformatted(texts: dict[str, bytes]) -> list[str]:
    """One message per file Black or Prettier would change."""
    python = [p for p in texts if p.endswith(".py") and p.startswith(PYTHON_FOLDERS)]
    web = [
        p
        for p in texts
        if p.endswith(WEB_SUFFIXES)
        and p.startswith(WEB_FOLDERS)
        and p not in BUILT_FILES
    ]
    black = [STYLE_PYTHON, "-m", "black", "-l", "88", "--check"]
    prettier = [NODE, PRETTIER, "--list-different"]
    problems = []
    with tempfile.TemporaryDirectory(prefix="ygo-style-") as temporary:
        folder = Path(temporary)
        for path in python + web:
            (folder / path).parent.mkdir(parents=True, exist_ok=True)
            (folder / path).write_bytes(texts[path].replace(b"\r\n", b"\n"))
        shutil.copy2(ROOT / ".prettierignore", folder)
        for paths, tool, command, fix in (
            (python, STYLE_PYTHON, black, FIX_PYTHON),
            (web, PRETTIER, prettier, FIX_WEB),
        ):
            if not paths:
                continue
            if not tool.is_file():
                name = tool.relative_to(ROOT).as_posix()
                problems.append(f"{name} is missing: see tools/style/README.md")
                continue
            for path in rejected(command, paths, folder):
                problems.append(f"{path}: not formatted. Run: {fix} {path}")
    return problems


def install() -> None:
    """Copies the hook into the repository's hooks folder (shared by its worktrees)."""
    hooks = Path(
        git("rev-parse", "--path-format=absolute", "--git-path", "hooks")
        .decode()
        .strip()
    )
    target = hooks / "pre-commit"
    source = Path(__file__).with_name("pre-commit")
    if target.exists() and target.read_bytes() != source.read_bytes():
        raise SystemExit(f"{target} is another hook; not replaced")
    shutil.copy2(source, target)
    print("Installed", target)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--since", metavar="REF")
    parser.add_argument("--install", action="store_true")
    options = parser.parse_args()
    if options.install:
        install()
        return 0
    texts, new = changed_files(options.since)
    problems = unformatted(texts)
    for path in sorted(new):
        text = texts.get(path, b"").decode("utf8", "replace")
        if path in texts:
            problems += [f"{path}: {p}" for p in new_file_problems(path, text)]
        elif problem := placement_problem(path):
            problems.append(f"{path}: {problem}")
    if problems:
        print("Commit check (docs/STYLE_GUIDE.md) found:", file=sys.stderr)
        print("\n".join("  - " + problem for problem in problems), file=sys.stderr)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
