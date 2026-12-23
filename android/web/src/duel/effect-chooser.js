// One "Activate" for a card with several effects that can be activated now (Thronior on Discord, 2026-11-29: a player
// could not tell which of two Activate buttons was which). The chooser lists each effect with a short name and the
// effect's own text. Pure helpers: mobile.js builds the window on click only and passes the engine lookups in `ctx`.
//
// Where an explanation comes from:
//  - The effect's description id names the card whose strings it uses (code*16+n, or code<<20|n). The string is the
//    entry's name ("Unequip", "Destroy 1 monster"); generic hints ("Activate") fall back to "Effect N".
//  - The text: the card's own text split into its effects (sentences grouped, "X, OR Y" Union clauses split), and the
//    effect picked by the words its name shares with each part; effects left over take the remaining parts in order.
//    Randomized cards use their generated text the same way.
//  - Granted effects: a description from another card that the activating card's script never names is "From <that
//    card>" with that card's matching text. A system-string effect that the card's script never registers, while one of
//    your relics names the card ("Kazejin"), is "From <relic>" with the matching sentence of the relic text.
// Common words ignored when matching an effect's name against the card text.

const STOP = new Set(
  "a an and or the to of this that these those card cards your you can from on in for with its it is be by as at into this one 1 effect effects activate activated use used monster monsters their then also if when".split(
    " ",
  ),
);
// Effect names that say nothing ("Activate", "Effect"): treated as unnamed.
const GENERIC =
  /^(activate|activate effect|resolve effect|effect|use effect|chain)$/i;
// A sentence that carries on the effect before it rather than starting a new one.
const CONTINUES =
  /^(\(|then\b|also\b|otherwise\b|after that\b|afterwards\b|if you do\b|if not\b|in that case\b|this effect\b|this is\b|these effects\b|its effect\b|that (monster|card|target)\b|they\b|it (is|gains|loses|cannot|can)\b|each of these\b|neither\b|until the end\b|destroy it\b|return it\b)/i;
// "You can only use each effect of ... once per turn": a note for every effect of the card.
const CARD_LIMIT = /^you can only (use|activate) (each|1|one|this)\b/i;
// "You can Ritual Summon this card with "X"." names the Ritual Spell: a rule, not an effect (Discord Dec 22, Paladin of
// White Dragon: its Tribute effect showed this sentence).
const RULE =
  /^(cannot be (normal|special) summoned|must (first )?be|equip only to|this card cannot be|this card is (always )?treated|you can ritual summon this card with\b)/i;

// Card text without the "unofficial" note some custom cards carry, and without carriage returns.
const clean = (text) =>
  String(text ?? "")
    .replace(/(?:\r?\n)*\* The above text is unofficial[^\n]*/g, "")
    .replace(/\r/g, "")
    .trim();
// Sentences; a bracketed note ("(1 monster can only be equipped ... . If ..., destroy this card instead.)") stays whole.
const unclosed = (sentence) =>
  (sentence.match(/\(/g) || []).length > (sentence.match(/\)/g) || []).length;
// Splits one line of text into sentences (also Japanese/Chinese), keeping "(...)" notes together.
function sentences(line) {
  const result = [];
  // Japanese and Chinese: ①② marks start effects (a marked effect keeps its sentences together); unmarked text
  // splits at 。, which needs no space after it.
  const marked = /[①-⑳]/.test(line);
  const parts = line
    .split(marked ? /(?=[①-⑳])/ : /(?<=。)/)
    .flatMap((part) =>
      marked && /[぀-ヿ㐀-鿿가-힯]/.test(part)
        ? [part]
        : part.split(/(?<=[.!?]["')]?)\s+(?=["(●①-⑳A-Z])/),
    );
  for (const sentence of parts.map((part) => part.trim()).filter(Boolean)) {
    if (result.length && unclosed(result[result.length - 1]))
      result[result.length - 1] += " " + sentence;
    else result.push(sentence);
  }
  return result;
}
const lowerFirst = (text) =>
  /^[A-Z][a-z]/.test(text) ? text[0].toLowerCase() + text.slice(1) : text;
// The text with a full stop at the end unless it already ends a sentence.
const endSentence = (text) => (/[.!?)]$/.test(text) ? text : text + ".");

// Union text: "you can either: A, OR: B" (PSCT) or "you can A, OR B" (older text) is two effects.
function splitOr(text) {
  const either = text.match(/^(.*?\byou can\s+)either:?\s*(.+)$/i);
  if (either) {
    const parts = either[2].split(/,?\s+OR:?\s+/);
    if (parts.length > 1)
      return parts.map((part) =>
        endSentence(either[1] + lowerFirst(part.trim().replace(/[.,]$/, ""))),
      );
  }
  const sides = text.split(/,\s+OR:?\s+/);
  if (sides.length === 2) {
    const prefix = (sides[0].match(/^(.*\byou can\s+)/i) || ["", ""])[1];
    return [
      endSentence(sides[0]),
      endSentence(prefix + lowerFirst(sides[1].replace(/\.$/, ""))),
    ];
  }
  return [text];
}

// The text split into its effects: [{text,activatable}]. Spells and Traps count every non-rule part as activatable.
export function splitEffects(text, { spellTrap = false } = {}) {
  const units = [],
    notes = [];
  // Text with circled-number marks: a line break without a mark carries on the marked effect.
  let body = clean(text);
  if (/[\u2460-\u2473]/.test(body))
    body = body.replace(/\n+(?![\u2460-\u2473\u25cf])/g, "");
  for (const line of body.split(/\n+|(?=●)/)) {
    let fresh = true;
    for (const sentence of sentences(line.replace(/^●\s*/, ""))) {
      if (CARD_LIMIT.test(sentence)) {
        notes.push(sentence);
        continue;
      }
      if (!fresh && units.length && CONTINUES.test(sentence))
        units[units.length - 1].text += " " + sentence;
      else units.push({ text: sentence });
      fresh = false;
    }
  }
  const effects = [];
  for (const unit of units)
    for (const text of splitOr(unit.text)) {
      const activatable =
        !RULE.test(text) &&
        (spellTrap ||
          /\byou can\b|[:;]|\bactivate\b|\btribute this card\b/i.test(text));
      effects.push({
        text: activatable && notes.length ? text + " " + notes.join(" ") : text,
        activatable,
      });
    }
  return effects;
}

// Searchable word stems of an effect name: lowercase, no stop words, long words cut by two letters so "destroy" matches "destroyed".
const stems = (head) => [
  ...new Set(
    String(head || "")
      .toLowerCase()
      .replace(/[^a-z0-9' ]+/g, " ")
      .split(/\s+/)
      .filter((word) => (word.length > 2 || word === "gy") && !STOP.has(word))
      .map((word) => word.replace(/'s$/, ""))
      .map((word) => (word.length > 5 ? word.slice(0, word.length - 2) : word)),
  ),
];
// True when the stem occurs at the start of a word; "gy" and "graveyard" count as the same word.
const hasStem = (text, stem) =>
  new RegExp("\\b" + stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(
    text,
  ) ||
  (stem === "gy" && /\bgraveyard\b/i.test(text)) ||
  (stem === "graveya" && /\bgy\b/i.test(text));
// How many of the name's stems appear in the text (the higher, the better the text explains the name).
export const matchScore = (head, text) =>
  stems(head).reduce((count, stem) => count + (hasStem(text, stem) ? 1 : 0), 0);

// A trigger ("At the start of the Damage Step ...:", "When this card is Summoned: ...") can't be what you activate from
// the Main Phase menu (SELECT_IDLECMD offers Ignition and Quick Effects only).
const TRIGGER =
  /^(at the (start|end) of\b|when\b|if this card (inflicts|destroys|battles|(is|was) (normal |flip |special |tribute )?(summoned|destroyed|flipped|sent|targeted|banished|discarded)\b)|during (the|each|your|your opponent's) (end|standby) phase\b)(?!.*\(quick effect\))/i;
// The part of `units` that best explains each head; parts are used once while unused ones remain. An effect with no
// name match activated from the Main Phase menu (idle[e]) skips trigger parts when another part is left.
function assign(heads, units, idle = []) {
  const pool = units
      .map((unit, i) => ({ ...unit, i }))
      .filter((unit) => unit.activatable),
    picked = new Array(heads.length).fill(null),
    used = new Set();
  const pairs = [];
  heads.forEach((head, headIndex) =>
    pool.forEach((unit) => {
      const score = matchScore(head, unit.text);
      if (score > 0) pairs.push({ e: headIndex, u: unit.i, s: score });
    }),
  );
  pairs.sort((a, b) => b.s - a.s || a.u - b.u || a.e - b.e);
  for (const pair of pairs)
    if (picked[pair.e] === null && !used.has(pair.u)) {
      picked[pair.e] = pair.u;
      used.add(pair.u);
    }
  for (let e = 0; e < heads.length; e++) {
    const at =
      picked[e] === null && idle[e]
        ? pool.find((u) => !used.has(u.i) && !TRIGGER.test(u.text))
        : null;
    if (at) {
      picked[e] = at.i;
      used.add(at.i);
    }
  }
  const rest = pool.filter((unit) => !used.has(unit.i));
  for (let headIndex = 0; headIndex < heads.length; headIndex++)
    if (picked[headIndex] === null) {
      const next = rest.shift();
      if (next) {
        picked[headIndex] = next.i;
        used.add(next.i);
      } else if (pool.length === 1) picked[headIndex] = pool[0].i;
    }
  return picked;
}

// What a description id points at: {system} or {owner,index}. Mirrors engine.description.
export function descriptionOwner(desc, { isSystem, hasCard }) {
  if (desc === undefined || desc === null || desc === "") return { none: true };
  let id;
  try {
    id = BigInt(desc);
  } catch {
    return { none: true };
  }
  if (!id) return { none: true };
  if (isSystem(String(id))) return { system: true };
  // code<<20|index (20 low bits) first, else the older code*16+index (4 low bits).
  const modern = Number(id >> 20n);
  if (modern && hasCard(modern))
    return { owner: modern, index: Number(id & 0xfffffn) };
  return { owner: Number(id >> 4n), index: Number(id & 15n) };
}

// A text in the player's language, part by part: the localized card text when it splits into as many parts as the
// English one, else the English part (official translations often word or order effects differently).
function localParts(units, local, spellTrap) {
  if (!local) return null;
  const parts = splitEffects(local, { spellTrap });
  return parts.length === units.length ? parts : null;
}
// Part i in the player's language if available, else English.
const show = (units, local, i) => local?.[i]?.text || units[i]?.text || "";

// A control change "until the End Phase" ending (Change of Heart) is listed in the End Phase chain window under the taken
// card, beside its own End Phase triggers, so the turn player picks which happens first (ocgcore processor.cpp; client_mode
// 2 = EFFECT_CLIENT_MODE_RESET, description 0). Nori, Discord 2026-12-14: under a taken Spirit monster it showed as
// "Effect 1" with the card's text, next to "Send to Hand" with the same text, like the same effect twice.
export const CONTROL_RETURN_HEAD = "Control returns";
export const CONTROL_RETURN_TEXT =
  "The effect that took control of this card ends, and it goes back to its owner. Pick this or the card's End Phase effect to choose which happens first.";
const controlReturn = (entry) => Number(entry?.clientMode) === 2;

// entries: [{description, clientMode}] for the activations of one card. ctx: {code, name(code), text(code), spellTrap(code),
// describe(desc), isSystem(key), hasCard(code), script(code), randomized(code), effectTexts(code), alias(code), union(code),
// localText(code) (null in English), localRelic(text), relics:[{key,name,text}]}
// Returns [{head, source, text, number}] in the order of `entries`.
export function effectChoices(entries, ctx) {
  const code = ctx.code,
    own = [],
    choices = entries.map(() => null);
  entries.forEach((entry, i) => {
    if (controlReturn(entry))
      choices[i] = {
        head: CONTROL_RETURN_HEAD,
        source: "",
        text: CONTROL_RETURN_TEXT,
      };
  });
  // script(code) is null when the scripts are not loaded (a Tag partner's screen): then nothing is said to come from another card.
  const rawScript = ctx.script?.(code),
    scriptKnown = rawScript != null,
    script = String(rawScript || ""),
    cardName = ctx.name(code),
    randomized = !!ctx.randomized?.(code);
  // True for this card's own code: the card, an alias of it, or another print with the same name.
  const ownCode = (otherCode) =>
    otherCode === code ||
    ctx.alias?.(code) === otherCode ||
    ctx.alias?.(otherCode) === code ||
    ctx.name(otherCode) === cardName;
  const seen = new Map();
  entries.forEach((entry, i) => {
    if (choices[i]) return;
    const where = descriptionOwner(entry.description, ctx),
      said = String(ctx.describe(entry.description) || "").trim(),
      key = String(entry.description ?? "");
    // A Union's unequip is the Union rule's "Special Summon" string (system string 2): it says Unequip.
    const head =
      ctx.union?.(code) && key === "2"
        ? "Unequip"
        : GENERIC.test(said)
          ? ""
          : said;
    // An effect one of your relics gave this card (passives.py marks each description a relic registers; user, 2026-12-14:
    // Living Monolith's "change to face-down" showed as the monster's own effect, with the monster's text). The card's own
    // effect with the same description comes first: a card registers its effects before any relic gives it one.
    const givers = ctx.granted?.(entry.description) || [],
      nth = seen.get(key) || 0;
    seen.set(key, nth + 1);
    if (givers.length) {
      const first = ownsDescription(script, where, key, ownCode) ? 1 : 0;
      if (nth >= first) {
        const r = givers[Math.min(nth - first, givers.length - 1)];
        choices[i] = { head, source: r.name, text: relicPart(r, head, ctx) };
        return;
      }
    }
    // Another card's string, from a card this card's script never names: that card gave the effect.
    if (
      scriptKnown &&
      where.owner &&
      !ownCode(where.owner) &&
      !randomized &&
      ctx.hasCard(where.owner) &&
      !script.includes(String(where.owner))
    ) {
      choices[i] = {
        head,
        source: ctx.name(where.owner),
        text: cardPart(where.owner, head, ctx),
      };
      return;
    }
    // A system string the card's own script never sets, while it is unknown which relics gave effects (no grant list): no
    // source and no text, rather than a guess. A relic that only mentions the card by name ("Kazejin") is not proof.
    if (
      where.system &&
      !ctx.granted &&
      !(scriptKnown && script.includes(`SetDescription(${key})`))
    ) {
      choices[i] = { head, source: "", text: "" };
      return;
    }
    // A randomized card's effect k uses its string k (randomizer.lua R.BuildReal; the first uses string 0) and shows that
    // effect's own text; its plain activation (a lasting card's, an Equip Spell's) shows its lasting effects (flag Dec 9,
    // 47859d3323: the effects were matched by position among those usable at the time, so the texts did not match).
    const texts = randomized ? ctx.effectTexts?.(code) : null;
    if (texts?.length) {
      // Each entry of `texts` is [text, part number, kind].
      const effectIndex =
          where.owner && ownCode(where.owner)
            ? where.index === 0
              ? 1
              : where.index >= 2
                ? where.index
                : 0
            : 0,
        effectText = effectIndex ? texts[effectIndex - 1] : null;
      if (effectText?.[0]) {
        choices[i] = {
          head,
          source: "",
          text: effectText[0],
          part: effectText[1] || effectIndex,
        };
        return;
      }
      if (where.none || where.system) {
        const lasting = texts
          .filter((effect) => effect[2] !== "activated" && effect[0])
          .sort((a, b) => a[1] - b[1]);
        choices[i] = {
          head,
          source: "",
          text:
            lasting.map((effect) => effect[0]).join(" ") ||
            clean(ctx.text(code)),
          part: lasting[0]?.[1] || 0,
        };
        return;
      }
    }
    own.push({
      i,
      head,
      key: String(entry.description ?? ""),
      idle: !!entry.idle,
    });
  });
  // Effects that share one string (a randomized card's effects all use its first string) cannot be told apart by it:
  // those go by their place on the card instead, and show "Effect N".
  for (const entry of own)
    if (own.filter((other) => other.key === entry.key).length > 1)
      entry.head = "";
  if (own.length) {
    const spellTrap = ctx.spellTrap?.(code),
      units = splitEffects(ctx.text(code), { spellTrap }),
      local = localParts(units, ctx.localText?.(code), spellTrap);
    const picked = assign(
        own.map((entry) => entry.head),
        units,
        own.map((o) => o.idle),
      ),
      active = units.filter((unit) => unit.activatable);
    // A card with no effect of its own to activate (a Normal Monster) did not give these: a relic did, though its grant
    // mark was not found. The relic whose "You can" part best fits the effect's name is named, and the card's flavor text
    // is never shown as an effect (Deds, Discord Dec 18: ~30 relic effects on one monster, each "Effect N" with its flavor
    // text; user, Dec 19: yes).
    // Only a card whose script registers no effect counts as having none: an Effect Monster in old wording (Yamata Dragon,
    // "This card returns to its owner's hand during the End Phase...") has no "You can" part but its text is its effects.
    if (!active.length && !/RegisterEffect/.test(script))
      own.forEach((o) => {
        const r = guessRelic(o.head, ctx);
        choices[o.i] = r
          ? { head: o.head, source: r.name, text: relicPart(r, o.head, ctx) }
          : { head: o.head, source: "", text: "" };
      });
    else
      own.forEach((entry, ownIndex) => {
        const unitIndex = picked[ownIndex];
        choices[entry.i] = {
          head: entry.head,
          source: "",
          text:
            unitIndex === null
              ? clean(ctx.localText?.(code) || ctx.text(code))
              : show(units, local, unitIndex),
          part: unitIndex === null ? 0 : active.indexOf(units[unitIndex]) + 1,
        };
      });
  }
  // Unnamed effects are numbered by where their text sits on the card (or by their place in the list).
  return choices.map((choice, i) => ({
    head: choice.head || "",
    source: choice.source || "",
    text: choice.text || "",
    number: choice.part || i + 1,
  }));
}
// Whether the card's own script registers an effect with this description (a system string it sets, or its own string).
function ownsDescription(script, where, key, ownCode) {
  if (where.system)
    return [...script.matchAll(/SetDescription\(\s*(\d+)\s*\)/g)].some(
      (m) => m[1] === key,
    );
  return !!where.owner && ownCode(where.owner);
}
// passives.py marks every description a relic gives a card: "SetDescription(1153) --[[grant:living_monolith]]".
// Returns {description (as the core sends it): [relic keys in script order]}; aux.Stringid(code,n) is code<<20|n.
export function relicGrants(passives) {
  const out = {};
  for (const m of String(passives || "").matchAll(
    /SetDescription\((?:(\d+)|aux\.Stringid\((\d+),(\d+)\))\) --\[\[grant:([\w-]+)\]\]/g,
  )) {
    const d = String(
      m[1] ? BigInt(m[1]) : (BigInt(m[2]) << 20n) | (BigInt(m[3]) & 0xfffffn),
    );
    if (!(out[d] ||= []).includes(m[4])) out[d].push(m[4]);
  }
  return out;
}
// The part of a card's text that best explains `head` (the whole text when none shares a word).
function cardPart(owner, head, ctx) {
  const spellTrap = ctx.spellTrap?.(owner),
    units = splitEffects(ctx.text(owner), { spellTrap }),
    local = localParts(units, ctx.localText?.(owner), spellTrap);
  const best = units
    .map((unit, i) => ({ i, s: matchScore(head, unit.text) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)[0];
  return best && best.s > 0
    ? show(units, local, best.i)
    : clean(ctx.localText?.(owner) || ctx.text(owner));
}
// The relic that most likely gave an effect named `head`: its "You can" parts share the most words with it (none when no
// relic shares a word, or the effect has no name).
function guessRelic(head, ctx) {
  if (!head) return null;
  let best = null,
    score = 0;
  for (const r of ctx.relics || []) {
    for (const u of splitEffects(r.text, { spellTrap: true }))
      if (/\byou can\b/i.test(u.text)) {
        const s = matchScore(head, u.text);
        if (s > score) {
          score = s;
          best = r;
        }
      }
  }
  return best;
}
// The sentence of a relic text that best matches `head`, in the player's language when it lines up.
function relicPart(relic, head, ctx) {
  const units = splitEffects(relic.text, { spellTrap: true }),
    local = localParts(units, ctx.localRelic?.(relic.text), true);
  // An effect a relic gives to activate is one of its "You can" parts: those first (Living Monolith's effect is named
  // "Set", which its lasting "...Summoned or Set." sentence also says).
  const all = units.map((unit, i) => ({ u: unit, i })),
    can = all.filter(({ u }) => /\byou can\b/i.test(u.text)),
    pool = can.length ? can : all;
  const best = pool
    .map(({ u: unit, i }) => ({ i, s: matchScore(head, unit.text) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)[0];
  if (best && best.s > 0) return show(units, local, best.i);
  return can.length === 1
    ? show(units, local, can[0].i)
    : ctx.localRelic?.(relic.text) || relic.text;
}

// Summoning procedures (Discord, 2026-11-29: a card had two summon conditions, one from Dragon Lord's Decree). The core
// lists the card once per procedure and then asks which with a SELECT_OPTION of the procedures' descriptions: no
// description or the card's own string is its own condition; another card's string is that card's; a system string
// (Decree's 1104) is the relic that can summon this card: the active relic whose text says "Special Summon" and fits the
// card best (its quoted name, its Type, Attribute, Fusion/Ritual frame, "Level N or higher").
// facts(code): {race, attribute, level, type}. Returns [{own, source, text}] in the order of `options`.
export function procedureChoices(options, ctx) {
  const code = ctx.code,
    cardName = ctx.name(code),
    rawScript = ctx.script?.(code),
    scriptKnown = rawScript != null,
    script = String(rawScript || ""),
    facts = ctx.facts?.(code) || {};
  const spellTrap = false,
    units = splitEffects(ctx.text(code), { spellTrap }),
    local = localParts(units, ctx.localText?.(code), spellTrap);
  const rule = units
    .map((u, i) => ({ u, i }))
    .filter(
      ({ u }) =>
        /summon/i.test(u.text) &&
        (RULE.test(u.text) ||
          /special summon (this card|it)\b|can be special summoned|must (first )?be special summoned/i.test(
            u.text,
          )),
    );
  const ownText = rule.map(({ i }) => show(units, local, i)).join(" ");
  // Discord Dec 19 #29 (GreenZanbato): a relic with several summoning sentences (Oblivion Fusion Destruction: from the Deck,
  // then from the GY) gives one procedure per sentence, in its text's order; each was shown once, so its second procedure
  // borrowed another relic's name and the first sentence's text.
  const usedRelics = new Set(),
    relicUses = new Map();
  let ownTaken = false;
  const summonParts = (r) => {
    const units = splitEffects(r.text, { spellTrap: true });
    return {
      units,
      parts: units
        .map((u, i) =>
          /\byou can\b/i.test(u.text) &&
          /\b(?:special|fusion|ritual) summon/i.test(u.text)
            ? i
            : -1,
        )
        .filter((i) => i >= 0),
    };
  };
  const take = (r) => {
    const n = relicUses.get(r.name) || 0,
      { units, parts } = summonParts(r);
    relicUses.set(r.name, n + 1);
    if (n + 1 >= Math.max(1, parts.length)) usedRelics.add(r.name);
    if (parts.length < 2) return relicPart(r, "Special Summon", ctx);
    return show(
      units,
      localParts(units, ctx.localRelic?.(r.text), true),
      parts[Math.min(n, parts.length - 1)],
    );
  };
  return options.map((desc) => {
    // A system-string procedure (Dragon Lord's Decree's 1104) is one of the relics that register it (passives.py grant
    // marks), when those are known: a relic whose text only fits the card did not give it (user, 2026-12-14).
    const where = descriptionOwner(desc, ctx),
      givers =
        where.system && ctx.granted
          ? new Set(ctx.granted(desc).map((r) => r.name))
          : null;
    const fits = () =>
      (ctx.relics || [])
        .filter(
          (relic) =>
            !usedRelics.has(relic.name) && (!givers || givers.has(relic.name)),
        )
        .map((relic) => ({
          r: relic,
          s: relicFit(relic.text, cardName, facts),
        }))
        .filter((fit) => fit.s > 0 || (givers && givers.size === 1))
        .sort((a, b) => b.s - a.s);
    // No description and no summoning rule in the card's text (Black Chaos Rite on Dark Magician of Chaos): a relic's.
    if (
      !ownTaken &&
      ((where.none && (ownText || !fits().length)) ||
        (where.owner &&
          (where.owner === code ||
            ctx.name(where.owner) === cardName ||
            ctx.randomized?.(code))))
    ) {
      ownTaken = true;
      return { own: true, source: "", text: ownText };
    }
    if (
      scriptKnown &&
      where.owner &&
      ctx.hasCard(where.owner) &&
      ctx.name(where.owner) !== cardName &&
      !script.includes(String(where.owner))
    )
      return {
        own: false,
        source: ctx.name(where.owner),
        text: cardPart(where.owner, "Special Summon", ctx),
      };
    const relic = fits()[0];
    if (relic) return { own: false, source: relic.r.name, text: take(relic.r) };
    if (!ownTaken) {
      ownTaken = true;
      return { own: true, source: "", text: ownText };
    }
    return { own: false, source: "", text: "" };
  });
}
// How well a relic text (one that Special Summons) fits a card: +5 its quoted name, +2 per matching Type, +1 Attribute,
// +2 Fusion/Ritual frame, +1 for a satisfied "Level N or higher/lower"; 0 when it cannot apply.
export function relicFit(
  text,
  name,
  { race = "", attribute = "", level = 0, type = "" } = {},
) {
  // Discord Dec 19 #29 (GreenZanbato): a relic that only Special Summons Tokens (Machine Duplication's Clone Token) never
  // summons this card; it was named on XYZ-Dragon Cannon's Extra Deck summon for its Machine Type.
  if (
    !/special summon/i.test(
      String(text || "").replace(
        /Special Summon (?:\d+|an?|one|two|three|as many)\b[^.;:]*?Tokens?\b/gi,
        "",
      ),
    )
  )
    return 0;
  let score = 0;
  if (name && text.includes(`"${name}"`)) score += 5;
  for (const word of String(race)
    .split(/\s*\/\s*/)
    .filter(Boolean))
    if (new RegExp(`\\b${word}\\b`, "i").test(text)) score += 2;
  if (attribute && new RegExp(`\\b${attribute}\\b`).test(text)) score += 1;
  for (const frame of ["Fusion", "Ritual"])
    if (
      type.includes(frame) &&
      new RegExp(`\\b${frame} Monster`, "i").test(text)
    )
      score += 2;
  const higher = text.match(/Level (\d+) or higher/i),
    lower = text.match(/Level (\d+) or lower/i);
  if (higher) {
    if (level < Number(higher[1])) return 0;
    score += 1;
  }
  if (lower) {
    if (level > Number(lower[1])) return 0;
    score += 1;
  }
  return score;
}

// The core's option question while a card resolves (user, 2026-12-10: "make sure that effects that activate and let you
// choose between two or more effects actually also show what the effects are you are choosing between"). The prompt
// showed only each option's string ("1: Gain 700 ATK"). Each option now also shows the card text it stands for, word for
// word, in the player's language when the translation lines up (English otherwise):
//  - the card lists its effects as ● bullets and the option strings line up one to one with them (Dark Scorpions, Enemy
//    Controller, Fuh-Rin-Ka-Zan ...): each option shows its own bullet; the lines before the bullets (who chooses, when)
//    are the context above the options, and a bracketed note after them goes with every bullet;
//  - all options point at one bullet (Dark Scorpion - Chick the Yellow's top or bottom): that bullet is the context;
//  - otherwise (7 Completed's ATK or DEF, Mooyan Curry's player, a Monster/Spell/Trap call): the whole text is the context;
//  - another card's string, from a card the resolving card's script never names (Pyro Clock of Destiny lists the turn
//    counts on the field): "From <that card>" with that card's matching text.
// ctx as for effectChoices; ctx.code is the resolving card (0 when unknown: the first option's card stands in).
// Returns {items:[{head,source,text}],context}; head is '' when the option has no name of its own.
const GENERIC_OPTION =
  /^(activate|activate effect|resolve effect|effect|use effect|chain|(select|choose) (an? )?effect)$/i;
// joinTail: lines after the last bullet carry it on (translations often put "It gains 500 ATK." on its own line; the
// English text has no such line then). Otherwise only a bracketed note after the bullets is kept (Mausoleum of the
// Emperor's "(This is their one Normal Summon/Set ...)", which is about every bullet); other lines are effects of their own.
// Splits a card text with ● bullets into {intro, bullets, note, tail}; null when there are fewer than two bullets.
export function bulletParts(text, joinTail = false) {
  const lines = clean(text)
      .split(/\n+|(?=●)/)
      .map((line) => line.trim())
      .filter(Boolean),
    first = lines.findIndex((line) => line.startsWith("●"));
  if (first < 0) return null;
  const last = lines.map((line) => line.startsWith("●")).lastIndexOf(true),
    intro = lines.slice(0, first).join(" "),
    bullets = [];
  let note = "",
    tail = false;
  lines.slice(first).forEach((line, offset) => {
    // Necklace of Command's older text ends its first bullet with "OR".
    if (line.startsWith("●")) {
      bullets.push(line.replace(/^●\s*/, "").replace(/,?\s+OR:?$/, ""));
      return;
    }
    if (/^[(（]/.test(line)) {
      note = note ? note + " " + line : line;
      return;
    }
    if (first + offset < last) {
      bullets[bullets.length - 1] += " " + line;
      return;
    }
    tail = true;
    if (joinTail && !/^[\u2460-\u2473]/.test(line))
      bullets[bullets.length - 1] += " " + line;
  });
  return bullets.length > 1 ? { intro, bullets, note, tail } : null;
}
// Builds the option prompt texts described above GENERIC_OPTION. options: the SELECT_OPTION description ids shown.
export function optionChoices(options, ctx) {
  const owners = options.map((desc) => descriptionOwner(desc, ctx));
  const code =
    ctx.code && ctx.hasCard(ctx.code)
      ? ctx.code
      : owners.find((where) => where.owner && ctx.hasCard(where.owner))
          ?.owner || 0;
  const rawScript = ctx.script?.(code),
    scriptKnown = rawScript != null,
    script = String(rawScript || ""),
    cardName = code ? ctx.name(code) : "",
    randomized = !!(code && ctx.randomized?.(code));
  // This card's own code, as in the entry list above.
  const ownCode = (otherCode) =>
    otherCode === code ||
    ctx.alias?.(code) === otherCode ||
    ctx.alias?.(otherCode) === code ||
    (!!cardName && ctx.name(otherCode) === cardName);
  const items = options.map(() => null),
    own = [];
  options.forEach((desc, i) => {
    const said = String(ctx.describe(desc) || "")
        .trim()
        .replace(/^●\s*/, ""),
      head = GENERIC_OPTION.test(said) ? "" : said,
      where = owners[i];
    if (
      scriptKnown &&
      where.owner &&
      code &&
      !ownCode(where.owner) &&
      !randomized &&
      ctx.hasCard(where.owner) &&
      !script.includes(String(where.owner))
    ) {
      // Without a string of its own the option is named after that card (Lightforce Sword's turn count has none).
      items[i] = {
        head: head || ctx.name(where.owner),
        source: head ? ctx.name(where.owner) : "",
        text: cardPart(where.owner, head, ctx),
      };
      return;
    }
    own.push({ i, head });
  });
  let context = "";
  if (own.length) {
    const english = code ? clean(ctx.text(code)) : "",
      localWhole = code ? clean(ctx.localText?.(code) || "") : "",
      whole = localWhole || english;
    const parts = bulletParts(english),
      localBullets =
        parts && localWhole ? bulletParts(localWhole, !parts.tail) : null;
    const local =
        localBullets && localBullets.bullets.length === parts.bullets.length
          ? localBullets
          : null,
      shown = local || parts;
    // Bullet `index` with the text's shared note after it.
    const withNote = (index) =>
      shown.bullets[index] + (shown.note ? " " + shown.note : "");
    let done = false;
    if (parts) {
      // picked: option index (in `own`) -> its bullet indexes. A pair is {k: option index, u: bullet index, s: score}.
      const bulletCount = parts.bullets.length,
        picked = new Map(),
        used = new Set(),
        pairs = [];
      // A tie goes to the bullet the option's words cover best (Half or Nothing's "End the Battle Phase" is its own bullet,
      // not the one that ends "until the end of the Battle Phase"), then to the bullet in the option's own place.
      own.forEach((option, optionIndex) => {
        if (option.head)
          parts.bullets.forEach((bullet, bulletIndex) => {
            const score = matchScore(option.head, bullet);
            if (score > 0)
              pairs.push({
                k: optionIndex,
                u: bulletIndex,
                s:
                  score +
                  matchScore(bullet, option.head) /
                    Math.max(1, stems(bullet).length),
              });
          });
      });
      pairs.sort(
        (a, b) =>
          b.s - a.s ||
          Math.abs(a.u - a.k) - Math.abs(b.u - b.k) ||
          a.u - b.u ||
          a.k - b.k,
      );
      for (const pair of pairs)
        if (!picked.has(pair.k) && !used.has(pair.u)) {
          picked.set(pair.k, [pair.u]);
          used.add(pair.u);
        }
      // Kunai with Chain's "Activate both of these effects" is both bullets.
      own.forEach((option, optionIndex) => {
        if (
          !picked.has(optionIndex) &&
          bulletCount === 2 &&
          /\bboth\b/i.test(option.head)
        )
          picked.set(optionIndex, [0, 1]);
      });
      // Options without a name of their own take the bullets left, in order, when there is one bullet per option.
      if (own.length === bulletCount) {
        const rest = parts.bullets
          .map((_, bulletIndex) => bulletIndex)
          .filter((bulletIndex) => !used.has(bulletIndex));
        own.forEach((option, optionIndex) => {
          if (!picked.has(optionIndex) && !option.head && rest.length)
            picked.set(optionIndex, [rest.shift()]);
        });
      }
      if (own.every((_, optionIndex) => picked.has(optionIndex))) {
        own.forEach((option, optionIndex) => {
          items[option.i] = {
            head: option.head,
            source: "",
            text: picked.get(optionIndex).map(withNote).join("\n"),
          };
        });
        context = shown.intro;
        done = true;
      } else {
        // Every named option's best bullet is the same one: the options are choices inside that effect.
        const best = own
          .filter((option) => option.head)
          .map((option) => {
            const scores = parts.bullets.map((bullet) =>
                matchScore(option.head, bullet),
              ),
              top = Math.max(...scores);
            return top > 0 && scores.indexOf(top) === scores.lastIndexOf(top)
              ? scores.indexOf(top)
              : -1;
          });
        if (
          best.length &&
          best.every(
            (bulletIndex) => bulletIndex >= 0 && bulletIndex === best[0],
          )
        ) {
          context = withNote(best[0]);
          own.forEach((option) => {
            items[option.i] = { head: option.head, source: "", text: "" };
          });
          done = true;
        }
      }
    }
    // A randomized card with several effects: the effect whose words the options share most, not the whole card.
    const texts =
      !done && randomized
        ? (ctx.effectTexts?.(code) || []).map((t) => t?.[0]).filter(Boolean)
        : [];
    if (texts.length > 1) {
      const score = (t) =>
          own.reduce((n, o) => n + (o.head ? matchScore(o.head, t) : 0), 0),
        best = texts.map((t) => ({ t, s: score(t) })).sort((a, b) => b.s - a.s);
      if (best[0].s > 0 && best[0].s > (best[1]?.s || 0)) {
        context = best[0].t;
        own.forEach((o) => {
          items[o.i] = { head: o.head, source: "", text: "" };
        });
        done = true;
      }
    }
    if (!done) {
      context = whole;
      own.forEach((option) => {
        items[option.i] = { head: option.head, source: "", text: "" };
      });
    }
  }
  return { items, context };
}
