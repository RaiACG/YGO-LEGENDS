"""A greyed Activate names a curse or relic that may be stopping the card (TheLarvi on Discord, 2026-12-19: Dark Magic
Curtain under the No Specials Allowed curse; user: "Fair point"): activation-reasons.js ACTIVATION_REASONS.suspects in
every language. Each translation is the old generic line followed by the "It may be stopped by {0}." sentence.

Writes data/i18n/ui/<lang>.json, data/i18n/catalog.json and the built android/web/i18n/<lang>.json bundles (their "ui"
table). Existing translations are never overwritten; re-running changes nothing. The apply_* functions take and return
file text, so the same change can be made to another copy of a file."""

import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))

LANGS = ("de", "es", "fr", "it", "pt", "ja", "ko", "zh", "zh-tw", "tr", "ar")
SUSPECTS = (
    "This card’s activation conditions aren’t met right now. It may be stopped by {0}."
)
TERMS = {
    SUSPECTS: (
        "Die Aktivierungsbedingungen dieser Karte sind gerade nicht erfüllt. Möglicherweise wird sie durch {0} verhindert.",
        "Las condiciones de activación de esta carta no se cumplen ahora mismo. Puede que {0} lo esté impidiendo.",
        "Les conditions d’activation de cette carte ne sont pas remplies pour le moment. {0} l’en empêche peut-être.",
        "Le condizioni di attivazione di questa carta non sono soddisfatte in questo momento. Potrebbe impedirlo {0}.",
        "As condições de ativação desta carta não foram cumpridas agora. {0} pode estar impedindo.",
        "今はこのカードの発動条件を満たしていません。{0}によって発動できない可能性があります。",
        "지금은 이 카드의 발동 조건을 충족하지 않습니다. {0} 때문에 발동할 수 없을 수 있습니다.",
        "现在不满足这张卡的发动条件。可能是{0}阻止了它。",
        "現在不滿足這張卡的發動條件。可能是{0}阻止了它。",
        "Bu kartın etkinleştirme koşulları şu anda karşılanmıyor. {0} bunu engelliyor olabilir.",
        "شروط تفعيل هذه البطاقة غير مستوفاة في الوقت الحالي. قد يكون {0} هو ما يمنعها.",
    ),
}
CONTEXT = "activation-reasons.js"


def fresh(table, lang):
    i = LANGS.index(lang)
    return {k: v[i] for k, v in TERMS.items() if k not in table}


def apply_ui(text, lang):
    table = json.loads(text)
    new = fresh(table, lang)
    if not new:
        return text
    table.update(new)
    return json.dumps(table, ensure_ascii=False, indent=1) + "\n"


def apply_bundle(text, lang):
    bundle = json.loads(text)
    new = fresh(bundle["ui"], lang)
    if not new:
        return text
    bundle["ui"].update(new)
    return json.dumps(bundle, ensure_ascii=False, separators=(",", ":"))


def apply_catalog(text):
    rows = json.loads(text)
    known = {r["en"] for r in rows}
    new = [k for k in TERMS if k not in known]
    if not new:
        return text
    rows.extend(
        {"group": "ui", "en": k, "kind": "pattern", "ctx": CONTEXT} for k in new
    )
    return json.dumps(rows, ensure_ascii=False, indent=1) + "\n"


def files():
    """(repo path, transform) for every file this script changes."""
    out = [("assets/data/i18n/catalog.json", apply_catalog)]
    for lang in LANGS:
        out.append((f"assets/data/i18n/ui/{lang}.json", lambda t, l=lang: apply_ui(t, l)))
        out.append(
            (f"android/web/i18n/{lang}.json", lambda t, l=lang: apply_bundle(t, l))
        )
    return out


def main():
    from safe_write import (
        write_text,
    )  # a plain write fails while a scanner maps the file (Errno 22)

    changed = 0
    for rel, transform in files():
        path = ROOT / rel
        before = path.read_text(encoding="utf8")
        after = transform(before)
        if after != before:
            write_text(path, after, encoding="utf8", newline="\n")
            changed += 1
    print("changed", changed, "files")


if __name__ == "__main__":
    main()
