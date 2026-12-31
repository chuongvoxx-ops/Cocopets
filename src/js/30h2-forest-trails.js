/* ---------- AF_TRAILS: Ancient Forest, the trails a fleeing or yielding mini-boss leaves (W5; the director is 30h) ----------
   DATA ONLY: nothing here draws (the world and the map draw from the queries below; the painters come later, FGFX kinds
   2330..2359 are reserved for them). Pure: it runs the same in node and in the game, and it keeps no state of its own that
   is not derived: what is saved is the list of small trail records in the hunt branch of the save (st.af.hunt.tr).
     A TRAIL is one stretch of one route: { id, a: actor id, n: spawn serial, sp, k: 'flee' | 'yield', nodes: [pad ix…],
       off, v, w, t0, end, endAt, found }. It is a description of the route and its timing, not a list of prints: the prints
       are worked out from it when asked for (a "low-cost spline per fleeing ID": some 60 bytes a trail in the save, whatever
       its length), by the same planner that moves the boss (AF_HUNT.plan), so a print can never be anywhere the boss was not.
     SAMPLES, in the order they were laid (old to new, the order the visible segment pulses in):
       a PRINT every 4 m (C.PRINT tiles) of authored route distance, the first where the flight starts;
       a GATE print on both sides of every gate the route goes through (C.GATE_OFF tiles before and after the gate pad);
       an ARROW just past every decision (a pad with three or more ground ways out), pointing down the way taken.
       { i, k: 0 print | 1 gate | 2 arrow, side, s (tiles along the route), x, y, z (metres), fl (the floor it lies on),
         a (heading, radians), t (forest clock ms it was laid), node (the pad an arrow or a gate print belongs to) }
     FLOORS  every sample carries the floor of the walk surface it was laid on (from the world's line through `geo`; the
       ground sheet, 0, without a world). A query for one floor never returns a sample of another: a track on a bridge is not
       a track on the ground under it.
     KEPT    150 s (the survey's pursuitS) after the trail stopped being laid; the pinned hunt's trail is kept until its boss
       is reacquired (then the ordinary rule applies). Distant samples are data only: nothing is made for them until asked.
     STYLE   one kind a species, the brief's seven: a print shape, an echo, two colours, and a text cue so that the trail
       reads without colour (and without sound).
   API (T = AF_TRAILS.create({ plan, list, geo })): T.begin(actor, route, seq) -> id, T.sync(id, w), T.end(id, now, s),
     T.found(actorId, now), T.expire(now, pinnedActorId) -> [ids removed], T.get(id), T.of(actorId) -> [records, old to new],
     T.samples(rec, now) -> laid samples, T.points(id, { now, fl, box, max }) -> samples with u = 0 (oldest) .. 1 (newest),
     T.head(rec, now), T.last(rec, now), T.spline(rec, now) -> [[x, y, z, fl], …], T.list(now) -> draw-ordered summaries,
     T.near(x, y, fl, r, now) -> { trail, sample, d, last } | null, AF_TRAILS.STYLE, AF_TRAILS.clean(list). ---------- */
const AF_TRAILS = (() => {
  const C = { PRINT: 2, GATE_OFF: 0.75, ARROW_OFF: 1, KEEP: AF_DATA.defaults.pursuitS * 1000, MAX: 12 };
  /* the seven trail kinds: the survey's own words (AF_DATA.bosses[].trail) plus what a painter and a reader need */
  const LOOK = [
    { key: 'hoof', print: 'split-hoof', echo: 'moss-dot', col: '#c8892b', col2: '#6f9a3c', cue: 'split hoof prints' },
    { key: 'palm', print: 'palm', echo: 'blue-chip', col: '#d8402f', col2: '#3d7be0', cue: 'hand prints' },
    { key: 'ring', print: 'broken-ring', echo: 'chime', col: '#8a5bd6', col2: '#d9c7ff', cue: 'broken rings', sound: 'chime' },
    { key: 'petal', print: 'half-heart', echo: 'petal-pair', col: '#f08ab8', col2: '#ffd9e8', cue: 'halved heart petals' },
    { key: 'fork', print: 'gold-fork', echo: 'scorched-leaf', col: '#f2c230', col2: '#5a4a2a', cue: 'forked scorch marks' },
    { key: 'feather', print: 'feather-cut', echo: 'mint-eddy', col: '#f4f4ee', col2: '#7fe0c0', cue: 'paired feather cuts' },
    { key: 'scale', print: 'scale-fan', echo: 'pearl', col: '#3fc8d8', col2: '#f3f0ff', cue: 'scale fans and pearls' },
  ];
  const STYLE = AF_DATA.bosses.map((b, i) => Object.assign({ sp: i, boss: b.id, name: b.trail }, LOOK[i]));
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  /* a saved list made safe: bounded, well-formed records only (the route itself is checked by the planner when it is used) */
  function clean(list) {
    const out = [], N = AF.graph().nodes.length, seen = new Set();
    if (!Array.isArray(list)) return out;
    for (const r of list) {
      if (!r || typeof r !== 'object' || typeof r.id !== 'string' || seen.has(r.id) || typeof r.a !== 'string') continue;
      if (!Array.isArray(r.nodes) || r.nodes.length < 2 || r.nodes.length > 64 || !r.nodes.every(v => Number.isInteger(v) && v >= 0 && v < N)) continue;
      if (!(r.sp >= 0 && r.sp < STYLE.length) || !(num(r.v, 0) > 0)) continue;
      const w = {}; if (r.w && typeof r.w === 'object') for (const k of Object.keys(r.w)) { const i = +k, s = +r.w[k]; if (Number.isInteger(i) && i >= 0 && i < r.nodes.length && s > 0 && s <= 600) w[i] = s; }
      seen.add(r.id);
      out.push({ id: r.id, a: r.a, n: num(r.n, 0) | 0, sp: r.sp | 0, k: r.k === 'yield' ? 'yield' : 'flee', nodes: r.nodes.slice(), off: Math.max(0, num(r.off, 0)), v: r.v, w, t0: num(r.t0, 0), end: num(r.end, -1), endAt: Math.max(0, num(r.endAt, 0)), found: Math.max(0, num(r.found, 0)) });
      if (out.length >= C.MAX * 2) break;
    }
    return out;
  }
  function create(o) {
    const plan = o.plan, list = o.list, geo = o.geo || null, G = AF.graph(), cache = new Map();
    const PM = new WeakMap(), planR = r => { let pl = PM.get(r); if (!pl) { pl = plan({ n: r.nodes, off: r.off, v: r.v, w: r.w }); if (pl) PM.set(r, pl); } return pl; };   // a record's plan, remembered until its waits change
    const get = id => list().find(r => r.id === id) || null;
    const of = actorId => list().filter(r => r.a === actorId).sort((p, q) => p.t0 - q.t0);
    /* every sample of a trail's whole route, in the order laid; made once a plan and kept in memory only */
    function all(r) {
      const pl = planR(r); if (!pl) return [];
      const key = r.id + '|' + pl.key; let c = cache.get(key); if (c) return c;
      const raw = [], last = r.nodes.length - 1, lo = pl.off, hi = pl.len, eps = 1e-6;
      for (let s = lo; s < hi - eps; s += C.PRINT) raw.push({ s, k: 0, side: 0, node: -1 });
      for (let i = 0; i <= last; i++) {
        const v = r.nodes[i], sN = pl.nodeS[i];
        const gate = (i < last && pl.legs[i].pass) || (i > 0 && pl.legs[i - 1].pass);
        if (gate) for (const side of [-1, 1]) { const s = sN + side * C.GATE_OFF; if (s >= lo - eps && s <= hi + eps) raw.push({ s: Math.min(hi, Math.max(lo, s)), k: 1, side, node: v }); }
        if (i < last && pl.deg(v) >= 3 && sN + C.ARROW_OFF >= lo - eps) raw.push({ s: Math.min(hi, sN + C.ARROW_OFF), k: 2, side: 0, node: v });
      }
      raw.sort((p, q) => p.s - q.s || p.k - q.k);
      c = raw.map((q, i) => { const p = pl.atS(q.s, geo); return { i, k: q.k, side: q.side, node: q.node, s: q.s, x: p.x, y: p.y, z: p.z, fl: p.fl, a: p.a, t: r.t0 + pl.tAt(q.s) * 1000 }; });
      if (cache.size > 48) cache.clear();
      cache.set(key, c); return c;
    }
    /* how far along its route the trail has been laid at `now` */
    function headS(r, now) { const pl = planR(r); if (!pl) return 0; const stop = r.end >= 0 ? Math.min(r.end, pl.len) : pl.len; if (r.endAt && now >= r.endAt) return stop; return Math.max(pl.off, Math.min(stop, pl.sAt((now - r.t0) / 1000))); }
    function samples(r, now) { const a = all(r), h = headS(r, now) + 1e-6; let n = 0; while (n < a.length && a[n].s <= h && a[n].t <= now + 1e-6) n++; return n === a.length ? a : a.slice(0, n); }
    function head(r, now) { const pl = planR(r); if (!pl) return null; const s = headS(r, now), p = pl.atS(s, geo); return { s, x: p.x, y: p.y, z: p.z, fl: p.fl, a: p.a, ref: p.ref, moving: !r.endAt }; }
    function last(r, now) { const a = samples(r, now); for (let i = a.length - 1; i >= 0; i--) if (a[i].k !== 2) return a[i]; return a.length ? a[a.length - 1] : null; }
    return {
      C, STYLE, get, of, samples, head, last,
      /* `seq` is the director's own saved counter, so an id is never used twice, whatever has expired since */
      begin(actor, route, seq) {
        const L = list(), id = 'AFT-' + String(seq).padStart(4, '0');
        L.push({ id, a: actor.id, n: actor.n | 0, sp: actor.sp, k: route.k === 'yield' ? 'yield' : 'flee', nodes: route.n.slice(), off: route.off || 0, v: route.v, w: Object.assign({}, route.w), t0: route.t0, end: -1, endAt: 0, found: 0 });
        while (L.length > C.MAX * 2) L.shift();
        return id;
      },
      sync(id, w) { const r = get(id); if (r) { r.w = Object.assign({}, w); PM.delete(r); } },
      /* the boss stopped laying it (it arrived, was killed, or took another way): `s` cuts it short where it stood */
      end(id, now, s) { const r = get(id); if (!r || r.endAt) return false; if (s >= 0) r.end = s; r.endAt = Math.max(now, 1); return true; },
      found(actorId, now) { let n = 0; for (const r of list()) if (r.a === actorId && !r.found) { r.found = Math.max(now, 1); n++; } return n; },
      /* when a trail is dropped: 150 s after it stopped; the pinned hunt's, not before its boss is found again */
      expires(r, pin) { if (!r.endAt) return Infinity; if (pin && r.a === pin && !r.found) return Infinity; return r.endAt + C.KEEP + (typeof PT_FOOD !== 'undefined' ? PT_FOOD.k('trail') : 0) /* v720: Glass Mint Tea */; },
      expire(now, pin) { const L = list(), gone = []; for (let i = L.length - 1; i >= 0; i--) if (this.expires(L[i], pin) <= now) { gone.push(L[i].id); L.splice(i, 1); } return gone; },
      /* the laid samples of one trail, oldest first, each with u = 0..1 (the pulse runs from old to new) */
      points(id, q) {
        const r = typeof id === 'string' ? get(id) : id; q = q || {}; if (!r) return [];
        const now = q.now, a = samples(r, now), out = [], n = a.length, b = q.box;
        for (let i = 0; i < n; i++) { const p = a[i]; if (q.fl != null && p.fl !== q.fl) continue; if (b && (p.x < b[0] || p.y < b[1] || p.x > b[2] || p.y > b[3])) continue; out.push({ i: p.i, k: p.k, side: p.side, node: p.node, s: p.s, x: p.x, y: p.y, z: p.z, fl: p.fl, a: p.a, t: p.t, u: n > 1 ? i / (n - 1) : 1 }); }
        return q.max > 0 && out.length > q.max ? out.slice(out.length - q.max) : out;
      },
      /* the cheap line of a trail for the maps: where it began, the pads it has passed, where its head is */
      spline(r, now) { const pl = planR(r); if (!pl) return []; const h = headS(r, now), pts = [], put = s => { const p = pl.atS(s, geo); pts.push([p.x, p.y, p.z, p.fl]); }; put(pl.off); for (let i = 0; i < r.nodes.length; i++) if (pl.nodeS[i] > pl.off + 1e-6 && pl.nodeS[i] < h - 1e-6) put(pl.nodeS[i]); if (h > pl.off + 1e-6) put(h); return pts; },
      /* every trail there is, in the order to draw them: a yield under a flight (the loser's scales lie under the victor's
         prints), then older first */
      list(now, pin) {
        return list().slice().sort((p, q) => (p.k === 'yield' ? 0 : 1) - (q.k === 'yield' ? 0 : 1) || p.t0 - q.t0 || (p.id < q.id ? -1 : 1)).map(r => {
          const a = samples(r, now), fls = []; for (const p of a) if (!fls.includes(p.fl)) fls.push(p.fl);
          return { id: r.id, actor: r.a, serial: r.n, sp: r.sp, kind: r.k, layer: r.k === 'yield' ? 0 : 1, style: STYLE[r.sp], t0: r.t0, endAt: r.endAt, done: !!r.endAt, found: !!r.found, expires: this.expires(r, pin), count: a.length, floors: fls, head: head(r, now), last: last(r, now) };
        });
      },
      /* the laid sample nearest a point on one floor (examining a print; the map's "last confirmed print") */
      near(x, y, fl, rad, now) {
        let best = null;
        for (const r of list()) { const a = samples(r, now), lp = last(r, now); for (const p of a) { if (p.fl !== fl) continue; const d = Math.hypot(p.x - x, p.y - y); if (d <= rad && (!best || d < best.d)) best = { trail: r.id, actor: r.a, sample: p, d, last: !!lp && lp.i === p.i }; } }
        return best;
      },
      degOf: v => G.adj[v].length,
    };
  }
  return { C, STYLE, create, clean };
})();
