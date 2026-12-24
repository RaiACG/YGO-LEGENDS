"""tools/all_cards.py: which cards the Deck editor and Free Duels get besides the campaign's pool."""

import json
import sqlite3
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools"))
import all_cards  # noqa: E402

EFFECT, SPELL, FIELD, TOKEN, XYZ = 0x21, 0x2, 0x80002, 0x4011, 0x800021
OCG_TCG, ANIME = 3, 4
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
]


@pytest.fixture
def written(tmp_path, monkeypatch):
    """all-cards.json made from ROWS, read back."""
    database, target = tmp_path / "cards.cdb", tmp_path / "all-cards.json"
    strings = ",".join(f"str{i}" for i in range(1, 17))
    db = sqlite3.connect(database)
    db.execute(
        "CREATE TABLE datas (id,ot,alias,setcode,type,atk,def,level,race,attribute,category)"
    )
    db.execute(f"CREATE TABLE texts (id INTEGER PRIMARY KEY,name,desc,{strings})")
    for code, ot, alias, card_type, name in ROWS:
        db.execute(
            "INSERT INTO datas VALUES (?,?,?,0,?,1000,1000,4,1,1,0)",
            (code, ot, alias, card_type),
        )
        db.execute("INSERT INTO texts (id,name,desc) VALUES (?,?,'')", (code, name))
    db.commit()
    db.close()
    monkeypatch.setattr(all_cards, "DATABASE", database)
    monkeypatch.setattr(all_cards, "TARGET", target)
    all_cards.write(
        [dict(id=POOL_CARD, name="Pool Card")],
        [dict(id=KNOWN_TOKEN, name="Known Token")],
    )
    return json.loads(target.read_text(encoding="utf8"))


def test_keeps_new_official_cards_only(written):
    assert {card["name"] for card in written["cards"]} == {"Sea", "Deep Sea City"}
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
