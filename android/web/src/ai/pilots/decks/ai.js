// How to play Ai - The Arrival.
import { CardId } from "./ignister.js";
import { CardLocation, ExecutorType } from "../constants.js";
import { IgnisterExecutor } from "./ignister.js";
const planned = (type, cardId, func) => ({ type, cardId, func });
const Infant = 74567889;
const MeetYou = 6552971;
const AnimePikari = 16020923;
const Pegasus = 98506199;
const Arrival = 11738489;
const Danmari = 66192538;
const Hiyari = 41306080;
const Doshin = 78751195;
const Gatchiri = 82257671;

export class AiExecutor extends IgnisterExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    let i = 0;
    const Play = (type, id, when) =>
      this.executors.splice(
        i++,
        0,
        planned(type, id, () => when()),
      );
    Play(ExecutorType.Activate, 55144522, () => this.bot.deck.length > 3);
    Play(ExecutorType.Activate, 18144506, () => this.enemy.getSpellCount() > 0);
    Play(ExecutorType.Activate, 10045474, () =>
      this.defaultInfiniteImpermanence(),
    );
    Play(
      ExecutorType.Activate,
      44095762,
      () => this.enemy.battlingMonster != null,
    );
    Play(
      ExecutorType.Activate,
      Danmari,
      () => this.botDuel.lastChainPlayer === 1,
    );
    Play(ExecutorType.Activate, MeetYou, () => {
      this.ai.selectCard(
        this.bot.hasInHand(CardId.Pikari) ? 24882256 : CardId.LightDragon,
      );
      this.ai.selectNextCard(CardId.Achichi, CardId.Pikari, AnimePikari);
      return this.bot.lifePoints > 2300;
    });
    Play(
      ExecutorType.Activate,
      Arrival,
      () => this.enemy.getMonsterCount() > 0,
    );
    Play(
      ExecutorType.SpSummon,
      Arrival,
      () =>
        !this.bot.hasInMonstersZone(Arrival) && this.bot.getMonsterCount() >= 3,
    );
    // Extend while the starter is still on the field. Linking it away first strands the hand extenders.
    for (const id of [Hiyari, Doshin]) {
      Play(
        ExecutorType.SpSummon,
        id,
        () => !this.bot.hasInMonstersZone(Arrival),
      );
      Play(
        ExecutorType.Activate,
        id,
        () =>
          this.dynamicCard.location === CardLocation.Hand &&
          !this.bot.hasInMonstersZone(Arrival),
      );
    }
    Play(
      ExecutorType.SpSummon,
      CardId.DarkTemplar,
      () =>
        !this.bot.hasInMonstersZone(Arrival) &&
        !this.bot.hasInMonstersZone(CardId.DarkTemplar) &&
        this.bot.getMonsterCount() >= 3,
    );
    Play(
      ExecutorType.Summon,
      AnimePikari,
      () => !this.bot.hasInHand(CardId.Achichi),
    );
    Play(ExecutorType.Activate, AnimePikari, () => true);
    Play(
      ExecutorType.SpSummon,
      Infant,
      () =>
        !this.bot.hasInMonstersZone(Infant) &&
        this.bot.getMonsterCount() === 1 &&
        !this.bot.hasInMonstersZone(Arrival),
    );
    Play(ExecutorType.Activate, Infant, () => true);
    this.addExecutor(ExecutorType.Activate, 83764718);
    this.addExecutor(ExecutorType.SpSummon, Gatchiri);
    this.addExecutor(
      ExecutorType.Activate,
      Gatchiri,
      () =>
        this.dynamicCard.location === CardLocation.Hand ||
        this.dynamicCard.location === CardLocation.Grave,
    );
    this.addExecutor(ExecutorType.SpSummon, Pegasus);
    this.addExecutor(
      ExecutorType.Activate,
      Pegasus,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.enemy.getSpellCount() > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      24882256,
      () => !this.bot.hasInMonstersZone(Arrival),
    );
    this.addExecutor(ExecutorType.Activate, 24882256);
    this.addExecutor(ExecutorType.SpellSet, 44095762);
    this.addExecutor(ExecutorType.SpellSet, 10045474);
  }
}

export default AiExecutor;
