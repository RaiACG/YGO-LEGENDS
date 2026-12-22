// End-to-end check of the Maker's Dependencies with "Test in game" (ChaoticMaelstrom and CrazinAsian on Discord, #51/58;
// user, Dec 19: "allow to load "dependencies" which allows you to import another mod into your mod"), in headless Edge:
// a mod with no cards of its own puts a dependency's card (the Sky sample's) in its pack; the Maker sends both; the game
// asks once, naming the dependency, and starts with both mods, the dependency first, without installing it.
//   runtime/ai/node.exe tools/tests/test_mod_deps_e2e_dec20.mjs <maker URL> <game URL> [screenshot folder]
// Both URLs must be served over HTTP (for example the repo-static preview: /temp/mod-maker-preview/index.html and
// /android/web/index.html). Run from PowerShell: Edge started from Git Bash fails silently on this machine.
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {startEdge,stopEdge} from '../temp_folders.mjs';

const [makerURL,gameURL,shots]=process.argv.slice(2);
if(!makerURL||!gameURL){console.error('usage: test_mod_test_e2e.mjs <maker URL> <game URL> [screenshot folder]');process.exit(2)}
const PORT=9300+Math.floor(Math.random()*500);
const edge=startEdge('mod-test-e2e-',[`--remote-debugging-port=${PORT}`,'--disable-popup-blocking','--window-size=1280,800','about:blank']);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function json(path){for(let i=0;i<60;i++){try{return await (await fetch(`http://127.0.0.1:${PORT}${path}`,{method:path.startsWith('/json/new')?'PUT':'GET'})).json()}catch{await sleep(500)}}throw Error('Edge did not start')}

function connect(ws){
 const socket=new WebSocket(ws);let id=0;const waiting=new Map(),events=[];
 socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&waiting.has(m.id)){const {resolve,reject}=waiting.get(m.id);waiting.delete(m.id);m.error?reject(Error(m.error.message)):resolve(m.result)}else if(m.method){events.push(m);if(m.method==='Page.javascriptDialogOpening')send('Page.handleJavaScriptDialog',{accept:true}).catch(()=>{})}};
 const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;waiting.set(n,{resolve,reject});socket.send(JSON.stringify({id:n,method,params}))});
 const ready=new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject});
 const evaluate=async(expression,timeout=20000)=>{const r=await Promise.race([send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true}),sleep(timeout).then(()=>({timedOut:true}))]);if(r.timedOut)return {timedOut:true};if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 return {ready,send,evaluate,events,close:()=>socket.close()};
}
async function until(fn,label,timeout=180000){const end=Date.now()+timeout;let last;while(Date.now()<end){try{last=await fn();if(last)return last}catch(e){last=e.message}await sleep(500)}throw Error(`Timed out waiting for ${label} (${JSON.stringify(last)})`)}
// The game's own start can fail on a local server (an artwork file that did not load): press its Retry like a player.
// A fresh profile is asked "Preload game?": answer "Start sooner" like a player.
const RETRY=`(()=>{const text=document.querySelector('.loading')?.innerText||'';const sooner=[...document.querySelectorAll('.loading button')].find(b=>/start sooner/i.test(b.innerText));if(sooner){sooner.click();return ''}if(/retry/i.test(text)&&/could not|unable|failed/i.test(text)){location.reload();return 'retried'}return ''})()`;
async function title(page,test,label){let retries=0;return until(async()=>{if(await page.evaluate(test))return true;if(await page.evaluate(RETRY)==='retried'&&++retries>2)throw Error('the game failed to start three times');return false},label,420000)}
async function shot(page,name){if(!shots)return;const {data}=await page.send('Page.captureScreenshot',{format:'png'});writeFileSync(join(shots,name),Buffer.from(data,'base64'))}

const results=[];let maker,game;const check=(ok,text)=>{results.push(`${ok?'PASS':'FAIL'} ${text}`);if(!ok)process.exitCode=1};
try{
 await json('/json/version');
 const tab=await json('/json/new?'+encodeURIComponent(makerURL));
 maker=connect(tab.webSocketDebuggerUrl);await maker.ready;await maker.send('Page.enable');await maker.send('Runtime.enable');
 await until(()=>maker.evaluate(`!!document.querySelector('#test')&&!!globalThis.modMaker`),'the Maker');
 const made=await maker.evaluate(`(async()=>{localStorage.setItem('ygo-mod-maker-game-url',${JSON.stringify(gameURL)});const s=await import('./store.js'),d=await import('./deps.js');
  for(const k of Object.keys(s.project.files))delete s.project.files[k];
  s.project.files['mod.json']={id:'e2e-deps',name:'E2E Deps',version:'1.0.0',author:'Tests'};
  const dep=await d.addDependency(await fetch('examples/sky-sample.zip').then(r=>r.blob()));
  const id=Number(dep.cards[0].id),known=globalThis.modMaker.game().cards.some(c=>c[0]===id);
  s.project.files['packs.json']={add:[{id:'E2E-DEP',name:'E2E Dependency Pack',price:100,common:[id],rare:[]}]};
  await s.save();globalThis.modMaker.go('deps');return {id,known,requires:s.project.files['mod.json'].requires,dep:dep.name}})()`);
 check(made.known,`the dependency's card ${made.id} is in the Maker's card list`);
 check(JSON.stringify(made.requires)===JSON.stringify(['sky-sample']),`the mod requires the dependency (${JSON.stringify(made.requires)})`);
 const page=await maker.evaluate(`document.querySelector('.dep-tabs')?.innerText+' | '+document.querySelector('.dep-cards')?.innerText`);
 check(/Skyborne Sample/.test(page),`the Dependencies page shows it in its own tab (${page.replace(/\s+/g,' ').slice(0,120)})`);
 await shot(maker,'deps-page.png');
 await maker.evaluate(`document.querySelector('#test').click(),true`);
 // A check the small pack fails (a missing picture...) asks first: test anyway, and say what it was.
 const asked0=await maker.evaluate(`(async()=>{for(let i=0;i<20;i++){const b=[...document.querySelectorAll('.modal button')].find(b=>/anyway/i.test(b.innerText));if(b){const t=document.querySelector('.modal').innerText;b.click();return t}await new Promise(r=>setTimeout(r,100))}return ''})()`);
 if(asked0)console.log('Maker asked:',asked0.replace(/\s+/g,' ').slice(0,300));
 const findGame=async()=>(await json('/json/list')).find(t=>t.type==='page'&&t.url.includes('modtest'));
 const target=await until(findGame,'the game pop-up',30000);
 game=connect(target.webSocketDebuggerUrl);await game.ready;await game.send('Page.enable');await game.send('Runtime.enable');
 const asked=await until(()=>game.evaluate(`document.querySelector('.mod-test-wait [data-test=start]')?document.querySelector('.mod-test-wait').innerText:''`),'the test question',420000);
 check(/E2E Deps/.test(asked)&&/With the mods it needs: Skyborne Sample/.test(asked),`the game asks once, naming the dependency (${asked.replace(/\s+/g,' ').slice(0,200)})`);
 await shot(game,'deps-ask.png');
 await game.evaluate(`document.querySelector('[name=mod-test-save][value=fresh]').click();document.querySelector('[data-test=start]').click();true`);
 // The mods are in once the loader has run (the rest of the start, the title, does not matter here).
 const info=await until(async()=>{const i=await game.evaluate(`document.querySelector('.mod-test-banner')?import('./mod-loader.js').then(m=>m.modsInfo()):null`);return i?.mods?.length?i:null},'the test mods loaded',420000);
 check(JSON.stringify(info.mods.map(m=>m.id))===JSON.stringify(['sky-sample','e2e-deps']),`both mods run, the dependency first (${info.mods.map(m=>m.id).join(', ')})`);
 check(!info.problems.length,`no mod problems (${info.problems.join(' | ')})`);
 const cards=await game.evaluate(`import('./mod-loader.js').then(m=>JSON.stringify(m.modFiles('cards/cards.json').map(x=>[x.mod.id,(x.data.add||[]).map(c=>c.id)])))`);
 check(cards.includes(`["sky-sample",[${made.id}`),`the dependency's cards load in the game (${cards.slice(0,160)})`);
 const installed=await game.evaluate(`import('./mod-store.js').then(m=>m.listMods()).then(l=>l.map(m=>m.id).join(','),()=>'')`);
 check(!/sky-sample/.test(installed),`the dependency is not installed (${installed||'none'})`);
 await shot(game,'deps-running.png');
 maker.close();game.close();
}catch(error){
 check(false,error.message);
 for(const [name,page] of [['Maker',maker],['game',game]])if(page)try{console.log(name+':',JSON.stringify(await page.evaluate(`({url:location.href,overlay:document.querySelector('.mod-test-wait')?.innerText||'',status:document.querySelector('#test-status')?.textContent||'',banner:document.querySelector('.mod-test-banner')?.textContent||'',title:!!document.querySelector('.title')})`,5000)));console.log(page.events.filter(e=>e.method==='Runtime.exceptionThrown'||e.method==='Runtime.consoleAPICalled'&&e.params.type==='error').slice(-5).map(e=>JSON.stringify(e.params).slice(0,300)).join('\n'))}catch(e){console.log(name,'?',e.message)}
}
finally{
 stopEdge(edge);
 console.log(results.join('\n'));
}
