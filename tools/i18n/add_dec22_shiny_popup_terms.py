"""Dec 22: after a duel, a small window shows the card that turned shiny in it (showShinyPopup in
android/web/shiny-cards.js). The card's name comes from the card translations; "OK" already has its own entry.

After this, run tools/i18n/build_bundles.py (the release build does). Existing translations are never overwritten.
Re-running changes nothing.
usage: add_dec22_shiny_popup_terms.py [root]   (root defaults to the repository)"""

import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from safe_write import (
    write_text,
)  # a plain write fails while a scanner maps the file (Errno 22)

LANGS = ("de", "es", "fr", "it", "pt", "ja", "ko", "zh", "zh-tw", "ar", "tr")
# English: (de, es, fr, it, pt, ja, ko, zh, zh-tw, ar, tr)
TERMS = {
    "A card turned shiny!": (
        "Eine Karte glänzt jetzt!",
        "¡Una carta se volvió brillante!",
        "Une carte est devenue brillante !",
        "Una carta è diventata brillante!",
        "Uma carta ficou brilhante!",
        "カードがキラカードになった！",
        "카드가 반짝이게 되었습니다!",
        "一张卡变成了闪卡！",
        "一張卡變成了閃卡！",
        "أصبحت إحدى البطاقات لامعة!",
        "Bir kart parlak oldu!",
    ),
    "It keeps its shine for good.": (
        "Sie behält ihren Glanz für immer.",
        "Conserva su brillo para siempre.",
        "Elle garde son éclat pour toujours.",
        "Mantiene la sua lucentezza per sempre.",
        "Ela mantém o brilho para sempre.",
        "この輝きはずっと消えません。",
        "이 반짝임은 영원히 유지됩니다.",
        "它将永远保持闪耀。",
        "它將永遠保持閃耀。",
        "ستحتفظ بلمعانها إلى الأبد.",
        "Parlaklığını sonsuza dek korur.",
    ),
}
CTX = "Dec 22: window after a duel that shows the card that turned shiny in it"


def main(base=ROOT):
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
        rows.append({"group": "ui", "en": key, "kind": "exact", "ctx": CTX})
    if fresh:
        write_text(
            catalog_path,
            json.dumps(rows, ensure_ascii=False, indent=1) + "\n",
            encoding="utf8",
            newline="\n",
        )
    print("added", added, "catalog rows", len(fresh))


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT)
