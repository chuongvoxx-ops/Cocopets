/* ---------- Ancient Forest: the ART KIT (AF_ART). Every picture of the region is made with this and nothing else. docs/FOREST.md "FA-world" has the
   longer guide; tools/forest/art-studio.js shows one item alone or in the scene without the game.
   ONE small WebGL2 context of the forest's own (never the shared GLM or FGFX one), opened on entry and lost on leaving. No WebGL2, a software rasteriser
   (unless window.__AF_GL = 1, tests) or window.__AF_GL = 0: usable() is false and every bake runs its 2D painter (o.flat) instead.
   SPACE    x east, y SOUTH (toward the viewer), z UP, 1 = one tile (2 m). The camera looks down at 46 degrees like Rift 13's props (ground circles are 0.72
            high, a height of 1 is drawn 0.695 high); o.pitch changes it (degrees: 90 straight down, 0 from the side), o.yaw turns the model.
   LIGHT    AF_ART.LIGHTS: 'shore' (01-03), 'lower' (04-08), 'high' (09-12), 'sky' (far things): one key from the upper left, a cool sky, a warm bounce, a rim.
            Lighting, self-shadow, open-sky occlusion, ink and tone are the kit's: a material only says what a surface IS.
   MATERIAL AF_ART.mat(id, { n: 'name', g: `glsl` [, v: `glsl`] }) at file load, before the first bake. Your ids: World 0..39 (core, everyone's), Flora 40..89,
            Sky 90..119, Monsters 120..159, Bosses1 160..199, Bosses2 200..239, Props 240..289. Each range compiles into its own program with the core
            materials, on first use or by ready(range), so an error in one file cannot break another's, and a mesh may use the core ids and ONE owner's ids.
     g      the body of void m(inout S s) (declare what you like). READ s.p (the model's own space), s.w (world), s.q (uv), s.c (vertex colour, LINEAR, rgb),
            s.x (edge 0 mid .. 1 rim, along 0..1, a free byte 0..1, occlusion), s.f0 s.f1 (the item's eight floats), s.v (to the eye), s.px (pixels a unit), s.t (time),
            s.id (the id with its fraction: 40.2 is material 40, pattern .2), s.fc (1 front face, -1 back), uFr (the frame's phase 0..1).
            WRITE s.a (albedo, linear), s.ro (roughness .05..1), s.me (metal), s.em (light it gives), s.tr (light through it: leaves .5, petals .7), s.n (bent normal:
            s.n = bmp(s, h) with h a height in units, or nudge it), s.oc (its own hollows 0..1), s.al (alpha < 1 only in a blend item), s.ri (rim 0..2), s.sh (velvet).
     v      the body of void d(inout vec3 P, float id, vec4 x, vec4 f0, vec4 f1): bends the vertex in the model's space (breathing, a pulse); also in its shadow.
     GLSL   h11 h21 h31 h22, vn(vec2) vn(vec3) 0..1, fb(vec2|vec3) fbm 0..1, rg(vec2) ridged, cel(vec2) -> F1, F2, id, bmp(s, h), flat_(s) (the facet's own normal), sat, sm(a, b, x), lin(vec3 srgb),
            ramp(a, b, c, t), hue(col, k), fine(s, f) (1 while a pattern of f cycles a unit is wide enough to draw, 0 once it would shimmer).
   MESH     const B = AF_ART.builder(q): q the detail (1 full). State: B.m(id) B.c('#hex'|[r,g,b]) B.sw(w) B.fr(v) B.oc(v) B.bn(a, b, w) (each may be a function of the point);
            B.at(x, y, z, { rz, rx, ry, s }, fn) draws fn in a moved frame. Shapes: tri quad grid tube root lathe ell box disc prism rock leaf blade frond petal shell star.
            B.mark() + B.warp(mark, fn(p) -> p) bends what came since (normals made again); B.add(mesh, x, y, z, { rz, s }) copies a mesh in. return B.done().
            AF_ART.scatter(n, seed, fn(i, rnd)), AF_ART.rnd(seed), AF_ART.bez(a, b, c, d, n), AF_ART.spline(points, n).
   SKIN     B.bn(a, b, w): bone a, bone b, the weight of b. An item's `bones` is a Float32Array(8 * 48): a quaternion (x, y, z, w), then translation and scale.
            48 bones a DRAW; a creature may be many items, each with its own palette. WebGL2 promises 256 vertex uniforms, so the palette always fits.
   ITEM     { g: mesh | (q) => mesh, x, y, z, rz, rx, ry, s | m: Float32Array(16), bones, f: [8 floats], tint: [r, g, b], blend: true (glass: laid over, its near side only; two: true both), add: true (light), alpha, noInk, noShadow }
   BAKE     AF_ART.bake('owner:key', mesh | items | (q, phase, frame) => items, { h: about how many tiles tall (picks the detail), angle (degrees, rz of all), pitch, light, px,
              frames: 1, sway: 0 (tiles), f, glow: [r, g, b, radius, strength .6, x, y] (its light on the ground, laid with the shadow), shadow: 1 (in the picture) | 'apart' (pic.sh) | 0, ink: 1, pad, flat(c, w, h, k), pri, now })
            -> pic at once { ready, n, ... }; painted over the next frames by pump() (never a hitch). The same key returns the same pic. A function of (q) alone is called once for all the frames; one of (q, phase, frame) for each. Made again by itself
            when the zoom's sharpness changes. owner: everything before ':' (free(owner), mem()). frames > 1: phase = frame / frames.
            AF_ART.draw(c, pic, x, y, T, frame, alpha): the model's origin at x, y (screen), T the size of a tile now. false while it is not painted.
            MEMORY: at most o.cap bytes of pictures (enter: 40 MB, 16 MB with fewer effects): over it the ones not drawn for longest go (never within 20 s, never `keep: 1`) and
            are painted again when next drawn, so DRAW through AF_ART.draw and keep no copy of a frame. fewer effects also bakes at 0.6 of the size.
            AF_ART.shadow(c, pic, x, y, T, frame, alpha): the 'apart' shadow at a ground point (a jumping creature's stays on the ground).
   LIVE     const L = AF_ART.live(items, { px (pixels a tile), pitch, light, shadow: 1 | 'only' | 0, gz (height of the ground under it), ink, box: [x0, y0, x1, y1] tiles (else fitted) })
            -> { cv, sx, sy, sw, sh, ax, ay, k } or null: use it in the SAME task: AF_ART.blit(c, L, x, y, T, alpha). A creature a frame or a few, large ones only.
   WHEN     enter({ res, light }) / leave() are the stage's; pump(ms) once a frame; jobs() for the loading screen; mem() -> bytes by owner; drop(key), free(owner). ---------- */
var AF_ART = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, HAS = typeof document !== 'undefined', W1 = typeof window !== 'undefined' ? window : {};
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const S = { programs: 0, compileMs: 0, src: 0, bakes: 0, frames: 0, bakeMs: 0, live: 0, tris: 0, flat: 0, fails: 0, why: '' };
  const RANGES = [[0, 39, 'core'], [40, 89, 'flora'], [90, 119, 'sky'], [120, 159, 'mons'], [160, 199, 'boss1'], [200, 239, 'boss2'], [240, 289, 'props']];
  const MAX_BONES = 48;

  /* ======================= vectors, seeds, curves ======================= */
  const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    len: a => Math.hypot(a[0], a[1], a[2]), nrm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)] };
  function rnd(seed) { let s = (seed * 2654435761) | 0; const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.r = (a, b) => a + (b - a) * f(); f.s = v => (f() * 2 - 1) * v; return f; }
  const hsh = (x, y, n) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(n | 0, 1440662683)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const scatter = (n, seed, fn) => { const r = rnd(seed); for (let i = 0; i < n; i++) fn(i, r); };
  const n3 = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), h = (i, j, k) => hsh(X + i, Y + j, Z + k); return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w); };
  const bez = (a, b, c, d, n) => { const P = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; P.push([0, 1, 2].map(k => v * v * v * a[k] + 3 * v * v * u * b[k] + 3 * v * u * u * c[k] + u * u * u * d[k])); } return P; };
  const spline = (Q, n) => { const P = [], m = Q.length - 1; for (let i = 0; i < m; i++) { const a = Q[Math.max(0, i - 1)], b = Q[i], c = Q[i + 1], d = Q[Math.min(m, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; P.push([0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); } } P.push(Q[m].slice()); return P; };
  const hx = h => { if (typeof h !== 'string') return h; const n = parseInt(h.slice(1), 16); return h.length === 4 ? [(n >> 8 & 15) / 15, (n >> 4 & 15) / 15, (n & 15) / 15] : [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

  /* ======================= the mesh builder =======================
     vertex: 40 bytes = position 3f, normal 4 x int8, uv 2f, colour 4 x u8, material f, aux 4 x u8 (edge, along, free, occlusion), bone a, bone b, weight of b, sway (u8) */
  const STRIDE = 40;
  function builder(q) {
    q = q || 1; const P = [], N = [], U = [], C = [], M = [], X = [], BB = [], I = []; let cm = 0, cc = [1, 1, 1], ca = 1, csw = 0, cfr = 0, coc = 1, cb = null; const st = []; let T = null;
    const val = (v, p) => (typeof v === 'function' ? v(p) : v);
    const tp = p => T ? [T[0] * p[0] + T[3] * p[1] + T[6] * p[2] + T[9], T[1] * p[0] + T[4] * p[1] + T[7] * p[2] + T[10], T[2] * p[0] + T[5] * p[1] + T[8] * p[2] + T[11]] : p;
    const tn = n => T ? V.nrm([T[0] * n[0] + T[3] * n[1] + T[6] * n[2], T[1] * n[0] + T[4] * n[1] + T[7] * n[2], T[2] * n[0] + T[5] * n[1] + T[8] * n[2]]) : n;
    const vert = (p, n, u, v, e, a) => { const i = P.length / 3, w = tp(p), nn = tn(n), c = hx(val(cc, p)); P.push(w[0], w[1], w[2]); N.push(nn[0], nn[1], nn[2]); U.push(u || 0, v || 0); C.push(c[0], c[1], c[2], ca); M.push(val(cm, p)); X.push(e || 0, a || 0, val(cfr, p), val(coc, p)); const b = val(cb, w); BB.push(b ? b[0] : 0, b ? b[1] : 0, b ? b[2] : 0, val(csw, w)); return i; };
    const tri = (a, b, c) => { I.push(a, b, c); };
    const self = {
      q, n: (v, lo) => Math.max(lo || 3, Math.round(v * q)),
      m(id) { cm = id; return self; }, c(col, a) { cc = typeof col === 'string' ? hx(col) : col; ca = a == null ? 1 : a; return self; }, sw(w) { csw = w; return self; }, fr(v) { cfr = v; return self; }, oc(v) { coc = v; return self; }, bn(a, b, w) { cb = typeof a === 'function' ? a : a == null ? null : [a, b == null ? a : b, w || 0]; return self; },
      /* a moved frame: rz about z first applied last (the model turned), then rx (about x), ry (about y), s (number or [x, y, z]) */
      at(x, y, z, o, fn) { if (typeof o === 'function') { fn = o; o = null; } o = o || {}; const cz = Math.cos(o.rz || 0), sz = Math.sin(o.rz || 0), cx = Math.cos(o.rx || 0), sx = Math.sin(o.rx || 0), cy = Math.cos(o.ry || 0), sy = Math.sin(o.ry || 0), s = o.s == null ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
        const R = v => { let a = v[0] * cy + v[2] * sy, c = -v[0] * sy + v[2] * cy, b = v[1]; const b2 = b * cx - c * sx, c2 = b * sx + c * cx; return [a * cz - b2 * sz, a * sz + b2 * cz, c2]; };
        const X0 = V.mul(R([1, 0, 0]), s[0]), Y0 = V.mul(R([0, 1, 0]), s[1]), Z0 = V.mul(R([0, 0, 1]), s[2]); let A = [...X0, ...Y0, ...Z0, x, y, z];
        if (T) { const t = T, l = v => [t[0] * v[0] + t[3] * v[1] + t[6] * v[2], t[1] * v[0] + t[4] * v[1] + t[7] * v[2], t[2] * v[0] + t[5] * v[1] + t[8] * v[2]], o2 = l([x, y, z]); A = [...l(X0), ...l(Y0), ...l(Z0), o2[0] + t[9], o2[1] + t[10], o2[2] + t[11]]; }
        st.push(T); T = A; if (fn) { fn(self); T = st.pop(); } return self; },
      end() { T = st.pop() || null; return self; },
      vert, tri,
      quad(a, b, c, d, n, uv) { n = n || V.nrm(V.cross(V.sub(b, a), V.sub(d, a))); const i = vert(a, n, uv ? uv[0] : 0, uv ? uv[1] : 0, 0, 0), j = vert(b, n, uv ? uv[2] : 1, uv ? uv[1] : 0, 0, 0), k = vert(c, n, uv ? uv[2] : 1, uv ? uv[3] : 1, 0, 1), l = vert(d, n, uv ? uv[0] : 0, uv ? uv[3] : 1, 0, 1); I.push(i, j, k, i, k, l); return self; },
      face(pts, n, uvk) { n = n || V.nrm(V.cross(V.sub(pts[1], pts[0]), V.sub(pts[2], pts[0]))); const k = uvk || 1, id = pts.map(p => vert(p, n, p[0] * k, (p[1] + p[2]) * k, 0, 0)); for (let i = 1; i < id.length - 1; i++) I.push(id[0], id[i], id[i + 1]); return self; },
      /* a surface: fn(u, v) -> point, nu x nv cells, smooth normals. o: { cu, cv (closed), e(u, v), a(u, v), uk, vk (uv scale), flip, uv(u, v) } */
      grid(fn, nu, nv, o) { o = o || {}; nu = Math.max(1, nu | 0); nv = Math.max(1, nv | 0); const Q = [], w = nv + 1, base = P.length / 3;
        for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) Q.push(fn(i / nu, j / nv));
        const g = (i, j) => { if (o.cu) i = (i + nu) % nu; else i = cl(i, 0, nu); if (o.cv) j = (j + nv) % nv; else j = cl(j, 0, nv); return Q[i * w + j]; };
        for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { let n = V.cross(V.sub(g(i + 1, j), g(i - 1, j)), V.sub(g(i, j + 1), g(i, j - 1))); if (V.len(n) < 1e-9) { const i2 = i === 0 ? 1 : i === nu ? nu - 1 : i; n = V.cross(V.sub(g(i2 + 1, j), g(i2 - 1, j)), V.sub(g(i2, j + 1), g(i2, j - 1))); } n = V.nrm(n); if (o.flip) n = V.mul(n, -1);
          const u = i / nu, v = j / nv, uv = o.uv ? o.uv(u, v) : [u * (o.uk || 1), v * (o.vk || 1)]; vert(Q[i * w + j], n, uv[0], uv[1], o.e ? o.e(u, v) : 0, o.a ? o.a(u, v) : u); }
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * w + j, b = a + w; if (o.flip) I.push(a, a + 1, b + 1, a, b + 1, b); else I.push(a, b, b + 1, a, b + 1, a + 1); }
        return self; },
      /* a tube along points: r a number, [r0, r1] or fn(t, angle) ; o: { seg, cap: 'round' | 'flat' | 0, squash, uk } uv = (along in units, round 0..1) */
      tube(pts, r, o) { o = o || {}; const n = pts.length - 1, seg = o.seg || self.n(10, 5), R = typeof r === 'function' ? r : Array.isArray(r) ? t => lerp(r[0], r[1], t) : () => r, L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + V.len(V.sub(pts[i], pts[i - 1]))); const TT = L[n] || 1;
        const tan = i => V.nrm(V.sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)])); const F = []; let t0 = tan(0), nx = Math.abs(t0[2]) < 0.9 ? V.nrm(V.cross([0, 0, 1], t0)) : [1, 0, 0]; nx = V.nrm(V.sub(nx, V.mul(t0, V.dot(nx, t0))));
        for (let i = 0; i <= n; i++) { const t = tan(i); nx = V.nrm(V.sub(nx, V.mul(t, V.dot(nx, t)))); F.push([nx, V.cross(t, nx), t]); }
        const sq = o.squash || 1, uk = o.uk || 1, at = (i, a, rr, k) => { const f = F[i], p = pts[i]; return V.add(V.add(p, V.mul(f[0], Math.cos(a) * rr)), V.add(V.mul(f[1], Math.sin(a) * rr * sq), V.mul(f[2], k || 0))); };
        const ca0 = o.cap === undefined ? 'round' : o.cap, rows = []; if (ca0 === 'round') { const r0 = R(0, 0); for (const u of [0, 0.5]) rows.push([0, Math.sin(u * PI / 2) || 0.001, -Math.cos(u * PI / 2) * r0 * 0.8, 0]); } else if (ca0) rows.push([0, 0.001, 0, 0]);
        for (let i = 0; i <= n; i++) rows.push([i, 1, 0, L[i] / TT]); if (ca0 === 'round') { const r1 = R(1, 0); for (const u of [0.5, 0]) rows.push([n, Math.sin(u * PI / 2) || 0.001, Math.cos(u * PI / 2) * r1 * 0.8, 1]); } else if (ca0) rows.push([n, 0.001, 0, 1]);
        return self.grid((u, v) => { const w = rows[Math.round(u * (rows.length - 1))], a = v * TAU; return at(w[0], a, R(w[3], a) * w[1], w[2]); }, rows.length - 1, seg, { cv: true, flip: true, uv: (u, v) => [rows[Math.round(u * (rows.length - 1))][3] * TT * uk, v], a: u => rows[Math.round(u * (rows.length - 1))][3], e: o.e }); },
      /* a root: from p (a point ON the bark), heading rz, length l, thickness r at the trunk. It leaves the trunk as a tall fin (h its height there), snakes, thins to nothing and dives under the soil; forks: side roots */
      root(p, rz, l, r, o) { o = o || {}; const rn = rnd(o.seed || 1), n = self.n(18, 8), h = o.h == null ? r * 1.6 : o.h, wig = o.wig == null ? 0.16 : o.wig, f1 = rn.r(3, 5), f2 = rn.r(0, 6), at = t => { const s = wig * l * Math.sin(t * f1 + f2) * t * (1 - t * 0.35) - wig * l * Math.sin(f2) * t * 0.2, z = h * Math.pow(1 - t, 2.6) + r * 0.32 * (1 - t) - r * 0.9 * sst(0.55, 1, t) * (1 - t * 0.5) - r * 0.25 * t; return [p[0] + Math.cos(rz) * l * t - Math.sin(rz) * s, p[1] + Math.sin(rz) * l * t + Math.cos(rz) * s, p[2] + z]; }, P0 = [], top = at(0), inn = o.into == null ? r * 1.7 : o.into; for (const k of [1, 0.45]) P0.push([top[0] - Math.cos(rz) * inn * k, top[1] - Math.sin(rz) * inn * k, top[2] + h * 0.30 * k]); for (let i = 0; i <= n; i++) P0.push(at(i / n)); const R = t => r * (Math.pow(1 - t, 0.85) * 0.92 + 0.02) * (1 + 0.45 * Math.pow(1 - t, 7));   /* (its top is buried a good way inside the trunk, and flares into it) */
        self.tube(P0, (t, a) => R(t) * (1 + 0.35 * (1 - t) * Math.cos(a * 2) * (h > r ? -1 : 0) + 0.06 * Math.sin(a * 3 + t * 20)), { seg: o.seg || self.n(10, 6), cap: 'round' }); const k = o.forks == null ? 1 : o.forks; for (let i = 0; i < k; i++) { const t = rn.r(0.35, 0.65), b = at(t); self.root([b[0], b[1], b[2] - r * 0.1], rz + (rn() < 0.5 ? -1 : 1) * rn.r(0.45, 0.9), l * (1 - t) * rn.r(0.7, 1), R(t) * 0.72, { seed: (o.seed || 1) * 7 + i, h: 0, forks: 0, wig, into: R(t) * 0.8 }); } return self; },
      /* turned about z: profile [[r, z], ...] from the bottom up; o: { seg, a0, a1, wob(a, t) -> factor of r } */
      lathe(pr, o) { o = o || {}; const seg = o.seg || self.n(16, 6), a0 = o.a0 || 0, a1 = o.a1 == null ? TAU : o.a1, n = pr.length - 1; return self.grid((u, v) => { const k = u * n, i = Math.min(n - 1, Math.floor(k)), t = k - i, r = lerp(pr[i][0], pr[i + 1][0], t), z = lerp(pr[i][1], pr[i + 1][1], t), a = lerp(a0, a1, v), w = o.wob ? o.wob(a, u) : 1; return [Math.cos(a) * r * w, Math.sin(a) * r * w, z]; }, n * (o.sub || 1), seg, { cv: a1 - a0 > 6.28, flip: true, uv: o.uv, e: o.e, a: u => u }); },
      ell(p, r, o) { o = o || {}; const R = typeof r === 'number' ? [r, r, r] : r, t0 = o.t0 || 0, t1 = o.t1 == null ? PI : o.t1, w = o.wob; return self.grid((u, v) => { const t = lerp(t1, t0, u), a = v * TAU, d = [Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a), Math.cos(t)], k = w ? w(d) : 1; return [p[0] + d[0] * R[0] * k, p[1] + d[1] * R[1] * k, p[2] + d[2] * R[2] * k]; }, o.rings || self.n(8, 4), o.seg || self.n(14, 6), { cv: true, flip: true, a: u => u, uk: 1 }); },
      disc(p, r, o) { o = o || {}; const seg = o.seg || self.n(20, 8), f = o.wob || (() => 1), z = o.z || (() => 0); return self.grid((u, v) => { const a = v * TAU, k = u * r * f(a); return [p[0] + Math.cos(a) * k, p[1] + Math.sin(a) * k * (o.sy || 1), p[2] + z(u, a)]; }, o.rings || 2, seg, { cv: true, e: u => u, uv: (u, v) => [Math.cos(v * TAU) * u * r, Math.sin(v * TAU) * u * r] }); },
      /* a box with bevelled edges (centre p, half sizes h) */
      box(p, h, bev) { const b = Math.min(bev == null ? 0.12 * Math.min(h[0], h[1], h[2]) : bev, h[0], h[1], h[2]); for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3, mk = (a, c, k) => { const o = [0, 0, 0]; o[ax] = s * k; o[u] = a; o[v] = c; return V.add(p, o); }, U0 = h[u] - b, V0 = h[v] - b, K = h[ax], n = [0, 0, 0]; n[ax] = s;
          const F = [mk(-U0, -V0, K), mk(U0, -V0, K), mk(U0, V0, K), mk(-U0, V0, K)]; if (s < 0) F.reverse(); self.quad(F[0], F[1], F[2], F[3], n, [-U0, -V0, U0, V0]); if (b > 0) for (const t of [-1, 1]) { const m = [0, 0, 0]; m[ax] = s; m[u] = t; const G = [mk(t * U0, -V0, K), mk(t * h[u], -V0, K - b), mk(t * h[u], V0, K - b), mk(t * U0, V0, K)]; if (s * t < 0) G.reverse(); self.quad(G[0], G[1], G[2], G[3], V.nrm(m), [0, -V0, b, V0]); } } return self; },
      /* an upright n-sided column (basalt, a post): bottom z0, top z1, radius r (function of the side allowed), bevelled lip */
      prism(p, r, z0, z1, sides, o) { o = o || {}; const n = sides || 6, R = typeof r === 'function' ? r : () => r, a0 = o.a0 || 0, bv = o.bev == null ? 0.06 : o.bev, tp0 = o.taper || 0, tl = o.tilt || [0, 0], pt = (i, k, z) => { const a = a0 + i / n * TAU, rr = R(((i % n) + n) % n) * k; return [p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr, z + (z === z0 ? 0 : tl[0] * Math.cos(a) * rr + tl[1] * Math.sin(a) * rr)]; };
        for (let i = 0; i < n; i++) { const w = V.len(V.sub(pt(i + 1, 1, z0), pt(i, 1, z0))); self.quad(pt(i, 1 + tp0, z0), pt(i + 1, 1 + tp0, z0), pt(i + 1, 1, z1 - bv), pt(i, 1, z1 - bv), null, [i, z0, i + w, z1]); if (bv) self.quad(pt(i, 1, z1 - bv), pt(i + 1, 1, z1 - bv), pt(i + 1, 1 - bv * 1.4 / R(0), z1), pt(i, 1 - bv * 1.4 / R(0), z1), null, [i, 0, i + w, bv]); }
        const top = []; for (let i = 0; i < n; i++) top.push(pt(i, bv ? 1 - bv * 1.4 / R(0) : 1, z1)); return self.face(top, null, 1); },
      /* a stone: an icosphere pushed by noise and cut by planes. r [x, y, z]; o: { cuts, rough, flat (faceted), sub } */
      rock(p, r, seed, o) { o = o || {}; const R = typeof r === 'number' ? [r, r, r * 0.75] : r, rn = rnd(seed + 11), cuts = []; for (let i = 0; i < (o.cuts == null ? 9 : o.cuts); i++) cuts.push([V.nrm([rn.s(1), rn.s(1), rn.s(0.8) + 0.15]), rn.r(0.62, 0.92)]); const lv = o.sub == null ? (q > 0.8 ? 3 : 2) : o.sub, G = (1 + Math.sqrt(5)) / 2;
        let vs = [[-1, G, 0], [1, G, 0], [-1, -G, 0], [1, -G, 0], [0, -1, G], [0, 1, G], [0, -1, -G], [0, 1, -G], [G, 0, -1], [G, 0, 1], [-G, 0, -1], [-G, 0, 1]].map(V.nrm), fs = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
        for (let l = 0; l < lv; l++) { const mm = new Map(), mid = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; let i = mm.get(k); if (i == null) { i = vs.length; vs.push(V.nrm(V.lerp(vs[a], vs[b], 0.5))); mm.set(k, i); } return i; }, nf = []; for (const [a, b, c] of fs) { const x = mid(a, b), y = mid(b, c), z = mid(c, a); nf.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]); } fs = nf; }
        const ro = o.rough == null ? 0.16 : o.rough, W = vs.map(d => { let k = 1 + (n3(d[0] * 1.7 + seed, d[1] * 1.7 + 7, d[2] * 1.7) - 0.5) * ro * 2.4 + (n3(d[0] * 5 + seed, d[1] * 5, d[2] * 5 + 3) - 0.5) * ro * 0.7; for (const [n, h] of cuts) { const t = V.dot(d, n); if (t * k > h) k = lerp(k, h / t, 0.86); } const z = d[2] * k * R[2]; return [p[0] + d[0] * k * R[0], p[1] + d[1] * k * R[1], p[2] + (o.sit && z < 0 ? z * 0.35 : z)]; });
        const n = W.map(() => [0, 0, 0]), fN = fs.map(([a, b, c]) => { const m = V.cross(V.sub(W[b], W[a]), V.sub(W[c], W[a])); for (const i of [a, b, c]) for (let k = 0; k < 3; k++) n[i][k] += m[k]; return V.nrm(m); });
        if (o.flat) fs.forEach(([a, b, c], i) => { I.push(...[a, b, c].map(j => vert(W[j], fN[i], W[j][0] + W[j][1] * 0.6, W[j][2], 0, cl((W[j][2] - p[2]) / R[2] * 0.5 + 0.5, 0, 1)))); }); else { const id = W.map((w, i) => vert(w, V.nrm(n[i]), w[0] + w[1] * 0.6, w[2], 0, cl((w[2] - p[2]) / R[2] * 0.5 + 0.5, 0, 1))); for (const [a, b, c] of fs) I.push(id[a], id[b], id[c]); } return self; },
      /* a leaf: from p, heading rz (in plan), rising at `up` (radians), length l, half width w. o: { curl (it bends down along its length, radians), fold (V across, 0..1), cup, hw(u) -> 0..1, wave, tip, roll, nu, nv }.
         edge = |across|, along = u, uv = (along, across -1..1): the leaf materials draw their veins from these */
      leaf(p, rz, up, l, w, o) { o = o || {}; const hw = o.hw || (u => Math.pow(Math.sin(PI * Math.pow(cl(u, 0.0001, 0.9999), 0.72)), 0.8)), nu = o.nu || self.n(9, 4), nv = o.nv || self.n(4, 2), curl = o.curl == null ? 0.9 : o.curl, C0 = [0, 0], cr = Math.cos(rz), sr = Math.sin(rz), LN = []; let x = C0[0], z = C0[1]; const K = 24; for (let i = 0; i <= K; i++) { LN.push([x, z, up - curl * i / K]); const a = up - curl * (i + 0.5) / K; x += Math.cos(a) * l / K; z += Math.sin(a) * l / K; }
        const ro = o.roll || 0; return self.grid((u, v) => { const k = u * K, i = Math.min(K - 1, Math.floor(k)), t = k - i, A = LN[i], B2 = LN[i + 1], cx = lerp(A[0], B2[0], t), cz = lerp(A[1], B2[1], t), a = lerp(A[2], B2[2], t), s = v * 2 - 1, h = w * hw(u); let across = s * h, lift = (o.fold == null ? 0.35 : o.fold) * Math.abs(s) * h - (o.cup || 0) * s * s * h + (o.wave || 0) * Math.sin(u * (o.wn || 14) + (s < 0 ? 1 : 0)) * Math.abs(s) * h; const cr2 = Math.cos(ro), sr2 = Math.sin(ro); [across, lift] = [across * cr2 - lift * sr2, across * sr2 + lift * cr2]; const px = cx - Math.sin(a) * lift, pz = cz + Math.cos(a) * lift; return [p[0] + px * cr - across * sr, p[1] + px * sr + across * cr, p[2] + pz]; }, nu, nv, { e: (u, v) => Math.abs(v * 2 - 1), a: u => u, uv: (u, v) => [u, v * 2 - 1] }); },
      blade(p, rz, l, w, o) { o = o || {}; return self.leaf(p, rz, o.up == null ? 1.25 : o.up, l, w, Object.assign({ curl: 0.9, fold: 0.5, nv: 2, nu: self.n(5, 3), hw: u => (1 - u * u) * (0.55 + 0.45 * Math.min(1, u * 5)) }, o)); },
      petal(p, rz, up, l, w, o) { o = o || {}; return self.leaf(p, rz, up, l, w, Object.assign({ curl: 0.5, fold: 0, cup: -0.3, hw: u => Math.pow(Math.sin(PI * (0.06 + 0.9 * u)), 0.55) }, o)); },
      /* a fern frond: a stem of length l with n pairs of leaflets. o: { curl, up, w (leaflet length of the widest), n, lm, sm: leaf and stem ids } */
      frond(p, rz, l, o) { o = o || {}; const up = o.up == null ? 0.95 : o.up, curl = o.curl == null ? 1.35 : o.curl, n = o.n || self.n(13, 6), w = o.w || l * 0.3, K = n + 2, cr = Math.cos(rz), sr = Math.sin(rz), pts = [], an = []; let x = 0, z = 0; for (let i = 0; i <= K; i++) { const a = up - curl * Math.pow(i / K, 1.3); pts.push([p[0] + x * cr, p[1] + x * sr, p[2] + z]); an.push(a); x += Math.cos(a) * l / K; z += Math.sin(a) * l / K; }
        const m0 = cm; if (o.sm != null) cm = o.sm; self.tube(pts, [l * 0.014, l * 0.004], { seg: 4, cap: 0 }); cm = o.lm != null ? o.lm : m0; for (let i = 1; i <= K; i++) { const t = i / K, h = w * Math.pow(Math.sin(PI * Math.min(1, 0.12 + t * 0.9)), 0.75); if (h < l * 0.02) continue; for (const sd of [-1, 1]) self.leaf(pts[i], rz + sd * (1.25 - 0.45 * t), an[i] * 0.45 + 0.12, h, l / K * 0.62, { curl: 0.7, fold: 0.15, nu: self.n(4, 2), nv: 2, hw: u => Math.pow(1 - u, 0.6) * Math.min(1, 0.35 + u * 4) }); } cm = m0; return self; },
      /* a spiral or scallop shell of radius r at p */
      shell(p, r, rz, kind) { if (kind === 1) return self.at(p[0], p[1], p[2], { rz }, () => { const n = 2.6; self.grid((u, v) => { const a = u * n * TAU, g = Math.pow(2.05, u * n - n), R = r * g, b = v * TAU, cx = R * 0.62; return [Math.cos(a) * (cx + Math.cos(b) * R * 0.42), Math.sin(a) * (cx + Math.cos(b) * R * 0.42), r * 0.72 * (1 - g) + Math.sin(b) * R * 0.42 + r * 0.42 * g]; }, self.n(34, 16), self.n(8, 5), { cv: true, flip: false, a: u => u }); });
        return self.at(p[0], p[1], p[2], { rz }, () => { self.grid((u, v) => { const a = (v - 0.5) * 2.5, k = u * r * (1 + 0.04 * Math.cos(v * TAU * 9)); return [Math.cos(a) * k, Math.sin(a) * k, r * 0.42 * Math.sin(u * PI * 0.62) * Math.cos(a * 0.75) + 0.05 * r * Math.cos(v * TAU * 9) * u]; }, self.n(6, 3), self.n(26, 12), { flip: false, e: u => u, uv: (u, v) => [u, v * 9] }); }); },
      star(p, r, o) { o = o || {}; const n = o.n || 5; return self.grid((u, v) => { const a = v * TAU, k = Math.pow(Math.abs(Math.cos(a * n / 2)), 1.6), R = r * lerp(0.36, 1, k) * u; return [p[0] + Math.cos(a) * R, p[1] + Math.sin(a) * R, p[2] + r * (o.h || 0.22) * (1 - u * u) * (0.55 + 0.45 * k)]; }, self.n(5, 3), self.n(40, 20), { cv: true, e: u => u, uv: (u, v) => [u, v * n] }); },
      mark: () => P.length / 3,
      /* bend everything made since a mark: fn([x, y, z]) -> [x, y, z] in the FINISHED space (after at()), normals made again from the triangles */
      warp(from, fn) { const n = P.length / 3, A = new Map(), key = i => Math.round(P[i * 3] * 5e3) + ',' + Math.round(P[i * 3 + 1] * 5e3) + ',' + Math.round(P[i * 3 + 2] * 5e3), was = []; for (let i = from; i < n; i++) was[i] = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]; const e = 1e-3;
        for (let i = from; i < n; i++) { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], nn = was[i], a = V.nrm(Math.abs(nn[2]) < 0.9 ? V.cross(nn, [0, 0, 1]) : V.cross(nn, [1, 0, 0])), b = V.cross(nn, a), p0 = fn(p), pa = fn(V.add(p, V.mul(a, e))), pb = fn(V.add(p, V.mul(b, e))), m = V.nrm(V.cross(V.sub(pa, p0), V.sub(pb, p0))); P[i * 3] = p0[0]; P[i * 3 + 1] = p0[1]; P[i * 3 + 2] = p0[2]; if (m[0] || m[1] || m[2]) { N[i * 3] = m[0]; N[i * 3 + 1] = m[1]; N[i * 3 + 2] = m[2]; } } return self; },
      add(g, x, y, z, o) { o = o || {}; const r = g.raw; if (!r) throw new Error('AF_ART.add: a mesh whose source was let go'); const b = P.length / 3; self.at(x || 0, y || 0, z || 0, o, () => { for (let i = 0; i < r.M.length; i++) { const p = tp([r.P[i * 3], r.P[i * 3 + 1], r.P[i * 3 + 2]]), n = tn([r.N[i * 3], r.N[i * 3 + 1], r.N[i * 3 + 2]]); P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); } }); for (const [d, s] of [[U, r.U], [C, r.C], [M, r.M], [X, r.X], [BB, r.BB]]) for (let i = 0; i < s.length; i++) d.push(s[i]); if (o.c) { const c = hx(o.c); for (let i = b; i < P.length / 3; i++) for (let k = 0; k < 3; k++) C[i * 4 + k] = c[k]; } for (let i = 0; i < r.I.length; i++) I.push(r.I[i] + b); return self; },
      get tris() { return I.length / 3; },
      done() { const n = P.length / 3, ab = new ArrayBuffer(n * STRIDE), F = new Float32Array(ab), B1 = new Uint8Array(ab), I1 = new Int8Array(ab), u8 = v => cl(Math.round(v * 255), 0, 255), bones = new Map(); let own = 0;
        const bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; let skin = false;
        for (let i = 0; i < n; i++) { const f = i * 10, b = i * STRIDE; for (let k = 0; k < 3; k++) { const v = P[i * 3 + k]; if (!isFinite(v)) throw new Error('AF_ART mesh: a vertex is not a number'); F[f + k] = v; if (v < bb[k]) bb[k] = v; if (v > bb[k + 3]) bb[k + 3] = v; I1[b + 12 + k] = Math.round(cl(N[i * 3 + k], -1, 1) * 127); } F[f + 4] = U[i * 2]; F[f + 5] = U[i * 2 + 1]; for (let k = 0; k < 4; k++) { B1[b + 24 + k] = u8(C[i * 4 + k]); B1[b + 32 + k] = u8(X[i * 4 + k]); } F[f + 7] = M[i]; if (M[i] >= 40) own = Math.max(own, Math.floor(M[i])); B1[b + 36] = BB[i * 4]; B1[b + 37] = BB[i * 4 + 1]; B1[b + 38] = u8(BB[i * 4 + 2]); B1[b + 39] = u8(BB[i * 4 + 3]);
          for (const k of BB[i * 4 + 2] > 0 ? [BB[i * 4], BB[i * 4 + 1]] : [BB[i * 4]]) { if (k) skin = true; let o = bones.get(k); if (!o) bones.set(k, o = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (let j = 0; j < 3; j++) { const v = P[i * 3 + j]; if (v < o[j]) o[j] = v; if (v > o[j + 3]) o[j + 3] = v; } } }
        return { v: ab, i: n > 65535 ? new Uint32Array(I) : new Uint16Array(I), n, tris: I.length / 3, bb: n ? bb : [0, 0, 0, 0, 0, 0], boneBB: bones, skin, own, raw: { P, N, U, C, M, X, BB, I }, gl: null, gen: 0 }; },
    };
    return self;
  }

  /* ======================= GLSL ======================= */
  const VS = own => `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aU; layout(location=3) in vec4 aC; layout(location=4) in float aM; layout(location=5) in vec4 aX; layout(location=6) in vec4 aB;
uniform mat4 uM, uVP; uniform vec4 uBn[${MAX_BONES * 2}]; uniform vec4 uF[2]; uniform vec4 uSw; uniform vec4 uK; /* skin, normal push, time, frame phase */
out vec3 vP, vW, vN; out vec2 vU; out vec4 vC, vX; flat out float vM;
#define uFr uK.w
#define uTm uK.z
vec3 qr(vec4 q, vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
${own.v}
void main(){ vec3 P=aP,N=aN.xyz; int im=int(aM+.004); vC=vec4(pow(aC.rgb,vec3(2.2)),aC.a); vX=aX; vU=aU; vM=aM; vP=aP;
${own.vd}
  if(uK.x>.5){ int a=int(aB.x*255.+.5)*2,b=int(aB.y*255.+.5)*2; float w=aB.z; vec4 qa=uBn[a],ta=uBn[a+1],qb=uBn[b],tb=uBn[b+1]; if(dot(qa,qb)<0.)qb=-qb; P=mix(qr(qa,P*ta.w)+ta.xyz,qr(qb,P*tb.w)+tb.xyz,w); N=qr(normalize(mix(qa,qb,w)),N); }
  vec4 W=uM*vec4(P,1.); vN=normalize(mat3(uM)*N);
  float s=aB.w; if(s>0.){ float a=uSw.x+W.x*1.3+W.y*.9+aP.z*.6; W.xy+=s*uSw.y*vec2(sin(a)+.35*sin(a*2.+1.3+aP.x*3.),.35*cos(a*2.+.4)); W.z-=s*uSw.y*.12*(1.+sin(a)); }
  W.xyz+=vN*uK.y; vW=W.xyz; gl_Position=uVP*vec4(W.xyz,1.); }`;
  const LIB = `
float sat(float x){return clamp(x,0.,1.);} float sm(float a,float b,float x){return smoothstep(a,b,x);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);} float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);} float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return r*1.0667;} float fb(vec3 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*vn(p);p=p.yzx*2.03+vec3(3.1,1.7,5.3);a*=.5;}return r*1.0667;}
float rg(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*(1.-abs(2.*vn(p)-1.));p=mat2(1.6,1.2,-1.2,1.6)*p+1.9;a*=.5;}return r*1.0667;}
vec3 cel(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,k=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h22(i+g)*.86+.07;float d=length(g+o-f);if(d<a){b=a;a=d;k=h21(i+g+.5);}else if(d<b)b=d;}return vec3(a,b,k);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));} vec3 ramp(vec3 a,vec3 b,vec3 c,float t){return t<.5?mix(a,b,t*2.):mix(b,c,t*2.-1.);} vec3 hue(vec3 c,float k){float g=dot(c,vec3(.3,.55,.15));return max(vec3(0.),g+(c-g)*k);}
`;
  const FS_HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec3 vP, vW, vN; in vec2 vU; in vec4 vC, vX; flat in float vM;
layout(location=0) out vec4 oC; layout(location=1) out vec4 oN;
uniform vec4 uF[2], uK, uTint; uniform vec3 uV, uL, uFill; uniform vec3 uKey, uSky, uGnd, uRim, uShade; uniform vec4 uPx; /* px a unit, blend, shadow on, sky samples on */
uniform vec4 uSC; uniform mat3 uSB[5]; uniform sampler2DShadow uSh; uniform vec4 uD; uniform vec4 uExtra; /* wet, haze, -, noInk */ uniform vec4 uGl, uGp; /* light on the ground: colour, strength; x, y, 1 / radius */
#define uFr uK.w
struct S{vec3 p,w,n;vec2 q;vec4 c,x,f0,f1;vec3 v;float px,t,id,fc; vec3 a,em;float ro,me,tr,oc,al,ri,sh;};
`;
  const FS_LIB2 = `
vec3 bmp(S s,float h){vec3 dx=dFdx(s.w),dy=dFdy(s.w);vec3 r1=cross(dy,s.n),r2=cross(s.n,dx);float d=dot(dx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*s.n-g);}
vec3 flat_(S s){vec3 f=cross(dFdx(s.w),dFdy(s.w));float l=length(f);f=l>1e-9?f/l:s.n;return dot(f,s.v)<0.?-f:f;}
float fine(S s,float f){return smoothstep(2.2,5.,s.px/max(f,.001));}
float shT(int i,vec3 p,float bias,float wide){ vec3 q=uSB[i]*(p-uSC.xyz)*uSC.w; vec2 o=i==0?vec2(0.):vec2(i==1||i==3?.5:.75,i<3?0.:.5); vec2 k=i==0?vec2(.5,1.):vec2(.25,.5); float z=.5-q.z*.5-bias; if(abs(q.x)>.985||abs(q.y)>.985)return 1.; vec2 u=o+(q.xy*.5+.5)*k; float r=0.;
  if(i==0){ float ra=h21(gl_FragCoord.xy)*6.283; vec2 c=vec2(cos(ra),sin(ra)); for(int j=0;j<8;j++){float a=float(j)*2.399,l=sqrt((float(j)+.5)/8.)*wide;vec2 e=vec2(cos(a),sin(a))*l;e=vec2(e.x*c.x-e.y*c.y,e.x*c.y+e.y*c.x);r+=texture(uSh,vec3(clamp(u+e*k,o+.001,o+k-.001),z));}return r/8.; }
  float w=wide; r=texture(uSh,vec3(clamp(u+vec2(w,w*.4)*k,o+.002,o+k-.002),z))+texture(uSh,vec3(clamp(u+vec2(-w*.4,w)*k,o+.002,o+k-.002),z))+texture(uSh,vec3(clamp(u+vec2(-w,-w*.4)*k,o+.002,o+k-.002),z))+texture(uSh,vec3(clamp(u+vec2(w*.4,-w)*k,o+.002,o+k-.002),z)); return r*.25; }
float skyV(vec3 p,vec3 n){ if(uPx.w<.5)return 1.; float r=0.,t=0.; for(int i=1;i<5;i++){ float w=.25+max(0.,dot(n,vec3(uSB[i][0][2],uSB[i][1][2],uSB[i][2][2]))); r+=w*shT(i,p,.012,.022); t+=w; } return r/t; }
`;
  const FS_MAIN = d => `
void main(){ S s; s.p=vP; s.w=vW; s.n=normalize(vN); s.fc=dot(s.n,uV)<0.?-1.:1.; s.n*=s.fc; s.q=vU; s.c=vC; s.x=vX; s.f0=uF[0]; s.f1=uF[1]; s.v=uV; s.px=uPx.x; s.t=uK.z; s.id=vM+.004; int im=int(s.id);
  s.a=vC.rgb; s.em=vec3(0.); s.ro=.75; s.me=0.; s.tr=0.; s.oc=1.; s.al=1.; s.ri=1.; s.sh=0.; vec3 gn=s.n;
${d}
  if(s.al<.02||(uPx.y>.5&&s.fc<0.&&fract(uPx.y)<.1))discard; s.a*=uTint.rgb; vec3 n=normalize(s.n); float off=.02/uSC.w*.35;
  float ndl=dot(n,uL),sd=uPx.z>.5?shT(0,s.w+gn*off,.004,.011):1.,ao=skyV(s.w+gn*off*1.6,gn)*mix(.35,1.,s.x.w)*s.oc;
  /* the painted ramp: a broad lit side, a soft turn, a shade that keeps its colour */
  float lit=sm(-.18,.62,ndl)*mix(.0,1.,sd),wr=sat(ndl*.5+.5);
  vec3 h=normalize(uL+uV); float nh=sat(dot(n,h)),nv=sat(dot(n,uV)),fr=pow(1.-nv,4.); float r2=max(.03,s.ro*s.ro),sp=min(6.,.25/(r2*r2)*pow(nh,2./(r2*r2)-1.9)); sp=min(sp,4.)*(1.-.55*s.ro);
  vec3 F0=mix(vec3(.045),s.a,s.me),amb=mix(uGnd,uSky,sat(n.z*.5+.5)),dif=s.a*(1.-s.me);
  float fl=sat(dot(n,uFill)*.6+.4);
  vec3 c=dif*(uKey*lit*1.02+amb*mix(.24,1.,ao)+uKey*.13*fl*mix(.4,1.,ao));
  c+=dif*uShade*(1.-lit)*.35*mix(.3,1.,ao);
  c+=s.tr*s.a*uKey*vec3(.92,.96,.55)*(sat(-ndl)*.75+.24*pow(sat(dot(-uV,uL)*.5+.5),2.)+.18*(1.-abs(ndl)))*mix(.3,1.,sd)*mix(.5,1.,ao);
  c+=F0*uKey*sp*sd*sm(-.05,.2,ndl)*(1.+uExtra.x); 
  vec3 rf=reflect(-uV,n); vec3 env=mix(uGnd*1.1,uSky*1.5,sm(-.25,.5,rf.z))+uKey*.9*sm(.72,.97,dot(rf,uL)); c+=env*mix(F0*(1.-s.ro*.75),vec3(1.)*(1.-s.ro),fr)*mix(.35,1.,ao)*(s.me>.01?1.:.6);
  c+=uRim*s.ri*pow(1.-nv,2.6)*sm(-.1,.7,dot(n,normalize(vec3(.35,-.72,.62))))*mix(.35,1.,ao)*(.35+dif*1.6);
  c+=s.sh*s.a*(uSky+uKey*.4*lit)*pow(1.-nv,2.)*1.4;
  c+=s.em; c=mix(c,uSky*.9,uExtra.y); c=max(c,0.); c=c*(1.+c*.12)/(1.+c*.42); /* tone */ c=pow(c,vec3(1./2.2));
  oC=vec4(c,1.)*s.al*uTint.a; if(uPx.y>1.5)oC.a=0.; float z=clamp(.5-dot(s.w,uV)*uD.x+uD.y,0.002,.998); oN=vec4(n.x*.5+.5,n.z*.5+.5,floor(z*255.)/255.,fract(z*255.)); if(uExtra.w>.5||uPx.y>.5)oN=vec4(0.); }`;   /* (a laid-over item leaves the ink's buffer as it was, also where the driver writes it in spite of drawBuffers) */
  const FS_CATCH = `
void main(){ vec3 p=vW; float a=1.-shT(0,p,.002,.028),b=0.; for(int i=1;i<5;i++)b+=1.-shT(i,p,.004,.05); b=sm(.30,.95,b*.25); if(uPx.w<.5)b=a*.5; /* (open sky is only gone where several of its directions agree: one alone would print a ghost of the thing on the ground) */ vec2 e=abs(vU*2.-1.); float f=(1.-sm(.8,1.,max(e.x,e.y))); float k=(a*.36+b*.46)*f*uTint.a; k=min(k,.72); oC=vec4(uShade*.10,1.)*k; float g=max(0.,1.-length((p.xy-uGp.xy)*uGp.z)); g=g*g*(.55+.45*g)*uGl.w*f; oC=vec4(uGl.rgb,1.)*g+oC*(1.-g*.8); if(oC.a<.004)discard; oN=vec4(0.); }`;
  const FS_DEPTH = `#version 300 es
precision mediump float; out vec4 o; void main(){o=vec4(1.);}`;
  const VS_Q = `#version 300 es
precision highp float; out vec2 vT; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vT=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
  /* the picture's last pass: the supersampled colour brought down, a thin ink line round the silhouette and along breaks in depth, in the surface's own dark */
  const FS_RES = `#version 300 es
precision highp float; in vec2 vT; out vec4 o; uniform sampler2D uC,uN; uniform vec4 uR; /* scale of the used part x, y; texel x, y */ uniform vec4 uI; /* ink px (in samples), strength, depth k, - */ uniform vec3 uInk;
float dz(vec2 u){vec4 n=texture(uN,u);return n.z<=0.&&n.w<=0.?-1.:n.z+n.w/255.;}
void main(){ vec2 u=vT*uR.xy,t=uR.zw; vec2 m0=t*.5,m1=uR.xy-t*.5; vec4 c=.25*(texture(uC,clamp(u+t*vec2(.5,.5),m0,m1))+texture(uC,clamp(u+t*vec2(-.5,.5),m0,m1))+texture(uC,clamp(u+t*vec2(.5,-.5),m0,m1))+texture(uC,clamp(u-t*.5,m0,m1)));
  if(uI.y>0.){ vec2 nn=(floor(u/t)+.5)*t; float d=dz(nn),out0=0.,in0=0.; vec3 cc=vec3(0.); float cw=0.; for(int i=0;i<8;i++){ float a=float(i)*.7853982; vec2 v=nn+vec2(cos(a),sin(a))*t*uI.x; v=clamp(v,t*.5,uR.xy-t*.5); float e=dz(v); if(d<0.){ if(e>=0.){out0+=1.; vec4 q=texture(uC,v); cc+=q.rgb;cw+=q.a;} } else if(e>=0.&&d-e>uI.z)in0+=1.; }
    if(d<0.){ float k=smoothstep(.5,3.5,out0)*uI.y; vec3 ink=mix(uInk,cc/max(cw,.001)*.22,.55); c=vec4(ink*k,k)+c*(1.-k); } else { float k=smoothstep(.8,4.,in0)*uI.y*.62; c.rgb=mix(c.rgb,c.rgb*.24+uInk*.12*c.a,k); } }
  o=c; }`;

  /* ======================= the core materials 0..39 (anyone may use them; the vertex colour is the base tint) ======================= */
  const MAT = new Map();
  function mat(id, o) { if (!(id >= 0 && id < 290) || (id | 0) !== id || !o || typeof o.g !== 'string') throw new Error('AF_ART.mat ' + id); MAT.set(id, o); if (progs[rangeOf(id)]) S.why = 'material ' + id + ' came after its program was made'; return id; }
  const rangeOf = id => { for (const r of RANGES) if (id >= r[0] && id <= r[1]) return r[2]; return 'core'; };
  const progs = {};
  const core = (id, n, g, v) => mat(id, { n, g, v });
  core(0, 'plain', `s.ro=.8;`);
  core(1, 'bark: ridges along uv.x; .1 mossy on top, .2 smooth fig bark, .3 wet', `float k=fract(s.id);vec2 u=vec2(s.q.x*1.1,s.q.y*9.);float w=fb(vec2(u.x*.8,u.y*.5))*1.8;float r=rg(vec2(u.x*.7+w*.3,u.y+w));float fi=vn(vec2(s.q.x*4.,s.q.y*52.+w*3.));float big=k>.15&&k<.25?.35:1.;
    float h=(r-.45)*.055*big+(fi-.5)*.010; s.n=bmp(s,h); float cr=sm(.30,.62,r); s.a*=mix(mix(vec3(.30,.25,.27),vec3(1.),cr),vec3(1.),1.-big*.95)*(.80+.4*fi*fine(s,30.))*(.8+.45*fb(s.p*2.3)); s.a=mix(s.a,s.a*vec3(1.35,1.2,.95)+.012,sm(.62,.9,r)*.6); s.oc=mix(.45,1.,cr*big+1.-big); s.ro=.86;
    float li=sm(.62,.74,fb(s.p*3.1+7.))*sm(.4,.7,vn(s.p*17.)); s.a=mix(s.a,vec3(.42,.50,.38),li*.4);
    if(k>.05&&k<.15){float m=sm(.30,.62,s.n.z*.75+fb(s.p*2.7)*.75-.2);float t=vn(s.p*38.)*fine(s,24.);s.a=mix(s.a,ramp(vec3(.018,.055,.030),vec3(.070,.135,.030),vec3(.20,.25,.050),sat(fb(s.p*7.)*1.1+t*.3-.28)),m);s.n=normalize(mix(s.n,bmp(s,fb(s.p*13.)*.03),m));s.sh=m*.4;s.ro=mix(s.ro,.95,m);s.oc=mix(s.oc,1.,m*.7);} if(k>.25&&k<.35){s.ro=.28+.3*fi;s.a*=.62;}`);
  core(2, 'moss, thick and tufted: cool dark hollows, warm tips', `float a=fb(s.p*5.5),t=vn(s.p*34.),b=fb(s.p*1.7+4.);float h=a*.05+t*.012*fine(s,20.);s.n=bmp(s,h);float k=sat(a*1.3+t*.3-.42);s.a*=mix(ramp(vec3(.13,.27,.27),vec3(.55,.62,.5),vec3(1.15,1.0,.58),k),vec3(.75,.72,.6),.25*b);s.oc=.45+.55*sm(.25,.62,a);s.sh=.45;s.ro=.96;s.tr=.08;`);
  core(3, 'leaf: midrib and side veins from uv; .1 waxy tropical with dew, .2 thin and young, .3 dry, .4 no veins', `float k=fract(s.id),u=s.q.x,v=abs(s.q.y);float e=s.x.x;bool wx=k>.05&&k<.15;float n=wx?7.:9.;float sv=u*n-v*1.6,vv=fract(sv);float on=k>.35&&k<.45?0.:fine(s,n*1.2);float vein=(1.-sm(.03,.13,min(vv,1.-vv)))*sm(.02,.1,v)*(1.-sm(.86,1.,v))*on;float rib=1.-sm(.02,.085,v*(.6+u*1.1));
    float puff=sin(vv*3.1416),cell=fb(s.p*7.+3.);
    vec3 c=s.a*ramp(vec3(.13,.27,.30),vec3(.40,.50,.40),vec3(.84,.82,.52),sat(cell*.55+puff*.26*on+.30*u+.12*(1.-on)));   /* cool and dark at the foot and by the veins, warmer on the crowns between them */
    c=mix(c,s.a*vec3(1.55,1.35,.72)+vec3(.02,.03,.005),max(rib*.62*step(.01,on+.01),vein*.42));   /* pale veins */
    c=mix(c,s.a*vec3(1.75,1.35,.52)+.012,sm(.80,.97,e)*.55+sm(.86,1.,u)*.3);   /* the warm lit edge */
    if(s.fc<0.){c=c*vec3(.42,.52,.50)+s.a*vec3(.05,.10,.08);}   /* the underside, darker and cooler */
    s.a=c;s.n=bmp(s,(puff*.016*on-rib*.022)*(1.-.7*e));s.oc=mix(.62,1.,sm(0.,.30,u))*(1.-.30*vein);s.tr=k>.15&&k<.25?.62:.30;s.ro=wx?.27:.5;
    if(wx){vec2 g=vec2(u*7.,s.q.y*3.5);vec2 gi=floor(g),gf=fract(g)-.5,o=(h22(gi)-.5)*.5;float d=length((gf-o)*vec2(1.,.8)),on2=step(.80,h21(gi+7.))*fine(s,5.)*(1.-sm(.8,.95,v));float dr=(1.-sm(.10,.15,d))*on2;s.a=mix(s.a,s.a*1.5+vec3(.02,.05,.05),dr);s.ro=mix(s.ro,.05,dr);s.em+=vec3(.55,.75,.7)*(1.-sm(.02,.05,length(gf-o+vec2(.04,.05))))*on2;}
    if(k>.25&&k<.35){s.a*=mix(vec3(1.),vec3(1.7,.95,.42),.8*fb(s.p*4.));s.tr=.2;s.ro=.9;}`);
  core(4, 'grass and thin blades: a cool dark foot, a warm tip', `float u=s.x.y,b=vn(s.p*vec3(3.,3.,1.));s.a*=ramp(vec3(.14,.27,.27),vec3(.55,.66,.46),vec3(1.12,.98,.52),sat(u*.95+(b-.5)*.35));if(s.fc<0.)s.a*=.72;s.tr=.34*u;s.ro=.55;s.oc=mix(.4,1.,sm(0.,.55,u));s.ri=.6;`);
  core(5, 'stone; .1 mossy, .2 wet, .3 bleached shelf limestone, .4 lichen', `float k=fract(s.id);vec3 p=s.p;float a=fb(p*2.6),b=fb(p*8.+3.);vec2 cu=abs(s.n.z)>.6?p.xy:vec2(p.x+p.y*.7,p.z);vec3 ce=cel(cu*2.3+fb(cu*3.)*.5);float cr=sm(.015,.09,ce.y-ce.x);float st=sin((p.z+a*.18)*34.)*.5+.5;
    float h=a*.05+b*.018-(1.-cr)*.02;s.n=bmp(s,h);s.a*=(.62+.6*a)*(.86+.28*b)*mix(.45,1.,cr);s.a=mix(s.a,s.a*vec3(1.12,1.04,.90),sm(.4,.7,b));s.a*=1.+(vn(p*46.)-.5)*.22*fine(s,40.);s.oc=mix(.55,1.,cr);s.ro=.85;
    if(k>.25&&k<.35){float h2=vn(p*14.);s.a=mix(s.a,s.a*vec3(1.2,1.15,1.05),st*.35)*(1.-.42*sm(.72,.8,h2)*sm(.3,.5,fb(p*4.)));s.ro=.92;}
    if(k>.05&&k<.15){float m=sm(.35,.62,s.n.z*.7+fb(p*3.3)*.8-.22);s.a=mix(s.a,ramp(vec3(.018,.055,.030),vec3(.070,.135,.030),vec3(.20,.25,.050),sat(fb(p*9.)*1.2-.15)),m);s.sh=m*.35;s.ro=mix(s.ro,.96,m);} if(k>.15&&k<.25){s.a*=.55;s.ro=.24;} if(k>.35){float l=sm(.56,.62,fb(p*3.+9.));s.a=mix(s.a,mix(vec3(.62,.55,.22),vec3(.50,.58,.46),vn(p*3.)),l*.6);}`);
  core(6, 'basalt: dark columns, chipped edges, .1 wet, .2 mossy top', `float k=fract(s.id);float a=fb(s.p*3.),b=vn(s.p*19.);float jn=1.-sm(.0,.05,abs(fract(s.p.z*1.1+floor(s.q.x)*.37)-.5)-.0);s.n=bmp(s,a*.03+b*.006-jn*.015);s.a*=(.6+.65*a)*(.85+.3*b)*(1.-jn*.35);s.a+=vec3(.016,.02,.028)*sm(.5,.9,a);s.ro=.62;if(k>.05&&k<.15){s.ro=.2;s.a*=.7;}
    if(k>.15&&k<.25){float m=sm(.45,.7,s.n.z*.9+fb(s.p*4.)*.6-.25);s.a=mix(s.a,ramp(vec3(.018,.055,.030),vec3(.070,.135,.030),vec3(.19,.24,.050),sat(fb(s.p*9.)*1.2-.15)),m);s.sh=m*.35;s.ro=mix(s.ro,.95,m);}`);
  core(7, 'crystal: every facet its own tone, a dark heart, bright edges, light from within; f0.x glow, free byte = frost', `vec3 fn=flat_(s);s.n=normalize(mix(s.n,fn,.92));float fc=h31(floor(fn*3.7+vec3(9.,5.,2.)));float nv=sat(dot(fn,s.v)),z=s.x.y;
    float in1=vn(s.p*3.2+s.v*1.2),in2=rg(s.p.xy*3.+s.p.z*2.3+s.v.xy*2.);float heart=sm(.15,.95,nv)*(1.-.55*z);vec3 deep=s.a*s.a*vec3(.20,.24,.42),mid=s.a*vec3(.42,.5,.62),hi=mix(s.a,vec3(1.),.45);
    vec3 c=mix(mid,deep,heart*.85);c*=.55+.95*fc;c=mix(c,hi*.75,sm(.72,.92,in2)*.35);float ed=1.-sm(.0,.10,abs(fract(s.q.y*6.)-.0)*step(fract(s.q.y*6.),.5)+abs(1.-fract(s.q.y*6.))*step(.5,fract(s.q.y*6.)));c=mix(c,hi,ed*.55*fine(s,6.));
    s.a=mix(c,vec3(.75,.85,.88),s.x.z*.5*vn(s.p*20.));s.ro=mix(.07,.5,s.x.z);s.em=s.c.rgb*(.05+.30*pow(1.-nv,2.)+.26*sm(.5,1.,in1)*(1.-heart)+s.f0.x*(.25+.9*in1*(1.-.6*heart)))*(.6+.8*fc);s.tr=.35;s.ri=1.5;`);
  core(8, 'cut wood: rings on uv; .1 weathered plank grain along uv.x', `float k=fract(s.id);if(k<.05){float r=length(s.q);float g=sin((r+vn(s.q*3.)*.06)*90.)*.5+.5;s.a*=mix(.72,1.08,g*fine(s,14.)+.5*(1.-fine(s,14.)))*(1.-.35*sm(.8,1.,s.x.x));s.ro=.85;}else{float w=fb(vec2(s.q.x*.8,s.q.y*4.));float g=vn(vec2(s.q.x*1.4+w,s.q.y*30.+w*5.)),f=vn(vec2(s.q.x*5.,s.q.y*110.));float ck=sm(.66,.74,rg(vec2(s.q.x*.5,s.q.y*13.+w*2.)));s.n=bmp(s,g*.012-ck*.012);s.a*=(.68+.5*g)*(.88+.24*f*fine(s,60.))*(1.-.5*ck);s.a=mix(s.a,vec3(dot(s.a,vec3(.33)))*vec3(1.05,1.03,1.),.25);s.ro=.82;}`);
  core(9, 'rope and twisted fibre round uv', `float a=fract(s.q.x*7.+s.q.y*2.);float h=sin(a*3.1416);s.n=bmp(s,h*.03);s.a*=.55+.6*h;s.a*=.9+.25*vn(vec2(s.q.x*60.,s.q.y*20.));s.oc=.5+.5*h;s.ro=.95;`);
  core(10, 'shell and nacre: ribs on uv.y, a pearl sheen; .1 plain pearl', `float nv=dot(s.n,s.v);if(fract(s.id)<.05){float r=abs(fract(s.q.y)-.5)*2.;s.a*=mix(.72,1.08,sm(.1,.7,1.-r))*(.9+.2*sin(s.x.y*26.+vn(s.p*6.)*4.));}vec3 p=.5+.5*cos(6.283*(nv*1.3+vn(s.p*3.)*.5+vec3(0.,.33,.62)));s.a=mix(s.a,s.a*(.75+.55*p),.45);s.ro=.22;s.ri=1.3;`);
  core(11, 'petal: thin, veined, light through it; free byte = how pale the edge', `float u=s.q.x,v=s.q.y;float ve=sin(v*(16.+u*6.)+vn(s.p*7.)*1.2)*.5+.5;s.a*=mix(.82,1.08,ve*fine(s,9.)+.5*(1.-fine(s,9.)));s.a=mix(s.a*mix(vec3(.62,.5,.58),vec3(1.),sm(0.,.4,u)),s.a*.6+.4,sm(.7,1.,s.x.x)*s.x.z);s.tr=.75;s.ro=.5;s.sh=.5;`);
  core(12, 'fungus cap: spotted, a dark crown to a lit lip, gills under; f0.x glow, .1 bracket rings', `float k=fract(s.id),u=s.x.y;if(k>.05&&k<.15){s.a*=ramp(vec3(.30,.20,.18),vec3(.8,.72,.62),vec3(1.45,1.25,1.0),sat(sin(u*26.+vn(s.p*5.)*2.)*.38+.5))*(.8+.35*fb(s.p*9.));s.ro=.6;s.sh=.4;s.em=s.c.rgb*s.f0.x*sm(.8,1.,u);}
    else if(k>.35){s.a*=ramp(vec3(.42,.42,.46),vec3(.85),vec3(1.05),u);s.a*=.85+.25*vn(vec2(s.q.y*40.,u*3.));s.ro=.6;s.tr=.4;s.em=s.c.rgb*s.f0.x*.25*u;}
    else{float cr=fb(s.p*4.),up=sm(-.05,.15,s.n.z);vec3 b=s.a;vec3 c=ramp(b*vec3(1.35,1.3,1.2),b*vec3(.62,.66,.74),b*b*vec3(.42,.46,.72),sat(u*1.05+(cr-.5)*.5));vec3 q=cel(s.p.xy*8.+s.p.z*3.);float d=1.-sm(.14,.24,q.x*(1.+.6*q.z));c=mix(c,mix(b,vec3(1.),.6),d*up*.75);
      float gl=sin(atan(s.p.y,s.p.x)*46.)*.5+.5;c=mix(b*mix(.35,1.05,gl),c,up);s.a=c;s.n=bmp(s,(cr*.02+d*.012)*up);s.oc=mix(.6,1.,up);s.ro=.34;s.tr=.35;s.em=b*s.f0.x*(mix(1.25*(.4+.6*gl),.10+.55*d+.35*sm(.35,0.,u),up));}`);
  core(13, 'light: a hot heart in a deeper skin; the vertex colour x (free byte x 3)', `float nv=sat(dot(s.n,s.v)),k=.4+3.*s.x.z;vec3 b=s.a;float f=fb(s.p*9.+s.t*.4);s.em=mix(b*b*.5,mix(b,vec3(1.),.35),pow(nv,3.)*(.65+.5*f))*k;s.a=b*.12;s.ri=0.;s.oc=1.;`);
  core(14, 'cloth and canvas', `float w=(sin(s.q.x*240.)*sin(s.q.y*240.))*.5+.5;s.a*=(.88+.16*w*fine(s,40.))*(.86+.28*fb(s.p*4.));s.n=bmp(s,fb(s.p*3.)*.03);s.tr=.35;s.ro=.95;s.sh=.35;`);
  core(15, 'metal: gold, brass, iron by colour; free byte = tarnish', `float n1=fb(s.p*9.);s.me=1.-.55*s.x.z*n1;s.ro=mix(.26,.62,s.x.z*n1*1.5+.1*vn(s.p*40.));s.a*=mix(1.,.55,s.x.z*sm(.4,.7,n1));s.a*=1.15;`);
  core(16, 'bone, ivory, antler, horn: growth lines along uv.x', `float g=vn(vec2(s.q.x*9.,s.q.y*3.)),f=vn(vec2(s.q.x*2.,s.q.y*40.));s.a*=(.72+.4*g)*(.9+.2*f);s.a=mix(s.a*vec3(.55,.42,.32),s.a,sm(.0,.4,s.x.w*g+.25));s.n=bmp(s,g*.008);s.ro=.38;s.tr=.15;s.sh=.2;`);
  core(17, 'wet skin, slick; free byte = spots', `float a=fb(s.p*5.),d=sm(.56,.64,fb(s.p*9.+4.));s.a*=(.75+.45*a)*(1.-.45*d*s.x.z);s.n=bmp(s,vn(s.p*24.)*.004);s.ro=.2;s.tr=.2;s.sh=.25;`);
  core(18, 'fur: strands along uv.x', `float a=vn(vec2(s.q.x*7.,s.q.y*70.)),b=vn(vec2(s.q.x*3.+5.,s.q.y*24.));s.n=bmp(s,(a*.6+b)*.014);s.a*=.62+.32*a+.42*b;s.ro=.95;s.sh=.9;s.oc=.75+.25*b;`);
  core(19, 'feather: a shaft and barbs on uv (u along, v across -1..1); .1 iridescent', `float v=s.q.y,u=s.q.x;float ba=sin((u*34.-abs(v)*9.)*2.+vn(vec2(u*20.,v*3.))*2.)*.5+.5;float sh=1.-sm(.03,.08,abs(v));s.a*=(.74+.34*ba*fine(s,26.)+.17*(1.-fine(s,26.)))*mix(1.05,.72,sm(.5,1.,u)*.5);s.a=mix(s.a,s.a*1.5+.05,sh*.6);if(fract(s.id)>.05){float nv=dot(s.n,s.v);s.a*=.7+.7*(.5+.5*cos(6.283*(nv*.9+vec3(0.,.3,.6))));s.ro=.3;}else s.ro=.6;s.tr=.3;s.sh=.4;`);
  core(20, 'chitin and shell plate: glossy, darker at the seams (edge)', `float a=fb(s.p*4.),b=vn(s.p*21.);s.a*=(.7+.5*a)*mix(1.,.45,sm(.72,1.,s.x.x));s.n=bmp(s,a*.02+b*.004);s.ro=.3+.2*b;s.ri=1.3;`);
  core(21, 'sand and earth (a mound, a foot)', `float a=fb(s.p*6.);s.a*=.78+.4*a;s.a*=1.+(vn(s.p*60.)-.5)*.3*fine(s,50.);s.n=bmp(s,a*.03);s.ro=1.;`);
  core(22, 'foam and white water', `float a=fb(s.p*vec3(7.,7.,3.)),b=cel(s.p.xy*9.).x;s.a=mix(s.a*.8,vec3(.95,1.,1.),sm(.3,.7,a+b*.3));s.tr=.5;s.ro=.4;s.sh=.4;`);
  core(23, 'eye: free byte 0 the iris .. ; dark glass with a light', `s.ro=.05;s.a*=.7+.5*vn(s.p*30.);s.ri=.4;`);
  core(24, 'scales: rows on uv', `vec2 g=vec2(s.q.x*12.,s.q.y*16.);g.y+=.5*mod(floor(g.x),2.);vec2 f=fract(g)-vec2(.15,.5);float d=length(f*vec2(1.,1.1));s.n=bmp(s,-d*.02);s.a*=mix(1.12,.55,sm(.35,.62,d))*(.8+.4*h21(floor(g)));s.ro=.35;s.ri=1.2;`);

  /* ======================= light, one setting a band ======================= */
  const LIGHTS = {
    shore: { l: [-0.60, -0.14, 0.79], key: [1.62, 1.44, 1.12], sky: [0.46, 0.60, 0.78], gnd: [0.42, 0.36, 0.25], rim: [0.75, 0.85, 0.8], shade: [0.20, 0.27, 0.44], ink: [0.10, 0.10, 0.14] },
    lower: { l: [-0.60, -0.14, 0.79], key: [1.34, 1.24, 0.80], sky: [0.30, 0.46, 0.46], gnd: [0.18, 0.22, 0.12], rim: [0.55, 0.95, 0.72], shade: [0.10, 0.26, 0.28], ink: [0.04, 0.09, 0.08] },
    high: { l: [-0.60, -0.14, 0.79], key: [1.50, 1.36, 0.94], sky: [0.46, 0.62, 0.64], gnd: [0.30, 0.32, 0.17], rim: [0.95, 0.95, 0.66], shade: [0.16, 0.28, 0.38], ink: [0.08, 0.09, 0.09] },
    sky: { l: [-0.60, -0.14, 0.79], key: [1.50, 1.42, 1.18], sky: [0.58, 0.72, 0.84], gnd: [0.40, 0.48, 0.46], rim: [0.8, 0.9, 0.9], shade: [0.26, 0.40, 0.52], ink: [0.14, 0.2, 0.24] },
  };

  /* ======================= the context, the programs, the passes ======================= */
  let cv = null, gl = null, gen = 0, dead = false, soft = false, lost = false, depthP = {}, resP = null, FB = null, SHM = null, qvao = null, PAR = null, idleT = 0;
  function open() {
    if (dead || !HAS || W1.__AF_GL === 0) return false; if (gl && !lost && !gl.isContextLost()) return true;
    try { cv = document.createElement('canvas'); cv.width = cv.height = 256; const o = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }; gl = cv.getContext('webgl2', o); if (!gl) { dead = true; S.why = 'no WebGL2'; return false; }
      const di = gl.getExtension('WEBGL_debug_renderer_info'), rn = String(di ? gl.getParameter(di.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); soft = /swiftshader|llvmpipe|software|basic render/i.test(rn); if (soft && W1.__AF_GL !== 1) { dead = true; S.why = 'software GL'; const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); gl = null; cv = null; return false; }
      gen++; lost = false; MB = 0; for (const k in progs) delete progs[k]; depthP = {}; resP = null; FB = null; SHM = null; PAR = gl.getExtension('KHR_parallel_shader_compile'); qvao = gl.createVertexArray();
      const my = gl; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (my === gl) lost = true; }, false); return true;
    } catch (e) { dead = true; gl = null; S.why = String(e && e.message || e); return false; }
  }
  const usable = () => open();
  function sh(t, src) { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; }
  function link(vs, fs, tag) { const p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return { p, a, b, tag, u: null, t0: now(), bytes: vs.length + fs.length }; }
  function fin(P) { if (P.u || P.bad) return !P.bad; if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) { P.bad = true; S.fails++; S.why = 'AF_ART ' + P.tag + ': ' + String(gl.getShaderInfoLog(P.b) || gl.getShaderInfoLog(P.a) || gl.getProgramInfoLog(P.p)).slice(0, 700); try { console.warn(S.why); } catch (e) {} return false; }
    P.u = {}; const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const q = gl.getActiveUniform(P.p, i).name.replace(/\[0\]$/, ''); P.u[q] = gl.getUniformLocation(P.p, q); } P.ms = now() - P.t0; S.programs++; S.compileMs += P.ms; S.src += P.bytes; return true; }
  function sources(r) { const ids = [...MAT.keys()].filter(i => i < 40 || rangeOf(i) === r).sort((a, b) => a - b); let f = '', d = '', v = '', vd = ''; for (const i of ids) { const m = MAT.get(i); f += `void m${i}(inout S s){${m.g}\n}\n`; d += `if(im==${i})m${i}(s);\n`; if (m.v) { v += `void d${i}(inout vec3 P,float id,vec4 x,vec4 f0,vec4 f1){${m.v}\n}\n`; vd += `if(im==${i})d${i}(P,aM,aX,uF[0],uF[1]);\n`; } } return { vs: VS({ v: LIB + v, vd }), fs: FS_HEAD + LIB + FS_LIB2 + f + FS_MAIN(d) }; }
  /* program(range, wait): its colour and depth programs; null while the driver is still at it (wait: finish it now) or when it cannot be made */
  function program(r, wait) { let P = progs[r]; if (!P) { const s = sources(r); P = progs[r] = { c: link(s.vs, s.fs, r), d: link(s.vs, FS_DEPTH, r + ' depth') }; if (!progs.catch) progs.catch = link(VS({ v: '', vd: '' }), FS_HEAD + LIB + FS_LIB2 + FS_CATCH, 'shadow'); if (!resP) resP = link(VS_Q, FS_RES, 'resolve'); }
    for (const q of [P.c, P.d, progs.catch, resP]) { if (q.u) continue; if (q.bad) return null; if (!wait && PAR && !gl.getProgramParameter(q.p, PAR.COMPLETION_STATUS_KHR)) return null; if (!fin(q)) return null; } return P; }
  /* start (and, with wait, finish) the programs of the named ranges, or of every range that has a material */
  function ready(r, wait) { if (!open()) return false; const L = r ? [].concat(r) : RANGES.map(q => q[2]).filter(q => q === 'core' || [...MAT.keys()].some(i => rangeOf(i) === q)); let all = true; for (const q of L) if (!program(q, wait)) all = false; return all; }

  function geo(m) { if (m.gl && m.gen === gen) return m.gl; const a = gl.createVertexArray(), b = gl.createBuffer(), i = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW);
    const A = (l, n, t, nz, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nz, STRIDE, o); }; A(0, 3, gl.FLOAT, false, 0); A(1, 4, gl.BYTE, true, 12); A(2, 2, gl.FLOAT, false, 16); A(3, 4, gl.UNSIGNED_BYTE, true, 24); A(4, 1, gl.FLOAT, false, 28); A(5, 4, gl.UNSIGNED_BYTE, true, 32); A(6, 4, gl.UNSIGNED_BYTE, true, 36);
    m.gl = { a, b, i, t: m.i.BYTES_PER_ELEMENT === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT }; m.gen = gen; MB += m.v.byteLength + m.i.byteLength; return m.gl; }
  let MB = 0; function geoFree(m) { if (m && m.gl) { if (gl && m.gen === gen && !lost) { gl.deleteVertexArray(m.gl.a); gl.deleteBuffer(m.gl.b); gl.deleteBuffer(m.gl.i); } if (m.gen === gen) MB -= m.v.byteLength + m.i.byteLength; m.gl = null; } }
  function target(W, H) { if (FB && FB.w >= W && FB.h >= H) return FB; const w = Math.max(FB ? FB.w : 0, Math.ceil(W / 256) * 256), h = Math.max(FB ? FB.h : 0, Math.ceil(H / 256) * 256); if (FB) { gl.deleteTexture(FB.c); gl.deleteTexture(FB.n); gl.deleteRenderbuffer(FB.z); gl.deleteFramebuffer(FB.f); }
    const tx = fl => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    gl.activeTexture(gl.TEXTURE0); const c = tx(gl.LINEAR), n = tx(gl.NEAREST), z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, n, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); return (FB = { f, c, n, z, w, h }); }
  const SHS = 1024;
  function shadowT() { if (SHM) return SHM; const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHS * 2, SHS); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return (SHM = { t, f }); }
  const basis = l => { l = V.nrm(l); const x = V.nrm(V.cross(Math.abs(l[2]) < 0.95 ? [0, 0, 1] : [0, 1, 0], l)); return [x, V.cross(l, x), l]; };
  const SKYD = [[-0.55, -0.45, 0.7], [0.62, -0.30, 0.72], [0.40, 0.55, 0.73], [-0.42, 0.58, 0.70]].map(basis);
  const ID4 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  function mdl(it, rz) { if (it.m) return it.m; const s = it.s == null ? 1 : it.s, a = (it.rz || 0) + (rz || 0), cz = Math.cos(a), sz = Math.sin(a), cx = Math.cos(it.rx || 0), sx = Math.sin(it.rx || 0), cy = Math.cos(it.ry || 0), sy = Math.sin(it.ry || 0), R = v => { const p = v[0] * cy + v[2] * sy, c = -v[0] * sy + v[2] * cy, b = v[1] * cx - c * sx, d = v[1] * sx + c * cx; return [(p * cz - b * sz) * s, (p * sz + b * cz) * s, d * s]; }, X = R([1, 0, 0]), Y = R([0, 1, 0]), Z = R([0, 0, 1]), c0 = Math.cos(rz || 0), s0 = Math.sin(rz || 0), x = it.x || 0, y = it.y || 0; return new Float32Array([...X, 0, ...Y, 0, ...Z, 0, x * c0 - y * s0, x * s0 + y * c0, it.z || 0, 1]); }
  const qrot = (q, v) => { const x = q[0], y = q[1], z = q[2], w = q[3], a = y * v[2] - z * v[1] + w * v[0], b = z * v[0] - x * v[2] + w * v[1], c = x * v[1] - y * v[0] + w * v[2]; return [v[0] + 2 * (y * c - z * b), v[1] + 2 * (z * a - x * c), v[2] + 2 * (x * b - y * a)]; };
  /* every item's bounds in the pass's space: its eight corners (a skinned one's: each bone's own box, posed) handed to fn */
  function corners(L, fn) { for (const it of L) { const g = it.G, m = it.M4, box = (b, B2) => { for (let k = 0; k < 8; k++) { let p = [b[k & 1 ? 3 : 0], b[k & 2 ? 4 : 1], b[k & 4 ? 5 : 2]]; if (B2 != null) { const o = B2 * 8, q = it.bones, s = q[o + 7]; p = qrot([q[o], q[o + 1], q[o + 2], q[o + 3]], [p[0] * s, p[1] * s, p[2] * s]); p[0] += q[o + 4]; p[1] += q[o + 5]; p[2] += q[o + 6]; } fn(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14], it); } }; if (it.bones) g.boneBB.forEach((b, k) => box(b, k)); else box(g.bb, null); } }
  function camera(o) { const pt = (o.pitch == null ? 46 : o.pitch) * PI / 180, ya = (o.yaw || 0) * PI / 180, s = Math.sin(pt), c = Math.cos(pt), sy = Math.sin(ya), cy = Math.cos(ya); return { X: [cy, sy, 0], Y: [-s * -sy, -s * cy, c], V: [c * -sy, c * cy, s] }; }   /* X the picture's right, Y its up, V toward the eye */
  const prep = (items, q, o, ph, fr) => { let L = typeof items === 'function' ? items(q, ph || 0, fr || 0) : items; if (!Array.isArray(L)) L = [L]; return L.filter(Boolean).map(i => { const it = i.v && i.i ? { g: i } : Object.assign({}, i); it.G = typeof it.g === 'function' ? it.g(q) : it.g; it.M4 = mdl(it, (o.angle || 0) * PI / 180); return it; }); };
  const F8 = new Float32Array(8), SB9 = new Float32Array(45);
  /* one pass: the items into a W x H picture (px a unit: k; the origin at ax, ay from its top left) on the kit's canvas at (0, 0). mode 0 the items (and their shadow), 1 the shadow alone */
  function pass(L, o, W, H, k, ax, ay, mode, ph, live) {
    const LT = typeof o.light === 'object' ? o.light : LIGHTS[o.light || LIGHT] || LIGHTS.lower, C = camera(o), gz = o.gz || 0, ss = live ? (o.ss || (W * H > 360000 ? 1.25 : 1.6)) : 2, w = Math.min(4096, Math.ceil(W * ss)), h = Math.min(4096, Math.ceil(H * ss)), sx = w / W, sy = h / H;
    const own = [...new Set(L.map(i => rangeOf(i.G.own)))]; const PG = {}; for (const r of own) { PG[r] = program(r, true); if (!PG[r]) return false; }
    /* the bounding ball, for the shadow maps (with the ground under it) */
    let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; corners(L, (x, y, z) => { a = [Math.min(a[0], x), Math.min(a[1], y), Math.min(a[2], z)]; b = [Math.max(b[0], x), Math.max(b[1], y), Math.max(b[2], z)]; }); if (o.shadow) a[2] = Math.min(a[2], gz); const cc = V.lerp(a, b, 0.5), R = Math.max(0.05, V.len(V.sub(b, a)) / 2) * 1.06 + (o.sway || 0);
    const ld = V.nrm(LT.l), BS = [basis(ld), ...SKYD], sky = live ? (o.sky ? 1 : 0) : 1, shadows = o.selfShadow !== 0; BS.forEach((q, i) => { for (let c2 = 0; c2 < 3; c2++) for (let r = 0; r < 3; r++) SB9[i * 9 + c2 * 3 + r] = q[r][c2]; });
    const F = target(w, h), Z = shadowT(), swA = ph * TAU, tm = o.t || 0;
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(true); gl.colorMask(true, true, true, true);
    const each = (P, it) => { const u = P.u, g = geo(it.G); gl.bindVertexArray(g.a); gl.uniformMatrix4fv(u.uM, false, it.M4); if (u.uK) gl.uniform4f(u.uK, it.bones ? 1 : 0, it.push || 0, tm, ph); if (it.bones && u.uBn) gl.uniform4fv(u.uBn, it.bones); if (u.uF) { F8.fill(0); const f = it.f || o.f; if (f) for (let i = 0; i < 8 && i < f.length; i++) F8[i] = f[i]; gl.uniform4fv(u.uF, F8); } if (u.uSw) gl.uniform4f(u.uSw, live ? tm * 1.6 : swA, o.sway || 0, 0, 0); return g; };
    /* 1. the light's view (left half) and four views from the sky (right half) */
    if (shadows || o.shadow) { gl.bindFramebuffer(gl.FRAMEBUFFER, Z.f); gl.viewport(0, 0, SHS * 2, SHS); gl.disable(gl.SCISSOR_TEST); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
      for (let i = 0; i < (sky ? 5 : 1); i++) { if (i === 0) gl.viewport(0, 0, SHS, SHS); else gl.viewport(SHS + ((i - 1) % 2) * SHS / 2, (i > 2 ? 1 : 0) * SHS / 2, SHS / 2, SHS / 2); const q = BS[i], f = 1 / R, m = new Float32Array([q[0][0] * f, q[1][0] * f, -q[2][0] * f, 0, q[0][1] * f, q[1][1] * f, -q[2][1] * f, 0, q[0][2] * f, q[1][2] * f, -q[2][2] * f, 0, -V.dot(q[0], cc) * f, -V.dot(q[1], cc) * f, V.dot(q[2], cc) * f, 1]);
        for (const it of L) { if (it.noShadow || it.blend || it.add) continue; const P = PG[rangeOf(it.G.own)].d; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, m); const g = each(P, it); gl.drawElements(gl.TRIANGLES, it.G.i.length, g.t, 0); } } gl.disable(gl.POLYGON_OFFSET_FILL); }
    /* 2. the picture, supersampled */
    gl.bindFramebuffer(gl.FRAMEBUFFER, F.f); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const D = R * 2.4 + 1, kx = 2 * k / W, ky = 2 * k / H, ox = -1 + 2 * ax / W, oy = 1 - 2 * ay / H, dc = V.dot(C.V, cc), m = new Float32Array([C.X[0] * kx, C.Y[0] * ky, -C.V[0] / D, 0, C.X[1] * kx, C.Y[1] * ky, -C.V[1] / D, 0, C.X[2] * kx, C.Y[2] * ky, -C.V[2] / D, 0, ox, oy, dc / D, 1]);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, Z.t);
    const com = P => { const u = P.u; gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, m); const u3 = (n, v) => { if (u[n]) gl.uniform3f(u[n], v[0], v[1], v[2]); }; u3('uV', C.V); u3('uL', ld); u3('uFill', V.nrm([-0.35, 0.72, 0.6])); u3('uKey', LT.key); u3('uSky', LT.sky); u3('uGnd', LT.gnd); u3('uRim', LT.rim); u3('uShade', LT.shade); if (u.uSC) gl.uniform4f(u.uSC, cc[0], cc[1], cc[2], 1 / R); if (u.uSB) gl.uniformMatrix3fv(u.uSB, false, SB9); if (u.uSh) gl.uniform1i(u.uSh, 2); if (u.uD) gl.uniform4f(u.uD, 0.5 / D, dc * 0.5 / D, 0, 0); if (u.uExtra) gl.uniform4f(u.uExtra, o.wet || 0, o.haze || 0, 0, 0); };
    if (o.shadow && (mode === 1 || o.shadow !== 'apart')) { const P = progs.catch, ex = Math.max(R * 1.5, o.glow ? (o.glow[3] || 1) * 1.3 + Math.hypot((o.glow[5] || 0) - cc[0], (o.glow[6] || 0) - cc[1]) : 0); com(P); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]); gl.depthMask(false); const g = geo(QUAD); gl.bindVertexArray(g.a); gl.uniformMatrix4fv(P.u.uM, false, new Float32Array([ex * 2, 0, 0, 0, 0, ex * 2, 0, 0, 0, 0, 1, 0, cc[0], cc[1], gz, 1])); gl.uniform4f(P.u.uK, 0, 0, 0, 0); if (P.u.uSw) gl.uniform4f(P.u.uSw, 0, 0, 0, 0); if (P.u.uTint) gl.uniform4f(P.u.uTint, 1, 1, 1, typeof o.shadow === 'number' ? o.shadow : 1); if (P.u.uPx) gl.uniform4f(P.u.uPx, k * sx, 0, 1, sky); { const q = o.glow; gl.uniform4f(P.u.uGl, q ? q[0] : 0, q ? q[1] : 0, q ? q[2] : 0, q ? q[4] == null ? 0.6 : q[4] : 0); gl.uniform4f(P.u.uGp, q && q[5] || 0, q && q[6] || 0, q ? 1 / (q[3] || 1) : 1, 0); } gl.drawElements(gl.TRIANGLES, 6, g.t, 0); gl.depthMask(true); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); }
    if (mode !== 1) for (let t = 0; t < 2; t++) { if (t) { if (!L.some(i => i.blend || i.add)) break; gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); } let was = null;
      for (const it of L) { if (!!(it.blend || it.add) !== !!t) continue; const P = PG[rangeOf(it.G.own)].c; if (P !== was) { com(P); was = P; } const g = each(P, it), q = it.tint || [1, 1, 1], u = P.u; gl.uniform4f(u.uTint, q[0], q[1], q[2], it.alpha == null ? 1 : it.alpha); gl.uniform4f(u.uPx, k * sx, it.add ? (it.two ? 2.25 : 2) : it.blend ? (it.two ? 1.25 : 1) : 0, shadows ? 1 : 0, sky); if (u.uExtra) gl.uniform4f(u.uExtra, o.wet || 0, o.haze || 0, 0, it.noInk ? 1 : 0); gl.drawElements(gl.TRIANGLES, it.G.i.length, g.t, 0); S.tris += it.G.tris; } }
    gl.disable(gl.BLEND); gl.depthMask(true);
    /* 3. down to size with its ink, on the kit's canvas */
    if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, Math.ceil(W / 128) * 128); cv.height = Math.max(cv.height, Math.ceil(H / 128) * 128); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.viewport(0, cv.height - H, W, H); gl.useProgram(resP.p); gl.bindVertexArray(qvao); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, F.c); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, F.n);
    const u = resP.u; gl.uniform1i(u.uC, 0); gl.uniform1i(u.uN, 1); gl.uniform4f(u.uR, w / F.w, h / F.h, 1 / F.w, 1 / F.h); const ink = mode === 1 ? 0 : o.ink == null ? 1 : +o.ink; gl.uniform4f(u.uI, Math.max(1, cl(k / 52, 0.55, 1.7) * sx * (o.inkW || 1)), cl(ink, 0, 1) * 0.92, (o.inkZ || 0.09) * 0.5 / D, 0); gl.uniform3f(u.uInk, LT.ink[0], LT.ink[1], LT.ink[2]); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); return true;
  }
  const QUAD = (() => { const B = builder(1); B.quad([-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0], [0, 0, 1]); return B.done(); })();
  /* the picture's box for a list, in units from the origin: [left, top, right, bottom] */
  function fit(L, o) { const C = camera(o), LT = typeof o.light === 'object' ? o.light : LIGHTS[o.light || LIGHT] || LIGHTS.lower, l = V.nrm(LT.l), gz = o.gz || 0, r = [1e9, 1e9, -1e9, -1e9], put = (x, y, z) => { const X = C.X[0] * x + C.X[1] * y + C.X[2] * z, Y = -(C.Y[0] * x + C.Y[1] * y + C.Y[2] * z); if (X < r[0]) r[0] = X; if (Y < r[1]) r[1] = Y; if (X > r[2]) r[2] = X; if (Y > r[3]) r[3] = Y; };
    let sw = o.sway || 0, big = 0; corners(L, (x, y, z, it) => { put(x, y, z); if (o.shadow && !it.noShadow && !it.blend && !it.add && z >= gz) { const t = (z - gz) / l[2]; put(x - l[0] * t, y - l[1] * t, gz); big = Math.max(big, z - gz); } }); if (o.glow && o.shadow) { const g = o.glow, x = g[5] || 0, y = g[6] || 0, q = g[3] || 1; for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) put(x + i * q, y + j * q, gz); } if (r[2] < r[0]) return [-0.1, -0.1, 0.1, 0.1]; const e = sw * 1.4 + (o.shadow ? 0.05 + Math.min(0.22, big * 0.08) : 0.02) + (o.pad || 0); return [r[0] - e, r[1] - e, r[2] + e, r[3] + e]; }

  /* ======================= atlases: 2D pictures the frames are laid in, a set an owner ======================= */
  const PG = new Map(), PICS = new Map(); let LIGHT = 'lower', RES = 70, PAGE = 1024, CAP = 40e6, trimT = 0;
  const ownerOf = k => { const i = k.indexOf(':'); return i < 0 ? 'misc' : k.slice(0, i); };
  function room(own, w, h) { let L = PG.get(own); if (!L) PG.set(own, L = []); w += 2; h += 2; for (const p of L) { let best = null; for (const s of p.sh) if (s.h >= h && s.h <= h * 1.35 + 6 && s.x + w <= p.w && (!best || s.h < best.h)) best = s; if (!best && p.y + h <= p.h && w <= p.w) { best = { y: p.y, h, x: 0 }; p.y += h; p.sh.push(best); } if (best) { const x = best.x; best.x += w; p.used += w * h; p.live++; return { p, x: x + 1, y: best.y + 1 }; } }
    const c = document.createElement('canvas'), first = !L.length && w <= PAGE / 2 && h <= PAGE / 2; c.width = Math.max(first ? PAGE / 2 : PAGE, w); c.height = Math.max(first ? PAGE / 2 : PAGE, h); const p = { cv: c, c: c.getContext('2d'), w: c.width, h: c.height, y: 0, sh: [], used: 0, live: 0, own }; L.push(p); return room(own, w - 2, h - 2); }
  const FREE = new Map();   /* rectangles let go, by owner: used again by a frame of the same size or a little smaller */
  function rect(own, w, h) { const L = FREE.get(own); if (L) for (let i = 0; i < L.length; i++) { const r = L[i]; if (r.w >= w && r.h >= h && r.w <= w * 1.25 + 4 && r.h <= h * 1.25 + 4) { L.splice(i, 1); r.p.live++; r.p.c.clearRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2); return { p: r.p, x: r.x, y: r.y, w: r.w, h: r.h }; } } const q = room(own, w, h); q.w = w; q.h = h; return q; }
  const giveBack = pic => { for (const A of [pic.fr, pic.sf]) if (A) for (const r of A) if (r) { const L = FREE.get(pic.own) || FREE.set(pic.own, []).get(pic.own); L.push({ p: r.p, x: r.x, y: r.y, w: r.rw, h: r.rh }); if (--r.p.live <= 0) shut(r.p); } pic.fr = []; pic.sf = null; };
  /* a page with nothing left on it goes */
  function shut(p) { const L = PG.get(p.own); if (!L) return; const i = L.indexOf(p); if (i < 0) return; L.splice(i, 1); p.cv.width = p.cv.height = 1; const F = FREE.get(p.own); if (F) FREE.set(p.own, F.filter(r => r.p !== p)); }
  const held = () => { let t = 0; PG.forEach(L => { for (const p of L) t += p.w * p.h * 4; }); return t; };
  /* over the ceiling: the pictures not drawn for longest go first (nothing drawn within 20 s, nothing marked keep); one that is asked for again is painted again */
  function trim() { let t = held(); if (t <= CAP) return 0; const T0 = now() - 20000, L = [...PICS.values()].filter(p => p.fr.length && !p.q && !p.o.keep && (p.at || 0) < T0).sort((a, b) => (a.at || 0) - (b.at || 0)); let n = 0; for (const p of L) { giveBack(p); p.ready = false; p.res = 0; S.trimmed = (S.trimmed || 0) + 1; n++; t = held(); if (t <= CAP * 0.85) break; } return n; }

  /* ======================= bakes ======================= */
  const Q = [];
  function bake(key, src, o) { let p = PICS.get(key); if (p) { if (p.res !== RES && !p.q && !p.o.px) queue(p); return p; }
    p = { key, own: ownerOf(key), src, o: o || {}, n: Math.max(1, (o && o.frames) | 0 || 1), fr: [], sf: null, ready: false, q: false, res: 0, k: 1, i: 0, bad: 0 }; PICS.set(key, p); queue(p); if (p.o.now) finish(p); return p; }
  function queue(p) { p.q = true; p.i = 0; p.nfr = []; p.nsf = p.o.shadow === 'apart' ? [] : null; const r = p.o.pri || 0; let i = Q.length; while (i > 0 && (Q[i - 1].o.pri || 0) < r) i--; Q.splice(i, 0, p); }
  const letGo = p => { p.made = null; if (p.meshes) { p.meshes.forEach(geoFree); p.meshes = null; } };   /* a picture that is painted needs its meshes no more (a mesh of yours is sent again if another picture uses it) */
  const qOf = (o, k) => o.q || cl(k * (o.h || 1) / 110, 0.4, 1.35);
  function step1(p) { const o = p.o, k = o.px || RES, t0 = now(), own = p.own; let ok = false; const i = p.i, ph = i / p.n;
    try {
      if (usable()) { const one = typeof p.src === 'function' && p.src.length < 2, src = one ? p.made || (p.made = p.src(qOf(o, k))) : p.src, L = prep(src, qOf(o, k), Object.assign({}, o, p.angle != null ? { angle: p.angle } : null), ph, i); if (L.length) { const oo = Object.assign({ shadow: 1 }, o), b = fit(L, oo), W = Math.max(2, Math.ceil((b[2] - b[0]) * k)), H = Math.max(2, Math.ceil((b[3] - b[1]) * k)), ax = -b[0] * k, ay = -b[1] * k; if (W > 2048 || H > 2048) throw new Error(p.key + ' is ' + W + ' x ' + H);
          const lay = (mode, dst) => { if (!pass(L, oo, W, H, k, ax, ay, mode, ph, false)) return false; const r = rect(own, W, H); r.p.c.drawImage(cv, 0, 0, W, H, r.x, r.y, W, H); dst[i] = { p: r.p, cv: r.p.cv, x: r.x, y: r.y, w: W, h: H, rw: r.w, rh: r.h, ax, ay }; return true; };
          ok = lay(0, p.nfr) && (!p.nsf || lay(1, p.nsf)); p.k2 = k; for (const it of L) (p.meshes || (p.meshes = new Set())).add(it.G); } }
    } catch (e) { S.fails++; S.why = p.key + ': ' + (e && e.message); try { console.warn('AF_ART', S.why); } catch (e2) {} }
    if (!ok) { if (o.flat) { const f = o.fbox || [-1, -1.6, 1, 0.4], W = Math.ceil((f[2] - f[0]) * k), H = Math.ceil((f[3] - f[1]) * k), r = rect(own, W, H), c = r.p.c; c.save(); c.beginPath(); c.rect(r.x, r.y, W, H); c.clip(); c.translate(r.x - f[0] * k, r.y - f[1] * k); c.scale(k, k); try { o.flat(c, k, ph, i); } catch (e) {} c.restore(); p.nfr[i] = { p: r.p, cv: r.p.cv, x: r.x, y: r.y, w: W, h: H, rw: r.w, rh: r.h, ax: -f[0] * k, ay: -f[1] * k }; p.k2 = k; S.flat++; ok = true; p.isFlat = true; } else { p.bad++; } }
    S.frames++; S.bakeMs += now() - t0; p.i++; if (!ok) { p.q = false; p.res = RES; letGo(p); return true; }
    if (p.i >= p.n) { const old = p.fr.length ? { own, fr: p.fr, sf: p.sf } : null; p.fr = p.nfr; p.sf = p.nsf; p.nfr = p.nsf = null; p.k = p.k2; p.res = RES; p.ready = true; p.q = false; p.at = now(); letGo(p); S.bakes++; if (old) giveBack(old); return true; }
    return false; }
  function finish(p) { const i = Q.indexOf(p); if (i >= 0) Q.splice(i, 1); let n = 0; while (p.q && n++ < 999) if (step1(p)) break; return p.ready; }
  /* paint queued pictures until ms are spent (at least one, unless the programs are still being made) */
  function pump(ms) { if (++trimT > 300) { trimT = 0; trim(); } if (!Q.length) { if (gl && FB && ++idleT > 240) { idle(); idleT = 0; } return 0; } idleT = 0; const t0 = now(); let n = 0; if (gl && !lost && !gl.isContextLost()) { while (Q.length && (n === 0 || now() - t0 < (ms || 4)) && n < 12) { const p = Q[0]; if (step1(p)) { const i = Q.indexOf(p); if (i >= 0) Q.splice(i, 1); } n++; } } else if (usable()) { ready(); } else while (Q.length && n < 6) { const p = Q[0]; if (step1(p)) Q.shift(); n++; } return Q.length; }
  /* the big working textures are let go while nothing is baked */
  function idle() { if (!gl || lost) return; if (FB) { gl.deleteTexture(FB.c); gl.deleteTexture(FB.n); gl.deleteRenderbuffer(FB.z); gl.deleteFramebuffer(FB.f); FB = null; } if (SHM) { gl.deleteTexture(SHM.t); gl.deleteFramebuffer(SHM.f); SHM = null; } if (cv.width > 256) { cv.width = cv.height = 256; } }
  const rectOf = (p, A, f) => { const n = A.length; return n ? A[((Math.floor(f || 0) % n) + n) % n] : null; };
  function put(c, r, k, x, y, T, a) { if (!r) return false; const s = T / k; if (a != null && a < 1) { const g = c.globalAlpha; c.globalAlpha = g * a; c.drawImage(r.cv, r.x, r.y, r.w, r.h, x - r.ax * s, y - r.ay * s, r.w * s, r.h * s); c.globalAlpha = g; } else c.drawImage(r.cv, r.x, r.y, r.w, r.h, x - r.ax * s, y - r.ay * s, r.w * s, r.h * s); return true; }
  function draw(c, p, x, y, T, f, a) { if (!p) return false; p.at = now(); if (p.res !== RES && !p.q && !p.o.px && !p.bad) queue(p); return p.fr.length ? put(c, rectOf(p, p.fr, f), p.k, x, y, T, a) : false; }
  function shadow(c, p, x, y, T, f, a) { return p && p.sf && p.sf.length ? put(c, rectOf(p, p.sf, f), p.k, x, y, T, a) : false; }

  /* ======================= live ======================= */
  const LV = { cv: null, sx: 0, sy: 0, sw: 0, sh: 0, ax: 0, ay: 0, k: 1 };
  function live(items, o) { if (!usable()) return null; o = Object.assign({ shadow: 1, t: now() / 1000 }, o); const k = o.px || RES, L = prep(items, o.q || 1, o, 0, 0); if (!L.length) return null; for (const it of L) if (!program(rangeOf(it.G.own), !!o.wait)) return null;
    const b = o.box || fit(L, o), W = Math.max(2, Math.ceil((b[2] - b[0]) * k)), H = Math.max(2, Math.ceil((b[3] - b[1]) * k)); if (W > 2048 || H > 2048) return null; const ax = -b[0] * k, ay = -b[1] * k; try { if (!pass(L, o, W, H, k, ax, ay, o.shadow === 'only' ? 1 : 0, 0, true)) return null; } catch (e) { S.fails++; S.why = String(e && e.message); return null; } S.live++; idleT = 0; return Object.assign(LV, { cv, sx: 0, sy: 0, sw: W, sh: H, ax, ay, k }); }
  function blit(c, l, x, y, T, a) { if (!l) return false; const s = T / l.k, g = c.globalAlpha; if (a != null) c.globalAlpha = g * a; c.drawImage(l.cv, l.sx, l.sy, l.sw, l.sh, x - l.ax * s, y - l.ay * s, l.sw * s, l.sh * s); c.globalAlpha = g; return true; }

  /* ======================= life ======================= */
  function drop(key) { const p = PICS.get(key); if (!p) return; giveBack(p); PICS.delete(key); const i = Q.indexOf(p); if (i >= 0) Q.splice(i, 1); letGo(p); }
  function free(own) { PICS.forEach((p, k) => { if (!own || p.own === own) { PICS.delete(k); const i = Q.indexOf(p); if (i >= 0) Q.splice(i, 1); letGo(p); p.ready = false; p.fr = []; p.sf = null; } }); PG.forEach((L, k) => { if (!own || k === own) { for (const p of L) p.cv.width = p.cv.height = 1; PG.delete(k); FREE.delete(k); } }); }
  function enter(o) { o = o || {}; if (o.res) RES = o.res; if (o.light) LIGHT = o.light; if (o.cap) CAP = o.cap; dead = dead && S.why !== 'left'; if (open()) ready(o.ranges, false); return !!gl; }
  function leave() { free(); Q.length = 0; if (gl) { idle(); const x = gl.getExtension('WEBGL_lose_context'); if (x && !gl.isContextLost()) try { x.loseContext(); } catch (e) {} } if (cv) cv.width = cv.height = 1; gl = null; cv = null; MB = 0; FB = SHM = null; for (const k in progs) delete progs[k]; resP = null; gen++; }
  const setRes = v => { if (v && Math.abs(v - RES) > 0.5) RES = v; return null; }, setLight = b => { LIGHT = b; };
  const jobs = () => { const L = []; L.push(() => ready(null, false)); L.push(() => ready(null, true)); const n = Q.length; for (let i = 0; i < n; i++) L.push(() => { const p = Q[0]; if (p) finish(p); }); return L; };
  function mem() { const by = {}; let t = 0; PG.forEach((L, k) => { by[k] = L.reduce((n, p) => n + p.w * p.h * 4, 0); t += by[k]; }); const work = (FB ? FB.w * FB.h * 12 : 0) + (SHM ? SHS * SHS * 8 : 0) + (cv ? cv.width * cv.height * 4 : 0); return { pictures: t, by, meshes: MB, work, queued: Q.length, pics: PICS.size, total: t + MB + work, cap: CAP }; }

  return { V: 1, S, V3: V, TAU, cl, lerp, sst, hx, rnd, hsh, n3, bez, spline, scatter, builder, mat, MAT, LIB, LIGHTS, RANGES, MAX_BONES, usable, ready, bake, draw, shadow, live, blit, pump, jobs, finish, trim, drop, free, enter, leave, setRes, setLight, mem, idle,
    has: key => PICS.has(key), pic: key => PICS.get(key) || null, get res() { return RES; }, get light() { return LIGHT; }, get queued() { return Q.length; }, get soft() { return soft; }, get gl() { return gl; }, get gen() { return gen; }, get canvas() { return cv; }, _link: link, _fin: fin, _sources: sources, VS_Q };
})();
