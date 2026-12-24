"""The Dec 24 relic picks (game/relics/relics_dec24.py; user, 2026-12-24) in the 12 game languages: X-Ray Glasses, Send in
the Clowns, Safety Net, Clown Party, Bloodletting, Mystery Party and Pot of Biblical Greed (names, texts, shadow relic
halves), the 8 relic texts that now give their card (relics_dec24.CARD_GIFTS) and the X-Ray shop strings; and the second set
(relics_dec24b.py): the weak-monster, Fusion and other relics and the Deal with the Devil shop message. Translations in
dec24_relic_terms.json and dec24b_relic_terms.json ({lang: {English: text}}). Never overwrites an existing translation. Pass a folder to write into
another copy of data/i18n."""

import json
import runpy
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
runpy.run_path(str(ROOT / "tools/safe_write.py"))["install"]()
LANGS = ["ar", "de", "es", "fr", "id", "it", "ja", "ko", "pt", "tr", "zh", "zh-tw"]
# Each terms file and the catalog context of its relic strings.
SETS = {
    "dec24_relic_terms.json": "relic (relics_dec24)",
    "dec24b_relic_terms.json": "relic (relics_dec24b)",
}
TERMS = {lang: {} for lang in LANGS}
CONTEXT = {}
for name, context in SETS.items():
    part = json.loads(Path(__file__).with_name(name).read_text(encoding="utf-8"))
    for lang in LANGS:
        TERMS[lang].update(part[lang])
    CONTEXT.update(dict.fromkeys(part["de"], context))
# The strings the X-Ray Glasses window shows; every other one is relic text.
UI = {
    "X-RAY",
    "See the cards inside this pack",
    "X-Ray · {0}",
    "This pack holds exactly these cards. Buying it gives you these {0} cards.",
    "Buy shadow relics one at a time.",  # Deal with the Devil (campaign_expansion.buy_many)
}


def main(base=ROOT / "assets/data/i18n"):
    base = Path(base)
    keys = list(TERMS["de"])
    for lang in LANGS:
        assert set(TERMS[lang]) == set(keys), lang
        path = base / f"ui/{lang}.json"
        table = json.loads(path.read_text(encoding="utf-8-sig"))
        added = {en: local for en, local in TERMS[lang].items() if en not in table}
        if added:
            table.update(added)
            path.write_text(
                json.dumps(table, ensure_ascii=False, indent=1) + "\n",
                encoding="utf8",
                newline="\n",
            )
    path = base / "catalog.json"
    rows = json.loads(path.read_text(encoding="utf-8-sig"))
    have = {(r["group"], r["en"]) for r in rows}
    new = [
        {
            "group": "ui" if en in UI else "relic",
            "en": en,
            "kind": "pattern" if "{0}" in en else "exact",
            "ctx": "shop" if en in UI else CONTEXT[en],
        }
        for en in keys
        if ("ui" if en in UI else "relic", en) not in have
    ]
    if new:
        path.write_text(
            json.dumps(rows + new, ensure_ascii=False, indent=1) + "\n",
            encoding="utf8",
            newline="\n",
        )


if __name__ == "__main__":
    main(*sys.argv[1:])
