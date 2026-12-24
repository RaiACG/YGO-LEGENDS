// What every deck pilot starts from: the actions it takes, in order of preference, and hooks for the engine's questions.
import { AIUtil } from "./ai-util.js";

const ANY_CARD = -1;

export class Executor {
  executors = [];
  main = null;
  battle = null;
  type = 0;
  dynamicCard = null;
  activateDescription = 0;
  constructor(ai, duel) {
    this.ai = ai;
    this.botDuel = duel;
    this.util = new AIUtil(duel);
    [this.bot, this.enemy] = duel.fields;
  }
  // addExecutor(type, card number or nothing, condition or nothing)
  addExecutor(type, card, when) {
    if (typeof card === "function") [card, when] = [undefined, card];
    this.executors.push({
      type,
      cardId: card ?? ANY_CARD,
      func: when ?? (card === undefined ? () => this.isUnplanned() : null),
    });
  }
  resetExecutors() {
    this.executors.length = 0;
  }
  // Whether no other entry of this kind names the card.
  isUnplanned() {
    return this.executors.every(
      (one) => one.type !== this.type || one.cardId !== this.dynamicCard.id,
    );
  }
  setCard(type, card, description) {
    this.type = type;
    this.dynamicCard = card;
    this.activateDescription = description;
  }
  onBattle() {
    return null;
  }
  onSelectAttacker() {
    return null;
  }
  onSelectAttackTarget() {
    return null;
  }
  onPreBattleBetween() {
    return true;
  }
  onChaining() {}
  onChainSolved() {}
  onChainEnd() {}
  onNewPhase() {}
  onNewTurn() {}
  onMove() {}
  onSelectCard() {
    return null;
  }
  onSelectSum() {
    return null;
  }
  onSelectFusionMaterial() {
    return null;
  }
  onSelectSynchroMaterial() {
    return null;
  }
  onSelectXyzMaterial() {
    return null;
  }
  onSelectLinkMaterial() {
    return null;
  }
  onSelectRitualTribute() {
    return null;
  }
  onSelectYesNo() {
    return true;
  }
  onSelectOption() {
    return -1;
  }
  onSelectPlace() {
    return 0;
  }
  onSelectPosition() {
    return 0;
  }
  onSelectBattleReplay() {
    return false;
  }
}
