"""Relic texts changed for the Discord "Said I'd fix" list of 2026-12-19 (relic group), in every game language, plus their
catalog rows. Never overwrites an existing translation. The English keys are read from the relic modules.
 #2  Chaos Orb, Four Elements, Cyclone Crown: "ATK" becomes "ATK/DEF" (each language's own ATK/DEF wording, as Maelstrom's).
 #40 Heavenly Court: The Sanctuary in the Sky is activated from the Deck instead of placed.
Pass a folder to write into another copy of data/i18n."""

import json, re, runpy, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
runpy.run_path(str(ROOT / "tools/safe_write.py"))["install"]()
import relic_fusions, relics_dec9

LANGS = ["de", "es", "fr", "it", "ja", "ko", "pt", "zh", "zh-tw", "ar", "tr"]
# ATK -> ATK/DEF, first occurrence, per language (the wording each one uses for Maelstrom's "400 ATK/DEF").
ATK_DEF = {
    "de": (" ATK", " ATK/DEF"),
    "es": (" ATK", " ATK/DEF"),
    "fr": (" ATK", " ATK/DEF"),
    "it": (" ATK", " ATK/DEF"),
    "pt": ("de ATK", "de ATK/DEF"),
    "ja": ("攻撃力は", "攻撃力・守備力は"),
    "ko": ("공격력은", "공격력 / 수비력은"),
    "zh": ("攻击力上升", "攻击力·守备力上升"),
    "zh-tw": ("攻擊力上升", "攻擊力·守備力上升"),
    "ar": ("هجوم", "هجوم/دفاع"),
    "tr": ("SLD", "SLD/SVN"),
}
# #40 Heavenly Court: "Place it face-up in your Field Zone." -> "Activate it from your Deck." (user's call, Dec 19).
PLACE = "Place it face-up in your Field Zone."
ACTIVATE = {
    "de": ("Lege es offen in deine Spielfeldzone.", "Aktiviere es aus deinem Deck."),
    "es": ("colócalo boca arriba en tu Zona de Campo.", "actívalo desde tu Deck."),
    "fr": (
        "placez-le face recto dans votre Zone Terrain.",
        "activez-le depuis votre Deck.",
    ),
    "it": ("mettilo scoperto nella tua Zona Terreno.", "attivalo dal tuo Deck."),
    "ja": (
        "それを自分のフィールドゾーンに表側表示で置く。",
        "それをデッキから発動する。",
    ),
    "ko": ("그것을 자신의 필드 존에 앞면 표시로 놓는다.", "그것을 덱에서 발동한다."),
    "pt": (
        "coloque-o com a face para cima na sua Zona de Campo.",
        "ative-o a partir do seu Deck.",
    ),
    "zh": ("把那张在自己的场地区域表侧表示放置。", "把那张从卡组发动。"),
    "zh-tw": ("把那張在自己的場地區域正面表示放置。", "把那張從牌組發動。"),
    "ar": ("ضعه مكشوفًا في منطقة الميدان الخاصة بك.", "فعّله من مجموعتك."),
    "tr": ("Onu Alan Bölgene açık olarak yerleştir.", "Onu Destenden etkinleştir."),
}


def text(rows, key):
    return next(t for k, _, t, *_ in rows if k == key)


def main(base=ROOT / "assets/data/i18n"):
    base = Path(base)
    atk = [
        text(relic_fusions.FUSED, "chaos_orb"),
        text(relic_fusions.FUSED, "four_elements"),
        text(relics_dec9.FUSED, "cyclone_crown"),
    ]
    court = text(relics_dec9.FUSED, "heavenly_court")
    pairs = [(t, t.replace("ATK/DEF", "ATK", 1), ATK_DEF) for t in atk]
    pairs.append(
        (court, court.replace("Activate it from your Deck.", PLACE, 1), ACTIVATE)
    )
    added = []
    for lang in LANGS:
        path = base / f"ui/{lang}.json"
        table = json.loads(path.read_text(encoding="utf-8-sig"))
        changed = False
        for new, old, swap in pairs:
            if new in table or old not in table:
                continue
            a, b = swap[lang]
            assert a in table[old], (lang, old)
            table[new] = table[old].replace(a, b, 1)
            changed = True
            added.append((lang, new[:30]))
        if changed:
            path.write_text(
                json.dumps(table, ensure_ascii=False, indent=1) + "\n",
                encoding="utf8",
                newline="\n",
            )
    path = base / "catalog.json"
    rows = json.loads(path.read_text(encoding="utf-8-sig"))
    have = {(r["group"], r["en"]) for r in rows}
    keys = {
        "chaos_orb": atk[0],
        "four_elements": atk[1],
        "cyclone_crown": atk[2],
        "heavenly_court": court,
    }
    new_rows = [
        {
            "group": "relic",
            "en": re.sub(r"\s+", " ", t).strip(),
            "kind": "exact",
            "ctx": f"relic effect ({k})",
        }
        for k, t in keys.items()
        if ("relic", re.sub(r"\s+", " ", t).strip()) not in have
    ]
    if new_rows:
        rows += new_rows
        path.write_text(
            json.dumps(rows, ensure_ascii=False, indent=1) + "\n",
            encoding="utf8",
            newline="\n",
        )
    print(f"{len(added)} translations, {len(new_rows)} catalog rows")


if __name__ == "__main__":
    main(*sys.argv[1:])
