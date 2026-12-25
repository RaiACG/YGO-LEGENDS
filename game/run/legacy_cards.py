"""Legacy cards: whoever wins a run keeps three of its cards, which start every later run in the deck, and earns points that
raise their rarity (user, 2026-12-25).

The profile's "legacy" holds it all: "cards" (the three kept), "offer" (the cards of the last run won, until the player has
chosen), "points" and "rarities" ({card id: {"shown": rarity, "paid": points}}). Every win offers a new choice of three, so
the number of cards never grows. A rarity changes how a card looks (finish.gd), not how it plays.
"""

import storage
from game_types import Run

SLOTS = 3
WIN_POINTS = 4  # and one more for each Challenge Level
# What a card costs in all to reach each rarity: Rare, Super Rare, Ultra Rare and the Full Frame print.
PRICES = {"R": 1, "SR": 2, "UR": 4, "FF": 6}
COPIES = 3  # of a card in a deck


def of(profile):
    """The legacy of a profile, made on its first use."""
    legacy = profile.get("legacy")
    if not isinstance(legacy, dict):
        legacy = profile["legacy"] = {}
    for key, empty in {"cards": [], "offer": [], "points": 0, "rarities": {}}.items():
        if not isinstance(legacy.get(key), type(empty)):
            legacy[key] = empty
    return legacy


def _is_real(cid):
    """A card that exists in every run: none made for one run, and not the All Spells pack's own prize."""
    import campaign as g
    import random_cards
    from choice_relics import ANCIENT_TREASURE

    return (
        cid in g.BY_ID and cid != ANCIENT_TREASURE and not random_cards.is_random(cid)
    )


def award(profile, run: Run) -> None:
    """A run was won: points, and the choice among its cards and those kept before."""
    legacy = of(profile)
    legacy["points"] += WIN_POINTS + max(0, int(run.get("challenge_level") or 0))
    legacy["offer"] = sorted(
        {c for c in run["pool"] if _is_real(c)} | {*legacy["cards"]}
    )


def keep(cards) -> None:
    """The player's choice after a win."""
    profile = storage.profile()
    legacy = of(profile)
    cards = [int(cid) for cid in cards]
    if not legacy["offer"]:
        raise ValueError("Win a run to choose your legacy cards.")
    if not 1 <= len(cards) <= SLOTS or len(set(cards)) != len(cards):
        raise ValueError(f"Choose 1 to {SLOTS} different cards.")
    if not set(cards) <= set(legacy["offer"]):
        raise ValueError("That card was not in the run.")
    legacy.update(cards=cards, offer=[])
    storage.write(storage.ROOT / "profile.json", profile)


def set_rarity(cid, rarity) -> None:
    """Shows a legacy card in a rarity; the player pays what it costs beyond the points already spent on the card."""
    profile = storage.profile()
    legacy = of(profile)
    if cid not in legacy["cards"] or rarity not in PRICES:
        raise ValueError("Only your legacy cards can change their rarity.")
    paid = legacy["rarities"].get(str(cid), {}).get("paid", 0)
    price = max(0, PRICES[rarity] - paid)
    if price > legacy["points"]:
        raise ValueError("Not enough points. Win runs to earn more.")
    legacy["points"] -= price
    legacy["rarities"][str(cid)] = {"shown": rarity, "paid": paid + price}
    storage.write(storage.ROOT / "profile.json", profile)


def start(run: Run) -> None:
    """Puts the legacy cards into a new run and its deck. A card this game does not know now (its duelists are not
    installed) stays out."""
    import campaign as g

    for cid in of(storage.profile())["cards"]:
        if cid not in g.BY_ID:
            continue
        run["pool"].append(cid)
        name = g.limit_identity(cid)
        copies = sum(
            g.limit_identity(run["pool"][at]) == name for at in run["selected"]
        )
        if copies < COPIES:
            run["selected"].append(len(run["pool"]) - 1)
