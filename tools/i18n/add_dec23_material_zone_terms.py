"""Dec 23b: the material-sum window (Ritual Summons such as Contract with the Abyss) names the zones its candidates are
in, so GY materials allowed by Ritual Archive or Corpse Ritual no longer read "from your hand or field" (flag ded0a094;
sumMaterialsText in android/web/src/duel/selection-feedback.js).

After this, run tools/i18n/build_bundles.py (the release build does). Existing translations are never overwritten.
Re-running changes nothing.
usage: add_dec23_material_zone_terms.py [root]   (root defaults to the repository)"""

import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from safe_write import (
    write_text,
)  # a plain write fails while a scanner maps the file (Errno 22)

LANGS = ("de", "es", "fr", "it", "pt", "ja", "ko", "zh", "zh-tw", "ar", "tr", "id")
# English: (de, es, fr, it, pt, ja, ko, zh, zh-tw, ar, tr, id)
TERMS = {
    "Choose materials from your GY. Required total: {0}{1}.": (
        "Wähle Material von deinem Friedhof. Benötigte Summe: {0}{1}.",
        "Elige materiales de tu Cementerio. Total necesario: {0}{1}.",
        "Choisissez des Matériels depuis votre Cimetière. Total requis : {0}{1}.",
        "Scegli i materiali dal tuo Cimitero. Totale richiesto: {0}{1}.",
        "Escolha matérias do seu Cemitério. Total necessário: {0}{1}.",
        "墓地から素材を選んでください。必要な合計：{0}{1}。",
        "묘지에서 소재를 고르세요. 필요한 합계: {0}{1}.",
        "从墓地选择素材。所需合计：{0}{1}。",
        "從墓地選擇素材。所需合計：{0}{1}。",
        "اختر المواد من مقبرتك. الإجمالي المطلوب: {0}{1}.",
        "Mezarlığından malzeme seç. Gerekli toplam: {0}{1}.",
        "Pilih bahan dari GY-mu. Total yang diperlukan: {0}{1}.",
    ),
    "Choose materials from your hand or GY. Required total: {0}{1}.": (
        "Wähle Material von deiner Hand oder deinem Friedhof. Benötigte Summe: {0}{1}.",
        "Elige materiales de tu mano o Cementerio. Total necesario: {0}{1}.",
        "Choisissez des Matériels depuis votre main ou Cimetière. Total requis : {0}{1}.",
        "Scegli i materiali dalla tua mano o dal Cimitero. Totale richiesto: {0}{1}.",
        "Escolha matérias da sua mão ou do Cemitério. Total necessário: {0}{1}.",
        "手札か墓地から素材を選んでください。必要な合計：{0}{1}。",
        "패나 묘지에서 소재를 고르세요. 필요한 합계: {0}{1}.",
        "从手卡或墓地选择素材。所需合计：{0}{1}。",
        "從手牌或墓地選擇素材。所需合計：{0}{1}。",
        "اختر المواد من يدك أو مقبرتك. الإجمالي المطلوب: {0}{1}.",
        "Elinden veya Mezarlığından malzeme seç. Gerekli toplam: {0}{1}.",
        "Pilih bahan dari tangan atau GY-mu. Total yang diperlukan: {0}{1}.",
    ),
    "Choose materials from your field or GY. Required total: {0}{1}.": (
        "Wähle Material von deinem Spielfeld oder Friedhof. Benötigte Summe: {0}{1}.",
        "Elige materiales de tu Campo o Cementerio. Total necesario: {0}{1}.",
        "Choisissez des Matériels depuis votre Terrain ou Cimetière. Total requis : {0}{1}.",
        "Scegli i materiali dal tuo Terreno o dal Cimitero. Totale richiesto: {0}{1}.",
        "Escolha matérias do seu campo ou do Cemitério. Total necessário: {0}{1}.",
        "フィールドか墓地から素材を選んでください。必要な合計：{0}{1}。",
        "필드나 묘지에서 소재를 고르세요. 필요한 합계: {0}{1}.",
        "从场上或墓地选择素材。所需合计：{0}{1}。",
        "從場上或墓地選擇素材。所需合計：{0}{1}。",
        "اختر المواد من مجالك أو مقبرتك. الإجمالي المطلوب: {0}{1}.",
        "Sahandan veya Mezarlığından malzeme seç. Gerekli toplam: {0}{1}.",
        "Pilih bahan dari lapangan atau GY-mu. Total yang diperlukan: {0}{1}.",
    ),
    "Choose materials from your hand, field or GY. Required total: {0}{1}.": (
        "Wähle Material von deiner Hand, deinem Spielfeld oder Friedhof. Benötigte Summe: {0}{1}.",
        "Elige materiales de tu mano, Campo o Cementerio. Total necesario: {0}{1}.",
        "Choisissez des Matériels depuis votre main, Terrain ou Cimetière. Total requis : {0}{1}.",
        "Scegli i materiali dalla tua mano, dal Terreno o dal Cimitero. Totale richiesto: {0}{1}.",
        "Escolha matérias da sua mão, do campo ou do Cemitério. Total necessário: {0}{1}.",
        "手札・フィールド・墓地から素材を選んでください。必要な合計：{0}{1}。",
        "패, 필드, 묘지에서 소재를 고르세요. 필요한 합계: {0}{1}.",
        "从手卡、场上或墓地选择素材。所需合计：{0}{1}。",
        "從手牌、場上或墓地選擇素材。所需合計：{0}{1}。",
        "اختر المواد من يدك أو مجالك أو مقبرتك. الإجمالي المطلوب: {0}{1}.",
        "Elinden, sahandan veya Mezarlığından malzeme seç. Gerekli toplam: {0}{1}.",
        "Pilih bahan dari tangan, lapangan, atau GY-mu. Total yang diperlukan: {0}{1}.",
    ),
    "Choose materials. Required total: {0}{1}.": (
        "Wähle Material. Benötigte Summe: {0}{1}.",
        "Elige materiales. Total necesario: {0}{1}.",
        "Choisissez des Matériels. Total requis : {0}{1}.",
        "Scegli i materiali. Totale richiesto: {0}{1}.",
        "Escolha matérias. Total necessário: {0}{1}.",
        "素材を選んでください。必要な合計：{0}{1}。",
        "소재를 고르세요. 필요한 합계: {0}{1}.",
        "选择素材。所需合计：{0}{1}。",
        "選擇素材。所需合計：{0}{1}。",
        "اختر المواد. الإجمالي المطلوب: {0}{1}.",
        "Malzeme seç. Gerekli toplam: {0}{1}.",
        "Pilih bahan. Total yang diperlukan: {0}{1}.",
    ),
}
CTX = "Dec 23b: Ritual material window, names the zones the materials can come from"


def main(base=ROOT):
    added = {}
    for index, lang in enumerate(LANGS):
        path = base / f"assets/data/i18n/ui/{lang}.json"
        table = json.loads(path.read_text(encoding="utf8"))
        fresh = {
            key: values[index] for key, values in TERMS.items() if key not in table
        }
        if fresh:
            table.update(fresh)
            write_text(
                path,
                json.dumps(table, ensure_ascii=False, indent=1) + "\n",
                encoding="utf8",
                newline="\n",
            )
        added[lang] = len(fresh)
    catalog_path = base / "assets/data/i18n/catalog.json"
    rows = json.loads(catalog_path.read_text(encoding="utf8"))
    known = {r["en"] for r in rows}
    fresh = [key for key in TERMS if key not in known]
    for key in fresh:
        rows.append({"group": "ui", "en": key, "kind": "pattern", "ctx": CTX})
    if fresh:
        write_text(
            catalog_path,
            json.dumps(rows, ensure_ascii=False, indent=1) + "\n",
            encoding="utf8",
            newline="\n",
        )
    print("added", added, "catalog rows", len(fresh))


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT)
