// How to play Yuya - Odd-Eyes.
import {
  CardLocation,
  CardType,
  ExecutorType,
  Zones,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, sum, up } from "../lists.js";
const Starfrost = 48171151;
const Horoscope = 1186447;
const Monkey = 17330916;
const Joker = 40318957;
const Four = 75787708;
const Arc = 14105623;
const Revolution = 16306932;
const Persona = 21250202;
const Butler = 56677752;
const Valet = 82661461;
const Dissolver = 46136942;
const Iris = 27813661;
const Strike = 82768499;
const Fusion = 48144509;
const Override = 58083496;
const Absolute = 16691074;
const Vortex = 53262004;
const Beyond = 22125101;
const Exceed = 92812851;
const Venom = 27118421;
const Rebellion = 30095833;
const Overlord = 98452268;
const DarkRebellion = 90091224;
const Ash = 14558127;
const Imperm = 10045474;
const Droll = 94145021;
const Duster = 18144506;
function pick(cards, n, ...order) {
  return orderBy(
    cards,
    up((c) => {
      const i = order.indexOf(c.id);
      return i < 0 ? order.length : i;
    }),
  ).slice(0, n);
}

export class YuyaOddEyesExecutor extends DefaultExecutor {
  usedSearch = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Ash, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Imperm,
      () => this.theirLink && this.defaultInfiniteImpermanence(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Droll,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Duster,
      () => this.enemy.getSpellCountWithoutField() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Vortex,
      () => this.theirLink || this.botDuel.currentChain.length === 0,
    );
    this.addExecutor(ExecutorType.Activate, Persona, () =>
      this.personaEffect(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Override,
      () => this.theirLink || this.hasPop,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Absolute,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.botDuel.player === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Venom,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Rebellion,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      DarkRebellion,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Beyond);
    this.addExecutor(ExecutorType.Activate, Exceed);
    // An empty board gives Odd-Eyes Fusion access to both materials in the Extra Deck.
    this.addExecutor(
      ExecutorType.Activate,
      Fusion,
      () =>
        this.enemy.getMonsterCount() >= 2 && this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(ExecutorType.Summon, Joker);
    this.addExecutor(ExecutorType.Activate, Joker, () => this.inMonsterZone);
    this.addExecutor(
      ExecutorType.Activate,
      Iris,
      () => this.dynamicCard.location === CardLocation.Hand,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Horoscope,
      () =>
        this.dynamicCard.location === CardLocation.Hand &&
        !this.placeScale &&
        this.bot.hand.some(
          (c) =>
            c.isCode(Butler, Dissolver, Valet) ||
            this.bot.hand.filter((x) => x.id === c.id).length > 1,
        ),
    );
    this.addExecutor(ExecutorType.Activate, Strike);
    this.addExecutor(
      ExecutorType.Activate,
      Revolution,
      () =>
        this.inScale ||
        (this.bot.lifePoints > 500 && !this.inMonsterZone && !this.placeScale),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Arc,
      () => this.inScale || !this.high,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Monkey,
      () => this.inScale || (!this.low && this.placeScale),
    );
    this.addExecutor(ExecutorType.Activate, Joker, () => !this.high);
    this.addExecutor(ExecutorType.Activate, Four, () =>
      this.inScale
        ? !this.usedSearch && (this.arcLive || !this.bot.hasInHand(Monkey))
        : this.dynamicCard.location !== CardLocation.Hand ||
          (!this.low && (this.arcLive || !this.bot.hasInHand(Horoscope))),
    );
    this.addExecutor(ExecutorType.Activate, Horoscope, () =>
      this.horoscopeEffect(),
    );
    this.addExecutor(ExecutorType.Activate, Starfrost, () =>
      this.starfrostEffect(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Iris,
      () =>
        this.hasPop ||
        (this.arcLive &&
          this.bot.hasInSpellZone(Horoscope) &&
          this.bot.getMonsterCount() === 0 &&
          !this.bot.hand.some((c) => c.hasType(CardType.Pendulum))),
    );
    this.addExecutor(ExecutorType.Summon, Valet);
    this.addExecutor(
      ExecutorType.Activate,
      Valet,
      () => this.inMonsterZone || !this.high,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Dissolver,
      () => this.inMonsterZone || this.inScale || !this.placeScale || !this.low,
    );
    this.addExecutor(ExecutorType.Activate, Butler, () =>
      this.placeScale ? !this.low : this.hasPop,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      () => this.inScale && this.dynamicCard.hasType(CardType.Pendulum),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Fusion,
      () =>
        !this.bot.hasInMonstersZone(Vortex) &&
        !this.bot.getMonsters().some((c) => c.id === Four && c.attack > 3000),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Absolute,
      () =>
        !this.bot.hasInMonstersZone(Vortex) &&
        (this.botDuel.turn === 1 ||
          !this.bot
            .getMonsters()
            .some((c) => c.id === Four && c.attack > 3000)),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Override,
      () =>
        (this.spare(3) && this.bot.hasInMonstersZone(Absolute)) ||
        (this.spare(3) && !this.bot.hasInMonstersZone(Override) && this.hasPop),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Beyond,
      () =>
        this.spare(2) &&
        (!this.high || !this.low || this.bot.hasInMonstersZone(Absolute)),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Exceed,
      () => this.spare(3) && this.bot.hasInMonstersZone(Beyond),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      DarkRebellion,
      () => this.enemy.getMonsterCount() > 0 && this.spare(2),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Rebellion,
      () => this.spare(2) && !this.bot.hasInMonstersZone(Four),
    );
    this.addExecutor(ExecutorType.SpSummon, Overlord, () =>
      this.bot.hasInMonstersZone(Rebellion),
    );
    this.addExecutor(
      ExecutorType.Summon,
      () =>
        this.dynamicCard.isCode(Butler, Persona) &&
        this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(ExecutorType.SpellSet, Imperm, () => {
      this.ai.selectPlace(Zones.z1 | Zones.z2 | Zones.z3);
      return true;
    });
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  get theirLink() {
    return this.botDuel.lastChainPlayer === 1;
  }

  get inMonsterZone() {
    return this.dynamicCard.location === CardLocation.MonsterZone;
  }

  get inScale() {
    return this.dynamicCard.location === CardLocation.SpellZone;
  }

  get placeScale() {
    return (
      this.dynamicCard.location === CardLocation.Hand &&
      (this.activateDescription === 1160 || this.activateDescription === 0)
    );
  }

  get high() {
    return this.bot.spellZone.some(
      (c) =>
        c != null && c.isFaceup() && c.isCode(Joker, Valet, Arc, Revolution),
    );
  }

  get low() {
    return this.bot.spellZone.some(
      (c) =>
        c != null &&
        c.isFaceup() &&
        c.isCode(
          Starfrost,
          Horoscope,
          Four,
          Persona,
          Monkey,
          Dissolver,
          Butler,
        ),
    );
  }

  get arcLive() {
    return this.bot.hasInSpellZone(Arc);
  }

  get hasPop() {
    return (
      this.bot
        .getMonsters()
        .some((c) => c.isCode(Valet, Butler, Joker, Arc, Monkey)) ||
      this.bot.spellZone.some(
        (c) => c != null && c.isFaceup() && c.isCode(Four, Starfrost, Monkey),
      )
    );
  }

  spare(n) {
    return (
      sum(
        this.bot
          .getMonsters()
          .filter(
            (c) =>
              !c.isCode(Vortex, Override, Persona) &&
              !(c.id === Four && c.attack > 3000),
          ),
        (c) => (c.id === Beyond ? 2 : 1),
      ) >= n
    );
  }

  onNewTurn() {
    this.usedSearch = false;
    super.onNewTurn();
  }

  onChaining(player, card) {
    if (
      player === 0 &&
      card?.id === Four &&
      card.location === CardLocation.SpellZone &&
      this.activateDescription !== 1160
    ) {
      this.usedSearch = true;
    }
    super.onChaining(player, card);
  }

  starfrostEffect() {
    if (this.inMonsterZone) {
      return (
        !this.bot.hasInMonstersZone(Vortex) &&
        (this.bot.extraDeck.filter(
          (c) => c.isFaceup() && c.hasType(CardType.Pendulum),
        ).length >= 2 ||
          this.bot.getMonsterCount() >= 3)
      );
    }
    return this.inScale || !this.placeScale || !this.low;
  }

  horoscopeEffect() {
    if (this.inMonsterZone) {
      return (
        this.activateDescription !== stringId(Horoscope, 3) ||
        (this.arcLive && this.hasPop) ||
        this.bot.extraDeck.some((c) => c.isFaceup() && c.id === Four)
      );
    }
    return this.inScale || !this.placeScale || !this.low;
  }

  personaEffect() {
    if (!this.inMonsterZone) {
      return this.inScale || !this.low;
    }
    const threat = this.botDuel.currentChain.at(-1);
    if (
      threat == null ||
      threat.controller !== 1 ||
      threat.location !== CardLocation.MonsterZone ||
      !(
        threat.hasType(CardType.Fusion) ||
        threat.hasType(CardType.Link) ||
        threat.hasType(CardType.Synchro) ||
        threat.hasType(CardType.Xyz)
      )
    ) {
      return false;
    }
    this.ai.selectCard(threat);
    return true;
  }

  onSelectPendulumSummon(cards, max) {
    return orderBy(
      cards,
      down((c) => c.id === Four),
      down((c) => c.id === Horoscope),
      down((c) => c.id === Persona),
      down((c) => c.attack),
    ).slice(0, max);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length === 0 || cards.some((c) => c == null)) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const actor =
      this.botDuel.currentChain.findLast((c) => c.controller === 0)?.id ??
      this.dynamicCard?.id ??
      0;
    if (hint === 511 && cards.some((c) => c.location === CardLocation.Extra)) {
      return orderBy(
        cards,
        down((c) => c.location === CardLocation.Extra),
        down((c) => c.isCode(Absolute, Rebellion, 86238081)),
        up((c) => c.attack),
      ).slice(0, min);
    }
    if (cards.every((c) => c.location === CardLocation.Deck)) {
      if (actor === Arc) {
        return pick(
          cards,
          min,
          this.bot.hasInMonstersZone(Persona) ? Dissolver : Persona,
          Dissolver,
          Valet,
          Four,
        );
      }
      if (actor === Valet) {
        return pick(cards, min, Butler, Dissolver);
      }
      if (actor === Monkey) {
        return pick(
          cards,
          min,
          this.bot.hasInHand(Joker) ? Valet : Joker,
          Butler,
          Joker,
        );
      }
      if (actor === Starfrost) {
        return pick(cards, min, Horoscope, Persona, Monkey);
      }
      if (actor === Four) {
        return pick(
          cards,
          min,
          this.bot.hasInHand(Monkey) ? Persona : Monkey,
          Butler,
          Persona,
        );
      }
      if (actor === Horoscope) {
        return pick(cards, min, Four, Starfrost);
      }
      if (actor === Iris && this.arcLive) {
        return pick(cards, min, Four, Persona, Dissolver);
      }
      if (
        actor === Joker ||
        actor === Beyond ||
        actor === Revolution ||
        actor === Strike ||
        actor === Iris
      ) {
        if (!this.high && !this.bot.hasInHand(Arc)) {
          return pick(cards, min, Arc, Valet, Joker);
        }
        if (
          !this.low &&
          !this.bot.hasInHand(Monkey) &&
          !this.bot.hasInHand(Four)
        ) {
          return pick(cards, min, Monkey, Four, Persona);
        }
        return pick(
          cards,
          min,
          !this.bot.hasInHand(Four) ? Four : Starfrost,
          Horoscope,
          Dissolver,
          Persona,
          Four,
        );
      }
    }
    if (cards.every((c) => c.location === CardLocation.Extra)) {
      if (
        actor === Absolute ||
        actor === Fusion ||
        actor === Starfrost ||
        actor === Dissolver
      ) {
        return pick(cards, min, Vortex, Venom, Rebellion, 86238081);
      }
      if (actor === Vortex) {
        return pick(cards, min, Monkey, Joker, Valet, Butler);
      }
      if (actor === Exceed || actor === Horoscope) {
        return pick(cards, min, Four, Arc, Joker, Starfrost);
      }
    }
    if (
      cards.every((c) => c.controller === 1) &&
      (actor === Vortex || actor === Strike || actor === Beyond)
    ) {
      return orderBy(
        cards,
        down((c) => c.attack),
      ).slice(0, min);
    }
    if (
      cards.every((c) => c.location === CardLocation.Hand) &&
      (actor === Horoscope ||
        this.dynamicCard?.id === Horoscope ||
        actor === Override)
    ) {
      return orderBy(
        cards,
        down((c) => c.id === Butler),
        down((c) => this.bot.hand.filter((x) => x.id === c.id).length > 1),
        up((c) => c.isCode(Four, Arc, Joker)),
      ).slice(0, min);
    }
    if (
      (actor === Iris ||
        actor === Override ||
        actor === Butler ||
        actor === Horoscope) &&
      cards.every(
        (c) =>
          c.controller === 0 &&
          (c.location === CardLocation.SpellZone ||
            c.location === CardLocation.MonsterZone),
      )
    ) {
      return pick(
        cards,
        min,
        Valet,
        Butler,
        Joker,
        Monkey,
        Starfrost,
        Four,
        Horoscope,
      );
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default YuyaOddEyesExecutor;
