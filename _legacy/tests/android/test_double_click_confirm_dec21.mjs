// Double-click/tap confirms a duel choice (PlaNow, Discord Dec 20; user: "good idea, will do", in-duel only, Dec 21).
// mobile.js's own stageChoice and chooseTarget run with stand-ins: the same chain response or effect option picked twice
// within DOUBLE_TAP_MS answers at once; one tap or two slow taps only pick it; a double tap on a card just picked in a
// "choose up to N" selection confirms it when valid, else the second tap deselects as before.
//   runtime/ai/node.exe android/test_double_click_confirm_dec21.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const src=readFileSync(new URL('./web/mobile.js',import.meta.url),'utf8');
function fn(name){const start=src.indexOf(`function ${name}(`);assert.ok(start>=0,name);let depth=0;for(let i=src.indexOf('{',src.indexOf(')',start));i<src.length;i++){if(src[i]==='{')depth++;else if(src[i]==='}'&&!--depth)return src.slice(start,i+1)}throw Error(name)}
const windowMs=+src.match(/const DOUBLE_TAP_MS=(\d+);/)[1];
const M={SELECT_CHAIN:16,SELECT_EFFECTYN:12,SELECT_OPTION:14,SELECT_CARD:15,SELECT_TRIBUTE:20,SELECT_SUM:23,SELECT_UNSELECT_CARD:26,SELECT_IDLECMD:11};
const R={...M},I={SELECT_SPECIAL_SUMMON:1};

function harness(pending,{valid=true}={}){
 const log=[];let clock=1000;
 const env={performance:{now:()=>clock},engine:{pending,choices:m=>(m.options||[]).map(()=>({})),sumValid:()=>true,name:()=>'X'},M,R,I,
  setPreview:()=>{},summonWayChoice:()=>false,yesNoOption:()=>false,promptKey:()=>'k1',respond:r=>log.push(['respond',r]),renderDuel:()=>log.push(['render']),
  toast:t=>log.push(['toast',t]),selectionEntries:m=>m.selects.map((c,i)=>({i,c})),attackTargetSelection:()=>false,targetKnown:()=>true,
  materialStatus:(m,set)=>({valid:valid&&set.size>=m.min&&set.size<=m.max})};
 const names=Object.keys(env);
 const api=new Function(...names,`let stagedChoice=null,reactionGroup=null,summonProcedure=null,pickSet=new Set();const DOUBLE_TAP_MS=${windowMs};
${fn('stageChoice')}
let lastPick=null;
${fn('chooseTarget')}
${fn('confirmTargets')}
return {stageChoice,chooseTarget,staged:()=>stagedChoice,picks:()=>[...pickSet]};`)(...names.map(n=>env[n]));
 return {log,api,wait:ms=>{clock+=ms},responds:()=>log.filter(x=>x[0]==='respond')};
}

// Chain response: one tap picks, a quick second tap on the same answers.
let h=harness({player:0,type:M.SELECT_CHAIN});
h.api.stageChoice({type:R.SELECT_CHAIN,index:0},'Activate');
assert.equal(h.responds().length,0,'one tap only picks');
assert.ok(h.api.staged(),'picked');
h.wait(windowMs-50);h.api.stageChoice({type:R.SELECT_CHAIN,index:0},'Activate');
assert.deepEqual(h.responds(),[['respond',{type:R.SELECT_CHAIN,index:0}]],'double tap answers');
assert.equal(h.api.staged(),null,'nothing left staged');

// Two slow taps stay picks; a quick tap on a different option only moves the pick.
h=harness({player:0,type:M.SELECT_OPTION,options:[1,2,3]});
h.api.stageChoice({type:R.SELECT_OPTION,index:0},'A');h.wait(windowMs+50);h.api.stageChoice({type:R.SELECT_OPTION,index:0},'A');
assert.equal(h.responds().length,0,'slow taps only pick');
h.wait(50);h.api.stageChoice({type:R.SELECT_OPTION,index:1},'B');
assert.equal(h.responds().length,0,'another option only moves the pick');
h.wait(50);h.api.stageChoice({type:R.SELECT_OPTION,index:1},'B');
assert.deepEqual(h.responds(),[['respond',{type:R.SELECT_OPTION,index:1}]],'double tap on the new option answers');

// "Choose up to 3": a double tap on a card just picked confirms a valid selection.
const cards=[{code:1},{code:2},{code:3},{code:4}];
h=harness({player:0,type:M.SELECT_CARD,min:1,max:3,selects:cards});
h.api.chooseTarget(2);assert.deepEqual(h.api.picks(),[2]);assert.equal(h.responds().length,0,'one tap only picks');
h.wait(100);h.api.chooseTarget(2);
assert.deepEqual(h.responds(),[['respond',{type:R.SELECT_CARD,indicies:[2]}]],'double tap confirms');

// Slow second tap still deselects.
h=harness({player:0,type:M.SELECT_CARD,min:1,max:3,selects:cards});
h.api.chooseTarget(1);h.wait(windowMs+50);h.api.chooseTarget(1);
assert.deepEqual(h.api.picks(),[],'slow second tap deselects');assert.equal(h.responds().length,0);

// Not valid yet (choose exactly 2): the double tap deselects as before, nothing is sent.
h=harness({player:0,type:M.SELECT_CARD,min:2,max:3,selects:cards});
h.api.chooseTarget(0);h.wait(100);h.api.chooseTarget(0);
assert.deepEqual(h.api.picks(),[],'invalid selection: second tap deselects');assert.equal(h.responds().length,0,'nothing sent');

// A double tap on an older pick (not the last one tapped) does not confirm.
h=harness({player:0,type:M.SELECT_CARD,min:1,max:3,selects:cards});
h.api.chooseTarget(0);h.wait(400);h.api.chooseTarget(1);h.wait(100);h.api.chooseTarget(0);
assert.deepEqual(h.api.picks(),[1],'tapping an older pick deselects it');assert.equal(h.responds().length,0);

console.log('double-click confirm dec21: ok');
