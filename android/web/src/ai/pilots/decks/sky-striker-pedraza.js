// How to play Sky Striker - Pedraza.
import {
  CardLocation,
  CardType,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, up } from "../lists.js";
const Raye = 26077387;
const Roze = 37351133;
const Kagari = 63288573;
const Shizuku = 90673288;
const Hayate = 8491308;
const Zero = 76072561;
const Amatsu = 25072579;
const Camellia = 63013339;
const Azalea = 98462037;
const Engage = 63166095;
const Linkage = 9726840;
const Anchor = 98338152;
const Shark = 51227866;
const Lemnis = 34433770;
const Drones = 52340444;
const Area = 50005218;
const Vision = 20508881;
const Mst = 5318639;
const Fallen = 30271097;
const Crown = 98829635;
const Dogma = 76666602;
const Ecclesia = 78397661;
const Imperm = 10045474;
function pick(cards, count, ...priority) {
  return orderBy(
    cards,
    up((c) => {
      const i = priority.indexOf(c.id);
      return i < 0 ? priority.length : i;
    }),
  ).slice(0, count);
}

export class SkyStrikerPedrazaExecutor extends DefaultExecutor {
  visitedKagari = false;
  visitedHayate = false;
  visitedShizuku = false;
  usedDroll = false;
  answeredLink = Number.MAX_SAFE_INTEGER;
  freshOwnTop = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 14558127, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      59438930,
      () => this.opponentChain() && this.defaultGhostOgreAndSnowRabbit(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      94145021,
      () => this.botDuel.player === 1 && !this.usedDroll,
    );
    this.addExecutor(
      ExecutorType.Activate,
      27204311,
      () =>
        this.botDuel.player === 1 &&
        this.enemy.getMonsterCount() > this.bot.getMonsterCount(),
    );
    this.addExecutor(ExecutorType.Activate, Amatsu, () => this.opponentChain());
    for (const id of [Anchor, Imperm, Crown]) {
      this.addExecutor(ExecutorType.Activate, id, () =>
        this.respondToMonster(),
      );
    }
    this.addExecutor(ExecutorType.Activate, 70368879);
    this.addExecutor(ExecutorType.Activate, 32807846);
    this.addExecutor(
      ExecutorType.Activate,
      Vision,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.safeDraw() ||
        this.grave(Mst) ||
        this.bot.getRemainingCount(Mst, 1) > 0,
    );
    this.addExecutor(ExecutorType.Activate, Mst, () => this.useMst());
    this.addExecutor(
      ExecutorType.Activate,
      Fallen,
      () =>
        this.enemy.getMonsters().some((c) => c.isFaceup()) ||
        this.enemy.spellZone.some((c) => c != null && c.isFaceup()),
    );
    this.addExecutor(ExecutorType.Activate, Engage);
    this.addExecutor(ExecutorType.Activate, Kagari);
    this.addExecutor(ExecutorType.Activate, Shizuku);
    this.addExecutor(ExecutorType.Activate, Hayate);
    this.addExecutor(ExecutorType.Activate, Camellia);
    this.addExecutor(
      ExecutorType.Activate,
      Zero,
      () =>
        this.activateDescription !== stringId(Zero, 1) ||
        this.enemy.getFieldCount() > 0 ||
        this.botDuel.phase === DuelPhase.Battle,
    );
    this.addExecutor(ExecutorType.Activate, Area, () => this.useArea());
    this.addExecutor(ExecutorType.Summon, Raye);
    this.addExecutor(ExecutorType.Activate, Roze);
    this.addExecutor(
      ExecutorType.Activate,
      Raye,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.opponentChain() ||
        this.botDuel.phase === DuelPhase.Battle ||
        (this.botDuel.player === 0 &&
          !this.field(Zero) &&
          (!this.bot.hasInSpellZone(Area) || this.actor() === Area)),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Drones,
      () => this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(ExecutorType.Activate, Linkage, () => this.useLinkage());
    this.addExecutor(ExecutorType.SpSummon, Zero, () => !this.field(Zero));
    this.addExecutor(
      ExecutorType.SpSummon,
      Kagari,
      () => !this.visitedKagari && this.grave(Engage),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Hayate,
      () =>
        !this.visitedHayate &&
        this.botDuel.turn > 1 &&
        this.botDuel.phase === DuelPhase.Main1,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Shizuku,
      () =>
        !this.visitedShizuku &&
        !this.field(Shizuku) &&
        !this.beforeHayateAttack(),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Roze,
      () => !this.field(Raye) && !this.hand(Raye),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Camellia,
      () =>
        !this.grave(Engage) &&
        !this.visitedKagari &&
        !this.beforeHayateAttack(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Azalea,
      () =>
        this.enemy.getFieldCount() > 0 &&
        this.bot.graveyard.filter((c) => c.hasType(CardType.Spell)).length >= 4,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Azalea,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Shark, () => this.useShark());
    this.addExecutor(
      ExecutorType.Activate,
      Lemnis,
      () =>
        this.enemy.getFieldCount() > 0 ||
        (this.dynamicCard.location === CardLocation.Grave &&
          this.bot.getMonsterCount() >= 2),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Ecclesia,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Dogma,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(
          Crown,
          Imperm,
          Anchor,
          Shark,
          Lemnis,
          Fallen,
          Linkage,
          Mst,
        ) && this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  beforeHayateAttack() {
    return (
      this.botDuel.turn > 1 &&
      this.botDuel.phase === DuelPhase.Main1 &&
      this.field(Hayate)
    );
  }

  safeDraw() {
    return this.bot.hand.some(
      (c) => c !== this.dynamicCard && c.hasType(CardType.QuickPlay),
    );
  }

  respondToMonster() {
    const card = this.botDuel.currentChain.at(-1);
    if (
      !this.opponentChain() ||
      card == null ||
      card.location !== CardLocation.MonsterZone ||
      !card.isFaceup() ||
      card.isDisabled()
    ) {
      return false;
    }
    this.ai.selectCard(card);
    return true;
  }

  useShark() {
    if (!this.opponentChain()) {
      return false;
    }
    const target = this.botDuel.currentChain.at(-1);
    if (
      target == null ||
      target.location !== CardLocation.Grave ||
      !target.hasType(CardType.Monster)
    ) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  useMst() {
    const c = this.enemy.spellZone.find(
      (x) => x != null && x !== this.botDuel.currentChain.at(-1),
    );
    if (c == null) {
      return false;
    }
    this.ai.selectCard(c);
    return true;
  }

  useArea() {
    if (this.dynamicCard.location !== CardLocation.SpellZone) {
      return true;
    }
    const raye = this.bot.getMonsters().find((c) => c.id === Raye);
    if (raye != null) {
      this.ai.selectCard(raye);
      return true;
    }
    if (
      this.bot.getMonsterCount() > 0 ||
      this.hand(Raye) ||
      this.hand(Engage)
    ) {
      return false;
    }
    const expendable = orderBy(
      this.bot.spellZone.filter(
        (x) =>
          x != null &&
          x !== this.dynamicCard &&
          x.isCode(Shark, Vision, Linkage, Mst),
      ),
      down((x) => x.id === Shark && this.enemy.graveyard.length === 0),
    )[0];
    if (expendable == null) {
      return false;
    }
    this.ai.selectCard(expendable);
    return true;
  }

  useLinkage() {
    const chain = this.botDuel.currentChain.at(-1);
    if (
      chain != null &&
      chain.controller === 0 &&
      chain.location === CardLocation.SpellZone &&
      chain !== this.dynamicCard
    ) {
      this.ai.selectCard(chain);
      return true;
    }
    return (
      this.botDuel.phase === DuelPhase.Battle ||
      (this.bot.getMonsterCount() === 0 &&
        this.bot.getSpellCountWithoutField() > 0)
    );
  }

  onNewTurn() {
    this.visitedHayate =
      this.visitedKagari =
      this.visitedShizuku =
      this.usedDroll =
        false;
    super.onNewTurn();
  }

  onChaining(player, card) {
    this.answeredLink = Number.MAX_SAFE_INTEGER;
    this.freshOwnTop = player === 0;
    if (player === 0 && card != null) {
      this.usedDroll |= card.id === 94145021;
      this.visitedKagari |= card.id === Kagari;
      this.visitedShizuku |= card.id === Shizuku;
      this.visitedHayate |= card.id === Hayate;
    }
    super.onChaining(player, card);
  }

  onChainEnd() {
    this.answeredLink = Number.MAX_SAFE_INTEGER;
    this.freshOwnTop = false;
    super.onChainEnd();
  }

  onSelectOption(options) {
    const opt = stringId(Vision, this.safeDraw() ? 2 : 3);
    return options.includes(opt)
      ? options.indexOf(opt)
      : super.onSelectOption(options);
  }

  hand(id) {
    return this.bot.hand.some((c) => c != null && c.id === id);
  }

  field(id) {
    return this.bot.monsterZone.some((c) => c != null && c.id === id);
  }

  grave(id) {
    return this.bot.graveyard.some((c) => c != null && c.id === id);
  }

  actor() {
    const card = this.botDuel.currentChain.at(-1);
    return card != null && card.controller === 0 ? card.id : 0;
  }

  opponentChain() {
    return this.botDuel.lastChainPlayer === 1;
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length === 0 || cards.some((c) => c == null)) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const chain = this.botDuel.currentChain;
    for (let i = Math.min(chain.length - 1, this.answeredLink); i >= 0; --i) {
      if (chain[i] == null || chain[i].controller !== 0) {
        continue;
      }
      const pick = this.choose(chain[i].id, cards, min, hint);
      if (pick != null) {
        // A newer link of ours may still be choosing its own costs or targets; only it can move the floor then.
        if (i === chain.length - 1 || !this.freshOwnTop) {
          this.answeredLink = i;
          this.freshOwnTop = false;
        }
        return pick;
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }

  choose(a, cards, min, hint) {
    const n = Math.max(1, min);
    if (
      (a === Fallen || a === Azalea || a === Zero || a === Lemnis) &&
      cards.some((c) => c.controller === 1) &&
      cards.some(
        (c) =>
          c.location === CardLocation.MonsterZone ||
          c.location === CardLocation.SpellZone,
      )
    ) {
      return orderBy(
        cards,
        down((c) => c.controller === 1),
        down((c) => c.attack),
      ).slice(0, n);
    }
    if (a === Fallen && cards.every((c) => c.location === CardLocation.Extra)) {
      return pick(cards, n, Ecclesia, Dogma);
    }
    if (a === Area && cards.some((c) => c.location === CardLocation.Deck)) {
      return pick(
        cards,
        n,
        !this.hand(Raye) ? Raye : 0,
        Engage,
        Linkage,
        Anchor,
      );
    }
    if (a === Vision && hint === 501) {
      return pick(cards, n, Vision, Mst, Linkage, Shark);
    }
    if (
      (a === Hayate || a === Camellia) &&
      cards.every((c) => c.location === CardLocation.Deck)
    ) {
      return pick(
        cards,
        n,
        !this.grave(Engage) ? Engage : 0,
        !this.grave(Raye) ? Raye : 0,
        Roze,
        Anchor,
      );
    }
    if (
      (a === Raye || a === Linkage || a === Lemnis) &&
      cards.every((c) => c.location === CardLocation.Extra)
    ) {
      return pick(
        cards,
        n,
        this.grave(Engage) && !this.visitedKagari ? Kagari : 0,
        Zero,
        this.botDuel.turn > 1 ? Hayate : 0,
        Shizuku,
        Amatsu,
      );
    }
    if (
      (a === Engage || a === Zero || a === Kagari || a === Shizuku) &&
      cards.every(
        (c) =>
          c.location === CardLocation.Deck || c.location === CardLocation.Grave,
      )
    ) {
      return pick(
        cards,
        n,
        Engage,
        !this.hand(Raye) &&
          this.bot.getMonsterCount() === 0 &&
          !this.grave(Raye)
          ? Raye
          : 0,
        !this.hand(Anchor) ? Anchor : 0,
        !this.hand(Linkage) ? Linkage : 0,
        Lemnis,
        Shark,
        Raye,
      );
    }
    return null;
  }
}

export default SkyStrikerPedrazaExecutor;
