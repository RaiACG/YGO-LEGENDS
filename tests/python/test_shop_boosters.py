"""A booster bought in a run's shop, or opened for a starting Deck, holds better cards of its set than chance gives."""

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
WEAK_BODY = 1200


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


def _weak(cards):
    """Basic monsters nobody would play: a poor body, and no staple."""
    return sum(
        campaign.normal_starter(cid)
        and not shop_boosters.is_staple(cid)
        and max(
            campaign.BY_ID[cid]["data"]["attack"],
            campaign.BY_ID[cid]["data"]["defense"],
        )
        < WEAK_BODY
        for cid in cards
    )


def _start(rng, theme=()):
    """The packs of a starting Deck as drawn and as the run gets them."""
    packs = [PACK] * 4
    drawn = [campaign.open_pack(pack, rng) for pack in packs]
    signatures = list(theme)[:3]
    return drawn, shop_boosters.starting_packs(0, signatures, packs, drawn, rng, theme)


def test_a_starting_deck_gets_fewer_weak_monsters_and_as_many_basic_ones():
    rng = random.Random(5)
    basics = lambda cards: sum(map(campaign.normal_starter, cards))
    weak_drawn = weak_better = 0
    for _ in range(OPENED // 4):
        for drawn, better in zip(*_start(rng)):
            assert basics(better) >= basics(drawn)
            weak_drawn += _weak(drawn)
            weak_better += _weak(better)
    assert weak_better < weak_drawn / 2


def test_the_first_starting_packs_bring_cards_of_the_theme():
    harpies = [card["id"] for card in campaign.CARDS if "Harpie" in card["name"]]
    _, better = _start(random.Random(5), harpies)
    themed = [len(set(cards) & set(harpies)) for cards in better]
    assert min(themed[: shop_boosters.THEME_PACKS]) >= 2
