// Review Dec 21, sub-agent r: the "to your starting hand" relics (Tag flag 00a39996: Harpie's Call only read the Deck of
// the duelist who starts). User, Dec 21: "I've already changed these types of relics to trigger in the standby phase instead
// haven't i? if not change them to do so and check if the player has a target or not before activating (like the other
// ones that do now)". They now add their card once per Duel, during either player's Standby Phase, when the Deck holds one
// (approved_relic_effects.standby_hand), and wait for a later Standby Phase otherwise; in Tag the partner who holds the
// card gets it on their own turn, once per team. Metal Coating, LEVEL UP and the other one-card relics take the Deck's copy
// only (no copy from outside the Duel; "rework to 'from your deck'"); getting them adds 1 copy to the card pool instead
// (campaign_expansion.relic_pool_cards; Draft: rooms Worker RELIC_POOL_CARDS).
//   runtime/ai/node.exe android/test_flags_dec21_r.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const {MobileDuel,M,R,I,L}=await import('./web/duel.js');
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const meta=json('android/web/content.json'),data=json('android/web/engine-data.json'),scripts=json('android/web/scripts.json');
const id=n=>{const c=meta.cards.find(c=>c.name===n);assert.ok(c,n);return c.id};
const python=fs.existsSync(root+'python/python.exe')?root+'python/python.exe':'python';
const py=code=>execFileSync(python,['-B','-c',"import sys,json;sys.path.insert(0,'.');import passives\n"+code],{cwd:root,encoding:'utf8',maxBuffer:1<<26,env:{...process.env,PYTHONUTF8:'1'}});
// The solo script (passives.script), or a seat's script as Tag/Draft duels build it (passives.multiplayer_script).
const solo=artifacts=>JSON.parse(py(`print(json.dumps(passives.script({'curses':[],'challenge_level':0,'character':0,'artifacts':${JSON.stringify(artifacts)}},telemetry=False)))`));
const seat=(artifacts,s)=>JSON.parse(py(`print(json.dumps(passives.multiplayer_script({'curses':[],'challenge_level':0,'artifacts':${JSON.stringify(artifacts)}},${s})))`));
const HL=id('Harpie Lady'),FILL=id('Kuriboh'),LEVEL_UP=id('Level Up!'),MORPH=id('Metalmorph');
const deck=(...bottom)=>[...bottom,...Array(40-bottom.length).fill(FILL)];  // the first cards are the bottom of the Deck
// Writes the turn and phase each watched card reaches a hand into player `p`'s LP: 100000 + 100 * turn + phase marker
// (1 = Standby Phase), the last arrival wins.
const watch=(code,p=1)=>`do local w=Effect.GlobalEffect() w:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) w:SetCode(EVENT_TO_HAND)
w:SetOperation(function(e,tp,eg) if eg:IsExists(Card.IsCode,1,nil,${code}) then Duel.SetLP(${p},100000+100*Duel.GetTurnCount()+(Duel.GetCurrentPhase()==PHASE_STANDBY and 1 or 0)) end end) Duel.RegisterEffect(w,0) end`;
const inMain=(lua,turn)=>`do local m=Effect.GlobalEffect() m:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) m:SetCode(EVENT_PHASE_START|PHASE_MAIN1)
m:SetCondition(function() return Duel.GetTurnCount()==${turn} end) m:SetOperation(function(e) e:Reset() ${lua} end) Duel.RegisterEffect(m,0) end`;
let checks=0;
// Plays every turn to its End Phase; look(e) at each Main Phase 1 of either player. Returns the duel (destroy it).
async function play({script,deck0,deck1=deck(),turns=3,teams,look=()=>{}}){
 const e=await new MobileDuel([...meta.cards,...meta.tokenCards]).init([data,scripts]);
 let s=teams?e.start(teams[0][0].main,teams[1][0].main,8000,8000,5,11,[],[],script,5,teams):e.start(deck0,deck1,8000,8000,5,11,[],[],script);
 const seen=new Set();
 for(let i=0;i<3000&&e.pending&&!e.finished&&e.turn<=turns;i++){const m=e.pending;
  if(m.type===M.SELECT_IDLECMD){const k=e.turn+':'+m.player;if(!seen.has(k)){seen.add(k);look(e,m.player)}e.respond({type:R.SELECT_IDLECMD,action:I.TO_EP,index:null});continue}
  e.respond(e.auto(m))}
 assert.deepEqual((e.errors||[]).filter(x=>String(x).trim()),[],'no Lua errors');checks++;
 return e;
}
const count=(e,p,code)=>e.query(p,L.HAND).filter(c=>c?.code===code).length;

// 1. Solo, Harpie's Call (review Dec 21): up to 3 "Harpie Lady" from the bottom of the Deck in
// the first Standby Phase (turn 1), once per Duel (the 4th stays in the Deck).
{
 const hands={};
 const e=await play({script:solo(['harpies_call'])+'\n'+watch(HL),deck0:deck(HL,HL,HL,HL),look:(e,p)=>{if(p===0)hands[e.turn]=count(e,0,HL)}});
 assert.equal(hands[1],3,'3 Harpie Lady in hand at the first Main Phase');checks++;
 assert.equal(e.lp[1],100000+100+1,'added in the Standby Phase of turn 1, not to the opening hand');checks++;
 assert.equal(hands[3],3,'once per Duel: no more in turn 3 (a 4th is still in the Deck)');checks++;
 e.destroy();
}

// 2. No target yet (review Dec 21): LEVEL UP with no "Level Up!" in the Deck does nothing, and no new one comes from outside
// the Duel any more; a "Level Up!" shuffled into the Deck in Main Phase 1 of turn 1 arrives in the next Standby Phase (turn
// 2, the opponent's: "either player's").
{
 const hands={};
 const e=await play({script:solo(['level_up_relic'])+'\n'+watch(LEVEL_UP)+'\n'+inMain(`Duel.SendtoDeck(Duel.CreateToken(0,${LEVEL_UP}),0,SEQ_DECKBOTTOM,REASON_RULE)`,1),
  deck0:deck(),look:(e,p)=>{if(p===0)hands[e.turn]=count(e,0,LEVEL_UP)}});
 assert.equal(hands[1],0,'no "Level Up!" in the Deck: nothing in turn 1');checks++;
 assert.equal(e.lp[1],100000+200+1,'it waits and comes in the Standby Phase of turn 2');checks++;
 assert.equal(hands[3],1,'1 "Level Up!" in hand');checks++;
 e.destroy();
}

// 3. A Draft-like Deck without the card (review Dec 21): Metal Coating adds nothing for 4 turns, no Lua error.
{
 const hands=[];
 const e=await play({script:solo(['metal_coating']),deck0:deck(),turns:4,look:(e,p)=>{if(p===0)hands.push(count(e,0,MORPH))}});
 assert.deepEqual(hands,[0,0],'no Metalmorph from outside the Duel');checks++;
 e.destroy();
}

// 4. Two scripts of one one-card relic (Metal Coating and Machine King's Coating, which runs it too: a Copycat Mirror copy is
// the same) add one Metalmorph, as "unless one is already in the hand" did at the start of the Duel.
{
 const hands={};
 const e=await play({script:solo(['metal_coating','machine_kings_coating']),deck0:deck(MORPH,MORPH),look:(e,p)=>{if(p===0)hands[e.turn]=count(e,0,MORPH)}});
 assert.equal(hands[1],1,'one Metalmorph');checks++;
 assert.equal(hands[3],1,'and no second one later');checks++;
 e.destroy();
}

// 5. Tag (flag 00a39996, review Dec 21): the first duelist has no "Harpie Lady", the partner has 3. Nothing for the first
// duelist; the partner has the 3 in hand at their first Main Phase (team turn 3), once per team.
{
 const hands={};
 const teams=[[{main:deck(),extra:[]},{main:deck(HL,HL,HL),extra:[]}],[{main:deck(),extra:[]}]];
 const e=await play({script:seat(['harpies_call'],0)+'\n'+watch(HL),teams,turns:5,look:(e,p)=>{if(p===0)hands[e.turn]=count(e,0,HL)}});
 assert.equal(hands[1],0,'the first duelist has none to add');checks++;
 assert.equal(hands[3],3,'the partner gets the 3 Harpie Lady: '+JSON.stringify(hands));checks++;
 assert.ok([201,301].includes(e.lp[1]-100000),'added in a Standby Phase once the partner is active: '+e.lp[1]);checks++;
 assert.equal(hands[5],0,'once per team: the first duelist gets none later');checks++;
 e.destroy();
}

// 6. The CPU's copy (seat 1, as Relic Mirror and Draft build it): its own Harpie Lady, in the first Standby Phase.
{
 const e=await play({script:seat(['harpies_call'],1)+'\n'+watch(HL,0),deck0:deck(),deck1:deck(HL,HL),turns:2});
 assert.equal(count(e,1,HL),2,'the CPU adds its 2 Harpie Lady');checks++;
 assert.equal(count(e,0,HL),0,'none for the player');checks++;
 assert.equal(e.lp[0],100000+100+1,'in the Standby Phase of turn 1');checks++;
 e.destroy();
}
console.log(`PASS starting-hand relics wait for a Standby Phase with a card for them (${checks} checks)`);
process.exit(0);
