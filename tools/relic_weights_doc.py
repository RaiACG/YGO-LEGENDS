"""Write docs/RELIC-WEIGHTS.md: every relic and the weight it gets from each source, read from the live game code.

The user promised on Discord (2026-12-19, after GNiko's questions) a full weight document that updates with every release.
tools/build_release.py regenerates it and tools/publish_android_release.py refuses a stale one (--check).
The user ended the secrecy of the shop category boost, the loadout lists and the fusion piece boost for this document
(2026-12-19). Fused relic recipes stay unlisted: the document names the rule, never which relics fuse.

Run: python -B tools/relic_weights_doc.py          (write)
     python -B tools/relic_weights_doc.py --check  (exit 1 when the file is out of date)
"""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# The game's modules live in game/<folder>/ since the reorganize (game_path.install puts the folders on sys.path); the
# relic site's builder puts a live build's game/ first instead (tools/build_relic_site.py).
# A shipped build from before the reorganize is flat (no game_path): then its folder alone is on sys.path.
if not any(
    Path(p, "campaign.py").is_file() or Path(p, "game_path.py").is_file()
    for p in sys.path
):
    sys.path.insert(0, str(ROOT / "game"))
try:
    import game_path  # noqa: E402

    game_path.install()
except ImportError:
    pass
OUT = ROOT / "docs" / "RELIC-WEIGHTS.md"


def fmt(x):
    """1.0 -> 1, .25 -> 0.25, 2.5 -> 2.5"""
    x = float(x)
    return str(int(x)) if x == int(x) else ("%.3f" % x).rstrip("0").rstrip(".")


TAG_LABELS = {
    "level:low": "Level 3 or lower monsters",
    "level:4": "Level 4 monsters",
    "level:high": "Level 5 or higher monsters",
    "level:7+": "Level 7 or higher monsters",
    "level:7+dragon": "Level 7 or higher Dragons",
    "normal": "Normal Monsters",
    "normal:small": "Level 3 or lower Normal Monsters",
    "spirit": "Spirit monsters",
    "union": "Union monsters",
    "flip": "Flip monsters",
    "fusion": "Fusion Monsters and Polymerization",
    "ritual": "Ritual Monsters and Spells",
    "gadget": '"Gadget" monsters and Stronghold',
    "guardian": "the six Guardians",
    "gate_trio": "Sanga of the Thunder, Kazejin, Suijin",
    "chaos": "Chaos Sorcerer, Black Luster Soldier - Envoy, Chaos Emperor Dragon",
    "toon": "Toons and Toon World",
    "destiny": "Destiny Board and Spirit Messages",
    "wall": "walls (DEF 1500+, DEF above ATK)",
    "high_def": "high DEF monsters (DEF 2000+ at Level 4 or lower, 2500+ above)",
    "graveyard": "cards that mention the GY",
    "equip": "Equip Spells",
    "field": "Field Spells",
    "continuous": "Continuous Spells and Traps",
    "trap_monster": "Trap Monsters",
    "burn": "cards that inflict damage",
    "heal": "cards that gain LP",
    "lp_cost": "cards that pay LP",
    "banish": "cards that banish",
    "spell_counter": "Spell Counter cards",
    "token": "Token cards",
    "coin": "coin cards",
    "dice": "dice cards",
}


def tag_label(t):
    if t.startswith("race:"):
        return t[5:] + " monsters"
    if t.startswith("attr:"):
        return t[5:] + " monsters"
    return TAG_LABELS.get(t, t)


def build():
    import campaign as g
    import archetype_relics as A, relic_affinity as R, shop_rewards as S, campaign_expansion as CE
    import relic_fusions, cursed_relics, approved_relics, character_variants
    from content import ARTIFACTS, RETIRED_ARTIFACTS, ART_INFO, CHARACTERS

    name = lambda k: ARTIFACTS[k][0] if k in ARTIFACTS else k
    version = (ROOT / "VERSION").read_text(encoding="utf8").strip()
    live = [k for k in ARTIFACTS if k not in RETIRED_ARTIFACTS]
    cursed = set(cursed_relics.approved())
    fused = set(relic_fusions.KEYS)
    shop = [k for k in live if k not in cursed and k not in fused]
    shadow = [k for k in live if k in cursed and k not in fused]

    # Deck themes: one roll per theme; a relic in several rolls only in the one the Deck fits best.
    groups = R.theme_groups()
    lists = R.theme_card_lists()
    fam = R.relic_families()

    def part_label(kind, spec, owner):
        if kind == "set":
            mates = [name(k) for k in fam.get(owner, (owner,))]
            return f'card list of {", ".join(sorted(mates))} ({len(spec)} cards)'
        return " or ".join(tag_label(t) for t in spec)

    KIND = {
        "set": "archetype list",
        "narrow": "card count",
        "common": "Deck share",
        "broad": "Deck share",
    }
    theme_rows = []
    relic_themes = {}
    for n, (gid, (parts, members)) in enumerate(
        sorted(
            groups.items(),
            key=lambda item: (
                min(R.THEME_RANK[k] for k, _ in item[1][0].values()),
                sorted(name(m) for m in item[1][1]),
            ),
        )
    ):
        label = "; ".join(
            f"{part_label(kind,spec,members[0])} [{KIND[kind]}]"
            for kind, spec in parts.values()
        )
        tid = f"T{n+1}"
        theme_rows.append((tid, label, sorted(name(m) for m in members)))
        for m in members:
            relic_themes.setdefault(m, []).append(tid)

    # Shop categories: {relic: [(category label, tier)]}.
    cats = {}
    for key in S.CATEGORY_RELICS:
        tiers = S.CATEGORY_RELIC_TIERS.get(key, {})
        for r in S.CATEGORY_RELICS[key]:
            cats.setdefault(r, []).append(
                (S.LABELS.get(key, key + " monsters"), tiers.get(r, "strong"))
            )

    def tier_x(t):
        return A.tier_boost(t, S.CATEGORY_RELIC_BOOST)

    # Loadout lists.
    loadouts = {}
    per_loadout = []
    A.loadout_relics({"character": 0, "variant": 0})
    raw = A._loadout_relics or {}
    for key in sorted(raw, key=lambda k: tuple(int(x) for x in k.split(":"))):
        ci, vi = (int(x) for x in key.split(":"))
        if ci >= len(CHARACTERS):
            continue
        c = CHARACTERS[ci]
        label = f'{c["name"]} ({character_variants.loadout_name(c,vi) or "loadout "+str(vi+1)})'
        rel = sorted(name(r) for r in raw[key] if r in ARTIFACTS)
        per_loadout.append((label, rel))
        for r in raw[key]:
            loadouts.setdefault(r, []).append(label)

    gate_needs = {
        k: "needs Sanga of the Thunder, Kazejin or Suijin in the Deck"
        for k in ("gate_calling", "jin_trio")
    }
    gate_needs["magicians_bond"] = 'needs a "Dark Magician" monster in the Deck'
    gate_needs["blue_eyes_radiance"] = "needs Blue-Eyes White Dragon in the Deck"
    empty = {"artifacts": [], "pool": []}

    def needs(k):
        out = []
        test = A.member_test(k, empty)
        if test is not None and test is not True:
            own = sum(1 for c in g.CARDS if test(c))
            out.append(
                f"offered once your card pool holds one of its {own} cards"
                if own > 1
                else "offered once your card pool holds "
                + next(c["name"] for c in g.CARDS if test(c))
            )
        if k in gate_needs:
            out.append(gate_needs[k])
        if k in A.SPECIFIC_CARDS:
            names, n = A.SPECIFIC_CARDS[k]
            # The cards the offer gate itself already requires (Deck gate, or a one-card list): with n 1 the factor is then met solo.
            gated = (
                {"Sanga of the Thunder", "Kazejin", "Suijin"}
                if k in ("gate_calling", "jin_trio")
                else (
                    {c["name"] for c in g.CARDS if test(c)}
                    if test is not None and test is not True and own == 1
                    else None
                )
            )
            met = (
                " (the offer rule already needs one, so this only counts in Tag, for the partner's pool)"
                if n == 1 and gated and gated <= set(names)
                else ""
            )
            out.append(
                f"x{fmt(A.NOT_OWNED)} until your card pool holds {n} of: "
                + ", ".join(names)
                + met
            )
        if (
            k in R.RULES
            or k in R.EXTRA_RULES
            or (test is not None and test is not True)
        ):
            # A Deck gate already means the Deck holds one of its theme cards.
            if k not in A.FAMILY and k not in A.SHOP_RELICS and k not in gate_needs:
                out.append(
                    f"x{fmt(A.DEAD_RELIC)} while the Deck has none of its theme cards"
                )
        if ART_INFO.get(k, {}).get("effect") in CE.FIXED_DECK_UNUSED_SHOP_EFFECTS:
            out.append("never for fixed-Deck duelists (Copycat, Dueling Engine)")
        if k in approved_relics.CHOICE_RELICS:
            out.append("never in Tag")
        if k in A.ENGINE_UNUSABLE:
            out.append("never for the Dueling Engine's first loadout")
        return out

    def base(k):
        out = []
        if k in A.SHOP_RELICS:
            out.append(
                f"shop relic: always x{fmt(A.SHOP_RELIC_WEIGHT)}, nothing else changes it"
            )
        if k in A.FAMILY:
            out.append(
                f"family: x{fmt(A.FAMILY_BASE)} with none of its cards in the Deck, x{fmt(A.family_weight(1))} from the first"
            )
        if k in A.RARITY:
            out.append(f"rarity x{fmt(A.RARITY[k])}")
        if k in A.ECONOMY_RELICS:
            out.append(
                f"economy: x{fmt(A.ECONOMY_BOOST)} in the first {A.ECONOMY_SHOPS} shops"
            )
        if k in A.LP_RECOVERY:
            out.append(f"low LP: x1 at full LP up to x{fmt(1+A.LOW_LP_SLOPE)} at 0")
        if k == "broken_limiter":
            out.append(
                "x(copies - 2) once your pool holds 4+ copies of one card, up to x"
                + fmt(A.BOOST_CAP)
            )
        return out or ["1"]

    def row(k):
        c = ", ".join(
            f"{lab} ({t} x{fmt(tier_x(t))})"
            for lab, t in sorted(cats.get(k, ()), key=lambda x: (-tier_x(x[1]), x[0]))
        )
        lo = len(loadouts.get(k, ()))
        cells = [
            name(k),
            "; ".join(base(k)),
            "; ".join(needs(k)) or "-",
            ", ".join(relic_themes.get(k, ())) or "-",
            c or "-",
            str(lo) if lo else "-",
        ]
        return "| " + " | ".join(x.replace("|", "/") for x in cells) + " |"

    # The same facts as data, for the relic site's relic windows (tools/build_relic_site.py, user Dec 23).
    global DETAILS
    DETAILS = dict(
        relics={
            k: dict(
                base=base(k),
                needs=needs(k),
                themes=relic_themes.get(k, []),
                categories=[
                    [lab, t, tier_x(t)]
                    for lab, t in sorted(
                        cats.get(k, ()), key=lambda x: (-tier_x(x[1]), x[0])
                    )
                ],
                loadouts=loadouts.get(k, []),
            )
            for k in live
        },
        themes={
            tid: dict(label=label, members=members)
            for tid, label, members in theme_rows
        },
        theme_keys={
            tid: sorted(m for m in live if tid in relic_themes.get(m, ()))
            for tid, _, _ in theme_rows
        },
        categories={key: S.LABELS.get(key, key) for key in S.CATEGORY_RELICS},
    )

    L = []
    L.append("# Relic weights")
    L.append("")
    L.append(
        f"Version {version}. Generated by `tools/relic_weights_doc.py` from the game code; every release refreshes it. Do not edit by hand."
    )
    L.append("")
    L.append("## How weights work")
    L.append("")
    L.append(
        "Every relic starts at weight 1. Think of a bag of relics where the weight is how many copies of a relic are in the bag: "
        "a relic at 2 is twice as likely as one at 1. More relics boosted at once means each boosted relic gains less."
    )
    L.append("")
    L.append(
        "Every relic offer uses these weights: shop relic slots, Relic Picker, shadow relic offers after bosses, choice offers and "
        "the relic each opponent shows on the encounter screen."
    )
    L.append("")
    L.append("### 1. Which relics can be offered")
    L.append("")
    L.append(
        "- Owned relics (except Golden Sleeve), banished relics, retired relics and fused relics never come up. Pieces of a fused relic you made are not offered again."
    )
    L.append(
        '- Archetype relics wait until your card pool holds a card from their list ("Needs" column).'
    )
    L.append(
        '- A few relics that name exact cards wait until your current Deck holds one ("Needs" column).'
    )
    L.append(
        "- Relics that change card stock never come up for fixed-Deck duelists (Copycat, Dueling Engine)."
    )
    L.append(
        "- In Tag, a relic either player can use is offered; choice relics are never offered in Tag."
    )
    L.append("")
    L.append("### 2. The weight of each relic")
    L.append("")
    L.append("weight = base x boost. These multiply:")
    L.append("")
    L.append("| Source | Effect | Where |")
    L.append("|---|---|---|")
    rows = [
        (
            "Rarity",
            f'relics that appear less often by design: {", ".join(f"{name(k)} x{fmt(v)}" for k,v in sorted(A.RARITY.items(),key=lambda x:name(x[0])))}',
            "every offer",
        ),
        (
            "Family relics",
            f"{len(A.FAMILY)} archetype relics: x{fmt(A.FAMILY_BASE)} while the Deck has none of their cards, x{fmt(A.family_weight(1))} from the first card (a Yes-marked owned card counts as {R.MARK_YES_COPIES} {'copy' if R.MARK_YES_COPIES == 1 else 'copies'}, in the Deck or not)",
            "every offer",
        ),
        (
            "Missing named cards",
            f"x{fmt(A.NOT_OWNED)} while your card pool lacks the cards the relic names",
            "every offer",
        ),
        (
            "No theme cards in the Deck",
            f"x{fmt(A.DEAD_RELIC)} for a relic with a Deck theme when the Deck has none of its cards (family relics and loadout relics skip it)",
            "every offer",
        ),
        (
            "Shop relics",
            f"{len(A.SHOP_RELICS)} relics that work on the shop: always x{fmt(A.SHOP_RELIC_WEIGHT)}; nothing else below changes them except the economy boost",
            "every offer",
        ),
        (
            "Economy relics",
            f"x{fmt(A.ECONOMY_BOOST)} in the shops of rounds 1-{A.ECONOMY_SHOPS} of the first loop (rerolls too)",
            "shop",
        ),
        (
            "Low LP",
            f"LP-recovery relics: 1 + {fmt(A.LOW_LP_SLOPE)} x the share of your healing limit you are missing (x1 full, x{fmt(1+A.LOW_LP_SLOPE/2)} at half, x{fmt(1+A.LOW_LP_SLOPE)} at 0)",
            "every offer",
        ),
        (
            "Broken Limiter",
            "x(copies - 2) for the most copies of one card in your pool, from 4 copies, up to x"
            + fmt(A.BOOST_CAP),
            "every offer",
        ),
        (
            "Skipped",
            f"x{fmt(A.SKIPPED)} for {A.SKIP_VISITS} stocks after a relic was offered and not bought (locked relics excepted)",
            "shop",
        ),
        (
            "Pricey",
            f"x{fmt(A.PRICEY)} in the first {A.EARLY_SHOPS} shops for a relic costing more than your coins + {A.EARLY_SLACK}",
            "shop",
        ),
        (
            "Fusion piece",
            f"x{fmt(A.FUSION_PIECE_BOOST)} for the missing pieces of a fused relic recipe you own a piece of, unless the Deck or the shop category already lifts it",
            "every offer",
        ),
        (
            "Last shadow piece",
            f"x{fmt(A.LAST_PIECE_BOOST)} (on top of the fusion piece x{fmt(A.FUSION_PIECE_BOOST)}) for a shadow relic that is the only piece still missing from a recipe",
            "shadow relic offers",
        ),
        (
            "Shop category",
            f'the category picked after a Duel: strong relics x{fmt(S.CATEGORY_RELIC_BOOST)}, medium x{fmt(tier_x("medium"))}, light x{fmt(tier_x("light"))} (Tag: each relic takes its best tier of both categories)',
            "shop weighted slots and the encounter-screen relic; rerolls drop it unless you own Resupply",
        ),
        (
            "Loadout relics",
            f"each loadout's list (below): x{fmt(A.LOADOUT_MIN)}, times the shop category boost, and never x{fmt(A.DEAD_RELIC)}",
            "every offer",
        ),
        (
            "Boost cap",
            f"shop category x loadout together stop at x{fmt(A.BOOST_CAP)}",
            "every offer",
        ),
    ]
    for r in rows:
        L.append("| " + " | ".join(r) + " |")
    L.append("")
    L.append("### 3. Deck themes")
    L.append("")
    L.append(
        "Your Deck does not multiply relic weights. Each theme your Deck fits instead rolls a chance, on every stock or offer, that one of its relics is offered:"
    )
    L.append("")
    L.append(
        f"- Deck share themes (Types, Attributes, Levels, walls, GY): up to {fmt(R.THEME_START*100)}% for a Deck made only of them. Damped themes: "
        + ", ".join(
            f'{tag_label(k) if "+" not in k else " or ".join(tag_label(t) for t in k.split("+"))} x{fmt(v)}'
            for k, v in R.THEME_DAMPEN.items()
        )
        + "."
    )
    L.append(
        f"- Card count themes (burn, gambling, equips...): {fmt(R.THEME_START*100)}% at a quarter of the Deck minimum in matching cards, rising to {fmt(R.THEME_TOP*100)}% at double that."
    )
    L.append(
        f"- Archetype lists: {fmt(R.THEME_START*100)}% when the archetype is half of the Deck's monsters (or a quarter of the Deck minimum in cards), up to {fmt(R.THEME_TOP*100)}%."
    )
    L.append(
        f"- The shop category picked after a Duel lifts a theme that shares a strong relic with it to {fmt(R.THEME_CATEGORY*100)}%, a medium relic to {fmt(R.THEME_CATEGORY_MEDIUM*100)}% (if the Deck fits the theme). The chance the stock already gives the theme is subtracted, so it does not stack past that."
    )
    L.append(
        "- Archetype themes roll first, then card count themes, then Deck share themes. A relic you own leaves its theme; the theme keeps rolling for the rest."
    )
    L.append(
        "- A relic in two or more themes rolls only in the theme your Deck fits best."
    )
    L.append("- In Tag each Deck adds half of its chance.")
    L.append("")
    L.append("### 4. Shop slots")
    L.append("")
    L.append(
        f"Theme picks come first. The first {A.WEIGHTED_SHOP_SLOTS} relic slots then use the full weights; every further slot is random: rarity and the base factors still count, but a relic the boost lifts counts x{fmt(A.RANDOM_SLOT_BOOSTED)}. The relic an opponent shows on the encounter screen takes a weighted slot. Opponents whose category was not Deck-weighted show a relic rolled by base weight only."
    )
    L.append("")
    L.append("### 5. Tag")
    L.append("")
    L.append(
        "The shared shop weighs both players: family weight, card pool factors, boosts and theme chances take half from each player."
    )
    L.append("")
    L.append("### 6. Dueling Engine and Copycat")
    L.append("")
    L.extend(engine_copycat_lines(A, fmt))
    L.append("")
    L.append("## Shop relics")
    L.append("")
    L.append(
        "Base: base factors. Needs: when it can be offered and card pool factors. Themes: Deck theme ids (table below). Categories: shop category tiers. Loadouts: how many loadout lists hold it."
    )
    L.append("")
    head = "| Relic | Base | Needs | Themes | Categories | Loadouts |\n|---|---|---|---|---|---|"
    L.append(head)
    L.extend(row(k) for k in sorted(shop, key=name))
    L.append("")
    L.append("## Shadow relics")
    L.append("")
    L.append(
        "Offered only in the shadow relic offers after bosses; the shop category never applies."
    )
    L.append("")
    L.append(head)
    L.extend(row(k) for k in sorted(shadow, key=name))
    L.append("")
    L.append("## Deck themes")
    L.append("")
    L.append("| Id | Cards it counts [how] | Relics |")
    L.append("|---|---|---|")
    L.extend(
        f'| {tid} | {label.replace("|","/")} | {", ".join(rel)} |'
        for tid, label, rel in theme_rows
    )
    L.append("")
    L.append("## Loadout lists")
    L.append("")
    L.append(f"x{fmt(A.LOADOUT_MIN)} in every offer for the run's loadout.")
    L.append("")
    L.append("| Loadout | Relics |")
    L.append("|---|---|")
    L.extend(f'| {lab} | {", ".join(rel)} |' for lab, rel in per_loadout)
    L.append("")
    L.append(f"## Never offered")
    L.append("")
    L.append(
        f"{len(fused)} fused relics (only from fusing) and {len(set(ARTIFACTS)&set(RETIRED_ARTIFACTS))} retired relics."
    )
    L.append("")
    return "\n".join(L)


def engine_copycat_lines(A, fmt):
    """The Dueling Engine and Copycat paths, as archetype_relics defines them (another session owns them)."""
    from content import ARTIFACTS

    name = lambda k: ARTIFACTS[k][0] if k in ARTIFACTS else k
    return [
        f"Copycat's first loadout and the Dueling Engine's first loadout play a Deck they cannot edit, so none of the Deck-based weighting applies to them. "
        f'Every relic weighs 1, except: the "appears less often" rarity above; relics for one archetype or for named cards x{fmt(A.FLAT_ARCHETYPE)} (still offered, just rare); '
        f"the shop category picked after a Duel; and the fused relic set boosts (fusion piece x{fmt(A.FUSION_PIECE_BOOST)}, last shadow piece x{fmt(A.LAST_PIECE_BOOST)}). "
        "No Deck themes, loadout lists, shop relic x2, economy, low LP, skipped, pricey or card pool factors. In Tag their half of the shared weights is flat the same way.",
        "",
        "The Dueling Engine's first loadout swaps his whole Deck after every Duel, so relics that edit the Deck or need a set number of cards in it are never offered to him: "
        + ", ".join(sorted(name(k) for k in A.ENGINE_UNUSABLE))
        + ". Relics that change card stock never come up for either of them.",
        "",
        "Deck Assembler and Copycat's Randomizer build their own Decks and use the normal weights. Randomized cards join the archetype lists of the relics they fit (their names and archetype codes), like real cards.",
    ]


def formatted(text):
    """The document as the repository keeps it: Markdown goes through Prettier (docs/STYLE_GUIDE.md), so a generated
    doc must too, or --check would call the committed one out of date. Unformatted when Prettier is not installed.
    """
    import subprocess

    node = ROOT / "runtime/ai/node.exe"
    prettier = ROOT / "node_modules/prettier/bin/prettier.cjs"
    if not (node.exists() and prettier.exists()):
        return text
    out = subprocess.run(
        [str(node), str(prettier), "--stdin-filepath", str(OUT)],
        input=text,
        capture_output=True,
        text=True,
        encoding="utf8",
        cwd=ROOT,
    )
    return out.stdout if out.returncode == 0 and out.stdout else text


def main():
    text = formatted(build() + "\n")
    if "--check" in sys.argv:
        old = OUT.read_text(encoding="utf8") if OUT.exists() else ""
        if old.replace("\r\n", "\n") != text:
            print(
                "docs/RELIC-WEIGHTS.md is out of date: run python -B tools/relic_weights_doc.py"
            )
            sys.exit(1)
        print("docs/RELIC-WEIGHTS.md is current.")
        return
    OUT.write_text(text, encoding="utf8", newline="\n")
    print("Wrote", OUT)


if __name__ == "__main__":
    main()
