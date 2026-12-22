// Dec 21 (TheLarvi, Discord Dec 19: Dark Magic Curtain under a boss curse gave no feedback; user: "Fair point"):
// the greyed Activate's generic line names a curse or relic that may be stopping the card (activationSuspects).
import {readFileSync} from 'node:fs';
import {activationBlock,ACTIVATION_REASONS} from './web/activation-reasons.js';
const ok=(c,m)=>{if(!c){console.error('FAIL',m);process.exit(1)}};
const M={SELECT_IDLECMD:11,SELECT_BATTLECMD:10,SELECT_CHAIN:16},L={HAND:2,MZONE:4,SZONE:8};
const names={no_specials:'No Specials Allowed',ashen_droll:'Ashen Droll',cursed_mulligans_offer:"Mulligan's Offer",my_pride_and_soul:'My Pride and Soul'};
const texts={cursed_mulligans_offer:'... You cannot add cards from your Deck to your hand except by drawing them',my_pride_and_soul:'Dragon monsters you control gain 800 ATK/DEF. Your opponent cannot activate Trap Cards during your Battle Phase.'};
const base=(over={})=>({type:0x2,desc:'',loc:L.HAND,seq:0,faceDown:false,status:0,turnPlayer:0,phase:0x4,lp:8000,spells:[],
 pending:{player:0,type:M.SELECT_IDLECMD,activates:[]},modifiers:{activeCurses:[],activeRelics:[[],[]]},
 relicName:k=>names[k],relicText:k=>texts[k],curseName:k=>names[k],M,L,...over});
const curtain='Pay half your Life Points. Special Summon 1 "Dark Magician" from your Deck. You cannot Summon other monsters the turn you activate this card.';

// No Specials Allowed names itself on a card that would Special Summon.
let r=activationBlock(base({desc:curtain,modifiers:{activeCurses:['no_specials'],activeRelics:[[],[]]}}));
ok(r===ACTIVATION_REASONS.suspects.replace('{0}','No Specials Allowed'),'curtain under No Specials: '+r);
// Without the curse: the plain generic line.
ok(activationBlock(base({desc:curtain}))===ACTIVATION_REASONS.generic,'curtain without curse stays generic');
// A trigger that only reacts to Special Summons is not blamed on the curse.
r=activationBlock(base({type:0x4,loc:L.SZONE,faceDown:true,desc:'When your opponent Special Summons a monster: Destroy it.',modifiers:{activeCurses:['no_specials'],activeRelics:[[],[]]}}));
ok(r===ACTIVATION_REASONS.generic,'"Special Summons" trigger stays generic: '+r);
// Ashen Droll and Mulligan's Offer on a Deck search.
const search='Add 1 Warrior monster with 1500 or less ATK from your Deck to your hand.';
r=activationBlock(base({desc:search,modifiers:{activeCurses:['ashen_droll'],activeRelics:[['cursed_mulligans_offer'],[]]}}));
ok(r===ACTIVATION_REASONS.suspects.replace('{0}',"Ashen Droll, Mulligan's Offer"),'search under Ashen Droll + Mulligan: '+r);
// The opponent's My Pride and Soul, in their Battle Phase, on your Set Trap.
r=activationBlock(base({type:0x4,loc:L.SZONE,faceDown:true,turnPlayer:1,phase:0x80,desc:'When an opponent\'s monster declares an attack: Destroy it.',pending:{player:0,type:M.SELECT_CHAIN,selects:[]},modifiers:{activeCurses:[],activeRelics:[[],['my_pride_and_soul']]}}));
ok(r===ACTIVATION_REASONS.suspects.replace('{0}','My Pride and Soul'),'trap in their Battle Phase under My Pride and Soul: '+r);
// ... but not in their Main Phase.
r=activationBlock(base({type:0x4,loc:L.SZONE,faceDown:true,turnPlayer:1,phase:0x4,desc:'Destroy 1 monster.',pending:{player:0,type:M.SELECT_CHAIN,selects:[]},modifiers:{activeCurses:[],activeRelics:[[],['my_pride_and_soul']]}}));
ok(r===ACTIVATION_REASONS.generic,'My Pride and Soul only in the Battle Phase: '+r);
// A proven reason still wins over a suspect (a Trap in hand).
r=activationBlock(base({type:0x4,desc:'Special Summon 1 monster from your GY.',modifiers:{activeCurses:['no_specials'],activeRelics:[[],[]]}}));
ok(r===ACTIVATION_REASONS.trapInHand,'trap in hand keeps its own reason');
// mobile.js passes relic texts; every language has the sentence.
ok(/relicText:k=>content\.artifacts\?\.\[k\]\?\.\[2\],curseName/.test(readFileSync(new URL('./web/mobile.js',import.meta.url),'utf8')),'mobile.js passes relicText');
for(const l of ['de','es','fr','it','pt','ja','ko','zh','zh-tw','tr','ar']){
 const ui=JSON.parse(readFileSync(new URL(`./web/i18n/${l}.json`,import.meta.url),'utf8')).ui,t=ui[ACTIVATION_REASONS.suspects];
 ok(t&&t.includes('{0}'),'translation '+l);
}
console.log('activation suspects dec21: ok');
