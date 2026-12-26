// The roguelike run as screens for Godot: campaignScreen() turns the run (game/core/mobile_backend.py state()) and the
// page the player is on into plain JSON that android/godot/scripts/run_screen.gd draws. No rules here: prices and limits
// come from the web client's own helpers, and Python checks every action.
//
// A screen: {page, title, note, stats: [[label, value]], sections: [{title, items, big}], buttons, back}
// Items and buttons: campaign-items.js; an item with a `verb` opens a closer look first, whose button says that word, and
// `extras` are further buttons there. A page with `find` has a search field whose text is sent as [find, text]; `search`
// narrows the list on the spot. page "deck" lets the player pick from the pool: {pool, selected, min, max}.
import { levelDescription } from "../campaign/challenge-level.js";
import {
  rememberedLevel,
  unlockedLevel,
} from "../campaign/difficulty-preference.js";
import {
  loadoutCharacter,
  loadoutList,
  loadoutLockText,
  loadoutUnlocked,
} from "../campaign/loadouts.js";
import { bossRerollPrice, canPeekDeck } from "../campaign/opponent-access.js";
import { isBossRound, runLength, shopOpen } from "../campaign/run-shape.js";
import { deckMaximum, deckMinimum, fixedDeck } from "../deck/deck-minimum.js";
import { canSkipShadow, endlessAllowed } from "../mods/mod-modes-ui.js";
import { curseDescription, shopRerollPrice } from "../packs/experience-ui.js";
import { pendingCardChoice } from "../relics/pending-choices.js";
import { revealPrice } from "../relics/jar-relics.js";
import { relicBanishPrice } from "../relics/relic-lock.js";
import { hasXray } from "../shop/xray-glasses.js";
import {
  PACK_CARDS,
  button,
  cardItem,
  packItem,
  personItem,
  relicItem,
  wordItem,
} from "./campaign-items.js";

import {
  keepScreen,
  legacyButton,
  legacyCount,
  legacyScreen,
} from "./legacy-screens.js";

const REWARD_REROLL = 15; // reward_slots.PRICE
// The price of up to ORDER_CARDS cards of the player's choice, and how much dearer each order of a run makes the next one
// (game/run/all_eras.py).
const ORDER_PRICE = 100;
const ORDER_PRICE_STEP = 50;
const ORDER_CARDS = 3; // all_eras.PICK_CARDS
const ORDER_SHOWN = 60; // cards found that the order book lists, and how many more each time
const LP_PER_COIN = 10; // Blood Toll: coins are paid in LP (payment.py)
const COIN_FACES = [
  ["Heads", 1],
  ["Tails", 0],
];
const DIE_FACES = [1, 2, 3, 4, 5, 6].map((face) => [String(face), face]);

export const NO_ORDER = { find: "", cards: [], shown: ORDER_SHOWN };

const paysInLP = (run) => run.artifacts.includes("cursed_blood_toll");
const canPay = (run, cost) =>
  cost <= 0 ||
  (paysInLP(run) ? run.lp - cost * LP_PER_COIN >= 1 : run.gold >= cost);
const priceText = (run, cost) =>
  !cost ? "Free" : paysInLP(run) ? `${cost * LP_PER_COIN} LP` : `${cost} coins`;
const paid = (run, label, cost, send, more = {}) =>
  button(`${label}  ·  ${priceText(run, cost)}`, send, {
    disabled: !canPay(run, cost),
    ...more,
  });
const show = (page) => ["show", page];
const words = (key) =>
  key.replace(/_/g, " ").replace(/^./, (letter) => letter.toUpperCase());

function stats(run) {
  return [
    ["LP", run.lp],
    ["COINS", run.gold],
    [
      run.loop ? `LOOP ${run.loop + 1} · DUEL` : "DUEL",
      `${Math.min(run.round + 1, runLength(run))} / ${runLength(run)}`,
    ],
  ];
}

// --- before a run ---

// How a locked duelist joins and how far the player is: {text, value, target}. A downloaded duelist's lock names an
// achievement (game/modding/mod_unlocks.py), the game's own have one by their number (achievement_model.py).
function unlockOf({ achievements, profile }, id) {
  const lock = profile.mod_locks?.[`duelist:${id}`];
  const row = achievements.find(
    (one) => one.id === (lock?.id ?? `character:${id}`),
  );
  const text =
    row?.description || lock?.text || "Win runs to meet more duelists";
  return {
    text: text.replace(/\.$/, ""),
    value: Math.min(row?.value ?? 0, row?.target ?? 1),
    target: row?.target ?? 1,
  };
}

function startScreen(state) {
  const { content, profile, run, allEras } = state;
  const open = (id) => profile.unlocked.includes(id);
  const free = content.playable.filter(open);
  const share = ({ unlock }) => unlock.value / unlock.target;
  const locked = content.playable
    .filter((id) => !open(id))
    .map((id) =>
      personItem(content, id, {
        text: content.characters[id].theme,
        locked: true,
        unlock: unlockOf(state, id),
      }),
    )
    // Those the player has nearly earned come first.
    .toSorted((a, b) => share(b) - share(a));
  const going = run && !["gameover", "complete"].includes(run.stage);
  return {
    title: "CHOOSE YOUR DUELIST",
    note: allEras
      ? "Travel through every era of the game. Your deck and your relics grow with each duel."
      : "Win nine duels. Build your deck and collect relics on the way.",
    sections: [
      {
        title: `Your duelists  ·  ${free.length} of ${content.playable.length}`,
        items: free.map((id) =>
          personItem(content, id, {
            text: content.characters[id].theme,
            send: show(`duelist:${id}`),
          }),
        ),
      },
      ...(locked.length
        ? [{ title: "Still to unlock  ·  tap for details", items: locked }]
        : []),
    ],
    buttons: [
      ...legacyButton(profile),
      ...(going
        ? [
            button(
              `CONTINUE  ·  ${content.characters[run.character].name}`,
              ["continue"],
              { primary: true },
            ),
          ]
        : []),
      ...(allEras
        ? []
        : [
            button("ADD EVERY ERA  ·  10 MB", ["get-duelists"], {
              primary: !going,
              confirm:
                "Downloads the duelists, decks and relics of GX, 5D's, ZEXAL, ARC-V and VRAINS once, from Rogue Duelist All-in-One by tKwNw. A run then travels through every era. A run you have started stays as it is.",
            }),
          ]),
    ],
    back: ["leave"],
  };
}

function duelistScreen(state, id, choice) {
  const { content, profile, run } = state;
  const base = content.characters[id];
  const locked = !profile.unlocked.includes(id);
  const variant = choice.variant ?? 0;
  const top = unlockedLevel(profile, id);
  const level = Math.min(choice.level ?? rememberedLevel(profile, id), top);
  const played = loadoutCharacter(base, variant);
  const byName = new Map(content.cards.map((card) => [card.name, card.id]));
  const replaces = run && !["gameover", "complete"].includes(run.stage);
  const pick = (change) => ["choose-start", { variant, level, ...change }];
  return {
    title: base.name.toUpperCase(),
    note: locked
      ? `Locked. ${unlockOf(state, id).text}.`
      : `Level ${level}: ${levelDescription(level)}`,
    hero: personItem(content, id, { text: played.theme || base.theme }),
    sections: [
      {
        title: "Loadout",
        items: loadoutList(base).map((loadout) => {
          const free = loadoutUnlocked(profile, id, loadout.variant, base);
          return wordItem(loadout.name, {
            text: free ? "" : loadoutLockText(base, loadout.variant),
            locked: !free,
            chosen: loadout.variant === variant,
            send: pick({ variant: loadout.variant }),
          });
        }),
      },
      {
        title: "Challenge level",
        items: Array.from({ length: top + 1 }, (_, at) =>
          wordItem(`Level ${at}`, {
            chosen: at === level,
            send: pick({ level: at }),
          }),
        ),
      },
      {
        title: "Starts with",
        items: [
          relicItem(content, played.starting_relic),
          ...(played.cards || [])
            .filter((name) => byName.has(name))
            .map((name) => cardItem(byName.get(name))),
        ],
      },
    ],
    buttons: [
      button(
        "START RUN",
        ["new", { character: id, variant, level, replace: true }],
        {
          primary: true,
          disabled: locked,
          confirm: replaces ? "Your current run will be replaced." : "",
        },
      ),
    ],
    back: show("start"),
  };
}

// --- moments a run waits on ---

function rewardScreen({ content, profile, run }) {
  const offer = run.reward_slots;
  const earned = Object.entries(run.last_rewards || {}).filter(
    ([, coins]) => coins,
  );
  const coins = {
    title: `+${run.last_gold || 0} coins`,
    lines: earned.map(([label, value]) => [
      label,
      `${value > 0 ? "+" : ""}${value}`,
    ]),
  };
  if (offer.kind === "deck")
    return {
      title: "CHOOSE A DECK",
      stats: stats(run),
      sections: [
        {
          items: offer.choices.map((deck, at) => ({
            kind: "person",
            name: deck.name,
            text: `${deck.main.length + deck.extra.length} cards`,
            picture: deck.sprite,
            send: ["reward-accept", at],
            verb: "TAKE",
            extras: [paid(run, "Reroll", REWARD_REROLL, ["reward-reroll", at])],
          })),
        },
        coins,
      ],
    };
  return {
    title: "VICTORY",
    note:
      isBossRound(run, run.round - 1) && profile.legacy?.picks
        ? `Boss beaten! You will keep ${legacyCount(profile)} of this run's cards for good.`
        : "These cards are yours.",
    stats: stats(run),
    sections: [
      {
        big: true,
        items: (run.last_reward_cards || []).map((id, at) =>
          cardItem(id, {
            extras: [paid(run, "Reroll", REWARD_REROLL, ["reward-reroll", at])],
          }),
        ),
      },
      coins,
    ],
    buttons: [button("CONTINUE", ["reward-accept"], { primary: true })],
  };
}

function shadowScreen({ content, run }) {
  const offer = run.cursed_offer;
  return {
    title: "SHADOW RELIC",
    note: "The boss is defeated. Its power and its price last for the whole run.",
    stats: stats(run),
    sections: [
      {
        big: true,
        items: offer.options.map((key) =>
          relicItem(content, key, {
            send: ["cursed-choose", key],
            verb: "CHOOSE",
          }),
        ),
      },
    ],
    buttons: [
      button(`REROLL  ·  ${offer.rerolls_left} LEFT`, ["cursed-reroll"], {
        disabled: !offer.rerolls_left,
      }),
      ...(offer.picked || canSkipShadow(run, content)
        ? [button("SKIP", ["cursed-skip"])]
        : []),
    ],
  };
}

const monsterRaces = (content) =>
  [
    ...new Set(
      content.cards
        .filter((card) => card.type.includes("Monster"))
        .map((card) => card.race),
    ),
  ].sort();

// The choice a relic asks for before the run goes on, or null.
function relicChoice({ content, run }) {
  if (run.challenge_level === -1) return null;
  const cards = (ids, send) =>
    ids.map((id) => cardItem(id, { send: send(id), verb: "CHOOSE" }));
  if (run.artifacts.includes("dna_rewrite") && !run.monster_type)
    return {
      title: "DNA REWRITE",
      note: "Choose a monster Type for this run.",
      sections: [
        {
          items: monsterRaces(content).map((race) =>
            wordItem(race, { send: ["choose-monster-type", race] }),
          ),
        },
      ],
    };
  if (run.relic_offer?.options?.length)
    return {
      title: "CHOOSE A RELIC",
      note: "It stays with you for this run.",
      sections: [
        {
          big: true,
          items: run.relic_offer.options.map((key) =>
            relicItem(content, key, {
              send: ["relic-pick", key],
              verb: "CHOOSE",
            }),
          ),
        },
      ],
      buttons: [
        button(
          `REROLL  ·  ${run.relic_offer.rerolls_left} LEFT`,
          ["relic-pick-reroll"],
          { disabled: !run.relic_offer.rerolls_left },
        ),
      ],
    };
  if (run.card_picks > 0)
    return {
      title: "CARD PICKER",
      note: "Choose any card.",
      search: true,
      sections: [
        {
          items: cards(
            content.cards
              .toSorted((a, b) => a.name.localeCompare(b.name))
              .map((card) => card.id),
            (id) => ["card-pick", id],
          ).map((item) => ({
            ...item,
            name: content.cards.find((card) => card.id === item.id).name,
          })),
        },
      ],
    };
  if (run.name_change_picks > 0)
    return {
      title: "NAME CHANGER",
      note: "Your monsters also count as this archetype.",
      search: true,
      sections: [
        {
          items: content.archetypes
            .filter((row) => row.name_changer !== false)
            .map((row) =>
              wordItem(row.name, { send: ["name-change", row.setcode] }),
            ),
        },
      ],
    };
  if (run.weight_picks?.length) {
    const coins = run.weight_picks[0] === "weighted_coins";
    return {
      title: coins ? "WEIGHTED COINS" : "WEIGHTED DICE",
      note: `Choose the ${coins ? "side your coins" : "number your dice"} will favour.`,
      sections: [
        {
          items: (coins ? COIN_FACES : DIE_FACES).map(([name, face]) =>
            wordItem(name, { send: ["weight-pick", face] }),
          ),
        },
      ],
    };
  }
  const waiting = pendingCardChoice(run);
  if (waiting)
    return {
      title: waiting.kind === "set_it_up" ? "SET IT UP" : "LUCKY LOOT",
      note:
        waiting.kind === "set_it_up"
          ? "Choose a card of your deck. It starts every duel in your hand."
          : "Choose a card of your opponent's deck. You get 3 copies.",
      sections: [
        {
          items: cards(waiting.cards, (card) => [
            "relic-card",
            { kind: waiting.kind, card },
          ]),
        },
      ],
    };
  return goldenChoice(run, cards);
}

// Golden Card Sleeve: one card of the deck for each sleeve (golden_cards.pending).
function goldenChoice(run, cards) {
  const golden =
    run.golden_cards || [run.golden_card].filter((id) => id != null);
  const free = [...new Set(run.selected.map((at) => run.pool[at]))].filter(
    (id) => !golden.includes(id),
  );
  const sleeves = run.artifacts.filter((key) => key === "golden_sleeve").length;
  if (Math.min(sleeves - golden.length, free.length) <= 0) return null;
  return {
    title: "GOLDEN CARD SLEEVE",
    note: "Choose the card of your deck that wears it.",
    sections: [{ items: cards(free, (id) => ["golden-card", id]) }],
  };
}

function cardsScreen(title, ids, next) {
  return {
    title,
    sections: [{ big: true, items: ids.map((id) => cardItem(id)) }],
    buttons: [button("CONTINUE", next, { primary: true })],
  };
}

// --- between duels ---

function routesScreen({ content, run }) {
  const boss = isBossRound(run) && !run.encore_active;
  return {
    title: boss ? "BOSS DUEL" : "NEXT OPPONENT",
    danger: boss,
    stats: stats(run),
    sections: [
      {
        big: true,
        items: run.routes.map((id) => {
          const reward = run.route_rewards?.[id];
          const curses = run.route_curses?.[id] || [];
          const peek = canPeekDeck(run, id);
          return personItem(content, id, {
            tags: [
              reward?.label,
              reward?.relic && content.artifacts[reward.relic]?.[0],
            ].filter(Boolean),
            curses: curses.map((key) => ({
              name: content.curses[key]?.[0] || words(key),
              text: curseDescription(content, key, run.challenge_level || 0),
            })),
            extras: [
              peek
                ? button("See deck", ["peek-deck", id])
                : paid(run, "Reveal deck", revealPrice(run), [
                    "reveal-opponent",
                    id,
                  ]),
            ],
            send: ["duel", id],
            verb: "DUEL",
          });
        }),
      },
    ],
    buttons: [
      ...(boss
        ? [paid(run, "REROLL", bossRerollPrice(run), ["boss-reroll"])]
        : []),
      button("RELICS", show("relics")),
      ...(fixedDeck(run, content.characters[run.character])
        ? []
        : [button("DECK", show("deck"))]),
    ],
    back: run.stage === "shop" && shopOpen(run) ? show("shop") : show("start"),
  };
}

function shopScreen({ content, run }) {
  const fixed = fixedDeck(run, content.characters[run.character]);
  const locked = (item) =>
    !!run.restock_bought &&
    run.artifacts.includes("cursed_cursed_restock") &&
    !item.greed;
  const banish = relicBanishPrice(run);
  const goods = run.shop.map((item, at) => {
    const more = {
      price: item.sold ? "SOLD" : priceText(run, item.price),
      sold: item.sold || locked(item),
      dear: !canPay(run, item.price),
      send: ["buy", at],
      verb: "BUY",
    };
    if (item.kind === "single")
      return cardItem(item.id, {
        ...more,
        owned: run.pool.filter((id) => id === item.id).length,
      });
    if (item.kind === "pack")
      return packItem(content, item.id, {
        ...more,
        extras: hasXray(run) ? [button("Look inside", ["xray-pack", at])] : [],
      });
    if (item.kind === "artifact")
      return relicItem(content, item.id, {
        ...more,
        held: (run.relic_locks || []).includes(item.id),
        extras: [
          button("Hold", ["relic-lock", at]),
          paid(run, "Banish", banish, ["relic-banish", at]),
        ],
      });
    return {
      kind: "pack",
      id: item.id,
      name: item.name || "Deck",
      text: `${item.cards?.length || 0} cards for your collection`,
      picture: `decks/${item.art}.jpg`,
      ...more,
    };
  });
  const of = (...kinds) =>
    goods.filter((_, at) => kinds.includes(run.shop[at].kind));
  return {
    title: "SHOP",
    stats: stats(run),
    // Relics first: the cards alone fill the screen.
    sections: [
      ...(run.challenge_level === -1
        ? []
        : [{ title: "Relics", items: of("artifact") }]),
      ...(fixed
        ? []
        : [
            {
              title: `Booster packs  ·  ${PACK_CARDS} cards each`,
              items: of("pack", "deck"),
              beside: true,
            },
            {
              title: run.shop_rerolls
                ? "Cards"
                : run.shop_reward?.label || "Cards",
              items: of("single"),
            },
          ]),
    ].filter((section) => section.items.length),
    buttons: [
      paid(run, "REROLL", shopRerollPrice(run), ["shop-reroll"]),
      ...(!fixed && canOrder(run)
        ? [paid(run, "ANY 3 CARDS", orderPrice(run), show("order"))]
        : []),
      button("RELICS", show("relics")),
      ...(fixed ? [] : [button("DECK", show("deck"))]),
      button("NEXT DUEL", show("routes"), { primary: true }),
    ],
    back: show("start"),
  };
}

// Whether this shop still sells the cards of the player's choice (all_eras.can_pick).
const canOrder = (run) =>
  String(run.card_order) !== String([run.loop || 0, run.round]);

const orderPrice = (run) =>
  ORDER_PRICE + ORDER_PRICE_STEP * (run.card_orders || 0);

// The shop's order book: up to three cards, from every card the run knows.
function orderScreen({ run, finder }, { find, cards, shown }) {
  const { cards: found } = finder.find({
    text: find,
    order: find ? "name" : "atk",
  });
  const full = cards.length >= ORDER_CARDS;
  const price = orderPrice(run);
  return {
    title: "CARDS FROM ANY ERA",
    note: `Choose up to ${ORDER_CARDS} cards. This shop takes one order, and the next one costs ${priceText(run, price + ORDER_PRICE_STEP)}.`,
    stats: stats(run),
    find: "order-find",
    text: find,
    sections: [
      {
        title: `YOUR ORDER  ·  ${cards.length} OF ${ORDER_CARDS}`,
        items: cards.map((id) =>
          cardItem(id, { send: ["order-toggle", id], verb: "TAKE BACK" }),
        ),
      },
      {
        title:
          found.length > shown
            ? `FIRST ${shown} OF ${found.length} CARDS  ·  type to find others`
            : `${found.length} CARDS`,
        items: found.slice(0, shown).map((id) =>
          cardItem(id, {
            owned: run.pool.filter((own) => own === id).length,
            ...(full ? {} : { send: ["order-toggle", id], verb: "CHOOSE" }),
          }),
        ),
      },
      {
        items:
          found.length > shown
            ? [
                wordItem(`SHOW ${ORDER_SHOWN} MORE`, {
                  send: ["order-more", shown + ORDER_SHOWN],
                }),
              ]
            : [],
      },
    ],
    buttons: [
      paid(run, "ORDER", price, ["pick-cards", cards], {
        primary: true,
        disabled: !cards.length || !canPay(run, price),
      }),
    ],
    back: show("shop"),
  };
}

function relicsScreen({ content, run }) {
  const owned = Map.groupBy(run.artifacts, (key) => key);
  return {
    title: "YOUR RELICS",
    stats: stats(run),
    sections: [
      {
        items: [...owned].map(([key, copies]) =>
          relicItem(content, key, {
            owned: copies.length > 1 ? copies.length : 0,
          }),
        ),
      },
    ],
    back: show(""),
  };
}

// Fusion, Synchro, Xyz and Link Monsters: Extra Deck cards (type bits of the rules engine).
const EXTRA_DECK = 0x40 | 0x2000 | 0x800000 | 0x4000000;
const extraCards = (content) =>
  new Set(
    content.cards
      .filter((card) => card.data.type & EXTRA_DECK)
      .map((card) => card.id),
  );

// How many Main Deck cards are still missing.
function missingCards({ content, run }) {
  const character = content.characters[run.character];
  if (fixedDeck(run, character)) return 0;
  const extra = extraCards(content);
  const main = run.selected.filter((at) => !extra.has(run.pool[at])).length;
  return Math.max(0, deckMinimum(run, character) - main);
}

function deckScreen(state) {
  const { content, run } = state;
  const character = content.characters[run.character];
  const extra = extraCards(content);
  const missing = missingCards(state);
  return {
    page: "deck",
    title: "YOUR DECK",
    note: missing
      ? `Your deck needs ${missing} more ${missing === 1 ? "card" : "cards"}.`
      : "",
    pool: run.pool.map((id, at) => ({
      id,
      at,
      extra: extra.has(id),
      fresh: run.new_cards_from > 0 && at >= run.new_cards_from,
    })),
    selected: run.selected,
    min: deckMinimum(run, character),
    max: deckMaximum(run, character),
    buttons: [
      button("AUTO", ["auto"], { primary: missing > 0 }),
      button("CLEAR", ["deselect-all"], {
        disabled: !run.selected.length,
        confirm: "Every card goes back to your collection.",
      }),
      button("NEXT DUEL", show("routes"), {
        primary: !missing,
        disabled: missing > 0,
      }),
    ],
    back: run.stage === "shop" && shopOpen(run) ? show("shop") : show("start"),
  };
}

// --- the end ---

function endScreen({ content, profile, run }) {
  const won = run.stage === "complete";
  const further = won && !run.final_loop && endlessAllowed(run, content);
  const joined = run.unlocks_earned ?? [];
  return {
    title: won ? "RUN COMPLETE" : "RUN OVER",
    danger: !won,
    note: won
      ? run.encore_won
        ? "The challenger is defeated."
        : "You beat every duelist on the way."
      : run.loss?.text || "Your Life Points are gone.",
    hero: personItem(content, run.character, {}),
    stats: stats(run),
    sections: [
      ...(joined.length
        ? [
            {
              title: "New duelists joined you",
              items: joined.map((id) =>
                personItem(content, id, {
                  text: content.characters[id].theme,
                  fresh: true,
                }),
              ),
            },
          ]
        : []),
      {
        title: "Your relics",
        items: run.artifacts.map((key) => relicItem(content, key)),
      },
      {
        title: "Your deck",
        items: run.selected.map((at) => cardItem(run.pool[at])),
      },
    ],
    buttons: [
      ...(further
        ? [
            run.encore_won
              ? button("NEXT LOOP", ["next-loop"])
              : button("FACE THE CHALLENGER", ["champion"]),
          ]
        : []),
      ...legacyButton(profile),
      button("NEW RUN", show("start"), {
        primary: !profile.legacy?.picks,
      }),
    ],
    back: ["leave"],
  };
}

// state: {content, profile, run, finder: a CardFinder of the run's cards, allEras}. page: "" for wherever the run stands, "start", "duelist:<id>", "shop", "routes", "deck",
// "relics", "order", "legacy", "legacy-keep" or "opened" (the cards just bought). choice: the loadout and level picked so far; order: what was
// looked for and chosen there; opened: card ids to look at.
export function campaignScreen(
  state,
  { page = "", choice = {}, order = NO_ORDER, opened } = {},
) {
  const { run } = state;
  const build = () => {
    if (page.startsWith("duelist:"))
      return duelistScreen(state, Number(page.split(":")[1]), choice);
    if (opened) return cardsScreen(opened.title, opened.cards, opened.next);
    if (page === "legacy") return legacyScreen(state);
    if (page === "legacy-keep") return keepScreen(state);
    if (!run || page === "start") return startScreen(state);
    if (run.reward_slots?.pending) return rewardScreen(state);
    if (["gameover", "complete"].includes(run.stage)) return endScreen(state);
    if (run.cursed_offer) return shadowScreen(state);
    if (run.free_packs?.length)
      return cardsScreen(
        "FREE PACK",
        run.free_packs.flatMap((pack) => pack.cards),
        ["free-packs-seen"],
      );
    const choiceScreen = relicChoice(state);
    if (choiceScreen) return choiceScreen;
    if (page === "relics") return relicsScreen(state);
    if (page === "order" && run.stage === "shop" && canOrder(run))
      return orderScreen(state, order);
    const fixed = fixedDeck(run, state.content.characters[run.character]);
    if (page === "deck" || (run.stage === "draft" && !page && !fixed))
      return deckScreen(state);
    if (run.stage === "shop" && page !== "routes" && shopOpen(run))
      return shopScreen(state);
    // The minimum grows during a run: the way to the next duel leads through the deck then.
    return missingCards(state) ? deckScreen(state) : routesScreen(state);
  };
  return { page: page || "run", sections: [], buttons: [], ...build() };
}
