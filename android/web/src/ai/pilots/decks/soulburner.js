// How to play Soulburner - Salamangreat.
import { prefer } from "./gx-zvillain.js";
import {
  CardLocation,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { down, orderBy, up } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Fire = 11962031;
const Gazelle = 26889158;
const Spinny = 52277807;
const Jaguar = 56003780;
const Fowl = 89662401;
const Weasel = 57357130;
const Foxy = 94620082;
const Raccoon = 53490455;
const Falco = 20618081;
const Circle = 52155219;
const Mining = 57160136;
const Sanctuary = 1295111;
const Will = 64178424;
const Roar = 51339637;
const Rage = 14934922;
const Lynx = 14812471;
const Stallio = 87327776;
const Wolf = 87871125;
const Pyro = 31313405;
const Heatleo = 41463181;
const Raging = 57134592;

export class SoulburnerExecutor extends GxZVillainExecutor {
  reincarnated = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Roar,
      () =>
        this.dynamicCard.location === CardLocation.Grave || this.opposingChain,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Rage,
      () =>
        this.enemy.getFieldCount() > 0 &&
        (this.opposingChain ||
          this.enemy.getMonsterCount() >= 2 ||
          this.enemy.battlingMonster != null),
    );
    this.addExecutor(ExecutorType.Activate, Raccoon);
    this.addExecutor(
      ExecutorType.Activate,
      Pyro,
      () => this.activateDescription !== stringId(Pyro, 1),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Heatleo,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Raging);
    this.addExecutor(ExecutorType.Activate, Wolf);
    this.addExecutor(
      ExecutorType.Activate,
      Circle,
      () => this.botDuel.player === 0 && this.botDuel.currentChain.length === 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Mining,
      () => !this.has(Fire) || !this.has(Gazelle),
    );
    this.addExecutor(ExecutorType.Summon, Fire);
    this.addExecutor(
      ExecutorType.Activate,
      Fire,
      () => this.dynamicCard.location === CardLocation.MonsterZone,
    );
    this.addExecutor(ExecutorType.Activate, Gazelle);
    this.addExecutor(
      ExecutorType.Activate,
      Fowl,
      () => this.dynamicCard.location === CardLocation.Hand,
    );
    this.addExecutor(ExecutorType.Summon, Foxy);
    this.addExecutor(
      ExecutorType.Activate,
      Foxy,
      () =>
        this.dynamicCard.location !== CardLocation.Grave ||
        this.enemy.getSpellCount() > 0,
    );
    for (const id of [Gazelle, Spinny, Jaguar, Falco, Fowl, Weasel, Raccoon]) {
      this.addExecutor(ExecutorType.Summon, id);
    }
    this.addExecutor(
      ExecutorType.SpSummon,
      Lynx,
      () =>
        !this.bot.getMonsters().some((c) => c.hasType(CardType.Link)) &&
        this.bodies(3) < 2,
    );
    this.addExecutor(ExecutorType.Activate, Lynx);
    this.addExecutor(
      ExecutorType.Activate,
      Sanctuary,
      () => this.dynamicCard.location === CardLocation.Hand,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Spinny,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.bot.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.SpSummon, Stallio, () => this.bodies(3) >= 2);
    this.addExecutor(
      ExecutorType.Activate,
      Stallio,
      () =>
        this.dynamicCard.location !== CardLocation.Grave ||
        this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Will);
    this.addExecutor(ExecutorType.Activate, Jaguar);
    this.addExecutor(ExecutorType.SpSummon, Weasel);
    this.addExecutor(
      ExecutorType.Activate,
      Falco,
      () =>
        this.bot.hasInMonstersZone(Gazelle) || this.bot.hasInMonstersZone(Fire),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Pyro,
      () =>
        (this.enemy.getFieldCount() >= 2 &&
          this.bot.hasInSpellZone(Sanctuary) &&
          !this.boss &&
          !this.reincarnated) ||
        this.reLink(Pyro),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Raging,
      () => !this.boss || this.reLink(Raging),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Heatleo,
      () =>
        !this.boss &&
        (!this.bot.hasInMonstersZone(Heatleo) || this.reLink(Heatleo)),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Wolf,
      () =>
        !this.boss &&
        !this.bot.hasInMonstersZone(Heatleo) &&
        (!this.bot.hasInMonstersZone(Wolf) ||
          ((this.bot.hasInGraveyard(Roar) || this.bot.hasInGraveyard(Circle)) &&
            this.reLink(Wolf))),
    );
    this.support(Roar, Rage);
  }

  onNewTurn() {
    super.onNewTurn();
    this.reincarnated = false;
  }

  get boss() {
    return (
      this.bot.hasInMonstersZone(Pyro) || this.bot.hasInMonstersZone(Raging)
    );
  }

  reLink(monster) {
    if (
      this.reincarnated ||
      !this.bot.hasInSpellZone(Sanctuary) ||
      !this.bot.hasInMonstersZone(monster)
    ) {
      return false;
    }
    this.reincarnated = true;
    return true;
  }

  onSelectOption(options) {
    let index = options.indexOf(stringId(Sanctuary, 0));
    if (index < 0) {
      index = options.indexOf(stringId(Rage, 1));
    }
    if (index < 0) {
      index = options.indexOf(stringId(Circle, 0));
    }
    return index >= 0 ? index : super.onSelectOption(options);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (
        (this.actor === Stallio ||
          this.actor === Rage ||
          this.actor === Heatleo ||
          this.actor === Foxy) &&
        cards.some((c) => c.controller === 1)
      ) {
        return orderBy(
          cards.filter((c) => c.controller === 1),
          down((c) => c.getDefensePower()),
        ).slice(0, this.actor === Rage ? max : min);
      }
      if (cards.every((c) => c.location === CardLocation.Deck)) {
        if (
          this.actor === Circle ||
          this.actor === Mining ||
          this.actor === Fire
        ) {
          return prefer(
            cards,
            min,
            !this.has(Fire) &&
              this.actor !== Fire &&
              this.bot.getMonsterCount() === 0
              ? Fire
              : !this.has(Gazelle)
                ? Gazelle
                : Spinny,
            Fowl,
            Gazelle,
          );
        }
        if (this.actor === Gazelle) {
          return prefer(
            cards,
            min,
            !this.has(Spinny) && !this.bot.hasInGraveyard(Spinny)
              ? Spinny
              : Jaguar,
            Roar,
            Foxy,
          );
        }
        if (this.actor === Stallio) {
          return prefer(
            cards,
            min,
            this.bot.hasInGraveyard(Fire) ? Jaguar : Fire,
            Jaguar,
            Gazelle,
          );
        }
        if (this.actor === Raging) {
          return prefer(cards, min, this.has(Roar) ? Rage : Roar, Will);
        }
      }
      if (
        this.actor === Mining ||
        this.actor === Falco ||
        (this.actor === Foxy &&
          cards.every((c) => c.location === CardLocation.Hand))
      ) {
        return this.actor === Falco
          ? prefer(cards, min, Gazelle, Fire)
          : prefer(cards, min, Spinny, Jaguar, Falco, Foxy);
      }
      if (this.actor === Spinny) {
        return orderBy(
          cards,
          up((c) => c.controller),
          down((c) => c.attack),
        ).slice(0, min);
      }
      if (this.actor === Jaguar) {
        return prefer(cards, min, Wolf, Heatleo, Stallio, Fire);
      }
      if (
        this.actor === Heatleo &&
        cards.every((c) => c.location === CardLocation.Grave)
      ) {
        return orderBy(
          cards,
          up((c) => c.attack),
        ).slice(0, min);
      }
      if (this.actor === Will) {
        return prefer(cards, min, Raging, Heatleo, Pyro, Fire, Gazelle, Jaguar);
      }
      if (this.actor === Wolf) {
        return prefer(cards, min, Roar, Rage, Gazelle, Fire, Circle);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default SoulburnerExecutor;
