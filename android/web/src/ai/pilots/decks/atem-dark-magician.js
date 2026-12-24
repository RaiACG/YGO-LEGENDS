// How to play Atem - Dark Magician.
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, up } from "../lists.js";
const DM = 46986414;
const Pharaoh = 88570003;
const Illusion = 12266229;
const Rod = 7084129;
const Destruction = 59400890;
const Paladin = 98502113;
const Master = 85059922;
const Chimera = 11321089;
const Curtain = 41350417;
const Gaze = 22283204;
const Secrets = 59514116;
const Soul = 23020408;
const Skull = 24088928;
const Mystic = 50073633;
const Griffoh = 97462632;
const Chaos = 98684220;
const Magician = 44001993;
const Soldier = 70405001;
const Ritual = 33599853;
const Mind = 24749710;
const Records = 24461358;
const Kuriboh = 14965712;
const Bandit = 24203749;
const Witch = 72270339;
const Wanted = 80845034;
const Forest = 3496543;
const Deception = 66328392;
const Hallowed = 94845588;
const Mu = 73391962;
const SP = 29301450;
const IP = 65741786;

export class AtemDarkMagicianExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 14558127, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(ExecutorType.Activate, 59438930, () =>
      this.defaultGhostOgreAndSnowRabbit(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      94145021,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      42141493,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      84192580,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Paladin,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Bandit,
      () => this.botDuel.lastChainPlayer === 1 || this.botDuel.player === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Kuriboh,
      () =>
        this.dynamicCard.location !== CardLocation.Hand ||
        this.botDuel.lastChainPlayer === 1 ||
        this.enemy.battlingMonster != null,
    );
    this.addExecutor(
      ExecutorType.Activate,
      SP,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      IP,
      () => this.enemy.getFieldCount() > 0 && this.bot.hasInExtra(SP),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Bandit,
      () =>
        this.enemy.getMonsterCount() >= 2 && this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(ExecutorType.Activate, Illusion);
    this.addExecutor(
      ExecutorType.Activate,
      Pharaoh,
      () =>
        this.dynamicCard.location === CardLocation.Hand ||
        (this.enemy.getSpells().length > 0 &&
          (this.botDuel.player === 0 || this.enemy.getSpells().length > 1)),
    );
    this.addExecutor(ExecutorType.Activate, Wanted);
    this.addExecutor(ExecutorType.SpSummon, Witch, () => this.summonWitch());
    this.addExecutor(ExecutorType.Activate, Witch);
    this.addExecutor(
      ExecutorType.Activate,
      Rod,
      () => this.dynamicCard.location !== CardLocation.Grave,
    );
    this.addExecutor(ExecutorType.Summon, Rod, () => !this.available(Curtain));
    this.addExecutor(ExecutorType.Activate, Curtain, () => {
      // Curtain can resolve as a higher chain link. Queue the original DM before any
      // generic Spellcaster so that the second search is actually earned.
      this.ai.selectCard(DM, Pharaoh, Witch);
      this.ai.selectNextCard(
        !this.available(Gaze) ? Gaze : Secrets,
        Secrets,
        Soul,
      );
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Destruction);
    this.addExecutor(ExecutorType.Activate, Chaos, () =>
      this.dynamicCard.location === CardLocation.Hand
        ? !this.available(Mind)
        : this.enemy.getFieldCount() >= 2,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Griffoh,
      () =>
        !this.available(Mind) ||
        (this.enemy.battlingMonster != null &&
          this.enemy.battlingMonster.attack >= this.bot.lifePoints),
    );
    this.addExecutor(ExecutorType.Activate, Records);
    this.addExecutor(
      ExecutorType.Activate,
      Mind,
      () =>
        this.activateDescription !== stringId(Mind, 1) ||
        (this.botDuel.lastChainPlayer === 1 &&
          this.botDuel.currentChain.at(-1)?.id !== 69890967 &&
          (this.bot.hasInHand(Magician) || this.bot.hasInHand(Soldier))),
    );
    // Reclaim Ritual first. Letting Skull recycle it as a cost strands the Ritual Monster in hand.
    this.addExecutor(ExecutorType.Activate, Ritual);
    this.addExecutor(ExecutorType.Activate, Skull);
    this.addExecutor(ExecutorType.Activate, Magician);
    this.addExecutor(ExecutorType.Activate, Soldier);
    this.addExecutor(
      ExecutorType.SpSummon,
      Chaos,
      () =>
        this.enemy.getFieldCount() >= 2 ||
        this.bot.hasInGraveyard(Magician) ||
        this.bot.hasInGraveyard(Soldier) ||
        this.bot.hasInGraveyard(Illusion),
    );
    // Use the Witch as the free material first, keeping the original Magician for Gaze.
    this.addExecutor(ExecutorType.SpSummon, Destruction, () => {
      this.ai.selectCard(Witch, DM, Pharaoh);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Deception, () => {
      if (
        this.dynamicCard.location === CardLocation.SpellZone &&
        this.activateDescription === stringId(Deception, 0)
      ) {
        this.ai.selectCard(
          Skull,
          Rod,
          Kuriboh,
          84192580,
          42141493,
          Bandit,
          Witch,
        );
      }
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Hallowed,
      () =>
        this.dynamicCard.location !== CardLocation.Grave ||
        this.bot.hasInGraveyard(Mu),
    );
    this.addExecutor(ExecutorType.Activate, Mu);
    this.addExecutor(
      ExecutorType.Activate,
      Soul,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.bot.hasInMonstersZone(DM) ||
        this.bot.hasInMonstersZone(Destruction) ||
        this.bot.hasInMonstersZone(Pharaoh) ||
        this.bot.hasInGraveyard(DM) ||
        this.bot.hasInGraveyard(Pharaoh) ||
        this.bot.hasInGraveyard(Destruction),
    );
    this.addExecutor(ExecutorType.Activate, Gaze, () => {
      this.ai.selectCard(DM, Pharaoh, Destruction);
      this.ai.selectNextCard(
        this.enemy.getMonsterCount() >= 2 && this.bot.getMonsterCount() > 1
          ? Master
          : Paladin,
        Master,
      );
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Master,
      () =>
        this.activateDescription !== stringId(Master, 1) ||
        this.enemy.getMonsterCount() >= 2,
    );
    this.addExecutor(ExecutorType.Activate, Chimera);
    this.addExecutor(ExecutorType.Activate, Secrets);
    this.addExecutor(ExecutorType.Activate, Forest);
    // Mystic limits Extra Deck summons after drawing. Do this after the Azamina and Gaze lines.
    this.addExecutor(ExecutorType.Summon, Mystic);
    this.addExecutor(ExecutorType.Activate, Mystic);
    this.addExecutor(ExecutorType.Summon, Rod);
    this.addExecutor(
      ExecutorType.SpSummon,
      SP,
      () =>
        this.enemy.getFieldCount() > 0 &&
        this.bot.getMonsters().filter((c) => c.attack < 2000).length >= 2,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      IP,
      () =>
        this.bot.hasInExtra(SP) &&
        this.bot.getMonsters().filter((c) => c.attack < 1600).length >= 2,
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      Mind,
      () => !this.bot.hasInSpellZone(Mind),
    );
    this.addExecutor(ExecutorType.SpellSet, Secrets);
    this.addExecutor(ExecutorType.SpellSet, Gaze);
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  available(id) {
    return this.bot.hasInHand(id) || this.bot.hasInSpellZone(id);
  }

  summonWitch() {
    this.ai.selectCard(
      Skull,
      Ritual,
      Forest,
      DM,
      Wanted,
      Bandit,
      84192580,
      42141493,
      Rod,
    );
    return true;
  }

  onSelectOption(options) {
    const setMind = options.indexOf(stringId(Griffoh, 2));
    if (setMind >= 0 && !this.available(Mind)) {
      return setMind;
    }
    return super.onSelectOption(options);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    const effect = this.botDuel.currentChain.at(-1);
    if (
      effect?.controller !== 0 ||
      cards.length === 0 ||
      cards.some((c) => c == null)
    ) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    if (
      effect.id === Mystic &&
      min === 2 &&
      max === 2 &&
      cards.every((c) => c.location === CardLocation.Hand)
    ) {
      const costs = [Skull, Ritual, DM, Chaos, Bandit, Rod, 84192580, 42141493];
      return orderBy(
        cards,
        up((c) => (costs.includes(c.id) ? costs.indexOf(c.id) : 100)),
      ).slice(0, 2);
    }
    if (min > 1 || max !== 1) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const own = cards.every((c) => c.controller === 0);
    const deck = own && cards.every((c) => c.location === CardLocation.Deck);
    const grave = own && cards.every((c) => c.location === CardLocation.Grave);
    const hand = own && cards.every((c) => c.location === CardLocation.Hand);
    let order = null;
    if (effect.id === Illusion && deck) {
      order = [this.bot.hasInHand(Pharaoh) ? Rod : Pharaoh, Rod, Kuriboh];
    } else if (effect.id === Illusion && hand) {
      order = [DM, Illusion, Bandit];
    } else if (effect.id === Curtain && cards.some((c) => c.id === DM)) {
      order = [DM, Pharaoh, Witch];
    } else if (
      effect.id === Pharaoh ||
      effect.id === Rod ||
      effect.id === Destruction ||
      effect.id === Curtain ||
      effect.id === Soul
    ) {
      order = [
        effect.id !== Curtain &&
        !this.available(Curtain) &&
        !this.bot.hasInGraveyard(Curtain)
          ? Curtain
          : 0,
        !this.available(Gaze) ? Gaze : Secrets,
        Secrets,
        Soul,
        Pharaoh,
        Kuriboh,
      ];
    } else if (effect.id === Kuriboh) {
      order = [!this.available(Mind) ? Griffoh : Pharaoh, DM, Pharaoh, Griffoh];
    } else if (effect.id === Witch && deck) {
      order = [!this.available(Deception) ? Deception : Forest, Forest, Wanted];
    } else if (effect.id === Mu && deck) {
      order = [Forest, Wanted, Deception];
    } else if (effect.id === Hallowed) {
      order = [Mu, Deception, Forest];
    } else if (
      effect.id === Gaze ||
      effect.id === Secrets ||
      effect.id === Forest
    ) {
      order = [
        this.enemy.getMonsterCount() >= 2 && this.bot.getMonsterCount() > 1
          ? Master
          : Paladin,
        Master,
        Chimera,
        Destruction,
        Magician,
        Soldier,
        Witch,
        Mystic,
        Pharaoh,
      ];
    } else if (effect.id === Master && grave) {
      order = [Soldier, Magician, Witch, Mystic, DM, Rod];
    } else if (effect.id === Mind && deck) {
      order = [
        this.bot.hasInHand(Skull) ? Magician : Skull,
        this.bot.hasInHand(Ritual) ? Soldier : Mystic,
        Soldier,
        Griffoh,
      ];
    } else if (effect.id === Mind && hand && hint !== 509) {
      order = [Skull, Ritual, Chaos, Bandit, DM];
    } else if (effect.id === Skull && deck) {
      order = [Ritual, Magician, Soldier];
    } else if (effect.id === Records && deck) {
      order = [
        Ritual,
        this.available(Mind) ? Skull : Griffoh,
        Magician,
        Soldier,
        Chaos,
      ];
    } else if (effect.id === Griffoh || (effect.id === Chaos && deck)) {
      order = [Mind];
    } else if (effect.id === Ritual && grave) {
      order = [Griffoh, Skull, Magician, Soldier];
    } else if (effect.id === Magician && grave) {
      order = [Ritual, Records, Curtain, Gaze, Wanted];
    } else if (
      (effect.id === Ritual || effect.id === Mystic || effect.id === Mind) &&
      own
    ) {
      order = [
        this.enemy.getMonsterCount() > 0 ? Soldier : Magician,
        Magician,
        Soldier,
        Griffoh,
        Skull,
      ];
    } else if (
      (effect.id === Magician || effect.id === Soldier || effect.id === SP) &&
      cards.some((c) => c.controller === 1)
    ) {
      return [
        orderBy(
          cards.filter((c) => c.controller === 1),
          down((c) => c.attack),
        )[0],
      ];
    }
    if (order != null) {
      for (const id of order) {
        const pick = cards.find((c) => c.id === id);
        if (pick != null) {
          return [pick];
        }
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default AtemDarkMagicianExecutor;
