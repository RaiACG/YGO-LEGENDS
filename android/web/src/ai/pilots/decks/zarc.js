// How to play Z-ARC - Supreme King.
import { firstChoice } from "./anime-duelist.js";
import {
  CardLocation,
  CardType,
  DuelPhase,
  ExecutorType,
  Zones,
} from "../constants.js";
import { down, orderBy } from "../lists.js";
import { AnimeDuelistExecutor } from "./anime-duelist.js";
const Zarc = 13331639;
const Magician = 14513273;
const Zero = 96227613;
const Infinity = 22211622;
const Darkwurm = 69610326;
const Lightwurm = 41908872;
const OddEyes = 16178681;
const SupremeEyes = 96733134;
const Soul = 92428405;
const Celestial = 76840111;
const Trick = 80101899;
const Wings = 82190203;
const Joker = 40318957;
const Astrograph = 76794549;

export class ZArcExecutor extends AnimeDuelistExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Celestial,
      () => this.enemy.getFieldCount() > 0 || this.botDuel.player === 0,
    );
    this.addExecutor(ExecutorType.Activate, Soul, () => this.soulWindow());
    this.addExecutor(ExecutorType.Activate, Trick, () => {
      if (this.have(Soul) || this.botDuel.player !== 1) {
        return false;
      }
      this.ai.selectCard(Soul);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Zarc);
    for (const id of [41620959, 81439173]) {
      this.addExecutor(ExecutorType.Activate, id, () => {
        if (
          this.bot.getMonsterCount() !== 0 ||
          this.bot.hasInGraveyard(Darkwurm)
        ) {
          return false;
        }
        this.ai.selectCard(Darkwurm);
        return true;
      });
    }
    this.addExecutor(ExecutorType.Activate, Wings);
    this.addExecutor(
      ExecutorType.Activate,
      Darkwurm,
      () => this.dynamicCard.location !== CardLocation.Hand,
    );
    this.addExecutor(ExecutorType.Summon, Joker);
    this.addExecutor(ExecutorType.Activate, Joker);
    this.addExecutor(ExecutorType.Summon, Darkwurm);
    this.addExecutor(
      ExecutorType.Activate,
      Magician,
      () => !this.inHand || this.have(Zero) || !this.have(Infinity),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Zero,
      () => !this.inHand || !this.scale(Zero, Magician),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Infinity,
      () => !this.inHand || !this.scale(Infinity, Lightwurm),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Lightwurm,
      () => !this.inHand || !this.scale(Infinity, Lightwurm),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Astrograph,
      () => this.activateDescription !== 1160,
    );
    this.addExecutor(ExecutorType.Activate, SupremeEyes);
    this.addExecutor(ExecutorType.Activate, OddEyes);
    this.addExecutor(
      ExecutorType.SpSummon,
      () =>
        this.dynamicCard.location === CardLocation.SpellZone &&
        this.dynamicCard.hasType(CardType.Pendulum),
    );
    for (const id of [
      43387895, 42160203, 70771599, 82044279, 16195942, 41209827,
    ]) {
      this.addExecutor(
        ExecutorType.Activate,
        id,
        () => this.enemy.getMonsterCount() > 0,
      );
    }
    for (const id of [Celestial, Soul, Trick]) {
      this.addExecutor(ExecutorType.SpellSet, id, () => {
        this.ai.selectPlace(Zones.z1 | Zones.z2 | Zones.z3);
        return true;
      });
    }
    this.finishPlays();
  }

  get inHand() {
    return this.dynamicCard.location === CardLocation.Hand;
  }

  scale(...ids) {
    return this.bot.getSpells().some((c) => c.isFaceup() && c.isCode(ids));
  }

  soulWindow() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return (
        this.responding &&
        this.bot.getMonsterCount() < 4 &&
        this.bot.getMonsters().some((c) => c.id === Zarc && c.isDisabled())
      );
    }
    if (this.bot.hasInMonstersZone(Zarc) || this.bot.lifePoints < 2) {
      return false;
    }
    // Use a threatened copy before removal. Otherwise wait until they commit a monster.
    if (
      this.responding &&
      (this.util.isChainTarget(this.dynamicCard) ||
        this.botDuel.currentChain.at(-1).isCode(18144506, 19613556, 42703248))
    ) {
      return true;
    }
    return this.botDuel.player === 0
      ? this.botDuel.phase === DuelPhase.Main1
      : this.enemy.getMonsterCount() > 0 ||
          this.botDuel.phase === DuelPhase.End;
  }

  onSelectPendulumSummon(cards, max) {
    return orderBy(
      cards,
      down((c) => c.id === Magician),
      down((c) => c.attack),
    ).slice(0, max);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (
      min > 0 &&
      cards.length > 0 &&
      cards.every((c) => c != null && c.location === CardLocation.Deck)
    ) {
      if (this.actor === Trick) {
        return firstChoice(cards, min, Soul);
      }
      if (this.actor === Darkwurm) {
        return firstChoice(
          cards,
          min,
          this.have(Magician) ? Zero : Magician,
          Infinity,
        );
      }
      return firstChoice(
        cards,
        min,
        this.have(Magician) ? Celestial : Magician,
        Zero,
        Darkwurm,
        Lightwurm,
        Wings,
      );
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default ZArcExecutor;
