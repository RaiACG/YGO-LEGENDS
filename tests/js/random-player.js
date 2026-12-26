// Plays the player's seat of the duel link in tests: random but repeatable legal answers.
const MAX_ANSWERS = 1500;
const PATIENCE = 20; // refused answers in a row before it always declines

// A small repeatable random number generator.
export const random = (seed) => () => {
  seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
  return seed / 2 ** 32;
};

// The answer to a sheet that takes cards one at a time: the next card that can be chosen, or null once there is none.
export function nextCard({ options }) {
  const free = options.findIndex(({ on, off }) => !on && !off);
  return free < 0 ? null : [free];
}

// Answers every question the host asks. sent: the messages the host has sent so far, which it keeps adding to.
export function answerAll(host, sent, next) {
  let refused = 0;
  for (let i = 0; i < MAX_ANSWERS && sent.at(-1).t === "ask"; i++) {
    const ask = sent.at(-1),
      order = ask.options
        .map((_, at) => ({ at, key: next() }))
        .sort((a, b) => a.key - b.key)
        .map(({ at }) => at);
    const count = ask.min + Math.floor(next() * (ask.max - ask.min + 1));
    const decline = ask.cancel && (next() < 0.5 || refused > PATIENCE);
    host.receive({
      t: "answer",
      id: ask.id,
      picks: decline ? null : order.slice(0, count),
    });
    refused = sent.at(-1) === ask ? refused + 1 : 0;
  }
}
