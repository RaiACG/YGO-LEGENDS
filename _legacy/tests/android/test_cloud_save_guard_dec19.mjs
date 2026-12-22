// Discord Dec 17-19 (Relikson, DopeHopeHero, AzureGhidorah on iPhone; Exodia2 on macOS Safari): cloud saves lost.
// 1. Codes typed on phone keyboards or pasted from the saved text file are still found (full-width letters, any dash,
//    the whole "...cloud save code: K7QXM-4TB9R" line).
// 2. A save with fewer wins or runs than the cloud save (Reset Progress, or a save wiped while the code stayed) never
//    goes up over it without asking: at the start, and later in the same session. Normal play still uploads silently,
//    and "Keep this device's save" still uploads the smaller save.
import assert from 'node:assert/strict';
const mkStore=map=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)});
globalThis.localStorage=mkStore(new Map());globalThis.location={hostname:'127.0.0.1'};globalThis.window={addEventListener(){}};globalThis.document={hidden:false,addEventListener(){}};
const B=await import('./web/device-backup.js');

// 1. Code normalization.
const code='K7QXM-4TB9R';
for(const typed of ['K7QXM-4TB9R','k7qxm4tb9r',' k7qxm – 4tb9r ','K7QXM—4TB9R','Ｋ７ＱＸＭ－４ＴＢ９Ｒ','YGO Rogue Duelist cloud save code: K7QXM-4TB9R','Code: K7QXM 4TB9R.','K7QXM4TB9R\r\n'])
 assert.equal(B.normalizeCloudCode(typed),code,JSON.stringify(typed));
for(const bad of ['','K7QXM-4TB9','K7QXM-4TB9RR','K0QXM-4TB9R','YGO Rogue Duelist cloud save code:'])assert.equal(B.normalizeCloudCode(bad),null,JSON.stringify(bad));

// 2. A fake Worker (as in test_cloud_sync_prompt_dec1.mjs).
const server=new Map(),seen=[];let time=1_000_000;
const hash=async t=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))).toString('hex');
async function worker(url,options){
 if(url==='multiplayer-config.json')return Response.json({signalingUrl:'https://approved.example'});
 const op=url.split('/').at(-1),body=JSON.parse(options.body);seen.push(op);
 const row=server.get(body.id),owned=row&&row.authHash===await hash(body.auth);
 if(op==='save'){if(row&&!owned)return Response.json({},{status:409});if(row&&time-row.at<20000)return Response.json({error:'Retry later'},{status:429});server.set(body.id,{authHash:await hash(body.auth),blob:body.blob,at:time});return Response.json({updatedAt:time})}
 if(!owned)return Response.json({error:'No cloud save matches this code.'},{status:404});
 if(op==='load')return Response.json({savedAt:row.at,blob:row.blob});
}
const count=op=>seen.filter(x=>x===op).length;
const cloudWins=async c=>{const {id}=await B.cloudKeys(c);return JSON.parse((await B.openSave(c,server.get(id).blob)).files['profile.json']).payload.wins};
const profile=(unlocked,wins,runs=wins)=>JSON.stringify({schema:1,sha256:'x',payload:{unlocked,wins,runs}});
const rows=new Map(),storage=mkStore(rows),timers=new Map();let next=0,files=null,found=[],client=null;
const text=()=>JSON.stringify(files);
function start(){client?.destroy();found=[];client=B.createBackupClient({storage,enabled:true,online:()=>true,visible:()=>true,platform:()=>'Home Screen',version:'test',now:()=>time,
 setTimer:(f,ms)=>{timers.set(++next,{f,ms});return next},clearTimer:id=>timers.delete(id),request:worker});client.setSyncHandler(f=>found.push(f));return client}
async function boot(){const c=start();const r=await c.syncCheck(async()=>text());c.queue(text());return r}
async function runTimers(){const list=[...timers.values()];timers.clear();for(const t of list)await t.f();for(let i=0;i<50;i++)await new Promise(r=>setTimeout(r,2))}

files={'profile.json':profile([0,1,2,3,4],9)};start();const own=client.setEnabled(true);
let r=await boot();assert.equal(r.action,'none');await client.saveNow();assert.equal(await cloudWins(own),9);

// Normal play: more wins, silent upload, no question.
time+=60000;files={'profile.json':profile([0,1,2,3,4,5],12)};client.queue(text());await client.saveNow();assert.equal(await cloudWins(own),12);assert.equal(found.length,0);

// Reset Progress in the same session, then an unlock: nothing goes up, the player is asked.
time+=60000;files={'profile.json':profile([0,1,2],0,1)};let saves=count('save');client.queue(text());await client.saveNow();await runTimers();
assert.equal(count('save'),saves,'a reset save does not overwrite the cloud save');assert.equal(found.length,1,'the player is asked');assert.equal(found[0].action,'ask');
assert.equal(found[0].cloud.wins,12);assert.equal(found[0].device.wins,0);assert.equal(await cloudWins(own),12);

// The window closed without an answer; the next start asks again instead of uploading.
time+=60000;r=await boot();assert.equal(r.action,'ask','a smaller save asks at the start too');await client.saveNow();await runTimers();assert.equal(count('save'),saves);

// "Keep this device's save": the player chose it, so it uploads.
await client.resolveSync('device');time+=30000;await runTimers();assert.equal(await cloudWins(own),0,'the chosen smaller save goes up');
// From there, normal play is silent again.
time+=60000;files={'profile.json':profile([0,1,2,3],1,2)};r=await boot();assert.equal(r.action,'upload');await client.saveNow();assert.equal(await cloudWins(own),1);assert.equal(found.length,0);

console.log('PASS cloud save guard dec19: phone-typed and pasted codes are found; a save with fewer wins or runs never overwrites the cloud save without asking (same session and next start); chosen and normal uploads still go up');
