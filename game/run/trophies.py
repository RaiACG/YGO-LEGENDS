"""The trophy wall (user, 2026-12-26): the first win against each boss puts their trophy up, and every few trophies give the
player's own duelist (own_duelist.py) one more relic to start with.

The profile's "trophies" is a list of bosses (rival.identity), the first one beaten first.
"""

import rival
import run_timeline
from game_types import Run

STEP = 5
# One for every STEP trophies, in this order: relics no duelist starts with.
RELICS = (
    "guardian_angel",
    "heart_of_the_cards",
    "rod_of_command",
    "stolen_soul",
    "fallen_star",
)


def of(profile):
    """The trophies of a profile. The first time, the bosses of the runs played before there were trophies count too."""
    if not isinstance(profile.get("trophies"), list):
        profile["trophies"] = _from_history(profile.get("run_history") or [])
    return profile["trophies"]


def _from_history(rows):
    import content

    known = range(len(content.CHARACTERS))
    found = {
        rival.identity(duel["opponent"]): None
        for row in rows
        if row.get("mode") != "tag" and not row.get("secret_challenge")
        for duel in row.get("timeline") or []
        if duel.get("won")
        and duel.get("loop", 1) == 1
        and duel.get("duel", 0) % run_timeline.BOSS_EVERY == 0
        and duel.get("opponent") in known
    }
    return list(found)


def beat(profile, run: Run) -> None:
    """A boss was beaten (run["opponent"]); run["new_trophy"] tells the reward page when it was the first time."""
    who = rival.identity(run["opponent"])
    won = of(profile)
    run["new_trophy"] = who not in won
    if run["new_trophy"]:
        won.append(who)


def relics(profile):
    """The relics the trophies gave so far."""
    return RELICS[: len(of(profile)) // STEP]


def bosses():
    """Everyone who can be a boss on the way of a run, in the order of the route."""
    import content

    default = run_timeline.data()["default"]
    if not default:
        return []
    import mod_hooks

    stops = run_timeline.data()["timelines"][default]["stops"]
    found = {
        mod_hooks._ref_id(who): None
        for stop in stops
        if stop.get("boss")
        for who in stop.get("opponents") or []
    }
    return [i for i in found if i is not None and i < len(content.CHARACTERS)]


def view(profile):
    """What the records page shows: which bosses there are, who was beaten, and the relics with the trophies they take."""
    won = of(profile)
    every = bosses()
    others = [i for i in map(rival.number, won) if i is not None and i not in every]
    return dict(
        bosses=[dict(id=i, beaten=rival.identity(i) in won) for i in [*every, *others]],
        relics=[
            dict(id=key, needs=STEP * at) for at, key in enumerate(RELICS, start=1)
        ],
        count=len(won),
    )
