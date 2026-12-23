"""Dec 23b itch.io items (itch2): Attribute Orbs keep their odds once one is owned."""

import archetype_relics as ar
import campaign as g
import campaign_expansion  # noqa: F401  (adds new_run, shop_relic_pool)

ORBS = ("ember", "tide", "gale", "earth")


def _four_attribute_run(owned):
    want = {"FIRE": 10, "WATER": 10, "WIND": 10, "EARTH": 10}
    deck = []
    for c in g.CARDS:
        a = c.get("attribute")
        t = c["data"]["type"]
        if t & 1 and not t & 0x40 and want.get(a, 0) > 0 and c["data"].get("level", 4) <= 4:
            deck.append(c["id"])
            want[a] -= 1
    run = g.new_run(0)
    run["pool"] = deck
    run["selected"] = list(range(len(deck)))
    run["artifacts"] = list(owned)
    run["round"] = 4
    return run


def _shares(run):
    w = ar.offer_weights(g.shop_relic_pool(run), run, shop=True)
    total = sum(b * x for b, x, _ in w.values())
    return w, {k: w[k][0] * w[k][1] / total for k in ORBS if k in w}


def test_owning_one_orb_lifts_the_missing_orbs_like_other_set_pieces():
    # itch.io, texcrash98 (Dec 23): after one Orb the others seemed rarer. Their Attribute theme rule kept them out of the
    # fusion piece lift every other set's missing pieces get, so they now get it too.
    before_w, before = _shares(_four_attribute_run([]))
    after_w, after = _shares(_four_attribute_run(["ember"]))
    for k in ("tide", "gale", "earth"):
        assert after_w[k][0] == ar.FUSION_PIECE_BOOST * before_w[k][0]
        assert after[k] >= before[k]


def test_orbs_are_not_lifted_without_an_orb_owned():
    w, _ = _shares(_four_attribute_run([]))
    assert all(w[k][0] == 1.0 for k in ORBS)
