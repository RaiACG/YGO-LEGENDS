"""Flags of Dec 23 (r1): randomized card texts that did not say what their script does."""

import randomizer


def _toggle_all(filter_text="all face-up monsters on the field"):
    return {
        "k": "move_all",
        "side": "both",
        "zone": "mzone",
        "kind": "monster",
        "faceup": True,
        "to": "toggle",
        "filter": filter_text,
    }


def test_toggle_move_says_it_changes_battle_positions():
    # flag 63f8fbce: Divine Wrath read "destroy all face-up monsters on the field" and changed their battle positions
    card = {"slot": "t_normal", "name": "Divine Wrath"}
    text = randomizer._act_text(_toggle_all(), card)
    assert text.startswith("change the battle positions of all")
    assert "destroy" not in text
    target = {**_toggle_all("1 face-up monster on the field"), "k": "move_target", "n": 1}
    assert randomizer._act_text(target, card) == "change its battle position"


def test_one_level_summon_says_the_level():
    # flag a41eaac3: Rope of Life's script took only Level 4 monsters (level_eq) and its text named no Level
    p = {"k": "ss_filtered", "kind": "monster", "level_eq": 4, "zone": "deck", "position": "attack"}
    card = {
        "slot": "t_cont",
        "name": "Rope of Life",
        "desc": "Once per turn, during either player's turn: You can Special Summon 1 monster from your Deck in face-up "
        "Attack Position.",
        "effects": [{"conds": [{"k": "quick"}], "costs": [], "acts": [p]}],
    }
    assert "1 Level 4 monster from your Deck" in randomizer._act_text(p, card)
    randomizer.say_level_eq([card])
    assert "Special Summon 1 Level 4 monster from your Deck in face-up Attack Position." in card["desc"]


def test_old_toggle_cards_get_the_right_text():
    card = {
        "slot": "t_normal",
        "name": "Divine Wrath",
        "desc": "Pay half your LP; destroy all face-up monsters on the field.",
        "effects": [{"conds": [], "costs": [{"k": "lp_half"}], "acts": [_toggle_all()]}],
    }
    randomizer.say_toggle([card])
    assert card["desc"] == "Pay half your LP; change the battle positions of all face-up monsters on the field."
    randomizer.say_toggle([card])  # a second load changes nothing
    assert card["desc"] == "Pay half your LP; change the battle positions of all face-up monsters on the field."
