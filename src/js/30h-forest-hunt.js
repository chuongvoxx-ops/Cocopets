/* ---------- AF_HUNT: Ancient Forest, the roaming hunt director (W5; docs/FOREST.md §5.3; trails are 30h2) ----------
   Seven species of mini-boss roam twelve arenas, three at a time. This file is the one authority on who they are, where
   they are, what they are doing and how hurt they are. It is PURE: it runs on AF.graph() and AF.clock, draws nothing and
   touches no engine object, so the very same code is the game's director and the cheap distant simulation: a boss three
   districts away and a boss on screen go through the same state transitions, in node and in the browser alike.
   Nothing here runs until something calls it (the save branch and the module are only registered at load).

   HOW IT RUNS   The director is an event machine on the forest clock. Every timer is an absolute value of AF.clock (ms) kept in
     the state; H.tick() carries out, in time order, every event that has come due since the last call, however long ago that
     was. So one call a frame near the player, one call every half second far away and one call after an hour's absence give the
     same forest, and a reload continues exactly where the save stopped (there are no callbacks to go stale). A boss on the
     road is nowhere but on its route: its place is the authored distance (the survey's link and passage lengths) covered in
     the real time elapsed, at about 1.15 x the pet's run (0.85 x on the flight at 30%: it limps), with a pause at each bend.
   THE STATE IS THE SAVE   H.state() is plain JSON and is the hunt branch of st.af itself (AF.save.reg('hunt')): actor id,
     serial, species, HP, statuses, threat, destination, route and progress, used and queued thresholds, trails, the contest,
     reward key, reservations (an actor's `to`, a challenger's `pair`, the contest's `exit`), every timer and the dice.
     Everything else (route plans, prints, the next event) is derived and rebuilt on demand.
   THE BODY SEAM   A boss near the player gets an engine body from the bosses module (W4). The body never owns the truth:
     it REPORTS  H.damage(id, amount, { by })   real player (or trap) damage; lethal hits resolve first
                 H.stagger(id, { by })          a stagger (the player's count against the staggered boss in a contest)
                 H.exchange(key, { landed, dmg, stagger })   the outcome of one rival cast the director handed to it
                 H.kill(id, { by })             the body died in the engine
                 H.contact(id)                  the boss still has the player in its fight (keeps it `engaged`)
                 H.arrived(id)                  its legs reached the arena up to 1 s before the schedule did
     and is ASKED (o.bodies, all optional):  live(id), rival(attacker, victim, moveIx, key) -> true if it will cast and
                 report, pickMove(id, { heavy, rival, cands }) -> moveIx, retire(id) (stale hazards off).
     H.pos(id) is where the body must be; H.actor(id) is what it must show.
   STATES   incoming (appearing, or walking calmly to another arena) | patrol | engaged | fleeing | hiding (arrived after a
     flight, exact perch not yet found again) | clashing | yielding. All seven hold one of the three slots.
   RULES, each with its test in tests/_forest-hunt*.js: see the functions below; numbers are C (the survey's designDefaults
     where it has them).
   API   AF_HUNT.create(o) -> H; AF_HUNT.fresh() / .clean(o) (the save branch); AF_HUNT.plan(route) (the planner trails share);
     AF_HUNT.C. In the game the module `hunt` (made.hunt) is H plus the frame hooks. ---------- */
const AF_HUNT = (() => {
  /* (v636 P2-crowd) who lives in a territory now: Cinderquill's are held by another kind until it has its rules (30a3) */
  const kindOf = h => (typeof AF_PACKS !== 'undefined' && AF_PACKS.STAND[h.ix] != null ? AF_PACKS.STAND[h.ix] : h.sp);
  const D = AF_DATA, DF = D.defaults, PADS = 'ABCDEFGHIJKLMNOP', ND = D.districts.length, NSP = D.bosses.length;
  const C = {
    CAP: DF.bossCap, TH: DF.flightHP.slice(),          // three slots; flight at 65% and 30% of maximum HP
    SIGNAL: 5000, CALL: 1500, LOCK: 20000, RETRY: 5000, // arrival signal, retreat call, flight lock, "no destination" retry
    REPLACE: DF.bossReplaceS.map(s => s * 1000), CALM: DF.calmRoamS.map(s => s * 1000), UNUSED: 300000,
    CLASH_P: DF.clashChance, CLASH_CD: DF.clashCooldownS * 1000, CLASH_LIMIT: DF.clashLimitS * 1000,
    DISPLAY: 1500, EX: [0, 4000, 8000], ANSWER: 2000, LIVE_GRACE: 1500, RIVAL_CAP: 0.04, EXPOSE: 2500,
    HEAVY_P: 1.2, LAND_H: 0.55, LAND_L: 0.5, STAG_L: 0.4, RIVAL_DMG: 0.02,   // the unseen exchange: chances and damage a power
    REPOP: DF.repopS * 1000, WAVE: 2000, STAGGER: 2000, KEEP: DF.pursuitS * 1000,
    PET_V: 4.3, FLEE_K: 1.15, CALM_K: 0.55,             // tiles/s: the pet's run (20b), a flight, a calm walk
    HURT_K: 0.85,                                       // the second flight (at 30%): it limps, slower than the pet, so the hunt ends in a running fight and not in a second long run after it
    BEND: 0.6, PAUSE_PAD: 0.8, PAUSE_SPINE: 0.5,        // a turn of 35 degrees or more is a bend: drink at a pad, vault on a spine
    SIGHT: 9, EXAMINE: 1.25, DISENGAGE: 15000,          // 18 m, 2.5 m (tiles); a fight with no contact for 15 s is over
    ARR_GAP: 10000, GATE_WAIT: 5, GATE_WAIT_MAX: 30,    // no second arrival on the player within 10 s: wait at the far gate (s)
    LATE: 0.6,                                          // a sixth move needs HP under 60% and the first retreat spent
    EARLY: 1000,                                        // a body may reach its arena up to 1 s before the schedule
    CATCHUP: 7200000,                                   // after an absence, at most the last two hours are simulated
  };
  const STATES = ['incoming', 'patrol', 'engaged', 'fleeing', 'hiding', 'clashing', 'yielding'];
  /* how each body takes the same road (a hint for the body's motion, by species: the route itself is one for all, on paths
     the pet can follow): the bison and the macaque on the ground (the macaque by the roots), the bell demon, the mantis, the
     dragon and the wyvern low in the air, the river dragon along the water or gliding just above dry ground */
  const GAIT = ['ground', 'root', 'air', 'air', 'air', 'air', 'water'];
  const dOf = v => (v >> 4) + 1, Mof = d => (d - 1) * 16 + 12;
  const fin = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d), bit = v => (v ? 1 : 0), str = (v, d) => (typeof v === 'string' && v.length <= 32 ? v : d);
  const isD = d => Number.isInteger(d) && d >= 1 && d <= ND;

  /* ---- the fixed topology the director reads (made once from AF.graph(); nothing in it is ever written again) ---- */
  let TP = null;
  function topo() {
    if (TP) return TP;
    const G = AF.graph(), N = G.nodes.length, pas = new Map(); for (const p of D.passages) pas.set(p.id, p);
    const nbr = []; for (let d = 0; d <= ND; d++) nbr.push([]);
    for (const e of G.edges) if (e.kind === 'passage') { const da = dOf(e.a), db = dOf(e.b); nbr[da].push({ d: db, e, gate: e.a, far: e.b }); nbr[db].push({ d: da, e, gate: e.b, far: e.a }); }
    for (const l of nbr) l.sort((p, q) => p.d - q.d || p.gate - q.gate);
    const dd = []; for (let a = 0; a <= ND; a++) { const row = new Array(ND + 1).fill(99); if (a) { row[a] = 0; const q = [a]; for (let h = 0; h < q.length; h++) for (const x of nbr[q[h]]) if (row[x.d] === 99) { row[x.d] = row[q[h]] + 1; q.push(x.d); } } dd.push(row); }
    const adj = G.adj.map(l => l.filter(e => e.kind === 'walk' || e.kind === 'passage')), deg = adj.map(l => l.length);
    const edge = (u, v) => { let b = null; const l = adj[u]; if (!l) return null; for (const e of l) if ((e.a === u ? e.b : e.a) === v && (!b || e.len < b.len)) b = e; return b; };
    const habAt = new Array(N).fill(null), habs = [];
    for (const z of D.districts) for (const h of z.habitats) { const v = z.pad0 + PADS.indexOf(h.pad); habAt[v] = h; habs[h.ix] = { h, d: z.id, node: v, pad: h.pad }; }
    /* the sub-area a boss empties: an arena M and the pack territories joined to it by a walk or a jump link; on the road, the
       territory of the pad it runs through */
    const sub = [];
    for (let v = 0; v < N; v++) { const k = v & 15, s = []; if (k < 12) { if (habAt[v]) s.push(habAt[v].ix); } else if (k === 12) { for (const e of G.adj[v]) { if (e.kind !== 'walk' && e.kind !== 'jump') continue; const u = e.a === v ? e.b : e.a; if (habAt[u] && !s.includes(habAt[u].ix)) s.push(habAt[u].ix); } s.sort((a, b) => a - b); } sub.push(s); }
    const home = D.bosses.map(b => { const r = new Array(ND + 1).fill(false); for (const d of b.homes) r[d] = true; return r; });
    const lines = new Map();
    const line = (e, rev) => { const k = e.ref + (rev ? '<' : '>'); let p = lines.get(k); if (p) return p; if (e.kind === 'passage') p = pas.get(e.ref).spine.slice(); else { const A = G.nodes[e.a], B = G.nodes[e.b]; p = [[A.x, A.y, A.z], [B.x, B.y, B.z]]; } if (rev) p = p.slice().reverse(); lines.set(k, p); return p; };
    const heavy = D.bosses.map(b => b.moves.map(m => m.p >= C.HEAVY_P));
    /* the protected rest points (01 P, 05 O, 10 N): a boss on the road goes round a camp whenever the graph lets it */
    const camp = new Array(N).fill(false); for (const z of D.districts) if (z.camp) camp[z.pad0 + PADS.indexOf(z.camp)] = true;
    return (TP = { G, N, nbr, dd, adj, deg, edge, habAt, habs, sub, home, line, pas, heavy, camp });
  }

  /* ---- the planner: a route (pads in order) -> where the boss is at any moment. Distances are the survey's authored link
     and passage lengths; a walk link runs straight from pad to pad and a passage along its spine until the world's final
     centre-lines are there (geo), which change where a point is drawn but never how long the way is. ---- */
  const PLANS = new Map();
  function plan(desc) {
    const T = topo(), n = desc.n, off = desc.off > 0 ? desc.off : 0, v = desc.v, w = desc.w || null;
    let wk = ''; if (w) for (const k of Object.keys(w).sort((a, b) => a - b)) if (w[k] > 0) wk += k + ':' + w[k] + ';';
    const key = n.join('.') + '|' + off + '|' + v + '|' + wk; let pl = PLANS.get(key); if (pl) return pl;
    const all = [], legs = [], nodeS = [0], last = n.length - 1; let s = 0, pa = 0, have = false;
    for (let i = 0; i < last; i++) {
      const e = T.edge(n[i], n[i + 1]); if (!e) return null;
      const rev = e.a !== n[i], pts = T.line(e, rev), seg = []; let raw = 0;
      for (let j = 1; j < pts.length; j++) { const l = Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); seg.push(l); raw += l; }
      const s0 = s; let f = 0;
      for (let j = 0; j < seg.length; j++) {
        const A = pts[j], B = pts[j + 1], len = raw > 0 ? seg[j] * e.len / raw : e.len / seg.length, a = Math.atan2(B[1] - A[1], B[0] - A[0]);
        let pz = 0; if (have) { let da = Math.abs(a - pa); if (da > Math.PI) da = 2 * Math.PI - da; if (da >= C.BEND) pz = j === 0 ? C.PAUSE_PAD : C.PAUSE_SPINE; }
        if (j === 0 && w && w[i] > 0) pz += w[i];
        const f1 = j === seg.length - 1 ? 1 : f + (raw > 0 ? seg[j] / raw : 1 / seg.length);
        all.push({ leg: i, e, rev, f0: f, f1, x0: A[0], y0: A[1], z0: A[2], x1: B[0], y1: B[1], z1: B[2], len, s0: s, s1: s + len, pz, ta: 0, tb: 0, a });
        s += len; f = f1; pa = a; have = true;
      }
      legs.push({ e, rev, s0, s1: s, pass: e.kind === 'passage', mid: (s0 + s) / 2 }); nodeS.push(s);
    }
    const use = [], len = s;
    for (const p of all) { if (p.s1 <= off + 1e-9) continue; if (p.s0 < off) { const q = (off - p.s0) / p.len; use.push(Object.assign({}, p, { x0: p.x0 + (p.x1 - p.x0) * q, y0: p.y0 + (p.y1 - p.y0) * q, z0: p.z0 + (p.z1 - p.z0) * q, f0: p.f0 + (p.f1 - p.f0) * q, s0: off, len: p.s1 - off, pz: 0 })); } else use.push(p); }
    let t = 0; for (const p of use) { p.ta = t + p.pz; p.tb = p.ta + p.len / v; t = p.tb; }
    const dur = t, end = T.G.nodes[n[last]];
    const tAt = q => { for (let i = 0; i < use.length; i++) { const p = use[i]; if (q <= p.s1 + 1e-9) return q <= p.s0 ? (i ? p.ta - p.pz : 0) : Math.min(p.tb, p.ta + (q - p.s0) / v); } return dur; };
    const sAt = q => { for (const p of use) { if (q < p.ta) return p.s0; if (q <= p.tb) return Math.min(p.s1, p.s0 + (q - p.ta) * v); } return use.length ? len : Math.max(off, len); };
    const atS = (q, geo) => {
      if (!use.length) return { x: end.x, y: end.y, z: end.z, fl: 0, a: 0, ref: null, f: 1, leg: last - 1, s: len };
      let p = use[use.length - 1]; for (const c of use) if (q <= c.s1 + 1e-9) { p = c; break; }
      const u = p.len > 0 ? Math.min(1, Math.max(0, (q - p.s0) / p.len)) : 1, ft = p.f0 + (p.f1 - p.f0) * u, fe = p.rev ? 1 - ft : ft;
      const g = geo ? geo(p.e.ref, fe, p.e) : null;
      if (g) return { x: g.x, y: g.y, z: g.z, fl: g.fl | 0, a: typeof g.a === 'number' ? (p.rev ? g.a + Math.PI : g.a) : p.a, ref: p.e.ref, f: fe, leg: p.leg, s: q };
      return { x: p.x0 + (p.x1 - p.x0) * u, y: p.y0 + (p.y1 - p.y0) * u, z: p.z0 + (p.z1 - p.z0) * u, fl: 0, a: p.a, ref: p.e.ref, f: fe, leg: p.leg, s: q };
    };
    const nodeT = nodeS.map(q => tAt(q));
    pl = { key, nodes: n.slice(), off, v, len, dur, pieces: use, legs, nodeS, nodeT, tAt, sAt, atS, deg: x => T.deg[x], ev: null };
    if (PLANS.size > 96) PLANS.clear();
    PLANS.set(key, pl); return pl;
  }
  /* the plan of a live route record, remembered by the record itself (forgotten whenever its waits change) */
  const RP = new WeakMap();
  const planOf = r => { let pl = RP.get(r); if (!pl) { pl = plan(r); if (pl) RP.set(r, pl); } return pl; };
  /* a route's events in time order: 0 start (it leaves its arena), 1 a pad reached, 2 a wait at a gate is over, 3 the seam
     in the middle of a passage, 4 the arrival signal (5 s before), 5 arrival */
  function routeEvents(r) {
    const pl = planOf(r); if (!pl) return []; if (pl.ev) return pl.ev;
    const ev = [], last = r.n.length - 1, eps = 1e-7;
    if (!(pl.off > 0)) ev.push({ t: 0, k: 0, i: 0 });
    for (let i = 1; i <= last; i++) if (pl.nodeS[i] > pl.off + eps) { ev.push({ t: pl.nodeT[i], k: i === last ? 5 : 1, i }); if (r.w && r.w[i] > 0) ev.push({ t: pl.nodeT[i] + r.w[i], k: 2, i }); }
    for (let i = 0; i < last; i++) if (pl.legs[i].pass && pl.legs[i].mid > pl.off + eps) ev.push({ t: pl.tAt(pl.legs[i].mid), k: 3, i });
    ev.push({ t: Math.max(0, pl.dur - C.SIGNAL / 1000), k: 4, i: last });
    ev.sort((p, q) => p.t - q.t || p.k - q.k || p.i - q.i);
    return (pl.ev = ev);
  }

  /* ---- the save branch ---- */
  function fresh() {
    const slots = []; for (let i = 0; i < C.CAP; i++) slots.push({ a: '', due: 0 });
    return { v: 1, on: 0, first: 0, rs: 0, n: 0, cn: 0, tn: 0, t: 0, slots, act: [], bag: [], want: -1, wantBy: '', pin: '', used: new Array(ND + 1).fill(null), arrAt: new Array(ND + 1).fill(null), holds: [], clash: null, cool: [], paid: [], dead: [], tr: [] };
  }
  function cleanRoute(r) {
    if (!r || typeof r !== 'object' || !Array.isArray(r.n) || r.n.length < 2 || r.n.length > 64) return null;
    const T = topo(); for (let i = 0; i < r.n.length; i++) { if (!Number.isInteger(r.n[i]) || r.n[i] < 0 || r.n[i] >= T.N) return null; if (i && !T.edge(r.n[i - 1], r.n[i])) return null; }
    if ((r.n[r.n.length - 1] & 15) !== 12 || !(fin(r.v, 0) > 0)) return null;
    const w = {}; if (r.w && typeof r.w === 'object') for (const k of Object.keys(r.w)) { const i = +k, s = +r.w[k]; if (Number.isInteger(i) && i > 0 && i < r.n.length && s > 0 && s <= 600) w[i] = s; }
    return { k: r.k === 'flee' || r.k === 'yield' ? r.k : 'calm', n: r.n.slice(), off: Math.max(0, fin(r.off, 0)), v: r.v, w, t0: fin(r.t0, 0), ni: Math.max(0, fin(r.ni, 0) | 0), sx: Math.max(-1, fin(r.sx, -1) | 0), rc: Math.max(-1, fin(r.rc, -1) | 0), s0: bit(r.s0), o: isD(r.o) ? r.o : 0, tr: str(r.tr, ''), by: Array.isArray(r.by) ? r.by.filter(isD).slice(0, ND) : [], h: bit(r.h), f: bit(r.f) };
  }
  function cleanActor(a) {
    if (!a || typeof a !== 'object' || typeof a.id !== 'string' || !/^AFB-\d{4,}$/.test(a.id) || !(a.sp >= 0 && a.sp < NSP) || !Number.isInteger(a.sp)) return null;
    const max = fin(a.max, 0); if (!(max > 0)) return null; const hp = Math.min(max, fin(a.hp, 0)); if (!(hp > 0)) return null;
    const fx = {}; if (a.fx && typeof a.fx === 'object') { let n = 0; for (const k of Object.keys(a.fx)) if (/^[a-z]{1,12}$/.test(k) && typeof a.fx[k] === 'number' && isFinite(a.fx[k]) && n++ < 12) fx[k] = a.fx[k]; }
    const conf = a.conf && typeof a.conf === 'object' && isD(a.conf.d) ? { d: a.conf.d, x: fin(a.conf.x, 0), y: fin(a.conf.y, 0), z: fin(a.conf.z, 0), fl: fin(a.conf.fl, 0) | 0, t: fin(a.conf.t, 0) } : null;
    return { id: a.id, n: Math.max(1, fin(a.n, 1) | 0), sp: a.sp, st: STATES.includes(a.st) ? a.st : 'patrol', d: isD(a.d) ? a.d : 0, at: isD(a.at) ? a.at : 0, to: isD(a.to) ? a.to : 0, last: isD(a.last) ? a.last : 0,
      hp, max, used: [bit(a.used && a.used[0]), bit(a.used && a.used[1])], q: [bit(a.q && a.q[0]), bit(a.q && a.q[1])], lock: fin(a.lock, 0), thr: Math.max(0, fin(a.thr, 0)), thrAt: fin(a.thrAt, 0), hunted: bit(a.hunted),
      calm: fin(a.calm, 0), hide: fin(a.hide, 0), born: fin(a.born, 0), arr: fin(a.arr, 0), sig: bit(a.sig), r: cleanRoute(a.r), pair: str(a.pair, ''), cl: str(a.cl, ''), exp: fin(a.exp, 0), defer: str(a.defer, ''), clr: bit(a.clr),
      seen: bit(a.seen), conf, fx, rk: str(a.rk, 'afh:' + a.id), x: Math.max(0, fin(a.x, 0) | 0) };
  }
  function clean(o) {
    const S = fresh(); if (!o || typeof o !== 'object') return S;
    S.on = bit(o.on); S.first = bit(o.first); S.rs = fin(o.rs, 0) | 0; S.n = Math.max(0, fin(o.n, 0) | 0); S.cn = Math.max(0, fin(o.cn, 0) | 0); S.tn = Math.max(0, fin(o.tn, 0) | 0); S.t = Math.max(0, fin(o.t, 0));
    const ids = new Set(), sps = new Set();
    if (Array.isArray(o.act)) for (const raw of o.act) { const a = cleanActor(raw); if (!a || ids.has(a.id) || sps.has(a.sp) || S.act.length >= C.CAP) continue; ids.add(a.id); sps.add(a.sp); S.act.push(a); if (a.n > S.n) S.n = a.n; }
    /* the contest: both there, both its own */
    const c = o.clash;
    if (c && typeof c === 'object' && typeof c.id === 'string' && isD(c.d) && isD(c.exit)) {
      const A = S.act.find(a => a.id === c.a), B = S.act.find(a => a.id === c.b);
      if (A && B && A !== B && A.cl === c.id && B.cl === c.id && A.at === c.d && B.at === c.d) {
        const ex = []; if (Array.isArray(c.ex)) for (const e of c.ex.slice(0, 3)) { if (!e || typeof e !== 'object') break; ex.push({ lead: bit(e.lead), hm: Math.min(5, Math.max(0, fin(e.hm, 0) | 0)), lm: Math.min(5, Math.max(0, fin(e.lm, 0) | 0)), tL: fin(e.tL, 0), tA: fin(e.tA, 0), r: [0, 1, 2].map(i => Math.min(1, Math.max(0, fin(e.r && e.r[i], 0)))), lv: [bit(e.lv && e.lv[0]), bit(e.lv && e.lv[1])] }); }
        const two = v => [Math.max(0, fin(v && v[0], 0)), Math.max(0, fin(v && v[1], 0))];
        S.clash = { id: c.id, d: c.d, a: c.a, b: c.b, t0: fin(c.t0, S.t), exit: c.exit, by: Array.isArray(c.by) ? c.by.filter(isD).slice(0, ND) : [], k: Math.min(12, Math.max(0, fin(c.k, 0) | 0)), sc: two(c.sc), ex,
          dm: [0, 1, 2].map(i => two(c.dm && c.dm[i])), done: Array.isArray(c.done) ? c.done.filter(k => /^[0-2][LA]$/.test(k)).slice(0, 6) : [], pend: Array.isArray(c.pend) ? c.pend.filter(p => Array.isArray(p) && /^[0-2][LA]$/.test(p[0])).map(p => [p[0], fin(p[1], 0)]).slice(0, 6) : [], x: [two(c.x && c.x[0]), two(c.x && c.x[1])], was: [str(c.was && c.was[0], 'patrol'), str(c.was && c.was[1], 'patrol')] };
        if (S.clash.k > S.clash.ex.length * 4 && S.clash.k < 12) S.clash.k = S.clash.ex.length * 4;
      }
    }
    /* every actor somewhere legal: a route that no longer holds on the graph, or a state without what it needs, settles */
    const keep = [];
    for (const a of S.act) {
      if (a.cl && !(S.clash && S.clash.id === a.cl)) a.cl = '';
      if (a.st === 'clashing' && !a.cl) a.st = 'patrol';
      if (a.cl) { a.st = 'clashing'; a.r = null; a.to = 0; }
      if (a.r) { a.to = dOf(a.r.n[a.r.n.length - 1]); a.at = 0; if (a.st !== 'fleeing' && a.st !== 'yielding') a.st = 'incoming'; if (!a.d) a.d = dOf(a.r.n[0]); }
      else if (a.st === 'incoming' && a.to && a.arr > 0) { a.at = 0; a.d = a.to; }
      else if (!a.cl) { a.at = a.at || a.to || a.d; a.to = 0; if (a.st === 'incoming' || a.st === 'fleeing' || a.st === 'yielding') a.st = 'patrol'; }
      if (!a.at && !a.to) continue;
      if (a.at) { a.d = a.at; const h = keep.filter(b => b.at === a.at); if (h.length && !(a.cl && h.length === 1 && h[0].cl === a.cl)) continue; }
      if (a.pair && !ids.has(a.pair)) a.pair = '';
      if (a.defer && a.defer !== '-' && !ids.has(a.defer)) a.defer = '-';
      keep.push(a);
    }
    S.act = keep; const liveIds = new Set(keep.map(a => a.id));
    if (S.clash && !(liveIds.has(S.clash.a) && liveIds.has(S.clash.b))) { S.clash = null; for (const a of S.act) if (a.cl) { a.cl = ''; a.st = 'patrol'; } }
    const placed = new Set();
    if (Array.isArray(o.slots)) for (let i = 0; i < C.CAP; i++) { const s = o.slots[i]; if (!s || typeof s !== 'object') continue; if (typeof s.a === 'string' && liveIds.has(s.a) && !placed.has(s.a)) { S.slots[i].a = s.a; placed.add(s.a); } else S.slots[i].due = Math.max(0, fin(s.due, 0)); }
    for (const a of S.act) if (!placed.has(a.id)) { const s = S.slots.find(x => !x.a); s.a = a.id; s.due = 0; placed.add(a.id); }
    if (Array.isArray(o.bag)) for (const v of o.bag) if (Number.isInteger(v) && v >= 0 && v < NSP && !S.bag.includes(v)) S.bag.push(v);
    S.want = Number.isInteger(o.want) && o.want >= 0 && o.want < NSP ? o.want : -1; S.wantBy = S.want >= 0 ? str(o.wantBy, 'lure') : '';
    S.pin = typeof o.pin === 'string' && liveIds.has(o.pin) ? o.pin : '';
    for (const k of ['used', 'arrAt']) if (Array.isArray(o[k])) for (let d = 1; d <= ND; d++) S[k][d] = typeof o[k][d] === 'number' && isFinite(o[k][d]) ? o[k][d] : null;
    const hs = new Set();
    if (Array.isArray(o.holds)) for (const h of o.holds) { if (!Array.isArray(h) || !Number.isInteger(h[0]) || h[0] < 0 || h[0] >= D.counts.sites || hs.has(h[0])) continue; const by = Array.isArray(h[1]) ? h[1].filter((t, i, l) => typeof t === 'string' && liveIds.has(t.replace(/~$/, '')) && l.indexOf(t) === i) : []; hs.add(h[0]); S.holds.push([h[0], by, by.length ? 0 : Math.max(S.t, fin(h[2], 0), 1), fin(h[3], 0), fin(h[4], 0)]); }
    if (Array.isArray(o.cool)) for (const c2 of o.cool) if (Array.isArray(c2) && liveIds.has(c2[0]) && fin(c2[1], 0) > 0 && !S.cool.some(x => x[0] === c2[0])) S.cool.push([c2[0], c2[1]]);
    for (const k of ['paid', 'dead']) if (Array.isArray(o[k])) S[k] = o[k].filter(v => typeof v === 'string' && v.length <= 32 && !(k === 'dead' && liveIds.has(v))).slice(-32);
    /* whoever stands in an arena (or has been announced to one) holds its packs away: a save that lost that is mended,
       and a tag whose boss is neither there nor on that road is dropped (its packs come home after the usual wait) */
    const T = topo();
    for (const r of S.holds) { const hd = T.habs[r[0]].d, hn = T.habs[r[0]].node, n0 = r[1].length;
      r[1] = r[1].filter(t => { const tr = t.endsWith('~'), a = S.act.find(x => x.id === (tr ? t.slice(0, -1) : t)); return !!a && (tr ? !!(a.r && a.r.n.includes(hn)) : (a.at === hd || (a.to === hd && !!a.sig) || !!(a.r && !a.r.s0 && a.r.o === hd))); });
      if (n0 && !r[1].length) r[2] = Math.max(S.t, 1) + C.REPOP; }
    for (const a of S.act) { const d = a.at || (a.sig ? a.to : 0); if (!d) continue; for (const h of T.sub[Mof(d)]) { let r = S.holds.find(q => q[0] === h); if (!r) { r = [h, [], 0, 0, 0]; S.holds.push(r); } if (!r[1].includes(a.id)) r[1].push(a.id); r[2] = 0; } }
    S.tr = AF_TRAILS.clean(o.tr);
    for (const a of S.act) if (a.r && a.r.tr && !S.tr.some(t => t.id === a.r.tr)) a.r.tr = '';
    /* the counters stand above every id ever seen, so a new actor, contest or trail can never take an old one's name */
    const num = id => { const m = /(\d+)$/.exec(id); return m ? +m[1] : 0; };
    for (const id of S.dead.concat(S.paid)) S.n = Math.max(S.n, num(id)); for (const t of S.tr) S.tn = Math.max(S.tn, num(t.id)); if (S.clash) S.cn = Math.max(S.cn, num(S.clash.id));
    return S;
  }

  /* ================================ the director ================================ */
  function create(o) {
    o = o || {};
    const T = topo(), G = T.G;
    const clock = o.now || (() => AF.clock.now()), out = o.emit || ((n, p) => AF.emit(n, p));
    const stats = o.stats || (() => 1000), legal = o.legal || (() => true), able = o.able || (() => true);   // able(sp): may this species be drawn at all (AF-int: one with no body yet is not)
    let B = o.bodies || null, P = o.pop || null, geo = o.geo || null;
    let S = clean(o.state), dice = AF.dice(S.rs, true), NOW = S.t, nextT = -1, busy = false;
    const SLOTS = Math.min(C.CAP, D.bosses.filter((b, i) => able(i)).length);   /* (AF-int) no more slots are filled than there are species to fill them: a spare one would bring a killed beast back at once instead of after its 120-180 s */
    const F = { clash: null, dest: {}, exit: 0 };                 // one-shot script overrides (tests, the dev panel); never saved
    const player = { on: false, d: 0, x: 0, y: 0, fl: 0 };
    const trails = AF_TRAILS.create({ plan, list: () => S.tr, geo: (ref, f, e) => (geo ? geo(ref, f, e) : null) });
    const rnd = () => { const v = dice.next(); S.rs = dice.s; return v; };
    const range = r => Math.round(r[0] + rnd() * (r[1] - r[0]));
    const dirty = () => { nextT = -1; };
    const actor = id => { for (const a of S.act) if (a.id === id) return a; return null; };
    const holders = d => S.act.filter(a => a.at === d);
    const Mpos = d => G.nodes[Mof(d)];
    const cooling = id => S.cool.some(c => c[0] === id && c[1] > NOW);
    const speed = k => C.PET_V * (k === 'calm' ? C.CALM_K : C.FLEE_K);
    const say = (name, a, x) => out('af:hunt:' + name, Object.assign({ id: a ? a.id : null, sp: a ? a.sp : -1, d: a ? a.d : 0, t: NOW }, x));
    /* an arena is free for x when nobody else holds it or is on the way to it, and it is not a contest's way out */
    /* (a route forced by a script, r.f, is the one thing that promises nothing: it is the intruder of the tests) */
    const bound = (a, d) => a.to === d && !(a.r && a.r.f);
    function isFree(d, x) { for (const a of S.act) if (a !== x && (a.at === d || bound(a, d))) return false; return !(S.clash && S.clash.exit === d); }
    const unused = d => S.used[d] == null || NOW - S.used[d] >= C.UNUSED;
    function pickW(list, wf) { let tot = 0; const ws = list.map(v => { const w = wf(v); tot += w; return w; }); let r = rnd() * tot; for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r < 0) return list[i]; } return list[list.length - 1]; }

    /* ---------- where it is ---------- */
    function progress(a, t) { return a.r ? planOf(a.r).sAt(Math.max(0, ((t == null ? NOW : t) - a.r.t0) / 1000)) : 0; }
    function posOf(a, t) {
      if (a.r) { const pl = planOf(a.r), rel = ((t == null ? NOW : t) - a.r.t0) / 1000, p = pl.atS(pl.sAt(Math.max(0, rel)), geo); p.d = a.d; p.gait = GAIT[a.sp]; p.pause = null;
        if (rel < 0) p.pause = 'call'; else for (const q of pl.pieces) if (rel < q.ta) { if (rel >= q.ta - q.pz) p.pause = q.pz > 1 ? 'wait' : q.leg > 0 && q.f0 === 0 ? 'drink' : 'vault'; break; }
        p.moving = rel >= 0 && p.s < pl.len && !p.pause; return p; }
      const m = Mpos(a.at || a.to || a.d); return { x: m.x, y: m.y, z: m.z, fl: 0, a: 0, ref: null, f: 0, leg: -1, s: 0, d: a.d, gait: GAIT[a.sp], pause: null, moving: false };
    }

    /* ---------- holds: which pack territories stand empty because a boss is (or was just) there ----------
       S.holds = [[habitat ix, [tags], until, refuge x, refuge y], …]; a tag is an actor id (it holds an arena whose sub-area
       this is) or the id + '~' (it is running through). The packs come back in waves 15 s after the last tag goes.
       The director moves no monster: it says who must leave, when (staggered inside 2 s) and to where (a refuge beyond every
       district's plot, so a pack that left is never counted next door); W3 keeps slots, timers and HP as they are. */
    function refuge(hix, from) {
      const H = T.habs[hix], z = D.districts[H.d - 1], px = H.h.pack[0], py = H.h.pack[1];
      let ax = px - (from ? from[0] : z.centre[0]), ay = py - (from ? from[1] : z.centre[1]), l = Math.hypot(ax, ay);
      if (l < 1e-6) { ax = px - z.centre[0]; ay = py - z.centre[1]; l = Math.hypot(ax, ay); } if (l < 1e-6) { ax = 1; ay = 0; l = 1; }
      const a0 = Math.atan2(ay, ax), inPlot = (x, y) => { for (const q of D.districts) { const p = q.plot; if (x > p[0] - 5 && x < p[0] + p[2] + 5 && y > p[1] - 5 && y < p[1] + p[3] + 5) return true; } return false; };
      for (const da of [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2, -2, Math.PI]) { const cx = Math.cos(a0 + da), cy = Math.sin(a0 + da); for (let r = 8; r <= 240; r += 4) { const x = px + cx * r, y = py + cy * r; if (!inPlot(x, y)) return [Math.round(x * 2) / 2, Math.round(y * 2) / 2]; } }
      return [Math.round(px * 2) / 2, -24];
    }
    const holdOf = h => { for (const r of S.holds) if (r[0] === h) return r; return null; };
    const mendHolds = () => { for (const r of S.holds) if (!r[3] && !r[4]) { const rf = refuge(r[0], null); r[3] = rf[0]; r[4] = rf[1]; } };   // (a hold mended by clean() has no refuge yet)
    function holdInfo(r) { const H = T.habs[r[0]]; return { hab: r[0], key: H.h.id, d: H.d, pad: H.pad, spc: kindOf(H.h), by: r[1].map(t => t.replace(/~$/, '')).filter((t, i, l) => l.indexOf(t) === i), transit: r[1].length > 0 && r[1].every(t => t.endsWith('~')), until: r[1].length ? null : r[2], refuge: [r[3], r[4]], ore: true }; }
    function holdAdd(h, tag, a, from, delay) {
      let r = holdOf(h); const held = !!r; if (!r) { r = [h, [], 0, 0, 0]; S.holds.push(r); const rf = refuge(h, from); r[3] = rf[0]; r[4] = rf[1]; }
      if (!r[1].includes(tag)) r[1].push(tag); r[2] = 0;
      if (!held) { const i = holdInfo(r); say('hold', a, { hab: h, key: i.key, d: i.d, pad: i.pad, spc: i.spc, on: true, by: a.id, transit: tag.endsWith('~'), delay: delay | 0, refuge: i.refuge, ore: true }); }
    }
    function holdDrop(tag, keep) {
      for (const r of S.holds) { const i = r[1].indexOf(tag); if (i < 0 || (keep && keep.includes(r[0]))) continue; r[1].splice(i, 1);
        if (!r[1].length) { const d = T.habs[r[0]].d; let wave = 0; for (const q of S.holds) if (q !== r && !q[1].length && q[2] > NOW && T.habs[q[0]].d === d) wave++; r[2] = NOW + C.REPOP + wave * C.WAVE; } }
    }
    function setTransit(a, nodes) { const want = []; for (const v of nodes) for (const h of T.sub[v]) if ((v & 15) < 12 && !want.includes(h)) want.push(h); holdDrop(a.id + '~', want); const p = posOf(a); for (const h of want) holdAdd(h, a.id + '~', a, [p.x, p.y], 0); }
    /* the evacuation an arrival causes: the packs of the arena's sub-area, nearest the entrant first, inside 2 s */
    function evacuate(a, d, from) {
      const habs = T.sub[Mof(d)].slice(), fx = from ? from[0] : Mpos(d).x, fy = from ? from[1] : Mpos(d).y;
      habs.sort((p, q) => Math.hypot(T.habs[p].h.pack[0] - fx, T.habs[p].h.pack[1] - fy) - Math.hypot(T.habs[q].h.pack[0] - fx, T.habs[q].h.pack[1] - fy) || p - q);
      /* its safe exit lane: the path out of its territory that leads furthest from the entrant (never the one into the arena) */
      const lane = v => { let best = null, bd = -1; for (const e of T.adj[v]) { if (e.kind !== 'walk') continue; const u = e.a === v ? e.b : e.a; if ((u & 15) === 12) continue; const q = G.nodes[u], dq = Math.hypot(q.x - fx, q.y - fy); if (dq > bd) { bd = dq; best = q.k; } } return best; };
      const list = habs.map((h, i) => { const delay = Math.floor(i * C.STAGGER / habs.length); holdAdd(h, a.id, a, [fx, fy], delay); const r = holdOf(h), H = T.habs[h]; return { hab: h, key: H.h.id, pad: H.pad, spc: kindOf(H.h), delay, refuge: [r[3], r[4]], lane: lane(H.node) }; });
      say('evac', a, { d, pad: 'M', by: a.id, from: [fx, fy], habs: list, within: C.STAGGER });
      if (P && P.evacuate) P.evacuate(d, { from: { x: fx, y: fy }, by: a.id, habs: list });
    }
    function holdsExpire() { for (let i = S.holds.length - 1; i >= 0; i--) { const r = S.holds[i]; if (r[1].length || r[2] > NOW) continue; S.holds.splice(i, 1); const H = T.habs[r[0]]; say('hold', null, { hab: r[0], key: H.h.id, d: H.d, pad: H.pad, spc: kindOf(H.h), on: false, ore: true }); if (!S.holds.some(q => T.habs[q[0]].d === H.d)) { say('resume', null, { d: H.d }); if (P && P.resume) P.resume(H.d); } } }

    /* ---------- the roster: three slots, one maker ---------- */
    /* THE CAP. The only place an actor is ever made. Three in all, one a slot, never two of a species. */
    function make(slot, sp, d, st) {
      if (S.act.length >= C.CAP || !S.slots[slot] || S.slots[slot].a || S.act.some(a => a.sp === sp)) return null;
      const n = ++S.n, id = 'AFB-' + String(n).padStart(4, '0'), max = Math.max(1, Math.round(stats(sp)));
      const a = { id, n, sp, st, d, at: 0, to: 0, last: 0, hp: max, max, used: [0, 0], q: [0, 0], lock: 0, thr: 0, thrAt: 0, hunted: 0, calm: 0, hide: 0, born: NOW, arr: 0, sig: 0, r: null, pair: '', cl: '', exp: 0, defer: '', clr: 0, seen: 1, conf: null, fx: {}, rk: 'afh:' + id, x: 0 };
      S.act.push(a); S.slots[slot].a = id; S.slots[slot].due = 0; return a;
    }
    /* the shuffled seven-species bag: every type has its turn before any comes round again; a wish (a map pin on a species
       not in the forest, a camp lure) goes to the front of the next free slot */
    function nextSpecies() {
      const active = sp => !able(sp) || S.act.some(a => a.sp === sp);
      if (S.want >= 0 && !active(S.want)) return S.want;
      for (let pass = 0; pass < 2; pass++) { for (const sp of S.bag) if (!active(sp)) return sp; const fill = []; for (let i = 0; i < NSP; i++) if (!S.bag.includes(i)) fill.push(i); for (let i = fill.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = fill[i]; fill[i] = fill[j]; fill[j] = t; } S.bag = S.bag.concat(fill); }
      return -1;
    }
    function takeSpecies(sp) { const i = S.bag.indexOf(sp); if (i >= 0) S.bag.splice(i, 1); if (S.want === sp) { S.want = -1; S.wantBy = ''; } }
    /* no second arrival on top of the player: an arena in the player's district that has just had, or is about to have, one */
    const guarded = d => player.on && player.d === d && S.arrAt[d] != null && NOW < S.arrAt[d] + C.ARR_GAP;
    function spawnDistrict(sp, not) {
      const cand = []; for (const d of D.bosses[sp].homes) if (isFree(d, null) && legal(sp, d) && !guarded(d) && !(not && not.includes(d))) cand.push(d);
      if (!cand.length) return 0;
      const others = S.act.map(a => a.at || a.to || a.d), far = cand.filter(d => others.every(e => T.dd[d][e] >= 2));
      return pickW(far.length ? far : cand, d => (unused(d) ? 2 : 1));
    }
    function appear(slot, sp, d) {
      const a = make(slot, sp, d, 'incoming'); if (!a) return null;
      takeSpecies(sp); a.to = d; a.arr = NOW + C.SIGNAL;
      say('spawn', a, { to: d, serial: a.n, slot, hp: a.hp, hpMax: a.max, at: a.arr });
      signal(a, d, null, 0, a.arr); return a;
    }
    function spawnSlot(i) {
      const sp = nextSpecies(), d = sp >= 0 ? spawnDistrict(sp, null) : 0;
      if (!d || !appear(i, sp, d)) S.slots[i].due = NOW + C.RETRY;       // no valid destination: try again in 5 s
    }
    /* first entry: three species from the bag into three distinct home arenas away from the entry tent, two links apart
       from one another where that can be had */
    function fill(entry) {
      const sps = []; while (sps.length < C.CAP) { const sp = nextSpecies(); if (sp < 0 || sps.includes(sp)) break; takeSpecies(sp); sps.push(sp); }
      const homes = sps.map(sp => D.bosses[sp].homes.filter(d => d !== entry && legal(sp, d)));
      let best = -1, opts = [];
      const walk = (i, pick) => { if (i === sps.length) { let sc = 0; for (let p = 0; p < pick.length; p++) for (let q = p + 1; q < pick.length; q++) if (T.dd[pick[p]][pick[q]] >= 2) sc++; if (sc > best) { best = sc; opts = []; } if (sc === best) opts.push(pick.slice()); return; } for (const d of homes[i]) if (!pick.includes(d)) { pick.push(d); walk(i + 1, pick); pick.pop(); } };
      walk(0, []);
      if (!opts.length) return false;
      const pick = pickW(opts, p => p.reduce((w, d) => w * (unused(d) ? 2 : 1), 1));
      for (let i = 0; i < sps.length; i++) appear(i, sps[i], pick[i]);
      return true;
    }

    /* ---------- arrival ---------- */
    /* 5 s before a boss comes into an arena: the flock bolts from M, its species calls, the district's banner trembles, and
       the packs of that sub-area start to leave */
    function signal(a, d, gate, fromD, at) {
      a.sig = 1; S.arrAt[d] = at; const m = Mpos(d), z = D.districts[d - 1];
      say('arrive', a, { to: d, from: fromD || 0, gate: gate != null ? PADS[gate & 15] : null, at, in: Math.max(0, at - NOW), clash: !!a.pair, other: a.pair || null, flock: { x: m.x, y: m.y, z: m.z }, call: D.bosses[a.sp].id, banner: z.key });
      evacuate(a, d, gate != null ? [G.nodes[gate].x, G.nodes[gate].y] : null);
    }
    function enterArena(a, d, kind) {
      a.at = d; a.to = 0; a.d = d; a.pair = ''; a.r = null; a.arr = 0; S.used[d] = NOW; a.calm = NOW + range(C.CALM);
      if (kind === 'flee' || kind === 'yield') { a.st = 'hiding'; a.seen = 0; a.hide = NOW + C.KEEP; }
      else { a.st = a.thrAt && NOW - a.thrAt < C.DISENGAGE ? 'engaged' : 'patrol'; a.seen = 1; }
      const m = Mpos(d); if (a.seen) a.conf = { d, x: m.x, y: m.y, z: m.z, fl: 0, t: NOW };
      say('enter', a, { to: d, from: a.last, state: a.st, nest: { x: m.x, y: m.y, z: m.z } });
    }

    /* ---------- choosing where to go ---------- */
    /* an occupied neighbour whose holder may be challenged: not incoming, fleeing or yielding, not in or just out of a
       contest (90 s), not already paired, and with a way out left for whoever loses */
    function rivalAt(a, d) {
      const h = holders(d); if (h.length !== 1) return null; const b = h[0];
      if (b === a || (b.st !== 'patrol' && b.st !== 'engaged' && b.st !== 'hiding') || b.cl || b.defer || NOW < b.exp) return null;
      for (const x of S.act) if (x !== a && x !== b && (bound(x, d) || x.pair === b.id)) return null;
      if (cooling(a.id) || cooling(b.id) || !legal(a.sp, d)) return null;
      if (player.on && player.d === d && (b.st === 'engaged' || guarded(d))) return null;   // never a second boss onto the player's own fight
      return exitFor(d, a, b, true) ? b : null;
    }
    /* the nearest free legal districts beyond occupied neighbours, with the districts to run through (the transit bypass:
       pads only, never an arena) */
    function bypass(a, from, ok) {
      const prev = { [from]: 0 }, depth = { [from]: 0 }, q = [from], found = []; let ring = 99;
      for (let h = 0; h < q.length; h++) { const u = q[h]; if (depth[u] >= ring) break; for (const x of T.nbr[u]) { if (depth[x.d] != null) continue; depth[x.d] = depth[u] + 1; prev[x.d] = u; q.push(x.d); if (depth[x.d] >= 2 && ok(x.d)) { ring = depth[x.d]; found.push(x.d); } } }
      if (!found.length) return null;
      const d = pickW(found.filter(x => depth[x] === ring), x => (T.home[a.sp][x] ? 3 : 1)), by = []; for (let u = prev[d]; u && u !== from; u = prev[u]) by.unshift(u);
      return { d, by };
    }
    /* M -> gate -> passage -> gate -> M. A free neighbouring home weighs 3, any other free legal neighbour 1, the area it last
       left is avoided when there is another; on a quarter of the escapes and calm moves that could, an occupied neighbour is
       chosen instead, to provoke a contest. All exits taken: a contest if one is legal, else a free district further on. */
    function choose(a, mode, from, not) {
      const forced = F.dest[a.id], near = T.nbr[from].map(x => x.d).filter((d, i, l) => l.indexOf(d) === i && d !== not);
      if (forced) { delete F.dest[a.id]; if (isFree(forced, a) && forced !== from) return T.dd[from][forced] === 1 ? { d: forced } : bypass(a, from, d => d === forced); }
      let free = near.filter(d => isFree(d, a) && legal(a.sp, d));
      if (free.length > 1 && free.includes(a.last)) free = free.filter(d => d !== a.last);
      const occ = mode === 'yield' || not ? [] : near.filter(d => rivalAt(a, d));
      if (occ.length) { const roll = rnd(), go = F.clash != null ? F.clash : roll < C.CLASH_P; F.clash = null; if (go || !free.length) { if (go || mode !== 'calm') return { d: occ[Math.floor(rnd() * occ.length) % occ.length], clash: true }; } }
      if (free.length) return { d: pickW(free, d => (T.home[a.sp][d] ? 3 : 1)) };
      if (mode === 'calm') return null;                                   // a calm boss simply stays and tries again
      return bypass(a, from, d => isFree(d, a) && legal(a.sp, d));
    }
    function routeTo(n0, dest, by) {
      const allow = [dOf(n0), dest].concat(by || []), md = Mof(dest);
      const skip = camps => e => { if (!allow.includes(dOf(e.a)) || !allow.includes(dOf(e.b))) return true; for (const v of [e.a, e.b]) if (v !== n0 && (((v & 15) === 12 && v !== md) || (camps && T.camp[v]))) return true; return false; };
      const r = AF.route(n0, md, { skip: skip(true) }) || AF.route(n0, md, { skip: skip(false) });      // never through another arena; round the camps if it can
      return r ? r.nodes : null;
    }
    /* leave an arena for another: the destination is reserved in the same step the arena is given up (a.to), so there is no
       moment at which two bosses can be promised one place */
    function depart(a, c, kind, call) {
      const from = a.at, path = routeTo(Mof(from), c.d, c.by); if (!path) return false;
      a.last = from; a.at = 0; a.to = c.d; S.used[from] = NOW; a.pair = c.clash ? holders(c.d)[0].id : ''; a.sig = 0; a.clr = 0;
      a.st = kind === 'flee' ? 'fleeing' : kind === 'yield' ? 'yielding' : 'incoming';
      a.r = { k: kind, n: path, off: 0, v: c.hurt ? C.PET_V * C.HURT_K : speed(kind), w: {}, t0: NOW + call, ni: 0, sx: -1, rc: -1, s0: 0, o: from, tr: '', by: c.by || [], h: 0, f: c.forced ? 1 : 0 };
      if (kind !== 'calm') { a.seen = 0; const m = Mpos(from); a.conf = { d: from, x: m.x, y: m.y, z: m.z, fl: 0, t: NOW }; a.r.tr = trails.begin(a, a.r, ++S.tn); }
      setTransit(a, [path[1]]);
      return true;
    }
    /* a boss on the road whose arena is no longer its to enter (a contest locked it, somebody holds it): another free arena,
       from where it stands. Never stranded: with nowhere to go it waits at the pad and asks again. */
    function repath(a, node, notD, why) {
      const r = a.r, i = r ? r.n.indexOf(node) : -1, c = choose(a, 'flee', dOf(node), notD), path = c ? routeTo(node, c.d, c.by) : null;
      if (!path) { if (r && i > 0) { r.w[i] = (r.w[i] || 0) + C.GATE_WAIT; r.rc = i; RP.delete(r); if (r.tr) trails.sync(r.tr, r.w); } return false; }
      const kind = r ? r.k : 'flee', v = r ? r.v : speed('flee'), was = a.to;
      if (r && r.tr) trails.end(r.tr, NOW, progress(a));
      a.to = c.d; a.pair = c.clash ? holders(c.d)[0].id : ''; a.sig = 0; holdDrop(a.id, null);     // (it holds no arena: an announcement already made is withdrawn)
      a.r = { k: kind, n: path, off: 0, v, w: {}, t0: NOW, ni: 0, sx: -1, rc: -1, s0: 1, o: 0, tr: '', by: c.by || [], h: r ? r.h : 0, f: 0 };
      if (kind !== 'calm') a.r.tr = trails.begin(a, a.r, ++S.tn);
      setTransit(a, [node, path[1]]);
      say('repath', a, { from: was, to: c.d, why: why || 'taken', at: node });
      return true;
    }

    /* ---------- flight ---------- */
    function spend(a, how) { const th = []; for (let i = 0; i < 2; i++) if (a.q[i] && !a.used[i]) { a.used[i] = 1; a.q[i] = 0; th.push(Math.round(C.TH[i] * 100)); say('threshold', a, { th: Math.round(C.TH[i] * 100), how }); } a.q[0] = a.q[1] = 0; return th; }
    const canFlee = a => !!a.at && !a.cl && !a.r && (a.st === 'patrol' || a.st === 'engaged' || a.st === 'hiding') && NOW >= a.lock && NOW >= a.exp && !a.defer;
    /* every gate crossed so far is spent on ONE flight: the boss staggers, faces its gate, calls for 1.5 s and runs. Its HP
       is what the player left it; nothing heals, nothing is skipped, and it can be hit all the way. */
    function flee(a, why) {
      const c = choose(a, 'flee', a.at, 0); if (c && (a.q[1] || a.used[1])) c.hurt = true;
      if (!c || !depart(a, c, 'flee', C.CALL)) { a.lock = NOW + C.RETRY; return false; }
      const th = spend(a, 'flee'); a.lock = NOW + C.LOCK; a.defer = '';
      if (B && B.retire) B.retire(a.id);
      const gi = planOf(a.r).legs.findIndex(l => l.pass), g = gi >= 0 ? G.nodes[a.r.n[gi]] : null;
      say('flee', a, { from: a.last, to: c.d, gate: g ? g.k : null, gait: GAIT[a.sp], th, why: why || 'threshold', call: C.CALL, runAt: a.r.t0, clash: !!c.clash, bypass: (c.by || []).slice(), other: a.pair || null, trail: a.r.tr, hp: a.hp, retire: true, lockUntil: a.lock, hurt: !!c.hurt });
      return true;
    }
    /* thresholds: crossing 65% and 30% of maximum HP, once each. A crossing is first only noted (queued); it is spent the
       moment the boss is free to run (a fresh crossing at once; one noted during a flight, the 20 s lock or a contest, once
       it has been engaged again), and a spent gate can never be queued again. */
    function crossings(a) { const got = []; for (let i = 0; i < 2; i++) if (!a.used[i] && !a.q[i] && a.hp <= C.TH[i] * a.max) { a.q[i] = 1; got.push(i); } if (got.length && a.cl && S.clash) { const side = S.clash.a === a.id ? 0 : 1; for (const i of got) S.clash.x[side][i] = 1; } return got; }
    function engage(a, how) {
      a.thrAt = NOW;
      if (a.st === 'hiding') rediscover(a, how || 'hit');
      if (a.st === 'patrol') { a.st = 'engaged'; say('engage', a, {}); }
      else if (a.st === 'incoming' && a.r && a.r.k === 'calm' && !a.r.h) hurry(a);
    }
    /* a calm walker that is attacked does not stop to fight on the road: it breaks into a run for the arena it was going to */
    function hurry(a) {
      const r = a.r, pl = planOf(r), s = progress(a), rem = pl.len - s; let v = speed('flee');
      if (a.sig) return;                                                                      // already announced: it comes when it said
      if (rem / v < C.SIGNAL / 1000) v = Math.max(r.v, rem / (C.SIGNAL / 1000));              // the arena still gets its 5 s
      a.r = Object.assign({}, r, { off: s, v, w: {}, t0: NOW, rc: -1, h: 1 });
      say('hurry', a, { to: a.to });
    }
    function rediscover(a, how) {
      const p = posOf(a); a.conf = { d: a.d, x: p.x, y: p.y, z: p.z, fl: p.fl, t: NOW };
      if (a.seen && a.st !== 'hiding') return false;
      a.seen = 1; trails.found(a.id, NOW);
      if (a.st === 'hiding') { a.st = 'patrol'; a.calm = NOW + range(C.CALM); }
      say('rediscover', a, { how, x: p.x, y: p.y, z: p.z, fl: p.fl, state: a.st });
      return true;
    }

    /* ---------- death ---------- */
    /* one defeat, one reward, where it fell. Orders die with the actor: its reservation, its pairing, its holds, its part in
       a contest. Its slot is refilled after 120-180 s by a new actor with a new id; the dead id never comes back. */
    function kill(a, by) {
      const i = S.act.indexOf(a); if (i < 0) return false;
      const p = posOf(a), c = S.clash && a.cl === S.clash.id ? S.clash : null;
      if (a.r && a.r.tr) trails.end(a.r.tr, NOW, progress(a));
      a.hp = 0; S.act.splice(i, 1);
      if (c) endClashByDeath(c, a);
      for (const x of S.act) { if (x.pair === a.id) x.pair = ''; if (x.defer === a.id) x.defer = '-'; }
      holdDrop(a.id, null); holdDrop(a.id + '~', null);
      S.cool = S.cool.filter(q => q[0] !== a.id); if (S.pin === a.id) S.pin = '';
      if (a.at) S.used[a.at] = NOW;
      const slot = S.slots.find(s => s.a === a.id); if (slot) { slot.a = ''; slot.due = NOW + range(C.REPLACE); }
      S.dead.push(a.id); if (S.dead.length > 32) S.dead.shift();
      const pay = !S.paid.includes(a.rk); if (pay) { S.paid.push(a.rk); if (S.paid.length > 32) S.paid.shift(); }
      if (B && B.retire) B.retire(a.id);
      say('dead', a, { by: by || 'player', x: p.x, y: p.y, z: p.z, fl: p.fl, ref: p.ref, rk: a.rk, reward: pay, trophy: D.bosses[a.sp].trophy, state: a.st, to: a.to, replaceAt: slot ? slot.due : 0 });
      return true;
    }

    /* ---------- dominance ---------- */
    /* the way out for whoever loses, reserved before the contest starts: a free neighbour of the arena (the challenger's own
       old arena counts: it has left it), else a free district further on by the bypass */
    function exitFor(d, a, b, dry) {
      const free = x => { if (x === d) return false; for (const q of S.act) if (q !== a && q !== b && (q.at === x || bound(q, x))) return false; return !(S.clash && S.clash.exit === x) && legal(a.sp, x) && legal(b.sp, x); };
      const near = T.nbr[d].map(x => x.d).filter((x, i, l) => l.indexOf(x) === i && free(x));
      if (dry) return near.length > 0 || !!bypassDry(d, free);
      if (F.exit && free(F.exit) && T.dd[d][F.exit] === 1) { const x = F.exit; F.exit = 0; return { d: x }; }
      if (near.length) return { d: pickW(near, x => 1 + (T.home[a.sp][x] ? 1 : 0) + (T.home[b.sp][x] ? 1 : 0)) };
      return bypass(b, d, free);
    }
    function bypassDry(d, ok) { const seen = { [d]: 1 }, q = [d]; for (let h = 0; h < q.length; h++) for (const x of T.nbr[q[h]]) if (!seen[x.d]) { seen[x.d] = 1; if (ok(x.d)) return true; q.push(x.d); } return false; }
    /* at most two; the district is locked (S.clash.d) and the loser's corridor reserved (S.clash.exit) in the same step */
    function startClash(a, b, d) {
      if (S.clash) return false; const ex = exitFor(d, a, b, false); if (!ex) return false;
      const id = 'AFC-' + String(++S.cn).padStart(4, '0');
      S.clash = { id, d, a: a.id, b: b.id, t0: NOW, exit: ex.d, by: ex.by || [], k: 0, sc: [0, 0], ex: [], dm: [[0, 0], [0, 0], [0, 0]], done: [], pend: [], x: [[0, 0], [0, 0]], was: [a.st, b.st] };
      a.at = d; a.to = 0; a.d = d; a.pair = ''; a.r = null; a.cl = b.cl = id; a.st = b.st = 'clashing'; a.seen = b.seen = 1; S.used[d] = NOW;
      const m = Mpos(d); a.conf = { d, x: m.x, y: m.y, z: m.z, fl: 0, t: NOW }; b.conf = { d, x: m.x, y: m.y, z: m.z, fl: 0, t: NOW };
      say('clash:start', a, { clash: id, other: b.id, d, exit: ex.d, display: C.DISPLAY, at: [0, 1, 2].map(i => NOW + C.DISPLAY + C.EX[i]), endBy: NOW + C.DISPLAY + C.CLASH_LIMIT, score: [0, 0] });
      return true;
    }
    const clashTime = c => { const k = c.k; if (k >= 12) return c.t0 + C.DISPLAY + C.CLASH_LIMIT; const e = k >> 2, j = k & 3, base = c.t0 + C.DISPLAY + C.EX[e]; return j === 0 ? base : j === 1 ? c.ex[e].tL : j === 2 ? base + C.ANSWER : c.ex[e].tA; };
    const lateOk = a => a.used[0] && a.hp < C.LATE * a.max;
    /* an actual species move: the body is asked first; without one (or with a bad answer) the dice choose among the moves
       of the right weight that the boss has unlocked */
    function pickMove(a, heavy, rival, roll) {
      const cands = []; for (let i = 0; i < 6; i++) if (T.heavy[a.sp][i] === heavy && (i < 5 || lateOk(a))) cands.push(i);
      if (!cands.length) for (let i = 0; i < 5; i++) cands.push(i);
      let m = -1; if (B && B.pickMove) { try { m = B.pickMove(a.id, { heavy, rival: rival.id, cands: cands.slice() }); } catch (e) { m = -1; } }
      return cands.includes(m) ? m : cands[Math.floor(roll * cands.length) % cands.length];
    }
    function cast(c, e, role) {
      const X = c.ex[e], A = actor(c.a), Bb = actor(c.b), att = (role === 'L') === (X.lead === 0) ? A : Bb, vic = att === A ? Bb : A, mv = role === 'L' ? X.hm : X.lm, M = D.bosses[att.sp].moves[mv], key = c.id + ':' + e + role;
      let live = false; if (B && B.rival && B.live && B.live(att.id) && B.live(vic.id)) { try { live = !!B.rival(att.id, vic.id, mv, key); } catch (er) { live = false; } }
      X.lv[role === 'L' ? 0 : 1] = live ? 1 : 0;
      say('clash:cast', att, { clash: c.id, ex: e, role, key, other: vic.id, move: mv, moveId: M.id, name: M.name, heavy: role === 'L', at: role === 'L' ? X.tL : X.tA, live });
    }
    /* one cast, one victim, once: `done` holds the key of every cast already resolved, so the schedule and a body can never
       both land the same blow. Rival damage is at most 4% of the victim's maximum HP an exchange and stops at 1 HP. */
    function applyCast(c, e, role, res) {
      const tag = e + role; if (c.done.includes(tag)) return false; c.done.push(tag); c.pend = c.pend.filter(p => p[0] !== tag);
      const X = c.ex[e], A = actor(c.a), Bb = actor(c.b), side = (role === 'L') === (X.lead === 0) ? 0 : 1, att = side ? Bb : A, vic = side ? A : Bb, heavy = role === 'L', mv = heavy ? X.hm : X.lm, M = D.bosses[att.sp].moves[mv];
      let dmg = 0; const was = vic.hp, landed = !!res.landed, stag = landed && !!res.stagger;
      if (landed) { const want = res.dmg != null ? +res.dmg || 0 : vic.max * C.RIVAL_DMG * M.p, room = C.RIVAL_CAP * vic.max - c.dm[e][1 - side]; dmg = Math.max(0, Math.floor(Math.min(want, room, vic.hp - 1))); vic.hp -= dmg; c.dm[e][1 - side] += dmg; }
      if (landed && heavy) c.sc[side] += 2;
      if (stag) c.sc[side] += 1;
      if (dmg > 0) crossings(vic);
      say('clash:exchange', att, { clash: c.id, ex: e, role, key: c.id + ':' + tag, other: vic.id, move: mv, moveId: M.id, heavy, landed, stagger: stag, dmg, hp: vic.hp, was, score: c.sc.slice(), live: !!res.live });
      return true;
    }
    const distant = (c, e, role) => { const X = c.ex[e]; return role === 'L' ? { landed: X.r[0] < C.LAND_H } : { landed: X.r[1] < C.LAND_L, stagger: X.r[2] < C.STAG_L }; };
    function clashStep(c) {
      const k = c.k, A = actor(c.a), Bb = actor(c.b);
      if (k >= 12) { for (const p of c.pend.slice()) applyCast(c, +p[0][0], p[0][1], distant(c, +p[0][0], p[0][1])); finishClash(c); return; }
      const e = k >> 2, j = k & 3; c.k = k + 1;
      if (j === 0) {
        /* the whole exchange is drawn here, in a fixed number of draws, whoever is watching: who leads with the one heavy
           pattern (the first by lot, the second the other, the third by lot), both moves, and the unseen outcome */
        const r0 = rnd(), r1 = rnd(), r2 = rnd(), r = [rnd(), rnd(), rnd()], lead = e === 1 ? 1 - c.ex[0].lead : (r0 < 0.5 ? 0 : 1), L = lead ? Bb : A, O = lead ? A : Bb;
        const hm = pickMove(L, true, O, r1), lm = pickMove(O, false, L, r2), base = c.t0 + C.DISPLAY + C.EX[e];
        c.ex[e] = { lead, hm, lm, tL: base + Math.min(1.9, D.bosses[L.sp].moves[hm].w) * 1000, tA: base + C.ANSWER + Math.min(1.5, D.bosses[O.sp].moves[lm].w) * 1000, r: r.map(v => Math.floor(v * 1e6) / 1e6), lv: [0, 0] };
        cast(c, e, 'L');
      } else if (j === 2) cast(c, e, 'A');
      else { const role = j === 1 ? 'L' : 'A', tag = e + role; if (c.done.includes(tag)) return; if (c.ex[e].lv[j === 1 ? 0 : 1]) c.pend.push([tag, NOW + C.LIVE_GRACE]); else applyCast(c, e, role, distant(c, e, role)); }
    }
    /* score, then the larger share of HP left, then the earlier spawn serial. The one loser yields: any retreat it owed is
       paid by the yield; it leaves at once down the reserved corridor on a trail of its own. The winner stays, exposed for
       2.5 s, and may then honour a retreat of its own once the loser is through the gate. Nobody is paid for a contest. */
    function finishClash(c) {
      const A = actor(c.a), Bb = actor(c.b), fa = A.hp / A.max, fb = Bb.hp / Bb.max;
      const how = c.sc[0] !== c.sc[1] ? 'score' : fa !== fb ? 'hp' : 'serial', w = how === 'score' ? (c.sc[0] > c.sc[1] ? 0 : 1) : how === 'hp' ? (fa > fb ? 0 : 1) : (A.n < Bb.n ? 0 : 1);
      const W = w ? Bb : A, L = w ? A : Bb, exit = { d: c.exit, by: c.by };
      S.clash = null; A.cl = Bb.cl = ''; S.cool = S.cool.filter(q => q[0] !== A.id && q[0] !== Bb.id); S.cool.push([A.id, NOW + C.CLASH_CD], [Bb.id, NOW + C.CLASH_CD]);
      W.st = W.thrAt && NOW - W.thrAt < C.DISENGAGE ? 'engaged' : 'patrol'; W.exp = NOW + C.EXPOSE; W.calm = NOW + range(C.CALM); W.defer = W.q[0] || W.q[1] ? L.id : '';
      say('clash:end', W, { clash: c.id, winner: W.id, loser: L.id, other: L.id, d: c.d, how, score: c.sc.slice(), hp: [A.hp, Bb.hp], exit: c.exit, exposedUntil: W.exp, crossed: c.x.map(v => v.slice()), loot: false });
      const owed = spend(L, 'yield'); L.st = 'patrol';
      let gone = depart(L, exit, 'yield', 0);
      if (!gone) { const c2 = choose(L, 'yield', c.d, 0) || bypass(L, c.d, x => isFree(x, L) && legal(L.sp, x)); gone = !!c2 && depart(L, c2, 'yield', 0); }
      if (!gone) { L.calm = NOW; say('stranded', L, { at: c.d }); }      // cannot happen on this graph (tests/_forest-hunt.js proves the ways out); kept so that nothing can freeze
      L.lock = NOW + C.LOCK;
      if (B && B.retire) B.retire(L.id);
      const pg = L.r ? planOf(L.r).legs.findIndex(l => l.pass) : -1;
      say('yield', L, { other: W.id, from: c.d, to: L.to, gait: GAIT[L.sp], gate: pg >= 0 ? G.nodes[L.r.n[pg]].k : null, score: c.sc.slice(), owed, trail: L.r ? L.r.tr : '', clash: c.id, loot: false });
    }
    /* the player killed one of them: actual kills come first. The contest is over, the dead one's orders are gone, the
       corridor is released, and nobody yields to a corpse. */
    function endClashByDeath(c, dead) {
      const o2 = actor(c.a === dead.id ? c.b : c.a); S.clash = null;
      if (o2) { o2.cl = ''; o2.st = o2.thrAt && NOW - o2.thrAt < C.DISENGAGE ? 'engaged' : 'patrol'; o2.exp = NOW + C.EXPOSE; o2.calm = NOW + range(C.CALM); o2.defer = o2.q[0] || o2.q[1] ? '-' : ''; S.cool = S.cool.filter(q => q[0] !== o2.id); S.cool.push([o2.id, NOW + C.CLASH_CD]); }
      say('clash:end', o2, { clash: c.id, winner: o2 ? o2.id : null, loser: null, dead: dead.id, d: c.d, how: 'kill', score: c.sc.slice(), exit: 0, loot: false });
    }

    /* ---------- a route's events ---------- */
    function nextRoute(a) {
      const r = a.r, ev = routeEvents(r);
      for (const e of ev) { if (e.k === 0 ? r.s0 : e.k === 1 || e.k === 5 ? e.i <= r.ni : e.k === 2 ? r.rc !== e.i : e.k === 3 ? e.i <= r.sx : a.sig) continue; return e; }
      return null;
    }
    /* may `a` still enter the arena it is bound for? Not while a contest holds it; not when somebody stands there who is
       not its paired rival; not when another is promised it with the better claim (a paired challenger, else whoever set
       out first). Ordinary play never makes two claims on one arena; this is what turns a third arrival away. */
    const validDest = (a, d) => {
      if (S.clash && S.clash.d === d) return false;
      const h = holders(d), rival = h.length === 1 && (h[0].st === 'patrol' || h[0].st === 'engaged' || h[0].st === 'hiding') && !h[0].cl ? h[0].id : '', paired = !!rival && a.pair === rival;
      for (const x of S.act) if (x !== a && bound(x, d)) { if (rival && x.pair === rival) return false; if (!paired && (!x.r || !a.r || a.r.f || x.r.t0 < a.r.t0 || (x.r.t0 === a.r.t0 && x.n < a.n))) return false; }
      if (!h.length) return !(S.clash && S.clash.exit === d);
      return paired;
    };
    function gate(a, i) {
      const r = a.r, d = a.to;
      if (!validDest(a, d)) { r.rc = -1; repath(a, r.n[i], d, S.clash && S.clash.d === d ? 'contest' : 'taken'); return; }
      r.f = 0;                                         // let in: from here on the arena is promised to it like any other
      if (guarded(d) && (r.w[i] || 0) < C.GATE_WAIT_MAX) { r.w[i] = (r.w[i] || 0) + C.GATE_WAIT; r.rc = i; RP.delete(r); if (r.tr) trails.sync(r.tr, r.w); say('wait', a, { to: d, at: r.n[i], s: r.w[i] }); return; }
      r.rc = -1;
    }
    function routeStep(a, e) {
      const r = a.r, last = r.n.length - 1;
      if (e.k === 0) { r.s0 = 1; if (r.o) { holdDrop(a.id, null); say('leave', a, { from: r.o, to: a.to, kind: r.k }); } return; }
      if (e.k === 2) { r.rc = -1; if (e.i === last) arrive(a); else gate(a, e.i); return; }
      if (e.k === 3) { r.sx = e.i; const from = a.d, to = dOf(r.n[e.i + 1]); setTransit(a, e.i + 1 < last ? [r.n[e.i + 1]] : []); if (to !== from) { a.d = to; a.x++; say('cross', a, { from, to, passage: planOf(r).legs[e.i].e.ref, n: a.x, d: to }); } return; }
      if (e.k === 4) { const pl = planOf(r); let g = -1; for (let i = 0; i < pl.legs.length; i++) if (pl.legs[i].pass) g = i; signal(a, a.to, g >= 0 ? r.n[g + 1] : null, g >= 0 ? dOf(r.n[g]) : a.last, r.t0 + pl.dur * 1000); return; }
      r.ni = e.i;
      if (e.k === 5) { arrive(a); return; }
      setTransit(a, e.i + 1 < last ? [r.n[e.i], r.n[e.i + 1]] : [r.n[e.i]]);
      const pl = planOf(r), out = pl.legs[e.i].pass;
      if (out && a.st === 'yielding' && !a.clr) { a.clr = 1; say('clear', a, { gate: G.nodes[r.n[e.i]].k }); }
      if (out && dOf(r.n[e.i + 1]) === a.to) gate(a, e.i);
    }
    function arrive(a) {
      const d = a.to, kind = a.r.k, h = holders(d);
      if (a.r.tr) trails.end(a.r.tr, NOW, -1);
      setTransit(a, []);
      if (h.length) {                                   // somebody is in the arena: the one legal reason is a pairing
        if (h.length === 1 && a.pair === h[0].id && validDest(a, d) && startClash(a, h[0], d)) return;
        a.pair = ''; repath(a, Mof(d), d, 'taken'); return;
      }
      enterArena(a, d, kind);
    }

    /* ---------- the event loop ---------- */
    let ev = { t: Infinity, k: '', a: null, e: null, i: 0 };
    function scan() {
      let t = Infinity, k = '', who = null, x = null, ix = 0;
      const put = (tt, kk, a, e, i) => { if (tt < t) { t = tt; k = kk; who = a; x = e; ix = i; } };
      const c = S.clash; if (c) { put(clashTime(c), 'clash'); for (const p of c.pend) put(p[1], 'pend', null, p); }
      for (const a of S.act) {
        if (a.r) { const e = nextRoute(a); if (e) put(a.r.t0 + e.t * 1000, 'route', a, e); }
        else if (a.st === 'incoming') put(a.arr, 'enter', a);
        if (a.st === 'patrol' && !a.defer) put(Math.max(a.calm, a.exp), 'roam', a);
        if (a.st === 'engaged') { put(a.thrAt + C.DISENGAGE, 'calm', a); if ((a.q[0] || a.q[1]) && !a.defer && !a.cl) put(Math.max(a.lock, a.exp, S.t), 'owed', a); }
        if (a.st === 'hiding' && S.pin !== a.id) put(a.hide, 'settle', a);
        if (a.defer && !a.cl) { const l = a.defer === '-' ? null : actor(a.defer); if (!l || l.clr || l.st !== 'yielding') put(Math.max(a.exp, S.t), 'defer', a); }
      }
      for (let i = 0; i < SLOTS; i++) if (!S.slots[i].a) put(S.slots[i].due, 'spawn', null, null, i);
      for (const r of S.holds) if (!r[1].length) put(r[2], 'hold');
      for (const r of S.tr) { const q = trails.expires(r, S.pin); if (q < Infinity) put(q, 'trail'); }
      ev = { t, k, a: who, e: x, i: ix }; nextT = t;
    }
    function handle(e) {
      const a = e.a;
      switch (e.k) {
        case 'route': routeStep(a, e.e); break;
        case 'enter': enterArena(a, a.to, 'spawn'); break;
        case 'roam': { const c = choose(a, 'calm', a.at, 0); if (!c || !depart(a, c, 'calm', 0)) { a.calm = NOW + C.RETRY; break; } say('roam', a, { from: a.last, to: c.d, gait: GAIT[a.sp], clash: !!c.clash, other: a.pair || null, runAt: NOW }); break; }
        case 'calm': a.st = 'patrol'; a.calm = NOW + range(C.CALM); say('calm', a, {}); break;
        case 'owed': if (canFlee(a)) flee(a, 'owed'); else a.lock = NOW + C.RETRY; break;
        case 'defer': { const had = a.q[0] || a.q[1]; a.defer = ''; if (had && canFlee(a)) { if (!flee(a, 'deferred')) { a.defer = '-'; a.exp = NOW + C.RETRY; } } break; }
        case 'settle': a.st = 'patrol'; a.seen = 1; { const m = Mpos(a.at); a.conf = { d: a.at, x: m.x, y: m.y, z: m.z, fl: 0, t: NOW }; } say('settle', a, {}); break;
        case 'spawn': spawnSlot(e.i); break;
        case 'hold': holdsExpire(); break;
        case 'trail': { const gone = trails.expire(NOW, S.pin); for (const id of gone) say('trail:gone', null, { trail: id }); break; }
        case 'clash': clashStep(S.clash); break;
        case 'pend': { const c = S.clash, tag = e.e[0]; applyCast(c, +tag[0], tag[1], distant(c, +tag[0], tag[1])); break; }
      }
    }
    /* a clock that went back (a save carried to a device whose forest clock is behind): every timer moves with it, so
       nothing fires twice and nothing waits an age */
    function shift(dt) {
      const mv = (o2, k) => { if (typeof o2[k] === 'number' && o2[k] > 0) o2[k] = Math.max(1, o2[k] + dt); };
      S.t += dt; for (const s of S.slots) mv(s, 'due');
      for (const a of S.act) { for (const k of ['lock', 'thrAt', 'calm', 'hide', 'born', 'arr', 'exp']) mv(a, k); if (a.r) a.r.t0 += dt; if (a.conf) a.conf.t += dt; }
      for (let d = 1; d <= ND; d++) { if (S.used[d] != null) S.used[d] += dt; if (S.arrAt[d] != null) S.arrAt[d] += dt; }
      for (const h of S.holds) mv(h, 2); for (const c of S.cool) c[1] += dt;
      if (S.clash) { S.clash.t0 += dt; for (const x of S.clash.ex) { x.tL += dt; x.tA += dt; } for (const p of S.clash.pend) p[1] += dt; }
      for (const r of S.tr) { r.t0 += dt; mv(r, 'endAt'); mv(r, 'found'); }
      dirty();
    }
    function advance(now) {
      if (busy) return 0;
      if (!S.on) { if (now > S.t) S.t = now; NOW = S.t; return 0; }      // dormant (the forest never entered): only the time is kept
      if (now < S.t - 1) shift(now - S.t);
      else if (now - S.t > C.CATCHUP) shift(now - C.CATCHUP - S.t);       // a long absence: the last two hours are lived, the rest slept through
      if (nextT >= 0 && now < nextT) { S.t = now; NOW = now; return 0; }
      busy = true; let n = 0;
      try { for (; n < 100000; n++) { scan(); if (!(ev.t <= now)) break; NOW = Math.max(S.t, ev.t); S.t = NOW; handle(ev); } } finally { busy = false; }
      if (now > S.t) S.t = now; NOW = S.t; return n;
    }
    const sync = () => { advance(clock()); NOW = S.t; };

    /* ---------- what the body, the player and the other modules tell it ---------- */
    function damage(id, amount, w) {
      sync(); const a = actor(id); w = w || {}; const by = w.by || 'player';
      if (!a || !(amount > 0) || by === 'rival') return { applied: 0, hp: a ? a.hp : 0, dead: !a, flee: false };
      const was = a.hp, hp = Math.max(0, was - amount); a.hp = hp;
      if (by === 'player') { a.thr += was - hp; a.hunted = 1; }
      say('hit', a, { dmg: was - hp, hp, was, by });
      if (hp <= 0) { kill(a, by); dirty(); return { applied: was, hp: 0, dead: true, flee: false }; }       // lethal first
      const got = crossings(a); if (by === 'player') engage(a, 'hit');
      let fled = false; if (got.length && canFlee(a)) fled = flee(a, 'threshold');   // one flight for every gate this hit crossed
      dirty(); return { applied: was - hp, hp, dead: false, flee: fled, queued: a.q.slice() };
    }
    function stagger(id, w) {
      sync(); const a = actor(id), c = S.clash, by = (w && w.by) || 'player'; if (!a) return false;
      say('stagger', a, { by });
      if (c && a.cl === c.id && by === 'player') { const side = c.a === id ? 1 : 0; c.sc[side] += 1; say('clash:score', actor(side ? c.b : c.a), { clash: c.id, other: id, by: 'player', score: c.sc.slice() }); }
      if (by === 'player') a.thrAt = NOW;
      dirty(); return true;
    }
    function exchange(key, res) {
      sync(); const c = S.clash, m = /^(AFC-\d+):([0-2])([LA])$/.exec(key || ''); if (!c || !m || m[1] !== c.id) return false;
      const e = +m[2], role = m[3]; if (!c.ex[e] || !c.ex[e].lv[role === 'L' ? 0 : 1]) return false;   // not a cast it was given
      const ok = applyCast(c, e, role, Object.assign({}, res, { live: true })); dirty(); return ok;
    }
    function look(p) {
      sync(); player.on = !!p; if (!p) return [];
      player.d = p.d | 0; player.x = +p.x || 0; player.y = +p.y || 0; player.fl = p.fl | 0; const got = [];
      for (const a of S.act) {
        if (a.st === 'incoming' && !a.r) continue;
        const q = (p.where && p.where(a.id)) || posOf(a), near = Math.hypot(q.x - player.x, q.y - player.y) <= C.SIGHT && (q.fl | 0) === player.fl && (!p.sees || p.sees(a.id, q));
        if (near) { if (rediscover(a, 'sight')) got.push(a.id); }
        else if (a.seen && (a.st === 'fleeing' || a.st === 'yielding')) { a.seen = 0; say('lost', a, { x: a.conf ? a.conf.x : q.x, y: a.conf ? a.conf.y : q.y }); }
      }
      if (got.length) dirty(); return got;
    }
    /* examining the newest print of a trail (within reach, on its floor) is as good as seeing the boss */
    function examine(p) {
      sync(); let best = null;
      for (const r of S.tr) { const lp = trails.last(r, NOW); if (!lp || lp.fl !== (p.fl | 0)) continue; const d = Math.hypot(lp.x - p.x, lp.y - p.y); if (d <= (p.r || C.EXAMINE) && (!best || d < best.d)) best = { d, r, lp }; }
      if (!best) return null; const a = actor(best.r.a); if (!a) return { trail: best.r.id, id: null };
      if (a.st === 'hiding') rediscover(a, 'print'); else { a.conf = { d: a.d, x: best.lp.x, y: best.lp.y, z: best.lp.z, fl: best.lp.fl, t: NOW }; say('rediscover', a, { how: 'print', x: best.lp.x, y: best.lp.y, z: best.lp.z, fl: best.lp.fl, state: a.st }); }
      dirty(); return { trail: best.r.id, id: a.id };
    }

    /* ---------- what the maps and the other modules read ---------- */
    function trailOf(id) {
      const segs = trails.of(id); let pts = [], head = null, last = null;
      for (const r of segs) { pts = pts.concat(trails.points(r, { now: NOW })); head = trails.head(r, NOW); last = trails.last(r, NOW) || last; }
      return { pts, head, last, ids: segs.map(r => r.id), style: segs.length ? AF_TRAILS.STYLE[segs[0].sp] : null };
    }
    /* only the two ends of an actor's trail (what a map card shows), without listing its prints */
    function trailEnds(id) { let r = null; for (const q of S.tr) if (q.a === id && (!r || q.t0 >= r.t0)) r = q; return r ? { head: trails.head(r, NOW), last: trails.last(r, NOW), style: AF_TRAILS.STYLE[r.sp] } : { head: null, last: null, style: null }; }
    function view(a) {
      const pl = a.r ? planOf(a.r) : null;
      return { id: a.id, serial: a.n, sp: a.sp, key: D.bosses[a.sp].id, name: D.bosses[a.sp].name, state: a.st, d: a.d, at: a.at, to: a.to, pad: a.r ? null : 'M', hp: a.hp, hpMax: a.max, used: [0, 1].filter(i => a.used[i]).map(i => Math.round(C.TH[i] * 100)), queued: [0, 1].filter(i => a.q[i]).map(i => Math.round(C.TH[i] * 100)),
        route: a.r ? a.r.n.map(v => G.nodes[v].key) : null, prog: a.r ? progress(a) : 0, len: pl ? pl.len : 0, clash: a.cl || null, pair: a.pair || null, pinned: S.pin === a.id, seen: !!a.seen, threat: a.thr, lockUntil: a.lock, exposedUntil: a.exp, fx: Object.assign({}, a.fx), rk: a.rk };
    }
    /* a boss card for the maps: a patrol or a fight shows its confirmed arena; a flight shows a moving trail head, its last
       confirmed print and which way it crossed; an arrival shows a broad glow over the sub-area, never the perch, until the
       boss is found again; a contest joins the two */
    function card(a) {
      const z = D.districts[(a.at || a.to || a.d) - 1], v = view(a), m = Mpos(z.id), tr = trailEnds(a.id), run = a.st === 'fleeing' || a.st === 'yielding';
      const shown = a.cl ? 'clash' : run ? 'trail' : a.st === 'hiding' ? 'search' : a.st === 'incoming' ? 'incoming' : 'arena';
      let cross = null; if (a.r) { const pl = planOf(a.r), s = progress(a); for (let i = 0; i < pl.legs.length; i++) if (pl.legs[i].pass) { const done = s >= pl.legs[i].mid; cross = { from: dOf(a.r.n[i]), to: dOf(a.r.n[i + 1]), passage: pl.legs[i].e.ref, gate: G.nodes[a.r.n[i]].k, done }; if (!done) break; } }
      const shownD = run ? a.d : z.id, zs = D.districts[shownD - 1];
      return Object.assign(v, { shown, band: zs.band, district: shownD, exact: !!a.seen && !run, arena: shown === 'arena' || shown === 'clash' ? { d: z.id, x: m.x, y: m.y, z: m.z, name: z.arena } : null,
        head: run && tr.head ? tr.head : null, lastPrint: run || a.st === 'hiding' ? tr.last : null, confirmed: a.conf, cross, sub: a.st === 'hiding' || a.st === 'incoming' ? { d: z.id, pad: 'M', habs: T.sub[Mof(z.id)].slice() } : null,
        glow: a.st === 'hiding' ? { d: z.id, x: m.x, y: m.y, r: z.arenaR * 2.5 } : null, with: a.cl && S.clash ? (S.clash.a === a.id ? S.clash.b : S.clash.a) : null, trophy: D.bosses[a.sp].trophy, trail: tr.style || AF_TRAILS.STYLE[a.sp] });
    }
    /* where a displaced species can still be found: for every species with a territory standing empty, its other
       territories that are not held, the same district first, then by the walking distance from the emptied pad */
    function displaced() {
      const bySp = new Map(); for (const r of S.holds) { const H = T.habs[r[0]]; if (!bySp.has(kindOf(H.h))) bySp.set(kindOf(H.h), []); bySp.get(kindOf(H.h)).push(r); }
      const out = [];
      bySp.forEach((rs, sp) => {
        const held = rs.map(holdInfo), first = T.habs[rs[0][0]], else_ = [];
        for (const H of T.habs) if (kindOf(H.h) === sp && !holdOf(H.h.ix)) { const rt = H.d === first.d ? AF.route(first.node, H.node) : null; else_.push({ hab: H.h.ix, key: H.h.id, d: H.d, pad: H.pad, same: H.d === first.d, dist: rt ? rt.len : 1e6 + T.dd[first.d][H.d] * 1000 + Math.hypot(G.nodes[H.node].x - G.nodes[first.node].x, G.nodes[H.node].y - G.nodes[first.node].y) }); }
        else_.sort((p, q) => p.dist - q.dist || p.hab - q.hab);
        out.push({ sp, name: D.species[sp].name, part: D.species[sp].part, held, elsewhere: else_.slice(0, 8) });
      });
      return out.sort((p, q) => p.sp - q.sp);
    }

    mendHolds();
    const H = {
      C, trails,
      /* --- life cycle --- */
      state: () => S,
      load(st) { S = clean(st); dice = AF.dice(S.rs, true); NOW = S.t; mendHolds(); dirty(); return S; },
      bind(x) { if (x) { if (x.bodies !== undefined) B = x.bodies; if (x.pop !== undefined) P = x.pop; if (x.geo !== undefined) geo = x.geo; } },
      /* the player comes into the forest. The first time ever, the three slots are filled. `d` is where the player stands. */
      enter(w) {
        w = w || {}; const now = clock(); S.on = 1;
        if (!S.first) { dice = AF.dice(w.seed != null ? w.seed : (Math.random() * 0x7fffffff) | 0); S.rs = dice.s; S.t = now; NOW = now; S.first = 1; fill(isD(w.d) ? w.d : 1); }
        dirty(); advance(now); return S.act.length;
      },
      tick() { return advance(clock()); },
      next: () => (nextT < 0 ? (scan(), nextT) : nextT),
      /* --- the body seam --- */
      damage, stagger, exchange,
      kill(id, w) { sync(); const a = actor(id); if (!a) return false; const ok = kill(a, (w && w.by) || 'player'); dirty(); return ok; },
      contact(id) { sync(); const a = actor(id); if (!a) return false; engage(a, 'sight'); dirty(); return true; },
      arrived(id) { sync(); const a = actor(id); if (!a || !a.r) return false; const pl = planOf(a.r), left = a.r.t0 + pl.dur * 1000 - NOW; if (left <= 0 || left > C.EARLY || a.r.ni < a.r.n.length - 2) return false; a.r.t0 -= left; if (a.r.tr) { const t = trails.get(a.r.tr); if (t) t.t0 -= left; } dirty(); advance(clock()); return true; },
      status(id, fx) { const a = actor(id); if (!a || !fx || typeof fx !== 'object') return false; const o2 = {}; let n = 0; for (const k of Object.keys(fx)) if (/^[a-z]{1,12}$/.test(k) && typeof fx[k] === 'number' && isFinite(fx[k]) && n++ < 12) o2[k] = fx[k]; a.fx = o2; return true; },
      /* an idle boss follows the party's level; a hunted one keeps the numbers it was first hit with */
      rescale() { sync(); let n = 0; for (const a of S.act) { if (a.hunted || a.cl) continue; const max = Math.max(1, Math.round(stats(a.sp))); if (max === a.max) continue; const was = a.hp, f = a.hp / a.max; a.max = max; a.hp = Math.max(1, Math.min(max, Math.round(f * max))); say('rescale', a, { was, hp: a.hp, hpMax: max }); n++; } return n; },
      /* --- the player --- */
      look, examine,
      pin(id) { sync(); const a = id ? actor(id) : null; S.pin = a ? a.id : ''; say('pin', a, { pinned: S.pin || null }); dirty(); return S.pin || null; },
      /* a wish for a species (0..6 or its id): if it is in the forest it is pinned; if not, the next free slot is its */
      lure(sp, by) {
        sync(); if (typeof sp === 'string') sp = D.bosses.findIndex(b => b.id === sp); if (sp == null || sp < 0) { S.want = -1; S.wantBy = ''; return { ok: true, sp: -1 }; }
        if (!(sp >= 0 && sp < NSP)) return { ok: false };
        const a = S.act.find(x => x.sp === sp); if (a) { if (by === 'pin') { S.pin = a.id; dirty(); } return { ok: true, sp, live: a.id }; }
        S.want = sp; S.wantBy = by === 'pin' ? 'pin' : 'lure'; say('lure', null, { want: sp, by: S.wantBy }); dirty(); return { ok: true, sp, live: null, free: S.slots.filter(s => !s.a).length };
      },
      /* --- readers --- */
      roster: () => S.act.map(view),
      actor(id) { const a = actor(id); return a ? view(a) : null; },
      at(d) { const h = holders(d); return h.length ? view(h[0]) : null; },
      all: d => holders(d).map(view),
      pos(id, t) { const a = actor(id); return a ? posOf(a, t) : null; },
      trail: trailOf,
      cards(q) { const band = q && q.band && q.band !== 'All' ? q.band : null; return S.act.map(card).filter(c => !band || c.band === band); },
      slots: () => S.slots.map((s, i) => ({ slot: i, id: s.a || null, due: s.a ? null : s.due })),
      reservations() { const out2 = []; for (const a of S.act) if (a.to) out2.push({ d: a.to, by: a.id, kind: a.pair ? 'challenge' : 'arena' }); if (S.clash) out2.push({ d: S.clash.exit, by: S.clash.id, kind: 'exit' }, { d: S.clash.d, by: S.clash.id, kind: 'lock' }); return out2; },
      clash() { const c = S.clash; return c ? { id: c.id, d: c.d, a: c.a, b: c.b, t0: c.t0, exit: c.exit, score: c.sc.slice(), ex: c.k >> 2, phase: NOW < c.t0 + C.DISPLAY ? 'display' : 'trade', endBy: c.t0 + C.DISPLAY + C.CLASH_LIMIT, safeLane: Math.atan2(Mpos(c.exit).y - Mpos(c.d).y, Mpos(c.exit).x - Mpos(c.d).x) + Math.PI } : null; },
      free: d => isFree(d, null),
      held: hab => !!holdOf(hab),
      heldSlot(ix) { const s = AF.slots()[ix]; return !!(s && holdOf(s.hab.ix)); },
      holds: () => S.holds.map(holdInfo),
      subArea: (d, pad) => T.sub[(d - 1) * 16 + PADS.indexOf(pad || 'M')].slice(),
      displaced,
      /* the hunt the player is in the middle of, if any (camp travel must not skip it): a boss it has hurt that is fighting
         it, contesting, running from it, or gone to ground with its trail still warm */
      pursuit() { let best = null; for (const a of S.act) { if (!a.hunted) continue; const hot = a.st === 'engaged' || a.st === 'clashing' || ((a.st === 'fleeing' || a.st === 'yielding' || a.st === 'hiding') && NOW - a.thrAt < C.KEEP); if (hot && (!best || a.thrAt > best.thrAt)) best = a; } return best ? { id: best.id, sp: best.sp, state: best.st, d: best.d } : null; },
      want: () => ({ sp: S.want, by: S.wantBy }),
      pinned: () => S.pin || null,
      player: () => Object.assign({}, player),
      now: () => NOW,
      /* --- scripts: the tests' and the developer panel's hand on the director. Every one of them goes through the same
             doors as the game (make, depart, kill), so none can break the cap or duplicate an actor. --- */
      force(s) {
        s = s || {}; if (s.place && !S.on) { S.on = 1; S.first = 1; S.t = clock(); for (const sl of S.slots) sl.due = S.t + C.RETRY; }
        sync(); const res = {};
        if (s.seed !== undefined) { dice = AF.dice(s.seed); S.rs = dice.s; }
        if (s.place) { for (const a of S.act.slice()) { holdDrop(a.id, null); holdDrop(a.id + '~', null); } S.act = []; S.clash = null; S.cool = []; S.pin = ''; for (const sl of S.slots) { sl.a = ''; sl.due = NOW + C.RETRY; } S.on = 1; S.first = 1;
          res.ids = s.place.map((p, i) => { const sp = typeof p.sp === 'string' ? D.bosses.findIndex(b => b.id === p.sp) : p.sp; if (!isD(p.d) || !isFree(p.d, null)) return null; const a = make(i, sp, p.d, 'patrol'); if (!a) return null; takeSpecies(sp); if (p.hp > 0) a.hp = Math.min(a.max, p.hp); a.at = p.d; a.calm = NOW + (p.calm != null ? p.calm : range(C.CALM)); S.used[p.d] = NOW; for (const h of T.sub[Mof(p.d)]) holdAdd(h, a.id, a, null, 0); const m = Mpos(p.d); a.conf = { d: p.d, x: m.x, y: m.y, z: m.z, fl: 0, t: NOW }; return a.id; }); }
        if (s.clash !== undefined) F.clash = s.clash;
        if (s.dest) F.dest[s.dest.id] = s.dest.d;
        if (s.exit !== undefined) F.exit = s.exit;
        if (s.roam) { const a = actor(s.roam); if (a) a.calm = NOW; }
        if (s.due !== undefined) for (const sl of S.slots) if (!sl.a) sl.due = NOW + s.due;
        if (s.spawn) { const sp = typeof s.spawn.sp === 'string' ? D.bosses.findIndex(b => b.id === s.spawn.sp) : s.spawn.sp, i = S.slots.findIndex(x => !x.a); res.spawned = i >= 0 && isD(s.spawn.d) && isFree(s.spawn.d, null) && sp >= 0 ? (appear(i, sp, s.spawn.d) || {}).id || null : null; }
        /* send a calm boss straight at an arena whatever stands there (the third contender of the brief's test): the road's
           own checks must turn it away */
        if (s.send) { const a = actor(s.send.id); res.sent = !!(a && a.at && !a.cl && isD(s.send.to) && s.send.to !== a.at && depart(a, { d: s.send.to, by: s.send.by, forced: true }, s.send.kind || 'calm', 0)); if (res.sent) say('roam', a, { from: a.last, to: a.to, forced: true }); }
        dirty(); advance(clock()); return res;
      },
    };
    return H;
  }
  return { C, STATES, GAIT, create, fresh, clean, plan, routeEvents, topo };
})();

/* the hunt branch of st.af: the director's state, whole */
AF.save.reg('hunt', { init: () => AF_HUNT.fresh(), clean: o => AF_HUNT.clean(o) });

/* the game module: the director plus the frame hooks. The director runs the whole state machine with or without the other
   modules; world, pop and bosses are used where they exist (AF.ORDER builds them before this one). */
AF.mod('hunt', (X, made) => {
  /* the save: handed in by the integration (X.st), else the game's own `st` (one scope, src/build.py); none in a bare test */
  const sv = (X && X.st) || (typeof st !== 'undefined' ? st : null), br = sv && sv.af, W = made.world || null, Pm = made.pop || null, Bm = made.bosses || null;
  const bodies = Bm ? {
    live: id => !!(Bm.body && Bm.body(id)),
    rival: (a, b, mv, key) => !!(Bm.rival && Bm.rival(a, b, mv, key)),
    pickMove: (id, q) => (Bm.pick ? Bm.pick(id, q) : -1),
    retire: id => { if (Bm.retire) Bm.retire(id); },
  } : null;
  const roams = (sp, d) => { const q = typeof AF_BOSS !== 'undefined' && AF_BOSS.of(sp), r = q && q.roam; return r === true || !!(r && r.includes(d)); };
  const H = AF_HUNT.create({
    state: br && br.hunt,
    stats: () => { const L = Pm && Pm.level ? Pm.level() : 1, s = Bm && Bm.stats ? Bm.stats(L + 2) : null; return s && s.hp > 0 ? s.hp : 1000; },
    bodies, pop: Pm,
    /* (AF-int) what this build can show: a species whose boss file is not here yet has no body, and a district the population does
       not fill yet is bare: neither is given a roaming beast. Both open by themselves as the files and AF_POP.C.PASS do */
    able: sp => !Bm || typeof AF_BOSS === 'undefined' || !!AF_BOSS.of(sp),
    legal: (sp, d) => !Pm || !Bm || typeof AF_POP === 'undefined' || !AF_POP.C.BEASTS || AF_POP.C.BEASTS.includes(d) || roams(sp, d),   // (a boss file may say that its body has been tried in more arenas: spec.roam)
    geo: W && W.along && W.line ? (ref, f) => { const l = W.line(ref); if (!l || l.length < 2) return null; let len = 0; for (let i = 1; i < l.length; i++) len += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return W.along(ref, f * len); } : null,
  });
  if (br) br.hunt = H.state();                    // the director's state is the save branch: saving st saves the hunt
  const offs = [];
  const BODY_IN = 30, BODY_OUT = 38, BODY_MAX = 2;   // tiles from the pet: a body is made inside, given up outside; two bodies at most (a contest), the third stays an actor
  let acc = 0, gearT = 0, gearWas = 0; const TM = X && X.me && X.sx && typeof AF_TRAILMARKS === 'function' ? AF_TRAILMARKS(X, H, made) : null;   /* (AF-int: the trails drawn and examined, 30h3) */
  function bodiesTick(pet) {
    if (!Bm || !Bm.spawn || !pet) return;
    const rows = [];
    for (const a of H.roster()) { const p = H.pos(a.id), d = Math.hypot(p.x - pet.x, p.y - pet.y), has = !!(Bm.body && Bm.body(a.id)), keep = a.state === 'engaged' || a.state === 'clashing';
      rows.push({ a, p, d, has, want: !(a.state === 'incoming' && !a.route) && (keep ? d <= BODY_OUT * 2 : has ? d <= BODY_OUT : d <= BODY_IN), rank: (a.state === 'clashing' ? 0 : a.state === 'engaged' ? 1 : 2) * 1000 + d }); }
    rows.sort((p, q) => p.rank - q.rank); let n = 0;
    for (const r of rows) { const on = r.want && n < BODY_MAX; if (on) n++; if (on && !r.has) Bm.spawn(r.a, r.p); else if (!on && r.has && Bm.despawn) Bm.despawn(r.a.id); }
  }
  return Object.assign(H, {
    start() {
      offs.push(AF.on('af:boss:hit', e => { if (e && e.dmg > 0) H.damage(e.id, e.dmg, { by: e.by || 'player' }); }));
      offs.push(AF.on('af:boss:stagger', e => { if (e) H.stagger(e.id, { by: e.by || 'player' }); }));
      offs.push(AF.on('af:boss:dead', e => { if (e) H.kill(e.id, { by: e.by || 'player' }); }));
      offs.push(AF.on('af:level', () => H.rescale()));
      offs.push(AF.on('af:hunt:dead', e => { if (Bm && Bm.despawn && e) Bm.despawn(e.id); }));
      const me = X && X.me, at = W && W.where && me ? W.where(me.x, me.y) : null;
      /* (AF-int: the first roster ever is drawn when play begins, not behind the loading picture: a load of some minutes let the beasts settle,
         wander and meet in the entry district before the player had taken a step) */
      const L = AF.game && AF.game.live ? AF.game.live() : null, go = () => { H.enter({ d: at ? at.d : 1 }); H.rescale(); };
      if (H.state().first || !L || L.begun) go(); else offs.push(AF.on('af:enter', () => { if (!H.state().first) go(); }));
      if (TM) TM.start();
      H.rescale();                                 // (AF-int: a party that changed level between visits: af:level went out before this module listened)
    },
    destroy() { while (offs.length) offs.pop()(); if (TM) TM.stop(); },
    drawGround(c) { if (TM) TM.draw(c); }, marks: () => (TM ? TM.seen() : []),   // (what is drawn now: tests)
    update() { H.tick(); },
    slow(dt) {
      const me = X && X.me; if (!me) return;
      const at = W && W.where ? W.where(me.x, me.y) : null, fl = me.fl | 0;
      H.look({ d: at ? at.d : 0, x: me.x, y: me.y, fl, sees: W && W.los ? (id, q) => W.los({ x: me.x, y: me.y, fl }, q) : null, where: Bm && Bm.body ? id => { const b = Bm.body(id); return b ? { x: b.x, y: b.y, fl: (b.fl != null ? b.fl : b.af && b.af.fl) | 0 } : null; } : null });
      if (TM) TM.read();
      acc += dt || 0.2; if (acc >= 0.5) { acc = 0; bodiesTick(me); }
      /* better arms put on (or another pet brought) between two hunts: the beasts nobody has struck yet are sized anew; one already struck keeps its health */
      gearT -= dt || 0.2; if (gearT <= 0 && Bm && Bm.gear) { gearT = 1; const q = Bm.gear(); if (q !== gearWas) { gearWas = q; H.rescale(); } }
    },
  });
});
