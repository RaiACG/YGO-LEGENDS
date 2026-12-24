// Plays one seat with a deck's own plan (decks/*.js). answer(prompt) returns the engine's response, or null for
// questions the plan has nothing to say about: those are left to the game's general CPU.
import { Choices } from "./choices.js";
import {
  CardLocation,
  CardPosition,
  ExecutorType,
  HintMsg,
} from "./constants.js";
import { DuelView } from "./duel-view.js";
import {
  OcgMessageType as M,
  OcgResponseType as R,
  SelectBattleCMDAction as B,
  SelectIdleCMDAction as I,
} from "../../../vendor/package/dist/index.js";

const NO_LINE = -1;
const HINT_SELECT = 3;
const MONSTER_ZONES = 7;
const SPELL_ZONES = 5;
const ATTACK_DIRECTLY = 31;
const BATTLE_REPLAY = 30;
const MOST_REPEATS = 3; // of one effect in a turn: a plan that never tires of it would play forever
const MATERIAL_HOOKS = {
  [HintMsg.FusionMaterial]: "onSelectFusionMaterial",
  [HintMsg.SynchroMaterial]: "onSelectSynchroMaterial",
  [HintMsg.XyzMaterial]: "onSelectXyzMaterial",
  [HintMsg.LinkMaterial]: "onSelectLinkMaterial",
};
const IDLE = [
  [ExecutorType.Activate, "activates", I.SELECT_ACTIVATE],
  [ExecutorType.MonsterSet, "monster_sets", I.SELECT_MONSTER_SET],
  [ExecutorType.Repos, "pos_changes", I.SELECT_POS_CHANGE],
  [ExecutorType.SpSummon, "special_summons", I.SELECT_SPECIAL_SUMMON],
  [ExecutorType.Summon, "summons", I.SELECT_SUMMON],
  [ExecutorType.SummonOrSet, "summons", I.SELECT_SUMMON],
  [ExecutorType.SpellSet, "spell_sets", I.SELECT_SPELL_SET],
];

export class Pilot {
  // Plan: an Executor class; deck: { main, extra } card numbers.
  constructor(Plan, engine, seat, deck) {
    this.engine = engine;
    this.seat = seat;
    this.view = new DuelView(engine, seat);
    this.choices = new Choices(engine.data);
    this.executor = new Plan(this.choices, this.view);
    this.executor.deck = deck;
    this.executor.cardData = (code) => engine.data[code];
    this.hint = 0;
    this.used = new Map();
  }
  watch(message) {
    if (
      message.type === M.HINT &&
      message.hint_type === HINT_SELECT &&
      message.player === this.seat
    )
      this.hint = Number(message.hint);
    this.view.watch(message, this);
  }
  onNewTurn() {
    this.used.clear();
    this.executor.onNewTurn();
  }
  newPhase() {
    this.choices.forget();
    this.executor.onNewPhase();
  }
  answer(prompt) {
    this.view.refresh();
    const hint = this.hint;
    this.hint = 0;
    const handler = this[HANDLERS[prompt.type]];
    return handler?.call(this, prompt, hint) ?? null;
  }
  wants(entry, card, type, description) {
    this.executor.setCard(type, card, description);
    return (
      entry.type === type &&
      (entry.cardId < 0 || card.isCode(entry.cardId)) &&
      (!entry.func || !!entry.func())
    );
  }
  // The first of `options` the plan wants to activate; plans list their actions by preference.
  firstWanted(entry, options, type) {
    return options.findIndex((option) => {
      const line =
        option.description === undefined ? NO_LINE : Number(option.description);
      if (this.tired(type, option, line)) return false;
      const card = this.view.card(option);
      return this.wants(entry, card, type, line);
    });
  }
  repeatKey(type, option, line) {
    return [type, option.code, line, option.location].join();
  }
  tired(type, option, line) {
    return (
      (this.used.get(this.repeatKey(type, option, line)) || 0) >= MOST_REPEATS
    );
  }
  note(type, option) {
    const key = this.repeatKey(
      type,
      option,
      option.description === undefined ? NO_LINE : Number(option.description),
    );
    this.used.set(key, (this.used.get(key) || 0) + 1);
  }
  idle(prompt) {
    this.choices.forget();
    const cards = (name) =>
      (prompt[name] || []).map((option) => this.view.card(option));
    this.executor.main = {
      summonableCards: cards("summons"),
      specialSummonableCards: cards("special_summons"),
      activableCards: cards("activates"),
      monsterSetableCards: cards("monster_sets"),
      spellSetableCards: cards("spell_sets"),
      reposableCards: cards("pos_changes"),
      canBattlePhase: prompt.to_bp,
      canEndPhase: prompt.to_ep,
    };
    for (const entry of this.executor.executors) {
      if (
        entry.type === ExecutorType.GoToBattlePhase &&
        prompt.to_bp &&
        entry.func?.()
      )
        return { type: R.SELECT_IDLECMD, action: I.TO_BP };
      if (
        entry.type === ExecutorType.GoToEndPhase &&
        prompt.to_ep &&
        entry.func?.()
      )
        return { type: R.SELECT_IDLECMD, action: I.TO_EP };
      for (const [type, list, action] of IDLE) {
        if (entry.type !== type) continue;
        const index = this.firstWanted(entry, prompt[list] || [], type);
        if (index < 0) continue;
        this.note(type, prompt[list][index]);
        return { type: R.SELECT_IDLECMD, action, index };
      }
    }
    if (prompt.to_bp && this.executor.bot.hasAttackingMonster())
      return { type: R.SELECT_IDLECMD, action: I.TO_BP };
    return prompt.to_ep ? { type: R.SELECT_IDLECMD, action: I.TO_EP } : null;
  }
  battle(prompt) {
    this.choices.forget();
    const done = {
      type: R.SELECT_BATTLECMD,
      action: prompt.to_m2 ? B.TO_M2 : B.TO_EP,
    };
    for (const entry of this.executor.executors) {
      if (
        entry.type === ExecutorType.GoToMainPhase2 &&
        prompt.to_m2 &&
        entry.func?.()
      )
        return done;
      if (entry.type !== ExecutorType.Activate) continue;
      const index = this.firstWanted(
        entry,
        prompt.chains,
        ExecutorType.Activate,
      );
      if (index < 0) continue;
      this.note(ExecutorType.Activate, prompt.chains[index]);
      return { type: R.SELECT_BATTLECMD, action: B.SELECT_CHAIN, index };
    }
    const attack = this.chooseAttack(prompt);
    if (!attack) return prompt.to_m2 || prompt.to_ep ? done : null;
    this.choices.forget();
    this.choices.selectCard(attack.defender ?? []);
    this.target = attack.defender;
    return {
      type: R.SELECT_BATTLECMD,
      action: B.SELECT_BATTLE,
      index: attack.index,
    };
  }
  // { index, defender } of the attack to declare: the plan's own idea first, then the strongest monster that can win.
  chooseAttack(prompt) {
    const { executor } = this;
    const attackers = prompt.attacks
      .map((option, index) => {
        const card = this.view.card(option);
        card.canDirectAttack = !!option.can_direct;
        card.realPower = card.attack;
        return { card, index };
      })
      .sort((a, b) => b.card.attack - a.card.attack);
    const cards = attackers.map(({ card }) => card);
    const defenders = executor.enemy
      .getMonsters()
      .sort((a, b) => b.getDefensePower() - a.getDefensePower());
    const found = (result) =>
      result && {
        index: attackers.find(({ card }) => card === result.attacker)?.index,
        defender: result.defender,
      };
    const planned = found(executor.onBattle(cards, defenders));
    if (planned?.index !== undefined) return planned;
    const first = executor.onSelectAttacker(cards, defenders);
    const order = first
      ? [first, ...cards.filter((card) => card !== first)]
      : cards;
    if (!defenders.length) {
      const direct = order.filter((card) => card.attack > 0).at(first ? 0 : -1);
      return found(direct && { attacker: direct, defender: null });
    }
    for (const card of order) {
      card.isLastAttacker = card === order.at(-1);
      executor.setCard(0, card, NO_LINE);
      const result = found(executor.onSelectAttackTarget(card, defenders));
      if (result?.index !== undefined) return result;
    }
    return null;
  }
  chain(prompt) {
    for (const entry of this.executor.executors) {
      const index = this.firstWanted(
        entry,
        prompt.selects,
        ExecutorType.Activate,
      );
      if (index < 0) continue;
      this.note(ExecutorType.Activate, prompt.selects[index]);
      return { type: R.SELECT_CHAIN, index };
    }
    return prompt.forced ? null : { type: R.SELECT_CHAIN, index: null };
  }
  effect(prompt) {
    const option = [prompt],
      type = ExecutorType.Activate;
    const yes = this.executor.executors.some(
      (entry) => this.firstWanted(entry, option, type) === 0,
    );
    if (yes) this.note(type, prompt);
    return { type: R.SELECT_EFFECTYN, yes };
  }
  yesNo(prompt) {
    const line = Number(prompt.description);
    let yes;
    if (line === ATTACK_DIRECTLY) yes = !this.target;
    else if (line === BATTLE_REPLAY) yes = this.executor.onSelectBattleReplay();
    else
      yes =
        this.choices.yesNo >= 0
          ? this.choices.yesNo > 0
          : this.executor.onSelectYesNo(line);
    return { type: R.SELECT_YESNO, yes: !!yes };
  }
  option(prompt) {
    const lines = prompt.options.map(Number);
    let index = this.executor.onSelectOption(lines);
    if (!(index >= 0 && index < lines.length)) index = this.choices.option;
    return index >= 0 && index < lines.length
      ? { type: R.SELECT_OPTION, index }
      : null;
  }
  // The plan's cards for a question, checked against its limits; null when it named none.
  pick(options, min, max, hint, cancelable) {
    const { executor } = this;
    const cards = options.map((option) => this.view.card(option));
    const hook = MATERIAL_HOOKS[hint];
    const chosen =
      executor.onSelectCard(cards, min, max, hint, cancelable) ??
      (hook && !this.choices.materials
        ? hook === "onSelectSynchroMaterial"
          ? executor[hook](cards, 0, min, max)
          : executor[hook](cards, min, max)
        : null) ??
      this.choices.chosen(cards, min, max, !!hook || hint === HintMsg.Release);
    if (!chosen) return null;
    const indicies = [...new Set(chosen.map((card) => cards.indexOf(card)))]
      .filter((i) => i >= 0)
      .slice(0, max);
    return indicies.length >= min ? indicies.sort((a, b) => a - b) : null;
  }
  cards(prompt, hint) {
    const indicies = this.pick(
      prompt.selects,
      prompt.min,
      prompt.max,
      hint,
      prompt.can_cancel,
    );
    return indicies && { type: R.SELECT_CARD, indicies };
  }
  tribute(prompt) {
    const indicies = this.pick(
      prompt.selects,
      prompt.min,
      prompt.max,
      HintMsg.Release,
      prompt.can_cancel,
    );
    const worth = indicies?.reduce(
      (total, i) => total + (prompt.selects[i].release_param || 1),
      0,
    );
    return worth >= prompt.min ? { type: R.SELECT_TRIBUTE, indicies } : null;
  }
  unselect(prompt, hint) {
    const optional = prompt.can_finish || prompt.can_cancel;
    const picked = this.pick(prompt.select_cards, 0, 1, hint, optional);
    if (picked?.length)
      return { type: R.SELECT_UNSELECT_CARD, index: picked[0] };
    return picked && prompt.can_finish
      ? { type: R.SELECT_UNSELECT_CARD, index: null }
      : null;
  }
  sum(prompt, hint) {
    const cards = prompt.selects.map((option) => this.view.card(option));
    const chosen = this.executor.onSelectSum(
      cards,
      prompt.amount,
      prompt.min,
      prompt.max,
      hint,
      !!prompt.select_max,
    );
    const indicies =
      chosen?.map((card) => cards.indexOf(card)) ??
      this.wantedSum(prompt, cards);
    return indicies && this.engine.sumValid(prompt, indicies)
      ? { type: R.SELECT_SUM, indicies }
      : null;
  }
  // The named materials in order, as many as the sum needs.
  wantedSum(prompt, cards) {
    const named = this.choices.chosen(cards, 0, cards.length, true) ?? [];
    for (let count = 1; count <= named.length; count++) {
      const indicies = named.slice(0, count).map((card) => cards.indexOf(card));
      if (this.engine.sumValid(prompt, indicies)) return indicies;
    }
    return null;
  }
  position(prompt) {
    const allowed = Object.values(CardPosition).filter(
      (one) => [1, 2, 4, 8].includes(one) && prompt.positions & one,
    );
    const position = [
      this.executor.onSelectPosition(prompt.code, allowed),
      this.choices.getSelectedPosition(),
    ].find((one) => allowed.includes(one));
    return position ? { type: R.SELECT_POSITION, position } : null;
  }
  number(prompt) {
    const value = prompt.options.map(Number).indexOf(this.choices.number);
    return value >= 0 ? { type: R.ANNOUNCE_NUMBER, value } : null;
  }
  // hint: the card to place. Zones are bits, the first zone the lowest.
  place(prompt, hint) {
    if ((prompt.count || 1) !== 1) return null;
    for (const side of [0, 1])
      for (const [location, offset, count] of [
        [CardLocation.MonsterZone, 0, MONSTER_ZONES],
        [CardLocation.SpellZone, 8, SPELL_ZONES],
      ]) {
        const free =
          (~prompt.field_mask >>> (side * 16 + offset)) & ((1 << count) - 1);
        if (!free) continue;
        const wanted = [
          this.executor.onSelectPlace(hint, side, location, free),
          this.choices.place,
        ].find((zones) => zones & free);
        this.choices.place = 0;
        if (!wanted) return null;
        const sequence = Math.log2(wanted & free & -(wanted & free));
        return {
          type: R.SELECT_PLACE,
          places: [
            { player: side ? 1 - this.seat : this.seat, location, sequence },
          ],
        };
      }
    return null;
  }
}
const HANDLERS = {
  [M.SELECT_IDLECMD]: "idle",
  [M.SELECT_BATTLECMD]: "battle",
  [M.SELECT_CHAIN]: "chain",
  [M.SELECT_EFFECTYN]: "effect",
  [M.SELECT_YESNO]: "yesNo",
  [M.SELECT_OPTION]: "option",
  [M.SELECT_CARD]: "cards",
  [M.SELECT_TRIBUTE]: "tribute",
  [M.SELECT_UNSELECT_CARD]: "unselect",
  [M.SELECT_SUM]: "sum",
  [M.SELECT_POSITION]: "position",
  [M.SELECT_PLACE]: "place",
  [M.ANNOUNCE_NUMBER]: "number",
};
