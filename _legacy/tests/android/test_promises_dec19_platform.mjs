// Discord Dec 19 "Said I'd fix" promises, platform group.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const java=readFileSync(new URL('./src/com/shadowrun/game/MainActivity.java',import.meta.url),'utf8');
const manifest=readFileSync(new URL('./AndroidManifest.xml',import.meta.url),'utf8');

// #34 (Jitna, Galaxy Note 10+ / Android 12; also the grey bars in the Retroid photos of #26): the app window lays the game
// out under the hidden status and navigation bars and the short-edge camera cutout on every Android version, not only on
// Android 15 where targetSdk 35 forces edge to edge.
{
  const body=java.slice(java.indexOf('private void edgeToEdge()'),java.indexOf('@Override public void onCreate'));
  assert.ok(body.length>0,'#34: MainActivity has edgeToEdge()');
  for(const flag of ['SYSTEM_UI_FLAG_FULLSCREEN','SYSTEM_UI_FLAG_HIDE_NAVIGATION','SYSTEM_UI_FLAG_IMMERSIVE_STICKY','SYSTEM_UI_FLAG_LAYOUT_STABLE',
    'SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN','SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION'])
    assert.ok(body.includes('View.'+flag),`#34: edgeToEdge sets ${flag}`);
  assert.match(body,/layoutInDisplayCutoutMode=android\.view\.WindowManager\.LayoutParams\.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES/,'#34: the game draws into short-edge cutouts');
  assert.match(body,/SDK_INT>=30\)window\.setDecorFitsSystemWindows\(false\)/,'#34: Android 11-14 stop fitting the content inside the bars');
  // The old call kept LAYOUT_STABLE without the LAYOUT_* flags: room was left for the hidden bars.
  const create=java.slice(java.indexOf('@Override public void onCreate'));
  assert.ok(create.includes('edgeToEdge();')&&!/onCreate[\s\S]{0,400}setSystemUiVisibility\(/.test(create),'#34: onCreate uses edgeToEdge()');
  assert.match(java,/onWindowFocusChanged\(boolean hasFocus\)\s*\{\s*super\.onWindowFocusChanged\(hasFocus\);\s*if\(hasFocus\)edgeToEdge\(\);/,'#34: applied again when the window gets focus back');
  // Package and orientation behaviour stay as they were.
  assert.match(manifest,/package="com\.shadowrun\.game"/);
  assert.match(manifest,/android:screenOrientation="fullUser"/);
  assert.doesNotMatch(manifest,/windowOptOutEdgeToEdgeEnforcement/,'#34: no opt-out from Android 15 edge to edge');
}

// #26 (GreatBabySas, Retroid Pocket 4 Pro): an old Android System WebView (no :has(), Chrome < 105) dropped the rules
// that give the duel its relic column/row, so the field fell under the card preview. A :has()-free fallback places them.
{
  const css=readFileSync(new URL('./web/mobile.css',import.meta.url),'utf8');
  const at=css.indexOf('@supports not selector(:has(*)){');
  assert.ok(at>0,'#26: mobile.css has a fallback for browsers without :has()');
  const block=css.slice(at,css.indexOf('@supports not (height:1dvh)',at));
  assert.doesNotMatch(block,/:has\(\s*>/,'#26: the fallback itself never uses :has()');
  const land=block.slice(block.indexOf('@media(orientation:landscape)'),block.indexOf('@media(orientation:portrait)'));
  assert.match(land,/\.duel\{grid-template-columns:22% auto minmax\(0,1fr\)\}/,'#26: landscape gets three columns');
  for(const [part,col] of [['inspection',1],['portrait-relics',2],['duel-main',3]])
    assert.match(land,new RegExp(`\\.duel>\\.${part}\\{grid-column:${col}[;}]`),`#26: landscape ${part} in column ${col}`);
  // Portrait: the four rows of the later "duel sits lower" :has() rule, whose grid-row placements (preview 1/span 2,
  // rail 3, field -2) apply in every browser; without them the field and the rail shared one row.
  const port=block.slice(block.indexOf('@media(orientation:portrait)'));
  assert.match(port,/\.duel\{grid-template-rows:minmax\(84px,1fr\) 34px auto minmax\(min\(calc\(60vw \+ 239px\),calc\(var\(--app-viewport-height,100vh\) - 165px\)\),1\.75fr\)!important\}/,'#26: portrait gets the four rows');
  assert.ok(css.includes('.duel:has(>.portrait-relics){grid-template-rows:minmax(84px,1fr) 34px auto minmax(min(calc(60vw + 239px),calc(100dvh - 165px)),1.75fr)!important}'),'#26: the modern four-row rule it mirrors');
  for(const rule of ['.duel>.inspection{grid-row:1 / span 2;','.duel>.portrait-relics{grid-row:3;','.duel>.duel-main{grid-row:-2}'])
    assert.ok(css.includes(rule),`#26: placement ${rule} still applies without :has()`);
  assert.match(css,/@supports not \(height:1dvh\)\{\.duel\{height:100%\}\}/,'#26: the duel keeps a height without dvh');
  // The modern rules stay as they were.
  assert.ok(css.includes('.duel:has(>.portrait-relics){grid-template-columns:22% 40px minmax(0,1fr)}'));
}

console.log('PASS test_promises_dec19_platform');
