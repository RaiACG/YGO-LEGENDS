"""Legacy cards (game/run/legacy_cards.py): three cards of a won run start every later run, and points raise their rarity."""

import campaign as g
import campaign_expansion  # noqa: F401  (adds new_run and the run rules to campaign)
import legacy_cards
import pytest
import storage


@pytest.fixture
def kept(save_dir):
    """The three cards kept after a won run."""
    run = g.new_run(0)
    run["stage"] = "complete"
    g.update_profile(run, True)
    cards = legacy_cards.of(storage.profile())["offer"][:3]
    legacy_cards.keep(cards)
    return cards


def test_a_win_offers_its_cards_once(kept):
    legacy = legacy_cards.of(storage.profile())
    assert legacy["cards"] == kept
    assert legacy["points"] == legacy_cards.WIN_POINTS
    with pytest.raises(ValueError):
        legacy_cards.keep(kept)


def test_every_later_run_starts_with_them_in_the_deck(kept):
    for character in (0, 1):
        run = g.new_run(character)
        deck = [run["pool"][at] for at in run["selected"]]
        assert set(kept) <= set(deck)


def test_a_rarity_costs_only_what_was_not_paid_yet(kept):
    legacy_cards.set_rarity(kept[0], "SR")
    legacy_cards.set_rarity(kept[0], "UR")
    legacy_cards.set_rarity(kept[0], "R")
    legacy = legacy_cards.of(storage.profile())
    assert legacy["points"] == legacy_cards.WIN_POINTS - legacy_cards.PRICES["UR"]
    assert legacy["rarities"][str(kept[0])]["shown"] == "R"
    with pytest.raises(ValueError):
        legacy_cards.set_rarity(kept[1], "FF")


def test_only_cards_of_the_run_can_be_kept(save_dir):
    run = g.new_run(0)
    run["stage"] = "complete"
    g.update_profile(run, True)
    missing = next(cid for cid in g.BY_ID if cid not in run["pool"])
    with pytest.raises(ValueError):
        legacy_cards.keep([missing])
