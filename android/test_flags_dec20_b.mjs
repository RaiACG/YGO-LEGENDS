// Behaviour flags reviewed on 2026-12-20 (after v0.2.64), helper "b": CPU stalls and singles. Code carries "flag Dec 20".
//   runtime/ai/node.exe android/test_flags_dec20_b.mjs
//
// Verdicts without a code change (replayed on local main, no test):
//  0d348f9f  Book of Moon in the Battle Phase: the engine and the CPU go on (Inaba attacks, Main Phase 2, End Turn in 175 ms).
//  0e8fad79  0.2.59 "bot stalls": the report was made in the player's own Main Phase 1; the CPU's turn 6 had ended normally.
//  0e6fd599, 5c5a69bf  "slow CPU": every CPU decision of both replays takes under 40 ms; nothing to fix in the engine.
//  5b7312db  0.2.59 Beta The Magnet Warrior attacked and cancelled its target pick forever: fixed since (it now goes to Main
//            Phase 2 after the first cancel).
//  0edc1e47  No draw: Yata-Garasu dealt battle damage on turn 16, so the next Draw Phase was skipped (its text).
//  37056a3f  Two Heart of the Underdog: both drew; the Normal Monster drawn by the second-to-resolve link was not the last
//            thing to happen, so the optional "When" effect missed timing (official ruling).
//  4cd6d7d4  Weighted Dice weighs only the player's dice (checked below: the CPU's rolls stay even).
//  77e89e30  The boss curse Miller: "Once per Duel, during your Standby Phase, send the top 10 cards of your Deck to the GY."
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,L,B} from './web/duel.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const python=fs.existsSync(root+'python/python.exe')?root+'python/python.exe':'python';
const py=(code,...args)=>execFileSync(python,['-B','-c',`import sys,json;sys.path.insert(0,'.')\n${code}`,...args],{cwd:root,encoding:'utf8',maxBuffer:1<<26});
const allCards=[...meta.cards,...(meta.tokenCards||[])],id=n=>{const c=allCards.find(c=>c.name===n);assert(c,n);return c.id};
let checks=0;const ok=(value,why)=>{assert(value,why);checks++};
const duel=await new MobileDuel(allCards).init([data,scripts]);
const add=(n,p,loc,pos,seq=0)=>`Debug.AddCard(${id(n)},${p},${p},LOCATION_${loc},${seq},POS_${pos})\n`;
const field=body=>{let s='Debug.ReloadFieldBegin(DUEL_MODE_MR1,1)\nDebug.SetPlayerInfo(0,8000,0,0)\nDebug.SetPlayerInfo(1,8000,0,0)\n';for(const p of [0,1])for(let i=0;i<10;i++)s+=add('Kuriboh',p,'DECK','FACEDOWN');return s+body+'Debug.ReloadFieldEnd()\n'};
const start=(body,lua='')=>{duel.start([],[],8000,8000,0,7,[],[],field(body)+lua,0);duel.core.startDuel(duel.h);duel.advance()};
const runTo=(until,answer,limit=300)=>{for(let i=0;i<limit&&duel.pending&&!duel.finished;i++){const m=duel.pending;if(until(m))return m;duel.respond(answer(m))}return null};
const passAll=m=>m.type===M.SELECT_CHAIN?{type:8,index:m.forced?0:null}:m.player===0&&m.type===M.SELECT_IDLECMD?{type:1,action:7,index:null}:m.player===0&&m.type===M.SELECT_BATTLECMD?{type:0,action:3,index:null}:duel.auto(m);

// flag Dec 20 0a3733cb: Asura Priest attacked a Set Spear Cretin 36 times in one Battle Phase (each Cretin came back face-down
// and was a new monster to attack). An attacker that has attacked 6 times this turn stops; below that it still attacks.
{
 start(add('Asura Priest',1,'MZONE','FACEUP_ATTACK',2)+add('Spear Cretin',0,'MZONE','FACEDOWN_DEFENSE',1)+add('Spear Cretin',0,'GRAVE','FACEUP'));
 const bp=runTo(m=>m.player===1&&m.type===M.SELECT_BATTLECMD,passAll);
 ok(bp&&bp.attacks.some(c=>duel.name(c.code)==='Asura Priest'),'Asura Priest can attack in the CPU\'s Battle Phase');
 const asura=bp.attacks.find(c=>duel.name(c.code)==='Asura Priest'),key=`1:${asura.sequence}`;
 duel.attacksThisTurn.set(key,5);
 const fifth=duel.auto(bp);
 ok(fifth.action===B.SELECT_BATTLE,'after 5 attacks Asura Priest still attacks the Set Spear Cretin');
 duel.attacksThisTurn.set(key,6);
 const sixth=duel.auto(bp);
 ok(sixth.action!==B.SELECT_BATTLE,'after 6 attacks in one turn Asura Priest stops (Main Phase 2), so the Spear Cretin loop ends');
}

// flag Dec 20 2487f03e: Pure Chaos rolled "Special Summon 1 Level 4 or lower EARTH monster" for a Deck that Dark Transplant
// turns DARK, so it found nothing. With a Transplant relic only its Attributes are rolled, and a kept effect about another
// Attribute rolls again before the Duel.
{
 const out=JSON.parse(py(`
import random,pure_chaos as pc,campaign as g
earth=[c['id'] for c in g.CARDS if c['data']['type']&1 and c.get('attribute')=='EARTH' and not g.is_extra(c['id'])][:30]
run=dict(pool=earth,selected=list(range(len(earth))),artifacts=['attribute_dark','pure_chaos'])
texts=[json.dumps(pc.generate(pc.deck_ids(run),random.Random(s),attributes=pc.transplants(run))['blocks']) for s in range(200)]
plain=[json.dumps(pc.generate(pc.deck_ids(run),random.Random(s))['blocks']) for s in range(200)]
kept=next(e for e in (pc.generate(earth,random.Random(s)) for s in range(500)) if 'EARTH' in json.dumps(e['blocks']))
run['pure_chaos']=kept;stale=pc._stale(run);pc.before_duel(run,random.Random(1))
print(json.dumps(dict(earth=sum('EARTH' in t for t in texts),dark=sum('DARK' in t for t in texts),plainEarth=sum('EARTH' in t for t in plain),
 stale=stale,after='EARTH' in json.dumps(run['pure_chaos']['blocks']),transplants=pc.transplants(run),none=pc.transplants(dict(artifacts=['pure_chaos'])))))`));
 ok(out.plainEarth>0,'control: without a Transplant an EARTH Deck rolls EARTH effects');
 ok(out.earth===0&&out.dark>0,`with Dark Transplant no effect is about EARTH and some are about DARK (${out.earth} EARTH, ${out.dark} DARK)`);
 ok(out.stale&&!out.after,'a kept EARTH effect is rolled again once Dark Transplant is owned');
 ok(JSON.stringify(out.transplants)==='["DARK"]'&&out.none.length===0,'transplants() reads the run\'s Transplant relics');
}

// flag Dec 20 4cd6d7d4 (no fix): Weighted Dice set to Six weighs the player's dice only. Dice Jar rolls for both players at once
// (Duel.TossDice(tp,1,1)); in 600 rolls each the CPU's Sixes stay near 1 in 6 while the player's are near 3 in 8.
{
 const lua=`-- SHADOW_RUN_RNG 2
if Duel.EnableRogueAntiStreak then Duel.EnableRogueAntiStreak() end
Duel.SetRogueWeight(0,'dice',6,3)
local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_PHASE_START|PHASE_MAIN1) e:SetCountLimit(1)
e:SetOperation(function() for i=1,300 do Duel.TossDice(0,1,1) Duel.TossDice(1,1,1) end end) Duel.RegisterEffect(e,0)
`;
 const sixes=[0,0],rolls=[0,0];duel.onMessage=m=>{if(m.type===M.TOSS_DICE)for(const r of m.results){rolls[m.player]++;if(r===6)sixes[m.player]++}};
 start('',lua);duel.onMessage=null;
 ok(rolls[0]===600&&rolls[1]===600,`600 rolls each (${rolls})`);
 ok(sixes[0]/600>.3,`the player's Sixes are weighted (${sixes[0]}/600)`);
 ok(sixes[1]/600<.23,`the CPU's Sixes are not (${sixes[1]}/600)`);
}

// flag Dec 20 1447b3cb (last: a failure here leaves the engine's memory broken): a Double Spell in hand beside a Double Spell in
// the opponent's GY crashed the duel engine ("memory access out of bounds") while it listed the turn's activations: checking the
// GY copy ran its own CheckActivateEffect inside Double Spell's. The CPU's End Phase discard then never finished ("the CPU made no
// move for 10 seconds"). A Double Spell in their GY is no longer a target; the other Spells still are.
{
 start(add('Double Spell',0,'HAND','FACEDOWN')+add('Brain Control',0,'HAND','FACEDOWN',1)+add('Double Spell',1,'GRAVE','FACEUP')+add('Monster Reborn',1,'GRAVE','FACEUP',1)+add('Magician of Faith',1,'GRAVE','FACEUP',2));
 const idle=duel.pending;
 ok(idle?.type===M.SELECT_IDLECMD&&idle.player===0,'the duel reaches Main Phase 1 with Double Spell in hand and in their GY');
 ok(idle.activates.some(c=>duel.name(c.code)==='Double Spell'),'Double Spell can still copy Monster Reborn from their GY');
 const k=idle.activates.findIndex(c=>duel.name(c.code)==='Double Spell');
 const picked=[];duel.respond({type:1,action:5,index:k});
 runTo(m=>m.type===M.SELECT_CARD&&m.player===0&&m.selects.every(c=>c.location===L.GRAVE),m=>m.type===M.SELECT_CARD?{type:5,indicies:[0]}:passAll(m),20);
 const target=duel.pending;picked.push(...(target?.selects||[]).map(c=>duel.name(c.code)));
 ok(picked.includes('Monster Reborn')&&!picked.includes('Double Spell'),`its targets: Monster Reborn, not the other Double Spell (${picked})`);
}
console.log(`flags Dec 20 (b): ${checks} checks passed`);
