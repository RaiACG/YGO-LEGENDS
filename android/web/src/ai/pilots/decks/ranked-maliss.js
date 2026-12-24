// How to play TCG Ranked Maliss.
import {
  CardAttribute,
  CardLocation,
  CardType,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy } from "../lists.js";
const Rabbit = 69272449;
const Mouse = 32061192;
const Cat = 96676583;
const Hare = 20938824;
const TB = 57111661;
const MTP = 94722358;
const Underground = 68337209;
const Mirror = 93453053;
const Backup = 30118811;
const Wizard = 3723262;
const Magician = 64865;
const Dotscaper = 18789533;
const Red = 68059897;
const Hearts = 21848500;
const Wicckid = 52698008;
const Witch = 37458564;
const Allied = 39138610;
const Firewall = 64211118;
const Accesscode = 86066372;
const Desavewurm = 92422871;
const Packbit = 72444406;
const SP = 29301450;
const Almiraj = 60303245;
const Linguriboh = 24842059;
const Lizard = 9763474;
const Heat = 61245672;
const Imperm = 10045474;
const Impulse = 40366667;
const Magnamhut = 33854624;
const Druiswurm = 6637331;
const Baldrake = 72656408;
function bystialTarget(c) {
  return (
    c != null &&
    c.location === CardLocation.Grave &&
    c.isMonster() &&
    (c.hasAttribute(CardAttribute.Dark) || c.hasAttribute(CardAttribute.Light))
  );
}

export class RankedMalissExecutor extends DefaultExecutor {
  mouseReturned = false;
  rabbitReturned = false;
  catReturned = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      14558127,
      () => this.enemyChain() && this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      59438930,
      () => this.enemyChain() && this.defaultGhostOgreAndSnowRabbit(),
    );
    this.addExecutor(ExecutorType.Activate, Imperm, () =>
      this.defaultInfiniteImpermanence(),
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
    this.addExecutor(ExecutorType.Activate, Impulse, () => this.enemyChain());
    this.addExecutor(ExecutorType.Activate, Desavewurm, () =>
      this.enemyChain(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Linguriboh,
      () =>
        this.dynamicCard.location === CardLocation.Grave || this.enemyChain(),
    );
    this.addExecutor(ExecutorType.Activate, Allied);
    this.addExecutor(
      ExecutorType.Activate,
      SP,
      () =>
        this.enemy.getFieldCount() > 0 &&
        (this.botDuel.player === 0 || this.enemyChain()),
    );
    this.addExecutor(ExecutorType.Activate, Hearts, () =>
      this.dynamicCard.location === CardLocation.Removed
        ? this.bot.lifePoints > 900
        : this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Mouse, () => this.usePawn(Mouse));
    this.addExecutor(ExecutorType.Activate, Rabbit, () => this.usePawn(Rabbit));
    this.addExecutor(ExecutorType.Activate, Cat, () => this.usePawn(Cat));
    this.addExecutor(ExecutorType.Activate, Hare, () => {
      if (this.dynamicCard.location === CardLocation.Removed) {
        return this.bot.lifePoints > 300;
      }
      this.ai.selectCard(this.banishOrder());
      return true;
    });
    this.addExecutor(ExecutorType.Activate, TB);
    this.addExecutor(
      ExecutorType.Activate,
      MTP,
      () =>
        this.botDuel.player === 0 ||
        (this.enemy.getFieldCount() > 0 && this.hasLink()),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Mirror,
      () =>
        this.dynamicCard.location === CardLocation.Removed ||
        this.enemyChain() ||
        (this.botDuel.player === 0 && this.enemy.getMonsterCount() > 0),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Red,
      () =>
        this.dynamicCard.location !== CardLocation.Removed ||
        this.bot.lifePoints > 900,
    );
    this.addExecutor(ExecutorType.Activate, 73628505, () => {
      this.ai.selectCard(Underground);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Underground);
    this.addExecutor(ExecutorType.Activate, 75500286, () => {
      this.ai.selectCard(this.banishOrder());
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Backup);
    this.addExecutor(
      ExecutorType.Activate,
      Wizard,
      () =>
        this.dynamicCard.location === CardLocation.Hand ||
        this.enemy
          .getMonsters()
          .some((c) => c.isFaceup() && c.isAttack() && c.attack >= 2300),
    );
    this.addExecutor(ExecutorType.Activate, Wicckid, () => {
      // Banish an unused Maliss pawn to gain a body while Wicckid searches the Tuner.
      this.ai.selectCard(this.banishOrder());
      this.ai.selectNextCard(Backup);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Witch);
    this.addExecutor(ExecutorType.Activate, Magician, () => {
      this.ai.selectCard(Dotscaper, Mouse, Rabbit, Cat);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Dotscaper);
    this.addExecutor(ExecutorType.Activate, Lizard, () =>
      this.bot.graveyard.some((c) => c.isCode(Mouse, Rabbit, Cat, Dotscaper)),
    );
    this.addExecutor(ExecutorType.Activate, Firewall, () => {
      this.ai.selectCard(
        this.enemy.getMonsterCount() > 0 && this.bot.hand.length > 0
          ? Packbit
          : Desavewurm,
        Desavewurm,
        Dotscaper,
      );
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Packbit,
      () =>
        this.enemy.getMonsters().some((c) => c.isFaceup()) &&
        this.bot.hand.length > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Heat,
      () => this.bot.lifePoints > 2000 && this.bot.deck.length > 1,
    );
    this.addExecutor(ExecutorType.Activate, Accesscode);
    this.addExecutor(ExecutorType.Activate, Magnamhut, () => this.bystial());
    this.addExecutor(ExecutorType.Activate, Druiswurm, () => this.bystial());
    this.addExecutor(ExecutorType.Activate, Baldrake, () => this.bystial());
    this.addExecutor(ExecutorType.Summon, Mouse);
    this.addExecutor(ExecutorType.Summon, Rabbit);
    this.addExecutor(ExecutorType.Summon, Cat);
    this.addExecutor(ExecutorType.Summon, Backup);
    this.addExecutor(ExecutorType.Summon, Dotscaper);
    this.addExecutor(ExecutorType.Summon, Hare);
    this.addExecutor(
      ExecutorType.SpSummon,
      Allied,
      () => this.bot.hasInGraveyard(Red) || this.bot.hasInMonstersZone(Red),
    );
    this.addExecutor(ExecutorType.SpSummon, Firewall);
    this.addExecutor(
      ExecutorType.SpSummon,
      Accesscode,
      () =>
        this.botDuel.turn > 1 &&
        this.enemy.getFieldCount() > 0 &&
        !this.hasBoss(),
    );
    this.addExecutor(ExecutorType.SpSummon, Red, () => !this.hasBoss());
    this.addExecutor(ExecutorType.SpSummon, Hearts, () => !this.hasBoss());
    this.addExecutor(
      ExecutorType.SpSummon,
      Witch,
      () =>
        !this.hasBoss() &&
        !this.bot.hasInHand(Magician) &&
        this.bot.hand.some((c) => c.hasType(CardType.Spell)) &&
        !this.bot.hasInGraveyard(Magician),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Wicckid,
      () => !this.hasBoss() && !this.bot.hasInMonstersZone(Red),
    );
    this.addExecutor(ExecutorType.SpSummon, 98978921, () => !this.hasBoss());
    // Link Spider converts the opposing Nibiru's Token into Cyberse material.
    this.addExecutor(
      ExecutorType.SpSummon,
      Lizard,
      () =>
        !this.hasLink() &&
        this.bot.graveyard.some((c) => c.isCode(Mouse, Rabbit, Cat)),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Linguriboh,
      () => !this.hasLink() || this.bot.hasInMonstersZone(Wicckid),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Almiraj,
      () =>
        !this.hasLink() &&
        this.bot.hand.some((c) => c.isCode(Backup, Wizard, Magician)),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Heat,
      () => !this.hasBoss() && !this.bot.hasInMonstersZone(Red),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      SP,
      () => !this.hasBoss() && this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.SpellSet, () =>
      this.dynamicCard.isCode(TB, MTP, Mirror, Imperm, Impulse),
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  enemyChain() {
    return this.botDuel.lastChainPlayer === 1;
  }

  hasBoss() {
    return this.bot
      .getMonsters()
      .some((c) => c.isCode(Allied, Firewall, Hearts, Accesscode));
  }

  hasLink() {
    return this.bot.getMonsters().some((c) => c.hasType(CardType.Link));
  }

  banishOrder() {
    return [
      !this.mouseReturned && !this.bot.hasInMonstersZone(Mouse) ? Mouse : 0,
      !this.rabbitReturned && !this.bot.hasInMonstersZone(Rabbit) ? Rabbit : 0,
      !this.catReturned ? Cat : 0,
      Mirror,
      Hare,
    ];
  }

  usePawn(id) {
    if (this.dynamicCard.location === CardLocation.Removed) {
      if (this.bot.lifePoints <= 300) {
        return false;
      }
      if (id === Mouse) {
        this.mouseReturned = true;
      }
      if (id === Rabbit) {
        this.rabbitReturned = true;
      }
      if (id === Cat) {
        this.catReturned = true;
      }
    } else if (id === Mouse) {
      this.ai.selectCard(!this.rabbitReturned ? Rabbit : Cat, Cat, Hare);
    } else if (id === Rabbit) {
      this.ai.selectCard(
        this.bot.hasInHand(TB) || this.bot.hasInSpellZone(TB) ? MTP : TB,
        MTP,
      );
    } else if (id === Cat) {
      this.ai.selectCard(this.banishOrder());
    }
    return true;
  }

  onSelectPlace(id, player, location, available) {
    if (player === 0 && location === CardLocation.MonsterZone) {
      for (const link of [Wicckid, Allied, Hearts, Red]) {
        const source = this.bot.getMonsters().find((c) => c.isCode(link));
        const zones = (source?.getLinkedZones() ?? 0) & available;
        if (zones !== 0) {
          return zones;
        }
      }
    }
    return super.onSelectPlace(id, player, location, available);
  }

  onNewTurn() {
    this.mouseReturned = this.rabbitReturned = this.catReturned = false;
    super.onNewTurn();
  }

  onSelectYesNo(desc) {
    // MTP-07's optional field banish can otherwise remove our only Link on an empty opposing field.
    if (desc === stringId(MTP, 3)) {
      return this.enemy.getFieldCount() > 0;
    }
    return super.onSelectYesNo(desc);
  }

  bystial() {
    if (this.dynamicCard.location !== CardLocation.Hand) {
      return true;
    }
    // Do not remove the monster targeted by our own Wizard or recovery effect.
    if (this.botDuel.currentChain.length !== 0 && !this.enemyChain()) {
      return false;
    }
    let target = this.botDuel.chainTargets.findLast(
      (c) => bystialTarget(c) && c.controller === 1,
    );
    target ??= this.botDuel.chainTargets.findLast(
      (c) =>
        bystialTarget(c) &&
        c.controller === 0 &&
        c.isCode(Mouse, Rabbit, Cat, Red, Hearts),
    );
    const needBody =
      this.botDuel.player === 0 ||
      this.enemy.battlingMonster != null ||
      this.botDuel.phase === DuelPhase.End;
    if (target == null && needBody) {
      const returningPawn =
        this.bot.lifePoints > 300
          ? this.banishOrder()
              .filter((id) => id === Mouse || id === Rabbit || id === Cat)
              .map((id) => this.bot.graveyard.find((c) => c.id === id))
              .find((c) => c != null)
          : null;
      // A Bystial can recover a destroyed pawn and immediately put two bodies on our field.
      if (this.botDuel.player === 0) {
        target = returningPawn;
      }
      target ??= orderBy(
        this.enemy.graveyard.filter(bystialTarget),
        down((c) => c.attack),
      )[0];
      target ??= returningPawn;
      if (target == null && this.bot.lifePoints > 900) {
        target = this.bot.graveyard.find((c) => c.isCode(Red, Hearts));
      }
    }
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    const chain = this.botDuel.currentChain.at(-1);
    if (
      chain?.controller !== 0 ||
      cards.length === 0 ||
      max !== 1 ||
      cards.some((c) => c == null)
    ) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const own = cards.every((c) => c.controller === 0);
    let order = null;
    if (own && chain.id === Underground) {
      order = this.banishOrder();
    }
    if (
      own &&
      chain.id === TB &&
      cards.every((c) => c.location === CardLocation.Deck)
    ) {
      order = [Cat, Rabbit, Mouse, Hare];
    }
    if (
      own &&
      chain.id === Backup &&
      cards.every((c) => c.location === CardLocation.Deck)
    ) {
      order = [Wizard, Hare, Mouse, Cat];
    }
    if (
      own &&
      chain.id === Backup &&
      cards.every((c) => c.location === CardLocation.Hand)
    ) {
      order = [Dotscaper, Magician, Mirror, Impulse, Cat];
    }
    if (
      own &&
      chain.id === Red &&
      cards.every((c) => c.location === CardLocation.Deck)
    ) {
      order = cards.some((c) => c.hasType(CardType.Spell))
        ? [
            this.bot.hasInHand(Underground) ||
            this.bot.hasInSpellZone(Underground)
              ? Mirror
              : Underground,
            Mirror,
          ]
        : this.banishOrder();
    }
    if (own && chain.id === Wicckid) {
      order = cards.every((c) => c.location === CardLocation.Deck)
        ? [Backup]
        : this.banishOrder();
    }
    if (
      own &&
      chain.id === Magician &&
      cards.every((c) => c.location === CardLocation.Deck)
    ) {
      order = [Dotscaper, Mouse, Rabbit, Cat];
    }
    if (
      own &&
      chain.id === Hare &&
      cards.every((c) => c.location === CardLocation.Removed)
    ) {
      order = [Mouse, Rabbit, Cat, Hare];
    }
    if (
      own &&
      chain.id === Wizard &&
      cards.every((c) => c.location === CardLocation.Grave)
    ) {
      order = [Red, Rabbit, Mouse, Backup, Cat];
    }
    if (
      own &&
      chain.id === MTP &&
      cards.every((c) => c.location === CardLocation.Deck)
    ) {
      order = [Hare, Mouse, Cat, Rabbit];
    }
    if (order != null) {
      for (const id of order) {
        const chosen = cards.find((c) => id !== 0 && c.id === id);
        if (chosen != null) {
          return [chosen];
        }
      }
    }
    if (chain.id === Hearts || chain.id === MTP || chain.id === Packbit) {
      const target = orderBy(
        cards.filter(
          (c) =>
            c.controller === 1 &&
            (c.location === CardLocation.MonsterZone ||
              c.location === CardLocation.SpellZone),
        ),
        down((c) => (c.isFaceup() ? c.attack : 1200)),
      )[0];
      if (target != null) {
        return [target];
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default RankedMalissExecutor;
