// How to play TCG Ranked Light and Darkness Ritual.
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { down, orderBy } from "../lists.js";
import { BrandedDracotailNguyenExecutor } from "./branded-dracotail-nguyen.js";
const Skull = 24088928;
const Mystic = 50073633;
const Griffoh = 97462632;
const Chaos = 98684220;
const Magician = 44001993;
const Soldier = 70405001;
const Ritual = 33599853;
const Mind = 24749710;
const Records = 24461358;
const Sword = 77456448;
const Sloth = 98476659;
const WhiteDragon = 73819701;
const Ecclesia = 55273560;
const Cartesia = 95515789;
const DogmaDragon = 76666602;
const Nadir = 1984618;
const Fallen = 30271097;
const Harmonia = 70088809;

export class RankedLightDarknessExecutor extends BrandedDracotailNguyenExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Chaos, () =>
      this.dynamicCard.location === CardLocation.Hand
        ? !this.bot.hasInSpellZone(Mind)
        : this.enemy.getFieldCount() >= 2,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Griffoh,
      () =>
        !this.bot.hasInSpellZone(Mind) ||
        (this.enemy.battlingMonster != null &&
          this.enemy.battlingMonster.attack >= this.bot.lifePoints),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Mind,
      () =>
        this.activateDescription !== stringId(Mind, 1) ||
        (this.botDuel.lastChainPlayer === 1 &&
          (this.bot.hasInHand(Magician) || this.bot.hasInHand(Soldier))),
    );
    this.addExecutor(ExecutorType.Activate, Skull);
    this.addExecutor(ExecutorType.Activate, Records);
    this.addExecutor(ExecutorType.Activate, Ritual);
    this.addExecutor(ExecutorType.Activate, Magician);
    this.addExecutor(ExecutorType.Activate, Soldier);
    this.addExecutor(ExecutorType.Summon, Mystic);
    this.addExecutor(ExecutorType.Activate, Mystic);
    this.addExecutor(ExecutorType.Activate, WhiteDragon);
    this.addExecutor(ExecutorType.Activate, Nadir);
    this.addExecutor(
      ExecutorType.Activate,
      Sloth,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Sword,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Harmonia,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Chaos,
      () =>
        this.enemy.getFieldCount() >= 2 ||
        this.bot.hasInGraveyard(Magician) ||
        this.bot.hasInGraveyard(Soldier),
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      Mind,
      () => !this.bot.hasInSpellZone(Mind),
    );
  }

  onSelectOption(options) {
    const setMind = options.indexOf(stringId(Griffoh, 2));
    if (setMind >= 0 && !this.bot.hasInSpellZone(Mind)) {
      return setMind;
    }
    return super.onSelectOption(options);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    const effect = this.botDuel.currentChain.at(-1);
    if (
      effect?.controller !== 0 ||
      min > 1 ||
      max !== 1 ||
      cards.length === 0 ||
      cards.some((c) => c == null)
    ) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const own = cards.every((c) => c.controller === 0);
    const deck = own && cards.every((c) => c.location === CardLocation.Deck);
    const grave = own && cards.every((c) => c.location === CardLocation.Grave);
    let priority = null;
    if (effect.id === Mind && deck) {
      priority = [
        this.bot.hasInHand(Skull) ? Magician : Skull,
        Soldier,
        Griffoh,
      ];
    } else if (
      effect.id === Mind &&
      own &&
      cards.every((c) => c.location === CardLocation.Hand)
    ) {
      priority = [Skull, this.bot.hasInHand(Skull) ? Ritual : Chaos, Sword];
    } else if (effect.id === Skull && deck) {
      priority = [Ritual, Magician, Soldier];
    } else if (effect.id === Records && deck) {
      priority = [
        Ritual,
        this.bot.hasInSpellZone(Mind) ? Skull : Griffoh,
        Chaos,
      ];
    } else if (effect.id === Griffoh || (effect.id === Chaos && deck)) {
      priority = [Mind];
    } else if (effect.id === Ritual && grave) {
      priority = [Griffoh, Skull, Magician, Soldier];
    } else if (effect.id === Magician && grave) {
      priority = [Ritual, Records, Fallen, Nadir];
    } else if ((effect.id === Ritual || effect.id === Mystic) && own) {
      priority = [Magician, Soldier];
    } else if (effect.id === WhiteDragon && deck) {
      priority = [Ecclesia, Cartesia];
    } else if (
      effect.id === Nadir &&
      own &&
      cards.every((c) => c.location === CardLocation.Extra)
    ) {
      priority = [DogmaDragon];
    } else if (
      (effect.id === Magician || effect.id === Soldier) &&
      cards.some((c) => c.controller === 1)
    ) {
      return [
        orderBy(
          cards.filter((c) => c.controller === 1),
          down((c) => c.attack),
        )[0],
      ];
    }
    if (priority != null) {
      for (const id of priority) {
        const pick = cards.find((c) => c.id === id);
        if (pick != null) {
          return [pick];
        }
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default RankedLightDarknessExecutor;
