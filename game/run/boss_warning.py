"""One line about how the next boss fights, for the shop before their duel (user, 2026-12-26), read from their Deck."""

import re
from typing import NamedTuple

import run_timeline
from game_types import Run

TYPE_MONSTER, TYPE_TRAP = 0x1, 0x4
TYPE_FUSION, TYPE_SYNCHRO, TYPE_XYZ, TYPE_LINK = 0x40, 0x2000, 0x800000, 0x4000000
TYPE_PENDULUM = 0x1000000
BIG_ATTACK = 2500


class Trait(NamedTuple):
    usual: float  # how many such cards make it stand out in a Deck
    text: str
    pattern: str = ""  # of the card's text
    kind: int = 0  # or its type bits


TRAITS = (
    Trait(
        5,
        "burns your Life Points. Healing helps, and so does a quick win.",
        r"inflict[^.]{0,60}damage to your opponent",
    ),
    Trait(
        3, "steals your monsters. Don't count on just one big one.", r"take control of"
    ),
    Trait(
        3,
        "empties your hand. Play your best cards early.",
        r"your opponent(?:'s hand|[^.]{0,20}discards?)",
    ),
    Trait(
        3,
        "sends your Deck to the Graveyard. Don't let the duel drag on.",
        r"(?:top|from) [^.]{0,25}(?:of )?your opponent's deck",
    ),
    Trait(
        5,
        "destroys cards again and again. Don't put everything on the field at once.",
        r"destroy (?:all|every|that target|it|them|1|both)",
    ),
    Trait(
        11,
        "sets a lot of Traps. Bring cards that remove Spells and Traps.",
        kind=TYPE_TRAP,
    ),
    Trait(
        7,
        "Fusion Summons strong monsters. Keep a way to remove them.",
        kind=TYPE_FUSION,
    ),
    Trait(
        7,
        "Synchro Summons quickly. Clear their small monsters early.",
        kind=TYPE_SYNCHRO,
    ),
    Trait(
        7,
        "Xyz Summons quickly. Don't leave two of their monsters standing.",
        kind=TYPE_XYZ,
    ),
    Trait(7, "Link Summons again and again. Keep their field small.", kind=TYPE_LINK),
    Trait(
        8,
        "Pendulum Summons many monsters at once. Destroy their Pendulum Scales.",
        kind=TYPE_PENDULUM,
    ),
)
BIG_MONSTERS = Trait(
    6, "attacks with huge monsters. Bring cards that destroy or weaken them."
)
RIVAL = "Your rival is back with a stronger Deck."


def _share(trait: Trait, cards) -> float:
    if trait is BIG_MONSTERS:
        found = sum(
            card["data"]["type"] & TYPE_MONSTER and (card["atk"] or 0) >= BIG_ATTACK
            for card in cards
        )
    elif trait.kind:
        found = sum(bool(card["data"]["type"] & trait.kind) for card in cards)
    else:
        found = sum(
            bool(re.search(trait.pattern, card["desc"], re.IGNORECASE))
            for card in cards
        )
    return found / trait.usual


def describe(deck) -> str:
    """How a Deck (card ids) fights: what it has the most of, for a Deck."""
    import campaign as g

    cards = [g.BY_ID[cid] for cid in deck if cid in g.BY_ID]
    return max((*TRAITS, BIG_MONSTERS), key=lambda trait: _share(trait, cards)).text


def warning(run: Run) -> str:
    """The line about the boss of the next duel, or "" when it is not against one."""
    import content
    import fallen_collectors
    import rival

    if (
        not run
        or run.get("stage") not in ("draft", "shop")
        or run.get("encore_active")
        or not run_timeline.is_boss(run)
        or not run.get("routes")
        or fallen_collectors.opponent(run)
    ):
        return ""
    boss = run["routes"][0]
    record = content.opponent_record(content.deck_round(run), boss, run.get("loop", 0))
    line = f"{content.CHARACTERS[boss]['name']} {describe(record['main'] + record['extra'])}"
    return f"{RIVAL} {line}" if rival.awaits(run) else line
