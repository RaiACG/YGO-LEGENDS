// What several deck plans share.
import {
  compareCardAttack,
  compareCardLevel,
  containsCardWithId,
  getShouldBeDisabledBeforeItUseEffectMonster,
} from "../card-search.js";
import {
  CardAttribute,
  CardLocation,
  CardPosition,
  CardType,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor, _CardId } from "../default-executor.js";
import { common, removeFrom } from "../lists.js";
const CardId = {
  JackJaguar: 56003780,
  EffectVeiler: 97268402,
  DarkAngel: 26964762,
  LadyDebug: 16188701,
  Foxy: 94620082,
  Gazelle: 26889158,
  Fowl: 89662401,
  Falco: 20618081,
  Spinny: 52277807,
  MaxxC: 23434538,
  AshBlossom: 14558127,
  FusionOfFire: 25800447,
  Circle: 52155219,
  HarpieFeatherDuster: 18144506,
  FoolishBurial: 81439173,
  Sanctuary: 1295111,
  CalledByTheGrave: 24224830,
  SalamangreatRage: 14934922,
  SalamangreatRoar: 51339637,
  Impermanence: 10045474,
  SolemnJudgment: 41420027,
  SolemnStrike: 40605147,
  SalamangreatVioletChimera: 37261776,
  ExcitionKnight: 46772449,
  MirageStallio: 87327776,
  SunlightWolf: 87871125,
  Borrelload: 31833038,
  HeatLeo: 41463181,
  Veilynx: 14812471,
  Charmer: 48815792,
  KnightmarePheonix: 2857636,
  Borrelsword: 85289965,
  GO_SR: 59438930,
  DarkHole: 53129443,
  NaturalBeast: 33198837,
  SwordsmanLV7: 37267041,
  RoyalDecreel: 51452091,
  Anti_Spell: 58921041,
  Hayate: 8491308,
  Raye: 26077387,
  Drones_Token: 52340444,
  Iblee: 10158145,
  ImperialOrder: 61740673,
  TornadoDragon: 6983839,
};

export class SalamangreatExecutor extends DefaultExecutor {
  foxyPopEnemySpell = false;
  wasGazelleSummonedThisTurn = false;
  wasFieldspellUsedThisTurn = false;
  wasWolfSummonedUsingItself = false;
  sunlightPosition = 0;
  wasVeilynxSummonedThisTurn = false;
  falcoHitGY = false;
  combosInHand = null;
  impermanence_list = [];
  combo_cards = [
    CardId.Spinny,
    CardId.JackJaguar,
    CardId.Fowl,
    CardId.Foxy,
    CardId.Falco,
    CardId.Circle,
    CardId.Gazelle,
    CardId.FoolishBurial,
  ];
  normal_counter = [
    53262004,
    98338152,
    32617464,
    45041488,
    CardId.SolemnStrike,
    61257789,
    23440231,
    27354732,
    12408276,
    82419869,
    CardId.Impermanence,
    49680980,
    18621798,
    38814750,
    17266660,
    94689635,
    CardId.AshBlossom,
    74762582,
    75286621,
    4810828,
    44665365,
    21123811,
    _CardId.CrystalWingSynchroDragon,
    82044279,
    82044279,
    79606837,
    10443957,
    1621413,
    90809975,
    8165596,
    9753964,
    53347303,
    88307361,
    _CardId.GamecieltheSeaTurtleKaiju,
    5818294,
    2948263,
    6150044,
    26268488,
    51447164,
    _CardId.JizukirutheStarDestroyingKaiju,
    97268402,
  ];
  should_not_negate = [81275020, 28985331];
  salamangreat_links = [CardId.HeatLeo, CardId.SunlightWolf, CardId.Veilynx];
  jackJaguarTargets = [
    CardId.SunlightWolf,
    CardId.MirageStallio,
    CardId.HeatLeo,
  ];
  salamangreat_combopieces = [
    CardId.Gazelle,
    CardId.Spinny,
    CardId.JackJaguar,
    CardId.Foxy,
    CardId.Circle,
    CardId.Falco,
  ];
  wolfMaterials = [
    CardId.Veilynx,
    CardId.Fowl,
    CardId.JackJaguar,
    CardId.Falco,
    CardId.Foxy,
    CardId.MirageStallio,
    CardId.Gazelle,
  ];
  salamangreat_spellTrap = [
    CardId.SalamangreatRoar,
    CardId.SalamangreatRage,
    CardId.Circle,
    CardId.Sanctuary,
  ];
  falcoUsedReturnST = false;
  wasStallioActivated = false;
  wasWolfActivatedThisTurn = false;
  jackJaguarActivatedThisTurn = false;
  foxyActivatedThisTurn = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, CardId.HarpieFeatherDuster);
    this.addExecutor(ExecutorType.Activate, CardId.MaxxC, () =>
      this.g_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.CalledByTheGrave, () =>
      this.called_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.AshBlossom, () =>
      this.hand_act_eff(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.EffectVeiler, () =>
      this.defaultBreakthroughSkill(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Impermanence, () =>
      this.impermanence_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.SalamangreatRoar, () =>
      this.solemnJudgment_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.SolemnStrike, () =>
      this.solemnStrike_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.SolemnJudgment, () =>
      this.solemnJudgment_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Sanctuary, () =>
      this.sanctuary_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Charmer);
    this.addExecutor(ExecutorType.Activate, CardId.SunlightWolf, () =>
      this.wolf_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.LadyDebug, () =>
      this.fadydebug_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Foxy, () =>
      this.foxy_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Falco, () =>
      this.falco_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Circle, () =>
      this.circle_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Borrelsword, () =>
      this.borrelsword_eff(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Gazelle, () =>
      this.gazelle_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Spinny, () =>
      this.spinny_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.MirageStallio, () =>
      this.stallio_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Veilynx);
    this.addExecutor(ExecutorType.Activate, CardId.JackJaguar, () =>
      this.jackJaguar_activate(),
    );
    this.addExecutor(ExecutorType.Summon, CardId.LadyDebug);
    this.addExecutor(ExecutorType.Summon, CardId.Foxy);
    this.addExecutor(ExecutorType.Summon, CardId.Spinny);
    this.addExecutor(ExecutorType.Summon, CardId.JackJaguar);
    this.addExecutor(ExecutorType.Summon, CardId.Gazelle);
    this.addExecutor(ExecutorType.Summon, CardId.Fowl);
    this.addExecutor(ExecutorType.Activate, CardId.Spinny, () =>
      this.spinny_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.HeatLeo, () =>
      this.defaultMysticalSpaceTyphoon(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.Borrelsword, () =>
      this.borrelsword_ss(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.Veilynx, () =>
      this.veilynx_summon(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.MirageStallio, () =>
      this.stallio_summon(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.MirageStallio, () =>
      this.stallio_activate(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.Charmer, () =>
      this.charmer_summon(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.SunlightWolf, () =>
      this.sunlightWolf_summon(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.HeatLeo, () =>
      this.heatLeo_summon(),
    );
    this.addExecutor(ExecutorType.SpSummon, CardId.TornadoDragon);
    this.addExecutor(ExecutorType.Activate, CardId.TornadoDragon, () =>
      this.defaultMysticalSpaceTyphoon(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.SalamangreatRage, () =>
      this.rage_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Fowl, () =>
      this.fowl_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.SunlightWolf, () =>
      this.wolf_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.Gazelle, () =>
      this.gazelle_activate(),
    );
    this.addExecutor(ExecutorType.Activate, CardId.FoolishBurial, () =>
      this.foolishBurial_activate(),
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
    this.addExecutor(ExecutorType.SpellSet, () => this.spellSet());
  }

  get_Wolf_linkzone() {
    const WolfInExtra = this.bot
      .getMonstersInExtraZone()
      .filter((x) => x.id === CardId.SunlightWolf)
      .find((x) => x.id === CardId.SunlightWolf);
    if (WolfInExtra != null) {
      const zone = WolfInExtra.Position;
      if (zone === 5) {
        return 1;
      }
      if (zone === 6) {
        return 3;
      }
    }
    return -1;
  }

  charmer_summon() {
    if (this.botDuel.phase !== DuelPhase.Main1) {
      return false;
    }
    if (this.botDuel.turn === 1) {
      return false;
    }
    if (
      this.enemy.graveyard.filter((x) => x.attribute === CardAttribute.Fire)
        .length > 0 &&
      (this.bot.getMonstersInExtraZone().length === 0 ||
        this.bot
          .getMonstersInExtraZone()
          .filter(
            (x) =>
              (x.id === CardId.Veilynx || x.id === CardId.MirageStallio) &&
              x.owner === 0,
          ).length === 1)
    ) {
      const material_list = [];
      const bot_monster = this.bot.getMonsters();
      bot_monster.sort(compareCardAttack);
      let link_count = 0;
      for (const card of bot_monster) {
        if (card.isFacedown()) {
          continue;
        }
        if (!material_list.includes(card) && card.linkCount < 2) {
          material_list.push(card);
          link_count += card.hasType(CardType.Link) ? card.linkCount : 1;
          if (link_count >= 4) {
            break;
          }
        }
      }
      if (link_count >= 3) {
        this.ai.selectCard(CardId.Veilynx);
        return true;
      }
    }
    return false;
  }

  heatLeo_summon() {
    if (this.botDuel.turn === 1) {
      return false;
    }
    if (this.botDuel.phase !== DuelPhase.Main1) {
      return false;
    }
    if (this.wasWolfSummonedUsingItself && this.bot.getMonsters().length <= 3) {
      return false;
    }
    const self_best = this.util.getBestBotMonster(true);
    const self_power = self_best != null ? self_best.attack : 0;
    const enemy_best = this.util.getBestEnemyMonster(true);
    const enemy_power = enemy_best != null ? enemy_best.getDefensePower() : 0;
    if (enemy_power < self_power) {
      return false;
    }
    if (this.enemy.getSpells().filter((x) => x.isFloodgate()).length > 0) {
      const material_list = [];
      const bot_monster = this.bot.getMonsters();
      bot_monster.sort(compareCardAttack);
      let link_count = 0;
      for (const card of bot_monster) {
        if (card.isFacedown()) {
          continue;
        }
        if (!material_list.includes(card) && card.linkCount < 2) {
          material_list.push(card);
          link_count += card.hasType(CardType.Link) ? card.linkCount : 1;
          if (link_count >= 3) {
            break;
          }
        }
      }
      if (link_count >= 3) {
        this.ai.selectMaterials(material_list);
        return true;
      }
    }
    return false;
  }

  stallio_summon() {
    if (!this.wasStallioActivated) {
      this.ai.selectMaterials(CardId.Spinny);
      return true;
    }
    return false;
  }

  sunlightWolf_summon() {
    if (this.bot.hasInMonstersZone(CardId.SunlightWolf)) {
      if (this.wasWolfSummonedUsingItself) {
        return false;
      }
      if (
        (!this.wasFieldspellUsedThisTurn &&
          this.bot.hasInGraveyard(this.salamangreat_spellTrap)) ||
        this.bot.hasInHandOrInSpellZone(CardId.SalamangreatRage)
      ) {
        this.ai.selectOption(1);
        this.ai.selectMaterials([
          CardId.SunlightWolf,
          CardId.Veilynx,
          CardId.JackJaguar,
          CardId.Gazelle,
        ]);
        this.wasWolfSummonedUsingItself = true;
        this.ai.selectPlace(this.sunlightPosition);
        return true;
      } else {
        return false;
      }
    }
    this.wasWolfSummonedUsingItself = false;
    if (this.bot.hasInMonstersZone(CardId.Veilynx)) {
      if (
        this.bot.hasInMonstersZone(CardId.MirageStallio) &&
        this.bot.hasInMonstersZone(CardId.Veilynx) &&
        this.bot.hasInMonstersZone(CardId.Gazelle)
      ) {
        this.ai.selectCard(CardId.Veilynx);
        this.ai.selectNextCard(CardId.MirageStallio);
      } else {
        this.ai.selectCard(this.wolfMaterials);
        this.ai.selectNextCard(this.wolfMaterials);
      }
      this.sunlightPosition = this.selectSetPlace([CardId.Veilynx], true);
      this.ai.selectPlace(this.sunlightPosition);
    }
    return true;
  }

  wolf_activate() {
    this.wasWolfActivatedThisTurn = true;
    this.ai.selectCard([
      CardId.Gazelle,
      CardId.SalamangreatRoar,
      CardId.SalamangreatRage,
      CardId.Foxy,
      CardId.AshBlossom,
      CardId.Fowl,
      CardId.SunlightWolf,
      CardId.Veilynx,
      CardId.HeatLeo,
      CardId.Spinny,
    ]);
    return true;
  }

  stallio_activate() {
    if (this.dynamicCard.location === CardLocation.MonsterZone) {
      this.wasStallioActivated = true;
      if (!this.wasGazelleSummonedThisTurn) {
        this.ai.selectCard(CardId.Gazelle, CardId.Spinny);
        this.ai.selectNextCard(CardId.Gazelle);
        return true;
      }
      if (!this.bot.hasInHandOrInMonstersZoneOrInGraveyard(CardId.JackJaguar)) {
        this.ai.selectCard(CardId.Gazelle);
        this.ai.selectNextCard(CardId.JackJaguar);
        return true;
      }
      if (
        !this.bot.hasInHandOrInMonstersZoneOrInGraveyard(CardId.Falco) &&
        this.falcoToGY(true)
      ) {
        this.ai.selectCard(CardId.Gazelle);
        this.ai.selectNextCard(CardId.Falco);
        return true;
      }
      this.ai.selectCard(CardId.Gazelle);
      return true;
    } else {
      if (this.util.getBestEnemyMonster(undefined, true) != null) {
        this.ai.selectCard(this.util.getBestEnemyMonster(undefined, true));
        return true;
      }
    }
    return false;
  }

  veilynx_summon() {
    if (this.wasStallioActivated && this.wasWolfActivatedThisTurn) {
      return false;
    }
    if (
      (this.wasStallioActivated && !this.wasWolfActivatedThisTurn) ||
      (!this.wasStallioActivated && this.wasWolfActivatedThisTurn)
    ) {
      return false;
    }
    if (
      (this.bot.hasInHand(CardId.Gazelle) &&
        !this.wasGazelleSummonedThisTurn &&
        !this.bot.hasInGraveyard(CardId.JackJaguar) &&
        this.bot.getMonstersInMainZone().filter((x) => x.level === 3).length <=
          1) ||
      (this.bot.hasInMonstersZone(CardId.SunlightWolf) &&
        !this.bot.hasInSpellZoneOrInGraveyard(CardId.Sanctuary) &&
        !this.wasWolfSummonedUsingItself)
    ) {
      const monsters = this.bot.getMonstersInMainZone();
      if (this.bot.hasInMonstersZone(CardId.Veilynx) && monsters.length === 2) {
        return false;
      }
      monsters.sort(compareCardLevel);
      monsters.reverse();
      this.ai.selectMaterials(monsters);
      return true;
    }
    if (
      !this.bot.hasInMonstersZone(CardId.Veilynx) &&
      this.bot.getMonstersInMainZone().length >= 3 &&
      this.bot.getMonstersInExtraZone().filter((x) => x.owner === 0).length ===
        0
    ) {
      const monsters = this.bot.getMonstersInMainZone();
      monsters.sort(compareCardLevel);
      monsters.reverse();
      this.ai.selectMaterials(monsters);
      return true;
    }
    if (
      this.combosInHand
        .filter((x) => x !== CardId.Foxy)
        .filter((x) => x !== CardId.Spinny).length === 0 &&
      this.bot.hasInHand(CardId.Spinny)
    ) {
      if (
        this.bot.hasInMonstersZone(CardId.Gazelle) &&
        this.bot.hasInMonstersZone(CardId.SunlightWolf)
      ) {
        this.ai.selectMaterials(CardId.Gazelle);
        return true;
      }
      if (!this.wasVeilynxSummonedThisTurn) {
        this.wasVeilynxSummonedThisTurn = true;
        return true;
      }
    }
    return false;
  }

  jackJaguar_activate() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      if (
        this.bot.hasInGraveyard(this.jackJaguarTargets) ||
        this.bot.graveyard.filter((x) => x.id === CardId.Veilynx).length >= 2 ||
        (!this.bot.hasInGraveyard(this.salamangreat_spellTrap) &&
          this.bot.hasInMonstersZone(CardId.SunlightWolf) &&
          this.bot.hasInGraveyard(CardId.Gazelle) &&
          !this.bot.hasInHand(CardId.Gazelle))
      ) {
        this.jackJaguarActivatedThisTurn = true;
        if (
          this.bot.graveyard.filter((x) => x.id === CardId.Veilynx).length >=
            2 &&
          common(
            this.bot.graveyard.map((x) => x.id),
            this.jackJaguarTargets,
          ).length === 0
        ) {
          this.ai.selectCard(CardId.Veilynx);
          return true;
        }
        this.ai.selectCard(this.jackJaguarTargets);
        return true;
      }
    }
    return false;
  }

  fowl_activate() {
    if (this.dynamicCard.location !== CardLocation.Hand) {
      return false;
    }
    if (
      this.jackJaguarActivatedThisTurn &&
      this.bot.hasInMonstersZone(CardId.JackJaguar)
    ) {
      return true;
    }
    // The engine offers this trigger after a legal Salamangreat summon.
    // Fowl supplies the second FIRE Effect Monster for Sunlight Wolf.
    const monsters = this.bot.getMonsters();
    return (
      this.botDuel.player === 0 &&
      monsters.length === 1 &&
      monsters[0].isFaceup() &&
      monsters[0].attribute === CardAttribute.Fire &&
      monsters[0].hasType(CardType.Effect) &&
      !monsters[0].isCode(CardId.SunlightWolf) &&
      this.bot.extraDeck.some((card) => card.isCode(CardId.SunlightWolf))
    );
  }

  spinny_activate() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      if (this.bot.hasInGraveyard(CardId.Foxy) && !this.foxyActivatedThisTurn) {
        return false;
      }
      if (
        this.combosInHand
          .filter((x) => x !== CardId.Foxy)
          .filter((x) => x !== CardId.Spinny).length === 0
      ) {
        return false;
      }
      if (
        !this.bot.hasInMonstersZoneOrInGraveyard(CardId.Spinny) &&
        this.util.getBestBotMonster(true) != null &&
        !(
          this.bot.getMonsters().length === 1 &&
          this.bot.hasInMonstersZone(CardId.Spinny)
        )
      ) {
        this.ai.selectCard(this.util.getBestBotMonster(true));
        return true;
      }
    }
    return true;
  }

  falco_activate() {
    if (!this.falcoUsedReturnST && this.falcoHitGY) {
      if (this.bot.hasInGraveyard(this.salamangreat_spellTrap)) {
        this.falcoUsedReturnST = true;
        this.ai.selectCard(this.salamangreat_spellTrap);
        return true;
      }
    }
    return false;
  }

  gazelle_activate() {
    this.wasGazelleSummonedThisTurn = true;
    if (!this.bot.hasInHandOrInMonstersZoneOrInGraveyard(CardId.Spinny)) {
      this.ai.selectCard(CardId.Spinny);
      return true;
    }
    if (!this.bot.hasInSpellZoneOrInGraveyard(CardId.SalamangreatRoar)) {
      this.ai.selectCard(CardId.SalamangreatRoar);
      return true;
    }
    if (!this.bot.hasInSpellZoneOrInGraveyard(CardId.SalamangreatRage)) {
      this.ai.selectCard(CardId.SalamangreatRage);
      return true;
    }
    if (!this.bot.hasInHandOrInMonstersZoneOrInGraveyard(CardId.JackJaguar)) {
      this.ai.selectCard(CardId.JackJaguar);
      return true;
    }
    if (!this.bot.hasInHandOrInMonstersZoneOrInGraveyard(CardId.Foxy)) {
      this.ai.selectCard(CardId.Foxy);
      return true;
    }
    if (!this.bot.hasInHandOrInMonstersZoneOrInGraveyard(CardId.Falco)) {
      this.ai.selectCard(CardId.Falco);
      return true;
    }
    return true;
  }

  foxy_activate() {
    if (this.dynamicCard.location === CardLocation.MonsterZone) {
      if (
        this.combosInHand
          .filter((x) => x !== CardId.Foxy)
          .filter((x) => x !== CardId.Spinny).length === 0 &&
        this.bot.hasInHand(CardId.Spinny)
      ) {
        return false;
      }
      this.ai.selectCard(this.salamangreat_combopieces);
      this.foxyActivatedThisTurn = true;
      return true;
    } else {
      if (this.bot.hasInHand(CardId.Spinny) || this.falcoToGY(false)) {
        if (
          this.bot.hasInHand(CardId.Spinny) &&
          !this.bot.hasInGraveyard(CardId.Spinny)
        ) {
          this.ai.selectCard(CardId.Spinny);
        } else {
          if (this.falcoToGY(false)) {
            this.ai.selectCard(CardId.Falco);
          } else {
            return false;
          }
        }
        if (this.util.getBestEnemySpell(true) != null) {
          this.ai.selectNextCard(this.util.getBestEnemySpell(true));
          this.foxyPopEnemySpell = true;
        }
        this.foxyActivatedThisTurn = true;
        return true;
      }
      return false;
    }
  }

  falcoToGY(FromDeck) {
    if (FromDeck && containsCardWithId(this.bot.deck, CardId.Falco)) {
      if (this.bot.hasInGraveyard(this.salamangreat_spellTrap)) {
        return true;
      }
      return false;
    } else {
      if (
        this.bot.hasInHand(CardId.Falco) &&
        this.bot.hasInGraveyard(this.salamangreat_spellTrap)
      ) {
        return true;
      }
      return false;
    }
  }

  fadydebug_activate() {
    if (!this.bot.hasInHand(CardId.Gazelle)) {
      this.ai.selectCard(CardId.Gazelle);
      return true;
    }
    if (!this.bot.hasInHandOrInGraveyard(CardId.Spinny)) {
      this.ai.selectCard(CardId.Spinny);
      return true;
    }
    if (!this.bot.hasInHand(CardId.Foxy)) {
      this.ai.selectCard(CardId.Foxy);
      return true;
    }
    return true;
  }

  circle_activate() {
    const x = this.activateDescription;
    if (
      this.activateDescription === stringId(CardId.Circle, 0) ||
      this.activateDescription === 0
    ) {
      this.ai.selectOption(0);
      if (!this.bot.hasInHand(CardId.Gazelle)) {
        this.ai.selectCard(CardId.Gazelle);
        return true;
      }
      if (!this.bot.hasInHandOrInGraveyard(CardId.Spinny)) {
        this.ai.selectCard(CardId.Spinny);
        return true;
      }
      if (!this.bot.hasInHand(CardId.Foxy)) {
        this.ai.selectCard(CardId.Foxy);
        return true;
      }
      if (!this.bot.hasInHand(CardId.Fowl)) {
        this.ai.selectCard(CardId.Fowl);
        return true;
      }
      if (!this.bot.hasInHand(CardId.JackJaguar)) {
        this.ai.selectCard(CardId.JackJaguar);
        return true;
      }
      if (!this.bot.hasInHand(CardId.Falco)) {
        this.ai.selectCard(CardId.Falco);
        return true;
      }
      return false;
    }
    return false;
  }

  foolishBurial_activate() {
    if (
      this.falcoToGY(true) &&
      this.bot.hasInHandOrInGraveyard(CardId.Spinny)
    ) {
      this.ai.selectCard(CardId.Falco);
      return true;
    }
    this.ai.selectCard(CardId.Spinny, CardId.JackJaguar, CardId.Foxy);
    return true;
  }

  sanctuary_activate() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return true;
    }
    return false;
  }

  rage_activate() {
    if (this.activateDescription === stringId(CardId.SalamangreatRage, 1)) {
      this.ai.selectCard(this.salamangreat_links);
      this.ai.selectOption(1);
      const targets = [];
      const target1 = this.util.getBestEnemyMonster(undefined, true);
      if (target1 != null) {
        targets.push(target1);
      }
      const target2 = this.util.getBestEnemySpell();
      if (target2 != null) {
        targets.push(target2);
      }
      for (const target of this.enemy.getMonsters()) {
        if (targets.length >= 2) {
          break;
        }
        if (!targets.includes(target)) {
          targets.push(target);
        }
      }
      for (const target of this.enemy.getSpells()) {
        if (targets.length >= 2) {
          break;
        }
        if (!targets.includes(target)) {
          targets.push(target);
        }
      }
      if (targets.length === 0) {
        return false;
      }
      this.ai.selectNextCard(targets);
      return true;
    }
    const preferredEnemy = this.util.getProblematicEnemyCard(undefined, true);
    if (preferredEnemy == null) {
      return false;
    }
    // An active Dark Angel on our field negates our Spell effects.
    let destructionTarget = this.bot
      .getMonsters()
      .find(
        (c) => c.isCode(CardId.DarkAngel) && c.isFaceup() && !c.isDisabled(),
      );
    if (destructionTarget == null) {
      const bestMonster = this.util.getBestBotMonster(true);
      destructionTarget =
        bestMonster == null
          ? preferredEnemy
          : (this.util.getProblematicEnemyCard(bestMonster.attack, true) ??
            preferredEnemy);
    }
    // Rage asks for the Salamangreat payment before the destruction target.
    this.ai.selectCard(CardLocation.Hand);
    this.ai.selectNextCard(destructionTarget);
    return true;
  }

  g_activate() {
    return this.botDuel.player === 1;
  }

  hand_act_eff() {
    return this.botDuel.lastChainPlayer === 1;
  }

  impermanence_activate() {
    if (!this.should_counter()) {
      return false;
    }
    if (!this.spell_trap_activate()) {
      return false;
    }
    // negate before effect used
    for (const m of this.enemy.getMonsters()) {
      if (
        m.isMonsterShouldBeDisabledBeforeItUseEffect() &&
        !m.isDisabled() &&
        this.botDuel.lastChainPlayer !== 0
      ) {
        if (this.dynamicCard.location === CardLocation.SpellZone) {
          for (let i = 0; i < 5; ++i) {
            if (this.bot.spellZone[i] === this.dynamicCard) {
              this.impermanence_list.push(i);
              break;
            }
          }
        }
        if (this.dynamicCard.location === CardLocation.Hand) {
          this.ai.selectPlace(this.selectSTPlace(this.dynamicCard, true));
        }
        this.ai.selectCard(m);
        return true;
      }
    }
    const LastChainCard = this.util.getLastChainCard();
    // negate spells
    if (this.dynamicCard.location === CardLocation.SpellZone) {
      let this_seq = -1;
      let that_seq = -1;
      for (let i = 0; i < 5; ++i) {
        if (this.bot.spellZone[i] === this.dynamicCard) {
          this_seq = i;
        }
        if (
          LastChainCard != null &&
          LastChainCard.Controller === 1 &&
          LastChainCard.Location === CardLocation.SpellZone &&
          this.enemy.spellZone[i] === LastChainCard
        ) {
          that_seq = i;
        } else if (
          this.botDuel.player === 0 &&
          this.util.getProblematicEnemySpell() != null &&
          this.enemy.spellZone[i] != null &&
          this.enemy.spellZone[i].isFloodgate()
        ) {
          that_seq = i;
        }
      }
      if (
        (this_seq * that_seq >= 0 && this_seq + that_seq === 4) ||
        this.util.isChainTarget(this.dynamicCard) ||
        (LastChainCard != null &&
          LastChainCard.Controller === 1 &&
          LastChainCard.isCode(_CardId.HarpiesFeatherDuster))
      ) {
        const enemy_monsters = this.enemy.getMonsters();
        enemy_monsters.sort(compareCardAttack);
        enemy_monsters.reverse();
        for (const card of enemy_monsters) {
          if (
            card.isFaceup() &&
            !card.isShouldNotBeTarget() &&
            !card.isShouldNotBeSpellTrapTarget()
          ) {
            this.ai.selectCard(card);
            this.impermanence_list.push(this_seq);
            return true;
          }
        }
      }
    }
    if (
      LastChainCard == null ||
      LastChainCard.Controller !== 1 ||
      LastChainCard.Location !== CardLocation.MonsterZone ||
      LastChainCard.isDisabled() ||
      LastChainCard.isShouldNotBeTarget() ||
      LastChainCard.isShouldNotBeSpellTrapTarget()
    ) {
      return false;
    }
    // negate monsters
    if (
      this.is_should_not_negate() &&
      LastChainCard.Location === CardLocation.MonsterZone
    ) {
      return false;
    }
    if (this.dynamicCard.location === CardLocation.SpellZone) {
      for (let i = 0; i < 5; ++i) {
        if (this.bot.spellZone[i] === this.dynamicCard) {
          this.impermanence_list.push(i);
          break;
        }
      }
    }
    if (this.dynamicCard.location === CardLocation.Hand) {
      this.ai.selectPlace(this.selectSTPlace(this.dynamicCard, true));
    }
    if (LastChainCard != null) {
      this.ai.selectCard(LastChainCard);
    } else {
      const enemy_monsters = this.enemy.getMonsters();
      enemy_monsters.sort(compareCardAttack);
      enemy_monsters.reverse();
      for (const card of enemy_monsters) {
        if (
          card.isFaceup() &&
          !card.isShouldNotBeTarget() &&
          !card.isShouldNotBeSpellTrapTarget()
        ) {
          this.ai.selectCard(card);
          return true;
        }
      }
    }
    return true;
  }

  is_should_not_negate() {
    const last_card = this.util.getLastChainCard();
    if (
      last_card != null &&
      last_card.controller === 1 &&
      last_card.isCode(this.should_not_negate)
    ) {
      return true;
    }
    return false;
  }

  solemnStrike_activate() {
    if (!this.should_counter()) {
      return false;
    }
    return this.defaultSolemnStrike() && this.spell_trap_activate(true);
  }

  solemnJudgment_activate() {
    return (
      !this.util.isChainTargetOnly(this.dynamicCard) &&
      !(this.botDuel.player === 0 && this.botDuel.lastChainPlayer === -1) &&
      this.defaultTrap() &&
      this.spell_trap_activate(true)
    );
  }

  spell_trap_activate(isCounter = false, target = null) {
    if (target == null) {
      target = this.dynamicCard;
    }
    if (
      target.location !== CardLocation.SpellZone &&
      target.location !== CardLocation.Hand
    ) {
      return true;
    }
    if (target.isSpell()) {
      if (
        this.enemy.hasInMonstersZone(CardId.NaturalBeast, true) &&
        !this.bot.hasInHandOrHasInMonstersZone(CardId.GO_SR) &&
        !isCounter &&
        !this.bot.hasInSpellZone(CardId.SolemnStrike)
      ) {
        return false;
      }
      if (
        this.enemy.hasInSpellZone(CardId.ImperialOrder, true) ||
        this.bot.hasInSpellZone(CardId.ImperialOrder, true)
      ) {
        return false;
      }
      if (
        this.enemy.hasInMonstersZone(CardId.SwordsmanLV7, true) ||
        this.bot.hasInMonstersZone(CardId.SwordsmanLV7, true)
      ) {
        return false;
      }
      return true;
    }
    if (target.isTrap()) {
      if (
        this.enemy.hasInSpellZone(CardId.RoyalDecreel, true) ||
        this.bot.hasInSpellZone(CardId.RoyalDecreel, true)
      ) {
        return false;
      }
      return true;
    }
    // how to get here?
    return false;
  }

  should_counter() {
    if (this.botDuel.currentChain.length < 2) {
      return true;
    }
    const self_card =
      this.botDuel.currentChain[this.botDuel.currentChain.length - 2];
    if (
      self_card?.controller !== 0 ||
      !(
        self_card.location === CardLocation.MonsterZone ||
        self_card.location === CardLocation.SpellZone
      )
    ) {
      return true;
    }
    const enemy_card =
      this.botDuel.currentChain[this.botDuel.currentChain.length - 1];
    if (
      enemy_card?.controller !== 1 ||
      !enemy_card.isCode(this.normal_counter)
    ) {
      return true;
    }
    return false;
  }

  selectSTPlace(card = null, avoid_Impermanence = false) {
    const list = [0, 1, 2, 3, 4];
    let n = list.length;
    while (n-- > 1) {
      const index = Math.floor(Math.random() * (n + 1));
      const temp = list[index];
      list[index] = list[n];
      list[n] = temp;
    }
    for (const seq of list) {
      const zone = Math.trunc(Math.pow(2, seq));
      if (this.bot.spellZone[seq] == null) {
        if (
          card != null &&
          card.location === CardLocation.Hand &&
          avoid_Impermanence &&
          this.impermanence_list.includes(seq)
        ) {
          continue;
        }
        return zone;
      }
    }
    return 0;
  }

  onSelectYesNo(desc) {
    if (desc === stringId(CardId.Sanctuary, 0)) {
      this.wasFieldspellUsedThisTurn = true;
    }
    if (desc === stringId(CardId.Foxy, 3)) {
      return this.foxyPopEnemySpell;
    }
    return super.onSelectYesNo(desc);
  }

  onNewTurn() {
    this.foxyActivatedThisTurn = false;
    this.jackJaguarActivatedThisTurn = false;
    this.wasWolfActivatedThisTurn = false;
    this.wasStallioActivated = false;
    this.falcoUsedReturnST = false;
    this.combosInHand = common(
      this.bot.hand.map((h) => h.id),
      this.combo_cards,
    );
    this.wasFieldspellUsedThisTurn = false;
    this.wasGazelleSummonedThisTurn = false;
    super.onNewTurn();
  }

  onSelectHand() {
    return true;
  }

  spellSet() {
    if (this.dynamicCard.id === CardId.Circle) {
      return false;
    }
    if (
      this.botDuel.phase === DuelPhase.Main1 &&
      this.bot.hasAttackingMonster() &&
      this.botDuel.turn > 1
    ) {
      return false;
    }
    if (
      this.dynamicCard.isCode(CardId.SolemnStrike) &&
      this.bot.lifePoints <= 1500
    ) {
      return false;
    }
    if (
      this.dynamicCard.isTrap() ||
      this.dynamicCard.hasType(CardType.QuickPlay)
    ) {
      const avoid_list = [];
      let Impermanence_set = 0;
      for (let i = 0; i < 5; ++i) {
        if (
          this.enemy.spellZone[i] != null &&
          this.enemy.spellZone[i].isFaceup() &&
          this.bot.spellZone[4 - i] == null
        ) {
          avoid_list.push(4 - i);
          Impermanence_set += Math.trunc(Math.pow(2, 4 - i));
        }
      }
      if (this.bot.hasInHand(CardId.Impermanence)) {
        if (this.dynamicCard.isCode(CardId.Impermanence)) {
          this.ai.selectPlace(Impermanence_set);
          return true;
        } else {
          this.ai.selectPlace(this.selectSetPlace(avoid_list));
          return true;
        }
      } else {
        this.ai.selectPlace(this.selectSTPlace());
      }
      return true;
    }
    return false;
  }

  called_activate() {
    if (!this.defaultUniqueTrap()) {
      return false;
    }
    if (this.botDuel.player === 1) {
      const target = getShouldBeDisabledBeforeItUseEffectMonster(
        this.enemy.monsterZone,
      );
      if (target != null && this.enemy.hasInGraveyard(target.id)) {
        this.ai.selectCard(target.id);
        return true;
      }
    }
    const LastChainCard = this.util.getLastChainCard();
    if (
      LastChainCard != null &&
      LastChainCard.Controller === 1 &&
      (LastChainCard.Location === CardLocation.Grave ||
        LastChainCard.Location === CardLocation.Hand ||
        LastChainCard.Location === CardLocation.MonsterZone ||
        LastChainCard.Location === CardLocation.Removed) &&
      !LastChainCard.isDisabled() &&
      !LastChainCard.isShouldNotBeTarget() &&
      !LastChainCard.isShouldNotBeSpellTrapTarget() &&
      this.enemy.hasInGraveyard(LastChainCard.Id)
    ) {
      this.ai.selectCard(LastChainCard.Id);
      return true;
    }
    if (
      this.bot.battlingMonster != null &&
      this.enemy.battlingMonster != null
    ) {
      if (
        !this.enemy.battlingMonster.isDisabled() &&
        this.enemy.battlingMonster.isCode(_CardId.EaterOfMillions) &&
        this.enemy.hasInGraveyard(_CardId.EaterOfMillions)
      ) {
        this.ai.selectCard(this.enemy.battlingMonster.id);
        return true;
      }
    }
    if (
      this.botDuel.phase === DuelPhase.BattleStart &&
      this.botDuel.player === 1 &&
      this.enemy.hasInMonstersZone(_CardId.NumberS39UtopiaTheLightning, true) &&
      this.enemy.hasInGraveyard(_CardId.NumberS39UtopiaTheLightning)
    ) {
      this.ai.selectCard(_CardId.NumberS39UtopiaTheLightning);
      return true;
    }
    return false;
  }

  borrelsword_ss() {
    if (this.botDuel.phase !== DuelPhase.Main1) {
      return false;
    }
    if (this.botDuel.turn === 1) {
      return false;
    }
    const material_list = [];
    const bot_monster = this.bot.getMonsters();
    bot_monster.sort(compareCardAttack);
    let link_count = 0;
    for (const card of bot_monster) {
      if (card.isFacedown()) {
        continue;
      }
      if (!material_list.includes(card) && card.linkCount < 3) {
        material_list.push(card);
        link_count += card.hasType(CardType.Link) ? card.linkCount : 1;
      }
    }
    if (link_count >= 4) {
      if (
        link_count > 4 &&
        material_list.filter((x) => x.id === CardId.MirageStallio).length > 0
      ) {
        removeFrom(
          material_list,
          material_list.find((x) => x.id === CardId.MirageStallio),
        );
      }
      this.ai.selectMaterials(material_list);
      return true;
    }
    return false;
  }

  borrelsword_eff() {
    if (this.activateDescription === -1) {
      return true;
    } else if (
      (this.botDuel.phase > DuelPhase.Main1 &&
        this.botDuel.phase < DuelPhase.Main2) ||
      this.util.isChainTarget(this.dynamicCard)
    ) {
      const enemy_list = this.enemy.getMonsters();
      enemy_list.sort(compareCardAttack);
      enemy_list.reverse();
      for (const card of enemy_list) {
        if (
          card.hasPosition(CardPosition.Attack) &&
          !card.hasType(CardType.Link)
        ) {
          this.ai.selectCard(card);
          return true;
        }
      }
      const bot_list = this.bot.getMonsters();
      bot_list.sort(compareCardAttack);
      for (const card of bot_list) {
        if (
          card.hasPosition(CardPosition.Attack) &&
          !card.hasType(CardType.Link)
        ) {
          this.ai.selectCard(card);
          return true;
        }
      }
    }
    return false;
  }

  onChainEnd() {
    if (
      !this.falcoHitGY &&
      !this.falcoUsedReturnST &&
      this.bot.hasInGraveyard(CardId.Falco)
    ) {
      this.falcoHitGY = true;
    } else if (!this.bot.hasInGraveyard(CardId.Falco)) {
      this.falcoHitGY = false;
    }
    super.onChainEnd();
  }

  onSelectPlace(cardId, player, location, available) {
    if (player === 0) {
      if (location === CardLocation.MonsterZone) {
        if (
          this.bot
            .getMonstersInExtraZone()
            .filter((x) => x.id === CardId.SunlightWolf).length > 1
        ) {
          for (let i = 0; i < 7; ++i) {
            if (
              this.bot.monsterZone[i] != null &&
              this.bot.monsterZone[i].isCode(CardId.SunlightWolf)
            ) {
              const next_index = this.get_Wolf_linkzone();
              if (
                next_index !== -1 &&
                (available & Math.trunc(Math.pow(2, next_index))) > 0
              ) {
                return Math.trunc(Math.pow(2, next_index));
              }
            }
          }
        }
      }
    }
    return super.onSelectPlace(cardId, player, location, available);
  }

  onSelectPosition(cardId, positions) {
    if (
      this.util.isTurn1OrMain2() &&
      (cardId === CardId.Gazelle ||
        cardId === CardId.Spinny ||
        cardId === CardId.Foxy)
    ) {
      return CardPosition.FaceUpDefence;
    }
    return 0;
  }

  selectSetPlace(avoid_list = null, avoid = true) {
    const list = [5, 6];
    let n = list.length;
    while (n-- > 1) {
      const index = Math.floor(Math.random() * (n + 1));
      const temp = list[index];
      list[index] = list[n];
      list[n] = temp;
    }
    for (const seq of list) {
      const zone = Math.trunc(Math.pow(2, seq));
      if (this.bot.monsterZone[seq] == null || !avoid) {
        if (avoid) {
          if (avoid_list != null && avoid_list.includes(seq)) {
            continue;
          }
          return zone;
        } else {
          if (avoid_list != null && avoid_list.includes(seq)) {
            return list.find((x) => x === seq);
          }
          continue;
        }
      }
    }
    return 0;
  }

  onSelectAttackTarget(attacker, defenders) {
    for (const defender of defenders) {
      attacker.realPower = attacker.attack;
      defender.realPower = defender.getDefensePower();
      if (attacker.isCode(CardId.Borrelsword) && !attacker.isDisabled()) {
        return this.ai.attack(attacker, defender);
      }
      if (!this.onPreBattleBetween(attacker, defender)) {
        continue;
      }
      if (
        attacker.realPower > defender.realPower ||
        (attacker.realPower > defender.realPower &&
          attacker.isLastAttacker &&
          defender.isAttack())
      ) {
        return this.ai.attack(attacker, defender);
      }
    }
    if (attacker.canDirectAttack) {
      return this.ai.attack(attacker, null);
    }
    return null;
  }
}
