/* ---------- v619 BIG: RIFT 8 AND 9 IN BIG, SPECIALLY DESIGNED AREAS (the user, 2026-12-21: "I need more expansive big areas and
   more specially designed areas like rift 13 though instead of smaller islands like rift 2 and 3. I still want multiple areas
   connected by the transitional devices").
   For the six fight lands of Rift 8 (mare, shafts, innertide) and Rift 9 (cloister, courtyard, sanctuary) the island stage's floor is
   no longer grown from small rooms: a modest start landing and three big set pieces, each drawn here in code (a crater rim round its
   pit, an avenue of obelisks ending in a plaza, a spiral walkway round a shaft, a court with the great dome at its heart, ...), are
   turned and mirrored by the seed, laid out over the abyss seven to eleven tiles apart and handed to the floor generator (20a,
   F.layout) as its rooms. Each set piece is one island of the island stage (20zzk3d: build), so its devices join them; inside, it is
   cut into a few rooms (nearest of a few far-apart seeds, walking) so the floor's packs spread over it. The set pieces place their
   own landmark props and a lighter scatter; their edges are shaped only mildly (M.design.wild per island). On first stepping into a
   set piece its name shows once as a small banner. window.__R89_AREAS = 0: the old grown islands ---------- */
const R89_AREAS = (() => {
  const HAS_W = typeof window !== 'undefined', TAU = Math.PI * 2;
  const LANDS = { mare: 'moon', shafts: 'moon', innertide: 'moon', cloister: 'basilica', courtyard: 'basilica', sanctuary: 'basilica' };
  const want = F => !!(F && LANDS[F.biome] && F.rift && F.rift.id === LANDS[F.biome] && F.rift.kind === 'fight' && !(HAS_W && window.__R89_AREAS === 0));
  const COL = { mare: '#E4E6EC', shafts: '#C9BCFF', innertide: '#FFE08A', cloister: '#EDE3C8', courtyard: '#C9C5EC', sanctuary: '#F0B0A0' };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* ================= the drawing kit (a set piece's own grid: 0 void, 1 floor, 2 bridge) ================= */
  function area(W, H, name) { return { W, H, g: new Uint8Array(W * H), props: [], name, wild: 0.1, exit: null, turn: true, flip: true }; }
  const put = (a, x, y, v) => { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < a.W && y < a.H) a.g[y * a.W + x] = v; };
  const at = (a, x, y) => (x < 0 || y < 0 || x >= a.W || y >= a.H) ? 0 : a.g[y * a.W + x];
  const rect = (a, x0, y0, x1, y1, v) => { for (let y = Math.round(y0); y <= Math.round(y1); y++) for (let x = Math.round(x0); x <= Math.round(x1); x++) put(a, x, y, v); };
  const disc = (a, cx, cy, r, v, r0) => { for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d <= r && (!r0 || d >= r0)) put(a, x, y, v); } };
  const cap = (a, x0, y0, x1, y1, w, v) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1; for (let i = 0; i <= n; i++) { const u = i / n; disc(a, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, w / 2, v); } };
  const ellipse = (a, cx, cy, rx, ry, v) => { for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) { const u = (x + 0.5 - cx) / rx, w = (y + 0.5 - cy) / ry; if (u * u + w * w <= 1) put(a, x, y, v); } };
  /* a lobed blob: a disc whose radius swells and dips round it (two waves of random phase) */
  const lobed = (a, cx, cy, r, R, amp, v) => { const p1 = R() * TAU, p2 = R() * TAU, n1 = 2 + Math.floor(R() * 3), n2 = n1 + 2 + Math.floor(R() * 2);
    for (let y = Math.floor(cy - r * (1 + amp) - 1); y <= Math.ceil(cy + r * (1 + amp) + 1); y++) for (let x = Math.floor(cx - r * (1 + amp) - 1); x <= Math.ceil(cx + r * (1 + amp) + 1); x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, t = Math.atan2(dy, dx), rr = r * (1 + amp * (0.65 * Math.sin(n1 * t + p1) + 0.35 * Math.sin(n2 * t + p2))); if (Math.hypot(dx, dy) <= rr) put(a, x, y, v); } };
  /* a rotated box (the Shard Field's angular plates) */
  const obox = (a, cx, cy, hw, hh, ang, v) => { const c = Math.cos(ang), s = Math.sin(ang), R0 = Math.hypot(hw, hh) + 1;
    for (let y = Math.floor(cy - R0); y <= Math.ceil(cy + R0); y++) for (let x = Math.floor(cx - R0); x <= Math.ceil(cx + R0); x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = dx * c + dy * s, w = -dx * s + dy * c; if (Math.abs(u) <= hw && Math.abs(w) <= hh) put(a, x, y, v); } };
  const prop = (a, x, y, k, big) => { a.props.push({ x: Math.floor(x), y: Math.floor(y), k, big: !!big }); };
  const pick = (R, L) => L[Math.floor(R() * L.length)];
  const count = a => { let n = 0; for (let i = 0; i < a.g.length; i++) if (a.g[i]) n++; return n; };
  /* connected (walking, four ways) over the floor and bridges, with the tiles in 'block' (a Set) treated as solid */
  function connected(a, block) { const W = a.W, N = W * a.H; let s0 = -1, tot = 0; for (let k = 0; k < N; k++) if (a.g[k] && !(block && block.has(k))) { tot++; if (s0 < 0) s0 = k; } if (s0 < 0) return true;
    const seen = new Uint8Array(N), q = [s0]; seen[s0] = 1; for (let h = 0; h < q.length; h++) { const k = q[h], x = k % W; for (const d of [1, -1, W, -W]) { const kk = k + d; if (kk < 0 || kk >= N || (d === 1 && x === W - 1) || (d === -1 && x === 0)) continue; if (!seen[kk] && a.g[kk] && !(block && block.has(kk))) { seen[kk] = 1; q.push(kk); } } }
    return q.length === tot; }
  /* a void cut into the floor only where it leaves the floor in one piece (craters, cracks, pools) */
  function hole(a, draw) { const old = a.g.slice(); draw(); if (!connected(a)) { a.g.set(old); return false; } return true; }
  /* the distance (tiles, four ways) from each floor tile to the void */
  function edgeDist(a) { const W = a.W, N = W * a.H, d = new Int16Array(N).fill(99), q = []; for (let k = 0; k < N; k++) if (!a.g[k]) { d[k] = 0; q.push(k); }
    for (let y = 0; y < a.H; y++) for (let x = 0; x < W; x++) if (a.g[y * W + x] && (x === 0 || y === 0 || x === W - 1 || y === a.H - 1)) { d[y * W + x] = 1; q.push(y * W + x); }
    for (let h = 0; h < q.length; h++) { const k = q[h], x = k % W; for (const dd of [1, -1, W, -W]) { const kk = k + dd; if (kk < 0 || kk >= N || (dd === 1 && x === W - 1) || (dd === -1 && x === 0)) continue; if (d[kk] > d[k] + 1) { d[kk] = d[k] + 1; q.push(kk); } } } return d; }
  /* a light scatter of the land's own props over the open floor (not by the edge, apart from everything else) */
  function scatter(a, R, n, kinds, o) { o = o || {}; const ed = edgeDist(a), W = a.W, minE = o.minE != null ? o.minE : 2, sep = o.sep || 3; let put0 = 0;
    for (let j = 0; j < n * 30 && put0 < n; j++) { const x = Math.floor(R() * a.W), y = Math.floor(R() * a.H), k = y * W + x; if (a.g[k] !== 1 || ed[k] < minE || (o.maxE && ed[k] > o.maxE)) continue;
      if (a.props.some(p => Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) < (p.big ? sep + 1 : sep))) continue; if (o.not && o.not(x, y)) continue; prop(a, x, y, pick(R, kinds)); put0++; } }
  /* props round a set piece's rim: every 'every' tiles along each edge run (by angle round cx, cy), one tile in */
  function rimLine(a, R, kinds, every, o) { o = o || {}; const ed = edgeDist(a), W = a.W, cx = o.cx != null ? o.cx : a.W / 2, cy = o.cy != null ? o.cy : a.H / 2, ring = [];
    for (let k = 0; k < a.g.length; k++) if (a.g[k] === 1 && ed[k] === (o.depth || 1)) { const x = k % W, y = (k / W) | 0; if (o.only && !o.only(x, y)) continue; ring.push({ x, y, t: Math.atan2(y + 0.5 - cy, x + 0.5 - cx) }); }
    ring.sort((p, q) => p.t - q.t); let last = null, n = 0;
    for (const p of ring) { if (last && Math.hypot(p.x - last.x, p.y - last.y) < every) continue; if (a.props.some(q => Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y)) < (q.big ? 3 : 2))) continue; prop(a, p.x, p.y, typeof kinds === 'function' ? kinds(n, p) : pick(R, kinds)); last = p; n++; } }

  /* ================= the set pieces ================= */
  const D = {};
  /* ---- Rift 8, the Mare of Ash ---- */
  D.crater = R => { const a = area(40, 40, 'The Great Crater Rim'), cx = 20, cy = 20, r = 12.6 + R() * 0.8, r0 = 6.9 + R() * 0.7;
    disc(a, cx, cy, r, 1, r0);
    const t0 = R() * TAU, ter = [t0, t0 + 2.1 + R() * 0.4, t0 + 4.1 + R() * 0.4];
    for (const t of ter) disc(a, cx + Math.cos(t) * (r - 0.3), cy + Math.sin(t) * (r - 0.3), 3.1 + R() * 0.6, 1);   // (three terraces swelling out of the rim)
    const ts = t0 + 1.05 + R() * 0.3;   // (the Lookout: a spur of rock out over the pit, a moonspire at its tip)
    const sx = cx + Math.cos(ts) * 3.1, sy = cy + Math.sin(ts) * 3.1; cap(a, cx + Math.cos(ts) * (r0 + 0.5), cy + Math.sin(ts) * (r0 + 0.5), sx, sy, 3.2, 1); disc(a, sx, sy, 2.1, 1);
    prop(a, sx, sy, 'moonspire', true);
    for (let i = 0; i < 7; i++) { const t = ts + (i + 0.5) / 7 * TAU; if (Math.abs(Math.atan2(Math.sin(t - ts), Math.cos(t - ts))) < 0.5) continue; prop(a, cx + Math.cos(t) * (r0 + 1.0), cy + Math.sin(t) * (r0 + 1.0), 'geodecleft'); }
    for (const t of ter) prop(a, cx + Math.cos(t) * (r + 0.9), cy + Math.sin(t) * (r + 0.9), 'obelisk', true);
    rimLine(a, R, ['moonrock', 'moonrock', 'moonspire'], 6, { cx, cy, only: (x, y) => Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > r - 0.5 });
    a.wild = 0.4; a.exit = { x: sx + Math.cos(ts) * 1.8, y: sy + Math.sin(ts) * 1.8 }; return a; };
  D.avenue = R => { const L = 22 + Math.floor(R() * 6), pr = 8 + R() * 0.8, a = area(L + 8 + Math.ceil(pr * 2) + 2, 24, 'The Obelisk Avenue'), cy = 11.5;
    rect(a, 1, cy - 6, 6, cy + 5, 1); rect(a, 0, cy - 4, 1, cy + 3, 1);   // (the forecourt the avenue sets out from)
    rect(a, 6, cy - 3.5, 6 + L, cy + 2.5, 1);   // (the causeway, seven wide)
    const px = 6 + L + pr - 1.5; disc(a, px, cy, pr, 1);
    for (let x = 8; x <= 6 + L - 1; x += 3) { prop(a, x, cy - 3.5, 'obelisk'); prop(a, x, cy + 2.5, 'obelisk'); }   // (the two rows of obelisks)
    prop(a, px, cy, 'moonspire', true); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU + Math.PI / 6; prop(a, px + Math.cos(t) * (pr - 2.6), cy + Math.sin(t) * (pr - 2.6), i % 2 ? 'moonrock' : 'geodecleft'); }
    prop(a, 2, cy - 5, 'moonrock'); prop(a, 2, cy + 4, 'moonrock');
    a.wild = 0.15; a.exit = { x: px - 3.5, y: cy + 0.5 }; return a; };
  D.dunes = R => { let a; for (let tr = 0; tr < 8; tr++) { a = area(42, 34, 'The Ash Dunes');
      let x = 7, y = 17 + (R() - 0.5) * 6, h = (R() - 0.5) * 0.8;
      for (let i = 0; i < 6; i++) { lobed(a, x, y, 5.2 + R() * 1.8, R, 0.2, 1); h += (R() - 0.5) * 1.1; h = clamp(h, -0.9, 0.9); x += 4.6 + R() * 0.8; y = clamp(y + Math.sin(h) * 4.5, 9, 25); }
      for (let i = 0; i < 2; i++) lobed(a, 10 + R() * 22, 8 + R() * 18, 3.5 + R() * 1.5, R, 0.25, 1);   // (side swells)
      const n = count(a); if (n >= 480 && n <= 640) break; }
    const ed = edgeDist(a), holes = [];
    for (let j = 0; j < 80 && holes.length < 6; j++) { const hx = 4 + R() * (a.W - 8), hy = 4 + R() * (a.H - 8), hr = 1.7 + R() * 0.8, k = Math.floor(hy) * a.W + Math.floor(hx);
      if (a.g[k] !== 1 || ed[k] < hr + 3 || holes.some(q => Math.hypot(q.x - hx, q.y - hy) < q.r + hr + 4)) continue; if (hole(a, () => disc(a, hx, hy, hr, 0))) holes.push({ x: hx, y: hy, r: hr }); }   // (small craters pocking the field)
    for (const q of holes) if (R() < 0.6) { const t = R() * TAU; prop(a, q.x + Math.cos(t) * (q.r + 1.3), q.y + Math.sin(t) * (q.r + 1.3), 'moonrock'); }
    scatter(a, R, 5, ['moonspire'], { minE: 3, sep: 6 }); scatter(a, R, 3, ['obelisk', 'geodecleft'], { minE: 2, sep: 5 }); scatter(a, R, 7, ['moonrock', 'moonrock', 'geodecleft'], { minE: 1, sep: 3 });
    a.wild = 0.85; return a; };
  /* ---- Rift 8, the Hollow Shafts ---- */
  D.spiral = R => { const a = area(46, 46, 'The Spiral Shaft'), cx = 23, cy = 23, r0 = 7.4, pitch = 7.4, turns = 1.22 + R() * 0.08, hw = 2.25, t0 = R() * TAU, dir = R() < 0.5 ? 1 : -1;
    const P = t => ({ x: cx + Math.cos(t0 + dir * t) * (r0 + pitch * t / TAU), y: cy + Math.sin(t0 + dir * t) * (r0 + pitch * t / TAU) });
    for (let t = 0; t <= turns * TAU; t += 0.04) { const p = P(t); disc(a, p.x, p.y, hw, 1); }
    const pin = P(0); disc(a, cx + (pin.x - cx) * 0.97, cy + (pin.y - cy) * 0.97, 3.0, 1);   // (the heart: a ledge over the shaft at the spiral's foot)
    const pe = P(turns * TAU); disc(a, pe.x, pe.y, 4.4, 1);   // (the broad landing at its top)
    disc(a, cx, cy, 4.3, 0);   // (the shaft itself, bottomless)
    for (let t = 0.9; t < turns * TAU - 0.6; t += 0.9 * 7.4 / (r0 + pitch * t / TAU)) { const p = P(t), q = { x: p.x + (cx - p.x) / Math.hypot(cx - p.x, cy - p.y) * 1.4, y: p.y + (cy - p.y) / Math.hypot(cx - p.x, cy - p.y) * 1.4 }; prop(a, q.x, q.y, 'gravring'); }
    for (let t = 1.6; t < turns * TAU - 0.4; t += 1.2 * 8 / (r0 + pitch * t / TAU)) { const p = P(t), q = { x: p.x - (cx - p.x) / Math.hypot(cx - p.x, cy - p.y) * 1.5, y: p.y - (cy - p.y) / Math.hypot(cx - p.x, cy - p.y) * 1.5 }; prop(a, q.x, q.y, pick(R, ['floatrock', 'moonstone', 'moonstone'])); }
    prop(a, pin.x + (pin.x - cx) * 0.12, pin.y + (pin.y - cy) * 0.12, 'moonspire', true); prop(a, pe.x, pe.y, 'moonstone');
    a.wild = 0.08; a.exit = { x: cx + (pin.x - cx) * 0.8, y: cy + (pin.y - cy) * 0.8 }; return a; };
  D.orrery = R => { const a = area(36, 36, 'The Gravity Orrery'), cx = 18, cy = 18, f = R() * TAU / 4;
    disc(a, cx, cy, 3.9, 1); disc(a, cx, cy, 10.2, 1, 7.1); disc(a, cx, cy, 16.3, 1, 13.2);
    for (let i = 0; i < 4; i++) { const t = f + i * TAU / 4; cap(a, cx + Math.cos(t) * 3, cy + Math.sin(t) * 3, cx + Math.cos(t) * 7.6, cy + Math.sin(t) * 7.6, 3.1, 1); }
    const skip = Math.floor(R() * 4); for (let i = 0; i < 4; i++) { if (i === skip && R() < 0.6) continue; const t = f + (i + 0.5) * TAU / 4; cap(a, cx + Math.cos(t) * 9.6, cy + Math.sin(t) * 9.6, cx + Math.cos(t) * 13.8, cy + Math.sin(t) * 13.8, 3.1, 1); }
    prop(a, cx, cy, 'gravring', true);
    for (let i = 0; i < 8; i++) { const t = f + (i + 0.25) * TAU / 8; prop(a, cx + Math.cos(t) * 14.7, cy + Math.sin(t) * 14.7, i % 2 ? 'gravring' : 'floatrock'); }
    for (let i = 0; i < 4; i++) { const t = f + (i + 0.5) * TAU / 4 + 0.45; prop(a, cx + Math.cos(t) * 8.6, cy + Math.sin(t) * 8.6, 'moonstone'); }
    a.wild = 0.05; a.exit = { x: cx + Math.cos(f + 0.6) * 2.2, y: cy + Math.sin(f + 0.6) * 2.2 }; return a; };
  D.gallery = R => { const a = area(48, 30, 'The Crystal Gallery'), p1 = R() * TAU, p2 = R() * TAU, L = 40, cyf = x => 15 + 3 * Math.sin(x * 0.16 + p1), hwf = x => 4.4 + 1.5 * Math.sin(x * 0.29 + p2) + 0.6 * Math.sin(x * 0.71 + p1);
    for (let x = 3; x <= 3 + L; x += 0.5) disc(a, x, cyf(x), hwf(x), 1);
    const al = [11 + R() * 4, 26 + R() * 5]; al.forEach((x, i) => { const s = i % 2 ? 1 : -1; disc(a, x, cyf(x) + s * (hwf(x) + 1.4), 3.6, 1); prop(a, x, cyf(x) + s * (hwf(x) + 2.0), 'geodecleft'); });   // (two side chambers)
    disc(a, 3 + L, cyf(3 + L), 5.2, 1);   // (the far chamber)
    rimLine(a, R, ['moonstone', 'moonstone', 'moonstone', 'floatrock'], 3.2, { cx: a.W / 2, cy: 15 });
    for (let x = 9; x < L - 1; x += 7 + R() * 2) prop(a, x, cyf(x), 'floatrock', true);
    prop(a, 3 + L + 1, cyf(3 + L), 'moonspire', true);
    a.wild = 0.5; a.turn = true; a.exit = { x: 3 + L - 2.5, y: cyf(3 + L) + 0.5 }; return a; };
  /* ---- Rift 8, the Moon Castle ---- */
  D.canal = R => { const L = 30 + Math.floor(R() * 4), a = area(L + 9, 15, 'The Reflecting Canal');
    rect(a, 0, 1, L, 13, 1); for (const [x, y] of [[0, 1], [L, 1], [0, 13], [L, 13]]) put(a, x, y, 0);
    rect(a, L + 1, 3, L + 7, 11, 1);   // (the gate terrace)
    rect(a, 4, 6, L - 3, 8, 0);   // (the canal)
    const nb = 3, br = []; for (let i = 0; i < nb; i++) { const x = Math.round(4 + (L - 7) * (i + 1) / (nb + 1)); br.push(x); rect(a, x, 6, x + 1, 8, 2); }
    prop(a, 2, 7, 'fountain', true); prop(a, L + 5, 7, 'pishtaq', true);
    for (let x = 6; x <= L - 4; x += 3) { if (br.some(b => x >= b - 1 && x <= b + 2)) continue; prop(a, x, 4, 'cypress'); prop(a, x, 10, 'cypress'); }
    for (const [x, y] of [[1, 2], [L - 1, 2], [1, 12], [L - 1, 12]]) prop(a, x, y, 'chhatri', true);
    for (let x = 7; x <= L - 6; x += 6) { prop(a, x, 1, 'moonlantern'); prop(a, x, 13, 'moonlantern'); }
    prop(a, L + 2, 4, 'moonlantern'); prop(a, L + 2, 10, 'moonlantern');
    a.wild = 0; a.exit = { x: L + 2.5, y: 7.5 }; return a; };
  D.charbagh = R => { const P = 8, B = 3, C = 5, S = B * 2 + P * 2 + C, a = area(S, S, 'The Quartered Garden'), m = S / 2;
    rect(a, 0, 0, S - 1, S - 1, 1); for (const qx of [B, B + P + C]) for (const qy of [B, B + P + C]) rect(a, qx, qy, qx + P - 1, qy + P - 1, 0);
    for (const [x, y] of [[0, 0], [S - 1, 0], [0, S - 1], [S - 1, S - 1]]) put(a, x, y, 0);
    prop(a, m, m, 'chhatri', true);
    for (const [x, y] of [[m, 1], [m, S - 2], [1, m], [S - 2, m]]) prop(a, x, y, 'fountain', true);
    for (const qx of [B, B + P + C]) for (const qy of [B, B + P + C]) for (const [ox, oy] of [[-1, -1], [P, -1], [-1, P], [P, P]]) { const x = qx + ox, y = qy + oy, inner = Math.abs(x + 0.5 - m) < P && Math.abs(y + 0.5 - m) < P; prop(a, x, y, inner ? 'moonlantern' : 'cypress'); }
    a.wild = 0; a.exit = { x: m + 0.5, y: m + 2.5 }; return a; };
  D.domecourt = R => { const S = 25 + (R() < 0.5 ? 2 : 0), a = area(S, S, 'The Court of the Great Dome'), m = S / 2;
    rect(a, 0, 0, S - 1, S - 1, 1); for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) for (const [x, y] of [[i, j], [S - 1 - i, j], [i, S - 1 - j], [S - 1 - i, S - 1 - j]]) put(a, x, y, 0);   // (chamfered corners)
    { const ct = (S - 1) / 2; for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { for (let d = 4; d <= ct - 4; d++) for (const o of [-1, 0, 1]) put(a, ct + dx * d + (dy ? o : 0), ct + dy * d + (dx ? o : 0), 0);   // (four long reflecting channels running out from the dome, three wide)
      for (let d = 5; d <= ct - 4; d += 3) for (const o of [-2, 2]) prop(a, ct + dx * d + (dy ? o : 0), ct + dy * d + (dx ? o : 0), 'cypress'); } }
    prop(a, m, m, 'tajdome', true);
    for (const [x, y] of [[3, 3], [S - 4, 3], [3, S - 4], [S - 4, S - 4]]) prop(a, x, y, 'minaret', true);
    for (const [x, y] of [[m, 1.5], [m, S - 2], [1.5, m], [S - 2, m]]) prop(a, x, y, 'chhatri', true);
    for (const v of [6.5, S - 7]) for (const [x, y] of [[v, 0.5], [v, S - 1], [0.5, v], [S - 1, v]]) prop(a, x, y, 'moonlantern');
    a.wild = 0; a.exit = { x: m + 0.5, y: m + 4.5 }; return a; };
  D.terraces = R => { const a = area(28, 30, 'The Lantern Terraces'), w1 = 12, w2 = 18, w3 = 26, m = 14;
    rect(a, m - w1 / 2, 0, m + w1 / 2 - 1, 6, 1); rect(a, m - w2 / 2, 9, m + w2 / 2 - 1, 16, 1); rect(a, m - w3 / 2, 19, m + w3 / 2 - 1, 28, 1);
    rect(a, m - 2, 7, m + 1, 8, 2); const s2 = 4 + Math.floor(R() * 2); rect(a, m - s2 - 2, 17, m - s2, 18, 2); rect(a, m + s2 - 1, 17, m + s2 + 1, 18, 2);   // (the stairs between: one in the middle, two to the sides)
    prop(a, m, 3, 'fountain', true); prop(a, m, 12.5, 'fountain', true); prop(a, m, 24, 'fountain', true);
    for (const y of [6, 16, 28]) { const w = y === 6 ? w1 : y === 16 ? w2 : w3; for (let x = m - w / 2 + 1; x <= m + w / 2 - 2; x += 3) if (at(a, x, y + 1) === 0 && at(a, x, y + 2) !== 2 && at(a, x - 1, y + 1) !== 2 && at(a, x + 1, y + 1) !== 2) prop(a, x, y, 'moonlantern'); }
    prop(a, m - w1 / 2, 0, 'jali'); prop(a, m + w1 / 2 - 1, 0, 'jali'); prop(a, m - w2 / 2, 9, 'jali'); prop(a, m + w2 / 2 - 1, 9, 'jali'); prop(a, m - w3 / 2 + 1, 20, 'chhatri', true); prop(a, m + w3 / 2 - 2, 20, 'chhatri', true);
    a.wild = 0; a.turn = false; a.exit = { x: m + 0.5, y: 1.5 }; return a; };
  D.chhatris = R => { const c = 11, arm = 8, S = c + arm * 2 + 4, a = area(S, S, 'The Hall of Chhatris'), m = S / 2, h = c / 2, aw = 3.5;
    rect(a, m - h, m - h, m + h - 1, m + h - 1, 1);
    rect(a, m - aw, 2, m + aw - 1, S - 3, 1); rect(a, 2, m - aw, S - 3, m + aw - 1, 1);
    for (const [x, y] of [[m, 2.5], [m, S - 2.5], [2.5, m], [S - 2.5, m]]) disc(a, x, y, 3.6, 1);   // (an apse at each arm's end)
    for (const [x, y] of [[m, 1.5], [m, S - 2], [1.5, m], [S - 2, m]]) prop(a, x, y, 'chhatri', true);
    prop(a, m, m, 'fountain', true);
    for (const [x, y] of [[m - h, m - h], [m + h - 1, m - h], [m - h, m + h - 1], [m + h - 1, m + h - 1]]) prop(a, x, y, 'minaret', true);
    for (const t of [7, S - 8]) { prop(a, m - aw, t, 'jali'); prop(a, m + aw - 1, t, 'jali'); prop(a, t, m - aw, 'jali'); prop(a, t, m + aw - 1, 'jali'); }
    for (const [x, y] of [[m - 2, 5], [m + 1, 5], [m - 2, S - 6], [m + 1, S - 6], [5, m - 2], [5, m + 1], [S - 6, m - 2], [S - 6, m + 1]]) prop(a, x, y, 'moonlantern');
    a.wild = 0; a.exit = { x: m + 0.5, y: m + 2.5 }; return a; };
  /* ---- Rift 9, the Outer Cloister ---- */
  D.colonnade = R => { const S = 24 + 2 * Math.floor(R() * 3), I0 = 5, a = area(S + 4, S + 4, 'The Colonnade Walk'), o = 2;
    rect(a, o, o, o + S - 1, o + S - 1, 1); for (const [x, y] of [[o, o], [o + S - 1, o], [o, o + S - 1], [o + S - 1, o + S - 1]]) disc(a, x + 0.5, y + 0.5, 3.1, 1);   // (round bastions at the corners)
    rect(a, o + I0, o + I0, o + S - 1 - I0, o + S - 1 - I0, 0);   // (the open court)
    for (let i = I0 + 1; i <= S - 2 - I0; i += 3) { prop(a, o + i, o + I0 - 1, 'narrowpillar'); prop(a, o + i, o + S - I0, 'narrowpillar'); prop(a, o + I0 - 1, o + i, 'narrowpillar'); prop(a, o + S - I0, o + i, 'narrowpillar'); }   // (the colonnade facing the court)
    for (let i = I0 + 2; i <= S - 3 - I0; i += 6) { prop(a, o + i, o, 'stonebanner'); prop(a, o + i, o + S - 1, 'stonebanner'); prop(a, o, o + i, 'stonebanner'); prop(a, o + S - 1, o + i, 'stonebanner'); }
    for (const [x, y] of [[o, o], [o + S - 1, o], [o, o + S - 1], [o + S - 1, o + S - 1]]) prop(a, x, y, 'beaststatue', true);
    const ey = R() < 0.5; prop(a, ey ? o + S / 2 - 1 : o + 2, ey ? o + 2 : o + S / 2 - 1, 'eyepylon', true);
    a.wild = 0; a.exit = { x: o + S / 2, y: o + S - 2.5 }; return a; };
  D.eyestair = R => { const L = 24 + Math.floor(R() * 5), wr = 5, gp = 3, a = area(L + 2, 3 * wr + 2 * gp + 8, 'The Eyelid Stair'); let y = 0;
    for (let i = 0; i < 3; i++) { rect(a, 1, y, L, y + wr - 1, 1); y += wr; if (i < 2) { const xL = i % 2 === 0 ? L - wr + 1 : 1; rect(a, xL, y, xL + wr - 1, y + gp - 1, 1); y += gp; } }
    rect(a, 7, y, L - 6, y + 6, 1);   // (the top landing below the last run)
    const my = y + 3.5; prop(a, 8.5, my, 'eyelidmonolith', true); prop(a, L - 7.5, my, 'eyelidmonolith', true);
    for (let x = 4; x <= L - 3; x += 4) { prop(a, x, wr - 1, 'stonebanner'); prop(a, x + 2, wr + gp, 'stonebanner'); prop(a, x, 2 * wr + gp - 1, 'stonebanner'); prop(a, x + 2, 2 * wr + 2 * gp, 'stonebanner'); }
    prop(a, L - 2, 1, 'calcitecairn'); prop(a, 2, wr + gp + 2, 'calcitecairn'); prop(a, L - 2, 2 * (wr + gp) + 2, 'calcitecairn');
    a.wild = 0; a.exit = { x: L / 2 + 0.5, y: my + 0.5 }; return a; };
  D.bellcourt = R => { const r = 11.6 + R() * 1.2, S = 36, a = area(S, S, 'The Bell Court'), c = S / 2;
    disc(a, c, c, r, 1);   // (a round court)
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const px = c + dx * (r + 1.2), py = c + dy * (r + 1.2); rect(a, px - (dy ? 2.5 : 1.8), py - (dx ? 2.5 : 1.8), px + (dy ? 2.5 : 1.8) - 1, py + (dx ? 2.5 : 1.8) - 1, 1); }   // (four square porches)
    disc(a, c, c, 3.4, 0);   // (the bell well, open to the void)
    for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8 * TAU; prop(a, c + Math.cos(t) * 5.6, c + Math.sin(t) * 5.6, i % 2 ? 'calcitecairn' : 'narrowpillar'); }   // (a ring of cairns and pillars round the well)
    for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4 * TAU; prop(a, c + Math.cos(t) * (r - 3), c + Math.sin(t) * (r - 3), 'beaststatue', true); }
    prop(a, c - 0.5, c - r - 1.2, 'eyepylon', true); prop(a, c - 0.5, c + r + 1.2, 'stonebanner'); prop(a, c - r - 1.2, c - 0.5, 'stonebanner'); prop(a, c + r + 1.2, c - 0.5, 'stonebanner');
    rimLine(a, R, ['narrowpillar'], 3.6, { cx: c, cy: c, only: (x, y) => { const d = Math.hypot(x + 0.5 - c, y + 0.5 - c); return d > r - 1.6 && d < r + 0.4; } });
    a.wild = 0.05; a.exit = { x: c + 0.5, y: c - r + 1 }; return a; };
  /* ---- Rift 9, the Calcite Courtyard ---- */
  D.basins = R => { const L = 30 + 2 * Math.floor(R() * 2), Hh = 14, bay = 6, a = area(L + 2, Hh + 8, 'The Purification Basins'), o = 1, y0 = 4;
    rect(a, o, y0, o + L - 1, y0 + Hh - 1, 1);   // (the plaza)
    for (let x = o + 2; x + 3 < o + L - 2; x += bay) { rect(a, x, y0 - 3, x + 3, y0 - 1, 1); rect(a, x, y0 + Hh, x + 3, y0 + Hh + 2, 1); }   // (bays along its long sides, a niche between every two buttresses)
    for (const [x, y] of [[o, y0], [o + L - 1, y0], [o, y0 + Hh - 1], [o + L - 1, y0 + Hh - 1]]) disc(a, x + 0.5, y + 0.5, 2.6, 1);   // (round corners swelling into bastions)
    const my = y0 + Hh / 2 - 0.5, nb = 5, sp = (L - 8) / (nb - 1); for (let i = 0; i < nb; i++) prop(a, o + 4 + i * sp, my, 'purifybasin', true);
    for (let x = o + 2; x + 3 < o + L - 2; x += bay) { prop(a, x + 1.5, y0 - 2, 'stonebanner'); prop(a, x + 1.5, y0 + Hh + 1, 'stonebanner'); prop(a, x + 4.5, y0, 'narrowpillar'); prop(a, x + 4.5, y0 + Hh - 1, 'narrowpillar'); }
    prop(a, o + 0.5, my, 'eyespire', true); prop(a, o + L - 1.5, my, 'veilarch', true);
    for (const [x, y] of [[o, y0], [o + L - 1, y0], [o, y0 + Hh - 1], [o + L - 1, y0 + Hh - 1]]) prop(a, x, y, 'beaststatue', true);
    a.wild = 0; a.exit = { x: o + L - 4, y: my + 0.5 }; return a; };
  D.shards = R => { let a; for (let tr = 0; tr < 8; tr++) { a = area(40, 34, 'The Shard Field'); const cx = 20, cy = 17;
      for (let i = 0; i < 8; i++) { const t = i / 8 * TAU + R() * 0.6, d = i ? 5 + R() * 6 : 0; obox(a, cx + Math.cos(t) * d, cy + Math.sin(t) * d * 0.8, 4.5 + R() * 3.5, 2.8 + R() * 2.2, R() * Math.PI, 1); }
      const n = count(a); if (n >= 470 && n <= 640) break; }
    const ed = edgeDist(a); let cuts = 0;
    for (let j = 0; j < 60 && cuts < 4; j++) { const x = 5 + R() * (a.W - 10), y = 5 + R() * (a.H - 10), t = R() * Math.PI, l = 2.5 + R() * 2.5, k = Math.floor(y) * a.W + Math.floor(x); if (a.g[k] !== 1 || ed[k] < 4) continue;
      if (hole(a, () => { for (let s = -l; s <= l; s += 0.4) disc(a, x + Math.cos(t) * s, y + Math.sin(t) * s, 0.75 * (1 - Math.abs(s) / (l + 1)), 0); })) cuts++; }   // (jagged cracks to the void)
    scatter(a, R, 4, ['veilshard', 'splitmonolith'], { minE: 3, sep: 7 }); scatter(a, R, 2, ['eyespire'], { minE: 3, sep: 7 }); scatter(a, R, 6, ['calcitecairn', 'calcitecairn', 'beaststatue'], { minE: 1, sep: 3 });
    a.wild = 0.45; return a; };
  D.arcade = R => { const w = 8, L1 = 32, L2 = 18, a = area(L1 + 4, L2 + w + 4, 'The Veiled Arcade');
    rect(a, 0, 2, L1 - 1, 2 + w - 1, 1); rect(a, L1 - w, 2 + w, L1 - 1, 2 + w + L2 - 1, 1); rect(a, L1 - w - 2, 0, L1 + 1, 2 + w + 1, 1);   // (two long arms and the crossing at the elbow)
    for (let x = 2; x <= L1 - w - 4; x += 4) { prop(a, x, 2, 'veilarch', true); prop(a, x, 2 + w - 1, 'veilarch', true); }
    for (let y = 2 + w + 3; y <= 2 + w + L2 - 3; y += 4) { prop(a, L1 - w, y, 'veilarch', true); prop(a, L1 - 1, y, 'veilarch', true); }
    prop(a, L1 - w / 2 - 0.5, 2 + w / 2 - 0.5, 'purifybasin', true); prop(a, 0, 2 + w / 2, 'beaststatue', true); prop(a, L1 - w / 2, 2 + w + L2 - 1, 'eyespire', true);
    prop(a, L1 - w - 2, 0, 'narrowpillar'); prop(a, L1 + 1, 0, 'narrowpillar'); prop(a, L1 + 1, 2 + w + 1, 'narrowpillar');
    a.wild = 0; a.exit = { x: L1 - w / 2, y: 2 + w + L2 - 3.5 }; return a; };
  /* ---- Rift 9, the Petrified Sanctuary ---- */
  D.ritual = R => { const L = 36, a = area(L + 8, 22, 'The Ritual Avenue'), cy = 11, cxr = 13 + Math.floor(R() * 8);
    rect(a, 0, cy - 3, L, cy + 3, 1); disc(a, cxr + 0.5, cy + 0.5, 6.6, 1); rect(a, L + 1, cy - 7, L + 6, cy + 7, 1); rect(a, L - 1, cy - 5, L, cy + 5, 1);   // (the avenue, the ceremonial circle on it, the stepped forecourt at its end)
    for (let x = 1; x <= L - 2; x += 3) { if (Math.abs(x + 0.5 - cxr - 0.5) < 7.5) continue; prop(a, x, cy - 3, 'hornpillar'); prop(a, x, cy + 3, 'hornpillar'); }
    prop(a, cxr, cy, 'eyeshrine', true); for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4 * TAU; prop(a, cxr + Math.cos(t) * 4.4, cy + Math.sin(t) * 4.4, 'petrifiedplant'); }
    prop(a, L + 5, cy, 'eyeshrine', true); prop(a, L + 2, cy - 6, 'beaststatue', true); prop(a, L + 2, cy + 6, 'beaststatue', true); prop(a, L + 5, cy - 4, 'stonebanner'); prop(a, L + 5, cy + 4, 'stonebanner');
    a.wild = 0.05; a.exit = { x: L + 2.5, y: cy + 0.5 }; return a; };
  D.hornforest = R => { const a = area(38, 38, 'The Horn Forest'), c = 19; lobed(a, c, c, 13.6, R, 0.16, 1);
    for (let i = 0; i < 3; i++) { const t = R() * TAU; lobed(a, c + Math.cos(t) * 11, c + Math.sin(t) * 11, 4 + R() * 1.5, R, 0.2, 1); }   // (thickets bulging out of the edge)
    const paths = [], np = 3 + (R() < 0.5 ? 1 : 0), t0 = R() * TAU; for (let i = 0; i < np; i++) { const t = t0 + i / np * TAU + (R() - 0.5) * 0.5, bend = (R() - 0.5) * 1.2, ex = c + Math.cos(t) * 15, ey = c + Math.sin(t) * 15, mx = c + Math.cos(t + bend) * 7.5, my = c + Math.sin(t + bend) * 7.5; paths.push([c, c, mx, my], [mx, my, ex, ey]); }
    { const t = t0 + 0.5 / np * TAU, rr = 9; for (let j = 0; j < 12; j++) { const u = t + j * 0.35; paths.push([c + Math.cos(u) * rr, c + Math.sin(u) * rr, c + Math.cos(u + 0.35) * rr, c + Math.sin(u + 0.35) * rr]); } }   // (a winding ring path part way round)
    const onPath = (x, y) => paths.some(([x0, y0, x1, y1]) => { const vx = x1 - x0, vy = y1 - y0, u = clamp(((x + 0.5 - x0) * vx + (y + 0.5 - y0) * vy) / (vx * vx + vy * vy || 1), 0, 1); return Math.hypot(x + 0.5 - x0 - vx * u, y + 0.5 - y0 - vy * u) < 1.9; }) || Math.hypot(x + 0.5 - c, y + 0.5 - c) < 4.4;
    prop(a, c, c, 'eyeshrine', true);
    const ed = edgeDist(a); for (let j = 0; j < 2400; j++) { const x = 1 + Math.floor(R() * (a.W - 2)), y = 1 + Math.floor(R() * (a.H - 2)), k = y * a.W + x; if (a.g[k] !== 1 || ed[k] < 2 || onPath(x, y)) continue;
      if (a.props.some(p => Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) < (p.big ? 3 : 2))) continue; prop(a, x, y, pick(R, ['hornpillar', 'hornpillar', 'hornpillar', 'hornpillar', 'petrifiedplant', 'petrifiedplant', 'basaltblock'])); }
    a.wild = 0.4; a.exit = { x: c + 0.5, y: c + 2.5 }; return a; };
  D.sealedeye = R => { const a = area(36, 26, 'The Hall of the Sealed Eye'), cx = 18, cy = 5, r = 16.2, ix = 18, iy = -2.5, ir = 11.6;
    for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) { const d1 = Math.hypot(x + 0.5 - cx, y + 0.5 - cy), d2 = Math.hypot(x + 0.5 - ix, y + 0.5 - iy); if (d1 <= r && d2 > ir && y >= 1) put(a, x, y, 1); }
    disc(a, cx, cy + r - 3.2, 3.6, 1);   // (the shrine of the Sealed Eye, at the crescent's heart)
    prop(a, cx, cy + r - 2.5, 'eyelidmonolith', true);
    for (let i = 0; i < 7; i++) { const t = Math.PI * (0.12 + 0.76 * i / 6), x = ix + Math.cos(t) * (ir + 1.6), y = iy + Math.sin(t) * (ir + 1.6); if (Math.abs(x - cx) < 2.5) continue; prop(a, x, y, 'eyeshrine'); }   // (eye shrines along the inner curve, facing north)
    rimLine(a, R, ['stonebanner', 'hornpillar'], 4.5, { cx: ix, cy: iy, only: (x, y) => Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > r - 1.2 });
    a.wild = 0.05; a.turn = 'never'; a.exit = { x: cx + 0.5, y: cy + r - 6 }; return a; };
  /* ---- the fourth set piece of each land (three of the four are drawn for a stage) ---- */
  /* the Mare: a long crescent ridge, moonspires in two rows along its crest, a geode at each horn */
  D.ridge = R => { const a = area(44, 32, 'The Moonspire Ridge'), cx = 22, cy = 4 + R() * 2, rr = 17 + R() * 2, w = 3.7, span = 2.0 + R() * 0.4, t0 = Math.PI / 2 - span / 2;
    for (let t = t0; t <= t0 + span; t += 0.02) disc(a, cx + Math.cos(t) * rr, cy + Math.sin(t) * rr, w + 0.9 * Math.sin((t - t0) / span * Math.PI), 1);
    for (const t of [t0, t0 + span]) disc(a, cx + Math.cos(t) * rr, cy + Math.sin(t) * rr, 4.2, 1);   // (a knoll at each horn)
    disc(a, cx, cy + rr + 2.5, 4.6, 1);   // (the crest's lookout)
    for (let t = t0 + 0.22; t < t0 + span - 0.15; t += 0.2) { for (const o of [-1.9, 1.9]) prop(a, cx + Math.cos(t) * (rr + o), cy + Math.sin(t) * (rr + o), Math.abs(t - Math.PI / 2) < 0.12 ? 'obelisk' : 'moonspire'); }
    for (const t of [t0, t0 + span]) prop(a, cx + Math.cos(t) * rr, cy + Math.sin(t) * rr, 'geodecleft', true);
    prop(a, cx, cy + rr + 3, 'obelisk', true); scatter(a, R, 4, ['moonrock'], { minE: 1, sep: 4 });
    a.wild = 0.45; a.turn = true; a.exit = { x: cx + 0.5, y: cy + rr + 1 }; return a; };
  /* the Shafts: a broad hall pierced by two round shafts, each ringed by moonstone, a floatrock between */
  D.twinshafts = R => { const L = 32 + Math.floor(R() * 4), Hh = 17, a = area(L + 2, Hh + 6, 'The Twin Shafts'), o = 1, y0 = 3, cyy = y0 + Hh / 2;
    rect(a, o, y0, o + L - 1, y0 + Hh - 1, 1); for (const x of [o + 4, o + L / 2 - 2, o + L - 8]) disc(a, x + 2, y0 - 0.5, 3.0, 1); for (const x of [o + 8, o + L - 12]) disc(a, x + 2, y0 + Hh + 0.5, 3.0, 1);   // (the hall's buttressed walls)
    const s1 = o + L * 0.27, s2 = o + L * 0.73, sr = 3.6;
    for (const sx of [s1, s2]) { disc(a, sx, cyy, sr, 0); for (let i = 0; i < 7; i++) { const t = i / 7 * TAU; prop(a, sx + Math.cos(t) * (sr + 1.3), cyy + Math.sin(t) * (sr + 1.3), i % 3 ? 'moonstone' : 'gravring'); } }
    prop(a, o + L / 2, cyy, 'floatrock', true); prop(a, o + L / 2, y0 + 2, 'moonspire', true); prop(a, o + L / 2, y0 + Hh - 3, 'moonspire', true);
    a.wild = 0.2; a.exit = { x: o + L / 2 + 0.5, y: cyy + 3 }; return a; };
  /* the Moon Castle's gardens: a round garden of six lotus pools round a fountain, cypresses between them */
  D.lotus = R => { const S = 30, a = area(S, S, 'The Lotus Pools'), c = S / 2, r = 13.2;
    disc(a, c, c, r, 1); const n = 6, t0 = R() * TAU;
    for (let i = 0; i < n; i++) { const t = t0 + i / n * TAU; disc(a, c + Math.cos(t) * 8.0, c + Math.sin(t) * 8.0, 2.65, 0); prop(a, c + Math.cos(t) * 4.6, c + Math.sin(t) * 4.6, 'blacklotus'); prop(a, c + Math.cos(t + Math.PI / n) * 8.4, c + Math.sin(t + Math.PI / n) * 8.4, 'cypress'); prop(a, c + Math.cos(t) * 11.9, c + Math.sin(t) * 11.9, 'moonlantern'); }   // (six lotus pools, a black lotus on the path before each)
    prop(a, c, c, 'fountain', true);
    a.wild = 0; a.exit = { x: c + 0.5, y: c + 2.5 }; return a; };
  /* the Moon Castle's halls: a broad forecourt walled by jali screens, a great pishtaq gate in its far wall between two minarets */
  D.gate = R => { const W = 30, a = area(W + 2, 26, 'The Minaret Gate'), o = 1;
    rect(a, o, 6, o + W - 1, 24, 1); rect(a, o + W / 2 - 6, 1, o + W / 2 + 5, 6, 1);   // (the forecourt, the gate's own terrace)
    for (let x = o + 1; x < o + W - 1; x += 3) { if (Math.abs(x - o - W / 2) < 7) continue; prop(a, x, 6, 'jali'); }
    prop(a, o + W / 2, 2.5, 'pishtaq', true); prop(a, o + W / 2 - 5, 2, 'minaret', true); prop(a, o + W / 2 + 4, 2, 'minaret', true);
    for (const [x, y] of [[o + 4, 11], [o + W - 5, 11], [o + 4, 19], [o + W - 5, 19]]) prop(a, x, y, 'chhatri', true);
    prop(a, o + W / 2, 15, 'fountain', true); for (let y = 9; y <= 22; y += 3.5) { prop(a, o + W / 2 - 4, y, 'cypress'); prop(a, o + W / 2 + 3, y, 'cypress'); }
    for (let x = o + 2; x < o + W - 2; x += 5) prop(a, x, 24, 'moonlantern');
    a.wild = 0; a.turn = false; a.exit = { x: o + W / 2 + 0.5, y: 4.5 }; return a; };
  /* the Cloister: a long nave of three aisles (two rows of pillars down it, banners between), its round apse at the end */
  D.nave = R => { const L = 30 + Math.floor(R() * 5), Hh = 13, a = area(L + 12, Hh + 4, 'The Banner Nave'), o = 1, y0 = 2, cyy = y0 + Hh / 2;
    rect(a, o, y0, o + L - 1, y0 + Hh - 1, 1); disc(a, o + L - 1, cyy, Hh / 2 + 1.4, 1); rect(a, o - 1, cyy - 3, o, cyy + 2, 1);   // (the nave, its apse, its door)
    for (let x = o + 3; x <= o + L - 4; x += 3) { prop(a, x, y0 + 3, 'narrowpillar'); prop(a, x, y0 + Hh - 4, 'narrowpillar'); if ((x - o) % 6 === 0) { prop(a, x, y0, 'stonebanner'); prop(a, x, y0 + Hh - 1, 'stonebanner'); } }
    prop(a, o + L + 2, cyy - 0.5, 'eyepylon', true); prop(a, o + L - 1, cyy - 4, 'beaststatue'); prop(a, o + L - 1, cyy + 3, 'beaststatue'); prop(a, o + 1, y0 + 1, 'calcitecairn'); prop(a, o + 1, y0 + Hh - 2, 'calcitecairn');
    a.wild = 0; a.exit = { x: o + L - 1.5, y: cyy }; return a; };
  /* the Courtyard: a cross of four broad arms, a veil arch closing each, a basin at the crossing, eye spires at its inner corners */
  D.veilcross = R => { const c = 12, arm = 9, S = c + arm * 2 + 2, a = area(S, S, 'The Cross of Veils'), m = S / 2, h = c / 2, aw = 4;
    rect(a, m - h, m - h, m + h - 1, m + h - 1, 1); rect(a, m - aw, 1, m + aw - 1, S - 2, 1); rect(a, 1, m - aw, S - 2, m + aw - 1, 1);
    for (const [x, y] of [[m - 0.5, 1], [m - 0.5, S - 2], [1, m - 0.5], [S - 2, m - 0.5]]) prop(a, x, y, 'veilarch', true);
    prop(a, m - 0.5, m - 0.5, 'purifybasin', true);
    for (const [x, y] of [[m - h, m - h], [m + h - 1, m - h], [m - h, m + h - 1], [m + h - 1, m + h - 1]]) prop(a, x, y, 'eyespire', true);
    for (const t of [5, S - 6]) { prop(a, m - aw, t, 'narrowpillar'); prop(a, m + aw - 1, t, 'narrowpillar'); prop(a, t, m - aw, 'narrowpillar'); prop(a, t, m + aw - 1, 'narrowpillar'); }
    scatter(a, R, 3, ['calcitecairn', 'beaststatue'], { minE: 2, sep: 4 });
    a.wild = 0; a.exit = { x: m + 0.5, y: m + 3 }; return a; };
  /* the Sanctuary: a basalt ziggurat seen from above, three square rings stepping in to a summit, each joined to the next on alternate sides */
  D.ziggurat = R => { const S = 31, a = area(S, S, 'The Basalt Ziggurat'), m = S / 2, sides = [0, 1, 2, 3].sort(() => R() - 0.5);
    const ring = (h0, h1) => { rect(a, m - h0, m - h0, m + h0 - 1, m + h0 - 1, 1); rect(a, m - h1, m - h1, m + h1 - 1, m + h1 - 1, 0); };
    ring(15, 11); ring(9, 6); rect(a, m - 4, m - 4, m + 3, m + 3, 1);   // (the outer terrace, the middle one, the summit)
    const join = (side, r0, r1) => { const d = [[0, -1], [1, 0], [0, 1], [-1, 0]][side]; for (let t = r1 - 0.5; t <= r0 + 0.5; t += 0.5) for (let o = -1.5; o <= 1.5; o += 1) put(a, m + d[0] * t + (d[1] ? o : 0) - (d[0] < 0 ? 1 : 0), m + d[1] * t + (d[0] ? o : 0) - (d[1] < 0 ? 1 : 0), 2); };
    join(sides[0], 11, 9); join(sides[1], 6, 4);   // (stairs between the steps, never on the same side)
    prop(a, m - 0.5, m - 0.5, 'eyeshrine', true);
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { prop(a, m + sx * 13 - (sx > 0 ? 1 : 0), m + sy * 13 - (sy > 0 ? 1 : 0), 'hornpillar'); prop(a, m + sx * 7.5 - (sx > 0 ? 1 : 0), m + sy * 7.5 - (sy > 0 ? 1 : 0), 'basaltblock'); }
    rimLine(a, R, ['hornpillar', 'stonebanner', 'petrifiedplant'], 5, { cx: m, cy: m, only: (x, y) => Math.max(Math.abs(x + 0.5 - m), Math.abs(y + 0.5 - m)) > 14 });
    a.wild = 0; a.exit = { x: m + 0.5, y: m + 2 }; return a; };
  /* ---- the start landing: a modest slab, two props at its back ---- */
  const START_P = { mare: 'moonrock', shafts: 'moonstone', innertide: 'moonlantern', cloister: 'calcitecairn', courtyard: 'narrowpillar', sanctuary: 'stonebanner' };
  function landing(R, biome) { const a = area(12, 11, ''); disc(a, 6, 5.5, 5.9, 1); rect(a, 1, 2, 10, 8, 1); prop(a, 2, 2, START_P[biome]); prop(a, 9, 2, START_P[biome]); a.wild = 0.15; return a; }

  /* the landmarks no device's end may clear (a device clears the props round its ends) */
  const LMK = { tajdome: 1, minaret: 1, pishtaq: 1, chhatri: 1, fountain: 1, eyelidmonolith: 1, eyepylon: 1, eyeshrine: 1, moonspire: 1, gravring: 1, purifybasin: 1, eyespire: 1 };
  /* which set pieces each stage draws from (innertide's two stages each their own) */
  const SETS = { mare: [['crater', 'avenue', 'dunes', 'ridge']], shafts: [['spiral', 'orrery', 'gallery', 'twinshafts']], innertide: [['canal', 'charbagh', 'terraces', 'lotus'], ['domecourt', 'chhatris', 'terraces', 'gate']],
    cloister: [['colonnade', 'eyestair', 'bellcourt', 'nave']], courtyard: [['basins', 'shards', 'arcade', 'veilcross']], sanctuary: [['ritual', 'hornforest', 'sealedeye', 'ziggurat']] };
  /* the set piece that likes to be last (the far door's own): the plaza, the shaft's heart, the great dome, the Sealed Eye */
  const CLIMAX = { mare: 'avenue', shafts: 'spiral', innertide: ['canal', 'domecourt'], cloister: 'eyestair', courtyard: 'arcade', sanctuary: 'sealedeye' };
  /* (v620 SC: which of a land's sets a stage draws, by the stage's name: innertide's second is the Dome's) */
  const SETI = { innertide: /Dome/i };

  /* ================= turned, mirrored, its props checked ================= */
  function finish(a, R) {
    const fx = a.flip && R() < 0.5, rot = a.turn === 'never' ? 0 : a.turn ? Math.floor(R() * 4) : (R() < 0.3 ? 2 : 0), W0 = a.W, H0 = a.H;
    const map = (x, y) => { if (fx) x = W0 - 1 - x; for (let i = 0; i < rot; i++) { const w = i % 2 ? H0 : W0, h = i % 2 ? W0 : H0; const nx = h - 1 - y; y = x; x = nx; void w; } return [x, y]; };
    const W = rot % 2 ? H0 : W0, H = rot % 2 ? W0 : H0, g = new Uint8Array(W * H);
    for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) { const v = a.g[y * W0 + x]; if (!v) continue; const [X, Y] = map(x, y); g[Y * W + X] = v; }
    const mapF = (x, y) => { const [X, Y] = map(Math.floor(x), Math.floor(y)); return { x: X + (x - Math.floor(x)), y: Y + (y - Math.floor(y)) }; };
    const b = { W, H, g, name: a.name, wild: a.wild, exit: a.exit ? mapF(a.exit.x, a.exit.y) : null, props: [] };
    // (the props: each on its own floor tile, one apart (big ones two), never splitting the floor)
    const solid = new Set(), R8 = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
    /* (blocking a tile splits nothing when its walkable four-way neighbours all lie in one run round its eight) */
    const okRing = k => { const x0 = k % W, y0 = (k / W) | 0, f = R8.map(([dx, dy]) => { const x = x0 + dx, y = y0 + dy; return x >= 0 && y >= 0 && x < W && y < H && g[y * W + x] > 0 && !solid.has(y * W + x); });
      let st = -1; for (let i = 0; i < 8; i++) if (!f[i]) { st = i; break; } if (st < 0) return true;
      const lab = new Int8Array(8).fill(-1); let id = -1; for (let s = 1; s <= 8; s++) { const j = (st + s) & 7; if (f[j]) { if (!f[(j + 7) & 7]) id++; lab[j] = id; } }
      const s4 = new Set(); for (const j of [1, 3, 5, 7]) if (f[j]) s4.add(lab[j]); return s4.size <= 1; };
    for (const p of a.props) { const q = map(p.x, p.y), k = q[1] * W + q[0]; if (q[0] < 0 || q[1] < 0 || q[0] >= W || q[1] >= H || g[k] !== 1 || solid.has(k)) continue;
      if (b.props.some(o => Math.max(Math.abs(o.x - q[0]), Math.abs(o.y - q[1])) < (o.big || p.big ? 2 : 1) + (o.big && p.big ? 1 : 0))) continue;
      if (!okRing(k)) continue; solid.add(k); b.props.push({ x: q[0], y: q[1], k: p.k, big: p.big }); }
    if (!connected(b, solid)) { b.props.length = 0; }
    b.tiles = 0; for (let k = 0; k < g.length; k++) if (g[k]) b.tiles++;
    return b;
  }

  /* ================= the layout over the abyss ================= */
  const GAP_MIN = 8.6, GAP_MAX = 11.5, BIGW = 220;
  function arrange(R, parts, par) {
    const occ = new Int16Array(BIGW * BIGW).fill(-1), df = new Float32Array(BIGW * BIGW).fill(1e9), pos = [];
    const stamp = (i, ox, oy) => { const b = parts[i]; for (let y = 0; y < b.H; y++) for (let x = 0; x < b.W; x++) if (b.g[y * b.W + x]) occ[(oy + y) * BIGW + ox + x] = i;
      // (the distance to the nearest placed tile: two chamfer passes over the whole sheet)
      for (let k = 0; k < occ.length; k++) df[k] = occ[k] >= 0 ? 0 : 1e9;
      const A = 1, Bd = 1.4142; for (let y = 1; y < BIGW - 1; y++) for (let x = 1; x < BIGW - 1; x++) { const k = y * BIGW + x; let v = df[k]; v = Math.min(v, df[k - 1] + A, df[k - BIGW] + A, df[k - BIGW - 1] + Bd, df[k - BIGW + 1] + Bd); df[k] = v; }
      for (let y = BIGW - 2; y > 0; y--) for (let x = BIGW - 2; x > 0; x--) { const k = y * BIGW + x; let v = df[k]; v = Math.min(v, df[k + 1] + A, df[k + BIGW] + A, df[k + BIGW + 1] + Bd, df[k + BIGW - 1] + Bd); df[k] = v; } };
    const rimOf = (i, ox, oy) => { const b = parts[i], L = []; for (let y = 0; y < b.H; y++) for (let x = 0; x < b.W; x++) { if (!b.g[y * b.W + x]) continue; if (x === 0 || y === 0 || x === b.W - 1 || y === b.H - 1 || !b.g[y * b.W + x - 1] || !b.g[y * b.W + x + 1] || !b.g[(y - 1) * b.W + x] || !b.g[(y + 1) * b.W + x]) L.push([ox + x, oy + y]); } return L; };
    const cen = i => { const b = parts[i]; let sx = 0, sy = 0, n = 0; for (let y = 0; y < b.H; y++) for (let x = 0; x < b.W; x++) if (b.g[y * b.W + x]) { sx += x; sy += y; n++; } return [sx / n, sy / n]; };
    { const c0 = cen(0); pos[0] = [Math.round(BIGW / 2 - c0[0]), Math.round(BIGW / 2 - c0[1])]; stamp(0, pos[0][0], pos[0][1]); }
    const rims = [rimOf(0, pos[0][0], pos[0][1])];
    let bb = [pos[0][0], pos[0][1], pos[0][0] + parts[0].W, pos[0][1] + parts[0].H];
    for (let i = 1; i < parts.length; i++) {
      const b = parts[i], p = par[i], pc = cen(p), [ppx, ppy] = pos[p], c = cen(i), cands = [], nd = 14, a0 = R() * TAU;
      for (let j = 0; j < nd; j++) { const t = a0 + j / nd * TAU, ux = Math.cos(t), uy = Math.sin(t);
        for (let s = 4; s < 90; s += 1) { const ox = Math.round(ppx + pc[0] + ux * s - c[0]), oy = Math.round(ppy + pc[1] + uy * s - c[1]); if (ox < 2 || oy < 2 || ox + b.W > BIGW - 2 || oy + b.H > BIGW - 2) break;
          let mn = 1e9; for (let y = 0; y < b.H && mn >= GAP_MIN; y++) for (let x = 0; x < b.W; x++) if (b.g[y * b.W + x]) { const v = df[(oy + y) * BIGW + ox + x]; if (v < mn) { mn = v; if (mn < GAP_MIN) break; } }
          if (mn < GAP_MIN) continue;
          // (near enough its parent for a ride: the gap to the parent's own rim)
          const rm = rimOf(i, ox, oy); let gp = 1e9; for (const [x, y] of rm) for (const [X, Y] of rims[p]) { const d = (x - X) * (x - X) + (y - Y) * (y - Y); if (d < gp) gp = d; } gp = Math.sqrt(gp);
          if (gp <= GAP_MAX) { const nb = [Math.min(bb[0], ox), Math.min(bb[1], oy), Math.max(bb[2], ox + b.W), Math.max(bb[3], oy + b.H)], w = nb[2] - nb[0], h = nb[3] - nb[1];
            let sc = w * h + Math.max(0, Math.max(w, h) - 92) * 400 + R() * 400; if (i === parts.length - 1) { const sc0 = cen(0); sc -= 6 * Math.hypot(ox + c[0] - pos[0][0] - sc0[0], oy + c[1] - pos[0][1] - sc0[1]); }
            cands.push({ ox, oy, rm, sc, nb }); }
          break; } }
      if (!cands.length) return null;
      cands.sort((u, v) => u.sc - v.sc); const ch = cands[Math.floor(R() * Math.min(2, cands.length))];
      pos[i] = [ch.ox, ch.oy]; rims[i] = ch.rm; bb = ch.nb; stamp(i, ch.ox, ch.oy); }
    return { pos, bb };
  }

  /* ================= the floor handed to genFloor (20a: F.layout) ================= */
  function layout(F, Dd) {
    const design = {};
    const plan = R => {
      const sets = SETS[F.biome], si = SETI[F.biome] && SETI[F.biome].test((F.rift && F.rift.name) || '') ? 1 : 0, set = sets[Math.min(si, sets.length - 1)].slice();
      const cl = CLIMAX[F.biome], climax = Array.isArray(cl) ? cl[si] : cl;
      // (the order: the climax set piece last, most times; the others shuffled)
      for (let i = set.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [set[i], set[j]] = [set[j], set[i]]; }
      while (set.length > 3) { const j = set.findIndex(k => k !== climax); set.splice(j, 1); }   // (three of the land's four, the climax always among them)
      if (set.includes(climax) && R() < 0.75) { set.splice(set.indexOf(climax), 1); set.push(climax); }
      let parts = null, par = null, lay = null;
      for (let tr = 0; tr < 6 && !lay; tr++) {
        parts = [finish(landing(R, F.biome), R)].concat(set.map(k => finish(D[k](R), R)));
        // (the tree: a chain from the start most times; or the second and third both off the first)
        par = [-1, 0, 1, R() < 0.65 ? 2 : 1];
        lay = arrange(R, parts, par); }
      if (!lay) { par = [-1, 0, 0, 0]; lay = arrange(R, parts, par); }
      if (!lay) throw new Error('R89 no layout');
      const MAR = 5, ox0 = lay.bb[0] - MAR, oy0 = lay.bb[1] - MAR, W = lay.bb[2] - lay.bb[0] + MAR * 2, H = lay.bb[3] - lay.bb[1] + MAR * 2 + 2;
      // (the rooms: the landing one; each set piece a few, nearest of a few far-apart seeds by walking)
      const rooms = [], dec = [], bridges = [], props = [], corr = [], lm = [];
      let tiles = 0;
      parts.forEach((b, pi) => { const ox = lay.pos[pi][0] - ox0, oy = lay.pos[pi][1] - oy0, N = b.W * b.H; tiles += b.tiles;
        const lab = new Int16Array(N).fill(-1), nr = pi === 0 ? 1 : clamp(Math.round(b.tiles / 125), 2, 5), seeds = [];
        const walkB = k => b.g[k] > 0;
        const bfs = src => { const d = new Int32Array(N).fill(-1), q = []; for (const s of src) { d[s] = 0; q.push(s); } for (let h = 0; h < q.length; h++) { const k = q[h], x = k % b.W; for (const dd of [1, -1, b.W, -b.W]) { const kk = k + dd; if (kk < 0 || kk >= N || (dd === 1 && x === b.W - 1) || (dd === -1 && x === 0) || !walkB(kk) || d[kk] >= 0) continue; d[kk] = d[k] + 1; q.push(kk); } } return d; };
        { const all = []; for (let k = 0; k < N; k++) if (walkB(k)) all.push(k); seeds.push(all[Math.floor(R() * all.length)]); let dm = bfs(seeds);
          { let far = seeds[0], fd = -1; for (const k of all) if (dm[k] > fd) { fd = dm[k]; far = k; } seeds[0] = far; dm = bfs(seeds); }
          while (seeds.length < nr) { let far = -1, fd = -1; for (const k of all) if (dm[k] > fd) { fd = dm[k]; far = k; } seeds.push(far); dm = bfs(seeds); } }
        // (multi-source, each tile to its nearest seed)
        { const q = []; seeds.forEach((s, j) => { lab[s] = j; q.push(s); }); for (let h = 0; h < q.length; h++) { const k = q[h], x = k % b.W; for (const dd of [1, -1, b.W, -b.W]) { const kk = k + dd; if (kk < 0 || kk >= N || (dd === 1 && x === b.W - 1) || (dd === -1 && x === 0) || !walkB(kk) || lab[kk] >= 0) continue; lab[kk] = lab[k]; q.push(kk); } } }
        const first = rooms.length;
        for (let j = 0; j < nr; j++) { const pre = []; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
          for (let k = 0; k < N; k++) if (lab[k] === j) { const x = k % b.W + ox, y = ((k / b.W) | 0) + oy; pre.push([x, y]); if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
          if (!pre.length) continue;
          const rm = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, pre, biome: F.biome, shape: 'design', design: true, lq: 0, dir: 0, part: pi };
          const i = rooms.length; rooms.push(rm);
          if (i > 0) { if (i === first) { const pr = rooms.findIndex(r => r.part === par[pi]); rm.from = rooms[pr]; dec[i] = { same: false, fi: pr }; } else { rm.from = rooms[first]; dec[i] = { same: true, fi: first }; } } }
        for (let k = 0; k < N; k++) { if (b.g[k] === 2) bridges.push([k % b.W + ox, ((k / b.W) | 0) + oy]); }
        for (const p of b.props) { props.push([p.x + ox, p.y + oy, p.k]); if (p.big && LMK[p.k]) lm.push([p.x + ox + 0.5, p.y + oy + 0.5]); }
        if (pi > 0) { // (a path to the parent, cut again later: the floor's own reach check walks it)
          const pp = par[pi], qx = lay.pos[pp][0] - ox0, qy = lay.pos[pp][1] - oy0, c = parts[pp]; let best = null, bd = 1e9;
          const bP = new Set(b.props.map(p => p.y * b.W + p.x)), cP = new Set(c.props.map(p => p.y * c.W + p.x));
          for (let y = 0; y < b.H; y += 1) for (let x = 0; x < b.W; x++) { if (!b.g[y * b.W + x] || bP.has(y * b.W + x)) continue; for (let Y = 0; Y < c.H; Y++) for (let X = 0; X < c.W; X++) { if (!c.g[Y * c.W + X] || cP.has(Y * c.W + X)) continue; const d = (x + ox - X - qx) ** 2 + (y + oy - Y - qy) ** 2; if (d < bd) { bd = d; best = [x + ox, y + oy, X + qx, Y + qy]; } } }
          if (best) corr.push(best); }
      });
      design.lm = lm; design.wild = parts.map(b => b.wild); design.names = parts.map(b => b.name); design.tiles = tiles; design.parts = parts.map((b, i) => ({ name: b.name, tiles: b.tiles, x: lay.pos[i][0] - ox0, y: lay.pos[i][1] - oy0, W: b.W, H: b.H }));
      const last = parts.length - 1, lb = parts[last], lx = lay.pos[last][0] - ox0, ly = lay.pos[last][1] - oy0;
      design.exitXY = lb.exit ? { x: lb.exit.x + lx, y: lb.exit.y + ly } : null;
      { let er = -1, bd = 1e9; rooms.forEach((rm, i) => { if (rm.part !== last) return; const ex = design.exitXY || { x: lx + lb.W / 2, y: ly + lb.H / 2 }; for (const [x, y] of rm.pre) { const d = Math.hypot(x + 0.5 - ex.x, y + 0.5 - ex.y); if (d < bd) { bd = d; er = i; } } }); design.exitRoom = er; }
      Dd.dec = dec;
      const s0 = parts[0], sx = lay.pos[0][0] - ox0, sy = lay.pos[0][1] - oy0;
      return { W, H, rooms, start: { x: sx + s0.W / 2, y: sy + s0.H / 2 + 0.5 }, monK: 1.08,   /* (pol: about 1.4 times the old layout's monsters, not twice: 20a's cap holds a stage to 10 packs) */
        after({ G, RM, CORR, props: PR, id, fill, walk }) {
          for (const [x, y] of bridges) G[id(x, y)] = T_BRIDGE;
          for (const [x, y, k] of props) { const kk = id(x, y); G[kk] = T_SOLID; PR.set(kk, k); }
          for (const [ax, ay, bx, by] of corr) { let x = ax, y = ay; const step = () => { const k = id(x, y); if (RM[k] < 0 && !walk(k)) { G[k] = T_FLOOR; CORR[k] = 1; } };
            while (x !== bx || y !== by) { if (x !== bx && (y === by || Math.abs(bx - x) >= Math.abs(by - y))) x += Math.sign(bx - x); else y += Math.sign(by - y); step(); } }
          void fill; } };
    };
    return { plan, design };
  }

  /* ================= the set piece's name, once, as the pet first steps into it ================= */
  /* (a small banner; held back while another small one has just been shown, so the new-monster notices do not push it off) */
  function hook(id) { try { { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID[id]; if (!Rf) return;
    for (const S of Rf.stages) if (S.kind === 'fight' && LANDS[S.biome || Rf.biome]) { const old = S.extra; S.extra = (X, self, H) => { const a = old ? old(X, self, H) || {} : {}, Mdes = X.M && X.M.design; if (!Mdes) return a;
      const seen = Mdes.names.map(() => false), col = COL[S.biome || Rf.biome] || '#FFE37A'; let t0 = 0, other = -9, pend = -1, pendT = 0, mine = false;
      const b0 = X.banner; if (typeof b0 === 'function') X.banner = function (s, sub, c, life, big) { if (!mine && !big) other = t0; return b0.apply(this, arguments); };
      return Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); t0 += dt; const IS = a.isles; if (!IS) return;
        if (!IS.ride && t0 > 1) { const i = IS.lastIsle; if (i > 0 && !seen[i] && Mdes.names[i]) { seen[i] = true; pend = i; pendT = t0; } }
        if (pend > 0 && (t0 - other > 1.4 || t0 - pendT > 3.5)) { mine = true; try { b0.call(X, Mdes.names[pend], '', col, 2.6, false); } finally { mine = false; } pend = -1; } } }); }; } } } catch (e) {} }
  hook('moon'); hook('basilica');   /* (v620 SC: Rift 10's lands hook theirs from 20zzk3d3) */

  /* tests: a stage's floor made outside a game (nth: which of the land's fight stages) */
  function sample(seed, biome, nth) { const DB = typeof CATH_ISLES !== 'undefined' && CATH_ISLES.dbg ? null : null; void DB; const rid = LANDS[biome], Rf = RIFT_BY_ID[rid]; let i = -1, n = 0; Rf.stages.forEach((s, j) => { if (s.kind === 'fight' && (s.biome || Rf.biome) === biome) { if (n === (nth || 0)) i = j; n++; } }); const F = riftDef(rid, i); F.seed = seed >>> 0; return genFloor(F, mulberry32(F.seed)); }
  const api = { want, layout, sample, D, SETS, hook, LANDS, COL, START_P, LMK, CLIMAX, SETI,   /* v620 SC: the kit and the tables, so Rift 10's set pieces (20zzk3d3) join these */
    kit: { TAU, clamp, area, put, at, rect, disc, cap, ellipse, lobed, obox, prop, pick, count, connected, hole, edgeDist, scatter, rimLine } };
  if (typeof CATH_ISLES !== 'undefined') CATH_ISLES.design = api;
  if (HAS_W) window.R89_AREAS = api;
  return api;
})();
