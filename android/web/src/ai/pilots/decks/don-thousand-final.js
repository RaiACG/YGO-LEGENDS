// How to play Don Thousand (Final Form) - Numeronius Numeronia.
import { Charity } from "./gx-zvillain.js";
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { orderBy, up } from "../lists.js";
import { GxZVillainExecutor } from "./gx-zvillain.js";
const Contract = 56673480;
const C1000 = 89477759;
const Imaginary = 15862758;
const RankUp = 94220427;
const Construction = 62623659;
const Gainer = 26556950;
const Draglubion = 28400508;
const Numeron = 57314798;
const Hope = 63767246;
const SevenSins = 62541668;
const DarkHole = 53129443;
const Imsety = 84941194;
const Sarcophagus = 16528181;
const Hapi = 47330808;
const Protection = 74725513;
const Blessing = 11335209;
const Astral = 64591429;
const Alpha = 73304257;

export class DonThousandFinalExecutor extends GxZVillainExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Imaginary, () => {
      // A negated attack still counts as having targeted iC1000. Let an ordinary attack resolve.
      if (this.dynamicCard.location === CardLocation.MonsterZone) {
        return (
          this.enemy.battlingMonster != null &&
          this.enemy.battlingMonster.attack >= this.dynamicCard.attack
        );
      }
      this.ai.selectCard(C1000);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, C1000, () => this.ascend());
    this.addExecutor(ExecutorType.Activate, RankUp, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        return true;
      }
      if (!this.bot.hasInMonstersZone(Gainer) || !this.bot.hasInExtra(C1000)) {
        return false;
      }
      this.ai.selectCard(Gainer);
      this.ai.selectNextCard(C1000);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      DarkHole,
      () =>
        (this.readyToRise() && !this.bot.hasInExtra(C1000)) ||
        (this.bot.getMonsterCount() === 0 && this.enemy.getMonsterCount() > 1),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Contract,
      () => !this.bot.hasInSpellZone(Contract) && this.bot.deck.length >= 4,
    );
    this.addExecutor(ExecutorType.Activate, Construction, () => {
      if (
        this.has(RankUp) ||
        this.bot.hasInGraveyard(RankUp) ||
        this.has(Imaginary)
      ) {
        return false;
      }
      const cost = orderBy(
        this.bot.hand.filter((c) => c !== this.dynamicCard),
        up((a) => this.value(a)),
      )[0];
      if (cost == null) {
        return false;
      }
      this.ai.selectCard(cost);
      this.ai.selectNextCard(RankUp);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Imsety, () => {
      if (this.dynamicCard.location === CardLocation.MonsterZone) {
        return this.aimAtMonster();
      }
      const cost = orderBy(
        this.bot.hand.filter((c) => c !== this.dynamicCard),
        up((a) => this.value(a)),
      )[0];
      if (cost == null || this.bodies(8) >= 2 || this.has(Imaginary)) {
        return false;
      }
      this.ai.selectCard(cost);
      this.ai.selectYesNo(true);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Sarcophagus, () => this.mill());
    this.addExecutor(ExecutorType.SpSummon, Alpha);
    for (const id of [Imsety, Hapi, Blessing, Protection]) {
      this.addExecutor(ExecutorType.SpSummon, id);
    }
    this.addExecutor(ExecutorType.Activate, Hapi);
    this.addExecutor(ExecutorType.Activate, Protection);
    this.addExecutor(
      ExecutorType.Activate,
      Blessing,
      () => this.bot.deck.length >= 5,
    );
    this.addExecutor(ExecutorType.Activate, Astral, () => {
      if (this.bodies(8) !== 1 || !this.bot.hasInExtra(Draglubion)) {
        return false;
      }
      this.ai.selectCard(Draglubion);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      Draglubion,
      () => !this.has(Imaginary) && !this.has(C1000),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Gainer,
      () => this.has(RankUp) || this.bot.hasInGraveyard(RankUp),
    );
    this.addExecutor(ExecutorType.Activate, Gainer, () =>
      this.enemy
        .getMonsters()
        .some((c) => c.isFaceup() && c.defense <= this.dynamicCard.defense),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      SevenSins,
      () => !this.has(RankUp) && this.bot.hasInMonstersZone(Gainer),
    );
    this.addExecutor(
      ExecutorType.Activate,
      SevenSins,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Draglubion, () => {
      if (
        !this.attackingTurn ||
        this.has(RankUp) ||
        this.has(Imaginary) ||
        this.has(C1000)
      ) {
        return false;
      }
      this.ai.selectCard(Hapi, Imsety, Alpha, Astral);
      this.ai.selectNextCard(Numeron);
      this.ai.selectThirdCard(Hope);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Numeron,
      () => this.dynamicCard.location === CardLocation.MonsterZone,
    );
    this.support();
  }

  readyToRise() {
    return this.bot.hasInMonstersZone(C1000) && this.bot.hasInExtra(Imaginary);
  }

  ascend() {
    if (
      !this.readyToRise() ||
      this.botDuel.currentChain.some((c) => c.id === C1000)
    ) {
      return false;
    }
    // A second C1000 would be the last event and miss the optional "when destroyed" trigger.
    // Omega offers iC1000 directly as the replacement. It can win without an attached material.
    this.ai.selectCard(Hapi, Imsety, Astral, Alpha, Draglubion, Gainer);
    this.ai.selectNextCard(this.dynamicCard);
    this.ai.selectThirdCard(Imaginary);
    return true;
  }

  onSelectYesNo(desc) {
    if (desc === stringId(C1000, 0) && this.readyToRise()) {
      return false;
    }
    return super.onSelectYesNo(desc);
  }

  value(c) {
    if (c.isCode(Hapi, Protection, Blessing)) {
      return 0;
    }
    if (
      c.isCode(Sarcophagus) &&
      (this.bot.hasInSpellZone(Sarcophagus) || this.bot.hasInHand(Imsety))
    ) {
      return 1;
    }
    if (
      c.isCode(RankUp) &&
      !this.bot.hasInGraveyard(RankUp) &&
      !this.bot.hasInMonstersZone(Gainer)
    ) {
      return 2;
    }
    if (
      c.isCode(Construction) &&
      (this.has(RankUp) || this.bot.hasInGraveyard(RankUp))
    ) {
      return 3;
    }
    if (c.isCode(Construction, RankUp, Imsety, Sarcophagus, Astral)) {
      return 8;
    }
    return 4;
  }

  mill() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return !this.bot.hasInSpellZone(Sarcophagus);
    }
    if (this.activateDescription === stringId(Sarcophagus, 1)) {
      return this.enemy.battlingMonster != null;
    }
    const names = [Imsety, Hapi, Blessing, Protection];
    const available = names.filter(
      (id) => this.bot.hasInGraveyard(id) && !this.bot.hasInMonstersZone(id),
    ).length;
    if (
      this.bodies(8) + available >= 2 ||
      this.has(C1000) ||
      this.has(Imaginary) ||
      this.has(Draglubion) ||
      this.has(Gainer)
    ) {
      return false;
    }
    const cost = orderBy(
      this.bot.hand,
      up((a) => this.value(a)),
    )[0];
    if (
      cost == null ||
      (cost.id === Astral && this.bodies(8) + available === 1)
    ) {
      return false;
    }
    const choice = names.find(
      (id) =>
        !this.bot.hasInGraveyard(id) &&
        !this.bot.hasInMonstersZone(id) &&
        cost.id !== id &&
        !this.bot.hasInHand(id),
    );
    if (choice === 0) {
      return false;
    }
    this.ai.selectCard(cost);
    this.ai.selectNextCard(choice);
    return true;
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (
      this.actor === Charity &&
      min === 2 &&
      cards.length >= min &&
      cards.every((c) => c.location === CardLocation.Hand)
    ) {
      return orderBy(
        cards,
        up((a) => this.value(a)),
      ).slice(0, min);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default DonThousandFinalExecutor;
