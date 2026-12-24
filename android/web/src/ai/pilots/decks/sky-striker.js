// What several deck plans share.
import {
  CardLocation,
  CardPosition,
  CardType,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
const CardId = {
  Raye: 26077387,
  Kagari: 63288573,
  Shizuku: 90673288,
  Hayate: 8491308,
  Token: 52340444,
  Engage: 63166095,
  HornetDrones: 52340444,
  WidowAnchor: 98338152,
  Afterburners: 99550630,
  JammingWave: 25955749,
  Multirole: 24010609,
  HerculesBase: 97616504,
  AreaZero: 50005218,
  AshBlossom: 14558127,
  GhostRabbit: 59438930,
  MaxxC: 23434538,
  JetSynchron: 9742784,
  EffectVeiler: 97268402,
  ReinforcementOfTheArmy: 32807846,
  FoolishBurialGoods: 35726888,
  UpstartGoblin: 70368879,
  MetalfoesFusion: 73594093,
  TwinTwisters: 43898403,
  SolemnJudgment: 41420027,
  SolemnWarning: 84749824,
  HiSpeedroidChanbara: 42110604,
  TopologicBomberDragon: 5821478,
  TopologicTrisbaena: 72529749,
  SummonSorceress: 61665245,
  TroymareUnicorn: 38342335,
  TroymarePhoenix: 2857636,
  CrystronNeedlefiber: 50588353,
  Linkuriboh: 41999284,
};

export class SkyStrikerExecutor extends DefaultExecutor {
  kagariSummoned = false;
  widowAnchorTarget = null;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, CardId.AshBlossom, () =>
      this.defaultTrap(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.GhostRabbit, () =>
      this.defaultTrap(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.EffectVeiler, () =>
      this.defaultBreakthroughSkill(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.SolemnWarning, () =>
      this.defaultSolemnWarning(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.SolemnJudgment, () =>
      this.defaultSolemnJudgment(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.MaxxC, () =>
      this.maxxCEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.ReinforcementOfTheArmy);
    this.addExecutor(ExecutorType.Activate, CardId.UpstartGoblin);
    this.addExecutor(ExecutorType.Activate, CardId.FoolishBurialGoods, () =>
      this.foolishBurialGoodsEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.TwinTwisters, () =>
      this.twinTwistersEffect(),
    );
    //
    this.addExecutor(ExecutorType.Activate, CardId.Multirole, () =>
      this.multiroleHandEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.WidowAnchor, () =>
      this.widowAnchorEffectFirst(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Afterburners, () =>
      this.afterburnersEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.JammingWave, () =>
      this.jammingWaveEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Engage, () =>
      this.engageEffectFirst(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.HornetDrones, () =>
      this.hornetDronesEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.WidowAnchor, () =>
      this.widowAnchorEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.HerculesBase, () =>
      this.herculesBaseEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.AreaZero, () =>
      this.areaZeroEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Multirole, () =>
      this.multiroleEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Engage, () =>
      this.engageEffect(),
    );
    //
    this.addExecutor(ExecutorType.Summon, CardId.JetSynchron, () =>
      this.tunerSummon(),
    );
    this.addExecutor(ExecutorType.Summon, CardId.EffectVeiler, () =>
      this.tunerSummon(),
    );
    this.addExecutor(ExecutorType.Summon, CardId.GhostRabbit, () =>
      this.tunerSummon(),
    );
    this.addExecutor(ExecutorType.Summon, CardId.AshBlossom, () =>
      this.tunerSummon(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Raye, () =>
      this.rayeEffect(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.Kagari, () =>
      this.kagariSummon(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Kagari, () =>
      this.kagariEffect(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.CrystronNeedlefiber, () =>
      this.crystronNeedlefiberSummon(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.CrystronNeedlefiber, () =>
      this.crystronNeedlefiberEffect(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.SummonSorceress);
    this.addExecutor(ExecutorType.Activate, CardId.SummonSorceress, () =>
      this.summonSorceressEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.JetSynchron, () =>
      this.jetSynchronEffect(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.HiSpeedroidChanbara);
    this.addExecutor(ExecutorType.SpSummon, CardId.Shizuku, () =>
      this.shizukuSummon(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Shizuku, () =>
      this.shizukuEffect(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.Hayate, () =>
      this.hayateSummon(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Hayate, () =>
      this.hayateEffect(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      CardId.TopologicBomberDragon,
      this.util.isTurn1OrMain2,
    );
    this.addExecutor(ExecutorType.Summon, CardId.Raye, () => this.rayeSummon());
    //
    this.addExecutor(ExecutorType.SpellSet, CardId.SolemnJudgment);
    this.addExecutor(ExecutorType.SpellSet, CardId.SolemnWarning);
    this.addExecutor(ExecutorType.SpellSet, CardId.WidowAnchor);
    this.addExecutor(ExecutorType.SpellSet, CardId.HerculesBase);
    this.addExecutor(ExecutorType.SpellSet, CardId.TwinTwisters, () =>
      this.handFull(),
    );
    this.addExecutor(ExecutorType.SpellSet, CardId.HornetDrones, () =>
      this.handFull(),
    );
    //
    this.addExecutor(ExecutorType.Activate, CardId.MetalfoesFusion);
    this.addExecutor(ExecutorType.Activate, CardId.Multirole, () =>
      this.multiroleEPEffect(),
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  onSelectHand() {
    // go first
    return true;
  }

  onNewTurn() {
    this.kagariSummoned = false;
    this.widowAnchorTarget = null;
  }

  onPreBattleBetween(attacker, defender) {
    if (!defender.isMonsterHasPreventActivationEffectInBattle()) {
      if (
        attacker.isCode(CardId.HiSpeedroidChanbara) &&
        !attacker.isDisabled()
      ) {
        attacker.realPower += 200;
      }
    }
    return super.onPreBattleBetween(attacker, defender);
  }

  onSelectYesNo(desc) {
    if (desc === stringId(CardId.SummonSorceress, 2)) {
      return false;
    }
    if (desc === stringId(CardId.Engage, 0)) {
      return true;
    }
    if (desc === stringId(CardId.WidowAnchor, 0)) {
      return true;
    }
    if (desc === stringId(CardId.JammingWave, 0)) {
      const target = this.util.getBestEnemyMonster();
      if (target != null) {
        this.ai.selectCard(target);
        return true;
      } else {
        return false;
      }
    }
    if (desc === stringId(CardId.Afterburners, 0)) {
      const target = this.util.getBestEnemySpell();
      if (target != null) {
        this.ai.selectCard(target);
        return true;
      } else {
        return false;
      }
    }
    return super.onSelectYesNo(desc);
  }

  maxxCEffect() {
    return this.botDuel.player === 1;
  }

  twinTwistersEffect() {
    if (this.util.chainContainsCard(CardId.TwinTwisters)) {
      return false;
    }
    const targets = [];
    for (const target of this.enemy.getSpells()) {
      if (target.isFloodgate()) {
        targets.push(target);
      }
      if (targets.length >= 2) {
        break;
      }
    }
    if (targets.length < 2) {
      for (const target of this.enemy.getSpells()) {
        targets.push(target);
        if (targets.length >= 2) {
          break;
        }
      }
    }
    if (targets.length > 0) {
      this.ai.selectCard(this.getDiscardHand());
      this.ai.selectNextCard(targets);
      return true;
    }
    return false;
  }

  foolishBurialGoodsEffect() {
    this.ai.selectCard(
      CardId.MetalfoesFusion,
      CardId.WidowAnchor,
      CardId.Engage,
      CardId.HornetDrones,
    );
    return true;
  }

  multiroleHandEffect() {
    return this.dynamicCard.location === CardLocation.Hand;
  }

  multiroleEPEffect() {
    if (this.botDuel.phase !== DuelPhase.End) {
      return false;
    }
    const targets = [CardId.Engage, CardId.HornetDrones, CardId.WidowAnchor];
    this.ai.selectCard(targets);
    this.ai.selectNextCard(targets);
    this.ai.selectThirdCard(targets);
    return true;
  }

  afterburnersEffect() {
    const target = this.util.getBestEnemyMonster(true, true);
    if (target != null) {
      this.ai.selectCard(target);
      return true;
    }
    return false;
  }

  jammingWaveEffect() {
    let target = null;
    for (const card of this.enemy.getSpells()) {
      if (card.isFacedown()) {
        target = card;
        break;
      }
    }
    if (target != null) {
      this.ai.selectCard(target);
      return true;
    }
    return false;
  }

  widowAnchorEffectFirst() {
    if (this.util.chainContainsCard(CardId.WidowAnchor)) {
      return false;
    }
    const target = this.util.getProblematicEnemyMonster(0, true);
    if (target != null) {
      this.widowAnchorTarget = target;
      this.ai.selectCard(target);
      return true;
    }
    return false;
  }

  engageEffectFirst() {
    if (!this.haveThreeSpellsInGrave()) {
      return false;
    }
    const target = this.getCardToSearch();
    if (target > 0) {
      this.ai.selectCard(target);
    } else {
      this.ai.selectCard(
        CardId.Multirole,
        CardId.AreaZero,
        CardId.Afterburners,
        CardId.JammingWave,
        CardId.Raye,
      );
    }
    return true;
  }

  engageEffect() {
    const target = this.getCardToSearch();
    if (target > 0) {
      this.ai.selectCard(target);
    } else {
      this.ai.selectCard(
        CardId.Multirole,
        CardId.AreaZero,
        CardId.Afterburners,
        CardId.JammingWave,
        CardId.Raye,
      );
    }
    return true;
  }

  hornetDronesEffect() {
    if (this.botDuel.player === 1) {
      return this.botDuel.phase === DuelPhase.End;
    } else {
      if (this.botDuel.phase !== DuelPhase.Main1) {
        return false;
      }
      if (this.botDuel.currentChain.length > 0) {
        return false;
      }
      if (this.bot.getMonstersExtraZoneCount() === 0) {
        return true;
      }
      if (this.bot.hasInMonstersZone(CardId.SummonSorceress)) {
        return true;
      }
      if (
        this.bot.hasInMonstersZone(CardId.TopologicBomberDragon) &&
        this.enemy.getMonsterCount() > 1
      ) {
        return true;
      }
      if (!this.util.isTurn1OrMain2()) {
        for (const card of this.bot.hand) {
          if (card.isTuner()) {
            return true;
          }
        }
      }
    }
    return false;
  }

  widowAnchorEffect() {
    if (this.defaultBreakthroughSkill()) {
      this.widowAnchorTarget = this.util.getLastChainCard();
      return true;
    }
    if (
      !this.haveThreeSpellsInGrave() ||
      this.botDuel.player === 1 ||
      this.botDuel.phase < DuelPhase.Main1 ||
      this.botDuel.phase >= DuelPhase.Main2 ||
      this.util.chainContainsCard(CardId.WidowAnchor)
    ) {
      return false;
    }
    const target = this.util.getBestEnemyMonster(true, true);
    if (
      target != null &&
      !target.isDisabled() &&
      !target.hasType(CardType.Normal)
    ) {
      this.widowAnchorTarget = target;
      this.ai.selectCard(target);
      return true;
    }
    return false;
  }

  herculesBaseEffect() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      const targets = [];
      for (const card of this.bot.getGraveyardMonsters()) {
        if (card.isCode(CardId.Hayate, CardId.Kagari, CardId.Shizuku)) {
          targets.push(card);
        }
      }
      if (targets.length > 0) {
        this.ai.selectCard(targets);
        return true;
      }
    } else {
      if (this.util.isTurn1OrMain2()) {
        return false;
      }
      const bestBotMonster = this.util.getBestBotMonster(true);
      if (bestBotMonster != null) {
        const bestPower = bestBotMonster.attack;
        let count = 0;
        const have3 = this.haveThreeSpellsInGrave();
        for (const target of this.enemy.getMonsters()) {
          if (
            target.getDefensePower() < bestPower &&
            !target.isMonsterInvincible()
          ) {
            count++;
            if (count > 1 || have3) {
              this.ai.selectCard(bestBotMonster);
              return true;
            }
          }
        }
      }
    }
    return false;
  }

  areaZeroEffect() {
    if (
      this.dynamicCard.location === CardLocation.Hand ||
      this.dynamicCard.location === CardLocation.Grave
    ) {
      return true;
    }
    for (const target of this.bot.getMonsters()) {
      if (
        target === this.widowAnchorTarget &&
        this.botDuel.phase === DuelPhase.Main2
      ) {
        this.ai.selectCard(target);
        return true;
      }
    }
    for (const target of this.bot.getMonsters()) {
      if (
        target.isCode(CardId.Raye) &&
        this.bot.getMonstersExtraZoneCount() === 0
      ) {
        this.ai.selectCard(target);
        return true;
      }
    }
    for (const target of this.bot.getSpells()) {
      if (
        !target.isCode(CardId.AreaZero, CardId.Multirole, CardId.WidowAnchor) &&
        target.isSpell()
      ) {
        this.ai.selectCard(target);
        return true;
      }
    }
    return false;
  }

  multiroleEffect() {
    if (this.dynamicCard.location === CardLocation.SpellZone) {
      for (const target of this.bot.getMonsters()) {
        if (
          target === this.widowAnchorTarget &&
          this.botDuel.phase === DuelPhase.Main2
        ) {
          this.ai.selectCard(target);
          return true;
        }
      }
      for (const target of this.bot.getMonsters()) {
        if (
          target.isCode(CardId.Raye) &&
          this.bot.getMonstersExtraZoneCount() === 0
        ) {
          this.ai.selectCard(target);
          return true;
        }
      }
      for (const target of this.bot.getSpells()) {
        if (target.isCode(CardId.AreaZero)) {
          this.ai.selectCard(target);
          return true;
        }
      }
      for (const target of this.bot.getSpells()) {
        if (
          !target.isCode(CardId.Multirole, CardId.WidowAnchor) &&
          target.isSpell()
        ) {
          this.ai.selectCard(target);
          return true;
        }
      }
    }
    return false;
  }

  rayeSummon() {
    if (this.bot.getMonstersExtraZoneCount() === 0) {
      return true;
    }
    return false;
  }

  rayeEffect() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return true;
    }
    if (this.dynamicCard.isDisabled()) {
      return false;
    }
    if (this.util.isChainTarget(this.dynamicCard)) {
      this.rayeSelectTarget();
      return true;
    }
    if (
      this.dynamicCard.attacked &&
      this.botDuel.phase === DuelPhase.BattleStart
    ) {
      this.rayeSelectTarget();
      return true;
    }
    if (
      this.dynamicCard === this.bot.battlingMonster &&
      this.botDuel.player === 1
    ) {
      this.rayeSelectTarget();
      return true;
    }
    if (this.botDuel.phase === DuelPhase.Main2) {
      this.rayeSelectTarget();
      return true;
    }
    return false;
  }

  rayeSelectTarget() {
    if (
      !this.kagariSummoned &&
      this.bot.hasInGraveyard([
        CardId.Engage,
        CardId.HornetDrones,
        CardId.WidowAnchor,
      ])
    ) {
      this.ai.selectCard(CardId.Kagari);
    } else {
      this.ai.selectCard(CardId.Shizuku, CardId.Kagari, CardId.Hayate);
    }
  }

  kagariSummon() {
    if (
      this.bot.hasInGraveyard([
        CardId.Engage,
        CardId.HornetDrones,
        CardId.WidowAnchor,
      ])
    ) {
      this.kagariSummoned = true;
      return true;
    }
    return false;
  }

  kagariEffect() {
    if (
      this.emptyMainMonsterZone() &&
      this.util.getProblematicEnemyMonster() != null &&
      this.bot.hasInGraveyard(CardId.Afterburners)
    ) {
      this.ai.selectCard(CardId.Afterburners);
    } else if (
      this.emptyMainMonsterZone() &&
      this.util.getProblematicEnemySpell() != null &&
      this.bot.hasInGraveyard(CardId.JammingWave)
    ) {
      this.ai.selectCard(CardId.JammingWave);
    } else {
      this.ai.selectCard(
        CardId.Engage,
        CardId.HornetDrones,
        CardId.WidowAnchor,
      );
    }
    return true;
  }

  shizukuSummon() {
    if (this.util.isTurn1OrMain2()) {
      return true;
    }
    return false;
  }

  shizukuEffect() {
    // The core offers only Spells with a different name from every card in our GY.
    this.ai.selectCard(
      CardId.Engage,
      CardId.WidowAnchor,
      CardId.HornetDrones,
      CardId.Multirole,
      CardId.Afterburners,
      CardId.JammingWave,
      CardId.AreaZero,
      CardId.HerculesBase,
    );
    return true;
  }

  hayateSummon() {
    if (this.util.isTurn1OrMain2()) {
      return false;
    }
    return true;
  }

  hayateEffect() {
    if (!this.bot.hasInGraveyard(CardId.Raye)) {
      this.ai.selectCard(CardId.Raye);
    } else if (!this.bot.hasInGraveyard(CardId.HornetDrones)) {
      this.ai.selectCard(CardId.HornetDrones);
    } else if (!this.bot.hasInGraveyard(CardId.WidowAnchor)) {
      this.ai.selectCard(CardId.WidowAnchor);
    }
    return true;
  }

  tunerSummon() {
    return (
      !this.bot.hasInMonstersZone([
        CardId.AshBlossom,
        CardId.EffectVeiler,
        CardId.GhostRabbit,
        CardId.JetSynchron,
      ]) &&
      !this.util.isTurn1OrMain2() &&
      this.bot.getMonsterCount() > 0 &&
      this.bot.hasInExtra(CardId.CrystronNeedlefiber)
    );
  }

  crystronNeedlefiberSummon() {
    return !this.util.isTurn1OrMain2();
  }

  crystronNeedlefiberEffect() {
    this.ai.selectCard(CardId.JetSynchron);
    return true;
  }

  summonSorceressEffect() {
    if (this.activateDescription === -1) {
      return false;
    }
    return true;
  }

  jetSynchronEffect() {
    if (
      this.bot.hasInMonstersZone(CardId.Raye) ||
      this.bot.hasInMonstersZone(CardId.CrystronNeedlefiber)
    ) {
      this.ai.selectCard(this.getDiscardHand());
      this.ai.selectPosition(CardPosition.FaceUpDefence);
      return true;
    }
    return false;
  }

  handFull() {
    return this.bot.getSpellCountWithoutField() < 4 && this.bot.hand.length > 4;
  }

  getDiscardHand() {
    if (this.bot.hasInHand(CardId.MetalfoesFusion)) {
      return CardId.MetalfoesFusion;
    }
    if (
      this.bot.hasInHand(CardId.Raye) &&
      !this.bot.hasInGraveyard(CardId.Raye)
    ) {
      return CardId.Raye;
    }
    if (this.bot.hasInHand(CardId.JetSynchron)) {
      return CardId.JetSynchron;
    }
    if (this.bot.hasInHand(CardId.ReinforcementOfTheArmy)) {
      return CardId.ReinforcementOfTheArmy;
    }
    if (this.bot.hasInHand(CardId.FoolishBurialGoods)) {
      return CardId.FoolishBurialGoods;
    }
    return 0;
  }

  remainingInDeck(cardId) {
    const initialCopies =
      this.deck?.main?.filter((id) => id === cardId).length ?? 0;
    return this.bot.getRemainingCount(cardId, initialCopies);
  }

  getCardToSearch() {
    if (
      !this.bot.hasInHand(CardId.HornetDrones) &&
      this.remainingInDeck(CardId.HornetDrones) > 0
    ) {
      return CardId.HornetDrones;
    } else if (
      this.util.getProblematicEnemyMonster() != null &&
      this.remainingInDeck(CardId.WidowAnchor) > 0
    ) {
      return CardId.WidowAnchor;
    } else if (
      this.emptyMainMonsterZone() &&
      this.util.getProblematicEnemyMonster() != null &&
      this.remainingInDeck(CardId.Afterburners) > 0
    ) {
      return CardId.Afterburners;
    } else if (
      this.emptyMainMonsterZone() &&
      this.util.getProblematicEnemySpell() != null &&
      this.remainingInDeck(CardId.JammingWave) > 0
    ) {
      return CardId.JammingWave;
    } else if (
      !this.bot.hasInHand(CardId.Raye) &&
      !this.bot.hasInMonstersZone(CardId.Raye) &&
      this.remainingInDeck(CardId.Raye) > 0
    ) {
      return CardId.Raye;
    } else if (
      !this.bot.hasInHand(CardId.WidowAnchor) &&
      !this.bot.hasInSpellZone(CardId.WidowAnchor) &&
      this.remainingInDeck(CardId.WidowAnchor) > 0
    ) {
      return CardId.WidowAnchor;
    }
    return 0;
  }

  emptyMainMonsterZone() {
    for (let i = 0; i < 5; i++) {
      if (this.bot.monsterZone[i] != null) {
        return false;
      }
    }
    return true;
  }

  haveThreeSpellsInGrave() {
    let count = 0;
    for (const card of this.bot.graveyard) {
      if (card.isSpell()) {
        count++;
      }
    }
    return count >= 3;
  }
}
