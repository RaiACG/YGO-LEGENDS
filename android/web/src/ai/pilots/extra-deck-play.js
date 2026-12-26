// Helps the general CPU to use its Extra Deck. It takes a Synchro, Xyz or Link Summon it is offered, but hardly ever
// worked towards one, so its opponents had nothing to answer (user, 2026-12-26). This Normal or Flip Summons the monster
// that completes the materials, and fuses whenever the Fusion is the better monster. Everything else stays with the CPU.
import {
  OcgLocation as L,
  OcgMessageType as M,
  OcgResponseType as R,
  SelectIdleCMDAction as I,
} from "../../../vendor/package/dist/index.js";

const FACE_UP = 5;
const TYPE = {
  monster: 0x1,
  fusion: 0x40,
  tuner: 0x1000,
  synchro: 0x2000,
  xyz: 0x800000,
  token: 0x4000,
  link: 0x4000000,
};
const EXTRA = TYPE.fusion | TYPE.synchro | TYPE.xyz | TYPE.link;
const LEVEL_BITS = 0xff;
const MONSTER_PLAYS = {
  [I.SELECT_SUMMON]: "summons",
  [I.SELECT_MONSTER_SET]: "monster_sets",
};
const LEAST_MATERIALS = 2;
const FUSION_SPELLS = ["Polymerization", "Miracle Fusion", "Fusion Gate"];
// Pays 1000 Life Points for a Fusion Monster of Level 6 or lower, which leaves at the end of the turn.
const SCIENTIST = { name: "Magical Scientist", level: 6, leastLife: 5000 };
const SUBSTITUTES = [
  "King of the Swamp",
  "Goddess with the Third Eye",
  "Beastking of the Swamps",
  "Versago the Destroyer",
  "Mystical Sheep #1",
];

// One look at the duel from the side of `player`.
class Table {
  constructor(engine, player) {
    this.engine = engine;
    this.player = player;
    const cards = (side, place) => engine.query(side, place).filter(Boolean);
    this.field = cards(player, L.MZONE);
    this.hand = cards(player, L.HAND);
    this.extra = cards(player, L.EXTRA).map((card) => card.code);
    this.foes = cards(1 - player, L.MZONE).filter((c) => c.position & FACE_UP);
    this.ready = this.field
      .filter((card) => card.position & FACE_UP)
      .map((card) => card.code)
      .filter((code) => !this.is(code, EXTRA));
  }
  is(code, type) {
    return !!(this.engine.data[code]?.type & type);
  }
  level(code) {
    return this.engine.data[code].level & LEVEL_BITS;
  }
  attack(code) {
    return Math.max(0, this.engine.data[code].attack);
  }
  // The first line of a card's text, which tells its materials.
  line(code) {
    return (this.engine.cards.get(code)?.desc || "").trim().split(/\r?\n/)[0];
  }

  // The monsters of ours, `added` among them, that would make this Extra Deck monster, or null. A named or typed
  // material counts when the text and the monster share its name, Type or Attribute.
  materials(code, added) {
    const line = this.line(code);
    const others = this.ready.filter((own) => this.suits(own, line));
    if (!this.suits(added, line)) return null;
    if (this.is(code, TYPE.synchro)) {
      const partner = others.find(
        (own) =>
          this.is(own, TYPE.tuner) !== this.is(added, TYPE.tuner) &&
          this.level(own) + this.level(added) === this.level(code),
      );
      return partner ? [added, partner] : null;
    }
    const count = Number(line.match(/^\d/)?.[0]) || LEAST_MATERIALS;
    const usable = this.is(code, TYPE.xyz)
      ? others.filter((own) => this.level(own) === this.level(code))
      : others;
    if (this.is(code, TYPE.xyz) && this.level(added) !== this.level(code))
      return null;
    if (usable.length + 1 < count) return null;
    const weakest = usable.sort((a, b) => this.attack(a) - this.attack(b));
    return [added, ...weakest.slice(0, count - 1)];
  }

  suits(own, line) {
    const wanted = line
      .replace(
        /Tuner|non-Tuner|Effect|Level \d+|monsters?|or more|[\d+,.]/gi,
        "",
      )
      .trim();
    if (!wanted) return true;
    const card = this.engine.cards.get(own);
    const quoted = [...line.matchAll(/"([^"]+)"/g)].map(([, name]) => name);
    if (quoted.length) return quoted.some((name) => card?.name.includes(name));
    return [card?.race, card?.attribute].some(
      (word) => word && wanted.includes(word),
    );
  }

  // Whether the new monster is worth its materials: stronger than each, or the one that beats their strongest.
  isWorth(code, materials) {
    const mine = Math.max(0, ...materials.map((own) => this.attack(own)));
    const theirs = Math.max(0, ...this.foes.map(({ attack }) => attack || 0));
    return (
      this.attack(code) > mine || (this.attack(code) > theirs && theirs >= mine)
    );
  }

  completes(code) {
    return this.extra.some((target) => {
      if (this.is(target, TYPE.fusion)) return false;
      const found = this.materials(target, code);
      return !!found && this.isWorth(target, found);
    });
  }

  // The monsters in the hand that a Fusion of ours names, or that stand in for one, while two of its cards are at hand.
  fusionParts() {
    const name = (code) => this.engine.name(code);
    const own = [...this.hand, ...this.field].map(({ code }) => code);
    const spell = own.some((code) => FUSION_SPELLS.includes(name(code)));
    const saved = new Set();
    for (const target of this.extra) {
      const parts = [...this.line(target).matchAll(/"([^"]+)"/g)].map(
        ([, part]) => part,
      );
      if (parts.length < 2) continue;
      const held = own.filter(
        (code) =>
          parts.includes(name(code)) || SUBSTITUTES.includes(name(code)),
      );
      if (new Set(held).size + spell >= 2)
        for (const code of held) saved.add(code);
    }
    return saved;
  }

  // Whether a Fusion Magical Scientist calls beats their strongest monster, which nothing of ours does.
  needsScientist() {
    const theirs = Math.max(0, ...this.foes.map(({ attack }) => attack || 0));
    const ours = Math.max(
      0,
      ...this.field
        .filter(({ position }) => position & FACE_UP)
        .map(({ attack }) => attack || 0),
    );
    return (
      this.foes.length > 0 &&
      ours <= theirs &&
      this.engine.lp[this.player] >= SCIENTIST.leastLife &&
      this.extra.some(
        (code) =>
          this.is(code, TYPE.fusion) &&
          this.level(code) <= SCIENTIST.level &&
          this.attack(code) > theirs,
      )
    );
  }

  // Whether a Fusion can be made of the hand and field that is stronger than what it takes from the field.
  canFuse() {
    const own = [...this.hand, ...this.field].map(({ code }) => code);
    const name = (code) => this.engine.name(code);
    return this.extra.some((target) => {
      const parts = [...this.line(target).matchAll(/"([^"]+)"/g)];
      const missing = parts.filter(
        ([, part]) => !own.some((code) => name(code) === part),
      );
      const standIns = own.filter((code) => SUBSTITUTES.includes(name(code)));
      if (parts.length < 2 || missing.length > Math.min(1, standIns.length))
        return false;
      const used = this.ready.filter((code) =>
        parts.some(([, part]) => name(code) === part),
      );
      return this.isWorth(target, used);
    });
  }
}

// The CPU's own answer, but it keeps the materials of a Fusion it is close to in its hand while it can play another
// monster or has one out already.
function savingMaterials(engine, prompt, table) {
  const saved = table.fusionParts();
  const kept = {};
  for (const list of ["summons", "monster_sets"])
    kept[list] = prompt[list].filter(({ code }) => !saved.has(code));
  const same = Object.keys(kept).every(
    (list) => kept[list].length === prompt[list].length,
  );
  if (same || !(kept.summons.length || table.field.length)) return null;
  const answer = engine.auto({ ...prompt, ...kept });
  const list = MONSTER_PLAYS[answer?.action];
  if (!list || answer.type !== R.SELECT_IDLECMD) return answer;
  return { ...answer, index: prompt[list].indexOf(kept[list][answer.index]) };
}

const idle = (action, index) => ({ type: R.SELECT_IDLECMD, action, index });

// The CPU's answer to an idle prompt that brings out an Extra Deck monster, or null to leave the turn to it.
export function extraDeckPlay(engine, prompt) {
  if (prompt.type !== M.SELECT_IDLECMD) return null;
  const table = new Table(engine, prompt.player);
  if (!table.extra.length) return null;
  const fusion = prompt.activates.findIndex(({ code }) =>
    FUSION_SPELLS.includes(engine.name(code)),
  );
  if (fusion >= 0 && table.canFuse()) return idle(I.SELECT_ACTIVATE, fusion);
  const scientist = ({ code }) => engine.name(code) === SCIENTIST.name;
  if (table.needsScientist())
    for (const [list, action] of [
      ["activates", I.SELECT_ACTIVATE],
      ["summons", I.SELECT_SUMMON],
      ["pos_changes", I.SELECT_POS_CHANGE],
    ]) {
      const index = prompt[list].findIndex(scientist);
      if (index >= 0) return idle(action, index);
    }
  const isHidden = ({ sequence }) =>
    table.field.some(
      (card) => card.sequence === sequence && !(card.position & FACE_UP),
    );
  const flip = prompt.pos_changes.findIndex(
    (card) => isHidden(card) && table.completes(card.code),
  );
  if (flip >= 0) return idle(I.SELECT_POS_CHANGE, flip);
  const summon = prompt.summons.findIndex(({ code }) => table.completes(code));
  if (summon >= 0) return idle(I.SELECT_SUMMON, summon);
  return savingMaterials(engine, prompt, table);
}
