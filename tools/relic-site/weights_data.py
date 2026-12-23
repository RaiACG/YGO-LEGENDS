"""Run by tools/build_relic_site.py with a live build's unpacked campaign files: prints the weight facts of every relic
(relic_weights_doc.DETAILS), the categories players can pick and the doc's "How weights work" text, as JSON.

  python weights_data.py <folder holding game/ and data/>
"""

import json
import sys
from pathlib import Path

live = Path(sys.argv[1])
# Since the reorganize the modules are in game/<folder>/ (game_path); a build from before it keeps them flat.
if (live / "game" / "game_path.py").is_file():
    sys.path.insert(0, str(live / "game"))
    import game_path  # noqa: E402

    game_path.install()
else:
    sys.path.insert(0, str(live))
sys.path.insert(1, str(Path(__file__).resolve().parents[1]))
import relic_weights_doc as W  # noqa: E402
import shop_rewards as S  # noqa: E402

text = W.build()
out = dict(W.DETAILS)
retired = set(getattr(S, "RETIRED_THEMES", {}))
import character_variants  # noqa: E402
from content import CHARACTERS, PLAYABLE_IDS  # noqa: E402

out["characters"] = [
    [
        i,
        c["name"],
        [character_variants.loadout_name(c, v) or f"Loadout {v + 1}" for v in range(2 if c.get("alternate") else 1)],
        [c.get("starting_relic") or "", (c.get("alternate") or {}).get("starting_relic") or ""],
    ]
    for i, c in ((i, CHARACTERS[i]) for i in PLAYABLE_IDS)
]
out["pickable"] = {k: v for k, v in S.LABELS.items() if k not in retired and k in S.CATEGORY_RELICS}
how = text.split("## How weights work", 1)[1].split("\n## ", 1)[0]
out["how"] = "## How weights work" + how
sys.stdout.reconfigure(encoding="utf-8")
print(json.dumps(out, ensure_ascii=False))
