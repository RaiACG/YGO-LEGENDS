"""Original relics of 2026-12-25: they let Decks of the first years keep up with later eras, and twelve of them are used by hand.

A relic used by hand is an Ignition Effect of a card that is in no pile (ignition below): the core lists it at location 0
during your Main Phase, and its description (passives.py --[[relic-use]]) tells the client which relic it is, so that the
relic bar offers it.
"""

from game_types import Run

# key, name, price, rules text, illustration (card name), tag
ROWS = [
    (
        "crown_of_the_old_king",
        "Crown of the Old King",
        140,
        "Monsters you Tribute Summon gain 700 ATK/DEF and cannot be destroyed by card effects.",
        "The Creator",
        "offense",
    ),
    (
        "heirs_of_the_throne",
        "Heirs of the Throne",
        120,
        "Once per turn, when you Tribute Summon a monster: Special Summon 1 of the monsters Tributed for it from your GY in Defense Position.",
        "Soul Release",
        "summon",
    ),
    (
        "courtly_welcome",
        "Courtly Welcome",
        100,
        "Once per turn, when you Tribute Summon a monster: Draw 1 card.",
        "Royal Tribute",
        "draw",
    ),
    (
        "plain_truth",
        "Plain Truth",
        150,
        "Normal Monsters you control are unaffected by your opponent's monster effects.",
        "Summoned Skull",
        "defense",
    ),
    (
        "border_toll",
        "Border Toll",
        120,
        "Once per turn, when your opponent Special Summons a monster(s) from the Extra Deck: Draw 1 card.",
        "The Dark Door",
        "draw",
    ),
    (
        "great_equalizer",
        "The Great Equalizer",
        130,
        "Monsters your opponent Special Summoned from the Extra Deck lose 500 ATK.",
        "Gravity Bind",
        "defense",
    ),
    (
        "third_bell",
        "The Third Bell",
        90,
        "On every third turn of the Duel, monsters you control gain 1000 ATK.",
        "Final Countdown",
        "offense",
    ),
    (
        "returning_page",
        "Returning Page",
        160,
        "Once per Duel, the first Normal Spell you activate returns to your hand after it resolves.",
        "Spell Reproduction",
        "draw",
    ),
    (
        "masters_exchange",
        "Master's Exchange",
        120,
        "Once per turn, during your Main Phase: You can shuffle 1 card from your hand into the Deck, then draw 1 card.",
        "Magical Mallet",
        "draw",
    ),
    (
        "stopped_hourglass",
        "Stopped Hourglass",
        140,
        "Once per Duel, during your Main Phase: You can make your opponent skip their next Battle Phase.",
        "Hourglass of Life",
        "defense",
    ),
    (
        "fallen_star",
        "Fallen Star",
        260,
        "Once per Duel, during your Main Phase: You can destroy all monsters your opponent controls. Your monsters cannot attack this turn.",
        "Meteor of Destruction",
        "offense",
    ),
    (
        "devils_toss",
        "Devil's Toss",
        70,
        "Once per turn, during your Main Phase: You can toss a coin. Heads: Draw 1 card. Tails: Lose 700 LP.",
        "Second Coin Toss",
        "draw",
    ),
    (
        "twin_dawn",
        "Twin Dawn",
        130,
        "Once per Duel, during your Main Phase: You can choose 1 face-up monster you control. It can make a second attack during each Battle Phase this turn.",
        "Twin Swords of Flashing Light - Tryce",
        "offense",
    ),
    (
        "fresh_hand",
        "Fresh Hand",
        110,
        "Once per Duel, during your Main Phase: You can shuffle your entire hand into the Deck, then draw the same number of cards.",
        "Reasoning",
        "draw",
    ),
    (
        "heart_of_the_cards",
        "Heart of the Cards",
        180,
        "Once per Duel, during your Main Phase, if your LP are 4000 or less: You can add 1 card of your choice from your Deck to your hand.",
        "Reversal Quiz",
        "draw",
    ),
    (
        "stolen_soul",
        "Stolen Soul",
        240,
        "Once per Duel, during your Main Phase: You can Special Summon 1 monster from either GY.",
        "Soul Taker",
        "summon",
    ),
    (
        "rod_of_command",
        "Rod of Command",
        200,
        "Once per Duel, during your Main Phase: You can take control of 1 face-up monster your opponent controls until the End Phase.",
        "Brain Control",
        "offense",
    ),
    (
        "wheel_of_fate",
        "Wheel of Fate",
        90,
        "Once per Duel, during your Main Phase: You can toss a coin. Heads: Destroy all monsters your opponent controls. Tails: Destroy all monsters you control.",
        "Roulette Barrel",
        "offense",
    ),
    (
        "blood_for_power",
        "Blood for Power",
        90,
        "Once per turn, during your Main Phase: You can pay 1000 LP; 1 face-up monster you control gains 1000 ATK until the end of this turn.",
        "Berserk Dragon",
        "offense",
    ),
    (
        "collectors_pride",
        "Collector's Pride",
        130,
        "Monsters you control gain 50 ATK for each relic you own.",
        "Dragon Treasure",
        "offense",
    ),
    (
        "dragons_hoard",
        "Dragon's Hoard",
        120,
        "Monsters you control gain 100 ATK for every 50 coins you hold (max. 1000).",
        "Greed",
        "offense",
    ),
    (
        "guardian_angel",
        "Guardian Angel",
        110,
        "Once per Duel, the first time your LP become 3000 or less: Draw 2 cards.",
        "Guardian Angel Joan",
        "draw",
    ),
    (
        "third_link",
        "The Third Link",
        100,
        "Once per turn, after a Chain of 3 or more cards or effects resolves: Draw 1 card.",
        "Chain Destruction",
        "draw",
    ),
    (
        "grand_entrance",
        "Grand Entrance",
        160,
        "Once per turn, when you Special Summon a monster(s) from the Extra Deck: Destroy 1 Spell/Trap your opponent controls.",
        "Chaos End",
        "offense",
    ),
    (
        "crowd_pleaser",
        "Crowd Pleaser",
        120,
        "Each time you Summon your third monster in a turn: Draw 1 card.",
        "Troop Dragon",
        "summon",
    ),
    (
        "quick_fuse",
        "Quick Fuse",
        120,
        "You can activate Trap Cards the turn they are Set.",
        "Reverse Trap",
        "defense",
    ),
    (
        "dogmatika_creed",
        "Creed of the Dogmatika",
        140,
        '"Dogmatika" monsters you control gain 400 ATK/DEF. Once per turn, during your Main Phase: You can send 1 card from your hand or 1 monster from your Extra Deck to the GY; add 1 "Dogmatika" card from your Deck to your hand.',
        "Horn of Heaven",
        "draw",
    ),
]
CREED_BOOST = 400
DOGMATIKA = 0x146  # the archetype's set code
CROWN_BOOST = 700
EQUALIZER_LOSS = 500
BELL_BOOST = 1000
TOSS_LOSS = 700  # LP
HEART_LP = 4000
BLOOD_PRICE = 1000  # LP
BLOOD_BOOST = 1000
RELIC_BOOST = 50
HOARD_BOOST, HOARD_COINS, HOARD_CAP = 100, 50, 1000
ANGEL_LP = 3000
LONG_CHAIN = 3
CROWD = 3
# What a Deck needs before the relic is offered.
TRAPS_NEEDED = 4
EXTRA_NEEDED = 3
DOGMATIKA_NEEDED = 3
TYPE_TRAP = 0x4
TYPES_EXTRA = 0x4802040  # Fusion, Synchro, Xyz and Link
# The first opponents have next to nothing in their Extra Decks, except on the journey through the eras.
EXTRA_DECK_ROUND = 3
AGAINST_EXTRA_DECKS = ("border_toll", "great_equalizer")
# The relics used by hand, each with the card that holds its effect: the one whose artwork the relic shows
# (relic-cards.js), so that a Chain shows the relic. Only a screen that offers these effects may sell them
# (campaign-host.js turns `offers_by_hand` on).
BY_HAND = {
    "masters_exchange": 5556668,  # Exchange
    "stopped_hourglass": 43530283,  # Hourglass of Courage
    "fallen_star": 64274292,  # Meteorain
    "devils_toss": 96012004,  # Lucky Chance
    "twin_dawn": 40225398,  # Twin-Sword Marauder
    "fresh_hand": 58577036,  # Reasoning
    "heart_of_the_cards": 5990062,  # Reversal Quiz
    "stolen_soul": 81510157,  # Soul Taker
    "rod_of_command": 87910978,  # Brain Control
    "wheel_of_fate": 46303688,  # Roulette Barrel
    "blood_for_power": 85605684,  # Berserk Dragon
    "dogmatika_creed": 1984618,  # Nadir Servant
}
# The relics for one archetype, which the player's own duelist may start with (own_duelist.py).
ARCHETYPES = ("dogmatika_creed",)
offers_by_hand = False
DUEL_COUNT = (
    190092500  # the first of the numbers under which the core counts uses per Duel
)
TRIBUTE_SUMMONED = "c:IsSummonType(SUMMON_TYPE_TRIBUTE)"


def install(artifact) -> None:
    """Register the relics of ROWS with the relic table (artifact is the relic builder it is given)."""
    for key, name, price, text, art, tag in ROWS:
        artifact(key, name, price, text, art, "dec25_" + key, 0, tag)


def eligible(run: Run, key: str):
    """False when a run may not be offered the relic `key` of this file."""
    if key in BY_HAND and (not offers_by_hand or run.get("history_mode") == "tag"):
        return False
    if key in AGAINST_EXTRA_DECKS:
        import all_eras

        return (
            int(run.get("round", 0) or 0) >= EXTRA_DECK_ROUND
            or run.get("loop", 0) > 0
            or all_eras.current(run) is not None
        )
    if key == "quick_fuse":
        return deck_holds(
            run, lambda card: card["data"]["type"] & TYPE_TRAP, TRAPS_NEEDED
        )
    if key == "dogmatika_creed":
        return deck_holds(run, is_dogmatika, DOGMATIKA_NEEDED)
    if key == "grand_entrance":
        return deck_holds(run, extra_deck_card, EXTRA_NEEDED)
    return None


def extra_deck_card(card) -> bool:
    """Whether the card goes to the Extra Deck."""
    return bool(card["data"]["type"] & TYPES_EXTRA)


def is_dogmatika(card) -> bool:
    return DOGMATIKA in card["data"]["setcodes"]


def deck_holds(run: Run, test, needed: int) -> bool:
    """Whether the Deck has `needed` cards that pass `test`."""
    import campaign
    from relic_affinity import deck_cards

    deck = deck_cards(run)
    return sum(n for code, n in deck.items() if test(campaign.BY_ID[code])) >= needed


# ---- duel scripts ------------------------------------------------------------------------------------------------------
def by_hand(holder: int, count: str, condition: str, operation: str) -> str:
    """An effect you activate in your Main Phase while the Lua `condition` holds, as often as `count` (SetCountLimit) says.
    `holder` is the card it hangs on. The core makes no cards before a Duel begins, so it is registered at the first Draw
    Phase."""
    return f"""do local s=Effect.GlobalEffect() s:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) s:SetCode(EVENT_PHASE_START|PHASE_DRAW)
s:SetOperation(function(s) s:Reset() local holder=Duel.CreateToken(0,{holder})
local x=Effect.CreateEffect(holder) x:SetType(EFFECT_TYPE_IGNITION) --[[relic-use]] x:SetProperty(EFFECT_FLAG_UNCOPYABLE|EFFECT_FLAG_CANNOT_DISABLE|EFFECT_FLAG_CANNOT_INACTIVATE)
x:SetCountLimit({count}) x:SetCondition(function(e,tp) return {condition} end)
x:SetOperation(function(e,tp) --[[relic-hint]] {operation} end) Duel.RegisterEffect(x,0) end) Duel.RegisterEffect(s,0) end"""


def ignition(key: str, condition: str, operation: str, per_duel=False) -> str:
    """by_hand() for the relic `key` of this file: once per turn, or once per Duel."""
    count = (
        f"1,{DUEL_COUNT + list(BY_HAND).index(key)},EFFECT_COUNT_CODE_DUEL"
        if per_duel
        else "1"
    )
    return by_hand(BY_HAND[key], count, condition, operation)


def crown() -> str:
    from approved_relic_effects import stat

    return "\n".join(
        (
            stat("EFFECT_UPDATE_ATTACK", CROWN_BOOST, TRIBUTE_SUMMONED),
            stat("EFFECT_UPDATE_DEFENSE", CROWN_BOOST, TRIBUTE_SUMMONED),
            stat("EFFECT_INDESTRUCTABLE_EFFECT", 1, TRIBUTE_SUMMONED),
        )
    )


def on_tribute_summon(operation: str, condition="true") -> str:
    """Once per turn, `operation` when you Tribute Summon; there tc is the monster."""
    from approved_relic_effects import event

    mine = "eg:GetFirst():IsControler(0) and eg:GetFirst():IsSummonType(SUMMON_TYPE_TRIBUTE)"
    return (
        "do local used=-1 "
        + event(
            "EVENT_SUMMON_SUCCESS",
            f"local tc=eg:GetFirst() used=Duel.GetTurnCount() {operation}",
            f"used~=Duel.GetTurnCount() and {mine} and ({condition})",
        )
        + " end"
    )


def heirs() -> str:
    can = "function(c,e) return c:IsControler(0) and c:IsLocation(LOCATION_GRAVE) and c:IsCanBeSpecialSummoned(e,0,0,false,false,POS_FACEUP_DEFENSE) end"
    return on_tribute_summon(
        f"local g=tc:GetMaterial():Filter({can},nil,e) Duel.Hint(HINT_SELECTMSG,0,HINTMSG_SPSUMMON) local s=g:Select(0,1,1,nil) Duel.SpecialSummon(s,0,0,0,false,false,POS_FACEUP_DEFENSE)",
        f"Duel.GetLocationCount(0,LOCATION_MZONE)>0 and eg:GetFirst():GetMaterial():IsExists({can},1,nil,e)",
    )


def border_toll() -> str:
    from approved_relic_effects import event

    visitor = "function(c) return c:IsSummonPlayer(1) and c:IsSummonLocation(LOCATION_EXTRA) end"
    return (
        "do local used=-1 "
        + event(
            "EVENT_SPSUMMON_SUCCESS",
            "used=Duel.GetTurnCount() Duel.Draw(0,1,REASON_EFFECT)",
            f"used~=Duel.GetTurnCount() and eg:IsExists({visitor},1,nil)",
        )
        + " end"
    )


def plain_truth() -> str:
    return """do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_IMMUNE_EFFECT) e:SetTargetRange(LOCATION_MZONE,0)
e:SetTarget(function(e,c) return c:IsFaceup() and c:IsType(TYPE_NORMAL) end)
e:SetValue(function(e,te) return te:GetOwnerPlayer()==1 and te:IsActiveType(TYPE_MONSTER) end) Duel.RegisterEffect(e,0) end"""


def returning_page() -> str:
    from approved_relic_effects import event

    return (
        "do local page=nil local done=false "
        + event(
            "EVENT_CHAIN_SOLVING",
            "page=re:GetHandler()",
            "not page and rp==0 and re:IsHasType(EFFECT_TYPE_ACTIVATE) and re:GetActiveType()==TYPE_SPELL",
        )
        + " "
        + event(
            "EVENT_CHAIN_END",
            "done=true if page:IsLocation(LOCATION_GRAVE) and page:IsAbleToHand() then Duel.SendtoHand(page,0,REASON_EFFECT) end",
            "page and not done",
        )
        + " end"
    )


def exchange() -> str:
    return ignition(
        "masters_exchange",
        "Duel.IsPlayerCanDraw(tp,1) and Duel.IsExistingMatchingCard(Card.IsAbleToDeck,tp,LOCATION_HAND,0,1,nil)",
        """Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TODECK) local g=Duel.SelectMatchingCard(tp,Card.IsAbleToDeck,tp,LOCATION_HAND,0,1,1,nil)
 if #g>0 and Duel.SendtoDeck(g,nil,SEQ_DECKSHUFFLE,REASON_EFFECT)>0 then Duel.ShuffleDeck(tp) Duel.BreakEffect() Duel.Draw(tp,1,REASON_EFFECT) end""",
    )


def hourglass() -> str:
    return ignition(
        "stopped_hourglass",
        "true",
        """local b=Effect.GlobalEffect() b:SetType(EFFECT_TYPE_FIELD) b:SetCode(EFFECT_CANNOT_BP) b:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
 b:SetTargetRange(0,1) b:SetReset(RESET_PHASE|PHASE_END|RESET_OPPO_TURN) Duel.RegisterEffect(b,tp)""",
        per_duel=True,
    )


def fallen_star() -> str:
    return ignition(
        "fallen_star",
        "Duel.GetFieldGroupCount(tp,0,LOCATION_MZONE)>0",
        """Duel.Destroy(Duel.GetFieldGroup(tp,0,LOCATION_MZONE),REASON_EFFECT)
 local b=Effect.GlobalEffect() b:SetType(EFFECT_TYPE_FIELD) b:SetCode(EFFECT_CANNOT_ATTACK) b:SetTargetRange(LOCATION_MZONE,0)
 b:SetReset(RESET_PHASE|PHASE_END) Duel.RegisterEffect(b,tp)""",
        per_duel=True,
    )


def devils_toss() -> str:
    return ignition(
        "devils_toss",
        "Duel.IsPlayerCanDraw(tp,1)",
        f"if Duel.TossCoin(tp,1)==COIN_HEADS then Duel.Draw(tp,1,REASON_EFFECT) else Duel.SetLP(tp,math.max(0,Duel.GetLP(tp)-{TOSS_LOSS})) end",
    )


def twin_dawn() -> str:
    return ignition(
        "twin_dawn",
        "Duel.IsAbleToEnterBP() and Duel.IsExistingMatchingCard(Card.IsFaceup,tp,LOCATION_MZONE,0,1,nil)",
        """Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_FACEUP) local c=Duel.SelectMatchingCard(tp,Card.IsFaceup,tp,LOCATION_MZONE,0,1,1,nil):GetFirst()
 if c then local b=Effect.CreateEffect(c) b:SetType(EFFECT_TYPE_SINGLE) b:SetCode(EFFECT_EXTRA_ATTACK) b:SetValue(1)
 b:SetReset(RESETS_STANDARD_PHASE_END) c:RegisterEffect(b) end""",
        per_duel=True,
    )


def equalizer() -> str:
    from approved_relic_effects import stat

    return stat(
        "EFFECT_UPDATE_ATTACK",
        -EQUALIZER_LOSS,
        "c:IsSummonLocation(LOCATION_EXTRA)",
        enemy=True,
    )


def third_bell() -> str:
    from approved_relic_effects import stat

    return stat("EFFECT_UPDATE_ATTACK", BELL_BOOST, "Duel.GetTurnCount()%3==0")


def fresh_hand() -> str:
    return ignition(
        "fresh_hand",
        "Duel.IsPlayerCanDraw(tp,1) and Duel.IsExistingMatchingCard(Card.IsAbleToDeck,tp,LOCATION_HAND,0,1,nil)",
        """local g=Duel.GetMatchingGroup(Card.IsAbleToDeck,tp,LOCATION_HAND,0,nil)
 local n=Duel.SendtoDeck(g,nil,SEQ_DECKSHUFFLE,REASON_EFFECT) if n>0 then Duel.ShuffleDeck(tp) Duel.BreakEffect() Duel.Draw(tp,n,REASON_EFFECT) end""",
        per_duel=True,
    )


def heart_of_the_cards() -> str:
    return ignition(
        "heart_of_the_cards",
        f"Duel.GetLP(tp)<={HEART_LP} and Duel.IsExistingMatchingCard(Card.IsAbleToHand,tp,LOCATION_DECK,0,1,nil)",
        """Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_ATOHAND) local g=Duel.SelectMatchingCard(tp,Card.IsAbleToHand,tp,LOCATION_DECK,0,1,1,nil)
 if #g>0 then Duel.SendtoHand(g,nil,REASON_EFFECT) Duel.ConfirmCards(1-tp,g) end""",
        per_duel=True,
    )


def stolen_soul() -> str:
    ready = "function(c,e,tp) return c:IsMonster() and c:IsCanBeSpecialSummoned(e,0,tp,false,false) end"
    return ignition(
        "stolen_soul",
        f"Duel.GetLocationCount(tp,LOCATION_MZONE)>0 and Duel.IsExistingMatchingCard({ready},tp,LOCATION_GRAVE,LOCATION_GRAVE,1,nil,e,tp)",
        f"""Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SPSUMMON) local g=Duel.SelectMatchingCard(tp,{ready},tp,LOCATION_GRAVE,LOCATION_GRAVE,1,1,nil,e,tp)
 if #g>0 then Duel.SpecialSummon(g,0,tp,tp,false,false,POS_FACEUP) end""",
        per_duel=True,
    )


def rod_of_command() -> str:
    subject = "function(c) return c:IsFaceup() and c:IsControlerCanBeChanged() end"
    return ignition(
        "rod_of_command",
        f"Duel.IsExistingMatchingCard({subject},tp,0,LOCATION_MZONE,1,nil)",
        f"""Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_CONTROL) local g=Duel.SelectMatchingCard(tp,{subject},tp,0,LOCATION_MZONE,1,1,nil)
 if #g>0 then Duel.GetControl(g:GetFirst(),tp,PHASE_END,1) end""",
        per_duel=True,
    )


def wheel_of_fate() -> str:
    return ignition(
        "wheel_of_fate",
        "Duel.GetFieldGroupCount(tp,0,LOCATION_MZONE)>0",
        """local side=Duel.TossCoin(tp,1)==COIN_HEADS and 1-tp or tp
 Duel.Destroy(Duel.GetFieldGroup(side,LOCATION_MZONE,0),REASON_EFFECT)""",
        per_duel=True,
    )


def blood_for_power() -> str:
    return ignition(
        "blood_for_power",
        f"Duel.CheckLPCost(tp,{BLOOD_PRICE}) and Duel.IsExistingMatchingCard(Card.IsFaceup,tp,LOCATION_MZONE,0,1,nil)",
        f"""Duel.PayLPCost(tp,{BLOOD_PRICE}) Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_FACEUP)
 local c=Duel.SelectMatchingCard(tp,Card.IsFaceup,tp,LOCATION_MZONE,0,1,1,nil):GetFirst()
 if c then local b=Effect.CreateEffect(c) b:SetType(EFFECT_TYPE_SINGLE) b:SetCode(EFFECT_UPDATE_ATTACK) b:SetValue({BLOOD_BOOST})
 b:SetReset(RESETS_STANDARD_PHASE_END) c:RegisterEffect(b) end""",
    )


def guardian_angel() -> str:
    from approved_relic_effects import event

    return (
        "do local used=false "
        + event(
            "EVENT_ADJUST",
            "used=true Duel.Draw(0,2,REASON_EFFECT)",
            f"not used and Duel.GetTurnCount()>0 and Duel.GetLP(0)>0 and Duel.GetLP(0)<={ANGEL_LP}",
        )
        + " end"
    )


def third_link() -> str:
    from approved_relic_effects import event

    return (
        "do local used=-1 local long=false "
        + event("EVENT_CHAINING", "long=true", f"ev>={LONG_CHAIN}")
        + " "
        + event(
            "EVENT_CHAIN_END",
            "long=false if used~=Duel.GetTurnCount() then used=Duel.GetTurnCount() Duel.Draw(0,1,REASON_EFFECT) end",
            "long",
        )
        + " end"
    )


def grand_entrance() -> str:
    from approved_relic_effects import event

    star = "function(c) return c:IsSummonPlayer(0) and c:IsSummonLocation(LOCATION_EXTRA) end"
    return (
        "do local used=-1 "
        + event(
            "EVENT_SPSUMMON_SUCCESS",
            "used=Duel.GetTurnCount() --[[relic-ask]] Duel.Hint(HINT_SELECTMSG,0,HINTMSG_DESTROY) local g=Duel.SelectMatchingCard(0,Card.IsSpellTrap,0,0,LOCATION_ONFIELD,1,1,nil) --[[relic-hint]] Duel.Destroy(g,REASON_EFFECT)",
            f"used~=Duel.GetTurnCount() and eg:IsExists({star},1,nil) and Duel.IsExistingMatchingCard(Card.IsSpellTrap,0,0,LOCATION_ONFIELD,1,nil)",
        )
        + " end"
    )


def crowd_pleaser() -> str:
    from approved_relic_effects import event

    count = f"""if turn~=Duel.GetTurnCount() then turn=Duel.GetTurnCount() n=0 end
 local before=n n=n+eg:FilterCount(function(c) return c:IsSummonPlayer(0) end,nil) if before<{CROWD} and n>={CROWD} then Duel.Draw(0,1,REASON_EFFECT) end"""
    summons = ("SUMMON_SUCCESS", "SPSUMMON_SUCCESS", "FLIP_SUMMON_SUCCESS")
    return (
        "do local turn,n=-1,0 "
        + " ".join(event("EVENT_" + summon, count) for summon in summons)
        + " end"
    )


def dogmatika_creed() -> str:
    from approved_relic_effects import stat

    member = f"c:IsSetCard({DOGMATIKA})"
    found = f"function(c) return {member} and c:IsAbleToHand() end"
    return "\n".join(
        (
            stat("EFFECT_UPDATE_ATTACK", CREED_BOOST, member),
            stat("EFFECT_UPDATE_DEFENSE", CREED_BOOST, member),
            ignition(
                "dogmatika_creed",
                f"Duel.IsExistingMatchingCard({found},tp,LOCATION_DECK,0,1,nil) and Duel.IsExistingMatchingCard(Card.IsAbleToGrave,tp,LOCATION_HAND|LOCATION_EXTRA,0,1,nil)",
                f"""Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TOGRAVE) local s=Duel.SelectMatchingCard(tp,Card.IsAbleToGrave,tp,LOCATION_HAND|LOCATION_EXTRA,0,1,1,nil)
 if #s==0 or Duel.SendtoGrave(s,REASON_EFFECT)==0 then return end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_ATOHAND) local g=Duel.SelectMatchingCard(tp,{found},tp,LOCATION_DECK,0,1,1,nil)
 if #g>0 then Duel.SendtoHand(g,nil,REASON_EFFECT) Duel.ConfirmCards(1-tp,g) end""",
            ),
        )
    )


def quick_fuse() -> str:
    return """do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_TRAP_ACT_IN_SET_TURN) e:SetProperty(EFFECT_FLAG_SET_AVAILABLE)
e:SetTargetRange(LOCATION_SZONE,0) Duel.RegisterEffect(e,0) end"""


def boost(value: str) -> str:
    from approved_relic_effects import stat

    return stat("EFFECT_UPDATE_ATTACK", value)


EFFECTS = {
    "crown_of_the_old_king": crown,
    "heirs_of_the_throne": heirs,
    "courtly_welcome": lambda: on_tribute_summon("Duel.Draw(0,1,REASON_EFFECT)"),
    "plain_truth": plain_truth,
    "border_toll": border_toll,
    "great_equalizer": equalizer,
    "third_bell": third_bell,
    "returning_page": returning_page,
    "masters_exchange": exchange,
    "stopped_hourglass": hourglass,
    "fallen_star": fallen_star,
    "devils_toss": devils_toss,
    "twin_dawn": twin_dawn,
    "fresh_hand": fresh_hand,
    "heart_of_the_cards": heart_of_the_cards,
    "stolen_soul": stolen_soul,
    "rod_of_command": rod_of_command,
    "wheel_of_fate": wheel_of_fate,
    "blood_for_power": blood_for_power,
    # passives.script writes the run's own numbers over the words in capitals.
    "collectors_pride": lambda: boost(f"{RELIC_BOOST}*RELICS_OWNED"),
    "dragons_hoard": lambda: boost(
        f"math.min({HOARD_CAP},COINS_HELD//{HOARD_COINS}*{HOARD_BOOST})"
    ),
    "guardian_angel": guardian_angel,
    "third_link": third_link,
    "grand_entrance": grand_entrance,
    "crowd_pleaser": crowd_pleaser,
    "quick_fuse": quick_fuse,
    "dogmatika_creed": dogmatika_creed,
}


def effect(kind: str):
    """Lua for one of this file's relics ('dec25_<key>'), None when the kind is not one of this file's."""
    make = EFFECTS.get(kind.removeprefix("dec25_"))
    return make() if make and kind.startswith("dec25_") else None
