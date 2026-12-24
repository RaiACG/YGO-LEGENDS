// Questions about the fields that many deck pilots ask.
import {
  getDangerousMonster,
  getFloodgate,
  getHighestAttackMonster,
  getInvincibleMonster,
  getMonsters,
} from "./card-search.js";
import {
  CardLinkMarker,
  CardType,
  DuelPhase,
  Zones,
  stringId,
} from "./constants.js";
import { down, largest, orderBy, sum, up } from "./lists.js";
export class AIUtil {
  botDuel = null;
  bot = null;
  enemy = null;
  constructor(duel) {
    this.botDuel = duel;
    this.bot = this.botDuel.fields[0];
    this.enemy = this.botDuel.fields[1];
  }

  getTotalAttackingMonsterAttack(player) {
    return (
      sum(
        this.botDuel.fields[player].getMonsters().filter((m) => m.isAttack()),
        (m) => m.attack,
      ) ?? 0
    );
  }

  getBestPower(field, onlyATK = false) {
    return (
      largest(
        getMonsters(field.monsterZone).filter(
          (card) => !onlyATK || card.isAttack(),
        ),
        (card) => card.getDefensePower(),
      ) ?? -1
    );
  }

  getBestAttack(field) {
    return this.getBestPower(field, true);
  }

  isOneEnemyBetterThanValue(value, onlyATK) {
    return getMonsters(this.enemy.monsterZone).some(
      (card) => card.getDefensePower() > value && (!onlyATK || card.isAttack()),
    );
  }

  isAllEnemyBetterThanValue(value, onlyATK) {
    const monsters = getMonsters(this.enemy.monsterZone);
    return (
      monsters.length > 0 &&
      monsters.every(
        (card) =>
          card.getDefensePower() > value && (!onlyATK || card.isAttack()),
      )
    );
  }

  isOneEnemyBetter(onlyATK = false) {
    const bestBotPower = this.getBestPower(this.bot, onlyATK);
    return this.isOneEnemyBetterThanValue(bestBotPower, onlyATK);
  }

  isAllEnemyBetter(onlyATK = false) {
    const bestBotPower = this.getBestPower(this.bot, onlyATK);
    return this.isAllEnemyBetterThanValue(bestBotPower, onlyATK);
  }

  getBestBotMonster(onlyATK = false) {
    return orderBy(
      getMonsters(this.bot.monsterZone).filter(
        (card) => !onlyATK || card.isAttack(),
      ),
      down((card) => card.getDefensePower()),
    )[0];
  }

  getWorstBotMonster(onlyATK = false) {
    return orderBy(
      getMonsters(this.bot.monsterZone).filter(
        (card) => !onlyATK || card.isAttack(),
      ),
      up((card) => card.getDefensePower()),
    )[0];
  }

  getOneEnemyBetterThanValue(value, onlyATK = false, canBeTarget = false) {
    return getMonsters(this.enemy.monsterZone).find(
      (card) =>
        card.getDefensePower() >= value &&
        (!onlyATK || card.isAttack()) &&
        (!canBeTarget || !card.isShouldNotBeTarget()),
    );
  }

  getOneEnemyBetterThanMyBest(onlyATK = false, canBeTarget = false) {
    const bestBotPower = this.getBestPower(this.bot, onlyATK);
    return this.getOneEnemyBetterThanValue(bestBotPower, onlyATK, canBeTarget);
  }

  getProblematicEnemyCard(attack = 0, canBeTarget = false) {
    let card = getFloodgate(this.enemy.monsterZone, canBeTarget);
    if (card != null) {
      return card;
    }
    card = getFloodgate(this.enemy.spellZone, canBeTarget);
    if (card != null) {
      return card;
    }
    card = getDangerousMonster(this.enemy.monsterZone, canBeTarget);
    if (card != null) {
      return card;
    }
    card = getInvincibleMonster(this.enemy.monsterZone, canBeTarget);
    if (card != null) {
      return card;
    }
    if (attack === 0) {
      attack = this.getBestAttack(this.bot);
    }
    return this.getOneEnemyBetterThanValue(attack, true, canBeTarget);
  }

  getProblematicEnemyMonster(attack = 0, canBeTarget = false) {
    let card = getFloodgate(this.enemy.monsterZone, canBeTarget);
    if (card != null) {
      return card;
    }
    card = getDangerousMonster(this.enemy.monsterZone, canBeTarget);
    if (card != null) {
      return card;
    }
    card = getInvincibleMonster(this.enemy.monsterZone, canBeTarget);
    if (card != null) {
      return card;
    }
    if (attack === 0) {
      attack = this.getBestAttack(this.bot);
    }
    return this.getOneEnemyBetterThanValue(attack, true, canBeTarget);
  }

  getProblematicEnemySpell() {
    const card = getFloodgate(this.enemy.spellZone);
    return card;
  }

  getBestEnemyCard(onlyFaceup = false, canBeTarget = false) {
    let card = this.getBestEnemyMonster(onlyFaceup, canBeTarget);
    if (card != null) {
      return card;
    }
    card = this.getBestEnemySpell(onlyFaceup);
    if (card != null) {
      return card;
    }
    return null;
  }

  getBestEnemyMonster(onlyFaceup = false, canBeTarget = false) {
    let card = this.getProblematicEnemyMonster(0, canBeTarget);
    if (card != null) {
      return card;
    }
    card = getHighestAttackMonster(this.enemy.monsterZone, canBeTarget);
    if (card != null) {
      return card;
    }
    const monsters = this.enemy.getMonsters();
    // after GetHighestAttackMonster, the left monsters must be face-down.
    if (monsters.length > 0 && !onlyFaceup) {
      return monsters[0];
    }
    return null;
  }

  getWorstEnemyMonster(onlyATK = false) {
    return orderBy(
      getMonsters(this.enemy.monsterZone).filter(
        (card) => !onlyATK || card.isAttack(),
      ),
      up((card) => card.getDefensePower()),
    )[0];
  }

  getBestEnemySpell(onlyFaceup = false) {
    let card = this.getProblematicEnemySpell();
    if (card != null) {
      return card;
    }
    const spells = this.enemy.getSpells();
    card = spells.find(
      (ecard) =>
        ecard.isFaceup() &&
        (ecard.hasType(CardType.Continuous) || ecard.hasType(CardType.Field)),
    );
    if (card != null) {
      return card;
    }
    if (spells.length > 0 && !onlyFaceup) {
      return spells[0];
    }
    return null;
  }

  getPZone(player, id) {
    if (this.botDuel.isNewRule) {
      return this.botDuel.fields[player].spellZone[id * 4];
    } else {
      return this.botDuel.fields[player].spellZone[6 + id];
    }
  }

  getStringId(id, option) {
    return stringId(id, option);
  }

  isTurn1OrMain2() {
    return this.botDuel.turn === 1 || this.botDuel.phase === DuelPhase.Main2;
  }

  getBotAvailZonesFromExtraDeck(leaving = []) {
    const remove = [leaving].flat();
    const BotMZone = this.bot.monsterZone.slice();
    const EnemyMZone = this.enemy.monsterZone.slice();
    for (let i = 0; i < 7; i++) {
      if (remove.includes(BotMZone[i])) {
        BotMZone[i] = null;
      }
      if (remove.includes(EnemyMZone[i])) {
        EnemyMZone[i] = null;
      }
    }
    if (!this.botDuel.isNewRule) {
      return Zones.MainMonsterZones;
    }
    let result = 0;
    if (BotMZone[5] == null && BotMZone[6] == null) {
      if (EnemyMZone[5] == null) {
        result |= Zones.z6;
      }
      if (EnemyMZone[6] == null) {
        result |= Zones.z5;
      }
    }
    if (
      BotMZone[0] == null &&
      ((BotMZone[1]?.hasLinkMarker(CardLinkMarker.Left) ?? false) ||
        (BotMZone[5]?.hasLinkMarker(CardLinkMarker.BottomLeft) ?? false) ||
        (EnemyMZone[6]?.hasLinkMarker(CardLinkMarker.TopRight) ?? false))
    ) {
      result |= Zones.z0;
    }
    if (
      BotMZone[1] == null &&
      ((BotMZone[0]?.hasLinkMarker(CardLinkMarker.Right) ?? false) ||
        (BotMZone[2]?.hasLinkMarker(CardLinkMarker.Left) ?? false) ||
        (BotMZone[5]?.hasLinkMarker(CardLinkMarker.Bottom) ?? false) ||
        (EnemyMZone[6]?.hasLinkMarker(CardLinkMarker.Top) ?? false))
    ) {
      result |= Zones.z1;
    }
    if (
      BotMZone[2] == null &&
      ((BotMZone[1]?.hasLinkMarker(CardLinkMarker.Right) ?? false) ||
        (BotMZone[3]?.hasLinkMarker(CardLinkMarker.Left) ?? false) ||
        (BotMZone[5]?.hasLinkMarker(CardLinkMarker.BottomRight) ?? false) ||
        (EnemyMZone[6]?.hasLinkMarker(CardLinkMarker.TopLeft) ?? false) ||
        (BotMZone[6]?.hasLinkMarker(CardLinkMarker.BottomLeft) ?? false) ||
        (EnemyMZone[5]?.hasLinkMarker(CardLinkMarker.TopRight) ?? false))
    ) {
      result |= Zones.z2;
    }
    if (
      BotMZone[3] == null &&
      ((BotMZone[2]?.hasLinkMarker(CardLinkMarker.Right) ?? false) ||
        (BotMZone[4]?.hasLinkMarker(CardLinkMarker.Left) ?? false) ||
        (BotMZone[6]?.hasLinkMarker(CardLinkMarker.Bottom) ?? false) ||
        (EnemyMZone[5]?.hasLinkMarker(CardLinkMarker.Top) ?? false))
    ) {
      result |= Zones.z3;
    }
    if (
      BotMZone[4] == null &&
      ((BotMZone[3]?.hasLinkMarker(CardLinkMarker.Right) ?? false) ||
        (BotMZone[6]?.hasLinkMarker(CardLinkMarker.BottomRight) ?? false) ||
        (EnemyMZone[5]?.hasLinkMarker(CardLinkMarker.TopLeft) ?? false))
    ) {
      result |= Zones.z4;
    }
    return result;
  }

  isChainTarget(card) {
    return this.botDuel.chainTargets.some((one) => one === card);
  }

  isChainTargetOnly(card) {
    return (
      this.botDuel.chainTargetOnly.length === 1 &&
      card === this.botDuel.chainTargetOnly[0]
    );
  }

  chainContainsCard(ids) {
    return this.botDuel.currentChain.some((card) => card.isCode(ids));
  }

  chainCountPlayer(player) {
    return this.botDuel.currentChain.filter(
      (card) => card.controller === player,
    ).length;
  }

  chainContainPlayer(player) {
    return this.botDuel.currentChain.some((card) => card.controller === player);
  }

  hasChainedTrap(player) {
    return this.botDuel.currentChain.some(
      (card) => card.controller === player && card.hasType(CardType.Trap),
    );
  }

  getLastChainCard() {
    return this.botDuel.currentChain.at(-1);
  }

  // preferred: PilotCards or card numbers, best first.
  selectPreferredCards(preferred, cards, min, max) {
    const selected = [];
    for (const one of [preferred].flat())
      for (const card of cards)
        if (
          selected.length < max &&
          !selected.includes(card) &&
          (card === one || (typeof one === "number" && card.isCode(one)))
        )
          selected.push(card);
    return selected;
  }

  checkSelectCount(_selected, cards, min, max) {
    const selected = [..._selected];
    if (selected.length < min) {
      for (const card of cards) {
        if (!selected.includes(card)) {
          selected.push(card);
        }
        if (selected.length >= max) {
          break;
        }
      }
    }
    while (selected.length > max) {
      selected.splice(selected.length - 1, 1);
    }
    return selected;
  }

  isMyTurn() {
    return this.botDuel.player === 0;
  }

  isEndPhase() {
    return this.botDuel.phase === DuelPhase.End;
  }
}
