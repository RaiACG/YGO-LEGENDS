// How to play TCG Ranked Toon.
import {
  CardAttribute,
  CardLocation,
  CardRace,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, up } from "../lists.js";
const Rabbit = 45536531;
const World = 7293697;
const Bookmark = 91500017;
const Table = 89997728;
const Mage = 34314989;
const Scan = 34298391;
const Cat = 72921536;
const Box = 8915275;
const Terror = 53094821;
const Terraform = 73628505;
const Prosperity = 84211599;
const Fuwalos = 42141493;
const Droll = 94145021;
const Fraktall = 87209160;
const Kitt = 56196385;
const Nervall = 14816857;
const Springans = 19304410;
const Mouser = 33781156;
const Bucephalus = 10019086;
const Chimera = 1769875;
const Ferrijit = 26847978;
const Shuraig = 99726621;
const DoubleDragon = 65711558;
const Snatchy = 30581601;
const Rugal = 52331012;
const SuperPoly = 48130397;
const Purulia = 84192580;
const Typhoon = 14883228;

export class RankedToonExecutor extends DefaultExecutor {
  fuwalosTurn = -1;
  drollTurn = -1;
  searched = 0;
  banishCount = 0;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Terror, () => this.theirChain);
    this.addExecutor(ExecutorType.Activate, 14558127, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      59438930,
      () => this.theirChain && this.defaultGhostOgreAndSnowRabbit(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Fuwalos,
      () =>
        !this.ourTurn &&
        this.fuwalosTurn !== this.botDuel.turn &&
        this.drollTurn !== this.botDuel.turn,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Purulia,
      () => !this.ourTurn && this.drollTurn !== this.botDuel.turn,
    );
    this.addExecutor(ExecutorType.Activate, SuperPoly, () =>
      this.fuseEnemyMonsters(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Droll,
      () => !this.ourTurn && this.fuwalosTurn !== this.botDuel.turn,
    );
    this.addExecutor(ExecutorType.Activate, Scan, () => this.useScan());
    this.addExecutor(ExecutorType.Activate, Cat, () => this.useCat());
    this.addExecutor(ExecutorType.Activate, Box, () => this.useBox());
    this.addExecutor(ExecutorType.Activate, Rabbit, () => {
      if (this.searched >= 3) {
        return false;
      }
      this.ai.selectCard(World);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, World, () => this.useWorld());
    this.addExecutor(
      ExecutorType.Activate,
      Mage,
      () =>
        this.dynamicCard.location === CardLocation.Hand &&
        (!this.bot.hasInSpellZone(Scan) ||
          this.bot.graveyard.some((c) => c.isCode(Rabbit, Cat, Box))),
    );
    this.addExecutor(ExecutorType.Activate, Table, () => true);
    this.addExecutor(ExecutorType.Activate, Bookmark, () => true);
    this.addExecutor(
      ExecutorType.Activate,
      Terraform,
      () => !this.own(World) && !this.fieldWorld,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Prosperity,
      () =>
        !this.own(Rabbit) &&
        !this.fieldWorld &&
        !this.own(World) &&
        this.bot.extraDeck.length >= 6,
    );
    this.addExecutor(ExecutorType.Summon, Rabbit);
    this.addExecutor(
      ExecutorType.Summon,
      Cat,
      () => this.fieldWorld || this.enemy.getMonsterCount() === 0,
    );
    this.addTriBrigade();
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.isCode(Terror, SuperPoly, Typhoon) &&
        this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  get ourTurn() {
    return this.botDuel.player === 0;
  }

  get theirChain() {
    return this.botDuel.lastChainPlayer === 1;
  }

  get fieldWorld() {
    return this.bot.getSpells().some((c) => c.isFaceup() && c.isCode(World));
  }

  own(id) {
    return (
      this.bot.hasInHand(id) ||
      this.bot.hasInMonstersZone(id) ||
      this.bot.hasInSpellZone(id)
    );
  }

  get liveToon() {
    return this.bot
      .getMonsters()
      .some((c) => c.isFaceup() && c.isCode(Rabbit, Cat, Box));
  }

  threat() {
    return orderBy(
      this.enemy
        .getMonsters()
        .filter((c) => c.isFaceup() && !this.botDuel.chainTargets.includes(c)),
      down((c) => c.hasType(CardType.Effect) && !c.isDisabled()),
      down((c) => c.attack),
    )[0];
  }

  onNewTurn() {
    this.searched = 0;
    super.onNewTurn();
  }

  onChaining(player, card) {
    if (player === 0 && card != null) {
      if (card.isCode(Fuwalos)) {
        this.fuwalosTurn = this.botDuel.turn;
      }
      if (card.isCode(Droll)) {
        this.drollTurn = this.botDuel.turn;
      }
    }
    super.onChaining(player, card);
  }

  selectThreat() {
    const target = this.threat();
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  fuseEnemyMonsters() {
    const enemies = orderBy(
      this.enemy.getMonsters().filter((c) => c.isFaceup()),
      down((c) => c.attack),
    );
    for (let i = 0; i < enemies.length; i++) {
      for (let j = i + 1; j < enemies.length; j++) {
        const a = enemies[i];
        const b = enemies[j];
        let fusion = 0;
        if (
          a.race === b.race &&
          a.attribute === b.attribute &&
          a.id !== b.id &&
          this.bot.hasInExtra(11765832)
        ) {
          fusion = 11765832;
        } else if (
          a.race === b.race &&
          a.attribute !== b.attribute &&
          this.bot.hasInExtra(13243124)
        ) {
          fusion = 13243124;
        } else if (
          a.race !== b.race &&
          a.attribute === b.attribute &&
          this.bot.hasInExtra(31533473)
        ) {
          fusion = 31533473;
        } else if (
          a.hasAttribute(CardAttribute.Dark) &&
          b.hasAttribute(CardAttribute.Dark) &&
          this.bot.hasInExtra(27118421)
        ) {
          fusion = 27118421;
        } else if (
          ((a.hasRace(CardRace.Beast) && b.hasRace(CardRace.Fiend)) ||
            (a.hasRace(CardRace.Fiend) && b.hasRace(CardRace.Beast))) &&
          this.bot.hasInExtra(Chimera)
        ) {
          fusion = Chimera;
        }
        if (fusion === 0) {
          continue;
        }
        const discard = orderBy(
          this.bot.hand.filter((c) => c !== this.dynamicCard),
          down((c) => c.isCode(Kitt, Nervall)),
          down(
            (c) =>
              this.bot.hand.filter((other) => other.isCode(c.id)).length > 1,
          ),
        )[0];
        if (discard == null) {
          return false;
        }
        this.ai.selectCard(discard);
        this.ai.selectNextCard(fusion);
        this.ai.selectMaterials([a, b]);
        return true;
      }
    }
    return false;
  }

  useWorld() {
    if (this.activateDescription === stringId(World, 3)) {
      // A threatened Toon can dodge the resolving effect. On our own Mage search, reset Rabbit's soft once per turn.
      const threatened = this.botDuel.chainTargets.find(
        (c) => c.controller === 0 && c.isCode(Rabbit, Box, Cat),
      );
      const actor = this.botDuel.currentChain.at(-1);
      if (threatened != null && this.theirChain) {
        this.ai.selectCard(threatened);
        return true;
      }
      if (
        this.ourTurn &&
        this.searched < 3 &&
        actor != null &&
        actor.controller === 0 &&
        actor.isCode(Mage, Box) &&
        this.bot.hasInMonstersZone(Rabbit)
      ) {
        this.ai.selectCard(Rabbit);
        return true;
      }
      return false;
    }
    if (this.dynamicCard.location === CardLocation.Hand) {
      return !this.fieldWorld;
    }
    if (this.activateDescription === stringId(World, 1)) {
      return this.searched < 3;
    }
    return true;
  }

  useScan() {
    if (
      this.dynamicCard.location === CardLocation.Hand ||
      this.dynamicCard.isFacedown()
    ) {
      return true;
    }
    if (
      this.ourTurn ||
      this.botDuel.currentChain.length > 0 ||
      !this.fieldWorld
    ) {
      return false;
    }
    // Only name a publicly exposed, active monster. No inspection of face-down cards or the opponent's unrevealed hand.
    const target = this.threat();
    if (
      target?.data == null ||
      target.isDisabled() ||
      !target.hasType(CardType.Effect) ||
      target.hasType(CardType.Token)
    ) {
      return false;
    }
    // Mind Scan checks the original rule name at resolution. The core rejects a print ID that carries another rule name.
    let name = target.data.ruleCode;
    if (name === 0) {
      name = target.data.alias !== 0 ? target.data.alias : target.id;
    }
    this.ai.selectAnnounceID(name);
    return true;
  }

  useCat() {
    if (this.fieldWorld && this.enemy.getMonsterCount() > 0) {
      return true;
    }
    return (
      this.ourTurn &&
      this.fieldWorld &&
      ((this.bot.hasInMonstersZone(Rabbit) &&
        this.searched < 3 &&
        this.bot.hasInHand(Cat)) ||
        (this.bot.hasInMonstersZone(Ferrijit) && !this.own(Box)))
    );
  }

  useBox() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return this.fieldWorld;
    }
    let target = this.botDuel.chainTargets.find(
      (c) => c.controller === 1 && c.location === CardLocation.Grave,
    );
    if (
      target == null &&
      this.ourTurn &&
      this.bot.getRemainingCount(World, 3) === 0
    ) {
      target = this.bot.graveyard.find((c) => c.isCode(World));
    }
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  addTriBrigade() {
    this.addExecutor(ExecutorType.Activate, Fraktall, () => {
      if (
        this.dynamicCard.location === CardLocation.MonsterZone &&
        this.activateDescription === stringId(Fraktall, 1)
      ) {
        return this.useBeastLink();
      }
      this.ai.selectCard(Kitt, Nervall);
      return (
        this.bot.getRemainingCount(Kitt, 1) > 0 ||
        this.bot.getRemainingCount(Nervall, 1) > 0
      );
    });
    this.addExecutor(ExecutorType.Activate, Kitt, () => {
      if (this.dynamicCard.location !== CardLocation.Grave) {
        return this.useBeastLink();
      }
      this.ai.selectCard(Nervall, Springans);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Nervall, () => {
      if (this.dynamicCard.location !== CardLocation.Grave) {
        return this.useBeastLink();
      }
      this.ai.selectCard(Springans, Kitt, Fraktall);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Kitt);
    this.addExecutor(ExecutorType.Summon, Nervall);
    this.addExecutor(ExecutorType.Summon, Fraktall);
    this.addExecutor(ExecutorType.Activate, Springans, () => {
      this.ai.selectCard(Kitt, Nervall, Fraktall);
      return true;
    });
    this.addExecutor(ExecutorType.SpSummon, Springans);
    this.addExecutor(ExecutorType.SpSummon, Snatchy, () => {
      if (
        !this.bot.hasInMonstersZone(Springans) ||
        (!this.bot.hasInGraveyard(Kitt) && !this.bot.hasInGraveyard(Nervall))
      ) {
        return false;
      }
      this.ai.selectMaterials(Springans);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      Mouser,
      () => !this.own(Mouser) && !this.bot.hasInGraveyard(Mouser),
    );
    this.addExecutor(ExecutorType.Activate, Mouser, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        return this.selectThreat();
      }
      this.ai.selectCard(Kitt, Bucephalus, Nervall, Springans);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Bucephalus, () => {
      this.ai.selectCard(Chimera);
      return this.dynamicCard.location === CardLocation.Grave;
    });
    this.addExecutor(ExecutorType.Activate, Chimera, () => {
      if (
        this.ourTurn ||
        !this.bot.hasInGraveyard(Cat) ||
        !this.fieldWorld ||
        this.enemy.getMonsterCount() === 0
      ) {
        return false;
      }
      this.ai.selectCard(Cat);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Shuraig, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        this.ai.selectCard(Cat, Rabbit, Springans);
        return true;
      }
      return this.selectThreat();
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      Shuraig,
      () =>
        this.enemy.getMonsterCount() > 0 &&
        !this.bot.hasInMonstersZone(Shuraig),
    );
    this.addExecutor(ExecutorType.Activate, Ferrijit, () => {
      if (this.dynamicCard.location === CardLocation.Grave) {
        return this.bot.hand.length > 0;
      }
      this.ai.selectCard(Cat, Springans, Kitt, Rabbit);
      return true;
    });
    this.addExecutor(
      ExecutorType.SpSummon,
      Ferrijit,
      () =>
        this.bot.hasInHand(Cat) &&
        !this.own(Ferrijit) &&
        !this.bot.hasInMonstersZone(Cat),
    );
    this.addExecutor(ExecutorType.Activate, DoubleDragon, () => {
      const enemy = this.threat();
      const spent = this.bot.getMonsters().find((c) => c.isCode(Mouser));
      if (enemy == null || spent == null || !this.theirChain) {
        return false;
      }
      this.ai.selectCard(spent);
      this.ai.selectNextCard(enemy);
      return true;
    });
    this.addExecutor(
      ExecutorType.Activate,
      Rugal,
      () => !this.ourTurn && this.bot.hasInGraveyard(Nervall),
    );
    this.addExecutor(ExecutorType.Activate, 14883228, () => {
      const enemy = this.enemy
        .getSpells()
        .find(
          (c) =>
            c.isFaceup() &&
            (c.hasType(CardType.Continuous) || c.hasType(CardType.Field)),
        );
      if (enemy == null) {
        return false;
      }
      this.ai.selectCard(enemy);
      return true;
    });
  }

  useBeastLink() {
    const bodies = this.bot.graveyard.filter(
      (c) =>
        c.hasRace(CardRace.Beast) ||
        c.hasRace(CardRace.BeastWarrior) ||
        c.hasRace(CardRace.WingedBeast),
    ).length;
    this.banishCount =
      bodies >= 4 && this.bot.hasInExtra(Shuraig) && this.threat() != null
        ? 4
        : 2;
    return (
      bodies >= this.banishCount &&
      (this.banishCount === 4 ||
        this.bot.hasInExtra(DoubleDragon) ||
        this.bot.hasInExtra(Ferrijit))
    );
  }

  onSelectOption(options) {
    for (const option of [
      stringId(Rabbit, 3),
      stringId(Mage, this.bot.hasInSpellZone(Scan) ? 2 : 1),
      1153,
      stringId(Prosperity, 0),
    ]) {
      if (options.includes(option)) {
        return options.indexOf(option);
      }
    }
    return super.onSelectOption(options);
  }

  onSelectYesNo(desc) {
    if (desc === stringId(Box, 2) || desc === stringId(Mage, 3)) {
      return true;
    }
    return super.onSelectYesNo(desc);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    const actor = this.botDuel.currentChain.at(-1);
    if (
      actor == null ||
      actor.controller !== 0 ||
      cards.length === 0 ||
      cards.some((c) => c == null)
    ) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    if (
      actor.isCode(World, Table, Bookmark, Prosperity) &&
      hint === 506 &&
      min === 1 &&
      cards.every((c) => c.controller === 0 && c.location === CardLocation.Deck)
    ) {
      if (actor.isCode(World)) {
        this.searched++;
      }
      const order = [];
      // The exact pilot used World into Faceless Mage in eight winning matches.
      if (
        this.fieldWorld &&
        this.bot.hasInMonstersZone(Rabbit) &&
        !this.own(Mage) &&
        !this.own(Scan)
      ) {
        order.push(Mage);
      }
      if (
        !this.own(Bookmark) &&
        !this.bot.hasInGraveyard(Bookmark) &&
        !actor.isCode(Bookmark)
      ) {
        order.push(Bookmark);
      }
      if (!this.own(Rabbit)) {
        order.push(Rabbit);
      }
      if (!this.fieldWorld && !this.own(World) && !this.own(Rabbit)) {
        order.push(World);
      }
      if (!this.own(Scan) && !this.own(Mage)) {
        order.push(Mage);
      }
      if (!this.own(Cat)) {
        order.push(Cat);
      }
      if (!this.own(Box)) {
        order.push(Box);
      }
      order.push(...[Rabbit, Cat, World, Terror, Box, Mage, Table]);
      for (const id of order) {
        if (cards.some((c) => c.isCode(id))) {
          return [cards.find((c) => c.isCode(id))];
        }
      }
    }
    if (actor.isCode(Cat) && hint === 500) {
      const victim =
        orderBy(
          cards.filter((c) => c.controller === 1),
          down((c) => (c.isFaceup() ? c.attack : 0)),
        )[0] ??
        cards.find((c) => c.isCode(Ferrijit)) ??
        cards.find((c) => c.isCode(Rabbit));
      if (victim != null) {
        return [victim];
      }
    }
    if (actor.isCode(Cat) && hint === 509) {
      const target = cards.find((c) =>
        c.isCode(!this.ourTurn || this.searched >= 3 ? Box : Rabbit),
      );
      if (target != null) {
        return [target];
      }
    }
    if (
      actor.isCode(Kitt, Fraktall, Nervall) &&
      hint === 503 &&
      cards.every((c) => c.location === CardLocation.Grave) &&
      this.banishCount >= min &&
      this.banishCount <= max &&
      cards.length >= this.banishCount
    ) {
      return orderBy(
        cards,
        up((c) => (c.isCode(Chimera, Cat) ? 1 : 0)),
      ).slice(0, this.banishCount);
    }
    if (
      actor.isCode(Kitt, Fraktall, Nervall) &&
      hint === 509 &&
      cards.every((c) => c.location === CardLocation.Extra)
    ) {
      const target = cards.find((c) =>
        c.isCode(this.banishCount === 4 ? Shuraig : DoubleDragon),
      );
      if (target != null) {
        return [target];
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default RankedToonExecutor;
