"""Every other official card for the Deck editor and Free Duels: android/web/public/all-cards.json.

The campaign's pool stays data/era-cards.json. This adds the rest of BabelCDB's official OCG and TCG cards, with the
sets announced so far, so they can be built into decks and tested without appearing in packs. A duel with Synchro, Xyz,
Pendulum or Link cards uses newer rules (android/web/src/engine/modern-rules.js). Their pictures are not shipped (the
iOS app downloads them when first shown).

Used by tools/build_android.py after tools/card_databases.py.
"""

import json
import sqlite3
from pathlib import Path

import card_databases

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / "android/web/public/all-cards.json"
# Official names and texts of cards the databases still translate their own way, by code (tools/english_cards.py).
ENGLISH = ROOT / "assets/data/english-cards.json"
# English pictures of cards that only have a Japanese scan online; the build ships them as they are.
ENGLISH_PICTURES = ROOT / "assets/img/cards-english"
OCG_AND_TCG = 3
TOKEN = 0x4000
# Where a row of _rows has the name, after its first four columns.
NAME_IN_REST = 5
PENDULUM = 0x1000000
LINK = 0x4000000
ATTRIBUTES = {
    1: "EARTH",
    2: "WATER",
    4: "FIRE",
    8: "WIND",
    16: "LIGHT",
    32: "DARK",
    64: "DIVINE",
}
# In bit order, from 0x1.
RACES = (
    "Warrior",
    "Spellcaster",
    "Fairy",
    "Fiend",
    "Zombie",
    "Machine",
    "Aqua",
    "Pyro",
    "Rock",
    "Winged Beast",
    "Plant",
    "Insect",
    "Thunder",
    "Dragon",
    "Beast",
    "Beast-Warrior",
    "Dinosaur",
    "Fish",
    "Sea Serpent",
    "Reptile",
    "Psychic",
    "Divine-Beast",
    "Creator God",
    "Wyrm",
    "Cyberse",
    "Illusion",
)
# Spell and Trap "race" shown by the card window, first match wins.
BACKROW_KINDS = (
    (0x10000, "Quick-Play"),
    (0x20000, "Continuous"),
    (0x40000, "Equip"),
    (0x80000, "Field"),
    (0x80, "Ritual"),
    (0x100000, "Counter"),
)
MONSTER_KINDS = (
    (LINK, "Link Monster"),
    (0x800000, "Xyz Monster"),
    (0x2000, "Synchro Monster"),
    (0x40, "Fusion Monster"),
    (0x80, "Ritual Monster"),
    (0x20, "Effect Monster"),
)


def _labels(card_type, race):
    """(type, race) texts in the form era-cards.json uses."""
    if card_type & 0x6:
        kind = "Spell Card" if card_type & 0x2 else "Trap Card"
        return kind, next(
            (name for bit, name in BACKROW_KINDS if card_type & bit), "Normal"
        )
    kind = next(
        (name for bit, name in MONSTER_KINDS if card_type & bit), "Normal Monster"
    )
    if card_type & PENDULUM:
        kind = f"Pendulum {kind}"
    return kind, next((name for i, name in enumerate(RACES) if race >> i & 1), "")


def _card(row):
    """One content card from a datas+texts row."""
    (
        code,
        alias,
        setcode,
        card_type,
        atk,
        defense,
        level,
        race,
        attribute,
        name,
        desc,
        *strings,
    ) = row
    kind, race_name = _labels(card_type, race)
    # The database packs a Pendulum Monster's scales above its Level, and keeps Link Arrows where DEF would be.
    left_scale, right_scale = level >> 24 & 0xFF, level >> 16 & 0xFF
    link_arrows = 0
    if card_type & LINK:
        link_arrows, defense = defense, 0
    setcodes = [setcode >> shift & 0xFFFF for shift in (0, 16, 32, 48)]
    data = dict(
        code=code,
        alias=alias,
        setcodes=[s for s in setcodes if s],
        type=card_type,
        level=level & 0xFF,
        attribute=attribute,
        race=str(race),
        attack=atk,
        defense=defense,
        lscale=left_scale,
        rscale=right_scale,
        link_marker=link_arrows,
    )
    return dict(
        id=code,
        name=name,
        desc=desc,
        type="Token" if card_type & TOKEN else kind,
        race=race_name,
        attribute=ATTRIBUTES.get(attribute, ""),
        level=level & 0xFF,
        atk=atk,
        defense=defense,
        date="",
        sets=[],
        data=data,
        strings=strings,
        onDemand=True,
    )


def _names():
    """{code: name} of every card. A new set's card can be treated as one of cards.cdb, so no single database will do."""
    names = {}
    for name in (*card_databases.new_sets(), "cards.cdb"):
        with sqlite3.connect(card_databases.TARGET / name) as db:
            names.update(db.execute("SELECT id,name FROM texts"))
    return names


def _rows(database, names):
    """The OCG and TCG cards of one database, by name. `names`: _names()."""
    strings = ",".join(f"t.str{i}" for i in range(1, 17))
    with sqlite3.connect(database) as db:
        rows = db.execute(
            "SELECT d.id,d.alias,setcode,type,atk,def,level,race,attribute,t.name,t.desc,"
            f"{strings} FROM datas d JOIN texts t USING(id) WHERE ot & ? ORDER BY t.name",
            (OCG_AND_TCG,),
        ).fetchall()
    # An alias with the same name is an alternate artwork; another name is a card of its own (Magellanica is treated as
    # Umi). Scripts summon each Token by its own number, so all of them are needed.
    return [
        (code, alias, setcode, card_type, *rest)
        for code, alias, setcode, card_type, *rest in rows
        if not alias or card_type & TOKEN or rest[NAME_IN_REST] != names.get(alias)
    ]


def translate(cards, texts):
    """Gives cards their official English names and texts (english_cards.py), also where other cards name them."""
    renamed = {}
    for card in cards:
        change = texts["cards"].get(str(card["id"]), {})
        if "name" in change:
            renamed[f'"{card["name"]}"'] = f'"{change["name"]}"'
        card.update(change)
    renamed |= texts["words"]
    for card in cards:
        for old, new in texts["words"].items():
            card["name"] = card["name"].replace(old, new)
        for old, new in renamed.items():
            card["desc"] = card["desc"] and card["desc"].replace(old, new)
            card["strings"] = [
                text and text.replace(old, new) for text in card["strings"]
            ]


def _artworks(cards):
    """{code: id in `cards`} for the other codes of these cards: alternate artworks and earlier printings, which decks
    made in other programs may name (android/web/src/duel-link/deck-code.js)."""
    by_name = {card["name"]: card["id"] for card in cards}
    ids = set(by_name.values())
    codes = {}
    for name in ("cards.cdb", *card_databases.new_sets()):
        with sqlite3.connect(card_databases.TARGET / name) as db:
            rows = db.execute(
                "SELECT d.id,d.alias,t.name FROM datas d JOIN texts t USING(id) WHERE ot & ?",
                (OCG_AND_TCG,),
            )
            for code, alias, card_name in rows:
                card = by_name.get(card_name) or (alias if alias in ids else None)
                if card and code not in ids:
                    codes[code] = card
    return codes


def write(pool, known_tokens):
    """Writes the cards that are neither in `pool` (content cards) nor in `known_tokens`; returns how many."""
    ids = {c["id"] for c in pool} | {c["id"] for c in known_tokens}
    names = {c["name"] for c in pool}
    cards, tokens = [], []
    all_names = _names()
    # cards.cdb first: a new set can repeat a card that has its final passcode there.
    for name in ("cards.cdb", *card_databases.new_sets()):
        for row in _rows(card_databases.TARGET / name, all_names):
            card = _card(row)
            if card["id"] in ids:
                continue
            ids.add(card["id"])
            if card["data"]["type"] & TOKEN:
                tokens.append(card)
            elif card["name"] not in names:
                names.add(card["name"])
                cards.append(card)
    artworks = _artworks(pool + cards)
    translate(cards + tokens, json.loads(ENGLISH.read_text(encoding="utf8")))
    cards.sort(key=lambda card: card["name"])
    TARGET.write_text(
        json.dumps(
            dict(cards=cards, tokens=tokens, artworks=artworks), ensure_ascii=False
        ),
        encoding="utf8",
    )
    return len(cards)
