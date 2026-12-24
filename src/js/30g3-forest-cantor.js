/* ---------- 03 · Hollow Cantor / Bell demon / Dark (the contract is at the top of 30g-forest-bosses.js; the living model is 30g3a) ----------
   Seconds, power and cooldowns come from AF_DATA.bosses[2].moves; the moment of every blow from the model (AF_BM.DEF.hollowcantor.HIT); the
   geometry below is the brief's table, in metres.
     policy   Sound 1, then 2. At long range choose 3. Use 4 to displace flankers. Below 60%, cast 5 before 6. A shattered bell cancels the
              last echo of 6.
     1 Vesper         a bell swings outwards; two 13 m rings, 0.7 s apart, share one gap of 60 degrees          follow the silent wedge
     2 Clapper        the mask turns sideways; two spectral hands clap shut across a 12 by 4 m strip            out along its short axis
     3 Procession     three masks line up; shadows run three staggered 15 m paths, from left to right           cross behind the first
     4 Blackout       the cloak folds into the mask; a 4 m burst where he stood, he reforms 6 m away on a sigil  leave the old shadow
     5 Hanging choir  two bells detach and send 8 m cones by turns, one a second                                break one, or stand behind it
     6 Last toll      all surviving bells rise; bands at 0-4, 4-9 and 9-15 m in order, 0.85 s apart             wait midrange, step into the centre
   THE BELLS (m.afBells: five, 1 whole, 0 shattered; the model hides the shattered). The choir hangs the first and the last of them: things the player
   can break (env.prop) from the first moment of the tell. A shattered bell is silent at once and stays gone: the next Last toll loses one band for each,
   from the outside in. That toll done, he has gathered them again. With both gone there is no choir, and the toll follows any other move.
   THE SIGIL is 6 m away over ground he can walk (env.way), on his own floor; where no side has 6 m, the side with the most. */
(() => {
  const R = Math.PI / 180, PI = Math.PI, TAU = PI * 2, S = AF_BOSS.S, hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const HIT = ix => AF_BM.DEF.hollowcantor.HIT[ix], FLASH = 0.1, ID = 'hollowcantor';
  const RING = 13, STEP = 6, CONE = 8, LEAN = 32 * R, HANG = [0, 4];                  // (HANG: which two of the five leave for the choir)
  const whole = (m, i) => !m.afBells || !!m.afBells[i], gone = m => HANG.filter(i => !whole(m, i)).length;
  const BANDS = [[0, 4], [4, 9], [9, 15]];
  AF_BOSS.def(ID, {
    r: 1.0, speed: 3.3, turn: 3.0, far: 9, leash: 13, cycle: 5, roam: true,      // (every arena among his homes: tests/_forest-boss-cantor.js)
    col: { tell: '#A98BF0', edge: '#3B1D6B', body: '#54287A', bar: '#9A6BE8' },
    facts: m => ({ hushed: gone(m) === 2 }),
    policy: [{ late: true, after: 4, m: 5 }, { when: 'open', m: 0 }, { when: 'flanked', m: 3 }, { after: 0, m: 1 }, { late: true, m: 4 }, { late: true, when: 'hushed', m: 5 }, { when: 'far', m: 2 }],
    fallback: [0, 1, 2, 3, 4],      // (a pet that stays by him sees the Procession too)
    moves: [
      { range: [0, 12], aim: 'keep', tell: 'A bell swings outwards', chain: f => Math.abs(f.brg) > 1.35,
        /* the wedge lies a short walk to one side of the pet, and stays where it is from the first moment */
        begin(c) { if (c.g0 != null) return; const l = c.loc(c.tx, c.ty), a = Math.atan2(l[1], l[0]); c.g0 = a + c.side * 52 * R; },
        subs: c => HIT(0).map((t, i) => ({ g: i, t0: t, t1: t + 0.88, fx: 'burst', sw: c.sect(0, 0, 0.2, RING, 0, PI, c.g0, 30 * R), s: u => { const r1 = 1.6 + (RING - 1.6) * u; return c.sect(0, 0, r1 - 1.4, r1, 0, PI, c.g0, 30 * R); } })),
        safe: c => [[6 * Math.cos(c.g0), 6 * Math.sin(c.g0), 'in the silent wedge']] },
      { range: [0, 11.5], tell: 'The mask turns sideways', commit: 0.45,      // (time to step out of it at a walk)
        chain: f => Math.abs(f.brg) > 1.35,
        subs: c => [{ g: 0, t0: HIT(1)[0], t1: FLASH, fx: 'burst', sw: c.lane(0.5, 0, 0, 12, 4) }],
        safe: () => [[6, 3.7, 'out of the strip by its short side']] },
      { range: [2.5, 15], tell: 'Three masks line up',
        subs: c => HIT(2).map((t, i) => { const y = (i - 1) * 3.2, L = 15, B = 2, W = 2.6;      /* (from left to right; a pet between two paths has a fifth of a second to cross behind a shadow) */ return { g: i, t0: t, t1: t + 0.88, fx: 'burst', label: String(i + 1), sw: c.lane(1, y, 0, L, W), s: u => { const h = B + (L - B) * u; return c.lane(1 + h - B, y, 0, B, W); } }; }),
        safe: () => [[8, 6, 'beside the paths (between them: over to the first, once its shadow is past)']] },
      { range: [0, 9], aim: 'keep', tell: 'The cloak folds into the mask',
        begin(c, env) { if (c.sig) return; const l = c.loc(c.tx, c.ty), a = c.th + Math.atan2(l[1], l[0]), w = env && env.way; let best = null, bd = -1; for (const q of [110, -110, 75, -75, 145, -145, 180, 40, -40, 0]) { const t = a + q * c.side * R, x = c.ox + Math.cos(t) * STEP * S, y = c.oy + Math.sin(t) * STEP * S, p = w ? w(c.b, c.ox, c.oy, x, y) : [x, y], d = hyp(p[0] - c.ox, p[1] - c.oy); if (d > bd + 0.05) { bd = d; best = p; } if (bd > STEP * S - 0.05) break; } c.sig = best; },
        subs: c => [{ g: 0, t0: HIT(3)[0], t1: FLASH, fx: 'burst', sw: c.sect(0, 0, 0, 4) }],
        act(c, u, dt, env) { const b = c.b; if (!c.gone) { c.gone = true; env.step(b, c.sig[0] - b.x, c.sig[1] - b.y); } const t = c.tgt; if (t) { const d = AF_BOSS.angd(Math.atan2(t.y - b.y, t.x - b.x), b.a), m = 9 * dt; b.a += clamp(d, -m, m); } },
        /* the sigil he will stand on: five bells in a ring, light on the floor, no warning */
        mark(g2, c, V) { if (!c.sig || c.ph > 1) return; const x = V.sx(c.sig[0]), y = V.sy(c.sig[1]), u = c.ph ? 1 : Math.min(1, c.t / c.M.w * 1.5), r = 0.85 * V.T; g2.save(); g2.translate(x, y); g2.globalAlpha = 0.85 * u; g2.strokeStyle = '#D9C6FF'; g2.lineWidth = Math.max(1.5, V.T * 0.045); for (const q of [1, 0.72]) { g2.beginPath(); g2.arc(0, 0, r * q, 0, TAU); g2.stroke(); } g2.rotate(V.t * 0.5); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g2.beginPath(); g2.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.16, 0, TAU); g2.stroke(); } g2.restore(); },
        safe: () => [[-5.2, 0, 'off the old shadow'], [0, 5.2, 'off the old shadow']] },
      { range: [0, 11.5], aim: 'keep', tell: 'Two bells detach', ok: (f, m) => gone(m) < 2,
        /* the bells hang from the first moment and stay there, either side of him, farther out for a distant pet; their mouths are turned where it stood
           then, and never again: behind a bell stays behind it */
        begin(c, env) { const m = c.b;
          if (c.bell) return; const l = c.loc(c.tx, c.ty), d = hyp(l[0], l[1]) || 1, k = Math.max(1, 4.5 / d), th = Math.atan2(l[1], l[0]), out = clamp(d - 5.5, 1, 6), at = s => [out * Math.cos(th) - 3.8 * s * Math.sin(th), out * Math.sin(th) + 3.8 * s * Math.cos(th)];
          c.bell = [-1, 1].map((s, i) => { const x = c.px(...at(s)), y = c.py(...at(s)), p = env && env.way ? env.way(m, c.ox, c.oy, x, y) : [x, y], q = { x: p[0], y: p[1], on: whole(m, HANG[i]), fx: 0 };
              if (q.on && c.at != null && env && env.prop) env.prop(c, { x: q.x, y: q.y, r: 0.5, h: 1.5, hp: 6, onBreak() { q.on = false; if (!m.afBells) m.afBells = [1, 1, 1, 1, 1]; m.afBells[HANG[i]] = 0; for (const s of c.subs) if (s.bell === i) { s.sw = null; s.label = ''; } } }); return q; });
          for (const q of c.bell) { const p = c.loc(q.x, q.y); q.lx = p[0]; q.ly = p[1]; q.a = Math.atan2(l[1] * k - p[1], l[0] * k - p[0]); } },
        subs: c => HIT(4).map((t, i) => { const q = c.bell[i % 2]; return { g: i, bell: i % 2, t0: t, t1: t + 0.15, fx: 'burst', sw: q.on ? c.sect(q.lx, q.ly, 0, CONE, q.a, LEAN) : null }; }),
        act(c) { if (!c.bell[0].on && !c.bell[1].on) c.cut = true; },                       // (nothing left to ring)
        safe: c => c.bell.map(q => [q.lx - 2 * Math.cos(q.a), q.ly - 2 * Math.sin(q.a), 'behind a bell']) },
      { range: [0, 13], aim: 'keep', tell: 'All surviving bells rise',
        begin(c) { if (c.lost == null) c.lost = gone(c.b); },
        subs: c => HIT(5).map((t, i) => ({ g: i, t0: t, t1: t + FLASH, fx: 'burst', label: i < 3 - c.lost ? String(i + 1) : '', sw: i < 3 - c.lost ? c.sect(0, 0, BANDS[i][0], BANDS[i][1]) : null })),
        act(c, u) { if (u >= 1) c.b.afBells = [1, 1, 1, 1, 1]; },
        safe: () => [[16.5, 0, 'beyond the last band (inside: midrange, then into the centre)']] },
    ],
    spawn(b) { b.m.afBells = [1, 1, 1, 1, 1]; if (AF_BM.on()) { AF_BM.hold(ID, b.m); AF_BM.warm(ID); } },
    draw(c, b, V) { AF_BM.body(ID, c, b, V); },
    /* ---- what his blows look like (30g9's kit: under the red, never over it) ---- */
    ahead(b) { for (const n of ['chunk', 'clod']) AF_FX.piece(n, b); },
    fx(k) {
      const { g, K, at, sx, sy, shapes, strew, emit, burst, dust, earth, mark, wave, light, rnd, rs, low, calm, X } = k, VIO = ['#B79BFF', '#7F56E0', '#E6D8FF'];
      const motes = (x, y, n, o) => burst(K.MOTE, x, y, n, Object.assign({ col: VIO[(rnd() * 3) | 0], v: 1.2, up: 1 }, o));
      const gather = (x, y, r) => { const a = rnd() * TAU; emit(K.MOTE, x + Math.cos(a) * r, y + Math.sin(a) * r, 0.2, -Math.cos(a) * r * 1.5, -Math.sin(a) * r * 1.5, 0.3, 0, 0.6, 0.11, { col: VIO[(rnd() * 3) | 0], drag: 0.4 }); };
      /* a bronze bell in the air, its mouth turned a little towards a (screen: the floor seen from above, the bell from its side) */
      const bell = (c, x, y, T, sw, lit) => { c.save(); const A0 = c.globalAlpha; c.globalAlpha = A0 * 0.3; c.fillStyle = '#0B0612'; c.beginPath(); c.ellipse(x, y, T * 0.34, T * 0.15, 0, 0, TAU); c.fill(); c.globalAlpha = A0; c.translate(x, y - T * 1.42); c.rotate(sw); c.scale(T, T); if (lit > 0) { c.save(); c.globalCompositeOperation = 'lighter'; const q = c.createRadialGradient(0, 0.55, 0, 0, 0.55, 0.9); q.addColorStop(0, `rgba(160,120,255,${0.75 * lit})`); q.addColorStop(1, 'rgba(120,80,240,0)'); c.fillStyle = q; c.beginPath(); c.arc(0, 0.55, 0.9, 0, TAU); c.fill(); c.restore(); }
        const P = () => { c.beginPath(); c.moveTo(-0.44, 0.88); c.quadraticCurveTo(-0.29, 0.72, -0.27, 0.42); c.quadraticCurveTo(-0.24, 0.1, 0, 0.08); c.quadraticCurveTo(0.24, 0.1, 0.27, 0.42); c.quadraticCurveTo(0.29, 0.72, 0.44, 0.88); c.quadraticCurveTo(0, 1.02, -0.44, 0.88); c.closePath(); };
        c.lineWidth = 0.07; c.strokeStyle = '#2C1A0C'; c.beginPath(); c.arc(0, 0.03, 0.09, 0, TAU); c.stroke(); P(); const l = c.createLinearGradient(-0.4, 0, 0.4, 0); l.addColorStop(0, '#6E4519'); l.addColorStop(0.35, '#E9B765'); l.addColorStop(0.6, '#B97C33'); l.addColorStop(1, '#4F3012'); c.fillStyle = l; c.fill(); c.lineWidth = 0.05; c.stroke(); c.strokeStyle = 'rgba(60,34,12,.75)'; c.lineWidth = 0.035; for (const [yy, w] of [[0.4, 0.27], [0.62, 0.31]]) { c.beginPath(); c.moveTo(-w, yy); c.quadraticCurveTo(0, yy + 0.08, w, yy); c.stroke(); } c.fillStyle = '#1A0E22'; c.beginPath(); c.ellipse(0, 0.89, 0.36, 0.09, 0, 0, TAU); c.fill(); c.fillStyle = '#C48A3C'; c.beginPath(); c.arc(-Math.sin(sw) * 0.3, 0.95, 0.09, 0, TAU); c.fill(); c.restore(); };
      /* a spectral hand, open, seen from above: fingers along +x */
      const hand = (c, x, y, T, a, al) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(T, T); c.globalAlpha = al; c.lineCap = 'round'; for (const [w, col] of [[0.34, '#3B1D6B'], [0.22, '#A98BF0'], [0.08, '#F1E9FF']]) { c.strokeStyle = col; c.lineWidth = w; for (let i = -2; i < 2; i++) { c.beginPath(); c.moveTo(0, 0.13 + i * 0.26); c.lineTo(0.75, 0.16 + i * 0.34); c.quadraticCurveTo(1.0, 0.17 + i * 0.35, 1.15, 0.12 + i * 0.3); c.stroke(); } c.beginPath(); c.moveTo(-0.1, 0.3); c.lineTo(0.35, 0.85); c.stroke(); c.beginPath(); c.moveTo(-0.45, 0); c.lineTo(-0.1, 0); c.stroke(); } c.restore(); };
      return [
        { tell(c, b, u, n) { if (n % 3 === 0) gather(b.m.x, b.m.y, 1.8); },
          ground(cx, c) { const T = X.Tz(), ta = c.t - c.M.w; if (ta < 0) return; cx.save(); cx.lineCap = 'butt'; for (const q of c.subs) { if (ta < q.t0 || ta > q.t1) continue; const s = q.s((ta - q.t0) / (q.t1 - q.t0)); for (const [w, col, al] of [[0.5, '#5B35B0', 0.35], [0.16, '#D9C6FF', 0.95]]) { cx.globalAlpha = al; cx.strokeStyle = col; cx.lineWidth = T * w; cx.beginPath(); cx.arc(sx(s.x), sy(s.y), s.r1 * T, s.ga + s.gh, s.ga - s.gh + TAU); cx.stroke(); } } cx.restore(); },
          sub(c, sb, b) { motes(b.m.x, b.m.y, 10, { v: 2 }); dust(b.m.x, b.m.y, 5, { col: '#7A6A92', v: 1.4 }); } },
        { tell(c, b, u, n) { if (n % 4 === 0) { const [x, y] = at(c, 1 + rnd() * 11, (rnd() < 0.5 ? -1 : 1) * 4); motes(x, y, 1, { v: 0.4 }); } },
          air(cx, c) { const T = X.Tz(), t = c.t - c.M.w, u = t < 0 ? 0 : 1, d = t < -0.18 ? 4.6 : t < 0 ? 4.6 - 2.1 * (1 + t / 0.18) : 0.5; if (t > 0.42) return; const al = t < 0 ? Math.min(0.85, c.t * 1.4) : 0.9 * (1 - t / 0.42); for (const x0 of [3.2, 6.5, 9.8]) for (const s of [-1, 1]) { const p = at(c, x0, s * d); hand(cx, sx(p[0]), sy(p[1]), T * 0.95, c.th - s * PI / 2, al * (x0 === 6.5 ? 1 : 0.55)); } if (u && t < 0.25) { const p = at(c, 6.5, 0); light(cx, sx(p[0]), sy(p[1]), T * 2.6, '#A98BF0', 0.7 * (1 - t / 0.25)); } },
          sub(c, sb) { const L = strew(sb.sw, low() ? 6 : 11, 0.3); for (const [x, y] of L) { motes(x, y, 2, { v: 1.8 }); dust(x, y, 1, { col: '#8A7AA6', v: 1.2 }); } for (const x0 of [3.5, 9]) { const [x, y] = at(c, x0, 0); mark('crack', x, y, 0.9, 2.4, { a: 0.8 }); } const [x, y] = at(c, 6.5, 0); wave(x, y, 0.2, 2.2, 0.32, '#D9C6FF', { w: 0.24 }); } },
        { tell(c, b, u, n) { if (n % 3 === 0) for (const q of c.subs) if (rnd() < 0.5) { const [x, y] = [q.sw.x, q.sw.y]; motes(x, y, 1, { v: 0.4 }); } },
          ground(cx, c) { const T = X.Tz(), ta = c.t - c.M.w; for (const q of c.subs) { if (ta < q.t0 || ta > q.t1 + 0.35) continue; const u = Math.min(1, (ta - q.t0) / (q.t1 - q.t0)), f = ta > q.t1 ? 1 - (ta - q.t1) / 0.35 : 1, s = q.s(u), w = q.sw; cx.save(); cx.translate(sx(w.x), sy(w.y)); cx.rotate(w.a); const L = (hyp(s.x - w.x, s.y - w.y) + s.len) * T, l = cx.createLinearGradient(Math.max(0, L - 4 * T), 0, L, 0); l.addColorStop(0, 'rgba(24,8,44,0)'); l.addColorStop(1, 'rgba(24,8,44,.85)'); cx.globalAlpha = f; cx.fillStyle = l; cx.beginPath(); cx.moveTo(Math.max(0, L - 4 * T), 0); cx.quadraticCurveTo(L - 1.4 * T, -w.w * 0.62 * T, L, -0.1 * T); cx.lineTo(L, 0.1 * T); cx.quadraticCurveTo(L - 1.4 * T, w.w * 0.62 * T, Math.max(0, L - 4 * T), 0); cx.fill(); cx.fillStyle = '#CDB4FF'; for (const e of [-1, 1]) { cx.beginPath(); cx.ellipse(L - 0.42 * T, e * 0.17 * T, 0.13 * T, 0.07 * T, e * 0.4, 0, TAU); cx.fill(); } cx.restore(); } },
          run(c, b, ta, n) { if (n % 2 === 0) for (const q of c.subs) if (ta >= q.t0 && ta <= q.t1) { const s = q.s((ta - q.t0) / (q.t1 - q.t0)); motes(s.x + Math.cos(s.a) * s.len * rnd() - Math.sin(s.a) * rs(0.6), s.y + Math.sin(s.a) * s.len * rnd() + Math.cos(s.a) * rs(0.6), 1, { v: 0.5 }); } }, sub(c, sb) { dust(sb.sw.x, sb.sw.y, 4, { col: '#6E5E8A' }); } },
        { tell(c, b, u, n) { gather(b.m.x, b.m.y, 2 * (1 - u) + 0.6); if (n % 5 === 0 && c.sig) motes(c.sig[0], c.sig[1], 1, { v: 0.5, up: 1.6 }); },
          sub(c, sb) { const s = sb.sw; burst(K.DUST, s.x, s.y, 16, { col: '#3A2456', v: 2.2, size: 1.2 }); motes(s.x, s.y, 16, { v: 2.6 }); wave(s.x, s.y, 0.2, s.r1, 0.3, '#B79BFF', { w: 0.3 }); mark('ash', s.x, s.y, s.r1 * 0.9, 2.6); motes(c.sig[0], c.sig[1], 10, { v: 1.4, up: 2 }); wave(c.sig[0], c.sig[1], 1.1, 0.4, 0.4, '#E6D8FF', { w: 0.16 }); } },
        { air(cx, c, b) { const T = X.Tz(), ta = c.t - c.M.w; (c.bell || []).forEach((q, i) => { if (!q.on) { if (!q.fx) { q.fx = 1; if (hyp(q.x - X.me.x, q.y - X.me.y) < 14) { burst(K.CHUNK, q.x, q.y, 8, { z: 0.8, v: 1.4, up: 1.3, keep: 1 }); motes(q.x, q.y, 14, { z: 0.8, v: 2 }); wave(q.x, q.y, 0.2, 1.6, 0.4, '#FFE1A6', { w: 0.24 }); } } return; } const e = Math.min(1, c.t / 0.5), m = b.m, rg = c.subs.filter(s => s.bell === i && s.sw).map(s => ta - s.t0), nx = Math.min(9, ...rg.filter(v => v < 0).map(v => -v)), since = Math.min(9, ...rg.filter(v => v >= 0)); bell(cx, sx(m.x + (q.x - m.x) * e), sy(m.y + (q.y - m.y) * e), T, calm() ? 0 : Math.sin(X.g.t * 11) * (since < 1 ? 0.35 * Math.exp(-since * 3) : 0.05) + (nx < 0.3 ? -0.3 * (1 - nx / 0.3) : 0), Math.max(nx < 0.5 ? 1 - nx * 2 : 0, since < 0.4 ? 1 - since * 2.5 : 0)); }); },
          tell(c, b, u, n) { if (n % 6 === 0) for (const q of c.bell) if (q.on) motes(q.x, q.y, 1, { z: 0.8, v: 0.4 }); },
          sub(c, sb) { const s = sb.sw; if (!s) return; for (let i = 0; i < 3; i++) wave(s.x, s.y, 0.3, s.r1 * (0.5 + 0.25 * i), 0.3 + 0.1 * i, i % 2 ? '#7F56E0' : '#D9C6FF', { a0: s.a - s.h, a1: s.a + s.h, w: 0.2 }); for (const [x, y] of strew(s, low() ? 5 : 9, 0.4)) motes(x, y, 1, { a: s.a, spread: 0.4, v: 1.8 }); } },
        { tell(c, b, u, n) { if (n % 2 === 0) gather(b.m.x, b.m.y, 2.4); },
          sub(c, sb) { const s = sb.sw; if (!s) return; X.shake && !calm() && X.shake(5, 0.2); wave(s.x, s.y, s.r0 || 0.2, s.r1, 0.34, '#E6D8FF', { w: 0.36 }); wave(s.x, s.y, s.r0 || 0.1, (s.r0 + s.r1) / 2, 0.44, '#7F56E0', { w: 0.24 }); for (const [x, y] of strew(s, low() ? 9 : 20, 0.3)) { motes(x, y, 1, { v: 0.8, up: 1.6 }); if (rnd() < 0.5) dust(x, y, 1, { col: '#8A7AA6' }); } for (const [x, y] of strew(s, 4 + sb.g * 2, 0.6)) mark('crack', x, y, 0.8, 2.6, { a: 0.7 }); } },
      ];
    },
  });
})();
