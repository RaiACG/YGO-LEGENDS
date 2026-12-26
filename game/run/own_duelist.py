"""The player's own duelist (user, 2026-12-26: "a personal character" that can "pick 6 cards at start" and "chose the
starting relic as well").

It is a duelist like the others, added with the later eras (android/web/src/duel-link/own-duelist.js). What the player made
of it is the profile's "own_duelist": {"cards": up to six of all cards, "relic", "look": another duelist's picture or one of the
player's own}. A run
with it starts with those cards, always in the first Deck, and with the boosters that fit them best.
"""

import storage
from game_types import Rng

KEY = "own-duelist"
CARDS = 6
RANDOM_RELIC = "random"
# Every duelist starts with a booster of the first years, whose cards any Deck can use.
FIRST_YEARS_PACK = "EN-LOB"

# Where the screen keeps a picture of the player's own (android/godot/scripts/own_look.gd).
PHOTOS = "user://looks/"


def is_own(character) -> bool:
    return character.get("mod_key") == KEY


def relics():
    """The relics to start with: those other duelists start with."""
    import content
    import cursed_relics

    found = set()
    for character in content.CHARACTERS:
        loadouts = [
            character,
            character.get("alternate") or {},
            *(character.get("extra_loadouts") or []),
        ]
        found |= {loadout.get("starting_relic") for loadout in loadouts}
    return (found & set(content.ARTIFACTS)) - {
        *cursed_relics.approved(),
        *content.RETIRED_ARTIFACTS,
    }


def _is_photo(look) -> bool:
    return isinstance(look, str) and look.startswith(PHOTOS)


def _checked_cards(cards):
    import legacy_cards

    cards = [int(cid) for cid in cards]
    if len(cards) > CARDS or len(set(cards)) != len(cards):
        raise ValueError(f"Choose up to {CARDS} different cards.")
    if not all(legacy_cards.is_real(cid) for cid in cards):
        raise ValueError("That card cannot be chosen.")
    return cards


def change(value) -> None:
    """Keeps the player's choices, all or some of: cards, relic, look (a duelist's number
    or a picture of the player's own)."""
    import content

    profile = storage.profile()
    own = dict(profile.get("own_duelist") or {})
    if "cards" in value:
        own["cards"] = _checked_cards(value["cards"])
    if "relic" in value:
        if value["relic"] not in {RANDOM_RELIC, *relics()}:
            raise ValueError("That relic cannot be your starting relic.")
        own["relic"] = value["relic"]
    if "look" in value:
        look = value["look"]
        # By picture: a duelist's number moves when mods change.
        own["look"] = (
            look if _is_photo(look) else content.CHARACTERS[int(look)]["sprite"]
        )
    profile["own_duelist"] = own
    storage.write(storage.ROOT / "profile.json", profile)


def _fit(pack, archetypes) -> float:
    """How well a booster suits Decks of these archetypes: how many of its cards belong to one, less for a big one."""
    import campaign as g

    cards = [cid for cid in {*pack["common"], *pack["rare"]} if cid in g.BY_ID]
    of_them = sum(
        not archetypes.isdisjoint(g.BY_ID[cid]["data"]["setcodes"]) for cid in cards
    )
    return of_them**2 / max(1, len(cards))


def _boosters(cards, rng: Rng):
    """Two of the booster that fits the cards best and one of the next best; any ones for cards of no archetype."""
    import campaign as g
    import content

    archetypes = {code for cid in cards for code in g.BY_ID[cid]["data"]["setcodes"]}
    packs = [pack for pack in content.PACKS if pack.get("era")]
    rng.shuffle(packs)
    best, following = sorted(
        packs, key=lambda pack: _fit(pack, archetypes), reverse=True
    )[:2]
    return [best["id"], best["id"], following["id"], FIRST_YEARS_PACK]


def dressed(character, profile, rng: Rng):
    """The duelist as the player made it."""
    import campaign as g

    own = profile.get("own_duelist") or {}
    cards = [cid for cid in own.get("cards", []) if cid in g.BY_ID]
    if not cards:
        raise ValueError("Choose the first cards of your duelist.")
    return {
        **character,
        "cards": [g.BY_ID[cid]["name"] for cid in cards],
        "starting_relic": own.get("relic", RANDOM_RELIC),
        "starting_packs": _boosters(cards, rng),
    }
