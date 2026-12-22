// Tag trades on phones (VibesBasedGaming, Discord Dec 17: "its zoomed a weird way and now we cant trade"), drawn by the real
// game from real TagCampaign views: at phone sizes the deck tab's Trade button and the trade screen's Send button stay on
// screen and tappable, the trade card grid keeps room for cards (landscape phones had a 0px grid), and a zoomed visual
// viewport no longer shrinks the Tag page.
// Start the web server first: PORT=4298 python -B tools/serve_qa.py ; then node android/test_tag_trade_mobile_dec19.cjs [--web=...] [--shot=prefix]
const {chromium}=require('../tools/require-module.cjs').requireModule('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const web=process.argv.find(a=>a.startsWith('--web='))?.slice(6)||'http://127.0.0.1:4298';
const shot=process.argv.find(a=>a.startsWith('--shot='))?.slice(7);
const fixtures=path.join(require('../tools/temp_folders.mjs').ownTempDir('tag-trade-mobile-'),'views.json');
execFileSync(path.resolve('python/python.exe'),['tools/tag_trade_fixtures.py',fixtures],{stdio:'inherit'});
const views=JSON.parse(fs.readFileSync(fixtures,'utf8'));
const sizes=[[390,844],[360,740],[844,390],[740,360],[768,1024]];
(async()=>{const browser=await chromium.launch({headless:true,channel:'chrome'});try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{localStorage.setItem('ygo-preload-visuals','sounds');HTMLMediaElement.prototype.play=function(){this.muted=true;return Promise.resolve()}});
 for(let attempt=0;;attempt++){await page.goto(web+'/?tagtest=1');try{await page.waitForFunction(()=>window.shadowTest,null,{timeout:120000});break}catch(error){if(attempt>=3)throw error}}
 await page.evaluate(()=>{document.querySelector('#modal')?.close();const b=document.createElement('button');b.dataset.do='tag';document.body.append(b);b.click();b.remove()});await page.waitForFunction(()=>window.tagTest?.ui);
 // deck: the deck tab before anyone votes; trade: the trade screen (both voted).
 const show=(view,tab)=>page.evaluate(([view,tab])=>{const ui=tagTest.ui;ui.session={code:'TEST2',seat:view.seat,peer:{seat:view.seat},connected:true,request:async()=>{},stats:()=>null};ui.tab='deck';ui.tradeId=null;const v=structuredClone(view);if(tab==='deck')v.trade={...v.trade,status:'idle',votes:[false,false],sent:[false,false]};ui.update(v);const m=document.querySelector('#modal');if(m?.open)m.close()},[view,tab]);
 // On screen and the topmost element at its centre, so a tap reaches it.
 const tappable=selector=>page.evaluate(selector=>{const e=document.querySelector(selector);if(!e)return 'missing';const b=e.getBoundingClientRect();if(!(b.width>0&&b.left>=0&&b.top>=0&&b.right<=innerWidth+.5&&b.bottom<=innerHeight+.5))return `off screen ${JSON.stringify(b)}`;const t=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return t&&(t===e||e.contains(t))?'ok':`covered by ${t?.className}`},selector);
 for(const [width,height] of sizes){
  const size=`${width}x${height}`;await page.setViewportSize({width,height});
  await show(views.requester,'deck');await page.waitForTimeout(300);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${size}: deck tab no wider than the screen`);
  assert.equal(await tappable('button.tag-trade-vote'),'ok',`${size}: Trade button`);
  if(shot)await page.screenshot({path:`${shot}-deck-${size}.png`});
  await show(views.owner,'trade');await page.waitForTimeout(300);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${size}: trade screen no wider than the screen`);
  assert.equal(await tappable('.tag-trade .trade-send'),'ok',`${size}: Send button`);
  const grid=await page.evaluate(()=>Math.round(document.querySelector('.page.tag-trade>.draft-scroll').getBoundingClientRect().height));
  assert.ok(grid>=110,`${size}: trade card grid is ${grid}px tall`);
  assert.equal(await tappable('.tag-trade [data-tag="trade-card"]'),'ok',`${size}: first trade card`);
  if(shot)await page.screenshot({path:`${shot}-trade-${size}.png`});
 }
 // A pinch or browser zoom: visualViewport.height shrinks by its scale; the Tag page keeps the unzoomed height.
 await page.setViewportSize({width:390,height:844});
 const zoomed=await page.evaluate(()=>{const real=Object.getOwnPropertyDescriptor(window,'visualViewport');Object.defineProperty(window,'visualViewport',{configurable:true,value:{height:844/1.6,width:390/1.6,scale:1.6}});tagTest.ui.viewport();const value=getComputedStyle(document.querySelector('.tag-page')).getPropertyValue('--tag-visible-height');if(real)Object.defineProperty(window,'visualViewport',real);else delete window.visualViewport;tagTest.ui.viewport();return value});
 assert.equal(Math.round(parseFloat(zoomed)),844,'zoomed visual viewport keeps the full Tag page height');
 assert.deepEqual(errors,[]);console.log('PASS Tag trades on phones: Trade and Send on screen, trade grid has room, zoom keeps the page height');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
