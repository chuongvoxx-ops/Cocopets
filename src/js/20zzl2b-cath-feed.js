/* ---------- (v484 XU) CATH_FEED: the feeding cycle's four world pylons (Rift 12, The Cathedral of Uncreation) ----------
   The observatory's rule as a fight's counter, shared by Ulthess (20zzl2) and Orryg's second phase (20zzl3): ONE world overloads and
   its OUTPUT symbol brightens; the pet walks to the pylon of the world that CONSUMES that output and stands in its ring for a short
   channel (leaving pauses it, never undoes it); a correct channel drains the overload. A wrong pylon never drains and never punishes:
   it flashes amber, names the mismatch and (once an overload) pushes the clock back so the right pylon can still be reached. With an
   Echo the overload pulses twice: "1" drains on the first whole channel, "2" lands a fixed gap later and wants the pet still in the ring.
   Pure logic + drawing; the fight owns what a drain or a failure does (onDrain / onPulse / onFail / onWrong).
   The table is XC's (CATH.WORLDS / CATH.RES / CATH.icon) when it is there, the spec's own otherwise.
   Drawn on the GPU: the pylons as baked GLM pictures (a porcelain plinth, its world floating over it: XP's world models when they are
   there, this file's own four otherwise, materials 1590..1599 in XU-CATH-MAT), the rings, channel arcs, drain channel and pulses on
   the FGFX painter (XU-FX 1059 a pylon ring, 1060 a stream) through the rift's ground / over pass; a plain 2D drawing without WebGL. */
const CATH_FEED = (() => {
  const TAU = Math.PI * 2, cl = (x, a, b) => x < (a == null ? 0 : a) ? (a == null ? 0 : a) : x > (b == null ? 1 : b) ? (b == null ? 1 : b) : x, sm = u => { u = cl(u); return u * u * (3 - 2 * u); }, lerp = (a, b, u) => a + (b - a) * u;
  const ORDER = ['cinder', 'tide', 'prism', 'seed'];
  const TABLE = { cinder: { name: 'Cinder', consumes: 'growth', produces: 'heat' }, tide: { name: 'Tide', consumes: 'heat', produces: 'mist' }, prism: { name: 'Prism', consumes: 'mist', produces: 'light' }, seed: { name: 'Seed', consumes: 'light', produces: 'growth' } };
  const RES = { growth: { name: 'Growth', col: '#BFE39A' }, heat: { name: 'Heat', col: '#F0907F' }, mist: { name: 'Mist', col: '#9CF0DE' }, light: { name: 'Light', col: '#FFF1CF' } };
  const PAL = { bone: '#E5DFC9', plum: '#171222', gold: '#B89A60', goldHi: '#F0D9A0', mint: '#9CF0DE', coral: '#E58A87', amber: '#FFB45E', ink: '#0C0914' };
  const cath = () => { try { return typeof CATH !== 'undefined' && CATH ? CATH : null; } catch (e) { return null; } };
  const low = s => String(s || '').toLowerCase();
  function worldOf(w) { const T = TABLE[w] || TABLE.cinder, C = cath(); let W = null; try { const WS = C && C.WORLDS; W = WS && (Array.isArray(WS) ? WS.find(q => low(q.id || q.key || q.name) === w) : WS[w] || WS[T.name]); } catch (e) { W = null; }
    return W ? { name: W.name || T.name, consumes: low(W.consumes || W.eats || W.in) || T.consumes, produces: low(W.produces || W.makes || W.out) || T.produces } : T; }
  function resOf(r) { const T = RES[r] || RES.light, C = cath(); let Rr = null; try { const RS = C && C.RES; Rr = RS && (Array.isArray(RS) ? RS.find(q => low(q.id || q.key || q.name) === r) : RS[r] || RS[T.name]); } catch (e) { Rr = null; }
    return Rr ? { name: Rr.name || T.name, col: Rr.col || Rr.color || T.col } : T; }
  const outOf = w => worldOf(w).produces, inOf = w => worldOf(w).consumes;
  /* a resource's icon (XC's painter, or this file's four: a leaf, a flame, three drifts of vapour, a rayed star) */
  function icon(c, name, x, y, s, col) { const C = cath(); try { if (C && typeof C.icon === 'function') { C.icon(c, name, x, y, s, col); return; } } catch (e) { /* (its own below) */ }
    c.save(); c.translate(x, y); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = Math.max(1.2, s * 0.13); c.lineCap = 'round'; c.lineJoin = 'round';
    if (name === 'growth') { c.beginPath(); c.moveTo(0, s * 0.55); c.bezierCurveTo(-s * 0.75, s * 0.1, -s * 0.45, -s * 0.6, 0, -s * 0.62); c.bezierCurveTo(s * 0.45, -s * 0.6, s * 0.75, s * 0.1, 0, s * 0.55); c.globalAlpha *= 0.35; c.fill(); c.globalAlpha /= 0.35; c.stroke(); c.beginPath(); c.moveTo(0, s * 0.55); c.lineTo(0, -s * 0.3); c.stroke(); }
    else if (name === 'heat') { c.beginPath(); c.moveTo(0, -s * 0.66); c.bezierCurveTo(s * 0.1, -s * 0.2, s * 0.56, -s * 0.1, s * 0.4, s * 0.32); c.bezierCurveTo(s * 0.3, s * 0.62, -s * 0.3, s * 0.62, -s * 0.4, s * 0.32); c.bezierCurveTo(-s * 0.52, 0, -s * 0.16, -s * 0.12, 0, -s * 0.66); c.globalAlpha *= 0.35; c.fill(); c.globalAlpha /= 0.35; c.stroke(); }
    else if (name === 'mist') { for (let k = -1; k <= 1; k++) { const yy = k * s * 0.36, w = s * (k ? 0.5 : 0.62); c.beginPath(); c.moveTo(-w, yy); c.bezierCurveTo(-w * 0.4, yy - s * 0.24, w * 0.4, yy + s * 0.24, w, yy); c.stroke(); } }
    else { c.beginPath(); c.arc(0, 0, s * 0.24, 0, TAU); c.fill(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, r0 = s * 0.38, r1 = s * (k % 2 ? 0.54 : 0.68); c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.stroke(); } }
    c.restore(); }
  const rgba = (h, a) => { const n = parseInt(h.slice(1, 7), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`; };
  const font = () => (typeof arcFont !== 'undefined' ? arcFont : 'sans-serif');
  function word(c, s, x, y, px, col, w, al) { c.save(); c.font = `${w || 800} ${Math.max(7, Math.round(px))}px ${font()}`; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = Math.max(2, px * 0.28); c.strokeStyle = 'rgba(12,9,20,.82)'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); c.restore(); }
  /* an order badge: a small plum disc, a ring, the number (it marks sequence: it never ticks) */
  function badge(c, x, y, r, n, col, done) { c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = done ? rgba(PAL.mint, 0.9) : 'rgba(23,18,34,.86)'; c.fill(); c.lineWidth = Math.max(1.5, r * 0.16); c.strokeStyle = col; c.stroke();
    c.font = `900 ${Math.round(r * 1.25)}px ${font()}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = done ? PAL.ink : '#FFF6E0'; c.fillText(String(n), x, y + r * 0.06); c.restore(); }

  /* ======================= the GPU pictures: a plinth, the four worlds ======================= */
  const K3 = () => { try { return typeof AUR3 !== 'undefined' && typeof GLM !== 'undefined' && typeof GB_KIT !== 'undefined' ? { A: AUR3, K: GB_KIT } : null; } catch (e) { return null; } };
  const MT = { PORC: 1590, GOLD: 1591, BLACK: 1592, EYE: 1593, CINDER: 1595, TIDE: 1596, PRISM: 1597, SEED: 1598, LIGHT: 1599 };
  /* XP's world kit when it is there (CATH_TRIALS_GL.world: draw(c, id, x, y, r, o) a cached picture, parts(id, o) its GLM parts in a
     unit frame for a boss's own pass); this file's own four otherwise (window.__XU_WORLDS = 1 keeps this file's: tests) */
  const xpW = () => { try { if (typeof window !== 'undefined' && window.__XU_WORLDS) return null; const X = typeof CATH_TRIALS_GL !== 'undefined' ? CATH_TRIALS_GL : null; return X && X.world ? X.world : null; } catch (e) { return null; } };
  /* a world's GLM parts in a unit frame (body radius 1, z up): [{ mesh, o, R, s, glow, kind, fx }]; o = { glow 0..2 (1 working, 2 overloading), dim 0..1, t } */
  function worldParts(key, o) { o = o || {}; const W = xpW(); if (W && typeof W.parts === 'function') { try { const P = W.parts(key, o); if (P && P.length) return P; } catch (e) { /* (its own below) */ } }
    const g = model(); try { if (!g || !g.on()) return []; } catch (e) { return []; } const k3 = K3(), gl = o.glow == null ? 1 : o.glow;
    return [{ mesh: g.MESH['w_' + key], o: [0, 0, 0], R: k3.K.rotZ(key === 'tide' ? 0.6 : (o.t || 0) * 0.16 + ORDER.indexOf(key) * 1.3), s: 1, glow: 0.2 + Math.max(0, gl - 1) * 1.3, fx: Math.min(1, (o.dim || 0) * 0.9), kind: 0 }]; }
  function worldMesh(key, q) { q = q || 1; const B = GLM.builder(q), S = n => Math.max(8, Math.round(n * q));
    if (key === 'cinder') {   // a cracked ember shell: a dark globe in plates, one open seam round it (edge: how near the seam), shards lifted off it
      const nS = [0.34, 0.5, 0.8], seam = d => { const s = d[0] * nS[0] + d[1] * nS[1] + d[2] * nS[2] + 0.12 * Math.sin(d[0] * 5 + d[1] * 3); return Math.exp(-(s * s) / 0.012); };
      B.surf((u, v) => { const th = u * Math.PI, ph = v * TAU, d = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)], k = seam(d), pl = 0.035 * Math.sin(d[0] * 7 + 1) * Math.sin(d[1] * 6 + 2) * Math.sin(d[2] * 8), r = 0.97 + pl - 0.1 * k; return [d[0] * r, d[1] * r, d[2] * r]; }, S(26), S(40), () => MT.CINDER, { e: (u, v) => { const th = u * Math.PI, ph = v * TAU; return seam([Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)]); }, a: () => 1 });
      const rn = mulb(77); for (let i = 0; i < 7; i++) { const th = 0.5 + rn() * 2.1, ph = rn() * TAU, d = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)], c = d.map(x => x * (1.1 + rn() * 0.12)), s = 0.1 + rn() * 0.1, t1 = nrm(crs(d, [0.3, 0.2, 1])), t2 = crs(d, t1);
        B.push(t1.map(x => x * s), t2.map(x => x * s * (0.6 + rn() * 0.5)), d.map(x => x * s * 0.3), c); B.ell([0, 0, 0], [1, 1, 1], MT.CINDER + 0.1, { seg: 6, rings: 3 }); B.pop(); } }
    else if (key === 'tide') {   // an ocean inside a hollow bowl: a dark glazed bowl with a gold lip, the water in it, one curling wave
      B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]);
      B.lathe([[-0.78, 0.02], [-0.74, 0.3], [-0.55, 0.64], [-0.2, 0.9], [0.1, 0.99], [0.18, 1.0], [0.18, 1.0, MT.GOLD], [0.24, 0.985, MT.GOLD], [0.24, 0.93, MT.GOLD], [0.18, 0.92, MT.GOLD], [0.18, 0.92], [0.05, 0.9], [-0.2, 0.8], [-0.45, 0.55], [-0.6, 0.2], [-0.62, 0.0]], MT.TIDE, { seg: S(36) });
      B.pop();
      B.surf((u, v) => { const r = u * 0.915, ph = v * TAU, wv = 0.035 * Math.sin(r * 11 - ph * 2) * (1 - u) + 0.03 * Math.sin(ph * 5 + r * 6) * u; return [Math.cos(ph) * r, Math.sin(ph) * r, 0.04 + wv]; }, S(10), S(36), () => MT.TIDE + 0.1, { e: u => u, a: () => 0 });
      // the wave: a sheet rising from the water and curling over (edge across it, aux up it: foam toward 1)
      B.surf((u, v) => { const x = (u - 0.5) * 1.3, w = 1 - Math.pow(Math.abs(u - 0.5) * 2, 2.2), a = v * 3.6, R0 = 0.3 * w + 0.02, cx = -0.12 + 0.22 * w, cz = 0.06 + 0.46 * w; return [x * (1 - 0.25 * v), cx - Math.cos(a) * R0 * (1 - 0.35 * v) - 0.2, cz + Math.sin(a) * R0 * (1 - 0.3 * v) - 0.05 * v]; }, S(18), S(14), () => MT.TIDE + 0.1, { e: u => Math.abs(u - 0.5) * 2, a: (u, v) => 0.25 + 0.75 * v }); }
    else if (key === 'prism') {   // a faceted crystal globe: two six-sided points base to base, a girdle of small facets, two thin gold orbits
      B.crystal([0, 0, -0.02], [0, 0, 1.12], 0.62, MT.PRISM, { n: 6, belly: 0.22, base: 0.92, jit: 0.04, cap: false, rot: 0.2 });
      B.crystal([0, 0, 0.02], [0, 0, -0.92], 0.62, MT.PRISM, { n: 6, belly: 0.26, base: 0.92, jit: 0.04, cap: false, rot: 0.2 + Math.PI });
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.72, c = [Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0], t = [Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0.22]; B.crystal(c.map((x, i) => x - t[i] * 0.4), c.map((x, i) => x + t[i]), 0.09, MT.PRISM + 0.1, { n: 4, belly: 0.3, seed: k }); }
      B.push([1, 0, 0], [0, 0.94, 0.34], [0, -0.34, 0.94], [0, 0, 0.05]); B.tor([0, 0, 0], 1.0, 0.016, MT.GOLD + 0.3, { seg: S(48), rseg: 5 }); B.pop();
      B.push([0.9, 0, 0.44], [0, 1, 0], [-0.44, 0, 0.9], [0, 0, 0.05]); B.tor([0, 0, 0], 0.86, 0.013, MT.GOLD + 0.3, { seg: S(44), rseg: 5 }); B.pop(); }
    else {   // the sprouting seed: a pale lit core, a short stem, two broad leaves unfolding (edge across a leaf, aux along it)
      B.ell([0, 0, -0.38], [0.52, 0.52, 0.5], MT.SEED, { seg: S(22), rings: S(12) });
      B.tube([0, 0, 0.02], [0.03, 0, 0.42], 0.07, 0.045, MT.SEED + 0.2, { seg: 7, rings: 3, cap0: false });
      for (const sd of [-1, 1]) B.surf((u, v) => { const w = Math.sin(Math.PI * Math.pow(v, 0.75)) * (sd > 0 ? 0.36 : 0.3), x = (u - 0.5) * 2 * w, len = sd > 0 ? 1.0 : 0.82, a = v * 1.5, out = Math.sin(a) * len * 0.78, up = 0.42 + (1 - Math.cos(a)) * 0.0 + Math.sin(a * 1.15) * len * 0.52 - 0.22 * v * v, fold = 0.16 * (1 - Math.abs(u - 0.5) * 2) * -1 + 0.2 * Math.abs(u - 0.5); return [0.03 + sd * out, x, up + fold * 0.6]; }, S(8), S(14), () => MT.SEED + 0.1, { e: u => Math.abs(u - 0.5) * 2, a: (u, v) => v });
      B.push([1, 0, 0], [0, 0.97, 0.26], [0, -0.26, 0.97], [0, 0, -0.3]); B.tor([0, 0, 0], 0.82, 0.012, MT.GOLD + 0.3, { seg: S(40), rseg: 5 }); B.pop(); }
    return B.done(); }
  const mulb = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /* a pylon's plinth (tiles; z up): a porcelain foot, a waist in gold bands, a shallow dish whose light holds the world up */
  function plinthMesh(q) { const B = GLM.builder(q || 1); B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]);
    B.lathe([[0, 0.78], [0.1, 0.8], [0.16, 0.74], [0.16, 0.74, MT.GOLD], [0.22, 0.72, MT.GOLD], [0.22, 0.6, MT.GOLD], [0.22, 0.6], [0.34, 0.4], [0.62, 0.27], [0.62, 0.27, MT.GOLD], [0.7, 0.31, MT.GOLD], [0.76, 0.27, MT.GOLD], [0.76, 0.27], [0.9, 0.34], [1.02, 0.54], [1.08, 0.62], [1.08, 0.62, MT.GOLD], [1.12, 0.61, MT.GOLD], [1.12, 0.55, MT.GOLD], [1.12, 0.55, MT.LIGHT], [1.06, 0.3, MT.LIGHT], [1.04, 0.0, MT.LIGHT]], MT.PORC + 0.2, { seg: Math.round(28 * (q || 1)) });
    B.pop(); return B.done(); }
  let G = null;
  function model() { if (G) return G; const k = K3(); if (!k) return null; const A = k.A;
    try { if (A.LIGHT && !A.LIGHT.cathorr) A.LIGHT.cathorr = { lk: k.K.vnrm([-0.4, 0.42, 0.82]), ls: k.K.vnrm([0.2, 0.2, 0.96]), lr: k.K.vnrm([0.25, -0.88, 0.4]), key: [1.72, 1.64, 1.5], rim: [0.6, 1.25, 1.15] }; } catch (e) { /* (the cave's light) */ }
    G = A.model('CathFeed', () => { const o = { plinth: plinthMesh(1) }; for (const w of ORDER) o['w_' + w] = worldMesh(w, 0.8); return o; }); return G; }
  const gpuOK = () => { const g = model(); try { return !!(g && g.on()); } catch (e) { return false; } };
  function release() { try { if (G && G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in G.MESH) if (G.MESH[k]) GLM.free(G.MESH[k]); const k = K3(); if (k) k.A.dropPics(); } catch (e) { /* (nothing held) */ } }
  /* one pylon's picture at (X, Y) (its foot): baked once a zoom on the GPU (plinth; the world apart, so it can bob), else the plain 2D */
  function drawPylonAt(c, w, X, Y, T, t, o) { o = o || {}; const small = !!o.small, bob = Math.sin(t * 1.3 + ORDER.indexOf(w) * 1.7) * 0.07, wz = small ? 1.15 : 1.95, wr = small ? 0.5 : 0.62, al = o.alpha == null ? 1 : o.alpha;
    if (gpuOK()) { const k = K3(), A = k.A, I = k.K.I3(); let ok = true;
      try { if (!small) { const p = A.pic(c, G, 'plinth', T, () => [{ part: 'plinth', R: I, o: [0, 0, 0] }], 'cathorr'); if (p) A.blitPic(c, p, X, Y, al); else ok = false; }
        const XW = xpW(); if (XW && typeof XW.draw === 'function') { c.save(); c.globalAlpha *= al; XW.draw(c, w, X, Y - (wz + bob) * T, wr * T, { t, glow: o.glow == null ? 1 : o.glow, dim: o.dim ? 1 : 0, halo: false }); c.restore(); }
        else { const pw = A.pic(c, G, 'w_' + w, T, () => [{ part: 'w_' + w, R: k.K.rotZ(w === 'tide' ? 0.5 : 0.35), o: [0, 0, 0], s: wr, glow: 0.25 }], 'cathorr'); if (pw) A.blitPic(c, pw, X, Y - (wz + bob) * T, al * (o.dim ? 0.55 : 1)); else ok = false; } } catch (e) { ok = false; }
      if (ok) return true; }
    pylon2D(c, w, X, Y, T, t, small, bob, wz, wr, al, o.dim); return false; }
  function world2D(c, w, X, Y, r, t, dim) { try { if (typeof CATH_STAGES !== 'undefined' && CATH_STAGES && typeof CATH_STAGES.worldArt === 'function' && !(typeof window !== 'undefined' && window.__XU_WORLDS)) { CATH_STAGES.worldArt(c, w, X, Y, r, { t, glow: 1, dim: dim ? 1 : 0 }); return; } } catch (e) { /* (its own below) */ }
    c.save(); const g = c.createRadialGradient(X - r * 0.35, Y - r * 0.4, r * 0.1, X, Y, r);
    if (w === 'cinder') { g.addColorStop(0, '#5A4A48'); g.addColorStop(1, '#17101A'); c.fillStyle = g; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill(); c.strokeStyle = dim ? '#7A5A58' : '#FF8A66'; c.lineWidth = Math.max(1.5, r * 0.14); c.lineCap = 'round'; c.beginPath(); c.moveTo(X - r * 0.8, Y + r * 0.25); c.lineTo(X - r * 0.25, Y - r * 0.05); c.lineTo(X + r * 0.1, Y + r * 0.2); c.lineTo(X + r * 0.75, Y - r * 0.3); c.stroke(); }
    else if (w === 'tide') { c.fillStyle = '#2A3848'; c.beginPath(); c.arc(X, Y, r, 0, Math.PI); c.closePath(); c.fill(); c.fillStyle = dim ? '#5A7A80' : '#4FC8C0'; c.beginPath(); c.ellipse(X, Y, r, r * 0.32, 0, 0, TAU); c.fill(); c.strokeStyle = PAL.gold; c.lineWidth = Math.max(1, r * 0.08); c.stroke(); c.strokeStyle = '#E6FFFA'; c.beginPath(); c.arc(X + r * 0.1, Y - r * 0.3, r * 0.4, Math.PI * 0.9, Math.PI * 2.1); c.stroke(); }
    else if (w === 'prism') { c.fillStyle = dim ? '#8A929A' : '#DFF6FF'; c.beginPath(); c.moveTo(X, Y - r * 1.1); c.lineTo(X + r * 0.62, Y - r * 0.1); c.lineTo(X, Y + r); c.lineTo(X - r * 0.62, Y - r * 0.1); c.closePath(); c.fill(); c.strokeStyle = '#7FB8C8'; c.lineWidth = Math.max(1, r * 0.07); c.stroke(); c.beginPath(); c.moveTo(X, Y - r * 1.1); c.lineTo(X + r * 0.12, Y - r * 0.05); c.lineTo(X, Y + r); c.moveTo(X - r * 0.62, Y - r * 0.1); c.lineTo(X + r * 0.62, Y - r * 0.1); c.stroke(); }
    else { c.fillStyle = dim ? '#8A9A78' : '#D8F2A0'; c.beginPath(); c.arc(X, Y + r * 0.35, r * 0.55, 0, TAU); c.fill(); c.fillStyle = dim ? '#6A7A58' : '#7FC457'; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(X, Y - r * 0.05); c.bezierCurveTo(X + sd * r * 0.3, Y - r * 1.0, X + sd * r * 1.1, Y - r * 0.9, X + sd * r * 0.95, Y - r * 0.35); c.bezierCurveTo(X + sd * r * 0.6, Y - r * 0.1, X + sd * r * 0.2, Y - r * 0.05, X, Y - r * 0.05); c.fill(); } }
    c.restore(); }
  function pylon2D(c, w, X, Y, T, t, small, bob, wz, wr, al, dim) { c.save(); c.globalAlpha *= al;
    if (!small) { const g = c.createLinearGradient(X - T * 0.8, 0, X + T * 0.8, 0); g.addColorStop(0, '#F2ECD8'); g.addColorStop(0.6, '#D8D0B6'); g.addColorStop(1, '#9E957C'); c.fillStyle = g;
      c.beginPath(); c.moveTo(X - T * 0.8, Y); c.quadraticCurveTo(X - T * 0.32, Y - T * 0.35, X - T * 0.27, Y - T * 0.66); c.lineTo(X - T * 0.6, Y - T * 1.08); c.lineTo(X + T * 0.6, Y - T * 1.08); c.lineTo(X + T * 0.27, Y - T * 0.66); c.quadraticCurveTo(X + T * 0.32, Y - T * 0.35, X + T * 0.8, Y); c.closePath(); c.fill();
      c.fillStyle = PAL.gold; c.fillRect(X - T * 0.3, Y - T * 0.74, T * 0.6, T * 0.09); c.fillRect(X - T * 0.62, Y - T * 1.12, T * 1.24, T * 0.07); c.fillStyle = rgba(PAL.mint, 0.8); c.beginPath(); c.ellipse(X, Y - T * 1.1, T * 0.5, T * 0.12, 0, 0, TAU); c.fill(); }
    world2D(c, w, X, Y - (wz + bob) * T, wr * T, t, dim); c.restore(); }

  /* ======================= the kit ======================= */
  function make(o) { o = o || {}; const C = o.C || { x: 0, y: 0 }, r = o.r == null ? 6.4 : o.r, a0 = o.a0 == null ? -Math.PI / 2 : o.a0, ringR = o.ringR || 1.55, CH = o.channel || 2.2, GAP = o.echoGap || 2.0, HOLD = o.echoHold || 1.1, SPD = o.speed || 3.2;
    const pylons = (o.pylons || ORDER.map((w, i) => ({ w, x: C.x + Math.cos(a0 + i * TAU / 4) * r, y: C.y + Math.sin(a0 + i * TAU / 4) * r }))).map((p, i) => ({ i, w: p.w, x: p.x, y: p.y, ch: 0, lit: 0.25, wrong: 0, wrongT: 0, here: false, blocked: false, flash: 0, done: 0 }));
    const F = { o, C, ringR, channel: CH, pylons, ov: null, last: null, t: 0, small: !!o.small, msg: null, pulses: [], stat: { starts: 0, drains: 0, fails: 0, wrongs: 0, pulses: 0, pushed: 0 } };
    const live = () => !!(F.ov && (F.ov.st === 'charge' || F.ov.st === 'echo'));
    const call = (k, ...a) => { const f = o[k]; if (typeof f === 'function') { try { f(F, ...a); } catch (e) { if (typeof console !== 'undefined') console.warn('CATH_FEED ' + k, e); } } };
    F.live = live; F.outOf = outOf; F.inOf = inOf; F.worldOf = worldOf; F.resOf = resOf;
    F.consumerOf = res => pylons.findIndex(p => inOf(p.w) === res);
    F.need = () => (live() ? F.ov.need : -1);
    F.safe = (x, y, pad) => { if (!live()) return false; const p = pylons[F.ov.need]; return !!p && Math.hypot(x - p.x, y - p.y) < ringR + (pad || 0); };
    F.start = (w, q) => { if (live()) return null; q = q || {}; const out = outOf(w), need = F.consumerOf(out), lead = q.lead || o.lead || 7;
      const ov = { w, out, need, t: 0, lead, lead0: lead, st: 'charge', n: 1, echo: !!q.echo, ch: 0, ch2: 0, echoT: 0, wrongAt: -1, pushed: false, k: 0, dim: 0, doneT: 0, held: false };
      for (const p of pylons) { p.ch = 0; p.wrong = 0; p.wrongT = 0; p.done = 0; } F.ov = ov; F.msg = null; F.stat.starts++; return ov; };
    F.cancel = () => { if (F.ov) { F.last = F.ov; F.ov = null; } for (const p of pylons) { p.ch = 0; p.wrong = 0; p.done = 0; } F.msg = null; };
    function drained(ov) { ov.st = 'drained'; ov.doneT = 0; F.stat.drains++; const p = pylons[ov.need]; if (p) { p.done = 1; p.flash = 1; } call('onDrain', ov); }
    function failed(ov) { ov.st = 'failed'; ov.doneT = 0; F.stat.fails++; call('onFail', ov); }
    F.update = (dt, me) => { F.t += dt; const ov = F.ov, on = live();
      for (const p of pylons) { p.blocked = !!(o.blocked && o.blocked(p.i)); p.here = !!me && !me.dead && Math.hypot(me.x - p.x, me.y - p.y) < ringR + (me.r || 0.4) * 0.25;
        p.flash = Math.max(0, p.flash - dt * 1.5); p.wrong = Math.max(0, p.wrong - dt * 0.55); p.lit += ((on ? 1 : 0.25) - p.lit) * Math.min(1, dt * 5); if (!p.here) p.wrongT = 0; if (!on) p.done = Math.max(0, p.done - dt * 0.4); }
      for (let i = F.pulses.length - 1; i >= 0; i--) if ((F.pulses[i].t += dt) > 0.9) F.pulses.splice(i, 1);
      if (F.msg && (F.msg.t += dt) > 2.6) F.msg = null;
      if (!ov) return;
      if (!on) { ov.doneT += dt; ov.k = Math.max(0, ov.k - dt * 1.6); if (ov.st === 'drained') ov.dim = Math.min(1, ov.dim + dt * 1.4); if (ov.doneT > (ov.st === 'drained' ? 1.6 : 1.0)) { F.last = ov; F.ov = null; for (const p of pylons) p.ch = 0; } return; }
      const need = pylons[ov.need]; ov.k = Math.min(1, ov.k + dt * 1.4); ov.held = !!(need && need.here && !need.blocked);
      // a wrong ring: named after half a second in it, never punished; once an overload the clock is pushed back so the right one is still in reach
      for (const p of pylons) if (p.here && !p.blocked && p.i !== ov.need) { p.wrongT += dt; if (p.wrongT > 0.5 && ov.wrongAt !== p.i) { ov.wrongAt = p.i; p.wrong = 1; F.stat.wrongs++;
        F.msg = { t: 0, i: p.i, text: `${worldOf(p.w).name.toUpperCase()} takes ${resOf(inOf(p.w)).name.toUpperCase()} · this is ${resOf(ov.out).name.toUpperCase()}` };
        if (!ov.pushed && need && ov.st === 'charge') { ov.pushed = true; const wantT = Math.hypot(need.x - p.x, need.y - p.y) / SPD + CH * (1 - ov.ch) + 1.6; if (ov.lead - ov.t < wantT) { ov.lead = ov.t + wantT; F.stat.pushed++; } }
        call('onWrong', ov, p.i); } }
      if (ov.st === 'charge') {
        if (!(need && need.blocked)) ov.t += dt;   // (a tethered support: the clock waits with the channel)
        if (ov.held) { ov.ch = Math.min(1, ov.ch + dt / CH); need.ch = ov.ch; if (ov.t > ov.lead) ov.t = ov.lead; }   // (no resolution on a control during its channel: the overload strains while the pet holds the right ring)
        if (ov.ch >= 1) { F.stat.pulses++; F.pulses.push({ i: ov.need, t: 0, n: 1 }); need.flash = 1; call('onPulse', ov, 1); if (ov.echo) { ov.st = 'echo'; ov.n = 2; ov.echoT = 0; ov.ch2 = 0; } else drained(ov); }
        else if (ov.t >= ov.lead && !ov.held) failed(ov); }
      else { ov.echoT += dt; if (ov.held) ov.ch2 = Math.min(1, ov.ch2 + dt / HOLD); if (need) need.ch = ov.ch2;
        if (ov.echoT >= GAP) { if (ov.ch2 >= 0.999 || (ov.held && ov.ch2 > 0.8)) { F.stat.pulses++; F.pulses.push({ i: ov.need, t: 0, n: 2 }); call('onPulse', ov, 2); drained(ov); } else failed(ov); } } };
    /* ---- the pieces ---- */
    F.props = () => pylons.map(p => ({ kind: 'feedpylon', i: p.i, w: p.w, x: p.x, y: p.y + 0.05, s: 1 }));
    F.drawPylon = (c, p, X, Y, T, t) => { const q = pylons[p.i] || p; return drawPylonAt(c, q.w, X, Y, T, t, { small: F.small }); };
    F.objs = H => pylons.map(p => H.obj({ x: p.x, y: p.y + 0.05, kind: 'feedpylon', r: 0.1, h: 3, label: '', draw(c, Xs, Ys, T) { drawPylonAt(c, p.w, Xs, Ys, T, F.t, { small: F.small }); } }));
    const srcOf = (ov, V) => { let s = null; try { s = o.src ? o.src(ov.w) : null; } catch (e) { s = null; } if (!s) { const p = pylons[ORDER.indexOf(ov.w)] || pylons[0]; s = { x: p.x, y: p.y, z: 4 }; } return { X: V.sx(s.x), Y: V.sy(s.y) - (s.z || 0) * V.T, s }; };
    const stateOf = (p, ov, on) => p.blocked ? 5 : p.wrong > 0.02 ? 3 : on && p.here && p.i === ov.need ? 2 : p.done > 0.02 ? 4 : on ? 1 : 0;
    const topOf = (p, V) => V.sy(p.y) - (F.small ? 1.15 : 1.95) * V.T;
    /* the floor: each pylon's ring (XU-FX 1059), the pool of light under the world that is asked */
    F.layGround = (Q, V) => { const T = V.T, ov = F.ov, on = live(); let n = 0;
      for (const p of pylons) { const X = V.sx(p.x), Y = V.sy(p.y), st = stateOf(p, ov, on), R = ringR * T / 0.9, col = st === 3 ? PAL.amber : st === 5 ? PAL.coral : st === 2 || st === 4 ? PAL.mint : PAL.goldHi;
        Q.quad(1059, X, Y, R, 0, 0, R, col, 1, cl(on && p.i === ov.need ? p.ch : 0), st, p.lit); n++;
        if (p.flash > 0.02) { Q.glow(X, Y, ringR * T * (1.6 + (1 - p.flash) * 1.4), PAL.mint, 0.5 * p.flash); n++; } }
      return n; };
    /* the air: the drain channel from the overloading world down to the ring that takes it (XU-FX 1060), the output's glow, the pulses */
    F.layOver = (Q, V) => { const T = V.T, ov = F.ov; let n = 0; if (!ov) return 0; const S = srcOf(ov, V), rc = resOf(ov.out).col, on = live(), pu = 0.5 + 0.5 * Math.sin(V.t * 6);
      if (ov.k > 0.02) { Q.glow(S.X, S.Y, T * (2.1 + 0.4 * pu), rc, 0.42 * ov.k * (1 - ov.dim)); Q.ring(S.X, S.Y, T * (1.5 + 0.5 * ((V.t * 0.6) % 1)), rc, 0.4 * ov.k * (1 - ((V.t * 0.6) % 1)) * (1 - ov.dim), T * 0.12); n += 2; }
      const p = pylons[ov.need]; if (p && ((on && ov.held) || ov.st === 'drained')) { const X = V.sx(p.x), Y = topOf(p, V), k = ov.st === 'drained' ? 1 - sm(ov.doneT / 1.2) : ov.st === 'echo' ? 0.55 + 0.45 * ov.ch2 : 0.3 + 0.7 * ov.ch, dx = (X - S.X) / 2, dy = (Y - S.Y) / 2, L = Math.hypot(dx, dy) || 1, w = T * 0.55;
        if (k > 0.02) { Q.quad(1060, S.X + dx, S.Y + dy, -dy / L * w, dx / L * w, dx, dy, rc, 1, k, (p.i * 7.3) % 40, ov.st === 'drained' ? 1 : 0); Q.glow(X, Y, T * 1.2, rc, 0.4 * k); n += 2; } }
      for (const q of F.pulses) { const pp = pylons[q.i], X = V.sx(pp.x), Y = V.sy(pp.y), u = q.t / 0.9; Q.ring(X, Y, T * (ringR + u * 2.6), PAL.mint, 0.75 * (1 - u), T * 0.22); Q.glow(X, topOf(pp, V), T * (1 + u), '#FFFFFF', 0.5 * (1 - u)); n += 2; }
      return n; };
    /* the words and icons (2D, after the pass): each pylon's plate (what its world takes and gives), the output symbol over the
       overloading world, the order badges over the receiver once the pet has found it, a wrong ring's reason */
    F.labels = (c, V) => { const T = V.T, ov = F.ov, on = live(), fs = Math.max(7.5, T * 0.3);
      for (const p of pylons) { const X = V.sx(p.x), Y = V.sy(p.y) + (ringR + 0.42) * T, W = worldOf(p.w), ri = resOf(W.consumes), ro = resOf(W.produces), a = 0.55 + 0.45 * p.lit, s = Math.max(5, T * 0.26);
        c.save(); c.globalAlpha = a; word(c, W.name.toUpperCase(), X, Y, fs, p.wrong > 0.02 ? PAL.amber : PAL.bone, 800);
        const y2 = Y + fs * 1.25; icon(c, W.consumes, X - s * 1.7, y2, s, ri.col); c.strokeStyle = rgba(PAL.goldHi, 0.9); c.lineWidth = Math.max(1, T * 0.045); c.beginPath(); c.moveTo(X - s * 0.6, y2); c.lineTo(X + s * 0.6, y2); c.moveTo(X + s * 0.25, y2 - s * 0.3); c.lineTo(X + s * 0.6, y2); c.lineTo(X + s * 0.25, y2 + s * 0.3); c.stroke(); icon(c, W.produces, X + s * 1.7, y2, s, ro.col); c.restore();
        if (p.blocked) word(c, 'TETHERED', X, V.sy(p.y) - (ringR + 0.3) * T, fs * 0.9, PAL.coral, 800); }
      if (F.msg) { const p = pylons[F.msg.i], a = cl(F.msg.t / 0.15) * cl((2.6 - F.msg.t) / 0.5); c.save(); c.globalAlpha = a; word(c, F.msg.text, V.sx(p.x), topOf(p, V) - T * 1.15, Math.max(8, T * 0.32), PAL.amber, 800); c.restore(); }
      if (!ov) return; const S = srcOf(ov, V), R = resOf(ov.out), k = ov.k * (1 - ov.dim);
      // (the overloading world may hang far off the screen: its output symbol is then held at the view's edge nearest it, an arrow toward it)
      let pin = null; try { const m = c.getTransform(), inv = 1 / Math.max(1e-6, Math.hypot(m.a, m.b)), x0 = -m.e * inv, y0 = -m.f * inv, x1 = x0 + c.canvas.width * inv, y1 = y0 + c.canvas.height * inv, mg = T * 2.4, top = y0 + Math.max(mg, (y1 - y0) * 0.16), X2 = Math.min(x1 - mg, Math.max(x0 + mg, S.X)), Y2 = Math.min(y1 - mg * 1.6, Math.max(top, S.Y)); if (Math.hypot(X2 - S.X, Y2 - S.Y) > T * 0.5) { pin = { a: Math.atan2(S.Y - Y2, S.X - X2) }; S.X = X2; S.Y = Y2; } } catch (e) { pin = null; }
      if (k > 0.03) { const s = T * (0.62 + 0.06 * Math.sin(V.t * 6)); c.save(); c.globalAlpha = cl(k * 1.2); c.beginPath(); c.arc(S.X, S.Y, s * 1.25, 0, TAU); c.fillStyle = 'rgba(23,18,34,.78)'; c.fill(); c.lineWidth = Math.max(1.5, T * 0.07); c.strokeStyle = R.col; c.stroke(); icon(c, ov.out, S.X, S.Y, s, R.col);
        word(c, (pin ? worldOf(ov.w).name.toUpperCase() + ' · ' : '') + R.name.toUpperCase(), S.X, S.Y + s * 1.9, Math.max(8, T * 0.32), R.col, 900);
        if (pin) { const ax = S.X + Math.cos(pin.a) * s * 1.75, ay = S.Y + Math.sin(pin.a) * s * 1.75; c.fillStyle = R.col; c.beginPath(); c.moveTo(ax + Math.cos(pin.a) * s * 0.5, ay + Math.sin(pin.a) * s * 0.5); c.lineTo(ax + Math.cos(pin.a + 2.4) * s * 0.4, ay + Math.sin(pin.a + 2.4) * s * 0.4); c.lineTo(ax + Math.cos(pin.a - 2.4) * s * 0.4, ay + Math.sin(pin.a - 2.4) * s * 0.4); c.closePath(); c.fill(); }
        if (ov.echo) { const bx = S.X + s * 1.9, by = S.Y - s * 0.9, br = Math.max(5, T * 0.26); badge(c, bx, by, br, 1, PAL.goldHi, ov.st !== 'charge'); badge(c, bx + br * 2.3, by, br, 2, PAL.goldHi, ov.st === 'drained'); } c.restore(); }
      const p = pylons[ov.need]; if (ov.echo && p && (ov.ch > 0.02 || ov.st !== 'charge') && ov.st !== 'failed') { const X = V.sx(p.x), Y = topOf(p, V) - T * 1.0, br = Math.max(6, T * 0.34); badge(c, X - br * 1.2, Y, br, 1, PAL.goldHi, ov.st !== 'charge'); badge(c, X + br * 1.2, Y, br, 2, ov.st === 'echo' ? '#FFFFFF' : PAL.goldHi, ov.st === 'drained'); } };
    /* the whole of it in plain 2D (no WebGL): rings, channel arcs, the channel's line, the pulses, then the labels */
    F.drawGround = (c, V) => { const T = V.T, ov = F.ov, on = live(); c.save(); c.lineCap = 'round';
      for (const p of pylons) { const X = V.sx(p.x), Y = V.sy(p.y), st = stateOf(p, ov, on), R = ringR * T, col = st === 3 ? PAL.amber : st === 5 ? PAL.coral : st === 2 || st === 4 ? PAL.mint : PAL.goldHi;
        c.beginPath(); c.arc(X, Y, R, 0, TAU); c.fillStyle = rgba(col, st === 3 ? 0.16 * p.wrong : st === 4 ? 0.16 * p.done : 0.05 * p.lit); c.fill(); c.lineWidth = Math.max(1.5, T * 0.07); c.strokeStyle = rgba(col, 0.35 + 0.5 * p.lit); if (st === 1 || st === 5) c.setLineDash([T * 0.3, T * 0.2]); c.stroke(); c.setLineDash([]);
        if (on && p.i === ov.need && p.ch > 0.01) { c.beginPath(); c.arc(X, Y, R, -Math.PI / 2, -Math.PI / 2 + TAU * cl(p.ch)); c.lineWidth = Math.max(3, T * 0.16); c.strokeStyle = PAL.mint; c.stroke(); } }
      c.restore(); };
    F.drawOver = (c, V) => { const T = V.T, ov = F.ov, on = live(); if (ov) { const S = srcOf(ov, V), rc = resOf(ov.out).col, p = pylons[ov.need]; c.save(); c.lineCap = 'round';
        if (p && ((on && ov.held) || ov.st === 'drained')) { const k = ov.st === 'drained' ? 1 - sm(ov.doneT / 1.2) : 0.4 + 0.6 * ov.ch; c.globalAlpha = k; c.strokeStyle = rc; c.lineWidth = Math.max(2, T * 0.18); c.setLineDash([T * 0.4, T * 0.25]); c.lineDashOffset = -V.t * T * 3; c.beginPath(); c.moveTo(S.X, S.Y); c.lineTo(V.sx(p.x), topOf(p, V)); c.stroke(); c.setLineDash([]); }
        for (const q of F.pulses) { const pp = pylons[q.i], u = q.t / 0.9; c.globalAlpha = 1 - u; c.strokeStyle = PAL.mint; c.lineWidth = Math.max(2, T * 0.12); c.beginPath(); c.arc(V.sx(pp.x), V.sy(pp.y), T * (ringR + u * 2.6), 0, TAU); c.stroke(); }
        c.restore(); }
      F.labels(c, V); };
    F.release = release;
    return F; }
  return { make, ORDER, TABLE, RES, PAL, MT, worldOf, resOf, outOf, inOf, icon, word, badge, worldMesh, worldParts, plinthMesh, drawPylonAt, world2D, gpuOK, release, get G() { return G; } };
})();
