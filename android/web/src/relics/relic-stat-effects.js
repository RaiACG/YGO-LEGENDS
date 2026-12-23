// What a relic does to a monster's stats, worked out from the relic's own Lua (relic_stats.py, user 2026-12-22: "make the
// game work out by itself which relics change monster stats ... including relics from players' mods"). The game's relics
// are read when the game is built (content.json artifactInfo[key].stats), mods' relics when the mods load
// (mod_hooks.relic_ui: stats for an added relic, modStats for Lua a mod adds to a game relic). Each entry:
//   {stat:'atk'|'def'|'level', op:'add'|'set'|'final', value, when, side:'own'|'opp'|'both', varies?}
// `when` is a small condition tree on the monster; this answers it for a card in the deck builder: true, false, or null
// when only the Duel can tell. Nothing here runs in a Duel or per frame: the deck builder asks once per tile it draws.

// true / false / null (the Duel decides) for `tree` on the card `ctx` describes:
// {race(mask), attr(mask), type, level, set(code), code}.
export function relicWhen(tree, ctx) {
  if (tree === true || tree === false) return tree;
  if (!Array.isArray(tree)) return null;
  const [op, ...rest] = tree;
  switch (op) {
    case "and": {
      let out = true;
      for (const x of rest) {
        const v = relicWhen(x, ctx);
        if (v === false) return false;
        if (v === null) out = null;
      }
      return out;
    }
    case "or": {
      let out = false;
      for (const x of rest) {
        const v = relicWhen(x, ctx);
        if (v === true) return true;
        if (v === null) out = null;
      }
      return out;
    }
    case "not": {
      const v = relicWhen(rest[0], ctx);
      return v === null ? null : !v;
    }
    case "race":
      return !!ctx.race(Number(rest[0]) || 0);
    case "attr":
      return !!ctx.attr(Number(rest[0]) || 0);
    case "type":
      return ((Number(ctx.type) || 0) & (Number(rest[0]) || 0)) !== 0;
    case "lvl>=":
      return (ctx.level || 0) >= rest[0];
    case "lvl<=":
      return (ctx.level || 0) <= rest[0];
    case "lvl=":
      return (ctx.level || 0) === rest[0];
    case "set":
      return !!ctx.set(Number(rest[0]) || 0);
    case "code":
      return Array.isArray(rest[0]) && rest[0].includes(ctx.code);
    default:
      return null;
  }
}

// The sum of a relic's detected entries for one card: {atk, def} added, setAtk/setDef ("becomes"), finalAtk/finalDef,
// and variesAtk/variesDef when an entry that reaches this card can only be worked out in the Duel (a condition on the
// field, LP or turn, a value counted in the Duel, a boost given at Summon time). Level entries and ones that change only
// the opponent's monsters are left out: the deck builder shows your monsters' ATK/DEF.
export function relicStatTotals(entries, ctx) {
  const out = {
    atk: 0,
    def: 0,
    setAtk: null,
    setDef: null,
    finalAtk: null,
    finalDef: null,
    variesAtk: false,
    variesDef: false,
  };
  for (const e of Array.isArray(entries) ? entries : []) {
    if (!e || e.side === "opp" || (e.stat !== "atk" && e.stat !== "def"))
      continue;
    const reach = relicWhen(e.when ?? true, ctx);
    if (reach === false) continue;
    const K = e.stat === "atk" ? "Atk" : "Def";
    if (e.varies || reach === null || typeof e.value !== "number") {
      out["varies" + K] = true;
      continue;
    }
    if (e.op === "set") out["set" + K] = e.value;
    else if (e.op === "final") out["final" + K] = e.value;
    else out[e.stat] += e.value;
  }
  return out;
}
