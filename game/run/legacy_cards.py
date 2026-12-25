"""Legacy cards: every run won adds three cards that all later runs start with, one of the player's choice from that run and
two random ones, and points that raise their rarity (user, 2026-12-25).

The profile's "legacy" holds it all: "chosen" and "found" (the cards of either kind, one entry a copy), "picks" (choices
still to make), "offer" (the cards of the last run won), "points" and "rarities" ({card id: {"shown": rarity, "paid":
points}}). A rarity changes how a card looks (finish.gd), not how it plays."""

import random
from collections import Counter

import storage
from game_types import Rng, Run

FOUND_EACH_WIN = 2
WIN_POINTS = 4  # and one more for each Challenge Level
# What a card costs in all to reach each rarity: Rare, Super Rare, Ultra Rare and the Full Frame print.
PRICES = {"R": 1, "SR": 2, "UR": 4, "FF": 6}
COPIES = 3  # of a card in a deck


def of(profile):
    """The legacy of a profile, made on its first use."""
    legacy = profile.get("legacy")
    if not isinstance(legacy, dict):
        legacy = profile["legacy"] = {}
    for key, empty in {
        "chosen": [],
        "found": [],
        "picks": 0,
        "offer": [],
        "points": 0,
        "rarities": {},
    }.items():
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
    """A run was won: points, and a card to choose from it."""
    legacy = of(profile)
    legacy["points"] += WIN_POINTS + max(0, int(run.get("challenge_level") or 0))
    legacy["picks"] += 1
    legacy["offer"] = sorted({cid for cid in run["pool"] if _is_real(cid)})


def _find(owned, rng: Rng):
    """A random card the player does not have yet; once they have every card, one they have the fewest of."""
    import campaign as g

    cards = [cid for cid in g.BY_ID if _is_real(cid)]
    copies = Counter(owned)
    fewest = min(copies[cid] for cid in cards)
    return rng.choice([cid for cid in cards if copies[cid] == fewest])


def keep(cid, rng: Rng = random):
    """The player's choice after a win. Returns the new cards: it and the random ones."""
    profile = storage.profile()
    legacy = of(profile)
    if not legacy["picks"]:
        raise ValueError("Win a run to choose a legacy card.")
    if cid not in legacy["offer"]:
        raise ValueError("That card was not in the run.")
    if legacy["chosen"].count(cid) >= COPIES:
        raise ValueError(f"You already have {COPIES} of that card.")
    legacy["picks"] -= 1
    legacy["chosen"].append(cid)
    new = [cid]
    for _ in range(FOUND_EACH_WIN):
        found = _find(legacy["chosen"] + legacy["found"], rng)
        legacy["found"].append(found)
        new.append(found)
    if not legacy["picks"]:
        legacy["offer"] = []
    storage.write(storage.ROOT / "profile.json", profile)
    return new


def set_rarity(cid, rarity) -> None:
    """Shows a legacy card in a rarity; the player pays what it costs beyond the points already spent on the card."""
    profile = storage.profile()
    legacy = of(profile)
    if cid not in legacy["chosen"] + legacy["found"] or rarity not in PRICES:
        raise ValueError("Only your legacy cards can change their rarity.")
    paid = legacy["rarities"].get(str(cid), {}).get("paid", 0)
    price = max(0, PRICES[rarity] - paid)
    if price > legacy["points"]:
        raise ValueError("Not enough points. Win runs to earn more.")
    legacy["points"] -= price
    legacy["rarities"][str(cid)] = {"shown": rarity, "paid": paid + price}
    storage.write(storage.ROOT / "profile.json", profile)


def start(run: Run) -> None:
    """Adds the legacy cards to a new run: the chosen ones are in its deck, the found ones wait in the collection. A card
    this game does not know now (its duelists are not installed) stays out."""
    import campaign as g

    legacy = of(storage.profile())
    for cid in legacy["chosen"]:
        if cid not in g.BY_ID:
            continue
        run["pool"].append(cid)
        name = g.limit_identity(cid)
        copies = sum(
            g.limit_identity(run["pool"][at]) == name for at in run["selected"]
        )
        if copies < COPIES:
            run["selected"].append(len(run["pool"]) - 1)
    run["pool"] += [cid for cid in legacy["found"] if cid in g.BY_ID]
