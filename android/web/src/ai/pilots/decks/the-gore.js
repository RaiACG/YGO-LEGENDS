// How to play The Gore - Gouki.
import { prefer } from "./gx-zvillain.js";
import {
  CardLocation,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { down, orderBy } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Machine = 29099860;
const Suprex = 24073068;
const Headbatt = 54088068;
const Cobra = 97688360;
const Octo = 85008676;
const Claw = 71555408;
const Scorpio = 60461077;
const Ring = 93581434;
const Moon = 20191720;
const Partner = 67586735;
const Army = 32807846;
const Rematch = 62376646;
const Finish = 35870016;
const Gameface = 95448372;
const Sheik = 7382007;
const Tyrant = 7782069;
const Powerload = 11516241;
const Master = 30286474;
const Great = 78437364;
const Jet = 59644128;
const Thunder = 30010480;
const Dragon = 69453825;

export class TheGoreExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Master, () => this.opposingChain);
    this.addExecutor(
      ExecutorType.Activate,
      Tyrant,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Sheik,
      () =>
        this.activateDescription !== stringId(Sheik, 1) ||
        (!this.boss &&
          (this.enemy.getFieldCount() >= 2 || this.bot.getMonsterCount() <= 2)),
    );
    this.addExecutor(ExecutorType.Activate, Ring);
    this.addExecutor(
      ExecutorType.Activate,
      Cobra,
      () => this.dynamicCard.location === CardLocation.Grave,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Jet,
      () => this.dynamicCard.location === CardLocation.Grave,
    );
    for (const id of [
      Claw,
      Octo,
      Scorpio,
      Suprex,
      Partner,
      Moon,
      Thunder,
      Dragon,
    ]) {
      this.addExecutor(ExecutorType.Activate, id);
    }
    this.addExecutor(ExecutorType.Activate, Army);
    this.addExecutor(ExecutorType.Activate, Machine);
    this.addExecutor(ExecutorType.Summon, Suprex);
    this.addExecutor(
      ExecutorType.Activate,
      Gameface,
      () =>
        this.dynamicCard.location === CardLocation.Hand &&
        this.bot.hand.some((c) =>
          c.isCode(Cobra, Claw, Octo, Headbatt, Ring, Machine, Suprex),
        ),
    );
    for (const id of [Scorpio, Machine, Cobra, Claw, Headbatt, Octo, Ring]) {
      this.addExecutor(ExecutorType.Summon, id);
    }
    this.addExecutor(
      ExecutorType.SpSummon,
      Sheik,
      () => !this.hasLink && !this.boss,
    );
    this.addExecutor(ExecutorType.Activate, Rematch);
    this.addExecutor(
      ExecutorType.Activate,
      Headbatt,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.canExtend ||
        this.bot.hasInMonstersZone(Master),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Dragon,
      () => !this.has(Finish) || !this.has(Rematch),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Master,
      () =>
        !this.boss &&
        this.attackingTurn &&
        (this.has(Finish) || this.enemy.getMonsterCount() >= 2),
    );
    this.addExecutor(ExecutorType.SpSummon, Powerload, () => !this.boss);
    this.addExecutor(
      ExecutorType.Activate,
      Finish,
      () =>
        this.attackingTurn &&
        this.bot
          .getMonsters()
          .some(
            (c) =>
              c.hasType(CardType.Link) &&
              c.id !== Powerload &&
              c.linkCount >= 2,
          ),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Great,
      () => !this.boss && !this.bot.hasInMonstersZone(Great),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Thunder,
      () => !this.hasLink && !this.boss,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Jet,
      () => !this.hasLink && !this.boss,
    );
    this.support();
  }

  get boss() {
    return this.bot
      .getMonsters()
      .some((c) => c.isCode(Tyrant, Master, Powerload));
  }

  get hasLink() {
    return this.bot.getMonsters().some((c) => c.hasType(CardType.Link));
  }

  get canExtend() {
    return (
      !this.boss &&
      this.bot.getMonsterCount() > 0 &&
      this.bot.getMonsterCount() < 4
    );
  }

  onSelectYesNo(desc) {
    return desc === stringId(Gameface, 2) || super.onSelectYesNo(desc);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (
        this.actor === Tyrant &&
        cards.filter((c) => c.controller === 1).length >= min
      ) {
        return orderBy(
          cards.filter((c) => c.controller === 1),
          down((c) => c.attack),
        ).slice(0, max);
      }
      if (this.actor === Master && cards.every((c) => c.controller === 1)) {
        return orderBy(
          cards,
          down((c) => c.attack),
        ).slice(0, min);
      }
      if (this.actor === Finish) {
        return prefer(cards, min, Master, Great, Thunder, Sheik, Jet);
      }
      if (cards.every((c) => c.location === CardLocation.Deck)) {
        if (this.actor === Army) {
          return prefer(
            cards,
            min,
            this.has(Machine) ? Suprex : Machine,
            Suprex,
            Cobra,
            Headbatt,
          );
        }
        if (this.actor === Dragon) {
          return prefer(
            cards,
            min,
            this.has(Rematch) ? Finish : Rematch,
            Finish,
          );
        }
        if (
          this.actor === Suprex ||
          this.actor === Machine ||
          this.actor === Scorpio ||
          this.actor === Cobra ||
          this.actor === Octo ||
          this.actor === Headbatt ||
          this.actor === Claw
        ) {
          const canRevive =
            [
              ...new Set(
                this.bot.graveyard
                  .filter((c) =>
                    c.isCode(
                      Machine,
                      Suprex,
                      Headbatt,
                      Cobra,
                      Octo,
                      Claw,
                      Scorpio,
                      Moon,
                      Dragon,
                    ),
                  )
                  .map((c) => c.level),
              ),
            ].length >= 2;
          return prefer(
            cards,
            min,
            !this.has(Rematch) && canRevive
              ? Rematch
              : !this.has(Machine)
                ? Machine
                : Headbatt,
            this.attackingTurn && !this.has(Finish) ? Finish : Partner,
            Scorpio,
            Claw,
            Suprex,
          );
        }
      }
      if (
        this.actor === Headbatt &&
        cards.every((c) => c.location === CardLocation.Hand)
      ) {
        return prefer(cards, min, Octo, Cobra, Ring, Moon, Partner);
      }
      if (this.actor === Headbatt || this.actor === Dragon) {
        return prefer(cards, min, Master, Great, Tyrant, Scorpio);
      }
      if (this.actor === Ring || this.actor === Moon) {
        return prefer(cards, min, Master, Great, Sheik, Machine);
      }
      if (
        this.actor === Suprex ||
        this.actor === Machine ||
        this.actor === Gameface ||
        (this.actor === Sheik &&
          cards.every((c) => c.location === CardLocation.Hand))
      ) {
        return prefer(
          cards,
          min,
          Partner,
          Scorpio,
          Moon,
          Cobra,
          Claw,
          Octo,
          Suprex,
        );
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default TheGoreExecutor;
