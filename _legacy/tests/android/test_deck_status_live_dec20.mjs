// Tag/Draft/Collector deck status filters follow the deck at once (snailfeet, Discord 2026-12-19: "real time sorting in
// tag duels does not work. i keep needing to click the sort dropdown over and over"). deckOrder's cache left the deck out
// of its key, so under "In deck" or "Not in deck" a tapped card stayed until the dropdown was picked again. Solo already
// keyed the deck for In/Out (mobile.js draftSorted). "Deck first" and the plain sorts still keep every card in place.
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
globalThis.localStorage??={getItem:()=>null,setItem(){},removeItem(){}};
const {deckOrder}=await import('./web/deck-editor-view.js');
const root=fileURLToPath(new URL('../',import.meta.url));
const meta=JSON.parse(fs.readFileSync(root+'android/web/content.json','utf8').replace(/^\uFEFF/,''));
const byName=n=>{const c=meta.cards.find(c=>c.name===n);assert(c,n);return c},byId=new Map(meta.cards.map(c=>[c.id,c]));
let checks=0;const same=(a,b,m)=>{assert.deepEqual(a,b,m);checks++};
const pool=['Kuriboh','Blue-Eyes White Dragon','Celtic Guardian'].map(n=>byName(n).id),run={pool,artifacts:[],curses:[]};
const order=(ed,selected)=>deckOrder(ed,{pool,selected,lookup:id=>byId.get(id),run,info:meta.artifactInfo,searchKey:'test-status-live'});
const names=(ed,selected)=>order(ed,selected).map(i=>byId.get(pool[i]).name);

// Out (not in deck): a card put in the deck leaves the view on the next draw, and comes back when taken out.
const out={deckFilter:'All',deckSort:'ATK',deckStatus:'Out',deckSplit:false};
same(names(out,[]),['Blue-Eyes White Dragon','Celtic Guardian','Kuriboh'],'Out: nothing in the deck yet');
same(names(out,[1]),['Celtic Guardian','Kuriboh'],'Out: Blue-Eyes left the view once it went into the deck');
same(names(out,[]),['Blue-Eyes White Dragon','Celtic Guardian','Kuriboh'],'Out: back when taken out again');

// In deck: the same, the other way round.
const inn={deckFilter:'All',deckSort:'ATK',deckStatus:'In',deckSplit:false};
same(names(inn,[]),[],'In: empty deck');
same(names(inn,[0,2]),['Celtic Guardian','Kuriboh'],'In: the two added cards show at once, sorted');

// Deck first keeps the order on a tap (cards stay where they are while you add copies).
const first={deckFilter:'All',deckSort:'ATK',deckStatus:'First',deckSplit:false};
const a=order(first,[]);const b=order(first,[2]);assert.equal(b===a||JSON.stringify(b)===JSON.stringify(a),true,'Deck first: a tap keeps every card in place');checks++;
const cached=first.deckOrder;order(first,[0,2]);assert.equal(first.deckOrder,cached,'Deck first: the cached order is reused on a tap');checks++;

// The split shows both groups side by side, so In/Out never filter there and the order stays cached.
const split={deckFilter:'All',deckSort:'ATK',deckStatus:'Out',deckSplit:true};
order(split,[]);const kept=split.deckOrder;order(split,[1]);assert.equal(split.deckOrder,kept,'split: a tap reuses the order');checks++;
console.log(`PASS deck status filters follow the deck (${checks} checks)`);
