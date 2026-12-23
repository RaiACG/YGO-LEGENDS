"""Sorts assets/ and data/ into assets/img, assets/audio, assets/fonts and assets/data (run once; kept to redo the move on a
newer main).

Only the sources move. The paths the game is served with (assets/cards/<id>.jpg, assets/sfx/..., data/... in
campaign-files.json) are what mods, saves and the online servers use: tools/asset_paths.py maps one to the other.
"""

import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AUDIO, KEEP = {"music", "sfx"}, {"img", "audio", "data", "fonts", "CREDITS.md"}


def git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, encoding="utf8", check=True).stdout


def move():
    for folder in ("img", "audio"):
        (ROOT / "assets" / folder).mkdir(exist_ok=True)
    for p in sorted((ROOT / "assets").iterdir()):
        if p.name not in KEEP:
            git("mv", f"assets/{p.name}", f"assets/{'audio' if p.name in AUDIO else 'img'}/{p.name}")
    if (ROOT / "data").is_dir():
        git("mv", "data", "assets/data")


def place(m):
    lead, rest = m.group(1), m.group(2)
    first = re.split(r"[/\"'`]", rest)[0]
    if first in KEEP or rest.startswith("web/"):
        return m.group(0)
    return f"{lead}assets/{'audio' if first in AUDIO else 'img'}/{rest}"


# A project root joined with a source path, in Python or Node.
BASE = r"(?:\b(?:ROOT|root|base|target|g\.ROOT|campaign\.ROOT|game_path\.ROOT)|parents\[1\])\s*/\s*f?[\"']"
JOIN = r"path\.(?:join|resolve)\(\s*(?:ROOT|root|__dirname|HERE|here)\s*,\s*[\"'`](?:\.\./)*"


def rewrite(text, name):
    for lead in (BASE, JOIN):
        text = re.sub(rf"({lead})assets/([^\n]*)", place, text)
        text = re.sub(rf"({lead})data(?=[/\"'`])", r"\1assets/data", text)
    # Folders joined one by one.
    text = re.sub(r"(ROOT / \"assets\") / (folder|row\[\"background\"\])", r'\1 / "img" / \2', text)
    if name.startswith("tools/generate_") and name.endswith(".cjs"):
        # Their pages come from a server on the project root.
        text = re.sub(r"(?<=[\"'`])/assets/(?!img/|audio/|fonts/)", "/assets/img/", text)
        text = re.sub(r"(out: \")assets/(?!img/)", r"\1assets/img/", text)
    if name.startswith("tools/export_") and name.endswith(".cjs"):
        text = re.sub(r"(\"\.\./assets)(?=\"|/backgrounds)", r"\1/img", text)
    return text


def main():
    move()
    changed = []
    for name in git("ls-files", "*.py", "*.mjs", "*.cjs", "*.js").splitlines():
        if name.startswith(("_legacy/", "assets/", "mod-maker/data/", "tools/reorganize/", "android/web/")):
            continue
        path = ROOT / name
        old = path.read_bytes().decode("utf8")
        new = rewrite(old, name)
        if new != old:
            path.write_bytes(new.encode("utf8"))
            changed.append(name)
    print(len(changed), "files rewritten")


if __name__ == "__main__":
    main()
