"""The rival (user, 2026-12-26: "cool concept"): the boss who ended the last run waits at the same point of the next one, with a
stronger Deck and more Life Points. Beating them pays a bonus. They stay the player's rival until then, or until another
boss ends a run.

The profile's "rival" is {"duelist": who (identity below), "round"}; a run's "rival" is {"opponent": the number, "round"}.
"""

import run_timeline
from game_types import Run

BONUS_COINS = 100
LIFE = 1000
REWARD_LINE = "Rival beaten"


def identity(index: int) -> str:
    """Names a duelist for a profile: the numbers of downloaded ones move when mods change."""
    import content

    return str(content.CHARACTERS[index].get("mod_key") or index)


def number(who: str):
    """The duelist's number now, or None when this game does not know them."""
    import content

    return next((i for i in range(len(content.CHARACTERS)) if identity(i) == who), None)


def counts(run: Run) -> bool:
    """Whether bosses of this run can become rivals, and give trophies: not in Tag, side duels or later loops."""
    return not (
        run.get("loop")
        or run.get("encore_active")
        or run.get("secret_challenge")
        or run.get("history_mode") == "tag"
    )


def lost(profile, run: Run) -> None:
    """The run is over: the boss who ended it is the rival now."""
    if counts(run) and run_timeline.is_boss(run):
        profile["rival"] = dict(duelist=identity(run["opponent"]), round=run["round"])


def start(run: Run, profile) -> None:
    """A new run on whose way the rival waits, if they fit in there."""
    run.pop("rival", None)
    rival = profile.get("rival")
    if not isinstance(rival, dict) or not counts(run):
        return
    opponent = number(str(rival.get("duelist")))
    rd = rival.get("round")
    if (
        opponent is None
        or opponent == run["character"]
        or type(rd) is not int
        or rd >= run_timeline.length(run)
        or not run_timeline.is_boss(run, rd)
    ):
        return
    run["rival"] = dict(opponent=opponent, round=rd)


def awaits(run: Run, rd=None) -> bool:
    """Whether the duel at round `rd` (the next one) is the one against the rival."""
    rival = (run or {}).get("rival")
    if not rival or not counts(run):
        return False
    return rival["round"] == (run["round"] if rd is None else rd)


def opponent(run: Run, rd):
    """The rival's number if they are the boss of round `rd`, else None."""
    if not awaits(run, rd):
        return None
    found = run["rival"]["opponent"]
    return None if found in run.get("defeated_opponents", []) else found


def life(run: Run) -> int:
    """The Life Points the rival has on top of any other boss."""
    return LIFE if awaits(run) else 0


def avoided(run: Run) -> None:
    """The player had another boss drawn: no rival in this run any more."""
    run.pop("rival", None)


def beaten(profile, run: Run) -> None:
    """Pays the bonus of a won duel against the rival."""
    run["last_rewards"][REWARD_LINE] = BONUS_COINS
    run["last_gold"] += BONUS_COINS
    run["gold"] += BONUS_COINS
    run.pop("rival", None)
    profile.pop("rival", None)
