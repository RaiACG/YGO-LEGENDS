// What several deck plans share.
import { ExecutorType } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
export const CardId = {
  ParallelExceed: 71278040,
  LadyDebug: 16188701,
  BalancerLord: 8567955,
  Pikari: 16020923,
  Doyon: 88413677,
  Bururu: 42429678,
  Achichi: 15808381,
  LightningStorm: 14532163,
  PotOfDesires: 35261759,
  FoolishBurialGoods: 35726888,
  CynetMining: 57160136,
  PotOfAvarice: 67169062,
  Terraforming: 73628505,
  AIdlereborn: 22933016,
  CalledByTheGrave: 24224830,
  IgnisterAIland: 59054773,
  WindPegasus: 98506199,
  LightDragon: 61399402,
  Arrival: 11738489,
  Darkfluid: 68934651,
  Avramax: 21887175,
  Zeroboros: 66403530,
  AccessCode: 86066372,
  TransCode: 46947713,
  DarkTemplar: 97383507,
  UpdateJammer: 88093706,
  Splashmage: 59859086,
  Cybersewicckid: 52698008,
  LinkDisciple: 32995276,
  Linguriboh: 24842059,
};

export class IgnisterExecutor extends DefaultExecutor {
  wasPikariSummoned = false;
  wasDoyonSummoned = false;
  wasBururuSummoned = false;
  wasAchichiSummoned = false;
  avariceList = [
    CardId.Linguriboh,
    CardId.Splashmage,
    CardId.LinkDisciple,
    CardId.Cybersewicckid,
    CardId.UpdateJammer,
    CardId.LadyDebug,
    CardId.BalancerLord,
  ];
  junk = [
    CardId.FoolishBurialGoods,
    CardId.PotOfAvarice,
    CardId.Terraforming,
    CardId.CalledByTheGrave,
  ];
  cyberse = [
    CardId.Pikari,
    CardId.Doyon,
    CardId.Bururu,
    CardId.Achichi,
    CardId.BalancerLord,
    CardId.LadyDebug,
    CardId.ParallelExceed,
  ];
  transCodeList = [
    CardId.DarkTemplar,
    CardId.UpdateJammer,
    CardId.Splashmage,
    CardId.Cybersewicckid,
    CardId.Linguriboh,
    CardId.LinkDisciple,
  ];
  linkClimbing = [
    CardId.Linguriboh,
    CardId.LinkDisciple,
    CardId.Cybersewicckid,
    CardId.Splashmage,
    CardId.UpdateJammer,
    CardId.DarkTemplar,
    CardId.TransCode,
  ];
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, CardId.CalledByTheGrave, () =>
      this.defaultCalledByTheGrave(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.LightningStorm, () =>
      this.stormEff(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Terraforming, () =>
      this.terraformingEff(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.CynetMining, () =>
      this.cynetEff(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.PotOfDesires, () =>
      this.defaultPotOfDesires(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.PotOfAvarice, () =>
      this.when_avarice(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.FoolishBurialGoods, () =>
      this.when_foolish(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.IgnisterAIland, () =>
      this.whenFieldSpell(),
    );
    this.addExecutor(ExecutorType.Summon, CardId.BalancerLord);
    this.addExecutor(ExecutorType.Activate, CardId.BalancerLord, () =>
      this.balancerEff(),
    );
    this.addExecutor(ExecutorType.Summon, CardId.Pikari, () =>
      this.pikariSummon(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Pikari, () =>
      this.pikariEff(),
    );
    this.addExecutor(ExecutorType.Summon, CardId.Doyon, () =>
      this.doyonSummon(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Doyon, () =>
      this.doyonEff(),
    );
    this.addExecutor(ExecutorType.Summon, CardId.Bururu, () =>
      this.bururuSummon(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Bururu, () =>
      this.bururuEff(),
    );
    this.addExecutor(ExecutorType.Summon, CardId.Achichi, () =>
      this.achichiSummon(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Achichi, () =>
      this.achichiEff(),
    );
    this.addExecutor(ExecutorType.Summon, CardId.LadyDebug);
    this.addExecutor(ExecutorType.Activate, CardId.LadyDebug, () =>
      this.debugEff(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.Linguriboh, () =>
      this.kuribohSp(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.LinkDisciple, () =>
      this.discipleSp(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.Splashmage, () =>
      this.mageSp(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.IgnisterAIland, () =>
      this.fieldSpellEff(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Splashmage, () =>
      this.mageEff(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.DarkTemplar, () =>
      this.templarSp(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.ParallelExceed, () =>
      this.parallelEff(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.DarkTemplar, () =>
      this.templarEff(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.LightDragon, () =>
      this.lightDragonSp(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.LightDragon, () =>
      this.lightDragonEff(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.WindPegasus, () =>
      this.pegasusSp(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.WindPegasus, () =>
      this.pegasusEff(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Linguriboh, () =>
      this.kuribohEff(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.TransCode, () =>
      this.transCodeSp(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.TransCode, () =>
      this.transCodeEff(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.Darkfluid, () =>
      this.darkfluidSp(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Darkfluid);
    this.addExecutor(ExecutorType.Activate, CardId.AIdlereborn);
  }

  onSelectHand() {
    return false;
  }

  onNewTurn() {
    this.wasAchichiSummoned = false;
    this.wasBururuSummoned = false;
    this.wasDoyonSummoned = false;
    this.wasPikariSummoned = false;
  }

  whenFieldSpell() {
    if (
      this.bot.hasInSpellZone(CardId.IgnisterAIland) &&
      this.bot.hasInGraveyard(CardId.IgnisterAIland)
    ) {
      return false;
    }
    if (this.bot.hasInHand(CardId.IgnisterAIland)) {
      return true;
    }
    if (this.bot.hasInSpellZone(CardId.IgnisterAIland)) {
      return false;
    }
    return false;
  }

  fieldSpellEff() {
    if (
      this.bot.hasInSpellZone(CardId.IgnisterAIland) &&
      this.bot.hasInGraveyard(CardId.IgnisterAIland)
    ) {
      return false;
    }
    if (!this.wasPikariSummoned) {
      this.ai.selectCard(CardId.Pikari);
      this.wasPikariSummoned = true;
      return true;
    }
    if (!this.wasDoyonSummoned) {
      this.ai.selectCard(CardId.Doyon);
      this.wasDoyonSummoned = true;
      return true;
    }
    if (!this.wasBururuSummoned) {
      this.ai.selectCard(CardId.Bururu);
      this.wasBururuSummoned = true;
      return true;
    }
    if (!this.wasAchichiSummoned) {
      this.ai.selectCard(CardId.Achichi);
      this.wasAchichiSummoned = true;
      return true;
    } else {
      return false;
    }
  }

  cynetEff() {
    if (!this.bot.hasInHand(this.junk)) {
      return false;
    }
    this.ai.selectCard(this.junk);
    if (
      !this.bot.hasInHand(CardId.BalancerLord) &&
      !this.bot.hasInMonstersZone(CardId.BalancerLord)
    ) {
      this.ai.selectNextCard(CardId.BalancerLord);
      return true;
    }
    if (!this.wasPikariSummoned) {
      this.ai.selectCard(CardId.Pikari);
      return true;
    }
    if (!this.wasDoyonSummoned) {
      this.ai.selectCard(CardId.Doyon);
      return true;
    }
    if (!this.wasBururuSummoned) {
      this.ai.selectCard(CardId.Bururu);
      return true;
    }
    if (!this.wasAchichiSummoned) {
      this.ai.selectCard(CardId.Achichi);
      return true;
    }
    return false;
  }

  when_avarice() {
    if (this.bot.graveyard.length > 9) {
      this.ai.selectCard(this.avariceList);
      return true;
    }
    return false;
  }

  when_foolish() {
    if (!this.bot.hasInHandOrInSpellZone(CardId.IgnisterAIland)) {
      this.ai.selectCard(CardId.IgnisterAIland);
      return true;
    }
    return false;
  }

  terraformingEff() {
    if (!this.bot.hasInHandOrInSpellZone(CardId.IgnisterAIland)) {
      return true;
    }
    return false;
  }

  stormEff() {
    return true;
  }

  debugEff() {
    if (this.bot.hasInHand(CardId.Bururu)) {
      this.ai.selectCard(CardId.Achichi);
      return true;
    }
    if (this.bot.hasInHand(CardId.Achichi)) {
      this.ai.selectCard(CardId.Bururu);
      return true;
    } else {
      return true;
    }
  }

  pikariSummon() {
    this.wasPikariSummoned = true;
    return true;
  }

  doyonSummon() {
    this.wasDoyonSummoned = true;
    return true;
  }

  bururuSummon() {
    this.wasBururuSummoned = true;
    return true;
  }

  achichiSummon() {
    this.wasAchichiSummoned = true;
    return true;
  }

  pikariEff() {
    if (!this.bot.hasInHandOrInSpellZone(CardId.IgnisterAIland)) {
      this.ai.selectCard(CardId.IgnisterAIland);
      return true;
    } else {
      this.ai.selectCard(CardId.AIdlereborn);
      return true;
    }
  }

  doyonEff() {
    if (
      this.bot.hasInGraveyard(CardId.Achichi) &&
      !this.bot.hasInHand(CardId.Achichi)
    ) {
      this.ai.selectCard(CardId.Achichi);
      return true;
    }
    if (
      this.bot.hasInGraveyard(CardId.Pikari) &&
      !this.bot.hasInHand(CardId.Pikari)
    ) {
      this.ai.selectCard(CardId.Pikari);
      return true;
    } else {
      return true;
    }
  }

  bururuEff() {
    if (!this.bot.hasInGraveyard(CardId.Pikari)) {
      this.ai.selectCard(CardId.Pikari);
      return true;
    }
    if (!this.bot.hasInGraveyard(CardId.Doyon)) {
      this.ai.selectCard(CardId.Doyon);
      return true;
    }
    if (!this.bot.hasInGraveyard(CardId.Achichi)) {
      this.ai.selectCard(CardId.Achichi);
      return true;
    }
    return false;
  }

  achichiEff() {
    if (this.bot.hasInGraveyard(CardId.Achichi)) {
      return false;
    }
    if (!this.bot.hasInHandOrInMonstersZoneOrInGraveyard(CardId.Doyon)) {
      this.ai.selectCard(CardId.Doyon);
      return true;
    } else if (
      !this.bot.hasInHandOrInMonstersZoneOrInGraveyard(CardId.Bururu)
    ) {
      this.ai.selectCard(CardId.Bururu);
      return true;
    } else {
      this.ai.selectCard(CardId.Pikari);
      return true;
    }
  }

  balancerEff() {
    if (this.bot.hasInHand(this.cyberse)) {
      return true;
    }
    return false;
  }

  parallelEff() {
    if (this.bot.hasInMonstersZone(CardId.DarkTemplar)) {
      return true;
    }
    return false;
  }

  kuribohSp() {
    if (
      this.bot.hasInMonstersZone(this.cyberse) &&
      !this.bot.hasInMonstersZone(this.linkClimbing)
    ) {
      return true;
    }
    return false;
  }

  kuribohEff() {
    return false;
  }

  discipleSp() {
    if (
      this.bot.hasInMonstersZone(CardId.DarkTemplar) ||
      this.bot.hasInMonstersZone(CardId.Darkfluid)
    ) {
      return false;
    }
    if (
      this.bot.hasInMonstersZone(this.cyberse) &&
      !this.bot.hasInMonstersZone(this.linkClimbing)
    ) {
      return true;
    }
    return false;
  }

  mageSp() {
    if (
      this.bot.hasInMonstersZone(CardId.Linguriboh) ||
      this.bot.hasInMonstersZone(CardId.LinkDisciple)
    ) {
      return true;
    }
    return false;
  }

  mageEff() {
    this.ai.selectCard(CardId.Bururu);
    return true;
  }

  templarSp() {
    if (
      this.bot.hasInMonstersZone(CardId.Splashmage) &&
      !this.bot.hasInMonstersZone(CardId.DarkTemplar)
    ) {
      this.ai.selectCard(this.linkClimbing);
      return true;
    }
    return false;
  }

  templarEff() {
    this.ai.selectCard(this.cyberse);
    return true;
  }

  lightDragonSp() {
    if (this.bot.hasInMonstersZone(CardId.DarkTemplar)) {
      return true;
    }
    return false;
  }

  lightDragonEff() {
    this.ai.selectCard(CardId.Splashmage);
    return true;
  }

  pegasusSp() {
    if (this.bot.hasInMonstersZone(CardId.DarkTemplar)) {
      return true;
    }
    return false;
  }

  pegasusEff() {
    return true;
  }

  transCodeSp() {
    if (
      this.bot.hasInMonstersZone(CardId.Splashmage) &&
      this.bot.hasInMonstersZone(this.cyberse)
    ) {
      this.ai.selectCard(CardId.Splashmage);
      this.ai.selectNextCard(this.cyberse);
      return true;
    }
    return false;
  }

  transCodeEff() {
    this.ai.selectCard(this.transCodeList);
    return true;
  }

  darkfluidSp() {
    if (
      this.bot.hasInMonstersZone(CardId.LightDragon) &&
      this.bot.hasInMonstersZone(CardId.WindPegasus) &&
      this.bot.hasInMonstersZone(CardId.DarkTemplar)
    ) {
      this.ai.selectCard(CardId.LightDragon);
      this.ai.selectNextCard(CardId.WindPegasus);
      this.ai.selectThirdCard(CardId.DarkTemplar);
      return true;
    }
    return false;
  }
}
