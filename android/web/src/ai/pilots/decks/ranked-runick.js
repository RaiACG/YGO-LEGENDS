// How to play TCG Ranked Runick.
import {
  CardAttribute,
  CardLocation,
  CardType,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, up } from "../lists.js";
const Tip = 31562086;
const Fountain = 92107604;
const Fire = 68957034;
const Curses = 30430448;
const Slumber = 67835547;
const Destruction = 94445733;
const Dispelling = 66712905;
const Hugin = 55990317;
const Geri = 28373620;
const Sleipnir = 74659582;
const Lubellion = 32731036;
const Magnamhut = 33854624;
const Druiswurm = 6637331;
const Saronir = 60242223;
const Baldrake = 72656408;
const Regained = 34090915;
const Quem = 45883110;
const Ecclesia = 55273560;
const Golden = 82489470;
const DisPater = 27572350;
const Chengying = 96633955;
const TriEdge = 52445243;
const Diabell = 14307929;
const Scarlight = 80666118;
const Malong = 93125329;
const Silvera = 41924516;
const Luluwalilith = 53971455;
const Duality = 39973386;
const Storm = 93229151;
const Allvain = 3544583;
const ChaosAngel = 22850702;
const LittleKnight = 29301450;
const Dragons = [Magnamhut, Druiswurm, Saronir, Baldrake];
const QuickPlays = [Tip, Curses, Fire, Destruction, Slumber, Dispelling, Storm];
function lightOrDark(c) {
  return (
    c != null &&
    c.isMonster() &&
    (c.hasAttribute(CardAttribute.Light) || c.hasAttribute(CardAttribute.Dark))
  );
}
function blastVictim(c) {
  return (
    c.isFaceup() &&
    c.isSpecialSummoned &&
    c.hasType(CardType.Effect) &&
    c.attack <= 3000
  );
}
function pick(cards, count, ...ids) {
  return orderBy(
    cards,
    up((c) => {
      const i = ids.indexOf(c.id);
      return i < 0 ? ids.length : i;
    }),
  ).slice(0, count);
}

export class RankedRunickExecutor extends DefaultExecutor {
  lastRunickTurn = -10;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Fountain,
      () =>
        !this.fountainUp ||
        (this.dynamicCard.location === CardLocation.SpellZone &&
          this.dynamicCard.isFaceup()),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Hugin,
      () =>
        !this.haveFountain || this.dynamicCard.location === CardLocation.Grave,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Geri,
      () =>
        this.activateDescription !== stringId(Geri, 1) ||
        this.selectEnemyCard(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Sleipnir,
      () =>
        this.activateDescription === stringId(Sleipnir, 1) ||
        this.enemy.battlingMonster != null ||
        (this.myTurn && this.enemy.getMonsterCount() > 0),
    );
    for (const id of [Tip, Curses, Fire, Destruction, Slumber, Dispelling]) {
      this.addExecutor(ExecutorType.Activate, id, () => this.runickEffect());
    }
    // Spend the least interactive Quick-Play on Hugin first. A live Tip can find Fountain directly.
    for (const id of [Dispelling, Slumber, Destruction, Fire, Curses, Tip]) {
      this.addExecutor(ExecutorType.Activate, id, () => this.runickFusion());
    }
    this.addExecutor(ExecutorType.Activate, ChaosAngel);
    this.addExecutor(
      ExecutorType.SpSummon,
      ChaosAngel,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      LittleKnight,
      () =>
        this.activateDescription !== stringId(LittleKnight, 1) ||
        (this.opponentChain &&
          this.botDuel.chainTargets.some((c) => c.controller === 0)),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      LittleKnight,
      () =>
        this.util.getProblematicEnemyCard() != null &&
        this.bot.getMonsterCount() >= 2,
    );
    for (const id of [Tip, Curses, Fire, Destruction, Slumber, Dispelling]) {
      this.addExecutor(
        ExecutorType.SpellSet,
        id,
        () =>
          !this.haveFountain &&
          !this.bot.hasInSpellZone(this.dynamicCard.id) &&
          this.bot.getSpellCountWithoutField() < 3,
      );
    }
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
    this.addExecutor(ExecutorType.Activate, 14558127, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Regained,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        !this.bot.hasInSpellZone(Regained),
    );
    this.addExecutor(ExecutorType.Activate, Lubellion);
    this.addExecutor(ExecutorType.SpSummon, Lubellion, () =>
      this.tributeDragon(),
    );
    for (const id of Dragons) {
      this.addExecutor(ExecutorType.Activate, id, () => this.bystialEffect());
    }
    this.addExecutor(ExecutorType.Summon, Quem);
    this.addExecutor(ExecutorType.Activate, Quem);
    this.addExecutor(ExecutorType.SpSummon, Ecclesia);
    this.addExecutor(ExecutorType.Summon, Ecclesia);
    this.addExecutor(
      ExecutorType.Activate,
      Ecclesia,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        !this.myTurn ||
        this.botDuel.chainTargets.includes(this.dynamicCard) ||
        !this.bot
          .getMonsters()
          .some((c) => c !== this.dynamicCard && c.level >= 2),
    );
    this.addExecutor(ExecutorType.Summon, Golden, () =>
      this.bot.getMonsters().some((c) => c.level === 2 || c.level === 6),
    );
    this.addExecutor(ExecutorType.Activate, Golden);
    this.addExecutor(ExecutorType.Activate, Storm, () => this.stormEffect());
    // With Fountain already available, a spare Runick can still supply the Level 2 non-Tuner for Tri-Edge.
    for (const id of [Storm, Dispelling, Slumber, Destruction, Fire, Curses]) {
      this.addExecutor(ExecutorType.Activate, id, () =>
        this.makeSynchroMaterial(),
      );
    }
    this.addExecutor(
      ExecutorType.SpellSet,
      Storm,
      () => !this.haveFountain && this.bot.getSpellCountWithoutField() < 3,
    );
    this.addExecutor(ExecutorType.Activate, Duality, () =>
      this.exchangeMonster(),
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      Duality,
      () =>
        !this.bot.hasInSpellZone(Duality) &&
        this.bot.getSpellCountWithoutField() < 3,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      DisPater,
      () => !this.bot.hasInMonstersZone(DisPater),
    );
    this.addExecutor(ExecutorType.Activate, DisPater);
    this.addExecutor(
      ExecutorType.SpSummon,
      Chengying,
      () =>
        !this.bot.hasInMonstersZone(Chengying) &&
        this.enemy.getFieldCount() > 0 &&
        this.enemy.graveyard.length > 0,
    );
    this.addExecutor(ExecutorType.Activate, Chengying);
    this.addExecutor(ExecutorType.SpSummon, TriEdge);
    this.addExecutor(ExecutorType.Activate, TriEdge);
    this.addExecutor(ExecutorType.SpSummon, Silvera, () =>
      this.enemy
        .getMonsters()
        .some((c) => c.isFaceup() && !c.hasType(CardType.Link)),
    );
    this.addExecutor(ExecutorType.Activate, Silvera);
    this.addExecutor(ExecutorType.SpSummon, Diabell);
    this.addExecutor(
      ExecutorType.Activate,
      Diabell,
      () => this.botDuel.lastChainPlayer === 1 || this.myTurn,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Malong,
      () =>
        this.dynamicCard.location === CardLocation.Grave &&
        this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Luluwalilith,
      () => !this.bot.hasInMonstersZone(Luluwalilith),
    );
    this.addExecutor(ExecutorType.Activate, Luluwalilith);
    this.addExecutor(
      ExecutorType.Activate,
      Scarlight,
      () =>
        this.enemy.getMonsters().filter(blastVictim).length >
        this.bot
          .getMonsters()
          .filter((c) => c !== this.dynamicCard && blastVictim(c)).length,
    );
  }

  get myTurn() {
    return this.botDuel.player === 0;
  }

  get fountainUp() {
    return this.bot.hasInSpellZone(Fountain, false, true);
  }

  get haveFountain() {
    return this.fountainUp || this.bot.hasInHand(Fountain);
  }

  get opponentChain() {
    return this.botDuel.lastChainPlayer === 1;
  }

  get enemySource() {
    return this.opponentChain ? this.util.getLastChainCard() : null;
  }

  selectStormBanishCount() {
    const count = Math.min(this.enemy.getFieldCount(), this.enemy.deck.length);
    if (count === 0 || (count === 1 && this.enemy.deck.length > 1)) {
      return false;
    }
    this.ai.selectNumber(count);
    return true;
  }

  onChaining(player, card) {
    super.onChaining(player, card);
    if (player === 0 && card != null && card.isCode(QuickPlays)) {
      this.lastRunickTurn = this.botDuel.turn;
    }
  }

  preserveLethalBattle() {
    return (
      this.myTurn &&
      this.botDuel.turn > 1 &&
      this.botDuel.phase === DuelPhase.Main1 &&
      this.botDuel.turn - this.lastRunickTurn > 2 &&
      !this.opponentChain &&
      this.enemy.getMonsterCount() === 0 &&
      this.util.getTotalAttackingMonsterAttack(0) >= this.enemy.lifePoints
    );
  }

  selectEnemyCard() {
    const target = this.util.getBestEnemyCard(false, true);
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  piercingThreat() {
    // Kusanagi gains ATK and pierces without activating. Use the open window before damage.
    if (
      this.myTurn ||
      this.botDuel.currentChain.length !== 0 ||
      (this.botDuel.phase !== DuelPhase.Main1 &&
        this.botDuel.phase !== DuelPhase.BattleStart)
    ) {
      return null;
    }
    return this.enemy
      .getMonsters()
      .find(
        (c) =>
          c.id === 31114334 &&
          c.isFaceup() &&
          c.attack >= 4000 &&
          !c.isDisabled() &&
          !c.isShouldNotBeTarget() &&
          !c.isShouldNotBeSpellTrapTarget(),
      );
  }

  runickEffect() {
    if (
      this.activateDescription !== stringId(this.dynamicCard.id, 0) ||
      this.preserveLethalBattle()
    ) {
      return false;
    }
    const source = this.enemySource;
    switch (this.dynamicCard.id) {
      case Tip: {
        return true;
      }
      case Curses: {
        const piercing = this.piercingThreat();
        if (piercing != null) {
          this.ai.selectCard(piercing);
          return true;
        }
        if (
          source != null &&
          source.location === CardLocation.MonsterZone &&
          !source.isDisabled() &&
          source.isFaceup() &&
          !source.isShouldNotBeTarget() &&
          !source.isShouldNotBeSpellTrapTarget()
        ) {
          this.ai.selectCard(source);
          return true;
        }
        return (
          this.myTurn &&
          this.enemy
            .getMonsters()
            .some((c) => c.isFaceup() && c.isFloodgate() && !c.isDisabled())
        );
      }
      case Slumber: {
        const threatened = this.botDuel.chainTargets.find(
          (c) =>
            c.controller === 0 &&
            c.location === CardLocation.MonsterZone &&
            c.isFaceup(),
        );
        let slumberTarget = threatened ?? this.enemy.battlingMonster;
        if (
          slumberTarget == null &&
          this.fountainUp &&
          this.bot.hand.length <= 2 &&
          this.myTurn
        ) {
          slumberTarget = this.bot.getMonsters().find((c) => c.isFaceup());
        }
        if (slumberTarget == null) {
          return false;
        }
        this.ai.selectCard(slumberTarget);
        return true;
      }
      case Destruction: {
        return (
          this.enemy
            .getSpells()
            .some(
              (c) =>
                c.isFaceup() &&
                (c.hasType(CardType.Field) ||
                  c.hasType(CardType.Continuous) ||
                  c.isFloodgate()),
            ) ||
          (this.myTurn && this.enemy.getSpells().some((c) => !c.isFaceup()))
        );
      }
      case Fire: {
        return this.enemy
          .getMonsters()
          .some(
            (c) =>
              c.isSpecialSummoned &&
              (this.myTurn ||
                this.botDuel.phase === DuelPhase.BattleStart ||
                c.attack >= 1800 ||
                c.isFloodgate() ||
                c.isMonsterDangerous() ||
                c.hasType(CardType.Link) ||
                this.enemy.getMonsterCount() >= 2),
          );
      }
      case Dispelling: {
        return true;
      }
      default: {
        return false;
      }
    }
  }

  runickFusion() {
    if (
      this.activateDescription !== stringId(this.dynamicCard.id, 1) ||
      this.preserveLethalBattle()
    ) {
      return false;
    }
    if (
      !this.haveFountain &&
      ((this.bot.hasInGraveyard(Fountain) && this.bot.hasInExtra(Geri)) ||
        (this.bot.hasInExtra(Hugin) &&
          this.bot.hand.some((c) => c !== this.dynamicCard)))
    ) {
      return true;
    }
    if (this.botDuel.chainTargets.includes(this.dynamicCard)) {
      return true;
    }
    return (
      (!this.myTurn &&
        this.bot.getMonsterCount() === 0 &&
        this.enemy.battlingMonster != null) ||
      (this.myTurn &&
        this.fountainUp &&
        this.bot.graveyard.some((c) => c.isCode(QuickPlays)) &&
        (this.dynamicCard.isCode(Dispelling, Slumber) ||
          this.bot.hand.filter((c) => c.id === this.dynamicCard.id).length >=
            2))
    );
  }

  tributeDragon() {
    const fuel = orderBy(
      this.bot.getMonsters().filter((c) => c.isCode(Dragons)),
      down(
        (c) =>
          c.isCode(Druiswurm) &&
          this.enemy.getMonsters().some((e) => e.isSpecialSummoned),
      ),
      down((c) => c.isCode(Saronir)),
    )[0];
    if (
      fuel == null ||
      (this.bot.hasInSpellZone(Regained) &&
        !(
          fuel.isCode(Druiswurm) &&
          this.enemy.getMonsters().some((c) => c.isSpecialSummoned)
        ))
    ) {
      return false;
    }
    this.ai.selectCard(fuel);
    return true;
  }

  bystialEffect() {
    let source;
    if (this.dynamicCard.location !== CardLocation.Hand) {
      return true;
    }
    // Banish a live enemy Graveyard target in chain. On our own turn, use spent Runick Fusions to make a Level 6 body.
    let target = this.botDuel.chainTargets.findLast(
      (c) =>
        c.controller === 1 &&
        c.location === CardLocation.Grave &&
        lightOrDark(c),
    );
    target ??=
      this.util.getLastChainCard() != null &&
      ((source = this.util.getLastChainCard()), true) &&
      source.controller === 1 &&
      source.location === CardLocation.Grave &&
      lightOrDark(source)
        ? source
        : null;
    if (
      target == null &&
      (this.myTurn ||
        this.botDuel.phase === DuelPhase.End ||
        this.enemy.battlingMonster != null)
    ) {
      target =
        orderBy(
          this.enemy.graveyard.filter(lightOrDark),
          down((c) => c.attack),
        )[0] ??
        orderBy(
          this.bot.graveyard.filter(lightOrDark),
          down((c) => c.isCode(Geri, Hugin)),
          up((c) => c.isCode(Lubellion, Golden, Ecclesia)),
        )[0];
    }
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  stormEffect() {
    if (this.activateDescription === stringId(Storm, 0)) {
      return !this.preserveLethalBattle() && this.selectStormBanishCount();
    }
    return (
      this.activateDescription === stringId(Storm, 1) &&
      !this.preserveLethalBattle() &&
      (!this.haveFountain ||
        this.bot.getMonsterCount() === 0 ||
        this.botDuel.chainTargets.includes(this.dynamicCard))
    );
  }

  makeSynchroMaterial() {
    if (
      !this.myTurn ||
      this.botDuel.currentChain.length !== 0 ||
      !this.haveFountain ||
      (this.botDuel.phase !== DuelPhase.Main1 &&
        this.botDuel.phase !== DuelPhase.Main2) ||
      this.activateDescription !== stringId(this.dynamicCard.id, 1) ||
      !this.bot.hasInExtra(TriEdge) ||
      !this.bot.hasInExtra(Hugin) ||
      this.bot.getMonsters().some((c) => c.isFaceup() && c.level === 2)
    ) {
      return false;
    }
    if (
      !this.bot
        .getMonsters()
        .some(
          (c) => c.isFaceup() && c.level === 4 && c.hasType(CardType.Tuner),
        ) &&
      !(
        this.bot.getMonsterCount() === 0 &&
        this.bot.hand.some((c) => c.isCode(Golden, Quem, Ecclesia))
      )
    ) {
      return false;
    }
    if (
      this.enemy.getMonsterCount() === 0 &&
      this.botDuel.turn > 1 &&
      this.util.getTotalAttackingMonsterAttack(0) >= this.enemy.lifePoints
    ) {
      return false;
    }
    this.ai.selectCard(Hugin);
    return true;
  }

  exchangeMonster() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return this.bot.deck.length > 0;
    }
    let tribute = this.bot
      .getMonsters()
      .find(
        (c) =>
          this.botDuel.chainTargets.includes(c) &&
          c.isCode(Hugin, Lubellion, Magnamhut, Druiswurm, Baldrake, Saronir),
      );
    if (tribute == null && this.myTurn && this.enemy.getMonsterCount() > 0) {
      tribute = this.bot
        .getMonsters()
        .find(
          (c) =>
            c.isCode(Druiswurm) &&
            this.enemy.getMonsters().some((e) => e.isSpecialSummoned),
        );
    }
    if (
      tribute == null &&
      this.myTurn &&
      this.bot.getMonsters().some((c) => c.isCode(Dragons))
    ) {
      tribute = this.bot
        .getMonsters()
        .find((c) => c.isCode(Hugin) && this.bot.hasInExtra(Allvain));
    }
    if (
      tribute == null ||
      !this.bot.hasInExtra(
        tribute.isCode(Hugin)
          ? Allvain
          : tribute.isCode(Lubellion)
            ? Scarlight
            : Malong,
      )
    ) {
      return false;
    }
    this.ai.selectCard(tribute);
    this.ai.selectNextCard(
      tribute.isCode(Hugin)
        ? Allvain
        : tribute.isCode(Lubellion)
          ? Scarlight
          : Malong,
    );
    return true;
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length === 0 || cards.some((c) => c == null) || max < 1) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const actor = this.botDuel.currentChain.at(-1)?.id ?? 0;
    const count = Math.min(max, Math.max(min, 1));
    const own = cards.every((c) => c.controller === 0);
    if (
      hint === 507 &&
      own &&
      cards.every(
        (c) => c.location === CardLocation.Grave && c.isCode(QuickPlays),
      )
    ) {
      return orderBy(
        cards,
        down((c) => c.isCode(Tip)),
      ).slice(0, max);
    }
    if (
      hint === 506 &&
      own &&
      cards.every(
        (c) =>
          c.location === CardLocation.Deck &&
          (c.isCode(QuickPlays) || c.isCode(Fountain)),
      )
    ) {
      return pick(
        cards,
        count,
        this.haveFountain ? Curses : Fountain,
        Tip,
        Fire,
      );
    }
    if (
      own &&
      cards.every((c) => c.location === CardLocation.Hand) &&
      (hint === 501 || hint === 504)
    ) {
      return orderBy(
        cards,
        down((c) => c.isCode(Saronir)),
        down((c) => c.isCode(Lubellion, Golden)),
        down((c) => this.bot.hand.filter((s) => s.id === c.id).length > 1),
        up((c) => c.isCode(Fountain, Tip)),
      ).slice(0, count);
    }
    if (
      own &&
      cards.every(
        (c) =>
          c.location === CardLocation.Deck || c.location === CardLocation.Grave,
      ) &&
      hint === 506 &&
      cards.every((c) => c.isCode(Dragons) || c.isCode(Lubellion))
    ) {
      return pick(
        cards,
        count,
        !this.bot.hasInHand(Magnamhut) ? Magnamhut : 0,
        !this.bot.hasInHand(Lubellion) ? Lubellion : 0,
        Druiswurm,
        Baldrake,
        Saronir,
      );
    }
    if (actor === Saronir && own && hint === 504) {
      return pick(cards, count, Lubellion, Saronir);
    }
    if (actor === Quem && own) {
      return pick(cards, count, Golden, Ecclesia);
    }
    if (own && (actor === Golden || actor === Luluwalilith)) {
      return pick(cards, count, Quem, Ecclesia);
    }
    if (actor === Regained && hint === 509 && own) {
      return pick(cards, count, Magnamhut, Baldrake, Druiswurm, Saronir);
    }
    if (actor === DisPater && hint === 509) {
      return pick(cards, count, Quem, Magnamhut, Druiswurm, Ecclesia);
    }
    if (
      hint === 509 &&
      cards.every(
        (c) =>
          c.location === CardLocation.Extra && c.isCode(Hugin, Geri, Sleipnir),
      )
    ) {
      return pick(
        cards,
        count,
        !this.haveFountain && this.bot.hasInGraveyard(Fountain) ? Geri : 0,
        !this.haveFountain ? Hugin : 0,
        this.enemy.battlingMonster != null ? Sleipnir : 0,
        Hugin,
        Geri,
      );
    }
    if (
      cards.every(
        (c) =>
          c.controller === 1 &&
          (c.location === CardLocation.MonsterZone ||
            c.location === CardLocation.SpellZone),
      )
    ) {
      return orderBy(
        cards,
        down((c) => c === this.enemySource && !c.isDisabled()),
        down((c) => c.isFloodgate() || c.isMonsterDangerous()),
        down(
          (c) =>
            c.isFaceup() &&
            (c.hasType(CardType.Continuous) || c.hasType(CardType.Field)),
        ),
        down((c) => c.attack),
      ).slice(0, count);
    }
    if (
      cards.every(
        (c) => c.location === CardLocation.Grave && c.controller === 0,
      ) &&
      hint === 506
    ) {
      return pick(
        cards,
        count,
        !this.haveFountain ? Fountain : 0,
        !this.bot.hasInHand(Tip) ? Tip : 0,
        Curses,
      );
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default RankedRunickExecutor;
