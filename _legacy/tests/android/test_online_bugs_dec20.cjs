// Online-mode bugs from Discord, Dec 19-20 (review-dec20.md bugs 2-6, 9), checked in the real game in Chrome.
//  - BP stayed lit through the opponent's turn (Nori's Draft video): a redraw inside the 500 ms Battle Phase guard drew
//    BP disabled, the guard's timer enabled the live button, and duel-dom.js never put it back. Solo had it too.
//  - Penguin Soldier ("up to 2"): one target can be confirmed (TheLarvi's Tag report; not reproduced, kept as a check).
//  - Draft character select colours portraits by Challenge Level like solo, so LV6 shows the rainbow (Nori).
//  - The chat icon closes the chat when it is open (Nori).
//  - Tag's deck editor stops a 4th copy like solo instead of warning at the swords (TheLarvi).
//  - Tag's deck re-sorts on the next redraw after a tap, as solo; it waited for a dropdown change (snailfeet).
// Start the web server first (preview "android-web", or python -B tools/serve_android.py), then:
//   node android/test_online_bugs_dec20.cjs [--web=http://127.0.0.1:4181]
const {chromium}=require('../tools/require-module.cjs').requireModule('playwright');const assert=require('node:assert/strict');
const web=process.argv.find(a=>a.startsWith('--web='))?.slice(6)||'http://127.0.0.1:4181';
(async()=>{const browser=await chromium.launch({headless:true,channel:'chrome'});const p=await browser.newPage({viewport:{width:1280,height:800}});try{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('ygo-preload-visuals','sounds');HTMLMediaElement.prototype.play=function(){this.muted=true;return Promise.resolve()}});
 for(let attempt=0;;attempt++){await p.goto(web+'/?tagtest=1');try{await p.waitForFunction(()=>{if(window.shadowTest)return true;const r=[...document.querySelectorAll('button')].find(b=>/Retry/.test(b.textContent)&&b.offsetParent);if(r&&!r.dataset.tried){r.dataset.tried=1;r.click()}return false},null,{timeout:90000,polling:2000});break}catch(error){if(attempt>=3)throw error}}

 // Draft character select: data-completed-level as solo (6 = rainbow).
 const levels=await p.evaluate(async()=>{const {draftCharacterSelect}=await import('./draft-character-select.js');const content=await fetch('content.json').then(r=>r.json());const html=draftCharacterSelect(content,content.playable[0],()=>'',{character_levels:{[content.playable[0]]:6,[content.playable[1]]:5,[content.playable[2]]:2}});const box=document.createElement('div');box.innerHTML=html;return content.playable.slice(0,4).map(i=>box.querySelector(`[data-character="${i}"]`)?.dataset.completedLevel)});
 assert.deepEqual(levels,['6','5','2','-1'],'Draft portraits carry the cleared Challenge Level');

 // Chat icon: open, then the same icon closes it.
 const chat=await p.evaluate(async()=>{const c=await import('./online-chat.js');c.configureChat({enabled:()=>true});c.setChatPlace('lobby');const b=document.querySelector('.online-chat-button');b.click();const opened=!!document.querySelector('.online-chat-window:not([hidden])');b.click();const closed=!document.querySelector('.online-chat-window');c.setChatPlace(null);return {opened,closed}});
 assert.deepEqual(chat,{opened:true,closed:true},'The chat icon toggles the chat window');

 // A solo duel with Penguin Soldiers against Skull Servants.
 await p.evaluate(async()=>{document.querySelector('#modal')?.close();const mod=await import('./duel.js');window.rules=mod;const meta=await fetch('content.json').then(r=>r.json());const id=n=>meta.cards.find(c=>c.name===n).id;const original=mod.MobileDuel.prototype.start;mod.MobileDuel.prototype.start=function(...a){a[0]=Array(25).fill(id('Penguin Soldier'));a[1]=Array(25).fill(id('Skull Servant'));a[2]=8000;a[3]=8000;a[5]=42;a[8]='';return original.apply(this,a)};await shadowTest.command('new',0);await shadowTest.command('auto');await shadowTest.startDuel(false,shadowTest.state().run.routes[0])});
 const idle=()=>p.waitForFunction(()=>{const m=shadowTest.engine()?.pending;return shadowTest.screen()==='duel'&&m?.player===0&&m.type===rules.M.SELECT_IDLECMD},null,{timeout:60000});
 const answer=(pick)=>p.evaluate(pick=>{const e=shadowTest.engine(),a=e.choices().find(a=>new RegExp(pick).test(a.label));if(!a)throw Error('No choice '+pick+': '+e.choices().map(a=>a.label));return shadowTest.respond(a.response)},pick);
 await idle();await answer('^Set · Penguin Soldier');await p.waitForFunction(()=>shadowTest.engine().query(0,4).filter(Boolean).length===1,null,{timeout:30000});await p.waitForTimeout(1500);await idle();await answer('^End turn');
 // Turn 3: flip the Penguin (FLIP: up to 2 monsters on the field back to the hand) and pick one target.
 await p.waitForFunction(()=>{const e=shadowTest.engine();return e.turn>=3&&e.pending?.player===0&&e.pending.type===rules.M.SELECT_IDLECMD},null,{timeout:90000}).catch(async error=>{console.error(await p.evaluate(()=>{const e=shadowTest.engine();return JSON.stringify({screen:shadowTest.screen(),turn:e?.turn,player:e?.player,phase:e?.phase,pending:e?.pending&&{type:e.pending.type,player:e.pending.player},choices:e?.choices?.().map(a=>a.label).slice(0,6),text:document.body.innerText.slice(0,300)})}));throw error});
 await p.waitForTimeout(1500);await answer('^Change position · Penguin Soldier');
 const flip=await p.waitForFunction(()=>{const m=shadowTest.engine().pending;return m?.player===0&&[rules.M.SELECT_EFFECTYN,rules.M.SELECT_CARD].includes(m.type)&&m.type},null,{timeout:30000}).then(h=>h.jsonValue()).catch(async error=>{console.error(await p.evaluate(()=>{const e=shadowTest.engine();return JSON.stringify({turn:e.turn,player:e.player,phase:e.phase,pending:e.pending&&{type:e.pending.type,player:e.pending.player},choices:e.choices?.().map(a=>a.label).slice(0,6),field:e.query(0,4).map(c=>c&&c.position)})}));throw error});
 if(flip===await p.evaluate(()=>rules.M.SELECT_EFFECTYN))await p.evaluate(()=>shadowTest.respond({type:2,yes:true}));
 const pick=await p.waitForFunction(()=>{const m=shadowTest.engine().pending;return m?.player===0&&m.type===rules.M.SELECT_CARD&&{min:m.min,max:m.max,count:m.selects.length}},null,{timeout:30000}).then(h=>h.jsonValue());
 assert.deepEqual(pick,{min:1,max:2,count:2},'Penguin Soldier asks for 1 to 2 targets');
 const enemy=await p.evaluate(()=>shadowTest.engine().pending.selects.findIndex(c=>c.controller===1));await p.locator(`[data-field-target="${enemy}"]`).click();
 const confirm=p.locator('.phases [data-do="confirm-target"]');
 await confirm.waitFor({timeout:10000});assert.equal(await confirm.isDisabled(),false,'Confirm is open after one of up to two targets');
 await confirm.click();await idle();
 assert.equal(await p.evaluate(()=>shadowTest.engine().query(1,4).filter(Boolean).length),0,'Only the chosen monster went back');
 assert.equal(await p.evaluate(()=>shadowTest.engine().query(0,4).filter(Boolean).length),1,'The Penguin stayed on the field');

 // BP guard: a cancel click, then a redraw inside the guard (the chain button redraws the board), then End turn.
 const chainMode=await p.evaluate(()=>document.querySelector('#chain-toggle').getAttribute('aria-pressed'));
 await p.evaluate(async()=>{const b=document.createElement('button');b.className='duel-cancel';document.querySelector('.duel').append(b);b.click();b.remove();for(let i=0;i<3;i++)document.querySelector('#chain-toggle').click()});
 assert.equal(await p.evaluate(()=>document.querySelector('#chain-toggle').getAttribute('aria-pressed')),chainMode,'Chain mode back as it was');
 assert.equal(await p.evaluate(()=>document.querySelector('.phases [data-phase="8"]').disabled),true,'BP is held during the guard');
 await p.waitForTimeout(700);
 assert.equal(await p.evaluate(()=>document.querySelector('.phases [data-phase="8"]').disabled),false,'BP opens again after the guard');
 await p.waitForTimeout(1000);await answer('^End turn');
 // Every 50 ms through the CPU's turn (after its Standby Phase): BP must stay disabled.
 const opponentTurn=await p.evaluate(async()=>{const seen=[];const t0=performance.now();while(performance.now()-t0<60000){const e=shadowTest.engine();if(e.player===1&&e.phase>=4)seen.push(document.querySelector('.phases [data-phase="8"]').disabled);if(e.player===0&&e.turn>=5||seen.length>=40)break;await new Promise(r=>setTimeout(r,50))}return seen});
 assert.ok(opponentTurn.length>0,'Saw the opponent\'s turn');assert.ok(opponentTurn.every(Boolean),"BP is not lit during the opponent's turn: "+opponentTurn);

 // Tag deck editor: a 4th copy is refused at the tap, as in solo.
 await p.goto(web+'/?tagtest=1');await p.waitForFunction(()=>{if(window.shadowTest)return true;const r=[...document.querySelectorAll('button')].find(b=>/Retry/.test(b.textContent)&&b.offsetParent);if(r&&!r.dataset.tried){r.dataset.tried=1;r.click()}return false},null,{timeout:180000,polling:2000});
 await p.evaluate(()=>{document.querySelector('#modal')?.close();const b=document.createElement('button');b.dataset.do='tag';document.body.append(b);b.click();b.remove()});
 await p.waitForFunction(()=>window.tagTest?.ui,null,{timeout:60000});
 const tag=await p.evaluate(async()=>{const ui=tagTest.ui,content=await fetch('content.json').then(r=>r.json());const id=content.cards.find(c=>c.name==='Penguin Soldier').id,filler=content.cards.filter(c=>c.data.type===17).slice(0,30).map(c=>c.id);
  const run={character:content.playable.find(i=>!content.characters[i].copycat&&!content.characters[i].engine_deck),round:1,started_at:1,pool:[id,id,id,id,...filler],selected:[0,1,2],artifacts:[],curses:[],routes:[],gold:0,guaranteed:[]};
  const tap=i=>{const b=document.createElement('button');b.dataset.index=String(i);return b};const toasts=[];ui.toast=t=>toasts.push(t);ui.session={code:'TEST2',seat:0,peer:{seat:0},connected:true,request:async()=>({}),stats:()=>null};
  ui.view={phase:'shop',seat:0,run:{...run,lp:8000},opponents:[null,null],ready:[false,false],shopping:{carts:[[],[]],locks:[null,null]},players:[],characters:[run.character,run.character]};ui.tab='deck';
  await ui.action('card',tap(3));const fourth=!!(ui.view.run.selected.includes(3)||ui.shopDeck?.selected?.includes(3));
  await ui.action('card',tap(4));const other=(ui.shopDeck?.selected||ui.view.run.selected).includes(4);
  return {fourth,other,toasts}});
 assert.equal(tag.fourth,false,'A 4th copy is not added in Tag');assert.equal(tag.other,true,'Other cards still go in');
 assert.deepEqual(tag.toasts,['Maximum three copies of a card.']);
 // Tag deck sort (snailfeet): a tap keeps the card in place, the next redraw (a host update) sorts it, as solo.
 const sorted=await p.evaluate(async()=>{const ui=tagTest.ui,r=ui.view.run;r.selected=[];ui.shopDeck=null;const tap=i=>{const b=document.createElement('button');b.dataset.index=String(i);return b};
  const byName=r.pool.map((_,i)=>i).filter(i=>i>=4).sort((a,b)=>ui.cardById(r.pool[a]).name.localeCompare(ui.cardById(r.pool[b]).name));
  r.selected=byName.slice(-5);ui.deckSort='Name';ui.deckStatus='First';ui.render();
  const deck=()=>{const sel=new Set(ui.view.run.selected);return [...ui.root.querySelectorAll('[data-index]')].map(e=>+e.dataset.index).filter(i=>sel.has(i))};
  await ui.action('card',tap(byName[0]));await new Promise(r=>setTimeout(r,150));const afterTap=deck();ui.update(structuredClone(ui.view));const afterUpdate=deck();
  return {added:byName[0],tapLast:afterTap.at(-1),updateFirst:afterUpdate[0]}});
 assert.equal(sorted.tapLast,sorted.added,'A tap keeps every card in place');assert.equal(sorted.updateFirst,sorted.added,'The next redraw puts it in Name order');
 assert.deepEqual(errors,[]);
 console.log('PASS online bugs Dec 20: BP guard, Penguin Soldier up to 2, Draft LV6 colours, chat toggle, Tag copy limit, Tag deck sort');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
