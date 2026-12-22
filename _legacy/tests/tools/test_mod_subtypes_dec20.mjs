// New card subtypes like Toon or Spirit in mods (Eriko on Discord, Dec 17; user, Dec 19 #54: "yes").
//   1. mod-merge.js: an official subtype (Tuner, Toon...) is its Type bit; any other name is the mod's own subtype, an
//      archetype of that name (set code first), which blocks, relics and Lua pick by name. Spells, Traps, Tokens and bad
//      names ("A/B", over 30 letters) get none.
//   2. The inspect window shows the mod's own subtype after the official ones.
//   runtime/ai/node.exe tools/tests/test_mod_subtypes_dec20.mjs
import assert from 'node:assert/strict';
import {modCards,modArchetypes,archetypeCode,cardSubtype} from '../../android/web/mod-merge.js';
import {cardFacts} from '../../android/web/card-inspection.js';

const enc=new TextEncoder();
const mod=(id,cards)=>({id,manifest:{id,name:id,version:'1.0.0'},files:new Map([['cards/cards.json',enc.encode(JSON.stringify({add:cards}))]])});
const base={type:'Effect Monster',race:'Dragon',attribute:'DARK',level:4,atk:1000,defense:1000};
const mods=[mod('manga',[
 {...base,id:201000001,name:'Paper Dragon',subtype:'Manga'},
 {...base,id:201000002,name:'Ink Tuner',type:'Normal Monster',subtype:'tuner'},
 {...base,id:201000003,name:'Comic Toon',subtype:' Toon '},
 {id:201000004,name:'Panel Spell',type:'Spell Card',race:'Normal',subtype:'Manga'},
 {...base,id:201000005,name:'Bad Slash',subtype:'Manga/Effect'},
 {...base,id:201000006,name:'Too Long',subtype:'x'.repeat(31)},
]),mod('second',[{...base,id:201000007,name:'Sketch',subtype:'manga'}])];
const problems=[],cards=new Map(modCards(mods,problems).added.map(x=>[x.card.id,x.card]));
assert.deepEqual(problems,[]);
const own=modArchetypes(mods),manga=own.find(([,n])=>n.toLowerCase()==='manga');
assert.ok(manga,'"Manga" is one of the mods\' archetypes');assert.equal(manga[0],archetypeCode('Manga'));
const paper=cards.get(201000001);
assert.equal(paper.subtype,'Manga');assert.equal(paper.data.type,0x21,'a subtype of its own changes no Type bit');
assert.equal(paper.data.setcodes[0],manga[0],'its subtype is its first archetype');
assert.equal(cards.get(201000007).data.setcodes[0],manga[0],'the same subtype in another mod is the same archetype');
assert.equal(cards.get(201000002).data.type,0x1011,'Tuner: a Normal Tuner monster');assert.deepEqual(cards.get(201000002).data.setcodes,[],'an official subtype is no archetype');
assert.equal(cards.get(201000003).data.type&0x400000,0x400000,'Toon: the Toon bit');assert.equal(cards.get(201000003).subtype,'Toon');
assert.equal(cards.get(201000004).subtype,undefined,'a Spell has no subtype');assert.equal(cards.get(201000004).data.type,2);
assert.equal(cards.get(201000005).subtype,undefined,'"/" cannot be in a subtype');assert.equal(cards.get(201000006).subtype,undefined,'at most 30 letters');
assert.equal(cardSubtype({type:'Token',subtype:'Manga'}),'');

// 2. The inspect window.
const facts=cardFacts(paper);
assert.match(facts,/card-subtype">Manga</,'the inspect window says the subtype');
assert.match(cardFacts(cards.get(201000002)),/card-subtype">Tuner</,'and an official one once');
assert.doesNotMatch(cardFacts({...paper,subtype:'<b>x</b>'}),/<b>x<\/b>/,'escaped');
console.log('PASS mod subtypes like Toon or Spirit (Discord Dec 19 #54)');
