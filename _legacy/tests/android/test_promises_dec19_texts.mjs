// Discord Dec 19 "Said I'd fix" promises, group "texts" (relic texts, prompts, deck editor counts).
//   runtime/ai/node.exe android/test_promises_dec19_texts.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const {MobileDuel,M,L,R}=await import('./web/duel.js');
const {groupStacks,stackButton,STACK_PIP_MAX}=await import('./web/deck-stacks.js');
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const python=fs.existsSync(root+'python/python.exe')?root+'python/python.exe':'python';
const py=code=>execFileSync(python,['-B','-c',"import sys,json;sys.path.insert(0,'.');"+code],{cwd:root,encoding:'utf8',env:{...process.env,PYTHONUTF8:'1'}}).trim();
const meta=json('android/web/content.json'),all=[...meta.cards,...(meta.tokenCards||[])],id=n=>{const c=all.find(c=>c.name===n);assert(c,n);return c.id};
let checks=0;const ok=(v,why)=>{assert(v,why);checks++};

// #13 Pure Chaos: "You can" at the Standby or End Phase. A "no" returned before the turn was marked, and EVENT_PHASE comes
// again and again while the phase lasts, so the question came back until the player said yes. Now: one question per
// phase, none when nothing could happen (no Spell in the GY), and a "no" is not a use (asked again next turn).
{
 const lua=blocks=>py(`import mod_relic_blocks as b;print(b.lua(json.loads(sys.argv[1]),0))`.replace('sys.argv[1]',JSON.stringify(JSON.stringify(blocks))));
 const standby=lua([{when:{k:'standby'},if:[{k:'once_per_duel'},{k:'you_choose'}],do:[{k:'summon_from_deck',monster:'any'}]}]);
 const endSpell=lua([{when:{k:'end_phase'},if:[{k:'once_per_duel'},{k:'you_choose'}],do:[{k:'recover_spell'}]}]);
 const e=await new MobileDuel(all).init([json('android/web/engine-data.json'),json('android/web/scripts.json')]);
 const ox=Array(40).fill(id('Battle Ox'));
 // Plays until `turns` turns have passed; `yes(turn)` answers player 0's Yes/No questions. Returns questions per turn.
 const play=(script,turns,yes=()=>false,deck=ox)=>{
  let s=e.start(deck,ox,8000,8000,5,13,[],[],script);const asked={};
  for(let i=0;i<3000&&!s.finished&&e.pending&&e.turn<=turns;i++){const m=e.pending;
   if(m.player===0&&m.type===M.SELECT_YESNO){asked[e.turn]=(asked[e.turn]||0)+1;assert(asked[e.turn]<5,'asked again and again in one turn (stuck)');s=e.respond({type:R.SELECT_YESNO,yes:yes(e.turn)});continue}
   s=e.respond(e.auto())}
  return asked};
 let asked=play(standby,6);
 const own=Object.keys(asked).map(Number);
 ok(own.length>=2&&own.every(t=>asked[t]===1),`#13: one question per Standby Phase after a "no" (${JSON.stringify(asked)})`);
 asked=play(standby,6,()=>true);
 ok(Object.keys(asked).length===1&&Object.values(asked)[0]===1,`#13: a "yes" uses it once per Duel (${JSON.stringify(asked)})`);
 asked=play(endSpell,6);
 ok(Object.keys(asked).length===0,`#13: no Spell in the GY, no question (${JSON.stringify(asked)})`);
 e.destroy();
}

// #12 Broken Limiter: past STACK_PIP_MAX copies a stack shows "in/total" instead of dots that run off the tile.
{
 const run={pool:Array(9).fill(55144522)};const order=[...Array(9).keys()],selected=[0,1,2,3];
 const g=groupStacks(order,run,selected,null).stack(0);
 const html=stackButton('<button class="cardbtn" data-pick="0"></button>',g,{attr:'data-pick'});
 ok(html.includes('<i class="stack-count on">4/9</i>')&&(html.match(/<i class/g)||[]).length===1,'#12: 9 copies, 4 in the Deck: one dot with "4/9" in it');
 const pane=stackButton('<button class="cardbtn" data-pick="0"></button>',g,{attr:'data-pick',pane:'collection'});
 ok(pane.includes('<i class="stack-count">9</i>'),'#12: a split-view pane shows one dot with "9"');
 const six=groupStacks([...Array(6).keys()],{pool:Array(6).fill(1)},[],null).stack(0);
 ok(stackButton('<button class="cardbtn" data-pick="0"></button>',six,{attr:'data-pick'}).includes('<i class="stack-count">0/6</i>'),'#12: from 6 copies on');
 const few=groupStacks([0,1,2],{pool:[1,1,1]},[0],3).stack(0);
 const dots=stackButton('<button class="cardbtn" data-pick="0"></button>',few,{attr:'data-pick'});
 ok(STACK_PIP_MAX===5&&(dots.match(/<i class/g)||[]).length===3&&!dots.includes('stack-count'),'#12: three copies keep their dots');
}

// #15 Name Changer "LV" + Level Bonus: the deck editor showed no +400 ATK (it read only the card's own set codes).
{
 const {deckStats}=await import('./web/feedback-ui.js');
 const chiron=all.find(c=>c.name==='Chiron the Mage'),info={swordsman_oath:{effect:'variant_swordsman_oath',amount:0,filter:''}};
 const run=(changes)=>({pool:[chiron.id],artifacts:['swordsman_oath','name_changer'],name_changes:changes,curses:[],challenge_level:0});
 ok(deckStats(chiron,run([0x41]),0,info)[0]===chiron.atk+400,`#15: Name Changer "LV" counts for Level Bonus in the deck editor (${deckStats(chiron,run([0x41]),0,info)})`);
 ok(deckStats(chiron,run([]),0,info)[0]===chiron.atk,'#15: no LV pick, no bonus');
}

// #24 Resupply: a reroll that keeps the boosted category marks the shop as not general stock (mobile.js shop heading).
{
 const src=fs.readFileSync(root+'campaign_expansion.py','utf8');
 ok(/run\['shop_general'\]=bool\(general_stock\)/.test(src),'#24: restock records whether the stock is general');
 for(const f of ['android/web/mobile.js','android/web/tag-ui.js'])ok(fs.readFileSync(root+f,'utf8').includes("(r.shop_general??r.shop_rerolls>0)?'General stock'"),`#24: ${f} heading follows shop_general`);
 ok(/'shop_rerolls','shop_general'/.test(fs.readFileSync(root+'tag_campaign.py','utf8')),'#24: Tag shares shop_general');
}

console.log(`PASS promises Dec 19 texts (${checks} checks)`);
