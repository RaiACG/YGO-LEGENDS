// Undying Legion "All LP you gain are halved" (real birb, Discord 2026-12-20): each copy halves once, so with Copycat
// Mirror or Magic Mirror copying it the player keeps 1/4 of a gain. Each copy used to take half of the whole gain, so two
// copies took all of it. Dian Keto the Cure Master (1000 LP) from 4000 LP: none 5000, one copy 4500, two copies 4250.
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,R,I} from './web/duel.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const cards=json('data/cards.json'),engineFiles=[json('android/web/engine-data.json'),json('android/web/scripts.json')];
const py=run=>execFileSync(root+'python/python.exe',['-B','-c',`import sys,json;sys.path.insert(0,'.');import passives;print(passives.script(json.loads(sys.argv[1]),telemetry=False))`,JSON.stringify(run)],{cwd:root,encoding:'utf8'});
const DIAN=84257639,KURI=40640057;
const cases=[[{artifacts:[]},5000],[{artifacts:['undying_legion']},4500],
 [{artifacts:['undying_legion','copycat_mirror'],mirror_copy:'undying_legion'},4250],
 [{artifacts:['undying_legion','magic_mirror'],mirror_copy:'undying_legion'},4250]];
for(const [run,want] of cases){
 const duel=await new MobileDuel(cards).init(engineFiles);
 try{
  let st=duel.start(Array(40).fill(DIAN),Array(40).fill(KURI),4000,8000,5,7,[],[],py({curses:[],round:1,character:0,lp:4000,...run}),5),done=false;
  for(let g=0;g<200&&!st.finished&&duel.turn<=1;g++){const m=duel.pending;let r=duel.auto();
   if(m.type===M.SELECT_IDLECMD&&m.player===0){r=!done&&m.activates.length?{type:R.SELECT_IDLECMD,action:I.SELECT_ACTIVATE,index:0}:{type:R.SELECT_IDLECMD,action:I.TO_EP,index:null};done=true}
   st=duel.respond(r)}
  assert.ok(done,'Dian Keto was activated');
  assert.deepEqual(duel.errors.filter(x=>x.trim()),[],JSON.stringify(run.artifacts));
  assert.equal(duel.lp[0],want,`${JSON.stringify(run.artifacts)}: 4000 + 1000 LP gain`);
 }finally{duel.destroy()}
}
console.log('PASS Undying Legion: 1 copy keeps 1/2 of an LP gain, 2 copies (Copycat Mirror or Magic Mirror) keep 1/4');
