"""Relic and curse text changes between releases (GNiko on Discord, Dec 22: keeping relic texts in step was hard; dev:
"I'll set something up tomorrow to make it easier for you").

Every release keeps a snapshot of each relic's and curse's name and text (releases/relic-texts/<version>.json, from the
built client data android/web/public/content.json). The changelog lists what was added, removed and reworded since the
last snapshot, with the old and new text, as Markdown.

Fused relics are left out: which relics fuse, and into what, is found in play (never listed for players).

usage:
  relic_text_changes.py snapshot [content.json]        write releases/relic-texts/<VERSION>.json
  relic_text_changes.py diff [old.json] [new.json]     print the changelog; old defaults to the newest snapshot
                                                       up to VERSION, new to the built content.json
  relic_text_changes.py diff ... --out <file.md>       also write it to a file
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from safe_write import write_text  # noqa: E402

SNAPSHOTS = ROOT / "releases" / "relic-texts"
CONTENT = ROOT / "android" / "web" / "public" / "content.json"


def version():
    return (ROOT / "VERSION").read_text(encoding="utf8").strip()


def _key(v):
    return tuple(int(x) for x in re.findall(r"\d+", v))


def texts(content):
    """{"relics": {key: [name, text]}, "curses": {key: [name, text]}} of a client content.json."""
    fused = set(content.get("fusedRelics") or [])
    retired = set(content.get("retiredArtifacts") or [])
    relics = {
        k: [v[0], v[2]]
        for k, v in (content.get("artifacts") or {}).items()
        if k not in fused and k not in retired
    }
    curses = {k: [v[0], v[1]] for k, v in (content.get("curses") or {}).items()}
    return {"relics": dict(sorted(relics.items())), "curses": dict(sorted(curses.items()))}


def load(path):
    data = json.loads(Path(path).read_text(encoding="utf8").lstrip("\ufeff"))
    # A snapshot holds texts already; a content.json is read for them.
    return data if "relics" in data and "artifacts" not in data else texts(data)


def previous(upto):
    found = sorted(
        (p for p in SNAPSHOTS.glob("*.json") if _key(p.stem) <= _key(upto)),
        key=lambda p: _key(p.stem),
    )
    return found[-1] if found else None


def changelog(old, new, title=""):
    out = [f"# Relic and curse text changes{(' ' + title) if title else ''}", ""]
    total = 0
    for group, label in (("relics", "Relics"), ("curses", "Curses")):
        a, b = old.get(group, {}), new.get(group, {})
        added = [k for k in b if k not in a]
        removed = [k for k in a if k not in b]
        changed = [k for k in b if k in a and a[k] != b[k]]
        if not (added or removed or changed):
            continue
        total += len(added) + len(removed) + len(changed)
        out += [f"## {label}", ""]
        for k in changed:
            (on, ot), (nn, nt) = a[k], b[k]
            name = nn if on == nn else f"{on} → {nn}"
            out.append(f"- **{name}** (`{k}`)")
            if ot != nt:
                out += [f"  - Old: {ot}", f"  - New: {nt}"]
        for k in added:
            out.append(f"- New: **{b[k][0]}** (`{k}`): {b[k][1]}")
        for k in removed:
            out.append(f"- Removed: **{a[k][0]}** (`{k}`)")
        out.append("")
    if not total:
        out += ["No relic or curse text changed.", ""]
    return "\n".join(out)


def main(argv):
    if not argv or argv[0] not in ("snapshot", "diff"):
        print(__doc__)
        return 2
    out = None
    if "--out" in argv:
        i = argv.index("--out")
        out = argv[i + 1]
        argv = argv[:i] + argv[i + 2 :]
    if argv[0] == "snapshot":
        src = Path(argv[1]) if len(argv) > 1 else CONTENT
        path = SNAPSHOTS / f"{version()}.json"
        SNAPSHOTS.mkdir(parents=True, exist_ok=True)
        write_text(path, json.dumps(load(src), ensure_ascii=False, indent=1) + "\n", encoding="utf8", newline="\n")
        print("wrote", path.relative_to(ROOT))
        return 0
    old_path = Path(argv[1]) if len(argv) > 1 else previous(version())
    if not old_path:
        print("No earlier snapshot in releases/relic-texts: run snapshot at a release first.")
        return 1
    new_path = Path(argv[2]) if len(argv) > 2 else CONTENT
    title = f"({Path(old_path).stem} → {'this build' if len(argv) <= 2 else Path(new_path).stem})"
    text = changelog(load(old_path), load(new_path), title)
    sys.stdout.reconfigure(encoding="utf-8")
    print(text)
    if out:
        write_text(Path(out), text + "\n", encoding="utf8", newline="\n")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
