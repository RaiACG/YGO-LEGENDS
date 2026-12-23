"""Dec 19 (Discord promise #7, TricMagic): the duel log names cards that reach a hand in the open (android/web/duel.js
logOpenHand): a draw or an add while that hand is kept revealed (Ceremonial Bell, Eye of Truth) and a hand card revealed to
the other player (a searched card). Lines read "You · Drew {0} (revealed)"; "You" and "Opponent" are already translated
and i18n.js translates a " · " line part by part.

After this, run tools/i18n/build_bundles.py (the release build does). Existing translations are never overwritten.
Re-running changes nothing.
usage: add_dec19_duel_log_terms.py [root]   (root defaults to the repository)"""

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
    "Drew {0} (revealed)": (
        "Zog {0} (aufgedeckt)",
        "Robó {0} (revelada)",
        "A pioché {0} (révélée)",
        "Ha pescato {0} (rivelata)",
        "Comprou {0} (revelado)",
        "{0}をドローした（公開）",
        "{0}을(를) 드로우했다 (공개)",
        "抽到了{0}（公开）",
        "抽到了{0}（公開）",
        "سحب {0} (مكشوفة)",
        "{0} çekildi (açık)",
    ),
    "Added {0} to the hand (revealed)": (
        "{0} auf die Hand genommen (aufgedeckt)",
        "Añadió {0} a la mano (revelada)",
        "A ajouté {0} à la main (révélée)",
        "Ha aggiunto {0} alla mano (rivelata)",
        "Adicionou {0} à mão (revelado)",
        "{0}を手札に加えた（公開）",
        "{0}을(를) 패에 넣었다 (공개)",
        "将{0}加入手卡（公开）",
        "將{0}加入手牌（公開）",
        "أضاف {0} إلى اليد (مكشوفة)",
        "{0} ele eklendi (açık)",
    ),
    "Revealed {0}": (
        "{0} aufgedeckt",
        "Reveló {0}",
        "A révélé {0}",
        "Ha rivelato {0}",
        "Revelou {0}",
        "{0}を公開した",
        "{0}을(를) 공개했다",
        "展示了{0}",
        "展示了{0}",
        "كشف {0}",
        "{0} gösterildi",
    ),
}
CTX = "Dec 19 (Discord #7): duel log lines for cards that reach a hand in the open (duel.js logOpenHand)"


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
        rows.append({"group": "ui", "en": key, "kind": "pattern", "ctx": CTX})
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
