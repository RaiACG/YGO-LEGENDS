"""Bottomless Purse keeps Champion Trophy's shadow relic picks, up to 3 per boss (user, 2026-12-21): its new text and the
pick window's "Bottomless Purse: choose 1 more, or skip it." in every language. The text extends the old translations of
the purse's coin sentence and of Champion Trophy's "second shadow relic" sentence.

Writes data/i18n/ui/<lang>.json, data/i18n/catalog.json and the built android/web/i18n/<lang>.json bundles (their "ui"
table). Existing translations are never overwritten; re-running changes nothing. The apply_* functions take and return
file text, so the same change can be made to another copy of a file."""

import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))

LANGS = ("de", "es", "fr", "it", "pt", "ja", "ko", "zh", "zh-tw", "tr", "ar")
PURSE = (
    "Earn 80 additional coins after each victory, and 80 more after each boss victory. You can select up to 3 shadow "
    "relics after each boss fight."
)
LABEL = "Bottomless Purse: choose 1 more, or skip it."
TERMS = {
    PURSE: (
        "Du erhältst nach jedem Sieg 80 zusätzliche Münzen und nach jedem Boss-Sieg weitere 80. Nach jedem Boss-Kampf kannst du bis zu 3 Schattenrelikte wählen.",
        "Gana 80 monedas adicionales después de cada victoria, y 80 más después de cada victoria contra un jefe. Después de cada combate contra un jefe, puedes elegir hasta 3 reliquias de las sombras.",
        "Gagnez 80 pièces supplémentaires après chaque victoire, et 80 de plus après chaque victoire contre un boss. Après chaque combat contre un boss, vous pouvez choisir jusqu'à 3 reliques de l'ombre.",
        "Guadagni 80 monete aggiuntive dopo ogni vittoria, e altre 80 dopo ogni vittoria contro un Boss. Dopo ogni scontro contro un Boss, puoi scegliere fino a 3 reliquie dell'ombra.",
        "Ganhe 80 moedas adicionais após cada vitória, e mais 80 após cada vitória contra chefe. Após cada luta contra chefe, você pode escolher até 3 relíquias das sombras.",
        "勝利するたびに追加で80コインを得て、ボスに勝利した場合はさらに80コインを得る。ボス戦の後、影のレリックを3つまで選択できる。",
        "승리할 때마다 코인을 80 추가로 얻고, 보스에게 승리할 때마다 80을 더 얻는다. 보스전 후에, 그림자 유물을 3개까지 고를 수 있다.",
        "每次胜利后额外获得80金币，每次战胜首领后再额外获得80金币。每次首领战后，最多可以选择3个暗影遗物。",
        "每次勝利後額外獲得80金幣，每次戰勝首領後再額外獲得80金幣。每次首領戰後，最多可以選擇3個暗影遺物。",
        "Her zaferden sonra fazladan 80 altın, her patron zaferinden sonra 80 altın daha kazanın. Her patron savaşından sonra en fazla 3 gölge yadigâr seçebilirsiniz.",
        "احصل على 80 قطعة نقدية إضافية بعد كل انتصار، و80 عملة إضافية بعد كل انتصار للزعيم. يمكنك اختيار ما يصل إلى 3 من آثار الظل بعد كل قتال رئيس.",
    ),
    LABEL: (
        "Bodenloser Beutel: Wähle 1 weiteres oder überspringe es.",
        "Bolsa Sin Fondo: elige 1 más o sáltalo.",
        "Bourse sans Fond : choisissez-en 1 de plus, ou passez.",
        "Borsa Senza Fondo: scegline 1 in più, oppure salta.",
        "Bolsa Sem Fundo: escolha mais 1 ou pule.",
        "底なしの財布：もう1つ選ぶか、スキップできます。",
        "바닥 없는 지갑: 1개를 더 고르거나 건너뛰세요.",
        "无底钱袋：再选择1个，或跳过。",
        "無底錢袋：再選擇1個，或跳過。",
        "Dipsiz Kese: 1 tane daha seç veya atla.",
        "محفظة بلا قاع: اختر واحدة أخرى، أو قم بتخطيها.",
    ),
}
CONTEXT = "Bottomless Purse shadow relic picks, added 2026-12-21"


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
        {"group": "relic", "en": k, "kind": "exact", "ctx": CONTEXT} for k in new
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
