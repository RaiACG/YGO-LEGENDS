// How to play Edison Vayu Turbo - Bush.
import {
  CardLocation,
  CardType,
  DuelPhase,
  ExecutorType,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, largest, orderBy, sum, up } from "../lists.js";
const Vayu = 72714392;
const Sirocco = 75498415;
const Gale = 2009101;
const ArmedWing = 76913983;
const ArmorMaster = 69031175;
const Silverwind = 33236860;
const Grepher = 14536035;
const Armageddon = 28985331;
const Hamster = 5220687;
const Ryko = 21502796;
const Plague = 33420078;
const Gardna = 4906301;
const Caius = 9748752;
const Gorz = 44330098;
const Trooper = 85087012;
const Sorcerer = 9596126;
const DarkArmed = 65192027;
const Burial = 48976825;
const Charge = 94886282;
const Reinforcement = 32807846;
const Allure = 1475311;
const HeavyStorm = 19613556;
const Typhoon = 5318639;
const Brain = 87910978;
const Virus = 35027493;
const Return = 27174286;
const Dustshoot = 64697231;
const Torrential = 53582587;
const Bottomless = 29401950;
const Prison = 70342110;
const Mirror = 44095762;
const Stardust = 44508094;
const Goyo = 7391448;
const Brionac = 50321796;
const DarkEnd = 88643579;
const Catastor = 26593852;
const BlackRose = 73580471;
const Colossal = 23693634;
const ThoughtRuler = 70780151;
const Android = 43385557;
const ToGrave = 504;
const Special = 509;
const Remove = 503;
function prefer(cards, ...ids) {
  for (const id of ids) {
    const card = cards.find((c) => c.isCode(id));
    if (card != null) {
      return card;
    }
  }
  return null;
}

export class EdisonVayuExecutor extends DefaultExecutor {
  declaredCostCard = 0;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Gorz);
    this.addExecutor(ExecutorType.Activate, Gardna, () => this.saveAttack());
    this.addExecutor(ExecutorType.Activate, Stardust, () =>
      this.defaultStardustDragonEffect(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Dustshoot,
      () => !this.ownTurn && this.enemy.hand.length >= 4,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Bottomless,
      () => !this.ownTurn && this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Mirror,
      () => this.enemy.battlingMonster != null,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Prison,
      () => this.enemy.battlingMonster != null,
    );
    this.addExecutor(ExecutorType.Activate, Torrential, () =>
      this.defaultTorrentialTribute(),
    );
    this.addExecutor(ExecutorType.Activate, Virus, () => this.useVirus());
    this.addExecutor(ExecutorType.Activate, Return, () => this.useReturn());
    this.addExecutor(ExecutorType.Activate, HeavyStorm, () =>
      this.defaultHeavyStorm(),
    );
    this.addExecutor(ExecutorType.Activate, Typhoon, () =>
      this.defaultMysticalSpaceTyphoon(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Charge,
      () => this.bot.deck.length > 4,
    );
    this.addExecutor(ExecutorType.Activate, Reinforcement);
    this.addExecutor(ExecutorType.Activate, Allure, () =>
      this.defaultAllureofDarkness(),
    );
    this.addExecutor(ExecutorType.Activate, Burial, () => this.useBurial());
    this.addExecutor(ExecutorType.SpSummon, DarkArmed);
    this.addExecutor(
      ExecutorType.Activate,
      DarkArmed,
      () =>
        this.enemy.getMonsterCount() + this.enemy.getSpellCountWithoutField() >
        0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Vayu,
      () => this.dynamicCard.location === CardLocation.Grave,
    );
    this.addExecutor(ExecutorType.Activate, Grepher, () => this.grepherSend());
    this.addExecutor(ExecutorType.Activate, Armageddon);
    this.addExecutor(
      ExecutorType.Activate,
      Trooper,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.bot.deck.length > 5,
    );
    this.addExecutor(ExecutorType.Activate, Hamster);
    this.addExecutor(ExecutorType.Activate, Ryko);
    this.addExecutor(ExecutorType.Activate, Gale, () =>
      this.targetEnemyMonster(),
    );
    this.addExecutor(ExecutorType.Activate, Caius, () =>
      this.targetEnemyCard(),
    );
    this.addExecutor(ExecutorType.Activate, Sorcerer, () =>
      this.targetEnemyMonster(),
    );
    this.addExecutor(ExecutorType.Activate, DarkEnd, () =>
      this.targetEnemyMonster(),
    );
    this.addExecutor(ExecutorType.Activate, Goyo);
    this.addExecutor(ExecutorType.Activate, Colossal);
    this.addExecutor(
      ExecutorType.Activate,
      BlackRose,
      () =>
        this.enemy.getMonsterCount() + this.enemy.getSpellCountWithoutField() >
        this.bot.getMonsterCount() + this.bot.getSpellCountWithoutField(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Brionac,
      () =>
        this.bot.hand.length > 0 &&
        this.enemy.getMonsterCount() + this.enemy.getSpellCountWithoutField() >
          0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      Brain,
      () =>
        this.enemy.getMonsterCount() > 0 &&
        (this.bot.hasInHand(Caius) ||
          this.bot.hasInHand(Gale) ||
          this.bot.hasInGraveyard(Plague) ||
          this.botDuel.turn > 1),
    );
    this.addExecutor(ExecutorType.Activate, Sirocco, () => this.useSirocco());
    this.addExecutor(ExecutorType.SpSummon, Grepher, () =>
      this.bot.hand.some((c) => c.isCode(Sirocco)),
    );
    this.addExecutor(ExecutorType.SpSummon, Gale);
    this.addExecutor(ExecutorType.SpSummon, Sorcerer);
    this.addExecutor(ExecutorType.Activate, Plague, () => this.reviveTuner());
    this.addExecutor(
      ExecutorType.Summon,
      Caius,
      () =>
        this.enemy.getMonsterCount() + this.enemy.getSpellCountWithoutField() >
          0 &&
        this.bot
          .getMonsters()
          .some((c) => !c.isCode(DarkArmed, Gorz, Stardust, ArmorMaster)),
    );
    this.addExecutor(ExecutorType.Summon, Armageddon);
    this.addExecutor(ExecutorType.Summon, Grepher);
    this.addExecutor(ExecutorType.Summon, Trooper);
    this.addExecutor(ExecutorType.Summon, Sirocco);
    this.addExecutor(ExecutorType.MonsterSet, Hamster);
    this.addExecutor(ExecutorType.MonsterSet, Ryko);
    this.addExecutor(
      ExecutorType.Summon,
      Gale,
      () => this.enemy.getMonsterCount() > 0 || this.bot.getMonsterCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      BlackRose,
      () =>
        this.enemy.getMonsterCount() + this.enemy.getSpellCountWithoutField() >=
        this.bot.getMonsterCount() + this.bot.getSpellCountWithoutField() + 1,
    );
    this.addExecutor(ExecutorType.SpSummon, Stardust);
    this.addExecutor(ExecutorType.SpSummon, Goyo);
    this.addExecutor(
      ExecutorType.SpSummon,
      DarkEnd,
      () => this.enemy.getMonsterCount() > 0,
    );
    this.addExecutor(ExecutorType.SpSummon, Brionac);
    this.addExecutor(ExecutorType.SpSummon, ArmorMaster);
    this.addExecutor(ExecutorType.SpSummon, ArmedWing);
    this.addExecutor(ExecutorType.SpSummon, ThoughtRuler);
    this.addExecutor(ExecutorType.SpSummon, Colossal);
    this.addExecutor(ExecutorType.SpSummon, Catastor);
    this.addExecutor(ExecutorType.SpSummon, Android);
    this.addExecutor(
      ExecutorType.MonsterSet,
      Vayu,
      () => this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(
      ExecutorType.MonsterSet,
      Gardna,
      () => this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(ExecutorType.SpellSet, () => this.setTrap());
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  get hasPartner() {
    return this.bot.graveyard.some((c) =>
      c.isCode(Sirocco, ArmedWing, ArmorMaster),
    );
  }

  get ownTurn() {
    return this.botDuel.player === 0;
  }

  setTrap() {
    return (
      this.dynamicCard.hasType(CardType.Trap) &&
      this.bot.getSpellCountWithoutField() < 3
    );
  }

  targetEnemyMonster() {
    const card = this.util.getBestEnemyMonster(false, true);
    if (card == null) {
      return false;
    }
    this.ai.selectCard(card);
    return true;
  }

  targetEnemyCard() {
    const card = this.util.getBestEnemyCard(false, true);
    if (card == null) {
      return false;
    }
    this.ai.selectCard(card);
    return true;
  }

  saveAttack() {
    const attacker = this.enemy.battlingMonster;
    if (attacker == null) {
      return false;
    }
    const defender = this.bot.battlingMonster;
    return (
      attacker.attack >= this.bot.lifePoints ||
      (defender != null &&
        defender.isFaceup() &&
        defender.isCode(DarkArmed, Stardust, ArmorMaster) &&
        attacker.attack >= defender.getDefensePower())
    );
  }

  useVirus() {
    const body = orderBy(
      this.bot
        .getMonsters()
        .filter((c) => c.isFaceup() && c.attribute === 32 && c.attack >= 2000),
      down((c) => this.botDuel.chainTargets.includes(c)),
      up((c) => c.attack),
    )[0];
    if (
      body == null ||
      (this.ownTurn && !this.botDuel.chainTargets.includes(body))
    ) {
      return false;
    }
    if (
      this.enemy.hand.length < 3 &&
      !this.botDuel.chainTargets.includes(body)
    ) {
      return false;
    }
    this.ai.selectCard(body);
    return true;
  }

  useReturn() {
    if (!this.ownTurn || this.botDuel.turn <= 1) {
      return false;
    }
    return (
      this.bot.banished.filter((c) => c.hasType(CardType.Monster)).length >=
        2 &&
      (this.botDuel.phase === DuelPhase.Main1 ||
        this.botDuel.phase === DuelPhase.BattleStart)
    );
  }

  useBurial() {
    if (!this.ownTurn) {
      return false;
    }
    const vayuBanished = this.bot.banished.some((c) => c.id === Vayu);
    const partnerBanished = this.bot.banished.some((c) =>
      c.isCode(Sirocco, ArmedWing, ArmorMaster),
    );
    return (
      (vayuBanished && (this.hasPartner || partnerBanished)) ||
      (this.bot.hasInGraveyard(Vayu) && partnerBanished)
    );
  }

  grepherSend() {
    const hand = this.bot.hand.filter(
      (c) => c.attribute === 32 && c.hasType(CardType.Monster),
    );
    const discard = prefer(
      hand,
      this.hasPartner ? Vayu : Sirocco,
      Vayu,
      Gardna,
      Plague,
      Armageddon,
      Grepher,
    );
    if (discard == null) {
      return false;
    }
    this.declaredCostCard = discard.id;
    this.ai.selectCard(discard);
    return true;
  }

  reviveTuner() {
    return (
      this.bot
        .getMonsters()
        .some(
          (c) => c.isFaceup() && c.level >= 3 && !c.hasType(CardType.Tuner),
        ) && this.bot.hand.length > 0
    );
  }

  useSirocco() {
    const wings = this.bot
      .getMonsters()
      .filter(
        (c) =>
          c.isFaceup() &&
          c.isCode(Sirocco, Gale, Vayu, ArmedWing, ArmorMaster, Silverwind),
      );
    const target = orderBy(
      wings,
      down((c) => c.attack),
    )[0];
    if (target == null || wings.length < 2) {
      return false;
    }
    const wall = largest(
      this.enemy
        .getMonsters()
        .filter((c) => c.isFaceup())
        .map((c) => c.getDefensePower()).length
        ? this.enemy
            .getMonsters()
            .filter((c) => c.isFaceup())
            .map((c) => c.getDefensePower())
        : [0],
    );
    if (target.attack >= wall || sum(wings, (c) => c.attack) <= wall) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (cards.some((c) => c == null) || max === 0) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    const link = this.botDuel.currentChain.at(-1);
    const id = link != null && link.controller === 0 ? link.id : 0;
    if (
      id === Burial &&
      cards.some(
        (c) => c.controller === 0 && c.location === CardLocation.Removed,
      )
    ) {
      const selected = [];
      const ours = cards.filter(
        (c) => c.controller === 0 && c.location === CardLocation.Removed,
      );
      for (const priority of [
        Vayu,
        ArmorMaster,
        ArmedWing,
        Sirocco,
        Gardna,
        Plague,
        Vayu,
      ]) {
        const next = ours.find(
          (c) => c.isCode(priority) && !selected.includes(c),
        );
        if (next != null && selected.length < max) {
          selected.push(next);
        }
      }
      if (selected.length >= min && selected.length > 0) {
        return selected;
      }
    }
    if (min > 1) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    let chosen = null;
    const deck = cards.every(
      (c) => c.location === CardLocation.Deck && c.controller === 0,
    );
    if (deck && (id === Armageddon || id === Grepher) && hint === ToGrave) {
      const vayuReady =
        this.bot.hasInGraveyard(Vayu) ||
        (id === Grepher && this.declaredCostCard === Vayu);
      chosen =
        vayuReady && !this.hasPartner
          ? prefer(cards, Sirocco, Vayu, Plague, Gardna)
          : prefer(cards, Vayu, this.hasPartner ? Plague : Sirocco, Gardna);
    } else if (deck && id === Reinforcement) {
      chosen = prefer(
        cards,
        this.bot.hasInHand(Vayu) || this.bot.hasInHand(Sirocco)
          ? Grepher
          : Armageddon,
        Armageddon,
        Grepher,
      );
    } else if (id === Hamster && deck) {
      chosen = prefer(cards, Ryko);
    } else if (id === Vayu && hint === Special) {
      chosen = prefer(cards, Silverwind, ArmorMaster, ArmedWing);
    } else if (
      id === Vayu &&
      (hint === Remove ||
        cards.every(
          (c) => c.controller === 0 && c.location === CardLocation.Grave,
        ))
    ) {
      chosen = prefer(cards, ArmorMaster, ArmedWing, Sirocco);
    } else if (id === DarkArmed && hint === Remove) {
      chosen = prefer(
        cards.filter(
          (c) => c.controller === 0 && c.location === CardLocation.Grave,
        ),
        Grepher,
        Armageddon,
        Caius,
        Sirocco,
        Gardna,
      );
    } else if (
      id === DarkArmed ||
      id === Ryko ||
      id === Brionac ||
      id === Caius ||
      id === Gale ||
      id === DarkEnd ||
      id === Sorcerer
    ) {
      chosen = orderBy(
        cards.filter(
          (c) =>
            c.controller === 1 &&
            (c.location === CardLocation.MonsterZone ||
              c.location === CardLocation.SpellZone),
        ),
        down((c) =>
          c.isFaceup() && c.hasType(CardType.Monster) ? c.attack : 0,
        ),
        down((c) => c.location === CardLocation.SpellZone),
      )[0];
    }
    if (chosen != null) {
      return [chosen];
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default EdisonVayuExecutor;
