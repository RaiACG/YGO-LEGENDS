// How to play TCG Ranked Magical Musket.
import {
  CardLocation,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, up } from "../lists.js";
const Starfire = 31629407;
const Caspar = 32841045;
const Doc = 68246154;
const Max = 71791814;
const Desperado = 20745268;
const Cross = 93356623;
const LastStand = 29628180;
const Kidbrave = 5230799;
const Calamity = 68024506;
const Engraver = 60764609;
const Tract = 98567237;
const Sanct = 35552985;
const Paradise = 99989863;
const Lurrie = 97651498;
const Crimson = 28803166;
const Requiem = 2463794;
const Sequence = 49867899;
const Lacrima = 46640168;
const Desirae = 82135803;
const Agnumday = 32991300;
const Fallen = 30271097;
const Dogma = 76666602;
const Ecclesia = 78397661;
const LittleKnight = 29301450;
const Muckraker = 71607202;
const Typhon = 93039339;
const Nibiru = 27204311;
const ChaosAngel = 22850702;
const Duster = 18144506;
function onField(c) {
  return (
    c.location === CardLocation.MonsterZone ||
    c.location === CardLocation.SpellZone
  );
}
function isMusketeer(c) {
  return c != null && c.isCode(Starfire, Caspar, Doc, Kidbrave, Calamity, Max);
}

export class RankedMagicalMusketExecutor extends DefaultExecutor {
  usedColumns = new Set();
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, LastStand, () => this.enemyChain());
    this.addExecutor(ExecutorType.Activate, Cross, () => this.crossTarget());
    this.addExecutor(ExecutorType.Activate, Desperado, () =>
      this.desperadoTarget(),
    );
    for (const id of [14558127, 14558127]) {
      this.addExecutor(
        ExecutorType.Activate,
        id,
        () => this.enemyChain() && this.defaultAshBlossomAndJoyousSpring(),
      );
    }
    this.addExecutor(
      ExecutorType.Activate,
      59438930,
      () => this.enemyChain() && this.defaultGhostOgreAndSnowRabbit(),
    );
    for (const id of [42141493, 84192580]) {
      this.addExecutor(
        ExecutorType.Activate,
        id,
        () => this.botDuel.player === 1,
      );
    }
    this.addExecutor(ExecutorType.Activate, 10045474, () =>
      this.defaultInfiniteImpermanence(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Nibiru,
      () =>
        this.botDuel.player === 1 &&
        this.enemy.getMonsterCount() > 0 &&
        (this.bot.getMonsterCount() === 0 ||
          this.enemy.getMonsterCount() > this.bot.getMonsterCount()),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Duster,
      () => this.enemy.getSpellCountWithoutField() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Desirae, () => this.useDesirae());
    this.addExecutor(ExecutorType.Activate, Fallen, () => this.useFallen());
    this.addExecutor(
      ExecutorType.Activate,
      Paradise,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.enemy.getFieldCount() >= Math.max(2, this.bot.getFieldCount() - 1),
    );
    this.addExecutor(ExecutorType.Activate, Calamity);
    this.addExecutor(ExecutorType.Activate, Kidbrave, () => this.useKidbrave());
    this.addExecutor(ExecutorType.Activate, Max);
    this.addExecutor(ExecutorType.Activate, Starfire);
    this.addExecutor(ExecutorType.Activate, Caspar);
    this.addExecutor(ExecutorType.Activate, Doc);
    // Give Tract a live Musketeer column before starting the Fiendsmith line.
    this.addExecutor(ExecutorType.Summon, Starfire);
    this.addExecutor(ExecutorType.Summon, Caspar);
    this.addExecutor(ExecutorType.Summon, Doc);
    this.addExecutor(ExecutorType.Summon, Kidbrave);
    this.addExecutor(ExecutorType.Summon, Calamity);
    this.addExecutor(ExecutorType.Activate, Engraver, () => this.useEngraver());
    this.addExecutor(
      ExecutorType.Activate,
      Tract,
      () =>
        this.dynamicCard.location !== CardLocation.Grave ||
        (!this.bot.hasInMonstersZone(Sequence) &&
          !this.hasMusketInterruption()),
    );
    this.addExecutor(ExecutorType.Activate, Lurrie);
    this.addExecutor(ExecutorType.Activate, Sanct);
    this.addExecutor(ExecutorType.Activate, Requiem, () => this.useRequiem());
    this.addExecutor(ExecutorType.Activate, Crimson);
    this.addExecutor(ExecutorType.Activate, Sequence);
    this.addExecutor(ExecutorType.Activate, Lacrima);
    this.addExecutor(ExecutorType.Activate, Agnumday);
    this.addExecutor(
      ExecutorType.SpSummon,
      Max,
      () => this.enemy.getFieldCount() > 0 && !this.bot.hasInMonstersZone(Max),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Requiem,
      () => this.allowMusketMaterial() && !this.bot.hasInMonstersZone(Requiem),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Sequence,
      () => this.allowMusketMaterial() && !this.bot.hasInMonstersZone(Sequence),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Agnumday,
      () =>
        this.bot.graveyard.some((c) => c.isCode(Desirae, Lacrima)) &&
        this.allowMusketMaterial(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      LittleKnight,
      () => this.enemy.getFieldCount() > 0 && this.allowMusketMaterial(),
    );
    this.addExecutor(ExecutorType.Activate, LittleKnight, () =>
      this.useLittleKnight(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Muckraker,
      () =>
        this.allowMusketMaterial() &&
        this.bot.hand.length > 0 &&
        this.bot.graveyard.some((c) => c.isCode(Desirae, Max, Engraver)),
    );
    this.addExecutor(ExecutorType.Activate, Muckraker);
    this.addExecutor(
      ExecutorType.SpSummon,
      ChaosAngel,
      () => this.allowMusketMaterial() && this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      ChaosAngel,
      () => this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Typhon,
      () => this.enemy.getMonsterCount() > 0 && this.bot.getMonsterCount() <= 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Typhon,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Dogma);
    this.addExecutor(
      ExecutorType.Activate,
      Ecclesia,
      () =>
        this.dynamicCard.location === CardLocation.Grave &&
        this.enemy.getFieldCount() > 0,
    );
    this.addExecutor(ExecutorType.Summon, Crimson);
    this.addExecutor(
      ExecutorType.SpellSet,
      () =>
        this.bot.getSpellCountWithoutField() < 4 &&
        (this.dynamicCard.isCode(Paradise, Fallen, 10045474) ||
          (this.dynamicCard.isCode(Desperado, Cross, LastStand) &&
            !this.bot.getMonsters().some(isMusketeer))),
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  enemyChain() {
    return this.botDuel.lastChainPlayer === 1;
  }

  hasMusketInterruption() {
    return this.bot.hand.some((c) => c.isCode(Cross, Desperado, LastStand));
  }

  allowMusketMaterial() {
    return (
      !this.hasMusketInterruption() ||
      this.bot.getMonsters().filter(isMusketeer).length !== 1 ||
      this.bot.getMonsters().filter((c) => !isMusketeer(c)).length >= 2
    );
  }

  useKidbrave() {
    if (this.bot.deck.length < 2) {
      return false;
    }
    const discard = orderBy(
      this.bot.hand.filter(
        (c) => isMusketeer(c) || c.isCode(Cross, Desperado, LastStand),
      ),
      down(
        (c) => this.bot.hand.filter((other) => other.id === c.id).length > 1,
      ),
      down(isMusketeer),
    )[0];
    if (
      discard == null ||
      (!isMusketeer(discard) &&
        this.bot.hand.filter((c) => c.isCode(Cross, Desperado, LastStand))
          .length <= 1)
    ) {
      return false;
    }
    this.ai.selectCard(discard);
    return true;
  }

  opposingEffect() {
    return this.enemyChain() ? this.botDuel.currentChain.at(-1) : null;
  }

  crossTarget() {
    let target = this.opposingEffect();
    if (
      target == null ||
      target.location !== CardLocation.MonsterZone ||
      !target.isFaceup() ||
      target.isDisabled()
    ) {
      target =
        this.bot.battlingMonster != null || this.enemy.battlingMonster != null
          ? this.enemy.battlingMonster
          : null;
    }
    if (target == null || !target.isFaceup()) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  desperadoTarget() {
    if (this.botDuel.lastChainPlayer === 0) {
      return false;
    }
    const target = this.util.getBestEnemyCard(true, true);
    if (target == null || !target.isFaceup()) {
      return false;
    }
    // Destroying an activated ordinary Spell/Trap does not interrupt its resolution.
    if (
      target === this.opposingEffect() &&
      target.hasType(CardType.Spell | CardType.Trap) &&
      !target.hasType(
        CardType.Continuous |
          CardType.Field |
          CardType.Equip |
          CardType.Pendulum,
      )
    ) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  useDesirae() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return this.enemy.getFieldCount() > 0;
    }
    const target = this.opposingEffect();
    if (
      target == null ||
      !target.isFaceup() ||
      !onField(target) ||
      target.isDisabled()
    ) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  useFallen() {
    const target = orderBy(
      this.enemy
        .getMonsters()
        .concat(this.enemy.getSpells())
        .filter((c) => c.isFaceup()),
      down((c) => c.hasType(CardType.Continuous | CardType.Field)),
      down((c) => c.attack),
    )[0];
    if (target == null || this.botDuel.lastChainPlayer === 0) {
      return false;
    }
    if (
      target === this.opposingEffect() &&
      target.hasType(CardType.Spell | CardType.Trap) &&
      !target.hasType(
        CardType.Continuous |
          CardType.Field |
          CardType.Equip |
          CardType.Pendulum,
      )
    ) {
      return false;
    }
    this.ai.selectOption(0);
    this.ai.selectCard(Dogma, Ecclesia);
    this.ai.selectNextCard(target);
    return true;
  }

  useRequiem() {
    if (this.activateDescription === stringId(Requiem, 1)) {
      if (!this.bot.hasInMonstersZone(Desirae)) {
        return false;
      }
      this.ai.selectCard(Desirae);
      return true;
    }
    // When the fusion line is unavailable, a live Requiem can bring out Crimson
    // on their turn to send Paradise before the opponent's next Special Summon.
    return (
      this.botDuel.player === 1 ||
      this.enemy.getFieldCount() > 0 ||
      this.bot.getMonsterCount() > 1 ||
      this.bot.graveyard.some((c) => c.isCode(Engraver)) ||
      this.bot.hasInHand(Engraver)
    );
  }

  useEngraver() {
    if (this.dynamicCard.location !== CardLocation.MonsterZone) {
      return true;
    }
    return (
      this.enemy.getMonsterCount() > 0 &&
      this.bot.getSpells().some((c) => c.isCode(Requiem, Sequence, Agnumday))
    );
  }

  useLittleKnight() {
    if (this.activateDescription === stringId(LittleKnight, 1)) {
      return this.enemyChain() && this.enemy.getMonsterCount() > 0;
    }
    return this.enemy.getFieldCount() > 0;
  }

  onNewTurn() {
    this.usedColumns.clear();
    super.onNewTurn();
  }

  onChaining(player, card) {
    if (player === 0 && isMusketeer(card)) {
      this.usedColumns.add(card.id);
    }
    super.onChaining(player, card);
  }

  onSelectPlace(cardId, player, location, available) {
    if (player !== 0) {
      return super.onSelectPlace(cardId, player, location, available);
    }
    if (location === CardLocation.SpellZone) {
      for (const id of [Starfire, Caspar, Calamity, Doc, Kidbrave]) {
        for (let z = 0; z < 5; z++) {
          if (
            !this.usedColumns.has(id) &&
            (available & (1 << z)) !== 0 &&
            this.bot.monsterZone[z]?.isCode(id) === true
          ) {
            return 1 << z;
          }
        }
      }
    }
    if (
      location === CardLocation.MonsterZone &&
      (cardId === Starfire ||
        cardId === Caspar ||
        cardId === Doc ||
        cardId === Calamity ||
        cardId === Kidbrave)
    ) {
      for (const z of [2, 0, 4, 1, 3]) {
        if ((available & (1 << z)) !== 0 && this.bot.spellZone[z] == null) {
          return 1 << z;
        }
      }
    }
    return super.onSelectPlace(cardId, player, location, available);
  }

  pick(cards, n, ...ids) {
    return orderBy(
      cards,
      up((c) => {
        const index = ids.findIndex((id) => id !== 0 && c.isCode(id));
        return index < 0 ? ids.length : index;
      }),
    ).slice(0, n);
  }

  needed(id) {
    return this.bot.hand.some((c) => c.isCode(id)) ? 0 : id;
  }

  onSelectOption(options) {
    const search =
      this.enemy.getMonsterCount() > 0 &&
      (this.enemy.getSpellCountWithoutField() === 0 ||
        !this.hasMusketInterruption());
    const option = stringId(Max, search ? 0 : 1);
    if (options.includes(option)) {
      return options.indexOf(option);
    }
    return super.onSelectOption(options);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.length === 0 || cards.some((c) => c == null)) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const chain = this.botDuel.currentChain.at(-1);
    const actor = chain != null && chain.controller === 0 ? chain.id : 0;
    const n = Math.min(max, Math.max(1, min));
    const own = cards.every((c) => c.controller === 0);
    if (
      own &&
      (actor === Starfire ||
        actor === Calamity ||
        (actor === Max && cards.every((c) => c.hasType(CardType.Monster))))
    ) {
      return this.pick(
        cards,
        actor === Max ? Math.min(max, cards.length) : n,
        !this.bot.hasInMonstersZone(Caspar) ? Caspar : 0,
        !this.bot.hasInMonstersZone(Starfire) ? Starfire : 0,
        !this.bot.hasInMonstersZone(Doc) ? Doc : 0,
        Caspar,
        Starfire,
        Calamity,
        Kidbrave,
      );
    }
    if (own && (actor === Caspar || actor === Doc || actor === Max)) {
      return this.pick(
        cards,
        actor === Max ? Math.min(max, cards.length) : n,
        this.needed(Cross),
        this.needed(LastStand),
        this.needed(Desperado),
        !this.bot.hasInMonstersZone(Starfire) ? Starfire : 0,
        Doc,
        Caspar,
        Desperado,
        LastStand,
        Cross,
      );
    }
    if (own && actor === Tract) {
      return this.pick(
        cards,
        n,
        Lurrie,
        cards.every((c) => c.location === CardLocation.Hand) ? Paradise : 0,
        Engraver,
        Crimson,
      );
    }
    if (own && actor === Requiem) {
      return this.pick(cards, n, Crimson, Engraver, Desirae);
    }
    if (own && actor === Crimson) {
      return this.pick(
        cards,
        n,
        this.botDuel.player === 1 ? Paradise : 0,
        !this.bot.graveyard.some((c) => c.isCode(Engraver)) ? Engraver : 0,
        Paradise,
        Requiem,
      );
    }
    if (own && actor === Paradise) {
      return this.pick(cards, n, Desirae, Lacrima, Agnumday, Crimson);
    }
    if (own && actor === Engraver) {
      return this.pick(
        cards,
        n,
        this.needed(Tract),
        Sanct,
        Lurrie,
        Max,
        Paradise,
      );
    }
    if (
      own &&
      (actor === Sequence || actor === Agnumday || actor === Lacrima)
    ) {
      return this.pick(
        cards,
        n,
        Desirae,
        Lacrima,
        Crimson,
        Caspar,
        Engraver,
        Lurrie,
      );
    }
    if (
      own &&
      actor === Fallen &&
      cards.every((c) => c.location === CardLocation.Extra)
    ) {
      return this.pick(
        cards,
        n,
        this.bot.graveyard.some((c) => c.isCode(Dogma)) ? Ecclesia : Dogma,
        Dogma,
        Ecclesia,
      );
    }
    if (
      (actor === Fallen ||
        actor === Typhon ||
        actor === ChaosAngel ||
        actor === LittleKnight ||
        actor === Desirae) &&
      cards.some((c) => c.controller === 1)
    ) {
      const enemies = orderBy(
        cards.filter((c) => c.controller === 1),
        down(onField),
        down((c) => c.attack),
      );
      if (enemies.length >= n) {
        return enemies.slice(0, n);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default RankedMagicalMusketExecutor;
