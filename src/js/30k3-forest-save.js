/* ---------- AF save: the forest's own branch of the save, its clock, its transactions, the loot sweep ----------
   (docs/FOREST.md §1.7, §5.3) The save's sanitize() is a whitelist (04-state): the whole region lives under one key, st.af,
   built by AF.save (30b) from the branches the modules register. This file registers the shared one, `core`, and gives the
   three things every module that keeps state builds on:

   CLOCK   AF.clock.now() is world time in ms, as the town's crops are: it runs while the forest is played, while a stage is
           paused, in town and while the game is closed (a gap of at most 14 days counts, the cap catchUp() in 04-state has).
           It is kept in the save (core.clk) with the latest device time it has ever seen (core.wall), and it only ever counts
           (a) real time that passed in this session (performance.now()) and (b) device time later than core.wall. So a device
           clock set back adds nothing, and set forward again adds nothing a second time: no timer can be re-armed by it.
           Timers are absolute values of this clock. What dies with the session (tells, animation) uses the engine's g.t.
   TX      AF.tx.next(tag) -> a fresh id 'g.<tag>.<n>' from a saved counter that never repeats (ids beginning 'g.' are next()'s
           alone; a module may also name its own, e.g. from a seam's generation); AF.tx.grant(id, apply) runs apply(st) at most
           once for an id ever seen, records the id (the last 64 kept, and a low-water mark so an id pushed out of the ring is
           still refused) and writes the save at once (this browser now, the account as the Store does). apply may return false
           to refuse (a full bag): nothing is recorded and the id may be tried again.
   LOOT    The engine banks a run's pickings at the stage's end; the forest has no end. AF.loot.sweep(game) takes what the run
           holds (game.takeLoot(): coins, gems, accessories, smith's materials, kills; engine hook H9) and banks it through the
           game's own bankers (coinMul, bankGems, accBank, wepMatLines) as one transaction. Called by the stage (30k) every 20 s
           out of combat, at a camp, on leaving, on a page hide. Nothing is changed about what drops or how much.
   No array stands directly inside another array in anything saved here (a document store may refuse that). */
(() => {
  const AWAY_CAP = 14 * 864e5, TX_KEEP = 64, TX_RE = /^[A-Za-z0-9_.:-]{1,48}$/, GEN_RE = /^g\.[a-z]{1,8}\.([0-9a-z]{1,11})$/;
  const D = AF.D, fin = v => typeof v === 'number' && isFinite(v);
  const int = (v, lo, hi, d) => (fin(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : d);
  /* ---- the shared branch ---- */
  AF.save.reg('core', {
    /* clk: the forest clock (ms); wall: the latest device time counted; txn: the id counter; txl: ids up to this are settled;
       tx: the last ids granted; n: visits; in: 1 while a visit is under way (a reload in the middle is seen by it);
       at: where the party last stood on safe ground: [district, x, y, floor] (tiles), or null */
    init: () => ({ clk: 0, wall: 0, txn: 0, txl: 0, tx: [], n: 0, in: 0, at: null }),
    clean(o) {
      const s = { clk: int(o.clk, 0, 9e15, 0), wall: int(o.wall, 0, 8.64e15, 0), txn: int(o.txn, 0, 9e15, 0), txl: 0, tx: [], n: int(o.n, 0, 1e9, 0), in: o.in ? 1 : 0, at: null };
      if (Array.isArray(o.tx)) { const seen = new Set(); for (const id of o.tx.slice(-TX_KEEP)) if (typeof id === 'string' && TX_RE.test(id) && !seen.has(id)) { seen.add(id); s.tx.push(id); } }
      s.txl = Math.min(s.txn, int(o.txl, 0, 9e15, 0));
      /* (an id in the ring can never be newer than the counter: a counter that fell behind is brought up, so next() cannot reuse one) */
      for (const id of s.tx) { const m = GEN_RE.exec(id); if (m) { const n = parseInt(m[1], 36); if (fin(n) && n > s.txn) s.txn = n; } }
      const a = o.at; if (Array.isArray(a) && a.length === 4 && a.every(fin) && AF.district(a[0]) && a[0] === Math.floor(a[0]) && a[1] >= 0 && a[1] <= D.MW && a[2] >= 0 && a[2] <= D.MH && a[3] >= 0 && a[3] < 64)
        s.at = [a[0], Math.round(a[1] * 100) / 100, Math.round(a[2] * 100) / 100, Math.floor(a[3])];
      return s;
    },
  });
  const core = () => (typeof st !== 'undefined' && st && st.af && st.af.core ? st.af.core : null);
  /* ---- the clock ---- */
  const SRC = { wall: () => Date.now(), perf: () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) };
  let seenCore = null, perfAt = 0, rem = 0, over = 0;
  function tick() {
    const c = core(); if (!c) return 0;
    const p = +SRC.perf(), w = Math.floor(+SRC.wall());
    if (c !== seenCore) { seenCore = c; perfAt = p; rem = 0; over = 0; AF.clock.reset(c.clk); }   /* another save was adopted: its own clock, nothing carried over */
    let add = 0;
    const dp = p - perfAt; perfAt = p; if (dp > 0) add = Math.min(dp, AWAY_CAP);        /* real time this session: a device clock set back cannot stop it or feed it */
    if (w > c.wall) { if (c.wall > 0) { const dw = w - c.wall; if (dw - over > add) add = Math.min(dw - over, AWAY_CAP); over -= dw; } c.wall = w; }   /* only device time never seen before */
    /* the two clocks tell the same moment a little apart (whole milliseconds against parts of one): taking the larger at every call counted some time
       twice, and the forest ran fast. What has been counted beyond the device's is remembered, up to a twentieth of a second, and not counted again */
    over = Math.max(0, Math.min(50, over + add));
    if (add > 0) { rem += add; const whole = Math.floor(rem); if (whole > 0) { c.clk += whole; rem -= whole; } }
    return c.clk;
  }
  AF.clock.bind(tick);
  /* (tests: other time sources; null puts the real ones back) */
  AF.clock.src = o => { SRC.wall = (o && o.wall) || (() => Date.now()); SRC.perf = (o && o.perf) || (() => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now())); seenCore = null; };
  AF.clock.AWAY_CAP = AWAY_CAP;
  /* ---- writing at once ---- */
  /* (AF-int) a grant asks for the write (soon()): it goes out once the work of this frame is done (a microtask), so a burst of
     kills is one write; the next ones within WRITE_MS wait together for one more. The save is written whole from `st`, and an id
     and its items are put into `st` in one step, so no write can hold one without the other: a crash loses the last moment, never
     splits or repeats a grant. commit() writes now: leaving, a page hide, a camp, travel, a defeat, a boss */
  const WRITE_MS = 500; let asked = false, timer = 0, lastW = -1e9; const wrote = { n: 0, asked: 0 };
  function soon() { wrote.asked++; if (asked) return; asked = true; const left = WRITE_MS - (SRC.perf() - lastW);
    if (left > 0 && typeof setTimeout === 'function') timer = setTimeout(flush, Math.min(WRITE_MS, left)); else Promise.resolve().then(flush); }
  function flush() { if (asked) commit(); }
  function commit() {
    asked = false; if (timer) { clearTimeout(timer); timer = 0; } lastW = +SRC.perf(); wrote.n++;
    try { if (typeof saveLocalNow === 'function') saveLocalNow(); } catch (e) {}
    try { if (typeof Store !== 'undefined' && Store && Store.touch) Store.touch(); } catch (e) {}
  }
  /* ---- transactions ---- */
  const genOf = id => { const m = GEN_RE.exec(id); if (!m) return 0; const n = parseInt(m[1], 36); return fin(n) ? n : 0; };
  const tx = {
    KEEP: TX_KEEP,
    next(tag) { const c = core(); if (!c) return null; c.txn++; return 'g.' + (typeof tag === 'string' && /^[a-z]{1,8}$/.test(tag) ? tag : 't') + '.' + c.txn.toString(36); },
    seen(id) { const c = core(); if (!c || typeof id !== 'string') return false; if (c.tx.indexOf(id) >= 0) return true; const n = genOf(id); return n > 0 && n <= c.txl; },
    grant(id, apply, now) {
      const c = core();
      if (!c || typeof id !== 'string' || !TX_RE.test(id) || typeof apply !== 'function') return { ok: false, why: 'bad' };
      if (tx.seen(id)) return { ok: false, dup: true, why: 'dup' };
      let out; try { out = apply(st); } catch (e) { return { ok: false, why: 'threw', err: e }; }
      if (out === false) return { ok: false, why: 'refused' };
      c.tx.push(id);
      while (c.tx.length > TX_KEEP) { const n = genOf(c.tx.shift()); if (n > c.txl) c.txl = n; }
      if (now) commit(); else soon(); AF.emit('af:tx', { tx: id });
      return { ok: true, out };
    },
    commit, flush, wrote, get waiting() { return asked; },
  };
  AF.tx = tx;
  /* ---- the loot sweep ---- */
  const cnt = v => (Array.isArray(v) ? v.length : 0);
  const loot = {
    /* bank what a run held: { coins, gems, accs, mats, kills } -> what was banked, or null when there was nothing */
    bank(L) {
      if (!L || typeof st === 'undefined' || !st || !core()) return null;
      const raw = Math.max(0, +L.coins || 0), coins = Math.round(raw * (typeof coinMul === 'function' ? coinMul() : 1));
      const gems = (L.gems || []).filter(k => typeof k === 'string' && (typeof GEMS === 'undefined' || GEMS[k])), accs = (L.accs || []).filter(a => a && typeof a === 'object'), mats = (L.mats || []).filter(m => typeof m === 'string'), kills = Math.max(0, Math.floor(+L.kills || 0));
      if (!coins && !gems.length && !accs.length && !mats.length && !kills) return null;
      const id = tx.next('loot'), got = { tx: id, coins, gems: gems.length, accs: accs.length, mats: mats.length, kills };
      const r = tx.grant(id, s => {
        if (coins) s.coins = Math.min(1e9, (s.coins || 0) + coins);
        if (gems.length) { if (typeof bankGems === 'function') bankGems(gems); else gems.forEach(k => { s.gems[k] = Math.min(99, (s.gems[k] || 0) + 1); }); }
        if (accs.length && typeof accBank === 'function') { const b = accBank(accs); got.scrapped = (b && b.scrapped) || 0; }
        if (mats.length && typeof wepMatLines === 'function') wepMatLines(mats);
        if (kills && s.dun) s.dun.kills = (s.dun.kills || 0) + kills;
      });
      if (!r.ok) return null;
      try { if (typeof updateHud === 'function') updateHud(); } catch (e) {}
      AF.emit('af:loot', got);
      return got;
    },
    /* take the run's pickings from a live stage and bank them (H9: game.takeLoot zeroes what it hands over) */
    sweep(game) { if (!game || typeof game.takeLoot !== 'function') return null; let L = null; try { L = game.takeLoot(); } catch (e) { return null; } return loot.bank(L); },
    size: L => (L ? (+L.coins || 0) + cnt(L.gems) + cnt(L.accs) + cnt(L.mats) : 0),
  };
  AF.loot = loot;
  /* ---- the visit's own marks in core (30k calls these) ---- */
  AF.visit = {
    begin() { const c = core(); if (!c) return { first: false, resumed: false }; const first = c.n === 0, resumed = c.in === 1; c.n++; c.in = 1; tick(); commit(); return { first, resumed }; },
    end() { const c = core(); if (!c) return; c.in = 0; tick(); commit(); },
    at(d, x, y, fl) { const c = core(); if (!c || !AF.district(d) || !fin(x) || !fin(y)) return; c.at = [d, Math.round(x * 100) / 100, Math.round(y * 100) / 100, Math.max(0, Math.floor(fl || 0))]; },
    get count() { const c = core(); return c ? c.n : 0; },
    get inside() { const c = core(); return !!(c && c.in); },
    get last() { const c = core(); return c && c.at ? { d: c.at[0], x: c.at[1], y: c.at[2], fl: c.at[3] } : null; },
  };
})();
