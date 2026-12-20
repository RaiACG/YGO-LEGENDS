// Double tap to activate (Dec 20): a quick double tap on a duel card (same card, both taps within DOUBLE_TAP_MS) does what
// the menu's Activate does when the card has exactly one effect to activate now; 2+ open the effect chooser; nothing to
// activate keeps the old double tap (Double-Click to Play, else the card's window). Taps further apart stay single taps.
// mobile.js's own doubleTap/quickActivate/quickPlay/isActivationChoice run with stand-ins.
//   runtime/ai/node.exe android/test_double_tap_activate_dec20.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const src=readFileSync(new URL('./web/mobile.js',import.meta.url),'utf8');
function fn(name){const start=src.indexOf(`function ${name}(`);assert.ok(start>=0,name);let depth=0;for(let i=src.indexOf('{',src.indexOf(')',start));i<src.length;i++){if(src[i]==='{')depth++;else if(src[i]==='}'&&!--depth)return src.slice(start,i+1)}}
const windowMs=+src.match(/const DOUBLE_TAP_MS=(\d+);/)[1];
assert.ok(windowMs>=250&&windowMs<=400,'a real quick double tap, close to the OS double-click time');

const M={SELECT_IDLECMD:11,SELECT_BATTLECMD:10,SELECT_CHAIN:16},L={HAND:2,MZONE:4,SZONE:8};
const R={SELECT_IDLECMD:11,SELECT_BATTLECMD:10,SELECT_CHAIN:16},I={SELECT_SUMMON:0,SELECT_SPECIAL_SUMMON:1,SELECT_POS_CHANGE:2,SELECT_MONSTER_SET:3,SELECT_SPELL_SET:4,SELECT_ACTIVATE:5},B={SELECT_CHAIN:0,SELECT_BATTLE:1};
const act=(index,label='Activate')=>({label,response:{type:R.SELECT_IDLECMD,action:I.SELECT_ACTIVATE,index}});
const set=index=>({label:'Set',response:{type:R.SELECT_IDLECMD,action:I.SELECT_SPELL_SET,index}});
const summon=index=>({label:'Normal Summon',response:{type:R.SELECT_IDLECMD,action:I.SELECT_SUMMON,index}});

function harness({choices=[],busy=false,doubleClickPlay=false,pending={player:0,type:M.SELECT_IDLECMD}}={}){
 const log=[];let clock=0;
 const env={performance:{now:()=>clock},screen:'duel',busy,engine:{pending},state:{settings:{doubleClickPlay}},M,L,R,I,B,
  legalCardActions:(p,loc,seq,code)=>{log.push(['legal',p,loc,seq,code]);return choices.map(x=>({...x}))},
  stageChoice:(response,label,code,where)=>log.push(['stage',response.action,response.index,code,where]),
  openEffectChooser:(acts,code)=>log.push(['chooser',acts.length,code]),inspect:code=>log.push(['inspect',code]),removeActions:()=>log.push(['close menu'])};
 const names=Object.keys(env);
 const api=new Function(...names,`let lastTap=null;const DOUBLE_TAP_MS=${windowMs};\n${fn('isActivationChoice')}\n${fn('quickPlay')}\n${fn('quickActivate')}\n${fn('doubleTap')}\nreturn {doubleTap};`)(...names.map(n=>env[n]));
 return {log,tap:(key,code,after=0)=>{clock+=after;return api.doubleTap(key,code)},stages:()=>log.filter(x=>x[0]==='stage'),of:k=>log.filter(x=>x[0]===k)};
}

// A hand Spell with Activate and Set: a quick double tap activates it, through stageChoice with the menu's own response.
let h=harness({choices:[act(3),set(1)]});
assert.equal(h.tap('h2',55144522),false,'the first tap is a single tap (the menu opens as now)');
assert.equal(h.tap('h2',55144522,120),true,'the second quick tap is a double tap');
assert.deepEqual(h.stages(),[['stage',I.SELECT_ACTIVATE,3,55144522,{controller:0,location:L.HAND,sequence:2}]]);
assert.ok(h.of('close menu').length,'the menu the first tap opened is closed');
assert.equal(h.of('inspect').length,0);

// Two slow taps: each is a single tap, nothing is activated.
h=harness({choices:[act(3),set(1)]});
assert.equal(h.tap('h2',55144522),false);
assert.equal(h.tap('h2',55144522,windowMs+50),false,'a slow second tap is a single tap');
assert.equal(h.tap('h2',55144522,windowMs+50),false);
assert.equal(h.stages().length,0);

// Two different cards tapped quickly: not a double tap.
h=harness({choices:[act(0)]});
h.tap('h1',111);assert.equal(h.tap('h2',111,80),false,'another hand card');
h=harness({choices:[act(0)]});
h.tap('h1',111);assert.equal(h.tap('h1',222,80),false,'another card in that hand slot (the hand changed)');

// A Set card on the field with one activation.
h=harness({choices:[act(7)]});
h.tap('z0,8,1',44095762);h.tap('z0,8,1',44095762,90);
assert.deepEqual(h.stages(),[['stage',I.SELECT_ACTIVATE,7,44095762,{controller:0,location:L.SZONE,sequence:1}]]);

// Two effects to activate: the effect chooser opens, nothing is guessed.
h=harness({choices:[act(0,'Activate · A — one'),act(1,'Activate · A — two'),summon(0)]});
h.tap('z0,4,0',123);h.tap('z0,4,0',123,90);
assert.deepEqual(h.of('chooser'),[['chooser',2,123]]);assert.equal(h.stages().length,0);

// A monster that can only be Summoned/Set: no activation, the old double tap (the card's window).
h=harness({choices:[summon(0),{label:'Set',response:{type:R.SELECT_IDLECMD,action:I.SELECT_MONSTER_SET,index:0}}]});
h.tap('h0',89631139);h.tap('h0',89631139,90);
assert.equal(h.stages().length,0);assert.deepEqual(h.of('inspect'),[['inspect',89631139]]);

// Busy (the duel is resolving): read-only, the card's window.
h=harness({choices:[act(3)],busy:true});
h.tap('h2',55144522);h.tap('h2',55144522,90);
assert.equal(h.stages().length,0);assert.deepEqual(h.of('inspect'),[['inspect',55144522]]);

// Battle Phase: a monster's quick effect (B.SELECT_CHAIN) activates.
h=harness({choices:[{label:'Activate',response:{type:R.SELECT_BATTLECMD,action:B.SELECT_CHAIN,index:0}},{label:'Attack',response:{type:R.SELECT_BATTLECMD,action:B.SELECT_BATTLE,index:0}}],pending:{player:0,type:M.SELECT_BATTLECMD}});
h.tap('z0,4,2',1);h.tap('z0,4,2',1,90);
assert.deepEqual(h.stages().map(s=>s[1]),[B.SELECT_CHAIN]);

// Double-Click to Play on: that setting's hand rules (a Spell in hand is Set) still come first.
h=harness({choices:[act(3),set(1)],doubleClickPlay:true});
h.tap('h2',55144522);h.tap('h2',55144522,90);
assert.deepEqual(h.stages().map(s=>s[1]),[I.SELECT_SPELL_SET]);
// ... and on the field outside the Battle Phase it activates.
h=harness({choices:[act(4)],doubleClickPlay:true});
h.tap('z0,8,0',5);h.tap('z0,8,0',5,90);
assert.deepEqual(h.stages().map(s=>s[1]),[I.SELECT_ACTIVATE]);

// Wiring: the duel's hand and field taps go through doubleTap before the menu opens.
assert.match(src,/if\(el\.dataset\.hand!==undefined\)\{if\(doubleTap\('h'\+el\.dataset\.hand,\+el\.dataset\.code\)\)return;/);
assert.match(src,/if\(el\.dataset\.code\)\{if\(doubleTap\('z'\+el\.dataset\.zone,\+el\.dataset\.code\)\)return;/);
console.log('PASS double tap activates a card with one activation; 2+ open the chooser; slow taps, other cards, busy and no activation keep today\'s behaviour');
