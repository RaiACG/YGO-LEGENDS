// How to play Playmaker - Cyberse Code Talker.
import {
  CardAttribute,
  CardLocation,
  CardType,
  ExecutorType,
  stringId,
} from "../constants.js";
import { down, orderBy, removeFrom } from "../lists.js";
import { RankedMalissExecutor } from "./ranked-maliss.js";
const planned = (type, cardId, func) => ({ type, cardId, func });
const Red = 68059897;
const Hearts = 21848500;
const Witch = 37458564;
const Wicckid = 52698008;
const CodeMagician = 64865;
const Backup = 30118811;
const Wizard = 3723262;
const Mtp = 94722358;
const Mirror = 93453053;
const Underground = 68337209;
const Mouse = 32061192;
const Rabbit = 69272449;
const Cat = 96676583;
const Transcode = 46947713;
const OriginalFirewall = 5043010;
const AlliedCode = 39138610;
const Hare = 20938824;
const Access = 86066372;
const Heatsoul = 61245672;
const Allure = 1475311;

export class PlaymakerCyberseExecutor extends RankedMalissExecutor {
  spentAttributes = new Set();
  revived = new Set();
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(ExecutorType.Activate, 97268402, () =>
      this.defaultEffectVeiler(),
    );
    // Convert a stranded normal summon into a Cyberse Link so Backup and
    // Wizard can extend. Link Disciple works under the Cyberse-only lock.
    this.addExecutor(
      ExecutorType.SpSummon,
      32995276,
      () =>
        !this.bot.getMonsters().some((c) => c.hasType(CardType.Link)) &&
        this.bot.hand.some((c) => c.isCode(30118811, 3723262, 64865)),
    );
    this.addExecutor(
      ExecutorType.Summon,
      3723262,
      () => this.bot.getMonsterCount() === 0,
    );
    this.addExecutor(
      ExecutorType.Summon,
      97268402,
      () => this.bot.getMonsterCount() === 0 && this.bot.hasInHand(30118811),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Allure,
      () =>
        this.bot.deck.length >= 2 &&
        this.bot.hand.some((c) =>
          c.isCode(69272449, 32061192, 96676583, 20938824),
        ) &&
        this.bot.lifePoints > 300,
    );
    this.addExecutor(ExecutorType.Activate, Transcode, () => {
      this.ai.selectCard(Heatsoul, 68059897, 52698008, 24842059);
      return true;
    });
    this.addExecutor(ExecutorType.Activate, OriginalFirewall, () => {
      if (this.activateDescription === stringId(OriginalFirewall, 1)) {
        return true;
      }
      return (
        this.enemy.getMonsterCount() > 0 &&
        (this.botDuel.lastChainPlayer === 1 || this.botDuel.player === 0)
      );
    });
    // The Bologna list has one Rabbit, one MTP and no TB-11. Save its
    // banish for a Link monster or for responding on the opponent's turn.
    for (const old of this.executors.filter(
      (e) =>
        e.cardId === Access ||
        (e.type === ExecutorType.Activate && e.cardId === Mtp) ||
        (e.type === ExecutorType.SpSummon &&
          (e.cardId === AlliedCode || e.cardId === Red || e.cardId === Hearts)),
    )) {
      removeFrom(this.executors, old);
    }
    let index = 0;
    const Prioritize = (type, id, use) =>
      this.executors.splice(index++, 0, planned(type, id, use));
    // A spent Maliss Link is a stronger banish than an exhausted pawn.
    Prioritize(ExecutorType.Activate, Hare, () => {
      if (
        this.dynamicCard.location !== CardLocation.Hand ||
        this.bot.lifePoints <= 900
      ) {
        return false;
      }
      const target = orderBy(
        this.bot.graveyard.filter(
          (c) => c.isCode(Hearts, Red) && !this.revived.has(c.id),
        ),
        down((c) => c.isCode(Hearts)),
      )[0];
      if (target == null) {
        return false;
      }
      this.ai.selectCard(target);
      return true;
    });
    for (const queen of [Hearts, Red]) {
      Prioritize(ExecutorType.Activate, queen, () => {
        if (
          this.dynamicCard.location !== CardLocation.Removed ||
          this.bot.lifePoints <= 900
        ) {
          return false;
        }
        this.revived.add(queen);
        return true;
      });
    }
    Prioritize(ExecutorType.Activate, Access, () => {
      if (this.activateDescription === stringId(Access, 0)) {
        this.ai.selectCard(Red, Hearts, Transcode, Heatsoul, Witch, Wicckid);
        return true;
      }
      // Keep Accesscode for battle even when the only remaining cost is itself.
      const cost = orderBy(
        this.bot.graveyard.filter(
          (c) =>
            c.hasType(CardType.Link) && !this.spentAttributes.has(c.attribute),
        ),
        down((c) => c.isCode(Hearts, Red)),
      )[0];
      if (this.enemy.getFieldCount() === 0 || cost == null) {
        return false;
      }
      this.ai.selectCard(cost);
      this.spentAttributes.add(cost.attribute);
      return true;
    });
    Prioritize(ExecutorType.SpSummon, Access, () => {
      if (
        this.botDuel.turn <= 1 ||
        this.bot.hasInMonstersZone(Access) ||
        !this.bot.getMonsters().some((c) => c.linkCount === 3) ||
        (this.enemy.getMonsterCount() === 0 && this.enemy.lifePoints > 5300)
      ) {
        return false;
      }
      this.ai.selectMaterials([
        Red,
        Transcode,
        Heatsoul,
        Mouse,
        Cat,
        Rabbit,
        Backup,
      ]);
      return true;
    });
    Prioritize(
      ExecutorType.Activate,
      Mtp,
      () =>
        (this.botDuel.player === 1 && this.enemy.getFieldCount() !== 0) ||
        (this.bot.lifePoints > 900 &&
          this.bot.getMonsters().some((c) => c.isCode(Red, Hearts))),
    );
    Prioritize(ExecutorType.Activate, Witch, () => {
      this.ai.selectCard(Underground, Allure, Mirror);
      return true;
    });
    Prioritize(
      ExecutorType.Activate,
      Hearts,
      () =>
        this.dynamicCard.location === CardLocation.MonsterZone &&
        this.bot.hasInSpellZone(Mirror) &&
        this.bot.hasInGraveyard(Red) &&
        this.bot.lifePoints > 1200,
    );
    Prioritize(ExecutorType.SpellSet, Mirror, () =>
      this.bot.hasInMonstersZone(Red),
    );
    Prioritize(
      ExecutorType.SpSummon,
      Witch,
      () =>
        !this.established() &&
        this.bot.hasInSpellZone(Underground) &&
        !this.bot.hasInHand(CodeMagician) &&
        !this.bot.hasInGraveyard(CodeMagician),
    );
    Prioritize(ExecutorType.SpSummon, Wicckid, () => {
      if (
        !this.bot.hasInMonstersZone(Witch) ||
        !this.bot.hasInHand(CodeMagician)
      ) {
        return false;
      }
      this.ai.selectMaterials([Witch, CodeMagician]);
      return true;
    });
    // Let a live Wicckid search and Wizard extend before trading them in.
    Prioritize(ExecutorType.SpSummon, Red, () => {
      if (
        this.established() ||
        (this.bot.hasInHand(Backup) && this.bot.hasInMonstersZone(Wicckid)) ||
        (this.bot.hasInHand(Wizard) &&
          this.bot.hasInMonstersZone(Wicckid) &&
          this.bot.hasInGraveyard(Mouse))
      ) {
        return false;
      }
      this.ai.selectMaterials([Wicckid, Mouse, Rabbit, Cat, 18789533]);
      return true;
    });
    Prioritize(ExecutorType.SpSummon, Hearts, () => {
      if (
        this.established() ||
        !this.bot.hasInMonstersZone(Red) ||
        this.bot.getMonsterCount() < 4
      ) {
        return false;
      }
      this.ai.selectMaterials([Red, 18789533, Backup, Mouse, Rabbit]);
      return true;
    });
    Prioritize(ExecutorType.SpSummon, AlliedCode, () => {
      if (
        this.bot.hasInMonstersZone(AlliedCode) ||
        (!this.bot.hasInGraveyard(Red) && !this.bot.hasInMonstersZone(Red))
      ) {
        return false;
      }
      this.ai.selectMaterials([Hearts, Wizard, Cat, Red, 18789533, Backup]);
      return true;
    });
    // Transcode can restore a spent Link before committing to a Link-4.
    this.executors.splice(
      index++,
      0,
      planned(
        ExecutorType.SpSummon,
        Transcode,
        () =>
          this.bot.graveyard.some((c) =>
            c.isCode(Heatsoul, 68059897, 52698008, 24842059),
          ) && !this.established(),
      ),
    );
    this.executors.splice(
      index++,
      0,
      planned(
        ExecutorType.SpSummon,
        OriginalFirewall,
        () =>
          this.bot.getMonsterCount() >= 3 &&
          this.bot.getMonsters().filter((c) => c.hasType(CardType.Link))
            .length >= 2 &&
          !this.established(),
      ),
    );
  }

  onSelectPlace(id, player, location, available) {
    if (player === 0 && location === CardLocation.MonsterZone) {
      // Transcode must place its revived Link in an arrow. Firewall also
      // needs a co-link to get its bounce, so keep their arrows occupied.
      for (const link of this.bot
        .getMonsters()
        .filter((c) => c.isCode(Transcode, OriginalFirewall))) {
        const open = link.getLinkedZones() & available;
        if (open !== 0) {
          return open;
        }
      }
    }
    return super.onSelectPlace(id, player, location, available);
  }

  onNewTurn() {
    this.spentAttributes.clear();
    this.revived.clear();
    super.onNewTurn();
  }

  established() {
    return this.bot
      .getMonsters()
      .some((c) => c.isCode(OriginalFirewall, AlliedCode, 86066372, 21848500));
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    const link = this.botDuel.currentChain.at(-1);
    if (
      link?.controller === 0 &&
      max > 0 &&
      cards.length > 0 &&
      cards.every((c) => c != null)
    ) {
      if (max === 1 && cards.every((c) => c.controller === 0)) {
        let target;
        const preferred =
          link.id === Hearts &&
          cards.some((c) => c.location === CardLocation.SpellZone)
            ? Mirror
            : link.id === Hearts
              ? Rabbit
              : link.id === Mirror &&
                  cards.every((c) => c.location === CardLocation.Grave)
                ? Red
                : link.id === Mirror
                  ? 20938824
                  : link.id === Witch &&
                      cards.every((c) => c.location === CardLocation.Deck)
                    ? CodeMagician
                    : link.id === Witch
                      ? Underground
                      : 0;
        if (
          preferred !== 0 &&
          cards.find((c) => c.id === preferred) != null &&
          ((target = cards.find((c) => c.id === preferred)), true)
        ) {
          return [target];
        }
      }
      if (
        link.id === Access &&
        max === 1 &&
        cards.every((c) => c.controller === 1)
      ) {
        return orderBy(
          cards,
          down((c) => (c.isFaceup() ? c.attack : 1200)),
        ).slice(0, 1);
      }
      if (
        link.id === 30118811 &&
        max === 1 &&
        cards.every((c) => c.location === CardLocation.Deck)
      ) {
        let choice;
        // When Wizard has no DARK body to revive, discard Code Magician
        // for Dotscaper or take a playable pawn before the normal summon.
        const liveWizard =
          this.bot.getMonsters().some((c) => c.hasType(CardType.Link)) &&
          this.bot.graveyard.some(
            (c) =>
              c.hasType(CardType.Monster) && c.attribute === CardAttribute.Dark,
          );
        const order = [
          liveWizard ? 3723262 : 64865,
          32061192,
          20938824,
          69272449,
        ];
        for (const code of order) {
          if (
            cards.find((c) => c.id === code) != null &&
            ((choice = cards.find((c) => c.id === code)), true)
          ) {
            return [choice];
          }
        }
      }
      if (
        link.id === Allure &&
        cards.some((c) => c.isCode(32061192, 69272449, 96676583))
      ) {
        return orderBy(
          cards,
          down((c) => c.isCode(32061192, 69272449, 96676583)),
        ).slice(0, 1);
      }
      if (
        link.id === OriginalFirewall &&
        cards.some(
          (c) => c.controller === 1 && c.location === CardLocation.MonsterZone,
        )
      ) {
        return orderBy(
          cards.filter(
            (c) =>
              c.controller === 1 && c.location === CardLocation.MonsterZone,
          ),
          down((c) => c.attack),
        ).slice(0, max);
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default PlaymakerCyberseExecutor;
