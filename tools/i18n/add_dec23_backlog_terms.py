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
    # Duel log: coin tosses and dice rolls (duel.js onMessage, Discord Dec 21)
    "Coin toss: {0}": (
        "pattern",
        "Dec 23: duel log line for a coin toss; {0} is Heads or Tails (more results follow after ' · ')",
        (
            "Münzwurf: {0}",
            "Lanzamiento de moneda: {0}",
            "Lancer de pièce : {0}",
            "Lancio della moneta: {0}",
            "Cara ou coroa: {0}",
            "コイントス：{0}",
            "동전 던지기: {0}",
            "掷硬币：{0}",
            "擲硬幣：{0}",
            "رمي العملة: {0}",
            "Yazı tura: {0}",
            "Lempar koin: {0}",
        ),
    ),
    "Dice roll: {0}": (
        "pattern",
        "Dec 23: duel log line for a dice roll; {0} is the number rolled",
        (
            "Würfelwurf: {0}",
            "Tirada de dado: {0}",
            "Lancer de dé : {0}",
            "Lancio del dado: {0}",
            "Rolagem de dado: {0}",
            "サイコロ：{0}",
            "주사위 굴리기: {0}",
            "掷骰子：{0}",
            "擲骰子：{0}",
            "رمي النرد: {0}",
            "Zar atışı: {0}",
            "Lempar dadu: {0}",
        ),
    ),
    # Route screen View deck without Deck Spyglass (mobile_backend / tag_campaign peek-deck, Discord Dec 22)
    "Reveal this opponent first.": (
        "exact",
        "Dec 23: error when viewing the deck of an opponent who is not revealed yet",
        (
            "Decke diesen Gegner zuerst auf.",
            "Revela primero a este oponente.",
            "Révèle d'abord cet adversaire.",
            "Rivela prima questo avversario.",
            "Revele este oponente primeiro.",
            "先にこの対戦相手を公開してください。",
            "먼저 이 상대를 공개하세요.",
            "请先揭示这名对手。",
            "請先揭示這名對手。",
            "اكشف هذا الخصم أولًا.",
            "Önce bu rakibi açığa çıkar.",
            "Ungkap lawan ini terlebih dahulu.",
        ),
    ),
    # Deck editor "★ All" menu › Not in deck (mark-all.js; nclanc on itch.io, Dec 22)
    "Mark {0} cards not in the deck No?": (
        "pattern",
        "Dec 23: confirm in the deck editor's mark-all menu; {0} is how many shown cards the deck has no copy of",
        (
            "{0} Karten, die nicht im Deck sind, mit Nein markieren?",
            "¿Marcar como No {0} cartas que no están en el deck?",
            "Marquer Non {0} cartes qui ne sont pas dans le deck ?",
            "Segnare come No {0} carte che non sono nel Deck?",
            "Marcar como Não {0} cards que estão fora do deck?",
            "デッキ外の{0}枚を「いいえ」にしますか？",
            "덱에 없는 {0}장을 \"아니요\"로 표시할까요?",
            "把不在卡组中的{0}张卡标记为否？",
            "把不在牌組中的{0}張卡標記為否？",
            "هل تعلّم {0} بطاقة ليست في المجموعة بلا؟",
            "Destede olmayan {0} kartı Hayır olarak işaretle?",
            "Tandai Tidak {0} kartu yang tidak di Deck?",
        ),
    ),
    # Card Picker window: the card pool outside the deck (mobile.js collectionPeek; user, Dec 23)
    "View collection": (
        "exact",
        "Dec 23: Card Picker window, folds out the card pool cards not in the deck (beside View deck)",
        (
            "Sammlung ansehen",
            "Ver colección",
            "Voir la collection",
            "Vedi la collezione",
            "Ver coleção",
            "コレクションを見る",
            "컬렉션 보기",
            "查看收藏",
            "查看收藏",
            "عرض المقتنيات",
            "Koleksiyonu görüntüle",
            "Lihat Koleksi",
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
