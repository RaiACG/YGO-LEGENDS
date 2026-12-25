"""Legacy cards (game/run/legacy_cards.py): every win adds a chosen and two random cards to all later runs, and points."""

import campaign as g
import campaign_expansion  # noqa: F401  (adds new_run and the run rules to campaign)
import legacy_cards
import pytest
import storage


def win():
    run = g.new_run(0)
    run["stage"] = "complete"
    g.update_profile(run, True)


def legacy():
    return legacy_cards.of(storage.profile())


@pytest.fixture
def new_cards(save_dir):
    """The three cards of a first win."""
    win()
    return legacy_cards.keep(legacy()["offer"][0])


def test_a_win_adds_one_chosen_and_two_new_cards(new_cards):
    assert legacy()["chosen"] == new_cards[:1]
    assert legacy()["found"] == new_cards[1:]
    assert len(set(new_cards)) == 3
    with pytest.raises(ValueError):
        legacy_cards.keep(new_cards[0])


def test_wins_add_up_until_the_player_chooses(save_dir):
    win()
    win()
    card = legacy()["offer"][0]
    legacy_cards.keep(card)
    legacy_cards.keep(card)
    assert legacy()["chosen"] == [card, card]
    assert len(set(legacy()["found"])) == 4


def test_every_later_run_has_them(new_cards):
    for character in (0, 1):
        run = g.new_run(character)
        assert new_cards[0] in [run["pool"][at] for at in run["selected"]]
        assert set(new_cards) <= set(run["pool"])


def test_duplicates_come_once_every_card_is_there(new_cards, monkeypatch):
    few = dict(list(g.BY_ID.items())[:3])
    monkeypatch.setattr(g, "BY_ID", few)
    first, second, third = few
    assert legacy_cards._find([first, second], legacy_cards.random) == third
    assert (
        legacy_cards._find([first, first, second, second, third], legacy_cards.random)
        == third
    )


def test_a_rarity_costs_only_what_was_not_paid_yet(new_cards):
    for rarity in ("SR", "UR", "R"):
        legacy_cards.set_rarity(new_cards[1], rarity)
    left = legacy_cards.WIN_POINTS - legacy_cards.PRICES["UR"]
    assert legacy()["points"] == left
    assert legacy()["rarities"][str(new_cards[1])]["shown"] == "R"
    with pytest.raises(ValueError):
        legacy_cards.set_rarity(new_cards[2], "FF")


def test_only_cards_of_the_run_can_be_chosen(save_dir):
    win()
    missing = next(cid for cid in g.BY_ID if cid not in legacy()["offer"])
    with pytest.raises(ValueError):
        legacy_cards.keep(missing)
