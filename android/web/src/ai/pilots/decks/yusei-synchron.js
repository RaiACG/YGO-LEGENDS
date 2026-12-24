// How to play Yusei - Stardust Synchron.
import { CardLocation, ExecutorType, stringId } from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, groups, largest, orderBy, up } from "../lists.js";
const Ash = 14558127;
const Meister = 73218792;
const Stardust = 37799519;
const Ogre = 59438930;
const Nibiru = 27204311;
const Belle = 73642296;
const Assault = 77202120;
const Droll = 94145021;
const Jet = 9742784;
const Armor = 91215724;
const Scrap = 16449363;
const Starjunk = 13021682;
const Sonic = 18711696;
const Junk = 63977008;
const Revolution = 97682931;
const Wheel = 60283232;
const Speed = 17201951;
const Trail = 63184227;
const Signal = 26387390;
const Droplet = 24299458;
const Thrust = 35269904;
const Zone = 91002901;
const Rota = 32807846;
const Fellowship = 43834302;
const Rumble = 88901994;
const Illumination = 37750912;
const Overtake = 99243014;
const Terraforming = 73628505;
const Slump = 52417194;
const Accel = 30983281;
const Speeder = 77075360;
const Pater = 27572350;
const Crimson = 63436931;
const Dragon = 44508094;
const Librarian = 90953320;
const Angel = 22850702;
const Maiden = 53325667;
const Warrior = 42711820;
const Sanctuary = 76636978;
const Blazar = 21123811;
const JetWarrior = 286392;
const Hypernova = 30698243;
const Supernova = 99585850;
const Shenshen = 92519087;
function pick(cards, count, ...ids) {
  return orderBy(
    cards,
    up((c) => {
      const i = ids.indexOf(c.id);
      return i < 0 ? ids.length : i;
    }),
    up((c) => c.attack),
  ).slice(0, count);
}

export class YuseiSynchronExecutor extends DefaultExecutor {
  used = new Set();
  sonicNormal = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      Sanctuary,
      () =>
        this.dynamicCard.location === CardLocation.Grave || this.enemyChain(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Dragon,
      () =>
        this.dynamicCard.location === CardLocation.Grave || this.enemyChain(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Blazar,
      () =>
        this.enemyChain() ||
        (this.botDuel.player === 1 && this.enemy.getMonsterCount() > 0),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Supernova,
      () =>
        this.dynamicCard.location !== CardLocation.MonsterZone ||
        this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Hypernova,
      () =>
        this.enemy.getFieldCount() >= 2 ||
        (this.enemyChain() && this.enemy.getFieldCount() > 0),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Pater,
      () =>
        this.enemyChain() ||
        (this.botDuel.player === 0 && this.botDuel.currentChain.length === 0),
    );
    this.addExecutor(ExecutorType.Activate, Ash, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Ogre,
      () => this.enemyChain() && this.defaultGhostOgreAndSnowRabbit(),
    );
    this.addExecutor(ExecutorType.Activate, Belle, () => this.enemyChain());
    this.addExecutor(
      ExecutorType.Activate,
      Droll,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Nibiru,
      () =>
        this.botDuel.player === 1 &&
        this.enemy.getMonsterCount() > this.bot.getMonsterCount() &&
        this.bot.getMonsterCount() <= 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Droplet,
      () => this.enemyChain() && this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Slump);
    this.addExecutor(
      ExecutorType.Activate,
      Angel,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Accel);
    this.addExecutor(ExecutorType.Activate, Crimson);
    this.addExecutor(ExecutorType.Activate, Speeder);
    this.addExecutor(ExecutorType.Activate, Warrior);
    this.addExecutor(ExecutorType.Activate, Speed);
    this.addExecutor(ExecutorType.Activate, Sonic);
    this.addExecutor(ExecutorType.SpSummon, Sonic);
    this.addExecutor(ExecutorType.Activate, Trail);
    this.addExecutor(ExecutorType.Activate, Junk);
    this.addExecutor(ExecutorType.Activate, Scrap);
    this.addExecutor(ExecutorType.Activate, Shenshen);
    this.addExecutor(ExecutorType.Activate, JetWarrior, () =>
      this.dynamicCard.location === CardLocation.Grave
        ? this.used.has(Speeder)
        : this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Maiden);
    this.addExecutor(
      ExecutorType.Activate,
      Terraforming,
      () => !this.hand(Zone) && !this.bot.hasInSpellZone(Zone),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Zone,
      () =>
        this.dynamicCard.location === CardLocation.Hand &&
        !this.bot.hasInSpellZone(Zone),
    );
    this.addExecutor(ExecutorType.Activate, Rota);
    this.addExecutor(ExecutorType.Activate, Thrust);
    // Meister adds Armor. If we already have the 3+2 pair, leave Armor on board.
    // Otherwise tribute it for a level-one Synchron to make Speeder alongside Meister.
    this.addExecutor(
      ExecutorType.Activate,
      Meister,
      () =>
        this.dynamicCard.location === CardLocation.Hand ||
        !this.used.has(Meister) ||
        this.botDuel.currentChain.length > 0 ||
        this.activateDescription === stringId(Meister, 1),
    );
    this.addExecutor(ExecutorType.SpSummon, Meister);
    this.addExecutor(ExecutorType.SpSummon, Speeder);
    this.addExecutor(
      ExecutorType.Activate,
      Armor,
      () =>
        this.dynamicCard.location === CardLocation.Hand ||
        !this.levelTwo() ||
        (!this.hand(Junk) && !this.field(Junk) && !this.field(Starjunk)),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Starjunk,
      () => this.dynamicCard.location === CardLocation.Hand,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Fellowship,
      () => this.dynamicCard.location !== CardLocation.Grave,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Jet,
      () => this.activateDescription !== stringId(Jet, 1) || this.extender(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Stardust,
      () =>
        this.dynamicCard.location === CardLocation.MonsterZone ||
        (this.bot
          .getMonsters()
          .some((c) =>
            c.isCode(Sonic, Warrior, Speed, Jet, Scrap, Armor, Junk),
          ) &&
          (this.field(Trail) ||
            this.bot.hasInGraveyard(Trail) ||
            this.hand(Trail) ||
            this.used.has(Speeder))),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Illumination,
      () => this.dynamicCard.location !== CardLocation.Grave,
    );
    this.addExecutor(
      ExecutorType.Summon,
      Junk,
      () => this.reviveTwo() || this.levelTwo(),
    );
    this.addExecutor(ExecutorType.Summon, Sonic, () => {
      this.sonicNormal = true;
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Speed);
    this.addExecutor(ExecutorType.Summon, Armor);
    this.addExecutor(ExecutorType.Summon, Meister, () => !this.field(Meister));
    this.addExecutor(
      ExecutorType.Activate,
      Overtake,
      () => this.levelTwo() || this.field(Meister) || this.field(Trail),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Signal,
      () =>
        this.enemyChain() ||
        (this.botDuel.player === 0 &&
          this.botDuel.currentChain.length === 0 &&
          !this.field(Meister) &&
          !this.used.has(Meister) &&
          this.bot
            .getMonsters()
            .some((c) =>
              c.isCode(
                Sonic,
                Speed,
                Junk,
                Jet,
                Scrap,
                Assault,
                Droll,
                Ogre,
                Belle,
                Ash,
              ),
            )),
    );
    // If Speeder could not pull Assault because it was drawn, put it beside a 1 and
    // a 4 now. Converting Speeder into Accel first would lose the Supernova line.
    this.addExecutor(
      ExecutorType.Activate,
      Assault,
      () =>
        this.dynamicCard.location === CardLocation.Hand &&
        this.field(Speeder) &&
        this.field(Stardust) &&
        (this.field(Jet) || this.field(Scrap)),
    );
    this.addExecutor(ExecutorType.SpSummon, Blazar);
    this.addExecutor(ExecutorType.SpSummon, Supernova);
    this.addExecutor(ExecutorType.SpSummon, Hypernova);
    this.addExecutor(ExecutorType.SpSummon, Accel);
    this.addExecutor(ExecutorType.SpSummon, Pater);
    this.addExecutor(
      ExecutorType.SpSummon,
      Crimson,
      () =>
        this.field(Supernova) ||
        this.field(Hypernova) ||
        (this.field(Dragon) && this.field(Accel)) ||
        (this.field(Sanctuary) && this.field(Accel)),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Angel,
      () => !this.field(Pater) || this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.SpSummon, Sanctuary);
    this.addExecutor(ExecutorType.SpSummon, Dragon);
    this.addExecutor(ExecutorType.SpSummon, Shenshen);
    this.addExecutor(ExecutorType.SpSummon, Warrior);
    this.addExecutor(ExecutorType.SpSummon, Librarian);
    this.addExecutor(ExecutorType.SpSummon, JetWarrior);
    this.addExecutor(ExecutorType.SpSummon, Maiden);
    this.addExecutor(ExecutorType.Activate, Rumble, () => this.extender());
    this.addExecutor(
      ExecutorType.Activate,
      Assault,
      () => this.dynamicCard.location === CardLocation.Grave || this.extender(),
    );
    this.addExecutor(ExecutorType.Activate, Revolution, () => this.extender());
    this.addExecutor(
      ExecutorType.Activate,
      Wheel,
      () => this.dynamicCard.location !== CardLocation.Grave,
    );
    this.addExecutor(ExecutorType.Summon, Junk);
    this.addExecutor(ExecutorType.Summon, Starjunk, () => this.extender());
    this.addExecutor(ExecutorType.Summon, Stardust);
    this.addExecutor(
      ExecutorType.Summon,
      Jet,
      () => this.extender() || this.hand(Signal),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Scrap,
      () => this.extender() || this.hand(Signal),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Trail,
      () => this.hand(Scrap) || this.hand(Revolution) || this.hand(Overtake),
    );
    // A spare hand trap is also a body for Signal after all native starters fail.
    for (const reserve of [Droll, Ogre, Belle, Ash]) {
      this.addExecutor(
        ExecutorType.Summon,
        reserve,
        () =>
          this.hand(Signal) &&
          !this.used.has(Signal) &&
          !this.used.has(Meister) &&
          this.bot.getMonsterCount() === 0,
      );
    }
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(Signal, Droplet, Slump) &&
        this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  field(id) {
    return this.bot.hasInMonstersZone(id);
  }

  hand(id) {
    return this.bot.hasInHand(id);
  }

  enemyChain() {
    return this.botDuel.lastChainPlayer === 1;
  }

  extender() {
    return this.bot
      .getMonsters()
      .some((c) =>
        c.isCode(
          Armor,
          Sonic,
          Speed,
          Meister,
          Trail,
          Warrior,
          Speeder,
          Wheel,
          Maiden,
          JetWarrior,
          Librarian,
          Accel,
        ),
      );
  }

  levelTwo() {
    return this.field(Armor) || this.field(Sonic) || this.field(Speed);
  }

  reviveTwo() {
    return (
      this.bot.hasInGraveyard(Armor) ||
      this.bot.hasInGraveyard(Sonic) ||
      this.bot.hasInGraveyard(Speed)
    );
  }

  onNewTurn() {
    this.used.clear();
    this.sonicNormal = false;
    super.onNewTurn();
  }

  onChaining(player, card) {
    if (player === 0 && card != null) {
      this.used.add(card.id);
    }
    super.onChaining(player, card);
  }

  onSelectOption(options) {
    if (options.includes(1190) && options.includes(1152)) {
      return options.indexOf(1152);
    }
    const negate = options.indexOf(stringId(Signal, 2));
    if (negate >= 0 && this.enemyChain()) {
      return negate;
    }
    return super.onSelectOption(options);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length === 0 || cards.some((c) => c == null) || max === 0) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const actor =
      this.botDuel.currentChain.findLast((c) => c != null && c.controller === 0)
        ?.id ?? 0;
    const n = largest(Math, 1, min);
    const deck = cards.every((c) => c.location === CardLocation.Deck);
    if (actor === Speeder && deck) {
      // Speeder's legal selections must have distinct levels even when two tuners
      // at one level are offered. Retain the 1+2+4 line into Red Supernova.
      const bodies = groups(
        pick(
          cards,
          cards.length,
          Stardust,
          Assault,
          Jet,
          Scrap,
          Wheel,
          Revolution,
          Starjunk,
          Junk,
        ),
        (c) => c.level,
      )
        .map((g) => g[0])
        .slice(0, max);
      if (bodies.length >= min) {
        return bodies;
      }
    }
    if (
      (actor === Angel ||
        actor === Droplet ||
        actor === JetWarrior ||
        actor === Pater) &&
      cards.filter((c) => c.controller === 1).length >= n
    ) {
      return orderBy(
        cards.filter((c) => c.controller === 1),
        down((c) => c.attack),
      ).slice(0, n);
    }
    if (
      cards.every((c) => c.location === CardLocation.Hand) &&
      (hint === 501 || hint === 504 || actor === Fellowship)
    ) {
      return pick(
        cards,
        n,
        Armor,
        Trail,
        Jet,
        Stardust,
        Speed,
        Sonic,
        Revolution,
        Zone,
        Terraforming,
      );
    }
    if (cards.every((c) => c.location === CardLocation.Extra)) {
      return pick(
        cards,
        n,
        Blazar,
        Supernova,
        Pater,
        Accel,
        Sanctuary,
        Dragon,
        Warrior,
        JetWarrior,
      );
    }
    if (
      actor === Thrust &&
      this.enemy.getMonsterCount() === 0 &&
      cards.some((c) => c.id === Slump)
    ) {
      return pick(cards, n, Slump);
    }
    if (actor === Rota || actor === Signal || actor === Thrust) {
      return pick(
        cards,
        n,
        !this.hand(Meister) && !this.used.has(Meister) ? Meister : Armor,
        Meister,
        Sonic,
        Speed,
        Rota,
        Fellowship,
        Overtake,
        Rumble,
        Slump,
      );
    }
    if (actor === Overtake) {
      return pick(cards, n, Scrap, Jet);
    }
    if (actor === Meister || (actor === Jet && hint === 506)) {
      return pick(
        cards,
        n,
        Armor,
        this.hand(Armor) ? Signal : Junk,
        Signal,
        Meister,
        Starjunk,
      );
    }
    if (actor === Armor && deck) {
      if (this.field(Meister) || this.field(Trail)) {
        return pick(
          cards,
          n,
          this.hand(Scrap) || this.field(Scrap) ? Stardust : Scrap,
          Jet,
          Stardust,
          Meister,
        );
      }
      return pick(cards, n, Meister, Stardust, Starjunk, Jet);
    }
    if (actor === Stardust && deck) {
      return pick(cards, n, Fellowship, Illumination, Rumble);
    }
    // A Normal Summoned Sonic cannot immediately Normal Summon Junk Synchron.
    // Instead take Scrap, which can be used from hand with Sonic for Scrap Warrior.
    if (
      actor === Sonic &&
      hint === 506 &&
      this.sonicNormal &&
      !this.reviveTwo()
    ) {
      return pick(cards, n, Scrap, Starjunk, Assault, Stardust);
    }
    if (actor === Sonic && hint === 506) {
      return pick(
        cards,
        n,
        this.reviveTwo() ? Starjunk : this.field(Meister) ? Scrap : Junk,
        Scrap,
        Stardust,
        Assault,
        Revolution,
      );
    }
    if (actor === Speed) {
      return pick(
        cards,
        n,
        this.hand(Junk) ? Signal : Junk,
        Signal,
        Fellowship,
      );
    }
    if (actor === Warrior) {
      return pick(cards, n, Sonic, Speed, Signal, Meister, Starjunk);
    }
    if (actor === Junk || actor === Starjunk) {
      return pick(cards, n, Armor, Sonic, Speed, Jet, Assault);
    }
    if (actor === Fellowship) {
      return pick(
        cards,
        n,
        Junk,
        this.reviveTwo() || this.field(Armor) ? Starjunk : Sonic,
        Starjunk,
        Speed,
        Stardust,
      );
    }
    if (
      actor === Rumble ||
      actor === Accel ||
      actor === Maiden ||
      actor === Sanctuary
    ) {
      return pick(
        cards,
        n,
        Accel,
        Sanctuary,
        Dragon,
        Assault,
        Stardust,
        Jet,
        Scrap,
      );
    }
    if (actor === Illumination) {
      return pick(
        cards,
        n,
        this.hand(Stardust) || this.field(Stardust) ? Trail : Stardust,
        Trail,
      );
    }
    if (actor === Crimson) {
      return pick(
        cards,
        n,
        Supernova,
        Hypernova,
        Dragon,
        Sanctuary,
        Pater,
        Rumble,
      );
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default YuseiSynchronExecutor;
