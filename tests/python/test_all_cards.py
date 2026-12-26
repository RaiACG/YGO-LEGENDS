"""tools/all_cards.py: which cards the Deck editor and Free Duels get besides the campaign's pool."""

import json
import sqlite3
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools"))
import all_cards  # noqa: E402
from asset_paths import served  # noqa: E402

EFFECT, SPELL, FIELD, TOKEN = 0x21, 0x2, 0x80002, 0x4011
XYZ, LINK, PENDULUM = 0x800021, 0x4000021, 0x1000021
OCG_TCG, ANIME = 3, 4
# Left scale 8, right scale 5, Level 4, as the database packs them.
LEVEL_AND_SCALES = 0x08050004
DEFENSE = 1000
POOL_CARD = 1
KNOWN_TOKEN = 2
# id, ot, alias, type, name
ROWS = [
    (POOL_CARD, OCG_TCG, 0, EFFECT, "Pool Card"),
    (KNOWN_TOKEN, OCG_TCG, 0, TOKEN, "Known Token"),
    (100, OCG_TCG, 0, FIELD, "Sea"),
    (101, OCG_TCG, 100, FIELD, "Sea"),
    (102, OCG_TCG, 100, FIELD, "Deep Sea City"),
    (103, OCG_TCG, 0, XYZ, "Overlay Monster"),
    (104, ANIME, 0, SPELL, "Anime Spell"),
    (105, OCG_TCG, 0, TOKEN, "New Token"),
    (106, OCG_TCG, 0, LINK, "Arrow Monster"),
    (107, OCG_TCG, 0, PENDULUM, "Swinging Monster"),
]
NEW_SET = "prerelease-test.cdb"
NEW_SET_ROWS = [
    (103, OCG_TCG, 0, XYZ, "Overlay Monster"),
    (201, OCG_TCG, 0, FIELD, "Sea"),
    (202, OCG_TCG, 0, EFFECT, "Announced Monster"),
    # Treated as a card that only the other database has.
    (203, OCG_TCG, 100, FIELD, "Rising Sea"),
]


def _database(path, rows):
    """A card database holding `rows`."""
    strings = ",".join(f"str{i}" for i in range(1, 17))
    db = sqlite3.connect(path)
    db.execute(
        "CREATE TABLE datas (id,ot,alias,setcode,type,atk,def,level,race,attribute,category)"
    )
    db.execute(f"CREATE TABLE texts (id INTEGER PRIMARY KEY,name,desc,{strings})")
    for code, ot, alias, card_type, name in rows:
        db.execute(
            "INSERT INTO datas VALUES (?,?,?,0,?,1000,?,?,1,1,0)",
            (code, ot, alias, card_type, DEFENSE, LEVEL_AND_SCALES),
        )
        db.execute("INSERT INTO texts (id,name,desc) VALUES (?,?,'')", (code, name))
    db.commit()
    db.close()


@pytest.fixture
def written(tmp_path, monkeypatch):
    """all-cards.json made from ROWS, read back."""
    target = tmp_path / "all-cards.json"
    _database(tmp_path / "cards.cdb", ROWS)
    _database(tmp_path / NEW_SET, NEW_SET_ROWS)
    monkeypatch.setattr(all_cards.card_databases, "TARGET", tmp_path)
    monkeypatch.setattr(all_cards.card_databases, "new_sets", lambda: [NEW_SET])
    monkeypatch.setattr(all_cards, "TARGET", target)
    all_cards.write(
        [dict(id=POOL_CARD, name="Pool Card")],
        [dict(id=KNOWN_TOKEN, name="Known Token")],
    )
    return json.loads(target.read_text(encoding="utf8"))


def test_keeps_new_official_cards_only(written):
    assert {card["name"] for card in written["cards"]} == {
        "Sea",
        "Deep Sea City",
        "Overlay Monster",
        "Arrow Monster",
        "Swinging Monster",
        "Announced Monster",
        "Rising Sea",
    }
    assert [token["name"] for token in written["tokens"]] == ["New Token"]


def test_alternate_artwork_is_not_a_second_card(written):
    assert [card["id"] for card in written["cards"] if card["name"] == "Sea"] == [100]


def test_card_treated_as_another_keeps_its_alias(written):
    city = next(card for card in written["cards"] if card["name"] == "Deep Sea City")
    assert city["data"]["alias"] == 100
    assert (city["type"], city["race"], city["onDemand"]) == (
        "Spell Card",
        "Field",
        True,
    )


def test_reads_link_arrows_and_pendulum_scales(written):
    link, pendulum = (
        next(card for card in written["cards"] if card["name"] == name)
        for name in ("Arrow Monster", "Swinging Monster")
    )
    assert (link["type"], link["defense"]) == ("Link Monster", 0)
    assert link["data"]["link_marker"] == DEFENSE
    assert pendulum["type"] == "Pendulum Effect Monster"
    assert (pendulum["level"], pendulum["defense"]) == (4, DEFENSE)
    assert (pendulum["data"]["lscale"], pendulum["data"]["rscale"]) == (8, 5)


def test_translate_renames_a_card_wherever_it_is_named():
    cards = [
        dict(id=1, name="Bingo Card", desc="Draw 1 card.", strings=["", ""]),
        dict(
            id=2,
            name="Piña Dive",
            desc='Add 1 "Bingo Card" or "Piña" card.',
            strings=['Use "Bingo Card"', ""],
        ),
    ]
    texts = dict(
        cards={"1": dict(name="Bingo!", desc="Draw 2 cards.")}, words={"Piña": "Pinya"}
    )
    all_cards.translate(cards, texts)
    assert [card["name"] for card in cards] == ["Bingo!", "Pinya Dive"]
    assert cards[0]["desc"] == "Draw 2 cards."
    assert cards[1]["desc"] == 'Add 1 "Bingo!" or "Pinya" card.'
    assert cards[1]["strings"][0] == 'Use "Bingo!"'


def test_every_english_picture_is_served_as_its_card_and_kept_by_the_ios_app():
    root = all_cards.ROOT
    kept = json.loads((root / "tools/ios/keep-pictures.json").read_text("utf8"))
    pictures = list(all_cards.ENGLISH_PICTURES.glob("*.jpg"))
    assert pictures
    for picture in pictures:
        assert served(picture).as_posix() == f"cards/{picture.name}"
        assert int(picture.stem) in kept
