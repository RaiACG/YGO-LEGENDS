import { runLength, isBossRound } from "../campaign/run-shape.js";
import { relicStatTotals } from "./relic-stat-effects.js";
// Ritual Scar / Grand Ritual Altar count Ritual Summons across Duels. The run's count only grows when a Duel ends, so the
// current Duel's own summons are added while it runs (DrogarMythos, 2026-11-26: the card said -300 while it had -200).
let liveRitualSummons = 0;
// Copycat Mirror (relics_dec10_b): its copy counts as one more relic, read through Magic Mirror's copy field (with Magic
// Mirror also owned, that relic already counts it).
const withCopycat = (run, keys) =>
  keys.includes("copycat_mirror") &&
  !keys.includes("magic_mirror") &&
  run.mirror_copy
    ? [...keys, "magic_mirror"]
    : keys;
export const setLiveRitualSummons = (n) => {
  liveRitualSummons = Number(n) || 0;
};
export const ritualScarCount = (run) =>
  (run?.ritual_scar_count || 0) + liveRitualSummons;
// Name Changer's archetypes (one per copy): monsters count as them for archetype relics, as in the duel (Nistua,
// 2026-11-26: Harpie Lady Sisters' Nest showed no boost on Name Changer "Harpie" monsters).
// Relic Seal (user, Discord 2026-11-26): below Challenge Level 2 it negates half of your relics, rounded up; from Level 2 on,
// all of them. The same pick as approved_relics.seal_pick: relic indices ordered by an FNV-1a hash of the run start, loop,
// round and index, so the screen marks exactly the relics the Duel negates.
function sealHash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++)
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}
export function sealPick(run) {
  const n = (run?.artifacts || []).length,
    all = [...Array(n).keys()];
  if ((run?.challenge_level || 0) >= 2) return all;
  const start = Math.trunc(Number(run?.started_at) || 0);
  return all
    .map((i) => [
      sealHash(`seal:${start}:${run.loop || 0}:${run.round || 0}:${i}`),
      i,
    ])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .slice(0, Math.ceil(n / 2))
    .map((x) => x[1])
    .sort((a, b) => a - b);
}
export function unsealedArtifacts(run) {
  const sealed = new Set(sealPick(run));
  return (run?.artifacts || []).filter((_, i) => !sealed.has(i));
}
export const nameChanges = (run) =>
  new Set(
    (run?.name_changes || [])
      .slice(
        0,
        (run?.artifacts || []).filter((k) => k === "name_changer").length,
      )
      .map(Number),
  );
export const monsterTypes = [
  "Warrior",
  "Spellcaster",
  "Fairy",
  "Fiend",
  "Zombie",
  "Machine",
  "Aqua",
  "Pyro",
  "Rock",
  "Winged Beast",
  "Plant",
  "Insect",
  "Thunder",
  "Dragon",
  "Beast",
  "Beast-Warrior",
  "Dinosaur",
  "Fish",
  "Sea Serpent",
  "Reptile",
  "Psychic",
  "Divine-Beast",
  "Creator God",
  "Wyrm",
  "Cyberse",
  "Illusion",
];

export const attributes = {
  1: "EARTH",
  2: "WATER",
  4: "FIRE",
  8: "WIND",
  16: "LIGHT",
  32: "DARK",
  64: "DIVINE",
};

export function effectiveAttributes(c, run, index) {
  if (!(c.data.type & 1)) return [];
  // Surgery relics: the first replaces the attribute, each further relic adds one.
  const surgery = new Set();
  // Attribute Mutation and Genetic Override (fused relics): every Attribute.
  if (
    (run.artifacts || []).some(
      (a) => a === "attribute_mutation" || a === "genetic_override",
    )
  )
    return Object.values(attributes);
  for (const raw of withCopycat(run, run.artifacts || [])) {
    const id = raw === "magic_mirror" ? run.mirror_copy : raw;
    if (/^attribute_(light|dark|fire|water|wind|earth)$/.test(id || ""))
      surgery.add(id.slice(10).toUpperCase());
  }
  if (surgery.size) return [...surgery];
  const base = attributes[run.card_mods?.[index]?.[3]] || c.attribute;
  return base ? [base] : [];
}

export function frameLevelName(a, b) {
  const frame = (c) => {
    const t = c.data.type;
    return t & 1 ? (t & 64 ? 3 : t & 128 ? 2 : t & 16 ? 0 : 1) : t & 2 ? 4 : 5;
  };
  return (
    frame(a) - frame(b) ||
    (b.level || 0) - (a.level || 0) ||
    a.name.localeCompare(b.name) ||
    a.id - b.id
  );
}

export function effectiveAttribute(c, run, index) {
  return effectiveAttributes(c, run, index).join(" / ");
}
// ATK and DEF sorts, the same in solo (mobile.js draftSortedFresh), Tag, Draft Duels and the Collector editor
// (deck-editor-view.js deckOrder): monsters first, by the relic-adjusted value their tile shows (deckStats), highest
// first; then Spells before Traps, then name. stat: 0 ATK, 1 DEF. Each card's stats are worked out once per sort.
export function statOrder(indices, pool, lookup, run, info, stat) {
  const value = new Map(),
    monster = new Map(),
    kind = new Map(),
    name = new Map();
  for (const i of indices) {
    const c = lookup(pool[i]),
      t = c?.data?.type | 0,
      m = t & 1;
    monster.set(i, m);
    kind.set(i, t & 6);
    name.set(i, String(c?.name || "").toLowerCase());
    value.set(
      i,
      m ? deckStats(c, run, i, info)[stat] : stat ? Number(c?.defense) || 0 : 0,
    );
  }
  return indices.sort(
    (a, b) =>
      monster.get(b) - monster.get(a) ||
      value.get(b) - value.get(a) ||
      kind.get(a) - kind.get(b) ||
      name.get(a).localeCompare(name.get(b)) ||
      a - b,
  );
}
// Everything deckStats reads from the run besides the card, for the deck editors' cached orders (Onre64, Discord
// 2026-11-27: sorted by ATK, the Collection showed 4000 … 1400 and then 3700, 3400 …). The caches keyed only the number
// of relics and misprints, so swapping a relic, Magic Mirror's copy, DNA Rewrite's Type, Name Changer's archetype, the
// Relic Seal pick (it changes every Duel), Ritual Scar's count or a misprint's values left the order on the old stats
// while the tiles showed the new ones. A short string; the misprints' fingerprint is worked out once per card_mods object.
const modPrints = new WeakMap();
function modsPrint(mods) {
  if (!mods || typeof mods !== "object") return "";
  let p = modPrints.get(mods);
  if (p !== undefined) return p;
  let h = 0,
    n = 0;
  for (const k in mods) {
    n++;
    h = Math.imul(h ^ (Number(k) | 0), 16777619);
    const m = mods[k];
    if (Array.isArray(m))
      for (const v of m) h = Math.imul(h ^ (Number(v) | 0), 16777619);
  }
  p = n + ":" + (h >>> 0);
  modPrints.set(mods, p);
  return p;
}
export function deckStatsKey(run) {
  if (!run) return "";
  const list = (x) => (Array.isArray(x) ? x.join(",") : "");
  return [
    run.challenge_level ?? "",
    list(run.artifacts),
    list(run.curses),
    list(run.persistent_curses),
    bossStatCurses(run).join(","),
    run.mirror_copy || "",
    run.monster_type || "",
    list(run.name_changes),
    ritualScarCount(run),
    run.started_at || 0,
    run.loop || 0,
    run.round || 0,
    modsPrint(run.card_mods),
  ].join("|");
}
export function attributeOrder(indices, pool, lookup, run) {
  const values = new Map(
    indices.map((i) => [
      i,
      lookup(pool[i]).data.type & 1
        ? effectiveAttribute(lookup(pool[i]), run, i)
        : "~",
    ]),
  );
  return indices.sort(
    (a, b) =>
      Number(!(lookup(pool[a]).data.type & 1)) -
        Number(!(lookup(pool[b]).data.type & 1)) ||
      values.get(a).localeCompare(values.get(b)) ||
      frameLevelName(lookup(pool[a]), lookup(pool[b])) ||
      a - b,
  );
}

export function modifiedCard(c, run, index) {
  const m = run.card_mods?.[index];
  let race = m?.[2] ? monsterTypes[Math.log2(m[2])] : c.race;
  return {
    ...c,
    atk: Math.max(0, c.atk + (m?.[0] || 0)),
    defense: Math.max(0, c.defense + (m?.[1] || 0)),
    race: (run.artifacts?.includes("dna_rewrite") && run.monster_type) || race,
    attribute: effectiveAttribute(c, run, index),
  };
}

const escapeHtml = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const attributeIconSrc = (attribute) =>
  `assets/icons/pixel/attribute-${String(attribute).toLowerCase()}.png`;
export const typeIconSrc = (race) =>
  `assets/icons/yugipedia/types-${String(race)
    .toLowerCase()
    .replace(/[^a-z]/g, "")}.png`;
const iconImage = (src, label, className = "") =>
  `<img${className ? ` class="${className}"` : ""} src="${src}" alt="${escapeHtml(label)}" title="${escapeHtml(label)}">`;

// One line of the Faulty Printer purchase notice. Type and Attribute appear only when the misprint changed them.
export function misprintNoticeLine(m) {
  const parts = [
    `ATK ${m.atk}&#8594;${m.atk + m.datk}`,
    `DEF ${m.defense}&#8594;${m.defense + m.ddef}`,
  ];
  if (m.new_race && m.new_race !== m.race)
    parts.push(
      `Type ${escapeHtml(m.race)}&#8594;${iconImage(typeIconSrc(m.new_race), m.new_race, "misprint-notice-icon")}${escapeHtml(m.new_race)}`,
    );
  if (m.new_attribute && m.new_attribute !== m.attribute)
    parts.push(
      `Attribute ${escapeHtml(m.attribute)}&#8594;${iconImage(attributeIconSrc(m.new_attribute), m.new_attribute, "misprint-notice-icon")}${escapeHtml(m.new_attribute)}`,
    );
  return `<p>${escapeHtml(m.name)}: ${parts.join(", ")} (misprint)</p>`;
}

// Deck editor corner badges for a misprinted monster: its attribute(s) top-left, its Type top-right.
export function misprintBadges(c, run, index) {
  if (!(c.data.type & 1) || run.card_mods?.[index] === undefined) return "";
  const attributes = effectiveAttributes(c, run, index),
    race = modifiedCard(c, run, index).race;
  const label = `Misprint: ${[...attributes, race].filter(Boolean).join(", ")}`;
  return `<span class="misprint-badge misprint-attribute" aria-label="${escapeHtml(label)}">${attributes.map((a) => iconImage(attributeIconSrc(a), a)).join("")}</span>${race ? `<span class="misprint-badge misprint-type">${iconImage(typeIconSrc(race), race)}</span>` : ""}`;
}

// Preview permanent modifiers. Field/turn-dependent effects are evaluated by the duel core.

// Boss curses in the deck editor (Nori, Discord 2026-11-20): when the next duel is a boss whose curses are already known
// (boss_preview.py keeps them in run.next_boss, the ones the boss screen shows), the curses that change your monsters'
// ATK/DEF or seal your relics count in the shown stats, so a deck can be built against that boss. Solo only: Tag offers
// several bosses. Not during the duel itself, where LVL 6 already lists the boss's curse with the permanent ones.
export const STAT_CURSES = [
  "frailty",
  "hunger",
  "brittle",
  "mirror_stats",
  "relic_seal",
];
export function bossStatCurses(run) {
  const plan = run?.next_boss,
    round = run?.round || 0;
  if (
    !plan ||
    run.history_mode === "tag" ||
    run.encore_active ||
    run.stage === "duel" ||
    run.challenge_level === -1 ||
    round >= runLength(run) ||
    !isBossRound(run, round)
  )
    return [];
  if (
    plan.loop !== (run.loop || 0) ||
    plan.round !== round ||
    !Array.isArray(plan.curses)
  )
    return [];
  return plan.curses.filter((k) => STAT_CURSES.includes(k));
}
// The note under the deck count while bossStatCurses() changes the shown stats; `icon` maps a curse to its icon file.
export function bossCurseNote(run, icon) {
  const keys = [...new Set(bossStatCurses(run))];
  if (!keys.length) return "";
  return `<p class="deck-boss-curses"><span class="deck-boss-curse-icons" aria-hidden="true">${keys.map((k) => `<img src="${icon(k)}" alt="">`).join("")}</span>Card stats include the next boss's curses.</p>`;
}

export function deckStats(card, run, index, info) {
  let c = modifiedCard(card, run, index),
    a = c.atk,
    d = c.defense;
  if (run.challenge_level === -1) {
    a = card.atk;
    d = card.defense;
    if (run.artifacts?.includes("sword_and_shield")) [a, d] = [d, a];
    return [a, d];
  } // From Level 6 curses stay for the whole run, so the deck editor shows them too (doubled, as in passives.py).
  const sticky = [
      ...(run.challenge_level >= 6
        ? run.persistent_curses || run.curses || []
        : []),
      ...bossStatCurses(run),
    ],
    curses = (k) => sticky.filter((x) => x === k).length;
  const usable = curses("relic_seal")
      ? unsealedArtifacts(run)
      : run.artifacts || [],
    swords = withCopycat(run, usable).filter(
      (k) =>
        k === "sword_and_shield" ||
        (k === "magic_mirror" && run.mirror_copy === "sword_and_shield"),
    ).length;
  if ((swords + curses("mirror_stats")) % 2) [a, d] = [d, a];
  const t = c.data.type,
    l = c.level,
    cardAttributes = effectiveAttributes(card, run, index),
    inSet = (x) =>
      !!c.data.setcodes?.some((code) => (Number(code) & 0xfff) === x) ||
      (!!(t & 1) && nameChanges(run).has(x));
  // Discord Dec 19 #49 (Deds): Genetic Override treats your monsters as every Type, so every Type relic counts here, as in the
  // Duel (the deck view showed no Insect or Beast-Warrior bonus on them).
  const everyType =
      !!(t & 1) &&
      withCopycat(run, usable).some(
        (k) =>
          (k === "magic_mirror" ? run.mirror_copy : k) === "genetic_override",
      ),
    isR = (x) => (everyType ? monsterTypes.includes(x) : c.race === x);

  // Relics are counted from what their Lua does (relic-stat-effects.js; user, Dec 22): every mod relic, any game relic the
  // chain below leaves out, and every relic whose Lua is fixed amounts (its reading matches the core: the chain gave Dark
  // Magician Knight 300 of Magician Staff's 600). The chain keeps the relics whose amounts only the Duel can count, where
  // it knows more (Ritual Scar's count, Crowded Crypt's GY). "Varies" marks stats only the Duel can tell.
  const ctx = {
    race: (m) =>
      monsterTypes.some((x, i) => Math.floor(m / 2 ** i) % 2 === 1 && isR(x)),
    attr: (m) =>
      Object.entries(attributes).some(
        ([bit, x]) => m & Number(bit) && cardAttributes.includes(x),
      ),
    type: t,
    level: l,
    code: card.id,
    set: (x) =>
      [...(c.data.setcodes || []), ...(t & 1 ? nameChanges(run) : [])].some(
        (y) =>
          (Number(y) & 0xfff) === (x & 0xfff) &&
          (Number(y) & x & 0xf000) === (x & 0xf000),
      ),
  };
  const start = [a, d],
    sets = [null, null],
    finals = [null, null],
    varies = [false, false];
  const detected = (entries) => {
    const s = relicStatTotals(entries, ctx);
    a += s.atk;
    d += s.def;
    if (s.setAtk != null) sets[0] = s.setAtk;
    if (s.setDef != null) sets[1] = s.setDef;
    if (s.finalAtk != null) finals[0] = s.finalAtk;
    if (s.finalDef != null) finals[1] = s.finalDef;
    varies[0] ||= s.variesAtk;
    varies[1] ||= s.variesDef;
  };
  for (const raw of withCopycat(run, usable)) {
    const id = raw === "magic_mirror" ? run.mirror_copy : raw,
      r = info[id];
    if (!r) continue;
    const k = r.effect,
      n = Number(r.amount) || 0,
      f = r.filter || "";
    const matches =
      !f ||
      f.split("/").some(isR) ||
      cardAttributes.includes(f) ||
      (isR("Beast-Warrior") && ["Warrior", "Beast"].includes(f));
    if (r.modStats) detected(r.modStats);
    if (
      r.stats &&
      (!handTunedKinds().has(k) || r.stats.every((e) => !e.varies))
    ) {
      detected(r.stats);
      continue;
    }

    if (
      k === "atk" &&
      r.parameters?.dark_magician &&
      t & 1 &&
      (c.name.includes("Dark Magician") || nameChanges(run).has(0x10a2))
    )
      a += Number(r.parameters.dark_magician) || 0; // Magician Staff (2026-11-16)
    if (k === "atk" && matches) a += n;
    else if (k === "def") d += n;
    else if (k === "both" && matches) {
      a += n;
      d += n;
    } else if (
      (k === "normal" && t & 16) ||
      (k === "tribute" && l >= 5) ||
      (k === "small" && l <= 3)
    )
      a += n;
    else if (k === "variant_chitin_carapace" && isR("Insect")) d += 800;
    else if (k === "variant_village_banner" && l === 4) {
      a += 200;
      d += 200;
    } else if (
      (k === "approved_ritual_vestment" && t & 128) ||
      (k === "approved_fusion_insignia" && t & 64)
    ) {
      a += 300;
      d += 300;
    } else if (k === "approved_blood_crown") a += 500;
    else if (k === "approved_brittle_armor") {
      a -= 300;
      d += 900;
    } else if (k === "approved_cracked_sword") {
      a += 300;
      d -= 1000;
    } else if (k === "approved_ashen_nursery")
      a += l <= 3 ? 700 : l >= 5 ? -700 : 0;
    // Reckless Spear's -700 ATK on every monster you control (Discord Dec 1: the deck editor left it out).
    else if (k === "approved_reckless_spear") a -= 700;
    else if (k === "approved_giants_oath")
      a += l >= 5 ? 800 : l <= 4 ? -300 : 0;
    else if (k === "approved_commoners_chain") {
      const v = t & 16 ? 300 : t & 32 ? -200 : 0;
      a += v;
      d += v;
    } else if (k === "approved_zombies_bargain") a += 800;
    else if (k === "approved_warriors_vow") a += 200;
    else if (k === "approved_ritual_scar")
      a += 100 * ritualScarCount(run) - 300;
    else if (k === "approved_fusion_fever" && t & 64) a += 1000;
    // Discord Dec 19 #15 (Nori): inSet, so Name Changer's "LV" counts in the deck editor as in the Duel (Level Up Chain did).
    else if (k === "variant_swordsman_oath" && inSet(0x41)) a += 400;
    else if (k === "approved_golden_grave") d -= 400;
    else if (k === "approved_iron_silence") {
      a += 600;
      d += 600;
    }
    // Fused relics (relic_fusions.py) with permanent bonuses.
    else if (k === "fused_gaia_plate") d += 1500;
    else if (k === "fused_masterwork_blade") a += 800;
    else if (k === "fused_giant_killers_cradle" && l <= 3) a += 1000;
    else if (k === "fused_titans_covenant" && l >= 5) a += 1200;
    else if (k === "fused_commoners_crown" && t & 16) {
      a += 1000;
      d += 1000;
    } else if (k === "fused_undying_legion" && isR("Zombie")) a += 1200;
    else if (k === "fused_immortal_dark_magic" && isR("Spellcaster")) a += 600;
    else if (k === "fused_my_pride_and_soul" && isR("Dragon")) {
      a += 800;
      d += 800;
    } else if (k === "fused_grand_ritual_altar")
      a += 200 * ritualScarCount(run);
    // Archetype and card-type bonuses (Discord, 2026-11-14: Spirit Sanctuary's +500 was missing from the editor).
    else if (k === "fused_spirit_sanctuary" && t & 0x200) a += 500;
    else if (
      k === "fused_chaos_orb" &&
      cardAttributes.some((x) => x === "LIGHT" || x === "DARK")
    ) {
      a += 400;
      d += 400;
    } // ATK/DEF (Discord Dec 19 #2)
    // relics_dec9.py (2026-12-09).
    else if (k === "fused_dark_rulers_court" && isR("Fiend")) a += 600;
    else if (
      k === "fused_banner_of_the_vanguard" &&
      (isR("Warrior") || isR("Beast-Warrior"))
    )
      a += 500;
    else if (k === "fused_inferno_crown" && cardAttributes.includes("FIRE")) {
      a += 400;
      d += 400;
    } else if (k === "fused_maelstrom" && cardAttributes.includes("WATER")) {
      a += 400;
      d += 400;
    } else if (k === "fused_cyclone_crown" && cardAttributes.includes("WIND")) {
      a += 400;
      d += 400;
    } // ATK/DEF (Discord Dec 19 #2)
    else if (k === "fused_gaias_bulwark" && cardAttributes.includes("EARTH")) {
      a += 400;
      d += 400;
    } else if (
      k === "fused_wildfire" &&
      (isR("Pyro") || cardAttributes.includes("FIRE"))
    ) {
      if (isR("Pyro")) a += 600;
      if (cardAttributes.includes("FIRE")) {
        a += 200;
        d += 200;
      }
    }
    // relics_dec9b.py (2026-12-09).
    else if (
      k === "fused_apex_predator" &&
      (isR("Beast") || isR("Beast-Warrior"))
    )
      a += 500;
    else if (
      (k === "fused_harpie_nest" && inSet(0x64)) ||
      (k === "fused_amazoness_village" && inSet(0x4)) ||
      (k === "fused_zaloog_hideout" && (inSet(0x1a) || card.id === 76922029))
    )
      a += 800;
    else if (k === "fused_necrovalley_throne" && inSet(0x2e)) {
      a += 800;
      d += 800;
    } else if (
      (k === "fused_level_up_chain" && inSet(0x41)) ||
      (k === "fused_gadget_gadget" && inSet(0x51))
    )
      a += 500;
    // Toon Kingdom: Toon monsters +500 ATK (Discord, Prunk44, 2026-11-23: the preview left it out).
    else if (k === "fused_toon_kingdom" && t & 0x400000) a += 500;
    // Insect Swarm +800 ATK/DEF to Insects, Eternal Garden +800 ATK to Plants (Discord, Kingstersam and CITYDRIVER,
    // 2026-11-25: neither showed outside the field, so a fused Insect Swarm looked weaker than Chitin Carapace's +800 DEF).
    else if (k === "fused_insect_swarm" && isR("Insect")) {
      a += 800;
      d += 800;
    } else if (k === "fused_eternal_garden" && isR("Plant")) a += 800;
    // Rex Raptor's fused relics (2026-12-08); Cold Blood's +300 needs a Field Spell, so it waits for the Duel.
    else if (
      (k === "fused_pack_of_tyrants" && isR("Dinosaur")) ||
      (k === "fused_perfect_adaptation" && isR("Reptile"))
    )
      a += 600;
    // Nov 29 fused relics: their lasting bonuses (Storm Conduit's base +600 only; field-count and LP bonuses wait for the Duel).
    else if (
      (k === "fused_machine_kings_coating" && isR("Machine")) ||
      (k === "fused_storm_conduit" && isR("Thunder")) ||
      (k === "fused_ocean_dominion" &&
        ["Aqua", "Fish", "Sea Serpent"].some(isR))
    )
      a += 600;
    else if (k === "fused_living_monolith" && isR("Rock")) {
      a += 600;
      d += 600;
    } else if (k === "fused_rallying_banner" && l === 4) {
      a += 500;
      d += 500;
    } else if (k === "fused_labyrinth_bastion") d += 600;
  }

  // Doubled from LVL 2, as in passives.py (LVL 6's permanent curses always are).
  // A relic that sets ATK/DEF replaces the printed value (the boosts still add); a "final" value is the stat.
  if (sets[0] != null) a += sets[0] - start[0];
  if (sets[1] != null) d += sets[1] - start[1];
  const scale = run.challenge_level >= 2 ? 2 : 1;
  a -= scale * (200 * curses("frailty") + 100 * curses("brittle"));
  d -= scale * (300 * curses("hunger") + 200 * curses("brittle"));
  if (finals[0] != null) a = finals[0];
  if (finals[1] != null) d = finals[1];
  const out = [Math.max(0, a), Math.max(0, d)];
  if (varies[0] || varies[1]) out.varies = varies;
  return out;
}
// The relic kinds deckStats' own chain counts (its k === "..." tests): those keep their hand-tuned numbers; every other
// relic uses its detected stats. tests/js/hand-tuned-kinds.test.mjs keeps this list equal to the chain: it was once read
// from the function's own source, which formatting or minifying the file breaks.
const HAND_TUNED_KINDS = new Set([
  "sword_and_shield",
  "magic_mirror",
  "atk",
  "def",
  "both",
  "normal",
  "tribute",
  "small",
  "variant_chitin_carapace",
  "variant_village_banner",
  "approved_ritual_vestment",
  "approved_fusion_insignia",
  "approved_blood_crown",
  "approved_brittle_armor",
  "approved_cracked_sword",
  "approved_ashen_nursery",
  "approved_reckless_spear",
  "approved_giants_oath",
  "approved_commoners_chain",
  "approved_zombies_bargain",
  "approved_warriors_vow",
  "approved_ritual_scar",
  "approved_fusion_fever",
  "variant_swordsman_oath",
  "approved_golden_grave",
  "approved_iron_silence",
  "fused_gaia_plate",
  "fused_masterwork_blade",
  "fused_giant_killers_cradle",
  "fused_titans_covenant",
  "fused_commoners_crown",
  "fused_undying_legion",
  "fused_immortal_dark_magic",
  "fused_my_pride_and_soul",
  "fused_grand_ritual_altar",
  "fused_spirit_sanctuary",
  "fused_chaos_orb",
  "fused_dark_rulers_court",
  "fused_banner_of_the_vanguard",
  "fused_inferno_crown",
  "fused_maelstrom",
  "fused_cyclone_crown",
  "fused_gaias_bulwark",
  "fused_wildfire",
  "fused_apex_predator",
  "fused_harpie_nest",
  "fused_amazoness_village",
  "fused_zaloog_hideout",
  "fused_necrovalley_throne",
  "fused_level_up_chain",
  "fused_gadget_gadget",
  "fused_toon_kingdom",
  "fused_insect_swarm",
  "fused_eternal_garden",
  "fused_pack_of_tyrants",
  "fused_perfect_adaptation",
  "fused_machine_kings_coating",
  "fused_storm_conduit",
  "fused_ocean_dominion",
  "fused_living_monolith",
  "fused_rallying_banner",
  "fused_labyrinth_bastion",
]);
export function handTunedKinds() {
  return HAND_TUNED_KINDS;
}

// A stat a relic changes in ways only the Duel can tell (relicStatTotals) gets a * and says so.
export function deckCardMarkup(html, c, r, i, info) {
  const fresh = i >= (r.new_cards_from ?? r.pool.length),
    raw = c.data.type & 1 ? deckStats(c, r, i, info) : null,
    stats = raw
      ? raw.map((v, n) => ((n ? c.defense : c.atk) < 0 ? "?" : v))
      : null,
    vary = (n) => raw?.varies?.[n] && stats[n] !== "?",
    star = (n) => (vary(n) ? "*" : ""),
    said = (n) => (vary(n) ? " (relics change it in the Duel)" : "");
  return html.replace(
    "</button>",
    `${misprintBadges(c, r, i)}${fresh ? '<b class="new-card-marker">NEW</b>' : ""}${stats ? `<span class="deck-card-stats" aria-label="ATK ${stats[0]}${said(0)}, DEF ${stats[1]}${said(1)}"${raw.varies ? ' title="Relics change the stats marked * during the Duel"' : ""}>${stats[0]}${star(0)}&nbsp;/ ${stats[1]}${star(1)}</span>` : ""}</button>`,
  );
}
