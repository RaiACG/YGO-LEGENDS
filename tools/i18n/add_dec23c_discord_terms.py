"""Dec 23c Discord promises: Reset to default per Settings tab (mobile.js settings-reset, src/ui/settings-reset.js) and
the "Sell this relic?" question before a relic is sold (mobile.js sell-relic, tag-ui.js), in all 12 languages.

After this, run tools/i18n/build_bundles.py (the release build does). Existing translations are never overwritten.
Re-running changes nothing.
usage: add_dec23c_discord_terms.py [root]   (root defaults to the repository)"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from safe_write import (
    write_text,
)  # a plain write fails while a scanner maps the file (Errno 22)

LANGS = ("de", "es", "fr", "it", "pt", "ja", "ko", "zh", "zh-tw", "ar", "tr", "id")
# English: (de, es, fr, it, pt, ja, ko, zh, zh-tw, ar, tr, id)
TERMS = {
    "Reset to default?": (
        "Auf Standard zurücksetzen?",
        "¿Restablecer valores predeterminados?",
        "Rétablir les valeurs par défaut ?",
        "Ripristinare i valori predefiniti?",
        "Restaurar o padrão?",
        "初期設定に戻しますか？",
        "기본값으로 되돌릴까요?",
        "恢复默认设置？",
        "恢復預設設定？",
        "استعادة الإعدادات الافتراضية؟",
        "Varsayılana sıfırlansın mı?",
        "Kembalikan ke bawaan?",
    ),
    "Put the settings on this tab back to their defaults? Your other settings stay as they are.": (
        "Die Einstellungen auf diesem Tab auf ihre Standardwerte zurücksetzen? Deine anderen Einstellungen bleiben, wie sie sind.",
        "¿Devolver los ajustes de esta pestaña a sus valores predeterminados? Tus demás ajustes se quedan como están.",
        "Remettre les réglages de cet onglet à leurs valeurs par défaut ? Tes autres réglages restent tels quels.",
        "Riportare le impostazioni di questa scheda ai valori predefiniti? Le altre impostazioni restano come sono.",
        "Voltar as configurações desta aba ao padrão? Suas outras configurações continuam como estão.",
        "このタブの設定を初期設定に戻しますか？ ほかの設定はそのままです。",
        "이 탭의 설정을 기본값으로 되돌릴까요? 다른 설정은 그대로 유지됩니다.",
        "将此标签页的设置恢复为默认值？你的其他设置保持不变。",
        "將此分頁的設定恢復為預設值？你的其他設定保持不變。",
        "إعادة إعدادات هذا التبويب إلى قيمها الافتراضية؟ تبقى إعداداتك الأخرى كما هي.",
        "Bu sekmedeki ayarlar varsayılanlarına döndürülsün mü? Diğer ayarların olduğu gibi kalır.",
        "Kembalikan pengaturan di tab ini ke bawaan? Pengaturanmu yang lain tetap seperti semula.",
    ),
    "Settings reset to default.": (
        "Einstellungen auf Standard zurückgesetzt.",
        "Ajustes restablecidos a los valores predeterminados.",
        "Réglages rétablis par défaut.",
        "Impostazioni ripristinate ai valori predefiniti.",
        "Configurações restauradas para o padrão.",
        "設定を初期設定に戻しました。",
        "설정을 기본값으로 되돌렸습니다.",
        "设置已恢复为默认值。",
        "設定已恢復為預設值。",
        "أُعيدت الإعدادات إلى القيم الافتراضية.",
        "Ayarlar varsayılana sıfırlandı.",
        "Pengaturan dikembalikan ke bawaan.",
    ),
    "Sell this relic?": (
        "Dieses Relikt verkaufen?",
        "¿Vender esta reliquia?",
        "Vendre cette relique ?",
        "Vendere questa reliquia?",
        "Vender esta relíquia?",
        "このレリックを売りますか？",
        "이 유물을 판매할까요?",
        "出售这件遗物？",
        "出售這件遺物？",
        "بيع هذا الأثر؟",
        "Bu yadigâr satılsın mı?",
        "Jual relik ini?",
    ),
    "Sell {0} for {1} coins?": (
        "{0} für {1} Münzen verkaufen?",
        "¿Vender {0} por {1} monedas?",
        "Vendre {0} pour {1} pièces ?",
        "Vendere {0} per {1} monete?",
        "Vender {0} por {1} moedas?",
        "{0}を{1}コインで売りますか？",
        "{0}을(를) {1}코인에 판매할까요?",
        "以{1}金币出售{0}？",
        "以{1}金幣出售{0}？",
        "بيع {0} مقابل {1} عملة؟",
        "{0}, {1} altına satılsın mı?",
        "Jual {0} seharga {1} Koin?",
    ),
    "Sell": (
        "Verkaufen",
        "Vender",
        "Vendre",
        "Vendi",
        "Vender",
        "売る",
        "판매",
        "出售",
        "出售",
        "بيع",
        "Sat",
        "Jual",
    ),
}
CTX = "Dec 23c: Settings › Reset to default per tab, and the question before selling a relic (mobile.js, tag-ui.js)"


def main(base=ROOT):
    for values in TERMS.values():
        assert len(values) == len(LANGS)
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
        kind = "pattern" if "{0}" in key else "exact"
        rows.append({"group": "ui", "en": key, "kind": kind, "ctx": CTX})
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
