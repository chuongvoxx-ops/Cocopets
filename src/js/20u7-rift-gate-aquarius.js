/* ---------- Gate 06, Aquarius: The Serpent Sluice (v529 AQ, rebuilt) ----------
   The trial: a coolant works on a deck over the glowing lake of the Yuggoth Engine (Rift 06's coolant land: its props, its light,
   its sky). Twelve rotating junction valves stand on a grid of floor conduits; a reservoir at the deck's south edge feeds the
   network. Stand beside a valve for a moment to turn it a quarter clockwise (stay to keep turning). Water runs from the reservoir
   through every pair of junctions whose openings meet; an opening that meets nothing leaks.
     Round 1, The Main: route the water to the TEAL tank (west).
     Round 2, The Surge: route it to the VIOLET tank (east). One valve has seized. Pressure surges now run along the wet pipes
       (the reservoir pulses first): stand off the pipes as one passes (a valve's diagonal corner is safe), leaks spray.
     Round 3, The Breach: feed the GOLD sluice (north) with NO leaks at all: every open end must meet another. Another valve
       has seized; surges come faster.
   Each round's start is fixed (checked by a solver: 6, 7 and 10 turns at best; round 3 has one leak-free answer). Between rounds
   the lake heaves and something enormous swims beneath the deck. When the gold sluice flows, the floodgate to the north lifts:
   beyond it, on a platform in the lake, Jörmungandr waits (AQUARIUS_BOSS, 20u7b). A loss there restarts at the open floodgate.
   Test hooks: window.AQUARIUS_GATE.live.solve() / .solveRound() / .flow(); window.__AQ_NOBOSS = 1 wins at the seal. */
(() => {
  const TAU = Math.PI * 2, PI = Math.PI;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, cl = u => clamp(u, 0, 1);
  const ease = u => { u = cl(u); return u * u * (3 - 2 * u); }, ss = (a, b, x) => ease((x - a) / (b - a));
  const W_ = typeof window !== 'undefined' ? window : {};
  const hexA = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${clamp(a, 0, 1).toFixed(3)})`; };
  const glowAt = (c, x, y, r, col, a) => { if (!(r > 0) || !(a > 0.01)) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = cl(a); blitSized(c, glowSprite(col), x - r, y - r, r * 2, r * 2); c.restore(); };
  const INK = '#071416', STEEL = '#3A4A52', STEEL_HI = '#8FA8B2', STEEL_D = '#1C262C', TEAL = '#3FE0C8', TEAL_HI = '#B8FFF2', VIOLET = '#C452FF', VIOLET_HI = '#E8B8FF', GOLD = '#FFC94A', GOLD_HI = '#FFF1B8', WATER = '#5FE8FF', WATER_HI = '#E0FFFF', RED = '#FF5A4A', WHITE = '#FFFFFF';
  const AB = () => { if (W_.__AQ_NOBOSS === 1) return null; return typeof AQUARIUS_BOSS !== 'undefined' && AQUARIUS_BOSS ? AQUARIUS_BOSS : null; };
  const RS = () => (typeof riftState === 'function' ? riftState() : (st.rift || (st.rift = { seals: {}, prog: {}, gates: {} })));
  const ckOn = () => { try { const r = RS(); return !!(r.gck && r.gck.yuggoth); } catch (e) { return false; } };

  /* ======================= the geometry (map tiles; the layout is the map less its one-tile border) ======================= */
  const MW = 37, MH = 47;
  const BA = { x: 18.5, y: 13 }, BR = 10;                         // the platform in the lake (the boss's arena)
  const DOOR = [[17, 23], [18, 23], [19, 23]], SEALT = DOOR, PILL = [[16, 23], [20, 23]], GATE = { x: 18.5, y: 23.5 };
  const START = { x: 20.5, y: 43.5 }, CKPT = { x: 18.5, y: 27.4 };
  const JX = [10.5, 15.5, 20.5, 25.5], JY = [30.5, 35.5, 40.5], RN = 3, CN = 4;
  const RESV = { x: 15.5, y: 44.5 }, SRC = { r: 2, c: 1 }, SRC_I = 2 * CN + 1;
  const E_ = 1, S_ = 2, W_D = 4, N_ = 8, DIRS = [1, 2, 4, 8], DV = { 1: [1, 0], 2: [0, 1], 4: [-1, 0], 8: [0, -1] }, OPP = { 1: 4, 2: 8, 4: 1, 8: 2 }, DANG = { 1: 0, 2: PI / 2, 4: PI, 8: PI * 1.5 };
  const BASE = { L: E_ | S_, I: E_ | W_D, T: E_ | S_ | W_D }, TY = ['LTLL', 'ILTL', 'LTIT'];
  const rot = (m, r) => { for (let i = 0; i < (r & 3); i++) m = ((m << 1) | (m >> 3)) & 15; return m; };   // (a quarter turn clockwise: E -> S -> W -> N)
  const typeOf = i => TY[(i / CN) | 0][i % CN];
  // the three tanks and where each meets the grid: [row, col, the opening's direction], and its pipe's line
  const PORTS = {
    teal: { r: 0, c: 0, d: W_D, col: TEAL, hi: TEAL_HI, name: 'Teal', x: 6.5, y: 30.5, pts: [[10.5, 30.5], [7.1, 30.5]] },
    violet: { r: 2, c: 3, d: E_, col: VIOLET, hi: VIOLET_HI, name: 'Violet', x: 30.5, y: 40.5, pts: [[25.5, 40.5], [29.9, 40.5]] },
    gold: { r: 0, c: 3, d: N_, col: GOLD, hi: GOLD_HI, name: 'Gold', x: 20.5, y: 24.2, pts: [[25.5, 30.5], [25.5, 27.5], [20.5, 27.5], [20.5, 24.2]] } };
  const PK = ['teal', 'violet', 'gold'];
  // the rounds: the fixed starts (solver-checked), the seized valve (index: its fixed turn), the target, the surges' gap (s)
  const ROUNDS = [null,
    { name: 'THE MAIN', target: 'teal', start: [3, 2, 2, 2, 3, 0, 2, 0, 1, 2, 0, 2], jam: {}, surge: 0, best: 6, sub: 'Stand beside a valve to turn it · route the water from the reservoir to the TEAL tank' },
    { name: 'THE SURGE', target: 'violet', start: [2, 1, 2, 1, 3, 2, 3, 3, 2, 2, 1, 1], jam: { 10: 1 }, surge: 3.6, best: 7, sub: 'Feed the VIOLET tank. Surges run along wet pipes: step off them (a valve\'s corner is safe). One valve has seized.' },
    { name: 'THE BREACH', target: 'gold', start: [2, 2, 3, 0, 3, 1, 2, 0, 3, 2, 2, 0], jam: { 6: 2 }, surge: 2.8, best: 10, noLeak: true, sub: 'Feed the GOLD sluice with NO leaks: every open end must meet another' }];
  const CFG = { fill: 1.6, quake: 2.6, open: 4.2, seal: 1.2, tell: 1.1, speed: 8, front: 0.45, pipeR: 0.55, surgeK: 0.12, sprayK: 0.08, sprayL: 1.8, sprayA: 0.5 };

  /* ---- the layout, built ---- */
  const onArena = (tx, ty) => ty <= 22 && Math.hypot(tx + 0.5 - BA.x, ty + 0.5 - BA.y) < BR;
  const onDeck = (tx, ty) => { if (tx < 3 || tx > 33 || ty < 26 || ty > 44) return false; const dx = Math.min(tx - 3, 33 - tx), dy = Math.min(ty - 26, 44 - ty); return dx + dy >= 2; };
  const LAYOUT = (() => {
    const G = []; for (let y = 0; y < MH; y++) { const row = []; for (let x = 0; x < MW; x++) row.push(onArena(x, y) || onDeck(x, y) ? '.' : '~'); G.push(row); }
    for (const [x, y] of DOOR) G[y][x] = 'n'; for (const [x, y] of PILL) G[y][x] = 'n';
    for (let y = 24; y <= 25; y++) for (let x = 17; x <= 19; x++) G[y][x] = '=';
    for (let r = 0; r < RN; r++) for (let c = 0; c < CN; c++) G[JY[r] | 0][JX[c] | 0] = 'n';
    G[30][6] = 'n'; G[40][30] = 'n'; G[44][15] = 'n';                       // the teal and violet tanks, the reservoir
    const deco = [[6, 26, 'o'], [12, 26, 'k'], [30, 26, 'o'], [6, 44, 'p'], [24, 44, 'k'], [30, 44, 'o'], [3, 34, 'v'], [3, 38, 'p'], [33, 32, 'k'], [33, 36, 'v'], [4, 28, 'k'], [32, 28, 'p'], [4, 42, 'o'], [32, 42, 'k']];
    for (const [x, y, ch] of deco) if (G[y][x] === '.') G[y][x] = ch;
    [-157.5, -112.5, -67.5, -22.5, 22.5, 157.5].forEach((d, i) => { const a = d * PI / 180, x = Math.floor(BA.x + Math.cos(a) * 9.1), y = Math.floor(BA.y + Math.sin(a) * 9.1); if (G[y] && G[y][x] === '.') G[y][x] = i % 2 ? 'y' : 'o'; });
    G[START.y | 0][START.x | 0] = 'S';
    const rows = []; for (let y = 1; y < MH - 1; y++) rows.push(G[y].slice(1, MW - 1).join('')); return rows; })();

  /* ---- the water: which junctions it reaches, which pipes run wet, where it leaks, which tanks it fills ---- */
  const maskOf = (rs, i) => rot(BASE[typeOf(i)], rs[i]);
  const jpos = i => ({ x: JX[i % CN], y: JY[(i / CN) | 0] });
  const portAt = (r, c, d) => { for (const k of PK) { const p = PORTS[k]; if (p.r === r && p.c === c && p.d === d) return k; } return null; };
  function flow(rs) {
    const out = { wet: new Set(), pipes: [], ports: {}, leaks: [], reached: 0 };
    if (!(maskOf(rs, SRC_I) & S_)) return out;
    const q = [SRC_I]; out.wet.add(SRC_I); const seenE = new Set();
    while (q.length) { const i = q.shift(), r = (i / CN) | 0, c = i % CN, m = maskOf(rs, i);
      for (const d of DIRS) { if (!(m & d)) continue; if (i === SRC_I && d === S_) continue;
        const pk = portAt(r, c, d); if (pk) { out.ports[pk] = 1; continue; }
        const nr = r + DV[d][1], nc = c + DV[d][0];
        if (nr < 0 || nr >= RN || nc < 0 || nc >= CN) { out.leaks.push({ i, d, off: true }); continue; }
        const j = nr * CN + nc; if (!(maskOf(rs, j) & OPP[d])) { out.leaks.push({ i, d, off: false }); continue; }
        const key = Math.min(i, j) + ':' + Math.max(i, j); if (!seenE.has(key)) { seenE.add(key); out.pipes.push([i, j]); }
        if (!out.wet.has(j)) { out.wet.add(j); q.push(j); } } }
    out.reached = out.wet.size; return out;
  }
  const goalMet = (n, f) => { const R = ROUNDS[n]; return !!f.ports[R.target] && (!R.noLeak || !f.leaks.length); };
  // the solver (tests and the hook): the fewest turns from rs to the round's goal, the seized valve fixed
  function solveFrom(rs, n) { const R = ROUNDS[n], jam = R.jam || {}; let best = 1e9, bestRs = null; const cur = new Array(12).fill(0);
    const rec = (i, cost) => { if (cost >= best) return; if (i === 12) { if (goalMet(n, flow(cur))) { best = cost; bestRs = cur.slice(); } return; }
      if (jam[i] != null) { cur[i] = jam[i]; rec(i + 1, cost); return; }
      for (let r = 0; r < 4; r++) { cur[i] = r; rec(i + 1, cost + (((r - rs[i]) % 4 + 4) % 4)); } };
    rec(0, 0); return { best, rs: bestRs }; }

  if (typeof DunWorld !== 'undefined' && DunWorld.PROPS && !DunWorld.PROPS.aqnone) DunWorld.PROPS.aqnone = () => {};

  /* ======================= the stage ======================= */
  defGate('yuggoth', {
    name: 'The Serpent Sluice', biome: 'coolant', goal: 'Turn the sluice valves to route the water to each tank, then face Jörmungandr beyond the floodgate',
    how: 'Stand beside a junction valve for a moment to turn it a quarter clockwise (stay to keep turning). Water runs from the reservoir through every pair of openings that meet; an opening that meets nothing leaks. Round 1: reach the teal tank. Round 2: the violet tank, while pressure surges run along the wet pipes (the reservoir pulses first: step off the pipes, a valve\'s corner is safe). Round 3: the gold sluice with no leaks at all. A seized valve will not turn. Beyond the floodgate, Jörmungandr waits. A loss there restarts at the open floodgate.',
    layout: LAYOUT,
    legend: { n: { prop: 'aqnone' }, k: { prop: 'coolanttank' }, p: { prop: 'pipestack' }, o: { prop: 'neonpost' }, v: { prop: 'valve' }, y: { prop: 'pylon' } },
    preload(P) { const out = []; try { const B = AB(); if (B && typeof B.preload === 'function') out.push(...(B.preload(P) || [])); } catch (e) {} return out; },
    make(X, self, H) {
      const M = X.M, me = X.me;
      const note = (f, d, ty, v, f1, dl) => { try { if (X.sfx && X.sfx.note) X.sfx.note(f, d, ty, v, f1, dl); } catch (e) {} };
      const sfx = n => { try { if (X.sfx[n]) X.sfx[n](); } catch (e) {} };
      // the land: all of it the coolant works (the gate's rift land is the wreck field); the lake round it; the border is lake too
      { const ci = Math.max(0, BIOME_ORDER.indexOf('coolant')); for (let i = 0; i < M.BI.length; i++) M.BI[i] = ci; try { if (M.rooms && M.rooms[0]) M.rooms[0].biome = 'coolant'; } catch (e) {} }
      M.fill = T_GAP; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (x === 0 || y === 0 || x === MW - 1 || y === MH - 1) X.setTile(x, y, T_GAP);
      try { X.retile(); } catch (e) {}
      // Rift 06's own layer over every stage (a gate gets none from the engine): its light, its sky, its air
      let E = {}; try { const Rf = RIFT_BY_ID.yuggoth; if (Rf && Rf.everyStage) E = Rf.everyStage(X, self, H) || {}; } catch (e) { E = {}; }

      const S = { phase: 'puzzle', t: 0, open: 0, openT: 0, sealT: 0, passable: false, fromCk: false };
      const R = { st: 'intro', stT: 0, round: 0, rs: new Array(12).fill(0), cnt: new Array(12).fill(0), ang: new Array(12).fill(0), f: null, dirty: true, tank: { teal: 0, violet: 0, gold: 0 },
        surge: null, surgeN: 0, hits: { surge: 0, spray: 0 }, turns: 0, turnsR: 0, quakeT: 0, flash: new Array(12).fill(0), log: [] };
      const recalc = () => { R.f = flow(R.rs); R.dirty = false; return R.f; };
      const F_ = () => (R.dirty || !R.f ? recalc() : R.f);
      function startRound(n) { const Rd = ROUNDS[n]; R.round = n; R.st = 'play'; R.stT = 0; R.turnsR = 0; R.surge = null; R.surgeN = 0;
        for (let i = 0; i < 12; i++) { R.rs[i] = Rd.start[i]; R.cnt[i] = Rd.start[i]; R.ang[i] = Rd.start[i] * PI / 2; } R.dirty = true;
        if (Rd.surge) R.surge = { st: 'wait', t: 2.4, D: 0 };
        X.banner(`ROUND ${n} · ${Rd.name}`, Rd.sub, PORTS[Rd.target].hi, 3.4, true, true); note(220 * Math.pow(1.122, n), 0.6, 'triangle', 0.06); }
      function turnValve(i) { if (R.st !== 'play' || S.phase !== 'puzzle') return false; const jam = ROUNDS[R.round].jam || {}, p = jpos(i);
        if (jam[i] != null) { R.flash[i] = 1; X.text(p.x, p.y - 1.4, 'Seized!', RED, 13); note(98, 0.25, 'square', 0.05, 70); try { X.shake(2, 0.15); } catch (e) {} return false; }
        R.rs[i] = (R.rs[i] + 1) & 3; R.cnt[i]++; R.turns++; R.turnsR++; R.dirty = true; R.flash[i] = 0.6; note(330, 0.12, 'square', 0.03, 220); note(110, 0.2, 'sine', 0.08);
        const f = recalc(); if (goalMet(R.round, f)) succeed(); return true; }
      function succeed() { R.st = 'fill'; R.stT = 0; R.surge = null; const Rd = ROUNDS[R.round], P = PORTS[Rd.target]; R.log.push({ round: R.round, turns: R.turnsR, best: Rd.best });
        X.text(P.x, P.y - 1.8, `${P.name} flowing!`, P.hi, 15); sfx('fanfare'); [523, 659, 784].forEach((f, k) => note(f, 0.5, 'sine', 0.06, null, k * 0.1)); }
      function quake() { R.st = 'quake'; R.stT = 0; R.quakeT = 0; try { X.shake(10, CFG.quake * 0.8); } catch (e) {} note(55, 2.4, 'sine', 0.3, 41); note(82, 2.0, 'sine', 0.12, 61, 0.3);
        X.banner(R.round < 3 ? 'THE LAKE HEAVES' : 'THE GOLD SLUICE FLOWS', R.round < 3 ? 'Something vast swims beneath the deck' : 'The floodgate rises', R.round < 3 ? TEAL_HI : GOLD_HI, 2.4, true, true); }
      // the surges: a snapshot of the wet network (its pipes as lines, each end's distance from the reservoir along the water)
      function snapshot() { const f = F_(), nodes = new Map(), pipes = []; if (!f.wet.size) return null;
        const node = k => { if (!nodes.has(k)) nodes.set(k, { d: Infinity, adj: [] }); return nodes.get(k); };
        const add = (a, b, pts) => { let L = 0; const cum = [0]; for (let k = 1; k < pts.length; k++) { L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); cum.push(L); } const P = { a, b, pts, cum, L }; pipes.push(P); node(a).adj.push([b, L]); node(b).adj.push([a, L]); return P; };
        const jp = i => { const p = jpos(i); return [p.x, p.y]; };
        add('src', 'J' + SRC_I, [[RESV.x, RESV.y - 0.5], jp(SRC_I)]);
        for (const [i, j] of f.pipes) add('J' + i, 'J' + j, [jp(i), jp(j)]);
        for (const k of PK) if (f.ports[k]) { const P = PORTS[k]; add('J' + (P.r * CN + P.c), 'P' + k, P.pts); }
        node('src').d = 0; const q = ['src']; while (q.length) { let bi = 0; for (let k = 1; k < q.length; k++) if (nodes.get(q[k]).d < nodes.get(q[bi]).d) bi = k; const u = q.splice(bi, 1)[0], nu = nodes.get(u);
          for (const [v, L] of nu.adj) { const nv = nodes.get(v); if (nu.d + L < nv.d) { nv.d = nu.d + L; q.push(v); } } }
        let maxD = 0; for (const P of pipes) { P.da = nodes.get(P.a).d; P.db = nodes.get(P.b).d; maxD = Math.max(maxD, P.da, P.db); }
        const leaks = f.leaks.map(L => { const p = jpos(L.i), dx = DV[L.d][0], dy = DV[L.d][1]; return { x: p.x + dx * 0.55, y: p.y + dy * 0.55, a: DANG[L.d], d0: nodes.get('J' + L.i).d + 0.55 }; });
        for (const L of leaks) maxD = Math.max(maxD, L.d0 + 4);
        return { pipes, leaks, maxD }; }
      // where along a pipe a point is: its arc length s and its distance off the line
      function onPipe(P, x, y) { let best = 1e9, bs = 0; for (let k = 1; k < P.pts.length; k++) { const a = P.pts[k - 1], b = P.pts[k], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, u = cl(((x - a[0]) * dx + (y - a[1]) * dy) / L2), qx = a[0] + dx * u, qy = a[1] + dy * u, d = Math.hypot(x - qx, y - qy); if (d < best) { best = d; bs = P.cum[k - 1] + Math.sqrt(L2) * u; } } return { d: best, s: bs }; }
      const pointAt = (P, s) => { for (let k = 1; k < P.pts.length; k++) if (s <= P.cum[k] || k === P.pts.length - 1) { const a = P.pts[k - 1], b = P.pts[k], u = cl((s - P.cum[k - 1]) / ((P.cum[k] - P.cum[k - 1]) || 1)); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; } return P.pts[0]; };
      function surgeTick(dt) { const U = R.surge; if (!U) return; const Rd = ROUNDS[R.round];
        if (U.st === 'wait') { U.t -= dt; if (U.t <= 0) { U.net = snapshot(); if (!U.net) { U.t = 1; return; } U.st = 'tell'; U.t = CFG.tell; U.hit = false; U.spray = false; R.surgeN++; note(147, CFG.tell, 'sawtooth', 0.04, 294); if (R.surgeN === 1) X.text(RESV.x, RESV.y - 2.2, 'Surge coming: off the pipes!', WATER_HI, 14); } return; }
        if (U.st === 'tell') { U.t -= dt; if (U.t <= 0) { U.st = 'run'; U.D = 0; sfx('whoosh'); try { X.shake(3, 0.3); } catch (e) {} } return; }
        U.D += CFG.speed * dt; const net = U.net, D = U.D;
        if (!U.hit && !me.dead) for (const P of net.pipes) { const o = onPipe(P, me.x, me.y); if (o.d > CFG.pipeR) continue; const pd = Math.min(P.da + o.s, P.db + P.L - o.s); if (Math.abs(pd - D) < CFG.front) { if (X.hurtPet(X.ST().hp * CFG.surgeK, null, { el: 'water' })) { U.hit = true; R.hits.surge++; X.text(me.x, me.y - 1.2, 'Surge!', WATER_HI, 13); } break; } }
        if (!U.spray && !me.dead) for (const L of net.leaks) { if (D < L.d0 || D > L.d0 + 4) continue; const dx = me.x - L.x, dy = me.y - L.y, d = Math.hypot(dx, dy); if (d > CFG.sprayL + (me.r || 0.3) * 0.5) continue; let da = Math.atan2(dy, dx) - L.a; while (da > PI) da -= TAU; while (da < -PI) da += TAU; if (Math.abs(da) < CFG.sprayA || d < 0.5) { if (X.hurtPet(X.ST().hp * CFG.sprayK, null, { el: 'water' })) { U.spray = true; R.hits.spray++; X.text(me.x, me.y - 1.2, 'Leak!', WATER_HI, 12); } break; } }
        if (D > net.maxD + 1) { U.st = 'wait'; U.t = Rd.surge; U.net = null; } }

      // the valves: objects the pet turns (a quarter clockwise each 0.75 s it stays beside one)
      const valves = []; for (let i = 0; i < 12; i++) { const p = jpos(i); valves.push(H.obj({ x: p.x, y: p.y, kind: 'aqvalve', r: 1.1, h: 1.7, label: '', i, use(o) { turnValve(o.i); o.used = false; }, draw(c, Xs, Ys, T, o) { drawValve(c, o.i, Xs, Ys, T); } })); }
      ['teal', 'violet'].forEach(k => H.obj({ x: PORTS[k].x, y: PORTS[k].y, kind: 'aqtank', r: 0.1, h: 2.6, label: '', k, draw(c, Xs, Ys, T, o) { drawTank(c, o.k, Xs, Ys, T); } }));
      H.obj({ x: RESV.x, y: RESV.y, kind: 'aqres', r: 0.1, label: '', draw(c, Xs, Ys, T) { drawReservoir(c, Xs, Ys, T); } });
      H.obj({ x: GATE.x, y: GATE.y, dy: 0.3, kind: 'aqgate', r: 0.1, label: '', draw(c, Xs, Ys, T) { drawGate(c, Xs, Ys, T); } });

      /* ---- the floodgate, the seal, the boss ---- */
      const doorSet = open => { for (const [x, y] of DOOR) X.setTile(x, y, open ? T_FLOOR : T_SOLID); S.passable = open; try { X.retile(); } catch (e) {} };
      function setCk() { try { const r = RS(); r.gck = r.gck || {}; if (!r.gck.yuggoth) { r.gck.yuggoth = 1; if (typeof saveSoon === 'function') saveSoon(); } X.text(GATE.x, GATE.y + 2.2, 'Checkpoint', GOLD_HI, 14); } catch (e) {} }
      function startOpen() { if (S.phase !== 'puzzle') return; S.phase = 'opening'; S.openT = 0; R.st = 'done'; R.surge = null; if (X.prepTiles) X.prepTiles(DOOR.map(([x, y]) => [x, y, T_FLOOR])); X.flash(0.2, '#E8FFF8'); note(131, 4, 'sine', 0.18); note(196, 4, 'sine', 0.1, null, 0.5); setCk(); try { const B = AB(); if (B && typeof B.warm === 'function') B.warm(); } catch (e) {} }
      function opened() { S.phase = 'open'; X.banner('THE FLOODGATE IS OPEN', 'Beyond it, on the lake, the World Serpent waits · enter when ready', GOLD_HI, 3.2, true, true); }
      function seal() { if (S.phase !== 'open') return; S.phase = 'sealing'; S.sealT = 0; if (X.prepTiles) X.prepTiles(SEALT.map(([x, y]) => [x, y, T_SOLID])); sfx('whoosh'); }
      const arenaA = () => ({ cx: BA.x, cy: BA.y, r: BR, door: { x: GATE.x, y: 22.5 }, entry: { x: me.x, y: me.y }, checkpoint: !!S.fromCk,
        inside: (x, y) => Math.hypot(x - BA.x, y - BA.y) < BR - 0.3 && y < 22.9, solid: () => false, light: () => {} });
      function sealed() { if (me.y > 22.4) me.y = 22.4; for (const [x, y] of SEALT) X.setTile(x, y, T_SOLID); try { X.retile(); } catch (e) {} S.passable = false; try { X.shake(9, 0.5); } catch (e) {} note(98, 2.4, 'sine', 0.3); note(49, 2.8, 'sine', 0.2);
        const B = AB(); if (B && typeof B.begin === 'function') { S.phase = 'boss'; try { B.begin(X, H, self, arenaA()); } catch (e) { if (typeof console !== 'undefined') console.error(e); win(); } }
        else win(); }
      function win() { if (self.done) return; self.done = true; S.phase = 'won'; X.banner('AQUARIUS WAKES', 'The water-bearer answers', TEAL_HI, 2.8, true, true); X.flash(0.4, '#FFFFFF'); sfx('fanfare'); X.after(2.4, () => X.winStage()); }

      /* ---- the checkpoint: every tank full, the floodgate up, the pet on the deck before it ---- */
      if (ckOn()) { S.fromCk = true; R.round = 3; R.st = 'done'; R.tank.teal = R.tank.violet = R.tank.gold = 1; S.phase = 'open'; S.open = 1; doorSet(true); me.x = CKPT.x; me.y = CKPT.y;
        const s = solveFrom(ROUNDS[3].start, 3), rs = s.rs || ROUNDS[3].start; for (let i = 0; i < 12; i++) { R.rs[i] = rs[i]; R.cnt[i] = rs[i]; R.ang[i] = rs[i] * PI / 2; } R.dirty = true;
        X.after(0.6, () => X.banner('CHECKPOINT', 'The floodgate stands open · Jörmungandr waits beyond it', GOLD_HI, 3.0, true, true)); }
      else X.after(0.9, () => { if (R.st === 'intro') { X.banner('THE SERPENT SLUICE', 'Turn the valves · route the water to each tank', TEAL_HI, 3.0, true, true); X.after(3.2, () => { if (R.st === 'intro') startRound(1); }); } });

      /* ---- the turn ---- */
      function update(dt) { S.t += dt; R.stT += dt;
        for (let i = 0; i < 12; i++) { const to = R.cnt[i] * PI / 2; R.ang[i] += (to - R.ang[i]) * Math.min(1, dt * 12); R.flash[i] = Math.max(0, R.flash[i] - dt * 2); }
        for (const o of valves) o.busy = !(R.st === 'play' && S.phase === 'puzzle');
        if (S.phase === 'puzzle') {
          if (R.st === 'play') surgeTick(dt);
          else if (R.st === 'fill') { const P = ROUNDS[R.round].target; R.tank[P] = cl(R.stT / CFG.fill); if (R.stT >= CFG.fill) quake(); }
          else if (R.st === 'quake') { R.quakeT += dt; if (R.stT >= CFG.quake) { if (R.round < 3) startRound(R.round + 1); else startOpen(); } } }
        if (S.phase === 'opening') { S.openT += dt; S.open = ss(0.6, CFG.open - 0.6, S.openT); if (S.open > 0.7 && !S.passable) doorSet(true); if (S.openT > 1.0 && S.openT - dt <= 1.0) { try { X.shake(6, 2.4); } catch (e) {} note(65, 3, 'sine', 0.22); } if (S.openT >= CFG.open) opened(); }
        if (S.phase === 'open') { if (me.y < 22.2 && me.x > 16.6 && me.x < 20.4 && !me.dead) seal(); }
        if (S.phase === 'sealing') { S.sealT += dt; S.open = 1 - ss(0, CFG.seal, S.sealT); if (me.y > 22.6) me.y = 22.6; if (S.sealT >= CFG.seal) sealed(); }
        if (E.update) { try { E.update(dt); } catch (e) {} }
        if (S.phase === 'boss') { const B = AB(); if (B && typeof B.update === 'function') { try { B.update(dt); } catch (e) { if (typeof console !== 'undefined') console.error(e); } } } }

      /* ---- drawing ---- */
      const T_ = () => X.Tz(), sx = x => X.sx(x), sy = y => X.sy(y);
      const onScr = (x, y, r) => { const T = T_(), Xs = sx(x), Ys = sy(y); return Xs > -r * T && Xs < X.W() + r * T && Ys > -r * T && Ys < X.H() + r * T; };
      // a conduit on the floor between two points: the recessed channel, its rims, and its water when wet (a flow running along it)
      function conduit(c, x0, y0, x1, y1, T, wet, rim) { const X0 = sx(x0), Y0 = sy(y0), X1 = sx(x1), Y1 = sy(y1), w = T * 0.34;
        c.save(); c.lineCap = 'round'; c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = w + T * 0.16; c.beginPath(); c.moveTo(X0, Y0 + T * 0.04); c.lineTo(X1, Y1 + T * 0.04); c.stroke();
        c.strokeStyle = rim || STEEL; c.lineWidth = w + T * 0.1; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X1, Y1); c.stroke();
        c.strokeStyle = STEEL_D; c.lineWidth = w; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X1, Y1); c.stroke();
        if (wet > 0) { c.globalAlpha = cl(wet); c.strokeStyle = WATER; c.lineWidth = w * 0.72; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X1, Y1); c.stroke();
          c.globalCompositeOperation = 'lighter'; c.strokeStyle = hexA(WATER_HI, 0.55); c.lineWidth = w * 0.3; c.setLineDash([T * 0.3, T * 0.5]); c.lineDashOffset = -S.t * T * 2.2; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X1, Y1); c.stroke(); c.setLineDash([]); }
        c.restore(); }
      function drawGroundAll(c) { const T = T_(), t = S.t, f = F_(), pipes = new Set(f.pipes.map(([i, j]) => Math.min(i, j) + ':' + Math.max(i, j))), done = S.phase !== 'puzzle' || R.st === 'done';
        // the grid's conduits (each between two junctions), the ports' pipes, the reservoir's inlet
        for (let r = 0; r < RN; r++) for (let cc = 0; cc < CN; cc++) { const i = r * CN + cc;
          if (cc + 1 < CN) conduit(c, JX[cc] + 0.5, JY[r], JX[cc + 1] - 0.5, JY[r], T, pipes.has(i + ':' + (i + 1)) ? 1 : 0);
          if (r + 1 < RN) conduit(c, JX[cc], JY[r] + 0.5, JX[cc], JY[r + 1] - 0.5, T, pipes.has(i + ':' + (i + CN)) ? 1 : 0); }
        conduit(c, RESV.x, RESV.y - 0.6, JX[SRC.c], JY[SRC.r] + 0.5, T, 1, '#2E6A70');
        for (const k of PK) { const P = PORTS[k], wet = f.ports[k] || (done && k === 'gold') ? 1 : 0; for (let q = 1; q < P.pts.length; q++) { const a = P.pts[q - 1], b = P.pts[q], a0 = q === 1 ? 0.5 : 0, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; conduit(c, a[0] + dx / L * a0, a[1] + dy / L * a0, b[0], b[1], T, wet, P.col); } }
        // the target's pipe end pulses with its colour (where the water must go)
        if (R.st === 'play') { const P = PORTS[ROUNDS[R.round].target], a = P.pts[P.pts.length - 1]; glowAt(c, sx(a[0]), sy(a[1]), T * (0.9 + 0.15 * Math.sin(t * 4)), P.col, 0.45); }
        // leaks: a steady drip from every wet open end that meets nothing (a spray cone while a surge passes)
        const U = R.surge, net = U && U.st === 'run' ? U.net : null;
        for (const L of f.leaks) { const p = jpos(L.i), dx = DV[L.d][0], dy = DV[L.d][1], ox = p.x + dx * 0.55, oy = p.y + dy * 0.55, X0 = sx(ox), Y0 = sy(oy);
          let spray = 0; if (net) { const nl = net.leaks.find(q => Math.abs(q.x - ox) < 0.01 && Math.abs(q.y - oy) < 0.01); if (nl) spray = U.D >= nl.d0 && U.D <= nl.d0 + 4 ? 1 : 0; }
          c.save(); c.globalCompositeOperation = 'lighter';
          if (spray) { const a = DANG[L.d]; c.fillStyle = hexA(WATER_HI, 0.35); c.beginPath(); c.moveTo(X0, Y0); c.arc(X0, Y0, CFG.sprayL * T, a - CFG.sprayA, a + CFG.sprayA); c.closePath(); c.fill(); for (let k = 0; k < 10; k++) { const aa = a + (Math.sin(k * 12.9 + t * 7) * CFG.sprayA), rr = ((t * 3 + k * 0.37) % 1) * CFG.sprayL * T; c.fillStyle = hexA(WHITE, 0.7); c.beginPath(); c.arc(X0 + Math.cos(aa) * rr, Y0 + Math.sin(aa) * rr, T * 0.06, 0, TAU); c.fill(); } }
          else { for (let k = 0; k < 3; k++) { const u = (t * 1.4 + k / 3) % 1; c.fillStyle = hexA(WATER_HI, 0.6 * (1 - u)); c.beginPath(); c.arc(X0 + dx * u * T * 0.6, Y0 + dy * u * T * 0.6 + u * T * 0.1, T * 0.06, 0, TAU); c.fill(); } }
          c.restore(); glowAt(c, X0, Y0, T * (spray ? 0.9 : 0.4), WATER, spray ? 0.5 : 0.25); }
        // a surge: the reservoir's tell (the whole wet network glows), then a white front running out along the wet pipes
        if (U && U.st === 'tell' && U.net) { const u = 1 - U.t / CFG.tell; glowAt(c, sx(RESV.x), sy(RESV.y - 0.4), T * (1.2 + 1.4 * u), WATER_HI, 0.35 + 0.5 * Math.abs(Math.sin(u * PI * 3)));
          c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25 + 0.35 * u; c.strokeStyle = WATER_HI; c.lineWidth = T * (0.5 + 0.6 * CFG.pipeR); c.lineCap = 'round'; for (const P of U.net.pipes) { c.beginPath(); c.moveTo(sx(P.pts[0][0]), sy(P.pts[0][1])); for (let k = 1; k < P.pts.length; k++) c.lineTo(sx(P.pts[k][0]), sy(P.pts[k][1])); c.stroke(); } c.restore(); }
        if (net) { const D = U.D; for (const P of net.pipes) {
            for (const s of [D - P.da, P.L - (D - P.db)]) { if (!(s >= 0 && s <= P.L)) continue; const pd = Math.min(P.da + s, P.db + P.L - s); if (Math.abs(pd - D) > 0.05) continue; const q = pointAt(P, s), X0 = sx(q[0]), Y0 = sy(q[1]); glowAt(c, X0, Y0, T * 1.1, WATER_HI, 0.9); c.save(); c.fillStyle = WHITE; c.beginPath(); c.ellipse(X0, Y0, T * CFG.pipeR, T * CFG.pipeR * 0.7, 0, 0, TAU); c.fill(); c.restore(); }
            const s1 = clamp(D - P.da, 0, P.L), s2 = clamp(D - 2.5 - P.da, 0, P.L); if (s1 > s2) { const a = pointAt(P, s2), b = pointAt(P, s1); c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = hexA(WATER_HI, 0.5); c.lineWidth = T * 0.26; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx(a[0]), sy(a[1])); c.lineTo(sx(b[0]), sy(b[1])); c.stroke(); c.restore(); } } }
        glowAt(c, sx(RESV.x), sy(RESV.y - 0.3), T * 1.6, WATER, 0.35 + 0.1 * Math.sin(t * 2));
        if (R.st === 'quake') serpentShadow(c, T, R.quakeT);
      }
      // a dark shape swimming under the lake between the deck and the platform (the quake between rounds), ripples over its head
      function serpentShadow(c, T, q) { const u = q / CFG.quake, hx = lerp(-6, 44, u), n = 18, yo = R.round === 2 ? 0.6 : 0; c.save();
        for (let k = n - 1; k >= 0; k--) { const x = hx - k * 1.1, y = 24.6 + yo + 1.3 * Math.sin(x * 0.45 - q * 3.4), r = (k === 0 ? 1.15 : 1.0 - k / n * 0.55) * T, al = 0.42 * Math.min(1, u * 6) * Math.min(1, (1 - u) * 6);
          c.globalAlpha = al; c.fillStyle = '#021014'; c.beginPath(); c.ellipse(sx(x), sy(y), r * 1.2, r * 0.62, 0, 0, TAU); c.fill(); }
        c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { const rr = ((q * 1.6 + k / 3) % 1), y = 24.6 + yo + 1.3 * Math.sin(hx * 0.45 - q * 3.4); c.globalAlpha = 0.35 * (1 - rr); c.strokeStyle = TEAL_HI; c.lineWidth = 2; c.beginPath(); c.ellipse(sx(hx), sy(y), T * (0.8 + rr * 2.4), T * (0.4 + rr * 1.2), 0, 0, TAU); c.stroke(); }
        c.restore(); }
      function drawValve(c, i, Xs, Ys, T) { const p = jpos(i); if (!onScr(p.x, p.y, 3)) return; const f = F_(), wet = f.wet.has(i), jam = S.phase === 'puzzle' && R.round > 0 && ROUNDS[R.round].jam[i] != null, m0 = BASE[typeOf(i)], a0 = R.ang[i], t = S.t;
        c.save();
        // the pad: a square steel plinth sunk in the deck
        c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(Xs, Ys + T * 0.08, T * 0.62, T * 0.4, 0, 0, TAU); c.fill();
        c.fillStyle = STEEL_D; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.rect(Xs - T * 0.5, Ys - T * 0.5, T, T); c.fill(); c.stroke();
        // the turning stubs (the openings): thick pipes from the hub to the tile's edges, water in them when wet
        for (const d of DIRS) { if (!(m0 & d)) continue; const a = DANG[d] + a0, ex = Xs + Math.cos(a) * T * 0.5, ey = Ys + Math.sin(a) * T * 0.5;
          c.lineCap = 'butt'; c.strokeStyle = INK; c.lineWidth = T * 0.46; c.beginPath(); c.moveTo(Xs, Ys); c.lineTo(ex, ey); c.stroke();
          c.strokeStyle = STEEL_HI; c.lineWidth = T * 0.38; c.beginPath(); c.moveTo(Xs, Ys); c.lineTo(ex, ey); c.stroke();
          c.strokeStyle = wet ? WATER : '#22323A'; c.lineWidth = T * 0.24; c.beginPath(); c.moveTo(Xs, Ys); c.lineTo(ex, ey); c.stroke(); }
        if (wet) glowAt(c, Xs, Ys, T * 0.9, WATER, 0.35);
        // the hub: a raised drum with a turning wheel on top
        const hh = T * 0.42; c.fillStyle = STEEL; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.ellipse(Xs, Ys, T * 0.3, T * 0.2, 0, 0, PI); c.lineTo(Xs - T * 0.3, Ys - hh); c.ellipse(Xs, Ys - hh, T * 0.3, T * 0.2, 0, PI, 0, true); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = jam ? '#5A2A26' : '#2A3C44'; c.beginPath(); c.ellipse(Xs, Ys - hh, T * 0.3, T * 0.2, 0, 0, TAU); c.fill(); c.stroke();
        c.strokeStyle = jam ? RED : wet ? TEAL_HI : '#C8D8DE'; c.lineWidth = Math.max(1.5, T * 0.05); c.beginPath(); c.ellipse(Xs, Ys - hh, T * 0.24, T * 0.16, 0, 0, TAU); c.stroke();
        for (let k = 0; k < 4; k++) { const a = a0 + k * PI / 2 + PI / 4; c.beginPath(); c.moveTo(Xs, Ys - hh); c.lineTo(Xs + Math.cos(a) * T * 0.24, Ys - hh + Math.sin(a) * T * 0.16); c.stroke(); }
        // the arrow: which way it turns (clockwise)
        if (!jam && R.st === 'play') { c.globalAlpha = 0.55; c.strokeStyle = WHITE; c.lineWidth = 1.5; c.beginPath(); c.ellipse(Xs, Ys - hh, T * 0.38, T * 0.26, 0, -PI * 0.9, -PI * 0.3); c.stroke(); const ea = -PI * 0.3, ax = Xs + Math.cos(ea) * T * 0.38, ay = Ys - hh + Math.sin(ea) * T * 0.26; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax - T * 0.1, ay - T * 0.06); c.lineTo(ax - T * 0.02, ay + T * 0.1); c.closePath(); c.fillStyle = WHITE; c.fill(); c.globalAlpha = 1; }
        if (jam) { c.globalAlpha = 0.55 + 0.35 * Math.abs(Math.sin(t * 3)); c.strokeStyle = RED; c.lineWidth = 2.5; c.setLineDash([5, 4]); c.beginPath(); c.ellipse(Xs, Ys, T * 0.7, T * 0.48, 0, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
          c.strokeStyle = '#8A9AA0'; c.lineWidth = 2; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(Xs - T * 0.32, Ys - hh + s * T * 0.06); c.lineTo(Xs + T * 0.32, Ys - hh - s * T * 0.06); c.stroke(); } }
        c.restore();
        if (R.flash[i] > 0) glowAt(c, Xs, Ys - hh, T * (0.6 + R.flash[i] * 0.6), jam ? RED : WHITE, R.flash[i] * 0.7); }
      function drawTank(c, k, Xs, Ys, T) { const P = PORTS[k], lv = R.tank[k], t = S.t, w = T * 0.62, h = T * 2.1, target = R.st === 'play' && ROUNDS[R.round].target === k; c.save();
        c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(Xs, Ys + T * 0.1, w * 1.25, w * 0.5, 0, 0, TAU); c.fill();
        c.fillStyle = STEEL_D; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.ellipse(Xs, Ys, w * 1.1, w * 0.45, 0, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = 'rgba(40,70,80,.55)'; c.fillRect(Xs - w, Ys - h, w * 2, h);
        if (lv > 0) { const lh = h * lv * (1 + 0.02 * Math.sin(t * 5)); const gr = c.createLinearGradient(0, Ys - lh, 0, Ys); gr.addColorStop(0, P.hi); gr.addColorStop(1, P.col); c.fillStyle = gr; c.fillRect(Xs - w * 0.92, Ys - lh, w * 1.84, lh); }
        c.strokeStyle = 'rgba(220,250,255,.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(Xs - w * 0.6, Ys - h * 0.9); c.lineTo(Xs - w * 0.6, Ys - h * 0.15); c.stroke();
        c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(Xs - w, Ys - h, w * 2, h);
        c.fillStyle = STEEL; c.beginPath(); c.ellipse(Xs, Ys - h, w * 1.05, w * 0.42, 0, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = P.col; for (const s of [-1, 1]) c.fillRect(Xs + s * w - T * 0.05, Ys - h * 0.62, T * 0.1, h * 0.2);
        c.font = `800 ${Math.round(T * 0.26)}px ${arcFont}`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; c.fillStyle = lv >= 1 ? WHITE : P.hi; const s = lv >= 1 ? 'FULL' : P.name.toUpperCase(); c.strokeText(s, Xs, Ys - h - T * 0.55); c.fillText(s, Xs, Ys - h - T * 0.55);
        c.restore();
        if (lv > 0) glowAt(c, Xs, Ys - h * lv * 0.5, T * (1.2 + lv), P.col, 0.45 * lv);
        if (target) glowAt(c, Xs, Ys - h * 0.5, T * 1.9, P.col, 0.3 + 0.15 * Math.sin(t * 4)); }
      function drawReservoir(c, Xs, Ys, T) { const t = S.t, w = T * 1.2, h = T * 1.4; c.save();
        c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(Xs, Ys + T * 0.15, w * 1.2, w * 0.45, 0, 0, TAU); c.fill();
        c.fillStyle = STEEL_D; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.ellipse(Xs, Ys, w, w * 0.42, 0, 0, PI); c.lineTo(Xs - w, Ys - h); c.ellipse(Xs, Ys - h, w, w * 0.42, 0, PI, 0, true); c.closePath(); c.fill(); c.stroke();
        const pulse = R.surge && R.surge.st === 'tell' ? 1 - R.surge.t / CFG.tell : 0; c.fillStyle = WATER; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(Xs, Ys - h, w * 0.86, w * 0.34, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
        c.strokeStyle = hexA(WATER_HI, 0.8); c.lineWidth = 2; for (let k = 0; k < 2; k++) { const u = (t * 0.6 + k / 2) % 1; c.beginPath(); c.ellipse(Xs, Ys - h, w * 0.86 * u, w * 0.34 * u, 0, 0, TAU); c.stroke(); }
        c.strokeStyle = STEEL_HI; c.lineWidth = 3; for (const k of [0.3, 0.7]) { c.beginPath(); c.moveTo(Xs - w, Ys - h * k); c.lineTo(Xs + w, Ys - h * k); c.stroke(); }
        c.restore(); glowAt(c, Xs, Ys - h, T * (1.4 + pulse * 1.6), WATER_HI, 0.3 + pulse * 0.6); }
      // the floodgate between its two posts: a grated steel leaf that lifts as it opens (the gold lock on the east post)
      function drawGate(c, Xs, Ys, T) { const t = S.t, open = S.open || 0, lx = sx(16.5), rx = sx(20.5), hp = T * 3.0, gy = Ys + T * 0.45; c.save();
        for (const px of [lx, rx]) { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(px, gy, T * 0.6, T * 0.25, 0, 0, TAU); c.fill(); c.fillStyle = STEEL; c.strokeStyle = INK; c.lineWidth = 2; c.fillRect(px - T * 0.38, gy - hp, T * 0.76, hp); c.strokeRect(px - T * 0.38, gy - hp, T * 0.76, hp);
          c.fillStyle = STEEL_D; c.fillRect(px - T * 0.22, gy - hp + T * 0.3, T * 0.44, hp - T * 0.6); c.fillStyle = TEAL; c.globalAlpha = 0.6 + 0.3 * Math.sin(t * 2 + px); c.fillRect(px - T * 0.06, gy - hp + T * 0.5, T * 0.12, hp - T); c.globalAlpha = 1; }
        c.fillStyle = STEEL; c.fillRect(lx - T * 0.45, gy - hp - T * 0.35, rx - lx + T * 0.9, T * 0.4); c.strokeRect(lx - T * 0.45, gy - hp - T * 0.35, rx - lx + T * 0.9, T * 0.4);
        const lift = open * (hp - T * 0.3), top = Math.max(gy - hp, gy - hp + T * 0.1 - lift), bot = gy - lift; if (bot - top > 2) { c.fillStyle = 'rgba(20,34,40,.92)'; c.fillRect(lx + T * 0.38, top, rx - lx - T * 0.76, bot - top);
          c.strokeStyle = '#5F7A84'; c.lineWidth = 2; for (let k = 1; k < 6; k++) { const x = lerp(lx + T * 0.38, rx - T * 0.38, k / 6); c.beginPath(); c.moveTo(x, top); c.lineTo(x, bot); c.stroke(); }
          for (let y = bot - T * 0.35; y > top; y -= T * 0.5) { c.beginPath(); c.moveTo(lx + T * 0.38, y); c.lineTo(rx - T * 0.38, y); c.stroke(); } }
        const lit = R.tank.gold > 0 || S.phase !== 'puzzle', kx = rx, ky = gy - hp * 0.45; c.fillStyle = lit ? GOLD : '#5A4A2A'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(kx, ky, T * 0.3, 0, TAU); c.fill(); c.stroke(); if (!lit) { c.fillStyle = INK; c.fillRect(kx - T * 0.05, ky - T * 0.12, T * 0.1, T * 0.2); }
        c.restore();
        if (lit) glowAt(c, kx, ky, T * 1.2, GOLD, 0.6);
        if (S.phase === 'open') glowAt(c, Xs, gy - T, T * 2, TEAL, 0.2 + 0.1 * Math.sin(t * 3)); }

      const mod = { S, R, geo: { BA, BR, DOOR, GATE, START, CKPT, JX, JY, RESV, PORTS, MW, MH }, ROUNDS, CFG,
        update,
        flow: () => F_(), solver: n => solveFrom(R.rs, n || R.round), turn: i => turnValve(i), startRound, valves,
        solveRound() { if (R.st !== 'play') return false; const s = solveFrom(R.rs, R.round); if (!s.rs) return false; for (let i = 0; i < 12; i++) { const n = ((s.rs[i] - R.rs[i]) % 4 + 4) % 4; for (let k = 0; k < n && R.st === 'play'; k++) turnValve(i); } return R.st !== 'play'; },
        solve() { R.round = 3; R.st = 'done'; R.surge = null; R.tank.teal = R.tank.violet = R.tank.gold = 1; startOpen(); },
        hint() { if (S.phase === 'open') return { x: GATE.x, y: 22.0 }; if (S.phase === 'puzzle' && R.st === 'play') { const P = PORTS[ROUNDS[R.round].target], a = P.pts[P.pts.length - 1]; return { x: a[0], y: a[1] }; } return null; },
        goal() { if (S.phase === 'boss') { const B = AB(); return B && typeof B.goal === 'function' ? B.goal() : 'Face Jörmungandr on the lake'; }
          if (S.phase === 'won' || self.done) return 'Aquarius wakes'; if (S.phase === 'opening') return 'The floodgate rises…'; if (S.phase === 'open') return S.fromCk ? 'Checkpoint · walk through the floodgate' : 'Walk through the floodgate when ready'; if (S.phase === 'sealing') return 'The floodgate slams shut';
          if (R.st === 'intro') return 'The Serpent Sluice'; if (R.st === 'fill') return `${PORTS[ROUNDS[R.round].target].name} flowing!`; if (R.st === 'quake') return 'The lake heaves…';
          const Rd = ROUNDS[R.round], f = F_(), P = PORTS[Rd.target]; let s = `Serpent Sluice · Round ${R.round}/3 · feed the ${P.name} ${Rd.target === 'gold' ? 'sluice' : 'tank'}`;
          if (Rd.noLeak && f.ports.gold && f.leaks.length) s += ` · pressure low: ${f.leaks.length} leak${f.leaks.length === 1 ? '' : 's'}`; else if (R.surge && R.surge.st !== 'wait') s += ' · SURGE: off the pipes!'; return s; },
        objectives() { if (S.phase === 'boss') { const B = AB(); return B && typeof B.objectives === 'function' ? B.objectives() : []; } if (S.phase !== 'puzzle' || !R.round) return [];
          const Rd = ROUNDS[R.round], f = F_(), out = [{ t: `Round ${R.round} of 3: ${PORTS[Rd.target].name} ${Rd.target === 'gold' ? 'sluice' : 'tank'}`, p: (R.round - 1 + (R.st === 'play' ? 0 : 1)) / 3, col: PORTS[Rd.target].hi, done: R.st !== 'play' }];
          if (Rd.noLeak) out.push({ t: f.leaks.length ? `Leaks: ${f.leaks.length} (seal them all)` : 'No leaks', col: f.leaks.length ? '#FFB8A8' : TEAL_HI, done: !f.leaks.length });
          if (Object.keys(Rd.jam).length) out.push({ t: 'One valve has seized', col: '#FFB8A8' }); return out; },
        cam() { if (S.phase === 'boss') { const B = AB(); if (B && typeof B.cam === 'function') { try { const v = B.cam(); if (v) return v; } catch (e) {} } return null; }
          const port = X.W() < X.H(), zb = port ? 0.5 : 0.66;
          if (R.st === 'quake' && S.phase === 'puzzle') return { x: 18.5, y: R.round < 3 ? 30 : 27, k: 0.8, zoom: zb * 0.82 };
          if (S.phase === 'opening' || S.phase === 'sealing') return { x: GATE.x, y: 22.5, k: 0.85, zoom: zb };
          if (S.phase === 'open') return { x: GATE.x, y: 22.5, k: 0.35, zoom: zb };
          return { x: 18, y: 35.5, k: port ? 0.22 : 0.3, zoom: zb }; },
        hideHud() { const B = AB(); if (S.phase === 'boss' && B && typeof B.hideHud === 'function') return !!B.hideHud(); return false; },
        onBossDeath(m) { const B = AB(); return S.phase === 'boss' && B && typeof B.onBossDeath === 'function' ? !!B.onBossDeath(m) : false; },
        drawGround(c) { if (E.drawGround) { try { E.drawGround(c); } catch (e) {} } if (S.phase !== 'boss') drawGroundAll(c); const B = AB(); if (S.phase === 'boss' && B && typeof B.drawGround === 'function') { try { B.drawGround(c); } catch (e) {} } },
        drawOver(c) { if (E.drawOver) { try { E.drawOver(c); } catch (e) {} } const B = AB(); if (S.phase === 'boss' && B && typeof B.drawOver === 'function') { try { B.drawOver(c); } catch (e) {} } },
        leave() {}, teardown };
      function teardown() { const B = AB(); if (B && typeof B.stop === 'function') { try { B.stop(); } catch (e) {} } R.surge = null; }
      LIVE = mod; return mod;
    },
  });
  /* ---- letting go: when the dungeon game closes or a new one is made, the boss is stopped and its GPU meshes given back ---- */
  let LIVE = null;
  function release() { const m = LIVE; LIVE = null; if (m) { try { m.teardown(); } catch (e) {} } }
  try { if (typeof BEL !== 'undefined' && BEL && Array.isArray(BEL.onRelease)) BEL.onRelease.push(() => { if (LIVE) release(); }); } catch (e) {}
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__aqRel) { const c0 = GD.create; GD.__aqRel = 1; GD.create = function () { if (LIVE) release(); const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { if (LIVE) release(); return d0.apply(this, arguments); }; } return api; }; } } catch (e) {}
  if (typeof window !== 'undefined') window.AQUARIUS_GATE = { get live() { return LIVE; }, release, LAYOUT, ROUNDS, PORTS, CFG, flow, solveFrom, BA, BR, DOOR, GATE, MW, MH };
})();
