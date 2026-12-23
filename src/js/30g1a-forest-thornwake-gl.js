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
    const A = [], I = [], B = []; let n = 0, HB = [0, 0, 0];     // A: nine numbers a vertex (place, normal, (material, tone or edge, along)); B: bone a, bone b, the weight of b, occlusion
    const M = {
      q, get nv() { return n; }, get nt() { return I.length / 3; }, A, B, I,
      hold(a, b, w) { HB = [a, b == null ? a : b, w || 0]; return M; },
      v(p, nn, m, e, a, o, h) { h = h || HB; A.push(p[0], p[1], p[2], nn[0], nn[1], nn[2], m, e || 0, a == null ? 1 : a); B.push(h[0], h[1], h[2], o == null ? 1 : o); return n++; },
      tri(a, b, c) { I.push(a, b, c); }, quad(a, b, c, d) { I.push(a, b, c, a, c, d); },
      /* the body: surface nets over the field's box */
      skin(F, h, m, o) { o = o || {}; const P = F.P, lo = [9, 9, 9], hi = [-9, -9, -9]; for (const s of P) for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], s.lo[i]); hi[i] = max(hi[i], s.hi[i]); }
        const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 5), O = lo.map(v => v - 2 * h), D = new Float32Array(N[0] * N[1] * N[2]).fill(9), ix = (i, j, k) => i + N[0] * (j + N[1] * k);
        for (const s of P) { const m2 = s.k + 2 * h, a = [0, 1, 2].map(i => max(0, Math.floor((s.lo[i] - m2 - O[i]) / h))), b = [0, 1, 2].map(i => min(N[i] - 1, Math.ceil((s.hi[i] + m2 - O[i]) / h))); for (let k = a[2]; k <= b[2]; k++) for (let j = a[1]; j <= b[1]; j++) for (let i = a[0]; i <= b[0]; i++) { const t = ix(i, j, k); D[t] = F.sm(D[t], F.ds(s, O[0] + i * h, O[1] + j * h, O[2] + k * h), s.k); } }
        const V = new Int32Array(D.length).fill(-1), out = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
        for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) { const c = []; let neg = 0; for (let t = 0; t < 8; t++) { const d = D[ix(i + (t & 1), j + ((t >> 1) & 1), k + (t >> 2))]; c.push(d); if (d < 0) neg++; } if (!neg || neg === 8) continue;
          let sx = 0, sy = 0, sz = 0, cn = 0; for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) { const u = c[a] / (c[a] - c[b]); sx += mix(a & 1, b & 1, u); sy += mix((a >> 1) & 1, (b >> 1) & 1, u); sz += mix(a >> 2, b >> 2, u); cn++; }
          let p = [O[0] + (i + sx / cn) * h, O[1] + (j + sy / cn) * h, O[2] + (k + sz / cn) * h], g = F.grad(p); p = mad(p, g, -F.f(p)); g = F.grad(p); const H = F.hold(p), id = M.v(o.dent ? mad(p, g, o.dent(p, g)) : p, g, m, o.tone ? o.tone(p, g, H.tone) : H.tone, o.aux ? o.aux(p, g) : 0.5, F.occ(p, g), [H.a, H.b, H.w]); V[ix(i, j, k)] = id; out.push({ p, n: g, a: H.a, b: H.b, w: H.w, tone: H.tone }); }
        for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) { const d = D[ix(i, j, k)] < 0; for (let x = 0; x < 3; x++) { const e = [x === 0 ? 1 : 0, x === 1 ? 1 : 0, x === 2 ? 1 : 0], d2 = D[ix(i + e[0], j + e[1], k + e[2])] < 0; if (d === d2) continue; const u = [x === 1 ? 1 : 0, x === 2 ? 1 : 0, x === 0 ? 1 : 0], w = [x === 2 ? 1 : 0, x === 0 ? 1 : 0, x === 1 ? 1 : 0];
          const a = V[ix(i, j, k)], b = V[ix(i - u[0], j - u[1], k - u[2])], c = V[ix(i - u[0] - w[0], j - u[1] - w[1], k - u[2] - w[2])], z = V[ix(i - w[0], j - w[1], k - w[2])]; if (a < 0 || b < 0 || c < 0 || z < 0) continue; if (d) M.quad(a, b, c, z); else M.quad(a, z, c, b); } }
        return out; },
      /* a tuft: a curved roof-shaped blade from its root to a point; path(u) -> place, nn the skin's normal under it */
      lock(path, wd, nn, m, tone, seg, hold, o) { o = o || {}; const n0 = n; for (let j = 0; j <= seg; j++) { const u = j / seg, p = path(u), t = nrm(sub(path(min(1, u + 0.06)), path(max(0, u - 0.06)))), s = nrm(crs(t, nn)), w = wd * (u < 0.25 ? 0.75 + u : 1 - Math.pow((u - 0.25) / 0.75, 1.6)), h = hold(u), up = nrm(crs(s, t)), ao = o.ao != null ? o.ao : cl(0.35 + u * 0.9);
          if (j === seg) { M.v(p, nrm(add(nn, mul(t, 0.3))), m, tone, 1, ao, h); break; }
          M.v(mad(p, s, -w), nrm(add(up, mul(s, -0.75))), m, tone - 0.06, u, ao * 0.82, h); M.v(mad(p, up, w * 0.45), up, m, tone + 0.05, u, ao, h); M.v(mad(p, s, w), nrm(add(up, mul(s, 0.75))), m, tone - 0.06, u, ao * 0.82, h); }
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
          for (let i = 0; i <= sg; i++) { const ph = i / sg * TAU + (o.twist || 0) * u, d = add(mul(s, cos(ph)), mul(up, sin(ph) * fl)); M.v(mad(p, d, rad(u, ph)), nrm(add(mul(s, cos(ph) * fl), mul(up, sin(ph)))), o.mf ? o.mf(u, ph) : m, o.e ? o.e(u, ph) : 0, o.a ? o.a(u, ph) : u, o.ao ? o.ao(p, d, u) : 1, h); } }
        for (let j = 0; j < rg; j++) for (let i = 0; i < sg; i++) { const a = n0 + j * (sg + 1) + i; M.quad(a, a + 1, a + sg + 2, a + sg + 1); }
        if (o.cap) for (const [j, sgn] of o.cap > 1 ? [[rg, 1], [0, -1]] : [[rg, 1]]) { const p = C(j / rg), t = nrm(sub(C(min(1, j / rg + 0.02)), C(max(0, j / rg - 0.02)))), c0 = M.v(p, mul(t, sgn), m, 0, j / rg, 1, o.hold ? o.hold(j / rg, p) : HB); for (let i = 0; i < sg; i++) M.tri(c0, n0 + j * (sg + 1) + i, n0 + j * (sg + 1) + i + 1); } return C; },
      /* a flat face with its own corners; e = 1 at its rim (worn edges) */
      face(P, m, a, ao) { const k = P.length; let c = [0, 0, 0], nn = [0, 0, 0]; for (let i = 0; i < k; i++) { c = mad(c, P[i], 1 / k); nn = add(nn, crs(P[i], P[(i + 1) % k])); } nn = nrm(nn); const o = ao == null ? 1 : ao, c0 = M.v(c, nn, m, 0, a, o); for (let i = 0; i < k; i++) M.v(P[i], nn, m, 1, a, o); for (let i = 0; i < k; i++) M.tri(c0, c0 + 1 + i, c0 + 1 + (i + 1) % k); },
      /* a basalt column: n-sided, slightly tapered, its head broken aslant, its rim chamfered; `along` holds its own grey */
      column(p, d, r, h, m, o) { o = o || {}; d = nrm(d); const k = o.n || 6, rr = rng(o.seed || 1), s = nrm(crs(abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], d)), t = crs(d, s), rot = rr() * TAU, j = []; for (let i = 0; i < k; i++) j.push(0.86 + rr() * 0.28); const a = rr(), tl = (o.tilt == null ? 0.5 : o.tilt) * (0.5 + rr()), ta = rr() * TAU, ring = (z, f, tt) => j.map((w, i) => { const ph = rot + i / k * TAU, x = cos(ph) * r * f * w, y = sin(ph) * r * f * w; return add(add(p, mul(d, z + tt * (x * cos(ta) + y * sin(ta)))), add(mul(s, x), mul(t, y))); });
        const c = o.bev == null ? 0.16 : o.bev, R0 = ring(-h * 0.15, 1.06, 0), R1 = ring(h - r * c, 1, tl), R2 = ring(h, 1 - c, tl); for (let i = 0; i < k; i++) { const e = (i + 1) % k; M.face([R0[i], R0[e], R1[e], R1[i]], m, a, 0.62 + 0.38 * rr()); M.face([R1[i], R1[e], R2[e], R2[i]], m, a, 1); } M.face(R2, m, a, 1); },
      /* a leaf or petal: two halves folded along the rib; b its bend */
      leaf(p, d, up, l, w, m, tone, b) { d = nrm(d); const s = nrm(crs(d, up)), u2 = nrm(crs(s, d)), bend = l * (b || 0), mid = add(mad(p, d, l * 0.5), mul(u2, bend)), tip = add(mad(p, d, l), mul(u2, -bend * 0.4)), a = M.v(p, u2, m, tone, 0, 0.7), c = M.v(mid, u2, m, tone, 0.5, 1), e = M.v(add(mad(mid, s, w), mul(u2, w * 0.35)), nrm(add(u2, mul(s, -0.6))), m, tone, 0.5, 1), f = M.v(add(mad(mid, s, -w), mul(u2, w * 0.35)), nrm(add(u2, mul(s, 0.6))), m, tone, 0.5, 1), g = M.v(tip, u2, m, tone, 1, 1); M.tri(a, c, e); M.tri(a, f, c); M.tri(c, g, e); M.tri(c, f, g); },
      /* a fern: a bowed rib with paired leaflets */
      fern(p, d, l, m, tone, k) { const C = u => add(mad(p, d, l * u), [0, 0, l * (0.55 * u - 0.75 * u * u)]); for (let i = 1; i <= k; i++) { const u = i / (k + 0.6), q0 = C(u), t = nrm(sub(C(u + 0.05), C(u - 0.05))), s = nrm(crs(t, [0, 0, 1])), ll = l * 0.42 * sin(PI * (0.18 + 0.78 * u)), w = mul(t, l * 0.09); for (const g of [-1, 1]) { let nn = crs(s, t); if (nn[2] < 0) nn = mul(nn, -1); nn = nrm(add(nn, mul(s, 0.3 * g))); const a = M.v(mad(q0, w, -1), nn, m, tone, 0.2, 0.75), b = M.v(add(q0, w), nn, m, tone + 0.1, 0.4, 1), c = M.v(add(mad(q0, s, ll * g), mul(t, ll * 0.5)), nn, m, tone + 0.15, 1, 1); M.tri(a, b, c); } } },
      ball(c, r, m, e, a, sg) { sg = sg || 8; const n0 = n, rg = max(4, sg >> 1), R = Array.isArray(r) ? r : [r, r, r]; for (let j = 0; j <= rg; j++) for (let i = 0; i <= sg; i++) { const th = j / rg * PI, ph = i / sg * TAU, x = sin(th) * cos(ph), y = sin(th) * sin(ph), z = cos(th); M.v([c[0] + x * R[0], c[1] + y * R[1], c[2] + z * R[2]], nrm([x / R[0], y / R[1], z / R[2]]), m, e || 0, typeof a === 'function' ? a(x, y, z) : a, 1); } for (let j = 0; j < rg; j++) for (let i = 0; i < sg; i++) { const w = n0 + j * (sg + 1) + i; M.quad(w, w + 1, w + sg + 2, w + sg + 1); } },
      /* a sheet: pos(u, v) -> place; nu x nv cells */
      sheet(pos, nu, nv, m, o) { o = o || {}; const n0 = n, G = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) G.push(pos(i / nu, j / nv)); const at = (i, j) => G[cl(j, 0, nv) * (nu + 1) + cl(i, 0, nu)];
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { let nn = nrm(crs(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1)))); if (o.flip) nn = mul(nn, -1); const u = i / nu, v = j / nv; M.v(at(i, j), nn, o.mf ? o.mf(u, v) : m, o.e ? o.e(u, v) : 0, o.a ? o.a(u, v) : v, o.ao ? o.ao(u, v) : 1, o.hold ? o.hold(u, v) : HB); }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (o.hole && o.hole(i, j)) continue; const a = n0 + j * (nu + 1) + i; M.quad(a, a + 1, a + nu + 2, a + nu + 1); } },
      done() { const pos = new Float32Array(n * 3), nr = new Float32Array(n * 3), att = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { pos[i * 3 + k] = A[i * 9 + k]; nr[i * 3 + k] = A[i * 9 + 3 + k]; att[i * 3 + k] = A[i * 9 + 6 + k]; } return { pos, nrm: nr, att, bon: new Float32Array(B), idx: n > 65535 ? new Uint32Array(I) : new Uint16Array(I), nv: n, ntri: I.length / 3, gl: null }; },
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
          Q[ia] = qm(arc(qr(pq, sub(rest[ib], rest[ia])), sub(K, A)), pq); Q[ib] = qm(arc(qr(pq, sub(rest[ic], rest[ib])), sub(C, K)), pq); Q[ic] = cq || pq; S[ib] = S[ic] = S[ia]; W[ib] = K; W[ic] = C; return C; },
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
  /* def(id, { rig, build(M, lod), pose(ch, S, Z), place(R, ch, S, Z, dt), x(ch, S, Z) -> 8 numbers for its materials, size { w, up, dn } tiles
     round its feet, stride }) */
  const DEF = {}, UPW = [0, 0, 1], CH = {}, X0 = [0, 0, 0, 0, 0, 0, 0, 0];
  const LIGHT = { lk: nrm([-0.52, 0.42, 0.76]), ls: nrm([-0.3, 0.25, 0.92]), lr: nrm([0.5, -0.74, 0.44]), key: [1.32, 1.2, 1.0], rim: [0.62, 0.92, 1.0] };
  const def = (id, d) => { d.id = id; d.mesh = {}; DEF[id] = d; return d; };
  /* a boss's mesh at a level of detail: 1 a fight's, 2 the studio's and the Bestiary's */
  function mesh(id, lod) { const D = DEF[id]; if (!D) return null; lod = lod || 1; if (D.mesh[lod]) return D.mesh[lod]; const t0 = Date.now(), M = mesher(lod > 1 ? 1.35 : 1); D.build(M, lod); const r = M.done(); r.ms = Date.now() - t0; return (D.mesh[lod] = r); }
  const low = () => typeof st !== 'undefined' && !!st && !!st.lowFx;
  /* the painter: AF_ART's live path; draw(view, item) -> { cv, sx, sy, sw, sh } or null */
  const GLP = { get: () => null };
  function pose(id, S) { const D = DEF[id]; let Z = S.st && S.st.bm; if (!Z || Z.D !== D) { Z = state(D); if (S.st) S.st.bm = Z; } const dt = step(Z, S), C = channels(Z, S, dt), R = Z.R; R.clear(); D.place(R, C, S, Z, dt); Z.pal = R.look(); return Z; }
  function draw(id, c, S) { const D = DEF[id], G = D && GLP.get(); if (!G) return false;
    const Z = pose(id, S), M = mesh(id, S.lod || 1), fx = low(), b = D.size, k = S.T, el = S.el == null ? null : S.el, ey = el == null ? GY : sin(el), ez = el == null ? ZK : cos(el);
    if (!fx) dust(c, Z, S); else Z.dust.length = 0;
    const box = [-b.w * k, -b.up * k, 2 * b.w * k, (b.up + b.dn) * k];
    const r = G.draw({ c, k, box, px: [1, 0, 0], py: [0, ey, -ez], pd: nrm([0, ez, ey]), light: S.light || LIGHT, up: UPW, t: S.t % 600, low: fx, res: S.res || 1 }, { mesh: M, bones: Z.pal, x: D.x ? D.x(Z.ch, S, Z) : X0, shadow: S.shadow == null ? 0.42 : S.shadow, ol: S.ol == null ? (fx ? 0 : 1) : S.ol });
    if (!r) return false;
    c.drawImage(r.cv, r.sx, r.sy, r.sw, r.sh, S.X + box[0], S.Y + box[1], box[2], box[3]);
    if (D.over) D.over(c, S, Z);
    return true; }
  /* from the framework's own draw(c, b, V); a recovery's u is counted here (the framework leaves it 0) */
  function hook(id, c, b, V) { if (!DEF[id] || !GLP.get()) return false; const p = V.pose, m = b.m, r = b.R && b.R.c; let u = p.u || 0; if (r && r.ph === 2) u = cl((r.t - r.M.w - r.M.a) / max(0.05, r.endAt - r.M.w - r.M.a));
    const S = CH; S.X = V.X; S.Y = V.Y - (m.z || 0) * V.T * ZK; S.T = V.T; S.t = V.t; S.a = m.a; S.x = m.x; S.y = m.y; S.k = p.k; S.ix = p.ix; S.u = u; S.side = p.side || 1; S.hp = m.maxhp > 0 ? m.hp / m.maxhp : 1; S.flex = b.flex; S.st = b.own; return draw(id, c, S); }
  function free() { const G = GLP.get(); for (const id in DEF) { for (const l in DEF[id].mesh) if (G && G.free) G.free(DEF[id].mesh[l]); DEF[id].mesh = {}; } }
  return { PI, TAU, GY, ZK, cl, mix, ss, add, sub, mul, mad, dot, len, nrm, crs, lerp, rng, qm, qa, qr, qn, arc, eul, field, mesher, curve, rig, spring, feet, kick, def, DEF, mesh, pose, draw, hook, free, GLP, LIGHT, low };
})();

/* ---- the materials of the four bosses, one block a boss, in the forest program's terms. In: id, fr (the id's fraction), L (the place at rest, so
   that a pattern stays on the beast), NL (its normal at rest), N (the normal as it stands), e (tone or edge), a (along), X0, X1 (the item's eight
   numbers), T (seconds). Out: m.alb, m.rough, m.metal, m.em, m.trans, m.nud (a push on the normal), m.ao, m.cut (> 0.5: not there). Helpers: afN
   (3D value noise 0..1), afF (three octaves) ---- */
AF_BM.MAT = {};
AF_BM.MAT.thornwake = `
if(id==160||id==161){                                              /* 160 the hide (a: moss creeping over it), 161 its tufts (a: root to tip) */
  float fine=afN(L*vec3(9.0,9.0,30.0)),big=afN(L*2.3+7.0),k=clamp(e*1.05+(big-0.5)*0.34,0.0,1.0);
  vec3 c=mix(mix(vec3(0.115,0.082,0.07),vec3(0.30,0.205,0.15),smoothstep(0.0,0.5,k)),vec3(0.70,0.52,0.33),smoothstep(0.5,1.0,k));
  if(id==161){float st=afN(vec3(L.xy*26.0,L.z*7.0));c*=0.58+0.62*a+0.32*(st-0.5);m.trans=0.12*a;}
  else{c*=0.62+0.4*fine;m.nud=(vec3(fine,afN(L*22.0+3.0),big)-0.5)*0.5;float ms=smoothstep(0.32,0.62,a+(afN(L*7.0)-0.5)*0.55);c=mix(c,mix(vec3(0.12,0.19,0.05),vec3(0.36,0.46,0.13),afN(L*15.0)),ms);}
  m.alb=c;m.rough=0.86;
}
if(id==162){                                                       /* 162 basalt: each column its own grey (a), worn rims (e), fine joints, moss where it looks up; it splits and the seams glow */
  float g=afF(L*4.0+a*9.0),sp=afN(L*38.0),st=afN(vec3(L.xy*5.0,L.z*17.0)+a*5.0);
  vec3 c=mix(vec3(0.19,0.205,0.235),vec3(0.45,0.47,0.51),clamp(a*0.55+g*0.6,0.0,1.0))*(0.84+0.26*st)+(sp-0.5)*0.07;
  float w=smoothstep(0.80,1.0,e+(g-0.5)*0.24);c=mix(c,vec3(0.70,0.70,0.69),w*0.62);
  float cr=abs(afN(L*3.4+a*21.0)-0.5),ck=smoothstep(0.035+0.03*X0.w,0.0,cr);c*=1.0-0.62*ck*(0.35+0.65*X0.w);
  float up=smoothstep(0.32,0.80,NL.z+(afN(L*6.0+2.0)-0.5)*0.95)*(1.0-0.75*X0.w);c=mix(c,mix(vec3(0.13,0.2,0.05),vec3(0.42,0.52,0.16),afN(L*19.0)),up*0.88);
  m.alb=c;m.rough=mix(0.62,0.95,up);m.nud=(vec3(g,st,sp)-0.5)*0.42;
  m.em=vec3(1.0,0.82,0.26)*ck*(X0.x+X0.y)*0.6;
}
if(id==163){                                                       /* 163 living root: long twisted grain, pale ridges, a little moss on top */
  float gr=afN(vec3(e*13.0,a*6.0,1.0)),g2=afN(vec3(e*31.0,a*15.0,4.0)),b=afN(L*3.0);
  vec3 c=mix(vec3(0.17,0.105,0.06),vec3(0.60,0.41,0.24),clamp(gr*0.75+g2*0.35+(b-0.5)*0.3,0.0,1.0));c*=0.72+0.4*smoothstep(0.25,0.6,g2);
  float up=smoothstep(0.55,0.95,NL.z+(afN(L*5.0+5.0)-0.5)*0.9)*(1.0-X0.w*0.7);c=mix(c,vec3(0.29,0.38,0.11),up*0.7);
  m.alb=c;m.rough=0.8;m.nud=(vec3(gr,g2,b)-0.5)*0.75;m.em=vec3(0.75,0.95,0.3)*X1.z*0.18*smoothstep(0.55,0.8,gr);
}
if(id==164){                                                       /* 164 horn: growth rings by the head, polished ivory at the point, old cracks */
  float rg=sin(a*88.0+afN(L*6.0)*3.0),root=1.0-smoothstep(0.0,0.5,a),gr=afN(vec3(e*9.0,a*3.0,2.0)),ck=smoothstep(0.04,0.0,abs(afN(vec3(e*5.0,a*9.0,7.0))-0.5));
  vec3 c=mix(vec3(0.90,0.80,0.61),vec3(0.60,0.45,0.29),clamp(root*0.62+gr*0.35,0.0,1.0));c=mix(c,vec3(0.32,0.22,0.15),smoothstep(0.90,1.0,a)*0.55);c*=0.88+0.12*rg*root;c*=1.0-0.42*ck*(0.4+0.6*root);
  m.alb=c;m.rough=0.38;m.nud=vec3(rg*root*0.16);m.trans=0.1;
}
if(id==165){float gr=afN(vec3(L.xy*17.0,L.z*7.0));m.alb=mix(vec3(0.10,0.085,0.08),vec3(0.34,0.29,0.26),gr*0.7+smoothstep(0.1,0.3,L.z)*0.25);m.alb=mix(m.alb,vec3(0.42,0.35,0.24),smoothstep(0.07,0.0,L.z)*0.6);m.rough=0.42;m.nud=vec3(gr-0.5)*0.4;}   /* 165 hoof, dusty at the rim */
if(id==166){float g=afN(L*13.0);m.alb=mix(vec3(0.13,0.21,0.05),vec3(0.55,0.65,0.20),clamp(a*0.75+(g-0.5)*0.6+0.1,0.0,1.0));m.rough=0.95;m.trans=0.3;m.cut=step(afN(L*4.5+1.0),X0.w*0.52);                                                     /* 166 moss (it sheds as he is hurt), lit through its splits */
  float w=atan(L.y,L.x-0.2)*0.9549296+3.0,od=step(0.5,fract(w*0.5)),sd=abs(fract(w)-0.5)*2.0;m.em=mix(vec3(1.0,0.86,0.30),vec3(0.72,1.0,0.36),od)*mix(X0.x,X0.y,od)*(0.5+0.8*sd*sd);}
if(id==167){                                                       /* 167 .0 a leaf, .1 fern, .2 a white blossom, .3 its heart */
  float rb=smoothstep(0.0,0.5,a);vec3 c=fr<0.05?mix(vec3(0.17,0.29,0.06),vec3(0.60,0.72,0.24),clamp(e*0.8+a*0.25,0.0,1.0)):fr<0.15?mix(vec3(0.10,0.25,0.07),vec3(0.42,0.63,0.20),clamp(e*0.6+a*0.4,0.0,1.0)):fr<0.25?mix(vec3(1.0,0.86,0.80),vec3(1.0,0.98,0.94),rb):vec3(0.95,0.72,0.25);
  m.alb=c;m.rough=0.55;m.trans=0.5;m.cut=fr<0.15?step(afN(L*3.1+4.0),X0.w*0.45):0.0;}
if(id==168){                                                       /* 168 .0 the wet nose, .1 the mouth, .2 a tooth */
  float g=afN(L*30.0);if(fr<0.05){m.alb=mix(vec3(0.115,0.085,0.085),vec3(0.36,0.27,0.25),g*0.55+e*0.4);m.rough=0.3;m.nud=vec3(g-0.5)*0.35;}else if(fr<0.15){m.alb=vec3(0.36,0.11,0.11)*(0.5+a*0.6);m.rough=0.35;}else{m.alb=vec3(0.86,0.79,0.62);m.rough=0.35;}}
if(id==169){                                                       /* 169 an eye: amber, a slot of a pupil, the lid (X0.z) coming down over it; e: up the ball, a: along it */
  float lid=step(1.0-X0.z*1.02,e),pu=smoothstep(0.17,0.08,length(vec2((e-0.52)*0.7,(a-0.5)*1.9)));m.alb=mix(vec3(1.0,0.60,0.10),vec3(0.03,0.02,0.02),pu);m.em=vec3(1.0,0.52,0.08)*(1.0-pu)*(0.55+X1.x)*(1.0-lid);m.alb=mix(m.alb,vec3(0.2,0.14,0.11),lid);m.rough=mix(0.12,0.8,lid);}
`;

/* ---------- 01 · THORNWAKE ---------- */
(() => {
  const B = AF_BM, { PI, TAU, cl, mix, ss, add, sub, mul, mad, nrm, crs, lerp, rng, curve, spring } = B, sin = Math.sin, cos = Math.cos, abs = Math.abs;
  const LR = [['L', -1], ['R', 1]], bones = [['root', '', [0, 0, 0]], ['body', 'root', [-0.1, 0, 1.35]], ['hips', 'body', [-0.75, 0, 1.3]], ['chest', 'body', [0.25, 0, 1.45]], ['rock', 'chest', [0.2, 0, 1.9]], ['neck', 'chest', [1.0, 0, 1.45]], ['head', 'neck', [1.7, 0, 1.2]], ['jaw', 'head', [2.0, 0, 0.98]], ['beard', 'jaw', [2.3, 0, 0.72]], ['maneB', 'chest', [1.25, 0, 0.95]]];
  for (const [n, s] of LR) bones.push(['mane' + n, 'chest', [0.95, s * 0.72, 1.45]], ['ear' + n, 'head', [1.72, s * 0.36, 1.32]], ['helm' + n, 'head', [1.75, s * 0.16, 1.5]], ['rt' + n, 'chest', [0.1, s * 0.75, 1.5]], ['fu' + n, 'chest', [0.62, s * 0.52, 1.25]], ['fl' + n, 'fu' + n, [0.8, s * 0.66, 0.68]], ['fh' + n, 'fl' + n, [0.78, s * 0.68, 0.22]], ['hu' + n, 'hips', [-1.12, s * 0.42, 1.18]], ['hl' + n, 'hu' + n, [-1.4, s * 0.52, 0.66]], ['hh' + n, 'hl' + n, [-1.24, s * 0.54, 0.22]]);
  bones.push(['tail1', 'hips', [-1.72, 0, 1.55]], ['tail2', 'tail1', [-2.0, 0, 1.22]], ['tail3', 'tail2', [-2.12, 0, 0.88]]);
  const RIG = B.rig(bones), ix = RIG.ix;

  function build(M, lod) {
    const P = [], m = (o, mir) => { P.push(Object.assign(o, { b: ix[o.b] })); if (mir) { const c = Object.assign({}, o); c.a = [o.a[0], -o.a[1], o.a[2]]; if (o.b2) c.b2 = [o.b2[0], -o.b2[1], o.b2[2]]; if (o.q) c.q = [-o.q[0], o.q[1], -o.q[2], o.q[3]]; c.b = ix[mir]; P.push(c); } };
    /* the masses: a barrel of a chest, the hump over it, the light hindquarters, a short thick neck, the low head */
    m({ b: 'chest', a: [0.45, 0, 1.4], r: [0.98, 0.8, 0.84], k: 0.3, tone: 0.16 }); m({ b: 'chest', a: [0.32, 0, 1.98], r: [0.85, 0.5, 0.48], k: 0.34, tone: 0.1 }); m({ b: 'body', a: [-0.45, 0, 1.28], r: [1.0, 0.64, 0.62], k: 0.3, tone: 0.24 }); m({ b: 'hips', a: [-1.18, 0, 1.34], r: [0.64, 0.6, 0.58], k: 0.28, tone: 0.3 });
    m({ b: 'chest', a: [0.62, 0.48, 1.32], r: [0.5, 0.36, 0.6], k: 0.2, tone: 0.2 }, 'chest'); m({ b: 'neck', a: [0.98, 0, 1.45], b2: [1.7, 0, 1.24], r: 0.64, r2: 0.42, k: 0.26, tone: 0.1 });
    m({ b: 'head', a: [1.9, 0, 1.15], r: [0.4, 0.34, 0.35], k: 0.16, tone: 0.16 }); m({ b: 'head', a: [2.1, 0, 1.06], b2: [2.5, 0, 0.82], r: 0.255, r2: 0.2, k: 0.14, tone: 0.2 }); m({ b: 'head', a: [2.1, 0.2, 1.27], r: [0.17, 0.1, 0.075], k: 0.08, tone: 0.1 }, 'head'); m({ b: 'head', a: [2.02, 0.24, 1.0], r: [0.2, 0.12, 0.17], k: 0.12, tone: 0.2 }, 'head');
    m({ b: 'jaw', a: [2.0, 0, 0.88], b2: [2.42, 0, 0.68], r: 0.19, r2: 0.125, k: 0.05, tone: 0.24 });
    m({ b: 'fuL', a: [0.64, -0.54, 1.2], b2: [0.8, -0.66, 0.68], r: 0.4, r2: 0.24, k: 0.18, tone: 0.34 }, 'fuR'); m({ b: 'flL', a: [0.8, -0.66, 0.66], b2: [0.78, -0.68, 0.24], r: 0.2, r2: 0.16, k: 0.1, tone: 0.46 }, 'flR');
    m({ b: 'huL', a: [-1.14, -0.42, 1.12], r: [0.42, 0.27, 0.5], q: B.qa(0, 1, 0, 0.35), k: 0.18, tone: 0.3 }, 'huR'); m({ b: 'huL', a: [-1.26, -0.46, 0.92], b2: [-1.4, -0.52, 0.66], r: 0.25, r2: 0.155, k: 0.14, tone: 0.36 }, 'huR'); m({ b: 'hlL', a: [-1.4, -0.52, 0.66], b2: [-1.25, -0.54, 0.24], r: 0.145, r2: 0.14, k: 0.08, tone: 0.44 }, 'hlR');
    const F = B.field(P), wedge = p => { const x = p[0], w = x > 0.1 ? mix(1.02, 0.36, cl((x - 0.1) / 0.95)) : mix(1.02, 0.5, cl((0.1 - x) / 1.25)); return cl(1.35 - abs(p[1]) / w * 1.05) * cl((1.12 - x) * 4) * cl((x + 1.3) * 4) * cl((p[2] - 1.2) * 3); };
    const V = M.skin(F, lod > 1 ? 0.075 : 0.098, 160, { aux: (p, n) => cl(wedge(p) * 1.1 + (p[0] > 0.7 && p[0] < 1.6 && abs(p[1]) < 0.2 && n[2] > 0.5 ? 0.9 : 0)) });
    /* a place on the body straight below (or beside): a ray through the field */
    const on = (p, d) => { d = nrm(d); let q = p; for (let i = 0; i < 40; i++) { const f = F.f(q); if (f < 0.004) break; q = mad(q, d, Math.min(f, 0.3)); } return { p: q, n: F.grad(q) }; };

    /* the wedge of basalt: columns in a hexagonal field over the hump, tallest on the ridge, leaning back; heavier blocks low on the flanks */
    const r = rng(41), CO = []; M.hold(ix.rock, ix.chest, 0.35);
    for (let i = -6; i <= 6; i++) for (let j = -4; j <= 4; j++) { const x = 0.1 + i * 0.205 + (r() - 0.5) * 0.07, y = (j + (i & 1 ? 0.5 : 0)) * 0.245 + (r() - 0.5) * 0.06, hw = x > 0.1 ? mix(0.98, 0.2, cl((x - 0.1) / 0.92)) : mix(0.98, 0.46, cl((0.1 - x) / 1.15)); if (abs(y) > hw || x > 1.04 || x < -1.12) continue; if (r() < 0.1) continue;
      const s = on([x, y * 0.92, 3.4], [0, y * 0.1, -1]), rg = Math.exp(-Math.pow((x - 0.02) / 0.62, 2)) * Math.exp(-Math.pow(y / 0.46, 2)), h = 0.17 + 0.62 * rg + r() * 0.17; CO.push([s, h]); M.column(mad(s.p, s.n, -0.12), add(mul(s.n, 0.62), [-0.42 - 0.2 * rg, 0, 0.62]), 0.135 + 0.05 * r() + 0.03 * rg, h + 0.12, 162, { n: r() < 0.3 ? 5 : 6, seed: i * 31 + j * 7 + 400, tilt: 0.75 }); }
    for (const s of [-1, 1]) for (const [x, z, rr, h] of [[-0.55, 1.62, 0.24, 0.3], [-0.1, 1.45, 0.27, 0.32], [0.35, 1.62, 0.2, 0.26], [-0.95, 1.62, 0.2, 0.24], [-0.32, 1.24, 0.17, 0.2]]) { const q = on([x, s * 1.6, z], [0, -s, 0]); M.hold(ix.chest, ix.body, x < -0.3 ? 0.6 : 0.1); M.column(mad(q.p, q.n, -0.1), add(q.n, [-0.35, 0, 0.35]), rr, h, 162, { n: 5, seed: Math.round(x * 100 + s * 7 + 900), tilt: 0.9, bev: 0.24 }); }

    /* moss in every joint of the wedge, a thick ridge of it behind the horns with ferns standing in it */
    M.comb(F, V, (v, q) => { const w = wedge(v.p), rd = v.p[0] > 0.75 && v.p[0] < 1.62 && abs(v.p[1]) < 0.24 && v.n[2] > 0.45; if (!rd && (w < 0.22 || v.n[2] < -0.1)) return null; return { gap: rd ? 0.1 : 0.17, len: rd ? 0.2 : 0.17, w: 0.075, dir: [-0.7, v.p[1] * 1.5, -0.35], lift: 0.8, tone: q(), seg: 2, m: 166, ao: 0.85 }; }, 5);
    for (let i = 0; i < 9; i++) { const x = 1.5 - i * 0.1, s = on([x, (i % 3 - 1) * 0.13, 3], [0, 0, -1]), a = (r() - 0.5) * 2.4 + (i % 2 ? 1.5 : -1.5); M.hold(ix.neck, ix.chest, x < 1.15 ? 0.8 : 0.2); M.fern(s.p, nrm([-0.55 + 0.25 * cos(a), sin(a), 0.7]), 0.44 + r() * 0.16, 167.1, 0.4 + r() * 0.4, 6); }
    for (let i = 0; i < 7; i++) { const c = CO[Math.floor(r() * CO.length)]; if (!c) break; M.hold(ix.rock); for (let j = 0; j < 2; j++) { const a = r() * TAU; M.fern(add(c[0].p, [0.08 * cos(a), 0.08 * sin(a), 0.04]), nrm([cos(a), sin(a), 0.7]), 0.3 + r() * 0.12, 167.1, r(), 5); } }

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
      const rt = ix['rt' + n]; for (let i = 0; i < 3; i++) { const x = 0.62 - i * 0.56, q = on([x, s * 1.7, 1.55], [0, -s, 0]), q2 = on([x - 0.12, s * 1.7, 1.15], [0, -s, 0]), c = root([mad(on([x + 0.12, s * 0.62, 3], [0, 0, -1]).p, [0, 0, 1], 0.05), mad(q.p, q.n, 0.1), mad(q2.p, q2.n, 0.13), add(q2.p, [-0.06, s * 0.2, -0.38])], 0.1, 0.022, u => [ix.chest, rt, cl(u * 2.2 - 0.3)], 11, i + 7); spray(c, [0.3, 0.62], 4, rt, 0.1); } }
    /* a young tree in the wedge's back, as in the painting: branches over the rump */
    for (const [s, y] of [[-1, 0.4], [1, 0.3], [-1, 0.05]]) { const q = on([-0.72, s * y, 3], [0, 0, -1]), p = add(q.p, [0, 0, 0.1]), c = root([p, add(p, [-0.28, s * 0.14, 0.42]), add(p, [-0.62, s * (0.2 + y * 0.5), 0.6]), add(p, [-0.98, s * (0.3 + y * 0.9), 0.62])], 0.075, 0.018, () => [ix.rock, ix.body, 0.3], 10, s + 3); spray(c, [0.5, 0.68, 0.84, 1], 9, ix.rock, 0.14); bloom(add(c(0.7), [0, 0, 0.1]), [0, s * 0.3, 1], 0.1, ix.rock); }

    /* horns: out and down from the brow, then forward and up */
    for (const [, s] of LR) { M.hold(ix.head); M.tube([[1.78, s * 0.22, 1.34], [1.8, s * 0.56, 1.2], [1.92, s * 0.92, 1.08], [2.18, s * 1.14, 1.16], [2.42, s * 1.12, 1.5], [2.44, s * 0.94, 1.92]], (u, ph) => (0.205 * Math.pow(1 - u, 0.62) + 0.006) * (1 + 0.035 * sin(u * 46) * (1 - u) + 0.05 * sin(ph * 2)), 164, { rings: 20, seg: 9, e: (u, ph) => (ph / TAU) % 1 }); }

    /* the face: nose, nostrils, mouth, teeth, eyes, ears, beard */
    M.hold(ix.head); M.ball([2.6, 0, 0.84], [0.13, 0.185, 0.125], 168, 0.5, 1, 10); for (const [n, s] of LR) { M.ball([2.68, s * 0.1, 0.865], [0.055, 0.045, 0.045], 168.1, 0, 0, 6); M.ball([2.2, s * 0.262, 1.155], [0.075, 0.055, 0.066], 169, 0, 0.5, 10); eye(M, s);
      const e0 = [1.72, s * 0.36, 1.32]; M.hold(ix['ear' + n]); for (const k of [0, 1]) M.leaf(add(e0, [0, 0, k * 0.012]), [-0.5, s * 1, -0.12], [0.2, 0, 1], 0.42, 0.13, k ? 161 : 160, 0.3, 0.1); M.hold(ix.jaw); M.ball([2.36, s * 0.07, 0.79], [0.035, 0.03, 0.05], 168.2, 0, 1, 5); }
    M.hold(ix.jaw, ix.head, 0.3); M.ball([2.28, 0, 0.83], [0.2, 0.12, 0.05], 168.1, 0, 0.6, 8);

    /* fur: the mane long and heavy over shoulders and throat, short on the face, breeches on the forelegs, feathers over the hooves, tan at the ends */
    M.comb(F, V, (v, q) => { const [x, y, z] = v.p, w = wedge(v.p), s = y < 0 ? 'L' : 'R', mv = ix['mane' + s]; if (w > 0.55 && v.n[2] > 0.05) return null; if (z < 0.3) return null;
      if (x > 1.72) { if (x > 2.2 || (x > 2.05 && z > 1.0)) return null; return { gap: 0.135, len: z < 0.95 ? 0.34 : 0.2, w: 0.062, dir: [-0.7, y * 1.6, -0.55], lift: 0.45, tone: 0.16 + q() * 0.14, m: 161, seg: 2 }; }
      if (x > 0.72 && z > 0.72) return { gap: 0.165, len: z < 1.2 ? 0.6 : 0.46, w: 0.1, dir: [-0.35, y * 0.4, -1], lift: 0.42, sag: 0.35, tone: z < 1.15 ? 0.3 + q() * 0.5 : 0.1 + q() * 0.2, m: 161, tip: [abs(y) < 0.3 && z < 1.2 ? ix.maneB : mv, 0.75] };
      if (z < 0.95 && x > 0.35) return { gap: 0.13, len: 0.3, w: 0.075, dir: [-0.15, y * 0.4, -1], lift: 0.4, tone: mix(0.95, 0.3, cl((z - 0.35) / 0.6)) - q() * 0.15, m: 161, seg: 2 };
      if (x < -0.8 && z < 0.75) return { gap: 0.13, len: 0.2, w: 0.06, dir: [-0.3, 0, -1], lift: 0.3, tone: 0.42, m: 161, seg: 2 };
      if (v.n[2] < -0.45) return { gap: 0.2, len: 0.42, w: 0.1, dir: [-0.8, 0, -0.5], lift: 0.8, sag: 0.6, tone: 0.5, m: 161 };
      return { gap: x < -0.7 ? 0.185 : 0.175, len: x < -0.7 ? 0.3 : 0.4, w: 0.095, dir: [-0.75, 0, -0.65], lift: 0.3, tone: 0.18 + q() * 0.3 + (z < 1.05 ? 0.25 : 0), m: 161 }; }, 11);
    for (const [n, s] of LR) for (const [a, x, y] of [['fh', 0.78, 0.68], ['hh', -1.24, 0.54]]) { const b = ix[a + n], c = [x, s * y, 0]; hoof(M, c, b, a === 'fh' ? 1.12 : 0.95); for (let i = 0; i < 11; i++) { const t = i / 11 * TAU + 0.2, d = [cos(t), sin(t), 0], p = add(c, add(mul(d, 0.13), [0, 0, 0.38])); M.lock(u => add(p, [d[0] * 0.17 * ss(0, 0.7, u), d[1] * 0.17 * ss(0, 0.7, u), -0.3 * u]), 0.072, d, 161, 0.78 + 0.2 * r(), 3, () => [b, b, 0], {}); } }
    for (let i = 0; i < 9; i++) { const y = (i - 4) * 0.032, p = [2.3 - (i % 3) * 0.09, y, 0.66]; M.lock(u => add(p, [-0.12 * u, y * 0.6 * u, -(0.42 - abs(i - 4) * 0.04) * u]), 0.055, [0.8, y, 0.2], 161, 0.85, 3, u => [ix.jaw, ix.beard, cl(u * 1.3)], {}); }
    /* the tail: a thin root, a heavy tuft */
    const TL = [[-1.68, 0, 1.58], [-1.9, 0, 1.42], [-2.05, 0, 1.12], [-2.12, 0, 0.88]], th = u => (u < 0.5 ? [ix.tail1, ix.tail2, u * 2] : [ix.tail2, ix.tail3, u * 2 - 1]); M.tube(TL, u => 0.085 - 0.04 * u, 160, { rings: 6, seg: 6, hold: th, e: () => 0.2, a: () => 0 });
    for (let i = 0; i < 16; i++) { const t = i / 16 * TAU, k = 0.55 + 0.45 * ((i * 7) % 16) / 16, p = curve(TL)(k), d = [cos(t), sin(t), 0]; M.lock(u => add(p, [d[0] * 0.16 * sin(PI * u * 0.8) - 0.05 * u, d[1] * 0.16 * sin(PI * u * 0.8), -0.5 * u]), 0.065, d, 161, 0.35 + 0.5 * r(), 3, u => [ix.tail2, ix.tail3, cl(k + u)], {}); }
  }
  /* the eye's own coordinates (e: up the ball, a: along it), written over the ball just made */
  function eye(M, s) { const n = M.nv; for (let i = n - 6 * 11; i < n; i++) if (i >= 0 && Math.floor(M.A[i * 9 + 6]) === 169) { M.A[i * 9 + 7] = cl((M.A[i * 9 + 2] - 1.089) / 0.132); M.A[i * 9 + 8] = cl((M.A[i * 9] - 2.125) / 0.15); } void s; }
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
      if (i === 0) { const q = u < 0.36 ? u / 0.36 : u < 0.72 ? (u - 0.36) / 0.36 : 1; paw(s, 0.26 * hump(0, 0.42, q), q < 0.42 ? mix(-0.1, 0.34, q / 0.42) : u >= 0.72 ? 0 : mix(0.34, -0.42, ss(0.42, 0.85, q))); const g = ss(0.5, 1, u); c.fw = -0.3 * g; c.z = -0.05 - 0.13 * g; c.pi = 0.05 + 0.05 * g; c.np = 0.3 + 0.16 * g; c.hp = -0.02; c.tu = 0.2 + 0.7 * g; c.br = 2; }
      else if (i === 1) { const g = ss(0, 0.6, u); c.np = 0.36 * g; c.ny = -s * 0.42 * g; c.hy = -s * 0.36 * g; c.hr = -s * 0.5 * g; c.ya = -s * 0.14 * g; c.z = -0.08 * g; c.ro = -s * 0.07 * g; }
      else if (i === 2) { const g = ss(0, 0.62, u) * (1 - ss(0.86, 1, u)); c.hz = 0.5 * g; c.hl = 0.46 * g; c.pi = 0.2 * g; c.np = -0.12 * g; c.tu = 1.2 * ss(0, 0.5, u); c.z = -0.05 * g; }
      else if (i === 3) { const g = ss(0.1, 0.7, u) * (1 - ss(0.9, 1, u)); c.pi = -0.3 * g; c.z = 0.1 * g; c.paL = c.paR = 0.55 * g; c.pxL = c.pxR = 0.1 * g; c.np = -0.1 * g; c.hp = 0.2 * g; c.jaw = 0.25 * g; }
      else if (i === 4) { const g = ss(0, 0.8, u); c.rs = g; c.z = -0.12 * g; c.np = -0.1 * g; c.hp = 0.1; c.hx = 0.4 * g; }
      else { const g = ss(0, 0.7, u), f = 0.5 + 0.5 * sin(t * 11); c.z = -0.2 * g; c.np = 0.36 * g; c.hx = 0.6 * g; c.g1 = g * (0.55 + 0.45 * f); c.g2 = g * (0.3 + 0.2 * f); c.br = 2.4; } }
    else if (k === 'strike') { c.ey = 1; c.ny = c.hy = 0; const q = u * (S.M ? S.M.a : [0.8, 0.65, 1.1, 1.4, 0.8, 2][i] || 1);
      if (i === 0) { c.fw = 0.1; c.z = -0.1; c.np = 0.4; c.hp = -0.05; c.tu = 1; c.br = 2; }
      else if (i === 1) { const e = ss(0, 0.92, u), w = s * mix(-1, 1, e); c.np = 0.34; c.ny = 0.46 * w; c.hy = 0.42 * w; c.hr = mix(-0.5, 0.42, e) * s; c.ya = 0.26 * w; c.z = -0.07; c.fw = 0.14 * sin(PI * e); c.ro = 0.06 * w; }
      else if (i === 2) { const d = Math.exp(-q * 7); c.hz = -0.16 * d; c.pi = -0.07 * d; c.tu = 0.7; c.np = 0.16; c.z = -0.05 * d; }
      else if (i === 3) { const n = Math.min(2, Math.floor(q / 0.45)), w = q - n * 0.45, d = Math.exp(-w * 9), up = n < 2 ? hump(0.12, 0.45, w) : 0; c.z = -0.12 * d + 0.03 * up; c.pi = 0.1 * d - 0.12 * up; c.np = 0.24 * d; if (n === 0) paw(s, 0.36 * up, 0.12 * up); else if (n === 1) paw(-s, 0.36 * up, 0.12 * up); }
      else if (i === 4) { c.rs = mix(1, -0.42, ss(0, 0.85, u)); c.z = -0.1; c.np = 0.12; c.hx = 0.4 * (1 - u); }
      else { const w = q < 1 ? q : q - 1, d = Math.exp(-w * 5), up = q < 1 ? hump(0.55, 1, q) : 0; c.g1 = q < 1 ? 1.7 * Math.exp(-w * 2.6) : 0; c.g2 = q < 1 ? 0.35 + 0.5 * ss(0.4, 1, q) : 1.7 * Math.exp(-w * 2.6); c.z = -0.24 * d + 0.12 * up; c.pi = 0.08 * d - 0.16 * up; c.paL = c.paR = 0.26 * up; c.np = 0.3; c.hx = 0.5; } }
    else if (k === 'recover') { const d = 1 - r1; c.ey = 0.05; c.br = 2.6 - u;
      if (i === 0) { c.fw = 0.12 * d; c.pi = 0.15 * d; c.z = -0.16 * d; c.fx = 0.34 * d; c.np = 0.3 * d + 0.12; c.hr = 0.16 * sin(t * 13) * ss(0.25, 0.5, u) * (1 - ss(0.65, 0.9, u)); }
      else if (i === 1) { c.ny = s * 0.46 * d; c.hy = s * 0.4 * d; c.hr = s * 0.36 * d; c.np = 0.32 * d; } else if (i === 2) { c.hz = -0.07 * d; c.np = 0.2; } else if (i === 3) { c.np = 0.32 * d + 0.08; c.z = -0.1 * d; } else if (i === 4) { c.rs = -0.42 * d; c.np = 0.2 * d; } else { c.z = -0.24 * d; c.np = 0.46 * d; c.jaw = 0.2; c.br = 3; c.g1 = c.g2 = 0.12 * d; } }
    else if (k === 'stun') { c.np = 0.46; c.hr = 0.2 * sin(t * 5); c.ny = 0.16 * sin(t * 3.7); c.ro = 0.05 * sin(t * 4.1); c.z = -0.16; c.jaw = 0.12; c.ey = -0.3; c.br = 2.2; }
    else if (k === 'stagger') { c.fw = -0.26; c.np = -0.22; c.ny = -s * 0.34; c.hr = s * 0.34; c.ro = -s * 0.12; c.z = -0.08; c.jaw = 0.4; c.ey = 0; c.hx = 0.6; c.fx = 0.12; }
    else if (k === 'call') { c.np = -0.42; c.hp = -0.3; c.jaw = 0.5 + 0.06 * sin(t * 30); c.pi = -0.07; c.br = 0; c.ny = c.hy = 0; c.tu = 0.5; }
    else if (k === 'threat') { const w = (t * 0.7) % 1, to = hump(0.35, 0.75, w); c.np = 0.34 - 0.6 * to; c.hp = -0.1 * to; c.hr = 0.22 * sin(t * 6) * to; c.jaw = 0.35 * to; paw(s, 0.2 * hump(0, 0.18, w), w < 0.35 ? mix(0.25, -0.3, ss(0.1, 0.33, w)) : 0); c.ny = c.hy = 0; c.tu = 0.6; c.ey = 0.7; c.br = 2; }
    else if (k === 'exposed') { c.np = 0.5; c.z = -0.15; c.jaw = 0.2; c.hr = 0.08 * sin(t * 2.2); c.br = 3.4; c.ey = -0.4; c.fx = 0.1; c.tu = -0.1; }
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
    R.t('neck', c.np + nod, c.ny + tw * 0.5, 0); R.t('head', c.hp - nod * 0.5, c.hy + tw * 0.5, c.hr); R.t('jaw', c.jaw, 0, 0);
    /* what hangs or stands loose follows late: mane, beard, ears, tail, the tree and columns on his back */
    const vz = spring(sp, 'z', c.z + bob + c.hz * 0.4, dt, 13, 0.3) - (c.z + bob + c.hz * 0.4), sw = spring(sp, 'w', c.ny + c.ya + c.hr * 0.5 + Z.w * 0.12, dt, 9, 0.25) - (c.ny + c.ya + c.hr * 0.5 + Z.w * 0.12), fv = spring(sp, 'v', Math.min(4, Z.v) * 0.1 + c.fw, dt, 8, 0.3), air = sin(t * 1.7) * 0.035 * cm;
    R.t('maneL', fv * 0.4 + air, 0, -sw * 0.6 - vz * 1.3 - 0.05); R.t('maneR', fv * 0.4 - air, 0, -sw * 0.6 + vz * 1.3 + 0.05); R.t('maneB', fv * 0.8 + air - vz * 0.8, 0, -sw * 0.8); R.t('beard', fv * 0.5 + c.jaw * -0.6 + air * 2, 0, -sw);
    R.t('rock', vz * 0.22, 0, sw * 0.06); const tk = (t * 0.37) % 1, fl = tk < 0.06 ? sin(tk / 0.06 * TAU * 1.5) * 0.4 : 0; R.t('earL', 0, fl + vz, -0.1 + vz * 2 - c.jaw * 0.4); R.t('earR', 0, vz, 0.1 - vz * 2 + c.jaw * 0.4);
    const ts = 0.3 * sin(t * 1.9) * (1 - g) + sw; R.t('tail1', -c.tu * 0.75, ts * 0.7 - tw, 0); R.t('tail2', -c.tu * 0.45, ts * 0.8, 0); R.t('tail3', -c.tu * 0.25 + 0.15 * sin(t * 2.3), ts, 0);
    R.t('helmL', -c.hx * 0.16, -c.hx * 0.2, c.hx * -0.42); R.t('helmR', -c.hx * 0.16, c.hx * 0.2, c.hx * 0.42); R.mv('helmL', 0, -0.05 * c.hx, 0.03 * c.hx); R.mv('helmR', 0, 0.05 * c.hx, 0.03 * c.hx);
    const rs = c.rs; R.t('rtL', 0, -rs * 0.1, -rs * 0.95); R.mv('rtL', 0, -0.32 * Math.max(0, rs), 0.1 * Math.max(0, rs)); R.t('rtR', 0, rs * 0.1, rs * 0.95); R.mv('rtR', 0, 0.32 * Math.max(0, rs), 0.1 * Math.max(0, rs));
    R.run();
    const N = [['fuL', 'flL', 'fhL', c.paL, c.pxL + c.fx], ['fuR', 'flR', 'fhR', c.paR, c.pxR + c.fx], ['huL', 'hlL', 'hhL', c.hl, 0], ['huR', 'hlR', 'hhR', c.hl, 0]];
    N.forEach(([a, b, h, up, x], i) => { const p = F[i].p, o = rot(x, 0), lift = p[2] + up, fr = i < 2; R.ik(a, b, h, [p[0] + o[0], p[1] + o[1], 0.22 + lift], fr ? add(fwd, [0, 0, 0.1]) : add(back, [0, 0, 0.1]), B.qm(B.qa(0, 0, 1, th), B.qa(0, 1, 0, Math.min(1, lift * 1.6) * (fr ? 0.9 : 0.7) * (F[i].air === false ? 0.3 : 1)))); });
  }
  const blink = t => { const q = t % 4.7, r = (t + 1.9) % 7.3; return Math.max(q < 0.16 ? sin(q / 0.16 * PI) : 0, r < 0.13 ? sin(r / 0.13 * PI) : 0); };
  B.def('thornwake', { rig: RIG, build, pose, place, stride: 3.1, size: { w: 3.35, up: 3.9, dn: 2.7 },
    x: (c, S) => [c.g1, c.g2, cl(blink(S.t) + (c.ey < 0 ? -c.ey : 0)), S.hp < 0.3 ? 1 : S.hp < 0.65 ? 0.5 : 0, cl(c.ey, 0, 1), 0, Math.max(0, c.rs), 0] });
})();
