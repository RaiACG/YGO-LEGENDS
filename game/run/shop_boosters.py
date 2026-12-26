"""What a booster bought in a run's shop holds. A pack for a starting Deck (campaign.open_pack) saves slots for basic
monsters and leaves the rest to chance, so a shop's pack seldom helped a Deck (user, 2026-12-25: "useless, never any good
cards"). A shop's pack swaps its poorest cards for better ones of the same set. How good a card is goes by the decks that
play it (deck_staples.py) and by the run's Deck; price tiers alone filled packs with cards nobody plays (user, 2026-12-26:
"packs still seem mediocre"). The first swaps are staples. Ultra Rares stay as drawn, so they are no more common.
"""

from collections import Counter

import card_rarity
import deck_staples
import relic_affinity
import single_prices
import unlocks
from game_types import Rng, Run

SWAPS = 6
# The swaps that bring a card many decks play, if the set still has one.
STAPLES = 3
STAPLE_DECKS = 10
MOST_COPIES = 3
# More decks than this make a card no better, so that a pack is not the same few cards each time.
MOST_DECKS = 20
# How much more a card of each strength tier (single_prices.py) is wanted.
TIER_WORTH = {1: 0.3, 2: 0.7, 3: 1.0, 4: 2.0}


def is_staple(cid: int) -> bool:
    return deck_staples.decks_playing(cid) >= STAPLE_DECKS


def _worths(run: Run, cards):
    """{card id: how much the run's Deck wants it}. A card no deck plays is worth something only where it fits this one."""
    fits = relic_affinity.card_multipliers(cards, run, {})
    worths = {}
    for card in cards:
        cid = card["id"]
        played = min(deck_staples.decks_playing(cid), MOST_DECKS)
        worths[cid] = (
            fits.get(cid, 1) * TIER_WORTH[single_prices.tier(cid)] * (1 + played)
        )
    return worths


def _choices(offered, worth, poor: int, slot: int):
    """The cards of `offered` that may take the place of `poor` in swap number `slot`."""
    better = [cid for cid in offered if worth[cid] > worth[poor]]
    staples = [cid for cid in better if is_staple(cid)]
    return staples if staples and slot < STAPLES else better


def improve(run: Run, pack, pulls, rng: Rng):
    """The card ids `pulls` of `pack` with the poorest swapped for better ones of the pack."""
    import campaign as g

    copies = Counter(run.get("pool") or [])
    listed = dict.fromkeys(pack["common"] + pack["rare"] + pulls)
    cards = [g.BY_ID[cid] for cid in listed if cid in g.BY_ID]
    worth = _worths(run, cards)
    drawn = list(pulls)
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
    for slot, poor in enumerate(poorest):
        choices = _choices(offered, worth, poor, slot)
        if not choices:
            continue
        chosen = card_rarity.choose(choices, rng, worth)
        drawn[drawn.index(poor)] = chosen
        identity = g.print_identity(chosen)
        offered = [cid for cid in offered if g.print_identity(cid) != identity]
    return drawn
