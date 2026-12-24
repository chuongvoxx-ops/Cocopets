/* ---------- 06 · Sirocca / Forktail wyvern / Wind (W4; the contract is at the top of 30g-forest-bosses.js) ----------
   Seconds, power and cooldowns come from AF_DATA.bosses[5].moves; the geometry below is the brief's table, in metres (a "3 m vortex" and a
   "4 m burst" are radii, as for 07). The body is 30g6a's living model; each sub-hit falls when its pose lands (the tail crosses the spine
   0.25 s and 0.65 s into the Split rudder, the dives are low 0.2-0.74 s and 1.2-1.74 s into the Scissor sky, she lands at 2.05 s).
     policy   Start with 1. Use 2 at its landing and 3 when pursued. Use 4 then 5 to cut off ranged play. Below 60%, swap every second
              dive for 6. Land after each pass.
     1 Shear run     a wing shadow locks in place; a dive through a 16 x 4 m lane, a skid to a stop       across the shadow
     2 Split rudder  the tail forks spread; two rear arcs to 8 m, one after the other, a gap at the spine  directly behind the tail
     3 Backdraft     the wings fold backwards; a 10 m rear cone pushes 2 m, then three wind blades         towards the beak
     4 Kite line     one feather hangs still; five blades over 80 degrees out to 15 m                      a wide outer gap
     5 Eye wall      down spirals up on both sides; two 3 m vortices orbit at 8 m for half a turn          inside the orbit
     6 Scissor sky   twin red trails draw a cross; two 18 m dives 1 s apart, a 4 m burst at the centre     a spent arm, then clear of the middle
   WHERE SHE FLIES   Both dives are measured before they are drawn: env.way walks a body of her size over the real ground, on the cast's
   floor, inside her arena and out of the camps, and the lane on the ground ends where that walk ends. She flies only what was walked, so she
   meets no wall and comes down on ground she can stand on, and the red never promises more than she can strike. */
(() => {
  const R = Math.PI / 180, PI = Math.PI, S = AF_BOSS.S, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u, ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const RUN = 14, NOSE = 1, ARM = 8, HALF = 1.3;               // the dive's own way and how far the blow reaches past her middle (14 + 2 x 1 = 16 m; 2 x 8 + 2 = 18 m)
  const GAP = 20, OUT = 95, ORBIT = 8, EYE = 3, FAN = [-40, -14, 0, 14, 40];
  /* how far she can go from a place [x, y] along a local angle, metres, and where that ends (without ground to ask, all the way) */
  const way = (c, env, from, a, m) => { const x1 = from[0] + Math.cos(c.th + a) * m * S, y1 = from[1] + Math.sin(c.th + a) * m * S, at = env && env.way ? env.way(c.b, from[0], from[1], x1, y1, 0.15) : [x1, y1]; return { d: Math.hypot(at[0] - from[0], at[1] - from[1]) / S, at }; };
  /* the same there and back again: what is a step down on the way out may be a wall on the way home, so an arm ends where she can return from */
  const both = (c, env, from, a, m) => { for (let d = m; d > 0.5; d -= 1) { const w = way(c, env, from, a, d), h = way(c, env, w.at, a + PI, w.d); if (Math.hypot(h.at[0] - from[0], h.at[1] - from[1]) < 0.12) return w; d = Math.min(d, w.d); } return { d: 0, at: from }; };
  /* measured eight times a second while she turns with the pet, and once more as the aim locks: that one she flies */
  const due = c => { const go = c.wayT == null || c.t - c.wayT > 0.12 || c.t >= c.M.w - AF_BOSS.C.COMMIT; if (go) c.wayT = c.t; return go; };
  /* to a place of the cast's own frame, a tenth of a tile at a time as it was measured. Left half a tile behind all the same, she comes down where she is */
  const fly = (c, env, x, y) => { if (c.stop) return; const b = c.b, dx = c.px(x, y) - b.x, dy = c.py(x, y) - b.y, n = Math.ceil(Math.hypot(dx, dy) / 0.1); for (let i = 0; i < n; i++) env.step(b, dx / n, dy / n); if (n && Math.hypot(c.px(x, y) - b.x, c.py(x, y) - b.y) > 0.5) c.stop = true; };
  const side = c => (c.side < 0 ? -1 : 1);
  AF_BOSS.def('sirocca', {
    r: 1.1, speed: 3.8, turn: 2.4, far: 9, leash: 13, cycle: 5,
    col: { tell: '#8FDDB0', edge: '#2E7A58', body: '#F0EEEA', bar: '#D3382E' },
    policy: [{ when: 'open', late: true, alt: [5, 0] }, { when: 'open', m: 0 }, { after: 0, m: 1 }, { when: 'contact', m: 2 }, { after: 3, m: 4 }, { when: 'far', m: 3 }],
    fallback: [3, 4, 2, 1, 0],
    moves: [
      { range: [0, 16], room: 6, tell: 'A wing shadow locks in place',
        begin(c, env) { if (c.run == null) c.run = 0; if (due(c)) c.len = Math.min(RUN, way(c, env, [c.ox, c.oy], 0, RUN).d); },
        subs: c => [{ g: 0, t0: 0, t1: c.M.a, fx: 'burst', sw: c.lane(-NOSE, 0, 0, c.len + 2 * NOSE, 4), s: () => { const x0 = Math.max(-NOSE, c.run - HALF), x1 = Math.min(c.len + NOSE, c.run + HALF); return c.lane(x0, 0, 0, x1 - x0, 4); } }],
        /* the dive (0.54 s), then the skid, talons first */
        act(c, u, dt, env) { const T = u * c.M.a, k = T < 0.54 ? 0.86 * Math.pow(T / 0.54, 1.15) : 0.86 + 0.14 * (1 - Math.pow(1 - (T - 0.54) / (c.M.a - 0.54), 2)); fly(c, env, c.len * Math.min(1, k), 0); c.run = c.loc(c.b.x, c.b.y)[0]; },
        safe: () => [[7, 4.2, 'across the shadow, out of the lane']] },
      { range: [0, 8.5], tell: 'The tail forks spread', rate: 4.2, ok: f => Math.abs(f.brg) > 1,
        /* she swings the tail at the pet, 55 degrees off its spine: whoever wants the gap has to walk to it */
        aim: c => { const w = Math.atan2(c.tgt.y - c.b.y, c.tgt.x - c.b.x); return w - side(c) * (180 - 55) * R; },
        /* the tail is wound up on the pet's side, crosses the spine and strikes the other side, then comes back and strikes this one */
        subs: c => [-1, 1].map((q, i) => { const s = side(c) * q, w = (OUT - GAP) / 2, at = o => PI - s * o * R; return { g: i, t0: [0.25, 0.65][i], t1: [0.43, 0.83][i], label: String(i + 1), fx: 'burst', sw: c.sect(0, 0, 0, 8, at((GAP + OUT) / 2), w * R), s: u => c.sect(0, 0, 0, 8, at(lerp(GAP + 15, OUT - 15, u)), 15 * R) }; }),
        safe: () => [[-4.5, 0, 'directly behind the tail']] },
      { range: [0, 9], tell: 'The wings fold backwards', rate: 4.4,
        /* she turns her back to whoever is after her */
        aim: c => Math.atan2(c.b.y - c.tgt.y, c.b.x - c.tgt.x),
        subs: c => [{ g: 0, t0: 0.05, t1: 0.35, push: ['out', 2], fx: 'burst', sw: c.sect(0, 0, 0, 10, PI, 40 * R), s: u => { const r1 = 3 + 7 * u; return c.sect(0, 0, u < 0.05 ? 0 : r1 - 3, r1, PI, 40 * R); } }].concat([0, -1, 1].map((q, i) => {
          const a = PI + q * side(c) * 26 * R, x = Math.cos(a), y = Math.sin(a), t0 = 0.55 + 0.27 * i; return { g: 1, blade: true, t0, t1: t0 + 0.27, fx: 'burst', sw: c.lane(2 * x, 2 * y, a, 8, 1.6), s: u => { const d = 2 + 5 * u; return c.lane(d * x, d * y, a, 3, 1.6); } }; })),
        safe: () => [[4, 0, 'at the beak']] },
      { range: [3, 15], tell: 'One feather hangs still',
        /* the three middle blades fly close together, the outer two wide of them: 26 degrees of open ground on either side */
        subs: c => FAN.map((d, i) => { const a = -side(c) * d * R, x = Math.cos(a), y = Math.sin(a), t0 = 0.32 * i; return { g: 0, blade: true, t0, t1: t0 + 0.32, label: String(i + 1), fx: 'burst', sw: c.lane(2 * x, 2 * y, a, 13, 1.4), s: u => { const q = 2 + 10 * u; return c.lane(q * x, q * y, a, 3, 1.4); } }; }),
        safe: () => [[11 * Math.cos(27 * R), 11 * Math.sin(27 * R), 'in a wide outer gap'], [11 * Math.cos(27 * R), -11 * Math.sin(27 * R), 'in the other']] },
      { range: [4.5, 14], tell: 'Down spirals up on both sides',
        subs: c => [{ g: 0, t0: 0, t1: c.M.a, fx: 'burst', sw: c.sect(0, 0, ORBIT - EYE, ORBIT + EYE), s: u => [1, -1].map(q => { const a = q * PI / 2 + side(c) * PI * u; return c.sect(ORBIT * Math.cos(a), ORBIT * Math.sin(a), 0, EYE); }) }],
        safe: () => [[3.2, 0, 'inside the orbit'], [-1, 3, 'inside the orbit, at her flank']] },
      { range: [3, 14], room: 8, tell: 'Twin red trails draw a cross',
        /* the cross lies over the pet (5 to 10 m ahead); each arm is as long as she can fly it */
        begin(c, env) { if (!due(c) && c.armQ === side(c)) return; const q = (c.armQ = side(c)), l = c.loc(c.tx, c.ty), C = way(c, env, [c.ox, c.oy], 0, clamp(l[0], 5, 10)); c.cx = C.d; c.arm = [PI, 0, q * PI / 2, -q * PI / 2].map(a => { const w = both(c, env, C.at, a, ARM); return Object.assign(w, { px: C.d + Math.cos(a) * w.d, py: Math.sin(a) * w.d }); }); },
        subs: c => { const q = side(c), A = c.arm, X = c.cx, L1 = A[0].d + A[1].d + 2 * NOSE, L2 = A[2].d + A[3].d + 2 * NOSE, cut = (at, L) => { const x0 = Math.max(0, at - HALF), x1 = Math.min(L, at + HALF); return [x0, Math.max(0.01, x1 - x0)]; };
          return [{ g: 0, t0: 0.2, t1: 0.74, label: '1', fx: 'burst', sw: c.lane(X - A[0].d - NOSE, 0, 0, L1, 4), s: () => { const [x, n] = cut(c.loc(c.b.x, c.b.y)[0] - (X - A[0].d - NOSE), L1); return c.lane(X - A[0].d - NOSE + x, 0, 0, n, 4); } },
            { g: 1, t0: 1.2, t1: 1.74, label: '2', fx: 'burst', sw: c.lane(X, q * (A[2].d + NOSE), -q * PI / 2, L2, 4), s: () => { const [x, n] = cut(A[2].d + NOSE - q * c.loc(c.b.x, c.b.y)[1], L2); return c.lane(X, q * (A[2].d + NOSE - x), -q * PI / 2, n, 4); } },
            { g: 2, t0: 2.2, t1: 2.4, fx: 'burst', sw: c.sect(X, 0, 0, 4) }]; },
        /* down the first arm and out at its end, round (straight across if that way is open to her, else back over the middle), down the second, home to the centre */
        act(c, u, dt, env) { const T = u * c.M.a, q = side(c), A = c.arm, X = c.cx, b = c.b, seg = (t0, t1, p0, p1, f) => { const k = (f || (v => v))(clamp((T - t0) / (t1 - t0), 0, 1)); fly(c, env, lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k)); }, a = [A[0].px, 0], z = [A[1].px, 0], s = [X, A[2].py], e = [X, A[3].py], m = [X, 0];
          if (c.over == null) { const dx = s[0] - z[0], dy = s[1] - z[1], n = Math.hypot(dx, dy); c.over = n < 0.1 || way(c, env, A[1].at, Math.atan2(dy, dx), n).d > n - 0.15; }
          if (T < 0.2) seg(0, 0.2, [0, 0], a, ease); else if (T < 0.74) seg(0.2, 0.74, a, z); else if (T < 1.2) { if (c.over) seg(0.74, 1.2, z, s, ease); else if (T < 0.97) seg(0.74, 0.97, z, m); else seg(0.97, 1.2, m, s); } else if (T < 1.74) seg(1.2, 1.74, s, e); else seg(1.74, 2.05, e, m, ease);
          b.a = c.th + q * PI * (T < 0.74 ? 0 : T < 1.2 ? 1.5 * ease((T - 0.74) / 0.46) : 1.5 + ease((T - 1.74) / 0.31)); },
        safe: c => [[c.cx + 5, 5, 'between the arms, clear of the middle'], [c.cx + 5, -5, 'the other side']] },
    ],
    roam: [3, 6, 8, 9, 10, 11, 12],      // her own seven, tried one by one (tests/_forest-boss-sirocca.js)
    fx: k => FX(k), ahead: () => { for (const n of ['feather', 'petal', 'chunk']) AF_FX.piece(n); },
    /* ---- the body: 30g6a's wyvern; without WebGL2, or while her program is being made, the plain figure over the same bones ---- */
    spawn(b) { if (typeof AF_SIROCCA !== 'undefined' && typeof setTimeout === 'function' && typeof AF_ART !== 'undefined') setTimeout(() => { try { if (!b.m.dead) AF_SIROCCA.build(); } catch (e) {} }, 50); },      // (her meshes are made when she is put in the world, not at her first picture)
    draw(c, b, V) {
      const m = b.m, p = V.pose, G = b.own.gs || (b.own.gs = { st: {} });
      G.X = V.X; G.Y = V.Y; G.T = V.T; G.x = m.x; G.y = m.y; G.a = m.a; G.t = V.t; G.k = p.k; G.ix = p.ix; G.u = p.u || 0; G.side = p.side || 1; G.hurt = 1 - clamp(m.hp / m.maxhp, 0, 1); G.flash = m.flash > 0 ? 0.5 : 0;
      m.ownShade = true; if (typeof AF_SIROCCA !== 'undefined' && AF_SIROCCA.paint(c, G)) return;
      m.ownShade = false; const A = AF_BOSS.art; c.save(); c.translate(V.X, V.Y); c.rotate(m.a); c.scale(V.T, V.T); for (const q of [-1, 1]) A.poly(c, [[0.5, q * 0.2], [0.7, q * 1.7], [-0.6, q * 1.5], [-0.7, q * 0.3]], '#F3F2EE', '#8C8C96', 0.05); A.poly(c, [[1.5, 0], [0.6, -0.35], [-0.8, -0.25], [-2.6, 0], [-0.8, 0.25], [0.6, 0.35]], '#F0EEEA', '#8E1826', 0.06); c.restore();
    },
  });

  /* ---- what her blows look like (30g9 makes the set with a stage's own kit). White wind with a mint edge, one red feather
     in each blade; every piece is drawn from the cast's live shapes ---- */
  const FX = k => {
    const { X, g, K, burst, dust, emit, mark, wave, blade, light, shapes, strew, low, calm, rnd, rs, at } = k, TAU = PI * 2, MINT = '#BFF3D2', PALE = '#EFFFF6', RED = '#D3382E', cl = (v, a, b) => (v < a ? a : v > b ? b : v);
    const T = () => X.Tz(), mote = (x, y, z, vx, vy, vz, o) => emit(K.MOTE, x, y, z, vx, vy, vz, 0, 0.7, 0.1, Object.assign({ col: rnd() < 0.5 ? MINT : PALE, drag: 0.6 }, o));
    /* a wind blade in flight: a crescent across its lane, bowed forward, a red feather at its heart, two threads behind it */
    function crescent(cx, s, a) { const t = T(), w = s.w * 0.5 * t, L = s.len * t; cx.save(); cx.translate(X.sx(s.x + Math.cos(s.a) * s.len * 0.62), X.sy(s.y + Math.sin(s.a) * s.len * 0.62)); cx.rotate(s.a); cx.lineCap = 'round';
      for (const [d, b, col, al] of [[0.62, 1.14, '#5FBF92', 0.55], [0.5, 1, MINT, 0.85], [0.26, 0.86, '#FFFFFF', 0.95]]) { cx.globalAlpha = a * al; cx.fillStyle = col; cx.beginPath(); cx.moveTo(-0.16 * L, -w * b); cx.quadraticCurveTo(0.62 * L, 0, -0.16 * L, w * b); cx.quadraticCurveTo(0.62 * L - d * w * 3.4, 0, -0.16 * L, -w * b); cx.fill(); }
      cx.globalAlpha = a; cx.fillStyle = RED; cx.beginPath(); cx.moveTo(0.16 * L, 0); cx.quadraticCurveTo(-0.05 * L, -0.24 * w, -0.3 * L, 0); cx.quadraticCurveTo(-0.05 * L, 0.24 * w, 0.16 * L, 0); cx.fill();
      cx.strokeStyle = PALE; for (const q of [-0.6, 0.6]) { cx.globalAlpha = 0.5 * a; cx.lineWidth = Math.max(1, 0.05 * t); cx.beginPath(); cx.moveTo(-0.12 * L, q * w); cx.lineTo(-0.55 * L, q * w * 0.8); cx.stroke(); } cx.restore(); }
    const flying = (c, fn) => { const ta = c.t - c.M.w; if (ta >= 0) for (const s of c.subs) if (s.blade && ta >= s.t0 && ta <= s.t1) { const u = (ta - s.t0) / (s.t1 - s.t0); fn(s.s(u), u, s); } }, blades = (cx, c) => flying(c, (s, u) => crescent(cx, s, Math.min(1, u * 6, (1 - u) * 5 + 0.3)));
    /* a vortex: rings of torn wind from a narrow foot to a wide crown, down and red barbs carried round */
    function vortex(cx, s, u) { const t = T(), x = X.sx(s.x), y = X.sy(s.y), R = s.r1 * t, w = calm() ? 0 : g.t, n = low() ? 5 : 9; cx.save(); cx.lineCap = 'round'; cx.globalAlpha = 0.5 * u; cx.fillStyle = 'rgba(20,50,44,.45)'; cx.beginPath(); cx.arc(x, y, R * 0.97, 0, TAU); cx.fill();
      for (let i = 0; i < n; i++) { const f = i / (n - 1), r = R * (0.62 + 0.38 * f), h = f * 1.3 * t, sway = Math.sin(w * 3 + f * 3) * 0.1 * t; for (const [lw, col, al] of [[0.26, '#6CC79C', 0.5], [0.1, '#FFFFFF', 0.9]]) for (const o of [0, PI]) { const a = w * (9 - 3 * f) + i * 1.3 + o; cx.globalAlpha = u * al; cx.strokeStyle = col; cx.lineWidth = Math.max(1, lw * t); cx.beginPath(); cx.ellipse(x + sway, y - h, r, r * 0.72, 0, a, a + 1.9); cx.stroke(); } }
      for (let i = 0; i < (low() ? 3 : 7); i++) { const f = ((i * 0.37 + w * 0.5) % 1), a = i * 2.2 + w * 7, r = R * (0.6 + 0.38 * f), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.72 - f * 1.5 * t; cx.save(); cx.translate(px, py); cx.rotate(a + 1.2); cx.globalAlpha = u; cx.fillStyle = i % 3 ? '#FFFFFF' : RED; cx.beginPath(); cx.moveTo(0.2 * t, 0); cx.quadraticCurveTo(0, -0.09 * t, -0.2 * t, 0); cx.quadraticCurveTo(0, 0.09 * t, 0.2 * t, 0); cx.fill(); cx.restore(); }
      cx.restore(); }
    /* the air a dive tears: threads either side of her, dust and grass thrown out, a long scrape where the talons land */
    const wake = (c, b, n) => { const m = b.m, a = m.a; if (n % 2 === 0) for (const q of [-1, 1]) { const x = m.x - Math.sin(a) * 0.9 * q, y = m.y + Math.cos(a) * 0.9 * q; dust(x, y, 2, { a: a + q * 1.9, spread: 0.4, v: 1.5 }); emit(K.SPARK, x, y, 0.3, Math.cos(a) * -5, Math.sin(a) * -5, 0, 0, 0.28, 0.08, { col: PALE, drag: 3 }); } if (n % 6 === 0) burst(K.FEATHER, m.x, m.y, 1, { z: 0.5, a: a + PI }); };
    const land = (x, y, r) => { wave(x, y, 0.3, r, 0.4, PALE, { w: 0.3 }); wave(x, y, 0.2, r * 0.7, 0.5, MINT, { w: 0.16 }); dust(x, y, 16, { v: 2 }); burst(K.LEAF, x, y, 10, { v: 1.6, up: 1.5 }); burst(K.FEATHER, x, y, 6, { v: 1.4 }); };
    return [
      { tell(c, b, u, n) { if (n % 4 === 0) { const s = shapes(c.subs[0].sw)[0], q = rnd() < 0.5 ? -1 : 1, d = rnd() * s.len, o = q * s.w * 0.5; mote(s.x + Math.cos(s.a) * d - Math.sin(s.a) * o, s.y + Math.sin(s.a) * d + Math.cos(s.a) * o, 0.1, Math.cos(s.a) * 2, Math.sin(s.a) * 2, 0.2); } },
        run(c, b, ta, n) { wake(c, b, n); if (ta > 0.54) { if (!c.fxG) c.fxG = mark('gouge', b.m.x, b.m.y, 0.4, 2.4, { len: 0, rot: c.th, v: 1 }); c.fxG.len = Math.hypot(b.m.x - c.fxG.x, b.m.y - c.fxG.y); c.fxG.t0 = g.t; } },
        end(c, b) { dust(b.m.x + Math.cos(c.th) * 1.2, b.m.y + Math.sin(c.th) * 1.2, 12, { a: c.th, spread: 0.8, v: 1.8 }); }, sub() {} },
      { tell(c, b, u, n) { if (n % 3 === 0) { const a = c.th + PI + rs(1.4), r = 1.6 + 2 * rnd(); mote(c.ox + Math.cos(a) * r, c.oy + Math.sin(a) * r, 0.2, 0, 0, 0.5, n % 2 ? { col: '#FF8A7A' } : null); } },
        sub(c, s) { c.trail = []; c.arc = s; const q = s.sw; for (const [x, y] of strew(q, 5, 0.4)) dust(x, y, 1, { a: q.a, v: 1.1, delay: 0.1 }); },
        run(c, b, ta, n, s) { const q = shapes(s)[0]; if (!q || !c.trail) return; c.trail.push(q.a); if (n % 2 === 0) for (let i = 0; i < 2; i++) { const d = q.r1 * (0.5 + 0.48 * rnd()), x = q.x + Math.cos(q.a) * d, y = q.y + Math.sin(q.a) * d; dust(x, y, 1, { v: 1.2 }); burst(K.PEB, x, y, 2, { v: 1.2 }); } },
        ground(cx, c) { const t = c.trail, ta = c.t - c.M.w; if (t && t.length > 1 && c.arc && ta < c.arc.t1 + 0.08) blade(cx, c.ox, c.oy, 4, t[0], t[t.length - 1], PALE, Math.sign(AF_BOSS.angd(t[t.length - 1], t[0])) || 1); } },
      { tell(c, b, u, n) { if (n % 2 === 0) { const a = c.th + PI + rs(0.7), r = 2 + 3 * rnd(), x = c.ox + Math.cos(a) * r, y = c.oy + Math.sin(a) * r; mote(x, y, 0.2, -Math.cos(a) * r * 0.9, -Math.sin(a) * r * 0.9, 0.2); } },      // (the air is drawn in under her wings before it is thrown)
        sub(c, s) { if (s.g === 0) { const q = s.sw; for (let i = 0; i < (low() ? 10 : 26); i++) { const a = q.a + rs(q.h * 0.95); emit(K.SPARK, q.x + Math.cos(a) * 0.8, q.y + Math.sin(a) * 0.8, 0.3, Math.cos(a) * (14 + 6 * rnd()), Math.sin(a) * (14 + 6 * rnd()), 0.3, 0, 0.36, 0.1, { col: i % 3 ? PALE : MINT, drag: 1.2 }); } for (const [x, y] of strew(q, 9, 0.3)) dust(x, y, 1, { a: q.a, spread: 0.5, v: 2 }); for (const r of [2.6, 4.6]) wave(q.x, q.y, 0.6, r, 0.34, PALE, { a0: q.a - q.h, a1: q.a + q.h, w: 0.3 }); burst(K.LEAF, q.x + Math.cos(q.a) * 2, q.y + Math.sin(q.a) * 2, 8, { a: q.a, spread: 0.7, v: 2.4 }); } },
        air: blades, run(c, b, ta, n) { if (n % 2 === 0) flying(c, s => dust(s.x, s.y, 1, { a: s.a, v: 0.8, size: 0.8 })); } },
      { air(cx, c) { const ta = c.t - c.M.w; if (ta < 0) { /* the feather that hangs still over the beak */ const u = cl(c.t / c.M.w * 2, 0, 1), t = T(), x = X.sx(c.px(2.6, 0)), y = X.sy(c.py(2.6, 0)) - 1.5 * t; light(cx, x, y, t * 0.8, MINT, 0.6 * u); cx.save(); cx.translate(x, y); cx.rotate(c.th); cx.globalAlpha = u; for (const [k2, col] of [[1.25, '#FFFFFF'], [1, RED]]) { cx.fillStyle = col; cx.beginPath(); cx.moveTo(0.5 * t * k2, 0); cx.quadraticCurveTo(0, -0.22 * t * k2, -0.5 * t * k2, 0); cx.quadraticCurveTo(0, 0.22 * t * k2, 0.5 * t * k2, 0); cx.fill(); } cx.restore(); } blades(cx, c); },
        sub(c, s) { const q = s.sw; wave(q.x, q.y, 0.2, 1.1, 0.25, PALE, { a0: q.a - 0.9, a1: q.a + 0.9, w: 0.2 }); burst(K.FEATHER, q.x, q.y, 1, { a: q.a, z: 0.4 }); }, run(c, b, ta, n) { if (n % 2 === 0) flying(c, s => dust(s.x, s.y, 1, { a: s.a, v: 0.8, size: 0.7 })); } },
      { tell(c, b, u, n) { for (const q of [1, -1]) if (n % 2 === 0) { const [cx, cy] = at(c, 0, q * 8), a = n * 0.35 + q, r = 1.3 * (1 - 0.5 * u); emit(n % 8 ? K.MOTE : K.FEATHER, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0.1 + u, -Math.sin(a) * 2, Math.cos(a) * 2, 1.4, 0, 0.8, n % 8 ? 0.11 : 0.24, { col: PALE, drag: 0.5 }); } },
        over(cx, c, s) { const ta = c.t - c.M.w, u = Math.min(1, ta * 5 + 0.2, (c.M.a - ta) * 5 + 0.2); for (const q of shapes(s).slice().sort((p, r) => p.y - r.y)) vortex(cx, q, u); },
        run(c, b, ta, n, s) { if (n % 3 === 0) for (const q of shapes(s)) { const a = rnd() * TAU; dust(q.x + Math.cos(a) * q.r1 * 0.9, q.y + Math.sin(a) * q.r1 * 0.9, 1, { a: a + PI / 2, v: 1.2 }); if (n % 12 === 0) burst(K.LEAF, q.x, q.y, 1, { up: 1.8 }); } }, sub() {}, end(c) { for (const s of c.subs[0].s(1)) land(s.x, s.y, s.r1); } },
      { ground(cx, c) { const ta = c.t - c.M.w; if (ta > 1.74) return; const t = T(), u = cl(c.t / c.M.w * 1.6, 0, 1); cx.save(); cx.lineCap = 'round'; c.subs.slice(0, 2).forEach((sb, i) => { if (ta > sb.t1) return; const s = sb.sw, f = cl(u * 1.4 - i * 0.4, 0, 1); for (const [w, col, al] of [[0.16, '#8E1826', 0.55], [0.06, '#FF6B5E', 0.95]]) { cx.globalAlpha = al; cx.strokeStyle = col; cx.lineWidth = Math.max(1, w * t); for (const o of [-0.22, 0.22]) { cx.beginPath(); for (let j = 0; j <= 14; j++) { const d = s.len * f * j / 14, q = o * Math.sin(PI * j / 14) * Math.cos(j * 0.9 + g.t * (calm() ? 0 : 3)), x = X.sx(s.x + Math.cos(s.a) * d - Math.sin(s.a) * q), y = X.sy(s.y + Math.sin(s.a) * d + Math.cos(s.a) * q); if (j) cx.lineTo(x, y); else cx.moveTo(x, y); } cx.stroke(); } } }); cx.restore(); },      // (the twin trails draw the cross, the first arm first)
        run(c, b, ta, n) { if ((ta > 0.2 && ta < 0.74) || (ta > 1.2 && ta < 1.74)) wake(c, b, n); }, sub(c, s) { if (s.g === 2) { const q = s.sw; land(q.x, q.y, q.r1); for (const [x, y] of strew(q, low() ? 5 : 10, 0.3)) dust(x, y, 2, { v: 1.4 }); mark('crack', q.x, q.y, 1.1, 2.4, { a: 0.8 }); } } },
    ];
  };
})();
