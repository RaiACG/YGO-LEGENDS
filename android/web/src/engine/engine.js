// The duel engine wrapper: DuelEngine runs one EDOPro duel in the WebAssembly core (vendor/package) and turns its raw messages
// into the snapshots, prompts and logs the UI uses. Imported by duel.js (solo MobileDuel), cpu-viewer.js, duel-replay-viewer.js,
// mod-deck-test.js, idle-bets-*.js, sleeve-metrics.js and mobile.js. Constants come from the core: L = locations (DECK, HAND,
// MZONE, SZONE, GRAVE, REMOVED, EXTRA), P = positions, M = message types, R = response types, I/B = idle/battle command actions.
// Player 0 is the human (or the first CPU), player 1 the opponent.
import { MASTER_RULE_5, TYPE_LINK, rulesFor } from "./modern-rules.js";
import { trapReturnCompatibility } from "./trap-return-compat.js";
import { lpCapRules } from "./lp-cap.js";
import { scriptCompatibility } from "./script-compat.js";
import { winSourceRules, parseWinSource } from "./win-source.js"; // Dec 23b
import {
  forcedSourceRules,
  battleLockRules,
  summonWayCard,
} from "./prompt-sources.js";
import { statCapRules, statText } from "./stat-cap.js";
import {
  startRecording,
  recordResponse,
  saveRecording,
} from "../replays/replays.js";
import createCore, {
  OcgDuelMode as D,
  OcgLocation as L,
  OcgPosition as P,
  OcgQueryFlags as Q,
  OcgMessageType as M,
  OcgResponseType as R,
  SelectIdleCMDAction as I,
  SelectBattleCMDAction as B,
  cardMatchesOpcode,
  OcgRace,
  OcgAttribute,
  ocgMessageTypeStrings,
} from "../../vendor/package/dist/index.js";
import { systemStrings } from "../generated/system-strings.js";
export { M, R, I, B, L, P };
// Effect names the card database leaves blank, where one card offers two effects from the same zone and the menu could only
// say "Activate" (flag def16c3d, 2026-11-28: Second Goblin's position change beside its Union unequip). Keyed code:string.
// The 5 Main Monster Zones (the core's MZONE list continues with the Extra Monster Zones).
const MAIN_MONSTER_ZONES = 5;
const ALL_MONSTER_ZONES = 7;
// Opening hand size for both duelists unless start() is told otherwise.
const OPENING_HAND = 5;
// sumSelection's search stops after this many nodes.
const MAX_SUM_NODES = 200000;
// TYPE_NORMAL in constant.lua: a monster without an effect.
const TYPE_NORMAL = 0x10;
const EMPTY_SCRIPT = "local s=GetID() function s.initial_effect() end";
const EFFECT_TEXT = {
  "19086954:2": "Change the equipped monster's battle position",
  "84814897:2":
    "Tribute this card: the equipped monster can attack directly this turn",
};
// Turns one seed into the core's four 64-bit RNG words (SplitMix64). Used when the duel script asks for
// '-- SHADOW_RUN_RNG 2'; otherwise the seed is padded with fixed words (see start()).
export function expandedSeed(seed) {
  let state = BigInt.asUintN(64, BigInt(seed));
  return Array.from({ length: 4 }, () => {
    state = BigInt.asUintN(64, state + 0x9e3779b97f4a7c15n);
    let z = state;
    z = BigInt.asUintN(64, (z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n);
    z = BigInt.asUintN(64, (z ^ (z >> 27n)) * 0x94d049bb133111ebn);
    return BigInt.asUintN(64, z ^ (z >> 31n));
  });
}
// Every duel engine (campaign, CPU viewer, tag and collector duels) shares one parsed copy of the
// card data and scripts and one rules core; each duel still gets its own handle in that core.
// Wraps a loader so it runs once and every caller shares the promise; a failure clears it so the next call retries.
const once = (load) => {
  let promise = null;
  return () =>
    (promise ??= load().catch((error) => {
      promise = null;
      throw error;
    }));
};
// engine-data.json: {cardCode: {type, attack, defense, race, strings, ...}} read by the core's card reader.
export const loadEngineData = once(() =>
  fetch("engine-data.json").then((response) => {
    if (!response.ok) throw Error("Could not load duel data");
    return response.json();
  }),
);
// scripts.json: {file name: Lua source} (the web build splits it into scripts-N.json; see tools/build_pwa.py).
const loadScripts = once(() =>
  fetch("scripts.json").then((response) => response.json()),
);
// Discord Dec 9 (Chris, iPhone 14 Pro, iOS 26): "Duel could not start: [object WebAssembly.Exception]" on every duel. The
// core is built with Wasm exception handling, so a C++ exception it does not catch (std::bad_alloc when the browser
// refuses to grow its memory, for one) reaches JS as a WebAssembly.Exception: no message, and its tag is internal so the
// value can't be read. engineErrorText names what the core was doing instead (coreStep below). A core that threw or
// trapped may be left half-way through a call, so dropSharedCore lets the next duel start on a fresh instance.
let corePromise = null;
// One WebAssembly core shared by every duel; a failed start is not kept, so the next duel tries again.
const sharedCore = () =>
  (corePromise ??= createCore({ sync: true }).catch((error) => {
    corePromise = null;
    throw error;
  }));
// Forgets the shared core so the next duel starts on a fresh instance (mobile.js calls it after a core trap).
export function dropSharedCore() {
  corePromise = null;
}
// itch Dec 10 (Bunchielover, iPhone): before 0.2.56 "it would always work the third time"; since 0.2.56 never. The core's memory
// only grows: a failed grow surfaces as std::bad_alloc (a WebAssembly.Exception), and the memory grown on the way stays, so a
// retry on the same instance gets further. Dropping the core after every exception restarted each try from the small fresh
// heap (and kept the old instance's memory until GC). So only a trap (RuntimeError, state may be broken) drops the core.
// A WebAssembly trap: the core may be broken mid-call, so the shared core is dropped.
export function isCoreTrap(error) {
  const wasm = globalThis.WebAssembly;
  return !!wasm?.RuntimeError && error instanceof wasm.RuntimeError;
}
// Any Wasm failure of the core (trap or uncaught C++ exception).
export function isCoreCrash(error) {
  const wasm = globalThis.WebAssembly;
  return (
    !!wasm &&
    ((wasm.Exception && error instanceof wasm.Exception) ||
      (wasm.RuntimeError && error instanceof wasm.RuntimeError))
  );
}
// A readable message for an error from the core, naming the step it was in (engine.coreStep).
export function engineErrorText(error, engine = null) {
  const wasm = globalThis.WebAssembly;
  if (!(wasm?.Exception && error instanceof wasm.Exception))
    return (
      (error instanceof Error ? error.message || error.name : "") ||
      String(error ?? "unknown error")
    );
  const step = engine?.coreStep,
    ocg = engine?.errors?.length
      ? String(engine.errors.at(-1)).slice(0, 160)
      : "";
  return `EDOPro core error (WebAssembly.Exception)${step ? " while " + step : ""}${ocg ? " · last script error: " + ocg : ""}`;
}
// The Lua asked by DuelEngine.relicStats: every tagged EFFECT_UPDATE_ATTACK/DEFENSE applying to that Monster Zone card,
// each value worked out as the core does (a function value gets the effect and the card), and every tagged effect that
// sets its ATK/DEF to a value (stat 3 and 4: the value it sets; SET_ATTACK, SET_ATTACK_FINAL and SET_BASE_ATTACK).
// Level too (user, Dec 22): EFFECT_UPDATE_LEVEL adds (stat 7), CHANGE_LEVEL(_FINAL) sets it (stat 8). Since Dec 22 every
// relic's effects are tagged (passives.script), not only mods', so this credits the game's relics as the core applies them.
const STAT_CODES =
  "{{EFFECT_UPDATE_ATTACK,1},{EFFECT_UPDATE_DEFENSE,2},{EFFECT_SET_ATTACK,3},{EFFECT_SET_DEFENSE,4},{EFFECT_SET_ATTACK_FINAL,3},{EFFECT_SET_DEFENSE_FINAL,4},{EFFECT_SET_BASE_ATTACK,3},{EFFECT_SET_BASE_DEFENSE,4},{EFFECT_UPDATE_LEVEL,7},{EFFECT_CHANGE_LEVEL,8},{EFFECT_CHANGE_LEVEL_FINAL,8}}";
export function relicStatsProbe(player, sequence) {
  return `do local c=Duel.GetFieldCard(${Number(player)},LOCATION_MZONE,${Number(sequence)}) local out={"SHADOW_RELIC_STATS"}
if c and ShadowRelicFx then for _,pair in ipairs(${STAT_CODES}) do local code,stat=pair[1],pair[2] if code then for _,e in ipairs({c:IsHasEffect(code)}) do local k=ShadowRelicFx[e]
if k then local ok,v=pcall(function() local v=e:GetValue() if type(v)=="function" then v=v(e,c) end return tonumber(v) or 0 end)
if ok and (v~=0 or (stat>2 and stat~=7)) then out[#out+1]=k.."\\t"..stat.."\\t"..math.floor(v) end end end end end end
Debug.Message(table.concat(out,"\\n")) end`;
}
// The Lua asked by DuelEngine.relicForecast: what mod relics and curses would give a card of yours that is not face-up
// on the field yet (in the hand, GY, Deck or Extra Deck, or Set), for the window's "On the field" stats:
//  - the tagged field effects: EFFECT_UPDATE_ATTACK/DEFENSE (stat 1/2), SET_ATTACK and SET_BASE_ATTACK (3/4, the value
//    set) and SET_ATTACK_FINAL (5/6), each with its own range, condition, target and value;
//  - Relic.Forecast(f) (mod_hooks.STAT_TAGS): f(c, how) for boosts a relic's code gives at Summon time, which no effect
//    holds yet; "how" is the likely Summon (normal, tribute, special, fusion, ritual or flip). Block relics write theirs.
// The card is seen as face-up in Attack Position in your Monster Zone for the probe only (Card.IsFaceup, IsLocation...
// answer so for it, then go back).
export function relicForecastProbe(player, location, sequence) {
  const P = Number(player),
    loc = Number(location),
    seq = Number(sequence);
  return `do local c=nil for tc in aux.Next(Duel.GetFieldGroup(${P},${loc},0)) do if tc:GetSequence()==${seq} then c=tc end end local out={"SHADOW_RELIC_STATS"}
if c and ShadowRelicFx then
local how="normal" if c:IsLocation(LOCATION_EXTRA) then how=c:IsType(TYPE_FUSION) and "fusion" or "special" elseif c:IsType(TYPE_RITUAL) then how="ritual" elseif c:IsLocation(LOCATION_GRAVE+LOCATION_REMOVED) then how="special" elseif c:IsLocation(LOCATION_MZONE) then how="flip" elseif c:GetLevel()>=5 then how="tribute" end
local C=Card local saved={} for _,n in ipairs({"IsFaceup","IsFacedown","IsLocation","GetLocation","IsPosition","GetPosition","IsAttackPos","IsDefensePos","IsOnField"}) do saved[n]=C[n] end
local field={IsFaceup=true,IsFacedown=false,GetLocation=LOCATION_MZONE,GetPosition=POS_FACEUP_ATTACK,IsAttackPos=true,IsDefensePos=false,IsOnField=true}
for n,v in pairs(field) do C[n]=function(x,...) if x==c then return v end return saved[n](x,...) end end
C.IsLocation=function(x,l,...) if x==c then return (l&LOCATION_MZONE)~=0 end return saved.IsLocation(x,l,...) end
C.IsPosition=function(x,p,...) if x==c then return (p&POS_FACEUP_ATTACK)~=0 end return saved.IsPosition(x,p,...) end
local stats={[EFFECT_UPDATE_ATTACK]=1,[EFFECT_UPDATE_DEFENSE]=2,[EFFECT_SET_ATTACK]=3,[EFFECT_SET_BASE_ATTACK]=3,[EFFECT_SET_DEFENSE]=4,[EFFECT_SET_BASE_DEFENSE]=4,[EFFECT_SET_ATTACK_FINAL]=5,[EFFECT_SET_DEFENSE_FINAL]=6}
pcall(function() for e,k in pairs(ShadowRelicFx) do if not (e.IsDeleted and e:IsDeleted()) and e:IsHasType(EFFECT_TYPE_FIELD) then
local stat=stats[e:GetCode()] local s,o=e:GetTargetRange() local r=(e:GetHandlerPlayer()==${P}) and s or o
if stat and r and (r&LOCATION_MZONE)~=0 then local ok,v=pcall(function()
local cond=e:GetCondition() if cond and not cond(e) then return nil end local tg=e:GetTarget() if tg and not tg(e,c) then return nil end
local v=e:GetValue() if type(v)=="function" then v=v(e,c) end return tonumber(v) or 0 end)
if ok and v and (v~=0 or stat>2) then out[#out+1]=k.."\\t"..stat.."\\t"..math.floor(v) end end end end end)
for _,x in ipairs(ShadowRelicForecasts or {}) do local ok,a,d=pcall(x.f,c,how) if ok then a,d=tonumber(a) or 0,tonumber(d) or 0
if a~=0 then out[#out+1]=x.key.."\\t1\\t"..math.floor(a) end if d~=0 then out[#out+1]=x.key.."\\t2\\t"..math.floor(d) end end end
for n,f in pairs(saved) do C[n]=f end end
Debug.Message(table.concat(out,"\\n")) end`;
}
export function parseRelicStats(lines) {
  const text = lines.find((x) => x.startsWith("SHADOW_RELIC_STATS"));
  if (!text) return [];
  const rows = new Map(),
    field = {
      1: "atk",
      2: "def",
      3: "setAtk",
      4: "setDef",
      5: "finalAtk",
      6: "finalDef",
      7: "lvl",
      8: "setLvl",
    };
  for (const line of text.split("\n").slice(1)) {
    const [key, stat, value] = line.split("\t"),
      n = Number(value),
      name = field[stat];
    if (!key || !name || !Number.isFinite(n)) continue;
    const row = rows.get(key) || { key, atk: 0, def: 0 };
    if (stat < "3") row[name] += n;
    else if (stat === "7") row.lvl = (row.lvl || 0) + n;
    else row[name] = n; // the last value set wins, as the core applies them in order
    rows.set(key, row);
  }
  return [...rows.values()];
}
// Loads [engine data, scripts] for DuelEngine.init; callers can load them early and share them.
export function loadDuelResources() {
  return Promise.all([loadEngineData(), loadScripts()]);
}
// One duel. Use: new DuelEngine(cards).init(resources), start(...) to begin, respond(answer) to continue.
// Fields: pending = the prompt waiting for an answer (an EDOPro SELECT_*/ANNOUNCE_* message), finished = the WIN message,
// logs = newest-first text log (70 lines), lp = [mine, theirs]. Subclasses/callers hook onMessage(m) and the static onScriptError.
export class DuelEngine {
  constructor(cards) {
    this.cards = new Map(cards.map((card) => [card.id, card]));
    this.logs = [];
    this.errors = [];
    this.turn = 0;
    this.phase = 0;
    this.player = 0;
    this.pending = null;
    this.finished = null;
    this.last = null;
  }
  // The core wants a script from every card of a set not released yet (a code of nine digits), also from a monster
  // without an effect, which has none.
  emptyScript(name) {
    const code = name.match(/c(\d+)\.lua$/)?.[1];
    return this.data[code]?.type & TYPE_NORMAL ? EMPTY_SCRIPT : null;
  }
  // Fetches the data, patches chain.lua for the bundled core (see below) and joins the shared core.
  async init(resources) {
    const [data, scripts] = resources || (await loadDuelResources());
    this.data = data;
    this.scripts = { ...scripts };
    // The bundled core predates the Link (31) and Pendulum-scale (32) chain queries. No card script asks for them, but
    // newer utility scripts query them on registration.
    if (this.scripts["chain.lua"])
      this.scripts["chain.lua"] = this.scripts["chain.lua"].replace(
        "Chain.GetTriggeringScale            = chaininfo_fn(CHAININFO_TRIGGERING_LSCALE)",
        "Chain.GetTriggeringScale            = function() return 0 end",
      );
    if (this.scripts["chain.lua"])
      this.scripts["chain.lua"] = this.scripts["chain.lua"].replace(
        "Chain.GetTriggeringLink             = chaininfo_fn(CHAININFO_TRIGGERING_LINK)",
        "Chain.GetTriggeringLink             = function() return 0 end",
      );
    // engine-data.json keeps a Link Monster's arrows where its DEF would be.
    for (const card of Object.values(data))
      if (card.type & TYPE_LINK && !card.link_marker) {
        card.link_marker = card.defense;
        card.defense = 0;
      }
    for (const card of Object.values(data))
      if (typeof card.race !== "bigint") card.race = BigInt(card.race);
    this.core = await sharedCore();
    return this;
  }
  // Creates the duel: deck/enemy = Main Deck card codes, extra/enemyExtra = Extra Deck codes, lp/enemyLP = starting LP,
  // draw/enemyDraw = opening hand sizes, seed = shuffle seed, passives = Lua text for relics and curses (loaded after the
  // base scripts), tagTeams = [[{main, extra}...], [...]] for 2v2 (else one duelist per side), rules = 2 for Master Rule 2
  // and 5 for Master Rule 5, which decks with added Synchro, Xyz, Pendulum or Link cards get by themselves (modern-rules.js);
  // else the MR1/Goat flags. All arguments are recorded for replays (startRecording). Returns the first snapshot.
  start(
    deck,
    enemy,
    lp,
    enemyLP,
    draw = OPENING_HAND,
    seed = Date.now(),
    extra = [],
    enemyExtra = [],
    passives = "",
    enemyDraw = OPENING_HAND,
    tagTeams = null,
    rules = null,
  ) {
    const teams = tagTeams || [
      [{ main: deck, extra }],
      [{ main: enemy, extra: enemyExtra }],
    ];
    rules = rulesFor(rules, teams.flat(), this.cards);
    this.monsterZones =
      rules === MASTER_RULE_5 ? ALL_MONSTER_ZONES : MAIN_MONSTER_ZONES;
    this.riteVault = null;
    this.presentationDuel = (this.presentationDuel || 0) + 1;
    startRecording(this, [
      deck,
      enemy,
      lp,
      enemyLP,
      draw,
      seed,
      extra,
      enemyExtra,
      passives,
      enemyDraw,
      tagTeams,
      rules,
    ]);
    this.deckReversed = false;
    this.revealedTop = [false, false];
    this.relicFx = String(passives || "").includes("ShadowRelicFx");
    this.lp = [lp, enemyLP];
    this.logs = [];
    this.errors = [];
    this.finished = null;
    this.turn = 0;
    this.phase = 0;
    this.player = 0;
    this.pending = null;
    this.coreStep = "creating the duel";
    this.h = this.core.createDuel({
      flags:
        { 2: D.MODE_MR2, [MASTER_RULE_5]: D.MODE_MR5 }[rules] ?? D.MODE_MR1,
      seed: passives.includes("-- SHADOW_RUN_RNG 2")
        ? expandedSeed(seed)
        : [BigInt(seed), 17n, 71n, 31n],
      team1: { startingLP: lp, startingDrawCount: draw, drawCountPerTurn: 1 },
      team2: {
        startingLP: enemyLP,
        startingDrawCount: enemyDraw,
        drawCountPerTurn: 1,
      },
      cardReader: (code) => this.data[code] || null,
      scriptReader: (name) =>
        this.scripts[name.split("/").pop()] || this.emptyScript(name),
      errorHandler: (type, text) => {
        // Dec 23b: the cards that won (win-source.js), read when MSG_WIN comes; not a script error.
        const won = parseWinSource(text);
        if (won) {
          this.winSource = won;
          return;
        }
        if (this.probe) {
          this.probe.push(String(text));
          return;
        }
        this.errors.push(text);
        console.error("OCG", text);
        this.constructor.onScriptError?.(text, this);
      },
    });
    if (!this.h) throw Error("EDOPro could not create the duel.");
    this.coreStep = "loading the base scripts";
    for (const name of ["constant.lua", "utility.lua"])
      this.core.loadScript(this.h, name, this.scripts[name]);
    this.core.loadScript(
      this.h,
      "script-compat.lua",
      scriptCompatibility(this.data),
    );
    this.core.loadScript(this.h, "shadow-forced-source.lua", forcedSourceRules);
    for (const [team, duelists] of teams.entries())
      for (const [duelist, cards] of duelists.entries())
        for (const [location, codes] of [
          [L.DECK, cards.main],
          [L.EXTRA, cards.extra || []],
        ])
          for (const code of codes) {
            this.coreStep = "adding card " + code;
            this.core.duelNewCard(this.h, {
              code,
              team,
              duelist,
              controller: team,
              location,
              sequence: 0,
              position: P.FACEDOWN_DEFENSE,
            });
          }
    this.coreStep = "starting the duel";
    this.core.startDuel(this.h);
    this.coreStep = "loading the duel rules";
    this.core.loadScript(
      this.h,
      "shadow-trap-return-compat.lua",
      trapReturnCompatibility,
    );
    this.core.loadScript(this.h, "shadow-lp-cap.lua", lpCapRules);
    this.core.loadScript(this.h, "shadow-win-source.lua", winSourceRules); // Dec 23b
    this.core.loadScript(this.h, "shadow-battle-lock.lua", battleLockRules);
    if (passives) {
      this.coreStep = "loading relics and curses";
      this.core.loadScript(this.h, "shadow-passives.lua", passives);
    }
    this.coreStep = "loading shadow-stat-cap.lua";
    this.core.loadScript(this.h, "shadow-stat-cap.lua", statCapRules);
    return this.advance();
  }
  // Card name for a code (a placeholder if the card is unknown).
  name(code) {
    return this.cards.get(code)?.name || "Card " + code;
  }
  // Text for an effect description id: a system string, or card text index (id >> 20 = card code, low 20 bits = string
  // slot; the older format used id >> 4 and a 4-bit slot). '' when unknown.
  description(id) {
    if (id === undefined || id === null) return "";
    const number = BigInt(id);
    const way = summonWayCard(id);
    if (way)
      return `${way.set ? "Set" : "Normal Summon"} (${this.name(way.code)})`;
    if (systemStrings[String(number)]) {
      const raw = systemStrings[String(number)],
        prompt = this.pending || {},
        card = prompt.card || prompt;
      let argumentIndex = 0;
      const args = [
        this.name(card.code || this.effect?.code || 0),
        {
          2: "hand",
          4: "Monster Zone",
          8: "Spell & Trap Zone",
          16: "Graveyard",
          32: "banished zone",
        }[card.location] || "field",
      ];
      return raw.replace(
        /%(?:\d+\$)?l?s/g,
        () => args[argumentIndex++] || "card",
      );
    }
    const modern = this.cards.get(Number(number >> 20n));
    if (modern)
      return (
        modern.strings?.[Number(number & 0xfffffn)] ||
        EFFECT_TEXT[`${Number(number >> 20n)}:${Number(number & 0xfffffn)}`] ||
        ""
      );
    const legacy = this.cards.get(Number(number >> 4n));
    return legacy?.strings?.[Number(number & 15n)] || "";
  }
  // Runs the core until it needs an answer (up to MAX_STEPS steps), processing each message into LP, turn, phase, log and
  // pending. An unanswerable optional chain is declined automatically. Returns the new snapshot.
  advance() {
    this.pending = null;
    this.coreStep = "running the duel";
    for (let step = 0; step < 1000; step++) {
      const status = this.core.duelProcess(this.h);
      const messages = this.core.duelGetMessage(this.h);
      for (const m of messages) {
        this.last = m;
        if (m.type === M.REVERSE_DECK) {
          this.deckReversed = !this.deckReversed;
          if (!this.deckReversed) this.revealedTop = [false, false];
        }
        if (m.type === M.DECK_TOP && m.position & 5)
          this.revealedTop[m.player] = true;
        this.onMessage?.(m);
        if (m.type === M.RETRY)
          throw Error(
            "The engine rejected that selection. Please choose a different legal response.",
          );
        if (m.type === M.NEW_TURN) {
          this.turn++;
          this.player = m.player;
          this.logs.unshift(
            `Turn ${this.turn} · ${m.player === 0 ? "Your turn" : "Opponent’s turn"}`,
          );
        }
        if (m.type === M.NEW_PHASE) this.phase = m.phase;
        if (m.type === M.DAMAGE || m.type === M.PAY_LPCOST) {
          this.lp[m.player] = Math.max(0, this.lp[m.player] - m.amount);
          this.logs.unshift(
            `${m.player === 0 ? "You" : "Opponent"} ${m.type === M.DAMAGE ? "take" : "pay"}${m.player === 0 ? "" : "s"} ${statText(m.amount)} LP.`,
          );
        }
        if (m.type === M.RECOVER) {
          this.lp[m.player] += m.amount;
          this.logs.unshift(
            `${m.player === 0 ? "You recover" : "Opponent recovers"} ${m.amount} LP.`,
          );
        }
        if (m.type === M.LPUPDATE) this.lp[m.player] = m.lp;
        if (m.type === M.MOVE && m.from?.location === L.MZONE) {
          const r =
            Number(
              m.reason ??
                (m.wire?.length >= 29
                  ? new DataView(Uint8Array.from(m.wire).buffer).getUint32(
                      25,
                      true,
                    )
                  : 0),
            ) >>> 0;
          if (r & 0x2 && r & 0x10)
            this.summonTributes = (this.summonTributes || 0) + 1;
        }
        if ([M.SUMMONING, M.SPSUMMONING, M.FLIPSUMMONING].includes(m.type)) {
          const kind =
            m.type === M.FLIPSUMMONING
              ? "Flip"
              : m.type === M.SPSUMMONING
                ? "Special"
                : this.summonTributes
                  ? "Tribute"
                  : "Normal";
          this.summonTributes = 0;
          this.logs.unshift(
            `${m.controller === 0 ? `You ${kind} Summon` : `Opponent ${kind} Summons`} ${this.maskedMonsters?.isMasked(m, L) ? "a monster" : this.name(m.code)}.`,
          );
        }
        if (m.type === M.CHAINING)
          this.logs.unshift(`${this.name(m.code)} activates.`);
        // Dec 23b: a win by a card effect carries the cards that won and the animation the script named (win-source.js).
        if (m.type === M.WIN) {
          const w = this.winSource;
          this.finished =
            w && w.reason === Number(m.reason)
              ? { ...m, cards: w.cards, animation: w.animation }
              : m;
        }
        const type = ocgMessageTypeStrings.get(m.type);
        if (
          type &&
          (type.startsWith("select_") ||
            type.startsWith("announce_") ||
            type === "sort_card" ||
            type === "sort_chain" ||
            type === "rock_paper_scissors")
        )
          this.pending = m;
      }
      this.logs = this.logs.slice(0, 70);
      this.winSource = null; // Dec 23b: a Duel.Win that EFFECT_CANNOT_LOSE_EFFECT stopped names nothing later
      if (this.finished || status === 0) return this.snapshot();
      if (status === 1) {
        if (
          this.pending?.type === M.SELECT_CHAIN &&
          !this.pending.forced &&
          !this.pending.selects.length
        ) {
          this.core.duelSetResponse(this.h, {
            type: R.SELECT_CHAIN,
            index: null,
          });
          this.pending = null;
          continue;
        }
        if (!this.pending)
          throw Error("Duel is waiting without a recognized prompt.");
        return this.snapshot();
      }
    }
    throw Error("Duel processing exceeded its safe step limit.");
  }
  // Answers the pending prompt and advances. If the core rejects the answer, the prompt stays pending and the error is thrown.
  respond(response) {
    const previous = this.pending;
    this.core.duelSetResponse(this.h, response);
    try {
      const result = this.advance();
      recordResponse(this, response);
      return result;
    } catch (error) {
      this.pending = previous;
      throw error;
    }
  }
  // What each mod relic's and mod curse's Lua adds to this monster's ATK/DEF right now, for the inspection window:
  // [{key, atk, def}] (curses as "curse:<key>"). Only when the inspection asks, and only in duels with mod Lua
  // (mod_hooks.STAT_TAGS). The probe only reads; its message (and any error in it) goes nowhere else.
  relicStats(player, sequence) {
    return this.relicProbe(relicStatsProbe(player, sequence));
  }
  // The same for a card not face-up on the field yet (hand, GY, Deck, Extra Deck, Set): what those effects would add once
  // it is Summoned face-up, for the window's "On the field" stats. [{key, atk, def}].
  relicForecast(player, location, sequence) {
    return this.relicProbe(relicForecastProbe(player, location, sequence));
  }
  relicProbe(code) {
    if (!this.relicFx || !this.h || typeof this.core?.loadScript !== "function")
      return [];
    const lines = [];
    this.probe = lines;
    try {
      this.core.loadScript(this.h, "shadow-relic-stats.lua", code);
    } catch {
      return [];
    } finally {
      this.probe = null;
    }
    return parseRelicStats(lines);
  }
  // The cards in one zone as objects (code, position, attack, defense, level, counters, status, ...) plus controller,
  // location and sequence; empty zones are null.
  query(player, location) {
    if (!location) return [];
    return (
      this.core
        .duelQueryLocation(this.h, {
          controller: player,
          location,
          flags:
            Q.CODE |
            Q.POSITION |
            Q.ATTACK |
            Q.DEFENSE |
            Q.LEVEL |
            Q.RANK |
            Q.LINK |
            Q.LSCALE |
            Q.RSCALE |
            Q.OVERLAY_CARD |
            Q.IS_PUBLIC |
            Q.COUNTERS |
            Q.STATUS |
            Q.ATTRIBUTE |
            Q.RACE |
            Q.EQUIP_CARD |
            Q.OWNER,
        })
        ?.map((card, sequence) =>
          card
            ? {
                ...card,
                controller: player,
                location,
                sequence,
                type: this.data[card.code]?.type || 0,
              }
            : null,
        ) || []
    );
  }
  // The state the UI draws: LP, turn, phase, pending prompt, and per player the zones (monsters = the 5 Main Monster Zones, then the 2 Extra Monster Zones under Master Rule 5)
  // and deck/extra counts. deckTop is the revealed top card when the deck is face-up.
  snapshot() {
    return {
      lp: this.lp,
      turn: this.turn,
      phase: this.phase,
      player: this.player,
      pending: this.pending,
      finished: this.finished,
      players: [0, 1].map((player) => ({
        monsters: this.query(player, L.MZONE).slice(0, this.monsterZones),
        spells: this.query(player, L.SZONE),
        hand: this.query(player, L.HAND),
        grave: this.query(player, L.GRAVE),
        banished: this.query(player, L.REMOVED),
        deck: this.core.duelQueryCount(this.h, player, L.DECK),
        extra:
          this.core.duelQueryCount(this.h, player, L.EXTRA) +
          (this.riteVault?.[player]?.length || 0),
        deckTop: this.deckReversed
          ? this.query(player, L.DECK).filter(Boolean).at(-1)?.code
          : this.faceUpDeckTop(player),
      })),
    };
  }
  // Discord Dec 19 #10 (TricMagic, Dec 18): a card face-up in the Deck (Pharaoh's Treasure) showed as the top card after a
  // shuffle and stayed there through draws. DECK_TOP names a face-up card a number of cards down, so only remember that one
  // is in this Deck (revealedTop) and read the real top card then: two fields per card, only in duels that put one there.
  faceUpDeckTop(p) {
    if (!this.revealedTop[p]) return null;
    const cards =
        this.core.duelQueryLocation(this.h, {
          controller: p,
          location: L.DECK,
          flags: Q.CODE | Q.POSITION,
        }) || [],
      top = cards.filter(Boolean).at(-1);
    if (!cards.some((c) => c && c.position & 5)) this.revealedTop[p] = false;
    return top && top.position & 5 ? top.code : null;
  }
  // A chain window entry with client_mode 2 (EFFECT_CLIENT_MODE_RESET) is not an effect: it is a control change "until the End
  // Phase" ending (Change of Heart), which the core lists in the End Phase under the taken card so the turn player picks
  // its order against the End Phase triggers (ocgcore processor.cpp). Nori, Discord Dec 14: it read as a second copy of the
  // Spirit monster's return effect.
  choices(prompt = this.pending) {
    if (!prompt) return [];
    let out = [];
    const add = (label, response, code) => out.push({ label, response, code });
    // One entry per card of an idle or battle list; Activate entries add the effect's description.
    const addlist = (list, label, type, action) =>
      list.forEach((card, index) =>
        add(
          `${label} · ${this.name(card.code)}${label === "Activate" && this.description(card.description) ? " — " + this.description(card.description) : ""}`,
          { type, action, index },
          card.code,
        ),
      );
    switch (prompt.type) {
      case M.SELECT_IDLECMD:
        addlist(prompt.summons, "Summon", R.SELECT_IDLECMD, I.SELECT_SUMMON);
        addlist(
          prompt.special_summons,
          "Special summon",
          R.SELECT_IDLECMD,
          I.SELECT_SPECIAL_SUMMON,
        );
        addlist(
          prompt.monster_sets,
          "Set",
          R.SELECT_IDLECMD,
          I.SELECT_MONSTER_SET,
        );
        addlist(prompt.spell_sets, "Set", R.SELECT_IDLECMD, I.SELECT_SPELL_SET);
        addlist(
          prompt.activates,
          "Activate",
          R.SELECT_IDLECMD,
          I.SELECT_ACTIVATE,
        );
        addlist(
          prompt.pos_changes,
          "Change position",
          R.SELECT_IDLECMD,
          I.SELECT_POS_CHANGE,
        );
        if (prompt.to_bp)
          add("Enter battle phase →", {
            type: R.SELECT_IDLECMD,
            action: I.TO_BP,
            index: null,
          });
        if (prompt.to_ep)
          add("End turn →", {
            type: R.SELECT_IDLECMD,
            action: I.TO_EP,
            index: null,
          });
        break;
      case M.SELECT_BATTLECMD:
        addlist(prompt.attacks, "Attack", R.SELECT_BATTLECMD, B.SELECT_BATTLE);
        addlist(prompt.chains, "Activate", R.SELECT_BATTLECMD, B.SELECT_CHAIN);
        if (prompt.to_m2)
          add("Main phase 2 →", {
            type: R.SELECT_BATTLECMD,
            action: B.TO_M2,
            index: null,
          });
        if (prompt.to_ep)
          add("End turn →", {
            type: R.SELECT_BATTLECMD,
            action: B.TO_EP,
            index: null,
          });
        break;
      case M.SELECT_CHAIN:
        prompt.selects.forEach((card, index) =>
          add(
            Number(card.client_mode) === 2
              ? "Control returns · " + this.name(card.code)
              : (this.chainDepth ? "Chain" : "Activate") +
                  " · " +
                  this.name(card.code) +
                  (this.description(card.description)
                    ? " — " + this.description(card.description)
                    : ""),
            { type: R.SELECT_CHAIN, index },
            card.code,
          ),
        );
        if (!prompt.forced)
          add(this.chainDepth ? "Do not chain" : "Do not activate", {
            type: R.SELECT_CHAIN,
            index: null,
          });
        break;
      case M.SELECT_EFFECTYN:
      case M.SELECT_YESNO:
        for (const yes of [true, false])
          add(
            yes ? "Yes · activate / confirm" : "No · decline",
            {
              type:
                prompt.type === M.SELECT_EFFECTYN
                  ? R.SELECT_EFFECTYN
                  : R.SELECT_YESNO,
              yes,
            },
            prompt.code,
          );
        break;
      case M.SELECT_OPTION:
        prompt.options.forEach((value, index) =>
          add(`${index + 1}: ${this.description(value) || "Resolve effect"}`, {
            type: R.SELECT_OPTION,
            index,
          }),
        );
        break;
      case M.SELECT_POSITION:
        for (const [position, label] of [
          [1, "Face-up attack"],
          [4, "Face-up defense"],
          [8, "Face-down defense"],
          [2, "Face-down attack"],
        ])
          if (prompt.positions & position)
            add(label, { type: R.SELECT_POSITION, position });
        break;
      case M.SELECT_PLACE:
      case M.SELECT_DISFIELD: {
        let places = [];
        for (let side = 0; side < 2; side++)
          for (const [location, offset, count] of [
            [L.MZONE, 0, this.monsterZones],
            [L.SZONE, 8, 8],
          ])
            for (let zone = 0; zone < count; zone++)
              if (!(prompt.field_mask & (1 << (side * 16 + offset + zone))))
                places.push({
                  player: side === 0 ? prompt.player : 1 - prompt.player,
                  location,
                  sequence: zone,
                });
        for (const place of places)
          add(
            `${place.player === prompt.player ? "Your" : "Opponent’s"} ${place.location === L.MZONE ? "monster" : "spell / trap"} zone ${place.sequence + 1}`,
            {
              type:
                prompt.type === M.SELECT_PLACE
                  ? R.SELECT_PLACE
                  : R.SELECT_DISFIELD,
              places: [place],
            },
          );
        break;
      }
      case M.SELECT_UNSELECT_CARD:
        prompt.select_cards.forEach((card, index) =>
          add(
            "Select · " + this.name(card.code),
            { type: R.SELECT_UNSELECT_CARD, index },
            card.code,
          ),
        );
        prompt.unselect_cards.forEach((card, position) =>
          add(
            "Unselect · " + this.name(card.code),
            {
              type: R.SELECT_UNSELECT_CARD,
              index: prompt.select_cards.length + position,
            },
            card.code,
          ),
        );
        if (prompt.can_finish || prompt.can_cancel)
          add(prompt.can_finish ? "Finish selection" : "Cancel", {
            type: R.SELECT_UNSELECT_CARD,
            index: null,
          });
        break;
      case M.SORT_CARD:
      case M.SORT_CHAIN:
        add("Keep this order", { type: R.SORT_CARD, order: null });
        break;
      case M.ANNOUNCE_NUMBER:
        prompt.options.forEach((value, index) =>
          add(String(value), { type: R.ANNOUNCE_NUMBER, value: index }),
        );
        break;
      case M.ANNOUNCE_CARD:
        for (const card of this.cards.values())
          if (cardMatchesOpcode(this.data[card.id], prompt.opcodes))
            add(card.name, { type: R.ANNOUNCE_CARD, card: card.id }, card.id);
        break;
      case M.ROCK_PAPER_SCISSORS:
        ["Rock", "Paper", "Scissors"].forEach((value, position) =>
          add(value, { type: R.ROCK_PAPER_SCISSORS, value: position + 1 }),
        );
        break;
    }
    return out;
  }
  // A simple built-in answer for a prompt (strongest summon, safe attacks, weakest cards as cost). Used by quick tests and the
  // mod deck test; real CPU play is in the CPU modules.
  auto(prompt = this.pending) {
    const choices = this.choices(prompt),
      player = prompt.player;
    const atk = (card) => this.data[card.code]?.attack || 0;
    // Cards with their index, highest ATK first.
    const ranked = (list) =>
      list
        .map((card, index) => ({ c: card, i: index }))
        .sort((a, b) => atk(b.c) - atk(a.c));
    switch (prompt.type) {
      case M.SELECT_IDLECMD: {
        const summoned = ranked(prompt.summons)[0];
        if (summoned)
          return {
            type: R.SELECT_IDLECMD,
            action: I.SELECT_SUMMON,
            index: summoned.i,
          };
        if (prompt.spell_sets.length)
          return {
            type: R.SELECT_IDLECMD,
            action: I.SELECT_SPELL_SET,
            index: 0,
          };
        if (prompt.to_bp)
          return { type: R.SELECT_IDLECMD, action: I.TO_BP, index: null };
        return { type: R.SELECT_IDLECMD, action: I.TO_EP, index: null };
      }
      case M.SELECT_BATTLECMD: {
        const theirs = this.query(1 - player, L.MZONE).filter(Boolean);
        const attack = prompt.attacks.findIndex((card) => {
          const own = this.core.duelQuery(this.h, {
            controller: player,
            location: L.MZONE,
            sequence: card.sequence,
            flags: Q.ATTACK,
          });
          return (
            theirs.length === 0 ||
            theirs.some(
              (target) =>
                !(target.position & 5) ||
                (own?.attack || 0) >=
                  (target.position & 1 ? target.attack : target.defense),
            )
          );
        });
        if (attack >= 0)
          return {
            type: R.SELECT_BATTLECMD,
            action: B.SELECT_BATTLE,
            index: attack,
          };
        return { type: R.SELECT_BATTLECMD, action: B.TO_EP, index: null };
      }
      case M.SELECT_CHAIN:
        return { type: R.SELECT_CHAIN, index: prompt.forced ? 0 : null };
      case M.SELECT_CARD:
      case M.SELECT_TRIBUTE: {
        const selected = prompt.selects
          .map((card, index) => ({ c: card, i: index }))
          .sort((a, b) => atk(a.c) - atk(b.c));
        let indices = [],
          amount = 0;
        for (const entry of selected) {
          if (amount >= prompt.min) break;
          indices.push(entry.i);
          amount +=
            prompt.type === M.SELECT_TRIBUTE ? entry.c.release_param || 1 : 1;
        }
        return {
          type:
            prompt.type === M.SELECT_CARD ? R.SELECT_CARD : R.SELECT_TRIBUTE,
          indicies: indices,
        };
      }
      case M.SELECT_SUM:
        return { type: R.SELECT_SUM, indicies: this.sumSelection(prompt) };
      case M.SELECT_EFFECTYN:
      case M.SELECT_YESNO:
        return {
          type:
            prompt.type === M.SELECT_EFFECTYN
              ? R.SELECT_EFFECTYN
              : R.SELECT_YESNO,
          yes: true,
        };
      case M.SELECT_PLACE:
      case M.SELECT_DISFIELD:
        return {
          ...choices[0].response,
          places: choices
            .slice(0, prompt.count || 1)
            .map((card) => card.response.places[0]),
        };
      case M.ANNOUNCE_RACE:
        return {
          type: R.ANNOUNCE_RACE,
          races: Object.values(OcgRace)
            .filter((value) => (value & BigInt(prompt.available)) !== 0n)
            .slice(0, prompt.count),
        };
      case M.ANNOUNCE_ATTRIB:
        return {
          type: R.ANNOUNCE_ATTRIB,
          attributes: Object.values(OcgAttribute)
            .filter((value) => value & prompt.available)
            .slice(0, prompt.count),
        };
      case M.SELECT_COUNTER: {
        let remain = prompt.count;
        return {
          type: R.SELECT_COUNTER,
          counters: prompt.cards.map((card) => {
            let placed = Math.min(remain, card.count);
            remain -= placed;
            return placed;
          }),
        };
      }
    }
    if (choices.length) return choices[0].response;
    throw Error(
      "Unsupported engine prompt " + ocgMessageTypeStrings.get(prompt.type),
    );
  }
  // The one or two values a card of SELECT_SUM can count as (the low and high 16 bits of `amount`).
  sumWorths(card) {
    return [
      card.amount & 65535,
      ...(card.amount >>> 16 ? [card.amount >>> 16] : []),
    ];
  }
  // For SELECT_SUM: whether the chosen cards add up to m.amount. A card's `amount` packs two values (low 16 bits and high 16 bits)
  // for cards that count as either (such as Ritual or Fusion materials with two levels).
  sumValid(prompt, indices) {
    if (
      new Set(indices).size !== indices.length ||
      indices.some((i) => i < 0 || i >= prompt.selects.length)
    )
      return false;
    const chosen = [
      ...(prompt.selects_must || []),
      ...indices.map((i) => prompt.selects[i]),
    ];
    if (!chosen.length) return false;
    const options = this.sumWorths;
    if (prompt.select_max) {
      const low = chosen.map((card) => Math.min(...options(card))),
        high = chosen.map((card) => Math.max(...options(card)));
      return (
        high.reduce((a, b) => a + b, 0) >= prompt.amount &&
        low.reduce((a, b) => a + b, 0) - Math.min(...low) < prompt.amount
      );
    }
    if (indices.length < prompt.min || indices.length > prompt.max)
      return false;
    let sums = [0];
    for (const card of chosen)
      sums = [
        ...new Set(
          sums.flatMap((sum) => options(card).map((value) => sum + value)),
        ),
      ].filter((sum) => sum <= prompt.amount);
    return sums.includes(prompt.amount);
  }
  // Depth-first search for a valid SELECT_SUM choice (at most MAX_SUM_NODES nodes); cards `avoid` flags are skipped unless no
  // other way works.
  sumSelection(prompt, avoid = () => false) {
    let result = null,
      nodes = 0;
    // Tries each card in, then out, in list order; stops at the first valid set or after MAX_SUM_NODES nodes.
    const walk = (index, indices) => {
      if (result || ++nodes > MAX_SUM_NODES) return;
      if (this.sumValid(prompt, indices)) {
        result = indices;
        return;
      }
      if (
        index >= prompt.selects.length ||
        (!prompt.select_max && indices.length >= prompt.max)
      )
        return;
      if (!avoid(prompt.selects[index])) walk(index + 1, [...indices, index]);
      walk(index + 1, indices);
    };
    walk(0, []);
    // Nothing found: the cards it would rather keep are the only valid materials (Ritual 'or more', Nov 24), so search again
    // with them allowed instead of failing.
    if (!result) {
      const strict = avoid;
      avoid = () => false;
      nodes = 0;
      walk(0, []);
      avoid = strict;
    }
    /* the cards it would rather keep are the only valid materials (Ritual 'or more', Nov 24): use them instead of failing */ if (
      !result
    )
      throw Error("No valid material combination found");
    return result;
  }
  // Saves the replay recording and frees the core's duel handle.
  destroy() {
    void saveRecording(this);
    if (this.h) {
      this.core.destroyDuel(this.h);
      this.h = null;
    }
  }
}
