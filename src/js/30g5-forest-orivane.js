/* ---------- 05 · Orivane / Crown dragon / Thunder (the contract is at the top of 30g-forest-bosses.js; the model is 30g5a) ----------
   Seconds, power and cooldowns come from AF_DATA.bosses[4].moves, the moments of the blows from the model's strikes (30g5a, solve); the geometry is
   the brief's table, in metres. A large body: r 1.5 tiles; it has been walked over all twelve arenas (tests/_forest-boss-orivane.js).
     policy   Open 1 then 3. Up close alternate 2 and 4. Against kiting use 5. From 60% health, follow 5 with 6 (a cast leaves no charge behind it: the
              leaves of 5 go with their last line).
     1 Split sky     three antler tips light up; three discs of 2.6 m, 0.5 s apart: on the pet, then a fork beyond it    leave each fork as it forms
     2 Gilt rake     one wing tucks against the chest; a low 7 m crescent, then a 4 m claw stab                          under the wing to the flank
     3 Crown lance   antlers point together; a 16 by 3 m beam that forks at 8 m                                           between the far forks
     4 Ground fault  the chest gem turns white; two stepped waves cross from 4 to 12 m                                   under the chest
     5 Conductors    three gold leaves land; a line joins each pair in order, 0.8 s a side                               through a spent side
     6 Royal storm   the crown casts a wheel's shadow; four 14 m spokes turn a quarter in 2 s, then a 5 m core           follow a gap, beyond the core */
(() => {
  const R = Math.PI / 180, PI = Math.PI, S = AF_BOSS.S, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const FORK = 60, DISC = 2.6;                    // Split sky: the second and third disc stand this far to either side of the line beyond the pet, each touching its place
  const SPREAD = 24, STEM = 8, BEAM = 16, WB = 2.4;      // Crown lance: each fork's angle, the stem, the whole, a fork's breadth
  const EDGE = 10, BAR = 1.4, SIDE = 0.8;         // Conductors: the triangle's edge, a line's breadth, its seconds
  const SPOKE = 14, HALF = 4, TURN = 90, SPIN = 2;       // Royal storm: length, half a spoke's angle, the angle and the seconds of the turn
  const latch = c => { if (c.sd == null) c.sd = c.side; c.side = c.sd; };      // (chosen once: dead ahead it would change from frame to frame)
  const dir = (a, d) => [d * cos(a), d * sin(a)];
  /* the lance as one outline: the stem, the two forks, the notch between them */
  const LANCE = (() => { const a = SPREAD * R, ca = cos(a), sa = sin(a), h = WB / 2, L = (BEAM - STEM) / ca, t = (1.5 - ca * h) / sa, ex = BEAM, ey = L * sa;
    const half = [[0, 1.5], [STEM - sa * h + t * ca, 1.5], [ex - sa * h, ey + ca * h], [ex + sa * h, ey - ca * h]]; return half.concat([[STEM + h / sa, 0]], half.slice().reverse().map(q => [q[0], -q[1]])); })();

  AF_BOSS.def('orivane', {
    r: 1.5, speed: 3.1, turn: 2.6, far: 9, leash: 12, cycle: 6, roam: true,
    col: { tell: '#FFD447', edge: '#8A5A10', body: '#1B6B4B', bar: '#F0B93A' },
    policy: [{ when: 'open', m: 0 }, { after: 0, m: 2 }, { late: true, after: 4, m: 5 }, { late: true, m: 4 }, { when: 'kited', m: 4 }, { when: 'near', after: 1, m: 3 }, { when: 'near', m: 1 }],
    fallback: [2, 0, 3, 1],
    moves: [
      { range: [0, 13], commit: 0.6, tell: 'Three antler tips light up',      // (the aim locks early: a disc's own breadth must be left on foot)
        begin(c) { latch(c); const l = c.loc(c.tx, c.ty), a = Math.atan2(l[1], l[0]); c.da = a; c.disc = [l].concat([1, -1].map(s => { const p = dir(a + s * c.sd * FORK * R, DISC); return [l[0] + p[0], l[1] + p[1]]; })); },
        subs: c => c.disc.map((p, i) => ({ g: i, t0: 0.5 * i, t1: 0.5 * i + 0.25, fx: 'bolt', label: String(i + 1), sw: c.sect(p[0], p[1], 0, DISC) })),
        safe: c => { const p = dir(c.da, -3.5); return [[c.disc[0][0] + p[0], c.disc[0][1] + p[1], 'back towards him, out of the fork']]; } },
      { range: [0, 6.5], tell: 'One wing tucks against the chest', begin: latch,
        /* the wing on the pet's side sweeps low across the front and out over the other shoulder (a hop clears it); the claw follows on the pet's side */
        subs: c => [{ g: 0, t0: 0, t1: 0.36, ground: true, label: '1', sw: c.sect(0, 0, 0, 7, 0, 75 * R), s: u => c.sect(0, 0, 0, 7, c.sd * (59 - 118 * u) * R, 16 * R) },
          { g: 1, t0: 0.5, t1: 0.72, label: '2', sw: c.lane(1.5, c.sd * 0.8, 0, 4, 2.4) }],
        safe: c => [[-1.5, 5 * c.sd, 'at the flank, under the wing'], [-1.5, -5 * c.sd, 'at the other flank']] },
      { range: [2, 15], commit: 0.4, tell: 'Antlers point together',
        subs: c => [{ g: 0, t0: 0, t1: 0.45, fx: 'bolt', sw: c.poly(LANCE, [[0, 0], [STEM, 0]]) }],
        safe: () => [[14.8, 0, 'between the far forks']] },
      { range: [0, 11], aim: 'keep', tell: 'The chest gem turns white',
        /* each wave goes outward in four steps of 2 m; a hop clears a step */
        subs: c => [0, 1].map(g => ({ g, t0: g * 0.98, t1: g * 0.98 + 0.8, ground: true, fx: 'crack', label: String(g + 1), sw: c.sect(0, 0, 4, 12), s: u => { const k = Math.min(3, Math.floor(u * 4)); return c.sect(0, 0, 4 + 2 * k, 6 + 2 * k); } })),
        safe: () => [[3, 0, 'under his chest']] },
      { range: [0, 13], tell: 'Three gold leaves land',
        /* two leaves fall on either side of the pet's place, the third behind it: the first line runs over the pet, the next two close the way a pet runs that keeps
           its distance, and by then the first is spent. A leaf that would land on no ground is drawn in, by half at most */
        begin(c) { latch(c); const l = c.loc(c.tx, c.ty), a = Math.atan2(l[1], l[0]), put = (x, y) => { let k = 1, p; do { p = [l[0] + k * (x * cos(a) - y * sin(a)), l[1] + k * (x * sin(a) + y * cos(a))]; if (c.stand(p[0], p[1])) return p; k -= 0.125; } while (k >= 0.5); return p; }; c.leaf = [put(0, -c.sd * EDGE / 2), put(0, c.sd * EDGE / 2), put(EDGE * 0.866, 0)]; },
        subs: c => [0, 1, 2].map(i => { const p = c.leaf[i], q = c.leaf[(i + 1) % 3]; return { g: i, t0: SIDE * i, t1: SIDE * (i + 1), label: String(i + 1), sw: c.lane(p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]), hyp(q[0] - p[0], q[1] - p[1]), BAR) }; }),
        safe: c => [[(c.leaf[0][0] + c.leaf[1][0] + c.leaf[2][0]) / 3, (c.leaf[0][1] + c.leaf[1][1] + c.leaf[2][1]) / 3, 'inside the three lines (and out through a spent side)']] },
      { range: [0, 13], aim: 'keep', tell: 'The crown casts a wheel\'s shadow', begin: latch,
        /* the pet stands in the middle of a gap when it is cast; the wheel's own shadow (mark) shows where the spokes stand and which way they will turn */
        subs: c => [{ g: 0, t0: 0, t1: SPIN, sw: c.sect(0, 0, 0, SPOKE), s: u => [45, 135, 225, 315].map(o => c.sect(0, 0, 0, SPOKE, (o + c.sd * (TURN + 2 * HALF) * (u - 0.5) + c.sd * TURN / 2) * R, HALF * R)) },
          { g: 1, t0: SPIN + 0.05, t1: 2.4, fx: 'burst', label: 'CORE', sw: c.sect(0, 0, 0, 5) }],
        mark(g2, c, V) { if (c.ph) return; const u = clamp(c.t / c.M.w, 0, 1), X0 = V.sx(c.ox), Y0 = V.sy(c.oy), L = SPOKE * S * V.T; g2.save(); g2.globalAlpha = 0.25 + 0.35 * u; g2.fillStyle = '#2A1C08';
          for (const o of [45, 135, 225, 315]) { const a = c.th + (o - c.sd * HALF) * R; g2.beginPath(); g2.moveTo(X0, Y0); g2.arc(X0, Y0, L, a - HALF * R, a + HALF * R); g2.closePath(); g2.fill(); }
          g2.fillStyle = '#FFE9A8'; g2.globalAlpha = 0.9; for (const o of [45, 135, 225, 315]) for (const [d, k] of [[3.4, 0], [3.4, 1], [6.2, 0], [6.2, 1]]) { const e = (V.t * 0.8 + k * 0.5) % 1, a = c.th + (o + c.sd * (8 + 26 * e)) * R, r = d * V.T, w = 0.3 * V.T, x = X0 + cos(a) * r, y = Y0 + sin(a) * r, tx = -sin(a) * c.sd, ty = cos(a) * c.sd; g2.globalAlpha = 0.85 * sin(PI * e); g2.beginPath(); g2.moveTo(x + tx * w, y + ty * w); g2.lineTo(x + cos(a) * w * 0.7, y + sin(a) * w * 0.7); g2.lineTo(x - cos(a) * w * 0.7, y - sin(a) * w * 0.7); g2.closePath(); g2.fill(); } g2.restore(); },
        safe: () => [[16, 0, 'outside the wheel (inside: with a gap, beyond the core)']] },
    ],
    /* ---- what the blows look like (records as in 30g9): gold lightning and torn ground ---- */
    ahead(b) { AF_FX.piece('chunk', b); for (let v = 0; v < 3; v++) AF_FX.piece('ridge', b, v); },
    fx(F) {
      const { K, burst, emit, earth, dust, mark, stand, wave, strew, shapes, rnd, rs, blade, light, bolt, low, X } = F, GOLD = '#FFD447', PALE = '#FFF3C4', sx = x => X.sx(x), sy = y => X.sy(y);
      const spark = (x, y, n, o) => burst(K.SPARK, x, y, n, Object.assign({ col: '#FFE27A' }, o)), on = (c, a, b) => { const ta = c.t - c.M.w; return ta >= a && ta <= b; };
      const strike = (x, y, r) => { for (let i = 0; i < 2; i++) bolt(x + rs(1.2), y - 5, x + rs(0.15), y, { life: 0.28, amp: 0.45, w: 1.4 - 0.5 * i }); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832 + rs(0.4); bolt(x, y, x + cos(a) * r * 0.9, y + sin(a) * r * 0.9, { life: 0.3, amp: 0.2, w: 0.8 }); } };
      const leaf = (cx, x, y, r, a, glow) => { cx.save(); cx.translate(x, y); cx.rotate(a); cx.fillStyle = 'rgba(20,14,4,.4)'; cx.beginPath(); cx.ellipse(0, r * 0.25, r, r * 0.4, 0, 0, 6.2832); cx.fill(); cx.beginPath(); cx.moveTo(-r, 0); cx.quadraticCurveTo(-0.1 * r, -0.95 * r, r, 0); cx.quadraticCurveTo(-0.1 * r, 0.95 * r, -r, 0); cx.fillStyle = glow ? '#FFF0B0' : '#E3AE3A'; cx.fill(); cx.strokeStyle = '#7A4D0E'; cx.lineWidth = Math.max(1, r * 0.1); cx.stroke(); cx.beginPath(); cx.moveTo(-r, 0); cx.lineTo(r * 0.8, 0); cx.stroke(); cx.restore(); };
      return [
        { tell(c, b, u, k) { if (k % 3 === 0) { const p = c.disc[Math.min(2, Math.floor(u * 3))]; emit(K.MOTE, c.px(p[0], p[1]) + rs(1), c.py(p[0], p[1]) + rs(1), 0.1, 0, 0, 1.2, 0, 0.5, 0.09, { col: GOLD }); } },
          sub(c, sb) { const s = sb.sw; strike(s.x, s.y, s.r1); spark(s.x, s.y, 12, { up: 1.6 }); burst(K.CHUNK, s.x, s.y, 5); mark('fork', s.x, s.y, s.r1 * 0.95, 2.6); wave(s.x, s.y, 0.2, s.r1, 0.28, PALE, { w: 0.24 }); X.shake && X.shake(3, 0.12); },
          air(cx, c) { for (const sb of c.subs) if (on(c, sb.t0, sb.t0 + 0.2)) light(cx, sx(sb.sw.x), sy(sb.sw.y), 1.7 * X.Tz(), '#FFE9A0', 0.8 * (1 - (c.t - c.M.w - sb.t0) / 0.2)); } },
        { run(c, b, ta, k, s) { const q = shapes(s)[0]; if (!q) return; if (q.k === 1) { (c.trail || (c.trail = [])).push(q.a); const d = q.r1 * (0.5 + 0.46 * rnd()); if (k % 2 === 0) { dust(q.x + cos(q.a) * d, q.y + sin(q.a) * d, 2, { a: q.a - c.sd * PI / 2, spread: 0.6 }); spark(q.x + cos(q.a) * d, q.y + sin(q.a) * d, 1); burst(K.LEAF, q.x + cos(q.a) * d, q.y + sin(q.a) * d, 1); } } },
          ground(cx, c) { if (c.trail && c.trail.length > 1 && on(c, 0, 0.5)) blade(cx, c.ox, c.oy, 3.5, c.trail[0], c.trail[c.trail.length - 1], '#FFE08A', -c.sd); },
          sub(c, sb) { if (sb.g !== 1) return; const s = sb.sw; for (const q of [-0.35, 0, 0.35]) mark('gouge', s.x - sin(s.a) * q, s.y + cos(s.a) * q, 0.16, 2.2, { len: s.len, rot: s.a }); earth(s.x + cos(s.a) * s.len * 0.7, s.y + sin(s.a) * s.len * 0.7, 9, { a: s.a, spread: 0.6 }); } },
        { tell(c, b, u, k) { if (k % 3 === 0) { const x = c.px(3, 0), y = c.py(3, 0), a = rnd() * 6.2832; emit(K.MOTE, x + cos(a), y + sin(a), 0.6, -cos(a) * 1.8, -sin(a) * 1.8, 0, 0, 0.5, 0.1, { col: GOLD }); } },
          sub(c) { const L = [[STEM, 0], [BEAM, (BEAM - STEM) * Math.tan(SPREAD * R)], [BEAM, -(BEAM - STEM) * Math.tan(SPREAD * R)]].map(p => [c.px(p[0], p[1]), c.py(p[0], p[1])]), a = [c.px(2, 0), c.py(2, 0)]; for (let i = 0; i < 3; i++) for (const e of L) { const f = e === L[0] ? a : L[0]; bolt(f[0], f[1], e[0], e[1], { life: 0.42, amp: 0.22 + 0.12 * i, w: i ? 0.8 : 1.6, delay: 0.05 * i }); } for (const [x, y] of L) { spark(x, y, 9); mark('fork', x, y, 1.1, 2.6); } for (let i = 1; i < 5; i++) mark('fork', c.px(i * 1.8, 0), c.py(i * 1.8, 0), 0.8, 2.2); X.shake && X.shake(4, 0.16); },
          air(cx, c) { if (!on(c, 0, 0.45)) return; const T = X.Tz(), k = 1 - (c.t - c.M.w) / 0.45, e = (BEAM - STEM) * Math.tan(SPREAD * R), P = (x, y) => [sx(c.px(x, y)), sy(c.py(x, y))]; cx.save(); cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round'; for (const [w, col, al] of [[1.25, '#C98412', 0.35], [0.7, '#FFC93E', 0.6], [0.26, '#FFFBE6', 0.95]]) { cx.globalAlpha = al * Math.min(1, k * 1.6); cx.strokeStyle = col; cx.lineWidth = w * T * (0.55 + 0.45 * k); cx.beginPath(); cx.moveTo(...P(2, 0)); cx.lineTo(...P(STEM, 0)); cx.lineTo(...P(BEAM, e)); cx.moveTo(...P(STEM, 0)); cx.lineTo(...P(BEAM, -e)); cx.stroke(); } cx.restore(); } },
        { tell(c, b, u, k) { if (k % 4 === 0) { const a = rnd() * 6.2832, r = 2 + rnd() * 4; emit(K.PEB, c.ox + cos(a) * r, c.oy + sin(a) * r, 0, 0, 0, 1.1 + u, 9, 0.35, 0.08, {}); } },
          run(c, b, ta) { const w = ta < 0.98 ? 0 : 1, st = Math.floor((ta - w * 0.98) / 0.2), id = w * 4 + st; if (st > 3 || c.stepped === id) return; c.stepped = id; const r = (5 + 2 * st) * S, n = low() ? 8 : 10 + 4 * st, o = rnd(); for (let i = 0; i < n; i++) { const a = (i + o) / n * 6.2832, x = c.ox + cos(a) * r, y = c.oy + sin(a) * r; stand('ridge', x, y, 0.6, { hold: 0.12, down: 0.25 }); if (i % 3 === 0) { dust(x, y, 2); spark(x, y, 1); } } wave(c.ox, c.oy, r - 0.5, r + 0.5, 0.25, PALE, { w: 0.2 }); if (!st) { X.shake && X.shake(5, 0.2); mark('crack', c.ox + cos(c.th) * 1.2, c.oy + sin(c.th) * 1.2, 1.5, 3); } } },
        { ground(cx, c) { if (!c.leaf) return; const T = X.Tz(), ta = c.t - c.M.w; if (ta > 3 * SIDE + 0.2) return; c.leaf.forEach((p, i) => { const born = (i + 1) / 3 * 0.7 * c.M.w, f = clamp((c.t - born) / 0.18 + 1, 0, 1); if (f <= 0) return; const x = sx(c.px(p[0], p[1])), y = sy(c.py(p[0], p[1])), side = Math.floor(ta / SIDE); leaf(cx, x, y - (1 - f) * 2.5 * T, 0.42 * T, i * 2.1 + 0.4 + (1 - f) * 3, ta >= 0 && (side === i || (side + 1) % 3 === i)); }); },
          run(c, b, ta, k) { const i = Math.floor(ta / SIDE); if (i > 2) return; const s = c.subs[i].sw, x1 = s.x + cos(s.a) * s.len, y1 = s.y + sin(s.a) * s.len; if (k % 4 === 0) { bolt(s.x, s.y, x1, y1, { life: 0.2, amp: 0.3, w: 1.3 }); if (!low()) bolt(s.x, s.y, x1, y1, { life: 0.16, amp: 0.45, w: 0.7 }); const [x, y] = strew(s, 1, rnd())[0], d = (rnd() - 0.5) * s.len * 0.9; spark(x + cos(s.a) * d, y + sin(s.a) * d, 2); } if (c.barred !== i) { c.barred = i; for (const [x, y] of [[s.x, s.y], [x1, y1]]) { spark(x, y, 6); wave(x, y, 0.1, 0.9, 0.3, PALE); } for (let j = 1; j < 5; j++) mark('fork', s.x + cos(s.a) * s.len * j / 5, s.y + sin(s.a) * s.len * j / 5, 0.6, 1.8, { a: 0.7 }); } },
          air(cx, c) { const i = Math.floor((c.t - c.M.w) / SIDE); if (c.ph !== 1 || i < 0 || i > 2) return; const s = c.subs[i].sw; line(cx, s.x, s.y, s.x + cos(s.a) * s.len, s.y + sin(s.a) * s.len, 1); } },
        { run(c, b, ta, k, s) { if (ta < SPIN && k % 3 === 0) for (const q of shapes(s)) { if (q.r1 > 7.01) continue; const d = 1.5 + rnd() * 5.4; spark(q.x + cos(q.a) * d, q.y + sin(q.a) * d, 1, { a: q.a - c.sd * PI / 2, spread: 0.5 }); if (k % 12 === 0) mark('fork', q.x + cos(q.a) * d, q.y + sin(q.a) * d, 0.5, 1.2, { a: 0.6 }); } },
          air(cx, c) { const ta = c.t - c.M.w; if (c.ph === 1 && ta < SPIN) for (const q of c.subs[0].s(clamp(ta / SPIN, 0, 1))) line(cx, q.x + cos(q.a) * 1.4, q.y + sin(q.a) * 1.4, q.x + cos(q.a) * q.r1, q.y + sin(q.a) * q.r1, 1); if (on(c, SPIN + 0.05, SPIN + 0.35)) light(cx, sx(c.ox), sy(c.oy), 3 * X.Tz(), '#FFE9A0', 0.9 * (1 - (ta - SPIN - 0.05) / 0.3)); },
          sub(c, sb) { if (sb.g !== 1) return; const s = sb.sw; for (let i = 0; i < (low() ? 5 : 9); i++) { const a = i / 9 * 6.2832 + rs(0.2); bolt(s.x, s.y, s.x + cos(a) * s.r1, s.y + sin(a) * s.r1, { life: 0.4, amp: 0.3, w: 1.2 }); } for (const [x, y] of strew(s, low() ? 6 : 12, 0.3)) stand('ridge', x, y, 0.7, { hold: 0.2 }); earth(s.x, s.y, 24, { v: 1.6, up: 1.5 }); spark(s.x, s.y, 20, { v: 1.6 }); wave(s.x, s.y, 0.2, s.r1, 0.32, '#FFFFFF', { w: 0.4 }); mark('fork', s.x, s.y, s.r1, 3.2); X.shake && X.shake(7, 0.25); } },
      ];
      /* a bar of light with a trembling white core (still with reduced motion) */
      function line(cx, x0, y0, x1, y1, a) { const T = X.Tz(), n = 9, t = F.calm() ? 0 : Math.floor(F.g.t * 30), P = []; for (let i = 0; i <= n; i++) { const u = i / n, o = i && i < n ? 0.16 * sin(i * 12.9 + t * 7.7) : 0, l = hyp(x1 - x0, y1 - y0) || 1; P.push([sx(x0 + (x1 - x0) * u - (y1 - y0) / l * o), sy(y0 + (y1 - y0) * u + (x1 - x0) / l * o)]); } cx.save(); cx.globalCompositeOperation = 'lighter'; cx.lineCap = cx.lineJoin = 'round'; for (const [w, col, al] of [[0.42, '#C98412', 0.3], [0.2, '#FFC93E', 0.65], [0.07, '#FFFBE6', 0.95]]) { cx.globalAlpha = al * a; cx.strokeStyle = col; cx.lineWidth = Math.max(1, w * T); cx.beginPath(); P.forEach((p, i) => cx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); cx.stroke(); } cx.restore(); }
    },
    /* the model reads this record: one a body, kept for its springs */
    draw(c, b, V) {
      const m = b.m, p = V.pose, r = b.R && b.R.c, q = b.own.or || (b.own.or = { st: {} }); let u = p.u || 0; if (r && r.ph === 2) u = clamp((r.t - r.M.w - r.M.a) / Math.max(0.05, r.endAt - r.M.w - r.M.a), 0, 1);
      q.X = V.X; q.Y = V.Y; q.T = V.T; q.t = V.t; q.a = m.a; q.x = m.x; q.y = m.y; q.k = p.k === 'run' && b.gait === 'air' ? 'fly' : p.k; q.ix = p.ix; q.u = u; q.side = p.side || 1; q.hurt = 1 - clamp(m.hp / m.maxhp, 0, 1); q.flash = m.flash > 0 ? 0.5 : 0; q.z = 0;
      const live = AF_ORIVANE.usable ? AF_ORIVANE.usable() : typeof AF_ART !== 'undefined' && AF_ART.usable(); AF_ORIVANE.paint(c, q); m.ownShade = !!live;
    },
  });
})();
