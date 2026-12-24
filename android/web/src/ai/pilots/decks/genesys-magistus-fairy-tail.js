// How to play Genesys Magistus Fairy Tail - Kotton, Genesys Magistus Fairy Tail - Goosby.
import {
  CardLocation,
  CardRace,
  ExecutorType,
  stringId,
} from "../constants.js";
import { DefaultExecutor } from "../default-executor.js";
import { down, orderBy, up } from "../lists.js";
const Regulus = 96228804;
const Empire = 34041788;
const Mastery = 38943357;
const Arrow = 60439482;
const MaidVerre = 22623509;
const MaidGenni = 7656689;
const Genia = 40041559;
const Luna = 86937530;
const Snow = 55623480;
const Match = 19144622;
const Wiccat = 27632520;
const Ball = 56725612;
const Tails = 82119326;
const Once = 19326613;
const Weaver = 78021082;
const Teller = 4026187;
const Rilliona = 72498838;
const Zoroa = 36099130;
const Crowley = 875572;
const Invocation = 34933456;
const Creation = 57916305;
const Lacrima = 73664385;
const Genni = 64756282;
const Schmietta = 21744288;
const Haine = 84523092;
const Vice = 9603252;
const Ninaruru = 8660395;
const Wardrobe = 74689476;
const BattleZoroa = 37260677;
const Gordian = 66236707;
const Trunade = 2729965;
const ToGrave = 504;
const Add = 506;
const Special = 509;
const Detach = 519;

export class GenesysMagistusFairyTailExecutor extends DefaultExecutor {
  constructor(ai, duel) {
    super(ai, duel);

    this.addExecutor(
      ExecutorType.Activate,
      42141493,
      () => this.botDuel.player === 1 && this.bot.getFieldCount() === 0,
    );
    this.addExecutor(
      ExecutorType.Activate,
      67750322,
      () => this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(ExecutorType.Activate, 8267140, () =>
      this.defaultCosmicCyclone(),
    );
    this.addExecutor(ExecutorType.Activate, Gordian, () =>
      this.removeThreat(true),
    );
    this.addExecutor(ExecutorType.Activate, Trunade, () =>
      this.removeThreat(false),
    );
    this.addExecutor(ExecutorType.Activate, Regulus, () => this.useRegulus());
    this.addExecutor(
      ExecutorType.Activate,
      Empire,
      () => !this.bot.hasInSpellZone(Empire, false, true),
    );
    this.addExecutor(ExecutorType.Activate, Mastery);
    this.addExecutor(ExecutorType.Activate, Rilliona);
    this.addExecutor(ExecutorType.Activate, MaidVerre);
    this.addExecutor(ExecutorType.Activate, MaidGenni, () =>
      this.useMaidGenni(),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Ball,
      () =>
        !this.bot.hasInSpellZone(Ball, false, true) ||
        (this.dynamicCard.isFaceup() &&
          this.dynamicCard.location === CardLocation.SpellZone),
    );
    this.addExecutor(
      ExecutorType.Summon,
      Luna,
      () => !this.bot.hasInMonstersZone(Luna),
    );
    this.addExecutor(ExecutorType.Activate, Luna, () => this.useLuna());
    this.addExecutor(ExecutorType.SpSummon, 46772449, () =>
      this.defaultEvilswarmExcitonKnightSummon(),
    );
    this.addExecutor(ExecutorType.Activate, 46772449, () =>
      this.defaultEvilswarmExcitonKnightEffect(),
    );
    this.addExecutor(ExecutorType.Activate, Creation);
    this.addExecutor(ExecutorType.Activate, Genia);
    this.addExecutor(
      ExecutorType.SpSummon,
      Wiccat,
      () => !this.bot.hasInMonstersZone(Wiccat),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Wiccat,
      () =>
        this.dynamicCard.location !== CardLocation.Grave ||
        this.botDuel.chainTargets.some(
          (c) => c.controller === 0 && c.isCode(Luna, Snow, Match),
        ),
    );
    this.addExecutor(
      ExecutorType.Activate,
      Match,
      () =>
        this.activateDescription !== stringId(Match, 2) ||
        (this.bot.lifePoints > 500 &&
          (this.bot.hasInHand(Tails) ||
            this.bot.hasInSpellZone(Tails) ||
            this.bot.hasInMonstersZone(Weaver))),
    );
    this.addExecutor(ExecutorType.Activate, Lacrima);
    this.addExecutor(ExecutorType.Activate, Once);
    this.addExecutor(ExecutorType.Activate, Invocation);
    this.addExecutor(ExecutorType.Activate, Tails);
    this.addExecutor(
      ExecutorType.Activate,
      Teller,
      () =>
        this.botDuel.lastChainPlayer === 1 ||
        this.activateDescription === stringId(Teller, 0),
    );
    this.addExecutor(ExecutorType.Activate, Weaver);
    this.addExecutor(ExecutorType.Activate, Snow, () => this.useSnow());
    this.addExecutor(ExecutorType.Summon, Rilliona);
    this.addExecutor(ExecutorType.Summon, Zoroa);
    this.addExecutor(ExecutorType.Activate, Zoroa);
    this.addExecutor(ExecutorType.Activate, Crowley);
    this.addExecutor(ExecutorType.Activate, Genni, () => this.useCrafter());
    this.addExecutor(ExecutorType.Activate, Schmietta, () => this.useCrafter());
    this.addExecutor(ExecutorType.Summon, Schmietta);
    this.addExecutor(ExecutorType.Summon, Genni);
    this.addExecutor(
      ExecutorType.Activate,
      Haine,
      () =>
        this.enemy.getFieldCount() > 0 && this.botDuel.lastChainPlayer !== 0,
    );
    this.addExecutor(ExecutorType.Activate, Vice);
    this.addExecutor(
      ExecutorType.Activate,
      Arrow,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.botDuel.lastChainPlayer === 1,
    );
    this.addExecutor(
      ExecutorType.Activate,
      56894757,
      () =>
        this.dynamicCard.location === CardLocation.Grave ||
        this.enemy.getSpells().length > 0,
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      BattleZoroa,
      () => !this.bot.hasInMonstersZone(Wiccat),
    );
    this.addExecutor(ExecutorType.Activate, BattleZoroa);
    this.addExecutor(
      ExecutorType.SpSummon,
      Wardrobe,
      () => !this.bot.hasInMonstersZone(Wiccat) && !this.bot.hasInExtra(Wiccat),
    );
    this.addExecutor(ExecutorType.Activate, Wardrobe);
    this.addExecutor(ExecutorType.Activate, Ninaruru);
    this.addExecutor(ExecutorType.Activate, 35877582, () =>
      this.enemy.getMonsters().some((c) => c.isFaceup()),
    );
    this.addExecutor(
      ExecutorType.Activate,
      80843006,
      () => this.botDuel.player === 1,
    );
    this.addExecutor(ExecutorType.SpSummon, 82633039, () =>
      this.defaultCastelTheSkyblasterMusketeerSummon(),
    );
    this.addExecutor(ExecutorType.Activate, 82633039, () =>
      this.defaultCastelTheSkyblasterMusketeerEffect(),
    );
    this.addExecutor(
      ExecutorType.SpSummon,
      6983839,
      () =>
        this.enemy.getSpellCountWithoutField() > 1 &&
        !this.bot.hasInMonstersZone(Wiccat),
    );
    this.addExecutor(
      ExecutorType.Activate,
      6983839,
      () => this.enemy.getSpellCountWithoutField() > 0,
    );
    this.addExecutor(
      ExecutorType.Summon,
      Snow,
      () =>
        this.enemy.getMonsterCount() > 0 || this.bot.getMonsterCount() === 1,
    );
    this.addExecutor(ExecutorType.Summon, Match);
    this.addExecutor(ExecutorType.SpellSet, Lacrima);
    this.addExecutor(ExecutorType.SpellSet, Arrow);
    this.addExecutor(ExecutorType.Repos, () => this.defaultMonsterRepos());
  }

  useRegulus() {
    if (this.dynamicCard.location !== CardLocation.Hand) {
      return true;
    }
    const reveal = orderBy(
      this.bot.hand.filter(
        (c) =>
          c !== this.dynamicCard &&
          c.isMonster() &&
          c.race === CardRace.Spellcaster,
      ),
      up((c) => c.level),
    )[0];
    if (reveal == null || this.bot.lifePoints <= reveal.level * 300) {
      return false;
    }
    this.ai.selectCard(reveal);
    return true;
  }

  useMaidGenni() {
    if (this.dynamicCard.location === CardLocation.Hand) {
      return true;
    }
    const threatened = this.botDuel.chainTargets.findLast(
      (c) =>
        c.controller === 0 &&
        c.location === CardLocation.MonsterZone &&
        c.race === CardRace.Spellcaster,
    );
    if (threatened != null && this.botDuel.lastChainPlayer === 1) {
      this.ai.selectCard(threatened);
      return true;
    }
    if (
      this.botDuel.player === 1 &&
      !this.bot.hasInMonstersZone(Haine) &&
      this.bot.hand.some((c) => c.isSpell())
    ) {
      this.ai.selectCard(this.dynamicCard);
      return true;
    }
    return false;
  }

  useCrafter() {
    if (this.dynamicCard.location === CardLocation.Grave) {
      return true;
    }
    if (this.bot.hasInMonstersZone(Haine)) {
      return false;
    }
    const discard = orderBy(
      this.bot.hand.filter((c) => c.isSpell()),
      down((c) => c.isCode(Creation, Tails, Once)),
    )[0];
    if (discard == null) {
      return false;
    }
    this.ai.selectCard(discard);
    return true;
  }

  useLuna() {
    if (this.activateDescription === stringId(Luna, 0)) {
      return true;
    }
    // The client normalizes the native optional summon trigger (description 221) to -1.
    if (
      this.activateDescription === -1 &&
      this.botDuel.lastSummonPlayer === 0 &&
      this.botDuel.lastSummonedCards.includes(this.dynamicCard)
    ) {
      return true;
    }
    const target = this.util.getBestEnemyMonster(true, true);
    if (target == null) {
      return false;
    }
    if (
      target.attack < 2000 &&
      !target.isMonsterDangerous() &&
      !this.botDuel.chainTargets.includes(this.dynamicCard)
    ) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  useSnow() {
    if (this.dynamicCard.location !== CardLocation.Grave) {
      return this.enemy.getMonsterCount() > 0;
    }
    // Seven GY cards must suffice. Keep live recursion and whichever field spell is active.
    const fuel = orderBy(
      this.bot.graveyard.filter(
        (c) =>
          c !== this.dynamicCard &&
          !c.isCode(Match, Wiccat, Once, Tails, Genni, Lacrima),
      ),
      down(
        (c) =>
          this.bot.graveyard.filter((other) => other.isCode(c.id)).length > 1,
      ),
    ).slice(0, 7);
    if (
      fuel.length < 7 ||
      (this.botDuel.player === 1 &&
        !this.enemy.getMonsters().some((c) => c.isFaceup() && !c.isDisabled()))
    ) {
      return false;
    }
    this.ai.selectCard(fuel);
    return true;
  }

  removeThreat(costly) {
    const target = orderBy(
      this.enemy
        .getMonsters()
        .concat(this.enemy.getSpells())
        .filter(
          (c) =>
            (!costly || c.isFaceup()) &&
            !c.isShouldNotBeTarget() &&
            !c.isShouldNotBeSpellTrapTarget(),
        ),
      down((c) => c.isFloodgate() || c.isMonsterDangerous()),
      down((c) => c.attack),
    )[0];
    if (
      target == null ||
      (costly &&
        target.attack < 2200 &&
        !target.isFloodgate() &&
        !target.isMonsterDangerous())
    ) {
      return false;
    }
    this.ai.selectCard(target);
    return true;
  }

  onSelectYesNo(desc) {
    if (desc === stringId(Empire, 0) || desc === stringId(Tails, 2)) {
      return true;
    }
    return super.onSelectYesNo(desc);
  }

  onSelectCard(cards, min, max, hint, cancelable) {
    const link = this.botDuel.currentChain.at(-1);
    if (link == null || link.controller !== 0) {
      return super.onSelectCard(cards, min, max, hint, cancelable);
    }
    if (
      link.isCode(Wiccat) &&
      hint === Detach &&
      max === 2 &&
      cards.length === 2
    ) {
      // The core permits a second detach only when a second Deck card can be sent.
      const liveTargets = [Match, Snow, Once, Tails].filter(
        (id) =>
          !this.bot.hasInHandOrInMonstersZoneOrInGraveyard(id) &&
          !this.bot.hasInSpellZone(id) &&
          !this.bot.hasInBanished(id) &&
          !cards.some((c) => c != null && c.isCode(id)),
      ).length;
      if (liveTargets >= 2) {
        return [...cards];
      }
    }
    let order = null;
    if (link.isCode(Regulus) && hint === Add) {
      order = this.bot.hasInHandOrInSpellZone(Empire)
        ? [Arrow, Empire]
        : [Empire, Arrow];
    } else if (link.isCode(Mastery) && hint === Add) {
      order = this.bot.hasInHandOrHasInMonstersZone(Regulus)
        ? [Empire, MaidVerre]
        : [Regulus, Empire];
    } else if (link.isCode(Empire) && hint === Add) {
      order = this.bot.hasInHandOrHasInMonstersZone(Regulus)
        ? [MaidVerre, Regulus]
        : [Regulus, MaidVerre];
    } else if (link.isCode(Empire) && hint === Special) {
      order = [Rilliona, Regulus, MaidVerre, Zoroa];
    } else if (link.isCode(MaidVerre) && hint === Add) {
      order = [Lacrima, Creation];
    } else if (link.isCode(Rilliona) && hint === Add) {
      order = [Invocation, Lacrima];
    } else if (link.isCode(Creation) && hint === Add) {
      order = this.bot.hasInHandOrHasInMonstersZone(MaidVerre)
        ? [MaidGenni, Genni, Schmietta]
        : [MaidVerre, MaidGenni];
    } else if (link.isCode(Ball) && hint === Add) {
      order = [Luna, Match, Snow];
    } else if (link.isCode(Luna) && hint === Add) {
      order = this.bot.hasInHandOrHasInMonstersZone(Genia)
        ? [Luna, Match, Snow]
        : [Genia, Match, Luna];
    } else if (link.isCode(Match) && hint === Add) {
      order = this.bot.hasInHandOrInSpellZone(Ball)
        ? [Tails, Once, Ball]
        : [Ball, Tails, Once];
    } else if (
      link.isCode(Wiccat) &&
      hint === ToGrave &&
      cards.every((c) => c.location === CardLocation.Deck)
    ) {
      order = [Match, Snow, Once, Tails];
    } else if (link.isCode(Invocation, Tails) && hint === Special) {
      order = [Weaver, Teller, Vice];
    } else if (link.isCode(Lacrima) && hint === Special) {
      order = [Zoroa, Rilliona, Haine];
    } else if (link.isCode(Lacrima, Schmietta) && hint === ToGrave) {
      order = [Genni, Once, Tails];
    } else if (link.isCode(Weaver) && hint === Special) {
      order = [Luna, Snow, Match];
    } else if (link.isCode(MaidGenni, Genni, Schmietta) && hint === Special) {
      order = [Haine, MaidVerre, MaidGenni];
    } else if (link.isCode(Zoroa)) {
      order = [Ninaruru, Rilliona, MaidVerre, Crowley];
    }
    if (order != null) {
      const preferred = [
        ...new Set(
          order.flatMap((id) =>
            cards.filter((c) => c.controller === 0 && c.isCode(id)),
          ),
        ),
      ].slice(0, max);
      if (preferred.length >= min && preferred.length > 0) {
        return preferred;
      }
    }
    return super.onSelectCard(cards, min, max, hint, cancelable);
  }
}

export default GenesysMagistusFairyTailExecutor;
