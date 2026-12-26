"""The journey through every era of the card game (the Godot screen's runs, android/web/src/duel-link/all-eras.js), and
the shop's pick of cards from any era.

Each duel of the journey's timeline (run_timeline.py) names its era in "code"; the later eras' packs carry the same name
in "era". The game's own packs, from the first years, have none."""

import challenge_levels
import payment
import run_timeline
from game_types import Rng, Run

ERAS = ("dm", "gx", "synchro", "xyz", "pendulum", "link", "modern")
# Shops of the later eras: the share that may stock any one pack of the first years, so that old Decks still find theirs
# among the packs of the era and the one before it.
FIRST_YEARS_SHARE = 0.25
# The era a run begins with (GX), whose shops stock every pack of the first years: only their duelists left the way.
FIRST_ON_THE_WAY = 1

# What each era on the way adds to the Life Points of its boss, whose Decks grow stronger too.
BOSS_LIFE_STEP = 500

PICK_PRICE = 100  # user, 2026-12-24: "a store option for 100 coins" to "pick 2-3 cards from any era"
PICK_PRICE_STEP = 50  # each pick of a run makes the next one dearer (user, 2026-12-26), so that relics are given up for it
PICK_CARDS = 3


def current(run: Run):
    """The era of the run's next duel, or None: another journey, or a loop past the last era."""
    if run.get("loop"):
        return None
    era = run_timeline.stop(run).get("code")
    return era if era in ERAS else None


def pack_offered(run: Run, pack, rng: Rng) -> bool:
    """Whether the shop and the opponents of this point of the run may offer `pack`."""
    era = current(run)
    own = pack.get("era")
    if era is None:
        return True
    at = ERAS.index(era)
    if own is None:
        return at <= FIRST_ON_THE_WAY or rng.random() < FIRST_YEARS_SHARE
    return ERAS.index(own) in (at - 1, at)


def boss_life(run: Run) -> int:
    """The Life Points the boss ahead has on top of a boss of the first years."""
    era = current(run)
    if era is None or not run_timeline.is_boss(run):
        return 0
    return ERAS.index(era) * BOSS_LIFE_STEP


def _visit(run: Run):
    return [run.get("loop", 0), run["round"]]


def can_pick(run: Run) -> bool:
    """Whether this shop still sells its pick of cards (once each visit)."""
    return run.get("stage") == "shop" and run.get("card_order") != _visit(run)


def pick_price(run: Run) -> int:
    """What the next pick costs; android/web/src/duel-link/campaign-screens.js (orderPrice) shows the same."""
    return challenge_levels.shop_price(
        run, PICK_PRICE + PICK_PRICE_STEP * run.get("card_orders", 0)
    )


def pick_cards(run: Run, cards):
    """Buys up to three cards of the player's choice, one copy each, from every card the run knows."""
    import campaign as g
    import random_cards
    from choice_relics import ANCIENT_TREASURE

    cards = [int(cid) for cid in cards]
    if not can_pick(run):
        raise ValueError("You can order cards once in each shop.")
    if not 1 <= len(cards) <= PICK_CARDS or len(set(cards)) != len(cards):
        raise ValueError(f"Choose 1 to {PICK_CARDS} different cards.")
    for cid in cards:
        if cid not in g.BY_ID or cid == ANCIENT_TREASURE or random_cards.is_random(cid):
            raise ValueError("That card cannot be chosen.")
    payment.pay(run, pick_price(run), "these cards")
    run["card_order"] = _visit(run)
    run["card_orders"] = run.get("card_orders", 0) + 1
    run["pool"] += cards
    run["purchased"] = run.get("purchased", 0) + len(cards)
    return cards
