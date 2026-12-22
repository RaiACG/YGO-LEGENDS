"""Blindfold, the boss curse of 2026-12-21 (the user's own idea, Discord Dec 19): its name, base and amplified texts, and
the duel log lines for a monster summoned while you see it face-down ("Opponent Normal Summons a monster."), in every
language. The log lines follow each language's "Opponent ... Summons {0}." pattern.

Writes data/i18n/ui/<lang>.json, data/i18n/catalog.json and the built android/web/i18n/<lang>.json bundles (their "ui"
table). Existing translations are never overwritten; re-running changes nothing. The apply_* functions take and return
file text, so the same change can be made to another copy of a file."""

import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))

LANGS = ("de", "es", "fr", "it", "pt", "ja", "ko", "zh", "zh-tw", "tr", "ar")
BASE = (
    "Each monster your opponent controls has a 50% chance to be shown to you as a face-down card, until it declares an "
    "attack or activates its effect."
)
AMP = (
    "Monsters your opponent controls are shown to you as face-down cards, until they declare an attack or activate "
    "their effects."
)
TERMS = {
    "Blindfold": (
        "Augenbinde",
        "Venda",
        "Bandeau",
        "Benda",
        "Venda",
        "目隠し",
        "눈가리개",
        "蒙眼",
        "蒙眼",
        "Göz Bağı",
        "عصابة العينين",
    ),
    BASE: (
        "Jedes Monster, das dein Gegner kontrolliert, wird dir mit einer Wahrscheinlichkeit von 50 % als verdeckte Karte angezeigt, bis es einen Angriff deklariert oder seinen Effekt aktiviert.",
        "Cada monstruo que controla tu adversario tiene un 50% de probabilidad de mostrarse ante ti como una carta boca abajo, hasta que declare un ataque o active su efecto.",
        "Chaque monstre contrôlé par votre adversaire a 50 % de chances de vous être montré comme une carte face verso, jusqu'à ce qu'il déclare une attaque ou active son effet.",
        "Ogni mostro controllato dal tuo avversario ha il 50% di probabilità di esserti mostrato come una carta coperta, finché non dichiara un attacco o attiva il suo effetto.",
        "Cada monstro que seu oponente controla tem 50% de chance de ser mostrado a você como um card com a face para baixo, até declarar um ataque ou ativar seu efeito.",
        "相手フィールドのモンスターはそれぞれ50%の確率で、攻撃宣言するか効果を発動するまで、自分には裏側表示のカードとして表示される。",
        "상대가 컨트롤하는 몬스터는 각각 50% 확률로, 공격 선언하거나 효과를 발동할 때까지 자신에게 뒷면 표시 카드로 보인다.",
        "对手场上的怪兽各有50%的概率，在宣言攻击或发动效果之前，对自己显示为里侧表示的卡。",
        "對手場上的怪獸各有50%的機率，在宣言攻擊或發動效果之前，對自己顯示為裡側表示的卡。",
        "Rakibinin kontrol ettiği her canavar, bir saldırı ilan edene veya efektini etkinleştirene kadar, %50 ihtimalle sana yüzü kapalı bir kart olarak gösterilir.",
        "لكل وحش يتحكم به خصمك فرصة 50% ليظهر لك كبطاقة مقلوبة، حتى يعلن هجومًا أو يفعّل تأثيره.",
    ),
    AMP: (
        "Monster, die dein Gegner kontrolliert, werden dir als verdeckte Karten angezeigt, bis sie einen Angriff deklarieren oder ihre Effekte aktivieren.",
        "Los monstruos que controla tu adversario se muestran ante ti como cartas boca abajo, hasta que declaren un ataque o activen sus efectos.",
        "Les monstres contrôlés par votre adversaire vous sont montrés comme des cartes face verso, jusqu'à ce qu'ils déclarent une attaque ou activent leurs effets.",
        "I mostri controllati dal tuo avversario ti vengono mostrati come carte coperte, finché non dichiarano un attacco o attivano i loro effetti.",
        "Os monstros que seu oponente controla são mostrados a você como cards com a face para baixo, até declararem um ataque ou ativarem seus efeitos.",
        "相手フィールドのモンスターは、攻撃宣言するか効果を発動するまで、自分には裏側表示のカードとして表示される。",
        "상대가 컨트롤하는 몬스터는, 공격 선언하거나 효과를 발동할 때까지 자신에게 뒷면 표시 카드로 보인다.",
        "对手场上的怪兽在宣言攻击或发动效果之前，对自己显示为里侧表示的卡。",
        "對手場上的怪獸在宣言攻擊或發動效果之前，對自己顯示為裡側表示的卡。",
        "Rakibinin kontrol ettiği canavarlar, bir saldırı ilan edene veya efektlerini etkinleştirene kadar sana yüzü kapalı kartlar olarak gösterilir.",
        "تظهر لك الوحوش التي يتحكم بها خصمك كبطاقات مقلوبة، حتى تعلن هجومًا أو تفعّل تأثيراتها.",
    ),
    "Opponent Normal Summons a monster.": (
        "Gegner beschwört ein Monster als Normalbeschwörung.",
        "El adversario realiza una Invocación Normal de un monstruo.",
        "L'adversaire invoque un monstre par Invocation Normale.",
        "L'avversario evoca un mostro tramite Evocazione Normale.",
        "O oponente invoca um monstro por Invocação-Normal.",
        "相手はモンスターを通常召喚した。",
        "상대가 몬스터를 일반 소환했습니다.",
        "对手通常召唤了怪兽。",
        "對手通常召喚了怪獸。",
        "Rakip bir canavarı Normal Çağırdı.",
        "استدعى الخصم وحشًا استدعاءً عاديًا.",
    ),
    "Opponent Tribute Summons a monster.": (
        "Gegner beschwört ein Monster als Tributbeschwörung.",
        "El adversario realiza una Invocación de Sacrificio de un monstruo.",
        "L'adversaire invoque un monstre par Invocation Sacrifice.",
        "L'avversario evoca un mostro tramite Evocazione Tributo.",
        "O oponente invoca um monstro por Invocação-Tributo.",
        "相手はモンスターをアドバンス召喚した。",
        "상대가 몬스터를 어드밴스 소환했습니다.",
        "对手上级召唤了怪兽。",
        "對手升級召喚了怪獸。",
        "Rakip bir canavarı Feda Çağırması ile Çağırdı.",
        "استدعى الخصم وحشًا بالتضحية.",
    ),
    "Opponent Special Summons a monster.": (
        "Gegner beschwört ein Monster als Spezialbeschwörung.",
        "El adversario realiza una Invocación Especial de un monstruo.",
        "L'adversaire invoque un monstre par Invocation Spéciale.",
        "L'avversario evoca un mostro tramite Evocazione Speciale.",
        "O oponente invoca um monstro por Invocação-Especial.",
        "相手はモンスターを特殊召喚した。",
        "상대가 몬스터를 특수 소환했습니다.",
        "对手特殊召唤了怪兽。",
        "對手特殊召喚了怪獸。",
        "Rakip bir canavarı Özel Çağırdı.",
        "استدعى الخصم وحشًا استدعاءً خاصًا.",
    ),
    "Opponent Flip Summons a monster.": (
        "Gegner beschwört ein Monster als Flippbeschwörung.",
        "El adversario realiza una Invocación por Volteo de un monstruo.",
        "L'adversaire invoque un monstre par Invocation Flip.",
        "L'avversario evoca un mostro tramite Evocazione di Scoperta.",
        "O oponente invoca um monstro por Invocação-Virar.",
        "相手はモンスターを反転召喚した。",
        "상대가 몬스터를 반전 소환했습니다.",
        "对手反转召唤了怪兽。",
        "對手反轉召喚了怪獸。",
        "Rakip bir canavarı Çevirerek Çağırdı.",
        "استدعى الخصم وحشًا بالقلب.",
    ),
}
CONTEXT = "Blindfold boss curse, added 2026-12-21"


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
        {"group": "curse", "en": k, "kind": "exact", "ctx": CONTEXT} for k in new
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
