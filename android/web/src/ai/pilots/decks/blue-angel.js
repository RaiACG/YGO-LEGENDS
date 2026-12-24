// How to play Blue Angel - Trickstar.
import { prefer } from "./gx-zvillain.js";
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { down, orderBy } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Candina = 61283655;
const Lycoris = 35199656;
const Nightshade = 86825114;
const Corobane = 98169343;
const Aqua = 37405032;
const Lilybell = 98700941;
const Hoody = 1410324;
const Droll = 94145021;
const Stage = 35371948;
const Terraform = 73628505;
const Festival = 62481203;
const Reincarnation = 21076084;
const Diffusion = 63181559;
const Maiden = 99176254;
const Room = 85562745;
const Holly = 32448765;
const Diva = 14365823;
const Noble = 37683441;
const Foxglove = 86750474;
const Madonna = 41302052;
const Drumatis = 64804137;
const Colchica = 298846;

export class BlueAngelExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Reincarnation, () => this.redraw());
    this.addExecutor(
      ExecutorType.Activate,
      Droll,
      () =>
        this.botDuel.player === 1 ||
        this.botDuel.currentChain.some((c) => c.id === Reincarnation),
    );
    this.addExecutor(ExecutorType.Activate, Maiden);
    this.addExecutor(
      ExecutorType.Activate,
      Diffusion,
      () =>
        this.dynamicCard.location !== CardLocation.Grave &&
        this.bot.graveyard.filter((c) =>
          c.isCode(
            Candina,
            Nightshade,
            Hoody,
            Lilybell,
            Lycoris,
            Diva,
            Colchica,
            Aqua,
            Holly,
            Corobane,
          ),
        ).length >= 2,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Noble,
      () =>
        this.activateDescription !== stringId(Noble, 2) ||
        this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Drumatis,
      () =>
        this.activateDescription !== stringId(Drumatis, 1) ||
        this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Room);
    this.addExecutor(ExecutorType.Activate, Terraform, () => !this.has(Stage));
    this.addExecutor(ExecutorType.Activate, Stage);
    this.addExecutor(ExecutorType.Summon, Candina);
    for (const id of [
      Candina,
      Nightshade,
      Lilybell,
      Hoody,
      Aqua,
      Holly,
      Madonna,
      Foxglove,
      Colchica,
      Diva,
    ]) {
      this.addExecutor(ExecutorType.Activate, id);
    }
    this.addExecutor(ExecutorType.Activate, Festival);
    this.addExecutor(
      ExecutorType.Activate,
      Lycoris,
      () =>
        this.bot.hasInMonstersZone(Candina) &&
        !this.botDuel.currentChain.some((c) => c.id === Lycoris),
    );
    this.addExecutor(ExecutorType.Summon, Nightshade);
    this.addExecutor(
      ExecutorType.SpSummon,
      Colchica,
      () => this.bot.hasInMonstersZone(Nightshade) && !this.established,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Diva,
      () => !this.established && !this.attackingTurn && this.spare >= 2,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Noble,
      () => !this.established && this.spare >= 2,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Holly,
      () => !this.established && this.spare >= 2,
    );
    this.addExecutor(ExecutorType.SpSummon, Hoody);
    this.addExecutor(
      ExecutorType.Activate,
      Corobane,
      () =>
        this.bot.battlingMonster != null ||
        (this.bot.getMonsterCount() <= 1 &&
          !this.established &&
          this.botDuel.player === 0),
    );
    for (const id of [Lycoris, Hoody, Lilybell, Aqua]) {
      this.addExecutor(ExecutorType.Summon, id);
    }
    this.addExecutor(
      ExecutorType.SpSummon,
      Foxglove,
      () =>
        !this.bot.hasInMonstersZone(Madonna) &&
        !this.bot.hasInMonstersZone(Foxglove) &&
        this.enemy.getFieldCount() >= 3 &&
        this.spare >= 2,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Madonna,
      () =>
        this.attackingTurn &&
        !this.bot.hasInMonstersZone(Madonna) &&
        this.spare >= 2 &&
        (this.enemy.getMonsters().some((c) => c.getDefensePower() >= 2000) ||
          this.enemy.lifePoints <= 1400),
    );
    this.support(Maiden, Diffusion, Reincarnation);
  }

  get established() {
    return this.bot
      .getMonsters()
      .some((c) => c.isCode(Diva, Noble, Holly, Foxglove, Madonna));
  }

  get spare() {
    return this.bot
      .getMonsters()
      .filter((c) => c.isFaceup() && c.id !== Lycoris).length;
  }

  redraw() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return this.botDuel.player === 0 || !this.bot.hasInMonstersZone(Lycoris);
    }
    return (
      this.botDuel.player === 1 &&
      this.enemy.hand.length > 0 &&
      (this.bot.hasInMonstersZone(Lycoris) ||
        (this.enemy.hand.length >= 2 &&
          (this.bot.hasInHand(Droll) || this.enemy.hand.length <= 3)))
    );
  }

  onSelectYesNo(desc) {
    return desc === stringId(Stage, 0) || super.onSelectYesNo(desc);
  }

  onSelectOption(options) {
    const f = options.indexOf(stringId(Diffusion, 2));
    return f >= 0 ? f : super.onSelectOption(options);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (
        (this.actor === Noble ||
          this.actor === Drumatis ||
          this.actor === Maiden) &&
        cards.some((c) => c.controller === 1)
      ) {
        return orderBy(
          cards,
          down((c) => c.controller === 1),
          down((c) => c.attack),
        ).slice(0, min);
      }
      if (cards.every((c) => c.location === CardLocation.Deck)) {
        if (this.actor === Stage) {
          return prefer(
            cards,
            min,
            !this.has(Candina) ? Candina : !this.has(Lycoris) ? Lycoris : Aqua,
            Lilybell,
          );
        }
        if (this.actor === Candina || this.actor === Drumatis) {
          return prefer(
            cards,
            min,
            !this.has(Stage)
              ? Stage
              : !this.has(Lycoris)
                ? Lycoris
                : !this.has(Reincarnation)
                  ? Reincarnation
                  : Festival,
            Festival,
            Corobane,
            Lilybell,
          );
        }
      }
      if (this.actor === Lycoris) {
        return prefer(cards, min, Candina, Lilybell, Nightshade);
      }
      if (this.actor === Reincarnation || this.actor === Noble) {
        return prefer(cards, min, Lycoris, Noble, Madonna, Diva);
      }
      if (this.actor === Lilybell) {
        return prefer(cards, min, Corobane, Candina);
      }
      if (this.actor === Foxglove) {
        return prefer(cards, min, Diva, Noble, Holly);
      }
      if (this.actor === Maiden) {
        return prefer(cards, min, 55144522, Festival);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default BlueAngelExecutor;
