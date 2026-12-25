"""Shared rarity weighting; ordinary Rare/Common relative weights stay unchanged.

Gives every card a draw weight for packs, shop slots and rewards (content.py, shop_rewards.py, pack_odds.py,
campaign_expansion.py, mod_shop.py use it). Mods adjust it through mod_weights.py."""

import json

import game_path
from game_types import Rng

ROOT = game_path.ROOT
# Cards drawn less often: the Champion list plus every card the Ultimate Collector banlist limits to 1.
ULTRA = set(
    json.loads((game_path.DATA / "champion-ultra.json").read_text(encoding="utf8"))[
        "cards"
    ]
)
ULTRA.update(
    int(cid)
    for cid, limit in json.loads(
        (game_path.DATA / "collector-banlist.json").read_text(encoding="utf8")
    )["limits"].items()
    if limit == 1
)
# The Ultra Rares of Master Duel, whose artwork moves (android/godot/scripts/finish.gd; written by tools/godot/card_facts.py).
# The packs of the last eras are full of them, so a run dealt them out without end (user, 2026-12-25: "given out like
# water"). Of the draws from a pack's common and rare list these shares give one, in the packs of every era alike ("don't be
# stingy").
ULTRA_RARES = frozenset(
    json.loads((game_path.DATA / "ultra-rares.json").read_text(encoding="utf8"))[
        "cards"
    ]
)
ULTRA_RARE_SHARES = {"common": 0.005, "rare": 0.1}
# How often a shop's stock takes one, relative to another card.
ULTRA_RARE_STOCK = 0.25

# Draw weight of an ULTRA card relative to 1.0 for an ordinary card.
ULTRA_WEIGHT = 0.65

# Card 190000050 is Ancient Treasure (the 50-coin card, exclusive to the All Spells pack) and has its own weight.
# Calibrated to about 1% inclusion per nine-card All Spells pack (recalibrated 2026-11-05 when the pack grew to every Spell).
ANCIENT_TREASURE_WEIGHT = 0.252393

# 50K survey, Dec 10 (user: "make them a little easier to find"): the five Exodia pieces weigh x1.5 wherever card weights
# apply (shop singles, booster pulls), on top of their Ultra Rare weight.
EXODIA_IDS = frozenset({33396948, 7902349, 44519536, 70903634, 8124921})
EXODIA_WEIGHT = 1.5

# Card weights from mods (weights.json card_weights, mod_weights.py), multiplied on top.
MOD_WEIGHTS = {}


def weight(cid: int):
    """Draw weight of one card id: its base weight times any mod weight."""
    w = (
        ANCIENT_TREASURE_WEIGHT
        if cid == 190000050
        else ULTRA_WEIGHT if cid in ULTRA else 1.0
    )
    if cid in EXODIA_IDS:
        w *= EXODIA_WEIGHT
    return w * MOD_WEIGHTS[cid] if MOD_WEIGHTS and cid in MOD_WEIGHTS else w


def stock_weight(cid: int):
    """How often a shop stocks a card as a single, relative to others."""
    return weight(cid) * (ULTRA_RARE_STOCK if cid in ULTRA_RARES else 1.0)


def pack_weights(pack):
    """{card id as a string: extra weight} for the draws from a pack: its own rarity_weights, with its Ultra Rares brought
    to ULTRA_RARE_SHARES."""
    weights = dict(pack.get("rarity_weights") or {})
    # The common list comes last: more cards are drawn from it, so its weight counts for a card of both.
    for name in ("rare", "common"):
        total = {True: 0.0, False: 0.0}
        cards = {int(cid) for cid in pack.get(name) or ()}
        own = {
            cid: float((pack.get("rarity_weights") or {}).get(str(cid), 1))
            for cid in cards
        }
        for cid in cards:
            total[cid in ULTRA_RARES] += weight(cid) * own[cid]
        if not total[True] or not total[False]:
            continue
        share = ULTRA_RARE_SHARES[name]
        factor = share / (1 - share) * total[False] / total[True]
        for cid in cards & ULTRA_RARES:
            weights[str(cid)] = own[cid] * factor
    return weights


def starter_weights(pack):
    """The same for a pack's playable starter monsters, whose draw only the Ultra Rares' limit changes."""
    return {
        cid: factor
        for cid, factor in pack_weights(pack).items()
        if int(cid) in ULTRA_RARES
    }


def choose(pool, rng: Rng, overrides=None):
    """Pick one card id from pool by weight; overrides maps card id (str or int) to an extra multiplier."""
    overrides = overrides or {}
    return rng.choices(
        pool,
        weights=[
            weight(cid) * float(overrides.get(str(cid), overrides.get(cid, 1)))
            for cid in pool
        ],
        k=1,
    )[0]


def sample(pool, count: int, rng: Rng, overrides=None):
    """Pick count different card ids from pool by weight (without replacement)."""
    remaining = list(pool)
    out = []
    for _ in range(min(count, len(remaining))):
        cid = choose(remaining, rng, overrides)
        out.append(cid)
        remaining.remove(cid)
    return out


# Real pull rates (Malchior on Discord; user, Dec 19: "look up real pull rates for the real packs ... and incorporate them 1 to 1").
# A real set's pack has pull_rates, e.g. {"Super Rare": 4, "Ultra Rare": 12, "Secret Rare": 24}: its rare slot is a
# Super Rare in 1 of 4 packs and so on, and a Rare in the rest. The rarity comes first, from the set's own printings
# (pack["rarities"]), then a card of that rarity with the usual card weights. A card printed at several rarities (Rare and
# Ultimate Rare) can come from each; a card of the rare list with none of them (a Common the game moved up) counts as a
# Rare. A rarity with no card left (locked cards) passes its share to the others. Sources: docs/PULL-RATES.md.
def premium_weights(pack, pool, overrides=None):
    """{cid: chance} for the rare slot of a pack with real pull rates, or None for the game's own packs."""
    rates = pack.get("pull_rates")
    if not rates or not pool:
        return None
    overrides = overrides or {}
    rarities = pack.get("rarities") or {}
    printed = lambda cid: rarities.get(str(cid)) or ()
    w = lambda cid: weight(cid) * float(overrides.get(str(cid), overrides.get(cid, 1)))
    higher = [t for t in rates if t != "Rare"]
    tiers = {t: [cid for cid in pool if t in printed(cid)] for t in higher}
    tiers["Rare"] = [
        cid
        for cid in pool
        if "Rare" in printed(cid) or not any(t in printed(cid) for t in higher)
    ]
    chance = {t: 1 / float(rates[t]) for t in higher if tiers[t]}
    chance["Rare"] = max(0.0, 1 - sum(chance.values()))
    out = {cid: 0.0 for cid in pool}
    for t, p in chance.items():
        total = sum(w(cid) for cid in tiers[t])
        for cid in tiers[t]:
            if total > 0:
                out[cid] += p * w(cid) / total
    return out if sum(out.values()) > 0 else None


def choose_premium(pool, rng: Rng, pack):
    """The rare slot: real pull rates when the pack has them, else card weights as before."""
    chances = premium_weights(pack, pool, pack_weights(pack))
    if chances is None:
        return choose(pool, rng, pack_weights(pack))
    return rng.choices(pool, weights=[chances[cid] for cid in pool], k=1)[0]


# Let mods replace the weighting; install_rarity gets this module itself.
import mod_weights as _mod_weights

_mod_weights.install_rarity(__import__(__name__))
