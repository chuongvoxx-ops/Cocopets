/* ---------- AF_B2: the rig kit of the forest's three far-ranging bosses (05 Orivane, 06 Sirocca, 07 Nacrecoil) ----------
   The models are STATIC skinned meshes drawn by the forest's own program (AF_ART's live path): each vertex carries (bone a, bone b, the
   weight of b), a draw gets a palette of at most 48 bones (a quaternion; a translation and a scale) and nothing is
   uploaded again. A model is built in one bind pose: every bone is a point there (its rest), turned by nothing.
     space     x east, y south, z up, in tiles; the camera's (GY, ZK) as the engine's. A place on the ground is (wx, wy / GY): dirM(a) is a
               world heading in that space, so what points at a hit shape on the screen points at it here
     model()   { parts: [{ name, build(q) }], bones, solve(S, st, dt, F) } -> draw(c, S)
     draw(S)   the contract for all three (also what the framework of a later release calls):
       { X, Y   the canvas point under the body (its floor point),  T  pixels a tile,  t  seconds,  a  heading (0 east, PI/2 south)
         k      idle | walk | run | fly | tell | strike | recover | stagger | stun | call | threat | exposed,  ix the move (0..5), u 0..1 of the phase
         side   the cast's side,  hurt 0..1 (health lost),  z  height over the ground in tiles,  flash, alpha
         st     an object the caller keeps for this body (springs, ropes),  loc  the cast's aimed point in metres [ahead, right], path  Nacrecoil's trail } ---------- */
const AF_B2 = (() => {
  const { sin, cos, max, min, pow, abs, sqrt, atan2, hypot, PI, sign, floor, round, ceil, exp } = Math, TAU = PI * 2, GY = 0.72, ZK = 0.695;
  const cl = (u, a = 0, b = 1) => (u < a ? a : u > b ? b : u), lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const hash = n => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); }, angd = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  const se = (c, p) => sign(c) * pow(abs(c), 2 / p);
  /* a table [[x, a, b, ..], ..] read smoothly at x (Catmull-Rom on the values) */
  function tab(T, x) { const n = T.length; if (x <= T[0][0]) return T[0]; if (x >= T[n - 1][0]) return T[n - 1]; let i = 0; while (T[i + 1][0] < x) i++; const p1 = T[i], p2 = T[i + 1], p0 = T[max(0, i - 1)], p3 = T[min(n - 1, i + 2)], h = p2[0] - p1[0], u = (x - p1[0]) / h, r = [x];
    for (let k = 1; k < p1.length; k++) { const m1 = (p2[k] - p0[k]) / (p2[0] - p0[0] || 1) * h, m2 = (p3[k] - p1[k]) / (p3[0] - p1[0] || 1) * h, u2 = u * u, u3 = u2 * u; r[k] = (2 * u3 - 3 * u2 + 1) * p1[k] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * p2[k] + (u3 - u2) * m2; } return r; }

  /* ================= building ================= */
  /* a part: B is the art kit's mesh builder with the shapes below; on(bone, fn) gives what fn makes to a bone (a number, or p => [a, b, weight of b]);
     free: p => 0..1, the vertex's free byte (how far it may ripple). Both may read G.u, G.v: where on the shape the vertex is. uv is (the place along, the place across) as each shape says: the materials draw from it */
  function part(q, f) {
    const B = AF_ART.builder(q), used = [], ix = new Map(), st = [], loc = b => { let k = ix.get(b); if (k == null) { k = used.length; used.push(b); ix.set(b, k); } return k; };
    const n = k => max(2, round(k * q)), M = (m, u) => (typeof m === 'function' ? m(u) : m);
    const put = (pos, nu, nv, m, o) => { const e = o.e || ((u, v) => abs(v * 2 - 1)), a = o.a || (u => u); B.m(m); B.grid(pos, nu, nv, { e: (u, v) => cl(o.x ? o.x(u, v) : e(u, v)), a: (u, v) => cl(o.l ? o.l(u, v) : u), uv: (u, v) => { G.u = u; G.v = v; return [a(u, v), e(u, v)]; }, flip: o.flip, cv: o.cv }); };
    const set = c => { B.bn(c.bone == null ? null : typeof c.bone === 'function' ? p => { const b = c.bone(p); return [loc(b[0]), loc(b[1]), b[2]]; } : () => { const k = loc(c.bone); return [k, k, 0]; }); B.fr(c.free || 0); };
    const G = { B, q, n,
      on(bone, fn, free) { const c = { bone, free }; st.push(c); set(c); fn(G); st.pop(); if (st.length) set(st[st.length - 1]); return G; },
      col(c) { B.c(c || [1, 1, 1]); return G; },
      /* a body along x through sections [x, z, w, up, down, p(, y)]: uv = (a(u), 0 on the back .. 1 under the belly) */
      loft(S, nu, nv, m, o) { o = o || {}; const x0 = S[0][0], x1 = S[S.length - 1][0], a0 = o.a0 == null ? -PI : o.a0, a1 = o.a1 == null ? PI : o.a1, wh = a1 - a0 > 6.28;
        put((u, v) => { const x = lerp(x0, x1, o.ux ? o.ux(u) : u), s = tab(S, x), a = lerp(a0, a1, v), z = cos(a), p = s[5] || 2; let y = s[2] * se(sin(a), p), zz = (z > 0 ? s[3] : s[4]) * se(z, p); if (o.d) { const e = o.d(x, a); y *= e; zz *= e; } return [x, (s[6] || 0) + y, s[1] + zz]; }, n(nu), n(nv), m, { e: o.e || ((u, v) => abs(lerp(a0, a1, v)) / PI), a: o.a, cv: wh }); return G; },
      /* a sheet pos(u, v); its shown side faces out (a direction, or a function of a point) */
      sheet(pos, nu, nv, m, o) { o = o || {}; let fl = o.flip; if (fl == null && o.out) { const a = pos(0.5, 0.5), b = pos(0.55, 0.5), c = pos(0.5, 0.55), k = cross(sub(b, a), sub(c, a)); fl = dot(k, typeof o.out === 'function' ? o.out(a) : o.out) < 0; } put(pos, nu, nv, m, Object.assign({}, o, { flip: !!fl })); return G; },
      /* a wire through points: k sides, radius r(u); uv = (the length along it, round 0..1) */
      wire(P, r, m, k, o) { o = o || {}; const N = P.length, K = k || 3; let up = o.up || [0.13, 0.4, 0.9]; const fr = P.map((p, i) => { const T = nrm(sub(P[min(N - 1, i + 1)], P[max(0, i - 1)])); let s = cross(up, T); if (hypot(s[0], s[1], s[2]) < 1e-4) s = cross([1, 0, 0.1], T); s = nrm(s); up = cross(T, s); return [s, up]; }), L = [0]; for (let i = 1; i < N; i++) { const d = sub(P[i], P[i - 1]); L.push(L[i - 1] + hypot(d[0], d[1], d[2])); }
        put((u, v) => { const i = round(u * (N - 1)), a = v * TAU, R0 = r(u), f = fr[i]; return add(P[i], add(mul(f[0], cos(a) * R0), mul(f[1], sin(a) * R0 * (o.flat || 1)))); }, N - 1, K, m, { e: (u, v) => v, a: u => L[round(u * (N - 1))], x: () => 0.3, flip: true, cv: true }); return G; },
      /* a limb / neck / tail: a tube through points of varying girth [w, h] (a table over 0..1); uv = (length along it, 0 on its back .. 1 under it); up: where its back looks */
      limb(P, R, m, k, o) { o = o || {}; const N = P.length, L = [0]; for (let i = 1; i < N; i++) { const d = sub(P[i], P[i - 1]); L.push(L[i - 1] + hypot(d[0], d[1], d[2])); } let up = o.up || [0, 0, 1]; const fr = P.map((p, i) => { const T = nrm(sub(P[min(N - 1, i + 1)], P[max(0, i - 1)])); let sd = cross(up, T); if (hypot(sd[0], sd[1], sd[2]) < 0.05) sd = [0, 1, 0]; sd = nrm(sd); if (o.keep !== 0) up = cross(T, sd); return [sd, cross(T, sd)]; });
        put((u, v) => { const i = round(u * (N - 1)), a = (v * 2 - 1) * PI, t = L[i] / L[N - 1], r = tab(R, t), f = fr[i], e = o.d ? o.d(t, a) : 1; return add(P[i], add(mul(f[0], se(sin(a), 2.2) * r[1] * e), mul(f[1], se(cos(a), 2.2) * (r[2] == null ? r[1] : r[2]) * e))); }, N - 1, n(k || 10), m, { e: o.e || ((u, v) => abs(v * 2 - 1)), a: u => (o.a0 || 0) + L[round(u * (N - 1))], flip: true, cv: true }); return G; },
      /* a horn / claw / spine: through the points of a cubic, thick r0, to a point; tin: it starts thin (its root hidden) */
      horn(p, r0, m, nn, k, o) { o = o || {}; const P = []; nn = n(nn); for (let i = 0; i <= nn; i++) P.push(bez(p, i / nn)); return G.wire(P, u => r0 * pow(1 - u, o.pw || 0.8) * (o.tin ? 0.25 + 0.75 * ss(0, o.tin, u) : 1) + 0.004, m, k || 5, o); },
      /* an ellipsoid; uv = (from under to over, w: which part of a skin it shows) */
      ell(c, r, m, s, g, w) { put((u, v) => { const t = PI * (1 - u), a = v * TAU, q = sin(t); return [c[0] + r[0] * q * cos(a), c[1] + r[1] * q * sin(a), c[2] + r[2] * cos(t)]; }, n(g || 6), n(s || 10), m, { e: () => w || 0, flip: true, cv: true }); return G; },
      /* a pointed scale / plate / feather blade: root p, along d, its face nn; L long, W half wide, a rim of material rm; uv = (0 root .. 1 tip, |across|) */
      blade(p, d, nn, L, W, m, o) { o = o || {}; const D = nrm(d), Y = nrm(cross(nn, D)), N0 = cross(D, Y), prof = o.prof || (u => pow(sin(PI * (0.12 + 0.88 * u)), 0.7)), cup = o.cup || 0, bend = o.bend || 0;
        const at = (u, s) => add(add(add(p, mul(D, L * u)), mul(Y, W * prof(u) * s + (o.side || 0) * u * u)), mul(N0, (o.lift || 0) * u + bend * u * u - cup * s * s * W * prof(u)));
        G.sheet((u, v) => at(u, v * 2 - 1), n(o.nu || 5), max(1, round((o.nv || 2) * q)), m, { out: N0, e: o.e, a: o.a });
        if (o.rim) { const P = [], k = n(o.rn || 6); for (let i = 0; i <= k; i++) P.push(at(0.04 + 0.96 * i / k, -1)); for (let i = k - 1; i >= 0; i--) P.push(at(0.04 + 0.96 * i / k, 1)); G.wire(P, () => o.rim, o.rm, 3, { up: N0 }); } return G; } };
    f(G); if (used.length > 48) throw new Error('AF_B2: a part with ' + used.length + ' bones'); return { g: B.done(), bones: Int16Array.from(used), pal: new Float32Array(384) }; }
  /* the bones along joints J (n + 1 points, n bones): a vertex goes to the nearest, eased over bl of a length at each joint */
  const chain = (J, bones, bl) => p => { let best = 1e9, bi = 0, bt = 0; for (let i = 0; i < J.length - 1; i++) { const a = J[i], d = sub(J[i + 1], a), q = sub(p, a), t = cl(dot(q, d) / dot(d, d)), e = sub(q, mul(d, t)), l = dot(e, e); if (l < best - 1e-9) { best = l; bi = i; bt = t; } } const b = bl == null ? 0.4 : bl; if (bt > 1 - b && bi < bones.length - 1) return [bones[bi], bones[bi + 1], 0.5 * (bt - 1 + b) / b]; if (bt < b && bi > 0) return [bones[bi - 1], bones[bi], 0.5 + 0.5 * bt / b]; return [bones[bi], bones[bi], 0]; };
  /* a smooth line through points, k steps a span */
  const smooth = (Q, k) => { const P = [], m = Q.length - 1; for (let i = 0; i < m; i++) { const a = Q[max(0, i - 1)], b = Q[i], c = Q[i + 1], d = Q[min(m, i + 2)]; for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; P.push([0, 1, 2].map(n => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t2 + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t3))); } } P.push(Q[m]); return P; };
  /* a stride: phase p 0..1 -> [how far ahead of its place (in strides, +-0.5), how high (0..1)]; d the share of the step on the ground */
  const step = (p, d) => { p -= Math.floor(p); if (p < d) return [0.5 - p / d, 0]; const u = (p - d) / (1 - d), e = u * u * (3 - 2 * u); return [e - 0.5, sin(PI * u)]; };
  const bez = (p, u) => { const a = 1 - u; return [0, 1, 2].map(k => a * a * a * p[0][k] + 3 * a * a * u * p[1][k] + 3 * a * u * u * p[2][k] + u * u * u * p[3][k]); };

  /* ================= bones: flat, no garbage. A frame is 12 numbers: its x, y and z axes, then its origin; and a scale ================= */
  const FQ = [0, 0, 0];
  function frames(nb) {
    const A = new Float64Array(nb * 12), sc = new Float64Array(nb).fill(1), rest = new Float64Array(nb * 3);
    const F = { A, sc, rest, nb,
      at(i, x, y, z) { A[i * 12 + 9] = x; A[i * 12 + 10] = y; A[i * 12 + 11] = z; },
      /* axes from a heading direction (model space), an up hint */
      aim(i, dx, dy, dz, ux, uy, uz) { const o = i * 12; let l = sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= l; dy /= l; dz /= l; const k = ux * dx + uy * dy + uz * dz; ux -= k * dx; uy -= k * dy; uz -= k * dz; l = sqrt(ux * ux + uy * uy + uz * uz); if (l < 1e-5) { ux = -dz; uy = 0; uz = dx; l = sqrt(ux * ux + uz * uz) || 1; } ux /= l; uy /= l; uz /= l;
        A[o] = dx; A[o + 1] = dy; A[o + 2] = dz; A[o + 3] = uy * dz - uz * dy; A[o + 4] = uz * dx - ux * dz; A[o + 5] = ux * dy - uy * dx; A[o + 6] = ux; A[o + 7] = uy; A[o + 8] = uz; },
      cpO(d, s) { for (let k = 9; k < 12; k++) A[d * 12 + k] = A[s * 12 + k]; },
      cp(d, s) { d *= 12; s *= 12; for (let k = 0; k < 12; k++) A[d + k] = A[s + k]; },
      /* d rides on p: the same axes, its origin where its rest lies in p */
      on(d, p) { F.cp(d, p); const k = sc[p], x = (rest[d * 3] - rest[p * 3]) * k, y = (rest[d * 3 + 1] - rest[p * 3 + 1]) * k, z = (rest[d * 3 + 2] - rest[p * 3 + 2]) * k; F.mv(d, x, y, z); sc[d] = k; },
      mv(i, x, y, z) { const o = i * 12; A[o + 9] += A[o] * x + A[o + 3] * y + A[o + 6] * z; A[o + 10] += A[o + 1] * x + A[o + 4] * y + A[o + 7] * z; A[o + 11] += A[o + 2] * x + A[o + 5] * y + A[o + 8] * z; },
      /* turns about its own axes: rx rolls (y toward z), ry pitches (z toward x: the nose down), rz yaws (x toward y) */
      rx(i, a) { rot(i * 12 + 3, i * 12 + 6, a); }, ry(i, a) { rot(i * 12 + 6, i * 12, a); }, rz(i, a) { rot(i * 12, i * 12 + 3, a); },
      /* a turn about any axis of its own */
      turn(i, n, a) { if (!a) return; const o = i * 12, c = cos(a), s = sin(a), t = 1 - c, x = n[0], y = n[1], z = n[2], r = [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c]; for (let k = 0; k < 3; k++) { const a0 = A[o + k], b0 = A[o + 3 + k], c0 = A[o + 6 + k]; A[o + k] = a0 * r[0] + b0 * r[1] + c0 * r[2]; A[o + 3 + k] = a0 * r[3] + b0 * r[4] + c0 * r[5]; A[o + 6 + k] = a0 * r[6] + b0 * r[7] + c0 * r[8]; } },
      /* turned the shortest way so that its bind vector l looks along the world vector (x, y, z) */
      point(i, l, x, y, z) { const o = i * 12; let ax = A[o] * l[0] + A[o + 3] * l[1] + A[o + 6] * l[2], ay = A[o + 1] * l[0] + A[o + 4] * l[1] + A[o + 7] * l[2], az = A[o + 2] * l[0] + A[o + 5] * l[1] + A[o + 8] * l[2], m = sqrt(ax * ax + ay * ay + az * az) || 1; ax /= m; ay /= m; az /= m; m = sqrt(x * x + y * y + z * z) || 1; x /= m; y /= m; z /= m; const c = ax * x + ay * y + az * z, vx = ay * z - az * y, vy = az * x - ax * z, vz = ax * y - ay * x; if (c < -0.9999) return; const k = 1 / (1 + c);
        for (let q = 0; q < 9; q += 3) { const u = A[o + q], v = A[o + q + 1], w = A[o + q + 2], d = vx * u + vy * v + vz * w; A[o + q] = u * c + vy * w - vz * v + vx * d * k; A[o + q + 1] = v * c + vz * u - vx * w + vy * d * k; A[o + q + 2] = w * c + vx * v - vy * u + vz * d * k; } },
      /* a limb of two bones (u, l) with its end bone e: from where u's joint is, the end to the world point (x, y, z), bending as it does in the bind pose */
      reach(u, l, e, x, y, z) { const R = rest, L = (a, b) => [R[b * 3] - R[a * 3], R[b * 3 + 1] - R[a * 3 + 1], R[b * 3 + 2] - R[a * 3 + 2]], a = L(u, l), b = L(l, e), k = sc[u], la = hypot(a[0], a[1], a[2]) * k, lb = hypot(b[0], b[1], b[2]) * k, o = u * 12, hx = A[o + 9], hy = A[o + 10], hz = A[o + 11]; let dx = x - hx, dy = y - hy, dz = z - hz, d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-6; const D = cl(d, abs(la - lb) * 1.02 + 1e-4, (la + lb) * 0.998); dx /= d; dy /= d; dz /= d;
        /* the side it bends to: the bind knee's, carried by u's parent */
        let px = A[o] * a[0] + A[o + 3] * a[1] + A[o + 6] * a[2], py = A[o + 1] * a[0] + A[o + 4] * a[1] + A[o + 7] * a[2], pz = A[o + 2] * a[0] + A[o + 5] * a[1] + A[o + 8] * a[2]; const m = px * dx + py * dy + pz * dz; px -= m * dx; py -= m * dy; pz -= m * dz; const n = sqrt(px * px + py * py + pz * pz) || 1, ca = cl((la * la + D * D - lb * lb) / (2 * la * D), -1, 1), sa = sqrt(1 - ca * ca), kx = hx + (dx * ca + px / n * sa) * la, ky = hy + (dy * ca + py / n * sa) * la, kz = hz + (dz * ca + pz / n * sa) * la;
        F.point(u, a, kx - hx, ky - hy, kz - hz); F.on(l, u); F.point(l, b, hx + dx * D - kx, hy + dy * D - ky, hz + dz * D - kz); F.on(e, l); },
      /* a bone that would push the bind point q of it under height h is turned up until that point lies there (a veil, a fan or a wing tip on the ground lies along it) */
      floor(i, q, h) { const o = i * 12; F.p(i, q[0], q[1], q[2], FQ); if (FQ[2] >= h) return; const l = [q[0] - rest[i * 3], q[1] - rest[i * 3 + 1], q[2] - rest[i * 3 + 2]], dz = h - A[o + 11], L2 = (l[0] * l[0] + l[1] * l[1] + l[2] * l[2]) * sc[i] * sc[i], dx = FQ[0] - A[o + 9], dy = FQ[1] - A[o + 10], f = sqrt(max(1e-6, L2 - dz * dz) / max(1e-6, dx * dx + dy * dy)); F.point(i, l, dx * f, dy * f, dz); },
      /* i's own directions taken from j (a foot flat on the ground) */
      face(i, j) { for (let k = 0; k < 9; k++) A[i * 12 + k] = A[j * 12 + k]; },
      /* the world place of a point given in the bind pose of bone i */
      p(i, x, y, z, out) { const o = i * 12, k = sc[i], a = (x - rest[i * 3]) * k, b = (y - rest[i * 3 + 1]) * k, c = (z - rest[i * 3 + 2]) * k; out[0] = A[o + 9] + A[o] * a + A[o + 3] * b + A[o + 6] * c; out[1] = A[o + 10] + A[o + 1] * a + A[o + 4] * b + A[o + 7] * c; out[2] = A[o + 11] + A[o + 2] * a + A[o + 5] * b + A[o + 8] * c; return out; },
      /* a palette: quaternion; translation (the rest taken out) and scale */
      pal(P, list) { for (let n = 0; n < list.length; n++) { const i = list[n], o = i * 12, q = n * 8, s = sc[i], m00 = A[o], m10 = A[o + 1], m20 = A[o + 2], m01 = A[o + 3], m11 = A[o + 4], m21 = A[o + 5], m02 = A[o + 6], m12 = A[o + 7], m22 = A[o + 8], tr = m00 + m11 + m22; let x, y, z, w, k;
        if (tr > 0) { k = sqrt(tr + 1) * 2; w = k / 4; x = (m21 - m12) / k; y = (m02 - m20) / k; z = (m10 - m01) / k; } else if (m00 > m11 && m00 > m22) { k = sqrt(1 + m00 - m11 - m22) * 2; w = (m21 - m12) / k; x = k / 4; y = (m01 + m10) / k; z = (m02 + m20) / k; }
        else if (m11 > m22) { k = sqrt(1 + m11 - m00 - m22) * 2; w = (m02 - m20) / k; x = (m01 + m10) / k; y = k / 4; z = (m12 + m21) / k; } else { k = sqrt(1 + m22 - m00 - m11) * 2; w = (m10 - m01) / k; x = (m02 + m20) / k; y = (m12 + m21) / k; z = k / 4; }
        const a = rest[i * 3] * s, b = rest[i * 3 + 1] * s, c = rest[i * 3 + 2] * s; P[q] = x; P[q + 1] = y; P[q + 2] = z; P[q + 3] = w; P[q + 4] = A[o + 9] - m00 * a - m01 * b - m02 * c; P[q + 5] = A[o + 10] - m10 * a - m11 * b - m12 * c; P[q + 6] = A[o + 11] - m20 * a - m21 * b - m22 * c; P[q + 7] = s; } } };
    const rot = (a, b, t) => { if (!t) return; const c = cos(t), s = sin(t); for (let k = 0; k < 3; k++) { const x = A[a + k], y = A[b + k]; A[a + k] = x * c + y * s; A[b + k] = y * c - x * s; } };
    return F; }

  /* ================= springs: st.v holds [value, speed] by name; a target reached with stiffness w (critically damped at z = 1) ================= */
  function spring(st, dt, snap) { const V = st.v || (st.v = {}); return (k, to, w, z) => { const s = V[k] || (V[k] = [to, 0]); if (snap || !isFinite(s[0])) { s[0] = to; s[1] = 0; return to; } const n = max(1, ceil(dt * w / 0.35)), h = dt / n, zz = z == null ? 1 : z; for (let i = 0; i < n; i++) { s[1] += (w * w * (to - s[0]) - 2 * zz * w * s[1]) * h; s[0] += s[1] * h; } return s[0]; }; }
  const reduce = () => (typeof reduceMotion !== 'undefined' && !!reduceMotion), low = () => typeof st !== 'undefined' && !!st && !!st.lowFx;
  /* a world heading as a direction in the model's space */
  const dirM = (a, o) => { const x = cos(a), y = sin(a) / GY, l = hypot(x, y); o[0] = x / l; o[1] = y / l; o[2] = 0; return o; };
  /* blinking: a value 0 (open) .. 1, at uneven times of its own */
  const blink = (t, sd) => { const p = 3.1 + sd, u = (t + sd * 7) % p, k = floor((t + sd * 7) / p); const at = 0.4 + 2 * hash(k + sd); return max(0, 1 - abs(u - at) / 0.09, hash(k * 3 + sd) > 0.7 ? 1 - abs(u - at - 0.28) / 0.08 : 0); };

  /* ================= what the bodies do to the air and the ground, on the canvas. No particles are kept: everything is told by the clock ================= */
  const GL = {}; const glow = (a, b, c0) => { const k = a + b + c0; if (GL[k]) return GL[k]; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, a); g.addColorStop(0.24, b); g.addColorStop(0.58, c0); g.addColorStop(1, c0.replace(/[\d.]+\)$/, '0)')); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (GL[k] = c); };
  /* light: a glow laid on additively */
  const shine = (c, pic, x, y, r, al) => { if (al < 0.01) return; c.globalCompositeOperation = 'lighter'; c.globalAlpha = min(1, al); c.drawImage(pic, x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };
  /* a bolt between two points of the canvas: broken by halves, its shape changed eighteen times a second */
  const bolt = (c, a, b, w, sd, t, cols, al) => { const P = [a, b], q = floor(t * 18); let am = hypot(b[0] - a[0], b[1] - a[1]) * 0.2; const L = [a]; const cut = (p, r, d, i) => { if (!d) { L.push(r); return; } const h = hash(i * 7.3 + sd * 3.1 + q * 1.7) - 0.5, dx = r[0] - p[0], dy = r[1] - p[1], m = [(p[0] + r[0]) / 2 - dy * h * 0.42, (p[1] + r[1]) / 2 + dx * h * 0.42]; cut(p, m, d - 1, i * 2); cut(m, r, d - 1, i * 2 + 1); }; cut(P[0], P[1], am > 22 ? 4 : 3, 1);
    c.lineJoin = c.lineCap = 'round'; for (const [k, col, g] of [[3.6, cols[0], 0.28], [1.7, cols[1], 0.75], [0.7, cols[2], 1]]) { c.globalAlpha = al * g; c.strokeStyle = col; c.lineWidth = max(0.6, w * k); c.beginPath(); L.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); } c.globalAlpha = 1; };
  /* dust and leaves driven out over the ground by a wing's beat: e 0..1 of its life; R its reach in tiles */
  const gust = (c, X, Y, T, e, R, al, col, leaf, sd) => { if (!(e > 0 && e < 1)) return; const o = 1 - pow(1 - e, 2.2), n = low() ? 7 : 15; for (let i = 0; i < n; i++) { const a = (i + hash(i + sd)) / n * TAU, r = R * o * (0.7 + 0.45 * hash(i * 3 + sd)), x = X + cos(a) * r * T, y = Y + sin(a) * r * GY * T; c.globalAlpha = al * pow(1 - e, 1.4) * 0.5; c.fillStyle = col; c.beginPath(); c.ellipse(x, y - 0.1 * o * T, (0.12 + 0.34 * o) * T, (0.08 + 0.2 * o) * T, 0, 0, TAU); c.fill();
      if (leaf && i % 3 === 0) { c.globalAlpha = al * min(1, 3 * (1 - e)); c.save(); c.translate(x + cos(a) * 0.3 * T, y - (0.25 + 0.7 * sin(PI * e)) * T * ZK); c.rotate(a + e * 7 + i); c.scale(1, 0.35 + 0.6 * abs(sin(e * 9 + i))); c.fillStyle = leaf; c.beginPath(); c.moveTo(-0.13 * T, 0); c.quadraticCurveTo(0, -0.09 * T, 0.13 * T, 0); c.quadraticCurveTo(0, 0.09 * T, -0.13 * T, 0); c.fill(); c.restore(); } } c.globalAlpha = 1; };
  /* footfalls: st.fp[i] = [world x, y, when]; a small puff where a foot came down */
  const falls = (c, S, fp, col) => { if (!fp) return; for (const f of fp) { if (!f) continue; const e = (S.t - f[2]) / 0.45; if (!(e > 0 && e < 1)) continue; const x = S.X + (f[0] - S.x) * S.T, y = S.Y + (f[1] - S.y) * S.T; c.fillStyle = col; for (let i = 0; i < 4; i++) { const a = i * 1.7 + f[2] * 9, r = 0.32 * e * S.T; c.globalAlpha = 0.34 * (1 - e); c.beginPath(); c.ellipse(x + cos(a) * r, y + sin(a) * r * GY - 0.08 * e * S.T, (0.1 + 0.16 * e) * S.T, (0.07 + 0.1 * e) * S.T, 0, 0, TAU); c.fill(); } } c.globalAlpha = 1; };

  /* ================= a model: built once, solved and drawn for each body ================= */
  const MODELS = {};
  function model(id, D) {
    const M = { id, D, parts: null, F: null, ms: 0,
      build() { if (M.parts) return M; const F = (M.F = frames(D.nb)); D.rest(F); const q = low() ? 0.75 : 1; M.parts = D.parts.map(p => Object.assign({ name: p.name }, part(q * (p.q || 1), p.build))); return M; },
      tris: () => (M.parts || []).reduce((s, p) => s + p.g.tris, 0),
      /* the bones for a pose: every part's palette filled. S.st keeps the springs */
      solve(S) { M.build(); const s = S.st || (S.st = {}), snap = s.t == null || S.t < s.t || S.t - s.t > 0.5, dt = snap ? 0 : min(0.1, S.t - s.t); s.t = S.t; M.F.sc.fill(1); M.info = D.solve(S, s, dt, M.F, spring(s, dt, snap), snap) || {}; for (const p of M.parts) M.F.pal(p.pal, p.bones); return M; } };
    /* draw(c, S): solved, drawn by the kit's live path (its shadow on the ground at S.gz under it) and laid on the canvas; false: no GPU, or its program is still being made
       (the caller draws its plain figure). M.at() then gives a place of the model on the canvas: the effects over it */
    M.draw = (c, S) => { if (typeof AF_ART === 'undefined' || !AF_ART.usable()) return false; M.solve(S); const I = M.items || (M.items = M.parts.map(p => ({ g: p.g, bones: p.pal, f: null }))); for (const i of I) i.f = M.info.f;
      const m = c.getTransform ? c.getTransform() : null, dev = m ? max(0.3, hypot(m.a, m.b)) : 1, L = AF_ART.live(I, Object.assign({ px: min(S.px || (low() ? 58 : 96), S.T * dev), t: S.t % 600, shadow: 1, wait: S.wait }, S.live)); if (!L) return false; M.box = [L.sw, L.sh, L.k]; if (D.under) D.under(c, S, M.info); AF_ART.blit(c, L, S.X, S.Y, S.T, S.alpha); if (D.over) D.over(c, S, M.info); return true; };
    M.at = (S, p) => [S.X + p[0] * S.T, S.Y + (p[1] * GY - p[2] * ZK) * S.T];
    return (MODELS[id] = M); }
  return { sin, cos, max, min, pow, abs, sqrt, atan2, hypot, PI, TAU, GY, ZK, cl, lerp, ss, hash, angd, add, sub, mul, dot, cross, nrm, mix, se, tab, bez, chain, smooth, step, part, frames, spring, reduce, low, dirM, blink, glow, shine, bolt, gust, falls, model, MODELS, floor, round, sign, exp };
})();

/* ---------- 05 · ORIVANE, the crown dragon, in three dimensions (his rules come in a later release: this is the body behind AF_B2's draw(S)) ----------
   A four-footed dragon of dark jade: a crown of branching gold antlers, a white mane, a breast of cream-gold plates round a green gem, shoulder and shin guards of
   gilt, wings that open and fold like leaves (gilt leaf at the margin, jade within), a tail edged and tipped with gold leaves. Lightning, always gold, runs from horn to horn.
   Bind pose: standing, the wings half open. The feet are placed on the ground by reach(); the wings fold about the wrist, one finger after another. Materials 210-219. */
const AF_ORIVANE = (() => {
  const { sin, cos, max, min, pow, abs, sqrt, hypot, PI, TAU, GY, ZK, cl, lerp, ss, hash, angd, add, sub, mul, cross, nrm, mix, chain, smooth, step, dirM, blink, floor, exp } = AF_B2;
  const JADE = 210, PLATE = 211, GILT = 212, LEAF = 213, GEM = 214, MANE = 215, OEYE = 216, OMOUTH = 217, BONE = 218;
  /* ---- the anatomy (tiles; x ahead, y his right, z up) ---- */
  const HIPJ = [-0.95, 0, 1.12], CHJ = [0.35, 0, 1.25], NK = [[0.78, 0, 1.38], [1.08, 0, 1.62], [1.28, 0, 1.93], [1.42, 0, 2.24], [1.62, 0, 2.5]], HJ = [1.68, 0, 2.55], JJ = [1.86, 0, 2.44];
  const TL = [[-1.3, 0, 1.1], [-1.72, 0, 0.9], [-2.14, 0, 0.62], [-2.58, 0, 0.4], [-3.02, 0, 0.3], [-3.46, 0, 0.3], [-3.9, 0, 0.4], [-4.3, 0, 0.58]];
  const FL = g => [[0.62, 0.46 * g, 1.2], [0.42, 0.66 * g, 0.72], [0.72, 0.66 * g, 0.2]], HL = g => [[-0.95, 0.4 * g, 1.05], [-0.58, 0.62 * g, 0.66], [-1.12, 0.6 * g, 0.24]];
  const WS = g => [0.32, 0.4 * g, 1.62], WE = g => [-0.2, 1.0 * g, 2.05], WW = g => [0.22, 1.72 * g, 2.55], TIP = g => [[-0.35, 3.45 * g, 3.05], [-1.35, 3.25 * g, 2.3], [-2.1, 2.55 * g, 1.75], [-2.35, 1.6 * g, 1.45]];
  let n = 0; const ROOT = n++, HIP = n++, CH = n++, NB = n; n += 4; const HD = n++, JW = n++, LD = n; n += 2; const TB = n; n += 7; const LG = n; n += 12; const WG = n; n += 14; const MN = n; n += 6; const N = n;
  /* legs: fore right, fore left, hind right, hind left x (upper, lower, foot); a wing: arm, forearm, four fingers, and the arm's web root */
  const MP = i => min(3, floor(i * 0.72)), leg = i => LG + i * 3, wing = i => WG + i * 7, SG = [1, -1];
  function rest(F) { const R = F.rest, set = (i, p) => { R[i * 3] = p[0]; R[i * 3 + 1] = p[1]; R[i * 3 + 2] = p[2]; }; set(ROOT, [0, 0, 0]); set(HIP, HIPJ); set(CH, CHJ); for (let i = 0; i < 4; i++) set(NB + i, NK[i]); set(HD, HJ); set(JW, JJ); set(LD, [2.06, 0.21, 2.68]); set(LD + 1, [2.06, -0.21, 2.68]); for (let i = 0; i < 7; i++) set(TB + i, TL[i]);
    SG.forEach((g, k) => { const a = FL(g), b = HL(g); for (let j = 0; j < 3; j++) { set(leg(k) + j, a[j]); set(leg(k + 2) + j, b[j]); } set(wing(k), WS(g)); set(wing(k) + 1, WE(g)); for (let j = 0; j < 4; j++) set(wing(k) + 2 + j, WW(g)); set(wing(k) + 6, WS(g)); }); for (let i = 0; i < 6; i++) set(MN + i, NK[MP(i)]); }

  /* ================= what the surfaces are. f0 = (the antlers' charge, health lost 0..1, the gem's light, a blow's flash) ================= */
  if (typeof AF_ART !== 'undefined') {
    const HURT = `float hk=sm(.33,.38,s.f0.y)*.55+sm(.68,.73,s.f0.y)*.45;float ck=0.;if(hk>.01){float w=rg(s.p.xz*2.1+s.p.y*2.3);ck=sm(.80-.10*hk,.86,w)*hk;}`, FL = `+s.f0.w*vec3(.5)`;
    AF_ART.mat(210, { n: 'dark jade hide: small cut scales with a gold thread between, a gilt belly', g: `vec2 g=vec2(s.q.x*8.,s.q.y*9.);float d=1.,hs=0.;vec2 ci=vec2(0.);for(int k=1;k>=0;k--){float i=floor(g.x)-float(k),y=g.y-.5*mod(i,2.),j=floor(y);vec2 e=vec2(g.x-i,y-j-.5);float r=abs(e.x)*.62+abs(e.y)*1.02+e.x*e.x*.12;if(r<1.){d=r;ci=vec2(i,j);hs=e.x;break;}}${HURT}
      float f=fine(s,8.),v=s.q.y,nv=sat(dot(s.n,s.v)),rnd=h21(ci+5.),big=fb(s.p*2.2);vec3 deep=lin(vec3(.01,.12,.10)),mid=lin(vec3(.03,.31,.22)),hi=lin(vec3(.16,.62,.40));vec3 c=mix(deep,mid,sat(.15+.8*rnd*f+.4*(1.-f)+.5*(big-.5)));c=mix(c,hi,.5*sm(.4,1.,hs)*f*rnd);
      c+=lin(vec3(.20,.78,.52))*.30*pow(1.-abs(fract(nv*1.7+rnd*.6)-.5)*2.,6.)*f;c*=mix(1.,.42,sm(.82,1.,d)*f);c=mix(c,lin(vec3(.80,.62,.25)),sm(.90,1.,d)*f*.34*sm(.3,.8,big));float bel=sm(.70,.80,v);float bx=fract(s.q.x*4.2);vec3 b=mix(lin(vec3(.55,.42,.20)),lin(vec3(.90,.80,.54)),sm(0.,.6,bx));c=mix(c,b,bel);
      s.a=mix(c,lin(vec3(.05,.04,.04)),ck*.8);s.n=bmp(s,((1.-bel)*(1.-d)*.022+bel*bx*.012)*f);s.oc=1.-.45*sm(.8,1.,d)*f*(1.-bel);s.ro=.27+.16*rnd+.35*ck;s.ri=1.35;s.tr=.05;s.em=vec3(1.,.72,.2)*ck*.10*s.f0.x${FL};` });
    AF_ART.mat(211, { n: 'the breast: cream plates warming to gold at their tips', g: `${HURT}float u=fract(s.q.x),v=abs(s.q.y),n=vn(s.p*7.);vec3 c=ramp(lin(vec3(.66,.52,.28)),lin(vec3(.94,.87,.66)),lin(vec3(.93,.70,.28)),sat(u*1.05));c*=.84+.22*n;c*=mix(1.,.80,sm(.6,1.,v));s.n=bmp(s,(sin(u*26.+n*3.)*.003)-v*v*.012);s.a=mix(c,lin(vec3(.12,.08,.05)),ck*.8);s.ro=.30+.3*ck;s.me=.12;s.ri=1.3;s.tr=.1;s.em=c*.05+vec3(1.,.8,.35)*s.f0.z*.10*sm(1.0,.0,length(s.p-vec3(1.5,0.,1.38)))${FL};` });
    AF_ART.mat(212, { n: 'gilt: the antlers, claws and rims; the charge runs up the crown as light', g: `${HURT}float a=vn(s.p*8.),b=vn(vec2(s.q.x*30.,s.q.y*7.));s.a=mix(lin(vec3(.80,.50,.11)),lin(vec3(1.,.83,.38)),sat(a*.7+.32));s.me=.42;s.ro=.24+.16*b+.3*hk;s.n=bmp(s,b*.004);s.a=mix(s.a,lin(vec3(.22,.14,.07)),ck*.7);float cr=sm(2.72,3.1,s.p.z)*step(1.0,s.p.x+s.p.z*.3);float run=pow(.5+.5*sin(s.p.z*9.-s.t*13.+abs(s.p.y)*5.),4.);s.em=s.a*.11+vec3(1.,.74,.22)*cr*s.f0.x*(.22+.75*run*sat(s.f0.x))${FL};s.ri=1.4;` });
    AF_ART.mat(213, { n: 'gold leaf: a blade with its veins; .2 the wing web, jade at the wrist, gilt at the margin', v: `if(x.z>0.)P.z+=x.z*.05*sin(uTm*2.6+P.y*3.+P.x*2.)*f1.x;`, g: `${HURT}float k=fract(s.id);vec3 gd=lin(vec3(.98,.78,.27)),ol=lin(vec3(.52,.55,.12)),jd=lin(vec3(.02,.24,.15)),am=lin(vec3(.86,.52,.10));float n=fb(s.p*4.);
      if(k<.1){float u=fract(s.q.x*.9999),v=abs(s.q.y);float vv=fract(u*6.-v*1.3),vein=(1.-sm(.05,.17,min(vv,1.-vv)))*fine(s,18.),rib=1.-sm(.04,.13,v);vec3 c=mix(ol,gd,sm(.0,.42,u));c=mix(c,am,sm(.55,1.,v)*.5);c*=.78+.34*n;c=mix(c,c*1.45+.04,max(rib*.7,vein*.4));s.a=c;s.n=bmp(s,-rib*.012-vein*.005);s.tr=.4;s.ro=.30;s.me=.22;s.em=c*.07;}
      else{float u=s.q.x,v=fract(s.q.y),e=abs(v*2.-1.);float w=u*7.-(1.-e)*2.4+n*.5,vv=fract(w),vein=(1.-sm(.04,.14,min(vv,1.-vv)))*sm(.06,.2,u)*fine(s,7.);float fq=fract(v*5.+n*.3),v2=(1.-sm(.05,.16,min(fq,1.-fq)))*fine(s,10.);vec3 c=mix(jd,lin(vec3(.13,.42,.17)),sm(.0,.45,u));c=mix(c,ol,sm(.35,.72,u+.16*(n-.5)));c=mix(c,gd,sm(.62,.96,u+.22*(n-.5)-.10*(1.-e)));c*=.80+.30*n;c=mix(c,c*1.5+vec3(.05,.045,.0),vein*.55+v2*.14);s.a=c;s.n=bmp(s,-vein*.012+n*.01);s.tr=.75;s.ro=.34;s.me=.1;s.em=c*.05+vec3(1.,.72,.2)*vein*.12*s.f0.x;if(sm(.60,.72,vn(vec2(s.q.y*2.3,u*3.5)+7.))*sm(.4,.85,u)*hk>.42)s.al=0.;}
      s.a=mix(s.a,lin(vec3(.16,.10,.05)),ck*.7);s.em+=s.f0.w*vec3(.5);s.ri=1.3;s.sh=.2;` });
    AF_ART.mat(214, { n: 'the storm gem: emerald, white when he draws the ground up', g: `float nv=sat(dot(s.n,s.v)),n=vn(s.p*9.+s.v*1.5),g=s.f0.z;vec3 c=mix(lin(vec3(.0,.30,.15)),lin(vec3(.18,.95,.52)),n);c=mix(c,vec3(1.,.97,.86),sat(g*1.1-.1)*.85);s.a=c;s.ro=.06;s.tr=.5;s.ri=1.8;s.em=c*(.28+.35*pow(nv,3.)+1.1*g)+vec3(.7,1.,.8)*sm(.8,1.,vn(s.p*23.))*.3${FL};` });
    AF_ART.mat(215, { n: 'the white mane', v: `if(x.z>0.){float a=uTm*2.4+P.x*3.+P.z*2.;P.y+=x.z*.09*sin(a)*f1.x;P.z+=x.z*.05*sin(a*1.4+1.)*f1.x;}`, g: `float u=fract(s.q.x*.9999),v=s.q.y,st=vn(vec2(u*3.,v*11.+floor(s.p.y*9.)));vec3 c=mix(lin(vec3(.58,.60,.56)),lin(vec3(.96,.95,.89)),sm(.05,.6,u)*.65+.35*st);c*=.80+.26*st;s.a=c;s.n=bmp(s,st*.012);s.ro=.6;s.tr=.35;s.sh=.8;s.ri=1.4;s.em=vec3(1.,.85,.45)*.05*s.f0.x${FL};` });
    AF_ART.mat(216, { n: 'the crown dragon eye', g: `vec2 e=vec2(s.p.x-2.06,s.p.z-2.68)/vec2(.10,.07);float r=length(e);vec3 ir=mix(lin(vec3(1.,.92,.40)),lin(vec3(.95,.62,.08)),sm(.2,.9,r));float pu=1.-sm(.12,.18,length(e*vec2(1.,.34)));s.a=mix(ir,vec3(.01),max(pu,sm(.86,1.02,r)));s.ro=.05;s.em=s.a*(1.1+.7*s.f0.x)+vec3(1.)*(1.-sm(.10,.18,length(e-vec2(.28,.36))));s.ri=.3;` });
    AF_ART.mat(217, { n: 'mouth', g: `float a=fb(s.p*9.);s.a=mix(lin(vec3(.26,.05,.06)),lin(vec3(.74,.30,.28)),a);s.ro=.22;s.tr=.2;s.ri=.4;` });
    AF_ART.mat(218, { n: 'fangs', g: `s.a=lin(vec3(.97,.94,.85));s.ro=.3;s.tr=.3;s.em=s.a*.08;` });
  }
  /* the crown: a beam up, out and back, then curling forward; its tines [root, direction, length, girth, fork] */
  const crown = g => { const o = p => add(HJ, p), N2 = nrm, bm = [o([0.02, 0.13 * g, 0.24]), o([-0.36, 0.4 * g, 0.8]), o([-0.52, 1.12 * g, 1.3]), o([-0.16, 1.24 * g, 2.0])], at = u => AF_B2.bez(bm, u);
    return { bm, tines: [[at(0.14), N2([0.8, 0.3 * g, 0.7]), 0.62, 0.052, [0.3, 0.16 * g, 0.04]], [at(0.36), N2([0.35, -0.02 * g, 1]), 0.66, 0.056, [-0.06, 0.24 * g, 0.24]], [at(0.52), N2([-0.6, 0.6 * g, 0.55]), 0.44, 0.045, null], [at(0.66), N2([0.3, -0.35 * g, 0.95]), 0.58, 0.05, [0.28, -0.04 * g, 0.12]], [at(0.84), N2([0.7, 0.6 * g, 0.35]), 0.4, 0.04, null]] }; };
  /* ---- the meshes ---- */
  const torso = p => { const w = ss(-0.7, 0.3, p[0]); return [HIP, CH, w]; };
  function build(G) {
    const body = [[-1.42, 1.1, 0.14, 0.15, 0.15], [-1.2, 1.12, 0.36, 0.33, 0.32], [-0.85, 1.13, 0.47, 0.42, 0.4], [-0.4, 1.09, 0.44, 0.42, 0.38], [0.05, 1.12, 0.47, 0.47, 0.42], [0.45, 1.2, 0.56, 0.54, 0.5], [0.82, 1.26, 0.55, 0.5, 0.52], [1.08, 1.3, 0.4, 0.34, 0.42], [1.22, 1.32, 0.1, 0.1, 0.12]];
    G.on(torso, () => { G.loft(body, 22, 18, JADE, { a: u => u * 2.64 }); });
    G.on(chain([CHJ].concat(NK.slice(0, 4), [HJ]), [CH, NB, NB + 1, NB + 2, NB + 3]), () => {
      G.limb(smooth([[0.55, 0, 1.3]].concat(NK, [[1.8, 0, 2.6]]), 4), [[0, 0.46, 0.46], [0.2, 0.46, 0.46], [0.45, 0.37, 0.4], [0.75, 0.3, 0.32], [1, 0.27, 0.27]], JADE, 14, { up: [-1, 0, 0.4], a0: 3 });
      /* the breast: overlapping plates of cream and gold down the front of the neck to between the forelegs */
      const F = smooth([[1.86, 0, 2.32], [1.72, 0, 2.05], [1.6, 0, 1.78], [1.46, 0, 1.5], [1.24, 0, 1.14], [0.95, 0, 0.84]], 4); for (let i = 0; i < 17; i++) { const p = F[Math.min(F.length - 2, i * 1.18 | 0)], q = F[Math.min(F.length - 1, (i * 1.18 | 0) + 1)], d = nrm(sub(q, p)), nn = nrm(cross(d, [0, 1, 0])), f = nn[0] < 0 ? mul(nn, -1) : nn, w = 0.13 + 0.19 * ss(0, 11, i);
        for (const s of (i > 4 ? [0, 1, -1] : [0])) G.blade(add(p, [s ? -0.1 - 0.07 * (w - 0.1) : 0.0, s * w * 1.2, 0]), add(d, [s ? -0.1 : 0.08, s * 0.22, 0]), add(f, [0, s * 0.75, 0]), 0.3 + 0.1 * w, w * (s ? 0.8 : 1), PLATE, { nu: 3, nv: 4, cup: 0.45, lift: 0.05, a: u => u + i * 0.37 + s, rim: 0.012, rm: GILT, rn: 3 }); }
    });
    /* the gem in the middle of the breast and its setting */
    G.on(CH, () => { const c = [1.44, 0, 1.4], top = [1.62, 0, 1.68], bot = [1.36, 0, 1.06], f = 0.13; for (const g of SG) { const m = [1.45, 0.15 * g, 1.4], fr = [1.6, 0, 1.36]; for (const [a, b] of [[top, m], [m, bot]]) G.sheet((u, v) => mix(mix(a, b, u), fr, v * 0.999), 1, 1, GEM, { out: [1, g, a === top ? 0.5 : -0.5], e: (u, v) => v }); }
      const fr2 = (k, g) => mix(mix(top, bot, k), [1.43, 0.24 * g, 1.38], pow(sin(PI * k), 0.8)); for (const g of SG) { const P = []; for (let i = 0; i <= 8; i++) P.push(fr2(i / 8, g)); G.wire(P, () => 0.034, GILT, 5); G.horn([[1.42, 0.2 * g, 1.46], [1.36, 0.42 * g, 1.66], [1.1, 0.62 * g, 1.78], [0.7, 0.66 * g, 1.98]], 0.06, GILT, 7, 5); G.horn([[1.38, 0.22 * g, 1.3], [1.26, 0.42 * g, 1.2], [1.12, 0.56 * g, 1.26], [0.95, 0.68 * g, 1.42]], 0.045, GILT, 6, 5); } G.ell([1.6, 0, 1.72], [0.05, 0.05, 0.05], GILT, 6, 4);
      /* shoulder guards: three gilt leaves a side, a small gem on each */
      for (const g of SG) { for (let i = 0; i < 4; i++) G.blade([0.86 - 0.18 * i, (0.44 + 0.05 * i) * g, 1.62 - 0.13 * i], [-0.8, 0.42 * g, 0.12 - 0.2 * i], [0.15, g, 0.65 - 0.15 * i], 0.66 - 0.05 * i, 0.2, LEAF, { nu: 5, nv: 4, cup: 0.4, lift: 0.1, a: u => u + i, rim: 0.018, rm: GILT, rn: 5 }); G.ell([0.72, 0.6 * g, 1.5], [0.11, 0.05, 0.07], GEM, 8, 5); } });
    /* the back: a ridge of gold leaves from the withers down the tail, larger at its end */
    const tJ = [HIPJ].concat(TL), tB = [HIP].concat([0, 1, 2, 3, 4, 5, 6].map(i => TB + i)), tailB = chain(tJ, tB);
    G.on(tailB, () => { const P = smooth([[-1.05, 0, 1.12]].concat(TL), 4); G.limb(P, [[0, 0.32, 0.32], [0.12, 0.28, 0.29], [0.4, 0.19, 0.2], [0.75, 0.105, 0.11], [1, 0.04, 0.04]], JADE, 12, { a0: 6 });
      for (let i = 0; i < 13; i++) { const u = i / 12, k = Math.min(P.length - 2, floor(2 + u * (P.length - 5))), p = P[k], d = nrm(sub(P[k + 1], p)), h = lerp(0.3, 0.1, u); G.blade(add(p, [0, 0, h * 0.7]), add(d, [0, 0, 0.55]), [0, i % 2 ? 1 : -1, 0.12], 0.34 + 0.2 * u, 0.085 + 0.035 * u, LEAF, { nu: 4, nv: 2, bend: -0.06, a: q => q + i }); if (i > 5) for (const g of SG) G.blade(add(p, [0, 0.8 * h * g, 0]), add(d, [0, 0.55 * g, 0.06]), [0, 0, 1], 0.32 + 0.3 * (u - 0.4), 0.08, LEAF, { nu: 4, nv: 2, bend: 0.05, a: q => q + i + g }); }
      /* the tassel */
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, c = cos(a), s = sin(a); G.blade([-4.2, 0.03 * c, 0.56 + 0.03 * s], [-1, 0.42 * c, 0.3 + 0.42 * s], [0.4, c, s + 0.3], 0.95 - 0.14 * (i % 3), 0.15, LEAF, { nu: 6, nv: 2, cup: 0.2, bend: 0.12, a: q => q + i }); } });
    G.on(torso, () => { for (let i = 0; i < 6; i++) { const x = 0.25 - i * 0.25; G.blade([x, 0, AF_B2.tab(body, x)[1] + AF_B2.tab(body, x)[3] - 0.03], [-1, 0, 0.55], [0, i % 2 ? 1 : -1, 0.1], 0.36, 0.09, LEAF, { nu: 4, nv: 2, a: q => q + i }); } });
    /* the legs: jade, gilt guards on the shins, gold claws */
    SG.forEach((g, k) => { for (const h of [0, 1]) { const J = h ? HL(g) : FL(g), b = leg(k + (h ? 2 : 0)), ft = add(J[2], [0.1, 0, -0.1]); G.on(chain(J.concat([ft]), [b, b + 1, b + 2]), () => { const top = add(J[0], [h ? 0.05 : 0, -0.14 * g, h ? 0.16 : 0.22]); G.limb(smooth([top, J[0], J[1], J[2], add(J[2], [0.03, 0, -0.08])], 4), h ? [[0, 0.2, 0.24], [0.2, 0.27, 0.36], [0.5, 0.17, 0.2], [0.8, 0.115, 0.125], [1, 0.14, 0.13]] : [[0, 0.2, 0.22], [0.25, 0.22, 0.26], [0.55, 0.15, 0.16], [0.8, 0.12, 0.125], [1, 0.14, 0.13]], JADE, 11, { up: [1, 0, 0.2], a0: 10, e: (u, v) => abs(v * 2 - 1) * 0.5 }); });
        G.on(b + 2, () => { const f = J[2]; G.ell(add(f, [0.1, 0, -0.1]), [0.23, 0.17, 0.11], JADE, 11, 6, 0.1); for (let i = 0; i < 4; i++) { const y = (i - 1.5) * 0.095; G.ell(add(f, [0.27, y * 1.15, -0.11]), [0.1, 0.055, 0.075], JADE, 7, 5, 0.1); G.horn([add(f, [0.32, y * 1.2, -0.08]), add(f, [0.44, y * 1.35, -0.04]), add(f, [0.54, y * 1.45, -0.1]), add(f, [0.57, y * 1.45, -0.19])], 0.045, GILT, 4, 5, { pw: 0.6 }); } G.horn([add(f, [-0.08, 0, -0.08]), add(f, [-0.2, 0, -0.05]), add(f, [-0.27, 0, -0.1]), add(f, [-0.28, 0, -0.18])], 0.04, GILT, 3, 4); });
        G.on(b + 1, () => { const p = mix(J[1], J[2], 0.45), d = nrm(sub(J[1], J[2])); for (const s of [0, 1, -1]) G.blade(add(p, [0.09 - 0.05 * abs(s), 0.05 * g + s * 0.07, -0.12]), add(d, [0.18, s * 0.22, 0]), [1, 0.5 * g + s * 0.5, 0], s ? 0.42 : 0.56, s ? 0.08 : 0.12, LEAF, { nu: 4, nv: 2, cup: 0.35, lift: 0.05, a: q => q + s, rim: s ? 0 : 0.014, rm: GILT }); G.ell(add(p, [0.13, 0.08 * g, 0.03]), [0.035, 0.045, 0.08], GEM, 7, 5); });
        for (let i = 0; i < 3; i++) G.on(b, () => G.blade(add(J[1], [-0.08 - 0.03 * i, 0.03 * g, 0.12 * i + 0.02]), [-0.75, 0.2 * g, 0.4 + 0.2 * i], [0, g, 0.3], 0.34, 0.06, i % 2 ? MANE : LEAF, { nu: 4, nv: 1, bend: 0.05 })); } });
    head(G); }
  function head(G) { const o = p => add(HJ, p);
    const S = [[-0.24, 0.04, 0.2, 0.2, 0.2], [0.02, 0.09, 0.25, 0.23, 0.2], [0.25, 0.08, 0.25, 0.21, 0.15, 2.4], [0.46, 0.02, 0.19, 0.15, 0.1, 2.5], [0.7, -0.03, 0.145, 0.11, 0.085, 2.6], [0.88, -0.02, 0.145, 0.12, 0.08, 2.4], [0.99, -0.03, 0.1, 0.08, 0.06, 2.2], [1.05, -0.04, 0.02, 0.02, 0.02]].map(s => [s[0] + HJ[0], s[1] + HJ[2]].concat(s.slice(2)));
    const J = [[0.08, -0.1, 0.19, 0.03, 0.1], [0.36, -0.115, 0.17, 0.025, 0.085], [0.64, -0.11, 0.12, 0.025, 0.06], [0.86, -0.1, 0.085, 0.025, 0.055], [0.95, -0.1, 0.015, 0.015, 0.015]].map(s => [s[0] + HJ[0], s[1] + HJ[2]].concat(s.slice(2)));
    G.on(HD, () => { G.loft(S, 16, 16, JADE, { a: u => 14 + u * 1.3 }); G.loft([[HJ[0] + 0.1, HJ[2] - 0.06, 0.15, 0.02, 0.02], [HJ[0] + 0.92, HJ[2] - 0.08, 0.09, 0.02, 0.02]], 3, 6, OMOUTH);
      for (const g of SG) {
        /* the brow and the eye beneath it, cheek leaves, the nostril, the fangs */
        G.horn([o([0.74, 0.07 * g, 0.09]), o([0.5, 0.2 * g, 0.25]), o([0.2, 0.3 * g, 0.34]), o([-0.12, 0.34 * g, 0.4])], 0.045, GILT, 7, 5, { pw: 0.45, tin: 0.3 }); G.ell(o([0.38, 0.2 * g, 0.13]), [0.1, 0.055, 0.07], OEYE, 10, 7);
        for (let i = 0; i < 4; i++) G.blade(o([0.18 - 0.08 * i, (0.22 + 0.01 * i) * g, 0.12 - 0.09 * i]), [-1, (0.5 + 0.08 * i) * g, 0.24 - 0.2 * i], [0.2, g, 0.3], 0.44 - 0.03 * i, 0.075, i % 2 ? LEAF : JADE, { nu: 4, nv: 2, cup: 0.2, bend: 0.06, a: q => q * 0.5 + i, rim: i % 2 ? 0 : 0.01, rm: GILT });
        G.ell(o([0.93, 0.075 * g, 0.06]), [0.07, 0.045, 0.04], JADE, 7, 5, 0.1); for (let i = 0; i < 5; i++) { const x = 0.9 - 0.12 * i, w = AF_B2.tab(S, HJ[0] + x)[2] * 0.85; G.horn([o([x, w * g, -0.06]), o([x + 0.01, w * g, -0.1]), o([x, w * g, -0.14]), o([x - 0.02, w * g, -0.18 - (i ? 0 : 0.05)])], i ? 0.016 : 0.024, BONE, 3, 4); }
        /* the crown: a beam out, back and up, then curling forward; its tines rise from the outer side, the brow tine forks forward */
        const C = crown(g); G.horn(C.bm, 0.092, GILT, 14, 7, { pw: 0.5 });
        for (const [p, d, l, rr, fk] of C.tines) { const q = add(p, mul(d, l * 0.45)); G.horn([p, add(p, mul(d, l * 0.22)), q, add(p, add(mul(d, l), [0.1 * l, 0, 0.12 * l]))], rr, GILT, 5, 5, { pw: 0.6 }); if (fk) G.horn([q, add(q, mul(fk, 0.3)), add(q, add(mul(fk, 0.7), [0, 0, 0.03])), add(q, add(fk, [0, 0, 0.1]))], rr * 0.66, GILT, 4, 4); } }
      G.blade(o([0.72, 0, 0.09]), [-1, 0, 0.32], [0, 0, 1], 0.6, 0.075, LEAF, { nu: 4, nv: 2, cup: 0.3, rim: 0.012, rm: GILT }); });
    G.on(JW, () => { G.loft(J, 10, 12, JADE, { a: u => 17 + u, e: (u, v) => 0.62 + 0.38 * abs(v * 2 - 1) }); G.loft([[HJ[0] + 0.14, HJ[2] - 0.09, 0.13, 0.02, 0.02], [HJ[0] + 0.82, HJ[2] - 0.085, 0.05, 0.02, 0.02]], 4, 6, OMOUTH);
      for (const g of SG) { for (let i = 0; i < 4; i++) { const x = 0.83 - 0.13 * i, w = AF_B2.tab(J, HJ[0] + x)[2] * 0.8; G.horn([o([x, w * g, -0.09]), o([x, w * g, -0.05]), o([x, w * g, -0.02]), o([x - 0.01, w * g, 0.02])], 0.015, BONE, 3, 4); } for (let i = 0; i < 3; i++) G.blade(o([0.6 - 0.15 * i, 0.09 * g, -0.17]), [-0.6, 0.15 * g, -0.9], [1, 0.4 * g, 0], 0.26 + 0.04 * i, 0.04, MANE, { nu: 3, nv: 1, bend: -0.05 }); } });
    SG.forEach((g, k) => G.on(LD + k, () => G.sheet((u, v) => { const a = -0.25 + u * (PI + 0.5), b = lerp(0.02, 0.5, v) * PI; return o([0.38 - 0.11 * cos(a) * sin(b), (0.2 + 0.064 * cos(b)) * g, 0.13 + 0.079 * sin(a) * sin(b)]); }, 6, 3, JADE, { out: [0, g, 0], e: () => 0.05, a: () => 14.5 })));
    /* the mane: long white locks from the nape and down both sides of the neck, each on a bone that lags */
    for (let i = 0; i < 34; i++) { const row = floor(i / 34 * 6), g = i % 2 ? 1 : -1, h = hash(i), b = MN + row, k = min(3.7, row * 0.72), a = NK[floor(k)], c = NK[floor(k) + 1] || HJ, p0 = mix(a, c, k - floor(k)), z = row / 5, p = add(p0, [-0.24 + 0.05 * h, g * (0.05 + 0.24 * hash(i + 9)), 0.17 - 0.1 * hash(i + 9)]), len = lerp(0.8, 1.35, hash(i + 3)) * lerp(0.8, 1.05, z);
      G.on(b, () => G.blade(p, [-1, g * (0.12 + 0.4 * hash(i + 5)), 0.32 + 0.3 * z - 0.35 * h], [0.25, g * 0.5, 1], len, 0.085 + 0.035 * h, MANE, { nu: 7, nv: 1, bend: -0.2 - 0.3 * h, side: g * (0.05 + 0.18 * h), prof: u => pow(sin(PI * (0.08 + 0.92 * u)), 0.6) * (1 - 0.35 * u) }), q => cl(-(q[0] - p[0]) / len)); } }
  /* a wing: the arm in jade and gilt, four fingers, the leaf between them */
  function buildWing(G, k) { const g = SG[k], b = wing(k), S = WS(g), E = WE(g), W = WW(g), T = TIP(g), nn = nrm(mul(cross(sub(T[0], W), sub(T[3], W)), g)), up = nn[2] < 0 ? mul(nn, -1) : nn;
    const arm = chain([S, E, W], [b, b + 1], 0.35); G.on(arm, () => { G.limb(smooth([add(S, [0.05, -0.2 * g, -0.18]), S, E, W], 5), [[0, 0.24, 0.24], [0.2, 0.18, 0.2], [0.5, 0.11, 0.12], [0.8, 0.085, 0.09], [1, 0.1, 0.1]], JADE, 9, { a0: 20, e: (u, v) => abs(v * 2 - 1) * 0.5 });
      for (let i = 0; i < 5; i++) { const p = i < 2 ? mix(S, E, 0.3 + 0.5 * i) : mix(E, W, (i - 2) * 0.36 + 0.1), d = i < 2 ? sub(E, S) : sub(W, E); G.blade(add(p, mul(up, 0.08)), add(nrm(d), [0.55, 0, 0.12]), up, 0.52, 0.13, LEAF, { nu: 4, nv: 2, cup: 0.3, lift: 0.08, a: q => q + i, rim: 0.012, rm: GILT, rn: 3 }); } });
    /* a finger: a cubic bowing forward, a gilt rib; its line at u */
    const fin = j => { const t = T[j], d = sub(t, W), m = [0.3 - 0.07 * j, 0.1 * g, 0.24]; return u => add(add(W, mul(d, u)), mul(m, sin(PI * u) * (1 - 0.35 * u))); }, FN = [0, 1, 2, 3].map(fin), root = [-0.75, 0.36 * g, 1.46], el = E;
    FN.forEach((f, j) => G.on(b + 2 + j, () => { const P = []; for (let i = 0; i <= 8; i++) P.push(f(i / 8)); G.wire(P, u => 0.06 * (1 - u) + 0.012, GILT, 5); }));
    const cell = (A, B, ba, nu, nv, sc, id) => G.on(ba, () => G.sheet((u, v) => { const p = mix(A(u), B(u), v), c = A(0), e = sin(PI * v), s = 1 - sc * pow(e, 0.8) * u; const q = mix(c, p, s); return add(q, mul(up, 0.16 * e * sin(PI * min(1, u * 0.9 + 0.1)))); }, nu, nv, LEAF + 0.2, { out: up, e: (u, v) => id + v, a: u => u, x: (u, v) => abs(v * 2 - 1) }), () => G.u * sin(PI * G.v));
    for (let j = 0; j < 3; j++) cell(FN[j], FN[j + 1], () => [b + 2 + j, b + 3 + j, G.v], 7, 6, 0.24, j);
    /* the inner web: from the last finger to the flank, hung from the elbow */
    { const A = FN[3], B = u => mix(el, root, u), P = (u, v) => { const p = mix(mix(W, el, v), mix(A(1), root, v), u), e = sin(PI * v), q = mix(mix(W, el, v), p, 1 - 0.2 * pow(e, 0.8) * u); return add(add(q, mul(up, 0.14 * e * sin(PI * u * 0.8))), mul(sub(A(u), mix(W, A(1), u)), 1 - v)); }; const w = () => (G.v < 0.5 ? [b + 1, b + 5, G.u * (1 - 2 * G.v)] : [b + 1, CH, G.u * (2 * G.v - 1)]); G.on(w, () => G.sheet(P, 6, 6, LEAF + 0.2, { out: up, e: (u, v) => 3 + v, a: u => u, x: (u, v) => abs(v * 2 - 1) })); }
    /* the gilt margin: leaves laid along the leading finger, a leaf at every tip */
    for (let i = 0; i < 9; i++) { const u = 0.02 + i * 0.105, p = FN[0](u), q = FN[0](min(1, u + 0.05)), d = nrm(sub(q, p)); G.on(b + 2, () => { G.blade(add(p, mul(up, 0.03)), add(d, [0.42 - 0.03 * i, 0, 0.1]), up, 0.62 - 0.02 * i, 0.12, LEAF, { nu: 4, nv: 2, cup: 0.25, lift: 0.07, bend: -0.04, a: r => r + i }); G.blade(add(p, mul(up, 0.02)), add(d, mul(sub(T[1], T[0]), 0.35)), up, 0.6, 0.12, LEAF, { nu: 4, nv: 2, cup: 0.2, lift: 0.03, a: r => r + i + 3 }); }); }
    for (let j = 1; j < 4; j++) for (let i = 0; i < 7; i++) { const u = 0.36 + i * 0.1, p = FN[j](u), d = nrm(sub(FN[j](min(1, u + 0.04)), FN[j](u - 0.04))), s = i % 2 ? 1 : -1; G.on(b + 2 + j, () => G.blade(add(p, mul(up, 0.025)), add(d, mul(cross(up, d), 0.42 * s)), up, 0.5, 0.115, LEAF, { nu: 4, nv: 2, cup: 0.2, lift: 0.03, a: r => r + i + j })); } }

  /* ================= the pose ================= */
  /* z the body's drop, bp its pitch (nose down +), np / hp the neck's and the head's, jw the jaw, wo the wings' opening (0 folded .. 1 a full leaf), wl their lift, tl the tail's lift, q the quickness, gm the gem, an the antlers' charge */
  const POSE = {
    idle: { wo: 0.42, wl: 0.05, q: 4 }, walk: { wo: 0.22, wl: -0.1, np: 0.18, hp: -0.1, q: 5 }, run: { wo: 0.05, wl: -0.35, np: 0.5, hp: -0.3, bp: 0.04, z: 0.06, q: 7 }, fly: { wo: 1, wl: 0.05, np: 0.45, hp: -0.3, bp: 0.1, tl: 0.25, q: 6 },
    recover: { wo: 0.25, wl: -0.25, np: 0.3, hp: 0.12, jw: 0.2, z: 0.1, q: 4 }, stagger: { wo: 0.75, wl: 0.3, np: -0.35, hp: -0.45, hr: 0.4, jw: 0.5, bp: -0.12, z: 0.05, q: 14 }, stun: { wo: 0.1, wl: -0.55, np: 0.75, hp: 0.35, hr: 0.25, jw: 0.2, z: 0.22, q: 6 },
    call: { wo: 0.85, wl: 0.12, np: -0.45, hp: -0.55, jw: 0.7, an: 0.6, q: 8 }, threat: { wo: 1, wl: 0.12, np: -0.12, hp: 0.1, jw: 0.65, bp: -0.06, an: 0.8, gm: 0.5, q: 7 }, exposed: { wo: 0.05, wl: -0.6, np: 0.85, hp: 0.3, jw: 0.35, z: 0.3, bp: 0.05, q: 4 },
    t0: { wo: 0.6, wl: 0.2, np: -0.35, hp: -0.35, jw: 0.15, an: 1, q: 6 }, s0: { wo: 0.7, wl: 0.15, np: 0.05, hp: 0.05, jw: 0.45, an: 1, q: 16 },
    t1: { wo: 0.5, wl: 0, np: 0.1, hp: 0.05, jw: 0.15, z: 0.12, q: 8 }, s1: { wo: 0.8, wl: -0.1, np: 0.25, hp: 0, jw: 0.4, z: 0.1, q: 18 },
    t2: { wo: 0.3, wl: 0.1, np: 0.55, hp: 0.55, z: 0.18, bp: 0.08, an: 1, q: 7 }, s2: { wo: 0.75, wl: 0.35, np: 0.62, hp: 0.62, z: 0.24, bp: 0.1, an: 1.4, q: 18 },
    t3: { wo: 0.8, wl: 0.35, np: -0.1, hp: 0.35, bp: -0.5, z: -0.28, gm: 1, q: 6 }, s3: { wo: 0.55, wl: -0.1, np: 0.3, hp: 0.2, jw: 0.4, z: 0.2, bp: 0.06, gm: 1, q: 20 },
    t4: { wo: 0.95, wl: 0.12, np: -0.2, hp: -0.1, an: 0.7, q: 6 }, s4: { wo: 0.9, wl: 0.15, np: -0.25, hp: -0.1, jw: 0.2, an: 1, q: 8 },
    t5: { wo: 1, wl: 0.18, np: -0.4, hp: -0.25, jw: 0.2, bp: -0.1, an: 1.2, gm: 0.7, q: 5 }, s5: { wo: 1, wl: 0.3, np: -0.3, hp: -0.15, jw: 0.5, an: 1.5, gm: 0.8, q: 9 } };
  const SEC = [[1.2, 1.35], [0.85, 0.8], [1.25, 1], [1.1, 1.8], [1.3, 3], [1.9, 2.6]], FT = [], d3 = [0, 0, 0], o3 = [0, 0, 0], K0 = 1.02; let AX = null;
  /* the tips of the crown (bind pose): the lightning's ends */
const HORN = []; for (const g of SG) { const C = crown(g); for (const [p, d, l] of C.tines) HORN.push(add(p, add(mul(d, l), [0.1 * l, 0, 0.12 * l]))); HORN.push(C.bm[3]); }
  function solve(S, s, dt, F, sp, snap) {
    const A = F.A, t = S.t, rm = AF_B2.reduce() ? 0.4 : 1, k = S.k, ix = S.ix, u = S.u || 0, tl = k === 'tell' ? ix : -1, st = k === 'strike' ? ix : -1, sd = S.side || 1, P = POSE[tl >= 0 ? 't' + ix : st >= 0 ? 's' + ix : k] || POSE.idle, T = st >= 0 ? u * SEC[ix][1] : 0, br = sin(t * 1.5), hv = { idle: 1, walk: 1 }[k];
    let q = P.q, z = P.z || 0, bp = P.bp || 0, np = P.np || 0, hp = P.hp || 0, jw = P.jw || 0, wo = [P.wo, P.wo], wl = [P.wl, P.wl], ws = [0, 0], hy = 0, tw = 0, gm = P.gm || 0, an = P.an || 0, claw = 0;
    const near = sd > 0 ? 0 : 1, far = 1 - near;                                         // (the wing on the target's side)
    if (st === 0) { const e = (T % 0.5) / 0.5, n = T < 1.5; hp += n ? 0.5 * sin(PI * cl(e * 2.2)) : 0; np += n ? 0.22 * sin(PI * cl(e * 2.2)) : 0; an = 0.6 + (1 - e); }                      // three blows of the crown, one a bolt
    if (tl === 1) { wo[near] = 0.05; ws[near] = -1.0 * ss(0, 0.6, u); wl[near] = -0.35; tw = 0.28 * sd * u; } if (st === 1) { if (T < 0.42) { wo[near] = 1.05; ws[near] = lerp(-0.9, 0.75, ss(0, 0.36, T)); wl[near] = -0.62; tw = -0.35 * sd * ss(0, 0.4, T); q = 24; } else { claw = sin(PI * cl((T - 0.42) / 0.36)); np = 0.4; tw = 0.2 * sd; } }
    if (st === 2) { const e = exp(-T * 5); np -= 0.12 * e; z += 0.05 * e; wl[0] = wl[1] = 0.35 + 0.05 * sin(t * 40) * rm; }
    if (st === 3 && T > 0.72 && T < 0.98) { bp = -0.32; z = -0.14; q = 14; wl[0] = wl[1] = 0.3; }
    if (tl === 4 || st === 4) { const e = tl === 4 ? 0 : 0.05 * sin(t * 24) * rm; wl[0] += e; wl[1] += e; }
    if (st === 5) { if (T > 2.0) { wl[0] = wl[1] = -0.55; np = 0.35; hp = 0.35; z = 0.2; bp = 0.06; jw = 0.8; q = 20; } else { hy = 0.4 * sin(T * 1.57 - 0.8); wl[0] += 0.08 * sin(t * 7); wl[1] += 0.08 * sin(t * 7 + 0.6); } }
    if (k === 'idle') { hy += 0.35 * sin(t * 0.47) * sin(t * 0.29 + 1); hp += 0.06 * sin(t * 0.8); } if (k === 'call' || k === 'threat') hy += 0.07 * sin(t * 11) * rm; if (k === 'exposed' || k === 'stun') z += 0.02 * sin(t * 4.5);
    if (S.aim != null) hy += cl(angd(S.aim, S.a), -0.8, 0.8);
    z = sp('z', z, q) - 0.012 * br * rm; bp = sp('bp', bp, q); np = sp('np', np, q) + 0.02 * br * rm; hp = sp('hp', hp, q); hy = sp('hy', hy, q); const hr = sp('hr', (P.hr || 0) * sd, q); jw = max(0, sp('jw', jw + 0.02 * br, q + 3)); tw = sp('tw', tw, q); gm = sp('gm', gm, 7); an = sp('an', an, 9); claw = sp('cl', claw, 30); const tlf = sp('tl', P.tl || 0, 4);
    const air = sp('air', S.z > 0.3 || k === 'fly' ? 1 : 0, 5), beat = t * 5.2, fl = air * sin(beat) * 0.75;
    /* the ground covered since the last picture drives the feet; standing he keeps them where they are */
    let v = 0; if (s.x != null && !snap) { const dx = S.x - s.x, dy = S.y - s.y; v = min(1.2, hypot(dx, dy)); s.dir = v > 1e-4 ? (dx * cos(S.a) + dy * sin(S.a) < 0 ? -1 : 1) : s.dir || 1; } s.x = S.x; s.y = S.y; const go = sp('go', (k === 'walk' || k === 'run') ? 1 : v > 0.004 ? 0.8 : 0, 8), str = k === 'run' ? 1.5 : 0.85; if (v === 0 && (k === 'walk' || k === 'run') && S.demo) v = dt * (k === 'run' ? 5 : 1.8); s.ph = (s.ph || 0) + v * (s.dir || 1) / (str * 1.6);
    const tr = angd(S.a, s.a == null ? S.a : s.a) / max(dt, 0.016); s.a = S.a; const lag = sp('lag', cl(tr * 0.15, -0.6, 0.6), 5, 0.6), bob = go * 0.035 * sin(s.ph * TAU * 2) * (k === 'run' ? 2 : 1);
    /* ---- the trunk ---- */
    dirM(S.a, d3); F.aim(ROOT, d3[0], d3[1], 0, 0, 0, 1); F.at(ROOT, 0, 0, S.z || 0); F.sc[ROOT] = K0; F.on(HIP, ROOT); F.mv(HIP, 0, 0, -z + bob + air * max(0, 0.75 - (S.z || 0))); F.ry(HIP, bp); F.rx(HIP, 0.03 * go * sin(s.ph * TAU)); F.rz(HIP, tw * 0.4 - lag * 0.2); F.on(CH, HIP); F.ry(CH, bp * 0.15 - 0.02 * br); F.rz(CH, tw * 0.6 + lag * 0.4); F.sc[CH] = K0 * (1 + 0.012 * br * rm);
    for (let i = 0; i < 4; i++) { F.on(NB + i, i ? NB + i - 1 : CH); F.ry(NB + i, np * [0.2, 0.28, 0.28, 0.24][i] * 1.25 - bp * 0.22); F.rz(NB + i, hy * 0.2 + lag * 0.12); }
    F.on(HD, NB + 3); F.ry(HD, hp - np * 0.4 + 0.12); F.rz(HD, hy * 0.35); F.rx(HD, hr); F.sc[HD] = K0 * 1.22; F.on(JW, HD); F.ry(JW, jw);
    const bl = k === 'stun' || k === 'exposed' ? 0.6 : k === 'stagger' ? 0.9 : blink(t, 1.9); for (let i = 0; i < 2; i++) { F.on(LD + i, HD); F.ry(LD + i, lerp(-1.9, 0, bl)); }
    for (let i = 0; i < 7; i++) { F.on(TB + i, i ? TB + i - 1 : HIP); F.ry(TB + i, -tlf * 0.16 + (i ? 0.035 * sin(t * 1.1 - i * 0.6) * rm : -bp * 0.8 + z * 0.4)); F.rz(TB + i, (0.075 * sin(t * 0.95 - i * 0.55) * (k === 'threat' ? 2 : 1) + 0.05 * go * sin(s.ph * TAU - i * 0.5)) * rm - lag * 0.16 - tw * 0.12); }
    for (let i = 0; i < 6; i++) { F.on(MN + i, NB + MP(i)); F.ry(MN + i, 0.1 * sin(t * 1.8 + i * 0.7) * rm - np * 0.25 - 0.2 * go - 0.25 * air); F.rz(MN + i, 0.09 * sin(t * 1.4 + i) * rm - lag * 0.6 - hy * 0.12); }
    /* ---- the legs: each foot at its place on the ground, or on its way to the next ---- */
    for (let i = 0; i < 4; i++) { const g = SG[i % 2], h = i > 1, b = leg(i), J = (h ? HL(g) : FL(g))[2], p = step(s.ph + (h ? 0.5 : 0) + (i % 2 ? 0.5 : 0), k === 'run' ? 0.45 : 0.62), up = p[1] * go, dn = up < 0.02; if (dn && s['u' + i]) { F.p(ROOT, J[0] + p[0] * str * go, J[1], 0, o3); (s.fp || (s.fp = [0, 0, 0, 0]))[i] = [S.x + o3[0], S.y + o3[1] * GY, t]; } s['u' + i] = !dn && go > 0.3; let fx = J[0] + p[0] * str * go * (h ? 0.8 : 0.85), fy = J[1], fz = J[2] + up * (k === 'run' ? 0.34 : 0.2), pt = up * 0.55;
      if (!h && bp < -0.12) { const e = ss(0.12, 0.45, -bp); fz += e * (0.75 + 0.1 * g * sd); fx += 0.18 * e; pt += 0.8 * e; } if (!h && g === sd && claw > 0.01) { fx += claw * 1.05; fz += claw * 0.35 * (1 - claw); fy -= claw * 0.3 * g; } if (air > 0.01) { fx = lerp(fx, J[0] + (h ? -0.45 : -0.15), air); fz = lerp(fz, J[2] + 0.35, air); pt = lerp(pt, 1.1, air); } if (k === 'exposed' || k === 'stun') fy += 0.1 * g;
      F.p(ROOT, fx, fy, fz, o3); F.on(b, h ? HIP : CH); F.reach(b, b + 1, b + 2, o3[0], o3[1], o3[2]); F.face(b + 2, ROOT); F.ry(b + 2, pt); F.rz(b + 2, 0.12 * g); }
    /* ---- the wings ---- */
    if (!AX) AX = SG.map(g => { const W = WW(g), a = TIP(g); return nrm(cross(sub(a[0], W), sub(a[3], W))); });
    for (let i = 0; i < 2; i++) { const g = SG[i], b = wing(i), o = sp('wo' + i, wo[i], q * 0.8, 0.8), l = sp('wl' + i, wl[i], q * 0.8, 0.75) + 0.03 * br * rm, sw = sp('ws' + i, ws[i], q, 0.85), f = 1 - o;
      F.on(b, CH); F.ry(b, 0.62 * o * d3[1] + 0.1 * sw); F.rx(b, g * (l + fl * 0.8 - 0.35 * max(0, f - 0.5))); F.rz(b, g * (sw + 0.42 * (f - 0.4) - lag * 0.1 * g)); F.on(b + 1, b); F.rz(b + 1, g * (-0.55 * (f - 0.4) + sw * 0.35)); F.rx(b + 1, g * (l * 0.35 + air * sin(beat - 0.7) * 0.35)); F.sc[b] = F.sc[b + 1] = K0;
      for (let j = 0; j < 4; j++) { F.on(b + 2 + j, b + 1); F.turn(b + 2 + j, AX[i], (0.6 - o) * [1.35, 0.92, 0.45, 0.05][j] + 0.012 * sin(t * 1.7 + j) * rm); F.rx(b + 2 + j, g * (air * sin(beat - 1.3 - j * 0.15) * 0.3 + 0.02 * sin(t * 2.1 - j * 0.6) * rm)); F.floor(b + 2 + j, TIP(g)[j], 0.14); } F.on(b + 6, CH); }
    const out = s.out || (s.out = { f: new Float32Array(8), tips: HORN.map(() => [0, 0, 0]), gem: [0, 0, 0] }); HORN.forEach((h, i) => F.p(HD, h[0], h[1], h[2], out.tips[i])); F.p(CH, 1.58, 0, 1.38, out.gem); out.an = an; out.gm = gm; out.air = air; out.tl = tl; out.st = st; out.T = T; out.u = u; out.f[0] = an; out.f[1] = S.hurt || 0; out.f[2] = gm; out.f[3] = S.flash || 0; out.f[4] = rm; return out; }
  /* ---- lightning, gold and only gold: at rest a spark now and then between two tines; charged, from horn to horn without a pause; the Crown lance gathers it ahead of the brow.
     Dust under the wings and the feet ---- */
  const COL = ['#FFB21E', '#FFD65A', '#FFF7D2'], PAIR = [[1, 7], [3, 9], [0, 1], [6, 7], [3, 5], [9, 11], [5, 11], [2, 4], [8, 10], [0, 6]];
  const under = (c, S, I) => { AF_B2.falls(c, S, S.st.fp, '#CDBd95'); if (I.air > 0.3) { const q = (S.t * 5.2 - 1.2) / TAU, k = floor(q); AF_B2.gust(c, S.X, S.Y, S.T, q - k, 3.4, 0.7 * I.air, '#D8CBA4', '#7F9A3C', k); } if (I.st === 3) for (const t0 of [0.02, 0.98]) AF_B2.gust(c, S.X, S.Y, S.T, (I.T - t0) / 0.8, 3, 1, '#DCCB98', '#C99A34', t0 * 9); };
  const over = (c, S, I) => { const T = S.T, M = AF_ORIVANE, an = I.an, lo = AF_B2.low(); c.save(); const P = I.tips.map(p => M.at(S, p)), gl = AF_B2.glow('rgba(255,248,214,.95)', 'rgba(255,208,90,.5)', 'rgba(255,170,30,.14)');
    for (let i = 0; i < PAIR.length; i++) { const w = floor(S.t * 7) + i * 3, on = an > 0.25 ? hash(w * 1.3 + i) < 0.35 + 0.5 * an : hash(w * 1.3 + i) > 0.93; if (!on || (lo && i > 4)) continue; AF_B2.bolt(c, P[PAIR[i][0]], P[PAIR[i][1]], max(0.8, 0.045 * T) * (0.7 + 0.5 * min(1, an)), i, S.t, COL, 0.55 + 0.45 * min(1, an)); }
    /* Split sky: the three tips that light, one after another */
    if (I.tl === 0) for (let i = 0; i < 3; i++) AF_B2.shine(c, gl, P[[1, 2, 8][i]][0], P[[1, 2, 8][i]][1], T * 0.8, ss(0.12 + 0.25 * i, 0.3 + 0.25 * i, I.u)); else if (an > 0.3) for (const i of [2, 8]) AF_B2.shine(c, gl, P[i][0], P[i][1], T * 0.7 * an, 0.35 * an);
    if (I.tl === 2 || (I.st === 2 && I.T < 0.3)) { const e = I.tl === 2 ? I.u : 1, m = [(P[2][0] + P[8][0]) / 2 + cos(S.a) * T * 0.9, (P[2][1] + P[8][1]) / 2 + sin(S.a) * T * 0.9]; for (const i of [1, 2, 4, 7, 8, 10]) AF_B2.bolt(c, P[i], m, 0.04 * T * e, i + 20, S.t, COL, e); AF_B2.shine(c, gl, m[0], m[1], T * 1.1 * e, 0.9 * e); }
    if (I.gm > 0.05) { const g = M.at(S, I.gem); AF_B2.shine(c, AF_B2.glow('rgba(255,255,240,.95)', 'rgba(225,255,215,.5)', 'rgba(130,240,170,.12)'), g[0], g[1], T * (0.5 + 0.7 * I.gm), 0.75 * I.gm); } c.restore(); };
  return AF_B2.model('orivane', { under, over, nb: N, rest, solve, secs: SEC, parts: [{ name: 'body', build }, { name: 'wings', build: G => { buildWing(G, 0); buildWing(G, 1); } }] });
})();
