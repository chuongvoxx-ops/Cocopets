/* ---------- (FA-boss1) AF_BM, what the forest's living bosses are made with, and THORNWAKE on the GPU ----------
   AF_BM    the modelling kit of the four bosses of 30g1a / 30g2a / 30g3a / 30g4a (one mesh a boss, skinned to at most 48 bones, posed every
            frame, drawn in one pass by the forest's own small program (AF_ART); the shared GLM shader is not touched):
     field, skin   a body grown from round masses that melt into each other (a distance field, meshed once by surface nets, its bone
            weights, its tone and its occlusion read from the same field), so that a shoulder is a shoulder and not two balls
     comb   fur, moss and cloak ends as curved tapering tufts combed over that body, pushed out of it wherever they would sink in
     tube, column, leaf, fern, sheet ...   horns, roots, basalt, plants, cloth, wings
     rig    bones by name; forward kinematics, two-bone legs, feet that stay where they stand in the world and step
     def / draw(id, c, S)   a boss's model and its one entry.
            S = { X, Y (canvas), T (px a tile), t (s), a (heading), x, y (world, tiles), k (idle walk run tell strike recover stun stagger
            call threat exposed), ix (move), u (0..1 of that phase), side, hp (0..1), flex, st (an object the caller keeps: the state) }
            -> true if it was drawn; false: the caller's flat figure stands in (no WebGL, still compiling, a software rasteriser)
     hook(id, c, b, V)      the same from the framework's own draw(c, b, V)
   Model space: x ahead, y to the beast's right, z up, in tiles; the camera is the dungeon's (the floor squashed by GY), the heading is
   corrected so that on the screen the beast points exactly along m.a: what it aims at is what it hits. ---------- */
const AF_BM = (() => {
  const PI = Math.PI, TAU = PI * 2, GY = 0.72, ZK = 0.695, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, hyp = Math.hypot;
  const cl = (v, a, b) => (v < (a = a == null ? 0 : a) ? a : v > (b = b == null ? 1 : b) ? b : v), mix = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], mad = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.sqrt(dot(a, a)), nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)];
  const rng = s => { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  /* turns: [x, y, z, w] */
  const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qa = (x, y, z, a) => { const s = sin(a / 2); return [x * s, y * s, z * s, cos(a / 2)]; }, QI = [0, 0, 0, 1];
  const qr = (q, v) => { const x = q[0], y = q[1], z = q[2], w = q[3], tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
  const qn = q => { const l = hyp(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
  const arc = (a, b) => { a = nrm(a); b = nrm(b); const d = dot(a, b); if (d < -0.9999) return qa(0, 0, 1, PI); const c = crs(a, b); return qn([c[0], c[1], c[2], 1 + d]); };
  /* eul(pitch, yaw, roll): pitch > 0 lowers the nose, yaw > 0 turns to its right, roll > 0 drops its right side */
  const eul = (p, y, r) => qm(qm(qa(0, 0, 1, y || 0), qa(0, 1, 0, p || 0)), qa(1, 0, 0, -(r || 0)));

  /* ================= the field: round masses, melted together ================= */
  /* a mass: { b: bone, a: centre or end, b2: the other end (a rounded cone, radii r, r2) | r: [x, y, z] radii, q: its turn, k: how far it melts, tone, stiff } */
  function field(P) {
    for (const s of P) { if (s.b2) { const d = sub(s.b2, s.a), R = max(s.r, s.r2) + 0.02; s.d = d; s.dd = dot(d, d) || 1e-9; s.lo = [0, 1, 2].map(i => min(s.a[i], s.b2[i]) - R); s.hi = [0, 1, 2].map(i => max(s.a[i], s.b2[i]) + R); } else { const R = s.q ? max(s.r[0], s.r[1], s.r[2]) : 0; s.qi = s.q ? [-s.q[0], -s.q[1], -s.q[2], s.q[3]] : null; s.lo = [0, 1, 2].map(i => s.a[i] - (R || s.r[i])); s.hi = [0, 1, 2].map(i => s.a[i] + (R || s.r[i])); } s.k = s.k == null ? 0.18 : s.k; }
    const ds = (s, x, y, z) => { let px = x - s.a[0], py = y - s.a[1], pz = z - s.a[2];
      if (s.b2) { const h = cl((px * s.d[0] + py * s.d[1] + pz * s.d[2]) / s.dd); px -= s.d[0] * h; py -= s.d[1] * h; pz -= s.d[2] * h; return Math.sqrt(px * px + py * py + pz * pz) - mix(s.r, s.r2, h); }
      if (s.qi) { const v = qr(s.qi, [px, py, pz]); px = v[0]; py = v[1]; pz = v[2]; }
      const r = s.r, ax = px / r[0], ay = py / r[1], az = pz / r[2], k0 = Math.sqrt(ax * ax + ay * ay + az * az), bx = ax / r[0], by = ay / r[1], bz = az / r[2], k1 = Math.sqrt(bx * bx + by * by + bz * bz); return k1 < 1e-6 ? -min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1; };
    const sm = (a, b, k) => { const h = max(0, k - abs(a - b)) / k; return min(a, b) - h * h * k * 0.25; };
    const f = p => { let d = 9; for (const s of P) { const m = s.k + 0.6; if (d < 8 && (p[0] < s.lo[0] - m || p[0] > s.hi[0] + m || p[1] < s.lo[1] - m || p[1] > s.hi[1] + m || p[2] < s.lo[2] - m || p[2] > s.hi[2] + m)) continue; d = sm(d, ds(s, p[0], p[1], p[2]), s.k); } return d; };
    const grad = p => { const e = 0.012; return nrm([f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])]); };
    /* the two bones that hold a point, and its tone, from the masses nearest to it */
    const hold = p => { const W = {}; let tn = 0, tw = 0; for (const s of P) { const d = ds(s, p[0], p[1], p[2]), w = Math.exp(-max(0, d + 0.06) * (s.stiff || 9)); if (w < 1e-4) continue; W[s.b] = (W[s.b] || 0) + w; tn += w * (s.tone || 0); tw += w; }
      const L = Object.keys(W).map(b => [+b, W[b]]).sort((a, b) => b[1] - a[1]), a = L[0] || [0, 1], b = L[1] || a; return { a: a[0], b: b[0], w: b === a ? 0 : b[1] / (a[1] + b[1]), tone: tw ? tn / tw : 0 }; };
    const occ = (p, n) => { let o = 0; for (const h of [0.1, 0.24, 0.5]) o += max(0, h - f(mad(p, n, h))) / h * (h < 0.2 ? 0.45 : 0.32); return cl(1 - o * 0.95, 0.12, 1); };
    return { P, f, ds, sm, grad, hold, occ };
  }

  /* ================= the mesh ================= */
  function mesher(q) {
    const A = [], I = [], B = []; let n = 0, HB = [0, 0, 0], CC = [1, 1, 1];     // A: fourteen numbers a vertex (place, normal, material, tone or edge, along, two of its own, colour); B: bone a, bone b, the weight of b, occlusion
    const M = {
      q, get nv() { return n; }, get nt() { return I.length / 3; }, A, B, I,
      hold(a, b, w) { HB = [a, b == null ? a : b, w || 0]; return M; },
      col(c) { CC = c || [1, 1, 1]; return M; },
      v(p, nn, m, e, a, o, h, x, y) { h = h || HB; A.push(p[0], p[1], p[2], nn[0], nn[1], nn[2], m, e || 0, a == null ? 1 : a, x || 0, y || 0, CC[0], CC[1], CC[2]); B.push(h[0], h[1], h[2], o == null ? 1 : o); return n++; },
      tri(a, b, c) { I.push(a, b, c); }, quad(a, b, c, d) { I.push(a, b, c, a, c, d); },
      /* the body: surface nets over the field's box */
      *skin(F, h, m, o) { o = o || {}; const P = F.P, lo = [9, 9, 9], hi = [-9, -9, -9]; for (const s of P) for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], s.lo[i]); hi[i] = max(hi[i], s.hi[i]); }
        const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 5), O = lo.map(v => v - 2 * h), D = new Float32Array(N[0] * N[1] * N[2]).fill(9), ix = (i, j, k) => i + N[0] * (j + N[1] * k);
        let wk = 0; for (const s of P) { if (++wk % 6 === 0) yield; const m2 = s.k + 2 * h, a = [0, 1, 2].map(i => max(0, Math.floor((s.lo[i] - m2 - O[i]) / h))), b = [0, 1, 2].map(i => min(N[i] - 1, Math.ceil((s.hi[i] + m2 - O[i]) / h))); for (let k = a[2]; k <= b[2]; k++) for (let j = a[1]; j <= b[1]; j++) for (let i = a[0]; i <= b[0]; i++) { const t = ix(i, j, k); D[t] = F.sm(D[t], F.ds(s, O[0] + i * h, O[1] + j * h, O[2] + k * h), s.k); } }
        const V = new Int32Array(D.length).fill(-1), out = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
        for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) { if (j === 0 && k % 3 === 0) yield; for (let i = 0; i < N[0] - 1; i++) { const c = []; let neg = 0; for (let t = 0; t < 8; t++) { const d = D[ix(i + (t & 1), j + ((t >> 1) & 1), k + (t >> 2))]; c.push(d); if (d < 0) neg++; } if (!neg || neg === 8) continue;
          let sx = 0, sy = 0, sz = 0, cn = 0; for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) { const u = c[a] / (c[a] - c[b]); sx += mix(a & 1, b & 1, u); sy += mix((a >> 1) & 1, (b >> 1) & 1, u); sz += mix(a >> 2, b >> 2, u); cn++; }
          let p = [O[0] + (i + sx / cn) * h, O[1] + (j + sy / cn) * h, O[2] + (k + sz / cn) * h], g = F.grad(p); p = mad(p, g, -F.f(p)); g = F.grad(p); const H = F.hold(p); let g2 = g; if (o.dent) { const t = nrm(crs(abs(g[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], g)), b = crs(g, t), d0 = o.dent(p, g), e = 0.012, dt = (o.dent(mad(p, t, e), g) - d0) / e, db = (o.dent(mad(p, b, e), g) - d0) / e; g2 = nrm(add(g, add(mul(t, -dt), mul(b, -db)))); } const id = M.v(o.dent ? mad(p, g, o.dent(p, g)) : p, g2, m, o.tone ? o.tone(p, g, H.tone) : H.tone, o.aux ? o.aux(p, g) : 0.5, F.occ(p, g), [H.a, H.b, H.w]); V[ix(i, j, k)] = id; out.push({ p, n: g, a: H.a, b: H.b, w: H.w, tone: H.tone }); } }
        for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) { const d = D[ix(i, j, k)] < 0; for (let x = 0; x < 3; x++) { const e = [x === 0 ? 1 : 0, x === 1 ? 1 : 0, x === 2 ? 1 : 0], d2 = D[ix(i + e[0], j + e[1], k + e[2])] < 0; if (d === d2) continue; const u = [x === 1 ? 1 : 0, x === 2 ? 1 : 0, x === 0 ? 1 : 0], w = [x === 2 ? 1 : 0, x === 0 ? 1 : 0, x === 1 ? 1 : 0];
          const a = V[ix(i, j, k)], b = V[ix(i - u[0], j - u[1], k - u[2])], c = V[ix(i - u[0] - w[0], j - u[1] - w[1], k - u[2] - w[2])], z = V[ix(i - w[0], j - w[1], k - w[2])]; if (a < 0 || b < 0 || c < 0 || z < 0) continue; if (d) M.quad(a, b, c, z); else M.quad(a, z, c, b); } }
        return out; },
      /* a tuft: a curved roof-shaped blade from its root to a point; path(u) -> place, nn the skin's normal under it; its own numbers: across -1..1, a seed */
      lock(path, wd, nn, m, tone, seg, hold, o) { o = o || {}; const n0 = n, sd = (n0 * 0.618) % 1; for (let j = 0; j <= seg; j++) { const u = j / seg, p = path(u), t = nrm(sub(path(min(1, u + 0.06)), path(max(0, u - 0.06)))), s = nrm(crs(t, nn)), w = wd * (u < 0.25 ? 0.75 + u : 1 - Math.pow((u - 0.25) / 0.75, 2.1)), h = hold(u), up = nrm(crs(s, t)), ao = o.ao != null ? o.ao : cl(0.4 + u * 0.9);
          if (j === seg) { M.v(p, nrm(add(nn, mul(t, 0.3))), m, tone, 1, ao, h, 0, sd); break; }
          M.v(mad(p, s, -w), nrm(add(up, mul(s, -0.6))), m, tone - 0.05, u, ao * 0.85, h, -1, sd); M.v(mad(p, up, w * 0.3), up, m, tone + 0.04, u, ao, h, 0, sd); M.v(mad(p, s, w), nrm(add(up, mul(s, 0.6))), m, tone - 0.05, u, ao * 0.85, h, 1, sd); }
        for (let j = 0; j < seg - 1; j++) { const a = n0 + j * 3; M.quad(a, a + 1, a + 4, a + 3); M.quad(a + 1, a + 2, a + 5, a + 4); } const e = n0 + (seg - 1) * 3; M.tri(e, e + 1, e + 3); M.tri(e + 1, e + 2, e + 3); },
      /* tufts combed over a body: V its points (skin's return), rule(v, r) -> null or { gap, len, w, dir, lift, tone, seg, sag, m, wild, tip: [bone, how much] } */
      comb(F, V, rule, seed) { const r = rng(seed), L = V.slice(), got = []; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = L[i]; L[i] = L[j]; L[j] = t; }
        const G = new Map(), fl = p => p.map(v => Math.floor(v * 4));
        for (const v of L) { const o = rule(v, r); if (!o) continue; let ok = true; const g = fl(v.p);
          for (let x = -1; ok && x < 2; x++) for (let y = -1; ok && y < 2; y++) for (let z = -1; ok && z < 2; z++) for (const w of G.get((g[0] + x) + ',' + (g[1] + y) + ',' + (g[2] + z)) || []) if (len(sub(w.p, v.p)) < min(o.gap, w.gap)) { ok = false; break; }
          if (!ok) continue; const k = g.join(); if (!G.has(k)) G.set(k, []); G.get(k).push({ p: v.p, gap: o.gap });
          let d = sub(o.dir, mul(v.n, dot(o.dir, v.n))); d = nrm(add(nrm(d), mul([r() - 0.5, r() - 0.5, r() - 0.5], o.wild == null ? 0.5 : o.wild))); const ln = o.len * (0.75 + r() * 0.5), sag = o.sag == null ? 0.25 : o.sag, pts = []; let p = mad(v.p, v.n, -0.02);
          for (let j = 0; j <= 6; j++) { pts.push(p); const lift = (o.lift == null ? 0.35 : o.lift) * (1 - j / 7), s = nrm(add(add(d, mul(v.n, lift)), [0, 0, -sag * j / 6 * 1.6])); p = mad(p, s, ln / 6); const f = F.f(p), need = 0.015 + 0.05 * (j / 6); if (f < need) p = mad(p, F.grad(p), need - f); }
          const path = u => { const x = u * 6, i = min(5, Math.floor(x)); return lerp(pts[i], pts[i + 1], x - i); }, tip = o.tip, base = v.w > 0.5 ? v.b : v.a;
          M.lock(path, o.w * (0.8 + r() * 0.4), v.n, o.m, cl((o.tone == null ? v.tone : o.tone) + (r() - 0.5) * 0.22), o.seg || 3, tip ? u => [base, tip[0], cl(u * tip[1])] : () => [v.a, v.b, v.w], o); got.push(v); } return got; },
      /* a tube along a smooth curve: rad(u, ph) its radius */
      tube(P, rad, m, o) { o = o || {}; const rg = max(3, Math.round((o.rings || 10) * (o.fixed ? 1 : q))), sg = max(4, Math.round((o.seg || 7) * (o.fixed ? 1 : min(1.3, q)))), C = curve(P), n0 = n; let up = o.up || [0, 0, 1];
        for (let j = 0; j <= rg; j++) { const u = j / rg, p = C(u), t = nrm(sub(C(min(1, u + 0.02)), C(max(0, u - 0.02)))); let s = crs(up, t); if (len(s) < 1e-3) s = crs([1, 0, 0.01], t); s = nrm(s); up = nrm(crs(t, s)); const h = o.hold ? o.hold(u, p) : HB, fl = o.flat || 1;
          for (let i = 0; i <= sg; i++) { const ph = i / sg * TAU + (o.twist || 0) * u, d = add(mul(s, cos(ph)), mul(up, sin(ph) * fl)); M.v(mad(p, d, rad(u, ph)), nrm(add(mul(s, cos(ph) * fl), mul(up, sin(ph)))), o.mf ? o.mf(u, ph) : m, o.e ? o.e(u, ph) : 0, o.a ? o.a(u, ph) : u, o.ao ? o.ao(p, d, u) : 1, h, u, i / sg); } }
        for (let j = 0; j < rg; j++) for (let i = 0; i < sg; i++) { const a = n0 + j * (sg + 1) + i; M.quad(a, a + 1, a + sg + 2, a + sg + 1); }
        if (o.cap) for (const [j, sgn] of o.cap > 1 ? [[rg, 1], [0, -1]] : [[rg, 1]]) { const p = C(j / rg), t = nrm(sub(C(min(1, j / rg + 0.02)), C(max(0, j / rg - 0.02)))), c0 = M.v(p, mul(t, sgn), m, 0, j / rg, 1, o.hold ? o.hold(j / rg, p) : HB); for (let i = 0; i < sg; i++) M.tri(c0, n0 + j * (sg + 1) + i, n0 + j * (sg + 1) + i + 1); } return C; },
      /* a flat face with its own corners; e = 1 at its rim (worn edges) */
      face(P, m, a, ao) { const k = P.length; let c = [0, 0, 0], nn = [0, 0, 0]; for (let i = 0; i < k; i++) { c = mad(c, P[i], 1 / k); nn = add(nn, crs(P[i], P[(i + 1) % k])); } nn = nrm(nn); const o = ao == null ? 1 : ao, c0 = M.v(c, nn, m, 0, a, o); for (let i = 0; i < k; i++) M.v(P[i], nn, m, 1, a, o); for (let i = 0; i < k; i++) M.tri(c0, c0 + 1 + i, c0 + 1 + (i + 1) % k); },
      /* a basalt column: n-sided, slightly tapered, its head broken aslant, its rim chamfered; `along` holds its own grey */
      column(p, d, r, h, m, o) { o = o || {}; d = nrm(d); const k = o.n || 6, rr = rng(o.seed || 1), s = nrm(crs(abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], d)), t = crs(d, s), rot = rr() * TAU, j = []; for (let i = 0; i < k; i++) j.push(0.86 + rr() * 0.28); const a = rr(), tl = (o.tilt == null ? 0.5 : o.tilt) * (0.5 + rr()), ta = rr() * TAU, ring = (z, f, tt) => j.map((w, i) => { const ph = rot + i / k * TAU, x = cos(ph) * r * f * w, y = sin(ph) * r * f * w; return add(add(p, mul(d, z + tt * (x * cos(ta) + y * sin(ta)))), add(mul(s, x), mul(t, y))); });
        const c = o.bev == null ? 0.16 : o.bev, R0 = ring(-h * 0.15, 1.06, 0), R1 = ring(h - r * c, 1, tl), R2 = ring(h, 1 - c, tl); for (let i = 0; i < k; i++) { const e = (i + 1) % k; M.face([R0[i], R0[e], R1[e], R1[i]], m, a, 0.62 + 0.38 * rr()); M.face([R1[i], R1[e], R2[e], R2[i]], m, a, 1); } M.face(R2, m, a, 1); },
      /* a crystal: a six-sided shaft that swells and comes to a point; `along` base to tip */
      gem(p, d, r, h, m, o) { o = o || {}; d = nrm(d); const k = o.n || 6, rr = rng(o.seed || 1), s = nrm(crs(abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], d)), t = crs(d, s), ro = rr() * TAU, j = []; for (let i = 0; i < k; i++) j.push(0.8 + rr() * 0.4); const ring = (z, f) => j.map((w, i) => { const a = ro + i / k * TAU; return add(mad(p, d, z * h), add(mul(s, cos(a) * r * f * w), mul(t, sin(a) * r * f * w))); }), A0 = ring(0, 0.72), A1 = ring(0.62 + rr() * 0.12, 1), tip = add(mad(p, d, h), mul(s, r * (rr() - 0.5) * 0.7));
        const f = (P, as) => { const nn = nrm(P.slice(2).reduce((q, w, i) => add(q, crs(sub(P[i + 1], P[0]), sub(w, P[0]))), [0, 0, 0])), i0 = P.map((q, i) => M.v(q, nn, m, 1, as[i], 1, null, i / P.length)); for (let i = 1; i < P.length - 1; i++) M.tri(i0[0], i0[i], i0[i + 1]); }; for (let i = 0; i < k; i++) { const e = (i + 1) % k; f([A0[i], A0[e], A1[e], A1[i]], [0, 0, 0.7, 0.7]); f([A1[i], A1[e], tip], [0.7, 0.7, 1]); } },
      /* a leaf or petal: two halves folded along the rib; b its bend */
      leaf(p, d, up, l, w, m, tone, b) { d = nrm(d); const s = nrm(crs(d, up)), u2 = nrm(crs(s, d)), bend = l * (b || 0), mid = add(mad(p, d, l * 0.5), mul(u2, bend)), tip = add(mad(p, d, l), mul(u2, -bend * 0.4)), a = M.v(p, u2, m, tone, 0, 0.7), c = M.v(mid, u2, m, tone, 0.5, 1, HB, 0, 1), e = M.v(add(mad(mid, s, w), mul(u2, w * 0.35)), nrm(add(u2, mul(s, -0.6))), m, tone, 0.5, 1, HB, 1), f = M.v(add(mad(mid, s, -w), mul(u2, w * 0.35)), nrm(add(u2, mul(s, 0.6))), m, tone, 0.5, 1, HB, -1), g = M.v(tip, u2, m, tone, 1, 1); M.tri(a, c, e); M.tri(a, f, c); M.tri(c, g, e); M.tri(c, f, g); },
      /* a fern: a bowed rib with paired leaflets */
      fern(p, d, l, m, tone, k) { const C = u => add(mad(p, d, l * u), [0, 0, l * (0.55 * u - 0.75 * u * u)]); for (let i = 1; i <= k; i++) { const u = i / (k + 0.6), q0 = C(u), t = nrm(sub(C(u + 0.05), C(u - 0.05))), s = nrm(crs(t, [0, 0, 1])), ll = l * 0.42 * sin(PI * (0.18 + 0.78 * u)), w = mul(t, l * 0.09); for (const g of [-1, 1]) { let nn = crs(s, t); if (nn[2] < 0) nn = mul(nn, -1); nn = nrm(add(nn, mul(s, 0.3 * g))); const a = M.v(mad(q0, w, -1), nn, m, tone, 0.2, 0.75), b = M.v(add(q0, w), nn, m, tone + 0.1, 0.4, 1), c = M.v(add(mad(q0, s, ll * g), mul(t, ll * 0.5)), nn, m, tone + 0.15, 1, 1); M.tri(a, b, c); } } },
      ball(c, r, m, e, a, sg) { sg = sg || 8; const n0 = n, rg = max(4, sg >> 1), R = Array.isArray(r) ? r : [r, r, r]; for (let j = 0; j <= rg; j++) for (let i = 0; i <= sg; i++) { const th = j / rg * PI, ph = i / sg * TAU, x = sin(th) * cos(ph), y = sin(th) * sin(ph), z = cos(th); M.v([c[0] + x * R[0], c[1] + y * R[1], c[2] + z * R[2]], nrm([x / R[0], y / R[1], z / R[2]]), m, e || 0, typeof a === 'function' ? a(x, y, z) : a, 1); } for (let j = 0; j < rg; j++) for (let i = 0; i < sg; i++) { const w = n0 + j * (sg + 1) + i; M.quad(w, w + 1, w + sg + 2, w + sg + 1); } },
      /* a sheet: pos(u, v) -> place; nu x nv cells */
      sheet(pos, nu, nv, m, o) { o = o || {}; const n0 = n, G = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) G.push(pos(i / nu, j / nv)); const at = (i, j) => G[cl(j, 0, nv) * (nu + 1) + cl(i, 0, nu)];
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { let nn = nrm(crs(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1)))); if (o.flip) nn = mul(nn, -1); const u = i / nu, v = j / nv; M.v(at(i, j), nn, o.mf ? o.mf(u, v) : m, o.e ? o.e(u, v) : 0, o.a ? o.a(u, v) : v, o.ao ? o.ao(u, v) : 1, o.hold ? o.hold(u, v) : HB, u, v); }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (o.hole && o.hole(i, j)) continue; const a = n0 + j * (nu + 1) + i; M.quad(a, a + 1, a + nu + 2, a + nu + 1); } },
      /* the kit's own mesh */
      done() { const K = AF_ART.builder(1); for (let i = 0; i < n; i++) { const a = i * 14, b = i * 4; K.m(A[a + 6]).c([A[a + 11], A[a + 12], A[a + 13]]).oc(cl(B[b + 3])).bn(B[b], B[b + 1], B[b + 2]); K.vert([A[a], A[a + 1], A[a + 2]], [A[a + 3], A[a + 4], A[a + 5]], A[a + 9], A[a + 10], cl(A[a + 7]), cl(A[a + 8])); } for (let i = 0; i < I.length; i += 3) K.tri(I[i], I[i + 1], I[i + 2]); const g = K.done(); g.raw = null; return g; },
    }; return M;
  }
  /* a smooth curve through points (Catmull-Rom), u 0..1 */
  function curve(P) { const k = P.length - 1; return u => { const x = cl(u) * k, i = min(k - 1, Math.floor(x)), t = x - i, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(k, i + 2)], r = [0, 0, 0]; for (let j = 0; j < 3; j++) r[j] = 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); return r; }; }

  /* ================= the rig ================= */
  /* bones: [[name, parent's name or '', rest place], ...], parents first; a pose turns each by its own turn and moves it in its parent's frame */
  function rig(L) { const ix = {}, N = L.length; L.forEach((b, i) => { ix[b[0]] = i; }); const par = L.map(b => (b[1] ? ix[b[1]] : -1)), rest = L.map(b => b[2]); if (N > 48 || par.some((p, i) => p == null || p >= i)) throw new Error('AF_BM.rig');
    return { ix, N, par, rest, make() { const q = L.map(() => QI), o = L.map(() => null), s = L.map(() => 1), Q = L.map(() => QI), W = rest.map(r => r.slice()), S = L.map(() => 1), pal = new Float32Array(48 * 8); for (let i = 0; i < 48; i++) { pal[i * 8 + 3] = 1; pal[i * 8 + 7] = 1; }
      const R = { ix, Q, W, S, pal, rest,
        clear() { for (let i = 0; i < N; i++) { q[i] = QI; o[i] = null; s[i] = 1; } },
        t(name, p, y, r) { const i = ix[name]; q[i] = q[i] === QI ? eul(p, y, r) : qm(q[i], eul(p, y, r)); }, mv(name, x, y, z) { const i = ix[name], a = o[i]; o[i] = a ? [a[0] + x, a[1] + y, a[2] + z] : [x, y, z]; }, sc(name, k) { s[ix[name]] = k; },
        run() { for (let i = 0; i < N; i++) R.one(i); },
        one(i) { const p = par[i]; if (p < 0) { Q[i] = q[i]; S[i] = s[i]; W[i] = o[i] ? add(rest[i], o[i]) : rest[i].slice(); } else { Q[i] = q[i] === QI ? Q[p] : qm(Q[p], q[i]); S[i] = S[p] * s[i]; let d = sub(rest[i], rest[p]); if (o[i]) d = add(d, o[i]); W[i] = add(W[p], mul(qr(Q[p], d), S[p])); } },
        at(name, p) { const i = ix[name]; return add(W[i], mul(qr(Q[i], sub(p, rest[i])), S[i])); },
        /* two bones reach a place: a (hip), b (knee), c (ankle, set at `to`); hint: which way the knee bends, model space; cq: the foot's own turn */
        ik(a, b, c, to, hint, cq) { const ia = ix[a], ib = ix[b], ic = ix[c], A = W[ia], l1 = len(sub(rest[ib], rest[ia])) * S[ia], l2 = len(sub(rest[ic], rest[ib])) * S[ia]; let d = sub(to, A), D = len(d) || 1e-6; const lim = (l1 + l2) * 0.998; if (D > lim) { d = mul(d, lim / D); D = lim; } D = max(D, abs(l1 - l2) + 0.01); const u = nrm(d), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), y = Math.sqrt(max(0, l1 * l1 - x * x)), h = nrm(sub(hint, mul(u, dot(hint, u)))), K = add(add(A, mul(u, x)), mul(h, y)), C = add(A, d), pq = Q[ia];
          Q[ia] = qm(arc(qr(pq, sub(rest[ib], rest[ia])), sub(K, A)), pq); Q[ib] = qm(arc(qr(pq, sub(rest[ic], rest[ib])), sub(C, K)), pq); Q[ic] = cq || pq; S[ib] = S[ia]; S[ic] = S[ia] * s[ic]; W[ib] = K; W[ic] = C; return C; },
        look() { for (let i = 0; i < N; i++) { const j = i * 8, r = qr(Q[i], mul(rest[i], S[i])), w = W[i], z = Q[i]; pal[j] = z[0]; pal[j + 1] = z[1]; pal[j + 2] = z[2]; pal[j + 3] = z[3]; pal[j + 4] = w[0] - r[0]; pal[j + 5] = w[1] - r[1]; pal[j + 6] = w[2] - r[2]; pal[j + 7] = S[i]; } return pal; },
      }; return R; } }; }

  /* ---- a value that follows with a spring (mane, tail, cloak, bells): s an object, k its name in it ---- */
  const spring = (s, k, to, dt, w, z) => { let a = s[k]; if (!a) a = s[k] = [to, 0]; const n = max(1, Math.ceil(dt / 0.017)), h = dt / n; for (let i = 0; i < n; i++) { a[1] += ((to - a[0]) * w * w - 2 * (z == null ? 0.35 : z) * w * a[1]) * h; a[0] += a[1] * h; } return a[0]; };

  /* ================= the state a caller keeps: channels that cross-fade, feet that stay where they stand, dust ================= */
  const state = D => ({ D, R: D.rig.make(), ch: {}, from: {}, key: '', kt: 0, t: null, x: 0, y: 0, a: 0, v: 0, w: 0, ph: 0, dir: 0, sp: {}, foot: null, dust: [] });
  /* the channels of the pose asked for, faded from the ones shown when it changed */
  function channels(Z, S, dt) { const key = S.k + ':' + (S.k === 'tell' || S.k === 'strike' || S.k === 'recover' ? S.ix : ''), out = {}; if (key !== Z.key) { Z.from = Object.assign({}, Z.ch); Z.kt = 0; Z.fresh = Z.key === ''; Z.key = key; } else Z.kt += dt; Z.D.pose(out, S, Z);
    const T = S.k === 'strike' ? 0.07 : S.k === 'stagger' ? 0.08 : 0.2, f = Z.fresh ? 1 : ss(0, T, Z.kt + dt); if (f < 1) for (const k of new Set(Object.keys(out).concat(Object.keys(Z.from)))) out[k] = mix(Z.from[k] || 0, out[k] || 0, f); Z.ch = out; return out; }
  /* the feet: L = [{ x, y (home, model, unturned), g (which take turns), ph (its place in the gallop) }]. Slow: each foot stands in the world until its
     home has left it, then steps over while the other group stays down. Fast: a gait by the distance covered. -> [{ p: [x, y, z] model, u: lift 0..1 }] */
  function feet(Z, L, S, dt, o) { const th = Z.th, c = cos(th), s = sin(th), F = Z.foot || (Z.foot = L.map(() => ({ p: [0, 0, 0], u: 0, wx: null, wy: 0, sw: -1, fx: 0, fy: 0 }))), tr = o.trot || 1.6, run = ss(tr, tr * 1.7, Z.v), gx = cos(Z.dir), gy = sin(Z.dir), st = o.stride || 0.5, lead = min(st, Z.v * (o.lead || 0.16));
    L.forEach((l, i) => { const f = F[i], hx = l.x * c - l.y * s, hy = l.x * s + l.y * c, wx = S.x + hx, wy = S.y + hy * GY;       // (home in the world: model y is world y / GY)
      if (f.wx == null || hyp(f.wx - wx, f.wy - wy) > 2.2) { f.wx = wx; f.wy = wy; f.sw = -1; }
      const off = hyp(f.wx - wx, (f.wy - wy) / GY), busy = F.some((q, j) => q.sw >= 0 && L[j].g !== l.g); let up = 0;
      if (f.sw < 0 && !busy && off > (Z.v > 0.15 ? st * 0.55 : 0.2) && run < 0.99) { f.sw = 0; f.fx = f.wx; f.fy = f.wy; }
      if (f.sw >= 0) { f.sw += dt / max(0.13, (o.T || 0.3) - Z.v * 0.05); const u = min(1, f.sw), e = ss(0, 1, u); f.wx = mix(f.fx, wx + gx * lead, e); f.wy = mix(f.fy, wy + gy * lead * GY, e); up = sin(PI * u); if (f.sw >= 1) { f.sw = -1; up = 0; if (o.land) o.land(i, f.wx, f.wy, 0.5); } }
      let px = f.wx - S.x, py = (f.wy - S.y) / GY;
      if (run > 0.001) { const q = (Z.ph + (l.ph || 0)) % 1, g = o.gallop || 0.8, air = q < 0.5, u = air ? q * 2 : q * 2 - 1, al = air ? mix(-1, 1, ss(0, 1, u)) : mix(1, -1, u), rx = hx + gx * al * g, ry = hy + gy * al * g; if (f.air && !air && run > 0.5 && o.land) o.land(i, S.x + rx, S.y + ry * GY, 1); f.air = air; px = mix(px, rx, run); py = mix(py, ry, run); up = mix(up, air ? sin(PI * u) * 1.15 : 0, run); if (run > 0.6) { f.wx = S.x + rx; f.wy = S.y + ry * GY; f.sw = -1; } }
      f.p = [px, py, up * (o.lift || 0.3)]; f.u = up; }); Z.run = run; return F; }
  function step(Z, S) { const dt = Z.t == null ? 0 : cl(S.t - Z.t, 0, 0.1), jump = Z.t == null || hyp(S.x - Z.x, S.y - Z.y) > 3, dx = S.x - Z.x, dy = S.y - Z.y; Z.t = S.t; Z.x = S.x; Z.y = S.y; Z.th = Math.atan2(sin(S.a) / GY, cos(S.a));
    if (jump) { Z.v = 0; Z.dir = Z.th; Z.w = 0; if (Z.foot) for (const f of Z.foot) f.wx = null; } else if (dt > 0) { const v = hyp(dx, dy / GY) / dt; Z.v += (v - Z.v) * min(1, dt * 9); if (v > 0.1) Z.dir = Math.atan2(dy / GY, dx); let da = Z.th - Z.a; while (da > PI) da -= TAU; while (da < -PI) da += TAU; Z.w += (da / dt - Z.w) * min(1, dt * 9); Z.ph = (Z.ph + v * dt / (Z.D.stride || 2.6)) % 1; } Z.a = Z.th; return dt; }

  /* ---- dust and chips a step throws up: 2D, a few dots a foot, gone in half a second ---- */
  let PUFF = null; function puffs() { if (PUFF || typeof document === 'undefined') return PUFF; PUFF = ['#CBB894', '#8E8A80', '#B9A6E8', '#F6C6E2'].map(col => { const s = document.createElement('canvas'); s.width = s.height = 48; const c = s.getContext('2d'), g = c.createRadialGradient(24, 24, 2, 24, 24, 24); g.addColorStop(0, col); g.addColorStop(0.45, col + '99'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(0, 0, 48, 48); return s; }); return PUFF; }
  function kick(Z, wx, wy, k, kind, n) { if (Z.dust.length > 34) return; const r = Z.rnd || (Z.rnd = rng(7)); for (let i = 0; i < (n || 3); i++) { const a = r() * TAU, v = (0.3 + r() * 0.7) * k; Z.dust.push({ x: wx + cos(a) * 0.12, y: wy + sin(a) * 0.08, z: 0.04, vx: cos(a) * v, vy: sin(a) * v * GY, vz: 0.35 + r() * 0.5 * k, t0: Z.t, L: 0.4 + r() * 0.35, r: (0.13 + r() * 0.16) * (0.7 + 0.5 * k), kind: kind || 0, chip: false }); } if (k > 0.8 && !kind) for (let i = 0; i < 2; i++) { const a = r() * TAU; Z.dust.push({ x: wx, y: wy, z: 0.05, vx: cos(a) * k * 1.3, vy: sin(a) * k * GY, vz: 1.6 + r() * 1.4, t0: Z.t, L: 0.5, r: 0.035 + r() * 0.03, kind: 1, chip: true }); } }
  function dust(c, Z, S) { const P = puffs(); if (!P || !Z.dust.length) return; Z.dust = Z.dust.filter(d => S.t - d.t0 < d.L && S.t >= d.t0); c.save(); const a0 = c.globalAlpha; for (const d of Z.dust) { const q = S.t - d.t0, u = q / d.L, z = max(0, d.z + d.vz * q - (d.chip ? 4.5 : 0.5) * q * q), X = S.X + (d.x + d.vx * q - S.x) * S.T, Y = S.Y + (d.y + d.vy * q - S.y - z * ZK) * S.T; if (d.chip) { c.globalAlpha = a0 * (1 - u * u); c.fillStyle = '#4C4A48'; c.beginPath(); c.arc(X, Y, d.r * S.T, 0, TAU); c.fill(); } else { const R = d.r * (0.6 + 1.5 * u) * S.T; c.globalAlpha = a0 * 0.62 * (1 - u); c.drawImage(P[d.kind] || P[0], X - R, Y - R * 0.8, R * 2, R * 1.6); } } c.restore(); }

  /* ================= definitions, building, drawing ================= */
  /* def(id, { rig, build(M, lod), pose(ch, S, Z), place(R, ch, S, Z, dt), x(ch, S, Z) -> 8 numbers for its materials, stride, under / over(c, S, Z): 2D before and after, items(Z, S, f) -> more of the kit's items in the same picture }) */
  const DEF = {}, CH = {}, X0 = [0, 0, 0, 0, 0, 0, 0, 0];
  const def = (id, d) => { d.id = id; d.mesh = {}; DEF[id] = d; return d; };
  /* a boss's mesh at a level of detail: 1 a fight's, 2 the studio's and the Bestiary's */
  function mesh(id, lod) { const D = DEF[id]; if (!D) return null; lod = lod || 1; if (!D.mesh[lod]) for (const q of making(D, lod)) void q; return D.mesh[lod]; }
  function* making(D, lod) { const M = mesher(lod > 1 ? 1.35 : 1); yield* D.build(M, lod); yield; const r = M.done(); D.mesh[lod] = r; }
  /* made ahead, a few milliseconds at a time (a boss is spawned well before it is in sight); warm() with no name: every boss, for a loading screen: -> true once all are made */
  function warm(id) { let all = true; for (const k of id ? [id] : Object.keys(DEF)) { const D = DEF[k]; if (!D || D.mesh[1]) continue; all = false; if (D.job) continue; D.job = making(D, 1); const go = () => { const t0 = Date.now(); try { while (Date.now() - t0 < 6) if (D.mesh[1] || D.job.next().done) { D.job = null; return; } } catch (e) { D.job = null; D.bad = true; return; } setTimeout(go, 12); }; setTimeout(go, 0); } return all; }
  const low = () => typeof st !== 'undefined' && !!st && !!st.lowFx;
  /* the kit is there, and its program for these bosses is made (it is compiled in the background: until then the flat figure stands in) */
  const on = () => typeof AF_ART !== 'undefined' && AF_ART.usable() && AF_ART.ready('boss1');
  function pose(id, S) { const D = DEF[id]; let Z = S.st && S.st.bm; if (!Z || Z.D !== D) { Z = state(D); if (S.st) S.st.bm = Z; } const dt = step(Z, S), C = channels(Z, S, dt), R = Z.R; R.clear(); D.place(R, C, S, Z, dt); Z.pal = R.look(); return Z; }
  function draw(id, c, S) { const D = DEF[id]; if (!D || !on()) return false;
    const Z = pose(id, S), M = mesh(id, S.lod || 1), fx = low(); if (!fx) dust(c, Z, S); else Z.dust.length = 0;
    const q = c.getTransform ? c.getTransform() : null, px = min(S.maxPx || 112, S.T * (q ? hyp(q.a, q.b) : 1) * (fx ? 0.75 : 1)), F8 = D.x ? D.x(Z.ch, S, Z) : X0, L = AF_ART.live([{ g: M, bones: Z.pal, f: F8 }].concat(D.items ? D.items(Z, S, F8) : []), { px, pitch: S.pitch, light: S.light, shadow: S.shadow == null ? 0.72 : S.shadow, t: S.t % 600, ss: fx ? 1 : S.ss, ink: fx ? 0 : 1, sky: S.sky });
    if (!L) return false; if (D.under) D.under(c, S, Z); AF_ART.blit(c, L, S.X, S.Y, S.T, 1); if (D.over) D.over(c, S, Z); return true; }
  /* from the framework's own draw(c, b, V); a recovery's u is counted here (the framework leaves it 0) */
  function hook(id, c, b, V) { if (!DEF[id]) return false; const p = V.pose, m = b.m, r = b.R && b.R.c; let u = p.u || 0; if (r && r.ph === 2) u = cl((r.t - r.M.w - r.M.a) / max(0.05, r.endAt - r.M.w - r.M.a));
    const S = CH; S.X = V.X; S.Y = V.Y - (m.z || 0) * V.T * ZK; S.T = V.T; S.t = V.t; S.a = m.a; S.x = m.x; S.y = m.y; S.k = p.k; S.ix = p.ix; S.u = u; S.side = p.side || 1; S.hp = m.maxhp > 0 ? m.hp / m.maxhp : 1; S.flex = b.flex; S.st = b.own; if (!DEF[id].mesh[1]) { warm(id); return false; } return draw(id, c, S); }
  function free() { for (const id in DEF) DEF[id].mesh = {}; }
  return { PI, TAU, GY, ZK, cl, mix, ss, add, sub, mul, mad, dot, len, nrm, crs, lerp, rng, qm, qa, qr, qn, arc, eul, field, mesher, curve, rig, spring, feet, kick, def, DEF, mesh, pose, draw, hook, warm, free, on, low };
})();

/* ---------- Thornwake's materials, 160-169. f0: the crown's odd seams, its even seams, the lids, how hurt he is; f1: the eyes, -, the roots pulled apart.
   Edge (s.x.x) is a fur's tone 0 umber .. 1 tan, a stone's worn rim, a tube's round; along (s.x.y) runs root to tip; colours below are sRGB, made linear ---------- */
if (typeof AF_ART !== 'undefined') { const M = (id, n, g) => AF_ART.mat(id, { n, g });
  M(160, 'bison: the hide; along = moss creeping over it', `float fi=vn(s.p*vec3(9.,9.,30.)),bg=vn(s.p*2.3+7.),k=sat(s.x.x*1.05+(bg-.5)*.3);
    vec3 c=mix(mix(vec3(.17,.115,.09),vec3(.43,.30,.21),sm(0.,.5,k)),vec3(.80,.62,.41),sm(.5,1.,k))*(.66+.42*fi);float ms=sm(.32,.62,s.x.y+(vn(s.p*7.)-.5)*.55);float g=fb(s.p*9.);
    c=mix(c,mix(vec3(.16,.22,.07),vec3(.47,.52,.19),g),ms);s.a=lin(c);s.n=bmp(s,fi*.012+g*.03*ms);s.ro=.9;s.sh=.6;`);
  M(161, 'fur: a tuft; uv across and seed; strands, an end in points', `float x=s.q.x,a=s.x.y,sd=s.q.y*37.;float st=vn(vec2(x*5.5+sd,a*2.4+sd)),f2=vn(vec2(x*13.+sd,a*3.));float th=abs(fract((x*.5+.5)*3.+st*.4+sd)-.5)*2.;if(a>1.-.55*th*th-.10*f2)s.al=0.;
    float k=sat(s.x.x+(a-.42)*.36+(st-.5)*.34);vec3 c=mix(mix(vec3(.17,.115,.09),vec3(.46,.32,.22),sm(0.,.5,k)),vec3(.88,.70,.48),sm(.5,1.,k));c*=.60+.44*a+.55*(st-.5)+.22*(f2-.5);s.a=lin(max(c,0.));s.n=bmp(s,(st*.7+f2*.3)*.02);s.ro=.85;s.sh=.7;s.tr=.12*a;`);
  M(162, 'basalt: along = its own grey, edge = its worn rim; moss on top; it splits when he is hurt; seams glow', `float a=s.x.y,w=s.f0.w;vec3 p=s.p;float g=fb(p*3.4+a*9.),sp=vn(p*38.),st=vn(vec3(p.xy*5.,p.z*17.)+a*5.);
    vec3 c=mix(vec3(.215,.225,.26),vec3(.55,.56,.60),sat(a*.55+g*.55))*(.82+.3*st)+(sp-.5)*.09*fine(s,38.);float wr=sm(.80,1.,s.x.x+(g-.5)*.26);c=mix(c,vec3(.80,.80,.78),wr*.55);
    vec2 cu=abs(s.n.z)>.6?p.xy:vec2(p.x+p.y*.7,p.z);vec3 ce=cel(cu*(1.9+w)+a*17.+fb(cu*3.)*.4);float gw=s.f0.x+s.f0.y,ck=1.-sm(.01,.045+.05*w+.03*sat(gw),ce.y-ce.x);c*=1.-.6*ck*(.3+.7*w);float up=sm(.30,.78,s.n.z+(vn(p*5.+2.)-.5)*1.25-.16)*(1.-.7*w);c=mix(c,mix(vec3(.17,.23,.07),vec3(.50,.55,.20),fb(p*11.)),up*.8);
    s.a=lin(max(c,0.));s.n=bmp(s,g*.05+sp*.004-ck*.03+up*.02);s.ro=mix(.6,.95,up);s.sh=up*.4;float wd=atan(p.y,p.x-.05)*.9549296+3.,od=step(.5,fract(wd*.5));s.em=mix(vec3(1.,.50,.06),vec3(.30,1.,.10),od)*(ck*3.+.10+.5*sm(.86,1.,s.x.x))*max(0.,mix(s.f0.x,s.f0.y,od)-.08);`);
  M(163, 'living root: a long twisted grain, moss above', `float r=rg(vec2(s.q.x*3.,s.x.x*7.)),f=vn(vec2(s.q.x*11.,s.x.x*40.)),b=vn(s.p*3.);vec3 c=mix(vec3(.20,.125,.075),vec3(.66,.47,.29),sat(r*.9+(f-.5)*.4+(b-.5)*.3-.08));
    float up=sm(.55,1.,s.n.z*.9+(fb(s.p*4.5)-.5)*1.1)*(1.-.7*s.f0.w);c=mix(c,mix(vec3(.17,.23,.07),vec3(.46,.51,.18),fb(s.p*12.)),up*.8);s.a=lin(c);s.n=bmp(s,(r-.4)*.045*(1.-up)+up*.015);s.oc=mix(.5,1.,sm(.2,.55,r));s.ro=.84;s.em=lin(vec3(.75,.9,.3))*max(0.,s.f1.z)*.22*sm(.6,.85,r);`);
  M(164, 'horn: growth rings by the head, polished ivory at the point', `float a=s.x.y,rt=1.-sm(0.,.5,a),rn=sin(a*86.+vn(s.p*6.)*3.),gr=vn(vec2(s.x.x*9.,a*3.)),ck=(1.-sm(0.,.03,abs(vn(vec2(s.x.x*4.,a*14.+7.))-.5)))*rt;
    vec3 c=mix(vec3(.94,.85,.67),vec3(.62,.47,.31),sat(rt*.6+gr*.34));c=mix(c,vec3(.36,.26,.18),sm(.88,1.,a)*.6);c*=(1.+.10*rn*rt)*(1.-.35*ck);s.a=lin(c);s.n=bmp(s,rn*rt*.008-ck*.006);s.ro=.36;s.tr=.12;s.ri=1.2;`);
  M(165, 'hoof, dusty at the rim', `float g=vn(vec3(s.p.xy*17.,s.p.z*7.));vec3 c=mix(vec3(.15,.125,.115),vec3(.42,.36,.32),g*.7+sm(.1,.3,s.p.z)*.25);s.a=lin(mix(c,vec3(.52,.44,.31),(1.-sm(0.,.08,s.p.z))*.6));s.n=bmp(s,g*.012);s.ro=.42;`);
  M(166, 'moss of the crown: it sheds as he is hurt, lit through its splits', `if(vn(s.p*4.5+1.)<s.f0.w*.52)s.al=0.;float a=s.x.y,g=fb(s.p*9.);s.a=lin(mix(vec3(.17,.24,.06),vec3(.60,.65,.24),sat(a*.75+(g-.5)*.8+.1)));s.ro=.95;s.tr=.25;s.sh=.6;
    float w=atan(s.p.y,s.p.x-.2)*.9549296+3.,od=step(.5,fract(w*.5)),sd=abs(fract(w)-.5)*2.;s.em=mix(vec3(1.,.70,.14),vec3(.42,1.,.16),od)*max(0.,mix(s.f0.x,s.f0.y,od)-.04)*(.7+2.2*sd*sd);`);
  M(167, 'his plants: .0 leaf, .1 fern, .2 blossom, .3 its heart', `float k=fract(s.id),a=s.x.y,e=s.x.x;vec3 c;if(k<.05)c=mix(vec3(.24,.31,.10),vec3(.66,.71,.30),sat(e*.75+a*.3));else if(k<.15)c=mix(vec3(.15,.25,.10),vec3(.47,.58,.25),sat(e*.55+a*.45));else if(k<.25)c=mix(vec3(1.,.84,.78),vec3(1.,.98,.94),sm(0.,.4,a));else c=vec3(.95,.72,.25);
    if(k<.15&&vn(s.p*3.1+4.)<s.f0.w*.45)s.al=0.;s.a=lin(c*(1.-.25*(1.-sm(.04,.12,abs(s.q.x)))*step(k,.05)));s.ro=.5;s.tr=.5;`);
  M(168, 'his face: .0 the wet nose, .1 mouth, .2 tooth, .3 a hollow', `float k=fract(s.id),g=vn(s.p*30.);if(k<.05){s.a=lin(mix(vec3(.22,.165,.17),vec3(.60,.46,.43),g*.45+s.x.x*.6));s.n=bmp(s,g*.006);s.ro=.28;}else if(k<.15){s.a=lin(vec3(.45,.16,.16)*(.5+s.x.y*.6));s.ro=.3;}else if(k<.25){s.a=lin(vec3(.90,.83,.66));s.ro=.35;}else{s.a=vec3(.004);s.ro=.5;}`);
  M(169, 'his eye: amber, a slot of a pupil, a lid; edge = up the ball, along = along it', `float e=s.x.x,a=s.x.y,ld=step(1.-s.f0.z*1.02,e),pu=1.-sm(.10,.18,length(vec2((e-.5)*.55,(a-.5)*2.)));vec3 ir=mix(vec3(1.,.22,.01),vec3(1.,.46,.05),sm(.2,.7,e));s.a=mix(ir,vec3(.01),pu);s.em=ir*(1.-pu)*(.32+1.5*s.f1.x)*(1.-ld);s.a=mix(s.a,lin(vec3(.24,.17,.13)),ld);s.ro=mix(.08,.8,ld);`);
}

/* ---------- 01 · THORNWAKE ---------- */
(() => {
  const B = AF_BM, { PI, TAU, cl, mix, ss, add, sub, mul, mad, nrm, crs, lerp, rng, curve, spring } = B, sin = Math.sin, cos = Math.cos, abs = Math.abs;
  const LR = [['L', -1], ['R', 1]], bones = [['root', '', [0, 0, 0]], ['body', 'root', [-0.1, 0, 1.35]], ['hips', 'body', [-0.75, 0, 1.3]], ['chest', 'body', [0.25, 0, 1.45]], ['rock', 'chest', [0.2, 0, 1.9]], ['neck', 'chest', [1.0, 0, 1.45]], ['head', 'neck', [1.7, 0, 1.2]], ['jaw', 'head', [2.0, 0, 0.98]], ['beard', 'jaw', [2.3, 0, 0.72]], ['maneB', 'chest', [1.25, 0, 0.95]]];
  for (const [n, s] of LR) bones.push(['mane' + n, 'chest', [0.95, s * 0.72, 1.45]], ['ear' + n, 'head', [1.72, s * 0.36, 1.32]], ['helm' + n, 'head', [1.75, s * 0.16, 1.5]], ['rt' + n, 'chest', [0.1, s * 0.75, 1.5]], ['fu' + n, 'chest', [0.62, s * 0.52, 1.25]], ['fl' + n, 'fu' + n, [0.8, s * 0.66, 0.68]], ['fh' + n, 'fl' + n, [0.78, s * 0.68, 0.22]], ['hu' + n, 'hips', [-1.12, s * 0.42, 1.18]], ['hl' + n, 'hu' + n, [-1.4, s * 0.52, 0.66]], ['hh' + n, 'hl' + n, [-1.24, s * 0.54, 0.22]]);
  bones.push(['tail1', 'hips', [-1.72, 0, 1.55]], ['tail2', 'tail1', [-2.0, 0, 1.22]], ['tail3', 'tail2', [-2.12, 0, 0.88]]);
  const RIG = B.rig(bones), ix = RIG.ix;

  function* build(M, lod) {
    const P = [], m = (o, mir) => { P.push(Object.assign(o, { b: ix[o.b] })); if (mir) { const c = Object.assign({}, o); c.a = [o.a[0], -o.a[1], o.a[2]]; if (o.b2) c.b2 = [o.b2[0], -o.b2[1], o.b2[2]]; if (o.q) c.q = [-o.q[0], o.q[1], -o.q[2], o.q[3]]; c.b = ix[mir]; P.push(c); } };
    /* the masses: a barrel of a chest, the hump over it, the light hindquarters, a short thick neck, the low head */
    m({ b: 'chest', a: [0.45, 0, 1.42], r: [0.98, 0.86, 0.86], k: 0.3, tone: 0.16 }); m({ b: 'chest', a: [0.36, 0, 2.02], r: [0.82, 0.54, 0.5], k: 0.34, tone: 0.1 }); m({ b: 'body', a: [-0.45, 0, 1.28], r: [1.0, 0.64, 0.62], k: 0.3, tone: 0.24 }); m({ b: 'hips', a: [-1.18, 0, 1.3], r: [0.64, 0.58, 0.56], k: 0.28, tone: 0.3 });
    m({ b: 'chest', a: [0.62, 0.48, 1.32], r: [0.5, 0.36, 0.6], k: 0.2, tone: 0.2 }, 'chest'); m({ b: 'neck', a: [0.98, 0, 1.45], b2: [1.7, 0, 1.24], r: 0.64, r2: 0.42, k: 0.26, tone: 0.1 });
    m({ b: 'head', a: [1.84, 0, 1.18], r: [0.38, 0.4, 0.37], k: 0.16, tone: 0.1 }); m({ b: 'head', a: [2.0, 0, 1.08], b2: [2.28, 0, 0.88], r: 0.27, r2: 0.235, k: 0.12, tone: 0.24 }); m({ b: 'head', a: [2.2, 0, 1.08], r: [0.24, 0.13, 0.1], q: B.qa(0, 1, 0, 0.5), k: 0.12, tone: 0.3 }); m({ b: 'head', a: [2.35, 0.115, 0.86], r: [0.14, 0.135, 0.13], k: 0.08, tone: 0.78 }, 'head'); m({ b: 'head', a: [2.1, 0.25, 1.335], r: [0.23, 0.11, 0.085], q: B.eul(0.55, -0.3, 0), k: 0.05, tone: 0 }, 'head'); m({ b: 'head', a: [1.96, 0.29, 1.0], r: [0.22, 0.12, 0.2], k: 0.12, tone: 0.2 }, 'head');
    m({ b: 'jaw', a: [1.96, 0, 0.86], b2: [2.26, 0, 0.69], r: 0.22, r2: 0.17, k: 0.05, tone: 0.8 });
    m({ b: 'fuL', a: [0.64, -0.54, 1.2], b2: [0.8, -0.66, 0.68], r: 0.4, r2: 0.24, k: 0.18, tone: 0.34 }, 'fuR'); m({ b: 'flL', a: [0.8, -0.66, 0.66], b2: [0.78, -0.68, 0.24], r: 0.2, r2: 0.16, k: 0.1, tone: 0.46 }, 'flR');
    m({ b: 'huL', a: [-1.14, -0.42, 1.12], r: [0.42, 0.27, 0.5], q: B.qa(0, 1, 0, 0.35), k: 0.18, tone: 0.3 }, 'huR'); m({ b: 'huL', a: [-1.26, -0.46, 0.92], b2: [-1.4, -0.52, 0.66], r: 0.25, r2: 0.155, k: 0.14, tone: 0.36 }, 'huR'); m({ b: 'hlL', a: [-1.4, -0.52, 0.66], b2: [-1.25, -0.54, 0.24], r: 0.145, r2: 0.14, k: 0.08, tone: 0.44 }, 'hlR');
    const F = B.field(P), wedge = p => { const x = p[0], w = x > 0.1 ? mix(1.02, 0.36, cl((x - 0.1) / 0.95)) : mix(1.02, 0.5, cl((0.1 - x) / 1.25)); return cl(1.35 - abs(p[1]) / w * 1.05) * cl((1.12 - x) * 4) * cl((x + 1.3) * 4) * cl((p[2] - 1.2) * 3); };
    const V = yield* M.skin(F, lod > 1 ? 0.08 : 0.122, 160, { aux: (p, n) => cl(wedge(p) * 1.1 + (p[0] > 0.7 && p[0] < 1.6 && abs(p[1]) < 0.2 && n[2] > 0.5 ? 0.9 : 0)) });
    /* a place on the body straight below (or beside): a ray through the field */
    const on = (p, d) => { d = nrm(d); let q = p; let bq = p, bf = 9; for (let i = 0; i < 48; i++) { const f = F.f(q); if (f < bf) { bf = f; bq = q; } if (f < 0.004) break; q = mad(q, d, Math.min(f, 0.25)); } q = bq; for (let i = 0; i < 6 && F.f(q) > 0.004; i++) q = mad(q, F.grad(q), -F.f(q)); return { p: q, n: F.grad(q) }; };

    /* the wedge of basalt: columns in a hexagonal field over the hump, tallest on the ridge, leaning back; heavier blocks low on the flanks */
    const r = rng(41), CO = []; M.hold(ix.rock, ix.chest, 0.35);
    for (let i = -5; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = 0.06 + i * 0.252 + (r() - 0.5) * 0.1, y = (j + (i & 1 ? 0.5 : 0)) * 0.285 + (r() - 0.5) * 0.09, hw = x > -0.1 ? mix(0.96, 0.2, cl((x + 0.1) / 1.1)) : mix(0.96, 0.5, cl((-0.1 - x) / 0.95)); if (abs(y) > hw || x > 1.04 || x < -1.08) continue; const q0 = r(); if (q0 < 0.1) continue;
      const s = on([x, y * 0.92, 3.4], [0, y * 0.1, -1]), rg = Math.exp(-Math.pow((x + 0.22) / 0.55, 2)) * Math.exp(-Math.pow(y / 0.42, 2)), big = q0 > 0.72 ? 1 : 0, h = 0.14 + 0.44 * rg + r() * 0.2 + big * 0.12; CO.push([s, h]); M.column(mad(s.p, s.n, -0.14), add(mul(s.n, 0.7), [-0.5 + (r() - 0.5) * 0.35, (r() - 0.5) * 0.35, 0.55]), 0.148 + 0.045 * r() + 0.05 * big, h + 0.14, 162, { n: r() < 0.35 ? 5 : 6, seed: i * 31 + j * 7 + 400, tilt: 0.5, bev: 0.2 + 0.12 * r() }); }
    for (const s of [-1, 1]) for (const [x, z, rr, h] of [[-0.55, 1.62, 0.24, 0.3], [-0.1, 1.45, 0.27, 0.32], [0.35, 1.62, 0.2, 0.26], [-0.95, 1.62, 0.2, 0.24], [-0.32, 1.24, 0.17, 0.2]]) { const q = on([x, s * 1.6, z], [0, -s, 0]); M.hold(ix.chest, ix.body, x < -0.3 ? 0.6 : 0.1); M.column(mad(q.p, q.n, -0.1), add(q.n, [-0.35, 0, 0.35]), rr, h, 162, { n: 5, seed: Math.round(x * 100 + s * 7 + 900), tilt: 0.9, bev: 0.24 }); }

    yield;
    /* moss in every joint of the wedge, a thick ridge of it behind the horns with ferns standing in it */
    M.comb(F, V, (v, q) => { const w = wedge(v.p), rd = v.p[0] > 0.75 && v.p[0] < 1.62 && abs(v.p[1]) < 0.24 && v.n[2] > 0.45; if (!rd && (w < 0.22 || v.n[2] < -0.1)) return null; return { gap: rd ? 0.1 : 0.17, len: rd ? 0.2 : 0.17, w: 0.075, dir: [-0.7, v.p[1] * 1.5, -0.35], lift: 0.8, tone: q(), seg: 2, m: 166, ao: 0.85 }; }, 5);
    for (let i = 0; i < 9; i++) { const x = 1.5 - i * 0.1, s = on([x, (i % 3 - 1) * 0.13, 3], [0, 0, -1]), a = (r() - 0.5) * 2.4 + (i % 2 ? 1.5 : -1.5); M.hold(ix.neck, ix.chest, x < 1.15 ? 0.8 : 0.2); M.fern(s.p, nrm([-0.55 + 0.25 * cos(a), sin(a), 0.7]), 0.44 + r() * 0.16, 167.1, 0.4 + r() * 0.4, 6); }
    for (let i = 0; i < 7; i++) { const c = CO[Math.floor(r() * CO.length)]; if (!c) break; M.hold(ix.rock); for (let j = 0; j < 2; j++) { const a = r() * TAU; M.fern(add(c[0].p, [0.08 * cos(a), 0.08 * sin(a), 0.04]), nrm([cos(a), sin(a), 0.7]), 0.3 + r() * 0.12, 167.1, r(), 5); } }

    yield;
    /* roots: thick braids out of the wedge, over the shoulders to the brow; the flank roots (rtL, rtR) that pull apart for the Yoke */
    const root = (pts, r0, r1, hold, k, sd) => { const o = { rings: k || 13, seg: 7, twist: 5, hold, e: (u, ph) => (ph / TAU) % 1, cap: 1 }; return M.tube(pts, (u, ph) => mix(r0, r1, Math.pow(u, 0.8)) * (1 + 0.2 * sin(ph * 3 + sd) + 0.1 * sin(u * 23 + sd)), 163, o); };
    const spray = (C, us, n, hb, sz) => { for (const u of us) { const p = C(u); M.hold(hb); for (let i = 0; i < n; i++) { const a = r() * TAU, d = nrm([cos(a), sin(a), 0.35 + r() * 0.8]); M.leaf(mad(p, d, 0.05 + r() * 0.1), d, [0, 0, 1], sz * (0.8 + r() * 0.6), sz * 0.34, 167, r(), 0.15); } } };
    const bloom = (p, n, sz, hb) => { n = nrm(n); const s = nrm(crs(n, abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), t = crs(s, n); M.hold(hb); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; M.leaf(p, nrm(add(add(mul(s, cos(a)), mul(t, sin(a))), mul(n, 0.35))), n, sz, sz * 0.34, 167.2, 1, 0.12); } M.ball(mad(p, n, sz * 0.12), sz * 0.2, 167.3, 0, 1, 5); };
    for (const [n, s] of LR) { const up = (x, y, h) => { const q = on([x, s * y, 3.2], [0, 0, -1]); return mad(q.p, q.n, h); }, hc = u => (u < 0.42 ? [ix.chest, ix.neck, cl(u / 0.42 - 0.2)] : u < 0.62 ? [ix.neck, ix.head, cl((u - 0.42) / 0.2)] : [ix.head, ix['helm' + n], cl((u - 0.62) / 0.2)]);
      const a = root([up(-0.5, 0.5, 0.18), up(0.05, 0.72, 0.16), up(0.55, 0.62, 0.15), up(1.05, 0.42, 0.13), [1.52, s * 0.3, 1.66], [1.82, s * 0.24, 1.55], [2.1, s * 0.13, 1.43], [2.3, s * 0.02, 1.2]], 0.15, 0.045, hc, 22, 1 + s); spray(a, [0.12, 0.3, 0.44], 7, ix.chest, 0.13); bloom(a(0.36), [0.2, s * 0.7, 0.8], 0.12, ix.chest);
      const b = root([up(-0.15, 0.86, 0.08), up(0.35, 0.8, 0.12), up(0.85, 0.6, 0.1), [1.32, s * 0.5, 1.6], [1.66, s * 0.44, 1.52], [1.95, s * 0.33, 1.42], [2.16, s * 0.2, 1.36]], 0.11, 0.035, hc, 18, 3 + s); spray(b, [0.25, 0.42], 6, ix.chest, 0.12);
      root([[1.55, s * 0.12, 1.68], [1.8, s * 0.06, 1.62], [2.02, -s * 0.06, 1.5], [2.2, -s * 0.03, 1.36]], 0.075, 0.03, () => [ix.head, ix['helm' + n], 0.5], 9, 5); root([[1.72, s * 0.4, 1.5], [1.8, s * 0.22, 1.62], [1.86, 0, 1.63], [1.84, -s * 0.12, 1.6]], 0.07, 0.04, () => [ix['helm' + n], ix.head, 0.2], 9, 6);
      bloom([1.95, s * 0.27, 1.56], [0.3, s * 0.4, 0.8], 0.11, ix['helm' + n]);
      /* the root helm's prongs, a crown of living wood between the horns */
      for (const [x, y, h, l] of [[1.78, 0.3, 1.58, 0.42], [1.68, 0.14, 1.66, 0.32]]) { const p = [x, s * y, h], c = root([p, add(p, [-0.1, s * 0.1, l * 0.5]), add(p, [-0.16, s * 0.26, l])], 0.05, 0.012, () => [ix['helm' + n], ix.head, 0], 6, 2); spray(c, [0.7, 1], 5, ix['helm' + n], 0.11); }
      /* the flank roots */
      const rt = ix['rt' + n]; for (let i = 0; i < 3; i++) { const x = 0.62 - i * 0.56, q = on([x, s * 1.7, 1.55], [0, -s, 0]), q2 = on([x - 0.12, s * 1.7, 1.15], [0, -s, 0]), c = root([mad(on([x + 0.12, s * 0.62, 3], [0, 0, -1]).p, [0, 0, 1], 0.05), mad(q.p, q.n, 0.1), mad(q2.p, q2.n, 0.13), add(q2.p, [-0.06, s * 0.16, -0.36])], 0.115, 0.03, u => [ix.chest, rt, cl(u * 2.2 - 0.3)], 11, i + 7); spray(c, [0.3, 0.62], 4, rt, 0.1); } }
    yield;
    /* a young tree in the wedge's back, as in the painting: branches over the rump */
    for (const [s, y] of [[-1, 0.4], [1, 0.3], [-1, 0.05]]) { const q = on([-0.72, s * y, 3], [0, 0, -1]), p = add(q.p, [0, 0, 0.1]), c = root([p, add(p, [-0.28, s * 0.14, 0.42]), add(p, [-0.62, s * (0.2 + y * 0.5), 0.6]), add(p, [-0.98, s * (0.3 + y * 0.9), 0.62])], 0.075, 0.018, () => [ix.rock, ix.body, 0.3], 10, s + 3); spray(c, [0.5, 0.68, 0.84, 1], 9, ix.rock, 0.14); bloom(add(c(0.7), [0, 0, 0.1]), [0, s * 0.3, 1], 0.1, ix.rock); }

    /* horns: out and down from the brow, then forward and up */
    for (const [, s] of LR) { M.hold(ix.head); M.tube([[1.8, s * 0.2, 1.36], [1.8, s * 0.55, 1.22], [1.88, s * 0.9, 1.06], [2.12, s * 1.16, 1.08], [2.42, s * 1.19, 1.38], [2.46, s * 1.0, 1.86]], (u, ph) => (0.225 * Math.pow(1 - u, 0.62) + 0.006) * (1 + 0.035 * sin(u * 46) * (1 - u) + 0.05 * sin(ph * 2)), 164, { rings: 20, seg: 9, e: (u, ph) => (ph / TAU) % 1 }); }

    yield;
    /* the face: nose, nostrils, mouth, teeth, eyes, ears, beard */
    M.hold(ix.head); M.ball([2.42, 0, 0.93], [0.1, 0.2, 0.11], 168, 0.35, 1, 10); for (const [n, s] of LR) { M.ball([2.49, s * 0.115, 0.925], [0.045, 0.06, 0.048], 168.3, 0, 0, 6); M.ball([2.13, s * 0.262, 1.195], [0.1, 0.062, 0.068], 169, 0, 0.5, 10); M.tube([[1.96, s * 0.27, 0.9], [2.14, s * 0.285, 0.83], [2.34, s * 0.22, 0.79], [2.46, s * 0.1, 0.79], [2.48, 0, 0.795]], u => 0.02 + 0.012 * sin(u * 3), 168.3, { rings: 8, seg: 5 }); M.gem([2.33, s * 0.2, 0.75], [0.25, s * 0.25, 1], 0.035, 0.17, 168.2, { n: 5, seed: 7 }); eye(M);
      const e0 = [1.72, s * 0.36, 1.32]; M.hold(ix['ear' + n]); for (const k of [0, 1]) M.leaf(add(e0, [0, 0, k * 0.012]), [-0.5, s * 1, -0.12], [0.2, 0, 1], 0.42, 0.13, k ? 161 : 160, 0.3, 0.1); M.hold(ix.jaw); M.ball([2.3, s * 0.09, 0.79], [0.035, 0.03, 0.05], 168.2, 0, 1, 5); }
    M.hold(ix.jaw, ix.head, 0.3); M.ball([2.17, 0, 0.83], [0.2, 0.16, 0.05], 168.1, 0, 0.6, 8);

    yield;
    /* fur: the mane long and heavy over shoulders and throat, short on the face, breeches on the forelegs, feathers over the hooves, tan at the ends */
    M.comb(F, V, (v, q) => { const [x, y, z] = v.p, w = wedge(v.p), s = y < 0 ? 'L' : 'R', mv = ix['mane' + s]; if (w > 0.55 && v.n[2] > 0.05) return null; if (z < 0.3) return null;
      const wild = 0.34;
      if (x > 1.72) { if (x > 2.26 || (x > 1.8 && abs(y) < 0.2 && z > 1.3 && x < 2.0) || (x > 1.96 && x < 2.32 && abs(y) > 0.14 && z > 1.09 && z < 1.325)) return null; if (x > 1.95 && z > 0.94) return { gap: z > 1.27 ? 0.075 : 0.1, len: z > 1.27 ? 0.2 : 0.12, w: 0.052, dir: [-0.8, y * 2.2, z > 1.27 ? 0.1 : -0.3], lift: z > 1.27 ? 0.55 : 0.28, tone: z > 1.27 ? 0.05 : 0.26 + q() * 0.2, m: 161, seg: 2, wild }; return { gap: 0.125, len: z < 0.95 ? 0.36 : 0.2, w: 0.085, dir: [-0.75, y * 1.4, -0.6], lift: 0.4, tone: 0.2 + q() * 0.2, m: 161, seg: 2, wild }; }
      if (x > 0.72 && z > 0.72) return { gap: 0.145, len: z < 1.2 ? 0.66 : 0.52, w: 0.115, dir: [-0.4, y * 0.4, -1], lift: 0.4, sag: 0.35, tone: z < 1.1 ? 0.3 + q() * 0.4 : 0.12 + q() * 0.26, m: 161, wild, tip: [abs(y) < 0.3 && z < 1.2 ? ix.maneB : mv, 0.75] };
      if (z < 0.95 && x > 0.35) return { gap: 0.125, len: 0.34, w: 0.09, dir: [-0.15, y * 0.4, -1], lift: 0.36, tone: mix(0.85, 0.28, cl((z - 0.35) / 0.6)) - q() * 0.15, m: 161, seg: 2, wild };
      if (x < -0.8 && z < 0.75) return { gap: 0.13, len: 0.24, w: 0.075, dir: [-0.3, 0, -1], lift: 0.25, tone: 0.42, m: 161, seg: 2, wild };
      if (v.n[2] < -0.45) return { gap: 0.2, len: 0.46, w: 0.12, dir: [-0.8, 0, -0.5], lift: 0.8, sag: 0.6, tone: 0.45, m: 161, wild };
      return { gap: 0.158, len: x < -0.7 ? 0.38 : 0.46, w: 0.11, dir: [-0.8, 0, -0.62], lift: 0.24, tone: 0.18 + q() * 0.26 + (z < 1.05 ? 0.2 : 0), m: 161, wild }; }, 11);
    for (const [n, s] of LR) for (const [a, x, y] of [['fh', 0.78, 0.68], ['hh', -1.24, 0.54]]) { const b = ix[a + n], c = [x, s * y, 0]; hoof(M, c, b, a === 'fh' ? 1.3 : 1.12); for (let i = 0; i < 11; i++) { const t = i / 11 * TAU + 0.2, d = [cos(t), sin(t), 0], p = add(c, add(mul(d, 0.14), [0, 0, 0.42])); M.lock(u => add(p, [d[0] * 0.17 * ss(0, 0.7, u), d[1] * 0.17 * ss(0, 0.7, u), -0.3 * u]), 0.09, d, 161, 0.7 + 0.2 * r(), 3, () => [b, b, 0], {}); } }
    for (let i = 0; i < 9; i++) { const y = (i - 4) * 0.032, p = [2.24 - (i % 3) * 0.09, y, 0.6]; M.lock(u => add(p, [-0.12 * u, y * 0.6 * u, -(0.42 - abs(i - 4) * 0.04) * u]), 0.07, [0.8, y, 0.2], 161, 0.8, 3, u => [ix.jaw, ix.beard, cl(u * 1.3)], {}); }
    /* the tail: a thin root, a heavy tuft */
    const TL = [[-1.68, 0, 1.58], [-1.9, 0, 1.42], [-2.05, 0, 1.12], [-2.12, 0, 0.88]], th = u => (u < 0.5 ? [ix.tail1, ix.tail2, u * 2] : [ix.tail2, ix.tail3, u * 2 - 1]); M.tube(TL, u => 0.085 - 0.04 * u, 160, { rings: 6, seg: 6, hold: th, e: () => 0.2, a: () => 0 });
    for (let i = 0; i < 16; i++) { const t = i / 16 * TAU, k = 0.55 + 0.45 * ((i * 7) % 16) / 16, p = curve(TL)(k), d = [cos(t), sin(t), 0]; M.lock(u => add(p, [d[0] * 0.16 * sin(PI * u * 0.8) - 0.05 * u, d[1] * 0.16 * sin(PI * u * 0.8), -0.5 * u]), 0.085, d, 161, 0.35 + 0.4 * r(), 3, u => [ix.tail2, ix.tail3, cl(k + u)], {}); }
  }
  /* the eye's own coordinates (e: up the ball, a: along it), written over the ball just made */
  function eye(M) { const n = M.nv; for (let i = n - 6 * 11; i < n; i++) if (i >= 0 && Math.floor(M.A[i * 14 + 6]) === 169) { M.A[i * 14 + 7] = cl((M.A[i * 14 + 2] - 1.127) / 0.136); M.A[i * 14 + 8] = cl((M.A[i * 14] - 2.03) / 0.2); } }
  function hoof(M, c, b, k) { M.hold(b); for (const s of [-1, 1]) { const o = (x, y, z) => [c[0] + x * k, c[1] + (s * 0.105 + y) * k, z], P = [[0.26, 0.17, 0.115], [0.21, 0.145, 0.12], [0.15, 0.11, 0.1]], Z = [0, 0.15, 0.3], N = 9; const n0 = M.nv; for (let j = 0; j < 3; j++) for (let i = 0; i <= N; i++) { const t = i / N * TAU, q = P[j], x = cos(t) > 0 ? cos(t) * q[0] + 0.02 : cos(t) * q[1]; M.v(o(x, sin(t) * q[2], Z[j]), nrm([cos(t), sin(t) * 1.4, 0.35]), 165, 0, j / 2, j ? 1 : 0.7); } for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) { const a = n0 + j * (N + 1) + i; M.quad(a, a + 1, a + N + 2, a + N + 1); } } }

  /* ---- the poses: a move's tell gathers, its strike lands on the framework's own second, its recovery shows the opening ---- */
  const FEET = [{ x: 0.78, y: -0.68, g: 0, ph: 0 }, { x: 0.78, y: 0.68, g: 1, ph: 0.12 }, { x: -1.24, y: -0.54, g: 1, ph: 0.55 }, { x: -1.24, y: 0.54, g: 0, ph: 0.45 }];
  const hump = (a, b, u) => (u <= a || u >= b ? 0 : sin(PI * (u - a) / (b - a)));
  function pose(c, S, Z) {
    const u = S.u, s = S.side, t = S.t, k = S.k, i = S.ix, r1 = ss(0, 1, u); Object.assign(c, { fw: 0, z: 0, pi: 0, ro: 0, ya: 0, hz: 0, np: 0.06 + 0.03 * sin(t * 1.3), ny: 0.1 * sin(t * 0.43), hp: 0.04, hy: 0.06 * sin(t * 0.61 + 1), hr: 0.03 * sin(t * 0.5), jaw: 0, paL: 0, paR: 0, pxL: 0, pxR: 0, hl: 0, fx: 0, tu: 0.05, hx: 0, rs: 0, g1: 0.05, g2: 0.05, br: 1, ey: 0.1 });
    const paw = (sd, up, x) => { const n = sd > 0 ? 'R' : 'L'; c['pa' + n] = up; c['px' + n] = x; };
    if (k === 'walk') { c.np = 0.14; c.ny = 0; c.hy = 0; }
    else if (k === 'run') { c.np = 0.26; c.hp = -0.05; c.z = -0.04; c.tu = 0.7; c.br = 1.8; c.ny = c.hy = 0; }
    else if (k === 'tell') { c.ey = 0.3 + 0.7 * u; c.ny = c.hy = 0;
      if (i === 0) { const q = u < 0.36 ? u / 0.36 : u < 0.72 ? (u - 0.36) / 0.36 : 1; paw(s, 0.42 * hump(0, 0.42, q), q < 0.42 ? mix(-0.1, 0.6, q / 0.42) : u >= 0.72 ? 0 : mix(0.6, -0.5, ss(0.42, 0.85, q))); const g = ss(0.45, 1, u), w = ss(0, 0.2, u) * (1 - g); c.fw = -0.55 * g; c.z = -0.08 - 0.2 * g; c.pi = 0.06 + 0.1 * g; c.np = 0.34 + 0.24 * g; c.hr = s * 0.14 * w; c.ny = s * 0.16 * w; c.ro = -s * 0.08 * w; c.hp = -0.05; c.tu = 0.2 + 1.1 * g; c.br = 2; c.fx = 0.3 * g; }
      else if (i === 1) { const g = ss(0, 0.6, u); c.np = 0.4 * g; c.ny = -s * 0.48 * g; c.hy = -s * 0.4 * g; c.hr = -s * 0.62 * g; c.ya = -s * 0.2 * g; c.z = -0.12 * g; c.ro = -s * 0.1 * g; c.fw = -0.12 * g; }
      else if (i === 2) { const g = ss(0, 0.62, u) * (1 - ss(0.88, 1, u)); c.hz = 1.0 * g; c.hl = 0.95 * g; c.pi = 0.3 * g; c.np = -0.3 * g; c.fw = 0.12 * g; c.tu = 1.5 * ss(0, 0.5, u); c.z = 0.06 * g; }
      else if (i === 3) { const g = ss(0.05, 0.68, u) * (1 - ss(0.9, 1, u)); c.pi = -0.5 * g; c.z = 0.34 * g; c.fw = -0.2 * g; c.paL = 0.95 * g; c.paR = 0.8 * g; c.pxL = 0.25 * g; c.pxR = 0.15 * g; c.np = -0.1 * g; c.hp = 0.25 * g; c.jaw = 0.4 * g; }
      else if (i === 4) { const g = ss(0, 0.8, u); c.rs = g; c.z = -0.16 * g; c.np = -0.16 * g; c.hp = 0.1; c.hx = 0.7 * g; c.jaw = 0.2 * g; }
      else { const g = ss(0, 0.7, u), f = 0.5 + 0.5 * sin(t * 11); c.z = -0.3 * g; c.np = 0.42 * g; c.hx = 0.8 * g; c.g1 = g * (0.6 + 0.5 * f); c.g2 = g * (0.35 + 0.25 * f); c.br = 2.4; c.pi = 0.06 * g; } }
    else if (k === 'strike') { c.ey = 1; c.ny = c.hy = 0; const q = u * (S.M ? S.M.a : [0.8, 0.65, 1.1, 1.4, 0.8, 2][i] || 1);
      if (i === 0) { c.fw = 0.16; c.z = -0.1; c.np = 0.44; c.hp = -0.08; c.tu = 1.1; c.br = 2; }
      else if (i === 1) { const e = ss(0, 0.92, u), w = s * mix(-1, 1, e); c.np = 0.38 - 0.16 * e; c.ny = 0.5 * w; c.hy = 0.44 * w; c.hr = mix(-0.62, 0.5, e) * s; c.ya = 0.34 * w; c.z = -0.1; c.fw = -0.1 + 0.34 * sin(PI * e); c.ro = 0.1 * w; }
      else if (i === 2) { const d = Math.exp(-q * 7); c.hz = -0.26 * d; c.pi = -0.12 * d; c.tu = 0.7; c.np = 0.16; c.z = -0.05 * d; }
      else if (i === 3) { const n = Math.min(2, Math.floor(q / 0.45)), w = q - n * 0.45, d = Math.exp(-w * 9), up = n < 2 ? hump(0.1, 0.45, w) : 0, z2 = n ? -s : s; c.z = -0.2 * d + 0.12 * up; c.pi = 0.13 * d - 0.24 * up; c.np = 0.34 * d - 0.1 * up; c.ro = -z2 * 0.1 * up; c.ny = z2 * 0.12 * up; if (n < 2) paw(z2, 0.7 * up, 0.25 * up); }
      else if (i === 4) { c.rs = mix(1, -0.42, ss(0, 0.85, u)); c.z = -0.1; c.np = 0.12; c.hx = 0.4 * (1 - u); }
      else { const w = q < 1 ? q : q - 1, d = Math.exp(-w * 5), up = q < 1 ? hump(0.55, 1, q) : 0; c.g1 = q < 1 ? 2.2 * Math.exp(-w * 2.6) : 0; c.g2 = q < 1 ? 0.45 + 0.6 * ss(0.4, 1, q) : 2.2 * Math.exp(-w * 2.6); c.z = -0.34 * d + 0.28 * up; c.pi = 0.1 * d - 0.3 * up; c.paL = c.paR = 0.6 * up; c.np = 0.3; c.hx = 0.5; } }
    else if (k === 'recover') { const d = 1 - r1; c.ey = 0.05; c.br = 2.6 - u;
      if (i === 0) { c.fw = 0.12 * d; c.pi = 0.15 * d; c.z = -0.16 * d; c.fx = 0.34 * d; c.np = 0.3 * d + 0.12; c.hr = 0.16 * sin(t * 13) * ss(0.25, 0.5, u) * (1 - ss(0.65, 0.9, u)); }
      else if (i === 1) { c.ny = s * 0.46 * d; c.hy = s * 0.4 * d; c.hr = s * 0.36 * d; c.np = 0.32 * d; } else if (i === 2) { c.hz = -0.07 * d; c.np = 0.2; } else if (i === 3) { c.np = 0.32 * d + 0.08; c.z = -0.1 * d; } else if (i === 4) { c.rs = -0.42 * d; c.np = 0.2 * d; } else { c.z = -0.24 * d; c.np = 0.46 * d; c.jaw = 0.2; c.br = 3; c.g1 = c.g2 = 0.12 * d; } }
    else if (k === 'stun') { c.np = 0.46; c.hr = 0.2 * sin(t * 5); c.ny = 0.16 * sin(t * 3.7); c.ro = 0.05 * sin(t * 4.1); c.z = -0.16; c.jaw = 0.12; c.ey = -0.3; c.br = 2.2; }
    else if (k === 'stagger') { c.fw = -0.34; c.np = -0.3; c.ny = -s * 0.42; c.hr = s * 0.42; c.ro = -s * 0.2; c.z = -0.08; c.jaw = 0.4; c.ey = 0; c.hx = 0.6; c.fx = 0.12; }
    else if (k === 'call') { c.np = -0.55; c.hp = -0.34; c.jaw = 0.55 + 0.06 * sin(t * 30); c.pi = -0.14; c.z = 0.05; c.br = 0; c.ny = c.hy = 0; c.tu = 0.5; }
    else if (k === 'threat') { const w = (t * 0.7) % 1, to = hump(0.35, 0.75, w); c.np = 0.34 - 0.6 * to; c.hp = -0.1 * to; c.hr = 0.22 * sin(t * 6) * to; c.jaw = 0.35 * to; paw(s, 0.2 * hump(0, 0.18, w), w < 0.35 ? mix(0.25, -0.3, ss(0.1, 0.33, w)) : 0); c.ny = c.hy = 0; c.tu = 0.6; c.ey = 0.7; c.br = 2; }
    else if (k === 'exposed') { c.np = 0.56; c.z = -0.26; c.jaw = 0.25; c.ro = 0.05; c.hr = 0.08 * sin(t * 2.2); c.br = 3.4; c.ey = -0.4; c.fx = 0.1; c.tu = -0.1; }
    const fx = S.flex == null ? 9 : t - S.flex; if (fx >= 0 && fx < 0.6) c.hx = Math.max(c.hx, 1 - fx / 0.6); void Z;
  }
  function place(R, c, S, Z, dt) {
    const th = Z.th, C0 = cos(th), S0 = sin(th), rot = (x, y) => [x * C0 - y * S0, x * S0 + y * C0], fwd = [C0, S0, 0], back = [-C0, -S0, 0], sp = Z.sp, t = S.t, cm = B.low() ? 0.5 : 1;
    const F = B.feet(Z, FEET, S, dt, { stride: 0.62, T: 0.34, lift: 0.26, trot: 2.0, gallop: 0.62, land(i, x, y, k) { B.kick(Z, x, y, k * (i < 2 ? 1 : 0.8), 0, k > 0.8 ? 4 : 2); } }), g = Z.run || 0;
    /* a blow of his own weight throws dust once: the frame a stomp comes down */
    const wt = c.z + c.hz - (c.paL + c.paR) * 0.2; if (S.k === 'strike' && Z.wt != null && Z.kt < 0.03 && (S.ix === 2 || S.ix === 3 || S.ix === 5) && Z.bt !== S.ix) { Z.bt = S.ix; for (const a of S.ix === 2 ? [2, 3] : [0, 1]) B.kick(Z, S.x + F[a].p[0], S.y + F[a].p[1] * B.GY, 1.3, 0, 6); } if (S.k !== 'strike') Z.bt = -1; Z.wt = wt;
    const ga = Z.ph * TAU, br = sin(t * (1.5 + c.br * 1.1)) * 0.5, bob = g * 0.09 * sin(ga * 2 + 0.6), sway = Math.min(1, Z.v / 1.2) * (1 - g) * sin(ga * 2);
    /* the legs that are up let the body down on the others */
    const dn = Math.max(F[0].u, F[1].u) * 0.02 * (1 - g);
    R.t('root', 0, th, 0); R.mv('body', c.fw, 0, c.z - dn + bob + br * 0.012); R.t('body', c.pi + g * 0.085 * sin(ga * 2 - 0.9), c.ya, c.ro + sway * 0.03 - cl(Z.w * 0.03, -0.12, 0.12) * g);
    R.t('hips', -0.12 * g * sin(ga * 2) + c.hz * 0.12, -cl(Z.w * 0.06, -0.2, 0.2), 0); R.mv('hips', 0, 0, c.hz); R.sc('chest', 1 + 0.011 * br * Math.min(2, c.br)); R.t('chest', 0.05 * g * sin(ga * 2 + 1), cl(Z.w * 0.05, -0.16, 0.16), 0);
    const nod = 0.045 * sin(ga * 4) * Math.min(1, Z.v) * (1 - g) - 0.1 * g * sin(ga * 2 - 0.4), tw = cl(Z.w * 0.1, -0.3, 0.3);
    R.t('neck', c.np + nod, c.ny + tw * 0.5, 0); R.t('head', c.hp - nod * 0.5, c.hy + tw * 0.5, c.hr); R.t('jaw', c.jaw, 0, 0); R.sc('head', 1.38);
    /* what hangs or stands loose follows late: mane, beard, ears, tail, the tree and columns on his back */
    const vz = spring(sp, 'z', c.z + bob + c.hz * 0.4, dt, 13, 0.3) - (c.z + bob + c.hz * 0.4), sw = spring(sp, 'w', c.ny + c.ya + c.hr * 0.5 + Z.w * 0.12, dt, 9, 0.25) - (c.ny + c.ya + c.hr * 0.5 + Z.w * 0.12), fv = spring(sp, 'v', Math.min(4, Z.v) * 0.1 + c.fw, dt, 8, 0.3), air = sin(t * 1.7) * 0.035 * cm;
    R.t('maneL', fv * 0.4 + air, 0, -sw * 0.6 - vz * 1.3 - 0.05); R.t('maneR', fv * 0.4 - air, 0, -sw * 0.6 + vz * 1.3 + 0.05); R.t('maneB', fv * 0.8 + air - vz * 0.8, 0, -sw * 0.8); R.t('beard', fv * 0.5 + c.jaw * -0.6 + air * 2, 0, -sw);
    R.t('rock', vz * 0.22, 0, sw * 0.06); const tk = (t * 0.37) % 1, fl = tk < 0.06 ? sin(tk / 0.06 * TAU * 1.5) * 0.4 : 0; R.t('earL', 0, fl + vz, -0.1 + vz * 2 - c.jaw * 0.4); R.t('earR', 0, vz, 0.1 - vz * 2 + c.jaw * 0.4);
    const ts = 0.3 * sin(t * 1.9) * (1 - g) + sw; R.t('tail1', -c.tu * 0.75, ts * 0.7 - tw, 0); R.t('tail2', -c.tu * 0.45, ts * 0.8, 0); R.t('tail3', -c.tu * 0.25 + 0.15 * sin(t * 2.3), ts, 0);
    R.t('helmL', -c.hx * 0.16, -c.hx * 0.2, c.hx * -0.42); R.t('helmR', -c.hx * 0.16, c.hx * 0.2, c.hx * 0.42); R.mv('helmL', 0, -0.05 * c.hx, 0.03 * c.hx); R.mv('helmR', 0, 0.05 * c.hx, 0.03 * c.hx);
    const rs = c.rs, ru = Math.max(0, rs); for (const [n, sg] of LR) { R.t('rt' + n, -0.1 * ru, sg * rs * 0.15, -sg * (ru > 0 ? -1.75 * ru : -0.5 * rs) * -1); R.mv('rt' + n, 0.1 * ru, sg * 0.34 * ru, 0.2 * ru); R.sc('rt' + n, 1 + 0.75 * ru); }
    R.run();
    const N = [['fuL', 'flL', 'fhL', c.paL, c.pxL + c.fx], ['fuR', 'flR', 'fhR', c.paR, c.pxR + c.fx], ['huL', 'hlL', 'hhL', c.hl, 0], ['huR', 'hlR', 'hhR', c.hl, 0]];
    N.forEach(([a, b, h, up, x], i) => { const p = F[i].p, o = rot(x, 0), lift = p[2] + up, fr = i < 2; R.ik(a, b, h, [p[0] + o[0], p[1] + o[1], 0.22 + lift], fr ? add(fwd, [0, 0, 0.1]) : add(back, [0, 0, 0.1]), B.qm(B.qa(0, 0, 1, th), B.qa(0, 1, 0, Math.min(1, lift * 1.6) * (fr ? 0.9 : 0.7) * (F[i].air === false ? 0.3 : 1)))); });
  }
  /* on the ground: the two grooves his hoof cuts (Furrow), the pebbles that lift along the three lines to come (Stone orchard) */
  function under(c, S, Z) { if (S.k !== 'tell' || S.ix !== 0) return; const n = S.u > 0.62 ? 2 : S.u > 0.26 ? 1 : 0; if (!n) return; const T = S.T, C0 = cos(S.a), S0 = sin(S.a); c.save(); c.lineCap = 'round'; for (let i = 0; i < n; i++) { const y = S.side * (0.56 + i * 0.26), k = i === n - 1 ? cl((S.u - (i ? 0.62 : 0.26)) * 9) : 1, a = [1.35, y], b = [1.35 - 1.0 * k, y]; for (const [w, col] of [[0.15, '#2B1D12'], [0.06, '#8A6A42']]) { c.lineWidth = w * T; c.strokeStyle = col; c.beginPath(); c.moveTo(S.X + (a[0] * C0 - a[1] * S0) * T, S.Y + (a[0] * S0 + a[1] * C0) * T); c.lineTo(S.X + (b[0] * C0 - b[1] * S0) * T, S.Y + (b[0] * S0 + b[1] * C0) * T); c.stroke(); } } c.restore(); void Z; }
  function over(c, S) { if (S.k !== 'tell' || S.ix !== 3) return; const T = S.T, up = ss(0.1, 0.8, S.u); c.save(); for (let l = -1; l <= 1; l++) for (let i = 0; i < 6; i++) { const a = S.a + l * 28 * PI / 180, d = 1.5 + i * 0.95 + ((i * 7 + l * 3) % 5) * 0.05, h = up * (0.3 + 0.22 * ((i * 5 + l + 7) % 4) / 3) * (0.8 + 0.2 * sin(S.t * 9 + i * 2 + l)), x = S.X + cos(a) * d * T, y = S.Y + sin(a) * d * T, r = T * (0.075 + 0.03 * ((i + l + 4) % 3)); c.globalAlpha = 0.4; c.fillStyle = '#15180F'; c.beginPath(); c.ellipse(x, y, r * 1.2, r * 0.7, 0, 0, TAU); c.fill(); c.globalAlpha = 1; c.translate(x, y - h * T); c.rotate(i * 1.3 + S.t * 1.5); c.beginPath(); for (let q = 0; q < 6; q++) { const b = q / 6 * TAU, k = r * (0.85 + 0.3 * ((q * 5 + i) % 3) / 2); c.lineTo(cos(b) * k, sin(b) * k); } c.closePath(); c.fillStyle = '#6A6F78'; c.fill(); c.lineWidth = Math.max(1, T * 0.03); c.strokeStyle = '#23262B'; c.stroke(); c.beginPath(); c.arc(-r * 0.25, -r * 0.3, r * 0.35, 0, TAU); c.fillStyle = '#A3A9B0'; c.fill(); c.rotate(-(i * 1.3 + S.t * 1.5)); c.translate(-x, -(y - h * T)); } c.restore(); }
  const blink = t => { const q = t % 4.7, r = (t + 1.9) % 7.3; return Math.max(q < 0.16 ? sin(q / 0.16 * PI) : 0, r < 0.13 ? sin(r / 0.13 * PI) : 0); };
  B.def('thornwake', { rig: RIG, build, pose, place, under, over, stride: 3.1,
    x: (c, S) => [c.g1, c.g2, cl(blink(S.t) + (c.ey < 0 ? -c.ey : 0)), S.hp < 0.3 ? 1 : S.hp < 0.65 ? 0.5 : 0, cl(c.ey, 0, 1), 0, Math.max(0, c.rs), 0] });
  if (typeof AF_BOSS !== 'undefined' && AF_BOSS.DEFS && AF_BOSS.DEFS.thornwake) AF_BOSS.DEFS.thornwake.spawn = () => { if (B.on()) B.warm('thornwake'); };
})();
