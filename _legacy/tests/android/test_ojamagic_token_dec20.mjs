// Ojamagic's own Ojama Tokens (TricMagic on Discord, 2026-12-20): the curse used Ojama Trio's token (29843092), whose
// card text says it deals 300 damage "when it is destroyed", while the curse's deal 500 (1000 amplified) each time one
// leaves the field. The curse now summons 190000060 (amplified: 190000061, data/custom-tokens.json), Ojama Trio's stats,
// picture and "Ojama" archetype with the curse's text. In a real duel: the right token arrives, Beast/LIGHT/Level 2
// 0/1000, and sending it off the field (not destroying it) costs 500 or 1000 LP. Ojama Trio keeps the official token.
import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {MobileDuel,M,R,I,L} from './web/duel.js';
const root=fileURLToPath(new URL('../',import.meta.url)),json=p=>JSON.parse(fs.readFileSync(root+p,'utf8').replace(/^\uFEFF/,''));
const tokens=json('data/custom-tokens.json'),cards=[...json('data/cards.json'),...tokens];
const engineFiles=[json('android/web/engine-data.json'),json('android/web/scripts.json')];
const py=code=>execFileSync(root+'python/python.exe',['-B','-c',`import sys;sys.path.insert(0,'.');${code}`],{cwd:root,encoding:'utf8'});
const KURI=40640057,OFFICIAL=29843092,CURSE=190000060,AMPLIFIED=190000061;
// The card texts say what the curse does.
for(const [id,damage] of [[CURSE,500],[AMPLIFIED,1000]]){
 const t=tokens.find(x=>x.id===id);assert.equal(t?.name,'Ojama Token');
 assert.equal(t.desc,`Special Summoned with the effect of the "Ojamagic" curse. This Token cannot be Tributed for a Tribute Summon. Each time this Token leaves the field, its controller takes ${damage} damage.`);
 assert.deepEqual(engineFiles[0][id],{...engineFiles[0][OFFICIAL],code:id},'same engine data as Ojama Trio\'s token');
 for(const lang of ['de','es','fr','it','pt','ja','ko','zh','zh-tw','tr','ar']){const row=json(`android/web/i18n/${lang}.json`).cards[id];assert.ok(row?.[0]&&row[1],`${lang} has the name and text`)}
}
assert.ok(fs.existsSync(root+'assets/cards/190000060.jpg')&&fs.existsSync(root+'assets/cards/190000061.jpg'),'pictures');
// Every Ojama Token on player 0's field leaves at the start of the End Phase (sent to the GY, not destroyed).
const leave=`local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_PHASE_START|PHASE_END)
e:SetOperation(function(e) e:Reset() local g=Duel.GetMatchingGroup(Card.IsType,0,LOCATION_MZONE,0,nil,TYPE_TOKEN) Duel.SendtoGrave(g,REASON_RULE) end) Duel.RegisterEffect(e,0)`;
for(const [scale,code,count,lp] of [[1,CURSE,1,7500],[2,AMPLIFIED,2,6000]]){
 const lua=py(`import approved_relic_effects as a;print(a.ojamagic(${scale}))`);
 assert.ok(lua.includes(`local T=${code}`)&&!lua.includes(String(OFFICIAL)),'the curse makes its own token');
 const duel=await new MobileDuel(cards).init(engineFiles);
 try{
  let st=duel.start(Array(40).fill(KURI),Array(40).fill(KURI),8000,8000,5,7,[],[],lua+'\n'+leave,5),seen=null;
  for(let g=0;g<200&&!st.finished&&duel.turn<=1;g++){const m=duel.pending;let r=duel.auto();
   if(m.type===M.SELECT_IDLECMD&&m.player===0){seen??=duel.query(0,L.MZONE).filter(Boolean).map(c=>[c.code,c.attack,c.defense,c.level]);r={type:R.SELECT_IDLECMD,action:I.TO_EP,index:null}}
   st=duel.respond(r)}
  assert.deepEqual(duel.errors.filter(x=>x.trim()),[],'scale '+scale);
  assert.deepEqual(seen,Array(count).fill([code,0,1000,2]),`scale ${scale}: ${count} token(s) ${code}, 0/1000 Level 2`);
  assert.equal(duel.query(0,L.MZONE).filter(Boolean).length,0,'the tokens left the field');
  assert.equal(duel.lp[0],lp,`scale ${scale}: ${8000-lp} damage for ${count} token(s) leaving the field`);
 }finally{duel.destroy()}
}
console.log('PASS Ojamagic: its own Ojama Tokens (500, amplified 1000) with the curse\'s text in 11 languages; leaving the field costs that much LP');
