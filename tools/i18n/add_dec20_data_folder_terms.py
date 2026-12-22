"""Dec 20: Settings > Devices & App > Game data folder in the Windows app (launcher build 12; itch.io, AiSho: the game's
files filled C:). The launcher's own windows (folder picker, confirmation) stay English like its other notices.

After this, run tools/i18n/build_bundles.py (the release build does). Existing translations are never overwritten.
Re-running changes nothing.
usage: add_dec20_data_folder_terms.py [root]   (root defaults to the repository)"""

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
    "Game data folder": (
        "Spieldatenordner",
        "Carpeta de datos del juego",
        "Dossier des données du jeu",
        "Cartella dei dati di gioco",
        "Pasta de dados do jogo",
        "ゲームデータのフォルダー",
        "게임 데이터 폴더",
        "游戏数据文件夹",
        "遊戲資料資料夾",
        "مجلد بيانات اللعبة",
        "Oyun verisi klasörü",
    ),
    "Game files, updates and browser data. Your saves stay in Documents.": (
        "Spieldateien, Updates und Browserdaten. Deine Spielstände bleiben in Dokumente.",
        "Archivos del juego, actualizaciones y datos del navegador. Tus partidas guardadas se quedan en Documentos.",
        "Fichiers du jeu, mises à jour et données du navigateur. Vos sauvegardes restent dans Documents.",
        "File di gioco, aggiornamenti e dati del browser. I tuoi salvataggi restano in Documenti.",
        "Arquivos do jogo, atualizações e dados do navegador. Seus saves ficam em Documentos.",
        "ゲームファイル、アップデート、ブラウザーのデータです。セーブデータはドキュメントに残ります。",
        "게임 파일, 업데이트, 브라우저 데이터입니다. 세이브는 문서 폴더에 그대로 있습니다.",
        "游戏文件、更新和浏览器数据。你的存档仍保存在“文档”中。",
        "遊戲檔案、更新和瀏覽器資料。你的存檔仍保存在「文件」中。",
        "ملفات اللعبة والتحديثات وبيانات المتصفح. تبقى ملفات الحفظ في المستندات.",
        "Oyun dosyaları, güncellemeler ve tarayıcı verileri. Kayıtların Belgeler klasöründe kalır.",
    ),
    "Move game data…": (
        "Spieldaten verschieben…",
        "Mover datos del juego…",
        "Déplacer les données du jeu…",
        "Sposta i dati di gioco…",
        "Mover dados do jogo…",
        "ゲームデータを移動…",
        "게임 데이터 이동…",
        "移动游戏数据…",
        "移動遊戲資料…",
        "نقل بيانات اللعبة…",
        "Oyun verilerini taşı…",
    ),
    "Use default folder": (
        "Standardordner verwenden",
        "Usar la carpeta predeterminada",
        "Utiliser le dossier par défaut",
        "Usa la cartella predefinita",
        "Usar pasta padrão",
        "既定のフォルダーを使う",
        "기본 폴더 사용",
        "使用默认文件夹",
        "使用預設資料夾",
        "استخدام المجلد الافتراضي",
        "Varsayılan klasörü kullan",
    ),
    "Could not move the game data. Try again later.": (
        "Die Spieldaten konnten nicht verschoben werden. Versuche es später erneut.",
        "No se pudieron mover los datos del juego. Inténtalo más tarde.",
        "Impossible de déplacer les données du jeu. Réessayez plus tard.",
        "Impossibile spostare i dati di gioco. Riprova più tardi.",
        "Não foi possível mover os dados do jogo. Tente novamente mais tarde.",
        "ゲームデータを移動できませんでした。後でもう一度お試しください。",
        "게임 데이터를 옮기지 못했습니다. 나중에 다시 시도하세요.",
        "无法移动游戏数据。请稍后再试。",
        "無法移動遊戲資料。請稍後再試。",
        "تعذر نقل بيانات اللعبة. حاول مرة أخرى لاحقًا.",
        "Oyun verileri taşınamadı. Daha sonra tekrar dene.",
    ),
}
CTX = "Dec 20 (Windows app, launcher build 12): Settings > Devices & App > Game data folder"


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
