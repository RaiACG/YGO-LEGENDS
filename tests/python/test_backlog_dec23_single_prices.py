"""Dec 23 backlog (user): shop singles cost a random price inside their card's tier range."""

import random

import campaign as g
import campaign_expansion  # noqa: F401  (adds new_run, restock)
import single_prices as sp

RANGES = {1: (8, 12), 2: (10, 15), 3: (13, 20), 4: (20, 30)}


def _id(name):
    return next(c["id"] for c in g.CARDS if c["name"] == name)


def test_tiers_of_known_cards():
    assert sp.tier(_id("Pot of Greed")) == 4
    assert sp.tier(_id("Mirror Force")) == 4
    assert sp.tier(_id("Dian Keto the Cure Master")) == 1
    assert sp.price_range(_id("Pot of Greed")) == (20, 30)
    assert sp.price_range(123456789) == (10, 15)  # not listed: tier 2


def test_most_cards_are_tier_2_or_3():
    tiers = [sp.tier(c["id"]) for c in g.CARDS]
    assert sum(t in (2, 3) for t in tiers) > 0.6 * len(tiers)
    assert tiers.count(4) < 0.08 * len(tiers)


def test_shop_singles_use_their_tier_range():
    run = g.new_run(0)
    seen = set()
    for seed in range(12):
        run["shop"] = []
        g.restock(run, random.Random(seed))
        for item in run["shop"]:
            if item["kind"] == "single":
                lo, hi = RANGES[sp.tier(item["id"])]
                assert lo <= item["price"] <= hi
                seen.add(item["price"])
    assert len(seen) > 4
