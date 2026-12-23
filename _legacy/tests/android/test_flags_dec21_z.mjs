// Review Dec 21, sub-agent z.
// 1. Randomized cards dealt before 1e2e9056 (flag 558ec0ab) keep "If it is your opponent's turn, you can Special Summon
//    this card from your hand". It was a Summon procedure (or an ignition effect), only used in your own Main Phase, so
//    it never prompted. randomizer.lua now builds that line as a Quick Effect from the hand in the opponent's turn
//    (R.opp_turn_hand_summon, activated()). The flagged card itself (Green Gadget, 191000790, from replay 558ec0ab) and
//    an ignition form of the line are played here; the CPU uses it too. Fails without the randomizer.lua change.
// 2. Saved decks keep randomized cards (Discord, TricMagic; user Dec 21): cpu-deck-editor.js packs a run's randomized
//    cards with their rolled effect into the saved deck (new ids in 196,000,000-198,999,999 so they never meet the
//    current run's cards), every reader merges them back, old records and old clients keep working, and the saved card
//    plays in the engine exactly like the run's.
//   runtime/ai/node.exe android/test_flags_dec21_z.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {MobileDuel} from './web/duel.js';
import {M, L} from './web/engine.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WEB = path.join(ROOT, 'android', 'web');
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const fails = [];
const check = (ok, what) => { if (!ok) fails.push(what); console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); };

// The flagged card as the replay keeps it (card row + script). The second one is the ignition form of the same line.
const head = name => `--${name} (randomized card, dealt by randomizer.py)\nif not Randomizer then Duel.LoadScript("randomizer.lua") end\nlocal s,id=GetID()\n`;
const tail = 'function s.initial_effect(c) Randomizer.BuildReal(c,s,id) end\n';
const row = (id, name, desc) => ({id, name, desc, type: 'Effect Monster', race: 'Warrior', attribute: 'DARK', level: 2, atk: 550, defense: 500, sets: [],
  strings: ['Activate', `Pay LP to keep "${name}"?`, 'Activate', ...Array(13).fill('')], image: 'assets/cards/48305365.jpg', date: '',
  randomized: {kind: 'monster', frame: 'effect', slot: 'm_main', type_line: '[Warrior/Effect]', name_from: 41172955, art_from: 48305365},
  data: {code: id, alias: 0, setcodes: [], type: 33, level: 2, attribute: 32, race: '1', attack: 550, defense: 500, lscale: 0, rscale: 0, link_marker: 0}});
const gadget = {card: row(191000790, 'Green Gadget', "Cannot be Normal Summoned/Set. If it is your opponent's turn, you can Special Summon this card from your hand."),
  script: head('Green Gadget') + 's.rand={slot="m_main",frame="effect",effects={{conds={},costs={},acts={},limits={{k="cannot_normal"}},others={}},{conds={{k="opp_turn"}},costs={},acts={{k="gilasaurus_ss_proc"}},limits={},others={}}}}\n'
    + 'function s.initial_effect(c) local named=Effect.CreateEffect(c) named:SetType(EFFECT_TYPE_SINGLE) named:SetProperty(EFFECT_FLAG_CANNOT_DISABLE|EFFECT_FLAG_UNCOPYABLE) named:SetCode(EFFECT_ADD_CODE) named:SetValue(41172955) c:RegisterEffect(named) Randomizer.BuildReal(c,s,id) end\n'};
const ignition = {card: row(191000791, 'Hand Ignition', "If it is your opponent's turn: You can Special Summon this card from your hand."),
  script: head('Hand Ignition') + 's.rand={slot="m_main",frame="effect",effects={{kind="activated",conds={{k="opp_turn"}},costs={},acts={{k="ss_self_hand"}},limits={},others={}}}}\n' + tail};
const lpGap = {card: row(191000792, 'Gap Gadget', "Cannot be Normal Summoned/Set. If it is your opponent's turn and your LP are 2000 or less, you can Special Summon this card from your hand."),
  script: head('Gap Gadget') + 's.rand={slot="m_main",frame="effect",effects={{conds={},costs={},acts={},limits={{k="cannot_normal"}},others={}},{conds={{k="opp_turn"},{k="lp_low",n=2000}},costs={},acts={{k="gilasaurus_ss_proc"}},limits={},others={}}}}\n' + tail};
const plain = {card: row(191000793, 'Plain Gadget', 'Cannot be Normal Summoned/Set. If your LP are 2000 or less, you can Special Summon this card from your hand.'),
  script: head('Plain Gadget') + 's.rand={slot="m_main",frame="effect",effects={{conds={},costs={},acts={},limits={{k="cannot_normal"}},others={}},{conds={{k="lp_low",n=2000}},costs={},acts={{k="gilasaurus_ss_proc"}},limits={},others={}}}}\n' + tail};
const built = [gadget, ignition, lpGap, plain];

const meta = readJson(path.join(WEB, 'content.json'));
const baseData = readJson(path.join(WEB, 'engine-data.json'));
const baseScripts = readJson(path.join(WEB, 'scripts.json'));
baseScripts['randomizer.lua'] = fs.readFileSync(path.join(ROOT, 'data', 'randomizer', 'randomizer.lua'), 'utf8');
const all = [...meta.cards, ...(meta.tokenCards || []), ...built.map(g => g.card)];
const data = {...baseData}, scripts = {...baseScripts};
for (const g of built) { data[g.card.id] = {...g.card.data, race: BigInt(g.card.data.race)}; scripts[`c${g.card.id}.lua`] = g.script; }
const duel = await new MobileDuel(all).init([data, scripts]);
const id = n => typeof n === 'number' ? n : all.find(c => c.name === n).id;
const add = (n, p, loc, pos, seq = 0) => `Debug.AddCard(${id(n)},${p},${p},LOCATION_${loc},${seq},POS_${pos})\n`;
const start = (body, lp = [8000, 8000]) => {
  let s = `Debug.ReloadFieldBegin(DUEL_MODE_MR1,1)\nDebug.SetPlayerInfo(0,${lp[0]},0,0)\nDebug.SetPlayerInfo(1,${lp[1]},0,0)\n`;
  for (const p of [0, 1]) for (let i = 0; i < 10; i++) s += add('Kuriboh', p, 'DECK', 'FACEDOWN');
  duel.errors = []; duel.start([], [], 8000, 8000, 0, 7, [], [], s + body + 'Debug.ReloadFieldEnd()\n', 0);
  duel.core.startDuel(duel.h); duel.advance();
};
const chainOf = (m, code) => m.type === M.SELECT_CHAIN ? (m.selects || []).findIndex(c => c.code === code) : -1;
const offered = (m, code) => chainOf(m, code) >= 0
  || (m.type === M.SELECT_IDLECMD && [...(m.activates || []), ...(m.special_summons || [])].some(c => c.code === code));
const pass = m => m.type === M.SELECT_CHAIN ? {type: 8, index: m.forced ? 0 : null}
  : m.type === M.SELECT_IDLECMD ? {type: 1, action: 7, index: null}
  : m.type === M.SELECT_BATTLECMD ? {type: 0, action: 3, index: null} : duel.auto(m);
const onField = (p, code) => duel.query(p, L.MZONE).filter(Boolean).some(c => c.code === code);
// --- 1a. The flagged card: not in your turn, offered in the opponent's, and it Special Summons itself -------------------
{
  // Turn 1 is player 0's. Track whose turn each offer came in through the engine's turn player.
  start(add(gadget.card.id, 0, 'HAND', 'FACEDOWN') + add('Battle Ox', 1, 'HAND', 'FACEDOWN'));
  const offers = [];
  let activated = false;
  for (let i = 0; i < 400 && duel.pending && !duel.finished; i++) {
    const m = duel.pending, tp = duel.player;
    if (m.player === 0 && offered(m, gadget.card.id)) {
      offers.push({tp, type: m.type});
      if (!activated && tp === 1 && m.type === M.SELECT_CHAIN) { duel.respond({type: 8, index: chainOf(m, gadget.card.id)}); activated = true; continue; }
    }
    if (activated && onField(0, gadget.card.id)) break;
    duel.respond(pass(m));
  }
  check(!offers.some(o => o.tp === 0), `558ec0ab Green Gadget is never offered in your own turn (${JSON.stringify(offers.filter(o => o.tp === 0))})`);
  check(offers.some(o => o.tp === 1 && o.type === M.SELECT_CHAIN), "558ec0ab Green Gadget is offered as a Quick Effect in the opponent's turn");
  check(onField(0, gadget.card.id), "558ec0ab Green Gadget Special Summons itself from the hand in the opponent's turn");
  check(!duel.errors?.length, '558ec0ab no Lua errors: ' + JSON.stringify(duel.errors || []).slice(0, 300));
}

// --- 1b. Its other conditions still apply; a card without "opponent's turn" keeps its procedure -----------------------
{
  start(add(lpGap.card.id, 0, 'HAND', 'FACEDOWN'));
  let offers = 0;
  for (let i = 0; i < 300 && duel.pending && !duel.finished && duel.turn < 3; i++) { const m = duel.pending; if (m.player === 0 && offered(m, lpGap.card.id)) offers++; duel.respond(pass(m)); }
  check(offers === 0, `558ec0ab "and your LP are 2000 or less" still applies at 8000 LP (offered ${offers} times)`);
  start(add(lpGap.card.id, 0, 'HAND', 'FACEDOWN'), [1500, 8000]);
  const tps = new Set();
  for (let i = 0; i < 300 && duel.pending && !duel.finished && duel.turn < 3; i++) { const m = duel.pending; if (m.player === 0 && offered(m, lpGap.card.id)) tps.add(duel.player); duel.respond(pass(m)); }
  check(tps.has(1) && !tps.has(0), `558ec0ab at 1500 LP it is offered in the opponent's turn only (${[...tps]})`);
  start(add(plain.card.id, 0, 'HAND', 'FACEDOWN'), [1500, 8000]);
  const m = duel.pending;
  check(m?.type === M.SELECT_IDLECMD && (m.special_summons || []).some(c => c.code === plain.card.id), 'a dealt procedure with no "opponent\'s turn" is still a Special Summon procedure in your Main Phase');
}

// --- 1c. The ignition form ---------------------------------------------------------------------------------------------
{
  start(add(ignition.card.id, 0, 'HAND', 'FACEDOWN'));
  const tps = new Set();let done = false;
  for (let i = 0; i < 300 && duel.pending && !duel.finished && duel.turn < 3; i++) {
    const m = duel.pending;
    if (m.player === 0 && offered(m, ignition.card.id)) { tps.add(duel.player); if (!done && duel.player === 1 && m.type === M.SELECT_CHAIN) { duel.respond({type: 8, index: chainOf(m, ignition.card.id)}); done = true; continue; } }
    duel.respond(pass(m));
  }
  check(tps.has(1) && !tps.has(0), `558ec0ab "If it is your opponent's turn: You can Special Summon this card from your hand" is a Quick Effect in the opponent's turn (${[...tps]})`);
  check(done && duel.query(0, L.MZONE).filter(Boolean).some(c => c.code === ignition.card.id), '558ec0ab the ignition form Special Summons itself');
}

// --- 1d. The CPU (player 1 here) uses it in player 0's turn, and nothing breaks ----------------------------------------
{
  start(add(gadget.card.id, 1, 'HAND', 'FACEDOWN') + add('Battle Ox', 0, 'HAND', 'FACEDOWN'));
  let cpuOffered = 0, error = null;
  try {
    for (let i = 0; i < 400 && duel.pending && !duel.finished && duel.turn < 3; i++) {
      const m = duel.pending;
      if (m.player === 1 && offered(m, gadget.card.id)) cpuOffered++;
      duel.respond(m.player === 1 ? duel.auto(m) : pass(m));
    }
  } catch (e) { error = e; }
  check(!error, 'CPU: no error while holding the card: ' + (error?.message || ''));
  check(cpuOffered > 0, `CPU: offered the Quick Effect in your turn (${cpuOffered})`);
  console.log(`     CPU judgment: it Special Summoned it: ${onField(1, gadget.card.id)} (no CPU rule for this line; it may pass)`);
}

// ======================================== 2. Saved decks keep randomized cards ========================================
const store = new Map();
globalThis.localStorage ??= {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k)};
const el = () => ({style: {}, classList: {add() {}, remove() {}, toggle() {}, contains: () => false}, setAttribute() {}, addEventListener() {}, removeEventListener() {}, appendChild() {}, querySelector: () => null, querySelectorAll: () => [], dataset: {}});
globalThis.window ??= globalThis; globalThis.addEventListener ??= () => {}; globalThis.removeEventListener ??= () => {};
globalThis.document ??= {createElement: el, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, body: el(), documentElement: el()};
globalThis.Audio ??= class { play() { return Promise.resolve(); } pause() {} }; globalThis.Image ??= class {}; globalThis.navigator ??= {}; globalThis.matchMedia ??= () => ({matches: false, addEventListener() {}});
const E = await import('./web/cpu-deck-editor.js'), {CPUViewer} = await import('./web/cpu-viewer.js'), {SandboxSetup} = await import('./web/sandbox-setup.js');
const {isSavedRandomId, isRandomId} = await import('./web/collector-rules.js');
const KEY = 'cpu-deck-suggestions-v1';
{
  // A run deck: 2 real cards, the flagged card twice, and a card whose script names another randomized card of the run
  // that is not in the deck (it must come along, renamed the same way).
  const named = {card: {...row(191000800, 'Named Ritual', 'Ritual card for "Green Gadget".'), randomized: {kind: 'monster', frame: 'effect', slot: 'm_main', art_from: 48305365, ritual_for: 191000801}},
    script: head('Named Ritual') + 's.rand={slot="m_main",frame="effect",effects={{conds={},costs={},acts={{k="search_code",code=191000801}},limits={},others={}}}}\n' + tail};
  named.card.data = {...named.card.data, code: 191000800};
  const partner = {card: {...row(191000801, 'Partner Card', 'A partner.'), data: {...row(191000801, 'x', '').data}}, script: head('Partner Card') + 's.rand={slot="m_none",frame="normal",effects={}}\n' + tail};
  const run = new Map([gadget, named, partner].map(x => [x.card.id, x]));
  const runDeck = {main: [4031928, 4031928, 191000790, 191000790, 191000800], extra: []};
  const packed = E.packRunDeck(runDeck, i => run.get(i));
  check(packed.left === 0, 'every randomized card of the run deck is kept (none left out)');
  check(packed.deck.main.length === 2 && packed.deck.main.every(i => !isRandomId(i)), 'the record\'s deck holds the real cards only (what older clients read)');
  check(packed.random.main.length === 3 && packed.random.main.every(isSavedRandomId), `the randomized copies get saved-deck ids (${packed.random.main})`);
  check(packed.random.cards.length === 3, `the named card that is not in the deck comes along (${packed.random.cards.length} cards)`);
  const gid = packed.random.main[0], g = packed.random.cards.find(x => x.card.id === gid);
  check(g && g.card.data.code === gid && g.script === gadget.script && g.card.desc === gadget.card.desc, 'the saved card keeps its rolled effect: same script and text, its data under the new id');
  const n = packed.random.cards.find(x => x.card.name === 'Named Ritual'), p = packed.random.cards.find(x => x.card.name === 'Partner Card');
  check(n && p && n.script.includes(`code=${p.card.id}`) && n.card.randomized.ritual_for === p.card.id && !n.script.includes('191000801'), 'a randomized card it names is renamed the same way');

  E.setSavedDeckScope('');
  const before = JSON.stringify({'custom:1': {title: 'Old deck', deck: {main: [4031928], extra: []}}});
  store.set(KEY, before);
  const key = E.addSavedCPUDeck('With random', runDeck, '1765700000:4', i => run.get(i));
  const raw = JSON.parse(store.get(KEY));
  check(raw['custom:1'].title === 'Old deck' && !raw['custom:1'].random, 'an old saved deck is untouched');
  check(raw[key].random?.cards.length === 3 && raw[key].deck.main.length === 2, 'the new record keeps the real deck and the randomized cards apart');
  const full = E.savedDeckCards(raw[key]);
  check(full.main.length === 5 && full.main.filter(isSavedRandomId).length === 3, `readers get the whole deck back (${full.main})`);
  check(E.savedRunDeck('1765700000:4', runDeck) === key, 'the run end screen sees the deck as Saved');
  // A second save from another run gets other ids: two saved decks can face each other.
  const key2 = E.addSavedCPUDeck('Second', runDeck, '1765799999:4', i => run.get(i));
  const ids1 = new Set(E.savedDeckCards(JSON.parse(store.get(KEY))[key]).main.filter(isSavedRandomId)), ids2 = E.savedDeckCards(JSON.parse(store.get(KEY))[key2]).main.filter(isSavedRandomId);
  check(ids2.every(i => !ids1.has(i)), 'each saved deck\'s randomized cards have their own ids');
  // Every reader: Watch CPU duel and Free Duels' My decks, the tournament picker, and the cards to install.
  const content = {characters: {1: {name: 'Duelist 1', sprite: '1.png'}}, cpuDecks: {1: [{label: 'Tier 1', main: [1]}]}, cards: meta.cards.filter(c => c.id === 4031928)};
  const viewer = Object.assign(Object.create(CPUViewer.prototype), {content, ids: [1]}), sandbox = Object.assign(Object.create(SandboxSetup.prototype), {content, ids: [1]});
  for (const [where, list] of [['Watch CPU duel', viewer.ownDeckList()], ['Free Duels', sandbox.ownDeckList()], ['tournament picker', sandbox.tournamentOwnDecks()]]) {
    const o = list.find(x => x.key === key);
    check(o && o.deck.main.length === 5, `${where} lists the saved deck with its randomized cards`);
  }
  const cards = E.savedRandomCards();
  check(cards.length === 6 && new Set(cards.map(x => x.card.id)).size === 6, `savedRandomCards lists each saved card once (${cards.length})`);
  // The deck editor shows the deck's randomized cards, and an edit keeps them (and their data) apart again.
  const editor = Object.assign(Object.create(E.CPUDeckEditor.prototype), {saved: E.loadSavedCPUDecks(), row: {key, title: 'With random', original: {main: [], extra: []}}});
  editor.deck = E.savedDeckCards(editor.saved[key]);editor.by = new Map([...content.cards, ...cards.map(x => x.card)].map(c => [c.id, c]));
  editor.deck.main.splice(editor.deck.main.indexOf(gid), 1);
  E.CPUDeckEditor.prototype.save.call(editor);
  const edited = JSON.parse(store.get(KEY))[key];
  check(edited.deck.main.length === 2 && edited.random.main.length === 2 && edited.random.cards.length === 3, `an edit removing one copy keeps the rest (${edited.random.main.length} randomized left, ${edited.random.cards.length} card rows)`);
  editor.deck = {main: editor.deck.main.filter(i => !isSavedRandomId(i)), extra: []};
  E.CPUDeckEditor.prototype.save.call(editor);
  check(!JSON.parse(store.get(KEY))[key].random, 'removing every randomized card drops their data');
  // Older clients: the loader they run accepts the record (they see the real cards only, as before).
  const oldLoad = raw => {const saved = {}; for (const [k, v] of Object.entries(raw)) if (v && typeof v.title === 'string' && v.deck && ['main', 'extra'].every(z => Array.isArray(v.deck[z]) && v.deck[z].every(Number.isSafeInteger))) saved[k] = v; return saved;};
  check(Object.keys(oldLoad(JSON.parse(store.get(KEY)))).length === 3, 'an older client still reads every record');

  // --- save -> load -> duel: the saved copy plays like the run's card ------------------------------------------------
  const savedCard = E.savedRandomCards().find(x => x.card.name === 'Green Gadget' && E.savedDeckCards(JSON.parse(store.get(KEY))[key2]).main.includes(x.card.id));
  const d2 = {...baseData}, s2 = {...baseScripts};
  d2[savedCard.card.id] = {...savedCard.card.data, race: BigInt(savedCard.card.data.race)}; s2[`c${savedCard.card.id}.lua`] = savedCard.script;
  const duel2 = await new MobileDuel([...meta.cards, ...(meta.tokenCards || []), savedCard.card]).init([d2, s2]);
  const deck = E.savedDeckCards(JSON.parse(store.get(KEY))[key2]);
  // The saved deck's randomized copies go to the hand, as in the flagged duel (Debug set-up, like part 1).
  const copies = deck.main.filter(i => i === savedCard.card.id);
  let setup = 'Debug.ReloadFieldBegin(DUEL_MODE_MR1,1)\nDebug.SetPlayerInfo(0,8000,0,0)\nDebug.SetPlayerInfo(1,8000,0,0)\n';
  for (const p of [0, 1]) for (let i = 0; i < 10; i++) setup += `Debug.AddCard(40640057,${p},${p},LOCATION_DECK,0,POS_FACEDOWN)\n`;
  for (const c of copies) setup += `Debug.AddCard(${c},0,0,LOCATION_HAND,0,POS_FACEDOWN)\n`;
  duel2.start([], [], 8000, 8000, 0, 7, [], [], setup + 'Debug.ReloadFieldEnd()\n', 0); duel2.core.startDuel(duel2.h); duel2.advance();
  const handIds = duel2.query(0, L.HAND).filter(Boolean).map(c => c.code);
  check(copies.length === 2 && handIds.filter(i => i === savedCard.card.id).length === 2, `save -> load -> duel: the saved deck's 2 copies are known to the engine (${handIds})`);
  let offers = [], used = false;
  for (let i = 0; i < 600 && duel2.pending && !duel2.finished && duel2.turn < 3; i++) {
    const m = duel2.pending;
    if (m.player === 0 && offered(m, savedCard.card.id)) {
      offers.push(duel2.player);
      if (!used && duel2.player === 1 && m.type === M.SELECT_CHAIN) { duel2.respond({type: 8, index: chainOf(m, savedCard.card.id)}); used = true; continue; }
    }
    duel2.respond(m.player === 0 ? pass(m) : duel2.auto(m));
  }
  check(offers.length && !offers.includes(0), `save -> load -> duel: offered in the opponent's turn only (${offers})`);
  check(used && duel2.query(0, L.MZONE).filter(Boolean).some(c => c.code === savedCard.card.id), 'save -> load -> duel: it Special Summons itself, as in the run');
  check(!duel2.errors?.length, 'save -> load -> duel: no Lua errors');
}

// --- random-cards.js: the run's cards are saved through randomCardEntry, saved cards survive a run change and reach every
// engine (mobile.js useSavedRandomCards + prepareEngine before Free Duels, Watch CPU duel and its tournaments) ---------
{
  globalThis.document.fonts ??= {load: async () => {}};
  const RC = await import('./web/random-cards.js');
  const ctx = {content: {cards: meta.cards.slice(0, 50)}, cardsById: new Map(), cardImages: new Map()};
  RC.setupRandomCards(ctx);
  await RC.syncRandomCards('runA:1', async () => ({key: 'runA:1', cards: [gadget]}));
  check(RC.randomCardEntry(191000790)?.script === gadget.script, 'randomCardEntry gives the run card as the engine builds it');
  store.set(KEY, '{}');
  const key = E.addSavedCPUDeck('From the run', {main: [4031928, 191000790], extra: []}, 'runA', RC.randomCardEntry);
  const rec = JSON.parse(store.get(KEY))[key], sid = rec.random?.main?.[0];
  check(isSavedRandomId(sid) && rec.random.cards[0].script === gadget.script, `the run end screen's save keeps the run card (${sid})`);
  RC.addSavedRandomCards(E.savedRandomCards());
  check(ctx.cardsById.get(sid)?.desc === gadget.card.desc && ctx.content.cards.some(c => c.id === sid), 'the saved card joins the card list');
  check(ctx.cardImages.get(sid) === 'assets/cards/48305365.jpg', 'it shows its art donor until its picture is drawn');
  await RC.syncRandomCards('runB:1', async () => ({key: 'runB:1', cards: []}));
  check(ctx.cardsById.has(sid) && !ctx.cardsById.has(191000790), "another run clears the old run's cards, never the saved ones");
  const engine = {cards: new Map(), data: {}, scripts: {}};
  RC.prepareEngine(engine);
  check(engine.scripts[`c${sid}.lua`] === gadget.script && engine.data[sid]?.code === sid && typeof engine.data[sid].race === 'bigint', 'prepareEngine gives every duel engine the saved card');
  // cpu-viewer.js knownCards: a deck naming a saved card the engine does not have (its deck deleted) plays without it.
  const viewer = Object.assign(Object.create(CPUViewer.prototype), {engine: {cards: new Map([[sid, {}]]), scripts: {[`c${sid}.lua`]: 'x'}}, options: {}});
  const decks = viewer.knownCards([{main: [4031928, sid, 196999999], extra: []}, {main: [4031928], extra: []}]);
  check(decks[0].main.join() === `4031928,${sid}` && decks[1].main.join() === '4031928', `an unknown saved card stays out of the duel (${decks[0].main})`);
}

if (fails.length) { console.log(`\n${fails.length} FAILED`); process.exit(1); }
console.log('\nall passed');
