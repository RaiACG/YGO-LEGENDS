"""Dec 22: leaving a Draft room before its first duel (android/web/draft-ui.js leaveEarly, seatState, accept). A player
other than the host leaves the lobby with "Leave room" (the seat opens again); during the first draft the "Leave the
room?" window keeps their seat for the reconnect time, the others see "Away · m:ss" on that seat, and if the player
does not come back the others are told who closed the room. "Leave and reconnect later", "Cancel room" and
"Draft Duels" already have their own entries.

After this, run tools/i18n/build_bundles.py (the release build does). Existing translations are never overwritten.
Re-running changes nothing.
usage: add_dec22_draft_reconnect_terms.py [root]   (root defaults to the repository)"""

import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from safe_write import (
    write_text,
)  # a plain write fails while a scanner maps the file (Errno 22)

LANGS = ("de", "es", "fr", "it", "pt", "ja", "ko", "zh", "zh-tw", "ar", "tr", "id")
# English: (de, es, fr, it, pt, ja, ko, zh, zh-tw, ar, tr, id), kind
TERMS = {
    "Leave room": (
        (
            "Raum verlassen",
            "Salir de la sala",
            "Quitter le salon",
            "Lascia la stanza",
            "Sair da sala",
            "ルームを退出",
            "방 나가기",
            "离开房间",
            "離開房間",
            "مغادرة الغرفة",
            "Odadan çık",
            "Keluar dari ruang",
        ),
        "exact",
    ),
    "Leave the room?": (
        (
            "Raum verlassen?",
            "¿Salir de la sala?",
            "Quitter le salon ?",
            "Lasciare la stanza?",
            "Sair da sala?",
            "ルームを退出しますか？",
            "방을 나가시겠습니까?",
            "要离开房间吗？",
            "要離開房間嗎？",
            "هل تريد مغادرة الغرفة؟",
            "Odadan çıkılsın mı?",
            "Keluar dari ruang?",
        ),
        "exact",
    ),
    "Your seat is kept for {0} minutes. Reopen Draft Duels to come back to it; if you don't, the room closes for everyone.": (
        (
            "Dein Platz bleibt {0} Minuten für dich frei. Öffne Draft-Duelle erneut, um zurückzukehren; sonst wird der Raum für alle geschlossen.",
            "Tu puesto se guarda durante {0} minutos. Vuelve a abrir Duelos de Draft para regresar; si no, la sala se cierra para todos.",
            "Ta place est gardée pendant {0} minutes. Rouvre Duels Draft pour la reprendre ; sinon, le salon se ferme pour tout le monde.",
            "Il tuo posto resta tuo per {0} minuti. Riapri Duelli Draft per tornarci; altrimenti la stanza si chiude per tutti.",
            "Seu lugar fica guardado por {0} minutos. Abra os Duelos de Draft de novo para voltar; se não voltar, a sala fecha para todos.",
            "あなたの席は{0}分間確保されます。ドラフトデュエルを開き直すと戻れます。戻らなければ、ルームは全員に対して閉じられます。",
            "자리는 {0}분 동안 유지됩니다. 드래프트 듀얼을 다시 열면 돌아올 수 있습니다. 돌아오지 않으면 모두의 방이 닫힙니다.",
            "你的座位会保留 {0} 分钟。重新打开轮抽决斗即可回来；否则房间将为所有人关闭。",
            "你的座位會保留 {0} 分鐘。重新開啟輪抽決鬥即可回來；否則房間將為所有人關閉。",
            "يُحتفظ بمقعدك لمدة {0} دقائق. أعد فتح مبارزات الاختيار للعودة إليه؛ وإلا ستُغلق الغرفة للجميع.",
            "Yerin {0} dakika boyunca senin için tutulur. Geri dönmek için Draft Düelloları'nı yeniden aç; dönmezsen oda herkes için kapanır.",
            "Kursimu disimpan selama {0} menit. Buka kembali Duel Draft untuk kembali; jika tidak, ruang ditutup untuk semua orang.",
        ),
        "pattern",
    ),
    "Away · {0}:{1}": (
        (
            "Abwesend · {0}:{1}",
            "Ausente · {0}:{1}",
            "Absent · {0}:{1}",
            "Assente · {0}:{1}",
            "Ausente · {0}:{1}",
            "離席中 · {0}:{1}",
            "자리 비움 · {0}:{1}",
            "离开中 · {0}:{1}",
            "離開中 · {0}:{1}",
            "غائب · {0}:{1}",
            "Uzakta · {0}:{1}",
            "Pergi · {0}:{1}",
        ),
        "pattern",
    ),
    "{0} did not come back in time, so the room closed.": (
        (
            "{0} ist nicht rechtzeitig zurückgekehrt, daher wurde der Raum geschlossen.",
            "{0} no volvió a tiempo, así que la sala se cerró.",
            "{0} n'est pas revenu à temps, le salon a donc été fermé.",
            "{0} non è tornato in tempo, quindi la stanza è stata chiusa.",
            "{0} não voltou a tempo, então a sala foi fechada.",
            "{0}が時間内に戻らなかったため、ルームは閉じられました。",
            "{0}님이 제시간에 돌아오지 않아 방이 닫혔습니다.",
            "{0} 没有及时回来，因此房间已关闭。",
            "{0} 沒有及時回來，因此房間已關閉。",
            "لم يعد {0} في الوقت المحدد، لذا أُغلقت الغرفة.",
            "{0} zamanında geri dönmedi, bu yüzden oda kapandı.",
            "{0} tidak kembali tepat waktu, jadi ruang ditutup.",
        ),
        "pattern",
    ),
}
CTX = "Dec 22: draft-ui.js, leaving a Draft room before its first duel (seat kept for the reconnect time)"


def main(base=ROOT):
    added = {}
    for index, lang in enumerate(LANGS):
        path = base / f"assets/data/i18n/ui/{lang}.json"
        table = json.loads(path.read_text(encoding="utf8"))
        fresh = {
            key: values[index] for key, (values, _) in TERMS.items() if key not in table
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
        rows.append({"group": "ui", "en": key, "kind": TERMS[key][1], "ctx": CTX})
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
