"""A booster bought in a run's shop holds better cards of its set than one opened for a starting Deck."""

import random

import campaign
import card_rarity
import content
import pytest
import shop_boosters
import single_prices

OPENED = 60
PACK = "EN-MRD"
STRONG_TIER = 3


@pytest.fixture
def opened():
    """Pairs of a pack as it is drawn and as the shop sells it, for the same run."""
    rng = random.Random(3)
    run = campaign.new_run(0)
    run["pool"] = run.get("pool") or []
    pack = content.PACK_BY_ID[PACK]
    drawn = [campaign.open_pack(PACK, rng) for _ in range(OPENED)]
    return [(cards, shop_boosters.improve(run, pack, cards, rng)) for cards in drawn]


def _strong(cards):
    return sum(single_prices.tier(cid) >= STRONG_TIER for cid in cards)


def test_every_pack_holds_a_strong_card(opened):
    assert all(_strong(better) for _, better in opened)
    assert sum(_strong(b) for _, b in opened) > sum(_strong(d) for d, _ in opened)


def test_cards_come_from_the_set_without_repeats(opened):
    pack = content.PACK_BY_ID[PACK]
    listed = set(pack["common"] + pack["rare"])
    for drawn, better in opened:
        assert len(better) == len(drawn)
        assert len({campaign.print_identity(cid) for cid in better}) == len(better)
        assert set(better) <= listed | set(drawn)


def test_every_pack_holds_staples_real_decks_play(opened):
    staples = lambda cards: sum(map(shop_boosters.is_staple, cards))
    assert all(staples(better) >= shop_boosters.STAPLES for _, better in opened)


def test_ultra_rares_stay_as_drawn(opened):
    ultra = lambda cards: [cid for cid in cards if cid in card_rarity.ULTRA_RARES]
    for drawn, better in opened:
        assert sorted(ultra(better)) == sorted(ultra(drawn))
