"""Dec 23: Spectate on the Join screen (beside Join, for a typed code) and on each open room in the room list
(room-list.js, collector-ui.js, tag-ui.js), so watching never takes a player's seat. All 12 languages.

After this, run tools/i18n/build_bundles.py (the release build does). Existing translations are never overwritten.
Re-running changes nothing.
usage: add_dec23_spectate_terms.py [root]   (root defaults to the repository)"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from safe_write import (
    write_text,
)  # a plain write fails while a scanner maps the file (Errno 22)

LANGS = ("de", "es", "fr", "it", "pt", "ja", "ko", "zh", "zh-tw", "ar", "tr", "id")
# English: (de, es, fr, it, pt, ja, ko, zh, zh-tw, ar, tr, id)
TERMS = {
    "Spectate": (
        "Zuschauen",
        "Espectar",
        "Regarder",
        "Guarda",
        "Assistir",
        "観戦",
        "관전",
        "观战",
        "觀戰",
        "مشاهدة",
        "İzle",
        "Tonton",
    ),
    "Spectate {0}": (
        "{0} zuschauen",
        "Espectar {0}",
        "Regarder {0}",
        "Guarda {0}",
        "Assistir {0}",
        "{0}を観戦",
        "{0} 관전",
        "观战 {0}",
        "觀戰 {0}",
        "مشاهدة {0}",
        "{0} izle",
        "Tonton {0}",
    ),
}
CTX = "Dec 23: Spectate a room without taking a seat (Join screen button, room list chip)"


def main(base=ROOT):
    for values in TERMS.values():
        assert len(values) == len(LANGS)
    added = {}
    for index, lang in enumerate(LANGS):
        path = base / f"assets/data/i18n/ui/{lang}.json"
        table = json.loads(path.read_text(encoding="utf8"))
        fresh = {
            key: values[index] for key, values in TERMS.items() if key not in table
        }
        if fresh:
            table.update(fresh)
            write_text(
                path,
                json.dumps(table, ensure_ascii=False, indent=1) + "\n",
                encoding="utf8",
                newline="\n",
            )
        added[lang] = len(fresh)
    catalog_path = base / "assets/data/i18n/catalog.json"
    rows = json.loads(catalog_path.read_text(encoding="utf8"))
    known = {r["en"] for r in rows}
    fresh = [key for key in TERMS if key not in known]
    for key in fresh:
        kind = "pattern" if "{0}" in key else "exact"
        rows.append({"group": "ui", "en": key, "kind": kind, "ctx": CTX})
    if fresh:
        write_text(
            catalog_path,
            json.dumps(rows, ensure_ascii=False, indent=1) + "\n",
            encoding="utf8",
            newline="\n",
        )
    print("added", added, "catalog", len(fresh))


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT)
