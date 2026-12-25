// Reads a deck shared as text, from other simulators and deck sites, for the Godot screen's "paste" buttons:
//   ydke://…!…!…!       main, extra and side deck, each its card numbers in base64
//   an Omega code       base64 of deflated bytes: how many cards the main and extra deck have together, how many the side
//                       deck, then the card numbers
//   a .ydk file's text  a card number per line, the parts under #main, #extra and !side
//   a list of names     "3 Blue-Eyes White Dragon" or "3x …" per line
// The side deck is left out: Free Duels are single duels.
const YDKE = /ydke:\/\/([\w+/=-]*)!([\w+/=-]*)!/i;
const BASE64 = /^[\w+/=-]{8,}$/;
const NUMBER_SIZE = 4; // bytes of a card number
const OMEGA_HEAD = 2; // bytes before the first number
const NAMED = /^(?:(\d)\s*x?\s+)?(.+?)$/i;
const SIDE = /^(?:!side|side(?: deck)?:?)$/i;

function toBytes(base64) {
  const text = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(text, (letter) => letter.charCodeAt(0));
}

// The card numbers in bytes, from `start` on, at most `count`.
function numbers(bytes, start = 0, count = Infinity) {
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  const codes = [];
  for (
    let at = start;
    at + NUMBER_SIZE <= bytes.length && codes.length < count;
    at += NUMBER_SIZE
  )
    codes.push(view.getUint32(at, true));
  return codes;
}

async function omegaNumbers(text) {
  const packed = new Blob([toBytes(text)])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  const bytes = new Uint8Array(await new Response(packed).arrayBuffer());
  return numbers(bytes, OMEGA_HEAD, bytes[0]);
}

// The numbers and names of a list, a card per line.
function listed(text) {
  const wanted = [];
  for (const line of text.split(/\r?\n/).map((one) => one.trim())) {
    if (SIDE.test(line)) break;
    if (!line || line.startsWith("#")) continue;
    if (/^\d+$/.test(line)) wanted.push(Number(line));
    else {
      const [, copies = 1, name] = NAMED.exec(line);
      wanted.push(...Array(Number(copies)).fill(name));
    }
  }
  return wanted;
}

async function read(text) {
  const parts = YDKE.exec(text);
  if (parts) return parts.slice(1).flatMap((part) => numbers(toBytes(part)));
  if (BASE64.test(text) && !/^\d+$/.test(text)) return omegaNumbers(text);
  return listed(text);
}

// cards: Map of id to card; artworks: {number of another artwork: the card's own}. Returns the ids of the deck's cards and
// how many the game does not know; no ids when the text is not a deck.
export async function readDeckCode(text, cards, artworks) {
  let wanted;
  try {
    wanted = await read(text.trim());
  } catch {
    wanted = []; // neither base64 nor deflated
  }
  const byName = new Map(
    [...cards.values()].map((card) => [card.name.toLowerCase(), card.id]),
  );
  const found = wanted
    .map((one) =>
      typeof one === "string"
        ? byName.get(one.toLowerCase())
        : (artworks[one] ?? one),
    )
    .filter((id) => cards.has(id));
  return { found, unknown: wanted.length - found.length };
}
