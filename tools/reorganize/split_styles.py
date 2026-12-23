"""Cuts android/web/mobile.css into the ordered partials of android/web/styles/ (run once; kept to redo the move)."""

import re
import subprocess
import sys
from pathlib import Path

WEB = Path(__file__).resolve().parents[2] / "android/web"
# (line in 0.2.66's mobile.css near which the part starts, its name). A part starts at the next top-level comment.
PARTS = [
    (1, "base"), (621, "duel-field"), (1747, "shop-layout"), (2448, "character-select"), (3262, "settings-screens"),
    (4395, "tag-mode"), (4794, "duel-finales"), (5608, "pack-opening"), (6277, "save-slots-relics"), (6990, "deck-editor"),
    (8192, "opponents-menu-cards"), (9424, "inspection"), (10168, "duel-choices"), (11356, "collector"), (11730, "shop-stock"),
    (13084, "compact-screens"), (14166, "rewards"), (15256, "draft"), (15687, "cpu-decks"), (16401, "rooms"),
    (17104, "compatibility-mode"), (17435, "shop-screen"), (19191, "field-refresh"), (19821, "relic-choices"),
    (20580, "duel-effects"), (22069, "shared-look"), (23290, "boss-reveal"), (24014, "deck-filters"), (25002, "languages"),
    (25786, "tag-requests"), (27221, "duel-looks"), (28296, "pack-tear"), (28637, "main-menu"), (29369, "character-select-looks"),
    (30197, "deck-editor-2"), (31350, "difficulty-stats"), (32104, "decks-sandbox"), (33442, "duel-hand-prompts"),
    (33821, "chat"), (34453, "mod-events"), (34807, "tournaments"), (35958, "deck-builder"), (37149, "paper-look"),
    (37977, "draft-host"),
]


def comments(text):
    """Offsets of every comment outside all rules that starts a line."""
    depth = i = 0
    while i < len(text):
        if text.startswith("/*", i):
            if depth == 0 and (i == 0 or text[i - 1] == "\n"):
                yield i
            i = text.index("*/", i) + 2
            continue
        c = text[i]
        if c in "\"'":
            i += 1
            while text[i] != c:
                i += 2 if text[i] == "\\" else 1
        elif c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
        i += 1


def main():
    if len(sys.argv) > 1:
        text = subprocess.run(["git", "show", sys.argv[1]], capture_output=True, check=True).stdout.decode("utf8")
    else:
        text = (WEB / "mobile.css").read_text(encoding="utf8")
    text = text.replace("\r\n", "\n")
    starts = [0]
    for line, _ in PARTS[1:]:
        offset = 0
        for _ in range(line - 1):
            offset = text.index("\n", offset) + 1
        starts.append(next(at for at in comments(text) if at >= offset))
    assert starts == sorted(set(starts))
    folder = WEB / "styles/mobile"
    folder.mkdir(parents=True, exist_ok=True)
    uses = []
    for i, ((_, name), start) in enumerate(zip(PARTS, starts), 1):
        end = starts[i] if i < len(starts) else len(text)
        (folder / f"_{i:02}-{name}.scss").write_text(text[start:end].strip("\n") + "\n", encoding="utf8", newline="\n")
        uses.append(f'@use "mobile/{i:02}-{name}" as *;')
    head = """// The game's main stylesheet, compiled to ../mobile.css by tools/build_styles.mjs.
//
// Keep the order: later parts override earlier ones. Put new rules in the part of their screen, at its end; a new part goes
// at the end of this list. url(assets/...) and url(textures/...) are written as the app serves them, from its root.
"""
    (WEB / "styles/mobile.scss").write_text(head + "\n".join(uses) + "\n", encoding="utf8", newline="\n")
    print(len(uses), "parts, longest", max((p.read_text(encoding="utf8").count("\n"), p.name) for p in folder.iterdir()))


if __name__ == "__main__":
    main()
