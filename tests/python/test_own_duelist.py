"""The player's own duelist (game/run/own_duelist.py): first cards, a relic and a look of the
player's choice, in several builds, and what it earns."""

import campaign as g
import campaign_expansion  # noqa: F401  (adds new_run and the run rules to campaign)
import content
import duelists_resolve
import own_duelist
import own_goals
import passives
import pytest
import relics_dec25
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
    assert run["artifacts"] == ["mage", duelists_resolve.KEY]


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
    assert (
        own_duelist.build(storage.profile())["look"] == content.CHARACTERS[1]["sprite"]
    )
    own_duelist.change({"look": "user://looks/1.jpg"})
    assert own_duelist.build(storage.profile())["look"] == "user://looks/1.jpg"
    with pytest.raises(ValueError):
        own_duelist.change({"look": "user://roguelike.json"})


def test_builds_are_kept_apart(own):
    own_duelist.change({"cards": CARDS, "name": "  Mage\nSquad  "})
    own_duelist.change({"add": True})
    assert own_duelist.build(storage.profile()) == {}
    own_duelist.change({"play": 0})
    assert own_duelist.build(storage.profile())["name"] == "Mage Squad"
    own_duelist.change({"delete": True})
    own_duelist.change({"delete": True})
    assert own_duelist.of(storage.profile())["builds"] == [{}]
    with pytest.raises(ValueError):
        own_duelist.change({"play": 3})


def test_a_run_keeps_its_name_when_the_build_changes(own):
    own_duelist.change({"cards": CARDS, "name": "Mage"})
    run = g.new_run(own)
    own_duelist.change({"name": "Other"})
    assert run["own_build"]["name"] == "Mage"


def test_goals_give_slots_relics_and_titles(own):
    profile = storage.profile()
    mine = own_duelist.of(profile)
    assert own_duelist.slots(mine) == own_duelist.CARDS
    run = dict(
        challenge_level=10,
        own_goals=dict(traps=False),
        pool=CARDS,
        selected=[0, 1, 2],
        guaranteed=CARDS,
    )
    own_duelist.run_won(profile, run)
    assert own_duelist.slots(mine) == own_duelist.CARDS + 2
    assert "stopped_hourglass" in own_duelist.relics(profile)
    assert own_duelist.titles(mine) == ["The Faithful", "The Legend"]
    assert own_duelist.worn_title(mine) == "The Legend"


def test_every_reward_exists():
    for goal in own_goals.GOALS:
        if goal.kind == own_goals.RELIC:
            assert goal.reward in content.ARTIFACTS


def test_the_resolve_grows_with_wins(own):
    own_duelist.change({"cards": CARDS})
    scripts = []
    for wins in (0, *duelists_resolve.WINS):
        profile = storage.profile()
        own_duelist.of(profile)["wins"] = wins
        storage.write(storage.ROOT / "profile.json", profile)
        scripts.append(duelists_resolve.script(g.new_run(own)))
    assert "math.min(n,2)" in scripts[0]
    assert "math.min(n,2)" not in scripts[1]
    assert "relic-use" in scripts[3] and "relic-use" not in scripts[2]


def test_the_resolve_is_never_offered():
    assert duelists_resolve.KEY in content.RETIRED_ARTIFACTS


def test_the_dogmatika_creed_is_for_dogmatika_decks_only(own):
    creed = "dogmatika_creed"
    own_duelist.change({"cards": CARDS})
    assert creed in own_duelist.relics(storage.profile())
    assert relics_dec25.eligible(g.new_run(own), creed) is False


def test_the_theme_holds_the_archetype_and_what_names_the_cards():
    names = {
        g.BY_ID[cid]["name"]
        for cid in own_duelist.theme([g.BY_NAME["Harpie Lady"]["id"]])
    }
    assert {"Harpie Lady Sisters", "Elegant Egotist"} <= names
    assert "Kuriboh" not in names
