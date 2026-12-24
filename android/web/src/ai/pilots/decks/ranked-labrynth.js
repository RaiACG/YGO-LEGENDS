// How to play TCG Ranked Labrynth.
import {
  CardLocation,
  CardRace,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, groups, orderBy, removeFrom, up } from "../lists.js";
const Welcome = 5380979;
const Big = 92714517;
const Trick = 80101899;
const Rollback = 6351147;
const Equation = 25096909;
const Daruma = 30748475;
const Overroot = 63086455;
const Prison = 20899496;
const Jack = 60990740;
const Stovie = 74018812;
const Chandra = 37629703;
const Crow = 63111591;
const Arianna = 1225009;
const Arias = 73602965;
const Lovely = 2347656;
const Lady = 81497285;
const Marrella = 64765016;
const Goat = 49299410;
const Imperm = 10045474;
const Punishment = 82956214;
const Ntss = 80532587;
const Garura = 11765832;

export class RankedLabrynthExecutor extends DefaultExecutor {
  equationChoices = [];
  returnValue = 0;
  rollbackCopy = 0;
  trickChoice = 0;
  returnStage = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Lady);
    // Omega dispatches activations by printed ID. Selection prompts also support the original ID.
    this.addExecutor(ExecutorType.Activate, 81497285);
    this.addExecutor(ExecutorType.Activate, Lovely);
    this.addExecutor(ExecutorType.Activate, 2347656);
    this.addExecutor(ExecutorType.Activate, Arianna);
    this.addExecutor(ExecutorType.Activate, Equation, () =>
      this.equationUseful(),
    );
    this.addExecutor(ExecutorType.Activate, Daruma, () => this.darumaUseful());
    this.addExecutor(ExecutorType.Activate, Imperm, () => this.impermUseful());
    this.addExecutor(ExecutorType.Activate, Punishment, () =>
      this.punishmentUseful(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Ntss,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Garura);
    this.addExecutor(
      ExecutorType.Activate,
      Overroot,
      () => this.overrootTarget() != null,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Prison,
      () => this.prisonTarget() != null,
    );
    this.addExecutor(ExecutorType.Activate, Crow, () => {
      if (this.bot.deck.length < 2) {
        return false;
      }
      const names = [
        ...new Set(
          this.bot.graveyard
            .concat(this.enemy.graveyard)
            .filter((c) => c.hasType(CardType.Trap))
            .map((c) => c.id),
        ),
      ].length;
      this.ai.selectNumber(
        Math.min(this.bot.deck.length - 1, Math.min(4, names + 1)),
      );
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Marrella, () =>
      this.dynamicCard.location === CardLocation.Grave
        ? this.bot.getMonsterCount() < 4 && this.enemy.battlingMonster != null
        : this.bot.deck.length > 0,
    );
    this.addExecutor(ExecutorType.Activate, Goat, () => this.goatUseful());
    this.addExecutor(
      ExecutorType.Activate,
      Welcome,
      () =>
        this.dynamicCard.location === CardLocation.SpellZone &&
        this.bot.getMonsterCount() === 0 &&
        this.backrow(Big),
    );
    this.addExecutor(ExecutorType.Activate, Big, () => this.bigUseful());
    this.addExecutor(
      ExecutorType.Activate,
      Welcome,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        !this.backrow(Big) ||
        this.enemyTurn ||
        this.targeted ||
        !this.bot.hasInMonstersZone(Arianna),
    );
    this.addExecutor(ExecutorType.Activate, Rollback, () =>
      this.rollbackUseful(),
    );
    this.addExecutor(ExecutorType.Activate, Trick, () => this.trickUseful());
    this.addExecutor(
      ExecutorType.Activate,
      Jack,
      () =>
        this.dynamicCard.location !== CardLocation.Grave ||
        (this.enemyTurn && this.bot.getSpellCountWithoutField() < 5),
    );
    this.addExecutor(ExecutorType.Activate, Stovie, () => this.furniture());
    this.addExecutor(ExecutorType.Activate, Chandra, () => this.furniture());
    this.addExecutor(
      ExecutorType.Activate,
      Arias,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        (this.bot.hand.some(
          (c) => this.normalTrap(c) && this.canUseTrap(c.id),
        ) &&
          this.bot.getSpellCountWithoutField() < 5) ||
        (this.bot.hand.some((c) => c.isCode(Arianna, Lovely, Lady)) &&
          !this.bot.hasInMonstersZone(Arianna)),
    );
    this.addExecutor(ExecutorType.Summon, Arianna);
    this.addExecutor(
      ExecutorType.Summon,
      Stovie,
      () =>
        !this.enemyTurn &&
        this.backrow(Big) &&
        this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(
      ExecutorType.MonsterSet,
      Jack,
      () =>
        this.bot.getMonsterCount() === 0 &&
        !this.bot.hasInHand(Stovie) &&
        !this.bot.hasInHand(Chandra),
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.dynamicCard.hasType(CardType.Trap) &&
        this.bot.getSpellCountWithoutField() <
          (this.backrow(Big) || this.backrow(Welcome) ? 5 : 4) &&
        (!this.dynamicCard.isCode(Rollback) ||
          this.bot.hand.filter((c) => c.isCode(Rollback)).length > 1 ||
          !this.bot.hand.some((c) => c.isCode(Stovie, Chandra))),
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  get enemyTurn() {
    return this.botDuel.player === 1;
  }

  get threat() {
    return (
      this.enemy.battlingMonster != null ||
      this.enemy
        .getMonsters()
        .some(
          (c) =>
            c.isFaceup() &&
            (c.attack >= 2400 || c.isFloodgate() || c.isMonsterDangerous()),
        )
    );
  }

  get targeted() {
    return this.botDuel.chainTargets.includes(this.dynamicCard);
  }

  backrow(id) {
    return this.bot.hasInSpellZone(id);
  }

  chainHas(id) {
    return this.botDuel.currentChain.some(
      (c) => c.controller === 0 && c.isCode(id),
    );
  }

  normalTrap(c) {
    return (
      c.hasType(CardType.Trap) &&
      !c.hasType(CardType.Continuous) &&
      !c.hasType(CardType.Counter)
    );
  }

  furniture() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return true;
    }
    if (
      this.bot.getSpellCountWithoutField() >= 5 ||
      (this.backrow(Big) && this.backrow(Welcome))
    ) {
      return false;
    }
    const discard = orderBy(
      this.bot.hand.filter((c) => c !== this.dynamicCard),
      up((a) => this.discardPriority(a)),
    )[0];
    if (
      discard == null ||
      (this.backrow(Big) && this.discardPriority(discard) >= 6)
    ) {
      return false;
    }
    this.ai.selectCard(discard);
    this.ai.selectNextCard(
      !this.backrow(Big) ? Big : Welcome,
      !this.backrow(Big) ? Welcome : Big,
    );
    return true;
  }

  discardPriority(c) {
    if (c.isCode(Jack, Rollback)) {
      return 0;
    }
    if (this.bot.hand.filter((h) => h.isCode(c.id)).length > 1) {
      return 1;
    }
    if (c.isCode(Goat, Stovie, Chandra)) {
      return 2;
    }
    if (c.isCode(Lovely)) {
      return 3;
    }
    if (c.isCode(Big, Arianna, Lady)) {
      return 8;
    }
    return 5;
  }

  bigUseful() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      let bounce = this.botDuel.chainTargets.find(
        (c) =>
          c.controller === 0 &&
          c.location === CardLocation.MonsterZone &&
          c.isFaceup() &&
          c.hasRace(CardRace.Fiend),
      );
      if (
        this.bot
          .getMonsters()
          .some(
            (c) => c.isFaceup() && c.level >= 8 && c.hasRace(CardRace.Fiend),
          )
      ) {
        const enemy = orderBy(
          this.enemy.getMonsters().filter((c) => !c.isShouldNotBeTarget()),
          down((c) => c.isFloodgate() || c.isMonsterDangerous()),
          down((c) => c.attack),
        )[0];
        if (
          enemy != null &&
          (this.threat || this.enemy.getMonsterCount() >= 2 || !this.enemyTurn)
        ) {
          bounce = enemy;
        }
      }
      if (bounce == null) {
        return false;
      }
      this.ai.selectCard(bounce);
      return true;
    }
    return (
      this.targeted ||
      this.bot.getMonsterCount() > 0 ||
      !this.enemyTurn ||
      this.botDuel.lastChainPlayer === 1 ||
      this.enemy.getMonsterCount() > 0
    );
  }

  darumaUseful() {
    // One copy already covers this board. Reconsider only if the opponent adds a chain link.
    if (
      this.chainHas(Daruma) &&
      this.botDuel.currentChain.at(-1).controller === 0
    ) {
      return false;
    }
    const theirs = this.enemy.getMonsters().filter((c) => c.isFaceup());
    if (theirs.length === 0) {
      return false;
    }
    const ours = this.bot.getMonsters().filter((c) => c.isFaceup());
    // Sending the remaining face-up cards requires actually flipping at least one monster.
    if (
      !theirs
        .concat(ours)
        .some((c) => !c.hasType(CardType.Link) && !c.hasType(CardType.Token))
    ) {
      return false;
    }
    return (
      theirs.length >= 2 ||
      this.enemy.battlingMonster != null ||
      theirs.some(
        (c) =>
          c.isMonsterDangerous() ||
          c.isFloodgate() ||
          (c.hasType(CardType.Link) && c.attack >= 2000),
      )
    );
  }

  boardValue(c) {
    return c.hasType(CardType.Link)
      ? 0
      : c.hasType(CardType.Xyz)
        ? c.rank
        : c.level;
  }

  faceValue(c) {
    return this.boardValue(c) > 0 ? this.boardValue(c) : (c.data?.level ?? 0);
  }

  returnPair(cards, value) {
    const pool = [...cards];
    for (const f of pool.filter((c) => c.hasType(CardType.Fusion))) {
      const x = pool.find(
        (c) =>
          c.hasType(CardType.Xyz) &&
          this.faceValue(f) + this.faceValue(c) === value,
      );
      if (x != null) {
        return [f, x];
      }
    }
    return null;
  }

  extraInventory() {
    const visible = this.bot.extraDeck.filter((c) => c.id !== 0);
    if (
      visible.length === this.bot.extraDeck.length ||
      this.deck == null ||
      this.deck.extra == null
    ) {
      return visible;
    }
    // The room can send unidentified placeholders for our own face-down Extra Deck.
    // Infer only when the registered list and all known departures account for every slot.
    const remaining = [...this.deck.extra];
    const outside = this.bot.banished
      .concat(this.bot.graveyard)
      .concat(this.bot.getMonsters())
      .concat(this.bot.getSpells())
      .concat(this.enemy.getMonsters())
      .concat(this.enemy.getSpells())
      .filter((c) => c.owner === 0);
    for (const c of outside) {
      removeFrom(remaining, c.id);
    }
    if (remaining.length !== this.bot.extraDeck.length) {
      return visible;
    }
    for (const c of visible) {
      if (!removeFrom(remaining, c.id)) {
        return visible;
      }
    }
    visible.push(
      ...remaining.map((id) => new BotClientCard(id, CardLocation.Extra, -1)),
    );
    return visible;
  }

  equationPlan(requireWipe) {
    const total = this.bot.getFieldHandCount() + this.enemy.getFieldHandCount();
    const levels = [
      ...new Set(
        this.enemy
          .getMonsters()
          .filter((c) => c.isFaceup())
          .map((a) => this.boardValue(a))
          .filter((v) => v > 0),
      ),
    ];
    const banished = this.bot.banished.filter((c) => c.isFaceup());
    const inventory = this.extraInventory();
    for (const group of groups(
      inventory.filter((c) => c.hasType(CardType.Xyz)),
      (a) => this.faceValue(a),
    )) {
      const pair = group.slice(0, 2);
      if (pair.length !== 2) {
        continue;
      }
      for (const fusion of inventory.filter(
        (c) =>
          c.hasType(CardType.Fusion) &&
          this.faceValue(c) + 2 * group.key === total,
      )) {
        const cost = [pair[0], pair[1], fusion];
        if (
          !requireWipe ||
          levels.some((v) => this.returnPair(banished.concat(cost), v) != null)
        ) {
          return cost;
        }
      }
    }
    return null;
  }

  equationUseful() {
    return (
      this.equationPlan(true) != null &&
      (this.enemy.getMonsterCount() + this.enemy.getSpells().length >= 2 ||
        this.threat ||
        this.targeted)
    );
  }

  impermUseful() {
    return (
      (this.botDuel.lastChainPlayer === 1 &&
        this.botDuel.currentChain.length > 0 &&
        this.enemy.getMonsters().includes(this.botDuel.currentChain.at(-1)) &&
        !this.botDuel.currentChain.at(-1).isDisabled()) ||
      (!this.enemyTurn &&
        this.enemy
          .getMonsters()
          .some((c) => c.isFaceup() && c.isFloodgate() && !c.isDisabled()))
    );
  }

  overrootTarget() {
    return this.enemy.graveyard.length === 0
      ? null
      : this.util.getBestEnemyCard();
  }

  prisonTarget() {
    return this.enemy.graveyard.find(
      (g) =>
        g.hasType(CardType.Monster) &&
        this.enemy
          .getMonsters()
          .some(
            (c) =>
              c.isFaceup() &&
              c.race === g.race &&
              (this.threat || !this.enemyTurn),
          ),
    );
  }

  punishmentTarget() {
    return orderBy(
      this.enemy
        .getMonsters()
        .filter(
          (c) =>
            c.isFaceup() &&
            !c.isShouldNotBeTarget() &&
            this.extraInventory().some(
              (e) => (e.data?.attack ?? -1) >= c.attack,
            ),
        ),
      down((c) => c.isFloodgate() || c.isMonsterDangerous()),
      down((c) => c.attack),
    )[0];
  }

  punishmentUseful() {
    const target = this.punishmentTarget();
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    const fodder = orderBy(
      this.extraInventory().filter(
        (c) => (c.data?.attack ?? -1) >= target.attack,
      ),
      down((c) => c.isCode(Ntss) && this.enemy.getFieldCount() >= 2),
      down((c) => c.isCode(Garura)),
      up((c) => c.isCode(47506081)),
      up((c) => c.data.attack),
    )[0];
    this.ai.selectNextCard(fodder.id);
    return true;
  }

  goatUseful() {
    if (!this.enemyTurn) {
      return false;
    }
    if (this.dynamicCard.location !== CardLocation.Grave) {
      // A publicly activated Engraver searches Sanct or Tract. Requiem is their common Link-1 line.
      if (
        !this.botDuel.currentChain.some(
          (c) => c.controller === 1 && c.isCode(60764609),
        ) ||
        this.enemy.getMonsters().some((c) => c.isCode(2463794)) ||
        this.enemy.graveyard.some((c) => c.isCode(2463794))
      ) {
        return false;
      }
      this.ai.selectAnnounceID(2463794);
      return true;
    }
    // The grave effect prevents future activations in the Monster Zone. It cannot negate a chain link.
    const target = orderBy(
      this.enemy
        .getMonsters()
        .filter(
          (c) =>
            c.isFaceup() &&
            c.hasType(CardType.Effect) &&
            !c.isDisabled() &&
            !this.botDuel.currentChain.includes(c),
        ),
      down((c) => c.isMonsterDangerous()),
      down((c) => c.attack),
    )[0];
    if (target == null) {
      return false;
    }
    this.ai.selectAnnounceID(target.id);
    return true;
  }

  canUseTrap(id) {
    switch (id) {
      case Equation: {
        return this.equationUseful();
      }
      case Daruma: {
        return this.darumaUseful();
      }
      case Overroot: {
        return this.overrootTarget() != null;
      }
      case Prison: {
        return this.prisonTarget() != null;
      }
      case Imperm: {
        return this.impermUseful();
      }
      case Crow: {
      }
      case Marrella: {
        return this.bot.deck.length > 1;
      }
      case Big: {
      }
      case Welcome: {
        return true;
      }
      default: {
        return false;
      }
    }
  }

  trickUseful() {
    if (
      !this.targeted &&
      this.enemyTurn &&
      ((this.backrow(Equation) && this.equationUseful()) ||
        (this.backrow(Daruma) && this.darumaUseful()))
    ) {
      return false;
    }
    this.trickChoice = [
      Equation,
      Daruma,
      Imperm,
      Overroot,
      Big,
      Welcome,
      Crow,
      Marrella,
    ].find(
      (id) =>
        !this.backrow(id) &&
        this.bot.getRemainingCount(
          id,
          this.deck?.main.filter((c) => c === id).length ??
            (id === Big || id === Crow || id === Equation ? 3 : 2),
        ) >= 2 &&
        this.canUseTrap(id),
    );
    if (
      this.trickChoice === 0 ||
      (!this.enemyTurn &&
        !this.targeted &&
        (this.backrow(Big) || this.backrow(Welcome)))
    ) {
      return false;
    }
    this.ai.selectCard(this.trickChoice);
    this.ai.selectNextCard(this.trickChoice);
    return true;
  }

  rollbackUseful() {
    const gy =
      this.dynamicCard.location === CardLocation.Grave
        ? this.bot.graveyard
        : this.enemy.graveyard;
    this.rollbackCopy = [Equation, Daruma, Big, Welcome, Crow, Marrella].find(
      (id) => gy.some((c) => c.isCode(id)) && this.canUseTrap(id),
    );
    if (this.rollbackCopy === 0) {
      return false;
    }
    this.ai.selectCard(gy.find((c) => c.isCode(this.rollbackCopy)));
    return true;
  }

  onChainEnd() {
    super.onChainEnd();
    this.rollbackCopy = 0;
    this.returnValue = 0;
    this.returnStage = false;
    this.equationChoices.length = 0;
  }

  onSelectYesNo(desc) {
    if (desc === stringId(Equation, 1)) {
      return this.enemy.getMonsters().some(
        (c) =>
          c.isFaceup() &&
          this.boardValue(c) > 0 &&
          this.returnPair(
            this.bot.banished.filter((b) => b.isFaceup()),
            this.boardValue(c),
          ) != null,
      );
    }
    return super.onSelectYesNo(desc);
  }

  onSelectOption(options) {
    if (
      this.chainHas(Crow) ||
      (this.chainHas(Rollback) && this.rollbackCopy === Crow)
    ) {
      const summon = options.indexOf(stringId(Crow, 2)),
        set = options.indexOf(stringId(Crow, 3));
      if (set >= 0 && (this.enemyTurn || summon < 0)) {
        return set;
      }
      if (summon >= 0) {
        return summon;
      }
    }
    if (
      this.chainHas(Arias) &&
      options.includes(1153) &&
      this.bot.hand.some((c) => this.normalTrap(c) && this.canUseTrap(c.id))
    ) {
      return options.indexOf(1153);
    }
    return super.onSelectOption(options);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards == null || cards.length === 0) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    if (min === 1 && max === 1) {
      if (
        this.chainHas(Marrella) ||
        (this.chainHas(Rollback) && this.rollbackCopy === Marrella)
      ) {
        if (
          cards.every(
            (c) =>
              c.controller === 0 &&
              c.location === CardLocation.Deck &&
              this.normalTrap(c),
          )
        ) {
          const order =
            this.bot.graveyard.some((c) =>
              c.isCode(Big, Welcome, Daruma, Equation),
            ) ||
            this.bot.hand.some((c) => c.isCode(Big, Welcome)) ||
            this.backrow(Big) ||
            this.backrow(Welcome)
              ? [Rollback, Big, Goat, Welcome]
              : [Big, Rollback, Goat, Welcome];
          const useful = order
            .filter((id) => !this.bot.hasInGraveyard(id))
            .map((id) => cards.find((c) => c.isCode(id)))
            .find((c) => c != null);
          if (useful != null) {
            return [useful];
          }
        }
      }
      if (
        this.chainHas(Crow) ||
        (this.chainHas(Rollback) && this.rollbackCopy === Crow)
      ) {
        const best = [
          Lovely,
          Lady,
          Arianna,
          Equation,
          Daruma,
          Big,
          Overroot,
          Welcome,
          Trick,
        ]
          .filter(
            (id) => (id !== Daruma && id !== Equation) || this.canUseTrap(id),
          )
          .map((id) => cards.find((c) => c.isCode(id)))
          .find((c) => c != null);
        if (
          best != null &&
          cards.every(
            (c) => c.location === CardLocation.Grave && c.controller === 0,
          )
        ) {
          return [best];
        }
      }
      if (cards.every((c) => c.controller === 1)) {
        if (
          this.dynamicCard?.isCode(Overroot) === true &&
          cards.every((c) => c.location === CardLocation.Grave)
        ) {
          return [
            orderBy(
              cards,
              down(
                (c) => c.hasType(CardType.Monster) && !c.hasType(CardType.Flip),
              ),
              up((c) => c.attack),
            )[0],
          ];
        }
        const choice =
          this.dynamicCard?.isCode(Overroot, Ntss) === true
            ? this.util.getBestEnemyCard()
            : this.dynamicCard?.isCode(Prison) === true
              ? this.prisonTarget()
              : this.dynamicCard?.isCode(Imperm) === true
                ? this.botDuel.currentChain.at(-1)
                : null;
        if (choice != null && cards.includes(choice)) {
          return [choice];
        }
      }
    }
    const equation =
      this.chainHas(Equation) ||
      (this.chainHas(Rollback) && this.rollbackCopy === Equation);
    if (
      equation &&
      cards.every(
        (c) => c.controller === 1 && c.location === CardLocation.MonsterZone,
      )
    ) {
      const foe = cards.find(
        (c) =>
          c.isFaceup() &&
          this.boardValue(c) > 0 &&
          this.returnPair(
            this.bot.banished.filter((b) => b.isFaceup()),
            this.boardValue(c),
          ) != null,
      );
      if (foe != null) {
        this.returnValue = this.boardValue(foe);
        return [foe];
      }
    }
    if (
      equation &&
      cards.every((c) => c.controller === 0) &&
      (cards.every((c) => this.bot.extraDeck.includes(c)) ||
        cards.every((c) => this.bot.banished.includes(c)))
    ) {
      const recycle = cards.every((c) => this.bot.banished.includes(c));
      if (recycle !== this.returnStage) {
        this.returnStage = recycle;
        this.equationChoices.length = 0;
      }
      if (this.equationChoices.length === 0 && min > 0) {
        const plan = recycle
          ? this.returnPair(
              this.bot.banished.filter((c) => c.isFaceup()),
              this.returnValue,
            )
          : (this.equationPlan(true) ?? this.equationPlan(false));
        if (plan != null) {
          this.equationChoices.push(...plan);
        }
      }
      const chosen = [];
      for (const p of this.equationChoices) {
        const candidate = cards.find(
          (c) => c.id === p.id && !chosen.includes(c),
        );
        if (candidate != null) {
          chosen.push(candidate);
        }
        if (chosen.length === max) {
          break;
        }
      }
      if (chosen.length >= min) {
        for (const c of chosen) {
          this.equationChoices.splice(
            this.equationChoices.findIndex((p) => p.id === c.id),
            1,
          );
        }
        return chosen;
      }
    }
    const big =
      this.chainHas(Big) ||
      (this.chainHas(Rollback) && this.rollbackCopy === Big);
    if (
      big &&
      cards.every(
        (c) => c.controller === 0 && c.location === CardLocation.MonsterZone,
      )
    ) {
      const bounce = orderBy(
        cards,
        down((c) => this.botDuel.chainTargets.includes(c)),
        down((c) => c.isCode(Arianna, Stovie, Chandra)),
        up((c) => c.attack),
      )[0];
      if (min <= 1) {
        return [bounce];
      }
    }
    if (
      (big ||
        this.chainHas(Welcome) ||
        (this.chainHas(Rollback) && this.rollbackCopy === Welcome)) &&
      cards.every(
        (c) =>
          c.controller === 0 &&
          c.hasType(CardType.Monster) &&
          c.location !== CardLocation.MonsterZone,
      )
    ) {
      const welcomeOrder =
        big && this.bot.getMonsterCount() === 0
          ? [Arianna, Lady, Lovely, Stovie]
          : !this.bot.hasInMonstersZone(Lovely) && (big || this.backrow(Big))
            ? [Lovely, Arianna, Lady, Stovie]
            : [Arianna, Lady, Lovely, Stovie];
      const summon = welcomeOrder
        .map((id) => cards.find((c) => c.isCode(id)))
        .find((c) => c != null);
      if (summon != null && min <= 1) {
        return [summon];
      }
    }
    if (
      (this.chainHas(Lady) ||
        this.chainHas(Lovely) ||
        this.chainHas(Arias) ||
        this.chainHas(Trick)) &&
      cards.every((a) => this.normalTrap(a)) &&
      min === 1
    ) {
      const order = this.chainHas(Trick)
        ? [this.trickChoice]
        : [Equation, Daruma, Imperm, Overroot, Big, Welcome, Crow, Trick];
      const trap = order
        .filter(
          (id) => !this.backrow(id) && (id === Trick || this.canUseTrap(id)),
        )
        .map((id) => cards.find((c) => c.isCode(id)))
        .find((c) => c != null);
      if (trap != null) {
        return [trap];
      }
    }
    if (
      this.chainHas(Arianna) &&
      cards.every(
        (c) => c.controller === 0 && c.location === CardLocation.Deck,
      ) &&
      min === 1
    ) {
      const order = this.bot.hand.some(
        (c) => this.normalTrap(c) && this.canUseTrap(c.id),
      )
        ? [Arias, Big, Stovie, Lady, Chandra]
        : this.backrow(Big) || this.bot.hasInHand(Big)
          ? [Lady, Stovie, Chandra, Arias]
          : [Big, Stovie, Chandra, Lady, Arias];
      const add = order
        .filter((id) => !this.bot.hasInHand(id))
        .map((id) => cards.find((c) => c.isCode(id)))
        .find((c) => c != null);
      if (add != null) {
        return [add];
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default RankedLabrynthExecutor;
