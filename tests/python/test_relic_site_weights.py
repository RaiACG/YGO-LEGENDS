"""The relic site's weight calculator and changes banner (user, Dec 23).

shop_odds.odds works the offer weights and theme chances out once per calculation: it must give exactly the shop picks
the game's own uncached archetype_relics.shop_sample gives for the same seed. build_relic_site.changes lists what a
version changed against the snapshot before it.
"""

import json
import random
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "relic-site"))
sys.path.insert(0, str(ROOT / "tools"))

import archetype_relics as A  # noqa: E402
import approved_relics as ar  # noqa: E402
import campaign as g  # noqa: E402
import shop_odds  # noqa: E402
import shop_rewards as S  # noqa: E402
from content import ARTIFACTS  # noqa: E402

DECK = "3 Harpie Lady\n3 Harpie Lady Sisters\n2 Elegant Egotist\nMirror Force x3\nNot A Real Card"


def test_odds_match_the_uncached_shop():
    spec = dict(character=0, variant=0, category="Winged Beast", owned=[], deck=DECK, shops=100, seed=5)
    got = json.loads(shop_odds.odds(json.dumps(spec)))
    run, _ = shop_odds._run(spec)
    avail = g.shop_relic_pool(run)
    fav = S.category_tiers("Winged Beast")
    prices = {a: ar.price(run, "artifact", max(1, round(ARTIFACTS[a][1]))) for a in avail}
    rng, seen = random.Random(5), Counter()
    for _ in range(100):
        seen.update(A.shop_sample(list(avail), 3, run, rng, fav, S.CATEGORY_RELIC_BOOST, prices))
    assert {x["key"]: round(x["chance"] * 100) for x in got["relics"]} == {k: seen[k] for k in avail}
    assert got["unknown"] == ["Not A Real Card"] and got["deck"] == 11 and got["slots"] == 3
    # The cached weights are put back afterwards.
    assert A.offer_weights.__name__ == "offer_weights" and A.team_theme_chances.__name__ == "team_theme_chances"


def test_locked_duelists_work():
    got = json.loads(shop_odds.odds(json.dumps(dict(character=3, variant=1, deck="", shops=100))))
    assert got["relics"] and got["deck"] > 0


def test_changes_list():
    import tempfile

    import build_relic_site as B

    real = B.HISTORY
    with tempfile.TemporaryDirectory() as tmp:
        B.HISTORY = Path(tmp)
        try:
            old = {"a": dict(name="A", price=50, type="relic", text="old"), "b": dict(name="B", price=10, type="relic", text="x")}
            (B.HISTORY / "0.2.9.json").write_text(json.dumps(old), encoding="utf8")
            new = {"a": dict(name="A", price=60, type="relic", text="new"), "c": dict(name="C", price=5, type="relic", text="y")}
            out = {(x["key"], x["what"]) for x in B.changes("0.2.10", new)}
            assert out == {("a", "price"), ("a", "text"), ("b", "removed"), ("c", "added")}
            assert B.changes("0.2.9", new) == []
        finally:
            B.HISTORY = real
