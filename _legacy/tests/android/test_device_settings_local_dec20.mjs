// Display, graphics and effects settings stay on each device (itch.io, MIC132, 2026-12-19: effects lowered on the phone,
// everything maxed on the PC, and the cloud save swapped them at every switch). Backups leave them out, saves that differ
// only in them count as the same save, a restore keeps this device's own values (also from an older backup that still
// carries them), and a device whose last agreed hash comes from the older comparison is not asked which save to keep.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const mkStore=map=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)});
globalThis.localStorage=mkStore(new Map());globalThis.location={hostname:'127.0.0.1'};globalThis.window={addEventListener(){}};globalThis.document={hidden:false,addEventListener(){}};
const B=await import('./web/device-backup.js');
const hex=async t=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))).toString('hex');
// storage.py's envelope, as the game writes settings.json.
const sortedJSON=v=>JSON.stringify(Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])));
const envelope=async payload=>{const data=sortedJSON(payload);return `{"payload":${data},"schema":1,"sha256":"${await hex(data)}"}`};
const read=text=>{const v=JSON.parse(text);return 'payload' in v?v.payload:v};

const gameplay={music:55,sound:20,autoPlacement:false,autoPlacementSet:true,sleeve:12,holdToRead:false,explainActions:false,manualResponseWindow:400};
const phone={performanceMode:true,fasterAnimations:true,skipPackAnimations:true,spinEffects:false,effectsOff:['rain','sparks'],reduceMotion:true,simpleBackgrounds:true,fpsCap:30,duelTheme:'paper',textSize:120,uiScale:0,deckColumns:4,deckSplit:false,deckSplitSet:true,notchSpace:false,orientation:'portrait'};
const pc={performanceMode:false,fasterAnimations:false,skipPackAnimations:false,spinEffects:true,effectsOff:[],reduceMotion:false,simpleBackgrounds:false,fpsCap:120,duelTheme:'kaiba-hologram',textSize:100,uiScale:150,deckColumns:12,compatibilityMode:true,resolution:'1920x1080',fullscreen:true};
// Every setting the issue names is on the list.
for(const key of ['performanceMode','fpsCap','fasterAnimations','duelTheme','compatibilityMode','effectsOff','reduceMotion','uiScale','textSize'])assert.ok(B.DEVICE_SETTINGS.includes(key),key);
for(const key of Object.keys(gameplay))assert.ok(!B.DEVICE_SETTINGS.includes(key),key+' still syncs');

// 1. A backup carries the gameplay settings and none of the device's display settings.
const phoneSettings=await envelope({...gameplay,...phone}),profile='{"payload":{"unlocked":[0,1,2],"wins":4,"runs":4},"schema":1,"sha256":"x"}';
const sent=B.backupFiles({'profile.json':profile,'settings.json':phoneSettings,'settings.bak':phoneSettings});
assert.deepEqual(Object.keys(sent).sort(),['profile.json','settings.json']);
assert.deepEqual(read(sent['settings.json']),gameplay,'only gameplay settings go up');
assert.equal(sent['profile.json'],profile,'other files are untouched');
assert.equal(B.backupFiles({'settings.json':'not json'})['settings.json'],'not json','a damaged file is left as it is');

// 2. Two saves that differ only in display settings are the same save; a gameplay change is not.
const backup=s=>({schema:1,files:{'profile.json':profile,'settings.json':s},extras:{}});
const pcSettings=await envelope({...gameplay,...pc});
assert.equal(B.backupFingerprint(backup(phoneSettings)),B.backupFingerprint(backup(pcSettings)));
assert.equal(B.backupFingerprint(backup(phoneSettings)),B.backupFingerprint({...backup(phoneSettings),files:B.backupFiles(backup(phoneSettings).files)}),'stripped and old backups compare the same');
assert.notEqual(B.backupFingerprint(backup(phoneSettings)),B.backupFingerprint(backup(await envelope({...gameplay,music:10,...phone}))));
assert.notEqual(B.backupFingerprint(backup(phoneSettings),true),B.backupFingerprint(backup(pcSettings),true),'legacy keeps the old comparison');

// 3. Restoring an older cloud save from the PC (display settings inside) on the phone keeps the phone's.
let stored=JSON.stringify({'profile.json':'{}','settings.json':phoneSettings,'device-sync.json':'{"group":"mine"}'});
const recovery=files=>({format:'ygo-device-recovery-v1',backup:{schema:1,files,extras:{}}});
const io={loadSave:()=>stored,storeSave:t=>{stored=t}};
const newGameplay={...gameplay,music:80,sleeve:'dark-magician'};
await B.restoreRecovery(recovery({'profile.json':profile,'settings.json':await envelope({...newGameplay,...pc})}),io);
let after=JSON.parse(stored),settings=read(after['settings.json']);
assert.deepEqual(settings,{...newGameplay,...phone},'gameplay from the cloud, display from this phone');
assert.equal(after['device-sync.json'],'{"group":"mine"}','the device link still stays');
// The same from a new-style backup (no display settings in it).
stored=JSON.stringify({'profile.json':'{}','settings.json':pcSettings});
await B.restoreRecovery(recovery(B.backupFiles({'profile.json':profile,'settings.json':phoneSettings})),io);
assert.deepEqual(read(JSON.parse(stored)['settings.json']),{...gameplay,...pc},'the PC keeps its maxed settings');
// A device that never saved settings gets the defaults, not the other device's display settings.
stored=JSON.stringify({'profile.json':'{}'});
await B.restoreRecovery(recovery({'profile.json':profile,'settings.json':pcSettings}),io);
assert.deepEqual(read(JSON.parse(stored)['settings.json']),gameplay);
// A backup without settings keeps this device's display settings and nothing else from before.
stored=JSON.stringify({'profile.json':'{}','settings.json':phoneSettings});
await B.restoreRecovery(recovery({'profile.json':profile}),io);
assert.deepEqual(read(JSON.parse(stored)['settings.json']),phone);
stored=JSON.stringify({'profile.json':'{}'});
await B.restoreRecovery(recovery({'profile.json':profile}),io);
assert.equal(JSON.parse(stored)['settings.json'],undefined,'no settings on either side: none written');
// A save-file import (Settings, Export save) follows the same rule.
stored=JSON.stringify({'profile.json':'{}','settings.json':phoneSettings});
await B.restoreRecovery(B.recoveryFromFile({'profile.json':profile,'settings.json':pcSettings}),io);
assert.deepEqual(read(JSON.parse(stored)['settings.json']),{...gameplay,...phone});

// 4. The game's Python storage reads the plain-JSON settings.json a restore writes.
const root=mkdtempSync(join(tmpdir(),'ygo-settings-'));
try{
 writeFileSync(join(root,'settings.json'),JSON.parse(stored)['settings.json']);
 const repo=join(dirname(fileURLToPath(import.meta.url)),'..');
 const py=spawnSync(join(repo,'python','python.exe'),['-c',`import sys,json;sys.path.insert(0,${JSON.stringify(repo)});import storage;from pathlib import Path;storage.ROOT=Path(${JSON.stringify(root)});print(json.dumps(storage.settings()))`],{encoding:'utf8'});
 assert.equal(py.status,0,py.stderr);const s=JSON.parse(py.stdout);
 assert.equal(s.performanceMode,true);assert.equal(s.fpsCap,30);assert.equal(s.duelTheme,'paper');assert.equal(s.music,55);assert.equal(s.autoPlacement,false);
}finally{rmSync(root,{recursive:true,force:true})}

// 5. Cloud sync check: the phone and the PC on one code, only display settings differ: same save, nothing asked.
const server=new Map();let time=1_000_000;
async function worker(url,options){
 if(url==='multiplayer-config.json')return Response.json({signalingUrl:'https://approved.example'});
 const op=url.split('/').at(-1),body=JSON.parse(options.body),row=server.get(body.id);
 if(op==='save'){server.set(body.id,{auth:body.auth,blob:body.blob,at:time});return Response.json({updatedAt:time})}
 if(!row||row.auth!==body.auth)return Response.json({error:'none'},{status:404});
 if(op==='load')return Response.json({savedAt:row.at,blob:row.blob});
 return Response.json({});
}
function device(files){
 const storage=mkStore(new Map()),found=[];
 const client=B.createBackupClient({storage,enabled:true,online:()=>true,visible:()=>true,platform:()=>'test',version:'test',now:()=>time,setTimer:()=>0,clearTimer(){},request:worker});
 client.setSyncHandler(f=>found.push(f));return {storage,client,found,files,text:()=>JSON.stringify(files)};
}
const phoneDevice=device({'profile.json':profile,'settings.json':phoneSettings});
const code=phoneDevice.client.setEnabled(true);
assert.equal((await phoneDevice.client.syncCheck(async()=>phoneDevice.text())).action,'none');
phoneDevice.client.queue(phoneDevice.text());await phoneDevice.client.saveNow();
const {id,auth}=await B.cloudKeys(code);
assert.deepEqual(read((await B.openSave(code,server.get(id).blob)).files['settings.json']),gameplay,'the upload has no display settings');
const pcDevice=device({'profile.json':profile,'settings.json':pcSettings});pcDevice.client.adopt(code,null);time+=60000;
assert.equal((await pcDevice.client.syncCheck(async()=>pcDevice.text())).action,'same','different display settings are the same save');
assert.equal(pcDevice.found.length,0);

// 6. Updated from a version that compared display settings: the cloud save is the old upload (display settings inside)
// and the hash both last agreed on is the old one. Unchanged device: same; the device moved on: upload, not a question.
const oldBackup={schema:1,files:{'profile.json':profile,'settings.json':pcSettings},extras:{},version:'old',platform:'test'};
server.set(id,{auth,blob:await B.sealSave(code,oldBackup),at:time});
const oldHash=await hex(B.backupFingerprint(oldBackup,true));
const moved=device({'profile.json':'{"payload":{"unlocked":[0,1,2,3],"wins":6,"runs":6},"schema":1,"sha256":"x"}','settings.json':pcSettings});
moved.client.adopt(code,null);moved.storage.setItem('ygo-cloud-save-sent-v1',JSON.stringify({code,hash:oldHash,progress:{wins:4,runs:4}}));
time+=60000;assert.equal((await moved.client.syncCheck(async()=>moved.text())).action,'upload','the old agreed hash still counts');
assert.equal(moved.found.length,0,'nothing asked');
// The cloud moved on (another device on the new version) while this device kept its old-version save: download, not a question.
const behind=device({'profile.json':profile,'settings.json':pcSettings});behind.client.adopt(code,null);
const newer={schema:1,files:B.backupFiles({'profile.json':'{"payload":{"unlocked":[0,1,2,3],"wins":7,"runs":7},"schema":1,"sha256":"x"}','settings.json':phoneSettings}),extras:{},version:'new',platform:'test'};
server.set(id,{auth,blob:await B.sealSave(code,newer),at:time});
behind.storage.setItem('ygo-cloud-save-sent-v1',JSON.stringify({code,hash:oldHash,progress:{wins:4,runs:4}}));
time+=60000;assert.equal((await behind.client.syncCheck(async()=>behind.text())).action,'download');

console.log('PASS device settings stay local: backups leave display settings out, compare without them, and restores keep this device\'s');
