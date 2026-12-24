// How to play Espa Roba - Jinzo.
import {
  CardLocation,
  CardRace,
  DuelPhase,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, sum, up } from "../lists.js";
const Jinzo = 77585513;
const Anime = 77585513;
const Menace = 39987731;
const Layered = 99666430;
const Bounder = 65471349;
const Mega = 91870448;
const Jector = 51916032;
const Returner = 9418534;
const Law = 64659851;
const Wave = 80681226;
const Channel = 91654806;
const Alloy = 37042505;
const Change = 4031928;
const Snatch = 45986603;
const Limiter = 23171610;
const Cyber = 70095154;

export class EspaRobaExecutor extends DefaultExecutor {
  lawUsed = false;
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, Alloy, () => this.protect());
    this.addExecutor(ExecutorType.Activate, Bounder, () =>
      this.searchOrDefend(),
    );
    this.addExecutor(ExecutorType.Activate, Returner, () => {
      this.ai.selectCard(Anime, Jinzo, Jector);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Mega, () => {
      const enemy = this.enemy.battlingMonster;
      return (
        enemy != null &&
        (enemy.isAttack() ? enemy.attack : enemy.defense) >=
          this.dynamicCard.attack
      );
    });
    this.addExecutor(
      ExecutorType.Activate,
      55144522,
      () => this.bot.deck.length > 2,
    );
    this.addExecutor(
      ExecutorType.Activate,
      79571449,
      () => this.bot.deck.length > 3,
    );
    // Summon both extenders before taking a monster or filling the back row.
    this.addExecutor(ExecutorType.SpSummon, Cyber);
    this.addExecutor(ExecutorType.SpSummon, Mega);
    this.addExecutor(ExecutorType.Activate, Menace, () => this.bringJinzo());
    this.addExecutor(ExecutorType.Activate, Law, () => {
      this.lawUsed = true;
      this.ai.selectCard(Anime, Jinzo, Bounder, Menace, Mega);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, Change, () => this.take());
    this.addExecutor(ExecutorType.Activate, Snatch, () => this.take());
    this.addExecutor(ExecutorType.Activate, Layered, () =>
      this.controlOrDestroy(),
    );
    this.addExecutor(ExecutorType.Activate, Wave, () => this.psychicWave());
    this.addExecutor(ExecutorType.Activate, Channel, () => this.exchange());
    this.addExecutor(ExecutorType.Activate, 83764718, () => this.revive());
    this.addExecutor(ExecutorType.Summon, Anime, () => this.tributeForLock());
    this.addExecutor(ExecutorType.Summon, Jinzo, () => this.tributeForLock());
    this.addExecutor(ExecutorType.Summon, Bounder);
    this.addExecutor(ExecutorType.Summon, Jector);
    this.addExecutor(ExecutorType.Activate, Jector, () => {
      this.ai.selectCard(Anime, Jinzo, Menace);
      this.ai.selectNextCard(Anime, Jinzo, Menace);
      return true;
    });
    this.addExecutor(ExecutorType.Summon, Returner);
    this.addExecutor(
      ExecutorType.SpSummon,
      Layered,
      () =>
        this.threat != null &&
        this.threat.attack >= 2400 &&
        (!this.lock ||
          this.bot
            .getMonsters()
            .filter((c) => c.level === 6 && !c.isCode(Jinzo, Anime)).length >=
            2),
    );
    this.addExecutor(ExecutorType.Activate, Limiter, () => this.finish());
    this.addExecutor(
      ExecutorType.SpellSet,
      Alloy,
      () => this.bot.getSpellCountWithoutField() < 4,
    );
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  get lock() {
    return this.bot
      .getMonsters()
      .some((c) => c.isCode(Anime, Jinzo) && c.isFaceup() && !c.isDisabled());
  }

  get threat() {
    return orderBy(
      this.enemy.getMonsters().filter((c) => c.isFaceup()),
      down((c) => c.attack),
    )[0];
  }

  get borrowed() {
    return orderBy(
      this.bot.getMonsters().filter((c) => c.owner === 1),
      up((c) => c.attack),
    )[0];
  }

  onNewTurn() {
    super.onNewTurn();
    this.lawUsed = false;
  }

  protect() {
    if (this.botDuel.lastChainPlayer !== 1) {
      return false;
    }
    const target = this.botDuel.chainTargets.some(
      (c) => c.controller === 0 && c.hasRace(CardRace.Machine),
    );
    if (target) {
      return this.activateDescription === stringId(Alloy, 1);
    }
    return (
      this.botDuel.currentChain
        .at(-1)
        ?.isCode(12580477, 53129443, 99330325, 14532163) === true
    );
  }

  searchOrDefend() {
    if (this.activateDescription === stringId(Bounder, 1)) {
      const attacker = this.enemy.battlingMonster;
      const defender = this.bot.battlingMonster;
      return (
        attacker != null &&
        defender != null &&
        attacker.attack >=
          (defender.isAttack() ? defender.attack : defender.defense)
      );
    }
    if (!this.lawUsed && !this.bot.hasInHand(Law)) {
      this.ai.selectCard(Law, Anime, Jinzo);
    } else if (this.lock) {
      this.ai.selectCard(Alloy, Wave, Channel);
    } else if (this.bot.hasInHand(Change) || this.borrowed != null) {
      this.ai.selectCard(Channel, Anime, Jinzo);
    } else {
      this.ai.selectCard(Anime, Jinzo, Wave, Law);
    }
    return true;
  }

  bringJinzo() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return true;
    }
    if (this.lock && !this.botDuel.chainTargets.includes(this.dynamicCard)) {
      return false;
    }
    this.ai.selectCard(Anime, Jinzo, Jector);
    return true;
  }

  take() {
    const target = this.threat;
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  controlOrDestroy() {
    if (this.activateDescription !== stringId(Layered, 1)) {
      return this.take();
    }
    const cost = this.borrowed;
    const target =
      this.threat ?? this.enemy.getSpells().find((c) => c.isFaceup());
    if (cost == null || target == null) {
      return false;
    }
    this.ai.selectCard(cost);
    this.ai.selectNextCard(target);
    return true;
  }

  psychicWave() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      this.ai.selectCard(Bounder, Menace, Mega, Anime, Jinzo);
      this.ai.selectNextCard(Returner, Anime, Jinzo);
      return true;
    }
    if (this.botDuel.player !== 0 && this.enemy.lifePoints > 600) {
      return false;
    }
    this.ai.selectCard(Anime, Jinzo);
    return true;
  }

  exchange() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return !this.bot.hasInSpellZone(Channel);
    }
    if (this.activateDescription === stringId(Channel, 1)) {
      return true;
    }
    const cost = this.borrowed;
    if (cost == null) {
      return false;
    }
    // Keep a borrowed attacker for battle, then trade it before control returns.
    if (
      this.botDuel.turn > 1 &&
      this.botDuel.phase === DuelPhase.Main1 &&
      cost.isAttack() &&
      cost.attack >= 2400 &&
      !this.bot.hasInMonstersZone(Layered)
    ) {
      return false;
    }
    this.ai.selectCard(cost);
    this.ai.selectNextCard(Anime, Jinzo, Menace, Bounder, Mega, Cyber);
    return true;
  }

  revive() {
    const target = orderBy(
      this.bot.graveyard
        .concat(this.enemy.graveyard)
        .filter((c) => c.isMonster() && c.isCanRevive()),
      down((c) => !this.lock && c.isCode(Anime, Jinzo)),
      down((c) => c.attack),
    )[0];
    if (target == null) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  tributeForLock() {
    // The client's Normal Summon tribute picker always takes the lowest ATK first.
    const cost = orderBy(
      this.bot.getMonsters(),
      up((c) => c.attack),
    )[0];
    if (cost == null) {
      return false;
    }
    return (
      cost.attack < 2400 ||
      (cost.owner === 1 &&
        (this.botDuel.phase === DuelPhase.Main2 || this.botDuel.turn === 1))
    );
  }

  finish() {
    if (
      this.botDuel.player !== 0 ||
      this.botDuel.turn === 1 ||
      this.botDuel.phase !== DuelPhase.Main1
    ) {
      return false;
    }
    const damage = sum(
      this.bot
        .getMonsters()
        .filter((c) => c.isAttack() && c.hasRace(CardRace.Machine)),
      (c) => c.attack,
    );
    const blockers = sum(this.enemy.getMonsters(), (c) =>
      c.isAttack() ? c.attack : 2600,
    );
    return (
      damage > 0 &&
      damage - blockers < this.enemy.lifePoints &&
      damage * 2 - blockers >= this.enemy.lifePoints
    );
  }

  onSelectYesNo(desc) {
    if (desc === stringId(Menace, 2) || desc === stringId(Jector, 1)) {
      return true;
    }
    return super.onSelectYesNo(desc);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    if (
      hint === 501 &&
      min === 2 &&
      cards.every((c) => c != null && c.location === CardLocation.Hand)
    ) {
      return orderBy(
        cards,
        down((c) => c.id === Returner),
        down((c) => c.isCode(Anime, Jinzo)),
        up((c) => c.isCode(Law, Change, Snatch, 83764718, Bounder)),
      ).slice(0, min);
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default EspaRobaExecutor;
