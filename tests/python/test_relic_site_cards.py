"""The relic site's Cards page (user, Dec 23): cards_data.py writes every card-weight source from the game's own code, and
shop_odds.card_odds gives the shop single weights the game's restock multiplies for a Deck, category and rerolls.
"""

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "relic-site"))
sys.path.insert(0, str(ROOT / "tools"))

import card_rarity as CR  # noqa: E402
import campaign as g  # noqa: E402
import relic_affinity as R  # noqa: E402
import shop_odds  # noqa: E402
import shop_rewards as S  # noqa: E402

DECK = "3 Blue-Eyes White Dragon\n3 Luster Dragon\n3 Polymerization\n3 Blue-Eyes Ultimate Dragon\n2 Fusion Sage\nNot A Real Card"


def test_card_odds_follow_the_game_weights():
    spec = dict(character=1, variant=0, category="Dragon", rerolls=2, deck=DECK)
    got = json.loads(shop_odds.card_odds(json.dumps(spec)))
    assert got["unknown"] == ["Not A Real Card"] and got["deck"] == 14 and got["rerolls"] == 2
    assert got["poly"]  # 3 Fusion Monsters and 5+ fusion cards
    run, _ = shop_odds._run(spec)
    rows = {r[0]: r for r in got["cards"]}
    maxed = S.maxed_identities(run)
    cards = [c for c in g.CARDS if S.limit_key(c["id"]) not in maxed]
    deck = R.card_multipliers(cards, run, {})
    assert set(rows) == {c["id"] for c in cards}
    for c in cards:
        cid = c["id"]
        w = CR.weight(cid) * deck[cid] * (3 if S.removes_backrow(c) else 1) * (S.POLY_BOOST if cid == S.POLYMERIZATION else 1)
        assert abs(rows[cid][2] - deck[cid]) < 1e-3 and abs(rows[cid][3] - w) < 2e-3, c["name"]
        assert (rows[cid][4] is not None) == S.matches(c, "Dragon")
    # About 10 singles per shop: 5 featured, 4 general and the removal card.
    assert 9 < sum(r[5] for r in got["cards"]) <= 10.01


def test_empty_decklist_uses_the_whole_starting_pool():
    got = json.loads(shop_odds.card_odds(json.dumps(dict(character=1, variant=0, deck=""))))
    run, _ = shop_odds._run(dict(character=1, variant=0))
    assert got["deck"] == len(run["pool"]) and got["general_slots"] == 9 and got["shelf"] == 0


def test_cards_page_data_from_the_game():
    out = subprocess.run(
        [sys.executable, "-B", str(ROOT / "tools" / "relic-site" / "cards_data.py"), str(ROOT)],
        capture_output=True,
        text=True,
        encoding="utf8",
        check=True,
    )
    data = json.loads(out.stdout)
    ids = [s["id"] for s in data["sections"]]
    assert ids == ["slots", "rarity", "deck", "category", "routes", "boosts", "never", "packs", "other", "example"], out.stderr
    text = "\n".join(s["md"] for s in data["sections"])
    for number in (R.DEAD_CARD, R.CARD_BOOST_CAP, R.NEUTRAL_CARD_CAP, R.ARCHETYPE_CEILING, CR.ULTRA_WEIGHT, S.POLY_BOOST):
        assert f"x{number:g}" in text or f"{number:g}" in text, number
    assert f"counts as {R.MARK_YES_COPIES} " in text
    assert data["calculator"] and "Dragon" in data["categories"]
