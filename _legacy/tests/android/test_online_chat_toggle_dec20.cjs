// The chat icon toggles the chat (Nori, Discord 2026-12-20, Draft Duel Feedback 7): a second click on the icon while the
// window is open closes it. It used to only focus the message box again. Checks the header button and the duel's square
// button (chatDuelButton), with the same Playwright setup as test_online_chat_browser_nov30.cjs.
// node android/test_online_chat_toggle_dec20.cjs
const {chromium}=require('../tools/require-module.cjs').requireModule('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const WEB=path.join(__dirname,'web'),ORIGIN='http://chat.test';
const PAGE='<!doctype html><meta charset="utf-8"><body><div id="app"></div><div id="duel"></div><script type="module">import * as chat from "./online-chat.js";window.chat=chat;window.ready=true;</script>';
(async()=>{const browser=await chromium.launch({headless:true,channel:'chrome'});try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(ORIGIN+'/**',route=>{const p=new URL(route.request().url()).pathname;if(p==='/'||p==='/index.html')return route.fulfill({contentType:'text/html',body:PAGE});const file=path.join(WEB,path.normalize(p).replace(/^[\\/]+/,''));if(!file.startsWith(WEB)||!fs.existsSync(file))return route.fulfill({status:404,body:''});return route.fulfill({contentType:file.endsWith('.js')?'text/javascript':file.endsWith('.json')?'application/json':'application/octet-stream',body:fs.readFileSync(file)})});
 await page.goto(ORIGIN+'/');await page.waitForFunction(()=>window.ready);
 const result=await page.evaluate(async()=>{
  const {chat}=window,tick=()=>new Promise(r=>setTimeout(r,50)),open=()=>!!document.querySelector('.online-chat-window:not([hidden])');
  const ui={isCollector:true,isDraft:true,alive:true,mode:'waiting',seat:0,room:{code:'ABCDE',players:[{name:'Me'},{name:'Joey'}]},hub:{isOpen:true},hubChat:true,hubSend:()=>true,root:document.getElementById('app')};
  chat.configureChat({enabled:()=>true,sound:()=>{},report:async()=>({ok:true})});
  chat.syncOnlineChat(ui);await tick();
  const button=document.querySelector('.online-chat-button'),out={button:!!button,steps:[]};
  for(let i=0;i<3;i++){button.click();await tick();out.steps.push(open())}
  // The duel's own square button does the same.
  document.getElementById("duel").innerHTML=chat.chatDuelButton();const square=document.querySelector(".online-chat-duel");out.square=!!square;
  for(let i=0;i<2;i++){square.click();await tick();out.steps.push(open())}
  // It is open now; the window's own close button still closes it.
  out.reopened=open();document.querySelector('[data-online-chat="close"]').click();await tick();out.closedByX=!open();
  return out;
 });
 assert(result.button&&result.square,'both chat buttons are drawn');
 assert.deepEqual(result.steps,[true,false,true,false,true],'each click on a chat icon opens the chat, the next one closes it');
 assert(result.reopened&&result.closedByX,'the close button in the window still closes it');
 assert.deepEqual(errors,[]);
 console.log('PASS chat icon toggles: click opens, click again closes (header and duel buttons); the window\'s close button still works');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
