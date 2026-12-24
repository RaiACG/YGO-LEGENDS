// What several deck plans share.
import {
  CardAttribute,
  CardLocation,
  CardPosition,
  CardType,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
const CardId = {
  JizukirutheStarDestroyingKaiju: 63941210,
  GadarlatheMysteryDustKaiju: 36956512,
  GamecieltheSeaTurtleKaiju: 55063751,
  RadiantheMultidimensionalKaiju: 28674152,
  KumongoustheStickyStringKaiju: 29726552,
  PhotonThrasher: 65367484,
  Thoroughblade: 77150143,
  Whiptail: 31755044,
  Ratpier: 78872731,
  AleisterTheInvoker: 86120751,
  HarpiesFeatherDuster: 18144506,
  DarkHole: 53129443,
  Terraforming: 73628505,
  Invocation: 74063034,
  MonsterReborn: 83764718,
  InterruptedKaijuSlumber: 99330325,
  ZoodiacBarrage: 46060017,
  FireFormationTenki: 57103969,
  MagicalMeltdown: 47679935,
  ZoodiacCombo: 73881652,
  InvokedMechaba: 75286621,
  InvokedMagellanica: 48791583,
  NumberS39UtopiatheLightning: 56832966,
  Number39Utopia: 84013237,
  DaigustoEmeral: 581014,
  Tigermortar: 11510448,
  Chakanine: 41375811,
  Drident: 48905153,
  Broadbull: 85115440,
};

export class ZoodiacExecutor extends DefaultExecutor {
  tigermortarSpsummoned = false;
  chakanineSpsummoned = false;
  broadbullSpsummoned = false;
  whiptailEffectCount = 0;
  constructor(ai, duel) {
    super(ai, duel);

    // Quick spells
    this.addExecutor(ExecutorType.Activate, CardId.HarpiesFeatherDuster);
    this.addExecutor(
      ExecutorType.Activate,
      CardId.InterruptedKaijuSlumber,
      () => this.defaultInterruptedKaijuSlumber(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.DarkHole, () =>
      this.defaultDarkHole(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      CardId.GamecieltheSeaTurtleKaiju,
      () => this.defaultKaijuSpsummon(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      CardId.KumongoustheStickyStringKaiju,
      () => this.defaultKaijuSpsummon(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      CardId.GadarlatheMysteryDustKaiju,
      () => this.defaultKaijuSpsummon(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      CardId.RadiantheMultidimensionalKaiju,
      () => this.defaultKaijuSpsummon(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      CardId.JizukirutheStarDestroyingKaiju,
      () => this.defaultKaijuSpsummon(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Terraforming);
    this.addExecutor(ExecutorType.Activate, CardId.MagicalMeltdown);
    this.addExecutor(ExecutorType.Activate, CardId.FireFormationTenki, () =>
      this.fireFormationTenkiEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.ZoodiacBarrage, () =>
      this.zoodiacBarrageEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.DaigustoEmeral, () =>
      this.daigustoEmeralEffect(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.PhotonThrasher, () =>
      this.photonThrasherSummon(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.Number39Utopia, () =>
      this.defaultNumberS39UtopiaTheLightningSummon(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.NumberS39UtopiatheLightning);
    this.addExecutor(
      ExecutorType.Activate,
      CardId.NumberS39UtopiatheLightning,
      () => this.defaultNumberS39UtopiaTheLightningEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.InvokedMechaba, () =>
      this.defaultTrap(),
    );
    this.addExecutor(ExecutorType.Activate, () => this.ratpierMaterialEffect());
    this.addExecutor(ExecutorType.Activate, CardId.Drident, () =>
      this.dridentEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Broadbull, () =>
      this.broadbullEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Tigermortar, () =>
      this.tigermortarEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Chakanine, () =>
      this.chakanineEffect(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.Chakanine, () =>
      this.chakanineSummon(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.Tigermortar, () =>
      this.tigermortarSummon(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.Broadbull, () =>
      this.broadbullSummon(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.Drident, () =>
      this.dridentSummon(),
    );
    this.addExecutor(ExecutorType.Summon, CardId.Ratpier);
    this.addExecutor(ExecutorType.Activate, CardId.Ratpier, () =>
      this.ratpierEffect(),
    );
    this.addExecutor(ExecutorType.Summon, CardId.Thoroughblade);
    this.addExecutor(ExecutorType.Activate, CardId.Thoroughblade, () =>
      this.ratpierEffect(),
    );
    this.addExecutor(ExecutorType.Summon, CardId.AleisterTheInvoker);
    this.addExecutor(ExecutorType.Activate, CardId.AleisterTheInvoker, () =>
      this.aleisterTheInvokerEffect(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.DaigustoEmeral, () =>
      this.daigustoEmeralSummon(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.Broadbull, () =>
      this.broadbullXYZSummon(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.MonsterReborn, () =>
      this.monsterRebornEffect(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.PhotonThrasher);
    this.addExecutor(ExecutorType.Summon, CardId.Whiptail);
    this.addExecutor(ExecutorType.Activate, CardId.Invocation, () =>
      this.invocationEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Whiptail, () =>
      this.whiptailEffect(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.ZoodiacCombo, () =>
      this.zoodiacComboEffect(),
    );
    this.addExecutor(ExecutorType.SpellSet, CardId.ZoodiacCombo);
    this.addExecutor(ExecutorType.Repos, () => this.monsterRepos());
  }

  onSelectHand() {
    // go first
    return true;
  }

  onNewTurn() {
    // reset
    this.tigermortarSpsummoned = false;
    this.chakanineSpsummoned = false;
    this.broadbullSpsummoned = false;
    this.whiptailEffectCount = 0;
  }

  onPreBattleBetween(attacker, defender) {
    if (!defender.isMonsterHasPreventActivationEffectInBattle()) {
      if (
        attacker.hasType(CardType.Fusion) &&
        this.bot.hasInHand(CardId.AleisterTheInvoker)
      ) {
        attacker.realPower = attacker.realPower + 1000;
      }
    }
    return super.onPreBattleBetween(attacker, defender);
  }

  photonThrasherSummon() {
    return (
      this.bot.hasInHand(CardId.AleisterTheInvoker) &&
      !this.bot.hasInHand(CardId.Ratpier) &&
      !this.bot.hasInHand(CardId.Thoroughblade)
    );
  }

  aleisterTheInvokerEffect() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      if (!(
        this.botDuel.phase === DuelPhase.BattleStep ||
        this.botDuel.phase === DuelPhase.BattleStart ||
        this.botDuel.phase === DuelPhase.Damage
      )) {
        return false;
      }
      return this.botDuel.player === 0 || this.util.isOneEnemyBetter();
    }
    return true;
  }

  invocationEffect() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return true;
    }
    const materials0 = this.bot.graveyard;
    const materials1 = this.enemy.graveyard;
    const mats = [];
    const aleister = this.getAleisterInGrave();
    if (aleister != null) {
      mats.push(aleister);
    }
    let mat = null;
    for (const card of materials0) {
      if (card.hasAttribute(CardAttribute.Light)) {
        mat = card;
        break;
      }
    }
    for (const card of materials1) {
      if (card.hasAttribute(CardAttribute.Light)) {
        mat = card;
        break;
      }
    }
    if (mat != null) {
      mats.push(mat);
      this.ai.selectCard(CardId.InvokedMechaba);
      this.ai.selectMaterials(mats);
      this.ai.selectPosition(CardPosition.FaceUpAttack);
      return true;
    }
    for (const card of materials0) {
      if (card.hasAttribute(CardAttribute.Earth)) {
        mat = card;
        break;
      }
    }
    for (const card of materials1) {
      if (card.hasAttribute(CardAttribute.Earth)) {
        mat = card;
        break;
      }
    }
    if (mat != null) {
      mats.push(mat);
      this.ai.selectCard(CardId.InvokedMagellanica);
      this.ai.selectMaterials(mats);
      this.ai.selectPosition(CardPosition.FaceUpAttack);
      return true;
    }
    return false;
  }

  getAleisterInGrave() {
    for (const card of this.enemy.graveyard) {
      if (card.isCode(CardId.AleisterTheInvoker)) {
        return card;
      }
    }
    for (const card of this.bot.graveyard) {
      if (card.isCode(CardId.AleisterTheInvoker)) {
        return card;
      }
    }
    return null;
  }

  chakanineSummon() {
    if (
      this.bot.hasInMonstersZone(CardId.Ratpier) &&
      !this.chakanineSpsummoned
    ) {
      this.ai.selectMaterials(CardId.Ratpier);
      this.ai.selectYesNo(true);
      this.ai.selectPosition(CardPosition.FaceUpDefence);
      this.chakanineSpsummoned = true;
      return true;
    }
    if (
      this.bot.hasInMonstersZone(CardId.Broadbull) &&
      !this.chakanineSpsummoned
    ) {
      this.ai.selectMaterials(CardId.Broadbull);
      this.ai.selectYesNo(true);
      this.ai.selectPosition(CardPosition.FaceUpDefence);
      this.chakanineSpsummoned = true;
      return true;
    }
    return false;
  }

  chakanineEffect() {
    if (
      this.bot.hasInGraveyard(CardId.Whiptail) ||
      this.bot.hasInGraveyard(CardId.Thoroughblade)
    ) {
      this.ai.selectCard(
        CardId.Broadbull,
        CardId.Tigermortar,
        CardId.Chakanine,
        CardId.Thoroughblade,
        CardId.Ratpier,
        CardId.Whiptail,
      );
      this.ai.selectNextCard(CardId.Whiptail, CardId.Thoroughblade);
      return true;
    }
    return false;
  }

  tigermortarSummon() {
    if (
      this.bot.hasInMonstersZone(CardId.Chakanine) &&
      !this.tigermortarSpsummoned
    ) {
      this.ai.selectMaterials(CardId.Chakanine);
      this.ai.selectYesNo(true);
      this.ai.selectPosition(CardPosition.FaceUpDefence);
      this.tigermortarSpsummoned = true;
      return true;
    }
    if (
      this.bot.hasInMonstersZone(CardId.Ratpier) &&
      !this.tigermortarSpsummoned
    ) {
      this.ai.selectMaterials(CardId.Ratpier);
      this.ai.selectYesNo(true);
      this.ai.selectPosition(CardPosition.FaceUpDefence);
      this.tigermortarSpsummoned = true;
      return true;
    }
    if (
      this.bot.hasInMonstersZone(CardId.Thoroughblade) &&
      !this.tigermortarSpsummoned &&
      this.bot.hasInGraveyard([CardId.Whiptail, CardId.Ratpier])
    ) {
      this.ai.selectMaterials(CardId.Thoroughblade);
      this.ai.selectYesNo(true);
      this.tigermortarSpsummoned = true;
      return true;
    }
    if (
      this.bot.hasInMonstersZone(CardId.Whiptail) &&
      !this.tigermortarSpsummoned &&
      this.bot.hasInGraveyard(CardId.Ratpier)
    ) {
      this.ai.selectMaterials(CardId.Whiptail);
      this.ai.selectYesNo(true);
      this.tigermortarSpsummoned = true;
      return true;
    }
    return false;
  }

  tigermortarEffect() {
    //if (this.dynamicCard.hasXyzMaterial(CardId.Ratpier) || !Bot.HasInGraveyard(CardId.Ratpier))
    this.ai.selectCard(CardId.Chakanine);
    this.ai.selectNextCard(CardId.Tigermortar);
    this.ai.selectThirdCard(
      CardId.Ratpier,
      CardId.Whiptail,
      CardId.Thoroughblade,
    );
    return true;
  }

  broadbullSummon() {
    if (
      this.bot.hasInMonstersZone(CardId.Tigermortar) &&
      !this.broadbullSpsummoned
    ) {
      this.ai.selectMaterials(CardId.Tigermortar);
      this.ai.selectYesNo(true);
      this.ai.selectPosition(CardPosition.FaceUpDefence);
      this.broadbullSpsummoned = true;
      return true;
    }
    if (
      this.bot.hasInMonstersZone(CardId.Chakanine) &&
      !this.broadbullSpsummoned
    ) {
      this.ai.selectMaterials(CardId.Chakanine);
      this.ai.selectYesNo(true);
      this.ai.selectPosition(CardPosition.FaceUpDefence);
      this.broadbullSpsummoned = true;
      return true;
    }
    if (
      this.bot.hasInMonstersZone(CardId.Ratpier) &&
      !this.broadbullSpsummoned
    ) {
      this.ai.selectMaterials(CardId.Ratpier);
      this.ai.selectYesNo(true);
      this.ai.selectPosition(CardPosition.FaceUpDefence);
      this.broadbullSpsummoned = true;
      return true;
    }
    if (
      this.bot.hasInMonstersZone(CardId.Thoroughblade) &&
      !this.broadbullSpsummoned
    ) {
      this.ai.selectMaterials(CardId.Thoroughblade);
      this.ai.selectYesNo(true);
      this.ai.selectPosition(CardPosition.FaceUpDefence);
      this.broadbullSpsummoned = true;
      return true;
    }
    return false;
  }

  broadbullEffect() {
    this.ai.selectCard(
      CardId.Tigermortar,
      CardId.Chakanine,
      CardId.Drident,
      CardId.AleisterTheInvoker,
      CardId.PhotonThrasher,
    );
    if (
      this.bot.hasInHand(CardId.Whiptail) &&
      !this.bot.hasInHand(CardId.Ratpier)
    ) {
      this.ai.selectNextCard(CardId.Ratpier);
    } else {
      this.ai.selectNextCard(CardId.Whiptail);
    }
    return true;
  }

  broadbullXYZSummon() {
    this.ai.selectYesNo(false);
    this.ai.selectPosition(CardPosition.FaceUpDefence);
    this.ai.selectMaterials([
      CardId.Ratpier,
      CardId.PhotonThrasher,
      CardId.Whiptail,
      CardId.AleisterTheInvoker,
    ]);
    return true;
  }

  dridentSummon() {
    this.ai.selectMaterials([
      CardId.Broadbull,
      CardId.Tigermortar,
      CardId.Chakanine,
      CardId.Thoroughblade,
    ]);
    return true;
  }

  ratpierMaterialEffect() {
    if (this.activateDescription === stringId(CardId.Ratpier, 1)) {
      this.ai.selectPosition(CardPosition.FaceUpDefence);
      return true;
    }
    return false;
  }

  whiptailEffect() {
    if (
      this.botDuel.phase === DuelPhase.Main1 ||
      this.botDuel.phase === DuelPhase.Main2
    ) {
      return false;
    }
    if (this.dynamicCard.isDisabled() || this.whiptailEffectCount >= 3) {
      return false;
    }
    let target = null;
    const monsters = this.bot.getMonsters();
    for (const monster of monsters) {
      if (
        monster.isFaceup() &&
        monster.isCode(CardId.Drident) &&
        !monster.hasXyzMaterial()
      ) {
        target = monster;
        break;
      }
    }
    /*if (target == null)
            {
                foreach (BotClientCard monster in monsters)
                {
                    if (monster.isFaceup() && monster.type == (int)CardType.Xyz && !monster.isCode(CardId.DaigustoEmeral) && !monster.hasXyzMaterial())
                    {
                        target = monster;
                        break;
                    }
                }
            }*/
    if (target == null) {
      this.ai.selectCard([CardId.Drident]);
    }
    this.whiptailEffectCount++;
    return true;
  }

  ratpierEffect() {
    this.ai.selectCard(
      CardId.ZoodiacCombo,
      CardId.Thoroughblade,
      CardId.ZoodiacBarrage,
    );
    return true;
  }

  dridentEffect() {
    if (this.botDuel.lastChainPlayer === 0) {
      return false;
    }
    const target = this.util.getBestEnemyCard(true);
    if (target == null) {
      return false;
    }
    this.ai.selectCard(
      CardId.Broadbull,
      CardId.Tigermortar,
      CardId.Chakanine,
      CardId.Thoroughblade,
      CardId.Ratpier,
      CardId.Whiptail,
    );
    this.ai.selectNextCard(target);
    return true;
  }

  daigustoEmeralSummon() {
    this.ai.selectMaterials([CardId.PhotonThrasher, CardId.AleisterTheInvoker]);
    return this.bot.getGraveyardMonsters().length >= 3;
  }

  daigustoEmeralEffect() {
    this.ai.selectCard(
      CardId.Ratpier,
      CardId.AleisterTheInvoker,
      CardId.Whiptail,
    );
    this.ai.selectNextCard(CardId.Ratpier, CardId.DaigustoEmeral);
    return true;
  }

  fireFormationTenkiEffect() {
    if (
      this.bot.hasInHand(CardId.ZoodiacBarrage) ||
      this.bot.hasInSpellZone(CardId.ZoodiacBarrage) ||
      this.bot.hasInHand(CardId.Ratpier)
    ) {
      this.ai.selectCard(CardId.Whiptail);
    } else {
      this.ai.selectCard(CardId.Ratpier);
    }
    this.ai.selectYesNo(true);
    return true;
  }

  zoodiacBarrageEffect() {
    for (const spell of this.bot.getSpells()) {
      if (
        spell.isCode(CardId.ZoodiacBarrage) &&
        !(this.dynamicCard === spell)
      ) {
        return false;
      }
    }
    this.ai.selectCard(
      CardId.FireFormationTenki,
      CardId.MagicalMeltdown,
      CardId.ZoodiacBarrage,
    );
    this.ai.selectNextCard(
      CardId.Ratpier,
      CardId.Whiptail,
      CardId.Thoroughblade,
    );
    this.ai.selectPosition(CardPosition.FaceUpDefence);
    return true;
  }

  zoodiacComboEffect() {
    if (this.botDuel.currentChain.length > 0) {
      return false;
    }
    if (this.dynamicCard.location !== CardLocation.Grave) {
      this.ai.selectCard(CardId.Drident);
      this.ai.selectNextCard(
        CardId.Whiptail,
        CardId.Ratpier,
        CardId.Thoroughblade,
      );
    }
    return true;
  }

  monsterRebornEffect() {
    this.ai.selectCard(
      CardId.Ratpier,
      CardId.Whiptail,
      CardId.InvokedMechaba,
      CardId.JizukirutheStarDestroyingKaiju,
      CardId.InvokedMagellanica,
      CardId.Tigermortar,
      CardId.Chakanine,
      CardId.Broadbull,
    );
    return true;
  }

  monsterRepos() {
    if (
      this.dynamicCard.isCode(CardId.NumberS39UtopiatheLightning) &&
      this.dynamicCard.isAttack()
    ) {
      return false;
    }
    return super.defaultMonsterRepos();
  }
}
