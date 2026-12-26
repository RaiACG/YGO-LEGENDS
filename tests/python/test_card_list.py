"""The card list the game ships (tools/all_cards.py makes it; test_all_cards.py tests that tool): every official card of
the databases is there (user, 2026-12-26: "make sure all card are in completely")."""

import json
import re
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
import all_cards  # noqa: E402
import card_databases  # noqa: E402

LISTED = json.loads(all_cards.TARGET.read_text(encoding="utf8"))
CONTENT = json.loads(
    (ROOT / "android/web/public/content.json").read_text(encoding="utf8")
)
CARDS = {card["id"]: card for card in CONTENT["cards"] + LISTED["cards"]}
JAPANESE = re.compile(r"[\u3040-\u30fa\u30fd-\u30ff\u4e00-\u9fff]")


def test_every_official_card_is_a_card_or_another_artwork_of_one():
    known = {*CARDS, *(int(code) for code in LISTED["artworks"])}
    missing = []
    for name in ("cards.cdb", *card_databases.new_sets()):
        with sqlite3.connect(card_databases.TARGET / name) as db:
            missing += db.execute(
                "SELECT d.id,t.name,d.alias FROM datas d JOIN texts t USING(id) WHERE ot & ? AND NOT type & ?",
                (all_cards.OCG_AND_TCG, all_cards.TOKEN),
            ).fetchall()
    # Another printing of a card counts as that card.
    assert [row for row in missing if row[0] not in known and row[2] not in known] == []


def test_cards_treated_as_a_card_of_an_older_set_are_their_own():
    # Salamangreat Heatleo and Sanctuary are in cards.cdb, these two in the database of a new set.
    for code, treated_as in ((101403048, 41463181), (101403062, 1295111)):
        assert CARDS[code]["data"]["alias"] == treated_as
        assert CARDS[code]["name"] != CARDS[treated_as]["name"]


def test_other_codes_lead_to_the_card_of_their_name():
    # Odd-Eyes Arcray Dragon is treated as Supreme King Z-ARC.
    assert CARDS[LISTED["artworks"]["6218705"]]["name"] == "Odd-Eyes Arcray Dragon"


def test_every_card_is_in_english():
    assert [
        c["name"] for c in CARDS.values() if JAPANESE.search(c["name"] + c["desc"])
    ] == []
