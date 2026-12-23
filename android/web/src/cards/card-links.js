// Imported by mobile.js. Builds the HTML for linked effect text (cardTextHtml) and for the pack summary (packSummaryHtml);
// the click handling for a.card-link (data-card-link / data-pack-term) lives in mobile.js.
// Clickable card text (user's idea, 2026-11-16). In the inspection window, the effect text's monster Types, Attributes,
// "Level N" and quoted names become links while a deck editor or the Collection is behind the window. A tap closes the
// window and sets that screen's search (card-search.js) to the link. Links only get a dotted underline: keyword
// highlights in card text were turned down on 2026-11-03.
// i18n.js translates whole text nodes and links split them, so the text is translated here and marked data-no-i18n.
// Terms are matched in the shown language; the search always gets the English value it filters by.
import { t, currentLanguage } from "../core/i18n.js";
import { TYPES } from "./card-genres.js";
const esc = (text) =>
  String(text ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ],
  );
// Escapes a string for use inside a RegExp.
const reEsc = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const ATTRIBUTES = [
  "EARTH",
  "WATER",
  "FIRE",
  "WIND",
  "LIGHT",
  "DARK",
  "DIVINE",
];
// Quote pairs used by the 9 languages' card texts.
const QUOTES = [
  ['"', '"'],
  ["“", "”"],
  ["„", "“"],
  ["«", "»"],
  ["「", "」"],
  ["『", "』"],
];
let cache = null;

// Builds (and caches per language and content) one big regex over quoted names, "Level N" and the Type/Attribute words,
// plus the maps from shown words back to the English values the search filters by. The regex groups are: 1 = a quoted
// name (with one inner group per quote style), then the Level number, then the Type/Attribute word, which is why
// cardTextHtml reads match[2 + quotes] and match[3 + quotes].
function build(content) {
  const lang = currentLanguage();
  if (cache?.lang === lang && cache.content === content) return cache;
  const races = [
    ...new Set(
      content.cards
        .filter((card) => card.data?.type & 1 && card.race)
        .map((card) => card.race),
    ),
  ];
  const terms = new Map();
  for (const race of races) terms.set(t(race), ["race", race]);
  for (const attribute of ATTRIBUTES)
    terms.set(t(attribute), ["attribute", attribute]);
  // Quoted names map back to the English card or archetype name the search reads.
  const names = new Map();
  for (const card of content.cards) names.set(t(card.name), card.name);
  for (const archetype of content.archetypes || [])
    if (!names.has(t(archetype.name)))
      names.set(t(archetype.name), archetype.name);
  // Chinese, Japanese and Korean words run together, so those languages match without word edges.
  const cjk = ["ja", "ko", "zh", "zh-tw"].includes(lang),
    before = cjk ? "" : "(?<![\\p{L}\\p{N}-])",
    after = cjk ? "" : "(?![\\p{L}\\p{N}])";
  const words = [...terms.keys()]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map(reEsc)
    .join("|");
  const quoted = QUOTES.map(
    ([open, close]) =>
      `${reEsc(open)}\\s?([^${reEsc(close)}${reEsc(open)}\\n]{2,60}?)\\s?${reEsc(close)}`,
  ).join("|");
  const re = new RegExp(
    `(${quoted})|${before}${reEsc(t("Level"))}\\s?(\\d{1,2})${after}|${before}(${words})${after}`,
    "gu",
  );
  return (cache = { lang, content, terms, names, re, quotes: QUOTES.length });
}

// Effect text as HTML: translated, escaped, with links. `linked` false gives the plain translated text.
export function cardTextHtml(text, content, linked) {
  const shown = t(text);
  if (!linked || !content?.cards) return esc(shown);
  const { terms, names, re, quotes } = build(content);
  const found = [];
  for (const match of shown.matchAll(re)) {
    let kind,
      value,
      label = match[0];
    if (match[1] !== undefined) {
      const name = match
        .slice(2, 2 + quotes)
        .find((group) => group !== undefined);
      kind = "name";
      value = names.get(name) ?? name;
    } else if (match[2 + quotes] !== undefined) {
      kind = "level";
      value = match[2 + quotes];
    } else {
      [kind, value] = terms.get(match[3 + quotes]) || [];
      if (!kind) continue;
    }
    let at = match.index,
      end = at + label.length,
      prev = found.at(-1);
    // "Level 4 or lower" / "or higher" filters the whole range (English card text).
    if (kind === "level") {
      const more = /^ or (lower|less|higher|more)\b/.exec(shown.slice(end));
      if (more) {
        value = /lower|less/.test(more[1]) ? `1-${value}` : `${value}-12`;
        end += more[0].length;
      }
    }
    // A condition made of several parts ("EARTH Warrior", "Level 4 DARK Spellcaster") is one link that filters for
    // every part (Tex on Discord, Dec 18; user, Dec 19). Parts touch or sit one space apart, each kind once.
    if (
      prev &&
      COMBINE.has(kind) &&
      prev.parts.every(([k]) => COMBINE.has(k) && k !== kind) &&
      /^\s?$/.test(shown.slice(prev.end, at))
    ) {
      prev.parts.push([kind, value]);
      prev.end = end;
      continue;
    }
    found.push({ at, end, parts: [[kind, value]] });
  }
  let out = "",
    last = 0;
  for (const { at, end, parts } of found) {
    const [kind, value] =
      parts.length > 1
        ? ["combo", parts.map(([k, v]) => `${k}=${v}`).join(";")]
        : parts[0];
    out +=
      esc(shown.slice(last, at)) +
      `<a href="#" class="card-link" data-card-link="${kind}" data-value="${esc(value)}">${esc(shown.slice(at, end))}</a>`;
    last = end;
  }
  return out + esc(shown.slice(last));
}
const COMBINE = new Set(["attribute", "race", "level"]);

// The search a link sets: only that filter (or, for a combined condition, each of its parts), replacing any other.
export const linkSearch = ({ cardLink, value }) => ({
  effects: [],
  ...(cardLink === "name"
    ? { q: value }
    : cardLink === "combo"
      ? Object.fromEntries(
          String(value)
            .split(";")
            .map((p) => p.split("="))
            .filter(([k, v]) => COMBINE.has(k) && v),
        )
      : { [cardLink]: value }),
});

// Pack details window (CITYDRIVER on Discord, 2026-11-19): the summary (experience-ui.js packSummary, from
// pack-summary.js parts) with each Type, Attribute, archetype and Support theme a link. A link carries the English
// term in data-value, so the pack filter works in every language. Translated here as one run per piece, built the way
// tools/i18n/add_nov18_pack_summary_terms.mjs composes the whole sentence; mark the host data-no-i18n.
// `base` is a Millennium Puzzle pack's own sentence (pack-inspection.js), shown before its archetype list.
export function packSummaryHtml(parts, base = "") {
  if (!parts) return "";
  const cjk = ["ja", "zh", "zh-tw"].includes(currentLanguage()),
    sep = cjk ? "、" : ", ",
    end = cjk ? "。" : ". ";
  // A translated label followed by a space (a CJK label ending in a full-width colon needs none).
  const label = (english) => {
      const text = t(english);
      return esc(text.endsWith("：") ? text : text + " ");
    },
    tip = esc(t("Show only these cards from this pack"));
  // Discord Dec 20 (BarriaKarl, Sonnybc, Nori; user: "just show them in the pack description instead of using the words
  // for them"): Types and Attributes are their icons, still filter links; the word is the icon's name and tooltip.
  const icon = (kind, value) => {
    if (kind === "attribute")
      return `assets/icons/attribute-orbs/${String(value).toLowerCase()}.png`;
    const file =
      kind === "race" && TYPES[String(value).replace(/[^a-z]/gi, "")];
    return file ? `assets/icons/yugipedia/${file}` : "";
  };
  // One filter link: data-pack-term names the filter (race, attribute, series ...), data-value the English term.
  const link = (kind, value) => {
    const src = icon(kind, value),
      word = esc(t(value));
    return src
      ? `<a href="#" role="button" class="card-link pack-term pack-term-icon" data-pack-term="${kind}" data-value="${esc(value)}" title="${word}" aria-label="${word}" aria-pressed="false"><img src="${src}" alt="" loading="lazy" decoding="async"></a>`
      : `<a href="#" role="button" class="card-link pack-term" data-pack-term="${kind}" data-value="${esc(value)}" title="${tip}" aria-pressed="false">${word}</a>`;
  };
  const list = (kind, values) =>
    values
      .map((value) => link(kind, value))
      .join(kind === "race" || kind === "attribute" ? " " : sep);
  if (base)
    return `<span>${esc(t(base))}</span>${parts.series.length ? ` ${label("Archetypes:")}${list("series", parts.series)}` : ""}`;
  let out = "";
  if (parts.attributes.length) {
    // One whole sentence ("Attributes: LIGHT, DARK."), its Attribute words then turned into links.
    let sentence = esc(t(`Attributes: ${parts.attributes.join(", ")}.`));
    let from = 0;
    for (const attribute of parts.attributes) {
      const word = esc(t(attribute)),
        at = sentence.indexOf(word, from);
      if (at < 0) continue;
      const html = link("attribute", attribute);
      sentence =
        sentence.slice(0, at) + html + sentence.slice(at + word.length);
      from = at + html.length;
    }
    sentence = sentence
      .replace(/(<\/a>)(?:, ?|、)(?=<a )/g, "$1 ")
      .replace(/(<\/a>)\s*[.。]\s*$/, "$1"); // icons, not a list of words
    out += sentence + "<br>";
  }
  if (parts.types.length)
    out += label("Main monster types:") + list("race", parts.types) + "<br>";
  if (parts.series.length)
    out += label("Archetypes:") + list("series", parts.series) + end;
  out +=
    label("Support:") +
    (parts.themes.length
      ? list("theme", parts.themes)
      : esc(t("mixed monsters, Spells and Traps")));
  out += translateWith(". {0} different cards. Click to inspect.", parts.count);
  // The rest of the pack's Types, each a filter link too (CITYDRIVER, 2026-11-26).
  if (parts.otherTypes?.length)
    out += `<br><span class="pack-other-types">${label("Other monster types:")}${list("race", parts.otherTypes)}</span>`;
  return out;
}

// Pack window (user, Dec 23): the pack's description (pack-descriptions.js), then "Archetypes: 12 × Toon, ..." and
// "Types and attributes: 40 [icon] ...", every name or icon still the filter link it was, each with how many of the
// pack's cards it shows (pack-summary.js packTermCounts). A pack with no description shows only the two count lines.
export function packDetailsHtml(counts, description = "") {
  if (!counts) return "";
  const label = (en) => {
    const v = t(en);
    return esc(v.endsWith("：") ? v : v + " ");
  };
  const tip = esc(t("Show only these cards from this pack"));
  const icon = (kind, value) => {
    if (kind === "attribute")
      return `assets/icons/attribute-orbs/${String(value).toLowerCase()}.png`;
    const file = TYPES[String(value).replace(/[^a-z]/gi, "")];
    return file ? `assets/icons/yugipedia/${file}` : "";
  };
  const link = (kind, value) => {
    const src = kind === "series" ? "" : icon(kind, value),
      word = esc(t(value));
    return src
      ? `<a href="#" role="button" class="card-link pack-term pack-term-icon" data-pack-term="${kind}" data-value="${esc(value)}" title="${word}" aria-label="${word}" aria-pressed="false"><img src="${src}" alt="" loading="lazy" decoding="async"></a>`
      : `<a href="#" role="button" class="card-link pack-term" data-pack-term="${kind}" data-value="${esc(value)}" title="${tip}" aria-pressed="false">${word}</a>`;
  };
  const cjk = ["ja", "zh", "zh-tw"].includes(currentLanguage()),
    sep = cjk ? "、" : ", ";
  let out = description
    ? `<span class="pack-description">${esc(t(description)).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")}</span>`
    : "";
  if (counts.series.length)
    out += `<span class="pack-count-line"><b>${label("Archetypes:")}</b>${counts.series
      .map(
        ([name, n]) =>
          `<span class="pack-count">${n} × ${link("series", name)}</span>`,
      )
      .join(sep)}</span>`;
  const terms = [
    ...counts.races.map(([v, n]) => ["race", v, n]),
    ...counts.attributes.map(([v, n]) => ["attribute", v, n]),
  ];
  if (terms.length)
    out += `<span class="pack-count-line pack-count-icons"><b>${label("Types and attributes:")}</b>${terms
      .map(
        ([kind, v, n]) =>
          `<span class="pack-count">${n} ${link(kind, v)}</span>`,
      )
      .join(" ")}</span>`;
  return out;
}

// A "{0}" pattern translated through i18n.js, then filled with HTML (already escaped) or a number.
// Each slot travels as a word no dictionary holds, so the pattern still matches and the slot comes back unchanged.
export function translateWith(en, ...values) {
  const slot = (index) => `Xpackslot${index}x`;
  let html = esc(t(en.replace(/\{(\d+)\}/g, (_, index) => slot(index))));
  values.forEach((value, index) => {
    html = html.split(slot(index)).join(String(value));
  });
  return html;
}
