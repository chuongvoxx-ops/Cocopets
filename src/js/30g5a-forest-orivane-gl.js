/* ---------- AF_B2: the rig kit of the forest's three far-ranging bosses (05 Orivane, 06 Sirocca, 07 Nacrecoil) ----------
   The models are STATIC skinned meshes drawn by the forest's own program (AF_ART's live path): each vertex carries (bone a, bone b, the
   weight of b, its freedom to ripple), a draw gets a palette of at most 48 bones (a quaternion; a translation and a scale) and nothing is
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
     free: p => 0..1 how far the vertex may ripple */
  function part(q, f) {
    const mk = typeof AF_ART !== 'undefined' && AF_ART.builder ? AF_ART.builder : GLM.builder, B = mk(q), R = []; let cur = null;
    const n = k => max(2, round(k * q));
    const G = { B, q, n,
      on(bone, fn, free) { const o = cur; cur = { a: B.nv, bone, free }; fn(G); cur.b = B.nv; R.push(cur); cur = o; return G; },
      /* a body along x through sections [x, z, w, up, down, p(, y)]: vA.y 0 on the back .. 1 under the belly, vA.z the place along it (a(u)) */
      loft(S, nu, nv, m, o) { o = o || {}; const x0 = S[0][0], x1 = S[S.length - 1][0], a0 = o.a0 == null ? -PI : o.a0, a1 = o.a1 == null ? PI : o.a1;
        B.surf((u, v) => { const x = lerp(x0, x1, o.ux ? o.ux(u) : u), s = tab(S, x), a = lerp(a0, a1, v), z = cos(a), p = s[5] || 2; let y = s[2] * se(sin(a), p), zz = (z > 0 ? s[3] : s[4]) * se(z, p); if (o.d) { const e = o.d(x, a); y *= e; zz *= e; } return [x, (s[6] || 0) + y, s[1] + zz]; }, n(nu), n(nv), typeof m === 'function' ? m : () => m,
          { e: o.e || ((u, v) => abs(lerp(a0, a1, v)) / PI), a: o.a || (u => u) }); return G; },
      /* a sheet pos(u, v); its shown side faces out (a point it looks away from, or a direction) */
      sheet(pos, nu, nv, m, o) { o = o || {}; let fl = o.flip; if (fl == null && o.out) { const a = pos(0.5, 0.5), b = pos(0.55, 0.5), c = pos(0.5, 0.55), k = cross(sub(b, a), sub(c, a)); fl = dot(k, typeof o.out === 'function' ? o.out(a) : o.out) < 0; }
        B.surf(pos, nu, nv, typeof m === 'function' ? m : () => m, { e: o.e || ((u, v) => abs(v * 2 - 1)), a: o.a || (u => u), flip: !!fl }); return G; },
      /* a wire through points: k sides, radius r(u) */
      wire(P, r, m, k, o) { o = o || {}; const N = P.length, K = k || 3; let up = o.up || [0.13, 0.4, 0.9]; const fr = P.map((p, i) => { const T = nrm(sub(P[min(N - 1, i + 1)], P[max(0, i - 1)])); let s = cross(up, T); if (hypot(s[0], s[1], s[2]) < 1e-4) s = cross([1, 0, 0.1], T); s = nrm(s); up = cross(T, s); return [s, up]; });
        B.surf((u, v) => { const i = round(u * (N - 1)), a = v * TAU, R0 = r(u), f = fr[i]; return add(P[i], add(mul(f[0], cos(a) * R0), mul(f[1], sin(a) * R0 * (o.flat || 1)))); }, N - 1, K, typeof m === 'function' ? m : () => m, { e: o.e || (() => 0.5), a: o.a || (u => u), flip: true }); return G; },
      /* a horn / claw / spine: through the points of a cubic, thick r0, to a point */
      horn(p, r0, m, nn, k, o) { o = o || {}; const P = []; for (let i = 0; i <= nn; i++) P.push(bez(p, i / nn)); return G.wire(P, u => r0 * pow(1 - u, o.pw || 0.8) * (o.tin ? 0.25 + 0.75 * ss(0, o.tin, u) : 1) + 0.004, m, k || 5, o); },
      ell(c, r, m, s, g) { B.ell(c, r, m, { seg: s || 10, rings: g || 6 }); return G; },
      /* a pointed scale / plate / feather blade: root p, along d, across w, its face n; L long, W half wide, thick rim of material rm */
      blade(p, d, nn, L, W, m, o) { o = o || {}; const D = nrm(d), Y = nrm(cross(nn, D)), N0 = cross(D, Y), prof = o.prof || (u => pow(sin(PI * (0.12 + 0.88 * u)), 0.7)), cup = o.cup || 0, bend = o.bend || 0;
        const at = (u, s) => add(add(add(p, mul(D, L * u)), mul(Y, W * prof(u) * s + (o.side || 0) * u * u)), mul(N0, (o.lift || 0) * u + bend * u * u - cup * s * s * W * prof(u)));
        G.sheet((u, v) => at(u, v * 2 - 1), n(o.nu || 5), n(o.nv || 2), m, { out: N0, e: o.e, a: o.a });
        if (o.rim) { const P = [], k = o.rn || 6; for (let i = 0; i <= k; i++) P.push(at(0.04 + 0.96 * i / k, -1)); for (let i = k - 1; i >= 0; i--) P.push(at(0.04 + 0.96 * i / k, 1)); G.wire(P, () => o.rim, o.rm, 3, { up: N0 }); } return G; } };
    f(G); const M = B.done(), nv = M.nv, sk = new Float32Array(nv * 4), had = new Uint8Array(nv), used = [], ix = new Map(), loc = b => { let k = ix.get(b); if (k == null) { k = used.length; used.push(b); ix.set(b, k); } return k; };
    for (const r of R) for (let i = r.a; i < r.b; i++) { if (had[i]) continue; had[i] = 1; const p = [M.pos[i * 3], M.pos[i * 3 + 1], M.pos[i * 3 + 2]], b = typeof r.bone === 'function' ? r.bone(p) : [r.bone, r.bone, 0]; sk[i * 4] = loc(b[0]); sk[i * 4 + 1] = loc(b[1]); sk[i * 4 + 2] = b[2]; sk[i * 4 + 3] = r.free ? r.free(p, M.att[i * 3 + 1], M.att[i * 3 + 2]) : 0; }
    if (used.length > 48) throw new Error('AF_B2: a part with ' + used.length + ' bones');
    M.skin = sk; return { mesh: M, bones: Int16Array.from(used), pal: new Float32Array(384) }; }
  const bez = (p, u) => { const a = 1 - u; return [0, 1, 2].map(k => a * a * a * p[0][k] + 3 * a * a * u * p[1][k] + 3 * a * u * u * p[2][k] + u * u * u * p[3][k]); };

  /* ================= bones: flat, no garbage. A frame is 12 numbers: its x, y and z axes, then its origin; and a scale ================= */
  function frames(nb) {
    const A = new Float64Array(nb * 12), sc = new Float64Array(nb).fill(1), rest = new Float64Array(nb * 3);
    const F = { A, sc, rest, nb,
      at(i, x, y, z) { A[i * 12 + 9] = x; A[i * 12 + 10] = y; A[i * 12 + 11] = z; },
      /* axes from a heading direction (model space), an up hint */
      aim(i, dx, dy, dz, ux, uy, uz) { const o = i * 12; let l = sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= l; dy /= l; dz /= l; const k = ux * dx + uy * dy + uz * dz; ux -= k * dx; uy -= k * dy; uz -= k * dz; l = sqrt(ux * ux + uy * uy + uz * uz); if (l < 1e-5) { ux = -dz; uy = 0; uz = dx; l = sqrt(ux * ux + uz * uz) || 1; } ux /= l; uy /= l; uz /= l;
        A[o] = dx; A[o + 1] = dy; A[o + 2] = dz; A[o + 3] = uy * dz - uz * dy; A[o + 4] = uz * dx - ux * dz; A[o + 5] = ux * dy - uy * dx; A[o + 6] = ux; A[o + 7] = uy; A[o + 8] = uz; },
      cp(d, s) { d *= 12; s *= 12; for (let k = 0; k < 12; k++) A[d + k] = A[s + k]; },
      /* d rides on p: the same axes, its origin where its rest lies in p */
      on(d, p) { F.cp(d, p); const k = sc[p], x = (rest[d * 3] - rest[p * 3]) * k, y = (rest[d * 3 + 1] - rest[p * 3 + 1]) * k, z = (rest[d * 3 + 2] - rest[p * 3 + 2]) * k; F.mv(d, x, y, z); sc[d] = k; },
      mv(i, x, y, z) { const o = i * 12; A[o + 9] += A[o] * x + A[o + 3] * y + A[o + 6] * z; A[o + 10] += A[o + 1] * x + A[o + 4] * y + A[o + 7] * z; A[o + 11] += A[o + 2] * x + A[o + 5] * y + A[o + 8] * z; },
      /* turns about its own axes: rx rolls (y toward z), ry pitches (z toward x: the nose down), rz yaws (x toward y) */
      rx(i, a) { rot(i * 12 + 3, i * 12 + 6, a); }, ry(i, a) { rot(i * 12 + 6, i * 12, a); }, rz(i, a) { rot(i * 12, i * 12 + 3, a); },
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

  /* ================= a model: built once, solved and drawn for each body ================= */
  const MODELS = {};
  function model(id, D) {
    const M = { id, D, parts: null, F: null, ms: 0,
      build() { if (M.parts) return M; const F = (M.F = frames(D.nb)); D.rest(F); const q = low() ? 0.75 : 1; M.parts = D.parts.map(p => Object.assign({ name: p.name, sail: p.sail || 0 }, part(q * (p.q || 1), p.build))); return M; },
      tris: () => (M.parts || []).reduce((s, p) => s + p.mesh.ntri, 0),
      /* the bones for a pose: every part's palette filled. S.st keeps the springs */
      solve(S) { M.build(); const s = S.st || (S.st = {}), snap = s.t == null || S.t < s.t || S.t - s.t > 0.5, dt = snap ? 0 : min(0.1, S.t - s.t); s.t = S.t; M.F.sc.fill(1); M.info = D.solve(S, s, dt, M.F, spring(s, dt, snap), snap) || {}; for (const p of M.parts) M.F.pal(p.pal, p.bones); return M; } };
    return (MODELS[id] = M); }
  return { sin, cos, max, min, pow, abs, sqrt, atan2, hypot, PI, TAU, GY, ZK, cl, lerp, ss, hash, angd, add, sub, mul, dot, cross, nrm, mix, se, tab, bez, part, frames, spring, reduce, low, dirM, blink, model, MODELS, floor, round, sign, exp };
})();
