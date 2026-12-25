"""The signature ability of each Type and Attribute relic: what it does besides raising ATK (user, 2026-12-25: relics must
be fun and usable).

artifact_text.py adds the sentence to the relic's text and passives.py the Lua to its script. A fused relic with a
short rule of its own keeps the abilities of its pieces (plain, fused_text, fused_script); one that already does several
things only has bigger numbers than they do, because its text would confuse (user, 2026-12-25).
"""

from approved_relic_effects import event, stat
from variant_relics import SMALL_MOTH, moth_token

SPELL_SURGE = 300
VETERAN_GROWTH = 300
SEA_PRESSURE = 300
FAIRY_GRACE = 1000  # LP
LIGHT_GRACE = 400  # LP
BEAST_BITE = 500
STORM_BURST = 500
FIRE_BURST = 500
# A fused relic spells out this many abilities; it names its pieces when it keeps more.
SPELLED_OUT = 2


# ---- when something happens --------------------------------------------------------------------------------------------
def once_a_turn(codes, operation: str, condition: str) -> str:
    """`operation` the first time each turn that one of the events `codes` happens while `condition` holds."""
    return (
        "do local used=-1 "
        + " ".join(
            event(
                code,
                f"used=Duel.GetTurnCount() {operation}",
                f"used~=Duel.GetTurnCount() and {condition}",
            )
            for code in codes
        )
        + " end"
    )


def yours(test: str) -> str:
    """Whether one of the event's monsters is yours and passes `test`."""
    return f"eg:IsExists(function(c) return c:IsControler(0) and {test} end,1,nil)"


def lost(test: str) -> str:
    """Whether one of the event's cards was a monster you controlled that passed `test`."""
    return f"eg:IsExists(function(c) return c:IsPreviousControler(0) and c:IsPreviousLocation(LOCATION_MZONE) and {test} end,1,nil)"


VICTORY = "EVENT_BATTLE_DESTROYING"
SUMMONS = (
    "EVENT_SUMMON_SUCCESS",
    "EVENT_SPSUMMON_SUCCESS",
    "EVENT_FLIP_SUMMON_SUCCESS",
)
DRAW = "Duel.Draw(0,1,REASON_EFFECT)"


# ---- abilities ---------------------------------------------------------------------------------------------------------
def spell_surge() -> str:
    return event(
        "EVENT_CHAINING",
        f"""--[[relic-hint]] for c in Duel.GetMatchingGroup(function(m) return m:IsFaceup() and m:IsRace(RACE_SPELLCASTER) end,0,LOCATION_MZONE,0,nil):Iter() do
 local s=Effect.CreateEffect(c) s:SetType(EFFECT_TYPE_SINGLE) s:SetCode(EFFECT_UPDATE_ATTACK) s:SetValue({SPELL_SURGE}) s:SetReset(RESETS_STANDARD_PHASE_END) c:RegisterEffect(s) end""",
        "rp==0 and re:IsHasType(EFFECT_TYPE_ACTIVATE) and re:IsActiveType(TYPE_SPELL)",
    )


def veterans() -> str:
    fighter = "c:IsRace(RACE_WARRIOR|RACE_BEASTWARRIOR)"
    return event(
        VICTORY,
        f"""--[[relic-hint]] for c in eg:Filter(function(c) return c:IsControler(0) and c:IsFaceup() and {fighter} end,nil):Iter() do
 local s=Effect.CreateEffect(c) s:SetType(EFFECT_TYPE_SINGLE) s:SetCode(EFFECT_UPDATE_ATTACK) s:SetValue({VETERAN_GROWTH}) s:SetReset(RESET_EVENT|RESETS_STANDARD) c:RegisterEffect(s) end""",
        yours(fighter),
    )


def snatching_talons() -> str:
    loot = "function(c) return c:IsSpellTrap() and c:IsAbleToHand() end"
    return once_a_turn(
        ["EVENT_BATTLE_DAMAGE"],
        f"--[[relic-ask]] Duel.Hint(HINT_SELECTMSG,0,HINTMSG_RTOHAND) local g=Duel.SelectMatchingCard(0,{loot},0,0,LOCATION_ONFIELD,1,1,nil) Duel.SendtoHand(g,nil,REASON_EFFECT)",
        f"ep==1 and {yours('c:IsRace(RACE_WINGEDBEAST)')} and Duel.IsExistingMatchingCard({loot},0,0,LOCATION_ONFIELD,1,nil)",
    )


def sturdy(monsters: str, reason: str) -> str:
    """Once per turn each of the monsters is not destroyed for `reason`."""
    return stat(
        "EFFECT_INDESTRUCTABLE_COUNT",
        f"function(e,re,r) return (r&{reason})~=0 and 1 or 0 end",
        monsters,
    )


def deep_pressure() -> str:
    sea = "function(m) return m:IsFaceup() and m:IsRace(RACE_AQUA|RACE_FISH|RACE_SEASERPENT) end"
    return stat(
        "EFFECT_UPDATE_ATTACK",
        -SEA_PRESSURE,
        f"Duel.IsExistingMatchingCard({sea},0,LOCATION_MZONE,0,1,nil)",
        enemy=True,
    )


def hatch() -> str:
    return once_a_turn(
        ["EVENT_DESTROYED"],
        moth_token(),
        f"Duel.GetLocationCount(0,LOCATION_MZONE)>0 and {lost('(c:GetPreviousRaceOnField()&(RACE_INSECT|RACE_PLANT))~=0')}",
    )


def rise_again() -> str:
    small = "function(c,e) return c:IsRace(RACE_ZOMBIE) and c:IsLevelBelow(4) and c:IsCanBeSpecialSummoned(e,0,0,false,false,POS_FACEUP_DEFENSE) end"
    return once_a_turn(
        ["EVENT_DESTROYED"],
        f"local g=Duel.GetMatchingGroup({small},0,LOCATION_GRAVE,0,nil,e) --[[relic-hint]] Duel.SpecialSummon(g:RandomSelect(0,1),0,0,0,false,false,POS_FACEUP_DEFENSE)",
        f"Duel.GetLocationCount(0,LOCATION_MZONE)>0 and {lost('(c:GetPreviousRaceOnField()&RACE_ZOMBIE)~=0')} and Duel.IsExistingMatchingCard({small},0,LOCATION_GRAVE,0,1,nil,e)",
    )


def extortion() -> str:
    return once_a_turn(
        [VICTORY],
        "--[[relic-hint]] Duel.SendtoGrave(Duel.GetFieldGroup(1,LOCATION_HAND,0):RandomSelect(0,1),REASON_EFFECT|REASON_DISCARD)",
        f"{yours('c:IsRace(RACE_FIEND)')} and Duel.GetFieldGroupCount(1,LOCATION_HAND,0)>0",
    )


def undertow() -> str:
    standing = "function(c) return c:IsFaceup() and c:IsAttackPos() and c:IsCanChangePosition() end"
    return once_a_turn(
        SUMMONS,
        f"--[[relic-ask]] Duel.Hint(HINT_SELECTMSG,0,HINTMSG_POSCHANGE) local g=Duel.SelectMatchingCard(0,{standing},0,0,LOCATION_MZONE,1,1,nil) Duel.ChangePosition(g,POS_FACEUP_DEFENSE)",
        f"{yours('c:IsFaceup() and c:IsAttribute(ATTRIBUTE_WATER)')} and Duel.IsExistingMatchingCard({standing},0,0,LOCATION_MZONE,1,nil)",
    )


def trap_proof() -> str:
    return stat(
        "EFFECT_IMMUNE_EFFECT",
        "function(e,te) return te:GetOwnerPlayer()==1 and te:IsActiveType(TYPE_TRAP) end",
        "c:IsAttribute(ATTRIBUTE_WIND)",
    )


# Relic: (the sentence its text ends with, its Lua).
SIGNATURES = {
    "dragon": (
        "Once per turn, when a Dragon monster you control destroys a monster by battle: Draw 1 card.",
        lambda: once_a_turn([VICTORY], DRAW, yours("c:IsRace(RACE_DRAGON)")),
    ),
    "mage": (
        f"Each time you activate a Spell Card, Spellcaster monsters you control gain {SPELL_SURGE} ATK until the end of this turn.",
        spell_surge,
    ),
    "blade": (
        f"Each time a Warrior or Beast-Warrior monster you control destroys a monster by battle, it gains {VETERAN_GROWTH} ATK.",
        veterans,
    ),
    "wing": (
        "Once per turn, when a Winged Beast monster you control inflicts battle damage to your opponent: Return 1 Spell/Trap they control to the hand.",
        snatching_talons,
    ),
    "gear": (
        "Once per turn, each Machine monster you control is not destroyed by a card effect.",
        lambda: sturdy("c:IsRace(RACE_MACHINE)", "REASON_EFFECT"),
    ),
    "shell": (
        f"While you control one of them, monsters your opponent controls lose {SEA_PRESSURE} ATK.",
        deep_pressure,
    ),
    "fossil": (
        "If they attack a Defense Position monster, inflict piercing battle damage.",
        lambda: stat("EFFECT_PIERCE", 1, "c:IsRace(RACE_DINOSAUR|RACE_REPTILE)"),
    ),
    "hive": (
        f'Once per turn, when an Insect or Plant monster you control is destroyed: Special Summon 1 "Moth Token" (Insect/EARTH/Level 1/ATK {SMALL_MOTH}/DEF {SMALL_MOTH}) in Defense Position.',
        hatch,
    ),
    "bone": (
        "Once per turn, when a Zombie monster you control is destroyed: Special Summon 1 random Level 4 or lower Zombie monster from your GY in Defense Position.",
        rise_again,
    ),
    "halo": (
        f"Each time a Fairy monster you control destroys a monster by battle, gain {FAIRY_GRACE} LP.",
        lambda: event(
            VICTORY,
            f"Duel.Recover(0,{FAIRY_GRACE},REASON_EFFECT)",
            yours("c:IsRace(RACE_FAIRY)"),
        ),
    ),
    "fang": (
        f"Each time a Beast or Beast-Warrior monster you control destroys a monster by battle, inflict {BEAST_BITE} damage to your opponent.",
        lambda: event(
            VICTORY,
            f"Duel.Damage(1,{BEAST_BITE},REASON_EFFECT)",
            yours("c:IsRace(RACE_BEAST|RACE_BEASTWARRIOR)"),
        ),
    ),
    "horn": (
        "Once per turn, when a Fiend monster you control destroys a monster by battle: Your opponent discards 1 random card.",
        extortion,
    ),
    "storm_core": (
        f"Once per turn, when you Summon a Pyro or Thunder monster: Inflict {STORM_BURST} damage to your opponent.",
        lambda: once_a_turn(
            SUMMONS,
            f"Duel.Damage(1,{STORM_BURST},REASON_EFFECT)",
            yours("c:IsFaceup() and c:IsRace(RACE_PYRO|RACE_THUNDER)"),
        ),
    ),
    "stone": (
        "Defense Position Rock monsters you control cannot be destroyed by battle.",
        lambda: stat(
            "EFFECT_INDESTRUCTABLE_BATTLE",
            1,
            "c:IsRace(RACE_ROCK) and c:IsDefensePos()",
        ),
    ),
    "ember": (
        f"Each time a FIRE monster you control destroys a monster by battle, inflict {FIRE_BURST} damage to your opponent.",
        lambda: event(
            VICTORY,
            f"Duel.Damage(1,{FIRE_BURST},REASON_EFFECT)",
            yours("c:IsAttribute(ATTRIBUTE_FIRE)"),
        ),
    ),
    "tide": (
        "Once per turn, when you Summon a WATER monster: Change 1 Attack Position monster your opponent controls to Defense Position.",
        undertow,
    ),
    "gale": (
        "They are unaffected by your opponent's Trap effects.",
        trap_proof,
    ),
    "earth": (
        "Once per turn, each EARTH monster you control is not destroyed by battle.",
        lambda: sturdy("c:IsAttribute(ATTRIBUTE_EARTH)", "REASON_BATTLE"),
    ),
    "light": (
        f"Each time a LIGHT monster you control attacks, gain {LIGHT_GRACE} LP.",
        lambda: event(
            "EVENT_ATTACK_ANNOUNCE",
            f"Duel.Recover(0,{LIGHT_GRACE},REASON_EFFECT)",
            "Duel.GetAttacker():IsControler(0) and Duel.GetAttacker():IsAttribute(ATTRIBUTE_LIGHT)",
        ),
    ),
    "dark": (
        "Once per turn, when a DARK monster you control is destroyed: Draw 1 card.",
        lambda: once_a_turn(
            ["EVENT_DESTROYED"],
            DRAW,
            lost("(c:GetPreviousAttributeOnField()&ATTRIBUTE_DARK)~=0"),
        ),
    ),
}


def text(key: str) -> str:
    """The sentence a relic's text ends with, with the space before it; "" for a relic without a signature ability."""
    return " " + SIGNATURES[key][0] if key in SIGNATURES else ""


def script(key: str) -> str:
    """The Lua of a relic's signature ability, "" when it has none."""
    return SIGNATURES[key][1]() if key in SIGNATURES else ""


# ---- fused relics ------------------------------------------------------------------------------------------------------
def plain(text: str) -> bool:
    """Whether a fused relic's own text is a single sentence, which leaves room for the abilities of its pieces."""
    return ". " not in text


def fused_text(pieces, names) -> str:
    """What a fused relic's text says of the abilities it keeps. `names`: each piece's name."""
    kept = [piece for piece in pieces if piece in SIGNATURES]
    if len(kept) <= SPELLED_OUT:
        return "".join(text(piece) for piece in kept)
    listed = ", ".join(names[piece] for piece in kept[:-1])
    return f" It keeps the abilities of {listed} and {names[kept[-1]]}."


def fused_script(pieces) -> str:
    return "\n".join(script(piece) for piece in pieces if piece in SIGNATURES)
