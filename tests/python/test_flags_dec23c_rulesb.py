"""Review Dec 23c (rulesb), item 33 (Discord andro): a dealt "Dark Renewal" read "When you take Battle Damage: Special
Summon 1 monster from your Deck ... You cannot Special Summon the turn you activate this card." The no_ss oath is paid
as the cost, so the card forbade its own Special Summon. problem() refused no_ss only beside actions with the ss flag.
"""

import re
from pathlib import Path

import randomizer

ROOT = Path(__file__).resolve().parents[2]
LUA = (ROOT / "assets" / "data" / "randomizer" / "randomizer.lua").read_text(
    encoding="utf-8"
)


def test_lua_special_summon_list_matches_the_lua():
    ss = set(
        re.findall(
            r"(?m)^(?:R\.Act\.|\t)(\w+)=\{cat=[^,\n]*CATEGORY_SPECIAL_SUMMON", LUA
        )
    )
    want = {
        k
        for k in ss & set(randomizer.ACTS)
        if not randomizer.ACTS[k].get("ss") and k != "opp_may_ss_from_gy"
    }
    assert want == set(randomizer.LUA_SPECIAL_SUMMON)


def test_no_ss_is_refused_beside_a_special_summon_without_the_ss_flag():
    # andro's card as dealt, and the same card without the limit (which is fine)
    card = {
        "conds": [{"k": "battle_damage_to_you"}],
        "costs": [],
        "acts": [{"k": "damage_condenser_summon"}],
        "limits": [],
        "others": [],
    }
    assert not randomizer.problem(card, "t_normal")
    bad = randomizer.problem({**card, "limits": [{"k": "no_ss"}]}, "t_normal")
    assert bad and bad[0] == "limits" and "own Special Summon" in bad[2], bad


def test_no_ss_still_allowed_beside_other_actions():
    parts = {
        "conds": [],
        "costs": [],
        "acts": [{"k": "draw", "n": 1}],
        "limits": [{"k": "no_ss"}],
        "others": [],
    }
    bad = randomizer.problem(parts, "s_normal")
    assert not bad or bad[0] != "limits", bad
