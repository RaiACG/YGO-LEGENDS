"""Eternal Garden counts only non-Token Plants (user, 2026-12-22): the Dandelion Token it makes is a Plant, so it healed
and replaced itself each time it was destroyed. Copies each language's existing translation of the old text to the new
English key with "non-Token" added at the same place, and adds the catalog row. Never overwrites a translation.
Pass a folder to write into another copy of data/i18n."""

import json, runpy, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
runpy.run_path(str(ROOT / "tools/safe_write.py"))["install"]()

TAIL = ' you control is destroyed: Gain LP equal to the ATK it had on the field, then Special Summon 1 "Dandelion Token" (Plant/EARTH/Level 3/ATK 1000/DEF 1000).'
OLD = (
    "Plant monsters you control gain 800 ATK. Each time a face-up Plant monster" + TAIL
)
NEW = (
    "Plant monsters you control gain 800 ATK. Each time a face-up non-Token Plant monster"
    + TAIL
)
EDIT = {  # (old piece of the translation, new piece)
    "de": (
        "wenn ein offenes Pflanze-Monster, das du kontrollierst,",
        "wenn ein offenes Pflanze-Monster, das keine Spielmarke ist und das du kontrollierst,",
    ),
    "es": (
        "un monstruo Planta boca arriba que controles",
        "un monstruo Planta boca arriba que no sea una Ficha que controles",
    ),
    "fr": (
        "un monstre Plante face recto que vous contrôlez",
        "un monstre Plante face recto autre qu'un Jeton que vous contrôlez",
    ),
    "it": (
        "un mostro Pianta scoperto che controlli",
        "un mostro Pianta scoperto che controlli, eccetto un Segna-Mostro,",
    ),
    "ja": (
        "表側表示の植物族モンスターが",
        "表側表示の植物族モンスター（トークン以外）が",
    ),
    "ko": ("앞면 표시 식물족 몬스터가", "앞면 표시 식물족 몬스터(토큰 이외)가"),
    "pt": (
        "um monstro Planta com a face para cima que você controla",
        "um monstro Planta com a face para cima que não seja uma Ficha que você controla",
    ),
    "zh": ("表侧表示的植物族怪兽被破坏", "表侧表示的植物族怪兽（衍生物以外）被破坏"),
    "zh-tw": ("正面表示的植物族怪獸被破壞", "正面表示的植物族怪獸（衍生物以外）被破壞"),
    "ar": ("وحش نبات مكشوف تتحكم فيه", "وحش نبات مكشوف ليس رمزًا تتحكم فيه"),
    "tr": ("açık bir Bitki canavarı", "Simge olmayan açık bir Bitki canavarı"),
}


def main(base=ROOT / "assets/data/i18n"):
    base = Path(base)
    for lang, (old, new) in EDIT.items():
        path = base / "ui" / f"{lang}.json"
        table = json.loads(path.read_text(encoding="utf-8-sig"))
        if NEW in table or OLD not in table:
            print(lang, "kept" if NEW in table else "no translation")
            continue
        text = table[OLD]
        assert text.count(old) == 1, (lang, old)
        table[NEW] = text.replace(old, new)
        path.write_text(
            json.dumps(table, ensure_ascii=False, indent=1) + "\n",
            encoding="utf8",
            newline="\n",
        )
    path = base / "catalog.json"
    rows = json.loads(path.read_text(encoding="utf-8-sig"))
    if not any(r["en"] == NEW for r in rows):
        rows.append(
            {
                "group": "relic",
                "en": NEW,
                "kind": "exact",
                "ctx": "relic effect (eternal_garden)",
            }
        )
        path.write_text(
            json.dumps(rows, ensure_ascii=False, indent=1) + "\n",
            encoding="utf8",
            newline="\n",
        )
    print("Eternal Garden non-Token text: done")


if __name__ == "__main__":
    main(*sys.argv[1:])
