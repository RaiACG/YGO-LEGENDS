"""What the high Challenge Levels change, the rival, the trophies and the warning about a boss (game/run/)."""

import boss_opening
import boss_warning
import campaign as g
import campaign_expansion  # noqa: F401  (adds the run rules to campaign)
import challenge_levels
import content
import feedback_update
import rival
import run_timeline
import storage
import trophies

BOSS_ROUND = 2
KAIBA = next(
    i for i, character in enumerate(content.CHARACTERS) if "Kaiba" in character["name"]
)
BLUE_EYES = g.BY_NAME["Blue-Eyes White Dragon"]["id"]


def boss_run(**more):
    return dict(g.new_run(0), round=BOSS_ROUND, opponent=KAIBA, **more)


def test_one_duelists_win_opens_the_next_level_for_all():
    assert challenge_levels.unlocked({}) == 0
    assert challenge_levels.unlocked({"character_levels": {"3": 4}}) == 5
    top = challenge_levels.top()
    assert challenge_levels.unlocked({"character_levels": {"3": top}}) == top


def test_a_boss_opens_with_the_best_monster():
    run = boss_run(challenge_level=challenge_levels.BOSS_OPENING_LEVEL)
    deck = [g.BY_NAME[name]["id"] for name in ("Kuriboh", "Umi", "Raigeki")]
    boss_opening.prepare(run, [*deck, BLUE_EYES])
    assert run["boss_opening"] == dict(ace=BLUE_EYES, field=deck[1])
    assert str(BLUE_EYES) in boss_opening.script(run)


def test_no_such_opening_below_the_level_or_for_others():
    for more in (dict(challenge_level=6), dict(challenge_level=7, round=1)):
        run = {**boss_run(), **more}
        boss_opening.prepare(run, [BLUE_EYES])
        assert not boss_opening.script(run)


def test_opponents_bring_two_different_relics():
    level = feedback_update.SECOND_RELIC_LEVEL
    for opponent in content.eligible_opponents(0, 0):
        run = dict(g.new_run(0), opponent=opponent, challenge_level=level)
        assert len(set(feedback_update.opponent_relics(run))) == 2


def test_dearer_shops():
    dearer = dict(challenge_level=challenge_levels.DEARER_SHOP_LEVEL)
    assert challenge_levels.shop_price(dearer, 150) == 187
    assert challenge_levels.shop_price({}, 150) == 150


def test_boss_strength_decks_at_the_top_level():
    run = dict(challenge_level=challenge_levels.BOSS_DECKS_LEVEL, round=0)
    assert run_timeline.tier_round(run) == run_timeline.TIER_ROUNDS[1][1]


def test_the_boss_who_won_comes_back_until_beaten():
    profile = {}
    rival.lost(profile, dict(boss_run(), round=BOSS_ROUND - 1))
    assert "rival" not in profile
    rival.lost(profile, boss_run())
    run = g.new_run(0)
    rival.start(run, profile)
    assert rival.opponent(run, BOSS_ROUND) == KAIBA
    run.update(round=BOSS_ROUND, last_rewards={}, last_gold=0)
    assert rival.life(run) == rival.LIFE
    coins = run["gold"]
    rival.beaten(profile, run)
    assert run["gold"] == coins + rival.BONUS_COINS
    assert not profile and not rival.awaits(run)


def test_a_duelist_is_not_their_own_rival():
    profile = dict(rival=dict(duelist=str(0), round=BOSS_ROUND))
    run = g.new_run(0)
    rival.start(run, profile)
    assert "rival" not in run


def test_trophies_count_each_boss_once():
    profile = dict(trophies=[])
    run = boss_run()
    trophies.beat(profile, run)
    assert run["new_trophy"]
    trophies.beat(profile, run)
    assert not run["new_trophy"] and len(profile["trophies"]) == 1


def test_trophies_of_earlier_runs():
    won = dict(duel=3, loop=1, won=True, opponent=KAIBA)
    lost = dict(won, won=False, opponent=0)
    profile = dict(run_history=[dict(timeline=[won, lost, dict(won, duel=2)])])
    assert trophies.of(profile) == [str(KAIBA)]


def test_every_trophy_relic_exists_and_is_new():
    starting = {character.get("starting_relic") for character in content.CHARACTERS}
    assert set(trophies.RELICS) <= set(content.ARTIFACTS)
    assert starting.isdisjoint(trophies.RELICS)


def test_the_warning_names_the_boss():
    run = dict(boss_run(), stage="shop", routes=[KAIBA])
    assert boss_warning.warning(run).startswith("Seto Kaiba")
    assert not boss_warning.warning(dict(run, round=BOSS_ROUND - 1))


def test_what_a_deck_is_known_for():
    burn = [g.BY_NAME[name]["id"] for name in ("Ookazi", "Hinotama")] * 3
    assert "burns" in boss_warning.describe(burn)
    assert "huge" in boss_warning.describe([BLUE_EYES])


def test_the_page_state_has_them():
    import mobile_backend

    storage.profile()
    assert mobile_backend.state()["trophies"]["count"] == 0
