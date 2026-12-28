/* ---------- How an Anima on feet gets about (v674) ----------
   Samael and Asmodeus stand on the ground, so what is in the way has to be gone round. Their steps used to go through the dungeon's
   walkPoint, which finds a free spot for something PLACED: at a rock or a wall it answers with the nearest open spot in a ring of 0.3
   tiles and more, so sixty times a second the body was thrown aside and back. RULE: never step a body with walkPoint.
   Here: `way` looks for the way round (a search over half tiles about him, kept for a moment and followed by sight), `step` moves him and
   lets him slide along what he brushes, `leap` carries him over what has no way round (a gap, a ledge the pet has hopped), in one arc.
   With nothing in the way `way` answers the goal itself and `step` adds the step, so an open floor is what it always was.
   One of these for each kind (20g4, 20g5: animaWalk(X)); what it remembers of an Anima is a.way. */
function animaWalk(X) {
  const RB = 0.4, RW = 0.46, RF = 0.72, H = 0.5, HALF = 20, N = HALF * 2 + 1, MAX = 600;   // his body against walls; the way's width; the width it would rather have; the search's step and reach (10 tiles)
  const hit = (x, y, r) => (X.blocked ? X.blocked(x, y, r, 0) : false);
  const cost = new Int16Array(N * N), from = new Int16Array(N * N), kind = new Int8Array(N * N), B = Array.from({ length: MAX + 24 }, () => []);
  function line(x0, y0, x1, y1, r) { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 0.2)); for (let i = 1; i <= n; i++) if (hit(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r)) return false; return true; }
  /* the way from him to the spot nearest the goal that he can stand on: [x, y] by [x, y], the last one that spot */
  function search(x, y, tx, ty) {
    cost.fill(32000); kind.fill(-1); for (const b of B) b.length = 0; const c0 = HALF * N + HALF, at = i => [x + (i % N - HALF) * H, y + ((i / N | 0) - HALF) * H]; cost[c0] = 0; from[c0] = -1; B[0].push(c0); let best = c0, bd = Math.hypot(tx - x, ty - y), inn = hit(x, y, RW);
    for (let c = 0; c <= MAX; c++) { const q = B[c]; for (let h = 0; h < q.length; h++) { const i = q[h]; if (cost[i] !== c) continue; const gx = i % N, gy = i / N | 0, p = at(i), d = Math.hypot(tx - p[0], ty - p[1]); if ((d < bd - 0.05) && (kind[i] !== 2)) { bd = d; best = i; } if (d < 0.36 && kind[i] !== 2) { c = MAX + 1; break; }
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const nx = gx + b, ny = gy + a; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; const j = ny * N + nx; if (cost[j] <= c) continue;
        if (kind[j] < 0) { const s = at(j); kind[j] = hit(s[0], s[1], RW) ? (inn && Math.hypot(s[0] - x, s[1] - y) < 2.2 ? 2 : 3) : hit(s[0], s[1], RF) ? 1 : 0; } const w = kind[j]; if (w === 3 || (w === 2 && i !== c0 && kind[i] !== 2)) continue;   /* (2: he stands in something already: out of it, not into it) */
        const e = c + (a && b ? 7 : 5) + (w === 2 ? 16 : w === 1 ? 4 : 0); if (e < cost[j] && e <= MAX) { cost[j] = e; from[j] = i; B[e].push(j); } } } }
    const P = []; for (let i = best; i >= 0; i = from[i]) P.push(at(i)); P.reverse(); const e = P[P.length - 1]; if (line(e[0], e[1], tx, ty, RW)) P.push([tx, ty]); return P;
  }
  /* where to head for on the way to (tx, ty): { x, y } the next place in sight, d: how far it is the whole way, open: nothing is in between; gx, gy: where it ends */
  function way(a, tx, ty, dt) {
    const W = a.way || (a.way = { P: null, i: 0, t: 0, off: 0 }); W.t -= dt;
    if (line(a.x, a.y, tx, ty, RW)) { W.P = null; W.off = 0; return { x: tx, y: ty, gx: tx, gy: ty, d: Math.hypot(tx - a.x, ty - a.y), open: true }; }
    if (!W.P || W.t <= 0) { W.t = 0.2; W.P = search(a.x, a.y, tx, ty); W.i = Math.min(1, W.P.length - 1); }
    const P = W.P; while (W.i < P.length - 1 && (Math.hypot(P[W.i][0] - a.x, P[W.i][1] - a.y) < 0.15 || line(a.x, a.y, P[W.i + 1][0], P[W.i + 1][1], RW))) W.i++;
    let d = Math.hypot(P[W.i][0] - a.x, P[W.i][1] - a.y); for (let i = W.i + 1; i < P.length; i++) d += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); const e = P[P.length - 1];
    W.off = d < 0.9 && Math.hypot(e[0] - tx, e[1] - ty) > 2.2 ? W.off + dt : 0;   // (as near as his feet take him, and still not there)
    return { x: P[W.i][0], y: P[W.i][1], gx: e[0], gy: e[1], d, open: false };
  }
  /* one step: he slides along what he brushes; the speed `V` { vx, vy } loses what the wall took. How far he came */
  function step(a, mx, my, V) {
    const x = a.x, y = a.y; if (!hit(x + mx, y + my, RB) || hit(x, y, RB)) { a.x += mx; a.y += my; return Math.hypot(mx, my); }
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(mx), Math.abs(my)) / 0.12)); let bx = 0, by = 0; for (let i = 0; i < n; i++) { if (hit(a.x + mx / n, a.y, RB)) bx = 1; else a.x += mx / n; if (hit(a.x, a.y + my / n, RB)) by = 1; else a.y += my / n; }
    if (V) { if (bx) V.vx = 0; if (by) V.vy = 0; } return Math.hypot(a.x - x, a.y - y);
  }
  /* over what has no way round: true while he is in the air (nothing else is his then). go(dir): he sets off; land(): his feet are down */
  function leap(a, dt, tx, ty, go, land) {
    const W = a.way; if (!W) return false; let L = W.leap;
    if (!L) { if (!(W.off > 0.45) || tx == null) return false; W.off = 0; const p = X.walkPoint(tx, ty, { r: 0.6, mv: 0, x: a.x, y: a.y }), d = Math.hypot(p.x - a.x, p.y - a.y); if (d < 1.2 || d > 11 || hit(p.x, p.y, RB)) return false; L = W.leap = { x0: a.x, y0: a.y, x: p.x, y: p.y, t: 0, T: 0.42 + d * 0.045, h: 0.7 + d * 0.14 }; W.P = null; if (go) go(Math.atan2(p.y - a.y, p.x - a.x)); }
    L.t += dt; const u = Math.min(1, L.t / L.T); a.x = L.x0 + (L.x - L.x0) * u; a.y = L.y0 + (L.y - L.y0) * u; a.dropZ = L.h * 4 * u * (1 - u); if (u >= 1) { a.dropZ = 0; W.leap = null; if (land) land(); return false; } return true;
  }
  return { way, step, leap, free: a => { if (a.way && a.way.leap) a.dropZ = 0; a.way = null; } };
}
