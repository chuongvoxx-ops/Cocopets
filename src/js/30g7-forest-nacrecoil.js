/* ---------- 07 · Nacrecoil / Pearl river dragon / Water (W4; the contract is at the top of 30g-forest-bosses.js) ----------
   Seconds, power and cooldowns come from AF_DATA.bosses[6].moves; the geometry below is the brief's table, in metres ("an N m
   splash" is read as a radius). The body is pass 1's plain figure: the pearl at the jaw leads, two whiskers lag behind the
   face, and the body is one continuous spline drawn through where the head has been (over dry ground as over water).
     policy   Open 4 then 1. Choose 2 when flanked and 3 at range. Use 5 against a stationary pet. Below 60%, alternate 6 and 4
              as openers.
     1 River bite    whiskers draw a V; snap forward 7 m, then flick a 3 m splash sideways           slip past the cheek
     2 Sluice        the last fin stands upright; the tail sweeps a 9 m half circle, a low wave 4 m farther   jump the crest, or stay at the head
     3 Pearl volley  the pearl splits into three; three orbs bounce twice, 2 m splashes up to 14 m    move across the bounce marks
     4 Floodplain    foam draws two channels; two parallel 15 x 3 m currents drag 2 m opposite ways   the dry spine
     5 Undertow      the chin dips; an 8 m whirl pulls towards a 3 m breach at 1.4 s                  dodge out after the pull
     6 Moon basin    the pearl rises over a coiled ring; a 14 m spiral closes to 3 m with a moving gap, then the core bursts
                                                                                                      cross the gap outward, attack the jaw */
(() => {
  const R = Math.PI / 180, PI = Math.PI, A = AF_BOSS.art, S = AF_BOSS.S, hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const SNAP = 7, WHIRL = 8, PULL = 2.2;      // metres; the whirl's pull in tiles a second (the pet runs 4.3)
  AF_BOSS.def('nacrecoil', {
    r: 1.0, speed: 3.6, turn: 3.2, far: 8, leash: 13, cycle: 5,
    col: { tell: '#5FD6E8', edge: '#1F6F86', body: '#3FB8C9', bar: '#49C7D6' },
    policy: [{ when: 'open', late: true, alt: [5, 3] }, { when: 'open', m: 3 }, { after: 3, m: 0 }, { when: 'flanked', m: 1 }, { when: 'still', m: 4 }, { when: 'far', m: 2 }],
    fallback: [0, 3, 2, 1, 4],
    moves: [
      { range: [0, 8.5], tell: 'Whiskers draw a V',
        begin(c) { if (c.run == null) c.run = 0; },
        subs: c => [{ g: 0, t0: 0, t1: 0.25, sw: c.lane(0, 0, 0, SNAP + 1.5, 2.4), s: u => c.lane(0, 0, 0, (SNAP + 1.5) * Math.min(1, 0.15 + u), 2.4) },
          { g: 1, t0: 0.3, t1: c.M.a, fx: 'splash', sw: c.sect(SNAP, 0, 0, 3, c.side * 90 * R, 90 * R) }],
        act(c, u, dt, env) { const want = SNAP * Math.min(1, u * c.M.a / 0.25), d = (want - c.run) * S; if (d <= 0 || c.stop) return; const b = c.b, x0 = b.x, y0 = b.y; if (env.step(b, Math.cos(c.th) * d, Math.sin(c.th) * d)) c.stop = true; c.run += hyp(b.x - x0, b.y - y0) / S; },
        safe: c => [[3, -3 * c.side, 'past the other cheek']] },
      { range: [0, 11], aim: 'keep', tell: 'The last fin stands upright', ok: f => Math.abs(f.brg) > 1,
        subs: c => { const s = -c.side; return [{ g: 0, t0: 0, t1: 0.7, fx: 'splash', sw: c.sect(0, 0, 0, 9, PI, PI / 2), s: u => c.sect(0, 0, 0, 9, s * (115 + 130 * u) * R, 25 * R) },
          { g: 1, t0: 0.7, t1: c.M.a, ground: true, fx: 'splash', sw: c.sect(0, 0, 9, 13, PI, PI / 2), s: u => c.sect(0, 0, 9 + 2.8 * u, 10.2 + 2.8 * u, PI, PI / 2) }]; },
        safe: () => [[4, 0, 'at the head']] },
      { range: [6, 15], tell: 'The pearl splits into three',
        begin(c) { c.dv = clamp(hyp(c.tx - c.ox, c.ty - c.oy) / S, 8, 14); },
        subs: c => { const out = []; for (let i = 0; i < 3; i++) { const a = (i - 1) * 18 * R; for (let k = 0; k < 2; k++) { const d = c.dv * (k + 1) / 2, t0 = 0.45 + 0.6 * k + 0.2 * i; out.push({ g: i, t0, t1: t0 + 0.2, fx: 'splash', sw: c.sect(d * Math.cos(a), d * Math.sin(a), 0, 2) }); } } return out; },
        safe: c => [[c.dv * Math.cos(42 * R), c.dv * Math.sin(42 * R), 'across the bounce marks, out of the fan']] },
      { range: [0, 14], tell: 'Foam draws two channels',
        subs: c => [{ g: 0, t0: 0, t1: c.M.a, fx: 'splash', push: [0, 2], sw: c.lane(-2, -3, 0, 15, 3) }, { g: 1, t0: 0, t1: c.M.a, fx: 'splash', push: [PI, 2], sw: c.lane(-2, 3, 0, 15, 3) }],
        /* which way each current runs: chevrons along it, away from the jaw on the left, back towards it on the right */
        mark(g2, c, V) { g2.globalAlpha = 0.95; g2.strokeStyle = '#FFFFFF'; g2.lineWidth = 3; for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const f = (V.t * 0.35 + i / 4) % 1, x = q < 0 ? -1 + 12.5 * f : 11.5 - 12.5 * f, dx = q < 0 ? -0.9 : 0.9; g2.beginPath(); g2.moveTo(V.sx(c.px(x + dx, 3 * q - 0.8)), V.sy(c.py(x + dx, 3 * q - 0.8))); g2.lineTo(V.sx(c.px(x, 3 * q)), V.sy(c.py(x, 3 * q))); g2.lineTo(V.sx(c.px(x + dx, 3 * q + 0.8)), V.sy(c.py(x + dx, 3 * q + 0.8))); g2.stroke(); } },
        safe: () => [[5, 0, 'the dry spine']] },
      { range: [0, 12], tell: 'The dragon dips its chin',
        /* the whirl stands where the pet stood when the aim locked (no farther than 10 m from the jaw) */
        begin(c) { const l = c.loc(c.tx, c.ty), d = hyp(l[0], l[1]) || 1, k = Math.min(1, 10 / d); c.wx = l[0] * k; c.wy = l[1] * k; },
        subs: c => [{ g: 0, t0: 1.4, t1: c.M.a, fx: 'burst', sw: c.sect(c.wx, c.wy, 0, 3) }],
        act(c, u, dt, env) { if (u * c.M.a >= 1.4) return; const cx = c.px(c.wx, c.wy), cy = c.py(c.wx, c.wy); for (const v of env.victims(c)) if (hyp(v.x - cx, v.y - cy) < WHIRL * S && env.level(v, c)) env.pull(v, cx, cy, PULL * dt); },
        mark(g2, c, V) { const cx = V.sx(c.px(c.wx, c.wy)), cy = V.sy(c.py(c.wx, c.wy)), r = WHIRL * S * V.T; /* how far it pulls: a soft pale edge, no line and no dashes (FA-warn) */ { const q = g2.createRadialGradient(cx, cy, r * 0.55, cx, cy, r); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.86, 'rgba(236,250,252,.34)'); q.addColorStop(1, 'rgba(236,250,252,0)'); g2.globalAlpha = 1; g2.fillStyle = q; g2.beginPath(); g2.arc(cx, cy, r, 0, 6.2832); g2.fill(); }
          g2.globalAlpha = 0.55; g2.strokeStyle = '#5FD6E8'; for (let k = 0; k < 3; k++) { g2.beginPath(); for (let i = 0; i <= 24; i++) { const q = i / 24, a = k * 2.094 + q * 4 - V.t * 2.5, rr = r * (1 - q * 0.8); if (i) g2.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else g2.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g2.stroke(); } },
        safe: c => [[c.wx + 9.5, c.wy, 'outside the whirl (inside: dodge out as the pull ends)']] },
      { range: [0, 13], aim: 'keep', tell: 'The pearl rises above a coiled ring',
        /* the gap starts a quarter turn from the pet and walks round as the ring closes */
        begin(c) { const l = c.loc(c.tx, c.ty); c.g0 = Math.atan2(l[1], l[0]) + c.side * 1.3; },
        subs: c => [{ g: 0, t0: 0, t1: 2, gapMoves: true, sw: c.sect(0, 0, 1.4, 14), s: u => { const r1 = 14 - 11 * u; return c.sect(0, 0, r1 - 1.6, r1, 0, PI, c.g0 - c.side * 1.2 * u, 0.45); } },
          { g: 1, t0: 2.1, t1: c.M.a, fx: 'burst', sw: c.sect(0, 0, 0, 3) }],
        /* where the gap is: a pale wedge on the ring's way, from the first moment of the tell */
        mark(g2, c, V) { if (c.g0 == null || c.ph > 1) return; const u = c.ph ? Math.min(1, (c.t - c.M.w) / 2) : 0, ga = c.th + c.g0 - c.side * 1.2 * u, X0 = V.sx(c.ox), Y0 = V.sy(c.oy), r1 = (14 - 11 * u) * S * V.T, r0 = Math.max(0, r1 - 3 * S * V.T); if (u >= 1) return;
          if (!c.ph) { const q = 6.4 * S * V.T, w = 0.8 * V.T, ca = Math.cos(ga), sa = Math.sin(ga), ax = X0 + ca * q, ay = Y0 + sa * q; g2.globalAlpha = 0.95; g2.fillStyle = '#F4F1E4'; g2.beginPath(); g2.moveTo(ax + ca * w, ay + sa * w); g2.lineTo(ax - sa * w * 0.8, ay + ca * w * 0.8); g2.lineTo(ax + sa * w * 0.8, ay - ca * w * 0.8); g2.closePath(); g2.fill(); g2.fillStyle = '#14506A'; g2.font = '900 ' + Math.round(V.T * 0.24) + 'px sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('GAP', ax + ca * w * 0.3, ay + sa * w * 0.3); }      // (a phone does not see 14 m: an arrow near the jaw points at the opening)
          g2.globalAlpha = 0.85; g2.fillStyle = '#F4F1E4'; g2.beginPath(); g2.arc(X0, Y0, r1, ga - 0.45, ga + 0.45); g2.arc(X0, Y0, r0, ga + 0.45, ga - 0.45, true); g2.closePath(); g2.fill(); g2.globalAlpha = 1; g2.fillStyle = '#14506A'; g2.font = '900 ' + Math.round(V.T * 0.32) + 'px sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('GAP', X0 + Math.cos(ga) * (r0 + r1) / 2, Y0 + Math.sin(ga) * (r0 + r1) / 2); },
        safe: () => [[15.5, 0, 'outside the basin (inside: out through the gap)']] },
    ],
    /* ---- the body: a spline through where the head has been ---- */
    spawn(b) { const m = b.m, tr = []; for (let i = 0; i < 36; i++) { const d = i * 0.22; tr.push([m.x - Math.cos(m.a) * d + Math.sin(m.a) * Math.sin(d * 1.1) * 0.6, m.y - Math.sin(m.a) * d - Math.cos(m.a) * Math.sin(d * 1.1) * 0.6]); } b.own.tr = tr; b.own.wa = m.a; },
    frame(b, dt) { const m = b.m, tr = b.own.tr, h = tr[0]; if (hyp(m.x - h[0], m.y - h[1]) > 1.2) { AF_BOSS.DEFS.nacrecoil.spawn(b); return; }   /* (set down somewhere else: the spline is laid out afresh behind it) */ if (hyp(m.x - h[0], m.y - h[1]) > 0.22) { tr.unshift([m.x, m.y]); if (tr.length > 36) tr.pop(); } b.own.wa += AF_BOSS.angd(m.a, b.own.wa) * Math.min(1, 3.5 * dt);
      /* a turn on the spot: the neck swings round behind the head and the rest is drawn after it as a rope, so the body never lies before its own jaw */
      { const q = tr[Math.min(12, tr.length - 1)], off = AF_BOSS.angd(m.a + Math.PI, Math.atan2(q[1] - m.y, q[0] - m.x)); if (Math.abs(off) > 0.8) { const r = off * Math.min(1, 3 * dt), ca = Math.cos(r), sa = Math.sin(r); for (const v of tr) { const dx = v[0] - m.x, dy = v[1] - m.y; v[0] = m.x + dx * ca - dy * sa; v[1] = m.y + dx * sa + dy * ca; } } }
      let px = m.x, py = m.y, pa = m.a + Math.PI; for (let i = 1; i < tr.length; i++) { const q = tr[i]; let dx = q[0] - px, dy = q[1] - py, l = hyp(dx, dy) || 1e-6, a = Math.atan2(dy, dx); const lim = i < 10 ? 0.42 : 0.9, off = AF_BOSS.angd(a, pa); if (Math.abs(off) > lim) { const want = pa + Math.sign(off) * lim; a += AF_BOSS.angd(want, a) * Math.min(1, 7 * dt); q[0] = px + Math.cos(a) * l; q[1] = py + Math.sin(a) * l; } if (l > 0.3) { q[0] = px + Math.cos(a) * 0.24; q[1] = py + Math.sin(a) * 0.24; } pa = a; px = q[0]; py = q[1]; } },
    draw(c, b, V) {
      if (typeof AF_NACRE !== 'undefined' && AF_NACRE.body(c, b, V)) { b.m.ownShade = true; return; } if (b.m.ownShade) b.m.ownShade = false;      // (30g7a: the model; what follows is the plain figure for a device without WebGL2, or while its program is being made)
      const m = b.m, p = V.pose, t = V.t, T = V.T, tr = b.own.tr || [[m.x, m.y]], n = tr.length, tell = p.k === 'tell' ? p.ix : -1, hit = p.k === 'strike' ? p.ix : -1, u = p.u || 0;
      const px = i => V.X + (tr[i][0] - m.x) * T + (i ? Math.sin(t * 2 + i * 0.5) * 0.04 * T : 0), py = i => V.Y + (tr[i][1] - m.y) * T, wd = i => T * (0.95 - 0.7 * i / n);
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
      for (const pass of [0, 1, 2]) { for (let i = n - 1; i > 0; i--) { c.beginPath(); c.moveTo(px(i), py(i)); c.lineTo(px(i - 1), py(i - 1)); c.lineWidth = wd(i) + (pass === 0 ? T * 0.14 : pass === 2 ? -wd(i) * 0.62 : 0); c.strokeStyle = pass === 0 ? '#C9A64A' : pass === 1 ? (i % 4 < 2 ? '#1F8F96' : '#187C86') : (i % 4 < 2 ? '#EADFF2' : '#D3F1E6'); if (pass === 2 && i % 2) continue; c.stroke(); } }
      for (let i = 6; i < n - 1; i += 6) { const last = i + 6 >= n - 1, k = last && (tell === 1 || hit === 1) ? 2.1 : 1, a = Math.atan2(tr[i - 1][1] - tr[i][1], tr[i - 1][0] - tr[i][0]); c.save(); c.translate(px(i), py(i)); c.rotate(a); c.scale(T, T); A.poly(c, [[0.1, 0], [-0.35 * k, -0.5 * k], [-0.2, 0], [-0.35 * k, 0.5 * k]], last && k > 1 ? '#FFFFFF' : '#A9EBD6', '#C9A64A', 0.05); c.restore(); }
      /* the head, the two whiskers that lag behind the turn, and the pearl leading at the jaw */
      c.translate(V.X, V.Y); c.scale(T, T); const wa = b.own.wa != null ? b.own.wa : m.a, dip = tell === 4 ? 1 - 0.25 * u : 1, v = tell === 0 ? u : 0;
      c.lineWidth = 0.09; c.strokeStyle = '#F4FBF7';
      for (const q of [-1, 1]) { const ba = m.a + q * 2.3, x0 = Math.cos(ba) * 0.55, y0 = Math.sin(ba) * 0.55, la = v > 0 ? m.a + q * 0.42 * (1 - 0.3 * v) : wa + PI - q * 0.45, L = v > 0 ? 1.2 + 1.6 * v : 1.6; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + Math.cos(la) * L * 0.5 + Math.cos(ba) * 0.3, y0 + Math.sin(la) * L * 0.5 + Math.sin(ba) * 0.3, x0 + Math.cos(la) * L, y0 + Math.sin(la) * L); c.stroke(); }
      c.rotate(m.a); c.scale(dip, dip);
      A.ell(c, 0.1, 0, 0.82, 0.58, '#1F8F96', '#C9A64A', 0.09); A.poly(c, [[0.5, -0.42], [1.05, -0.16], [1.05, 0.16], [0.5, 0.42]], '#E9F2EA', '#C9A64A', 0.06);
      A.ell(c, 0.25, -0.3, 0.1, 0.07, '#0E2B3A'); A.ell(c, 0.25, 0.3, 0.1, 0.07, '#0E2B3A');
      for (const q of [-1, 1]) A.poly(c, [[-0.5, q * 0.5], [-1.0, q * 0.75], [-0.7, q * 0.2]], '#A9EBD6', '#C9A64A', 0.05);
      const pr = tell === 5 || hit === 5 ? 0.3 + 0.16 * Math.min(1, u * 2) : 0.24, pxo = 1.22 + (tell === 5 || hit === 5 ? 0.25 : 0);
      if (tell === 2) for (const q of [-1, 1]) A.ell(c, pxo + 0.15 * u, q * 0.5 * u, 0.17, 0.17, 'rgba(255,255,255,.85)', '#7FB9C9', 0.04);
      if (tell === 5 || hit === 5) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 0.06; c.beginPath(); c.arc(pxo, 0, pr + 0.2 + 0.1 * Math.sin(t * 9), 0, 6.2832); c.stroke(); }
      A.ell(c, pxo, 0, pr, pr, '#FFFFFF', '#9CC7D6', 0.05); A.ell(c, pxo - pr * 0.3, -pr * 0.3, pr * 0.3, pr * 0.3, '#FFE9F4');
      c.restore();
    },
  });
})();
