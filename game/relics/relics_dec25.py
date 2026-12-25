"""Original relics of 2026-12-25: they let Decks of the first years keep up with later eras, and five of them are used by hand.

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
]
CROWN_BOOST = 700
EQUALIZER_LOSS = 500
BELL_BOOST = 1000
TOSS_LOSS = 700  # LP
# The relics used by hand, each with the card that holds its effect: the one whose artwork the relic shows
# (relic-cards.js), so that a Chain shows the relic. Only a screen that offers these effects may sell them
# (campaign-host.js turns `offers_by_hand` on).
BY_HAND = {
    "masters_exchange": 5556668,  # Exchange
    "stopped_hourglass": 43530283,  # Hourglass of Courage
    "fallen_star": 64274292,  # Meteorain
    "devils_toss": 96012004,  # Lucky Chance
    "twin_dawn": 40225398,  # Twin-Sword Marauder
}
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
    return None


# ---- duel scripts ------------------------------------------------------------------------------------------------------
def ignition(key: str, condition: str, operation: str, per_duel=False) -> str:
    """An effect of the relic `key` that you activate in your Main Phase while the Lua `condition` holds.
    The core makes no cards before a Duel begins, so it is registered at the first Draw Phase.
    """
    count = (
        f"1,{DUEL_COUNT + list(BY_HAND).index(key)},EFFECT_COUNT_CODE_DUEL"
        if per_duel
        else "1"
    )
    return f"""do local s=Effect.GlobalEffect() s:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) s:SetCode(EVENT_PHASE_START|PHASE_DRAW)
s:SetOperation(function(s) s:Reset() local holder=Duel.CreateToken(0,{BY_HAND[key]})
local x=Effect.CreateEffect(holder) x:SetType(EFFECT_TYPE_IGNITION) --[[relic-use]] x:SetProperty(EFFECT_FLAG_UNCOPYABLE|EFFECT_FLAG_CANNOT_DISABLE|EFFECT_FLAG_CANNOT_INACTIVATE)
x:SetCountLimit({count}) x:SetCondition(function(e,tp) return {condition} end)
x:SetOperation(function(e,tp) --[[relic-hint]] {operation} end) Duel.RegisterEffect(x,0) end) Duel.RegisterEffect(s,0) end"""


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
}


def effect(kind: str):
    """Lua for one of this file's relics ('dec25_<key>'), None when the kind is not one of this file's."""
    make = EFFECTS.get(kind.removeprefix("dec25_"))
    return make() if make and kind.startswith("dec25_") else None
