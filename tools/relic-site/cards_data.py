"""Run by tools/build_relic_site.py with a live build's unpacked campaign files: prints the relic site's Cards page (user,
Dec 23: "a Cards page that explains everything that affects the weight of cards the game offers") as JSON: one section
per card-weight source, written from the build's own constants and functions, plus a worked example worked out by the
build's own Deck weighting.

Every number below is read from the game modules (relic_affinity, shop_rewards, card_rarity, archetype_relics,
campaign_expansion, single_prices, reward_slots); a source a build does not have yet is left out instead of guessed.

  python cards_data.py <folder holding game/ and data/>
"""

import json
import re
import sys
from pathlib import Path

live = Path(sys.argv[1])
if (live / "game" / "game_path.py").is_file():
    sys.path.insert(0, str(live / "game"))
    import game_path  # noqa: E402

    game_path.install()
else:
    sys.path.insert(0, str(live))
HERE = Path(__file__).resolve().parent
sys.path.insert(1, str(HERE))
sys.path.insert(2, str(HERE.parent))

import campaign as g  # noqa: E402
import card_rarity as CR  # noqa: E402
import relic_affinity as R  # noqa: E402
import shop_rewards as S  # noqa: E402
from content import ARTIFACTS  # noqa: E402

try:
    import archetype_relics as A  # noqa: E402
except ImportError:
    A = None
try:
    from relic_weights_doc import tag_label  # noqa: E402
except ImportError:
    tag_label = lambda t: t  # noqa: E731


def fmt(x):
    x = float(x)
    return str(int(x)) if x == int(x) else ("%.3f" % x).rstrip("0").rstrip(".")


def pct(x):
    return fmt(round(x * 100, 1)) + "%"


def has(mod, *names):
    return mod is not None and all(hasattr(mod, n) for n in names)


def relic(key):
    return ARTIFACTS[key][0] if key in ARTIFACTS else key


def source_of(module):
    try:
        return Path(module.__file__).read_text(encoding="utf8")
    except (OSError, TypeError, AttributeError):
        return ""


CE_SRC = source_of(__import__("campaign_expansion"))
sections = []


def section(sid, title, where, md):
    sections.append(dict(id=sid, title=title, where=where, md=md.strip()))


# The shop's single slots, as campaign_expansion.restock fills them.
removal_line = (
    f"- **1 Spell/Trap removal card**, always: drawn from the {len(S.BACKROW_REMOVAL)} cards that can remove the opponent's "
    "Spells/Traps, by rarity weight only (below)."
    if has(S, "BACKROW_REMOVAL")
    else ""
)
section(
    "slots",
    "The shop's singles",
    "every shop",
    f"""
Every shop stock (and every reroll) offers 10 single cards, picked in this order:

- **5 featured cards** from the shop category you picked after the Duel (Dragons, Equip Spells, Harpie cards...). With
  no category (a reroll without Resupply), these 5 are general stock instead.
- **4 general stock cards** from every card you can get, using your Deck's weighting.
{removal_line}
- Bonus slots from relics (Toon World, Archfiend's Contract, Legendary Shackles, the archetype stock relics,
  Prospector's Lens): one card each, drawn evenly from that relic's card list (Prospector's Lens: Ultra Rare cards by rarity weight).

A card is drawn like a raffle: its weight is how many tickets it holds, and a card at weight 2 is twice as likely as
one at weight 1. The 10 cards are all different. Weights multiply: rarity x Deck weighting x the other boosts on this
page.

What a single costs never changes which cards are offered.
""",
)

# Rarity.
if has(CR, "ULTRA_WEIGHT", "weight"):
    rows = [
        f"| Ordinary card | 1 | |",
        f"| Champion cards and every card the Ultimate Collector banlist limits to 1 ({len(CR.ULTRA)} cards) | {fmt(CR.ULTRA_WEIGHT)} | |",
    ]
    if hasattr(CR, "EXODIA_WEIGHT"):
        rows.append(
            f"| The five Exodia pieces | x{fmt(CR.EXODIA_WEIGHT)} on top | {fmt(CR.weight(33396948))} in all |"
        )
    if hasattr(CR, "ANCIENT_TREASURE_WEIGHT"):
        rows.append(
            f"| Ancient Treasure (the 50-coin card, only in the All Spells pack) | {fmt(CR.ANCIENT_TREASURE_WEIGHT)} | about 1% per pack |"
        )
    section(
        "rarity",
        "Rarity weight",
        "shop singles, booster pulls, relics that give a card",
        """
Every card has a base weight that never depends on your Deck:

| Card | Weight | Note |
|---|---|---|
"""
        + "\n".join(rows)
        + """

Mods can change these weights.
""",
    )

# The Deck weighting (relic_affinity.card_multipliers).
if has(R, "card_multipliers", "DEAD_CARD", "CARD_BOOST_CAP"):
    ceilings = R._card_ceilings or R.compute_card_ceilings()
    types = sorted(
        ((t, v) for t, v in ceilings.items() if t.startswith(("race:", "attr:"))),
        key=lambda x: -x[1],
    )
    effects = sorted(
        (
            (t, v)
            for t, v in ceilings.items()
            if not t.startswith(("race:", "attr:", "set:"))
        ),
        key=lambda x: -x[1],
    )
    short = {
        "level:": "Levels",
        "normal": "Normal Monsters",
        "continuous": "Continuous Spells/Traps",
        "wall": "walls",
        "high_def": "high DEF",
        "graveyard": "GY cards",
        "gate_trio": "named-card groups (Gate Guardian pieces",
        "guardian": "the six Guardians",
        "chaos": "the Chaos cards)",
    }
    skip = ", ".join(short.get(t, tag_label(t)) for t in R.CARD_TAG_SKIP).replace(
        "pieces, ", "pieces, "
    )
    mark = (
        f"A card you own and marked **Yes** that is not in your Deck counts as {R.MARK_YES_COPIES} "
        f"{'copy' if R.MARK_YES_COPIES == 1 else 'copies'} in it for weighting (a Yes card in the Deck keeps its own copies). "
        "**No** changes nothing."
        if hasattr(R, "MARK_YES_COPIES")
        else ""
    )
    extra = ""
    if getattr(R, "CARD_EXTRA_SETS", None):
        named = sorted(
            g.BY_ID[cid]["name"] for cid in R.CARD_EXTRA_SETS if cid in g.BY_ID
        )
        extra = (
            "\n\nA few cards also weigh with an archetype they are not printed in: "
            + ", ".join(named)
            + "."
        )
    section(
        "deck",
        "Your Deck's weighting",
        "general stock, featured cards of broad categories, booster pack choice",
        f"""
Your **current Deck** (Main and Extra) decides how much each card is boosted. Cards that only sit in your collection
count for nothing. {mark}

**1. A card's features.** Each card has features it gains weight from: its monster Type, its Attribute, its archetypes
(set codes) and its effect features (burn, equip, fusion, flip...). {skip} are left out: they cover too many cards.{extra}

**2. How far your Deck covers a feature.** Types and Attributes follow their share of your Deck: the full boost at
{pct(R.BROAD)} of the Deck's cards. Archetypes and effect features count cards instead: half the boost at {R.NARROW_HALF}
cards and the full boost at {R.NARROW_FULL} cards in a {R.NARROW_BASE_DECK}-card Deck (scaled to your run's Deck minimum,
so {R.NARROW_HALF * 2} and {R.NARROW_FULL * 2} at 40).

**3. The ceiling.** The rarer a feature, the higher its full boost: a feature that {pct(R.CEILING_BASE_SHARE)} of cards
have gives x2, every halving adds {fmt(R.CEILING_SLOPE)}, from x{fmt(R.CEILING_MIN)} to x{fmt(R.CEILING_MAX)}. Every
archetype gets x{fmt(R.ARCHETYPE_CEILING)}. A feature's boost is 1 + (ceiling - 1) x how far your Deck covers it.

**4. The best feature wins.** A card takes the boost of its best feature that your Deck has, at most
x{fmt(R.CARD_BOOST_CAP)}. A card with features but **none** of them in your Deck weighs x{fmt(R.DEAD_CARD)}.

**5. Cards with no features** (most plain Spells and Traps: Mirror Force, Mystical Space Typhoon) take the average of
every featured card, each counted at most x{fmt(R.NEUTRAL_CARD_CAP)}, so a themed Deck does not make staples rare.

**6. Related cards x{fmt(R.RELATED_BOOST)}.** A card whose text names one of your Deck's (or Yes-marked) cards in quotes,
or that one of them names, is x{fmt(R.RELATED_BOOST)} on top (an archetype named in quotes stands for all of its cards),
still at most x{fmt(R.CARD_BOOST_CAP)}. Alternate artworks count as one card.

**Tag:** the shared shop weighs both Decks; each adds half of the change its own Deck would make.

With an empty Deck every card weighs 1.

#### Ceilings: Types and Attributes

| Feature | Full boost |
|---|---|
"""
        + "\n".join(f"| {tag_label(t)} | x{fmt(v)} |" for t, v in types)
        + """

#### Ceilings: effect features

| Feature | Full boost |
|---|---|
"""
        + "\n".join(f"| {tag_label(t)} | x{fmt(v)} |" for t, v in effects)
        + f"""

Archetypes (set codes): x{fmt(R.ARCHETYPE_CEILING)} each ({sum(1 for t in ceilings if t.startswith('set:'))} archetypes).
""",
    )

# Featured cards of the shop category.
if has(S, "focus_weight", "deck_weighted_slots"):
    broad = sorted(S.LABELS.get(k, k) for k in S.DECK_WEIGHTED if k in S.LABELS)
    partly = ", ".join(
        f"{S.LABELS.get(k, k)} ({n} of 5)" for k, n in S.PARTLY_DECK_WEIGHTED.items()
    )
    focus = ", ".join(
        f"{S.LABELS.get(k, k)} x{S.FOCUS_WEIGHTS.get(k, S.FOCUS_WEIGHT)}"
        for k in sorted(S.CORE_KEYS, key=lambda k: S.LABELS.get(k, k))
        if k in S.LABELS
    )
    section(
        "category",
        "The shop category's featured cards",
        "the 5 featured singles",
        f"""
The category you pick on the opponent screen fills the 5 featured slots with its own cards.

- **Broad categories follow your Deck too.** Their featured cards use your Deck's weighting (above), so even a broad
  shelf leans toward cards your Deck can use: {", ".join(broad)}. {partly}: the rest are random within the category.
  Archetype and effect categories are narrow already: their featured cards skip the Deck weighting.
- **Archetype cards first.** On an archetype shelf, the archetype's own cards (its name in the card's name, or quoted in
  its text, plus a few named members) weigh x{S.FOCUS_WEIGHT}; shelves with many support extras weigh them more: {focus}.
- **Supporters x{fmt(S.SUPPORT_WEIGHT)}.** On a Type or Attribute shelf, a card whose effect supports that Type or
  Attribute weighs x{fmt(S.SUPPORT_WEIGHT)}.
- **Weak Normal Monsters x{fmt(S.WEAK_NORMAL_WEIGHT)}.** The Normal Monsters of the Stinkers pack weigh
  x{fmt(S.WEAK_NORMAL_WEIGHT)} on every shelf but Normal Monsters.
- Exodia always shows at least one Forbidden One piece; Spirit and Union shelves always show at least one monster of
  their kind.
- A category with fewer than 5 cards fills the rest from general stock.
""",
    )

# Which categories the opponent screen offers.
if has(S, "category_weights", "CATEGORY_WEIGHTED_SLOTS"):
    cc = getattr(R, "_category_ceilings", None) or R.compute_category_ceilings()
    section(
        "routes",
        "Which categories you can pick",
        "the opponent screen",
        f"""
Each opponent on the encounter screen offers a shop category. The first {S.CATEGORY_WEIGHTED_SLOTS} categories rolled
follow your Deck, the rest are random, and the Deck-weighted ones land on random opponents. No category repeats.

- A category's weight is 1 + (ceiling - 1) x how far your Deck covers it, the same rule as single cards. Types and
  Attributes follow their share of your Deck; every other category counts cards. A category your Deck has none of
  weighs x{fmt(R.DEAD_CARD)}.
- Monster removal and Spell/Trap removal always weigh x{fmt(S.REMOVAL_WEIGHT)}.
- DIVINE monsters are rare: x{fmt(S.DIVINE_WEIGHT)} before anything else.
- Tag: both Decks count, half each.

| Category | Full boost |
|---|---|
"""
        + "\n".join(
            f"| {S.LABELS.get(k, k)} | x{fmt(v)} |"
            for k, v in sorted(
                cc.items(), key=lambda x: (-x[1], S.LABELS.get(x[0], x[0]))
            )
            if k in S.LABELS
        )
        + "\n",
    )

# Boosts on top.
boosts = []
if "backrow_boost" in CE_SRC:
    boosts.append(
        "| Spell/Trap removal per reroll | Every reroll in this shop visit (free ones too) raises every card that removes "
        "Spells/Traps by one step: x2 after the first reroll, x3 after the second, and so on. It resets after each Duel. | all single slots |"
    )
if has(S, "POLY_BOOST", "POLY_MIN_FUSIONS", "POLY_MIN_CARDS"):
    boosts.append(
        f"| Polymerization | x{fmt(S.POLY_BOOST)} when your Deck holds at least {S.POLY_MIN_FUSIONS} Fusion Monsters and "
        f"at least {S.POLY_MIN_CARDS} fusion cards in all (Fusion Monsters, and cards whose name or text says Fusion or "
        "Polymerization). Tag: either Deck. | all single slots |"
    )
if has(A, "FUSED_STOCK", "FUSED_STOCK_BOOST", "FUSED_STOCK_CAP"):
    boosts.append(
        f"| Fused stock relics | Fused relics that took in a bonus-stock relic make that relic's cards x{fmt(A.FUSED_STOCK_BOOST)} "
        f"in general stock, on top of the Deck weighting (at most x{fmt(A.FUSED_STOCK_CAP)} together): "
        + ", ".join(
            sorted(f"{relic(f)} ({relic(p)} cards)" for f, p in A.FUSED_STOCK.items())
        )
        + " | general stock |"
    )
if "card_factors" in CE_SRC:
    boosts.append(
        "| Mods | A mod's weights.json can boost cards or categories and change archetypes. | all single slots |"
    )
if boosts:
    section(
        "boosts",
        "Boosts on top",
        "shop singles",
        """
| Boost | Effect | Where |
|---|---|---|
""" + "\n".join(boosts) + "\n",
    )

# What is never offered.
never = [
    "- Cards still locked in your Collection.",
    "- Cards your card pool already holds at their copy limit (unless Broken Limiter lifts the limit).",
]
if "custom_cards.IDS" in CE_SRC:
    never.append(
        "- The game's own custom cards never fill a category's featured slots."
    )
section("never", "Cards that are not offered", "shop singles", "\n".join(never))

# Booster packs.
pack_md = []
rest = re.search(r"def restock\(.*?(?=\n    def |\Z)", CE_SRC, re.S)
w = re.search(
    r"1\s*\+\s*([\d.]+)\s*\*\s*min\(1\.0,\s*parts\[p\]\[0\]\s*\*\s*(\d+)\)\s*\+\s*([\d.]+)\s*\*\s*parts\[p\]\[1\]",
    CE_SRC,
)
if w:
    a, k, b = w.groups()
    when = (
        "every shop"
        if rest and "weighted_packs(" in rest.group(0)
        else "packs added to an open shop (buying Booster Shelf, fusing Grand Bazaar); the normal restock still picks its random packs evenly"
    )
    pack_md.append(
        f"**Which packs are offered** leans slightly toward your Deck and the chosen category. A pack's weight is "
        f"1 + {a} x (its cards' Deck fit x {k}, at most 1) + {b} x (its share of cards in the chosen category): "
        f"from 1 up to {fmt(1 + float(a) + float(b))}. Deck fit is the average of each card's Deck weighting above 1 "
        f"(each counted up to 1). Applies to: {when}."
    )
pack_md.append(
    "The opponent's guaranteed pack and your duelist's own pack are fixed; Packs with a shop chance (Stinkers) join only some shops."
)
pulls = []
try:
    import content

    rated = [p for p in content.PACKS if p.get("pull_rates")]
    if rated:
        common = {}
        for p in rated:
            for t, n in p["pull_rates"].items():
                common.setdefault(t, {}).setdefault(n, 0)
                common[t][n] += 1
        pulls.append(
            f"{len(rated)} real sets use their real pull rates for the rare slot: "
            + ", ".join(
                f"{t} 1 in "
                + "/".join(str(n) for n, _ in sorted(v.items(), key=lambda x: -x[1]))
                for t, v in common.items()
            )
            + " packs (a Rare otherwise). The rarity comes first, then a card of that rarity by its rarity weight."
        )
except Exception:
    pass
section(
    "packs",
    "Booster packs",
    "shop packs and pulls",
    "\n\n".join(pack_md) + """

**What a pack holds never follows your Deck.** A pack has 9 different cards: 8 draws (up to 3 of them playable starter
monsters) and the rare card last, each by rarity weight.

""" + "\n".join(pulls),
)

# Rewards and pickers.
other = [
    "- **Victory cards** (after a won Duel, and Reward Card / Collector's Burden extras): a random card of the defeated "
    "Deck, by copies, so a card it plays 3 times is 3 times as likely. Rerolls draw the same way: no rarity, no Deck weighting.",
    "- **Card Picker**: you choose any card in the game, so no weights (it refuses Ancient Treasure).",
    "- **Lucky Loot**: you pick a card of the defeated Deck.",
    "- **Relics that give a card** when you get them (Ninja Scroll, Destiny Hourglass, Guardian Arsenal, Scorpion Emblem): "
    "one card of their list by rarity weight.",
    "- **Copycat's Randomizer**: the shop sells the run's randomized cards through the same steps (category, Deck weighting, "
    "relic slots); they fit categories by their generated type, Type, Attribute and effect.",
]
section("other", "Rewards and pickers", "outside the shop", "\n".join(other))


# A worked example with the build's own Deck weighting: Seto Kaiba's starting card pool, all of it as the Deck.
def example():
    import shop_odds
    from content import CHARACTERS, PLAYABLE_IDS

    ci = next(
        (i for i in PLAYABLE_IDS if CHARACTERS[i]["name"] == "Seto Kaiba"),
        PLAYABLE_IDS[0],
    )
    run, _ = shop_odds._run(dict(character=ci, variant=0))
    run["selected"] = list(range(len(run["pool"])))
    deck = R.deck_cards(run)
    total = sum(deck.values())
    m = R.card_multipliers(g.CARDS, run, {})
    have = {}
    for cid, n in deck.items():
        for t in set(R.card_weight_tags(g.BY_ID[cid])):
            have[t] = have.get(t, 0) + n
    ceilings = R._card_ceilings or R.compute_card_ceilings()
    race = max((t for t in have if t.startswith("race:")), key=lambda t: have[t])
    share = have[race] / total
    progress = min(1, share / R.BROAD)
    gain = 1 + (ceilings.get(race, R.CEILING_MIN) - 1) * progress
    in_deck = set(deck)
    gains, related = shop_odds.deck_gains(run)
    picks = []

    def pick(card):
        if card and card["id"] in m and all(card["id"] != p["id"] for p in picks):
            picks.append(card)

    outside = [c for c in g.CARDS if c["id"] not in in_deck]
    pick(
        next(
            (
                c
                for c in outside
                if race in R.card_weight_tags(c) and abs(m[c["id"]] - gain) < 1e-6
            ),
            None,
        )
    )
    pick(max(outside, key=lambda c: m[c["id"]]))
    pick(
        next(
            (
                c
                for c in outside
                if R.canonical_id(c["id"]) in related and m[c["id"]] < R.CARD_BOOST_CAP
            ),
            None,
        )
    )
    pick(g.BY_NAME.get("Mirror Force"))
    famous = (
        "Harpie Lady",
        "Dark Magician",
        "Celtic Guardian",
        "Kuriboh",
        "Gaia The Fierce Knight",
        "Elegant Egotist",
    )
    dead = lambda c: R.card_weight_tags(c) and abs(m[c["id"]] - R.DEAD_CARD) < 1e-9
    pick(
        next(
            (g.BY_NAME[n] for n in famous if n in g.BY_NAME and dead(g.BY_NAME[n])),
            None,
        )
        or next(
            (
                c
                for c in outside
                if dead(c) and c["data"]["type"] & 1 and len(c["name"]) > 5
            ),
            None,
        )
    )
    rows = "\n".join(
        f"| {c['name']} | {', '.join(tag_label(t) if not t.startswith('set:') else 'archetype' for t in R.card_weight_tags(c)) or '-'}"
        f" | x{fmt(round(m[c['id']], 3))} | {shop_odds.card_reason(c, gains, related, m[c['id']], tag_label)} |"
        for c in picks
    )
    return f"""
Seto Kaiba's starting card pool ({total} cards) used whole as the Deck. Its most common Type is
{tag_label(race)}: {have[race]} of {total} cards, {pct(share)}. Types follow the Deck's share and reach the full boost at
{pct(R.BROAD)}, so {tag_label(race)} is at {pct(progress)} of its ceiling x{fmt(ceilings.get(race))}:
1 + ({fmt(ceilings.get(race))} - 1) x {fmt(round(progress, 3))} = **x{fmt(round(gain, 3))}**.

| Card | Its features | Weight | Why |
|---|---|---|---|
{rows}

These are the Deck weighting alone; rarity and the boosts above multiply on top.
"""


try:
    section("example", "Worked example", "", example())
except (
    Exception
) as error:  # an older build without one of the pieces: no example rather than a wrong one
    print("no example:", error, file=sys.stderr)

out = dict(
    sections=sections,
    categories=(
        {k: S.LABELS[k] for k in S.reward_keys() if k in S.LABELS}
        if hasattr(S, "reward_keys")
        else {}
    ),
    calculator=has(R, "card_multipliers"),
)
sys.stdout.reconfigure(encoding="utf-8")
print(json.dumps(out, ensure_ascii=False))
