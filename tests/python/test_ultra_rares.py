"""Ultra Rares stay a find: packs and shops seldom hold one, and the odds the game shows agree with what packs give."""

import random

import campaign
import card_rarity
import content
import pack_odds
import pytest
import storage

OPENED = 400  # packs opened
MOST_PACKS = 0.2  # share of a pack's copies that may hold an Ultra Rare


def _crowded_pack():
    """A pack like those of the last eras: a third of its rare cards and a tenth of the others are Ultra Rares."""
    ultra = sorted(card_rarity.ULTRA_RARES & campaign.BY_ID.keys())
    monsters = [cid for cid in ultra if campaign.normal_starter(cid)]
    others = [
        cid
        for cid, card in campaign.BY_ID.items()
        if cid not in card_rarity.ULTRA_RARES and card["data"]["type"] & 1
    ]
    return {
        "id": "TEST-ULTRA",
        "name": "Test",
        "region": "EN",
        "common": others[:45] + monsters[:5],
        "rare": others[45:65] + ultra[-10:],
    }


@pytest.fixture
def pack(monkeypatch):
    pack = _crowded_pack()
    monkeypatch.setitem(content.PACK_BY_ID, pack["id"], pack)
    return pack


def test_few_packs_hold_an_ultra_rare(pack):
    rng = random.Random(1)
    opened = [campaign.open_pack(pack["id"], rng) for _ in range(OPENED)]
    lucky = sum(
        any(cid in card_rarity.ULTRA_RARES for cid in cards) for cards in opened
    )
    assert 0 < lucky / OPENED < MOST_PACKS


def test_shown_odds_agree_with_the_draws(pack):
    rng = random.Random(2)
    drawn = sum(
        cid in card_rarity.ULTRA_RARES
        for _ in range(OPENED)
        for cid in campaign.open_pack(pack["id"], rng)
    )
    rows = pack_odds.inspect_pack(pack["id"], storage.profile())
    shown = sum(r["chance"] for r in rows if r["id"] in card_rarity.ULTRA_RARES)
    assert drawn / OPENED == pytest.approx(shown, abs=0.06)


def test_shops_seldom_stock_one():
    ultra = next(iter(card_rarity.ULTRA_RARES & campaign.BY_ID.keys()))
    assert card_rarity.stock_weight(ultra) < card_rarity.weight(ultra) / 2
