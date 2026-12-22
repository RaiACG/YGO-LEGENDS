"""Relics that added cards "to your starting hand" (or "at the start of each Duel ... to your hand") now do it once per Duel,
during either player's Standby Phase, when the Deck holds a card for them (user, 2026-12-21: "check if the player has a
target or not before activating (like the other ones that do now)"), as the field relics of Dec 19
(add_dec19_standby_relic_terms.py). The one-card relics whose card a Draft Deck may not hold (Metal Coating, LEVEL UP,
Gadget Stronghold, Necrovalley Throne, Grandmaster's Scroll) say "from your Deck" and add 1 copy to the card pool when
acquired (user: "rework to 'from your deck' but also make it add 1 metalmorph to your collection").

Every game language gets the new text by replacing the old sentence of its existing translation (the sentence at the same
place, found by the sentence ends of that language) with the new one built from the templates below, plus catalog rows.
Never overwrites an existing translation; a language without a translation of the old text keeps falling back to English.
Run with --source to also rewrite the English in the relic modules (once). --dry prints the replaced sentences only.
Pass a folder to write into another copy of data/i18n."""

import json, re, runpy, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
runpy.run_path(str(ROOT / "tools/safe_write.py"))["install"]()
LANGS = ["de", "es", "fr", "it", "ja", "ko", "pt", "zh", "zh-tw", "ar", "tr"]
N = lambda s: re.sub(r"\s+", " ", s).strip()

E = "Once per Duel, during either player's Standby Phase, if you have "
IF = {  # "Once per Duel, during either player's Standby Phase, if you have {X} in your Deck: "
    "de": "Einmal pro Duell, während der Standby Phase eines beliebigen Spielers, falls sich {X} in deinem Deck befindet: ",
    "es": "Una vez por Duelo, durante la Standby Phase de cualquier jugador, si tienes {X} en tu Deck: ",
    "fr": "Une fois par Duel, durant la Standby Phase de n'importe quel joueur, si vous avez {X} dans votre Deck : ",
    "it": "Una volta per Duello, durante la Standby Phase di qualsiasi giocatore, se hai {X} nel tuo Deck: ",
    "ja": "デュエル中に1度、お互いのスタンバイフェイズに、自分のデッキに{X}がある場合、",
    "ko": "듀얼 중에 1번, 서로의 스탠바이 페이즈에, 자신의 덱에 {X}{KO} 있을 경우, ",
    "pt": "Uma vez por Duelo, durante a Fase de Apoio de qualquer jogador, se você tiver {X} no seu Deck: ",
    "zh": "每场决斗1次，双方的准备阶段，自己卡组有{X}的场合，",
    "zh-tw": "每場決鬥1次，雙方的準備階段，自己牌組有{X}的場合，",
    "ar": "مرة واحدة في كل مبارزة، أثناء مرحلة الاستعداد لأي لاعب، إذا كان لديك {X} في مجموعتك: ",
    "tr": "Düello başına bir kez, herhangi bir oyuncunun Bekleme Aşaması sırasında, Destende {X} varsa: ",
}
ONE = {
    "de": "Füge diese Karte deiner Hand hinzu.",
    "es": "añade esa carta a tu mano.",
    "fr": "ajoutez cette carte à votre main.",
    "it": "aggiungi quella carta alla tua mano.",
    "ja": "それを手札に加える。",
    "ko": "그것을 패에 넣는다.",
    "pt": "adicione esse card à sua mão.",
    "zh": "把那张卡加入手卡。",
    "zh-tw": "把那張卡加入手牌。",
    "ar": "أضف تلك البطاقة إلى يدك.",
    "tr": "O kartı eline ekle.",
}
RANDOM1 = {
    "de": "Füge zufällig 1 davon deiner Hand hinzu.",
    "es": "añade 1 al azar a tu mano.",
    "fr": "ajoutez-en 1 au hasard à votre main.",
    "it": "aggiungine 1 a caso alla tua mano.",
    "ja": "その中からランダムに1枚を手札に加える。",
    "ko": "그 중에서 무작위로 1장을 패에 넣는다.",
    "pt": "adicione 1 deles aleatoriamente à sua mão.",
    "zh": "从中随机把1张加入手卡。",
    "zh-tw": "從中隨機把1張加入手牌。",
    "ar": "أضف 1 منها عشوائيًا إلى يدك.",
    "tr": "Rastgele 1 tanesini eline ekle.",
}
RANDOM3 = {
    "de": "Füge zufällig bis zu 3 davon deiner Hand hinzu.",
    "es": "añade hasta 3 al azar a tu mano.",
    "fr": "ajoutez-en jusqu'à 3 au hasard à votre main.",
    "it": "aggiungine fino a 3 a caso alla tua mano.",
    "ja": "その中からランダムに3枚まで手札に加える。",
    "ko": "그 중에서 무작위로 3장까지 패에 넣는다.",
    "pt": "adicione até 3 deles aleatoriamente à sua mão.",
    "zh": "从中随机把最多3张加入手卡。",
    "zh-tw": "從中隨機把最多3張加入手牌。",
    "ar": "أضف ما يصل إلى 3 منها عشوائيًا إلى يدك.",
    "tr": "Rastgele en fazla 3 tanesini eline ekle.",
}
POOL = {  # 'When acquired, add 1 {X} to your card pool.' (Final Hour's existing translations)
    "de": "Wenn dieses Relikt erworben wird: Füge deinem Kartenvorrat 1 {X} hinzu.",
    "es": "Cuando obtengas esta reliquia, añade 1 {X} a tu reserva de cartas.",
    "fr": "Lorsque cette relique est obtenue: ajoutez 1 {X} à votre réserve de cartes.",
    "it": "Quando viene ottenuta, aggiungi 1 {X} alla tua riserva di carte.",
    "ja": "入手時、{X}1枚を自分のカードプールに加える。",
    "ko": "이 유물을 얻었을 때, {X} 1장을 자신의 카드 풀에 넣는다.",
    "pt": "Quando for adquirida, adicione 1 {X} ao seu acervo de cards.",
    "zh": "获得这个遗物时，把1张{X}加入自己的卡池。",
    "zh-tw": "獲得這個遺物時，把1張{X}加入自己的卡池。",
    "ar": "عند الحصول عليها، قم بإضافة 1 {X} إلى مجموعة البطاقات الخاصة بك.",
    "tr": "Edinildiğinde, kart havuzuna 1 {X} ekle.",
}


def names(*v):
    return dict(zip(LANGS, v))


CARD = {
    "Final Countdown": names(
        "„Letzter Countdown“",
        '"Cuenta Atrás Final"',
        '"Compte à Rebours Final"',
        '"Conto alla Rovescia"',
        "「終焉のカウントダウン」",
        "「종언의 카운트 다운」",
        '"Contagem Final"',
        "「终焉的倒计时」",
        "「終焉的倒數計時」",
        '"العد التنازلي النهائي"',
        '"Son Geri Sayım"',
    ),
    "Level Up!": names(
        "„Aufgestiegen!“",
        '"¡Nivel Arriba!"',
        '"Montée de Niveau !"',
        '"Livello Superiore!"',
        "「レベルアップ！」",
        "「레벨 업!」",
        '"Subida de Nível!"',
        "「等级上升！」",
        "「等級上升！」",
        '"المستوى الأعلى!"',
        '"Seviye Atla!"',
    ),
    "Stronghold the Moving Fortress": names(
        "„Stronghold, die mobile Festung“",
        '"Bastión, la Fortaleza Móvil"',
        '"Fortin, la Forteresse Ambulante"',
        '"Roccaforte della Fortezza Movente"',
        "「機動砦 ストロング・ホールド」",
        "「기동요새 스트롱 홀드」",
        '"Bastião, a Fortaleza Móvel"',
        "「机动城 堡垒」",
        "「機動城 堡壘」",
        '"معقل القلعة المتحركة"',
        '"Hareketli Kale Stronghold"',
    ),
    "Metalmorph": names(
        "„Metallwandler“",
        '"Metalmorph"',
        '"Métalmorphe"',
        '"Metalmorph"',
        "「メタル化・魔法反射装甲」",
        "「메탈화 마법반사장갑」",
        '"Metalmorfo"',
        "「金属化·魔法反射装甲」",
        "「金屬化・魔法反射裝甲」",
        '"التشكل المعدني"',
        '"Metalmorf"',
    ),
    "Necrovalley": names(
        "„Tal der Toten“",
        '"Necrovalle"',
        '"Vallée Mortuaire"',
        '"Necrovalle"',
        "「王家の眠る谷－ネクロバレー」",
        "「왕가의 골짜기－네크로밸리」",
        '"Necro-Vale"',
        "「王家长眠之谷」",
        "「王家長眠之谷－死靈谷」",
        '"وادي الموتى"',
        '"Nekrovadi"',
    ),
    "Ninjitsu Art of Transformation": names(
        "„Ninjitsu-Kunst der Verwandlung“",
        '"Ninjitsu Arte de la Transformación"',
        '"Art de la Métamorphose Nin-Jitsu"',
        '"Arte della Trasformazione Ninjitsu"',
        "「忍法 変化の術」",
        "「인법 변신술」",
        '"A Arte de Transformação Ninjitsu"',
        "「忍法 变化之术」",
        "「忍法 變化之術」",
        '"فن النينجوتسو التحول"',
        '"Ninjitsu Dönüşüm Sanatı"',
    ),
    "Destiny Board": names(
        "„Schicksalstafel“",
        '"Tablero del Destino"',
        '"Tableau de la Destinée"',
        '"Tavola del Destino"',
        "「ウィジャ盤」",
        '"위저 보드"',
        '"Tábua do Destino"',
        "「通灵盘」",
        "「通靈盤」",
        '"لوحة القدر"',
        '"Kader Tahtası"',
    ),
    "Harpie Lady": names(
        "„Harpyie“",
        '"Dama Arpía"',
        '"Dame Harpie"',
        '"Lady Arpia"',
        "「ハーピィ・レディ」",
        "「해피 레이디」",
        '"Lady Harpia"',
        "「鹰身女郎」",
        "「神鷹女郎」",
        '"ذات المخالب"',
        '"Harpie Leydisi"',
    ),
    "that card": names(
        "jene Karte",
        "esa carta",
        "cette carte",
        "quella carta",
        "そのカード",
        "그 카드",
        "esse card",
        "那张卡",
        "那張卡",
        "تلك البطاقة",
        "o kart",
    ),
    # Groups ("if you have a Field Spell in your Deck"), with the article the sentence needs.
    "a Field Spell": names(
        "ein Spielfeldzauber",
        "una Mágica de Campo",
        "une Magie de Terrain",
        "una Magia Terreno",
        "フィールド魔法",
        "필드 마법",
        "uma Magia de Campo",
        "场地魔法",
        "場地魔法",
        "سحر ميدانية",
        "bir Alan Büyüsü",
    ),
    'a Level 1–4 "LV" monster': names(
        "ein LV-Monster der Stufe 1–4",
        'un monstruo "LV" de Nivel 1–4',
        'un monstre "LV" de Niveau 1–4',
        "un mostro LV di Livello 1–4",
        "レベル1～4の「LV」モンスター",
        "레벨 1–4의 「LV」 몬스터",
        'um monstro "LV" de Nível 1–4',
        "1~4星的「LV」怪兽",
        "1~4星的「LV」怪獸",
        "وحش LV من المستوى 1–4",
        "Seviye 1–4 bir Seviye canavarı",
    ),
    "a Union monster": names(
        "ein Union-Monster",
        "un monstruo de Unión",
        "un monstre Union",
        "un mostro Unione",
        "ユニオンモンスター",
        "유니온 몬스터",
        "um monstro União",
        "同盟怪兽",
        "同盟怪獸",
        "وحش Union",
        "bir Birleşim canavarı",
    ),
    "a Ritual Monster or Ritual Spell": names(
        "ein Ritualmonster oder Ritualzauber",
        "un Monstruo de Ritual o una Mágica de Ritual",
        "un Monstre Rituel ou une Magie Rituelle",
        "un Mostro Rituale o una Magia Rituale",
        "儀式モンスターまたは儀式魔法",
        "의식 몬스터 또는 의식 마법",
        "um Monstro de Ritual ou uma Magia de Ritual",
        "仪式怪兽或仪式魔法",
        "儀式怪獸或儀式魔法",
        "وحش طقسي أو سحر طقوسية",
        "bir Ritüel Canavarı veya Ritüel Büyüsü",
    ),
    "an Equip Spell": names(
        "eine Ausrüstungszauberkarte",
        "una Carta Mágica de Equipo",
        "une Carte Magie d'Équipement",
        "una Carta Magia Equipaggiamento",
        "装備魔法カード",
        "장착 마법 카드",
        "um Card de Magia de Equipamento",
        "装备魔法卡",
        "裝備魔法卡",
        "سحر تجهيز",
        "bir Kuşanma Büyüsü",
    ),
    "a Trap Monster card": names(
        "eine Fallenmonster-Karte",
        "una carta de Monstruo Trampa",
        "une carte Monstre Piège",
        "una carta Mostro Trappola",
        "罠モンスター",
        "함정 몬스터",
        "um card de Monstro-Armadilha",
        "陷阱怪兽卡",
        "陷阱怪獸卡",
        "بطاقة وحش فخ",
        "bir Tuzak Canavarı kartı",
    ),
    "the trio": names(
        "„Sanga des Donners“, „Kazejin“ oder „Suijin“",
        '"Sanga del Trueno", "Kazejin" o "Suijin"',
        "« Sanga du Tonnerre », « Kazejin » ou « Suijin »",
        '"Sanga del Tuono", "Kazejin" o "Suijin"',
        "「雷魔神－サンガ」「風魔神－ヒューガ」「水魔神－スーガ」のいずれか",
        '"번개 마신－썬가", "풍 마신－휴가", "수 마신－스가" 중 어느 것',
        '"Sanga do Trovão", "Kazejin" ou "Suijin"',
        "「雷魔神-桑迦」「风魔神-修迦」「水魔神-斯迦」的其中任意种",
        "「雷魔神－桑卡」「風魔神－胡卡」「水魔神－斯卡」的其中任意種",
        '"سانجا الرعد" أو "كازجين" أو "سويجين"',
        '"Yıldırım Sanga\'sı", "Kazejin" veya "Suijin"',
    ),
}
EN_CARD = {
    "Final Countdown": '"Final Countdown"',
    "Level Up!": '"Level Up!"',
    "Stronghold the Moving Fortress": '"Stronghold the Moving Fortress"',
    "Metalmorph": '"Metalmorph"',
    "Necrovalley": '"Necrovalley"',
    "Ninjitsu Art of Transformation": '"Ninjitsu Art of Transformation"',
    "Destiny Board": '"Destiny Board"',
    "Harpie Lady": '"Harpie Lady"',
}
EN_ACTION = {
    "one": "Add it to your hand.",
    "random1": "Add 1 of them to your hand at random.",
    "random3": "Add up to 3 of them to your hand at random.",
}
ACTION = {"one": ONE, "random1": RANDOM1, "random3": RANDOM3}
TRIO_EN = '"Sanga of the Thunder", "Kazejin" or "Suijin"'
TRIO_ACTION = {
    "de": "Füge je 1 davon von deinem Deck deiner Hand hinzu, außer denen, die sich bereits auf deiner Hand befinden.",
    "es": "añade 1 de cada uno de ellos de tu Deck a tu mano, excepto los que ya estén en tu mano.",
    "fr": "ajoutez-en 1 de chaque depuis votre Deck à votre main, sauf ceux déjà dans votre main.",
    "it": "aggiungine 1 di ciascuno dal tuo Deck alla tua mano, eccetto quelli già nella tua mano.",
    "ja": "それらを1枚ずつデッキから手札に加える（既に手札にあるものは除く）。",
    "ko": "그것들을 1장씩 덱에서 패에 넣는다(이미 패에 있는 카드는 제외).",
    "pt": "adicione 1 de cada um deles do seu Deck à sua mão, exceto os que já estiverem na sua mão.",
    "zh": "从卡组把那些卡各1张加入手卡（已在手卡的除外）。",
    "zh-tw": "從牌組把那些卡各1張加入手牌（已在手牌的除外）。",
    "ar": "أضف 1 من كل منها من مجموعتك إلى يدك، باستثناء أي منها موجود في يدك بالفعل.",
    "tr": "Elinde halihazırda bulunanlar hariç, her birinden 1 tanesini Destenden eline ekle.",
}
GUARDIAN_EN = 'Once per Duel, during either player\'s Standby Phase: Add 1 random "Guardian" monster and its corresponding Equip Spell to your hand.'
GUARDIAN = {
    "de": "Einmal pro Duell, während der Standby Phase eines beliebigen Spielers: Füge deiner Hand ein zufälliges Wächter-Monster und seine zugehörige Ausrüstungszauberkarte hinzu.",
    "es": "Una vez por Duelo, durante la Standby Phase de cualquier jugador: añade a tu mano un monstruo Guardián aleatorio y su Carta Mágica de Equipo correspondiente.",
    "fr": "Une fois par Duel, durant la Standby Phase de n'importe quel joueur : ajoutez à votre main un monstre Gardien aléatoire et sa Carte Magie d'Équipement correspondante.",
    "it": "Una volta per Duello, durante la Standby Phase di qualsiasi giocatore: aggiungi alla tua mano un mostro Guardiano casuale e la sua Carta Magia Equipaggiamento corrispondente.",
    "ja": "デュエル中に1度、お互いのスタンバイフェイズに、ランダムな「ガーディアン」モンスター1体とそれに対応する装備魔法カード1枚を手札に加える。",
    "ko": '듀얼 중에 1번, 서로의 스탠바이 페이즈에, 무작위 "가디언" 몬스터 1장과 그에 대응하는 장착 마법 카드 1장을 패에 넣는다.',
    "pt": "Uma vez por Duelo, durante a Fase de Apoio de qualquer jogador: adicione à sua mão um monstro Guardião aleatório e seu Card de Magia de Equipamento correspondente.",
    "zh": "每场决斗1次，双方的准备阶段，把随机1只「守护者」怪兽和其对应的1张装备魔法卡加入手卡。",
    "zh-tw": "每場決鬥1次，雙方的準備階段，把隨機1隻「守護者」怪獸和其對應的1張裝備魔法卡加入手牌。",
    "ar": "مرة واحدة في كل مبارزة، أثناء مرحلة الاستعداد لأي لاعب: أضف إلى يدك وحشًا حارسًا عشوائيًا وسحر التجهيز المقابلة له.",
    "tr": "Düello başına bir kez, herhangi bir oyuncunun Bekleme Aşaması sırasında: Eline rastgele bir Muhafız canavarı ve ona karşılık gelen Kuşanma Büyüsünü ekle.",
}


def ko_particle(x):
    syl = [ch for ch in x if "가" <= ch <= "힣"]
    if not syl:
        return "이(가)"
    return "이" if (ord(syl[-1]) - 0xAC00) % 28 else "가"


def standby(lang, what, action):
    if lang == "en":
        return E + (EN_CARD.get(what) or what) + " in your Deck: " + EN_ACTION[action]
    x = CARD[what][lang]
    return (
        IF[lang].replace("{X}", x).replace("{KO}", ko_particle(x))
        + ACTION[action][lang]
    )


def pool(lang, what):
    if lang == "en":
        return f"When acquired, add 1 {EN_CARD[what]} to your card pool."
    return POOL[lang].replace("{X}", CARD[what][lang])


def trio(lang):
    if lang == "en":
        return (
            E
            + TRIO_EN
            + " in your Deck: Add 1 of each of them from your Deck to your hand, except any already in your hand."
        )
    x = CARD["the trio"][lang]
    return (
        IF[lang].replace("{X}", x).replace("{KO}", ko_particle(x)) + TRIO_ACTION[lang]
    )


# key: (source file, old English sentence, index of that sentence in the text, new text builder(lang))
S = lambda what, action, card_pool=None: (
    lambda l: (
        (pool(l, card_pool) + (" " if l not in ("ja", "zh", "zh-tw") else ""))
        if card_pool
        else ""
    )
    + standby(l, what, action)
)
FIELD = "Add 1 random Field Spell from your Deck to your starting hand."
EQUIP = (
    "At the start of each Duel, add 1 random Equip Spell from your Deck to your hand."
)
HARPIE = 'Add up to 3 random "Harpie Lady" from your Deck to your starting hand.'
STRONG = 'Add 1 "Stronghold the Moving Fortress" to your starting hand.'
METAL = 'Add 1 "Metalmorph" to your starting hand.'
CHANGES = {
    # data/tuning.json holds Final Hour's text too, and its text wins (content.py).
    "final_hour": (
        ("artifact_expansion.py", "assets/data/tuning.json"),
        'At the start of each Duel, add 1 "Final Countdown" from your Deck to your hand.',
        1,
        S("Final Countdown", "one"),
    ),
    "terraforming_relic": (
        "artifact_expansion.py",
        FIELD,
        0,
        S("a Field Spell", "random1"),
    ),
    "duelist_kingdom_rules": (
        "relic_fusions.py",
        FIELD,
        0,
        S("a Field Spell", "random1"),
    ),
    "level_one": (
        "artifact_expansion.py",
        'Add 1 random Level 1–4 "LV" monster from your Deck to your starting hand.',
        0,
        S('a Level 1–4 "LV" monster', "random1"),
    ),
    "level_up_relic": (
        "artifact_expansion.py",
        'Add 1 "Level Up!" to your starting hand.',
        0,
        S("Level Up!", "one", "Level Up!"),
    ),
    "union_hangar": (
        "artifact_expansion.py",
        "Add 1 random Union monster from your Deck to your starting hand.",
        0,
        S("a Union monster", "random1"),
    ),
    "ten_thousand_hands": (
        "artifact_expansion.py",
        "Add 1 random Ritual Monster or Ritual Spell from your Deck to your starting hand.",
        0,
        S("a Ritual Monster or Ritual Spell", "random1"),
    ),
    "gadget_stronghold": (
        "approved_relics.py",
        STRONG,
        0,
        S("Stronghold the Moving Fortress", "one", "Stronghold the Moving Fortress"),
    ),
    "gadget_gadget": (
        "relic_fusions.py",
        STRONG,
        0,
        S("Stronghold the Moving Fortress", "one"),
    ),
    "armory_aid": ("approved_relics.py", EQUIP, 0, S("an Equip Spell", "random1")),
    "legacy_of_the_sword": ("relics_dec9.py", EQUIP, 0, S("an Equip Spell", "random1")),
    "harpies_call": ("approved_relics.py", HARPIE, 0, S("Harpie Lady", "random3")),
    "harpie_nest": ("relic_fusions.py", HARPIE, 0, S("Harpie Lady", "random3")),
    "metal_coating": (
        "variant_relics.py",
        METAL,
        0,
        S("Metalmorph", "one", "Metalmorph"),
    ),
    "machine_kings_coating": ("relic_fusions.py", METAL, 0, S("Metalmorph", "one")),
    "necrovalley_throne": (
        "relic_fusions.py",
        'Add 1 "Necrovalley" to your starting hand.',
        0,
        S("Necrovalley", "one", "Necrovalley"),
    ),
    "grandmasters_scroll": (
        "relics_dec13.py",
        'Add 1 "Ninjitsu Art of Transformation" to your starting hand.',
        0,
        S("Ninjitsu Art of Transformation", "one", "Ninjitsu Art of Transformation"),
    ),
    "final_message": (
        "relic_fusions.py",
        'At the start of each Duel, add 1 "Destiny Board" from your Deck to your hand.',
        1,
        S("Destiny Board", "one"),
    ),
    "living_traps": (
        "relic_fusions.py",
        "At the start of the Duel, add 1 random Trap Monster card from your Deck to your hand.",
        0,
        S("a Trap Monster card", "random1"),
    ),
    "level_up_chain": (
        "relic_fusions.py",
        'Start each Duel with 1 random Level 1–4 "LV" monster from your Deck and a copy of "Level Up!" in your hand.',
        0,
        lambda l: standby(l, 'a Level 1–4 "LV" monster', "random1")
        + (" " if l not in ("ja", "zh", "zh-tw") else "")
        + standby(l, "Level Up!", "one"),
    ),
    "guardians_armory": (
        "relic_fusions.py",
        'Start each Duel with 1 random "Guardian" monster and its corresponding Equip Spell in your hand.',
        0,
        lambda l: GUARDIAN_EN if l == "en" else GUARDIAN[l],
    ),
    "ultimate_gate_combination": (
        "relic_fusions.py",
        'At the start of each Duel, add 1 "Sanga of the Thunder", 1 "Kazejin", and 1 "Suijin" from your Deck to your hand, except any already in your hand.',
        0,
        trio,
    ),
    "cursed_set_it_up": (
        "relics_dec9b.py",
        "At the start of each Duel, add that card from your Deck to your hand (if it is not in your Deck, nothing happens).",
        1,
        S("that card", "one"),
    ),
}


def sentences(lang, text):
    """The text cut after each sentence end of its language (the pieces join back to the text)."""
    if lang in ("ja", "zh", "zh-tw"):
        return re.findall(r"[^。]*。|[^。]+$", text)
    return re.findall(r".*?\.(?:\s+|$)|.+$", text, re.S)


def localized(lang, old_tr, index, new):
    parts = sentences(lang, old_tr)
    old = parts[index]
    tail = old[len(old.rstrip()) :]
    mark = re.match(r"^\s*[①-⑩]：", old)
    body = (mark.group(0) if mark else "") + new
    parts[index] = body + tail
    return "".join(parts), old.strip()


def source_text(key):
    import content, relic_fusions  # noqa: F401  (registers every relic)

    return content.ARTIFACTS[key][2]


def rewrite_sources():
    """The English in the relic modules (single- or double-quoted literals) and data/tuning.json."""
    done = set()
    for key, (srcs, old, _, build) in CHANGES.items():
        new = build("en")
        for src in ((srcs,) if isinstance(srcs, str) else srcs):
            path = ROOT / src
            text = path.read_bytes().decode("utf-8")
            for lit_old, lit_new in (
                (old.replace("'", "\\'"), new.replace("'", "\\'")),
                (old.replace('"', '\\"'), new.replace('"', '\\"')),
            ):
                if lit_old in text:
                    break
            else:
                assert any(
                    n in text
                    for n in (new.replace("'", "\\'"), new.replace('"', '\\"'), new)
                ), (key, src, "old sentence not found")
                continue
            # The same sentence in two relics of one file (relics_dec9b: the relic row and its upside/downside split): all of them.
            if (src, old) in done:
                continue
            done.add((src, old))
            path.write_bytes(text.replace(lit_old, lit_new).encode("utf-8"))


def main(base=ROOT / "assets/data/i18n", dry=False):
    base = Path(base)
    pairs = {}
    for key, (_, old, index, build) in CHANGES.items():
        full = N(source_text(key))
        new = build("en")
        assert new in full, (key, "run with --source first")
        pairs[key] = (full.replace(new, old, 1), full, index, build)
    # Set It Up's upside alone, as the shadow relic screen shows it (relics_dec9b.CURSED_PARTS).
    import relics_dec9b

    _, old, index, build = CHANGES["cursed_set_it_up"]
    upside = N(relics_dec9b.CURSED_PARTS["cursed_set_it_up"][0])
    pairs["cursed_set_it_up upside"] = (
        upside.replace(build("en"), old, 1),
        upside,
        index,
        build,
    )
    for lang in LANGS:
        path = base / f"ui/{lang}.json"
        table = json.loads(path.read_text(encoding="utf-8-sig"))
        norm = {N(k): k for k in table}
        changed = False
        for key, (old_full, new_full, index, build) in pairs.items():
            if new_full in norm:
                continue
            if old_full not in norm:
                print("no translation:", lang, key)
                continue
            text, old_sentence = localized(
                lang, table[norm[old_full]], index, build(lang)
            )
            if dry:
                print(f"{lang} {key}\n  - {old_sentence}\n  + {build(lang)}")
                continue
            table[new_full] = text
            changed = True
        if changed:
            path.write_text(
                json.dumps(table, ensure_ascii=False, indent=1) + "\n",
                encoding="utf8",
                newline="\n",
            )
    if dry:
        return
    path = base / "catalog.json"
    rows = json.loads(path.read_text(encoding="utf-8-sig"))
    have = {(r["group"], r["en"]) for r in rows}
    new_rows = [
        {"group": "relic", "en": full, "kind": "exact", "ctx": f"relic effect ({key})"}
        for key, (_, full, _, _) in pairs.items()
        if ("relic", full) not in have
    ]
    if new_rows:
        rows += new_rows
        path.write_text(
            json.dumps(rows, ensure_ascii=False, indent=1) + "\n",
            encoding="utf8",
            newline="\n",
        )
    print(
        "standby hand relic terms:",
        len(pairs),
        "relics,",
        len(new_rows),
        "catalog rows",
    )


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--source" in sys.argv:
        rewrite_sources()
    main(*args, dry="--dry" in sys.argv)
