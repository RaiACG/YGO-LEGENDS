"""How many of the game's opponent decks play a card: a truer sign of a useful card than its price tier, whose third step
also holds hundreds of cards that no deck wants. Mods' decks (every later era) count too.
"""

from collections import Counter
from functools import cache

import deck_files

SIDE_DECK = "!side"


def _cards(path):
    """The different cards of one .ydk file, its Side Deck left out."""
    played = path.read_text(encoding="utf-8-sig").partition(SIDE_DECK)[0]
    return {int(line) for line in played.split() if line.isdecimal()}


@cache
def _uses() -> Counter:
    return Counter(
        cid for path in deck_files.ROOT.glob("*.ydk") for cid in _cards(path)
    )


def decks_playing(card_id: int) -> int:
    return _uses()[card_id]
