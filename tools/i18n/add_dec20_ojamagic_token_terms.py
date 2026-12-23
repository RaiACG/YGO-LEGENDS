"""The Ojamagic curse's own Ojama Tokens (190000060, amplified 190000061; data/custom-tokens.json; TricMagic on Discord,
2026-12-20): Ojama Trio's token said it deals 300 damage "when it is destroyed", while the curse's deal 500 (1000
amplified) each time one leaves the field. Their name (each language's official Ojama Token name, 29843092) and text go
into data/i18n/cards/<lang>.json for the 11 languages, and into the cards table of android/web/i18n/<lang>.json, so a
rebuild is not needed. The curse names are the ones data/i18n/ui/<lang>.json uses ("Ojamagic"). Only adds missing
entries: an existing one is never replaced. Each file is written back in its own layout (compact, or indented with LF
or CRLF).

add(raw, bundle) gives a file's new bytes, so the same change can be applied to another copy of the file (a commit).
"""

import json, runpy, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OFFICIAL = "29843092"
TOKENS = {"190000060": "500", "190000061": "1000"}
# {N} is the damage. Japanese and Traditional Chinese write it in full-width digits, like the curse text.
TEXT = {
    "de": "Als Spezialbeschwörung durch den Effekt des Fluchs „Ojamagie“ beschworen. Diese Spielmarke kann nicht als Tribut für eine Tributbeschwörung verwendet werden. Jedes Mal, wenn diese Spielmarke das Spielfeld verlässt, erhält ihr Beherrscher {N} Schaden.",
    "es": 'Invocada de Modo Especial con el efecto de la maldición "Ojamagia". Esta Ficha no puede ser usada como Sacrificio para una Invocación por Sacrificio. Cada vez que esta Ficha deja el Campo, su controlador recibe {N} puntos de daño.',
    "fr": 'Invoqué Spécialement avec l\'effet de la malédiction "Ojamagie". Ce Jeton ne peut pas être Sacrifié pour une Invocation Sacrifice. Chaque fois que ce Jeton quitte le Terrain, son contrôleur reçoit {N} points de dommages.',
    "it": "Evocato Specialmente con l'effetto della maledizione \"Ojamagia\". Questo Segna-Mostro non può essere offerto come Tributo per un'Evocazione tramite Tributo. Ogni volta che questo Segna-Mostro lascia il Terreno, il suo controllore subisce {N} danni.",
    "pt": 'Invocada por Invocação-Especial com o efeito da maldição "Ojamagia". Esta Ficha não pode ser oferecida como Tributo para uma Invocação-Tributo. Cada vez que esta Ficha sair do campo, seu controlador sofre {N} de dano.',
    "ja": "呪い「おジャマジック」の効果で特殊召喚される。\nこのトークンはアドバンス召喚のためにはリリースできない。\nこのトークンがフィールドから離れる度に、このトークンのコントローラーは{N}ダメージを受ける。",
    "ko": '저주 "방해꾼 매직"의 효과로 특수 소환된다. 이 토큰은 어드밴스 소환을 위해서는 릴리스할 수 없다. 이 토큰이 필드에서 벗어날 때마다, 이 토큰의 컨트롤러는 {N} 포인트 데미지를 받는다.',
    "zh": "由诅咒「扰乱魔法」的效果特殊召唤。这个衍生物不能用于上级召唤的解放。每次这个衍生物离开场上，这个衍生物的控制者受到{N}点伤害。",
    "zh-tw": "由詛咒「擾亂魔法」的效果特殊召喚。此衍生物無法為升級召喚而解放。每次此衍生物離開場上時，其控制者受到{N}傷害。",
    "tr": '"Ojabüyü" lanetinin efektiyle Özel Çağrılır. Bu Simge, Feda Çağırması için Feda olarak kullanılamaz. Bu Simge sahadan her ayrıldığında, kontrolcüsü {N} hasar alır.',
    "ar": 'تم استدعاؤه بشكل خاص بتأثير اللعنة "أوجاماجيك". لا يمكن التضحية بهذا الرمز من أجل استدعاء بالتضحية. في كل مرة يغادر فيها هذا الرمز الملعب، يتلقى المتحكم به {N} ضرر.',
}
FULL_WIDTH = ("ja", "zh-tw")
ARABIC_NAME = "رمز أوجاما"  # the curse text's own word for the token; Arabic has no 29843092 entry


def layout(raw, table):
    """The json.dumps arguments and line ending that give back this file byte for byte."""
    for kwargs in (dict(separators=(",", ":")), dict(indent=1), dict()):
        text = json.dumps(table, ensure_ascii=False, **kwargs)
        for newline, tail in (("\n", ""), ("\n", "\n"), ("\r\n", ""), ("\r\n", "\n")):
            if (text + tail).replace("\n", newline).encode("utf8") == raw:
                return kwargs, newline, tail
    raise SystemExit("unknown layout, nothing written")


def entries(lang, cards):
    name = cards[OFFICIAL][0] if OFFICIAL in cards else ARABIC_NAME
    out = {}
    for cid, damage in TOKENS.items():
        if lang in FULL_WIDTH:
            damage = damage.translate(
                str.maketrans("0123456789", "０１２３４５６７８９")
            )
        out[cid] = [name, TEXT[lang].replace("{N}", damage), []]
    return out


def add(lang, raw, bundle=False):
    """New bytes for one file (data/i18n/cards/<lang>.json, or android/web/i18n/<lang>.json when bundle), or None."""
    data = json.loads(raw.decode("utf8"))
    cards = data["cards"] if bundle else data
    new = {k: v for k, v in entries(lang, cards).items() if k not in cards}
    if not new:
        return None
    kwargs, newline, tail = layout(raw, data)
    cards.update(new)
    return (
        (json.dumps(data, ensure_ascii=False, **kwargs) + tail)
        .replace("\n", newline)
        .encode("utf8")
    )


def main():
    runpy.run_path(str(ROOT / "tools/safe_write.py"))["install"]()
    for lang in TEXT:
        for path, bundle in (
            (ROOT / f"assets/data/i18n/cards/{lang}.json", False),
            (ROOT / f"android/web/i18n/{lang}.json", True),
        ):
            out = add(lang, path.read_bytes(), bundle)
            if out is not None:
                path.write_bytes(out)
                print(lang, path.relative_to(ROOT).as_posix())


if __name__ == "__main__":
    sys.exit(main())
