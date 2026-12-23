"""Dec 19 (user, option D of the card lookup mockups): the Card lookup panel (android/web/card-lookup.js) and its K hotkey.
Its filter row is the deck editors' own and already translated; these are the panel's own words. Row parts ("owned",
"in deck", "in this shop", "cards") are their own text nodes next to a number, so each is translated on its own.

After this, run tools/i18n/build_bundles.py (the release build does). Existing translations are never overwritten.
Re-running changes nothing.
usage: add_dec19_card_lookup_terms.py [root]   (root defaults to the repository)"""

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
    "Card lookup": (
        "Kartensuche",
        "Buscar carta",
        "Recherche de carte",
        "Cerca carta",
        "Procurar carta",
        "カード検索",
        "카드 찾기",
        "卡片查询",
        "卡片查詢",
        "البحث عن بطاقة",
        "Kart arama",
    ),
    "Card lookup (every card and its packs)": (
        "Kartensuche (jede Karte und ihre Packs)",
        "Buscar carta (todas las cartas y sus sobres)",
        "Recherche de carte (toutes les cartes et leurs boosters)",
        "Cerca carta (tutte le carte e le loro buste)",
        "Procurar carta (todas as cartas e os seus pacotes)",
        "カード検索（全カードと収録パック）",
        "카드 찾기 (모든 카드와 수록 팩)",
        "卡片查询（所有卡片及其卡包）",
        "卡片查詢（所有卡片及其卡包）",
        "البحث عن بطاقة (كل البطاقات وحزمها)",
        "Kart arama (tüm kartlar ve paketleri)",
    ),
    "owned": (
        "im Besitz",
        "en posesión",
        "possédée(s)",
        "possedute",
        "na coleção",
        "所持",
        "보유",
        "已拥有",
        "已擁有",
        "مملوكة",
        "sahip olunan",
    ),
    "in deck": (
        "im Deck",
        "en el mazo",
        "dans le deck",
        "nel mazzo",
        "no deck",
        "デッキ内",
        "덱 안",
        "在卡组中",
        "在牌組中",
        "في المجموعة",
        "destede",
    ),
    "in this shop": (
        "in diesem Laden",
        "en esta tienda",
        "dans cette boutique",
        "in questo negozio",
        "nesta loja",
        "この店に",
        "이 상점에",
        "在此商店",
        "在此商店",
        "في هذا المتجر",
        "bu dükkânda",
    ),
    "cards": (
        "Karten",
        "cartas",
        "cartes",
        "carte",
        "cartas",
        "枚",
        "장",
        "张",
        "張",
        "بطاقة",
        "kart",
    ),
    "No pack": (
        "Kein Pack",
        "Ningún sobre",
        "Aucun booster",
        "Nessuna busta",
        "Nenhum pacote",
        "パックなし",
        "팩 없음",
        "无卡包",
        "無卡包",
        "لا توجد حزمة",
        "Paket yok",
    ),
    "No cards match these filters.": (
        "Keine Karten passen zu diesen Filtern.",
        "Ninguna carta coincide con estos filtros.",
        "Aucune carte ne correspond à ces filtres.",
        "Nessuna carta corrisponde a questi filtri.",
        "Nenhuma carta corresponde a estes filtros.",
        "この条件に合うカードはありません。",
        "이 필터에 맞는 카드가 없습니다.",
        "没有符合这些筛选条件的卡片。",
        "沒有符合這些篩選條件的卡片。",
        "لا توجد بطاقات تطابق هذه المرشحات.",
        "Bu filtrelere uyan kart yok.",
    ),
    "Owned cards": (
        "Karten im Besitz",
        "Cartas en posesión",
        "Cartes possédées",
        "Carte possedute",
        "Cartas na coleção",
        "所持カード",
        "보유 카드",
        "已拥有的卡片",
        "已擁有的卡片",
        "البطاقات المملوكة",
        "Sahip olunan kartlar",
    ),
}
CTX = "Dec 19 (user, card lookup option D): the Card lookup panel (card-lookup.js) and its hotkey"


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
