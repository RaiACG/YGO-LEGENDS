"""Shop single prices by tier (user, Dec 23): every card in the game gets one of four tiers, and a single costs a random
price inside its tier's range when the shop stocks it (campaign_expansion.py, single_price).

  tier 1   8-12  stinkers: weak vanilla monsters, weak effect monsters, really bad Spells and Traps
  tier 2  10-15  most cards
  tier 3  13-20  good cards: strong beaters, removal, search, draw, the better boss monsters
  tier 4  20-30  very strong cards only: the staples lists, the Goat-era limited list, strong legendary bosses

The tiers come from rules over the card data (staples lists in shop_rewards.py, the April 2004 list in
collector-banlist.json, the legendary summons in legendary-summon.js, the card genres in card-genres.json, real set
rarities, ATK for the Level), with the hand-picked lists below on top. Writes assets/data/card-price-tiers.json (what the
game reads) and docs/balance/card-price-tiers.md (every card by tier, to review). Run again after changing a rule or a
list:  python tools/card_price_tiers.py
"""

from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "game"))
import game_path  # noqa: E402

game_path.install()
import campaign as g  # noqa: E402
import shop_rewards  # noqa: E402

RANGES = {1: [8, 12], 2: [10, 15], 3: [13, 20], 4: [20, 30]}

# Hand-picked on top of the rules (names; a name the game does not have is reported).
TIER_4 = {
    # Goat-era power cards the limited list and staples lists may miss
    "Pot of Greed", "Graceful Charity", "Heavy Storm", "Harpie's Feather Duster", "Raigeki", "Dark Hole",
    "Monster Reborn", "Change of Heart", "Snatch Steal", "Premature Burial", "Mystical Space Typhoon",
    "Delinquent Duo", "Painful Choice", "Confiscation", "The Forceful Sentry", "Scapegoat", "Nobleman of Crossout",
    "Blue-Eyes White Dragon", "Blue-Eyes Ultimate Dragon", "Dark Paladin", "Chaos Sorcerer", "Zaborg the Thunder Monarch",
    "Mobius the Frost Monarch", "Thestalos the Firestorm Monarch", "Caius the Shadow Monarch", "Raiza the Storm Monarch",
    "Book of Moon", "Smashing Ground", "Swords of Revealing Light", "Upstart Goblin", "Card Destruction",
    "Breaker the Magical Warrior", "Sangan", "Witch of the Black Forest", "Jinzo", "Tribe-Infecting Virus",
    "Black Luster Soldier - Envoy of the Beginning", "Chaos Emperor Dragon - Envoy of the End", "Sinister Serpent",
    "Exiled Force", "Magician of Faith", "Morphing Jar", "Cyber Jar", "Fiber Jar", "Yata-Garasu", "Airknight Parshath",
    "Tsukuyomi", "D.D. Warrior Lady", "Mystic Tomato", "Spirit Reaper", "Night Assailant", "Thousand-Eyes Restrict",
    "Dark Magician of Chaos", "Mirage Knight", "Exodia the Forbidden One", "Return from the Different Dimension",
    "Metamorphosis", "Limiter Removal", "Mirror Force", "Torrential Tribute", "Ring of Destruction", "Imperial Order",
    "Call of the Haunted", "Solemn Judgment", "Magic Cylinder", "Sakuretsu Armor", "Bottomless Trap Hole",
}
TIER_1 = {
    # Really bad Spells and Traps the rules below do not catch
    "Dragon Treasure", "Electro-Whip", "Mystical Moon", "Horn of the Unicorn", "Magical Labyrinth", "Ancient Telescope",
    "Eternal Rest", "Dark Energy", "Laser Cannon Armor", "Vile Germs", "Silver Bow and Arrow",
    "Dragon Capture Jar", "Beast Fangs", "Book of Secret Arts", "Power of Kaishin", "Legendary Sword", "Steel Shell",
    "Insect Armor with Laser Cannon", "Elf's Light", "Machine Conversion Factory", "Raise Body Heat", "Follow Wind",
    "Sword of Deep-Seated", "Salamandra", "Violet Crystal", "Gust Fan",
    "Fairy Box", "Goblin's Secret Remedy", "Soul of the Pure", "Dian Keto the Cure Master", "Red Medicine",
    "Sparks", "Hinotama", "Final Flame", "Ookazi", "Tremendous Fire", "Castle Walls", "Reverse Trap", "Remove Trap",
    "Infinite Dismissal", "Gravekeeper's Servant", "Burning Land", "Sogen", "Wasteland", "Mountain", "Forest",
    "Fairy Box", "Respect Play", "Fairy's Hand Mirror", "Fiend's Hand Mirror", "Jam Defender", "Thunder of Ruler",
    "Ancient Telescope", "Share the Pain", "Checkmate", "Amazoness Spellcaster",
}
TIER_3 = {
    # Good cards the rules leave at tier 2
    "Blue-Eyes White Dragon", "Dark Magician", "Red-Eyes Black Dragon", "Summoned Skull", "Gemini Elf",
    "Vorse Raider", "La Jinn the Mystical Genie of the Lamp", "Giant Soldier of Stone", "Polymerization",
    "Mystical Elf", "Big Shield Gardna", "Marshmallon", "Spear Dragon", "Zombyra the Dark", "Dark Elf",
}

RARITY = {
    "Common": 0, "Short Print": 0, "Rare": 1, "Super Rare": 2, "Super Parallel Rare": 2, "Ultra Rare": 3,
    "Ultraparallel": 3, "Ultimate Rare": 3, "Secret Rare": 3, "Ghost Rare": 3, "Gold Rare": 3,
}
MONSTER, SPELL, TRAP, NORMAL, EFFECT, FUSION, RITUAL = 0x1, 0x2, 0x4, 0x10, 0x20, 0x40, 0x80
# Equip Spells that only add a little to one Type ("A Fiend-Type monster equipped with this card ... 300 ATK").
SMALL_EQUIP = re.compile(r"(?:increases?|gains?) (?:its |the )?ATK[^.]*?\b([1-4]00)\b(?! ?ATK for each)", re.I)


def legendary_codes() -> set[int]:
    text = (ROOT / "android/web/src/duel/legendary-summon.js").read_text(encoding="utf8")
    return {int(m) for m in re.findall(r"^\s*(\d+): \{", text, re.M)}


def genres_of(desc: str, genres) -> set[str]:
    return {gid for gid, rx in genres if rx.search(desc)}


def best_rarity(c) -> int:
    return max((RARITY.get(s.get("rarity", ""), 1) for s in c.get("sets") or []), default=1)


def tier_of(c, ctx) -> int:
    name, d = c["name"], c["data"]
    t = d["type"]
    if name in TIER_4 or c["id"] in ctx["limited"]:
        return 4
    if name in TIER_1:
        return 1
    # The staples lists (shop_rewards.py) are what most Decks of the era play: good, not all very strong.
    if name in TIER_3 or name in ctx["staples"]:
        return 3
    desc = c.get("desc") or ""
    genres = genres_of(desc, ctx["genres"])
    rarity = best_rarity(c)
    atk, level = d.get("attack") or 0, d.get("level") or 0
    if t & MONSTER:
        if c["id"] in ctx["legendary"]:
            return 3
        if t & (FUSION | RITUAL):
            return 3 if atk >= 2500 or genres else 2
        if t & NORMAL and not t & EFFECT:
            # Vanilla monsters: their stats count, and a monster other cards name (Harpie Lady, Fusion materials) is
            # never a stinker.
            low = 1 if name not in ctx["named"] else 2
            if level <= 4:
                return low if atk < 1400 else 3 if atk >= 1900 else 2
            if level <= 6:
                return low if atk < 2000 else 3 if atk >= 2400 else 2
            return low if atk < 2400 else 3 if atk >= 3000 else 2
        # Effect monsters
        if level <= 4 and atk >= 1800:
            return 3
        if level >= 5 and atk >= 2400 and (genres or rarity >= 2):
            return 3
        if len(genres) >= 2 or (genres and rarity >= 2):
            return 3
        if not genres and rarity == 0 and atk <= 1000 and (d.get("defense") or 0) <= 1200:
            return 1
        if not genres and level >= 5 and atk < 2000:
            return 1
        return 2
    # Spells and Traps
    small_equip = bool(SMALL_EQUIP.search(desc)) and "equip" in desc.lower()
    if small_equip and not genres:
        return 1
    if len(genres) >= 2 or (genres and rarity >= 2):
        return 3
    return 2


def main() -> None:
    genres = [
        (x["id"], re.compile(x["pattern"], re.I))
        for x in json.loads((ROOT / "assets/data/card-genres.json").read_text(encoding="utf8"))
        if x.get("pattern")
    ]
    staples = shop_rewards.STAPLE_TRAPS | shop_rewards.STAPLE_SPELLS | shop_rewards.STAPLE_MONSTERS
    limited = {
        int(k)
        for k in json.loads((ROOT / "assets/data/collector-banlist.json").read_text(encoding="utf8"))["limits"]
    }
    names = {c["name"] for c in g.CARDS}
    # Names other cards quote ("Harpie Lady", a Fusion's materials): such a vanilla monster is part of a strategy.
    quoted = set()
    for c in g.CARDS:
        quoted.update(re.findall(r'"([^"]+)"', c.get("desc") or ""))
    named = names & quoted
    unknown = sorted((TIER_4 | TIER_1 | TIER_3 | staples) - names)
    ctx = dict(genres=genres, staples=staples, limited=limited, legendary=legendary_codes(), named=named)
    tiers = {c["id"]: tier_of(c, ctx) for c in g.CARDS}
    out = {
        "_note": "Written by tools/card_price_tiers.py (user, Dec 23). A card not listed is tier 2.",
        "ranges": {str(k): v for k, v in RANGES.items()},
        "tiers": {str(k): v for k, v in sorted(tiers.items()) if v != 2},
    }
    (ROOT / "assets/data/card-price-tiers.json").write_text(
        json.dumps(out, separators=(",", ":")) + "\n", encoding="utf8"
    )
    count = Counter(tiers.values())
    lines = [
        "# Shop single price tiers",
        "",
        "Written by `tools/card_price_tiers.py` (user, Dec 23). A single's price is random inside its tier's range.",
        "",
        "| Tier | Price | Cards |",
        "|---|---|---|",
        *[f"| {k} | {RANGES[k][0]}-{RANGES[k][1]} | {count[k]} |" for k in sorted(RANGES)],
        "",
    ]
    for k in (4, 3, 1, 2):
        lines += [f"## Tier {k} ({RANGES[k][0]}-{RANGES[k][1]} coins)", ""]
        lines += [
            f"- {c['name']}" for c in sorted(g.CARDS, key=lambda c: c["name"]) if tiers[c["id"]] == k
        ]
        lines.append("")
    (ROOT / "docs/balance/card-price-tiers.md").write_text("\n".join(lines), encoding="utf8")
    print(dict(sorted(count.items())), "of", len(tiers))
    if unknown:
        print("names not in the game:", ", ".join(unknown))


if __name__ == "__main__":
    main()
