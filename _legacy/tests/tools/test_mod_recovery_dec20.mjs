// Getting out of a broken mod (Discord Dec 19 #49, BaeR: removing a mod that crashed the game crashed it too; user, Dec 19:
// "the player can choose to reconstruct the vanilla game with all mods gone"). mod-recovery.js and mod-loader.js:
//   1. A mod marked for removal (Remove in the Mods window) is removed at the next start before any mod file is read.
//   2. A removal that stopped two starts is not tried a third time: mods are off for that start, then it is tried again.
//   3. Remove all mods drops the mods database without reading it, keeps the mods folder's ZIPs out and clears the
//      leftovers; the game's files and the save are not touched.
//   4. A start after a crashed one still skips the mods (and asks, with a page).
//   runtime/ai/node.exe tools/tests/test_mod_recovery_dec20.mjs
import assert from 'node:assert/strict';

const noop=()=>{};
const memory=new Map();
globalThis.localStorage={getItem:k=>memory.has(k)?memory.get(k):null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k),clear:()=>memory.clear()};

const idb=new Map(),reads=[],dropped=[];
const req=fn=>{const r={};queueMicrotask(()=>{try{r.result=fn();r.onsuccess?.()}catch(e){r.error=e;r.onerror?.()}});return r};
const rowsOf=key=>idb.get(key)||idb.set(key,new Map()).get(key);
const storeOf=(name,s)=>{
 const rows=rowsOf(name+'/'+s);
 return {getAll:()=>req(()=>[...rows.values()].map(v=>structuredClone(v))),getAllKeys:()=>req(()=>[...rows.keys()]),
  get:k=>req(()=>{if(name==='ygo-mods'&&s==='mods')reads.push(k);return rows.has(k)?structuredClone(rows.get(k)):undefined}),
  put:(v,k)=>req(()=>{const key=k??v.id;rows.set(key,structuredClone(v));return key}),delete:k=>req(()=>{rows.delete(k)}),
  openCursor(){const r={};queueMicrotask(()=>{r.result=null;r.onsuccess?.()});return r}};
};
globalThis.indexedDB={open(name){
 const r={};
 queueMicrotask(()=>{
  const db={close:noop,objectStoreNames:{contains:s=>idb.has(name+'/'+s)},createObjectStore(s){rowsOf(name+'/'+s);return storeOf(name,s)},
   transaction(){const tx={objectStore:s=>storeOf(name,s)};setTimeout(()=>tx.oncomplete?.(),2);return tx}};
  r.result=db;
  if(!idb.has(name+'/meta')&&!idb.has(name+'/mark')){r.transaction={objectStore:s=>storeOf(name,s)};r.onupgradeneeded?.()}
  setTimeout(()=>r.onsuccess?.(),2);
 });
 return r;
},deleteDatabase(name){
 const r={};
 queueMicrotask(()=>{dropped.push(name);for(const key of [...idb.keys()])if(key.startsWith(name+'/'))idb.delete(key);r.onsuccess?.()});
 return r;
}};
// The Android app's mods folder: one ZIP.
globalThis.ShadowNative={modsFolderList:()=>JSON.stringify({path:'/Mods',files:[{name:'big.zip',size:900,modified:5}]}),readModFile:()=>''};

const manifest=(id,name)=>({format:1,id,name,version:'1.0',requires:[],loadAfter:[]});
const meta=(id,name,order)=>({id,manifest:manifest(id,name),code:[],hash:'h',size:100,enabled:true,trusted:false,order,installedAt:1});
const store={get metas(){return rowsOf('ygo-mods/meta')},get files(){return rowsOf('ygo-mods/mods')}};
const install=(id,name,order)=>{store.metas.set(id,meta(id,name,order));store.files.set(id,{...meta(id,name,order),files:new Map()})};
const start=async n=>{reads.length=0;return import(`../../android/web/mod-loader.js?start=${n}`)};
// Every folder ZIP counts as installed already, so the folder step does not install it again.
memory.set('ygo-mods-folder-v1',JSON.stringify({'big.zip':'900:5'}));

// ---- 1. A queued removal happens before any mod is read --------------------------------------------------------------------
{
 install('broken','Broken mod',0);install('fine','Fine mod',1);
 const recovery=await import('../../android/web/mod-recovery.js');
 recovery.queueRemoval('broken','Broken mod');
 const loader=await start(1);
 assert.equal(store.metas.has('broken')||store.files.has('broken'),false,'the marked mod is gone from both stores');
 assert.ok(!reads.includes('broken'),'its files were never read');
 assert.deepEqual(reads,['fine'],'the other mod still loads');
 assert.ok(loader.modsInfo().problems.includes('Broken mod was removed.'));
 assert.equal(memory.has('ygo-mods-removing-v1'),false,'the mark is cleared once the removal is done');
}

// ---- 2. A removal that stopped two starts --------------------------------------------------------------------------------
{
 install('stuck','Stuck mod',2);
 memory.set('ygo-mods-removing-v1',JSON.stringify({ids:['stuck'],names:['Stuck mod'],tries:2}));
 const loader=await start(2);
 assert.deepEqual(reads,[],'no mod is read on that start');
 assert.deepEqual(loader.modsInfo().skipped,['Stuck mod'],'mods are off for that start');
 assert.equal(store.metas.has('stuck'),true,'it was not tried a third time');
 assert.equal(JSON.parse(memory.get('ygo-mods-removing-v1')).tries,1,'"Continue" lets the next start try once more');
 await start(3);
 assert.equal(store.metas.has('stuck'),false,'the next start removes it');
}

// ---- 3. Remove all mods ----------------------------------------------------------------------------------------------------
{
 install('a','A',0);install('b','B',1);
 memory.set('ygo-mod-news-v1','{"a":{}}');memory.set('ygo-mods-booting','1');memory.set('shadow-run-mobile','{"save":1}');
 const recovery=await import('../../android/web/mod-recovery.js');
 let cleared=0;
 reads.length=0;
 const result=await recovery.removeAllMods({clearMark:()=>{cleared++}});
 assert.deepEqual(result,{ok:true});
 assert.deepEqual(dropped,['ygo-mods'],'the mods database is dropped whole');
 assert.deepEqual(reads,[],'without reading any mod');
 assert.equal(idb.has('ygo-mods/meta')||idb.has('ygo-mods/mods'),false);
 assert.equal(memory.has('ygo-mod-news-v1')||memory.has('ygo-mods-booting'),false,'the leftovers go');
 assert.equal(cleared,1,'and the start mark');
 assert.deepEqual(JSON.parse(memory.get('ygo-mods-folder-removed-v1')),{'big.zip':'900:5'},'the folder\'s ZIP stays out');
 assert.equal(memory.get('shadow-run-mobile'),'{"save":1}','the save is not touched');
}

// ---- 4. A start after a crashed one ------------------------------------------------------------------------------------------
{
 install('c','C',0);
 memory.set('ygo-mods-booting','1');
 const loader=await start(4);
 assert.deepEqual(reads,[]);
 assert.deepEqual(loader.modsInfo().skipped,['C'],'without a page to ask on, the mods are skipped as before');
}
console.log('PASS mod recovery (Discord Dec 19 #49)');
