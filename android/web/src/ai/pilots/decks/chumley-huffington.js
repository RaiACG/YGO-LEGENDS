// How to play Chumley Huffington - Master of Oz.
import {
  CardLocation,
  CardRace,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, sum, up } from "../lists.js";
const Big = 42129512;
const Kangaroo = 78613627;
const Mole = 71228611;
const Des = 69579761;
const Sea = 87685879;
const Otter = 71759912;
const Swamp = 79109599;
const Poly = 24094653;
const Deploy = 6498706;
const Conscript = 17194258;
const Plant = 22829942;
const Wild = 61166988;
const Sunrise = 42502956;
const Oz = 27134689;
const Koalo = 7243511;

export class ChumleyHuffingtonExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Des);
    this.addExecutor(ExecutorType.Activate, Kangaroo);
    this.addExecutor(
      ExecutorType.Activate,
      55144522,
      () => this.bot.deck.length > 2,
    );
    this.addExecutor(
      ExecutorType.Activate,
      79571449,
      () => this.bot.deck.length > 3,
    );
    this.addExecutor(
      ExecutorType.Activate,
      18144506,
      () => this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      12580477,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Summon, Mole);
    this.addExecutor(ExecutorType.Activate, Mole, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        this.ai.selectCard(Big, Sea, Des);
      } else {
        this.ai.selectCard(
          !this.ready(Kangaroo) ? Kangaroo : Des,
          Kangaroo,
          Sea,
        );
      }
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Deploy, () => this.findMaterial());
    this.addExecutor(ExecutorType.Activate, Conscript, () =>
      this.findMaterial(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Swamp,
      () =>
        !this.bot.hasInHand(Poly) &&
        ((this.ready(Big) && this.ready(Kangaroo)) ||
          this.bot.hand.filter((c) => c.id === Swamp).length > 1 ||
          (!this.bot.hasInHand(Plant) && !this.bot.hasInSpellZone(Plant))),
    );
    this.addExecutor(ExecutorType.Activate, Plant, () => this.recycle());
    this.addExecutor(ExecutorType.Activate, Poly, () => {
      const oz = this.ozPair;
      this.ai.selectCard(oz ? Oz : Koalo, Oz);
      this.ai.selectMaterials(
        oz ? [Big, Kangaroo, Swamp] : [Sea, Otter, Swamp],
      );
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Sunrise, () => {
      this.ai.selectCard(Oz, Koalo, Big, Mole, Kangaroo, Otter, Sea);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Koalo, () => {
      const target = this.threat ?? this.enemy.getMonsters()[0];
      if (
        target == null ||
        this.bot.hand.every(
          (c) => !c.isCode(Des, Sea, Otter, Mole, Kangaroo, Big),
        )
      ) {
        return false;
      }
      this.ai.selectCard(Des, Sea, Otter, Mole, Kangaroo, Big);
      this.ai.selectNextCard(target);
      return true;
    });
    this.addExecutor(
      ExecutorType.Summon,
      Sea,
      () => this.threat != null && this.bot.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Sea, () => {
      if (this.threat == null || this.threat.attack <= 0) {
        return false;
      }
      this.ai.selectCard(this.threat);
      return true;
    });
    this.addExecutor(
      ExecutorType.Summon,
      Otter,
      () => this.bot.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Otter, () => {
      this.ai.selectCard(Oz, Big, Koalo, Kangaroo);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Wild, () => this.finish());
    this.addExecutor(ExecutorType.MonsterSet, Des);
    this.addExecutor(ExecutorType.Summon, Kangaroo);
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  ready(id) {
    return this.bot.hasInHand(id) || this.bot.hasInMonstersZone(id);
  }

  get ozPair() {
    return (
      (this.ready(Big) && this.ready(Kangaroo)) ||
      (this.ready(Swamp) && (this.ready(Big) || this.ready(Kangaroo)))
    );
  }

  get threat() {
    return orderBy(
      this.enemy.getMonsters().filter((c) => c.isFaceup() && c.isAttack()),
      down((c) => c.attack),
    )[0];
  }

  findMaterial() {
    // Deployment goes first because Conscription blocks summoning the card it finds.
    if (this.ozPair && this.dynamicCard.id === Conscript) {
      return false;
    }
    this.ai.selectCard(Oz, Koalo);
    this.ai.selectNextCard(
      this.ready(Big) && !this.ready(Kangaroo) ? Kangaroo : Big,
      Kangaroo,
      Otter,
      Sea,
    );
    return true;
  }

  recycle() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return this.bot.getFieldSpellCard() == null;
    }
    if (this.activateDescription === stringId(Plant, 1)) {
      this.ai.selectCard(Big, Kangaroo, Swamp);
      return true;
    }
    if (this.bot.hasInHand(Poly)) {
      return false;
    }
    const cost = orderBy(
      this.bot.hand,
      down((c) => this.bot.hand.filter((x) => x.id === c.id).length > 1),
      up((c) => c.isCode(Kangaroo, Big, Swamp)),
    )[0];
    if (
      cost == null ||
      (this.bot.hand.length === 1 && cost.isCode(Big, Kangaroo, Swamp))
    ) {
      return false;
    }
    this.ai.selectCard(cost);
    this.ai.selectNextCard(Poly);
    return true;
  }

  finish() {
    if (this.botDuel.turn === 1 || this.botDuel.phase !== DuelPhase.Main1) {
      return false;
    }
    const attackers = this.bot
      .getMonsters()
      .filter((c) => c.isFaceup() && c.isAttack() && c.hasRace(CardRace.Beast));
    const target = orderBy(
      attackers,
      down((c) => c.defense),
    )[0];
    if (target == null || this.enemy.getMonsters().some((c) => c.isDefense())) {
      return false;
    }
    const damage =
      sum(attackers, (c) => c.attack) -
      sum(this.enemy.getMonsters(), (c) => c.attack);
    if (
      damage >= this.enemy.lifePoints ||
      damage + target.defense < this.enemy.lifePoints
    ) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (hint === 501 && min === 2) {
      return orderBy(
        cards,
        down((c) => c.isCode(Des, Sea, Otter)),
        up((c) => c.isCode(Big, Kangaroo, Poly, Deploy)),
      ).slice(0, min);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default ChumleyHuffingtonExecutor;
