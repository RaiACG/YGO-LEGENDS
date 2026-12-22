// Discord Dec 20 (BarriaKarl, Sonnybc, Nori; user: "just show them in the pack description instead of using the words for
// them"): the pack window's summary shows each Type and Attribute as its icon, still a filter link named by the word.
//   runtime/ai/node.exe android/test_pack_type_icons_dec20.mjs
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const {packSummaryHtml}=await import('./web/card-links.js');
let checks=0;const ok=(v,why)=>{assert(v,why);checks++};
const parts={types:['Dragon','Beast-Warrior','Fairy'],otherTypes:['Zombie'],attributes:[],series:['Chaos'],themes:['card draw'],count:40};
const html=packSummaryHtml(parts);
for(const [race,file] of [['Dragon','types-dragon.png'],['Beast-Warrior','types-beastwarrior.png'],['Fairy','types-fairy.png'],['Zombie','types-zombie.png']]){
 const link=html.match(new RegExp(`<a [^>]*data-pack-term="race" data-value="${race}"[^>]*>(.*?)</a>`));
 ok(link,`${race} is still a filter link`);
 ok(link[0].includes(`aria-label="${race}"`)&&link[0].includes(`title="${race}"`),`${race}: the word names the icon`);
 ok(link[1].includes(`assets/icons/yugipedia/${file}`)&&!link[1].replace(/<img[^>]*>/,'').trim(),`${race}: icon only, no word`);
 ok(fs.existsSync(root+'android/web/assets/icons/yugipedia/'+file),`${file} exists`);
}
ok(!/types-[a-z]+\.png[^<]*<\/a>,/.test(html),'icons are not a comma list');
ok(/<a [^>]*data-value="Chaos"[^>]*>Chaos<\/a>/.test(html),'control: archetypes stay words');
const dartz=packSummaryHtml({types:[],otherTypes:[],attributes:['LIGHT','DARK'],series:['Chaos'],themes:[],count:20});
ok(/attribute-orbs\/light\.png/.test(dartz)&&/attribute-orbs\/dark\.png/.test(dartz),'Attributes are their orbs');
ok(!/<\/a>,/.test(dartz.split('Archetypes')[0])&&!/<\/a>\./.test(dartz.split('Archetypes')[0]),'no comma or full stop after the orbs');
// The "Showing only" chip names an icon's Type (mobile.js setTerm reads aria-label first).
ok(fs.readFileSync(root+'android/web/mobile.js','utf8').includes('label:a.getAttribute("aria-label")||a.textContent'),'filter chip label falls back to the icon name');
console.log(`PASS test_pack_type_icons_dec20 (${checks} checks)`);
