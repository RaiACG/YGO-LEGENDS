"""Dev note for Germ Infection (user, 2026-12-23, flag ddde71cf): the English "each of its Standby Phases" is unclear about
whose Standby Phase. The game follows the Japanese text (自分スタンバイフェイズ): the ATK drops in the Standby Phases of
Germ Infection's controller only. Adds the row to data/card-dev-notes.json in all 12 languages; never overwrites a note.
"""

import json
import runpy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
runpy.run_path(str(ROOT / "tools/safe_write.py"))["install"]()
NOTE = {
    "name": "Germ Infection",
    "en": "(Dev note: the ATK only drops in the Standby Phases of this card's controller, as in the Japanese text, not in the opponent's)",
    "de": "(Entwickler-Hinweis: Die ATK sinkt nur in den Standby Phasen des Spielers, der diese Karte kontrolliert, wie im japanischen Text, nicht in denen des Gegners.)",
    "es": "(Nota del desarrollador: el ATK solo baja en las Standby Phases del jugador que controla esta carta, como en el texto japonés, no en las del adversario.)",
    "fr": "(Note du développeur : l'ATK ne baisse que pendant les Standby Phases du joueur qui contrôle cette carte, comme dans le texte japonais, pas pendant celles de l'adversaire.)",
    "it": "(Nota dello sviluppatore: l'ATK diminuisce solo nelle Standby Phase del giocatore che controlla questa carta, come nel testo giapponese, non in quelle dell'avversario.)",
    "pt": "(Nota do desenvolvedor: o ATK só diminui nas Standby Phases do jogador que controla este card, como no texto japonês, não nas do oponente.)",
    "ja": "（開発者メモ：日本語のテキスト通り、攻撃力が下がるのはこのカードのコントローラーのスタンバイフェイズだけで、相手のスタンバイフェイズでは下がりません）",
    "ko": "(개발자 노트: 일본어 텍스트대로, 공격력은 이 카드의 컨트롤러의 스탠바이 페이즈에만 내려가며, 상대의 스탠바이 페이즈에는 내려가지 않습니다.)",
    "zh": "（开发者注：和日文文本一样，攻击力只在这张卡的控制者的准备阶段下降，对方的准备阶段不会下降）",
    "zh-tw": "（開發者注：和日文文本一樣，攻擊力只在這張卡的控制者的準備階段下降，對方的準備階段不會下降）",
    "ar": "(ملاحظة المطوّر: تنخفض نقاط الهجوم فقط في مراحل الاستعداد الخاصة بمن يتحكم في هذه البطاقة، كما في النص الياباني، وليس في مراحل الخصم)",
    "tr": "(Geliştirici notu: ATK, Japonca metindeki gibi yalnızca bu kartı kontrol eden oyuncunun Standby Phase'lerinde düşer, rakibinkilerde düşmez)",
    "id": "(Catatan dev: ATK hanya turun di Standby Phase pengendali kartu ini, sesuai teks Jepang, bukan di Standby Phase lawan)",
}


def main():
    path = ROOT / "assets/data/card-dev-notes.json"
    raw = path.read_bytes().decode("utf-8-sig")
    data = json.loads(raw)
    data["cards"].setdefault("24668830", NOTE)
    out = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    if "\r\n" in raw:
        out = out.replace("\n", "\r\n")
    path.write_bytes(out.encode("utf-8"))


if __name__ == "__main__":
    main()
