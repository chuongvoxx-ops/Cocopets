/* ---------- v627 CP: Calcification on the pet (Rift 9, the Basilica's gaze) ----------
   The user: "Refine and polish up the calcification effect on the pet". Before, a rounded lump of speckled stone sat over
   the pet's feet and face (2D: a path and a gradient each frame; GPU: FGFX kind 776, a soft blob) whatever the pet's shape.
   Now the stone grows over the pet itself: the pet is drawn into its one picture of the frame (12-arcade petSnap, the
   picture the Mirror Twins already use), and a layer of crystalline calcite, cut to that picture's own outline, creeps up
   from its feet as the meter fills (a front of calcite crystals rising with BAS.calcify.k: about a third of the pet per
   stage), the pet's own shading and lines kept under the stone ('color' blend: the stone's colour, the pet's light), so
   it reads as the pet turned to stone, not a lump laid over it. Rooted (stage three): the whole pet a statue, a cluster of
   crystals at its feet, cracks spreading through it in its last half second, then it shatters (faceted chips flung out
   and bouncing, a puff of dust). Each stage gained: a puff of dust and a few chips at the front; stone falling away when
   the meter drains: a few chips crumbling off.
   COST: every picture is baked once for the game (the texture 512 px square: faceted calcite, grain, ochre flecks, rose
   veins, glints; the crystal front's cut and its lit rim; the crack web; the sheen; the crystal cluster; the chips and
   dust), whatever the pet's size (drawn scaled). A frame while the pet is calcified: the pet's picture (petSnap: what the
   Mirror Twins pay), one scratch canvas the size of that picture with 7 image copies and 2 rect clears into it, 2 to 3
   copies of it onto the screen, the cluster, and the chips/dust (at most 18 + 6 small copies). No gradients, paths or
   allocations a frame (the chips are a fixed pool). Fewer effects (st.lowFx): no sheen or glints, half the chips;
   reduced motion: the sheen still, fewer chips.
   API: PET_CALCITE.bind(g, cal) (BAS.calcify each tick) | .state(g, me, h) -> the stone this frame or null (the dungeon's
   drawPet) | .lay(c, N, q, S) (12-arcade drawPetSprite, after the pet's picture) | .after(c, g, sx, sy, T) (the chips and
   dust, in the world, after the pet) | .drew(g) (this frame's stone was laid: the old 2D / GPU feet are skipped) | .ST
   (counts, for tests). Nothing here changes the mechanic: BAS.calcify's numbers, rooting and damage are as they were. */
const PET_CALCITE = (() => {
  const TAU = Math.PI * 2, TS = 512, TT = 256,   // (TT: the calcite texture's side; the cut, rim and cracks at TS)
    U0 = 1.2, V0 = 2.05, SPAN = 2.4;   // the texture covers x -1.2..1.2, y -2.05..0.35 (the pet's height units, feet at 0)
  const ST = { part: {}, bakes: 0, bakeMs: 0, lays: 0, chips: 0, bursts: 0, shatters: 0 };
  const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const calm = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const mkCv = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const hh = (a, b, s) => { let n = (a * 374761393 + b * 668265263 + s * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const rnd = s => { let x = (s * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const P = typeof BAS !== 'undefined' ? BAS : {};
  const C_HI = hex(P.CALCITE_HI || '#F0EBDB'), C_M = hex(P.CALCITE || '#D8D1BB'), C_D = hex(P.CALCITE_D || '#B3AB95'), O_HI = hex(P.OCHRE_HI || '#C4B38C'), O_D = hex(P.OCHRE_D || '#6E6046');
  // value noise (bake only)
  const vn = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hh(xi, yi, s), b = hh(xi + 1, yi, s), c = hh(xi, yi + 1, s), d = hh(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, s) => vn(x, y, s) * 0.55 + vn(x * 2.1, y * 2.1, s + 7) * 0.3 + vn(x * 4.3, y * 4.3, s + 13) * 0.15;

  /* ---- the bakes (once for the game) ---- */
  let B = null;
  function bake() {
    if (B) return B; const t0 = now();
    const tm = (k, f) => { const t1 = now(), v = f(); ST.part[k] = +(now() - t1).toFixed(1); return v; };
    B = { tex: tm('tex', texBake), edge: null, rim: null, crack: tm('crack', crackBake), sheen: sheenBake(), rub: tm('rub', rubBake), chips: chipBake(), dust: dustBake(), glint: glintBake() };
    const ER = tm('edge', edgeBake); B.edge = ER.edge; B.rim = ER.rim;
    ST.bakes++; ST.bakeMs += now() - t0; return B;
  }
  // the calcite: a faceted crystalline mass (a jittered grid of facets, each lit by its own tilt, bright edges between),
  // pale and mottled, fine grain, ochre flecks, rose-ochre veins and a few glints
  function texBake() {
    const TS = TT, q = TT / 512, cv = mkCv(TS, TS), x = cv.getContext('2d'), im = x.getImageData(0, 0, TS, TS), D = im.data, G = 11, cell = TS / G, R = rnd(919);
    const seeds = []; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) seeds.push([(i + 0.15 + R() * 0.7) * cell, (j + 0.15 + R() * 0.7) * cell, (R() - 0.5) * 1.1, (R() - 0.5) * 1.1, R()]);
    const lx = -0.55, ly = -0.75, GS = 4, GW = Math.ceil(TS / GS) + 2, N0 = new Float32Array(GW * GW), OC = new Float32Array(GW * GW);   // (the slow noises on a coarse grid, sampled smoothly)
    for (let j = 0; j < GW; j++) for (let i = 0; i < GW; i++) { N0[j * GW + i] = fbm(i * GS / (70 * q), j * GS / (70 * q), 3); OC[j * GW + i] = fbm(i * GS / (46 * q) + 9, j * GS / (46 * q), 11); }
    const gs = (A, px, py) => { const u = px / GS, v = py / GS, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, o = j * GW + i; return (A[o] * (1 - fu) + A[o + 1] * fu) * (1 - fv) + (A[o + GW] * (1 - fu) + A[o + GW + 1] * fu) * fv; };
    for (let py = 0; py < TS; py++) for (let px = 0; px < TS; px++) {
      const ci = Math.floor(px / cell), cj = Math.floor(py / cell); let d1 = 1e9, d2 = 1e9, b1 = null;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = ci + di, jj = cj + dj; if (ii < 0 || jj < 0 || ii >= G || jj >= G) continue; const s = seeds[jj * G + ii], dx = px - s[0], dy = py - s[1], d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; b1 = s; } else if (d < d2) d2 = d; }
      const e = (Math.sqrt(d2) - Math.sqrt(d1)) / q, edge = 1 - sm(0, 2.2, e), lip = sm(1.2, 2.4, e) * (1 - sm(2.4, 4.2, e));
      const lit = 0.93 + (b1[2] * lx + b1[3] * ly) * 0.28, n0 = gs(N0, px, py), n1 = vn(px / (3.1 * q), py / (3.1 * q), 5), ochre = sm(0.58, 0.8, gs(OC, px, py)) * 0.35;
      let r, g, b; const m = sm(0.25, 0.85, n0);
      if (m < 0.5) { const k = m * 2; r = C_D[0] + (C_M[0] - C_D[0]) * k; g = C_D[1] + (C_M[1] - C_D[1]) * k; b = C_D[2] + (C_M[2] - C_D[2]) * k; } else { const k = (m - 0.5) * 2; r = C_M[0] + (C_HI[0] - C_M[0]) * k; g = C_M[1] + (C_HI[1] - C_M[1]) * k; b = C_M[2] + (C_HI[2] - C_M[2]) * k; }
      r += (O_HI[0] - r) * ochre; g += (O_HI[1] - g) * ochre; b += (O_HI[2] - b) * ochre;
      let L = lit * (0.96 + (n1 - 0.5) * 0.1) * (1 - edge * 0.13) + lip * (b1[4] > 0.5 ? 0.09 : -0.04);
      const fl = hh(px, py, 77); if (fl < 0.012) { const k = 0.45; r += (O_D[0] - r) * k; g += (O_D[1] - g) * k; b += (O_D[2] - b) * k; } else if (fl > 0.996) L += 0.12;
      const o = (py * TS + px) * 4; D[o] = Math.min(255, r * L); D[o + 1] = Math.min(255, g * L); D[o + 2] = Math.min(255, b * L); D[o + 3] = 255; }
    x.putImageData(im, 0, 0);
    // veins: rose-ochre threads with a pale companion, wandering down and across
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (let v = 0; v < 7; v++) { let px = R() * TS, py = R() * TS * 0.3, a = Math.PI * (0.3 + R() * 0.4); const pts = [[px, py]]; for (let s = 0; s < 14; s++) { a += (R() - 0.5) * 0.7; px += Math.cos(a) * 22; py += Math.sin(a) * 22; pts.push([px, py]); }
      for (const [w, col, dx0] of [[2.4, 'rgba(160,112,96,.28)', 0], [1.1, 'rgba(150,96,84,.5)', 0], [0.9, 'rgba(255,252,244,.55)', 1.4]]) { const dx = dx0 * q; x.strokeStyle = col; x.lineWidth = Math.max(0.6, w * q); x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0] + dx, p[1] - dx) : x.moveTo(p[0] + dx, p[1] - dx)); x.stroke(); }
      for (let s = 2; s < pts.length - 2; s += 4) { const [qx, qy] = pts[s]; let bx = qx, by = qy, ba = a + (R() - 0.5) * 2.2; x.strokeStyle = 'rgba(150,100,88,.35)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(bx, by); for (let k = 0; k < 4; k++) { ba += (R() - 0.5) * 0.8; bx += Math.cos(ba) * 10 * q; by += Math.sin(ba) * 10 * q; x.lineTo(bx, by); } x.stroke(); } }
    // glints: tiny four-point stars on facet corners
    for (let i = 0; i < 26; i++) { const s = seeds[Math.floor(R() * seeds.length)], gx = s[0] + (R() - 0.5) * cell * 0.6, gy = s[1] + (R() - 0.5) * cell * 0.6, r = (2 + R() * 2.5) * Math.max(0.6, q); x.fillStyle = 'rgba(255,255,250,.85)'; x.beginPath(); x.moveTo(gx, gy - r); x.lineTo(gx + r * 0.22, gy); x.lineTo(gx, gy + r); x.lineTo(gx - r * 0.22, gy); x.closePath(); x.moveTo(gx - r, gy); x.lineTo(gx, gy + r * 0.22); x.lineTo(gx + r, gy); x.lineTo(gx, gy - r * 0.22); x.closePath(); x.fill(); }
    return cv;
  }
  // the crystal front: a row of calcite crystals (sharp scalenohedra of mixed heights, a few standing proud) as the cut
  // (edge: opaque ABOVE the crystals, what is taken away) and its lit rim (rim: a bright edge on each crystal's lit face, a
  // shade on its other, a pale band and a soft lip below: the crust's thickness); EH px tall = 0.32 of the pet's height
  const EH = Math.round(TS / SPAN * 0.32), EB = Math.round(TS / SPAN * 0.27);   // (the profile's base line EB px from the band's top)
  function edgeBake() {
    const R = rnd(4242), U = TS / SPAN, pk = []; let xx = -10;   // crystals: [apex x, half width, height, apex lean, base centre x]
    while (xx < TS + 10) { if (R() < 0.3) { xx += U * (0.04 + R() * 0.06); continue; } const w = U * (0.07 + R() * 0.1), hgt = U * (0.035 + R() * 0.08 + (R() < 0.2 ? 0.05 : 0)), lean = (R() - 0.5) * w * 0.7; pk.push([xx + w / 2 + lean, w / 2, hgt, lean, xx + w / 2]); xx += w * (0.7 + R() * 0.5); }
    const wave = new Float32Array(TS), prof = new Float32Array(TS), who = new Int16Array(TS);
    for (let i = 0; i < TS; i++) { wave[i] = U * 0.028 * (Math.sin(i / U * 7.3) * 0.6 + (vn(i / 23, 0, 9) - 0.5) * 1.6); let best = 0, w = -1;
      for (let j = 0; j < pk.length; j++) { const p = pk[j], cx = p[4], dl = i + 0.5 - (cx - p[1]), dr = (cx + p[1]) - (i + 0.5); if (dl < 0 || dr < 0) continue; const ax = p[0], hgt = i + 0.5 < ax ? p[2] * dl / Math.max(1, ax - (cx - p[1])) : p[2] * dr / Math.max(1, (cx + p[1]) - ax); if (hgt > best) { best = hgt; w = j; } }
      prof[i] = best + wave[i]; who[i] = w; }
    const edge = mkCv(TS, EH), ex = edge.getContext('2d'), ei = ex.getImageData(0, 0, TS, EH), ED = ei.data;
    const rim = mkCv(TS, EH), rx = rim.getContext('2d'), ri = rx.getImageData(0, 0, TS, EH), RD = ri.data;
    for (let py = 0; py < EH; py++) for (let px = 0; px < TS; px++) {
      const line = EB - prof[px], base = EB - wave[px], d = py + 0.5 - line, o = (py * TS + px) * 4;   // d < 0 above the cut
      ED[o] = ED[o + 1] = ED[o + 2] = 0; ED[o + 3] = Math.round(255 * Math.max(0, Math.min(1, 0.5 - d)));
      if (d < -0.5) continue;
      const j = who[px], p = j >= 0 ? pk[j] : null; let r = 255, g = 252, b = 244, a = 0;
      if (p && py < base) {   // inside a crystal: its ridge from the apex to the base's centre, the lit face left of it, the shaded right
        const apY = base - p[2], k = Math.max(0, Math.min(1, (py + 0.5 - apY) / Math.max(1, p[2]))), rx2 = p[0] + (p[4] - p[0]) * k, dx = px + 0.5 - rx2;
        if (Math.abs(dx) < 0.9) a = 0.85; else if (dx < 0) a = d < 1.4 ? 0.95 : 0.42; else { r = 96; g = 86; b = 78; a = d < 1.4 ? 0.55 : 0.34; } }
      else if (d < 1.4) a = 0.9;   // the lit edge where there is no crystal
      else if (py < base + 2.5) a = 0.38;   // a pale band at the crystals' foot
      else if (py < base + 8) { r = 66; g = 56; b = 50; a = 0.2 * (1 - (py - base - 2.5) / 5.5); }   // the crust's lip, a soft shade under it
      RD[o] = r; RD[o + 1] = g; RD[o + 2] = b; RD[o + 3] = Math.round(255 * a); }
    ex.putImageData(ei, 0, 0); rx.putImageData(ri, 0, 0);
    return { edge, rim };
  }
  // the crack web: from three hearts over the body, dark seams with a lit lip, branching (drawn in as the statue breaks)
  function crackBake() {
    const cv = mkCv(TS, TS), x = cv.getContext('2d'), R = rnd(777), k = TS / SPAN, ox = U0 * k, oy = V0 * k; x.lineCap = 'round'; x.lineJoin = 'round';
    const walk = (px, py, a, n, w, depth) => { const pts = [[px, py]]; for (let s = 0; s < n; s++) { a += (R() - 0.5) * 0.9; px += Math.cos(a) * k * 0.07; py += Math.sin(a) * k * 0.07; pts.push([px, py]); if (depth < 2 && R() < 0.22) walk(px, py, a + (R() < 0.5 ? -1 : 1) * (0.6 + R() * 0.6), Math.floor(n * 0.5), w * 0.65, depth + 1); }
      for (const [lw, col, dd] of [[w + 1.6, 'rgba(255,250,240,.65)', 1.1], [w, 'rgba(38,30,26,.92)', 0]]) { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0] + dd, p[1] + dd) : x.moveTo(p[0] + dd, p[1] + dd)); x.stroke(); } };
    for (const [cx, cy] of [[0.05, -0.5], [-0.22, -0.95], [0.2, -1.3]]) { const n = 4 + Math.floor(R() * 2); for (let i = 0; i < n; i++) walk(ox + cx * k, oy + cy * k, i / n * TAU + R() * 0.6, 7 + Math.floor(R() * 5), 1.8, 0); }
    return cv;
  }
  // the sheen: a soft pale band, drawn sliding slowly across the stone
  function sheenBake() { const cv = mkCv(128, 128), x = cv.getContext('2d'), gr = x.createLinearGradient(0, 128, 128, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.42, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,253,246,.85)'); gr.addColorStop(0.56, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return cv; }
  // the cluster at its feet: calcite crystals standing in a heap of pale grit (RW x RH px = 1.3 x 0.52 of the pet)
  const RW = 256, RH = 104;
  function rubBake() {
    const cv = mkCv(RW, RH), x = cv.getContext('2d'), R = rnd(31337), base = RH * 0.8;
    { const gr = x.createRadialGradient(RW / 2, base, 0, RW / 2, base, RW * 0.5); gr.addColorStop(0, 'rgba(20,16,14,.45)'); gr.addColorStop(1, 'rgba(20,16,14,0)'); x.save(); x.translate(RW / 2, base); x.scale(1, 0.24); x.translate(-RW / 2, -base); x.fillStyle = gr; x.beginPath(); x.arc(RW / 2, base, RW * 0.5, 0, TAU); x.fill(); x.restore(); }
    // a low heap of pale grit, lit from the upper left
    { x.beginPath(); x.moveTo(RW * 0.1, base + 3); for (let i = 0; i <= 16; i++) { const u = i / 16, X = RW * (0.1 + 0.8 * u), Y = base + 3 - Math.sin(u * Math.PI) * RH * (0.16 + 0.05 * Math.sin(u * 13)); x.lineTo(X, Y); } x.closePath();
      const gr = x.createLinearGradient(RW * 0.3, base - RH * 0.2, RW * 0.6, base + 4); gr.addColorStop(0, '#EDE7D6'); gr.addColorStop(1, '#A99E86'); x.fillStyle = gr; x.fill(); x.strokeStyle = 'rgba(58,50,44,.6)'; x.lineWidth = 1.2; x.stroke(); }
    const cr = [];
    for (let i = 0; i < 7; i++) { const u = (i / 6 - 0.5) * 2 + (R() - 0.5) * 0.2, w = (17 + R() * 12) * (1 - Math.abs(u) * 0.3), hgt = (18 + R() * 38) * (1 - Math.abs(u) * 0.55), tilt = u * 0.85 + (R() - 0.5) * 0.4; cr.push([RW / 2 + u * RW * 0.33, base + 1 + R() * 5, w, hgt, tilt]); }
    cr.sort((a, b) => a[1] - b[1]);
    for (const [cx, cy, w, hgt, tl] of cr) { const ux = Math.sin(tl), uy = -Math.cos(tl), nx = -uy, ny = ux, hw = w / 2, sh = hgt * 0.74;
      const L0 = [cx - nx * hw, cy - ny * hw], R0b = [cx + nx * hw, cy + ny * hw], L1 = [L0[0] + ux * sh, L0[1] + uy * sh], R1 = [R0b[0] + ux * sh, R0b[1] + uy * sh], M0 = [cx + nx * hw * 0.1, cy + ny * hw * 0.1], M1 = [M0[0] + ux * sh * 1.04, M0[1] + uy * sh * 1.04], A = [cx + ux * hgt, cy + uy * hgt];
      const face = (pts, col) => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fillStyle = col; x.fill(); };
      face([L0, L1, M1, M0], '#F3EFE3'); face([M0, M1, R1, R0b], '#B9AF99'); face([L1, A, M1], '#FFFFFA'); face([M1, A, R1], '#D2C9B2');
      x.strokeStyle = 'rgba(255,255,250,.95)'; x.lineWidth = 1; x.beginPath(); x.moveTo(M0[0], M0[1]); x.lineTo(M1[0], M1[1]); x.lineTo(A[0], A[1]); x.stroke();
      x.strokeStyle = 'rgba(52,44,38,.8)'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(L0[0], L0[1]); x.lineTo(L1[0], L1[1]); x.lineTo(A[0], A[1]); x.lineTo(R1[0], R1[1]); x.lineTo(R0b[0], R0b[1]); x.stroke(); }
    for (let i = 0; i < 40; i++) { const gx = RW / 2 + (R() - 0.5) * RW * 0.8, gy = base + 1 + R() * 6, r = 1 + R() * 2.2; x.fillStyle = R() < 0.5 ? '#E8E2D2' : '#A89D86'; x.beginPath(); x.moveTo(gx - r, gy); x.lineTo(gx - r * 0.2, gy - r); x.lineTo(gx + r, gy - r * 0.3); x.lineTo(gx + r * 0.4, gy + r * 0.7); x.closePath(); x.fill(); }
    return cv;
  }
  // chips: six faceted shards (lit top face, shaded side, a dark rim), 32 px
  function chipBake() { const out = [], R = rnd(555); for (let v = 0; v < 6; v++) { const cv = mkCv(32, 32), x = cv.getContext('2d'), n = 5 + (v % 3), pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + R() * 0.5, r = 8 + R() * 7; pts.push([16 + Math.cos(a) * r, 16 + Math.sin(a) * r * (0.7 + R() * 0.3)]); }
      x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fillStyle = 'rgb(168,158,138)'; x.fill(); x.strokeStyle = 'rgba(52,44,38,.85)'; x.lineWidth = 1.6; x.stroke();
      x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < Math.ceil(n / 2) + 1; i++) x.lineTo(pts[i][0], pts[i][1]); x.lineTo(16 + (R() - 0.5) * 4, 16 + (R() - 0.5) * 4); x.closePath(); x.fillStyle = v % 2 ? 'rgb(242,238,226)' : 'rgb(226,219,200)'; x.fill();
      x.strokeStyle = 'rgba(255,255,250,.9)'; x.lineWidth = 1; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); x.lineTo(pts[1][0], pts[1][1]); x.stroke(); out.push(cv); } return out; }
  function dustBake() { const cv = mkCv(64, 64), x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(236,230,214,.75)'); gr.addColorStop(0.5, 'rgba(220,212,192,.35)'); gr.addColorStop(1, 'rgba(210,200,180,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return cv; }
  function glintBake() { const cv = mkCv(32, 32), x = cv.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,252,240,.5)'); gr.addColorStop(1, 'rgba(255,250,235,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); x.fillStyle = 'rgba(255,255,255,.95)'; x.fillRect(15, 2, 2, 28); x.fillRect(2, 15, 28, 2); return cv; }

  /* ---- the state: which game, its calcify, the front's height (eased), what was laid ---- */
  const BRK = 0.28; let SRC = null; const M = { f: 0, rootK: 0, lastT: -1, prevStage: 0, prevRoot: false, drewT: -1, drewG: null, brk: 0 };
  const S = { f: 0, rooted: false, crack: 0, flash: 0, a: 0.3, fade: 1, t: 0, k: 0, cal: null };
  function bind(g, cal) { if (!SRC || SRC.g !== g || SRC.cal !== cal) { SRC = { g, cal }; M.f = 0; M.rootK = 0; M.lastT = -1; M.prevStage = 0; M.prevRoot = false; M.brk = 0; for (const C of CH) C.life = 0; for (const D of DU) D.life = 0; } }
  function state(g, me, h, T) {
    if (!SRC || SRC.g !== g || !me || me.dead) return null; const cal = SRC.cal, t = g.t, dt = M.lastT < 0 ? 0 : Math.max(0, Math.min(0.1, t - M.lastT)); M.lastT = t;
    const rooted = cal.rooted > 0, k = rooted ? 3 : cal.k, stage = Math.floor(k + 1e-6);
    // events: a stage gained (dust and chips at the front), rooted (a burst round the feet), the statue breaking, stone falling away
    if (T) { const ux = me.x, uy = me.y, hu = h / T;
      if (rooted && !M.prevRoot) burst(ux, uy, hu, 1.05, 10, 6);
      else if (!rooted && M.prevRoot) { shatter(ux, uy, hu); M.brk = BRK; M.f = 0; }
      else if (!rooted && stage > M.prevStage) burst(ux, uy, hu, M.f + 0.3, 4, 3);
      else if (!rooted && stage < M.prevStage && M.f > 0.1) crumble(ux, uy, hu, M.f); }
    M.prevStage = stage; M.prevRoot = rooted;
    // the front eases to where the meter says (rooted: over the whole pet, quickly)
    const want = rooted ? 2.1 : k > 0.01 ? 0.05 + 0.3 * k : 0; M.f += (want - M.f) * (1 - Math.exp(-dt * (rooted ? 14 : want < M.f ? 6 : 9)));
    M.rootK = rooted ? Math.min(1, M.rootK + dt * 6) : 0; M.brk = Math.max(0, M.brk - dt);
    S.t = t; S.k = k; S.cal = cal; S.fade = 1;
    // (broken: the statue's shell, cracked through, falls away over BRK seconds as its chips fly)
    if (M.brk > 0 && !rooted) { S.f = 2.1; S.rooted = true; S.crack = 1; S.flash = 0; S.a = 0.42; S.fade = M.brk / BRK; return S; }
    if (M.f < 0.012 && !rooted) return null;
    S.f = M.f; S.rooted = rooted; S.crack = rooted ? sm(0.48, 0.02, cal.rooted) : 0; S.flash = Math.max(0, cal.flashT || 0) / 0.4 * (rooted ? 0.4 : 0.6); S.a = 0.2 + 0.16 * M.rootK;
    return S;
  }
  /* ---- laid over the pet's picture N (12-arcade petSnap: N.cv, its region sx sy sw sh in px, x0 y0 w h in units of N.ph,
     drawn here at q = h / N.ph): the stone cut to the picture's outline, under it the pet's own light ---- */
  let Z = null, ZX = null;
  function lay(c, N, q, s) {
    if (!N || !N.sw || !N.sh) return; const b = bake(); ST.lays++;
    if (!Z) { Z = mkCv(N.sw, N.sh); ZX = Z.getContext('2d'); } else if (Z.width < N.sw || Z.height < N.sh) { Z.width = Math.max(Z.width, N.sw); Z.height = Math.max(Z.height, N.sh); }
    const z = ZX, W = N.sw, H = N.sh, pp = N.sw / N.w, Hs = N.ph * pp, ox = N.x0 * pp, oy = N.y0 * pp, ts = SPAN * Hs, tx = -U0 * Hs - ox, ty = -V0 * Hs - oy;
    z.setTransform(1, 0, 0, 1, 0, 0); z.globalAlpha = 1; z.globalCompositeOperation = 'source-over'; z.clearRect(0, 0, Math.min(Z.width, W + 2), Math.min(Z.height, H + 2));
    z.drawImage(b.tex, tx, ty, ts, ts);
    if (!lowFx()) { const ph = calm() ? 0.35 : ((s.t * 0.22) % 1.6) - 0.3, sw = Hs * 1.1; z.globalCompositeOperation = 'lighter'; z.globalAlpha = s.rooted ? 0.3 : 0.2; z.drawImage(b.sheen, -ox - Hs * 1.1 + ph * Hs * 2.2, -oy - Hs * 1.6 + ph * Hs * 0.5, sw * 1.6, sw * 1.6); z.globalCompositeOperation = 'source-over'; z.globalAlpha = 1; }
    if (s.crack > 0) { z.globalAlpha = Math.min(1, s.crack * 1.4); z.drawImage(b.crack, tx, ty, ts, ts); z.globalAlpha = 1; }
    // the cut: everything above the crystal front taken away
    const fy = -s.f * Hs - oy, eh = EH / (TS / SPAN) * Hs, top = fy - EB / EH * eh;
    if (top > 0) { z.globalCompositeOperation = 'destination-out'; z.fillRect(0, 0, W, Math.ceil(top) + 1); z.drawImage(b.edge, tx, top, ts, eh); z.globalCompositeOperation = 'source-atop'; z.drawImage(b.rim, tx, top, ts, eh); }
    // the pet's outline
    z.globalCompositeOperation = 'destination-in'; z.drawImage(N.cv, N.sx, N.sy, W, H, 0, 0, W, H); z.globalCompositeOperation = 'source-over';
    // onto the pet: the stone's colour with the pet's own light, then the stone itself, a flash as a stage lands
    const dx = N.x0 * q, dy = N.y0 * q, dw = N.w * q, dh = N.h * q, a0 = c.globalAlpha, op = c.globalCompositeOperation;
    const fd = s.fade == null ? 1 : s.fade;
    c.globalCompositeOperation = 'color'; c.globalAlpha = a0 * fd; c.drawImage(Z, 0, 0, W, H, dx, dy, dw, dh);
    c.globalCompositeOperation = 'overlay'; c.drawImage(Z, 0, 0, W, H, dx, dy, dw, dh);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = a0 * s.a * fd; c.drawImage(Z, 0, 0, W, H, dx, dy, dw, dh);
    if (s.flash > 0.02) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = a0 * s.flash * 0.5; c.drawImage(Z, 0, 0, W, H, dx, dy, dw, dh); }
    // the cluster of crystals at its feet, growing with the stone
    { const h = N.ph * q, kk = Math.min(1, s.f / 0.65), sc = 0.45 + 0.55 * kk, rw = 1.3 * h * sc, rh = rw * RH / RW; c.globalCompositeOperation = 'source-over'; c.globalAlpha = a0 * Math.min(1, s.f * 6) * fd; c.drawImage(b.rub, -rw / 2, -rh * 0.78 + h * 0.06, rw, rh); }
    c.globalAlpha = a0; c.globalCompositeOperation = op;
    M.drewT = s.t; M.drewG = SRC && SRC.g;
  }
  function drew(g) { return !!(SRC && SRC.g === g && M.drewG === g && g.t - M.drewT < 0.25 && g.t >= M.drewT); }   // (laid in this frame, or a moment ago: asked from the update too)

  /* ---- chips and dust in the world (a fixed pool: x y in tiles, z its height in tiles over the floor) ---- */
  const NC = 18, ND = 8, CH = [], DU = []; let nChip = 0, nDust = 0;
  for (let i = 0; i < NC; i++) CH.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, va: 0, s: 0, v: 0, life: 0, max: 1, b: 0 });
  for (let i = 0; i < ND; i++) DU.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, s: 0, life: 0, max: 1 });
  const R0 = rnd(9001);
  function chip(x, y, z, sp, up, sz, life) { const C = CH[nChip++ % NC], a = R0() * TAU, v = sp * (0.45 + R0() * 0.7); C.x = x; C.y = y; C.z = z; C.vx = Math.cos(a) * v; C.vy = Math.sin(a) * v * 0.6; C.vz = up * (0.5 + R0() * 0.8); C.a = R0() * TAU; C.va = (R0() - 0.5) * 18; C.s = sz * (0.6 + R0() * 0.7); C.v = Math.floor(R0() * 6); C.life = C.max = life * (0.8 + R0() * 0.4); C.b = 0; ST.chips++; }
  function dust(x, y, z, sp, sz, life) { const D = DU[nDust++ % ND], a = R0() * TAU; D.x = x + Math.cos(a) * 0.15; D.y = y + Math.sin(a) * 0.1; D.z = z; D.vx = Math.cos(a) * sp; D.vy = Math.sin(a) * sp * 0.5; D.s = sz * (0.8 + R0() * 0.5); D.life = D.max = life; }
  const nOf = n => Math.max(1, Math.round(n * (lowFx() ? 0.5 : 1) * (calm() ? 0.6 : 1)));
  function burst(x, y, hu, f, nc, nd) { ST.bursts++; const z = Math.min(1, f) * hu; for (let i = 0; i < nOf(nc); i++) chip(x, y, z, 1.4, 2.0, hu * 0.055, 0.6); for (let i = 0; i < nOf(nd); i++) dust(x, y, z * 0.5, 0.8, hu * 0.22, 0.55); }
  function shatter(x, y, hu) { ST.shatters++; for (let i = 0; i < nOf(NC); i++) chip(x, y, hu * (0.15 + R0() * 0.75), 2.8, 3.0, hu * 0.075, 0.85); for (let i = 0; i < nOf(ND); i++) dust(x, y, hu * (0.15 + R0() * 0.5), 1.3, hu * 0.3, 0.7); }
  function crumble(x, y, hu, f) { for (let i = 0; i < nOf(4); i++) chip(x, y, Math.min(1, f) * hu * (0.5 + R0() * 0.5), 0.7, 0.4, hu * 0.045, 0.5); }
  let lastA = -1;
  function after(c, g, sx, sy, T) {
    if (!SRC || SRC.g !== g) return; const t = g.t, dt = lastA < 0 ? 0 : Math.max(0, Math.min(0.05, t - lastA)); lastA = t; if (!B) return;
    const a0 = c.globalAlpha;
    for (const D of DU) { if (D.life <= 0) continue; D.life -= dt; D.x += D.vx * dt; D.y += D.vy * dt; D.z += 0.4 * dt; D.vx *= 1 - dt * 2.5; D.vy *= 1 - dt * 2.5; if (D.life <= 0) continue;
      const u = 1 - D.life / D.max, r = D.s * T * (0.6 + u * 0.9); c.globalAlpha = a0 * 0.55 * (1 - u) * Math.min(1, u * 8 + 0.3); c.drawImage(B.dust, sx(D.x) - r, sy(D.y) - D.z * T - r * 0.8, r * 2, r * 1.6); }
    for (const C of CH) { if (C.life <= 0) continue; C.life -= dt; C.vz -= 14 * dt; C.x += C.vx * dt; C.y += C.vy * dt; C.z += C.vz * dt; C.a += C.va * dt;
      if (C.z < 0) { C.z = 0; if (C.b++ < 1 && C.vz < -1) { C.vz = -C.vz * 0.35; C.vx *= 0.5; C.vy *= 0.5; C.va *= 0.5; } else { C.vz = 0; C.vx *= 1 - dt * 8; C.vy *= 1 - dt * 8; C.va *= 1 - dt * 8; } }
      if (C.life <= 0) continue; const r = C.s * T, X = sx(C.x), Y = sy(C.y);
      c.globalAlpha = a0 * Math.min(1, C.life / C.max * 3); if (C.z > 0.02) { c.globalAlpha *= 0.35; c.drawImage(B.dust, X - r * 0.7, Y - r * 0.2, r * 1.4, r * 0.4); c.globalAlpha = a0 * Math.min(1, C.life / C.max * 3); }
      c.save(); c.translate(X, Y - C.z * T); c.rotate(C.a); c.drawImage(B.chips[C.v], -r, -r, r * 2, r * 2); c.restore(); }
    c.globalAlpha = a0;
  }
  // (warm-up: bake on a stage's loading so the first calcification does not stall a frame)
  function warm() { bake(); }
  return { bind, state, lay, after, drew, warm, ST, bake };
})();
// (the bakes on the Basilica's loading screen, a job of their own: about 50 ms of script on a desktop, so a first
// calcification mid-fight never stalls a frame)
try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.basilica; if (Rf && !Rf.__calP) { Rf.__calP = 1; const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) {} return a.concat([() => { try { PET_CALCITE.warm(); } catch (e) {} }]); }; } } catch (e) {}
