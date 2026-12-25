// The coin toss that decides who begins a duel. The rules engine always gives its first turn to the player, so when the
// CPU begins that turn passes with nothing in it and is hidden from the screen (duel-host.js).

// Lua for such a duel, and the line that tells the CPU of it (engine/duel.js reads it); the roguelike has its own
// (game/relics/passives.py). The CPU, as the first to play, neither attacks nor, by the newer rules, draws.
export const CPU_BEGINS = `-- SHADOW_RUN_AI {"firstPlayer":1}
local first_turn=RESET_PHASE+PHASE_END
for _,phase in ipairs({PHASE_DRAW,PHASE_STANDBY,PHASE_MAIN1,PHASE_END}) do Duel.SkipPhase(0,phase,first_turn,1) end
Duel.SkipPhase(1,PHASE_BATTLE,first_turn,1)
if not Duel.IsDuelType(DUEL_1ST_TURN_DRAW) then Duel.SkipPhase(1,PHASE_DRAW,first_turn,1) end`;

// How many turns at the start of the engine's duel are hidden.
export const hiddenTurns = (engine) =>
  engine.aiModifiers?.firstPlayer === 1 ? 1 : 0;
