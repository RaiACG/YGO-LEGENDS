"""Dec 23 backlog: new player text for the open promises and kept-for-later items (shiny toggle, coin-flip log,
opponent deck list, opponent relic marks, saved decks in the Collection, ...). Each item adds its strings here.

After this, run tools/i18n/build_bundles.py (the release build does). Existing translations are never overwritten.
Re-running changes nothing.
usage: add_dec23_backlog_terms.py [root]   (root defaults to the repository)"""

import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from safe_write import (
    write_text,
)  # a plain write fails while a scanner maps the file (Errno 22)

LANGS = ("de", "es", "fr", "it", "pt", "ja", "ko", "zh", "zh-tw", "ar", "tr", "id")
# English: (kind, ctx, (de, es, fr, it, pt, ja, ko, zh, zh-tw, ar, tr, id))
TERMS = {
    # Settings > Effects > Shiny Cards (shiny-cards.js, effect-options.js)
    "Shiny Cards": (
        "exact",
        "Dec 23: Settings > Effects switch for the shiny card foil",
        (
            "Glänzende Karten",
            "Cartas brillantes",
            "Cartes brillantes",
            "Carte brillanti",
            "Cartas brilhantes",
            "キラカード",
            "반짝이는 카드",
            "闪卡",
            "閃卡",
            "البطاقات اللامعة",
            "Parlak Kartlar",
            "Kartu Berkilau",
        ),
    ),
    "The foil shine on your shiny cards.": (
        "exact",
        "Dec 23: Settings > Effects, description of the Shiny Cards switch",
        (
            "Der Folienglanz deiner glänzenden Karten.",
            "El brillo metalizado de tus cartas brillantes.",
            "L'éclat holographique de tes cartes brillantes.",
            "La lucentezza olografica delle tue carte brillanti.",
            "O brilho holográfico das suas cartas brilhantes.",
            "キラカードのホイルの輝き。",
            "반짝이는 카드의 호일 광택.",
            "你的闪卡上的闪光效果。",
            "你的閃卡上的閃光效果。",
            "اللمعان المعدني على بطاقاتك اللامعة.",
            "Parlak kartlarındaki folyo parıltısı.",
            "Kilau foil pada kartu berkilaumu.",
        ),
    ),
}


def main(base=ROOT):
    added = {}
    for index, lang in enumerate(LANGS):
        path = base / f"assets/data/i18n/ui/{lang}.json"
        table = json.loads(path.read_text(encoding="utf8"))
        fresh = {
            key: values[index]
            for key, (_kind, _ctx, values) in TERMS.items()
            if key not in table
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
        kind, ctx, _values = TERMS[key]
        rows.append({"group": "ui", "en": key, "kind": kind, "ctx": ctx})
    if fresh:
        write_text(
            catalog_path,
            json.dumps(rows, ensure_ascii=False, indent=1) + "\n",
            encoding="utf8",
            newline="\n",
        )
    print("added", added, "catalog rows", len(fresh))


if __name__ == "__main__":
    for key, (_k, _c, values) in TERMS.items():
        assert len(values) == len(LANGS), key
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT)
