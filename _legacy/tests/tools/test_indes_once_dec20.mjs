// Once per turn, not destroyed (Lunabell and Farn Magi on Discord, Dec 15-16; user, Dec 19 #52: "yes").
//   1. Card block self_indes_once: the first Dark Hole of the turn leaves the card on the field, the second destroys it;
//      "battle" only does not stop Dark Hole.
//   2. Card block own_indes_once ("each monster you control"): each monster survives the first Dark Hole on its own.
//   3. Relic block indestructible_once (mod_relic_blocks.py): the same for the relic owner's monsters; the text.
//   runtime/ai/node.exe tools/tests/test_indes_once_dec20.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {execFileSync} from 'node:child_process';
import {MobileDuel} from '../../android/web/duel.js';
import {M,R,I,L} from '../../android/web/engine.js';
import {testDuelSetup} from '../../android/web/mod-test-duel.js';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),WEB=path.join(ROOT,'android/web');
const readJson=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const content=readJson(path.join(WEB,'content.json'));const cards=[...content.cards,...(content.tokenCards||[])];
const data=readJson(path.join(WEB,'engine-data.json'));const scripts=readJson(path.join(WEB,'scripts.json'));
scripts['randomizer.lua']=fs.readFileSync(path.join(ROOT,'data/randomizer/randomizer.lua'),'utf8');
const official={...scripts};
const DMOC=40737112,DARK_HOLE=53129443,CELTIC=91152256,KURIBOH=40640057,ELF=15025844,FILL=Array(10).fill(CELTIC);
const block=(slot,acts)=>`if not Randomizer then Duel.LoadScript("randomizer.lua") end\nlocal s,id=GetID()\ns.rand={slot="${slot}",frame="",effects={{conds={},costs={},acts={${acts}},limits={},others={}}}}\nfunction s.initial_effect(c) Randomizer.BuildReal(c,s,id) end\n`;

async function duel(own,you,extraLua,play){
 scripts[`c${DMOC}.lua`]=own??official[`c${DMOC}.lua`];
 const s=testDuelSetup({you:{deck:FILL,deck_mode:'only',...you},opponent:{deck:FILL,deck_mode:'only'}},cards,7);
 const e=await new MobileDuel(cards).init([data,scripts]);
 let state=e.start(s.you.deck.main,s.opponent.deck.main,8000,8000,0,7,s.you.deck.extra,s.opponent.deck.extra,s.lua+(extraLua?'\n'+extraLua:''),0);e.replayRecord=null;
 const idle=()=>e.pending?.type===M.SELECT_IDLECMD&&e.pending.player===0;
 const pick=()=>{const m=e.pending;if(m?.type===M.SELECT_CHAIN&&!m.forced)return {type:R.SELECT_CHAIN,index:null};return e.auto()};
 const run=()=>{for(let i=0;i<400&&!state.finished&&!idle();i++)state=e.respond(pick())};run();
 const t={count:(loc,id)=>e.query(0,loc).filter(c=>c&&c.code===id).length,
  act:id=>{const at=(e.pending?.activates||[]).findIndex(c=>c.code===id);assert.ok(at>=0,`${id} can be activated`);state=e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_ACTIVATE,index:at});run()}};
 const out=await play(t);e.destroy();
 assert.deepEqual(e.errors.map(String).filter(x=>!/^\d+$/.test(x)),[],'no Lua error');
 return out;
}
const twice=t=>{t.act(DARK_HOLE);const first=t.count(L.MZONE,DMOC);t.act(DARK_HOLE);return {first,second:t.count(L.MZONE,DMOC)}};

// 1. On this card.
assert.deepEqual(await duel(block('m_main','{k="self_indes_once"}'),{monsters:[DMOC],hand:[DARK_HOLE,DARK_HOLE]},'',twice),{first:1,second:0},'self_indes_once: once per turn');
assert.deepEqual(await duel(block('m_main','{k="self_indes_once",by="battle"}'),{monsters:[DMOC],hand:[DARK_HOLE,DARK_HOLE]},'',t=>{t.act(DARK_HOLE);return t.count(L.MZONE,DMOC)}),0,'by battle only: Dark Hole destroys it');
assert.deepEqual(await duel(null,{monsters:[DMOC],hand:[DARK_HOLE,DARK_HOLE]},'',t=>{t.act(DARK_HOLE);return t.count(L.MZONE,DMOC)}),0,'without the block it is destroyed');

// 2. Each monster you control.
assert.deepEqual(await duel(block('m_main','{k="own_indes_once",kind="monster"}'),{monsters:[DMOC,KURIBOH,ELF],hand:[DARK_HOLE,DARK_HOLE]},'',t=>{
 t.act(DARK_HOLE);const first=[t.count(L.MZONE,DMOC),t.count(L.MZONE,KURIBOH),t.count(L.MZONE,ELF)];t.act(DARK_HOLE);
 return {first,second:[t.count(L.MZONE,DMOC),t.count(L.MZONE,KURIBOH),t.count(L.MZONE,ELF)]}}),{first:[1,1,1],second:[0,0,0]},'own_indes_once: each monster once');

// 3. The relic block.
const PY=`
import json, mod_relic_blocks as m
b=[{'do':[{'k':'indestructible_once','monster':'any','indes':'both'}]}]
m.check(b);print(json.dumps(dict(text=m.text(b),lua=m.lua(b),battle=m.text([{'do':[{'k':'indestructible_once','monster':'set:Gadget','indes':'battle'}]}]))))`;
const relic=JSON.parse(execFileSync(path.join(ROOT,'python/python.exe'),['-B','-c',PY],{cwd:ROOT,encoding:'utf8'}).trim().split('\n').pop());
assert.equal(relic.text,'Once per turn, each monster you control cannot be destroyed by battle or card effects.');
assert.equal(relic.battle,'Once per turn, each "Gadget" monster you control cannot be destroyed by battle.');
assert.deepEqual(await duel(null,{monsters:[DMOC],hand:[DARK_HOLE,DARK_HOLE]},relic.lua,twice),{first:1,second:0},'relic: once per turn for each monster');

// 4. The card text the game writes.
const TXT=`
import randomizer as r
card={'slot':'m_main','name':'X'}
print(r._fmt(r.AURAS['self_indes_once']['text'],{'k':'self_indes_once'},card))
print(r._fmt(r.AURAS['own_indes_once']['text'],{'k':'own_indes_once','by':'battle','race':'Dragon'},card))`;
const lines=execFileSync(path.join(ROOT,'python/python.exe'),['-B','-c',TXT],{cwd:ROOT,encoding:'utf8'}).trim().split(/\r?\n/).slice(-2);
assert.deepEqual(lines,['Once per turn, this card cannot be destroyed by battle or card effects.','Once per turn, each Dragon monster you control cannot be destroyed by battle.']);
console.log('PASS once per turn, not destroyed (Discord Dec 19 #52)');
