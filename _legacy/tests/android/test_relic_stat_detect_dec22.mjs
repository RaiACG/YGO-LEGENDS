// Relics that change monster stats are worked out from their own Lua (user, 2026-12-22: "make the game work out by itself
// which relics change monster stats ... including relics from players' mods, with no hand-written list per relic").
//  1. relic_stats.py's reading of every game relic matches what the core applies: each relic alone in a duel, sample
//     monsters on the field, the core's tagged amounts (engine.js relicStats) against the detected entries.
//  2. The deck builder (feedback-ui.js deckStats) counts relics its own chain leaves out and marks "varies" stats; the
//     relics it already counted keep their numbers. Prints which relics count now that did not before.
//  3. Mod relics: one that boosts ATK, one with a condition, a blocks relic, and Lua a mod adds to a game relic, read by
//     mod_hooks.relic_ui as a mod load does; the deck builder and the duel's breakdown show them.
// Run with runtime/ai/node.exe (Node 14 lacks ??=).
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const web=new URL('./web/',import.meta.url),root=new URL('../',import.meta.url);
const read=f=>JSON.parse(fs.readFileSync(new URL(f,web),'utf8').replace(/^\uFEFF/,''));
const content=read('content.json'),data=read('engine-data.json'),scripts=read('scripts.json');
const {DuelEngine}=await import(new URL('engine.js',web));
const {mergeStatSources,activeEffectsMarkup}=await import(new URL('active-effects.js',web));
const {relicWhen,relicStatTotals}=await import(new URL('relic-stat-effects.js',web));
const {deckStats,deckCardMarkup,handTunedKinds,monsterTypes,attributes}=await import(new URL('feedback-ui.js',web));
const {relicTableKinds}=await import(new URL('smart_policy.js',web));
const pyexe=fileURLToPath(new URL('python/python.exe',root)),python=fs.existsSync(pyexe)?pyexe:'python';
const py=code=>JSON.parse(execFileSync(python,['-B','-c',code],{cwd:fileURLToPath(root),encoding:'utf8',maxBuffer:1<<28}));

// Every game relic's detected entries are in content.json (tools/build_android.py).
const fresh=py(`import sys,json;sys.path.insert(0,'.');import relic_stats;print(json.dumps(relic_stats.builtin()))`);
const shipped=Object.fromEntries(Object.entries(content.artifactInfo).filter(([,v])=>v.stats).map(([k,v])=>[k,v.stats]));
assert.deepEqual(shipped,fresh,'content.json artifactInfo.stats is what relic_stats.py reads now (rebuild content.json)');
const detectedKeys=Object.keys(fresh);
assert.ok(detectedKeys.length>=140,'most stat relics are found: '+detectedKeys.length);
for(const k of ['gaia_plate','insect_swarm','fusion_gate','sun_gods_ascension','grandmasters_scroll','solo','kindred_bond'])assert.ok(fresh[k],k+' is detected');
for(const k of ['magic_mirror','loyalty'])assert.ok(!fresh[k],k+' changes no stats of its own');

// A card as relic-stat-effects.js sees it.
const ATTR=Object.fromEntries(Object.entries(attributes).map(([b,n])=>[n,Number(b)]));
const ctxOf=c=>({race:m=>monsterTypes.some((x,i)=>Math.floor(m/2**i)%2===1&&c.race===x),attr:m=>!!(m&(ATTR[c.attribute]||0)),type:c.data.type,level:c.level,code:c.id,
 set:x=>(c.data.setcodes||[]).some(y=>(y&0xfff)===(x&0xfff)&&(y&x&0xf000)===(x&0xf000))});
const monsters=content.cards.filter(c=>c.data?.type&1&&!(c.data.type&0x4000)&&c.atk>=0&&c.defense>=0&&c.level>0&&c.level<=12);

// 1. Detected amounts against the core, for every relic whose entries are all fixed.
const fixed=detectedKeys.filter(k=>fresh[k].every(e=>!e.varies&&e.side!=='opp'&&e.stat!=='level'));
const relicScripts=py(`import sys,json;sys.path.insert(0,'.');import passives
print(json.dumps({k:passives.script({'artifacts':[k],'curses':[],'loop':0,'round':1,'character':0,'lp':8000,'challenge_level':0},telemetry=False) for k in json.loads(sys.argv[1])}))`.replace('sys.argv[1]',JSON.stringify(JSON.stringify(fixed))));
const cardsFull=[...content.cards,...(content.tokenCards||[])];
let engineChecks=0;const engineMismatch=[];
for(const key of fixed){
 const entries=fresh[key],yes=monsters.filter(c=>entries.some(e=>relicWhen(e.when,ctxOf(c))===true)),no=monsters.filter(c=>entries.every(e=>relicWhen(e.when,ctxOf(c))===false));
 const pick=[...yes.filter((_,i)=>i%Math.max(1,Math.floor(yes.length/3))===0).slice(0,3),...no.slice(0,2)];
 const duel=await new DuelEngine(cardsFull).init([data,scripts]);const deck=Array(40).fill(89631139);
 duel.start(deck,deck,8000,8000,5,7,[],[],relicScripts[key],5,null,null);
 duel.core.loadScript(duel.h,'setup.lua',pick.map((c,i)=>`Debug.AddCard(${c.id},0,0,LOCATION_MZONE,${i},POS_FACEUP_ATTACK)`).join(' '));
 pick.forEach((c,i)=>{
  const row=duel.relicStats(0,i).find(r=>r.key===key)||{atk:0,def:0},want=relicStatTotals(entries,ctxOf(c));
  const got={atk:row.atk||0,def:row.def||0},exp={atk:want.atk,def:want.def};
  if(want.setAtk!=null||want.finalAtk!=null||want.setDef!=null||want.finalDef!=null)return;
  engineChecks++;if(got.atk!==exp.atk||got.def!==exp.def)engineMismatch.push(`${key} on ${c.name}: core ${JSON.stringify(got)}, read ${JSON.stringify(exp)}`);
 });
 duel.destroy();
}
assert.deepEqual(engineMismatch,[],'the Lua reading matches the core');
console.log(`1. ${fixed.length} relics with fixed stat changes: the reading matches the core on ${engineChecks} monsters`);

// 2. The deck builder, old (no detected stats) against new, for each detected relic on every sample monster.
const plain=Object.fromEntries(Object.entries(content.artifactInfo).map(([k,v])=>{const {stats,...rest}=v;return [k,rest]}));
const sample=monsters.filter((_,i)=>i%7===0);
const newlyCounted=[],nowVaries=[];
for(const key of detectedKeys){
 const run={artifacts:[key],pool:sample.map(c=>c.id),challenge_level:0,card_mods:{}};
 let changed=0,varies=0;
 sample.forEach((c,i)=>{const before=deckStats(c,run,i,plain),after=deckStats(c,run,i,content.artifactInfo);if(before[0]!==after[0]||before[1]!==after[1])changed++;if(after.varies)varies++;
  // A relic the chain counts keeps exactly its numbers, except fixed-amount ones, now read from their Lua (the chain gave
  // Dark Magician Knight and Dark Sage only part of Magician Staff's and Immortal Dark Magic's boosts).
  if(handTunedKinds().has(content.artifactInfo[key].effect)&&!(['mage','immortal_dark_magic'].includes(key)&&/Dark (Magician|Sage)/.test(c.name)))assert.deepEqual([...after],[...before],key+' keeps its hand-tuned numbers on '+c.name)});
 if(changed)newlyCounted.push(`${key} (${content.artifacts[key]?.[0]}): ${changed}/${sample.length} sample monsters`);
 if(varies)nowVaries.push(`${key} (${content.artifacts[key]?.[0]})`);
}
// Fusion Gate: Fusion Monsters +500 ATK, which the deck builder left out before.
{const fusion=monsters.find(c=>c.data.type&0x40),run={artifacts:['fusion_gate'],pool:[fusion.id],challenge_level:0,card_mods:{}};
 assert.equal(deckStats(fusion,run,0,content.artifactInfo)[0],deckStats(fusion,run,0,plain)[0]+500,'Fusion Gate counts in the deck builder');
 const markup=deckCardMarkup(`<button class="cardbtn"></button>`,fusion,run,0,content.artifactInfo);assert.match(markup,new RegExp(`>${fusion.atk+500}&nbsp;/ ${fusion.defense}<`));}
// Kindred Bond (+ per same-Type monster on the field) only the Duel can count: shown as varies, the number unchanged.
{const m=monsters[0],run={artifacts:['kindred_bond'],pool:[m.id],challenge_level:0,card_mods:{}},s=deckStats(m,run,0,content.artifactInfo);
 assert.deepEqual([...s],[...deckStats(m,run,0,plain)]);assert.deepEqual(s.varies,[true,true]);
 assert.match(deckCardMarkup(`<button class="cardbtn"></button>`,m,run,0,content.artifactInfo),/\*&nbsp;\/ \d+\*</);}
// Magician Staff: Dark Magician Knight (a Warrior "Dark Magician") gets both bonuses, as in the Duel.
{const m=content.cards.find(c=>c.name==='Dark Magician Knight'),run={artifacts:['mage'],pool:[m.id],challenge_level:0,card_mods:{}};
 assert.equal(deckStats(m,run,0,content.artifactInfo)[0],m.atk+600);assert.equal(deckStats(m,run,0,plain)[0],m.atk+300,'the chain alone gave 300')}
// Overcharge (Thunder only): no mark on a monster of another Type.
{const m=monsters.find(c=>c.race==='Dragon'),run={artifacts:['overcharge'],pool:[m.id],challenge_level:0,card_mods:{}};assert.equal(deckStats(m,run,0,content.artifactInfo).varies,undefined)}
console.log(`2. Deck builder: relics counted now that were not before (${newlyCounted.length}):\n   ${newlyCounted.join('\n   ')}`);
console.log(`   Relics whose effect only the Duel can tell, marked * (${nowVaries.length}): ${nowVaries.join(', ')}`);

// 3. Mod relics, read as a mod load reads them (mod_hooks.relic_ui).
const HARPIE=76812113,BLUE_EYES=89631139;
const modSetup=`import sys,json;sys.path.insert(0,'.')
import content,mod_hooks,mod_relic_blocks,passives
def add(key,name,code):
    content.ART_INFO[key]={'effect':'mod_lua','amount':0,'filter':'','tag':'offense','art':key+'.png'}
    content.ARTIFACTS[key]=(name,90,name)
    mod_hooks.RELIC_LUA[key]=code
    mod_hooks.MOD_RELICS[key]={}
# A plain boost: Harpie monsters +400 ATK (the Atium case).
add('crew_banner','Crew Banner','''local e=Effect.GlobalEffect()
e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_UPDATE_ATTACK) e:SetTargetRange(LOCATION_MZONE,0)
e:SetTarget(function(e,c) return c:IsSetCard(0x64) and c:IsFaceup() end) e:SetValue(400)
Duel.RegisterEffect(e,0)
local d=e:Clone() d:SetCode(EFFECT_UPDATE_DEFENSE) d:SetValue(-100) Duel.RegisterEffect(d,0)''')
# A condition: WIND monsters +700 ATK while your LP is lower than your opponent's.
add('last_gust','Last Gust','''local e=Effect.GlobalEffect()
e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_UPDATE_ATTACK) e:SetTargetRange(LOCATION_MZONE,0)
e:SetCondition(function() return Duel.GetLP(0)<Duel.GetLP(1) end)
e:SetTarget(function(e,c) return c:IsAttribute(ATTRIBUTE_WIND) end) e:SetValue(700)
Duel.RegisterEffect(e,0)''')
# Mod Maker blocks: every Dragon +300 DEF.
add('scale_ward','Scale Ward',mod_relic_blocks.lua([{'when':{'k':'always'},'do':[{'k':'boost_def','monster':'Dragon','n':300}]}]))
# Lua a mod adds to a game relic (Gaia Plate, +1500 DEF): +200 ATK to Level 4 or lower.
mod_hooks.CHANGED_RELICS.add('gaia_plate')
mod_hooks.EXTRA_RELIC_LUA['gaia_plate']='''local e=Effect.GlobalEffect()
e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_UPDATE_ATTACK) e:SetTargetRange(LOCATION_MZONE,0)
e:SetTarget(function(e,c) return c:IsLevelBelow(4) end) e:SetValue(200) Duel.RegisterEffect(e,0)'''
`;
const ui=py(modSetup+`a,i=mod_hooks.relic_ui()
print(json.dumps(dict(info=i,script=passives.script({'artifacts':['crew_banner','last_gust','scale_ward','gaia_plate','fusion_gate'],'curses':[],'loop':0,'round':1,'character':0,'lp':8000,'challenge_level':0},telemetry=False))))`);
assert.deepEqual(ui.info.crew_banner.stats,[{stat:'atk',op:'add',side:'own',value:400,when:['set',0x64]},{stat:'def',op:'add',side:'own',value:-100,when:['set',0x64]}]);
assert.deepEqual(ui.info.last_gust.stats,[{stat:'atk',op:'add',side:'own',value:700,when:['attr',8],varies:true}],'the LP condition: varies, only on WIND');
assert.ok(ui.info.scale_ward.stats?.some(e=>e.stat==='def'&&e.value===300),'the blocks relic: '+JSON.stringify(ui.info.scale_ward.stats));
assert.deepEqual(ui.info.gaia_plate.modStats,[{stat:'atk',op:'add',side:'own',value:200,when:['lvl<=',4]}],'a game relic keeps its own numbers; the mod\'s code is extra');
const info={...content.artifactInfo};for(const [k,v] of Object.entries(ui.info))info[k]={...(info[k]||{}),...v};
const card=id=>content.cards.find(c=>c.id===id),harpie=card(HARPIE),blue=card(BLUE_EYES);
const runOf=keys=>({artifacts:keys,pool:[HARPIE,BLUE_EYES],challenge_level:0,card_mods:{}});
assert.deepEqual([...deckStats(harpie,runOf(['crew_banner']),0,info)],[harpie.atk+400,harpie.defense-100],'Crew Banner in the deck builder');
assert.deepEqual([...deckStats(blue,runOf(['crew_banner']),1,info)],[blue.atk,blue.defense],'no Crew Banner on Blue-Eyes');
const gust=deckStats(harpie,runOf(['last_gust']),0,info);assert.deepEqual([...gust],[harpie.atk,harpie.defense]);assert.deepEqual(gust.varies,[true,false],'Harpie Lady (WIND): Last Gust varies');
assert.equal(deckStats(blue,runOf(['last_gust']),1,info).varies,undefined,'Blue-Eyes (LIGHT) is never reached');
assert.deepEqual([...deckStats(blue,runOf(['scale_ward']),1,info)],[blue.atk,blue.defense+300],'the blocks relic on a Dragon');
assert.deepEqual([...deckStats(harpie,runOf(['gaia_plate']),0,info)],[harpie.atk+200,harpie.defense+1500],'Gaia Plate +1500 DEF and the mod\'s +200 ATK');
assert.deepEqual([...deckStats(blue,runOf(['gaia_plate']),1,info)],[blue.atk,blue.defense+1500]);
// The duel: the core credits each relic under its own key, the game's included, and the window's rows replace the table's.
{
 const duel=await new DuelEngine(cardsFull).init([data,scripts]);const deck=Array(40).fill(BLUE_EYES);
 const fusion=monsters.find(c=>c.data.type&0x40&&c.attribute==='WIND')||monsters.find(c=>c.data.type&0x40);
 duel.start(deck,deck,4000,8000,5,7,[],[],ui.script,5,null,null);
 duel.core.loadScript(duel.h,'setup.lua',`Debug.AddCard(${HARPIE},0,0,LOCATION_MZONE,0,POS_FACEUP_ATTACK) Debug.AddCard(${BLUE_EYES},0,0,LOCATION_MZONE,1,POS_FACEUP_ATTACK) Debug.AddCard(${fusion.id},0,0,LOCATION_MZONE,2,POS_FACEUP_ATTACK)`);
 duel.lp=[4000,8000];
 const byKey=rows=>Object.fromEntries(rows.map(({key,...r})=>[key,r]));
 assert.deepEqual(byKey(duel.relicStats(0,0)),{crew_banner:{atk:400,def:-100},last_gust:{atk:700,def:0},gaia_plate:{atk:200,def:1500}},'Harpie Lady: LP 4000 < 8000, so Last Gust applies');
 assert.deepEqual(byKey(duel.relicStats(0,1)),{scale_ward:{atk:0,def:300},gaia_plate:{atk:0,def:1500}},'Blue-Eyes');
 const f=byKey(duel.relicStats(0,2));assert.equal(f.fusion_gate?.atk,500,'Fusion Gate, a game relic no table credited in the window: '+JSON.stringify(f));
 const mz=duel.query(0,4);assert.equal(mz[0].attack,harpie.atk+400+700+200);
 // What the window draws: the table's Gaia Plate row (+1500 DEF) is replaced by the core's (+200 ATK +1500 DEF), not added.
 const rows=mergeStatSources([{key:'gaia_plate',atk:0,def:1500}],duel.relicStats(0,0),{replace:true});
 assert.deepEqual(rows.find(r=>r.key==='gaia_plate'),{key:'gaia_plate',atk:200,def:1500});
 assert.equal(rows.reduce((n,r)=>n+r.atk,0),mz[0].attack-harpie.atk,'the rows explain the whole ATK change');
 assert.match(activeEffectsMarkup(rows.map(x=>({kind:'relic',src:x.key+'.png',name:x.key,...x})),s=>s),/crew_banner.*\+400 ATK −100 DEF/);
 // The hand's "On the field" forecast: relics the duel table counts are left to it (relicTableKinds), others come from the core.
 assert.ok(relicTableKinds().has('fused_gaia_plate')&&relicTableKinds().has('atk')&&!relicTableKinds().has('mod_lua')&&!relicTableKinds().has('fused_fusion_gate'));
 duel.destroy();
}
// Level: the core's Level changes show too ("+1 Level").
{const {amountLabel}=await import(new URL('active-effects.js',web));assert.equal(amountLabel(0,0,null,null,1),'+1 Level');assert.equal(amountLabel(300,0,null,null,0,4),'+300 ATK Level → 4');}
// 4. The mobile.js wiring.
const mobile=fs.readFileSync(new URL('mobile.js',web),'utf8');
assert.match(mobile,/mergeStatSources\(computed\.relics,negated\?\[\]:fromLua\.filter\(x=>!cursed\(x\)\),\{replace:true\}\)/);
assert.match(mobile,/!relicTableKinds\(\)\.has\(content\.artifactInfo\[x\.key\]\?\.effect\)/);
console.log('3. Mod relics (an ATK boost, a conditional one, a blocks relic, Lua added to a game relic) count in the deck builder and the duel breakdown');
console.log('PASS relic stat changes are worked out from each relic\'s Lua, game and mod relics alike');
