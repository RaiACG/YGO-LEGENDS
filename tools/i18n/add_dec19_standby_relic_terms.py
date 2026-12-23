"""Relics that put a card on the field at the start of the Duel now do it once per Duel, during either player's Standby
Phase (user, 2026-12-19). Their English text changes in the relic modules; every game language gets the new text by
replacing the old start-of-Duel sentence of its existing translation with the new one, plus their catalog rows.
Never overwrites an existing translation. Run with --source to also rewrite the English in the relic modules (once).
Pass a folder to write into another copy of data/i18n."""

import json, re, runpy, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
runpy.run_path(str(ROOT / "tools/safe_write.py"))["install"]()
LANGS = ["de", "es", "fr", "it", "ja", "ko", "pt", "zh", "zh-tw", "ar", "tr"]
SOURCES = {
    "toon_premiere": "artifact_expansion.py",
    "toon_kingdom": "relic_fusions.py",
    "ocean_dominion": "relic_fusions.py",
    "heavenly_court": "relics_dec9.py",
    "harpie_nest": "relic_fusions.py",
    "my_pride_and_soul": "relic_fusions.py",
    "thousand_hand_rite": "relics_dec10.py",
    "pyramid_of_lightning": "artifact_expansion.py",
    "chimera_sphinx": "relic_fusions.py",
}
E = "Once per Duel, during either player's Standby Phase, if you have "
TOON_OLD = 'At the start of each Duel, place 1 "Toon World" from your Deck face-up in your Spell & Trap Zone.'
TOON_NEW = E + '"Toon World" in your Deck: Place it face-up in your Spell & Trap Zone.'
TOON = {
    "de": (
        "Lege zu Beginn jedes Duells 1 „Toon-Welt“ offen von deinem Deck in deine Zauber- & Fallenzone.",
        "Einmal pro Duell, während der Standby Phase eines beliebigen Spielers, falls sich „Toon-Welt“ in deinem Deck befindet: Lege sie offen in deine Zauber- & Fallenzone.",
    ),
    "es": (
        'Al inicio de cada Duelo, coloca boca arriba en tu Zona de Mágicas y Trampas 1 "Mundo Toon" de tu Deck.',
        'Una vez por Duelo, durante la Standby Phase de cualquier jugador, si tienes "Mundo Toon" en tu Deck: colócalo boca arriba en tu Zona de Mágicas y Trampas.',
    ),
    "fr": (
        "Au début de chaque Duel, placez face recto 1 « Monde des Toons » depuis votre Deck dans votre Zone Magie & Piège.",
        "Une fois par Duel, durant la Standby Phase de n'importe quel joueur, si vous avez « Monde des Toons » dans votre Deck : placez-le face recto dans votre Zone Magie & Piège.",
    ),
    "it": (
        'All\'inizio di ogni Duello, posiziona scoperta 1 "Mondo Toon" dal tuo Deck nella tua Zona Magie & Trappole.',
        'Una volta per Duello, durante la Standby Phase di qualsiasi giocatore, se hai "Mondo Toon" nel tuo Deck: posizionalo scoperto nella tua Zona Magie & Trappole.',
    ),
    "ja": (
        "デュエル開始時、自分のデッキから「トゥーン・ワールド」1枚を自分の魔法＆罠ゾーンに表側表示で置く。",
        "デュエル中に1度、お互いのスタンバイフェイズに、自分のデッキに「トゥーン・ワールド」がある場合、それを自分の魔法＆罠ゾーンに表側表示で置く。",
    ),
    "ko": (
        '듀얼 개시시, 자신의 덱에서 "툰 월드" 1장을 자신의 마법 & 함정 존에 앞면 표시로 놓는다.',
        '듀얼 중에 1번, 서로의 스탠바이 페이즈에, 자신의 덱에 "툰 월드"가 있을 경우, 그것을 자신의 마법 & 함정 존에 앞면 표시로 놓는다.',
    ),
    "pt": (
        'No início de cada Duelo, coloque 1 "Mundo Toon" do seu Deck em sua Zona de Magias & Armadilhas em posição de face para cima.',
        'Uma vez por Duelo, durante a Fase de Apoio de qualquer jogador, se você tiver "Mundo Toon" no seu Deck: coloque-o em sua Zona de Magias & Armadilhas com a face para cima.',
    ),
    "zh": (
        "每场决斗开始时，从自己卡组把1张「卡通世界」表侧表示放置在自己的魔法与陷阱区域。",
        "每场决斗1次，双方的准备阶段，自己卡组有「卡通世界」的场合，把那张表侧表示放置在自己的魔法与陷阱区域。",
    ),
    "zh-tw": (
        "每場決鬥開始時，從自己牌組把1張「卡通世界」正面表示放置在自己的魔法與陷阱區域。",
        "每場決鬥1次，雙方的準備階段，自己牌組有「卡通世界」的場合，把那張正面表示放置在自己的魔法與陷阱區域。",
    ),
    "ar": (
        'في بداية كل مبارزة، ضع 1 "العالم الكرتوني" من مجموعتك مكشوفًا في منطقة السحر والفخاخ الخاصة بك.',
        'مرة واحدة في كل مبارزة، أثناء مرحلة الاستعداد لأي لاعب، إذا كان لديك "العالم الكرتوني" في مجموعتك: ضعها مكشوفة في منطقة السحر والفخاخ الخاصة بك.',
    ),
    "tr": (
        'Her Düellonun başında Destenizden 1 "Toon Dünyası" kartını Büyü ve Tuzak Bölgenize açık olarak yerleştirin.',
        'Düello başına bir kez, herhangi bir oyuncunun Bekleme Aşaması sırasında, Destende "Toon Dünyası" varsa: Onu Büyü ve Tuzak Bölgene açık olarak yerleştir.',
    ),
}
PYRAMID_OLD = 'At the start of each Duel, place 1 "Pyramid of Light" face-up in your Spell & Trap Zone.'
PYRAMID_NEW = (
    E + '"Pyramid of Light" in your Deck: Place it face-up in your Spell & Trap Zone.'
)
PYRAMID = {
    "de": (
        "Lege zu Beginn jedes Duells 1 „Lichtpyramide“ offen in deine Zauber- & Fallenzone.",
        "Einmal pro Duell, während der Standby Phase eines beliebigen Spielers, falls sich „Lichtpyramide“ in deinem Deck befindet: Lege sie offen in deine Zauber- & Fallenzone.",
    ),
    "es": (
        'Al inicio de cada Duelo, coloca boca arriba en tu Zona de Mágicas y Trampas 1 "Pirámide de Luz".',
        'Una vez por Duelo, durante la Standby Phase de cualquier jugador, si tienes "Pirámide de Luz" en tu Deck: colócala boca arriba en tu Zona de Mágicas y Trampas.',
    ),
    "fr": (
        "Au début de chaque Duel, placez face recto 1 « Pyramide de Lumière » dans votre Zone Magie & Piège.",
        "Une fois par Duel, durant la Standby Phase de n'importe quel joueur, si vous avez « Pyramide de Lumière » dans votre Deck : placez-la face recto dans votre Zone Magie & Piège.",
    ),
    "it": (
        'All\'inizio di ogni Duello, posiziona scoperta 1 "Piramide di Luce" nella tua Zona Magie & Trappole.',
        'Una volta per Duello, durante la Standby Phase di qualsiasi giocatore, se hai "Piramide di Luce" nel tuo Deck: posizionala scoperta nella tua Zona Magie & Trappole.',
    ),
    "ja": (
        "デュエル開始時、「光のピラミッド」1枚を自分の魔法＆罠ゾーンに表側表示で置く。",
        "デュエル中に1度、お互いのスタンバイフェイズに、自分のデッキに「光のピラミッド」がある場合、それを自分の魔法＆罠ゾーンに表側表示で置く。",
    ),
    "ko": (
        '듀얼 개시시, "빛의 피라미드" 1장을 자신의 마법 & 함정 존에 앞면 표시로 놓는다.',
        '듀얼 중에 1번, 서로의 스탠바이 페이즈에, 자신의 덱에 "빛의 피라미드"가 있을 경우, 그것을 자신의 마법 & 함정 존에 앞면 표시로 놓는다.',
    ),
    "pt": (
        'No início de cada Duelo, coloque 1 "Pirâmide de Luz" em sua Zona de Magias & Armadilhas em posição de face para cima.',
        'Uma vez por Duelo, durante a Fase de Apoio de qualquer jogador, se você tiver "Pirâmide de Luz" no seu Deck: coloque-a em sua Zona de Magias & Armadilhas com a face para cima.',
    ),
    "zh": (
        "每场决斗开始时，把1张「光之金字塔」表侧表示放置在自己的魔法与陷阱区域。",
        "每场决斗1次，双方的准备阶段，自己卡组有「光之金字塔」的场合，把那张表侧表示放置在自己的魔法与陷阱区域。",
    ),
    "zh-tw": (
        "每場決鬥開始時，把1張「光之金字塔」正面表示放置在自己的魔法與陷阱區域。",
        "每場決鬥1次，雙方的準備階段，自己牌組有「光之金字塔」的場合，把那張正面表示放置在自己的魔法與陷阱區域。",
    ),
    "ar": (
        'في بداية كل مبارزة، ضع "هرمًا ضوئيًا" واحدًا مكشوفًا في منطقة السحر والفخاخ الخاصة بك.',
        'مرة واحدة في كل مبارزة، أثناء مرحلة الاستعداد لأي لاعب، إذا كان لديك "هرم الضوء" في مجموعتك: ضعه مكشوفًا في منطقة السحر والفخاخ الخاصة بك.',
    ),
    "tr": (
        'Her Düellonun başında Büyü ve Tuzak Bölgenize açık olarak 1 "Işık Piramidi" yerleştirin.',
        'Düello başına bir kez, herhangi bir oyuncunun Bekleme Aşaması sırasında, Destende "Işık Piramidi" varsa: Onu Büyü ve Tuzak Bölgene açık olarak yerleştir.',
    ),
}
CHANGES = {
    "pyramid_of_lightning": (PYRAMID_OLD, PYRAMID_NEW, PYRAMID),
    "chimera_sphinx": (PYRAMID_OLD, PYRAMID_NEW, PYRAMID),
    "toon_premiere": (TOON_OLD, TOON_NEW, TOON),
    "toon_kingdom": (TOON_OLD, TOON_NEW, TOON),
    "ocean_dominion": (
        'At the start of each Duel, place 1 "Umi" or "A Legendary Ocean" from your Deck face-up in your Field Zone.',
        E
        + '"Umi" or "A Legendary Ocean" in your Deck: Place 1 of them face-up in your Field Zone.',
        {
            "de": (
                "Lege zu Beginn jedes Duells 1 „Umi“ oder „Ein Legendärer Ozean“ offen von deinem Deck in deine Spielfeldzone.",
                "Einmal pro Duell, während der Standby Phase eines beliebigen Spielers, falls sich „Umi“ oder „Ein Legendärer Ozean“ in deinem Deck befindet: Lege 1 davon offen in deine Spielfeldzone.",
            ),
            "es": (
                'Al inicio de cada Duelo, coloca boca arriba en tu Zona de Campo 1 "Umi" o "Un Océano Legendario" de tu Deck.',
                'Una vez por Duelo, durante la Standby Phase de cualquier jugador, si tienes "Umi" o "Un Océano Legendario" en tu Deck: coloca boca arriba 1 de ellos en tu Zona de Campo.',
            ),
            "fr": (
                'Au début de chaque Duel, placez face recto 1 "Umi" ou "Océan Légendaire" depuis votre Deck dans votre Zone Terrain.',
                'Une fois par Duel, durant la Standby Phase de n\'importe quel joueur, si vous avez "Umi" ou "Océan Légendaire" dans votre Deck : placez-en 1 face recto dans votre Zone Terrain.',
            ),
            "it": (
                'All\'inizio di ogni Duello, posiziona scoperta 1 "Umi" o "Un Oceano Leggendario" dal tuo Deck nella tua Zona Terreno.',
                'Una volta per Duello, durante la Standby Phase di qualsiasi giocatore, se hai "Umi" o "Un Oceano Leggendario" nel tuo Deck: posizionane 1 scoperta nella tua Zona Terreno.',
            ),
            "ja": (
                "デュエル開始時、自分のデッキから「海」または「伝説の都 アトランティス」1枚を自分のフィールドゾーンに表側表示で置く。",
                "デュエル中に1度、お互いのスタンバイフェイズに、自分のデッキに「海」または「伝説の都 アトランティス」がある場合、その内の1枚を自分のフィールドゾーンに表側表示で置く。",
            ),
            "ko": (
                "듀얼 개시시, 자신의 덱에서 「바다」 또는 「전설의 도시 아틀란티스」 1장을 자신의 필드 존에 앞면 표시로 놓는다.",
                "듀얼 중에 1번, 서로의 스탠바이 페이즈에, 자신의 덱에 「바다」 또는 「전설의 도시 아틀란티스」가 있을 경우, 그 중 1장을 자신의 필드 존에 앞면 표시로 놓는다.",
            ),
            "pt": (
                'No início de cada Duelo, coloque 1 "Umi" ou "Um Oceano Lendário" do seu Deck em sua Zona de Campo com a face para cima.',
                'Uma vez por Duelo, durante a Fase de Apoio de qualquer jogador, se você tiver "Umi" ou "Um Oceano Lendário" no seu Deck: coloque 1 deles em sua Zona de Campo com a face para cima.',
            ),
            "zh": (
                "每场决斗开始时，从自己卡组把1张「海」或「传说之都 亚特兰蒂斯」表侧表示放置在自己的场地区域。",
                "每场决斗1次，双方的准备阶段，自己卡组有「海」或「传说之都 亚特兰蒂斯」的场合，把其中1张表侧表示放置在自己的场地区域。",
            ),
            "zh-tw": (
                "每場決鬥開始時，從自己牌組把1張「海」或「傳說之都 亞特蘭蒂斯」正面表示放置在自己的場地區域。",
                "每場決鬥1次，雙方的準備階段，自己牌組有「海」或「傳說之都 亞特蘭蒂斯」的場合，把其中1張正面表示放置在自己的場地區域。",
            ),
            "ar": (
                'في بداية كل مبارزة، ضع 1 "Umi" أو "محيط أسطوري" من مجموعتك مكشوفًا في منطقة الملعب الخاصة بك.',
                'مرة واحدة في كل مبارزة، أثناء مرحلة الاستعداد لأي لاعب، إذا كان لديك "Umi" أو "محيط أسطوري" في مجموعتك: ضع 1 منها مكشوفًا في منطقة الملعب الخاصة بك.',
            ),
            "tr": (
                'Her Düellonun başında, Destenden 1 "Umi" veya "Efsanevi Bir Okyanus" kartını Alan Bölgene açık olarak yerleştir.',
                'Düello başına bir kez, herhangi bir oyuncunun Bekleme Aşaması sırasında, Destende "Umi" veya "Efsanevi Bir Okyanus" varsa: Bunlardan 1 tanesini Alan Bölgene açık olarak yerleştir.',
            ),
        },
    ),
    "heavenly_court": (
        'At the start of each Duel, place 1 "The Sanctuary in the Sky" from your Deck face-up in your Field Zone.',
        E
        + '"The Sanctuary in the Sky" in your Deck: Place it face-up in your Field Zone.',
        {
            "de": (
                'Zu Beginn jedes Duells lege 1 "Das Heiligtum im Himmel" offen von deinem Deck in deine Spielfeldzone.',
                'Einmal pro Duell, während der Standby Phase eines beliebigen Spielers, falls sich "Das Heiligtum im Himmel" in deinem Deck befindet: Lege es offen in deine Spielfeldzone.',
            ),
            "es": (
                'Al comienzo de cada Duelo, coloca boca arriba en tu Zona de Campo 1 "El Santuario en el Cielo" desde tu Deck.',
                'Una vez por Duelo, durante la Standby Phase de cualquier jugador, si tienes "El Santuario en el Cielo" en tu Deck: colócalo boca arriba en tu Zona de Campo.',
            ),
            "fr": (
                'Au début de chaque Duel, placez 1 "Le Sanctuaire dans le Ciel" depuis votre Deck face recto dans votre Zone Terrain.',
                'Une fois par Duel, durant la Standby Phase de n\'importe quel joueur, si vous avez "Le Sanctuaire dans le Ciel" dans votre Deck : placez-le face recto dans votre Zone Terrain.',
            ),
            "it": (
                'All\'inizio di ogni Duello, metti scoperta nella tua Zona Terreno 1 "Il Santuario nel Cielo" dal tuo Deck.',
                'Una volta per Duello, durante la Standby Phase di qualsiasi giocatore, se hai "Il Santuario nel Cielo" nel tuo Deck: mettilo scoperto nella tua Zona Terreno.',
            ),
            "ja": (
                "各デュエル開始時に、デッキから「天空の聖域」1枚を自分のフィールドゾーンに表側表示で置く。",
                "デュエル中に1度、お互いのスタンバイフェイズに、自分のデッキに「天空の聖域」がある場合、それを自分のフィールドゾーンに表側表示で置く。",
            ),
            "ko": (
                '각 듀얼 개시시에, 덱에서 "천공의 성역" 1장을 자신의 필드 존에 앞면 표시로 놓는다.',
                '듀얼 중에 1번, 서로의 스탠바이 페이즈에, 자신의 덱에 "천공의 성역"이 있을 경우, 그것을 자신의 필드 존에 앞면 표시로 놓는다.',
            ),
            "pt": (
                'No início de cada Duelo, coloque 1 "O Santuário no Céu" do seu Deck com a face para cima na sua Zona de Campo.',
                'Uma vez por Duelo, durante a Fase de Apoio de qualquer jogador, se você tiver "O Santuário no Céu" no seu Deck: coloque-o com a face para cima na sua Zona de Campo.',
            ),
            "zh": (
                "每场决斗开始时，从卡组把1张「天空圣域」在自己的场地区域表侧表示放置。",
                "每场决斗1次，双方的准备阶段，自己卡组有「天空圣域」的场合，把那张在自己的场地区域表侧表示放置。",
            ),
            "zh-tw": (
                "每場決鬥開始時，從牌組把1張「天空的聖域」在自己的場地區域正面表示放置。",
                "每場決鬥1次，雙方的準備階段，自己牌組有「天空的聖域」的場合，把那張在自己的場地區域正面表示放置。",
            ),
            "ar": (
                'في بداية كل مبارزة، ضع 1 "الملاذ في السماء" من مجموعتك مكشوفًا في منطقة الميدان الخاصة بك.',
                'مرة واحدة في كل مبارزة، أثناء مرحلة الاستعداد لأي لاعب، إذا كان لديك "الملاذ في السماء" في مجموعتك: ضعه مكشوفًا في منطقة الميدان الخاصة بك.',
            ),
            "tr": (
                'Her Düellonun başında, Destenden 1 "Gökyüzündeki Tapınak" kartını Alan Bölgene açık olarak yerleştir.',
                'Düello başına bir kez, herhangi bir oyuncunun Bekleme Aşaması sırasında, Destende "Gökyüzündeki Tapınak" varsa: Onu Alan Bölgene açık olarak yerleştir.',
            ),
        },
    ),
    "harpie_nest": (
        'At the start of the Duel: Special Summon 1 "Harpie\'s Pet Dragon" from your Deck in Attack Position.',
        E
        + '"Harpie\'s Pet Dragon" in your Deck: Special Summon it in Attack Position.',
        {
            "de": (
                "Zu Beginn des Duells: Beschwöre 1 „Spieldrache der Harpyien“ als Spezialbeschwörung in Angriffsposition von deinem Deck.",
                "Einmal pro Duell, während der Standby Phase eines beliebigen Spielers, falls sich „Spieldrache der Harpyien“ in deinem Deck befindet: Beschwöre ihn als Spezialbeschwörung in Angriffsposition.",
            ),
            "es": (
                'Al comienzo del Duelo: Invoca de Modo Especial 1 "Dragón Mascota de Arpía" desde tu Deck en Posición de Ataque.',
                'Una vez por Duelo, durante la Standby Phase de cualquier jugador, si tienes "Dragón Mascota de Arpía" en tu Deck: Invócalo de Modo Especial en Posición de Ataque.',
            ),
            "fr": (
                'Au début du Duel : Invoquez Spécialement 1 "Dragon de harpie" depuis votre Deck en Position d\'Attaque.',
                "Une fois par Duel, durant la Standby Phase de n'importe quel joueur, si vous avez \"Dragon de harpie\" dans votre Deck : Invoquez-le Spécialement en Position d'Attaque.",
            ),
            "it": (
                'All\'inizio del Duello: Evoca Specialmente 1 "Draghetto delle Arpie" dal tuo Deck in Posizione di Attacco.',
                'Una volta per Duello, durante la Standby Phase di qualsiasi giocatore, se hai "Draghetto delle Arpie" nel tuo Deck: Evocalo Specialmente in Posizione di Attacco.',
            ),
            "ja": (
                "デュエル開始時に、デッキから「ハーピィズペット竜」1体を攻撃表示で特殊召喚する。",
                "デュエル中に1度、お互いのスタンバイフェイズに、自分のデッキに「ハーピィズペット竜」がある場合、それを攻撃表示で特殊召喚する。",
            ),
            "ko": (
                "듀얼 개시시에, 덱에서 「해피의 애완 드래곤」 1장을 공격 표시로 특수 소환한다.",
                "듀얼 중에 1번, 서로의 스탠바이 페이즈에, 자신의 덱에 「해피의 애완 드래곤」이 있을 경우, 그것을 공격 표시로 특수 소환한다.",
            ),
            "pt": (
                'No início do Duelo: faça a Invocação-Especial de 1 "Dragão de Estimação da Harpia" do seu Deck em Posição de Ataque.',
                'Uma vez por Duelo, durante a Fase de Apoio de qualquer jogador, se você tiver "Dragão de Estimação da Harpia" no seu Deck: faça a Invocação-Especial dele em Posição de Ataque.',
            ),
            "zh": (
                "②：决斗开始时，从卡组把1只「鹰身女妖的宠物龙」攻击表示特殊召唤。",
                "②：每场决斗1次，双方的准备阶段，自己卡组有「鹰身女妖的宠物龙」的场合，把那只攻击表示特殊召唤。",
            ),
            "zh-tw": (
                "②：決鬥開始時，從牌組把1隻「神鷹寵物龍」攻擊表示特殊召喚。",
                "②：每場決鬥1次，雙方的準備階段，自己牌組有「神鷹寵物龍」的場合，把那隻攻擊表示特殊召喚。",
            ),
            "ar": (
                'في بداية المبارزة: استدع بشكل خاص 1 "تنين Harpie\'s الأليف" من مجموعتك في وضع الهجوم.',
                'مرة واحدة في كل مبارزة، أثناء مرحلة الاستعداد لأي لاعب، إذا كان لديك "تنين Harpie\'s الأليف" في مجموعتك: استدعه بشكل خاص في وضع الهجوم.',
            ),
            "tr": (
                'Düellonun başında: Destenden Saldırı Konumunda 1 "Harpie\'nin Evcil Ejderhası" Özel Çağır.',
                'Düello başına bir kez, herhangi bir oyuncunun Bekleme Aşaması sırasında, Destende "Harpie\'nin Evcil Ejderhası" varsa: Onu Saldırı Konumunda Özel Çağır.',
            ),
        },
    ),
    "my_pride_and_soul": (
        'At the start of the Duel: Special Summon 1 "Blue-Eyes" monster from your Deck in Attack Position, then add 1 card that mentions "Blue-Eyes White Dragon" from your Deck to your hand.',
        E
        + 'a "Blue-Eyes" monster in your Deck: Special Summon 1 in Attack Position, then add 1 card that mentions "Blue-Eyes White Dragon" from your Deck to your hand.',
        {
            "de": (
                "Zu Beginn des Duells: Beschwöre 1 „Blauäugiger“-Monster als Spezialbeschwörung in Angriffsposition von deinem Deck, füge danach 1 Karte, die „Blauäugiger w. Drache“ nennt, von deinem Deck deiner Hand hinzu.",
                "Einmal pro Duell, während der Standby Phase eines beliebigen Spielers, falls sich ein „Blauäugiger“-Monster in deinem Deck befindet: Beschwöre 1 davon als Spezialbeschwörung in Angriffsposition, füge danach 1 Karte, die „Blauäugiger w. Drache“ nennt, von deinem Deck deiner Hand hinzu.",
            ),
            "es": (
                'Al comienzo del Duelo: Invoca de Modo Especial 1 monstruo "Ojos Azules" desde tu Deck en Posición de Ataque y, después, añade a tu mano 1 carta de tu Deck que mencione "Dragón Blanco de Ojos Azules".',
                'Una vez por Duelo, durante la Standby Phase de cualquier jugador, si tienes un monstruo "Ojos Azules" en tu Deck: Invoca de Modo Especial 1 en Posición de Ataque y, después, añade a tu mano 1 carta de tu Deck que mencione "Dragón Blanco de Ojos Azules".',
            ),
            "fr": (
                "Au début du Duel : Invoquez Spécialement 1 monstre « aux Yeux Bleus » depuis votre Deck en Position d'Attaque, puis ajoutez 1 carte qui mentionne « Dragon Blanc aux Yeux Bleus » depuis votre Deck à votre main.",
                "Une fois par Duel, durant la Standby Phase de n'importe quel joueur, si vous avez un monstre « aux Yeux Bleus » dans votre Deck : Invoquez-en Spécialement 1 en Position d'Attaque, puis ajoutez 1 carte qui mentionne « Dragon Blanc aux Yeux Bleus » depuis votre Deck à votre main.",
            ),
            "it": (
                'All\'inizio del Duello: Evoca Specialmente 1 mostro "Occhi Blu" dal tuo Deck in Posizione di Attacco, poi aggiungi alla tua mano 1 carta dal tuo Deck che menziona "Drago Bianco Occhi Blu".',
                'Una volta per Duello, durante la Standby Phase di qualsiasi giocatore, se hai un mostro "Occhi Blu" nel tuo Deck: Evocane Specialmente 1 in Posizione di Attacco, poi aggiungi alla tua mano 1 carta dal tuo Deck che menziona "Drago Bianco Occhi Blu".',
            ),
            "ja": (
                "デュエル開始時に発動する。デッキから「ブルーアイズ」モンスター1体を攻撃表示で特殊召喚し、その後、「青眼の白龍」のカード名が記されたカード1枚をデッキから手札に加える。",
                "デュエル中に1度、お互いのスタンバイフェイズに、自分のデッキに「ブルーアイズ」モンスターがある場合、その1体を攻撃表示で特殊召喚し、その後、「青眼の白龍」のカード名が記されたカード1枚をデッキから手札に加える。",
            ),
            "ko": (
                '듀얼 개시시에 발동한다. 덱에서 "블루아이즈" 몬스터 1장을 공격 표시로 특수 소환하고, 그 후 "푸른 눈의 백룡"의 카드명이 쓰여진 카드 1장을 덱에서 패에 넣는다.',
                '듀얼 중에 1번, 서로의 스탠바이 페이즈에, 자신의 덱에 "블루아이즈" 몬스터가 있을 경우, 그 1장을 공격 표시로 특수 소환하고, 그 후 "푸른 눈의 백룡"의 카드명이 쓰여진 카드 1장을 덱에서 패에 넣는다.',
            ),
            "pt": (
                'No início do Duelo: faça a Invocação-Especial de 1 monstro "Olhos Azuis" do seu Deck em Posição de Ataque e, depois, adicione 1 card que mencione "Dragão Branco de Olhos Azuis" do seu Deck à sua mão.',
                'Uma vez por Duelo, durante a Fase de Apoio de qualquer jogador, se você tiver um monstro "Olhos Azuis" no seu Deck: faça a Invocação-Especial de 1 em Posição de Ataque e, depois, adicione 1 card que mencione "Dragão Branco de Olhos Azuis" do seu Deck à sua mão.',
            ),
            "zh": (
                "决斗开始时发动。从卡组把1只「青眼」怪兽攻击表示特殊召唤，那之后，从卡组把1张有「青眼白龙」的卡名记述的卡加入手卡。",
                "每场决斗1次，双方的准备阶段，自己卡组有「青眼」怪兽的场合，把其中1只攻击表示特殊召唤，那之后，从卡组把1张有「青眼白龙」的卡名记述的卡加入手卡。",
            ),
            "zh-tw": (
                "決鬥開始時發動。從牌組把1隻「青眼」怪獸攻擊表示特殊召喚，那之後，從牌組把1張有「青眼白龍」的卡名記述的卡加入手牌。",
                "每場決鬥1次，雙方的準備階段，自己牌組有「青眼」怪獸的場合，把其中1隻攻擊表示特殊召喚，那之後，從牌組把1張有「青眼白龍」的卡名記述的卡加入手牌。",
            ),
            "ar": (
                'في بداية المبارزة: قم باستدعاء وحش 1 "Blue-Eyes" بشكل خاص من مجموعتك في وضع الهجوم، ثم قم بإضافة بطاقة واحدة تشير إلى "التنين الأبيض أزرق العينين" من مجموعتك إلى يدك.',
                'مرة واحدة في كل مبارزة، أثناء مرحلة الاستعداد لأي لاعب، إذا كان لديك وحش "Blue-Eyes" في مجموعتك: قم باستدعاء 1 منها بشكل خاص في وضع الهجوم، ثم قم بإضافة بطاقة واحدة تشير إلى "التنين الأبيض أزرق العينين" من مجموعتك إلى يدك.',
            ),
            "tr": (
                'Düellonun başında: Destenden Saldırı Konumunda 1 "Mavi Gözlü" canavarı Özel Çağır, ardından Destenden eline "Mavi Gözlü Beyaz Ejderha"dan bahseden 1 kart ekle.',
                'Düello başına bir kez, herhangi bir oyuncunun Bekleme Aşaması sırasında, Destende bir "Mavi Gözlü" canavar varsa: Saldırı Konumunda 1 tanesini Özel Çağır, ardından Destenden eline "Mavi Gözlü Beyaz Ejderha"dan bahseden 1 kart ekle.',
            ),
        },
    ),
    "thousand_hand_rite": (
        "At the start of the Duel, Special Summon 1 random Ritual Monster from your Extra Deck, ignoring its Summoning conditions.",
        E
        + "a Ritual Monster in your Extra Deck: Special Summon 1 of them at random, ignoring its Summoning conditions.",
        {
            "de": (
                "Zu Beginn des Duells: Beschwöre 1 zufälliges Ritualmonster von deinem Extra Deck als Spezialbeschwörung, wobei du seine Beschwörungsbedingungen ignorierst.",
                "Einmal pro Duell, während der Standby Phase eines beliebigen Spielers, falls sich ein Ritualmonster in deinem Extra Deck befindet: Beschwöre 1 zufälliges davon als Spezialbeschwörung, wobei du seine Beschwörungsbedingungen ignorierst.",
            ),
            "es": (
                "Al principio del Duelo, Invoca de Modo Especial 1 Monstruo de Ritual aleatorio desde tu Deck Extra, ignorando sus condiciones de Invocación.",
                "Una vez por Duelo, durante la Standby Phase de cualquier jugador, si tienes un Monstruo de Ritual en tu Deck Extra: Invoca de Modo Especial 1 de ellos al azar, ignorando sus condiciones de Invocación.",
            ),
            "fr": (
                "Au début du Duel, Invoquez Spécialement 1 Monstre Rituel aléatoire depuis votre Extra Deck, en ignorant ses conditions d'Invocation.",
                "Une fois par Duel, durant la Standby Phase de n'importe quel joueur, si vous avez un Monstre Rituel dans votre Extra Deck : Invoquez-en Spécialement 1 au hasard, en ignorant ses conditions d'Invocation.",
            ),
            "it": (
                "All'inizio del Duello, Evoca Specialmente 1 Mostro Rituale casuale dal tuo Extra Deck, ignorando le sue condizioni di Evocazione.",
                "Una volta per Duello, durante la Standby Phase di qualsiasi giocatore, se hai un Mostro Rituale nel tuo Extra Deck: Evocane Specialmente 1 a caso, ignorando le sue condizioni di Evocazione.",
            ),
            "ja": (
                "デュエル開始時に、自分のEXデッキからランダムな儀式モンスター1体を召喚条件を無視して特殊召喚する。",
                "デュエル中に1度、お互いのスタンバイフェイズに、自分のEXデッキに儀式モンスターがある場合、その中からランダムに1体を召喚条件を無視して特殊召喚する。",
            ),
            "ko": (
                "듀얼 개시시에, 자신의 엑스트라 덱에서 무작위 의식 몬스터 1장을 소환 조건을 무시하고 특수 소환한다.",
                "듀얼 중에 1번, 서로의 스탠바이 페이즈에, 자신의 엑스트라 덱에 의식 몬스터가 있을 경우, 그 중에서 무작위로 1장을 소환 조건을 무시하고 특수 소환한다.",
            ),
            "pt": (
                "No começo do Duelo, Invoque por Invocação-Especial 1 Monstro de Ritual aleatório do seu Deck Adicional, ignorando as condições de Invocação dele.",
                "Uma vez por Duelo, durante a Fase de Apoio de qualquer jogador, se você tiver um Monstro de Ritual no seu Deck Adicional: Invoque por Invocação-Especial 1 deles aleatoriamente, ignorando as condições de Invocação dele.",
            ),
            "zh": (
                "决斗开始时，从自己的额外卡组把随机1只仪式怪兽无视召唤条件特殊召唤。",
                "每场决斗1次，双方的准备阶段，自己的额外卡组有仪式怪兽的场合，从中随机把1只无视召唤条件特殊召唤。",
            ),
            "zh-tw": (
                "決鬥開始時，從自己的額外牌組將隨機1隻儀式怪獸無視召喚條件特殊召喚。",
                "每場決鬥1次，雙方的準備階段，自己的額外牌組有儀式怪獸的場合，從中隨機將1隻無視召喚條件特殊召喚。",
            ),
            "ar": (
                "في بداية المبارزة، استدعِ وحش طقوس عشوائيًا واحدًا استدعاءً خاصًا من مجموعتك الإضافية، متجاهلًا شروط استدعائه.",
                "مرة واحدة في كل مبارزة، أثناء مرحلة الاستعداد لأي لاعب، إذا كان لديك وحش طقوس في مجموعتك الإضافية: استدعِ 1 منها عشوائيًا استدعاءً خاصًا، متجاهلًا شروط استدعائه.",
            ),
            "tr": (
                "Düellonun başında, Ekstra Destenden rastgele 1 Ritüel Canavarını Çağırma koşullarını yok sayarak Özel Çağır.",
                "Düello başına bir kez, herhangi bir oyuncunun Bekleme Aşaması sırasında, Ekstra Destende bir Ritüel Canavarı varsa: Rastgele 1 tanesini Çağırma koşullarını yok sayarak Özel Çağır.",
            ),
        },
    ),
}


def source_text(key):
    import relic_fusions, relics_dec9, relics_dec10, artifact_expansion  # noqa: F401
    from content import ARTIFACTS

    if SOURCES[key] == "artifact_expansion.py":
        return ARTIFACTS[key][2]
    for mod in (relic_fusions, relics_dec9, relics_dec10):
        for k, _, t, *_ in mod.FUSED:
            if k == key:
                return t
    raise KeyError(key)


def rewrite_sources():
    """The English in the relic modules. An escaped apostrophe reads the same in single- and double-quoted literals."""
    for key, (old, new, _) in CHANGES.items():
        path = ROOT / SOURCES[key]
        src = path.read_bytes().decode("utf-8")
        lit_old, lit_new = old.replace("'", "\\'"), new.replace("'", "\\'")
        if lit_new in src:
            continue
        assert src.count(lit_old) == 1, (key, src.count(lit_old))
        path.write_bytes(src.replace(lit_old, lit_new, 1).encode("utf-8"))


def main(base=ROOT / "assets/data/i18n"):
    base = Path(base)
    pairs = {}
    for key, (old, new, langs) in CHANGES.items():
        full = source_text(key)
        assert new in full, (key, "run with --source first")
        pairs[key] = (full.replace(new, old, 1), full, langs)
    for lang in LANGS:
        path = base / f"ui/{lang}.json"
        table = json.loads(path.read_text(encoding="utf-8-sig"))
        changed = False
        for key, (old_full, new_full, langs) in pairs.items():
            if new_full in table:
                continue
            assert old_full in table, (lang, key)
            o, n = langs[lang]
            assert table[old_full].count(o) == 1, (lang, key, table[old_full])
            table[new_full] = table[old_full].replace(o, n, 1)
            changed = True
        if changed:
            path.write_text(
                json.dumps(table, ensure_ascii=False, indent=1) + "\n",
                encoding="utf8",
                newline="\n",
            )
    path = base / "catalog.json"
    rows = json.loads(path.read_text(encoding="utf-8-sig"))
    have = {(r["group"], r["en"]) for r in rows}
    new_rows = [
        {
            "group": "relic",
            "en": re.sub(r"\s+", " ", full).strip(),
            "kind": "exact",
            "ctx": f"relic effect ({key})",
        }
        for key, (_, full, _) in pairs.items()
        if ("relic", re.sub(r"\s+", " ", full).strip()) not in have
    ]
    if new_rows:
        rows += new_rows
        path.write_text(
            json.dumps(rows, ensure_ascii=False, indent=1) + "\n",
            encoding="utf8",
            newline="\n",
        )
    print("standby relic terms:", len(pairs), "relics,", len(new_rows), "catalog rows")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--source"]
    if "--source" in sys.argv:
        rewrite_sources()
    main(*args)
