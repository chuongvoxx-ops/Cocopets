/* ---------- 02 · Raku / Red Hand macaque / Fire (the contract is at the top of 30g-forest-bosses.js; the living model is 30g2a) ----------
   Seconds, power and cooldowns come from AF_DATA.bosses[1].moves; the moment of every blow from the model (AF_BM.DEF.raku.HIT), so that a fist
   and its harm land together; the geometry below is the brief's table, in metres ("an N m disc" is read as a radius).
     policy   Open with 3 at range or 1 up close. Chain 1 into 2 only if the pet circles behind. Alternate 4 and 5 for distance.
              Below 60%, 5 sets up 6.
     1 Knuckle roll   fists drum left, right; two 3 m discs, then a 5 m cone, at 0, 0.4 and 1 s             past the second hand
     2 Tail tax       the tail curls into a hook; a rear half-ring 3-8 m away, pulling 2 m inward           hug the hip, or jump
     3 Seed pitch     three red figs spin overhead; three 2 m bursts where the pet WAS, 0.5 s apart         keep moving across the aim
     4 False retreat  he looks back and grins; a backflip of 5 m, then a pounce on a locked 4 m disc, up to 12 m away    move after the grin
     5 Hot coals      two palms glow; two parallel 12 m lanes, 4 m stay clear down the middle                stay inside the channel
     6 Throne breaker he catches his crown; three leaps on a fixed triangle, 0.65 s apart, the last cracks out to 6 m    back to the first crater
   THE LEAPS (4 and 6) move the body itself, through env.step, along lines env.way has walked beforehand: a leap that would meet a wall, an edge, the end of
   his ground or a camp is cut short THERE, and the red area is drawn where he will really land. The triangle turns until it fits the ground.
   In 6 the craters are 4 m and their corners 7.5 m apart: with corners only 4 m apart the last crack (6 m) would reach the first crater, the one safe place. */
(() => {
  const R = Math.PI / 180, S = AF_BOSS.S, hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const HIT = ix => AF_BM.DEF.raku.HIT[ix], FLASH = 0.1;                      // a blow that falls at one moment is open for a tenth of a second (a slow frame must not step over it)
  const FLIP = 5, REACH = 12, SIDE = 7.5, CRATER = 4, CRACK = 6, LEAP0 = 0.16;     // metres; a leap of the triangle leaves the ground this long after the blow before it (the model's own)
  /* a body on its way: from one place to another by u 0..1, whatever has already been covered */
  const go = (c, env, p, q, u) => { const b = c.b; env.step(b, p[0] + (q[0] - p[0]) * u - b.x, p[1] + (q[1] - p[1]) * u - b.y); };
  const face = (c, p, q, dt) => { if (hyp(q[0] - p[0], q[1] - p[1]) < 0.3) return; const d = AF_BOSS.angd(Math.atan2(q[1] - p[1], q[0] - p[0]), c.b.a), m = 12 * dt; c.b.a += clamp(d, -m, m); };
  /* the triangle: corner 1 is where he stands, 2 and 3 lie either side of the aim; the first way round that the ground allows, else the roomiest */
  const TURNS = [0, 25, -25, 55, -55, 90, -90, 135, -135, 180];
  function triangle(c, env) {
    if (c.tri && Math.abs(AF_BOSS.angd(c.th, c.triTh)) < 0.05) return; const b = c.b, o = [c.ox, c.oy]; let best = null, bs = -1; c.triTh = c.th;
    for (const t of TURNS) { for (const s of [c.side, -c.side]) { const at = q => { const a = c.th + t * R + q * 30 * R; return [o[0] + Math.cos(a) * SIDE * S, o[1] + Math.sin(a) * SIDE * S]; };
        const w2 = at(-s), w3 = at(s), p2 = env.way ? env.way(b, o[0], o[1], w2[0], w2[1]) : w2, d2 = hyp(p2[0] - o[0], p2[1] - o[1]) / S; if (d2 < bs + 0.05) continue; const p3 = env.way ? env.way(b, p2[0], p2[1], w3[0], w3[1]) : w3;
        const k = Math.min(d2, hyp(p3[0] - o[0], p3[1] - o[1]) / S); if (k > bs + 0.05) { bs = k; best = [o, p2, p3]; } }
      if (bs > SIDE - 0.3) break; }
    c.tri = best;
    /* (cornered: the craters shrink with the triangle, so that the first one stays the way out) */
    const far = i => hyp(best[i][0] - o[0], best[i][1] - o[1]) / S - (SIDE - CRACK); c.r2 = clamp(far(1), 1, CRATER); c.r3 = clamp(far(2), 1, CRATER); c.r4 = clamp(far(2), 1, CRACK);
  }
  AF_BOSS.def('raku', {
    r: 1.0, speed: 3.7, turn: 3.4, far: 8, leash: 13, cycle: 5, roam: true,      // (every arena among his homes holds his leaps: tests/_forest-boss-raku.js)
    col: { tell: '#F08A3C', edge: '#7A2E12', body: '#3A3236', bar: '#E0532F' },
    policy: [{ late: true, after: 4, m: 5 }, { when: ['open', 'near'], m: 0 }, { when: 'open', m: 2 }, { after: 0, when: 'flanked', m: 1 }, { late: true, m: 4 }, { when: 'far', m: 3 }, { when: 'far', m: 4 }],      // (late, 5 comes round whenever it is ready, so that 6 can follow it)
    fallback: [0, 3, 2, 4, 1],      // (a pet that never leaves his side sees the False retreat too: it is how he makes distance)
    moves: [
      { range: [0, 6.5], tell: 'Fists drum left, right', chain: f => Math.abs(f.brg) > 1.35,      // (a pet behind him as he gets up: the tail, at once)
        subs: c => { const t = HIT(0), a = i => ({ g: i, t0: t[i], t1: t[i] + FLASH, fx: 'crack', label: String(i + 1) }); return [Object.assign(a(0), { sw: c.sect(2.7, -1.6, 0, 3) }), Object.assign(a(1), { sw: c.sect(2.7, 1.6, 0, 3) }), Object.assign(a(2), { label: '', sw: c.sect(1.6, 0, 0, 5, 0, 45 * R) })]; },
        safe: () => [[0.4, 5.6, 'past the second hand']] },
      { range: [0, 8.5], aim: 'keep', tell: 'The tail curls into a hook', ok: f => Math.abs(f.brg) > 1.2,
        /* the hook goes round behind him the way the model's tail goes */
        subs: c => { const s = c.side; return [{ g: 0, t0: HIT(1)[0], t1: c.M.a, ground: true, push: ['in', 2], fx: 'crack', sw: c.sect(0, 0, 3, 8, Math.PI, Math.PI / 2), s: u => c.sect(0, 0, 3, 8, s * (248 - 136 * u) * R, 22 * R) }]; },
        safe: () => [[1, 2.6, 'at his hip'], [5, 0, 'before him']] },
      { range: [4.5, 16], tell: 'Three red figs spin overhead', commit: 0.5,      // (every mark stands still for half a second before its fig falls, the first too)
        begin(c) { if (!c.pit || !c.committed) c.pit = [0, 1, 2].map(() => c.loc(c.tx, c.ty)); },
        subs: c => HIT(2).map((t, i) => ({ g: i, t0: t, t1: t + FLASH, fx: 'burst', sw: c.sect(c.pit[i][0], c.pit[i][1], 0, 2) })),
        /* the marks of the second and third fig run after the pet, and each stops half a second before its fig falls: an old position by then */
        act(c, u, dt, env) { const T = c.tgt, ta = u * c.M.a, H = HIT(2); if (!T || !env.level({ ref: T }, c)) return; for (let i = 1; i < 3; i++) if (ta < H[i] - H[1] + 1e-6 || !(c.led > i - 1)) { if (ta >= H[i] - H[1]) c.led = i; const l = c.loc(T.x, T.y), d = hyp(l[0], l[1]), k = Math.min(1, 18 / (d || 1)); c.pit[i] = [l[0] * k, l[1] * k]; c.subs[i].sw = c.sect(c.pit[i][0], c.pit[i][1], 0, 2); } },
        safe: c => [[c.pit[0][0], c.pit[0][1] + 3.7, 'across the aim, off the old places']] },
      { range: [2, 13], tell: 'He looks back and grins',
        begin(c, env) { const b = c.b, w = env && env.way, bx = c.px(-FLIP, 0), by = c.py(-FLIP, 0), dx = c.tx - c.ox, dy = c.ty - c.oy, k = Math.min(1, REACH * S / (hyp(dx, dy) || 1)), qx = c.ox + dx * k, qy = c.oy + dy * k;
          c.from = [c.ox, c.oy]; c.back = w ? w(b, c.ox, c.oy, bx, by) : [bx, by]; c.land = w ? w(b, c.back[0], c.back[1], qx, qy) : [qx, qy]; c.ld = c.loc(c.land[0], c.land[1]); },
        subs: c => { const t = HIT(3)[0]; return [{ g: 0, t0: t - 0.03, t1: t + FLASH, fx: 'crack', sw: c.sect(c.ld[0], c.ld[1], 0, 4) }]; },      // (his fists meet the ground as the window closes)
        act(c, u, dt, env) { if (u < 0.5) go(c, env, c.from, c.back, ease(u * 2)); else { if (!c.over) { c.over = true; go(c, env, c.from, c.back, 1); } go(c, env, c.back, c.land, clamp((u - 0.5) * 2.1, 0, 1)); face(c, c.back, c.land, dt); } },
        safe: c => [[c.ld[0], c.ld[1] + 5.6, 'off the locked disc']] },
      { range: [0, 13], tell: 'Two palms glow orange',
        subs: c => [{ g: 0, t0: HIT(4)[0], t1: c.M.a, fx: 'burst', sw: [c.lane(1, -3.5, 0, 12, 3), c.lane(1, 3.5, 0, 12, 3)] }],
        safe: () => [[6, 0, 'inside the channel']] },
      { range: [0, 11], tell: 'He catches his crown in both hands',
        begin(c, env) { triangle(c, env || {}); },
        subs: c => { const t = HIT(5), l = c.tri.map(p => c.loc(p[0], p[1])), k = u => c.r3 + (c.r4 - c.r3) * u; return [0, 1, 2].map(i => ({ g: i, t0: t[i], t1: t[i] + (i < 2 ? FLASH : 0.22), fx: 'crack', label: String(i + 1), sw: c.sect(l[i][0], l[i][1], 0, [CRATER, c.r2, c.r4][i]), s: i < 2 ? undefined : u => c.sect(l[2][0], l[2][1], 0, k(u)) })); },
        act(c, u, dt, env) { const ta = u * c.M.a, t = HIT(5), i = ta < t[1] ? 0 : 1, q = clamp((ta - t[i] - LEAP0) / (t[1] - t[0] - LEAP0), 0, 1), P = c.tri; if (i && !c.over) { c.over = true; go(c, env, P[0], P[1], 1); } if (q > 0) { go(c, env, P[i], P[i + 1], q); if (q < 1) face(c, P[i], P[i + 1], dt); } },
        safe: c => [[14.5, 0, 'beyond the triangle (inside: out of the first crater, then back into it)']] },
    ],
    spawn(b) { if (AF_BM.on()) { AF_BM.hold('raku', b.m); AF_BM.warm('raku'); } },
    draw(c, b, V) { AF_BM.body('raku', c, b, V); },
    /* ---- what his blows look like (30g9's kit: under the red, never over it) ---- */
    ahead(b) { for (let v = 0; v < 3; v++) AF_FX.piece('ridge', b, v); for (const n of ['chunk', 'clod', 'gem']) AF_FX.piece(n, n === 'gem' ? 0 : b); AF_FX.piece('petal', 1); },
    fx(k) {
      const { g, K, at, sx, sy, shapes, strew, emit, burst, dust, earth, mark, stand, wave, light, blade, rnd, rs, low, calm, X } = k, EMB = ['#FFB24A', '#FF7A2A', '#FFD98A'];
      const embers = (x, y, n, o) => burst(K.MOTE, x, y, n, Object.assign({ col: EMB[(rnd() * 3) | 0], v: 1.3, up: 1.2 }, o));
      const crater = (s, big) => { const r = s.r1; mark('crack', s.x, s.y, r * 0.95, 3); mark('ash', s.x, s.y, r * 0.8, 3.4, { a: 0.7 }); earth(s.x, s.y, big ? 26 : 13, { v: 1.4, up: 1.3, size: big ? 1.2 : 1 }); embers(s.x, s.y, big ? 9 : 5); wave(s.x, s.y, 0.2, r, 0.3, '#FFE2B4', { w: 0.26 }); if (big) for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.3; stand('ridge', s.x + Math.cos(a) * r * 0.72, s.y + Math.sin(a) * r * 0.72, 0.62, { hold: 0.3 }); } };
      /* a strip of coals: scorched ground, lumps black at the rim and glowing at the heart; u how hot */
      const coals = (c, s, u) => { const T = X.Tz(), n = Math.round(s.len * (low() ? 3 : 5)), t = calm() ? 0 : g.t; c.save(); c.translate(sx(s.x), sy(s.y)); c.rotate(s.a); c.globalAlpha = 0.5 * u; c.fillStyle = '#2A1712'; c.fillRect(0, -s.w * 0.44 * T, s.len * T, s.w * 0.88 * T);
        for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * s.len * T, y = ((i * 0.618) % 1 - 0.5) * s.w * 0.8 * T, r = T * (0.10 + 0.06 * ((i * 0.37) % 1)), h = 0.65 + 0.35 * Math.sin(t * 5 + i * 1.7); c.globalAlpha = 0.9 * u; c.fillStyle = '#20100C'; c.beginPath(); c.ellipse(x, y, r * 1.25, r, i, 0, 6.283); c.fill(); c.globalAlpha = u * h; c.fillStyle = i % 3 ? '#FF8A30' : '#FFC566'; c.beginPath(); c.ellipse(x, y, r * 0.72, r * 0.55, i, 0, 6.283); c.fill(); } c.restore(); };
      const fig = (c, x, y, r) => { c.fillStyle = '#2A0B18'; c.beginPath(); c.arc(x, y, r * 1.12, 0, 6.283); c.fill(); c.fillStyle = '#A8324B'; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); c.fillStyle = '#E99A9A'; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.4, r * 0.3, 0, 6.283); c.fill(); };
      return [
        { tell(c, b, u, n) { if (n % 11 === 1) { const [x, y] = at(c, 2.2, (n % 22 < 11 ? -1 : 1) * 1.7); dust(x, y, 3, { v: 0.6 }); burst(K.PEB, x, y, 3, { up: 0.7 }); } },
          sub(c, sb) { const s = sb.sw; if (sb.g < 2) crater(s, false); else { for (const [x, y] of strew(s, 9, 0.3)) earth(x, y, 3, { a: s.a, spread: 0.6, v: 1.2 }); wave(s.x, s.y, 0.3, s.r1, 0.35, '#FFE2B4', { a0: s.a - s.h, a1: s.a + s.h, w: 0.3 }); for (const d of [-0.5, 0, 0.5]) stand('ridge', s.x + Math.cos(s.a + d) * s.r1 * 0.75, s.y + Math.sin(s.a + d) * s.r1 * 0.75, 0.7, { hold: 0.2 }); mark('crack', s.x + Math.cos(s.a) * s.r1 * 0.5, s.y + Math.sin(s.a) * s.r1 * 0.5, 1.2, 2.6); } } },
        { tell(c, b, u, n) { if (n % 5 === 0) { const [x, y] = at(c, -3, rs(2)); dust(x, y, 1, { v: 0.4 }); } },
          run(c, b, ta, n, s) { const q = shapes(s)[0]; if (!q) return; (c.trail = c.trail || []).push(q.a); if (n % 2 === 0) for (let i = 0; i < 2; i++) { const d = q.r0 + (q.r1 - q.r0) * rnd(); dust(q.x + Math.cos(q.a) * d, q.y + Math.sin(q.a) * d, 1, { a: q.a + Math.PI, spread: 0.6, v: 1.2 }); burst(K.LEAF, q.x + Math.cos(q.a) * d, q.y + Math.sin(q.a) * d, 1, { a: q.a + Math.PI }); } },
          ground(cx, c) { if (c.trail && c.trail.length > 1) blade(cx, c.ox, c.oy, 8 * S, c.trail[0], c.trail[c.trail.length - 1], '#FFE6C4', -c.side); } },
        { tell(c, b, u, n) { if (n % 6 === 0) embers(b.m.x, b.m.y, 1, { z: 1.4 }); },
          sub(c, sb) { const s = sb.sw; mark('ash', s.x, s.y, s.r1 * 1.1, 2.8); burst(K.DROP, s.x, s.y, 12, { col: '#A8324B', v: 1.2, up: 1.1 }); embers(s.x, s.y, 8, { v: 1.8 }); wave(s.x, s.y, 0.15, s.r1, 0.28, '#FFC07A', { w: 0.24 }); burst(K.PEB, s.x, s.y, 5); },
          /* each fig in the air for the third of a second before it bursts */
          air(cx, c, b) { const T = X.Tz(), ta = c.t - c.M.w; for (const q of c.subs) { const u = 1 - (q.t0 - ta) / 0.32; if (u < 0 || u > 1) continue; const s = q.sw, x = b.m.x + (s.x - b.m.x) * u, y = b.m.y + (s.y - b.m.y) * u, z = 1.9 * (1 - u) + 3.2 * u * (1 - u); cx.save(); cx.globalAlpha = 0.35; cx.fillStyle = '#1A0A0A'; cx.beginPath(); cx.ellipse(sx(x), sy(y), T * 0.16, T * 0.1, 0, 0, 6.283); cx.fill(); cx.globalAlpha = 1; fig(cx, sx(x), sy(y) - z * T, T * 0.17); cx.restore(); } } },
        { strike(c, b) { dust(b.m.x, b.m.y, 9, { v: 1.4 }); burst(K.PEB, b.m.x, b.m.y, 6); },
          run(c, b, ta, n) { if (n % 3 === 0) embers(b.m.x, b.m.y, 1, { z: 0.9, v: 0.5 }); if (!c.fxB && ta > c.M.a / 2) { c.fxB = 1; dust(b.m.x, b.m.y, 8, { v: 1.3 }); } },
          sub(c, sb) { crater(sb.sw, true); } },
        { tell(c, b, u, n) { if (n % 2 === 0) for (const s of shapes(c.subs[0].sw)) { const d = rnd() * s.len * Math.min(1, u * 1.3), o = rs(s.w * 0.4); emit(K.MOTE, s.x + Math.cos(s.a) * d - Math.sin(s.a) * o, s.y + Math.sin(s.a) * d + Math.cos(s.a) * o, 0, 0, 0, 0.5, -0.3, 0.6, 0.09, { col: EMB[n % 3] }); } },
          ground(cx, c) { const ta = c.t - c.M.w, u = ta < 0 ? 0.3 * c.t / c.M.w : Math.min(1, 0.5 + ta * 3) * k.cl((c.M.a - ta) * 3 + 0.2, 0, 1); for (const s of shapes(c.subs[0].sw)) coals(cx, s, u); },
          run(c, b, ta, n) { if (n % 3 === 0) for (const s of shapes(c.subs[0].sw)) { const d = rnd() * s.len, o = rs(s.w * 0.42), x = s.x + Math.cos(s.a) * d - Math.sin(s.a) * o, y = s.y + Math.sin(s.a) * d + Math.cos(s.a) * o; embers(x, y, 2, { v: 0.4, up: 1.6 }); if (n % 9 === 0) dust(x, y, 1, { col: '#6B5F5A', v: 0.3, up: 1.6, size: 0.8 }); } },
          sub(c, sb) { for (const s of shapes(sb.sw)) for (const [x, y] of strew(s, 6, 0.4)) { embers(x, y, 3, { up: 1.8 }); mark('ash', x, y, 0.8, 4, { a: 0.8 }); } } },
        { tell(c, b, u, n) { if (n % 4 === 0) burst(K.MOTE, b.m.x, b.m.y, 1, { col: '#7FB4FF', z: 1.7, v: 0.6 }); },
          air(cx, c, b) { const T = X.Tz(), u = c.t < c.M.w ? c.t / c.M.w : 0; if (u > 0.2) light(cx, sx(b.m.x), sy(b.m.y) - 1.9 * T, T * (0.5 + 0.5 * u), '#5E9BFF', 0.4 * u); },
          sub(c, sb) { const s = sb.s ? sb.s(0) : sb.sw; crater(s, true); burst(K.GEM, s.x, s.y, 4, { col: '#6FA8FF', up: 1.5, va: 0 }); if (sb.g === 2) { const w = sb.sw; wave(w.x, w.y, s.r1, w.r1, 0.32, '#BFD9FF', { w: 0.34 }); for (let i = 0; i < (low() ? 7 : 12); i++) { const a = i / (low() ? 7 : 12) * 6.283; stand('ridge', w.x + Math.cos(a) * w.r1 * 0.86, w.y + Math.sin(a) * w.r1 * 0.86, 0.6, { delay: 0.12, hold: 0.3 }); } mark('crack', w.x, w.y, w.r1 * 0.95, 3.4); } } },
      ];
    },
  });
})();
