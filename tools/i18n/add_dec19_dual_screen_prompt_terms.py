"""Dec 19: Dual screens start off everywhere (user). A device with a built-in second panel asks once on the main menu
whether to turn them on (android/web/mobile.js askDualScreens); "Not now", "Turn on" and "Dual screens" are already
translated. Settings and Display follow each language's own tab names.

After this, run tools/i18n/build_bundles.py (the release build does). Existing translations are never overwritten.
Re-running changes nothing.
usage: add_dec19_dual_screen_prompt_terms.py [root]   (root defaults to the repository)
"""

import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from safe_write import (
    write_text,
)  # a plain write fails while a scanner maps the file (Errno 22)

LANGS = ("de", "es", "fr", "it", "pt", "ja", "ko", "zh", "zh-tw", "ar", "tr")
# English: (de, es, fr, it, pt, ja, ko, zh, zh-tw, ar, tr)
TERMS = {
    "This device has a second screen. Turn on dual screens to see card details, your run and the duel on it?": (
        "Dieses Gerät hat einen zweiten Bildschirm. Zwei Bildschirme einschalten, um dort Kartendetails, deinen Durchlauf und das Duell zu sehen?",
        "Este dispositivo tiene una segunda pantalla. ¿Activar Dos pantallas para ver en ella los detalles de las cartas, tu partida y el duelo?",
        "Cet appareil a un second écran. Activer Deux écrans pour y voir les détails des cartes, votre partie et le duel ?",
        "Questo dispositivo ha un secondo schermo. Attivare Due schermi per vedere lì i dettagli delle carte, la tua partita e il Duello?",
        "Este aparelho tem uma segunda tela. Ativar Duas telas para ver nela os detalhes dos cards, sua jornada e o duelo?",
        "この端末にはもう一つの画面があります。デュアルスクリーンをオンにして、カードの詳細、ラン、デュエルをそちらに表示しますか？",
        "이 기기에는 두 번째 화면이 있습니다. 듀얼 스크린을 켜서 카드 정보, 런, 듀얼을 그 화면에 표시할까요?",
        "此设备有第二块屏幕。要开启双屏，在上面显示卡片详情、你的冒险和决斗吗？",
        "此裝置有第二個螢幕。要啟用雙螢幕，在上面顯示卡片詳情、你的冒險和決鬥嗎？",
        "لهذا الجهاز شاشة ثانية. هل تريد تشغيل شاشتين لعرض تفاصيل البطاقات وجولتك والمبارزة عليها؟",
        "Bu cihazın ikinci bir ekranı var. Kart ayrıntılarını, serüvenini ve düelloyu orada görmek için Çift ekranı açmak ister misin?",
    ),
    "You can change this any time in Settings › Display.": (
        "Du kannst das jederzeit unter Einstellungen › Anzeige ändern.",
        "Puedes cambiarlo cuando quieras en Ajustes › Pantalla.",
        "Vous pouvez le modifier à tout moment dans Paramètres › Affichage.",
        "Puoi cambiarlo in qualsiasi momento in Impostazioni › Schermo.",
        "Você pode mudar isso a qualquer momento em Configurações › Tela.",
        "これはいつでも 設定 › 表示 で変更できます。",
        "설정 › 화면에서 언제든지 바꿀 수 있습니다.",
        "你可以随时在 设置 › 显示 中更改。",
        "你可以隨時在 設定 › 顯示 中變更。",
        "يمكنك تغيير ذلك في أي وقت من الإعدادات › عرض.",
        "Bunu istediğin zaman Ayarlar › Görünüm bölümünden değiştirebilirsin.",
    ),
    "Dual screens on.": (
        "Zwei Bildschirme eingeschaltet.",
        "Dos pantallas activadas.",
        "Deux écrans activés.",
        "Due schermi attivati.",
        "Duas telas ativadas.",
        "デュアルスクリーンをオンにしました。",
        "듀얼 스크린을 켰습니다.",
        "已开启双屏。",
        "已啟用雙螢幕。",
        "تم تشغيل الشاشتين.",
        "Çift ekran açıldı.",
    ),
}
CTX = "Dec 19 (dual screens start off): one-time main menu question on devices with a built-in second screen"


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
        rows.append({"group": "ui", "en": key, "kind": "exact", "ctx": CTX})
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
