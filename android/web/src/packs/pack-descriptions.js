// What each booster holds, in a few sentences (user, Dec 23): the pack window shows it above the archetype and
// Type/Attribute counts. Real sets are summed up from their Yugipedia entries in my own words; the game's own packs say
// which decks they build. Short on purpose (user, Dec 23: just an overview); **word** is shown bold. Each is one whole
// string so it translates as one run (i18n catalog, ui/<lang>.json).
// A mod pack can give its own `description` in packs.json; a pack with none shows only the counts.
import { allCardsPackDescription } from "./pack-inspection.js";

export const PACK_DESCRIPTIONS = {
  "EN-LOB":
    "The **first English set** (2002). Home of **Blue-Eyes White Dragon**, **Exodia** and **Dark Magician**, plus staples like **Raigeki** and **Pot of Greed**. Mostly **Normal Monsters** for simple beatdown.",
  "EN-MRD":
    "The **second English set** (2002). Brings **Summoned Skull**, **Gate Guardian** and **Harpie Lady Sisters**, plus classics like **Mirror Force**, **Heavy Storm** and **Change of Heart**.",
  "EN-MRL":
    "**Spell Ruler** (2002), a set full of **Spells**. Starts the **Toon** cards, **Relinquished** and **Gravekeeper's Servant**, plus **Snatch Steal**, **Mystical Space Typhoon** and **Megamorph**.",
  "EN-PSV":
    "**Pharaoh's Servant** (2002). Brings **Jinzo**, **Buster Blader**, **Thousand-Eyes Restrict** and **Gearfried**, plus strong cards like **Call of the Haunted**, **Premature Burial** and **Limiter Removal**.",
  "EN-LON":
    "**Labyrinth of Nightmare** (2003). Home of **Destiny Board**, **Masked Beast** cards and **Dark Necrofear**, plus **Torrential Tribute** and **Magic Cylinder**. Many **Fiends** and **Fairies**.",
  "EN-LOD":
    "**Legacy of Darkness** (2003). Brings the **Spirit** monsters and **Yata-Garasu**, **Dragon** support like **Luster Dragon #2**, and **Warrior** cards like **Reinforcement of the Army** and **The A. Forces**.",
  "EN-PGD":
    "**Pharaonic Guardian** (2003). Home of **Gravekeepers**, **Dark Scorpions** and **Zombies**, plus **Book of Moon**, **Ring of Destruction** and **Spirit Reaper**.",
  "EN-MFC":
    "**Magician's Force** (2003). Brings **Dark Magician Girl**, **Spell Counter** Spellcasters, the **XYZ Union** machines and **Amazoness**, plus **Breaker the Magical Warrior**.",
  "EN-DCR":
    "**Dark Crisis** (2003). Home of the **Archfiends**, **Exodia Necross** and **Different Dimension** cards, plus **Skill Drain** and **Dark Master - Zorc**.",
  "EN-IOC":
    "**Invasion of Chaos** (2004). Brings the **Chaos** monsters: **Black Luster Soldier - Envoy of the Beginning** and **Chaos Emperor Dragon**, plus **Dark Magician of Chaos** and many **banish** cards.",
  "EN-TP4":
    "**Tournament Pack** cards (2003). A mix of older **Warriors**, **Insects** and **Dragons** with useful cards like **Big Shield Gardna**, **Royal Decree** and **Morphing Jar**.",
  "JP-SM":
    "**Spell of Mask** (2001), a Japanese set. Home of the **Masked Beast** cards, **Revival Jam** and **Darklord Marie**, plus **Torrential Tribute**.",
  "JP-LN":
    "**Labyrinth of Nightmare** (2001), a Japanese set. Home of **Destiny Board** and its **Spirit Messages**, **Dark Necrofear** and **Dark Magician**.",
  "JP-SC":
    "**Struggle of Chaos** (2001), a Japanese set. **Dragons** and **Fiends**: **Luster Dragon #2**, **Tyrant Dragon**, **Dark Ruler Ha Des** and **Summoned Skull**.",
  "JP-MA":
    "**Mythological Age** (2001), a Japanese set. Home of the **Spirit** monsters like **Yamata Dragon** and **Susa Soldier**, plus **Airknight Parshath** and **Black Skull Dragon**.",
  "JP-PH":
    "**Pharaonic Guardian** (2002), a Japanese set. **Zombies** and **Dark Scorpions**: **Don Zaloog**, **Fushioh Richie**, **Book of Life** and **Guardian Sphinx**.",
  "JP-301":
    "**The New Ruler** (2002), a Japanese set. Home of the **Gravekeepers** and **Necrovalley**, plus **Red-Eyes B. Dragon** and **Mystical Knight of Jackal**.",
  "JP-302":
    "**Advent of Union** (2002), a Japanese set. Home of the **Union** monsters and the **XYZ-Dragon Cannon** machines, plus **Dark Blade** and **Paladin of White Dragon**.",
  "JP-303":
    "**Champion of Black Magic** (2002), a Japanese set. **Spellcasters** with **Spell Counters**, **Dark Paladin**, **Amazoness** and **Buster Blader**.",
  "JP-304":
    "**Power of the Guardian** (2002), a Japanese set. The **Guardian** monsters and their weapons, **Different Dimension** cards, **Exodia Necross** and **Skill Drain**.",
  "JP-305":
    "**Threat of the Dark Demon World** (2003), a Japanese set. Home of the **Archfiends** with **Terrorking Archfiend**, plus **Dark Master - Zorc**.",
  "JP-306":
    "**Controller of Chaos** (2003), a Japanese set. The **Chaos** monsters: **Envoy of the Beginning**, **Chaos Emperor Dragon** and **Magician of Black Chaos**.",
  "JP-307":
    "**Invader of Darkness** (2003), a Japanese set. **Dark Magician of Chaos**, **Exodia**, **Levia-Dragon - Daedalus** and **Dimension Fusion**.",
  "JP-308":
    "**The Sanctuary in the Sky** (2003), a Japanese set. **Fairies** with **The Sanctuary in the Sky** and the **Agents**, plus **Jinzo**, **Zaborg** and **Enemy Controller**.",
  "JP-309":
    "**Pharaoh's Inheritance** (2004), a Japanese set. **Spirit of the Pharaoh**, **Dark Magic Attack** and the **Anubis** cards, plus **Gaia the Dragon Champion**.",
  "JP-BC":
    "**Booster Chronicle** (2001), a Japanese reprint of early favourites: **Graceful Charity**, **Gemini Elf**, **Axe Raider** and **Cyber-Stein**.",
  "JP-DL1":
    "**Duelist Legacy Volume.1** (2002), a big Japanese reprint. **Toons**, **Jinzo**, **Buster Blader** and many strong **Spells** like **Snatch Steal** and **Mystical Space Typhoon**.",
  "JP-DL2":
    "**Duelist Legacy Volume.2** (2002), a big Japanese reprint of the classics: **Blue-Eyes White Dragon**, **Exodia**, **Dark Magician**, **Pot of Greed** and **Raigeki**.",
  "JP-DL3":
    "**Duelist Legacy Volume.3** (2002), a big Japanese reprint. **Destiny Board**, **Masked Beast**, **Thousand-Eyes Restrict** and **Torrential Tribute**.",
  "JP-DL4":
    "**Duelist Legacy Volume.4** (2003), a big Japanese reprint. **Toons**, **Gemini Elf**, **Time Wizard**, **Heavy Storm** and **Mirror Force**.",
  "JP-DL5":
    "**Duelist Legacy Volume.5** (2003), a big Japanese reprint. **Spirits**, **Dragons**, **Zombies** and **Warriors** like **Freed** and **Exiled Force**.",
  "JP-PP7":
    "A collection of **Premium Pack** cards (Japan). Big names like **Dark Magician**, **Black Luster Soldier**, **Gate Guardian**, **Exodia** and **Crush Card Virus**.",
  "DRAFT-YAMI-YUGI":
    "**Yami Yugi**'s cards. Builds **Dark Magician**, **Black Luster Soldier**, **Exodia** or **Magnet Warrior** decks, with lots of **staples**.",
  "DRAFT-YUGI-MUTO":
    "**Yugi Muto**'s cards. **Warriors** with **Gaia**, **Black Luster Soldier** and **LV** monsters like **Mystic Swordsman** and **Horus**. Good at **flexible beatdown**.",
  "DRAFT-MAI-VALENTINE":
    "**Mai Valentine**'s cards. **Harpies** and **Winged Beasts**, plus **Amazoness** and **Ninja** Warriors. Good at **Harpie** combos and **Spell/Trap removal**.",
  "DRAFT-ANUBIS":
    "**Anubis**'s cards. **Rocks** and **Zombies** with the **Sphinx** monsters. Good at **defense** and **flip** tricks.",
  "DRAFT-ARKANA":
    "**Arkana**'s cards. Almost all **Spellcasters**: **Dark Magician**, **Dark Magician Girl** and **Spell Counter** magicians. Good at **Spell** combos.",
  "DRAFT-BANDIT-KEITH":
    "**Bandit Keith**'s cards. A **Machine** deck with **Limiter Removal**, **Jinzo** and **B.E.S.** monsters. Good at **big attacks**.",
  "DRAFT-BONZ":
    "**Bonz**'s cards. A **Zombie** deck with **Vampire Lord** and **Ryu Kokki**. Good at **reviving** monsters from the Graveyard.",
  "DRAFT-DUKE-DEVLIN":
    "**Duke Devlin**'s cards. **Dice** and **luck** cards with **Machines**, **Jars** and **Gatling Dragon**. Good at **gambling** for big swings.",
  "DRAFT-ESPA-ROBA":
    "**Espa Roba**'s cards. **Machines** and **Thunder** monsters with **Jinzo** and **Satellite Cannon**. Good at **Trap-proof** attacks.",
  "DRAFT-ISHIZU-ISHTAR":
    "**Ishizu Ishtar**'s cards. **Fairies** with **Airknight Parshath**, **Gravekeepers** and **Sphinx** monsters. Good at **Graveyard** control.",
  "DRAFT-JOEY-WHEELER":
    "**Joey Wheeler**'s cards. **Warriors** and **Red-Eyes** with **luck** cards. Good at **Warrior beatdown** and **Fusions**.",
  "DRAFT-LUMIS-AND-UMBRA":
    "**Lumis and Umbra**'s cards. A **Fiend** deck with the **Masked Beast** cards. Good at **Ritual** plays and **removal**.",
  "DRAFT-MAKO-TSUNAMI":
    "**Mako Tsunami**'s cards. **Aqua**, **Fish** and **Sea Serpents** with **Umi** and **Legendary Fisherman**. Good at **water** field control.",
  "DRAFT-MARIK-ISHTAR":
    "**Marik Ishtar**'s cards. **Fiends** and **traps** with **Slifer** and **Ra**. Good at **control** and **Spell/Trap** tricks.",
  "DRAFT-MAXIMILLION-PEGASUS":
    "**Maximillion Pegasus**'s cards. **Toons** and **Spellcasters** with **Thousand-Eyes Restrict** and **Relinquished**. Good at **tricky** control.",
  "DRAFT-MOKUBA-KAIBA":
    "**Mokuba Kaiba**'s cards. Almost all **Dragons**: **Blue-Eyes**, **Luster Dragons** and **LV** dragons. Good at **Dragon beatdown**.",
  "DRAFT-NOAH-KAIBA":
    "**Noah Kaiba**'s cards. **Spirit** monsters, **Fairies** and **Rocks** with **The Creator**. Good at **bouncing** and **controlling** the field.",
  "DRAFT-ODION":
    "**Odion**'s cards. A **Trap** deck with **Zombies**, **Gravekeepers** and **Gadgets**. Good at **Trap-heavy** defense.",
  "DRAFT-PANIK":
    "**PaniK**'s cards. A **Fiend** deck with **Dark Ruler Ha Des** and **Archfiends**. Good at **dark** beatdown.",
  "DRAFT-PARADOX-BROTHERS":
    "**Paradox Brothers**' cards. **Gate Guardian** and its parts, **Monarchs** and big **Dragons**. Good at **heavy** monsters and **staples**.",
  "DRAFT-RAFAEL":
    "**Rafael**'s cards. **Guardians** with their **weapons**, **Gadgets** and **Warriors**. Good at **defense** and **Equips**.",
  "DRAFT-REBECCA-HAWKINS":
    "**Rebecca Hawkins**'s cards. A **Dragon** deck with **Luster Dragons**, **Tyrant Dragon** and **King Dragun**. Good at **Dragon beatdown**.",
  "DRAFT-REX-RAPTOR":
    "**Rex Raptor**'s cards. **Dinosaurs** and **Reptiles** with **Black Tyranno** and **Red-Eyes**. Good at **raw ATK**.",
  "DRAFT-SERENITY-WHEELER":
    "**Serenity Wheeler**'s cards. **Fairies** and **Dragons** with the **Agents** and **Archlord Zerato**. Good at **LIGHT** support.",
  "DRAFT-SETO-KAIBA":
    "**Seto Kaiba**'s cards. **Blue-Eyes**, **Dragons** and the **XYZ** machines with **Obelisk**. Good at **big Dragon** beatdown.",
  "DRAFT-SHADI":
    "**Shadi**'s cards. **Spellcasters** and **Rocks** with **Millennium** cards and **The Creator**. Good at **flip** and **control**.",
  "DRAFT-SOLOMON-MUTO":
    "**Solomon Muto**'s cards. **Spellcasters** and classics like **Blue-Eyes** and **Dark Magician**, plus **Ultimate Insect** LV. Good at a **mixed** classic deck.",
  "DRAFT-TEA-GARDNER":
    "**Tea Gardner**'s cards. **Fairies** and **Spellcasters** with **Dark Magician Girl**. Good at **LP gain** and **protection**.",
  "DRAFT-TRISTAN-TAYLOR":
    "**Tristan Taylor**'s cards. **Warriors** with **Reinforcement of the Army**, **Robo** cards and **Ninjas**. Good at **Warrior beatdown**.",
  "DRAFT-WEEVIL-UNDERWOOD":
    "**Weevil Underwood**'s cards. An **Insect** deck with **Great Moth** and **Ultimate Insect** LV. Good at **Insect** tricks.",
  "DRAFT-YAMI-BAKURA":
    "**Yami Bakura**'s cards. **Fiends** and **Zombies** with **Dark Necrofear** and **Destiny Board**. Good at **Graveyard** tricks.",
  "DRAFT-YAMI-MARIK":
    "**Yami Marik**'s cards. **Fiends** and **Pyros** with **Ra**, **Monarchs** and **burn** cards. Good at **direct damage**.",
  "EN-DR1":
    "**Dark Revelation Volume 1** (2005), a big reprint of **Pharaonic Guardian**, **Magician's Force** and **Dark Crisis**: **Gravekeepers**, **Archfiends**, **Spellcasters** and **XYZ** machines.",
  "EN-DB1":
    "**Dark Beginning 1** (2004), a big reprint of the **early sets**: **Blue-Eyes**, **Exodia**, **Dark Magician**, **Jinzo** and many **staples**.",
  "EN-FET":
    "**Flaming Eternity** (2005). **Sacred Phoenix of Nephthys**, **Gearfried the Swordmaster**, **Blast Magician** and **Spell Counter** cards.",
  "EN-RDS":
    "**Rise of Destiny** (2004). **The Creator**, **Machines** like **Perfect Machine King**, **LV** swordsmen and **Thestalos**.",
  "EN-SOD":
    "**Soul of the Duelist** (2004). Home of the **LV** monsters: **Horus**, **Armed Dragon**, **Mystic Swordsman**, plus **Ojama King** and **Mobius**.",
  "EN-AST":
    "**Ancient Sanctuary** (2004). **Fairies** with **The Sanctuary in the Sky** and the **Agents**, **Spirit of the Pharaoh** and **Anubis** cards.",
  "JP-BE2":
    "**Beginner's Edition 2** (2004), a big Japanese reprint. **Spirits**, **Warriors**, **Fiends** and staples like **Graceful Charity** and **Mirror Force**.",
  "JP-EE2":
    "**Expert Edition Volume.2** (2005), a big Japanese reprint. **Chaos** monsters, **Agents**, **Anubis** cards and **Dark Magician of Chaos**.",
  "JP-LEC":
    "A collection of **Limited Edition** cards (Japan). **Magician's Valkyria**, the **Gadgets**, **Queen's**, **King's** and **Jack's Knight**, and many **promo** classics.",
  "DRAFT-DARTZ":
    "**Dartz**'s cards. **Chaos** monsters with **LIGHT** and **DARK** pieces, **D.D.** banishing and **Fairies**. Good at **removal** and **banishing**.",
  "CUSTOM-NIGHTMARE-LEGION":
    "**Fiends** and **Zombies**. Builds **Vampire** or **Archfiend** decks. Good at **reviving** monsters and **Tribute** plays.",
  "CUSTOM-KNIGHTS-AND-MAGI":
    "**Warriors** and **Spellcasters**. Builds **Warrior beatdown**, **Dark Magician**, **Amazoness** or **Toon** decks. Good at **ATK boosts** and **searching** its monsters.",
  "CUSTOM-HEAVENS-WRATH":
    "**Dragons**, **Fairies** and the **Egyptian Gods**. Builds **Blue-Eyes**, **Red-Eyes** or **Fairy** decks. Good at **huge monsters**.",
  "CUSTOM-SAVAGE-WILDS":
    "**Beasts**, **Insects** and **Dinosaurs**. Builds **Insect**, **Beast** or **Dinosaur** decks. Good at **strong early attackers**.",
  "CUSTOM-STONE-AND-STEEL":
    "**Machines** and **Rocks**. Builds **Machine**, **Magnet Warrior** or **Sphinx** decks. Good at **tough defense** and **big attacks**.",
  "CUSTOM-STORM-TIDE":
    "**Aqua**, **Fish** and **Thunder**. Builds **Umi** and **Legendary Ocean** decks. Good at **WATER** field power.",
  "CUSTOM-FORTUNES-GAMBIT":
    "**Luck** and **dice** cards. Builds **coin-toss**, **dice** and **Jar** decks. Good at **card draw** and **big swings**.",
  "CUSTOM-STINKERS":
    "**Weak** and **odd** cards nobody plays. A fun **challenge** pack.",
};

export function packDescription(p) {
  if (!p) return "";
  return (
    PACK_DESCRIPTIONS[p.id] ||
    allCardsPackDescription(p) ||
    (typeof p.description === "string" ? p.description.trim() : "")
  );
}
