// Choose from the Deck too, and "up to" (Polaris Fudo and Farn Magi on Discord, Dec 19 #56/57: "expand a lot of the
// variables in the blocks that already allow you to choose from the field or graveyard or hand, to also allow you to
// select from the deck").
//   1. Lua: Special Summon from "Deck or GY" took only the hand before; move_select from the Deck to the GY or the hand
//      ("up to"); search from the banished cards.
//   2. Text: the block's own count, "up to" and zone write the card text, and a filter that repeats them loses them.
//   runtime/ai/node.exe tools/tests/test_deck_zones_dec20.mjs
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
const POT=55144522,CELTIC=91152256,KURIBOH=40640057,ELF=15025844;
const spell=acts=>`if not Randomizer then Duel.LoadScript("randomizer.lua") end\nlocal s,id=GetID()\ns.rand={slot="s_normal",frame="",effects={{conds={},costs={},acts={${acts}},limits={},others={}}}}\nfunction s.initial_effect(c) Randomizer.BuildReal(c,s,id) end\n`;

async function duel(acts,you){
 scripts[`c${POT}.lua`]=spell(acts);
 const s=testDuelSetup({you:{deck_mode:'only',...you,hand:[POT,...(you.hand||[])]},opponent:{deck:Array(10).fill(CELTIC),deck_mode:'only'}},cards,7);
 const e=await new MobileDuel(cards).init([data,scripts]);
 let state=e.start(s.you.deck.main,s.opponent.deck.main,8000,8000,0,7,s.you.deck.extra,s.opponent.deck.extra,s.lua,0);e.replayRecord=null;
 const idle=()=>e.pending?.type===M.SELECT_IDLECMD&&e.pending.player===0;
 const pick=()=>{const m=e.pending;if(m?.type===M.SELECT_CHAIN&&!m.forced)return {type:R.SELECT_CHAIN,index:null};return e.auto()};
 const run=()=>{for(let i=0;i<400&&!state.finished&&!idle();i++)state=e.respond(pick())};run();
 const count=(loc,id)=>e.query(0,loc).filter(c=>c&&c.code===id).length;
 const before={hand:count(L.HAND,KURIBOH),deck:count(L.DECK,KURIBOH)};
 const at=(e.pending?.activates||[]).findIndex(c=>c.code===POT);
 const can=at>=0;
 if(can){state=e.respond({type:R.SELECT_IDLECMD,action:I.SELECT_ACTIVATE,index:at});run()}
 const out={before,can,field:count(L.MZONE,KURIBOH),gy:count(L.GRAVE,KURIBOH),hand:count(L.HAND,KURIBOH),deck:count(L.DECK,KURIBOH),banished:count(L.REMOVED,KURIBOH)};
 e.destroy();
 assert.deepEqual(e.errors.map(String).filter(x=>!/^\d+$/.test(x)),[],'no Lua error');
 return out;
}

// 1. Lua.
const fill=Array(6).fill(ELF);
let r=await duel(`{k="ss_filtered",zone="deck_gy",codes={${KURIBOH}},names={"Kuriboh"}}`,{gy:[KURIBOH],deck:fill});
assert.equal(r.can,true,'Special Summon from the Deck or GY: activatable with Kuriboh in the GY');assert.equal(r.field,1,'Kuriboh Summoned from the GY');
r=await duel(`{k="ss_filtered",zone="hand_gy",codes={${KURIBOH}},names={"Kuriboh"}}`,{gy:[KURIBOH],deck:fill});
assert.equal(r.field,1,'Special Summon from the hand or GY');
r=await duel(`{k="move_select",side="you",zone="deck",to="grave",n=2,codes={${KURIBOH}},names={"Kuriboh"}}`,{deck:[KURIBOH,KURIBOH,KURIBOH,...fill]});
assert.deepEqual([r.gy,r.deck],[2,1],'send 2 Kuriboh from the Deck to the GY');
const big=Array(30).fill(ELF);
r=await duel(`{k="move_select",side="you",zone="deck",to="hand",n=3,up_to=true,codes={${KURIBOH}},names={"Kuriboh"}}`,{deck:[KURIBOH,KURIBOH,...big]});
assert.ok(r.before.deck>=1&&r.before.deck<3,'fewer Kuriboh in the Deck than the block\'s 3');
assert.equal(r.can,true,'up to 3: can be activated with fewer');assert.ok(r.hand>r.before.hand&&r.deck<r.before.deck,'Kuriboh added from the Deck');
r=await duel(`{k="search_sel",zone="banished",n=1,codes={${KURIBOH}},names={"Kuriboh"}}`,{banished:[KURIBOH],deck:fill});
assert.deepEqual([r.hand,r.banished],[1,0],'add Kuriboh from the banished cards');
r=await duel(`{k="search_named",zone="deck",n=3,up_to=true,codes={${KURIBOH}},names={"Kuriboh"}}`,{deck:[KURIBOH,KURIBOH,...big]});
assert.equal(r.can,true,'search up to 3 with fewer in the Deck');assert.ok(r.hand>r.before.hand,'searched');

// 2. The card text the game writes.
const TXT=String.raw`
import randomizer as r
c={'slot':'s_normal','name':'X'}
for p in [{'k':'search_named','zone':'deck','n':1,'names':['Blue-Eyes White Dragon']},
 {'k':'search_named','zone':'deck_gy','n':2,'up_to':True,'names':['Blue-Eyes White Dragon']},
 {'k':'ss_filtered','zone':'gy','names':['Dark Magician'],'filter':'1 "Dark Magician" from your hand or Deck'},
 {'k':'search_sel','zone':'deck','kind':'monster','n':1,'filter':'1 Ritual Monster from your Deck'},
 {'k':'move_select','side':'you','zone':'deck','to':'grave','n':1,'race':'Dragon'},
 {'k':'move_select','side':'you','zone':'deck_gy','to':'hand','n':2,'up_to':True,'kind':'spell'}]:
 print(r._act_text(p,c))`;
const lines=execFileSync(path.join(ROOT,'python/python.exe'),['-B','-c',TXT],{cwd:ROOT,encoding:'utf8'}).trim().split(/\r?\n/).slice(-6);
assert.deepEqual(lines,['add 1 "Blue-Eyes White Dragon" from your Deck to your hand','add up to 2 "Blue-Eyes White Dragon" from your Deck or GY to your hand',
 'Special Summon 1 "Dark Magician" from your GY','add 1 Ritual Monster from your Deck to your hand','send 1 Dragon monster from your Deck to the GY',
 'add up to 2 Spell Cards from your Deck or GY to your hand']);
console.log('PASS choose from the Deck, "up to" and the zone in the text (Discord Dec 19 #56/57)');
