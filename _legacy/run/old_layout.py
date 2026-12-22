"""Runs an archived Python test unchanged in the new folder layout (the Python side of old-layout.mjs).

    python _legacy/run/old_layout.py tools/test_blindfold_curse.py [arguments]

Old paths the test opens, checks, lists or runs are sent to the file's place today; a path that exists as written is
never touched. The campaign's modules are importable by their flat names, as they always were.
"""

import builtins
import io
import json
import os
import subprocess
import sys
from pathlib import Path

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
_exists, _open, _stat, _listdir, _scandir = os.path.exists, io.open, os.stat, os.listdir, os.scandir

FILES = {}
with _open(os.path.join(HERE, "old-paths.tsv"), encoding="utf8") as rows:
    for row in rows:
        old, _, new = row.rstrip("\r\n").partition("\t")
        if new:
            FILES[old] = new
with _open(os.path.join(HERE, "old-folders.json"), encoding="utf8") as rows:
    FOLDERS = json.load(rows)


def moved(rel):
    """The current place of an old path relative to the project, or None."""
    places = [FILES.get(rel)]
    places += [n + rel[len(o) :] for o, n in FOLDERS if rel == o or rel.startswith(o + "/")]
    return next((p for p in places if p and _exists(os.path.join(ROOT, p))), None)


def locate(path):
    if isinstance(path, int) or path is None:
        return path
    try:
        text = os.fspath(path)
    except TypeError:
        return path
    if isinstance(text, bytes):
        return path
    full = str(os.path.abspath(text))
    if not full.lower().startswith(ROOT.lower() + os.sep) or _exists(full):
        return path
    new = moved(full[len(ROOT) + 1 :].replace("\\", "/"))
    return os.path.join(ROOT, new) if new else path


# With LEGACY_TEXT naming a checkout of the old layout, source files opened as text come from there: for tests that match
# the source's formatting (run.py's second pass; tools/reorganize/same_code.* shows both texts are the same program).
TEXT = os.environ.get("LEGACY_TEXT")
CODE = (".js", ".mjs", ".cjs", ".css", ".py", ".html")


OLD_NAMES = {new: old for old, new in FILES.items()}


def old_text(path):
    if TEXT and isinstance(path, (str, os.PathLike)):
        full = str(os.path.abspath(os.fspath(path)))
        if full.lower().startswith(ROOT.lower() + os.sep) and full.endswith(CODE):
            place = full[len(ROOT) + 1 :].replace("\\", "/")
            old = os.path.join(TEXT, OLD_NAMES.get(place, place))
            if _exists(old):
                return old
    return locate(path)


def patch(owner, name):
    original = getattr(owner, name)

    def call(path=".", *args, **kwargs):
        return original(locate(path), *args, **kwargs)

    call.__name__ = name
    setattr(owner, name, call)


def listing(path):
    """Old file names that lived directly in this folder."""
    rel = os.path.relpath(os.path.abspath(os.fspath(path)), ROOT).replace("\\", "/")
    prefix = "" if rel == "." else rel + "/"
    return [o[len(prefix) :] for o in FILES if o.startswith(prefix) and "/" not in o[len(prefix) :]]


def python_command(args):
    """A python or node command naming a script by its old path, sent through the same layer."""
    if isinstance(args, (str, bytes)) or not args:
        return args
    args = [os.fspath(a) if isinstance(a, os.PathLike) else a for a in args]
    name = os.path.basename(str(args[0])).lower()
    at = next((i for i, a in enumerate(args[1:], 1) if not str(a).startswith("-")), None)
    if name.startswith("python") and at and str(args[at]).endswith(".py") and "-c" not in args[:at] and "-m" not in args[:at]:
        return args[:at] + [os.path.join(HERE, "old_layout.py")] + args[at:]
    if any("node_modules" in str(a) for a in args[1:]):  # vitest and vite: today's programs, not the tests' own
        return args
    if name.startswith("node") and at and str(args[at]).endswith(("js",)):
        layer = Path(HERE, "old-layout.mjs").as_uri()
        return [locate(args[0]), "--import", layer] + args[1:at] + [os.path.join(HERE, "launch.mjs")] + args[at:]
    if name.startswith("node") and ("-e" in args or "--input-type=module" in args):
        return [locate(args[0]), "--import", Path(HERE, "old-layout.mjs").as_uri()] + args[1:]
    return args


def install():
    for owner, names in (
        (os, ("stat", "scandir", "access", "lstat")),
        (os.path, ("exists", "isfile", "isdir", "getsize", "getmtime")),
    ):
        for name in names:
            patch(owner, name)
    def opened(file, mode="r", *args, **kwargs):
        reading = not set(str(mode)) & set("wax+")
        return _open(old_text(file) if reading else locate(file), mode, *args, **kwargs)

    io.open = opened
    builtins.open = io.open

    def listdir(path="."):
        here = locate(path)
        now = _listdir(here) if _exists(here) else []
        return now + [n for n in listing(path) if n not in now] if isinstance(path, (str, os.PathLike)) else now

    os.listdir = listdir
    popen = subprocess.Popen.__init__

    def start(self, args, *rest, **kwargs):
        popen(self, python_command(args), *rest, **kwargs)

    subprocess.Popen.__init__ = start
    # Worker processes would look for the test under its old name; what they run lives in the tools' modules.
    from multiprocessing import spawn

    prepare = spawn.get_preparation_data

    def preparation(name):
        data = prepare(name)
        data.pop("init_main_from_path", None)
        return data

    spawn.get_preparation_data = preparation
    # inspect.getsource(module) reads the source as text too.
    import inspect

    getsource = inspect.getsource

    def source(item):
        if TEXT and inspect.ismodule(item):
            with io.open(item.__file__, encoding="utf-8-sig") as f:
                return f.read()
        return getsource(item)

    inspect.getsource = source
    # A test that wrote its own copy of the campaign (a mod merged into it) names that folder: its modules are the ones
    # to run, and its saves/ the ones to write. Running the project's instead would test nothing of the mod.
    copies = [a for a in sys.argv[1:] if _exists(os.path.join(a, "game", "game_path.py"))]
    root = os.path.abspath(copies[0]) if copies else ROOT
    game = os.path.join(root, "game")
    if _exists(game):
        sys.path[:0] = [game, root]
        import game_path

        game_path.install()
        # Tests that import a helper from another test.
        sys.path += [os.path.join(ROOT, "_legacy", "tests", d) for d in ("game", "tools")]


def main():
    script, sys.argv = sys.argv[1], sys.argv[1:]
    install()
    if script == "-c":
        code, sys.argv = sys.argv[1], ["-c", *sys.argv[2:]]
        name = "<string>"
    elif script == "-":
        code, name = sys.stdin.read(), "<stdin>"
    else:
        name = os.path.abspath(script)
        with io.open(name, encoding="utf-8-sig") as f:
            code = f.read()
        sys.argv[0] = name
        sys.path.insert(0, os.path.dirname(name))
    main_module = sys.modules["__main__"]
    main_module.__dict__.update(__file__=name)
    exec(compile(code, name, "exec"), main_module.__dict__)


if __name__ == "__main__":
    # Run from an imported copy: the test's own globals (ROOT, os...) must not replace this module's.
    sys.path.insert(0, HERE)
    import old_layout

    sys.path.remove(HERE)
    old_layout.main()
