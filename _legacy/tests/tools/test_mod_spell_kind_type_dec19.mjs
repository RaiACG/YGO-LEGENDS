// A Field Spell set in the Mod Maker stays a Field Spell even when the card keeps a type number from an import
// or an older version (Discord, Dec 19, Farn Magi: "type 2" instead of 524290).
import assert from 'node:assert/strict';
import {normalizeCard} from '../../android/web/mod-merge.js';
const field=normalizeCard({id:201000001,name:'Test Field',type:'Spell Card',race:'Field',desc:'x',data:{type:2}}).card;
assert.equal(field.data.type,0x80002,'Field Spell from the form wins over a kept Normal Spell number');
const made=normalizeCard({id:201000002,name:'Test Field 2',type:'Spell Card',race:'Field',desc:'x'}).card;
assert.equal(made.data.type,0x80002,'Field Spell made in the form');
const counter=normalizeCard({id:201000003,name:'Test Counter',type:'Trap Card',race:'Counter',desc:'x',data:{type:4}}).card;
assert.equal(counter.data.type,0x100004,'Counter Trap from the form');
const tuner=normalizeCard({id:201000004,name:'Test Monster',type:'Effect Monster',race:'Warrior',attribute:'DARK',level:4,atk:1000,defense:1000,desc:'x',data:{type:0x1021}}).card;
assert.equal(tuner.data.type,0x1021,'a monster keeps extra bits of the same frame');
const changed=normalizeCard({id:201000005,name:'Test Changed',type:'Fusion Monster',race:'Warrior',attribute:'DARK',level:4,atk:1000,defense:1000,desc:'x',data:{type:0x21}}).card;
assert.equal(changed.data.type&0x40,0x40,'a monster made a Fusion in the form is a Fusion');
console.log('PASS mod Spell/Trap kinds keep their type number');
