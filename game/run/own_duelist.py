"""The player's own duelist (user, 2026-12-26: "a personal character" that can "pick 6 cards at start" and "chose the
starting relic as well").

It is a duelist like the others, added with the later eras (android/web/src/duel-link/own-duelist.js). The player keeps
several builds of it; each has a name, up to six of all cards, a starting relic and a look. A run with it starts with
those cards, always in the first Deck, and with the boosters that fit them best. It grows with the runs it wins: its own
relic (duelists_resolve.py), and what its goals give (own_goals.py).

The profile's "own_duelist": {"builds": [{"name", "cards", "relic", "look": another duelist's picture or one of the
player's own}], "active": the build in use, "wins", "goals", "title"}.
"""

import duelists_resolve
import own_goals
import relics_dec25
import storage
import trophies
from game_types import Rng, Run

KEY = "own-duelist"
CARDS = 6
MOST_BUILDS = 8
NAME = "My Duelist"
LONGEST_NAME = 18
RANDOM_RELIC = "random"
# Sets of the first years with cards that any Deck can use.
FIRST_YEARS_PACKS = ("EN-MFC", "EN-DCR", "EN-LON", "EN-DR1")

# Where the screen keeps a picture of the player's own (android/godot/scripts/own_look.gd).
PHOTOS = "user://looks/"


def is_own(character) -> bool:
    return character.get("mod_key") == KEY


def of(profile):
    """The own duelist of a profile, made on its first use."""
    own = profile.get("own_duelist")
    if not isinstance(own, dict) or not own.get("builds"):
        own = profile["own_duelist"] = dict(builds=[{}], active=0, wins=0, goals={})
    return own


def build(profile):
    """The build in use."""
    own = of(profile)
    return own["builds"][own["active"]]


def slots(own) -> int:
    """How many first cards a build may have."""
    return CARDS + len(own_goals.reached(own, own_goals.SLOT))


def relics(profile):
    """The relics to start with: those other duelists start with, and those the trophies and goals gave."""
    import content
    import cursed_relics

    found = {
        *trophies.relics(profile),
        *relics_dec25.ARCHETYPES,
        *(goal.reward for goal in own_goals.reached(of(profile), own_goals.RELIC)),
    }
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


def titles(own):
    return [goal.reward for goal in own_goals.reached(own, own_goals.TITLE)]


# --- the player's choices ---


def _is_photo(look) -> bool:
    return isinstance(look, str) and look.startswith(PHOTOS)


def _checked_cards(cards, most: int):
    import legacy_cards

    cards = [int(cid) for cid in cards]
    if len(cards) > most or len(set(cards)) != len(cards):
        raise ValueError(f"Choose up to {most} different cards.")
    if not all(legacy_cards.is_real(cid) for cid in cards):
        raise ValueError("That card cannot be chosen.")
    return cards


def _checked_name(name) -> str:
    """The name in one line; empty for the usual one."""
    printed = "".join(sign if sign.isprintable() else " " for sign in str(name))
    return " ".join(printed.split())[:LONGEST_NAME].strip()


def _change_build(profile, value) -> None:
    """Any of a build's parts: cards, relic, name, look (a duelist's number or a picture of the player's own)."""
    import content

    changed = build(profile)
    if "cards" in value:
        changed["cards"] = _checked_cards(value["cards"], slots(of(profile)))
    if "relic" in value:
        if value["relic"] not in {RANDOM_RELIC, *relics(profile)}:
            raise ValueError("That relic cannot be your starting relic.")
        changed["relic"] = value["relic"]
    if "name" in value:
        changed["name"] = _checked_name(value["name"])
    if "look" in value:
        look = value["look"]
        # By picture: a duelist's number moves when mods change.
        changed["look"] = (
            look if _is_photo(look) else content.CHARACTERS[int(look)]["sprite"]
        )


def _add_build(own) -> None:
    if len(own["builds"]) >= MOST_BUILDS:
        raise ValueError(f"You can keep {MOST_BUILDS} builds.")
    own["builds"].append({})
    own["active"] = len(own["builds"]) - 1


def _play_build(own, at: int) -> None:
    if not 0 <= at < len(own["builds"]):
        raise ValueError("There is no such build.")
    own["active"] = at


def _delete_build(own) -> None:
    del own["builds"][own["active"]]
    own["builds"] = own["builds"] or [{}]
    own["active"] = min(own["active"], len(own["builds"]) - 1)


def change(value) -> None:
    """Keeps what the player chose: "play" (a build's number), "add" or "delete" (the build in use) a build, wear a
    "title", or parts of the build in use (_change_build)."""
    profile = storage.profile()
    own = of(profile)
    if "play" in value:
        _play_build(own, int(value["play"]))
    elif "add" in value:
        _add_build(own)
    elif "delete" in value:
        _delete_build(own)
    elif "title" in value:
        if value["title"] not in titles(own):
            raise ValueError("Reach the goal to earn this title.")
        own["title"] = value["title"]
    else:
        _change_build(profile, value)
    storage.write(storage.ROOT / "profile.json", profile)


# --- a run with it ---


def _archetypes(cards):
    import campaign as g

    return {code for cid in cards for code in g.BY_ID[cid]["data"]["setcodes"]}


def theme(cards):
    """The cards that go with these: those of their archetypes, and those that name them or that they name."""
    import campaign as g
    import relic_affinity

    archetypes = _archetypes(cards)
    first_print, links = relic_affinity.related_index()
    related = set().union(*(links.get(first_print[cid], ()) for cid in cards))
    return [
        card["id"]
        for card in g.CARDS
        if card["id"] in related or not archetypes.isdisjoint(card["data"]["setcodes"])
    ]


def _fit(pack, archetypes) -> float:
    """How well a booster suits Decks of these archetypes: how many of its cards belong to one, less for a big one."""
    import campaign as g

    cards = [cid for cid in {*pack["common"], *pack["rare"]} if cid in g.BY_ID]
    of_them = sum(
        not archetypes.isdisjoint(g.BY_ID[cid]["data"]["setcodes"]) for cid in cards
    )
    return of_them**2 / max(1, len(cards))


def _boosters(cards, rng: Rng):
    """The two boosters that fit the cards best, any ones for cards of no archetype, and two of the first years."""
    import content

    archetypes = _archetypes(cards)
    packs = [pack for pack in content.PACKS if pack.get("era")]
    rng.shuffle(packs)
    fitting = sorted(packs, key=lambda pack: _fit(pack, archetypes), reverse=True)[:2]
    return [pack["id"] for pack in fitting] + rng.sample(FIRST_YEARS_PACKS, 2)


def dressed(character, profile, rng: Rng):
    """The duelist as the player made it."""
    import campaign as g

    chosen = build(profile)
    cards = [cid for cid in chosen.get("cards", []) if cid in g.BY_ID]
    if not cards:
        raise ValueError("Choose the first cards of your duelist.")
    return {
        **character,
        "cards": [g.BY_ID[cid]["name"] for cid in cards],
        "starting_relic": chosen.get("relic", RANDOM_RELIC),
        "more_starting_relics": [duelists_resolve.KEY],
        "starting_packs": _boosters(cards, rng),
        "theme_cards": theme(cards),
    }


def start(run: Run, profile) -> None:
    """Keeps in the new run how far the relic has grown and how the duelist looks, whatever the player changes later."""
    own = of(profile)
    chosen = build(profile)
    run["resolve"] = duelists_resolve.step(own.get("wins", 0))
    run["own_build"] = dict(
        name=chosen.get("name") or NAME,
        look=chosen.get("look"),
        title=worn_title(own),
    )


def worn_title(own) -> str:
    """The title the player chose, or the last one earned."""
    earned = titles(own)
    chosen = own.get("title")
    return chosen if chosen in earned else (earned or [""])[-1]


def run_won(profile, run: Run) -> None:
    own = of(profile)
    own["wins"] = own.get("wins", 0) + 1
    own_goals.run_won(own, run)


def loop_begun() -> None:
    profile = storage.profile()
    own_goals.loop_begun(of(profile))
    storage.write(storage.ROOT / "profile.json", profile)


def view(profile):
    """What the pages show besides the builds; None without the duelist."""
    import content

    if not any(is_own(character) for character in content.CHARACTERS):
        return None
    own = of(profile)
    wins = own.get("wins", 0)
    return dict(
        slots=slots(own),
        relics=sorted(relics(profile)),
        goals=own_goals.view(own),
        title=worn_title(own),
        mostBuilds=MOST_BUILDS,
        resolve=dict(
            wins=wins,
            step=duelists_resolve.step(wins),
            steps=[
                dict(text=text, needs=needs)
                for text, needs in zip(
                    duelists_resolve.STEPS, (0, *duelists_resolve.WINS)
                )
            ],
        ),
    )
