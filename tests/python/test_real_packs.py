"""Shops, routes and rewards only offer real boosters; the made-up packs are left to the duelists' starting decks."""

import random

import content
import pytest
import shop_rewards

ROLLS = 300  # random rewards drawn


@pytest.mark.parametrize("index", range(len(content.CHARACTERS)))
def test_every_opponent_guarantees_a_real_pack(index):
    reward = shop_rewards.reward_for(index)
    assert shop_rewards.is_real(content.PACK_BY_ID[reward["pack"]])


def test_random_rewards_are_real_packs():
    rng = random.Random(1)
    for _ in range(ROLLS):
        pack = shop_rewards.random_reward(rng)["pack"]
        assert shop_rewards.is_real(content.PACK_BY_ID[pack])


def test_made_up_packs_are_never_in_a_shop():
    rng = random.Random(1)
    offered = [
        pack["id"] for pack in content.PACKS if shop_rewards.pack_offered(pack, rng)
    ]
    assert offered
    assert all(pack.startswith(("EN-", "JP-")) for pack in offered)


def test_a_duelists_own_pack_becomes_its_real_booster():
    assert shop_rewards.real_pack("DRAFT-SETO-KAIBA") == "EN-LOB"
    assert shop_rewards.real_pack("JP-303") == "JP-303"
