// What several deck plans share.
import { Reborn } from "./gx-zvillain.js";
import { SoulCharge } from "./gx-zvillain.js";
import { CardLocation, CardType, ExecutorType } from "../constants.js";
import { down, orderBy } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
export const Prison = 71089030;
export const Mausoleum = 80921533;

export class DarkSignerExecutor extends GxZVillainExecutor {
  immortal = 0;
  theme = 0;
  fields = null;
  constructor(ai, duel, boss, themeField) {
    super(ai, duel, boss, themeField);

    this.immortal = boss;
    this.theme = themeField;
    this.fields = [Prison, Mausoleum, this.theme];
    this.addExecutor(ExecutorType.Activate, 73628505, () => {
      if (this.hasField()) {
        return false;
      }
      this.ai.selectCard(
        this.bot.hasInHand(this.immortal) && this.bot.lifePoints > 2500
          ? Mausoleum
          : this.theme,
        Prison,
        this.theme,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Mausoleum, () => {
      if (this.dynamicCard.location === CardLocation.Hand) {
        return (
          !this.hasField() ||
          (this.bot.hasInHand(this.immortal) &&
            this.bot.lifePoints > 2500 &&
            !this.bot.hasInMonstersZone(this.immortal))
        );
      }
      if (
        !this.bot.hasInHand(this.immortal) ||
        this.bot.lifePoints <= 2000 ||
        this.bot.hasInMonstersZone(this.immortal)
      ) {
        return false;
      }
      this.ai.selectNumber(2000);
      this.ai.selectCard(this.immortal);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Prison, () => {
      if (this.dynamicCard.location !== CardLocation.Hand) {
        return true;
      }
      if (this.hasField()) {
        return false;
      }
      const target = orderBy(
        this.enemy
          .getMonsters()
          .filter((c) => c.isFaceup() && c.hasType(CardType.Effect)),
        down((c) => c.attack),
      )[0];
      this.ai.selectYesNo(target != null);
      if (target != null) {
        this.ai.selectCard(target);
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, 81439173, () => {
      if (
        this.bot.hasInGraveyard(this.immortal) ||
        this.bot.hasInMonstersZone(this.immortal) ||
        !this.hasField() ||
        !this.bot.hand.some((c) => c.isCode(Reborn, SoulCharge))
      ) {
        return false;
      }
      this.ai.selectCard(this.immortal);
      return true;
    });
    this.addExecutor(
      ExecutorType.Summon,
      this.immortal,
      () =>
        this.hasField() &&
        this.bot
          .getMonsters()
          .filter(
            (c) =>
              c.attack < 2000 &&
              !c.hasType(CardType.Synchro) &&
              !c.hasType(CardType.Xyz),
          ).length >= 2,
    );
  }

  hasField() {
    return this.fields.some((id) => this.bot.hasInSpellZone(id, true, true));
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (
      min === 1 &&
      this.actor === Reborn &&
      cards.length > 0 &&
      cards.every((c) => c.location === CardLocation.Grave)
    ) {
      const boss = cards.find((c) => c.id === this.immortal);
      if (this.hasField() && boss != null) {
        return [boss];
      }
      const alternative = orderBy(
        cards.filter((c) => c.id !== this.immortal),
        down((c) => c.attack),
      )[0];
      if (alternative != null) {
        return [alternative];
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}
