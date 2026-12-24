/* ---------- 04 · Vesperax / Orchid mantis / Light (the contract is at the top of 30g-forest-bosses.js; the model is 30g4a) ----------
   Seconds, power and cooldowns come from AF_DATA.bosses[3].moves, the moments of the blows from the model (AF_BM.DEF.vesperax.HIT, the same
   numbers below: the rules run without the model); the geometry is the brief's table, in metres.
     policy   Open with 2, then 1 if close. When chased, drop 3 and answer with 4. At 60% and below use 5 then 6. In the recovery the heart lies
              open: a stagger then lasts twice as long.
     1 Seam ripper    the right blade rises; two opposing 115 degree arcs at 6 m, 0.5 s apart               behind the first blade
     2 Needle flight  the wing cases meet in a point; 14 m by 2.5 m, a narrow petal wake 0.35 s later       sidestep, and hold
     3 Petal mines    four buds fall; four 2 m traps round the pet's last place, in the order they fell     out through the open corners
     4 Lovers' knot   two halves of a heart glow; two curved ribbons run 11 m and meet at the tip           into the heart's hollow
     5 Silk carousel  the wings turn like a windmill; two opposite threads turn 150 degrees, 3 to 12 m      run with the spin, or stay close
     6 Bloom eclipse  the heart opens; five cones close in from 14 m, then a 4 m flash at 1.4 s             a seam, then back out */
(() => {
  const R = Math.PI / 180, PI = Math.PI, S = AF_BOSS.S, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const PATH = 14, NOSE = 1.5, FLY = PATH - NOSE;      // Needle flight: the point goes 14 m, the body's middle behind it
  const CORE = 1.9, MINE = 2;                           // Petal mines: how far from the pet's last place each lies, and its radius
  const LONG = 11, WIDE = 3.4, RIB = 1.4, NQ = 28;      // Lovers' knot: length, half its greatest breadth, a ribbon's own breadth, steps along it (a piece of a ribbon begins and ends on one: it is cut from the drawn whole)
  const TH = 5, ARC = 150;                              // Silk carousel: half a thread's angle, the angle it covers
  /* half a heart: the ribbon's middle line at q 0..1, on the side sd */
  const rib = q => [0.4 + (LONG - 0.4) * q, WIDE * Math.pow(sin(PI * Math.pow(q, 0.6)), 0.8)];
  const lean = d => { let best = 0, bd = 99; for (let i = 2; i <= 40; i++) { const p = rib(i / 40), e = Math.abs(hyp(p[0], p[1]) - d); if (e < bd) { bd = e; best = Math.atan2(p[1], p[0]); } } return best; };
  /* the ribbon from q0 to q1 as one outline; the two never cross the heart's own middle line, so they meet there without lying over one another */
  function ribbon(c, sd, q0, q1) {
    const n = Math.max(1, Math.round((q1 - q0) * NQ)), A = [], B = [], M = [], ca = cos(c.lean), sa = sin(c.lean), put = (x, y) => { const v = sd * Math.max(0, y); return [x * ca - v * sa, x * sa + v * ca]; };
    for (let i = 0; i <= n; i++) { const q = q0 + (q1 - q0) * i / n, p = rib(q), a = rib(Math.max(0, q - 0.01)), b = rib(Math.min(1, q + 0.01)), l = hyp(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * RIB / 2, ny = (b[0] - a[0]) / l * RIB / 2; A.push(put(p[0] + nx, p[1] + ny)); B.push(put(p[0] - nx, p[1] - ny)); M.push(put(p[0], p[1])); }
    return c.poly(A.concat(B.reverse()), M);
  }
  const latch = c => { if (c.sd == null) c.sd = c.side; c.side = c.sd; };      // (the side is chosen once: dead ahead it would change from frame to frame)
  const pt = (x, y, a) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];

  AF_BOSS.def('vesperax', {
    r: 0.9, speed: 3.8, turn: 3.2, far: 9, leash: 13, cycle: 6, roam: true,
    col: { tell: '#FF7DB8', edge: '#8E2A66', body: '#3A3480', bar: '#F04C93' },
    policy: [{ when: 'open', m: 1 }, { after: 1, m: 0 }, { late: true, after: 4, m: 5 }, { late: true, m: 4 }, { after: 2, m: 3 }, { when: 'chased', m: 2 }, { when: 'near', after: 0, m: 2 }],      // (a pet that is still by her after the blades is chasing her too)
    fallback: [0, 3, 1, 2],      // (5 and 6 are for 60% and below)
    soft: c => !!c && c.ph === 2,
    moves: [
      { range: [0, 6], tell: 'The right blade rises',
        /* the right blade comes over from her right to just past the middle, then the left one from her left: where the first has been is spent */
        subs: c => [1, -1].map((s, g) => ({ g, t0: 0.5 * g, t1: 0.5 * g + 0.28, label: String(g + 1), sw: c.sect(0, 0, 0, 6, s * 50 * R, 57.5 * R), s: u => c.sect(0, 0, 0, 6, s * (93.5 - 87 * u) * R, 14 * R) })),
        safe: () => [[-4, 0, 'behind her']] },
      { range: [0, 14], tell: 'Wing cases meet in a point',      // (from close too: she flies through a pet that hugs her, and the brief opens with it)
        begin(c) { if (c.run == null) { c.run = c.was = 0; c.len = PATH; } },
        subs: c => [{ g: 0, t0: 0, t1: 0.35, sw: c.lane(0, 0, 0, PATH, 2.5), s: () => { const x = Math.max(0, c.was - NOSE); return c.lane(x, 0, 0, Math.min(c.len, c.run + NOSE) - x, 2.5); } },
          { g: 1, t0: 0.35, t1: c.M.a, sw: c.lane(0, 0, 0, PATH, 1.2), s: u => { const x = c.len * Math.max(0, 1.3 * u - 0.4); return c.lane(x, 0, 0, c.len * Math.min(1, 1.3 * u + 0.05) - x, 1.2); } }],
        /* the flight is the body's own: a wall, a ledge or the arena's edge stops it there, and nothing strikes (or is drawn) beyond the place */
        act(c, u, dt, env) {
          c.was = c.run; if (c.stop) return; const b = c.b, ca = cos(c.th), sa = sin(c.th), x0 = b.x, y0 = b.y; let left = (FLY * Math.min(1, u * c.M.a / 0.33) - c.run) * S; if (left <= 0) return;
          while (left > 1e-6 && !c.stop) { const d = Math.min(0.15, left); left -= d; if (env.step(b, ca * d, sa * d)) c.stop = true; }
          c.run += Math.max(0, ((b.x - x0) * ca + (b.y - y0) * sa) / S);
          if (c.stop) { c.len = Math.min(PATH, c.run + NOSE); c.subs[0].sw = c.lane(0, 0, 0, c.len, 2.5); c.subs[1].sw = c.lane(0, 0, 0, c.len, 1.2); } },
        safe: () => [[7, 3, 'a sidestep out of the path, and stay there']] },
      { range: [0, 12], tell: 'Four pink buds fall',
        /* round the place where the pet stood when the aim locked: behind it, at one side, before it, at the other. A bud that would lie on no ground is drawn in towards the pet */
        begin(c) { latch(c); const l = c.loc(c.tx, c.ty); c.mx = l[0]; c.my = l[1]; c.mines = [0, 1, 2, 3].map(i => { const a = i * 90 * R * c.sd; let k = 1; while (k > 0 && !c.stand(c.mx + CORE * k * cos(a), c.my + CORE * k * sin(a))) k -= 0.25; k = Math.max(0, k); return [c.mx + CORE * k * cos(a), c.my + CORE * k * sin(a)]; }); },
        subs: c => c.mines.map((p, i) => ({ g: i, t0: 0.6 * i, t1: 0.6 * i + 0.35, fx: 'burst', label: String(i + 1), sw: c.sect(p[0], p[1], 0, MINE) })),
        safe: c => [1, 3, 5, 7].map(i => [c.mx + 3.8 * cos(i * 45 * R), c.my + 3.8 * sin(i * 45 * R), 'an open corner']) },
      { range: [2, 11.5], tell: 'Two halves of a heart glow',
        /* the heart leans so that one of its ribbons runs over the pet's place: the hollow lies one step to the inside */
        begin(c) { latch(c); const l = c.loc(c.tx, c.ty); c.lean = -c.sd * lean(clamp(hyp(l[0], l[1]), 1, LONG)); },
        subs: c => [{ g: 0, t0: 0, t1: 1.3, sw: [ribbon(c, 1, 0, 1), ribbon(c, -1, 0, 1)], s: u => { const q1 = Math.min(NQ, Math.ceil((0.06 + 1.02 * u) * NQ)) / NQ, q0 = Math.max(0, q1 - 5 / NQ); return [ribbon(c, 1, q0, q1), ribbon(c, -1, q0, q1)]; } }],
        safe: c => [pt(4.6, 0, c.lean).concat('in the hollow of the heart')] },
      { range: [0, 12], tell: 'The wings turn like a windmill',
        /* the threads start a quarter turn away on both sides and turn 150 degrees; a sixth of the ring stays free behind the start of the other */
        begin: latch,
        subs: c => [{ g: 0, t0: 0, t1: c.M.a, sw: [0, 180].map(o => c.sect(0, 0, 3, 12, (o - 15 * c.sd) * R, ARC / 2 * R)), s: u => [0, 180].map(o => c.sect(0, 0, 3, 12, (o + c.sd * (-90 + TH + (ARC - 2 * TH) * u)) * R, TH * R)) }],
        safe: () => [[1.6, 0, 'close to her']] },
      { range: [0, 13], aim: 'keep', tell: 'Her heart opens into five petals',
        subs: c => [{ g: 0, t0: 0, t1: 1.3, label: '1', sw: [0, 1, 2, 3, 4].map(i => c.sect(0, 0, 3, 14, i * 72 * R, 24 * R)), s: u => { const r = 14 - 8.6 * u; return [0, 1, 2, 3, 4].map(i => c.sect(0, 0, r - 2.4, r, i * 72 * R, 24 * R)); } },
          { g: 1, t0: 1.4, t1: 1.65, fx: 'burst', label: '2', sw: c.sect(0, 0, 0, 4) }],
        safe: () => [1, 3, 5, 7, 9].map(i => [7 * cos(i * 36 * R), 7 * sin(i * 36 * R), 'on a seam, out of the middle']) },
    ],
    /* ---- what the blows look like (records as in 30g9): petals, pink light; nothing here decides anything ---- */
    ahead() { AF_FX.piece('petal', 0); },
    fx(F) {
      const { K, burst, emit, mark, wave, strew, shapes, rnd, rs, blade, light, X } = F, PINK = '#FF8CC4', PALE = '#FFE3F1', sx = x => X.sx(x), sy = y => X.sy(y);
      const petals = (x, y, n, o) => burst(K.PETAL, x, y, n, o), glint = (x, y, n, o) => burst(K.SPARK, x, y, n, Object.assign({ col: PALE }, o));
      /* a line of pink light with a white core along points */
      const silk = (cx, P, w, a) => { cx.save(); cx.globalCompositeOperation = 'lighter'; cx.lineCap = cx.lineJoin = 'round'; for (const [k, col, al] of [[3.2, '#C22A7A', 0.28], [1.5, '#FF6FB2', 0.6], [0.55, '#FFF2F8', 0.95]]) { cx.globalAlpha = al * a; cx.strokeStyle = col; cx.lineWidth = Math.max(1, w * k * X.Tz()); cx.beginPath(); P.forEach((p, i) => cx[i ? 'lineTo' : 'moveTo'](sx(p[0]), sy(p[1]))); cx.stroke(); } cx.restore(); };
      return [
        { run(c, b, ta, k, s) { const q = shapes(s)[0], g = ta < 0.4 ? 0 : 1; if (!q) return; if (c.fg !== g) { c.fg = g; c.trail = []; } c.trail.push(q.a); if (k % 2 === 0) { const d = q.r1 * (0.6 + 0.38 * rnd()); glint(q.x + cos(q.a) * d, q.y + sin(q.a) * d, 2, { v: 0.7 }); petals(q.x + cos(q.a) * d, q.y + sin(q.a) * d, 1); } },
          air(cx, c) { const ta = c.t - c.M.w; if (c.trail && c.trail.length > 1 && ta < c.fg * 0.5 + 0.34) blade(cx, c.ox, c.oy, 3, c.trail[0], c.trail[c.trail.length - 1], PINK, c.fg ? 1 : -1); } },
        { tell(c, b, u, k) { if (k % 3 === 0) { const d = rnd() * PATH * u; emit(K.MOTE, c.px(d, rs(1)), c.py(d, rs(1)), 0.1, cos(c.th) * 2, sin(c.th) * 2, 0.3, 0, 0.5, 0.1, { col: PINK }); } },
          strike(c, b) { wave(b.m.x, b.m.y, 0.2, 1.8, 0.3, PALE, { w: 0.2 }); petals(b.m.x, b.m.y, 8, { a: c.th + PI, spread: 0.8 }); },
          run(c, b, ta, k, s) { const q = shapes(s)[0]; if (!q || q.k) return; const x = q.x + cos(q.a) * q.len * 0.7, y = q.y + sin(q.a) * q.len * 0.7; if (ta < 0.35) glint(x, y, 3, { a: c.th + PI, spread: 0.4 }); else petals(x, y, 3, { v: 0.6 }); },
          air(cx, c, b) { const ta = c.t - c.M.w; if (ta >= 0 && ta < 0.42 && c.run > 0.5) silk(cx, [[c.ox, c.oy], [b.m.x, b.m.y]], 0.09, 1 - ta / 0.45); } },
        { tell(c, b, u, k) { if (k % 5 === 0) { const i = Math.min(3, Math.floor(u * 4)), p = c.mines[i]; emit(K.PETAL, c.px(p[0], p[1]) + rs(0.3), c.py(p[0], p[1]) + rs(0.3), 1.4, 0, 0, -1.6, 0, 0.8, 0.2, {}); } },
          /* the buds: each lies where it will open, from the moment it has fallen; it swells as its turn comes */
          ground(cx, c) { const ta = c.t - c.M.w, T = X.Tz(); cx.save(); c.mines.forEach((p, i) => { const born = (i + 1) / 4 * 0.8 * c.M.w; if (c.t < born || ta > 0.6 * i) return; const x = sx(c.px(p[0], p[1])), y = sy(c.py(p[0], p[1])), near = clamp(1 - (0.6 * i - ta) / 0.6, 0, 1), r = T * (0.2 + 0.16 * near) * Math.min(1, (c.t - born) * 8); for (let j = 0; j < 5; j++) { const a = j * 72 * R - PI / 2; cx.globalAlpha = 0.95; cx.fillStyle = j % 2 ? '#FF9CCB' : '#F576B4'; cx.beginPath(); cx.ellipse(x + cos(a) * r * 0.6, y + sin(a) * r * 0.45, r * 0.62, r * 0.4, a, 0, 6.2832); cx.fill(); } cx.fillStyle = '#FFF3C9'; cx.beginPath(); cx.arc(x, y, r * 0.32, 0, 6.2832); cx.fill(); }); cx.restore(); },
          sub(c, sb) { const s = sb.sw; petals(s.x, s.y, 16, { v: 1.4, up: 1.4 }); burst(K.HEART, s.x, s.y, 3, { col: PINK }); wave(s.x, s.y, 0.2, s.r1, 0.35, '#FFC2E2', { w: 0.24 }); mark('petals', s.x, s.y, s.r1 * 0.95, 2.2); } },
        { tell(c, b, u, k) { if (k % 3 === 0) for (const s of shapes(c.subs[0].sw)) { const [x, y] = strew(s, 1, 0)[0], M = s.mid, i = Math.floor(rnd() * u * (M.length - 1)); void x; void y; emit(K.HEART, M[i][0], M[i][1], 0.1, 0, 0, 0.5, 0, 0.6, 0.16, { col: PINK, vr: 0 }); } },
          run(c, b, ta, k, s) { if (k % 2 === 0) for (const q of shapes(s)) { const e = q.mid[q.mid.length - 1]; petals(e[0], e[1], 1); glint(e[0], e[1], 1); } },
          air(cx, c) { const ta = c.t - c.M.w; if (ta < 0 || ta > 1.36) return; const s = c.subs[0].s(clamp(ta / 1.3, 0, 1)); for (const q of s) silk(cx, q.mid, 0.12, clamp((1.36 - ta) * 5, 0, 1)); },
          end(c) { const M = c.subs[0].sw[0].mid, e = M[M.length - 1]; burst(K.HEART, e[0], e[1], 5, { col: PINK, up: 1.3 }); wave(e[0], e[1], 0.1, 1, 0.35, '#FFC2E2'); } },
        { tell(c, b, u, k) { if (k % 3 === 0) { const a = c.th + c.sd * u * 6 + (k % 2 ? PI : 0), r = 1.5 + rnd() * 2; emit(K.MOTE, c.ox + cos(a) * r, c.oy + sin(a) * r, 0.3, -sin(a) * c.sd * 2, cos(a) * c.sd * 2, 0.2, 0, 0.5, 0.1, { col: PINK }); } },
          run(c, b, ta, k, s) { if (k % 2 === 0) for (const q of shapes(s)) { const d = q.r0 + (q.r1 - q.r0) * rnd(); petals(q.x + cos(q.a) * d, q.y + sin(q.a) * d, 1, { a: q.a + c.sd * PI / 2, spread: 0.6 }); } },
          air(cx, c) { const ta = c.t - c.M.w; if (ta < 0 || c.ph !== 1) return; for (const q of c.subs[0].s(clamp(ta / c.M.a, 0, 1))) silk(cx, [[q.x + cos(q.a) * q.r0 * 0.5, q.y + sin(q.a) * q.r0 * 0.5], [q.x + cos(q.a) * q.r1, q.y + sin(q.a) * q.r1]], 0.1, 1); } },
        { tell(c, b, u, k) { if (k % 2 === 0) { const a = c.th + Math.floor(rnd() * 5) * 72 * R + rs(0.35), r = 7 - 3.5 * u * rnd(); emit(K.MOTE, c.ox + cos(a) * r, c.oy + sin(a) * r, 0.1, -cos(a) * 2, -sin(a) * 2, 0.2, 0, 0.6, 0.11, { col: PINK }); } },
          run(c, b, ta, k, s) { if (ta < 1.3 && k % 2 === 0) for (const q of shapes(s)) { const a = q.a + rs(q.h); petals(q.x + cos(a) * q.r0, q.y + sin(a) * q.r0, 1, { a: a + PI, spread: 0.3 }); } },
          sub(c, sb) { if (sb.g !== 1) return; const s = sb.sw; petals(s.x, s.y, 26, { v: 1.7, up: 1.5 }); burst(K.HEART, s.x, s.y, 7, { col: PINK, v: 1.3 }); wave(s.x, s.y, 0.2, s.r1, 0.3, '#FFFFFF', { w: 0.4 }); wave(s.x, s.y, 0.1, s.r1 * 0.9, 0.5, '#FFC2E2', { w: 0.24 }); mark('petals', s.x, s.y, s.r1, 2.6); },
          air(cx, c) { const ta = c.t - c.M.w; if (ta >= 1.4 && ta < 1.65) light(cx, sx(c.ox), sy(c.oy), 2.4 * X.Tz(), '#FFD0E6', 0.9 * (1 - (ta - 1.4) / 0.25)); } },
      ];
    },
    spawn(b) { if (typeof AF_BM !== 'undefined' && AF_BM.on()) { AF_BM.hold('vesperax', b.m); AF_BM.warm('vesperax'); } },
    draw(c, b, V) { AF_BM.body('vesperax', c, b, V); },
  });
})();
