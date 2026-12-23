// (AF-trav, W2) The pet's reliable hop and double-jump reach, measured with the real mover on rigs of known shape.
// One function, no outside names, so the same text runs in node (tools/forest/trav-sim.js) and inside the game's page
// (tests/_forest-trav-reach.js sends measureReach.toString() to the real stage).
//
// A RIG is stamped into a block of deep forest far from everything (the block is put back afterwards): a flat runway, a
// trench of open air, far ground `dz` metres higher or lower. Two kinds of trench have the same width wherever they are crossed:
//   axis      lips along tile edges, N whole tiles of air (N = 1, 2, 3): crossed along +x, -x, +y or -y;
//   diagonal  staircase lips, n = 2 anti-diagonal rows of air: sqrt(2) tiles crossed along a diagonal (n = 4: 2.83).
// A TRIAL: the pet stands 5 tiles back, runs at the lip with the stick held; Jump is pressed `lead` frames before the frame at
// which the lip would have stopped it (lead 0 = the last moment, standing presses are negative leads); the stick stays held.
// It succeeds if the pet next stands on the far ground with no fall. For a double jump the second press comes t2 frames later.
//   lateMax   the longest lead (s) for which every lead from 0 up to it succeeds
//   reach     W + v * lateMax: the widest trench a last-moment press would cross (tiles, lip to lip)
//   reliable  reach - v * EARLY: what is crossed by every press from the last moment back to EARLY (7 frames: 0.117 s, half a tile) early
// env: { T: { K, G, H, MW, MH, NOH }, me, place(x, y, zMetres), frame(mx, my), jump(), falls() -> count so far, falling() -> bool }
function measureReach(env, opts) {
  opts = opts || {};
  const T = env.T, MW = T.MW, MH = T.MH, K = T.K, G = T.G, H = T.H, NOH = T.NOH, me = env.me, DT = 1 / 60, V = 4.3, EARLY = opts.early == null ? 7 / 60 : opts.early;
  const DZ = opts.dz || [-6, -4, -3, -2, -1.5, -1, -0.5, 0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2], Hq0 = 160 /* 40 m */;
  // a block of deep forest, B tiles square, nothing walkable within it
  const B = 48; let bx = -1, by = -1;
  outer: for (let y = 8; y + B < MH - 8; y += 8) for (let x = 8; x + B < MW - 8; x += 8) { let ok = true; for (let yy = y; yy < y + B && ok; yy += 2) for (let xx = x; xx < x + B; xx += 2) if (K[yy * MW + xx] !== 0) { ok = false; break; } if (!ok) continue;
    for (let yy = y; yy < y + B && ok; yy++) for (let xx = x; xx < x + B; xx++) if (K[yy * MW + xx] !== 0) { ok = false; break; } if (ok) { bx = x; by = y; break outer; } }
  if (bx < 0) return { error: 'no block of deep forest found' };
  const keep = { K: [], G: [], H: [] }; for (let yy = by; yy < by + B; yy++) for (let xx = bx; xx < bx + B; xx++) { const i = yy * MW + xx; keep.K.push(K[i]); keep.G.push(G[i]); keep.H.push(H[i]); }
  const restore = () => { let n = 0; for (let yy = by; yy < by + B; yy++) for (let xx = bx; xx < bx + B; xx++) { const i = yy * MW + xx; K[i] = keep.K[n]; G[i] = keep.G[n]; H[i] = keep.H[n]; n++; } };
  const set = (x, y, k, h) => { if (x < bx || y < by || x >= bx + B || y >= by + B) return; const i = y * MW + x; K[i] = k; G[i] = k === 8 ? 2 : k ? 1 : 0; H[i] = k && k !== 8 ? h : NOH; };
  const clear = () => { for (let yy = by; yy < by + B; yy++) for (let xx = bx; xx < bx + B; xx++) set(xx, yy, 0, 0); };
  const cx = bx + B / 2, cy = by + B / 2;
  // a rig: dir = [dx, dy] (one of eight), w = N tiles (axis) or n rows (diagonal), dz metres. Returns the lane's line and where the far ground starts
  function rig(dir, w, dz, depth) {
    clear(); const dx = dir[0], dy = dir[1], diag = dx !== 0 && dy !== 0, hq1 = Hq0 + Math.round(dz * 4), fq = depth ? Math.min(Hq0, hq1) - Math.round(depth * 4) : 0, tk = depth ? 6 : 8;
    if (!diag) { // along = tiles from the lip (negative: runway), across = -3..3
      for (let a = -14; a < w + 14; a++) for (let c = -3; c <= 3; c++) { const x = Math.floor(cx) + (dx ? a * dx : c) + (dx < 0 ? -1 : 0), y = Math.floor(cy) + (dy ? a * dy : c) + (dy < 0 ? -1 : 0);
        if (a < 0) set(x, y, 6, Hq0); else if (a < w) set(x, y, tk, fq); else set(x, y, 6, hq1); }
      return { floor: !!depth, ux: dx, uy: dy, W: w, x0: Math.floor(cx) + (dx ? 0 : 0.5), y0: Math.floor(cy) + (dy ? 0 : 0.5), hq1 }; }
    // diagonal: rows a = sx * tx + sy * ty about the centre; the lip's mean line is half a row past the last ground row
    const tx0 = Math.floor(cx), ty0 = Math.floor(cy);
    for (let yy = -16; yy <= 16; yy++) for (let xx = -16; xx <= 16; xx++) { const a = dx * xx + dy * yy, c = -dy * xx + dx * yy; if (Math.abs(c) > 7) continue; if (a < -18 || a > w + 18) continue;
      if (a <= 0) set(tx0 + xx, ty0 + yy, 6, Hq0); else if (a <= w) set(tx0 + xx, ty0 + yy, tk, fq); else set(tx0 + xx, ty0 + yy, 6, hq1); }
    const s = Math.SQRT1_2; return { floor: !!depth, ux: dx * s, uy: dy * s, W: w * s, x0: tx0 + 0.5 + dx * 0.25, y0: ty0 + 0.5 + dy * 0.25, hq1 };   /* (x0, y0): on the mean lip line, on the lane's middle */
  }
  // one trial. lead frames before the stop; t2 > 0: a second press t2 frames after the first. off: lateral offset of the lane's line
  // the last moment: the frame at which the lip stops the pet, or (a gully: it would walk off and drop in) its last frame on the runway
  function stopFrame(R, off) { const px = -R.uy, py = R.ux; env.place(R.x0 - R.ux * 5 + px * off, R.y0 - R.uy * 5 + py * off, Hq0 / 4);
    let still = 0; for (let f = 0; f < 240; f++) { const x = me.x, y = me.y; env.frame(R.ux, R.uy); const mv = Math.hypot(me.x - x, me.y - y); if (mv < 0.02) { if (++still >= 2) return f - 1; } else still = 0;
      if (R.floor && (me.x - R.x0) * R.ux + (me.y - R.y0) * R.uy >= 0) return f; } return -1; }
  function trial(R, off, fs, lead, t2) { const px = -R.uy, py = R.ux; env.place(R.x0 - R.ux * 5 + px * off, R.y0 - R.uy * 5 + py * off, Hq0 / 4);
    const f0 = env.falls(), n = fs - lead; for (let f = 0; f < n; f++) env.frame(R.ux, R.uy);
    if (!env.jump()) return { ok: false, why: 'no hop' };
    let top = 0;
    for (let f = 0; f < 110; f++) { if (t2 > 0 && f === t2) env.jump(); env.frame(R.ux, R.uy); if (me.z > top) top = me.z; if (env.falls() > f0) return { ok: false, why: 'fall', top };
      if (!me.jump && (me.z || 0) < 0.01 && f > 3) break; }
    const far = (me.x - R.x0) * R.ux + (me.y - R.y0) * R.uy, ok = me.afq === R.hq1 && far > R.W - 0.5 && env.falls() === f0;
    return { ok, why: ok ? '' : 'short', far, top }; }
  function lateMax(R, off, t2) { const fs = stopFrame(R, off); if (fs < 0) return { fs, k: -1 };
    if (!R.floor) for (let lead = -3; lead < 0; lead++) if (!trial(R, off, fs, lead, t2).ok) return { fs, k: -1, stand: false };
    let k = -1; for (let lead = 0; lead <= 70; lead++) { if (!trial(R, off, fs, lead, t2).ok) break; k = lead; }
    return { fs, k, stand: true }; }
  const out = { r: me.r, block: [bx, by], early: EARLY, v: V, single: [], double: [], gully: [], notes: [] };
  const AX = opts.axisDirs || [[1, 0], [0, -1]], DG = opts.diagDirs || [[1, 1], [1, -1]], OFFS = [0, 0.37, -0.61];
  try {
    for (const dz of DZ) {
      const row = { dz, axis: {}, diag: {} };
      for (const N of [1, 2, 3]) { let worst = 1e9; for (const d of AX) { const R = rig(d, N, dz); for (const off of OFFS.slice(0, 2)) { const m = lateMax(R, off, 0); worst = Math.min(worst, m.k); } } row.axis[N] = worst; }
      for (const n of [2, 4]) { let worst = 1e9; for (const d of DG) { const R = rig(d, n, dz); for (const off of OFFS) { const m = lateMax(R, off, 0); worst = Math.min(worst, m.k); } } row.diag[n] = worst; }
      // reach from the widest trench still crossed (frames -> tiles); the estimates from the narrower ones are kept to show they agree
      const est = [], add = (W, k) => { if (k >= 0) est.push(W + V * k * DT); };
      for (const N of [1, 2, 3]) add(N, row.axis[N]); const estD = []; for (const n of [2, 4]) if (row.diag[n] >= 0) estD.push(n * Math.SQRT1_2 + V * row.diag[n] * DT);
      row.reach = est.length ? Math.min.apply(null, est) : 0; row.reachDiag = estD.length ? Math.min.apply(null, estD) : 0; row.spread = est.length ? Math.max.apply(null, est) - row.reach : 0;
      row.reliable = row.reach ? row.reach - V * EARLY : 0; row.reliableDiag = row.reachDiag ? row.reachDiag - V * EARLY : 0;
      out.single.push(row);
    }
    // the double jump: the second press at the hop's top (16 frames) and anywhere from 8 to 28 frames after the first
    for (const dz of (opts.dz2 || [-4, -2, 0, 1, 2, 3, 3.5, 4, 4.5, 5, 5.5])) {
      const row = { dz, at: {} };
      for (const t2 of [8, 16, 22, 28]) { let est = 1e9; for (const N of [2, 3, 4, 5, 6]) { let worst = 1e9; for (const d of AX) { const R = rig(d, N, dz); worst = Math.min(worst, lateMax(R, 0, t2).k); } if (worst >= 0) est = Math.min(est, N + V * worst * DT); } row.at[t2] = est > 1e8 ? 0 : est; }
      row.reachTop = row.at[16]; row.reach = Math.min(row.at[8], row.at[16], row.at[22], row.at[28]); row.reliable = row.reach ? row.reach - V * EARLY : 0;
      out.double.push(row);
    }
    // a GULLY: the trench has a floor `depth` metres under the lower lip (a real lower walkway: a hop that falls short stands in it).
    // The world rebases a hop's arc over lower ground, so a deeper gully draws the hop down further: its depth sets the reach
    if (!opts.noGully) for (const dz of (opts.dzG || [0, 0.25, 0.5, -0.25, -0.5])) for (const depth of (opts.depths || [1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75, 4, 4.25, 4.5, 4.75, 5, 5.5, 6])) {
      let worst = 1e9; for (const d of AX) { const R = rig(d, 1, dz, depth); for (const off of OFFS.slice(0, 2)) worst = Math.min(worst, lateMax(R, off, 0).k); }
      const reach = worst >= 0 ? 1 + V * worst * DT : 0; out.gully.push({ dz, depth, k: worst, reach, reliable: reach ? reach - V * EARLY : 0 }); }
    // the highest ledge climbed with no trench at all (the lip right at the runway's end), single and double
    { const climb = t2 => { let best = -1; for (let dz = 0.25; dz <= 6.01; dz += 0.25) { const R = rig([1, 0], 0, dz); const m = lateMax(R, 0, t2); if (m.fs < 0 || m.k >= Math.round(EARLY / DT)) best = dz; else if (dz > best + 0.5) break; } return best; };
      out.climb = { single: climb(0), double: climb(16) }; }
  } finally { restore(); }
  return out;
}
if (typeof module !== 'undefined') module.exports = { measureReach };
