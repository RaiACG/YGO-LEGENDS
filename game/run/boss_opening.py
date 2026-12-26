"""Challenge Level 7: every boss opens with the best monster of their Deck in hand, on top of their usual cards, and may
Normal Summon it without Tributes; a Field Spell of theirs is already in play (user, 2026-12-26: "Kaiba with a Blue-Eyes in
hand").

prepare_duel keeps the two cards as run["boss_opening"] {"ace", "field"}; passives.script adds script().
"""

import challenge_levels
import run_timeline
from game_types import Run

TYPE_MONSTER, TYPE_SPELL = 0x1, 0x2
TYPE_RITUAL, TYPE_FIELD = 0x80, 0x80000
# Monsters that never leave the hand by a Normal Summon.
NOT_SUMMONED = (
    "cannot be normal summoned",
    "must be special summoned",
    "must first be",
)


def _summonable(card) -> bool:
    text = card["desc"].lower()
    return (
        bool(card["data"]["type"] & TYPE_MONSTER)
        and not card["data"]["type"] & TYPE_RITUAL
        and not any(words in text for words in NOT_SUMMONED)
    )


def _is_field(card) -> bool:
    kind = card["data"]["type"]
    return bool(kind & TYPE_SPELL and kind & TYPE_FIELD)


def prepare(run: Run, deck) -> None:
    """Picks the cards from the boss's Main Deck, or none when this duel has no such opening."""
    import campaign as g

    run.pop("boss_opening", None)
    if run.get(
        "challenge_level", 0
    ) < challenge_levels.BOSS_OPENING_LEVEL or not run_timeline.is_boss(run):
        return
    cards = [g.BY_ID[cid] for cid in deck if cid in g.BY_ID]
    ace = max(
        filter(_summonable, cards), key=lambda card: card["atk"] or 0, default=None
    )
    field = next(filter(_is_field, cards), None)
    run["boss_opening"] = dict(
        ace=ace["id"] if ace else 0, field=field["id"] if field else 0
    )


def script(run: Run) -> str:
    """Lua: the opponent gets the two cards, from their Deck or a hand that already has them, before the first turn."""
    opening = run.get("boss_opening")
    if not opening:
        return ""
    return f"""do local s=Effect.GlobalEffect() s:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) s:SetCode(EVENT_PHASE_START|PHASE_DRAW)
s:SetOperation(function(s) s:Reset() local D=Duel
local function take(code) local function named(c) return c:GetOriginalCode()==code end
return D.GetFirstMatchingCard(named,1,LOCATION_DECK,0,nil) or D.GetFirstMatchingCard(named,1,LOCATION_HAND,0,nil) end
local field=take({opening["field"]}) if field then D.MoveToField(field,1,1,LOCATION_FZONE,POS_FACEUP,true) end
local ace=take({opening["ace"]}) if not ace then return end if ace:IsLocation(LOCATION_DECK) then D.SendtoHand(ace,1,REASON_RULE) end
local p=Effect.CreateEffect(ace) p:SetDescription(90) p:SetType(EFFECT_TYPE_SINGLE) p:SetCode(EFFECT_SUMMON_PROC) p:SetProperty(EFFECT_FLAG_UNCOPYABLE|EFFECT_FLAG_CANNOT_DISABLE)
p:SetCondition(function(e,c,minc) if c==nil then return true end return minc==0 and c:IsLevelAbove(5) and D.GetLocationCount(c:GetControler(),LOCATION_MZONE)>0 end)
ace:RegisterEffect(p) end) Duel.RegisterEffect(s,0) end"""
