"""What a booster bought in a run's shop holds. A pack for a starting Deck (campaign.open_pack) saves slots for basic
monsters and leaves the rest to chance, so a shop's pack seldom helped a Deck (user, 2026-12-25: "useless, never any good
cards"). A shop's pack swaps its poorest cards for better ones of the same set. How good a card is goes by the decks that
play it (deck_staples.py) and by the run's Deck; price tiers alone filled packs with cards nobody plays (user, 2026-12-26:
"packs still seem mediocre"). The first swaps are staples. Ultra Rares stay as drawn, so they are no more common.

The packs of a starting Deck are improved the same way (starting_packs below; user, 2026-12-26: "the cards you get at the
start of the run" were "all lower than 800 attack"), but keep as many basic monsters as were drawn.
"""

from collections import Counter

import card_rarity
import deck_staples
import relic_affinity
import single_prices
import unlocks
from game_types import Rng, Run

SWAPS = 6
# In a pack with cards of the duelist's theme: all but the one from the rare slot.
THEME_SWAPS = 8
# The swaps that bring a card many decks play, if the set still has one.
STAPLES = 3
STAPLE_DECKS = 10
MOST_COPIES = 3
# Half of the starting packs are the duelist's own, as the draft packs of the built-in duelists are.
THEME_PACKS = 2
# More decks than this make a card no better, so that a pack is not the same few cards each time.
MOST_DECKS = 20
# How much more a card of each strength tier (single_prices.py) is wanted.
TIER_WORTH = {1: 0.3, 2: 0.7, 3: 1.0, 4: 2.0}
# The ATK or DEF that a monster should have, without and with a Tribute; a poorer one is worth less, down to a least share.
GOOD_BODY, GOOD_TRIBUTE_BODY = 1700, 2400
TRIBUTE_LEVEL = 5
LEAST_BODY = 0.1
TYPE_MONSTER = 0x1


def is_staple(cid: int) -> bool:
    return deck_staples.decks_playing(cid) >= STAPLE_DECKS


def _body(card) -> float:
    """What a monster's ATK or DEF makes of its worth; 1 for other cards, and for a staple, whose effect counts."""
    data = card["data"]
    if not data["type"] & TYPE_MONSTER or is_staple(card["id"]):
        return 1
    good = GOOD_TRIBUTE_BODY if card["level"] >= TRIBUTE_LEVEL else GOOD_BODY
    share = max(data["attack"], data["defense"]) / good
    return min(1, max(LEAST_BODY, share**2))


def _worths(run: Run, cards):
    """{card id: how much the run's Deck wants it}. A card no deck plays is worth something only where it fits this one, as
    is a card of an archetype that is not this Deck's, staples aside."""
    fits = relic_affinity.card_multipliers(cards, run, {})
    worths = {}
    for card in cards:
        cid = card["id"]
        fit = fits.get(cid, 1)
        foreign = card["data"]["setcodes"] and fit <= 1 and not is_staple(cid)
        played = 0 if foreign else min(deck_staples.decks_playing(cid), MOST_DECKS)
        worths[cid] = (
            fit * TIER_WORTH[single_prices.tier(cid)] * (1 + played) * _body(card)
        )
    return worths


def _choices(offered, worth, poor: int, slot: int, basic, theme):
    """The cards of `offered` that may take the place of `poor` in swap number `slot`: of the `theme` first, else staples.
    A card that is basic(cid) makes room only for another."""
    better = [
        cid
        for cid in offered
        if worth[cid] > worth[poor] and (basic(cid) or not basic(poor))
    ]
    themed = [cid for cid in better if cid in theme]
    if themed:
        return themed
    staples = [cid for cid in better if is_staple(cid)]
    return staples if staples and slot < STAPLES else better


def improve(run: Run, pack, pulls, rng: Rng, basic=lambda cid: False, theme=()):
    """The card ids `pulls` of `pack` with the poorest swapped for better ones of the pack or of the cards `theme`; see
    _choices for `basic`."""
    import campaign as g

    copies = Counter(run.get("pool") or [])
    listed = dict.fromkeys(pack["common"] + pack["rare"] + pulls + list(theme))
    cards = [g.BY_ID[cid] for cid in listed if cid in g.BY_ID]
    worth = _worths(run, cards)
    drawn = list(pulls)
    ordinary = [cid for cid in drawn if cid not in card_rarity.ULTRA_RARES]
    poorest = sorted(ordinary, key=worth.__getitem__)[: THEME_SWAPS if theme else SWAPS]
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
        choices = _choices(offered, worth, poor, slot, basic, theme)
        if not choices:
            continue
        chosen = card_rarity.choose(choices, rng, worth)
        drawn[drawn.index(poor)] = chosen
        identity = g.print_identity(chosen)
        offered = [cid for cid in offered if g.print_identity(cid) != identity]
    return drawn


def starting_packs(character: int, signatures, packs, pulls, rng: Rng, theme=()):
    """The opened packs of a new run, improved for a Deck around the duelist's `signatures`; the first THEME_PACKS of them
    also bring cards of its `theme`. A mod's own kind of pack stays as drawn."""
    import campaign as g
    import content
    import mod_shop

    run = dict(character=character, pool=list(signatures))
    improved = []
    for at, (pack_id, cards) in enumerate(zip(packs, pulls)):
        pack = content.PACK_BY_ID.get(pack_id)
        if pack and not mod_shop.custom(pack):
            own = theme if at < THEME_PACKS else ()
            cards = improve(run, pack, cards, rng, g.normal_starter, own)
        run["pool"] += cards
        improved.append(cards)
    return improved
