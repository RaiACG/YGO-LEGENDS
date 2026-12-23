// Duel Bets: the duel supply. A worker records real CPU duels (idle-bets-worker.js); each one is kept in
// IndexedDB (up to LIBRARY_CAP) so a phone that can't record as fast as nine boards play reuses older duels,
// and every recorded result feeds the per-deck stats that settle unwatched bracket duels.
import { loadDuelResources } from "../engine/engine.js";
// Most recorded duels kept in IndexedDB; the oldest are deleted first.
export const LIBRARY_CAP = 300;
// Identity of a recorded duel (seed plus both decks), used so one duel never plays on two boards at once.
const sig = (timeline) =>
  timeline.seed +
  ":" +
  timeline.seats.map((seat) => seat.id + "." + seat.tier).join(":");
// IndexedDB 'ygo-duel-bets' (save data, keep the name): store 'timelines' = recorded duels {tl, at}; store 'meta' key 'stats'
// = per-deck results {deck key: {g games, w wins, ex, de}}.
const DB = "ygo-duel-bets",
  STORE = "timelines",
  META = "meta";
// Each version bump drops the stored duels: 2 added the top Graveyard card and Extra/banished counts,
// 3 removed the 40-turn limit (older duels could end as turn-limit draws), 4 records phases, 5 the events behind Duel Feats.
// Opens the database (version DB_VERSION, see the note above).
// The database version (see the note on open()).
const DB_VERSION = 5;
// A worker that never says 'loaded' still gets the start data after this long.
const INIT_FALLBACK_MS = 3000;
// The first guess of how long a duel takes to record (ms); a moving average of real times replaces it.
const FIRST_DUEL_MS = 600;
// Win reasons kept in the per-deck stats: the Exodia family (16, 20, 31, 33) as `ex`, Destiny Board as `de`.
const WIN_REASON_DESTINY_BOARD = 21;
// The per-deck stats are saved this long after the last finished duel.
const STATS_SAVE_MS = 2000;
function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result; // Only the stored duels are dropped; the per-deck stats (META) carry over.
      if (db.objectStoreNames.contains(STORE)) db.deleteObjectStore(STORE);
      db.createObjectStore(STORE, { keyPath: "key", autoIncrement: true });
      if (!db.objectStoreNames.contains(META)) db.createObjectStore(META);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
// Promise wrapper for an IndexedDB request.
const done = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

// Keeps Duel Bets supplied with recorded CPU duels (timelines): a Worker plays them, fresh ones go to boards first,
// the stored library fills in when the phone is too slow. Used by idle-bets.js.
export class DuelSupply {
  // pool: [{id,tier,label,key}] · deckList: {key: {main,extra}} · cards: content cards (+ tokens)
  // modsFor(seats [{id,tier}],ctx): the character upgrades a duel between these decks is played with ({lp,passives,sig}; sig '' = none).
  // ctx ({pick,champion}, idle-bets-model upgradeIds) leaves some out: Fair Fight and Champion's Stage. A duel recorded with a ctx
  // keeps it (tl.ctx), so it still fits and can be cheated on; it joins the library only when it equals the plain duel.
  // weight(entry): how often a deck is picked (Spotlight; only the tier a character is upgraded in).
  constructor({
    pool,
    deckList,
    cards,
    modsFor = () => ({ sig: "" }),
    weight = () => 1,
    featured = () => [],
  }) {
    Object.assign(this, { pool, deckList, cards, modsFor, weight, featured });
    this.fresh = [];
    this.waiting = [];
    this.jobs = new Map();
    this.nextId = 1;
    this.index = [];
    this.stats = {};
    this.busy = 0;
    this.target = 1;
    this.msAvg = FIRST_DUEL_MS;
    this.closed = false;
    this.recent = [];
    this.queue = [];
    this.active = new Set();
    this.workerReady = false;
    this.boots = 0;
    this.streak = 0;
    this.failed = null;
    this.ready = new Promise((r) => (this.readyResolve = r));
  }
  // Opens the database, starts the recording worker and sends it the card data and the scripts the decks need.
  async start() {
    try {
      this.db = await open();
      this.index =
        (await done(
          this.db.transaction(STORE).objectStore(STORE).getAllKeys(),
        )) || [];
      this.stats =
        (await done(
          this.db.transaction(META).objectStore(META).get("stats"),
        )) || {};
    } catch {
      this.db = null;
    }
    if (this.closed) return;
    this.spawn();
    await this.prepare();
  }
  // Shared with the game's duels (cached once loaded); the worker gets only the scripts these decks need. A download that
  // fails (flaky connection, full storage) is a real failure: the boards say so and offer Retry (retry() loads again).
  prepare() {
    return (this.preparing ??= (async () => {
      let data, everyScript;
      try {
        [data, everyScript] = await loadDuelResources();
      } catch (e) {
        if (!this.closed)
          this.fail(
            "Could not load the duel data" +
              (e?.message ? " (" + e.message + ")" : ""),
          );
        return;
      } finally {
        this.preparing = null;
      }
      if (this.closed) return;
      // Tokens (type bit 0x4000) are made by scripts, so their scripts are needed too.
      const needed = new Set(
        [
          ...Object.values(this.deckList).flatMap((deck) => [
            ...deck.main,
            ...deck.extra,
          ]),
          ...this.cards
            .filter(
              (card) =>
                card.token ||
                card.type === "Token" ||
                Number(card.data?.type) & 0x4000,
            )
            .map((card) => card.id),
        ].map((id) => `c${id}.lua`),
      );
      const scripts = {};
      for (const [name, text] of Object.entries(everyScript))
        if (!/^c\d+\.lua$/.test(name) || needed.has(name)) scripts[name] = text;
      this.allScripts = everyScript;
      this.initMessage = {
        type: "init",
        cards: this.cards,
        deckList: this.deckList,
        data,
        scripts,
      };
      this.sendInit();
      this.pump();
    })());
  }
  // The start data goes out when the worker says it listens ('loaded'), or after 3 s anyway: a worker file cached from an
  // older version never says 'loaded' (the new worker ignores a second 'init'). A worker that is not 'ready' within
  // BOOT_MS (its engine failed to load, or it never got the start data) is replaced; see crash().
  sendInit() {
    if (!this.initMessage || !this.worker || this.closed) return;
    clearTimeout(this.initTimer);
    const worker = this.worker;
    clearTimeout(this.bootTimer);
    this.bootTimer = setTimeout(() => {
      if (this.worker === worker && !this.workerReady && !this.closed)
        this.crash("The duel engine did not start");
    }, DuelSupply.BOOT_MS);
    this.bootTimer?.unref?.();
    if (this.workerLoaded) {
      worker.postMessage(this.initMessage);
      return;
    }
    this.initTimer = setTimeout(() => {
      if (this.worker === worker && !this.workerLoaded && !this.closed)
        worker.postMessage(this.initMessage);
    }, INIT_FALLBACK_MS);
    this.initTimer?.unref?.();
  }
  // Nothing but the start data is ever posted before the worker says 'ready' (pump checks workerReady). Shadow Betting 1.8-1.11
  // posted the first duel request right after new Worker(): a module worker that has not finished loading drops messages
  // posted to it (Chromium, reproduced on the live site on Dec 13: 3 of 3 early messages never answered). That duel never
  // came back, the board waited the 90 s watchdog, and stuck() then posted the next request to the new worker in the same
  // tick, so it was dropped too: "Shuffling decks…" forever, whenever the worker loaded slower than the first board asked
  // (first start, slow phones; players with 4+ stored duels still saw old ones replayed).
  spawn() {
    this.workerLoaded = false;
    this.workerReady = false;
    clearTimeout(this.bootTimer);
    const worker = (this.worker = new Worker(
      new URL("./idle-bets-worker.js", import.meta.url),
      { type: "module" },
    ));
    worker.onmessage = (e) => {
      if (this.worker === worker) this.message(e.data);
    };
    worker.onerror = (e) => {
      e?.preventDefault?.();
      if (this.worker === worker)
        this.crash(
          "The duel engine could not load" +
            (e?.message ? " (" + e.message + ")" : ""),
        );
    };
  }
  // The worker died, failed to start or never got ready: replace it (twice), then give up and say so (fail). A board's
  // own duel (bracket, Destiny Duel) waits in line for the next worker; a spare one is dropped.
  crash(reason) {
    if (this.closed) return;
    clearTimeout(this.bootTimer);
    clearTimeout(this.initTimer);
    clearTimeout(this.stuckTimer);
    const id = this.busyId;
    this.busy = 0;
    this.busyId = null;
    this.failures = (this.failures || 0) + 1;
    try {
      this.worker?.terminate();
    } catch {}
    this.worker = null;
    this.workerReady = false;
    if (id != null) {
      const j = this.jobs.get(id);
      if (j && !j.fresh) this.queue.unshift(id);
      else this.jobs.delete(id);
    }
    if (++this.boots <= DuelSupply.BOOT_TRIES) {
      this.spawn();
      this.sendInit();
      return;
    }
    this.fail(reason);
  }
  // A real failure: every board waiting for a duel gets an older stored one if there is one, else the error (Board shows it
  // with a Retry button). Nothing hangs on "Shuffling decks…".
  fail(reason) {
    this.failed = String(reason || "Duels could not start");
    this.flushWaiting();
  }
  // Retry button: a fresh worker (and the duel data again if that was what failed).
  retry() {
    if (this.closed) return;
    this.failed = null;
    this.boots = 0;
    this.streak = 0;
    if (!this.worker) this.spawn();
    if (!this.initMessage) this.prepare();
    else if (!this.workerReady) this.sendInit();
    this.pump();
  }
  // (In Node tests the timer is unref'd, so it never keeps the process alive.)
  // A duel that never ends (a CPU freeze such as Panther Warrior under Barbarian's Rage, fixed in duel.js on Dec 10) kept the
  // worker busy for good: on a first start, with no older duels to replay, every board said "Shuffling decks…" forever (Discord
  // Dec 10, Riku; the language switch only reloaded into another random pair). After far longer than a duel takes, the worker
  // is replaced and the duel dropped; a board waiting for it gets another pair.
  // The next request goes out once the new worker is ready (pump). Duels that keep getting stuck count as failures (fail).
  stuck(id) {
    if (this.closed || this.busyId !== id) return;
    const job = this.jobs.get(id);
    this.jobs.delete(id);
    this.busy = 0;
    this.busyId = null;
    this.failures = (this.failures || 0) + 1;
    try {
      this.worker?.terminate();
    } catch {}
    this.worker = null;
    job?.reject?.(Error("Duel took too long"));
    if (++this.streak >= DuelSupply.FAIL_LIMIT) {
      this.fail("Duels keep failing (the last one took too long)");
      return;
    }
    this.spawn();
    this.sendInit();
  }
  // How many spare finished duels to keep ready ahead of the boards.
  setTarget(count) {
    this.target = Math.max(0, count);
    this.pump();
  }
  // A random deck from the pool, weighted by weight(entry).
  randomSeat() {
    let total = 0;
    for (const entry of this.pool) total += this.weight(entry);
    let roll = Math.random() * total;
    for (const entry of this.pool) {
      roll -= this.weight(entry);
      if (roll <= 0) return entry;
    }
    return this.pool[this.pool.length - 1];
  }
  // A stored duel still fits when it was played with the upgrades these two characters have now.
  fits(timeline) {
    return (
      (timeline.mods || "") === this.modsFor(timeline.seats, timeline.ctx).sig
    );
  }
  // Roster duelists (featured) come up in at least 1 of 10 duels each (user, 2026-11-27), all of them together in at
  // most 8 of 10.
  randomPair() {
    const featured = this.featured() || [];
    const first =
      featured.length && Math.random() < Math.min(0.8, 0.1 * featured.length)
        ? featured[Math.floor(Math.random() * featured.length)]
        : this.randomSeat();
    let second = this.randomSeat(),
      guard = 0;
    while (second.id === first.id && guard++ < 20) second = this.randomSeat();
    return [first, second];
  }
  // One duel between these two decks (bracket boards). Resolves with the timeline.
  // alive() false = the board no longer needs it (settled meanwhile), so it is dropped unplayed.
  // opts.ctx: whose upgrades apply (see modsFor); opts.seed: the same duel again (rerecord).
  record(
    pair,
    priority = true,
    alive = () => true,
    { ctx = null, seed = null } = {},
  ) {
    return new Promise((resolve, reject) => {
      if (this.failed) return reject(this.failure());
      const id = this.nextId++;
      this.jobs.set(id, {
        resolve,
        reject,
        pair,
        priority,
        alive,
        ctx,
        seed: seed ?? undefined,
      });
      priority ? this.queue.unshift(id) : this.queue.push(id);
      this.pump();
    });
  }
  // A duel for a free board: a fresh one if ready, else an older one from the library, else wait.
  async take() {
    while (this.fresh.length) {
      const timeline = this.fresh.shift();
      if (this.fits(timeline)) return this.use(timeline);
    }
    // Duels cannot be recorded (fail): an older stored one if there is one, else the error for the board to show.
    if (this.failed) {
      const old = await this.fromLibrary();
      if (old) return this.use(old);
      throw this.failure();
    }
    // Wait a little (twice the average duel, 0.8 to 4 s) for a new duel; a phone that can't keep up replays an older one instead.
    return new Promise((resolve, reject) => {
      const waiter = { resolve, reject };
      this.waiting.push(waiter);
      this.pump();
      waiter.timer = setTimeout(
        async () => {
          if (!this.waiting.includes(waiter)) return;
          const old = await this.fromLibrary();
          if (old && this.waiting.includes(waiter)) {
            this.waiting.splice(this.waiting.indexOf(waiter), 1);
            resolve(this.use(old));
          }
        },
        Math.min(4000, Math.max(800, this.msAvg * 2)),
      );
    });
  }
  // A random stored duel that fits and is not playing elsewhere, or null.
  async fromLibrary() {
    if (!this.db || this.index.length < 4) return null;
    // Never a duel that is already playing on another board, and not one shown moments ago.
    for (let tries = 0; tries < 6; tries++) {
      const choices = this.index.filter((k) => !this.recent.includes(k));
      const key = choices[Math.floor(Math.random() * choices.length)];
      if (key == null) return null;
      this.recent.push(key);
      if (this.recent.length > Math.min(40, this.index.length >> 1))
        this.recent.shift();
      try {
        const tl = (
          await done(this.db.transaction(STORE).objectStore(STORE).get(key))
        )?.tl;
        if (tl && !this.active.has(sig(tl)) && this.fits(tl)) return tl;
      } catch {
        return null;
      }
    }
    return null;
  }
  // Marks a duel as playing on a board and returns it.
  use(timeline) {
    this.active.add(sig(timeline));
    return timeline;
  }
  // The board is done with this duel.
  release(timeline) {
    if (timeline) this.active.delete(sig(timeline));
  }
  // Duration and result of a random library duel: the stand-in for a bracket duel nobody is watching.
  async sample() {
    if (!this.db || !this.index.length) return null;
    const key = this.index[Math.floor(Math.random() * this.index.length)];
    try {
      return (
        (await done(this.db.transaction(STORE).objectStore(STORE).get(key)))
          ?.tl || null
      );
    } catch {
      return null;
    }
  }
  // Gives the worker its next job: a queued request first, else a spare duel while fewer than `target` are ready.
  pump() {
    if (
      this.closed ||
      !this.worker ||
      !this.workerReady ||
      this.busy ||
      this.failed
    )
      return;
    while (this.queue.length) {
      const id = this.queue.shift(),
        job = this.jobs.get(id);
      if (!job) continue;
      if (!job.alive()) {
        this.jobs.delete(id);
        job.reject(Error("stale"));
        continue;
      }
      this.send(id, job.pair);
      return;
    }
    if (this.fresh.length + 0 < this.target + this.waiting.length) {
      const id = this.nextId++;
      this.jobs.set(id, { fresh: true, pair: this.randomPair() });
      this.send(id, this.jobs.get(id).pair);
    }
  }
  // Posts a 'sim' job to the worker. A watchdog (at least MIN_STUCK_MS) replaces the worker if it never answers (see stuck()).
  send(id, pair) {
    this.busy = 1;
    this.busyId = id;
    clearTimeout(this.stuckTimer);
    this.stuckTimer = setTimeout(
      () => this.stuck(id),
      Math.max(90000, this.msAvg * 20),
    );
    this.stuckTimer?.unref?.();
    const j = this.jobs.get(id) || {},
      m = this.modsFor(pair, j.ctx);
    this.worker.postMessage({
      type: "sim",
      id,
      seats: pair.map((d) => ({ id: d.id, tier: d.tier, key: d.key })),
      seed: j.seed ?? (Math.random() * 2 ** 32) >>> 0,
      lp: m.lp,
      passives: m.passives + (j.extra ? String.fromCharCode(10) + j.extra : ""),
      sig: m.sig,
      cheat: !!j.cheat,
    });
  }
  // Cheats (user, 2026-11-28): the same duel again (same seed and upgrades, so identical up to the cheat) with the cheat
  // scripts added; ahead of everything else, and never kept in the library.
  recordCheat(timeline, extra) {
    return new Promise((resolve, reject) => {
      if (this.failed) return reject(this.failure());
      const id = this.nextId++;
      this.jobs.set(id, {
        resolve,
        reject,
        pair: timeline.seats.map((seat) => ({
          id: seat.id,
          tier: seat.tier,
          key: seat.id + ":" + seat.tier,
        })),
        seed: timeline.seed,
        extra,
        cheat: true,
        priority: true,
        alive: () => true,
        ctx: timeline.ctx || null,
      });
      this.queue.unshift(id);
      this.pump();
    });
  }
  // A duel can be replayed with cheats only if its seed is known and it still fits the current upgrades.
  canCheat(timeline) {
    return timeline && timeline.seed != null && this.fits(timeline);
  }
  // The same duel (same seed) played with the upgrades ctx allows, ahead of everything else (Fair Fight, Champion's Stage).
  rerecord(timeline, ctx, alive = () => true) {
    return this.record(
      timeline.seats.map((seat) => ({
        id: seat.id,
        tier: seat.tier,
        key: seat.id + ":" + seat.tier,
      })),
      true,
      alive,
      { ctx, seed: timeline.seed },
    );
  }
  // Whether a recorded duel was played with the upgrades ctx allows now.
  fitsCtx(timeline, ctx) {
    return (
      !!timeline &&
      (timeline.mods || "") === this.modsFor(timeline.seats, ctx || null).sig
    );
  }
  // Worker replies: 'loaded' (it listens), 'ready', 'missing' (it needs a script), 'done' {tl, ms} or an error.
  message(reply) {
    // The worker says it is listening ('loaded'); only then does it get the start data, once (a message posted before its
    // onmessage was set was dropped on slow loads: the worker never got ready, found by the incremental-minigame session).
    if (reply.type === "loaded") {
      this.workerLoaded = true;
      this.sendInit();
      return;
    }
    if (reply.type === "ready") {
      this.workerReady = true;
      clearTimeout(this.bootTimer);
      this.readyResolve?.();
      this.pump();
      return;
    }
    // The worker's engine could not start ('failed' without a duel id: MobileDuel init threw, e.g. out of memory). This used to
    // be ignored, and every later request failed at once in a silent loop.
    if (reply.type === "failed" && reply.id == null) {
      this.crash(
        "The duel engine failed to start" +
          (reply.error ? " (" + reply.error + ")" : ""),
      );
      return;
    }
    if (reply.type === "missing") {
      this.worker?.postMessage({
        type: "script",
        name: reply.name,
        text: this.allScripts?.[reply.name],
      });
      return;
    }
    if (reply.id !== this.busyId) return; // a duel dropped as stuck answering late (its worker is gone, so this cannot happen; kept as a guard)
    clearTimeout(this.stuckTimer);
    this.busyId = null;
    const job = this.jobs.get(reply.id);
    this.jobs.delete(reply.id);
    this.busy = 0;
    if (reply.type === "done") {
      this.streak = 0;
      this.boots = 0;
      this.msAvg = this.msAvg * 0.8 + reply.ms * 0.2;
      if (job?.ctx) reply.tl.ctx = job.ctx;
      // A duel played again (same seed) is not counted twice; one with some upgrades left out is kept only when it is the plain duel.
      if (!job?.cheat) {
        if (job?.seed == null) this.learn(reply.tl);
        if (!job?.ctx) this.store(reply.tl);
        else if (
          job.seed == null &&
          (reply.tl.mods || "") === this.modsFor(reply.tl.seats).sig
        ) {
          const { ctx, ...plain } = reply.tl;
          this.store(plain);
        }
      }
      if (job?.resolve) job.resolve(reply.tl);
      else {
        const waiter = this.waiting.shift();
        if (waiter) {
          clearTimeout(waiter.timer);
          waiter.resolve(this.use(reply.tl));
        } else this.fresh.push(reply.tl);
      }
    } else {
      job?.reject?.(Error(reply.error || "Duel failed"));
      this.failures = (this.failures || 0) + 1;
      // Every duel failing (a broken core: WebAssembly memory on phones) used to loop for good. Two in a row get a fresh worker
      // (a new core); FAIL_LIMIT in a row is a real failure.
      if (++this.streak >= DuelSupply.FAIL_LIMIT) {
        try {
          this.worker?.terminate();
        } catch {}
        this.worker = null;
        this.workerReady = false;
        this.fail(
          "Duels keep failing (" + (reply.error || "Duel failed") + ")",
        );
        return;
      }
      if (this.streak >= 2) {
        try {
          this.worker?.terminate();
        } catch {}
        this.spawn();
        this.sendInit();
        return;
      }
    }
    // A phone that records slowly rests between spare duels instead of running hot; duels a board is waiting for go straight on.
    const rest =
      this.closed || this.queue.length
        ? 0
        : Math.min(1500, Math.max(30, this.msAvg * 0.5));
    setTimeout(() => this.pump(), rest);
  }
  failure() {
    return Object.assign(Error(this.failed || "Duels could not start"), {
      failed: true,
    });
  }
  // Fails every waiting board and job (the worker crashed).
  flushWaiting() {
    const error = this.failure();
    for (const waiter of this.waiting.splice(0)) {
      clearTimeout(waiter.timer);
      this.fromLibrary().then(
        (tl) => (tl ? waiter.resolve(this.use(tl)) : waiter.reject(error)),
        () => waiter.reject(error),
      );
    }
    for (const [, job] of this.jobs) job.reject?.(error);
    this.jobs.clear();
    this.queue.length = 0;
  }
  // Adds a finished duel to the per-deck stats (games, wins, and wins by two special win reasons) and saves them after
  // STATS_SAVE_MS.
  learn(timeline) {
    for (const seat of [0, 1]) {
      const deckKey = timeline.seats[seat].id + ":" + timeline.seats[seat].tier,
        record = (this.stats[deckKey] ??= { g: 0, w: 0, ex: 0, de: 0 });
      record.g++;
      if (timeline.winner === seat) {
        record.w++;
        if ([16, 20, 31, 33].includes(timeline.reason)) record.ex++;
        if (timeline.reason === WIN_REASON_DESTINY_BOARD) record.de++;
      }
    }
    clearTimeout(this.statsTimer);
    this.statsTimer = setTimeout(() => {
      try {
        this.db
          ?.transaction(META, "readwrite")
          .objectStore(META)
          .put(this.stats, "stats");
      } catch {}
    }, STATS_SAVE_MS);
  }
  // Saves a duel in the library, trimming it to LIBRARY_CAP.
  async store(timeline) {
    if (!this.db) return;
    try {
      const key = await done(
        this.db
          .transaction(STORE, "readwrite")
          .objectStore(STORE)
          .add({ tl: timeline, at: Date.now() }),
      );
      this.index.push(key);
      while (this.index.length > LIBRARY_CAP) {
        const old = this.index.shift();
        this.db.transaction(STORE, "readwrite").objectStore(STORE).delete(old);
      }
    } catch {}
  }
  // Stops everything and releases the database.
  close() {
    this.closed = true;
    clearTimeout(this.stuckTimer);
    clearTimeout(this.initTimer);
    clearTimeout(this.bootTimer);
    clearTimeout(this.statsTimer);
    try {
      this.db
        ?.transaction(META, "readwrite")
        .objectStore(META)
        .put(this.stats, "stats");
    } catch {}
    this.worker?.terminate();
    this.worker = null;
    for (const waiter of this.waiting.splice(0)) waiter.reject(Error("closed"));
    for (const [, job] of this.jobs) job.reject?.(Error("closed"));
    this.jobs.clear();
    this.db?.close();
  }
}
// Worker start-up: ready within BOOT_MS (the module, the core and the card scripts; slow phones take seconds), replaced up to
// BOOT_TRIES times before the boards show the error; FAIL_LIMIT failed or stuck duels in a row are a real failure too.
DuelSupply.BOOT_MS = 45000;
DuelSupply.BOOT_TRIES = 2;
DuelSupply.FAIL_LIMIT = 5;
