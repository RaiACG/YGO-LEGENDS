// How any deck handles common cards and battles.
import {
  compareDefensePower,
  getDangerousMonster,
  getFloodgate,
  getHighestAttackMonster,
  getMatchingCards,
  getShouldBeDisabledBeforeItUseEffectMonster,
} from "./card-search.js";
import {
  CardAttribute,
  CardLocation,
  CardPosition,
  CardRace,
  CardType,
  DuelPhase,
  ExecutorType,
  stringId,
} from "./constants.js";
import { Executor } from "./executor.js";
import { down, orderBy, sum } from "./lists.js";
export const _CardId = {
  JizukirutheStarDestroyingKaiju: 63941210,
  ThunderKingtheLightningstrikeKaiju: 48770333,
  DogorantheMadFlameKaiju: 93332803,
  RadiantheMultidimensionalKaiju: 28674152,
  GadarlatheMysteryDustKaiju: 36956512,
  KumongoustheStickyStringKaiju: 29726552,
  GamecieltheSeaTurtleKaiju: 55063751,
  SuperAntiKaijuWarMachineMechaDogoran: 84769941,
  UltimateConductorTytanno: 18940556,
  ElShaddollConstruct: 20366274,
  AllyOfJusticeCatastor: 26593852,
  DupeFrog: 46239604,
  MaraudingCaptain: 2460565,
  BlackRoseDragon: 73580471,
  JudgmentDragon: 57774843,
  TopologicTrisbaena: 72529749,
  EvilswarmExcitonKnight: 46772449,
  HarpiesFeatherDuster: 18144506,
  DarkMagicAttack: 2314238,
  MysticalSpaceTyphoon: 5318639,
  CosmicCyclone: 8267140,
  ChickenGame: 67616300,
  CastelTheSkyblasterMusketeer: 82633039,
  CrystalWingSynchroDragon: 50954680,
  NumberS39UtopiaTheLightning: 56832966,
  Number39Utopia: 84013237,
  UltimayaTzolkin: 1686814,
  MekkKnightCrusadiaAstram: 21887175,
  MoonMirrorShield: 19508728,
  PhantomKnightsFogBlade: 25542642,
  VampireFraeulein: 6039967,
  InjectionFairyLily: 79575620,
  BlueEyesChaosMAXDragon: 55410871,
  AshBlossom: 14558127,
  MaxxC: 23434538,
  LockBird: 94145021,
  GhostOgreAndSnowRabbit: 59438930,
  GhostBelle: 73642296,
  EffectVeiler: 63845230,
  ArtifactLancea: 34267821,
  CalledByTheGrave: 24224830,
  InfiniteImpermanence: 10045474,
  GalaxySoldier: 46659709,
  MacroCosmos: 30241314,
  UpstartGoblin: 70368879,
  CyberEmergency: 60600126,
  EaterOfMillions: 63845230,
  InvokedPurgatrio: 12307878,
  ChaosAncientGearGiant: 51788412,
  UltimateAncientGearGolem: 12652643,
  RedDragonArchfiend: 70902743,
  ImperialOrder: 61740673,
  NaturiaBeast: 33198837,
  AntiSpellFragrance: 58921041,
};

export class DefaultExecutor extends Executor {
  honestEffectCount = 0;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, _CardId.ChickenGame, () =>
      this.defaultChickenGame(),
    );
  }

  onSelectAttackTarget(attacker, defenders) {
    if (attacker.canDirectAttack) {
      return this.ai.attack(attacker, null);
    }
    // A custom battle hook can commit resources on its first accepted attack.
    // Only the shared hook can preview further defenders without consuming a deck's state.
    const compareDamage =
      this.onPreBattleBetween === DefaultExecutor.prototype.onPreBattleBetween;
    let fallback = null;
    let fallbackPower = 0;
    for (const defender of defenders) {
      if (fallback != null && (!defender.isFaceup() || !defender.isAttack())) {
        continue;
      }
      attacker.realPower = attacker.attack;
      defender.realPower = defender.getDefensePower();
      if (!this.onPreBattleBetween(attacker, defender)) {
        continue;
      }
      if (
        attacker.realPower > defender.realPower ||
        (attacker.realPower >= defender.realPower &&
          attacker.isLastAttacker &&
          defender.isAttack())
      ) {
        if (
          !compareDamage ||
          (defender.isFaceup() &&
            defender.isAttack() &&
            attacker.realPower - defender.realPower >= this.enemy.lifePoints)
        ) {
          return this.ai.attack(attacker, defender);
        }
        if (fallback == null) {
          fallback = defender;
          fallbackPower = attacker.realPower;
        }
      }
    }
    if (fallback == null) {
      return null;
    }
    attacker.realPower = fallbackPower;
    return this.ai.attack(attacker, fallback);
  }

  onPreBattleBetween(attacker, defender) {
    if (attacker.realPower <= 0) {
      return false;
    }
    if (!attacker.isMonsterHasPreventActivationEffectInBattle()) {
      if (defender.isMonsterInvincible() && defender.isDefense()) {
        return false;
      }
      if (defender.isMonsterDangerous()) {
        const canIgnoreIt =
          !attacker.isDisabled() &&
          ((attacker.isCode(_CardId.UltimateConductorTytanno) &&
            defender.isDefense()) ||
            (attacker.isCode(_CardId.ElShaddollConstruct) &&
              defender.isSpecialSummoned) ||
            (attacker.isCode(_CardId.AllyOfJusticeCatastor) &&
              !defender.hasAttribute(CardAttribute.Dark)));
        if (!canIgnoreIt) {
          return false;
        }
      }
      for (const equip of defender.equipCards) {
        if (equip.isCode(_CardId.MoonMirrorShield) && !equip.isDisabled()) {
          return false;
        }
      }
      if (!defender.isDisabled()) {
        if (
          defender.isCode(_CardId.MekkKnightCrusadiaAstram) &&
          defender.isAttack() &&
          attacker.isSpecialSummoned
        ) {
          return false;
        }
        if (
          defender.isCode(_CardId.CrystalWingSynchroDragon) &&
          defender.isAttack() &&
          attacker.level >= 5
        ) {
          return false;
        }
        if (
          defender.isCode(_CardId.AllyOfJusticeCatastor) &&
          !attacker.hasAttribute(CardAttribute.Dark)
        ) {
          return false;
        }
        if (
          defender.isCode(_CardId.NumberS39UtopiaTheLightning) &&
          defender.isAttack() &&
          defender.hasXyzMaterial(2, _CardId.Number39Utopia)
        ) {
          defender.realPower = 5000;
        }
        if (defender.isCode(_CardId.VampireFraeulein)) {
          defender.realPower +=
            this.enemy.lifePoints > 3000 ? 3000 : this.enemy.lifePoints - 100;
        }
        if (
          defender.isCode(_CardId.InjectionFairyLily) &&
          this.enemy.lifePoints > 2000
        ) {
          defender.realPower += 3000;
        }
      }
    }
    if (!defender.isMonsterHasPreventActivationEffectInBattle()) {
      if (
        attacker.isCode(_CardId.NumberS39UtopiaTheLightning) &&
        !attacker.isDisabled() &&
        attacker.hasXyzMaterial(2, _CardId.Number39Utopia)
      ) {
        attacker.realPower = 5000;
      }
      for (const equip of attacker.equipCards) {
        if (equip.isCode(_CardId.MoonMirrorShield) && !equip.isDisabled()) {
          attacker.realPower = defender.realPower + 100;
        }
      }
    }
    if (
      this.enemy.hasInMonstersZone(_CardId.MekkKnightCrusadiaAstram, true) &&
      !defender.isCode(_CardId.MekkKnightCrusadiaAstram)
    ) {
      return false;
    }
    if (
      this.enemy.hasInMonstersZone(_CardId.DupeFrog, true) &&
      !defender.isCode(_CardId.DupeFrog)
    ) {
      return false;
    }
    if (
      this.enemy.hasInMonstersZone(_CardId.MaraudingCaptain, true) &&
      !defender.isCode(_CardId.MaraudingCaptain) &&
      defender.race === CardRace.Warrior
    ) {
      return false;
    }
    if (
      defender.isCode(_CardId.UltimayaTzolkin) &&
      !defender.isDisabled() &&
      this.enemy
        .getMonsters()
        .some(
          (monster) =>
            !(monster === defender) && monster.hasType(CardType.Synchro),
        )
    ) {
      return false;
    }
    if (
      defender.ownTargets.some(
        (card) =>
          card.isCode(_CardId.PhantomKnightsFogBlade) && !card.isDisabled(),
      )
    ) {
      return false;
    }
    return true;
  }

  onSelectPosition(cardId, positions) {
    const cardData = this.cardData(cardId);
    if (cardData != null) {
      if (
        positions.includes(CardPosition.FaceUpAttack) &&
        positions.includes(CardPosition.FaceUpDefence) &&
        this.attackTakesLessPiercingDamage(cardData.attack, cardData.defense)
      ) {
        return CardPosition.FaceUpAttack;
      }
      if (
        cardData.attack === 0 &&
        positions.includes(CardPosition.FaceUpDefence)
      ) {
        return CardPosition.FaceUpDefence;
      }
    }
    return 0;
  }

  onSelectBattleReplay() {
    if (this.bot.battlingMonster == null) {
      return false;
    }
    const defenders = [...this.botDuel.fields[1].getMonsters()];
    defenders.sort(compareDefensePower);
    defenders.reverse();
    const result = this.onSelectAttackTarget(
      this.bot.battlingMonster,
      defenders,
    );
    if (result != null) {
      return true;
    }
    return false;
  }

  onNewTurn() {
    this.honestEffectCount = 0;
    super.onNewTurn();
  }

  defaultMysticalSpaceTyphoon() {
    if (
      this.botDuel.currentChain.some((card) =>
        card.isCode(_CardId.MysticalSpaceTyphoon),
      )
    ) {
      return false;
    }
    const spells = this.enemy.getSpells();
    if (spells.length === 0) {
      return false;
    }
    let selected = getFloodgate(this.enemy.spellZone);
    if (selected == null) {
      if (this.botDuel.player === 0) {
        selected = spells.find((card) => card.isFacedown());
      }
      if (this.botDuel.player === 1) {
        selected = spells.find(
          (card) =>
            card.hasType(CardType.Continuous) ||
            card.hasType(CardType.Equip) ||
            card.hasType(CardType.Field),
        );
      }
    }
    if (selected == null) {
      return false;
    }
    this.ai.selectCard(selected);
    return true;
  }

  defaultCosmicCyclone() {
    for (const card of this.botDuel.currentChain) {
      if (card.isCode(_CardId.CosmicCyclone)) {
        return false;
      }
    }
    return this.bot.lifePoints > 1000 && this.defaultMysticalSpaceTyphoon();
  }

  defaultGalaxyCyclone() {
    const spells = this.enemy.getSpells();
    if (spells.length === 0) {
      return false;
    }
    let selected = null;
    if (this.dynamicCard.location === CardLocation.Grave) {
      selected = this.util.getBestEnemySpell(true);
    } else {
      selected = spells.find((card) => card.isFacedown());
    }
    if (selected == null) {
      return false;
    }
    this.ai.selectCard(selected);
    return true;
  }

  defaultBookOfMoon() {
    if (this.util.isAllEnemyBetter(true)) {
      const monster = getHighestAttackMonster(this.enemy.getMonsters(), true);
      if (
        monster != null &&
        monster.hasType(CardType.Effect) &&
        !monster.hasType(CardType.Link) &&
        (monster.hasType(CardType.Xyz) || monster.level > 4)
      ) {
        this.ai.selectCard(monster);
        return true;
      }
    }
    return false;
  }

  defaultCompulsoryEvacuationDevice() {
    const target = this.util.getProblematicEnemyMonster(0, true);
    if (target != null) {
      this.ai.selectCard(target);
      return true;
    }
    if (this.util.isChainTarget(this.dynamicCard)) {
      const monster = this.util.getBestEnemyMonster(false, true);
      if (monster != null) {
        this.ai.selectCard(monster);
        return true;
      }
    }
    return false;
  }

  defaultCallOfTheHaunted() {
    if (!this.util.isAllEnemyBetter(true)) {
      return false;
    }
    const selected = orderBy(
      getMatchingCards(this.bot.graveyard, (card) => card.isCanRevive()),
      down((card) => card.attack),
    )[0];
    this.ai.selectCard(selected);
    return true;
  }

  defaultScapegoat() {
    if (this.defaultSpellWillBeNegated()) {
      return false;
    }
    if (this.botDuel.player === 0) {
      return false;
    }
    if (this.botDuel.phase === DuelPhase.End) {
      return true;
    }
    if (this.defaultOnBecomeTarget()) {
      return true;
    }
    if (
      this.botDuel.phase > DuelPhase.Main1 &&
      this.botDuel.phase < DuelPhase.Main2
    ) {
      if (
        this.enemy.hasInMonstersZone(
          [
            _CardId.UltimateConductorTytanno,
            _CardId.InvokedPurgatrio,
            _CardId.ChaosAncientGearGiant,
            _CardId.UltimateAncientGearGolem,
            _CardId.RedDragonArchfiend,
          ],
          true,
        )
      ) {
        return false;
      }
      if (this.util.getTotalAttackingMonsterAttack(1) >= this.bot.lifePoints) {
        return true;
      }
    }
    return false;
  }

  defaultMaxxC() {
    return this.botDuel.player === 1;
  }

  defaultAshBlossomAndJoyousSpring() {
    const source = this.util.getLastChainCard();
    if (
      this.botDuel.lastChainPlayer !== 1 ||
      source == null ||
      source.isCode(_CardId.MacroCosmos) ||
      source.isCode(_CardId.UpstartGoblin)
    ) {
      return false;
    }
    // Ash negates the search effect, so Cyber Emergency cannot recover itself from this interaction.
    if (source.isCode(_CardId.CyberEmergency)) {
      return (
        this.enemy.hand.length === 0 && this.enemy.getMonsters().length === 0
      );
    }
    return true;
  }

  defaultGhostOgreAndSnowRabbit() {
    if (
      this.util.getLastChainCard() != null &&
      this.util.getLastChainCard().isDisabled()
    ) {
      return false;
    }
    return this.defaultTrap();
  }

  defaultGhostBelleAndHauntedMansion() {
    return this.defaultTrap();
  }

  defaultEffectVeiler() {
    if (
      this.util.getLastChainCard() != null &&
      this.util.getLastChainCard().isCode(_CardId.GalaxySoldier) &&
      this.enemy.hand.length >= 3
    ) {
      return false;
    }
    if (this.util.chainContainsCard(_CardId.EffectVeiler)) {
      return false;
    }
    return this.defaultBreakthroughSkill();
  }

  defaultCalledByTheGrave() {
    const targetList = [
      _CardId.MaxxC,
      _CardId.LockBird,
      _CardId.GhostOgreAndSnowRabbit,
      _CardId.AshBlossom,
      _CardId.GhostBelle,
      _CardId.EffectVeiler,
      _CardId.ArtifactLancea,
    ];
    if (this.botDuel.lastChainPlayer === 1) {
      for (const id of targetList) {
        if (this.util.getLastChainCard().isCode(id)) {
          this.ai.selectCard(id);
          return this.uniqueFaceupSpell();
        }
      }
    }
    return false;
  }

  defaultInfiniteImpermanence() {
    // TODO: disable s & t
    if (!this.defaultUniqueTrap()) {
      return false;
    }
    return this.defaultDisableMonster();
  }

  defaultBreakthroughSkill() {
    if (!this.defaultUniqueTrap()) {
      return false;
    }
    return this.defaultDisableMonster();
  }

  defaultDisableMonster() {
    const source = this.util.getLastChainCard();
    if (
      this.botDuel.lastChainPlayer === 1 &&
      this.canTargetForNegation(source)
    ) {
      this.ai.selectCard(source);
      return true;
    }
    if (this.botDuel.currentChain.length !== 0) {
      return false;
    }
    if (this.botDuel.player === 1) {
      const target = getShouldBeDisabledBeforeItUseEffectMonster(
        this.enemy.monsterZone.filter((a) => this.canTargetForNegation(a)),
      );
      if (target != null) {
        this.ai.selectCard(target);
        return true;
      }
    }
    if (
      this.bot.battlingMonster != null &&
      this.enemy.battlingMonster != null
    ) {
      if (
        this.canTargetForNegation(this.enemy.battlingMonster) &&
        this.enemy.battlingMonster.isCode(_CardId.EaterOfMillions)
      ) {
        this.ai.selectCard(this.enemy.battlingMonster);
        return true;
      }
    }
    if (
      this.botDuel.phase === DuelPhase.BattleStart &&
      this.botDuel.player === 1
    ) {
      const target = this.enemy.monsterZone.find(
        (card) =>
          this.canTargetForNegation(card) &&
          card.isCode(_CardId.NumberS39UtopiaTheLightning),
      );
      if (target != null) {
        this.ai.selectCard(target);
        return true;
      }
    }
    return false;
  }

  canTargetForNegation(target) {
    return (
      target != null &&
      target.controller === 1 &&
      target.location === CardLocation.MonsterZone &&
      target.isFaceup() &&
      !target.isDisabled() &&
      !target.isShouldNotBeTarget() &&
      (this.dynamicCard.hasType(CardType.Monster)
        ? !target.isShouldNotBeMonsterTarget()
        : !target.isShouldNotBeSpellTrapTarget())
    );
  }

  defaultSolemnJudgment() {
    return (
      !this.util.isChainTargetOnly(this.dynamicCard) &&
      !(this.botDuel.player === 0 && this.botDuel.lastChainPlayer === -1) &&
      this.defaultTrap()
    );
  }

  defaultSolemnWarning() {
    return (
      this.bot.lifePoints > 2000 &&
      !(this.botDuel.player === 0 && this.botDuel.lastChainPlayer === -1) &&
      this.defaultTrap()
    );
  }

  defaultSolemnStrike() {
    return (
      this.bot.lifePoints > 1500 &&
      !(this.botDuel.player === 0 && this.botDuel.lastChainPlayer === -1) &&
      this.defaultTrap()
    );
  }

  defaultTorrentialTribute() {
    return !this.util.hasChainedTrap(0) && this.util.isAllEnemyBetter(true);
  }

  defaultHeavyStorm() {
    return this.bot.getSpellCount() < this.enemy.getSpellCount();
  }

  defaultHarpiesFeatherDusterFirst() {
    return this.enemy.getSpellCount() >= 2;
  }

  defaultHammerShot() {
    return this.util.isOneEnemyBetter(true);
  }

  defaultDarkHole() {
    return this.util.isOneEnemyBetter();
  }

  defaultRaigeki() {
    return this.util.isOneEnemyBetter();
  }

  defaultSmashingGround() {
    return this.util.isOneEnemyBetter();
  }

  defaultPotOfDesires() {
    return this.bot.deck.length > 15;
  }

  defaultSpellSet() {
    return (
      (this.dynamicCard.isTrap() ||
        this.dynamicCard.hasType(CardType.QuickPlay)) &&
      this.bot.getSpellCountWithoutField() < 4
    );
  }

  defaultMonsterSummon() {
    if (this.dynamicCard.level <= 4) {
      return true;
    }
    if (!this.uniqueFaceupMonster()) {
      return false;
    }
    let tributecount = Math.trunc(
      Math.ceil((this.dynamicCard.level - 4.0) / 2.0),
    );
    for (let j = 0; j < 7; ++j) {
      const tributeCard = this.bot.monsterZone[j];
      if (tributeCard == null) {
        continue;
      }
      if (tributeCard.getDefensePower() < this.dynamicCard.attack) {
        tributecount--;
      }
    }
    return tributecount <= 0;
  }

  defaultTributeSummon() {
    if (!this.uniqueFaceupMonster()) {
      return false;
    }
    let tributecount = Math.trunc(
      Math.ceil((this.dynamicCard.level - 4.0) / 2.0),
    );
    for (let j = 0; j < 7; ++j) {
      const tributeCard = this.bot.monsterZone[j];
      if (tributeCard == null) {
        continue;
      }
      if (tributeCard.getDefensePower() < this.dynamicCard.attack) {
        tributecount--;
      }
    }
    return tributecount <= 0;
  }

  defaultField() {
    return this.bot.spellZone[5] == null;
  }

  defaultMonsterRepos() {
    if (
      this.dynamicCard.isFaceup() &&
      this.attackTakesLessPiercingDamage(
        this.dynamicCard.attack,
        this.dynamicCard.defense,
      )
    ) {
      return this.dynamicCard.isDefense();
    }
    if (
      this.dynamicCard.isFaceup() &&
      this.dynamicCard.isDefense() &&
      this.dynamicCard.attack === 0
    ) {
      return false;
    }
    const enemyBetter = this.util.isAllEnemyBetter(true);
    if (this.dynamicCard.isAttack() && enemyBetter) {
      return true;
    }
    if (
      this.dynamicCard.isDefense() &&
      !enemyBetter &&
      this.dynamicCard.attack >= this.dynamicCard.defense
    ) {
      return true;
    }
    return false;
  }

  attackTakesLessPiercingDamage(attack, defense) {
    let worstAttackDamage = 0;
    let worstDefenseDamage = 0;
    for (const monster of this.enemy.getMonsters()) {
      if (!monster.isFaceup() || !monster.isAttack()) {
        continue;
      }
      worstAttackDamage = Math.max(worstAttackDamage, monster.attack - attack);
      if (
        monster.isCode(_CardId.BlueEyesChaosMAXDragon) &&
        !monster.isDisabled()
      ) {
        worstDefenseDamage = Math.max(
          worstDefenseDamage,
          2 * (monster.attack - defense),
        );
      }
    }
    return worstDefenseDamage > worstAttackDamage;
  }

  defaultSpellWillBeNegated() {
    return (
      this.bot.hasInSpellZone(_CardId.ImperialOrder, true, true) ||
      this.enemy.hasInSpellZone(_CardId.ImperialOrder, true) ||
      this.enemy.hasInMonstersZone(_CardId.NaturiaBeast, true)
    );
  }

  defaultSpellMustSetFirst() {
    let card = null;
    for (const check of this.bot.getSpells()) {
      if (check.isCode(_CardId.AntiSpellFragrance) && !check.isDisabled()) {
        card = check;
      }
    }
    if (card != null && card.isFaceup()) {
      return true;
    }
    return (
      this.bot.hasInSpellZone(_CardId.AntiSpellFragrance, true, true) ||
      this.enemy.hasInSpellZone(_CardId.AntiSpellFragrance, true)
    );
  }

  defaultOnBecomeTarget() {
    if (this.util.isChainTarget(this.dynamicCard)) {
      return true;
    }
    const destroyAllList = [
      _CardId.EvilswarmExcitonKnight,
      _CardId.BlackRoseDragon,
      _CardId.JudgmentDragon,
      _CardId.TopologicTrisbaena,
    ];
    const destroyAllOpponentList = [
      _CardId.HarpiesFeatherDuster,
      _CardId.DarkMagicAttack,
    ];
    if (this.util.chainContainsCard(destroyAllList)) {
      return true;
    }
    if (this.enemy.hasInSpellZone(destroyAllOpponentList, true)) {
      return true;
    }
    // TODO: ChainContainsCard(id, player)
    return false;
  }

  defaultTrap() {
    return (
      (this.botDuel.lastChainPlayer === -1 &&
        this.botDuel.lastSummonPlayer !== 0) ||
      this.botDuel.lastChainPlayer === 1
    );
  }

  defaultUniqueTrap() {
    if (this.util.hasChainedTrap(0)) {
      return false;
    }
    return this.uniqueFaceupSpell();
  }

  uniqueFaceupSpell() {
    return !this.bot
      .getSpells()
      .some((card) => card.isCode(this.dynamicCard.id) && card.isFaceup());
  }

  uniqueFaceupMonster() {
    return !this.bot
      .getMonsters()
      .some((card) => card.isCode(this.dynamicCard.id) && card.isFaceup());
  }

  defaultDontChainMyself() {
    if (
      this.executors.some(
        (exec) =>
          exec.type === this.type && exec.cardId === this.dynamicCard.id,
      )
    ) {
      return false;
    }
    return this.botDuel.lastChainPlayer !== 0;
  }

  defaultChickenGame() {
    if (
      this.executors.filter(
        (exec) =>
          exec.type === this.type && exec.cardId === this.dynamicCard.id,
      ).length > 1
    ) {
      return false;
    }
    if (this.bot.lifePoints <= 1000) {
      return false;
    }
    if (
      this.bot.lifePoints <= this.enemy.lifePoints &&
      this.activateDescription === stringId(_CardId.ChickenGame, 0)
    ) {
      return true;
    }
    if (
      this.bot.lifePoints > this.enemy.lifePoints &&
      this.activateDescription === stringId(_CardId.ChickenGame, 1)
    ) {
      return true;
    }
    return false;
  }

  defaultAllureofDarkness() {
    const target = this.bot.hand.find((card) =>
      card.hasAttribute(CardAttribute.Dark),
    );
    return target != null;
  }

  defaultDimensionalBarrier() {
    const RITUAL = 0;
    const FUSION = 1;
    const SYNCHRO = 2;
    const XYZ = 3;
    const PENDULUM = 4;
    if (this.botDuel.player !== 0) {
      const monsters = this.enemy.getMonsters();
      const levels = Array(13).fill(0);
      let tuner = false;
      let nontuner = false;
      for (const monster of monsters) {
        if (monster.hasType(CardType.Tuner)) {
          tuner = true;
        } else if (
          !monster.hasType(CardType.Xyz) &&
          !monster.hasType(CardType.Link)
        ) {
          nontuner = true;
          levels[monster.level] = levels[monster.level] + 1;
        }
        if (monster.isOneForXyz()) {
          this.ai.selectOption(XYZ);
          return true;
        }
      }
      if (tuner && nontuner) {
        this.ai.selectOption(SYNCHRO);
        return true;
      }
      for (let i = 1; i <= 12; i++) {
        if (levels[i] > 1) {
          this.ai.selectOption(XYZ);
          return true;
        }
      }
      const l = this.enemy.spellZone[6];
      const r = this.enemy.spellZone[7];
      if (l != null && r != null && l.lScale !== r.rScale) {
        this.ai.selectOption(PENDULUM);
        return true;
      }
    }
    const lastchaincard = this.util.getLastChainCard();
    if (
      this.botDuel.lastChainPlayer === 1 &&
      lastchaincard != null &&
      !lastchaincard.isDisabled()
    ) {
      if (lastchaincard.hasType(CardType.Ritual)) {
        this.ai.selectOption(RITUAL);
        return true;
      }
      if (lastchaincard.hasType(CardType.Fusion)) {
        this.ai.selectOption(FUSION);
        return true;
      }
      if (lastchaincard.hasType(CardType.Synchro)) {
        this.ai.selectOption(SYNCHRO);
        return true;
      }
      if (lastchaincard.hasType(CardType.Xyz)) {
        this.ai.selectOption(XYZ);
        return true;
      }
      if (lastchaincard.isFusionSpell()) {
        this.ai.selectOption(FUSION);
        return true;
      }
    }
    if (this.util.isChainTarget(this.dynamicCard)) {
      this.ai.selectOption(XYZ);
      return true;
    }
    return false;
  }

  defaultInterruptedKaijuSlumber() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      this.ai.selectCard(
        _CardId.GamecieltheSeaTurtleKaiju,
        _CardId.KumongoustheStickyStringKaiju,
        _CardId.GadarlatheMysteryDustKaiju,
        _CardId.RadiantheMultidimensionalKaiju,
        _CardId.DogorantheMadFlameKaiju,
        _CardId.ThunderKingtheLightningstrikeKaiju,
        _CardId.JizukirutheStarDestroyingKaiju,
      );
      return true;
    }
    if (this.defaultDarkHole()) {
      this.ai.selectCard(
        _CardId.JizukirutheStarDestroyingKaiju,
        _CardId.ThunderKingtheLightningstrikeKaiju,
        _CardId.DogorantheMadFlameKaiju,
        _CardId.RadiantheMultidimensionalKaiju,
        _CardId.GadarlatheMysteryDustKaiju,
        _CardId.KumongoustheStickyStringKaiju,
        _CardId.GamecieltheSeaTurtleKaiju,
      );
      this.ai.selectNextCard(
        _CardId.SuperAntiKaijuWarMachineMechaDogoran,
        _CardId.GamecieltheSeaTurtleKaiju,
        _CardId.KumongoustheStickyStringKaiju,
        _CardId.GadarlatheMysteryDustKaiju,
        _CardId.RadiantheMultidimensionalKaiju,
        _CardId.DogorantheMadFlameKaiju,
        _CardId.ThunderKingtheLightningstrikeKaiju,
      );
      return true;
    }
    return false;
  }

  defaultKaijuSpsummon() {
    const kaijus = [
      _CardId.JizukirutheStarDestroyingKaiju,
      _CardId.GadarlatheMysteryDustKaiju,
      _CardId.GamecieltheSeaTurtleKaiju,
      _CardId.RadiantheMultidimensionalKaiju,
      _CardId.KumongoustheStickyStringKaiju,
      _CardId.ThunderKingtheLightningstrikeKaiju,
      _CardId.DogorantheMadFlameKaiju,
      _CardId.SuperAntiKaijuWarMachineMechaDogoran,
    ];
    for (const monster of this.enemy.getMonsters()) {
      if (monster.isCode(kaijus)) {
        return this.dynamicCard.getDefensePower() > monster.getDefensePower();
      }
    }
    let card = getFloodgate(this.enemy.monsterZone);
    if (card != null) {
      this.ai.selectCard(card);
      return true;
    }
    card = getDangerousMonster(this.enemy.monsterZone);
    if (card != null) {
      this.ai.selectCard(card);
      return true;
    }
    card = this.util.getOneEnemyBetterThanValue(
      this.dynamicCard.getDefensePower(),
    );
    if (card != null) {
      this.ai.selectCard(card);
      return true;
    }
    return false;
  }

  defaultNumberS39UtopiaTheLightningSummon() {
    const bestBotAttack = this.util.getBestAttack(this.bot);
    return this.util.isOneEnemyBetterThanValue(bestBotAttack, false);
  }

  defaultNumberS39UtopiaTheLightningEffect() {
    return (
      this.dynamicCard.isAttack() &&
      this.dynamicCard.attack < 5000 &&
      (this.enemy.battlingMonster.isAttack() ||
        this.enemy.battlingMonster.isFacedown() ||
        this.enemy.battlingMonster.getDefensePower() >= this.dynamicCard.attack)
    );
  }

  defaultEvilswarmExcitonKnightSummon() {
    const selfCount =
      this.bot.getMonsterCount() +
      this.bot.getSpellCount() +
      this.bot.getHandCount();
    const oppoCount =
      this.enemy.getMonsterCount() +
      this.enemy.getSpellCount() +
      this.enemy.getHandCount();
    return (
      selfCount - 1 < oppoCount && this.defaultEvilswarmExcitonKnightEffect()
    );
  }

  defaultEvilswarmExcitonKnightEffect() {
    const selfCount = this.bot.getMonsterCount() + this.bot.getSpellCount();
    const oppoCount = this.enemy.getMonsterCount() + this.enemy.getSpellCount();
    if (selfCount < oppoCount) {
      return true;
    }
    const selfAttack =
      sum(this.bot.getMonsters(), (monster) => monster.getDefensePower()) ?? 0;
    const oppoAttack =
      sum(this.enemy.getMonsters(), (monster) => monster.getDefensePower()) ??
      0;
    return selfAttack < oppoAttack;
  }

  defaultStardustDragonSummon() {
    const selfBestAttack = this.util.getBestAttack(this.bot);
    const oppoBestAttack = this.util.getBestPower(this.enemy);
    return (
      (selfBestAttack <= oppoBestAttack && oppoBestAttack <= 2500) ||
      this.util.isTurn1OrMain2()
    );
  }

  defaultStardustDragonEffect() {
    return (
      this.dynamicCard.location === CardLocation.Grave ||
      this.botDuel.lastChainPlayer === 1
    );
  }

  defaultCastelTheSkyblasterMusketeerSummon() {
    return this.util.getProblematicEnemyCard() != null;
  }

  defaultCastelTheSkyblasterMusketeerEffect() {
    if (
      this.activateDescription ===
      stringId(_CardId.CastelTheSkyblasterMusketeer, 0)
    ) {
      return false;
    }
    const target = this.util.getProblematicEnemyCard();
    if (target != null) {
      this.ai.selectCard(0);
      this.ai.selectNextCard(target);
      return true;
    }
    return false;
  }

  defaultScarlightRedDragonArchfiendSummon() {
    const selfBestAttack = this.util.getBestAttack(this.bot);
    const oppoBestAttack = this.util.getBestPower(this.enemy);
    return (
      (selfBestAttack <= oppoBestAttack && oppoBestAttack <= 3000) ||
      this.defaultScarlightRedDragonArchfiendEffect()
    );
  }

  defaultScarlightRedDragonArchfiendEffect() {
    const selfCount = this.bot
      .getMonsters()
      .filter(
        (monster) =>
          !(monster === this.dynamicCard) &&
          monster.isSpecialSummoned &&
          monster.hasType(CardType.Effect) &&
          monster.attack <= this.dynamicCard.attack,
      ).length;
    const oppoCount = this.enemy
      .getMonsters()
      .filter(
        (monster) =>
          monster.isSpecialSummoned &&
          monster.hasType(CardType.Effect) &&
          monster.attack <= this.dynamicCard.attack,
      ).length;
    return selfCount <= oppoCount || oppoCount >= 3;
  }

  defaultHonestEffect() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return (
        this.bot.battlingMonster.isAttack() &&
        (this.bot.battlingMonster.attack < this.enemy.battlingMonster.attack ||
          this.bot.battlingMonster.attack >= this.enemy.lifePoints ||
          (this.bot.battlingMonster.attack <
            this.enemy.battlingMonster.defense &&
            this.bot.battlingMonster.attack +
              this.enemy.battlingMonster.attack >
              this.enemy.battlingMonster.defense))
      );
    }
    if (this.util.isTurn1OrMain2() && this.honestEffectCount <= 5) {
      this.honestEffectCount++;
      return true;
    }
    return false;
  }
}
