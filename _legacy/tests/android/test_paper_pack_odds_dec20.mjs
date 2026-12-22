// Discord Dec 19 (UsagiNezumi): with the Paper & Ink look the odds under each card in the pack window could not be read:
// the card tiles keep their dark face but took the paper window's black ink. The paper look now gives the pack window's tiles
// white text in the pack window only; the default look and the tiles' dark face are unchanged.
import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const css=fs.readFileSync(fileURLToPath(new URL('./web/mobile.css',import.meta.url)),'utf8');
let checks=0;const ok=(v,m)=>{assert(v,m);checks++};
const rule=':root[data-duel-theme="paper"] [data-pack-inspection] .cardbtn{color:#ffffff}';
const at=css.indexOf(rule),ink=css.indexOf(':root[data-duel-theme="paper"] :is(#modal,dialog.window,.modal-box){background:var(--paper)!important');
ok(at>=0,'the paper look gives the pack window card tiles white text');
ok(ink>=0&&at>ink,'it comes after the paper window\'s ink colour, so it wins for the tiles');
// The tiles stay dark in paper windows: the paper-box rules leave .cardbtn out.
const boxes=css.split('\n').filter(l=>l.startsWith(':root[data-duel-theme="paper"] :is(#modal,.settings-pane)')&&/background/.test(l)&&!l.includes(" :is(input:not("));
ok(boxes.length>0&&boxes.every(l=>l.includes(':not(.cardbtn)')),'paper window boxes never repaint the dark card tiles');
// Nothing later in the paper look paints the tiles' text dark again.
const later=css.slice(at+rule.length).split('\n').filter(l=>l.includes('data-duel-theme="paper"')&&/\.cardbtn[^{]*\{[^}]*color:#(?:0|1|2|3)/.test(l));
ok(later.length===0,`no later paper rule turns tile text dark (${later.join(' | ')})`);
// The odds line is a plain span in a tile in the pack window (mobile.js), so it takes the tile's colour.
const js=fs.readFileSync(fileURLToPath(new URL('./web/mobile.js',import.meta.url)),'utf8');
ok(/<section data-pack-inspection>/.test(js)&&/<span>\$\{x\.locked\?'Locked':formatPackChance\(x\.chance\)\}<\/span><\/button>/.test(js),'the odds are the tile\'s own text');
console.log(`PASS paper pack odds Dec 20: ${checks} checks`);
