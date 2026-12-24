// How to play Ars Magna Elfnote.
import {
  CardLocation,
  CardType,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
const Lucina = 13597785;
const Regina = 56651978;
const Fortuna = 85976588;
const Patron = 12375297;
const Strelitzia = 42302563;
const June = 5559570;
const Rhapsodia = 24092792;
const Medius = 97556336;
const Theorealized = 90875418;
const PastLull = 36709484;
const Theorealize = 48739627;
const Terminus = 25661743;
const Vidolium = 70488851;
const Junoldo = 10266279;
const Finite = 36270527;
const Corruption = 62368221;
const Division = 99753860;
const Citrinitas = 37279096;
const Purification = 31822037;
const Mediclius = 4063756;
const PhotonLord = 8165596;
const Lars = 35103106;
const Diactorus = 27184601;
const LittleKnight = 29301450;
const Crocodragon = 87188910;
const Kuibelt = 87837090;
const Punisher = 60465049;
const Diabell = 14307929;
const KewlTune = 15665977;
const Ash = 14558127;
const Ogre = 59438930;
const Veiler = 97268402;
const Imperm = 10045474;
const Fuwalos = 42141493;
const Droll = 94145021;
const ToGrave = 504;
const ToDeck = 507;
const SpecialSummon = 509;
const Kusanagi = 31114334;
function one(cards, ...priority) {
  for (const id of priority) {
    const offered = cards.find((c) => c != null && c.id === id);
    if (offered != null) {
      return [offered];
    }
  }
  return null;
}

export class ArsMagnaElfnoteExecutor extends DefaultExecutor {
  fuwalosTurn = -1;
  opposingDrollTurn = -1;
  mediusSummonChoice = 0;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Ash, () =>
      this.defaultAshBlossomAndJoyousSpring(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Ogre,
      () => this.opposingChain && this.defaultGhostOgreAndSnowRabbit(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Veiler,
      () => this.stopPiercingAttack() || this.defaultEffectVeiler(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Imperm,
      () => this.stopPiercingAttack() || this.defaultInfiniteImpermanence(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Fuwalos,
      () => !this.myTurn && this.fuwalosTurn !== this.botDuel.turn,
    );
    // Droll & Lock Bird is not a Mulcharmy: Fuwalos only limits other Mulcharmy effects that turn.
    this.addExecutor(ExecutorType.Activate, Droll, () => !this.myTurn);
    this.addExecutor(
      ExecutorType.Activate,
      PhotonLord,
      () => this.opposingChain,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Lars,
      () => this.opposingChain && this.targetEnemyMonster(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      KewlTune,
      () => this.opposingChain && this.targetEnemyMonster(),
    );
    this.addExecutor(ExecutorType.Activate, Mediclius, () =>
      this.useMediclius(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Diactorus,
      () =>
        this.opposingChain || this.dynamicCard.location === CardLocation.Grave,
    );
    this.addExecutor(
      ExecutorType.Activate,
      LittleKnight,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.Activate, Kuibelt, () =>
      this.targetEnemyCard(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Crocodragon,
      () =>
        this.activateDescription === stringId(Crocodragon, 0) ||
        (this.opposingChain &&
          this.bot.hand.length >= 3 &&
          this.targetEnemyCard()),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Punisher,
      () => this.botDuel.phase === DuelPhase.BattleStart,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Diabell,
      () =>
        this.opposingChain ||
        this.dynamicCard.location === CardLocation.MonsterZone,
    );
    this.addExecutor(ExecutorType.SpSummon, Lucina);
    this.addExecutor(
      ExecutorType.Activate,
      Lucina,
      () =>
        this.myTurn ||
        this.enemy
          .getMonsters()
          .some((c) => c.isFaceup() && c.level > 0 && c.level <= 6),
    );
    this.addExecutor(ExecutorType.Activate, Finite, () => this.useArs());
    this.addExecutor(ExecutorType.Activate, Corruption, () => this.useArs());
    this.addExecutor(ExecutorType.Activate, Division);
    this.addExecutor(ExecutorType.Activate, Citrinitas);
    this.addExecutor(ExecutorType.Activate, Theorealized);
    this.addExecutor(ExecutorType.Activate, PastLull);
    this.addExecutor(
      ExecutorType.Activate,
      Terminus,
      () =>
        this.dynamicCard.location !== CardLocation.Grave ||
        this.enemy.battlingMonster != null,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Theorealize,
      () => this.dynamicCard.location !== CardLocation.Grave,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Fortuna,
      () => this.myTurn || this.enemy.getSpells().some((c) => c.isFaceup()),
    );
    this.addExecutor(ExecutorType.Activate, Regina, () => this.useRegina());
    this.addExecutor(
      ExecutorType.Activate,
      Medius,
      () =>
        this.dynamicCard.location !== CardLocation.Grave ||
        this.bot.hand.length > 0 ||
        this.bot.getMonsters().some((c) => c.id === Lucina || c.id === Fortuna),
    );
    this.addExecutor(ExecutorType.Activate, Junoldo);
    this.addExecutor(
      ExecutorType.Activate,
      Purification,
      () =>
        this.activateDescription !== stringId(Purification, 1) ||
        (!this.myTurn &&
          this.opposingChain &&
          this.enemy.getMonsterCount() > 0),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Patron,
      () =>
        this.has(Lucina) ||
        this.has(Fortuna) ||
        this.has(Regina) ||
        this.has(Medius),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Strelitzia,
      () => !this.has(Strelitzia) && !this.juneUnderDroll(),
    );
    this.addExecutor(ExecutorType.Activate, Patron, () => this.usePatron());
    this.addExecutor(ExecutorType.SpSummon, Fortuna);
    this.addExecutor(ExecutorType.Summon, Medius);
    this.addExecutor(ExecutorType.Summon, Regina);
    this.addExecutor(ExecutorType.Summon, Lucina);
    this.addExecutor(ExecutorType.Summon, Patron);
    this.addExecutor(ExecutorType.Summon, Fortuna);
    this.addExecutor(ExecutorType.SpSummon, June, () => !this.has(June));
    this.addExecutor(ExecutorType.Activate, June);
    this.addExecutor(
      ExecutorType.SpSummon,
      Purification,
      () => !this.has(Purification) && !this.has(Mediclius),
    );
    this.addExecutor(ExecutorType.SpSummon, Mediclius, () =>
      this.summonMediclius(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      PhotonLord,
      () => !this.has(PhotonLord),
    );
    this.addExecutor(ExecutorType.SpSummon, Lars, () => !this.has(Lars));
    this.addExecutor(
      ExecutorType.Activate,
      Vidolium,
      () =>
        this.dynamicCard.location !== CardLocation.SpellZone ||
        this.bot.hasInGraveyard(Patron) ||
        this.bot.hasInGraveyard(Theorealized) ||
        this.have(Theorealized),
    );
    this.addExecutor(ExecutorType.Activate, Rhapsodia, () =>
      this.useRhapsodia(),
    );
    this.addExecutor(ExecutorType.Activate, Strelitzia, () =>
      this.useStrelitzia(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Crocodragon,
      () => !this.has(Crocodragon),
    );
    this.addExecutor(ExecutorType.SpSummon, Diabell, () => !this.has(Diabell));
    this.addExecutor(
      ExecutorType.SpSummon,
      Kuibelt,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      Punisher,
      () =>
        this.enemy.getMonsterCount() > 0 &&
        this.bot.lifePoints <= this.enemy.lifePoints,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      LittleKnight,
      () =>
        this.enemy.getMonsterCount() > 0 &&
        !this.has(Mediclius) &&
        !this.has(PhotonLord),
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      Imperm,
      () => this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(
      ExecutorType.SpellSet,
      Rhapsodia,
      () => !this.bot.hasInSpellZone(Rhapsodia) && !this.have(Fortuna),
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  get myTurn() {
    return this.botDuel.player === 0;
  }

  get opposingChain() {
    return this.botDuel.lastChainPlayer === 1;
  }

  has(id) {
    return this.bot.hasInMonstersZone(id);
  }

  have(id) {
    return this.bot.hasInHand(id) || this.has(id);
  }

  onChaining(player, card) {
    super.onChaining(player, card);
    if (player === 0 && card != null && card.id === Fuwalos) {
      this.fuwalosTurn = this.botDuel.turn;
    }
  }

  onChainEnd() {
    super.onChainEnd();
    // The card may still have ID 0 in our view when the opponent activates it
    // from hand. At chain end the discarded card is public. A single link
    // avoids inferring a resolved lock through a possible chained negate.
    if (this.botDuel.currentChain.length === 1) {
      const link = this.botDuel.currentChain[0];
      if (link != null && link.controller === 1 && link.id === Droll) {
        this.opposingDrollTurn = this.botDuel.turn;
      }
    }
  }

  stopPiercingAttack() {
    // Kusanagi's ATK gain, piercing, and ability to attack every monster do
    // not start a chain. Veiler must act in Main Phase; the battle window is too late.
    if (
      this.myTurn ||
      this.botDuel.currentChain.length !== 0 ||
      this.botDuel.phase !== DuelPhase.Main1
    ) {
      return false;
    }
    const target = this.enemy
      .getMonsters()
      .find(
        (c) =>
          c.isCode(Kusanagi) &&
          c.isFaceup() &&
          !c.isDisabled() &&
          !c.isShouldNotBeTarget() &&
          c.attack >= 4000 &&
          (this.dynamicCard.id === Veiler
            ? !c.isShouldNotBeMonsterTarget()
            : !c.isShouldNotBeSpellTrapTarget()),
      );
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  juneUnderDroll() {
    const center = this.bot.monsterZone[2];
    return (
      this.myTurn &&
      this.opposingDrollTurn === this.botDuel.turn &&
      this.bot.hasInExtra(June) &&
      center != null &&
      center.isCode(Lucina, Fortuna, Regina) &&
      center.level === 6 &&
      this.has(Patron)
    );
  }

  targetEnemyMonster() {
    const target = this.util.getBestEnemyMonster();
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  targetEnemyCard() {
    const target = this.util.getBestEnemyCard();
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  useArs() {
    if (this.dynamicCard.location !== CardLocation.MonsterZone) {
      return true;
    }
    if (this.dynamicCard.id === Finite) {
      return this.targetEnemyMonster();
    }
    const target = this.util.getBestEnemySpell();
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  summonMediclius() {
    if (this.has(Mediclius) || this.has(PhotonLord)) {
      return false;
    }
    const link = this.bot
      .getMonsters()
      .find((c) => c.id === Purification && c.sequence >= 5);
    if (link != null) {
      // Using the Link-2 frees the Extra Monster Zone and contributes two
      // Link Rating. A Mediclius in a main zone points away from our monsters.
      this.ai.selectMaterials(link);
    }
    return true;
  }

  useMediclius() {
    if (this.myTurn) {
      return this.enemy.getMonsters().some((c) => c.isFaceup());
    }
    // This banishes Mediclius as well. Don't release a protected,
    // three-arrow board just because two back-row cards exist. A lone
    // setup monster may still convert into the actual battle threat.
    if (
      this.opposingChain &&
      this.botDuel.chainTargets.some(
        (c) =>
          c != null &&
          c.controller === 0 &&
          c.location === CardLocation.MonsterZone,
      )
    ) {
      return true;
    }
    const monsters = this.enemy.getMonsters();
    return (
      monsters.some((c) => c.isFaceup() && c.attack >= 3000) ||
      monsters.length >= 2 ||
      (this.botDuel.phase === DuelPhase.BattleStart && monsters.length > 0)
    );
  }

  useRegina() {
    if (this.dynamicCard.location !== CardLocation.Hand) {
      return true;
    }
    if (this.bot.monsterZone[2] != null) {
      return false;
    }
    // Lucina is an independent starter in our hand. Regina can spend
    // a duplicate or surplus piece, but opening Regina must not cash in our
    // only Lucina before it gets to play. A negated Regina would strand the turn.
    let spare =
      this.bot.hand
        .filter((c) => c !== this.dynamicCard)
        .find((c) => c.isCode(Regina, Junoldo)) ??
      this.bot.hand.find(
        (c) => c.isCode(Citrinitas) && this.bot.hasInSpellZone(Citrinitas),
      ) ??
      this.bot.hand.find((c) => c.isCode(Rhapsodia)) ??
      this.bot.hand.find(
        (c) =>
          c.isCode(Patron, Fortuna, Lucina) &&
          this.bot.hand.filter((h) => h.id === c.id).length > 1,
      );
    // Regina plus Patron is itself a two-card start. Once the Main
    // Phase arrives, use it if there is no independent Lucina to lead with.
    if (
      spare == null &&
      !this.bot.hasInHand(Lucina) &&
      (!this.myTurn ||
        this.botDuel.phase === DuelPhase.Main1 ||
        this.botDuel.phase === DuelPhase.Main2)
    ) {
      spare = this.bot.hand.find((c) => c.isCode(Patron, Fortuna));
    }
    if (spare == null) {
      return false;
    }
    this.ai.selectCard(spare);
    return true;
  }

  useStrelitzia() {
    if (!this.myTurn) {
      return this.botDuel.currentChain.length === 0 || this.opposingChain;
    }
    // Let our material-triggered tutor resolve before committing to the Synchro lock.
    if (this.botDuel.currentChain.length !== 0) {
      return false;
    }
    if (this.has(Mediclius) || this.has(PhotonLord)) {
      return true;
    }
    return (
      this.bot.getMonsterCount() <= 1 &&
      !this.bot.hand.some((c) =>
        c.isCode(Fortuna, Lucina, Regina, Theorealized, PastLull),
      )
    );
  }

  usePatron() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return true;
    }
    const center = this.bot.monsterZone[2];
    // Lucina and Patron naturally Synchro for 7. Boost only a smaller body.
    return (
      this.juneUnderDroll() ||
      (center != null &&
        (center.level === 3 ||
          (center.level === 6 &&
            (this.has(Strelitzia) || !this.bot.hasInExtra(Strelitzia)))))
    );
  }

  useRhapsodia() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return true;
    }
    return (
      (!this.myTurn &&
        this.opposingChain &&
        this.bot.getMonsters().some((c) => c.hasType(CardType.Synchro))) ||
      (this.myTurn &&
        (this.bot.hasInGraveyard(Regina) || this.bot.hasInGraveyard(Fortuna)) &&
        this.bot.hand.some((c) => c.isCode(Medius, Vidolium, Regina)))
    );
  }

  onSelectPlace(cardId, player, location, available) {
    if (player !== 0 || location !== CardLocation.MonsterZone) {
      return 0;
    }
    if (cardId === Regina || cardId === June) {
      return available & 4;
    }
    if (cardId === Mediclius && (available & 96) !== 0) {
      // The three downward arrows cover 0/1/2 or 2/3/4.
      const left =
        (this.bot.monsterZone[0] != null ? 1 : 0) +
        (this.bot.monsterZone[1] != null ? 1 : 0);
      const right =
        (this.bot.monsterZone[3] != null ? 1 : 0) +
        (this.bot.monsterZone[4] != null ? 1 : 0);
      const best = right > left ? 64 : 32;
      return (available & best) !== 0 ? best : available & 96;
    }
    const mediclius = this.bot
      .getMonsters()
      .find((c) => c.id === Mediclius && c.sequence >= 5);
    if (mediclius != null) {
      const arrows = mediclius.sequence === 5 ? [2, 1, 4] : [8, 16, 4];
      for (const bit of arrows) {
        if ((available & bit) !== 0) {
          return bit;
        }
      }
    }
    for (const bit of [32, 64, 2, 8, 1, 16]) {
      if ((available & bit) !== 0) {
        return bit;
      }
    }
    return available & 4;
  }

  onSelectYesNo(desc) {
    if (desc === stringId(Strelitzia, 1)) {
      return false;
    }
    if (desc === stringId(Theorealized, 2) || desc === stringId(Patron, 2)) {
      return true;
    }
    return super.onSelectYesNo(desc);
  }

  onSelectOption(options) {
    if (options.includes(1190) && options.includes(1152)) {
      return options.indexOf(
        this.mediusSummonChoice === Vidolium ||
          this.mediusSummonChoice === Junoldo
          ? 1190
          : 1152,
      );
    }
    if (
      options.includes(stringId(Theorealized, 3)) &&
      options.includes(stringId(Theorealized, 4))
    ) {
      return options.indexOf(
        stringId(Theorealized, this.have(Finite) || !this.myTurn ? 4 : 3),
      );
    }
    return super.onSelectOption(options);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (min > 1 || max < 1 || cards.some((c) => c == null)) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    // CurrentChain keeps resolved links until the chain ends and the client does not report the
    // resolving link. When the opponent answers our effect (Fuwalos, Ghost Ogre, Droll...), their
    // link stays on top while ours resolves, so use our own most recent link as the source.
    const link = this.botDuel.currentChain.findLast(
      (c) => c != null && c.controller === 0,
    );
    const id = link?.id ?? 0;
    const deck = cards.every(
      (c) => c.controller === 0 && c.location === CardLocation.Deck,
    );
    let choice = null;
    if (deck && id === Lucina) {
      choice = one(
        cards,
        this.have(Patron) ? Regina : Patron,
        Fortuna,
        Regina,
        Junoldo,
      );
    } else if (deck && id === Patron) {
      choice = one(
        cards,
        this.have(Fortuna) ? Regina : Fortuna,
        Lucina,
        Regina,
        Citrinitas,
      );
    } else if (deck && id === Regina) {
      choice =
        this.opposingDrollTurn === this.botDuel.turn
          ? one(cards, Fortuna, Patron, Lucina)
          : one(cards, !this.have(Lucina) ? Lucina : Patron, Fortuna, Patron);
    } else if (deck && id === Purification) {
      choice = one(
        cards,
        !this.have(Theorealized) ? Theorealized : PastLull,
        PastLull,
        Theorealize,
      );
    } else if (deck && id === Theorealized) {
      choice = one(
        cards,
        PastLull,
        !this.have(Finite) ? Finite : Division,
        Corruption,
        Theorealize,
      );
    } else if (deck && id === Medius) {
      choice = one(
        cards,
        this.has(Purification) || this.have(Theorealized)
          ? Vidolium
          : Theorealized,
        Patron,
        Vidolium,
        Junoldo,
      );
      if (choice != null) {
        this.mediusSummonChoice = choice[0].id;
      }
    } else if (deck && id === Finite) {
      choice = one(
        cards,
        this.bot.hasInSpellZone(Citrinitas) ? Division : Corruption,
        Division,
      );
    } else if (deck && id === Citrinitas) {
      choice = one(
        cards,
        this.have(Medius) || this.have(Theorealized) ? Finite : Medius,
        Finite,
        Division,
      );
    } else if (deck && id === Vidolium) {
      choice = one(cards, Junoldo, Theorealized, Patron);
    } else if (id === June && hint === SpecialSummon) {
      choice = one(cards, Regina, Strelitzia, Lucina, Fortuna);
    } else if (id === Strelitzia && hint === SpecialSummon) {
      choice = one(cards, Regina, Patron, Lucina, Fortuna);
    } else if (id === Patron && hint === SpecialSummon) {
      choice = this.juneUnderDroll()
        ? one(cards, June, Strelitzia)
        : one(cards, Strelitzia, June);
    } else if (id === Vidolium && hint === SpecialSummon) {
      choice = one(cards, Patron, Theorealized, Purification);
    } else if (id === Rhapsodia && hint === SpecialSummon) {
      choice = one(cards, Regina, Strelitzia, Fortuna, Patron);
    } else if (id === Division && hint === SpecialSummon) {
      choice = one(cards, Finite, Corruption);
    } else if (
      (id === Regina || id === Rhapsodia || id === Medius) &&
      (hint === ToGrave || hint === ToDeck)
    ) {
      choice = one(
        cards.filter(
          (c) => c.controller === 0 && c.location === CardLocation.Hand,
        ),
        Junoldo,
        Vidolium,
        Regina,
        Medius,
        Fuwalos,
        Droll,
        Fortuna,
        Lucina,
      );
    } else if (id === Terminus && hint === ToGrave) {
      choice = one(
        cards,
        this.have(Theorealized) ? Patron : Theorealized,
        Patron,
        Vidolium,
      );
    }
    return choice ?? super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default ArsMagnaElfnoteExecutor;
