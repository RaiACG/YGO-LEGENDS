"""What a booster bought in a run's shop holds. A pack for a starting Deck (campaign.open_pack) saves slots for basic
monsters and leaves the rest to chance, so a shop's pack seldom helped a Deck (user, 2026-12-25: "useless, never any good
cards"). A shop's pack swaps its poorest cards for better ones of the same set: one strong card, the others chosen for the
Deck. The rare slot and any Ultra Rare stay as they were drawn, so Ultra Rares are no more common than before.
"""

from collections import Counter

import card_rarity
import relic_affinity
import single_prices
import unlocks
from game_types import Rng, Run

SWAPS = 4
STRONG_TIER = 3
MOST_COPIES = 3
# How much more a card of each strength tier (single_prices.py) is wanted.
TIER_WORTH = {1: 0.1, 2: 1.0, 3: 3.0, 4: 9.0}


def _worths(run: Run, cards):
    """{card id: how much the run's Deck wants it}."""
    fits = relic_affinity.card_multipliers(cards, run, {})
    return {
        card["id"]: fits.get(card["id"], 1) * TIER_WORTH[single_prices.tier(card["id"])]
        for card in cards
    }


def improve(run: Run, pack, pulls, rng: Rng):
    """The card ids `pulls` of `pack` (its rare slot last) with the poorest swapped for better ones of the pack."""
    import campaign as g

    copies = Counter(run.get("pool") or [])
    listed = dict.fromkeys(pack["common"] + pack["rare"] + pulls)
    cards = [g.BY_ID[cid] for cid in listed if cid in g.BY_ID]
    worth = _worths(run, cards)
    drawn, premium = list(pulls[:-1]), pulls[-1]
    ordinary = [cid for cid in drawn if cid not in card_rarity.ULTRA_RARES]
    poorest = sorted(ordinary, key=worth.__getitem__)[:SWAPS]
    used = {g.print_identity(cid) for cid in pulls}
    offered = [
        card["id"]
        for card in cards
        if card["id"] not in card_rarity.ULTRA_RARES
        and unlocks.card_allowed(card)
        and copies[card["id"]] < MOST_COPIES
        and g.print_identity(card["id"]) not in used
    ]
    # The first swap is the strong card.
    for slot, poor in enumerate(poorest):
        better = [cid for cid in offered if worth[cid] > worth[poor]]
        strong = [cid for cid in better if single_prices.tier(cid) >= STRONG_TIER]
        choices = strong if strong and slot == 0 else better
        if not choices:
            continue
        chosen = card_rarity.choose(choices, rng, worth)
        drawn[drawn.index(poor)] = chosen
        identity = g.print_identity(chosen)
        offered = [cid for cid in offered if g.print_identity(cid) != identity]
    return drawn + [premium]
