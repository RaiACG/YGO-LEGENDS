// Randomized cards reported on Discord #bugs-and-glitches, Dec 17 (see tools/test_randomizer_flags_dec17.py), in real
// duels on the engine (ocgcore + the generated Lua + data/randomizer/randomizer.lua). Each case also runs on the Lua of
// the last commit (git show HEAD:...), to show it reproduces the report there.
//  1. Sigma: a randomized negate could not answer a flip effect in the Damage Step. A Set Normal Trap "When your opponent
//     activates a card or effect: Negate the activation, and if you do, destroy that card" must be offered when Cyber
//     Jar, attacked face-down, activates its flip effect, and must stop it (Blue-Eyes survives).
//  2. Sigma: "Tribute 1 monster you control to gain LP based on its ATK or DEF, then target ...; its DEF becomes ..."
//     gained no LP. Mystik Wok whole (the cost and its own LP action) must gain it once, not twice.
//  3. smloader: a face-up randomized Continuous Trap "During your Standby Phase: You can ..." asks on Chain sometimes.
//   runtime/ai/node.exe tools/test_randomizer_flags_dec17.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {MobileDuel, M, R, I, B, L} from '../android/web/duel.js';
import {chainWindowAllowed} from '../android/web/duel-presentation.js';
import {OcgHintTiming as Timing} from '../android/web/vendor/package/dist/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WEB = path.join(ROOT, 'android', 'web');
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
const file = path.join(os.tmpdir(), `randomizer-flags-dec17-${process.pid}.json`);
execFileSync(path.join(ROOT, 'python', 'python.exe'), ['-B', path.join(ROOT, 'tools', 'test_randomizer_flags_dec17.py'), '--engine-cards', file], {stdio: 'inherit'});
const cards = readJson(file);
fs.rmSync(file, {force: true});
const byCase = Object.fromEntries(cards.map(g => [g.case, g.card]));

const meta = readJson(path.join(WEB, 'content.json'));
const all = [...meta.cards, ...(meta.tokenCards || [])];
const id = n => { const c = all.find(c => c.name === n); if (!c) throw new Error(n); return c.id; };
const NOW = fs.readFileSync(path.join(ROOT, 'data', 'randomizer', 'randomizer.lua'), 'utf8');
const OLD = execFileSync('git', ['show', 'HEAD:data/randomizer/randomizer.lua'], {cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28});
async function engineWith(lua) {
  const data = readJson(path.join(WEB, 'engine-data.json')), scripts = readJson(path.join(WEB, 'scripts.json'));
  scripts['randomizer.lua'] = lua;
  for (const {card, script} of cards) { data[card.id] = card.data; scripts[`c${card.id}.lua`] = script; }
  return new MobileDuel([...all, ...cards.map(g => g.card)]).init([data, scripts]);
}
const add = (code, o, loc, pos, seq = 0) => `Debug.AddCard(${code},${o},${o},${loc},${seq},${pos})\n`;
const field = body => {
  let t = 'Debug.ReloadFieldBegin(DUEL_MODE_MR1,1)\nDebug.SetPlayerInfo(0,8000,0,0)\nDebug.SetPlayerInfo(1,8000,0,0)\n' + body;
  for (let i = 0; i < 10; i++) t += add(id('Battle Ox'), 0, 'LOCATION_DECK', 'POS_FACEDOWN') + add(id('Battle Ox'), 1, 'LOCATION_DECK', 'POS_FACEDOWN');
  return t + 'Debug.ReloadFieldEnd()\n';
};
const fails = [];
const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) fails.push(what); };

// 1. Blue-Eyes attacks a face-down Cyber Jar; its flip effect activates in the Damage Step.
async function negateInDamageStep(lua) {
  const e = await engineWith(lua), trap = byCase.negate.id, BEWD = id('Blue-Eyes White Dragon'), JAR = id('Cyber Jar');
  // The attack flips Cyber Jar, so its effect activates in that attack's Damage Step (the client's phase stays at the
  // Battle Phase there: the core sends no new phase for the Damage Step).
  // Cyber Jar waits banished until our turn 3 (no Battle Phase on turn 1, and the opponent would Flip Summon it on turn 2).
  const later = `do local g=Effect.GlobalEffect() g:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) g:SetCode(EVENT_PHASE_START|PHASE_STANDBY)
g:SetOperation(function() if Duel.GetTurnCount()~=3 then return end
 local jar=Duel.GetFirstMatchingCard(function(c) return c:IsCode(${JAR}) end,1,LOCATION_REMOVED,0,nil)
 if jar then Duel.MoveToField(jar,1,1,LOCATION_MZONE,POS_FACEDOWN_DEFENSE,true) end end) Duel.RegisterEffect(g,0) end\n`;
  e.start([], [], 8000, 8000, 0, 314159, [], [], field(add(BEWD, 0, 'LOCATION_MZONE', 'POS_FACEUP_ATTACK') + add(trap, 0, 'LOCATION_SZONE', 'POS_FACEDOWN')
    + add(JAR, 1, 'LOCATION_REMOVED', 'POS_FACEUP') + later), 0);
  e.core.startDuel(e.h); e.advance();
  let attacked = false, offered = false, jarChain = false, damageStep = false;
  for (let i = 0; i < 300 && e.pending && !e.finished; i++) {
    const m = e.pending;
    if (m.player !== 0) { e.respond(e.auto()); continue; }
    if (m.type === M.SELECT_IDLECMD) { if (attacked) break; e.respond({type: R.SELECT_IDLECMD, action: m.to_bp ? I.TO_BP : I.TO_EP, index: null}); continue; }
    if (m.type === M.SELECT_BATTLECMD) {
      const a = (m.attacks || m.attackable || []).findIndex(c => c.code === BEWD);
      if (!attacked && a >= 0) { attacked = true; e.respond({type: R.SELECT_BATTLECMD, action: B.SELECT_BATTLE, index: a}); }
      else e.respond({type: R.SELECT_BATTLECMD, action: m.to_m2 ? B.TO_M2 : B.TO_EP, index: null});
      continue;
    }
    if (m.type === M.SELECT_CHAIN) {
      if ((e.activeChain || []).some(l => l.code === JAR)) jarChain = true;
      const k = m.selects.findIndex(c => c.code === trap);
      if (k >= 0 && jarChain) { offered = true; damageStep = attacked && (Number(e.phase) & 0xf8) !== 0; }
      e.respond({type: R.SELECT_CHAIN, index: k >= 0 && jarChain ? k : null});
      continue;
    }
    if (m.type === M.SELECT_CARD && attacked) { const j = m.selects.findIndex(c => c.code === JAR); if (j >= 0) { e.respond({type: R.SELECT_CARD, indicies: [j]}); continue; } }
    e.respond(e.auto());
  }
  const bewd = e.query(0, L.MZONE).some(c => c?.code === BEWD), errors = [...(e.errors || [])];
  e.destroy?.();
  return {attacked, offered: offered && damageStep, bewd, errors};
}

// 2. A Quick-Play from the hand with two Battle Ox (1700 ATK / 1000 DEF) on the field: one is Tributed, the other targeted.
async function tributeLp(lua, card) {
  const e = await engineWith(lua), OX = id('Battle Ox');
  e.start([], [], 8000, 8000, 0, 271828, [], [], field(add(OX, 0, 'LOCATION_MZONE', 'POS_FACEUP_ATTACK', 0) + add(OX, 0, 'LOCATION_MZONE', 'POS_FACEUP_ATTACK', 1)
    + add(card.id, 0, 'LOCATION_HAND', 'POS_FACEDOWN')), 0);
  e.core.startDuel(e.h); e.advance();
  let used = false;
  for (let i = 0; i < 200 && e.pending && !e.finished; i++) {
    const m = e.pending;
    if (m.player !== 0) { e.respond(e.auto()); continue; }
    if (m.type === M.SELECT_IDLECMD) {
      if (used) break;
      const k = m.activates.findIndex(c => c.code === card.id);
      if (k < 0) break;
      used = true; e.respond({type: R.SELECT_IDLECMD, action: I.SELECT_ACTIVATE, index: k}); continue;
    }
    if (m.type === M.SELECT_CHAIN) { e.respond({type: R.SELECT_CHAIN, index: null}); continue; }
    e.respond(e.auto());
  }
  const life = e.lp[0];
  const errors = [...(e.errors || [])];
  e.destroy?.();
  return {used, lp: life, errors};
}

for (const [label, lua] of [['now', NOW], ['HEAD', OLD]]) {
  const n = await negateInDamageStep(lua);
  console.log(`${label}: negate trap: attacked ${n.attacked}, offered against Cyber Jar ${n.offered}, Blue-Eyes survives ${n.bewd}`);
  if (label === 'now') {
    check(n.attacked && n.offered, 'report 1: the negate is offered against a flip effect in the Damage Step');
    check(n.bewd, 'report 1: Cyber Jar\'s effect is negated (Blue-Eyes survives)');
    check(!n.errors.length, `report 1: no Lua errors ${n.errors.slice(0, 2).join(' | ')}`);
  } else check(n.attacked && !n.offered, 'report 1 reproduces on HEAD: not offered in the Damage Step');

  const march = await tributeLp(lua, byCase.march), wok = await tributeLp(lua, byCase.wok);
  console.log(`${label}: march LP ${march.lp} (used ${march.used}), Mystik Wok LP ${wok.lp} (used ${wok.used})`);
  if (label === 'now') {
    check(march.used && [9700, 9000].includes(march.lp), `report 2: the Tribute's LP is gained (${march.lp})`);
    check(wok.used && [9700, 9000].includes(wok.lp), `Mystik Wok whole gains it once (${wok.lp})`);
    check(!march.errors.length && !wok.errors.length, `report 2: no Lua errors ${[...march.errors, ...wok.errors].slice(0, 2).join(' | ')}`);
  } else check(march.used && march.lp === 8000, `report 2 reproduces on HEAD: no LP gained (${march.lp})`);
}

// 3. Chain sometimes and a face-up randomized Continuous Trap with a Standby Phase effect.
const frozen = {name: 'Frozen Soul', data: {type: 0x20004}, desc: 'During your Standby Phase: You can activate this effect; you can destroy 1 face-up monster your opponent controls, and if you do, inflict damage to your opponent equal to its ATK.'};
const ctx = {turnPlayer: 0, phase: 2, card: code => code === 1 ? frozen : undefined, script: () => ''};
const win = position => ({type: M.SELECT_CHAIN, player: 0, spe_count: 1, forced: false, hint_timing: Timing.STANDBY_PHASE, hint_timing_other: 0,
  selects: [{code: 1, controller: 0, location: L.SZONE, sequence: 0, position, description: '1', client_mode: 0}]});
check(chainWindowAllowed(win(1), 'sometimes', [], ctx) === true, 'report 3: Chain sometimes asks for the face-up Continuous Trap in its Standby Phase');
check(chainWindowAllowed(win(1), 'never', [], ctx) === false, 'report 3: No chain still skips it');
check(chainWindowAllowed({...win(1), hint_timing: Timing.END_PHASE}, 'sometimes', [], {...ctx, phase: 0x200}) === false, 'report 3: not in another phase');
check(chainWindowAllowed(win(10), 'sometimes', [], ctx) === false, 'report 3: a Set copy keeps the Continuous Trap rule');

for (const f of fails) console.log('FAIL', f);
if (fails.length) process.exit(1);
console.log('PASS randomized-card flags Dec 17 in the engine');
process.exit(0);
