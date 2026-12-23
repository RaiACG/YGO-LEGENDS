"""Review Dec 23 (Discord): randomized cards with an effect that can never be used.

real birb (Discord 2026-12-23): a randomized Yela Warrior said "Cannot be Normal Summoned, but can be Normal Set." and
"When this card is Normal Summoned: ...". A Set-only monster is never Normal Summoned, so that effect is dropped.
"""

import game_path

game_path.install()

import randomizer as R  # noqa: E402


def effect(kind, conds, acts):
    return {"kind": kind, "conds": conds, "costs": [], "acts": acts, "limits": [], "others": []}


def test_set_only_monster_has_no_normal_summon_trigger():
    effects = [
        effect("rule", [], [{"k": "mystic_swordsman_normal_set_only"}]),
        effect(
            "trigger",
            [{"k": "normal_summon_forced"}],
            [{"k": "self_atk_permanent", "n": 500}],
        ),
    ]
    bad = R.impossible_effect(effects, "m_main")
    assert bad is not None and bad[0] == 1
