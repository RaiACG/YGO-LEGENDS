"""Dec 23 backlog (Earth Dragon Alaba, Discord Dec 20): the new Mod Maker blocks are checked like the others and the
card block is never dealt to randomized cards (the engine plays them in tests/js/backlog_dec23_mod_blocks.test.mjs)."""

import mod_relic_blocks as m
import pytest
import randomizer


def test_summon_choose_takes_each_zone_and_refuses_others():
    for zone in m.FROM:
        lua = m.lua([{"when": {"k": "standby", "whose": "you"}, "do": [{"k": "summon_choose", "from": zone}]}])
        assert m.FROM[zone][1] in lua and "HINTMSG_SPSUMMON" in lua
    with pytest.raises(ValueError):
        m.check([{"when": {"k": "standby", "whose": "you"}, "do": [{"k": "summon_choose", "from": "banished"}]}])


def test_extra_attacks_n_is_always_on_and_bounded():
    lua = m.lua([{"when": {"k": "always"}, "do": [{"k": "extra_attacks_n", "n": 4}]}])
    assert "EFFECT_EXTRA_ATTACK" in lua and "SetValue(3)" in lua
    for bad in (1, 6):
        with pytest.raises(ValueError):
            m.check([{"when": {"k": "always"}, "do": [{"k": "extra_attacks_n", "n": bad}]}])
    with pytest.raises(ValueError):
        m.check([{"when": {"k": "standby", "whose": "you"}, "do": [{"k": "extra_attacks_n", "n": 2}]}])


def test_skip_n_draw_phases_is_a_mod_only_card_block():
    spec = randomizer.ACTS["skip_next_n_draw_phases"]
    assert spec["real_only"] and spec["text"] == "skip your next {n} Draw Phases"
    assert "skip_next_n_draw_phases" in randomizer.SELF_HARM
