"""The relic site's weight calculator (user, Dec 23): runs the game's own shop relic code (archetype_relics.shop_sample,
the same call campaign_expansion.restock makes) many times for a chosen duelist, loadout, shop category, owned relics and
Deck, and counts how often each relic is offered. Loaded by the site's worker.js under Pyodide with the live game's files;
tools/build_relic_site.py also runs it under desktop Python to check it.

The offer weights and the Deck theme chances only depend on the run, so they are worked out once per calculation and
reused for every simulated shop (same results, many times faster); the random parts (theme rolls, slots) run each time.
"""

import json
import random
from collections import Counter

import archetype_relics as A
import approved_relics as ar
import campaign as g
import campaign_expansion  # noqa: F401  (adds new_run, shop_relic_pool, amount)
import shop_rewards as S
from content import ARTIFACTS


def _card_ids(text: str):
    """A decklist: .ydk passcodes, or one card per line as "3 Name", "3x Name", "Name x3" or "Name"."""
    by_name = {c["name"].casefold(): c["id"] for c in g.CARDS}
    ids, unknown = [], []
    for raw in str(text or "").splitlines():
        line = raw.strip()
        if not line or line.startswith(("#", "!", "//")):
            continue
        if line.isdigit():
            cid = int(line)
            (ids.append(cid) if cid in g.BY_ID else unknown.append(line))
            continue
        n, name = 1, line
        head, _, rest = line.partition(" ")
        if head.lower().rstrip("x").isdigit() and rest:
            n, name = int(head.lower().rstrip("x")), rest.strip()
        else:
            body, _, tail = line.rpartition(" ")
            if body and tail.lower().lstrip("x").isdigit() and tail.lower().startswith("x"):
                n, name = int(tail.lower().lstrip("x")), body.strip()
        cid = by_name.get(name.casefold())
        if cid is None:
            unknown.append(name)
        else:
            ids += [cid] * max(1, min(n, 3))
    return ids, unknown


def _run(spec):
    # The calculator has no save: every duelist and loadout counts as unlocked while the run is made.
    import storage
    from content import PLAYABLE_IDS

    real = storage.profile
    base = real()
    storage.profile = lambda *a, **k: dict(base, unlocked=list(PLAYABLE_IDS), variants_unlocked=True)
    try:
        run = g.new_run(int(spec["character"]), random.Random(0), variant=int(spec.get("variant", 0)))
    finally:
        storage.profile = real
    run["artifacts"] = [k for k in spec.get("owned", []) if k in ARTIFACTS]
    ids, unknown = _card_ids(spec.get("deck", ""))
    if ids:
        run["pool"] = ids
        run["selected"] = list(range(len(ids)))
    run["round"] = max(1, int(spec.get("round", 4)))
    run["gold"] = max(0, int(spec.get("coins", 300)))
    run["bias"] = spec.get("category", "")
    return run, unknown


def odds(spec_json: str) -> str:
    spec = json.loads(spec_json)
    run, unknown = _run(spec)
    available = g.shop_relic_pool(run)
    category = spec.get("category", "")
    favored = S.category_tiers(category) if category else {}
    count = min(
        3
        + g.amount(run, "extra_artifact")
        + 2 * ar.copies(run, "cursed_rusted_compass")
        + 3 * ar.copies(run, "grand_bazaar"),
        len(available),
    )
    modifier = max(0, 1 - g.amount(run, "discount") / 100)
    prices = {a: ar.price(run, "artifact", max(1, round(ARTIFACTS[a][1] * modifier))) for a in available}
    weights = A.offer_weights(list(available), run, favored, S.CATEGORY_RELIC_BOOST, prices, shop=True)
    themes = A.team_theme_chances(run)
    real_w, real_t = A.offer_weights, A.team_theme_chances
    A.offer_weights = lambda *a, **k: weights
    A.team_theme_chances = lambda *a, **k: themes
    n = max(100, min(int(spec.get("shops", 2000)), 20000))
    seen = Counter()
    try:
        rng = random.Random(int(spec.get("seed", 1)))
        for _ in range(n):
            for a in A.shop_sample(list(available), count, run, rng, favored, S.CATEGORY_RELIC_BOOST, prices):
                seen[a] += 1
    finally:
        A.offer_weights, A.team_theme_chances = real_w, real_t
    return json.dumps(
        dict(
            shops=n,
            slots=count,
            unknown=unknown[:20],
            deck=len(run.get("selected") or []),
            relics=[
                dict(key=k, chance=seen[k] / n, base=round(weights[k][0], 4), boost=round(weights[k][1], 4))
                for k in available
            ],
            themes=[
                dict(members=sorted(t[1]), chance=round(t[0], 4))
                for gid, t in sorted(themes.items(), key=lambda x: -x[1][0])
                if t[0] > 0
            ],
        )
    )
