// How to play Shay Obsidian - Raidraptor.
import { prefer } from "./gx-zvillain.js";
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { orderBy, up } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Last = 97219708;
const Skip = 58988903;
const Rise = 38044854;
const Claw = 13486638;
const Noir = 99707692;
const Bloom = 25191307;
const Strangle = 87321742;
const Tribute = 83236601;
const Mimicry = 96345188;
const Pain = 46589034;
const Singing = 31314549;
const Vanishing = 53251824;
const Ultimate = 86221741;
const Satellite = 23603403;
const Force = 73347079;
const Revolution = 81927732;
const Falcon = 73887236;
const Brave = 8617563;
const Rebellion = 71222868;
const Raider = 28781003;

export class ShayObsidianExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Claw, () => this.opposingChain);
    this.addExecutor(
      ExecutorType.Activate,
      Ultimate,
      () => this.enemy.getFieldCount() > 0 && !this.dynamicCard.isDisabled(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Rebellion,
      () => this.enemy.getFieldCount() > 0 && !this.dynamicCard.isDisabled(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Satellite,
      () => !this.dynamicCard.isDisabled() && this.enemy.getFieldCount() > 0,
    );
    // Last Strix gives up damage for the turn. Use it to skip from Rank 8 to Ultimate Falcon.
    this.addExecutor(
      ExecutorType.Summon,
      Last,
      () => this.has(Skip) && !this.bot.hasInMonstersZone(Ultimate),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Last,
      () =>
        this.dynamicCard.location === CardLocation.MonsterZone &&
        this.has(Skip),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Skip,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.bot.hasInMonstersZone(Satellite) ||
        this.bot.hasInMonstersZone(Revolution) ||
        this.bot.hasInMonstersZone(Force),
    );
    this.addExecutor(ExecutorType.Activate, Bloom);
    this.addExecutor(ExecutorType.Summon, Vanishing);
    this.addExecutor(ExecutorType.Activate, Vanishing);
    this.addExecutor(ExecutorType.Summon, Tribute);
    this.addExecutor(ExecutorType.Activate, Tribute);
    this.addExecutor(ExecutorType.Summon, Noir);
    this.addExecutor(
      ExecutorType.Activate,
      Noir,
      () => this.dynamicCard.location === CardLocation.MonsterZone,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Mimicry,
      () => this.dynamicCard.location === CardLocation.Grave,
    );
    this.addExecutor(ExecutorType.Activate, Strangle);
    this.addExecutor(ExecutorType.SpSummon, Singing);
    this.addExecutor(
      ExecutorType.Activate,
      Pain,
      () => this.bot.lifePoints > 2000 && this.bodies(4) % 2 === 1,
    );
    for (const id of [Mimicry, Strangle, Singing, Bloom]) {
      this.addExecutor(ExecutorType.Summon, id, () => this.bodies(4) === 1);
    }
    this.addExecutor(
      ExecutorType.SpSummon,
      Raider,
      () => !this.has(Skip) && !this.bot.hasInMonstersZone(Brave),
    );
    this.addExecutor(ExecutorType.Activate, Raider);
    this.addExecutor(
      ExecutorType.Activate,
      Brave,
      () => this.activateDescription === stringId(Brave, 1) || this.has(Rise),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Falcon,
      () => this.enemy.getMonsterCount() >= 2 && !this.has(Skip),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Falcon,
      () => this.attackingTurn && this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.SpSummon, Force);
    this.addExecutor(ExecutorType.Activate, Force);
    this.addExecutor(
      ExecutorType.Activate,
      Revolution,
      () =>
        this.enemy.getMonsterCount() > 0 &&
        (this.activateDescription !== stringId(Revolution, 0) ||
          (this.enemy.getMonsterCount() >= 2 && this.attackingTurn)),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Rise,
      () =>
        !this.bot.hasInMonstersZone(Ultimate) &&
        (!this.opposingChain || this.enemy.getFieldCount() > 0),
    );
    this.support(Claw, Rise);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 0 && cards.length >= min && cards.every((c) => c != null)) {
      if (this.actor === Last) {
        return prefer(cards, min, Satellite);
      }
      if (
        this.actor === Skip &&
        cards.every((c) => c.location !== CardLocation.Grave)
      ) {
        return prefer(cards, min, Ultimate, Satellite, Revolution, Force);
      }
      if (
        this.actor === Rise &&
        cards.every((c) => c.location === CardLocation.Extra)
      ) {
        return prefer(cards, min, Rebellion, Ultimate, Satellite);
      }
      if (
        this.actor === Raider &&
        cards.every((c) => c.location === CardLocation.Extra)
      ) {
        return prefer(cards, min, Brave);
      }
      if (
        this.actor === Pain &&
        cards.every((c) => c.location === CardLocation.MonsterZone)
      ) {
        return orderBy(
          cards,
          up((c) => c.attack),
        ).slice(0, min);
      }
      if (this.actor === Bloom || this.actor === Vanishing) {
        return prefer(cards, min, Tribute, Noir, Vanishing, Strangle);
      }
      if (cards.every((c) => c.location === CardLocation.Deck)) {
        if (this.actor === Tribute) {
          return prefer(cards, min, Mimicry, Bloom);
        }
        if (this.actor === Force || this.actor === Mimicry) {
          return prefer(
            cards,
            min,
            this.has(Strangle) ? Singing : Strangle,
            Singing,
            Bloom,
          );
        }
        if (this.actor === Noir) {
          return prefer(cards, min, this.has(Skip) ? Last : Pain, Pain);
        }
        if (this.actor === Brave) {
          return prefer(cards, min, this.has(Skip) ? Rise : Skip, Claw);
        }
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default ShayObsidianExecutor;
