"""Audit or complete exact named-card references in character packs.

Character packs must contain every card their cards name in quotes ("Umi", "Dark Magician"...);
tools/test_character_pack_references.py checks it.
Usage: python tools/complete_character_pack_references.py [--apply]
Without --apply it only prints the missing cards; with it, they are added to data/packs.json and logged in
data/character-pack-reference-additions.json. complete_custom_pack_references.py reuses references().
"""

import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "game"))
import game_path

game_path.install()
import campaign as g

# TYPE_FUSION (0x40) | TYPE_RITUAL (0x80): these monsters always go in the Rare slot.
FUSION_OR_RITUAL = 0xC0


def references(card):
    """Ids of the cards a card's text names in quotes (a plural "...s" also matches the singular name)."""
    by_name = {known["name"].casefold(): known["id"] for known in g.CARDS}
    result = set()
    for name in re.findall(r'"([^"\r\n]+)"', card["desc"]):
        key = name.casefold()
        if key in by_name:
            result.add(by_name[key])
        elif key.endswith("s") and key[:-1] in by_name:
            result.add(by_name[key[:-1]])
    # Destiny Board abbreviates the four exact names to individual letters.
    if card["name"] == "Destiny Board":
        result.update(
            g.BY_NAME['Spirit Message "' + letter + '"']["id"] for letter in "INAL"
        )
    return result


def alternatives(card):
    """Names joined by "or" ('Equip only to "Dark Magician" or "Dark Magician Girl"'): one of them in the pack is enough
    (Magic Formula after Dark Magician Girl left Pegasus's pack, user Dec 13)."""
    by_name = {c["name"].casefold(): c["id"] for c in g.CARDS}
    return [
        {by_name[a.casefold()], by_name[b.casefold()]}
        for a, b in re.findall(r'"([^"\r\n]+)" or "([^"\r\n]+)"', card["desc"])
        if a.casefold() in by_name and b.casefold() in by_name
    ]


# Named cards a pack leaves out on purpose: (pack name, card name). Mako Tsunami's pack has no Fusion Monsters, so King of
# the Swamp's Polymerization stays out (Sonnybc on Discord; user, Dec 19: "yes").
LEFT_OUT = {("Mako Tsunami", "Polymerization")}


def complete(packs):
    """Adds the missing named cards to every Draft-only character pack, following references of added cards too;
    returns the additions. A card goes in the slot it usually has across packs; Fusion and Ritual monsters
    (type & 0xC0) are always Rare."""
    preference = {}
    for card in g.CARDS:
        counts = Counter(
            pool
            for pack in packs
            for pool in ("common", "rare")
            if card["id"] in pack[pool]
        )
        preference[card["id"]] = (
            "rare"
            if counts["rare"] >= counts["common"]
            or card["data"]["type"] & FUSION_OR_RITUAL
            else "common"
        )
    changes = []
    for pack in packs:
        if not pack["id"].startswith("DRAFT-") or not pack.get("draft_only"):
            continue
        present = set(pack["common"] + pack["rare"] + pack.get("starter_support", []))
        queue = list(sorted(present))
        while queue:
            card_id = queue.pop(0)
            satisfied = {
                x
                for group in alternatives(g.BY_ID[card_id])
                if group & present
                for x in group
            }
            for ref in sorted(references(g.BY_ID[card_id])):
                if (
                    ref in present
                    or ref in satisfied
                    or (pack["name"], g.BY_ID[ref]["name"]) in LEFT_OUT
                ):
                    continue
                pool = preference[ref]
                pack[pool].append(ref)
                present.add(ref)
                queue.append(ref)
                changes.append(
                    dict(
                        pack=pack["name"],
                        card=g.BY_ID[ref]["name"],
                        pool=pool,
                        requiredBy=g.BY_ID[card_id]["name"],
                    )
                )
    return changes


if __name__ == "__main__":
    path = ROOT / "assets/data/packs.json"
    packs = json.loads(path.read_text(encoding="utf8"))
    changes = complete(packs)
    if "--apply" in sys.argv:
        path.write_text(json.dumps(packs, indent=1) + "\n", encoding="utf8")
        log = ROOT / "assets/data/character-pack-reference-additions.json"
        previous = json.loads(log.read_text(encoding="utf8")) if log.exists() else []
        seen = {
            (row["pack"], row["card"], row["pool"], row["requiredBy"])
            for row in previous
        }
        for row in changes:
            key = (row["pack"], row["card"], row["pool"], row["requiredBy"])
            if key not in seen:
                previous.append(row)
                seen.add(key)
        log.write_text(
            json.dumps(previous, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
        )
    print(json.dumps(changes, ensure_ascii=True, indent=2))
    print(len(changes), "additions across", len({r["pack"] for r in changes}), "packs")
