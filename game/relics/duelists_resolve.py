"""Duelist's Resolve, the relic of the player's own duelist (game/run/own_duelist.py), which grows with the runs they win
(user, 2026-12-26: "it has to be useful for all type of decks"). Never sold, offered or drawn.

run["resolve"] is how far it has grown (step below)."""

from game_types import Run

KEY = "duelists_resolve"
NAME = "Duelist's Resolve"
# Runs won with the duelist that each further step takes.
WINS = (1, 3, 6)
SWAPPED = 2  # cards, before the first step
LOOKED_AT = 3
STEPS = (
    f"At the start of each Duel: You can shuffle up to {SWAPPED} cards from your hand into the Deck, then draw the same number.",
    "You can swap any number of cards instead.",
    "Your opening hand contains 1 additional card.",
    f"Once per Duel, during your Main Phase: You can look at the top {LOOKED_AT} cards of your Deck, add 1 of them to your hand, and shuffle the rest into the Deck.",
)
TEXT = STEPS[0] + "".join(
    f" After {wins} {'run' if wins == 1 else 'runs'} won: {text}"
    for wins, text in zip(WINS, STEPS[1:])
)
ART = "Heart of the Underdog"
ANY_NUMBER, EXTRA_CARD, FORESIGHT = 1, 2, 3
# The card that holds the effect used by hand: the one whose artwork the relic shows (relic-cards.js).
HOLDER = 88851326  # Legacy of the Duelist
# Counts its use per Duel; beyond the numbers of relics_dec25.BY_HAND.
DUEL_COUNT = 190092600


def install(artifact) -> None:
    artifact(KEY, NAME, 0, TEXT, ART, KEY, 0, "draw")


def step(wins: int) -> int:
    return sum(wins >= needed for needed in WINS)


def opening_bonus(run: Run) -> int:
    """Cards its owner's opening hand has on top."""
    return int(KEY in run.get("artifacts", []) and run.get("resolve", 0) >= EXTRA_CARD)


def _swap(grown: int) -> str:
    limit = "n" if grown >= ANY_NUMBER else f"math.min(n,{SWAPPED})"
    return f"""do local s=Effect.GlobalEffect() s:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) s:SetCode(EVENT_PHASE_START|PHASE_DRAW)
s:SetOperation(function(s) s:Reset() local n=Duel.GetFieldGroupCount(0,LOCATION_HAND,0) if n==0 then return end
Duel.Hint(HINT_SELECTMSG,0,HINTMSG_TODECK) local g=Duel.SelectMatchingCard(0,aux.TRUE,0,LOCATION_HAND,0,0,{limit},nil)
if not g or #g==0 then return end --[[relic-hint]] local k=Duel.SendtoDeck(g,nil,SEQ_DECKSHUFFLE,REASON_RULE) Duel.ShuffleDeck(0) if k>0 then Duel.Draw(0,k,REASON_RULE) end
end) Duel.RegisterEffect(s,0) end"""


def _foresight() -> str:
    from relics_dec25 import by_hand

    return by_hand(
        HOLDER,
        f"1,{DUEL_COUNT},EFFECT_COUNT_CODE_DUEL",
        "Duel.IsExistingMatchingCard(Card.IsAbleToHand,tp,LOCATION_DECK,0,1,nil)",
        f"""local g=Duel.GetDecktopGroup(tp,math.min({LOOKED_AT},Duel.GetFieldGroupCount(tp,LOCATION_DECK,0)))
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_ATOHAND) local c=g:FilterSelect(tp,Card.IsAbleToHand,1,1,nil)
 if c and #c>0 then Duel.SendtoHand(c,nil,REASON_EFFECT) end Duel.ShuffleDeck(tp)""",
    )


def script(run: Run) -> str:
    """Lua of the relic as far as it has grown in this run."""
    grown = run.get("resolve", 0)
    return _swap(grown) + ("\n" + _foresight() if grown >= FORESIGHT else "")
