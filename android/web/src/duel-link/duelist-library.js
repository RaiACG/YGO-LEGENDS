// What the roguelike takes from "Rogue Duelist All-in-One" (tKwNw, https://github.com/tKwNw/Rogue-Duelist-All-In-One):
// its duelists, decks and relics, which android/godot/scripts/duelist_library.gd downloads. Its packs and shop decks stay
// there: this game keeps its own.

// The mod's duelists a run meets: each show's main cast (user, 2026-12-25), like game/run/cast.py for the game's own. The
// others stay in the files, where the mod's rules look for them, but nobody meets or picks them.
export const CAST = [
  "rd-gx-01", // Jaden Yuki
  "rd-gx-02", // Zane Truesdale
  "rd-gx-03", // Aster Phoenix
  "rd-gx-04", // Jesse Anderson
  "rd-gx-05", // Chazz Princeton
  "rd-gx-06", // Alexis Rhodes
  "rd-gx-07", // Dr. Vellian Crowler
  "rd-gx-09", // Yubel
  "rd-gx-10", // Bastion Misawa
  "rd-gx-12", // Syrus Truesdale
  "rd-gx-13", // Tyranno Hassleberry
  "rd-gx-14", // Sartorius Kumar
  "rd-gx-55", // Supreme King Jaden
  "rd-5ds-01", // Yusei Fudo
  "rd-5ds-02", // Jack Atlas
  "rd-5ds-03", // Crow Hogan
  "rd-5ds-04", // Akiza Izinski
  "rd-5ds-05", // Leo
  "rd-5ds-06", // Luna
  "rd-5ds-08", // Dark Signer Kalin Kessler
  "rd-5ds-09", // Antinomy
  "rd-5ds-10", // Dark Signer Carly Carmine
  "rd-5ds-11", // Dark Signer Rex Goodwin
  "rd-5ds-16", // Aporia
  "rd-5ds-17", // Paradox
  "rd-5ds-40", // Sherry LeBlanc
  "rd-zexal-01", // Yuma and Astral
  "rd-zexal-04", // Reginald "Shark" Kastle
  "rd-zexal-07", // Kite Tenjo
  "rd-zexal-09", // Trey
  "rd-zexal-10", // Quattro
  "rd-zexal-11", // Quinton
  "rd-zexal-12", // Rio Kastle
  "rd-zexal-20", // Alito
  "rd-zexal-22", // Vector
  "rd-zexal-23", // Dumon
  "rd-zexal-24", // Mizar
  "rd-arcv-01", // Yuya Sakaki
  "rd-arcv-02", // Zuzu Boyle
  "rd-arcv-03", // Gong Strong
  "rd-arcv-04", // Sylvio Sawatari
  "rd-arcv-05", // Declan Akaba
  "rd-arcv-06", // Yuto
  "rd-arcv-07", // Sora Perse
  "rd-arcv-08", // Shay Obsidian
  "rd-arcv-09", // Lulu Obsidian
  "rd-arcv-10", // Yugo
  "rd-arcv-11", // Rin
  "rd-arcv-12", // Celina
  "rd-arcv-14", // Yuri
  "rd-vrains-01", // Playmaker and Ai
  "rd-vrains-02", // Soulburner
  "rd-vrains-03", // The Gore
  "rd-vrains-04", // Blue Angel
  "rd-vrains-05", // Varis
  "rd-vrains-06", // Ghost Gal
  "rd-vrains-08", // Akira Zaizen
  "rd-vrains-09", // Spectre
  "rd-vrains-65", // Bohman
];

// Relics whose picture shows a card that already stands for another relic: the card they show here.
const OWN_ART = {
  rd_all_01: 59353647, // Amazoness Pet Liger King
  rd_all_02: 25861589, // Aroma Blend
  rd_all_03: 46874015, // Return of the Six Samurai
  rd_all_04: 24285858, // Gladiator's Return
  rd_all_05: 81994591, // Diamond Core of Koa'ki Meiru
  rd_all_06: 37890974, // Training Fur Hire, Fur All Your Training Needs
  rd_all_07: 15754711, // Dragonmaid Send-Off
  rder_ar_007: 99249638, // Union Driver
  rder_ar_023: 41578483, // Millennium-Eyes Restrict
  rder_ar_062: 32022366, // Gravity Axe - Grarl
  rder_ar_069: 71645242, // Black Garden
  rder_ar_103: 27243130, // Forbidden Lance
  rder_ar_104: 64043465, // Obliterate!!!
  rder_ar_106: 34853266, // Tsukuyomi
  rder_ar_110: 25652259, // Queen's Knight
  rder_ar_113: 40605147, // Solemn Strike
  cursed_rder_av_24: 21900719, // Twin Swords of Flashing Light - Tryce
  rder_ar_010: 92001300, // Ancient Gear Castle
  rder_ar_044: 9418534, // Jinzo - Returner
  rder_ar_048: 23015896, // Fire King High Avatar Garunix
  rder_ar_232: 93599951, // Dark Spirit of the Silent
  rder_ar_233: 269012, // Mound of the Bound Creator
  rder_gx_01: 37469904, // Duelist Alliance
  rder_gx_05: 72029628, // Fragment Fusion
  rder_gx_14: 6498706, // Fusion Deployment
  rder_gx_21: 25518020, // Machine Assembly Line
  cursed_rder_gx_24: 7153114, // Field Barrier
  rder_ar_031: 93554166, // Dark World Lightning
  rder_ar_033: 28985331, // Armageddon Knight
  rder_ar_308: 83235263, // Tyranno Infinity
  rder_ar_230: 55623480, // Fairy Tail - Snow
  rd_vanguard_crest: 22609617, // Mataza the Zapper
  rd_bastion_crest: 44209392, // Castle Walls
  rd_crossguard_saber: 17814387, // Reinforcements
  rd_countermarch_drum: 28378427, // Damage Condenser
  rd_rearguard_tack: 75372290, // Total Defense Shogun
  cursed_rd_banner_of_the_rout: 61127349, // Big Bang Shot
  rd_siege_standard: 98045062, // Enemy Controller
  rd_field_medics_stitch: 22377815, // Aquarian Alessa
  rd_first_aid_seal: 43250041, // Draining Shield
  rd_spare_bandages: 20871001, // Blue Medicine
  cursed_rd_borrowed_pulse: 98299011, // Gift of The Mystical Elf
  cursed_rd_tourniquet_of_debt: 44584775, // Damage = Reptile
  rd_pulse_of_the_narrow_margin: 88789641, // Hallowed Life Barrier
  rd_kindling_lens: 36468556, // Ceasefire
  rd_sulfur_flake: 102380, // Lava Golem
  rd_pitch_wick: 96851799, // Hinotama Soul
  rd_flint_scrip: 56260110, // Raimei
  cursed_rd_recoil_kiln: 45985838, // Solar Flare Dragon
  rd_backdraft_engine: 76459806, // Volcanic Rocket
  rd_charcoal_relay: 60806437, // UFO Turtle
  rd_reserve_sleeve: 48539234, // Appropriate
  rd_trade_quill: 38120068, // Trade-In
  rd_unsent_letter: 44763025, // Delinquent Duo
  rd_loose_leaf: 94163677, // Infinite Cards
  cursed_rd_empty_satchel_clause: 99177923, // Infernity Archfiend
  cursed_rd_last_page_bargain: 49238328, // Pot of Extravagance
  rd_scribes_second_draft: 49140998, // A Feather of the Phoenix
  rd_reroll_ticket_stub: 76895648, // Dangerous Machine Type-6
  rd_spare_change_tray: 87102774, // Golden Ladybug
  cursed_rd_credit_without_collateral: 42703248, // Giant Trunade
  rd_quartermasters_refund: 66865880, // Marshmallon Glasses
  rd_bait_latch: 3027001, // Fake Trap
  rd_listening_tube: 51482758, // Remove Trap
  rd_brass_concealment: 2047519, // Hidden Soldiers
  cursed_rd_salt_in_the_hinges: 55256016, // Judgment of Anubis
  rd_prepared_crossfire: 98239899, // Blast with Chain
  rd_grave_ribbon: 9064354, // Dark Factory of More Production
  rd_last_rites_bell: 4178474, // Raigeki Break
  rd_pallbearers_cord: 42534368, // Silent Doom
  rd_gravewax_seal: 35539880, // Birthright
  cursed_rd_gravelock_covenant: 16762927, // Gravekeeper's Servant
  rd_exile_toll: 36584821, // Gren Maju Da Eiza
  rd_lost_signal: 88240808, // Kycoo the Ghost Destroyer
  rd_far_shore_compass: 95194279, // Dimension Distortion
  rd_farside_receipt: 24508238, // D.D. Crow
  rd_stewards_oath: 51945556, // Zaborg the Thunder Monarch
  rd_altar_bell: 17444133, // Kaiser Sea Horse
  cursed_rd_costly_procession: 43422537, // Double Summon
  rd_material_salvage_clamp: 14644902, // Summoner of Illusions
  rd_second_casting: 89312388, // Elemental HERO Prisma
  rd_casting_chamber_encore: 71490127, // Dragon's Mirror
  rd_ceremony_pin: 54094821, // Ritual Buster
  rd_processional_wick: 60365591, // Shinato's Ark
  rd_waxed_invocation: 59820352, // Earth Chant
  rd_votive_stitch: 86327225, // Shinato, King of a Higher Plane
  rd_collared_offering: 97642679, // Dark Master - Zorc
  rd_tangle_reel: 52971673, // Token Sundae
  cursed_rd_hollow_company: 63442604, // Physical Double
  cursed_rd_disposable_army: 39238953, // Lullaby of Obedience
  rd_hinged_visor: 31785398, // Ready for Intercepting
  rd_understone_spring: 2694423, // Medusa Worm
  rd_dust_inspector: 74713516, // Dark Mimic LV1
  rd_dust_bounty: 78706415, // Fiber Jar
  rd_rotating_panel: 41872150, // Swarm of Locusts
  cursed_rd_eyes_beneath_stone: 3510565, // Stealth Bird
  rd_wand_of_the_understudy: 80304126, // Magician's Valkyria
  cursed_rd_backstage_hex: 82404868, // Dark Magic Veil
  rd_curtain_of_the_black_reprise: 50755, // Magician's Circle
  rd_burst_shutter: 17658803, // Luster Dragon #2
  rd_sky_ivory_receipt: 88241506, // Maiden with Eyes of Blue
  rd_white_summit_throne: 43973174, // The Flute of Summoning Dragon
  rd_feathered_towline: 53567095, // Icarus Attack
  rd_draft_catcher: 78636495, // Slate Warrior
  cursed_rd_sisters_toll: 80316585, // Cyber Harpie Lady
  rd_aerie_of_the_first_feather: 90219263, // Elegant Egotist
  rd_sisters_buckler: 55821894, // Amazoness Fighter
  rd_arena_laurel: 84539520, // Amazoness Princess
  rd_embalmers_key: 30213599, // Gravekeeper's Descendant
  rd_surveyor_of_the_tomb: 99690140, // Gravekeeper's Vassal
  cursed_rd_vacant_tomb_oath: 30450531, // Rite of Spirit
  cursed_rd_paper_kingdom_debt: 89997728, // Toon Table of Contents
  rd_castle_of_the_second_panel: 79875176, // Toon Cannon Soldier
  rd_green_gear_oil: 13839120, // Yellow Gadget
  rd_mass_production: 36623431, // Iron Core of Koa'ki Meiru
  rd_start_daylight_savings: 35787450, // Eternal Dread
  rd_start_reconfiguration: 98927491, // Ambulance Rescueroid
  cursed_rd_honor_without_armor: 66362965, // The Fiend Megacyber
  cursed_rd_borrowed_grave_space: 46652477, // The Transmigration Prophecy
  cursed_rd_overfired_mold: 39980304, // Chain Material
  rd_chrysalis_boost: 16616620, // Contact
  rd_dragon_burial: 40418351, // Cyberdark Dragon
  rd_magicians_curtain_call: 36045450, // Magicians Unite
  rd_amazoness_reinforcements: 73574678, // Amazoness Blowpiper
  rd_blackwing_night_shift: 69031175, // Blackwing Armor Master
  rd_trapdoor_rehearsal: 91812341, // Traptrix Myrmeleo
  rd_cinder_fuse: 21420702, // Tri-Blaze Accelerator
  rd_neo_spacian_encore: 89943723, // Elemental HERO Neos
  rd_network_junction: 61583217, // Cynet Universe
  rd_coauthors_proof: 40854197, // Elemental HERO Absolute Zero
  rd_start_eye_of_the_storm: 57610714, // Cloudian - Eye of the Typhoon
  rd_underworld_arena: 3019642, // Cyberdark Keel
  rd_illusion_of_choice: 81843628, // Needle Worm
  rd_cloudian_rain: 17810268, // Cloudian - Acid Cloud
  rd_poison_swamp: 73899015, // Venom Snake
  rd_bone_pile: 32274490, // Skull Servant
  rd_start_illusion_gate: 70595331, // Il Blud
  rd_snake_king: 8062132, // Vennominaga the Deity of Poisonous Snakes
  rd_dark_dealings: 10802915, // Tour Guide From the Underworld
  rd_start_cyber_waste: 80033124, // Cyberdark Impact!
  rd_start_onomatopoeipaira: 26493435, // Onomatopia
  rd_start_nightingale_assemble: 8491961, // Lyrilusc - Recital Starling
  rd_start_pocket_toolbox: 92720564, // Morphtronic Boomboxen
  rd_start_the_show_must_go_on: 67696066, // Performage Trick Clown
  rd_start_tin_assembly_line: 923596, // Geargiarmor
  rd_start_ancient_excavation: 93730230, // Chronomaly Crystal Chrononaut
  rd_start_tachyon_rift: 8038143, // Tachyon Transmigration
  rd_start_celestial_choir: 91110378, // Star Seraph Sovereignty
  rd_start_helping_hand: 16223761, // Thunder Hand
  rd_start_spirit_forest: 37322745, // Naturia Forest
  rd_start_under_arrest: 84305651, // Goyo King
  rd_start_delta_accelerator: 90953320, // T.G. Hyper Librarian
  rd_start_fleur_de_lis: 84815190, // Baronne de Fleur
  rd_start_main_event: 78437364, // Gouki The Great Ogre
  rd_start_cheering_section: 48964966, // Athena
  rd_start_second_wind: 5361647, // Battlin' Boxer Glassjaw
  rd_start_bifrost_bridge: 93483212, // Odin, Father of the Aesir
  rd_start_reactor_assembly: 16898077, // Flying Fortress SKY FIRE
  rd_start_chain_sentence: 19974580, // Iron Chain Dragon
  rd_start_en_passant: 69313735, // Checkmate
  rd_start_overgrown_garden: 2956282, // Naturia Barkion
  rd_start_spell_recruitment: 39910367, // Magical Citadel of Endymion
  rd_start_imprisonment: 80769747, // Iron Chain Snake
  rd_start_ever_rising_sun: 41158734, // Apocatequil
  rd_start_zero_counter: 9059700, // Infernity Barrier
  rd_start_meklord_mobilization: 86997073, // Fortissimo the Mobile Fortress
  rd_start_wonderful_world: 1710476, // Malefic Cyber End Dragon
  rd_start_duende: 25958491, // Ancient Sacred Wyvern
  rd_5ds_majestic_road: 7841112, // Majestic Star Dragon
  rd_5ds_vylon_ascension: 48370501, // Vylon Sigma
  rd_5ds_jail_curfew: 26157485, // Iron Chain Blaster
  rd_5ds_sun_never_sets: 78552773, // Supay
  rd_5ds_naturia_thorns: 61049315, // Naturia Rosewhip
  rd_5ds_meklord_rebellion: 38522377, // Meklord Astro Dragon Asterisk
};

// Duelists of the cast who join after a run won with someone outside it: who has to win instead.
const STAND_INS = [
  ["rd-5ds-13", "Kalin Kessler", "rd-5ds-02", "Jack Atlas"],
  ["rd-5ds-14", "Carly Carmine", "rd-5ds-01", "Yusei Fudo"],
  ["rd-5ds-15", "Primo", "rd-5ds-02", "Jack Atlas"],
  ["rd-gx-15", "Jaden/Yubel", "rd-gx-01", "Jaden Yuki"],
];
// The files that say how duelists join.
const RECRUITING = /^achievements\.json$|\/progression\.py$/;
const withStandIns = (text) =>
  STAND_INS.reduce(
    (now, [key, name, other, otherName]) =>
      now
        .replaceAll(`rd_run_win_${key}`, `rd_run_win_${other}`)
        .replaceAll(`run with ${name}.`, `run with ${otherName}.`),
    text,
  );

const encoder = new TextEncoder();
const decoder = new TextDecoder();

// texts: {path: text} of the mod. Returns the files as mods/mod-merge.js reads them.
export const modFiles = (texts) =>
  new Map(
    Object.entries(texts).map(([path, text]) => [
      path,
      encoder.encode(RECRUITING.test(path) ? withStandIns(text) : text),
    ]),
  );

// A card in the name of a relic's picture ("rd-icon-76925842.webp"); a shorter number only counts pictures.
const CARD_NUMBER = /\d{4,}/;

// The card each of the mod's relics shows: the one its picture was made from ("rd-icon-<card id>.webp"), like the game's
// own relics (relic-cards.js), or another one where that card already stands for a relic. taken: {relic: card id}.
export function relicCards(mod, taken) {
  const { add } = JSON.parse(decoder.decode(mod.files.get("relics.json")));
  const used = new Set(Object.values(taken));
  const cards = {};
  for (const { key, art } of add) {
    const card = OWN_ART[key] ?? Number(CARD_NUMBER.exec(art || "")?.[0]);
    if (!card || used.has(card)) continue;
    used.add(card);
    cards[key] = card;
  }
  return cards;
}
