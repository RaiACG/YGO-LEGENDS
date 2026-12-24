"""The user's relic picks of 2026-12-24 (game/relics/relics_dec24.py): the shop and card-pool rules. Their duel rules run in
the real core in tests/js/relics_dec24.test.mjs."""

import random

import approved_relics as ar
import campaign as g
import campaign_expansion  # noqa: F401  (adds new_run and the run rules to campaign)
import content
import pytest
import random_cards
import relic_fusions
import relics_dec24


@pytest.fixture
def run():
    r = g.new_run(0)
    r["stage"] = "shop"
    return r


def test_the_new_relics_and_their_prices():
    assert content.ARTIFACTS["x_ray_glasses"][:2] == ("X-Ray Glasses", 300)
    assert content.ARTIFACTS["send_in_the_clowns"][1] == 80
    assert content.ARTIFACTS["safety_net"][1] == 80
    for key in relics_dec24.CURSED_KEYS:
        assert key in ar.CURSED_IDS
    assert relic_fusions.RECIPES["clown_party"] == ("send_in_the_clowns", "safety_net")


def test_clowns_are_the_monsters_named_clown():
    names = {g.BY_ID[cid]["name"] for cid in relics_dec24.clown_ids()}
    assert {"Saggi the Dark Clown", "Crass Clown", "Dream Clown"} <= names
    assert all("Clown" in name for name in names)


def test_mystery_party_stocks_only_random_packs(run):
    run["artifacts"].append("cursed_mystery_party")
    g.restock(run, random.Random(1))
    packs = [x["id"] for x in run["shop"] if x["kind"] == "pack"]
    assert packs and set(packs) == {random_cards.RANDOM_PACK}


def test_mystery_party_is_not_offered_to_randomizer_runs(run):
    assert ar.eligible(run, "cursed_mystery_party")
    run["random_cards"] = {"bundles": [[1]]}
    assert not ar.eligible(run, "cursed_mystery_party")


def test_x_ray_glasses_shows_the_cards_the_pack_gives(run):
    g.restock(run, random.Random(2))
    index = next(i for i, x in enumerate(run["shop"]) if x["kind"] == "pack")
    with pytest.raises(ValueError):
        g.xray_pack(run, index)
    run["artifacts"].append("x_ray_glasses")
    seen = g.xray_pack(run, index)
    assert len(seen) >= 5 and g.xray_pack(run, index) == seen
    run["gold"] = 10_000
    assert g.buy(run, index, random.Random(3))[: len(seen)] == seen


def test_x_ray_glasses_is_not_offered_in_tag(run):
    assert campaign_expansion.shop_relic_eligible(run, "x_ray_glasses")
    run["history_mode"] = "tag"
    assert not campaign_expansion.shop_relic_eligible(run, "x_ray_glasses")


@pytest.mark.parametrize("keys,name", relics_dec24.CARD_GIFTS)
def test_card_relics_give_their_card_once(run, keys, name):
    given = g.acquire_relic(run, keys[0], random.Random(4))
    assert given.count(g.BY_NAME[name]["id"]) == 1
    assert f'Add 1 "{name}" to your card pool' in content.ARTIFACTS[keys[0]][2]
    # A second relic naming the same card adds no second copy.
    for other in keys[1:]:
        if other in content.ARTIFACTS and other not in relic_fusions.KEYS:
            assert g.BY_NAME[name]["id"] not in g.acquire_relic(run, other)
