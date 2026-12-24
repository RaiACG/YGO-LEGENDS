"""The user's picks of 2026-12-24 from the Dec 23 Discord relic suggestion sheets (#1-#56, D:/Codex Exports/Relic
suggestions/2026-12-23): 3 relics, 3 shadow relics and 1 fused relic, with the user's changes. Recipes are secret: never
in patch notes or in-game.

- #10 X-Ray Glasses (UberTrainer3000): "You can see the exact cards inside the booster packs on sale before you purchase
  them." Shop only: each pack in the shop gets an X-Ray button (mobile.js), which asks for its cards (xray_pack below); the
  pack then opens to exactly those cards (campaign_expansion.buy).
- #25 Send in the Clowns (Longshot) as the user changed it, its partner Safety Net (user's effect, my name) and their fused
  relic Clown Party (user's name and effect). "Clown" monsters are the monsters with "Clown" in their names (CLOWNS).
- #5 Bloodletting (Heartless's mod idea, user's effect): unlimited Normal Summons, 600 LP each.
- #14 Mystery Party (UberTrainer3000): every booster slot of the shop stocks a Random Pack (campaign_expansion).
- #26 Pot of Biblical Greed (Nagek) as the user changed it: one more card each time you draw, 200 LP per card drawn.
"""

from game_types import Rng, Run

# key, name, price, rules text, illustration (card name or relic-custom-art.json image), tag
ROWS = [
    (
        "x_ray_glasses",
        "X-Ray Glasses",
        300,
        "You can see the exact cards inside the booster packs on sale before you purchase them.",
        "Omega Goggles",
        "economy",
    ),
    (
        "send_in_the_clowns",
        "Send in the Clowns",
        80,
        'Monsters you control with "Clown" in their original names gain 500 ATK/DEF.',
        "Saggi the Dark Clown",
        "offense",
    ),
    (
        "safety_net",
        "Safety Net",
        80,
        'Once per turn, if a monster you control with "Clown" in its original name would be destroyed by battle, it is not destroyed.',
        "Peten the Dark Clown",
        "defense",
    ),
]
# Shadow relics (approved_relics.CURSED rows: number, key, name, text, illustration).
CURSED = [
    (
        77,
        "bloodletting",
        "Bloodletting",
        "You can Normal Summon/Set any number of times per turn. You must pay 600 LP to Normal Summon or Set a monster.",
        "Offerings to the Doomed",
    ),
    (
        78,
        "mystery_party",
        "Mystery Party",
        "Every booster pack your shop stocks is a Random Pack.",
        "Dicenied",
    ),
    (
        79,
        "pot_of_biblical_greed",
        "Pot of Biblical Greed",
        "Each time you draw a card(s): Draw 1 additional card, then lose LP equal to the total number of cards you drew x 200.",
        "Pot of Greed",
    ),
]
# How the shadow relic screen splits these into their upside and drawback (approved_relics.CURSED_PARTS).
CURSED_PARTS = {
    "cursed_mystery_party": (
        "Every booster pack your shop stocks is a Random Pack.",
        "Your shop stocks no other booster packs.",
    ),
    "cursed_pot_of_biblical_greed": (
        "Each time you draw a card(s): Draw 1 additional card.",
        "Then lose LP equal to the total number of cards you drew x 200.",
    ),
}
# key, name, rules text, illustration, pieces (relic_fusions.FUSED rows; the price is the sum of the pieces)
FUSED = [
    (
        "clown_party",
        "Clown Party",
        'Monsters you control with "Clown" in their original names gain 600 ATK/DEF. Once per turn, if one of those monsters would be destroyed by battle or card effect, it is not destroyed. Once per Duel, during your Standby Phase, if you have a monster with "Clown" in its original name in your Deck: Add up to 3 of them to your hand at random.',
        "Crass Clown",
        ("send_in_the_clowns", "safety_net"),
    ),
]
KEYS = frozenset(k for k, *_ in ROWS)
CURSED_KEYS = frozenset("cursed_" + r[1] for r in CURSED)
FUSED_KEYS = frozenset(k for k, *_ in FUSED)
CLOWN_KEYS = ("send_in_the_clowns", "safety_net")
# Relics whose effect lives outside the duel: never in Draft (draft_relics.NOT_IN_DUEL); X-Ray Glasses not in Tag either.
NOT_IN_DUEL = ("x_ray_glasses", "cursed_mystery_party")
# #28 (Bytezor, user 2026-12-24: "any relic that needs a specific card and only works with said card automatically also gives
# you that card into your collection when you buy it"): (relics, card) for campaign_expansion.relic_pool_cards, which adds
# 1 copy once per run, whichever of the relics comes first (a fused relic made of one of them adds none). Relics that need
# two or more different cards (the Gate Guardian pieces, Black Chaos Rite, Blue-Eyes Radiance) are not listed.
CARD_GIFTS = (
    (("all_for_one_terrorking",), "Terrorking Archfiend"),
    (("toon_premiere", "toon_kingdom"), "Toon World"),
    (("pyramid_of_lightning", "chimera_sphinx"), "Pyramid of Light"),
    (("harpies_call", "harpie_nest"), "Harpie Lady"),
    (
        (
            "herald_of_heaven",
            "sanctuary_hymn",
            "blessing_of_mars",
            "heavenly_court",
            "agents_of_heaven",
        ),
        "The Sanctuary in the Sky",
    ),
    (("sealed_fate",), "Destiny Board"),
)
BLOODLETTING_COST = 600  # LP paid for each Normal Summon or Set
GREED_LP_PER_CARD = 200  # LP lost for each card drawn with Pot of Biblical Greed
CLOWN_PARTY_CARDS = 3  # Clown monsters Clown Party adds from the Deck
UNLIMITED_SUMMONS = 99  # Normal Summons per turn under Bloodletting


def is_clown(card) -> bool:
    """A monster with "Clown" in its name (the game's card dicts)."""
    return bool(card["data"]["type"] & 0x1) and "clown" in card["name"].lower()


def clown_ids():
    """The ids of every Clown monster in the game, for the duel scripts."""
    import campaign as g

    return sorted(c["id"] for c in g.CARDS if is_clown(c))


# Shop offers: a Clown relic only once the card pool can hold a Clown monster (archetype_relics.CARD_THEMES).
THEMES = {key: is_clown for key in CLOWN_KEYS}


def install(artifact) -> None:
    """Register the relics of ROWS with the relic table (artifact is the relic builder it is given)."""
    for key, name, price, text, art, tag in ROWS:
        artifact(key, name, price, text, art, "dec24_" + key, 0, tag)


# ---- duel scripts ------------------------------------------------------------------------------------------------------
def _clown() -> str:
    """Lua test of c: a Clown monster."""
    return "c:IsOriginalCode(" + ",".join(map(str, clown_ids())) + ")"


def clown_boost(value) -> str:
    from approved_relic_effects import stat

    return "\n".join(
        (
            stat("EFFECT_UPDATE_ATTACK", value, _clown()),
            stat("EFFECT_UPDATE_DEFENSE", value, _clown()),
        )
    )


def clown_shield(reasons) -> str:
    """Once per turn, one Clown monster you control is not destroyed (by `reasons`, a Lua REASON_ mask): a destroy
    replacement that does nothing, for the first Clown only (user, 2026-12-24: a second Clown attacked that turn is still
    destroyed). EFFECT_INDESTRUCTABLE_COUNT cannot do it: the core counts it for each card it covers.
    """
    return f"""do local used=-1
local function saved(c,r) return c:IsControler(0) and c:IsLocation(LOCATION_MZONE) and c:IsFaceup() and {_clown()} and r&({reasons})~=0 and not c:IsReason(REASON_REPLACE) end
local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EFFECT_DESTROY_REPLACE)
e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk) local g=eg:Filter(saved,nil,r) if chk==0 then return used~=Duel.GetTurnCount() and #g>0 end
 used=Duel.GetTurnCount() e:SetLabelObject(g:GetFirst()) --[[relic-hint]] return true end)
e:SetValue(function(e,c) return c==e:GetLabelObject() end) Duel.RegisterEffect(e,0) end"""


def clown_party_hand() -> str:
    """Once per Duel, during your own Standby Phase, up to 3 random Clown monsters from the Deck to the hand."""
    from approved_relic_effects import standby_once

    return (
        f"do local function want(c) return {_clown()} and c:IsAbleToHand() end\n"
        + standby_once(
            "Duel.GetTurnPlayer()==0 and Duel.IsExistingMatchingCard(want,0,LOCATION_DECK,0,1,nil)",
            f"local g=Duel.GetMatchingGroup(want,0,LOCATION_DECK,0,nil) --[[relic-hint]] Duel.SendtoHand(g:RandomSelect(0,math.min({CLOWN_PARTY_CARDS},#g)),0,REASON_RULE) Duel.ConfirmCards(1,Duel.GetOperatedGroup()) Duel.ShuffleDeck(0)",
        )
        + " end"
    )


def bloodletting() -> str:
    """Any number of Normal Summons and Sets per turn (EFFECT_SET_SUMMON_COUNT_LIMIT), each one paying 600 LP as its cost
    (EFFECT_SUMMON_COST / EFFECT_MSET_COST: the core asks the cost before offering the Summon, then pays it).
    """
    cost = BLOODLETTING_COST
    out = f"""do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_SET_SUMMON_COUNT_LIMIT) e:SetProperty(EFFECT_FLAG_PLAYER_TARGET) e:SetTargetRange(1,0) e:SetValue({UNLIMITED_SUMMONS}) Duel.RegisterEffect(e,0) end"""
    for code in ("EFFECT_SUMMON_COST", "EFFECT_MSET_COST"):
        out += f"""
do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode({code}) e:SetTargetRange(LOCATION_HAND|LOCATION_MZONE,0)
e:SetCost(function(e,c,tp) return Duel.CheckLPCost(tp,{cost}) end)
e:SetOperation(function(e,tp) --[[relic-hint]] Duel.PayLPCost(tp,{cost}) end) Duel.RegisterEffect(e,0) end"""
    return out


def biblical_greed() -> str:
    """Each time you draw: draw 1 more, then lose 200 LP per card drawn (both draws). The relic's own draw (re==e) does not
    draw again, and the opening hand is not drawn "each time you draw" (turn 0). passives.py puts a relic hint before Duel.Draw and Duel.SetLP, so neither may sit inside an expression.
    """
    return f"""do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_DRAW)
e:SetCondition(function(e,tp,eg,ep,ev,re) return ep==0 and ev>0 and re~=e and Duel.GetTurnCount()>0 end)
e:SetOperation(function(e,tp,eg,ep,ev) local before=Duel.GetFieldGroupCount(0,LOCATION_HAND,0)
 Duel.Draw(0,1,REASON_EFFECT)
 local n=ev+math.max(0,Duel.GetFieldGroupCount(0,LOCATION_HAND,0)-before) Duel.SetLP(0,math.max(0,Duel.GetLP(0)-{GREED_LP_PER_CARD}*n)) end)
Duel.RegisterEffect(e,0) end"""


def effect(kind: str):
    """Lua for one of this file's relics ('approved_<key>' for shadow relics, 'dec24_<key>' for the others), '' when it has
    no duel script, None when the kind is not one of this file's."""
    if kind.startswith("approved_") and "cursed_" + kind[9:] in CURSED_KEYS:
        key = kind[9:]
        if key == "bloodletting":
            return bloodletting()
        if key == "pot_of_biblical_greed":
            return biblical_greed()
        return ""  # Mystery Party: shop only (campaign_expansion).
    if not kind.startswith("dec24_"):
        return None
    key = kind[6:]
    if key == "send_in_the_clowns":
        return clown_boost(500)
    if key == "safety_net":
        return clown_shield("REASON_BATTLE")
    return ""  # X-Ray Glasses: shop only.


def fused(key: str):
    """The fused relics' rules (relic_fusions.effect hands their keys here)."""
    if key == "clown_party":
        return "\n".join(
            (
                clown_boost(600),
                clown_shield("REASON_BATTLE|REASON_EFFECT"),
                clown_party_hand(),
            )
        )
    return None


# ---- the shop ----------------------------------------------------------------------------------------------------------
def random_packs_only(run: Run) -> bool:
    """Mystery Party: every booster slot of the shop holds a Random Pack."""
    import approved_relics as ar

    return ar.has(run, "cursed_mystery_party")


def xray_pack(run: Run, index: int, opener, rng: Rng):
    """X-Ray Glasses: the cards shop pack `index` holds, rolled once and kept on the pack (item['xray']) so buying it gives
    exactly these. `opener(item, rng)` opens a pack the way buying it would."""
    import approved_relics as ar

    if not ar.has(run, "x_ray_glasses"):
        raise ValueError("You need X-Ray Glasses to see inside a pack.")
    item = (run.get("shop") or [])[index]
    if item.get("kind") != "pack" or item.get("sold"):
        raise ValueError("That is not a pack on sale.")
    if not item.get("xray"):
        item["xray"] = list(opener(item, rng))
    return item["xray"]
