"""Goals for the player's own duelist (own_duelist.py): each one reached gives a place for one more first card, a relic to
start with, or a title (user, 2026-12-26).

The profile's own_duelist["goals"] is {goal id: how far the player is}. What counts within one run is in run["own_goals"].
"""

from typing import NamedTuple

import rival
import run_timeline
from game_types import Run

SWIFT_TURNS = 5
TYPE_TRAP = 0x4
SLOT, RELIC, TITLE = "slot", "relic", "title"


class Goal(NamedTuple):
    id: str
    text: str
    target: int
    kind: str  # of the reward: SLOT, RELIC or TITLE
    reward: str = ""  # the relic's key or the title


GOALS = (
    Goal("proven", "Win a run at Level 2 or higher", 1, SLOT),
    Goal("mighty", "Win a run at Level 5 or higher", 1, SLOT),
    Goal(
        "no_traps",
        "Win a run without a Trap in your Deck",
        1,
        RELIC,
        "stopped_hourglass",
    ),
    Goal(
        "untouched",
        "Beat 3 bosses in a row in one run without losing LP",
        3,
        RELIC,
        "border_toll",
    ),
    Goal("further", "Begin a second loop", 1, RELIC, "collectors_pride"),
    Goal(
        "faithful",
        "Win a run with all your first cards in your Deck",
        1,
        TITLE,
        "The Faithful",
    ),
    Goal("swift", f"Win 10 duels by turn {SWIFT_TURNS}", 10, TITLE, "The Swift"),
    Goal("avenger", "Beat your rival", 1, TITLE, "The Avenger"),
    Goal("summit", "Win a run at Level 10", 1, TITLE, "The Legend"),
)
LEVEL_GOALS = {"proven": 2, "mighty": 5, "summit": 10}


def progress(own, goal: Goal) -> int:
    return min(goal.target, int((own.get("goals") or {}).get(goal.id, 0)))


def reached(own, kind: str):
    """The goals reached whose reward is of this kind."""
    return [
        goal
        for goal in GOALS
        if goal.kind == kind and progress(own, goal) >= goal.target
    ]


def _advance(own, goal_id: str, value=None) -> None:
    """One step further, or up to `value`; what was reached stays."""
    goals = own.setdefault("goals", {})
    before = int(goals.get(goal_id, 0))
    goals[goal_id] = max(before, before + 1 if value is None else value)


def duel_ended(own, run: Run, result, won: bool, beat_rival: bool) -> None:
    """After every duel of the player's duelist, before the run moves on."""
    import campaign as g

    counts = run.setdefault("own_goals", dict(traps=False, untouched=0))
    counts["traps"] = counts["traps"] or any(
        g.BY_ID[cid]["data"]["type"] & TYPE_TRAP
        for cid in g.deck(run)
        if cid in g.BY_ID
    )
    if not won:
        return
    events = result.get("events", [])
    turns = next(
        (e.get("turns", 0) for e in events if e.get("kind") == "duel_metrics"), 0
    )
    if 0 < turns <= SWIFT_TURNS:
        _advance(own, "swift")
    if beat_rival:
        _advance(own, "avenger")
    if run_timeline.is_boss(run) and rival.counts(run):
        hurt = any(e.get("kind") == "damage_taken" for e in events) or (
            result["lp"] < run["duel"]["lp"]
        )
        counts["untouched"] = 0 if hurt else counts["untouched"] + 1
        _advance(own, "untouched", counts["untouched"])


def run_won(own, run: Run) -> None:
    level = int(run.get("challenge_level") or 0)
    for goal_id, needed in LEVEL_GOALS.items():
        if level >= needed:
            _advance(own, goal_id)
    if not run.get("own_goals", {}).get("traps", True):
        _advance(own, "no_traps")
    deck = [run["pool"][at] for at in run["selected"]]
    if set(run.get("guaranteed") or [None]) <= set(deck):
        _advance(own, "faithful")


def loop_begun(own) -> None:
    _advance(own, "further")


def view(own):
    """The goals as the page shows them."""
    return [dict(goal._asdict(), value=progress(own, goal)) for goal in GOALS]
