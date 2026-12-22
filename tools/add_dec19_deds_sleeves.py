"""Deds' card sleeves posted on Discord (#og-and-cool-kids): Silent Magician (2026-12-18, msg 1583555828311400600; the
user picked pictures 2, 4 and 5) and Amazoness (2026-12-14, msg 1582170227360137247), added in batches of 3 to 4
(user, 2026-12-19). Batch 2 (user, 2026-12-19): Amazoness pictures 1, 7 and 9 (Tiger, Paladin, Swords
Woman) and his Fire Princess (2026-12-18, msg 1583556761229463614), which unlocks by gaining more than 3,000 LP and dealing
more than 3,000 effect damage in the same duel (sleeve_progress.py 'healAndBurn'). Credit: Deds (the existing sleeve
credit in credits.js).

His pictures are 428x614 with a 13 px frame. As in tools/add_dec7_deds_sleeves.py the frame is trimmed and the art goes to
tools/sleeve-art/cards/<id>.webp for tools/generate_card_sleeves.cjs. Each unlock text gets its 11 translations in
data/i18n/ui/<lang>.json and a catalog row.

Usage:
  python tools/add_dec19_deds_sleeves.py <batch> <D:/Codex Exports/Discord>   art + data + i18n
  python tools/add_dec19_deds_sleeves.py <batch> --text-only [root]                  data + i18n only (root: a copy)
then: runtime/ai/node.exe tools/generate_card_sleeves.cjs --only <ids printed>
Rows that already exist are skipped, so it is safe to run again."""

import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from safe_write import (
    write_text,
)  # a plain write fails while a scanner maps the file (Errno 22)

LANGS = ("de", "es", "fr", "it", "pt", "ja", "ko", "zh", "zh-tw", "ar", "tr")
CTX = "Deds' card sleeve unlock condition (Cosmetics, Achievements), 2026-12-19"


def L(key, n):
    return {"kind": "lifetime", "key": key, "min": n}


# Unlock texts not in the game yet, with (de, es, fr, it, pt, ja, ko, zh, zh-tw, ar, tr), worded like the existing
# "Win N duels against <duelist>." and "Win 3 runs with Dartz." rows of each language.
TEXTS = {
    "Win 1 run with Yugi Muto.": (
        "Gewinne 1 Durchlauf mit Yugi Muto.",
        "Gana 1 partida con Yugi Muto.",
        "Gagnez 1 partie avec Yugi Muto.",
        "Vinci 1 partita con Yugi Muto.",
        "Vença 1 Jornada com Yugi Muto.",
        "武藤遊戯で1回ランに勝利する。",
        "유희로 런에서 1번 승리한다.",
        "使用武藤游戏赢得1次冒险。",
        "使用武藤遊戲贏得1次冒險。",
        "اربح جولة واحدة مع يوجي موتو.",
        "Yugi Muto ile 1 serüven kazan.",
    ),
    "Win 3 runs with Yugi Muto.": (
        "Gewinne 3 Durchläufe mit Yugi Muto.",
        "Gana 3 partidas con Yugi Muto.",
        "Gagnez 3 parties avec Yugi Muto.",
        "Vinci 3 partite con Yugi Muto.",
        "Vença 3 Jornadas com Yugi Muto.",
        "武藤遊戯で3回ランに勝利する。",
        "유희로 런에서 3번 승리한다.",
        "使用武藤游戏赢得3次冒险。",
        "使用武藤遊戲贏得3次冒險。",
        "اربح 3 جولات مع يوجي موتو.",
        "Yugi Muto ile 3 serüven kazan.",
    ),
    "Win 5 runs with Yugi Muto.": (
        "Gewinne 5 Durchläufe mit Yugi Muto.",
        "Gana 5 partidas con Yugi Muto.",
        "Gagnez 5 parties avec Yugi Muto.",
        "Vinci 5 partite con Yugi Muto.",
        "Vença 5 Jornadas com Yugi Muto.",
        "武藤遊戯で5回ランに勝利する。",
        "유희로 런에서 5번 승리한다.",
        "使用武藤游戏赢得5次冒险。",
        "使用武藤遊戲贏得5次冒險。",
        "اربح 5 جولات مع يوجي موتو.",
        "Yugi Muto ile 5 serüven kazan.",
    ),
    "Win 1 duel against Amazoness Paladin.": (
        "Gewinne 1 Duell gegen Amazoness Paladin.",
        "Gana 1 Duelo contra Amazoness Paladin.",
        "Gagnez 1 Duel contre Amazoness Paladin.",
        "Vinci 1 Duello contro Amazoness Paladin.",
        "Vença 1 Duelo contra Amazoness Paladin.",
        "Amazoness Paladinとのデュエルに1回勝利する。",
        "Amazoness Paladin과(와)의 듀얼에서 1번 승리한다.",
        "在与Amazoness Paladin的决斗中获胜1次。",
        "在與Amazoness Paladin的決鬥中獲勝1次。",
        "فز بمبارزة واحدة ضد Amazoness Paladin.",
        "Amazoness Paladin'e karşı 1 düello kazan.",
    ),
    "Win 3 duels against Amazoness Paladin.": (
        "Gewinne 3 Duelle gegen Amazoness Paladin.",
        "Gana 3 Duelos contra Amazoness Paladin.",
        "Gagnez 3 Duels contre Amazoness Paladin.",
        "Vinci 3 Duelli contro Amazoness Paladin.",
        "Vença 3 Duelos contra Amazoness Paladin.",
        "Amazoness Paladinとのデュエルに3回勝利する。",
        "Amazoness Paladin과(와)의 듀얼에서 3번 승리한다.",
        "在与Amazoness Paladin的决斗中获胜3次。",
        "在與Amazoness Paladin的決鬥中獲勝3次。",
        "فز بـ 3 مبارزات ضد Amazoness Paladin.",
        "Amazoness Paladin'e karşı 3 düello kazan.",
    ),
    "Win 5 duels against Amazoness Paladin.": (
        "Gewinne 5 Duelle gegen Amazoness Paladin.",
        "Gana 5 Duelos contra Amazoness Paladin.",
        "Gagnez 5 Duels contre Amazoness Paladin.",
        "Vinci 5 Duelli contro Amazoness Paladin.",
        "Vença 5 Duelos contra Amazoness Paladin.",
        "Amazoness Paladinとのデュエルに5回勝利する。",
        "Amazoness Paladin과(와)의 듀얼에서 5번 승리한다.",
        "在与Amazoness Paladin的决斗中获胜5次。",
        "在與Amazoness Paladin的決鬥中獲勝5次。",
        "فز بـ 5 مبارزات ضد Amazoness Paladin.",
        "Amazoness Paladin'e karşı 5 düello kazan.",
    ),
    "Gain more than 3,000 LP and deal more than 3,000 effect damage in the same duel.": (
        "Erhalte in einem Duell mehr als 3.000 LP und füge im selben Duell mehr als 3.000 Effektschaden zu.",
        "Gana más de 3.000 LP e inflige más de 3.000 de daño por efecto en el mismo Duelo.",
        "Gagnez plus de 3 000 LP et infligez plus de 3 000 dommages d'effet dans le même Duel.",
        "Guadagna più di 3.000 LP e infliggi più di 3.000 danni da effetto nello stesso Duello.",
        "Ganhe mais de 3.000 LP e cause mais de 3.000 de dano por efeito no mesmo Duelo.",
        "1回のデュエルでLPを3000より多く回復し、同じデュエルで3000より多くの効果ダメージを与える。",
        "1번의 듀얼에서 LP를 3000 초과 회복하고, 같은 듀얼에서 3000 초과의 효과 데미지를 준다.",
        "在同1场决斗中回复超过3000的LP，并给予超过3000的效果伤害。",
        "在同1場決鬥中回復超過3000的LP，並給予超過3000的效果傷害。",
        "اكسب أكثر من 3000 نقطة حياة وألحق أكثر من 3000 ضرر تأثير في المبارزة نفسها.",
        "Aynı düelloda 3.000'den fazla CP kazan ve 3.000'den fazla efekt hasarı ver.",
    ),
}

# batch -> rows (sleeve id, Discord image file, name shown, card id or None, unlock text, rule, insert after sleeve id).
# Silent Magician LV4 and LV8 are in Yugi Muto's deck (level-friends-yugi): runs won with him (character 13; user,
# 2026-12-19), counted like The Seal of Orichalcos ('runsWonWith:<id>', sleeve_progress.py). Next to his Swordsman sleeves.
BATCHES = {
    "silent-magician": [
        (
            "silent-magician-lv4",
            "20261219T172424-22408/images/1583555828311400600-3.jpg",
            "Silent Magician LV4",
            73665146,
            "Win 1 run with Yugi Muto.",
            L("runsWonWith:13", 1),
            "gadget-trio",
        ),
        (
            "silent-magician-lv8",
            "20261219T172424-22408/images/1583555828311400600-4.jpg",
            "Silent Magician LV8",
            72443568,
            "Win 3 runs with Yugi Muto.",
            L("runsWonWith:13", 3),
            "silent-swordsman-lv5",
        ),
        (
            "silent-magician-the-silent-fighter",
            "20261219T172424-22408/images/1583555828311400600-1.jpg",
            "Silent Magician the Silent Fighter",
            None,
            "Win 5 runs with Yugi Muto.",
            L("runsWonWith:13", 5),
            "silent-magician-lv8",
        ),
    ],
    # Amazoness Paladin (Tier 2) is the one opponent with an Amazoness deck; his sleeves go before Animal March's.
    "amazoness-fire-princess": [
        (
            "amazoness-tiger",
            "20261214T230628-12168/images/1582170227360137247-0.jpg",
            "Amazoness Tiger",
            10979723,
            "Win 1 duel against Amazoness Paladin.",
            L("oppWin:Amazoness Paladin", 1),
            "vorse-raider-2",
        ),
        (
            "amazoness-swords-woman",
            "20261214T230628-12168/images/1582170227360137247-8.jpg",
            "Amazoness Swords Woman",
            94004268,
            "Win 3 duels against Amazoness Paladin.",
            L("oppWin:Amazoness Paladin", 3),
            "amazoness-tiger",
        ),
        (
            "amazoness-paladin",
            "20261214T230628-12168/images/1582170227360137247-6.jpg",
            "Amazoness Paladin",
            47480070,
            "Win 5 duels against Amazoness Paladin.",
            L("oppWin:Amazoness Paladin", 5),
            "amazoness-swords-woman",
        ),
        (
            "fire-princess",
            "20261219T172424-22408/images/1583556761229463614-0.jpg",
            "Fire Princess",
            64752646,
            "Gain more than 3,000 LP and deal more than 3,000 effect damage in the same duel.",
            {"kind": "duel", "key": "healAndBurn", "min": 3001},
            "happy-lover",
        ),
    ],
}


def add_rows(root, rows):
    path = root / "assets/data/card-sleeves.json"
    data = json.loads(path.read_text(encoding="utf8"))
    added = []
    for sid, file, art, card, text, rule, after in rows:
        ids = [s["id"] for s in data["sleeves"]]
        if sid in ids:
            row = data["sleeves"][ids.index(sid)]
            if (row["art"], row["text"], row["rule"], row.get("card")) != (
                art,
                text,
                rule,
                card,
            ):
                row.update(art=art, text=text, rule=rule, card=card)
                added.append(sid)
            continue
        data["sleeves"].insert(
            ids.index(after) + 1,
            {"id": sid, "art": art, "text": text, "rule": rule, "card": card},
        )
        added.append(sid)
    if added:
        write_text(
            path,
            json.dumps(data, ensure_ascii=False, indent=1),
            encoding="utf8",
            newline="\n",
        )
    sources_path = root / "tools/sleeve-art/sources.json"
    sources = json.loads(sources_path.read_text(encoding="utf8"))
    if any(sources.get(r[0]) != r[1] for r in rows):
        sources.update({r[0]: r[1] for r in rows})
        write_text(
            sources_path,
            json.dumps(sources, indent=1) + "\n",
            encoding="utf8",
            newline="\n",
        )
    return added


def add_texts(root, rows):
    texts = [r[4] for r in rows if r[4] in TEXTS]
    for i, lang in enumerate(LANGS):
        path = root / f"assets/data/i18n/ui/{lang}.json"
        table = json.loads(path.read_text(encoding="utf8"))
        new = {t: TEXTS[t][i] for t in texts if t not in table}
        if new:
            table.update(new)
            write_text(
                path,
                json.dumps(table, ensure_ascii=False, indent=1) + "\n",
                encoding="utf8",
                newline="\n",
            )
    catalog_path = root / "assets/data/i18n/catalog.json"
    catalog = json.loads(catalog_path.read_text(encoding="utf8"))
    have = {r.get("en") for r in catalog}
    new = [
        {"group": "ui", "en": t, "kind": "exact", "ctx": CTX}
        for t in texts
        if t not in have
    ]
    if new:
        catalog += new
        write_text(
            catalog_path,
            json.dumps(catalog, ensure_ascii=False, indent=1) + "\n",
            encoding="utf8",
            newline="\n",
        )


def add_art(folder, rows):
    from PIL import Image

    for sid, file, *_ in rows:
        with Image.open(folder / file) as im:
            flat = im.convert("RGB")
            w, h = flat.size
            assert (w, h) == (428, 614), (file, w, h)
            flat.crop((13, 13, w - 13, h - 13)).save(
                ROOT / f"tools/sleeve-art/cards/{sid}.webp", quality=85, method=6
            )


def main(batch, *args):
    rows = BATCHES[batch]
    if args and args[0] == "--text-only":
        root = Path(args[1]) if len(args) > 1 else ROOT
    else:
        root = ROOT
        add_art(Path(args[0]), rows)
    added = add_rows(root, rows)
    add_texts(root, rows)
    print("added", added)
    print(",".join(r[0] for r in rows))


if __name__ == "__main__":
    main(*sys.argv[1:])
