"""The player's own duelist (game/run/own_duelist.py): six cards, a relic and a look of the player's choice."""

import campaign as g
import campaign_expansion  # noqa: F401  (adds new_run and the run rules to campaign)
import content
import own_duelist
import pytest
import storage

CARDS = [g.BY_NAME[name]["id"] for name in ("Dark Magician", "Raigeki", "Kuriboh")]


@pytest.fixture
def own(save_dir, monkeypatch):
    """The number of the player's duelist, which the later eras add; here Yami Yugi stands in with a first-years pack."""
    monkeypatch.setitem(content.CHARACTERS[0], "mod_key", own_duelist.KEY)
    for pack in content.PACKS[:3]:
        monkeypatch.setitem(pack, "era", "gx")
    return 0


def test_a_run_starts_with_the_chosen_cards_and_relic(own):
    own_duelist.change({"cards": CARDS})
    own_duelist.change({"relic": "mage"})
    run = g.new_run(own)
    assert run["guaranteed"] == CARDS
    assert [run["pool"][at] for at in run["selected"]][: len(CARDS)] == CARDS
    assert run["artifacts"] == ["mage"]


def test_cards_come_first(own):
    with pytest.raises(ValueError, match="first cards"):
        g.new_run(own)


def test_six_different_cards_at_most(own):
    many = [card["id"] for card in g.CARDS[: own_duelist.CARDS + 1]]
    for cards in (many, [CARDS[0]] * 2, [1]):
        with pytest.raises(ValueError):
            own_duelist.change({"cards": cards})


def test_only_relics_that_duelists_start_with(own):
    cursed = next(key for key in content.ARTIFACTS if key.startswith("cursed_"))
    with pytest.raises(ValueError):
        own_duelist.change({"relic": cursed})


def test_a_look_is_a_duelists_or_the_players_own(own):
    own_duelist.change({"look": 1})
    assert storage.profile()["own_duelist"]["look"] == content.CHARACTERS[1]["sprite"]
    own_duelist.change({"look": "user://looks/1.jpg"})
    assert storage.profile()["own_duelist"]["look"] == "user://looks/1.jpg"
    with pytest.raises(ValueError):
        own_duelist.change({"look": "user://roguelike.json"})
