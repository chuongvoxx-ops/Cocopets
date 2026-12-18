/* ---------- GLM: a small self-contained WebGL mesh renderer (for models drawn live on the GPU: Susano O) ----------
   Builds meshes procedurally (bevelled boxes, ellipsoids and domes, tubes and cones, tori, lathes, extruded outlines,
   parametric surfaces), each vertex carrying a material id, an edge-wear weight and an occlusion term; renders posed
   rigid parts into one offscreen WebGL canvas (WebGL2 where there is one, else WebGL1) with a physically based shader
   (metal / roughness per material, a lacquer clear coat, a key light, a cool rim, a studio environment, procedural
   seams, filigree, scratches, braid, emissive violet), which the 2D game canvas then draws as one image.
   The context is made on first use; if WebGL is missing, or the context is lost, ok() says so (the model then draws its
   own fallback); a restored context rebuilds the program and re-uploads every mesh. */
const GLM = (() => {
  /* ================= mesh building ================= */
  // a builder: positions, normals, attributes (material id, edge wear, occlusion), indices; a frame stack (rotation
  // columns x, y, z and an origin) the primitives are placed in
  function builder(q) {
    q = q || 1; const sq = (n, lo) => Math.max(lo || 3, Math.round(n * q));   // (q: the detail level - the round segment counts scale with it)
    const P = [], N = [], A = [], I = []; let F = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], o: [0, 0, 0] }; const stack = [];
    const tp = p => [F.o[0] + F.x[0] * p[0] + F.y[0] * p[1] + F.z[0] * p[2], F.o[1] + F.x[1] * p[0] + F.y[1] * p[1] + F.z[1] * p[2], F.o[2] + F.x[2] * p[0] + F.y[2] * p[1] + F.z[2] * p[2]];
    const tn = n => { const A2 = F.n ? F.n[0] : F.x, B2 = F.n ? F.n[1] : F.y, C2 = F.n ? F.n[2] : F.z, v = [A2[0] * n[0] + B2[0] * n[1] + C2[0] * n[2], A2[1] * n[0] + B2[1] * n[1] + C2[1] * n[2], A2[2] * n[0] + B2[2] * n[1] + C2[2] * n[2]]; const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
    let AUX = 1;   // (the third attribute: occlusion, 1 = open; a crystal writes 1 - its length-wise position there, for the ice's gradient)
    const vtx = (p, n, m, e) => { const q = tp(p), nn = tn(n); P.push(q[0], q[1], q[2]); N.push(nn[0], nn[1], nn[2]); A.push(m, e || 0, AUX); return P.length / 3 - 1; };
    const quad = (a, b, c, d) => { I.push(a, b, c, a, c, d); };
    const B = {
      /* place what follows in a frame: columns x, y, z (need not be unit: a scale) and origin o, within the current one */
      push(x, y, z, o) { stack.push(F); const nf = { x: [0, 0, 0], y: [0, 0, 0], z: [0, 0, 0], o: tp(o || [0, 0, 0]) }; const lin = v => [F.x[0] * v[0] + F.y[0] * v[1] + F.z[0] * v[2], F.x[1] * v[0] + F.y[1] * v[1] + F.z[1] * v[2], F.x[2] * v[0] + F.y[2] * v[1] + F.z[2] * v[2]]; nf.x = lin(x); nf.y = lin(y); nf.z = lin(z);
        const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; nf.n = [cr(nf.y, nf.z), cr(nf.z, nf.x), cr(nf.x, nf.y)];   // (normals: the inverse transpose, for a scaled frame)
        F = nf; return B; },
      at(o) { return B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], o); },
      /* a frame with x along d (from o), z as near zh as it can be */
      along(o, d, zh) { const l = Math.hypot(d[0], d[1], d[2]) || 1, x = [d[0] / l, d[1] / l, d[2] / l]; zh = zh || (Math.abs(x[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]); let y = [zh[1] * x[2] - zh[2] * x[1], zh[2] * x[0] - zh[0] * x[2], zh[0] * x[1] - zh[1] * x[0]]; const ly = Math.hypot(y[0], y[1], y[2]) || 1; y = [y[0] / ly, y[1] / ly, y[2] / ly]; const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; return B.push(x, y, z, o); },
      pop() { F = stack.pop(); return B; },
      /* a box with rounded (bevelled) edges: centre c, half sizes h, bevel radius b; the bevels carry edge wear */
      box(c, h, b, m, mf) { b = Math.min(b || 0, h[0], h[1], h[2]); if (b < 0.0065) b = 0; const S = hx => b > 0.07 ? [-hx, -hx + 0.3 * b, -hx + b, hx - b, hx - 0.3 * b, hx] : b > 1e-4 ? [-hx, -hx + b, hx - b, hx] : [-hx, hx];   // (a big bevel rounded in two steps, a small one chamfered)
        const ax = [S(h[0]), S(h[1]), S(h[2])];
        for (let f = 0; f < 6; f++) { const k = f >> 1, sg = f & 1 ? 1 : -1, u = (k + 1) % 3, v = (k + 2) % 3, U = ax[u], Vv = ax[v], base = P.length / 3;
          for (let j = 0; j < Vv.length; j++) for (let i = 0; i < U.length; i++) { const q = [0, 0, 0]; q[k] = sg * h[k]; q[u] = U[i]; q[v] = Vv[j];
            const inr = [Math.max(-h[0] + b, Math.min(h[0] - b, q[0])), Math.max(-h[1] + b, Math.min(h[1] - b, q[1])), Math.max(-h[2] + b, Math.min(h[2] - b, q[2]))];
            let d = [q[0] - inr[0], q[1] - inr[1], q[2] - inr[2]]; const l = Math.hypot(d[0], d[1], d[2]); if (l < 1e-6) { d = [0, 0, 0]; d[k] = sg; } else d = [d[0] / l, d[1] / l, d[2] / l];
            const p = b > 1e-4 ? [inr[0] + d[0] * b, inr[1] + d[1] * b, inr[2] + d[2] * b] : q, e = 1 - Math.abs(d[k]);
            vtx([p[0] + c[0], p[1] + c[1], p[2] + c[2]], d, mf ? mf(p, d) : m, Math.min(1, e * 2.2)); }
          const nu = U.length; for (let j = 0; j < Vv.length - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = base + j * nu + i; if (sg > 0) quad(a, a + 1, a + nu + 1, a + nu); else quad(a, a + nu, a + nu + 1, a + 1); } }
        return B; },
      /* an ellipsoid (radii r) or a part of one: polar angle from th0 to th1 (0 = +z pole); seg round, rings down */
      ell(c, r, m, o) { o = o || {}; const seg = sq(o.seg || 16, 6), rings = sq(o.rings || 10, 1), t0 = o.th0 || 0, t1 = o.th1 == null ? Math.PI : o.th1, base = P.length / 3, ph0 = o.ph0 || 0, ph1 = o.ph1 == null ? Math.PI * 2 : o.ph1;
        for (let j = 0; j <= rings; j++) { const th = t0 + (t1 - t0) * j / rings, st = Math.sin(th), ct = Math.cos(th);
          for (let i = 0; i <= seg; i++) { const ph = ph0 + (ph1 - ph0) * i / seg, x = st * Math.cos(ph), y = st * Math.sin(ph), z = ct;
            const e = o.rim && j === rings ? 1 : o.rim && j === rings - 1 ? 0.5 : 0;
            vtx([c[0] + r[0] * x, c[1] + r[1] * y, c[2] + r[2] * z], [x / r[0], y / r[1], z / r[2]], o.mf ? o.mf(x, y, z, j / rings) : m, e); } }
        for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i; quad(a, a + seg + 1, a + seg + 2, a + 1); }
        if (o.cap && t1 < Math.PI - 1e-3) { const zc = Math.cos(t1), rr = Math.sin(t1), cb = vtx([c[0], c[1], c[2] + r[2] * zc], [0, 0, -1], o.capM == null ? m : o.capM, 0), b2 = P.length / 3;
          for (let i = 0; i <= seg; i++) { const ph = ph0 + (ph1 - ph0) * i / seg; vtx([c[0] + r[0] * rr * Math.cos(ph), c[1] + r[1] * rr * Math.sin(ph), c[2] + r[2] * zc], [0, 0, -1], o.capM == null ? m : o.capM, 0.6); }
          for (let i = 0; i < seg; i++) I.push(cb, b2 + i + 1, b2 + i); }
        return B; },
      /* a flat-shaded polygon (a facet): its own vertices, one normal; the edge weight runs from 0 at its centre to 1 at
         its rim (for bright, frosted facet edges) */
      facet(pts, m) { const n = pts.length; let cx = 0, cy = 0, cz = 0; for (const q of pts) { cx += q[0]; cy += q[1]; cz += q[2]; } cx /= n; cy /= n; cz /= n;
        let nx = 0, ny = 0, nz = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
        const nn = [nx, ny, nz], c0 = vtx([cx, cy, cz], nn, m, 0), b0 = P.length / 3; for (const q of pts) vtx(q, nn, m, 1); for (let i = 0; i < n; i++) I.push(c0, b0 + i, b0 + (i + 1) % n); return B; },
      /* a crystal shard from base a to a sharp tip b: n flat sides (hard facets), widest (r) at `belly` of its length,
         flattened to a blade by `thin` across the frame's z (up hint `up`), its tip bent sideways by `bend` */
      crystal(a, b, r, m, o) { o = o || {}; const n = o.n || 5, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]) || 1e-6, th = o.thin == null ? 1 : o.thin, bl = o.belly == null ? 0.3 : o.belly, sd = o.seed || 0, bend = o.bend || 0, r0 = o.base == null ? 0.6 : o.base;
        const jk = o.jit == null ? 0.22 : o.jit, jit = i => 1 + jk * Math.sin(i * 2.7 + sd * 5.3), rot = o.rot == null ? sd * 1.3 : o.rot;
        B.along(a, d, o.up); const ring = (x, rr, yo) => { const R2 = []; for (let i = 0; i < n; i++) { const ph = rot + i / n * Math.PI * 2; R2.push([x, yo + rr * jit(i) * Math.cos(ph), rr * jit(i) * Math.sin(ph) * th]); } return R2; };
        const A0 = ring(0, r * r0, 0), A1 = ring(L * bl, r, bend * L * bl * bl), tip = [L, bend * L, 0];
        // (each facet's vertices carry the place along the shard, base to tip, through AUX: set per vertex by z order here)
        const fac = (pts, ts) => { const n2 = pts.length; let cx = 0, cy = 0, cz = 0, ct = 0; for (let i = 0; i < n2; i++) { cx += pts[i][0]; cy += pts[i][1]; cz += pts[i][2]; ct += ts[i]; } cx /= n2; cy /= n2; cz /= n2; ct /= n2;
          let nx = 0, ny = 0, nz = 0; for (let i = 0; i < n2; i++) { const a2 = pts[i], b2 = pts[(i + 1) % n2]; nx += (a2[1] - b2[1]) * (a2[2] + b2[2]); ny += (a2[2] - b2[2]) * (a2[0] + b2[0]); nz += (a2[0] - b2[0]) * (a2[1] + b2[1]); }
          const nn = [nx, ny, nz]; AUX = 1 - ct; const c0 = vtx([cx, cy, cz], nn, m, 0), b0 = P.length / 3; for (let i = 0; i < n2; i++) { AUX = 1 - ts[i]; vtx(pts[i], nn, m, 1); } for (let i = 0; i < n2; i++) I.push(c0, b0 + i, b0 + (i + 1) % n2); AUX = 1; };
        for (let i = 0; i < n; i++) { const j = (i + 1) % n; fac([A0[i], A0[j], A1[j], A1[i]], [0, 0, bl, bl]); fac([A1[i], A1[j], tip], [bl, bl, 1]); }
        if (o.cap !== false) fac(A0.slice().reverse(), A0.map(() => 0));
        return B.pop(); },
      /* a spike: a faceted, bevelled cone from base a to a sharp tip b (base radius r); its ridges carry edge wear */
      spike(a, b, r, m, o) { o = o || {}; return B.tube(a, b, r, 0.0015, m, { seg: o.seg || 6, cap0: 'flat', cap1: false, edge: 0.7, up: o.up }); },
      sph(c, r, m, seg) { return B.ell(c, [r, r, r], m, { seg: seg || 10, rings: Math.max(4, (seg || 10) >> 1) }); },
      /* a tube from a to b (radii r1, r2), its ends capped: 'round' (a hemisphere), 'flat' or none */
      tube(a, b, r1, r2, m, o) { o = o || {}; const seg = sq(o.seg || 12, 5), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]) || 1e-6;
        B.along(a, d, o.up); const base = P.length / 3, sl = (r1 - r2) / L, nl = 1 / Math.hypot(1, sl), rs = o.rings || 1;
        for (let j = 0; j <= rs; j++) { const u = j / rs, x = L * u, r = r1 + (r2 - r1) * u; for (let i = 0; i <= seg; i++) { const ph = i / seg * Math.PI * 2, cy = Math.cos(ph), sz = Math.sin(ph); vtx([x, r * cy, r * sz], [sl * nl, cy * nl, sz * nl], o.mf ? o.mf(u, ph) : m, o.edge || 0); } }
        for (let j = 0; j < rs; j++) for (let i = 0; i < seg; i++) { const q = base + j * (seg + 1) + i; quad(q, q + 1, q + seg + 2, q + seg + 1); }
        const capE = (x, r, sg, kind) => { if (!kind || r < 1e-4) return; if (kind === 'round') { const b0 = P.length / 3, rr = 3; for (let j = 0; j <= rr; j++) { const t = j / rr * Math.PI / 2, cx = Math.cos(t), sx = Math.sin(t); for (let i = 0; i <= seg; i++) { const ph = i / seg * Math.PI * 2; vtx([x + sg * r * sx, r * cx * Math.cos(ph), r * cx * Math.sin(ph)], [sg * sx, cx * Math.cos(ph), cx * Math.sin(ph)], m, 0); } }
            for (let j = 0; j < rr; j++) for (let i = 0; i < seg; i++) { const q = b0 + j * (seg + 1) + i; if (sg > 0) quad(q, q + 1, q + seg + 2, q + seg + 1); else quad(q, q + seg + 1, q + seg + 2, q + 1); } }
          else { const cc = vtx([x, 0, 0], [sg, 0, 0], o.capM == null ? m : o.capM, 0), b0 = P.length / 3; for (let i = 0; i <= seg; i++) { const ph = i / seg * Math.PI * 2; vtx([x, r * Math.cos(ph), r * Math.sin(ph)], [sg, 0, 0], o.capM == null ? m : o.capM, 0.8); } for (let i = 0; i < seg; i++) { if (sg > 0) I.push(cc, b0 + i, b0 + i + 1); else I.push(cc, b0 + i + 1, b0 + i); } } };
        capE(0, r1, -1, o.cap0 == null ? 'round' : o.cap0); capE(L, r2, 1, o.cap1 == null ? 'round' : o.cap1);
        return B.pop(); },
      /* a torus round the z axis of the frame (centre c, ring radius R, tube radius r) */
      tor(c, R, r, m, o) { o = o || {}; const seg = o.teeth ? o.seg || 24 : sq(o.seg || 24, 6), rs = sq(o.rseg || 8, 4), base = P.length / 3, ph0 = o.ph0 || 0, ph1 = o.ph1 == null ? Math.PI * 2 : o.ph1;
        for (let j = 0; j <= seg; j++) { const ph = ph0 + (ph1 - ph0) * j / seg, cp = Math.cos(ph), sp = Math.sin(ph), rr = R + (o.teeth && (Math.floor(j * o.teeth / seg) & 1) ? o.tooth : 0);
          for (let i = 0; i <= rs; i++) { const t = i / rs * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t); vtx([c[0] + (rr + r * ct) * cp, c[1] + (rr + r * ct) * sp, c[2] + r * st], [ct * cp, ct * sp, st], m, 0.25 + 0.5 * Math.max(0, ct)); } }
        for (let j = 0; j < seg; j++) for (let i = 0; i < rs; i++) { const a = base + j * (rs + 1) + i; quad(a, a + rs + 1, a + rs + 2, a + 1); }
        return B; },
      torX(c, R, r, m, o) { B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], c); B.tor([0, 0, 0], R, r, m, o); return B.pop(); },
      torY(c, R, r, m, o) { B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], c); B.tor([0, 0, 0], R, r, m, o); return B.pop(); },
      torZ(c, R, r, m, o) { return B.tor(c, R, r, m, o); },
      /* a lathe round the frame's x axis: profile [[x, r, material], ...] (an open polyline; a material change is made
         by repeating a point with the new material, so no triangle mixes two materials) */
      lathe(prof, m, o) { o = o || {}; const seg = sq(o.seg || 20, 6), base = P.length / 3, n = prof.length, mt = j => prof[j][2] == null ? m : prof[j][2];
        const same = (a, b) => Math.abs(prof[a][0] - prof[b][0]) + Math.abs(prof[a][1] - prof[b][1]) < 1e-7;
        for (let j = 0; j < n; j++) { let ja = j - 1, jb = j + 1; while (ja >= 0 && same(ja, j)) ja--; while (jb < n && same(jb, j)) jb++;
          if (ja >= 0 && mt(ja) !== mt(j) && jb < n) ja = j; if (jb < n && mt(jb) !== mt(j) && ja >= 0 && ja !== j) jb = j;
          const pa = prof[Math.max(0, ja)], pb = prof[Math.min(n - 1, jb)], dx = pb[0] - pa[0], dr = pb[1] - pa[1], l = Math.hypot(dx, dr) || 1, nx = -dr / l, nr = dx / l;
          for (let i = 0; i <= seg; i++) { const ph = i / seg * Math.PI * 2, cy = Math.cos(ph), sz = Math.sin(ph); vtx([prof[j][0], prof[j][1] * cy, prof[j][1] * sz], [nx, nr * cy, nr * sz], mt(j), o.edge ? o.edge(j) : 0); } }
        for (let j = 0; j < n - 1; j++) { if (same(j, j + 1)) continue; for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i; quad(a, a + 1, a + seg + 2, a + seg + 1); } }
        return B; },
      /* a parametric surface: pos(u, v) for u, v in [0, 1] (nu x nv cells), m(u, v), e(u, v); normals from the grid */
      surf(pos, nu, nv, m, o) { o = o || {}; const base = P.length / 3, G = [];
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) G.push(pos(i / nu, j / nv));
        const at = (i, j) => G[Math.max(0, Math.min(nv, j)) * (nu + 1) + Math.max(0, Math.min(nu, i))];
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = at(i + 1, j), b = at(i - 1, j), c2 = at(i, j + 1), d = at(i, j - 1), du = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dv = [c2[0] - d[0], c2[1] - d[1], c2[2] - d[2]];
          let n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]]; if (o.flip) n = [-n[0], -n[1], -n[2]];
          const ax0 = AUX; if (o.a) AUX = o.a(i / nu, j / nv); vtx(at(i, j), n, m(i / nu, j / nv), o.e ? o.e(i / nu, j / nv) : 0); AUX = ax0; }   // (o.e: the second attribute; o.a: the third, else the current AUX)
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i; if (o.flip) quad(a, a + nu + 1, a + nu + 2, a + 1); else quad(a, a + 1, a + nu + 2, a + nu + 1); }
        return B; },
      /* an outline (2D points in the frame's x-y plane, star-shaped about its centroid) extruded along z from z0 to z1;
         the faces bevelled by b (the face inset, the sides chamfered) */
      prism(pts, z0, z1, m, o) { o = o || {}; const n = pts.length, b = o.b || 0, cx = pts.reduce((s, p) => s + p[0], 0) / n, cy = pts.reduce((s, p) => s + p[1], 0) / n;
        const ins = (p, k) => { const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1; return [p[0] - dx / l * k, p[1] - dy / l * k]; };
        const face = (z, sg, mm) => { const c0 = vtx([cx, cy, z], [0, 0, sg], mm, 0), b0 = P.length / 3; for (let i = 0; i < n; i++) { const q = ins(pts[i], b); vtx([q[0], q[1], z], [0, 0, sg], o.mf ? o.mf(q[0], q[1], z) : mm, 0); } for (let i = 0; i < n; i++) { const a = b0 + i, c2 = b0 + (i + 1) % n; if (sg > 0) I.push(c0, a, c2); else I.push(c0, c2, a); } return b0; };
        const zz0 = z0 + (b ? b : 0), zz1 = z1 - (b ? b : 0);
        const f1 = face(z1, 1, m), f0 = o.back === false ? -1 : face(z0, -1, o.backM == null ? m : o.backM);
        const ring = (z, k, nz) => { const r0 = P.length / 3; for (let i = 0; i < n; i++) { const p = ins(pts[i], k), pp = pts[(i + n - 1) % n], pn = pts[(i + 1) % n]; let tx = pn[0] - pp[0], ty = pn[1] - pp[1]; const l = Math.hypot(tx, ty) || 1; const nx = ty / l, ny = -tx / l; const sgn = ((p[0] - cx) * nx + (p[1] - cy) * ny) < 0 ? -1 : 1; vtx([p[0], p[1], z], [nx * sgn, ny * sgn, nz], o.sideM == null ? m : o.sideM, 1); } return r0; };
        const rings = b ? [ring(z1, b, 0.7), ring(zz1, 0, 0), ring(zz0, 0, 0), ring(z0, b, -0.7)] : [ring(z1, 0, 0), ring(z0, 0, 0)];
        for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const a = rings[r] + i, c2 = rings[r] + (i + 1) % n, d = rings[r + 1] + (i + 1) % n, e = rings[r + 1] + i; quad(a, e, d, c2); }
        if (b) { for (let i = 0; i < n; i++) { const a = f1 + i, c2 = f1 + (i + 1) % n; quad(a, c2, rings[0] + (i + 1) % n, rings[0] + i); } if (f0 >= 0) for (let i = 0; i < n; i++) { const a = f0 + i, c2 = f0 + (i + 1) % n; quad(a, rings[3] + i, rings[3] + (i + 1) % n, c2); } }
        return B; },
      /* the finished mesh (typed arrays) */
      aux(v) { AUX = v == null ? 1 : v; return B; },   /* (v561 WP) set the third attribute for the primitives that follow */
      done() { const nv = P.length / 3; return { pos: new Float32Array(P), nrm: new Float32Array(N), att: new Float32Array(A), idx: nv > 65535 ? new Uint32Array(I) : new Uint16Array(I), nv, ntri: I.length / 3, gl: null }; },
      get nv() { return P.length / 3; },
    };
    return B;
  }

  /* ================= the renderer ================= */
  let lostT = 0, gl = null, cv = null, prog = null, failed = false, lost = false, isGL2 = false, soft = false, U = {}, AT = {}, gen = 0, ext32 = null;
  const VS = `
attribute vec3 aP; attribute vec3 aN; attribute vec3 aA;
uniform vec3 uR0, uR1, uR2, uT, uPX, uPY, uPD, uOutV; uniform vec4 uCl;
varying vec3 vW, vN, vL, vNL, vA;
void main() {
  vec3 w = uR0 * aP.x + uR1 * aP.y + uR2 * aP.z + uT;
  vW = w; vN = uR0 * aN.x + uR1 * aN.y + uR2 * aN.z; vL = aP; vNL = aN; vA = aA;
  vec4 p = vec4(dot(w, uPX) * uCl.x + uCl.y, dot(w, uPY) * uCl.z + uCl.w, 0.5 - dot(w, uPD) * 0.06, 1.0);
  if (uOutV.z > 0.0) { vec2 d = vec2(dot(vN, uPX), dot(vN, uPY)); float l = length(d); if (l > 1e-5) p.xy += d / l * vec2(uOutV.x, -uOutV.y); p.z += uOutV.z; }   // (the outline pass: the hull pushed out a fixed number of pixels along the normal as seen, and back in depth)
  gl_Position = p;
}`;
  const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vW, vN, vL, vNL, vA;
uniform vec3 uV, uLK, uLS, uLR, uUP;
uniform float uGlow, uAlpha, uKind, uLow, uWear, uFx, uGlow2, uSpill, uTime; uniform vec4 uOutF; uniform vec3 uClip;
uniform vec3 uRim, uAmb; uniform vec3 uM0, uM1, uM2; uniform vec4 uOcc[12]; uniform float uNOcc;   // (uOcc: analytic occluders, spheres posed with the model: occlusion and soft key-light shadows between its parts)   // (uM*: the part's axes, for normal detail made in its own frame)
float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = p - i; vec2 u = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), u.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0, 1.0)), u.x), u.y); }
float hrt(vec2 p) { p = vec2(p.x * 1.05, p.y * 1.05 + 0.1); float a = dot(p, p) - 1.0; return a * a * a - p.x * p.x * p.y * p.y * p.y; }   // (the heart curve, y up: < 0 inside)
float occAO(vec3 p, vec3 nr) { float o = 1.0; for (int i = 0; i < 12; i++) { if (float(i) >= uNOcc) break; vec4 s = uOcc[i]; vec3 d = s.xyz - p; float l = length(d); if (l < s.w * 1.02) continue; float h = l / s.w; o *= 1.0 - clamp(max(0.0, dot(nr, d / l)) / (h * h), 0.0, 0.9); } return o; }
float occSH(vec3 p, vec3 rd) { float sh = 1.0; for (int i = 0; i < 12; i++) { if (float(i) >= uNOcc) break; vec4 s = uOcc[i]; vec3 oc = p - s.xyz; float b = dot(oc, rd), c = dot(oc, oc) - s.w * s.w; if (c < 0.0) continue; float h = b * b - c, d = sqrt(max(0.0, s.w * s.w - h)) - s.w, t = -b - sqrt(max(h, 0.0)); if (t > 0.0) sh = min(sh, smoothstep(0.0, 1.0, 2.5 * 4.0 * d / t)); } return sh; }
float tone5(float v) { v = max(0.0, v); return v * (1.0 + v / 5.5) / (1.0 + v); }   // (the Beast's 2D tone curve)
float tone(float v) { v = max(0.0, v); return v * (1.0 + v / 6.0) / (1.0 + v); }
float env(vec3 r, float rough, out float ec) {
  float up = dot(r, uUP);
  float e = up >= 0.0 ? 0.18 + 0.48 * pow(up, 1.2) : 0.13 + 0.06 * (1.0 + up);
  float hz = (up - 0.1) / (0.035 + rough * 0.3); e += 0.55 * exp(-hz * hz) / (1.0 + rough * 2.0);
  float w = 0.05 + rough * 0.32, sb = dot(r, uLS); e += 3.3 * smoothstep(1.0 - 2.6 * w, 1.0 - 0.25 * w, sb) / (1.0 + rough * 2.5);
  float rr = dot(r, uLR); ec = smoothstep(0.62 - w * 1.5, 0.97 - w * 0.5, rr) / (1.0 + rough * 2.0);
  return e;
}
// (v559 LM: LV-MAT) the engraving's height 0..1 at a pattern point: six-armed snowflakes framed by a ring in some cells, rune strokes in others, smooth profiles (their slope lights the groove)
float lvEng(vec2 q) { vec2 ce = floor(q) + 0.5, d = q - ce; float r = length(d), a = atan(d.y, d.x), pk = step(0.45, hs(floor(q) + 1.7));
  float arm = abs(fract(a * 0.95493 + 0.5) - 0.5) * r * 1.0472, br = abs(fract((a + 0.5236) * 0.95493 + 0.5) - 0.5) * r * 1.0472;
  float flk = max(max(smoothstep(0.034, 0.012, arm) * smoothstep(0.38, 0.33, r), smoothstep(0.026, 0.008, br) * smoothstep(0.15, 0.19, r) * smoothstep(0.31, 0.27, r)), smoothstep(0.028, 0.008, abs(r - 0.44))) * pk;
  float fy = fract(q.y), rn = smoothstep(0.07, 0.03, abs(fract(q.x * 2.0 + 0.3 * sin(q.y * 6.0)) - 0.5) - 0.42) * step(0.6, hs(floor(q * vec2(2.0, 1.0)))) * smoothstep(0.0, 0.12, fy) * smoothstep(1.0, 0.88, fy) * (1.0 - pk);
  return max(flk, rn * 0.8); }
// cel shading (ids 30..35): three designed bands (shadow, midtone, light) with soft joins, and a little gradient inside
// each so a curved surface keeps its volume; lit returns 0 shadow .. 0.5 midtone .. 1 light
vec3 cel3(vec3 sh, vec3 md, vec3 li, vec3 n, out float lit) {
  float hm = 0.5 + 0.5 * dot(n, uUP), x = dot(n, uLK) * 0.8 + (hm - 0.5) * 0.3, b = 0.5 * smoothstep(0.02, 0.09, x) + 0.5 * smoothstep(0.5, 0.57, x); lit = b;   // (a clear shadow band, a crisp light band)
  vec3 c = b < 0.5 ? mix(sh, md, b * 2.0) : mix(md, li, b * 2.0 - 1.0); return c * (0.84 + 0.24 * hm + 0.12 * clamp(x, -1.0, 1.0)) * uAmb; }
float celSpec(vec3 n, float tight) { vec3 hh = normalize(uLK + uV); return smoothstep(tight, tight + 0.012, dot(n, hh)); }
vec3 celRim(vec3 n) { float ndv = max(0.0, dot(n, uV)); return smoothstep(0.62, 0.72, 1.0 - ndv) * max(0.0, dot(n, uLR) + 0.3) * uRim * 0.22; }
// soft plant tissue (petals, leaves, tentacles): wrapped key light, sky/ground ambient, light coming through from behind
// (trans), a broad or tight highlight (gloss, glossK), the rim light
vec3 petalLit(vec3 alb, vec3 n, vec3 trans, float gloss, float glossK) {
  float ndl = dot(n, uLK), wrap = max(0.0, (ndl + 0.45) / 1.45), ndv = max(0.0, dot(n, uV)), hm = 0.5 + 0.5 * dot(n, uUP);
  vec3 amb = mix(vec3(0.22, 0.16, 0.26), vec3(0.66, 0.64, 0.8), hm) * uAmb;
  float back = max(0.0, -ndl) * (0.45 + 0.55 * pow(max(0.0, dot(uV, -uLK)), 2.0));
  vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh));
  vec3 c = alb * (wrap * vec3(1.5, 1.42, 1.36) + amb) + trans * (back * 0.95 + 0.1 * (1.0 - wrap));
  c += pow(nh, gloss) * glossK * max(0.0, ndl + 0.2) * vec3(1.0, 0.98, 0.95);
  c += pow(1.0 - ndv, 3.0) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.35;
  return c; }
// (uFx: a frost that cracks across every surface - a summon freezing over as it leaves)
vec3 frostFx(vec3 c, vec3 L) { if (uFx <= 0.0) return c; float w = vn(L.xy * 5.0 + L.z * 3.0), c1 = abs(fract(dot(L, vec3(4.3, 2.9, 3.7)) + w * 1.8) - 0.5), c2 = abs(fract(dot(L, vec3(-3.1, 5.2, 2.2)) + w * 1.4) - 0.5);
  float k = smoothstep(0.5 * uFx, 0.0, min(c1, c2)) * min(1.0, uFx * 2.0); return mix(c, vec3(0.82, 0.93, 1.05) * (0.7 + 0.5 * w), min(1.0, k + uFx * uFx * 0.6)); }
/*<LB-FN v474 LB: the Library bosses' patterns (LB-LIB-MAT, 20zea/20zfa/20zga): fbm; cells (the nearest two distances: leather's pebbled grain); a segment's distance; a cover's gilt tooling (st across the cover 0..1; k 0 a volume: the fillet frame, a dotted band, studs, the lozenge; k 2 the head: the eye sigil)>*/
float lbF(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
vec2 lbC(vec2 p) { vec2 i = floor(p), f = p - i; float d1 = 8.0, d2 = 8.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = vec2(hs(i + g), hs(i + g + 17.3)); float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return vec2(d1, d2); }
float lbSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
float lbTool(vec2 st, float k) { vec2 c = abs(st - 0.5); float bx = max(c.x, c.y), m = smoothstep(0.016, 0.007, abs(bx - 0.4)); m = max(m, smoothstep(0.008, 0.003, abs(bx - 0.335)));
  float al = c.x > c.y ? st.y : st.x; m = max(m, smoothstep(0.35, 0.22, length(vec2(fract(al * 22.0) - 0.5, (bx - 0.368) * 22.0))) * step(abs(bx - 0.368), 0.03));
  m = max(m, smoothstep(0.04, 0.028, length(c - vec2(0.4))));
  if (k < 1.0) { float dia = (c.x + c.y) / 0.25; m = max(m, smoothstep(0.08, 0.035, abs(dia - 1.0))); m = max(m, smoothstep(0.06, 0.045, length(c))); m = max(m, smoothstep(0.07, 0.03, abs((c.x + c.y) / 0.14 - 1.0)) * 0.85);
    for (int i = 0; i < 2; i++) { vec2 dd = i == 0 ? vec2(0.21, 0.0) : vec2(0.0, 0.21); m = max(m, smoothstep(0.03, 0.018, length(c - dd) - 0.01)); } }
  else { vec2 e = (st - vec2(0.55, 0.5)) / vec2(0.27, 0.15); m = max(m, smoothstep(0.16, 0.06, abs(length(e) - 1.0))); float pr = length((st - vec2(0.56, 0.5)) * vec2(1.0, 0.75)); m = max(m, smoothstep(0.075, 0.06, pr)); m = max(m, smoothstep(0.012, 0.0, abs(pr - 0.1) - 0.006) * 0.8); }
  return m; }
float lbScr(vec2 p) { float d = 9.0; for (int k = 0; k < 2; k++) { vec2 q = vec2(p.x, k == 0 ? p.y : -p.y);   /* (v474b LB: Vellum's shoulder scrollwork, both sides: its distance, sampled thrice for the raised gilt's slope) */
    d = min(d, lbSeg(q, vec2(1.05, 1.55), vec2(0.55, 1.5))); d = min(d, lbSeg(q, vec2(0.55, 1.5), vec2(-0.2, 1.22))); d = min(d, lbSeg(q, vec2(-0.2, 1.22), vec2(-0.9, 0.82))); d = min(d, lbSeg(q, vec2(-0.9, 0.82), vec2(-1.45, 0.42)));
    vec2 c0 = q - vec2(0.82, 1.18); float ang = atan(c0.y, c0.x) / 6.28318 + 0.5, rs = 0.28 - ang * 0.16; d = min(d, abs(length(c0) - rs) + step(0.88, ang) * 9.0); } return d; }
/* (v475f SY: Syllax's raised gilt tooling as a height (0 the leather, 1 the top of the gilt): syR a fillet's rounded profile (d from its
   middle, w its half-width), syF a filled shape's dome (sd its signed distance), syL a leaf's distance; syTool the cover's design in
   true proportion (q: x along the book -A..A, y across -0.5..0.5): a bold fillet frame and a fine one, corner fleurons (a stud, three
   leaves), on a volume the lozenge (a bold band, a fine line, beads at its points, a small diamond round the boss), on the head (hd 1)
   the 2D's eye sigil; syText a written page's ink (st 0..1)) */
float syR(float d, float w) { float u = clamp(d / w, 0.0, 1.0); return (1.0 - u * u * u) * smoothstep(1.0, 0.8, u); }
float syF(float sd, float r) { return sqrt(clamp(-sd / r, 0.0, 1.0)) * smoothstep(0.0, -0.004, sd); }
float syL(vec2 p, vec2 c, vec2 dr, float l, float w) { vec2 d = p - c, q = vec2(dot(d, dr), dot(d, vec2(-dr.y, dr.x))); return (length(q / vec2(l, w)) - 1.0) * w; }
float syTool(vec2 q, float A, float hd) { vec2 p = abs(q); float h = syR(abs(max(p.x - (A - 0.07), p.y - 0.43)), 0.019);
  h = max(h, 0.8 * syR(abs(max(p.x - (A - 0.112), p.y - 0.388)), 0.0075));
  vec2 c = vec2(A - 0.148, 0.352), dg = vec2(-0.7071), d1 = normalize(vec2(-1.0, -0.2)), d2 = normalize(vec2(-0.2, -1.0));
  h = max(h, syF(length(p - c) - 0.022, 0.022)); h = max(h, syF(syL(p, c + dg * 0.07, dg, 0.052, 0.02), 0.016));
  h = max(h, syF(syL(p, c + d1 * 0.05, d1, 0.036, 0.013), 0.011)); h = max(h, syF(syL(p, c + d2 * 0.05, d2, 0.036, 0.013), 0.011));
  if (hd < 0.5) { float hx = max(0.12, A - 0.19), hy = 0.31, k = hx * hy / sqrt(hx * hx + hy * hy), dd = (p.x / hx + p.y / hy - 1.0) * k;
    h = max(h, syR(abs(dd), 0.024)); h = max(h, 0.8 * syR(abs(dd + 0.052), 0.0075));
    h = max(h, syF(length(p - vec2(hx + 0.036, 0.0)) - 0.018, 0.018)); h = max(h, syF(length(p - vec2(0.0, hy + 0.036)) - 0.018, 0.018));
    h = max(h, 0.85 * syR(abs((p.x / hx + p.y / hy - 0.4) * k), 0.0095)); }
  else { float ex = A * 0.55, ey = 0.15, R = (ex * ex + ey * ey) / (2.0 * ey), sd = length(vec2(p.x, p.y + R - ey)) - R, pr = length(q);   // (the almond along the lid, upright on the screen as the 2D's)
    h = max(h, syR(abs(sd), 0.022)); h = max(h, syF(pr - 0.058, 0.05)); h = max(h, 0.85 * syR(abs(pr - 0.1), 0.0085)); }
  return h; }
float syText(vec2 st, float sd) { float rows = st.y * 13.0, row = floor(rows), fr = fract(rows), sh = step(0.82, hs(vec2(row, 5.0 + sd)));
  float inm = step(0.1, st.y) * step(st.y, 0.9) * step(0.1, st.x) * step(st.x, 0.9 - 0.3 * sh), wd = st.x * 5.5 + hs(vec2(row, 1.3 + sd)) * 3.0;
  return step(0.2, fract(wd)) * smoothstep(0.3, 0.18, abs(fr - 0.5)) * inm * (0.65 + 0.35 * vn(vec2(st.x * 90.0, row))); }
/*</LB-FN>*/
/*<MD-FN v450 MD: Moby Dick's skin (20k7q): a gaussian; its inner stars, a drifting field of star points in surface cells with the constellation lines joining neighbours (x the stars, y the lines, z the cell's hash)>*/
float mdG(float x) { return exp(-x * x); }
float mdSL(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
vec2 mdSP(vec2 ci) { return vec2(0.2) + 0.6 * vec2(hs(ci + 1.3), hs(ci + 2.7)); }
float mdOn(vec2 ci) { return step(0.52, hs(ci)); }
vec3 mdStars(vec2 g, float t) { vec2 ci = floor(g), f = g - ci, sp = mdSP(ci); float on = mdOn(ci), b = hs(ci + 5.1), ln = 0.0, d2 = dot(f - sp, f - sp);
  float st = on * (exp(-d2 * (110.0 + 240.0 * b)) + 0.14 * exp(-d2 * 16.0)) * (0.72 + 0.28 * sin(t * (1.3 + 2.0 * b) + b * 40.0)) * (0.6 + b);
  vec2 cR = ci + vec2(1.0, 0.0), cU = ci + vec2(0.0, 1.0), cL = ci - vec2(1.0, 0.0), cD = ci - vec2(0.0, 1.0);
  if (on > 0.5) {
    if (mdOn(cR) > 0.5 && hs(ci + 9.1) > 0.55) ln = max(ln, mdG(mdSL(f, sp, vec2(1.0, 0.0) + mdSP(cR)) / 0.035));
    if (mdOn(cU) > 0.5 && hs(ci + 4.4) > 0.62) ln = max(ln, mdG(mdSL(f, sp, vec2(0.0, 1.0) + mdSP(cU)) / 0.035));
    if (mdOn(cL) > 0.5 && hs(cL + 9.1) > 0.55) ln = max(ln, mdG(mdSL(f, vec2(-1.0, 0.0) + mdSP(cL), sp) / 0.035));
    if (mdOn(cD) > 0.5 && hs(cD + 4.4) > 0.62) ln = max(ln, mdG(mdSL(f, vec2(0.0, -1.0) + mdSP(cD), sp) / 0.035)); }
  return vec3(st, ln, b); }
/*</MD-FN>*/
/*<TG-FN v479 TG: Pocket Town's ground (24c3-hub-ground-gl.js, TG-GROUND-MAT 1200..1229): a sin-free hash and value noise for world-sized coordinates (world px; sin() hashes lose precision there on phones), cells (x the gap to the nearest border in cell units, y/z the cell's hashes, w the distance to its centre; j the jitter), the grass (soft blades, pools, clover, small flowers), the town's soft sun (from the west-north-west, high; a cool sky fill, a little front fill on faces turned to the viewer)>*/
float tgH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float tgN(vec2 p) { vec2 i = mod(floor(p), 1024.0), f = fract(p), u = f * f * (3.0 - 2.0 * f), j = mod(i + 1.0, 1024.0); return mix(mix(tgH(i), tgH(vec2(j.x, i.y)), u.x), mix(tgH(vec2(i.x, j.y)), tgH(j), u.x), u.y); }
float tgF(vec2 p) { return tgN(p) * 0.5 + tgN(p * 2.03 + 7.1) * 0.3 + tgN(p * 4.07 + 3.3) * 0.2; }
vec4 tgV(vec2 p, float j) { vec2 i = floor(p), f = p - i, id = i; float d1 = 9.0, d2 = 9.0;
  for (int y = -1; y <= 1; y++) { for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), c = mod(i + g, 1024.0), d = g + vec2(tgH(c), tgH(c + 17.31)) * j + (1.0 - j) * 0.5 - f; float l = dot(d, d); if (l < d1) { d2 = d1; d1 = l; id = c; } else if (l < d2) { d2 = l; } } }
  return vec4((sqrt(d2) - sqrt(d1)) * 0.5, tgH(id + 3.1), tgH(id + 9.7), sqrt(d1)); }
vec3 tgLit(vec3 a, vec3 n, float ao) { float d = max(0.0, dot(n, vec3(-0.574, -0.313, 0.757))); vec3 am = mix(vec3(0.5, 0.53, 0.6), vec3(0.6, 0.62, 0.66), clamp(n.z, 0.0, 1.0)) + vec3(0.22, 0.2, 0.16) * max(0.0, n.y);
  return a * (am * ao + vec3(0.55, 0.5, 0.41) * d * (0.5 + 0.5 * ao)); }
vec3 tgGrass(vec2 p, vec3 T, float fl) {
  float f1 = tgF(p / 190.0), f2 = tgN(p / 26.0), f3 = tgN(p / 9.0 + 4.0);
  vec3 c = vec3(0.43, 0.69, 0.37) * (0.96 + 0.07 * f2 + 0.03 * f3);
  c = mix(c, vec3(0.62, 0.83, 0.5), smoothstep(0.52, 0.8, f1) * 0.5); c = mix(c, vec3(0.3, 0.53, 0.31), smoothstep(0.42, 0.2, f1) * 0.32); c *= T;
  vec3 g = c * vec3(0.9, 0.93, 0.91); vec2 gi = floor(p / vec2(6.0, 5.0));
  for (int yy = 0; yy <= 2; yy++) { for (int xx = -1; xx <= 1; xx++) { vec2 cc = gi + vec2(float(xx), float(yy)), ci = mod(cc, 1024.0); float h = tgH(ci);
      vec2 b = (cc + vec2(tgH(ci + 1.7), tgH(ci + 5.3))) * vec2(6.0, 5.0), ba = vec2((tgH(ci + 8.1) - 0.5) * 5.0, -(4.5 + 6.5 * tgH(ci + 2.9) * (0.75 + 0.5 * f2))), pa = p - b;
      float t = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0), d = length(pa - ba * t), w = mix(1.3, 0.25, t * t), A = smoothstep(w + 0.45, w - 0.15, d);
      if (A > 0.0) { vec3 bc = c * mix(0.87, 1.09, t) * (0.95 + 0.1 * tgH(ci + 4.4)) + vec3(0.03, 0.05, 0.02) * t * t * (0.4 + h); g = mix(g, bc, A); } } }
  vec2 fc = floor(p / 23.0), fp = mod(fc, 1024.0); float fh = tgH(fp + 11.1);
  if (fh < 0.05 * fl) { vec2 o = (fc + 0.3 + 0.4 * vec2(tgH(fp + 2.2), tgH(fp + 6.6))) * 23.0; float k3 = floor(tgH(fp + 9.9) * 4.0);
    vec3 fcol = k3 < 1.0 ? vec3(1.0, 0.98, 0.95) : k3 < 2.0 ? vec3(1.0, 0.89, 0.48) : k3 < 3.0 ? vec3(0.79, 0.66, 0.94) : vec3(1.0, 0.7, 0.82);
    for (int i = 0; i < 3; i++) { float fi = float(i); vec2 q = o + vec2(cos(fi * 2.1 + fh * 30.0), sin(fi * 2.1 + fh * 30.0) * 0.7) * 3.2; float dd = length(p - q);
      g = mix(g, c * 0.62, smoothstep(2.6, 1.6, length(p - q - vec2(0.6, 0.9))) * 0.5); g = mix(g, fcol, smoothstep(1.9, 1.25, dd)); g = mix(g, vec3(1.0, 0.82, 0.32), smoothstep(0.65, 0.3, dd)); } }
  else if (fh > 1.0 - 0.035 * fl) { vec2 o = (fc + 0.5) * 23.0; for (int i = 0; i < 3; i++) { float a = float(i) * 2.094 + fh * 9.0; g = mix(g, vec3(0.47, 0.75, 0.38) * T, smoothstep(1.9, 1.3, length(p - o - vec2(cos(a), sin(a) * 0.75) * 1.6))); } }
  return g * (1.03 + 0.08 * smoothstep(0.62, 0.85, tgN(p / 48.0 + 9.0))); }
// a stone's face in a wall or a step (u along, v up, px): rounded rubble in courses; x its relief 0..1, y/z the stone's hashes, w the joint
vec4 tgStone(vec2 q, vec2 sz) { vec4 v = tgV(q / sz, 0.72); float gap = v.x * min(sz.x, sz.y); return vec4(smoothstep(0.12, 1.7, gap) * (0.9 + 0.1 * v.z), v.y, v.z, gap); }
/*</TG-FN>*/
void main() {
  if (uClip.x > 0.5) { if (vW.z < uClip.y) discard; if (vW.z < uClip.y + uClip.z) { float wl = 1.0 - (vW.z - uClip.y) / uClip.z; gl_FragColor = vec4(mix(vec3(0.35, 0.9, 1.0), vec3(1.0), wl * wl) * uAlpha, uAlpha); return; } }   // (S.clip: nothing below a level; a bright waterline band just above the cut)
  if (uOutF.a > 0.0) { gl_FragColor = vec4(uOutF.rgb * uAlpha, uAlpha); return; }
  int id = int(vA.x + 0.5); float edge = vA.y, ao = vA.z;
  vec3 n = normalize(vN); if (dot(n, uV) < -0.02) n = -n;   // (a surface seen from inside, a thin shell: face the viewer)
  vec3 L = vL, NL = normalize(vNL);
  /*<TG-GROUND-MAT ids 1200..1229 (v479 TG: 24c3-hub-ground-gl.js, Pocket Town's ground rendered into its chunk pictures once per zoom). A standalone block (separate ifs inside; it always returns). Hand-built meshes in world px (vL: x east, y south, z up); a flat surface's aN carries its pattern payload (vNL), a solid one's its true normal; vA.y an edge value, vA.z an aux. Lit by the town's soft sun (tgLit); an alpha under 1 feathers an edge over what was drawn before it.
     1200 grass (payload: the district's colour drift, a multiplier); 1201 a flagstone path (edge: |across| / half width), .1 packed earth, .2 the cottage yard (payload from its centre, half width; aux half height); 1202 the plaza's ring paving (payload from its centre); 1203 a retaining wall (payload its outward normal, aux its top), .1 its coping (payload the face's normal, aux the edge's angle); 1204 stairs (edge: a tread's back 0 .. nose 1; aux 2: a riser, its edge 0 under the nose .. 1 its foot), .1 their side walls, .2 a flight seen from its side (payload: along it downhill, a step's length); 1205 the river (payload along, across, half width; banks past it), .2 the fountain basin's water (payload the unit disc); 1206 a bridge's deck (edge across 0..1), .1 parapets, .2 posts, .3 the deck's end; 1207 planks along x, .1 along y, .2 a piling / post, .3 rope; 1208 the farm's apron, .1 a tilled bed (payload from the plot's foot; edge 1 its front face), .2 the runnel (payload from its west end, across), .4 the stone edging; 1209 the dojo court's raked gravel (payload from its centre), .1 its timber frame; 1210 the sanctuary's ring floor, .1 its walk; 1211 the lookout's flagged circle; 1212 a flower patch (payload the unit disc, seed), .1 the orchard's grass and fallen fruit; 1213 the hedge past the map's north edge (payload its normal)>*/
  if (id >= 1200 && id <= 1229) {
    int sk = int((vA.x - float(id)) * 10.0 + 0.5); vec3 W = vL, P = vNL; float e = vA.y, ax = vA.z, tA = 1.0, oc = 1.0; vec3 a = vec3(0.5), nn = vec3(0.0, 0.0, 1.0);
    if (id == 1200) a = tgGrass(W.xy, P, 1.0);
    if (id == 1201) { float nz = tgN(W.xy / 9.0);
      if (sk == 1) { vec4 v = tgV(W.xy / 5.5, 0.9); float peb = smoothstep(0.34, 0.2, v.w) * step(0.76, v.y), f = tgF(W.xy / 24.0), pvx = tgV((W.xy + vec2(0.6)) / 5.5, 0.9).w;
        a = mix(vec3(0.69, 0.56, 0.38), vec3(0.8, 0.69, 0.53), smoothstep(0.75, 0.15, e)) * (0.9 + 0.16 * f + 0.06 * nz);
        a = mix(a, mix(vec3(0.66, 0.56, 0.44), vec3(0.89, 0.83, 0.7), v.z) * (1.0 + (pvx - v.w) * 2.0), peb); oc = 1.0 - smoothstep(0.42, 0.34, v.w) * (1.0 - peb) * step(0.64, v.y) * 0.3;
        a = mix(a, tgGrass(W.xy, vec3(1.0), 0.0), smoothstep(0.8, 1.02, e + 0.24 * (tgN(W.xy / 6.0) - 0.5)) * 0.9);
        tA = smoothstep(1.1, 0.97, e + 0.12 * (nz - 0.5)); }
      else { float ed = e; if (sk == 2) { float sd = length(max(abs(P.xy) - vec2(P.z - 14.0, ax - 14.0), 0.0)) - 14.0; ed = clamp(1.0 + sd / 14.0, 0.0, 1.2); }
        float sz = 17.0; vec4 v = tgV(W.xy / sz, 0.85); float h0 = smoothstep(0.2, 2.4, v.x * sz), hx = smoothstep(0.2, 2.4, tgV((W.xy + vec2(0.7, 0.0)) / sz, 0.85).x * sz), hy = smoothstep(0.2, 2.4, tgV((W.xy + vec2(0.0, 0.7)) / sz, 0.85).x * sz);
        float wear = smoothstep(0.6, 0.1, ed); nn = normalize(vec3(h0 - hx, h0 - hy, 0.75 + wear * 0.5));
        vec3 st0 = mix(mix(vec3(0.82, 0.78, 0.7), vec3(0.78, 0.76, 0.71), step(0.33, v.y)), vec3(0.85, 0.8, 0.69), step(0.7, v.y)) * (0.9 + 0.18 * v.z) * (0.95 + 0.08 * nz); st0 = mix(st0, st0 * 1.07 + 0.03, wear * 0.6);
        float moss = smoothstep(0.72, 1.0, ed + 0.3 * (tgF(W.xy / 30.0) - 0.5)); vec3 mo = mix(vec3(0.66, 0.6, 0.5) * (0.88 + 0.16 * nz), vec3(0.42, 0.6, 0.33), moss);
        a = mix(mo, st0, smoothstep(0.15, 0.8, h0)); oc = 0.86 + 0.14 * h0; a = mix(a, vec3(0.47, 0.64, 0.36), moss * smoothstep(0.75, 0.3, h0) * 0.5);
        a = mix(a, vec3(0.72, 0.76, 0.5), smoothstep(0.86, 0.9, tgN(W.xy / 2.2 + v.yz * 40.0)) * step(0.5, h0) * 0.45);
        if (v.z > 0.8) a *= 1.0 - smoothstep(0.035, 0.0, abs(tgN(W.xy / 6.0 + v.y * 50.0) - 0.5)) * 0.35 * h0;
        tA = smoothstep(1.1, 0.95, ed + 0.12 * (nz - 0.5)); } }
    if (id == 1202) { vec2 d = vec2(P.x, P.y * 1.15); float rr = length(d) / 230.0, nz = tgN(W.xy / 6.0);
      if (rr > 1.0) { a = vec3(0.24, 0.18, 0.12); tA = 0.24 * smoothstep(1.06, 1.0, rr); }
      else if (rr > 0.966) { float an = atan(d.y, d.x), j = min(fract(an / 6.2832 * 90.0), 1.0 - fract(an / 6.2832 * 90.0)) * 2.0; a = vec3(0.73, 0.65, 0.54) * (0.94 + 0.08 * nz) * mix(0.72, 1.0, smoothstep(0.0, 0.12, j)); nn = normalize(vec3(d / max(length(d), 1.0) * (rr < 0.983 ? -0.45 : 0.45), 1.0)); }
      else { float ring = floor(rr * 11.0) + 1.0, fr = fract(rr * 11.0), rw = 230.0 / 11.0, nseg = max(8.0, floor(6.5 * ring + 0.5)), an = atan(d.y, d.x) + (mod(ring, 2.0) > 0.5 ? 0.08 : 0.0), sg = an / 6.2832 * nseg + nseg, si = floor(sg), fa = fract(sg);
        float dr = min(fr, 1.0 - fr) * rw, da = min(fa, 1.0 - fa) * 6.2832 * rr * 230.0 / nseg, jd = min(dr, da), h0 = smoothstep(0.4, 2.4, jd); vec2 rad = d / max(length(d), 1.0), tn = vec2(-rad.y, rad.x);
        nn = normalize(vec3((dr < da ? rad * (fr < 0.5 ? -1.0 : 1.0) : tn * (fa < 0.5 ? -1.0 : 1.0)) * (1.0 - h0) * 0.8, 1.0));
        float alt = mod(ring, 2.0), ph = tgH(vec2(ring, mod(si, 512.0)) + 0.5); vec3 pv = mix(vec3(0.965, 0.914, 0.827), vec3(0.914, 0.718, 0.769), alt) * (0.93 + 0.12 * ph) * (0.96 + 0.06 * nz); pv = mix(pv, mix(vec3(0.914, 0.718, 0.769), vec3(0.965, 0.914, 0.827), alt), step(0.9, ph) * 0.7);
        float um = (fr - 0.5) * rw, vm = (fa - 0.5) * 6.2832 * rr * 230.0 / nseg; if (mod(si, 2.0) > 0.5 && rr * 230.0 > 24.0 && abs(um) + abs(vm) < 3.6) pv = mix(pv, alt > 0.5 ? vec3(0.8, 0.5, 0.58) : vec3(1.0), 0.45);
        a = mix(vec3(0.78, 0.7, 0.6), pv, smoothstep(0.25, 0.9, h0)); oc = 0.86 + 0.14 * h0; if (tgH(vec2(ring * 7.0, mod(si, 512.0))) < 0.18 && jd < 1.2) a = mix(a, vec3(0.5, 0.6, 0.38), 0.45);
        vec2 rq = vec2(P.x, P.y + 6.0) / vec2(78.0, 44.0); float rro = length(rq);
        if (rro < 1.03) { float pa = atan(rq.y, rq.x) / 6.2832 * 12.0 + 12.0, pi2 = floor(pa), pf = fract(pa); vec3 pc = mod(pi2, 2.0) > 0.5 ? vec3(0.95, 0.65, 0.72) : vec3(1.0, 0.96, 0.9);
          pc = mix(pc, vec3(0.9, 0.82, 0.74), smoothstep(0.9 + 0.08 * sin(pf * 3.1416) - 0.02, 0.92 + 0.08 * sin(pf * 3.1416), rro));
          float ln = smoothstep(0.05, 0.0, min(pf, 1.0 - pf) * rro) + smoothstep(0.025, 0.0, abs(rro - 1.0)); a = mix(pc * (0.96 + 0.06 * nz), vec3(0.47, 0.27, 0.24), clamp(ln, 0.0, 1.0) * 0.4); nn = vec3(0.0, 0.0, 1.0); oc = 1.0; }
        a *= 1.04 - 0.1 * rr * rr; } }
    if (id == 1203) {
      if (sk == 0) { vec3 nw = normalize(vec3(P.xy, 0.0)); vec2 tg = vec2(-nw.y, nw.x); float u = dot(W.xy, tg), z = W.z, Lh = max(ax, 1.0);
        vec4 s0 = tgStone(vec2(u, z), vec2(26.0, 13.0)), su = tgStone(vec2(u + 0.6, z), vec2(26.0, 13.0)), sv = tgStone(vec2(u, z + 0.6), vec2(26.0, 13.0));
        nn = normalize(nw + vec3(tg, 0.0) * (s0.x - su.x) * 1.4 + vec3(0.0, 0.0, 1.0) * (s0.x - sv.x) * 1.4);
        vec3 sc = mix(vec3(0.72, 0.75, 0.68), vec3(0.78, 0.75, 0.66), step(0.6, s0.y)); sc = mix(sc, vec3(0.82, 0.84, 0.78), step(0.86, s0.y)) * (0.88 + 0.2 * s0.z) * (0.94 + 0.1 * tgN(vec2(u, z) / 4.0));
        a = mix(vec3(0.44, 0.46, 0.41), sc, smoothstep(0.04, 0.4, s0.x)); oc = (0.8 + 0.2 * s0.x) * (0.68 + 0.32 * smoothstep(0.0, 16.0, z)) * (0.84 + 0.16 * smoothstep(0.0, 7.0, Lh - z)) * (0.92 + 0.12 * z / Lh);
        float damp = smoothstep(0.5, 0.78, tgF(vec2(u, z * 2.0) / 40.0)) * (0.35 + 0.65 * (1.0 - z / Lh)) + smoothstep(9.0, 0.0, z) * 0.8;
        a = mix(a, vec3(0.38, 0.56, 0.3) * (0.85 + 0.3 * tgN(vec2(u, z) / 2.5)), clamp(damp * clamp(nn.z * 2.0 + 0.4, 0.0, 1.0), 0.0, 0.85));
        float col = mod(floor(u / 7.0), 1024.0), hang = (5.0 + 16.0 * tgH(vec2(col, 3.0))) * step(0.42, tgH(vec2(col, 9.0))), fu = abs(fract(u / 7.0) - 0.5) * 7.0, dz = Lh - z;
        if (dz < hang && fu < 1.1 - 0.5 * dz / max(hang, 1.0)) { a = mix(vec3(0.27, 0.5, 0.25), vec3(0.42, 0.68, 0.33), tgN(vec2(u, z) / 1.5)); oc = 0.9; nn = nw; }
        a = mix(a, vec3(0.4, 0.68, 0.36), smoothstep(2.2, 1.2, length(vec2(fract(u / 7.0) - 0.5, (fract(dz / 5.0) - 0.5) * 0.7) * vec2(7.0, 5.0))) * step(dz, hang) * step(0.5, tgH(vec2(col, floor(dz / 5.0))))); }
      else { vec2 tg = vec2(cos(ax), sin(ax)); float u = dot(W.xy, tg), seg = mod(floor(u / 19.0), 1024.0), fu = fract(u / 19.0), j = min(fu, 1.0 - fu) * 19.0; nn = normalize(P);
        a = vec3(0.68, 0.71, 0.66) * (0.9 + 0.14 * tgH(vec2(seg, 2.0))) * (0.94 + 0.1 * tgN(W.xy / 3.0 + W.z)); a = mix(a * 0.62, a, smoothstep(0.4, 1.4, j));
        a = mix(a, vec3(0.42, 0.6, 0.34), smoothstep(0.7, 0.92, tgF(vec2(u, W.z) / 25.0)) * 0.6); if (e > 0.6 && nn.z > 0.5) a *= 1.08; oc = 0.92; } }
    if (id == 1204) { nn = normalize(P); float fn = tgN(W.xy / 3.0 + W.z * 0.7);
      if (sk == 0) { if (ax > 1.5) { a = vec3(0.8, 0.77, 0.71) * (0.9 + 0.1 * fn); oc = 0.97 - 0.32 * e * e; }
        else { a = vec3(0.81, 0.78, 0.72) * (0.92 + 0.1 * fn + 0.06 * tgH(vec2(floor(W.z), 3.0))); a = mix(a, vec3(0.93, 0.91, 0.86), smoothstep(0.8, 0.97, e));
          a = mix(a, vec3(0.45, 0.6, 0.36), smoothstep(0.25, 0.0, e) * smoothstep(0.5, 0.8, tgN(W.xy / 7.0)) * 0.7); oc = 0.78 + 0.22 * smoothstep(0.0, 0.35, e); a *= 1.0 - smoothstep(0.9, 0.95, tgN(W.xy / 1.4 + W.z)) * 0.25; } }
      else if (sk == 2) { float sl = max(P.y, 1.0), t = fract(P.x / sl), si = floor(P.x / sl); a = vec3(0.81, 0.78, 0.72) * (0.92 + 0.1 * fn + 0.06 * tgH(vec2(si, 3.0)));
        a = mix(a, vec3(0.93, 0.91, 0.86), smoothstep(0.8, 0.95, t) * 0.8); a = mix(a, vec3(0.5, 0.47, 0.42), smoothstep(0.93, 1.0, t)); a = mix(a, vec3(0.62, 0.59, 0.53), smoothstep(0.14, 0.0, t) * 0.6);
        a = mix(a, vec3(0.45, 0.6, 0.36), smoothstep(0.25, 0.0, t) * smoothstep(0.5, 0.8, tgN(W.xy / 7.0)) * 0.6); nn = vec3(0.0, 0.0, 1.0); oc = 0.9 + 0.1 * t; }
      else { vec4 s0 = tgStone(vec2(W.x + W.y, W.z * 1.2), vec2(14.0, 9.0)); a = mix(vec3(0.44, 0.46, 0.41), vec3(0.72, 0.75, 0.68) * (0.88 + 0.2 * s0.z), smoothstep(0.04, 0.4, s0.x)); oc = 0.9;
        if (nn.z > 0.5) { a = vec3(0.7, 0.73, 0.68) * (0.92 + 0.1 * fn); a *= mix(0.7, 1.0, smoothstep(0.0, 0.08, 0.5 - abs(fract((W.x + W.y) / 16.0) - 0.5))); oc = 1.0; } } }
    if (id == 1205) {
      if (sk == 2) { float r = length(P.xy); a = mix(vec3(0.62, 0.86, 1.0), vec3(0.25, 0.56, 0.84), smoothstep(0.0, 0.7, r)); a = mix(a, vec3(0.14, 0.37, 0.66), smoothstep(0.7, 1.0, r)); a += vec3(0.2) * smoothstep(0.35, 0.0, length((P.xy - vec2(-0.28, -0.25)) * vec2(1.0, 2.6))); tA = smoothstep(1.0, 0.96, r); }
      else { float hw = P.z, v = P.y, av = abs(v), s = P.x, bk = av - hw, nz = tgN(vec2(s, v) / 7.0);
        if (bk > -1.5) { float t2 = clamp(bk / 30.0, 0.0, 1.0); vec4 pv = tgV(W.xy / 4.5, 0.9); float peb = smoothstep(0.36, 0.18, pv.w) * step(0.55, pv.y) * smoothstep(0.08, 0.4, t2) * smoothstep(1.0, 0.6, t2), pvx = tgV((W.xy + vec2(0.5)) / 4.5, 0.9).w;
          a = mix(vec3(0.5, 0.42, 0.31), vec3(0.85, 0.78, 0.63), smoothstep(0.02, 0.28, t2)) * (0.92 + 0.14 * nz); a = mix(a, mix(vec3(0.6, 0.57, 0.52), vec3(0.8, 0.76, 0.7), pv.z) * (1.0 + (pvx - pv.w) * 2.0), peb);
          if (v < 0.0) { a = mix(a, vec3(0.47, 0.38, 0.28) * (0.9 + 0.2 * nz), smoothstep(0.0, 3.0, bk) * smoothstep(9.0, 5.0, bk) * 0.75); a = mix(a, vec3(0.92, 0.86, 0.7), smoothstep(9.5, 8.5, bk) * smoothstep(7.5, 8.5, bk) * 0.5); }
          a = mix(a, tgGrass(W.xy, vec3(1.0), 0.6), smoothstep(19.0, 29.0, bk + 6.0 * (tgN(W.xy / 8.0) - 0.5))); a = mix(a, vec3(0.42, 0.62, 0.72), smoothstep(1.5, -1.5, bk) * 0.6);
          tA = smoothstep(32.0, 26.0, bk + 4.0 * (nz - 0.5)); }
        else { float dep = clamp(-bk / hw, 0.0, 1.0); vec4 pv = tgV(W.xy / 5.0, 0.9);
          vec3 bed = mix(vec3(0.79, 0.71, 0.56), mix(vec3(0.62, 0.58, 0.5), vec3(0.78, 0.72, 0.62), pv.z), smoothstep(0.38, 0.2, pv.w) * step(0.5, pv.y)) * (0.9 + 0.15 * nz);
          vec3 wc = mix(vec3(0.47, 0.77, 0.92), vec3(0.17, 0.44, 0.71), smoothstep(0.0, 0.55, dep)); wc = mix(wc, vec3(0.09, 0.25, 0.52), smoothstep(0.45, 1.0, dep));
          a = mix(bed * vec3(0.75, 0.9, 0.95), wc, 0.42 + 0.58 * smoothstep(0.0, 0.35, dep));
          a = mix(a, vec3(0.8, 0.9, 0.98), (smoothstep(0.5, 0.85, tgF(vec2(s / 120.0, v / 26.0))) * 0.5 + smoothstep(0.25, 0.0, abs(v + hw * 0.28) / hw) * 0.25) * 0.22);
          if (v > 0.0) a *= 1.0 - smoothstep(-12.0, -1.0, bk) * 0.22;
          a = mix(a, vec3(0.95, 0.98, 1.0), clamp(smoothstep(0.5, 0.72, tgN(vec2(s / 5.0, av / 1.6))) * smoothstep(-9.0, -3.0, bk) + smoothstep(-3.0, -1.0, bk) * 0.7, 0.0, 1.0) * 0.6); } } }
    if (id == 1206) { nn = normalize(P); float fn = tgN(W.xy / 3.0 + W.z);
      if (sk == 0) { vec4 v = tgV(vec2(W.x / 13.0, W.y / 10.0), 0.55); float h0 = smoothstep(0.2, 1.8, v.x * 10.0);
        a = mix(vec3(0.66, 0.6, 0.52), vec3(0.85, 0.81, 0.74) * (0.9 + 0.18 * v.z), smoothstep(0.15, 0.8, h0)) * (0.94 + 0.1 * smoothstep(0.0, 0.5, 0.5 - abs(e - 0.5))); oc = 0.8 + 0.2 * h0; nn = vec3(0.0, 0.0, 1.0); }
      if (sk == 1 || sk == 3) { vec4 s0 = tgStone(vec2(W.y + W.x * 0.3, W.z), vec2(16.0, 8.0)); a = mix(vec3(0.44, 0.46, 0.42), vec3(0.7, 0.74, 0.68) * (0.88 + 0.22 * s0.z), smoothstep(0.04, 0.4, s0.x)); oc = 0.84 + 0.16 * s0.x;
        if (nn.z > 0.5) { a = vec3(0.78, 0.81, 0.77) * (0.92 + 0.1 * fn) * mix(0.7, 1.0, smoothstep(0.0, 0.05, 0.5 - abs(fract(W.y / 17.0) - 0.5))); oc = 1.0; }
        a = mix(a, vec3(0.4, 0.58, 0.33), smoothstep(0.72, 0.9, tgF(W.xy / 20.0 + W.z / 10.0)) * 0.5); }
      if (sk == 2) { a = vec3(0.68, 0.71, 0.67) * (0.9 + 0.12 * fn); if (nn.z > 0.5) a *= e > 0.5 ? 1.12 : 1.05; oc = 0.9; } }
    if (id == 1207) { nn = normalize(P); float fn = tgN(W.xy / 2.0 + W.z);
      if (sk <= 1) { float al = sk == 0 ? W.x : W.y, ac = sk == 0 ? W.y : W.x, bi = mod(floor(ac / 11.0), 1024.0), fb = fract(ac / 11.0), jj = min(fb, 1.0 - fb) * 11.0;
        vec3 wd = vec3(0.71, 0.52, 0.35) * (0.86 + 0.2 * tgH(vec2(bi, 5.0))) * (0.88 + 0.2 * (tgN(vec2(al / 14.0, ac * 1.3)) * 0.6 + tgN(vec2(al / 4.0, ac * 3.0)) * 0.4));
        a = mix(vec3(0.24, 0.16, 0.1), wd, smoothstep(0.3, 1.1, jj)); a = mix(a, vec3(0.29, 0.23, 0.19), smoothstep(1.2, 0.6, length(vec2(mod(al + 2.0, 26.0) - 3.0, (fb - 0.5) * 11.0))) * 0.9);
        if (nn.z < 0.5) a *= 0.72; oc = 0.85 + 0.15 * smoothstep(0.3, 1.1, jj); }
      if (sk == 2) { a = mix(vec3(0.38, 0.27, 0.19), vec3(0.3, 0.36, 0.22), smoothstep(1.0, -6.0, W.z)) * (0.85 + 0.25 * tgN(vec2(W.x + W.y, W.z * 2.0) / 2.0)); if (nn.z > 0.5) a = vec3(0.55, 0.4, 0.28) * (0.9 + 0.2 * fn); }
      if (sk == 3) a = mix(vec3(0.85, 0.76, 0.6), vec3(0.66, 0.56, 0.42), smoothstep(0.4, 0.6, fract((W.x + W.y) * 0.25 + e * 1.5))); }
    if (id == 1208) { float fn = tgN(W.xy / 3.0);
      if (sk == 0) { a = vec3(0.64, 0.51, 0.36) * (0.9 + 0.16 * tgF(W.xy / 40.0) + 0.06 * fn); a = mix(a, a * 1.12 + 0.02, smoothstep(0.62, 0.8, tgF(W.xy / 70.0 + 3.0)) * 0.6);
        vec2 sc = floor(W.xy / 10.0), sm = mod(sc, 1024.0); float sh = tgH(sm); if (sh < 0.35) { vec2 o = (sc + vec2(tgH(sm + 1.0), tgH(sm + 2.0))) * 10.0, dr = normalize(vec2(cos(sh * 40.0), sin(sh * 40.0) * 0.5)), pa = W.xy - o; float t = clamp(dot(pa, dr), -3.0, 3.0); a = mix(a, vec3(0.9, 0.79, 0.55), smoothstep(0.6, 0.2, length(pa - dr * t)) * 0.55); } }
      if (sk == 1) { float ly = P.y, lx = P.x;
        if (e > 0.5) { a = vec3(0.4, 0.29, 0.2) * (0.85 + 0.2 * fn); nn = vec3(0.0, 1.0, 0.0); oc = 0.8; }
        else { float fr = (ly + 62.0) / 17.0, ff = fr - floor(fr + 0.5), h = cos(ff * 3.1416); nn = normalize(vec3(0.0, sin(ff * 3.1416) * 0.9, 1.0));
          vec3 soil = mix(vec3(0.3, 0.21, 0.14), vec3(0.47, 0.34, 0.23), h * 0.6 + 0.4 * fn); soil = mix(soil, vec3(0.52, 0.39, 0.27), smoothstep(0.62, 0.8, tgN(W.xy / 2.2)) * 0.6);
          float rim = max(smoothstep(41.0, 43.0, abs(lx)), max(smoothstep(-67.0, -69.0, ly), smoothstep(-3.0, -1.0, ly)));
          a = mix(soil, vec3(0.55, 0.4, 0.27) * (0.9 + 0.15 * tgN(vec2(lx + ly, 0.0) / 6.0)), rim); if (rim > 0.5) nn = vec3(0.0, 0.0, 1.0); oc = mix(0.75 + 0.25 * h, 1.0, rim); } }
      if (sk == 2) { float ay2 = abs(P.y); if (ay2 > 5.0) { vec4 s0 = tgStone(vec2(P.x, P.y * 2.0), vec2(9.0, 6.0)); a = mix(vec3(0.3, 0.29, 0.27), vec3(0.5, 0.47, 0.43) * (0.9 + 0.2 * s0.z), smoothstep(0.15, 0.7, s0.x)); oc = 0.8 + 0.2 * s0.x; }
        else { a = mix(vec3(0.26, 0.5, 0.74), vec3(0.18, 0.38, 0.62), ay2 / 5.0) + vec3(0.35) * smoothstep(0.6, 0.85, tgN(vec2(P.x / 9.0, P.y))) * smoothstep(4.0, 1.0, ay2); } }
      if (sk == 4) { nn = normalize(P); float q = (W.x + W.y) / 14.0; a = vec3(0.62, 0.58, 0.51) * (0.9 + 0.15 * tgH(vec2(mod(floor(q), 1024.0), 1.0))) * mix(0.7, 1.0, smoothstep(0.03, 0.08, 0.5 - abs(fract(q) - 0.5))); if (nn.z > 0.5) a *= 1.1; } }
    if (id == 1209) { if (sk == 1) { nn = normalize(P); a = vec3(0.36, 0.27, 0.19) * (0.85 + 0.25 * tgN(vec2(W.x + W.y, W.z) / 4.0)); }
      else { vec2 q = P.xy; float ph = (q.y + 2.0 * sin(q.x * 0.05)) / 7.0 * 6.2832; a = vec3(0.85, 0.8, 0.69) * (0.94 + 0.05 * sin(ph) + 0.06 * tgN(q / 2.0)); nn = normalize(vec3(0.0, cos(ph) * 0.25, 1.0));
        float sp = tgH(mod(floor(q / 2.0), 1024.0)); a = mix(a, sp > 0.965 ? vec3(1.0) : vec3(0.55, 0.45, 0.33), step(0.93, sp) * 0.4);
        vec2 aq = abs(q); float lr = min(abs(aq.x - 135.0) + step(57.0, aq.y) * 9.0, abs(aq.y - 57.0) + step(135.0, aq.x) * 9.0), lc = abs(length(q) - 28.0); a = mix(a, vec3(0.78, 0.28, 0.26), smoothstep(1.6, 0.9, min(lr, lc)) * 0.6); } }
    if (id == 1210) { vec2 q = P.xy;
      if (sk == 1) { vec4 v = tgV(W.xy / 14.0, 0.8); float h0 = smoothstep(0.2, 2.2, v.x * 14.0);
        a = mix(vec3(0.64, 0.62, 0.57), vec3(0.87, 0.865, 0.82) * (0.9 + 0.14 * v.z), smoothstep(0.15, 0.8, h0)); oc = 0.86 + 0.14 * h0; tA = smoothstep(1.0, 0.96, max(abs(q.x) / 34.0, abs(q.y) / 65.0)); }
      else { vec2 d = vec2(q.x, q.y * 170.0 / 92.0); float rr = length(d) / 170.0;
        if (rr > 1.0) { a = vec3(0.3, 0.3, 0.32); tA = 0.2 * smoothstep(1.04, 1.0, rr); }
        else if (rr > 0.97) a = vec3(0.65, 0.66, 0.61) * (0.92 + 0.1 * tgN(W.xy / 4.0));
        else { float ring = floor(rr * 6.0) + 1.0, fr = fract(rr * 6.0), ns = 10.0 + ring * 6.0, sg = atan(d.y, d.x) / 6.2832 * ns + ns, si = floor(sg), fa = fract(sg), jd = min(min(fr, 1.0 - fr) * 28.3, min(fa, 1.0 - fa) * 6.2832 * rr * 170.0 / ns), h0 = smoothstep(0.4, 2.6, jd);
          a = mix(vec3(0.6, 0.6, 0.6), mix(vec3(0.85, 0.86, 0.81), vec3(0.91, 0.9, 0.855), mod(si + ring, 2.0)) * (0.95 + 0.08 * tgH(vec2(ring, mod(si, 1024.0)))), smoothstep(0.2, 0.9, h0)); oc = 0.85 + 0.15 * h0; }
        vec2 pc = floor(W.xy / 9.0), pm = mod(pc, 1024.0); float ph = tgH(pm + 7.7); if (ph < 0.12 && rr < 1.0) { vec2 pq = W.xy - (pc + vec2(tgH(pm + 1.3), tgH(pm + 2.6))) * 9.0; float an2 = ph * 50.0; pq = vec2(cos(an2) * pq.x + sin(an2) * pq.y, -sin(an2) * pq.x + cos(an2) * pq.y); a = mix(a, vec3(0.97, 0.71, 0.82), smoothstep(1.0, 0.7, length(pq / vec2(2.4, 1.4))) * 0.9); } } }
    if (id == 1211) { vec2 q = P.xy; float rr = length(vec2(q.x / 70.0, q.y / 42.0));
      if (rr > 1.0) { a = vec3(0.3, 0.28, 0.25); tA = 0.2 * smoothstep(1.05, 1.0, rr); }
      else { vec4 v = tgV(W.xy / 13.0, 0.85); float h0 = smoothstep(0.2, 2.2, v.x * 13.0);
        a = mix(vec3(0.6, 0.56, 0.49), vec3(0.83, 0.79, 0.72) * (0.9 + 0.18 * v.z), smoothstep(0.15, 0.8, h0)); oc = 0.82 + 0.18 * h0; a = mix(a, vec3(0.45, 0.6, 0.35), smoothstep(0.75, 1.0, rr) * smoothstep(0.55, 0.8, tgN(W.xy / 6.0)) * 0.7); } }
    if (id == 1212) { vec2 q = P.xy; float r = length(q), sd = P.z * 97.0;
      if (sk == 1) { a = tgGrass(W.xy, vec3(1.08, 1.06, 0.98), 0.0); tA = smoothstep(1.0, 0.7, r + 0.15 * (tgN(W.xy / 7.0) - 0.5));
        vec2 fc = floor(W.xy / 9.0), fm = mod(fc, 1024.0); float fh = tgH(fm + sd); if (fh < 0.22 && r < 0.85) { vec2 pq = W.xy - (fc + 0.35 + 0.3 * vec2(tgH(fm + 1.1), tgH(fm + 2.2))) * 9.0; float d = length(pq * vec2(1.0, 1.25)); vec3 fcol = fh < 0.11 ? vec3(0.91, 0.33, 0.31) : vec3(0.95, 0.69, 0.24);
          a = mix(a, a * 0.6, smoothstep(3.2, 2.2, length(pq - vec2(1.0, 1.2))) * 0.6); a = mix(a, fcol * (1.05 - 0.35 * smoothstep(-1.5, 2.0, pq.x + pq.y)), smoothstep(2.4, 1.9, d)); a = mix(a, vec3(1.0, 0.95, 0.9), smoothstep(0.8, 0.3, length(pq + vec2(0.8)))); tA = max(tA, smoothstep(2.4, 1.9, d)); } }
      else { tA = smoothstep(1.0, 0.86, r + 0.18 * (tgN(W.xy / 3.0 + sd) - 0.5)); a = vec3(0.24, 0.5, 0.26) * (0.85 + 0.3 * tgN(W.xy / 2.0 + sd));
        vec2 bc = floor(W.xy / 4.6), bm = mod(bc, 1024.0); float bh = tgH(bm + sd); vec2 pq = W.xy - (bc + 0.25 + 0.5 * vec2(tgH(bm + 1.7), tgH(bm + 4.1))) * 4.6; float d = length(pq), k6 = floor(tgH(bm + 3.3) * 6.0);
        vec3 fcol = k6 < 1.0 ? vec3(1.0, 0.44, 0.35) : k6 < 2.0 ? vec3(1.0, 0.61, 0.82) : k6 < 3.0 ? vec3(1.0, 0.89, 0.48) : k6 < 4.0 ? vec3(1.0) : k6 < 5.0 ? vec3(0.73, 0.51, 0.96) : vec3(1.0, 0.62, 0.26);
        if (bh < 0.7 && r < 0.92) { if (bh < 0.1) { float pet = 2.4 * (0.6 + 0.4 * abs(cos(atan(pq.y, pq.x) * 2.5))); a = mix(a, vec3(1.0, 0.99, 0.94), smoothstep(pet + 0.3, pet - 0.2, d)); a = mix(a, vec3(0.95, 0.69, 0.24), smoothstep(0.9, 0.5, d)); }
          else { a = mix(a, a * 0.6, smoothstep(2.6, 1.8, length(pq - vec2(0.7, 0.9))) * 0.5); a = mix(a, fcol * (1.06 - 0.25 * smoothstep(-1.0, 1.8, pq.x + pq.y)), smoothstep(2.0, 1.5, d)); a = mix(a, vec3(1.0), smoothstep(0.7, 0.3, length(pq + vec2(0.6))) * 0.55); } } } }
    if (id == 1213) { nn = normalize(P); float lf = tgN(W.xy / 3.5 + W.z * 0.3 + ax * 30.0), cl = tgN(W.xy / 9.0 + W.z * 0.15);
      a = mix(vec3(0.17, 0.36, 0.2), vec3(0.36, 0.58, 0.3), smoothstep(0.3, 0.8, cl * 0.6 + lf * 0.4)) * (0.9 + 0.15 * tgN(W.xy / 1.4)); oc = 0.6 + 0.4 * smoothstep(-0.2, 0.8, nn.z) * (0.75 + 0.25 * lf); }
    vec3 cc = tgLit(a, nn, oc); gl_FragColor = vec4(clamp(cc, 0.0, 1.0) * tA * uAlpha, tA * uAlpha); return; }
  /*</TG-GROUND-MAT>*/
  /*<TB-MAT ids 1230..1269 (v479 TB: 24b2-hub-geo-gl.js, Pocket Town's buildings and structures baked into pictures once per zoom). A standalone block (separate ifs, never a deep else-if chain: SwiftShader mis-shades those); it always returns. Its own vertex layout: vA.x = 1230 + pattern / 100 (or 1231, the ink hull), vA.y = the albedo packed 6:6:6 (constant over a face), vA.z = a shade class (its whole part: 1 for a material whose 2D shadow tone is deeper) + sky occlusion (its fraction, ~1 open), |aN| = 1 + key-light visibility (cast shadows worked out on the CPU once per model). The face's own coordinates come from the local position and normal (fu along the face, fv down a wall or down a slope, the ground plane on a top), so every pattern runs true on any wall or roof. The light is the 2D kit's: GeoKit's key, its three cel tones (shadow ~0.68, base, light +10%) joined softly, then the cast shadows (to a third of the light), occlusion, the pattern's relief and glints. Patterns: 0 plain, 1 plaster, 2/3 boards across/upright, 4..7 stone courses (4 mid, 5 mossy, 6 large, 7 small), 8 curved tiles, 9 flat shingles, 10 small tiles, 11 thatch, 12 iron, 13 brass, 14 window glass (warm room light inside), 15 crystal, 16 canvas, 17 leaves, 18 water, 19 soil, 20 ink, 21 shoji paper, 22 glazed, 23 lamp light, 24 flagstones, 25 timber grain, 26 dressed stone, 27 marble, 28 glowing rune; (v480 TB) 29 the great cherry's blossom, 30 its bark>*/
  if (id >= 1230 && id <= 1269) {   // ---- (v479 TB) Pocket Town's buildings
    float pk = floor(vA.y + 0.5); vec3 alb = vec3(floor(pk / 4096.0), mod(floor(pk / 64.0), 64.0), mod(pk, 64.0)) / 63.0;
    if (id == 1231) { gl_FragColor = vec4(alb * uAlpha, uAlpha); return; }
    int sk = int((vA.x - float(id)) * 100.0 + 0.5);
    float tCls = floor(vA.z + 0.0005), tAo = clamp(vA.z - tCls, 0.0, 1.0), tSun = clamp(length(vN) - 1.0, 0.0, 1.0), tCav = 0.0, tGl = 0.0, tUnl = 0.0;
    vec3 N0 = NL, tEm = vec3(0.0); float hz = length(N0.xy);
    vec2 tg = hz > 0.02 ? vec2(-N0.y, N0.x) / hz : vec2(1.0, 0.0);
    vec3 bx3 = vec3(tg, 0.0), by3 = abs(N0.z) > 0.86 ? vec3(0.0, 1.0, 0.0) : normalize(cross(N0, bx3)); if (abs(N0.z) <= 0.86 && by3.z > 0.0) by3 = -by3;
    float fu = abs(N0.z) > 0.86 ? L.x : dot(L.xy, tg), fv = abs(N0.z) > 0.86 ? L.y : -L.z / max(hz, 0.2);
    vec2 q = vec2(fu, fv), nb = vec2(0.0); float w1 = vn(q * 1.9 + L.z * 0.37), w2 = vn(q * 7.3 + 3.1);
    if (sk == 0) alb *= 0.95 + 0.08 * w1 + 0.03 * w2;
    if (sk == 1) { alb *= 0.93 + 0.09 * w1 + 0.05 * w2; float sp = hs(floor(q * 13.0)); alb *= sp > 0.94 ? 0.93 : sp < 0.05 ? 1.04 : 1.0;
      float cr = smoothstep(0.03, 0.0, abs(lbF(q * 0.8 + 4.0) - 0.5)) * smoothstep(0.55, 0.75, vn(q * 0.35 + 9.0)); tCav = cr * 0.22; }
    if (sk == 2 || sk == 3) { float a = sk == 2 ? fv : fu, b = sk == 2 ? fu : fv, r = floor(a / 1.1), f = fract(a / 1.1);
      alb *= (1.0 + (hs(vec2(r, 3.7)) - 0.5) * 0.16) * (0.88 + 0.18 * vn(vec2(b * 1.4 + r * 7.1, f * 7.0)));
      float sm = min(f, 1.0 - f); tCav = (1.0 - smoothstep(0.0, 0.07, sm)) * 0.9; nb = (sk == 2 ? vec2(0.0, 1.0) : vec2(1.0, 0.0)) * (f < 0.5 ? -1.0 : 1.0) * smoothstep(0.16, 0.04, sm) * 0.35;
      float kn = smoothstep(0.13, 0.0, length(vec2(fract(b / 3.3 + hs(vec2(r, 1.0))) - 0.5, (f - 0.5) * 0.45))); alb *= 1.0 - kn * 0.28;
      float nl = smoothstep(0.07, 0.03, length(vec2((fract(b / 2.6 + 0.5 * hs(vec2(r, 2.0))) - 0.5) * 2.6, (f - 0.5) * 1.1))); tCav = max(tCav, nl * 0.8); }
    if (sk >= 4 && sk <= 7) { float ch = sk == 6 ? 1.4 : sk == 7 ? 0.65 : 0.9, sw = sk == 6 ? 3.2 : sk == 7 ? 1.4 : 1.6;
      float r = floor(fv / ch), fy = fract(fv / ch), xo = fu / sw + mod(r, 2.0) * 0.5 + hs(vec2(r, 9.0)) * 0.3, fx = fract(xo); vec2 cid = vec2(floor(xo), r);
      float e = min(min(fx, 1.0 - fx) * sw, min(fy, 1.0 - fy) * ch), mort = 1.0 - smoothstep(0.045, 0.09, e), bev = smoothstep(0.2, 0.07, e);
      vec3 stc = alb * (1.0 + (hs(cid) - 0.5) * 0.2) * (0.88 + 0.16 * vn(q * 4.0 + cid * 3.0));
      if (sk == 5) stc = mix(stc, vec3(0.47, 0.6, 0.36), smoothstep(0.62, 0.8, vn(q * 0.9 + 2.0)) * step(0.45, hs(cid + 5.0)) * 0.75);
      nb = vec2((fx < 0.5 ? -1.0 : 1.0) * smoothstep(0.2, 0.06, min(fx, 1.0 - fx) * sw), (fy < 0.5 ? -1.0 : 1.0) * smoothstep(0.2, 0.06, min(fy, 1.0 - fy) * ch)) * bev * 0.5;
      alb = mix(stc, alb * 0.55, mort); tCav = mort * 0.55; }
    if (sk >= 8 && sk <= 10) { float rh = sk == 9 ? 0.7 : sk == 10 ? 0.66 : 0.85, tw = sk == 9 ? 1.1 : sk == 10 ? 1.1 : 1.3;
      float r = floor(fv / rh), fy = fract(fv / rh), xo = fu / tw + mod(r, 2.0) * 0.5, fx = fract(xo) - 0.5; vec2 cid = vec2(floor(xo), r);
      vec3 tc = alb * (1.0 + (hs(cid) - 0.5) * 0.18) * (0.92 + 0.12 * vn(q * 3.0 + cid));
      float foot = sk == 9 ? 0.93 : 0.84 + 0.14 * sqrt(max(0.0, 1.0 - 4.0 * fx * fx)), gap = smoothstep(0.43, 0.49, abs(fx));
      if (sk != 9) { tc *= 0.88 + 0.14 * cos(fx * 3.1416); nb.x = fx * 0.6; } else { gap = smoothstep(0.44, 0.49, abs(fx)); }
      tc *= 1.0 - 0.45 * smoothstep(0.34, 0.0, fy); tc *= 1.0 + 0.14 * smoothstep(0.08, 0.16, fy) * smoothstep(0.26, 0.16, fy);
      float below = smoothstep(foot - 0.03, foot + 0.02, fy), edgeL = smoothstep(0.05, 0.0, abs(fy - foot)) * (1.0 - gap); alb = mix(tc, alb * 0.38, max(below, gap * (1.0 - below)) * 0.9); alb *= 1.0 - 0.55 * edgeL; tCav = max(gap, below) * 0.6; nb.y = -0.3 * smoothstep(0.25, 0.0, fy); }
    if (sk == 11) { float r = floor(fv / 1.6), f = fract(fv / 1.6); alb *= (0.78 + 0.32 * vn(vec2(fu * 9.0 + r * 5.0, fv * 1.3))) * (0.92 + 0.1 * w1); tCav = smoothstep(0.12, 0.0, f) * 0.5; nb.y = smoothstep(0.3, 0.0, f) * -0.4; }
    if (sk == 12) { alb *= 0.9 + 0.15 * w2; tGl = 0.45; }
    if (sk == 13) { alb *= 0.92 + 0.12 * w1; tGl = 1.0; }
    if (sk == 14) { float dg = fract((fu * 0.55 - fv * 0.42) + 0.2 * w1); vec3 gc = mix(vec3(0.74, 0.88, 0.94), vec3(0.36, 0.56, 0.7), smoothstep(0.35, 0.65, dg));
      gc = mix(gc, vec3(0.98, 1.0, 1.0), smoothstep(0.06, 0.0, abs(dg - 0.2)) * 0.8 + smoothstep(0.03, 0.0, abs(dg - 0.3)) * 0.6);
      alb = gc; tEm = vec3(1.0, 0.72, 0.36) * 0.16 * (0.6 + 0.6 * w2); tUnl = 0.55; tGl = 1.0; }
    if (sk == 15) { tEm = alb * (0.32 + 0.25 * w1); alb *= 0.85 + 0.25 * w2; tGl = 1.0; tUnl = 0.25; }
    if (sk == 16) { alb *= 0.95 + 0.05 * sin(fu * 38.0) * sin(fv * 38.0) + 0.05 * w1; }
    if (sk == 17) { vec2 cc = lbC(q * 2.2); alb *= 0.72 + 0.5 * smoothstep(0.55, 0.05, cc.x) * (0.8 + 0.3 * w2); tCav = smoothstep(0.08, 0.0, cc.y - cc.x) * 0.4; nb = (fract(q * 2.2) - 0.5) * 0.4; }
    if (sk == 18) { float rp = sin(fu * 3.1 + w1 * 4.0) * sin(fv * 2.6 - w2 * 3.0); alb = mix(alb, vec3(0.9, 0.97, 1.0), smoothstep(0.55, 0.9, rp) * 0.5); tGl = 0.8; tUnl = 0.3; }
    if (sk == 19) { vec2 cc = lbC(q * 3.0); alb *= (0.78 + 0.3 * vn(q * 2.0)) * (0.85 + 0.25 * smoothstep(0.6, 0.1, cc.x)); tCav = smoothstep(0.06, 0.0, cc.y - cc.x) * 0.35; }
    if (sk == 20) { gl_FragColor = vec4(alb * uAlpha, uAlpha); return; }
    if (sk == 21) { alb *= 0.96 + 0.05 * w2; tEm = vec3(1.0, 0.8, 0.45) * 0.14; tUnl = 0.35; }
    if (sk == 22) { alb *= 0.96 + 0.06 * w1; tGl = 0.8; }
    if (sk == 23) { tEm = alb * 0.55 + vec3(0.35, 0.22, 0.05) * (0.7 + 0.3 * w1); tUnl = 0.7; }
    if (sk == 24) { vec2 cc = lbC(q * 0.75 + 1.7); float m = 1.0 - smoothstep(0.03, 0.07, cc.y - cc.x); alb *= (1.0 + (hs(floor(q * 0.75 + 1.7)) - 0.5) * 0.14) * (0.9 + 0.12 * w2); alb = mix(alb, alb * 0.58, m); tCav = m * 0.5; }
    if (sk == 25) { alb *= (0.86 + 0.2 * vn(vec2(fu * 6.0, fv * 0.7))) * (0.95 + 0.08 * w1); tCav = smoothstep(0.86, 0.95, vn(vec2(fu * 11.0, fv * 0.9))) * 0.4; }
    if (sk == 26) { alb *= 0.9 + 0.1 * w1 + 0.06 * w2; float gr = hs(floor(q * 18.0)); alb *= gr > 0.9 ? 0.92 : 1.0; }
    if (sk == 27) { float vv = smoothstep(0.025, 0.0, abs(lbF(q * 1.3 + 2.0) - 0.5)); alb = mix(alb * (0.97 + 0.05 * w1), alb * 0.78, vv * 0.6); tGl = 0.5; }
    if (sk == 28) { tEm = alb * 0.9; tUnl = 0.85; }
    float tBlo = 0.0, tFl = 0.0;   // (v480 TB: 29 the great cherry's blossom, round 3: a puff's surface packed with five-petalled flowers laid out in the picture's own plane (the camera never turns: no tiling, no seams): notched petals paling to a white-pink heart, a ring of yellow and red stamens, creases between petals, a fine rosy rim, closed buds here and there, deep rosy gaps between flowers in shadow; bigger, paler flowers on the lit tops, smaller and denser underneath. 31 the flower cards on the puffs (24b2 emitFlower). 30 its bark: twisting fissures, pale lenticels)
    if (sk == 29) { vec2 sq = vec2(L.x, L.y * 0.58104 - L.z * 0.81388); float dn = smoothstep(-0.4, 0.7, N0.z), sc = 1.6;   /* (exactly the picture's axes, one fixed scale: a point moved along the line of sight keeps its flower, no smear or rings; the flowers' size, not the grid, follows the slope) */
      float best = -1.0, fr = 9.0, pvv = 0.0, fn = 0.0, fbud = 0.0, fh = 0.0; vec2 fd = vec2(0.0);
      for (int k = 0; k < 2; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = sq * sc + float(k) * vec2(0.5, 0.31), cel = floor(g) + vec2(float(i), float(j)), id2 = cel + float(k) * 37.0;
        vec2 d = g - (cel + 0.5 + (vec2(hs(id2 + 7.1), hs(id2 + 3.3)) - 0.5) * 0.5); float h = hs(id2 + 1.9), bud = step(0.93, h), rad = (0.42 + 0.14 * hs(id2 + 5.7)) * mix(0.82, 1.12, dn) * (bud > 0.5 ? 0.5 : 1.0), rr = length(d) / rad;
        float a = atan(d.y, d.x) + hs(id2 + 9.3) * 6.2832, cs = abs(cos(a * 2.5)), f = bud > 0.5 ? 1.0 : 0.6 + 0.4 * pow(cs, 0.55) - 0.16 * smoothstep(0.95, 1.0, cs);
        if (rr < f && h > best) { best = h; fr = rr / f; pvv = 1.0 - cs; fn = smoothstep(0.9, 0.99, cs); fbud = bud; fd = d; fh = hs(id2 + 2.2); } }
      alb *= mix(0.9, 1.0, dn);
      if (best < 0.0) { alb *= vec3(0.74, 0.5, 0.62); tCav = 0.35; }
      else if (fbud > 0.5) { alb = mix(alb * vec3(0.84, 0.6, 0.7), vec3(1.0, 0.86, 0.9), smoothstep(0.5, -0.2, fd.y / 0.1) * 0.3); alb *= 1.0 - 0.3 * smoothstep(0.8, 1.0, fr); nb = normalize(fd + 1e-4) * fr * 0.5; }
      else { alb = mix(alb * 1.03, vec3(1.0, 0.95, 0.97), smoothstep(0.55, 0.05, fr) * 0.75); alb *= 1.0 - 0.22 * smoothstep(0.78, 1.0, pvv) * smoothstep(0.3, 0.6, fr);
        alb = mix(alb, alb * vec3(0.8, 0.6, 0.72), fn * smoothstep(0.82, 0.95, fr)); alb *= 1.0 - 0.25 * smoothstep(0.92, 1.0, fr);
        float st2 = smoothstep(0.1, 0.0, abs(fr - 0.21)) * smoothstep(0.75, 0.95, abs(cos(atan(fd.y, fd.x) * 3.0 + fh * 6.0)));
        alb = mix(alb, fh > 0.5 ? vec3(0.95, 0.76, 0.3) : vec3(0.86, 0.3, 0.36), st2 * 0.9); alb = mix(alb, vec3(0.8, 0.28, 0.36), smoothstep(0.08, 0.03, fr));
        tFl = smoothstep(0.72, 0.92, fr) * (1.0 - fn) * 0.5; nb = normalize(fd + 1e-4) * fr * 0.32; }
      tGl = 0.3; tBlo = 1.0; }
    if (sk == 31) { tGl = 0.35; tBlo = 1.0; }
    if (sk == 30) { float fs2 = vn(vec2(fu * 2.4 + fv * 0.18, fv * 0.32)), fis = smoothstep(0.34, 0.24, abs(fs2 - 0.5) * 2.0 - 0.3); alb *= 0.82 + 0.3 * vn(vec2(fu * 5.0, fv * 1.2)); alb = mix(alb, alb * 0.45, fis);
      alb = mix(alb, vec3(0.78, 0.66, 0.6), step(0.94, hs(floor(vec2(fu * 3.2, fv * 7.0)))) * 0.55); alb = mix(alb, vec3(0.42, 0.56, 0.3), smoothstep(1.6, 0.4, L.z) * smoothstep(0.45, 0.7, vn(vec2(fu * 1.3, fv))) * 0.2);
      tCav = fis * 0.45; nb.x = (fs2 - 0.5) * 0.8; }
    vec3 nn = normalize(n + bx3 * nb.x + by3 * nb.y), Lk = uLK;
    float ndl = dot(nn, Lk), b1 = smoothstep(-0.02 + 0.2 * tBlo, 0.1 + 0.2 * tBlo, ndl), b2 = smoothstep(0.44 + 0.2 * tBlo, 0.56 + 0.18 * tBlo, ndl), lit = (0.5 * b1 + 0.5 * b2) * mix(0.34 + 0.24 * tBlo, 1.0, tSun);   /* (blossom: a light cap up to the key, a wide middle band, a rosy crescent below) */
    vec3 cS = alb * (tBlo > 0.5 ? vec3(0.68, 0.48, 0.68) : tCls > 0.5 ? vec3(0.56, 0.5, 0.6) : vec3(0.7, 0.66, 0.71)), cL = (alb + (1.0 - alb) * (0.1 + 0.12 * tBlo)) * vec3(1.03, 1.0, 0.96);
    if (tBlo > 0.5) tEm += vec3(0.09, 0.03, 0.05) * (1.0 - lit) * tAo + vec3(1.0, 0.8, 0.88) * pow(1.0 - max(0.0, dot(nn, uV)), 3.0) * max(0.0, dot(nn, Lk) + 0.4) * 0.16;   // (light through the petals on the shadow side, a soft pink rim)
    vec3 c = lit < 0.5 ? mix(cS, alb, lit * 2.0) : mix(alb, cL, lit * 2.0 - 1.0);
    c *= 0.93 + 0.1 * (0.5 + 0.5 * nn.z); c *= mix(0.6, 1.0, tAo); c *= 1.0 - tCav * 0.6;
    vec3 hh = normalize(Lk + uV); float nh = max(0.0, dot(nn, hh));
    c += tGl * (smoothstep(0.955, 0.97, nh) * 0.55 + pow(nh, 18.0) * 0.12) * tSun * vec3(1.0, 0.98, 0.92);
    float ndv = max(0.0, dot(nn, uV)); c += smoothstep(0.6, 0.75, 1.0 - ndv) * max(0.0, dot(nn, uLR) + 0.3) * uRim * 0.12 * tAo;
    c = mix(c, alb * (0.86 + 0.14 * tAo), tUnl) + tEm;
    if (tBlo > 0.5) { float fk = smoothstep(0.3, 0.75, lit); c = mix(c, vec3(1.0, 0.95, 0.97), max(tFl, 0.0) * fk * 0.75); c = mix(c, vec3(0.93, 0.5, 0.62), max(-tFl, 0.0) * fk); }   // (the little blossoms only where the light falls)
    gl_FragColor = vec4(clamp(c, 0.0, 1.0) * uAlpha, uAlpha); return; }
  /*</TB-MAT>*/
  /*<BM-BAS-MAT ids 1140..1159 (v478 BM: 20zt5-basilica-brood-gl.js, Rift 09's brood baked into sprite frames once). A standalone block (not in the else-if chain: SwiftShader mis-shades deep chains); it always returns. Its passes carry the land's key light in uAmb and its rim in uRim (the cloister's pale daylight and the slits' red, the courtyard's lilac-white and ochre, the sanctuary's dim warmth and red). Every pattern from the surface's own coordinates. 1140 stone: .0 a calcite leech's shell (pale cream calcite, polished and wet, ochre growth bands from vA.y = its place along the cone, light through its thin rim, the mouth end blushing), .1 weathered calcite blocks (a sentinel: grit, fine cracks from a cellular pattern, ochre dust in the hollows, worn bright edges), .2 a fresh fracture (white crystalline calcite with glints; uGlow a faint red heat in it), .3 black basalt (pitted with vesicles, worn smooth faces, ochre dust in the pits), .4 ochre inlay (gilded flecks); 1141 light (emissive only: uKind 0 red eye-light, 1 ochre gold, 2 calcite white; uGlow its strength), 1142 a wet eye (a sphere looking along +x: moist bone sclera with faint veins, a red iris with two scales of fibres and a dark limbal ring, a slit pupil (uKind 1 narrowed), a clear cornea with a key glint and a window reflection; uGlow its iris glowing), .1 fleshy lids (pale grey-pink stone-flesh, wet at the rim, a crease; uKind 1: shut, a dark seam across), .2 a floating glass orb (deep red glass with depth, an inner glow toward you, a slit pupil, swirls, a hard glint; uGlow its blaze, uKind 1 the pupil narrowed); 1143 chitin (.0 a scarab's glossy black elytra with punctures holding calcite dust and a faint bronze-ochre sheen, .1 its legs and mandibles: dull, jointed, .2 a groove); 1144 .0 a wet red throat (folds; uGlow the coal deep in it), .1 a bead of petrifying calcite (milky glass, a red heart seen through it); uGlow2 a white flash, uFx a death's drain of colour, uWear the part's seed>*/
  if (id >= 1140 && id <= 1159) {   // ---- (v478 BM) the Basilica's brood
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0);
    vec3 EC = uKind < 0.5 ? vec3(1.95, 0.4, 0.3) : uKind < 1.5 ? vec3(1.75, 1.2, 0.5) : vec3(1.62, 1.56, 1.42);
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 23.0 + L.y * 11.0 + sd);
    vec3 hq0 = normalize(uLK + uV);
    if (id == 1141) { float fl = 0.88 + 0.24 * vn(L.xy * 9.0 + L.z * 5.0 + vec2(tt * 1.3, -tt));
      vec3 c = mix(EC * 0.8, vec3(1.9, 1.5, 1.3), pow(ndv0, 2.4) * 0.45) * (0.45 + 0.8 * gl) * fl * (1.0 - dead * 0.85);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.5, cvv = 0.0, cc = 0.0, mt = 0.0, occ = clamp(ao, 0.0, 1.0) * 0.4 + 0.6, eg = clamp(edge, 0.0, 1.0);
    if (id == 1140) {
      if (sk == 0) { float al = edge, band = smoothstep(0.3, 0.5, abs(fract(al * 13.5 + w1 * 0.25) - 0.5)), vein = smoothstep(0.03, 0.0, abs(lbF(L.yz * 2.6 + L.x * 1.4 + sd) - 0.52));
        a = mix(vec3(0.93, 0.89, 0.8), vec3(0.78, 0.68, 0.5), band * 0.45) * (0.93 + 0.1 * w2); a = mix(a, vec3(0.7, 0.6, 0.46), vein * 0.35); a = mix(a, vec3(0.94, 0.78, 0.72), smoothstep(0.88, 1.0, al) * 0.35);
        rg = 0.26 + 0.1 * w3; cc = 0.75; thru = vec3(0.75, 0.5, 0.38) * 0.42; cvv += band * 0.08; eg = 0.0; }
      if (sk == 1) { vec2 cp = lbC(L.xy * 3.2 + L.z * vec2(1.7, -2.3) + sd); float crk = 1.0 - smoothstep(0.0, 0.035, cp.y - cp.x), grit = vn(L.xy * 29.0 + L.z * 17.0 + sd) * 0.6 + w3 * 0.4;
        a = vec3(0.82, 0.78, 0.68) * (0.84 + 0.2 * w1) * (0.9 + 0.14 * grit); a = mix(a, vec3(0.6, 0.5, 0.34), smoothstep(0.55, 0.85, w2) * 0.3 + (1.0 - occ) * 0.5);
        a = mix(a, vec3(0.26, 0.22, 0.18), crk * 0.65); a = mix(a, vec3(0.97, 0.95, 0.88), eg * 0.3); rg = 0.85; cvv += crk * 0.2; emi += vec3(1.9, 0.4, 0.3) * crk * gl * 0.12; }
      if (sk == 2) { float gli = step(0.9, hs(floor(L.xy * 26.0 + L.z * 13.0) + sd)); a = vec3(0.97, 0.95, 0.9) * (0.88 + 0.14 * w2); rg = 0.4; cc = 0.4; thru = vec3(0.6, 0.55, 0.5) * 0.3;
        emi += vec3(1.0) * gli * 0.25 * pow(max(0.0, dot(reflect(-uV, n), uLS)), 4.0) + vec3(1.9, 0.4, 0.3) * gl * 0.18 * (0.5 + 0.5 * w1); }
      if (sk == 3) { vec2 cp = lbC(L.xy * 7.0 + L.z * vec2(2.1, 1.3) + sd); float pit = 1.0 - smoothstep(0.08, 0.2, cp.x);
        a = vec3(0.1, 0.098, 0.11) * (0.85 + 0.3 * w1); a = mix(a, vec3(0.46, 0.4, 0.28), pit * 0.35); rg = 0.42 + 0.2 * w2; cc = 0.3; cvv += pit * 0.3; a = mix(a, vec3(0.3, 0.29, 0.3), eg * 0.45); }
      if (sk == 4) { float fk = step(0.86, hs(floor(L.xy * 40.0 + L.z * 23.0) + sd)); a = vec3(0.66, 0.56, 0.36) * (0.85 + 0.25 * w1); rg = 0.55 - fk * 0.35; mt = fk * 0.8; a = mix(a, vec3(1.0, 0.84, 0.5), fk * 0.6); } }
    if (id == 1142) { vec3 d = normalize(L);
      if (sk == 0) { float c = d.x, ir = 0.4, iris = smoothstep(ir, ir + 0.04, c), lim = exp(-pow((c - ir - 0.035) / 0.025, 2.0)), an = atan(d.z, d.y);
        float fib = vn(vec2(an * 9.0, c * 34.0) + sd) * 0.6 + vn(vec2(an * 26.0, c * 70.0) + sd) * 0.4, pw = uKind > 0.5 ? 0.035 : 0.07;
        float pup = (1.0 - smoothstep(pw * 0.7, pw, abs(d.y) / (0.35 + 0.65 * smoothstep(0.78, 1.0, c)))) * smoothstep(0.78, 0.83, c);
        float vein = smoothstep(0.03, 0.0, abs(vn(vec2(an * 5.0, c * 9.0) + sd) - 0.5)) * (1.0 - smoothstep(0.2, ir, c)) * 0.6;
        a = mix(vec3(0.9, 0.84, 0.74), vec3(0.75, 0.3, 0.26), vein * 0.5); vec3 ic = mix(vec3(0.62, 0.07, 0.05), vec3(0.95, 0.32, 0.12), fib) * (0.8 + 0.3 * smoothstep(0.88, 0.95, c));
        a = mix(a, ic, iris); a = mix(a, vec3(0.08, 0.02, 0.02), lim * 0.8 * iris); a = mix(a, vec3(0.01, 0.005, 0.005), pup);
        emi += vec3(1.8, 0.35, 0.18) * iris * (1.0 - pup) * (0.08 + 0.45 * gl) * (0.6 + 0.4 * fib); rg = 0.04; cc = 1.5; occ = 1.0;
        float win = smoothstep(0.92, 0.99, dot(reflect(-uV, n), normalize(uLS + vec3(-0.3, 0.2, 0.0)))); emi += vec3(1.2) * win * 0.5 * (1.0 - dead); }
      if (sk == 1) { float crease = smoothstep(0.08, 0.0, abs(d.z)) * step(0.0, d.x) * step(0.5, uKind);
        a = mix(vec3(0.7, 0.58, 0.55), vec3(0.82, 0.72, 0.66), 0.4 + 0.4 * w1); a = mix(a, vec3(0.5, 0.3, 0.3), eg * 0.3 + crease * 0.7); rg = 0.35; cc = 0.6; thru = vec3(0.8, 0.35, 0.3) * 0.35; cvv += crease * 0.5; }
      if (sk == 2) { float c = d.x, pw = uKind > 0.5 ? 0.04 : 0.09, pup = (1.0 - smoothstep(pw * 0.7, pw, abs(d.y))) * smoothstep(0.8, 0.86, c), sw = vn(vec2(atan(d.z, d.y) * 3.0 + tt * 0.8 + c * 4.0, c * 6.0 - tt * 0.5) + sd);
        a = vec3(0.3, 0.025, 0.035) * (0.7 + 0.5 * sw); a = mix(a, vec3(0.01, 0.0, 0.0), pup); rg = 0.03; cc = 1.6; occ = 1.0;
        emi += vec3(1.9, 0.32, 0.22) * (pow(ndv0, 1.6) * (0.25 + 0.6 * gl) + smoothstep(0.55, 0.9, sw) * 0.15 * gl) * (1.0 - pup * 0.9) + vec3(2.0, 0.9, 0.6) * pow(ndv0, 8.0) * gl * 0.25; } }
    if (id == 1143) {
      if (sk == 0) { vec2 pq = L.xy * vec2(9.0, 14.0) + sd; float pun = (1.0 - smoothstep(0.12, 0.22, length(fract(pq) - 0.5))) * step(0.35, hs(floor(pq))), frs2 = pow(1.0 - ndv0, 2.5);
        a = vec3(0.05, 0.048, 0.055) * (0.85 + 0.3 * w1); a = mix(a, vec3(0.4, 0.38, 0.33), pun * 0.3); rg = 0.16 + 0.08 * w2; cc = 1.1; cvv += pun * 0.1;
        emi += mix(vec3(0.55, 0.4, 0.2), vec3(0.4, 0.42, 0.5), w2) * frs2 * 0.22; }
      if (sk == 1) { float jt = smoothstep(0.42, 0.5, abs(fract(L.x * 6.0) - 0.5)); a = vec3(0.07, 0.065, 0.06) * (0.8 + 0.3 * w1); rg = 0.5; cc = 0.4; cvv += jt * 0.3; }
      if (sk == 2) { a = vec3(0.02, 0.02, 0.022); rg = 0.3; cc = 0.5; } }
    if (id == 1144) {
      if (sk == 0) { vec3 d = normalize(L); float fold = 0.5 + 0.5 * sin(atan(d.y, d.x) * 7.0 + w1 * 2.0), deep = smoothstep(-0.05, -0.36, L.z);
        a = mix(vec3(0.17, 0.03, 0.035), vec3(0.05, 0.008, 0.01), fold * 0.5 + deep * 0.6); rg = 0.18; cc = 1.0; cvv += fold * 0.25; thru = vec3(0.7, 0.1, 0.08) * 0.3; emi += vec3(1.7, 0.3, 0.18) * deep * gl * 0.35; }
      if (sk == 1) { float frs2 = pow(1.0 - ndv0, 2.2); a = vec3(0.9, 0.88, 0.82); rg = 0.06; cc = 1.3; thru = vec3(0.6, 0.55, 0.5) * 0.5; emi += vec3(1.5, 0.3, 0.22) * pow(ndv0, 3.0) * (0.25 + 0.3 * gl) + vec3(0.9) * frs2 * 0.15; } }
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0), wrap = max(0.0, (ndl0 + 0.45) / 1.45);
    vec3 key = uAmb, ambC = mix(uAmb * 0.2 + vec3(0.06, 0.05, 0.05), uRim * 0.16 + uAmb * 0.27 + vec3(0.06, 0.05, 0.05), 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    float nh = max(0.0, dot(n, hq0)), pw2 = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw2) * (pw2 + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr2 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr2, uUP);
    vec3 envC = ru > 0.0 ? mix(uAmb * 0.46, uRim * 0.4 + uAmb * 0.24, smoothstep(0.0, 0.6, ru)) : mix(uAmb * 0.4, uAmb * 0.16 + vec3(0.04, 0.03, 0.03), smoothstep(0.0, -0.4, ru));
    envC += uAmb * 1.2 * smoothstep(0.86, 0.97, dot(rr2, uLS)) / (1.0 + rg * 5.0);
    vec3 Fr = mix(mix(vec3(0.04), a, mt), vec3(1.0), frs * (1.0 - rg * 0.6));
    vec3 col = a * (1.0 - mt * 0.82) * (mix(ndl, wrap, 0.55) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (Fr * (0.35 + 0.65 * mt) + 0.65 * (1.0 - mt) * Fr);
    if (cc > 0.0) col += cc * (pow(nh, 220.0) * 3.0 * ndl + 0.3 * frs * envC) * occ;
    col += thru * (0.6 + 0.4 * max(0.0, -ndl0)) * uAmb;
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.5 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.4);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.78, 0.76, 0.74), dead * 0.75); }
    col += emi * (1.0 - dead * 0.9) + vec3(1.0, 0.98, 0.95) * clamp(uGlow2, 0.0, 1.0) * (0.3 + 0.5 * pow(1.0 - ndv0, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</BM-BAS-MAT>*/
  /*<YG-SAD-MAT ids 1860..1879 (v576 YG: 20zzm9a-yog-gl.js, R13_YOG_GL: Yog-Sothoth the All Knowing, Rift 13 Sadness's guardian, drawn live; its Witnesses and the four tether posts rendered once into pictures). A standalone block (it always returns; separate ifs). Lit by Mirror Lake's night (uAmb the moon's silver-blue key from the upper left, uRim the eyes' gold); the pass's occluder spheres (occlusion, soft key shadows). Detailed cel shading: three soft bands (a deep indigo shadow, the colour, a cool light), wet highlights and a clear coat, light through the skin, a gold rim.
     1860 skin: .0 the body (edge a socket's swelling crest 0..1, aux its occlusion; uKind the final cast 0..1, the veins' light), .1 a tendril (edge round it, 0.5 its underside; aux along it 0 root .. 1 tip; uGlow an attacking pair lit; uKind its act 0..1), .2 an eyelid (edge its outer side), .3 a Witness's skin (uFx frozen)
     1861 an eye (.0 small, .1 the great eye, .2 a Witness's): edge / aux its axis (azimuth, elevation, 0..1 each); uKind / uSpill the place it looks at (model x, y; z 0.6); uWear the slit's width; uGlow the iris's light; uFx shut (dead); each blinks on its own clock
     1862 gold light (a drip, a bead; uGlow its strength)
     1863 the tether posts' stone (weathered blue-grey, carved bands, moss in the joints, wet)
     1864 a post's sigil plate (its local disc, radius 1; uKind 0 a golden eye, 1 a violet spiral, 2 a cyan crescent, 3 a crimson triangle; uGlow its light)>*/
  if (id >= 1860 && id <= 1879) {
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0), eg = clamp(edge, 0.0, 1.0), tt = uTime, frs0 = pow(1.0 - ndv0, 2.0);
    vec3 GOLD = vec3(1.0, 0.7, 0.2);
    if (id == 1862) { vec3 c = mix(vec3(1.3, 0.72, 0.2), vec3(2.0, 1.75, 1.1), ndv0 * ndv0) * (0.6 + 0.5 * gl) * (1.0 - dead * 0.8);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 1864) { vec2 p = L.xy; float r = length(p), an = atan(p.y, p.x), k = floor(uKind + 0.5), sy = 0.0;
      vec3 sc = k < 0.5 ? vec3(1.0, 0.8, 0.25) : k < 1.5 ? vec3(0.72, 0.45, 1.0) : k < 2.5 ? vec3(0.35, 0.92, 1.0) : vec3(1.0, 0.22, 0.3);
      if (k < 0.5) { float lens = abs(p.y) - 0.5 * (1.0 - p.x * p.x / 0.6); float ol = 1.0 - smoothstep(0.03, 0.08, abs(lens)); float iris = 1.0 - smoothstep(0.26, 0.3, r); float pu = 1.0 - smoothstep(0.85, 1.0, length(vec2(p.x / 0.07, p.y / 0.24))); sy = max(ol * step(abs(p.x), 0.78), iris * (1.0 - pu)); }
      else if (k < 1.5) { float f = fract(an / 6.28318 + r * 1.9 - 0.25); sy = (1.0 - smoothstep(0.07, 0.13, abs(f - 0.5))) * smoothstep(0.05, 0.12, r) * (1.0 - smoothstep(0.72, 0.8, r)); }
      else if (k < 2.5) { float a1 = 1.0 - smoothstep(0.66, 0.7, r), a2 = 1.0 - smoothstep(0.54, 0.58, length(p - vec2(0.27, 0.12))); sy = a1 * (1.0 - a2); }
      else { vec2 q = vec2(abs(p.x), p.y + 0.12); float d1 = q.y * 0.5 + q.x * 0.866 - 0.36, d2 = -q.y - 0.36 * 0.5, d = max(d1, d2); sy = 1.0 - smoothstep(-0.02, 0.03, abs(d + 0.07) - 0.07); }
      float rim = smoothstep(0.86, 0.94, r) * (1.0 - smoothstep(0.97, 1.02, r));
      vec3 bg = mix(vec3(0.05, 0.055, 0.12), vec3(0.1, 0.11, 0.2), 0.5 + 0.5 * vn(p * 7.0)) * (0.6 + 0.4 * max(0.0, dot(n, uLK)));
      vec3 c = bg + sc * sc * 0.25 * (1.0 - smoothstep(0.0, 0.9, r)) * gl + sc * sy * (0.9 + 0.9 * gl) + sc * rim * (0.5 + 0.6 * gl) + vec3(1.0, 0.95, 0.9) * sy * 0.25 * gl;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 1861) {
      // the eye's own axis and the place it looks at; its iris turned toward that, no further than its socket lets it
      float az = (edge - 0.5) * 6.28318, el = (ao - 0.5) * 3.14159; vec3 ax = vec3(cos(el) * cos(az), cos(el) * sin(az), sin(el)), NE = NL;
      vec3 tg = normalize(vec3(uKind, uSpill, 0.6) - vW); float mxA = sk == 1 ? 0.3 : sk == 2 ? 0.2 : 0.42, cmx = cos(mxA), ca = dot(tg, ax);
      if (ca < cmx) { vec3 pp = tg - ax * ca; float lp = length(pp); pp = lp > 1e-4 ? pp / lp : vec3(1.0, 0.0, 0.0); tg = ax * cmx + pp * sin(mxA); }
      vec3 ex = cross(vec3(0.0, 0.0, 1.0), tg); float lx = length(ex); ex = lx > 1e-3 ? ex / lx : vec3(1.0, 0.0, 0.0); vec3 ey = cross(tg, ex);
      float irisR = sk == 1 ? 0.92 : 0.98, dd = dot(NE, tg); vec2 q = vec2(dot(NE, ex), dot(NE, ey)) / sin(irisR); float rr = dd > 0.0 ? length(q) : 3.0, th = atan(q.y, q.x);
      float seed = hs(vec2(az * 7.13, el * 13.7)), pw = clamp(uWear, 0.06, 0.9);
      // the slit (vertical, a cat's), a fine dark rim round it
      float wp = pw * 0.55 + 0.02, slit = length(vec2(q.x / wp, q.y / 0.88)), pupil = 1.0 - smoothstep(0.86, 1.0, slit), prim = (1.0 - smoothstep(0.7, 1.0, length(vec2(q.x / (wp * 2.2 + 0.07), q.y / 0.93)))) * (1.0 - pupil);
      // the iris: gold to amber outward, radial fibres in two scales, a dark limbal ring, veins of light (the great eye's like lightning)
      float fib = vn(vec2(th * 10.0 + seed * 9.0, rr * 3.0)) * 0.6 + vn(vec2(th * 31.0, rr * 9.0 + seed)) * 0.4;
      vec3 ir = mix(vec3(1.0, 0.9, 0.45), vec3(0.98, 0.58, 0.1), smoothstep(0.05, 0.8, rr)); ir = mix(ir, vec3(0.5, 0.18, 0.02), smoothstep(0.78, 1.0, rr)); ir *= 0.72 + 0.5 * fib;
      ir = mix(ir, vec3(0.78, 0.3, 0.04), prim * 0.55);
      vec2 cq = vec2(th * (sk == 1 ? 2.4 : 1.6) + seed * 5.0, rr * (sk == 1 ? 3.2 : 2.2) - tt * 0.05); vec2 c1 = lbC(cq); float vein = (1.0 - smoothstep(0.0, sk == 1 ? 0.07 : 0.05, c1.y - c1.x)) * smoothstep(0.2, 0.45, rr) * (1.0 - smoothstep(0.85, 1.0, rr));
      // the sclera past the iris: pale gold shading to lilac under the lid, fine veins
      float sv = 1.0 - smoothstep(0.0, 0.035, abs(vn(vec2(th * 4.0, rr * 5.0) + seed * 3.0) - 0.5));
      vec3 scl = mix(vec3(0.62, 0.3, 0.06), vec3(0.3, 0.1, 0.2), smoothstep(1.0, 1.5, rr)); scl = mix(scl, vec3(0.75, 0.3, 0.08), sv * 0.3);
      float isI = 1.0 - smoothstep(0.97, 1.03, rr);
      vec3 base = mix(scl, ir, isI); base = mix(base, vec3(0.02, 0.005, 0.015), pupil * isI);
      // its lids: a blink on its own clock (the dead shut)
      vec3 eyA = normalize(vec3(0.0, 0.0, 1.0) - ax * ax.z + vec3(1e-4, 0.0, 0.0)); float yv = dot(NE, eyA);
      float bp = fract(tt * (0.07 + 0.05 * seed) + seed * 5.0), blink = sk >= 1 ? 0.0 : smoothstep(0.0, 0.012, bp) * (1.0 - smoothstep(0.03, 0.05, bp)), shut = max(blink, dead);
      float hT = mix(1.1, -0.06, shut), hB = mix(1.1, 0.06, shut), cover = clamp(smoothstep(hT - 0.04, hT + 0.04, yv) + 1.0 - smoothstep(-hB - 0.04, -hB + 0.04, yv), 0.0, 1.0);
      // light: the eye's wet ball lit softly, the iris glowing from within, a hard glint and the sky in the cornea
      float ndl = dot(n, uLK), lit = 0.42 + 0.58 * smoothstep(-0.25, 0.6, ndl), sh = uNOcc > 0.5 && uLow < 0.5 ? occSH(vW, uLK) : 1.0;
      vec3 col = base * lit * uAmb * (0.55 + 0.45 * sh) * 0.85;
      col += ir * isI * (1.0 - pupil) * (0.35 + 0.8 * gl) * (sk == 1 ? 0.85 : 0.7) + scl * (1.0 - isI) * 0.25 * gl + vec3(1.6, 1.1, 0.4) * vein * isI * (0.15 + 0.6 * gl) * (sk == 1 ? 1.2 : 0.7);
      col += vec3(0.9, 0.25, 0.05) * pupil * isI * 0.08 * gl;
      vec3 hq = normalize(uLK + uV); float nh = max(0.0, dot(n, hq)); col += vec3(1.0, 0.98, 0.94) * (pow(nh, 260.0) * 2.4 + smoothstep(0.93, 0.95, pow(nh, 20.0)) * 0.35) * sh;
      vec3 rr2 = 2.0 * dot(n, uV) * n - uV; col += vec3(0.35, 0.4, 0.7) * smoothstep(0.2, 0.7, dot(rr2, uUP)) * pow(1.0 - ndv0, 2.5) * 0.5 + uRim * 0.18 * smoothstep(0.5, 0.9, 1.0 - ndv0) * max(0.0, dot(n, uLR) + 0.3);
      vec3 lidC = mix(vec3(0.2, 0.06, 0.34), vec3(0.42, 0.17, 0.62), 0.5 + 0.5 * vn(L.xy * 9.0)) * lit * uAmb; float lash = 1.0 - smoothstep(0.0, 0.05, min(abs(yv - hT), abs(yv + hB)));
      col = mix(col, lidC, cover); col = mix(col, vec3(0.05, 0.01, 0.08), lash * 0.7 * (1.0 - cover * 0.5) * step(0.02, shut + 0.03));
      if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.7, 0.66, 0.8), dead * 0.75); }
      col += vec3(1.0, 0.92, 0.8) * clamp(uGlow2, 0.0, 1.0) * 0.35;
      gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.4, cc = 0.0, cvv = 0.0, occ = 1.0, wet = 0.6;
    float w1 = vn(L.xy * 1.6 + L.z * 1.2 + sd), w2 = vn(L.yz * 4.1 + L.x * 2.6 + sd * 0.7);
    // (the skin's relief: a soft wrinkled height field tilting the normal; none on low)
    if (id == 1860 && uLow < 0.5) { float fq = sk == 1 ? 4.0 : sk == 2 ? 9.0 : 3.2; vec2 bq = L.xy * fq + vec2(L.z * fq * 0.7, -L.z * fq * 0.45) + sd;
      float h0 = vn(bq) + 0.5 * vn(bq * 2.3 + 4.1), hx = vn(bq + vec2(0.07, 0.0)) + 0.5 * vn((bq + vec2(0.07, 0.0)) * 2.3 + 4.1), hy = vn(bq + vec2(0.0, 0.07)) + 0.5 * vn((bq + vec2(0.0, 0.07)) * 2.3 + 4.1);
      vec3 gr = vec3(hx - h0, hy - h0, (hx - h0) * 0.7 - (hy - h0) * 0.4) / 0.07; n = normalize(n - (gr - dot(gr, n) * n) * (sk == 1 ? 0.05 : 0.07)); }
    if (id == 1860) {
      // stars inside the skin: points in surface cells twinkling (the reflections of a sky that is not there)
      vec2 sq = (sk == 1 ? vec2(L.x * 2.3 + L.z * 1.7, L.y * 2.3 - L.z * 1.1) : L.xy * 2.6 + L.z * 1.9) + sd; vec2 sc1 = lbC(sq); float star = (1.0 - smoothstep(0.0, 0.06, sc1.x)) * step(0.55, hs(floor(sq) + 3.1)) * (0.55 + 0.45 * sin(tt * 2.3 + hs(floor(sq)) * 40.0));
      if (sk == 0 || sk == 3) { vec2 qq = L.xy * 0.9 + vec2(L.z * 0.8, -L.z * 0.5) + sd; vec2 wq = qq + vec2(vn(qq * 0.8 + 3.0), vn(qq * 0.8 + 9.0)) * 1.5;
        float vm = smoothstep(0.4, 0.72, vn(qq * 0.5 + 5.0)), vein = (1.0 - smoothstep(0.0, 0.04, abs(vn(wq * 1.4) - 0.5))) * vm, mot = vn(qq * 0.45 + 11.0), cr = 1.0 - clamp(ao, 0.0, 1.0), low = smoothstep(0.1, -0.6, hm);
        a = mix(vec3(0.12, 0.04, 0.27), vec3(0.24, 0.075, 0.42), mot); a = mix(a, vec3(0.2, 0.06, 0.44), smoothstep(0.55, 0.85, w1) * 0.6); a = mix(a, vec3(0.1, 0.04, 0.24), low * 0.55);
        a = mix(a, vec3(0.5, 0.24, 0.72), eg * 0.6); a = mix(a, vec3(0.05, 0.015, 0.12), cr * 0.8); a = mix(a, vec3(0.42, 0.1, 0.5), vein * 0.55);
        rg = 0.26 + 0.12 * w2; cc = 1.0; thru = vec3(0.6, 0.15, 0.9) * 0.12; cvv = cr * 0.35 + vein * 0.08; occ = 1.0 - cr * 0.7;
        emi += vec3(0.75, 0.3, 1.0) * vein * (0.03 + 0.3 * clamp(uKind, 0.0, 1.0)) * (0.6 + 0.4 * sin(tt * 1.7 + qq.x * 3.0)) + vec3(1.0, 0.92, 0.75) * star * 0.9 * (1.0 - dead);
        if (sk == 3) { a *= 1.1; if (dead > 0.0) a = mix(a, vec3(0.55, 0.6, 0.75), dead * 0.8); } }
      if (sk == 1) { float al = clamp(ao, 0.0, 1.0), und = smoothstep(0.25, 0.05, abs(eg - 0.5)), str = vn(vec2(al * 40.0, eg * 22.0 + sd)), band = pow(abs(sin(al * 3.14159 * 9.0 + eg * 2.0)), 14.0);
        a = mix(vec3(0.16, 0.05, 0.32), vec3(0.3, 0.1, 0.5), vn(vec2(al * 9.0 + sd, eg * 4.0))); a = mix(a, vec3(0.5, 0.3, 0.72), und * 0.6); a *= 0.9 + 0.16 * str; a = mix(a, a * 0.7, band * 0.4);
        float tipG = smoothstep(0.78, 0.97, al); a = mix(a, vec3(0.9, 0.58, 0.12), tipG * 0.9);
        rg = 0.2; cc = 1.5; wet = 1.0; thru = vec3(0.7, 0.3, 1.0) * 0.2; cvv = band * 0.15;
        emi += vec3(1.0, 0.92, 0.75) * star * 0.55 * (1.0 - dead) + GOLD * tipG * (1.1 + 0.6 * gl) + vec3(0.7, 0.4, 1.0) * gl * 0.18 * (0.5 + 0.5 * sin(al * 30.0 - tt * 9.0)); }
      if (sk == 2) { float inr = 1.0 - eg; a = mix(vec3(0.34, 0.12, 0.54), vec3(0.18, 0.05, 0.32), smoothstep(0.3, 0.9, inr)); a = mix(a, vec3(0.55, 0.3, 0.78), smoothstep(0.55, 0.75, eg) * 0.35); a *= 0.9 + 0.2 * w2;
        rg = 0.18; cc = 1.4; wet = 1.0; thru = vec3(0.6, 0.2, 0.9) * 0.14; cvv = smoothstep(0.6, 1.0, inr) * 0.4; emi += GOLD * 0.06 * gl * smoothstep(0.7, 1.0, inr) + vec3(1.0, 0.92, 0.75) * star * 0.3 * (1.0 - dead); } }
    if (id == 1863) { vec3 ap = abs(NL); vec2 fq = ap.z > 0.6 ? L.xy : ap.x > ap.y ? vec2(L.y, L.z) : vec2(L.x, L.z); vec2 c1 = lbC(fq * 5.0 + sd);
      float grit = vn(fq * 23.0 + sd), crack = 1.0 - smoothstep(0.0, 0.035, c1.y - c1.x), moss = smoothstep(0.55, 0.8, vn(fq * 3.0 + 7.0 + sd)) * smoothstep(0.2, -0.4, L.z - 0.4), band = smoothstep(0.03, 0.0, abs(fract(L.z * 3.2) - 0.5) - 0.44);
      a = mix(vec3(0.3, 0.33, 0.42), vec3(0.45, 0.48, 0.56), vn(fq * 2.0 + sd)); a *= 0.85 + 0.25 * grit; a = mix(a, vec3(0.12, 0.13, 0.2), crack * 0.6 + band * 0.4); a = mix(a, vec3(0.2, 0.3, 0.2), moss * 0.6); a = mix(a, a * 1.25, eg * 0.5);
      rg = 0.45 - 0.2 * smoothstep(0.4, 0.8, vn(fq * 6.0)); cc = 0.6; wet = 0.8; cvv = crack * 0.3; }
    float ndl0 = dot(n, uLK), sh = uNOcc > 0.5 && uLow < 0.5 ? occSH(vW, uLK) : 1.0; occ *= uNOcc > 0.5 ? occAO(vW, n) : 1.0;
    float x = ndl0 * (0.3 + 0.7 * sh), band2 = 0.5 * smoothstep(-0.12, 0.12, x) + 0.5 * smoothstep(0.42, 0.66, x);
    vec3 shC = a * vec3(0.32, 0.3, 0.62) * 0.6, liC = a * vec3(1.12, 1.12, 1.22) + vec3(0.02, 0.02, 0.035);
    vec3 dif = band2 < 0.5 ? mix(shC, a, band2 * 2.0) : mix(a, liC, band2 * 2.0 - 1.0);
    vec3 col = dif * uAmb * (0.82 + 0.18 * clamp(x * 0.5 + 0.5, 0.0, 1.0)) * (0.5 + 0.5 * occ);
    col += a * mix(vec3(0.05, 0.04, 0.12), vec3(0.09, 0.08, 0.2), 0.5 + 0.5 * hm) * occ;
    vec3 hq0 = normalize(uLK + uV); float nh = max(0.0, dot(n, hq0)), pw2 = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw2) * (pw2 + 2.0) / 8.0 * max(0.0, ndl0);
    float wetN = uLow > 0.5 ? 1.0 : smoothstep(0.3, 0.7, vn(L.xy * 6.0 + L.z * 5.0 + sd * 3.0));
    float glint = pow(nh, 150.0) * 2.0 + smoothstep(0.6, 0.66, pow(nh, 28.0)) * 0.45 * wetN;
    col += vec3(0.94, 0.95, 1.0) * glint * cc * 0.5 * sh * (0.5 + 0.5 * wet) * max(0.0, ndl0 + 0.2) * uAmb;
    col += a * spec * 0.2 * uAmb * sh;
    vec3 rr3 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr3, uUP);
    vec3 envC = ru > 0.0 ? mix(vec3(0.08, 0.08, 0.2), vec3(0.22, 0.24, 0.48), smoothstep(0.0, 0.7, ru)) : vec3(0.06, 0.05, 0.12) + vec3(0.25, 0.17, 0.05) * smoothstep(0.0, -0.5, ru) * 0.5;
    col += envC * pow(1.0 - ndv0, 3.5) * cc * 0.45 * occ;
    col += thru * (0.3 + 0.7 * max(0.0, -ndl0)) * uAmb * (0.5 + 0.5 * frs0);
    col += smoothstep(0.45, 0.9, 1.0 - ndv0) * max(0.0, dot(n, uLR) + 0.3) * uRim * 0.3 * (0.4 + 0.6 * occ);
    col *= 1.0 - min(0.7, cvv * 0.6);
    if (dead > 0.0 && !(id == 1860 && sk == 3)) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.66, 0.64, 0.78), dead * 0.7); }
    col += emi * (1.0 - dead * 0.85) + vec3(0.95, 0.92, 1.0) * clamp(uGlow2, 0.0, 1.0) * (0.25 + 0.45 * frs0);
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</YG-SAD-MAT>*/
  /*<RL-LOVE-MAT ids 1760..1779 (v574 RL: 20zzm6-r13-love-gl.js, Rift 13's Love brood baked into sprite frames once). A standalone block (it always returns; separate ifs). Passes carry the rainforest's honey sunlight key in uAmb (from the upper left, uLK) and the lagoon's turquoise bounce and rim in uRim.
     Sheets (1760: leaves, petals, membranes) carry their own coordinates: vA.y the place along the sheet from its root 0 .. its tip 1, vA.z across it 0..1 (0.5 its midline); drawn from both sides, the sun shining through them (a thru term, strongest when the key is behind the sheet).
     1760 sheets: .0 a leaf blade (the fae's rigid wings and leaf hair: jade, a pale midrib and side veins, light through it, a wet clear coat with dew beads), .1 a white moth-orchid petal (a pink blush toward the root, fine radiating veins, fuchsia freckles, a crystalline sparkle), .2 a blush petal (the fae's skirt, the stag's blush blossoms), .3 the drake's membrane (emerald, glass-thin, fine wrinkles, an iridescent sheen; vA.y the span, vA.z the chord), .4 the orchid's lip (fuchsia, a gold callus at the root; uGlow its heart lit)
     1761 skins: .0 the fae's green body (smooth plant skin, faint leaf veins), .1 the mantis's pale green chitin (satin, fine bands, a blush), .2 the drake's emerald scales (cells, iridescent, glossy, a pale jade belly), .3 the stag's pale hide (short fur, faint fawn dapples, a cream belly, a soft sheen), .4 pale skin (the fae's face and hands)
     1762 .0 moss (soft and fuzzy: clumps, fibres, a velvet sheen, light through the tips, a ragged silhouette), .1 antler (pale bone, grooves), .2 the lance's wood (grain along it), .3 hooves (dark glossy horn), .4 a thorn (the builder's aux: root 1 .. tip 0, green into ivory into a crimson point)
     1763 lights and glass: .0 the drake's clear amber throat (glass full of glowing honey, its own alpha; uGlow), .1 a dark glossy eye, .2 the red vine (glossy; uGlow its light), .3 the mantis's compound eye (pale green facets, a dark pseudopupil looking at you), .4 an emissive core (uKind 0 fuchsia, 1 honey; uGlow)
     uGlow2 a white flash, uFx a death's drain of colour, uWear the part's seed>*/
  if (id >= 1760 && id <= 1779) {
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0), frs0 = pow(1.0 - ndv0, 2.0), eg = clamp(edge, 0.0, 1.0);
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 21.0 + L.y * 13.0 + sd);
    vec3 hq0 = normalize(uLK + uV); float ndl0 = dot(n, uLK), nh0 = max(0.0, dot(n, hq0));
    vec3 skyC = mix(uRim * 0.4 + uAmb * 0.08, uAmb * 0.34 + vec3(0.1, 0.16, 0.08), 0.5 + 0.5 * hm);
    if (id == 1763) { vec3 c = vec3(0.0); float al = 1.0;
      if (sk == 0) { float fr = pow(1.0 - ndv0, 2.2), sw = vn(L.xy * 7.0 + L.z * 5.0 + sd), bub = 1.0 - smoothstep(0.03, 0.07, lbC(L.xz * 26.0 + L.y * 11.0 + sd).x);
        vec3 honey = mix(vec3(0.85, 0.3, 0.02), vec3(1.25, 0.86, 0.32), pow(ndv0, 1.6) * (0.6 + 0.4 * sw));
        c = honey * (0.4 + 0.42 * gl) * (0.75 + 0.35 * sw) + vec3(1.3, 1.05, 0.6) * bub * 0.35 * ndv0;
        c += uAmb * pow(nh0, 110.0) * 3.2 + uAmb * 0.9 * smoothstep(0.9, 0.98, dot(2.0 * dot(n, uV) * n - uV, uLS)) + uRim * fr * 0.55 + uAmb * fr * 0.2;
        al = clamp(0.5 + 0.45 * fr + 0.12 * gl, 0.0, 1.0); }
      if (sk == 1) { c = mix(vec3(0.02, 0.012, 0.01), vec3(0.22, 0.06, 0.05), pow(ndv0, 3.0) * 0.6) * (skyC + uAmb * 0.2) + uAmb * pow(nh0, 140.0) * 3.5 + uRim * pow(1.0 - ndv0, 3.0) * 0.4; }
      if (sk == 2) { float ndl = max(0.0, ndl0); vec3 a = vec3(0.62, 0.03, 0.09) * (0.75 + 0.35 * w2);
        c = a * (ndl * uAmb + skyC) + uAmb * pow(nh0, 60.0) * 1.4 + uRim * pow(1.0 - ndv0, 2.5) * 0.35 + vec3(1.0, 0.16, 0.32) * gl * (0.55 + 0.45 * pow(ndv0, 1.5)); }
      if (sk == 3) { vec2 cf = lbC(L.xy * 60.0 + L.z * 37.0 + sd); float fac = smoothstep(0.0, 0.25, cf.y - cf.x), ndl = max(0.0, (ndl0 + 0.3) / 1.3);
        vec3 a = mix(vec3(0.5, 0.72, 0.42), vec3(0.86, 0.96, 0.72), fac * 0.6 + w1 * 0.4); a = mix(a, vec3(0.04, 0.07, 0.04), smoothstep(0.86, 0.97, ndv0));
        c = a * (ndl * uAmb + skyC) + uAmb * pow(nh0, 70.0) * 1.6 * fac + uRim * pow(1.0 - ndv0, 2.5) * 0.3; }
      if (sk == 4) { vec3 k = uKind < 0.5 ? vec3(1.0, 0.24, 0.66) : vec3(1.0, 0.72, 0.28); c = k * (0.55 + 0.6 * gl) + vec3(1.0, 0.95, 0.9) * pow(ndv0, 3.0) * (0.25 + 0.4 * gl); }
      c *= 1.0 - dead * 0.85; c += vec3(1.0, 0.96, 0.95) * clamp(uGlow2, 0.0, 1.0) * 0.5;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, al * uAlpha); return; }
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0), shC = vec3(1.0); float rg = 0.5, cvv = 0.0, cc = 0.0, mt = 0.0, sheen = 0.0, wmx = 0.5, occ = 1.0, rimK = 1.0;
    if (id == 1760) { float u = eg, v = clamp(ao, 0.0, 1.0), av = abs(v - 0.5) * 2.0;
      if (sk == 0) { float mid = 1.0 - smoothstep(0.0, 0.07, av), lat = (1.0 - smoothstep(0.0, 0.16, abs(fract(u * 7.0 - av * 1.7 + sd) - 0.5) * 2.0)) * smoothstep(0.05, 0.16, av) * (1.0 - smoothstep(0.8, 0.98, av));
        vec2 ce = lbC(vec2(u * 22.0, v * 9.0) + sd); float net = 1.0 - smoothstep(0.0, 0.06, ce.y - ce.x), mar = smoothstep(0.82, 1.0, av), vein = max(mid, lat * 0.8);
        a = mix(vec3(0.1, 0.36, 0.12), vec3(0.28, 0.6, 0.2), clamp(w1 * 0.5 + u * 0.35 + av * 0.2, 0.0, 1.0)); a = mix(a, vec3(0.52, 0.72, 0.28), mar * 0.6); a = mix(a, vec3(0.62, 0.84, 0.4), vein * 0.75); a *= 1.0 - net * 0.12;
        vec2 cb = lbC(vec2(u * 8.0, v * 4.0) + sd * 1.7); float bead = (1.0 - smoothstep(0.07, 0.11, cb.x)) * step(0.62, hs(floor(vec2(u * 8.0, v * 4.0) + sd * 1.7)));
        thru = mix(vec3(0.26, 0.66, 0.14), vec3(0.75, 0.9, 0.32), vein * 0.8 + mar * 0.3) * 0.62 * (1.0 - net * 0.25); rg = 0.3 - bead * 0.2; cc = 0.85 + bead * 1.5; cvv = net * 0.12;
        emi += uAmb * bead * (1.0 - smoothstep(0.0, 0.05, cb.x)) * 0.55; }
      if (sk == 1) { float ang = (v - 0.5) / (u + 0.12), vein = 0.5 + 0.5 * cos(ang * 26.0 + w2 * 1.5), blu = 1.0 - smoothstep(0.0, 0.72, u);
        vec2 cf = lbC(vec2(u * 16.0, v * 9.0) + sd); float fr2 = (1.0 - smoothstep(0.06, 0.16, cf.x)) * (1.0 - smoothstep(0.15, 0.42, u)) * smoothstep(0.1, 0.3, av + 0.2);
        a = mix(vec3(0.93, 0.94, 1.0), vec3(1.0, 0.66, 0.84), blu * 0.85); a = mix(a, vec3(0.93, 0.6, 0.78), vein * 0.14 * (1.0 - u * 0.6)); a = mix(a, vec3(0.78, 0.1, 0.42), fr2 * 0.85); a = mix(a, vec3(1.0), smoothstep(0.75, 1.0, u) * 0.25);
        thru = mix(vec3(1.0, 0.82, 0.88), vec3(1.0, 0.55, 0.72), blu) * 0.46; rg = 0.5; sheen = 0.22; shC = vec3(1.0, 0.92, 0.96); wmx = 0.65;
        emi += uAmb * 0.3 * smoothstep(0.94, 1.0, hs(floor(L.xy * 70.0 + L.z * 51.0 + sd))) * max(0.0, ndl0); }
      if (sk == 2) { float ang = (v - 0.5) / (u + 0.12), vein = 0.5 + 0.5 * cos(ang * 22.0 + w2 * 1.5);
        a = mix(vec3(0.95, 0.42, 0.64), vec3(1.0, 0.76, 0.86), smoothstep(0.0, 0.9, u)); a = mix(a, vec3(0.86, 0.3, 0.55), vein * 0.16); a = mix(a, vec3(1.0, 0.92, 0.95), smoothstep(0.8, 1.0, u) * 0.35);
        thru = vec3(1.0, 0.5, 0.68) * 0.5; rg = 0.48; sheen = 0.25; shC = vec3(1.0, 0.85, 0.92); wmx = 0.65; }
      if (sk == 3) { float wr = 0.5 + 0.5 * sin(v * 70.0 + w2 * 4.0 + u * 6.0), rimB = smoothstep(0.9, 1.0, u);
        a = mix(vec3(0.04, 0.3, 0.2), vec3(0.16, 0.56, 0.4), clamp(u * 0.7 + w1 * 0.3, 0.0, 1.0)) * (0.9 + 0.1 * wr); a = mix(a, vec3(0.02, 0.16, 0.1), rimB * 0.7);
        thru = mix(vec3(0.16, 0.78, 0.5), vec3(0.5, 0.95, 0.6), u * 0.5) * 0.55 * (1.0 - rimB * 0.6); rg = 0.26; cc = 0.6; cvv = (1.0 - wr) * 0.08;
        emi += (0.5 + 0.5 * cos(6.283 * (ndv0 * 1.4 + u * 0.3 + vec3(0.0, 0.33, 0.67)))) * frs0 * 0.3 * uAmb; }
      if (sk == 4) { float cal = (1.0 - smoothstep(0.18, 0.4, u)) * (1.0 - smoothstep(0.3, 0.6, av)), dot2 = (1.0 - smoothstep(0.05, 0.12, lbC(vec2(u * 18.0, v * 10.0) + sd).x)) * cal;
        a = mix(vec3(0.62, 0.04, 0.32), vec3(0.98, 0.26, 0.6), clamp(w1 * 0.5 + u * 0.5, 0.0, 1.0)); a = mix(a, vec3(1.0, 0.78, 0.2), cal * 0.85); a = mix(a, vec3(0.7, 0.05, 0.1), dot2 * 0.8);
        thru = vec3(1.0, 0.22, 0.55) * 0.5; rg = 0.36; sheen = 0.3; shC = vec3(1.0, 0.6, 0.85); cc = 0.4; emi += vec3(1.0, 0.18, 0.62) * gl * 0.55 * (0.45 + 0.55 * (1.0 - u)); } }
    if (id == 1761) { occ = clamp(ao, 0.0, 1.0) * 0.35 + 0.65;
      if (sk == 0) { vec2 c1 = lbC(L.xz * 9.0 + L.y * 4.0 + sd); float ln = 1.0 - smoothstep(0.0, 0.05, c1.y - c1.x);
        a = mix(vec3(0.12, 0.38, 0.15), vec3(0.36, 0.68, 0.28), clamp(w1 * 0.55 + 0.45 * (hm * 0.5 + 0.5), 0.0, 1.0)); a = mix(a, vec3(0.55, 0.8, 0.38), ln * 0.35); rg = 0.34; cc = 0.55; thru = vec3(0.3, 0.7, 0.2) * 0.16; sheen = 0.08; }
      if (sk == 1) { float bd = smoothstep(0.75, 0.95, fract(L.x * 9.0 + w2 * 0.3));
        a = mix(vec3(0.6, 0.76, 0.48), vec3(0.86, 0.94, 0.74), clamp(w1 * 0.6 + 0.3, 0.0, 1.0)); a = mix(a, vec3(0.97, 0.82, 0.88), smoothstep(0.55, 0.9, w2) * 0.45); a *= 1.0 - bd * 0.08; rg = 0.42; cc = 0.55; thru = vec3(0.6, 0.85, 0.4) * 0.16; sheen = 0.12; }
      if (sk == 2) { vec2 q = vec2(L.x * 15.0, (L.y + L.z * 0.7) * 15.0) + sd; vec2 c1 = lbC(q); float sc = smoothstep(0.0, 0.28, c1.y - c1.x), bel = smoothstep(0.1, -0.5, NL.z);
        a = mix(vec3(0.015, 0.17, 0.09), vec3(0.08, 0.52, 0.28), sc * (0.7 + 0.3 * w1)); a = mix(a, vec3(0.5, 0.74, 0.42), bel * 0.75); a = mix(a, vec3(0.62, 0.62, 0.2), smoothstep(0.7, 0.95, w2) * 0.25 * (1.0 - bel));
        rg = 0.24 - 0.08 * sc; cc = 0.9; cvv = (1.0 - sc) * 0.28; emi += (0.5 + 0.5 * cos(6.283 * (ndv0 * 1.2 + w1 * 0.4 + vec3(0.1, 0.42, 0.75)))) * frs0 * 0.22 * uAmb * (1.0 - bel); }
      if (sk == 3) { float fib = vn(vec2(L.x * 70.0 + L.z * 23.0 + sd, L.y * 70.0 + L.z * 51.0)), bel = smoothstep(0.0, -0.6, NL.z); vec2 cd = lbC(L.xz * 5.0 + L.y * 2.0 + sd); float spot = (1.0 - smoothstep(0.1, 0.2, cd.x)) * smoothstep(-0.1, 0.4, NL.z) * smoothstep(0.35, 0.65, w2);
        a = mix(vec3(0.82, 0.76, 0.66), vec3(0.97, 0.94, 0.88), clamp(w1 * 0.4 + 0.35, 0.0, 1.0)); a = mix(a, vec3(1.0, 0.98, 0.95), bel * 0.6 + spot * 0.5); a *= 0.95 + 0.08 * fib;
        rg = 0.72; sheen = 0.32; shC = vec3(1.0, 0.95, 0.85); wmx = 0.65; thru = vec3(1.0, 0.7, 0.6) * 0.05; cvv = (1.0 - fib) * 0.08; }
      if (sk == 4) { a = mix(vec3(0.82, 0.9, 0.74), vec3(0.96, 0.97, 0.86), w1 * 0.6 + 0.2); rg = 0.45; thru = vec3(1.0, 0.8, 0.6) * 0.14; sheen = 0.12; wmx = 0.6; } }
    if (id == 1762) { occ = clamp(ao, 0.0, 1.0) * 0.35 + 0.65;
      if (sk == 0) { float fib = vn(L.xy * 64.0 + L.z * 41.0 + sd), fib2 = vn(L.yz * 29.0 + L.x * 23.0), clump = vn(L.xz * 8.0 + L.y * 6.0 + sd);
        if (ndv0 < 0.3 && fib < (0.3 - ndv0) * 2.6) discard;
        a = mix(vec3(0.08, 0.2, 0.04), vec3(0.36, 0.56, 0.12), clamp(clump * 0.6 + fib * 0.4, 0.0, 1.0)); a = mix(a, vec3(0.66, 0.78, 0.26), smoothstep(0.62, 0.92, fib2) * 0.5); a = mix(a, vec3(0.5, 0.22, 0.12), smoothstep(0.93, 0.99, hs(floor(L.xy * 40.0 + L.z * 33.0))) * 0.6);
        rg = 0.95; wmx = 0.85; sheen = 0.62; shC = vec3(0.8, 0.98, 0.45); thru = vec3(0.32, 0.58, 0.1) * 0.22; cvv = (1.0 - clump) * 0.35 + (1.0 - fib) * 0.12; rimK = 1.4; }
      if (sk == 1) { float gr = vn(vec2(L.x * 9.0 + L.y * 9.0, L.z * 34.0) + sd);
        a = mix(vec3(0.6, 0.53, 0.42), vec3(0.92, 0.87, 0.76), clamp(w1 * 0.4 + 0.35 + eg * 0.3, 0.0, 1.0)) * (0.86 + 0.2 * gr); rg = 0.48; cc = 0.2; cvv = (1.0 - gr) * 0.12; sheen = 0.06; }
      if (sk == 2) { float gr = vn(vec2(L.x * 2.6 + sd, (L.y + L.z) * 70.0)), kn = smoothstep(0.75, 0.9, vn(vec2(L.x * 6.0, sd)));
        a = mix(vec3(0.2, 0.12, 0.06), vec3(0.44, 0.29, 0.15), gr * 0.7 + w1 * 0.3); a = mix(a, vec3(0.3, 0.42, 0.16), kn * 0.5); rg = 0.5; cc = 0.35; cvv = (1.0 - gr) * 0.1; }
      if (sk == 3) { a = mix(vec3(0.06, 0.045, 0.035), vec3(0.22, 0.17, 0.12), w1); rg = 0.24; cc = 1.0; }
      if (sk == 4) { float rt = clamp(ao, 0.0, 1.0); occ = 1.0; a = mix(vec3(0.42, 0.05, 0.07), vec3(0.94, 0.88, 0.72), smoothstep(0.0, 0.4, rt)); a = mix(a, vec3(0.28, 0.42, 0.14), smoothstep(0.6, 0.95, rt)); rg = 0.26 + 0.1 * rt; cc = 0.9; thru = vec3(1.0, 0.7, 0.4) * 0.06; } }
    float ndl = max(0.0, ndl0), wrap = max(0.0, (ndl0 + 0.5) / 1.5);
    vec3 key = uAmb, ambC = skyC * occ;
    float pw2 = 2.0 / (rg * rg + 0.004), spec = pow(nh0, pw2) * (pw2 + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr2 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr2, uUP);
    vec3 envC = ru > 0.0 ? mix(uAmb * 0.32 + vec3(0.04, 0.08, 0.03), uAmb * 0.55 + vec3(0.1, 0.18, 0.08), smoothstep(0.0, 0.7, ru)) : mix(uRim * 0.3 + uAmb * 0.08, uRim * 0.48, smoothstep(0.0, -0.5, ru));
    envC += uAmb * 1.3 * smoothstep(0.86, 0.97, dot(rr2, uLS)) / (1.0 + rg * 5.0);
    vec3 F0 = mix(vec3(0.04), a, mt), Fr = F0 + (vec3(1.0) - F0) * frs * (1.0 - rg * 0.7);
    vec3 col = a * (1.0 - mt) * (mix(ndl, wrap, wmx) * key + ambC) + (spec * key * 0.9 + envC * occ / (1.0 + rg * 3.0)) * Fr;
    if (cc > 0.0) col += cc * (pow(nh0, 180.0) * 3.0 * ndl * key + 0.22 * frs * envC) * occ;
    col += thru * (0.3 + 0.7 * max(0.0, -ndl0)) * uAmb;
    col += sheen * frs0 * shC * (key * wrap + ambC) * 0.9;
    col += pow(1.0 - ndv0, 2.6) * max(0.0, dot(n, uLR) + 0.3) * uRim * 0.5 * rimK * occ;
    col *= 1.0 - min(0.8, cvv * 0.5);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.8, 0.78, 0.74), dead * 0.75); }
    col += emi * (1.0 - dead * 0.9) + vec3(1.0, 0.96, 0.95) * clamp(uGlow2, 0.0, 1.0) * (0.3 + 0.5 * frs0);
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</RL-LOVE-MAT>*/
  /*<XM-CATH-MAT ids 1550..1569 (v484 XM: 20zzk5-cath-brood-gl.js, Rift 12's brood baked into sprite frames once). A standalone block (not in the else-if chain: SwiftShader mis-shades deep chains); it always returns; separate ifs inside. Its passes carry the land's key light in uAmb and its rim in uRim. Patterns from the surface's own coordinates (vL, the face picked by vNL); the occluder spheres (uOcc) give occlusion and soft key shadows between parts. 1550 porcelain and gold: .0 glazed ivory porcelain, kintsugi-cracked (a net of fine gold seams, metal, over faint hair crazing and a marbled cream body; vA.y 1 = a broken edge, raw bisque; uGlow mint light on its rim; uKind 2: a capsule's segment, its pattern round its own axis), .1 the inside of a shell (paler, satin, no gold seams to speak of; uGlow the light inside it: mint, uKind 1 gold), .2 gold filigree (raised, bright), .3 polished gold (thin legs, finials), .4 brass (joints, hinges, claws: warmer, darker, brushed); 1551 black: .0 a glossy black teardrop (mirror lacquer; uGlow mint light in its heart), .1 black lacquer (limbs: plum-black, a clear coat, gold wear on the edges vA.y), .2 a faceted dark ring (each facet's rim vA.y brighter; uGlow mint in the facets' edges), .3 a black star (matte, a mint rim on its bevels vA.y; uGlow), .4 a dark interior (uGlow light inside it: mint, uKind 1 gold); 1552 lights (unlit): .0 mint light, .1 an eye (a unit sphere looking down its +x: a mint-white iris, a slit pupil, wider with uKind 0..1), .2 a gold-lit slit (vA.y 0 its upper lip .. 1 its lower, vA.z along it 0..1), .3 light in a crack. uFx the dead look (greyed, lights out). (v485 YM) uSpill the element colourway of Rift 12's dungeons: 0 the originals (as above, unchanged), 1 LIGHT (white porcelain, rose-gold seams and filigree, rose-mauve lacquer, pink-white light), 2 DARK (black-plum lacquered shell, violet kintsugi, violet-silver metal, cold violet light), 3 THUNDER (storm-grey shell, electric gold seams and filigree, copper fittings, gunmetal limbs, yellow-white light); XMEL(original, light, dark, thunder) picks>*/
  if (id >= 1550 && id <= 1569) {   /* ---- (v484 XM) the Cathedral's brood */
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0), frs0 = pow(1.0 - ndv0, 2.0);
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7);
    /* (v485 YM) the colourway: xe1 / xe2 / xe3 one of them 1 (Light / Dark / Thunder), xe0 1 for the originals */
    float xe1 = step(0.5, uSpill) * step(uSpill, 1.5), xe2 = step(1.5, uSpill) * step(uSpill, 2.5), xe3 = step(2.5, uSpill), xe0 = 1.0 - xe1 - xe2 - xe3;
#define XMEL(o, l, d, t) ((o) * xe0 + (l) * xe1 + (d) * xe2 + (t) * xe3)
    vec3 MI = XMEL(vec3(0.61, 0.94, 0.87), vec3(1.0, 0.72, 0.88), vec3(0.62, 0.52, 1.0), vec3(1.0, 0.93, 0.55)), GLD = XMEL(vec3(1.0, 0.78, 0.36), vec3(1.0, 0.66, 0.6), vec3(0.78, 0.52, 1.0), vec3(1.0, 0.88, 0.3)), hq0 = normalize(uLK + uV);
    vec3 HOT = XMEL(vec3(1.15, 1.8, 1.62), vec3(1.85, 1.3, 1.6), vec3(1.3, 1.2, 1.95), vec3(1.95, 1.85, 1.15));   /* (v485 YM: the white-hot centre of its light) */
    if (id == 1552) { vec3 c = vec3(0.0);
      if (sk == 0) { float fl = 0.92 + 0.1 * vn(L.xy * 7.0 + vec2(tt, -tt)); c = mix(MI * 1.1, HOT, pow(ndv0, 1.6)) * (0.4 + 0.6 * gl) * fl; }
      if (sk == 1) { vec3 e = normalize(L); float d = length(e.yz), pw = 0.075 + 0.13 * clamp(uKind, 0.0, 1.0), pz = max(0.0, 1.0 - e.z * e.z / 0.27);
        float pup = e.x > 0.0 ? (1.0 - smoothstep(pw * pz * 0.55, pw * pz + 0.012, abs(e.y))) * step(0.001, pz) : 0.0, iris = (1.0 - smoothstep(0.62, 0.72, d)) * step(0.0, e.x);
        float streak = 0.75 + 0.25 * vn(vec2(atan(e.z, e.y) * 9.0, d * 3.0 + sd));
        vec3 ic = mix(XMEL(vec3(1.55, 1.95, 1.8), HOT, HOT, HOT), MI * 0.7, smoothstep(0.08, 0.64, d)) * streak;
        c = mix(vec3(0.015, 0.03, 0.035), ic, iris) * (0.5 + 0.6 * gl); c = mix(c, vec3(0.0, 0.008, 0.012), pup);
        c += vec3(1.0) * smoothstep(0.9, 0.985, dot(n, normalize(uLS + vec3(-0.25, 0.3, 0.0)))) * 0.85; }
      if (sk == 2) { float x = clamp(ao, 0.0, 1.0) * 2.0 - 1.0, ey = clamp(edge, 0.0, 1.0), sh = smoothstep(0.0, 0.5, ey), endf = 1.0 - x * x * x * x;
        c = mix(vec3(0.05, 0.02, 0.02), mix(XMEL(vec3(0.95, 0.56, 0.14), vec3(0.95, 0.42, 0.45), vec3(0.55, 0.3, 0.95), vec3(1.0, 0.76, 0.1)), XMEL(vec3(1.9, 1.5, 0.75), vec3(1.9, 1.32, 1.4), vec3(1.5, 1.2, 1.95), vec3(2.0, 1.85, 0.9)), smoothstep(0.35, 0.95, ey)), sh) * (0.4 + 0.6 * endf) * (0.5 + 0.65 * gl); }
      if (sk == 3) c = mix(MI, XMEL(vec3(1.8, 1.95, 1.9), HOT, HOT, HOT), pow(ndv0, 2.0)) * (0.4 + 0.8 * gl);
      c *= 1.0 - dead * 0.9;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.5, cvv = 0.0, cc = 0.0, mt = 0.0, occ = clamp(ao, 0.0, 1.0) * 0.4 + 0.6, eg = clamp(edge, 0.0, 1.0);
    if (id == 1550) {
      if (sk == 0 || sk == 1) { vec3 an3 = abs(NL); vec2 pp = L.xy; if (an3.x >= an3.y && an3.x >= an3.z) pp = L.yz; else if (an3.y >= an3.z) pp = L.xz;
        float ks = uKind > 1.5 ? 1.2 : 2.4; vec2 q = (uKind > 1.5 ? vec2(L.x, atan(L.z, L.y)) : pp + (L.x + L.y + L.z) * 0.11) * ks + sd; q += (vec2(vn(q * 1.6), vn(q * 1.6 + 7.3)) - 0.5) * 0.6;
        vec2 c1 = lbC(q), c2 = lbC(q * 2.6 + 5.3); float cw = (uKind > 1.5 ? 0.13 : 0.1) * (0.8 + 0.4 * vn(q * 1.3 + 2.0)), cd = c1.y - c1.x, crack = (1.0 - smoothstep(cw * 0.35, cw, cd)) * (0.8 + 0.2 * smoothstep(0.2, 0.6, vn(q * 0.9 + 11.0))), ridge = 1.0 - smoothstep(0.0, cw * 0.45, cd), hair = (1.0 - smoothstep(0.0, 0.05, c2.y - c2.x)) * smoothstep(0.3, 0.65, vn(q * 0.6 + 4.0));
        float cl = vn(q * 0.8 + 3.0), mar = vn(q * 2.3 + vec2(cl * 1.5, -cl));
        a = mix(XMEL(vec3(0.8, 0.735, 0.61), vec3(0.9, 0.885, 0.9), vec3(0.03, 0.018, 0.045), vec3(0.22, 0.24, 0.28)), XMEL(vec3(0.93, 0.895, 0.79), vec3(1.0, 0.99, 0.99), vec3(0.1, 0.055, 0.125), vec3(0.43, 0.45, 0.5)), cl * 0.6 + 0.3) * (0.95 + 0.07 * mar);
        a = mix(a, XMEL(vec3(0.7, 0.55, 0.33), vec3(0.88, 0.56, 0.6), vec3(0.3, 0.16, 0.5), vec3(0.12, 0.13, 0.16)), hair * XMEL(0.42, 0.32, 0.45, 0.5));
        rg = XMEL(0.2, 0.18, 0.09, 0.34) + 0.08 * mar; cc = XMEL(1.1, 1.15, 1.7, 0.65); thru = XMEL(vec3(0.95, 0.72, 0.55) * 0.15, vec3(0.98, 0.76, 0.84) * 0.18, vec3(0.0), vec3(0.3, 0.3, 0.25) * 0.05);
        if (sk == 0) { a = mix(a, XMEL(vec3(0.7, 0.6, 0.44), vec3(0.88, 0.8, 0.79), vec3(0.16, 0.1, 0.22), vec3(0.17, 0.18, 0.21)), eg * 0.4); cc *= 1.0 - eg * 0.7; rg += eg * 0.3; crack *= 1.0 - eg * 0.5;
          /* (the kintsugi seams: wide enough to read at game zoom, bright gold, a raised centre line catching the light, a faint glint where the key light grazes them; v485 YM: rose gold / violet / electric gold by the colourway) */
          float glint = crack * pow(max(0.0, dot(n, hq0)), 18.0) * (0.6 + 0.8 * smoothstep(0.55, 0.9, vn(q * 3.7 + 5.0)));
          a = mix(a, mix(XMEL(vec3(0.95, 0.7, 0.27), vec3(0.86, 0.42, 0.4), vec3(0.5, 0.3, 0.95), vec3(1.0, 0.78, 0.12)), XMEL(vec3(1.0, 0.86, 0.5), vec3(1.0, 0.7, 0.66), vec3(0.8, 0.66, 1.0), vec3(1.0, 0.96, 0.6)), ridge), crack); mt = crack * XMEL(0.55, 0.55, 0.3, 0.45); rg = mix(rg, 0.22, crack); cc *= 1.0 - crack * 0.6;
          emi += XMEL(vec3(0.75, 0.52, 0.17), vec3(0.85, 0.34, 0.44), vec3(0.55, 0.3, 1.0), vec3(1.15, 0.85, 0.15)) * crack * (0.42 + 0.22 * ridge) * XMEL(1.0, 1.2, 1.1, 1.5) * (1.0 - uLow * 0.3) * mix(1.0, 0.6 + 0.8 * vn(q * 3.0 + vec2(tt * 2.3, -tt * 1.7)), xe3 * (1.0 - uLow)) + XMEL(vec3(1.0, 0.92, 0.7), vec3(1.0, 0.88, 0.86), vec3(0.88, 0.8, 1.0), vec3(1.0, 1.0, 0.8)) * glint * 0.9 + MI * gl * 0.5 * frs0; }
        if (sk == 1) { vec3 LC = uKind > 0.5 && uKind < 1.5 ? GLD : MI; a *= XMEL(vec3(0.95, 0.955, 0.93), vec3(0.97, 0.95, 0.95), vec3(1.25, 1.2, 1.3), vec3(0.9, 0.92, 0.95)); a = mix(a, XMEL(vec3(0.86, 0.7, 0.4), vec3(0.9, 0.62, 0.55), vec3(0.45, 0.28, 0.8), vec3(0.95, 0.75, 0.15)), crack * 0.3); cc = 0.55; rg = 0.36; occ *= 0.84;
          a = mix(a, a * LC * 0.7, clamp(gl * 0.5, 0.0, 0.85)); emi += LC * LC * gl * (0.3 + 0.3 * ndv0) * (0.8 + 0.2 * mar); thru += LC * gl * 0.15; } }
      if (sk >= 2) { float br = smoothstep(0.35, 0.75, vn(vec2(L.x * 60.0 + L.y * 7.0, L.z * 3.0 + sd))), grv = smoothstep(0.55, 0.85, w2);
        /* (v485 YM: the metals by the colourway: rose gold over a rose copper; violet silver over gunmetal; filigree electric gold over polished and brushed copper) */
        vec3 m4a = XMEL(vec3(0.55, 0.38, 0.17), vec3(0.6, 0.36, 0.3), vec3(0.17, 0.14, 0.24), vec3(0.48, 0.2, 0.1)), m4b = XMEL(vec3(0.78, 0.58, 0.28), vec3(0.82, 0.56, 0.48), vec3(0.34, 0.29, 0.45), vec3(0.78, 0.42, 0.24));
        vec3 m2a = XMEL(vec3(0.72, 0.55, 0.26), vec3(0.88, 0.54, 0.45), vec3(0.34, 0.27, 0.5), vec3(0.86, 0.64, 0.1)), m2b = XMEL(vec3(0.94, 0.77, 0.42), vec3(1.0, 0.78, 0.7), vec3(0.62, 0.53, 0.84), vec3(1.0, 0.88, 0.32));
        if (sk == 3) { m2a = mix(m2a, vec3(0.6, 0.28, 0.14), xe3); m2b = mix(m2b, vec3(0.92, 0.55, 0.34), xe3); }
        a = sk == 4 ? mix(m4a, m4b, w1 * 0.5 + br * 0.3) : mix(m2a, m2b, w1 * 0.5 + br * 0.3);
        a *= 1.0 - grv * (sk == 4 ? 0.35 : 0.14); a = mix(a, XMEL(vec3(1.0, 0.9, 0.62), vec3(1.0, 0.86, 0.8), vec3(0.86, 0.8, 1.0), sk == 2 ? vec3(1.0, 0.97, 0.7) : vec3(1.0, 0.76, 0.56)), eg * 0.4); mt = 1.0; rg = (sk == 3 ? 0.2 : (sk == 4 ? 0.36 : 0.26)) + 0.14 * br;
        if (sk == 2) emi += XMEL(vec3(0.5, 0.36, 0.14) * 0.12, vec3(0.75, 0.36, 0.36) * 0.32, vec3(0.45, 0.28, 0.9) * 0.3, vec3(0.95, 0.7, 0.1) * 0.34); } }
    if (id == 1551) {
      if (sk == 0) { a = XMEL(vec3(0.012, 0.01, 0.018), vec3(0.2, 0.03, 0.1), vec3(0.016, 0.008, 0.032), vec3(0.012, 0.014, 0.02)); rg = 0.05; cc = 2.2; occ = 1.0; emi += MI * gl * (0.22 * frs0 + 0.5 * pow(ndv0, 6.0)); }
      if (sk == 1) { float ge = smoothstep(0.86, 0.96, eg); a = mix(XMEL(vec3(0.03, 0.025, 0.04), vec3(0.15, 0.065, 0.095), vec3(0.05, 0.03, 0.08), vec3(0.065, 0.07, 0.085)), XMEL(vec3(0.075, 0.055, 0.08), vec3(0.25, 0.115, 0.155), vec3(0.11, 0.06, 0.16), vec3(0.13, 0.14, 0.16)), w1);
        a = mix(a, XMEL(vec3(0.95, 0.74, 0.34), vec3(0.95, 0.66, 0.56), vec3(0.62, 0.42, 1.0), vec3(0.88, 0.5, 0.28)), ge * 0.85); mt = ge * 0.9; rg = 0.14 + 0.1 * w2 - ge * 0.06; cc = 1.5 * (1.0 - ge * 0.6); emi += XMEL(vec3(0.4, 0.28, 0.1) * 0.25, vec3(0.4, 0.22, 0.2) * 0.25, vec3(0.42, 0.25, 0.9) * 0.45, vec3(0.45, 0.24, 0.1) * 0.3) * ge; }   /* (a lacquer plate's facet rims (vA.y near 1): gold edging; v485 YM: rose gold / violet / copper) */
      if (sk == 2) { float fe = smoothstep(0.72, 1.0, eg); a = XMEL(vec3(0.035, 0.03, 0.05), vec3(0.12, 0.04, 0.07), vec3(0.035, 0.025, 0.06), vec3(0.05, 0.055, 0.065)) * (0.8 + 0.5 * w1); a = mix(a, XMEL(vec3(0.2, 0.17, 0.25), vec3(0.5, 0.3, 0.36), vec3(0.3, 0.22, 0.45), vec3(0.32, 0.31, 0.3)), fe * 0.6); rg = 0.12; cc = 1.3; occ = 1.0;
        emi += MI * (0.04 + gl * 0.85) * fe + MI * gl * 0.18 * frs0; }
      if (sk == 3) { a = vec3(0.01, 0.008, 0.016); rg = 0.85; occ = 1.0; emi += MI * (0.16 + 0.4 * gl) * smoothstep(0.6, 1.0, eg); }
      if (sk == 4) { vec3 LC = uKind > 0.5 ? GLD : MI; a = vec3(0.03, 0.022, 0.04); rg = 0.7; occ *= 0.7; emi += LC * gl * (0.22 + 0.5 * pow(ndv0, 1.5)); } }
    float oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { occ *= occAO(vW, n); oSH = occSH(vW, uLK); }
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0) * oSH, wrap = max(0.0, (ndl0 + 0.45) / 1.45) * mix(0.6, 1.0, oSH);
    vec3 key = uAmb, ambC = mix(uAmb * 0.18 + vec3(0.05, 0.04, 0.07), uRim * 0.14 + uAmb * 0.26 + vec3(0.04, 0.045, 0.055), 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    float nh = max(0.0, dot(n, hq0)), pw2 = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw2) * (pw2 + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr2 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr2, uUP);
    vec3 envC = ru > 0.0 ? mix(uAmb * 0.42, uRim * 0.42 + uAmb * 0.22, smoothstep(0.0, 0.6, ru)) : mix(uAmb * 0.36, uAmb * 0.14 + vec3(0.03, 0.03, 0.06), smoothstep(0.0, -0.4, ru));
    envC += uAmb * 1.2 * smoothstep(0.86, 0.97, dot(rr2, uLS)) / (1.0 + rg * 5.0);
    vec3 Fr = mix(mix(vec3(0.04), a, mt), vec3(1.0), frs * (1.0 - rg * 0.6));
    vec3 col = a * (1.0 - mt * 0.82) * (mix(ndl, wrap, 0.5) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (Fr * (0.35 + 0.65 * mt) + 0.65 * (1.0 - mt) * Fr);
    if (cc > 0.0) col += cc * (pow(nh, 220.0) * 3.0 * ndl + 0.3 * frs * envC) * occ;
    col += thru * (0.6 + 0.4 * max(0.0, -ndl0)) * uAmb;
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.55 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.4);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.78, 0.76, 0.8), dead * 0.75); }
    col += emi * (1.0 - dead * 0.9) + vec3(1.0, 0.98, 0.95) * clamp(uGlow2, 0.0, 1.0) * (0.3 + 0.5 * pow(1.0 - ndv0, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</XM-CATH-MAT>*/
  /*<AZ-FEAR-MAT ids 1740..1759 (v573 AZ: 20zzm4a-azathoth-gl.js, R13_AZA_GL: Azathoth the Eternal Chaos, Rift 13 Fear's guardian, drawn live, and the bound pair of its Phase II). A standalone block (it always returns; separate ifs; 1730..1739 left to WP-MAT's weapons). Lit by the cliff town's dusk (uAmb the warm key) and the sea's magenta rim (uRim); the pass's occluder spheres (occlusion, soft key shadows). Detailed cel shading: three soft bands (a bruised violet shadow, the flesh, a warm light), wet broken highlights and a clear coat, light through the flesh, a soft rim.
     1740 flesh: .0 the body (edge a lobe's crest 0..1, aux its crease occlusion; uKind the chaos 1..2, the veins' heat), .1 a tentacle's hide (edge round it, 0.5 its underside; aux along it 0 root .. 1 tip; uKind > 0: a gulp of stolen life at 1 - uKind), .2 lips and gums (edge across the lip), .3 the throat (edge round it, aux its depth 0..1; uGlow its charge), .4 the bound pair's hide (uKind 1 the Colossus, 2 the Leech)
     1741 teeth: .0 a fang (aux along it, root 0 .. tip 1; edge its flanks), .1 a small tooth
     1742 light: .0 the maw's core (its local disc facing +x: a spiral of embers round a void turning with uTime; uGlow its heat), .1 a tentacle mouth's throat (edge its depth), .2 a bead of stolen life
     1743 the shield (a membrane, premultiplied alpha: bruise-violet veins, a fresnel rim; uGlow its strength, uKind a blow's ripple)>*/
  if (id >= 1740 && id <= 1759) {
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0), eg = clamp(edge, 0.0, 1.0), tt = uTime, frs0 = pow(1.0 - ndv0, 2.0);
    vec3 RED = vec3(1.0, 0.16, 0.22), MAGC = vec3(1.0, 0.25, 0.62);
    if (id == 1742) { vec3 c = vec3(0.0);
      if (sk == 0) { float r = length(L.yz), an = atan(L.z, L.y), sw = sin(an * 3.0 - r * 9.0 + tt * 2.4) * 0.5 + 0.5, sw2 = sin(an * 5.0 + r * 14.0 - tt * 3.7) * 0.5 + 0.5;
        float arm = sw * sw * smoothstep(0.08, 0.42, r) * (1.0 - smoothstep(0.8, 1.0, r)), hole = smoothstep(0.3, 0.05, r);
        c = mix(vec3(0.25, 0.02, 0.05), vec3(1.6, 0.35, 0.18), arm) + vec3(1.2, 0.5, 0.3) * pow(sw2, 6.0) * smoothstep(0.2, 0.6, r) * 0.6;
        c *= 0.55 + 0.45 * gl; c = mix(c, vec3(0.0), hole * 0.94); c += RED * 0.22 * gl * (1.0 - r) * (1.0 - hole * 0.7); }
      if (sk == 1) { c = mix(vec3(0.55, 0.05, 0.08), vec3(0.03, 0.0, 0.01), smoothstep(0.1, 0.9, eg)) * (0.6 + 0.5 * gl) + vec3(1.4, 0.3, 0.2) * gl * 0.35 * (1.0 - eg); }
      if (sk == 2) { c = mix(vec3(1.6, 0.7, 0.95), vec3(2.0, 1.7, 1.8), ndv0 * ndv0) * (0.6 + 0.3 * gl); }
      c *= 1.0 - dead * 0.85; c += vec3(1.0, 0.95, 0.95) * clamp(uGlow2, 0.0, 1.0) * 0.3;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 1743) { vec2 q = vec2(atan(L.y, L.x) * 2.0, L.z * 3.0) + vec2(tt * 0.05, -tt * 0.08); vec2 c1 = lbC(q * 1.4); float vein = 1.0 - smoothstep(0.0, 0.06, c1.y - c1.x), fr = pow(1.0 - ndv0, 2.2);
      float rip = uKind > 0.0 ? uKind * (0.5 + 0.5 * sin(L.z * 9.0 + tt * 20.0)) : 0.0;
      vec2 c2 = lbC(q * 3.1 + 7.0); float vein2 = (1.0 - smoothstep(0.0, 0.05, c2.y - c2.x)) * 0.5, flow = 0.5 + 0.5 * sin(q.y * 3.0 - tt * 1.6 + q.x);
      vec3 c = vec3(0.5, 0.14, 0.85) * (0.3 + 1.1 * fr) + vec3(1.0, 0.35, 0.9) * (vein + vein2 * 0.6) * (0.45 + 0.7 * fr) * (0.6 + 0.4 * flow) + vec3(1.0, 0.85, 1.0) * pow(max(0.0, dot(n, normalize(uLK + uV))), 40.0) * 0.8;
      c *= 0.7 + 0.6 * gl; c += vec3(0.9, 0.6, 1.0) * rip * 0.6;
      float al = clamp((0.2 + 0.8 * fr + (vein + vein2 * 0.5) * 0.45 + rip * 0.3) * uAlpha, 0.0, 1.0);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * al, al * 0.85); return; }
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.5, cc = 0.0, cvv = 0.0, occ = 1.0, wet = 0.6;
    float w1 = vn(L.xy * 1.7 + L.z * 1.1 + sd), w2 = vn(L.yz * 4.3 + L.x * 2.7 + sd * 0.7);
    // (the flesh's relief: a bump from a wrinkled height field, its slope tilting the normal; none on low)
    if (id == 1740 && uLow < 0.5) { float fq = sk == 1 ? 5.0 : sk == 0 ? 2.6 : 7.0; vec2 bq = L.xy * fq + vec2(L.z * fq * 0.7, -L.z * fq * 0.4) + sd;
      float h0 = vn(bq) + 0.5 * vn(bq * 2.3 + 4.1), hx = vn(bq + vec2(0.07, 0.0)) + 0.5 * vn((bq + vec2(0.07, 0.0)) * 2.3 + 4.1), hy = vn(bq + vec2(0.0, 0.07)) + 0.5 * vn((bq + vec2(0.0, 0.07)) * 2.3 + 4.1);
      vec3 gr = vec3(hx - h0, hy - h0, (hx - h0) * 0.7 - (hy - h0) * 0.4) / 0.07; n = normalize(n - (gr - dot(gr, n) * n) * (sk == 3 ? 0.05 : 0.09)); }
    if (id == 1740) {
      if (sk == 0) { vec2 q = L.xy * 0.95 + vec2(L.z * 0.8, -L.z * 0.5) + sd; vec2 wq = q + vec2(vn(q * 0.8 + 3.0), vn(q * 0.8 + 9.0)) * 1.6;
        float vm = smoothstep(0.38, 0.7, vn(q * 0.45 + 5.0)), vein = (1.0 - smoothstep(0.0, 0.045, abs(vn(wq * 1.3) - 0.5))) * vm, fine = uLow > 0.5 ? 0.0 : (1.0 - smoothstep(0.0, 0.03, abs(vn(wq * 3.4 + 7.0) - 0.5))) * 0.5 * smoothstep(0.3, 0.6, vn(q * 1.1 + 2.0));
        float fib = 0.5 + 0.5 * sin(dot(L, vec3(2.3, 1.1, 3.7)) * 4.0 + w1 * 5.0), mot = vn(q * 0.4 + 11.0), cr = 1.0 - clamp(ao, 0.0, 1.0), low = smoothstep(0.1, -0.6, hm);
        a = mix(vec3(0.21, 0.018, 0.06), vec3(0.36, 0.032, 0.085), mot); a = mix(a, vec3(0.2, 0.045, 0.19), smoothstep(0.55, 0.85, w1) * 0.65); a = mix(a, vec3(0.16, 0.04, 0.2), low * 0.6);
        a = mix(a, vec3(0.62, 0.13, 0.3), eg * eg * 0.55); a = mix(a, vec3(0.06, 0.018, 0.09), cr * 0.85);
        a *= 0.88 + 0.2 * fib; a = mix(a, vec3(0.13, 0.025, 0.17), vein * 0.75 + fine * 0.4);
        rg = 0.3 + 0.14 * w2; cc = 0.75; thru = vec3(0.8, 0.06, 0.14) * 0.11; cvv = fine * 0.25 + cr * 0.35 + vein * 0.12; occ = 1.0 - cr * 0.75;
        emi += MAGC * vein * (0.02 + 0.35 * gl) * (0.6 + 0.4 * sin(tt * 2.0 + q.x * 3.0)) * (0.6 + 0.8 * clamp(uKind - 1.0, 0.0, 1.0)); }
      if (sk == 1) { float vent = smoothstep(0.2, 0.04, min(eg, 1.0 - eg)), al = clamp(ao, 0.0, 1.0), ring = pow(abs(sin(al * 3.14159 * 11.0)), 10.0), suck = vent * smoothstep(0.55, 0.85, vn(vec2(al * 70.0, eg * 40.0) + sd));
        float mot = vn(vec2(al * 14.0 + sd, eg * 5.0)), str = vn(vec2(al * 50.0, eg * 24.0 + sd)), spot = smoothstep(0.6, 0.78, vn(vec2(al * 26.0, eg * 11.0) + sd)) * (1.0 - vent), dors = smoothstep(0.25, 0.5, min(eg, 1.0 - eg));
        a = mix(vec3(0.14, 0.02, 0.09), vec3(0.25, 0.028, 0.1), mot); a = mix(a, vec3(0.11, 0.025, 0.13), dors * smoothstep(0.4, 0.8, w1) * 0.6); a = mix(a, vec3(0.5, 0.1, 0.26), vent * 0.8); a *= 0.92 + 0.12 * str;
        a = mix(a, vec3(0.78, 0.36, 0.5), suck * 0.45); a = mix(a, vec3(0.07, 0.015, 0.08), spot * 0.5 + ring * 0.28); a = mix(a, vec3(0.42, 0.06, 0.2), smoothstep(0.7, 1.0, al) * 0.35);
        rg = 0.3 - vent * 0.06; cc = 0.7; thru = vec3(0.7, 0.1, 0.26) * 0.1; cvv = ring * 0.25 + (1.0 - str) * 0.08 + spot * 0.2;
        if (uKind > 0.0) { float gq = (al - (1.0 - uKind)) / 0.07; emi += vec3(1.0, 0.55, 0.75) * exp(-gq * gq) * 0.8; }
        emi += RED * gl * 0.2 * smoothstep(0.75, 1.0, al); }
      if (sk == 2) { float rid = 0.5 + 0.5 * sin(eg * 22.0 + w2 * 3.0), wr = pow(abs(sin(atan(L.y, L.x) * 0.0 + w1 * 9.0 + L.x * 6.0 + L.z * 4.0)), 6.0); a = mix(vec3(0.36, 0.03, 0.07), vec3(0.55, 0.08, 0.13), w1 * 0.6 + rid * 0.3); a = mix(a, vec3(0.14, 0.008, 0.03), smoothstep(0.55, 1.0, eg) * 0.7);
        a = mix(vec3(0.27, 0.025, 0.08) * (0.85 + 0.25 * w2), a, smoothstep(0.15, 0.5, eg)); a = mix(a, a * 0.45, wr * 0.5);
        rg = 0.16; cc = 1.5; thru = vec3(1.0, 0.12, 0.16) * 0.16; cvv = (1.0 - rid) * 0.25; emi += RED * gl * 0.1 * smoothstep(0.5, 1.0, eg); }
      if (sk == 3) { float dp = clamp(ao, 0.0, 1.0), rid = 0.5 + 0.5 * sin(eg * 43.98 - dp * 12.0 + w1 * 2.0), fold = 0.5 + 0.5 * sin(dp * 34.0 + w2 * 3.0);
        a = mix(vec3(0.38, 0.03, 0.07), vec3(0.03, 0.003, 0.008), smoothstep(0.0, 0.7, dp)); a *= 0.7 + 0.4 * rid;
        rg = 0.18; cc = 1.4; cvv = (1.0 - rid) * 0.4 + dp * 0.35; occ = 1.0 - dp * 0.7;
        emi += mix(vec3(0.85, 0.06, 0.1), vec3(1.7, 0.5, 0.24), rid * fold) * (0.08 + 0.75 * gl) * smoothstep(0.08, 0.8, dp) * (0.35 + 0.65 * rid) * (0.7 + 0.3 * sin(tt * 3.0 - dp * 8.0)); }
      if (sk == 4) { if (uKind < 1.5) { vec2 c1 = lbC(L.xy * 3.0 + L.z * 2.0 + sd); float knob = smoothstep(0.0, 0.25, c1.y - c1.x); a = mix(vec3(0.16, 0.015, 0.05), vec3(0.4, 0.06, 0.13), knob); a = mix(a, vec3(0.6, 0.25, 0.18), smoothstep(0.75, 0.95, w1) * 0.3); rg = 0.4; cc = 0.6; cvv = (1.0 - knob) * 0.4; thru = vec3(0.8, 0.1, 0.15) * 0.12; }
        else { float band = 0.5 + 0.5 * sin(L.x * 18.0 + w1 * 2.0); a = mix(vec3(0.06, 0.025, 0.1), vec3(0.26, 0.06, 0.26), band * 0.6 + w2 * 0.4); a = mix(a, vec3(0.62, 0.17, 0.45), smoothstep(0.85, 1.0, band) * 0.4); rg = 0.15; cc = 1.8; thru = vec3(0.6, 0.15, 0.5) * 0.12; }
        emi += RED * gl * 0.3 * (0.5 + 0.5 * w1); } }
    if (id == 1741) { float al = clamp(ao, 0.0, 1.0), gr = 0.5 + 0.5 * sin(al * 40.0 + w2 * 2.0);
      a = mix(vec3(0.62, 0.44, 0.32), vec3(0.93, 0.89, 0.8), smoothstep(0.05, 0.55, al)); a = mix(a, vec3(0.45, 0.08, 0.1), smoothstep(0.14, 0.0, al) * 0.7); a *= 0.93 + 0.07 * gr;
      if (sk == 1) a *= 0.84;
      rg = 0.2 - al * 0.08; cc = 1.3; thru = vec3(1.0, 0.82, 0.68) * 0.22 * smoothstep(0.5, 1.0, al); cvv = eg * 0.18; wet = 1.0; }
    float ndl0 = dot(n, uLK), sh = uNOcc > 0.5 && uLow < 0.5 ? occSH(vW, uLK) : 1.0; occ *= uNOcc > 0.5 ? occAO(vW, n) : 1.0;
    float x = ndl0 * (0.3 + 0.7 * sh), band = 0.5 * smoothstep(-0.12, 0.12, x) + 0.5 * smoothstep(0.42, 0.66, x);
    vec3 shC = a * vec3(0.42, 0.26, 0.58) * 0.55, liC = a * vec3(1.22, 1.08, 1.04) + vec3(0.025, 0.01, 0.012);
    vec3 dif = band < 0.5 ? mix(shC, a, band * 2.0) : mix(a, liC, band * 2.0 - 1.0);
    vec3 col = dif * uAmb * (0.82 + 0.18 * clamp(x * 0.5 + 0.5, 0.0, 1.0)) * (0.5 + 0.5 * occ);
    col += a * mix(vec3(0.07, 0.03, 0.11), uRim * 0.07 + vec3(0.05, 0.025, 0.08), 0.5 + 0.5 * hm) * occ;
    vec3 hq0 = normalize(uLK + uV); float nh = max(0.0, dot(n, hq0)), pw2 = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw2) * (pw2 + 2.0) / 8.0 * max(0.0, ndl0);
    float wetN = uLow > 0.5 ? 1.0 : smoothstep(0.35, 0.72, vn(L.xy * 7.0 + L.z * 5.0 + sd * 3.0));
    float glint = pow(nh, 160.0) * 2.2 + smoothstep(0.6, 0.66, pow(nh, 30.0)) * 0.45 * wetN;
    col += vec3(1.0, 0.93, 0.96) * glint * cc * 0.5 * sh * (0.5 + 0.5 * wet) * max(0.0, ndl0 + 0.2) * uAmb;
    col += a * spec * 0.18 * uAmb * sh;
    vec3 rr2 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr2, uUP);
    vec3 envC = ru > 0.0 ? mix(vec3(0.12, 0.06, 0.17), vec3(0.32, 0.17, 0.4), smoothstep(0.0, 0.7, ru)) : vec3(0.06, 0.02, 0.04);
    col += envC * pow(1.0 - ndv0, 4.0) * cc * 0.4 * occ;
    col += thru * (0.3 + 0.7 * max(0.0, -ndl0)) * uAmb * (0.5 + 0.5 * frs0);
    col += smoothstep(0.45, 0.9, 1.0 - ndv0) * max(0.0, dot(n, uLR) + 0.3) * uRim * 0.3 * (0.4 + 0.6 * occ);
    col *= 1.0 - min(0.7, cvv * 0.6);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.7, 0.62, 0.72), dead * 0.7); }
    col += emi * (1.0 - dead * 0.9) + vec3(1.0, 0.92, 0.95) * clamp(uGlow2, 0.0, 1.0) * (0.25 + 0.45 * frs0);
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</AZ-FEAR-MAT>*/
  /*<RF-FEAR-MAT ids 1800..1819 (v572 RF: 20zzm2-r13-fear-gl.js, Rift 13's Fear brood baked into sprite frames once). A standalone block (it always returns; separate ifs). Passes carry the dusk lantern key in uAmb and the breath's red-violet rim in uRim.
     1800 flesh: .0 wet crimson flesh (veins, a glossy mucus coat), .1 the hound's violet hide (sinew striations, a satin sheen), .2 gums and the throat's ridged inside (dark red, deep), .3 the heart sac (crimson scales, lit from within by uGlow)
     1801 bone: .0 teeth and ribs (ivory, tip to root yellowed), .1 claws (bone into a dark horn tip), .2 bone with dried sinew
     1802 hard: .0 basalt shell plates with molten red seams (uGlow), .1 black glossy chitin, .2 tarnished bronze (verdigris in the hollows, engraved bands), .3 brass joints and the clapper
     1803 light: .0 a red eye (emissive), .1 the mane's wisps (pale lilac, translucent sheen), .2 the dark throat (a red glow from deep inside)>*/
  if (id >= 1800 && id <= 1819) {
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0), frs0 = pow(1.0 - ndv0, 2.0), eg = clamp(edge, 0.0, 1.0);
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 21.0 + L.y * 13.0 + sd);
    vec3 hq0 = normalize(uLK + uV), RED = vec3(1.0, 0.18, 0.26);
    if (id == 1803) { vec3 c = vec3(0.0);
      if (sk == 0) c = mix(vec3(1.2, 0.12, 0.1), vec3(2.0, 1.3, 0.8), pow(ndv0, 3.0)) * (0.7 + 0.5 * gl);
      if (sk == 1) { float str = 0.6 + 0.4 * vn(vec2(L.x * 4.0 + sd, (L.y + L.z) * 40.0)); float lk = max(0.0, dot(n, uLK) * 0.6 + 0.4); c = mix(vec3(0.26, 0.16, 0.4), vec3(0.8, 0.66, 0.95), clamp(str * 0.55 + lk * 0.5, 0.0, 1.0)) * uAmb * (0.5 + 0.45 * lk) + uRim * frs0 * 0.55 + vec3(1.0, 0.92, 1.0) * pow(max(0.0, dot(n, hq0)), 24.0) * 0.55; }
      if (sk == 2) { float dp = clamp(1.0 - ao, 0.0, 1.0); c = mix(vec3(0.04, 0.005, 0.01), vec3(0.75, 0.08, 0.12), pow(ndv0, 2.0) * (0.35 + 0.65 * gl)) + RED * gl * 0.25 * (1.0 - dp); }
      c *= 1.0 - dead * 0.85;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.5, cvv = 0.0, cc = 0.0, mt = 0.0, occ = clamp(ao, 0.0, 1.0) * 0.4 + 0.6;
    if (id == 1800) {
      if (sk == 0) { vec2 q = L.xy * 3.4 + L.z * 1.7 + sd; vec2 c1 = lbC(q * 1.2); float vein = (1.0 - smoothstep(0.0, 0.035, c1.y - c1.x)) * 0.6, blot = vn(q * 0.9 + 4.0);
        float fold = smoothstep(0.35, 0.75, vn(q * 0.45 + 9.0)); a = mix(vec3(0.3, 0.025, 0.06), vec3(0.6, 0.11, 0.15), blot * 0.7 + fold * 0.3) * (0.82 + 0.25 * w3); a = mix(a, vec3(0.14, 0.008, 0.035), vein * 0.7); a = mix(a, vec3(0.8, 0.42, 0.42), eg * 0.2);
        rg = 0.36 + 0.12 * w2; cc = 0.7; thru = vec3(0.9, 0.12, 0.14) * 0.2; cvv = vein * 0.45 + (1.0 - fold) * 0.12; }
      if (sk == 1) { float str = vn(vec2(L.x * 2.5 + sd, (L.y * 0.6 + L.z) * 26.0)), mot = vn(L.xy * 2.0 + L.z + sd);
        a = mix(vec3(0.17, 0.11, 0.27), vec3(0.36, 0.25, 0.52), str * 0.6 + mot * 0.4); a = mix(a, vec3(0.6, 0.5, 0.72), eg * 0.35); rg = 0.34 - str * 0.1; cc = 0.55; thru = vec3(0.4, 0.2, 0.55) * 0.08; cvv = (1.0 - str) * 0.15; }
      if (sk == 2) { float rid = 0.5 + 0.5 * sin(atan(L.y, L.x) * 18.0 + w2 * 3.0), dp = clamp(1.0 - ao, 0.0, 1.0);
        a = mix(vec3(0.3, 0.03, 0.06), vec3(0.55, 0.1, 0.14), rid * 0.6 + w1 * 0.4) * (1.0 - dp * 0.6); rg = 0.22; cc = 1.4; cvv = (1.0 - rid) * 0.35 + dp * 0.3; emi += RED * gl * 0.18 * rid; }
      if (sk == 3) { vec2 q = vec2(atan(L.y, L.x) * 2.2, L.z * 5.0) * 1.6 + sd; vec2 c1 = lbC(q); float sc = smoothstep(0.0, 0.18, c1.y - c1.x);
        a = mix(vec3(0.16, 0.008, 0.035), vec3(0.46, 0.04, 0.1), sc); rg = 0.2; cc = 1.3; thru = vec3(1.0, 0.15, 0.2) * 0.25; cvv = (1.0 - sc) * 0.35;
        emi += vec3(1.0, 0.1, 0.18) * (0.03 + 0.5 * gl) * (0.4 + 0.6 * sc) * (0.5 + 0.5 * pow(ndv0, 1.5)); } }
    if (id == 1801) {       if (sk == 0 || sk == 2) { a = mix(vec3(0.78, 0.66, 0.5), vec3(0.97, 0.93, 0.84), clamp(0.35 + 0.5 * w1 + eg * 0.4, 0.0, 1.0)); rg = 0.32 - eg * 0.12; cc = 0.6; thru = vec3(0.9, 0.7, 0.5) * 0.1; cvv = (1.0 - w3) * 0.12;
        if (sk == 2) { float sin2 = smoothstep(0.55, 0.8, vn(vec2(L.x * 9.0 + sd, L.y * 30.0 + L.z * 30.0))); a = mix(a, vec3(0.32, 0.06, 0.1), sin2 * 0.7); rg = mix(rg, 0.2, sin2); } }
      if (sk == 1) { float rt = clamp(ao, 0.0, 1.0); a = mix(vec3(0.1, 0.065, 0.07), vec3(0.84, 0.74, 0.58), smoothstep(0.15, 0.75, rt + (w1 - 0.5) * 0.2)); rg = 0.2 + 0.12 * rt; cc = 1.0; occ = 1.0; } }
    if (id == 1802) {
      if (sk == 0) { vec3 an3 = abs(NL); vec2 pp = an3.z > 0.6 ? L.xy : (an3.x > an3.y ? L.yz : L.xz); vec2 q = pp * 3.0 + sd; vec2 c1 = lbC(q); float seam = 1.0 - smoothstep(0.0, 0.09, c1.y - c1.x), rough = vn(q * 3.0);
        a = mix(vec3(0.075, 0.06, 0.09), vec3(0.2, 0.16, 0.22), rough * 0.6 + eg * 0.5); a = mix(a, vec3(0.18, 0.02, 0.03), seam); rg = 0.42 - eg * 0.14; cc = 0.35 * (1.0 - seam); cvv = seam * 0.2;
        emi += mix(vec3(0.9, 0.06, 0.1), vec3(1.6, 0.5, 0.3), seam * seam) * seam * (0.15 + 0.6 * gl); }
      if (sk == 1) { a = mix(vec3(0.03, 0.025, 0.04), vec3(0.1, 0.08, 0.12), w1); a = mix(a, vec3(0.45, 0.36, 0.3), eg * 0.3); rg = 0.12; cc = 1.6; }
      if (sk == 2) { float band = smoothstep(0.42, 0.5, fract(L.z * 4.0 + w2 * 0.15)) * (1.0 - smoothstep(0.5, 0.58, fract(L.z * 4.0 + w2 * 0.15))), vg = clamp((1.0 - ao) * 1.3 + smoothstep(0.62, 0.85, w1) * 0.5 - eg * 0.6, 0.0, 1.0), scr = smoothstep(0.7, 0.9, vn(vec2(L.x * 40.0 + L.y * 40.0, L.z * 3.0 + sd)));
        a = mix(vec3(0.55, 0.4, 0.2), vec3(0.85, 0.67, 0.38), w1 * 0.6 + eg * 0.5); a = mix(a, vec3(0.2, 0.38, 0.3), vg * 0.75); a *= 1.0 - band * 0.35; mt = 1.0 - vg * 0.8; rg = 0.3 + 0.18 * w2 + vg * 0.3 - scr * 0.1; cvv = band * 0.25; }
      if (sk == 3) { a = mix(vec3(0.7, 0.52, 0.24), vec3(0.98, 0.84, 0.52), w1 * 0.5 + eg * 0.5); mt = 1.0; rg = 0.22 + 0.1 * w2; } }
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0), wrap = max(0.0, (ndl0 + 0.45) / 1.45);
    vec3 key = uAmb, ambC = mix(uAmb * 0.16 + vec3(0.05, 0.03, 0.07), uRim * 0.16 + uAmb * 0.25 + vec3(0.05, 0.04, 0.08), 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    float nh = max(0.0, dot(n, hq0)), pw2 = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw2) * (pw2 + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr2 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr2, uUP);
    vec3 envC = ru > 0.0 ? mix(uAmb * 0.4, uRim * 0.45 + uAmb * 0.2, smoothstep(0.0, 0.6, ru)) : mix(uAmb * 0.34, uAmb * 0.12 + vec3(0.05, 0.02, 0.04), smoothstep(0.0, -0.4, ru));
    envC += uAmb * 1.2 * smoothstep(0.86, 0.97, dot(rr2, uLS)) / (1.0 + rg * 5.0);
    vec3 Fr = mix(mix(vec3(0.04), a, mt), vec3(1.0), frs * (1.0 - rg * 0.6));
    vec3 col = a * (1.0 - mt * 0.82) * (mix(ndl, wrap, 0.5) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (Fr * (0.35 + 0.65 * mt) + 0.65 * (1.0 - mt) * Fr);
    if (cc > 0.0) col += cc * (pow(nh, 160.0) * 2.6 * ndl + 0.28 * frs * envC) * occ;
    col += thru * (0.6 + 0.4 * max(0.0, -ndl0)) * uAmb;
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.6 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.4);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.78, 0.74, 0.8), dead * 0.75); }
    col += emi * (1.0 - dead * 0.9) + vec3(1.0, 0.96, 0.95) * clamp(uGlow2, 0.0, 1.0) * (0.3 + 0.5 * pow(1.0 - ndv0, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</RF-FEAR-MAT>*/
  /*<R13S-FEAR-SCENE-MAT ids 1820..1839 (R13 Fear scene: 20zzm3-r13-fear-scene.js, the cliff town's houses, lanterns, lift cages, cranes, market stalls and the great bell, baked into pictures once a zoom). A standalone block (it always returns; separate ifs). Passes carry the lantern-lit dusk key in uAmb and the violet-red rim of the breath below in uRim; uGlow a part's light (windows, the bell's throat), uWear / uKind a per-part seed. Patterns from the face's own plane of the local position (vL, vNL).
     1820 timber: .0 weathered boards (salt-silvered grain, dark gaps, rusted nails), .1 tarred beams and struts, .2 roof shakes (staggered rows, violet-grey lichen), .3 a lit window pane (warm room light, flickering in depth; uGlow), .4 a dark doorway
     1821 metal: .0 black iron (rust bloom, hammered), .1 brass (lantern frames, rings), .2 the bell's bronze (verdigris streaming down from the shoulder, bronze bright on the raised parts), .3 raised gold filigree (scrolls), .4 dark bronze inside the bell (the throat's red light on it, uGlow)
     1822 fibre: .0 salt-white rope (twisted strands), .1 striped awning canvas (red and bone, stained), .2 sacking and wicker
     1823 light (unlit): .0 lantern glass (flame light, hottest facing you), .1 the bell's red throat (uGlow), .2 a flame core
     1824 .0 ivory (the bell's teeth: tip to root yellowed), .1 basalt (dark violet stone, its joints lit red by uGlow), .2 silver fish scales>*/
  if (id >= 1820 && id <= 1839) {
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), sd = uWear * 17.0 + uKind * 3.7, gl = clamp(uGlow, 0.0, 3.0), frs0 = pow(1.0 - ndv0, 2.0), eg = clamp(edge, 0.0, 1.0);
    vec3 an3 = abs(NL); vec2 fp = an3.z > 0.6 ? L.xy : (an3.x > an3.y ? L.yz : L.xz);
    float w1 = vn(fp * 3.0 + sd), w2 = vn(fp * 9.0 + sd * 0.7), w3 = vn(fp * 27.0 + sd * 1.3);
    vec3 hq0 = normalize(uLK + uV), RED = vec3(1.0, 0.16, 0.22);
    if (id == 1823) { vec3 c = vec3(0.0);
      if (sk == 0) { float fl = 0.85 + 0.15 * vn(vec2(L.z * 6.0 + sd, uTime * 2.0)); c = mix(vec3(0.75, 0.24, 0.05), vec3(2.3, 1.55, 0.75), pow(ndv0, 1.3)) * fl * (0.75 + 0.35 * gl); c += vec3(1.0, 0.6, 0.3) * w2 * 0.15; }
      if (sk == 1) { float dp = clamp(ao, 0.0, 1.0); c = mix(vec3(0.04, 0.004, 0.012), vec3(1.0, 0.1, 0.15), pow(ndv0, 1.4) * (0.25 + 0.75 * gl) * (0.4 + 0.6 * dp)) + vec3(1.5, 0.45, 0.25) * pow(ndv0, 8.0) * gl * 0.35 * dp; }
      if (sk == 2) c = vec3(2.6, 2.0, 1.25);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.6, cvv = 0.0, cc = 0.0, mt = 0.0, occ = clamp(ao, 0.0, 1.0) * 0.4 + 0.6;
    if (id == 1820) {
      if (sk <= 1) { float bw = sk == 0 ? 0.17 : 0.09, by = fp.y / bw, bi = floor(by), bf = fract(by), bh = hs(vec2(bi, sd + 1.0)), gap = sk == 0 ? (smoothstep(0.09, 0.0, bf) + smoothstep(0.92, 1.0, bf)) : 0.0;
        float jx = fp.x * 1.3 + bh * 7.0, ji = floor(jx), jf = fract(jx), jt = hs(vec2(bi, ji + sd)), joint = sk == 0 ? smoothstep(0.035, 0.0, jf) : 0.0;
        float gr = vn(vec2(fp.x * 3.0 + bh * 9.0, fp.y * 70.0)), gr2 = vn(vec2(fp.x * 0.8 + bh * 3.0, fp.y * 18.0)), sil = smoothstep(0.42, 0.85, vn(fp * 1.7 + sd + 3.0) * 0.7 + eg * 0.5);
        vec3 wd = mix(vec3(0.2, 0.125, 0.085), vec3(0.47, 0.33, 0.23), bh * 0.45 + jt * 0.25 + gr * 0.3);
        a = mix(wd, vec3(0.58, 0.54, 0.56), sil * 0.6) * (0.78 + 0.34 * gr2);
        if (sk == 1) { a = mix(vec3(0.07, 0.05, 0.05), vec3(0.22, 0.15, 0.11), gr * 0.6 + w1 * 0.4); a = mix(a, vec3(0.45, 0.4, 0.4), eg * 0.45); }
        float nail = sk == 0 ? smoothstep(0.022, 0.012, length(vec2((jf - 0.06) / 1.3, (bf - 0.5) * bw))) : 0.0;
        a = mix(a * (1.0 - gap * 0.8) * (1.0 - joint * 0.7), vec3(0.35, 0.13, 0.06), nail);
        cvv = gap * 0.6 + joint * 0.4 + (1.0 - gr) * 0.12; rg = 0.78 - sil * 0.12 - nail * 0.3; mt = nail * 0.4;
        emi += RED * gap * gl * 0.25; }
      if (sk == 2) { float ry = fp.y * 6.5, ri = floor(ry), rf = fract(ry), cx2 = fp.x * 4.5 + hs(vec2(ri, sd)) * 3.0, ci = floor(cx2), cf = fract(cx2), sh = hs(vec2(ci, ri + sd));
        float sep = smoothstep(0.06, 0.0, cf) + smoothstep(0.94, 1.0, cf), lip = smoothstep(0.75, 1.0, rf), lic = smoothstep(0.55, 0.8, vn(fp * 2.3 + sd + 7.0) + w3 * 0.2);
        a = mix(vec3(0.16, 0.12, 0.13), vec3(0.34, 0.27, 0.26), sh * 0.7 + w2 * 0.3) * (1.0 - sep * 0.6) * (1.12 - lip * 0.55);
        a = mix(a, vec3(0.42, 0.4, 0.5), lic * 0.55); a = mix(a, vec3(0.62, 0.6, 0.66), eg * 0.3); rg = 0.85; cvv = sep * 0.4 + lip * 0.3; }
      if (sk == 3) { float fl = 0.8 + 0.2 * vn(vec2(fp.x * 3.0 + sd, fp.y * 2.0)), dpt = vn(fp * 6.0 + sd);
        emi = mix(vec3(1.1, 0.45, 0.1), vec3(1.9, 1.25, 0.6), dpt * 0.6 + pow(ndv0, 2.0) * 0.4) * fl * (0.55 + 0.45 * gl); a = vec3(0.02); rg = 0.1; cc = 1.2; }
      if (sk == 4) { a = mix(vec3(0.03, 0.02, 0.03), vec3(0.09, 0.06, 0.05), w1); rg = 0.9; cvv = 0.3; emi = vec3(0.35, 0.12, 0.04) * w2 * gl * 0.3; } }
    if (id == 1821) {
      if (sk == 0) { float rs = smoothstep(0.5, 0.8, vn(fp * 4.0 + sd) * 0.7 + (1.0 - occ) * 0.5 + w3 * 0.25), ham = vn(fp * 22.0 + sd);
        a = mix(vec3(0.055, 0.05, 0.06), vec3(0.16, 0.15, 0.17), ham * 0.6 + eg * 0.6); a = mix(a, vec3(0.32, 0.13, 0.05), rs); mt = 0.85 * (1.0 - rs); rg = 0.4 + rs * 0.45 + ham * 0.1; }
      if (sk == 1) { float vg = clamp((1.0 - occ) * 1.6 + smoothstep(0.65, 0.9, w1) * 0.6 - eg * 0.8, 0.0, 1.0);
        a = mix(vec3(0.58, 0.4, 0.17), vec3(0.95, 0.76, 0.42), w2 * 0.4 + eg * 0.6); a = mix(a, vec3(0.16, 0.34, 0.27), vg * 0.6); mt = 1.0 - vg * 0.7; rg = 0.28 + w3 * 0.12 + vg * 0.35; }
      if (sk == 2 || sk == 4) { float ang = atan(L.y, L.x), strk = vn(vec2(ang * 9.0 + sd, L.z * 1.3)) * 0.6 + vn(vec2(ang * 31.0, L.z * 5.0 + sd)) * 0.4;
        float raised = clamp(eg * 0.9 + smoothstep(0.66, 0.9, w2) * 0.4, 0.0, 1.0), vg = clamp(0.38 + smoothstep(0.25, 0.7, strk) * 0.62 + (1.0 - occ) * 0.8 - raised * 0.85, 0.0, 1.0);
        vec3 brz = mix(vec3(0.42, 0.27, 0.12), vec3(0.85, 0.6, 0.32), w1 * 0.5 + raised * 0.5), vgc = mix(vec3(0.1, 0.3, 0.26), vec3(0.3, 0.6, 0.5), w3 * 0.5 + strk * 0.4);
        a = mix(brz, vgc, vg); mt = 1.0 - vg * 0.85; rg = 0.3 + vg * 0.45 + w3 * 0.08; cvv = vg * 0.12;
        if (sk == 4) { a = mix(vec3(0.12, 0.08, 0.05), vec3(0.3, 0.2, 0.1), w1) * (0.5 + 0.5 * vg); mt = 0.8; rg = 0.45; emi += RED * gl * 0.35 * pow(1.0 - ndv0 * 0.5, 2.0) * (0.4 + 0.6 * clamp(ao, 0.0, 1.0)); } }
      if (sk == 3) { float ang = atan(L.y, L.x); vec2 qf = vec2(ang * 3.8197, L.z * 4.2), cf = floor(qf), ce = fract(qf) - 0.5; ce.x *= mod(cf.x + cf.y, 2.0) < 1.0 ? 1.0 : -1.0;
        float rr = length(ce), th = atan(ce.y, ce.x), spl = abs(fract(th * 0.15915 + rr * 2.6) - 0.5), ring = smoothstep(0.06, 0.025, abs(rr - 0.36));
        float fil = clamp(max(ring, smoothstep(0.09, 0.04, spl) * smoothstep(0.38, 0.3, rr) * smoothstep(0.04, 0.1, rr)) + smoothstep(0.42, 0.47, abs(ce.y)) * 0.0, 0.0, 1.0);
        a = mix(vec3(0.18, 0.36, 0.3), vec3(1.0, 0.76, 0.34), clamp(fil + eg * 0.5, 0.0, 1.0)); mt = clamp(fil + eg * 0.5, 0.0, 1.0); rg = mix(0.6, 0.2, mt); cvv = (1.0 - mt) * 0.3; emi += vec3(0.9, 0.55, 0.2) * mt * 0.06; } }
    if (id == 1822) {
      if (sk == 0) { float tw = 0.5 + 0.5 * sin(dot(L, vec3(41.0, 37.0, 47.0)) + w2 * 2.0), dirt = vn(fp * 5.0 + sd);
        a = mix(vec3(0.6, 0.56, 0.48), vec3(0.95, 0.92, 0.84), tw * 0.7 + 0.3 * dirt) * (0.9 - (1.0 - occ) * 0.3); rg = 0.88; cvv = (1.0 - tw) * 0.35; thru = vec3(0.6, 0.55, 0.5) * 0.05; }
      if (sk == 1) { float st2 = step(0.5, fract(fp.x * 2.4 + 0.25)), stain = smoothstep(0.55, 0.85, vn(fp * 2.6 + sd + 2.0)), fold = vn(vec2(fp.x * 1.5, fp.y * 9.0 + sd));
        a = mix(vec3(0.88, 0.82, 0.72), vec3(0.66, 0.08, 0.1), st2) * (0.82 + 0.22 * fold); a = mix(a, a * vec3(0.62, 0.55, 0.6), stain * 0.6); a = mix(a, vec3(0.95, 0.9, 0.85), eg * 0.25);
        rg = 0.82; thru = mix(vec3(0.9, 0.8, 0.65), vec3(0.8, 0.1, 0.1), st2) * 0.18; }
      if (sk == 2) { float wv = sin(fp.x * 60.0) * sin(fp.y * 60.0); a = mix(vec3(0.3, 0.22, 0.13), vec3(0.62, 0.48, 0.3), 0.5 + 0.5 * wv * 0.6 + w2 * 0.3); rg = 0.9; cvv = 0.15 * (1.0 - wv); } }
    if (id == 1824) {
      if (sk == 0) { float rt = clamp(ao, 0.0, 1.0); a = mix(vec3(0.7, 0.58, 0.42), vec3(0.98, 0.94, 0.86), clamp(0.3 + 0.45 * w1 + eg * 0.4, 0.0, 1.0)); a = mix(vec3(0.45, 0.32, 0.2), a, smoothstep(0.0, 0.5, rt)); rg = 0.3 - eg * 0.1; cc = 0.7; thru = vec3(0.9, 0.7, 0.5) * 0.12; cvv = (1.0 - w3) * 0.1; emi += RED * gl * 0.12 * (1.0 - rt); }
      if (sk == 1) { vec2 c1 = lbC(fp * 2.6 + sd); float seam = 1.0 - smoothstep(0.0, 0.07, c1.y - c1.x), rough = vn(fp * 8.0 + sd);
        a = mix(vec3(0.07, 0.055, 0.085), vec3(0.2, 0.16, 0.24), rough * 0.6 + eg * 0.5); a = mix(a, vec3(0.12, 0.02, 0.04), seam); rg = 0.7 - eg * 0.2; cvv = seam * 0.25;
        emi += mix(vec3(0.8, 0.05, 0.1), vec3(1.5, 0.45, 0.3), seam * seam) * seam * (0.1 + 0.7 * gl); }
      if (sk == 2) { vec2 c1 = lbC(fp * 16.0 + sd); float scl = smoothstep(0.0, 0.2, c1.y - c1.x);
        a = mix(vec3(0.25, 0.3, 0.38), vec3(0.78, 0.82, 0.88), clamp(0.35 + hm * 0.5 + scl * 0.2, 0.0, 1.0)); a = mix(a, vec3(0.9, 0.7, 0.75), frs0 * 0.25); mt = 0.65; rg = 0.22 + (1.0 - scl) * 0.15; cc = 0.9; } }
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0), wrap = max(0.0, (ndl0 + 0.45) / 1.45);
    vec3 key = uAmb, ambC = mix(uAmb * 0.14 + vec3(0.06, 0.04, 0.09), uRim * 0.14 + uAmb * 0.24 + vec3(0.06, 0.05, 0.1), 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    float nh = max(0.0, dot(n, hq0)), pw2 = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw2) * (pw2 + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr2 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr2, uUP);
    vec3 envC = ru > 0.0 ? mix(uAmb * 0.36, uRim * 0.42 + uAmb * 0.2, smoothstep(0.0, 0.6, ru)) : mix(uAmb * 0.3, uRim * 0.3 + vec3(0.06, 0.02, 0.05), smoothstep(0.0, -0.4, ru));
    envC += uAmb * 1.1 * smoothstep(0.86, 0.97, dot(rr2, uLS)) / (1.0 + rg * 5.0);
    vec3 Fr = mix(mix(vec3(0.04), a, mt), vec3(1.0), frs * (1.0 - rg * 0.6));
    vec3 col = a * (1.0 - mt * 0.82) * (mix(ndl, wrap, 0.5) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (Fr * (0.35 + 0.65 * mt) + 0.65 * (1.0 - mt) * Fr);
    if (cc > 0.0) col += cc * (pow(nh, 140.0) * 2.4 * ndl + 0.26 * frs * envC) * occ;
    col += thru * (0.6 + 0.4 * max(0.0, -ndl0)) * uAmb;
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.55 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.4);
    col += emi + vec3(1.0, 0.96, 0.95) * clamp(uGlow2, 0.0, 1.0) * (0.3 + 0.5 * pow(1.0 - ndv0, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</R13S-FEAR-SCENE-MAT>*/
  /*<RS-SAD-MAT ids 1780..1799 (v575 RS: 20zzm8-r13-sad-gl.js, Rift 13's Sadness brood baked into sprite frames once). A standalone block (it always returns; separate ifs). Passes carry the rainy night's silver-blue key in uAmb and the windows' warm amber bounce in uRim.
     1780 see-through (its own alpha, premultiplied; a far face is seen through the near one): .0 rainwater (clear refractive blue, a bright fresnel edge, caustics and sparkle inside, the town's amber windows faint in it; uGlow brighter), .1 a puddle's skin and ripple rings, .2 ghost glass (the ferryman's boat: ghost-blue, its gunwale (vA.y) glowing, rain streaks, amber window reflections), .3 a veil feather (vA.y across 0..1, its shaft at 0.5; vA.z along, root 0 .. tip 1: thin membrane, barbs, light through it, a faint iridescence, rain beads), .4 lantern glass (warm; uGlow the light behind it)
     1781 cloth and plumage: .0 the ferryman's rain-soaked indigo robe (folds, rain streaks, a wet sheen), .1 the keeper's layered indigo cloth (gold flower embroidery, a gold trim where vA.y nears 1), .2 a void (a hood's darkness, a faint blue depth; unlit), .3 grey-blue plumage (feather scallops, barbs), .4 pale silver plumage (neck, breast)
     1782 hard: .0 wet dark wood (grain along x), .1 wrought iron (wet, a little rust), .2 a yellow beak (glossy horn, darker tip), .3 a heron's scaled legs, .4 gold (tassels, trims, finials)
     1783 light (unlit): .0 a ghost-blue eye, .1 a golden eye (a slit pupil along +x), .2 an amber window (uGlow), .3 a rain spirit's white-blue eye, .4 the lantern's flame (uGlow)
     1784 .0 a miniature house's wall (pale plaster, warm-lit from inside the lantern by uGlow), .1 slate (the tiny roofs, the street), .2 pale ghostly skin (hands)>*/
  if (id >= 1780 && id <= 1799) {
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0), frs0 = pow(1.0 - ndv0, 2.0), eg = clamp(edge, 0.0, 1.0), tt = uTime;
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 21.0 + L.y * 13.0 + sd);
    vec3 hq0 = normalize(uLK + uV), AMB = vec3(1.0, 0.6, 0.2), GHO = vec3(0.5, 0.8, 1.0);
    float nh0 = max(0.0, dot(n, hq0)), ndl0 = dot(n, uLK);
    if (id == 1780) {
      float bf = step(0.0, dot(normalize(vN), uV));
      vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP);
      vec3 sky = ru > 0.0 ? mix(vec3(0.14, 0.17, 0.38), vec3(0.6, 0.7, 0.98), smoothstep(0.0, 0.85, ru)) : mix(vec3(0.07, 0.08, 0.18), vec3(0.03, 0.035, 0.09), smoothstep(0.0, -0.5, ru));
      sky += uAmb * 0.85 * smoothstep(0.955, 0.995, dot(rr, uLS)) + uRim * 0.55 * smoothstep(0.5, 0.95, dot(rr, uLR));
      float spk = pow(nh0, 240.0) * 4.5 * step(0.0, ndl0), frs = pow(1.0 - ndv0, 3.0);
      vec3 c = vec3(0.0), e = vec3(0.0); float al = 0.3;
      if (sk == 0) { vec3 deep = vec3(0.1, 0.24, 0.62), shal = vec3(0.42, 0.66, 1.0); float rip = w3 * 0.15;
        if (bf > 0.5) { c = mix(shal * uAmb * 0.5, sky * 1.15, clamp(0.25 + 0.75 * frs + rip, 0.0, 1.0)) + uAmb * spk; al = 0.34 + 0.6 * frs + rip * 0.3 + spk * 0.3;
          e = vec3(0.55, 0.82, 1.0) * pow(1.0 - ndv0, 4.0) * (0.55 + 0.25 * gl) + uRim * 0.45 * pow(1.0 - ndv0, 2.2) * max(0.0, dot(n, uLR) + 0.3); }
        else { vec2 q = L.xy * 4.2 + vec2(L.z * 2.6, -L.z * 1.9) + vec2(tt * 0.07, tt * 0.05); vec2 c1 = lbC(q), c2 = lbC(q * 1.8 + 3.1);
          float cn = (1.0 - smoothstep(0.0, 0.11, c1.y - c1.x)) * 0.7 + (1.0 - smoothstep(0.0, 0.07, c2.y - c2.x)) * 0.4;
          float spark = step(0.988, hs(floor(L.xz * 34.0 + vec2(L.y * 20.0, tt * 2.0)))) * (0.6 + 0.4 * sin(tt * 9.0 + L.x * 40.0));
          vec2 wq = vec2(atan(L.y, L.x) * 2.6, L.z * 8.0); vec2 wf = fract(wq); float wl = step(0.82, hs(floor(wq) + 7.0)) * step(0.35, wf.x) * step(wf.x, 0.6) * step(0.3, wf.y) * step(wf.y, 0.6) * smoothstep(0.5, 0.0, L.z);
          c = mix(deep, shal, 0.45 + 0.4 * w1) * uAmb * 0.42; al = 0.2;
          e = shal * cn * (0.28 + 0.2 * gl) + vec3(1.1, 1.3, 1.5) * max(0.0, spark) * 0.9 + AMB * wl * 0.3 + shal * 0.05 * gl; } }
      if (sk == 1) { float rd = length(L.xy), rng = smoothstep(0.82, 1.0, 0.5 + 0.5 * sin(rd * 36.0 - tt * 5.0 + w1 * 2.0)) * smoothstep(1.05, 0.3, rd);
        float str = smoothstep(0.62, 0.95, vn(vec2(L.x * 2.2 + sd, L.y * 16.0))) * smoothstep(0.9, 0.2, rd);
        float isr = step(0.2, eg);
        c = mix(mix(vec3(0.06, 0.08, 0.2), sky, 0.45 + 0.4 * frs), sky * 0.9 + vec3(0.06, 0.08, 0.14), isr) + uAmb * spk; al = mix(0.16 + rng * 0.12 + frs * 0.2, 0.14 + 0.2 * eg, isr);
        e = vec3(0.55, 0.75, 1.0) * (rng * 0.12 * (1.0 - isr) + isr * (0.08 + 0.16 * eg)) * (0.7 + 0.3 * gl) + AMB * str * 0.07 * (1.0 - isr); }
      if (sk == 2) { float rim = smoothstep(0.45, 1.0, eg), fr2 = pow(1.0 - ndv0, 2.5);
        float strk = smoothstep(0.8, 0.96, vn(vec2((L.x + L.y) * 26.0, L.z * 1.3 + sd))) * smoothstep(0.35, 0.65, vn(vec2(L.x * 3.0, L.z * 0.8 - sd)));
        vec2 wq = vec2(L.x * 6.5, L.z * 11.0 + 0.3); vec2 wf = fract(wq); float wl = step(0.8, hs(floor(wq) + 3.0)) * step(0.4, wf.x) * step(wf.x, 0.62) * step(0.3, wf.y) * step(wf.y, 0.62) * (1.0 - rim);
        float dep = smoothstep(0.0, 0.85, eg);
        c = mix(vec3(0.1, 0.2, 0.48) * uAmb, sky * GHO * 1.25, clamp(0.3 + 0.6 * fr2, 0.0, 1.0)) + uAmb * spk; al = (0.3 + 0.45 * fr2 + 0.15 * dep + rim * 0.4) * (0.6 + 0.4 * bf);
        e = GHO * (rim * (0.65 + 0.4 * gl) + fr2 * 0.3 + dep * dep * (0.14 + 0.08 * gl) + 0.05) + vec3(0.7, 0.85, 1.0) * strk * 0.25 + AMB * wl * (0.28 + 0.12 * gl) * (1.0 - dep * 0.5) + GHO * 0.06 * w1; }
      if (sk == 3) { float ac = abs(eg - 0.5) * 2.0, alg = clamp(ao, 0.0, 1.0), shaft = 1.0 - smoothstep(0.0, 0.09, ac);
        float barb = smoothstep(0.45, 1.0, sin((alg * 46.0 - ac * 5.5 + w2 * 0.6) * 6.2832) * 0.5 + 0.5) * (1.0 - shaft), tip = smoothstep(0.7, 1.0, alg);
        float bk = max(0.0, -ndl0), lt = max(0.0, ndl0);
        vec3 irid = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + ndv0 * 1.4 + ac * 0.6 + alg * 0.3));
        float rimL = smoothstep(0.68, 0.88, ac) * smoothstep(1.0, 0.9, ac);
        c = mix(vec3(0.7, 0.78, 0.94), vec3(0.95, 0.97, 1.0), shaft * 0.7 + barb * 0.2 + rimL * 0.5) * uAmb * (0.32 + 0.42 * lt) + vec3(0.75, 0.88, 1.0) * uAmb * bk * 0.4 + irid * 0.14 * (0.4 + frs0) + uAmb * spk * 0.6;
        al = (0.2 + 0.25 * frs0 + shaft * 0.5 + barb * 0.14 + rimL * 0.35) * smoothstep(1.0, 0.86, ac) * (1.0 - 0.3 * tip) * (0.7 + 0.3 * bf);
        float bead = step(0.975, hs(floor(vec2(alg * 26.0, eg * 7.0) + sd)));
        e = vec3(0.62, 0.8, 1.0) * (shaft * (0.12 + 0.1 * gl) + rimL * 0.12) + uRim * 0.35 * pow(1.0 - ndv0, 2.0) * max(0.0, dot(n, uLR) + 0.45) + vec3(1.0, 1.15, 1.3) * bead * 0.45 + GHO * barb * 0.04 * gl; }
      if (sk == 4) { float fr2 = pow(1.0 - ndv0, 3.0), rp = smoothstep(0.86, 1.0, vn(vec2((L.x + L.y) * 6.0, L.z * 40.0 + sd)));
        c = sky * 0.55 * (0.25 + 0.75 * fr2) + uAmb * spk; al = 0.14 + 0.5 * fr2 + spk * 0.2;
        e = AMB * (0.1 + 0.42 * gl) * (0.45 + 0.55 * ndv0) + vec3(1.0, 0.85, 0.6) * rp * (0.1 + 0.1 * gl); }
      c *= 1.0 - dead * 0.6; e *= 1.0 - dead * 0.85; al = clamp(al, 0.0, 1.0) * uAlpha;
      vec3 oc = vec3(tone(c.r), tone(c.g), tone(c.b)) * al + vec3(tone(e.r), tone(e.g), tone(e.b)) * uAlpha; oc = min(oc, vec3(1.0)); float oa = max(al, max(oc.r, max(oc.g, oc.b)));
      gl_FragColor = vec4(oc, oa); return; }
    if (id == 1783 || (id == 1781 && sk == 2)) { vec3 c = vec3(0.0);
      if (id == 1781) { float dp = pow(ndv0, 3.0); c = vec3(0.006, 0.008, 0.02) + vec3(0.04, 0.07, 0.16) * dp * 0.5 + GHO * 0.05 * gl * dp; }
      if (id == 1783) {
        if (sk == 0) c = mix(vec3(0.35, 0.65, 1.2), vec3(1.5, 1.85, 2.1), pow(ndv0, 1.6)) * (0.8 + 0.4 * gl);
        if (sk == 1) { float pu = (1.0 - smoothstep(0.02, 0.05, abs(dot(normalize(NL), vec3(0.0, 1.0, 0.0))))) * step(0.0, NL.x);
          c = mix(vec3(1.0, 0.5, 0.08), vec3(2.0, 1.6, 0.7), pow(ndv0, 1.5)) * (0.85 + 0.35 * gl); c = mix(c, vec3(0.06, 0.02, 0.0), pu * 0.85); c += vec3(1.0) * smoothstep(0.92, 0.99, dot(n, normalize(uLS + uV))) * 0.6; }
        if (sk == 2) { float fl = 0.9 + 0.12 * sin(tt * 3.0 + L.x * 60.0 + L.y * 40.0); c = mix(vec3(1.1, 0.5, 0.12), vec3(1.9, 1.35, 0.6), 0.35 + 0.35 * pow(ndv0, 2.0)) * (0.45 + 0.45 * gl) * fl; }
        if (sk == 3) c = mix(vec3(0.7, 0.9, 1.3), vec3(1.7, 1.9, 2.0), pow(ndv0, 1.2)) * (0.9 + 0.3 * gl);
        if (sk == 4) c = mix(vec3(1.4, 0.6, 0.12), vec3(2.2, 1.9, 1.2), pow(ndv0, 1.5)) * (0.6 + 0.45 * gl); }
      c *= 1.0 - dead * 0.85;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.5, cvv = 0.0, cc = 0.0, mt = 0.0, occ = 1.0, shn = 0.0;
    float u0 = atan(L.y, L.x) * 1.6 + sd;
    if (id == 1781) {
      if (sk == 0 || sk == 1) { float fold = 0.5 + 0.5 * sin(u0 * 4.4 + w1 * 2.4), strk = smoothstep(0.78, 0.95, vn(vec2(u0 * 9.0, L.z * 1.5 + sd))) * smoothstep(0.3, 0.6, vn(vec2(u0 * 2.0, L.z * 0.6 - sd)));
        float wet = smoothstep(0.45, 0.8, vn(vec2(u0 * 1.4, L.z * 1.1 + sd * 0.3)));
        a = sk == 0 ? mix(vec3(0.045, 0.05, 0.12), vec3(0.13, 0.15, 0.32), fold * 0.6 + w1 * 0.4) : mix(vec3(0.06, 0.055, 0.16), vec3(0.18, 0.16, 0.4), fold * 0.6 + w1 * 0.4);
        a = mix(a, vec3(0.3, 0.36, 0.62), strk * 0.45); rg = 0.5 - strk * 0.25 - wet * 0.12; cc = 0.25 + strk * 0.7 + wet * 0.35; cvv = (1.0 - fold) * 0.3; shn = 0.55;
        emi += vec3(0.4, 0.55, 0.9) * strk * 0.05;
        if (sk == 1) { vec2 fq = vec2(u0 * 2.4, L.z * 3.4); vec2 fc = floor(fq), ff = fract(fq) - 0.5; float has = step(0.5, hs(fc + 3.7)), fr = length(ff), fa = atan(ff.y, ff.x) + hs(fc) * 6.0, pet = 0.17 + 0.09 * cos(fa * 5.0);
          float flw = (1.0 - smoothstep(pet - 0.035, pet, fr)) * has, vine = (1.0 - smoothstep(0.0, 0.03, abs(ff.y - 0.18 * sin(ff.x * 6.2832 + fc.y)))) * (1.0 - has) * 0.6;
          float trim = smoothstep(0.55, 0.72, eg), tln = (1.0 - smoothstep(0.0, 0.08, abs(eg - 0.8))) * trim, gd = max(max(flw * 0.9, vine), trim);
          vec3 GL = mix(vec3(0.62, 0.42, 0.14), vec3(1.0, 0.82, 0.42), w2 * 0.5 + 0.3 + tln * 0.3);
          a = mix(a, GL, gd); mt = gd * 0.9; rg = mix(rg, 0.26 + 0.1 * w3, gd); cc = mix(cc, 0.3, gd); shn *= 1.0 - gd; cvv = mix(cvv, 0.1 + (1.0 - smoothstep(0.0, 0.05, abs(fr - pet))) * 0.3 * flw, gd);
          emi += vec3(0.5, 0.32, 0.08) * gd * 0.06; } }
      if (sk == 3 || sk == 4) { vec2 q = vec2(L.x * 9.0, (L.y + L.z) * 16.0) + sd; vec2 c1 = lbC(q); float sc2 = 0.55 + 0.45 * smoothstep(0.0, 0.35, c1.y - c1.x), barb = 0.5 + 0.5 * sin(L.x * 90.0 + (L.y + L.z) * 25.0 + w2 * 3.0);
        a = sk == 3 ? mix(vec3(0.2, 0.25, 0.36), vec3(0.46, 0.54, 0.68), sc2 * 0.6 + w1 * 0.4) : mix(vec3(0.66, 0.7, 0.8), vec3(0.92, 0.94, 0.98), sc2 * 0.5 + w1 * 0.5);
        a *= 0.92 + 0.1 * barb; a = mix(a, vec3(0.78, 0.84, 0.95), eg * 0.25); rg = 0.52 - 0.1 * barb; cc = 0.25; cvv = (1.0 - sc2) * 0.35; shn = 0.35; thru = vec3(0.6, 0.7, 0.9) * 0.06; } }
    if (id == 1782) {
      if (sk == 0) { float gr = vn(vec2(L.x * 5.0 + sd, atan(L.z, L.y) * 2.5)) * 0.6 + vn(vec2(L.x * 1.2, atan(L.z, L.y) * 9.0 + sd)) * 0.4;
        a = mix(vec3(0.13, 0.08, 0.05), vec3(0.34, 0.23, 0.13), gr); a = mix(a, vec3(0.45, 0.33, 0.2), eg * 0.3); rg = 0.38 - 0.1 * gr; cc = 0.9; cvv = (1.0 - gr) * 0.2; }
      if (sk == 1) { float rs = smoothstep(0.62, 0.85, w2) * 0.7; a = mix(vec3(0.055, 0.06, 0.075), vec3(0.17, 0.18, 0.21), w1 * 0.6 + eg * 0.5); a = mix(a, vec3(0.28, 0.13, 0.06), rs); mt = 0.85 * (1.0 - rs); rg = 0.4 + 0.2 * rs - eg * 0.1; cc = 0.5 * (1.0 - rs); cvv = rs * 0.15; }
      if (sk == 2) { a = mix(vec3(0.78, 0.5, 0.08), vec3(1.0, 0.8, 0.28), w1 * 0.5 + eg * 0.3); a *= 1.0 - 0.45 * smoothstep(0.4, 0.62, L.x); rg = 0.26; cc = 1.1; thru = vec3(0.9, 0.6, 0.1) * 0.1; }
      if (sk == 3) { float ring = smoothstep(0.35, 0.65, fract(L.x * 26.0 + w2 * 0.3)); a = mix(vec3(0.2, 0.19, 0.16), vec3(0.48, 0.44, 0.3), ring * 0.6 + w1 * 0.3); rg = 0.42; cc = 0.6; cvv = (1.0 - ring) * 0.25; }
      if (sk == 4) { a = mix(vec3(0.68, 0.46, 0.15), vec3(1.0, 0.84, 0.46), w1 * 0.5 + eg * 0.5); mt = 1.0; rg = 0.24 + 0.1 * w2; emi += vec3(0.4, 0.26, 0.06) * 0.06; } }
    if (id == 1784) {
      if (sk == 0) { float crs = smoothstep(0.82, 0.95, fract(L.z * 55.0)) * 0.5; a = mix(vec3(0.5, 0.45, 0.4), vec3(0.72, 0.64, 0.52), w1); rg = 0.75; cvv = crs; emi += AMB * a * (0.18 + 0.32 * gl); }
      if (sk == 1) { float row = smoothstep(0.75, 0.95, fract(L.z * 60.0 + L.x * 4.0)); a = mix(vec3(0.08, 0.09, 0.14), vec3(0.22, 0.24, 0.32), w1); rg = 0.35; cc = 0.7; cvv = row * 0.4; emi += AMB * a * 0.25 * gl; }
      if (sk == 2) { a = vec3(0.7, 0.76, 0.88) * (0.9 + 0.15 * w1); rg = 0.45; cc = 0.3; thru = vec3(0.4, 0.6, 0.95) * 0.3; emi += GHO * 0.06; } }
    float ndl = max(0.0, ndl0), wrap = max(0.0, (ndl0 + 0.45) / 1.45);
    vec3 key = uAmb, ambC = mix(vec3(0.025, 0.03, 0.07) + uAmb * 0.08, uAmb * 0.26 + vec3(0.03, 0.035, 0.08), 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    float nh = nh0, pw2 = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw2) * (pw2 + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr2 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr2, uUP);
    vec3 envC = ru > 0.0 ? mix(uAmb * 0.32, uAmb * 0.42 + uRim * 0.12, smoothstep(0.0, 0.6, ru)) : mix(uAmb * 0.2, vec3(0.03, 0.035, 0.08) + uRim * 0.1, smoothstep(0.0, -0.4, ru));
    envC += uAmb * 1.2 * smoothstep(0.86, 0.97, dot(rr2, uLS)) / (1.0 + rg * 5.0) + uRim * 0.6 * smoothstep(0.75, 0.97, dot(rr2, uLR)) / (1.0 + rg * 4.0);
    vec3 Fr = mix(mix(vec3(0.04), a, mt), vec3(1.0), frs * (1.0 - rg * 0.6));
    vec3 col = a * (1.0 - mt * 0.82) * (mix(ndl, wrap, 0.5) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (Fr * (0.35 + 0.65 * mt) + 0.65 * (1.0 - mt) * Fr);
    if (cc > 0.0) col += cc * (pow(nh, 160.0) * 2.4 * ndl + 0.26 * frs * envC) * occ;
    col += shn * pow(1.0 - ndv0, 3.0) * (uAmb * 0.22 + uRim * 0.12) * a * 3.0;
    col += thru * (0.6 + 0.4 * max(0.0, -ndl0)) * uAmb;
    col += pow(1.0 - ndv0, 2.2) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.7 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.4);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.76, 0.78, 0.84), dead * 0.75); }
    col += emi * (1.0 - dead * 0.9) + vec3(0.95, 0.97, 1.0) * clamp(uGlow2, 0.0, 1.0) * (0.3 + 0.5 * pow(1.0 - ndv0, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</RS-SAD-MAT>*/
  /*<CM-COL-MAT ids 1330..1349 (v481 CM: 20zo5-colours-brood-gl.js, Rift 10's brood baked into sprite frames once). A standalone block (not in the else-if chain: SwiftShader mis-shades deep chains); it always returns; separate ifs inside. Its passes carry the land's key light in uAmb and its rim in uRim (the shore's pale overcast and lilac, the reefs' aqua-white and the shallows' light, the deep's dim starlight and the fallen colour's magenta). Every pattern from the surface's own coordinates (vL, vNL). uSpill carries a colour's hue (1 + hue; 0 none: the husk's own grey). 1330 the greyling's husk: .0 its shell (bleached grey chitin, chalky, mottled, fine crazing; painted (uSpill): a wet coat of its hue, the grey showing in the crazing; uGlow the crazing lit with the colours it drinks), .1 legs and claws (darker grey, ringed joints), .2 an empty eye (a milky grey globe, a faint grey iris and pupil along +x, a wet glint), .3 its belly plates, .4 a crack (dark; uGlow the stolen colours running along it); 1331 glass: .0 a manta's clear glass (pale aqua, light through it, caustic veins, a spectrum at its edges (vA.y) and grazing angles), .1 a shell plate (thick cut glass, a rainbow caught in each plate (its hue from the facet's own normal), bright bevels; uGlow light gathering in it), .2 star-glass (a wraith's blade: near-white, the unseen colour in its fresnel), .3 a rainbow (an emissive spectrum along it), .4 comet ice (frosted, pitted, its hue (uSpill) through it); 1332 colour: .0 liquid paint (an orb of its hue (uSpill) marbled with its neighbours, lit from within; uKind 1 rippling as it swells; uGlow its inner light), .1 a drip / drop / splash of the same paint, .2 the unseen colour (a wraith's cloth: magenta and sea-green shifting with height, view and time, starlit, its hem (vA.y) darkening; uGlow its own light), .3 a dark hollow (a hood's depth, a brow), .4 the dark lead between glass plates (uGlow lit faintly); 1333 .0 sea-green scaled skin, .1 a glossy dark eye, .2 pale horn (plastron, beak, claws), .3 white (a fang); 1334 light (emissive white: an eye, a gathering point of light; uGlow its strength); uGlow2 a white flash, uFx a death's drain of colour, uWear the part's seed>*/
  if (id >= 1330 && id <= 1349) {   // ---- (v481 CM) the Sea of Fallen Colours' brood
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0), tin = step(0.5, uSpill), hu = uSpill - 1.0;
    vec3 HC = clamp(abs(mod(hu * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 23.0 + L.y * 11.0 + sd), frs0 = pow(1.0 - ndv0, 2.0);
    vec3 hq0 = normalize(uLK + uV);
    if (id == 1334) { float fl = 0.9 + 0.2 * vn(L.xy * 9.0 + L.z * 5.0 + vec2(tt * 1.3, -tt));
      vec3 c = mix(vec3(1.25, 1.3, 1.45), vec3(1.9, 1.9, 2.0), pow(ndv0, 2.0)) * (0.5 + 0.7 * gl) * fl * (1.0 - dead * 0.85);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.5, cvv = 0.0, cc = 0.0, mt = 0.0, occ = clamp(ao, 0.0, 1.0) * 0.4 + 0.6, eg = clamp(edge, 0.0, 1.0);
    if (id == 1330) { vec2 cp = lbC(L.xy * 5.5 + L.z * vec2(1.3, -2.1) + sd); float craze = 1.0 - smoothstep(0.0, 0.05, cp.y - cp.x), chalk = vn(L.xy * 31.0 + L.z * 19.0 + sd) * 0.5 + w3 * 0.5;
      vec3 grey = vec3(0.68, 0.68, 0.75) * (0.86 + 0.16 * w1) * (0.92 + 0.1 * chalk); grey = mix(grey, vec3(0.5, 0.5, 0.57), smoothstep(0.55, 0.9, w2) * 0.4);
      vec3 paint = HC * 0.82 + vec3(0.1); float cover = tin * (1.0 - craze * 0.85) * smoothstep(0.25, 0.4, w1 + 0.3);
      vec3 sc = clamp(abs(mod((L.x * 1.3 + L.y * 0.9 + tt * 0.08) * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
      if (sk == 0) { a = mix(grey, vec3(0.45, 0.45, 0.5), craze * 0.5); a = mix(a, vec3(0.95, 0.95, 0.97), eg * 0.25); rg = 0.7 - 0.2 * chalk; cvv += craze * 0.15;
        a = mix(a, paint, cover); rg = mix(rg, 0.14, cover); cc = cover * 1.2; emi += mix(sc, HC, tin) * craze * gl * 0.55; }
      if (sk == 1) { float ring = smoothstep(0.38, 0.5, abs(fract(L.x * 7.0) - 0.5)); a = vec3(0.6, 0.6, 0.65) * (0.85 + 0.2 * w1); a = mix(a, vec3(0.36, 0.36, 0.42), ring * 0.6); rg = 0.6; cvv += ring * 0.2; a = mix(a, paint * 0.85, tin * 0.75); rg = mix(rg, 0.25, tin); cc = tin * 0.7; }
      if (sk == 2) { vec3 d = normalize(L); float ce = d.x, iris = smoothstep(0.62, 0.66, ce), pup = smoothstep(0.88, 0.9, ce);
        a = mix(vec3(0.88, 0.88, 0.9), vec3(0.62, 0.62, 0.68), iris); a = mix(a, vec3(0.42, 0.42, 0.48), pup); rg = 0.05; cc = 1.5; occ = 1.0;
        float wn = smoothstep(0.93, 0.99, dot(reflect(-uV, n), normalize(uLS + vec3(-0.3, 0.2, 0.0)))); emi += vec3(1.0) * wn * 0.6 * (1.0 - dead); }
      if (sk == 3) { float pl = smoothstep(0.4, 0.5, abs(fract(L.x * 6.0 + w1 * 0.3) - 0.5)); a = vec3(0.84, 0.84, 0.86) * (0.9 + 0.1 * w2); a = mix(a, vec3(0.6, 0.6, 0.66), pl * 0.5); rg = 0.65; cvv += pl * 0.15; }
      if (sk == 4) { a = vec3(0.2, 0.2, 0.24); rg = 0.7; cvv += 0.2; emi += mix(sc, HC, tin) * gl * 0.9; } }
    if (id == 1331) {
      if (sk == 0) { float vein = smoothstep(0.08, 0.0, abs(vn(L.xy * 4.0 + n.xy * 1.2 + sd) - 0.5)), spc = clamp(eg + frs0 * 0.8, 0.0, 1.0);
        vec3 sp = clamp(abs(mod((eg * 1.2 + frs0 * 0.9 + w1 * 0.25 + L.y * 0.2) * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
        a = mix(vec3(0.34, 0.66, 0.78), vec3(0.62, 0.86, 0.92), smoothstep(-0.1, 0.12, L.z)) * (0.92 + 0.1 * w2); rg = 0.05; cc = 1.6; thru = vec3(0.4, 0.74, 0.88) * 0.5; emi += vec3(0.75, 0.95, 1.0) * vein * 0.2 + sp * spc * 0.5 + vec3(0.2, 0.36, 0.42) * pow(ndv0, 1.5) * 0.25; }
      if (sk == 1) { float hp = hs(floor(NL.xy * 9.0 + NL.z * 5.0) + 3.1), st = fract(dot(L.xy, vec2(0.8, 0.6)) * 2.6 + hp * 3.0), band = smoothstep(0.0, 0.25, st) * (1.0 - smoothstep(0.35, 0.7, st));
        vec3 sp = clamp(abs(mod((hp + st * 0.35) * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
        a = mix(vec3(0.42, 0.72, 0.78), vec3(0.62, 0.86, 0.9), hp) * (0.9 + 0.1 * w2); rg = 0.04; cc = 1.8; thru = vec3(0.4, 0.75, 0.85) * 0.6;
        a = mix(a, sp * 0.7 + vec3(0.15), band * 0.45); emi += sp * band * (0.55 + 0.4 * gl) + vec3(0.9, 1.0, 1.0) * smoothstep(0.75, 1.0, eg) * 0.35 + vec3(0.6, 0.9, 1.0) * gl * 0.25 * (0.5 + 0.5 * w1); }
      if (sk == 2) { vec3 sp = mix(vec3(0.88, 0.3, 1.0), vec3(0.3, 1.0, 0.85), 0.5 + 0.5 * sin(L.x * 5.0 + frs0 * 4.0 + tt * 0.5));
        a = vec3(0.9, 0.9, 0.96); rg = 0.04; cc = 1.6; thru = vec3(0.7, 0.7, 0.9) * 0.4; emi += sp * frs0 * 0.6 + vec3(0.8, 0.82, 1.0) * gl * 0.3 * (0.6 + 0.4 * eg) + vec3(1.0) * smoothstep(0.7, 1.0, eg) * 0.25; }
      if (sk == 3) { vec3 sp = clamp(abs(mod((L.x * 0.8 + L.y * 0.55 + L.z * 0.6) * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); a = sp * 0.5; rg = 0.2; cc = 1.0; emi += sp * 0.75; occ = 1.0; }
      if (sk == 4) { vec2 cp = lbC(L.xy * 4.5 + L.z * vec2(2.1, 1.3) + sd); float pit = 1.0 - smoothstep(0.08, 0.22, cp.x), frost = vn(L.xy * 27.0 + L.z * 13.0 + sd);
        vec3 ti = mix(vec3(0.9, 0.95, 1.0), HC * 0.55 + vec3(0.45), tin * 0.45); a = ti * (0.9 + 0.12 * frost); a = mix(a, ti * 0.72, pit * 0.5); rg = 0.3 + 0.2 * frost; cc = 0.9; cvv += pit * 0.2;
        thru = mix(vec3(0.6, 0.8, 1.0), HC, tin) * 0.55; emi += mix(vec3(0.6, 0.8, 1.0), HC, tin) * (gl * 0.25 + frs0 * 0.25); } }
    if (id == 1332) {
      if (sk == 0 || sk == 1) { vec3 d = normalize(L + vec3(0.0001)); float sw = vn(vec2(atan(d.y, d.x) * 2.0 + d.z * 3.0 + tt * 0.35, d.z * 4.0 - tt * 0.25) + sd), sw2 = vn(L.xy * 5.0 + L.z * 3.0 - tt * 0.3 + sd * 0.5);
        float m1 = smoothstep(0.35, 0.65, sw), m2 = smoothstep(0.55, 0.85, sw2), hq = uKind > 1.5 ? atan(L.y, L.x) / 6.2832 + 0.5 + sw * 0.1 : hu;   // (uKind 2: a splash of every colour round it)
        vec3 h0c = clamp(abs(mod(hq * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0), h1c = clamp(abs(mod((hq + 0.09) * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0), h2c = clamp(abs(mod((hq - 0.09) * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0), hop = clamp(abs(mod((hq + 0.5) * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
        a = mix(mix(h0c, h1c, m1 * 0.55), h2c, m2 * 0.45) * 0.86 + vec3(0.06); a = mix(a, vec3(1.0), smoothstep(0.86, 0.95, sw) * 0.35);
        if (uKind > 0.5 && sk == 0) { float rip = 0.5 + 0.5 * sin(d.z * 18.0 - tt * 9.0); a = mix(a, a * 1.15 + vec3(0.05), rip * 0.3); }
        rg = 0.07; cc = 1.5; thru = a * 0.45; emi += a * (sk == 0 ? (0.18 + 0.45 * gl) * pow(ndv0, 1.2) : 0.12) + hop * pow(1.0 - ndv0, 3.0) * 0.18; }
      if (sk == 2) { float hz = clamp(L.z / 2.0, 0.0, 1.0), sh = clamp(hz * 0.9 + (1.0 - ndv0) * 0.45 + (w1 - 0.5) * 0.35 + 0.12 * sin(tt * 0.6 + L.x * 2.0), 0.0, 1.0);
        vec3 U1 = vec3(0.86, 0.28, 1.0), U2 = vec3(0.28, 1.0, 0.84); a = mix(U2, U1, smoothstep(0.2, 0.8, sh)) * 0.72;
        float star = step(0.985, hs(floor(L.xy * 26.0 + L.z * 13.0) + sd)) * (0.6 + 0.4 * sin(tt * 3.0 + sd)); a = mix(a, vec3(0.12, 0.08, 0.28), smoothstep(0.3, 1.0, eg) * 0.75);
        rg = 0.34; cc = 0.5; thru = a * 0.5; emi += a * (0.22 + 0.25 * gl) + vec3(1.0, 0.96, 1.0) * star * 0.9 + mix(U1, U2, sh) * pow(1.0 - ndv0, 2.5) * 0.4; }
      if (sk == 3) { a = vec3(0.03, 0.02, 0.07); rg = 0.6; emi += vec3(0.5, 0.12, 0.7) * 0.12 * (1.0 - ndv0); }
      if (sk == 4) { a = vec3(0.1, 0.18, 0.22) * (0.8 + 0.3 * w1); rg = 0.15; cc = 1.0; emi += vec3(0.2, 0.5, 0.6) * gl * 0.25; } }
    if (id == 1333) {
      if (sk == 0) { vec2 cp = lbC(L.xy * 11.0 + L.z * vec2(4.0, -3.0) + sd); float seam = 1.0 - smoothstep(0.0, 0.07, cp.y - cp.x), belly = smoothstep(0.2, -0.6, hm);
        a = mix(vec3(0.33, 0.52, 0.44), vec3(0.62, 0.74, 0.6), belly) * (0.85 + 0.2 * w1); a = mix(a, vec3(0.16, 0.26, 0.22), seam * 0.6); rg = 0.5; cc = 0.4; cvv += seam * 0.25; }
      if (sk == 1) { a = vec3(0.04, 0.035, 0.05); rg = 0.05; cc = 1.8; occ = 1.0;
        float wn = smoothstep(0.9, 0.99, dot(reflect(-uV, n), normalize(uLS + vec3(-0.3, 0.2, 0.0)))); emi += vec3(1.0) * wn * 0.8 * (1.0 - dead) + vec3(0.3, 0.25, 0.45) * frs0 * 0.25; }
      if (sk == 2) { a = vec3(0.86, 0.82, 0.68) * (0.88 + 0.15 * w1); rg = 0.45; cc = 0.4; }
      if (sk == 3) { a = vec3(0.97, 0.97, 1.0); rg = 0.2; cc = 0.8; } }
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0), wrap = max(0.0, (ndl0 + 0.45) / 1.45);
    vec3 key = uAmb, ambC = mix(uAmb * 0.2 + vec3(0.05, 0.05, 0.07), uRim * 0.16 + uAmb * 0.27 + vec3(0.05, 0.05, 0.07), 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    float nh = max(0.0, dot(n, hq0)), pw2 = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw2) * (pw2 + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr2 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr2, uUP);
    vec3 envC = ru > 0.0 ? mix(uAmb * 0.46, uRim * 0.4 + uAmb * 0.24, smoothstep(0.0, 0.6, ru)) : mix(uAmb * 0.4, uAmb * 0.16 + vec3(0.03, 0.03, 0.05), smoothstep(0.0, -0.4, ru));
    envC += uAmb * 1.2 * smoothstep(0.86, 0.97, dot(rr2, uLS)) / (1.0 + rg * 5.0);
    vec3 Fr = mix(mix(vec3(0.04), a, mt), vec3(1.0), frs * (1.0 - rg * 0.6));
    vec3 col = a * (1.0 - mt * 0.82) * (mix(ndl, wrap, 0.55) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (Fr * (0.35 + 0.65 * mt) + 0.65 * (1.0 - mt) * Fr);
    if (cc > 0.0) col += cc * (pow(nh, 220.0) * 3.0 * ndl + 0.3 * frs * envC) * occ;
    col += thru * (0.6 + 0.4 * max(0.0, -ndl0)) * uAmb;
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.5 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.4);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.8, 0.8, 0.84), dead * 0.75); }
    col += emi * (1.0 - dead * 0.9) + vec3(1.0, 0.98, 0.95) * clamp(uGlow2, 0.0, 1.0) * (0.3 + 0.5 * pow(1.0 - ndv0, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</CM-COL-MAT>*/
  /*<KM-CHO-MAT ids 1430..1449 (v482 KM: 20zy5-choir-brood-gl.js, Rift 11's brood baked into sprite frames once). A standalone block (not in the else-if chain: SwiftShader mis-shades deep chains); it always returns; separate ifs inside. Its passes carry the land's key light in uAmb and its rim in uRim (the Silent Score's lamp light off pale bone, the Breathworks' amber and the pipes' coral, the Depths' dim gold with a coral rim). Patterns from the surface's own coordinates (vL, vNL), vA.y / vA.z where a part says so; the occluder spheres (uOcc) give occlusion and soft key shadows between parts. Each surface its own colour, roughness, clear coat, metal and light through it. 1430 the bell mite: .0 its maroon shell (lacquered, hammered dimples, worn paler toward the rim (vL.z low); uGlow coral light welling up under the rim as it widens), .1 worn gold (legs, rim band, studs, the crown loop: brushed, bright where worn (vA.y), dark in the grooves), .2 polished bone (the clapper, growth lines), .3 the shell's dark mouth (uGlow coral light inside it), .4 its rim band lit (gold turning coral with uGlow); 1431 the pipe eel: .0 ivory (polished, warm light through it, growth rings along it: vA.y its length 0..1, fine grain), .1 a gold band, .2 its dark throat (uGlow coral depth), .3 a mouth light (uGlow 0: dim amber glass; 1+: lit, white-gold), .4 the bell's thin bone lip (light through it); 1432 the hush moth: .0 a wing (black velvet with a sheen at grazing angles, coral veins fanning from the root (vA.y root 0 .. tip 1, vA.z across 0..1), a pale bone eyespot near the top corner, thin edges letting coral light through; uGlow the veins lit), .1 its body (black fur: fine fibres, a soft sheen), .2 its coral throat (wet soft tissue in folds, light through it; uGlow brighter), .3 dark bone (antennae, legs), .4 an eye (a glossy black bead); 1433 .0 light (emissive coral-white: uGlow its strength), .1 a crack (dark; uGlow coral light in it). uGlow2 a white flash (struck), uFx a death's fading to ash, uWear the part's seed, uSpill the part's albedo scale (0: as is)>*/
  if (id >= 1430 && id <= 1449) {   /* ---- (v482 KM) the Choir's brood */
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0), frs0 = pow(1.0 - ndv0, 2.0);
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 23.0 + L.y * 11.0 + sd);
    vec3 CO = vec3(0.98, 0.56, 0.5), COH = vec3(1.0, 0.8, 0.72), hq0 = normalize(uLK + uV);
    if (id == 1433 && sk == 0) { float fl = 0.9 + 0.2 * vn(L.xy * 9.0 + L.z * 5.0 + vec2(tt * 1.3, -tt));
      vec3 c = mix(CO * 1.3, vec3(1.95, 1.8, 1.55), pow(ndv0, 2.0)) * (0.45 + 0.7 * gl) * fl * (1.0 - dead * 0.85);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.5, cvv = 0.0, cc = 0.0, mt = 0.0, occ = clamp(ao, 0.0, 1.0) * 0.4 + 0.6, eg = clamp(edge, 0.0, 1.0);
    if (id == 1430) {
      if (sk == 0) { vec2 cp = lbC(L.xy * 6.5 + L.z * vec2(2.3, -1.7) + sd); float dim = 1.0 - smoothstep(0.0, 0.42, cp.x), low = 1.0 - smoothstep(0.0, 0.45, L.z);
        a = mix(vec3(0.11, 0.035, 0.075), vec3(0.2, 0.075, 0.14), w1 * 0.6 + 0.2) * (0.9 + 0.12 * w3); a *= 1.0 - dim * 0.18; a = mix(a, vec3(0.3, 0.13, 0.19), low * 0.3 * (0.6 + 0.4 * w2));
        a = mix(a, vec3(0.42, 0.24, 0.27), eg * 0.3); rg = 0.3 + 0.12 * w2 + dim * 0.08; cc = 1.0 * (1.0 - low * 0.4); cvv += dim * 0.12;
        emi += CO * gl * 0.55 * pow(low, 2.0) * (0.7 + 0.3 * w1) + COH * gl * 0.12 * frs0; }
      if (sk == 1 || sk == 4) { float br = smoothstep(0.35, 0.75, vn(vec2(L.x * 60.0 + L.y * 7.0, L.z * 3.0 + sd))), grv = smoothstep(0.55, 0.85, w2);
        a = mix(vec3(0.62, 0.47, 0.22), vec3(0.86, 0.7, 0.38), w1 * 0.5 + br * 0.3) * (1.0 - grv * 0.35); a = mix(a, vec3(1.0, 0.9, 0.62), eg * 0.45); mt = 1.0; rg = 0.3 + 0.18 * br + grv * 0.15 - eg * 0.12; cvv += grv * 0.2;
        if (sk == 4) emi += mix(vec3(0.9, 0.7, 0.35), CO, clamp(gl, 0.0, 1.0)) * gl * 0.7; }
      if (sk == 2) { float gr = smoothstep(0.35, 0.5, abs(fract(L.z * 9.0 + w1 * 0.6) - 0.5)); a = vec3(0.88, 0.82, 0.68) * (0.9 + 0.12 * w2); a = mix(a, vec3(0.72, 0.64, 0.5), gr * 0.35); rg = 0.3; cc = 0.7; thru = vec3(0.9, 0.7, 0.55) * 0.18; cvv += gr * 0.08; }
      if (sk == 3) { a = vec3(0.06, 0.02, 0.045); rg = 0.65; occ *= 0.7; emi += CO * gl * (0.35 + 0.5 * pow(ndv0, 1.5)) + COH * gl * 0.2 * pow(ndv0, 4.0); } }
    if (id == 1431) {
      if (sk == 0) { float rgw = smoothstep(0.38, 0.5, abs(fract(eg * 16.0 + w1 * 0.25) - 0.5)), grain = vn(vec2(eg * 90.0, L.z * 6.0 + L.y * 6.0 + sd));
        a = mix(vec3(0.84, 0.76, 0.6), vec3(0.95, 0.9, 0.78), w1 * 0.6 + 0.2) * (0.94 + 0.08 * grain); a = mix(a, vec3(0.66, 0.56, 0.42), rgw * 0.32); a = mix(a, vec3(0.6, 0.48, 0.36), smoothstep(0.6, 0.9, w2) * 0.25);
        rg = 0.24 + 0.1 * grain; cc = 1.0; thru = vec3(0.95, 0.66, 0.5) * 0.26; cvv += rgw * 0.1; }
      if (sk == 1) { float br = smoothstep(0.35, 0.75, vn(vec2(L.x * 50.0, L.z * 50.0 + sd))); a = mix(vec3(0.66, 0.5, 0.24), vec3(0.9, 0.74, 0.4), w1 * 0.5 + br * 0.3); a = mix(a, vec3(1.0, 0.9, 0.62), eg * 0.4); mt = 1.0; rg = 0.28 + 0.15 * br; }
      if (sk == 2) { a = vec3(0.05, 0.018, 0.035); rg = 0.6; occ *= 0.65; emi += CO * gl * (0.3 + 0.6 * pow(ndv0, 1.6)); }
      if (sk == 3) { if (gl > 0.5) { float fl = 0.92 + 0.12 * sin(tt * 9.0 + sd); vec3 c = mix(vec3(1.6, 1.05, 0.55), vec3(2.0, 1.85, 1.5), pow(ndv0, 1.5)) * (0.55 + 0.45 * min(gl, 2.0)) * fl * (1.0 - dead * 0.85);
          gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
        a = vec3(0.34, 0.2, 0.08); rg = 0.08; cc = 1.6; thru = vec3(0.5, 0.28, 0.1) * 0.4; emi += vec3(0.25, 0.12, 0.04) * pow(ndv0, 2.0); }
      if (sk == 4) { a = vec3(0.93, 0.88, 0.76) * (0.92 + 0.1 * w2); rg = 0.3; cc = 0.8; thru = vec3(1.0, 0.65, 0.5) * 0.45; emi += CO * gl * 0.25 * frs0; } }
    if (id == 1432) {
      if (sk == 0) { float u0 = eg, v0 = clamp(ao, 0.0, 1.0), vf = fract(v0 * 5.0 + sin(u0 * 3.0 + sd) * 0.12), vein = (1.0 - smoothstep(0.025, 0.075, abs(vf - 0.5))) * smoothstep(0.04, 0.3, u0) * (1.0 - smoothstep(0.82, 1.0, u0));
        float xv = (1.0 - smoothstep(0.02, 0.06, abs(fract(u0 * 4.0 + v0 * 0.4) - 0.5))) * smoothstep(0.2, 0.4, u0) * 0.5, sdst = length(vec2(u0 - 0.72, (v0 - 0.8) * 1.5)), spot = 1.0 - smoothstep(0.07, 0.11, sdst), spr = exp(-(sdst - 0.12) * (sdst - 0.12) / 0.0004);
        float thin = smoothstep(0.85, 1.0, u0) + smoothstep(0.12, 0.0, v0) * 0.5 + smoothstep(0.88, 1.0, v0) * 0.5;
        a = vec3(0.055, 0.035, 0.05) * (0.85 + 0.3 * w3); a = mix(a, vec3(0.38, 0.16, 0.17), max(vein, xv) * 0.55); a = mix(a, vec3(0.8, 0.74, 0.6), spot * 0.85); a = mix(a, vec3(0.55, 0.28, 0.26), spr * 0.6);
        rg = 0.82 - spot * 0.4; occ = 0.92; thru = CO * 0.35 * clamp(thin, 0.0, 1.0); emi += CO * max(vein, xv) * (0.04 + 0.3 * gl) + vec3(0.45, 0.28, 0.36) * pow(1.0 - ndv0, 3.0) * 0.28; }
      if (sk == 1) { float fib = vn(vec2(L.x * 55.0 + L.y * 9.0, L.z * 9.0 + sd)), seg = smoothstep(0.35, 0.5, abs(fract(L.z * 5.0 + w1 * 0.3) - 0.5));
        a = vec3(0.075, 0.05, 0.065) * (0.75 + 0.5 * fib) * (1.0 - seg * 0.3); rg = 0.88; cvv += seg * 0.12; emi += vec3(0.4, 0.25, 0.32) * pow(1.0 - ndv0, 2.5) * 0.3 * (0.6 + 0.4 * fib); }
      if (sk == 2) { float fold = smoothstep(0.3, 0.5, abs(fract(L.z * 7.0 + w1 * 0.4) - 0.5));
        a = mix(vec3(0.78, 0.36, 0.34), vec3(0.95, 0.6, 0.54), w1 * 0.6) * (1.0 - fold * 0.22); rg = 0.16 + fold * 0.15; cc = 1.4; thru = CO * 0.55; cvv += fold * 0.15; emi += CO * (0.06 + 0.55 * gl) * pow(ndv0, 1.2) + COH * gl * 0.15 * frs0; }
      if (sk == 3) { a = vec3(0.32, 0.25, 0.2) * (0.85 + 0.2 * w1); rg = 0.45; cc = 0.4; }
      if (sk == 4) { a = vec3(0.03, 0.02, 0.025); rg = 0.05; cc = 1.8; occ = 1.0;
        float wn = smoothstep(0.9, 0.99, dot(reflect(-uV, n), normalize(uLS + vec3(-0.3, 0.2, 0.0)))); emi += COH * wn * 0.8 * (1.0 - dead) + CO * frs0 * 0.2; } }
    if (id == 1433 && sk == 1) { a = vec3(0.05, 0.02, 0.035); rg = 0.7; cvv += 0.2; emi += CO * gl * 0.9; }
    if (uSpill > 0.01) { a *= uSpill; thru *= uSpill; }   /* (uSpill: the part's albedo scale, set per model and land; 0 = as is) */
    float oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { occ *= occAO(vW, n); oSH = occSH(vW, uLK); }
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0) * oSH, wrap = max(0.0, (ndl0 + 0.45) / 1.45) * mix(0.6, 1.0, oSH);
    vec3 key = uAmb, ambC = mix(uAmb * 0.18 + vec3(0.07, 0.04, 0.04), uRim * 0.14 + uAmb * 0.26 + vec3(0.05, 0.04, 0.05), 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    float nh = max(0.0, dot(n, hq0)), pw2 = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw2) * (pw2 + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr2 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr2, uUP);
    vec3 envC = ru > 0.0 ? mix(uAmb * 0.42, uRim * 0.42 + uAmb * 0.22, smoothstep(0.0, 0.6, ru)) : mix(uAmb * 0.36, uAmb * 0.16 + vec3(0.06, 0.03, 0.03), smoothstep(0.0, -0.4, ru));
    envC += uAmb * 1.2 * smoothstep(0.86, 0.97, dot(rr2, uLS)) / (1.0 + rg * 5.0);
    vec3 Fr = mix(mix(vec3(0.04), a, mt), vec3(1.0), frs * (1.0 - rg * 0.6));
    vec3 col = a * (1.0 - mt * 0.82) * (mix(ndl, wrap, 0.5) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (Fr * (0.35 + 0.65 * mt) + 0.65 * (1.0 - mt) * Fr);
    if (cc > 0.0) col += cc * (pow(nh, 220.0) * 3.0 * ndl + 0.3 * frs * envC) * occ;
    col += thru * (0.6 + 0.4 * max(0.0, -ndl0)) * uAmb;
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.55 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.4);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.8, 0.74, 0.74), dead * 0.75); }
    col += emi * (1.0 - dead * 0.9) + vec3(1.0, 0.98, 0.95) * clamp(uGlow2, 0.0, 1.0) * (0.3 + 0.5 * pow(1.0 - ndv0, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</KM-CHO-MAT>*/
  /*<XI-CATH-MAT ids 1570..1589 (v484 XI: 20zzl1a-irix-gl.js: Irix the Walking Cathedral, Rift 12's first boss, and CATH_PASSAGE's gates and pedestals). A standalone block (it always returns; SwiftShader mis-shades deep else-if chains), separate ifs inside. Lit as Rift 03's / Rift 11's bosses: albedo, roughness, clear coat, cavity, the pass's occluder spheres (occlusion, soft key shadows between parts), a sky / floor bounce, a reflected environment, the rim, normal detail from noise. uKind >= 2: a part placed in a group (its positions not its own: patterns from edge / ao only). uGlow2 a blow's flash, uFx 0..1 the death (the light and colour drain out), uFx 2 the ghost of a run (a mint silhouette).
     1570 bone porcelain: .0 a roof plate (its own frame: |L.y| down the slope from the ridge, L.x along it): marble tiles in staggered courses, each its own tone, rosy veins, kintsugi gold in the cracks that cross them; .1 ashlar (a wall in its own frame: courses up L.z, staggered along the wall), weathered, a few gold-mended cracks; .2 a block / carved trim (edge its worn arris)
     1571 black lacquer: .0 a limb's face (edge along it 0..1, ao across it 0..1): plum-black under a deep clear coat, an inset panel, a gold inlay line round it, gold scrollwork in it, scuffs; .1 cast iron (riveted); .2 a foot's lacquered face (plain)
     1572 gold: .0 tarnished (patina in the hollows, hammered), .1 a joint's turned brass face (edge its radius 0..1, ao its angle 0..1): turned rings, a cross of four lobes cut in, bolts round the rim, a mint light at the hub; .3 polished; .4 the cracked plate on a flank (the hull's frame, round (1.02, 4.25)): crazed, its cracks filling with the bell's light (uSpill, signed by the flank) and bursting mint as the beam returns (uWear)
     1573 light (emissive; uGlow its strength): .0 a flank's door-shaped aperture (the hull's frame): a mullion and a roundel in shadow across it, each blinking in its own time (a lid of dark coming down), going out one by one in death; .1 mint; .2 a warm lantern; .3 the pendulum's pupil
     1574 the impossible insides (emissive): .0 the lit corridor through the mouth (edge across 0..1, ao up 0..1): a hall in one-point perspective (piers, lit windows between them, a polished floor, ribs) whose vanishing point follows the eye, its far end a white-gold light; uKind 1: night and stars at its far end (the shell lifted); .1 the stars under the lifted shell (parallax); .2 a gate's opening (edge / ao as .0): night, stars, a low mint mist>*/
  if (id >= 1570 && id <= 1589) {
    int sk = int((vA.x - float(id)) * 10.0 + 0.5); bool gp = uKind > 1.5;
    float ndv0 = max(0.0, dot(n, uV)), tt = uTime, gl = clamp(uGlow, 0.0, 3.0), fl2 = clamp(uGlow2, 0.0, 1.5), fx = clamp(uFx, 0.0, 1.0), hm = dot(n, uUP);
    vec3 MINT = vec3(0.61, 0.94, 0.87), GOLDC = vec3(0.95, 0.76, 0.42), WARM = vec3(1.0, 0.78, 0.46);
    if (uFx > 1.5) { float fr = pow(1.0 - ndv0, 1.5), bd = 0.5 + 0.5 * sin(vW.z * 40.0 - tt * 4.0), ga = uAlpha * (0.2 + 0.8 * fr) * (0.8 + 0.2 * bd); gl_FragColor = vec4(MINT * (0.5 + 0.8 * fr) * ga, ga); return; }
    /* ---- 1574 the impossible insides ---- */
    if (id == 1574) { vec3 c = vec3(0.0);
      if (sk == 1) { vec3 rf = refract(-uV, n, 0.7); vec2 uq = L.xy * 0.9 + rf.xy * 1.6; float st = 0.0;
        for (int k = 0; k < 2; k++) { vec2 q = uq * (1.0 + float(k) * 0.8) + rf.xy * float(k) * 1.3 + float(k) * 3.7, qi = floor(q * 4.0); st += step(0.86, hs(qi)) * smoothstep(0.38, 0.0, length(fract(q * 4.0) - 0.5)) * (0.55 + 0.45 * sin(tt * 2.0 + hs(qi + 3.0) * 6.2832)); }
        float neb = lbF(uq * 0.45 + vec2(tt * 0.02, 0.0)); c = vec3(0.03, 0.02, 0.07) + vec3(0.3, 0.16, 0.55) * neb * neb * 1.3 + MINT * st * 2.4 + MINT * 0.35 * pow(1.0 - ndv0, 2.0) + MINT * 0.12; c *= (0.6 + 0.7 * gl) * (1.0 - 0.75 * fx); }
      if (sk != 1) { vec3 Tn = normalize(cross(n, uUP) + vec3(1e-5, 0.0, 0.0)), dv = -uV; float dI = max(0.3, dot(dv, -n)), dT = dot(dv, Tn), deep = sk == 2 ? 1.0 : 0.6 * step(0.5, uKind), asp = sk == 0 ? 0.84 : 0.66;
        vec2 vp = vec2(clamp(0.5 + 0.4 * dT / dI, 0.16, 0.84), sk == 0 ? 0.25 : 0.42), p = vec2(edge, ao), q = (p - vp) * vec2(asp, 1.0);
        float kx = q.x < 0.0 ? -q.x / (vp.x * asp) : q.x / ((1.0 - vp.x) * asp), ky = q.y < 0.0 ? -q.y / vp.y : q.y / (1.0 - vp.y), k = max(max(kx, ky), 0.004), z = 1.0 / k - 1.0;
        vec2 hp = vp + (p - vp) / k; bool wall = kx > ky; bool flo = !wall && q.y < 0.0;
        float zz = z * 1.15, bay = fract(zz), pier = 1.0 - smoothstep(0.13, 0.19, min(bay, 1.0 - bay)), fog = 1.0 - exp(-z * 0.2), far = exp(-dot(q, q) * 70.0), far2 = exp(-dot(q, q) * 9.0);
        vec3 wc, fc, rc;
        { float hy = hp.y, win = (1.0 - pier) * smoothstep(0.16, 0.24, hy) * (1.0 - smoothstep(0.6, 0.84, hy + abs(bay - 0.5) * abs(bay - 0.5) * 0.9)), cap = smoothstep(0.02, 0.0, abs(hy - 0.88)) + smoothstep(0.02, 0.0, abs(hy - 0.1));
          wc = mix(vec3(0.3, 0.17, 0.075), vec3(0.56, 0.36, 0.16), hy); wc = mix(wc, vec3(0.09, 0.05, 0.03), pier * 0.9); wc += vec3(1.0, 0.84, 0.52) * win * 1.5 + GOLDC * cap * 0.5 * (1.0 - pier); }
        { float cx = abs(hp.x - 0.5), refl = (1.0 - pier) * (0.35 + 0.65 * smoothstep(0.5, 0.25, cx)), lane = exp(-cx * cx * 30.0), tile = smoothstep(0.03, 0.0, abs(fract(zz * 2.0) - 0.5) - 0.47) + smoothstep(0.02, 0.0, abs(fract(hp.x * 4.0) - 0.5) - 0.47);
          fc = vec3(0.1, 0.055, 0.03) + vec3(0.95, 0.66, 0.3) * refl * 0.55 + vec3(1.0, 0.88, 0.6) * lane * 0.7; fc *= 1.0 - 0.35 * tile; }
        { float cx = abs(hp.x - 0.5); rc = mix(vec3(0.3, 0.19, 0.09), vec3(0.1, 0.06, 0.04), pier) + GOLDC * smoothstep(0.03, 0.0, cx) * 0.4; }
        c = wall ? wc : (flo ? fc : rc);
        c = mix(c, WARM * 1.05 + 0.1, fog * 0.8); c += vec3(1.0, 0.93, 0.76) * far * 2.6 + WARM * far2 * 0.35;
        if (deep > 0.0) { vec2 s2 = vec2((wall ? hp.y : hp.x) * 9.0, zz * 3.0 + (wall ? 0.0 : 5.0)); float sn = step(0.9, hs(floor(s2))) * smoothstep(0.4, 0.0, length(fract(s2) - 0.5)) * (0.6 + 0.4 * sin(tt * 2.5 + hs(floor(s2) + 2.0) * 6.2832));
          vec3 nc = vec3(0.03, 0.02, 0.07) + vec3(0.16, 0.1, 0.3) * (1.0 - fog) * 0.4 + MINT * sn * 1.5 + MINT * far * 1.3 + MINT * 0.22 * fog; float dk = sk == 2 ? 1.0 : deep * smoothstep(0.6, 2.4, z);
          if (sk == 2) nc += MINT * (0.14 + 0.5 * gl) * smoothstep(0.38, 0.0, p.y) * (0.6 + 0.4 * vn(vec2(p.x * 5.0 + tt * 0.3, p.y * 3.0 - tt * 0.2)));
          c = mix(c, nc, dk); }
        c *= (0.62 + 0.55 * gl) * (1.0 - 0.25 * fx); }
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    /* ---- 1573 light ---- */
    if (id == 1573) { vec3 c = MINT * (0.35 + gl);
      if (sk == 0) { float wi = floor((L.x + 5.2) / 3.1), u = (L.x - (-3.65 + wi * 3.1)) / 0.42, v = (L.z - 3.55) / 1.2, ph = hs(vec2(wi, L.y > 0.0 ? 1.0 : 0.0) * 7.3 + 1.0);
        float cyc = fract(tt * (0.09 + 0.05 * ph) + ph), open = smoothstep(0.0, 0.05, cyc) * (1.0 - smoothstep(0.88, 0.95, cyc)), dead = step(ph * 0.8 + 0.1, fx);
        float mul = smoothstep(0.05, 0.1, abs(u)), tr = smoothstep(0.03, 0.07, abs(length(vec2(u, (v - 0.74) * 1.5)) - 0.34)), bar = smoothstep(0.02, 0.05, abs(v - 0.42));
        float lid = step(v, open * 1.1), lum = (0.5 + 0.7 * (1.0 - v)) * (0.25 + 0.75 * mul * tr * bar) * lid * (1.0 - dead);
        c = MINT * lum * (0.6 + 1.1 * gl) + vec3(0.02, 0.035, 0.04) + vec3(0.9, 1.0, 0.97) * lum * exp(-(u * u + (v - 0.3) * (v - 0.3)) * 5.0) * 0.5 * gl; }
      if (sk == 1) c *= (0.7 + 0.3 * ndv0) * (1.0 - 0.8 * fx);
      if (sk == 2) c = WARM * (0.8 + gl) * (0.7 + 0.3 * ndv0) * (1.0 - 0.6 * fx);
      if (sk == 3) { c = mix(GOLDC * 1.1, vec3(1.0, 0.97, 0.86) * 2.0, smoothstep(0.55, 0.95, ndv0)) * (0.45 + 1.1 * gl) * (1.0 - 0.8 * fx); c = mix(c, vec3(0.02, 0.01, 0.02), smoothstep(0.93, 0.98, ndv0) * 0.85); }
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 sky = uRim * 0.1 + uAmb * 0.06 + vec3(0.04, 0.03, 0.06), gnd = uAmb * vec3(0.1, 0.085, 0.12) + uRim * 0.07;
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0), F0m = vec3(0.04); float rg = 0.5, cc = 0.0, cvv = 0.0, occ = 1.0, met = 0.0, dsat = 0.0, gold = 0.0;
    vec2 g2 = vec2(edge * 3.0, ao * 4.0);
    /* ---- 1570 bone porcelain ---- */
    if (id == 1570) { vec3 Q = gp ? vec3(g2, ao * 2.0) : L * 1.7; float w1 = vn(Q.xy * 1.3 + Q.z * 0.8 + 2.0), w2 = lbF(Q.yz * 1.1 + Q.x * 0.7 + 5.0), w3 = vn(Q.xz * 11.0 + Q.y * 7.0);
      a = mix(vec3(0.66, 0.62, 0.52), vec3(0.93, 0.9, 0.81), w1); rg = 0.34; cc = 0.5; thru = vec3(0.3, 0.2, 0.14) * 0.08;
      if (sk == 0 && !gp) { float sl = abs(L.y) * 1.2, row = floor(sl / 0.36), ro = fract(sl / 0.36), cl2 = L.x / 0.48 + 0.5 * mod(row, 2.0), co = fract(cl2), th = hs(vec2(floor(cl2), row));
        float jv = smoothstep(0.04, 0.0, min(co, 1.0 - co)), jh = smoothstep(0.12, 0.0, ro), lip = smoothstep(0.82, 1.0, ro);
        a *= 0.84 + 0.24 * th; a = mix(a, vec3(0.8, 0.7, 0.68), smoothstep(0.45, 0.85, w2) * 0.4);
        float vein = smoothstep(0.035, 0.0, abs(lbF(vec2(L.x, sl) * 2.1 + 7.0) - 0.5)); a = mix(a, vec3(0.52, 0.45, 0.44), vein * 0.4);
        a = mix(a, a * 0.5, max(jv * 0.7, jh * 0.65)); a = mix(a, a * 1.12, lip * 0.5); cvv += jv * 0.3 + jh * 0.45;
        vec2 kc = lbC(vec2(L.x, sl) * 0.62 + 3.0); gold = smoothstep(0.06, 0.02, kc.y - kc.x) * step(0.34, vn(vec2(L.x, sl) * 0.33 + 9.0)) * step(0.02, L.z);
        rg = 0.24 + 0.22 * th; cc = 0.75 * (1.0 - jh);
        if (uLow < 0.5) n = normalize(n + (vec3(vn(L.xy * 9.0), vn(L.yz * 9.0 + 3.0), vn(L.zx * 9.0 + 7.0)) - 0.5) * 0.1 + uUP * (ro - 0.5) * 0.24 + vec3(co - 0.5, 0.0, 0.0) * 0.06); }
      if (sk == 1) { float al = gp ? edge : (abs(NL.y) > 0.5 ? L.x : L.y), hz = gp ? ao : L.z, row = floor(hz / 0.4), ro = fract(hz / 0.4), cl2 = al / 0.8 + 0.5 * mod(row, 2.0), co = fract(cl2), th = hs(vec2(floor(cl2), row) + 4.0);
        float j = max(smoothstep(0.05, 0.0, min(co, 1.0 - co)), smoothstep(0.08, 0.0, min(ro, 1.0 - ro)));
        a *= 0.82 + 0.22 * th; a = mix(a, vec3(0.44, 0.39, 0.38), smoothstep(0.5, 0.85, vn(vec2(al * 2.4, hz * 0.5) + 3.0)) * 0.4); a = mix(a, vec3(0.2, 0.17, 0.18), j * 0.75); cvv += j * 0.5; rg = 0.5; cc = 0.22 * (1.0 - j);
        vec2 kc = lbC(vec2(al, hz) * 0.8 + 11.0); gold = smoothstep(0.045, 0.014, kc.y - kc.x) * step(0.55, vn(vec2(al, hz) * 0.35 + 2.0));
        if (uLow < 0.5) n = normalize(n + (vec3(vn(vec2(al, hz) * 8.0), vn(vec2(hz, al) * 8.0 + 3.0), vn(vec2(al, hz) * 5.0 + 7.0)) - 0.5) * 0.14 * (1.0 - j)); }
      if (sk == 2 || (gp && sk != 1)) { float arr = smoothstep(0.35, 1.0, edge); a = mix(a, a * 1.14, arr * 0.5); a *= 0.88 + 0.22 * w3; a = mix(a, vec3(0.46, 0.41, 0.4), smoothstep(0.55, 0.85, w2) * 0.35); cvv += smoothstep(0.8, 1.0, edge) * 0.2; rg = 0.42; cc = 0.4;
        gold = max(gold, smoothstep(0.03, 0.008, abs(lbF((gp ? g2 * 1.9 : L.xy * 1.3 + L.z * 1.1) + 3.0) - 0.5)) * step(0.6, vn((gp ? g2 * 0.9 : L.yz * 0.6 + L.x * 0.4) + 6.0)));
        if (uLow < 0.5) n = normalize(n + (vec3(vn(g2 * 6.0 + Q.xy), vn(g2 * 6.0 + 3.0 + Q.yz), vn(g2 * 6.0 + 7.0)) - 0.5) * 0.12); }
      if (gold > 0.5) { met = 1.0; F0m = vec3(0.92, 0.72, 0.36) * (0.85 + 0.25 * w3); rg = 0.22; cc = 0.0; }
      if (gold <= 0.5) a = mix(a, vec3(0.3, 0.22, 0.12), smoothstep(0.0, 0.5, gold) * 0.6);
      dsat = fx * 0.45; }
    /* ---- 1571 black lacquer ---- */
    if (id == 1571) { vec3 Q = gp ? vec3(g2, ao * 2.0) : L * 2.0; float w1 = vn(Q.xy * 1.6 + Q.z + 1.0), w2 = lbF(Q.yz * 1.3 + Q.x * 0.6 + 4.0), w3 = vn(Q.xz * 12.0 + Q.y * 8.0);
      if (sk == 0 || sk == 2) { float ax = abs(ao - 0.5) * 2.0, ay = abs(edge - 0.5) * 2.0, pan = sk == 0 ? (1.0 - smoothstep(0.74, 0.78, ax)) * (1.0 - smoothstep(0.9, 0.93, ay)) : 0.0;
        float inl = sk == 0 ? smoothstep(0.04, 0.0, abs(ax - 0.76)) * step(ay, 0.92) + smoothstep(0.014, 0.0, abs(ay - 0.915)) * step(ax, 0.76) : 0.0;
        a = mix(vec3(0.03, 0.022, 0.045), vec3(0.08, 0.05, 0.11), w1); a = mix(a, a * 0.6, pan * 0.5); rg = 0.12 + 0.1 * w2; cc = 1.5;
        float scuff = smoothstep(0.6, 0.85, w2) * 0.5; rg += scuff * 0.3; a += vec3(0.05, 0.045, 0.05) * scuff;
        float fil = 0.0; if (sk == 0) { vec2 fq = vec2(edge * 9.0, (ao - 0.5) * 3.0); fil = smoothstep(0.08, 0.03, abs(sin(fq.x * 3.14159) * 0.34 - fq.y)) * pan; fil = max(fil, smoothstep(0.05, 0.02, abs(length(vec2(fract(fq.x) - 0.5, fq.y * 0.8)) - 0.2)) * pan * 0.9); }
        float g = max(inl, fil * 0.9) * (1.0 - uLow * 0.3);
        if (g > 0.5) { met = 1.0; F0m = vec3(0.9, 0.7, 0.34) * (0.8 + 0.3 * w3); rg = 0.24; cc = 0.0; }
        cvv += pan * 0.1;
        if (uLow < 0.5) n = normalize(n + (vec3(vn(g2 * 20.0), vn(g2 * 20.0 + 3.0), 0.5) - 0.5) * 0.04); }
      if (sk == 1) { a = vec3(0.06, 0.055, 0.075) * (0.7 + 0.6 * w1); rg = 0.5; cc = 0.12; vec2 rf = fract(Q.xy * 2.2 + Q.z * 1.1) - 0.5; float riv = smoothstep(0.16, 0.1, length(rf)) * (gp ? 0.0 : 1.0); a += vec3(0.24, 0.19, 0.11) * riv; cvv += smoothstep(0.24, 0.16, length(rf)) * (1.0 - riv) * (gp ? 0.0 : 0.4); }
      dsat = fx * 0.3; }
    /* ---- 1572 gold ---- */
    if (id == 1572) { vec3 Q = gp ? vec3(edge * 4.0, ao * 3.0, 0.0) : L * 2.5; float w1 = vn(Q.xy * 2.0 + Q.z * 1.3), w2 = lbF(Q.yz * 1.4 + Q.x * 0.9 + 2.0), hmr = vn(Q.xz * 9.0 + Q.y * 6.0);
      met = 1.0; float tarn = smoothstep(0.45, 0.75, w2) * (sk == 3 ? 0.25 : 1.0);
      F0m = mix(vec3(0.72, 0.56, 0.3), vec3(0.97, 0.82, 0.5), hmr * 0.6 + (sk == 3 ? 0.4 : 0.0)); rg = (sk == 3 ? 0.14 : 0.28) + 0.12 * hmr;
      F0m = mix(F0m, vec3(0.14, 0.12, 0.07) * (0.7 + 0.6 * w1), tarn * 0.8); rg = mix(rg, 0.75, tarn); cvv += tarn * 0.22;
      if (sk == 1) { float r = edge, an = ao * 6.2832; vec2 pp = vec2(cos(an), sin(an)) * r;
        float ring = smoothstep(0.03, 0.0, abs(r - 0.86)) + smoothstep(0.02, 0.0, abs(r - 0.64)), turn = 0.5 + 0.5 * sin(r * 90.0), lobe = 9.0;
        for (int k = 0; k < 4; k++) { float ak = float(k) * 1.5708; lobe = min(lobe, length(pp - vec2(cos(ak), sin(ak)) * 0.4) - 0.2); }
        float cut = smoothstep(0.02, -0.02, lobe), hub = smoothstep(0.16, 0.12, r), ba = fract(ao * 8.0 + 0.5) - 0.5, bolt = smoothstep(0.07, 0.04, length(vec2(ba * 0.6, r - 0.72)));
        F0m *= 0.9 + 0.1 * turn; F0m = mix(F0m, vec3(0.05, 0.04, 0.05), max(cut * (1.0 - hub), ring * 0.8) * 0.9); rg = mix(rg, 0.7, cut); cvv += cut * 0.5 + ring * 0.4; F0m = mix(F0m, vec3(1.0, 0.86, 0.55), bolt * 0.7);
        emi += MINT * hub * 0.9 * (0.4 + 0.6 * gl) * (1.0 - fx);
        if (uLow < 0.5) n = normalize(n + (vec3(turn) - 0.5) * 0.06); }
      if (sk == 4 && !gp) { vec2 pc = vec2(L.x - 1.02, L.z - 4.25); float r = length(pc) / 0.8, sg = L.y > 0.0 ? 1.0 : -1.0, lit = clamp(uSpill * sg, 0.0, 1.5), hk = clamp(uWear, 0.0, 1.0) * step(0.0, uSpill * sg);
        vec2 kc = lbC(pc * 3.2 + 2.0); float crk = smoothstep(0.08, 0.02, kc.y - kc.x), eng = smoothstep(0.03, 0.0, abs(r - 0.62)) + smoothstep(0.025, 0.0, abs(r - 0.3));
        F0m = mix(F0m, vec3(0.06, 0.04, 0.03), crk * 0.9 + eng * 0.5); rg = mix(rg, 0.8, crk); cvv += crk * 0.5 + eng * 0.2;
        emi += (mix(vec3(1.0, 0.8, 0.45), vec3(1.0, 0.96, 0.85), lit * 0.6) * lit * 2.2 * (0.7 + 0.3 * sin(tt * 7.0 - r * 6.0)) + MINT * hk * 3.0) * crk * (1.0 - fx) + GOLDC * lit * 0.25 * (1.0 - r) * (1.0 - fx); }
      dsat = fx * 0.4;
      if (uLow < 0.5) n = normalize(n + (vec3(vn(Q.yz * 11.0), vn(Q.zx * 11.0 + 3.0), vn(Q.xy * 11.0 + 7.0)) - 0.5) * 0.1); }
    /* ---- the shared light: key, soft shadows and occlusion from the pass's occluders, sky / floor bounce, reflected environment, specular, clear coat, rim ---- */
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    vec3 hq = normalize(uLK + uV);
    float nd0 = dot(n, uLK), ndl = max(0.0, nd0) * oSH, wrap = max(0.0, (nd0 + 0.4) / 1.4) * mix(1.0, oSH, 0.7), nv = max(0.0, dot(n, uV)), fr5 = pow(1.0 - nv, 5.0);
    vec3 rr = reflect(-uV, n), ambC = mix(gnd, sky, 0.5 + 0.5 * dot(n, uUP)) * (0.55 + 0.45 * occ); float ru = dot(rr, uUP), nhh = max(0.0, dot(n, hq)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nhh, pw) * (pw + 2.0) / 8.0 * ndl;
    vec3 envC = mix(gnd * 0.8, sky * 1.7, smoothstep(-0.35, 0.4, ru)) + uAmb * 0.9 * smoothstep(0.85, 0.97, dot(rr, uLS)) / (1.0 + rg * 5.0), col;
    if (met > 0.5) { vec3 Fr = F0m + (1.0 - F0m) * fr5; col = Fr * (envC * 1.3 * occ + spec * uAmb * 1.4) + F0m * 0.4 * (wrap * uAmb + ambC); }
    if (met <= 0.5) col = a * (mix(ndl, wrap, 0.45) * uAmb + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * uAmb * 0.9) * (0.04 + 0.96 * fr5 * (1.0 - rg * 0.6));
    { float ink = id == 1570 ? 0.42 : id == 1572 ? 0.4 : 0.25; col *= 1.0 - ink * smoothstep(0.74, 0.97, 1.0 - nv) * (gp ? 0.6 : 1.0) * (1.0 - uLow * 0.3); }
    if (cc > 0.0) col += cc * (pow(nhh, 200.0) * 3.2 * ndl * uAmb + 0.28 * fr5 * envC) * occ;
    col += thru * (0.45 + 0.55 * max(0.0, -nd0)) * uAmb + pow(1.0 - nv, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.6 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    if (dsat > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.78, 0.76, 0.84) * 0.72, dsat); }
    col += emi + vec3(1.0, 0.96, 0.9) * fl2 * (0.22 + 0.45 * pow(1.0 - nv, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</XI-CATH-MAT>*/
  /*<TP-MAT ids 1270..1299 (v479 TP: Pocket Town's plants, props and townsfolk, 24f-hub-flora.js / 24g-hub-folk.js, baked into pictures once). A standalone block (separate ifs: SwiftShader mis-shades deep else-if chains); it always returns. The town's cel look: three soft bands (a cool violet shadow, the colour, a warm light cap) with a sky/ground tint, a pale rim, and each surface's own pattern drawn from its local coordinates (vL, model units); no tone curve, so the palette's colours come out as painted. The ink is GLM's outline pass. 1270 foliage (.0 oak .1 apple .2 willow .3 shrub .4 crop leaf), 1271 blossom and petals (.0 cherry crown .1 rose .2 pink .3 butter .4 white; uKind 1: violet), 1272 pine needles, 1273 bark and stems (.0 oak .1 cherry .2 pine .3 green stem .4 dry straw), 1274 stone (.0 rock .1 mossy rock .2 pebble), 1275 fruit (.0 apple red .1 sunberry .2 carrot .3 pumpkin .4 starfruit), 1276 reeds (.0 blade .1 cattail), 1280 fur (.0 lavender .1 grey .2 brown velvet .3 cream .4 charcoal), 1281 cloth (.0 navy starry .1 red .2 tan leather .3 sky blue .4 white), 1282 skin (.0 frog green .1 tortoise green .2 pink .3 orange horn .4 pale belly), 1283 metal (.0 brass .1 gold .2 iron), 1284 eyes (.0 glossy black .1 white .2 lid line), 1285 golem stone (.0 stone .1 moss .2 rune light), 1286 shell (.0 olive plates), 1287 glass and pearl (.0 cyan lens .1 pearl .2 egg), 1288 wood (.0 cane .1 dark)>*/
  if (id >= 1270 && id <= 1299) {   // ---- (v479 TP) Pocket Town's flora and folk
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float sd = uWear * 13.0, hm = 0.5 + 0.5 * dot(n, uUP), occ = clamp(ao, 0.0, 1.0), ndv0 = max(0.0, dot(n, uV));
    float w1 = vn(L.xy * 2.3 + L.z * 1.7 + sd), w2 = vn(L.yz * 6.1 + L.x * 3.3 + sd * 0.7), w3 = vn(L.xz * 15.0 + L.y * 9.0 + sd);
    vec3 a = vec3(0.6), emi = vec3(0.0), shk = vec3(0.58, 0.56, 0.78); float bump = 0.0, gloss = 0.0, soft = 0.0, ink = 0.0, lightTint = 0.0, flatk = 0.0;
    if (id == 1270) {   // foliage: leaf clumps (ragged bands), dark gaps between clumps, light leaf flecks on the lit side
      vec3 g0 = vec3(0.31, 0.64, 0.32); if (sk == 1) g0 = vec3(0.34, 0.66, 0.33); if (sk == 2) g0 = vec3(0.5, 0.74, 0.36); if (sk == 3) g0 = vec3(0.33, 0.69, 0.33); if (sk == 4) g0 = vec3(0.38, 0.72, 0.3);
      vec2 cp = vec2(L.x + L.y * 0.5, L.z * 1.15 + L.y * 0.4) * 1.45 + sd, ci = floor(cp), cf = fract(cp), cc = vec2(0.0); float d1 = 8.0, d2 = 8.0;   // (leaf clumps: cells over the crown's face)
      for (int yy = -1; yy <= 1; yy++) { for (int xx = -1; xx <= 1; xx++) { vec2 g = vec2(float(xx), float(yy)), r = g + vec2(hs(ci + g), hs(ci + g + 5.3)) * 0.8 + 0.1 - cf; float dd = dot(r, r); if (dd < d1) { d2 = d1; d1 = dd; cc = r; } else if (dd < d2) { d2 = dd; } } }
      d1 = sqrt(d1); d2 = sqrt(d2); float rim = smoothstep(0.0, 0.3, d2 - d1), lit = dot(-cc, vec2(-0.72, 0.69));   // (rim 0 where two clumps meet: a soft shade, no line; lit: toward the clump's upper left)
      bump = lit * 0.5 * (1.0 - d1) - (1.0 - rim) * 0.12 + (w2 - 0.5) * 0.1;
      a = g0 * (0.93 + 0.12 * w2); a = mix(a, g0 * vec3(1.2, 1.14, 0.84), smoothstep(0.2, 0.5, lit) * smoothstep(0.75, 0.35, d1) * 0.5);
      a = mix(a, vec3(0.75, 0.92, 0.55), step(0.86, hs(floor(L.xz * 7.0 + L.y * 3.0) + sd)) * smoothstep(0.3, 0.6, lit) * 0.5);   // (leaf glints on the lit side)
      shk = vec3(0.55, 0.72, 0.66); soft = 0.3; lightTint = 0.1; }   // (the 2D's deep green shadow, not a grey one)
    if (id == 1271) {   // blossom: pink clouds of small flowers, white florets and a deeper pink in the hollows
      vec3 p0 = vec3(0.99, 0.75, 0.85); if (sk == 1) p0 = vec3(1.0, 0.44, 0.36); if (sk == 2) p0 = vec3(1.0, 0.61, 0.82); if (sk == 3) p0 = vec3(1.0, 0.89, 0.48); if (sk == 4) p0 = vec3(1.0, 0.98, 0.95); if (uKind > 0.5) p0 = vec3(0.73, 0.51, 0.96);
      vec2 cp = L.xz * 4.6 + vec2(L.y * 2.1, L.y) + sd; vec2 ci = floor(cp), cf = fract(cp) - 0.5; float fl = length(cf), an = atan(cf.y, cf.x), pet = 0.24 + 0.08 * cos(an * 5.0 + hs(ci) * 6.0);
      bump = (w1 - 0.5) * 0.5 + (w2 - 0.5) * 0.25; a = p0 * (0.93 + 0.12 * w2);
      if (sk == 0) { a = mix(a, vec3(1.0, 0.95, 0.97), step(0.6, hs(ci + 1.3)) * smoothstep(pet + 0.03, pet - 0.03, fl) * 0.85); a = mix(a, vec3(0.95, 0.69, 0.24), step(0.6, hs(ci + 1.3)) * smoothstep(0.08, 0.04, fl)); }
      soft = 0.45; lightTint = 0.08; }
    if (id == 1272) {   // pine: deep green needle tiers, needle strokes down the slope, a light top edge
      vec3 g0 = vec3(0.2, 0.5, 0.33); float nd = abs(fract(atan(L.y, L.x) * 6.0 + L.z * 0.6 + w1 * 0.5) - 0.5);
      bump = (w1 - 0.5) * 0.3 + (w2 - 0.5) * 0.2; a = g0 * (0.85 + 0.25 * w2); a *= 0.88 + 0.2 * smoothstep(0.1, 0.3, nd);
      ink = smoothstep(0.06, 0.0, nd) * 0.25; soft = 0.2; lightTint = 0.1; }
    if (id == 1273) {   // bark and stems: vertical grain, knots; cherry darker with lenticels; green stems smooth
      vec3 b0 = vec3(0.48, 0.32, 0.2); if (sk == 1) b0 = vec3(0.36, 0.23, 0.2); if (sk == 2) b0 = vec3(0.42, 0.28, 0.18); if (sk == 3) b0 = vec3(0.35, 0.6, 0.29); if (sk == 4) b0 = vec3(0.79, 0.66, 0.4);
      float gr = vn(vec2(atan(L.y, L.x + 1e-4) * 3.0 + L.x * 4.0, L.z * 1.2 + sd)) * 0.6 + vn(vec2(L.x * 18.0 + L.y * 18.0, L.z * 3.0)) * 0.4;
      a = b0 * (0.8 + 0.35 * gr); if (sk < 3) { ink = smoothstep(0.3, 0.2, gr) * 0.3; bump = (gr - 0.5) * 0.4; }
      if (sk == 1) a = mix(a, vec3(0.62, 0.48, 0.42), step(0.93, hs(floor(vec2(L.x * 6.0 + L.y * 6.0, L.z * 14.0)))) * 0.6);
      if (sk >= 3) { bump = (w2 - 0.5) * 0.15; lightTint = 0.12; } }
    if (id == 1274) {   // stone: speckled grey, chips, moss on the tops
      vec3 s0 = vec3(0.55, 0.57, 0.56); if (sk == 2) s0 = vec3(0.66, 0.64, 0.6);
      float sp = step(0.87, hs(floor(L.xy * 14.0 + L.z * 9.0) + sd)); a = s0 * (0.82 + 0.3 * w1) * (1.0 - 0.18 * sp) + vec3(0.08) * step(0.95, hs(floor(L.yz * 11.0) + sd + 3.0));
      bump = (w1 - 0.5) * 0.45 + (w3 - 0.5) * 0.2; ink = smoothstep(0.05, 0.0, abs(vn(L.xy * 1.6 + L.z * 2.2 + sd) - 0.5)) * 0.4;
      float moss = smoothstep(0.55, 0.85, dot(n, uUP) + (w2 - 0.5) * 0.6) * (sk == 1 ? 1.0 : 0.45); a = mix(a, vec3(0.44, 0.62, 0.32) * (0.85 + 0.3 * w3), moss); }
    if (id == 1275) {   // fruit: glossy skins
      vec3 f0 = vec3(0.91, 0.33, 0.3); if (sk == 1) f0 = vec3(1.0, 0.62, 0.2); if (sk == 2) f0 = vec3(1.0, 0.52, 0.2); if (sk == 3) f0 = vec3(0.94, 0.5, 0.16); if (sk == 4) f0 = vec3(0.98, 0.84, 0.3);
      a = f0 * (0.92 + 0.12 * w2); if (sk == 3) a *= 0.86 + 0.18 * smoothstep(0.0, 0.5, abs(sin(atan(L.y, L.x) * 5.0)));
      if (sk == 2) a *= 0.9 + 0.15 * step(0.5, fract(L.z * 6.0));
      gloss = sk == 2 ? 0.3 : 1.0; lightTint = 0.05; }
    if (id == 1276) {   // reeds: green blades; cattails velvet brown
      if (sk == 0) { a = vec3(0.42, 0.68, 0.33) * (0.88 + 0.2 * w2); lightTint = 0.12; }
      if (sk == 1) { a = vec3(0.48, 0.29, 0.17) * (0.85 + 0.25 * w3); soft = 0.4; } }
    if (id == 1280) {   // fur and feathers: soft strokes running down the body (v479 TP r3); .0 the owl's lavender in rows of scalloped feathers
      vec3 f0 = vec3(0.71, 0.64, 0.92); if (sk == 1) f0 = vec3(0.64, 0.63, 0.7); if (sk == 2) f0 = vec3(0.52, 0.39, 0.29); if (sk == 3) f0 = vec3(0.97, 0.95, 0.9); if (sk == 4) f0 = vec3(0.2, 0.18, 0.23);
      // (r4) fur in clumps of strands that survive at town size: a clump field, strands across it (thin dark gaps, a light along each), short tips down the fall
      float an = atan(L.y, L.x + 1e-4), cl = vn(vec2(an * 8.0 + L.z * 1.1, L.z * 2.2) + sd), sx = an * 24.0 + cl * 2.4 + L.z * 0.3, hl = abs(fract(sx) - 0.5) * 2.0;
      float tip = fract(L.z * 2.0 + cl * 1.4 + floor(sx) * 0.37), strand = smoothstep(0.62, 0.98, hl) * smoothstep(0.0, 0.3, tip);
      a = f0 * (0.9 + 0.16 * cl) * (1.0 - 0.2 * strand) + f0 * 0.1 * (1.0 - hl) * smoothstep(0.5, 1.0, tip); bump = (cl - 0.5) * 0.35 - strand * 0.14; soft = 0.42; lightTint = 0.06;
      if (sk == 0) {   // (r4) the owl: rows of overlapping, downward scalloped feathers (the upper row over the lower), each convex with a light rim and a fine edge, a shadow under the row above
        vec2 q = vec2(an * 2.25, L.z * 1.55); float r0 = floor(q.y), hit = 0.0, dF = 2.0, dyF = 0.0, sh = 0.0;
        for (int kk = 0; kk < 2; kk++) { float j = r0 + 1.0 - float(kk), off = mod(j, 2.0) * 0.5, ci = floor(q.x - off + 0.5) + off; vec2 dd = (q - vec2(ci, j - 0.08)) / vec2(0.64, 0.8); float d = length(dd);
          if (hit < 0.5) { if (d < 1.0) { hit = 1.0; dF = d; dyF = dd.y; } else sh = max(sh, 1.0 - smoothstep(1.0, 1.28, d)); } }
        if (hit > 0.5) { float rimL = smoothstep(0.66, 0.9, dF) * step(dyF, 0.1), edge = smoothstep(0.9, 0.98, dF) * step(dyF, 0.2);
          a = f0 * (0.9 + 0.1 * cl) * (1.0 - 0.22 * sh) + f0 * 0.22 * rimL * (1.0 - edge) + vec3(0.06, 0.05, 0.08) * rimL; bump = (1.0 - dF) * 0.3 - sh * 0.35 - edge * 0.1; ink += edge * 0.32; } } }
    if (id == 1281) {   // cloth with folds: the navy shawl dotted with gold, the red vest, tan leather, the sky-blue bandana, white
      vec3 c0 = vec3(0.18, 0.15, 0.36); if (sk == 1) c0 = vec3(0.85, 0.28, 0.23); if (sk == 2) c0 = vec3(0.66, 0.5, 0.37); if (sk == 3) c0 = vec3(0.31, 0.66, 0.94); if (sk == 4) c0 = vec3(0.96, 0.95, 0.92);
      float an = atan(L.y, L.x + 1e-4), fold = 0.5 + 0.5 * sin(an * 10.0 + w1 * 2.5 + L.z * 0.6), wv = 0.5 + 0.5 * sin(L.x * 40.0) * sin(L.z * 40.0 + L.y * 30.0);
      a = c0 * (0.9 + 0.08 * wv) * (0.86 + 0.2 * fold); bump = (fold - 0.5) * 0.5;
      if (sk == 0) { vec2 sc = vec2(an * 2.6, L.z * 2.8) + sd, sf = fract(sc) - 0.5; float dt = step(0.3, hs(floor(sc))) * smoothstep(0.15, 0.09, length(sf)); a = mix(a, vec3(0.98, 0.82, 0.38), dt); emi += vec3(0.25, 0.2, 0.06) * dt; }
      if (sk == 2) ink += smoothstep(0.03, 0.0, abs(fract(L.z * 1.4 + 0.2) - 0.5) - 0.46) * 0.25;
      soft = 0.4; }
    if (id == 1282) {   // skin: smooth, a wet sheen (frog), spots
      vec3 k0 = vec3(0.45, 0.76, 0.43); if (sk == 1) k0 = vec3(0.7, 0.8, 0.5); if (sk == 2) k0 = vec3(1.0, 0.63, 0.74); if (sk == 3) k0 = vec3(1.0, 0.7, 0.28); if (sk == 4) k0 = vec3(0.93, 0.98, 0.82);
      a = k0 * (0.93 + 0.1 * w2); if (sk == 0) a = mix(a, vec3(0.22, 0.48, 0.25), step(0.84, hs(floor(L.xy * 3.0 + L.z * 2.0 + sd))) * smoothstep(0.42, 0.2, length(fract(L.xy * 3.0 + L.z * 2.0 + sd) - 0.5)) * 0.6);
      gloss = sk == 0 ? 1.2 : sk == 3 ? 0.6 : sk == 4 ? 0.5 : 0.25; soft = 0.3; if (sk == 1) { bump = (w3 - 0.5) * 0.3; ink += smoothstep(0.04, 0.0, abs(vn(L.xz * 4.0 + sd) - 0.5)) * 0.18; } }
    if (id == 1283) {   // metal: brass and gold with a hard glint, iron
      vec3 m0 = vec3(0.82, 0.64, 0.29); if (sk == 1) m0 = vec3(0.95, 0.76, 0.3); if (sk == 2) m0 = vec3(0.3, 0.29, 0.33);
      a = m0 * (0.85 + 0.3 * smoothstep(0.2, 0.9, dot(reflect(-uV, n), uUP) * 0.5 + 0.5)); gloss = 1.5; }
    if (id == 1284) {   // eyes (r3): .0 a Cocopets eye seen along the mesh's +y: white, an iris in the character's colour (uKind 1 amber, 2 brown, 3 blue, 4 green) with fibres, a dark limbal ring and a light lower half, a black pupil, two window catchlights, wet; .1 white; .2 the lash line
      if (sk == 0) { vec3 d = normalize(NL), fw = normalize(vec3(0.0, 1.0, 0.1)); float c = clamp(dot(d, fw), -1.0, 1.0), r = acos(c), IR = 0.66, PR = 0.3;
        vec3 ic = vec3(0.3, 0.26, 0.4); if (uKind > 0.5) ic = vec3(0.91, 0.6, 0.2); if (uKind > 1.5) ic = vec3(0.45, 0.29, 0.17); if (uKind > 2.5) ic = vec3(0.2, 0.5, 0.86); if (uKind > 3.5) ic = vec3(0.27, 0.48, 0.2);
        vec3 ax = normalize(cross(fw, vec3(0.0, 0.0, 1.0))), ay = cross(ax, fw); float qx = dot(d, ax), qy = dot(d, ay), an = atan(qy, qx);
        float iris = 1.0 - smoothstep(IR - 0.03, IR + 0.015, r), pup = 1.0 - smoothstep(PR - 0.03, PR + 0.015, r), fib = 0.84 + 0.16 * sin(an * 23.0 + vn(vec2(an * 4.0, r * 9.0)) * 4.0);
        vec3 irc = mix(ic * 0.5, min(ic * 1.35 + 0.08, vec3(1.0)), smoothstep(0.25, -0.5, qy)) * fib; irc = mix(irc, ic * 0.28, smoothstep(IR - 0.16, IR - 0.01, r));
        a = mix(vec3(0.97, 0.97, 1.0), irc, iris); a = mix(a, vec3(0.05, 0.04, 0.07), pup);
        float c1 = dot(d, normalize(vec3(-0.36, 0.84, 0.4))), c2 = dot(d, normalize(vec3(0.3, 0.92, -0.22)));
        emi += vec3(1.0) * (smoothstep(0.972, 0.982, c1) + 0.85 * smoothstep(0.993, 0.996, c2)); gloss = 1.6; flatk = 0.8; occ = 1.0; }
      if (sk == 1) { a = vec3(0.98, 0.98, 1.0); flatk = 1.0; }
      if (sk == 2) { a = vec3(0.17, 0.14, 0.2); flatk = 1.0; } }
    if (id == 1285) {   // golem: dressed stone blocks with chisel marks, moss, runes of light; .3 the shield's dark violet enamel, .4 its pale violet tower
      vec3 s0 = vec3(0.47, 0.43, 0.53); if (sk == 1) s0 = vec3(0.37, 0.6, 0.33);
      a = s0 * (0.82 + 0.3 * w1) * (0.92 + 0.12 * w3); bump = (w1 - 0.5) * 0.4; ink = smoothstep(0.05, 0.0, abs(vn(L.xz * 2.0 + sd) - 0.5)) * 0.3;
      if (sk == 0) { float ch = smoothstep(0.035, 0.0, abs(fract(L.z * 1.7 + L.x * 0.4 + w2 * 0.3) - 0.5) - 0.47); ink += ch * 0.22; bump -= ch * 0.2; }
      if (sk == 1) { bump = (w3 - 0.5) * 0.6; soft = 0.5; ink = 0.0; }
      if (sk == 2) { a = vec3(0.35, 0.95, 0.95); emi = vec3(0.35, 1.0, 0.95) * (0.45 + 0.55 * uGlow); flatk = 1.0; ink = 0.0; }
      if (sk == 3) { a = vec3(0.3, 0.22, 0.44) * (0.9 + 0.12 * w2); gloss = 0.6; ink = 0.0; bump = 0.0; }
      if (sk == 4) { a = vec3(0.76, 0.56, 0.98); emi += vec3(0.2, 0.12, 0.3) * (0.5 + 0.5 * uGlow); gloss = 0.4; ink = 0.0; bump = 0.0; } }
    if (id == 1286) {   // a tortoise shell: big olive keratin plates with growth rings, a pale rim to each, dark seams, a soft sheen
      vec2 hp = L.xy * 0.62 + vec2(L.z * 0.22, -L.z * 0.14); vec2 r = vec2(1.0, 1.732), h2 = r * 0.5; vec2 aa = mod(hp, r) - h2, bb = mod(hp - h2, r) - h2; vec2 gv = dot(aa, aa) < dot(bb, bb) ? aa : bb;
      float hx = max(abs(gv.x) * 0.866 + abs(gv.y) * 0.5, abs(gv.y)), seam = smoothstep(0.42, 0.48, hx), ring = 0.5 + 0.5 * sin(hx * 40.0);
      a = mix(vec3(0.68, 0.77, 0.45), vec3(0.47, 0.58, 0.3), smoothstep(0.05, 0.42, hx)) * (0.9 + 0.12 * w2) * (0.93 + 0.07 * ring); a = mix(a, vec3(0.8, 0.86, 0.56), smoothstep(0.36, 0.41, hx) * (1.0 - seam) * 0.6);
      a = mix(a, vec3(0.25, 0.32, 0.16), seam * 0.85); bump = -seam * 0.4 + (0.3 - hx) * 0.4; gloss = 0.45; lightTint = 0.08; }
    if (id == 1287) {   // glass and pearl
      if (sk == 0) { a = vec3(0.45, 0.88, 0.95); gloss = 2.0; emi += vec3(0.2, 0.5, 0.55) * pow(ndv0, 3.0) * 0.5; }
      if (sk == 1) { a = mix(vec3(0.95, 0.93, 1.0), vec3(0.85, 0.8, 0.95), 1.0 - ndv0); gloss = 1.6; }
      if (sk == 2) { a = mix(vec3(1.0, 0.98, 0.99), vec3(0.96, 0.63, 0.78), smoothstep(-0.2, 0.6, 1.0 - hm)); gloss = 0.7; } }
    if (id == 1288) {   // wood
      vec3 d0 = sk == 1 ? vec3(0.36, 0.25, 0.16) : vec3(0.54, 0.42, 0.24); float gr = vn(vec2(L.x * 3.0, L.y * 3.0 + L.z * 26.0)); a = d0 * (0.82 + 0.3 * gr); }
    // ---- the cel light: three soft bands round the key, a sky/ground tint, a rim, specks of ink in the hollows
    float x = dot(n, uLK) * 0.8 + (hm - 0.5) * 0.3 + bump * 0.6 - (1.0 - occ) * 0.35;
    float sw = 0.04 + soft * 0.12, b = 0.5 * smoothstep(-0.02 - sw, -0.02 + sw, x) + 0.5 * smoothstep(0.46 - sw, 0.46 + sw, x);
    vec3 shc = a * shk, lic = a * vec3(1.13, 1.1, 1.0) + vec3(0.07, 0.06, 0.02) + vec3(lightTint) * vec3(1.0, 0.95, 0.6) * 0.5;
    vec3 col = b < 0.5 ? mix(shc, a, b * 2.0) : mix(a, lic, b * 2.0 - 1.0);
    col *= (0.88 + 0.16 * hm) * uAmb; col = mix(col, a * (0.96 + 0.08 * hm) * uAmb, flatk);   // (flatk: eyes and runes lit flat, as drawn)
    col += mix(vec3(0.0, 0.01, 0.04), vec3(0.03, 0.03, 0.0), hm) * 0.5;
    if (gloss > 0.0) { vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)); col += vec3(1.0, 0.99, 0.95) * (smoothstep(0.978 - gloss * 0.004, 0.986 - gloss * 0.004, nh) * 0.5 + pow(nh, 40.0) * 0.1) * min(gloss, 1.0); }
    col += smoothstep(0.62, 0.74, 1.0 - ndv0) * max(0.0, dot(n, uLR) + 0.3) * uRim * (id >= 1280 ? 0.42 : 0.2);   // (r4: the townsfolk's rim stronger, so they stand off the grass)
    col *= 1.0 - (1.0 - occ) * 0.25; col = mix(col, vec3(0.17, 0.14, 0.2), clamp(ink, 0.0, 0.8));
    col += emi;
    gl_FragColor = vec4(clamp(col, 0.0, 1.0) * uAlpha, uAlpha); return; }
  /*</TP-MAT>*/
  /*<XP-CATH-MAT ids 1530..1549 (v484 XP: 20zzk2-cath-trials-gl.js, CATH_TRIALS_GL: Rift 12's puzzle pieces (the coffin, its model city, the districts beyond the windows, the walked city's buildings, the orrery's plinths and sockets, the funeral's biers, eyes, pearl, receivers) and THE SIX DEAD WORLDS (also inside Ulthess's abdomen and Orryg's cavity)). A standalone block (it always returns), separate ifs inside. Its passes carry the land's key light in uAmb and its rim in uRim. Patterns from the part's own coordinates (L); vA.y an edge value (a facet's rim, a leaf's across), vA.z occlusion or a leaf's length. uGlow a part's light (a lit joint, a window, a world working 1 / overloading 2), uFx 0..1 quiet stone (the colour and the light drain out), uGlow2 a flash.
     1530 bone porcelain: .0 glazed ivory, kintsugi gold in its cracks, a gold line on its edges; .1 engraved gold filigree; .2 a lit window (emissive amber); .3 mint glass (emissive); .4 coral cloth / blossom
     1531 dark stone: .0 polished black stone, gold veins, stars far under its surface, gold on its edges; .1 a plum slab (inlaid gold grid); .2 bone street paving (uGlow: its joint lit mint); .3 the void (unlit: black with small stars); .4 black lacquer
     1532 gold: .0 tarnished, worn bright at its edges; .1 bright, lit by uGlow; .2 dark brass
     1533 the districts' roofs: .0 mint-white glaze, .1 violet slate, .2 coral blossom, .3 ivory ribbed with gold, .4 dark wood
     1535 Cinder: .0 its cracked ember shell (basalt plates, the open seam and the cracks between plates lit by uGlow), .1 burnt roots (their tips glowing)
     1536 Tide: .0 the ocean (moving swell, foam; warm light entering with uGlow), .1 the bowl's porcelain, .2 vapour (emissive)
     1537 Prism: .0 crystal facets (frosted bright edges), .1 its white beam (emissive)
     1538 Seed: .0 the pale core (green-gold continents), .1 a leaf (vA.y across, vA.z along: midrib, veins, light through it), .2 its gold cradle
     1539 Maw: .0 the bone ring, .1 a tooth, .2 the throat (a red plume with uGlow)
     1540 Crown: .0 old dented gold, .1 its interior heating (uGlow)
     1541 the funeral: .0 mint silk, .1 a closed eyelid (plum skin), .2 the black pearl, .3 a lit doorway (emissive), .4 gold lashes>*/
  if (id >= 1530 && id <= 1549) {
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0), frs0 = pow(1.0 - ndv0, 2.0);
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 23.0 + L.y * 11.0 + sd);
    vec3 MI = vec3(0.61, 0.94, 0.87), GO = vec3(0.92, 0.76, 0.44), IV = mix(vec3(0.8, 0.77, 0.66), vec3(0.94, 0.91, 0.81), w1), hq0 = normalize(uLK + uV);
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.5, cvv = 0.0, cc = 0.0, mt = 0.0, occ = clamp(ao, 0.0, 1.0) * 0.4 + 0.6, eg = clamp(edge, 0.0, 1.0);
    vec2 kc = lbC(L.xy * 1.9 + L.z * vec2(1.3, -1.1) + sd); float crack = (1.0 - smoothstep(0.0, 0.05, kc.y - kc.x)) * step(0.3, w1), trim = smoothstep(0.7, 0.82, eg);
    if (id == 1531 && sk == 3) { vec2 g1 = L.xy * 5.0 + L.z * 3.0, c1 = floor(g1); float a1 = hs(c1 + 7.1); vec2 d1 = fract(g1) - 0.5 - (vec2(hs(c1 + 1.3), hs(c1 + 4.7)) - 0.5) * 0.6;
      float s1 = step(0.7, a1) * exp(-dot(d1, d1) / 0.006) * (0.7 + 0.3 * sin(tt * (0.8 + a1 * 2.0) + a1 * 40.0));
      vec3 c = vec3(0.012, 0.008, 0.022) + mix(vec3(1.0, 0.92, 0.78), MI, a1) * s1 * 0.9 * (1.0 - dead * 0.8) + vec3(0.2, 0.12, 0.35) * vn(L.xy * 0.8 + sd) * 0.08;
      gl_FragColor = vec4(c * uAlpha, uAlpha); return; }
    if ((id == 1537 && sk == 1) || (id == 1541 && sk == 3)) { vec3 c = (id == 1537 ? vec3(1.5, 1.55, 1.6) * (0.35 + 0.8 * gl) : vec3(1.5, 1.28, 0.86) * (0.8 + 0.3 * gl)) * (1.0 - dead * 0.85);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 1530) {
      if (sk == 0) { a = IV * (0.94 + 0.08 * w3); a = mix(a, GO, crack * 0.9); a = mix(a, GO * 0.92, trim * 0.85); mt = max(crack, trim) * 0.9; rg = 0.27 + 0.1 * w2; cc = 0.9 * (1.0 - mt); thru = vec3(0.9, 0.7, 0.55) * 0.1; cvv += crack * 0.1; }
      if (sk == 1) { float sc = sin(L.x * 26.0 + sin(L.z * 18.0) * 1.6) * sin(L.z * 22.0 + L.y * 9.0); a = GO * (0.72 + 0.3 * w1) * (1.0 - 0.35 * smoothstep(0.2, 0.6, sc)); mt = 1.0; rg = 0.3 + 0.15 * w2; cvv += smoothstep(0.2, 0.6, sc) * 0.2; }
      if (sk == 2) { a = vec3(0.3, 0.2, 0.1); rg = 0.3; emi = vec3(1.0, 0.8, 0.46) * (0.9 + 0.5 * gl) * (0.75 + 0.25 * vn(L.xz * 9.0 + L.y * 5.0 + sd)); }
      if (sk == 3) { a = MI * 0.3; rg = 0.12; cc = 1.2; emi = MI * (0.45 + 0.9 * gl) * (0.6 + 0.4 * pow(ndv0, 1.5)); }
      if (sk == 4) { a = mix(vec3(0.8, 0.4, 0.4), vec3(0.96, 0.66, 0.62), w1 * 0.8); rg = 0.7; thru = vec3(0.9, 0.5, 0.48) * 0.25; cvv += (1.0 - w3) * 0.15; } }
    if (id == 1531) { trim = 0.0;   /* (stone carries no edge gilding: an extruded side's edge value is 1 all over; its gold bands are meshes) */
      if (sk == 0) { float v = 1.0 - smoothstep(0.0, 0.03, abs(vn(L.xy * 1.7 + L.z * 1.3 + sd) - 0.5)); a = vec3(0.1, 0.075, 0.145) * (0.8 + 0.5 * w1); a = mix(a, GO * 0.8, max(v * 0.55, trim * 0.9)); mt = max(v * 0.8, trim); rg = 0.12 + 0.1 * w2 + trim * 0.2; cc = 1.4 * (1.0 - trim);
        vec2 g1 = (L.xy + L.z * 0.7) * 7.0, d1 = fract(g1) - 0.5; emi += vec3(0.8, 0.9, 1.0) * step(0.93, hs(floor(g1))) * exp(-dot(d1, d1) / 0.02) * 0.5 * pow(ndv0, 2.0) * (1.0 - trim); }
      if (sk == 1) { float ln = 1.0 - smoothstep(0.0, 0.03, min(abs(fract(L.x * 0.5) - 0.5), abs(fract(L.y * 0.5) - 0.5))); a = vec3(0.13, 0.095, 0.18) * (0.85 + 0.3 * w1); a = mix(a, GO * 0.6, ln * 0.4); rg = 0.55; cc = 0.25; }
      if (sk == 2) { vec2 fc = lbC(L.xy * 1.5 + sd); a = vec3(0.86, 0.82, 0.7) * (0.9 + 0.12 * w3) * (1.0 - 0.25 * (1.0 - smoothstep(0.0, 0.06, fc.y - fc.x))); rg = 0.5; emi = vec3(1.0, 0.9, 0.7) * 0.06 + MI * gl * 0.5; }
      if (sk == 4) { a = vec3(0.05, 0.04, 0.07) * (0.8 + 0.4 * w1); a = mix(a, GO * 0.8, trim * 0.8); mt = trim; rg = 0.2; cc = 1.2 * (1.0 - trim); } }
    if (id == 1532 || (id == 1538 && sk == 2) || (id == 1541 && sk == 4)) { a = mix(vec3(0.5, 0.4, 0.22), vec3(0.8, 0.65, 0.37), w1 * 0.6 + 0.2); a = mix(a, vec3(0.3, 0.32, 0.24), smoothstep(0.6, 0.9, w2) * 0.3); a = mix(a, vec3(1.0, 0.9, 0.62), eg * 0.45); mt = 1.0; rg = 0.36 + 0.14 * w2 - eg * 0.1;
      if (id == 1532 && sk == 1) { a = GO; rg = 0.25; emi = vec3(1.0, 0.85, 0.5) * gl * 0.8; }
      if (id == 1532 && sk == 2) { a = vec3(0.3, 0.24, 0.14) * (0.8 + 0.3 * w1); rg = 0.45; } }
    if (id == 1533) {
      if (sk == 0) { a = mix(vec3(0.7, 0.9, 0.84), vec3(0.92, 0.98, 0.95), w1); rg = 0.3; cc = 0.8; thru = MI * 0.12; }
      if (sk == 1) { a = mix(vec3(0.3, 0.22, 0.42), vec3(0.46, 0.36, 0.6), w1) * (1.0 - 0.2 * smoothstep(0.35, 0.5, abs(fract(L.z * 6.0) - 0.5))); rg = 0.45; cc = 0.3; }
      if (sk == 2) { float bl = vn(L.xy * 9.0 + L.z * 7.0 + sd); a = mix(vec3(0.84, 0.43, 0.44), vec3(0.98, 0.72, 0.68), bl); rg = 0.75; thru = vec3(0.95, 0.55, 0.5) * 0.3; cvv += (1.0 - vn(L.xy * 14.0 + L.z * 11.0)) * 0.25; }
      if (sk == 3) { a = mix(vec3(0.85, 0.78, 0.6), vec3(0.96, 0.92, 0.78), w1); a = mix(a, GO, step(0.86, fract(atan(L.y, L.x) * 1.9099)) * 0.7); rg = 0.32; cc = 0.7; }
      if (sk == 4) { a = vec3(0.2, 0.14, 0.13) * (0.8 + 0.4 * w3); rg = 0.8; } }
    if (id == 1535) {
      if (sk == 0) { vec2 pc = lbC(L.xy * 2.6 + L.z * vec2(1.9, -1.4) + 3.0); float pl = smoothstep(0.0, 0.09, pc.y - pc.x), seam = 1.0 - smoothstep(0.02, 0.13, abs(L.z - 0.12 * sin(L.x * 5.0 + sd) - 0.1 * sin(L.y * 7.0)));
        a = mix(vec3(0.09, 0.06, 0.07), vec3(0.2, 0.15, 0.15), w1) * (0.6 + 0.4 * pl); rg = 0.75; cvv += (1.0 - pl) * 0.3;
        emi = vec3(1.0, 0.38, 0.12) * (seam * (0.5 + 1.4 * gl) + (1.0 - pl) * (0.08 + 0.5 * gl)) * (0.8 + 0.2 * sin(tt * 3.0 + L.x * 6.0)) + vec3(1.0, 0.8, 0.4) * seam * seam * gl * 0.6; }
      if (sk == 1) { a = vec3(0.16, 0.1, 0.08) * (0.7 + 0.5 * w3); rg = 0.85; emi = vec3(1.0, 0.4, 0.12) * gl * 0.5 * smoothstep(0.5, 1.0, eg); } }
    if (id == 1536) {
      if (sk == 0) { float wv = sin(L.x * 9.0 + tt * 1.4 + sin(L.y * 6.0 + tt) * 1.2) * 0.5 + 0.5, foam = smoothstep(0.62, 0.9, wv * (0.5 + 0.6 * vn(L.xy * 6.0 + tt * 0.3)));
        a = mix(vec3(0.03, 0.22, 0.24), vec3(0.1, 0.5, 0.48), wv * 0.6 + 0.2 * w1); a = mix(a, vec3(0.9, 1.0, 0.97), foam * 0.8); rg = 0.08 + 0.3 * foam; cc = 1.5; emi = MI * 0.08 + vec3(1.0, 0.6, 0.3) * gl * 0.25 * (1.0 - smoothstep(0.0, 0.9, length(L.xy))); }
      if (sk == 1) { a = IV * (0.94 + 0.08 * w3); a = mix(a, GO, max(crack, trim) * 0.9); mt = max(crack, trim) * 0.9; rg = 0.28; cc = 0.9 * (1.0 - mt); }
      if (sk == 2) { a = vec3(0.8, 0.9, 0.95); rg = 1.0; emi = vec3(0.8, 0.92, 1.0) * (0.25 + 0.6 * gl) * (0.5 + 0.5 * ndv0); } }
    if (id == 1537) { a = mix(vec3(0.6, 0.72, 0.86), vec3(0.92, 0.97, 1.0), w1 * 0.5 + 0.5 * frs0) + 0.1 * vec3(sin(ndv0 * 9.0), sin(ndv0 * 9.0 + 2.1), sin(ndv0 * 9.0 + 4.2));
      rg = 0.06; cc = 1.8; thru = vec3(0.6, 0.75, 0.9) * 0.3; emi = vec3(0.75, 0.9, 1.0) * (0.08 + 0.5 * gl) * pow(ndv0, 3.0) + vec3(1.0) * eg * eg * 0.22 * (0.5 + gl); }
    if (id == 1538) {
      if (sk == 0) { float ct = smoothstep(0.5, 0.62, vn(L.xy * 2.2 + L.z * 1.7 + 5.0)); a = mix(vec3(0.86, 0.84, 0.7), vec3(0.97, 0.96, 0.88), w1); a = mix(a, vec3(0.45, 0.66, 0.42), ct * 0.5); a = mix(a, GO, crack * 0.6); rg = 0.3; cc = 0.9; thru = vec3(0.7, 0.9, 0.6) * 0.15; emi = vec3(0.8, 1.0, 0.7) * gl * 0.25 * frs0; }
      if (sk == 1) { float al = clamp(ao, 0.0, 1.0), rib = 1.0 - smoothstep(0.0, 0.06, abs(eg - 0.5)), vv = (1.0 - smoothstep(0.0, 0.07, abs(fract(al * 7.0 + abs(eg - 0.5) * 3.0) - 0.5))) * 0.3;
        a = mix(vec3(0.2, 0.47, 0.23), vec3(0.5, 0.8, 0.42), al) * (0.85 + 0.3 * w3); a = mix(a, vec3(0.75, 0.9, 0.6), max(rib * 0.6, vv)); rg = 0.5; cc = 0.4; occ = 0.95; thru = vec3(0.5, 0.85, 0.35) * 0.5; emi = vec3(0.6, 1.0, 0.5) * gl * 0.12; } }
    if (id == 1539) {
      if (sk == 0) { a = IV * (1.0 - 0.2 * smoothstep(0.6, 0.9, w3)); a = mix(a, GO, crack * 0.85); mt = crack * 0.9; rg = 0.45; cc = 0.4 * (1.0 - mt); }
      if (sk == 1) { a = vec3(0.95, 0.93, 0.86); rg = 0.25; cc = 1.0; thru = vec3(0.9, 0.6, 0.5) * 0.15; emi = vec3(1.0, 0.35, 0.2) * gl * 0.25 * (1.0 - eg); }
      if (sk == 2) { a = vec3(0.05, 0.02, 0.03); rg = 0.7; emi = vec3(1.0, 0.3, 0.15) * (0.15 + 0.9 * gl) * pow(ndv0, 1.3) * (0.7 + 0.3 * vn(L.xy * 5.0 + tt)); } }
    if (id == 1540) { a = mix(vec3(0.5, 0.4, 0.22), vec3(0.8, 0.65, 0.37), w1 * 0.6 + 0.2); a = mix(a, vec3(1.0, 0.9, 0.62), eg * 0.4); mt = 1.0; rg = 0.38 + 0.14 * w2; cvv += smoothstep(0.55, 0.85, w2) * 0.3; emi = vec3(1.0, 0.75, 0.35) * gl * 0.22 * frs0;
      if (sk == 1) { a = vec3(0.3, 0.18, 0.08); mt = 0.0; rg = 0.6; emi = vec3(1.0, 0.72, 0.3) * (0.2 + 1.2 * gl) * (0.7 + 0.3 * vn(L.xy * 4.0 + tt * 0.8)); } }
    if (id == 1541) {
      if (sk == 0) { a = mix(vec3(0.55, 0.8, 0.74), vec3(0.8, 0.96, 0.9), w1) * (1.0 - 0.25 * smoothstep(0.3, 0.5, abs(fract(L.x * 3.0 + w1 * 0.4) - 0.5))); rg = 0.4; cc = 0.3; thru = MI * 0.2; }
      if (sk == 1) { a = vec3(0.17, 0.12, 0.21) * (0.8 + 0.4 * w1) * (1.0 - 0.15 * smoothstep(0.4, 0.5, abs(fract(L.z * 14.0 + w2) - 0.5))); rg = 0.55; cc = 0.25; }
      if (sk == 2) { a = vec3(0.03, 0.025, 0.05); rg = 0.06; cc = 2.0; emi = vec3(0.35, 0.3, 0.6) * frs0 * 0.35 + 0.05 * (vec3(sin(ndv0 * 7.0), sin(ndv0 * 7.0 + 2.0), sin(ndv0 * 7.0 + 4.0)) + 1.0) * frs0; } }
    if (uSpill > 0.01) { a *= uSpill; thru *= uSpill; }
    float oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { occ *= occAO(vW, n); oSH = occSH(vW, uLK); }
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0) * oSH, wrap = max(0.0, (ndl0 + 0.45) / 1.45) * mix(0.6, 1.0, oSH);
    vec3 key = uAmb, ambC = mix(uAmb * 0.18 + vec3(0.05, 0.04, 0.07), uRim * 0.14 + uAmb * 0.26 + vec3(0.04, 0.04, 0.06), 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    float nh = max(0.0, dot(n, hq0)), pw2 = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw2) * (pw2 + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr2 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr2, uUP);
    vec3 envC = ru > 0.0 ? mix(uAmb * 0.42, uRim * 0.42 + uAmb * 0.22, smoothstep(0.0, 0.6, ru)) : mix(uAmb * 0.36, uAmb * 0.16 + vec3(0.03, 0.03, 0.06), smoothstep(0.0, -0.4, ru));
    envC += uAmb * 1.2 * smoothstep(0.86, 0.97, dot(rr2, uLS)) / (1.0 + rg * 5.0);
    vec3 Fr = mix(mix(vec3(0.04), a, mt), vec3(1.0), frs * (1.0 - rg * 0.6));
    vec3 col = a * (1.0 - mt * 0.82) * (mix(ndl, wrap, 0.5) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (Fr * (0.35 + 0.65 * mt) + 0.65 * (1.0 - mt) * Fr);
    if (cc > 0.0) col += cc * (pow(nh, 220.0) * 3.0 * ndl + 0.3 * frs * envC) * occ;
    col += thru * (0.6 + 0.4 * max(0.0, -ndl0)) * uAmb;
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.55 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.4);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.78, 0.76, 0.8), dead * 0.85); }
    col += emi * (1.0 - dead * 0.92) + vec3(1.0, 0.98, 0.95) * clamp(uGlow2, 0.0, 1.0) * (0.3 + 0.5 * pow(1.0 - ndv0, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</XP-CATH-MAT>*/
  /*<ZP-CATH-MAT ids 1640..1659 (v486 ZP: 20zzk3c-cath-sculpt.js, CATH_SCULPT: the fifteen abstract breakable sculptures of Rift 12's three elemental dungeons, baked into idle frames once a stage). A standalone block (it always returns), separate ifs inside. uSpill the element: 1 Light, 2 Dark, 3 Thunder. uGlow the part's inner light 0..2, uGlow2 a flash, uKind a per-part seed (a prism's hue, a void's stars), uTime the frame's phase in s (crawling arcs, twinkling stars, shimmering glass). Lit as the brood (XM-CATH-MAT): the land's key in uAmb, its rim in uRim, the pass's occluder spheres. 1640 stone: .0 polished (Light: white marble, faint rose-grey veins, a little light through it; Dark: obsidian glass, flow bands, a violet sheen at grazing angles; Thunder: storm slate in thin strata, honed), .1 the same split by a net of seams (Light rose-gold kintsugi, Dark violet void cracks, Thunder electric gold arcs crawling with uTime), .2 a cut face (honed, paler; its rim vA.y lit with the element's light by uGlow), .3 (v487 ZP) nacre (white / black / storm pearl under an iridescent film); 1641 metal: .0 rose gold, .1 violet silver, .2 copper (verdigris in the hollows), .3 brass (brushed), .4 bright gold wire (a little light of its own); 1642 glass (its own alpha, premultiplied): .0 prism glass splitting light into spectra, .1 black glass (its edges lit violet), .2 storm crystal (smoky gold, charged inside by uGlow); 1643 light (unlit): .0 a core (the element's light, a white-hot heart facing the eye), .1 a void full of stars (two layers deep, a faint nebula, the stars twinkling), .2 an arc's hot line>*/
  if (id >= 1640 && id <= 1659) {
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, gl = clamp(uGlow, 0.0, 3.0), frs0 = pow(1.0 - ndv0, 2.0), eg = clamp(edge, 0.0, 1.0), sd = uKind * 7.31;
    float e1 = step(0.5, uSpill) * step(uSpill, 1.5), e2 = step(1.5, uSpill) * step(uSpill, 2.5), e3 = step(2.5, uSpill);
#define ZPEL(l, d, t) ((l) * e1 + (d) * e2 + (t) * e3)
    vec3 LC = ZPEL(vec3(1.0, 0.6, 0.82), vec3(0.6, 0.46, 1.0), vec3(1.0, 0.84, 0.3)), HOT = ZPEL(vec3(1.95, 1.55, 1.75), vec3(1.4, 1.22, 2.0), vec3(2.0, 1.92, 1.25)), hq0 = normalize(uLK + uV);
    if (id == 1643) { vec3 c = vec3(0.0);
      if (sk == 0) { float fl = 0.9 + 0.12 * vn(L.xy * 6.0 + vec2(tt * 1.3, -tt)); c = mix(LC * 1.05, HOT, pow(ndv0, 1.4)) * (0.5 + 0.62 * gl) * fl; }
      if (sk == 1) { float s = 0.0;
        for (int k = 0; k < 2; k++) { float fk = float(k); vec3 q = (L - uV * (0.12 + 0.3 * fk)) * (8.0 + 7.0 * fk) + sd; vec3 ci = floor(q), f = fract(q) - 0.5; float h = hs(ci.xy + ci.z * 7.31 + fk * 13.0);
          vec3 o = vec3(hs(ci.xy + 1.3), hs(ci.yz + 2.7), hs(ci.xz + 4.1)) - 0.5; float d = length(f - o * 0.6);
          s += smoothstep(0.13 - 0.04 * fk, 0.0, d) * step(0.78, h) * (0.55 + 0.45 * sin(tt * 2.6 + h * 40.0)) * (1.0 - 0.35 * fk); }
        float neb = vn(L.xy * 1.7 + L.z * 1.3 + sd) * vn(L.yz * 2.9 - L.x + sd * 0.5);
        c = ZPEL(vec3(0.03, 0.012, 0.03), vec3(0.008, 0.004, 0.02), vec3(0.01, 0.012, 0.025)) + LC * (0.06 + neb * 0.5) + mix(LC, vec3(1.0), 0.65) * s * 1.6 + LC * frs0 * 0.45 * (0.6 + 0.4 * gl); }
      if (sk == 2) { float fl = 0.75 + 0.35 * vn(vec2(L.x * 9.0 + L.y * 7.0 + L.z * 5.0, tt * 9.0)); c = mix(LC * 1.2, HOT, 0.6 + 0.4 * eg) * (0.55 + 0.5 * gl) * fl; }
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    float oSH = 1.0, occ = clamp(ao, 0.0, 1.0) * 0.4 + 0.6; if (uNOcc > 0.5 && uLow < 0.5) { occ *= occAO(vW, n); oSH = occSH(vW, uLK); }
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0) * oSH, nh = max(0.0, dot(n, hq0));
    if (id == 1642) { float spec = pow(nh, 90.0) * ndl, spc2 = pow(nh, 18.0) * ndl, fe = smoothstep(0.7, 1.0, eg), a = 0.5; vec3 c = vec3(0.0);
      if (sk == 0) { float hue = fract(dot(n, vec3(0.7, 0.45, 0.6)) * 1.6 + L.z * 0.8 + uKind * 0.37 + tt * 0.04);
        vec3 rb = 0.5 + 0.5 * cos(6.2832 * (hue + vec3(0.0, 0.33, 0.67)));
        float cs = pow(abs(sin((L.x * 3.1 + L.y * 2.3 - L.z * 4.0) * 3.0 + tt * 0.7 + sd)), 10.0), cs2 = pow(abs(sin((L.y * 4.3 - L.x * 1.7 + L.z * 2.6) * 2.4 - tt * 0.5)), 14.0);
        c = vec3(0.92, 0.94, 1.0) * uAmb * 0.16 + rb * (0.55 * frs0 + 0.5 * cs + 0.3 * cs2) * ZPEL(1.0, 0.7, 0.85) + vec3(1.0) * spec * 2.6 + rb * spc2 * 0.35 + LC * gl * (0.22 + 0.4 * frs0) + mix(rb, vec3(1.0), 0.5) * fe * 0.7;
        a = clamp(0.2 + 0.55 * frs0 + 0.4 * fe + 0.25 * cs + spec, 0.0, 0.92); }
      if (sk == 1) { c = ZPEL(vec3(0.05, 0.03, 0.05), vec3(0.012, 0.008, 0.03), vec3(0.02, 0.02, 0.03)) * (0.6 + 0.4 * ndl) + LC * frs0 * 0.55 + vec3(1.0) * spec * 1.6 + LC * fe * (0.35 + 0.6 * gl);
        a = clamp(0.62 + 0.35 * frs0 + 0.3 * fe, 0.0, 0.97); }
      if (sk == 2) { float vein = smoothstep(0.06, 0.0, abs(vn(L.xy * 5.0 + L.z * 3.0 + sd) - 0.5)) * (0.6 + 0.4 * sin(tt * 5.0 + L.z * 8.0));
        c = vec3(0.32, 0.29, 0.2) * uAmb * 0.35 * (0.5 + 0.5 * ndl) + LC * (pow(ndv0, 1.5) * gl * 0.55 + vein * (0.3 + 0.5 * gl)) + HOT * fe * 0.35 * (0.4 + gl * 0.5) + vec3(1.0) * spec * 2.0 + LC * frs0 * 0.4;
        a = clamp(0.48 + 0.42 * frs0 + 0.3 * fe + vein * 0.2, 0.0, 0.95); }
      c += vec3(1.0, 0.98, 0.95) * clamp(uGlow2, 0.0, 1.0) * 0.6; a = min(1.0, a + clamp(uGlow2, 0.0, 1.0) * 0.3);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * a * uAlpha, a * uAlpha); return; }
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.4, cc = 0.0, mt = 0.0;
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7);
    if (id == 1640) { vec3 an3 = abs(NL); vec2 pp = L.xy; if (an3.x >= an3.y && an3.x >= an3.z) pp = L.yz; else if (an3.y >= an3.z) pp = L.xz;
      float wv = vn(L.xy * 1.3 + L.z * 1.7 + sd) + 0.5 * vn(L.yz * 3.1 + L.x * 2.0), vein = smoothstep(0.45, 0.5, abs(fract(wv * 2.6) - 0.5)) * (0.5 + 0.5 * vn(pp * 4.0));
      float band = vn(vec2(dot(L, vec3(1.0, 0.6, 0.3)) * 5.0 + w1 * 1.5, L.z * 0.7)), strata = 0.5 + 0.5 * sin(L.z * 26.0 + vn(L.xy * 2.5 + sd) * 5.0), grain = vn(pp * 22.0 + sd);
      a = ZPEL(mix(vec3(0.9, 0.88, 0.89), vec3(0.98, 0.96, 0.96), w1) - vec3(0.22, 0.26, 0.24) * vein, vec3(0.035, 0.028, 0.058) + vec3(0.05, 0.03, 0.09) * band, mix(vec3(0.16, 0.18, 0.22), vec3(0.27, 0.3, 0.35), strata * 0.7 + grain * 0.3));
      rg = ZPEL(0.16 + 0.1 * vein, 0.05 + 0.04 * band, 0.5 + 0.15 * grain); cc = ZPEL(0.9, 1.9, 0.2); thru = ZPEL(vec3(1.0, 0.86, 0.9) * 0.14, vec3(0.0), vec3(0.0));
      emi += ZPEL(vec3(0.0), LC * (0.75 * pow(1.0 - ndv0, 2.0) * (0.5 + 0.5 * band) + 0.6 * eg + 0.06) + vec3(0.62, 0.58, 0.8) * 0.28 * smoothstep(0.7, 1.0, eg) /* v487 ZP: violet-silver edges */, vec3(0.0));
      a = mix(a, a * 1.12 + ZPEL(vec3(0.03), vec3(0.03, 0.025, 0.05), vec3(0.06)), eg * 0.5);
      if (sk == 1) { vec2 q = pp * 1.9 + sd; q += (vec2(vn(q * 1.6), vn(q * 1.6 + 7.3)) - 0.5) * 0.6; vec2 c1 = lbC(q); float cd = c1.y - c1.x, crack = 1.0 - smoothstep(0.03, 0.09, cd), ridge = 1.0 - smoothstep(0.0, 0.04, cd);
        float crawl = 0.55 + 0.9 * vn(q * 3.0 + vec2(tt * 2.3, -tt * 1.9));
        a = mix(a, ZPEL(mix(vec3(0.86, 0.5, 0.42), vec3(1.0, 0.78, 0.7), ridge), vec3(0.01, 0.005, 0.02), vec3(0.08, 0.07, 0.04)), crack);
        mt = mix(mt, ZPEL(1.0, 0.0, 0.3), crack); rg = mix(rg, 0.2, crack); cc *= 1.0 - crack * 0.7;
        emi += crack * ZPEL(vec3(0.6, 0.26, 0.3) * (0.4 + 0.4 * ridge), LC * (0.8 + 0.6 * ridge) * (0.7 + 0.5 * gl), HOT * crawl * (0.5 + 0.4 * ridge) * (0.7 + 0.5 * gl)) * (1.0 - uLow * 0.3); }
      if (sk == 3) { float hue = fract((1.0 - ndv0) * 1.4 + w1 * 0.6 + w2 * 0.2); vec3 film = 0.5 + 0.5 * cos(6.2832 * (hue + vec3(0.0, 0.33, 0.67)));   /* v487 ZP: .3 nacre (white pearl / black pearl / storm pearl), an iridescent film over it */
        a = ZPEL(vec3(0.93, 0.9, 0.92), vec3(0.06, 0.05, 0.09), vec3(0.34, 0.37, 0.42)) * (0.92 + 0.1 * w1); rg = 0.12; cc = 1.4; thru = ZPEL(vec3(1.0, 0.88, 0.92) * 0.1, vec3(0.0), vec3(0.0));
        emi = film * ZPEL(0.12, 0.3, 0.16) * (0.4 + 0.6 * frs0) + ZPEL(vec3(0.0), LC * (0.4 * frs0 + 0.5 * eg), vec3(0.0)); }
      if (sk == 2) { a = mix(a, a * 1.08 + vec3(0.04), 0.5); rg = max(rg, ZPEL(0.35, 0.3, 0.6)); cc *= 0.4; float rl = smoothstep(0.55, 1.0, eg); emi += LC * rl * (0.15 + 0.85 * gl) + HOT * pow(rl, 3.0) * gl * 0.4; } }
    if (id == 1641) { float br = smoothstep(0.35, 0.75, vn(vec2(L.x * 60.0 + L.y * 7.0, L.z * 3.0 + sd))), grv = smoothstep(0.55, 0.85, w2);
      vec3 m0 = vec3(0.86, 0.52, 0.45), m1 = vec3(1.0, 0.8, 0.72); float r0 = 0.2;
      if (sk == 1) { m0 = vec3(0.4, 0.36, 0.6); m1 = vec3(0.8, 0.76, 0.98); r0 = 0.16; }
      if (sk == 2) { m0 = vec3(0.62, 0.28, 0.14); m1 = vec3(0.95, 0.56, 0.36); r0 = 0.26; }
      if (sk == 3) { m0 = vec3(0.58, 0.44, 0.18); m1 = vec3(0.9, 0.74, 0.38); r0 = 0.32; }
      if (sk == 4) { m0 = vec3(0.92, 0.7, 0.32); m1 = vec3(1.0, 0.9, 0.6); r0 = 0.14; emi += LC * 0.12 + vec3(0.25, 0.18, 0.06) * gl; }
      a = mix(m0, m1, w1 * 0.5 + br * 0.3) * (1.0 - grv * 0.18); a = mix(a, m1 * 1.1, eg * 0.45); mt = 1.0; rg = r0 + 0.12 * br;
      if (sk == 2) { float vg = smoothstep(0.75, 0.35, clamp(ao, 0.0, 1.0)) * smoothstep(0.35, 0.7, vn(L.xy * 7.0 + L.z * 3.0 + sd)); a = mix(a, vec3(0.2, 0.5, 0.44), vg * 0.8); mt = mix(mt, 0.0, vg); rg = mix(rg, 0.7, vg); } }
    float wrap = max(0.0, (ndl0 + 0.45) / 1.45) * mix(0.6, 1.0, oSH);
    vec3 key = uAmb, ambC = mix(uAmb * 0.18 + vec3(0.05, 0.04, 0.07), uRim * 0.14 + uAmb * 0.26 + vec3(0.04, 0.045, 0.055), 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    float pw2 = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw2) * (pw2 + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr2 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr2, uUP);
    vec3 envC = ru > 0.0 ? mix(uAmb * 0.42, uRim * 0.42 + uAmb * 0.22, smoothstep(0.0, 0.6, ru)) : mix(uAmb * 0.36, uAmb * 0.14 + vec3(0.03, 0.03, 0.06), smoothstep(0.0, -0.4, ru));
    envC += uAmb * 1.2 * smoothstep(0.86, 0.97, dot(rr2, uLS)) / (1.0 + rg * 5.0);
    vec3 Fr = mix(mix(vec3(0.04), a, mt), vec3(1.0), frs * (1.0 - rg * 0.6));
    vec3 col = a * (1.0 - mt * 0.82) * (mix(ndl, wrap, 0.5) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (Fr * (0.35 + 0.65 * mt) + 0.65 * (1.0 - mt) * Fr);
    if (cc > 0.0) col += cc * (pow(nh, 220.0) * 3.0 * ndl + 0.3 * frs * envC) * occ;
    col += thru * (0.6 + 0.4 * max(0.0, -ndl0)) * uAmb;
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.55 * occ;
    col *= 1.0 - (1.0 - occ) * 0.4;
    col += emi + vec3(1.0, 0.98, 0.95) * clamp(uGlow2, 0.0, 1.0) * (0.3 + 0.5 * pow(1.0 - ndv0, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</ZP-CATH-MAT>*/
  /*<GB-MAT 980..999 (v475 GM: 02f8 Gabriel; ids in its api)>*/
  if(id>=980&&id<=999){
    float gF=vA.x-float(id),gG=clamp(uGlow,0.0,4.0),gG2=clamp(uGlow2,0.0,4.0),gT=uTime,gDE=0.0;
    if(uSpill>0.0){float dn=vn(L.xy*9.0+L.z*5.3)*0.55+vn(L.yz*21.0+L.x*7.0)*0.3+vn(L.xz*43.0+3.0)*0.15,th=uSpill*1.15-0.08;if(dn<th)discard;gDE=smoothstep(th+0.08,th,dn);}
    float gNV=max(0.001,dot(n,uV)),gNL=dot(n,uLK),gFr=pow(1.0-gNV,5.0),gHm=0.5+0.5*dot(n,uUP);
    float gOc=uNOcc>0.5?occAO(vW,n):1.0,gSh=uNOcc>0.5&&uLow<0.5?occSH(vW,uLK):1.0,gDif=max(gNL,0.0)*gSh;
    vec3 gR=2.0*gNV*n-uV;float gUp=dot(gR,uUP),gSb=max(dot(gR,uLK),0.0)*gSh,gHz=gUp-0.06;
    vec3 gEv=(gUp>0.0?mix(vec3(0.5,0.42,0.47),vec3(1.05,0.98,1.02),pow(clamp(gUp,0.0,1.0),1.2)):mix(vec3(0.4,0.18,0.28),vec3(0.2,0.12,0.16),clamp(-gUp*2.5,0.0,1.0)))+vec3(1.0,0.45,0.7)*exp(-gHz*gHz/0.005)*0.45;
    vec3 gKEY=vec3(1.5,1.42,1.4),gAmb=mix(vec3(0.17,0.13,0.16),vec3(0.46,0.42,0.46),gHm)*gOc,gRim=pow(1.0-gNV,2.4)*max(0.0,dot(n,uLR)+0.35)*vec3(1.3,0.75,1.0);
    vec3 PK=vec3(1.25,0.32,0.72),PH=vec3(1.7,0.85,1.25),MG=vec3(1.1,0.12,0.55),WH=vec3(1.7,1.55,1.6),gC=vec3(0.0);
    if(uFx>0.75){float fr=pow(1.0-gNV,2.0),lw=0.4+0.6*pow(clamp(gNL*0.5+0.5,0.0,1.0),1.3),cir=(id==984||id==985||id==983)?1.0:0.0,eg=smoothstep(0.82,1.0,edge),fl=vn(vec2(L.x*1.3+L.y*0.9,L.z*1.6-gT*0.9)),fth=id==986?1.0:0.0;
    vec3 c=mix(vec3(1.0,0.94,0.97),WH,0.6)*lw*(0.95+0.45*fl)+mix(PK,MG,0.4)*fr*0.9+PH*eg*0.5+PK*cir*0.9+PH*fth*smoothstep(0.7,1.0,clamp(ao,0.0,1.0))*0.5+vec3(1.0)*pow(gSb,60.0)*0.8+PK*gDE*2.0;
    c=vec3(tone(c.r),tone(c.g),tone(c.b));float a=clamp(0.42+0.4*fr+0.2*fl+eg*0.2+cir*0.3,0.0,0.94);gl_FragColor=vec4(c*a*uAlpha,a*uAlpha);return;}
    vec3 g0=id==981&&gF>0.15&&gF<0.25?vec3(1.0,0.68,0.58):vec3(1.0,0.8,0.45),gF0=g0+(1.0-g0)*gFr;
    vec3 gGold=(g0*(0.3+0.62*gDif)*gKEY*0.62+gF0*mix(gEv,vec3(dot(gEv,vec3(0.33)))*vec3(1.0,0.8,0.6),0.4)*1.6*gOc+vec3(1.0,0.92,0.8)*(pow(gSb,70.0)*3.0+pow(gSb,9.0)*0.4)+gRim*0.4)*1.5+vec3(0.42,0.26,0.1);
    if(id==980){float und=step(0.15,gF)*step(gF,0.25),eng=step(0.25,gF),gr=vn(L.xy*14.0+L.z*6.0)*0.05;
    vec3 alb=vec3(0.97,0.94,0.95)*(und>0.5?0.85:1.0)*mix(vec3(1.0,0.93,0.97),vec3(0.94,0.97,1.02),0.5+0.5*sin(gNV*6.0+L.z*2.0));
    vec3 c=alb*((0.12+0.72*gDif)*gKEY*(1.0-gr)+gAmb*1.5+0.05*gOc)+gEv*(0.06+0.7*gFr)*gOc+vec3(1.0,0.96,0.98)*(pow(gSb,80.0)*1.6+pow(gSb,10.0)*0.3)+mix(vec3(1.0,0.75,0.9),vec3(0.8,0.9,1.0),gNV)*pow(1.0-gNV,2.0)*0.25+gRim*0.35;
    if(eng>0.5&&uLow<0.5){vec2 q=vec2(L.x*2.8+L.y*2.2,L.z*2.8+L.y*0.6),cq=fract(q)-0.5;float hl=smoothstep(0.08,0.0,abs(hrt(cq*3.4+vec2(0.0,0.2))))*step(0.55,hs(floor(q))),w1=vn(q*1.3),s1=abs(fract(q.x+0.35*sin(q.y*3.1+w1*2.0))-0.5),fil=max(smoothstep(0.03,0.01,s1)*step(0.4,w1),hl);
    c=mix(c,gGold*0.9,fil*0.85);c+=PK*fil*gG2*0.4;}
    gC=mix(c*2.05+vec3(0.5,0.36,0.52)*0.3+PK*pow(1.0-gNV,2.0)*0.22,gGold,smoothstep(0.8,0.95,edge)*(1.0-und));}
    if(id==981){float ln=(1.0-uLow)*step(0.25,gF)*smoothstep(0.06,0.02,abs(fract(L.x*6.0+L.z*4.0+0.5*sin(L.y*8.0))-0.5));gC=gGold*(1.0-ln*0.5)+PK*ln*(0.1+0.4*gG2)+PK*gG*0.08;}
    if(id==982){float rib=step(0.15,gF)*step(gF,0.25),rec=step(0.25,gF),br=vn(vec2(L.x*40.0+L.y*40.0,L.z*2.0)),rg=0.24+0.08*br;
    vec3 T0=vec3(0.74,0.72,0.76)*(0.85+0.2*br),TF=T0+(1.0-T0)*gFr,c=T0*(0.1+0.6*gDif)*gKEY*0.45*gOc+TF*gEv*1.1*gOc+vec3(1.0,0.97,1.0)*pow(gSb,2.0/(rg*rg))*0.9+gRim*0.4;
    if(rib>0.5&&uLow<0.5){float rb=abs(fract(L.z*9.0+L.x*2.0)-0.5);c*=0.7+0.45*smoothstep(0.1,0.3,rb);c+=PK*smoothstep(0.07,0.0,rb)*(0.05+0.4*gG2);}
    if(rec>0.5){float fl=vn(vec2(L.z*1.5-gT*0.8,atan(L.y,L.x)*2.0));c=c*0.25+mix(MG*0.5,PK,fl)*(0.45+0.3*gG+0.5*gG2)*(0.8+0.25*sin(gT*2.0+L.z*3.0));}
    gC=c;}
    if(id==983){float nuc=step(0.15,gF)*step(gF,0.25),shl=step(0.25,gF);vec3 rf=refract(-uV,n,0.68),p1=L*0.9+rf*0.5;
    float w1=vn(p1.xy*2.5+p1.z*1.7+vec2(0.0,-gT*0.15)),w2=vn(L.yz*6.0+L.x*4.0),crk=smoothstep(0.03,0.0,abs(fract(dot(L,vec3(2.1,1.3,1.7))+w1*1.3)-0.5))*smoothstep(0.3,0.6,w2),dep=clamp(0.3+0.7*gNV,0.0,1.0),ec,ev=env(gR,0.04,ec);
    vec3 c=mix(vec3(1.0,0.5,0.7),vec3(0.58,0.1,0.3),dep*0.75)*(0.7+0.4*w1)*(0.6+0.5*max(0.0,gNL*0.5+0.5))+(ev*(0.04+0.9*pow(1.0-gNV,4.0))+pow(max(0.0,dot(n,normalize(uLK+uV))),220.0)*10.0*max(0.0,gNL))*vec3(1.05,0.95,1.0);
    c+=PK*(0.4+0.35*gG)+MG*0.3+PK*pow(1.0-gNV,2.5)*0.6+PH*crk*(0.35+gG)+PK*smoothstep(0.82,1.0,edge)*(0.3+0.25*gG)+PK*(0.12+0.3*gG)*(0.5+0.5*w2)*(1.0-dep*0.5);
    if(nuc>0.5)c=c*1.1+mix(PK,WH,0.35+0.3*gG2)*(0.35+0.25*sin(gT*2.4)+0.4*gG2)*(1.0-0.5*dep)+PH*0.15*gG;
    if(shl>0.5){float a=clamp(0.1+0.55*pow(1.0-gNV,1.8)+0.35*smoothstep(0.85,1.0,edge)+crk*0.3,0.0,0.9)*(1.0-gDE);c=vec3(tone(c.r),tone(c.g),tone(c.b));gl_FragColor=vec4(c*a*uAlpha,a*uAlpha);return;}
    gC=c;}
    if(id==984){float s=ao+uKind,pul=pow(0.5+0.5*sin(s*9.0-gT*3.5),6.0),fl=vn(vec2(s*5.0-gT*1.4,edge*3.0));
    gC=(mix(MG*0.55,PK,0.45+0.35*fl+0.3*pul)+PH*(pul*0.4+gG2*0.6)*(0.6+0.4*gG))*(0.75+0.4*smoothstep(0.0,0.5,edge)*smoothstep(1.0,0.5,edge)+0.2*gG)+vec3(1.0)*pow(gSb,40.0)*0.4;}
    if(id==985)gC=mix(PK,WH,0.25+0.5*gNV*gNV)*(1.0+0.4*gG+0.5*gG2)*(0.92+0.08*sin(gT*6.0))+vec3(1.0)*pow(gSb,60.0)*2.0;
    if(id==986){float cry=step(0.15,gF)*step(gF,0.25),lot=step(0.25,gF),ac=edge,al=clamp(ao,0.0,1.0),fr2=max(smoothstep(0.86,0.99,abs(ac*2.0-1.0)),smoothstep(0.9,1.0,al)),run=gG2*pow(max(0.0,1.0-abs(al-fract(gT*0.8+uKind*0.3))*5.0),2.0);vec3 c;
    if(lot>0.5){vec3 alb=mix(vec3(1.0,0.97,0.98),vec3(1.0,0.55,0.75),smoothstep(0.2,1.0,al*0.7+abs(ac*2.0-1.0)*0.4));float vein=smoothstep(0.03,0.0,abs(fract(ac*7.0+al*0.5)-0.5)-0.42)*(1.0-uLow),wrap=max(0.0,(gNL+0.45)/1.45);
    c=alb*(wrap*gKEY*0.9+gAmb*1.4)+PK*max(0.0,-gNL)*0.5+PK*vein*0.15+vec3(1.0,0.95,0.97)*pow(gSb,30.0)*0.4+gRim*0.4+PK*(gG*0.3+run);}
    else if(cry>0.5){vec3 rf=refract(-uV,n,0.7);float w1=vn(vec2(al*8.0,ac*3.0)+rf.xy),crk=smoothstep(0.03,0.0,abs(fract(al*4.0+ac*2.0+w1)-0.5))*step(0.45,w1),ec,ev=env(gR,0.05,ec);
    c=mix(vec3(1.15,0.62,0.85),vec3(0.82,0.24,0.5),clamp(0.3+0.6*gNV,0.0,1.0))*(0.75+0.35*w1)+vec3(1.0,0.92,0.98)*(ev*(0.04+0.9*pow(1.0-gNV,4.0))+pow(max(0.0,dot(n,normalize(uLK+uV))),200.0)*8.0)+PH*crk*(0.5+gG)+PK*pow(1.0-gNV,2.0)*0.5+mix(PK,WH,0.4)*run*1.4+PK*(0.55+gG*0.4)+PH*0.18;float eh=max(smoothstep(0.62,0.96,abs(ac*2.0-1.0)),smoothstep(0.82,1.0,al));c=c*1.2+MG*0.7+WH*eh*(0.8+0.4*gG);c=mix(c,gGold*1.2,smoothstep(0.96,0.995,abs(ac*2.0-1.0))*0.6);}
    else{float barb=smoothstep(0.08,0.0,abs(fract(al*16.0-abs(ac*2.0-1.0)*1.6)-0.5)-0.38)*(1.0-uLow),spine=smoothstep(0.035,0.0,abs(ac-0.5)),fr3=max(smoothstep(0.93,0.995,abs(ac*2.0-1.0)),smoothstep(0.95,1.0,al));
    c=vec3(0.98,0.93,1.0)*((0.3+0.6*clamp((gNL+0.6)/1.6,0.0,1.0)*gSh)*gKEY+gAmb*1.5)*(1.0-barb*0.12)+gEv*(0.06+0.7*gFr)*gOc+vec3(1.0,0.96,0.98)*pow(gSb,60.0)*1.3+gRim*0.35;
    float vn2=smoothstep(0.025,0.0,abs(fract(al*3.0-abs(ac*2.0-1.0)*0.7)-0.5)-0.47)*step(0.2,al)*step(abs(ac*2.0-1.0),0.7)*(1.0-uLow);c=mix(c*2.1+vec3(0.5,0.36,0.52)*0.45+PK*pow(1.0-gNV,1.5)*0.3+PK*smoothstep(0.55,1.0,al)*0.25,gGold,max(max(fr3,spine),vn2*0.6)*0.8)+mix(PK,WH,0.3)*(run*1.6+gG2*0.15)*(0.4+0.6*spine)+PK*smoothstep(0.6,1.0,al)*gG*0.3;}
    gC=c;}
    if(id==987){if(gF>0.15)gC=mix(PK,WH,0.3+0.3*gG2)*(1.1+0.8*gG+0.6*gG2)*(0.9+0.1*sin(gT*3.0));
    else{float wrap=max(0.0,(gNL+0.3)/1.3),hl=smoothstep(0.05,0.0,abs(vn(L.yz*7.0+2.0)-0.5))*(1.0-uLow);vec3 c=vec3(0.99,0.96,0.95)*(wrap*gKEY*0.8+gAmb*1.6)+vec3(1.0,0.5,0.65)*(1.0-wrap)*0.04+vec3(1.0)*(pow(gSb,120.0)*2.0+pow(gSb,16.0)*0.15)+gEv*gFr*0.6+gRim*0.3;
    gC=mix(c*1.5+PK*hl*(0.06+0.25*gG2)+PK*gG*0.25*pow(1.0-gNV,2.0),gGold,smoothstep(0.85,1.0,edge)*0.8);}}
    if(id==988){float ac=abs(edge*2.0-1.0),al=clamp(ao,0.0,1.0),fl=vn(vec2(al*14.0-gT*2.2,ac*2.0)),st2=pow(0.5+0.5*sin(al*30.0-gT*5.0+uKind),4.0);
    if(gF>0.15){float wrap=max(0.0,(gNL+0.5)/1.5),nh=max(0.0,dot(n,normalize(uLK+uV)));vec3 c=mix(vec3(1.0,0.55,0.74),vec3(1.0,0.82,0.9),smoothstep(0.6,0.0,ac))*(wrap*gKEY*0.75+gAmb*1.5)+vec3(1.0,0.8,0.9)*pow(nh,20.0)*0.6+PK*(0.15+0.4*gG)*(0.6+0.4*fl)+PH*st2*0.25*gG+gRim*0.3;
    c=mix(c,gGold,smoothstep(0.82,0.95,ac)*0.85);c+=PH*smoothstep(0.62,0.95,ac)*(0.35+0.3*gG)*(0.7+0.3*fl);float a=(1.0-0.75*smoothstep(0.7,1.0,al))*(1.0-gDE);c=vec3(tone(c.r),tone(c.g),tone(c.b));gl_FragColor=vec4(c*a*uAlpha,a*uAlpha);return;}
    else{vec3 c=mix(PK,WH,smoothstep(0.7,0.0,ac)*0.6)*(0.55+0.5*fl+0.4*st2)*(0.7+0.5*gG);c=vec3(tone(c.r),tone(c.g),tone(c.b));float a=clamp((1.0-ac*ac)*(0.45+0.4*fl)*(0.6+0.4*gG)*smoothstep(0.0,0.06,al)*smoothstep(1.0,0.85,al),0.0,0.95)*(1.0-gDE);gl_FragColor=vec4(c*a*uAlpha,a*uAlpha);return;}}
    if(id==989){float fl=0.6+0.4*vn(L.xy*3.0+gT);vec3 c=mix(PK,WH,0.4+0.4*gNV)*fl*(0.6+0.5*gG);c=vec3(tone(c.r),tone(c.g),tone(c.b));float a=clamp((0.3+0.55*gNV*gNV)*fl,0.0,1.0);gl_FragColor=vec4(c*a*uAlpha,a*uAlpha);return;}
    if(id==990){float band=step(0.25,gF),an=atan(L.y,L.x),crd=an*7.6394+24.0,cell=floor(crd),dd=fract(crd)-0.5,ac=NL.z,h=hs(vec2(cell,9.0+uKind)),stem=smoothstep(0.1,0.05,abs(dd-(h-0.5)*0.2)),brn=smoothstep(0.09,0.035,abs(ac-dd*1.4*(h>0.6?1.0:-1.0)))*step(abs(dd),0.35),rune=max(stem,brn)*step(0.3,h),pl=pow(0.5+0.5*sin(crd*0.45-gT*2.0),6.0);
    gC=(band>0.5?mix(PK,WH,0.5+0.2*pl)*(1.0+0.4*gG)+gEv*gFr*0.3:gGold*1.05)*(1.0-rune*0.5)+mix(gGold,PH,pl*0.5)*rune*(0.6+0.4*gG+0.6*pl);}
    if(id==991){if(gF>0.15){vec3 cw=vec3(0.97,0.94,0.94)*((0.15+0.7*gDif)*gKEY+gAmb*1.4)*1.5+vec3(1.0)*pow(gSb,70.0)*1.4+gEv*gFr*0.6+gRim*0.3;gC=mix(cw,gGold,smoothstep(0.5,0.92,clamp(ao,0.0,1.0)));}
    else gC=gGold*1.05+vec3(1.0,0.9,0.8)*pow(gSb,160.0)*2.5;}
    if(id==993)gC=mix(PK,WH,0.3+0.3*gNV)*(0.8+0.5*gG);
    gC+=PK*smoothstep(1.2,3.0,gG)*0.8+PK*gDE*2.0+WH*gDE*gDE;
    gl_FragColor=vec4(vec3(tone(gC.r),tone(gC.g),tone(gC.b))*uAlpha,uAlpha);return;}
  /*</GB-MAT>*/
  /*<JORM-MAT 1660..1689 (v495 JM: 02f9 Jormungandr, the World Serpent; ids in its api). A standalone block, separate ifs (SwiftShader mis-shades deep else-if chains); it always returns. 1660 pearl armour (.2 underside, .3 engraved with inlaid gold waves; edge 1 a gold trim), 1661 antique gold (.2 engraved lines lit by uGlow2, .3 dark), 1662 platinum (.2 ribbed titanium, .3 a recess of flowing water), 1663 dark cobalt (.2 ribbed machinery), 1664 a water conduit (aux along it; uKind > 1.5: a vertebra batch, aux = its index + along, the flow running from the reactor; uGlow2 the flow), 1665 an eye, 1666 sapphire (.2 the lit nucleus, .3 a see-through shell), 1667 a feather-blade (aux along, edge across; .2 a sapphire crystal feather, .3 a slender platinum blade; uSpill turns it to translucent water), 1668 liquid water (.0 the swirling core, .2 a see-through shell), 1669 light, 1670 horn (.2 a fang), 1671 a rune ring (.2 a rune strip along aux), 1672 the throat (uGlow2 its charge). uFx: the spectral water-glass serpent; uSpill: the dissolve into water>*/
  if(id>=1660&&id<=1689){   // v495 JM
    float jF=vA.x-float(id),jG=clamp(uGlow,0.0,4.0),jG2=clamp(uGlow2,0.0,4.0),jT=uTime,jDE=0.0;
    if(uSpill>0.0){float dn=vn(L.xy*6.0+vec2(0.0,jT*0.7)+L.z*4.1)*0.55+vn(L.yz*15.0+L.x*6.0-vec2(jT*0.5,0.0))*0.3+vn(L.xz*33.0+3.0)*0.15,th=uSpill*1.15-0.08;if(dn<th&&id!=1667)discard;jDE=smoothstep(th+0.1,th,dn);}
    float jNV=max(0.001,dot(n,uV)),jNL=dot(n,uLK),jFr=pow(1.0-jNV,5.0),jHm=0.5+0.5*dot(n,uUP);
    float jOc=uNOcc>0.5?occAO(vW,n):1.0,jSh=uNOcc>0.5&&uLow<0.5?occSH(vW,uLK):1.0,jDif=max(jNL,0.0)*jSh;
    vec3 jR=2.0*jNV*n-uV;float jUp=dot(jR,uUP),jSb=max(dot(jR,uLK),0.0)*jSh,jHz=jUp-0.06;
    vec3 jEv=(jUp>0.0?mix(vec3(0.46,0.54,0.66),vec3(1.0,1.04,1.12),pow(clamp(jUp,0.0,1.0),1.2)):mix(vec3(0.26,0.34,0.48),vec3(0.16,0.22,0.34),clamp(-jUp*2.5,0.0,1.0)))+vec3(0.45,0.8,1.05)*exp(-jHz*jHz/0.005)*0.45;
    vec3 jKEY=vec3(1.45,1.45,1.5),jAmb=mix(vec3(0.1,0.13,0.2),vec3(0.42,0.46,0.56),jHm)*jOc,jRim=pow(1.0-jNV,2.4)*max(0.0,dot(n,uLR)+0.35)*vec3(0.6,1.0,1.4);
    vec3 SA=vec3(0.1,0.38,1.25),CY=vec3(0.32,1.1,1.6),WH=vec3(1.5,1.65,1.8),DB=vec3(0.02,0.06,0.2),jC=vec3(0.0);float jEd=smoothstep(0.8,0.95,edge);
    if(uFx>0.75){float fr=pow(1.0-jNV,2.0),lw=0.4+0.6*pow(clamp(jNL*0.5+0.5,0.0,1.0),1.3),cir=(id==1664||id==1665||id==1666||id==1668)?1.0:0.0,eg=smoothstep(0.82,1.0,edge),fl=vn(vec2(L.x*1.1+L.y*0.8,L.z*1.4-jT*1.1)),cs=pow(1.0-abs(sin((L.x+L.y*0.7)*3.0+fl*4.0+jT)),6.0);
    vec3 c=mix(SA*0.8,CY,0.45+0.3*fl)*lw+WH*fr*0.8+CY*eg*0.5+WH*cir*0.6+WH*cs*0.35+CY*jDE*2.0;c=vec3(tone(c.r),tone(c.g),tone(c.b));float a=clamp(0.3+0.45*fr+0.2*fl+eg*0.2+cir*0.3,0.0,0.92);gl_FragColor=vec4(c*a*uAlpha,a*uAlpha);return;}
    vec3 g0=(id==1661&&jF>0.25)?vec3(0.74,0.52,0.28):vec3(1.0,0.78,0.42),jF0=g0+(1.0-g0)*jFr;
    vec3 jGold=(g0*(0.28+0.6*jDif)*jKEY*0.6+jF0*mix(jEv,vec3(dot(jEv,vec3(0.33)))*vec3(1.0,0.84,0.62),0.5)*1.45*jOc+vec3(1.0,0.92,0.78)*(pow(jSb,70.0)*3.0+pow(jSb,9.0)*0.4)+jRim*0.3)*1.4+vec3(0.3,0.2,0.08);
    if(id==1660){float und=step(0.15,jF)*step(jF,0.25),eng=step(0.25,jF),gr=vn(L.xy*13.0+L.z*6.0)*0.05;
    vec3 alb=vec3(0.87,0.9,0.97)*(und>0.5?0.72:1.0)*mix(vec3(1.02,0.98,0.96),vec3(0.9,0.97,1.06),0.5+0.5*sin(jNV*5.0+L.z*1.7+L.x));   // v498 JM: a cooler, slightly darker pearl so the sapphire and gold read (and through the film look)
    float jCv=0.14+0.86*clamp(ao,0.0,1.0),jMn=vn(L.xy*31.0+L.z*17.0),jRg=0.55+0.45*vn(L.yz*5.0+L.x*3.0);vec3 jN2=normalize(n+(vec3(jMn,vn(L.zx*29.0),vn(L.xy*23.0+5.0))-0.5)*0.12);float jSb2=max(dot(2.0*max(0.001,dot(jN2,uV))*jN2-uV,uLK),0.0)*jSh;   // v496 JM: cover / cavity from the plate's aux, micro-relief, roughness varying across the ceramic
    vec3 c=alb*((0.1+0.82*jDif)*jKEY*(1.0-gr)*mix(0.5,1.0,jCv)+jAmb*1.2*jCv+0.03*jOc)+jEv*(0.06+0.7*jFr)*jOc*jCv+vec3(0.96,0.99,1.0)*(pow(jSb2,40.0+80.0*jRg)*(1.0+1.2*jRg)+pow(jSb,10.0)*0.3)*jCv+vec3(1.0)*pow(jSb,300.0)*2.5*jCv+mix(vec3(0.75,0.85,1.0),vec3(1.0,0.95,0.92),jNV)*pow(1.0-jNV,2.0)*0.22+jRim*0.4;
    if(eng>0.5&&uLow<0.5){vec2 q=vec2(L.x*3.0+L.y*2.3,L.z*3.0+L.y*0.7);float wv=abs(fract(q.y*1.6+0.22*sin(q.x*5.0))-0.5),ln=smoothstep(0.045,0.015,wv)*step(0.35,vn(floor(q*1.3)+0.5)),dt2=smoothstep(0.07,0.03,length(fract(q*2.2)-0.5))*step(0.7,hs(floor(q*2.2))),fil=max(ln,dt2*0.8);
    c=mix(c,jGold*0.95,fil*0.85);c+=CY*fil*(0.05+0.3*jG2);}
    jC=mix(c*1.7+vec3(0.3,0.38,0.5)*0.12+SA*pow(1.0-jNV,2.0)*0.22,jGold,jEd*(1.0-und));}   // v498 JM: less flat white (the lit side stays bright, the turned side falls into shade: a volume)
    if(id==1661){float ln=(1.0-uLow)*step(0.15,jF)*step(jF,0.25)*smoothstep(0.06,0.02,abs(fract(L.x*5.0+L.z*4.0+0.6*sin(L.y*7.0))-0.5));jC=jGold*(1.0-ln*0.45)+CY*ln*(0.15+0.5*jG2)+CY*jG*0.06;}
    if(id==1662){float rib=step(0.15,jF)*step(jF,0.25),rec=step(0.25,jF),br=vn(vec2(L.x*40.0+L.y*40.0,L.z*2.0)),rg=0.22+0.08*br;
    vec3 T0=vec3(0.74,0.76,0.8)*(0.85+0.2*br),TF=T0+(1.0-T0)*jFr,c=T0*(0.1+0.6*jDif)*jKEY*0.45*jOc+TF*jEv*1.1*jOc+vec3(0.97,0.99,1.0)*pow(jSb,2.0/(rg*rg))*0.9+jRim*0.4;
    if(rib>0.5&&uLow<0.5){float rb=abs(fract(L.z*9.0+L.x*2.0)-0.5);c*=0.7+0.45*smoothstep(0.1,0.3,rb);c+=CY*smoothstep(0.07,0.0,rb)*(0.04+0.35*jG2);}
    if(rec>0.5){float fl=vn(vec2(L.z*1.5-jT*0.8,atan(L.y,L.x)*2.0));c=c*0.25+mix(SA*0.6,CY,fl)*(0.45+0.3*jG+0.5*jG2)*(0.8+0.25*sin(jT*2.0+L.z*3.0));}
    jC=c;}
    if(id==1663){float rib=step(0.15,jF),br=vn(vec2(L.x*30.0,L.z*30.0+L.y*20.0)),jCv=0.25+0.75*clamp(ao,0.0,1.0);vec3 T0=vec3(0.03,0.06,0.17)*(0.85+0.25*br),TF=T0+(vec3(0.45,0.56,0.78)-T0)*jFr;jCv=0.12+0.88*clamp(ao,0.0,1.0);   // v496 JM: darker internals, cavity (v498 JM: deeper)
    vec3 c=(T0*(0.15+0.6*jDif)*jKEY*0.6*jOc+TF*jEv*0.9*jOc+vec3(0.8,0.9,1.0)*pow(jSb,30.0)*0.8)*jCv+jRim*0.25;
    if(rib>0.5&&uLow<0.5){float rb=abs(fract(L.x*7.0+L.z*7.0)-0.5);c*=0.75+0.4*smoothstep(0.08,0.25,rb);c+=CY*smoothstep(0.05,0.0,rb)*(0.05+0.3*jG+0.3*jG2);}
    jC=c+SA*0.04*jG;}
    if(id==1664){float jKb=floor(uKind/1000.0),jKt=max(1.0,uKind-jKb*1000.0),s=uKind>1.5?abs((jKb+ao)/jKt-0.27)*6.0:ao+uKind,e2=abs(edge*2.0-1.0),wq=vn(vec2(s*3.0-jT*0.7,edge*1.5+3.0)),w1=vn(vec2(s*7.0-jT*1.3+wq*1.6,edge*2.5+wq)),w2=vn(vec2(s*17.0-jT*3.1+w1*1.2,edge*4.0+7.0)),fq=clamp(jG2*0.45,0.0,1.0),fl=mix(w1,w2,fq*0.6+0.2),crest=smoothstep(0.62,0.9,fl);   // v496 JM: the vertebra's index from the batch (base*1000 + count), domain-warped turbulent flow
    vec2 bq=vec2(s*26.0-jT*4.0,edge*3.0);float bub=step(0.93,hs(floor(bq)))*smoothstep(0.35,0.1,length(fract(bq)-0.5));
    vec3 c=mix(SA*0.75,SA*1.25+CY*0.2,0.3+0.6*fl)+CY*crest*(0.6+0.6*fq)+WH*(crest*crest*0.45+bub*0.7)*(0.5+fq);
    c*=(0.95+0.3*jG+0.3*jG2)*(1.0-0.4*smoothstep(0.6,1.0,e2));c+=vec3(0.9,0.97,1.0)*pow(jSb,40.0)*0.5;jC=c;}
    if(id==1665){float jPu=smoothstep(0.035,0.012,abs(L.x-3.12))*smoothstep(0.2,0.05,abs(L.z-0.61));jC=mix(SA*1.2,WH,0.25+0.55*jNV*jNV)*(1.1+0.4*jG+0.5*jG2)*(0.94+0.06*sin(jT*5.0))*(1.0-0.75*jPu)+vec3(1.0)*pow(jSb,60.0)*2.0;}   // v496 JM: a narrow slit pupil
    if(id==1666){float nuc=step(0.15,jF)*step(jF,0.25),shl=step(0.25,jF);vec3 rf=refract(-uV,n,0.7),p1=L*1.1+rf*0.6;
    float w1=vn(p1.xy*2.2+p1.z*1.6+vec2(0.0,-jT*0.3)),cau=pow(1.0-abs(sin((p1.x+p1.y*0.7+w1*2.0)*4.0-jT*1.2)),6.0),dep=clamp(0.3+0.7*jNV,0.0,1.0),ec,ev=env(jR,0.04,ec);
    vec3 c=mix(vec3(0.2,0.55,1.25),vec3(0.02,0.08,0.46),dep*0.8)*(0.7+0.4*w1)*(0.6+0.5*max(0.0,jNL*0.5+0.5))+(ev*(0.04+0.9*pow(1.0-jNV,4.0))+pow(max(0.0,dot(n,normalize(uLK+uV))),220.0)*10.0*max(0.0,jNL))*vec3(0.95,1.0,1.05);
    c+=SA*(0.2+0.4*jG)+CY*cau*(0.25+0.6*jG)+CY*pow(1.0-jNV,2.5)*0.42+WH*smoothstep(0.82,1.0,edge)*(0.25+0.3*jG);   // v498 JM: deeper sapphire
    if(nuc>0.5)c=c*1.1+mix(CY,WH,0.4+0.3*jG2)*(0.45+0.2*sin(jT*2.4)+0.4*jG2)*(1.0-0.4*dep)+CY*0.25*jG;
    if(shl>0.5){float a=clamp(0.1+0.55*pow(1.0-jNV,1.8)+0.35*smoothstep(0.85,1.0,edge),0.0,0.9)*(1.0-jDE);c=vec3(tone(c.r),tone(c.g),tone(c.b));gl_FragColor=vec4(c*a*uAlpha,a*uAlpha);return;}
    jC=c;}
    if(id==1667){float ice=step(0.05,jF)*step(jF,0.15),cry=max(step(0.15,jF)*step(jF,0.25),ice),sln=step(0.25,jF),ac=edge,al=clamp(ao,0.0,1.0),run=jG2*pow(max(0.0,1.0-abs(al-fract(jT*0.6+uKind*0.4))*5.0),2.0);vec3 c;
    if(cry>0.5){vec3 rf=refract(-uV,n,0.72);float w1=vn(vec2(al*7.0,ac*3.0)+rf.xy*2.0),cau=pow(1.0-abs(sin((al*6.0+ac*2.0+w1*2.0)-jT*1.4)),8.0),ec,ev=env(jR,0.05,ec);
    c=mix(mix(vec3(0.1,0.4,1.25),vec3(0.66,0.88,1.18),ice),mix(vec3(0.01,0.06,0.46),vec3(0.2,0.42,0.8),ice),clamp(0.3+0.6*jNV,0.0,1.0))*(0.75+0.35*w1)+vec3(0.9,1.0,1.05)*(ev*(0.03+0.6*pow(1.0-jNV,4.0))+pow(max(0.0,dot(n,normalize(uLK+uV))),200.0)*6.0)+CY*cau*(0.3+0.5*jG)+SA*pow(1.0-jNV,2.0)*0.5+mix(CY,WH,0.3)*run*1.2+SA*(0.3+jG*0.3);   // v495 JM pass 2: deep sapphire, not white
    float eh=max(smoothstep(0.7,0.97,abs(ac*2.0-1.0)),smoothstep(0.86,1.0,1.0-al)),fw=vn(vec2(al*5.0-jT*1.3,ac*2.5+uKind*3.0)),st3=pow(0.5+0.5*sin(al*18.0-jT*4.0+ac*3.0),6.0);c=c+SA*0.12+CY*(0.12+0.35*fw)*(0.6+0.4*jG2)+mix(CY,WH,0.4)*st3*(0.15+0.35*jG2)*smoothstep(0.1,0.5,al)+CY*eh*(0.3+0.25*jG);if(ice>0.5){vec3 pl=vec3(0.8,0.9,1.0)*((0.22+0.8*clamp((jNL+0.4)/1.4,0.0,1.0)*jSh)*jKEY+jAmb*1.1);c=mix(c,pl+c*0.3+WH*eh*0.25,0.62);}}   // v495 JM pass 2: flowing water light, not frost (v551 LV: .1 a pale glacial ice, mostly white-lit)
    else{float grv=smoothstep(0.06,0.0,abs(fract(abs(ac*2.0-1.0)*4.0-al*0.4)-0.5)-0.42)*(1.0-uLow),spine=smoothstep(0.035,0.0,abs(ac-0.5)),fr3=max(smoothstep(0.93,0.995,abs(ac*2.0-1.0)),smoothstep(0.95,1.0,al));
    vec3 alb=sln>0.5?vec3(0.77,0.83,0.92):vec3(0.84,0.88,0.96);float jRt=mix(0.4,1.0,smoothstep(0.0,0.32,al));   // v498 JM: a cooler pearl blade, its root darkened (a dark cavity line between the feather rows), more key / less ambient (it shades as a volume)
    c=alb*((0.18+0.8*clamp((jNL+0.4)/1.4,0.0,1.0)*jSh)*jKEY+jAmb*1.15)*(1.0-grv*0.22)*jRt+jEv*(0.06+0.7*jFr)*jOc+vec3(0.96,0.99,1.0)*pow(jSb,60.0)*1.3+jRim*0.4;
    float vn2=smoothstep(0.025,0.0,abs(fract(al*3.0-abs(ac*2.0-1.0)*0.7)-0.5)-0.47)*step(0.2,al)*step(abs(ac*2.0-1.0),0.7)*(1.0-uLow);
    c=mix(c*1.7+vec3(0.3,0.38,0.5)*0.16*jRt+SA*pow(1.0-jNV,1.5)*0.3+CY*smoothstep(0.6,1.0,al)*0.18*(sln+0.4)+SA*smoothstep(0.55,1.0,al)*0.3,jGold,max(fr3,spine*0.6)*0.8)+CY*vn2*(0.3+0.5*jG2)*(0.7+0.3*vn(vec2(al*6.0-jT*1.5,ac*2.0)))+mix(CY,WH,0.3)*(run*1.6+jG2*0.15)*(0.4+0.6*spine)+CY*smoothstep(0.55,1.0,al)*(0.12+jG*0.3);}   // v495 JM pass 2: cyan water veins
    if(uSpill>0.0){float fr=pow(1.0-jNV,2.0),fw=vn(vec2(al*6.0-jT*1.5,ac*3.0));vec3 cw=mix(SA,CY,0.4+0.4*fw)+WH*fr*0.6;c=mix(c,cw,smoothstep(0.0,0.4,uSpill));c=vec3(tone(c.r),tone(c.g),tone(c.b));float aa=clamp(clamp(1.0-uSpill*1.25,0.0,1.0)*(0.5+0.5*fr+0.3*fw),0.0,1.0);gl_FragColor=vec4(c*aa*uAlpha,aa*uAlpha);return;}
    jC=c;}
    if(id==1668){float shl=step(0.15,jF);vec3 P=normalize(L+vec3(0.0001));float an=atan(P.y,P.x),zz=P.z,sw=vn(vec2(an*2.0+zz*3.0+jT*0.7,zz*4.0-jT*0.4)),sw2=vn(vec2(an*5.0-zz*2.0-jT*1.3,zz*9.0+jT*0.6)),cau=pow(1.0-abs(sin((an*3.0+zz*5.0+sw*3.0)-jT*1.1)),7.0);
    vec2 bq=vec2(an*8.0,zz*8.0-jT*1.5);float bub=step(0.92,hs(floor(bq)))*smoothstep(0.4,0.1,length(fract(bq)-0.5));
    vec3 c=mix(SA*0.6,SA*1.25+CY*0.2,0.3+0.6*sw)+CY*(sw2*0.45+cau*(0.7+0.4*jG))+WH*(cau*cau*0.35+bub*0.8)+CY*pow(1.0-jNV,2.0)*0.7;c*=0.8+0.35*jG+0.15*jG2;   // v495 JM pass 2: a brighter sea in the reactor and the turbines
    if(shl>0.5){float fr=pow(1.0-jNV,1.6),a=clamp(0.12+0.6*fr+0.25*cau,0.0,0.9)*(1.0-jDE);c=c*0.8+WH*fr*0.4+vec3(1.0)*pow(max(0.0,dot(n,normalize(uLK+uV))),120.0)*3.0;c=vec3(tone(c.r),tone(c.g),tone(c.b));gl_FragColor=vec4(c*a*uAlpha,a*uAlpha);return;}
    jC=c;}
    if(id==1669){float fl=0.6+0.4*vn(L.xy*3.0+jT);vec3 c=mix(SA,WH,0.4+0.4*jNV)*fl*(0.6+0.5*jG);c=vec3(tone(c.r),tone(c.g),tone(c.b));float a=clamp((0.3+0.55*jNV*jNV)*fl,0.0,1.0);gl_FragColor=vec4(c*a*uAlpha,a*uAlpha);return;}
    if(id==1670){float al=clamp(ao,0.0,1.0);if(jF>0.15){vec3 c=vec3(0.9,0.95,1.0)*((0.2+0.7*jDif)*jKEY+jAmb*1.4)*1.5+vec3(1.0)*pow(jSb,80.0)*1.6+jEv*jFr*0.7+jRim*0.3;jC=c;}
    else{float rg=smoothstep(0.1,0.0,abs(fract(al*12.0)-0.5)-0.38)*(1.0-uLow);vec3 c=vec3(0.95,0.96,0.98)*((0.14+0.7*jDif)*jKEY+jAmb*1.45)*(1.0-rg*0.25)+jEv*(0.06+0.7*jFr)*jOc+vec3(1.0)*pow(jSb,70.0)*1.3+jRim*0.4;jC=mix(c*1.9,jGold,smoothstep(0.72,0.95,al));}}
    if(id==1671){float strp=step(0.15,jF),an=strp>0.5?ao*40.0:atan(L.y,L.x)*7.6394+24.0,cell=floor(an),dd=fract(an)-0.5,ac=strp>0.5?edge*2.0-1.0:NL.z,h=hs(vec2(cell,9.0)),wv=smoothstep(0.1,0.04,abs(ac-0.35*sin(dd*6.2832)))*step(abs(dd),0.42),stem=smoothstep(0.1,0.05,abs(dd-(h-0.5)*0.2))*step(abs(ac),0.6),rune=max(wv*step(0.45,h),stem*step(h,0.3)),pl=pow(0.5+0.5*sin(an*0.4-jT*2.0),6.0);
    jC=jGold*(strp>0.5?0.85:1.05)*(1.0-rune*0.6)+mix(SA,CY,0.5+0.5*pl)*rune*(0.7+0.5*jG+0.6*pl);}
    if(id==1672){float fl=vn(L.xy*4.0-jT*1.2);jC=vec3(0.03,0.05,0.12)*(0.5+jAmb.b)+mix(SA,CY,0.5+0.5*fl)*(0.05+0.9*jG2)*(0.6+0.4*fl)+CY*jG*0.05;}
    jC+=CY*smoothstep(1.2,3.0,jG)*0.7+CY*jDE*2.0+WH*jDE*jDE;
    gl_FragColor=vec4(vec3(tone(jC.r),tone(jC.g),tone(jC.b))*uAlpha,uAlpha);return;}
  /*</JORM-MAT>*/
  /*<LV-MAT 1700..1719 (v557 LM: 02fa LEVI_GL, Leviathan the Glacial Sovereign and its Glacial Oracle). A standalone block, separate ifs (SwiftShader mis-shades deep else-if chains); it always returns. Shared: a cold sky-and-ice environment, the key light with the pass's occluders (AO, soft shadows), a cold rim. 1700 the Oracle's porcelain skin (wrapped light, warm subsurface at the edges, a soft sheen, faint procedural gold filigree); 1701 pearl-silver armour (polished metal with an environment reflection, crisp micro-relief specular, frost rime in the seams (edge 0.4..0.75: a plate's wall), a gold trim at edge 1; .2 engraved six-armed snowflakes and runes, faintly lit; .3 the underside, darker); 1702 gold (warm, an anisotropic brushed highlight; .2 engraved lines); 1703 ice and crystal (depth through refraction, internal fracture planes, a cool glow at the thin edges, a fresnel rim, sparkles; .2 a glowing core, .3 a translucent icicle); 1704 silk (the hair's ribbons and streamers: uKind = the place along the lock 0..1 (a pearl-to-ice gradient, translucent tips), an anisotropic band along the item's x axis (uM0) drifting along it); 1705 gown cloth (folds darker, a satin sheen, aux down it; edge 1 the embroidered gold hem; .3 its inside); 1706 an emissive core (the ice heart, eyes: a bloomed white core in cyan); 1708 brushed silver (scratches and wear, darker cavities; .2 ribbed); (v559 LM: the metals lit through a normal tilted by the engraving (lvEng) and a hammered micro-surface, Schlick Fresnel, a normalized lobe, granular rime) (v558 LM) 1709 the Oracle's armour and mask (as 1701, engraved all over at a fine scale); (v559 LM2) 1710 the hair's satin ribbons (Gabriel's satin in pearl and glacial ice: a soft sheen along the band, light through it, a lit hem, soft see-through edges). uSpill: the frost dissolve (as JORM)>*/
  if(id>=1700&&id<=1719){
    float qF=vA.x-float(id),qG=clamp(uGlow,0.0,4.0),qG2=clamp(uGlow2,0.0,4.0),qT=uTime,qDE=0.0;
    if(uSpill>0.0){float dn=vn(L.xy*6.0+vec2(0.0,qT*0.7)+L.z*4.1)*0.55+vn(L.yz*15.0+L.x*6.0-vec2(qT*0.5,0.0))*0.3+vn(L.xz*33.0+3.0)*0.15,th=uSpill*1.15-0.08;if(dn<th)discard;qDE=smoothstep(th+0.1,th,dn);}
    float qNV=max(0.001,dot(n,uV)),qNL=dot(n,uLK),qFr=pow(1.0-qNV,5.0),qHm=0.5+0.5*dot(n,uUP);
    float qOc=uNOcc>0.5?occAO(vW,n):1.0,qSh=uNOcc>0.5&&uLow<0.5?occSH(vW,uLK):1.0,qDif=max(qNL,0.0)*qSh;
    vec3 qR=2.0*qNV*n-uV,qH=normalize(uLK+uV);float qUp=dot(qR,uUP),qSb=max(dot(qR,uLK),0.0)*qSh,qHz=qUp-0.06,qEc,qE0=env(qR,0.06,qEc);
    vec3 qEv=(qUp>0.0?mix(vec3(0.44,0.54,0.7),vec3(0.98,1.04,1.14),pow(clamp(qUp,0.0,1.0),1.2)):mix(vec3(0.24,0.32,0.48),vec3(0.12,0.18,0.32),clamp(-qUp*2.5,0.0,1.0)))+vec3(0.45,0.8,1.08)*exp(-qHz*qHz/0.004)*0.55+vec3(0.7,0.9,1.2)*qEc*0.35;
    vec3 qKEY=vec3(1.45,1.45,1.5),qAmb=mix(vec3(0.1,0.13,0.22),vec3(0.42,0.47,0.58),qHm)*qOc,qRim=pow(1.0-qNV,2.4)*max(0.0,dot(n,uLR)+0.35)*vec3(0.55,0.95,1.45);
    vec3 SA=vec3(0.1,0.38,1.25),CY=vec3(0.32,1.1,1.6),WH=vec3(1.5,1.65,1.8),qC=vec3(0.0);float qEd=smoothstep(0.8,0.95,edge);
    vec3 qTg=normalize(cross(n,uUP)+vec3(1e-4,0.0,0.0));float qTH=dot(qTg,qH),qAn=pow(sqrt(max(0.0,1.0-qTH*qTH)),90.0)*qSh*step(0.0,qNL);
    vec3 g0=vec3(1.0,0.77,0.42),gF=g0+(1.0-g0)*qFr;
    vec3 qGold=(g0*(0.24+0.62*qDif)*qKEY*0.55+gF*mix(qEv,vec3(dot(qEv,vec3(0.33)))*vec3(1.0,0.85,0.62),0.5)*1.4*qOc+vec3(1.0,0.9,0.72)*(pow(qSb,220.0)*5.0+pow(qSb,40.0)*0.8+qAn*0.6)+qRim*0.25)*1.35+vec3(0.26,0.17,0.06);
    if(id==1700){float wr=clamp((qNL+0.5)/1.5,0.0,1.0)*mix(1.0,qSh,0.6),ss=pow(1.0-qNV,1.6)*(0.35+0.65*wr),fq=0.0;
      if(uLow<0.5){vec2 q=vec2(L.x*13.0+L.y*8.0,L.z*10.0-L.y*5.0);float w1=abs(fract(q.y*0.45+0.3*sin(q.x*0.8+vn(q*0.25)*3.0))-0.5);fq=smoothstep(0.03,0.01,w1)*smoothstep(0.45,0.7,vn(q*0.2+7.0));}
      vec3 alb=vec3(0.92,0.91,0.95)*(0.97+0.06*vn(L.xy*9.0+L.z*5.0));
      vec3 c=alb*(wr*qKEY*0.72+qAmb*1.2)+vec3(1.0,0.78,0.74)*ss*0.2+vec3(0.6,0.8,1.15)*ss*0.12+qEv*qFr*0.5+vec3(1.0,0.97,0.95)*(pow(qSb,18.0)*0.22+pow(qSb,80.0)*0.5);
      qC=mix(c*1.45,qGold*0.95,fq*0.6)+qRim*0.35;}
    if(id==1701||id==1708||id==1709){float sil=id==1708?1.0:0.0,fine=id==1709?1.0:0.0,und=step(0.25,qF)*(1.0-sil)*(1.0-fine),eng=max(step(0.15,qF)*step(qF,0.25)*(1.0-sil),fine),rib=step(0.15,qF)*sil;   // (v558 LM: 1709 the Oracle's armour and mask: the engraving at a fine scale)
      /* (v559 LM) a physically minded metal: the engraving and the hammered micro-surface tilt the normal (lit grooves, not painted), a
         roughness that varies over the plate, Schlick Fresnel, a normalized Blinn lobe (energy-conserving), the environment through the
         tilted normal, cavity and AO in the grooves and at the plate walls, a fine crystalline rime in the seams */
      vec3 nA=n;float gv=0.0,rg=0.16+0.2*vn(L.yz*4.0+L.x*2.6)+0.1*sil;
      if(uLow<0.5){vec3 hm=vec3(vn(L.xy*41.0+L.z*23.0),vn(L.zx*37.0+3.1),vn(L.yz*43.0+7.7))-0.5;nA=normalize(n+(hm-n*dot(hm,n))*(0.07+0.07*sil));   // (hammered / brushed)
        if(eng>0.5){float S=1.0+fine*6.0;vec2 q=(L.xy*1.8+L.z*vec2(0.9,-0.7))*S;float e0=lvEng(q),ex=lvEng(q+vec2(0.018,0.0)),ey=lvEng(q+vec2(0.0,0.018));vec2 gq=vec2(ex-e0,ey-e0)/0.018;
          vec3 gL=S*vec3(1.8*gq.x,1.8*gq.y,0.9*gq.x-0.7*gq.y),gW=normalize(uM0)*gL.x+normalize(uM1)*gL.y+normalize(uM2)*gL.z;gW-=nA*dot(gW,nA);float gl=length(gW);
          nA=normalize(nA+gW/(gl+1e-3)*(0.62-0.24*fine)*smoothstep(0.0,8.0*S,gl));gv=e0*(1.0-0.45*fine);}}
      float NV=max(0.001,dot(nA,uV)),NL=dot(nA,uLK),NH=max(0.0,dot(nA,qH)),VH=max(0.0,dot(uV,qH)),dif=max(NL,0.0)*qSh;
      vec3 R2=2.0*NV*nA-uV;float up2=dot(R2,uUP),hz2=up2-0.06;vec3 ev2=(up2>0.0?mix(vec3(0.44,0.54,0.7),vec3(0.98,1.04,1.14),pow(clamp(up2,0.0,1.0),1.2)):mix(vec3(0.24,0.32,0.48),vec3(0.12,0.18,0.32),clamp(-up2*2.5,0.0,1.0)))+vec3(0.45,0.8,1.08)*exp(-hz2*hz2/(0.003+rg*0.02))*0.55;
      float scr=0.0;if(uLow<0.5){vec2 sq=vec2(L.x*22.0+L.z*9.0,L.y*22.0-L.z*7.0);scr=smoothstep(0.03,0.0,abs(fract(sq.x+0.15*vn(sq*0.3))-0.5)-0.47)*step(0.72,vn(floor(sq*0.25)+3.0))*sil;}
      vec3 alb=mix(vec3(0.84,0.87,0.94),vec3(0.74,0.77,0.83),sil)*(und>0.5?0.66:1.0);vec3 F0=mix(vec3(0.56,0.61,0.7),vec3(0.7,0.73,0.78),sil);vec3 FS=F0+(1.0-F0)*pow(1.0-VH,5.0),FE=F0+(1.0-F0)*pow(1.0-NV,5.0)*(1.0-rg);
      float wall=smoothstep(0.38,0.5,edge)*(1.0-smoothstep(0.72,0.8,edge)),cav=(1.0-0.42*wall)*(1.0-0.5*gv)*qOc,sp=2.0/max(0.002,rg*rg*rg*rg)-2.0,nrm=(sp+8.0)/25.13;
      vec3 c=alb*(1.0-FE*0.55)*((0.08+0.74*dif)*qKEY*0.8+qAmb*1.05)*cav+FE*ev2*(0.55+0.25*(1.0-rg))*cav+vec3(0.98,1.0,1.02)*FS*nrm*pow(NH,sp)*dif*1.6*(1.0-0.5*gv)+qRim*0.4*cav;
      c*=1.0-0.15*scr;if(rib>0.5){float rb=abs(fract(L.z*9.0+L.x*2.0)-0.5);c*=0.62+0.45*smoothstep(0.1,0.3,rb);}
      if(eng>0.5)c+=mix(CY,WH,0.3)*gv*(0.05+0.28*qG2+0.1*qG+0.06*fine);   // (a faint cold light down the grooves)
      if(wall>0.01&&uLow<0.5){vec2 rq=L.xy*150.0+L.z*vec2(97.0,-71.0);float g1=vn(rq),g2=vn(rq*2.3+5.0),cov=smoothstep(0.42,0.72,g1*0.6+g2*0.4),spk=step(0.9,hs(floor(rq*1.6)))*pow(NH,24.0)*qSh;
        c=mix(c,vec3(0.8,0.9,1.04)*(0.42+0.6*qHm)*(0.75+0.5*g2)*1.15,wall*cov*0.7)+WH*spk*wall*1.4;}   // (granular rime with glints, not a smear)
      qC=mix(c*1.72,qGold,qEd*(1.0-und));}
    if(id==1702){float eng=step(0.15,qF);float ln=(1.0-uLow)*eng*smoothstep(0.06,0.02,abs(fract(L.x*5.0+L.z*4.0+0.6*sin(L.y*7.0))-0.5));qC=qGold*(1.0-ln*0.4)+CY*ln*(0.12+0.4*qG2)+CY*qG*0.05;}
    if(id==1703){float core=step(0.15,qF)*step(qF,0.25),icl=step(0.25,qF);vec3 rf=refract(-uV,n,0.76),p1=L*2.6+rf*0.9;
      float f1=abs(fract(dot(p1,vec3(0.71,0.52,0.33))*1.6)-0.5),f2=abs(fract(dot(p1,vec3(-0.3,0.8,0.5))*2.3)-0.5),frc=(smoothstep(0.035,0.0,f1)*step(0.45,vn(p1.xy*1.2))+smoothstep(0.03,0.0,f2)*step(0.6,vn(p1.yz*1.5+4.0)))*(1.0-uLow);
      float thin=pow(1.0-qNV,2.2),dep=clamp(qNV,0.0,1.0),w1=vn(p1.xy*1.7+p1.z);
      vec3 deep=mix(vec3(0.7,0.9,1.18),vec3(0.1,0.34,0.8),dep*0.85)*(0.55+0.45*clamp(qNL*0.5+0.6,0.0,1.0))*(0.85+0.3*w1);
      vec3 c=deep+WH*frc*0.3+CY*thin*0.6+vec3(1.0)*(qE0*qFr*0.9+pow(max(0.0,dot(n,qH)),200.0)*6.0*qSh)+WH*smoothstep(0.85,1.0,edge)*0.25+qRim*0.3;
      c+=WH*step(0.986,hs(floor(L.xy*55.0+L.z*40.0)+floor(qT*2.0)))*pow(qSb+0.2,3.0)*1.6*(1.0-uLow);
      if(core<0.5&&icl<0.5){vec3 fz=vec3(0.84,0.93,1.06)*((0.22+0.78*clamp((qNL+0.35)/1.35,0.0,1.0)*qSh)*qKEY*0.62+qAmb*1.15);c=mix(c,fz+c*0.3,0.5*(1.0-thin*0.6));}
      if(core>0.5)c=c*0.75+mix(CY,WH,0.35+0.25*dep)*(0.65+0.45*qG)*(0.75+0.25*sin(qT*2.0+L.z*3.0));
      if(icl>0.5)c=mix(c,vec3(0.85,0.95,1.08)*(0.5+0.7*qDif+0.4*qHm)+CY*thin*0.5,0.4);
      qC=c*1.05;}
    if(id==1704){float u=clamp(uKind+clamp(L.x,0.0,1.0)*clamp(uWear,0.0,0.5),0.0,1.0),ac=clamp(abs(L.y)*2.0,0.0,1.0);vec3 T=normalize(uM0);float th2=dot(T,qH)+0.15*sin(qT*1.3-u*9.0)-0.1,kk=sqrt(max(0.0,1.0-th2*th2)),ani=(pow(kk,16.0)*0.55+pow(kk,4.0)*0.15)*qSh;   // (uWear: the length of one link in the lock's 0..1, so the gradient runs smoothly through the links)
      float wr=clamp((qNL+0.55)/1.55,0.0,1.0)*mix(1.0,qSh,0.6);vec3 alb=mix(vec3(0.84,0.85,0.9),vec3(0.56,0.76,1.02),smoothstep(0.3,1.0,u));
      float cap0=step(uKind,0.0005),ha=atan(L.y,L.x+0.1),he=clamp((L.z-0.07)/0.275,-1.0,1.0),rdg=0.5+0.5*sin(ha*14.0+0.6*sin(he*3.0));   // (v559 LM, v559 LM2: on the hair cap the locks' ridges and grooves; no fine strands)
      alb*=mix(1.0,0.62+0.38*pow(rdg,0.6),cap0);ani*=mix(1.0,0.45+0.75*rdg,cap0);
      vec3 c=alb*(wr*qKEY*0.7+qAmb*1.25)+mix(vec3(1.0,0.98,0.96),vec3(0.8,0.95,1.15),u)*ani*(1.1+0.5*(1.0-ac))+qEv*qFr*0.35+CY*pow(1.0-qNV,1.5)*u*u*0.5+CY*ac*ac*0.12*u+vec3(0.6,0.9,1.2)*max(0.0,-qNL)*u*u*0.35;   // (light through the thin tips)
      qC=c*1.2+qRim*0.3;}
    if(id==1710){float ac=abs(edge*2.0-1.0),al=clamp(ao,0.0,1.0),fl=vn(vec2(al*9.0-qT*0.9+uKind*7.0,ac*1.7+uKind*3.0)),nh=max(0.0,dot(n,qH));   // (v559 LM2) the hair's satin ribbons (Gabriel's 988 satin recoloured: pearl to glacial ice): edge across the band 0..1, aux along it 0..1, the strip rewritten every frame (02fa hairRib)
      float wr=clamp((qNL+0.3)/1.3,0.0,1.0)*mix(1.0,qSh,0.7),sh=(pow(nh,40.0)*1.5+pow(nh,9.0)*0.35)*qSh;   // (a tight satin gloss and a broad soft sheen; the band's arch makes them run along it)
      vec3 alb=mix(vec3(0.9,0.92,0.97),vec3(0.42,0.7,1.04),clamp(smoothstep(0.12,0.95,al)*0.9+smoothstep(0.55,1.0,ac)*0.25,0.0,1.0));
      vec3 c=alb*(wr*qKEY*0.82+qAmb*0.95)+mix(vec3(1.0,1.0,1.02),vec3(0.78,0.93,1.2),al)*sh*(0.8+0.4*fl)+qEv*(0.12+qFr*0.6)+CY*pow(1.0-qNV,1.8)*(0.08+0.3*al)+vec3(0.45,0.8,1.2)*max(0.0,-qNL)*(0.1+0.35*al);   // (light through the thin satin)
      c+=mix(CY,WH,0.45)*smoothstep(0.74,0.98,ac)*(0.08+0.14*qG)*(0.7+0.3*fl)+CY*qG*0.05*(0.5+0.5*fl)+qRim*0.35;   // (a soft lit hem)
      qC=c*1.1+CY*qDE*2.0+WH*qDE*qDE;float a=1.0-0.3*smoothstep(0.9,1.0,ac);
      gl_FragColor=vec4(vec3(tone(qC.r),tone(qC.g),tone(qC.b))*a*uAlpha,a*uAlpha);return;}
    if(id==1705){float ins=step(0.25,qF),u=clamp(ao,0.0,1.0),fa=atan(L.y,L.x),fold=0.5+0.5*sin(fa*11.0+0.5),fd=mix(1.0,0.62+0.38*fold,smoothstep(0.1,0.7,u));
      vec3 T=vec3(0.0,0.0,1.0);float th2=dot(T,qH),kk=sqrt(max(0.0,1.0-th2*th2)),sat=pow(kk,30.0)*0.35*qSh;
      vec3 alb=mix(vec3(0.95,0.95,0.99),vec3(0.84,0.9,1.0),u*0.6)*(ins>0.5?0.7:1.0);
      vec3 c=alb*(clamp((qNL+0.4)/1.4,0.0,1.0)*qSh*qKEY*0.75+qAmb*1.2)*fd+vec3(0.95,0.97,1.0)*sat*fd+qEv*qFr*0.3+vec3(0.65,0.85,1.2)*pow(1.0-qNV,2.0)*0.15;
      if(qEd>0.01){vec2 q=vec2(fa*18.0,L.z*60.0);float em=smoothstep(0.25,0.1,abs(fract(q.x+0.3*sin(q.y))-0.5))*0.6+smoothstep(0.12,0.04,abs(fract(q.y*0.5)-0.5));c=mix(c*1.5,mix(qGold,qGold*0.6+CY*0.3,em*(1.0-uLow)),qEd);}
      qC=c*1.5+qRim*0.3;}
    if(id==1706){float fl=0.85+0.15*sin(qT*3.1+L.z*20.0);vec3 c=mix(SA*0.9+CY*0.5,CY*1.1,pow(qNV,1.5))*(0.9+0.6*qG)*fl+WH*pow(qNV,12.0)*0.9+vec3(1.0)*pow(max(0.0,dot(n,qH)),160.0)*4.0;qC=c;}
    qC+=CY*qDE*2.0+WH*qDE*qDE;
    gl_FragColor=vec4(vec3(tone(qC.r),tone(qC.g),tone(qC.b))*uAlpha,uAlpha);return;}
  /*</LV-MAT>*/
  /*<WP-MAT 1720..1739 (v561 WP: 02fb WEAPON_GL, the orbiting weapons). A standalone block (separate ifs, always returns). The pass carries the weapon's palette in uOcc[0..11].rgb (uNOcc 0: no occluders); a material's fraction picks its colour slot (fraction / 0.04). 1720 polished metal (the slot's colour as F0: steel, gold, bronze, copper), 1721 brushed or dark metal (rougher, cavities), 1722 lacquer and enamel (a deep coat, a clear-coat glint), 1723 crystal and glass (tinted depth through refraction, inner facets, a bright rim, sparkle), 1724 an emissive light (slot colour; brighter with uGlow2), 1725 wood and bamboo (grain along x), 1726 cord, cloth and leather wrap (a diagonal wrap), 1727 stone (grain, chips), 1728 pearl and porcelain (soft sheen, iridescence), 1729 a honed edge (bright, sharp highlight). Shared: a studio sky with a warm horizon strip, the key light, a cool rim; uGlow (the finisher ready) lights the edges and the light parts in slot 5's colour; uKind 1 a still menu render (no time drift)>*/
  if(id>=1720&&id<=1739){
    float wF=vA.x-float(id);int wS=int(floor(wF/0.04+0.5));vec3 wc=vec3(1.0);
    for(int i=0;i<12;i++){if(i==wS)wc=uOcc[i].rgb;}
    vec3 wl=uOcc[5].rgb;float wT=uKind>0.5?0.0:uTime,wG=clamp(uGlow,0.0,2.0),wG2=clamp(uGlow2,0.0,3.0);
    float wNV=max(0.001,dot(n,uV)),wNL=dot(n,uLK),wFr=pow(1.0-wNV,5.0),wHm=0.5+0.5*dot(n,uUP),wDif=max(wNL,0.0);
    vec3 wH=normalize(uLK+uV);float wNH=max(0.0,dot(n,wH));vec3 wR=2.0*wNV*n-uV;float wUp=dot(wR,uUP);
    vec3 wEv=wUp>0.0?mix(vec3(0.46,0.47,0.56),vec3(1.08,1.08,1.16),pow(clamp(wUp,0.0,1.0),0.7)):mix(vec3(0.34,0.29,0.26),vec3(0.13,0.11,0.13),clamp(-wUp*2.2,0.0,1.0));
    wEv+=vec3(1.05,0.96,0.82)*exp(-(wUp-0.08)*(wUp-0.08)/0.005)*0.7+vec3(1.2)*pow(max(dot(wR,uLS),0.0),40.0)*0.8;
    vec3 wK=vec3(1.38,1.3,1.2),wA=mix(vec3(0.17,0.15,0.22),vec3(0.52,0.54,0.64),wHm)*clamp(ao,0.3,1.0);
    float wRim=pow(1.0-wNV,2.6)*max(0.0,dot(n,uLR)+0.35);vec3 wC=vec3(0.0);
    if(id==1720||id==1721||id==1729){float rg=id==1721?0.46:id==1729?0.07:0.17;vec3 nA=n;
      if(uLow<0.5&&id==1721){vec3 hm=vec3(vn(L.xy*33.0+L.z*21.0),vn(L.zx*29.0+3.1),vn(L.yz*37.0+7.7))-0.5;nA=normalize(n+hm*0.14);}
      if(uLow<0.5&&id==1720){float br=vn(vec2(L.x*24.0,L.y*3.0+L.z*3.0));rg*=0.85+0.3*br;}
      float NV=max(0.001,dot(nA,uV)),NH=max(0.0,dot(nA,wH)),sp=2.0/max(0.003,rg*rg)-2.0;vec3 F0=wc,FE=F0+(1.0-F0)*pow(1.0-NV,5.0)*(1.0-rg);
      vec3 R2=2.0*NV*nA-uV;float up2=dot(R2,uUP);vec3 ev2=up2>0.0?mix(vec3(0.46,0.47,0.56),vec3(1.1,1.1,1.18),pow(clamp(up2,0.0,1.0),0.7)):mix(vec3(0.36,0.3,0.26),vec3(0.12,0.1,0.12),clamp(-up2*2.2,0.0,1.0));
      ev2+=vec3(1.05,0.96,0.82)*exp(-(up2-0.08)*(up2-0.08)/(0.004+rg*0.03))*0.85;
      float cav=1.0-0.35*smoothstep(0.35,0.55,edge)*(1.0-smoothstep(0.75,0.95,edge));
      wC=FE*ev2*(0.9-0.3*rg)*cav+wc*(0.1+0.4*wDif)*wK*0.45+vec3(1.0)*FE*pow(NH,sp)*(sp+8.0)/25.0*wDif*1.2+wc*wA*0.25+wRim*vec3(0.55,0.75,1.1)*0.35;
      if(id==1729)wC+=vec3(1.0)*smoothstep(0.85,1.0,edge)*0.35*(0.6+0.4*wDif);
      wC+=wl*smoothstep(0.7,1.0,edge)*wG*0.9;}
    if(id==1722){vec3 alb=wc;float coat=0.04+0.96*wFr;vec3 c=alb*(wDif*wK*0.85+wA*1.1);
      c+=vec3(1.0)*(coat*wEv*0.55+pow(wNH,260.0)*5.0*wDif+pow(wNH,40.0)*0.25*wDif);if(uLow<0.5)c*=0.94+0.06*vn(L.xy*60.0+L.z*40.0);
      wC=c+wRim*vec3(0.6,0.7,1.0)*0.25+wl*smoothstep(0.8,1.0,edge)*wG*0.6;}
    if(id==1723){vec3 rf=refract(-uV,n,0.72),p1=L*5.0+rf*1.3;float f1=abs(fract(dot(p1,vec3(0.71,0.52,0.33))*1.7)-0.5),f2=abs(fract(dot(p1,vec3(-0.3,0.8,0.5))*2.1)-0.5);
      float frc=(smoothstep(0.04,0.0,f1)+smoothstep(0.035,0.0,f2)*0.7)*(1.0-uLow),thin=pow(1.0-wNV,2.0),dep=clamp(wNV,0.0,1.0);
      vec3 deep=mix(wc*1.15+0.08,wc*0.35,dep*0.8)*(0.55+0.45*clamp(wNL*0.5+0.6,0.0,1.0));
      vec3 c=deep+vec3(1.0)*frc*0.25+mix(wc,vec3(1.0),0.6)*thin*0.65+vec3(1.0)*(wEv*wFr*0.9+pow(wNH,220.0)*6.0*wDif)+vec3(1.0)*smoothstep(0.85,1.0,edge)*0.3;
      if(uLow<0.5)c+=vec3(1.0)*step(0.993,hs(floor(L.xy*40.0+L.z*30.0)+floor(wT*2.0)))*pow(wDif+0.2,3.0)*1.1;
      wC=c+wl*(0.12*wG2+0.5*wG)*(0.6+0.4*sin(wT*3.0+L.x*9.0));}
    if(id==1724){float fl=0.85+0.15*sin(wT*4.0+L.x*13.0+L.y*7.0);wC=wc*(0.9+0.5*wG2+0.9*wG)*fl+mix(wc,vec3(1.0),0.7)*pow(wNV,6.0)*(0.5+0.4*wG);}
    if(id==1725){float gr=sin(L.x*95.0+vn(L.yz*14.0)*5.0)*0.5+0.5,nd=smoothstep(0.02,0.0,abs(fract(L.x*7.0)-0.5)-0.47);vec3 alb=wc*(0.82+0.2*gr)*(1.0-0.35*nd);
      wC=alb*(wDif*wK*0.9+wA*1.05)+vec3(1.0)*(pow(wNH,30.0)*0.18*wDif+wEv*wFr*0.25)+wRim*vec3(0.6,0.7,1.0)*0.15;}
    if(id==1726){float wr=abs(fract(L.x*42.0+atan(L.z,L.y)*0.9)-0.5),gv=smoothstep(0.05,0.18,wr);vec3 alb=wc*(0.6+0.45*gv);
      wC=alb*(clamp((wNL+0.3)/1.3,0.0,1.0)*wK*0.85+wA*1.1)+vec3(1.0)*pow(wNH,12.0)*0.12*gv*wDif+wRim*vec3(0.6,0.7,1.0)*0.12;}
    if(id==1727){float n1=vn(L.xy*13.0+L.z*7.0),n2=vn(L.yz*41.0+L.x*19.0),ck=smoothstep(0.03,0.0,abs(vn(L.xz*6.0+3.0)-0.5)-0.02)*(1.0-uLow);vec3 alb=wc*(0.78+0.3*n1)*(0.9+0.15*n2)*(1.0-0.45*ck);
      wC=alb*(wDif*wK*0.95+wA*1.0)+vec3(1.0)*pow(wNH,16.0)*0.06*wDif+wRim*vec3(0.6,0.7,1.0)*0.12;}
    if(id==1728){float ir=dot(n,uV);vec3 iri=0.5+0.5*cos(6.283*(vec3(0.0,0.33,0.67)+ir*1.3+L.x*0.6));vec3 alb=wc;
      wC=alb*(clamp((wNL+0.45)/1.45,0.0,1.0)*wK*0.8+wA*1.25)+mix(vec3(1.0),iri,0.35)*(wFr*0.8+pow(wNH,60.0)*1.6*wDif)+wEv*wFr*0.35;}
    wC+=wl*wG*wRim*0.6;wC*=1.22;
    gl_FragColor=vec4(vec3(tone(wC.r),tone(wC.g),tone(wC.b))*uAlpha,uAlpha);return;}
  /*</WP-MAT>*/
  /*<BB-BAS-MAT ids 1160..1199 (v478 BB: 20zva-eshra-gl.js (BAS3 kit, ESHRA_GL), 20zwa-thessarym-gl.js, 20zxa-gharaal-gl.js: the Basilica of the Veiled Eye's bosses). A standalone block before the chain (it always returns; SwiftShader mis-shades deep else-if chains), separate if blocks inside. Lit by BAS3's passes (YUG3's camera) in their arenas' light: the key's colour in uAmb, the ceiling slits' red rim in uRim. Patterns from the local position L / vA only.
     1160 calcite (heavy pale stone: mottled, grained, crust nodules, ochre dust in the hollows and on low faces, chipped bright edges; uFx its death: washed pale as it calcifies, or with uKind 1 greyed and settled); .1 a dorsal plate(local x along the body, y across, z up, its origin the top's centre: a closed eye carved across it, uSpill cracking it open red); .2 a ruined column(local x its axis 0..1: drums, flutes, an ochre band); .3 a calcite crystal(the node: clear-coated, a red heart lit by uGlow); .4 carved facets(ochre-stained seams at the facets' edges).
     1161 basalt (volcanic near-black grey, vesicles, a glassy sheen, ochre dust low); .1 a limb; .2 a brow plate (bevel-lit); .3 a slab (its top cracked and dusted).
     1162 an eye (local +x the gaze, +z its up: wet blood-red sclera with veins, a dark limbal ring, a hot fibred iris, a vertical slit pupil (uSpill its width 0..1), a wet cornea: key glint, window, fresnel, a catchlight toward the key; uGlow its heat, uKind 1 reeling (the pupil blown round, a swirl), uFx dead (dull, clouded)).
     1163 flesh (sockets, the lids' inner faces: wet pink-grey to red, veins, folds, a wet coat, warmth under it; uGlow inflamed). 1164 sinew (the dark flexible gaps: charcoal hide creased across its length, local x 0..1 along); .2 glossy black chitin.
     1165 a glowing seam (red light in a crack: uGlow its strength, a slow pulse). uGlow2 a blow's flash, uWear the part's seed. (round 2) uKind >= 2: the part is one of many placed in a group mesh (BAS3.group: its positions are not its own, so no fine grain from L; an eye reads its direction from edge / ao, sinew its length from edge); odd uKind: calcite settled grey in death / the eye reeling>*/
  if (id >= 1160 && id <= 1199) {
    float ndv0 = max(0.0, dot(n, uV)), tt = uTime, gl = clamp(uGlow, 0.0, 3.0), fl2 = clamp(uGlow2, 0.0, 1.0), dead = clamp(uFx, 0.0, 1.0), sd = uWear * 17.0, hm = dot(n, uUP), sub = vA.x - float(id), frs = pow(1.0 - ndv0, 5.0);
    vec3 a = vec3(0.7), emi = vec3(0.0); float rg = 0.6, cc = 0.0, cvv = 0.0, occ = 1.0, sss = 0.0;
    if (id == 1165) { float pu = 0.82 + 0.18 * sin(tt * 4.0 + L.x * 3.0 + L.y * 2.0 + sd), k = gl * pu * (1.0 - dead);
      vec3 c = mix(vec3(0.06, 0.014, 0.012), mix(vec3(0.9, 0.13, 0.06), vec3(1.7, 0.8, 0.48), smoothstep(0.6, 1.6, k)), clamp(k * 1.4, 0.0, 1.0)) + vec3(0.9, 0.22, 0.1) * pow(ndv0, 2.0) * k * 0.5;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 1162) { vec3 m0 = normalize(uM0), m1 = normalize(uM1), m2 = normalize(uM2), dn = normalize(L + vec3(1e-5)); if (uKind > 1.5) { float ey = edge * 2.0 - 1.0, ez = ao * 2.0 - 1.0; dn = vec3(sqrt(max(0.0, 1.0 - ey * ey - ez * ez)), ey, ez); }   /* (v478 BB round 2: an eye placed in a group carries its own direction in edge / ao) */ float front = smoothstep(-0.05, 0.3, dn.x), hot = clamp(gl, 0.0, 2.0);
      vec3 vl = uKind > 1.5 ? vec3(1.0, 0.0, 0.0) : vec3(dot(uV, m0), dot(uV, m1), dot(uV, m2)); vec2 q = dn.yz - vl.yz / max(vl.x, 0.3) * 0.1 * max(dn.x, 0.0);   // (the iris a little under the cornea)
      float rq = length(q), ang = atan(q.y, q.x), ir = 0.5, pw = mix(0.05, 0.32, clamp(uSpill, 0.0, 1.0)), slit = length(vec2(q.x / max(pw * ir, 0.012), q.y / (ir * 0.9)));
      if (mod(uKind, 2.0) > 0.5) slit = rq / (ir * 0.66);
      float iris = (1.0 - smoothstep(ir - 0.015, ir + 0.015, rq)) * front, pup = (1.0 - smoothstep(0.9, 1.08, slit)) * front;
      float s1 = vn(vec2(ang * 18.0, rq * 4.0)), s2 = vn(vec2(ang * 47.0 + 3.0, rq * 9.0)), fib = 0.6 + 0.3 * s1 + 0.25 * s2 * s2;
      vec3 ic = mix(vec3(1.05, 0.46, 0.18), vec3(0.6, 0.07, 0.05), smoothstep(0.08, ir, rq)) * fib; ic = mix(ic, vec3(1.35, 0.8, 0.45), smoothstep(0.75, 0.95, s2) * 0.45 * smoothstep(ir, 0.15, rq));
      ic = mix(ic, vec3(0.14, 0.015, 0.015), smoothstep(ir * 0.8, ir, rq) * 0.85);
      float rs = dn.x > 0.0 ? length(dn.yz) : 1.0, an2 = atan(dn.z, dn.y), vein = smoothstep(0.045, 0.0, abs(lbF(vec2(an2 * 2.4 + sd, rs * 3.2)) - 0.5)) * smoothstep(ir * 1.05, 0.95, rs);
      vec3 scl = mix(vec3(0.58, 0.14, 0.11), vec3(0.28, 0.045, 0.045), smoothstep(0.55, 1.0, rs)); scl = mix(scl, vec3(0.2, 0.02, 0.03), vein * 0.6);
      float lit = 0.45 + 0.55 * max(0.0, dot(n, uLK)); scl *= lit * (uAmb * 0.42 + 0.16); ic *= (0.55 + 0.45 * lit) * (uAmb * 0.45 + 0.2);
      vec3 c = mix(scl, ic, iris); vec3 pc = vec3(0.02, 0.004, 0.004) + vec3(0.9, 0.2, 0.08) * hot * 0.18; c = mix(c, pc, pup);
      if (mod(uKind, 2.0) > 0.5) { float sp = smoothstep(0.1, 0.0, abs(fract(ang / 6.2832 * 2.0 + rq * 3.5 - tt * 1.3) - 0.5)) * pup; c = mix(c, vec3(0.6, 0.12, 0.08), sp * 0.6); }
      c += vec3(1.5, 0.85, 0.5) * (1.0 - smoothstep(0.15, 0.6, slit)) * front * smoothstep(0.25, 1.0, hot) * 0.6 + vec3(1.0, 0.28, 0.12) * hot * (0.25 * iris + 0.1);
      vec3 rr3 = reflect(-uV, n); vec2 lk2 = normalize(vec2(dot(uLK, m1), dot(uLK, m2)) + vec2(1e-4));
      c += vec3(1.0, 0.9, 0.88) * frs * 0.45 + vec3(1.0) * (pow(max(0.0, dot(rr3, uLK)), 320.0) * 2.6 + pow(max(0.0, dot(rr3, uLK)), 34.0) * 0.28 + smoothstep(0.95, 0.985, dot(rr3, uLS)) * 0.3);
      c += vec3(1.0) * smoothstep(0.1, 0.055, length(dn.yz - lk2 * 0.4)) * front * 0.9 * (1.0 - dead) + vec3(1.0, 0.9, 0.85) * smoothstep(0.05, 0.025, length(dn.yz + lk2 * 0.33)) * front * 0.35;
      c = mix(vec3(0.16, 0.03, 0.03) * (uAmb * 0.4 + 0.2), c, front); c += vec3(1.0) * fl2 * 0.3; c = mix(c, vec3(0.42, 0.37, 0.34) * (0.4 + 0.5 * lit), dead * 0.85);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 1160) { vec3 q = L * 1.7 + sd; float grp = step(1.5, uKind), alt = step(0.5, mod(uKind, 2.0)), w1 = lbF(q.xy + q.z * 0.6), w2 = mix(vn(q.yz * 4.3 + q.x * 1.7), 0.5, grp * 0.6), gr = mix(vn(L.xy * 23.0 + L.z * 11.0 + sd), 0.5, grp), nod = smoothstep(0.8, 0.9, vn(L.xz * 6.0 + L.y * 3.0 + sd * 1.3)) * (1.0 - uLow) * (1.0 - grp);   // (v478 BB round 2: uKind 2 a part placed in a group (its positions not its own): no fine grain; odd uKind: settled grey in death)
      float eW = edge, aO = ao; if (sub > 0.05 && sub < 0.25) { eW = sub < 0.15 ? smoothstep(0.86, 1.0, max(abs(edge * 2.0 - 1.0), abs(ao * 2.0 - 1.0))) : 0.0; aO = 1.0; }   // (.1 and .2 carry their own coordinates in edge / ao)
      a = mix(vec3(0.78, 0.75, 0.66), vec3(0.95, 0.93, 0.86), w1) * (0.9 + 0.12 * w2) * (0.94 + 0.08 * gr); rg = 0.62 + 0.2 * w2; cvv = nod * 0.35 + smoothstep(0.55, 0.85, vn(L.xy * 9.0 + sd)) * 0.1 * (1.0 - grp);
      float dustK = clamp(smoothstep(0.3, -0.4, hm) * 0.5 + (1.0 - aO) * 0.6 + smoothstep(0.62, 0.8, w2) * 0.25, 0.0, 1.0); a = mix(a, vec3(0.66, 0.56, 0.38), dustK * 0.3);
      a = mix(a, vec3(0.98, 0.96, 0.9), smoothstep(0.55, 0.95, eW) * 0.45);
      /* .1 a dorsal plate's top: edge across it 0..1, ao back to front 0..1 (the 2D's own coordinates): the carved closed eye, its three lashes; uSpill opens it red */
      if (sub > 0.05 && sub < 0.15) { float qa = edge, sa = ao, top = smoothstep(0.55, 0.8, hm), op = clamp(uSpill, 0.0, 1.0), inE = step(0.24, qa) * step(qa, 0.76), b = sin(clamp((qa - 0.24) / 0.52, 0.0, 1.0) * 3.1416);
        float up = 0.5 + 0.2 * b, lo = 0.5 - (0.06 + 0.16 * op) * b, gU = smoothstep(0.035, 0.0, abs(sa - up)) * inE, gL = smoothstep(0.03, 0.0, abs(sa - lo)) * inE * 0.6, lash = 0.0;
        for (int i = 0; i < 3; i++) { float lq = 0.36 + float(i) * 0.14, s0 = 0.5 + 0.2 * sin((lq - 0.24) / 0.52 * 3.1416), tl = clamp((sa - s0) / 0.11, 0.0, 1.0), lqq = lq + (lq - 0.5) * 0.3 * tl; lash = max(lash, smoothstep(0.014, 0.0, abs(qa - lqq)) * step(s0, sa) * step(sa, s0 + 0.11)); }
        float slitE = step(lo, sa) * step(sa, up) * inE * step(0.02, op); cvv += (gU + gL + lash * 0.7) * top * 0.9; a = mix(a, vec3(0.98, 0.96, 0.9), smoothstep(0.04, 0.0, abs(sa - up - 0.04)) * inE * top * 0.35);
        a = mix(a, vec3(0.2, 0.06, 0.05), slitE * top); emi += vec3(1.1, 0.2, 0.1) * slitE * top * op * (0.6 + 0.4 * sin(tt * 2.2 + sd)) * exp(-(qa - 0.5) * (qa - 0.5) / 0.03); }
      /* .2 a ruined column: edge along it 0..1, ao round it 0..1: drums, twelve flutes, an ochre band */
      if (sub > 0.15 && sub < 0.25) { float fl = abs(fract(ao * 12.0) - 0.5), dr = abs(fract(edge * 6.0) - 0.5); cvv += smoothstep(0.16, 0.02, fl) * 0.35 + smoothstep(0.06, 0.0, dr) * 0.55;
        a = mix(a, vec3(0.98, 0.96, 0.9), smoothstep(0.1, 0.05, dr) * smoothstep(0.0, 0.03, dr) * 0.3); a = mix(a, vec3(0.63, 0.52, 0.33), step(0.14, edge) * step(edge, 0.2) * 0.75); }
      if (sub > 0.35) { float sm = smoothstep(0.93, 1.0, edge); a = mix(a, vec3(0.74, 0.66, 0.5), sm * 0.35); cvv += sm * 0.12; }   // (.4 carved facets: faint ochre-stained seams between the blocks)
      if (sub > 0.25 && sub < 0.35) { a = mix(vec3(0.9, 0.89, 0.86), vec3(1.0, 1.0, 0.98), pow(ndv0, 1.5)); rg = 0.12; cc = 0.8; emi += vec3(1.0, 0.22, 0.12) * gl * 0.12 * pow(ndv0, 4.0) * smoothstep(0.5, 0.95, ao) * (0.8 + 0.2 * sin(tt * 6.0)); }   // (.3 the node's crystal: white calcite, a faint red heart at its root)
      if (dead > 0.0) { if (alt > 0.5) a = mix(a, vec3(0.6, 0.59, 0.55), dead * 0.75); else a = mix(a, vec3(0.95, 0.94, 0.9), dead * 0.55); } }
    if (id == 1161) { vec3 q = L * 2.1 + sd; float w1 = lbF(q.xy + q.z), w2 = vn(q.xz * 6.0 + q.y * 2.0), ves = smoothstep(0.74, 0.86, vn(L.xy * 14.0 + L.z * 9.0 + sd)) * (1.0 - uLow) * (1.0 - step(1.5, uKind));
      a = mix(vec3(0.1, 0.1, 0.115), vec3(0.2, 0.2, 0.23), w1) * (0.85 + 0.25 * w2); rg = 0.46 + 0.25 * w2; cc = 0.14; cvv = ves * 0.6;
      a = mix(a, vec3(0.34, 0.34, 0.38), smoothstep(0.86, 1.0, edge) * 0.28);
      float dustK = clamp(smoothstep(0.2, -0.5, hm) * 0.4 + (1.0 - ao) * 0.5 + smoothstep(0.9, 0.2, L.z) * 0.3, 0.0, 1.0); a = mix(a, vec3(0.42, 0.36, 0.25), dustK * 0.35);
      if (sub > 0.05 && sub < 0.15) a *= 1.12;
      if (sub > 0.15 && sub < 0.25) { a = mix(a, vec3(0.3, 0.3, 0.34), 0.3); cc = 0.3; }
      if (sub > 0.25) { float ck = smoothstep(0.03, 0.0, abs(lbF(L.xy * 1.6 + sd) - 0.5)) * step(0.5, hm); cvv += ck * 0.8; a = mix(a, vec3(0.5, 0.43, 0.3), smoothstep(0.55, 0.8, vn(L.xy * 2.0 + sd)) * step(0.5, hm) * 0.35); } }
    if (id == 1163) { vec3 q = L * 6.0 + sd; float w1 = lbF(q.xy + q.z), w2 = vn(q.yz * 3.0), vein = smoothstep(0.05, 0.0, abs(lbF(L.xz * 5.0 + L.y * 2.0 + sd) - 0.5)), fold = smoothstep(0.6, 0.9, vn(vec2(atan(L.z, L.y) * 4.0, L.x * 9.0)));
      a = mix(vec3(0.55, 0.3, 0.28), vec3(0.74, 0.46, 0.42), w1) * (0.85 + 0.2 * w2); a = mix(a, vec3(0.42, 0.08, 0.08), clamp(vein * 0.5 + gl * 0.25, 0.0, 1.0)); rg = 0.3; cc = 0.75; cvv = fold * 0.35; sss = 1.0; }
    if (id == 1164) { if (sub > 0.15) { float w = vn(L.xy * 8.0 + L.z * 5.0 + sd); a = vec3(0.045, 0.045, 0.055) * (0.85 + 0.3 * w); rg = 0.2; cc = 0.65; }
      else { float ax = uKind > 1.5 ? edge : L.x, cr = abs(fract(ax * 7.0 + 0.15 * vn(L.yz * 4.0 + sd)) - 0.5), crease = smoothstep(0.12, 0.0, cr); a = mix(vec3(0.14, 0.135, 0.155), vec3(0.24, 0.235, 0.27), vn(L.xy * 5.0 + sd)); cvv = crease * 0.7; rg = 0.48; cc = 0.25; a = mix(a, vec3(0.33, 0.31, 0.37), smoothstep(0.7, 1.0, edge) * 0.3); } }
    // ---- the shared light: the key with soft shadows, the dark vault above, the pale flagstones' warm bounce below, the slits' red rim from behind
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0) * oSH, wrap = max(0.0, (ndl0 + 0.5) / 1.5) * mix(1.0, oSH, 0.7);
    vec3 key = uAmb, sky = vec3(0.07, 0.06, 0.07), gnd = vec3(0.44, 0.39, 0.31), ambC = mix(gnd, sky, 0.5 + 0.5 * hm) * (0.5 + 0.5 * occ);
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw2 = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw2) * (pw2 + 2.0) / 8.0 * ndl;
    vec3 rr = reflect(-uV, n); float ru = dot(rr, uUP);
    vec3 envC = mix(gnd * 0.5, sky * 1.4, smoothstep(-0.3, 0.45, ru)) + uRim * 0.12 * smoothstep(0.1, 0.5, ru) * (1.0 - smoothstep(0.6, 0.9, ru)) / (1.0 + rg * 4.0) + key * 0.8 * smoothstep(0.85, 0.97, dot(rr, uLS)) / (1.0 + rg * 5.0);
    vec3 Fr = vec3(0.04) + vec3(0.96) * frs * (1.0 - rg * 0.6);
    vec3 col = a * (mix(ndl, wrap, 0.35 + 0.4 * sss) * key + ambC) + envC * Fr * occ * 0.55 / (1.0 + rg * 1.2) + spec * key * 0.07;
    if (sss > 0.0) col += vec3(0.6, 0.12, 0.08) * sss * pow(1.0 - ndv0, 1.5) * (0.3 + 0.4 * wrap) * key * 0.4;
    if (cc > 0.0) col += cc * (pow(nh, 140.0) * 0.8 * ndl * key + (0.04 + 0.96 * frs) * envC * 0.5) * occ;
    col += pow(1.0 - ndv0, 2.6) * max(0.0, dot(n, uLR) + 0.25) * uRim * 0.32 * occ + a * max(0.0, -hm) * gnd * 0.45 * occ;
    col *= 1.0 - min(0.8, cvv * 0.55 + (1.0 - occ) * 0.45);
    col += emi + vec3(1.0, 0.97, 0.92) * fl2 * (0.22 + 0.45 * pow(1.0 - ndv0, 2.0));
    if (dead > 0.0 && id != 1160) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.85, 0.83, 0.8), dead * 0.6); }
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</BB-BAS-MAT>*/
  /*<CB-COL-MAT ids 1350..1399 (v481 CB: 20zqa-grisaille-gl.js (COL3 kit, GRISAILLE_GL), 20zra-xelvara-gl.js, 20zsa-chromatica-gl.js: the Sea of Fallen Colours' bosses). A standalone block before the chain (it always returns; SwiftShader mis-shades deep else-if chains), separate if blocks inside. Lit by COL3's passes (YUG3's camera, or a fight's own view) in their arenas' light: the key's colour in uAmb, the rim in uRim. uKind >= 2: a part placed in a group mesh (its positions not its own: patterns from edge / ao only); odd uKind its special state. uGlow2 a blow's flash.
     (v481 CB round 2) The bosses lit and shaded as Rift 03's (DA/DB blocks): albedo, roughness, clear coat, cavity, the pass's occluder spheres (occlusion, soft key shadows), a sky / bounce ambient and a reflected environment, light through, the rim, normal detail from noise; crystal, glass, gel and eyes their own (refracted depths, fire, catchlights). Each id's attributes are described where it is shaded below.
     1365 the third ring (edge along an arc 0..1, ao its index + 0.9 x across): pale grey arcs filling white (uSpill, uWear, uGlow the three fills), a glow at each filling head>*/
  if (id >= 1350 && id <= 1399) {
#define CBHUE(h) ((h) < 0.5 ? vec3(1.0, 0.36, 0.48) : (h) < 1.5 ? vec3(1.0, 0.62, 0.26) : (h) < 2.5 ? vec3(1.0, 0.89, 0.48) : (h) < 3.5 ? vec3(0.37, 0.88, 0.63) : (h) < 4.5 ? vec3(0.31, 0.72, 1.0) : vec3(0.69, 0.49, 1.0))
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), tt = uTime, gl = clamp(uGlow, 0.0, 3.0), fl2 = clamp(uGlow2, 0.0, 1.5), sub = vA.x - float(id), frs = pow(1.0 - ndv0, 5.0), hm = dot(n, uUP);
    float ndl0 = dot(n, uLK), wrapL = max(0.0, (ndl0 + 0.45) / 1.45), nh = max(0.0, dot(n, normalize(uLK + uV))), kN = clamp(uAmb.r / 1.75, 0.6, 1.3);
    vec3 WH = vec3(1.0), hq = normalize(uLK + uV), rr0 = reflect(-uV, n); float ru0 = dot(rr0, uUP), nh0 = nh;
    /* (round 2: lit as Rift 03's bosses: the key's colour in uAmb, a sky from the rim's colour, the arena's own bounce from below) */
    vec3 sky = uRim * 0.16 + vec3(0.12, 0.12, 0.15), gnd = (id < 1355 ? vec3(0.42, 0.41, 0.42) : id < 1360 ? vec3(0.16, 0.34, 0.42) : vec3(0.18, 0.12, 0.26)) * dot(uAmb, vec3(0.33));
    vec3 env0 = mix(gnd * 0.8, sky * 1.7, smoothstep(-0.35, 0.4, ru0)) + uAmb * 0.9 * smoothstep(0.86, 0.97, dot(rr0, uLS));
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0), F0m = vec3(0.04); float rg = 0.5, cc = 0.0, cvv = 0.0, occ = 1.0, met = 0.0, dsat = 0.0;
    /* ---- 1351 the prism-shell: real crystal (refracted depths: veils, fracture planes, inclusions; fire at grazing angles; chipped frosted facet rims; caustic glints) ---- */
    if (id == 1351) {
      vec3 m0 = normalize(uM0), m1 = normalize(uM1), m2 = normalize(uM2), vl = normalize(vec3(dot(uV, m0), dot(uV, m1), dot(uV, m2)) + vec3(1e-5)); float hr = clamp(uSpill, 0.0, 1.3), rimH = 0.0;
      if (hr > 0.02) { float al2 = dot(L, vl); vec3 pr = L - vl * al2, b1 = normalize(cross(vl, vec3(0.0, 0.0, 1.0)) + vec3(1e-4, 0.0, 0.0)), b2 = cross(vl, b1); float d = length(pr), an = atan(dot(pr, b2), dot(pr, b1)), jr = hr * (1.0 + 0.16 * sin(an * 11.0) + 0.08 * sin(an * 5.0 + 1.3));
        if (al2 > -0.4 && d < jr) discard; rimH = exp(-(d - jr) * (d - jr) / 0.0081) * step(-0.4, al2); }
      if (sk == 0 && dot(normalize(vN), uV) < -0.02) { vec3 ci = vec3(0.05, 0.045, 0.08) + CBHUE(floor(ao + 0.001)) * 0.16 * (0.5 + 0.5 * vn(L.xy * 3.0 + tt * 0.3)) + vec3(0.6, 0.5, 1.0) * 0.12 * gl; gl_FragColor = vec4(vec3(tone(ci.r), tone(ci.g), tone(ci.b)) * uAlpha, uAlpha); return; }   // (the inside, seen through the hole)
      if (sk == 1) { vec3 cm = vec3(0.025, 0.02, 0.04) + env0 * 0.2 * pow(1.0 - ndv0, 3.0) + WH * pow(nh0, 120.0) * 0.6 * max(0.0, ndl0); gl_FragColor = vec4(vec3(tone(cm.r), tone(cm.g), tone(cm.b)) * uAlpha, uAlpha); return; }
      float hu = floor(ao + 0.001), alc = clamp((ao - hu) / 0.9, 0.0, 1.0), thK = clamp(uFx, 0.0, 1.0), litN = uKind, glw = 0.0, drn = 0.0; vec3 hc = CBHUE(hu);
      if (thK > 0.01) { if (hu < litN - 0.5) glw = (abs(hu - (litN - 1.0)) < 0.5 ? 0.6 + 0.3 * sin(tt * 12.0) : 0.35) * thK; else drn = 0.85 * thK; }
      hc = mix(hc, vec3(0.5, 0.49, 0.54), drn);
      /* (round 3) .3 the break's cavity (edge its depth: 0 the broken rim .. 1 behind the heart): crystal walls lit white-hot from the heart below, fracture lines glowing */
      if (sk == 3) { float dp = clamp(edge, 0.0, 1.0), fl = 0.8 + 0.2 * sin(tt * 6.0 + dp * 5.0), fz = smoothstep(0.045, 0.0, abs(vn(L.xy * 5.0 + L.z * 3.0) - 0.5));
        vec3 cv = mix(hc * 0.4 + vec3(0.06, 0.05, 0.1), vec3(2.3, 2.2, 2.5), pow(dp, 1.5)) * fl + mix(hc, WH, 0.5) * fz * (0.7 + dp) + env0 * pow(1.0 - ndv0, 4.0) * 0.3 + WH * fl2 * 0.3;
        gl_FragColor = vec4(vec3(tone(cv.r), tone(cv.g), tone(cv.b)) * uAlpha, uAlpha); return; }
      vec3 rf = refract(-uV, n, 0.66), q0 = L * 1.25; float inc = 0.0, frc = 0.0, cld = 0.0;
      for (int k = 0; k < 3; k++) { vec3 q = q0 + rf * (0.25 + 0.45 * float(k)); cld += smoothstep(0.58, 0.92, vn(q.xy * 2.1 + q.z * 1.7 + float(k) * 3.1)) * 0.33; frc += smoothstep(0.035, 0.0, abs(vn(q.yz * 1.4 + q.x * 0.9 + 7.0) - 0.5)) * 0.4; inc += step(0.965, vn(q.xz * 13.0 + q.y * 9.0 + float(k) * 5.0)) * 0.5; }
      float thr = 0.5 + 0.5 * dot(rf, -uLK), run = 0.0; for (int q = 0; q < 2; q++) { float pos = mod(tt * 0.26 + float(q) * 0.55, 1.25) - 0.12, dd = alc - pos; run += exp(-dd * dd / 0.012); }
      vec3 deep = hc * hc * (0.16 + 0.42 * thr) * (1.0 - 0.5 * drn) + hc * (0.06 + gl * 0.14 + run * (0.12 + gl * 0.18) + glw * 1.3);
      deep = mix(deep, vec3(0.75, 0.75, 0.8) * (0.25 + 0.3 * thr), cld * 0.55) + WH * frc * (0.12 + 0.3 * thr) + mix(hc, WH, 0.5) * inc * (0.4 + 0.6 * thr);
      deep += (0.5 + 0.5 * cos(6.2832 * (dot(rf, vec3(2.3, 1.7, 3.1)) + vec3(0.0, 0.33, 0.67)))) * pow(1.0 - ndv0, 3.0) * 0.22 * (1.0 - drn);
      float fr = 0.05 + 0.95 * pow(1.0 - ndv0, 4.0), spk = pow(vn(L.xy * 38.0 + L.z * 29.0 + floor(tt * 3.0) * 1.7), 24.0) * 4.0 * smoothstep(-0.1, 0.5, ndl0);
      vec3 c = deep * (1.0 - fr) + env0 * fr * 1.1 + uAmb * (pow(nh0, 220.0) * 3.0 + pow(nh0, 30.0) * 0.1) + mix(hc, WH, 0.6) * spk;
      float chip = smoothstep(0.8, 0.96, edge + 0.22 * (vn(L.xz * 14.0 + L.y * 9.0) - 0.5));
      c = mix(c, (vec3(0.78, 0.78, 0.82) * (0.35 + 0.65 * max(0.0, ndl0)) + vec3(0.12)) * uAmb * 0.55, chip * 0.75) + WH * smoothstep(0.94, 0.99, edge) * 0.25 * max(0.0, ndl0);
      float crv = abs(lbF(L.xy * 1.4 + L.z * 0.7 + 3.0) - 0.5), cr = smoothstep(0.03, 0.0, crv) * max(step(0.74, vn(L.xz * 0.9 + 3.0)), step(0.3, vn(L.yz * 1.1 + 7.0)) * clamp(uWear, 0.0, 1.0)) * (1.0 - uLow * 0.5);
      c = mix(c, vec3(0.03, 0.03, 0.05), cr * 0.85) + WH * smoothstep(0.07, 0.03, crv) * step(0.03, crv) * sign(cr) * 0.35;
      /* (round 3) its inner glow in its stolen hues: lit from within, brighter at the facet rims, the chips and the fracture planes and cracks, pulsing gently; blazing in the theft, drained grey as it dies */
      float pul = 0.75 + 0.25 * sin(tt * 2.2 + alc * 3.0), lv = (1.0 - drn * 0.9) * pul; vec3 hg = mix(hc, WH, 0.42);
      c += mix(hc, WH, 0.12) * (0.45 + 0.3 * gl + 0.35 * thK) * lv + hg * (frc * 0.6 + chip * 0.45 + smoothstep(0.86, 0.99, edge) * 0.4 + cr * 0.7) * lv + hc * glw * 0.9;
      if (sk == 2) c += hg * (0.35 + 1.1 * smoothstep(0.75, 1.0, edge)) * (0.8 + 0.2 * sin(tt * 5.0));   /* (.2 a broken shard: its thick fractured edges white-hot from the heart) */
      c += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.45 + (WH * 0.8 + hc * 0.6) * rimH * 1.4 + WH * fl2 * 0.3;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    /* ---- 1353 the heart: a white-hot crystal, fire inside, its facet rims running through the hues ---- */
    if (id == 1353) { float hi = mod(floor(ao * 8.0 + 0.5) + floor(tt * 3.0), 6.0); vec3 hc = CBHUE(hi), rf = refract(-uV, n, 0.6); float fire = vn(L.xy * 4.0 + rf.xy * 2.0 + vec2(tt * 0.7, 0.0));
      float fct = 0.35 + 0.65 * pow(abs(dot(n, normalize(uV * 0.6 + uLK * 0.4 + uUP * 0.3))), 3.0);   /* (round 3: each facet its own brightness, so the cut reads) */
      vec3 c = mix(vec3(0.75, 0.7, 0.9), vec3(1.7, 1.6, 1.85), fire) * (0.6 + 0.35 * gl) * fct + hc * smoothstep(0.7, 1.0, edge) * 1.6 + (0.5 + 0.5 * cos(6.2832 * (dot(rf, vec3(3.0, 2.0, 1.0)) + vec3(0.0, 0.33, 0.67)))) * pow(1.0 - ndv0, 2.0) * 1.1 + WH * pow(nh0, 160.0) * 3.0;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    /* ---- 1352 a stalked eye, wet: a yellowed veined white, a fibrous iris with its ring of stolen hues, a dark limbal ring, a wide barred pupil (uSpill its share), two catchlights ---- */
    if (id == 1352) { float ey = edge * 2.0 - 1.0, bk = step(1.5, ao), ez = (ao - bk * 2.0) * 2.0 - 1.0; vec3 dn = vec3(sqrt(max(0.0, 1.0 - ey * ey - ez * ez)) * (bk > 0.5 ? -1.0 : 1.0), ey, ez); if (uKind < 1.5) dn = normalize(L + vec3(1e-5));
      float front = smoothstep(-0.05, 0.3, dn.x), rq = length(dn.yz), ang = atan(dn.z, dn.y), ir = 0.58, iris = (1.0 - smoothstep(ir - 0.03, ir + 0.005, rq)) * front, pr = ir * clamp(uSpill, 0.1, 0.8);
      float pup = (1.0 - smoothstep(pr * 0.9, pr * 1.05, length(vec2(dn.y * 0.62, dn.z * 1.35)))) * front, lit = 0.3 + 0.7 * max(0.0, dot(n, uLK));
      float vei = smoothstep(0.07, 0.0, abs(vn(dn.yz * 6.0 + vec2(dn.x * 3.0, 3.0)) - 0.5)) * smoothstep(0.45, 0.95, rq) * (1.0 - iris);
      vec3 scl = mix(vec3(0.66, 0.62, 0.52), vec3(0.92, 0.89, 0.8), smoothstep(-0.3, 0.6, dn.x)) * (1.0 - 0.45 * vei) + vec3(0.42, 0.05, 0.05) * vei;
      float sa = mod(ang + tt * 0.6 + 6.2832, 6.2832) / 1.0472, fib = 0.62 + 0.38 * sin(ang * 46.0 + vn(vec2(ang * 4.0, rq * 10.0)) * 6.0); vec3 hc = CBHUE(floor(sa));
      vec3 irc = mix(vec3(0.75, 0.72, 0.7), vec3(0.32, 0.3, 0.36), smoothstep(ir * 0.3, ir, rq)) * fib; irc = mix(irc, hc * (0.6 + 0.6 * fib), exp(-(rq - ir * 0.74) * (rq - ir * 0.74) / (ir * ir * 0.014)) * 0.9); irc = mix(irc, vec3(0.04, 0.035, 0.05), smoothstep(ir * 0.84, ir, rq) * 0.9);
      vec3 c = mix(scl * lit * uAmb * 0.62 + 0.03, irc * (0.45 + 0.55 * lit) * (0.95 + 0.35 * gl), iris); c = mix(c, vec3(0.008, 0.006, 0.012), pup);
      if (mod(uKind, 2.0) > 0.5) { float sp = smoothstep(0.12, 0.0, abs(fract(ang / 6.2832 * 2.3 + rq * 2.5 - tt * 1.5) - 0.5) - 0.33) * front; c = mix(mix(c, irc, pup), vec3(0.56, 0.54, 0.66), sp * smoothstep(0.75, 0.6, rq)); }
      vec3 h2 = normalize(uV + uLK * 0.6 + uUP * 0.5); c += WH * (pow(nh0, 260.0) * 3.2 + pow(max(0.0, dot(n, h2)), 140.0) * 1.3) + env0 * pow(1.0 - ndv0, 3.0) * 0.55 + uRim * pow(1.0 - ndv0, 3.0) * 0.3 + hc * gl * 0.12 * iris;
      c = mix(c, vec3(0.5, 0.52, 0.56) * (0.4 + 0.5 * lit), clamp(uFx, 0.0, 1.0) * 0.75) + WH * fl2 * 0.3;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    /* ---- 1355 the star-jelly's bell (.0 the dome and its frill: edge 0 crown .. 1 the rim, over 1 the frill; ao round it. .1 / .2 a lappet's outer / inner face):
       deep indigo gel faked opaque: light through its thin rim, a nebula of stars inside at two depths, radial canals and the ring canal (light running down them), four gonads round the crown, a wet sheen ---- */
    if (id == 1355) { float v = edge, lon = ao * 6.2832, dthK = mod(uKind, 2.0) > 0.5 ? clamp(uFx, 0.0, 1.0) : 0.0, seal = mod(uKind, 2.0) > 0.5 ? 0.0 : clamp(uFx, 0.0, 1.0), sp2 = uSpill;
      vec3 fc = sp2 < 0.5 ? vec3(1.0, 0.7, 0.28) : sp2 < 1.5 ? vec3(0.37, 0.94, 1.0) : sp2 < 2.5 ? vec3(0.96, 0.95, 1.0) : vec3(0.0), rf = refract(-uV, n, 0.75);
      float thin = sk == 0 ? smoothstep(0.3, 1.05, v) : 0.85; vec2 uq = sk == 0 ? vec2(ao * 10.0, v * 3.2) : vec2(edge * 2.0, ao * 2.0 + sub * 7.0);
      float neb = 0.0, st = 0.0; for (int k = 0; k < 2; k++) { vec2 q = uq + rf.xy * (0.6 + 0.8 * float(k)) + float(k) * 3.7; neb += lbF(q * 0.9 + vec2(tt * 0.03, 0.0)) * 0.6; vec2 qi = floor(q * 9.0); st += step(0.965, hs(qi)) * smoothstep(0.35, 0.0, length(fract(q * 9.0) - 0.5)) * (0.6 + 0.4 * sin(tt * 3.0 + hs(qi + 3.0) * 30.0)); }
      vec3 nebC = mix(vec3(0.3, 0.12, 0.6), vec3(0.2, 0.55, 0.95), smoothstep(0.35, 0.75, neb)) * smoothstep(0.3, 0.8, neb);
      float can = sk == 0 ? smoothstep(0.07, 0.0, abs(fract(ao * 16.0 + 0.5) - 0.5)) * smoothstep(0.12, 0.4, v) * (1.0 - smoothstep(0.95, 1.0, v)) : 0.0, ring = sk == 0 ? exp(-pow((v - 0.9) / 0.025, 2.0)) : 0.0, flow = 0.55 + 0.45 * sin(v * 18.0 - tt * 3.0);
      float gon = sk == 0 ? smoothstep(0.05, 0.0, abs(v - 0.3 - 0.07 * cos(lon * 4.0)) - 0.025) * smoothstep(0.25, 0.7, abs(sin(lon * 2.0))) : 0.0, fres = pow(1.0 - ndv0, 2.2);
      float frl = sk == 0 ? smoothstep(1.0, 1.04, v) : 0.0, frE = smoothstep(1.16, 1.26, v);
      vec3 body = mix(vec3(0.04, 0.04, 0.14), vec3(0.15, 0.13, 0.4), thin), sss = mix(vec3(0.5, 0.36, 1.0), vec3(0.35, 0.9, 1.0), smoothstep(0.2, 0.9, v));
      vec3 c = body * (0.3 + 0.5 * max(0.0, ndl0)) * uAmb * 0.6 + nebC * 0.6 * (1.0 - frl) + vec3(0.9, 0.9, 1.0) * st * (1.0 - frl) + sss * fres * (0.5 + 0.45 * thin) + vec3(0.55, 0.85, 1.0) * (can * 0.3 + ring * 0.6) * flow + vec3(0.85, 0.55, 1.0) * gon * 0.4;
      c += sss * frl * (0.25 + 0.35 * fres) + vec3(0.8, 0.95, 1.0) * frE * 0.55 * (0.7 + 0.3 * sin(lon * 40.0 + tt * 4.0));
      c += fc * gl * (0.25 + 0.6 * (1.0 - ndv0)) * (0.6 + 0.4 * thin) + env0 * (0.04 + 0.6 * pow(1.0 - ndv0, 4.0)) + uAmb * (pow(nh0, 240.0) * 2.6 + pow(nh0, 40.0) * 0.12);
      if (sk > 0) c += vec3(0.91, 0.86, 1.0) * clamp(uWear, 0.0, 1.5) * smoothstep(0.45, 1.0, edge) * 1.1 + sss * 0.25 * smoothstep(0.6, 1.0, edge);
      c = mix(c, c * 1.5 + vec3(0.3, 0.28, 0.42), seal * 0.65) + vec3(0.85, 0.82, 1.0) * seal * (0.25 + 0.9 * fres); c = mix(c, c * 0.4 + vec3(0.06, 0.06, 0.09), dthK); c += WH * fl2 * 0.3;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    /* ---- 1357 a fragment: a burning glassy meteor (.0 amber, .1 cyan, .2 white): dark glass, molten cracks crawling, its heart white-hot; uSpill the bright one, uGlow its blaze ---- */
    if (id == 1357) { vec3 c2 = vec3(1.0, 0.62, 0.2), ch = vec3(1.0, 0.92, 0.7); if (sk == 1) { c2 = vec3(0.3, 0.9, 1.0); ch = vec3(0.85, 1.0, 1.0); } if (sk == 2) { c2 = vec3(0.85, 0.85, 1.0); ch = WH; }
      float me = abs(uSpill - float(sk)) < 0.5 ? 1.0 : 0.0, bl = gl * me; vec3 rf = refract(-uV, n, 0.65); float lav = lbF(L.xy * 3.0 + rf.xy * 0.8 + vec2(0.0, tt * 0.6) + L.z * 2.0), crk = smoothstep(0.06, 0.0, abs(lav - 0.5)), hot = 1.0 - smoothstep(0.2, 0.7, edge);
      vec3 c = mix(c2 * 0.2, c2 * 0.75, lav) * (0.6 + 0.4 * max(0.0, ndl0)) + c2 * crk * (1.0 + 1.2 * bl) + ch * hot * (0.6 + 0.8 * bl) * (0.7 + 0.3 * sin(tt * 9.0 + L.x * 5.0)) + c2 * pow(1.0 - ndv0, 2.0) * (0.5 + 0.6 * bl) + env0 * pow(1.0 - ndv0, 4.0) * 0.7 + WH * pow(nh0, 200.0) * 2.5;
      if (mod(uKind, 2.0) > 0.5) c = mix(c, vec3(dot(c, vec3(0.33))) * 0.5, clamp(uFx, 0.0, 1.0));
      c += WH * fl2 * 0.3; gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    /* ---- 1361 a fissure (edge across: 0 / 1 its bleed on the surface, 0.25 / 0.75 its lips, 0.5 the bottom): .0 magenta, .1 green, .2 violet; uFx how far it shows (else obsidian) ---- */
    if (id == 1361) { float ac = abs(edge * 2.0 - 1.0), fk = clamp(uFx, 0.0, 1.0), fl = 0.8 + 0.2 * sin(tt * 3.0 + L.x * 4.0 + L.y * 3.0), w = vn(L.xy * 7.0 + L.z * 5.0 + tt * 0.4); vec3 fc = sk == 0 ? vec3(0.95, 0.3, 1.0) : sk == 1 ? vec3(0.3, 1.0, 0.85) : vec3(0.69, 0.49, 1.0);
      vec3 ob = vec3(0.012, 0.012, 0.02) * (0.4 + 0.6 * max(0.0, ndl0)) + env0 * (0.04 + 0.9 * pow(1.0 - ndv0, 5.0)) + uAmb * pow(nh0, 160.0) * 1.5, c;
      if (ac < 0.5) { float dp = 1.0 - ac / 0.5; c = mix(vec3(0.02, 0.015, 0.03) + fc * 0.3 * dp, mix(fc * 1.7, vec3(1.7, 1.6, 1.8), smoothstep(0.75, 1.0, dp)), smoothstep(0.3, 0.9, dp) * (0.7 + 0.3 * w)) * fl + env0 * pow(1.0 - ndv0, 4.0) * 0.4; }
      else { float u = (ac - 0.5) / 0.5, vv = smoothstep(0.08, 0.0, abs(lbF(L.xy * 6.0 + L.z * 4.0) - 0.5)) * (1.0 - u); c = ob + fc * (vv * 1.2 + pow(1.0 - u, 3.0) * 0.7) * fl; }
      c = mix(ob, c, fk) + WH * fl2 * 0.2; gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    /* ---- 1362 the void-eye in its lens (edge x, ao y, -1..1 over 1.12 x 1.25 of the lens): obsidian lids, a wet veined white shaded under them, a round fibrous iris of the unseen colours with a dark limbal ring (uSpill / uWear where it looks), a pupil that dilates
       (uGlow: its opening to 1, over 1 the dilation), two catchlights; odd uKind blinded (gold, a pinpoint); uFx dead ---- */
    if (id == 1362) { float x = edge * 2.0 - 1.0, y = ao * 2.0 - 1.0, bl2 = mod(uKind, 2.0); vec2 lx = vec2(x * 1.12, y * 1.25);
      float hx = abs(lx.x), hy = abs(lx.y), lensE = 1.0 - max(0.0, (hx - 0.42) / 0.58), inL = step(hy, lensE) * step(hx, 1.0), inF = step(hy, 1.25 - max(0.0, (hx - 0.42 * 1.12) / (0.58 * 1.12)) * 1.25) * step(hx, 1.12);
      if (inF < 0.5) discard; float op = min(gl, 1.0), dil = clamp(gl - 1.0, 0.0, 1.0);
      vec3 c = vec3(0.015, 0.012, 0.025) + env0 * 0.4 * pow(1.0 - ndv0, 2.0) + uAmb * pow(nh0, 90.0) * 0.9 + vec3(0.9, 0.3, 1.0) * (1.0 - inL) * smoothstep(0.22, 0.0, hy - lensE) * 0.7 * op;
      if (inL > 0.5 && gl > 0.12) { vec2 ic = vec2((uSpill - 0.5) * 2.0 * 0.32, (uWear - 0.5) * 2.0 * 0.35), dq = lx - ic; float ir = 0.46 + 0.06 * op, rq = length(dq), ang = atan(dq.y, dq.x), lidSh = smoothstep(0.32, 0.0, lensE - hy) * (lx.y < 0.0 ? 1.0 : 0.45);
        vec3 scl = mix(vec3(0.72, 0.68, 0.78), vec3(1.05, 1.02, 1.08), smoothstep(1.0, 0.0, rq)); float vei = smoothstep(0.05, 0.0, abs(vn(lx * 7.0 + 2.0) - 0.5)) * smoothstep(0.45, 0.9, rq); scl = mix(scl, vec3(0.62, 0.16, 0.45), vei * 0.65);
        float fib = 0.62 + 0.38 * sin(ang * 60.0 + vn(vec2(ang * 5.0, rq * 12.0)) * 7.0) * (0.6 + 0.4 * vn(vec2(ang * 9.0, 1.0)));
        vec3 i1 = bl2 > 0.5 ? vec3(1.0, 0.85, 0.42) : vec3(0.88, 0.3, 1.0), i2 = bl2 > 0.5 ? vec3(1.0, 0.96, 0.78) : vec3(0.3, 1.0, 0.85), irc = mix(i2 * 1.2, i1, smoothstep(ir * 0.25, ir * 0.85, rq)) * fib; irc = mix(irc, vec3(0.02, 0.01, 0.03), smoothstep(ir * 0.8, ir, rq) * 0.92);
        float pr = bl2 > 0.5 ? 0.035 : ir * (0.26 + 0.55 * dil), pup = 1.0 - smoothstep(pr - 0.015, pr + 0.01, rq), iris = 1.0 - smoothstep(ir - 0.012, ir + 0.008, rq);
        c = mix(scl, irc, iris) * (1.0 - 0.6 * lidSh); c = mix(c, vec3(0.004, 0.003, 0.008), pup); c += irc * iris * (1.0 - pup) * 0.4 * (0.7 + 0.3 * sin(tt * 3.0));
        c += WH * (smoothstep(0.07, 0.035, length(dq - vec2(-0.13, -0.15))) * 1.4 + smoothstep(0.04, 0.015, length(dq - vec2(0.12, 0.1))) * 0.7) + WH * pow(nh0, 200.0) * 2.0; }
      c = mix(c, vec3(0.3), clamp(uFx, 0.0, 1.0) * 0.6) + WH * fl2 * 0.3; gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    /* ---- 1350 wet chitin, drained grey (patterns from L on the carapace; from the parts' own along / round in edge / ao when placed in the group): mottled and stained, pitted, salt crusted in its hollows and on top,
       barnacled, veins of the stolen hues bleeding through; .1 its dark chipped tips and serrations, .2 a barnacle's chalky plates, .3 wet mouth flesh, .4 ivory (teeth, mandibles) ---- */
    if (id == 1350) { bool gp = uKind > 1.5; vec3 Q = gp ? vec3(edge * 2.6, ao * 3.2, 0.0) : L * 2.2; vec2 g2 = Q.xy;
      float w1 = gp ? vn(g2 * 1.3 + 3.0) : vn(Q.xy * 1.3 + Q.z * 0.9 + 3.0), w2 = gp ? vn(g2 * 3.7 + vec2(5.0, 1.0)) : vn(Q.yz * 3.7 + Q.x * 2.1), w3 = gp ? vn(g2 * 9.0 + 1.7) : vn(Q.xz * 9.0 + Q.y * 5.3 + 1.7);
      vec2 cq = gp ? g2 * 2.6 : Q.xy * 2.6 + Q.z * 1.3, ci = floor(cq), cf = fract(cq); float d1 = 9.0, hv = 0.0;
      for (int ii = -1; ii <= 1; ii++) for (int jj = -1; jj <= 1; jj++) { vec2 g = vec2(float(ii), float(jj)), o = vec2(hs(ci + g), hs(ci + g + vec2(7.1, 3.3))), dd = g + o - cf; float l = dot(dd, dd); if (l < d1) { d1 = l; hv = hs(ci + g + vec2(2.0, 9.0)); } }
      float pit = smoothstep(0.05, 0.0, d1) * step(0.5, hv), tub = smoothstep(0.22, 0.0, d1) * step(hv, 0.3);
      if (sk == 0) { a = mix(vec3(0.36, 0.36, 0.4), vec3(0.7, 0.69, 0.72), w1); a = mix(a, vec3(0.26, 0.27, 0.33), smoothstep(0.55, 0.8, w2) * 0.5); a = mix(a, vec3(0.5, 0.45, 0.4), smoothstep(0.62, 0.85, vn(Q.xy * 0.7 + 5.0)) * 0.35);
        float salt = smoothstep(0.6, 0.8, w3 * 0.8 + 0.35 * pit + 0.25 * smoothstep(0.3, 0.95, hm)); a = mix(a, vec3(0.92, 0.92, 0.89), salt * 0.75); a *= (1.0 - 0.55 * pit) * (1.0 + 0.18 * tub);
        cvv += pit * 0.6 + smoothstep(0.5, 0.2, w1) * 0.15; rg = mix(0.46, 0.85, salt); cc = 0.42 * (1.0 - salt) * smoothstep(0.35, 0.65, w2); emi += WH * pow(w3, 26.0) * 0.7 * max(0.0, ndl0) * salt;
        float vv = abs(vn(Q.xy * 1.7 + Q.z * 1.1 + 11.0) - 0.5), vein = smoothstep(0.03, 0.0, vv) * smoothstep(0.35, 0.6, w2); vec3 hueC = 0.5 + 0.5 * cos(6.2832 * (vn(Q.xz * 0.6) * 1.5 + tt * 0.05 + vec3(0.0, 0.33, 0.67)));
        a = mix(a, hueC * 0.55, vein * 0.5); emi += hueC * vein * (0.06 + 0.3 * gl); }
      if (sk == 1) { float chp = smoothstep(0.72, 0.8, w3); a = mix(vec3(0.07, 0.06, 0.07) * (0.8 + 0.4 * w1), vec3(0.48, 0.46, 0.45), chp); rg = mix(0.22, 0.6, chp); cc = 0.9 * (1.0 - chp); cvv += chp * 0.2; }
      if (sk == 2) { float rid = 0.5 + 0.5 * sin(Q.x * 23.0 + Q.y * 17.0 + w1 * 5.0); a = mix(vec3(0.7, 0.68, 0.62), vec3(0.95, 0.94, 0.9), w2) * (0.8 + 0.2 * rid); rg = 0.8; cvv += (1.0 - rid) * 0.25 + pit * 0.4; }
      if (sk == 3) { a = mix(vec3(0.05, 0.012, 0.02), vec3(0.15, 0.03, 0.05), w1); rg = 0.18; cc = 1.2; thru = vec3(0.3, 0.03, 0.05) * 0.3; cvv += smoothstep(0.6, 0.9, w2) * 0.3; }
      if (sk == 4) { a = mix(vec3(0.62, 0.56, 0.42), vec3(0.93, 0.89, 0.76), w1) * (1.0 - 0.3 * pit); rg = 0.32; cc = 0.6; }
      dsat = clamp(uFx, 0.0, 1.0) * 0.6;
      if (uLow < 0.5) { vec3 dn1 = gp ? vec3(vn(g2 * 5.0), vn(g2 * 5.0 + 3.0), vn(g2 * 5.0 + 7.0)) : vec3(vn(Q.yz * 6.0), vn(Q.zx * 6.0 + 3.0), vn(Q.xy * 6.0 + 7.0)), dn2 = gp ? vec3(vn(g2 * 15.0), vn(g2 * 15.0 + 3.0), vn(g2 * 15.0 + 7.0)) : vec3(vn(Q.yz * 17.0), vn(Q.zx * 17.0 + 3.0), vn(Q.xy * 17.0 + 7.0));
        n = normalize(n + (dn1 - 0.5) * 0.28 + (dn2 - 0.5) * 0.1); } }
    /* ---- 1356 a tentacle (edge along 0..1, ao its index + 0.9 x round; .1 a trailing filament): pale translucent flesh, its darker core seen through it, rings of stinging nodes lit by a bioluminescent pulse running down; its tip (uGlow amber at rest), uSpill 1 + a tip struck + its flash ---- */
    if (id == 1356) { float e = edge, ti = floor(ao + 0.001), rnd = fract(ao) / 0.9, fil = step(0.05, sub), core = smoothstep(0.5, 0.95, ndv0);
      float nd = fract(e * (fil > 0.5 ? 34.0 : 20.0)), node = smoothstep(0.3, 0.0, abs(nd - 0.5)) * step(0.4, hs(vec2(floor(e * (fil > 0.5 ? 34.0 : 20.0)), floor(rnd * 7.0) + ti * 9.0))), wave = 0.5 + 0.5 * sin(e * 28.0 - tt * 4.0 + ti * 1.7);
      a = mix(vec3(0.84, 0.82, 0.96), vec3(0.5, 0.42, 0.72), core * 0.55); a = mix(a, vec3(0.97, 0.95, 1.0), node * 0.45); cvv += (1.0 - node) * 0.06;
      rg = 0.28; cc = 1.0; thru = vec3(0.55, 0.45, 1.0) * 0.35 + vec3(0.5, 0.4, 1.0) * pow(1.0 - ndv0, 1.5) * 0.5;
      emi += vec3(0.35, 0.8, 1.0) * node * (0.12 + 0.7 * wave * wave) * (0.35 + 0.65 * e) * (fil > 0.5 ? 0.8 : 1.0) + vec3(1.0, 0.88, 0.65) * gl * smoothstep(0.86, 1.0, e) * 1.4 * (1.0 - fil) + vec3(0.9, 0.9, 1.0) * smoothstep(0.9, 1.0, e) * 0.3;
      float hi = floor(uSpill + 0.001); if (hi > 0.5 && abs(ti - (hi - 1.0)) < 0.5 && fil < 0.5) emi += WH * fract(uSpill) * 1.1;
      if (mod(uKind, 2.0) > 0.5) { dsat = clamp(uFx, 0.0, 1.0); emi *= 1.0 - 0.8 * dsat; }
      if (uLow < 0.5) n = normalize(n + (vec3(vn(vec2(e * 60.0, rnd * 6.0)), vn(vec2(rnd * 6.0 + 3.0, e * 60.0)), vn(vec2(e * 30.0 + 7.0, rnd * 4.0))) - 0.5) * 0.25); }
    /* ---- 1360 the nameless sphere: obsidian (volcanic glass: near black, mirror-smooth, conchoidal ripples, a thin-film sheen at its limb), a cyan and amber limb (uFx), uGlow a faint unseen glow ---- */
    if (id == 1360) { vec3 p = normalize(L + vec3(1e-5)); float w1 = lbF(p.xy * 2.2 + p.z * 1.7 + 4.0), w2 = vn(p.yz * 6.0 + p.x * 4.0), rip = sin(w1 * 46.0);
      if (uLow < 0.5) { vec3 tg = normalize(cross(n, vec3(0.3, 0.5, 0.8))); n = normalize(n + (vec3(vn(p.yz * 4.0), vn(p.zx * 4.0 + 3.0), vn(p.xy * 4.0 + 7.0)) - 0.5) * 0.4 + tg * rip * 0.07); }
      a = vec3(0.012, 0.012, 0.02); rg = 0.07 + 0.1 * w2; cc = 1.0; float limb = smoothstep(0.7, 0.98, 1.0 - ndv0), cy = smoothstep(0.1, -0.35, n.x) * smoothstep(-0.4, 0.2, hm), am = smoothstep(-0.1, 0.35, n.x) * smoothstep(0.3, -0.3, hm);
      emi += (0.5 + 0.5 * cos(6.2832 * (w1 * 2.0 + ndv0 * 1.5 + vec3(0.0, 0.33, 0.67)))) * pow(1.0 - ndv0, 3.0) * 0.22 + (vec3(0.31, 0.85, 0.94) * cy + vec3(1.0, 0.65, 0.23) * am) * limb * clamp(uFx, 0.0, 1.0) * 0.55 + vec3(0.88, 0.3, 1.0) * limb * (0.05 * clamp(uFx, 0.0, 1.0) + 0.25 * gl); }
    /* ---- 1363 the rings (edge across 0 inner .. 1 outer, ao along): .0 / .2 molten amber metal (hammered, glowing seams, heat crawling along it; .2 its slab edge, hot), .1 / .3 cyan crystal (fractures inside, bright edges, glints) ---- */
    if (id == 1363) { float e = edge, al = ao, slab = sk >= 2 ? 1.0 : 0.0; vec2 uq = vec2(al * 40.0, e * 2.0);
      if (sk == 0 || sk == 2) { met = 1.0; float hmr = vn(uq * vec2(1.0, 3.0) + 2.0), pt = vn(uq * vec2(3.0, 9.0) + 7.0); F0m = mix(vec3(0.82, 0.36, 0.06), vec3(0.98, 0.56, 0.16), hmr * 0.6 + 0.2) * (0.9 + 0.1 * pt); rg = 0.2 + 0.12 * pt;
        if (uLow < 0.5) n = normalize(n + (vec3(vn(uq * 1.2), vn(uq * 1.2 + 3.0), vn(uq * 1.2 + 7.0)) - 0.5) * 0.16);
        float sea = smoothstep(0.05, 0.0, abs(vn(vec2(al * 22.0, e * 3.0) + vec2(tt * 0.15, 0.0)) - 0.5)), heat = 0.6 + 0.4 * vn(vec2(al * 14.0 - tt * 0.8, e * 2.0 + tt * 0.5));
        float tip = smoothstep(0.72, 1.0, abs(al * 2.0 - 1.0));   /* (round 3: it glows molten amber all over, brightest at its tips and seams) */
        emi += vec3(1.4, 0.55, 0.08) * (0.42 + sea * 1.1 + slab * 0.7 + smoothstep(0.8, 1.0, e) * 0.45 + smoothstep(0.2, 0.0, e) * 0.3 + tip * 0.9) * heat; }
      else { vec3 rf = refract(-uV, n, 0.67); float frc = smoothstep(0.04, 0.0, abs(vn(vec2(al * 18.0, e * 2.5) + rf.xy * 1.5) - 0.5)), cld = vn(vec2(al * 9.0, e * 1.5) + rf.xy), tip = smoothstep(0.72, 1.0, abs(al * 2.0 - 1.0));
        a = vec3(0.02, 0.08, 0.1); rg = 0.06; cc = 1.0; emi += vec3(0.25, 0.85, 1.0) * (0.5 + 0.35 * cld + frc * 0.9 + slab * 0.7 + smoothstep(0.85, 1.0, e) * 0.6 + tip * 0.9) * (0.85 + 0.15 * sin(tt * 2.0 + al * 20.0)) + WH * pow(vn(vec2(al * 90.0, e * 7.0) + floor(tt * 3.0)), 22.0) * 3.0 * max(0.0, ndl0); } }
    /* ---- the shared light (as Rift 03's): key + its soft shadows and occlusion from the pass's occluders, a sky / bounce ambient, a reflected environment, specular, a clear coat, light through, the rim ---- */
    if (id == 1350 || id == 1356 || id == 1360 || id == 1363) {
      float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
      float nd0 = dot(n, uLK), ndl = max(0.0, nd0) * oSH, wrap = max(0.0, (nd0 + 0.4) / 1.4) * mix(1.0, oSH, 0.7), nv = max(0.0, dot(n, uV)), fr5 = pow(1.0 - nv, 5.0);
      vec3 rr = reflect(-uV, n), ambC = mix(gnd, sky, 0.5 + 0.5 * dot(n, uUP)) * (0.55 + 0.45 * occ); float ru = dot(rr, uUP), nhh = max(0.0, dot(n, hq)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nhh, pw) * (pw + 2.0) / 8.0 * ndl;
      vec3 envC = mix(gnd * 0.8, sky * 1.7, smoothstep(-0.35, 0.4, ru)) + uAmb * 0.9 * smoothstep(0.85, 0.97, dot(rr, uLS)) / (1.0 + rg * 5.0), col;
      if (met > 0.5) { vec3 Fr = F0m + (1.0 - F0m) * fr5; col = Fr * (envC * 1.3 * occ + spec * uAmb * 1.4) + F0m * 0.35 * (wrap * uAmb + ambC); }
      else col = a * (mix(ndl, wrap, 0.45) * uAmb + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * uAmb * 0.9) * (0.04 + 0.96 * fr5 * (1.0 - rg * 0.6));
      if (cc > 0.0) col += cc * (pow(nhh, 200.0) * 3.5 * ndl * uAmb + 0.3 * fr5 * envC) * occ;
      col += thru * (0.5 + 0.5 * max(0.0, -nd0)) * uAmb + pow(1.0 - nv, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.55 * occ;
      col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
      if (dsat > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.82, 0.8, 0.84) * 0.75, dsat); }
      col += emi + vec3(1.0, 0.95, 0.92) * fl2 * (0.22 + 0.45 * pow(1.0 - nv, 2.0));
      gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
#undef CBHUE
    /* ---- the props (cel, as the 2D's): their own soft shoulder in place of the shared tone curve ---- */
#define tone(v) ((v) / (1.0 + max((v) - 0.85, 0.0) * 0.9))
    if (id == 1365) { float ix = floor(ao + 0.001), acr = clamp((ao - ix) / 0.9, 0.0, 1.0), fi = ix < 0.5 ? uSpill : ix < 1.5 ? uWear : uGlow, e = edge, on = step(e, fi) * step(0.002, fi);
      vec3 c = mix(vec3(0.25, 0.48, 1.0), vec3(0.62, 0.88, 1.25) * 1.15, on) * (0.85 + 0.25 * (1.0 - abs(acr * 2.0 - 1.0))) * (0.9 + 0.1 * sin(uTime * 3.0 + e * 9.0));   /* (round 3: a blue glow, brighter where filled) */
      c += vec3(0.8, 0.95, 1.0) * exp(-(e - fi) * (e - fi) / 0.0004) * step(fi, 0.995) * step(0.002, fi) * 1.2; c = mix(c, vec3(0.04, 0.06, 0.16), smoothstep(0.88, 0.98, abs(acr * 2.0 - 1.0)));
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 1366) { vec2 p = vec2(edge * 2.0 - 1.0, ao * 2.0 - 1.0); float k = clamp(uGlow, 0.0, 1.0), r = length(p); vec3 gy = vec3(0.54, 0.54, 0.59);   /* (v481 CB) a beacon's lens: half sun, half moon, grey until a mote is borne (uGlow) */
      vec3 c = p.x < 0.0 ? mix(gy, vec3(1.0, 0.647, 0.227), k) : mix(gy, vec3(0.31, 0.847, 0.94), k); c = mix(c, mix(gy, vec3(1.0, 0.847, 0.596), k), step(length(p - vec2(-0.42, -0.1)), 0.26));
      c = mix(c, mix(vec3(0.33), vec3(0.055, 0.063, 0.19), k), step(length(p - vec2(0.5, -0.08)), 0.3)); c = mix(c, mix(gy, vec3(0.31, 0.847, 0.94), k), step(length(p - vec2(0.62, -0.14)), 0.26));
      c = mix(c, vec3(0.035, 0.035, 0.07), smoothstep(0.05, 0.0, abs(p.x)) + smoothstep(0.9, 0.98, r)); c *= 0.85 + 0.2 * wrapL; c += WH * pow(nh, 40.0) * 0.4;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 1367) { vec3 c0 = vec3(0.478, 0.478, 0.525), cs = vec3(0.353, 0.353, 0.4), ch = vec3(0.635, 0.635, 0.68); if (sub > 0.05) { c0 = vec3(0.333, 0.333, 0.373); cs = vec3(0.243, 0.243, 0.282); ch = vec3(0.478, 0.478, 0.525); }   /* (v481 CB) a beacon's grey stone, cel-lit (.1 its lens's dark rim) */
      vec3 c = mix(mix(cs, c0, smoothstep(0.42, 0.5, wrapL)), ch, smoothstep(0.85, 0.92, wrapL)) * kN + uRim * pow(1.0 - ndv0, 2.5) * 0.12;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 cz = vec3(0.6, 0.6, 0.65) * (0.4 + 0.6 * wrapL); gl_FragColor = vec4(cz * uAlpha, uAlpha); return; }
#undef tone
  /*</CB-COL-MAT>*/
  /*<XU-CATH-MAT ids 1590..1609 (v484 XU: 20zzl2a-ulthess-gl.js (ULTHESS_GL) and 20zzl2b-cath-feed.js (CATH_FEED's pylons and its own four worlds): Rift 12's second boss, the Widow of Worlds). A standalone block (it always returns), separate ifs inside. Lit as Rift 11's bosses (albedo, roughness, clear coat, cavity, the pass's occluder spheres, a sky / floor bounce, a reflected environment, light through thin parts, the rim, normal detail from noise) under the Cathedral's light: a warm ivory key, a cold mint rim from the abyss. uKind >= 2: a part placed in a group (patterns from edge / ao only). uGlow2 a blow's flash, uFx the death / a drained world (the colour and the light go out of it).
     1590 bone porcelain (kintsugi: gold in its cracks; fine crazing; a deep glaze): .0 a rib of the cage (edge |across| 0..1: a gold line let in beside each edge; ao 1 its outer face .. 0 its inner: darker, lit by uGlow from the worlds), .1 a limb bone in a group (edge along, ao round: gold pinstripes down its sides, darker toward its joints), .2 a plain piece (a pylon's plinth), .3 a leg's last bone (edge along: its needle dipped in gold)
     1591 gold: .0 tarnished gold, engraved (a group part: edge along, ao round: filigree scrolls), .1 a thin blade worn bright toward its tip (edge along), .2 a polished brass bead, .3 a bright thin wire (an orbit ring, the eye's lid)
     1592 black lacquer: .0 the head (edge along, ao round: a gold line down each side crease; a mint light along its turning edges, uGlow the eye's), .1 a joint's core / the thorax under its plates
     1593 the flat eye (edge its radius 0..1, ao its angle): mint light, fine rings, a pale slit; uGlow its strength, uSpill the stagger (dimmed)
     1595 Cinder: .0 the cracked ember shell (L its own unit globe; edge: how near the open seam): dark plates, hot seams (uGlow the overload), .1 a lifted shard
     1596 Tide: .0 the glazed bowl, .1 the water and its wave (edge 0 centre .. 1 the rim / across the wave, ao up the wave: foam)
     1597 Prism: .0 the crystal (flat facets: edge their rims), .1 a girdle shard
     1598 Seed: .0 the pale lit core, .1 a leaf (edge across, ao along), .2 the stem
     1599 light (emissive): .0 mint (a plinth's dish)>*/
  if (id >= 1590 && id <= 1609) {
    int sk = int((vA.x - float(id)) * 10.0 + 0.5); bool gp = uKind > 1.5;
    float ndv0 = max(0.0, dot(n, uV)), tt = uTime, gl = clamp(uGlow, 0.0, 3.0), fl2 = clamp(uGlow2, 0.0, 1.5), fx = clamp(uFx, 0.0, 1.0), hm = dot(n, uUP);
    vec3 hq = normalize(uLK + uV), MINT = vec3(0.42, 1.0, 0.84), GOLDF = vec3(0.93, 0.72, 0.36), HOT = vec3(1.0, 0.42, 0.26);
    vec3 sky = uRim * 0.06 + uAmb * 0.1 + vec3(0.035, 0.03, 0.06), gnd = uAmb * vec3(0.075, 0.065, 0.1) + uRim * 0.05;
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0), F0m = vec3(0.04); float rg = 0.5, cc = 0.0, cvv = 0.0, occ = 1.0, met = 0.0, dsat = 0.0, ink = 0.0, rimK = 1.0;
    /* ---- 1599 light ---- */
    if (id == 1599) { vec3 c = MINT * (0.5 + gl) * (0.7 + 0.3 * ndv0) * (1.0 - 0.8 * fx); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    /* ---- 1590 bone porcelain ---- */
    if (id == 1590) { vec3 Q = gp ? vec3(edge * 7.0, ao * 2.4, ao * 1.1) : L * 0.5; float w1 = vn(Q.xy * 1.3 + Q.z * 0.9 + 2.0), w2 = lbF(Q.yz * 1.9 + Q.x * 1.1 + 5.0), w3 = vn(Q.xz * 13.0 + Q.y * 8.0);
      vec2 cq = gp ? vec2(edge * 4.6 + ao * 0.7, ao * 2.2 + edge * 0.6) : Q.xy * 1.15 + Q.z * 0.83, ce = lbC(cq);
      float crack = smoothstep(0.075, 0.022, ce.y - ce.x) * step(0.34, hs(floor(cq * 0.5) + 3.0)) * (1.0 - uLow * 0.25);   // (kintsugi: some of the cells' borders mended in gold)
      float hair = smoothstep(0.035, 0.0, abs(vn(cq * 3.1 + 3.0) - 0.5)) * (1.0 - uLow), stain = smoothstep(0.52, 0.8, w2);
      a = mix(vec3(0.8, 0.75, 0.62), vec3(0.98, 0.95, 0.86), w1); a = mix(a, vec3(0.66, 0.58, 0.46), stain * 0.35); a *= 1.0 - hair * 0.2;
      rg = 0.16 + 0.1 * w3 + stain * 0.12; cc = 1.25; thru = vec3(0.66, 0.46, 0.3) * 0.16; cvv += hair * 0.1; float trim = 0.0; ink = 0.3; rimK = 0.45;
      if (sk == 0) { float outer = smoothstep(0.25, 0.6, ao); trim = (smoothstep(0.66, 0.72, edge) - smoothstep(0.88, 0.94, edge)) * outer + (smoothstep(0.36, 0.39, edge) - smoothstep(0.43, 0.46, edge)) * outer * 0.8;
        a = mix(a, a * vec3(0.5, 0.46, 0.56), (1.0 - outer) * 0.75); cvv += (1.0 - outer) * 0.3 + smoothstep(0.93, 1.0, edge) * 0.25; emi += MINT * gl * (1.0 - outer) * 0.16 * (1.0 - fx);
        a *= 1.0 - 0.25 * (smoothstep(0.7, 0.74, edge) - smoothstep(0.91, 0.95, edge)) * outer; }
      if (sk == 1) { float jt = smoothstep(0.16, 0.0, edge) + smoothstep(0.86, 1.0, edge), sd2 = abs(fract(ao * 2.0 + 0.5) - 0.5); trim = smoothstep(0.035, 0.02, abs(sd2 - 0.07)) * smoothstep(0.1, 0.2, edge) * smoothstep(0.92, 0.82, edge);
        a = mix(a, a * 0.62, jt * 0.6); cvv += jt * 0.3; a *= 0.94 + 0.1 * sin(edge * 46.0 + w1 * 4.0); }
      if (sk == 3) { float tip = smoothstep(0.8, 0.9, edge), bandT = smoothstep(0.03, 0.015, abs(edge - 0.74)) + smoothstep(0.02, 0.01, abs(edge - 0.69)); trim = max(tip, bandT); a = mix(a, a * 0.7, smoothstep(0.12, 0.0, edge) * 0.6); }
      float gd = clamp(max(crack, trim), 0.0, 1.0); a = mix(a, vec3(0.5, 0.36, 0.15), gd);
      if (gd > 0.55) { met = 1.0; F0m = mix(vec3(0.74, 0.55, 0.26), vec3(1.0, 0.86, 0.52), w3) * (0.9 + 0.2 * w1); rg = 0.2 + 0.12 * w3; cc = 0.0; }
      dsat = fx * 0.55;
      if (uLow < 0.5) { vec3 dn = gp ? vec3(vn(cq * 5.0), vn(cq * 5.0 + 3.0), vn(cq * 5.0 + 7.0)) : vec3(vn(Q.yz * 6.0), vn(Q.zx * 6.0 + 3.0), vn(Q.xy * 6.0 + 7.0)); n = normalize(n + (dn - 0.5) * 0.07 + vec3(0.0, 0.0, gd * 0.08)); } }
    /* ---- 1591 gold ---- */
    if (id == 1591) { vec3 Q = gp ? vec3(edge * 3.0, ao * 4.0, 0.0) : L * 2.2; float w1 = vn(Q.xy * 2.0 + Q.z * 1.3), w2 = lbF(Q.yz * 1.5 + Q.x * 0.9 + 2.0), hmr = vn(Q.xz * 10.0 + Q.y * 7.0);
      met = 1.0; float worn = sk == 1 ? smoothstep(0.35, 1.0, edge) : sk == 2 || sk == 3 ? 0.85 : 0.35, tarn = smoothstep(0.46, 0.76, w2) * (1.0 - worn);
      F0m = mix(vec3(0.7, 0.52, 0.24), vec3(1.0, 0.86, 0.52), worn) * (0.86 + 0.14 * hmr); rg = mix(0.34, 0.12, worn) + 0.08 * hmr;
      F0m = mix(F0m, vec3(0.12, 0.11, 0.07) * (0.7 + 0.6 * w1), tarn * 0.8); rg = mix(rg, 0.78, tarn); cvv += tarn * 0.22; ink = 0.35;
      if (sk == 0 && gp) { float sc = sin(ao * 6.2832 * 5.0 + sin(edge * 9.4248) * 1.8), eng = smoothstep(0.16, 0.04, abs(sc)) * smoothstep(0.12, 0.25, edge) * smoothstep(0.88, 0.75, edge) * (1.0 - uLow * 0.5), rimL = smoothstep(0.05, 0.02, abs(edge - 0.1)) + smoothstep(0.05, 0.02, abs(edge - 0.9));
        F0m = mix(F0m, vec3(0.1, 0.085, 0.05), max(eng, rimL * 0.8) * 0.85); rg = mix(rg, 0.7, eng); cvv += eng * 0.45 + rimL * 0.3; if (uLow < 0.5) n = normalize(n + vec3(0.0, cos(ao * 6.2832 * 5.0) * eng * 0.3, 0.0)); }
      dsat = fx * 0.45;
      if (uLow < 0.5) n = normalize(n + (vec3(vn(Q.yz * 11.0), vn(Q.zx * 11.0 + 3.0), vn(Q.xy * 11.0 + 7.0)) - 0.5) * 0.1); }
    /* ---- 1592 black lacquer ---- */
    if (id == 1592) { vec3 Q = gp ? vec3(edge * 4.0, ao * 3.0, 0.0) : L * 2.0; float w1 = vn(Q.xy * 2.2 + Q.z), w2 = vn(Q.yz * 8.0 + Q.x * 5.0 + 4.0);
      a = vec3(0.02, 0.016, 0.03) * (0.8 + 0.5 * w1); rg = 0.12 + 0.1 * w2; cc = 1.5; emi += MINT * pow(1.0 - ndv0, 3.5) * (0.06 + 0.2 * gl) * (1.0 - fx) + vec3(0.2, 0.12, 0.4) * pow(1.0 - ndv0, 4.0) * 0.1;
      if (sk == 0) { float cr = abs(fract(ao * 2.0 + 0.5) - 0.5), line = smoothstep(0.02, 0.008, cr) * smoothstep(0.06, 0.16, edge) * smoothstep(0.99, 0.93, edge); if (line > 0.5) { met = 1.0; F0m = vec3(0.95, 0.76, 0.42); rg = 0.2; cc = 0.0; } a = mix(a, vec3(0.4, 0.3, 0.14), line); }
      if (uLow < 0.5) n = normalize(n + (vec3(vn(Q.yz * 5.0), vn(Q.zx * 5.0 + 3.0), vn(Q.xy * 5.0 + 7.0)) - 0.5) * 0.06);
      dsat = fx * 0.3; }
    /* ---- 1593 the eye ---- */
    if (id == 1593) { float r = edge, an = ao * 6.2832, dm = clamp(uSpill, 0.0, 1.0), rings = smoothstep(0.05, 0.0, abs(fract(r * 3.5 - tt * 0.25) - 0.5) - 0.4), slit = smoothstep(0.16, 0.02, abs(sin(an)) * r) * smoothstep(0.95, 0.4, r);
      vec3 c = mix(MINT * 0.75, vec3(0.9, 1.0, 0.97), slit) * (0.55 + 1.1 * gl) * (1.0 - 0.3 * rings) * (0.65 + 0.35 * smoothstep(1.0, 0.2, r)) * (1.0 - 0.7 * dm) * (1.0 - 0.9 * fx) + vec3(0.02, 0.05, 0.05);
      c += vec3(1.0) * pow(max(0.0, dot(n, hq)), 120.0) * 0.6 + vec3(1.0, 0.97, 0.9) * fl2 * 0.3; gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    /* ---- 1595 Cinder ---- */
    if (id == 1595) { vec3 Q = L * 2.6; float w1 = vn(Q.xy * 1.7 + Q.z * 1.1), w3 = vn(Q.xz * 9.0 + Q.y * 6.0); vec2 ce = lbC(Q.xy * 1.5 + Q.z * 1.07 + 4.0), ce2 = lbC(Q.yz * 3.3 + Q.x * 2.1);
      float crk = smoothstep(0.1, 0.0, ce.y - ce.x), fine = smoothstep(0.06, 0.0, ce2.y - ce2.x) * 0.5, seam = sk == 0 ? smoothstep(0.25, 0.9, edge) : 0.0, pu = 0.7 + 0.3 * sin(tt * 2.3 + w1 * 6.0), heat = clamp(crk * 0.75 + fine * 0.3 + seam * 1.6, 0.0, 1.8);
      a = mix(vec3(0.05, 0.04, 0.045), vec3(0.17, 0.13, 0.12), w1) * (0.8 + 0.4 * w3); a = mix(a, vec3(0.02, 0.01, 0.01), clamp(heat, 0.0, 1.0) * 0.6); rg = 0.82; cvv += crk * 0.3;
      emi += mix(HOT, vec3(1.0, 0.82, 0.5), clamp(heat - 0.8, 0.0, 1.0)) * heat * (0.5 + 0.5 * pu) * (0.55 + 1.4 * gl) * (1.0 - fx); dsat = fx * 0.4;
      if (uLow < 0.5) n = normalize(n + (vec3(vn(Q.yz * 7.0), vn(Q.zx * 7.0 + 3.0), vn(Q.xy * 7.0 + 7.0)) - 0.5) * 0.3); }
    /* ---- 1596 Tide ---- */
    if (id == 1596) { if (sk == 0) { float w1 = vn(L.xy * 5.0 + L.z * 3.0); a = mix(vec3(0.07, 0.1, 0.15), vec3(0.16, 0.22, 0.28), w1); rg = 0.2; cc = 1.3; cvv += smoothstep(0.2, -0.6, L.z) * 0.2; ink = 0.3; }
      else { float fo = smoothstep(0.55, 0.98, ao) + smoothstep(0.82, 1.0, edge) * 0.5 * step(ao, 0.1), rp = 0.5 + 0.5 * sin(length(L.xy) * 26.0 - tt * 2.4 + atan(L.y, L.x) * 2.0), fm = vn(L.xy * 22.0 + tt * 0.6);
        a = mix(vec3(0.01, 0.16, 0.24), vec3(0.06, 0.48, 0.5), rp * 0.5 + 0.3 * ao); a = mix(a, vec3(0.86, 0.98, 0.96), clamp(fo * (0.5 + 0.7 * fm), 0.0, 1.0)); rg = 0.07 + 0.3 * fo; cc = 1.4 * (1.0 - fo);
        thru = vec3(0.1, 0.7, 0.62) * 0.4; emi += MINT * (0.07 + 0.5 * gl) * (0.4 + 0.6 * rp) * (1.0 - fx); if (uLow < 0.5) n = normalize(n + vec3(vn(L.xy * 14.0 + tt * 0.5) - 0.5, vn(L.yx * 14.0 - tt * 0.4 + 3.0) - 0.5, 0.0) * 0.4); }
      dsat = fx * 0.6; }
    /* ---- 1597 Prism ---- */
    if (id == 1597) { float fr = pow(1.0 - ndv0, 2.0), ph = dot(n, vec3(0.4, 0.7, 0.3)) * 2.2 + L.z * 0.8 + tt * 0.12; vec3 ir = 0.5 + 0.5 * cos(6.2832 * (ph + vec3(0.0, 0.33, 0.67)));
      a = mix(vec3(0.62, 0.76, 0.8), vec3(0.95, 0.98, 1.0), 0.5 + 0.5 * n.z) * mix(vec3(1.0), ir, 0.3); rg = 0.04; cc = 2.2; thru = vec3(0.6, 0.95, 0.9) * 0.6;
      emi += (ir * 0.2 + vec3(0.85, 1.0, 0.96) * (0.12 + 0.2 * fr)) * (0.75 + 1.2 * gl) * (1.0 - fx) + vec3(1.0) * smoothstep(0.8, 1.0, edge) * (0.16 + 0.4 * gl) * (1.0 - fx); dsat = fx * 0.7; }
    /* ---- 1598 Seed ---- */
    if (id == 1598) { if (sk == 0) { float w1 = vn(L.xy * 6.0 + L.z * 4.0), vv = smoothstep(0.05, 0.0, abs(vn(L.xz * 4.0 + L.y * 3.0 + 2.0) - 0.5)); a = mix(vec3(0.6, 0.74, 0.36), vec3(0.9, 0.96, 0.66), w1); rg = 0.3; cc = 0.9; thru = vec3(0.7, 0.9, 0.35) * 0.6;
        emi += vec3(0.78, 1.0, 0.5) * (0.3 + 0.9 * gl) * (0.6 + 0.4 * pow(ndv0, 1.5)) * (1.0 - vv * 0.5) * (1.0 - fx); }
      else if (sk == 1) { float mid = smoothstep(0.09, 0.0, edge), vein = smoothstep(0.07, 0.0, abs(fract(ao * 7.0 - edge * 1.6) - 0.5) - 0.4) * smoothstep(0.05, 0.25, edge); a = mix(vec3(0.12, 0.36, 0.1), vec3(0.4, 0.66, 0.2), 0.3 + 0.7 * ao); a = mix(a, vec3(0.72, 0.9, 0.42), mid * 0.7 + vein * 0.35);
        rg = 0.34; cc = 0.8; thru = vec3(0.55, 0.95, 0.2) * (0.55 + 0.5 * gl); emi += vec3(0.6, 1.0, 0.4) * (mid + vein * 0.4) * (0.08 + 0.4 * gl) * (1.0 - fx); cvv += vein * 0.15; }
      else { a = vec3(0.3, 0.5, 0.16); rg = 0.4; cc = 0.5; }
      dsat = fx * 0.7; }
    /* ---- the shared light: key, soft shadows and occlusion from the pass's occluders, sky / floor bounce, reflected environment, specular, clear coat, light through, rim ---- */
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float nd0 = dot(n, uLK), ndl = max(0.0, nd0) * oSH, wrap = max(0.0, (nd0 + 0.4) / 1.4) * mix(1.0, oSH, 0.7), nv = max(0.0, dot(n, uV)), fr5 = pow(1.0 - nv, 5.0);
    vec3 rr = reflect(-uV, n), ambC = mix(gnd, sky, 0.5 + 0.5 * dot(n, uUP)) * (0.55 + 0.45 * occ); float ru = dot(rr, uUP), nhh = max(0.0, dot(n, hq)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nhh, pw) * (pw + 2.0) / 8.0 * ndl;
    vec3 envC = mix(gnd * 0.8, sky * 1.7, smoothstep(-0.35, 0.4, ru)) + uAmb * 0.9 * smoothstep(0.85, 0.97, dot(rr, uLS)) / (1.0 + rg * 5.0), col;
    if (met > 0.5) { vec3 Fr = F0m + (1.0 - F0m) * fr5; col = Fr * (envC * 1.35 * occ + spec * uAmb * 1.4) + F0m * 0.42 * (wrap * uAmb + ambC); }
    else col = a * (mix(ndl, wrap, 0.5) * uAmb + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * uAmb * 0.9) * (0.04 + 0.96 * fr5 * (1.0 - rg * 0.6));
    col *= 1.0 - ink * smoothstep(0.76, 0.97, 1.0 - nv) * (gp ? 0.6 : 1.0) * (1.0 - uLow * 0.3);
    if (cc > 0.0) col += cc * (pow(nhh, 220.0) * 3.0 * ndl * uAmb + 0.26 * fr5 * envC) * occ;
    col += thru * (0.45 + 0.55 * max(0.0, -nd0)) * uAmb + pow(1.0 - nv, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.6 * rimK * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    if (dsat > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.8, 0.8, 0.84) * 0.72, dsat); }
    col += emi + vec3(1.0, 0.97, 0.92) * fl2 * (0.2 + 0.45 * pow(1.0 - nv, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</XU-CATH-MAT>*/
  /*<KB-CHO-MAT ids 1450..1459 (v482 KB: 20zz1a-tammor-gl.js (CHO3 kit, TAMMOR_GL), 20zz2a-veyra-gl.js, 20zz3a-heart-gl.js: the Choir Before Creation's bosses). A standalone block (it always returns; SwiftShader mis-shades deep else-if chains), separate ifs inside. Lit as Rift 03's / Rift 10's bosses: albedo, roughness, clear coat, cavity, the pass's occluder spheres (occlusion, soft key shadows between parts), a sky / floor bounce, a reflected environment, light through thin parts, the rim, normal detail from noise. uKind >= 2: a part placed in a group (its positions not its own: patterns from edge / ao only). uGlow2 a blow's flash, uFx the death (the colour and the life drain out).
     1450 maroon shell: .0 Tammor's lacquered plates (L its body frame; edge the bevels: chipped through the lacquer to the pale ground, pitted, coral-stained low), .1 jointed leg chitin (edge along, ao round: ringed joints), .2 the eyeless head (edge along, ao round), .3 the dark inside of the hoop
     1451 membrane: .0 the drum skin (edge r / the skin's radius, over 1 the skin drawn over the lip; ao its angle 0..1): fine radial fibres, tension rings, mottling, coral veins under it, lit from within (uGlow), uSpill slack (wrinkles), uWear the silence's still heat; .1 a wing membrane (edge across its panel 0..1, ao out from the wrist 0..1 + 2 x the panel): thin maroon skin, veins from the wrist, light through it, uSpill the fold's creases; .2 the Heart's listening membrane (edge r, ao angle): rings trembling (uGlow the beat), uSpill the open ring's coral
     1452 bone: .0 bone (edge along, ao round; L when still): ivory, porous, growth lines, stains in the hollows, warm light through; .1 a worn dark tip (hoof, claw, fang: edge along, darkest at 1); .2 a cord (bone lacing: twisted)
     1453 gold: .0 tarnished gold (green-black patina in the hollows, hammered), .1 worn bright toward the tip (edge along), .2 the Heart's broken ring (ao its angle round the heart 0..1, edge up its face): its quadrants' arcs lit from uSpill (four 3-bit states, base 8: level 0..3 (3 the next to strike) + 4 the echo's smaller second outline), uWear the chord's gold
     1454 coral: .0 soft coral flesh, wet; .1 Veyra's throat sac (edge along it, ao round; uSpill its fill: the folds pulled smooth, the skin stretched thin and lit through; uGlow its glow); .2 the Heart's coral inside (uGlow the beat); .3 a wet mouth
     1455 black: .0 Veyra's eyeless head (glossy black horn, uGlow the sac's light catching its edges); .1 short dark fur over flesh (edge along, ao round); .2 a ringed black horn (an ear: edge along)
     1456 husk: .0 the Heart's seed-husk lobes (edge its latitude crown 0 .. base 1, ao its longitude 0..1 + the lobe): ridged, pored, glossy near-black maroon; uSpill the strain (the ridges stretched pale, coral seeping in the grooves); .1 a tether (edge along, ao round: husk banded with bone)
     1457 light (emissive; uGlow its strength): .0 coral, .1 hot white, .2 gold
     1458 metal (v482 KB rebuild): .0 lacquered maroon metal (candy lacquer over steel, clear coat, worn bright at its edges (edge 1), turned lines, flakes); .1 dark steel (brushed, grime, scratches; rivet rows on a group part); .2 brass (polished, patina in the hollows, bright at edge 1); .3 a cable (ribbed dark rubber, brass ferrules, uGlow pulsing up it); .4 chrome (a piston rod)>*/
  if (id >= 1450 && id <= 1459) {
    int sk = int((vA.x - float(id)) * 10.0 + 0.5); bool gp = uKind > 1.5;
    float ndv0 = max(0.0, dot(n, uV)), tt = uTime, gl = clamp(uGlow, 0.0, 3.0), fl2 = clamp(uGlow2, 0.0, 1.5), fx = clamp(uFx, 0.0, 1.0), hm = dot(n, uUP);
    vec3 WH = vec3(1.0), hq = normalize(uLK + uV), CO = vec3(1.0, 0.5, 0.44);
    vec3 sky = uRim * 0.1 + uAmb * 0.06 + vec3(0.04, 0.03, 0.05), gnd = uAmb * vec3(0.15, 0.11, 0.1) + uRim * 0.08;
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0), F0m = vec3(0.04); float rg = 0.5, cc = 0.0, cvv = 0.0, occ = 1.0, met = 0.0, dsat = 0.0;
    vec2 g2 = vec2(edge * 3.0, ao * 4.0);
    /* ---- 1457 light ---- */
    if (id == 1457) { vec3 lc = sk == 0 ? CO : sk == 1 ? vec3(1.0, 0.93, 0.86) : vec3(1.0, 0.84, 0.48); vec3 c = lc * (0.35 + gl) * (0.7 + 0.3 * ndv0) * (1.0 - 0.8 * fx); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    /* ---- 1450 maroon shell ---- */
    if (id == 1450) { vec3 Q = gp ? vec3(g2, ao * 2.0) : L * 1.7; float w1 = vn(Q.xy * 1.1 + Q.z * 0.7 + 3.0), w2 = vn(Q.yz * 3.3 + Q.x * 1.9 + 1.0), w3 = vn(Q.xz * 9.0 + Q.y * 6.1 + 7.0);
      vec2 cq = gp ? g2 * 3.0 : Q.xy * 3.0 + Q.z * 1.7, ce = lbC(cq); float pit = smoothstep(0.13, 0.0, ce.x) * step(0.55, hs(floor(cq)));
      a = mix(vec3(0.19, 0.065, 0.14), vec3(0.34, 0.15, 0.26), w1); a = mix(a, vec3(0.11, 0.035, 0.08), smoothstep(0.55, 0.8, w2) * 0.6); rg = 0.34; cc = 0.75;
      if (sk == 0) { float chip = smoothstep(0.48, 0.64, edge + 0.55 * (w3 - 0.5) + 0.35 * (w2 - 0.5)) * (1.0 - uLow * 0.4);   /* (v482 KB polish: wider chips) */
        a = mix(a, vec3(0.46, 0.2, 0.2), smoothstep(0.68, 0.9, vn(Q.xy * 0.6 + 9.0)) * smoothstep(0.2, -0.5, hm) * 0.5);   // (old coral stains, low on the shell)
        a = mix(a, vec3(0.6, 0.5, 0.39) * (0.65 + 0.35 * w3), chip); a *= 1.0 - 0.55 * pit; rg = mix(0.3, 0.82, chip); cc = 0.85 * (1.0 - chip) * (1.0 - 0.7 * pit); cvv += pit * 0.55 + chip * 0.12 + smoothstep(0.35, 0.0, edge) * 0.0; }
      if (sk == 1 || sk == 2) { float al = edge, jt = smoothstep(0.1, 0.0, al) + smoothstep(0.9, 1.0, al), rid = 0.5 + 0.5 * sin(ao * 6.2832 * 3.0 + al * 2.0); a = mix(a, a * 0.55, jt * 0.7); a = mix(a, a * 1.35, smoothstep(0.75, 1.0, rid) * 0.5); cvv += jt * 0.35 + pit * 0.4; a *= 1.0 - 0.4 * pit;
        if (sk == 2) { a *= 0.75; cc = 0.95; rg = 0.28; } }
      if (sk == 3) { a = vec3(0.05, 0.015, 0.04) * (0.7 + 0.5 * w1); rg = 0.7; cc = 0.0; cvv += 0.3; }
      dsat = fx * 0.6;
      if (uLow < 0.5) { vec3 dn = gp ? vec3(vn(g2 * 6.0), vn(g2 * 6.0 + 3.0), vn(g2 * 6.0 + 7.0)) : vec3(vn(Q.yz * 7.0), vn(Q.zx * 7.0 + 3.0), vn(Q.xy * 7.0 + 7.0)); n = normalize(n + (dn - 0.5) * (sk == 0 ? 0.22 : 0.16)); } }
    /* ---- 1451 membranes ---- */
    if (id == 1451) {
      if (sk == 0) { float r = edge, an = ao * 6.2832, sl = clamp(uSpill, 0.0, 1.0), hu = clamp(uWear, 0.0, 1.0); vec2 pp = vec2(cos(an), sin(an)) * r;
        float fb = 0.5 + 0.5 * sin(an * 58.0 + vn(vec2(an * 7.0, r * 3.0)) * 6.0), fib = pow(fb, 3.0) * smoothstep(0.05, 0.28, r) * (1.0 - uLow * 0.4), fb2 = pow(0.5 + 0.5 * sin(an * 23.0 + vn(vec2(an * 4.0, r * 2.0) + 5.0) * 4.0), 6.0) * smoothstep(0.1, 0.4, r);
        float mot = lbF(pp * 2.6 + 4.0), ringT = smoothstep(0.035, 0.0, abs(fract(r * 3.6 + 0.15) - 0.5) - 0.44), vv = abs(vn(vec2(an * 4.0, r * 2.4) + 3.0 + vn(pp * 5.0) * 0.4) - 0.5), vein = smoothstep(0.075, 0.0, vv) * smoothstep(1.0, 0.4, r) * smoothstep(0.08, 0.26, r);
        float vv2 = abs(vn(vec2(an * 9.0, r * 5.0) + 11.0 + vn(pp * 9.0) * 0.5) - 0.5), vein2 = smoothstep(0.04, 0.0, vv2) * smoothstep(0.95, 0.5, r) * smoothstep(0.15, 0.35, r) * (1.0 - uLow * 0.5);
        /* (v482 KB polish: tension creases radiating in from the laced rim, darker stretched patches, the embossed triad at its heart) */
        float crz = pow(0.5 + 0.5 * sin(an * 22.0 + vn(vec2(an * 3.0, 1.0)) * 3.0), 12.0) * smoothstep(0.58, 0.95, r) * smoothstep(1.08, 0.98, r), blot = smoothstep(0.56, 0.78, vn(pp * 1.7 + 11.0)) * smoothstep(0.95, 0.6, r);
        float trd = 1.0, tsh = 0.0; vec2 tN = vec2(0.0); for (int k = 0; k < 3; k++) { float ak = 1.5708 + float(k) * 2.0944; vec2 ck = vec2(cos(ak), sin(ak)) * 0.2, dv = pp - ck; float dd = length(dv) - 0.095; if (abs(dd) < abs(trd)) { trd = dd; tN = dv / max(1e-4, length(dv)); } }
        for (int k = 0; k < 3; k++) { float a0 = 1.5708 + float(k) * 2.0944, a1 = a0 + 2.0944; vec2 p0 = vec2(cos(a0), sin(a0)) * 0.2, p1 = vec2(cos(a1), sin(a1)) * 0.2, e = p1 - p0; float h = clamp(dot(pp - p0, e) / dot(e, e), 0.0, 1.0); vec2 q = pp - p0 - e * h; float dl = length(q) - 0.0; if (dl < abs(trd) * 1.0 && h > 0.25 && h < 0.75) { trd = dl; tN = q / max(1e-4, dl); } }
        float rid = smoothstep(0.03, 0.006, abs(trd)) * (1.0 - fx * 0.5); tsh = smoothstep(0.045, 0.012, abs(trd)) * (1.0 - rid);
        a = mix(vec3(0.6, 0.52, 0.4), vec3(0.86, 0.79, 0.64), mot); a = mix(a, vec3(0.4, 0.32, 0.24), fib * 0.42 + fb2 * 0.3); a = mix(a, vec3(0.36, 0.27, 0.2), blot * 0.7);
        a = mix(a, vec3(0.55, 0.16, 0.15), vein * 0.78); a = mix(a, vec3(0.5, 0.2, 0.18), vein2 * 0.45); a = mix(a, vec3(0.3, 0.22, 0.17), crz * 0.65); a *= 1.0 - ringT * 0.12;
        a = mix(a, vec3(0.94, 0.9, 0.8), rid * 0.6); a = mix(a, vec3(0.3, 0.2, 0.17), tsh * 0.55);
        float lip = smoothstep(0.98, 1.1, r); a = mix(a, vec3(0.5, 0.42, 0.32) * (0.8 + 0.3 * mot), lip * 0.7); cvv += lip * 0.15 + fib * 0.16 + crz * 0.35 + tsh * 0.4 + blot * 0.12 + smoothstep(0.72, 0.99, r) * (1.0 - lip) * 0.35;
        rg = 0.5 - 0.15 * hu - 0.1 * (1.0 - sl) + blot * 0.15; cc = 0.3 * (1.0 - sl) * (1.0 - blot * 0.6);
        thru = vec3(0.95, 0.55, 0.4) * (0.13 + 0.45 * gl + 0.35 * hu) * (1.0 - smoothstep(0.8, 1.02, r)) * (1.0 - blot * 0.5) * (1.0 - fx * 0.8);
        emi += CO * (gl * 0.2 * (1.0 - r * 0.6) + (vein + vein2 * 0.5) * (0.1 + gl * 0.45 + hu * 0.25) + hu * 0.16 * (1.0 - r * 0.5)) * (1.0 - fx);
        if (uLow < 0.5) { float wr = sin(an * 13.0 + r * 7.0 + vn(pp * 2.5) * 5.0) * sl, fr2 = (fb - 0.5) * 0.1; n = normalize(n + vec3(vn(pp * 6.0) - 0.5, vn(pp * 6.0 + 3.0) - 0.5, 0.0) * 0.12 + vec3(cos(an), sin(an), 0.0) * (wr * 0.35 + fr2) + vec3(-sin(an), cos(an), 0.0) * crz * 0.35 + vec3(tN * (rid * 0.5 * sign(trd) + tsh * 0.3), 0.0) + vec3(0.0, 0.0, vein * 0.12)); }
        dsat = fx * 0.55; }
      if (sk == 1) { float u = edge, pnl = floor(ao * 0.5 + 0.001), v = ao - pnl * 2.0, fo = clamp(uSpill, 0.0, 1.0);
        float br = vn(vec2(u * 3.0 + pnl * 5.0, v * 4.0)), vein = smoothstep(0.05, 0.0, abs(fract(u * 4.0 + (br - 0.5) * 0.7 + v * 0.3) - 0.5) - 0.0) * smoothstep(0.05, 0.25, v) * (1.0 - smoothstep(0.9, 1.0, v)), vein2 = smoothstep(0.03, 0.0, abs(fract(u * 9.0 + vn(vec2(u * 6.0, v * 7.0) + pnl) * 1.2) - 0.5)) * smoothstep(0.3, 0.6, v) * 0.6;
        float bone = smoothstep(0.12, 0.0, min(u, 1.0 - u)), edgeT = smoothstep(0.82, 1.0, v), crease = smoothstep(0.25, 0.0, abs(fract(v * 7.0 + u * 1.5 + br * 0.8) - 0.5) - 0.2) * fo;
        /* (v482 KB rebuild: leathery veined flesh: pebbled hide, raised branching veins, ragged tears at the trailing edge and a few holes, light through the thin skin) */
        vec2 lq = vec2(u * 7.0 + pnl * 3.7, v * 11.0); vec2 lc2 = lbC(lq); float peb = smoothstep(0.0, 0.18, lc2.x), crk = smoothstep(0.06, 0.0, lc2.y - lc2.x) * (1.0 - uLow * 0.5);
        float tq = vn(vec2(u * 6.0 + pnl * 4.3, 1.7)), notch = (v - 0.83) * 6.0 - (1.0 - tq) * 1.6, hl = lbC(vec2(u * 3.0 + pnl * 5.1, v * 4.0)).x, hole = step(0.9, hs(floor(vec2(u * 3.0 + pnl * 5.1, v * 4.0)))) * smoothstep(0.5, 0.75, v) * (1.0 - bone);
        if (fx < 0.95 && (notch > 0.0 || hl < 0.07 * hole)) discard;
        float rag = smoothstep(-0.25, 0.0, notch) + smoothstep(0.13 * hole, 0.07 * hole, hl) * hole;
        a = mix(vec3(0.13, 0.035, 0.09), vec3(0.24, 0.075, 0.15), br) * (0.85 + 0.2 * peb); a = mix(a, a * 0.55, bone * 0.6 + crease * 0.5 + crk * 0.5); a = mix(a, vec3(0.2, 0.02, 0.06), vein * 0.8 + vein2 * 0.6); a = mix(a, vec3(0.36, 0.12, 0.16), edgeT * 0.35); a = mix(a, vec3(0.08, 0.02, 0.04), rag * 0.7);
        rg = 0.42 - 0.08 * edgeT + crk * 0.2; cc = 0.5 * peb * (1.0 - fo * 0.5); cvv += crease * 0.3 + bone * 0.1 + crk * 0.35 + rag * 0.3; thru = vec3(0.58, 0.12, 0.2) * (0.24 + 0.42 * v) * (1.0 - bone * 0.6) * (1.0 - (vein + vein2) * 0.75) * (1.0 - fo * 0.4) * (1.0 - fx * 0.7);
        if (uLow < 0.5) n = normalize(n + vec3(vn(vec2(u, v) * 9.0 + pnl) - 0.5, vn(vec2(v, u) * 9.0 + 3.0) - 0.5, vn(vec2(u, v) * 5.0 + 7.0) - 0.5) * (0.1 + 0.25 * fo) + vec3(lc2.x - 0.25, lc2.y - lc2.x - 0.1, 0.0) * 0.35 * (1.0 - peb) + vec3(0.0, 0.0, (vein + vein2) * 0.25));
        dsat = fx * 0.6; }
      if (sk == 2) { float r = edge, an = ao * 6.2832, op = clamp(uSpill, 0.0, 1.0); vec2 pp = vec2(cos(an), sin(an)) * r;
        float rings = smoothstep(0.08, 0.0, abs(fract(r * 5.0 - tt * (0.4 + 1.6 * gl) + 0.05 * sin(an * 3.0)) - 0.5) - 0.38), mot = lbF(pp * 3.0 + 1.0);
        a = mix(vec3(0.24, 0.09, 0.17), vec3(0.4, 0.2, 0.3), mot); a = mix(a, vec3(0.13, 0.04, 0.09), rings * 0.5); a = mix(a, vec3(0.75, 0.4, 0.36), op * smoothstep(0.9, 0.2, r) * 0.6);
        rg = 0.35; cc = 0.7; thru = vec3(0.9, 0.35, 0.35) * (0.25 + 0.5 * op); emi += CO * (rings * 0.12 * gl + op * 0.5 * smoothstep(0.85, 0.0, r) + smoothstep(0.12, 0.0, r) * 0.25) * (1.0 - fx);
        if (uLow < 0.5) n = normalize(n + vec3(vn(pp * 8.0) - 0.5, vn(pp * 8.0 + 3.0) - 0.5, 0.0) * 0.12); dsat = fx * 0.7; } }
    /* ---- 1452 bone ---- */
    if (id == 1452) { vec3 Q = gp ? vec3(edge * 5.0, ao * 3.0, 0.0) : L * 3.0; float w1 = vn(Q.xy * 1.7 + Q.z), w2 = vn(Q.yz * 5.0 + Q.x * 3.0 + 2.0), w3 = vn(Q.xz * 14.0 + Q.y * 9.0);
      float gro = 0.5 + 0.5 * sin((gp ? edge * 34.0 : Q.x * 7.0 + Q.z * 4.0) + w1 * 4.0); vec2 ce = lbC(Q.xy * 4.0 + Q.z * 2.0); float por = smoothstep(0.1, 0.0, ce.x) * step(0.45, w2) * (1.0 - uLow * 0.5);
      a = mix(vec3(0.58, 0.5, 0.38), vec3(0.86, 0.8, 0.66), w1) * (0.9 + 0.1 * gro); a = mix(a, vec3(0.4, 0.31, 0.23), smoothstep(0.6, 0.85, w2) * 0.45); a *= 1.0 - 0.5 * por;
      rg = 0.62; cc = 0.12; cvv += por * 0.7 + (1.0 - gro) * (gp ? 0.12 : 0.05); thru = vec3(0.55, 0.32, 0.2) * 0.16;   /* (v482 KB polish: bolder pores and growth lines) */
      if (sk == 1) { float tip = gp ? smoothstep(0.35, 1.0, edge) : 1.0; a = mix(a, vec3(0.09, 0.06, 0.06) * (0.8 + 0.4 * w1), tip); rg = mix(rg, 0.28, tip); cc = mix(cc, 0.8, tip); thru *= 1.0 - tip; }
      if (sk == 2) { float tw = 0.5 + 0.5 * sin(edge * 60.0 + ao * 6.2832 * 2.0); a *= 0.78 + 0.3 * tw; cvv += (1.0 - tw) * 0.25; rg = 0.7; }
      dsat = fx * 0.5;
      if (uLow < 0.5) n = normalize(n + (vec3(vn(Q.yz * 7.0), vn(Q.zx * 7.0 + 3.0), vn(Q.xy * 7.0 + 7.0)) - 0.5) * 0.18); }
    /* ---- 1453 gold ---- */
    if (id == 1453) { vec3 Q = gp ? vec3(edge * 4.0, ao * 3.0, 0.0) : L * 2.5; float w1 = vn(Q.xy * 2.0 + Q.z * 1.3), w2 = lbF(Q.yz * 1.4 + Q.x * 0.9 + 2.0), hmr = vn(Q.xz * 9.0 + Q.y * 6.0);
      met = 1.0; float worn = sk == 1 ? smoothstep(0.5, 1.0, edge) : smoothstep(0.75, 1.0, edge) * 0.6, tarn = smoothstep(0.42, 0.72, w2 + 0.15 * (1.0 - edge)) * (1.0 - worn);
      F0m = mix(vec3(0.66, 0.47, 0.2), vec3(0.96, 0.8, 0.45), worn) * (0.85 + 0.15 * hmr); rg = mix(0.36, 0.14, worn) + 0.1 * hmr;
      F0m = mix(F0m, vec3(0.1, 0.11, 0.07) * (0.7 + 0.6 * w1), tarn * 0.85); rg = mix(rg, 0.82, tarn); cvv += tarn * 0.25;
      if (sk == 2) { float th = ao * 6.2832, qf = fract((th + 1.5708) / 6.2832) * 4.0, q = floor(qf), sp = floor(uSpill + 0.001), st = mod(floor(sp / pow(8.0, q) + 0.001), 8.0), lv = mod(st, 4.0), ec = step(3.5, st), inq = smoothstep(0.0, 0.05, fract(qf)) * smoothstep(1.0, 0.95, fract(qf));
        float pu = 0.6 + 0.4 * sin(tt * 9.0); vec3 lc = lv > 2.5 ? vec3(1.0, 0.3, 0.42) * (0.8 + 0.6 * pu) : mix(CO, vec3(1.0, 0.86, 0.6), 0.6) * (lv > 1.5 ? 1.15 : 0.5); float face = smoothstep(0.08, 0.2, edge) * smoothstep(0.92, 0.8, edge);
        /* (v482 KB rebuild: worn brushed metal: streaks along the band, plate seams, engraved glyphs with patina in their grooves, bright scratches, a sharp highlight) */
        float eng = 0.0; { float bru = vn(vec2(ao * 40.0, edge * 140.0)) * 0.6 + vn(vec2(ao * 90.0, edge * 420.0)) * 0.4, sm2 = smoothstep(0.012, 0.0, abs(fract(ao * 24.0) - 0.5) - 0.488);
          float gx = fract(ao * 64.0), gi = floor(ao * 64.0), el = (edge - 0.3) / 0.4, h1 = hs(vec2(gi, 1.0)), h2 = hs(vec2(gi, 2.0)), h3 = hs(vec2(gi, 3.0)), gd = 9.0;
          if (h1 > 0.35) gd = min(gd, abs(gx - 0.5)); if (h2 > 0.45) gd = min(gd, abs(el - (h2 > 0.75 ? 0.25 : 0.75)) * 0.6); if (h3 > 0.4) gd = min(gd, abs(gx - el) * 0.7); if (h3 < 0.2) gd = min(gd, abs(length(vec2(gx - 0.5, (el - 0.5) * 0.6)) - 0.2) * 0.8);
          eng = smoothstep(0.07, 0.025, gd) * step(0.0, el) * step(el, 1.0) * step(0.12, gx) * step(gx, 0.88) * (1.0 - uLow * 0.5);
          float scr = smoothstep(0.02, 0.0, abs(fract(ao * 31.0 + edge * 2.3 + vn(vec2(ao * 6.0, edge * 2.0)) * 0.6) - 0.5)) * step(0.62, vn(vec2(ao * 13.0, edge * 3.0 + 4.0))) * (1.0 - uLow * 0.5);
          tarn *= 0.45; F0m = mix(vec3(0.7, 0.52, 0.24), vec3(0.95, 0.8, 0.5), worn) * (0.82 + 0.3 * bru); rg = mix(0.13, 0.26, bru) + tarn * 0.4;
          F0m = mix(F0m, vec3(0.08, 0.1, 0.06), max(eng, sm2) * 0.85 + tarn * 0.6); rg = mix(rg, 0.75, max(eng, sm2)); F0m = mix(F0m, vec3(1.0, 0.92, 0.72), scr * 0.6); rg = mix(rg, 0.08, scr); cvv += eng * 0.5 + sm2 * 0.6;
          if (uLow < 0.5) n = normalize(n + vec3(0.0, 0.0, (bru - 0.5) * 0.05) + (vec3(vn(vec2(ao * 200.0, edge * 9.0)), vn(vec2(ao * 200.0, edge * 9.0) + 5.0), 0.5) - 0.5) * eng * 0.6); }
        emi += lc * step(0.5, lv) * inq * (0.6 + 0.4 * face) * (1.0 - 0.35 * eng) * 3.6;   /* (v482 KB polish: a lit arc burns cream, as the 2D's) */
        emi += vec3(1.0, 0.9, 0.8) * ec * inq * smoothstep(0.06, 0.0, abs(edge - 0.3)) * step(0.5, fract(qf * 6.0)) * 1.6;   /* (the echo's smaller second outline: a dashed thread low on the arc) */
        emi += vec3(1.0, 0.8, 0.42) * clamp(uWear, 0.0, 1.0) * (1.0 - step(0.5, lv)) * face * (0.5 + 0.3 * sin(tt * 4.0 + th * 2.0)); }
      dsat = fx * 0.5;
      if (uLow < 0.5) n = normalize(n + (vec3(vn(Q.yz * 11.0), vn(Q.zx * 11.0 + 3.0), vn(Q.xy * 11.0 + 7.0)) - 0.5) * 0.12); }
    /* ---- 1454 coral ---- */
    if (id == 1454) { vec3 Q = gp ? vec3(edge * 4.0, ao * 3.0, 0.0) : L * 3.0; float w1 = vn(Q.xy * 2.0 + Q.z), w2 = vn(Q.yz * 6.0 + Q.x * 4.0 + 5.0);
      a = mix(vec3(0.56, 0.24, 0.23), vec3(0.84, 0.48, 0.42), w1); rg = 0.34; cc = 0.7; thru = vec3(0.9, 0.35, 0.3) * 0.4; cvv += smoothstep(0.6, 0.9, w2) * 0.2; emi += CO * gl * (sk == 0 ? 0.4 : 0.25);
      if (sk == 1) { float k = clamp(uSpill, 0.0, 1.2), al = edge, rd = ao * 6.2832, slack = pow(1.0 - min(k, 1.0), 1.4);
        float fold = smoothstep(0.16, 0.0, abs(fract(al * 7.0 + 0.25 * sin(rd * 2.0) + vn(vec2(al * 5.0, rd)) * 0.4) - 0.5) - 0.3) * slack, wr = smoothstep(0.1, 0.0, abs(fract(rd * 2.2 + al * 0.8 + vn(vec2(rd * 2.0, al * 8.0)) * 0.6) - 0.5) - 0.38) * slack;
        float vv = smoothstep(0.035 * (1.0 + k), 0.0, abs(vn(vec2(rd * 2.4, al * (5.0 - 2.5 * k)) + 1.0) - 0.5)), thin = smoothstep(0.2, 1.0, k);
        a = mix(vec3(0.42, 0.14, 0.15), vec3(0.95, 0.6, 0.52), thin); a = mix(a, a * 0.45, fold * 0.8 + wr * 0.5); a = mix(a, vec3(0.6, 0.12, 0.16), vv * (0.3 + 0.4 * thin));
        rg = mix(0.55, 0.16, thin); cc = mix(0.3, 1.1, thin); cvv += fold * 0.5 + wr * 0.3; thru = vec3(1.0, 0.45, 0.38) * (0.2 + 1.1 * thin) * (1.0 - fx);
        emi += mix(CO, vec3(1.0, 0.85, 0.75), 0.35) * gl * (0.25 + 0.75 * thin) * (0.55 + 0.45 * pow(ndv0, 1.5)) * (1.0 - vv * 0.5) * (1.0 - fx) + vec3(0.9, 0.2, 0.2) * vv * gl * 0.25;
        if (uLow < 0.5) n = normalize(n + vec3(cos(rd), sin(rd), 0.0) * 0.0 + (vec3(vn(vec2(al * 9.0, rd * 3.0)), vn(vec2(rd * 3.0, al * 9.0) + 3.0), vn(vec2(al, rd) * 6.0 + 7.0)) - 0.5) * (0.12 + 0.4 * (fold + wr * 0.5))); }
      if (sk == 2) { float vv = smoothstep(0.05, 0.0, abs(lbF(Q.xy * 1.4 + Q.z + tt * 0.08) - 0.5)), dv = smoothstep(0.06, 0.0, abs(vn(Q.xy * 2.6 + Q.z * 1.7 + 9.0) - 0.5)) * (1.0 - uLow * 0.5), dv2 = smoothstep(0.035, 0.0, abs(vn(Q.yz * 5.5 + Q.x * 3.0 + 2.0) - 0.5)) * (1.0 - uLow * 0.5);
        /* (v482 KB polish: wetter, veined: a dark red vein net over the swollen flesh, a hard wet gloss) */
        a = mix(vec3(0.62, 0.2, 0.2), vec3(0.96, 0.55, 0.48), w1); a = mix(a, vec3(0.3, 0.03, 0.06), dv * 0.8 + dv2 * 0.5); rg = 0.14; cc = 1.5; thru = vec3(1.0, 0.4, 0.36) * 0.8 * (1.0 - dv * 0.6); cvv += dv * 0.35 + dv2 * 0.2;
        emi += mix(CO, vec3(1.0, 0.9, 0.82), 0.3) * (0.16 + 0.85 * gl) * (0.6 + 0.4 * w2) * (1.0 - dv * 0.75 - dv2 * 0.4) * (1.0 - fx) + vec3(1.0, 0.85, 0.75) * vv * (0.2 + 0.6 * gl) * (1.0 - dv) * (1.0 - fx); }
      if (sk == 3) { a = mix(vec3(0.22, 0.04, 0.06), vec3(0.42, 0.1, 0.12), w1); rg = 0.18; cc = 1.2; thru = vec3(0.6, 0.1, 0.1) * 0.3; emi += CO * gl * 0.3; }
      dsat = fx * 0.65;
      if (uLow < 0.5 && sk != 1) n = normalize(n + (vec3(vn(Q.yz * 6.0), vn(Q.zx * 6.0 + 3.0), vn(Q.xy * 6.0 + 7.0)) - 0.5) * 0.16); }
    /* ---- 1455 black: Veyra's head, its fur, its ears ---- */
    if (id == 1455) { vec3 Q = gp ? vec3(edge * 4.0, ao * 3.0, 0.0) : L * 3.0; float w1 = vn(Q.xy * 2.2 + Q.z), w2 = vn(Q.yz * 8.0 + Q.x * 5.0 + 4.0);
      if (sk == 0) { a = vec3(0.018, 0.014, 0.02) * (0.8 + 0.5 * w1); rg = 0.16 + 0.14 * w2; cc = 1.1; emi += CO * gl * pow(1.0 - ndv0, 3.5) * 0.4 * (1.0 - fx) + vec3(0.4, 0.1, 0.16) * pow(1.0 - ndv0, 4.0) * 0.12;
        if (uLow < 0.5) n = normalize(n + (vec3(vn(Q.yz * 5.0), vn(Q.zx * 5.0 + 3.0), vn(Q.xy * 5.0 + 7.0)) - 0.5) * 0.08); }
      if (sk == 1) { vec2 fq = gp ? vec2(edge * 46.0, ao * 70.0) : vec2(L.x * 9.0 + L.z * 2.0, (L.y + L.z * 0.7) * 40.0); float str = vn(fq), str2 = vn(fq * 1.95 + 3.0); a = mix(vec3(0.07, 0.025, 0.06), vec3(0.2, 0.085, 0.16), str * 0.7 + w1 * 0.3) * (0.85 + 0.3 * str2); rg = 0.78; cc = 0.0; cvv += (1.0 - str) * 0.15;
        emi += vec3(0.5, 0.25, 0.4) * pow(1.0 - ndv0, 2.2) * 0.1 * uAmb.r;
        if (uLow < 0.5) n = normalize(n + (vec3(str, str2, vn(vec2(edge * 30.0, ao * 50.0))) - 0.5) * 0.35); }
      if (sk == 2) { float rid = smoothstep(0.2, 0.0, abs(fract(edge * 11.0) - 0.5) - 0.3); a = mix(vec3(0.025, 0.02, 0.028), vec3(0.16, 0.12, 0.15), rid); rg = mix(0.25, 0.55, rid); cc = 0.7; cvv += (1.0 - rid) * 0.1;
        emi += CO * gl * smoothstep(0.85, 1.0, edge) * 1.2 * (1.0 - fx); }
      dsat = fx * 0.4; }
    /* ---- 1456 husk ---- */
    if (id == 1456) {
      if (sk == 0) { float lat = edge, lb = floor(ao + 0.001), lon = ao - lb, st = clamp(uSpill, 0.0, 1.5); vec2 sq = vec2(lon * 6.2832 * 2.0, lat * 5.0) + lb * 7.3;
        float g0 = abs(fract(lon * 9.0 + 0.07 * sin(lat * 7.0 + lb) + 0.03 * vn(sq * 2.0)) - 0.5), groove = smoothstep(0.06, 0.0, g0 - 0.02) * smoothstep(0.02, 0.15, lat) * smoothstep(1.0, 0.85, lat), crest = smoothstep(0.32, 0.5, g0);
        float stri = 0.5 + 0.5 * sin(lon * 6.2832 * 54.0 + vn(sq * 3.0) * 4.0), w1 = lbF(sq * 0.9 + 3.0); vec2 ce = lbC(sq * 2.2); float pore = smoothstep(0.08, 0.0, ce.x) * step(0.6, hs(floor(sq * 2.2))) * (1.0 - uLow * 0.5);
        a = mix(vec3(0.055, 0.02, 0.04), vec3(0.15, 0.055, 0.095), w1) * (0.88 + 0.16 * stri); a = mix(a, vec3(0.24, 0.1, 0.14) + vec3(0.15, 0.06, 0.05) * st, crest * (0.35 + 0.4 * st)); a = mix(a, vec3(0.025, 0.006, 0.015), groove * 0.8); a *= 1.0 - pore * 0.5;
        float hv = smoothstep(0.04, 0.0, abs(vn(sq * 1.25 + vn(sq * 3.1 + 2.0) * 0.6) - 0.5)) * (1.0 - groove) * smoothstep(0.08, 0.25, lat) * (1.0 - uLow * 0.5), hv2 = smoothstep(0.025, 0.0, abs(vn(sq * 2.9 + 7.0) - 0.5)) * (1.0 - groove) * 0.6 * (1.0 - uLow * 0.5);   /* (v482 KB rebuild: veins under the husk's gloss) */
        a = mix(a, vec3(0.3, 0.04, 0.08), hv * 0.75 + hv2 * 0.5); emi += vec3(0.7, 0.12, 0.16) * (hv + hv2 * 0.5) * (0.02 + 0.16 * st + 0.05 * gl) * (1.0 - fx); if (uLow < 0.5) n = normalize(n + vec3(0.0, 0.0, 0.0) + (vec3(vn(sq * 1.25 + 1.0), vn(sq * 1.25 + 4.0), 0.5) - 0.5) * hv * 0.5);
        rg = mix(0.17, 0.55, groove) + 0.05 * stri; cc = 1.7 * (1.0 - groove * 0.6) * (1.0 - pore * 0.5); cvv += groove * 0.5 + pore * 0.4;   /* (v482 KB polish: a harder gloss on the husk) */
        emi += CO * groove * (0.05 + 0.55 * st * st + 0.2 * gl) * (1.0 - fx) + CO * smoothstep(0.75, 1.0, lat) * 0.05 * (1.0 - fx);
        if (uLow < 0.5) n = normalize(n + (vec3(vn(sq * 3.0), vn(sq * 3.0 + 3.0), vn(sq * 3.0 + 7.0)) - 0.5) * 0.16 + (vec3(stri) - 0.5) * 0.04); dsat = fx * 0.3; }
      if (sk == 1) { float al = edge, bnd = 0.0; for (int k = 0; k < 3; k++) { float c = 0.28 + 0.21 * float(k); bnd = max(bnd, smoothstep(0.035, 0.015, abs(al - c))); } float w1 = vn(vec2(al * 12.0, ao * 6.0)), stri = 0.5 + 0.5 * sin(ao * 6.2832 * 10.0 + w1 * 3.0);
        a = mix(vec3(0.1, 0.035, 0.07), vec3(0.2, 0.08, 0.13), w1) * (0.85 + 0.2 * stri); a = mix(a, vec3(0.76, 0.69, 0.55), bnd); rg = mix(0.3, 0.6, bnd); cc = 0.8 * (1.0 - bnd); cvv += (1.0 - stri) * 0.1 + smoothstep(0.05, 0.02, abs(abs(al - 0.49) - 0.21)) * 0.2;
        emi += CO * gl * 0.15 * (1.0 - bnd) * (1.0 - fx); if (uLow < 0.5) n = normalize(n + (vec3(stri, w1, vn(vec2(al * 30.0, ao * 9.0))) - 0.5) * 0.15); dsat = fx * 0.4; } }
    /* ---- 1458 metal (v482 KB rebuild) ---- */
    if (id == 1458) { vec3 Q = gp ? vec3(edge * 4.0, ao * 3.0, 0.0) : L * 3.0; float w1 = vn(Q.xy * 2.0 + Q.z * 1.3), w2 = lbF(Q.yz * 1.6 + Q.x * 0.8 + 2.0), w3 = vn(Q.xz * 11.0 + Q.y * 7.0);
      float scr = smoothstep(0.02, 0.0, abs(fract((gp ? edge * 9.0 + ao * 2.0 : Q.x * 3.0 + Q.y * 2.0 + Q.z) + vn(Q.xy * 3.0) * 0.7) - 0.5)) * step(0.66, vn(Q.yz * 2.0 + 5.0)) * (1.0 - uLow * 0.6);
      if (sk == 0) { float wear = smoothstep(0.6, 0.9, (gp ? 1.0 - min(edge, 1.0 - edge) * 5.0 : edge) + 0.35 * (w3 - 0.5) + 0.25 * (w2 - 0.5)) * (1.0 - uLow * 0.3), turn = 0.5 + 0.5 * sin(gp ? edge * 160.0 : L.z * 90.0 + length(L.xy) * 24.0), flake = hs(floor(gp ? vec2(edge, ao) * 400.0 : L.xy * 300.0 + L.z * 170.0)), grime = smoothstep(0.55, 0.85, w2);
        a = mix(vec3(0.19, 0.022, 0.065), vec3(0.36, 0.06, 0.13), w1) * (0.9 + 0.1 * turn) * (1.0 - grime * 0.35) + vec3(0.3, 0.1, 0.12) * step(0.975, flake) * (1.0 - uLow); rg = 0.28 + grime * 0.3; cc = 1.4 * (1.0 - wear) * (1.0 - grime * 0.5); cvv += grime * 0.25 + scr * 0.0;
        a = mix(a, a * 1.8 + 0.06, scr * 0.5);
        if (wear > 0.5) { met = 1.0; F0m = mix(vec3(0.6, 0.58, 0.56), vec3(0.86, 0.66, 0.38), w3) * (0.85 + 0.15 * turn); rg = 0.2 + 0.25 * w2; } }
      if (sk == 1 || sk == 4) { met = 1.0; float bru = vn(gp ? vec2(edge * 12.0, ao * 160.0) : vec2(L.x * 40.0 + L.y * 7.0, L.z * 160.0)), grime = smoothstep(0.5, 0.85, w2);
        F0m = sk == 4 ? vec3(0.86, 0.86, 0.88) : vec3(0.34, 0.34, 0.37) * (0.78 + 0.45 * bru); rg = sk == 4 ? 0.07 + 0.08 * bru : 0.26 + 0.2 * bru;
        F0m = mix(F0m, vec3(0.05, 0.045, 0.045), grime * (sk == 4 ? 0.3 : 0.7)); rg = mix(rg, 0.72, grime * 0.8); cvv += grime * 0.3; F0m = mix(F0m, vec3(0.85, 0.83, 0.8), scr * 0.6); rg = mix(rg, 0.12, scr);
        if (gp && sk == 1) { vec2 rf = fract(vec2(edge * 7.0, ao * 8.0)) - 0.5; float rd = length(rf), row = smoothstep(0.1, 0.0, abs(fract(ao * 2.0 + 0.25) - 0.5)), riv = smoothstep(0.2, 0.12, rd) * row * (1.0 - uLow * 0.5);
          F0m = mix(F0m, vec3(0.78, 0.62, 0.42), riv); rg = mix(rg, 0.2, riv); cvv += smoothstep(0.26, 0.19, rd) * (1.0 - riv) * row * 0.5; if (uLow < 0.5) n = normalize(n + vec3(rf * 1.6, 0.0) * riv); } }
      if (sk == 2) { met = 1.0; float pat = smoothstep(0.5, 0.8, w2); F0m = mix(vec3(0.76, 0.54, 0.25), vec3(0.95, 0.78, 0.47), w3); rg = 0.18 + 0.14 * w1;
        F0m = mix(F0m, vec3(0.1, 0.14, 0.09), pat * 0.75); rg = mix(rg, 0.7, pat); cvv += pat * 0.25; F0m = mix(F0m, vec3(1.0, 0.88, 0.62), smoothstep(0.85, 1.0, edge) * 0.6 + scr * 0.5); rg = mix(rg, 0.1, scr); }
      if (sk == 3) { float rib = 0.5 + 0.5 * sin(edge * 260.0), fer = step(0.84, fract(edge * 5.0)); a = vec3(0.045, 0.03, 0.04) * (0.8 + 0.4 * rib); rg = 0.55 - 0.2 * rib; cc = 0.35; cvv += (1.0 - rib) * 0.25;
        if (fer > 0.5) { met = 1.0; F0m = vec3(0.8, 0.6, 0.3); rg = 0.25; }
        emi += CO * gl * (0.08 + 0.55 * smoothstep(0.82, 1.0, fract(edge * 3.0 - tt * 1.2))) * (1.0 - fer) * (1.0 - fx);   /* (the sac's light pulsing up the cables) */
        if (uLow < 0.5) n = normalize(n + vec3(0.0, 0.0, (rib - 0.5) * 0.3)); }
      dsat = fx * 0.5;
      if (uLow < 0.5) n = normalize(n + (vec3(vn(Q.yz * 9.0), vn(Q.zx * 9.0 + 3.0), vn(Q.xy * 9.0 + 7.0)) - 0.5) * 0.06); }
    /* ---- the shared light: key, soft shadows and occlusion from the pass's occluders, sky / floor bounce, reflected environment, specular, clear coat, light through, rim ---- */
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float nd0 = dot(n, uLK), ndl = max(0.0, nd0) * oSH, wrap = max(0.0, (nd0 + 0.4) / 1.4) * mix(1.0, oSH, 0.7), nv = max(0.0, dot(n, uV)), fr5 = pow(1.0 - nv, 5.0);
    vec3 rr = reflect(-uV, n), ambC = mix(gnd, sky, 0.5 + 0.5 * dot(n, uUP)) * (0.55 + 0.45 * occ); float ru = dot(rr, uUP), nhh = max(0.0, dot(n, hq)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nhh, pw) * (pw + 2.0) / 8.0 * ndl;
    vec3 envC = mix(gnd * 0.8, sky * 1.7, smoothstep(-0.35, 0.4, ru)) + uAmb * 0.9 * smoothstep(0.85, 0.97, dot(rr, uLS)) / (1.0 + rg * 5.0), col;
    if (met > 0.5) { vec3 Fr = F0m + (1.0 - F0m) * fr5; col = Fr * (envC * 1.3 * occ + spec * uAmb * 1.4) + F0m * 0.4 * (wrap * uAmb + ambC); }
    else col = a * (mix(ndl, wrap, 0.45) * uAmb + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * uAmb * 0.9) * (0.04 + 0.96 * fr5 * (1.0 - rg * 0.6));
    { float ink = id == 1450 ? 0.5 : id == 1452 ? 0.45 : id == 1453 ? 0.4 : id == 1456 ? 0.3 : id == 1458 ? 0.35 : 0.0; col *= 1.0 - ink * smoothstep(0.74, 0.97, 1.0 - nv) * (gp ? 0.6 : 1.0) * (1.0 - uLow * 0.3); }   /* (v482 KB polish: inked contours at the turning edges) */
    if (cc > 0.0) col += cc * (pow(nhh, 200.0) * 3.2 * ndl * uAmb + 0.28 * fr5 * envC) * occ;
    col += thru * (0.45 + 0.55 * max(0.0, -nd0)) * uAmb + pow(1.0 - nv, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.6 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    if (dsat > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.78, 0.74, 0.78) * 0.7, dsat); }
    col += emi + vec3(1.0, 0.95, 0.92) * fl2 * (0.22 + 0.45 * pow(1.0 - nv, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</KB-CHO-MAT>*/
  /*<XO-CATH-MAT ids 1610..1639 (v484 XO: 20zzl3a-orryg-gl.js, ORRYG_GL: Orryg the Unborn Infinity, the Cathedral of Uncreation's last guardian). A standalone block (it always returns; separate ifs inside). Lit as Rift 11's bosses: albedo, roughness, clear coat, cavity, the pass's occluder spheres (occlusion and soft key shadows between the egg, the ribs and the organs), a sky / floor bounce, a reflected environment, light through thin parts, the rim, normal detail from noise. uGlow his light (breath, charge), uGlow2 a blow's flash, uFx the death (his lights go out, the colour drains). Patterns come from edge / ao (the parts are rewritten or placed every frame).
     1610 the egg: .0 a petal's outer face (edge along it base 0 .. tip 1, ao across it 0..1 + 2 x the petal): overlapping obsidian feather plates under a lacquer coat; .1 its inner face (the cavity's lining, star-flecked); .2 the bowl (edge its height, ao round it): the same plates, and the three birth scars facing the party (uSpill 3 bits: which are lit, uWear the newest one's flare)
     1611 ivory: .0 a rib's face (edge along it 0 foot .. 1 crown, ao across it 0 outer edge .. 1 inner edge; uSpill which rib, uWear its seed): glazed bone porcelain, pearl-pink, kintsugi cracks filled with gold, gold filigree along both edges, a row of pointed doorways holding miniature cities, seas and lit doors (rows of small eyes from afar), small oculi above them; .2 a flat luminous disc eye (edge 0 its middle .. 1 its gold rim); .3 a pinnacle / a hanging spire (edge along, gold tip, lit windows); .4 a lowered rib arm (edge along it, ao round it + 2 x the arm): gold collars, filigree, and on arm uWear the gold-filled fracture and the wound's sign (uSpill its light)
     1612 gold (tarnished): .0 a ring's band (ao round it, edge round its section: engraved ticks), .1 studs, finials, spokes (brighter), .2 brass joints and the heart's cage (riveted)
     1613 organ (mint jelly, lit from within): .0 lobes, .1 a hot core / the heart's cut face, .2 the heart's halves (gold veins), .3 a watchful disc (edge its radius), .4 its pupil, .5 a jellyfish bell (see-through: drawn in a group of its own below 1 alpha), .6 a tentacle (edge along it)
     1614 limb: .0 an inverted spire (edge along it root 0 .. needle point 1, ao round it): black lacquer, brass collars, lit lancets in every tier, a needle with two knobs; .1 a cord of darkness; .2 the heart's cord (brass ferrules)
     1615 the cavity: .0 its moving stars (unlit: L its own place), .1 the little arena, .2 the party's tiny silhouettes, .3 the four tiny worlds (ao which one + round it; uSpill 1 + the one overloading)
     1616 light: .0 mint, .1 gold, .2 coral, .3 white>*/
  if (id >= 1610 && id <= 1639) {
    int sk = int((vA.x - float(id)) * 10.0 + 0.5); bool gp = uKind > 1.5;
    float tt = uTime, gl = clamp(uGlow, 0.0, 3.0), fl2 = clamp(uGlow2, 0.0, 1.5), fx = clamp(uFx, 0.0, 1.0), lit = 1.0 - fx, sp = clamp(uSpill, 0.0, 1.0);
    vec3 hq = normalize(uLK + uV), MINT = vec3(0.61, 0.94, 0.87), CORL = vec3(0.9, 0.54, 0.53), GLD = vec3(1.0, 0.8, 0.46);
    vec3 sky = uRim * 0.13 + uAmb * 0.08 + vec3(0.03, 0.02, 0.05), gnd = uAmb * vec3(0.1, 0.085, 0.11) + uRim * 0.05;
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0), F0m = vec3(0.04); float rg = 0.5, cc = 0.0, cvv = 0.0, occ = 1.0, met = 0.0, dsat = 0.0;
    /* ---- 1616 light ---- */
    if (id == 1616) { vec3 lc = sk == 0 ? MINT : sk == 1 ? GLD : sk == 2 ? CORL : vec3(1.0); vec3 c = lc * (0.35 + gl) * lit; gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    /* ---- 1615 the cavity ---- */
    if (id == 1615) {
      if (sk == 0) { vec2 q = L.xz * 0.14 + vec2(L.y * 0.06, 0.0); float nb = lbF(q * 1.4 + vec2(tt * 0.015, -tt * 0.02)), nb2 = vn(q * 3.1 - vec2(0.0, tt * 0.03) + 7.0);
        vec3 c = mix(vec3(0.03, 0.012, 0.06), vec3(0.3, 0.1, 0.42), smoothstep(0.3, 0.72, nb)); c += vec3(0.75, 0.3, 0.55) * smoothstep(0.58, 0.9, nb) * nb2 * 0.6;
        float d0 = length((L.xz - vec2(0.0, -2.4)) * vec2(1.0, 0.7)); c += vec3(0.85, 0.6, 0.95) * exp(-d0 * d0 / 40.0) * 0.5;
        for (int k = 0; k < 2; k++) { float sc = k == 0 ? 6.0 : 13.0; vec2 sq = q * sc + vec2(0.0, -tt * (k == 0 ? 0.12 : 0.05)) + float(k) * 13.7, ci = floor(sq), f = fract(sq) - 0.5 - (vec2(hs(ci), hs(ci + 5.1)) - 0.5) * 0.6; float h = hs(ci + 9.3), tw = 0.6 + 0.4 * sin(tt * (1.5 + 4.0 * h) + h * 40.0); c += vec3(1.0, 0.95, 0.98) * smoothstep(0.11 * (0.4 + h), 0.0, length(f)) * step(0.55, h) * tw * (k == 0 ? 1.4 : 0.8); }
        c *= (0.75 + 0.5 * gl) * (1.0 - 0.85 * fx); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
      if (sk == 1) { float r = length(L.xy - vec2(0.0, 4.6)), rn = clamp(smoothstep(0.09, 0.03, abs(r - 1.3)) + smoothstep(0.09, 0.03, abs(r - 2.5)) + smoothstep(0.12, 0.04, abs(r - 3.5)), 0.0, 1.0); a = mix(vec3(0.7, 0.6, 0.68), vec3(0.8, 0.66, 0.4), rn); rg = 0.3; cc = 0.5; emi = vec3(1.0, 0.84, 0.66) * (0.62 + 0.4 * gl) * lit * (0.55 + 0.45 * smoothstep(3.8, 0.5, r)) + GLD * rn * 0.5 * lit; }
      if (sk == 2) { a = vec3(0.012, 0.008, 0.02); rg = 0.6; emi = MINT * pow(1.0 - max(0.0, dot(n, uV)), 2.0) * 0.55 * lit; }
      if (sk == 3) { float wi = floor(ao + 0.01), av = fract(ao), lat = edge, ov = step(abs(uSpill - 1.0 - wi), 0.4), pu = 0.6 + 0.4 * sin(tt * 7.0);
        vec3 wc = wi < 0.5 ? vec3(0.16, 0.07, 0.06) : wi < 1.5 ? vec3(0.12, 0.36, 0.46) : wi < 2.5 ? vec3(0.78, 0.84, 0.9) : vec3(0.42, 0.62, 0.3), oc = wi < 0.5 ? vec3(1.0, 0.45, 0.3) : wi < 1.5 ? vec3(0.7, 0.98, 0.94) : wi < 2.5 ? vec3(1.0, 0.95, 0.8) : vec3(0.72, 0.95, 0.5);
        float w1 = vn(vec2(av * 9.0, lat * 6.0) + wi * 7.0), seam = wi < 0.5 ? smoothstep(0.05, 0.0, abs(lat - 0.5 - 0.12 * sin(av * 18.0))) : wi < 1.5 ? smoothstep(0.45, 0.4, lat) * 0.5 : wi < 2.5 ? step(0.5, fract(av * 6.0 + lat * 3.0)) * 0.4 : smoothstep(0.12, 0.0, abs(fract(av * 3.0) - 0.5) - 0.2 * (1.0 - lat));
        a = wc * (0.7 + 0.6 * w1); rg = (wi > 1.5 && wi < 2.5) ? 0.15 : 0.5; cc = 0.4; emi = oc * (seam * 0.5 + ov * gl * (0.7 + 0.8 * pu)) * lit; }
      dsat = fx * 0.6; }
    /* ---- 1610 the egg ---- */
    if (id == 1610) { float pa = sk == 2 ? fract(ao * 6.0) : fract(ao * 0.5) * 2.0, pb = edge;
      vec2 sc = vec2(pa * 2.0, pb * (sk == 2 ? 3.0 : 5.5)); sc.x += 0.5 * mod(floor(sc.y), 2.0); vec2 f = fract(sc);
      float chev = abs(f.x - 0.5) - (0.5 - 0.46 * f.y), seam = smoothstep(0.035, 0.0, abs(chev)), fib = vn(vec2(pa * 70.0, pb * 5.0)), w1 = vn(vec2(pa * 3.0, pb * 4.0) + 3.0), tipS = smoothstep(0.45, 1.0, f.y) * step(chev, 0.0), quill = smoothstep(0.04, 0.0, abs(f.x - 0.5)) * (1.0 - f.y) * step(chev, 0.0);
      a = mix(vec3(0.022, 0.016, 0.036), vec3(0.07, 0.048, 0.105), fib * 0.5 + w1 * 0.5); a *= 1.0 - 0.6 * seam; a += vec3(0.035, 0.022, 0.055) * tipS + vec3(0.02, 0.014, 0.03) * quill;
      rg = 0.2 + 0.18 * fib; cc = 1.3 * (1.0 - seam * 0.7); cvv += seam * 0.5 + smoothstep(0.22, 0.0, f.y) * 0.3 * step(chev, 0.0);
      if (sk != 2) { float brd = smoothstep(0.05, 0.0, min(pa, 0.98 - pa)); cvv += brd * 0.45; emi += vec3(0.25, 0.1, 0.4) * brd * 0.06 * gl * lit; }
      if (sk == 1) { a = vec3(0.03, 0.012, 0.05); cc = 0.3; rg = 0.5; emi = vec3(0.3, 0.11, 0.42) * (0.12 + 0.2 * gl) * (0.5 + 0.5 * w1) * lit + vec3(0.9, 0.85, 1.0) * step(0.985, hs(floor(vec2(pa * 60.0, pb * 90.0)))) * 0.6 * lit; }
      if (sk == 2) { float bits = floor(uSpill + 0.5); for (int k = 0; k < 3; k++) { float uc = 0.25 + (float(k) - 1.0) * 0.06, vv = clamp((edge - 0.3) / 0.62, 0.0, 1.0), wd = 0.012 * sin(vv * 3.1416) + 0.0015, d = abs(ao - uc) - wd * (0.6 + 0.5 * vn(vec2(edge * 30.0, float(k)))), on = mod(floor(bits / pow(2.0, float(k)) + 0.001), 2.0), ln = smoothstep(0.004, 0.0, d) * step(0.3, edge) * step(edge, 0.92);
          a = mix(a, vec3(0.5, 0.4, 0.2), ln * 0.85); rg = mix(rg, 0.3, ln); cc *= 1.0 - ln; emi += mix(GLD, MINT, 0.35) * ln * on * (1.1 + 0.9 * clamp(uWear, 0.0, 1.0)) * lit + GLD * smoothstep(0.03, 0.0, d) * on * 0.25 * lit; } }
      dsat = fx * 0.3; if (uLow < 0.5) n = normalize(n + (vec3(vn(sc * 5.0), vn(sc * 5.0 + 3.0), vn(sc * 5.0 + 7.0)) - 0.5) * 0.1 + vec3(0.0, 0.0, (f.y - 0.5) * 0.12 * step(chev, 0.0))); }
    /* ---- 1611 ivory ---- */
    if (id == 1611) { float s = edge, v = fract(ao * 0.5) * 2.0;
      if (sk == 2) { float r = edge, pu = 0.85 + 0.15 * sin(tt * 1.3 + uWear * 20.0); if (r < 0.83) { vec3 c = mix(vec3(1.0, 1.0, 0.95), MINT, smoothstep(0.15, 0.95, r)) * (0.9 + 0.7 * gl) * pu * lit + vec3(0.05, 0.06, 0.07); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; } met = 1.0; F0m = vec3(0.9, 0.74, 0.42); rg = 0.22; }
      else { vec2 pq = sk == 4 ? vec2(s * 14.0, v * 4.0) : sk == 3 ? vec2(s * 3.0, v * 2.0) : vec2(s * 30.0, v * 6.0); float w1 = vn(pq * 0.5 + uWear * 9.0), w2 = lbF(pq * 0.22 + 5.0 + uWear * 3.0), w3 = vn(pq * 4.0);
        a = mix(vec3(0.8, 0.76, 0.68), vec3(0.97, 0.94, 0.88), w1); a = mix(a, vec3(0.94, 0.78, 0.8), smoothstep(0.45, 0.8, w2) * 0.38); a = mix(a, vec3(0.62, 0.57, 0.5), smoothstep(0.6, 0.88, vn(pq * 0.9 + 11.0)) * 0.25);
        rg = 0.3 + 0.15 * w3; cc = 0.6; thru = vec3(0.5, 0.3, 0.3) * 0.08;
        vec2 ce = lbC(pq * (sk == 4 ? 0.55 : 0.32) + uWear * 17.0); float crk = smoothstep(0.05, 0.0, ce.y - ce.x) * smoothstep(0.42, 0.6, vn(pq * 0.12 + 3.0 + uWear * 5.0)) * (1.0 - uLow * 0.3), gold = crk, emis = 0.0; vec3 ec = vec3(0.0);
        if (sk == 0) { float trim = smoothstep(0.012, 0.004, abs(v - 0.045)) + smoothstep(0.012, 0.004, abs(v - 0.955)) + 0.6 * smoothstep(0.006, 0.002, abs(v - 0.1));
          float cs = (s - 0.1) / 0.84 * 15.0, ci = floor(cs), cf = fract(cs) - 0.5, vv = (v - 0.5) / 0.42, inr = step(0.0, cs) * step(cs, 15.0), hw = 0.37 * (1.0 - pow(1.0 - clamp(vv * 1.7, 0.0, 1.0), 2.2)), d = hw - abs(cf), inA = smoothstep(0.0, 0.02, d) * step(0.0, vv) * step(vv, 0.97) * inr, rim = smoothstep(0.05, 0.015, abs(d)) * step(-0.05, vv) * step(vv, 1.0) * inr, h = hs(vec2(ci, 3.0 + floor(uSpill + 0.5)));
          gold = max(gold, max(trim, rim));
          if (inA > 0.01) { float dep = smoothstep(0.0, 0.25, d); vec3 sc0 = vec3(0.07, 0.035, 0.1);
            if (h < 0.46) { float bx = cf * 9.0 + h * 13.0, bi = floor(bx), bh = 0.25 + 0.6 * hs(vec2(bi, ci)), bld = step(1.0 - vv, bh), win = step(0.6, hs(floor(vec2(bx * 3.0, vv * 22.0)) + ci)) * bld; sc0 = mix(sc0, mix(vec3(0.55, 0.25, 0.3), vec3(0.95, 0.56, 0.5), hs(vec2(bi, 7.0))), bld * 0.9); ec = sc0 * bld * 0.55 + vec3(1.0, 0.8, 0.5) * win * 0.9; }
            else if (h < 0.72) { float sea = smoothstep(0.62, 0.68, vv), fall = smoothstep(0.03, 0.0, abs(cf - (h - 0.6) * 1.5)) * step(0.2, vv) * step(vv, 0.68); sc0 = mix(sc0, vec3(0.2, 0.55, 0.52), sea); ec = MINT * (sea * (0.45 + 0.3 * sin(vv * 90.0 + tt * 2.0 + cf * 9.0)) + fall * 0.9); }
            else { float door = smoothstep(0.1, 0.03, abs(cf)) * smoothstep(0.25, 0.4, vv), hal = exp(-cf * cf * 30.0) * smoothstep(0.1, 0.6, vv); ec = vec3(1.0, 0.85, 0.6) * (door * 1.3 + hal * 0.35); }
            a = mix(a, sc0, inA); emis = inA; cvv += inA * (1.0 - dep) * 0.5; cc *= 1.0 - inA; gold = max(gold * (1.0 - inA), rim); }
          float os = (s - 0.14) / 0.76 * 26.0, od = length(vec2(fract(os) - 0.5, (v - 0.33) * 3.64)), oin = step(0.0, os) * step(os, 26.0), ocu = smoothstep(0.2, 0.15, od) * oin, orim = smoothstep(0.05, 0.02, abs(od - 0.22)) * oin;
          a = mix(a, vec3(0.1, 0.07, 0.12), ocu); ec += mix(vec3(1.0), MINT, 0.5) * ocu * (0.5 + 0.5 * step(0.5, hs(vec2(floor(os), 9.0)))) * 0.8; emis = max(emis, ocu); gold = max(gold * (1.0 - ocu), orim); }
        if (sk == 3) { gold = max(gold, smoothstep(0.78, 0.9, s)); float wn = step(0.72, hs(floor(vec2(s * 7.0, v * 5.0)))) * step(s, 0.7) * step(0.1, s); ec += CORL * wn * 0.9; emis = max(emis, wn); }
        if (sk == 4) { float arm = floor(ao * 0.5 + 0.01), col1 = smoothstep(0.02, 0.01, abs(s - 0.03)) + smoothstep(0.025, 0.012, abs(s - 0.5)) + smoothstep(0.012, 0.006, abs(s - 0.44)) + smoothstep(0.012, 0.006, abs(s - 0.56)) + smoothstep(0.86, 0.92, s); gold = max(gold, clamp(col1, 0.0, 1.0));
          float fil = smoothstep(0.455, 0.475, abs(fract(v * 2.0) - 0.5)) * step(0.08, s) * step(s, 0.84); gold = max(gold, fil * 0.9);
          if (abs(arm - uWear) < 0.5) { float zz = abs(fract(v * 2.0 + 0.25) - 0.5) - 0.25, jag = zz + 0.035 * sin(s * 90.0) + 0.02 * sin(s * 37.0 + 1.0), band = step(0.56, s) * step(s, 0.86), wcr = smoothstep(0.03, 0.008, abs(jag)) * band; vec2 wp = vec2((s - 0.71) * 9.0, zz * 6.0); float wr = length(wp), sg2 = smoothstep(0.12, 0.05, abs(wr - 0.62)) * step(0.14, abs(wp.y)), wg = clamp(wcr + sg2, 0.0, 1.0);
            gold = max(gold, wg); ec += GLD * wg * (0.35 + 2.2 * sp * (0.75 + 0.25 * sin(tt * 7.0))); emis = max(emis, wg * (0.3 + 0.7 * sp)); cvv += smoothstep(0.08, 0.02, abs(jag)) * (1.0 - wcr) * 0.4 * band; } }
        if (gold > 0.5) { met = 1.0; F0m = mix(vec3(0.66, 0.5, 0.26), vec3(0.98, 0.83, 0.5), w3); rg = 0.2 + 0.2 * w1; cc = 0.0; } else cvv += gold * 0.3;
        emi += ec * (0.35 + 0.65 * min(gl, 1.5)) * lit; if (emis > 0.5 && gold < 0.5) rg = 0.6;
        if (uLow < 0.5) n = normalize(n + (vec3(vn(pq * 2.3), vn(pq * 2.3 + 3.0), vn(pq * 2.3 + 7.0)) - 0.5) * 0.14); }
      dsat = fx * 0.55; }
    /* ---- 1612 gold ---- */
    if (id == 1612) { met = 1.0; vec2 pq = vec2(ao * 60.0, edge * 6.0); float w1 = vn(pq * 0.7), w2 = lbF(pq * 0.3 + 2.0), bru = vn(vec2(pq.x * 3.0, pq.y * 40.0)), tarn = smoothstep(0.5, 0.8, w2) * (sk == 1 ? 0.5 : 1.0);
      F0m = (sk == 2 ? mix(vec3(0.62, 0.45, 0.22), vec3(0.86, 0.66, 0.34), w1) : mix(vec3(0.72, 0.58, 0.32), vec3(0.98, 0.84, 0.52), w1)) * (0.85 + 0.25 * bru); rg = (sk == 1 ? 0.16 : 0.24) + 0.14 * bru;
      F0m = mix(F0m, vec3(0.1, 0.11, 0.07), tarn * 0.75); rg = mix(rg, 0.75, tarn); cvv += tarn * 0.2;
      if (sk == 0) { float tick = smoothstep(0.08, 0.03, abs(fract(ao * 96.0) - 0.5)) * step(0.3, fract(edge + 0.1)) * step(fract(edge + 0.1), 0.7) * step(0.4, hs(vec2(floor(ao * 96.0), 1.0))); F0m = mix(F0m, vec3(0.07, 0.07, 0.05), tick * 0.85); rg = mix(rg, 0.7, tick); cvv += tick * 0.4; }
      if (sk == 2) { vec2 rc = vec2(ao * 8.0, edge * 5.0), rf = fract(rc) - 0.5; float riv = smoothstep(0.2, 0.12, length(rf)) * step(0.7, hs(floor(rc))); F0m = mix(F0m, vec3(0.95, 0.8, 0.5), riv); rg = mix(rg, 0.15, riv); }
      dsat = fx * 0.4; if (uLow < 0.5) n = normalize(n + (vec3(vn(pq * 3.0), vn(pq * 3.0 + 3.0), vn(pq * 3.0 + 7.0)) - 0.5) * 0.1); }
    /* ---- 1613 organ ---- */
    if (id == 1613) { float ndv = max(0.0, dot(n, uV)), pu = 0.75 + 0.25 * sin(tt * 2.2 + uWear * 9.0);
      if (sk == 3 || sk == 4) { float r = edge; vec3 c = mix(vec3(0.02, 0.1, 0.1), vec3(0.1, 0.42, 0.4), smoothstep(0.3, 1.0, r)) + MINT * smoothstep(0.82, 1.0, r) * 0.7;
        if (sk == 3) { float rn = 0.5 + 0.5 * sin(r * 38.0 - tt * 1.2); c = mix(vec3(1.0, 1.0, 0.96), MINT, smoothstep(0.2, 1.0, r)) * (1.0 + 0.4 * gl) * (0.9 + 0.1 * rn) + GLD * smoothstep(0.9, 0.97, r) * 0.6; }
        c *= lit; gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
      float fres = pow(1.0 - ndv, 1.6);
      if (sk == 5) { /* the bell: a see-through frilled membrane, bright at its grazing edges and its frill, gold-flecked radial canals (alpha from the angle) */ float can = smoothstep(0.05, 0.0, abs(fract(ao * 16.0) - 0.5) - 0.42) * step(0.08, edge), frl = smoothstep(0.82, 1.0, edge), ring = smoothstep(0.03, 0.0, abs(edge - 0.62));
        vec3 c = mix(vec3(0.1, 0.36, 0.34), vec3(0.85, 1.0, 0.96), fres) * (0.25 + 1.25 * fres) + MINT * (can * 0.35 + frl * 0.6 + ring * 0.45) + vec3(1.0, 0.94, 0.86) * pow(max(0.0, dot(n, hq)), 60.0) * 0.8; c *= (0.6 + 0.5 * gl) * pu * lit + 0.04;
        float al = uAlpha * clamp(0.2 + 0.8 * fres + 0.35 * frl + 0.2 * can, 0.0, 1.0); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * al, al * 0.85); return; }
      float rb = 0.5 + 0.5 * sin(edge * (sk == 2 ? 26.0 : sk == 6 ? 40.0 : 34.0) + sin(ao * 6.2832 * 3.0) * 1.5), vein = smoothstep(0.06, 0.0, abs(vn(vec2(ao * 14.0, edge * 9.0) + uWear) - 0.5));
      /* jelly: a deep sea-green body that lets the light through, bright mint at the grazing edges, ribbed; a hot pale core */
      a = mix(vec3(0.1, 0.27, 0.26), vec3(0.32, 0.6, 0.55), 0.3 + 0.5 * rb); rg = 0.16; cc = 1.0; thru = MINT * 0.6;
      emi = (vec3(0.12, 0.42, 0.38) * (0.4 + 0.3 * rb) + mix(MINT, vec3(0.92, 1.0, 0.97), fres) * fres * 1.15) * (0.55 + 0.5 * gl) * pu * lit;
      if (sk == 1) emi = mix(vec3(0.95, 1.0, 0.97), MINT, 0.3 * fres) * (0.95 + 0.8 * gl) * pu * lit;
      if (sk == 6) { a *= 0.8; emi = mix(vec3(0.2, 0.6, 0.55), vec3(0.85, 1.0, 0.95), 0.5 + 0.5 * rb) * (0.3 + 0.7 * fres + 0.4 * smoothstep(0.75, 1.0, edge)) * (0.5 + 0.5 * gl) * pu * lit; }
      if (sk == 2) { a = mix(a, vec3(0.9, 0.75, 0.42), vein * 0.85); emi *= (1.0 - 0.75 * vein); emi += GLD * vein * 0.4 * lit + vec3(0.9, 1.0, 0.96) * pow(rb, 6.0) * 0.12 * (0.5 + gl) * lit; cvv += (1.0 - rb) * 0.25; if (vein > 0.5) { met = 1.0; F0m = vec3(0.9, 0.72, 0.4); rg = 0.25; cc = 0.0; } }
      a = mix(a, vec3(0.36, 0.4, 0.4), fx * 0.8); dsat = fx * 0.5; }
    /* ---- 1614 limb ---- */
    if (id == 1614) { float u = edge, v = ao;
      if (sk == 0) { float w1 = vn(vec2(u * 40.0, v * 16.0)), col1 = 0.0, t0 = 0.0, t1 = 0.06;
        for (int k = 0; k < 5; k++) { float c = k == 0 ? 0.06 : k == 1 ? 0.19 : k == 2 ? 0.33 : k == 3 ? 0.47 : 0.6; col1 = max(col1, smoothstep(0.016, 0.008, abs(u - c))); if (u > c) { t0 = c; t1 = k == 0 ? 0.19 : k == 1 ? 0.33 : k == 2 ? 0.47 : k == 3 ? 0.6 : 0.66; } }
        col1 = max(col1, smoothstep(0.012, 0.005, abs(u - 0.72)) + smoothstep(0.012, 0.005, abs(u - 0.83)));
        float tf = clamp((u - t0) / (t1 - t0), 0.0, 1.0), wv = fract(v * 8.0) - 0.5, tin = step(0.2, tf) * step(tf, 0.86) * step(0.06, u) * step(u, 0.6), lanc = step(abs(wv), 0.17 * (1.0 - pow(max(0.0, 1.0 - (tf - 0.2) / 0.25), 2.0))) * tin, flk = 0.75 + 0.25 * sin(tt * 3.0 + floor(v * 8.0) * 2.4 + t0 * 40.0), frm = smoothstep(0.06, 0.02, abs(abs(wv) - 0.2)) * tin;
        a = vec3(0.022, 0.018, 0.034) * (0.7 + 0.6 * w1); rg = 0.24 + 0.1 * w1; cc = 1.1; cvv += smoothstep(0.4, 0.5, abs(wv)) * 0.35;
        if (col1 > 0.5 || frm > 0.6) { met = 1.0; F0m = mix(vec3(0.6, 0.45, 0.22), vec3(0.95, 0.78, 0.45), w1); rg = 0.22; cc = 0.0; }
        else if (lanc > 0.5) { a = vec3(0.1, 0.05, 0.03); emi = vec3(1.0, 0.7, 0.34) * (0.55 + 0.6 * gl) * flk * (0.6 + 0.4 * (1.0 - tf)) * lit; cc = 0.0; }
        if (u > 0.9) emi += GLD * smoothstep(0.9, 1.0, u) * 0.3 * lit; }
      else { float tw = 0.5 + 0.5 * sin(u * 120.0 + v * 6.2832 * 2.0); a = vec3(0.014, 0.01, 0.022) * (0.7 + 0.5 * tw); rg = 0.55; cc = 0.25; cvv += (1.0 - tw) * 0.2;
        emi = vec3(0.3, 0.14, 0.42) * 0.05 * lit + MINT * smoothstep(0.985, 1.0, fract(u * 3.0 - tt * 0.25)) * 0.5 * gl * lit;
        if (sk == 2 && abs(fract(u * 4.0) - 0.5) < 0.015) { met = 1.0; F0m = vec3(0.85, 0.66, 0.34); rg = 0.25; cc = 0.0; } }
      dsat = fx * 0.4; }
    /* ---- the shared light: key, soft shadows and occlusion from the pass's occluders, sky / floor bounce, reflected environment, specular, clear coat, light through, rim ---- */
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float nd0 = dot(n, uLK), ndl = max(0.0, nd0) * oSH, wrap = max(0.0, (nd0 + 0.4) / 1.4) * mix(1.0, oSH, 0.7), nv = max(0.0, dot(n, uV)), fr5 = pow(1.0 - nv, 5.0);
    vec3 rr = reflect(-uV, n), ambC = mix(gnd, sky, 0.5 + 0.5 * dot(n, uUP)) * (0.55 + 0.45 * occ); float ru = dot(rr, uUP), nhh = max(0.0, dot(n, hq)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nhh, pw) * (pw + 2.0) / 8.0 * ndl;
    vec3 envC = mix(gnd * 0.8, sky * 1.7, smoothstep(-0.35, 0.4, ru)) + uAmb * 0.9 * smoothstep(0.85, 0.97, dot(rr, uLS)) / (1.0 + rg * 5.0), col;
    if (met > 0.5) { vec3 Fr = F0m + (1.0 - F0m) * fr5; col = Fr * (envC * 1.3 * occ + spec * uAmb * 1.4) + F0m * 0.4 * (wrap * uAmb + ambC); }
    else col = a * (mix(ndl, wrap, 0.45) * uAmb + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * uAmb * 0.9) * (0.04 + 0.96 * fr5 * (1.0 - rg * 0.6));
    if (cc > 0.0) col += cc * (pow(nhh, 200.0) * 3.2 * ndl * uAmb + 0.28 * fr5 * envC) * occ;
    col += thru * (0.45 + 0.55 * max(0.0, -nd0)) * uAmb + pow(1.0 - nv, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.6 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    if (dsat > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.8, 0.78, 0.86) * 0.62, dsat); }
    col += emi + vec3(1.0, 0.97, 0.92) * fl2 * (0.2 + 0.4 * pow(1.0 - nv, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</XO-CATH-MAT>*/
  vec3 alb = vec3(0.03, 0.026, 0.038), F0 = vec3(0.17, 0.16, 0.21), em = vec3(0.0); float rough = 0.27, metal = 1.0, cav = 0.0, wear = 0.0, coat = 0.0;
  if (id == 1) { alb = vec3(0.12, 0.12, 0.13); F0 = vec3(0.55, 0.56, 0.6); rough = 0.3; }
  else if (id == 2) { alb = vec3(0.3, 0.3, 0.32); F0 = vec3(0.95, 0.95, 0.98); rough = 0.16; }
  else if (id == 3) { alb = vec3(0.55, 0.38, 0.1); F0 = vec3(1.0, 0.78, 0.36); rough = 0.22; }
  else if (id == 4) { alb = vec3(0.62, 0.05, 0.08); F0 = vec3(0.06, 0.05, 0.05); rough = 0.55; metal = 0.0; }
  else if (id == 5) { alb = vec3(0.32, 0.012, 0.035); F0 = vec3(0.07, 0.06, 0.06); rough = 0.12; metal = 0.0; coat = 1.2; }
  else if (id == 6 || id == 8) { float ndv = max(0.0, dot(n, uV)), k = 0.55 + 0.6 * ndv * ndv, fl = 0.85 + 0.3 * vn(L.xy * 30.0 + L.z * 7.0);
    vec3 e = id == 6 ? vec3(0.85, 0.32, 1.7) : vec3(1.2, 0.85, 1.7); float g = 0.75 + 0.9 * uGlow;
    gl_FragColor = vec4(vec3(tone(e.r * k * fl * g), tone(e.g * k * fl * g), tone(e.b * k * fl * g)) * uAlpha, uAlpha); return; }
  else if (id == 7) { float k = 0.6 + 0.4 * ao; gl_FragColor = vec4(vec3(0.016, 0.012, 0.024) * k * uAlpha, uAlpha); return; }
  else if (id == 9) { alb = vec3(0.55, 0.55, 0.6); F0 = vec3(0.9, 0.9, 0.95); rough = 0.2; }
  else if (id == 10) { alb = vec3(0.025, 0.022, 0.03); F0 = vec3(0.05); rough = 0.55; metal = 0.0; }
  else if (id == 11) { alb = vec3(0.2, 0.2, 0.22); F0 = vec3(0.7, 0.72, 0.77); rough = 0.14; }
  else if (id == 12) { alb = vec3(0.5, 0.35, 0.8); F0 = vec3(0.7, 0.6, 0.85); rough = 0.12; em = vec3(0.65, 0.25, 1.3) * (0.5 + uGlow); }
  else if (id == 13) { alb = vec3(0.4, 0.03, 0.05); F0 = vec3(0.05, 0.04, 0.04); rough = 0.5; metal = 0.0; }
  else if (id == 14) {   // faceted translucent ice (flat-shaded crystal blades; ao carries 1 - the place along the blade): deep sapphire
    // at the root to luminous cyan at the tip, the studio seen through it (a fake refraction), sharp reflections, bright
    // white facet edges, internal cracks, a fresnel rim, frost
    float tp = clamp(1.0 - ao, 0.0, 1.0), ndv = max(0.001, dot(n, uV)), w1 = vn(L.xy * 7.0 + L.z * 3.0), w2 = vn(L.yz * 6.0 + L.x * 4.0);
    float k1 = abs(fract(dot(L, vec3(5.1, 3.3, 4.2)) + w1 * 1.6) - 0.5), k2 = abs(fract(dot(L, vec3(-3.7, 6.1, 2.4)) + w2 * 1.6) - 0.5);
    float crack = smoothstep(0.035, 0.0, min(k1, k2)) * smoothstep(0.25, 0.5, vn(L.zx * 3.0 + L.y * 2.0));
    vec3 deep = vec3(0.01, 0.045, 0.5), mid = vec3(0.04, 0.3, 1.15), tipc = vec3(0.3, 0.95, 1.5);
    vec3 body = mix(mix(deep, mid, smoothstep(0.0, 0.55, tp + 0.25 * (w1 - 0.5))), tipc, smoothstep(0.45, 1.0, tp)) * (0.55 + 0.45 * (1.0 - ndv * ndv * 0.7));
    vec3 rf = refract(-uV, n, 0.72); float e2; float tr = env(normalize(n * (0.6 * (w2 - 0.5)) - rf), 0.25, e2); body += mid * tr * 0.4 + vec3(0.15, 0.5, 0.95) * e2 * 0.45;
    float wrap = max(0.0, dot(n, uLK) * 0.5 + 0.5); body *= 0.5 + 0.75 * wrap * wrap;
    vec3 r = 2.0 * ndv * n - uV; float ec; float ev = env(r, 0.05, ec); float F = 0.05 + 0.95 * pow(1.0 - ndv, 4.0);
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), spec = pow(nh, 260.0) * 12.0 * max(0.0, dot(n, uLK));
    vec3 c = body + (ev * F * 0.9 + spec) * vec3(0.8, 0.92, 1.1) + ec * F * uRim * 1.2 + pow(1.0 - ndv, 3.0) * vec3(0.1, 0.5, 0.9) * 0.6;
    c += crack * vec3(0.5, 0.9, 1.3) * (0.5 + uGlow);
    float eg = smoothstep(0.8, 1.0, edge); c = mix(c, vec3(0.82, 0.95, 1.2) * (0.6 + 0.6 * ev + 0.4 * wrap), eg * 0.85);
    float fr = smoothstep(0.55, 0.95, dot(n, uUP) * 0.55 + vn(L.xy * 38.0 + L.z * 17.0) * 0.75); c = mix(c, vec3(0.75, 0.87, 1.0) * (0.45 + 0.55 * wrap), fr * 0.3 * (1.0 - uLow));
    c += (vec3(0.0, 0.1, 0.32) + tipc * 0.22 * tp) * (0.5 + uGlow) * (0.6 + 0.4 * w2);
    if (uGlow2 > 0.0) { float core = ndv * ndv * (0.55 + 0.45 * w1), vein = smoothstep(0.09, 0.0, min(k1, k2));   // (lit from within: a core seen through the flat faces, brighter veins, cracks and edges)
      c += uGlow2 * (vec3(0.03, 0.3, 1.2) * core * (0.35 + 0.5 * tp) + vec3(0.2, 0.7, 1.4) * vein * 0.4 + crack * vec3(0.7, 1.0, 1.3) * 0.9 + eg * vec3(0.3, 0.75, 1.2) * 0.7); }
    c = frostFx(c, L);
    gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
  else if (id == 15) { alb = vec3(0.022, 0.022, 0.026); F0 = vec3(0.04); rough = 0.8; metal = 0.0;   // rough rubber: fine sidewall ribs, dusty wear
    float rr = length(L.xz); cav += 0.35 * step(0.5, fract(rr * 46.0)) * step(rr, 0.47); alb *= 0.75 + 0.6 * vn(L.xz * 30.0 + L.y * 11.0); }
  else if (id == 16) { float ndv = max(0.0, dot(n, uV)), k = 0.6 + 0.6 * ndv * ndv, fl = 0.88 + 0.24 * vn(L.xy * 26.0 + L.z * 9.0), g = 0.55 + 1.1 * uGlow;   // cyan energy
    vec3 c = frostFx(vec3(0.22, 1.25, 1.75) * k * fl * g, L); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
  else if (id == 17) { alb = vec3(0.018, 0.018, 0.022); F0 = vec3(0.045); rough = 0.42; metal = 0.0;   // the black saddle: quilted leather
    vec2 q = vec2(L.x + L.y, L.x - L.y) * 9.0; vec2 f = abs(fract(q) - 0.5); float st = min(f.x, f.y); if (st < 0.04) cav += 0.7; else n = normalize(n + vec3(fract(q.x) - 0.5, fract(q.y) - 0.5, 0.0) * 0.5); }
  else if (id == 18) { alb = vec3(0.045, 0.047, 0.055); F0 = vec3(0.3, 0.31, 0.34); rough = 0.42;   // dark machinery: cast, ribbed
    cav += 0.3 * step(0.6, fract((L.x + L.z * 0.4) * 24.0)); rough *= 0.8 + 0.5 * vn(L.xy * 22.0 + L.z * 13.0); em += vec3(0.05, 0.04, 0.3) * uSpill; }
  else if (id == 19) { alb = vec3(0.3, 0.31, 0.34); F0 = vec3(0.93, 0.94, 0.98); rough = 0.17;   // polished silver armour: panel seams, rivets
    vec3 an = abs(NL); vec2 uv = an.z >= an.x && an.z >= an.y ? L.xy : an.y >= an.x ? L.xz : L.yz;
    float row = floor(uv.y / 0.19), fu = fract(uv.x / 0.31 + mod(row, 2.0) * 0.5), fv = fract(uv.y / 0.19), du = min(fu, 1.0 - fu) * 0.31, dv = min(fv, 1.0 - fv) * 0.19, dm = min(du, dv);
    if (dm < 0.005) cav += (1.0 - dm / 0.005) * 0.9; else if (dm < 0.016) wear += 0.3;
    float rd = length(vec2(du, dv) - 0.028); if (rd < 0.011) { rough = 0.1; wear += 0.5; if (rd > 0.007) cav += 0.5; }
    rough *= 0.75 + 0.6 * vn(L.xy * 9.0 + L.z * 5.0);
    if (uLow < 0.5) { n = normalize(n + (vec3(vn(L.yz * 3.3), vn(L.zx * 3.3 + 5.0), vn(L.xy * 3.3 + 9.0)) - 0.5) * 0.1);   // (plates are never dead flat)
      vec2 cell = vec2(floor(uv.x / 0.31 + mod(row, 2.0) * 0.5), row); float hc = hs(cell + 3.7);
      if (dm > 0.03) { if (hc > 0.7) { float g2 = abs(fract((fu * 0.5 + fv) * 5.0) - 0.5); if (g2 < 0.035 && fv > 0.25 && fv < 0.75) cav += 0.55; }                 // (engraved chevrons)
        else if (hc > 0.5) { float g3 = abs(fract(fu * 9.0) - 0.5); if (g3 < 0.14 && fu > 0.5 && fu < 0.9 && fv > 0.3 && fv < 0.62) { cav += 0.9; rough = 0.5; } }     // (vent slots)
        else if (hc < 0.12) { if (fu > 0.2 && fu < 0.52 && fv > 0.4 && fv < 0.52) { float st = step(0.5, fract((fu + fv * 0.6) * 14.0)); alb = mix(vec3(0.02), vec3(0.2, 0.25, 0.9), st); F0 = vec3(0.1); rough = 0.4; em += st * vec3(0.06, 0.07, 0.5) * (0.4 + uGlow); } } }   // (a hazard inlay)
      float sc2 = vn(uv * vec2(60.0, 7.0)); if (sc2 > 0.78) rough *= 0.6; }
    rough *= 0.85; em += vec3(0.07, 0.06, 0.42) * uSpill * smoothstep(0.35, -0.7, dot(n, uUP)) * (0.6 + 0.4 * vn(L.xy * 2.0));
    float fz = smoothstep(0.62, 0.95, edge * 0.5 + dot(n, uUP) * 0.3 + vn(L.xy * 31.0 + L.z * 19.0) * 0.55) * (1.0 - uLow); if (fz > 0.0) { alb = mix(alb, vec3(0.7, 0.8, 0.95), fz * 0.8); F0 = mix(F0, vec3(0.3, 0.4, 0.55), fz * 0.8); rough = mix(rough, 0.6, fz); } }   // (frost gathering on the armour's edges)
  else if (id == 20) { float ndv = max(0.0, dot(n, uV)), k = 0.55 + 0.7 * ndv * ndv, fl = 0.85 + 0.3 * vn(L.xy * 22.0 + L.z * 9.0), g = 0.6 + 1.1 * uGlow;   // the engine's light: a deep electric violet-blue, white-hot at its heart
    vec3 c = frostFx((vec3(0.3, 0.16, 1.7) + vec3(0.3, 0.32, 0.3) * pow(ndv, 8.0)) * k * fl * g * 0.85, L); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
  else if (id == 21) { float h = clamp(L.x * -2.4 - 0.9 + 0.5 * vn(L.yz * 14.0), 0.0, 1.0);   // heat-tinted steel (an exhaust tip): straw to purple to blue
    alb = mix(vec3(0.3, 0.3, 0.32), mix(vec3(0.5, 0.36, 0.12), vec3(0.2, 0.14, 0.5), smoothstep(0.3, 0.9, h)), smoothstep(0.0, 0.3, h)) * 0.6; F0 = mix(vec3(0.9, 0.9, 0.93), mix(vec3(1.0, 0.75, 0.35), vec3(0.45, 0.4, 1.0), smoothstep(0.3, 0.9, h)), smoothstep(0.0, 0.3, h)); rough = 0.2; }
  else if (id >= 22 && id <= 26) {   // ---- plant tissue. Petals and leaves: vA.y = along the blade (0 root, 1 tip), vA.z = across it (0.5 the midrib)
    float al = clamp(edge, 0.0, 1.0), ac = clamp(ao, 0.0, 1.0), d = abs(ac - 0.5) * 2.0, under = dot(normalize(vN), uV) < -0.02 ? 1.0 : 0.0, ndv = max(0.0, dot(n, uV)); vec3 c;
    if (id == 22) {   // a leaf: emerald to spring green, a pale-gold midrib and side veins, waxy, lit yellow-green from behind
      vec3 alb = mix(vec3(0.012, 0.15, 0.055), vec3(0.2, 0.55, 0.1), smoothstep(0.0, 1.0, al + 0.2 * (vn(vec2(al * 9.0, ac * 6.0)) - 0.5)));
      float mid = smoothstep(0.075 * (1.0 - 0.6 * al), 0.0, d), sf = abs(fract(al * 8.0 - d * 1.9) - 0.5), side = smoothstep(0.07, 0.0, sf) * (1.0 - d * 0.55) * step(0.04, d), fine = smoothstep(0.1, 0.0, abs(fract(al * 31.0 - d * 5.0 + ac * 13.0) - 0.5)) * 0.25;
      alb = mix(alb, vec3(0.78, 0.72, 0.36), min(1.0, mid * 0.9 + side * 0.5)) * (1.0 - fine * 0.25) * (1.0 - 0.45 * under) * (0.82 + 0.18 * (1.0 - d * d));
      n = normalize(n + (vec3(vn(L.yz * 17.0), vn(L.zx * 17.0 + 3.0), vn(L.xy * 17.0 + 7.0)) - 0.5) * 0.12);
      c = petalLit(alb, n, vec3(0.5, 0.75, 0.08), 70.0, 0.55 * (1.0 - under));
      vec3 r = 2.0 * ndv * n - uV; float e2; float ce = env(r, 0.08, e2); c += (0.04 + 0.96 * pow(1.0 - ndv, 5.0)) * (ce + e2) * 0.4 * (1.0 - under); }
    else if (id == 23) {   // a pink petal: deep rose in the fold, rich pink, blush at the ruffled edge; fine veins; satin; glows warm pink from behind
      float t2 = max(al, d * 0.92 * smoothstep(0.1, 0.6, al));
      vec3 alb = mix(mix(vec3(0.42, 0.0, 0.09), vec3(1.0, 0.1, 0.36), smoothstep(0.0, 0.5, al)), vec3(1.0, 0.56, 0.7), smoothstep(0.66, 1.0, t2)) * (0.72 + 0.28 * smoothstep(0.0, 0.3, al));
      float vv = smoothstep(0.16, 0.0, abs(fract((ac - 0.5) * (22.0 - 9.0 * al) + 0.5 + 0.25 * vn(vec2(al * 7.0, ac * 3.0))) - 0.5)) * (1.0 - 0.6 * al);
      alb *= (1.0 - 0.2 * vv) * (1.0 - 0.3 * under) * (0.9 + 0.2 * vn(vec2(ac * 40.0, al * 5.0)));
      c = petalLit(alb, n, vec3(1.0, 0.3, 0.48), 9.0, 0.34) + pow(1.0 - ndv, 2.5) * vec3(0.55, 0.22, 0.34) * 0.4; c = mix(vec3(dot(c, vec3(0.3, 0.5, 0.2))), c, 1.18);
      c += uGlow * vec3(1.15, 0.42, 0.6) * pow(1.0 - al, 2.0) * (0.8 + 0.4 * (1.0 - d)); }
    else if (id == 24) {   // a pearl petal: white, ivory toward the root, a pink bounce, an iridescent sheen at grazing angles
      vec3 alb = mix(vec3(0.9, 0.7, 0.6), vec3(0.94, 0.94, 0.96), smoothstep(0.0, 0.62, al)) * (0.74 + 0.26 * smoothstep(0.0, 0.5, al)) * (1.0 - 0.14 * d * d * (1.0 - 0.5 * al));   // (pink-ivory and shaded toward the base and the sides: neighbours read apart)
      alb *= (1.0 - 0.1 * smoothstep(0.2, 0.0, abs(fract((ac - 0.5) * 16.0 + 0.5) - 0.5)) * (1.0 - al)) * (1.0 - 0.2 * under);
      c = petalLit(alb, n, vec3(1.0, 0.8, 0.78), 16.0, 0.4) + alb * 0.07; float fr = pow(1.0 - ndv, 2.2);
      c += (0.5 + 0.5 * cos(6.2832 * (fr * 1.4 + al * 0.6 + vec3(0.0, 0.33, 0.67)))) * fr * 0.4 + vec3(0.12, 0.02, 0.05) * (1.0 - (0.5 + 0.5 * dot(n, uUP)));
      c += uGlow * vec3(1.1, 1.0, 0.85) * (0.22 + 0.6 * pow(1.0 - al, 2.0)); }
    else if (id == 25) {   // a green tentacle (a tube: its own normal runs the veins length-wise): a paler belly, a soft sheen
      float belly = smoothstep(0.15, -0.7, dot(n, uUP)), vs = smoothstep(0.5, 0.72, vn(NL.xy * 8.0 + NL.z * 6.0));
      vec3 alb = mix(vec3(0.03, 0.27, 0.07), vec3(0.42, 0.62, 0.22), belly) * (1.0 - 0.3 * vs) * (0.85 + 0.3 * vn(L.xy * 9.0 + L.z * 5.0));
      c = petalLit(alb, n, vec3(0.4, 0.65, 0.08), 28.0, 0.45) + pow(1.0 - ndv, 3.0) * vec3(0.2, 0.45, 0.15) * 0.4; }
    else {                 // a white tentacle: pearl, a cool rim
      vec3 alb = vec3(0.9, 0.9, 0.9) * (0.9 + 0.1 * smoothstep(0.5, 0.72, vn(NL.xy * 8.0 + NL.z * 6.0))) - vec3(0.0, 0.02, 0.06) * smoothstep(0.15, -0.7, dot(n, uUP));
      c = petalLit(alb, n, vec3(0.9, 0.85, 0.8), 30.0, 0.5) + pow(1.0 - ndv, 2.4) * vec3(0.45, 0.75, 1.1) * 0.6 + uGlow * vec3(0.3, 0.5, 0.4) * 0.3; }
    c = frostFx(c, L); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
  else if (id >= 30 && id <= 36) {   // ---- premium cel shading (Jaws). vA.y = 1 at a panel line or a plate's edge; vA.z = 1 sound paint, 0 worn to bare metal
    float lit, ndv = max(0.0, dot(n, uV)), hm = 0.5 + 0.5 * dot(n, uUP); vec3 c, r = 2.0 * ndv * n - uV;
    float line = smoothstep(0.82, 0.95, edge), scr = 0.0, occ = 1.0 - 0.3 * smoothstep(0.35, 0.8, edge) * (1.0 - line);   // (occ: the recess beside a panel line or a plate's step is in shade)
    if (uLow < 0.5) { float s1 = abs(fract(L.x * 11.0 + L.y * 7.0 + L.z * 5.0 + vn(L.xz * 4.0) * 2.5) - 0.5); if (s1 < 0.012 && hs(vec2(floor(L.x * 11.0 + L.y * 7.0 + L.z * 5.0), floor(L.z * 5.0))) > 0.6) scr = 1.0; }   // (fine scratches)
    if (id == 30) {   // cobalt paint: three blue bands, a tight gloss band and a soft sky band, panel variation, panel lines, chips to bare metal beside edges
      vec3 cell = floor(L * 2.6 + 0.5); float pv = hs(cell.xy + cell.z * 7.3) - 0.5;
      c = cel3(vec3(0.012, 0.045, 0.22), vec3(0.03, 0.16, 0.62), vec3(0.12, 0.37, 0.96), n, lit) * (1.0 + 0.18 * pv) * occ;
      c += celSpec(n, 0.955) * vec3(0.5, 0.72, 1.0) * 0.45 * (1.0 - 0.8 * smoothstep(0.7, 0.95, dot(n, uUP))) + smoothstep(0.3, 0.36, r.z) * (1.0 - smoothstep(0.52, 0.6, r.z)) * vec3(0.1, 0.22, 0.4) * (0.4 + 0.6 * lit);
      float chip = smoothstep(0.64, 0.72, vn(L.xy * 23.0 + L.z * 17.0) * (0.3 + 0.62 * smoothstep(0.55, 0.85, edge)) + (1.0 - clamp(ao, 0.0, 1.0)) * 0.75) * (1.0 - line) * (1.0 - uLow);   // (chips only beside a panel line or where vA.z marks a worn edge)
      vec3 bare = cel3(vec3(0.2, 0.22, 0.27), vec3(0.55, 0.58, 0.63), vec3(0.95, 0.96, 1.0), n, lit); c = mix(c, bare, chip * uWear);
      c = min(c, vec3(0.17, 0.44, 1.12)); c = mix(c, c * 1.5 + 0.06, scr * 0.5) * (1.0 - 0.8 * line) + celRim(n) + vec3(0.42, 0.72, 0.95) * uGlow2 * (line * 0.7 + 0.25 * smoothstep(0.35, 0.8, edge) * (1.0 - line) + 0.05); }   // (a ceiling: a flat fin square to the light stays cobalt)
    else if (id == 31) {   // chrome: a stylised sky and ground with a hard horizon, one sharp key band, brushed machining
      float t = r.z + 0.045 * (vn(vec2(L.x * 2.0, (L.y + L.z) * 60.0)) - 0.5) * (1.0 - uLow);
      vec3 sky = mix(vec3(0.86, 0.93, 1.0), vec3(0.18, 0.34, 0.72), smoothstep(0.08, 0.85, t)), gnd = mix(vec3(0.07, 0.09, 0.15), vec3(0.4, 0.44, 0.54), smoothstep(-0.9, -0.04, t));
      c = mix(gnd, sky, smoothstep(-0.025, 0.025, t)) + smoothstep(0.0, 0.025, t) * (1.0 - smoothstep(0.07, 0.11, t)) * 0.42 + smoothstep(0.4, 0.48, t) * (1.0 - smoothstep(0.56, 0.66, t)) * 0.14;   // (a hard horizon, a hot line over it, a soft second band higher up)
      vec3 cell = floor(L * 3.0 + 0.5); c *= 0.93 + 0.14 * hs(cell.xy + cell.z * 5.1); c *= occ;
      cel3(vec3(0.0), vec3(0.5), vec3(1.0), n, lit); c *= 0.7 + 0.45 * lit; c += celSpec(n, 0.94) * 0.9 + smoothstep(0.8, 0.83, dot(r, uLS)) * 0.25;
      c = mix(c, c * 0.7, scr * 0.6) * (1.0 - 0.75 * line) + celRim(n) + vec3(0.42, 0.72, 0.95) * uGlow2 * line * 0.6; }
    else if (id == 32) {   // dark steel: recessed machinery, matte, a cyan bounce from the emitters near it (spill)
      c = cel3(vec3(0.01, 0.013, 0.026), vec3(0.042, 0.05, 0.075), vec3(0.12, 0.14, 0.19), n, lit) * (0.85 + 0.3 * vn(L.xy * 14.0 + L.z * 9.0)) * occ; c *= 1.0 - 0.18 * smoothstep(0.35, 0.5, abs(fract(length(L.yz) * 30.0) - 0.5)) * (1.0 - uLow);   // (turned machining rings)
      c *= 1.0 - 0.35 * step(0.62, fract((L.x + L.z * 0.35) * 18.0)) * (1.0 - uLow); c += celSpec(n, 0.9) * 0.1 + vec3(0.03, 0.42, 0.62) * uSpill * (0.2 + 0.5 * (1.0 - hm)) * (0.6 + 0.4 * lit);
      c *= 1.0 - 0.7 * line; }
    else if (id == 33) {   // reactor cyan: water-energy with its structure showing: bands flowing along the mesh's own x, cell walls, a darker limb
      float f = fract(L.x * 3.2 - uTime * 0.7 + 0.25 * vn(L.yz * 5.0)), bandf = smoothstep(0.0, 0.12, f) * (1.0 - smoothstep(0.55, 0.95, f)), wall = smoothstep(0.42, 0.5, abs(fract(atan(L.z, L.y) * 1.2732 + 0.5) - 0.5)), g = 0.75 + 1.5 * uGlow;
      float cau = vn(vec2(L.x * 9.0 - uTime * 1.6, atan(L.z, L.y) * 3.0)), fine = smoothstep(0.62, 0.8, cau);
      c = mix(vec3(0.03, 0.17, 0.38), vec3(0.42, 0.82, 1.2), bandf) * (0.55 + 0.45 * ndv) + vec3(0.7, 0.92, 1.1) * fine * bandf * 0.45;   // (baby blue)
      c = c * g * (1.0 - 0.62 * wall) * (1.0 - 0.5 * line) + vec3(0.25, 0.5, 0.65) * pow(1.0 - ndv, 2.0) * (0.4 + 0.4 * uGlow); }
    else if (id == 34) {   // a tooth: off-white enamel-chrome, hard bands, a sharp glint
      c = cel3(vec3(0.42, 0.47, 0.6), vec3(0.8, 0.83, 0.87), vec3(1.0, 1.0, 0.97), n, lit) + celSpec(n, 0.93) * 0.6 + smoothstep(0.0, 0.04, r.z) * (1.0 - smoothstep(0.1, 0.16, r.z)) * vec3(0.12, 0.16, 0.22);
      c = c * (1.0 - 0.6 * line) + celRim(n); }
    else if (id == 36) {   // cel leather (a seat): near-black navy in three bands, quilted stitching, a soft sheen
      vec2 qd = vec2(L.x + L.y, L.x - L.y) * 14.0; vec2 fq = abs(fract(qd) - 0.5); float stc = smoothstep(0.06, 0.02, min(fq.x, fq.y));
      c = cel3(vec3(0.008, 0.01, 0.022), vec3(0.03, 0.036, 0.062), vec3(0.085, 0.1, 0.15), n, lit) * (1.0 - 0.55 * stc) + celSpec(n, 0.9) * vec3(0.1, 0.13, 0.2) + celRim(n) * 0.6; c *= 1.0 - 0.6 * line; }
    else {                 // canopy glass: dark blue, semi-gloss: a hard sky reflection, a glint streak, a lighter limb
      c = cel3(vec3(0.004, 0.012, 0.045), vec3(0.01, 0.035, 0.11), vec3(0.03, 0.09, 0.24), n, lit);
      c += smoothstep(0.25, 0.3, r.z) * (1.0 - smoothstep(0.62, 0.7, r.z)) * vec3(0.12, 0.28, 0.52) * (0.5 + 0.5 * lit) + celSpec(n, 0.985) * vec3(0.9, 0.97, 1.0) + smoothstep(0.55, 0.75, 1.0 - ndv) * vec3(0.05, 0.18, 0.32) + vec3(0.02, 0.2, 0.3) * uSpill * 0.4;
      c += (vec3(0.18, 0.42, 0.62) * smoothstep(0.35, 0.95, 1.0 - ndv) + vec3(0.35, 0.65, 0.9) * smoothstep(0.55, 0.6, r.z) * (1.0 - smoothstep(0.66, 0.72, r.z))) * uGlow2 * 1.6;   // (uGlow2: Jaws' baby-blue light on the canopy)
      c *= 1.0 - 0.7 * line; }
    c = frostFx(c, L); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
  else if (id == 37) {   // ---- a Tidal Pool's water (Jaws): a unit disc on the floor (its own x-y). uGlow2 = forming 0..1, uWear = draining (+) or bursting (-) 0..1,
    // uGlow = claimed 0..1 (brighter, swirling), uSpill = the pool's seed. Feathered: it writes its own alpha (premultiplied), nothing past its lapping rim.
    vec2 q = L.xy; float rr = length(q), ang = atan(q.y, q.x), sd = uSpill * 7.13, t = uTime;
    float form = clamp(uGlow2, 0.0, 1.0), dr = max(uWear, 0.0), bu = max(-uWear, 0.0), clm = clamp(uGlow, 0.0, 1.0), fe = 1.0 - pow(1.0 - form, 3.0);
    float R0 = mix(0.25, 1.0, fe) * (1.0 - 0.85 * dr) * (1.0 + 0.45 * bu), rn = rr / max(R0, 0.02);
    float lap = 0.022 * sin(ang * 5.0 + t * 1.7 + sd) + 0.014 * sin(ang * 11.0 - t * 2.3 + sd * 2.0) + 0.018 * sin(ang * 3.0 + t * 0.9 - sd), eR = 1.0 + lap;   // (the rim laps in and out)
    if (rn > eR + 0.14) discard;
    float sw = clm * (t * 1.8 + (1.0 - min(rn, 1.0)) * 3.5) + 0.25 * t + dr * (1.0 - min(rn, 1.0)) * 9.0,   // (a drain: the water spirals in)
          ca = cos(sw), sa = sin(sw); vec2 p = vec2(q.x * ca - q.y * sa, q.x * sa + q.y * ca) / max(R0, 0.3);   // (claimed: the water swirls)
    vec2 c1 = p * 4.2 + vec2(t * 0.31, -t * 0.23) + sd; float n1 = vn(c1 + vn(c1 * 0.7 + t * 0.17) * 1.6), n2 = vn(p * 5.6 - vec2(t * 0.27, t * 0.36) + sd * 3.0 + vn(p * 3.0 - t * 0.2) * 1.2);
    float caus = smoothstep(0.09, 0.0, abs(n1 - n2)) * (0.55 + 0.45 * vn(p * 2.0 + t * 0.4)), caus2 = smoothstep(0.05, 0.0, abs(vn(p * 7.0 + t * 0.5 + 4.0) - vn(p * 7.0 - t * 0.43 + 9.0)));   // (caustics: where two moving fields cross)
    float rip = sin(rn * 15.0 - t * 2.8 + sd) * 0.5 + 0.5, rip2 = sin(rn * 23.0 - t * 4.1 + ang * 0.0 + sd * 1.3) * 0.5 + 0.5, ripK = smoothstep(0.15, 0.6, rn) * (1.0 - smoothstep(0.85, 1.0, rn));   // (ripples running out)
    vec3 deep = vec3(0.02, 0.1, 0.3), shal = vec3(0.17, 0.5, 0.86), c = mix(deep, shal, smoothstep(0.05, 0.95, rn * rn));   // (deeper toward the centre)
    c *= 0.85 + 0.25 * ripK * (rip * 0.7 + rip2 * 0.3);
    c += vec3(0.45, 0.82, 1.1) * (caus * 0.7 + caus2 * 0.35) * (0.55 + 0.45 * rn) * (1.0 + 0.8 * clm);
    float spiral = clm * smoothstep(0.55, 1.0, sin(ang * 3.0 - rn * 9.0 + t * 5.0)) * (1.0 - smoothstep(0.7, 1.0, rn)) * smoothstep(0.08, 0.3, rn); c += vec3(0.6, 0.9, 1.15) * spiral * 0.55;
    float fb = smoothstep(eR - 0.2, eR - 0.05, rn) * (1.0 - smoothstep(eR - 0.02, eR + 0.1, rn)), fn = vn(vec2(ang * 9.0 + t * 0.6, rn * 14.0 - t * 1.2) + sd) * 0.6 + vn(vec2(ang * 23.0 - t, rn * 30.0) + sd) * 0.4;
    float foam = fb * smoothstep(0.35, 0.7, fn + 0.25 * sin(t * 2.2 + ang * 4.0 + sd));   // (a foamy luminous rim)
    c = mix(c, vec3(0.75, 0.93, 1.1), foam * 0.85) + vec3(0.3, 0.65, 0.95) * fb * 0.45;
    vec2 gc = floor(p * 9.0); float gh = hs(gc + sd), gl = step(0.93, gh) * pow(max(0.0, sin(t * (3.0 + gh * 6.0) + gh * 40.0)), 12.0) * smoothstep(0.08, 0.0, length(fract(p * 9.0) - 0.5) - 0.06) * (1.0 - smoothstep(0.9, 1.0, rn));   // (glints)
    float bb = step(0.9, hs(gc * 1.7 + sd + 3.0)) * smoothstep(0.1, 0.0, abs(length(fract(p * 9.0 + vec2(0.0, t * 0.2)) - 0.5) - 0.12)) * (1.0 - rn);   // (small bubbles)
    c += vec3(1.0) * gl * 1.4 + vec3(0.7, 0.9, 1.0) * bb * 0.35;
    float lift = 0.85 + 0.15 * sin(t * 1.3 + sd) + 0.6 * clm; c *= lift * (1.0 - 0.45 * dr); c += vec3(0.5, 0.8, 1.0) * (1.0 - smoothstep(0.0, 0.18, abs(rn - (0.3 + 0.7 * bu)))) * bu * 2.2 + vec3(0.6, 0.85, 1.0) * bu * (1.0 - bu) * 0.6;   // (claimed: brighter; a burst: a bright ring running out)
    float a = (1.0 - smoothstep(eR - 0.04, eR + 0.12, rn)) * mix(0.82, 0.62, smoothstep(0.3, 1.0, rn)) * smoothstep(0.0, 0.35, form) * (1.0 - dr * dr) * (1.0 - bu * bu);
    a = max(a, foam * 0.9 * smoothstep(0.0, 0.3, form) * (1.0 - dr) * (1.0 - bu)); a *= uAlpha;
    gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * a, a); return; }
  else if (id == 27) { alb = vec3(0.52, 0.47, 0.34); F0 = vec3(1.0, 0.94, 0.8); rough = 0.13;   // the ring's metal (its axis the mesh's own z): pale gold-white, an engraved vine with green enamel leaves
    float ang = atan(L.y, L.x), fu = fract(ang / 6.2832 * 18.0), v = clamp(L.z * 10.0, -1.0, 1.0), wv = 0.42 * sin(fu * 6.2832);
    if (abs(v - wv) < 0.07) { cav += 0.75; rough = 0.3; alb *= 0.35; F0 *= 0.3; }                                             // (the stem)
    vec2 lf = vec2((fract(fu * 2.0) - 0.5) * 1.7, v - wv - 0.3 * (fu < 0.5 ? 1.0 : -1.0)); float le = dot(lf * vec2(1.0, 2.6), lf * vec2(1.0, 2.6));
    if (le < 0.16) { alb = vec3(0.012, 0.32, 0.13) * (0.7 + 0.6 * step(abs(lf.x * 0.35 + lf.y), 0.03)); F0 = vec3(0.07); rough = 0.12; metal = 0.0; coat = 1.0; if (le > 0.12) cav += 0.6; }   // (a leaf of enamel, its rim cut in)
    if (abs(abs(v) - 0.86) < 0.035) cav += 0.6; }                                                     // (a bead line near each edge)
  else if (id == 28) { float ang = atan(L.y, L.x), ndv = max(0.0, dot(n, uV)), fl = 0.62 + 0.38 * sin(ang * 9.0 - uTime * 3.2 + 3.0 * vn(vec2(ang * 3.0, uTime * 0.7))), sp = vn(vec2(ang * 30.0 - uTime * 6.0, L.z * 20.0));   // mint energy, flowing round the ring
    float gr = clamp(uGlow2, 0.0, 1.0); vec3 c = frostFx((mix(vec3(0.5, 1.5, 0.95), vec3(0.32, 1.9, 0.5), gr) * fl * (1.0 + 0.6 * gr) + mix(vec3(0.9, 1.0, 0.95), vec3(0.75, 1.15, 0.8), gr) * (pow(ndv, 3.0) * 0.6 + smoothstep(0.7, 0.95, sp) * 0.7)) * (0.45 + 1.15 * uGlow), L); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }   // (uGlow2: Belladonna's ringGreen, a saturated green light)
  else if (id == 29) { alb = vec3(0.34, 0.36, 0.37); F0 = vec3(0.95, 0.97, 0.97); rough = 0.07;   // a sword's blade: pale mirror steel, a fuller line, a luminous mint edge (vA.y = 1 at the cutting edges, 0 at the spine)
    float eg = smoothstep(0.6, 1.0, edge), gr = clamp(uGlow2, 0.0, 1.0); em = mix(vec3(0.35, 1.35, 0.85), vec3(0.25, 1.7, 0.42), gr) * (eg * eg * (0.55 + 1.3 * uGlow) * (1.0 + 0.7 * gr) + (0.06 + 0.12 * gr) * uGlow);
    if (edge > 0.1 && edge < 0.16) { cav += 0.7; rough = 0.2; } rough *= 0.8 + 0.5 * vn(L.xy * 40.0 + L.z * 3.0); }
  else if (id == 48) {   // ---- Nidhogg's wing membrane: vA.y = across the panels (a finger at each whole number), vA.z = out from the arm (0) to the trailing edge (1). Dark thin leather lit through toward its edge, a network of dark veins branching out from the bones (thick there, thinning outward)
    float pu = edge, pv = ao, fi = fract(pu), pi = floor(pu), ndl = dot(n, uLK), ndv = max(0.0, dot(n, uV)), hm = 0.5 + 0.5 * dot(n, uUP), trc = clamp(uGlow2, 0.0, 1.0), w1 = vn(vec2(pu * 3.0, pv * 4.0)), w2 = vn(vec2(pu * 9.0 + 3.0, pv * 11.0));
    float d = min(fi, 1.0 - fi), sd = fi < 0.5 ? 0.0 : 1.0;   // (d: the distance from the nearer bone, across the panel)
    float vb = smoothstep(0.075, 0.035, d);   // (the vein running beside each bone)
    vec2 wq = vec2(vn(vec2(pu * 4.0, pv * 3.0) + 7.0), vn(vec2(pu * 4.0, pv * 3.0) + 13.0)) - 0.5;   // (a warp: the veins meander)
    float r1 = abs(vn(vec2(pu * 9.0, pv * 2.2) + wq * 1.0 + 2.0) * 2.0 - 1.0), r2 = abs(vn(vec2(pu * 18.0, pv * 5.5) + wq * 1.5 + 5.0) * 2.0 - 1.0), r3 = abs(vn(vec2(pu * 34.0, pv * 12.0) + wq * 2.2 + 9.0) * 2.0 - 1.0);   // (ridged noise: its zero lines form a branching network, elongated outward)
    float tp = 1.0 - 0.65 * pv;   // (every vein thins toward the edge)
    float rad = 1.0; for (int k = 1; k <= 3; k++) { float fk = float(k) / 4.0 + 0.05 * sin(pv * 7.0 + float(k) * 2.3 + pi * 1.7) + 0.08 * (wq.x); rad = min(rad, abs(fi - fk)); }   // (three main veins fanning out from the wrist across each panel)
    float b0 = smoothstep(0.03 * tp + 0.006, 0.004, rad) * smoothstep(0.02, 0.1, pv);
    float b1 = smoothstep(0.13 * tp * (1.2 - d), 0.02, r1) * smoothstep(0.04, 0.12, pv), b2 = smoothstep(0.1 * tp, 0.012, r2) * 0.85 * smoothstep(0.08, 0.18, pv), b3 = smoothstep(0.075, 0.01, r3) * 0.55 * smoothstep(0.2, 0.35, pv);
    float vein = clamp(max(max(vb, max(b0, b1)), max(b2, b3)) * smoothstep(0.0, 0.05, pv), 0.0, 1.0);
    vec3 a2 = mix(vec3(0.07, 0.005, 0.012), vec3(0.32, 0.02, 0.04), smoothstep(0.0, 0.9, pv)) * (0.8 + 0.4 * w1);   // (dark at the arm, lighter toward the edge)
    a2 = mix(a2, vec3(0.035, 0.002, 0.008), vein * 0.92);
    float wrap = max(0.0, (ndl + 0.3) / 1.3), back = max(0.0, -ndl) * (0.5 + 0.5 * max(0.0, dot(uV, -uLK) + 0.5));
    vec3 amb2 = mix(vec3(0.12, 0.07, 0.11), vec3(0.42, 0.38, 0.5), hm) * uAmb;
    vec3 trans = vec3(1.0, 0.17, 0.04) * (0.2 + 0.6 * back + 0.45 * uGlow) * (0.25 + 1.15 * smoothstep(0.15, 0.95, pv)) * (0.75 + 0.5 * w1) * (1.0 - 0.85 * vein);   // (light through the membrane: warmest toward the edge, blocked by the veins)
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh));
    vec3 c = a2 * (wrap * vec3(1.45, 1.35, 1.25) + amb2) + trans * 0.7 + pow(nh, 30.0) * 0.18 * max(0.0, ndl) * (1.0 - 0.5 * vein) + pow(1.0 - ndv, 3.0) * max(0.0, dot(n, uLR) + 0.3) * uRim * 0.3 + vec3(1.0, 0.35, 0.08) * vein * trc * 0.9;
    float hem = smoothstep(0.93, 0.985, pv) + smoothstep(0.025, 0.0, pv); c = mix(c, vec3(0.06, 0.005, 0.012), min(1.0, hem) * 0.85) + vec3(1.6, 0.8, 0.35) * trc * smoothstep(0.92, 0.99, pv) * 0.9;
    gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
  else if (id >= 140 && id <= 146) {   // ---- (v415 TI) Titan, the moss-grown stone golem (20k2jz): 140 its stone plates (140.2 a cooler stone), 141 the charcoal core between them, 142 a mossy face (142.2 a raised moss cushion), 143 a fracture (a strip: vA.y its length, vA.z 0..1 across; 143.3 an engraved marking), 144 an eye, 145 the gauntlets' basalt, 146 amber crystal. uGlow the region's golden light, uGlow2 the eyes, uSpill 1: light runs along the fractures (Celestial)
    float gg = clamp(uGlow, 0.0, 1.6), ndv0 = max(0.0, dot(n, uV)), up = dot(n, uUP), w1 = vn(L.xy * 0.55 + L.z * 0.37), w2 = vn(L.yz * 1.9 + L.x * 1.3), w3 = vn(L.xz * 5.7 + L.y * 3.9), fr = vA.x - float(id);
    vec3 AMB1 = vec3(0.95, 0.42, 0.06), GOLD1 = vec3(1.25, 0.82, 0.3), HOT1 = vec3(1.45, 1.28, 0.98);
    if (id == 143) { float x = (clamp(ao, 0.0, 1.0) - 0.5) * 2.0, core = exp(-x * x * 7.0), lip = exp(-x * x * 1.8), gv = fr > 0.15 ? 0.12 + 0.8 * gg : gg;
      if (uSpill > 0.5) gv += gg * 1.0 * smoothstep(0.6, 0.98, sin(edge * 1.6 - uTime * 6.5 + L.x * 0.7 + L.z * 0.5));   // (Celestial: light running along it)
      float fl = 0.82 + 0.18 * vn(vec2(edge * 1.7 - uTime * 2.4, L.z * 0.6 + L.y)), e = 1.0 - exp(-2.4 * gv);   // (v417 POL: warmer, brighter: ember red at the lips to rich gold at the core, a hot pale-gold heart only at full power)
      vec3 c = vec3(0.03, 0.022, 0.015) * (1.0 - 0.6 * core) + mix(vec3(1.7, 0.62, 0.1), vec3(2.3, 1.55, 0.42), core) * lip * min(1.0, e * 1.6) * fl + vec3(3.2, 2.5, 1.2) * core * core * smoothstep(0.45, 1.0, e) * 0.4 * fl;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 144) { float e = clamp(uGlow2, 0.0, 1.0), k = 0.6 + 0.4 * pow(ndv0, 1.5); vec3 c = mix(vec3(0.015, 0.02, 0.015), mix(vec3(0.42, 0.95, 0.38), vec3(1.3, 1.4, 1.22), pow(ndv0, 2.5)) * k * 1.35, e);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 146) { float k = pow(ndv0, 1.3), vein = smoothstep(0.035, 0.0, abs(vn(L.xy * 2.3 + L.z * 1.7) - 0.5)); vec3 hh = normalize(uLK + uV);
      vec3 c = mix(vec3(0.3, 0.1, 0.012), vec3(1.05, 0.58, 0.12), k) * (0.45 + 0.8 * gg) + GOLD1 * vein * (0.3 + 0.9 * gg) + HOT1 * smoothstep(0.82, 1.0, edge) * (0.25 + 0.5 * gg) + pow(max(0.0, dot(n, hh)), 90.0) * 1.4 + pow(1.0 - ndv0, 3.0) * AMB1 * 0.5;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    metal = 0.0; F0 = vec3(0.035); rough = 0.86;
    n = normalize(n + (vec3(vn(L.yz * 1.6), vn(L.zx * 1.6 + 3.0), vn(L.xy * 1.6 + 7.0)) - 0.5) * 0.28 + (vec3(vn(L.yz * 5.3 + 1.0), vn(L.zx * 5.3 + 4.0), vn(L.xy * 5.3 + 8.0)) - 0.5) * (uLow > 0.5 ? 0.0 : 0.18));   // (rough stone: lumps and grit in the light)
    alb = (fr > 0.1 && id == 140 ? vec3(0.5, 0.505, 0.5) : vec3(0.57, 0.53, 0.475)) * (0.76 + 0.38 * w1) * (0.87 + 0.2 * w2);
    float c1 = abs(fract(dot(L, vec3(0.31, 0.19, 0.27)) + w1 * 1.6) - 0.5), c2 = abs(fract(dot(L, vec3(-0.23, 0.35, 0.16)) + w2 * 1.1) - 0.5);
    float fis = smoothstep(0.024, 0.004, min(c1, c2)) * smoothstep(0.42, 0.62, vn(L.zx * 0.31 + L.y * 0.23)), pit = smoothstep(0.8, 0.9, vn(L.xy * 7.3 + L.z * 4.1)) * (1.0 - uLow);   // (a fissure net here and there; pits)
    cav += fis * 0.8 + pit * 0.55;
    alb = mix(alb, vec3(0.68, 0.65, 0.58), smoothstep(0.6, 0.95, edge) * (0.5 + 0.5 * w3) * 0.6);   // (worn pale edges)
    float lich = smoothstep(0.74, 0.8, vn(L.yz * 3.7 + L.x * 2.9)) * smoothstep(0.1, 0.6, up) * (1.0 - uLow); alb = mix(alb, w3 > 0.5 ? vec3(0.62, 0.58, 0.36) : vec3(0.55, 0.33, 0.12), lich * 0.6);   // (lichen)
    float mossK = smoothstep(0.62, 0.92, up + (w1 - 0.5) * 0.6) * smoothstep(0.45, 0.68, w2);   // (moss settles on what faces up)
    if (id == 141) { alb = vec3(0.13, 0.115, 0.1) * (0.7 + 0.6 * w2); mossK = 0.0; rough = 0.92; float mv = vn(L.xy * 0.8 + L.z * 0.6 + vec2(uTime * 0.12, 0.0)); em += AMB1 * (0.035 + 0.6 * gg) * mv * mv; }   // (the core smoulders, molten when powered)
    else if (id == 145) { alb = vec3(0.16, 0.145, 0.13) * (0.8 + 0.4 * w2); mossK *= 0.3; }
    else if (id == 142) mossK = max(mossK, fr > 0.1 ? 1.0 : smoothstep(0.44, 0.6, vn(L.xy * 0.7 + L.z * 0.45) + 0.18 * up));
    if (mossK > 0.0) { float ms = vn(L.xy * 6.5 + L.z * 4.7), tuft = smoothstep(0.68, 0.85, vn(L.yz * 13.0 + L.x * 9.0));
      vec3 mc = mix(mix(vec3(0.11, 0.22, 0.05), vec3(0.26, 0.47, 0.1), ms), vec3(0.55, 0.74, 0.22), tuft * 0.8) * (0.8 + 0.3 * w1);
      alb = mix(alb, mc, mossK); rough = mix(rough, 0.97, mossK); cav *= 1.0 - mossK * 0.7; em += vec3(0.05, 0.085, 0.012) * pow(1.0 - ndv0, 2.0) * mossK;
      n = normalize(n + (vec3(vn(L.yz * 9.0), vn(L.zx * 9.0 + 2.0), vn(L.xy * 9.0 + 5.0)) - 0.5) * 0.5 * mossK); fis *= 1.0 - mossK; }
    alb *= (1.0 - 0.3 * smoothstep(-0.25, -0.85, up)) * (1.0 - 0.75 * fis);
    em += mix(AMB1, GOLD1, gg * 0.6) * fis * (0.06 + (id == 145 ? 2.6 : 2.1) * gg) * (0.75 + 0.25 * sin(uTime * 2.6 + L.x * 0.8 + L.z)); }   // (ember in the fissures: brighter in the light; v417 POL 2.1, was 1.5)
  else if (id >= 69 && id <= 74) {   // ---- Genbu (lead): 69 sandstone armour (warm beige, stone grain, carved geometric markings, chipped edges to rust primer, dust on top), 70 burnt-orange paint (borders, fittings, drill flutes; chips to steel), 71 dark steel machinery (machined, oily), 72 polished piston chrome, 73 amber light (eyes, slots; uGlow = power, uFx-free), 74 track iron (treads along x)
    float ndv0 = max(0.0, dot(n, uV)), up = max(0.0, dot(n, uUP)), w1 = vn(L.xy * 3.1 + L.z * 1.7), w2 = vn(L.yz * 9.0 + L.x * 4.0), w3 = vn(L.xz * 27.0 + L.y * 11.0);
    if (id == 73) { vec3 hh = normalize(uLK + uV); float fl = 0.9 + 0.1 * sin(uTime * 3.0 + L.x * 9.0); vec3 c = mix(vec3(0.95, 0.38, 0.04), vec3(1.7, 1.15, 0.5), pow(ndv0, 1.6)) * (0.55 + 0.6 * uGlow) * fl + pow(max(0.0, dot(n, hh)), 160.0) * 1.2;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    float chipN = smoothstep(0.62, 0.72, w3 * 0.6 + smoothstep(0.35, 0.95, edge) * 0.55) * (1.0 - uLow);
    if (id == 69) { metal = 0.0; F0 = vec3(0.04); rough = 0.66 + 0.2 * w2; alb = vec3(0.64, 0.53, 0.38) * (0.82 + 0.3 * w1) * vec3(1.0, 0.98 + 0.04 * w2, 0.95 + 0.06 * w2);
      if (uLow < 0.5) { n = normalize(n + (vec3(vn(L.yz * 17.0), vn(L.zx * 17.0 + 3.0), vn(L.xy * 17.0 + 7.0)) - 0.5) * 0.16);   // (stone grain)
        vec3 an = abs(NL); vec2 uv = (an.z >= an.x && an.z >= an.y ? L.xy : an.y >= an.x ? L.xz : L.yz) * 2.6; vec2 g = fract(uv) - 0.5, ci = floor(uv); float mk = hs(ci) > 0.55 ? 1.0 : 0.0;   // (carved geometric markings: a stepped chevron in some cells)
        float ch = abs(abs(g.x) * 1.4 + g.y - 0.12); if (mk > 0.5 && max(abs(g.x), abs(g.y)) < 0.36 && ch < 0.035) cav += 0.9;
        float sc = abs(fract(L.x * 9.0 + L.y * 5.0 + w2 * 2.0) - 0.5); if (sc < 0.02 && hs(floor(L.xz * 6.0)) > 0.62) { alb *= 1.18; rough *= 0.8; } }   // (fine scratches)
      if (chipN > 0.0) alb = mix(alb, vec3(0.3, 0.12, 0.05), chipN);   // (chipped to the rust primer)
      if (vA.x - 69.0 > 0.15) { alb = vec3(0.2, 0.12, 0.07) * (0.75 + 0.35 * w2); rough = 0.92; cav += 0.55; }   // (69.3: a carved groove of the shell's glyphs, dark with dust and old pigment)
      alb = mix(alb, vec3(0.74, 0.66, 0.52), up * up * 0.35 * (0.6 + 0.4 * w1)); }   // (dust settled on top)
    else if (id == 70) { metal = 0.0; F0 = vec3(0.05); rough = 0.48 + 0.18 * w2; coat = 0.12; alb = vec3(0.4, 0.13, 0.04) * (0.82 + 0.3 * w1);
      if (chipN > 0.0) { metal = chipN; alb = mix(alb, vec3(0.1, 0.095, 0.1), chipN); F0 = mix(F0, vec3(0.5, 0.48, 0.47), chipN); rough = mix(rough, 0.32, chipN); }
      alb = mix(alb, vec3(0.6, 0.47, 0.34), up * up * 0.22 * w1); }
    else if (id == 71) { alb = vec3(0.07, 0.068, 0.072); F0 = vec3(0.4, 0.39, 0.41); rough = 0.38 + 0.2 * w2; if (uLow < 0.5) cav += 0.3 * step(0.66, fract((L.x + L.z * 0.4) * 18.0)); em += vec3(0.28, 0.1, 0.01) * 0.25 * uGlow * smoothstep(0.1, -0.6, dot(n, uUP)); }
    else if (id == 72) { alb = vec3(0.32, 0.32, 0.34); F0 = vec3(0.94, 0.94, 0.96); rough = 0.09 + 0.06 * w3; }
    else { metal = 0.6; alb = vec3(0.045, 0.042, 0.04); F0 = vec3(0.28, 0.27, 0.27); rough = 0.62; float tr = abs(fract(L.x * 7.0) - 0.5); cav += smoothstep(0.12, 0.02, tr) * 0.8; alb = mix(alb, vec3(0.42, 0.33, 0.23), up * 0.3 * w1); }   // (track iron, caked with dirt)
    cav += smoothstep(0.9, 0.99, edge) * 0.5; ao *= 1.0 - 0.18 * (1.0 - w1) * (1.0 - uLow);
    if (uClip.x > 0.5) { float bd = 1.0 - smoothstep(-0.05, 0.6 + 0.2 * w1, vW.z - uClip.y); if (bd > 0.0) { bd *= 0.88 + 0.12 * w2; alb = mix(alb, vec3(0.24, 0.165, 0.1) * (0.7 + 0.4 * w3), bd * 0.95); F0 = mix(F0, vec3(0.035), bd); rough = mix(rough, 0.97, bd); metal *= 1.0 - step(0.5, bd); coat *= 1.0 - bd; cav += bd * 0.7; ao *= 1.0 - 0.55 * bd; } } }   // (burrowing: caked in dirt and in shade toward the ground line, so the hull reads buried, not sliced)
  /*<CAL-FLAN-MAT ids 80..84>*/
  else if (id >= 80 && id <= 84) {   // ---- Fire Flan (worker F, 20zz6): 80 the gel (translucent: uGlow heat, uGlow2 chill, uSpill brittle cracks, uKind its phase (4 = the spent puddle), uWear its radius for the thickness, uFx a hit: + bright, - muted by the armour), 81 the molten core, 82 trapped ash, 83 a rising bubble, 84 hard facets (84.0 obsidian, its edges cooling by uGlow; 84.3 a frost crystal: uGlow its cold light, uSpill its damage). uOcc[0] = the core (world centre, radius)
    vec3 hh = normalize(uLK + uV); float ndv = max(0.0, dot(n, uV)), nh = max(0.0, dot(n, hh)), ndl = dot(n, uLK), heat = uGlow, chill = clamp(uGlow2, 0.0, 1.0);
    vec3 HOT = vec3(1.75, 1.1, 0.45), ORG = vec3(1.3, 0.4, 0.05), RED = vec3(0.6, 0.07, 0.015);
    if (id == 81 && vA.x - 81.0 > 0.15) {   // 81.3, an eye: an ember slit in the gel (its own frame: y along the slit, z across it), hot white-yellow at the heart to orange-red at the rim; uGlow its fire (flaring in wind-ups), uGlow2 how cold and dull (brittle), flickering
      // (cut to a pointed slit: thickest toward the outer end (y = +1), tapering to a point at both ends)
      float wy = (1.0 - L.y * L.y) * (0.45 + 0.55 * (L.y * 0.5 + 0.5)); if (abs(L.z) > wy) discard;
      float d = max(abs(L.z) / max(wy, 1e-3), abs(L.y)) * 0.85, cold = clamp(uGlow2, 0.0, 1.0), flk = 0.85 + 0.15 * sin(uTime * (17.0 + 9.0 * cold) + L.y * 3.0) * (0.6 + 0.4 * sin(uTime * 5.3));
      vec3 hi = mix(vec3(2.1, 1.6, 0.7), vec3(0.62, 0.1, 0.06), cold), lo = mix(vec3(1.0, 0.1, 0.02), vec3(0.22, 0.02, 0.02), cold);
      vec3 c = mix(lo, hi, smoothstep(0.92, 0.2, d)) * (0.45 + 0.75 * heat) * flk * mix(1.0, 0.12, smoothstep(0.72, 0.97, d));   // (a dark rim round the slit)
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 81) {   // the core: churning magma, a dark crust drifting over a white-hot heart, flickering (uGlow: its heat, which surges with its attacks)
      vec2 q = L.xy * 2.4 + vec2(L.z * 1.7, -L.z); float w = vn(q + vec2(uTime * 0.55, -uTime * 0.35)) * 0.62 + vn(q * 2.6 - vec2(uTime * 0.8, uTime * 0.25) + L.z * 3.0) * 0.38;
      float lim = pow(ndv, 0.55), flk = 0.88 + 0.12 * sin(uTime * 13.0 + L.x * 6.0) * vn(vec2(uTime * 4.0, L.y * 3.0)), tt = clamp((0.3 + 0.95 * w) * (0.6 + 0.6 * lim) * (0.85 + 0.45 * heat) * flk, 0.0, 1.5);
      vec3 c = tt < 0.38 ? mix(vec3(0.16, 0.02, 0.0), RED * 1.6, tt / 0.38) : tt < 0.72 ? mix(RED * 1.6, ORG * 1.15, (tt - 0.38) / 0.34) : mix(ORG * 1.15, HOT * 1.35, min(1.0, (tt - 0.72) / 0.45));
      c += pow(nh, 50.0) * 0.5 * vec3(1.0, 0.9, 0.7);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 82) {   // ash: charcoal flakes, a few edges still glowing
      float w = vn(L.xy * 37.0 + L.z * 13.0); vec3 c = vec3(0.03, 0.024, 0.022) * (0.6 + 0.8 * w) * (0.45 + 0.8 * max(0.0, ndl)) + ORG * smoothstep(0.6, 1.0, edge) * 0.35 * heat * w + pow(nh, 24.0) * 0.06;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 83) {   // a bubble: clear in the middle, a bright lit rim and a glint
      float fr = pow(1.0 - ndv, 2.0), a = uAlpha * clamp(0.1 + 0.8 * fr, 0.0, 1.0);
      vec3 c = mix(ORG, HOT, 0.6 * fr) * (0.5 + 0.9 * fr) * (0.6 + 0.6 * heat) * a + vec3(1.0, 0.95, 0.85) * (pow(nh, 60.0) * 2.6 + pow(nh, 10.0) * 0.2) * uAlpha;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)), a); return; }
    if (id == 84) {
      float ec;
      if (vA.x - 84.0 > 0.15) {   // a frost crystal: white-blue facets, frost in the hollows, a cold light inside, cracks as it is hurt
        vec3 r = 2.0 * ndv * n - uV; float w1 = vn(L.xy * 6.0 + L.z * 2.0), w2 = vn(L.yz * 13.0 + L.x * 5.0), tp = clamp(1.0 - ao, 0.0, 1.0);
        float ev = env(r, 0.08, ec), F = 0.06 + 0.94 * pow(1.0 - ndv, 4.0);
        vec3 body = mix(vec3(0.3, 0.52, 0.82), vec3(0.86, 0.95, 1.05), smoothstep(0.1, 0.95, tp * 0.75 + w1 * 0.4)) * (0.4 + 0.7 * max(0.0, ndl * 0.6 + 0.4));
        vec3 rf = refract(-uV, n, 0.75); float e2; float tr = env(normalize(rf + n * (w2 - 0.5)), 0.3, e2); body += vec3(0.3, 0.55, 0.9) * tr * 0.3;
        float frost = smoothstep(0.55, 0.85, vn(L.xy * 9.0 + L.z * 7.0) * 0.6 + (1.0 - tp) * 0.55); body = mix(body, vec3(0.9, 0.95, 1.0) * (0.6 + 0.45 * max(0.0, ndl)), frost * 0.6);
        float k1 = abs(fract(dot(L, vec3(4.1, 2.7, 3.3)) + w1 * 1.4) - 0.5), k2 = abs(fract(dot(L, vec3(-2.9, 5.3, 1.9)) + w2 * 1.2) - 0.5);
        float crk = smoothstep(0.02 + 0.03 * uSpill, 0.0, min(k1, k2)) * smoothstep(0.02, 0.3, uSpill);
        vec3 c = body + (ev * F * 0.8 + pow(nh, 220.0) * 10.0 * max(0.0, ndl)) * vec3(0.85, 0.93, 1.1) + smoothstep(0.7, 1.0, edge) * vec3(0.75, 0.88, 1.0) * 0.5;
        c += vec3(0.35, 0.8, 1.3) * uGlow * (0.2 + 0.55 * tp + 0.45 * pow(1.0 - ndv, 2.0));
        c = mix(c, vec3(0.05, 0.08, 0.16), crk * 0.85);
        gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
      // obsidian: black glass, rippled like a shell where it broke, red-hot along the fresh edges until it cools
      float w = vn(L.xy * 9.0 + L.z * 5.0); vec3 nn = normalize(n + (vec3(vn(L.yz * 21.0), vn(L.zx * 21.0 + 3.0), vn(L.xy * 21.0 + 7.0)) - 0.5) * 0.35);
      vec3 r2 = 2.0 * max(0.0, dot(nn, uV)) * nn - uV; float ev = env(r2, 0.04, ec), F = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
      vec3 c = vec3(0.014, 0.011, 0.016) * (0.6 + 0.8 * max(0.0, ndl)) + vec3(0.8, 0.85, 1.0) * ev * (0.1 + F) * 0.6 + pow(max(0.0, dot(nn, hh)), 300.0) * 6.0 * max(0.0, ndl) + ec * F * uRim * 0.6;
      float hot = smoothstep(0.8, 1.0, edge) * uGlow * (0.6 + 0.4 * w); c += mix(RED, ORG, hot) * hot * 1.2;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    // ---- the gel: only its front surface is shaded; the volume behind it is worked out from the thickness along the view.
    // vA.y (edge) carries, per vertex, how much a boiling lobe or a straining pseudopod swells the skin there
    if (dot(normalize(vN), uV) < -0.02) discard;
    float puddle = step(3.5, uKind), p3 = step(2.5, uKind) * (1.0 - puddle), lob = clamp(edge, 0.0, 1.0);
    vec3 vl = vec3(dot(uV, uM0) / max(1e-4, dot(uM0, uM0)), dot(uV, uM1) / max(1e-4, dot(uM1, uM1)), dot(uV, uM2) / max(1e-4, dot(uM2, uM2)));   // (the view direction in the gel's own frame)
    vec3 cc = uOcc[0].xyz; float cr = max(0.05, uOcc[0].w);
    float th = uWear * 2.0 * (0.12 + 0.88 * ndv);
    // where the view ray passes the core: how near (a window onto it), and how much gel lies in front of it
    vec3 toC = cc - vW; float tc = dot(toC, -uV), dc = length(toC + uV * tc), win = smoothstep(cr * 1.8, cr * 0.4, dc) * step(0.0, tc) * 0.8;
    float dS = max(0.0, length(vW - cc) - cr), sss = exp(-dS * 1.85) * (0.5 + 0.5 * heat);   // (the core's light reaching this part of the skin)
    float thin = pow(1.0 - ndv, 1.8), wrap = max(0.0, ndl * 0.55 + 0.45);
    // the gel's own light: hot toward the core and where it thins at the edge (light shining through), deep crimson only
    // where it is thick and far from the core; a ramp crimson > fire orange > amber > hot yellow
    // its eyes (uOcc[1], uOcc[2]: their centres and sizes; uOcc[3].x their fire, .y how cold): a window in the jelly over each, and their bloom in it
    float eyeH = 0.0, eyeS = 0.0; for (int e = 1; e <= 2; e++) { vec4 E = e == 1 ? uOcc[1] : uOcc[2]; if (E.w > 0.0) { vec3 tE = E.xyz - vW; float te = dot(tE, -uV), de2 = dot(tE + uV * te, tE + uV * te) / (E.w * E.w); eyeH += exp(-de2 / 2.4) * step(-0.25, te); eyeS += exp(-de2 / 7.0) * step(-0.25, te); } }
    eyeS = clamp(eyeS - eyeH * 0.6, 0.0, 1.0) * clamp(uOcc[3].x, 0.0, 1.0);   // (a dark socket in the jelly round each eye, so the slits read)
    vec3 eyeC = mix(vec3(1.9, 0.85, 0.22), vec3(0.42, 0.05, 0.035), clamp(uOcc[3].y, 0.0, 1.0)) * uOcc[3].x;
    vec3 CRIM = vec3(0.32, 0.02, 0.01), FIRE = vec3(1.08, 0.22, 0.02), AMBR = vec3(1.45, 0.6, 0.08), YEL = vec3(1.8, 1.22, 0.45);
    float lum = clamp(sss * 1.05 + thin * 0.34 * (0.6 + 0.4 * heat) + lob * 0.5, 0.0, 1.6) * (1.0 - 0.3 * chill);
    vec3 body = lum < 0.4 ? mix(CRIM, FIRE, lum / 0.4) : lum < 0.85 ? mix(FIRE, AMBR, (lum - 0.4) / 0.45) : mix(AMBR, YEL, min(1.0, (lum - 0.85) / 0.75));
    body *= 0.62 + 0.45 * wrap;
    // veins of glow reaching from the core toward the surface (ridges in the direction away from the core), and its halo
    vec3 dirC = normalize(vW - cc), vq = dirC * 2.4 + vec3(0.0, 0.0, -uTime * 0.22);
    float vr = 1.0 - abs(vn(vq.xy + vq.z * 1.7) * 2.0 - 1.0), vr2 = 1.0 - abs(vn(vq.yz * 1.9 + vq.x + 3.1) * 2.0 - 1.0);
    float vein = pow(vr, 16.0) * smoothstep(0.25, 0.75, vr2) * exp(-dS * 1.5) * (0.6 + 0.6 * heat) * (1.0 - chill) * (1.0 - puddle * 0.6);
    float halo = exp(-dc * dc / (cr * cr * 5.0)) * step(0.0, tc) * (0.7 + 0.6 * heat);
    float flk = 0.9 + 0.1 * sin(uTime * 11.0 + dS * 4.0) * (0.5 + vn(vec2(uTime * 3.0, dS * 2.0)));
    body = (body + mix(AMBR, YEL, 0.5) * vein * 0.85 + mix(AMBR, YEL, 0.3) * halo * 0.75 + YEL * lob * 0.25 * heat) * flk * (1.0 - 0.8 * eyeS);
    float aB = (0.58 + 0.34 * ndv) * (1.0 - 0.32 * p3) * (1.0 - 0.55 * win * (1.0 - chill * 0.4)) * (1.0 - 0.7 * min(1.0, eyeH));
    if (puddle > 0.5) { body *= 0.3 + 0.7 * clamp(heat, 0.0, 1.2); aB = 0.82; }
    // trapped ash: a few dark flecks at two depths, drifting with the gel
    float ash = 0.0; for (int i = 0; i < 2; i++) { float dd = (0.22 + 0.32 * float(i)) * th; vec3 s = L - vl * dd; float a1 = vn(s.xy * 5.6 + s.z * 3.1 + float(i) * 7.3), a2 = vn(s.yz * 11.0 - s.x * 2.7 + float(i) * 3.1); ash += smoothstep(0.85, 0.92, a1 * 0.55 + a2 * 0.5) * (0.75 - 0.25 * float(i)); }
    ash = min(1.0, ash) * (1.0 - win * 0.8) * (1.0 - puddle * 0.5);
    // rising micro-bubbles, deeper in (thick in a boiling lobe)
    float bub = 0.0; for (int i = 0; i < 2; i++) { vec3 s = (L - vl * (0.3 + 0.35 * float(i)) * th) * (5.0 + 2.0 * float(i)) + vec3(float(i) * 3.7, float(i) * 1.3, -uTime * (0.9 + 0.4 * float(i) + lob)); vec3 ci = floor(s), f = fract(s) - 0.5; float hb = hs(ci.xy + ci.z * 7.7);
      if (hb > 0.82 - lob * 0.25) { vec3 o2 = (vec3(hs(ci.xy + 1.3), hs(ci.yz + 2.1), hs(ci.zx + 3.7)) - 0.5) * 0.45; float d = length(f - o2), rb = 0.07 + 0.08 * hs(ci.xz); bub += smoothstep(rb, rb * 0.6, d) * smoothstep(rb * 0.3, rb * 0.75, d); } }
    bub *= (1.0 - chill) * (1.0 + p3 + lob) * (1.0 - puddle);
    // cracks: the chill's brittle shell (a network over the frost) and, in its last phase, hot fractures where the steam escapes
    // (the fracture network: the edges of a cellular pattern on the face the surface turns most toward, a coarse net and a fine one)
    vec3 an = abs(NL); vec2 cuv = (an.z >= an.x && an.z >= an.y ? L.xy : an.y >= an.x ? L.xz : L.yz) + vec2(vn(L.yz * 3.0), vn(L.zx * 3.0)) * 0.25;
    float ev1 = 9.0, ev2 = 9.0;
    for (int q = 0; q < 2; q++) { vec2 uv = cuv * (q == 0 ? 1.8 : 4.1) + float(q) * 5.3; vec2 ip = floor(uv), fp = fract(uv); float f1 = 9.0, f2 = 9.0;
      for (int yy = -1; yy <= 1; yy++) for (int xx = -1; xx <= 1; xx++) { vec2 gq = vec2(float(xx), float(yy)), oq = vec2(hs(ip + gq), hs(ip + gq + 17.3)), dq = gq + oq - fp; float d2 = dot(dq, dq); if (d2 < f1) { f2 = f1; f1 = d2; } else if (d2 < f2) f2 = d2; }
      if (q == 0) ev1 = sqrt(f2) - sqrt(f1); else ev2 = sqrt(f2) - sqrt(f1); }
    float crack = max(smoothstep(0.07 + 0.05 * uSpill, 0.0, ev1), smoothstep(0.05, 0.0, ev2) * smoothstep(0.2, 0.9, uSpill) * 0.8) * clamp((chill - 0.45) * 1.8 + uSpill, 0.0, 1.0);
    float frac3 = p3 * smoothstep(0.06, 0.0, ev1) * smoothstep(0.45, 0.7, vn(cuv * 1.3 + vec2(0.0, uTime * 0.12))) * (1.0 - chill);
    // the wet surface: the key light stretched into a long soft band over the dome (a strip of light reflected), small sharp
    // glints, the cavern in the fresnel, a hot rim of light round the edge and a faint glow off the far inner wall
    vec3 r = 2.0 * ndv * n - uV; float ec; float ev = env(r, 0.05, ec); float F = 0.04 + 0.96 * pow(1.0 - ndv, 4.0);
    vec3 sd = normalize(cross(uLS, uUP) + vec3(1e-4, 0.0, 0.0)), pn = normalize(cross(uLS, sd));
    float pr = dot(r, pn), band = exp(-pr * pr / 0.012) * smoothstep(0.15, 0.55, dot(r, uLS)) * (0.55 + 0.45 * smoothstep(0.0, 0.6, ndl + 0.3));
    float glint = pow(nh, 900.0) * 18.0 * max(0.0, ndl) + step(0.975, hs(floor(L.xy * 26.0) + floor(L.z * 26.0) * 3.1)) * pow(nh, 30.0) * 1.6;
    vec3 spec = vec3(1.0, 0.94, 0.84) * (band * 0.85 + glint) + vec3(1.0, 0.86, 0.75) * ev * F * 0.6 + ec * F * uRim * 0.9;
    vec3 rim = vec3(1.7, 0.78, 0.2) * pow(1.0 - ndv, 2.4) * (0.5 + 0.6 * heat) * (1.0 - chill * 0.7) + pow(1.0 - ndv, 3.0) * max(0.0, dot(n, uLR) + 0.3) * uRim * 0.5;
    float inner = exp(-pow((dot(n, -uLS) - 0.45) / 0.22, 2.0)) * (0.3 + 0.7 * thin);   // (the light caught on the inside of the far wall)
    rim += AMBR * inner * 0.22 * (1.0 - chill);
    // the chill's frost: pale and matte, sparkling, thinner over the core so it stays plain to see
    float fr0 = vn(L.xy * 11.0 + L.z * 5.0), frost = pow(chill, 1.4) * (0.5 + 0.45 * fr0) * (1.0 - 0.9 * win) * (1.0 - crack);
    vec3 frostC = mix(vec3(0.5, 0.64, 0.8), vec3(0.9, 0.95, 1.02), fr0) * (0.42 + 0.65 * wrap);
    float spark = chill * step(0.965, hs(floor(cuv * 34.0))) * pow(nh, 6.0) * 1.6;
    // put together, premultiplied
    float aG = aB; vec3 col = body * aG * (1.0 - ash * 0.85); aG += (1.0 - aG) * ash * 0.55;
    col += vec3(1.0, 0.75, 0.42) * bub * 0.85; aG = max(aG, bub * 0.6);
    col += rim + spec * (1.0 - frost * 0.6); aG = max(aG, F * 0.85);
    col = mix(col, frostC + spec * 0.4, frost * 0.85); aG = mix(aG, 0.92, frost * 0.85);
    col += mix(ORG, HOT, 0.5) * crack * (0.7 + 0.8 * sss) * (0.6 + 0.5 * heat); aG = max(aG, crack * 0.9);
    col += HOT * frac3 * 1.6; aG = max(aG, frac3);
    col += vec3(0.95, 0.98, 1.0) * spark;
    col += mix(ORG, HOT, 0.5) * halo * chill * 0.9;   // (chilled, its core shows plainly through the pale shell)
    col += eyeC * eyeH * (1.0 - 0.4 * frost);   // (the eyes' glow, through the jelly and over the frost)
    if (uFx > 0.0) col += vec3(1.0, 0.75, 0.45) * uFx * 0.55; else if (uFx < 0.0) col *= 1.0 + uFx * 0.3;
    aG = max(aG, puddle * 0.75);
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, clamp(aG, 0.0, 1.0) * uAlpha); return; }
  /*</CAL-FLAN-MAT>*/
  /*<CAL-BOMB-MAT ids 85..89>*/
  else if (id >= 85 && id <= 89) {   // ---- the Bomb King (Rift 0, B): 85 its shell plates (weathered riveted iron, rust and soot, hammered, temper colours toward the edges by uSpill, engraved runes that glow and tighten with uGlow2; 85.3 a plate's cut side, lit by the core), 86 the molten core (uKind 1: the eye's lens), 87 forged dark iron (87.3 a plate's inner face, glowing from the core; 87.6 temper-blued), 88 the braided fuse (vA.y round it, vA.z along it), 89 embers. uGlow = the core's heat, uWear = the part's seed
    float sub = vA.x - float(id), ndv = max(0.001, dot(n, uV)), heat = clamp(uGlow, 0.0, 2.5), rage = clamp(uGlow2, 0.0, 1.0), sd = uWear * 37.0;
    vec3 hotC = vec3(1.55, 0.34, 0.05), midC = vec3(1.8, 0.82, 0.2), whC = vec3(1.95, 1.55, 0.9);
    if (id == 86) { float tt = uTime; vec3 q = L * 3.2;
      float f1 = vn(q.xy * 1.3 + vec2(tt * 0.31, -tt * 0.19) + q.z * 0.7), f2 = vn(q.yz * 2.7 + vec2(-tt * 0.42, tt * 0.27) + q.x * 1.1), f3 = vn(q.zx * 6.0 + vec2(tt * 0.8, tt * 0.5));
      float conv = f1 * 0.55 + f2 * 0.3 + f3 * 0.15, crust = smoothstep(0.6, 0.82, conv);
      vec3 c = mix(mix(vec3(0.7, 0.07, 0.01), hotC, smoothstep(0.2, 0.55, conv)), midC, smoothstep(0.45, 0.85, 1.0 - abs(conv - 0.5) * 2.2));
      c = mix(c, vec3(0.1, 0.025, 0.01), crust * 0.8 * (1.0 - 0.35 * min(1.0, heat)));   // (a dark crust drifting over it)
      c = mix(c, whC, pow(ndv, 3.0) * 0.4 * min(1.0, heat));
      if (uKind > 0.5) { float rr = length(L.yz) / 0.255, ring = 0.5 + 0.5 * sin(rr * 19.0 - tt * 2.6 + f1 * 3.0);   // (the eye: a white-hot heart, molten rings drawn in toward it)
        c = mix(c, whC * 1.1, smoothstep(0.5, 0.0, rr) * 0.85); c += hotC * ring * smoothstep(1.0, 0.35, rr) * 0.4 * (0.6 + rage); c *= 0.75 + 0.35 * smoothstep(1.05, 0.8, rr); }
      c *= 0.05 + 0.95 * heat; c += pow(1.0 - ndv, 2.0) * hotC * 0.22 * heat;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 89) { float fl = vn(L.xy * 18.0 + L.z * 9.0 + vec2(uTime * 2.3, -uTime * 1.7)); vec3 c = mix(hotC, whC, fl * fl) * (0.3 + 0.9 * heat) * (0.55 + 0.6 * fl); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 aB = vec3(0.05), F0b = vec3(0.3), emB = vec3(0.0); float rgh = 0.5, mtl = 1.0, cvB = 0.0;
    float w1 = vn(L.xy * 4.1 + L.z * 2.3 + sd), w2 = vn(L.yz * 11.0 + L.x * 6.0 + sd * 0.7), w3 = vn(L.xz * 37.0 + L.y * 19.0 + sd);
    float te = 0.0;
    if (id == 88) { float ar = edge, al = ao; float b1 = abs(fract(ar * 3.0 + al * 26.0) - 0.5), b2 = abs(fract(ar * 3.0 - al * 26.0) - 0.5), grv = smoothstep(0.1, 0.0, min(b1, b2));
      mtl = 0.0; aB = vec3(0.17, 0.115, 0.07) * (0.7 + 0.5 * w2); F0b = vec3(0.04); rgh = 0.85; cvB += grv * 0.7;
      float emb = grv * smoothstep(0.3, 0.75, vn(vec2(al * 46.0 - uTime * 2.4, ar * 6.0 + sd))); emB += mix(hotC, midC, emb) * emb * (0.3 + 1.3 * heat) + hotC * heat * 0.05;
      n = normalize(n + (vec3(vn(vec2(ar * 30.0, al * 90.0)), vn(vec2(al * 80.0, ar * 20.0)), 0.5) - 0.5) * 0.4); edge = 0.0; ao = 1.0; }
    else if (id == 87) { aB = vec3(0.04, 0.036, 0.034) * (0.8 + 0.4 * w1); F0b = vec3(0.27, 0.26, 0.255) * (0.9 + 0.2 * w2); rgh = 0.48 + 0.22 * w2;
      if (sub > 0.45) te = 0.45 + 0.5 * smoothstep(0.2, 0.9, w1 * 0.6 + edge * 0.5);   // (temper-blued: straw to bronze to violet to blue)
      else if (sub > 0.15) { emB += mix(hotC, midC, w2 * 0.6) * heat * (0.32 + 0.25 * w2); rgh = 0.75; F0b *= 0.5; }   // (an inner face, glowing from the core)
      else te = smoothstep(0.5, 1.0, edge) * 0.35; }
    else {   // 85: the shell's plates
      aB = vec3(0.058, 0.052, 0.048) * (0.7 + 0.6 * w1); F0b = vec3(0.3, 0.29, 0.28) * (0.85 + 0.3 * w2); rgh = 0.44 + 0.3 * w2;
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 9.0 + sd), vn(L.zx * 9.0 + 3.0 + sd), vn(L.xy * 9.0 + 7.0 + sd)) - 0.5) * 0.2);   // (hammered, never flat)
      float rs = smoothstep(0.6, 0.88, vn(L.xy * 6.0 + vec2(sd * 1.3, -sd) + L.z) * 0.72 + w3 * 0.34) * (1.0 - smoothstep(0.55, 0.9, edge));   // (rust in the flats)
      aB = mix(aB, vec3(0.2, 0.072, 0.028) * (0.7 + 0.5 * w3), rs); F0b = mix(F0b, vec3(0.05), rs); rgh = mix(rgh, 0.9, rs); mtl = 1.0 - rs * 0.85;
      aB *= 1.0 - 0.45 * smoothstep(-0.2, -0.8, dot(n, uUP));   // (soot under it)
      te = smoothstep(0.3, 1.0, edge + (w2 - 0.5) * 0.3) * (0.4 + 0.6 * clamp(uSpill, 0.0, 1.0)) * (1.0 - rs);
      if (sub > 0.15) { emB += mix(hotC, midC, w2) * heat * (0.35 + 0.3 * w2); te *= 0.4; }   // (a cut side: red-hot from the core)
      else { emB += mix(hotC, midC, 0.3) * heat * 0.32 * smoothstep(0.82, 1.0, edge);   // (the seam's lip, lit from within)
        vec2 f = L.xy / 0.21; float h1 = hs(vec2(sd, 1.7)), h2 = hs(vec2(sd, 5.3)), h3 = hs(vec2(sd, 9.1)), h4 = hs(vec2(sd, 12.9)), sx = h1 > 0.5 ? 1.0 : -1.0;   // (the plate's rune: a stem and three or four strokes, drawn from its seed)
        if (max(abs(f.x), abs(f.y)) < 0.62) { float lw = mix(0.085, 0.055, rage); vec2 pa, ba;
          float g = abs(f.x) + max(0.0, abs(f.y) - 0.42);
          pa = f - vec2(0.0, 0.1); ba = vec2(0.3 * sx, 0.32); g = min(g, length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)));
          if (h2 > 0.3) { pa = f - vec2(0.0, -0.12); ba = vec2(-0.3 * sx, 0.24); g = min(g, length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0))); }
          if (h3 > 0.45) g = min(g, abs(f.y + 0.3) + max(0.0, abs(f.x) - 0.24));
          if (h4 > 0.4) g = min(g, abs(length(f - vec2(0.0, h4 > 0.7 ? 0.42 : -0.42)) - 0.1));
          float kk = smoothstep(lw, lw * 0.35, g); cvB += kk * 0.8;
          emB += mix(hotC, midC, rage * 0.7) * kk * (0.14 + 1.9 * rage * rage) * (0.8 + 0.2 * sin(uTime * 6.0 + sd)); } } }
    if (te > 0.0) { vec3 tc = te < 0.4 ? mix(vec3(0.74, 0.58, 0.28), vec3(0.6, 0.33, 0.14), te * 2.5) : te < 0.7 ? mix(vec3(0.6, 0.33, 0.14), vec3(0.36, 0.2, 0.38), (te - 0.4) * 3.333) : mix(vec3(0.36, 0.2, 0.38), vec3(0.2, 0.34, 0.74), (te - 0.7) * 3.333);
      float tk = smoothstep(0.04, 0.4, te); F0b = mix(F0b, tc, tk * 0.85); rgh = mix(rgh, 0.28, tk * 0.8); mtl = max(mtl, tk); }
    float ndl = dot(n, uLK), dif = max(0.0, ndl), hm = 0.5 + 0.5 * dot(n, uUP);
    vec3 r = 2.0 * ndv * n - uV; float ec; float ev = env(r, rgh, ec) * 0.5;
    float fk = pow(1.0 - ndv, 5.0) * (1.0 - rgh * 0.7); vec3 Fr = F0b + (1.0 - F0b) * fk;
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rgh * rgh + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * dif * 0.8;
    vec3 KEY = vec3(1.35, 1.16, 0.98), amb = mix(vec3(0.5, 0.18, 0.06), vec3(0.2, 0.2, 0.26), hm) * (0.55 + 0.45 * ao) * uAmb;   // (the lava's warm bounce from below, a dim cavern above)
    float aoS = (0.6 + 0.4 * ao) * (1.0 - cvB * 0.65); vec3 c;
    if (mtl > 0.5) c = aB * (dif * KEY * 0.6 + amb * 0.7) + Fr * (ev * vec3(1.0, 0.85, 0.7) * aoS + spec * KEY) + ec * uRim * Fr * aoS * 0.8;
    else c = aB * (dif * KEY + amb) + Fr * (ev * 0.4 * aoS + spec * KEY * 2.0) + ec * uRim * 0.15;
    c += pow(1.0 - ndv, 2.6) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.3 * ao;
    c *= 1.0 - min(0.85, cvB * 0.55); if (id == 85) c *= 0.55 + 0.45 * smoothstep(0.05, 0.4, uSpill); c += emB;   // (cold, inert plates go dull)
    gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
  /*</CAL-BOMB-MAT>*/
  /*<CAL-IFRIT-MAT ids 90..96>*/
  else if (id >= 90 && id <= 96) {   // ---- Ifrit (I, Rift 0, 20zz8): 90 basalt plate (cooled sooty crust, vesicles, ash on top; rims glow with the core: uGlow; uSpill the tethers' blackfire; uGlow2 cracks before the plate breaks away), 91 basalt flesh (a fissure network glowing with uGlow), 92 molten core, 93 obsidian (kind 0 the horns: rough black glass, red-hot ridges and tip, uGlow2 the flare; kind 1 a black-fire crystal: violet-black glass, smouldering fractures, light circulating inside, uGlow alive, uGlow2 a pulse), 94 claws, 95 columnar basalt (the throne, the crystals' feet), 96 lava light (eyes, mouth); uFx = cooled to a dark statue. Its own light: a dim warm key, the lava's orange bounce from below, a hot rim
    float heat = clamp(uGlow, 0.0, 2.5) * (1.0 - uFx), ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime;
    vec3 fireA = vec3(1.0, 0.22, 0.025), fireB = vec3(1.8, 0.92, 0.3), bfC = vec3(0.55, 0.1, 0.95);
    float fl = 0.84 + 0.16 * sin(tt * 6.3 + L.x * 5.0 + L.z * 3.0) * sin(tt * 2.9 + L.y * 4.0);
    if (id == 92 || id == 96) {
      float f1 = vn(L.xz * 3.1 + L.y * 1.7 + vec2(tt * 0.32, -tt * 0.45)), f2 = vn(L.yz * 7.3 + L.x * 2.1 + vec2(-tt * 0.55, tt * 0.33)), f = f1 * 0.62 + f2 * 0.38; vec3 c;
      if (id == 92) { float crust = smoothstep(0.5, 0.7, vn(L.xy * 4.1 + L.z * 2.2 + vec2(tt * 0.07, tt * 0.05))) * (1.0 - smoothstep(0.9, 1.7, heat));
        c = mix(fireA * 0.85, fireB, smoothstep(0.2, 0.85, f) * (0.4 + 0.6 * ndv0)) * (0.18 + 0.8 * heat);
        float vein = smoothstep(0.07, 0.0, abs(f2 - 0.5)); c = mix(c, vec3(0.05, 0.022, 0.018) + fireA * 0.06 * heat, crust * 0.88) + fireA * vein * crust * heat * 0.9;
        c += fireB * pow(ndv0, 3.0) * 0.2 * heat; }
      else c = mix(fireA, fireB * 1.2, 0.3 + 0.55 * f) * (0.25 + 0.85 * heat) * fl;
      c = mix(c, vec3(0.035, 0.03, 0.03), uFx * 0.96);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    float w1 = vn(L.xy * 3.1 + L.z * 1.9), w2 = vn(L.yz * 9.0 + L.x * 4.1), w3 = vn(L.xz * 23.0 + L.y * 9.0);
    vec3 a = vec3(0.1), emi = vec3(0.0); float rg = 0.85, F0s = 0.04, cvv = 0.0, cc = 0.0, occ = ao, bfk = clamp(uSpill, 0.0, 1.0) * (1.0 - uFx);
    if (id == 90) {   // basalt plate
      a = vec3(0.135, 0.112, 0.1) * (0.62 + 0.62 * w1); a *= mix(0.5, 1.0, smoothstep(0.28, 0.72, w2));
      if (uLow < 0.5) { n = normalize(n + (vec3(vn(L.yz * 12.0), vn(L.zx * 12.0 + 3.0), vn(L.xy * 12.0 + 7.0)) - 0.5) * 0.42 + (vec3(w3, vn(L.yx * 23.0 + 1.0), vn(L.zy * 23.0 + 2.0)) - 0.5) * 0.18);
        float ves = vn(L.xy * 34.0 + L.z * 19.0); if (ves > 0.72) cvv += (ves - 0.72) * 3.2;
        float rope = sin(L.x * 15.0 + L.z * 10.0 + L.y * 4.0 + w1 * 7.0); cvv += smoothstep(0.8, 1.0, rope) * 0.35; }
      a = mix(a, vec3(0.3, 0.27, 0.255), smoothstep(0.3, 0.9, hm) * 0.5 * smoothstep(0.35, 0.75, w1));   // (ash settled on the tops)
      float seam = smoothstep(0.5, 1.0, edge), sk = seam * seam;
      emi += mix(fireA, fireB, sk) * sk * (0.12 + 0.95 * heat) * fl;
      emi = mix(emi, mix(bfC, fireA, 0.25) * sk * 1.4, bfk * 0.75) + bfC * bfk * (0.05 + 0.2 * pow(1.0 - ndv0, 2.0));
      float crk = smoothstep(0.03, 0.0, abs(vn(L.xy * 5.5 + L.z * 3.7) - 0.5)) + smoothstep(0.022, 0.0, abs(vn(L.yz * 9.0 + L.x * 2.0) - 0.5)) * 0.7; emi += fireB * crk * uGlow2 * step(uKind, 1.5) * (0.6 + 0.6 * fl);
      a *= 1.0 - 0.35 * sk; }
    else if (id == 91) {   // basalt flesh, fissured
      a = vec3(0.078, 0.064, 0.06) * (0.68 + 0.55 * w1);
      float fz = abs(vn(L.xy * 4.4 + L.z * 3.3) - 0.5) + abs(vn(L.yz * 5.6 + L.x * 2.1 + 4.0) - 0.5) * 0.7, fis = smoothstep(0.075, 0.012, fz);
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 10.0), vn(L.zx * 10.0 + 3.0), vn(L.xy * 10.0 + 7.0)) - 0.5) * 0.48);
      emi += mix(fireA, fireB, fis * 0.55) * fis * (0.1 + 0.95 * heat) * fl; a *= 1.0 - 0.7 * fis; cvv += fis * 0.3;
      emi += bfC * bfk * fis * 0.5;
      a = mix(a, vec3(0.24, 0.22, 0.21), smoothstep(0.4, 0.95, hm) * 0.35 * w2); }
    else if (id == 93 && uKind > 0.5 && uKind < 1.5) {   // a black-fire crystal growth
      float alive = clamp(uGlow, 0.0, 1.5); occ = 1.0; a = vec3(0.028, 0.012, 0.05); rg = 0.1; F0s = 0.07; cc = 0.9;
      float fpos = 1.0 - ao, circ = vn(vec2(L.x * 2.2 + L.y * 1.3, L.z * 1.6 - tt * 0.7)), fr = smoothstep(0.035, 0.0, abs(vn(L.xy * 4.0 + L.z * 2.5) - 0.5)) + smoothstep(0.03, 0.0, abs(vn(L.zx * 6.0 + L.y * 3.0 + 9.0) - 0.5)) * 0.6;
      emi += mix(vec3(0.35, 0.05, 0.75), vec3(1.0, 0.25, 0.08), smoothstep(0.35, 0.8, circ)) * (0.1 + 0.55 * smoothstep(0.3, 0.9, circ)) * alive * (0.4 + 0.6 * ndv0);
      emi += mix(fireA, fireB, 0.3) * fr * alive * 1.1 * fl + vec3(0.6, 0.35, 1.0) * smoothstep(0.85, 1.0, edge) * 0.18 * (0.3 + alive);
      emi += bfC * clamp(uGlow2, 0.0, 1.0) * smoothstep(0.2, 0.9, fract(fpos * 1.5 - tt * 0.9)) * 0.9 * alive; }
    else if (id == 93) {   // the horns: rough black glass, red-hot ridges, a burning tip
      occ = 1.0; a = vec3(0.03, 0.026, 0.026); rg = 0.34 + 0.3 * w2; F0s = 0.05; cc = 0.25;
      if (uLow < 0.5) { float rip = sin(length(L.xz - vec2(0.3, 1.0)) * 70.0 + w1 * 9.0); n = normalize(n + (vec3(w3, vn(L.yx * 30.0), vn(L.zy * 30.0)) - 0.5) * 0.3 + vec3(rip, -rip, rip) * 0.05); }
      float tipk = 1.0 - ao, hot = max(smoothstep(0.7, 1.0, edge) * (0.5 + 0.5 * tipk), smoothstep(0.7, 1.0, tipk)), fk = clamp(uGlow2, 0.0, 1.5);
      emi += mix(fireA, fireB, hot * hot * (0.45 + 0.5 * fk)) * hot * (0.7 + 0.7 * heat + 1.8 * fk) * fl;
      emi += bfC * bfk * hot * 0.6; }
    else if (id == 94) { occ = max(occ, 0.8); a = vec3(0.03, 0.024, 0.028); rg = 0.18; F0s = 0.06; cc = 0.5; emi += fireA * 0.08 * heat; }
    else if (id == 95) {   // columnar basalt: the throne and the crystals' feet
      a = vec3(0.12, 0.1, 0.092) * (0.6 + 0.55 * w1); a *= mix(0.6, 1.0, smoothstep(0.3, 0.7, w2));
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 8.0), vn(L.zx * 8.0 + 3.0), vn(L.xy * 8.0 + 7.0)) - 0.5) * 0.3);
      a = mix(a, vec3(0.3, 0.27, 0.25), smoothstep(0.5, 0.95, hm) * 0.55 * w1); cvv += smoothstep(0.85, 1.0, edge) * 0.35;
      float fz = abs(vn(L.xz * 3.0 + L.y * 2.0) - 0.5), fis = smoothstep(0.03, 0.005, fz); emi += fireA * fis * heat * 0.7 * fl; }
    else { a = vec3(0.1); }
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float ndl = max(0.0, dot(n, uLK)) * oSH, below = max(0.0, -hm), side = 1.0 - abs(hm);
    vec3 key = vec3(1.3, 1.08, 0.92), bounce = vec3(1.0, 0.33, 0.08) * (0.6 + 0.25 * heat) * (1.0 - uFx * 0.6), ambC = mix(vec3(0.15, 0.065, 0.05), vec3(0.15, 0.13, 0.15), 0.5 + 0.5 * hm);
    vec3 col = a * (ndl * key * 1.25 + ambC * occ + (below * 0.9 + side * 0.25) * bounce * occ);
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl;
    float fres = F0s + (1.0 - F0s) * pow(1.0 - ndv0, 5.0) * (1.0 - rg * 0.7);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP); vec3 envC = mix(vec3(1.0, 0.32, 0.07) * (0.5 + 0.3 * heat) * (1.0 - uFx * 0.7), vec3(0.08, 0.055, 0.06), smoothstep(-0.4, 0.25, ru));
    col += (envC * fres * (1.4 / (1.0 + rg * 3.0)) + spec * key * fres * 3.0) * occ;
    if (cc > 0.0) col += cc * (pow(nh, 260.0) * 5.0 * ndl + 0.6 * pow(1.0 - ndv0, 4.0) * envC) * occ;
    col += pow(1.0 - ndv0, 2.2) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.6 * occ * (1.0 - uFx * 0.6);
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    col += emi * (1.0 - uFx);
    if (uFx > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.95, 0.92, 0.9), uFx * 0.7); }
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</CAL-IFRIT-MAT>*/
  /*<BEL-KHARROX-MAT ids 100..104 (v391 B3: 20t3-belfry-kharrox.js)>*/
  else if (id >= 100 && id <= 104) {   // ---- Kharrox the Bellback (the Drowned Belfry's first boss): 100 tarnished bronze (the bell: verdigris in the hollows and in streaks run down by the sea, wear polished bright on the edges by vA.y, a sea-wet sheen by uSpill; 100.1 its inside; 100.2 the engraved bands, vA.y across the band: waves and bell-script lit turquoise by uGlow2, the toll; 100.3 a fresh break), 101 ivory chitin (vA.y a joint; 101.2 the dark claw tips, vA.z 1 at the root .. 0 at the point), 102 the wet dark-blue underside (photophores lit by uGlow; 102.2 the eye stalk), 103 the turquoise eye (its frame's x the gaze, a slit pupil; uKind 1 a plain sea-glass lamp; uGlow), 104 limestone (the arena's pillars, stained black below; 104.1 barnacles, 104.2 weed). uWear = the part's seed, uFx = dead. Its own light: a cool moon key, the water's turquoise bounce below, purple cloud above, a turquoise rim
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, wet = clamp(uSpill, 0.0, 1.0), dead = clamp(uFx, 0.0, 1.0);
    vec3 TQ = vec3(0.22, 1.2, 1.1);
    if (id == 103) { vec3 c;
      if (uKind > 0.5) { float wq = vn(L.xy * 9.0 + L.z * 5.0 + vec2(tt * 0.6, -tt * 0.4)); c = TQ * (0.45 + 0.75 * uGlow) * (0.7 + 0.4 * wq) * (0.55 + 0.6 * pow(ndv0, 1.5)) + vec3(0.8, 1.0, 1.0) * pow(ndv0, 6.0) * 0.35 * uGlow; }
      else { vec3 p = normalize(L); float fr = smoothstep(0.25, 0.62, p.x), ang = atan(p.z, p.y), rr = length(p.yz), gl = clamp(uGlow, 0.0, 2.5);
        float stri = 0.72 + 0.28 * sin(ang * 21.0 + vn(vec2(ang * 3.0, rr * 9.0)) * 5.0);
        float slit = smoothstep(0.13, 0.06, abs(p.y) / (0.4 + 0.6 * smoothstep(1.0, 0.7, p.x))) * smoothstep(0.62, 0.8, p.x);
        c = mix(vec3(0.015, 0.045, 0.05), TQ * (0.5 + 0.85 * gl) * stri * (0.75 + 0.35 * (1.0 - rr)), fr);
        c = mix(c, vec3(0.004, 0.016, 0.02), slit * 0.94);
        vec3 hq = normalize(uLK + uV); c += vec3(1.0) * pow(max(0.0, dot(n, hq)), 140.0) * 2.4 + pow(1.0 - ndv0, 3.0) * TQ * 0.3 * (0.5 + gl); }
      c = mix(c, vec3(0.05, 0.065, 0.065) * (0.6 + 0.4 * ndv0), dead * 0.92);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    float w1 = vn(L.xy * 3.3 + L.z * 1.7 + sd), w2 = vn(L.yz * 9.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 27.0 + L.y * 13.0 + sd);
    vec3 a = vec3(0.1), F0c = vec3(0.04), emi = vec3(0.0); float rg = 0.6, mt = 0.0, cvv = 0.0, cc = 0.0, occ = ao;
    if (id == 100) {   // bronze: tarnish, verdigris, wear, the engraving, the wet
      float ang = atan(L.y, L.x), hz = L.z, wr = smoothstep(0.45, 0.95, edge) * (0.55 + 0.45 * w3);
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 13.0 + sd), vn(L.zx * 13.0 + 3.0), vn(L.xy * 13.0 + 7.0)) - 0.5) * 0.13);   // (cast and hammered: never dead smooth)
      float st1 = vn(vec2(ang * 8.0 + sd, hz * 1.4)), st2 = vn(vec2(ang * 21.0 - sd, hz * 3.2)), streak = st1 * 0.6 + st2 * 0.4;   // (verdigris run down the wall by the sea)
      float pk = clamp(smoothstep(0.5, 0.8, streak + 0.3 * (w2 - 0.5)) * 0.85 + smoothstep(0.75, 0.0, hz) * 0.45 * w1 + (1.0 - ao) * 0.4, 0.0, 1.0);
      if (sk == 1) { pk = max(pk, 0.5 + 0.4 * w1); wr *= 0.5; }
      if (sk == 2) { float bv = clamp(edge, 0.0, 1.0), au = ang / 6.2832 * 30.0, rimL = min(bv, 1.0 - bv), sw = sin(au * 3.1416 + sd);
        float grv = smoothstep(0.075, 0.03, abs(bv - 0.5 - 0.22 * sw)) + smoothstep(0.06, 0.025, abs(bv - 0.5 + 0.22 * sw)) * step(0.5, fract(au * 0.25 + 0.1));   // (a running wave and its braided echo)
        float dots = smoothstep(0.07, 0.035, length(vec2((fract(au * 0.5) - 0.5) * 0.9, bv - 0.5)));   // (a ring of bell-script in each trough)
        float lip = smoothstep(0.12, 0.03, rimL), eng = min(1.0, grv + dots);
        cvv += eng * 0.85; pk = max(pk * 0.7, eng * 0.75); wr = max(wr * 0.25, lip * 0.95);
        emi += TQ * eng * clamp(uGlow2, 0.0, 2.5) * (0.55 + 0.45 * sin(tt * 13.0 - au * 0.9)) * 1.5; }
      if (sk == 3) { pk = 0.0; wr = 0.75 + 0.25 * w3; }
      mt = 1.0 - pk * 0.92;
      a = mix(vec3(0.2, 0.13, 0.07) * (0.7 + 0.5 * w1), mix(vec3(0.13, 0.36, 0.31), vec3(0.32, 0.58, 0.47), w3) * (0.7 + 0.45 * w2), pk);
      F0c = mix(vec3(0.4, 0.26, 0.13) * (0.8 + 0.35 * w2), vec3(0.98, 0.7, 0.4), wr); rg = mix(mix(0.46, 0.2, wr), 0.88, pk);
      float drip = smoothstep(0.62, 0.9, vn(vec2(ang * 34.0 + sd, hz * 0.9 - tt * 0.05))) * wet;   // (the sea running off it)
      rg = mix(rg, rg * 0.45, wet * 0.6); cc = wet * (0.25 + 0.6 * drip) * (1.0 - wr * 0.5); a *= 1.0 - 0.25 * wet;
      emi += TQ * clamp(uGlow2, 0.0, 2.5) * 0.04 * (1.0 - pk); }
    else if (id == 101) {   // ivory chitin: growth lines, a faint mottle, darker joints, a wet gloss; dark tips
      a = vec3(0.8, 0.74, 0.62) * (0.82 + 0.28 * w1); rg = 0.34 - 0.12 * wet; F0c = vec3(0.045); cc = 0.45 + 0.45 * wet;
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 19.0 + sd), vn(L.zx * 19.0 + 3.0), vn(L.xy * 19.0 + 7.0)) - 0.5) * 0.08);
      float gln = abs(fract(L.x * 7.0 + w1 * 1.3) - 0.5); a *= 1.0 - 0.1 * smoothstep(0.08, 0.0, gln);
      float spot = smoothstep(0.68, 0.82, vn(L.xy * 16.0 + L.z * 7.0 + sd)); a = mix(a, vec3(0.62, 0.42, 0.3), spot * 0.45);
      a = mix(a, vec3(0.42, 0.33, 0.27), smoothstep(0.4, 1.0, edge) * 0.65);
      a *= 0.72 + 0.28 * smoothstep(-0.6, 0.4, hm);
      emi += vec3(1.0, 0.86, 0.72) * clamp(uGlow2, 0.0, 2.0) * (0.1 + 0.65 * pow(1.0 - ndv0, 2.0) + 0.3 * smoothstep(0.4, 1.0, edge));   // (v398 B3: uGlow2, the great claw's tell: light gathering at its rim)
      if (sk == 2) { float tk = smoothstep(0.75, 0.2, ao); a = mix(a, vec3(0.07, 0.05, 0.055), tk); rg = mix(rg, 0.18, tk); cc = max(cc, 0.8 * tk); occ = 1.0; } }
    else if (id == 102) {   // the wet dark-blue underside: granular, glossy, a few photophores; the eye stalk ringed
      a = vec3(0.025, 0.05, 0.12) * (0.7 + 0.5 * w1); rg = 0.32 - 0.16 * wet; F0c = vec3(0.05); cc = 0.7 + 0.6 * wet;
      if (uLow < 0.5) { n = normalize(n + (vec3(vn(L.yz * 15.0 + sd), vn(L.zx * 15.0 + 3.0), vn(L.xy * 15.0 + 7.0)) - 0.5) * 0.3); cvv += smoothstep(0.6, 0.85, w3) * 0.3; }
      float ph = smoothstep(0.86, 0.94, vn(L.xy * 6.5 + L.z * 4.0 + sd)); emi += TQ * ph * (0.12 + 0.6 * clamp(uGlow, 0.0, 2.0)) * (0.7 + 0.3 * sin(tt * 2.0 + sd));
      a = mix(a, vec3(0.06, 0.1, 0.18), smoothstep(0.2, 0.9, hm) * 0.3 * w2);
      if (sk == 2) { a = vec3(0.1, 0.15, 0.22) * (0.8 + 0.3 * w1); cvv += smoothstep(0.1, 0.0, abs(fract(L.x * 9.0) - 0.5)) * 0.5; } }
    else {   // 104 limestone, stained black below, pitted; barnacles; weed
      a = vec3(0.7, 0.71, 0.63) * (0.78 + 0.3 * w1) * (0.9 + 0.15 * w2); rg = 0.82; F0c = vec3(0.04);
      if (uLow < 0.5) { n = normalize(n + (vec3(vn(L.yz * 9.0 + sd), vn(L.zx * 9.0 + 3.0), vn(L.xy * 9.0 + 7.0)) - 0.5) * 0.2); float pit = vn(L.xy * 31.0 + L.z * 17.0); if (pit > 0.75) cvv += (pit - 0.75) * 2.0; }
      float stain = smoothstep(0.55, 0.12, L.z + (w2 - 0.5) * 0.15); a = mix(a, vec3(0.05, 0.07, 0.07), stain * 0.88); rg = mix(rg, 0.35, stain * wet); cc = stain * wet * 0.5;
      a = mix(a, vec3(0.5, 0.56, 0.5), smoothstep(0.5, 0.8, vn(L.xy * 4.0 + L.z * 6.0 + sd)) * 0.18 * (1.0 - stain));
      cvv += smoothstep(0.85, 1.0, edge) * 0.25;
      if (sk == 1) { a = vec3(0.74, 0.73, 0.68) * (0.8 + 0.3 * w3); rg = 0.7; cvv += smoothstep(0.6, 1.0, 1.0 - ao) * 0.8; occ = 1.0; }
      else if (sk == 2) { a = vec3(0.04, 0.11, 0.06) * (0.7 + 0.5 * w1); rg = 0.3; cc = 0.7; } }
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float ndl = max(0.0, dot(n, uLK)) * oSH;
    vec3 key = vec3(1.15, 1.2, 1.32), ambC = mix(vec3(0.07, 0.26, 0.27), vec3(0.2, 0.17, 0.3), 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ) * uAmb;
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl;
    vec3 Fr = F0c + (1.0 - F0c) * pow(1.0 - ndv0, 5.0) * (1.0 - rg * 0.7);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP);
    vec3 envC = mix(vec3(0.05, 0.2, 0.22), vec3(0.42, 0.4, 0.55), smoothstep(-0.35, 0.35, ru)) + vec3(0.95, 1.0, 1.05) * 1.8 * smoothstep(0.84, 0.97, dot(rr, uLS)) / (1.0 + rg * 5.0);   // (the dark sea below, the cloud above, the moon's highlight)
    vec3 col = a * (1.0 - mt) * (ndl * key + ambC) + F0c * mt * (ndl * key * 0.55 + ambC * 0.5) + (envC * (1.3 / (1.0 + rg * 2.5)) * occ + spec * key * 1.5) * Fr;
    if (cc > 0.0) col += cc * (pow(nh, 300.0) * 5.0 * ndl + 0.45 * pow(1.0 - ndv0, 4.0) * envC) * occ;
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.5 * occ;
    col *= 1.0 - min(0.82, cvv * 0.5 + (1.0 - occ) * 0.45);
    col += emi * (1.0 - dead);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.8, 0.86, 0.9) * 0.75, dead * 0.6); }
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</BEL-KHARROX-MAT>*/
  /*<BEL-ULDROTH-MAT ids 110..116 (v391 B5)>*/
  else if (id >= 110 && id <= 116) {   // ---- Uldroth the Drowned Herald (B5, the Belfry, 20t5): 110 wet slate-green skin (pores, nodules, folds, a wet clear coat), 110.2 the mouth's wet dark flesh (lit turquoise from the throat), 110.3 drowned limestone (islands, the bell's piers: pale, dark-teal block seams, stained black below uWear), 111 the pale grey underside (ventral pleats), 112 the throat sac seen through its slits (translucent turquoise, uGlow its inflation), 113 the lure (an emissive bulb; uGlow2 its pulse), 113.3 an eye (black glass, a turquoise glint), 114 bone (teeth, fin rays), 114.3 tarnished bronze (the bell, the valves; uGlow a valve's light), 115 gill-fin membrane (thin, lit through from behind), 116 the sea (uKind 0 the open sea, 1 the flood over the platform; uGlow sunlight, uGlow2 foam, uSpill the flood's depth). uSpill on the others = the sunlight of the victory; uFx = death (the light leaves, the skin dulls)
    float sub = vA.x - float(id), tt = uTime, ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), dth = clamp(uFx, 0.0, 1.0);
    vec3 tq = vec3(0.24, 0.86, 0.83), tqH = vec3(0.75, 1.45, 1.35), sunC = vec3(1.25, 0.82, 0.45);
    float thr = clamp(uGlow, 0.0, 2.5) * (1.0 - dth);
    if (id == 112 || (id == 113 && sub < 0.15)) {   // the throat's light and the lure: emissive, turbulent, pulsing
      float f1 = vn(L.xy * 5.0 + L.z * 3.0 + vec2(tt * 0.6, -tt * 0.45)), f2 = vn(L.yz * 11.0 + L.x * 4.0 + vec2(-tt * 0.9, tt * 0.7)); vec3 c;
      if (id == 112) { float vein = smoothstep(0.06, 0.0, abs(f2 - 0.5)), k = (0.3 + 0.95 * thr) * (0.7 + 0.5 * f1);
        c = mix(tq * 0.5, tqH, smoothstep(0.3, 0.9, f1) * (0.35 + 0.65 * ndv0)) * k; c *= 1.0 - 0.5 * vein; c += tqH * pow(ndv0, 4.0) * 0.4 * thr; }
      else { float pul = 0.75 + 0.25 * sin(tt * 3.1) + 0.6 * clamp(uGlow2, 0.0, 1.5), core = pow(ndv0, 2.2);
        c = mix(tq * 0.9, vec3(1.3, 1.65, 1.55), core) * (0.55 + 0.9 * thr) * pul * (0.85 + 0.3 * f1) + tqH * pow(1.0 - ndv0, 3.0) * 0.5 * thr; }
      c = mix(c, vec3(0.05, 0.07, 0.07) * (0.6 + 0.4 * f1), dth * 0.95);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 116) {   // the sea: drifting swells and chop (a height field read three times for its normal), the purple sky and the moon in it, light through the crests, foam
      vec2 p = L.xy * 3.2, q1 = p + vec2(0.05, 0.0), q2 = p + vec2(0.0, 0.05); float sn = clamp(uGlow, 0.0, 1.0);
      float h0 = sin(dot(p, vec2(0.9, 0.45)) * 2.0 + tt * 1.1) * 0.5 + sin(dot(p, vec2(-0.35, 1.0)) * 3.1 - tt * 1.4) * 0.3 + vn(p * 2.3 + vec2(tt * 0.35, tt * 0.2)) * 0.9 + vn(p * 7.0 - vec2(tt * 0.6, -tt * 0.4)) * 0.22;
      float h1 = sin(dot(q1, vec2(0.9, 0.45)) * 2.0 + tt * 1.1) * 0.5 + sin(dot(q1, vec2(-0.35, 1.0)) * 3.1 - tt * 1.4) * 0.3 + vn(q1 * 2.3 + vec2(tt * 0.35, tt * 0.2)) * 0.9 + vn(q1 * 7.0 - vec2(tt * 0.6, -tt * 0.4)) * 0.22;
      float h2 = sin(dot(q2, vec2(0.9, 0.45)) * 2.0 + tt * 1.1) * 0.5 + sin(dot(q2, vec2(-0.35, 1.0)) * 3.1 - tt * 1.4) * 0.3 + vn(q2 * 2.3 + vec2(tt * 0.35, tt * 0.2)) * 0.9 + vn(q2 * 7.0 - vec2(tt * 0.6, -tt * 0.4)) * 0.22;
      vec3 wn = normalize(vec3(-(h1 - h0) * 2.4, -(h2 - h0) * 2.4, 1.0)); float ndv = max(0.03, dot(wn, uV)); vec3 r = 2.0 * dot(wn, uV) * wn - uV;
      vec3 sky = mix(vec3(0.32, 0.22, 0.44), vec3(0.08, 0.06, 0.16), smoothstep(0.0, 0.75, r.z)); sky = mix(sky, vec3(1.15, 0.74, 0.42), sn * 0.75);
      float F = 0.03 + 0.97 * pow(1.0 - ndv, 5.0), crest = smoothstep(0.55, 1.1, h0);
      vec3 c = mix(vec3(0.025, 0.1, 0.15), vec3(0.07, 0.235, 0.32), clamp(0.5 + 0.35 * h0, 0.0, 1.0)) * (0.55 + 0.45 * max(0.0, dot(wn, uLK)));
      c += tq * crest * 0.16; c = mix(c, sky, F * 0.85);
      vec3 hh0 = normalize(uLK + uV); float nh0 = max(0.0, dot(wn, hh0)); c += (vec3(0.8, 1.0, 1.05) + sunC * sn) * pow(nh0, 220.0) * 3.0 + tqH * pow(nh0, 40.0) * 0.1;
      float fm = clamp(uGlow2, 0.0, 1.5) * smoothstep(0.62, 0.92, vn(p * 4.0 + vec2(-tt * 0.8, tt * 0.5)) * 0.6 + crest * 0.6); c = mix(c, vec3(0.85, 0.95, 0.98), clamp(fm, 0.0, 1.0) * 0.8);
      c = mix(c, c * vec3(1.15, 0.95, 0.75) + sunC * 0.08, sn);
      float a = clamp(ao, 0.0, 1.0); if (uKind > 0.5) { float dep = clamp(uSpill, 0.0, 3.0); a *= max(clamp(0.2 + dep * 0.55, 0.0, 0.92), clamp(fm, 0.0, 1.0) * 0.8); }
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * a * uAlpha, a * uAlpha); return; }
    float w1 = vn(L.xy * 3.3 + L.z * 2.1), w2 = vn(L.yz * 8.7 + L.x * 3.9), w3 = vn(L.xz * 24.0 + L.y * 11.0), w4 = vn(L.yx * 47.0 + L.z * 19.0), sun = clamp(uSpill, 0.0, 1.0);
    vec3 a = vec3(0.1), emi = vec3(0.0), F0m = vec3(0.04); float rg = 0.5, F0s = 0.04, cvv = 0.0, cc = 0.0, occ = ao, mtl = 0.0;
    if (id == 110 && sub < 0.1) {   // the hide: slate green, mottled, darker blotches, pale specks; nodules, pores and folds; wet in streaks
      a = vec3(0.13, 0.2, 0.17) * (0.72 + 0.5 * w1); a = mix(a, vec3(0.06, 0.1, 0.09), smoothstep(0.55, 0.8, w2) * 0.7); a += vec3(0.05, 0.07, 0.06) * smoothstep(0.8, 0.95, w3);
      if (uLow < 0.5) { n = normalize(n + (vec3(vn(L.yz * 14.0), vn(L.zx * 14.0 + 3.0), vn(L.xy * 14.0 + 7.0)) - 0.5) * 0.36 + (vec3(w4, vn(L.zy * 47.0 + 2.0), vn(L.xz * 47.0 + 5.0)) - 0.5) * 0.14);
        cvv += smoothstep(0.72, 0.9, w4) * 0.45; float fold = abs(sin(L.z * 17.0 + w1 * 5.0)); cvv += smoothstep(0.12, 0.0, fold) * 0.25 * smoothstep(0.3, -0.2, hm); }
      float wet = 0.5 + 0.5 * smoothstep(0.3, 0.7, vn(L.xz * 2.2 + L.y * 1.7 + vec2(0.0, tt * 0.05)));
      rg = mix(0.6, 0.15, wet); cc = 0.6 * wet; emi += tq * thr * 0.05 * max(0.0, -hm); }
    else if (id == 110 && sub < 0.25) { a = vec3(0.07, 0.028, 0.038) * (0.7 + 0.6 * w1); rg = 0.16; cc = 0.85; emi += tq * (0.06 + 0.32 * thr) * (0.5 + 0.5 * w2); }   // the mouth
    else if (id == 110) {   // drowned limestone: big blocks, dark teal seams, worn; black-stained and wet below the tide line (uWear)
      vec3 an = abs(NL); vec2 uv = an.z >= an.x && an.z >= an.y ? L.xy : an.y >= an.x ? L.xz : L.yz; float row = floor(uv.y / 0.36), fu = fract(uv.x / 0.62 + mod(row, 2.0) * 0.5), fv = fract(uv.y / 0.36), dm = min(min(fu, 1.0 - fu) * 0.62, min(fv, 1.0 - fv) * 0.36);
      float hc = hs(vec2(floor(uv.x / 0.62 + mod(row, 2.0) * 0.5), row));
      a = vec3(0.8, 0.82, 0.74) * (0.8 + 0.25 * w1 + 0.1 * hc); rg = 0.78; cvv += smoothstep(0.03, 0.0, dm) * 0.6;
      a = mix(a, vec3(0.1, 0.24, 0.24), smoothstep(0.022, 0.0, dm) * 0.8);
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 9.0), vn(L.zx * 9.0 + 3.0), vn(L.xy * 9.0 + 7.0)) - 0.5) * 0.25);
      float stain = smoothstep(uWear + 0.35, uWear - 0.55, L.z + (w2 - 0.5) * 0.4); a = mix(a, vec3(0.05, 0.075, 0.08), stain * 0.88); rg = mix(rg, 0.3, stain); cc += stain * 0.3;
      a = mix(a, vec3(0.2, 0.32, 0.22), smoothstep(0.62, 0.85, w2) * stain * 0.5); }   // (algae in the stain)
    else if (id == 111) {   // the underside: pale grey, ventral pleats, wet
      a = vec3(0.4, 0.42, 0.4) * (0.8 + 0.3 * w1); float pl = abs(fract(atan(L.y, L.x + 0.001) * 2.6 + w1 * 0.6) - 0.5); cvv += smoothstep(0.08, 0.0, pl) * 0.4;
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 16.0), vn(L.zx * 16.0 + 3.0), vn(L.xy * 16.0 + 7.0)) - 0.5) * 0.22);
      rg = 0.32; cc = 0.4; emi += tq * thr * 0.06 * (0.4 + 0.6 * max(0.0, -hm)); }
    else if (id == 113) { a = vec3(0.008); rg = 0.05; cc = 1.0; F0s = 0.06; emi += tq * (0.25 + 0.4 * thr) * pow(ndv0, 6.0) + tqH * 0.04; occ = 1.0; }   // an eye
    else if (id == 114 && sub < 0.15) { a = vec3(0.64, 0.61, 0.5) * (0.82 + 0.3 * w2); rg = 0.28; cc = 0.5; occ = max(occ, 0.7); emi += tq * thr * 0.03; }   // bone
    else if (id == 114) {   // tarnished bronze with verdigris
      a = vec3(0.36, 0.26, 0.13) * (0.7 + 0.5 * w1); F0m = vec3(0.78, 0.55, 0.3) * (0.75 + 0.3 * w2); mtl = 1.0; rg = 0.34 + 0.2 * w3;
      float pat = smoothstep(0.5, 0.8, w2 * 0.65 + max(0.0, hm) * 0.35 + w1 * 0.25); a = mix(a, vec3(0.16, 0.4, 0.34), pat); mtl = 1.0 - pat; rg = mix(rg, 0.8, pat);
      cvv += smoothstep(0.85, 1.0, edge) * 0.5; emi += tq * clamp(uGlow, 0.0, 2.0) * (0.25 + 0.75 * smoothstep(0.7, 1.0, edge)) * 0.6; }
    else if (id == 115) {   // the gill fins' membrane: thin, ribbed (edge = near a ray), lit through from behind, torn
      a = vec3(0.1, 0.17, 0.16) * (0.75 + 0.45 * w1); float ray = smoothstep(0.6, 1.0, edge); a *= 1.0 - 0.35 * ray; cvv += smoothstep(0.04, 0.0, abs(w2 - 0.5)) * 0.3;
      rg = 0.32; cc = 0.4; emi += vec3(0.08, 0.36, 0.33) * (0.2 + 0.8 * max(0.0, -dot(n, uLK))) * (1.0 - 0.7 * ray) * 0.45 + tq * thr * 0.12 * (1.0 - ray); }
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float ndl = max(0.0, dot(n, uLK)) * oSH, below = max(0.0, -hm), side = 1.0 - abs(hm), ndv1 = max(0.0, dot(n, uV));
    vec3 key = mix(vec3(0.85, 0.94, 1.12), sunC, sun) * 1.6, sea = vec3(0.09, 0.3, 0.32) * (1.0 + 0.6 * sun), ambC = mix(mix(vec3(0.05, 0.09, 0.1), vec3(0.17, 0.13, 0.24), 0.5 + 0.5 * hm), vec3(0.22, 0.17, 0.12), sun * 0.6);
    vec3 col = a * (1.0 - mtl * 0.85) * (ndl * key + ambC * occ * 1.6 + (below * 0.85 + side * 0.25) * (sea + tq * thr * 0.22) * occ);
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl;
    vec3 F0v = mix(vec3(F0s), F0m, mtl), fres = F0v + (vec3(1.0) - F0v) * pow(1.0 - ndv1, 5.0) * (1.0 - rg * 0.7);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP); vec3 envC = mix(mix(vec3(0.05, 0.16, 0.19), vec3(0.3, 0.22, 0.44), smoothstep(-0.35, 0.3, ru)), vec3(1.0, 0.7, 0.42), sun * 0.6);
    col += (envC * fres * (1.4 / (1.0 + rg * 3.0)) + spec * key * fres * 2.6) * occ;
    if (cc > 0.0) col += cc * (pow(nh, 300.0) * 6.0 * ndl + 0.5 * pow(1.0 - ndv1, 4.0) * envC) * occ;
    col += pow(1.0 - ndv1, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.55 * occ * (1.0 - dth * 0.5);
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    col += emi * (1.0 - dth);
    if (dth > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.9, 0.95, 0.95), dth * 0.6); }
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</BEL-ULDROTH-MAT>*/
  /*<BEL-NHALU-MAT ids 105..109 (v391 B4)>*/
  else if (id >= 105 && id <= 109) {   // ---- Nhalu the Lantern Eel (B4, the Belfry, 20t4): 105 skin (a wet iridescent indigo back, a milk-white belly lit through, by the part's own normal NL.z; ao = its place along the body, 0 the snout .. 1 the tail; edge = a segment joint's crease; uGlow = the amber the lit bulbs spill on it; uSpill = electric charge crawling over it; uGlow2 = dried out (beached); uFx = dead), 106 fins and whiskers (a membrane lit through its edge; edge = the rays), 107 a lantern bulb (amber glass lit from within: uGlow its light 0..2.5; uKind its symbol 1 ring, 2 triangle, 3 diamond, seen through the top of the glass), 108 the mouth's wet flesh (108.3 an eye: black glass with an amber glint), 109 a bulb's socket collar (dark nacre, its lip lit by uGlow)
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, dead = clamp(uFx, 0.0, 1.0), sub = vA.x - float(id), ndl0 = dot(n, uLK);
    vec3 amb1 = vec3(1.0, 0.56, 0.14), amb2 = vec3(1.75, 1.2, 0.6), volt = vec3(0.5, 0.9, 1.7), hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh));
    if (id == 107) {   // the lantern: glass lit from inside, its symbol a brighter filament, a slow swirl in the light
      vec3 q = NL; float lit = clamp(uGlow, 0.0, 2.5) * (1.0 - dead); vec2 p = q.xy * 1.25; float d = 1.0;
      if (uKind > 0.5 && uKind < 1.5) d = abs(length(p) - 0.42);
      else if (uKind > 1.5 && uKind < 2.5) { vec2 r = vec2(p.x, p.y + 0.1); d = abs(max(abs(r.x) * 0.866 + r.y * 0.5, -r.y) - 0.24); }
      else if (uKind > 2.5) d = abs(abs(p.x) + abs(p.y) * 1.15 - 0.46);
      float sym = (1.0 - smoothstep(0.045, 0.095, d)) * smoothstep(0.15, 0.5, q.z);
      float sw = vn(L.xy * 9.0 + vec2(tt * 0.6, -tt * 0.4)) * 0.5 + vn(L.yz * 15.0 - vec2(tt * 0.3, tt * 0.7)) * 0.5;
      float L1 = min(lit, 1.0), L2 = max(0.0, lit - 0.8); vec3 core = vec3(1.8, 0.78, 0.12) * (0.45 + 0.75 * L1) + vec3(1.4, 1.2, 0.55) * L2 * 0.9, rimc = vec3(0.55, 0.16, 0.02) * (0.5 + 0.6 * L1);
      vec3 c = mix(rimc, core, pow(ndv0, 0.9)) * (0.85 + 0.3 * sw);
      c += amb2 * sym * (0.12 + 1.1 * lit) + vec3(1.6, 1.45, 1.15) * sym * max(0.0, lit - 1.0) * 0.8 - amb1 * sym * 0.1 * (1.0 - min(lit, 1.0));
      c = mix(c, vec3(0.05, 0.03, 0.02), dead);
      float fr = pow(1.0 - ndv0, 3.0);
      c += vec3(0.45, 0.7, 0.85) * fr * 0.5 + pow(nh, 180.0) * 3.0 * max(0.0, ndl0) + fr * max(0.0, dot(n, uLR) + 0.3) * uRim * 0.3;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    float w1 = vn(L.xy * 3.0 + L.z * 2.1 + ao * 9.0), w3 = vn(L.yz * 17.0 + L.x * 6.0);
    vec3 a = vec3(0.1), emi = vec3(0.0); float rg = 0.4, F0s = 0.04, cc = 0.0, cvv = 0.0, sss = 0.0, iri = 0.0;
    float dry = clamp(uGlow2, 0.0, 1.0), chg = clamp(uSpill, 0.0, 1.5), spill = clamp(uGlow, 0.0, 2.0);
    float vein = smoothstep(0.05, 0.0, abs(vn(L.xy * 4.0 + L.z * 3.0 + vec2(tt * 3.1, ao * 30.0)) - 0.5)), flick = step(0.35, vn(vec2(tt * 14.0, ao * 20.0 + L.z * 3.0)));
    if (id == 105) {   // skin
      float top = smoothstep(-0.42, 0.18, NL.z);
      vec3 ind = vec3(0.05, 0.045, 0.15) * (0.72 + 0.56 * w1), milk = vec3(0.8, 0.78, 0.72) * (0.92 + 0.12 * w3);
      float mot = smoothstep(0.55, 0.78, vn(L.xy * 6.0 + vec2(ao * 23.0, 0.0))) * top; ind *= 1.0 - 0.45 * mot;
      float lat = 1.0 - smoothstep(0.02, 0.07, abs(NL.z + 0.1));
      a = mix(milk, ind, top); a = mix(a, vec3(0.42, 0.48, 0.62), lat * 0.4); a *= 1.0 - 0.55 * edge; cvv += edge * 0.35;
      a = mix(a, a * 0.82 + vec3(0.06, 0.06, 0.07), dry * 0.6);
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 14.0), vn(L.zx * 14.0 + 3.0), vn(L.xy * 14.0 + 7.0)) - 0.5) * (0.08 + 0.2 * dry));
      rg = mix(mix(0.42, 0.2, top), 0.62, dry); cc = (1.0 - dry) * (0.95 * top + 0.5 * (1.0 - top)); iri = top * (1.0 - dry); sss = 1.0 - top;
      emi += amb1 * spill * top * 0.11 * (0.6 + 0.4 * ndv0) + amb1 * spill * (1.0 - top) * 0.05;
      emi += volt * vein * chg * (0.45 + 0.8 * flick); }
    else if (id == 106) {   // fin membrane, whiskers
      float ray = smoothstep(0.35, 0.5, abs(fract(edge * 7.0) - 0.5));
      a = mix(vec3(0.07, 0.06, 0.19), vec3(0.22, 0.3, 0.5), 0.35 * (1.0 - ray)); a *= 0.8 + 0.3 * w1; rg = 0.3; cc = 0.55; sss = 0.7; iri = 0.6;
      emi += (vec3(0.25, 0.55, 0.65) * 0.12 + amb1 * spill * 0.08) * pow(1.0 - ndv0, 1.5) + volt * vein * chg * 0.4 * flick; }
    else if (id == 108) {   // wet flesh; 108.3 an eye
      if (sub > 0.2) { a = vec3(0.008, 0.008, 0.012); rg = 0.04; F0s = 0.08; cc = 1.4; emi += amb1 * 0.25 * smoothstep(0.7, 0.95, ndv0) * (0.3 + 0.7 * (1.0 - dead)); }
      else { a = vec3(0.17, 0.05, 0.08) * (0.8 + 0.4 * w1); rg = 0.22; cc = 0.85; sss = 0.4; emi += amb1 * 0.05 * spill; } }
    else {   // 109 the collar: dark ridged nacre, its lip lit by its bulb
      float rid = 0.5 + 0.5 * sin(L.z * 70.0 + w1 * 4.0); a = vec3(0.06, 0.05, 0.12) * (0.7 + 0.5 * w1) * (0.8 + 0.3 * rid); rg = 0.26; cc = 0.7; iri = 0.8;
      emi += amb2 * edge * spill * 0.55 * (1.0 - dead) + amb1 * spill * 0.04; }
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); }
    float ndl = max(0.0, ndl0) * oSH, wrap = max(0.0, (ndl0 + 0.5) / 1.5) * oSH, below = max(0.0, -hm), side = 1.0 - abs(hm);
    vec3 key = vec3(1.05, 1.08, 1.18), sky = mix(vec3(0.06, 0.08, 0.15), vec3(0.16, 0.18, 0.3), 0.5 + 0.5 * hm), bounce = vec3(0.1, 0.42, 0.46);
    vec3 col = a * (mix(ndl, wrap, sss) * key * 1.3 + sky * oAO + (below * 0.85 + side * 0.2) * bounce * oAO);
    col += sss * a * vec3(1.0, 0.82, 0.72) * (0.16 * (1.0 - ndl) + 0.4 * pow(max(0.0, dot(uV, -uLK)), 2.0) * (1.0 - ndv0)) * oAO;   // (light through the belly)
    float pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, fres = F0s + (1.0 - F0s) * pow(1.0 - ndv0, 5.0) * (1.0 - rg * 0.7);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP); vec3 envC = mix(vec3(0.08, 0.32, 0.36), vec3(0.3, 0.3, 0.5), smoothstep(-0.3, 0.4, ru));
    vec3 film = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + ndv0 * 1.1 + w1 * 0.25)), tint = mix(vec3(1.0), film * 1.5, iri * 0.55);
    col += (envC * fres * (1.4 / (1.0 + rg * 3.0)) + spec * key * fres * 3.0) * tint * oAO;
    if (cc > 0.0) col += cc * (pow(nh, 220.0) * 4.5 * ndl + 0.5 * pow(1.0 - ndv0, 4.0) * envC * tint) * oAO;
    col += pow(1.0 - ndv0, 2.2) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.6 * oAO;
    col *= 1.0 - min(0.8, cvv * 0.5);
    col += emi * (1.0 - dead * 0.85);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.8, 0.85, 0.95), dead * 0.75); }
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</BEL-NHALU-MAT>*/
  /*<BEL-VARKUL-MAT ids 117..119 (v391 B2: 20t2-belfry-varkul.js)>*/
  else if (id >= 117 && id <= 119) {   // ---- Varkul, the Chainbound (the east trial's mini boss): 117 wet blue-black hide (mottled, folded; 117.3 the pale grey-blue belly), 118 metal (118.0 worn bronze rings with verdigris, 118.2 the brass clapper and its chain, 118.4 ivory teeth), 119 coral light (uKind 0 the throat, by uGlow2 the breath's wind-up; uKind 1 the eyes, by uGlow). uWear = the part's seed, uFx = dying. Its light: a cool moon key, the sea's teal bounce from below, a turquoise rim
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), sd = uWear * 23.0, dead = clamp(uFx, 0.0, 1.0);
    if (id == 119) { float fl = 0.85 + 0.3 * vn(L.xy * 14.0 + L.z * 7.0 + vec2(uTime * 1.7, -uTime * 1.1)); vec3 c;
      if (uKind > 0.5) c = mix(vec3(1.2, 0.32, 0.18), vec3(1.9, 1.3, 0.85), pow(ndv0, 4.0)) * (0.55 + 0.7 * uGlow) * fl;
      else { float g2 = clamp(uGlow2, 0.0, 1.5), slit = 0.6 + 0.4 * sin(L.y * 40.0 + uTime * 3.0); c = mix(vec3(0.16, 0.05, 0.06), mix(vec3(1.5, 0.36, 0.22), vec3(2.0, 1.15, 0.75), g2 * g2 * 0.5) * slit, smoothstep(0.0, 0.35, g2)) * fl * (0.4 + 0.6 * pow(ndv0, 0.7)) + vec3(1.4, 0.4, 0.25) * pow(1.0 - ndv0, 2.0) * g2 * 0.5; }
      c *= 1.0 - dead * 0.8; gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    float w1 = vn(L.xy * 3.1 + L.z * 2.3 + sd), w2 = vn(L.yz * 8.0 + L.x * 5.0 + sd * 0.7), w3 = vn(L.xz * 29.0 + L.y * 15.0 + sd);
    vec3 a = vec3(0.04), F0c = vec3(0.04); float rg = 0.5, mt = 0.0, cvv = 0.0, cc = 0.0;
    if (id == 117) {
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 6.0 + sd), vn(L.zx * 6.0 + 3.0), vn(L.xy * 6.0 + 7.0)) - 0.5) * 0.22);   // (folds and creases in the hide)
      float fold = smoothstep(0.45, 0.0, abs(fract(L.x * 4.5 + w1 * 0.8) - 0.5)) * 0.35;
      if (sk >= 3) { a = vec3(0.26, 0.3, 0.34) * (0.8 + 0.35 * w2); rg = 0.55; cvv += fold * 0.4; }
      else { a = vec3(0.022, 0.034, 0.052) * (0.75 + 0.6 * w1); float spot = smoothstep(0.62, 0.8, vn(L.xy * 7.0 + L.z * 3.0 + sd)); a = mix(a, vec3(0.06, 0.09, 0.12), spot * 0.7); a = mix(a, vec3(0.14, 0.18, 0.2), smoothstep(-0.2, -0.75, hm) * 0.6); rg = 0.28 + 0.2 * w3; cc = 0.85; cvv += fold; }
      F0c = vec3(0.045); }
    else {
      if (sk >= 4) { a = vec3(0.82, 0.77, 0.64) * (0.85 + 0.2 * w2); F0c = vec3(0.05); rg = 0.42; cvv += smoothstep(0.7, 1.0, w3) * 0.3; }
      else if (sk >= 2) { mt = 1.0; F0c = vec3(0.93, 0.74, 0.38) * (0.8 + 0.25 * w2); rg = 0.26 + 0.25 * w1; a = F0c * 0.25; float tarn = smoothstep(0.55, 0.85, w1 * 0.7 + w3 * 0.4); F0c = mix(F0c, vec3(0.32, 0.24, 0.12), tarn * 0.7); rg = mix(rg, 0.6, tarn); F0c = mix(F0c, vec3(1.0, 0.86, 0.56), smoothstep(0.6, 1.0, edge) * 0.6); }
      else { mt = 1.0; F0c = vec3(0.72, 0.48, 0.26) * (0.8 + 0.3 * w2); rg = 0.38 + 0.2 * w1; float vg = clamp(smoothstep(0.5, 0.78, w1 * 0.6 + w3 * 0.5) * (1.0 - smoothstep(0.55, 0.95, edge)) + (1.0 - ao) * 0.35, 0.0, 1.0); a = mix(F0c * 0.2, vec3(0.16, 0.42, 0.36) * (0.8 + 0.3 * w3), vg); F0c = mix(F0c, vec3(0.05), vg); rg = mix(rg, 0.85, vg); mt = 1.0 - vg * 0.9; F0c = mix(F0c, vec3(0.98, 0.8, 0.55), smoothstep(0.65, 1.0, edge) * (1.0 - vg) * 0.7); } }
    float ndl = dot(n, uLK), dif = max(0.0, ndl);
    vec3 r = 2.0 * ndv0 * n - uV; float ec; float ev = env(r, rg, ec) * 0.5;
    float fk = pow(1.0 - ndv0, 5.0) * (1.0 - rg * 0.7); vec3 Fr = F0c + (1.0 - F0c) * fk;
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * dif * 0.8;
    vec3 KEY = vec3(1.05, 1.12, 1.22), amb = mix(vec3(0.05, 0.24, 0.27), vec3(0.17, 0.2, 0.3), 0.5 + 0.5 * hm) * (0.55 + 0.45 * ao) * uAmb;
    float aoS = (0.6 + 0.4 * ao) * (1.0 - cvv * 0.6); vec3 col;
    if (mt > 0.5) col = a * (dif * KEY * 0.6 + amb * 0.7) + Fr * (ev * vec3(0.8, 0.95, 1.05) * aoS + spec * KEY) + ec * uRim * Fr * aoS * 0.8;
    else col = a * (dif * KEY + amb) + Fr * (ev * 0.55 * aoS + spec * KEY * 2.0) + ec * uRim * 0.18;
    if (cc > 0.0) col += cc * (pow(nh, 220.0) * 4.0 * max(0.0, ndl) + 0.5 * pow(1.0 - ndv0, 4.0) * ev) * aoS;   // (the wet sheen)
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.55 * ao;
    col *= 1.0 - min(0.8, cvv * 0.45);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.8, 0.85, 0.95), dead * 0.6); }
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</BEL-VARKUL-MAT>*/
  /*<FE-DEMON-MAT ids 120..129 (v391 U1: 20k5g-dark-eclipse-demon.js)>*/
  else if (id >= 120 && id <= 126) {   // ---- Final Eclipse's demon knight (v391 U1): 120 obsidian plate faces (glossy volcanic glass, a deep violet sheen, conchoidal ripples; faint violet energy in its cracks and along its rim: uGlow), 121 the rough break round a plate (dark rock, violet magma in its crevices), 122 sinew (dark corded muscle, fibres along the part's x, uKind 1 along z; violet light through its thin edges), 123 horn and claw (polished black; vA.z 1 at the root .. 0 the tip: violet tips with the charge), 124 wing membrane (dark, translucent: violet light through it from behind; vA.y 1 at a bone, vA.z 0 at the free trailing edge: veins, ragged holes), 125 wing bone, 126 light (the eyes, the heart: emissive). uGlow = the seams' light, uGlow2 = the charge (every seam flares), uSpill = the sphere's violet light from above, uFx = dissolving into ash (a burning violet front), uWear = the part's seed
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, dis = clamp(uFx, 0.0, 1.0), chg = clamp(uGlow2, 0.0, 2.0), glo = clamp(uGlow, 0.0, 2.0), sph = clamp(uSpill, 0.0, 2.0), sd = uWear * 13.0;
    vec3 VIO = vec3(0.5, 0.14, 1.1), VIOH = vec3(0.95, 0.6, 1.4);
    float bedge = 0.0;
    if (dis > 0.0) { float bn = vn(L.xy * 6.0 + L.z * 4.3 + sd) * 0.6 + vn(L.yz * 17.0 + L.x * 6.1 + 3.0) * 0.4, th = dis * 1.25 - 0.12; if (bn < th) discard; bedge = 1.0 - smoothstep(0.0, 0.08, bn - th); }
    if (id == 126) { float pul = 0.85 + 0.15 * sin(tt * 6.0 + L.x * 30.0); vec3 c = mix(VIO * 1.3, VIOH * 1.2, 0.35 + 0.5 * pow(ndv0, 2.0)) * (0.6 + 0.5 * glo + 0.9 * chg) * pul + VIOH * bedge;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    float w1 = vn(L.xy * 3.3 + L.z * 2.1 + sd), w2 = vn(L.yz * 8.7 + L.x * 3.9 + sd), w3 = vn(L.xz * 21.0 + L.y * 8.0);
    vec3 a = vec3(0.02), emi = vec3(0.0); float rg = 0.5, F0s = 0.04, cc = 0.0, occ = ao, thin = 0.0, alK = 1.0;
    if (id == 120) {   // the glass: near black, a violet depth under the gloss, rippled like a fracture face
      a = vec3(0.011, 0.009, 0.017) * (0.8 + 0.4 * w1); rg = 0.05 + 0.07 * w2; F0s = 0.06; cc = 1.0; occ = max(occ, 0.75);
      if (uLow < 0.5) { float rip = sin(dot(L, vec3(37.0, 23.0, 29.0)) + w1 * 11.0); n = normalize(n + (vec3(w2, vn(L.zx * 8.7 + 2.0), vn(L.xy * 8.7 + 5.0)) - 0.5) * 0.1 + vec3(rip, -rip, rip * 0.5) * 0.02); }
      float crk = smoothstep(0.03, 0.0, abs(vn(L.xy * 7.0 + L.z * 3.1 + sd) - 0.5)) * smoothstep(0.4, 0.7, vn(L.zx * 2.3 + L.y + sd)), seam = smoothstep(0.8, 1.0, edge);
      emi += VIO * (crk * 0.6 + seam * seam * 0.3) * (0.35 + 0.8 * glo + 1.3 * chg);
      emi += vec3(0.06, 0.02, 0.14) * pow(1.0 - ndv0, 1.5) * (0.4 + 0.6 * glo); }   // (the deep violet sheen at grazing angles)
    else if (id == 121) {   // the break: rough rock, magma in its crevices
      a = vec3(0.04, 0.034, 0.045) * (0.55 + 0.65 * w1); rg = 0.75; F0s = 0.035; occ *= 0.85;
      if (uLow < 0.5) n = normalize(n + (vec3(w3, vn(L.yx * 21.0 + 1.0), vn(L.zy * 21.0 + 2.0)) - 0.5) * 0.6);
      float cr = smoothstep(0.09, 0.0, abs(vn(L.xy * 11.0 + L.z * 7.0 + sd) - 0.5)) + smoothstep(0.06, 0.0, abs(vn(L.yz * 17.0 + L.x * 5.0 + 4.0) - 0.5)) * 0.6, puls = 0.7 + 0.3 * sin(tt * 2.1 + L.z * 7.0 + w1 * 6.0);
      emi += mix(VIO, VIOH, min(1.0, cr) * 0.35) * min(1.2, cr) * (0.4 + 0.95 * glo + 1.6 * chg) * puls; a *= 1.0 - 0.6 * min(1.0, cr); }
    else if (id == 122 || id == 125) {   // sinew and wing bone: corded dark muscle, a violet light through its thin edges
      float ang = uKind > 0.5 ? atan(NL.y, NL.x) : atan(NL.z, NL.y), fib = 0.5 + 0.5 * sin(ang * 14.0 + w1 * 4.0 + (uKind > 0.5 ? L.z : L.x) * 3.0), fib2 = 0.5 + 0.5 * sin(ang * 37.0 + w2 * 5.0);
      a = vec3(0.034, 0.024, 0.042) * (0.7 + 0.45 * w2) * (0.72 + 0.4 * fib * (0.6 + 0.4 * fib2)); rg = id == 125 ? 0.3 : 0.4 - 0.12 * fib; F0s = 0.04; thin = 1.0; cc = id == 125 ? 0.35 : 0.15;
      if (uLow < 0.5) n = normalize(n + (vec3(w3, vn(L.yx * 19.0 + 1.0), vn(L.zy * 19.0 + 2.0)) - 0.5) * 0.18);
      emi += VIO * smoothstep(0.86, 1.0, fib2 * fib) * 0.05 * (0.4 + glo + chg); }
    else if (id == 123) {   // horn and claw: polished black, violet tips
      float tip = 1.0 - ao; occ = 1.0; a = vec3(0.012, 0.01, 0.016); rg = 0.12 + 0.12 * w2; F0s = 0.06; cc = 0.7;
      if (uLow < 0.5) { float rg2 = sin(tip * 60.0 + w1 * 4.0); n = normalize(n + vec3(rg2, -rg2, rg2) * 0.03); }
      emi += mix(VIO, VIOH, tip) * smoothstep(0.55, 1.0, tip) * (0.15 + 0.35 * glo + 1.4 * chg); }
    else {   // the membrane (a moving mesh: its pattern follows the panel's own u (vA.z = 1 - u: from the root .. the free edge) and v (vA.y: across), the panel in vA.x's tenths (0 the inner panel to the flank, 1..3 between the fingers))
      float pu = 1.0 - ao, pv = edge, pnl = floor((vA.x - 124.0) * 10.0 + 0.5); occ = 1.0;
      float free = pnl < 0.5 ? pv * smoothstep(0.0, 0.25, pu) : pu, bone = pnl < 0.5 ? max(0.0, 1.0 - pv * 6.0) : max(0.0, 1.0 - min(pv, 1.0 - pv) * 10.0);
      vec2 q = vec2(pu * 5.0 + pnl * 3.7, pv * 3.0 + pnl * 1.3 + sd);
      float hn = vn(q * 2.3) * 0.65 + vn(q * 6.1 + 3.0) * 0.35; if (free > 0.62 && hn > 0.86 - (free - 0.62) * 0.75 && bone < 0.35) discard;
      float vein = smoothstep(0.05, 0.0, abs(vn(q * vec2(0.45, 2.6) + 2.0) - 0.5)) + smoothstep(0.035, 0.0, abs(vn(q * vec2(1.1, 4.0) + 7.0) - 0.5)) * 0.55;
      a = vec3(0.03, 0.02, 0.04) * (0.75 + 0.4 * w1); rg = 0.48; F0s = 0.035; cc = 0.25; thin = 1.0 - bone * 0.6;
      float back = max(0.0, dot(-n, uLR)) * 0.75 + 0.25 + max(0.0, dot(-n, uUP)) * 0.3, rimTear = smoothstep(0.75, 1.0, free) * smoothstep(0.5, 0.86, hn);
      emi += VIO * back * (0.16 + 0.42 * sph + 0.16 * glo) * thin * (1.0 - 0.75 * min(1.0, vein)) * (0.75 + 0.5 * w2) + VIOH * rimTear * 0.25 * (0.3 + sph);
      a *= 1.0 + 0.6 * min(1.0, vein); alK = mix(0.8, 0.97, max(bone, min(1.0, vein))) * (1.0 - 0.25 * smoothstep(0.7, 1.0, free)); }
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float ndl = max(0.0, dot(n, uLK)) * oSH, up = max(0.0, hm);
    vec3 key = vec3(1.25, 1.18, 1.32), ambC = mix(vec3(0.07, 0.045, 0.1), vec3(0.2, 0.17, 0.26), 0.5 + 0.5 * hm) * uAmb, sphC = vec3(0.45, 0.16, 1.0) * sph;
    vec3 col = a * (ndl * key * 1.35 + ambC * occ + up * up * sphC * occ);
    if (thin > 0.0) col += VIO * thin * pow(1.0 - ndv0, 3.0) * (0.06 + 0.12 * sph + 0.1 * chg);   // (light through the thin edges of muscle and skin)
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl;
    float fres = F0s + (1.0 - F0s) * pow(1.0 - ndv0, 5.0) * (1.0 - rg * 0.7);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP);
    vec3 envC = mix(vec3(0.025, 0.02, 0.035), mix(vec3(0.17, 0.15, 0.22), vec3(0.42, 0.18, 0.9) * (0.35 + 0.9 * sph), smoothstep(0.4, 0.95, ru)), smoothstep(-0.35, 0.15, ru));   // (dark ground, a grey-violet sky, the sphere overhead)
    float sb = smoothstep(0.9, 0.975, dot(rr, normalize(uLK + vec3(0.0, 0.0, 0.25))));   // (a soft studio window caught in the glass)
    col += (envC * fres * (1.6 / (1.0 + rg * 3.0)) + spec * key * fres * 3.0 + sb * fres * vec3(0.92, 0.9, 1.0) * 2.2 / (1.0 + rg * 9.0)) * occ;
    if (cc > 0.0) col += cc * (pow(nh, 320.0) * 7.0 * ndl + 0.5 * pow(1.0 - ndv0, 4.0) * envC) * occ;
    col += pow(1.0 - ndv0, 2.2) * max(0.0, dot(n, uLR) + 0.45) * uRim * (0.85 + 0.35 * sph) * occ;
    col *= 1.0 - (1.0 - occ) * 0.45;
    col += emi + VIOH * bedge * (1.6 + 0.6 * sin(tt * 23.0 + L.x * 9.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha * alK, uAlpha * alK); return; }
  /*</FE-DEMON-MAT>*/
  /*<DS-SKULL-MAT ids 130..134 (v391 U4: 20k5k2-dark-deadscream-skull.js)>*/
  else if (id >= 130 && id <= 134) {   // ---- Dead Scream's skull (v391 U4), shaded exactly as its 2D picture (20k5k buildSkull): its five-step obsidian ramp (near black to a cold lilac grey) in soft cel bands from a light at the upper left, a tight obsidian highlight broken by noise and a broad sheen, a violet bounce rim from below right and a cold one top left, the holes sunk to void with a restrained violet depth, a soft ink edge; the socket and nose light added by uGlow; uSpill the crumble's threshold. 130 bone (vA.x - 130 = 0.3 x the depth in a hole), 131 a fragment, 133 a tooth, 134 obsidian (the crown); uKind 2 at Celestial (the layered holes), 1 a fragment in flight
    vec3 q = L; float sub = vA.x - float(id), CEL = step(1.5, uKind);
    vec3 EX = normalize(cross(uV, uUP)), EY = cross(uV, EX);   // (the screen's right and down)
    vec3 nm = normalize(uM0 * NL.x + uM1 * NL.y + uM2 * NL.z); if (dot(nm, n) < 0.0) nm = -nm;
    float nx = dot(nm, EX), ny = dot(nm, EY), nzv = max(0.0, dot(nm, uV));
    vec3 Ls = normalize(EX * -0.5 + EY * -0.62 + uV * 0.6), Hs = normalize(Ls + uV); float ndl = max(0.0, dot(nm, Ls)), ndh = max(0.0, dot(nm, Hs));
    vec2 p2 = vec2(q.x, -q.z);   // (the 2D picture's own units: x right, y down from the brow)
    float n1 = vn(p2 * 7.0 + vec2(3.0, 0.0)), n2 = vn(p2 * 23.0 + vec2(0.0, 7.0));
    float cav = id == 130 ? clamp(sub / 0.3, 0.0, 1.0) : 0.0, hm = pow(smoothstep(0.0, 0.55, cav), 0.8), hq = 1.0 - smoothstep(0.0, 0.4, hm), ao2 = id == 131 || id == 134 ? 1.0 : max(0.22, mix(0.35, 1.0, ao)), TM = id == 133 ? 1.0 : 0.0;
    float bands = 0.25 * smoothstep(0.08, 0.22, ndl) + 0.35 * smoothstep(0.38, 0.52, ndl) + 0.4 * smoothstep(0.7, 0.82, ndl);
    float bb = clamp(0.08 + 0.9 * ((0.62 * bands + 0.38 * ndl) * (0.82 + 0.3 * n1) * ao2 + 0.22 * TM * (0.4 + ndl)), 0.0, 1.0) * 4.0;
    vec3 RA = vec3(8.0, 5.0, 15.0), RB = vec3(22.0, 11.0, 40.0), RC = vec3(43.0, 18.0, 66.0), RD = vec3(80.0, 64.0, 100.0), RE = vec3(138.0, 124.0, 158.0);
    vec3 col = bb < 1.0 ? mix(RA, RB, bb) : bb < 2.0 ? mix(RB, RC, bb - 1.0) : bb < 3.0 ? mix(RC, RD, bb - 2.0) : mix(RD, RE, bb - 3.0);
    float n4 = ndh * ndh * ndh * ndh, spec = pow(ndh, 34.0) * (0.45 + 0.55 * n2) * ao2 * hq * (id == 134 ? 1.8 : 1.0), sheen = n4 * ndh * ndh * 0.1 * ao2;
    col += vec3(210.0, 194.0, 255.0) * spec + vec3(120.0, 100.0, 170.0) * sheen;
    float fr = pow(1.0 - nzv, 2.2) * (0.25 + 0.75 * hq), rim = fr * clamp(0.25 + ny * 0.9 + nx * 0.35, 0.0, 1.0) * (0.6 + 0.4 * ao2) * 0.75, cold = fr * clamp(-ny * 0.8 - nx * 0.5, 0.0, 1.0) * 0.25;
    col += vec3(140.0, 70.0, 230.0) * rim + vec3(120.0, 110.0, 150.0) * cold;
    if (hm > 0.0) { float k = hm * 0.92; if (CEL > 0.5) k *= 0.82 + 0.18 * cos(hm * 9.4248); col = mix(col, RA, k); col += vec3(109.0, 40.0, 168.0) * pow(hm, 3.0) * (CEL > 0.5 ? 0.3 : 0.22); }
    col *= 0.28 + 0.72 * smoothstep(0.0, 0.28, nzv);   // (the soft ink edge, so it reads on a bright floor)
    col /= 255.0;
    if (id == 134) col += vec3(0.647, 0.361, 1.0) * smoothstep(0.75, 1.0, edge) * 0.22 * (0.4 + 0.6 * clamp(uGlow, 0.0, 1.0));   // (the crown's facet edges catch the violet)
    if (id == 131) col = mix(vec3(0.0941, 0.0431, 0.1804) * (0.75 + 0.6 * ndl), col, 0.25);   // (a fragment: the 2D's dark body)
    if (cav > 0.02) { float isN = (1.0 - smoothstep(0.1, 0.2, abs(q.x))) * (1.0 - smoothstep(-0.3, -0.24, q.z)), sk = cav * (1.0 - 0.4 * isN), lc0 = pow(sk, 1.6), lc1 = pow(sk, 3.0), lc2 = pow(sk, 6.0);   // (the socket and nose light: deep violet to lavender toward the back)
      col += min(vec3(1.0), (vec3(109.0, 40.0, 168.0) * lc0 * 0.7 + vec3(165.0, 92.0, 255.0) * lc1 * 0.5 + vec3(208.0, 174.0, 255.0) * lc2 * 0.6) / 255.0) * clamp(lc0 * 1.2, 0.0, 1.0) * uGlow; }
    float aK = 1.0;
    if (uSpill > 0.001) { float nzd = vn(p2 * 3.9 + vec2(7.0, 0.0)) * 0.62 + vn(p2 * 12.2) * 0.18 + clamp((1.47 + q.z) / 2.85, 0.0, 1.0) * 0.2, e2 = nzd - uSpill * 1.05; if (e2 < 0.0) discard; float k2 = smoothstep(0.0, 0.07, e2); col += vec3(0.745, 0.392, 1.0) * (1.0 - k2); aK = smoothstep(0.0, 0.02, e2) * 0.7 + 0.3 * k2; }   // (the crumble, as the 2D's: a violet ember line at its edge)
    col = min(col, vec3(1.0)); float aOut = uAlpha * aK; gl_FragColor = vec4(col * aOut, aOut); return; }
  /*</DS-SKULL-MAT>*/
  /*<DOOM-MAT ids 135..139 (v391 U2: 20k5f-dark-ult-5.js)>*/
  else if (id >= 135 && id <= 139) {   // ---- Doomsday's meteor (v391 U2): 135 the core (craggy obsidian: near-black volcanic glass, conchoidal ripples, sharp glints on the facets, a network of violet-hot fissures; vA.y a facet ridge, vA.z how proud the surface stands: 0 deep in a crevice .. 1 a peak), 136 a broken chunk of it (the same, its fissures cooling with uFx). uGlow the fissures' heat, uGlow2 the impact's white-hot flare, uSpill the ground's violet light from below, uWear a per-part seed
    float heat = clamp(uGlow, 0.0, 3.0) * (1.0 - clamp(uFx, 0.0, 1.0)), ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 7.31, prd = clamp(ao, 0.0, 1.0), rid = clamp(edge, 0.0, 1.0);
    vec3 VIO = vec3(0.5, 0.09, 1.05), VIOH = vec3(1.05, 0.62, 1.5), WH = vec3(1.25, 1.12, 1.45);
    float w1 = vn(L.xy * 2.6 + L.z * 1.7 + sd), w2 = vn(L.yz * 3.3 + L.x * 2.1 + 4.0 + sd), w3 = vn(L.zx * 9.0 + L.y * 6.0 + sd);
    float f1 = abs(vn(L.xy * 3.4 + L.z * 2.7 + w2 * 1.5 + sd) - 0.5), f2 = abs(vn(L.zx * 4.6 + L.y * 3.1 + w1 * 1.3 + 7.0 + sd) - 0.5) * 1.12, f3 = abs(vn(L.yz * 7.5 + L.x * 5.2 + w3 * 0.6 + 2.0 + sd) - 0.5) * 1.5;
    float fz = min(min(f1, f2), f3 + 0.02), fis = smoothstep(0.05, 0.006, fz) * (0.55 + 0.45 * smoothstep(0.2, 0.7, 1.0 - prd)), halo = smoothstep(0.17, 0.0, fz);
    float fl = 0.82 + 0.18 * sin(tt * 6.7 + L.x * 7.0 + L.y * 5.0) * sin(tt * 3.1 + L.z * 6.0 + sd);
    // obsidian: black glass with a violet depth, rippled like a fracture face, rougher in the crevices
    vec3 a = vec3(0.016, 0.012, 0.024) * (0.75 + 0.5 * w1); float rg = mix(0.32, 0.07, prd) + 0.12 * w3, F0s = 0.055;
    if (uLow < 0.5) { float rip = sin((L.x * 0.7 + L.y * 0.5 + L.z * 0.6) * 38.0 + w2 * 10.0); n = normalize(n + (vec3(w3, vn(L.yx * 9.0 + 3.0 + sd), vn(L.zy * 9.0 + 5.0 + sd)) - 0.5) * 0.22 + vec3(rip, -rip * 0.6, rip * 0.4) * 0.035 * prd); }
    float ndv = max(0.0, dot(n, uV)), ndl = max(0.0, dot(n, uLK)), below = max(0.0, -dot(n, uUP));
    vec3 key = vec3(0.85, 0.82, 1.0), ambC = mix(vec3(0.03, 0.02, 0.05), vec3(0.09, 0.07, 0.13), 0.5 + 0.5 * hm);
    vec3 col = a * (ndl * key * 1.2 + ambC + VIO * below * uSpill * 0.9);
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl;
    float fres = F0s + (1.0 - F0s) * pow(1.0 - ndv, 5.0) * (1.0 - rg * 0.6);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP);
    vec3 envC = mix(VIO * (0.12 + 0.5 * uSpill), mix(vec3(0.05, 0.04, 0.08), vec3(0.22, 0.14, 0.4), smoothstep(0.3, 0.95, ru)), smoothstep(-0.4, 0.1, ru));   // (a violet ground below, a dark storm sky above)
    float sb = smoothstep(0.92, 0.985, dot(rr, normalize(uLK + vec3(0.0, 0.0, 0.3))));   // (a sharp glint on each glassy facet)
    col += (envC * fres * 1.5 + spec * key * fres * 3.2 + sb * fres * vec3(0.9, 0.86, 1.0) * 2.4 / (1.0 + rg * 8.0)) * (0.35 + 0.65 * prd);
    col += vec3(0.75, 0.62, 1.0) * smoothstep(0.55, 1.0, rid) * pow(1.0 - ndv, 1.5) * 0.12 * (0.4 + prd);   // (a cold sheen along the facet ridges)
    col += pow(1.0 - ndv, 2.2) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.55;
    col *= 0.55 + 0.45 * smoothstep(0.0, 0.5, prd);   // (crevices deep and dark)
    // the light inside: violet-hot fissures, white at their hearts, bleeding into the glass round them, deep crevices lit
    float hot = heat * fl, core = fis * fis;
    col += mix(VIO, VIOH, smoothstep(0.3, 1.0, core * hot * 0.8)) * fis * hot * (0.55 + 0.5 * ndv0) + WH * core * smoothstep(0.9, 2.2, hot) * 0.6;
    col += VIO * halo * halo * hot * 0.16 * (0.4 + 0.6 * ndv0) + VIO * (1.0 - smoothstep(0.0, 0.45, prd)) * hot * 0.22;
    if (id == 136) col += vec3(0.9, 0.2, 0.55) * fis * clamp(uFx, 0.0, 1.0) * (1.0 - clamp(uFx, 0.0, 1.0)) * 1.4;   // (a chunk's fissures cool through a deep magenta to nothing)
    float flare = clamp(uGlow2, 0.0, 1.5); col = mix(col, WH * (0.8 + 0.4 * fis), clamp(flare * (0.35 + 0.5 * fis + 0.25 * (1.0 - ndv0)), 0.0, 1.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</DOOM-MAT>*/
  /*<DB-DUNE-MAT ids 360..389 (v433 DB: 20y2-oneira-gl.js Oneira the Listening Shell, 20y3-thulammon-gl.js Thul-Ammon the Sand Kraken)>*/
  else if (id >= 360 && id <= 389) {   // ---- (v433 DB) Rift 03's second and third bosses. Their passes (DUNE3) carry the key light's colour in uAmb and the rim's in uRim (the dusk under the jaw, or the moonlit night); vW.z is the height over the sand. 360 the shell (vA.y the seam's nearness, vA.z along the coil, 0 its heart .. 1 the opening: bleached bone banded with basalt flames, fine growth lines, a nacre sheen, its seam humming cyan by uSpill; 360.2 a resonance pore: cyan light by uGlow, pulsing round the coil; 360.4 the lip: polished bone, nacre on its inner side; 360.3 the opening's depths: dark nacre glowing cyan by uGlow, vA.y how deep), 361 soft wet flesh (the mantle; 361.2 an eye stalk, vA.z along it, its rings lit cyan by uGlow; 361.4 a lid), 362 Oneira's eye (its frame's x the gaze; uKind 1 dizzy), 363 basalt (an echo stone; 363.2 its fossil, lit cyan by uGlow; uKind its cracks 0..1), 364 sand, 370 the kraken's hide (wrinkled violet-grey, wet, crusted with sand toward the ground; 370.2 a lid, 370.4 the brow), 371 its amber eye (uKind the pupil's opening), 372 an arm (vA.y along it 0 the root .. 1 the tip, vA.z round it, 0.75 underneath: suckers down its underside; uGlow amber toward its tip), 373 bone (tips, barnacles, shards), 374 ink (glossy black-violet), 375 an anchor's flesh (amber veins by uGlow; uKind cracks). uGlow2 a blow's flash, uFx dead, uWear the part's seed
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 2.5), dead = clamp(uFx, 0.0, 1.0), gz = vW.z;
    vec3 CY = vec3(0.3, 1.0, 1.1), AM = vec3(1.3, 0.72, 0.2);
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 23.0 + L.y * 11.0 + sd);
    if (id == 362 || id == 371) { vec3 p = normalize(L); float fr0 = smoothstep(-0.05, 0.1, p.x), dz = clamp(uKind, 0.0, 1.5); vec3 c;
      vec3 hq = normalize(uLK + uV); float spc = pow(max(0.0, dot(n, hq)), 160.0) * 2.4 + pow(max(0.0, dot(n, normalize(uLS + uV))), 320.0) * 1.2;
      if (id == 362) { float rr = length(p.yz), ang = atan(p.z, p.y), iris = (1.0 - smoothstep(0.74, 0.8, rr)) * fr0, pupR = 0.26 + 0.12 * dz + 0.015 * sin(tt * 2.1 + sd), pup = (1.0 - smoothstep(pupR - 0.03, pupR, rr)) * fr0;
        float stri = 0.7 + 0.3 * sin(ang * 22.0 + vn(vec2(ang * 3.0, rr * 9.0) + sd) * 5.0);
        vec3 scl = mix(vec3(0.93, 0.95, 0.92), vec3(0.62, 0.5, 0.5), smoothstep(0.3, -0.6, p.x));
        vec3 irc = mix(vec3(0.75, 1.15, 1.15), vec3(0.06, 0.42, 0.5), smoothstep(0.15, 0.62, rr)) * stri * (0.7 + 0.5 * gl);
        c = mix(scl * (0.35 + 0.65 * max(0.0, dot(n, uLK))) * uAmb * 0.8 + 0.12, irc, iris); c = mix(c, vec3(0.02, 0.05, 0.07), pup); c += CY * iris * (1.0 - pup) * gl * 0.4 + CY * smoothstep(0.06, 0.0, abs(rr - 0.71)) * fr0 * (0.55 + 0.9 * gl); }   // (v433 DB: a glowing ring at the iris's edge)
      else { float ry = p.y / 0.6, rz = p.z / 0.6, rr = length(vec2(ry, rz)), ang = atan(rz, ry), iris = (1.0 - smoothstep(0.93, 0.99, rr)) * fr0, pz = 0.045 + 0.22 * dz, pup = (1.0 - smoothstep(0.8, 1.0, length(vec2(ry / 0.86, rz / pz)))) * fr0;   // (v433 DB: a wide iris, a thin horizontal slit)
        float stri = 0.8 + 0.12 * sin(ang * 52.0 + vn(vec2(ang * 5.0, rr * 9.0) + sd) * 7.0) + 0.08 * sin(ang * 17.0 + rr * 6.0) + 0.3 * exp(-(rr - 0.42) * (rr - 0.42) / 0.0036), vei = smoothstep(0.05, 0.0, abs(vn(p.yz * 7.0 + sd) - 0.5)) * smoothstep(0.7, 0.95, length(p.yz)) * (1.0 - iris);
        vec3 scl = mix(vec3(0.9, 0.82, 0.62), vec3(0.45, 0.25, 0.22), smoothstep(0.35, -0.5, p.x)) * (1.0 - 0.45 * vei);
        vec3 irc = mix(vec3(1.35, 0.95, 0.35), vec3(0.75, 0.33, 0.06), smoothstep(0.2, 0.95, rr)) * stri * (0.75 + 0.45 * gl); irc = mix(irc, vec3(0.2, 0.07, 0.02), smoothstep(0.82, 0.98, rr) * 0.85);
        c = mix(scl * (0.3 + 0.7 * max(0.0, dot(n, uLK))) * uAmb * 0.75 + 0.06, irc, iris); c = mix(c, vec3(0.03, 0.01, 0.01), pup); c += AM * iris * (1.0 - pup) * gl * 0.35 * (1.0 - smoothstep(0.3, 0.9, rr)) + AM * smoothstep(0.07, 0.0, abs(rr - 1.02)) * fr0 * (0.25 + 0.4 * gl); }
      c += vec3(1.0) * (spc + (id == 371 ? pow(max(0.0, dot(n, normalize(uV + uLK * 0.7 + vec3(0.0, 0.0, 0.3)))), 90.0) * 1.6 : 0.0)) + pow(1.0 - ndv0, 3.0) * uRim * 0.25 + vec3(1.0, 0.9, 0.85) * clamp(uGlow2, 0.0, 1.0) * 0.3;
      c = mix(c, vec3(0.12, 0.1, 0.1) * (0.5 + 0.5 * ndv0), dead * 0.85);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.6, cvv = 0.0, cc = 0.0, occ = 1.0;
    if (id == 360) { float al = clamp(ao, 0.0, 1.0), ang = atan(L.z, L.x);
      if (sk == 2) { float pl = 0.55 + 0.45 * sin(tt * 5.0 - ang * 2.0); a = vec3(0.1, 0.16, 0.18); rg = 0.25; cc = 0.8; emi = CY * (0.2 + gl * 1.1 * pl); }
      else if (sk == 3) { float dp = clamp(edge, 0.0, 1.0), ir = sin(dot(L, vec3(9.0, 7.0, 5.0)) + w2 * 3.0); a = mix(vec3(0.5, 0.62, 0.66), vec3(0.03, 0.05, 0.07), dp); rg = 0.2; cc = 0.6;
        emi = CY * gl * (0.12 + 0.6 * dp) * (0.75 + 0.25 * sin(tt * 3.0 + w1 * 6.0)); thru = (0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + ir * 2.0)) * 0.12 * (1.0 - dp); }
      else if (sk == 4) { a = mix(vec3(0.95, 0.91, 0.82) * (0.9 + 0.12 * w2), vec3(0.62, 0.8, 0.84), smoothstep(0.3, 0.9, edge)); rg = 0.3; cc = 0.6; emi += CY * edge * 0.08 + (0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + ndv0 * 7.0 + w1 * 4.0)) * edge * 0.1; cvv += smoothstep(0.72, 0.8, w3) * 0.3; }
      else {   // (v433 DB, second pass) the coil: vA.y the rib crest's height, vA.z the rib phase / 3 (its fract x 3: 0 a rib, 0.5 mid-groove)
        float cr = clamp(edge, 0.0, 1.0), gph = fract(ao * 3.0), bph = fract(ao), inl = smoothstep(0.12, 0.03, abs(gph - 0.5)) * (1.0 - smoothstep(0.1, 0.4, cr)) * (0.75 + 0.25 * smoothstep(0.3, 0.6, w2));
        vec3 bone = mix(vec3(0.78, 0.71, 0.56), vec3(0.97, 0.94, 0.86), smoothstep(0.15, 0.9, cr) * 0.75 + w1 * 0.25) * (0.9 + 0.12 * w2);
        float band = smoothstep(0.3, 0.4, bph) * (1.0 - smoothstep(0.62, 0.72, bph)), pit = smoothstep(0.78, 0.84, vn(vec2(dot(L, vec3(17.0, 5.0, 11.0)), dot(L, vec3(-6.0, 15.0, 9.0))) + sd)) * 0.7, chip = smoothstep(0.66, 0.74, vn(L.xz * 9.0 + L.y * 5.0 + sd)) * cr;
        a = mix(bone, vec3(0.6, 0.44, 0.28) * (0.9 + 0.2 * w1), band * 0.5 * (0.5 + 0.5 * cr));   // (banding that follows the ribs: every third a warm umber zone)
        a = mix(a, vec3(0.1, 0.09, 0.12) * (0.8 + 0.4 * w3), inl * 0.85);   // (basalt inlay in the grooves, worn away in places)
        a = mix(a, vec3(0.99, 0.97, 0.91), chip * 0.5); a *= (1.0 - 0.35 * pit) * (0.78 + 0.3 * cr);
        cvv += smoothstep(0.1, 0.0, abs(fract(gph * 7.0) - 0.5)) * 0.14 * (1.0 - cr) + pit * 0.4 + (1.0 - smoothstep(0.0, 0.25, cr)) * 0.12; rg = mix(0.55, 0.38, cr) + chip * 0.25; cc = 0.2 * cr;
        a = mix(a, vec3(0.76, 0.58, 0.34) * (0.85 + 0.2 * w3), smoothstep(-0.25, -0.75, hm) * 0.4);
        emi += (0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + ndv0 * 6.0 + w2 * 3.0)) * pow(1.0 - ndv0, 2.0) * 0.05;
        emi += CY * clamp(uSpill, 0.0, 2.0) * inl * (0.55 + 0.45 * sin(tt * 6.0 - ao * 9.0)); } }
    else if (id == 361) { a = mix(vec3(0.88, 0.66, 0.58), vec3(0.97, 0.83, 0.75), w1) * (0.9 + 0.15 * w2); a = mix(a, vec3(0.6, 0.42, 0.52), smoothstep(0.64, 0.8, w3) * 0.45);
      cvv += clamp(edge, 0.0, 1.0) * 0.32; rg = 0.28; cc = 1.0; thru = vec3(1.0, 0.45, 0.35) * 0.32 + vec3(1.0, 0.42, 0.5) * pow(1.0 - ndv0, 1.6) * 0.45;   // (v433 DB: wet, light through its thin edges)
      float vei = smoothstep(0.06, 0.0, abs(vn(L.xy * 4.0 + L.z * 2.0 + sd) - 0.5));
      if (sk == 2) { float al = clamp(ao, 0.0, 1.0), rng = smoothstep(0.12, 0.0, abs(fract(al * 7.0 - tt * 0.6) - 0.5)) * al; a = mix(a, vec3(0.78, 0.62, 0.66), 0.25); emi += CY * gl * (0.12 + rng * 0.8) * (0.3 + 0.7 * al) + CY * vei * gl * 0.15; }
      else if (sk == 4) { a *= 0.86; cvv += 0.1; }
      else emi += CY * gl * (0.3 * smoothstep(0.2, -0.6, hm) + 0.5 * vei) * (0.7 + 0.3 * sin(tt * 2.0 + w1 * 6.0));
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 7.0 + sd), vn(L.zx * 7.0 + 3.0), vn(L.xy * 7.0 + 7.0)) - 0.5) * 0.18); }
    else if (id == 363) { a = vec3(0.1, 0.095, 0.12) * (0.75 + 0.5 * w1); float ves = smoothstep(0.72, 0.8, w3); cvv += ves * 0.6; rg = 0.55;
      emi += vec3(0.9, 0.95, 1.0) * pow(w3, 24.0) * 0.6 * max(0.0, dot(n, uLK));
      if (sk == 2) { float al = clamp(ao, 0.0, 1.0); a = mix(vec3(0.72, 0.64, 0.5), vec3(0.95, 0.9, 0.78), w2); rg = 0.35; cc = 0.4; cvv = 0.0; emi += CY * gl * (0.35 + 0.65 * (0.5 + 0.5 * sin(tt * 4.0 - al * 12.0))); }
      float ck = clamp(uKind, 0.0, 1.0), crk = smoothstep(0.03 + 0.02 * ck, 0.0, abs(fract(dot(L, vec3(3.0, 4.0, 5.0)) + w2 * 1.6) - 0.5)) * step(0.05, ck) * step(1.0 - ck, w1 + 0.25);
      a = mix(a, vec3(0.02), crk); emi += CY * crk * (0.3 + gl);
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 9.0 + sd), vn(L.zx * 9.0 + 3.0), vn(L.xy * 9.0 + 7.0)) - 0.5) * 0.3); }
    else if (id == 364) { float rp = sin(L.x * 5.0 + L.y * 2.0 + w1 * 3.0); a = (uKind > 1.5 ? vec3(0.36, 0.42, 0.58) : vec3(0.8, 0.6, 0.34)) * (0.86 + 0.2 * w1) * (0.92 + 0.1 * w3); rg = 0.92;   // (uKind 2: the Moonlit Dunes' blue night sand) cvv += 0.12 * smoothstep(0.6, 1.0, rp);
      emi += vec3(1.0, 0.9, 0.7) * pow(w3, 30.0) * 0.5 * max(0.0, dot(n, uLK)); cvv += (1.0 - smoothstep(0.0, 0.32, ao)) * 0.85; }   // (vA.z under 0.3: the shadowed throat of a crater)
    else if (id == 370) { float fz = vn(vec2(L.x * 2.2 + w1 * 1.5, L.z * 5.5 + L.y * 0.8) + sd);
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 6.0 + sd), vn(L.zx * 6.0 + 3.0), vn(L.xy * 6.0 + 7.0)) - 0.5) * 0.36 + vec3(0.0, 0.0, (fz - 0.5) * 0.3));
      a = mix(vec3(0.16, 0.12, 0.2), vec3(0.37, 0.31, 0.41), smoothstep(0.2, 0.8, fz)) * (0.85 + 0.25 * w2); a = mix(a, vec3(0.5, 0.43, 0.47), smoothstep(-0.2, -0.8, hm) * 0.5);
      a *= 1.0 - 0.42 * smoothstep(0.66, 0.74, w3 * 0.6 + w1 * 0.5); cvv += smoothstep(0.45, 0.2, fz) * 0.35; rg = 0.36; cc = 0.6;
      { float bl = smoothstep(0.52, 0.68, vn(L.xy * 1.1 + L.z * 0.7 + sd * 0.3)), scr = smoothstep(0.03, 0.0, abs(vn(L.xy * 0.8 + vec2(L.z * 0.6, 3.0)) - 0.5)) * smoothstep(0.55, 0.72, vn(L.yz * 0.6 + 9.0));   // (v433 DB: dark blotches; old pale scars)
        a = mix(a, vec3(0.07, 0.05, 0.1), bl * 0.55); a = mix(a, vec3(0.62, 0.5, 0.56), scr * 0.7); cvv += scr * 0.15; }
      if (sk == 2) { a *= 0.86; cvv += 0.12 * smoothstep(0.5, 1.0, edge); } else if (sk == 4) a *= 0.78; else cvv += clamp(edge, 0.0, 1.0) * 0.6;   // (v433 DB: the dome's creases, deep and dark)
      float cr = (1.0 - smoothstep(0.0, 0.9 + 0.5 * w1, gz)) * smoothstep(0.3, 0.55, w2 + 0.25 * (1.0 - smoothstep(0.0, 0.5, gz))); a = mix(a, vec3(0.7, 0.53, 0.3) * (0.8 + 0.3 * w3), cr); rg = mix(rg, 0.95, cr); cc *= 1.0 - cr;
      emi += AM * gl * 0.18 * (0.6 + 0.4 * w1); }
    else if (id == 372 && sk > 1) { a = sk == 2 ? vec3(0.86, 0.72, 0.74) * (0.9 + 0.15 * w2) : vec3(0.32, 0.14, 0.22) * (0.8 + 0.3 * w1); rg = sk == 2 ? 0.34 : 0.5; cc = 0.7; cvv += sk == 4 ? 0.35 : 0.0; }   // (v433 DB: 372.2 a sucker's rim, 372.4 its cup)
    else if (id == 372) { float al = clamp(edge, 0.0, 1.0), ar = ao * 6.2832, und = smoothstep(0.15, -0.55, sin(ar));
      a = mix(vec3(0.17, 0.12, 0.22), vec3(0.38, 0.31, 0.42), w1) * (0.85 + 0.25 * w2); a = mix(a, vec3(0.72, 0.6, 0.64), und);
      vec2 q2 = vec2(al * 24.0, (ar - 4.7124) / 0.62); float row = floor(q2.y + 0.5); vec2 f2 = vec2(fract(q2.x + 0.5 * row) - 0.5, q2.y - row);
      float cel = length(f2 * vec2(1.0, 1.25)), sz = 0.38 * (1.0 - 0.45 * al), cup = (1.0 - smoothstep(sz - 0.05, sz, cel)) * step(abs(q2.y), 1.55) * und, pit = 1.0 - smoothstep(sz * 0.32, sz * 0.58, cel);
      a = mix(a, vec3(0.88, 0.76, 0.76), cup * smoothstep(sz * 0.5, sz * 0.8, cel) * 0.8); a = mix(a, vec3(0.24, 0.1, 0.16), pit * cup); cvv += pit * cup * 0.5 + smoothstep(0.1, 0.0, abs(fract(al * 38.0 + w1) - 0.5)) * 0.2 * (1.0 - und);
      a *= 1.0 - 0.35 * smoothstep(0.68, 0.75, w3) * (1.0 - und); rg = 0.38; cc = 0.55;
      float cr = (1.0 - smoothstep(0.0, 0.7 + 0.4 * w1, gz)) * smoothstep(0.35, 0.6, w2 + 0.3 * (1.0 - smoothstep(0.0, 0.4, gz))); a = mix(a, vec3(0.7, 0.53, 0.3) * (0.8 + 0.3 * w3), cr); rg = mix(rg, 0.95, cr); cc *= 1.0 - cr;
      emi += AM * gl * smoothstep(0.55, 1.0, al) * 0.7 * (0.75 + 0.25 * sin(tt * 9.0));
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 8.0 + sd), vn(L.zx * 8.0 + 3.0), vn(L.xy * 8.0 + 7.0)) - 0.5) * 0.22); }
    else if (id == 373) { a = mix(vec3(0.8, 0.72, 0.55), vec3(0.96, 0.92, 0.8), w1) * (0.9 + 0.15 * w2); float pts = smoothstep(0.7, 0.78, w3); cvv += pts * 0.5; a *= 1.0 - 0.3 * pts;
      a = mix(a, vec3(0.5, 0.4, 0.28), (1.0 - smoothstep(0.0, 0.45, clamp(ao, 0.0, 1.0))) * 0.35); rg = 0.45; cc = 0.25; }
    else if (id == 374) { a = vec3(0.035, 0.022, 0.055); rg = 0.12; cc = 1.2; emi += (0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + ndv0 * 7.0 + w1 * 4.0)) * pow(1.0 - ndv0, 2.0) * 0.22; }
    else { float vei = smoothstep(0.07, 0.0, abs(vn(L.xy * 3.5 + L.z * 2.0 + sd) - 0.5)); a = mix(vec3(0.22, 0.14, 0.27), vec3(0.44, 0.3, 0.46), w1) * (0.85 + 0.25 * w2); a = mix(a, vec3(0.5, 0.26, 0.12), vei * 0.6);
      emi += AM * vei * (0.12 + 0.9 * gl) * (0.7 + 0.3 * sin(tt * 4.0 + sd)); rg = 0.35; cc = 0.6; thru = vec3(0.6, 0.25, 0.4) * 0.2;
      float ck = clamp(uKind, 0.0, 1.0), crk = smoothstep(0.03 + 0.02 * ck, 0.0, abs(fract(dot(L, vec3(3.0, 4.0, 5.0)) + w2 * 1.6) - 0.5)) * step(0.05, ck) * step(1.0 - ck, w1 + 0.25); a = mix(a, vec3(0.04, 0.02, 0.03), crk); emi += AM * crk * (0.4 + gl);
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 6.0 + sd), vn(L.zx * 6.0 + 3.0), vn(L.xy * 6.0 + 7.0)) - 0.5) * 0.25); }
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0) * oSH, wrap = max(0.0, (ndl0 + 0.4) / 1.4) * mix(1.0, oSH, 0.7);
    vec3 key = uAmb, sky = uRim * 0.1 + vec3(0.14, 0.12, 0.15), gnd = vec3(0.3, 0.2, 0.1) * dot(uAmb, vec3(0.33));
    vec3 ambC = mix(gnd, sky, 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP);
    vec3 envC = mix(gnd * 0.8, sky * 1.6, smoothstep(-0.35, 0.4, ru)) + key * 0.9 * smoothstep(0.85, 0.97, dot(rr, uLS)) / (1.0 + rg * 5.0);
    vec3 col = a * (mix(ndl, wrap, 0.45) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (0.04 + 0.96 * frs * (1.0 - rg * 0.6));
    if (cc > 0.0) col += cc * (pow(nh, 200.0) * 3.5 * ndl * key + 0.3 * frs * envC) * occ;
    col += thru * (0.5 + 0.5 * max(0.0, -ndl0)) * key;
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.5 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    col += emi * (1.0 - dead * 0.85);
    col += vec3(1.0, 0.92, 0.85) * clamp(uGlow2, 0.0, 1.0) * (0.22 + 0.45 * pow(1.0 - ndv0, 2.0));
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.85, 0.8, 0.75) * 0.7, dead * 0.7); }
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</DB-DUNE-MAT>*/
  /*<SA-SEP-MAT ids 550..569 (v463 SA: 20z1a-threnn-gl.js Threnn the Second Eater, 20z2a-vaul-gl.js Vaul the Mourning Reflection)>*/
  else if (id >= 550 && id <= 569) {   // ---- (v463 SA) Rift 04's first two bosses. Their passes (SEP3) carry the key light's colour in uAmb and the rim's in uRim; 550..559 are lit by the Clockless Halls (a dark hall, the hours' gold bounced from below, gold glints in what they reflect), 560..569 by the Raised Gallery (open sky above, ivory marble below, a white sun). Threnn: 550 blue-black polished stone (mica flecks, veins of gold dust; .2 the dark ribbed flesh between its segments; .4 its legs' jointed stone), 551 a slate plate (engraved with the rings of the hours on its top face, worn bright at its edges (vA.y); .2 a small one, darker), 552 old gold (tarnished in its hollows; .2 polished; uGlow the hours' gold light in it), 553 the enamel dial (its local x-y the face, +y twelve o'clock: crazed enamel, hour bars, minute ticks, a chapter ring; uGlow its violet ring), 554 a blued-steel hand (uGlow: the stopped one burning violet, a white-hot core), 555 the glass (see-through: its own alpha by the fresnel, the halls' glints in it; uKind its cracks 0..1), 556 the sand (its local z the hourglass's axis: kept only up to uKind above the neck and uSpill below it; uWear 1 violet (a borrowed moment) / 0 gold; uGlow its light; .2 not cut). Vaul: 560 polished silver (the diamond: a gold inlay round its face and two bands of the hours' runes lit violet by uGlow, by its own local x-y; .2 plain), 561 gold, 562 the eye (its local +x the gaze: a lilac white, a violet iris of fibres, a slit pupil; uKind 1 a round wide one (bared, dazed)), 563 a silver lid, 564 a spike's steel (flat facets: edges (vA.y) lit by uGlow; .2 violet steel), 565 the hollow's dark nacre (uGlow the eye's light in it), 566 ivory marble (the Loom's plinth), 567 violet cloth woven with silver diamonds (vA.y, vA.z its weave), 568 gold thread (uGlow its light). uKind 9 on 560..565: the echo (a violet glass ghost of it). uGlow2 a blow's flash, uFx dead (ashen), uWear the part's seed
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    bool hall = id < 560;
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, dead = clamp(uFx, 0.0, 1.0), gl = clamp(uGlow, 0.0, 3.0), fa = 1.0;
    vec3 VI = vec3(0.62, 0.4, 1.3), GO = vec3(1.3, 0.92, 0.45);
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 23.0 + L.y * 11.0 + sd);
    vec3 rr0 = 2.0 * dot(n, uV) * n - uV; float ru0 = dot(rr0, uUP);
    vec3 envC = hall ? (ru0 > 0.0 ? mix(vec3(0.2, 0.15, 0.28), vec3(0.035, 0.04, 0.07), smoothstep(0.0, 0.7, ru0)) : mix(vec3(0.2, 0.15, 0.28), vec3(0.22, 0.15, 0.06), smoothstep(0.0, -0.4, ru0))) + GO * 0.7 * pow(vn(rr0.xy * 6.0 + rr0.z * 3.0 + 2.0), 12.0)
                     : (ru0 > 0.0 ? mix(vec3(1.05, 1.0, 0.92), vec3(0.42, 0.6, 0.98), smoothstep(0.0, 0.6, ru0)) : mix(vec3(0.98, 0.94, 0.84), vec3(0.7, 0.64, 0.54), smoothstep(0.0, -0.4, ru0)));
    envC += vec3(1.0, 0.95, 0.85) * (hall ? 0.9 : 1.8) * smoothstep(0.86, 0.97, dot(rr0, uLS));
    // the glass, and the echo of Vaul: see-through, their own alpha
    if (id == 555 || (id >= 560 && id <= 565 && uKind > 8.5)) { float frs = pow(1.0 - ndv0, 2.6); vec3 hq = normalize(uLK + uV); float sp = pow(max(0.0, dot(n, hq)), 120.0) * 2.5;
      vec3 c = envC * (0.12 + 0.88 * frs) + vec3(1.0) * sp; float al = 0.08 + 0.62 * frs;
      if (id == 555) { float ck = clamp(uKind, 0.0, 1.0), crk = smoothstep(0.035, 0.0, abs(vn(L.xz * 2.4 + L.y * 1.7 + 5.0) - 0.5)) * step(1.0 - ck * 1.1, vn(L.xy * 1.3 + L.z * 0.6 + 2.0)) * step(0.04, ck);
        c += vec3(1.0, 0.97, 0.9) * crk * 0.9 + GO * 0.25 * pow(1.0 - ndv0, 4.0); al += crk * 0.55; }
      else { c = c * vec3(0.75, 0.6, 1.0) + VI * (0.18 + 0.7 * frs) * (0.8 + 0.2 * sin(tt * 3.0 + L.y * 4.0)); al = 0.18 + 0.5 * frs; }
      al = clamp(al, 0.0, 1.0) * (1.0 - dead); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, al * uAlpha); return; }
    if (id == 556 && sk == 0) { float zz = L.z; if (zz > 0.0 ? zz > uKind : zz > uSpill) discard; }
    vec3 a = vec3(0.1), emi = vec3(0.0), F0m = vec3(0.04); float rg = 0.6, cvv = 0.0, cc = 0.0, occ = 1.0, met = 0.0;
    if (id == 550) {
      if (sk == 2) { a = vec3(0.035, 0.04, 0.065) * (0.8 + 0.4 * w1); float rib = 0.5 + 0.5 * cos(L.x * 37.7); cvv += smoothstep(0.55, 1.0, rib) * 0.45; a *= 0.8 + 0.35 * (1.0 - rib); rg = 0.48; cc = 0.35; }
      else if (sk == 4) { a = vec3(0.15, 0.18, 0.26) * (0.8 + 0.35 * w1); float jb = smoothstep(0.86, 1.0, abs(fract(L.x * 2.0) - 0.5) * 2.0); a *= 1.0 - 0.35 * jb; cvv += jb * 0.3; rg = 0.38; cc = 0.45; }
      else { a = vec3(0.1, 0.12, 0.17) * (0.72 + 0.55 * w1); float vein= smoothstep(0.03, 0.0, abs(vn(L.xy * 2.3 + L.z * 1.4 + sd) - 0.5)) * smoothstep(0.35, 0.6, w2);
        a = mix(a, vec3(0.55, 0.42, 0.2), vein * 0.55); emi += GO * vein * (0.04 + 0.12 * gl); float mica = pow(vn(L.xy * 61.0 + L.z * 37.0 + sd), 18.0); emi += vec3(0.85, 0.85, 1.0) * mica * 0.5 * max(0.0, dot(n, uLK));
        rg = 0.3 + 0.12 * w3; cc = 0.6; }
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 11.0 + sd), vn(L.zx * 11.0 + 3.0), vn(L.xy * 11.0 + 7.0)) - 0.5) * 0.12); }
    else if (id == 551) { a = (sk == 2 ? vec3(0.22, 0.26, 0.33) : vec3(0.42, 0.48, 0.58)) * (0.82 + 0.3 * w1); float topF = smoothstep(0.4, 0.8, NL.z), ringsE = abs(fract(length(L.xy * vec2(1.0, 1.7)) * 6.5 + 0.2 * w1) - 0.5), grv = smoothstep(0.07, 0.02, ringsE) * topF;
      a *= 1.0 - 0.45 * grv; cvv += grv * 0.5; a = mix(a, a * 1.7 + vec3(0.04, 0.05, 0.06), clamp(edge, 0.0, 1.0) * 0.55);
      float pit = smoothstep(0.8, 0.95, w3); a *= 1.0 - 0.3 * pit; rg = 0.4 + 0.15 * w2; cc = 0.3;
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 14.0 + sd), vn(L.zx * 14.0 + 3.0), vn(L.xy * 14.0 + 7.0)) - 0.5) * 0.14); }
    else if (id == 552 || id == 561 || id == 568) { met = 1.0; F0m = vec3(1.0, 0.76, 0.38) * (0.78 + 0.28 * w2); rg = (sk == 2 ? 0.16 : 0.28) + 0.16 * w1; float tn = smoothstep(0.55, 0.85, w3) * (sk == 2 ? 0.3 : 0.7); F0m *= 1.0 - 0.5 * tn; rg += tn * 0.25;
      emi += GO * gl * (id == 568 ? 0.6 : 0.3); }
    else if (id == 553) { float R0 = 0.86, rr = length(L.xy) / R0, ang = atan(L.x, L.y), h12 = fract(ang / 6.28318 * 12.0 + 0.5) - 0.5, h60 = fract(ang / 6.28318 * 60.0 + 0.5) - 0.5, kq = floor(ang / 6.28318 * 12.0 + 0.5 + 12.0);
      float big = step(mod(kq, 3.0), 0.5), hb = (1.0 - smoothstep(0.04 + 0.03 * big, 0.06 + 0.035 * big, abs(h12) * 6.28318 / 12.0 * rr * 6.0)) * step(0.6 - 0.07 * big, rr) * step(rr, 0.82);
      float mt = (1.0 - smoothstep(0.012, 0.022, abs(h60) * 6.28318 / 60.0 * rr * 6.0)) * step(0.77, rr) * step(rr, 0.85), ring = exp(-pow((rr - 0.87) / 0.008, 2.0)) + 0.6 * exp(-pow((rr - 0.74) / 0.006, 2.0));
      float crz = smoothstep(0.025, 0.0, abs(vn(L.xy * 10.0 + sd) - 0.5)) * 0.6 + smoothstep(0.02, 0.0, abs(vn(L.xy * 23.0 + 4.0) - 0.5)) * 0.4;
      a = vec3(0.86, 0.87, 0.9) * (0.9 + 0.1 * w1) * (1.0 - 0.18 * crz); a = mix(a, mix(vec3(0.12, 0.13, 0.18), vec3(0.6, 0.45, 0.2), big), max(hb, mt * 0.8)); a = mix(a, vec3(0.5, 0.4, 0.2), ring * 0.7);
      a = mix(a, vec3(0.78, 0.74, 0.62), smoothstep(0.55, 1.0, rr) * 0.25 * w2); rg = 0.24; cc = 0.7; cvv += crz * 0.08;
      emi += VI * gl * (0.08 + 0.7 * smoothstep(0.8, 1.0, rr) * (0.7 + 0.3 * sin(tt * 10.0))); }
    else if (id == 554) { met = 1.0; F0m = vec3(0.22, 0.26, 0.42) * (0.8 + 0.3 * w2); rg = 0.22; float core = exp(-pow(L.y / 0.018, 2.0)) * step(0.0, L.x);
      emi += VI * gl * (0.35 + 0.25 * sin(tt * 10.0)) + vec3(1.2, 1.1, 1.4) * core * gl * 0.7; }
    else if (id == 556) { float vio = clamp(uWear, 0.0, 1.0), gr = pow(vn(L.xy * 70.0 + L.z * 55.0), 14.0);
      a = mix(vec3(0.8, 0.56, 0.22), vec3(0.42, 0.3, 0.86), vio) * (0.85 + 0.25 * w2); rg = 0.85; emi += mix(GO, VI, vio) * gl * 0.35 + vec3(1.0, 0.92, 0.7) * gr * 0.6; }
    else if (id == 560 || id == 563) { met = 1.0; F0m = vec3(0.9, 0.91, 0.96) * (0.86 + 0.14 * w2) * (id == 563 ? 0.75 : 1.0); rg = 0.08 + 0.08 * w1;
      if (id == 560 && sk == 0) { float dd = abs(L.x) / 0.9 + abs(L.y) / 1.18, face = smoothstep(0.5, 0.8, abs(NL.z)), inl = exp(-pow((dd - 0.8) / 0.022, 2.0)) * face;
        float s24 = atan(L.y, L.x) / 6.28318 * 28.0, cel = fract(s24), cid = floor(s24), bnd = max(step(abs(dd - 0.7), 0.035), step(abs(dd - 0.9), 0.035)) * face;
        float gly = step(0.35, fract(sin(cid * 12.9898 + floor(dd * 30.0) * 78.233) * 43758.5)) * smoothstep(0.12, 0.05, abs(cel - 0.5) - 0.25) * bnd;
        F0m = mix(F0m, vec3(1.0, 0.78, 0.4), inl); rg += inl * 0.1; emi += VI * gly * (0.15 + 0.9 * gl) + GO * inl * gl * 0.1; F0m *= 1.0 - 0.35 * gly; }
      F0m = mix(F0m, F0m * 1.12 + 0.04, clamp(edge, 0.0, 1.0) * 0.4); }
    else if (id == 562) { vec3 p = normalize(L); float ir = length(p.yz), front = step(0.0, p.x), iris = (1.0 - smoothstep(0.7, 0.76, ir)) * front, fib = vn(vec2(atan(p.z, p.y) * 9.0 + sd, ir * 7.0));
      float pup = uKind > 0.5 ? (1.0 - smoothstep(0.34, 0.4, ir)) * front : (1.0 - smoothstep(0.85, 1.0, length(vec2(p.y / 0.12, p.z / 0.58)))) * front;
      vec3 irc = mix(vec3(0.3, 0.12, 0.7), vec3(0.88, 0.72, 1.25), clamp(ir / 0.72 + (fib - 0.5) * 0.5, 0.0, 1.0)); irc *= 1.0 - 0.55 * exp(-pow((ir - 0.71) / 0.03, 2.0));
      a = mix(vec3(0.78, 0.73, 0.88) * (0.9 + 0.1 * w1), irc, iris); a = mix(a, vec3(0.03, 0.01, 0.06), pup); rg = 0.12; cc = 1.0; emi += VI * iris * (1.0 - pup) * (0.25 + 0.7 * gl); }
    else if (id == 564) { met = 1.0; F0m = (sk == 2 ? vec3(0.62, 0.5, 0.96) : vec3(0.88, 0.9, 0.96)) * (0.85 + 0.2 * w2); rg = 0.1 + 0.06 * w1; float eg = smoothstep(0.82, 1.0, edge);
      emi += (sk == 2 ? VI : vec3(1.05, 1.0, 1.3)) * eg * (0.12 + 0.95 * gl); F0m *= 1.0 - 0.25 * smoothstep(0.75, 0.9, w3); }
    else if (id == 565) { a = vec3(0.05, 0.035, 0.09) * (0.8 + 0.4 * w1); rg = 0.3; cc = 0.7; emi += (0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + ndv0 * 6.0 + w1 * 3.0)) * 0.05 + VI * gl * 0.35 * (0.6 + 0.4 * w2); }
    else if (id == 566) { float vein = smoothstep(0.04, 0.0, abs(vn(L.xy * 1.8 + L.z * 2.3 + sd) - 0.5)); a = vec3(0.9, 0.87, 0.8) * (0.9 + 0.1 * w1) * (1.0 - 0.3 * vein); rg = 0.32; cc = 0.45; }
    else if (id == 567) { float u2 = edge * 14.0, v2 = ao * 9.0, wv = 0.5 + 0.5 * sin(u2 * 18.0) * sin(v2 * 18.0), dm = abs(fract(u2) - 0.5) + abs(fract(v2) - 0.5), dia = smoothstep(0.32, 0.27, dm) - smoothstep(0.22, 0.17, dm);
      a = vec3(0.24, 0.16, 0.44) * (0.85 + 0.2 * wv); a = mix(a, vec3(0.8, 0.82, 0.9), dia * 0.8); rg = 0.85; emi += VI * gl * 0.15; }
    /* (v463 SA, Vaul's shading pass) 560 its bars as faceted mirror glass: a fine hammered facet field in the normal, glints that
       spark as it turns, a violet depth seen through the face (inclusions drifting behind the silvering), prismatic fire along the
       bevels (vA.y); the inlay widened into a gilded band of engraved filigree scrolls, rubbed back to silver at its edges by wear.
       564 the spikes: 564.2 violet crystal with thickness (light through it, internal facet planes, a bright refracted core along its
       length, its edges lit), 564 polished steel brushed along its length, nicked; 562 the eye wet (a sharp window highlight, a caustic
       in the iris); 565 the nacre's iridescence deeper */
    float vGl = 0.0, vIn = 0.0; vec3 vRef = vec3(0.0);
    if (id == 560 && uKind < 8.5) { if (uLow < 0.5) { vec2 fc = floor(L.xy * 9.0 + 0.5 * w2); vec3 fn = vec3(fract(sin(dot(fc, vec2(12.9, 78.2))) * 43758.5) - 0.5, fract(sin(dot(fc, vec2(39.3, 11.7))) * 24634.6) - 0.5, 0.0); n = normalize(n + (uM0 * fn.x + uM1 * fn.y) * 0.16); }
      F0m *= 0.74;   // (a mirror backed with violet glass: not the whole sky back, so its depth and its facets read)
      float ndvF = max(0.0, dot(n, uV)); vGl = pow(vn(L.xy * 38.0 + vec2(ndvF * 9.0, tt * 0.15) + sd), 22.0) * 3.0;
      vec3 rf = refract(-uV, n, 0.66); vec2 pp = L.xy + rf.xy * 0.35; float inc = pow(vn(pp * 7.0 + sd), 6.0) + 0.5 * pow(vn(pp * 17.0 + 3.0), 10.0); vIn = 0.12 + 0.6 * inc;
      vRef = (0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + ndvF * 9.0 + L.x * 3.0)) * smoothstep(0.55, 1.0, edge) * 0.55;
      if (sk == 0) { float dd = abs(L.x) / 0.9 + abs(L.y) / 1.18, face = smoothstep(0.5, 0.8, abs(NL.z)), band = smoothstep(0.735, 0.75, dd) * (1.0 - smoothstep(0.85, 0.865, dd)) * face;
        float sc1 = abs(sin(L.x * 22.0 + 3.0 * sin(L.y * 15.0 + sd)) * cos(L.y * 19.0 - 2.0 * sin(L.x * 11.0))), fil = smoothstep(0.16, 0.05, sc1) * band, rub = smoothstep(0.62, 0.85, w2 + 0.3 * smoothstep(0.82, 0.865, dd));
        F0m = mix(F0m, mix(vec3(1.0, 0.77, 0.38), vec3(0.88, 0.88, 0.9), rub * 0.6) * (1.0 - 0.45 * fil), band); rg = mix(rg, 0.22 + 0.12 * w3, band); vIn *= 1.0 - band; vGl *= 1.0 - band * 0.6; cvv += fil * 0.35; }
      else vIn *= 0.6; }
    if (id == 564 && uKind < 8.5) { if (sk == 2) { met = 0.0; float ndvF = max(0.0, dot(n, uV)), pl = smoothstep(0.035, 0.0, abs(fract(dot(L, vec3(3.1, 5.3, 2.2)) + w1 * 0.4) - 0.5) - 0.44) + smoothstep(0.03, 0.0, abs(fract(dot(L, vec3(-4.2, 2.1, 6.3)) + 0.3) - 0.5) - 0.45);
        float core = exp(-pow(length(L.yz) / 0.05, 2.0)) * smoothstep(-0.3, 0.6, L.x); a = vec3(0.16, 0.1, 0.34) * (0.8 + 0.4 * w1); rg = 0.06; cc = 1.0;
        emi += VI * (0.18 + 0.35 * pl + 0.9 * core * (0.5 + 0.5 * gl)) * (0.75 + 0.25 * sin(tt * 2.0 + L.x * 6.0)) + vec3(1.0, 0.92, 1.2) * pow(1.0 - ndvF, 3.0) * 0.35 + vec3(1.2, 1.1, 1.4) * smoothstep(0.82, 1.0, edge) * (0.35 + 0.8 * gl); }
      else { F0m *= 0.88 + 0.16 * vn(vec2(L.x * 3.0 + sd, (L.y + L.z) * 120.0)); rg = 0.08 + 0.1 * vn(vec2(L.x * 2.0, (L.y - L.z) * 60.0)); float nick = smoothstep(0.86, 0.95, vn(L.xy * 31.0 + L.z * 17.0 + sd)); F0m *= 1.0 - 0.4 * nick; } }
    if (id == 562 && uKind < 8.5) { vec3 hq2 = normalize(uLK + uV); emi += vec3(1.0) * pow(max(0.0, dot(n, hq2)), 400.0) * 3.0; vec3 p2 = normalize(L); float irc2 = length(p2.yz); emi += VI * smoothstep(0.75, 0.2, irc2) * step(0.0, p2.x) * pow(vn(p2.yz * 14.0 + tt * 0.4), 5.0) * 0.6; }
    if (id == 565) emi += (0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + ndv0 * 9.0 + w2 * 5.0)) * 0.06;
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0) * oSH, wrap = max(0.0, (ndl0 + 0.4) / 1.4) * mix(1.0, oSH, 0.7);
    vec3 key = uAmb, ambC = (hall ? mix(vec3(0.09, 0.085, 0.13), vec3(0.17, 0.19, 0.28), 0.5 + 0.5 * hm) + vec3(0.32, 0.2, 0.07) * max(0.0, -hm) : mix(vec3(0.5, 0.46, 0.4), vec3(0.5, 0.58, 0.76), 0.5 + 0.5 * hm)) * (0.55 + 0.45 * occ);
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 col;
    if (met > 0.5) { vec3 Fr = F0m + (1.0 - F0m) * frs; col = Fr * ((envC + (hall ? vec3(0.08, 0.07, 0.1) : vec3(0.3, 0.28, 0.26))) * 1.25 * occ + spec * key * 1.4) + F0m * 0.3 * (wrap * key + ambC); }
    else { col = a * (mix(ndl, wrap, 0.45) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (0.04 + 0.96 * frs * (1.0 - rg * 0.6));
      if (cc > 0.0) col += cc * (pow(nh, 200.0) * 3.5 * ndl + 0.3 * frs * envC) * occ; }
    col += (vec3(1.0, 0.97, 1.0) * vGl * (0.3 + ndl) + VI * vIn * 0.8 * (1.0 - frs) + vRef) * occ;   // (v463 SA: Vaul's glass: glints, the depth inside it, the bevels' fire)
    col += pow(1.0 - ndv0, hall ? 2.4 : 1.8) * max(0.0, dot(n, uLR) + 0.35) * uRim * (hall ? 0.45 : 0.9) * occ;   // (v463 SA: the gallery's rim stronger, violet)
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.78, 0.78, 0.84) * 0.7, dead * 0.8); }
    col += emi * (1.0 - dead * 0.92) + vec3(1.0, 0.95, 0.9) * clamp(uGlow2, 0.0, 1.0) * (0.22 + 0.45 * pow(1.0 - ndv0, 2.0));   // (a blow's flash)
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha * fa, uAlpha * fa); return; }
  /*</SA-SEP-MAT>*/
  /*<SK-KHYROS-MAT ids 570..579 (v523: 20z3a-khyros-gl.js, Khyros rebuilt as an armoured wolf)>*/
  else if (id >= 570 && id <= 579) {   // ---- (v523) Rift 04's last boss, an armoured wolf (KHY_GL's pass: its warm key in uAmb, the cool rim in uRim), and its arena's still pieces (lit by the void). 570 fur (vA.y round 0..1 from the ridge, vA.z along: the body / 15; 570.1 the head 0..1; 570.3 a limb; 570.4 the inner ear), 571 an ember vent (vA.z its index + along it, vA.y across: a wave from shoulder to waist by uTime, uGlow, white-hot by uKind), 572 ember light (the eyes, the swords' stones), 573 the mouth (573.1 the tongue, 573.2 the wet black nose; lit from within by uGlow as it gapes), 574 ivory teeth (574.2 dark claws), 575 a greatsword's blade (vA.y 0 its spine .. 1 its edge, vA.z hilt to tip: dark steel, its edges and fuller molten red by uGlow; 575.2 gold, 575.4 the grip), 576 the mane's locks (vA.z root to tip; 576.2 the tail), 577 gold (the loom; 577.2 a thread), 578 violet stone (578.2 silver inlay), 579 black lacquered armour (vA.y 0 its middle .. 1 its rim: gold rims, engraving, ember in its inset groove; 579.2 the helm and cops; 579.4 a banded greave, vA.z along the leg). uGlow2 a blow's flash, uFx dead
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 2.5), dead = clamp(uFx, 0.0, 1.0), kk = clamp(uKind, 0.0, 1.0);
    vec3 EM = vec3(1.0, 0.34, 0.1), EH = vec3(1.0, 0.66, 0.36), EW = vec3(1.0, 0.92, 0.8), GO = vec3(1.0, 0.78, 0.42);
    if (id == 571) { float si = floor(ao + 0.001), al = fract(ao), ac = abs(clamp(edge, 0.0, 1.0) - 0.5) * 2.0, core = exp(-ac * ac * 5.0), hot = exp(-ac * ac * 30.0), ends = smoothstep(0.0, 0.2, al) * smoothstep(1.0, 0.8, al);
      float pul = 0.35 + 0.65 * max(0.0, sin(tt * 3.4 - si * 0.75)) * (0.6 + 0.4 * min(gl, 1.0)) + kk * 0.6;
      vec3 lc = mix(EM * 1.3, EW, clamp(kk * 0.8 + hot * 0.45, 0.0, 1.0)), c = vec3(0.02, 0.008, 0.004) * (1.0 - core) + lc * core * ends * (0.6 + 1.6 * pul) + EM * (1.0 - core) * ends * pul * 0.6;
      c += vec3(1.0, 0.95, 0.9) * clamp(uGlow2, 0.0, 1.0) * 0.3; c = mix(c, vec3(0.05, 0.045, 0.04), dead * 0.85);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 572) { float core = pow(ndv0, 1.5), fl = 0.85 + 0.15 * sin(tt * 9.0 + sd); vec3 c = mix(EM * 1.4, EW * 1.5, core * 0.7) * (0.7 + 0.5 * core) * fl * (1.0 + 0.5 * min(gl, 1.0) + 0.6 * kk);
      c += vec3(1.0) * clamp(uGlow2, 0.0, 1.0) * 0.25; c = mix(c, vec3(0.06, 0.05, 0.05), dead * 0.9);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.04), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.55, cvv = 0.0, cc = 0.0, occ = 1.0, mtl = 0.0, fuzz = 0.0;
    bool wolf = id != 577 && id != 578;
    if (id == 570) {
      if (sk == 4) { a = vec3(0.17, 0.095, 0.09); rg = 0.7; cvv += 0.35; fuzz = 0.2; }
      else { float v = fract(edge + 1.0), al = sk == 1 ? ao : (sk == 3 ? ao * 3.0 : ao * 15.0), belly = 0.0;
        if (sk == 0) belly = smoothstep(0.28, 0.42, v) * smoothstep(0.72, 0.58, v);
        vec2 fc = sk == 1 ? vec2(v * 70.0, al * 9.0) : vec2(v * 90.0, al * 2.6);
        float s1 = vn(fc + sd), s2 = vn(fc * vec2(2.3, 1.7) + 5.3), s3 = vn(fc * vec2(0.35, 0.5) + 11.0), str = s1 * 0.6 + s2 * 0.4;
        vec3 dk = vec3(0.075, 0.068, 0.066), mdc = vec3(0.2, 0.185, 0.175), ltc = vec3(0.56, 0.54, 0.52);
        a = mix(dk, mdc, clamp(smoothstep(0.25, 0.85, str) * 0.8 + s3 * 0.3, 0.0, 1.0));
        if (sk == 1) { float lw = smoothstep(0.1, 0.28, v) * smoothstep(0.9, 0.72, v), nose = smoothstep(0.86, 1.0, al); a = mix(a, ltc * (0.75 + 0.35 * str), lw * 0.75 * (1.0 - nose * 0.8)); a = mix(a, dk * 0.7, nose * 0.5); }
        if (sk == 3) a *= 0.85;
        a = mix(a, mdc * 1.5 + vec3(0.03), belly * 0.55);
        vec3 lat = normalize(cross(n, uUP) + vec3(1e-4, 0.0, 0.0));
        n = normalize(n + lat * (s1 - 0.5) * 0.45 + uUP * (s2 - 0.5) * 0.15);
        cvv += (1.0 - str) * 0.35; rg = 0.78; fuzz = 0.55; } }
    else if (id == 576) { float v = fract(edge + 1.0), al = clamp(ao, 0.0, 1.0);
      vec2 fc = sk == 2 ? vec2(v * 40.0, al * 30.0) : vec2(v * 9.0 + sd * 3.1, al * 3.0);
      float s1 = vn(fc + sd * 1.7), s2 = vn(fc * vec2(2.7, 1.9) + 3.3), str = s1 * 0.6 + s2 * 0.4;
      if (sk == 2) { a = mix(vec3(0.07, 0.065, 0.062), vec3(0.26, 0.245, 0.235), smoothstep(0.3, 0.9, str)); a = mix(a, vec3(0.62, 0.6, 0.58) * (0.8 + 0.3 * str), smoothstep(0.7, 0.95, al) * 0.75); }
      else { a = mix(vec3(0.3, 0.29, 0.285), vec3(0.86, 0.85, 0.83), smoothstep(0.05, 0.45, al)) * (0.78 + 0.32 * str); a = mix(a, vec3(0.95, 0.94, 0.92), smoothstep(0.6, 1.0, s2) * 0.3); }
      vec3 lat = normalize(cross(n, uUP) + vec3(1e-4, 0.0, 0.0)); n = normalize(n + lat * (s1 - 0.5) * 0.5);
      cvv += (1.0 - str) * 0.3; rg = 0.7; fuzz = 0.7; }
    else if (id == 579) { float rimT = 0.0, ins = 0.0, eng = 0.0;
      if (sk == 4) { float bnd = fract(ao * 16.0); rimT = smoothstep(0.84, 0.9, bnd) * smoothstep(1.0, 0.95, bnd); cvv += smoothstep(0.08, 0.0, bnd) * 0.6; }
      else { rimT = smoothstep(0.84, 0.9, edge); ins = smoothstep(0.62, 0.66, edge) * smoothstep(0.74, 0.7, edge);
        float wv = abs(sin(ao * 18.0 + sin(edge * 9.0 + ao * 4.0) * 1.5)); eng = smoothstep(0.12, 0.03, wv) * (1.0 - smoothstep(0.52, 0.58, edge)) * 0.8; }
      a = vec3(0.045, 0.043, 0.05); mtl = 0.35; rg = 0.22; cc = 0.7;
      a = mix(a, GO * 0.55, eng * (1.0 - rimT)); mtl = mix(mtl, 0.9, eng * (1.0 - rimT));
      a = mix(a, GO * 0.85, rimT); rg = mix(rg, 0.22, rimT); mtl = mix(mtl, 1.0, rimT); cc *= 1.0 - rimT * 0.5;
      cvv += ins * 0.6;
      emi += EM * ins * (0.06 + 0.35 * gl) + EM * eng * (1.0 - rimT) * 0.05 * gl + EW * kk * rimT * 0.15; }
    else if (id == 573) { if (sk == 2) { a = vec3(0.02, 0.018, 0.02); rg = 0.16; cc = 1.0; cvv += 0.1; }
      else { a = sk == 1 ? vec3(0.34, 0.08, 0.08) : vec3(0.18, 0.04, 0.045); rg = 0.35; cc = 0.5; cvv += 0.3; emi += EM * 0.55 * smoothstep(0.3, 1.0, gl) * (0.8 + 0.2 * sin(tt * 7.0)); } }
    else if (id == 574) { if (sk == 2) { a = vec3(0.06, 0.05, 0.045); rg = 0.3; cc = 0.7; }
      else { a = vec3(0.86, 0.82, 0.72) * (0.85 + 0.2 * vn(L.xz * 30.0 + sd)); rg = 0.3; cc = 0.6; } }
    else if (id == 575) {
      if (sk == 2) { a = GO * (0.62 + 0.3 * vn(L.xy * 14.0 + sd)); rg = 0.24; cc = 0.6; mtl = 1.0; emi += EM * gl * 0.03; }
      else if (sk == 4) { a = vec3(0.06, 0.04, 0.035) * (0.7 + 0.5 * smoothstep(0.3, 0.7, fract(L.x * 55.0))); rg = 0.6; }
      else { float ed = smoothstep(0.82, 0.98, edge), ful = smoothstep(0.22, 0.05, edge), hot = 0.6 + 0.4 * sin(tt * 2.2 + ao * 9.0 - sd);
        a = vec3(0.07, 0.068, 0.075) * (0.85 + 0.25 * vn(vec2(ao * 40.0, edge * 6.0) + sd)); mtl = 0.9; rg = 0.2; cc = 0.4;
        a = mix(a, vec3(0.35, 0.33, 0.34), ed * 0.5);
        emi += EM * ed * (0.35 + 0.9 * gl) * hot + mix(EM, EH, 0.4) * ful * (0.3 + 1.1 * gl) * hot * smoothstep(0.02, 0.12, ao) * smoothstep(0.98, 0.85, ao) + EW * ful * kk * 0.2; } }
    else if (id == 577) { if (sk == 2) { a = GO * 0.45; rg = 0.3; emi += GO * (0.12 + 1.2 * gl) * (0.75 + 0.25 * sin(tt * 6.0 + L.x * 9.0)); }
      else { a = GO * (0.6 + 0.3 * vn(L.xz * 14.0 + sd)); rg = 0.22; cc = 0.7; mtl = 1.0; emi += GO * gl * 0.05; } }
    else { if (sk == 2) { a = vec3(0.8, 0.84, 0.92); rg = 0.18; cc = 0.8; mtl = 1.0; emi += vec3(0.9, 0.85, 1.0) * gl * 0.12; }
      else { float g = vn(L.xy * 7.0 + sd), vv = smoothstep(0.03, 0.0, abs(vn(L.xy * 2.5 + 4.0) - 0.5)); a = mix(vec3(0.15, 0.12, 0.25), vec3(0.24, 0.2, 0.37), g) * (1.0 - 0.3 * vv); rg = 0.62; cc = 0.15; emi += GO * gl * 0.035; } }
    if (uLow < 0.5 && (id == 577 || id == 578)) n = normalize(n + (vec3(vn(L.yz * 9.0 + sd), vn(L.zx * 9.0 + 3.0), vn(L.xy * 9.0 + 7.0)) - 0.5) * 0.12);
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0) * oSH, wrap = max(0.0, (ndl0 + 0.4) / 1.4) * mix(1.0, oSH, 0.7);
    vec3 key = uAmb, sky = uRim * 0.08 + (wolf ? vec3(0.1, 0.1, 0.12) : vec3(0.1, 0.09, 0.14)), gnd = wolf ? vec3(0.12, 0.09, 0.13) * 0.7 : vec3(0.16, 0.1, 0.3) * 0.7;
    vec3 ambC = mix(gnd, sky, 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP), sp2 = pow(max(0.0, dot(n, normalize(uLS + uV))), pw * 0.7) * 0.4;
    vec3 envC = mix(gnd * 0.9, sky * 1.8 + vec3(0.06, 0.05, 0.08), smoothstep(-0.35, 0.4, ru)) + key * 0.9 * smoothstep(0.85, 0.97, dot(rr, uLS)) / (1.0 + rg * 5.0) + vec3(0.5, 0.48, 0.6) * smoothstep(0.12, 0.3, ru) * (1.0 - smoothstep(0.5, 0.8, ru)) * 0.22 / (1.0 + rg * 4.0), tint = mix(vec3(1.0), a * 1.4, mtl);
    vec3 col = a * (mix(ndl, wrap, 0.4 + fuzz * 0.3) * key + ambC) * (1.0 - mtl * 0.6) + (envC * (0.62 / (1.0 + rg * 2.5)) * occ + (spec + sp2) * key * 0.9) * tint * mix(0.1 + 0.9 * frs * (1.0 - rg * 0.6), 1.0, mtl * 0.85);
    col += thru * (0.5 + 0.5 * max(0.0, -ndl0)) * key;
    if (cc > 0.0) col += cc * (pow(nh, 70.0) * 1.5 * ndl * key + 0.28 * frs * envC) * occ;
    if (fuzz > 0.0) col += fuzz * pow(1.0 - ndv0, 2.0) * (0.45 * wrap * key + 0.6 * uRim * max(0.0, dot(n, uLR) + 0.5)) * (a + vec3(0.06)) * occ;   // (the fur's soft sheen at its edges)
    col += pow(1.0 - ndv0, 2.2) * max(0.0, dot(n, uLR) + 0.35) * uRim * (wolf ? 0.55 : 0.8) * occ;
    col += vec3(0.3, 0.18, 0.55) * max(0.0, -hm) * (wolf ? 0.07 : 0.12) * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    col += emi * (1.0 - dead * 0.85);
    col += vec3(1.0, 0.94, 0.9) * clamp(uGlow2, 0.0, 1.0) * (0.22 + 0.45 * pow(1.0 - ndv0, 2.0));
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.8, 0.78, 0.85) * 0.7, dead * 0.7); }
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</SK-KHYROS-MAT>*/
  /*<LB-LIB-MAT ids 940..979 (v474 LB: 20zea-syllax-gl.js, 20zfa-vellum-gl.js, 20zga-nhalex-gl.js, the Library of Unwritten Lives' bosses). Lit by LIB3's passes (YUG3.pass) in their arenas' light: the key's colour in uAmb, the rim's in uRim; 940..949 the Reading Circle (warm lamplight, the ink void's violet behind, the parchment floor's bounce), 950..959 the Spilled-Ink Chamber (candle-gold key, burgundy dusk, the boards' warm bounce), 960..979 the Final Archive (pale gilt key, violet void, the bright parchment's bounce). Every pattern from the surface's own coordinates (vA, or the local position of a still mesh: vL, its normal vNL), never the moving position; separate "if (id == N)" blocks (SwiftShader mis-shades deep else-if chains).
     SYLLAX 940 leather (vA.y s along the book 0..1, vA.z t across 0..1; the face from the local normal: top the tooled cover (a gilt fillet frame, a dotted band, the lozenge and its stud, corner studs; .2 the head's lid: the eye sigil), underneath the marbled endpaper, the sides plain; morocco grain, scuffed edges, varnish; uKind 1 the copy: washed violet), 941 the page block (sides: the stacked page edges, gilt at the boards; faces: a written page; .2 a page tooth), 942 the leather cord (vA.y round, vA.z along: a thong wound round), 943 gilt brass, 944 the gold eye (copies, its own direction in vA: a slit pupil; uKind 1 violet), 945 the ribbon (vA.y across, vA.z along: crimson satin, gold edge stripes), 947 light (uKind 0 gold, 1 violet).
     VELLUM 950 the mantle's enamel (vA.y its radius 0 middle .. 1 rim, local xy the body's u v: black lacquer, the inlaid gold trim, the shoulders' scrollwork, the slit and the breather ring; uSpill the slit cracked open on its gold-white heart; .4 the head's cap), 951 the cream underside (.2 the chin), 952 the fin (vA.y out 0..1, vA.z along: burgundy membrane, rays, light through it, an iridescent edge), 953 tentacle and arm skin (vA.y round, vA.z along: mottled burgundy, chromatophores; .4 a sucker's cup), 954 a gold eye (copies: a W-shaped pupil), 955 gold, 957 ink (a drip).
     NHALEX 960 a brain lobe (vA.y how deep in a fold, vA.z a burgundy groove: ivory, wet, light under the skin; .4 the parted lobe's cut face; uSpill the last page's rose boil, uFx its fall), 961 the golden core, 962 an eye (copies: 0 round, 1 slit, 2 round small), 963 an eyelid (ivory), 964 ink (the plume and the tendrils: vA.y round, vA.z along; glossy black, violet streaks running down, uSpill boiling rose; .4 the pool at its foot), 965 a gold nib and its rings, 966 a page of the ring (vA.y across, vA.z down its height: parchment, a gilt frame line, script, the great symbol uKind 0..3, the folded corner; uSpill the unwritten's violet), 967 the ring's gilt band, 968 the model of Gaia (local: its own sphere; uSpill the points lit 0..7).
     uGlow2 a blow's flash, uFx the death's fade, uWear the part's seed>*/
  else if (id >= 940 && id <= 979) {
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), tt = uTime, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0), fl2 = clamp(uGlow2, 0.0, 1.0), sd = uWear * 17.0, hm = dot(n, uUP), cpy = step(0.5, uKind);
    float inst = floor((ao + 0.01) * 0.25), loc = ao - inst * 4.0;
    vec3 GO = vec3(0.92, 0.66, 0.26), GH = vec3(1.0, 0.88, 0.58), VI = vec3(0.6, 0.38, 1.0), VH = vec3(0.88, 0.78, 1.05), RO = vec3(1.0, 0.36, 0.5), PA = vec3(0.93, 0.84, 0.64);
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.5, cc = 0.0, cvv = 0.0, occ = 1.0, spk = 0.0, met = 0.0, ssk = 0.0, shb = 0.0; vec2 tex = L.xy * 6.0;
    vec3 TX = normalize(uM0), TY = normalize(uM1), TZ = normalize(uM2);
    // ---- the eyes and the lights: their own colour, a wet glint
    if (id == 944 || id == 954 || id == 962) { float bk = step(1.5, edge), ly = (edge - bk * 2.0) * 2.0 - 1.0, lz = loc / 3.8 * 2.0 - 1.0; vec3 lp = vec3(sqrt(max(0.0, 1.0 - ly * ly - lz * lz)) * (1.0 - 2.0 * bk), ly, lz);   // (LIB3.eyeAtt: a unit sphere's own direction; copies are written in the world)
      float IR = id == 944 ? 0.78 : id == 954 ? 0.86 : 0.56; vec2 q = vec2(-lp.y, lp.z) / IR; float rr = length(q), iris = (1.0 - smoothstep(0.9, 1.0, rr)) * step(0.0, lp.x);
      vec3 IRA = mix(vec3(0.6, 0.34, 0.07), vec3(1.0, 0.84, 0.4), smoothstep(1.0, 0.05, rr)), IRB = mix(vec3(0.3, 0.18, 0.6), VH, smoothstep(1.0, 0.05, rr)), ir = mix(IRA, IRB, cpy);
      float fib = 0.8 + 0.2 * sin(atan(q.y, q.x) * 26.0 + vn(q * 5.0) * 4.0) * smoothstep(0.15, 0.4, rr), pup = 0.0;
      if (id == 944) { float w = 0.17 * (1.0 - q.y * q.y * 0.7) * (1.0 + 0.6 * clamp(uSpill, 0.0, 1.0)); pup = smoothstep(w, w * 0.6, abs(q.x)) * smoothstep(0.95, 0.8, abs(q.y)); }
      if (id == 954) { float ax2 = abs(q.x), tp = 0.2 + 0.14 * (ax2 / 0.66) * (ax2 / 0.66), bt2 = -0.36 + 0.26 * smoothstep(0.32, 0.0, ax2);   /* (v474b LB: the 2D's glossy gold eye: a bright gradient lit from up-left, the scowling lid-mask with its W edge, a fixed catchlight) */
        pup = smoothstep(0.025, -0.015, q.y - tp) * smoothstep(-0.025, 0.015, q.y - bt2) * smoothstep(0.64, 0.56, ax2); if (uSpill > 0.5) pup = smoothstep(0.24, 0.16, rr);
        float rc = length(q - vec2(-0.3, 0.35)); ir = rc < 0.45 ? mix(vec3(1.0, 0.86, 0.5), vec3(1.0, 0.3, 0.07), rc / 0.45) : mix(vec3(1.0, 0.3, 0.07), vec3(0.42, 0.03, 0.02), clamp((rc - 0.45) / 0.8, 0.0, 1.0)); fib = 1.0; }   // (v546: an ember-red glare)
      if (id == 962) { float ik = inst - floor(inst / 3.0 + 0.01) * 3.0; if (ik < 0.5) pup = smoothstep(0.46, 0.4, rr); else if (ik < 1.5) pup = smoothstep(0.14, 0.09, abs(q.x)) * smoothstep(0.95, 0.8, abs(q.y)); else pup = smoothstep(0.36, 0.3, rr); }
      vec3 sclera = id == 962 ? vec3(1.0, 0.95, 0.84) : vec3(0.1, 0.06, 0.03); vec3 c = mix(sclera * (0.45 + 0.55 * max(0.0, dot(n, uLK))) * uAmb * 0.6, ir * fib * (0.75 + 0.5 * gl), iris);
      c = mix(c, vec3(0.03, 0.015, 0.01), pup * iris); c += ir * 0.2 * pow(1.0 - ndv0, 2.0) * gl;
      if (id == 954) c = mix(c, vec3(1.0, 0.99, 0.95), smoothstep(0.16, 0.1, length((q - vec2(-0.38, 0.4)) * vec2(1.0, 1.5))) * 0.9 * iris);   // (v474b LB)
      if (id == 944) { vec3 ic = mix(mix(vec3(0.9, 0.42, 0.06), vec3(1.0, 0.84, 0.3), smoothstep(1.0, 0.4, rr)), vec3(1.0, 0.97, 0.72), smoothstep(0.4, 0.0, rr) * 0.55);   // (v475f SY: the 2D's eye: pale gold white, a burning gold iris with a dark limbal ring, the slit, a catchlight, its own light)
        ic = mix(ic, mix(vec3(0.36, 0.2, 0.72), VH, smoothstep(1.0, 0.2, rr)), cpy); vec3 sc2 = mix(vec3(1.0, 0.86, 0.52), vec3(0.86, 0.8, 1.0), cpy) * (0.6 + 0.4 * max(0.0, dot(n, uLK)));
        c = mix(sc2, ic * fib * (1.05 + 0.45 * gl), iris); c = mix(c, vec3(0.28, 0.12, 0.03), smoothstep(0.09, 0.0, abs(rr - 0.96)) * step(0.0, lp.x) * 0.85);
        c = mix(c, vec3(0.02, 0.01, 0.01), pup * iris); c += mix(GO, VI, cpy) * (0.22 + 0.3 * gl) * (1.0 - pup * iris);
        c = mix(c, vec3(1.0, 0.99, 0.95), smoothstep(0.15, 0.09, length((q - vec2(-0.36, 0.4)) * vec2(1.0, 1.4))) * 0.95 * iris); }
      vec3 rr3 = reflect(-uV, n); c += vec3(1.0, 0.97, 0.9) * (pow(max(0.0, dot(rr3, uLK)), 90.0) * 1.6 + smoothstep(0.92, 0.97, dot(rr3, uLS)) * 0.6);
      c += vec3(1.0) * fl2 * 0.3; c = mix(c, vec3(0.05, 0.04, 0.06), dead * 0.85);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 947) { vec3 c = mix(mix(GO, GH * 1.4, pow(ndv0, 1.5)), mix(VI, VH * 1.4, pow(ndv0, 1.5)), cpy) * (0.5 + 0.6 * gl); c = mix(c, vec3(0.05), dead * 0.85); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    // ---- SYLLAX: leather, pages, cord, gilt, ribbon
    /* (v475f SY: Syllax's covers after the 2D's crisp tooling: each volume bound in its own deep leather (uWear 0.05 + 0.1 i: navy,
       oxblood, forest, navy, oxblood; the head the 2D's plum), a fine pebbled grain and a soft mottle under a satin sheen, edges and
       corners rubbed paler; the lid's raised gilt (syTool) in true proportion (the board's aspect in t: t + 2 x round(100 x aspect)),
       its slopes lighting the gilt's edges and its shadow cast on the leather beside it, polished gold with a glint; the endpaper a
       soft navy marbling inside a leather turn-in and a gilt fillet) */
    if (id == 940) { float s = edge, ak = floor(ao * 0.5), t2 = ao - ak * 2.0, asp = ak > 0.5 ? ak * 0.01 : 1.0, vi = floor(uWear * 10.0 + 0.01); vec3 an = abs(NL); vec2 p2 = an.z > 0.6 ? L.xy : an.x > an.y ? L.yz : L.xz; tex = p2 * 9.0;
      vec3 b0 = vi > 5.5 ? vec3(0.3, 0.075, 0.18) : abs(vi - 2.0) < 0.5 ? vec3(0.05, 0.17, 0.1) : (vi < 0.5 || abs(vi - 3.0) < 0.5) ? vec3(0.06, 0.085, 0.24) : vec3(0.27, 0.04, 0.06);
      if (sk == 4) b0 *= 0.72; b0 = mix(b0, vec3(0.3, 0.25, 0.6), cpy);
      vec2 gc = lbC(p2 * 46.0 + sd); float peb = smoothstep(0.0, 0.3, gc.y - gc.x), mot = lbF(p2 * 2.4 + sd);
      a = b0 * (0.9 + 0.1 * peb) * (0.8 + 0.4 * mot); rg = mix(0.5, 0.4, peb); cc = 0.3; shb = 0.6; cvv += (1.0 - peb) * 0.05;
      float ed = min(min(s, 1.0 - s), min(t2, 1.0 - t2)), scuff = clamp(smoothstep(0.03, 0.0, ed) * (0.5 + 0.5 * vn(p2 * 18.0 + sd)) + smoothstep(0.96, 0.78, max(max(an.x, an.y), an.z)) * 0.55, 0.0, 1.0);
      a = mix(a, mix(b0 * 1.7 + vec3(0.09, 0.06, 0.035), vec3(0.6, 0.55, 0.75), cpy), scuff * 0.42); rg = mix(rg, 0.62, scuff * 0.5);
      if (sk == 4) { a *= 0.92; }   // (v475f SY: .4 the spine's rounded back, plain)
      else if (NL.z > 0.6) { float A = asp * 0.5, hd = sk == 2 ? 1.0 : 0.0; vec2 q = vec2((s - 0.5) * asp, t2 - 0.5); float h = syTool(q, A, hd), gm = smoothstep(0.0, 0.22, h), sh = 0.0; vec2 gq = vec2(0.0);
        if (uLow < 0.5) { float e = 0.0035; vec2 lq = vec2(dot(uLK, TX), dot(uLK, TY)); gq = vec2(syTool(q + vec2(e, 0.0), A, hd) - h, syTool(q + vec2(0.0, e), A, hd) - h) / e; sh = syTool(q + lq * 0.018, A, hd); }
        vec3 gold = mix(mix(GO * 0.8, vec3(0.62, 0.56, 0.86), cpy), mix(GH, vec3(0.9, 0.86, 1.0), cpy), clamp(1.0 - h, 0.0, 1.0) * 0.55) * (0.95 + 0.08 * vn(q * 70.0 + sd));
        a = mix(a * (1.0 - 0.55 * sh * (1.0 - gm)), gold, gm); cvv += sh * (1.0 - gm) * 0.25; met = gm; rg = mix(rg, 0.18, gm); cc = mix(cc, 0.15, gm); shb *= 1.0 - gm; spk += gm * 0.35;
        if (uLow < 0.5) n = normalize(n - (TX * gq.x + TY * gq.y) * 0.011 * gm);
        vec3 rg3 = reflect(-uV, n); emi += gm * uAmb * mix(GO, vec3(0.7, 0.66, 0.95), cpy) * (0.1 + 0.5 * pow(max(0.0, dot(rg3, uLS)), 5.0) + 0.6 * pow(max(0.0, dot(rg3, uLK)), 24.0)); }
      else if (NL.z < -0.6) { vec2 m2 = vec2(s * 2.0, t2 * 3.0); float fl = lbF(m2 * 1.6 + sd), mb = sin((m2.x + fl * 1.6) * 7.0 + sin(m2.y * 5.0 + fl * 3.0) * 1.4);
        a = mix(vec3(0.06, 0.065, 0.19), vec3(0.16, 0.15, 0.37), smoothstep(-0.5, 0.7, mb)); a = mix(a, vec3(0.72, 0.56, 0.3), smoothstep(0.94, 0.995, mb) * 0.4); a = mix(a, vec3(0.1, 0.24, 0.3), smoothstep(0.78, 0.95, sin(m2.y * 13.0 + fl * 4.0)) * 0.18);
        float fil = smoothstep(0.007, 0.002, abs(ed - 0.064)); a = mix(a, b0, smoothstep(0.052, 0.044, ed)); a = mix(a, mix(GO, vec3(0.75, 0.7, 0.95), cpy), fil * 0.9);   // (the leather's turn-in round the endpaper, a gilt fillet inside it)
        rg = mix(0.6, 0.22, fil); cc = 0.05; met = fil * 0.85; shb = 0.0; }
      else { a *= 0.86; } }
    /* (v475f SY: Syllax's pages clean cream; .2 a fang (L.z its height): ivory enamel, a stained root, a bright tip; .3 a standing page of
       the sentence (vA.y its height, its across in the copy's own value; uSpill: copies from it on are the second line's, lilac): three
       written lines, a gilt top edge, its foot glowing gold or violet; .1 a loose leaf fanned in the unbinding (vA.y along, its across
       in the copy's own value): written on both faces; the sides' fine page lines with gilt at the boards and the creases' contact
       shadow; the head's written pages its lit mouth (uGlow: the light inside, the script dark against it, the throat in shadow
       toward the hinge) under a dark roof; a volume's upper pages written underneath as the 2D's) */
    if (id == 941) { vec3 an = abs(NL); float hdk = step(0.75, uWear); a = vec3(0.95, 0.89, 0.75) * (0.95 + 0.06 * vn(L.xy * 6.0 + sd)); rg = 0.75; ssk = 0.25; thru = vec3(0.6, 0.42, 0.2) * 0.3;
      a = mix(a, vec3(0.8, 0.64, 0.42), smoothstep(0.7, 0.86, lbF(L.xy * 3.0 + L.z * 2.0 + sd)) * 0.12); a = mix(a, vec3(0.86, 0.82, 1.0), cpy * 0.5);
      if (sk == 2) { float tip = clamp(L.z, 0.0, 1.0), root = smoothstep(0.3, 0.0, tip); a = mix(vec3(0.95, 0.91, 0.8), vec3(1.0, 0.98, 0.93), tip); a = mix(a, vec3(0.45, 0.31, 0.2), root * 0.65); a = mix(a, vec3(0.86, 0.82, 1.0), cpy * 0.5);
        rg = 0.26; cc = 0.65; ssk = 0.35; thru = vec3(0.9, 0.62, 0.4) * 0.3; cvv += root * 0.3; }
      else if (sk == 3) { float h = clamp(edge, 0.0, 1.0), x = loc, o2 = step(uSpill, inst + 0.01), ln = 0.0;
        a = mix(vec3(0.97, 0.92, 0.78), vec3(0.9, 0.86, 1.0), o2) * (0.95 + 0.06 * vn(vec2(x * 8.0, h * 12.0) + inst));
        for (int i = 0; i < 3; i++) { float yy = 0.3 + float(i) * 0.16; ln = max(ln, smoothstep(0.024, 0.01, abs(h - yy)) * step(0.24, x) * step(x, 0.78 - 0.14 * float(i - (i / 2) * 2))); }
        a = mix(a, vec3(0.14, 0.1, 0.14), ln * 0.75); float rimg = smoothstep(0.84, 0.96, h), bs = smoothstep(0.16, 0.03, h); vec3 gc = mix(GO * 1.2, VI * 1.3, o2);
        a = mix(a, GO, rimg * 0.85); met = rimg * 0.4; a = mix(a, gc * 0.6, bs * 0.5); rg = mix(0.7, 0.25, rimg); ssk = 0.3;
        emi += a * uAmb * 0.14 * (1.0 - ln * 0.8) + GO * rimg * 0.35 + gc * bs * 1.2 + gc * smoothstep(0.35, 0.0, h) * 0.12; }   // (the page's own soft light: cream whichever way it faces; a bright gilt top; the foot's glow)
      else if (sk == 1) { vec2 st = vec2(clamp(edge, 0.0, 1.0), clamp(loc, 0.0, 1.0)); a = mix(a, vec3(0.13, 0.09, 0.11), syText(st, inst) * 0.7); a = mix(a, a * 0.82, smoothstep(0.2, 0.0, st.x) * 0.5); rg = 0.85; ssk = 0.15; }
      else if (an.z < 0.6) { float h = edge, hz = h * 30.0 + (vn(vec2(ao * 24.0, h * 7.0)) - 0.5) * 0.5, ln = smoothstep(0.34, 0.5, abs(fract(hz) - 0.5)), pg = hs(vec2(floor(hz), sd));   // (the sides: vA.y the height 0..1, vA.z round)
        a *= (0.97 + 0.04 * pg) * (1.0 - ln * 0.17); tex = vec2(ao * 20.0, h * 20.0);
        float gilt = smoothstep(0.075, 0.045, min(h, 1.0 - h)); a = mix(a, mix(GO * 1.05, vec3(0.75, 0.7, 0.95), cpy), gilt * 0.85); met = gilt * 0.85; rg = mix(rg, 0.24, gilt); spk += gilt * 0.6;
        cvv += (sk == 4 ? smoothstep(0.62, 1.0, h) * 0.42 : smoothstep(0.3, 0.0, h) * 0.18) + smoothstep(0.14, 0.0, sk == 4 ? h : 1.0 - h) * 0.14; }   // (the contact shadows: under the lid's overhang, on the board, the pages' crease)
      else if (sk == 4 && NL.z < -0.6 && hdk > 0.5) { vec2 m2 = vec2(edge * 2.0, ao * 3.0); float fl = lbF(m2 * 2.0 + sd), mb = sin((m2.x + fl * 1.6) * 7.0 + sin(m2.y * 5.0 + fl * 3.0) * 1.4);   // (the head's roof of the mouth: dark endpaper, its glow from below)
        a = mix(vec3(0.07, 0.045, 0.15), vec3(0.14, 0.09, 0.27), smoothstep(-0.4, 0.7, mb)); a = mix(a, mix(vec3(0.3, 0.25, 0.6), vec3(0.55, 0.45, 0.85), cpy), cpy * 0.5); rg = 0.6; ssk = 0.0; thru = vec3(0.0);
        emi += mix(GO, VI, cpy) * gl * 0.22 * smoothstep(0.0, 0.7, edge); }
      else { vec2 st = vec2(edge, ao); float ink = syText(hdk > 0.5 ? st.yx : st, sd), cap = step(0.1, st.x) * step(st.x, 0.24) * step(0.1, st.y) * step(st.y, 0.25);
        a = mix(a, vec3(0.12, 0.08, 0.1), ink * 0.7); a = mix(a, mix(vec3(0.55, 0.12, 0.22), GO, step(0.5, hs(vec2(floor(st.y * 24.0), floor(st.x * 24.0))))), cap * 0.85); rg = 0.85;
        if (hdk > 0.5 && NL.z > 0.6) { float mo = smoothstep(0.85, 0.05, length((st - vec2(0.62, 0.5)) * vec2(1.0, 1.25))), thr = smoothstep(0.45, 0.0, st.x);   // (the head's lit mouth)
          a *= 0.38; ssk = 0.0; cvv += thr * 0.6; emi += mix(vec3(1.05, 0.6, 0.2), VI * 1.1, cpy) * gl * (0.05 + 1.1 * mo * mo * mo) * (1.0 - ink * 0.85) * (1.0 - thr * 0.8); } } }
    if (id == 942) { float al = ao, rd = edge, wr = fract(al * 46.0 + rd), rid = smoothstep(0.0, 0.5, wr) * smoothstep(1.0, 0.5, wr); tex = vec2(rd * 4.0, al * 40.0);
      a = mix(vec3(0.16, 0.05, 0.08), vec3(0.32, 0.12, 0.16), rid) * (0.85 + 0.3 * vn(tex + sd)); a = mix(a, vec3(0.28, 0.22, 0.5), cpy); rg = mix(0.7, 0.4, rid); cc = 0.2; cvv += (1.0 - rid) * 0.35;
      float st2 = smoothstep(0.06, 0.0, abs(fract(al * 9.0) - 0.5) - 0.45) * smoothstep(0.1, 0.0, abs(fract(rd * 2.0) - 0.5) - 0.38); a = mix(a, GO, st2 * 0.8); met = st2; }
    if (id == 943) { a = mix(GO, vec3(0.7, 0.66, 0.92), cpy) * (0.9 + 0.12 * vn(L.xy * 9.0 + L.z * 5.0 + sd)); met = 1.0; rg = sk == 2 ? 0.1 : 0.14 + 0.06 * vn(L.yz * 30.0); cc = 0.3; spk += 0.25;   // (v475f SY: polished gilt brass, no tarnish blotches; .2 the lid's boss mirror-bright; its own glint and the sky's bright patch)
      vec3 rg3 = reflect(-uV, n); emi += a * uAmb * (0.17 + 0.45 * pow(max(0.0, dot(rg3, uLS)), 5.0) + 0.7 * pow(max(0.0, dot(rg3, uLK)), 40.0) + 0.25 * pow(1.0 - ndv0, 2.0)); }
    if (id == 945) { float ac = edge, al = ao; tex = vec2(ac * 6.0, al * 60.0); float tw = 0.88 + 0.12 * sin((ac * 70.0 + al * 260.0)), wv = vn(vec2(ac * 3.0, al * 20.0) + sd);
      a = mix(vec3(0.6, 0.06, 0.13), vec3(0.78, 0.14, 0.22), wv) * tw; float strp = smoothstep(0.03, 0.0, abs(abs(ac - 0.5) - 0.38) - 0.025); a = mix(a, GO * 1.05, strp); met = strp * 0.8;
      a = mix(a, vec3(0.42, 0.3, 0.75), cpy); rg = mix(0.32, 0.22, strp); shb = 1.2; thru = vec3(0.9, 0.12, 0.18) * 0.6; cc = 0.1; }
    // ---- VELLUM: enamel, the underside, the fin, skin, gold, ink
    /* (v474b LB: Vellum's texture pass: navy lacquer under a clear coat (a broad soft highlight, a sharp streak, the key's dot, from a domed coat normal), violet and burgundy sheen at its edges, raised gilt with real slopes (the scrollwork's distance sampled thrice), a polished medallion; blinded, a jagged crack glowing warm gold, its lacquer chipped back to the vellum; the head the same lacquer, shadowed under the mantle; a translucent fin with ribs, veins and a pale rim; violet-burgundy skin, dark above and pale beneath, suckers pale-rimmed and dark-hearted; ink glossy black with a violet-teal sheen) */
    if (id == 950) { vec2 p = L.xy; float r = edge; tex = p * 4.0;
      float rimz = sk == 4 ? 0.0 : smoothstep(0.45, 1.0, r);
      a = mix(vec3(0.045, 0.052, 0.1), vec3(0.07, 0.078, 0.145), lbF(p * 2.2 + sd));
      a = mix(a, mix(vec3(0.19, 0.075, 0.25), vec3(0.24, 0.06, 0.14), 0.5 + 0.5 * sin(p.x * 1.4 + p.y * 0.9)), rimz * 0.22);
      rg = 0.14 + (vn(p * 40.0 + sd) - 0.5) * 0.05; cc = 1.3; met = 0.0;
      vec3 nb = n; vec2 tv = vec2(0.0); float gold = 0.0, gH = 0.0, dk = 0.0, chip = 0.0;
      if (sk == 4) { float cd = abs(p.x - 1.38 - 0.25 * (p.y / 1.15) * (p.y / 1.15)); gold = smoothstep(0.075, 0.05, cd) * step(abs(p.y), 1.2); cvv += smoothstep(1.75, 1.2, p.x) * 0.7 * (1.0 - gold); }   // (.4 the head's cap: the collar line; the mantle's shadow on its back)
      else { vec2 bd = (p - vec2(-0.55, 0.0)) * vec2(0.3, 0.4); nb = normalize(n + (TX * bd.x + TY * bd.y) * 0.9);
        float dS = lbScr(p), wS = 0.046, mS = smoothstep(wS, wS * 0.6, dS);
        if (mS > 0.0 && uLow < 0.5) { float e = 0.008; vec2 gS = vec2(lbScr(p + vec2(e, 0.0)) - dS, lbScr(p + vec2(0.0, e)) - dS) / e; tv += gS * (dS / wS) * mS; }
        float dT = abs(r - 0.86), mT = smoothstep(0.03, 0.018, dT) * step(p.x, 1.25); tv += normalize(p - vec2(-0.6, 0.0) + 1e-4) * sign(r - 0.86) * (dT / 0.03) * mT;
        vec2 bq = (p - vec2(-0.42, 0.0)) * vec2(1.0, 1.0 / 1.1); float br = length(bq); vec2 bn = bq / max(br, 1e-4);
        float mR = smoothstep(0.36, 0.34, br) * smoothstep(0.255, 0.265, br), mR2 = smoothstep(0.245, 0.235, br) * smoothstep(0.16, 0.17, br), hole = smoothstep(0.165, 0.15, br);
        tv += bn * ((br - 0.305) / 0.05 * mR + (br - 0.205) / 0.04 * mR2);
        float slit = smoothstep(0.034, 0.024, abs(p.y)) * step(p.x, -0.68) * step(-2.88, p.x), slitC = smoothstep(0.012, 0.005, abs(p.y)) * slit; tv += vec2(0.0, p.y / 0.034) * slit;
        gold = max(max(mS, mT), max(slit, max(mR, mR2))); gH = max(mR2, slit * 0.6); dk = max(hole, slitC); cvv += hole * 0.3;
        float op = clamp(uSpill, 0.0, 1.0); if (op > 0.01) { float su = clamp((1.0 - p.x) / 3.75, 0.0, 1.0), w = op * 0.5 * pow(sin(3.14159 * su), 0.7) * (1.0 + 0.1 * sin(tt * 9.0 + su * 12.0)), on = step(0.0, w - 0.01);
          float ay = abs(p.y) + ((vn(vec2(su * 34.0, 3.0 + sd)) - 0.5) * 0.09 + (vn(vec2(su * 95.0, 7.0)) - 0.5) * 0.035) * op, inn = smoothstep(w, w - 0.04, ay) * on;
          float lip = smoothstep(w + 0.035, w, ay) * (1.0 - inn) * on, cz = ay - w + (vn(p * 16.0 + sd) - 0.5) * 0.1; chip = smoothstep(0.12, 0.07, cz) * (1.0 - inn) * on;
          vec2 hq = p - vec2(-0.8, 0.0); float hr = length(hq * vec2(0.6, 1.0)), pul = 0.8 + 0.2 * sin(tt * 7.0);
          gold *= 1.0 - max(inn, chip); dk *= 1.0 - inn;
          a = mix(a, vec3(0.5, 0.38, 0.24) * (0.85 + 0.3 * vn(p * 40.0)), chip * 0.85); a = mix(a, vec3(0.13, 0.06, 0.025), lip); rg = mix(rg, 0.7, chip); cc *= 1.0 - chip;
          emi += mix(vec3(2.0, 1.72, 1.2), GO * 1.4, smoothstep(0.0, 1.6, hr)) * inn * pul + GO * 0.9 * exp(-max(0.0, ay - w) * 14.0) * (1.0 - inn) * op * pul + GH * lip * 0.5 * op; } }
      if (uLow < 0.5) n = normalize(n + (TX * tv.x + TY * tv.y) * 0.85);
      vec3 gc = mix(GO, GH, gH) * (0.9 + 0.15 * vn(p * 30.0 + sd)); a = mix(a, gc, gold); met = gold * 0.7; rg = mix(rg, 0.2, gold); cc = mix(cc, 0.35, gold);
      a = mix(a, vec3(0.012, 0.01, 0.02), dk);
      vec3 rc = reflect(-uV, nb); float sb = dot(rc, uLS); vec3 ax = normalize(cross(uLS, uV) + 1e-4), ay2 = cross(ax, uLS); float x1 = dot(rc, ax) / 0.4, x2 = dot(rc, ay2) / 0.13;
      float coat = (1.0 - gold * 0.5) * (1.0 - chip) * (1.0 - dk);
      emi += uAmb * (smoothstep(0.4, 0.95, sb) * 0.06 + smoothstep(1.0, 0.3, x1 * x1 + x2 * x2) * step(0.0, sb) * 0.85 + pow(max(0.0, dot(rc, uLK)), 320.0) * 0.9) * coat;
      emi += gold * uAmb * GO * (0.17 + 0.5 * pow(max(0.0, dot(reflect(-uV, n), uLS)), 6.0));
      emi += mix(vec3(0.3, 0.12, 0.5), vec3(0.45, 0.1, 0.22), rimz) * pow(1.0 - ndv0, 2.5) * 0.12 * (1.0 - gold) * (1.0 - chip); }
    if (id == 951) { vec2 p = L.xy; tex = p * 6.0; float wr = vn(p * 9.0 + sd) * 0.6 + vn(p * 23.0) * 0.4; a = mix(vec3(0.86, 0.76, 0.6), vec3(0.95, 0.88, 0.74), wr); if (sk == 2) { a *= 1.03; cvv += smoothstep(1.6, 1.1, p.x) * 0.5 + smoothstep(-0.3, 0.1, L.z) * 0.35; }   // (.2 the chin: under the cap and the mantle, shadowed)
      rg = 0.55; ssk = 0.6; thru = vec3(0.9, 0.55, 0.4) * 0.5; cc = 0.35;
      a = mix(a, vec3(0.2, 0.15, 0.22), smoothstep(0.75, 1.0, lbF(p * 1.5 + 3.0)) * 0.25); }
    if (id == 952) { float o = edge, al = ao; tex = vec2(o * 3.0, al * 40.0);
      float ray = smoothstep(0.12, 0.0, abs(abs(fract(al * 30.0) - 0.5) - 0.5) - 0.05 * (1.0 - o * 0.5)), vn2 = smoothstep(0.06, 0.0, abs(fract(al * 90.0 + sin(o * 6.0 + al * 40.0) * 0.3) - 0.5) - 0.44) * smoothstep(0.2, 0.6, o);
      a = mix(vec3(0.3, 0.06, 0.17), vec3(0.6, 0.24, 0.42), smoothstep(0.0, 0.9, o)) * (0.92 + 0.12 * vn(tex + sd)); a = mix(a, vec3(0.88, 0.58, 0.74), ray * 0.7); a = mix(a, a * 0.8, vn2);
      a = mix(a, vec3(0.2, 0.03, 0.11), smoothstep(0.74, 0.88, vn(vec2(o * 10.0, al * 110.0) + sd)) * 0.4);
      float rimL = smoothstep(0.82, 0.98, o), thin = (1.0 - ray) * smoothstep(0.1, 0.8, o); a = mix(a, vec3(0.9, 0.66, 0.8), rimL * 0.6);
      thru = mix(vec3(0.7, 0.12, 0.3), vec3(1.0, 0.45, 0.65), o) * (0.25 + 0.55 * thin); rg = 0.3; cc = 0.7; ssk = 0.3; shb = 0.5; cvv += ray * 0.05;
      vec3 film = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + ndv0 * 1.5 + al * 2.0)); emi += film * rimL * 0.04 * (1.0 - dead); }
    if (id == 953) { float rd = edge, al = ao - floor(ao * 0.5) * 2.0, up = smoothstep(-0.35, 0.55, hm); tex = vec2(rd * 5.0, al * 30.0);
      a = mix(vec3(0.6, 0.34, 0.48), vec3(0.24, 0.09, 0.2), up) * (0.9 + 0.15 * lbF(tex * 0.6 + sd)); a = mix(a, vec3(0.13, 0.03, 0.1), smoothstep(0.7, 0.82, vn(vec2(rd * 14.0, al * 70.0) + sd)) * up * 0.5);
      rg = 0.26; cc = 0.95; ssk = 0.55; thru = vec3(0.9, 0.3, 0.4) * 0.3; shb = 0.4;
      emi += GO * clamp(uGlow, 0.0, 1.5) * 0.35 * smoothstep(0.4, 0.55, al) * (1.0 - smoothstep(0.75, 0.9, al)) * (0.6 + 0.4 * sin(al * 30.0 - tt * 6.0));   // (uGlow: the tethered arm's exposed middle lit gold)
      if (sk == 4) { float rr = edge, cen = smoothstep(0.24, 0.1, rr), rimP = smoothstep(0.16, 0.32, rr) * smoothstep(0.78, 0.6, rr); a = mix(vec3(0.5, 0.28, 0.4), vec3(0.93, 0.82, 0.76), rimP); a = mix(a, vec3(0.12, 0.03, 0.08), cen); rg = 0.35; cc = 0.6; ssk = 0.3; cvv += cen * 0.3; } }
    if (id == 955) { a = GO * (0.85 + 0.25 * vn(L.xy * 30.0 + sd)); met = 1.0; rg = 0.2; cc = 0.25; spk += 0.6; }
    if (id == 957) { a = vec3(0.022, 0.018, 0.032); rg = 0.05; cc = 1.6; met = 0.0; thru = vec3(0.3, 0.2, 0.6) * 0.12; vec3 ri = reflect(-uV, n);
      emi += mix(vec3(0.42, 0.25, 0.85), vec3(0.15, 0.6, 0.62), 0.5 + 0.5 * sin(ndv0 * 9.0 + hm * 3.0)) * pow(1.0 - ndv0, 1.6) * 0.28 + uAmb * (pow(max(0.0, dot(ri, uLK)), 200.0) * 1.2 + smoothstep(0.93, 0.97, dot(ri, uLS)) * 0.35); }
    // ---- NHALEX: the brain, its core and eyes, ink, gold, the pages, the model of Gaia
    if (id == 960) { float g = clamp(edge, 0.0, 1.0), gv = clamp(ao, 0.0, 1.0); tex = L.xz * 3.0;
      a = mix(vec3(0.9, 0.85, 0.7), vec3(0.98, 0.94, 0.82), vn(L.xz * 2.5 + sd)); a = mix(a, vec3(0.78, 0.66, 0.5), smoothstep(0.3, 1.0, g) * 0.55); cvv += g * 0.35;
      a = mix(a, vec3(0.5, 0.17, 0.3), smoothstep(0.15, 0.6, gv)); a = mix(a, vec3(0.3, 0.08, 0.18), smoothstep(0.6, 0.95, gv)); cvv += gv * 0.25;
      float vein = smoothstep(0.025, 0.0, abs(vn(L.xz * 5.0 + L.y * 3.0 + sd) - 0.5)) * (1.0 - gv); a = mix(a, vec3(0.86, 0.6, 0.58), vein * 0.35);
      rg = mix(0.32, 0.6, g); cc = 0.75 * (1.0 - gv * 0.5); ssk = 0.3; shb = 0.55; thru = vec3(1.0, 0.7, 0.5) * 0.25;
      if (sk == 4) { a = mix(vec3(0.62, 0.2, 0.32), vec3(0.85, 0.45, 0.5), vn(L.xz * 6.0)); rg = 0.3; cc = 0.9; emi += GO * 0.15 * gl; }
      emi += RO * clamp(uSpill, 0.0, 1.0) * (0.15 + 0.35 * gv + 0.25 * g) * (0.7 + 0.3 * sin(tt * 7.0 + L.x * 3.0));
      emi += vec3(1.0, 0.42, 0.66) * (smoothstep(0.35, 0.9, gv) * 0.16 + vein * 0.22) * clamp(gl, 0.0, 1.5) * (1.0 - dead); }   // (v546: the veins and sulci flushing rose-gold with each heartbeat: uGlow)
    if (id == 961) { vec3 q = normalize(L + 1e-4); float fr = smoothstep(0.03, 0.0, abs(lbF(q.xz * 3.0 + vec2(q.y * 2.0, tt * 0.1)) - 0.5));
      a = mix(vec3(0.96, 0.66, 0.2), vec3(1.0, 0.92, 0.6), pow(ndv0, 1.2)); met = 0.55; rg = 0.18; cc = 0.6; emi += mix(GO, vec3(1.6, 1.45, 1.1), fr) * (0.35 + 0.55 * gl) * (0.85 + 0.15 * sin(tt * 7.0)) + GH * pow(1.0 - ndv0, 2.0) * 0.6 * gl; }
    if (id == 963) { a = vec3(0.86, 0.76, 0.6) * (0.9 + 0.15 * vn(L.xy * 8.0 + sd)); rg = 0.5; ssk = 0.6; cc = 0.4; thru = vec3(0.9, 0.5, 0.4) * 0.3; if (sk == 2) { a = vec3(0.32, 0.08, 0.18); rg = 0.4; } }
    if (id == 964) { float rd = edge, al = ao; tex = vec2(rd * 4.0, al * 12.0); float bo = clamp(uSpill, 0.0, 1.0);
      a = vec3(0.04, 0.035, 0.065) * (0.85 + 0.3 * vn(tex + sd)); rg = 0.08; cc = 1.3; spk += 0.3; shb = 0.6;
      if (sk == 4) { float rr = length(L.xy), rip = 0.5 + 0.5 * sin(rr * 10.0 - tt * 2.5); a *= 0.8 + 0.3 * rip; emi += vec3(0.35, 0.25, 0.7) * pow(rip, 8.0) * 0.12; }
      else { float st = pow(vn(vec2(rd * 7.0 + sin(al * 6.0) * 0.4, al * 9.0 - tt * 0.9) + sd), 6.0); emi += vec3(0.42, 0.3, 0.85) * st * 0.35 * (1.0 - dead);
        emi += RO * bo * pow(vn(vec2(rd * 6.0, al * 14.0 - tt * 3.0) + sd), 3.0) * 0.9; } }
    if (id == 965) { a = GO * (0.85 + 0.25 * vn(L.xy * 18.0 + L.z * 7.0 + sd)); met = 1.0; rg = 0.17; cc = 0.25; spk += 0.7;
      if (sk == 2) { float sl = smoothstep(0.03, 0.012, abs(L.y)) * step(0.62, L.x), hole = smoothstep(0.075, 0.06, length(L.xy - vec2(0.36, 0.0))); a = mix(a, vec3(0.03, 0.02, 0.03), max(sl, hole)); met *= 1.0 - max(sl, hole); cvv += max(sl, hole) * 0.4;
        float eng = smoothstep(0.02, 0.0, abs(abs(L.y) - 0.18 + L.x * 0.08) - 0.006) * step(L.x, 0.55) * step(0.05, L.x); a = mix(a, a * 0.5, eng); } }
    if (id == 966) { float s = edge, h = ao; vec2 st = vec2(s, h); tex = st * 20.0; int sy = int(uKind + 0.5);
      a = PA * (0.92 + 0.12 * lbF(st * 5.0 + sd)); a = mix(a, vec3(0.72, 0.56, 0.34), smoothstep(0.35, 0.0, min(min(s, 1.0 - s), min(h, 1.0 - h))) * 0.35); rg = 0.78; ssk = 0.35; thru = vec3(0.9, 0.7, 0.4) * 0.45;
      float fr = smoothstep(0.012, 0.0, abs(max(abs(s - 0.5) / 0.4, abs(h - 0.5) / 0.42) - 1.0) - 0.006); a = mix(a, GO, fr * 0.85); met = fr * 0.7;
      float tl = 0.0; for (int i = 0; i < 4; i++) { float yy = 0.86 - float(i) * 0.055; tl = max(tl, smoothstep(0.012, 0.004, abs(h - yy)) * step(0.17, s) * step(s, 0.83 - float(i - (i / 2) * 2) * 0.12) * step(0.4, fract(s * 9.0 + float(i) * 0.3))); }
      a = mix(a, vec3(0.2, 0.15, 0.2), tl * 0.55);
      vec2 q = vec2((s - 0.5) * 3.0, (h - 0.45) * 3.9); float d = 9.0;   // (the 2D symbol's own units, y down the page)
      if (sy == 0) { vec2 e2 = q * vec2(1.0, 2.35); float le = max(0.001, length(e2)); d = abs(le - 1.0) / length(e2 / le * vec2(1.0, 2.35)); d = min(d, max(0.0, length(q) - 0.3)); for (int k = 0; k < 3; k++) { float an2 = -0.9 - float(k) * 0.65; vec2 dr = vec2(cos(an2), sin(an2)); d = min(d, lbSeg(q, dr * 0.62, dr * 0.95)); } }
      if (sy == 1) { float r2 = length(q), th2 = atan(q.y, q.x); th2 = th2 < 0.0 ? th2 + 6.28318 : th2; float f = (r2 - 0.08) / 0.375 - th2 / 6.28318; d = abs(fract(f + 0.5) - 0.5) * 0.375 + step(0.99, r2) * 9.0; }
      if (sy == 2) { d = min(min(lbSeg(q, vec2(-0.55, -0.7), vec2(-0.55, 0.15)), lbSeg(q, vec2(0.0, -0.95), vec2(0.0, 0.15))), lbSeg(q, vec2(0.55, -0.7), vec2(0.55, 0.15))); d = min(d, abs(length((q - vec2(0.0, 0.15)) / vec2(0.55, 0.4)) - 1.0) * 0.45 + step(q.y, 0.15) * 9.0); d = min(d, max(0.0, length(q - vec2(0.0, 0.5)) - 0.14)); }
      if (sy == 3) { d = abs(length(q - vec2(0.0, -0.48)) - 0.36); d = min(d, lbSeg(q, vec2(0.0, -0.12), vec2(0.0, 0.95))); d = min(d, lbSeg(q, vec2(-0.55, 0.22), vec2(0.55, 0.22))); d = min(d, lbSeg(q, vec2(0.0, 0.62), vec2(0.3, 0.62))); }
      float sym = smoothstep(0.13, 0.095, d); vec3 ink = mix(vec3(0.07, 0.05, 0.09), VI * 0.8, clamp(uSpill, 0.0, 1.0)); a = mix(a, ink, sym); rg = mix(rg, 0.25, sym); cc = sym * 0.6;
      emi += VH * sym * clamp(uSpill, 0.0, 1.0) * 0.6 + VH * clamp(uSpill, 0.0, 1.0) * 0.06;
      float fc = step(1.0, (s - 0.8) / 0.2 + (h - 0.86) / 0.14); a = mix(a, vec3(0.78, 0.64, 0.42), fc * 0.7); cvv += fc * 0.1; }
    if (id == 967) { a = GO * (0.88 + 0.2 * vn(L.xy * 12.0 + sd)); met = 1.0; rg = 0.22; cc = 0.3; spk += 0.6; if (sk == 2) { a *= 0.75; rg = 0.35; } }
    if (id == 968) { vec3 q = normalize(L + 1e-4); float lon = atan(q.y, q.x), lat = asin(clamp(q.z, -1.0, 1.0));
      float land = smoothstep(0.52, 0.56, lbF(vec2(lon * 1.6, lat * 3.2) + 7.0) + 0.08 * cos(lat * 2.0)), ice = smoothstep(1.15, 1.3, abs(lat));
      a = mix(vec3(0.12, 0.32, 0.62), vec3(0.2, 0.46, 0.78), vn(q.xy * 6.0)); a = mix(a, mix(vec3(0.3, 0.55, 0.28), vec3(0.62, 0.55, 0.32), vn(q.yz * 9.0)), land); a = mix(a, vec3(0.92, 0.95, 1.0), ice);
      rg = mix(0.14, 0.7, land); cc = (1.0 - land) * 0.7;
      float lit = uSpill; for (int i = 0; i < 7; i++) { if (float(i) >= lit) break; float lo = i == 0 ? 0.3 : i == 1 ? 1.2 : i == 2 ? 2.1 : i == 3 ? 2.9 : i == 4 ? 3.8 : i == 5 ? 4.7 : 5.6, la = i == 0 ? 0.35 : i == 1 ? -0.2 : i == 2 ? 0.5 : i == 3 ? -0.45 : i == 4 ? 0.1 : i == 5 ? 0.62 : -0.3;
        vec3 pd = vec3(cos(la) * cos(lo), cos(la) * sin(lo), sin(la)); emi += GH * 2.2 * exp(-dot(q - pd, q - pd) / 0.004); } }
    // ---- the shared light: key with soft shadows, the arena's sky above and its floor's bounce below, reflections of both, metal, a clear coat, glints, light under the skin, the rim from behind
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0) * oSH, wrap = max(0.0, (ndl0 + 0.5) / 1.5) * mix(1.0, oSH, 0.7); hm = dot(n, uUP);
    vec3 key = uAmb, sky = id < 950 ? vec3(0.17, 0.11, 0.13) : id < 960 ? vec3(0.11, 0.07, 0.13) : vec3(0.13, 0.11, 0.21), gnd = id < 950 ? vec3(0.5, 0.39, 0.26) : id < 960 ? vec3(0.3, 0.19, 0.14) : vec3(0.55, 0.47, 0.32);
    vec3 ambC = mix(gnd, sky, 0.5 + 0.5 * hm) * (0.5 + 0.5 * occ);
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP);
    vec3 envC = mix(gnd * 0.6, sky * 1.6 + uRim * 0.06, smoothstep(-0.3, 0.45, ru)) + uRim * 0.16 * smoothstep(0.15, 0.5, ru) * (1.0 - smoothstep(0.65, 0.92, ru)) / (1.0 + rg * 4.0) + key * 0.9 * smoothstep(0.85, 0.97, dot(rr, uLS)) / (1.0 + rg * 5.0);
    vec3 F0 = mix(vec3(0.04), a, met), Fr = F0 + (1.0 - F0) * frs * (1.0 - rg * 0.6);
    vec3 col = a * (1.0 - met * 0.85) * (mix(ndl, wrap, 0.35) * key + ambC) + envC * Fr * occ * (0.55 + met * 1.05) / (1.0 + rg * 1.2) + spec * key * mix(vec3(0.07), F0 * 1.5, met);
    col += thru * (0.35 * (1.0 - ndl) + 0.3 * max(0.0, -ndl0) + 0.3 * max(0.0, dot(n, uLR))) * key * (0.6 + 0.4 * occ);
    if (cc > 0.0) col += cc * (pow(nh, 140.0) * 0.8 * ndl * key + (0.04 + 0.96 * frs) * envC * 0.5) * occ;
    if (spk > 0.0 && uLow < 0.5) col += vec3(1.0, 0.96, 0.88) * pow(vn(tex * 9.0 + sd), 24.0) * 2.0 * spk * max(0.0, ndl0 + 0.2);
    if (ssk > 0.0) col += ssk * a * vec3(1.0, 0.45, 0.35) * (max(0.0, wrap - ndl) * 1.3 * key + pow(1.0 - ndv0, 2.2) * (key * 0.3 + uRim * 0.4)) * (0.5 + 0.5 * occ);
    if (shb > 0.0) { float sbx = dot(rr, uLS); col += shb * key * (pow(nh, 12.0) * 0.14 * ndl + smoothstep(0.82, 0.93, sbx) * (1.0 - smoothstep(0.975, 1.0, sbx)) * 0.25) * occ; }
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.6 * occ + a * max(0.0, -hm) * gnd * 0.55 * occ;
    if (id >= 950 && id < 960) col += a * (1.0 - met * 0.7) * vec3(0.3, 0.26, 0.42) * max(0.0, dot(n, normalize(uV - uLK * 0.6))) * 0.3 * occ;   // (v474b LB: Vellum's cool fill from the viewer's side, opposite the key)
    if (id >= 940 && id < 950) col += a * (1.0 - met * 0.6) * vec3(0.26, 0.24, 0.38) * max(0.0, dot(n, normalize(uV - uLK * 0.6))) * 0.32 * occ + pow(1.0 - ndv0, 3.0) * max(0.0, dot(n, uLR) + 0.25) * uRim * 0.3 * occ;   // (v475f SY: Syllax's cool fill opposite the key and a stronger violet rim)
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    col += emi * (1.0 - dead * 0.85) + vec3(1.0, 0.98, 0.95) * fl2 * (0.22 + 0.45 * pow(1.0 - ndv0, 2.0));
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.8, 0.78, 0.86) * 0.7, dead * 0.7); }
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</LB-LIB-MAT>*/
  /*<HB-MOON-MAT ids 1070..1109 (v476 HB: 20zka-moon-titan-gl.js and the Hollow Moon's later bosses). Lit by MOON3's passes (YUG3's camera) in their arenas' light: the key's colour in uAmb, the rim's in uRim. Patterns from the local position (vL) or vA, never the moving position; separate "if (id == N)" blocks (SwiftShader mis-shades deep else-if chains).
     MOON TITAN 1070 moonstone (the pestle, the mortar: pale blue-white stone, polished worn faces, pits, faint veins of light; .2 the hewn shaft; uSpill the mortar's cracks seeping teal light), 1071 a carved band of moonlight (uGlow its strength; .2 a crescent cut in the drum's end), 1072 the elixir (glowing teal, swirls turning, a wet shine; uGlow its light, uSpill the swell), 1073 a moon boulder (grey regolith rock, little craters with lit rims, pale dust on top), 1074 the crescent inlaid in the titan's breast (pale gold moonlight: uGlow how bared, uGlow2 a blow).
     uGlow2 a blow's flash, uFx the death's fade, uWear the part's seed>*/
  else if (id >= 1070 && id <= 1109) {
    float ndv0 = max(0.0, dot(n, uV)), tt = uTime, gl = clamp(uGlow, 0.0, 3.0), fl2 = clamp(uGlow2, 0.0, 1.0), dead = clamp(uFx, 0.0, 1.0), sd = uWear * 17.0, hm = dot(n, uUP), sub = vA.x - float(id);
    vec3 a = vec3(0.6), emi = vec3(0.0); float rg = 0.5, cc = 0.0, cvv = 0.0, occ = 1.0, met = 0.0;
    float hbM = 0.0, hbEd = 0.0, hbS = 1.0; vec3 hbTan = vec3(0.0);   // (v476c HB: the Selenarch's metals' own lighting: on, groove edges, brushed streaks, the brushing's direction)
    if (id == 1072) { float sw = clamp(uSpill, 0.0, 1.0), r2 = length(L.xy), ang = atan(L.y, L.x), swl = sin(ang * 3.0 + r2 * 9.0 - tt * (1.2 + 2.0 * sw)) * 0.5 + 0.5, k = pow(ndv0, 0.8);
      vec3 c = mix(vec3(0.12, 0.62, 0.56), vec3(0.62, 1.5, 1.3), k * (0.55 + 0.45 * swl)) * (0.6 + 0.45 * gl) + vec3(0.85, 1.2, 1.1) * pow(swl, 6.0) * 0.35 * gl;
      vec3 hh = normalize(uLK + uV); c += vec3(1.0) * pow(max(0.0, dot(n, hh)), 80.0) * 1.2 + vec3(0.6, 1.0, 0.95) * pow(1.0 - ndv0, 3.0) * 0.6; c *= 1.0 - dead * 0.8;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 1074) { float k = 0.35 + 0.65 * pow(ndv0, 0.7); vec3 base = vec3(0.34, 0.28, 0.16) * uAmb * 0.35;
      vec3 c = mix(base, mix(vec3(1.0, 0.76, 0.32), vec3(1.5, 1.38, 1.05), k) * (0.35 + 0.9 * gl), clamp(gl, 0.0, 1.0) * 0.85 + 0.15) + vec3(1.2, 1.15, 1.0) * fl2 * 0.8;
      c *= 1.0 - dead * 0.85; gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 1070) { vec3 q = L * 2.2 + sd; float w1 = lbF(q.xy + q.z * 0.7), w2 = vn(q.yz * 3.1 + q.x), vein = smoothstep(0.03, 0.0, abs(lbF(q.xz * 1.3 + 4.0) - 0.5)), pit = smoothstep(0.78, 0.9, vn(L.xz * 9.0 + L.y * 5.0 + sd)) * (1.0 - uLow);
      a = mix(vec3(0.6, 0.64, 0.74), vec3(0.8, 0.84, 0.92), w1) * (0.9 + 0.15 * w2); a = mix(a, vec3(0.9, 0.93, 1.0), smoothstep(0.55, 0.95, edge) * 0.4); rg = 0.38 + 0.25 * w2; cc = 0.25; cvv = pit * 0.7;
      if (sub > 0.1) { rg = 0.6; a *= 0.92; float hw = abs(fract(L.x * 2.4 + w1) - 0.5); cvv += smoothstep(0.05, 0.0, hw) * 0.4; }   // (the hewn shaft: rougher, adze marks)
      emi += vec3(0.55, 0.75, 1.0) * vein * (0.08 + 0.25 * gl);
      float ck = clamp(uSpill, 0.0, 1.0); if (ck > 0.01) { float cr = smoothstep(0.035, 0.0, abs(lbF(vec2(atan(L.y, L.x) * 2.5, L.z * 1.7) + 7.0) - 0.5)) * smoothstep(0.2, 1.2, L.z); a = mix(a, vec3(0.08, 0.1, 0.12), cr * ck); emi += vec3(0.3, 1.3, 1.1) * cr * ck * 1.4; } }
    if (id == 1071) { float k = pow(ndv0, 0.6), fl = 0.85 + 0.15 * sin(tt * 2.0 + L.x * 3.0 + L.y * 2.0); a = vec3(0.7, 0.76, 0.9); rg = 0.3; cc = 0.4;
      emi += mix(vec3(0.45, 0.6, 1.0), vec3(1.15, 1.2, 1.3), k) * (0.18 + 0.65 * gl) * fl; if (sub > 0.1) emi += vec3(1.0, 0.85, 0.45) * (0.3 + 0.6 * gl); }
    if (id == 1073) { vec3 q = L * 1.6 + sd; float w1 = lbF(q.xy + q.z), w2 = vn(q.yz * 4.0 + q.x * 2.0); vec3 dn = normalize(L + vec3(0.0001));
      vec2 cq = lbC(vec2(atan(dn.y, dn.x) * 2.2, dn.z * 3.5) + sd); float cr = smoothstep(0.42, 0.3, cq.x), rim2 = exp(-(cq.x - 0.44) * (cq.x - 0.44) / 0.0025);   // (little craters, their rims lit)
      a = mix(vec3(0.42, 0.43, 0.48), vec3(0.62, 0.63, 0.68), w1) * (0.85 + 0.2 * w2); a *= 1.0 - cr * 0.35; a = mix(a, vec3(0.78, 0.79, 0.84), rim2 * 0.5 + smoothstep(0.35, 0.8, hm) * 0.35); rg = 0.85; cvv = cr * 0.5; }
    /* SELENARCH 1080 moonstone crystal (the keel, the studs, the pendants, the weights: pale blue, clear-coated, lit from inside; uGlow its inner light), 1081 polished silver (brushed, a little worn), 1082 gold, 1083 the lens (its local +x the gaze: a pale moonstone eye, an indigo iris with fibres and a dark ring, the pupil (uSpill its share of the iris), catchlights; uGlow bared, uKind 1 a stunned flicker), 1084 the iris blades (a disc: uSpill the aperture's share of it, cut open there; seams spiralling in, uWear their turn), 1085 an armillary ring (vA.y round it 0..1: runes cut along it running with uSpill (its turn), one in three lit, a gold seam round its outer edge; uGlow the runes' light), 1086 a chain (vA.y along 0..1, uSpill its length: silver links) */
    /* (v476b HB) 1083 a deep crystal lens: its iris seen on a plane under the dome (shifted with the view: a refraction-like depth), forty
       fine blades round the pupil (uSpill its share), a dark limbal ring and a bright collar at the pupil, the crystal darker toward its
       rim and a thin bright edge, the key's light gathered on its far side, the glints */
    if (id == 1083) { vec3 vl = normalize(vec3(dot(uV, normalize(uM0)), dot(uV, normalize(uM1)), dot(uV, normalize(uM2)))); float front = step(0.0, L.x);
      vec2 q = L.yz - vl.yz / max(vl.x, 0.25) * (L.x + 0.24) * 0.75; float rq = length(q) / 0.96, ang = atan(q.y, q.x), rs = length(L.yz) / 0.96, pup = clamp(uSpill, 0.1, 0.7), ir = 0.56, pr = ir * pup;
      /* (v476c HB) a real, glossy eye under a wet cornea: the iris's fibres in radial streaks of two scales, crypts, colour shifting from a
         dark limbal ring through violet-blue to pale gold flecks round a collarette near the pupil; the pupil deep (a soft inner shadow,
         its edge lit); the sclera (the lens's outer ring) a moist white with faint veins toward its edge and shading under the lid; on the
         cornea a sharp key glint, a soft window reflection, a fresnel sheen */
      float iris = 1.0 - smoothstep(ir - 0.012, ir + 0.012, rq), lmb = smoothstep(ir * 0.72, ir, rq) * iris;
      float s1 = vn(vec2(ang * 22.0, rq * 3.0)), s2 = vn(vec2(ang * 61.0 + 4.0, rq * 6.0)), s3 = vn(vec2(ang * 9.0, rq * 14.0)), fibr = 0.55 + 0.3 * s1 + 0.25 * s2 * s2, crypt = smoothstep(0.62, 0.78, vn(vec2(ang * 7.0, rq * 9.0) + 3.0)) * smoothstep(pr + 0.06, pr + 0.16, rq) * smoothstep(ir * 0.85, ir * 0.6, rq);
      float coll = exp(-(rq - pr - 0.09) * (rq - pr - 0.09) / 0.0012), flk = smoothstep(0.7, 0.9, vn(vec2(ang * 30.0, rq * 25.0))) * smoothstep(pr + 0.2, pr + 0.04, rq);
      vec3 ic = mix(vec3(0.12, 0.16, 0.55), vec3(0.42, 0.55, 1.0), smoothstep(ir, pr, rq)) * fibr; ic = mix(ic, vec3(0.55, 0.42, 0.85), s3 * 0.25); ic = mix(ic, vec3(1.0, 0.85, 0.5), (coll * 0.45 + flk * 0.55) * (0.6 + 0.4 * s2)); ic *= 1.0 - crypt * 0.45;
      ic = mix(ic, vec3(0.02, 0.03, 0.1), lmb * 0.85); ic *= 0.55 + 0.45 * max(0.0, dot(n, uLK) * 0.5 + 0.5);
      float pd = 1.0 - smoothstep(pr - 0.012, pr + 0.012, rq); vec3 pc = mix(vec3(0.0, 0.0, 0.01), vec3(0.05, 0.05, 0.1), smoothstep(pr * 0.3, pr, rq));
      float vein = smoothstep(0.035, 0.0, abs(vn(vec2(ang * 6.0, rs * 5.0)) - 0.5)) * smoothstep(0.75, 0.95, rs) * (0.5 + 0.5 * vn(vec2(ang * 13.0, 2.0)));
      vec3 sc = mix(vec3(0.95, 0.95, 0.97), vec3(0.78, 0.76, 0.84), smoothstep(0.7, 1.0, rs)); sc = mix(sc, vec3(0.8, 0.4, 0.45), vein * 0.5); sc *= (0.6 + 0.4 * max(0.0, dot(n, uLK))) * (uAmb * 0.38 + 0.25);
      vec3 c = mix(sc, ic, iris); c = mix(c, pc, pd); c += ic * smoothstep(0.03, 0.0, abs(rq - pr - 0.012)) * 0.4 * (1.0 - pd);
      c *= 1.0 - smoothstep(0.8, 1.0, rs) * 0.4;
      vec2 lk2 = normalize(vec2(dot(uLK, normalize(uM1)), dot(uLK, normalize(uM2))) + vec2(1e-4)); c *= 1.0 - smoothstep(0.4, 0.95, rs) * max(0.0, dot(normalize(L.yz + vec2(1e-4)), lk2)) * 0.25;   // (the lid's shade on the side away from the light)
      c += vec3(0.75, 0.85, 1.0) * (0.03 + 0.2 * clamp(gl, 0.0, 2.0)) * (1.0 - iris * 0.85); if (uKind > 0.5) c += vec3(0.25, 0.3, 0.5) * (0.5 + 0.5 * sin(tt * 23.0));
      vec3 rr3 = reflect(-uV, n); float ru3 = dot(rr3, uUP), frc = pow(1.0 - ndv0, 4.0);
      c += vec3(0.75, 0.8, 0.9) * frc * 0.5 + vec3(0.85, 0.9, 1.0) * smoothstep(0.55, 0.75, ru3) * smoothstep(0.95, 0.8, ru3) * 0.18;
      c += vec3(1.0) * (pow(max(0.0, dot(rr3, uLK)), 400.0) * 3.0 + pow(max(0.0, dot(rr3, uLK)), 40.0) * 0.35 + smoothstep(0.95, 0.985, dot(rr3, uLS)) * 0.35) + vec3(1.0) * smoothstep(0.075, 0.045, length(vec2(L.y + 0.3, L.z - 0.32))) * 1.1 + vec3(1.0) * smoothstep(0.04, 0.02, length(vec2(L.y + 0.15, L.z - 0.42))) * 0.6;
      c = c * front + vec3(0.3, 0.35, 0.5) * (1.0 - front); c += vec3(1.0) * fl2 * 0.3; c = mix(c, vec3(0.05), dead * 0.85);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 1084) { float rq = length(L.xz), ap = clamp(uSpill, 0.0, 1.0); if (rq < ap) discard;
      float ang = atan(L.z, L.x) + uWear * 6.2832, u2 = (rq - ap) / max(0.01, 1.0 - ap), bl = fract((ang / 6.2832) * 7.0 + u2 * 0.9), seam = smoothstep(0.04, 0.0, min(bl, 1.0 - bl));
      a = mix(vec3(0.55, 0.62, 0.84), vec3(0.78, 0.84, 0.98), bl * 0.6 + 0.2 * vn(L.xz * 7.0)); rg = 0.3; cc = 0.4; cvv = seam * 0.9; emi += vec3(0.7, 0.8, 1.0) * smoothstep(0.08, 0.0, rq - ap) * (0.4 + 0.6 * gl); }
    /* (v476b HB) 1080 moonstone crystal cut in facets (six round its axis: each face's own flat normal, a sparkle of its own) */
    if (id == 1080) { float fq = 0.0; if (uLow < 0.5) { float fa = atan(NL.y, NL.x), sec = 1.0472, rxy = length(NL.xy); fq = (floor(fa / sec) + 0.5) * sec; vec3 nf = normalize(vec3(cos(fq) * rxy, sin(fq) * rxy, NL.z)), nw = normalize(uM0 * nf.x + uM1 * nf.y + uM2 * nf.z); if (dot(nw, uV) > 0.0) { n = nw; ndv0 = max(0.0, dot(n, uV)); } }
      float fac = vn(vec2(fq * 3.0, floor(L.z * 3.0)) + L.xy * 1.5); a = mix(vec3(0.6, 0.7, 0.94), vec3(0.88, 0.93, 1.0), fac); rg = 0.08; cc = 0.85;
      emi += mix(vec3(0.3, 0.45, 0.95), vec3(0.75, 0.85, 1.0), pow(ndv0, 2.0)) * (0.12 + 0.5 * gl) + vec3(0.6, 0.75, 1.0) * pow(1.0 - ndv0, 3.0) * 0.45 + vec3(1.0) * pow(max(0.0, dot(reflect(-uV, n), uLK)), 50.0) * 0.8; }
    /* (v476b HB) 1081 silver: polished, finely brushed along its form; .6 a pan's inside (a band of engraved glyphs under its rim between
       two fine rules, a rosette at its heart); .8 the beam (gold filigree inlaid along its face: two twining vines and their curls) */
    if (id == 1081) { float br = vn(vec2(dot(L, vec3(0.2, 9.0, 0.3)) * 3.0, L.z * 0.6)), br2 = vn(vec2(dot(L, vec3(0.3, 23.0, 0.5)), L.x * 0.4)), wr = smoothstep(0.6, 0.95, edge);
      met = 0.92; hbM = 1.0; a = mix(vec3(0.84, 0.85, 0.87), vec3(0.95, 0.95, 0.96), br * 0.4 + br2 * 0.2 + wr * 0.2); rg = 0.1 + 0.08 * br;   // (v476c HB: neutral silver, lit by the metals' own studio, below)
      if (sub > 0.25 && sub < 0.35) { float an = atan(L.y, L.x), ci = floor(an / 6.2832 * 24.0), cu = fract(an / 6.2832 * 24.0), cv = (L.z + 0.22) / 0.18, h1 = fract(sin(ci * 12.9898) * 43758.5), h2 = fract(sin(ci * 78.233) * 12345.6), inb = step(0.0, cv) * step(cv, 1.0);
        float g = (smoothstep(0.06, 0.0, abs(cu - 0.5)) * step(0.3, h1) + smoothstep(0.07, 0.0, abs(cv - 0.25 - 0.5 * h2)) * step(0.2, cu) * step(cu, 0.8) + smoothstep(0.06, 0.0, abs(cu - cv)) * step(0.55, h2) + smoothstep(0.07, 0.0, abs(length(vec2(cu - 0.5, cv - 0.5)) - 0.22)) * step(h1, 0.3)) * inb * step(0.12, cu) * step(cu, 0.88);
        float rule = smoothstep(0.012, 0.0, abs(L.z + 0.235)) + smoothstep(0.012, 0.0, abs(L.z + 0.025)), ros = smoothstep(0.06, 0.0, abs(fract(an / 6.2832 * 12.0) - 0.5) * length(L.xy)) * smoothstep(0.75, 0.3, length(L.xy)) * step(L.z, -0.5);
        cvv += min(1.0, g + rule + ros) * 0.6; a = mix(a, a * 0.75, min(1.0, g + rule)); hbS = 0.6; }
      if (sub > 0.35) { float x = L.x, z = L.z, w5 = 0.075 * sin(x * 5.0), v1 = abs(z - w5), v2 = abs(z + w5), cx = (floor(x * 5.0 / 3.1416) + 0.5) * 3.1416 / 5.0, sg = mod(floor(x * 5.0 / 3.1416), 2.0) * 2.0 - 1.0, crl = abs(length(vec2(x - cx, z - sg * 0.12)) - 0.045);
        float fil = smoothstep(0.012, 0.004, min(min(v1, v2), crl)) * step(0.0, L.y) * smoothstep(0.98, 0.6, abs(x) / 5.0 + 0.0); a = mix(a, vec3(1.0, 0.76, 0.32), fil); rg = mix(rg, 0.18, fil); emi += vec3(1.0, 0.8, 0.4) * fil * 0.08; hbTan = normalize(uM0); hbS = 0.75 + 0.5 * vn(vec2(L.x * 3.0, L.z * 60.0 + L.y * 40.0)); } }   // (v476c HB: the beam brushed along its length)
    /* (v476b HB) 1082 gold: warm, polished, darker in its recesses; .3 a knurled collar; .6 a pan's rim (a running band of engraved chevrons) */
    if (id == 1082) { float br = vn(L.xy * 12.0 + L.z * 7.0); met = 1.0; hbM = 1.0; a = mix(vec3(1.0, 0.74, 0.3), vec3(1.0, 0.84, 0.45), br * 0.5); rg = 0.12 + 0.07 * br;
      float rec = 1.0 - smoothstep(-0.2, 0.7, dot(n, uUP) * 0.5 + ndv0 * 0.6); cvv += rec * 0.35; emi += vec3(1.0, 0.8, 0.38) * 0.05 * gl;   // (v476c HB: gold by its own reflections; darker in its recesses)
      if (sub > 0.35) { float an = atan(L.y, L.x), ch = abs(fract(an / 6.2832 * 72.0 + abs(L.z) * 2.0) - 0.5); cvv += smoothstep(0.12, 0.04, ch) * 0.55; }
      if (sub > 0.15 && sub < 0.25) { float kn = abs(fract(atan(L.z, L.y) / 6.2832 * 40.0) - 0.5); cvv += smoothstep(0.15, 0.05, kn) * 0.4; } }
    /* (v476b HB) 1085 an armillary ring of polished silver (vA.y round it; its turn in uSpill): on its outer face a band of constellations
       (three stars a cell and the lines between them; one cell in three lit, uGlow), rivets between the cells, gold inlay lines either side,
       degree ticks engraved beyond them (every tenth long) */
    if (id == 1085) { float u = fract(edge + uSpill / 6.2832), ca = ao * 1.25 /* (its band flattened, 20zla: vA.z across it -1..1) */, aca = abs(ca), br = vn(vec2(u * 700.0, ca * 3.0));
      /* (v476c HB) neutral polished silver by the metals' own studio (below): brushed along the band (hbTan, its streaks hbS), grooves
         darker with bright edges (hbEd), the gold inlay true gold */
      met = 0.9; hbM = 1.0; a = mix(vec3(0.88, 0.89, 0.9), vec3(0.96, 0.96, 0.97), br * 0.4); rg = 0.08 + 0.06 * br; cc = 0.4;
      { vec3 tl = normalize(vec3(-L.y, L.x, 0.0) + vec3(1e-5)); hbTan = normalize(uM0 * tl.x + uM1 * tl.y + uM2 * tl.z); hbS = 0.55 + 0.9 * vn(vec2(u * 9.0, ca * 70.0)) * (0.7 + 0.3 * vn(vec2(u * 2.0, ca * 9.0))); }
      float il = smoothstep(0.11, 0.05, abs(aca - 0.95)); a = mix(a, vec3(1.0, 0.76, 0.32), il); rg = mix(rg, 0.13, il); hbS = mix(hbS, 1.0, il);
      float tc = fract(u * 72.0), td = min(tc, 1.0 - tc), maj = step(fract(u * 12.0 + 0.007), 0.014), tb = step(1.06, aca) * step(aca, mix(1.2, 1.6, maj)), tick = smoothstep(0.12, 0.0, td) * tb; cvv += tick * 0.9; hbEd += (smoothstep(0.2, 0.1, td) - smoothstep(0.12, 0.04, td)) * tb;
      float ci = floor(u * 18.0), cu = fract(u * 18.0) * 2.2, cvb = ca / 0.82, lit = step(mod(ci, 3.0), 0.5), st = 0.0, ln = 0.0; vec2 p0 = vec2(0.0);
      for (int k = 0; k < 3; k++) { float fk = float(k), hx = fract(sin((ci + fk * 7.1) * 12.9898) * 43758.5), hy = fract(sin((ci + fk * 3.7) * 78.233) * 12345.6); vec2 pk = vec2(0.3 + 1.6 * (fk + hx) / 3.0, -0.5 + 1.0 * hy), w2 = vec2(cu, cvb); st = max(st, smoothstep(0.14, 0.07, length(w2 - pk)));
        if (k > 0) { vec2 dq = pk - p0, wq = w2 - p0; float tq = clamp(dot(wq, dq) / max(dot(dq, dq), 1e-4), 0.0, 1.0), dl = length(wq - dq * tq); ln = max(ln, smoothstep(0.05, 0.02, dl)); hbEd = max(hbEd, (smoothstep(0.075, 0.05, dl) - smoothstep(0.05, 0.03, dl)) * step(aca, 0.85)); } p0 = pk; }
      float gb = step(aca, 0.85) * smoothstep(0.45, 0.75, abs(NL.z)), riv = smoothstep(0.11, 0.06, length(vec2(min(fract(u * 18.0), 1.0 - fract(u * 18.0)) * 2.2, ca * 0.9))); st *= gb; ln *= gb; hbEd *= mix(1.0, gb, step(aca, 0.85));
      cvv += ln * 0.8 + st * (1.0 - lit) * 0.7; emi += vec3(0.85, 0.92, 1.05) * st * lit * (0.6 + 0.8 * gl) + vec3(0.6, 0.75, 1.0) * ln * lit * (0.15 + 0.25 * gl) + vec3(0.4, 0.55, 1.0) * 0.05 * gl;
      a = mix(a, vec3(0.97, 0.96, 0.94), riv); hbS = mix(hbS, 1.0, riv); hbEd += riv * 0.3; }
    /* (v476b HB) 1086 a chain; .5 its links (geometry): polished silver */
    if (id == 1086) { if (sub > 0.2) { met = 1.0; hbM = 1.0; a = vec3(0.9, 0.9, 0.92); rg = 0.12; cc = 0.3; } else { float f = fract(edge * max(1.0, uSpill) / 0.14), lk = sin(f * 3.1416); met = 1.0; a = vec3(0.72, 0.75, 0.84) * (0.45 + 0.55 * lk); rg = 0.3; cvv = (1.0 - lk) * 0.6; } }
    /* YLTH-MORA 1095 the bell's glass (local: x across, y toward the viewer, z up from the rim: pearl and teal, see-through by its item's alpha, fresnel-bright at its edge; silver veins down from the crown and two rings round it; uSpill the beat's wave 0 crown .. 1 rim, uGlow the beat, uWear the eclipse's dark), 1096 its inner glass (dark teal, deeper toward the rim, lit from within: uGlow), 1097 the black sun (a dark disc, its thin bright rim, uSpill 0..3 gold cracks, uGlow its corona's light), 1098 pearl (the rim, the lappets, the eye-pearls' shells), 1099 an eye (copies, YUG3.dirAtt: a slit pupil; uKind 1 gold in an eclipse), 1100 tendril skin (vA.y round, vA.z along: blue-teal, a silver vein, pearl nodules; uWear 0.8 an attack tendril); (v476b HB) 1101 a raised rib, 1102 its organs and canals. Sub-materials stay under +0.5 (id = int(vA.x + 0.5)) */
    /* (v476b HB) 1095 thick glass: its outer surface pale pearl-teal, its inner one (the far half seen from inside) deeper teal and darker;
       a thin-film sheen at grazing angles (teal, violet, gold); fine growth lines round it between the ribs (1101, geometry); a soft
       moving net of caustic light; the black sun's light scattered in the glass round the disc (never over it: uKind the sun's height);
       the beat's wave running down; clear at its middle, thickening toward its edge */
    if (id == 1095) { vec3 gO = vec3(L.x / 92.0, L.y / 7.95, L.z / 60.8); float hz = clamp(L.z / 7.8, 0.0, 1.0), dk = clamp(uWear, 0.0, 1.0), inner = step(dot(uM0 * gO.x + uM1 * gO.y + uM2 * gO.z, uV), 0.0) /* v476c HB: from the dome's true outward normal (its built one points in) */, fr = pow(1.0 - ndv0, 2.4), th = atan(L.y / 0.3, L.x);
      float gw = abs(lbF(vec2(th * 2.6, hz * 3.4) + 11.0) - 0.5), gw2 = abs(lbF(vec2(th * 6.0, hz * 7.5) + 4.0) - 0.5), grow = (smoothstep(0.02, 0.0, gw) + smoothstep(0.012, 0.0, gw2) * 0.6) * (1.0 - uLow) * smoothstep(1.0, 0.45, hz);   // (v476e HB: the straight growth lines gone: fine wandering capillaries between the veins)
      float wv = exp(-((1.0 - hz) - uSpill) * ((1.0 - hz) - uSpill) / 0.01) * clamp(gl, 0.0, 1.0);
      vec2 cq = vec2(th * 2.2, hz * 5.0); float c1 = vn(cq * 1.7 + vec2(tt * 0.12, -tt * 0.07)), c2 = vn(cq * 2.3 - vec2(tt * 0.09, tt * 0.11) + 3.1), cau = pow(smoothstep(0.7, 0.99, 1.0 - abs(c1 - c2) * 2.2), 4.0) * smoothstep(0.15, 0.6, hz) * (1.0 - uLow * 0.6) * 0.6;
      float dd = length(vec2(L.x, L.z - uKind)) / 2.3, sct = smoothstep(1.0, 1.3, dd) * exp(-max(dd - 1.0, 0.0) * 1.4) * (1.0 - inner);
      float hf = fract(ndv0 * 1.7 + hz * 0.8 + 0.15 * vn(vec2(th * 2.0, hz * 3.0))); vec3 irid = vec3(0.62, 0.7, 0.78) + vec3(0.38, 0.3, 0.28) * cos(6.2832 * (hf + vec3(0.55, 0.35, 0.15)));
      vec3 c = mix(mix(vec3(0.36, 0.66, 0.74), vec3(0.95, 0.96, 1.0), fr), mix(vec3(0.1, 0.32, 0.42), vec3(0.36, 0.6, 0.7), fr), inner) * (0.55 + 0.45 * fr) * (1.0 - dk * 0.5);
      c += irid * fr * 0.6 * (1.0 - inner * 0.6) + vec3(0.3, 0.95, 0.9) * grow * 0.32 * (1.0 - dk * 0.7) + vec3(0.9, 1.0, 1.05) * cau * 0.4 * (1.0 - dk * 0.7) + vec3(1.0, 0.86, 0.55) * sct * 0.3 * (1.0 - dk * 0.4) + vec3(0.9, 0.95, 1.1) * wv * 0.45;
      /* (v476c HB) a wet, living skin: a clear coat (a crisp key glint and a tighter one), two crisp highlight shapes on its front like the
         2D's (one long on its upper left, one small on its right) and a broad soft sheen band, a strong fresnel rim; a faint bioluminescent
         teal glow from within, strongest round the rim, breathing with it (frameOf's beat: sin(bt 0.9)) */
      vec3 rr3 = reflect(-uV, n); float kd = max(0.0, dot(rr3, uLK)), sp3 = pow(kd, 90.0) * 1.2 + pow(kd, 600.0) * 2.5, sp4 = pow(kd, 10.0);
      float ex = L.x + 3.6 - (L.z - 6.1) * 1.7, ez = L.z - 6.1, e1 = (ex * ex) / 2.4 + (ez * ez) / 0.2, fx2 = L.x - 4.7, fz2 = L.z - 3.9, e2 = (fx2 * fx2) / 0.5 + (fz2 * fz2) / 0.07;
      float hl = (smoothstep(1.0, 0.55, e1) * 0.9 + smoothstep(1.0, 0.5, e2) * 0.75) * step(0.0, L.y) * (1.0 - inner), sheen = pow(max(0.0, dot(rr3, uLS)), 5.0) * 0.3 * (1.0 - inner);
      float br = (0.75 + 0.25 * sin(tt * 0.9)) * (0.55 + 0.6 * clamp(gl, 0.0, 1.5)), bio = (exp(-hz / 0.12) * 1.1 + 0.22 + 0.25 * exp(-(1.0 - hz) / 0.25)) * br * (1.0 - dk * 0.6);   // (v476d HB: stronger, swelling with each heartbeat (uGlow))
      sp3 = max(sp3, hl);
      c += vec3(1.0) * sp3 * 1.25 * (1.0 - inner) + vec3(0.6, 0.72, 0.85) * sp4 * 0.2 + vec3(0.85, 0.93, 1.0) * sheen + vec3(0.7, 0.92, 1.0) * pow(1.0 - ndv0, 3.5) * 0.45 * (1.0 - inner) + uRim * 0.35 * pow(1.0 - ndv0, 3.0) * max(0.0, dot(n, uLR) + 0.4);
      c += vec3(0.25, 0.88, 0.86) * bio * 0.55; c = mix(c, vec3(0.05), dead * 0.8) + vec3(1.0) * fl2 * 0.2;
      float ga = uAlpha * clamp(0.2 + 0.75 * fr + inner * 0.1 + grow * 0.12 + cau * 0.24 + sct * 0.12 + sp3 + sheen * 0.5 + bio * 0.1 + wv * 0.3, 0.0, 1.0);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * ga, ga); return; }
    /* (v476b HB) 1096 the inner glass: faint branching veins, the sun's light round it (uKind its height) */
    if (id == 1096) { float hz = clamp(L.z / 7.3, 0.0, 1.0), dk = clamp(uWear, 0.0, 1.0), th = atan(L.y / 0.3, L.x); vec3 c = mix(vec3(0.12, 0.28, 0.38), vec3(0.34, 0.53, 0.66), hz) * (1.0 - dk * 0.4) + vec3(0.3, 0.75, 0.8) * (0.08 + 0.25 * gl) * (1.0 - hz) + vec3(0.5, 0.8, 0.9) * pow(1.0 - ndv0, 3.0) * 0.25;
      float vein = smoothstep(0.03, 0.0, abs(lbF(vec2(th * 3.0, hz * 4.0)) - 0.5)) * (1.0 - hz * 0.5), dd = length(vec2(L.x, L.z - uKind)) / 2.3, hal = exp(-max(dd - 1.0, 0.0) * 1.5) * smoothstep(0.9, 1.08, dd);
      c += vec3(0.5, 0.85, 0.9) * vein * 0.2 + vec3(1.0, 0.85, 0.5) * hal * 0.28 * (1.0 - dk * 0.4);
      c = mix(c, vec3(0.04), dead * 0.6); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    /* (v476b HB) 1101 a rib: raised silver-glass, glossy, catching the key; the beat's wave running down it (.2 behind: dimmer; .4 a ring) */
    if (id == 1101) { float hzr = clamp(L.z / 7.8, 0.0, 1.0), bk = step(0.1, sub) * step(sub, 0.3), wv = exp(-((1.0 - hzr) - uSpill) * ((1.0 - hzr) - uSpill) / 0.008) * clamp(gl, 0.0, 1.0) * step(sub, 0.3);
      a = vec3(0.8, 0.87, 0.95) * (1.0 - clamp(uWear, 0.0, 1.0) * 0.4); rg = 0.08; cc = 1.0; met = 0.5; emi += vec3(0.85, 0.95, 1.1) * wv * 1.2 + vec3(0.5, 0.82, 0.92) * pow(1.0 - ndv0, 2.0) * 0.22;
      emi += vec3(0.3, 0.92, 0.9) * (0.3 + 0.45 * smoothstep(0.5, 0.0, hzr)) * (0.75 + 0.25 * sin(tt * 0.9)) * (0.6 + 0.5 * clamp(gl, 0.0, 1.5)) /* v476d HB: stronger, with the heartbeat */ * (1.0 - clamp(uWear, 0.0, 1.0) * 0.6) + vec3(1.0) * pow(max(0.0, dot(reflect(-uV, n), uLK)), 200.0) * 1.2;   // (v476c HB: a faint living teal glow along it, breathing; a wet glint)
      if (bk > 0.5) { a *= 0.5; emi *= 0.4; } if (sub > 0.3) { a *= 0.72; emi *= 0.6; } }
    /* (v476b HB) 1102 its organs: milky lobes, pink and teal, lit from within (uGlow the beat); .5 a canal: a faint teal line */
    if (id == 1102) { float can = step(0.2, sub), fr = pow(1.0 - ndv0, 1.5), mot = vn(L.xz * 2.5 + L.y + tt * 0.1), dk = clamp(uWear, 0.0, 1.0);
      vec3 c = mix(mix(vec3(1.0, 0.68, 0.86), vec3(0.72, 0.98, 0.98), mot) * (0.6 + 0.4 * gl) + vec3(1.0, 0.86, 0.92) * fr * 0.55, vec3(0.45, 0.8, 0.88) * (0.5 + 0.4 * gl), can) * (1.0 - dk * 0.5);
      float cpl = exp(-pow((1.0 - clamp(L.z / 7.3, 0.0, 1.0)) - 0.15 - (uSpill - 0.45) * 1.3, 2.0) / 0.006) * can; c += vec3(0.35, 1.0, 0.95) * cpl * 1.3 * (1.0 - dk);   // (v476d HB: the heartbeat's light running down the canals)
      c = mix(c, vec3(0.04), dead * 0.7); float ga = uAlpha * clamp(mix(0.55, 0.3, can) + fr * 0.4 + cpl * 0.5, 0.0, 1.0); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * ga, ga); return; }
    /* (v476d HB) 1103 THE HEART: translucent living flesh lit from within: deep teal membrane, branching veins (dark, their light rising
       on each beat), mottling; the light (uGlow) brightest where the tissue is thin (facing the viewer, off the folds: vA.y the fold),
       dark in the folds; a wet clear sheen; in the eclipse (uWear) its light dies, it goes near-black, a bright corona at its silhouette;
       uSpill 0..3 the moonpearls' gold cracks */
    if (id == 1103) { float dkh = clamp(uWear, 0.0, 1.0), fold = clamp(edge, 0.0, 1.0), lt = clamp(gl, 0.0, 3.0) * (1.0 - dkh); vec3 p = L;
      float v1 = lbF(p.xz * 2.4 + p.y * 1.3 + 3.0), v2 = lbF(p.xy * 3.4 - p.z * 1.7 + 7.0), v3 = lbF(p.yz * 5.5 + p.x * 2.0 + 1.0);
      float vein = max(max(smoothstep(0.045, 0.0, abs(v1 - 0.5)), smoothstep(0.03, 0.0, abs(v2 - 0.5)) * 0.8), smoothstep(0.022, 0.0, abs(v3 - 0.5)) * 0.55);
      float mot = vn(p.xz * 5.0 + p.y * 3.0), mot2 = vn(p.xy * 11.0 + p.z * 7.0), thin = (1.0 - fold) * (0.45 + 0.55 * pow(ndv0, 0.8)) * (0.7 + 0.3 * mot);
      vec3 flesh = mix(vec3(0.04, 0.16, 0.2), vec3(0.1, 0.34, 0.38), mot) * (0.9 + 0.2 * mot2);
      vec3 core = mix(vec3(0.1, 0.75, 0.78), vec3(0.7, 1.15, 1.05), smoothstep(0.45, 0.95, thin));
      vec3 c = flesh * (0.35 + 0.55 * max(0.0, dot(n, uLK))) * (uAmb * 0.45 + 0.3) + core * (1.0 - exp(-lt * 0.85)) * (0.12 + pow(thin, 1.4) * 1.35);   // (its light compressed, so the beat swells it without washing the folds out)
      c = mix(c, vec3(0.02, 0.04, 0.1) + vec3(0.25, 0.9, 0.85) * lt * 0.22, vein * 0.75);
      c *= 1.0 - fold * 0.8; c += vec3(0.95, 0.5, 0.65) * lt * smoothstep(0.75, 1.0, thin) * 0.12;   // (the thinnest tissue glows warmer)
      c = mix(c, vec3(0.012, 0.012, 0.024) * (0.7 + 0.6 * mot), dkh * 0.94);
      vec3 rh = reflect(-uV, n); float kdh = max(0.0, dot(rh, uLK)); c += vec3(1.0) * (pow(kdh, 140.0) * 1.5 + pow(kdh, 16.0) * 0.12) * (1.0 - dkh * 0.5) + vec3(0.55, 0.95, 1.0) * pow(1.0 - ndv0, 3.0) * 0.35 * (1.0 - dkh);
      c += vec3(1.25, 1.1, 0.8) * smoothstep(0.88, 0.99, 1.0 - ndv0) * dkh * 1.1;
      vec3 d0 = normalize(p + vec3(1e-4)); float ck = 0.0; for (int k = 0; k < 3; k++) { if (float(k) >= uSpill) break; float fk = float(k), a0 = -1.5708 + (fk - 1.0) * 1.9, an = atan(d0.z, d0.x), da = abs(mod(an - a0 + 3.1416 + 0.4 * (vn(d0.xz * 4.0 + fk) - 0.5), 6.2832) - 3.1416); ck = max(ck, smoothstep(0.08, 0.02, da) * step(0.0, d0.y)); }
      c += vec3(1.4, 1.2, 0.7) * ck; c = mix(c, vec3(0.03), dead * 0.5) + vec3(1.0) * fl2 * 0.25; gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    /* (v476d HB) 1104 living flesh (the band round the rim; .1 the lids; .2 the eye sockets): soft translucent flesh, pale pink-grey to
       teal, fine veins, folds and wrinkles, a wet clear coat, warm where it is thin; a faint teal glow from within (uGlow) */
    if (id == 1104) { float w = vn(L.xy * 7.0 + L.z * 5.0 + 3.0), w2 = vn(L.yz * 19.0 + L.x * 11.0), wrk = 0.5 + 0.5 * sin(dot(L, vec3(9.0, 23.0, 17.0)) + 4.0 * vn(L.xz * 2.5)), lin = smoothstep(0.82, 0.97, wrk) * (0.5 + 0.5 * w2);
      float vein = max(smoothstep(0.022, 0.0, abs(lbF(L.xz * 1.9 + L.y * 2.3 + 3.0) - 0.5)), smoothstep(0.016, 0.0, abs(lbF(L.xy * 4.0 + 5.0) - 0.5)) * 0.6), dkf = clamp(uWear, 0.0, 1.0);
      a = mix(vec3(0.78, 0.48, 0.53), vec3(0.42, 0.62, 0.64), 0.3 * clamp(0.5 + 0.5 * sin(L.x * 0.55 + w * 2.0), 0.0, 1.0)) * (0.85 + 0.22 * w);
      float tf = smoothstep(0.55, 0.95, sin(L.x * 13.0 + 2.5 * vn(L.xz * 3.0 + 1.0))) * step(sub, 0.05), tfe = smoothstep(0.2, 0.55, sin(L.x * 13.0 + 2.5 * vn(L.xz * 3.0 + 1.0)) ) * (1.0 - tf) * step(sub, 0.05);   // (transverse folds of the band, their crests lit)
      if (sub > 0.05 && sub < 0.15) a = mix(a, vec3(0.82, 0.5, 0.55), 0.5);   // (the lids: pinker, thinner)
      a = mix(a, vec3(0.55, 0.18, 0.28), vein * 0.4); cvv += lin * 0.5 + tf * 0.55; rg = 0.3; cc = 0.6;
      emi += vec3(1.0, 0.42, 0.4) * pow(1.0 - ndv0, 1.4) * 0.3 * (1.0 - dkf * 0.6) + vec3(0.3, 0.9, 0.88) * (0.03 + 0.06 * clamp(gl, 0.0, 2.0)) * (1.0 - dkf * 0.7) + a * tfe * 0.05; }
    /* (v476d HB) 1105 a vessel from the heart (sub/0.4 along it, from the heart out): translucent teal, the heartbeat's light (uSpill, the
       seconds since the beat: a double thump) running out along it; dark in the eclipse */
    if (id == 1105) { float al = clamp(sub / 0.4, 0.0, 1.0), sv = uSpill, dkv = clamp(uWear, 0.0, 1.0), pl = exp(-pow((al - (sv - 0.08) * 1.8) / 0.12, 2.0)) + 0.7 * exp(-pow((al - (sv - 0.31) * 1.8) / 0.12, 2.0));
      a = mix(vec3(0.1, 0.3, 0.36), vec3(0.22, 0.5, 0.55), vn(L.xz * 4.0 + L.y)) * (1.0 - dkv * 0.7); rg = 0.22; cc = 0.85;
      emi += vec3(0.3, 1.0, 0.95) * (0.14 + 1.1 * pl) * (1.0 - dkv) * (1.0 - al * 0.35) + vec3(0.4, 0.9, 0.95) * pow(1.0 - ndv0, 2.0) * 0.3 * (1.0 - dkv); }
    /* (v476e HB) 1106 a glowing vein (sub/0.45 its distance from the heart): teal-aqua light, a bright core and soft edges (the tube's
       facing), breathing; the heartbeat's double pulse (uSpill, the seconds since the beat) running out along it; uKind 1 a deeper one
       (dimmer); dark in the eclipse (uWear) */
    if (id == 1106) { float dn = clamp(sub / 0.45, 0.0, 1.0), sv = uSpill, dkv = clamp(uWear, 0.0, 1.0), deep = clamp(uKind, 0.0, 1.0);
      float pl = exp(-pow((dn - (sv - 0.08) * 1.5) / 0.08, 2.0)) + 0.7 * exp(-pow((dn - (sv - 0.31) * 1.5) / 0.08, 2.0)), core = pow(ndv0, 1.6), bre = 0.78 + 0.22 * sin(tt * 0.9 + dn * 2.0);
      float lv = (0.95 * bre + 1.7 * pl) * (0.75 + 0.3 * clamp(gl, 0.0, 1.5)) * (1.0 - dkv * 0.8) * (1.0 - deep * 0.3);
      vec3 c = mix(vec3(0.18, 0.85, 0.85), vec3(0.85, 1.35, 1.25), core * min(1.0, 0.35 + 0.45 * lv)) * lv; c = mix(c, vec3(0.04), dead * 0.8) + vec3(1.0) * fl2 * 0.2;
      float gc = uAlpha * (0.3 + 0.7 * core), ga = gc * mix(0.5, 0.85, dkv);   // (light added: its colour over a thin cover, so it glows through the glass)
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * gc, ga); return; }
    if (id == 1097) { /* v476 HB-fix: a BLACK sun (as the 2D's): near-black, no light of its own; its corona a thin white-gold edge (from the local disc, the item's squash leaves the normals unreliable), a crack line down it; uGlow > 0.75 the eclipse's stronger rim */
      vec3 d0 = normalize(L + vec3(0.0001)); float rr = length(vec2(d0.x, (0.32 * d0.y - d0.z) / 1.05)) /* v476b HB: its radius as the screen sees it (y - z), so its rim is even all round */, rimL = smoothstep(0.92, 0.995, rr) * 1.25 /* v476b HB: thinner, brighter */, ek = clamp(gl - 0.75, 0.0, 1.5);
      float crk = smoothstep(0.035, 0.0, abs(d0.x - 0.05 - 0.07 * sin(d0.z * 7.0 + 1.3) - 0.03 * sin(d0.z * 19.0))) * smoothstep(0.97, 0.6, rr) * step(0.0, d0.y);
      /* (v476b HB) the crack jagged, four branches off it tapering out; a faint granular darkness; the 2D's cold sheen at its upper left */
      { float y0 = d0.z, mn = abs(d0.x - 0.05 - 0.07 * sin(y0 * 7.0 + 1.3) - 0.03 * sin(y0 * 19.0) - 0.025 * (vn(vec2(y0 * 16.0, 1.7)) - 0.5)); crk = smoothstep(0.03, 0.0, mn) * smoothstep(0.97, 0.6, rr) * step(0.0, d0.y); }
      float brn = 0.0; for (int k = 0; k < 4; k++) { float fk = float(k), zk = -0.55 + fk * 0.36, sg = mod(fk, 2.0) * 2.0 - 1.0; vec2 a0 = vec2(0.05 + 0.07 * sin(zk * 7.0 + 1.3) + 0.03 * sin(zk * 19.0), zk), dr = normalize(vec2(sg, 0.35 - fk * 0.15)), pq = d0.xz - a0; float tq = clamp(dot(pq, dr), 0.0, 0.3 + 0.05 * fk), dq = length(pq - dr * tq + vec2(0.0, 0.012 * sin(tq * 40.0 + fk))); brn = max(brn, smoothstep(0.018, 0.0, dq) * (1.0 - tq / (0.36 + 0.05 * fk))); }
      brn *= step(0.0, d0.y) * smoothstep(0.97, 0.7, rr);
      vec3 c = vec3(0.014, 0.014, 0.026) * (0.7 + 0.6 * vn(d0.xz * 11.0)) + vec3(0.07, 0.08, 0.15) * exp(-((d0.x + 0.35) * (d0.x + 0.35) / 0.05 + (d0.z - 0.4) * (d0.z - 0.4) / 0.015)) + vec3(1.25, 1.1, 0.8) * rimL * (0.75 + 0.55 * ek) + vec3(0.85, 0.78, 0.6) * (crk * 0.55 + brn * 0.38);
      float ck = 0.0; for (int k = 0; k < 3; k++) { if (float(k) >= uSpill) break; float fk = float(k), a0 = -1.5708 + (fk - 1.0) * 1.9, an = atan(d0.z, d0.x), da = abs(mod(an - a0 + 3.1416 + 0.4 * (vn(d0.xz * 4.0 + fk) - 0.5), 6.2832) - 3.1416); ck = max(ck, smoothstep(0.08, 0.02, da) * step(0.0, d0.y) * smoothstep(0.98, 0.5, ndv0 * 0.0 + abs(d0.y))); }
      c += vec3(1.4, 1.2, 0.7) * ck; c = mix(c, vec3(0.03), dead * 0.5); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    /* (v476b HB) 1099 an eye (as the 2D's eye-pearls): a pearly white with a pink lid-shadow at its edge, a moonstone iris (gold in an
       eclipse: uKind) of fine fibres, its dark limbal ring, a vertical slit pupil, a wet glint and a soft second one */
    if (id == 1099) { float lx = edge * 2.0 - 1.0, inst = floor((ao + 0.01) * 0.25), loc = ao - inst * 4.0, ly = loc / 3.8 * 2.0 - 1.0, gold = step(0.5, uKind), rad = sqrt(max(0.0, 1.0 - lx * lx)) * step(0.0, lx) + step(lx, 0.0);
      float irm = smoothstep(0.58, 0.53, rad), ph = asin(clamp(ly / max(rad, 0.001), -1.0, 1.0)), fib = 0.72 + 0.28 * sin(ph * 26.0 + 5.0 * vn(vec2(ph * 4.0, rad * 9.0)));
      vec3 ir = mix(mix(vec3(0.28, 0.42, 0.82), vec3(0.72, 0.86, 1.12), smoothstep(0.55, 0.08, rad)), mix(vec3(0.85, 0.48, 0.1), vec3(1.2, 1.0, 0.52), smoothstep(0.55, 0.08, rad)), gold) * fib * (0.8 + 0.4 * gl);
      ir = mix(ir, mix(vec3(0.05, 0.07, 0.18), vec3(0.3, 0.14, 0.02), gold), smoothstep(0.42, 0.55, rad) * 0.65);
      float pup = smoothstep(0.09, 0.055, abs(ly)) * smoothstep(0.5, 0.4, rad) * step(0.0, lx);
      vec3 scl = mix(vec3(0.98, 0.96, 0.99), vec3(0.88, 0.74, 0.86), smoothstep(0.72, 1.0, rad)) * (0.65 + 0.35 * max(0.0, dot(n, uLK))) * (uAmb * 0.5 + 0.48);
      /* (v476c HB) more real: a finer second scale of fibres, pale flecks round a collarette, a deep pupil with a lit edge, faint veins at the
         white's edge, a wet cornea (a sharp glint, a soft window, a fresnel sheen) */
      float f2 = vn(vec2(ph * 70.0, rad * 6.0)), coll = exp(-(rad - 0.17) * (rad - 0.17) / 0.0012) * step(0.0, lx), flk = smoothstep(0.72, 0.9, vn(vec2(ph * 34.0, rad * 30.0))) * smoothstep(0.32, 0.12, rad);
      ir *= 0.8 + 0.35 * f2; ir = mix(ir, mix(vec3(0.85, 0.9, 1.1), vec3(1.25, 1.1, 0.7), gold), (coll * 0.35 + flk * 0.45) * irm);
      float vein = smoothstep(0.04, 0.0, abs(vn(vec2(ph * 5.0, rad * 4.0)) - 0.5)) * smoothstep(0.75, 0.95, rad) * step(0.0, lx); scl = mix(scl, scl * vec3(1.0, 0.62, 0.66), vein * 0.5);
      vec3 c = mix(scl, ir, irm); c = mix(c, vec3(0.01, 0.01, 0.03), pup) + ir * irm * gold * 0.35 * gl; c += ir * smoothstep(0.03, 0.0, abs(abs(ly) - 0.09)) * smoothstep(0.5, 0.4, rad) * 0.3 * (1.0 - pup);
      c *= 1.0 - smoothstep(0.0, 0.6, ly) * smoothstep(0.55, 1.0, rad) * 0.2;
      vec3 rr3 = reflect(-uV, n); c += vec3(1.0) * (pow(max(0.0, dot(rr3, uLK)), 500.0) * 3.0 + pow(max(0.0, dot(rr3, uLK)), 60.0) * 0.4 + pow(max(0.0, dot(rr3, uLK)), 10.0) * 0.08) + vec3(0.8, 0.88, 1.0) * pow(1.0 - ndv0, 4.0) * 0.4 + vec3(0.9, 0.95, 1.0) * smoothstep(0.92, 0.97, dot(rr3, uLS)) * 0.25; c = mix(c, vec3(0.05), dead * 0.85); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    /* (v476b HB) 1098 pearl: nacre: a pearly white with a pink-green iridescence turning with the view and a faint ripple, a clear coat,
       a sharp highlight */
    if (id == 1098) { float nk = vn(L.xy * 7.0 + L.z * 5.0 + sd), rp = 0.5 + 0.5 * sin((L.x * 3.0 + L.y * 5.0 + L.z * 4.0) * 3.0 + nk * 4.0), ir2 = fract(ndv0 * 1.4 + nk * 0.5 + rp * 0.12 + dot(n, vec3(0.3, 0.2, 0.5)) * 0.4);
      vec3 nac = mix(vec3(1.0, 0.7, 0.86), vec3(0.66, 1.0, 0.82), 0.5 + 0.5 * sin(ir2 * 6.2832));
      a = mix(vec3(0.9, 0.88, 0.95), vec3(0.98, 0.95, 1.0), nk * 0.6 + rp * 0.2); a = mix(a, a * nac, 0.22); rg = 0.12; cc = 1.0;
      emi += nac * pow(1.0 - ndv0, 1.6) * 0.34 + vec3(1.0) * pow(max(0.0, dot(n, normalize(uLK + uV))), 240.0) * 1.3; }
    /* (v476b HB) 1100 tendril: translucent jelly, banded along its length (vA.z 0 its root .. 1 its tip), a silver vein down its back,
       its tip glowing, its edges lit; an attack tendril (uWear 0.8) more solid */
    if (id == 1100) { float rd = fract(edge), al2 = ao, vein = smoothstep(0.06, 0.0, abs(rd - 0.25)), fr = pow(1.0 - ndv0, 1.8), tip = smoothstep(0.7, 1.0, al2), at = step(0.7, uWear);
      float bnd = 0.5 + 0.5 * cos(al2 * 6.2832 * 9.0 + 0.6 * sin(rd * 6.2832)), lw = 0.4 + 0.6 * clamp(dot(n, uLK) * 0.5 + 0.5, 0.0, 1.0);
      vec3 c = mix(vec3(0.16, 0.4, 0.52), vec3(0.5, 0.8, 0.9), bnd * 0.45 + 0.2 + 0.25 * vn(vec2(al2 * 22.0, rd * 5.0))) * lw * (uAmb * 0.55 + 0.35);
      c = mix(c, vec3(0.86, 0.92, 1.0) * lw, vein * 0.55) + vec3(0.55, 0.92, 1.0) * fr * 0.5 + vec3(0.6, 1.0, 1.0) * tip * tip * (1.0 + 0.6 * gl) + vec3(0.5, 0.85, 0.95) * 0.06 * gl;
      float tkd = max(0.0, dot(reflect(-uV, n), uLK)), tsp = pow(tkd, 50.0) * 0.6 + pow(tkd, 300.0) * 1.6, tbio = (0.24 + 0.14 * bnd + 0.4 * pow(1.0 - al2, 3.0)) * (0.75 + 0.25 * sin(tt * 0.9 - al2 * 3.0));   /* v476d HB: stronger, brightest at their roots */   // (v476c HB: wet: a clear coat's glints; a faint teal glow along it, its bands pulsing down it)
      /* (v476e HB) the rim's tentacles and the oral arms (not the attack tendrils: uWear 0.8): clear jelly, brighter where thin, faint bands
         and nematocyst dots along them, a glow fading toward the tips, the beat's double pulse running down them (uSpill the seconds since
         it), dark in the eclipse (uKind); the oral arms (+0.2) milky pink-white frills with folds */
      if (at < 0.5) { float oral = step(0.1, sub), ek = clamp(uKind, 0.0, 1.0), pls = exp(-pow((al2 - (uSpill - 0.15) * 1.3) / 0.09, 2.0)) + 0.7 * exp(-pow((al2 - (uSpill - 0.38) * 1.3) / 0.09, 2.0));
        float dots = smoothstep(0.5, 0.15, length(vec2(fract(al2 * 46.0) - 0.5, (fract(rd * 3.0 + floor(al2 * 46.0) * 0.5) - 0.5) * 0.7))) * (1.0 - oral), fold = smoothstep(0.3, 0.9, sin(rd * 6.2832 * 6.0 + al2 * 26.0)) * oral;
        vec3 jc = mix(vec3(0.14, 0.46, 0.55), vec3(0.9, 0.66, 0.86), oral) * lw * (uAmb * 0.45 + 0.35) + mix(vec3(0.4, 0.95, 1.0), vec3(1.0, 0.85, 0.95), oral) * fr * 0.55;
        jc += vec3(0.35, 0.95, 0.92) * ((0.35 + 0.15 * bnd) * pow(1.0 - al2, 1.5) + 1.1 * pls * (1.0 - al2 * 0.5)) * (1.0 - ek * 0.85) + vec3(0.75, 1.0, 1.0) * dots * 0.25 * (1.0 - ek * 0.7) - vec3(0.2, 0.14, 0.16) * fold + vec3(0.9, 0.5, 0.8) * oral * fr * 0.4 * (1.0 - ek * 0.7);
        jc += vec3(1.0) * tsp * (1.0 + oral * 0.3); jc = mix(jc, vec3(0.05), dead * 0.8) + vec3(1.0) * fl2 * 0.2;
        float ja = uAlpha * clamp(0.32 + 0.45 * fr + dots * 0.2 + pls * 0.25 + tsp * 0.5 + fold * 0.2 + oral * 0.1, 0.0, 1.0); gl_FragColor = vec4(vec3(tone(jc.r), tone(jc.g), tone(jc.b)) * ja, ja); return; }
      c += vec3(1.0) * tsp + vec3(0.3, 0.9, 0.9) * tbio + vec3(0.7, 0.95, 1.0) * pow(1.0 - ndv0, 3.0) * 0.3; c = mix(c, vec3(0.05), dead * 0.8) + vec3(1.0) * fl2 * 0.2;
      float ga = uAlpha * clamp(mix(0.5 + 0.4 * fr + vein * 0.25 + tip * 0.3 + tsp * 0.5, 0.95, at * 0.7), 0.0, 1.0); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * ga, ga); return; }
    /* (v476c HB) the Selenarch's metals: real polished metal under a simple procedural studio (a dark floor, two bright horizon bands, a
       soft overhead box, the key's window), Fresnel brightening at grazing angles, an anisotropic highlight along hbTan with its brushed
       streaks, grooves darker with bright edges; the hall's violet only as a rim tint. Neutral, so the silver reads silver, the gold gold */
    if (hbM > 0.5) { float mAO = 1.0, mSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { mAO = occAO(vW, n); mSH = occSH(vW, uLK); }
      vec3 r = reflect(-uV, n); float ru = dot(r, uUP), wb = 1.0 + rg * 12.0, b1 = ru - 0.06, b2 = ru - 0.34;
      vec3 env = mix(vec3(0.2, 0.2, 0.21), vec3(0.52, 0.53, 0.55), smoothstep(-0.7, 0.02, ru)) + vec3(0.92, 0.93, 0.95) * smoothstep(0.45, 0.9, ru) * 0.8 + vec3(0.5) * exp(-(ru + 0.3) * (ru + 0.3) / 0.006) * 0.5 / sqrt(wb);   // (a pale floor bounce band too: the hall's plates)
      env += vec3(1.0) * (exp(-b1 * b1 / (0.0012 * wb)) * 1.25 + exp(-b2 * b2 / (0.0018 * wb)) * 0.6) / sqrt(wb);
      env += vec3(1.0, 0.99, 0.97) * pow(max(0.0, dot(r, uLK)), 70.0 / wb) * 3.2 * mSH;
      vec3 Fr = a + (1.0 - a) * pow(1.0 - ndv0, 5.0);
      vec3 hv = normalize(uLK + uV); float th = dot(hbTan, hv), an = length(hbTan) > 0.5 ? pow(sqrt(max(0.0, 1.0 - th * th)), 110.0) * max(0.0, dot(n, uLK)) * mSH : 0.0;
      vec3 col = env * Fr * (1.0 - rg * 0.6) * (0.8 + 0.2 * hbS) + vec3(1.0, 0.98, 0.95) * an * 1.5 * hbS * a + a * 0.12 * max(0.0, dot(n, uLK));
      col *= 1.0 - min(0.85, cvv * 0.75); col += vec3(1.0, 0.99, 0.96) * clamp(hbEd, 0.0, 1.0) * (0.25 + 0.6 * smoothstep(-0.1, 0.4, ru));
      col += uRim * pow(1.0 - ndv0, 3.0) * max(0.0, dot(n, uLR) + 0.3) * 0.22; col *= mix(1.0, mAO, 0.7);
      col += emi * (1.0 - dead * 0.85) + vec3(1.0, 0.98, 0.95) * fl2 * (0.22 + 0.45 * pow(1.0 - ndv0, 2.0));
      if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.8, 0.8, 0.86) * 0.7, dead * 0.7); }
      gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
    // ---- the shared light (as LB's): the key with soft shadows, the black sky above and the pale regolith's bounce below, the rim from behind
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0) * oSH, wrap = max(0.0, (ndl0 + 0.5) / 1.5) * mix(1.0, oSH, 0.7);
    vec3 key = uAmb, sky = id >= 1080 && id < 1095 ? vec3(0.08, 0.07, 0.2) : vec3(0.05, 0.06, 0.11), gnd = id >= 1080 && id < 1095 ? vec3(0.55, 0.58, 0.72) : vec3(0.5, 0.51, 0.57), ambC = mix(gnd, sky, 0.5 + 0.5 * hm) * (0.5 + 0.5 * occ);
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP);
    vec3 envC = mix(gnd * 0.6, sky * 1.6 + uRim * 0.06, smoothstep(-0.3, 0.45, ru)) + uRim * 0.16 * smoothstep(0.15, 0.5, ru) * (1.0 - smoothstep(0.65, 0.92, ru)) / (1.0 + rg * 4.0) + key * 0.9 * smoothstep(0.85, 0.97, dot(rr, uLS)) / (1.0 + rg * 5.0);
    vec3 F0 = mix(vec3(0.04), a, met), Fr = F0 + (1.0 - F0) * frs * (1.0 - rg * 0.6);
    vec3 col = a * (1.0 - met * 0.85) * (mix(ndl, wrap, 0.35) * key + ambC) + envC * Fr * occ * (0.55 + met * 1.05) / (1.0 + rg * 1.2) + spec * key * mix(vec3(0.07), F0 * 1.5, met);
    if (cc > 0.0) col += cc * (pow(nh, 140.0) * 0.8 * ndl * key + (0.04 + 0.96 * frs) * envC * 0.5) * occ;
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.6 * occ + a * max(0.0, -hm) * gnd * 0.55 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    col += emi * (1.0 - dead * 0.85) + vec3(1.0, 0.98, 0.95) * fl2 * (0.22 + 0.45 * pow(1.0 - ndv0, 2.0));
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.8, 0.8, 0.86) * 0.7, dead * 0.7); }
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</HB-MOON-MAT>*/
  /*<AB-AUR-MAT ids 730..749 (v470 AB: 20z4a-thul-gl.js, 20z5a-nivora-gl.js, 20z6a-ahuul-gl.js, the Pale Aurora's bosses)>*/
  else if (id >= 730 && id <= 749) {   // ---- (v470 AB) Rift 05's bosses, lit by AUR3's passes (the key's colour in uAmb, the aurora's rim in uRim). 730 Thul's cocoon (local: z its axis, +2.05 the crown, x y across, radius 1.32: chalk-white frosted shell, faint silk wraps, five raised navy seams (the mesh's ridges, painted navy), a crown of frost; uSpill its cracks, green light pouring out); 730.2 a shell shard. 731 navy lacquered chitin (a faint aurora sheen; .2 a dark joint; .6 Thul's tail (a swept tube: vA.z its place along it x 14, vA.y round it): ice plates over every other segment, dark joints). 732 black root (.0 a swept leg: vA.y round, vA.z along, fibres and grooves, frost in them; .2 a still piece by its own coordinates). 733 eyes and lights: .0 the cocoon's eye (local x the gaze: a green iris, a slit pupil narrowed by uKind), .2 a compound eye (hex facets), .4 Nivora's eye slit (vA.y along it, vA.z across; its bright core at uSpill), .6 a light (green, by uGlow), .8 a vent (vA.y across, vA.z along). 734 a wing membrane (seen through): uKind 0 / 1 Thul's fore / hind wing (local x y its plane: the 2D wing's own design: ice-blue to aurora green, veins, the eye-spot, a navy border with white dots), 2 Nivora's (vA.z root 0 .. tip 1, vA.y leading 0 .. trailing 1: frozen white to aurora green, veins and cross-veins, the leading rib). 735 ice (.0 a crystal: facet edges in vA.y, .2 a plate). 736 Nivora's head (dark glass). 737 Ahuul's hide (.0 the body: vA.y round it (0 its right side, .25 the back), vA.z snout 0 .. fluke 1: a navy back, a white belly and throat with pleats (lit green by uGlow), the mouth's line, frost; .2 a fin and .4 the fluke by their own coordinates). 738 a tendril (vA.z along it). 739 snow (a cap of it). uGlow2 a blow's flash, uFx the death's fade
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0), fl2 = clamp(uGlow2, 0.0, 1.0);
    vec3 GRN = vec3(0.3, 1.0, 0.68), GRH = vec3(0.72, 1.18, 0.95), ICH = vec3(0.8, 0.92, 1.0), NV = vec3(0.022, 0.05, 0.13);
    // ---- the lights: emissive, flat
    if (id == 733 && sk >= 4) { vec3 c = vec3(0.0); float al = 1.0;
      if (sk == 4) { float x = clamp(edge, 0.0, 1.0), y = abs(ao * 2.0 - 1.0), core = exp(-pow((x - uSpill) / 0.07, 2.0)), lid = smoothstep(1.0, 0.7, y);
        c = mix(vec3(0.22, 0.72, 0.56), vec3(0.82, 1.15, 1.0), 1.0 - y * 0.8) * (0.7 + 0.5 * gl) * lid + vec3(1.4) * core * (1.0 - y * y) * (0.8 + 0.6 * gl); c *= 0.85 + 0.15 * sin(tt * 3.0 + x * 9.0); }
      else if (sk == 6) { c = mix(GRN, vec3(1.25), pow(ndv0, 3.0) * 0.6) * (0.55 + 0.6 * gl); }
      else { float ac = abs(edge * 2.0 - 1.0), core = exp(-ac * ac * 6.0), ends = smoothstep(0.0, 0.2, ao) * smoothstep(1.0, 0.8, ao); c = mix(vec3(0.03, 0.14, 0.15), GRN * (0.45 + 0.8 * gl), core * ends) + GRH * exp(-ac * ac * 40.0) * ends * gl * 0.35; }
      c += vec3(1.0) * fl2 * 0.25; c = mix(c, vec3(0.06, 0.07, 0.08), dead * 0.85);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha * al, uAlpha * al); return; }
    // ---- the membranes: seen through, their own alpha
    if (id == 734) { vec3 c; float al;
      if (uKind < 1.5) { bool hind = uKind > 0.5; vec2 p = L.xy; float rr = length(p - vec2(0.1, 0.0)) / (hind ? 2.4 : 3.2), bd = smoothstep(0.84, 0.9, edge), bi = smoothstep(0.93, 0.97, edge);
        vec3 f0 = vec3(0.17, 0.37, 0.54), f1 = vec3(0.53, 0.72, 0.82), f2 = vec3(0.47, 0.84, 0.7), f3 = vec3(0.72, 0.96, 0.85), f4 = vec3(0.91, 1.0, 0.96);
        c = rr < 0.3 ? mix(f0, f1, rr / 0.3) : rr < 0.62 ? mix(f1, f2, (rr - 0.3) / 0.32) : rr < 0.9 ? mix(f2, f3, (rr - 0.62) / 0.28) : mix(f3, f4, clamp((rr - 0.9) / 0.1, 0.0, 1.0));
        float an = atan(p.y, p.x - 0.05), vein = smoothstep(0.035, 0.0, abs(fract(an * 3.3 + 0.15 * sin(length(p) * 2.0)) - 0.5) * length(p) * 0.45) * smoothstep(0.1, 0.4, length(p)) * (1.0 - bd);
        c = mix(c, NV * 2.2, vein * 0.55);
        vec3 es = hind ? vec3(1.3, -1.0, 0.36) : vec3(2.0, 0.35, 0.48); float er = length(p - es.xy) / es.z;
        if (er < 1.0) c = er < 0.13 ? vec3(1.0) : er < 0.3 ? NV * 1.5 : er < 0.5 ? ICH : er < 0.74 ? GRH * 0.9 : NV * 1.4;
        float sh = 0.75 + 0.25 * sin(tt * 4.0 + (hind ? 1.0 : 0.0) + rr * 3.0);
        vec3 emi = c * (0.4 + 0.45 * gl) * sh + GRN * smoothstep(0.45, 1.0, rr) * (0.25 + 0.45 * gl) * sh;
        float dot2 = smoothstep(0.32, 0.12, length(vec2((fract(ao * 22.0) - 0.5) * 2.2, (edge - 0.875) / 0.03))) * step(0.2, rr);
        c = mix(c, NV * 1.6 + vec3(0.03, 0.05, 0.09) * bi, bd); c = mix(c, vec3(1.0), dot2 * 0.95); emi *= 1.0 - bd * 0.85;
        float ndl = abs(dot(n, uLK)), frs = pow(1.0 - ndv0, 3.0); c = c * (0.55 + 0.75 * ndl) * uAmb * 0.75 + emi + uRim * frs * 0.25 * (1.0 - bd) + vec3(1.0) * pow(max(0.0, dot(n, normalize(uLK + uV))), 60.0) * 0.5;
        al = mix(0.86, 1.0, bd); }
      else { float u = clamp(ao, 0.0, 1.0), v = clamp(edge, 0.0, 1.0);
        vec3 g0 = vec3(0.96, 0.98, 0.99), g1 = vec3(0.88, 0.93, 0.95), g2 = vec3(0.74, 0.92, 0.86), g3 = vec3(0.52, 0.87, 0.72), g4 = vec3(0.33, 0.78, 0.61);
        c = u < 0.38 ? mix(g0, g1, u / 0.38) : u < 0.62 ? mix(g1, g2, (u - 0.38) / 0.24) : u < 0.84 ? mix(g2, g3, (u - 0.62) / 0.22) : mix(g3, g4, (u - 0.84) / 0.16);
        float vein = smoothstep(0.03, 0.0, abs(fract(v * 6.0) - 0.5) - 0.47) * smoothstep(0.03, 0.12, u), cross2 = (exp(-pow((u - 0.45) / 0.012, 2.0)) + exp(-pow((u - 0.72) / 0.012, 2.0))) * 0.8, rib = smoothstep(0.06, 0.0, v);
        c = mix(c, vec3(0.09, 0.17, 0.3), clamp(vein * 0.32 + cross2 * 0.22, 0.0, 0.5));
        float ndl = abs(dot(n, uLK)), frs = pow(1.0 - ndv0, 3.0), sh = 0.8 + 0.2 * sin(tt * 2.6 + u * 5.0 - v * 2.0);
        c = c * (0.6 + 0.7 * ndl) * uAmb * 0.8 + c * 0.45 + GRN * smoothstep(0.55, 1.0, u) * (0.12 + 0.3 * gl) * sh + vec3(1.0) * smoothstep(0.0, 0.4, 1.0 - u) * 0.06 + uRim * frs * 0.3 + vec3(1.2) * rib * (0.35 + 0.4 * ndl)
          + vec3(1.0) * pow(max(0.0, dot(n, normalize(uLK + uV))), 50.0) * 0.45;
        al = 0.9 - 0.12 * smoothstep(0.5, 1.0, u) + rib * 0.1; }
      c += vec3(1.0) * fl2 * 0.3; c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))) * 0.7, dead * 0.8); al = clamp(al, 0.0, 1.0) * (1.0 - dead * 0.5);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha * al, uAlpha * al); return; }
    // ---- the solid ones
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 23.0 + L.y * 11.0 + sd);
    vec3 a = vec3(0.1), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.5, cc = 0.0, cvv = 0.0, occ = 1.0, mtl = 0.0, spk = 0.0;
    if (id == 730) { float r0 = length(L.xy), ph = atan(L.y, L.x), zc = clamp(L.z / 2.05, -1.0, 1.0);
      float sq = abs(fract(ph / 6.28318 * 5.0 + 0.5) - 0.5) * 1.2566 * max(0.2, r0), seam = sk == 0 ? smoothstep(0.2, 0.15, sq) : 0.0, seamE = sk == 0 ? exp(-pow((sq - 0.13) / 0.035, 2.0)) : 0.0;
      float wrap2 = smoothstep(0.03, 0.0, abs(fract(L.z * 1.9 + 0.12 * sin(ph * 2.0 + 1.0)) - 0.5) - 0.46) * (1.0 - seam);
      a = vec3(0.93, 0.96, 0.98) * (0.93 + 0.07 * w1) * (1.0 - 0.07 * wrap2); thru = vec3(0.16, 0.36, 0.58); rg = 0.78; cc = 0.08; spk = 1.0; cvv += wrap2 * 0.12; emi += vec3(0.2, 0.25, 0.32) * (1.0 - smoothstep(-0.2, 0.6, dot(n, uLK))) * (1.0 - smoothstep(0.2, 0.15, sq));   // (v470 AB: chalk, lit softly in its shade as the 2D's)
      float cap = smoothstep(0.72, 0.8, zc + 0.04 * sin(ph * 5.0 + w1 * 4.0)); a = mix(a, vec3(0.97, 0.985, 1.0), cap); rg = mix(rg, 0.8, cap); spk += cap;
      a = mix(a, vec3(0.025, 0.055, 0.14) * (0.85 + 0.3 * w2), seam * (1.0 - cap)); rg = mix(rg, 0.22, seam); cc = mix(cc, 0.9, seam); thru *= 1.0 - seam; spk *= 1.0 - seam * 0.8; a += vec3(0.08, 0.13, 0.24) * seamE * (1.0 - cap);
      if (uSpill > 0.01) { float c1 = abs(vn(L.xz * 2.2 + L.y * 1.3 + 3.0) - 0.5), c2 = abs(vn(L.yz * 2.6 - L.x * 1.1 + 7.0) - 0.5), ln2 = smoothstep(0.03, 0.0, min(c1, c2)), rev = step(vn(L.xy * 0.9 + L.z * 0.7 + 11.0), uSpill * 1.2);
        float ck = ln2 * rev; a = mix(a, vec3(0.02, 0.04, 0.05), ck); emi += mix(GRN, vec3(1.3), smoothstep(0.012, 0.0, min(c1, c2))) * ck * (0.7 + 1.5 * uSpill) * (0.8 + 0.2 * sin(tt * 20.0)); cvv += ck * 0.2; } }
    else if (id == 731) { a = NV * (0.85 + 0.35 * w1); rg = 0.24 + 0.08 * w3; cc = 0.85;
      if (sk == 2) { a *= 0.55; rg = 0.45; cc = 0.3; }
      if (sk == 6) { float s = ao, seg = floor(s), f = fract(s), pl = mod(seg, 2.0) < 0.5 ? smoothstep(0.1, 0.2, f) * smoothstep(0.9, 0.8, f) : 0.0, jn = smoothstep(0.12, 0.0, min(f, 1.0 - f));
        a = mix(a, mod(seg, 4.0) < 1.5 ? vec3(0.6, 0.78, 0.9) : vec3(0.82, 0.92, 0.98), pl); rg = mix(rg, 0.18, pl); cc = mix(cc, 1.0, pl); thru += vec3(0.2, 0.45, 0.7) * pl * 0.4; a *= 1.0 - jn * 0.6; cvv += jn * 0.4;
        emi += GRN * pl * smoothstep(0.75, 1.0, s / 14.0) * 0.12 * gl; }
      emi += (0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + ndv0 * 6.0 + w1 * 3.0)) * 0.025 + GRN * pow(1.0 - ndv0, 3.0) * 0.06 * gl; }
    else if (id == 732) { vec2 uv = sk == 0 ? vec2(edge * 6.28318 * 1.2, ao * 3.0) : vec2(atan(L.y, L.x) * 1.2 + L.z * 2.0, L.x * 3.0 + L.z * 1.5);
      float fib = vn(vec2(uv.x * 2.2 + vn(uv * vec2(1.0, 0.6)) * 1.5, uv.y * 0.35) + sd), grv = smoothstep(0.42, 0.25, abs(fract(uv.x * 1.1 + fib * 0.7) - 0.5) * 2.0) , knot = pow(vn(uv * vec2(1.3, 0.9) + 4.0), 6.0);
      a = mix(vec3(0.028, 0.032, 0.048), vec3(0.11, 0.14, 0.2), fib) * (1.0 - 0.45 * grv) + vec3(0.06, 0.07, 0.1) * knot; rg = 0.62 - 0.15 * fib; cc = 0.12; cvv += grv * 0.35;
      float fr = smoothstep(0.62, 0.95, hm * 0.8 + 0.3 * grv + 0.45 * (vn(uv * 3.0 + 9.0) - 0.5)) * 0.55; a = mix(a, vec3(0.78, 0.86, 0.94), fr * 0.75); spk += fr; rg = mix(rg, 0.7, fr);
      if (uLow < 0.5) n = normalize(n + (vec3(vn(uv * 4.0), vn(uv * 4.0 + 3.0), vn(uv * 4.0 + 7.0)) - 0.5) * 0.35 * (1.0 - fr)); }
    else if (id == 733) { vec3 p = normalize(L); float front = smoothstep(-0.1, 0.25, p.x);
      if (sk == 0) { float ir = length(p.yz), iris = (1.0 - smoothstep(0.74, 0.8, ir)) * front, pw = max(0.05, 0.2 - 0.12 * clamp(uKind, 0.0, 1.0)), pup = (1.0 - smoothstep(0.9, 1.0, length(vec2(p.y / pw, p.z / 0.62)))) * front;
        vec3 irc = mix(vec3(0.75, 1.1, 0.95), vec3(0.12, 0.5, 0.38), smoothstep(0.0, 0.74, ir)) * (0.85 + 0.3 * vn(vec2(atan(p.z, p.y) * 7.0 + sd, ir * 9.0)));
        a = mix(vec3(0.04, 0.1, 0.08), irc, iris); a = mix(a, vec3(0.005, 0.02, 0.01), pup); rg = 0.08; cc = 1.2; emi += GRN * iris * (1.0 - pup) * (0.35 + 0.6 * gl) + GRH * (1.0 - smoothstep(0.0, 0.3, ir)) * (1.0 - pup) * front * 0.3; }
      else { vec2 q = vec2(atan(p.y, p.x), asin(clamp(p.z, -1.0, 1.0))) * 7.0; q.x += mod(floor(q.y), 2.0) * 0.5; vec2 f = fract(q) - 0.5; float fc = smoothstep(0.5, 0.36, max(abs(f.x) * 1.15, abs(f.y)));
        a = mix(vec3(0.02, 0.07, 0.05), vec3(0.32, 0.8, 0.6) * (0.75 + 0.4 * hs(floor(q))), fc); rg = 0.1; cc = 1.3; emi += GRN * fc * (0.25 + 0.5 * gl) * (0.8 + 0.2 * sin(tt * 2.0 + hs(floor(q)) * 6.0)) + GRH * exp(-dot(f, f) * 30.0) * fc * 0.2; } }
    else if (id == 735) { float rim = smoothstep(0.75, 1.0, edge), dep2 = 0.5 + 0.5 * w1;
      a = (sk == 2 ? vec3(0.62, 0.8, 0.92) : vec3(0.42, 0.66, 0.86)) * (0.85 + 0.2 * w2); thru = vec3(0.3, 0.62, 0.95) * (0.5 + 0.5 * dep2); rg = 0.08; cc = 1.2;
      a = mix(a, vec3(0.94, 0.98, 1.0), rim * 0.8); emi += vec3(0.25, 0.6, 0.85) * (0.08 + 0.1 * dep2) + GRN * gl * 0.25 * (0.6 + 0.4 * w2) + vec3(0.9, 1.0, 1.1) * rim * (0.12 + 0.3 * gl);
      if (uLow < 0.5) { float c1 = abs(fract(dot(L, vec3(5.1, 3.3, 4.2)) + w1 * 1.6) - 0.5); emi += vec3(0.6, 0.9, 1.1) * smoothstep(0.03, 0.0, c1) * 0.25; } spk += 0.5; }
    else if (id == 736) { a = vec3(0.012, 0.022, 0.05) * (0.9 + 0.2 * w1); rg = 0.07; cc = 1.4; emi += GRN * pow(1.0 - ndv0, 4.0) * 0.12 * (0.6 + 0.4 * gl); }
    else if (id == 737) { if (sk == 0) { float rd = edge * 6.28318, s = ao, sn = sin(rd), lim = s < 0.24 ? -0.12 : -0.3, belly = smoothstep(lim + 0.08, lim - 0.08, sn) * smoothstep(0.0, 0.015, s);
          float mot = vn(vec2(rd * 3.0, s * 40.0) + sd), mot2 = vn(vec2(rd * 9.0, s * 120.0) + 3.0);
          vec3 back = mix(vec3(0.075, 0.15, 0.29), vec3(0.1, 0.2, 0.36), mot) * (0.95 + 0.1 * mot2);
          a = mix(back, vec3(0.86, 0.91, 0.94) * (0.94 + 0.06 * mot2), belly); rg = mix(0.32, 0.5, belly); cc = mix(0.6, 0.2, belly); thru = vec3(0.15, 0.3, 0.45) * belly;
          float plA = (rd - 4.712) / 0.24, pleat = smoothstep(0.34, 0.0, s) * smoothstep(0.02, 0.05, s) * step(abs(plA), 3.6) * smoothstep(0.18, 0.0, abs(fract(plA + 0.5) - 0.5) - 0.3);
          a *= 1.0 - pleat * 0.35; cvv += pleat * 0.4; emi += GRH * pleat * gl * (0.6 + 0.4 * sin(tt * 5.0)) + GRN * belly * smoothstep(0.36, 0.08, s) * gl * 0.7;   // (the bared throat lit mint, as the 2D's)
          float ph0 = -0.34 - max(0.0, s - 0.15) * 9.0, rdm = min(abs(rd - (6.28318 + ph0)), min(abs(rd - (3.14159 - ph0)), abs(rd - ph0))), mouth = smoothstep(0.035, 0.0, rdm - 0.01) * step(s, 0.2) * smoothstep(0.004, 0.012, s);
          a = mix(a, vec3(0.01, 0.02, 0.04), mouth); cvv += mouth * 0.5;
          float st2 = pow(vn(vec2(rd * 2.0 + tt * 0.05, s * 30.0 - tt * 0.3) + 5.0), 6.0) * (1.0 - belly); emi += GRN * st2 * 0.14 + vec3(0.6, 0.8, 1.0) * pow(mot2, 14.0) * (1.0 - belly) * 0.3; spk += (1.0 - belly) * 0.3; }
      else { float top = step(0.0, NL.z), lead = smoothstep(0.85, 1.0, edge);
        if (sk == 2) { float t = clamp(L.x, 0.0, 1.0); a = top > 0.5 ? mix(vec3(0.11, 0.21, 0.37), vec3(0.66, 0.78, 0.86), smoothstep(0.04, 0.24, t)) : vec3(0.86, 0.91, 0.94); }
        else a = top > 0.5 ? vec3(0.09, 0.18, 0.33) : vec3(0.84, 0.9, 0.93);
        a *= 0.92 + 0.12 * w1; rg = 0.36; cc = 0.5; a = mix(a, vec3(0.92, 0.96, 1.0), lead * 0.5); emi += GRH * lead * gl * 0.6; } }
    else if (id == 738) { float s = clamp(ao, 0.0, 1.0); a = vec3(0.72, 0.9, 0.84); thru = vec3(0.3, 0.7, 0.55); rg = 0.3; cc = 0.6; emi += GRN * smoothstep(0.6, 1.0, s) * (0.4 + 0.5 * gl) + GRN * 0.06; }
    else { a = vec3(0.95, 0.97, 1.0) * (0.94 + 0.06 * w1); thru = vec3(0.2, 0.4, 0.65); rg = 0.82; spk = 2.0; }
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0) * oSH, wrap = max(0.0, (ndl0 + 0.45) / 1.45) * mix(1.0, oSH, 0.7);
    vec3 key = uAmb, sky = vec3(0.16, 0.22, 0.34) + uRim * 0.05, gnd = vec3(0.42, 0.5, 0.6);   // (the night's blue above, the snow's light bounced from below)
    vec3 ambC = mix(gnd, sky, 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP);
    vec3 envC = mix(gnd * 0.8, sky * 1.6, smoothstep(-0.3, 0.4, ru)) + uRim * 0.5 * smoothstep(0.25, 0.55, ru) * (1.0 - smoothstep(0.7, 0.95, ru)) / (1.0 + rg * 4.0) + key * 0.7 * smoothstep(0.86, 0.97, dot(rr, uLS)) / (1.0 + rg * 5.0);
    vec3 col = a * (mix(ndl, wrap, 0.45) * key + ambC) + (envC * (0.7 / (1.0 + rg * 2.5)) * occ + spec * key) * (0.06 + 0.94 * frs * (1.0 - rg * 0.6));
    col += thru * (0.35 * (1.0 - ndl) + 0.25 * max(0.0, -ndl0)) * key * (0.6 + 0.4 * occ);   // (light through the shell, the snow, the ice)
    if (cc > 0.0) col += cc * (pow(nh, 90.0) * 1.8 * ndl * key + 0.3 * frs * envC) * occ;
    if (spk > 0.0 && uLow < 0.5) col += vec3(1.0, 1.0, 1.1) * pow(vn(L.xy * 61.0 + L.z * 37.0 + sd), 22.0) * 2.5 * spk * max(0.0, ndl0 + 0.2);   // (rime glints)
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.7 * occ;   // (the aurora's rim)
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    col += emi * (1.0 - dead * 0.85) + vec3(1.0, 0.98, 0.95) * fl2 * (0.22 + 0.45 * pow(1.0 - ndv0, 2.0));
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.8, 0.84, 0.9) * 0.75, dead * 0.75); }
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</AB-AUR-MAT>*/
  /*<AB2-NIV-MAT ids 750..759 (v470b AB, rebuilt v470c AB from the user's concept art: 20z5a-nivora-gl.js, Nivora the Aurorawing)>*/
  else if (id >= 750 && id <= 759) {   // ---- (v470d AB: 750 an armour plate (.2 the core, .4 the chest's green V), 753 the wings' white crystal shards (bevelled), 754 the navy spines, 755 a wing's emerald glass (one smooth sheet; facets and veins cut by the shader), 756 an icicle, 757 a tail blade turning to green glass; 751 the black-violet glass head, 752 the eye slit; the notes below are v470b's where they differ) (v470b AB) Nivora, lit by AUR3's 'obs' pass (the key's colour in uAmb, the aurora's rim in uRim). 750 its body's chitin (local: x forward, y left, z up; vA.z the plate's place: its index + the share along it (0 its front edge .. 1 its rear lip), vA.y round the body 0..1 from the back): navy lacquer plates shingled front to back, a bevel of light along each rear lip, a dark seam under it, fine scale-scratches, an aurora sheen; .2 the ventral plates (softer, darker); .4 the abdomen's rings (an ice-blue band along each lip); 751 its head of dark glass (local a unit sphere, x its gaze): the night's aurora seen deep inside through refraction, the eye's light scattered in the glass by uGlow, a hard window highlight, a broad soft one, fresnel; 752 the eye slit (vA.y along it 0..1, vA.z across 0..1): striations of light, its white-hot core at uSpill; 753 ice of the keel (a faceted crystal: vA.y its facet rims, vA.z 1 - its place along it): pale cyan, light refracted through, green-white inner light by uGlow, its edges bright; 754 jointed chitin of a leg or an antenna (vA.z along it in segments: dark joints, a gloss band); .2 a knuckle; 755 a wing's membrane (vA.z root 0 .. tip 1, vA.y leading 0 .. trailing 1; seen through): mint aurora (frosted white at the root to aurora green to teal at the tip), longitudinal veins and a net of cross-veins, iridescence, light through it from the key, its trailing rim glowing, the aurora's folds running across it (uTime, uGlow), uKind its beat; 756 the leading rib (ice glass, lit); 757 a tail vane (vA.y round its flat section 0..1, vA.z root 0 .. tip 1): navy blade, an ice rib down its middle, its edges lit mint, its point glowing. uGlow2 a blow's flash, uFx the death's fade
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0), fl2 = clamp(uGlow2, 0.0, 1.0);
    vec3 GRN = vec3(0.3, 1.0, 0.68), GRH = vec3(0.72, 1.18, 0.95), VIO = vec3(0.62, 0.45, 1.1), NV = vec3(0.016, 0.04, 0.11);
    vec3 hh = normalize(uLK + uV); float nh0 = max(0.0, dot(n, hh)), frs0 = pow(1.0 - ndv0, 4.0);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP);
    vec3 env = mix(vec3(0.3, 0.36, 0.46), vec3(0.06, 0.1, 0.2), smoothstep(-0.2, 0.5, ru)) + GRN * 0.55 * exp(-pow((ru - 0.45) / 0.12, 2.0)) * (0.7 + 0.3 * sin(rr.x * 6.0 + tt * 0.5)) + VIO * 0.25 * exp(-pow((ru - 0.7) / 0.1, 2.0));   // (the night above, the aurora's band in it, the stone below)
    // ---- the eye slit: emissive
    if (id == 752) { float x = clamp(edge, 0.0, 1.0), y = abs(ao * 2.0 - 1.0), core = exp(-pow((x - uSpill) / 0.06, 2.0)), lid = smoothstep(1.0, 0.62, y), str = 0.65 + 0.35 * pow(abs(sin(x * 60.0 + sin(x * 13.0) * 2.0)), 3.0);
      vec3 c = mix(vec3(0.12, 0.55, 0.42), vec3(0.78, 1.15, 1.0), (1.0 - y) * (1.0 - y)) * (0.75 + 0.55 * gl) * lid * str + vec3(1.5, 1.6, 1.55) * core * (1.0 - y * y) * (0.8 + 0.7 * gl) + GRH * exp(-y * y * 30.0) * 0.4 * gl;
      c *= 0.88 + 0.12 * sin(tt * 3.0 + x * 9.0); c += vec3(1.0) * fl2 * 0.25; c = mix(c, vec3(0.05), dead * 0.85);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    // ---- the wings' membranes: seen through, their own alpha
    if (id == 755) {   // (v470d AB) a wing's emerald glass: one smooth sheet (local x along the span 0..1, y across; vA.y its rim, vA.z across it 0 the trailing edge .. 1 the leading; .1 the lower pair): facets cut by the shader (cells, each tilted), brighter green fracture veins between them and through them, opal-white by the root and the leading edge turning to emerald glowing from within toward the tip and the trailing edge, its rim bright
      float tq = clamp(ao, 0.0, 1.0), rimF = smoothstep(0.8, 1.0, edge), ndv = max(0.001, ndv0), w1 = vn(L.xy * vec2(6.0, 14.0) + sd), w2 = vn(L.xy * vec2(19.0, 40.0) + sd * 1.7 + 3.0);
      float g = smoothstep(0.16, 0.42, L.x + (0.5 - tq) * 0.22 + (w1 - 0.5) * 0.12);
      vec2 vp = vec2(L.x * 19.0, L.y * 46.0) + vec2(w1, w2) * 0.8, ip = floor(vp), fp = vp - ip, cid = ip; float d1 = 9.0, d2 = 9.0;
      for (int yy = -1; yy <= 1; yy++) for (int xx = -1; xx <= 1; xx++) { vec2 gg = vec2(float(xx), float(yy)), q2 = gg + vec2(hs(ip + gg), hs(ip + gg + 17.3)) * 0.9 - fp; float d = dot(q2, q2); if (d < d1) { d2 = d1; d1 = d; cid = ip + gg; } else if (d < d2) d2 = d; }
      float bd = sqrt(d2) - sqrt(d1), vein = smoothstep(0.075, 0.0, bd) * (0.55 + 0.45 * hs(cid + 1.3)), fr = hs(cid + 3.7);
      float c1 = abs(vn(L.xy * vec2(4.0, 11.0) + sd + 2.0) - 0.5), c2 = abs(vn(L.xy * vec2(11.0, 26.0) + 5.0) - 0.5), crk = smoothstep(0.022, 0.0, c1) + 0.5 * smoothstep(0.014, 0.0, c2);
      vec3 nf = normalize(n + (normalize(uM0) * (hs(cid) - 0.5) + normalize(uM1) * (hs(cid + 9.1) - 0.5)) * mix(0.35, 0.7, g)); if (dot(nf, uV) < 0.0) nf = -nf;   // (each facet tilted its own way)
      float ndl = dot(nf, uLK), nhf = max(0.0, dot(nf, hh)), ndvf = max(0.001, dot(nf, uV));
      vec3 iri = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + ndvf * 6.0 + fr * 5.0 + L.x * 4.0);
      vec3 white = (vec3(0.78, 0.84, 0.95) * (0.3 + 0.75 * max(0.0, ndl) + 0.2 * fr) + iri * 0.22) * mix(vec3(1.0), uAmb, 0.4);
      vec3 emer = mix(vec3(0.03, 0.42, 0.2), vec3(0.22, 1.05, 0.55), 0.25 + 0.5 * fr + 0.25 * w1) * (0.8 + 0.55 * gl) * (0.85 + 0.15 * sin(tt * 2.0 + L.x * 6.0 - L.y * 9.0));
      emer += vec3(0.1, 0.5, 0.25) * smoothstep(0.4, 1.0, L.x) * (1.0 - tq) * (0.5 + 0.5 * gl);   // (the light inside, toward the tip and the trailing edge)
      vec3 c = mix(white, emer, g) + mix(vec3(0.75, 0.85, 1.0), vec3(0.5, 1.6, 0.85), g) * (vein * (0.18 + 0.8 * g) + crk * (0.12 + 0.9 * g)) * (0.6 + 0.5 * gl);
      c += mix(vec3(0.9, 0.95, 1.0), GRH * 1.3, g) * rimF * (0.35 + 0.5 * g * (0.6 + gl));
      float F = 0.05 + 0.95 * pow(1.0 - ndvf, 4.0); c += env * F * 0.4 + vec3(1.0) * pow(nhf, 220.0) * 1.2 * max(0.0, ndl) + iri * pow(nhf, 20.0) * 0.18 * (1.0 - g * 0.6);
      if (uLow < 0.5) c += vec3(1.0, 0.98, 1.05) * pow(vn(L.xy * vec2(90.0, 160.0) + sd), 30.0) * 4.0 * (1.0 - g * 0.5);   // (sparkle)
      float al = mix(0.9, 0.78, g) + rimF * 0.1 + (vein + crk) * 0.1 * g;
      c += vec3(1.0) * fl2 * 0.3; c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))) * 0.7, dead * 0.8); al = clamp(al, 0.0, 1.0) * (1.0 - dead * 0.5);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha * al, uAlpha * al); return; }
    // ---- the head of glass
    if (id == 751) { vec3 p = normalize(L), rf = refract(-uV, n, 0.68); float ndv = max(0.001, ndv0);
      vec2 q = rf.xy * 2.2 + p.yz * 1.3 + vec2(tt * 0.04, -tt * 0.03); float neb = vn(q * 2.0 + sd) * 0.6 + vn(q * 5.0 + 3.0) * 0.3 + vn(q * 11.0) * 0.1, wisp = pow(neb, 3.0);
      vec3 deep = mix(vec3(0.008, 0.004, 0.03), vec3(0.06, 0.04, 0.13), ndv) + mix(VIO, GRN, vn(q * 1.5 + 7.0) * 0.6) * wisp * 0.4 * ndv;   // (v470c AB: black-violet glass, as the concept's)
      if (uLow < 0.5) deep += mix(vec3(0.9, 0.85, 1.2), GRH, step(0.7, hs(floor(rf.xy * 40.0)))) * pow(vn(rf.xy * 40.0 + p.yz * 9.0 + sd), 26.0) * 2.2 * ndv;   // (stars deep in the glass)
      float eyeS = exp(-pow(p.z / 0.18, 2.0)) * smoothstep(-0.3, 0.7, p.x), inner = exp(-pow(p.z / 0.42, 2.0)) * smoothstep(-0.5, 0.9, p.x);
      vec3 c = deep + GRN * (eyeS * 0.32 + inner * 0.1) * (0.6 + 0.7 * gl) * (0.5 + 0.5 * ndv);
      float F = 0.04 + 0.96 * pow(1.0 - ndv, 4.0);   // (v470d AB: darker, its rim cooler and finer, as the concept's)
      c = mix(c, env * vec3(0.8, 0.85, 1.1), F * 0.6) + vec3(1.0) * pow(nh0, 420.0) * 4.0 * max(0.0, dot(n, uLK)) + vec3(0.9, 0.95, 1.0) * pow(nh0, 40.0) * 0.18 + mix(uRim, vec3(0.7, 0.8, 1.2), 0.6) * pow(1.0 - ndv, 3.0) * max(0.0, dot(n, uLR) + 0.3) * 0.45;
      vec3 hs2 = normalize(uLS + uV); c += vec3(0.7, 0.85, 1.0) * pow(max(0.0, dot(n, hs2)), 260.0) * 1.2;   // (a second, smaller window)
      c += vec3(1.0) * fl2 * (0.2 + 0.4 * F); if (dead > 0.0) c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))) * 0.8, dead * 0.7);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    // ---- ice: the keel's plates and the leading ribs
    if (id == 753 || id == 756) { float tp = clamp(1.0 - ao, 0.0, 1.0), ndv = max(0.001, ndv0), eg = smoothstep(0.8, 1.0, edge), w1 = vn(L.xy * 7.0 + L.z * 3.0 + sd);
      vec3 rf = refract(-uV, n, 0.75); float sky = 0.5 + 0.5 * rf.z;
      // (v470d AB) 753 the wings' white shards (crystal blades: a lit face and a dark one either side of the ridge, the bevel's edge bright, a pastel rainbow sheen by the facet's turn, sparkle); 756 an icicle (pale ice, its point lit green)
      float ndl = dot(n, uLK), lit = max(0.0, ndl), fct = hs(floor(n.xy * 5.0 + n.z * 3.0) + sd);
      vec3 iri = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + dot(L, vec3(9.0, 13.0, 7.0)) + ndv * 4.0 + w1 * 3.0 + fct * 6.0);
      vec3 wz = normalize(uM2), lp = uLK - wz * dot(uLK, wz); float tilt = dot(n - wz * dot(n, wz), lp / max(0.05, length(lp)));   // (a facet turned toward the light across the wing, or away: its bevel)
      vec3 body = id == 753 ? mix(vec3(0.46, 0.54, 0.74), vec3(1.4, 1.42, 1.45), smoothstep(-0.32, 0.12, tilt) * 0.85 + 0.15 * smoothstep(0.3, 0.9, ndl)) * mix(vec3(1.0), iri, 0.16) * vec3(0.93, 0.97, 1.05) * (0.9 + 0.2 * fct) : mix(vec3(0.3, 0.55, 0.72), vec3(0.75, 0.92, 1.0), sky * 0.7 + 0.3 * ndv) * (0.6 + 0.4 * ndv);
      body += id == 756 ? GRN * smoothstep(0.55, 1.0, tp) * (0.4 + 0.5 * gl) : GRN * 0.04 * gl * (1.0 - tp);
      if (uLow < 0.5 && id == 753) body += vec3(1.0, 0.98, 1.05) * pow(vn(L.xy * 70.0 + L.z * 40.0 + sd), 26.0) * 4.0;
      float F = 0.05 + 0.95 * pow(1.0 - ndv, 4.0); float wrap = id == 753 ? 0.6 + 0.6 * lit : max(0.0, ndl * 0.5 + 0.5);
      vec3 c = body * (0.5 + 0.6 * wrap) * mix(vec3(1.0), uAmb, 0.15) + env * F * 0.6 + vec3(1.0) * pow(nh0, 260.0) * 6.0 * lit + iri * pow(nh0, 30.0) * 0.4 + vec3(0.9, 0.97, 1.1) * eg * (0.08 + 0.12 * lit) + uRim * pow(1.0 - ndv, 2.5) * 0.5;
      c += vec3(1.0) * fl2 * 0.3; if (dead > 0.0) c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))) * 0.8, dead * 0.7);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    // ---- the chitin: body, legs, vanes
    vec3 a = NV, emi = vec3(0.0); float rg = 0.22, cc = 0.9, cvv = 0.0, w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w3 = vn(L.xz * 23.0 + L.y * 11.0 + sd);
    if (id == 750) {   // (v470c AB) an armour plate (a pointed petal: vA.y 0 its midline .. 1 its sides, vA.z 0 its root .. 1 its point): navy lacquer, a raised midrib, its edges bevelled to ice, starlike glints; .2 the dark core under the plates
      if (sk == 2) { a = NV * 0.55 * (0.8 + 0.4 * w1); rg = 0.3; cc = 0.6; }
      else if (sk == 4) { a = vec3(0.02, 0.12, 0.07); rg = 0.2; cc = 0.5; emi += mix(GRN, GRH, 0.25 + 0.25 * pow(ndv0, 4.0)) * (1.0 + 0.8 * gl) * (0.9 + 0.1 * sin(tt * 2.5 + L.z * 6.0)); }   // (v470d AB: .4 the V glowing green on its chest)
      else { float side = clamp(edge, 0.0, 1.0), u = clamp(ao, 0.0, 1.0), bev = clamp(smoothstep(0.7, 0.95, side) + smoothstep(0.85, 1.0, u) * 0.8, 0.0, 1.0), mid = smoothstep(0.14, 0.0, side) * smoothstep(0.1, 0.4, u);
        float scr = smoothstep(0.92, 1.0, vn(vec2(L.x * 40.0 + L.y * 3.0, L.z * 70.0) + sd)) * 0.35;
        a = NV * (0.8 + 0.4 * w1) * (1.0 + mid * 0.9); a = mix(a, vec3(0.42, 0.6, 0.84), bev * 0.7); rg = 0.16 + 0.1 * w3 + scr * 0.2; cc = 1.0 - scr; cvv += smoothstep(0.98, 1.0, side) * 0.3;
        emi += vec3(0.4, 0.62, 0.95) * smoothstep(0.9, 1.0, side) * 0.1 + (0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + ndv0 * 7.0 + w1 * 4.0 + u * 2.0)) * 0.04;
        if (uLow < 0.5) emi += vec3(0.9, 0.9, 1.2) * pow(vn(L.xy * 80.0 + L.z * 55.0 + sd), 30.0) * 2.5; } }
    else if (id == 754) { float s = ao, f = fract(s), jn = smoothstep(0.1, 0.0, min(f, 1.0 - f)), band = smoothstep(0.35, 0.5, f) * smoothstep(0.65, 0.5, f);
      a = NV * (0.75 + 0.3 * w1) * (1.0 - jn * 0.6); a += vec3(0.05, 0.1, 0.18) * band * (sk == 2 ? 0.0 : 1.0); rg = 0.25; cc = 0.8; cvv += jn * 0.4; if (sk == 2) { a = NV * 0.9; rg = 0.15; } }
    else {   // (v470c AB) 757 a tail blade (vA.y round its flat section, vA.z root 0 .. point 1): a dark shard, its edges iced, turning to green glass toward its point
      float s = clamp(ao, 0.0, 1.0), eg = smoothstep(0.07, 0.0, min(min(edge, 1.0 - edge), abs(edge - 0.5))), gt = smoothstep(0.55, 0.78, s);
      a = mix(NV * (0.8 + 0.35 * w1), vec3(0.04, 0.42, 0.24), gt); rg = mix(0.2, 0.06, gt); cc = 1.0; a = mix(a, vec3(0.5, 0.7, 0.9), eg * 0.6 * (1.0 - gt));
      emi += vec3(0.15, 0.95, 0.5) * gt * (0.45 + 0.6 * gl) * (0.8 + 0.2 * sin(tt * 3.0 + s * 9.0)) + GRH * eg * gt * 0.5; }
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0), wrap = max(0.0, (ndl0 + 0.45) / 1.45), nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 key = uAmb, ambC = mix(vec3(0.16, 0.2, 0.28), vec3(0.1, 0.14, 0.26) + uRim * 0.06, 0.5 + 0.5 * hm);
    vec3 col = a * (mix(ndl, wrap, 0.4) * key + ambC) + (env * (0.75 / (1.0 + rg * 2.5)) + spec * key) * (0.05 + 0.95 * frs * (1.0 - rg * 0.6));
    col += cc * (pow(nh, 110.0) * 2.0 * ndl * key + 0.35 * frs * env);
    col += pow(1.0 - ndv0, 2.2) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.85;   // (the aurora's rim)
    col *= 1.0 - min(0.8, cvv * 0.5);
    col += emi * (1.0 - dead * 0.85) + vec3(1.0, 0.98, 0.95) * fl2 * (0.22 + 0.45 * pow(1.0 - ndv0, 2.0));
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.8, 0.84, 0.9) * 0.75, dead * 0.75); }
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</AB2-NIV-MAT>*/
  /*<GO-ORRUBEL-MAT ids 250..257 (v423 GO: 20x1-orrubel-gl.js, Orrubel the Seed-Mother)>*/
  else if (id >= 250 && id <= 259) {   // ---- (v423 GO) Orrubel the Seed-Mother (Rift 02's first boss, 20x1): 250 an outer petal (a thick blade: vA.y its place along the petal, 0 the root .. 1 the tip; vA.z across it 0..1 on its outer face, 2 + across on its inner: velvet plum-violet outside, darker veins, a pale bloom at its sides; satin rose inside, gold at the root; its thin rim lit through by uGlow's gold), 251 the heart (plum flesh in ribs: vA.y a rib's ridge; a web of veins lit gold by uSpill; 251.2 an eyelid, 251.4 the eye's socket), 252 jade root bark (furrowed, knotted, mossed: vA.y a joint; uSpill jade light in the furrows (digging in); 252.2 a pale root tip, 252.4 a thorn, 252.6 the jade collar and the pods' stalks), 253 the golden eye (its frame's x the gaze; uKind 1 dizzy: the pupil wide), 254 an egg (cream shell, plum seams from its poles, speckled; uKind its cracking 0..1; uGlow the light inside), 255 gold (an anther: emissive; 255.2 a filament), 256 a jade leaf (a sepal; vA as 250), 257 an inner petal (rose satin; vA as 250). uGlow2 a blow's flash, uFx withered (dead), uWear the part's seed. Its own light: a cream moon key, the plum night above, the moss's jade bounce below, a rose rim
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, dead = clamp(uFx, 0.0, 1.0), gl = clamp(uGlow, 0.0, 2.5);
    vec3 GD = vec3(1.3, 0.88, 0.32);
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 23.0 + L.y * 11.0 + sd);
    if (id == 253) { vec3 p = normalize(L); float rr = length(p.yz), fr0 = step(0.0, p.x), ang = atan(p.z, p.y), dz = clamp(uKind, 0.0, 1.0);
      float iris = (1.0 - smoothstep(0.64, 0.7, rr)) * fr0, pupR = 0.24 + 0.1 * dz + 0.02 * sin(tt * 2.3), pup = (1.0 - smoothstep(pupR - 0.035, pupR, rr)) * fr0;
      float stri = 0.68 + 0.32 * sin(ang * 26.0 + vn(vec2(ang * 4.0, rr * 10.0)) * 6.0), vei = smoothstep(0.05, 0.0, abs(vn(p.yz * 9.0 + sd) - 0.5)) * smoothstep(0.75, 0.95, rr);
      vec3 scl = mix(vec3(0.96, 0.87, 0.66), vec3(0.55, 0.28, 0.4), smoothstep(0.35, -0.5, p.x)) * (1.0 - 0.35 * vei);
      vec3 irc = mix(vec3(1.3, 0.82, 0.2), vec3(0.72, 0.3, 0.05), smoothstep(0.28, 0.66, rr)) * stri * (0.65 + 0.55 * gl);
      irc = mix(irc, vec3(0.16, 0.04, 0.03), smoothstep(0.6, 0.69, rr) * 0.8);
      vec3 c = mix(scl * (0.35 + 0.65 * max(0.0, dot(n, uLK)) + 0.2), irc, iris); c = mix(c, vec3(0.03, 0.01, 0.03), pup);
      c += GD * iris * (1.0 - pup) * gl * 0.35 * (1.0 - smoothstep(0.2, 0.6, rr));
      vec3 hq = normalize(uLK + uV); c += vec3(1.0) * pow(max(0.0, dot(n, hq)), 140.0) * 2.2 + vec3(1.0, 0.92, 0.85) * pow(max(0.0, dot(n, normalize(uLS + uV))), 300.0) * 1.2 + pow(1.0 - ndv0, 3.0) * uRim * 0.3;
      c = mix(c, vec3(0.13, 0.09, 0.11) * (0.5 + 0.5 * ndv0), dead * 0.88);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 255) { float k = sk == 2 ? 0.4 : 1.0, ndl = max(0.0, dot(n, uLK)); vec3 c = mix(vec3(0.45, 0.28, 0.07), vec3(1.35, 1.0, 0.42), 0.35 + 0.65 * ndl) * k * (0.8 + 0.4 * w3);
      c += GD * (0.25 + gl * 0.85) * (sk == 2 ? 0.25 : 1.0) * (0.75 + 0.25 * sin(tt * 4.0 + sd)) + vec3(1.0) * pow(max(0.0, dot(n, normalize(uLK + uV))), 60.0) * 0.8;
      c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))) * vec3(0.7, 0.6, 0.5) * 0.45, dead * 0.85);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.1), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.6, cvv = 0.0, cc = 0.0, vel = 0.0, occ = 1.0;
    if (id == 250 || id == 256 || id == 257) {   // the blades
      float al = clamp(edge, 0.0, 1.0), inner = step(1.5, ao), ac = clamp(ao - 2.0 * inner, 0.0, 1.0), rim = step(1.02, ao) * step(ao, 1.98), dm = abs(ac - 0.5) * 2.0;
      float vein = smoothstep(0.1, 0.0, abs(fract((ac - 0.5) * (9.0 - 4.0 * al) + 0.5 + 0.18 * vn(vec2(al * 6.0, ac * 3.0) + sd)) - 0.5)) * (1.0 - 0.6 * al), mid = smoothstep(0.08, 0.0, dm * (1.0 + al));
      if (id == 250) {
        if (inner > 0.5) { a = mix(mix(vec3(0.78, 0.46, 0.18), vec3(0.62, 0.2, 0.42), smoothstep(0.0, 0.35, al)), vec3(0.75, 0.38, 0.6), smoothstep(0.55, 1.0, al)) * (0.85 + 0.25 * w1); rg = 0.4; cc = 0.35; vel = 0.35; }
        else { a = mix(vec3(0.13, 0.05, 0.22), vec3(0.3, 0.16, 0.44), smoothstep(0.1, 0.95, al + 0.2 * (w1 - 0.5))) * (0.82 + 0.3 * w2); a = mix(a, vec3(0.52, 0.32, 0.62), smoothstep(0.72, 1.0, dm) * 0.42); rg = 0.55; vel = 1.0; }
        a *= 1.0 - 0.3 * vein - 0.22 * mid * (1.0 - inner); cvv += vein * 0.15;
        thru = mix(vec3(1.0, 0.42, 0.62), GD, 0.55) * (0.15 + gl) * (smoothstep(0.55, 1.0, dm) * 0.7 + rim + (1.0 - al) * 0.2 * gl); }
      else if (id == 257) { a = mix(vec3(0.88, 0.52, 0.24), vec3(0.88, 0.3, 0.55), smoothstep(0.0, 0.5, al)) * (0.8 + 0.3 * w1) * (1.0 - 0.2 * vein); rg = 0.35; cc = 0.45; vel = 0.4; thru = vec3(1.0, 0.5, 0.6) * (0.3 + gl) * (smoothstep(0.5, 1.0, dm) + rim); }
      else { a = mix(vec3(0.04, 0.17, 0.13), vec3(0.22, 0.5, 0.38), smoothstep(0.0, 1.0, al + 0.25 * (w1 - 0.5))) * (0.85 + 0.25 * w2); a = mix(a, vec3(0.62, 0.8, 0.6), mid * 0.55) * (1.0 - 0.25 * vein); rg = 0.4; cc = 0.5; thru = vec3(0.3, 0.6, 0.35) * 0.3 * (smoothstep(0.6, 1.0, dm) + rim); }
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 11.0 + sd), vn(L.zx * 11.0 + 3.0), vn(L.xy * 11.0 + 7.0)) - 0.5) * 0.12); }
    else if (id == 251) {
      if (sk == 0) { float rib = clamp(edge, 0.0, 1.0), vv = vn(vec2(atan(L.y, L.x) * 5.0 + sd, L.z * 2.6) + vec2(w1 * 0.6)), vein = smoothstep(0.06, 0.0, abs(vv - 0.5));
        a = mix(vec3(0.15, 0.06, 0.2), vec3(0.34, 0.19, 0.42), rib) * (0.8 + 0.35 * w1) * (1.0 - 0.3 * vein); cvv += (1.0 - rib) * 0.3; rg = 0.36; cc = 0.6; vel = 0.3;
        emi += GD * vein * (0.06 + 0.75 * clamp(uSpill, 0.0, 2.0)) * (0.7 + 0.3 * sin(tt * 3.0 + L.z * 4.0)) + GD * gl * 0.12 * (0.5 + 0.5 * w2);
        if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 9.0 + sd), vn(L.zx * 9.0 + 3.0), vn(L.xy * 9.0 + 7.0)) - 0.5) * 0.16); }
      else { a = vec3(0.27, 0.13, 0.32) * (0.8 + 0.3 * w1); rg = 0.42; cc = 0.5; vel = 0.5; cvv += 0.2 * smoothstep(0.4, 1.0, edge); } }
    else if (id == 252) { float knot = clamp(edge, 0.0, 1.0), gr = abs(fract(atan(L.z, L.y) * 0.95 + L.x * 0.9 + w1 * 1.4) - 0.5);
      a = mix(vec3(0.06, 0.18, 0.15), vec3(0.27, 0.56, 0.46), smoothstep(0.06, 0.4, gr) * (0.7 + 0.3 * w2)) * (0.75 + 0.35 * w1);
      cvv += smoothstep(0.12, 0.0, gr) * 0.55 + knot * 0.3; rg = 0.62;
      float moss = smoothstep(0.55, 0.85, vn(L.xy * 5.0 + L.z * 3.0 + sd) + hm * 0.35); a = mix(a, vec3(0.2, 0.33, 0.13) * (0.8 + 0.4 * w3), moss * 0.55);
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 14.0 + sd), vn(L.zx * 14.0 + 3.0), vn(L.xy * 14.0 + 7.0)) - 0.5) * 0.28);
      if (sk == 2) { a = mix(a, vec3(0.55, 0.76, 0.6), 0.5); cvv *= 0.5; }
      if (sk == 4) { a = vec3(0.1, 0.05, 0.11) * (0.8 + 0.3 * w1); rg = 0.3; cc = 0.6; }
      if (sk == 6) { a = mix(vec3(0.1, 0.3, 0.24), vec3(0.34, 0.62, 0.48), w2); cvv *= 0.5; cc = 0.3; }
      emi += vec3(0.45, 1.1, 0.8) * clamp(uSpill, 0.0, 2.0) * 0.32 * smoothstep(0.14, 0.0, gr); }
    else {   // 254 an egg
      vec3 p = normalize(L); float an = atan(p.y, p.x), sm = abs(sin(an * 2.0 + 0.8 + p.z * 1.4)) * sqrt(max(0.0, 1.0 - p.z * p.z)), seam = smoothstep(0.07, 0.0, sm) * (1.0 - smoothstep(0.75, 0.95, abs(p.z)));
      a = vec3(0.92, 0.81, 0.58) * (0.86 + 0.2 * w1) * (1.0 - 0.28 * smoothstep(0.72, 0.86, w3)); a = mix(a, vec3(0.22, 0.09, 0.25), seam); rg = 0.42; cc = 0.4; cvv += seam * 0.2;
      float ck = clamp(uKind, 0.0, 1.0), crk = smoothstep(0.035 + 0.02 * ck, 0.0, abs(fract(dot(L, vec3(5.0, 3.0, 4.0)) + w2 * 2.0) - 0.5)) * step(0.05, ck) * step(1.0 - ck, w1 + 0.3);
      a = mix(a, vec3(0.08, 0.03, 0.06), crk); emi += GD * crk * (0.6 + gl) + GD * gl * 0.18 * (0.4 + 0.6 * ndv0) + vec3(1.0, 0.75, 0.5) * seam * gl * 0.3;
      thru = vec3(1.0, 0.82, 0.5) * 0.1; }
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0) * oSH, wrap = max(0.0, (ndl0 + 0.4) / 1.4) * mix(1.0, oSH, 0.7);
    vec3 key = vec3(1.3, 1.2, 1.05), ambC = mix(vec3(0.07, 0.17, 0.13), vec3(0.3, 0.2, 0.4), 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ) * uAmb;
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP);
    vec3 envC = mix(vec3(0.06, 0.14, 0.1), vec3(0.42, 0.3, 0.5), smoothstep(-0.35, 0.4, ru)) + vec3(1.0, 0.95, 0.85) * 1.6 * smoothstep(0.85, 0.97, dot(rr, uLS)) / (1.0 + rg * 5.0);
    vec3 col = a * (mix(ndl, wrap, 0.5) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (0.04 + 0.96 * frs * (1.0 - rg * 0.6));
    col += vel * a * pow(1.0 - ndv0, 2.2) * vec3(1.2, 1.0, 1.3) * 0.9 * occ;   // (velvet: a soft bright sheen at grazing angles)
    if (cc > 0.0) col += cc * (pow(nh, 220.0) * 4.0 * ndl + 0.35 * frs * envC) * occ;
    col += thru * (0.6 + 0.4 * max(0.0, -ndl0));   // (light through the thin parts)
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.45 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    col += emi * (1.0 - dead * 0.85);
    col += vec3(1.0, 0.8, 0.9) * clamp(uGlow2, 0.0, 1.0) * (0.22 + 0.45 * pow(1.0 - ndv0, 2.0));   // (a blow's flash)
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.95, 0.8, 0.66) * 0.72, dead * 0.72); }
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</GO-ORRUBEL-MAT>*/
  /*<GH-MAT ids 160..166 (v417 GH: 20k2nh God's Hand, 20k2ni Fault Line)>*/
  else if (id >= 160 && id <= 166) {   // ---- (v417 GH) Earth's Strongs in stone: 160 a sandstone plate (160.3 a terracotta plate; vA.y 1 on a bevel), 161 charcoal basalt (the core showing in the seams), 162 the fist's striking face (sandstone, runes cut in it lit amber by uGlow2), 163 bronze (the cuff), 164 champagne crystal, 165 a wedge (layered strata by its own height: champagne sandstone, terracotta, dark orange, a charcoal basalt root; amber light where it meets the floor), 166 amber mineral. uGlow the amber in the cracks, uKind the tier (2: deeper sculpted cracks), uSpill dust settled on top, uWear crumbling 0..1 (dulled, its light dying)
    float fr = vA.x - float(id), gg = clamp(uGlow, 0.0, 2.0), ndv0 = max(0.0, dot(n, uV)), up = dot(n, uUP), crm = clamp(uWear, 0.0, 1.0), w1 = vn(L.xy * 2.3 + L.z * 1.7), w2 = vn(L.yz * 7.0 + L.x * 4.0), w3 = vn(L.xz * 19.0 + L.y * 11.0);
    vec3 AMB1 = vec3(1.0, 0.45, 0.07), GOLD1 = vec3(1.35, 0.86, 0.32), HOT1 = vec3(1.5, 1.3, 0.95);
    if (id == 164 || id == 166) { vec3 hh = normalize(uLK + uV); float k = pow(ndv0, 1.2), sp = pow(max(0.0, dot(n, hh)), 70.0); vec3 c;   // crystal and mineral: glassy, lit from within, bright facet edges, a sharp glint
      if (id == 164) c = mix(vec3(0.4, 0.31, 0.19), vec3(1.05, 0.93, 0.72), 0.2 + 0.8 * k) * (0.6 + 0.45 * max(0.0, dot(n, uLK))) + vec3(1.0, 0.94, 0.8) * smoothstep(0.8, 1.0, edge) * 0.45 + vec3(1.0, 0.82, 0.5) * 0.2 * gg;
      else c = mix(vec3(0.34, 0.1, 0.01), vec3(1.15, 0.62, 0.14), k) * (0.55 + 0.7 * gg) + GOLD1 * smoothstep(0.8, 1.0, edge) * (0.3 + 0.5 * gg);
      c += vec3(1.0, 0.97, 0.9) * sp * 1.6 + pow(1.0 - ndv0, 3.0) * AMB1 * 0.35; c *= 1.0 - 0.55 * crm;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    metal = 0.0; F0 = vec3(0.04); rough = 0.8;
    if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 6.0), vn(L.zx * 6.0 + 3.0), vn(L.xy * 6.0 + 7.0)) - 0.5) * 0.22 + (vec3(vn(L.yz * 21.0 + 1.0), vn(L.zx * 21.0 + 4.0), vn(L.xy * 21.0 + 8.0)) - 0.5) * 0.12);   // (stone grain: lumps and grit in the light)
    if (uLow < 0.5 && id != 163) { vec3 an = abs(NL); vec2 cuv = (an.z >= an.x && an.z >= an.y ? L.xy : an.y >= an.x ? L.xz : L.yz) * 6.5 + fr * 3.0, ci = floor(cuv), cf = cuv - ci, bc = vec2(0.0); float d1 = 9.0, d2 = 9.0;   // (chisel facets: each cell of the face tilted its own way, a faint ridge between)
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), cc = ci + g, dd = g + vec2(hs(cc), hs(cc + 17.3)) * 0.8 + 0.1 - cf; float dq = dot(dd, dd); if (dq < d1) { d2 = d1; d1 = dq; bc = cc; } else if (dq < d2) d2 = dq; }
      n = normalize(n + (vec3(hs(bc + 3.1), hs(bc + 7.7), hs(bc + 11.9)) - 0.5) * (id == 165 ? 0.2 : 0.38)); cav += (1.0 - smoothstep(0.0, 0.07, sqrt(d2) - sqrt(d1))) * 0.3; }
    float c1 = abs(fract(dot(L, vec3(2.1, 1.3, 1.7)) + w1 * 1.5) - 0.5), c2 = abs(fract(dot(L, vec3(-1.6, 2.4, 1.1)) + w2 * 0.9) - 0.5), cw = 0.009 + 0.008 * uKind + 0.03 * crm, cm = min(c1, c2);
    float msk = smoothstep(0.6 - 0.12 * uKind - 0.3 * crm, 0.74 - 0.1 * uKind, vn(L.zx * 1.1 + L.y * 0.8 + fr * 5.0)), fis = smoothstep(cw, cw * 0.2, cm) * msk; cav += smoothstep(cw * 3.5, cw, cm) * msk * 0.3;   // (a few cracks here and there: more and deeper at Celestial, opening as it crumbles; darkened lips)
    if (id == 163) { metal = 1.0; alb = vec3(0.36, 0.22, 0.1) * (0.85 + 0.3 * w2); F0 = vec3(0.93, 0.64, 0.36) * (0.86 + 0.24 * w1); rough = 0.3 + 0.16 * w3; fis = 0.0;   // bronze: engraved bands, dull tarnish in places, a warm controlled sheen
      if (abs(fract(L.z * 30.0 + w1 * 0.4) - 0.5) < 0.07) cav += 0.5; if (w3 > 0.72) { F0 *= 0.72; rough = 0.58; } }
    else if (id == 161) { alb = vec3(0.075, 0.064, 0.058) * (0.75 + 0.5 * w2); rough = 0.9; float mv = vn(L.xy * 3.0 + L.z * 2.0 + vec2(uTime * 0.2, 0.0)); em += AMB1 * (0.05 + 0.55 * gg) * mv * mv; }   // charcoal basalt, smouldering
    else {
      float strata = sin((L.z + 0.07 * w1) * 46.0) * 0.5 + 0.5;   // (fine sedimentary layers)
      alb = vec3(0.7, 0.56, 0.38) * (0.8 + 0.28 * w1) * (0.92 + 0.12 * strata);
      if (fr > 0.15 && fr < 0.45) alb = vec3(0.6, 0.31, 0.16) * (0.82 + 0.3 * w1) * (0.92 + 0.1 * strata);   // (160.3: terracotta)
      if (id == 165) { float zz = L.z + 0.05 * (w1 - 0.5) + 0.03 * L.x, b = floor(zz * 4.5 + 3.0), hb = hs(vec2(b, 3.0 + fr * 10.0)), bl = abs(fract(zz * 4.5 + 3.0) - 0.5);   // (broad layers; its top face dusty pale)
        alb = (zz < -0.12 ? vec3(0.1, 0.085, 0.075) : hb < 0.28 ? vec3(0.68, 0.37, 0.19) : hb < 0.45 ? vec3(0.62, 0.33, 0.12) : vec3(0.8, 0.67, 0.48)) * (0.86 + 0.26 * w1) * (0.94 + 0.08 * strata); if (bl > 0.46) cav += 0.35;
        alb = mix(alb, vec3(0.84, 0.74, 0.58), smoothstep(0.45, 0.9, up) * 0.55); fis *= 0.5;
        em += AMB1 * (1.0 - smoothstep(0.0, 0.32, vW.z)) * (0.08 + 0.75 * gg) * (0.7 + 0.3 * w2); }   // (the amber of the crack below lighting its foot)
      alb = mix(alb, vec3(0.55, 0.27, 0.08), smoothstep(0.62, 0.85, w2) * 0.35);   // (dark orange weathering)
      alb = mix(alb, vec3(0.86, 0.76, 0.6), (id == 165 ? smoothstep(0.86, 1.0, edge) : smoothstep(0.55, 0.95, edge)) * (0.4 + 0.4 * w3));   // (pale chipped edges on the bevels; a wedge's facets only right at their rims)
      cav += smoothstep(0.82, 0.9, vn(L.xy * 13.0 + L.z * 7.0)) * (1.0 - uLow) * 0.5;   // (pits)
      if (id == 162) { vec2 q = L.xy * 9.0, ci = floor(q), f = fract(q) - 0.5; float h = hs(ci + 0.37), d = abs(f.x - (h - 0.5) * 0.3) + step(0.32, abs(f.y));   // (runes: a stem, a branch, a ring, cell by cell)
        if (h > 0.35) d = min(d, abs(f.y - f.x * (h > 0.6 ? 0.8 : -0.8) - 0.05) + step(0.3, abs(f.x))); if (fract(h * 7.1) > 0.5) d = min(d, abs(length(f - vec2(0.0, 0.17)) - 0.1));
        float rn = smoothstep(0.075, 0.03, d) * step(0.18, hs(ci + 9.1)); cav += rn * 0.7;
        em += mix(AMB1, HOT1, clamp(uGlow2 - 1.3, 0.0, 1.0) * 0.6) * rn * uGlow2 * 2.2 + AMB1 * 0.16 * uGlow2 * (1.0 - smoothstep(-0.2, 0.6, up)); } }
    cav += fis * (0.7 + 0.35 * uKind); alb *= 1.0 - 0.65 * fis;
    em += mix(vec3(0.75, 0.24, 0.03), mix(AMB1, GOLD1, gg * 0.4), smoothstep(cw * 0.7, cw * 0.15, cm)) * fis * (0.02 + (0.55 + 0.45 * uKind) * gg) * (0.8 + 0.2 * sin(uTime * 3.0 + L.x * 4.0 + L.z * 3.0));   // (amber light deep inside the cracks: ember red at the lips)
    alb = mix(alb, vec3(0.63, 0.54, 0.42), smoothstep(0.2, 0.9, up) * clamp(uSpill, 0.0, 1.0) * 0.6 * (0.6 + 0.4 * w1));   // (dust settled on top)
    alb *= 1.0 - 0.42 * crm; em *= 1.0 - 0.7 * crm; }
  /*</GH-MAT>*/
  /*<AB-MAT ids 190..209 (v418 AB: 02f3-abaddon-model.js, Abaddon the Eternal Moonlight)>*/
  else if (id >= 190 && id <= 209) {   // ---- (v418 AB) Abaddon, the Eternal Moonlight (02f3): 190 porcelain ivory (190.1 the mask: no veins, 190.2 an underside; vA.y 1 on a rim: gilded trim), 191 brushed platinum, 192 dark titanium (192.1 darker; sapphire light in its seams), 193 antique gold, 194 a sapphire light channel (vA.z its length: pulses run along it; 194.2 the halo's spear), 195 a claw's luminous cutting edge (vA.z 0 at the edge .. 1 inward), 196 the eye slit, 197 the moon (uGlow2: the black moon of the eclipse), 198 the heart's water and 199 its glass shell (both see-through: their own alpha), 200 a halo ring's metal (200.2 platinum; glowing runes), 201 a ring of light (see-through), 202 the lunar shell's dark inside (its seams lit), 203 the sea of the Ninth Tide (see-through; vA.z along its flow, vA.y 1 at its foaming rim). uGlow the body's light, uGlow2 the eye's / the blade edge's / the eclipse's, uKind a ring's phase, uTime
    float abF = vA.x - float(id), abG = clamp(uGlow, 0.0, 3.0), abT = uTime;
    float abNV = max(0.001, dot(n, uV)), abNL = dot(n, uLK), abDif = max(abNL, 0.0), abWr = clamp(abNL * 0.5 + 0.5, 0.0, 1.0);
    vec3 abR = 2.0 * abNV * n - uV; float abUp = dot(abR, uUP), abSb = max(dot(abR, uLK), 0.0), abSr = max(dot(abR, uLR), 0.0), abHz = abUp - 0.06;
    vec3 abEv = abUp > 0.0 ? mix(vec3(0.06, 0.08, 0.19), vec3(0.6, 0.68, 1.0), pow(clamp(abUp, 0.0, 1.0), 1.25)) : mix(vec3(0.08, 0.13, 0.32), vec3(0.012, 0.016, 0.045), clamp(-abUp * 2.5, 0.0, 1.0));
    abEv += vec3(0.85, 0.9, 1.0) * exp(-abHz * abHz / 0.003) * 0.55;   // (a moonlit horizon in its reflections)
    float abOcc = mix(0.35, 1.0, clamp(ao, 0.0, 1.0)), abFr = pow(1.0 - abNV, 5.0), abHm = 0.5 + 0.5 * dot(n, uUP);
    vec3 abKEY = vec3(1.5, 1.52, 1.68), abAmb = mix(vec3(0.09, 0.11, 0.24), vec3(0.4, 0.44, 0.64), abHm) * uAmb,   /* (v418 AB: brighter, so the porcelain reads in a dark room) */ abRim = pow(1.0 - abNV, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim;
    vec3 abC = vec3(0.0); float abA = 1.0;
    vec3 abG0 = vec3(0.92, 0.68, 0.34) * (abF > 0.05 && id == 193 ? 0.8 : 1.0), abGF = abG0 + (1.0 - abG0) * abFr;   // (the gilding every trim shares: antique gold, warm reflections of the night sky, a bright glint)
    vec3 abGold = (abG0 * (0.1 + 0.62 * abDif) * abKEY * 0.55 + abGF * mix(abEv, vec3(dot(abEv, vec3(0.33))) * vec3(1.0, 0.8, 0.5), 0.45) * 1.25 + vec3(1.0, 0.93, 0.78) * (pow(abSb, 70.0) * 2.4 + pow(abSb, 12.0) * 0.3) + abRim * 0.35) * abOcc;
    if (id == 190) {   // porcelain: a cool glaze, a pearl sheen at grazing angles, kintsugi veins and faint carved runes, gilded rims
      float abU = step(0.15, abF) * step(abF, 0.3), abMk = step(0.05, abF) * step(abF, 0.15), w1 = vn(L.xy * 2.1 + L.z * 1.4 + 7.0), w2 = vn(L.yz * 4.3 + L.x * 2.0);
      float abAr = step(0.32, abF) * step(abF, 0.45);   // (v418 AB round 2: 190.35 the armour blades - warm ivory, dense gold kintsugi cracks; 190.2 a dark navy undercoat; the blue only as light)
      vec3 alb = mix(vec3(0.93, 0.9, 0.83), vec3(0.07, 0.09, 0.2), abU) * (0.94 + 0.08 * w2);
      vec3 ir = 0.5 + 0.5 * cos(6.2832 * (abNV * 1.3 + w1 * 0.6 + vec3(0.0, 0.33, 0.67))), abEw = mix(abEv, vec3(dot(abEv, vec3(0.33))) * vec3(1.06, 1.0, 0.9), 0.6);
      float F = 0.04 + 0.96 * abFr;
      vec3 c = alb * (abDif * abKEY * vec3(1.0, 0.97, 0.9) + abAmb * 1.15) * abOcc + alb * vec3(0.16, 0.18, 0.28) * (1.0 - abWr) * 0.3;
      c += abEw * mix(vec3(1.0), ir * 1.3, 0.3) * F * (1.1 - abU * 0.5) * abOcc + vec3(1.0, 0.98, 0.95) * (pow(abSb, 160.0) * 2.2 + pow(abSb, 26.0) * 0.22) * abOcc + abRim * 0.4 * alb;
      float vq = 1.0 + abAr * 0.9, vv = abs(vn(L.xy * 1.7 * vq + L.z * 1.2 * vq + 3.0) - 0.5) + abs(vn(L.yz * 2.6 * vq + 1.0) - 0.5) * 0.35;
      float vein = (1.0 - abMk) * (1.0 - abU) * smoothstep(0.035 + abAr * 0.05, 0.012 + abAr * 0.022, vv) * smoothstep(0.35 - abAr * 0.3, 0.6 - abAr * 0.3, vn(L.zx * 1.1 + 9.0));
      vein = max(vein, abAr * (1.0 - abU) * smoothstep(0.06, 0.025, abs(vn(L.yz * 3.3 + L.x * 1.9 + 17.0) - 0.5)) * smoothstep(0.42, 0.62, vn(L.xy * 0.9 + 4.0)));   // (v418 AB round 3: a second, branching net of cracks on the armour)
      vec2 ru = vec2(L.x * 6.0 + L.y * 3.0, L.z * 9.0), rf = fract(ru); float rc = hs(floor(ru));
      float rune = (1.0 - abMk) * (1.0 - uLow) * step(0.72, rc) * step(0.5, vn(L.xz * 0.7 + 2.0)) * max(smoothstep(0.08, 0.03, abs(rf.x - 0.5)) * step(0.2, rf.y) * step(rf.y, 0.8), smoothstep(0.06, 0.02, abs(rf.y - 0.5)) * step(0.3, rf.x) * step(rf.x, 0.7) * step(0.86, rc));
      c = c * (1.0 - rune * 0.28) + vec3(0.25, 0.5, 1.2) * rune * 0.18 * (0.3 + abG);
      abC = mix(c, abGold, clamp(max(smoothstep(0.78 - abAr * 0.12, 0.93, edge), vein * 0.95), 0.0, 1.0)) + vec3(1.0, 0.7, 0.28) * vein * (0.12 + abAr * 0.4); }   // (v418 AB round 3: the kintsugi glows a little, warm, so it reads at the fight's size)
    else if (id == 193) abC = abGold;
    else if (id == 202) { float F = 0.04 + 0.96 * abFr; abC = vec3(0.012, 0.015, 0.032) * (0.4 + abWr) + abEv * F * 0.6 + vec3(0.2, 0.5, 1.4) * smoothstep(0.55, 1.0, edge) * (0.35 + abG * 0.6 + uGlow2 * 1.6); }
    else if (id == 191) { vec3 P0 = vec3(0.78, 0.8, 0.86), PF = P0 + (1.0 - P0) * abFr; float st = vn(vec2(L.x * 3.0 + L.y * 2.0, L.z * 46.0 + L.y * 9.0));   // brushed platinum: fine streaks along it
      abC = (P0 * (0.06 + 0.35 * abDif) * abKEY * 0.5 + PF * abEv * (0.85 + 0.35 * st) + vec3(1.0) * (pow(abSb, 50.0) * 1.6 * (0.7 + 0.6 * st) + pow(abSb, 8.0) * 0.12) + abRim * 0.4) * abOcc; }
    else if (id == 192) { vec3 T0 = vec3(0.075, 0.08, 0.11) * (abF > 0.05 ? 0.7 : 1.0), TF = T0 + (vec3(0.55, 0.58, 0.66) - T0) * abFr;   // dark titanium: panels with seams that hold a sapphire light
      float pn = fract(L.z * 3.2 + 0.25 * floor(L.x * 2.0)), seam = smoothstep(0.045, 0.0, min(pn, 1.0 - pn)) * (1.0 - uLow * 0.5), rg = 0.35 + 0.2 * vn(L.xy * 9.0 + L.z * 5.0);
      abC = (T0 * (0.15 + 0.85 * abDif) * abKEY + TF * abEv * 0.9 + vec3(0.8, 0.85, 1.0) * pow(abSb, 2.0 / (rg * rg)) * 0.9 + abRim * 0.6) * abOcc * (1.0 - seam * 0.5) + vec3(0.12, 0.4, 1.3) * seam * (0.15 + 0.6 * abG + uSpill); }
    else if (id == 194) { float fl = pow(0.5 + 0.5 * sin(ao * 18.0 - abT * 5.5), 5.0), fl2 = pow(0.5 + 0.5 * sin(ao * 7.0 - abT * 2.3 + 1.0), 3.0), k = (0.55 + 0.75 * abG) * (abF > 0.15 ? 1.5 : 1.0);   // a channel of sapphire light, pulses running along it
      abC = mix(vec3(0.06, 0.24, 1.0), vec3(0.75, 0.92, 1.35), fl * 0.7 + fl2 * 0.2) * k + vec3(0.1, 0.2, 0.5) * abNV; }
    else if (id == 195) { float x = clamp(ao, 0.0, 1.0), fl = vn(vec2(L.x * 1.5 + L.z * 1.5 - abT * 1.6, x * 3.0));   // the cutting edge: white-hot at the edge, sapphire, then deep blue into the blade
      vec3 e = mix(vec3(1.25, 1.4, 1.6), vec3(0.25, 0.6, 1.45), smoothstep(0.0, 0.35, x)); e = mix(e, vec3(0.03, 0.12, 0.6), smoothstep(0.35, 1.0, x));
      abC = e * (0.75 + 0.5 * abG + 0.6 * uGlow2) * (0.85 + 0.3 * fl) + abEv * (0.04 + 0.96 * abFr) * 0.8 + vec3(1.0) * pow(abSb, 90.0) * 2.0; }
    else if (id == 196) abC = vec3(0.8, 0.95, 1.6) * (0.9 + 1.4 * uGlow2) * (0.9 + 0.1 * sin(abT * 11.0));
    else if (id == 197) {   // the moon: maria and craters, lit by the key light and its own glow; the eclipse turns it black with a blue corona
      vec3 lp = normalize(L); vec2 mu = vec2(atan(lp.y, lp.x) * 0.9549, lp.z * 2.4);
      float cr = vn(mu * 2.0 + 3.0) * 0.55 + vn(mu * 5.0) * 0.28 + vn(mu * 11.0) * 0.17, mar = smoothstep(0.42, 0.62, vn(mu * 1.3 + 11.0));
      vec2 cc = mu * 3.2, ci = floor(cc), cf = fract(cc) - 0.5; float rr = length(cf + (vec2(hs(ci + 3.1), hs(ci + 7.7)) - 0.5) * 0.4), crat = step(0.55, hs(ci)) * (smoothstep(0.32, 0.22, rr) * 0.6 - smoothstep(0.22, 0.12, rr) * 0.35);
      vec3 ma = mix(vec3(0.82, 0.85, 0.95), vec3(0.42, 0.46, 0.62), mar) * (0.82 + 0.3 * cr) * (1.0 + crat * 0.6);
      abC = ma * (0.3 + 0.95 * abWr) * (0.9 + 0.5 * abG) + vec3(0.2, 0.4, 1.0) * 0.18 * (0.5 + abG) + vec3(0.55, 0.75, 1.3) * pow(1.0 - abNV, 2.5) * 0.6;
      abC = mix(abC, vec3(0.004, 0.005, 0.012), uGlow2 * 0.96) + vec3(0.35, 0.62, 1.5) * pow(1.0 - abNV, 3.0) * uGlow2 * 2.6; }
    else if (id == 198) {   // the heart's water: currents swirling round the moon, bright filaments, see-through
      vec3 lp = normalize(L); float an = atan(lp.y, lp.x);
      float sw = vn(vec2(an * 2.0 + lp.z * 3.0 + abT * 0.9, lp.z * 4.0 - abT * 0.5)), sw2 = vn(vec2(an * 4.0 - lp.z * 5.0 - abT * 1.3, lp.z * 7.0 + abT * 0.7) + 5.0);
      float fil = smoothstep(0.05, 0.0, abs(sw - 0.5)) + smoothstep(0.04, 0.0, abs(sw2 - 0.5)) * 0.6;
      vec3 cw = mix(vec3(0.02, 0.1, 0.45), vec3(0.3, 0.7, 1.35), sw * 0.6 + 0.2) * (0.6 + 0.6 * abG) + vec3(0.7, 0.9, 1.4) * fil * (0.5 + 0.7 * abG);
      cw = mix(cw, vec3(0.02, 0.03, 0.08), uGlow2 * 0.85) + vec3(0.3, 0.55, 1.4) * fil * uGlow2 * 0.4;
      vec3 cc = vec3(tone(cw.r), tone(cw.g), tone(cw.b)); abA = clamp(max(0.3 + 0.28 * sw + 0.4 * fil + 0.25 * (1.0 - abNV), max(cc.r, max(cc.g, cc.b)) * 0.9), 0.0, 0.94);
      gl_FragColor = vec4(min(cc * abA, vec3(abA)) * uAlpha, abA * uAlpha); return; }
    else if (id == 199) {   // the glass shell: clear, its reflections and fresnel rim, the heart's light caught in it
      vec3 cg = abEv * (0.04 + 0.96 * abFr) * 1.6 + vec3(1.0, 0.98, 1.0) * (pow(abSb, 200.0) * 4.0 + pow(abSb, 40.0) * 0.5) + vec3(0.6, 0.75, 1.0) * pow(abSr, 60.0) * 0.8 + vec3(0.25, 0.5, 1.2) * pow(1.0 - abNV, 2.0) * (0.3 + 0.4 * abG) * (1.0 - uGlow2 * 0.5);
      cg = vec3(tone(cg.r), tone(cg.g), tone(cg.b)); abA = clamp(0.04 + 0.7 * pow(1.0 - abNV, 3.0) + max(cg.r, max(cg.g, cg.b)) * 0.8, 0.0, 1.0);
      gl_FragColor = vec4(min(cg, vec3(abA)) * uAlpha, abA * uAlpha); return; }
    else if (id == 200) {   // a halo ring: gold (or platinum), its runes lit in a slow pulse running round it
      float an = atan(L.y, L.x), cell = floor(an * 7.6394 + 24.0), dd = fract(an * 7.6394) - 0.5, on = step(0.42, hs(vec2(cell, 3.0 + uKind))) * smoothstep(0.32, 0.12, abs(dd)) * step(0.35, abs(NL.z) + 0.2);
      float pl = pow(0.5 + 0.5 * sin(an * 3.0 - abT * 2.0 + uKind * 1.3), 6.0);
      vec3 PF = vec3(0.78, 0.8, 0.86) + (1.0 - vec3(0.78, 0.8, 0.86)) * abFr, plat = (vec3(0.78, 0.8, 0.86) * (0.06 + 0.35 * abDif) * abKEY * 0.5 + PF * abEv + vec3(1.0) * pow(abSb, 50.0) * 1.5 + abRim * 0.4) * abOcc;
      abC = (abF > 0.15 ? plat : abGold) + vec3(0.35, 0.65, 1.5) * on * (0.3 + 0.8 * abG + 1.2 * pl); }
    else if (id == 201 || id == 203) {
      if (id == 201) { float an = atan(L.y, L.x), pl = pow(0.5 + 0.5 * sin(an * 5.0 - abT * 3.0 + uKind * 1.7), 6.0);   // a ring of light: see-through, a pulse running round
        vec3 cl2 = vec3(0.3, 0.58, 1.4) * (0.55 + 0.6 * abG) + vec3(0.8, 0.9, 1.3) * pl * 0.8; cl2 = vec3(tone(cl2.r), tone(cl2.g), tone(cl2.b));
        abA = clamp(max(cl2.r, max(cl2.g, cl2.b)) * (0.45 + 0.55 * abNV), 0.0, 1.0); gl_FragColor = vec4(cl2 * abA * uAlpha, abA * uAlpha); return; }
      // the sea of the Ninth Tide: moving water (its normal stirred by two noises flowing along it), fresnel reflections, glints, foam at its rim, caustic threads
      vec2 fq = vec2(ao * 6.0 - abT * 1.2, edge * 3.0 + abT * 0.2); float wv = vn(fq * 2.0 + L.xy * 0.5), wv2 = vn(fq * 5.3 + 3.0);
      vec3 nn = normalize(n + (vec3(wv, wv2, 0.5) - 0.5) * 0.6); float nd2 = max(0.001, dot(nn, uV)), F = 0.04 + 0.96 * pow(1.0 - nd2, 5.0); vec3 r2 = 2.0 * nd2 * nn - uV; float sb2 = max(dot(r2, uLK), 0.0);
      float foam = smoothstep(0.75, 1.0, edge + wv2 * 0.25) + smoothstep(0.55, 0.9, wv2) * 0.25;
      float cau = smoothstep(0.03, 0.0, abs(wv - 0.5)) + smoothstep(0.025, 0.0, abs(wv2 - 0.5)) * 0.6;   // (v418 AB: clearer, lighter water - caustic threads and foam carry it, the body thin)
      vec3 cs = mix(vec3(0.06, 0.28, 0.66), vec3(0.32, 0.78, 1.25), wv * 0.6 + 0.2) * (0.6 + 0.6 * abG) + abEv * F * 1.3 + vec3(1.0) * pow(sb2, 120.0) * 2.5 + vec3(0.85, 0.95, 1.1) * foam * 0.9 + vec3(0.5, 0.85, 1.4) * cau * 0.7;
      cs = vec3(tone(cs.r), tone(cs.g), tone(cs.b)); abA = clamp(max(0.16 + 0.45 * F + foam * 0.6 + cau * 0.3 + 0.08 * wv, max(cs.r, max(cs.g, cs.b)) * 0.45), 0.0, 0.92);
      gl_FragColor = vec4(min(cs * abA, vec3(abA)) * uAlpha, abA * uAlpha); return; }
    gl_FragColor = vec4(vec3(tone(abC.r), tone(abC.g), tone(abC.b)) * uAlpha, uAlpha); return; }
  /*</AB-MAT>*/
  /*<BL-MAT ids 280..299 (v426 BL: 02f4-belial-model.js, Belial the World Pillar)>*/
  else if (id >= 280 && id <= 299) {   // ---- (v426 BL) Belial, the World Pillar (02f4): 280 ivory stone-ceramic (280.1 the faceplate: no joints or cracks; 280.3 weathered; masonry joints, carved grooves, hairline cracks lit amber by uGlow; vA.y 1 on a rim: gilded trim), 281 obsidian black metal (281.2 a recess; panel seams holding amber light), 282 weathered bronze (patina in its hollows), 283 antique gold (283.2 engraved), 284 an amber energy channel (vA.z along it: pulses), 285 an eye (uGlow2), 286 the Core's planet (bands, continents, amber fissures; uGlow2 compression to white heat), 287 its transparent amber field, 288 a ring's metal with runes lit in a pulse running round (288.3 a dark runic band: vA.z along, vA.y across), 289 a ring of light (see-through), 290 a temple wall (arched windows lit amber by uGlow), 291 roof tiles (gilded eaves and hips on vA.y), 292 banner cloth (maroon, a gold border and the sign), 293 weathered stone (293.3 carved runes lit by uGlow2; amber cracks by uGlow). uSpill 0..1 dissolves every one into gold dust (burning gold edges); uKind a ring's phase; uTime
    float bF = vA.x - float(id), bG = clamp(uGlow, 0.0, 3.0), bG2 = clamp(uGlow2, 0.0, 3.0), bT = uTime, bDE = 0.0;
    if (uSpill > 0.0) { float bDn = vn(L.xy * 4.3 + L.z * 2.7) * 0.55 + vn(L.yz * 11.0 + L.x * 6.0) * 0.3 + vn(L.xz * 23.0 + 5.0) * 0.15, bTh = uSpill * 1.15 - 0.08; if (bDn < bTh) discard; bDE = smoothstep(bTh + 0.09, bTh, bDn); }
    float bNV = max(0.001, dot(n, uV)), bNL = dot(n, uLK), bDif = max(bNL, 0.0), bWr = clamp(bNL * 0.5 + 0.5, 0.0, 1.0);
    vec3 bR = 2.0 * bNV * n - uV; float bUp = dot(bR, uUP), bSb = max(dot(bR, uLK), 0.0), bHz = bUp - 0.05;
    vec3 bEv = bUp > 0.0 ? mix(vec3(0.17, 0.14, 0.12), vec3(0.82, 0.74, 0.62), pow(clamp(bUp, 0.0, 1.0), 1.2)) : mix(vec3(0.24, 0.16, 0.08), vec3(0.035, 0.028, 0.022), clamp(-bUp * 2.5, 0.0, 1.0));
    bEv += vec3(1.0, 0.82, 0.52) * exp(-bHz * bHz / 0.004) * 0.6;   // (a warm stormlit horizon in its reflections)
    float bOcc = mix(0.38, 1.0, clamp(ao, 0.0, 1.0)), bFr = pow(1.0 - bNV, 5.0), bHm = 0.5 + 0.5 * dot(n, uUP);
    vec3 bKEY = vec3(1.62, 1.46, 1.24), bAmb = mix(vec3(0.11, 0.09, 0.09), vec3(0.42, 0.37, 0.32), bHm) * uAmb, bRim = pow(1.0 - bNV, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim;
    vec3 bAMB = vec3(1.0, 0.56, 0.12), bHOT = vec3(1.5, 1.2, 0.75), bG0 = vec3(1.0, 0.72, 0.33), bGF = bG0 + (1.0 - bG0) * bFr;
    float bEng = (1.0 - uLow) * smoothstep(0.075, 0.03, abs(fract(L.x * 5.0 + L.y * 3.0 + 0.6 * sin(L.z * 7.0 + L.x * 3.0)) - 0.5)) * step(0.45, vn(L.xz * 1.7 + L.y)) * (id == 283 && bF > 0.1 ? 1.0 : 0.45);   // (engraved filigree)
    vec3 bGold = (bG0 * (0.12 + 0.68 * bDif) * bKEY * 0.55 + bGF * mix(bEv, vec3(dot(bEv, vec3(0.33))) * vec3(1.0, 0.8, 0.5), 0.45) * 1.3 + vec3(1.0, 0.93, 0.76) * (pow(bSb, 60.0) * 2.4 + pow(bSb, 11.0) * 0.32) + bRim * 0.45) * bOcc * (1.0 - bEng * 0.45);
    vec3 bC = vec3(0.0); float bA = 1.0;
    if (id == 280) {   // ivory stone-ceramic: a warm glaze, masonry joints, carved grooves, weathering, hairline cracks with amber light deep in them, gilded rims
      float sm = step(0.05, bF) * step(bF, 0.15), wth = step(0.25, bF) * step(bF, 0.45), w1 = vn(L.xy * 1.9 + L.z * 1.3 + 3.0), w2 = vn(L.yz * 5.0 + L.x * 2.5);
      vec3 alb = vec3(0.86, 0.8, 0.68) * (0.9 + 0.12 * w2) * (1.0 - wth * 0.1 * w1);
      alb = mix(alb, vec3(0.58, 0.48, 0.36), wth * smoothstep(0.5, 0.85, w1) * 0.5);
      vec3 c = alb * (bDif * bKEY * vec3(1.0, 0.96, 0.88) + bAmb * 1.1) * bOcc + alb * vec3(0.18, 0.14, 0.1) * (1.0 - bWr) * 0.25;
      c += bEv * (0.035 + 0.965 * bFr) * 0.9 * bOcc + vec3(1.0, 0.97, 0.9) * (pow(bSb, 90.0) * 1.2 + pow(bSb, 18.0) * 0.12) * bOcc * (1.0 - wth * 0.6) + bRim * 0.35 * alb;
      vec2 bq = vec2((L.x + L.y) * 1.7, L.z * 3.4); float row = floor(bq.y); bq.x += 0.5 * mod(row, 2.0); vec2 bfq = fract(bq);
      float joint = (1.0 - sm) * (1.0 - uLow * 0.5) * max(smoothstep(0.035, 0.0, min(bfq.y, 1.0 - bfq.y)), smoothstep(0.03, 0.0, min(bfq.x, 1.0 - bfq.x)) * 0.8);
      c *= 1.0 - joint * 0.42;
      float ck = abs(vn(L.xy * 2.3 + L.z * 1.6 + 11.0) - 0.5) + abs(vn(L.yz * 3.7 + 2.0) - 0.5) * 0.4, crack = (1.0 - sm) * smoothstep(0.03, 0.008, ck) * smoothstep(0.4, 0.62, vn(L.zx * 0.9 + 7.0));
      c = c * (1.0 - crack * 0.6) + bAMB * crack * (0.12 + 0.85 * bG) + bHOT * crack * bG * bG * 0.25;
      bC = mix(c, bGold, clamp(smoothstep(0.8, 0.94, edge), 0.0, 1.0)); }
    else if (id == 281) { float rec = step(0.15, bF); vec3 T0 = vec3(0.03, 0.027, 0.03) * (rec > 0.5 ? 0.55 : 1.0), TF = T0 + (vec3(0.6, 0.55, 0.5) - T0) * bFr;   // obsidian: glossy black metal, panel seams holding amber light
      float pn = fract(L.z * 2.6 + 0.3 * floor(L.x * 1.8 + L.y * 1.8)), seam = smoothstep(0.05, 0.0, min(pn, 1.0 - pn)) * (1.0 - uLow * 0.5), rg = 0.18 + 0.14 * vn(L.xy * 8.0 + L.z * 4.0);
      bC = (T0 * (0.2 + 0.8 * bDif) * bKEY + TF * bEv * 1.05 + vec3(1.0, 0.92, 0.8) * pow(bSb, 2.0 / (rg * rg)) * 1.1 + bRim * 0.55) * bOcc * (1.0 - seam * 0.5) + bAMB * seam * (0.06 + 0.5 * bG) * (1.0 - rec * 0.5); bC = mix(bC, bGold, smoothstep(0.86, 0.97, edge) * (1.0 - rec)); }
    else if (id == 282) { float w1 = vn(L.xy * 3.0 + L.z * 2.0), w2 = vn(L.yz * 9.0 + L.x * 5.0), pat = smoothstep(0.55, 0.8, w1) * (0.6 + 0.4 * w2);   // weathered bronze: patina in its hollows, a warm sheen
      vec3 B0 = mix(vec3(0.62, 0.38, 0.2), vec3(0.22, 0.2, 0.14), pat * 0.7) * (0.85 + 0.25 * w2), BF = B0 + (1.0 - B0) * bFr; float rg = 0.32 + 0.25 * pat;
      bC = (B0 * (0.1 + 0.55 * bDif) * bKEY * 0.5 + BF * bEv * (1.0 - pat * 0.6) + vec3(1.0, 0.85, 0.65) * pow(bSb, 2.0 / (rg * rg)) * (0.9 - pat * 0.5) + bRim * 0.35) * bOcc + vec3(0.05, 0.06, 0.04) * pat * bAmb + bAMB * smoothstep(0.85, 1.0, edge) * bG * 0.25; }
    else if (id == 283) bC = bGold + bAMB * bEng * bG * 0.45;
    else if (id == 284) { float fl = pow(0.5 + 0.5 * sin(ao * 16.0 - bT * 4.5), 5.0), fl2 = pow(0.5 + 0.5 * sin(ao * 6.0 - bT * 1.9 + 1.0), 3.0), k = 0.6 + 0.8 * bG;   // amber energy, pulses running along it
      bC = mix(vec3(0.9, 0.38, 0.05), vec3(1.6, 1.25, 0.75), fl * 0.7 + fl2 * 0.25) * k + vec3(0.35, 0.18, 0.05) * bNV; }
    else if (id == 285) bC = mix(vec3(1.5, 0.75, 0.15), vec3(1.7, 1.45, 1.0), 0.3 + 0.3 * min(bG2, 1.5)) * (0.8 + 0.8 * bG2) * (0.92 + 0.08 * sin(bT * 9.0));
    else if (id == 286) { vec3 lp = normalize(L); float lat = lp.z, lon = atan(lp.y, lp.x);   // the planet: dense, banded, amber fissures and continents; compression turns it white-hot
      float bands = sin(lat * 15.0 + 2.0 * vn(vec2(lon * 2.0 + bT * 0.15, lat * 3.0))) * 0.5 + 0.5, cont = smoothstep(0.45, 0.62, vn(vec2(lon * 1.6 - bT * 0.2, lat * 2.4) + 4.0) * 0.7 + vn(vec2(lon * 4.0, lat * 6.0)) * 0.3);
      float fis = smoothstep(0.035, 0.0, abs(vn(vec2(lon * 3.0 - bT * 0.3, lat * 5.0) + 9.0) - 0.5));
      vec3 sf = mix(vec3(0.16, 0.09, 0.04), vec3(0.42, 0.26, 0.1), bands) * (0.6 + 0.4 * cont);
      vec3 c = sf * (0.5 + 0.8 * bWr) + bAMB * (fis * (0.9 + 1.1 * bG) + (1.0 - cont) * 0.2 * (0.5 + bG)) + vec3(1.0, 0.7, 0.3) * pow(1.0 - bNV, 2.5) * (0.5 + 0.6 * bG);
      bC = mix(c, bHOT * (1.0 + 0.6 * bG), clamp(bG2 * 0.55, 0.0, 0.9)) + vec3(1.0, 0.95, 0.85) * pow(bSb, 40.0) * 0.6; }
    else if (id == 287) { vec3 lp = normalize(L); float an = atan(lp.y, lp.x), sw = vn(vec2(an * 2.5 + lp.z * 3.0 - bT * 0.8, lp.z * 4.0 + bT * 0.4)), fil = smoothstep(0.05, 0.0, abs(sw - 0.5));   // the amber field: see-through, currents of light turning in it
      vec3 cs = vec3(1.0, 0.5, 0.1) * (0.15 + 0.6 * pow(1.0 - bNV, 2.0)) * (0.6 + 0.8 * bG) + vec3(1.4, 1.0, 0.55) * fil * (0.4 + 0.7 * bG) + bEv * (0.04 + 0.96 * bFr) * 0.6 + vec3(1.0, 0.95, 0.85) * pow(bSb, 120.0) * 3.0;
      cs = vec3(tone(cs.r), tone(cs.g), tone(cs.b)); bA = clamp(0.03 + 0.45 * pow(1.0 - bNV, 2.5) + fil * 0.25 + max(cs.r, max(cs.g, cs.b)) * 0.18, 0.0, 0.85);
      gl_FragColor = vec4(min(cs, vec3(bA)) * uAlpha, bA * uAlpha); return; }
    else if (id == 288) { float band = step(0.25, bF) * step(bF, 0.45), an = atan(L.y, L.x), crd = band > 0.5 ? ao * 14.0 : an * 7.6394 + 24.0, cell = floor(crd), dd = fract(crd) - 0.5, ac = band > 0.5 ? (edge - 0.5) * 2.0 : NL.z;   // runes lit in a pulse running round (or along a band)
      float h = hs(vec2(cell, 3.0 + uKind)), stem = smoothstep(0.1, 0.05, abs(dd - (h - 0.5) * 0.2)) * step(abs(ac), 0.72);
      float brn = h > 0.55 ? smoothstep(0.09, 0.035, abs(ac - dd * 1.4 * (h > 0.8 ? 1.0 : -1.0))) * step(abs(dd), 0.35) : smoothstep(0.09, 0.035, abs(ac - (h - 0.5) * 0.8)) * step(abs(dd), 0.3);
      float rune = max(stem, brn) * step(0.22, h) * (band > 0.5 ? 1.0 : step(0.25, abs(ac)) * 0.0 + 1.0);
      float pl = pow(0.5 + 0.5 * sin(crd * 0.45 - bT * 3.0 + uKind * 1.7), 6.0);
      vec3 base = band > 0.5 ? vec3(0.035, 0.028, 0.025) * (0.4 + bDif) + bEv * (0.04 + 0.96 * bFr) * 0.5 : bGold;
      bC = base * (1.0 - rune * 0.5) + mix(bAMB, bHOT, pl) * rune * (0.3 + 0.7 * bG + 1.0 * pl * (0.4 + bG2)); }
    else if (id == 289) { float an = atan(L.y, L.x), pl = pow(0.5 + 0.5 * sin(an * 5.0 - bT * 3.2 + uKind * 1.7), 6.0);   // a ring of light
      vec3 cl2 = vec3(1.1, 0.62, 0.16) * (0.55 + 0.6 * bG) + vec3(1.4, 1.15, 0.7) * pl * 0.8; cl2 = vec3(tone(cl2.r), tone(cl2.g), tone(cl2.b));
      bA = clamp(max(cl2.r, max(cl2.g, cl2.b)) * (0.45 + 0.55 * bNV), 0.0, 1.0); gl_FragColor = vec4(cl2 * bA * uAlpha, bA * uAlpha); return; }
    else if (id == 290) { vec3 an3 = abs(NL); float side = step(an3.z, max(an3.x, an3.y)); vec2 wq = an3.x > an3.y ? vec2(L.y, L.z) : vec2(L.x, L.z);   // a temple wall: ivory masonry, arched windows lit amber
      vec2 cq = vec2(wq.x * 2.4, wq.y * 2.6), ci = floor(cq), cf = fract(cq) - 0.5;
      float arch = cf.y < 0.05 ? abs(cf.x) - 0.17 : length(vec2(cf.x, cf.y - 0.05)) - 0.17, win = smoothstep(0.02, -0.02, arch) * step(-0.36, cf.y) * step(0.3, hs(ci + 7.0) + 0.25) * side;
      float frm = smoothstep(0.05, 0.0, abs(arch) - 0.035) * step(-0.38, cf.y) * side;
      vec3 alb = vec3(0.84, 0.78, 0.66) * (0.9 + 0.12 * vn(wq * 3.0));
      vec3 c = alb * (bDif * bKEY + bAmb * 1.1) * bOcc + bEv * (0.035 + 0.965 * bFr) * 0.7 * bOcc;
      float lit = 0.55 + 0.45 * hs(ci + 3.0), fl = 0.85 + 0.15 * sin(bT * 2.0 + hs(ci) * 20.0);
      c = mix(c, bGold, frm * 0.75 * (1.0 - uLow * 0.5));
      c = mix(c, mix(vec3(0.5, 0.2, 0.04), bHOT, 0.3 + 0.3 * cf.y) * lit * fl * (0.45 + 0.8 * bG), win);
      bC = mix(c, bGold, smoothstep(0.82, 0.95, edge)); }
    else if (id == 291) { float tl = fract(L.z * 9.0), tc = fract((L.x + L.y) * 6.0 + 0.5 * floor(L.z * 9.0)), gro = smoothstep(0.1, 0.0, tl) + smoothstep(0.07, 0.0, min(tc, 1.0 - tc)) * 0.6, w1 = vn(L.xy * 4.0);   // roof tiles: dark glazed rows, gilded eaves and hips
      vec3 T0 = mix(vec3(0.05, 0.04, 0.035), vec3(0.16, 0.1, 0.06), w1 * 0.6), TF = T0 + (vec3(0.6, 0.5, 0.4) - T0) * bFr;
      vec3 c = (T0 * (0.25 + 0.75 * bDif) * bKEY + TF * bEv * 0.9 + vec3(1.0, 0.9, 0.75) * pow(bSb, 30.0) * 0.6 + bRim * 0.4) * bOcc * (1.0 - gro * 0.45);
      bC = mix(c, bGold, smoothstep(0.75, 0.92, edge)); }
    else if (id == 292) { float wv = vn(vec2(L.y, L.z) * vec2(8.0, 2.0) + 3.0); vec3 alb = vec3(0.32, 0.05, 0.07) * (0.75 + 0.35 * wv);   // banner cloth: maroon, a gold border, the sign
      vec2 g = vec2(L.y, L.z + 0.55); float cir = abs(length(g - vec2(0.0, -0.08)) - 0.1), cre = abs(length(g - vec2(0.0, 0.12)) - 0.13) + step(0.12, g.y) * 9.0, gly = smoothstep(0.03, 0.015, min(cir, cre));
      vec3 c = alb * (bDif * bKEY * 0.9 + bAmb) * bOcc + vec3(0.5, 0.2, 0.2) * pow(1.0 - bNV, 3.0) * 0.4 + bRim * 0.25 * alb;
      bC = mix(c, bGold, max(gly, smoothstep(0.7, 0.9, edge))) + bAMB * gly * bG * 0.4; }
    else {   // 293 weathered stone: grain, chisel marks, carved runes (lit by uGlow2), cracks with amber light (uGlow), gilded bevels
      float w1 = vn(L.xy * 2.2 + L.z * 1.7), w2 = vn(L.yz * 7.0 + L.x * 4.0), w3 = vn(L.xz * 19.0 + L.y * 11.0);
      vec3 ns = uLow < 0.5 ? normalize(n + (vec3(vn(L.yz * 6.0), vn(L.zx * 6.0 + 3.0), vn(L.xy * 6.0 + 7.0)) - 0.5) * 0.3) : n; float dd2 = max(dot(ns, uLK), 0.0);
      vec3 alb = mix(vec3(0.42, 0.38, 0.33), vec3(0.64, 0.58, 0.49), w1) * (0.85 + 0.25 * w2) * (1.0 - 0.25 * smoothstep(0.7, 0.9, w3));
      vec3 c = alb * (dd2 * bKEY + bAmb * 1.05) * bOcc + bEv * (0.03 + 0.97 * bFr) * 0.4 * bOcc;
      if (bF > 0.25) { vec2 q = vec2(atan(L.y, L.x) * 2.546, L.z * 6.0), ci = floor(q), f = fract(q) - 0.5; float hh = hs(ci + 0.37), dr = abs(f.x - (hh - 0.5) * 0.3) + step(0.32, abs(f.y));
        if (hh > 0.35) dr = min(dr, abs(f.y - f.x * (hh > 0.6 ? 0.8 : -0.8) - 0.05) + step(0.3, abs(f.x))); float rn = smoothstep(0.075, 0.03, dr) * step(0.3, hs(ci + 9.1));
        c = c * (1.0 - rn * 0.45) + mix(bAMB, bHOT, 0.3) * rn * (0.25 + 1.6 * bG2); }
      float c1 = abs(fract(dot(L, vec3(2.1, 1.3, 1.7)) + w1 * 1.5) - 0.5), c2 = abs(fract(dot(L, vec3(-1.6, 2.4, 1.1)) + w2 * 0.9) - 0.5), fis = smoothstep(0.014, 0.003, min(c1, c2)) * smoothstep(0.55, 0.72, vn(L.zx * 1.1 + L.y * 0.8));
      c = c * (1.0 - fis * 0.7) + bAMB * fis * (0.05 + 1.2 * bG);
      bC = mix(c, bGold, smoothstep(0.88, 1.0, edge) * 0.6); }
    bC += bAMB * bDE * 2.2 + bHOT * bDE * bDE * 1.5;   // (the dissolve's burning gold edge)
    gl_FragColor = vec4(vec3(tone(bC.r), tone(bC.g), tone(bC.b)) * uAlpha, uAlpha); return; }
  /*</BL-MAT>*/
  /*<MD-MAT ids 495..499 (v450 MD: 20k7q-water-mobydick-model.js, Moby Dick the spirit whale)>*/
  else if (id >= 495 && id <= 499) {   // ---- (v450 MD) Moby Dick (20k7q): 495 its skin (vA.y round the body: 0 the back .. 0.5 the belly .. 1; vA.z along it: 0 the snout .. 1 the flukes' root): pearl white and pale silver in the light, deep blue-violet in shadow and along the belly, star fields and constellation lines drifting inside it, luminous contour lines, fine creases behind the head, a pearly fresnel edge; 496 a fin or fluke (vA.y 0 its middle .. 1 its free edge: translucent, glowing; vA.z along it); 497 an eye (vA.y 0 the pupil .. 1 behind it); 498 a tooth; 499 the inside of the mouth. uGlow the markings, uGlow2 the slam's flash, uFx the dissolve into foam (0..1), uTime the stars' drift. Colours in display space (no tone curve)
    float lit, ndv = max(0.0, dot(n, uV)), fres = pow(1.0 - ndv, 2.2), sv = edge, su = clamp(ao, 0.0, 1.0), dz = 0.0; vec3 c;
    if (uFx > 0.0) { if (dot(normalize(vN), uV) < 0.0) discard;   // (its inside never shows through the holes)
      float nz = vn(vec2(su * 24.0, sv * 17.0) + float(id) * 1.7) * 0.45 + vn(vec2(su * 61.0, sv * 43.0) + 5.0) * 0.2 + vn(vec2(su * 7.0, sv * 5.0) + 3.0) * 0.35, th = uFx * 1.25 - 0.15; if (nz < th) discard; dz = max(1.0 - smoothstep(th, th + 0.16, nz), uFx * 0.55); }   // (the dissolve: a noise front, its edge foaming white)
    if (id == 497) { float pu = 1.0 - smoothstep(0.12, 0.2, sv), ir = smoothstep(0.17, 0.24, sv) * (1.0 - smoothstep(0.36, 0.46, sv));
      c = cel3(vec3(0.02, 0.03, 0.1), vec3(0.05, 0.08, 0.22), vec3(0.12, 0.17, 0.4), n, lit) * (1.0 - 0.6 * pu) + vec3(0.35, 0.85, 1.25) * ir * (0.6 + 0.5 * uGlow) + vec3(1.0) * celSpec(n, 0.975) * 0.9; }
    else if (id == 498) c = cel3(vec3(0.42, 0.4, 0.52), vec3(0.82, 0.81, 0.84), vec3(1.0, 0.99, 0.95), n, lit) + vec3(0.25, 0.4, 0.6) * fres * 0.5;
    else if (id == 499) c = cel3(vec3(0.05, 0.02, 0.1), vec3(0.17, 0.07, 0.22), vec3(0.32, 0.15, 0.36), n, lit);
    else {
      float bk = id == 495 ? smoothstep(0.42, 0.86, 1.0 - abs(sv * 2.0 - 1.0)) * (1.0 - 0.65 * smoothstep(0.6, 0.82, su)) : 0.0;   // (v455 MD2: the belly's violet fading down the tail stock, so the raised tail reads pearl from any side)
      { float hm = 0.5 + 0.5 * dot(n, uUP), x = dot(n, uLK) * 0.85 + (hm - 0.5) * 0.5 - bk * 0.22; lit = 0.5 * smoothstep(0.0, 0.07, x) + 0.5 * smoothstep(0.4, 0.47, x);   // (its own cel bands: a broad shadow band under it, deep blue-violet)
        vec3 SH = mix(vec3(0.16, 0.14, 0.44), vec3(0.08, 0.06, 0.28), bk), MD = mix(vec3(0.58, 0.62, 0.86), vec3(0.3, 0.28, 0.64), bk), LI = mix(vec3(0.94, 0.96, 1.0), vec3(0.64, 0.64, 0.92), bk);   // (v455 MD2: the pearl kept, a deeper blue-violet under it)
        c = (lit < 0.5 ? mix(SH, MD, lit * 2.0) : mix(MD, LI, lit * 2.0 - 1.0)) * (0.86 + 0.2 * hm + 0.1 * clamp(x, -1.0, 1.0));
        c = mix(c, c * vec3(0.72, 0.74, 0.95), (1.0 - smoothstep(0.2, 0.85, x)) * smoothstep(0.5, 0.75, lit) * 0.6); }   // (v455 MD2: the lit pearl rolling off toward lilac before its shadow band, so the body reads round)
      c += vec3(0.07, 0.03, 0.12) * fres * (1.0 - bk) + vec3(0.9, 0.95, 1.0) * celSpec(n, 0.965) * 0.35 * (1.0 - bk);   // (a pearl's violet sheen toward its edge; a soft highlight)
      if (id == 495 && uLow < 0.5) { float w = abs(fract(sv * 64.0 + vn(vec2(su * 26.0, sv * 18.0)) * 1.6) - 0.5); c *= 1.0 - 0.09 * (1.0 - smoothstep(0.02, 0.12, w)) * smoothstep(0.33, 0.45, su) * (1.0 - bk * 0.5); }   // (fine creases along the body behind the head)
      // the stars inside: a slow-drifting field, brighter where the body is in shade; nebulae of violet light round them
      vec2 g = id == 495 ? vec2(su * 15.0 + uTime * 0.035, sv * 11.0) : vec2(su * 6.0 + uTime * 0.03, sv * 4.0 + 7.0);
      vec3 S3 = mdStars(g, uTime); float inner = 0.55 + 0.65 * (1.0 - lit), neb = vn(g * 0.32 + vec2(uTime * 0.02, 0.0)) * vn(g * 0.71 - 3.0);
      vec3 sc = mix(vec3(0.75, 0.9, 1.25), vec3(1.15, 0.98, 0.7), step(0.82, S3.z));
      c += vec3(0.05, -0.012, 0.06) * sin(ndv * 9.0 + su * 5.0 + sv * 3.0) * (1.0 - bk) * smoothstep(0.5, 0.9, lit);   // (mother-of-pearl: a faint shift of hue across the lit skin)
      c = mix(c, vec3(0.6, 0.66, 0.9), neb * 0.3 * smoothstep(0.5, 1.0, lit));   // (the slow star patterns show through the pearl as lilac clouds)
      c = mix(c, vec3(0.42, 0.62, 1.0), clamp((S3.x * 0.95 + S3.y * 0.5) * smoothstep(0.45, 1.0, lit), 0.0, 0.85));   // (v455 MD2: the constellations a little clearer on the lit pearl)   // (and its stars as blue points and lines where it is lit: light on white would not show)
      c += sc * S3.x * inner * 1.2 + vec3(0.55, 0.75, 1.2) * S3.y * 0.32 * inner + vec3(0.16, 0.1, 0.38) * neb * inner * (0.6 + 0.4 * bk);
      // the luminous contour lines: the flanks' lateral lines, the head's case, the dorsal ridge, a curve over the brow; a fin's glowing free edge
      float mk = 0.0;
      if (id == 495) { float sd = abs(sv - 0.5); mk = mdG((sd - 0.235 + 0.012 * sin(su * 26.0)) / 0.0075) * smoothstep(0.3, 0.36, su) * (1.0 - smoothstep(0.86, 0.95, su));
        mk += mdG((su - 0.3 + 0.06 * (sd * 2.0) * (sd * 2.0)) / 0.0045) * smoothstep(0.12, 0.3, sd) * 0.6 + mdG(min(sv, 1.0 - sv) / 0.009) * smoothstep(0.56, 0.62, su) * 0.75;   // (the head's case: a curve low on each side, swept back at the top)
        mk += mdG((su - 0.07 - 0.11 * (sd * 2.0) * (sd * 2.0)) / 0.005) * (1.0 - smoothstep(0.32, 0.46, sd)) * 0.55; }
      else mk = smoothstep(0.78, 0.98, sv) * 0.9 + mdG((fract(su * 5.0) - 0.5) / 0.05) * (1.0 - sv) * 0.12;
      c += vec3(0.45, 0.85, 1.3) * mk * (0.55 + 0.6 * uGlow);
      if (id == 496) c = mix(c, vec3(0.62, 0.86, 1.2), smoothstep(0.7, 1.0, sv) * 0.45);   // (translucent toward the edge)
    }
    if (id == 495 || id == 496) { float wl = uClip.x > 0.5 ? exp(-max(vW.z - uClip.y, 0.0) / 0.16) : 0.0, dn = clamp(0.45 - 0.75 * dot(n, uUP), 0.0, 1.0);
      c += vec3(0.16, 0.5, 0.62) * dn * (1.0 - lit) * 0.55 + vec3(0.3, 0.85, 1.0) * wl * (0.3 + 0.3 * fres); }   // (v455 MD2: the aqua water's light thrown up on its shaded underside, and its reflection glowing on the skin just above the waterline)
    c = mix(c, vec3(0.78, 0.92, 1.25), fres * fres * 0.6) + celRim(n) * 1.4;   // (the spectral edge)
    c += vec3(0.6, 0.85, 1.25) * uGlow2 * (0.3 + 0.7 * fres);
    c = mix(c, vec3(1.0, 1.02, 1.05), dz * 0.9) + vec3(0.4, 0.7, 1.0) * dz * 0.3;   // (the dissolve's foaming edge)
    gl_FragColor = vec4(min(c, vec3(1.0)) * uAlpha, uAlpha); return; }
  /*</MD-MAT>*/
  /*<GE-MAT ids 500..504, 510 (v451 GE, v455 GE2: 20k5yd-wind-goldeneagle-model.js, the Golden Eagle)>*/
  else if ((id >= 500 && id <= 504) || id == 510) {   // ---- (v451 GE; v455 GE2: 510 a feather's underside, as 500's variants: duller, barred; the occluders' shaped shadows; the face kept readable) the Golden Eagle (20k5yd): 500 a feather card (vA.x's tenth: 0 a primary, 1 a secondary, 2 a tertial, 3 a rectrix, 4 a covert; vA.y along it, 0 the quill .. 1 the tip; vA.z the card's index + its place across, 0 the leading edge .. 1 the trailing), 501 plumage (0 the body: vA.y 0 the tail .. 1 the neck, vA.z round, 0 the back .. 0.5 the belly; 1 the head; 2 a hackle; 3 the trousers; 4 a brow ridge), 502 horn (0 the ivory beak, vA.y 0 its root .. 1 the hook; 1 the cere and the scaled toes; 2 a talon; 3 the gape), 503 an eye (its local +x the gaze), 504 an air current between the layers (see-through, emissive: vA.y downstream, vA.z across). uGlow the air currents, uGlow2 a pulse of light (a beat, the inhale), uSpill the dissolve into golden feathers, uWear a seed. Colours in display space
    float gv = floor((vA.x - float(id)) * 10.0 + 0.5), gu = clamp(edge, 0.0, 1.0), gci = floor(ao + 0.0001), ga = ao - gci, ndv = max(0.0, dot(n, uV)), fres = pow(1.0 - ndv, 2.4), lit = 0.5, gz = 0.0, tt = uTime, gG = clamp(uGlow, 0.0, 2.0);
    vec3 c = vec3(0.0), em = vec3(0.0), JADE = vec3(0.14, 0.86, 0.6), MINT = vec3(0.62, 1.0, 0.86), CHAMP = vec3(1.0, 0.93, 0.74);
    if (uSpill > 0.0) { float nz = vn(L.xy * 7.0 + L.z * 4.0 + uWear * 23.0) * 0.55 + vn(L.yz * 19.0 + uWear * 5.0) * 0.3 + gu * 0.15, th = uSpill * 1.25 - 0.12; if (nz < th) discard; gz = 1.0 - smoothstep(th, th + 0.1, nz); }   // (the dissolve: noise fronts eat it away, each edge burning champagne gold)
    if (id == 504) { // the air current: streaks of jade and mint running downstream between the layers, feathered at every edge
      float fl = vn(vec2(gu * 4.5 - tt * 2.6 + uWear * 9.0, ga * 7.0)), f2 = vn(vec2(gu * 9.0 - tt * 4.1, ga * 15.0 + 3.0)), lq = (fract(ga * 5.0 + 0.15 * sin(gu * 6.0 - tt * 3.0)) - 0.5) / 0.07, ln = exp(-lq * lq);
      float a = (smoothstep(0.45, 0.85, fl) * 0.55 + ln * smoothstep(0.35, 0.8, f2) * 0.6) * smoothstep(0.0, 0.2, gu) * (1.0 - smoothstep(0.65, 1.0, gu)) * smoothstep(0.0, 0.15, ga) * (1.0 - smoothstep(0.85, 1.0, ga)) * gG * 1.05 * (1.0 - gz);
      if (a < 0.008) discard; vec3 ac = mix(JADE, MINT, smoothstep(0.5, 1.0, f2 + ln * 0.4)); a *= uAlpha; gl_FragColor = vec4(min(ac * a * 1.35, vec3(1.0)), a * 0.55); return; }
    if (id == 500 || id == 510) {
      float und = id == 510 ? 1.0 : 0.0;   // (v455 GE2: the underside of a feather)
      float sd = hs(vec2(gci + uWear * 31.0, gv * 3.1)), rp = gv < 0.5 ? 0.3 : gv > 3.5 ? 0.46 : 0.4, wl = ga < rp ? (ga - rp) / rp : (ga - rp) / (1.0 - rp), ed = 1.0 - abs(wl);
      vec3 B1 = vec3(0.44, 0.25, 0.075), G0 = vec3(0.8, 0.55, 0.2), md;   // (deep bronze at the roots, warm gold along the vanes; the coverts bronze with a golden fringe, deepest on the humerus and the back: the wing's roots, uWear < 0.72)
      if (gv > 3.5) { float rk = uWear < 0.705 ? 1.0 : clamp((0.75 - uWear) / 0.04, 0.0, 1.0); md = mix(vec3(0.6, 0.37, 0.12), vec3(0.24, 0.12, 0.035), rk * 0.85); md = mix(md * mix(0.75, 1.0, smoothstep(0.0, 0.5, gu)), mix(G0, vec3(0.62, 0.4, 0.14), rk * 0.6), smoothstep(0.66, 0.95, gu) * 0.8); }
      else { md = mix(B1, G0, smoothstep(0.08, 0.45, gu)); md = mix(md, vec3(0.4, 0.23, 0.07), smoothstep(0.6, 1.0, gu) * (gv < 0.5 ? 0.85 : gv < 1.5 ? 0.6 : 0.45)); }   // (the long feathers deep bronze-gold toward the tip: the champagne edge glows against it)
      md *= 0.9 + 0.2 * sd;
      if (und > 0.5) { md = mix(md, vec3(0.5, 0.38, 0.22), 0.4); if (gv < 3.5) md *= 1.0 - 0.24 * smoothstep(0.35, 0.7, abs(fract(gu * 6.0 + sd) - 0.5) * 2.0) * smoothstep(0.15, 0.3, gu); }   // (v455 GE2: the underside duller and cooler, dark bars across the flight feathers)
      if (uLow < 0.5) { float bb = fract(gu * (gv > 3.5 ? 14.0 : 34.0) - abs(wl) * 2.2 + sd * 3.0); md *= 0.93 + 0.07 * smoothstep(0.15, 0.5, bb) * smoothstep(0.95, 0.6, bb); }   // (the barbs: fine oblique lines down each vane)
      c = cel3(md * vec3(0.42, 0.36, 0.38) + vec3(0.02, 0.025, 0.05), md, md * 1.13 + vec3(0.05, 0.04, 0.015), n, lit);
      if (und > 0.5) c = max(c, md * vec3(0.66, 0.58, 0.5)) + vec3(0.06, 0.045, 0.02) + JADE * 0.06 * gG;   // (v455 GE2: the underside lifted by the light bounced off the floor and the jade air beneath)
      float rs = (ga - rp) / 0.018; c = mix(c, vec3(0.93, 0.86, 0.7) * (0.6 + 0.5 * lit), exp(-rs * rs) * (1.0 - smoothstep(0.75, 1.0, gu)) * (gv > 3.5 ? 0.35 : 0.8));   // (the ivory rachis)
      c *= 1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.08, ed)) * (1.0 - 0.6 * smoothstep(0.0, 0.08, gu));   // (a dark seam at the vane's edge: each feather reads against the next)
      if (und < 0.5) c *= 1.0 - (gv < 3.5 ? 0.42 : 0.3) * (gv < 3.5 ? 1.0 - smoothstep(0.14, 0.3 + 0.05 * sin(ga * 20.0 + gci * 1.7), gu) : 1.0 - smoothstep(0.0, 0.34, gu));   // (v455 GE2: contact shade where the row above lies over a feather's root, its edge scalloped by the coverts' tips)
      c += vec3(1.0, 0.9, 0.62) * celSpec(n, 0.94) * 0.22 * (0.5 + 0.5 * sd) * (1.0 - 0.7 * und);
      float ck = gv < 0.5 ? 1.0 : gv < 1.5 ? 0.55 : gv < 2.5 ? 0.3 : gv < 3.5 ? 0.6 : 0.0;   // (the luminous champagne edges: the primaries' brightest)
      em += CHAMP * ck * ((1.0 - smoothstep(0.0, 0.2, ed)) * 0.9 + (1.0 - smoothstep(0.0, 0.45, ed)) * 0.25) * smoothstep(0.3, 0.85, gu) * (wl > 0.0 ? 1.0 : 0.6) * (0.7 + 0.35 * uGlow2 + 0.15 * step(1.5, uKind)) * (1.0 - 0.55 * und);
      float fw = smoothstep(0.6, 0.92, vn(vec2(gu * 2.4 - tt * 1.8 + sd * 5.0, ga * 13.0 + gci * 3.1))) * (0.6 + 0.4 * sin(ga * 40.0 + gu * 3.0)), fe = smoothstep(0.5, 0.95, vn(vec2(gu * 8.0 - tt * 3.4, gci * 2.3 + sd * 7.0)));
      em += (JADE * fw * (1.0 - smoothstep(0.18, 0.55, gu)) * 0.9 + MINT * fe * (1.0 - smoothstep(0.0, 0.14, ed)) * smoothstep(0.2, 0.6, gu) * 0.45) * gG * (gv > 3.5 ? 0.6 : 1.0); }   // (the air between the layers: jade streaks out along the quills under the coverts, mint along the edges)
    else if (id == 501) {
      vec3 md; float sd = hs(vec2(floor(gu * 24.0), floor(ga * 28.0)) + uWear * 7.0);
      if (gv < 0.5) { float bel = 1.0 - abs(ga * 2.0 - 1.0), ch = smoothstep(0.42, 0.85, bel) * smoothstep(0.25, 0.8, gu), nape = smoothstep(0.82, 1.0, gu) * (1.0 - bel);   // (the body: the chest pale gold, the flanks gold, the back deep bronze; small round feathers in shingled rows)
        md = mix(vec3(0.33, 0.18, 0.06), vec3(0.72, 0.48, 0.18), smoothstep(0.15, 0.6, bel)); md = mix(md, vec3(0.98, 0.86, 0.55), ch); md = mix(md, vec3(0.92, 0.72, 0.32), nape * 0.8);
        vec2 f = fract(vec2(gu * 30.0, ga * 34.0 + floor(gu * 30.0) * 0.5)) - 0.5; float s2 = length(vec2(f.x * 1.2, f.y));
        md *= (0.9 + 0.14 * sd) * (1.0 - 0.14 * smoothstep(0.3, 0.5, s2) * (1.0 - uLow)); }
      else if (gv < 1.5) { float top = smoothstep(0.0, 0.25, L.z - 0.05), face = smoothstep(0.12, 0.3, L.x);   // (the head: golden cream, the crown and nape a richer gold with fine streaks, darker round the eye)
        md = mix(vec3(0.95, 0.83, 0.55), vec3(0.93, 0.7, 0.3), top * (1.0 - face * 0.6)); md = mix(md, vec3(0.62, 0.42, 0.18), face * (1.0 - top) * 0.45); md *= 0.92 + 0.12 * vn(vec2(L.x * 40.0, L.y * 12.0 + L.z * 30.0));
        vec3 eq = vec3(L.x - 0.23, abs(L.y) - 0.13, L.z - 0.075); md *= 1.0 - 0.42 * (1.0 - smoothstep(0.05, 0.13, length(eq * vec3(0.8, 1.6, 1.3)))); }   // (v455 GE2: a dark ring of feathers round each eye, under the brow: the face reads through the glow)
      else if (gv < 2.5) md = mix(vec3(0.85, 0.6, 0.22), vec3(1.0, 0.88, 0.55), gu) * (0.9 + 0.2 * hs(vec2(gci, 3.0)));   // (a hackle: golden, paling to its point)
      else if (gv < 3.5) md = mix(vec3(0.9, 0.74, 0.42), vec3(0.99, 0.9, 0.66), 0.5 + 0.5 * vn(L.xy * 30.0 + L.z * 18.0)) * 0.95;   // (the trousers: soft pale gold)
      else md = vec3(0.66, 0.45, 0.17);   // (the brow: a bronze-gold shelf)
      float pale = gv < 0.5 ? smoothstep(0.5, 0.9, 1.0 - abs(ga * 2.0 - 1.0)) * smoothstep(0.3, 0.8, gu) : 0.0;   // (the chest keeps its pale gold even turned from the light: a lighter shade band there)
      c = cel3(md * mix(vec3(0.42, 0.36, 0.4), vec3(0.7, 0.62, 0.58), pale) + vec3(0.02, 0.02, 0.045), md, md * 1.12 + vec3(0.05, 0.04, 0.02), n, lit);
      if (gv > 3.5) c += vec3(1.0, 0.85, 0.5) * celSpec(n, 0.95) * 0.25;
      em += MINT * fres * 0.06 * gG * (gv > 0.5 && gv < 1.5 ? 0.0 : 1.0); }
    else if (id == 502) {
      if (gv < 0.5) { vec3 md = mix(vec3(0.96, 0.91, 0.78), vec3(0.62, 0.56, 0.48), smoothstep(0.55, 1.0, gu)); c = cel3(md * vec3(0.55, 0.5, 0.55), md, min(md * 1.12 + 0.05, vec3(1.0)), n, lit) + vec3(1.0) * celSpec(n, 0.965) * 0.55; }   // (the ivory beak, a faint slate-honey at the hook, glossy)
      else if (gv < 1.5) { vec3 md = vec3(0.98, 0.76, 0.22) * (0.9 + 0.1 * smoothstep(0.1, 0.5, abs(fract(L.x * 26.0 + L.y * 9.0) - 0.5) * 2.0)); c = cel3(md * vec3(0.5, 0.36, 0.3), md, min(md * 1.15, vec3(1.0)), n, lit) + vec3(1.0, 0.95, 0.8) * celSpec(n, 0.96) * 0.3; }   // (the cere and the toes: gold-yellow scutes)
      else if (gv < 2.5) c = cel3(vec3(0.03, 0.025, 0.025), vec3(0.11, 0.09, 0.08), vec3(0.24, 0.21, 0.19), n, lit) + vec3(0.9, 0.85, 0.8) * celSpec(n, 0.95) * 0.6;   // (a talon: dark horn, a glossy edge)
      else c = vec3(0.16, 0.05, 0.04) * (0.6 + 0.4 * lit); }
    else { vec3 q = normalize(L); float rr = q.x > 0.0 ? length(q.yz) : 2.0, an = atan(q.z, q.y);   // (an eye: a bright emerald iris with fine rays round a black pupil, a dark rim, a wet highlight, its own glow)
      float pu = 1.0 - smoothstep(0.3, 0.36, rr), ir = 1.0 - smoothstep(0.82, 0.9, rr), ray = 0.75 + 0.25 * vn(vec2(an * 6.0, rr * 9.0));
      vec3 iris = mix(vec3(0.02, 0.4, 0.16), vec3(0.22, 0.95, 0.45), smoothstep(0.3, 0.85, rr)) * ray;
      c = mix(vec3(0.03, 0.06, 0.04), iris, ir); c = mix(c, vec3(0.01), pu); c *= 0.75 + 0.35 * max(0.0, dot(n, uLK));
      em += vec3(0.15, 0.9, 0.55) * ir * (1.0 - pu) * (0.35 + 0.3 * gG + 0.4 * uGlow2); c += vec3(1.0) * celSpec(n, 0.97) * 0.9; }
    float fce = id == 502 || (id == 501 && (abs(gv - 1.0) < 0.5 || gv > 3.5)) ? 1.0 : 0.0;   // (v455 GE2: the face: its rim and the pulse's sheen held down)
    if (uNOcc > 0.5 && uLow < 0.5 && id != 503) { float oS = occSH(vW, uLK), oA = occAO(vW, n); c *= mix(vec3(0.5, 0.4, 0.37), vec3(1.0), oS) * (0.62 + 0.38 * oA); }   // (v455 GE2: shaped shadows from the body's, the head's and the wing roots' occluders)
    c += celRim(n) * (1.3 - 0.6 * fce) + em + MINT * uGlow2 * fres * 0.35 * (1.0 - 0.75 * fce);
    c = mix(c, mix(CHAMP * 1.15, MINT, 0.4), gz * 0.9) + vec3(1.0, 0.8, 0.35) * gz * 0.25;   // (v455 GE2: the dissolve's edge burning champagne into mint wind)
    gl_FragColor = vec4(min(c, vec3(1.0)) * uAlpha, uAlpha); return; }
  /*</GE-MAT>*/
  /*<SM-MAT ids 400..429 (v435 SM: 02f5-samael-model.js, Samael the First Cataclysm)>*/
  else if (id >= 400 && id <= 429) {   // ---- (v435 SM) Samael (02f5): 400 obsidian black lacquer (400.2 a recess; 400.3 a plate: molten cracks glowing through it; vA.y 1 a rim: burnished gold trim), 401 dark titanium (brushed; 401.3 ribbed), 402 burnished gold (402.2 engraved), 403 a molten crimson channel (vA.z along it: pulses; 403.3 a lit slot), 404 living plasma (404.3 the horns' core: pulses flowing to the tips, uGlow2 white heat), 405 an eye, 406 the Heart of Ruin's star (uGlow2 0..1 crimson to white-hot), 407 its corona (see-through), 408 a containment ring (runes lit in a pulse; uKind its phase; 408.3 a band), 409 a ring of light, 410 the lattice cage (open cells), 411 a black glass blade (411.3 its molten cutting edge), 412 molten rock (412.3 hotter), 413 horn armour (ridged lacquer, engraved gold; 413.3 the molten crimson underside), 414 the meteor's plasma shell, 415 an incandescent mote, 416 a crescent blade of plasma (vA.y 1 its cutting edge; vA.z along it). uSpill: the dissolve into crimson embers. Approximates PBR (a lacquer's fresnel and sharp reflections, brushed metal, gold's tinted reflection) with the scene's analytic environment: a violet-crimson sky, a burning horizon, a glowing ground
    float sF = vA.x - float(id), sG = clamp(uGlow, 0.0, 4.0), sG2 = clamp(uGlow2, 0.0, 3.0), sT = uTime, sDE = 0.0;
    if (uSpill > 0.0) { float sDn = vn(L.xy * 4.7 + L.z * 2.9) * 0.55 + vn(L.yz * 12.0 + L.x * 6.0) * 0.3 + vn(L.xz * 25.0 + 3.0) * 0.15, sTh = uSpill * 1.15 - 0.08; if (sDn < sTh) discard; sDE = smoothstep(sTh + 0.1, sTh, sDn); }
    float sNV = max(0.001, dot(n, uV)), sNL = dot(n, uLK), sDif = max(sNL, 0.0), sWr = clamp(sNL * 0.5 + 0.5, 0.0, 1.0);
    vec3 sR = 2.0 * sNV * n - uV; float sUp = dot(sR, uUP), sSb = max(dot(sR, uLK), 0.0), sHz = sUp - 0.05;
    vec3 sEv = sUp > 0.0 ? mix(vec3(0.12, 0.07, 0.11), vec3(0.46, 0.34, 0.46), pow(clamp(sUp, 0.0, 1.0), 1.3)) : mix(vec3(0.32, 0.09, 0.03), vec3(0.04, 0.02, 0.02), clamp(-sUp * 2.5, 0.0, 1.0));
    sEv += vec3(1.0, 0.45, 0.18) * exp(-sHz * sHz / 0.004) * 0.7;   // (a burning horizon in its reflections)
    float sOcc = mix(0.42, 1.0, clamp(ao, 0.0, 1.0)), sFr = pow(1.0 - sNV, 5.0), sHm = 0.5 + 0.5 * dot(n, uUP);
    vec3 sKEY = vec3(1.55, 1.4, 1.26), sAmb = mix(vec3(0.1, 0.05, 0.06), vec3(0.36, 0.3, 0.34), sHm) * uAmb, sRim = pow(1.0 - sNV, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim;
    vec3 sCR = vec3(0.75, 0.05, 0.02), sOR = vec3(1.45, 0.5, 0.08), sWH = vec3(1.7, 1.45, 1.05), sG0 = vec3(1.0, 0.64, 0.28), sGF = sG0 + (1.0 - sG0) * sFr;
    float sEng = 0.0; vec3 sGold = vec3(0.0);   // (v444 SL: the gold and its engraving worked out only for the materials that show them: 400, 402, 410, 413; the same values)
    if (id == 400 || id == 402 || id == 410 || id == 413) { sEng = (1.0 - uLow) * smoothstep(0.07, 0.025, abs(fract(L.x * 5.5 + L.z * 3.0 + 0.6 * sin(L.y * 7.0 + L.x * 3.0)) - 0.5)) * step(0.45, vn(L.xz * 1.9 + L.y));
      sGold = (sG0 * (0.1 + 0.62 * sDif) * sKEY * 0.55 + sGF * mix(sEv, vec3(dot(sEv, vec3(0.33))) * vec3(1.0, 0.75, 0.45), 0.4) * 1.35 + vec3(1.0, 0.88, 0.7) * (pow(sSb, 60.0) * 2.4 + pow(sSb, 10.0) * 0.3) + sRim * 0.4) * sOcc * (1.0 - sEng * 0.4) * 1.25; }
    vec3 sC = vec3(0.0); float sA = 1.0;
    if (id == 400 || id == 413) {   // black lacquer (the armour, the horns): near-black, a deep clear coat with sharp reflections, panel seams, cracks glowing molten
      float rec = step(0.15, sF) * step(sF, 0.25), crk = step(0.25, sF), hornIn = id == 413 ? step(0.25, sF) : 0.0;
      if (hornIn > 0.5) {   // the horn's underside: crimson lacquer lit from within, darker ridges across it, flowing heat
        float rid = 0.5 + 0.5 * sin(ao * 120.0), fl = pow(0.5 + 0.5 * sin(ao * 22.0 - sT * 3.0), 3.0);
        float cel = abs(vn(L.xy * 15.0 + L.z * 9.0 + 3.0) - 0.5) + abs(vn(L.yz * 19.0 + L.x * 7.0 + 9.0) - 0.5) * 0.5, lines = smoothstep(0.06, 0.015, cel) * (1.0 - uLow * 0.5);   // (v435 SM concept2: lava seen through a net of dark scale-seams)
        vec3 hc = mix(vec3(0.62, 0.05, 0.02), vec3(1.45, 0.5, 0.08), clamp(0.15 + 0.25 * sG + 0.25 * fl + 0.35 * smoothstep(0.25, 0.0, cel), 0.0, 1.0)) * (0.8 + 0.2 * rid) * 1.35;
        sC = hc * (1.0 - lines * 0.45) + vec3(1.0, 0.75, 0.6) * pow(sSb, 40.0) * 0.8 + sEv * sFr * 0.5 + vec3(1.0, 0.6, 0.3) * sRim * 0.4;
        sC = mix(sC, sGold, smoothstep(0.82, 0.96, edge)); }
      else {
        vec3 T0 = vec3(0.022, 0.016, 0.02) * (rec > 0.5 ? 0.5 : 1.0), TF = T0 + (vec3(0.55, 0.48, 0.5) - T0) * sFr;
        float rg = id == 413 ? 0.12 + 0.05 * sin(ao * 120.0) : 0.1 + 0.08 * vn(L.xy * 7.0 + L.z * 4.0), pn = fract(L.z * 2.3 + 0.35 * floor(L.x * 1.6 + L.y * 1.6)), seam = smoothstep(0.045, 0.0, min(pn, 1.0 - pn)) * (1.0 - uLow * 0.5) * (id == 413 ? 0.0 : 1.0);
        float ann = 0.0;   // (v435 SM concept2: no annulation ridges: the horn is scaled)   // (the horn's annulation ridges)
        sC = (T0 * (0.2 + 0.8 * sDif) * sKEY + TF * sEv * 1.15 + vec3(1.0, 0.9, 0.85) * pow(sSb, 2.0 / (rg * rg)) * 1.25 + sRim * 0.55) * sOcc * (1.0 - seam * 0.5) * (1.0 - ann * 0.25);
        bool sCk = crk > 0.5 || id == 400 && rec < 0.5; float ck = 0.0, sCz = 0.0;   // (v444 SL: the crack noise only where cracks can show (not the horns' scaled outer half), its mask's noise once for the crack and its halo; the same values)
        if (sCk) { ck = abs(vn(L.xy * 2.6 + L.z * 1.7 + 11.0) - 0.5) + abs(vn(L.yz * 4.1 + 2.0) - 0.5) * 0.45; sCz = smoothstep(0.3, 0.5, vn(L.zx * 1.1 + 7.0)); }
        float crack = sCk ? smoothstep(0.085, 0.02, ck) * sCz * (crk > 0.5 ? 1.0 : 0.8) : 0.0;
        float halo = sCk ? smoothstep(0.22, 0.03, ck) * sCz * 0.4 : 0.0;   // (the molten light bleeding round each crack, as the concept: the body glowing red through its armour)
        sC = sC * (1.0 - crack * 0.7) + mix(sCR, sOR, clamp(0.08 + sG * 0.3, 0.0, 1.0)) * 1.9 * (crack * (0.95 + 0.9 * sG) + halo * (0.6 + 0.5 * sG)) + sWH * crack * sG * sG * 0.08 + sCR * seam * (0.18 + 0.35 * sG) + vec3(1.0, 0.12, 0.05) * pow(1.0 - sNV, 2.5) * 0.32 * (1.0 - rec);   // (a crimson fresnel: the furnace's light caught along the lacquer's rims)
        if (id == 413) {   // (v435 SM concept2) the horn's outer half: tight, flush, overlapping dragon scales drawn by u (ao, along the horn) and v (edge, round the tube): gold-rimmed, molten in their seams
          float ru = ao * 18.0, row = floor(ru), fu = fract(ru), fv = fract(edge * 3.0 + 0.5 * mod(row, 2.0)) - 0.5, ev = 0.62 + 0.36 * (1.0 - pow(abs(2.0 * fv), 1.3));   // (larger, fewer scales: rounded, ending in a point toward the tip)
          float on = step(fu, ev), up = clamp(fu / ev, 0.0, 1.0), hi = smoothstep(ev - 0.16, ev - 0.03, fu) * on, sm2 = abs(fu - ev), mol = smoothstep(0.03, 0.0, sm2) * (1.0 - uLow * 0.3), sh = (1.0 - on) * (1.0 - 0.6 * smoothstep(ev, 1.0, fu)), side = smoothstep(0.05, 0.0, 0.5 - abs(fv)) * on;
          sC = sC * (0.5 + 0.7 * pow(up, 1.5)) * (1.0 - 0.7 * sh) * (1.0 - 0.5 * side) + vec3(1.0, 0.85, 0.75) * pow(sSb, 14.0) * 0.4 * up * on;   // (each scale lifting toward its free edge, a shadow under it)
          sC = mix(sC, sGold * 0.85, hi * 0.6); sC = mix(sC, mix(sCR, sOR, 0.3 + 0.3 * sG) * 1.8, mol); }   // (a bronze-gold highlight on its edge, the molten seam only in the thin gap)
        else sC = mix(sC, sGold, smoothstep(0.8, 0.95, edge) * (1.0 - rec)); } }
    else if (id == 401) { float rib = step(0.25, sF), br = vn(vec2(L.x * 40.0 + L.y * 40.0, L.z * 2.0)), rg = 0.28 + 0.1 * br;   // dark titanium: brushed gunmetal, a cool sheen, worn bevels
      vec3 T0 = vec3(0.16, 0.16, 0.18) * (0.85 + 0.25 * br) * (rib > 0.5 ? 0.7 + 0.3 * smoothstep(0.2, 0.0, abs(fract(L.z * 9.0) - 0.5)) : 1.0), TF = T0 + (1.0 - T0) * sFr * 0.5;
      sC = (T0 * (0.15 + 0.75 * sDif) * sKEY * 0.6 + TF * sEv * 0.9 + vec3(0.9, 0.9, 1.0) * pow(sSb, 2.0 / (rg * rg)) * 0.8 + sRim * 0.4) * sOcc + vec3(0.5, 0.48, 0.5) * smoothstep(0.7, 1.0, edge) * 0.25 + sCR * smoothstep(0.85, 1.0, edge) * sG * 0.15; }
    else if (id == 402) sC = sGold + sOR * sEng * sG * 0.35 + sOR * smoothstep(0.85, 1.0, edge) * sG * 0.2;
    else if (id == 403) { float fl = pow(0.5 + 0.5 * sin(ao * 18.0 - sT * 5.0), 5.0), fl2 = pow(0.5 + 0.5 * sin(ao * 7.0 - sT * 2.1 + 1.0), 3.0), k = 0.55 + 0.6 * sG, slot = step(0.25, sF);   // molten crimson, pulses running along it
      float hk = clamp(0.25 + 0.3 * sG + 0.5 * fl * (1.0 - slot) + 0.2 * fl2, 0.0, 2.0); sC = (hk < 1.0 ? mix(sCR, sOR, hk) : mix(sOR, sWH, hk - 1.0)) * k * (slot > 0.5 ? 0.85 + 0.15 * sin(sT * 7.0 + L.x * 9.0) : 1.0) + vec3(0.3, 0.05, 0.02) * sNV; }
    else if (id == 404) { float core = step(0.25, sF);   // living plasma: dark crust cells over a turbulent molten glow (the horns' core: heat flowing to the tips)
      vec2 pq = core > 0.5 ? vec2(ao * 26.0 - sT * 1.8, (L.z + L.y) * 3.0) : L.xy * 2.6 + L.z * 1.3 + vec2(sT * 0.25, -sT * 0.18);
      float w1 = vn(pq), w2 = vn(pq * 2.7 + 5.0 + sT * 0.4), crust = smoothstep(0.42, 0.62, w1 * 0.65 + w2 * 0.35), pul = core > 0.5 ? pow(0.5 + 0.5 * sin(ao * 30.0 - sT * 6.0), 4.0) : 0.5 + 0.5 * sin(sT * 2.3 + w1 * 6.0);
      float hk = clamp(0.18 + 0.3 * sG + 0.3 * pul * w2 + (core > 0.5 ? 0.15 + sG2 * ao * 1.2 : 0.0), 0.0, 2.2);   // (crimson first, orange in its hottest veins, as the concept)
      vec3 hot = (hk < 1.0 ? mix(sCR, sOR, hk * 0.45) : mix(sOR, sWH, min(1.0, hk - 1.0))) * 2.1;
      float vein = smoothstep(0.66, 0.82, w2);
      sC = mix(hot * (0.7 + 0.6 * w2) + sOR * vein * 0.45, vec3(0.05, 0.008, 0.008) + hot * 0.18, crust * (0.55 - 0.2 * min(1.0, sG * 0.5))) + vec3(1.0, 0.2, 0.1) * pow(1.0 - sNV, 2.0) * 0.3 * (0.5 + sG); }
    else if (id == 405) sC = mix(vec3(1.4, 0.12, 0.05), vec3(1.7, 1.2, 0.8), clamp(0.15 + 0.3 * sG2, 0.0, 1.0)) * (0.8 + 0.7 * sG2) * (0.92 + 0.08 * sin(sT * 11.0));
    else if (id == 406) { vec3 lp = normalize(L); float lat = asin(clamp(lp.z, -1.0, 1.0)), lon = atan(lp.y, lp.x);   // the dying star: convection cells, sunspots, a bright limb; white-hot with uGlow2
      vec2 g1 = vec2(lon * 4.0 + sT * 0.35, lat * 5.0 - sT * 0.2), g2 = vec2(lon * 9.0 - sT * 0.6, lat * 11.0 + sT * 0.3);
      float cells = vn(g1) * 0.6 + vn(g2) * 0.4, gran = smoothstep(0.35, 0.75, cells), spot = smoothstep(0.78, 0.86, vn(vec2(lon * 1.7 + sT * 0.08, lat * 2.2) + 7.0)), turb = vn(vec2(lon * 3.0 + sin(lat * 6.0 + sT), lat * 4.0 - sT * 0.5) + 3.0);
      float hk = clamp(0.55 + 0.25 * gran + 0.2 * turb + 0.25 * sG + 0.9 * sG2 - 0.6 * spot * (1.0 - sG2 * 0.6), 0.0, 2.4), limb = pow(1.0 - sNV, 1.6);
      vec3 hot = hk < 1.0 ? mix(sCR, sOR, hk) : mix(sOR, sWH, min(1.0, hk - 1.0));
      sC = hot * (0.75 + 0.6 * gran) * (1.0 - 0.35 * limb * (1.0 - sG2)) + sOR * limb * 0.5 + sWH * max(0.0, sG2 - 0.6) * 0.6; }
    else if (id == 407) { vec3 lp = normalize(L); float an = atan(lp.y, lp.x), sw = vn(vec2(an * 3.0 + lp.z * 3.0 - sT * 1.2, lp.z * 5.0 + sT * 0.5)), fil = smoothstep(0.06, 0.0, abs(sw - 0.5)), fr = pow(1.0 - sNV, 1.8);   // the corona: turbulent plasma, see-through
      vec3 cs = mix(sCR, sOR, 0.4 + 0.3 * sG2) * (0.25 + 0.9 * fr) * (0.6 + 0.6 * sG) + mix(sOR, sWH, sG2 * 0.6) * fil * (0.6 + 0.6 * sG);
      cs = vec3(tone(cs.r), tone(cs.g), tone(cs.b)); sA = clamp(0.05 + 0.6 * fr + fil * 0.35, 0.0, 0.9);
      gl_FragColor = vec4(min(cs, vec3(sA)) * uAlpha, sA * uAlpha); return; }
    else if (id == 408) { float band = step(0.25, sF), an = atan(L.y, L.x), crd = band > 0.5 ? ao * 14.0 : an * 7.6394 + 24.0, cell = floor(crd), dd = fract(crd) - 0.5, ac = band > 0.5 ? (edge - 0.5) * 2.0 : NL.z;   // titanium with crimson runes, a pulse running round
      float h = hs(vec2(cell, 5.0 + uKind)), stem = smoothstep(0.1, 0.05, abs(dd - (h - 0.5) * 0.2)) * step(abs(ac), 0.72), brn = smoothstep(0.09, 0.035, abs(ac - dd * 1.4 * (h > 0.6 ? 1.0 : -1.0))) * step(abs(dd), 0.35), rune = max(stem, brn) * step(0.25, h);
      float pl = pow(0.5 + 0.5 * sin(crd * 0.45 - sT * 3.6 + uKind * 1.7), 6.0); vec3 T0 = vec3(0.15, 0.15, 0.17);
      vec3 base = (T0 * (0.2 + 0.7 * sDif) * sKEY * 0.6 + (T0 + (1.0 - T0) * sFr * 0.5) * sEv + vec3(0.9) * pow(sSb, 30.0) * 0.6) * sOcc;
      sC = base * (1.0 - rune * 0.6) + mix(sCR, sOR, pl) * rune * (0.35 + 0.6 * sG + 1.1 * pl * (0.4 + sG2)); }
    else if (id == 409) { float an = atan(L.y, L.x), pl = pow(0.5 + 0.5 * sin(an * 5.0 - sT * 3.0 + uKind * 1.7), 6.0);   // a ring of crimson-gold light
      vec3 cl2 = mix(vec3(1.0, 0.18, 0.05), vec3(1.3, 0.7, 0.25), 0.4 + 0.3 * pl) * (0.55 + 0.5 * sG) + vec3(1.5, 1.1, 0.7) * pl * 0.6; cl2 = vec3(tone(cl2.r), tone(cl2.g), tone(cl2.b));
      sA = clamp(max(cl2.r, max(cl2.g, cl2.b)) * (0.45 + 0.55 * sNV), 0.0, 1.0); gl_FragColor = vec4(cl2 * sA * uAlpha, sA * uAlpha); return; }
    else if (id == 410) { vec3 lp = normalize(L); vec2 q = vec2(atan(lp.y, lp.x) * 2.2, asin(clamp(lp.z, -1.0, 1.0)) * 2.6); vec2 hsz = vec2(1.0, 1.7320508), ha = mod(q, hsz) - hsz * 0.5, hb = mod(q - hsz * 0.5, hsz) - hsz * 0.5, gv = dot(ha, ha) < dot(hb, hb) ? ha : hb;   // the lattice cage: a hexagonal frame, the cells open
      float hd = max(dot(abs(gv), vec2(0.5, 0.8660254)), abs(gv.x)); if (hd < 0.4) discard;
      vec3 T0 = vec3(0.14, 0.13, 0.15); sC = (T0 * (0.25 + 0.7 * sDif) * sKEY * 0.6 + (T0 + (1.0 - T0) * sFr * 0.5) * sEv + vec3(1.0) * pow(sSb, 40.0) * 0.8) * sOcc;
      sC = mix(sC, sGold, smoothstep(0.47, 0.5, hd) * 0.8) + sOR * (0.2 + 0.4 * sG) * (1.0 - sNV) * 0.4; }
    else if (id == 411) { float tip = 1.0 - clamp(ao, 0.0, 1.0), side = step(0.25, sF);   // black glass: a dark mirror with a molten edge (the facet rims toward its tip; a prism's sides)
      vec3 T0 = vec3(0.025, 0.015, 0.02), TF = T0 + (vec3(0.6, 0.5, 0.55) - T0) * sFr;
      vec3 c = (T0 * (0.2 + 0.7 * sDif) * sKEY + TF * sEv * 1.2 + vec3(1.0, 0.9, 0.85) * pow(sSb, 120.0) * 2.2 + sRim * 0.6) * sOcc;
      float hotE = side > 0.5 ? 1.0 : pow(clamp(edge, 0.0, 1.0), 3.0) * (0.25 + 0.75 * tip), hk = clamp(0.3 + 0.5 * sG + 0.3 * sin(sT * 3.0 + L.x * 4.0) * 0.3, 0.0, 2.0);
      sC = c + (hk < 1.0 ? mix(sCR, sOR, hk) : mix(sOR, sWH, hk - 1.0)) * hotE * (0.35 + 0.5 * sG); }
    else if (id == 412) { float hot = step(0.25, sF), w1 = vn(L.xy * 2.4 + L.z * 1.8), w2 = vn(L.yz * 7.0 + L.x * 4.0);   // molten rock: basalt, glowing fissures and a hot underside
      vec3 alb = mix(vec3(0.07, 0.055, 0.06), vec3(0.16, 0.12, 0.11), w1) * (0.8 + 0.3 * w2), c = alb * (sDif * sKEY + sAmb) * sOcc + sEv * sFr * 0.3;
      float c1 = abs(fract(dot(L, vec3(2.2, 1.4, 1.8)) + w1 * 1.5) - 0.5), c2 = abs(fract(dot(L, vec3(-1.7, 2.5, 1.2)) + w2 * 0.9) - 0.5), fis = smoothstep(0.03, 0.005, min(c1, c2));
      float hk = clamp(0.4 + 0.4 * sG + 0.5 * hot, 0.0, 2.0); vec3 lava = hk < 1.0 ? mix(sCR, sOR, hk) : mix(sOR, sWH, hk - 1.0);
      sC = c * (1.0 - fis * 0.8) + lava * (fis * (0.6 + 0.6 * sG) + max(0.0, -n.z) * 0.15 * sG + hot * smoothstep(0.55, 0.8, w2) * 0.4 * sG); }
    else if (id == 414) { vec3 lp = normalize(L); float st2 = vn(vec2(lp.y * 9.0 + lp.z * 4.0, L.x * 2.5 + sT * 9.0)), fr = pow(1.0 - sNV, 1.5), front = smoothstep(-0.2, 0.9, lp.x);   // the meteor's shell: streaming plasma, white-hot at its front
      float k = clamp(0.15 + 0.7 * front * front + 0.35 * st2 + 0.15 * sG, 0.0, 1.8); vec3 cs = (k < 1.0 ? mix(sCR, sOR, k) : mix(sOR, sWH, k - 1.0)) * (0.3 + 0.8 * fr + 0.3 * front) * (0.6 + 0.4 * sG2);
      sA = clamp(0.06 + 0.55 * fr * (0.5 + 0.5 * st2) + 0.3 * front * st2, 0.0, 0.85); cs = vec3(tone(cs.r), tone(cs.g), tone(cs.b)) * sA;   // (premultiplied: the colour carries its own alpha, staying crimson)
      gl_FragColor = vec4(cs * uAlpha, sA * uAlpha); return; }
    else if (id == 415) { float k = clamp(0.8 + 0.4 * sG, 0.0, 2.0); sC = (k < 1.0 ? mix(sCR, sOR, k) : mix(sOR, sWH, k - 1.0)) * (0.8 + 0.4 * sNV); }
    else if (sF > 0.25) { float v = clamp(edge, 0.0, 1.0), u2 = clamp(ao, 0.0, 1.0), fl = vn(vec2(u2 * 9.0 - sT * 4.0, v * 2.5 + sT * 0.7)), fl2 = vn(vec2(u2 * 23.0 - sT * 7.0, v * 6.0));   // (v435 SM concept2) 416.3 a flame ribbon: crimson fire streaming off it, hot at its root, tattered and fading to its tip
      float bd = smoothstep(0.0, 0.3 + 0.2 * fl2, v) * smoothstep(1.0, 0.7 - 0.2 * fl, v), k = clamp(0.3 * pow(1.0 - u2, 2.5) + 0.15 * fl + 0.08 * sG, 0.0, 2.0);
      vec3 cs = (k < 1.0 ? mix(sCR, sOR, k) : mix(sOR, sWH, min(1.0, k - 1.0))) * (1.0 + 0.6 * fl) * 1.3; cs = vec3(tone(cs.r), tone(cs.g), tone(cs.b));
      sA = clamp(bd * pow(1.0 - u2, 0.7) * (0.5 + 0.7 * fl + 0.3 * fl2) * 1.6, 0.0, 0.95) * smoothstep(0.0, 0.06, u2 + 0.02); gl_FragColor = vec4(cs * sA * uAlpha, sA * uAlpha); return; }
    else { float v = clamp(edge, 0.0, 1.0), u2 = clamp(ao, 0.0, 1.0), fl = vn(vec2(u2 * 14.0 - sT * 5.0, v * 3.0 + sT));   // 416 a crescent of plasma: a white-hot cutting edge, crimson inward, fading to nothing toward the arc's centre
      float ends = smoothstep(0.0, 0.15, u2) * smoothstep(1.0, 0.85, u2), k = clamp(0.3 + 1.6 * pow(v, 3.0) + 0.3 * fl + 0.3 * sG, 0.0, 2.3);
      vec3 cs = (k < 1.0 ? mix(sCR, sOR, k) : mix(sOR, sWH, min(1.0, k - 1.0))) * (0.6 + 0.6 * fl); cs = vec3(tone(cs.r), tone(cs.g), tone(cs.b));
      sA = clamp((0.08 + 0.9 * pow(v, 2.2) + 0.25 * fl * v) * ends, 0.0, 1.0); gl_FragColor = vec4(cs * sA * uAlpha, sA * uAlpha); return; }
    sC += sOR * sDE * 2.0 + sWH * sDE * sDE * 1.2;   // (the dissolve's burning crimson edge: it breaks into embers)
    gl_FragColor = vec4(vec3(tone(sC.r), tone(sC.g), tone(sC.b)) * uAlpha, uAlpha); return; }
  /*</SM-MAT>*/
  /*<SF-MAT ids 490..494 (v450 SF: 20k6j-fire-snakeflame-model.js, Snake Flame, the serpent of living flame)>*/
  else if (id >= 490 && id <= 494) {   // ---- (v450 SF) 490 the body's volcanic plates (a body slice: vA.y its place along the body, 0 the neck .. 1 the tail; vA.z 1 mid-slice .. 0 at a joint; its own normal NL.z the back (+) or the belly (-)): dark basalt plates in staggered shingled rows, orange-gold fire in every seam, the molten core showing between the belly's scutes and at the joints; 491 the head's angular plates (491.2 the mouth, palate and nostrils: molten flesh; 491.4 the lower jaw's plates), 492 fang and horn bone (vA.z 1 at its root .. 0 at its tip; 492.3 a black horn with molten cracks), 493 an amber eye (its own +x the gaze, +z up: a slit pupil), 494 a flame membrane (crests, fins, the tail's flame: vA.y 0 the root .. 1 the tip, vA.z across 0..1; see-through, premultiplied). uGlow the fire (1 at rest, to 3 in the last second), uGlow2 white heat (the collapse), uSpill the dissolve (burning away into embers), uKind the tier 0..2 (gold in the seams, richer flames), uWear a per-part seed, uTime the flow
    float fF = vA.x - float(id), fG = clamp(uGlow, 0.0, 3.5), fG2 = clamp(uGlow2, 0.0, 2.0), fT = uTime, fDE = 0.0, fK = clamp(uKind, 0.0, 2.0);
    float fNV = max(0.001, dot(n, uV)), fHm = 0.5 + 0.5 * dot(n, uUP);
    vec3 fCR = vec3(0.85, 0.11, 0.02), fOR = vec3(1.65, 0.58, 0.08), fGD = vec3(1.9, 1.25, 0.42), fWH = vec3(2.1, 1.85, 1.35);
    float fAn = atan(NL.z, NL.y); vec2 fQ = id == 490 ? vec2(edge * 46.0, fAn * 1.75) : vec2(L.x * 3.4 + L.z * 1.3, L.y * 3.4 - L.z * 0.9);
    if (uSpill > 0.0) { float dn = vn(fQ * 1.3 + 3.1 + uWear * 5.0) * 0.6 + vn(fQ * 4.1 + 7.7) * 0.4, th = uSpill * 1.12 - 0.06; if (dn < th) discard; fDE = smoothstep(th + 0.12, th, dn); }
    if (id == 494) { float al = clamp(edge, 0.0, 1.0), ac = clamp(ao, 0.0, 1.0), cx = abs(ac - 0.5) * 2.0;
      float fl = vn(vec2(ac * 5.0 + uWear * 11.0, al * 3.2 - fT * 3.4)), fl2 = vn(vec2(ac * 13.0 + uWear * 7.0, al * 7.0 - fT * 6.1));
      float w = 1.0 - al * (0.8 + 0.3 * fl), body = smoothstep(w + 0.02, w - 0.24, cx) * smoothstep(1.0, 0.8 - 0.22 * fl2, al);   // (a tongue of flame tapering to its tip, its outline eaten by the flicker)
      float k = clamp(1.12 - al * 1.05 + (1.0 - cx) * 0.48 + 0.3 * (fl2 - 0.5) + 0.25 * (fG - 1.0) + 0.22 * fK, 0.0, 3.0), root = 1.0 - smoothstep(0.0, 0.16, al);
      vec3 cs = k < 1.0 ? mix(fCR, fOR, k) : k < 2.0 ? mix(fOR, fGD, k - 1.0) : mix(fGD, fWH, min(1.0, k - 2.0));
      cs = mix(cs, vec3(0.36, 0.07, 0.02) + fOR * 0.22, root * 0.55) * (0.85 + 0.35 * fl);   // (its root an ember membrane, part of the body)
      float A = clamp(body * (0.7 + 0.45 * fl + 0.3 * root) * (1.0 - 0.6 * fDE), 0.0, 0.97);
      cs = vec3(tone(cs.r), tone(cs.g), tone(cs.b)); cs = mix(cs, vec3(1.0, 0.95, 0.86), min(1.0, fG2 * 0.5));
      gl_FragColor = vec4(cs * A * uAlpha, A * 0.8 * uAlpha); return; }
    if (id == 493) { vec3 p = normalize(L); float fr = clamp(p.x, -1.0, 1.0), rr = length(p.yz), iris = smoothstep(0.5, 0.58, fr);
      float slit = smoothstep(0.1, 0.05, abs(p.y) / max(0.05, 1.0 - pow(abs(p.z) / 0.75, 2.0))) * iris, fib = 0.75 + 0.25 * vn(vec2(atan(p.z, p.y) * 9.0, rr * 14.0));
      vec3 ic = mix(vec3(1.95, 1.25, 0.28), vec3(1.25, 0.42, 0.05), smoothstep(0.1, 0.8, rr)) * fib * (0.75 + 0.3 * fG), c = mix(vec3(0.16, 0.05, 0.02), ic, iris);
      c = mix(c, vec3(0.06, 0.0, 0.0) + fCR * 0.35 * fG, slit * 0.92);   // (the slit's depth glows a little red)
      vec3 hh = normalize(uLK + uV); c += vec3(1.0, 0.95, 0.85) * (smoothstep(0.9, 0.93, dot(n, hh)) * 1.4 + pow(1.0 - fNV, 3.0) * 0.4); c = mix(c, fWH, fG2 * 0.5);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 nn = n, alb = vec3(0.05), emi = vec3(0.0); float gloss = 0.35, seam = 0.0, kh = 0.6 + 0.3 * (fG - 1.0) + 0.12 * fK;
    if (id == 490) { float s = clamp(edge, 0.0, 1.0), bk = NL.z, jt = clamp(ao, 0.0, 1.0), bel = smoothstep(-0.25, -0.5, bk); vec3 TA = normalize(uM0);
      vec2 q = vec2(s * 46.0, fAn * 1.75); q.y += mod(floor(q.x), 2.0) * 0.5; if (bel > 0.5) q = vec2(s * 30.0, fAn * 0.6 + 0.5);
      vec2 ci = floor(q), cf = fract(q); float hv = hs(ci + uWear * 0.1), ay = abs(cf.y - 0.5);
      float e = bel > 0.5 ? min(0.5 - abs(cf.x - 0.5), 0.5 - ay) * 1.2 : min(min((1.0 - cf.x) * 0.9 - ay * 0.55 + 0.06, (0.5 - ay) * 1.2), (cf.x + 0.04) * 1.6);   // (a shield-shaped plate pointing to the tail; the belly's broad scutes)
      float sw = mix(0.026, 0.075, bel) + 0.022 * (1.0 - jt); seam = 1.0 - smoothstep(sw * 0.35, sw, e);
      if (uLow < 0.5) nn = normalize(n - TA * 0.22 * (1.0 - seam) * (1.0 - 0.6 * bel) * (cf.x - 0.2));   // (each plate tilted up toward its free edge: angular, shingled)
      float g1 = vn(vec2(s * 260.0, fAn * 9.0) + hv * 7.0), g2 = vn(vec2(s * 90.0, fAn * 3.0) + hv * 3.0);
      alb = mix(vec3(0.03, 0.027, 0.03), vec3(0.085, 0.068, 0.065), 0.55 * hv + 0.45 * g2) * (1.0 - 0.45 * smoothstep(0.72, 0.88, g1)); alb += vec3(0.06, 0.055, 0.055) * smoothstep(0.1, 0.04, e) * (1.0 - seam);   // (vesicles; ash-pale worn edges)
      alb = mix(alb, vec3(0.022, 0.02, 0.024), smoothstep(0.75, 0.95, bk) * 0.5); gloss = (0.18 + 0.2 * hv) * (0.4 + g1);
      kh += 0.25 * sin(fT * 4.0 - s * 42.0 + hv * 3.0);   // (pulses of heat running down the seams toward the tail)
      float k = kh + 0.35 * bel; vec3 hc = k < 1.0 ? mix(fCR, fOR, clamp(k, 0.0, 1.0)) : k < 2.0 ? mix(fOR, fGD, k - 1.0) : mix(fGD, fWH, min(1.0, k - 2.0));
      emi += hc * seam * (1.0 + 0.6 * fG) + fCR * exp(-max(e, 0.0) / 0.035) * 0.22 * fG * (1.0 - seam);   // (the seams' fire, and the plates' edges red-hot from beneath) (v452 SF2: brighter)
      emi += mix(fOR, fGD, 0.4) * bel * (0.08 + 0.75 * seam) * (0.7 + 0.4 * fG) + mix(fCR, fOR, 0.6) * pow(1.0 - jt, 3.0) * 0.45 * fG;   // (the molten core showing under the belly and at the joints)
      emi += fGD * step(0.986, hs(floor(vec2(s * 420.0, fAn * 15.0)))) * fK * 0.6 * (1.0 - seam); }   // (gold flecks at the higher tiers)
    else if (id == 491) { if (fF > 0.1 && fF < 0.3) { float rg = 0.5 + 0.5 * sin(L.x * 34.0 + vn(L.yz * 9.0) * 3.0), k = 1.0 + 0.35 * (fG - 1.0) + 0.3 * rg;   // 491.2 the mouth: molten flesh, ridged
          alb = vec3(0.3, 0.05, 0.02); emi = (k < 1.0 ? mix(fCR, fOR, k) : mix(fOR, fGD, min(1.0, k - 1.0))) * (0.55 + 0.25 * rg) * (0.8 + 0.3 * fG); gloss = 0.7; }
      else { vec2 p = vec2(L.x * 2.7 + fF * 3.0, L.y * 3.1 + L.z * 2.2); vec2 pi = floor(p), pf = fract(p); float d1 = 9.0, d2 = 9.0; vec2 pc = vec2(0.0);
        for (int ii = -1; ii <= 1; ii++) for (int jj = -1; jj <= 1; jj++) { vec2 gq = vec2(float(ii), float(jj)), o = vec2(hs(pi + gq), hs(pi + gq + 17.3)) * 0.8 + 0.1, dd = gq + o - pf; float l = dot(dd, dd); if (l < d1) { d2 = d1; d1 = l; pc = pi + gq; } else if (l < d2) d2 = l; }
        float ed = sqrt(d2) - sqrt(d1), hv = hs(pc + 3.7); seam = 1.0 - smoothstep(0.03, 0.09, ed);
        alb = mix(vec3(0.034, 0.03, 0.033), vec3(0.095, 0.074, 0.068), hv) * (0.85 + 0.3 * (1.0 - sqrt(d1))); alb += vec3(0.06, 0.055, 0.05) * smoothstep(0.14, 0.07, ed) * (1.0 - seam); gloss = 0.3 + 0.15 * hv;
        float k = kh + 0.2 * sin(fT * 3.0 + hv * 6.0); emi += (k < 1.0 ? mix(fCR, fOR, clamp(k, 0.0, 1.0)) : mix(fOR, fGD, min(1.0, k - 1.0))) * seam * (0.8 + 0.5 * fG) + fCR * smoothstep(0.14, 0.05, ed) * 0.14 * fG * (1.0 - seam); } }
    else { float tip = 1.0 - clamp(ao, 0.0, 1.0);
      if (fF > 0.2) { float cr = smoothstep(0.05, 0.0, abs(vn(vec2(L.x * 5.0 + L.z * 2.0, L.y * 5.0 + L.z * 3.0) + uWear * 3.0) - 0.5));   // 492.5 a black horn: obsidian, molten cracks
          alb = vec3(0.035, 0.03, 0.035); gloss = 0.45; emi += mix(fCR, fOR, 0.5 + 0.3 * (fG - 1.0)) * cr * (0.6 + 0.5 * fG) + fOR * pow(tip, 3.0) * 0.35 * fG; }
      else { alb = mix(vec3(0.16, 0.1, 0.07), mix(vec3(0.8, 0.72, 0.58), vec3(0.97, 0.92, 0.8), tip), smoothstep(0.0, 0.3, tip)); gloss = 0.8; emi += fOR * 0.1 * pow(tip, 2.0) * fG; } }   // 492 fang bone: charred at the root, ivory, its point lit through
    if (id < 492) emi += mix(fOR, fGD, 0.25) * pow(1.0 - fNV, 2.6) * (0.16 + 0.12 * fG) * (0.8 + 0.2 * sin(fT * 9.0 + L.x * 5.0 + L.y * 3.0));   // (v452 SF2: the skin's heat glowing round its silhouette, flickering: the fire emanating from it)
    float ndl = dot(nn, uLK), b = 0.5 * smoothstep(-0.02, 0.07, ndl) + 0.5 * smoothstep(0.42, 0.5, ndl);   // (cel bands: shadow, midtone, light)
    vec3 amb = mix(vec3(0.34, 0.1, 0.03), vec3(0.13, 0.12, 0.16), fHm) * uAmb;   // (the fire under it lights it from below)
    vec3 c = alb * (vec3(1.55, 1.4, 1.25) * mix(0.16, 1.0, b) + amb * 1.25) * (1.0 - 0.6 * seam);
    vec3 hh = normalize(uLK + uV); c += vec3(1.0, 0.9, 0.8) * smoothstep(0.94, 0.965, dot(nn, hh)) * gloss * 0.7 * (1.0 - seam) * (0.4 + 0.6 * b);
    c += pow(1.0 - fNV, 2.4) * max(0.0, dot(nn, uLR) + 0.35) * uRim * 0.5;
    c += emi + fOR * fDE * 2.2 + fWH * fDE * fDE * 1.2; c = mix(c, fWH * 0.85 + emi * 0.25, min(1.0, fG2 * 0.55));
    gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
  /*</SF-MAT>*/
  /*<RZ-MAT ids 600..629 (v464 RZ-M: 02f7-raziel-model.js, Raziel the Twin Revelation)>*/
  else if (id >= 600 && id <= 629) {   // ---- (v464 RZ-M) Raziel (02f7). uWear the side: 0 Lux (fire: ivory ceramic, burnished gold heat-stained at its edges, dark titanium, molten conduits), 1 Umbra (ice: silver-white ceramic, platinum, dark cobalt, sapphire, cyan conduits, frost on its edges), 2 by the vertex's own y (+y Lux: the torso, the tail). 600 ceramic armour (600.2 an underside; 600.3 engraved with celestial lines inlaid in metal; vA.y 1 a rim: metal trim), 601 the noble metal (601.2 engraved, 601.3 heavily stained / frosted), 602 the dark structure (602.2 ribbed machinery, 602.3 a recess lit by the element), 603 a conduit (vA.z along it, uKind the part's place from the core 0 .. 1 the jaw, uGlow2 the charge: its front), 604 an eye, 605 plasma (the sun: domain-warped turbulence; 605.2 a prominence; 605.3 the see-through corona), 606 crystal (Lux's amber-ruby, Umbra's sapphire; 606.2 a lit nucleus, 606.3 a see-through faceted shell), 607 a feather-blade (vA.y across 0 leading .. 1 trailing, vA.z along 0 root .. 1 tip; 607.0 its metal frame, 607.2 its element panel: molten gold with flame filaments / sapphire crystal with fractures), 608 a runed ring (608.3 a dark band), 609 light (see-through; uKind 0 fire, 1 ice, 2 the white bridge along vA... its z), 610 the throat inside (lit by uGlow2), 611 a fang (611.2 a claw), 612 a mote. uGlow2 on the armour: Lux's seams white-hot, frost creeping over Umbra. uFx 1 / 2: the spectral plasma / crystal construct (see-through, premultiplied). uSpill the dissolve (Lux burns away, Umbra shatters along crystal planes)
    float rF = vA.x - float(id), rG = clamp(uGlow, 0.0, 4.0), rG2 = clamp(uGlow2, 0.0, 4.0), rT = uTime, rDE = 0.0;
    float sd = uWear > 1.5 ? smoothstep(0.1, -0.1, L.y) : clamp(uWear, 0.0, 1.0);
    vec3 cHot = vec3(1.7, 0.62, 0.14), cCr = vec3(0.8, 0.1, 0.04), cWH = vec3(1.9, 1.65, 1.2), cCy = vec3(0.3, 1.15, 1.75), cIc = vec3(0.78, 0.97, 1.6), rEl = mix(cHot, cCy, sd);
    if (uSpill > 0.0) { float dn = vn(L.xy * 9.0 + L.z * 5.3) * 0.55 + vn(L.yz * 21.0 + L.x * 7.0) * 0.3 + vn(L.xz * 43.0 + 3.0) * 0.15;
      dn = mix(dn, abs(fract(dot(L, vec3(3.1, 4.7, 2.3)) * 1.7 + dn) - 0.5) * 2.0, 0.5 * sd); float th = uSpill * 1.15 - 0.08; if (dn < th) discard; rDE = smoothstep(th + 0.08, th, dn); }
    float rSc = 0.0, rScE = 0.0;   // (v465 RZ-M) overlapping metallic scales on the ceramic armour (600, 600.3): rows of rounded scales, each lifted and tilted out from its lower edge (a normal from its own shape), its rim edged in the side's metal, a darker overlap shadow at its root
    if (id == 600 && rF < 0.15 && uLow < 0.5 && uFx < 0.75 || id == 600 && rF > 0.25 && uLow < 0.5 && uFx < 0.75) { vec3 an = abs(NL); vec2 uv = an.z >= an.x && an.z >= an.y ? L.xy : an.y >= an.x ? L.xz : L.yz; uv *= 4.2;
      float row = floor(uv.y), sx = uv.x + 0.5 * mod(row, 2.0), cx = floor(sx), fx = fract(sx) - 0.5, fy = fract(uv.y), dd = length(vec2(fx * 1.15, fy - 0.05));
      if (dd > 0.62) { fx = fract(sx + 0.5) - 0.5; fy += 1.0; dd = length(vec2(fx * 1.15, fy - 0.05)); }   // (the scale of the row below overlaps its lower part)
      rSc = 1.0 - smoothstep(0.5, 0.62, dd); rScE = smoothstep(0.47, 0.57, dd) * (1.0 - smoothstep(0.58, 0.64, dd));
      vec3 to = vec3(0.0); if (an.z >= an.x && an.z >= an.y) to = vec3(fx, fy - 0.3, 0.0); else if (an.y >= an.x) to = vec3(fx, 0.0, fy - 0.3); else to = vec3(0.0, fx, fy - 0.3);
      vec3 tw = uM0 * to.x + uM1 * to.y + uM2 * to.z; float tl = length(tw); if (tl > 1e-5) n = normalize(n + tw / tl * (0.22 * dd + 0.25 * rScE)); }
    float rNV = max(0.001, dot(n, uV)), rNL = dot(n, uLK), rFr = pow(1.0 - rNV, 5.0), rHm = 0.5 + 0.5 * dot(n, uUP);
    float rOc = uNOcc > 0.5 ? occAO(vW, n) : 1.0, rSh = uNOcc > 0.5 && uLow < 0.5 ? occSH(vW, uLK) : 1.0, rDif = max(rNL, 0.0) * rSh;
    vec3 rR = 2.0 * rNV * n - uV; float rUp = dot(rR, uUP), rSb = max(dot(rR, uLK), 0.0) * rSh, rHz = rUp - 0.06;
    vec3 evF = rUp > 0.0 ? mix(vec3(0.16, 0.09, 0.07), vec3(0.6, 0.46, 0.36), pow(clamp(rUp, 0.0, 1.0), 1.2)) : mix(vec3(0.3, 0.1, 0.035), vec3(0.04, 0.02, 0.015), clamp(-rUp * 2.5, 0.0, 1.0));
    vec3 evI = rUp > 0.0 ? mix(vec3(0.08, 0.11, 0.2), vec3(0.45, 0.58, 0.8), pow(clamp(rUp, 0.0, 1.0), 1.2)) : mix(vec3(0.07, 0.15, 0.3), vec3(0.015, 0.02, 0.04), clamp(-rUp * 2.5, 0.0, 1.0));
    vec3 rEv = mix(evF, evI, sd) + mix(vec3(1.0, 0.45, 0.15), vec3(0.35, 0.75, 1.0), sd) * exp(-rHz * rHz / 0.005) * 0.45;
    vec3 rKEY = vec3(1.5, 1.4, 1.3), rAmb = mix(vec3(0.07, 0.06, 0.07), vec3(0.3, 0.29, 0.33), rHm) * rOc, rRim = pow(1.0 - rNV, 2.4) * max(0.0, dot(n, uLR) + 0.35) * mix(vec3(1.35, 0.6, 0.25), vec3(0.45, 0.85, 1.5), sd);
    if (uFx > 0.75) {   // the spectral constructs of the ultimate (v464 RZ-M): lit, layered and see-through, never a flat cut-out: the armour a translucent shell over a radiant skeleton (the structural parts), circuitry and flowing energy inside, a fresnel rim, the key light's form
      float fr = pow(1.0 - rNV, 2.2), lw = 0.35 + 0.65 * pow(clamp(rNL * 0.5 + 0.5, 0.0, 1.0), 1.4), sk = (id == 601 || id == 602 || id == 608) ? 1.0 : 0.0, hot = (id == 603 || id == 604 || id == 605 || id == 612) ? 1.0 : 0.0, eg = smoothstep(0.82, 1.0, edge);
      vec3 c; float a;
      if (uFx < 1.5) {   // Lux: molten plasma armour (turbulent, rising), a white-gold skeleton, white-hot circuitry, burning edges
        vec2 fq = vec2(L.x * 2.1 + L.y * 1.3, L.z * 2.4 - rT * 1.1); float w0 = vn(fq * 0.8 + rT * 0.15), tb = vn(fq * 1.6 + w0 * 1.8), tb2 = vn(fq * 4.2 - w0 * 2.0 + rT * 0.6);
        float cir = smoothstep(0.05, 0.0, abs(fract(L.x * 2.6 + L.z * 1.9 + tb * 0.5) - 0.5) - 0.44) * step(0.45, vn(L.yz * 1.7 + 3.0)) * (1.0 - uLow);
        vec3 body = mix(vec3(0.22, 0.025, 0.01), vec3(1.0, 0.3, 0.04), smoothstep(0.3, 0.85, tb)) + vec3(1.2, 0.6, 0.15) * smoothstep(0.72, 0.95, tb2) * 0.5;
        c = body * lw * 0.95 + vec3(1.25, 0.55, 0.14) * fr * 0.95 + mix(cHot, cWH, 0.45) * cir * 0.85 + cHot * eg * 0.35 + vec3(1.0, 0.8, 0.5) * pow(rSb, 40.0) * 0.4;
        c = mix(c, mix(cHot, cWH, 0.3) * (0.45 + 0.45 * lw) * (0.8 + 0.3 * tb), sk * 0.8); c = mix(c, mix(cHot, cWH, 0.6), hot * 0.7); c += cHot * rDE * 2.0;
        a = clamp(mix(0.3 + 0.45 * fr + 0.25 * tb + cir * 0.4 + eg * 0.3, 0.88, max(sk, hot)), 0.0, 0.95); }
      else {   // Umbra: translucent crystal armour (depth, refraction, fractures, frost), frozen pale vertebrae, blue-white energy, bright facet edges
        float w1 = vn(L.xy * 2.6 + L.z * 1.8), w2 = vn(L.yz * 6.0 + L.x * 3.0), k1 = abs(fract(dot(L, vec3(2.1, 3.3, 1.7)) + w1) - 0.5), k2 = abs(fract(dot(L, vec3(-1.7, 2.6, 3.1)) + w2 * 0.8) - 0.5), crk = smoothstep(0.035, 0.0, min(k1, k2));
        vec3 rf = refract(-uV, n, 0.72); float e2; float tr = env(normalize(n * 0.4 - rf), 0.2, e2);
        vec3 body = mix(vec3(0.02, 0.07, 0.24), vec3(0.14, 0.42, 0.95), smoothstep(0.2, 0.8, w1)) * (0.55 + 0.45 * lw) + vec3(0.25, 0.55, 1.0) * tr * 0.3;
        float pul = pow(0.5 + 0.5 * sin(L.z * 3.0 - rT * 2.0 + w1 * 4.0), 8.0);
        c = body + cIc * fr * 1.0 + cCy * crk * 0.9 + cIc * eg * 0.6 + vec3(1.0) * pow(rSb, 90.0) * 2.2 + cCy * pul * 0.25 + vec3(0.8, 0.9, 1.0) * smoothstep(0.82, 0.95, w2) * 0.25 * (1.0 - uLow);
        c = mix(c, vec3(0.6, 0.82, 1.15) * (0.4 + 0.6 * lw) + cIc * fr * 0.5, sk * 0.75); c = mix(c, cIc * 1.1, hot * 0.7); c += cCy * rDE * 2.0;
        a = clamp(mix(0.2 + 0.55 * fr + crk * 0.45 + eg * 0.3 + 0.1 * w1, 0.8, max(sk, hot)), 0.0, 0.92); }
      c = vec3(tone(c.r), tone(c.g), tone(c.b)); gl_FragColor = vec4(c * a * uAlpha, a * uAlpha); return; }
    vec3 rM0 = mix(vec3(0.98, 0.7, 0.32), vec3(0.86, 0.89, 0.95), sd), rMF = rM0 + (1.0 - rM0) * rFr;   // (burnished gold / polished platinum)
    vec3 rMet = (rM0 * (0.16 + 0.75 * rDif) * rKEY * mix(0.85, 0.55, sd) * rOc + rMF * mix(rEv, vec3(dot(rEv, vec3(0.33))), 0.35) * mix(1.6, 1.3, sd) * rOc + mix(vec3(1.0, 0.9, 0.72), vec3(0.92, 0.96, 1.0), sd) * (pow(rSb, 70.0) * 2.4 + pow(rSb, 9.0) * 0.3) + rRim * 0.35) * 1.15;
    vec3 aC = vec3(0.0);
    if (id == 600) { float und = step(0.15, rF) * step(rF, 0.25), eng = step(0.25, rF);   // ceramic: a glazed ivory / silver-white, fine grain, engraved celestial lines, metal rims
      vec3 alb = mix(vec3(0.99, 0.94, 0.84), vec3(0.84, 0.89, 0.97), sd) * (und > 0.5 ? 0.5 : 1.0); float gr = vn(L.xy * 14.0 + L.z * 6.0) * 0.07;
      vec3 c = alb * (0.1 + 0.74 * rDif) * rKEY * (1.0 - gr) + alb * (rAmb * 1.5 + 0.06 * rOc) + rEv * (0.05 + 0.6 * rFr) * rOc + vec3(1.0, 0.97, 0.92) * pow(rSb, 60.0) * 1.1 + rRim * 0.3;
      if (rSc + rScE > 0.0) { c = c * (0.72 + 0.28 * rSc) + vec3(1.0, 0.97, 0.92) * pow(rSb, 28.0) * 0.35 * rSc + rEv * rFr * 0.35 * rSc; c = mix(c, rMet * 0.95, rScE * 0.8); }   // (v465 RZ-M: the scales: a shadow where each tucks under the next, a metallic sheen, their gilded rims)
      if (eng > 0.5 && uLow < 0.5) { vec2 q = vec2(L.x * 3.2 + L.z * 1.3, L.y * 3.2 - L.z * 2.1); float w1 = vn(q * 0.9), r1 = abs(fract(length(fract(q) - 0.5) * 3.0 + w1 * 0.5) - 0.5), ln = smoothstep(0.06, 0.02, r1) * step(0.45, w1), ry2 = smoothstep(0.035, 0.012, abs(fract(q.x * 2.0 + q.y * 0.5) - 0.5)) * step(0.62, w1), g = max(ln, ry2);
        c = mix(c, rMet * 0.9, g * 0.85); c += rEl * g * (0.04 + 0.3 * rG2 * (1.0 - sd)); }
      aC = mix(c, rMet, smoothstep(0.78, 0.95, edge) * (1.0 - und)); }
    else if (id == 601) { float eg = step(0.15, rF) * step(rF, 0.25), st2 = step(0.25, rF), ln = (1.0 - uLow) * eg * smoothstep(0.06, 0.02, abs(fract(L.x * 6.0 + L.z * 4.0 + 0.5 * sin(L.y * 8.0)) - 0.5));
      vec3 c = rMet * (1.0 - ln * 0.5) + rEl * ln * 0.15;
      float hst = (1.0 - sd) * smoothstep(0.4, 1.0, edge + 0.3 * vn(L.xy * 5.0)) * (0.35 + 0.65 * st2); c = mix(c, c * mix(vec3(1.0, 0.62, 0.35), vec3(0.55, 0.42, 0.95), smoothstep(0.7, 1.0, edge)), hst * 0.45);   // (heat-stained: straw, bronze, a blue-violet temper)
      aC = c; }
    else if (id == 602) { float rib = step(0.15, rF) * step(rF, 0.25), rec = step(0.25, rF), br = vn(vec2(L.x * 40.0 + L.y * 40.0, L.z * 2.0)), rg = 0.3 + 0.1 * br;   // titanium / cobalt: brushed, machined
      vec3 T0 = mix(vec3(0.13, 0.12, 0.125), vec3(0.06, 0.1, 0.2), sd) * (0.85 + 0.25 * br), TF = T0 + (1.0 - T0) * rFr * 0.5;
      vec3 c = T0 * (0.15 + 0.75 * rDif) * rKEY * 0.6 * rOc + TF * rEv * 0.9 * rOc + vec3(0.9, 0.92, 1.0) * pow(rSb, 2.0 / (rg * rg)) * 0.7 + rRim * 0.4;
      if (rib > 0.5 && uLow < 0.5) { float rb = abs(fract(L.z * 9.0 + L.x * 2.0) - 0.5); c *= 0.7 + 0.5 * smoothstep(0.1, 0.3, rb); c += rEl * smoothstep(0.08, 0.0, rb) * (0.06 + 0.3 * rG2) * (0.6 + 0.4 * sin(rT * 3.0 + L.z * 7.0)); }
      if (rec > 0.5) c = c * 0.4 + rEl * (0.35 + 0.35 * rG + 0.6 * rG2) * (0.8 + 0.2 * sin(rT * 5.0 + L.x * 9.0));
      aC = c; }
    else if (id == 603) { float s = ao + uKind, front = smoothstep(uKind + 0.12, uKind - 0.04, rG2 * 0.87); vec3 c;   // a conduit: molten lava rolling along it / crisp cyan pulses
      if (sd < 0.5) { float w = vn(vec2(s * 6.0 - rT * 1.6, edge * 3.0 + rT * 0.4)), w2 = vn(vec2(s * 13.0 - rT * 2.7, edge * 5.0)), heat = clamp(0.35 + 0.5 * w + 0.3 * w2 + 0.7 * front + 0.2 * rG, 0.0, 2.0);
        c = mix(cCr * 0.6, cHot, clamp(heat, 0.0, 1.0)) + cWH * max(0.0, heat - 1.0) * 0.9; }
      else { float pul = pow(0.5 + 0.5 * sin(s * 9.0 - rT * 4.0), 6.0), fk = step(0.82, hs(floor(vec2(s * 20.0, rT * 6.0))));
        c = mix(vec3(0.02, 0.12, 0.35), cCy, 0.45 + 0.35 * pul + 0.2 * fk) + cIc * (pul * 0.4 + front * 0.8) * (0.6 + 0.4 * rG); }
      c *= 0.7 + 0.5 * smoothstep(0.0, 0.5, edge) * smoothstep(1.0, 0.5, edge) + 0.15 * rG; aC = c + vec3(1.0) * pow(rSb, 40.0) * 0.4 + rEv * rFr * 0.3; }
    else if (id == 604) aC = mix(rEl, mix(cWH, cIc, sd), 0.35 + 0.45 * rNV * rNV) * (1.0 + 0.6 * rG2 + 0.3 * rG) * (0.92 + 0.08 * sin(rT * 7.0));
    else if (id == 605) { vec3 lp = normalize(L + vec3(1e-4));   // plasma: the sun (turbulent, white-hot), a prominence, the corona (see-through)
      if (rF > 0.25) { float fl = vn(vec2(atan(lp.y, lp.x) * 3.0 + rT * 0.8, lp.z * 4.0 - rT * 1.5)), fr = pow(1.0 - rNV, 1.4); vec3 c = mix(cHot, cWH, 0.3) * (0.4 + fl) * (0.8 + 0.3 * rG); c = vec3(tone(c.r), tone(c.g), tone(c.b));
        float a = clamp(fr * (0.5 + 0.6 * fl) + 0.06, 0.0, 0.85); gl_FragColor = vec4(c * a * uAlpha, a * uAlpha); return; }
      vec2 q = vec2(atan(lp.y, lp.x) * 1.6, asin(clamp(lp.z, -1.0, 1.0)) * 2.0), w = vec2(vn(q * 2.0 + rT * 0.5), vn(q * 2.0 + 7.0 - rT * 0.4)); float tb = vn(q * 3.5 + w * 2.5 + vec2(rT * 0.3, -rT * 0.6)), tb2 = vn(q * 9.0 - w * 3.0 + rT);
      float h = clamp(0.3 + 0.55 * tb + 0.25 * tb2 + 0.35 * rNV * rNV + 0.2 * rG2, 0.0, 1.6); vec3 c = mix(cCr, cHot, smoothstep(0.2, 0.7, h)); c = mix(c, cWH, smoothstep(0.85, 1.4, h)) * (0.9 + 0.35 * rG);
      if (rF > 0.15) c = mix(cHot, cWH, 0.3 + 0.4 * tb2) * (1.0 + 0.4 * rG); aC = c; }
    else if (id == 606) { float nuc = step(0.15, rF) * step(rF, 0.25), shl = step(0.25, rF), tp = clamp(1.0 - ao, 0.0, 1.0), w1 = vn(L.xy * 7.0 + L.z * 3.0), w2 = vn(L.yz * 6.0 + L.x * 4.0);   // crystal: amber-ruby (Lux) / sapphire (Umbra): depth, a fake refraction, fractures, bright facet edges
      float k1 = abs(fract(dot(L, vec3(5.1, 3.3, 4.2)) + w1 * 1.6) - 0.5), k2 = abs(fract(dot(L, vec3(-3.7, 6.1, 2.4)) + w2 * 1.6) - 0.5), crack = smoothstep(0.035, 0.0, min(k1, k2)) * smoothstep(0.25, 0.5, vn(L.zx * 3.0 + L.y * 2.0));
      vec3 deep = mix(vec3(0.4, 0.03, 0.02), vec3(0.01, 0.045, 0.5), sd), mid = mix(vec3(1.3, 0.35, 0.06), vec3(0.04, 0.3, 1.15), sd), tipc = mix(vec3(1.7, 0.95, 0.4), vec3(0.3, 0.95, 1.5), sd);
      vec3 body = mix(mix(deep, mid, smoothstep(0.0, 0.55, tp + 0.25 * (w1 - 0.5))), tipc, smoothstep(0.45, 1.0, tp)) * (0.55 + 0.45 * (1.0 - rNV * rNV * 0.7));
      vec3 rf = refract(-uV, n, 0.72); float e2; float tr = env(normalize(n * (0.6 * (w2 - 0.5)) - rf), 0.25, e2); body += mid * tr * 0.35 + mix(vec3(0.9, 0.4, 0.1), vec3(0.15, 0.5, 0.95), sd) * e2 * 0.4;
      float wrap = max(0.0, rNL * 0.5 + 0.5); body *= 0.5 + 0.75 * wrap * wrap;
      float ec; float ev = env(rR, 0.05, ec); float Fq = 0.05 + 0.95 * pow(1.0 - rNV, 4.0), spec = pow(max(0.0, dot(n, normalize(uLK + uV))), 260.0) * 12.0 * max(0.0, rNL);
      vec3 c = body + (ev * Fq * 0.9 + spec) * mix(vec3(1.1, 0.95, 0.8), vec3(0.8, 0.92, 1.1), sd) + pow(1.0 - rNV, 3.0) * mix(vec3(0.9, 0.35, 0.1), vec3(0.1, 0.5, 0.9), sd) * 0.6 + crack * mix(vec3(1.4, 0.8, 0.4), vec3(0.5, 0.9, 1.3), sd) * (0.5 + rG);
      float eg = smoothstep(0.8, 1.0, edge); c = mix(c, mix(vec3(1.2, 0.95, 0.75), vec3(0.82, 0.95, 1.2), sd) * (0.6 + 0.6 * ev + 0.4 * wrap), eg * 0.8);
      c += (mix(vec3(0.3, 0.06, 0.0), vec3(0.0, 0.1, 0.32), sd) + tipc * 0.22 * tp) * (0.5 + rG) * (0.6 + 0.4 * w2);
      if (nuc > 0.5) c = c * 1.15 + tipc * (0.35 + 0.3 * sin(rT * 2.0 + tp * 6.0)) * (0.5 + 0.5 * rG) + cWH * 0.1 * rG2;
      if (shl > 0.5) { float a = clamp(0.16 + 0.6 * pow(1.0 - rNV, 1.6) + 0.3 * eg, 0.0, 0.9); c = vec3(tone(c.r), tone(c.g), tone(c.b)); gl_FragColor = vec4(c * a * uAlpha, a * uAlpha); return; }
      aC = c; }
    else if (id == 607) { float pan = step(0.15, rF), ac = edge, al = clamp(ao, 0.0, 1.0), eB = max(smoothstep(0.62, 0.97, ac), smoothstep(0.82, 1.0, al)); vec3 c;   // a feather-blade
      if (pan < 0.5) { c = rMet * (0.85 + 0.15 * vn(vec2(al * 30.0, ac * 4.0))); c *= 1.0 - 0.35 * smoothstep(0.04, 0.0, abs(fract(al * 7.0) - 0.5) - 0.44) * (1.0 - uLow); }
      else if (sd < 0.5) { float fl = vn(vec2(al * 9.0 - rT * 2.2, ac * 4.0 + uKind * 7.0)), fl2 = vn(vec2(al * 23.0 - rT * 3.5, ac * 9.0)), fil = smoothstep(0.55, 0.7, fl) * smoothstep(0.85, 0.7, fl);   // Lux: gold-ivory glowing molten toward its edge, flame filaments licking along it
        vec3 pl = mix(vec3(0.95, 0.85, 0.68), rM0, 0.5) * (0.1 + 0.7 * rDif) * rKEY * 0.7 + rEv * 0.3 + rMF * rEv * 0.4 * rFr + vec3(1.0, 0.9, 0.7) * pow(rSb, 40.0) * 1.2;
        float heat = clamp(0.8 + smoothstep(0.1, 0.9, ac) * (0.55 + 0.3 * fl) + 0.6 * eB + 0.35 * rG2 + 0.3 * rG, 0.0, 1.7);
        c = mix(pl, mix(mix(cCr, cHot, clamp(heat * 1.3 - 0.25, 0.0, 1.0)), vec3(1.9, 1.15, 0.45), clamp(heat - 1.0, 0.0, 0.7)) * (0.85 + 0.5 * rG), clamp(heat, 0.0, 1.0) * 0.9) + cWH * fil * (0.35 + 0.65 * eB) * 0.9 + cWH * smoothstep(0.88, 1.0, ac) * 0.8 * (0.7 + 0.3 * fl2); }
      else { float w1 = vn(vec2(al * 8.0, ac * 3.0)), k1 = abs(fract(al * 5.0 + ac * 2.0 + w1) - 0.5), crk = smoothstep(0.03, 0.0, k1) * step(0.4, w1);   // Umbra: sapphire crystal in a platinum frame: depth, fractures, frost, a blue-white edge
        vec3 rf = refract(-uV, n, 0.7); float e2; float tr = env(normalize(n * 0.3 - rf), 0.2, e2); float ec; float ev = env(rR, 0.05, ec);
        vec3 body = mix(vec3(0.02, 0.1, 0.55), vec3(0.15, 0.6, 1.4), smoothstep(0.1, 1.0, ac * 0.6 + al * 0.5)) * (0.45 + 0.5 * (1.0 - rNV)) + vec3(0.2, 0.55, 1.0) * tr * 0.35;
        c = body + vec3(0.8, 0.92, 1.1) * (ev * (0.05 + 0.9 * pow(1.0 - rNV, 4.0)) + pow(max(0.0, dot(n, normalize(uLK + uV))), 200.0) * 8.0) + crk * cIc * (0.6 + rG) + cIc * eB * 0.7 * (0.8 + 0.2 * sin(rT * 2.0 + al * 9.0));
        c = mix(c, vec3(0.85, 0.93, 1.05) * (0.5 + 0.5 * rDif), smoothstep(0.6, 0.95, vn(L.xy * 31.0 + L.z * 11.0) + 0.3 * (1.0 - ac)) * 0.25 * (1.0 - uLow)); }
      aC = c; }
    else if (id == 608) { float band = step(0.25, rF), an = atan(L.y, L.x), crd = an * 7.6394 + 24.0, cell = floor(crd), dd = fract(crd) - 0.5, ac = clamp((length(L.xy) - 0.74) / 0.06, -1.0, 1.0);   // a runed ring: fiery / cryogenic runes, a pulse running round
      float h = hs(vec2(cell, 9.0)), stem = smoothstep(0.1, 0.05, abs(dd - (h - 0.5) * 0.2)), brn = smoothstep(0.09, 0.035, abs(ac - dd * 1.4 * (h > 0.6 ? 1.0 : -1.0))) * step(abs(dd), 0.35), rune = max(stem, brn) * step(0.3, h), pl = pow(0.5 + 0.5 * sin(crd * 0.45 - rT * 3.0 + uKind * 1.7), 6.0);
      vec3 base = band > 0.5 ? mix(vec3(0.03, 0.02, 0.02), vec3(0.02, 0.03, 0.06), sd) * (0.3 + rDif) + rEv * rFr * 0.5 + vec3(1.0) * pow(rSb, 30.0) * 0.5 : rMet * 0.8;
      aC = base * (1.0 - rune * 0.5) + mix(rEl, mix(cWH, cIc, sd), pl) * rune * (0.35 + 0.4 * rG + 0.6 * pl); }
    else if (id == 609) { float zz = clamp(L.z, 0.0, 1.0), fl = 0.5 + 0.5 * sin(zz * 14.0 - rT * 6.0 + L.x * 3.0);   // light (see-through)
      vec3 col = uKind > 1.5 ? mix(mix(cHot, cWH, smoothstep(0.0, 0.5, zz)), cCy, smoothstep(0.5, 1.0, zz)) : mix(cHot, cCy, uKind), c = col * (0.6 + 0.6 * fl) * (0.6 + 0.5 * rG) + vec3(1.0) * pow(rNV, 4.0) * 0.6;
      c = vec3(tone(c.r), tone(c.g), tone(c.b)); float a = clamp((0.35 + 0.5 * rNV * rNV) * (0.6 + 0.4 * fl), 0.0, 1.0); gl_FragColor = vec4(c * a * uAlpha, a * uAlpha); return; }
    else if (id == 610) { vec3 wall = mix(vec3(0.2, 0.05, 0.02), vec3(0.02, 0.05, 0.14), sd), lit = sd < 0.5 ? mix(cCr, mix(cHot, cWH, clamp(rG2 - 0.5, 0.0, 1.0)), clamp(0.3 + rG2 + 0.3 * rG, 0.0, 1.0)) : mix(vec3(0.05, 0.3, 0.8), cIc, clamp(rG2, 0.0, 1.0));   // the throat: lit from inside
      aC = wall * (0.3 + 0.4 * rDif) + lit * (0.75 + 0.25 * vn(vec2(L.x * 8.0 - rT * 3.0, L.y * 6.0))) * (0.25 + 0.8 * rG2 + 0.25 * rG) * (0.5 + 0.5 * rNV); }
    else if (id == 611) { float tip = 1.0 - clamp(ao, 0.0, 1.0);   // a fang (ivory, white-hot tips when charging / long crystal), a claw (polished metal)
      if (rF > 0.25) { if (sd < 0.5) { float fl = vn(vec2(tip * 6.0 - rT * 2.5, edge * 3.0 + L.x * 4.0)); aC = mix(rMet, mix(cHot, cWH, smoothstep(0.55, 1.0, tip)) * (0.9 + 0.4 * fl + 0.3 * rG + 0.3 * rG2), smoothstep(0.05, 0.5, tip + 0.15 * fl)); }   // a spike's tip: molten orange to white-hot (Lux) / sapphire crystal (Umbra)
        else { vec3 sa = mix(vec3(0.03, 0.18, 0.75), vec3(0.45, 0.85, 1.5), tip) * (0.45 + 0.55 * (1.0 - rNV)) + cIc * pow(1.0 - rNV, 3.0) * 0.6 + vec3(1.0) * pow(rSb, 140.0) * 2.5 + cIc * smoothstep(0.8, 1.0, edge) * 0.5; aC = mix(rMet, sa, smoothstep(0.02, 0.35, tip)); } }
      else if (rF > 0.15) aC = rMet * 1.05 + rEl * tip * tip * 0.15 * rG;
      else if (sd < 0.5) { vec3 alb = vec3(0.96, 0.92, 0.84); aC = alb * (0.25 + 0.75 * rDif) * rKEY * 0.75 + alb * rAmb + vec3(1.0) * pow(rSb, 50.0) * 1.2 + rEv * rFr * 0.5 + mix(cHot, cWH, tip) * tip * tip * rG2 * 0.9; }
      else aC = mix(vec3(0.55, 0.75, 1.0), vec3(0.9, 0.98, 1.1), tip) * (0.35 + 0.6 * rDif) + cIc * pow(1.0 - rNV, 2.0) * 0.5 + vec3(1.0) * pow(rSb, 120.0) * 2.0 + cCy * rG2 * 0.4 * tip; }
    else aC = mix(rEl, mix(cWH, cIc, sd), 0.35 + 0.3 * rNV) * (0.8 + 0.5 * rG);   // 612 a mote
    if (id <= 602) { if (rG2 > 0.01 && sd < 0.5) { float ck = abs(vn(L.xy * 4.1 + L.z * 2.7 + 3.0) - 0.5) + abs(vn(L.yz * 7.3 + 1.0) - 0.5) * 0.5, crk = smoothstep(0.05 + 0.04 * rG2, 0.0, ck) * (1.0 - sd);   // (Lux charging: its seams white-hot)
        aC += mix(cCr, mix(cHot, cWH, clamp(rG2 - 0.6, 0.0, 1.0)), crk) * crk * rG2 * 1.2 + cHot * rG2 * 0.12 * pow(1.0 - rNV, 2.0) * (1.0 - sd); }
      float fz = sd * clamp(0.16 + 0.6 * rG2, 0.0, 1.0) * smoothstep(0.45, 0.95, edge * 0.45 + max(0.0, dot(n, uUP)) * 0.4 + vn(L.xy * 23.0 + L.z * 13.0) * 0.6) * (1.0 - uLow * 0.5);   // (frost on Umbra: on its edges and up-facing surfaces, creeping as it charges)
      if (fz > 0.0) aC = mix(aC, vec3(0.78, 0.9, 1.05) * (0.45 + 0.6 * rDif + 0.3 * rHm) + cIc * pow(rSb, 30.0) * 0.6, fz * 0.85); }
    aC += rEl * smoothstep(1.2, 3.0, rG) * 0.8 + mix(cHot, cCy, sd) * rDE * 2.0 + mix(cWH, cIc, sd) * rDE * rDE * 1.2;   // (materialising; the dissolve's burning / crystalline edge)
    gl_FragColor = vec4(vec3(tone(aC.r), tone(aC.g), tone(aC.b)) * uAlpha, uAlpha); return; }
  /*</RZ-MAT>*/
  /*<AS-MAT ids 440..469 (v436 AS: 02f6-asmodeus-model.js, Asmodeus the Fester)>*/
  else if (id >= 440 && id <= 469) {   // ---- (v436 AS) Asmodeus (02f6): 440 obsidian lacquer (440.2 a recess; 440.3 engraved: gold filigree inlaid; vA.y 1 a rim: gold trim), 441 dark titanium, 442 antique gold (442.2 engraved), 443 a venom channel (vA.z along the part, uKind the part's place along its chain, uWear the venom's front along it, uGlow2 the flow; 443.3 a lit slot), 444 ivory porcelain (crimson channels under the glaze by uGlow2), 445 an eye, 446 ruby venom crystal (vA.z 1 - the place along a shard; 446.3 a see-through faceted shell, 446.6 the heart: hotter; uGlow2 white-hot crimson), 447 venom fluid (see-through), 448 a runed ring (448.3 its dark band; uKind its phase), 449 scarlet cloth (449.3 its back; vA.y 1 the gold border), 450 a ring of crimson-violet light (see-through), 451 dark crystal (the cocoon: uGlow2 its cracks), 453 a mote. uFx 0..0.5 crimson cracks through the armour (Eclipse Molt), uFx > 0.75 the whole part a spectral crystal replica (the decoy shells); uSpill the dissolve into black-crimson crystal grains. Approximates PBR with the scene's analytic environment: a violet night, a crimson horizon, a dark ground
    float aF = vA.x - float(id), aG = clamp(uGlow, 0.0, 4.0), aG2 = clamp(uGlow2, 0.0, 4.0), aT = uTime, aDE = 0.0;
    if (uSpill > 0.0) { float aDn = vn(L.xy * 9.0 + L.z * 5.3) * 0.55 + vn(L.yz * 21.0 + L.x * 7.0) * 0.3 + vn(L.xz * 43.0 + 3.0) * 0.15, aTh = uSpill * 1.15 - 0.08; if (aDn < aTh) discard; aDE = smoothstep(aTh + 0.08, aTh, aDn); }
    float aNV = max(0.001, dot(n, uV)), aNL = dot(n, uLK), aDif = max(aNL, 0.0), aFr = pow(1.0 - aNV, 5.0), aHm = 0.5 + 0.5 * dot(n, uUP);
    vec3 aR = 2.0 * aNV * n - uV; float aUp = dot(aR, uUP), aSb = max(dot(aR, uLK), 0.0), aHz = aUp - 0.06;
    vec3 aEv = aUp > 0.0 ? mix(vec3(0.1, 0.06, 0.13), vec3(0.42, 0.32, 0.5), pow(clamp(aUp, 0.0, 1.0), 1.2)) : mix(vec3(0.22, 0.04, 0.08), vec3(0.03, 0.015, 0.025), clamp(-aUp * 2.5, 0.0, 1.0));
    aEv += vec3(1.0, 0.28, 0.36) * exp(-aHz * aHz / 0.005) * 0.5;   // (a crimson horizon in its reflections)
    vec3 aKEY = vec3(1.5, 1.38, 1.32), aAmb = mix(vec3(0.08, 0.05, 0.08), vec3(0.32, 0.28, 0.34), aHm) * uAmb, aRim = pow(1.0 - aNV, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim;
    vec3 aCR = vec3(0.85, 0.03, 0.09), aRU = vec3(1.25, 0.1, 0.22), aPK = vec3(1.6, 0.55, 0.68), aVI = vec3(0.45, 0.08, 0.66), aWH = vec3(1.7, 1.3, 1.35);
    if (uFx > 0.75) {   // the spectral replica: see-through ruby glass, a bright fresnel, its armour lines traced, crimson cracks spreading as it nears its end (uFx - 1)
      float ck = abs(vn(L.xy * 2.7 + L.z * 1.9 + 3.0) - 0.5) + abs(vn(L.yz * 5.0 + 1.0) - 0.5) * 0.5, crk = smoothstep(0.06, 0.0, ck) * clamp(uFx - 0.9, 0.0, 1.5), fr = pow(1.0 - aNV, 2.0);
      vec3 c = aRU * 0.2 + aPK * fr * 0.9 + aVI * 0.3 * (1.0 - fr) + vec3(1.0, 0.85, 0.95) * pow(aSb, 90.0) * 2.0 + aRU * crk * 2.2 + aPK * smoothstep(0.85, 1.0, edge) * 0.45;
      c = vec3(tone(c.r), tone(c.g), tone(c.b)); float a = clamp(0.14 + 0.6 * fr + crk * 0.6 + 0.2 * smoothstep(0.85, 1.0, edge), 0.0, 0.9); gl_FragColor = vec4(c * a * uAlpha, a * uAlpha); return; }
    float aCk = uFx > 0.0 && uFx < 0.75 ? uFx * 2.0 : 0.0;
    vec3 aG0 = vec3(0.92, 0.64, 0.32), aGF = aG0 + (1.0 - aG0) * aFr;   // (antique gold: a warm tinted reflection, a broad sheen and a sharp glint)
    vec3 aGold = vec3(0.0);   // (v446 AL: the gold worked out only for the materials that show it: 440, 442, 444, 448, 449; the same values)
    if (id == 440 || id == 442 || id == 444 || id == 448 || id == 449) aGold = (aG0 * (0.12 + 0.6 * aDif) * aKEY * 0.5 + aGF * mix(aEv, vec3(dot(aEv, vec3(0.33))) * vec3(1.0, 0.78, 0.5), 0.45) * 1.3 + vec3(1.0, 0.9, 0.72) * (pow(aSb, 70.0) * 2.4 + pow(aSb, 9.0) * 0.28) + aRim * 0.35) * 1.2;
    vec3 aC = vec3(0.0);
    if (id == 440) { float rec = step(0.15, aF) * step(aF, 0.25), eng = step(0.25, aF);   // obsidian lacquer: near-black, a deep clear coat, a dark violet fresnel, gold filigree inlaid, gold rims
      vec3 T0 = vec3(0.022, 0.017, 0.026) * (rec > 0.5 ? 0.45 : 1.0), TF = T0 + (vec3(0.5, 0.44, 0.56) - T0) * aFr; float rg = 0.1 + 0.07 * vn(L.xy * 6.0 + L.z * 3.0);
      aC = T0 * (0.2 + 0.8 * aDif) * aKEY + TF * aEv * 1.15 + vec3(1.0, 0.92, 0.95) * pow(aSb, 2.0 / (rg * rg)) * 1.2 + aRim * 0.5 + vec3(0.5, 0.06, 0.4) * pow(1.0 - aNV, 2.6) * 0.16 * (1.0 - rec);
      if (eng > 0.5 && uLow < 0.5) { vec2 q = vec2(L.x * 2.6 + L.y * 2.0, L.z * 2.8); float w1 = vn(q * 1.3), s1 = abs(fract(q.x + 0.35 * sin(q.y * 3.1 + w1 * 2.0)) - 0.5), s2 = abs(length(fract(q + vec2(0.5 * w1, 0.0)) - 0.5) - 0.3);
        float fil = max(smoothstep(0.03, 0.01, s1) * step(0.35, w1), smoothstep(0.026, 0.008, s2) * step(0.5, w1)); aC = mix(aC, aGold * 0.85, fil * 0.8); }
      if (aCk > 0.0) { float ck = abs(vn(L.xy * 3.1 + L.z * 2.3 + 7.0) - 0.5) + abs(vn(L.yz * 6.3 + 2.0) - 0.5) * 0.5, crk = smoothstep(0.07, 0.015, ck) * clamp(aCk, 0.0, 1.0); aC = aC * (1.0 - crk * 0.6) + mix(aRU, aPK, 0.3) * crk * 1.8 + aCR * smoothstep(0.2, 0.03, ck) * aCk * 0.3; }
      aC = mix(aC, aGold, smoothstep(0.8, 0.95, edge) * (1.0 - rec)); }
    else if (id == 441) { float br = vn(vec2(L.x * 40.0 + L.y * 40.0, L.z * 2.0)), rg = 0.28 + 0.1 * br;   // dark titanium: brushed gunmetal, a cool sheen
      vec3 T0 = vec3(0.15, 0.14, 0.17) * (0.85 + 0.25 * br), TF = T0 + (1.0 - T0) * aFr * 0.5;
      aC = T0 * (0.15 + 0.75 * aDif) * aKEY * 0.6 + TF * aEv * 0.9 + vec3(0.9, 0.9, 1.0) * pow(aSb, 2.0 / (rg * rg)) * 0.8 + aRim * 0.4 + vec3(0.5, 0.46, 0.5) * smoothstep(0.7, 1.0, edge) * 0.25; }
    else if (id == 442) { float eg = step(0.15, aF), ln = (1.0 - uLow) * eg * smoothstep(0.06, 0.02, abs(fract(L.x * 7.0 + L.z * 4.0 + 0.5 * sin(L.y * 9.0)) - 0.5)); aC = aGold * (1.0 - ln * 0.55) + aCR * ln * aG * 0.3; }
    else if (id == 443) { float slot = step(0.25, aF), s = ao + uKind, fill = smoothstep(uWear + 0.6, uWear - 0.2, s);   // venom: thick, viscous pulses rolling along the channel toward the blade, blobs in it, a glassy cover
      float pul = pow(0.5 + 0.5 * sin(s * 3.2 - aT * (2.0 + 2.5 * aG2)), 4.0), blob = pow(vn(vec2(s * 2.5 - aT * (1.2 + aG2), edge * 2.0)), 2.0);
      float hk = clamp(0.2 + 0.25 * aG2 + 0.55 * pul * fill + 0.35 * blob * fill, 0.0, 2.0) * (0.3 + 0.7 * fill);
      vec3 c = mix(vec3(0.16, 0.0, 0.03), aRU, clamp(hk, 0.0, 1.0)) + aPK * max(0.0, hk - 1.0) * 0.8;
      c *= 0.55 + 0.6 * smoothstep(0.0, 0.45, edge) * smoothstep(1.0, 0.55, edge) + 0.25; c += vec3(1.0, 0.8, 0.85) * pow(aSb, 40.0) * 0.6 + aEv * aFr * 0.4;
      if (slot > 0.5) c = aRU * (0.55 + 0.5 * aG2 * fill) * (0.85 + 0.15 * sin(aT * 6.0 + L.z * 9.0)); aC = c; }
    else if (id == 444) { vec3 alb = vec3(0.95, 0.9, 0.82);   // ivory porcelain: a warm glaze, a soft sheen, faint crimson channels under it
      vec3 c = alb * (0.62 + aDif * 0.6 + aHm * 0.12) * vec3(1.0, 0.97, 0.94) + vec3(0.9, 0.35, 0.35) * (1.0 - aDif) * 0.04 + vec3(1.0, 0.96, 0.92) * pow(aSb, 90.0) * 1.6 + aEv * aFr * 0.5 + aRim * 0.25;
      float vein = smoothstep(0.035, 0.0, abs(vn(L.yz * 8.0 + 2.0) - 0.5)) * (1.0 - uLow);
      c += aCR * vein * (0.1 + 0.2 * aG2 * (0.6 + 0.4 * sin(aT * 2.0 + L.z * 6.0))); aC = mix(c, aGold, smoothstep(0.85, 1.0, edge) * 0.75); }
    else if (id == 445) aC = mix(aRU, aWH, clamp(0.12 + 0.22 * aG2, 0.0, 0.6)) * (0.9 + 0.55 * aG2) * (0.92 + 0.08 * sin(aT * 9.0));
    else if (id == 446) { float sh = step(0.2, aF) * step(aF, 0.45), hrt = step(0.45, aF), tip = 1.0 - clamp(ao, 0.0, 1.0);   // ruby venom crystal: dark interior facets, light caught at the rims, two layers seen through it (a fake refraction), liquid flowing inside, violet filaments, bright edges, glints
      vec3 rf = refract(-uV, n, 0.66), p1 = L * 3.0 + rf * 0.6, p2 = L * 5.5 + rf * 1.4;
      float f1 = vn(p1.xy + p1.z * 0.7 + vec2(0.0, -aT * 0.35)), f2 = vn(p2.yz * 1.3 + p2.x + vec2(aT * 0.25, 0.0)), flw = pow(0.5 + 0.5 * sin((tip + f1 * 0.3) * 14.0 - aT * 2.2), 3.0), dep = clamp(0.3 + 0.7 * aNV, 0.0, 1.0);
      vec3 body = mix(vec3(0.09, 0.0, 0.025), aCR * 0.9, f1 * 0.6 + 0.2), c = mix(aRU * (0.75 + 0.5 * f2), body, dep * 0.85);
      c += aCR * flw * (0.25 + 0.35 * aG) * (0.5 + 0.5 * f2) + aVI * smoothstep(0.62, 0.8, f2) * 0.35 + aPK * pow(1.0 - aNV, 3.0) * 0.6 + aPK * smoothstep(0.86, 1.0, edge) * (0.22 + 0.3 * aG);
      c += vec3(1.0, 0.85, 0.9) * pow(aSb, 160.0) * 3.0 + aEv * aFr * 0.6 + aRU * tip * tip * (0.15 + 0.45 * aG); c *= 0.75 + 0.35 * min(aG, 2.0);
      if (aG2 > 0.0) c += mix(aRU, aWH, clamp(aG2 * 0.3, 0.0, 0.8)) * aG2 * (0.15 + 0.3 * (1.0 - dep));
      if (hrt > 0.5) c = c * 1.25 + aRU * (0.25 + 0.2 * sin(aT * 3.0)) * (1.0 - dep);
      if (aF > 0.05 && aF < 0.2) { float fac = floor((NL.y + 1.0) * 2.5 + L.z * 6.0), fv = hs(vec2(fac, 3.0)); c = c * (0.55 + 0.35 * fv) + aRU * (0.35 + 0.25 * fv) * (0.6 + 0.4 * sin(tip * 9.0 - aT * 2.5)) + aCR * 0.25 + mix(aPK, aWH, 0.45) * smoothstep(0.6, 0.95, edge) * 1.1 + aPK * pow(1.0 - aNV, 2.0) * 0.5; }
      if (sh > 0.5) { float a = clamp(0.26 + 0.55 * pow(1.0 - aNV, 1.6) + 0.35 * smoothstep(0.8, 1.0, edge), 0.0, 0.92); c = vec3(tone(c.r), tone(c.g), tone(c.b)); gl_FragColor = vec4(c * a * uAlpha, a * uAlpha); return; }
      aC = c; }
    else if (id == 447) { vec3 lp = normalize(L); float an = atan(lp.y, lp.x), la = asin(clamp(lp.z, -1.0, 1.0));   // venom fluid: thick, swirling, domain-warped, violet filaments, a wet sheen (see-through)
      vec2 q = vec2(an * 2.0 + aT * 0.5, la * 2.5 - aT * 0.2), w = vec2(vn(q * 1.7 + aT * 0.3), vn(q * 1.7 + 5.0 - aT * 0.25)); float sw = vn(q * 2.4 + w * 2.2), sw2 = vn(q * 5.0 - w * 1.5 + 3.0), fr = pow(1.0 - aNV, 1.6);
      vec3 c = mix(vec3(0.3, 0.0, 0.05), aRU, smoothstep(0.3, 0.75, sw)) * (0.85 + 0.15 * aG2) + aPK * smoothstep(0.7, 0.85, sw2) * 0.5 + aVI * smoothstep(0.55, 0.62, sw) * smoothstep(0.7, 0.62, sw) * 0.8 + aPK * fr * 0.6 + vec3(1.0, 0.8, 0.85) * pow(aSb, 50.0) * 1.2;
      c = vec3(tone(c.r), tone(c.g), tone(c.b)); float a = clamp(0.32 + 0.35 * sw + 0.35 * fr, 0.0, 0.85); gl_FragColor = vec4(c * a * uAlpha, a * uAlpha); return; }
    else if (id == 448) { float band = step(0.25, aF), an = atan(L.y, L.x), crd = an * 7.6394 + 24.0, cell = floor(crd), dd = fract(crd) - 0.5, ac = NL.z;   // a runed ring: gold (or a dark band) with crimson runes, a pulse running round
      float h = hs(vec2(cell, 9.0 + uKind)), stem = smoothstep(0.1, 0.05, abs(dd - (h - 0.5) * 0.2)), brn = smoothstep(0.09, 0.035, abs(ac - dd * 1.4 * (h > 0.6 ? 1.0 : -1.0))) * step(abs(dd), 0.35), rune = max(stem, brn) * step(0.3, h), pl = pow(0.5 + 0.5 * sin(crd * 0.45 - aT * 3.0 + uKind * 1.7), 6.0);
      vec3 base = band > 0.5 ? vec3(0.03, 0.02, 0.03) * (0.3 + aDif) + aEv * aFr * 0.5 + vec3(1.0) * pow(aSb, 30.0) * 0.5 : aGold * 0.75;
      aC = base * (1.0 - rune * 0.5) + mix(aCR, aPK, pl) * rune * (0.3 + 0.4 * aG + 0.9 * pl * (0.3 + aG2)); }
    else if (id == 449) { float bk = step(0.25, aF); vec3 alb = vec3(0.36, 0.012, 0.045) * (bk > 0.5 ? 0.6 : 1.0);   // scarlet cloth: velvet (a bright grazing sheen), a faint damask, folds lit by a wrapped key, a gold border
      float dam = vn(L.xy * 6.0 + L.z * 2.0) * 0.5 + vn(L.yz * 13.0) * 0.5, pat = smoothstep(0.55, 0.6, dam) * (1.0 - uLow), wrap = clamp((aNL + 0.4) / 1.4, 0.0, 1.0), vel = pow(1.0 - aNV, 2.2);
      vec3 c = alb * (1.0 - pat * 0.25) * (wrap * aKEY * 0.85 + aAmb * 0.9) + vec3(0.95, 0.2, 0.32) * vel * 0.35 * (0.4 + wrap) + aRim * 0.25 + aVI * pow(1.0 - aNV, 4.0) * 0.12;
      aC = mix(c, aGold * 0.85, smoothstep(0.8, 0.95, edge) * (1.0 - bk * 0.3)); }
    else if (id == 450) { float an = atan(L.y, L.x), pl = pow(0.5 + 0.5 * sin(an * 4.0 - aT * 2.5 + uKind * 1.9), 5.0);   // a ring of crimson-violet light (see-through)
      vec3 c = mix(aCR, aVI * 1.5, 0.35 + 0.3 * sin(an * 2.0 + aT)) * (0.55 + 0.5 * aG) + aPK * pl * 0.8; c = vec3(tone(c.r), tone(c.g), tone(c.b));
      float a = clamp(max(c.r, max(c.g, c.b)) * (0.5 + 0.5 * aNV), 0.0, 1.0); gl_FragColor = vec4(c * a * uAlpha, a * uAlpha); return; }
    else if (id == 451) { float ck = abs(vn(L.xy * 3.3 + L.z * 2.1 + 5.0) - 0.5) + abs(vn(L.yz * 6.0 + L.x * 3.0) - 0.5) * 0.5, crk = smoothstep(0.06 + 0.04 * aG2, 0.0, ck) * clamp(aG2, 0.0, 1.5);   // dark crystal (the cocoon): a black-violet glass, crimson light in its cracks
      aC = vec3(0.04, 0.012, 0.03) * (0.3 + aDif) + aEv * aFr * 0.9 + vec3(1.0, 0.85, 0.95) * pow(aSb, 120.0) * 2.0 + aVI * pow(1.0 - aNV, 2.0) * 0.4 + aRU * crk * 1.6 + aCR * smoothstep(0.85, 1.0, edge) * 0.25; }
    else aC = mix(aRU, aPK, clamp(0.3 + 0.3 * aG, 0.0, 1.0)) * (0.8 + 0.4 * aNV) * (0.8 + 0.3 * aG);   // 453 a mote
    aC += aRU * aDE * 2.0 + aPK * aDE * aDE * 1.2;   // (the dissolve's burning crimson edge: it breaks into grains)
    gl_FragColor = vec4(vec3(tone(aC.r), tone(aC.g), tone(aC.b)) * uAlpha, uAlpha); return; }
  /*</AS-MAT>*/
  /*<TM-MAT ids 505..509 (v451 TM, remade v454 TM2: 20k9l-thunder-tiamat-model.js, Tiamat the serpentine lightning dragon)>*/
  else if (id >= 505 && id <= 509) {   // ---- (v451 TM, v454 TM2) Tiamat (20k9l): the materials as below. uSpill the formation's front (under 1.45 still forming: what is beyond it not there yet, a white edge where it appears), uKind the charge's front along q (tail 0 .. jaws 1), uFx the break-up into arcs (0..1), uGlow its brightness, uGlow2 a white flash
    // (v454 TM2: remade for the user's concept, cel-shaded: 505 the scaled body (vA.y q: 1 the head .. 0 the tail; vA.z round it: 0 the spine .. 0.5 the belly): deep violet-blue overlapping scales, a pale plated belly, magenta veins of light down the flanks with dotted rows above them; 506 a spike, ray, claw or crest spine (its fraction 0.4 q; vA.y along it, root 0 .. tip 1): ice-white, violet at the root; 507 an icy fin membrane and 509 the dark sail (fraction 0.4 q; vA.y root 0 .. free edge 1; vA.z across in rays, a ray at each whole number): translucent, violet edges, glowing magenta dots strung along the rays, the sail's rows of dots; 508 an eye (508.2 the mouth's glow, 508.4 a fang). The charge (uKind) brightens the veins and dots from the tail to the jaws)
    float tV = vA.x - float(id), tT = uTime, tNV = max(0.0, dot(n, uV)), tQ, tOrd; vec2 tP;
    if (id == 505) { tQ = edge; tOrd = abs(edge - 0.68) * 1.4; tP = vec2(edge * 110.0, ao * 22.0); }
    else if (id == 508) { tQ = 1.0; tOrd = 0.45; tP = vec2(ao * 9.0, edge * 5.0); }
    else { tQ = clamp(tV / 0.4, 0.0, 1.0); tOrd = (id == 506 ? 0.25 : 0.38) + abs(tQ - 0.68) * 1.1 + edge * 0.3; tP = vec2(edge * 6.0 + tQ * 20.0, ao * 2.0); }
    vec3 tW = vec3(1.0, 0.98, 1.0), tMag = vec3(1.0, 0.3, 0.92), tVio = vec3(0.58, 0.32, 1.0); float tDE = 0.0;
    if (uSpill < 1.45) { float th = tOrd + vn(tP * 0.5 + 2.3) * 0.22; if (th > uSpill) discard; tDE = smoothstep(uSpill - 0.14, uSpill, th); }   // (forming: the parts appear in order, white where they arrive)
    if (uFx > 0.0) { float nz = vn(tP * 0.9 + 5.1) * 0.6 + vn(tP * 2.6 + 1.7) * 0.4, th2 = uFx * 1.25 - 0.12; if (nz < th2) discard; tDE = max(tDE, smoothstep(th2 + 0.14, th2, nz)); }   // (breaking up: holes eaten by a noise front, edged white)
    float tBq = (tQ - uKind) / 0.06, tBand = uKind > 0.001 && uKind < 1.2 ? exp(-tBq * tBq) : 0.0, tDone = uKind > 0.001 ? smoothstep(uKind + 0.03, uKind - 0.12, tQ) : 0.0, tGl = 0.75 + 0.25 * uGlow + 0.6 * tDone + 1.2 * tBand;   // (the charge: the veins and dots brighter behind its front, a flare at it)
    float tLit = 0.0; vec3 c, em = vec3(0.0); float tA = 1.0;
    if (id == 505) { float bel = smoothstep(0.34, 0.4, ao) * (1.0 - smoothstep(0.6, 0.66, ao)), aw = abs(ao - 0.5);
      vec2 g = vec2(tP.x, tP.y + mod(floor(tP.x), 2.0) * 0.5), gi = floor(g), gf = fract(g) - vec2(0.62, 0.5); float sc = smoothstep(0.3, 0.52, length(gf * vec2(1.0, 1.15)) + 0.1 * hs(gi));   // (overlapping round scales: their rims)
      float scu = smoothstep(0.4, 0.5, abs(fract(edge * 90.0) - 0.5));   // (the belly's plates)
      vec3 back = cel3(vec3(0.09, 0.07, 0.24), vec3(0.24, 0.21, 0.54), vec3(0.47, 0.46, 0.86), n, tLit) * (1.0 - 0.3 * sc) + vec3(0.12, 0.1, 0.25) * (1.0 - sc) * 0.25, belly = cel3(vec3(0.36, 0.33, 0.56), vec3(0.64, 0.62, 0.84), vec3(0.88, 0.87, 0.99), n, tLit) * (1.0 - 0.3 * scu);
      c = mix(back, belly, bel);
      float vq = (aw - 0.16) / 0.026, vein = exp(-vq * vq) + 0.35 * exp(-vq * vq * 0.12) * (1.0 - 0.4 * hs(vec2(floor(edge * 40.0), 3.0)));
      float dts = step(0.5, hs(vec2(floor(edge * 150.0), floor(aw * 30.0)))) * smoothstep(0.35, 0.05, length(vec2(fract(edge * 150.0) - 0.5, (fract(aw * 30.0) - 0.5) * 0.6))) * step(0.18, aw) * step(aw, 0.33);
      em = tMag * (vein * 1.3 + dts * 0.7) * tGl; }   // (v454 TM3: stronger veins, a soft glow round them)
    else if (id == 506) { float al = clamp(edge, 0.0, 1.0); c = cel3(vec3(0.3, 0.22, 0.6), vec3(0.62, 0.62, 0.9), vec3(0.92, 0.95, 1.0), n, tLit); c = mix(c * vec3(0.7, 0.55, 1.0), c, smoothstep(0.0, 0.4, al)) + vec3(0.6, 0.75, 1.0) * al * al * al * 0.25; em = tVio * smoothstep(0.3, 0.0, al) * 0.15 * tGl; }
    else if (id == 508) { if (tV > 0.3) c = cel3(vec3(0.6, 0.6, 0.75), vec3(0.88, 0.88, 0.95), vec3(1.0), n, tLit);
      else if (tV > 0.1) { c = vec3(0.35, 0.05, 0.3); em = tMag * (0.55 + 0.5 * tDone + tBand) + tW * 0.4 * tDone; }
      else { c = vec3(0.4, 0.3, 0.7); em = mix(tVio, tW, 0.55 + 0.45 * tNV) * (0.7 + 0.4 * tGl); } }
    else { float u = clamp(edge, 0.0, 1.0), r = ao, rf = abs(fract(r + 0.5) - 0.5), rq = rf / 0.06, ray = exp(-rq * rq), dk = id == 509 ? 1.0 : 0.0;
      float dot1 = smoothstep(0.38, 0.12, length(vec2(fract(u * 13.0 + floor(r + 0.5) * 0.37) - 0.5, rf * 3.2))) * step(0.12, u) * step(u, 0.93);   // (dots strung along each ray)
      float dot2 = dk * smoothstep(0.3, 0.1, length(vec2(fract(u * 11.0) - 0.5, (fract(r * 3.0) - 0.5) * 0.9))) * step(0.1, u) * step(u, 0.85);   // (the sail's rows of dots)
      float edg = smoothstep(0.72, 1.0, u), cur = vn(vec2(u * 4.0 - tT * 1.6, r * 1.3 + tT * 0.3));
      vec3 ice = mix(vec3(0.78, 0.88, 1.0), vec3(0.46, 0.6, 0.97), 0.45 * u + 0.25 * cur), drk = mix(vec3(0.16, 0.1, 0.4), vec3(0.32, 0.2, 0.62), cur * 0.6 + 0.3 * (1.0 - u));
      c = mix(ice, drk, dk); c = mix(c, mix(vec3(0.62, 0.42, 1.0), vec3(0.88, 0.95, 1.0), dk), edg * (0.6 + 0.3 * dk)) + vec3(0.95, 0.97, 1.0) * ray * (0.16 - 0.06 * dk);   // (violet edges on the icy fins, the sail's edge icy white; bright rays)
      c *= 0.78 + 0.3 * smoothstep(-0.3, 0.6, abs(dot(n, uLK)));
      em = tMag * (dot1 * (0.65 - 0.3 * dk) + dot2 * 0.8) * tGl + (1.0 - dk) * (vec3(0.25, 0.36, 0.75) * (0.16 + 0.16 * cur) + vec3(0.45, 0.3, 0.9) * edg * 0.22) + tMag * (edg * 0.3 + ray * u * 0.22) * tGl * (1.0 - 0.5 * dk);   // (the icy fins glow a little of their own; v454 TM3: lit magenta edges and rays)
      tA = clamp(mix(0.3 + 0.22 * u, 0.82, dk) + 0.22 * ray + 0.15 * edg + 0.4 * tDE, 0.0, 0.88); }
    if (id != 507 && id != 509) { c += celRim(n) * 1.4 + vec3(0.45, 0.4, 1.0) * smoothstep(0.55, 0.9, 1.0 - tNV) * 0.28 + vec3(1.0) * celSpec(n, 0.965) * 0.25; }
    c += em; c += tW * (tBand * 0.25 + tDE * 1.1); c = mix(c, tW, clamp(uGlow2, 0.0, 1.0));
    tA *= uAlpha; gl_FragColor = vec4(min(c, vec3(1.0)) * tA + (id == 507 || id == 509 ? min(em, vec3(1.0)) * (1.0 - tA) : vec3(0.0)), tA); return; }   // (a membrane: its dots glow through it)
  /*</TM-MAT>*/
  /*<OD-DRILL-MAT ids 150..151 (v416 OD: 20k2iz-earth-drill-gpu.js)>*/
  else if (id >= 150 && id <= 151) {   // ---- (v416 OD) the Obsidian Drill (20k2iz), z its axis in its own frame: 150 black volcanic glass (150.2 its core, 150.4 its tip; vA.y 1 on a bevel or a facet's rim, vA.z the occlusion), 151 gold crystal (151.0 the inlay along a flight's rim: vA.z its length along the helix; 151.3 a joint's crystal). uGlow the gold's light, uWear world units a model unit (its height over the floor from vW.z), uTime.
    // Glass: a near-black body with a grey-violet lit flank; a cool sky above, a bright horizon strip and the floor's warm light below in its reflections; a fresnel rim; sharp glints with a faint rainbow sheen; conchoidal facets (a cell net round the axis, each cell tilting the normal its own way, rippled from its seed) that turn with it; bright bevels
    float fr = vA.x - float(id), gw = clamp(uGlow, 0.0, 1.5), zm = vW.z / max(uWear, 1e-4), ang = atan(L.y, L.x), rr = length(L.xy), ridge = 1.0, hx = 0.5;
    vec3 nl = NL;
    if (uLow < 0.5) { vec2 cp = vec2(ang * 2.5464791, L.z * 3.4 + rr * 1.7), ci = floor(cp), cf = cp - ci, bc = vec2(0.0), bo = vec2(0.0); float d1 = 9.0, d2 = 9.0;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), cc = ci + g; cc.x = mod(cc.x, 16.0); vec2 dd = g + vec2(hs(cc), hs(cc + 17.3)) * 0.8 + 0.1 - cf; float d = dot(dd, dd); if (d < d1) { d2 = d1; d1 = d; bc = cc; bo = dd; } else if (d < d2) d2 = d; }
      float rl = sqrt(d1); ridge = sqrt(d2) - rl; hx = hs(bc + 3.1); vec3 Tf = vec3(-sin(ang), cos(ang), 0.0);
      nl = normalize(nl + (vec3(hx, hs(bc + 7.7), hs(bc + 11.9)) - 0.5) * (id == 151 ? 0.55 : 0.32) - (Tf * bo.x + vec3(0.0, 0.0, bo.y)) / max(rl, 1e-3) * sin(rl * 26.0) * 0.045); }
    { vec3 n2 = normalize(uM0 * nl.x + uM1 * nl.y + uM2 * nl.z); if (dot(n2, uV) < -0.02) n2 = -n2; n = n2; }
    float ndv = max(0.001, dot(n, uV)), ndl = dot(n, uLK), dif = max(ndl, 0.0), wrap = clamp(ndl * 0.5 + 0.5, 0.0, 1.0);
    vec3 R = 2.0 * ndv * n - uV; float up = dot(R, uUP), sb = max(dot(R, uLK), 0.0), sr = max(dot(R, uLR), 0.0), hz = up - 0.07;
    vec3 sky = mix(vec3(0.095, 0.09, 0.14), vec3(0.76, 0.74, 0.88), pow(smoothstep(0.0, 1.0, up), 1.4)) /* v417 POL: a warmer sky (was 0.09 0.095 0.16 / 0.7 0.74 0.98) */, flo = mix(vec3(0.95, 0.45, 0.1) * (0.4 + 0.6 * gw), vec3(0.1, 0.06, 0.045), smoothstep(-0.04, -0.6, up));
    vec3 ev = (up > 0.0 ? sky : flo) + vec3(0.95, 0.9, 1.0) * exp(-hz * hz / 0.0022) * 0.55, c;
    if (id == 151) { float jt = step(0.15, fr); vec3 G0 = vec3(1.0, 0.66, 0.2), Fg = G0 + (1.0 - G0) * pow(1.0 - ndv, 5.0);   // (v417 POL: a richer gold, its reflections tinted warm, a brighter inner light)
      c = G0 * (0.22 + 0.9 * dif) * vec3(1.0, 0.9, 0.65) + Fg * mix(ev, vec3(dot(ev, vec3(0.33))) * vec3(1.0, 0.72, 0.36), 0.55) * 1.4 + vec3(1.0, 0.94, 0.78) * (pow(sb, 90.0) * 3.0 + pow(sb, 14.0) * 0.45) + vec3(0.7, 0.8, 1.0) * pow(sr, 30.0) * 0.6;
      c += mix(vec3(0.95, 0.42, 0.04), vec3(1.65, 1.0, 0.3), pow(ndv, 1.2)) * (0.75 + 1.05 * gw) * (1.0 + 0.35 * jt);   // (its warm inner light)
      if (jt < 0.5) c += vec3(1.5, 1.2, 0.7) * pow(max(0.0, sin(ao * 0.9 - uTime * 4.2)), 24.0) * (0.5 + 0.7 * gw);   // (a light running up along the rim)
      c += vec3(1.0, 0.9, 0.7) * (1.0 - smoothstep(0.0, 0.07, ridge)) * 0.35 * (0.3 + dif); }
    else { float occ = mix(0.3, 1.0, clamp(ao, 0.0, 1.0)), F = 0.045 + 0.955 * pow(1.0 - ndv, 4.0); vec3 ir = 0.5 + 0.5 * cos(6.2832 * (ndv * 1.4 + hx * 0.7 + vec3(0.0, 0.33, 0.67)));
      c = (vec3(0.008, 0.006, 0.008) + vec3(0.033, 0.027, 0.036) * wrap * wrap + vec3(0.125, 0.105, 0.13) * smoothstep(0.66, 0.98, wrap)) * occ;   /* (v417 POL: a touch warmer) */
      float pnl = smoothstep(0.86, 0.95, dot(R, uLS)), sbk = 0.22 + F;   // (a soft window high behind: whole facets flash with it as they turn)
      c += ev * F * (0.4 + 0.6 * occ) * 1.3 + vec3(1.0, 0.96, 0.9) * pnl * sbk * 1.25 * (0.4 + 0.6 * occ) + mix(vec3(1.0), ir, 0.6) * pow(sb, 14.0) * 0.3 * occ + ir * pow(sb, 22.0) * 0.3 * occ + vec3(1.0, 0.97, 0.93) * (pow(sb, 220.0) * 4.0 + pow(sb, 60.0) * 0.8) * (0.5 + 0.5 * occ);
      c += vec3(0.55, 0.65, 1.0) * (pow(sr, 120.0) * 1.1 + pow(sr, 30.0) * 0.06) + pow(1.0 - ndv, 3.0) * max(0.0, dot(n, uLR) + 0.3) * vec3(0.45, 0.52, 0.9) * 0.45 * (1.0 - 0.7 * dif);
      c += vec3(0.85, 0.82, 1.0) * (1.0 - smoothstep(0.0, 0.05, ridge)) * (0.03 + 0.35 * dif) * 0.5;
      c += vec3(0.95, 0.82, 0.62) * smoothstep(0.82, 1.0, edge) * (0.02 + 0.4 * dif * dif * dif + 0.3 * pow(sb, 6.0));   // (the bevels catch the light)
      c += vec3(0.85, 0.42, 0.1) * (1.0 - smoothstep(0.0, 2.4, zm)) * clamp(0.5 - n.z, 0.0, 1.0) * (0.42 + 0.5 * gw) + vec3(0.1, 0.05, 0.015) * (1.0 - smoothstep(0.0, 1.8, zm));   // (the floor's warm bounce: v417 POL stronger, higher up the body)
      if (fr > 0.1 && fr < 0.3 && uLow < 0.5) { float vv = abs(vn(L.xy * 3.0 + L.z * 2.1) - 0.5), vein = smoothstep(0.03, 0.006, vv) * smoothstep(0.4, 0.7, vn(L.yz * 1.3 + 4.0)); c = mix(c, vec3(1.0, 0.65, 0.18) * (0.5 + 0.8 * gw) + pow(sb, 30.0), vein * 0.9); } }   // (faint gold veins in the core)
    c *= 0.22 + 0.78 * smoothstep(0.0, 0.6, zm);   // (dark where it grinds into the floor)
    gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
  /*</OD-DRILL-MAT>*/
  /*<MH-HAMMER-MAT ids 180..189 (v417 MH: 20k2r-earth-mercury-hammer.js)>*/
  else if (id >= 180 && id <= 189) {   // ---- (v417 MH) Mercury's Hammer (20k2r), model z along the handle (0 the grip's lower end, the head's centre at 1.5), x the striking axis: 180 the stone head (sandstone, terracotta and dark-orange strata, charcoal basalt grit, champagne mineral veins, chipped pale bevels, amber light in selected seams by uGlow; 180.2 a proud stratum), 181 bevelled steel (181.3 a striking face: concentric polish, the impact's heat by uGlow2), 182 bronze (clamps, rings, socket, straps; 182.3 a rivet), 183 the handle's basalt (an amber vein by uGlow), 184 champagne crystal (184.3 amber), 185 the grip's terracotta cord. uSpill 0..1: breaking into mineral grains (uFx stays the frost) (a dissolve with amber edges)
    float fr = vA.x - float(id), w1 = vn(L.xy * 3.1 + L.z * 1.9), w2 = vn(L.yz * 8.3 + L.x * 5.1), w3 = vn(L.xz * 21.0 + L.y * 13.0), upn = dot(n, uUP), gg = clamp(uGlow, 0.0, 2.0), ndv0 = max(0.0, dot(n, uV));
    vec3 MAMB = vec3(1.0, 0.5, 0.08), MGLD = vec3(1.3, 0.88, 0.36);
    if (uSpill > 0.0) { float nz = vn(L.xy * 9.0 + L.z * 6.1) * 0.55 + vn(L.yz * 17.0 + L.x * 11.0) * 0.3 + vn(L.xz * 4.0 + 2.0) * 0.15, th = uSpill * 1.12 - 0.06; if (nz < th) discard; em += mix(MAMB, MGLD, 0.5) * smoothstep(th + 0.07, th, nz) * 2.4; }
    if (id == 184) { float k = pow(ndv0, 1.3); vec3 hh = normalize(uLK + uV); float isA = step(0.15, fr);
      vec3 c = mix(mix(vec3(0.42, 0.33, 0.2), vec3(1.05, 0.92, 0.7), k), mix(vec3(0.35, 0.1, 0.01), vec3(1.15, 0.6, 0.12), k), isA) * (0.55 + 0.4 * max(dot(n, uLK), 0.0) + 0.35 * gg)
        + vec3(1.0, 0.95, 0.85) * smoothstep(0.8, 1.0, edge) * (0.35 + 0.4 * gg) + pow(max(0.0, dot(n, hh)), 110.0) * 1.6 + pow(1.0 - ndv0, 3.0) * mix(vec3(1.0, 0.82, 0.55), MAMB, isA) * 0.6 + em;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 180) { metal = 0.0; F0 = vec3(0.04); rough = 0.8 + 0.1 * w2; float m1 = vn(L.xy * 1.3 + L.z * 0.9 + 4.0);
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 6.0), vn(L.zx * 6.0 + 3.0), vn(L.xy * 6.0 + 7.0)) - 0.5) * 0.3 + (vec3(vn(L.yz * 19.0 + 1.0), vn(L.zx * 19.0 + 4.0), vn(L.xy * 19.0 + 8.0)) - 0.5) * 0.14);   // (rough stone: lumps and grit in the light)
      float zz = (L.z - 1.5) * 4.6 + (vn(L.xy * 1.6 + 1.0) - 0.5) * 1.1 + L.x * 0.35, bi = floor(zz), bf = zz - bi, hb = hs(vec2(bi, 3.7)), hb2 = hs(vec2(bi + 1.0, 3.7));   // (strata of uneven depth, gently warped)
      vec3 CRM = vec3(0.86, 0.74, 0.55), SAND = vec3(0.76, 0.6, 0.41), TERR = vec3(0.64, 0.35, 0.2), DORG = vec3(0.72, 0.38, 0.12);
      vec3 c0 = hb < 0.3 ? SAND : hb < 0.55 ? CRM : hb < 0.8 ? TERR : DORG, c1 = hb2 < 0.3 ? SAND : hb2 < 0.55 ? CRM : hb2 < 0.8 ? TERR : DORG;
      alb = mix(c0, c1, smoothstep(0.7, 1.0, bf)) * (0.78 + 0.28 * m1) * (0.86 + 0.2 * w2) * (0.92 + 0.12 * w3) * (0.93 + 0.07 * sin((zz * 6.0 + w2 * 2.0) * 3.1416));   // (fine laminations in each stratum)
      float seam = 1.0 - smoothstep(0.0, 0.035, min(bf, 1.0 - bf)); cav += seam * 0.45;
      float q1 = abs(fract(dot(L, vec3(2.3, 1.7, 2.9)) + w1 * 1.4) - 0.5), q2 = abs(fract(dot(L, vec3(-1.9, 2.6, 1.4)) + w2 * 0.9) - 0.5), fis = smoothstep(0.03, 0.006, min(q1, q2)) * smoothstep(0.45, 0.65, vn(L.zx * 2.1 + L.y * 1.7));   // (a fissure net)
      cav += fis * 0.8 + smoothstep(0.82, 0.92, vn(L.xy * 13.0 + L.z * 9.0)) * (1.0 - uLow) * 0.4; alb *= 1.0 - 0.55 * fis;   // (and pits)
      em += mix(MAMB, MGLD, 0.4) * max(seam * step(0.6, hs(vec2(bi, 9.1))), fis * step(0.5, vn(L.xy * 1.1 + 9.0))) * (0.05 + 1.3 * gg) * (0.8 + 0.2 * sin(uTime * 2.4 + L.x * 4.0));   // (amber light inside selected seams and cracks)
      float grit = smoothstep(0.82, 0.9, vn(L.xy * 26.0 + L.z * 19.0)) * (1.0 - uLow); alb = mix(alb, vec3(0.13, 0.12, 0.12), grit * 0.75);   // (charcoal basalt grit)
      float vv = abs(vn(L.xy * 2.4 + L.z * 3.3 + 7.0) - 0.5), vein = smoothstep(0.02, 0.005, vv) * smoothstep(0.35, 0.65, vn(L.yz * 1.7 + 2.0));
      alb = mix(alb, vec3(0.95, 0.84, 0.6), vein * 0.85); F0 = mix(F0, vec3(0.9, 0.75, 0.45), vein * 0.6); rough = mix(rough, 0.25, vein); em += MGLD * vein * 0.12 * gg;   // (champagne mineral veins)
      float chip = smoothstep(0.5, 0.9, edge) * smoothstep(0.35, 0.65, w3 + 0.25); alb = mix(alb, vec3(0.93, 0.84, 0.68), chip * 0.6); rough = mix(rough, 0.92, chip);   // (chipped to fresh pale stone at the bevels)
      alb = mix(alb, vec3(0.82, 0.72, 0.56), max(upn, 0.0) * max(upn, 0.0) * 0.18); }   // (dust on what faces up)
    else if (id == 181) { alb = vec3(0.28, 0.29, 0.31); F0 = vec3(0.82, 0.84, 0.88); rough = 0.2 + 0.1 * w2; vec2 fp = vec2(L.y, L.z - 1.5); float rr = length(fp);
      if (fr > 0.15) { rough = 0.11 + 0.06 * w3; if (abs(fract(rr * 38.0 + w2 * 0.6) - 0.5) < 0.12) rough += 0.08; wear += 0.4; cav += smoothstep(0.86, 0.94, vn(fp * 40.0)) * (1.0 - uLow) * 0.5; }   // (the face: concentric polish, a few pits)
      else if (abs(fract(L.x * 60.0 + w2 * 2.0) - 0.5) < 0.1) rough += 0.06;   // (a brushed collar)
      wear += smoothstep(0.7, 1.0, edge) * 0.8;   // (bright bevels)
      float heat = clamp(uGlow2, 0.0, 2.0) * (fr > 0.15 ? 1.0 : 0.35) * (1.0 - smoothstep(0.1, 0.4, rr * (fr > 0.15 ? 1.0 : 0.6)));
      em += mix(vec3(1.4, 0.35, 0.05), vec3(1.9, 1.5, 0.95), smoothstep(0.6, 1.6, heat)) * heat * 0.9; }
    else if (id == 182) { alb = vec3(0.34, 0.19, 0.07); F0 = vec3(0.93, 0.62, 0.34); rough = 0.3 + 0.16 * w2;
      float pat = smoothstep(0.5, 0.75, w2 * 0.7 + w1 * 0.5) * (1.0 - smoothstep(0.3, 0.7, edge)) * (fr > 0.15 ? 0.3 : 1.0);
      alb = mix(alb, vec3(0.12, 0.24, 0.19), pat * 0.7); F0 = mix(F0, vec3(0.06), pat * 0.8); metal = 1.0 - step(0.45, pat); rough = mix(rough, 0.75, pat);   // (verdigris in the hollows)
      wear += smoothstep(0.6, 1.0, edge) * 0.9; if (fr > 0.15) rough *= 0.7;
      if (fr < 0.1 && uLow < 0.5 && abs(fract(L.z * 18.0 + L.x * 2.0) - 0.5) < 0.06) cav += 0.35; }   // (engraved lines)
    else if (id == 183) { metal = 0.0; F0 = vec3(0.045); rough = 0.55 + 0.2 * w2; alb = vec3(0.13, 0.12, 0.115) * (0.75 + 0.45 * w2) * (0.9 + 0.2 * w3);
      cav += smoothstep(0.8, 0.9, vn(L.xy * 40.0 + L.z * 33.0)) * (1.0 - uLow) * 0.6;   // (vesicles)
      float an = atan(L.y, L.x), sv = abs(fract(an / 6.2832 * 2.0 + L.z * 1.3 + w1 * 0.3) - 0.5), vein = smoothstep(0.03, 0.008, sv) * smoothstep(0.3, 0.6, vn(vec2(L.z * 3.0, 1.0)));
      em += mix(MAMB, MGLD, 0.3) * vein * (0.04 + 0.9 * gg); alb = mix(alb, vec3(0.7, 0.4, 0.12), vein * 0.4); alb = mix(alb, vec3(0.3, 0.27, 0.24), smoothstep(0.5, 0.95, edge) * 0.4); }
    else { metal = 0.0; F0 = vec3(0.04); rough = 0.82; float an = atan(L.y, L.x), s = fract(L.z * 30.0 + an / 6.2832 * 2.0), rid = abs(s - 0.5) * 2.0;   // (the corded grip)
      alb = vec3(0.5, 0.23, 0.11) * (0.75 + 0.35 * w3) * (0.7 + 0.3 * (1.0 - rid)); cav += smoothstep(0.75, 1.0, rid) * 0.7; } }
  /*</MH-HAMMER-MAT>*/
  /*<BR-MAT ids 170..174 (v417 BR: 20k2r-earth-br-model.js)>*/
  else if (id >= 170 && id <= 179) {   // ---- (v417 BR) Ball Crusher's boulder and Rapid Fire's shards (20k2r), in their own frames: 170 the boulder's layered stone (170.25 near a glowing seam; vA.y a crack's depth 0..1, vA.z occlusion), 171 a champagne crystal (171.2 a bronze nugget), 172 a charcoal basalt inclusion, 173 a shard of compacted basalt and sandstone (vA.y 1 at a facet's rim: a fresh chip; uKind 1: in the boulder's own stone, a chunk of it crumbling), 174 the shard's amber core. uGlow the seams' and the core's amber light, uWear world units a model unit (its height from vW.z), uTime.
    float bFr = vA.x - float(id), bGw = clamp(uGlow, 0.0, 1.5), bZm = vW.z / max(uWear, 1e-4); vec3 bP = L, bNl = NL;
    float bW1 = vn(bP.xy * 1.7 + bP.z * 1.1), bW2 = vn(bP.yz * 4.3 + bP.x * 2.9), bW3 = vn(bP.xz * 11.0 + bP.y * 7.0);
    if (uLow < 0.5 && id != 171 && id != 174) bNl = normalize(bNl + (vec3(vn(bP.yz * 6.0), vn(bP.zx * 6.0 + 3.0), vn(bP.xy * 6.0 + 7.0)) - 0.5) * 0.34 + (vec3(vn(bP.yz * 17.0 + 1.0), vn(bP.zx * 17.0 + 4.0), vn(bP.xy * 17.0 + 8.0)) - 0.5) * 0.2);   // (grit and pitting in the light)
    { vec3 n2 = normalize(uM0 * bNl.x + uM1 * bNl.y + uM2 * bNl.z); if (dot(n2, uV) < -0.02) n2 = -n2; n = n2; }
    float bNdv = max(0.001, dot(n, uV)), bNdl = dot(n, uLK), bDif = max(bNdl, 0.0), bUp = dot(n, uUP);
    float bCel = 0.22 * smoothstep(-0.05, 0.06, bNdl) + 0.38 * smoothstep(0.26, 0.36, bNdl) + 0.4 * smoothstep(0.62, 0.72, bNdl);   // (cel bands, as the game's art: shadow, midtone, light)
    float bLit = mix(bDif, bCel, 0.6); vec3 bHh = normalize(uLK + uV); float bNh = max(0.0, dot(n, bHh));
    vec3 bAmb = mix(vec3(0.17, 0.12, 0.1), vec3(0.4, 0.4, 0.47), 0.5 + 0.5 * bUp), bKey = vec3(1.28, 1.12, 0.92), bRim = pow(1.0 - bNdv, 3.0) * max(0.0, dot(n, uLR) + 0.3) * vec3(0.6, 0.55, 0.62);
    vec3 bAM = vec3(1.0, 0.5, 0.08), bGO = vec3(1.35, 0.92, 0.38), bC = vec3(0.0), bA = vec3(0.5);
    if (id == 174) { bC = mix(vec3(0.75, 0.3, 0.04), vec3(1.7, 1.15, 0.5), pow(bNdv, 1.4)) * (0.65 + 0.55 * bGw) + vec3(1.0, 0.95, 0.85) * pow(bNh, 70.0) * 1.4 + bGO * smoothstep(0.85, 1.0, edge) * 0.35;
      gl_FragColor = vec4(vec3(tone(bC.r), tone(bC.g), tone(bC.b)) * uAlpha, uAlpha); return; }
    if (id == 171) { vec3 bR = 2.0 * bNdv * n - uV; float bRu = dot(bR, uUP), bSb = max(dot(bR, uLS), 0.0);
      if (bFr > 0.1) { vec3 bFb = vec3(0.86, 0.56, 0.3); bC = bFb * (0.12 + 0.55 * bLit) + bFb * mix(vec3(0.25, 0.16, 0.1), vec3(0.85, 0.8, 0.75), smoothstep(-0.2, 0.6, bRu)) * 0.55 + vec3(1.0, 0.9, 0.75) * pow(bNh, 60.0) * 1.6 + bRim * 0.5; }   // a bronze nugget: polished, warm reflections
      else { vec3 bG0 = vec3(0.98, 0.85, 0.6);   // a champagne crystal: pale gold glass, sharp glints, bright rims, a little warm light inside
        bC = bG0 * (0.22 + 0.7 * bLit) * vec3(1.0, 0.95, 0.85) + mix(vec3(0.25, 0.2, 0.18), vec3(0.95, 0.92, 0.9), smoothstep(-0.1, 0.7, bRu)) * (0.15 + 0.6 * pow(1.0 - bNdv, 2.0)) + vec3(1.0, 0.97, 0.9) * (pow(bNh, 90.0) * 2.2 + pow(bSb, 30.0) * 0.8) + vec3(1.0, 0.92, 0.7) * smoothstep(0.8, 1.0, edge) * (0.25 + 0.4 * bDif) + bAM * 0.12 * (0.5 + bGw); }
      bC *= 0.4 + 0.6 * smoothstep(0.0, 0.5, bZm);
      gl_FragColor = vec4(vec3(tone(bC.r), tone(bC.g), tone(bC.b)) * uAlpha, uAlpha); return; }
    float bSp = 0.1, bCrk = 0.0, bOcc = 1.0, bGk = 0.0;
    if (id == 172) { bA = vec3(0.12, 0.11, 0.105) * (0.75 + 0.5 * bW2) + vec3(0.5, 0.45, 0.38) * step(0.93, hs(floor(bP.xy * 40.0 + bP.z * 23.0))) * pow(bNh, 8.0); bSp = 0.35; }   // (charcoal basalt, a few glinting grains)
    else if (id == 170 || uKind > 0.5) {   // layered strata, tilted bedding, warped: sandstone beige, terracotta, dark orange, pale bands and now and then a charcoal parting
      float bS = dot(bP, vec3(0.26, 0.14, 0.95)) * 5.0 + (bW1 - 0.5) * 1.5 + (bW2 - 0.5) * 0.3, bLi = floor(bS), bB = bS - bLi, bH0 = hs(vec2(bLi, 3.7)), bH1 = hs(vec2(bLi + 1.0, 3.7));
      vec3 bC0 = bH0 < 0.28 ? vec3(0.86, 0.71, 0.5) : bH0 < 0.52 ? vec3(0.56, 0.25, 0.12) : bH0 < 0.74 ? vec3(0.83, 0.44, 0.12) : bH0 < 0.86 ? vec3(0.95, 0.86, 0.68) : vec3(0.17, 0.145, 0.13);
      vec3 bC1 = bH1 < 0.28 ? vec3(0.86, 0.71, 0.5) : bH1 < 0.52 ? vec3(0.56, 0.25, 0.12) : bH1 < 0.74 ? vec3(0.83, 0.44, 0.12) : bH1 < 0.86 ? vec3(0.95, 0.86, 0.68) : vec3(0.17, 0.145, 0.13);   // (sandstone beige, terracotta, dark orange, a pale band, a charcoal parting)
      bA = mix(bC0, bC1, smoothstep(0.86, 0.98, bB)) * (0.8 + 0.32 * bW2) * (0.9 + 0.2 * bW3);
      bA = mix(bA, vec3(0.24, 0.14, 0.08), (smoothstep(0.1, 0.0, bB) + smoothstep(0.9, 0.99, bB) * 0.6) * 0.45);   // (thin dark partings between the beds)
      bA = mix(bA, bA * vec3(0.92, 0.85, 0.8), smoothstep(0.55, 0.8, vn(vec2(bS * 3.0, bW3 * 4.0))) * 0.5);   // (laminations within a bed)
      if (id == 170) { bCrk = clamp(edge, 0.0, 1.0); bOcc = clamp(ao, 0.0, 1.0); bGk = smoothstep(0.04, 0.2, bFr) * smoothstep(0.25, 0.8, bCrk); }
      else { bA = mix(bA, vec3(0.95, 0.85, 0.66), smoothstep(0.86, 1.0, edge) * (0.4 + 0.4 * bW3)); bOcc = 0.85 + 0.15 * smoothstep(0.0, 0.5, edge); } }
    else {   // a shard: compacted basalt and sandstone in sharp, slanted beds; fresh pale chips along its facets' rims
      float bS = dot(bP, vec3(0.62, 0.7, 0.5)) * 3.4 + (bW1 - 0.5) * 0.7, bH0 = fract(floor(bS) * 0.5 + 0.25) < 0.5 ? 0.2 : hs(vec2(floor(bS), 9.1)) * 0.55 + 0.45;   // (charcoal basalt every other bed)
      bA = bH0 < 0.45 ? vec3(0.12, 0.11, 0.105) * (0.8 + 0.4 * bW2) : bH0 < 0.75 ? vec3(0.86, 0.7, 0.48) * (0.85 + 0.25 * bW2) : vec3(0.66, 0.32, 0.15) * (0.85 + 0.25 * bW2);
      float bChip = smoothstep(0.82, 0.98, edge) * (0.45 + 0.55 * step(0.45, bW3)); bA = mix(bA, bH0 < 0.45 ? vec3(0.42, 0.4, 0.38) : vec3(0.96, 0.88, 0.7), bChip * 0.75); bSp = bH0 < 0.45 ? 0.4 : 0.15;
      bOcc = 0.8 + 0.2 * smoothstep(0.0, 0.4, edge); }
    bA *= 1.0 - 0.35 * smoothstep(0.82, 0.9, vn(bP.xy * 13.0 + bP.z * 9.0)) * (1.0 - uLow);   // (pits)
    bA *= 1.0 - 0.72 * bCrk;   // (a crack: dark inside)
    bC = bA * (bAmb * 0.85 + bKey * (0.14 + 0.92 * bLit)) * bOcc + vec3(1.0, 0.92, 0.8) * pow(bNh, 22.0) * bSp * (1.0 - bCrk) + bRim * (1.0 - 0.6 * bCrk);
    if (id == 170) bC += mix(bAM, bGO, smoothstep(0.7, 1.0, bCrk)) * bGk * (0.7 + 1.5 * bGw) * (0.82 + 0.18 * sin(uTime * 3.1 + bP.x * 5.0 + bP.y * 3.0)) + bAM * smoothstep(0.2, 0.6, bCrk) * (1.0 - bGk) * 0.04;   // (the amber light inside the selected seams)
    bC *= 0.45 + 0.55 * smoothstep(0.0, 0.45, bZm);   // (darker where it meets the floor)
    gl_FragColor = vec4(vec3(tone(bC.r), tone(bC.g), tone(bC.b)) * uAlpha, uAlpha); return; }
  /*</BR-MAT>*/
  /*<GB-AMBREL-MAT ids 260..266 (v423 GB: 20x2-ambrel-gl.js, Ambrel the Void Moth)>*/
  else if (id >= 260 && id <= 266) {   // ---- 260 the eyeball (its frame's x the gaze: a yellow sclera, smoke churning inside it by uSpill, veins from the back, an orange rayed iris lit by uGlow, a slit pupil dilated by uGlow2), 261 the fleshy violet lids (vA.y toward the wet lip), 262 a velvet lash (vA.z root .. tip; uGlow2 its tips lit), 263 a wing's membrane (vA.y round its outline, vA.z out from the root; 263.2 the hind wing; uGlow the constellations' light, uGlow2 a hard beat, uSpill grounded), 264 rose lantern paper (uGlow lit; uWear > 0.9 cracked), 265 plum lacquer (frames, chains, beads), 266 velvet. uWear the part's seed, uFx dead. The night garden's light: the moons' cool key, a violet sky, the lanterns' rose from below
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, dead = clamp(uFx, 0.0, 1.0), ndl0 = dot(n, uLK);
    vec3 hq = normalize(uLK + uV); float nh = max(0.0, dot(n, hq));
    vec3 KEY = vec3(0.95, 0.93, 1.12), AMBU = vec3(0.36, 0.3, 0.55), AMBD = vec3(0.34, 0.12, 0.24);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP);
    vec3 envC = mix(vec3(0.09, 0.03, 0.1), vec3(0.4, 0.35, 0.62), smoothstep(-0.35, 0.6, ru)) + vec3(1.0, 0.98, 1.05) * 2.0 * smoothstep(0.9, 0.985, dot(rr, uLS));
    if (id == 260) {
      vec3 p = normalize(L); float th = acos(clamp(p.x, -1.0, 1.0)), ph = atan(p.z, p.y), dil = clamp(uGlow2, 0.05, 1.4), men = clamp(uGlow, 0.0, 2.0), ch = max(uSpill, 0.3);
      float w1 = vn(vec2(ph * 2.0 + sd, th * 3.0));
      vec3 a = mix(vec3(1.0, 0.85, 0.28), vec3(0.95, 0.7, 0.12), smoothstep(0.5, 1.6, th)); a = mix(a, vec3(0.5, 0.3, 0.06), smoothstep(1.7, 2.9, th)); a *= 0.9 + 0.18 * w1;
      vec2 s0 = vec2(ph * 1.3 + tt * 0.22 * ch, th * 1.8 - tt * 0.1 * ch); float sm = vn(s0 + vn(s0 * 1.7 + 3.0) * 1.3) * 0.65 + vn(vec2(ph * 3.1 - tt * 0.37 * ch, th * 4.4 + tt * 0.15)) * 0.35;   // (the dark inside it, drifting)
      float smk = smoothstep(0.36, 0.72, sm) * (0.35 + 0.65 * smoothstep(0.25, -0.7, p.z)) * smoothstep(0.5, 1.05, th);
      a = mix(a, vec3(0.13, 0.04, 0.2), smk * 0.9);
      float vq = abs(vn(vec2(ph * 5.0 + vn(vec2(th * 2.5, ph * 1.5 + sd)) * 2.2, th * 0.9 + sd)) - 0.5), vq2 = abs(vn(vec2(ph * 11.0 + vn(vec2(th * 5.0, ph * 3.0)) * 2.0, th * 2.2 + 7.0)) - 0.5);   // (veins: ridged noise along the meridians)
      float vein = max(smoothstep(0.03 * (0.5 + th * 0.35), 0.006, vq), smoothstep(0.02, 0.004, vq2) * 0.7 * smoothstep(1.3, 1.9, th)) * smoothstep(0.7, 1.45, th) * (uLow > 0.5 ? 0.6 : 1.0);
      a = mix(a, vec3(0.42, 0.04, 0.16), vein * 0.85);
      float IR = 0.47, ir = th / IR, irisK = 1.0 - smoothstep(0.97, 1.03, ir); vec3 em = vec3(0.0);
      if (ir < 1.2) { float ra = atan(p.z, p.y), fib = 0.6 + 0.4 * sin(ra * 31.0 + vn(vec2(ra * 4.0, ir * 6.0)) * 6.0) * (0.6 + 0.4 * vn(vec2(ra * 9.0, ir * 3.0 + sd)));
        vec3 ic = mix(vec3(1.0, 0.8, 0.25), vec3(0.95, 0.48, 0.07), smoothstep(0.25, 0.8, ir)); ic = mix(ic, vec3(0.5, 0.16, 0.03), smoothstep(0.78, 1.0, ir)); ic *= 0.72 + 0.48 * fib;
        ic = mix(ic, vec3(1.0, 0.86, 0.5), exp(-((ir - 0.52) / 0.05) * ((ir - 0.52) / 0.05)) * 0.25 * fib);   // (a pale collarette)
        ic = mix(ic, vec3(0.18, 0.04, 0.02), smoothstep(0.82, 0.99, ir) * irisK * 0.85);   // (the dark limbal ring)
        vec2 q = vec2(p.y, p.z) / sin(IR); float hw = (0.12 + 0.88 * dil) * 0.27, hv = 0.56 * min(1.12, 0.88 + dil * 0.2), pd = length(vec2(q.x / max(hw, 0.02), q.y / hv)), pup = 1.0 - smoothstep(0.9, 1.04, pd);
        ic = mix(ic, vec3(0.01, 0.003, 0.012), pup); ic = mix(ic, vec3(0.62, 0.24, 0.04), exp(-((pd - 1.12) / 0.09) * ((pd - 1.12) / 0.09)) * 0.4 * (1.0 - pup));
        a = mix(a, ic, irisK); em += vec3(1.3, 0.52, 0.1) * irisK * (1.0 - pup) * (0.1 + 0.6 * men) * (0.75 + 0.25 * sin(tt * 14.0)) * (1.0 - dead); }
      float wrap = max(0.0, (ndl0 + 0.35) / 1.35), sss = pow(1.0 - ndv0, 2.0) * 0.4;
      vec3 c = a * (wrap * KEY * 1.15 + mix(AMBD, AMBU, 0.5 + 0.5 * hm) * 0.85 * uAmb) + a * vec3(1.0, 0.5, 0.12) * sss;
      float Fr = 0.04 + 0.96 * pow(1.0 - ndv0, 5.0);
      c += envC * (0.05 + Fr * 0.7) + KEY * (pow(nh, 240.0) * 3.6 + pow(nh, 36.0) * 0.22) * max(0.0, ndl0);   // (the wet cornea)
      c += pow(1.0 - ndv0, 2.5) * max(0.0, dot(n, uLR) + 0.3) * uRim * 0.5 + em;
      if (dead > 0.0) { float lum = dot(c, vec3(0.3, 0.55, 0.15)); c = mix(c, vec3(lum) * vec3(0.72, 0.68, 0.82) * 0.65, dead * 0.8); }
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); }
    if (id == 263) {
      float s = edge, k = clamp(ao, 0.0, 1.0), hind = sk >= 1 ? 1.0 : 0.0, fl = clamp(uGlow, 0.0, 1.5), beat = clamp(uGlow2, 0.0, 1.0);
      float NV = hind > 0.5 ? 10.0 : 13.0, sv = s * NV + 0.22 * sin(k * 3.0 + s * 9.0), cell = floor(sv), d = abs(fract(sv) - 0.5);
      float vr = smoothstep(0.075 - 0.035 * k, 0.02 - 0.01 * k, 0.5 - d) * smoothstep(0.03, 0.12, k);   // (the veins from the root, between the cells)
      float bow = 0.09 * sin(3.1416 * fract(sv)), x1 = abs(k - bow - 0.5 - 0.04 * sin(cell * 1.7 + sd)), x2 = abs(k - bow * 0.7 - 0.77 - 0.03 * sin(cell * 2.3));
      float cv = max(smoothstep(0.016, 0.004, x1), smoothstep(0.013, 0.003, x2) * 0.85) * (uLow > 0.5 ? 0.7 : 1.0);
      float vein = max(vr, cv), rim = smoothstep(0.9, 0.985, k), dust = smoothstep(0.78, 0.92, k) * (1.0 - rim), rootV = smoothstep(0.16, 0.0, k);
      float sh = 0.5 + 0.5 * sin(ndv0 * 6.0 + s * 9.0 + k * 3.0 + tt * 0.7 + sd);   // (iridescence: lilac to mint with the angle and along the wing)
      vec3 pearl = vec3(0.93, 0.88, 0.98), irc = mix(vec3(0.76, 0.58, 1.0), vec3(0.55, 0.98, 0.82), sh);
      vec3 a = mix(pearl, irc, 0.38 + 0.22 * k) * (1.0 + 0.2 * vn(vec2(s * 40.0, k * 9.0) + sd));
      a = mix(a, vec3(0.2, 0.11, 0.35), vein * 0.85); a = mix(a, vec3(0.74, 0.55, 1.0), dust * 0.5); a = mix(a, vec3(0.23, 0.12, 0.38), rim * 0.9); a = mix(a, vec3(0.12, 0.07, 0.19), rootV * 0.9);
      float wrap = max(0.0, (ndl0 + 0.5) / 1.5) * oSH, back = max(0.0, -ndl0);
      vec3 c = a * (wrap * KEY * 1.55 + mix(AMBD, AMBU, 0.5 + 0.5 * hm) * 1.35 * uAmb + 0.12) * (0.65 + 0.35 * oAO);
      c += irc * (back * 0.55 + 0.24) * (1.0 - vein) * (1.0 - rim) * (0.7 + 0.3 * oAO);   // (light through the membrane: it glows pearl)
      c += vec3(1.0) * pow(nh, 60.0) * 0.5 * max(0.0, ndl0) + envC * pow(1.0 - ndv0, 3.0) * 0.4;
      // star glitter: fine dust twinkling over it, and the constellations: brighter stars that blaze when it flares
      vec2 gq = vec2(s * (hind > 0.5 ? 46.0 : 60.0), k * 16.0); vec2 gi = floor(gq), gf = fract(gq) - 0.5; float gh = hs(gi + sd);
      float spark = step(0.86, gh) * smoothstep(0.22, 0.0, length(gf)) * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(tt * (2.0 + gh * 7.0) + gh * 60.0), 6.0)) * (1.0 - rim) * smoothstep(0.15, 0.3, k);
      vec2 cq = vec2(s * 17.0, k * 5.0); vec2 ci = floor(cq), cf = fract(cq) - 0.5; float chs = hs(ci + 3.7 + sd), star = step(0.62, chs) * exp(-dot(cf, cf) * 70.0) * smoothstep(0.3, 0.5, k) * (1.0 - rim);
      float tw = 0.6 + 0.4 * sin(tt * 4.0 + chs * 40.0);
      c += vec3(1.0, 0.95, 0.85) * spark * (uLow > 0.5 ? 0.6 : 1.0) * (1.0 + beat) + mix(vec3(1.0, 0.92, 0.7), vec3(0.85, 0.5, 1.0), fl) * star * tw * (0.9 + 1.6 * fl);
      c += vec3(0.6, 0.3, 1.0) * fl * 0.18 * (1.0 - vein) * (1.0 - rim) * smoothstep(0.2, 0.7, k);
      c += pow(1.0 - ndv0, 2.0) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.35;
      if (dead > 0.0) { float lum = dot(c, vec3(0.3, 0.55, 0.15)); c = mix(c, vec3(lum) * vec3(0.7, 0.66, 0.8) * 0.6, dead * 0.7); }
      float al = uAlpha * mix(0.8, 1.0, max(max(vein * 0.8, rim), rootV)) * (1.0 - 0.1 * dust);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * al, al); return; }
    if (id == 264) {
      float x = L.x, ang = atan(L.z, L.y), lit = clamp(uGlow, 0.0, 1.5), crk = uWear > 0.9 ? 1.0 : 0.0, fl = 0.85 + 0.15 * sin(tt * 19.0 + sd);
      float rib = smoothstep(0.1, 0.0, abs(fract(ang / 6.2832 * 8.0 + 0.5) - 0.5)), band = smoothstep(0.012, 0.0, min(min(abs(x - 0.15), abs(x - 0.28)), abs(x - 0.41)));
      float paper = 0.85 + 0.15 * vn(vec2(ang * 7.0, x * 30.0) + sd);
      float cr = crk * smoothstep(0.03, 0.0, abs(vn(vec2(ang * 3.0 + 1.0, x * 9.0)) - 0.5)) * smoothstep(0.2, 0.0, abs(ang - 0.6));
      vec3 a = vec3(0.66, 0.37, 0.53) * paper; a = mix(a, vec3(0.2, 0.08, 0.17), max(rib, band) * 0.8);
      float wrap = max(0.0, (ndl0 + 0.4) / 1.4) * oSH;
      vec3 c = a * (wrap * KEY * 0.9 + mix(AMBD, AMBU, 0.5 + 0.5 * hm) * 0.7) * (0.6 + 0.4 * oAO);
      float th2 = 1.0 - smoothstep(0.0, 0.5, abs(x - 0.28) * 2.0);   // (lit from within: brightest at its middle, the ribs and bands dark against it)
      c += vec3(1.25, 0.55, 0.78) * lit * fl * (0.45 + 0.7 * pow(ndv0, 0.8)) * (0.55 + 0.45 * th2) * (1.0 - 0.75 * max(rib, band)) * paper + vec3(1.2, 1.0, 0.95) * lit * fl * pow(ndv0, 3.0) * th2 * 0.45;
      c = mix(c, vec3(0.06, 0.02, 0.05), cr * 0.9);
      c += vec3(1.0) * pow(nh, 50.0) * 0.12;
      if (dead > 0.0) { float lum = dot(c, vec3(0.3, 0.55, 0.15)); c = mix(c, vec3(lum) * 0.6, dead * 0.6); }
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.1); vec3 F0c = vec3(0.04), emi = vec3(0.0); float rg = 0.6, mt = 0.0, cvv = 0.0, cc = 0.0, sheen = 0.0;
    float w1 = vn(L.xy * 9.0 + L.z * 5.0 + sd), w2 = vn(L.yz * 23.0 + L.x * 11.0 + sd);
    if (id == 261) {   // the lids: violet flesh, fine creases running along the lip, the lip wet and dark
      vec3 p = normalize(L); float th = acos(clamp(abs(p.z), 0.0, 1.0)), lip = smoothstep(0.62, 1.0, edge);
      a = vec3(0.47, 0.29, 0.56) * (0.85 + 0.25 * w1); rg = 0.5; cc = 0.25;
      float cr2 = smoothstep(0.55, 1.0, sin(th * 38.0 + vn(vec2(atan(p.y, p.x) * 3.0, th * 4.0) + sd) * 4.0)) * smoothstep(0.35, 1.2, th) * (1.0 - lip);
      cvv += cr2 * 0.16 * (1.0 - uLow); a = mix(a, vec3(0.62, 0.36, 0.6), smoothstep(0.3, 0.0, th) * 0.3);
      a = mix(a, vec3(0.27, 0.14, 0.34), lip * 0.85); rg = mix(rg, 0.2, lip); cc = mix(cc, 0.9, lip);
      emi += vec3(0.5, 0.12, 0.2) * pow(1.0 - ndv0, 2.0) * 0.25; }
    else if (id == 262) {   // a lash: dark velvet at the root, paler violet toward its tip, a fine sheen along it
      float u = clamp(ao, 0.0, 1.0); a = mix(vec3(0.07, 0.04, 0.12), vec3(0.42, 0.29, 0.56), smoothstep(0.2, 1.0, u)); rg = 0.55; sheen = 0.5;
      emi += vec3(0.75, 0.38, 1.0) * clamp(uGlow2, 0.0, 1.5) * smoothstep(0.55, 1.0, u) * 0.45; }
    else if (id == 265) {   // plum lacquer over dark metal: chains, beads, the lanterns' caps
      a = vec3(0.17, 0.07, 0.19) * (0.8 + 0.3 * w1); F0c = vec3(0.45, 0.28, 0.4); mt = 0.55; rg = 0.32 + 0.15 * w2; cc = 0.4;
      cvv += smoothstep(0.75, 1.0, edge) * 0.2; }
    else {   // 266 velvet: the wing roots, a lure's seed-pod (uKind 1: jade)
      a = vec3(0.11, 0.06, 0.18) * (0.8 + 0.4 * w2); rg = 0.85; sheen = 1.0; cvv += smoothstep(0.55, 0.8, w2) * 0.25 * (1.0 - uLow);
      if (uKind > 0.5) { a = mix(vec3(0.16, 0.36, 0.3), vec3(0.42, 0.7, 0.6), smoothstep(-0.2, 0.8, hm)) * (0.85 + 0.25 * w1); rg = 0.45; sheen = 0.3; cc = 0.35; } }
    float ndl = max(0.0, ndl0) * oSH, occ = oAO;
    vec3 ambC = mix(AMBD, AMBU, 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ) * uAmb;
    float pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl;
    vec3 Fr = F0c + (1.0 - F0c) * pow(1.0 - ndv0, 5.0) * (1.0 - rg * 0.7);
    vec3 col = a * (1.0 - mt) * (ndl * KEY + ambC) + F0c * mt * (ndl * KEY * 0.55 + ambC * 0.5) + (envC * (1.2 / (1.0 + rg * 2.5)) * occ + spec * KEY * 1.3) * Fr;
    if (cc > 0.0) col += cc * (pow(nh, 260.0) * 4.0 * ndl + 0.4 * pow(1.0 - ndv0, 4.0) * envC) * occ;
    col += sheen * pow(1.0 - ndv0, 2.2) * vec3(0.4, 0.3, 0.62) * (0.4 + 0.6 * ndl) * occ;
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.45 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.4);
    col += emi * (1.0 - dead);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.75, 0.72, 0.85) * 0.7, dead * 0.6); }
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</GB-AMBREL-MAT>*/
  /*<GB-CALYX-MAT ids 270..277 (v423 GB: 20x3-calyx-gl.js, Calyx Astrum the Starborn Vine)>*/
  else if (id >= 270 && id <= 277) {   // ---- 270 the woven vine (vA.y along it, vA.z round it: three strands plaited, starlight down the spine by uGlow, a tremble's sheen by uGlow2), 271 ivory thorns and fangs (vA.z root .. tip), 272 a blossom's cream petal (uGlow its light), 273 its gold heart, 274 the bud's plum petals (vA.y toward the rose lip), 275 the star core (uGlow), 276 jade leaves and tendrils, 277 a gold slit eye (uGlow). uFx dead (withered)
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, dead = clamp(uFx, 0.0, 1.0), ndl0 = dot(n, uLK), gl = clamp(uGlow, 0.0, 2.5);
    vec3 hq = normalize(uLK + uV); float nh = max(0.0, dot(n, hq));
    vec3 KEY = vec3(0.95, 0.93, 1.1), AMBU = vec3(0.34, 0.3, 0.52), AMBD = vec3(0.12, 0.18, 0.16), GLD = vec3(1.35, 0.95, 0.35);
    if (id == 275) { float k = pow(ndv0, 1.2), fl = 0.85 + 0.15 * sin(tt * 13.0 + vn(L.xy * 20.0) * 4.0); vec3 c = mix(vec3(1.2, 0.6, 0.12), vec3(1.6, 1.5, 1.2), k) * (0.35 + 0.9 * gl) * fl + vec3(1.0) * pow(k, 6.0) * gl * 0.6;
      c = mix(c, vec3(0.12, 0.1, 0.08), dead * 0.85); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 277) { vec3 p = normalize(L / vec3(0.19, 0.07, 0.12)); float sl = smoothstep(0.32, 0.18, abs(p.x)) * step(0.0, p.y * sign(L.y + 1e-4) + 0.2), seiz = clamp(uGlow2, 0.0, 1.0);
      vec3 c = mix(vec3(0.75, 0.48, 0.08), vec3(1.4, 1.05, 0.4), pow(ndv0, 1.5)) * (0.55 + 0.5 * gl); c = mix(c, vec3(0.03, 0.01, 0.04), sl * (1.0 - seiz * 0.5));
      c += vec3(1.0) * pow(nh, 120.0) * 1.5; c = mix(c, vec3(0.1, 0.08, 0.06), dead * 0.8); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); }
    vec3 a = vec3(0.3), emi = vec3(0.0); float rg = 0.55, cc = 0.0, cvv = 0.0, trans = 0.0;
    float w1 = vn(L.xy * 7.0 + L.z * 3.0 + sd), w2 = vn(L.yz * 19.0 + L.x * 9.0 + sd);
    if (id == 270) {   // three strands plaited round the tube: each a ridge winding along it, over and under; leaf-veins of jade light between; gold down the spine
      float u = edge * 34.0, v = ao, s = 0.0, ridge = 0.0;
      for (int k = 0; k < 3; k++) { float ph = fract(v * 3.0 + float(k) / 3.0 + sin(u * 0.5 + float(k) * 2.1) * 0.12 + u * 0.16 * (k == 1 ? -1.0 : 1.0)), d = abs(ph - 0.5); ridge = max(ridge, smoothstep(0.5, 0.08, d)); }
      float groove = 1.0 - ridge; a = mix(vec3(0.11, 0.33, 0.22), vec3(0.27, 0.55, 0.4), w1) * (0.6 + 0.5 * ridge); a = mix(a, vec3(0.03, 0.11, 0.08), groove * 0.8);
      cvv += groove * 0.55 * (1.0 - uLow); rg = 0.5 - 0.15 * ridge; cc = 0.2;
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 9.0), vn(L.zx * 9.0 + 3.0), vn(L.xy * 9.0 + 7.0)) - 0.5) * 0.35 * ridge);
      float sv1 = (v - 0.25) / 0.045, sv2 = (v - 0.25) / 0.12, spine = exp(-sv1 * sv1) + 0.4 * exp(-sv2 * sv2), run = 0.6 + 0.4 * sin(u * 0.7 - tt * 2.5);
      emi += GLD * spine * (0.22 + 0.7 * gl) * run;
      float dots = step(0.9, hs(floor(vec2(u * 2.0, v * 24.0)) + sd)) * pow(0.5 + 0.5 * sin(tt * 3.0 + u * 9.0 + v * 20.0), 8.0); emi += vec3(1.0, 0.96, 0.8) * dots * 0.7 * (1.0 - uLow);   // (starlight caught in the weave)
      emi += vec3(0.5, 1.0, 0.8) * clamp(uGlow2, 0.0, 1.0) * 0.15 * ridge * (0.5 + 0.5 * sin(tt * 30.0 + u * 3.0));
      a = mix(a, a * vec3(0.9, 0.8, 0.55), smoothstep(0.65, 0.95, v + 0.25 * w2) * 0.0); }
    else if (id == 271) { float u = clamp(ao, 0.0, 1.0); a = mix(vec3(0.82, 0.74, 0.56), vec3(0.98, 0.94, 0.84), u) * (0.85 + 0.2 * w2); rg = 0.32; cc = 0.5; a = mix(a, vec3(0.42, 0.3, 0.2), smoothstep(0.15, 0.0, u) * 0.5); }
    else if (id == 272 || id == 273) { float u = clamp(ao, 0.0, 1.0), e = clamp(edge, 0.0, 1.0);
      if (id == 272) { a = mix(vec3(1.0, 0.92, 0.7), vec3(0.95, 0.84, 0.6), u) * (0.9 + 0.15 * w1); a = mix(a, vec3(1.0, 0.98, 0.9), smoothstep(0.6, 1.0, e) * 0.4); trans = 0.6; rg = 0.6; emi += vec3(1.3, 1.05, 0.6) * gl * (0.25 + 0.55 * (1.0 - u)) * (0.85 + 0.15 * sin(tt * 2.4 + sd)); }
      else { a = vec3(0.95, 0.68, 0.18); rg = 0.3; cc = 0.6; emi += GLD * (0.35 + 0.8 * gl) * (0.85 + 0.15 * sin(tt * 4.0 + sd)); } }
    else if (id == 274) {   // the bud: plum petals, veined, a rose lip, a sheen; glowing within before a blow (uGlow)
      float lip = smoothstep(0.55, 1.0, edge), vein = smoothstep(0.04, 0.0, abs(fract(atan(L.z, L.y) * 2.2 + L.x * 0.6) - 0.5) - 0.42) * (1.0 - lip);
      a = mix(vec3(0.3, 0.16, 0.38), vec3(0.42, 0.25, 0.5), w1) * (0.85 + 0.25 * smoothstep(-0.3, 0.8, hm)); a = mix(a, vec3(0.85, 0.5, 0.7), lip * 0.75); a = mix(a, vec3(0.16, 0.07, 0.2), vein * 0.5);
      rg = 0.4; cc = 0.45; trans = 0.35; emi += vec3(1.1, 0.55, 0.3) * gl * 0.25 * (1.0 - ndv0) * (0.6 + 0.4 * sin(tt * 9.0)); }
    else {   // 276 jade leaves, sepals, tendrils
      float mid = smoothstep(0.08, 0.0, edge) * step(0.05, ao); a = mix(vec3(0.2, 0.45, 0.38), vec3(0.42, 0.72, 0.6), w1 * 0.6 + 0.4 * clamp(ao, 0.0, 1.0)); a = mix(a, vec3(0.6, 0.85, 0.72), mid * 0.6); rg = 0.45; cc = 0.3; trans = 0.5; }
    if (dead > 0.0) a = mix(a, vec3(dot(a, vec3(0.3, 0.5, 0.2))) * vec3(0.9, 0.82, 0.62), dead * 0.75);
    float ndl = max(0.0, ndl0) * oSH, wrap = max(0.0, (ndl0 + 0.4) / 1.4) * oSH, occ = oAO, back = max(0.0, -ndl0);
    vec3 ambC = mix(AMBD, AMBU, 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ) * uAmb;
    float pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl;
    vec3 rr = 2.0 * dot(n, uV) * n - uV; vec3 envC = mix(vec3(0.05, 0.06, 0.08), vec3(0.38, 0.34, 0.56), smoothstep(-0.35, 0.6, dot(rr, uUP)));
    vec3 col = a * (mix(ndl, wrap, 0.5) * KEY * 1.15 + ambC) + a * back * trans * 0.6 + (envC * 0.35 * occ + spec * KEY * 0.9) * (0.04 + 0.96 * pow(1.0 - ndv0, 5.0) * (1.0 - rg * 0.6) + 0.06);
    if (cc > 0.0) col += cc * (pow(nh, 220.0) * 3.0 * ndl + 0.35 * pow(1.0 - ndv0, 4.0) * envC) * occ;
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.4 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.4);
    col += emi * (1.0 - dead);
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</GB-CALYX-MAT>*/
  /*<SM-SEP-MAT ids 535..549 (v463 SM: 20s7-sep-brood-gl.js, Rift 04's brood, its creatures and its two mini bosses)>*/
  else if (id >= 535 && id <= 549) {   // ---- (v463 SM) the Sepulchre's brood (baked into sprite frames once; the minis posed live). Its passes carry the land's key light colour in uAmb and its rim in uRim (the Clockless Halls' gold candle and silver rim, the Hall in Two Ages' white sun and gold, the Borrowed Stairs' lavender and violet). 535 silver (engraved bands round its own z, tarnish in the hollows; .1 brushed), 536 hour glass (see-through: tinted, a strong fresnel, a slow drift of silver seconds inside by uTime), 537 old gold (hammered, an engraved band; .1 polished bright; .2 cracked: dark cracks across a ring, its local x-z the ring's plane), 538 tomb stone (blue-black, silver veins, chipped bright edges; .1 grey mason stone; .2 dark hood stone; .3 violet stair stone), 539 obsidian hide (glassy black facets, violet seams at the bevels by uGlow; .2 three violet slashes down the flank by its own x), 540 light (emissive only: uKind 0 violet, 1 gold, 2 ice, 3 white; uGlow its strength), 541 an eye (its local +x the gaze: sclera, an iris coloured by uKind (0 violet, 1 ice blue, 2 gold, 3 ember), a pupil narrowed to a slit by uSpill), 542 amber crystal (light through it), 543 bone and pale marble (.1 a horn: ridged rings along vA.z), 544 earth velvet (a mole's coat; .1 old wood), 545 bare pink skin, 546 pale ice (vA.z 1 - the place along a shard: frosted root, clear luminous tip, bright facet edges), 547 dark iron (riveted, a little rust), 548 an enamel clock face (its local +x the face's normal: twelve gold marks round it, a gold rim), 549 a dark void (a mouth's slit, a socket). uGlow2 a white flash, uWear the part's seed, uFx dead (ashen)
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), fa = 1.0, dead = clamp(uFx, 0.0, 1.0);
    vec3 VI = vec3(0.7, 0.42, 1.35), GO = vec3(1.35, 0.98, 0.45), IC = vec3(0.55, 0.92, 1.3);
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 23.0 + L.y * 11.0 + sd);
    vec3 hq0 = normalize(uLK + uV);
    if (id == 540) { vec3 ec = uKind < 0.5 ? VI : uKind < 1.5 ? GO : uKind < 2.5 ? IC : vec3(1.3, 1.25, 1.2); float fl = 0.85 + 0.3 * vn(L.xy * 9.0 + L.z * 5.0 + vec2(tt * 1.7, -tt));
      vec3 c = mix(ec * 0.8, vec3(1.6, 1.55, 1.5), pow(ndv0, 2.0) * 0.6) * (0.45 + 0.75 * gl) * fl;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.1), emi = vec3(0.0), thru = vec3(0.0), F0m = vec3(0.04); float rg = 0.6, cvv = 0.0, cc = 0.0, occ = clamp(ao, 0.0, 1.0) * 0.4 + 0.6, met = 0.0;
    if (id == 536 || id == 546) occ = 1.0;
    if (id == 535) { met = 1.0; float eg = clamp(edge, 0.0, 1.0), band = smoothstep(0.08, 0.0, abs(fract(L.z * 5.0 + 0.25) - 0.5) - 0.38), fil = smoothstep(0.06, 0.0, abs(vn(vec2(atan(L.y, L.x) * 3.0, L.z * 9.0) + sd) - 0.5));
      F0m = vec3(0.8, 0.83, 0.9) * (0.86 + 0.16 * w2); rg = (sk == 1 ? 0.3 : 0.17) + 0.14 * w3; F0m *= 1.0 - 0.35 * (band * 0.6 + fil * 0.5); cvv += band * 0.35 + fil * 0.25;
      F0m = mix(F0m, vec3(0.35, 0.33, 0.36), (1.0 - occ) * 0.8 + 0.2 * smoothstep(0.7, 0.9, w1)); F0m += vec3(0.15) * eg; }
    else if (id == 536) { float frs = pow(1.0 - ndv0, 3.0); a = vec3(0.7, 0.78, 0.9); rg = 0.05; cc = 1.0;
      vec2 sp = vec2(atan(L.y, L.x) * 2.0 + tt * 0.4, L.z * 6.0 - tt * 0.9); float mote = smoothstep(0.9, 1.0, vn(sp * 3.0 + sd)) * 0.9;
      emi += vec3(0.9, 0.95, 1.1) * mote * 0.6 + GO * gl * 0.15; thru = vec3(0.55, 0.62, 0.8) * 0.1; fa = clamp(0.22 + 0.7 * frs + mote * 0.4, 0.0, 1.0); }
    else if (id == 537) { met = 1.0; float hmr = vn(L.xy * 14.0 + L.z * 7.0 + sd), eg = clamp(edge, 0.0, 1.0);
      F0m = vec3(1.0, 0.76, 0.36) * (0.82 + 0.2 * w2 + 0.1 * hmr); rg = (sk == 1 ? 0.12 : 0.24) + 0.16 * w1;
      if (uLow < 0.5 && sk != 1) n = normalize(n + (vec3(vn(L.yz * 16.0 + sd), vn(L.zx * 16.0 + 3.0), vn(L.xy * 16.0 + 7.0)) - 0.5) * 0.18);
      float eng = smoothstep(0.05, 0.0, abs(fract(atan(L.z, L.x) * 1.91 + 0.5 * w1) - 0.5) - 0.42) * step(0.5, float(sk == 0 ? 1 : 0)); F0m *= 1.0 - 0.4 * eng; cvv += eng * 0.3;
      if (sk == 2) { float ang = atan(L.z, L.x), crk = smoothstep(0.05, 0.0, abs(vn(vec2(ang * 3.0, length(L.xz) * 9.0) + sd) - 0.5)) * step(0.55, vn(vec2(ang * 1.2 + 4.0, 1.0))); F0m *= 1.0 - 0.85 * crk; cvv += crk * 0.8; emi += VI * crk * gl * 0.6; }
      F0m = mix(F0m, vec3(0.3, 0.2, 0.1), (1.0 - occ) * 0.9); F0m += vec3(0.25, 0.2, 0.1) * eg * 0.6; }
    else if (id == 538) { float eg = clamp(edge, 0.0, 1.0), vein = smoothstep(0.04, 0.0, abs(vn(L.xy * 2.3 + L.z * 1.7 + sd) - 0.5)) * (0.5 + 0.5 * w2);
      vec3 base = sk == 1 ? vec3(0.46, 0.48, 0.54) : sk == 2 ? vec3(0.17, 0.18, 0.24) : sk == 3 ? vec3(0.2, 0.15, 0.32) : sk == 4 ? vec3(0.24, 0.3, 0.42) : vec3(0.11, 0.13, 0.19);   // (.4 polished blue slate: Tock)
      a = base * (0.75 + 0.4 * w1) * (0.9 + 0.2 * w3); a = mix(a, sk == 3 ? vec3(0.62, 0.5, 0.95) : vec3(0.66, 0.7, 0.78), vein * (sk == 1 ? 0.25 : 0.55)); a += vec3(0.18, 0.19, 0.22) * eg * (0.4 + 0.6 * w3);
      rg = sk == 1 ? 0.62 : 0.34 + 0.15 * w2; cc = sk == 1 ? 0.05 : 0.45; cvv += smoothstep(0.78, 0.92, w3) * 0.35;
      if (sk == 3) emi += VI * vein * (0.15 + 0.6 * gl);
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 11.0 + sd), vn(L.zx * 11.0 + 3.0), vn(L.xy * 11.0 + 7.0)) - 0.5) * 0.14); }
    else if (id == 539) { float eg = clamp(edge, 0.0, 1.0); a = vec3(0.034, 0.03, 0.05) * (0.8 + 0.4 * w1); rg = 0.1 + 0.12 * w2; cc = 0.95;
      float seam = smoothstep(0.45, 0.7, eg) * (1.0 - smoothstep(0.86, 0.97, eg)), pul = 0.75 + 0.25 * sin(tt * 4.0 + sd);   // (a line along each bevel: a flat side (edge 1) stays black glass)
      emi += VI * seam * (0.12 + 0.75 * gl) * pul; a += vec3(0.08, 0.06, 0.14) * seam;
      if (sk == 2) { float sl = exp(-pow((fract(L.x * 2.6 + L.z * 0.6 + 0.15) - 0.5) / 0.06, 2.0)) * step(-0.9, L.x) * step(L.x, 0.5) * smoothstep(0.0, 0.25, L.z); emi += VI * sl * (0.35 + 0.9 * gl) * pul; a = mix(a, vec3(0.3, 0.2, 0.5), sl * 0.4); }
      cvv += smoothstep(0.82, 0.95, w3) * 0.2; }
    else if (id == 541) { vec3 p = normalize(L); float fr0 = smoothstep(0.0, 0.25, p.x), ry = p.y, rz = p.z, rr = length(vec2(ry, rz)) / 0.62, sl = clamp(uSpill, 0.0, 1.0);
      float iris = (1.0 - smoothstep(0.92, 1.0, rr)) * fr0, pup = (1.0 - smoothstep(0.85, 1.0, length(vec2(ry / mix(0.42, 0.1, sl), rz / 0.44)) / 1.0)) * fr0;
      vec3 irc = uKind < 0.5 ? vec3(0.55, 0.3, 1.0) : uKind < 1.5 ? vec3(0.25, 0.62, 0.95) : uKind < 2.5 ? vec3(1.0, 0.72, 0.2) : vec3(1.0, 0.4, 0.15);
      float ring = smoothstep(0.2, 0.0, abs(rr - 0.55)) * 0.4 + vn(vec2(atan(rz, ry) * 5.0, rr * 4.0) + sd) * 0.3;
      a = mix(vec3(0.9, 0.9, 0.95), irc * (0.7 + ring), iris); a = mix(a, vec3(0.02, 0.015, 0.03), pup); rg = 0.08; cc = 1.0;
      emi += irc * iris * (1.0 - pup) * (0.35 + 0.8 * gl); a *= 0.75 + 0.25 * smoothstep(-0.6, 0.3, p.z); }
    else if (id == 542) { a = vec3(0.95, 0.6, 0.18) * (0.8 + 0.3 * w1); rg = 0.12; cc = 0.9; thru = vec3(1.2, 0.62, 0.15) * 0.5; emi += vec3(1.1, 0.55, 0.12) * (0.18 + 0.7 * gl) * (0.6 + 0.4 * clamp(edge, 0.0, 1.0)); }
    else if (id == 543) { float gr = abs(fract(L.z * 6.0 + w1 * 1.5) - 0.5); a = vec3(0.84, 0.8, 0.72) * (0.84 + 0.2 * w1) * (1.0 - 0.15 * smoothstep(0.1, 0.0, gr)); rg = 0.5; cc = 0.2;
      if (sk == 1) { float rib = smoothstep(0.3, 0.5, abs(fract(clamp(ao, 0.0, 1.0) * 14.0) - 0.5)); a *= 0.72 + 0.32 * rib; cvv += (1.0 - rib) * 0.3; a = mix(a, vec3(0.55, 0.45, 0.32), 0.25 * clamp(ao, 0.0, 1.0)); } }
    else if (id == 544) { if (sk == 1) { float gr2 = sin(L.z * 40.0 + w1 * 6.0); a = vec3(0.36, 0.22, 0.12) * (0.8 + 0.12 * gr2 + 0.2 * w2); rg = 0.7; }
      else { a = vec3(0.32, 0.25, 0.19) * (0.8 + 0.35 * w2) * (0.9 + 0.2 * w3); rg = 0.9; emi += vec3(0.55, 0.45, 0.36) * pow(1.0 - ndv0, 2.2) * 0.3 * (0.5 + 0.5 * max(0.0, dot(n, uLK))); } }
    else if (id == 545) { a = vec3(0.86, 0.58, 0.56) * (0.88 + 0.2 * w1); rg = 0.45; cc = 0.25; thru = vec3(0.9, 0.35, 0.3) * 0.25; }
    else if (id == 546) { float tp = clamp(1.0 - ao, 0.0, 1.0), eg = smoothstep(0.75, 1.0, edge), frs = pow(1.0 - ndv0, 3.0);
      a = mix(vec3(0.62, 0.82, 0.95), vec3(0.93, 0.98, 1.0), tp) * (0.85 + 0.2 * w1); rg = 0.08; cc = 1.0; thru = mix(vec3(0.15, 0.4, 0.7), vec3(0.6, 0.9, 1.1), tp) * 0.45;
      emi += vec3(0.75, 0.95, 1.15) * eg * 0.4 + IC * frs * 0.25 + IC * gl * 0.25 * tp; a = mix(a, vec3(1.0), smoothstep(0.65, 0.9, hm + 0.4 * w3) * 0.35); }
    else if (id == 547) { met = 1.0; F0m = vec3(0.3, 0.31, 0.36) * (0.8 + 0.3 * w2); rg = 0.42 + 0.2 * w3; float rust = smoothstep(0.62, 0.85, w1) * (1.0 - occ * 0.5); F0m = mix(F0m, vec3(0.28, 0.16, 0.1), rust * 0.6); rg += rust * 0.3; F0m += vec3(0.18) * clamp(edge, 0.0, 1.0); }
    else if (id == 548) { vec2 q = L.yz; float rr = length(q), ang = atan(q.y, q.x), tk = exp(-pow((fract(ang / 6.2832 * 12.0 + 0.5) - 0.5) / 0.06, 2.0)) * smoothstep(0.55, 0.68, rr / max(0.001, ao * 0.0 + 1.0) * 1.0);
      float rimG = smoothstep(0.86, 0.92, rr); a = vec3(0.9, 0.86, 0.76) * (0.9 + 0.12 * w1); a = mix(a, vec3(0.75, 0.55, 0.25), tk * 0.85); rg = 0.25; cc = 0.85;
      if (rimG > 0.0) { met = rimG; F0m = vec3(1.0, 0.76, 0.36); rg = 0.22; } emi += GO * tk * gl * 0.5; }
    else { a = vec3(0.01, 0.006, 0.016); rg = 0.3; cc = 0.4; emi += VI * 0.05 * (0.4 + gl); }
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0), wrap = max(0.0, (ndl0 + 0.4) / 1.4);
    vec3 key = uAmb, ambC = mix(uAmb * 0.16 + vec3(0.04, 0.04, 0.07), uRim * 0.18 + uAmb * 0.12, 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    float nh = max(0.0, dot(n, hq0)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr2 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr2, uUP);
    vec3 envC = ru > 0.0 ? mix(uAmb * 0.55, uRim * 0.35 + vec3(0.05), smoothstep(0.0, 0.6, ru)) : mix(uAmb * 0.45, vec3(0.06, 0.05, 0.08), smoothstep(0.0, -0.4, ru));
    envC += uAmb * 1.1 * smoothstep(0.86, 0.97, dot(rr2, uLS)) / (1.0 + rg * 5.0);
    vec3 col;
    if (met > 0.5) { vec3 Fr = F0m + (1.0 - F0m) * frs; col = Fr * ((envC + vec3(0.16)) * 1.2 * occ + spec * key * 1.3) + F0m * 0.3 * (wrap * key + ambC); }
    else { col = a * (mix(ndl, wrap, 0.45) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (0.04 + 0.96 * frs * (1.0 - rg * 0.6));
      if (cc > 0.0) col += cc * (pow(nh, 200.0) * 3.0 * ndl + 0.3 * frs * envC) * occ;
      col += thru * (0.6 + 0.4 * max(0.0, -ndl0)); }
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.5 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * 0.7, dead * 0.75); }
    col += emi * (1.0 - dead * 0.9) + vec3(1.0, 0.97, 0.92) * clamp(uGlow2, 0.0, 1.0) * (0.3 + 0.5 * pow(1.0 - ndv0, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha * fa, uAlpha * fa); return; }
  /*</SM-SEP-MAT>*/
  /*<YM-YUG-MAT ids 830..849 (v472 YM: 20u6f-yug-brood-gl.js, Rift 06's brood baked into sprite frames once). Its passes carry the land's key light in uAmb and its rim in uRim (the Torn Hull's violet night, the Coolant Vaults' teal, the Engine Heart's rose and amber). Every pattern from the surface's own coordinates. 830 gunmetal hull plate (panel seams and rivets laid on the face the normal points along, bright worn bevels, scratches, a clear coat; .1 a dark plate, .2 a light plate, .3 near-black joints, .4 a ribbed shell: grooves across x; 839 a round light plate: its panels radial; sub-ids stay under .5: the id is rounded), 831 light (emissive only: uKind 0 violet, 1 teal, 2 amber, 3 white, 4 a hot red-orange; uGlow its strength), 832 a glass window (dark glass, current swirling and forking inside by uGlow in uKind's colour, a sheen), 833 fungal flesh (rose, lumpy, light through it; .1 the brain lobe: ridged, glowing by uGlow in uKind's colour; .2 a claw's glossy shell), 834 a wing membrane (rose, veins from its root, light through it), 835 leathery egg hide (plated bands, wet; its crown's four seams glowing violet, parted and amber by uSpill), 836 black chrome (glossy biomech; .1 bright steel: a blade), 837 hazard stripes (amber and black), 838 matte rubber and cable (the dark legs); uGlow2 a white flash, uFx a death's fade, uWear the part's seed>*/
  else if (id >= 830 && id <= 849) {   // ---- (v472 YM) the Yuggoth Engine's brood
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0);
    vec3 EC = uKind < 0.5 ? vec3(1.05, 0.42, 1.6) : uKind < 1.5 ? vec3(0.32, 1.35, 1.15) : uKind < 2.5 ? vec3(1.55, 0.92, 0.28) : uKind < 3.5 ? vec3(1.4, 1.36, 1.5) : vec3(1.65, 0.5, 0.3);
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 23.0 + L.y * 11.0 + sd);
    vec3 hq0 = normalize(uLK + uV);
    if (id == 831) { float fl = 0.88 + 0.24 * vn(L.xy * 9.0 + L.z * 5.0 + vec2(tt * 1.3, -tt));
      vec3 c = mix(EC * 0.85, vec3(1.7, 1.65, 1.75), pow(ndv0, 2.2) * 0.6) * (0.45 + 0.8 * gl) * fl;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.1), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.5, cvv = 0.0, cc = 0.0, mt = 0.0, occ = clamp(ao, 0.0, 1.0) * 0.4 + 0.6, eg = clamp(edge, 0.0, 1.0);
    if (id == 830 || id == 839) { bool rnd = id == 839; vec3 base = sk == 1 ? vec3(0.24, 0.26, 0.33) : sk == 2 || rnd ? vec3(0.46, 0.5, 0.6) : sk == 3 ? vec3(0.08, 0.085, 0.11) : vec3(0.33, 0.36, 0.45);
      vec3 an = abs(NL); vec2 q = (rnd ? vec2(atan(L.y, L.x) * 1.2732, length(L.xy) * 2.2) : an.z > max(an.x, an.y) ? L.xy : an.x > an.y ? L.yz : L.xz) * (rnd ? 1.0 : 3.0) + sd;
      vec2 g = fract(q), e2 = min(g, 1.0 - g); float sm = min(e2.x, e2.y), seam = 1.0 - smoothstep(0.012, 0.035, sm);
      vec2 rq = fract(q * 4.0) - 0.5; float riv = (1.0 - smoothstep(0.1, 0.17, length(rq))) * (1.0 - smoothstep(0.07, 0.11, sm)) * smoothstep(0.03, 0.05, sm);
      a = base * (0.84 + 0.26 * w1); a *= 1.0 - seam * 0.55; a = mix(a, vec3(0.62, 0.64, 0.72), eg * 0.4 + smoothstep(0.9, 0.97, w3) * 0.3); a += vec3(0.22, 0.23, 0.27) * riv;
      cvv += seam * 0.35; mt = sk == 3 ? 0.6 : 0.3; rg = 0.3 + 0.18 * w2 - riv * 0.12; cc = 0.55;
      if (sk == 4) { float rb = smoothstep(0.3, 0.47, abs(fract(L.x * 3.4 + 0.5) - 0.5)); cvv += rb * 0.5; a *= 1.0 - rb * 0.3; }
      emi += EC * gl * 0.04; }
    else if (id == 832) { vec3 p = L * 3.0; float sw = vn(vec2(p.x * 2.0 + tt * 1.4 + p.z, p.y * 2.0 - tt + sd)), arc = 1.0 - smoothstep(0.0, 0.05, abs(vn(vec2(p.x * 3.0 + p.y * 2.0, p.z * 3.0 + tt * 3.0) + sd) - 0.5)), frs2 = pow(1.0 - ndv0, 3.0);
      a = vec3(0.02, 0.012, 0.05); rg = 0.05; cc = 1.0; emi += EC * (0.15 + 0.85 * gl) * (0.35 + 0.65 * sw) * 0.65 + vec3(1.2, 1.12, 1.4) * arc * gl * 0.6 + vec3(0.5, 0.45, 0.65) * frs2 * 0.25; thru = EC * gl * 0.08; }
    else if (id == 833) { if (sk == 2) { a = vec3(0.74, 0.3, 0.52) * (0.85 + 0.2 * w1); a = mix(a, vec3(0.98, 0.78, 0.88), eg * 0.3); rg = 0.2; cc = 0.85; thru = vec3(0.4, 0.1, 0.25) * 0.3; }
      else if (sk == 1) { float rid = smoothstep(0.25, 0.5, abs(fract(L.x * 4.2 + 0.6 * sin(L.y * 9.0 + L.z * 6.0) + w1 * 0.5) - 0.5)); a = mix(vec3(0.96, 0.74, 0.86), vec3(0.6, 0.28, 0.48), rid * 0.6) * (0.9 + 0.15 * w2); cvv += rid * 0.25; rg = 0.34; cc = 0.5; thru = EC * 0.22;
        emi += EC * gl * (0.22 + 0.5 * (1.0 - rid)) * (0.85 + 0.15 * sin(tt * 2.0 + L.x * 5.0)); }
      else { float lump = vn(L.xy * 5.0 + L.z * 3.0 + sd); a = mix(vec3(0.8, 0.4, 0.64), vec3(0.96, 0.62, 0.8), lump) * (0.85 + 0.2 * w3); a = mix(a, vec3(0.48, 0.18, 0.38), smoothstep(0.65, 0.85, w2) * 0.45); rg = 0.42; cc = 0.4; thru = vec3(0.55, 0.15, 0.35) * 0.35; cvv += smoothstep(0.7, 0.9, w2) * 0.15; } }
    else if (id == 834) { vec2 q = L.xz; float ang = atan(q.y, q.x), vein = 1.0 - smoothstep(0.0, 0.07, abs(fract(ang * 1.6 + length(q) * 0.4) - 0.5) - 0.42), frs2 = pow(1.0 - ndv0, 2.5);
      a = mix(vec3(0.6, 0.3, 0.54), vec3(0.86, 0.56, 0.78), 0.4 + 0.3 * w1); a = mix(a, vec3(1.0, 0.82, 0.93), vein * 0.5); rg = 0.3; cc = 0.4; thru = vec3(0.7, 0.3, 0.55) * 0.5; emi += vec3(0.9, 0.5, 0.8) * frs2 * 0.15; occ = 1.0; }
    else if (id == 835) { float bands = smoothstep(0.3, 0.48, abs(fract(L.z * 2.6 + 0.15 * sin(atan(L.y, L.x) * 3.0)) - 0.5)), an3 = atan(L.y, L.x) + 0.4, sa = abs(fract(an3 * 0.63662) - 0.5) * 1.5708 * length(L.xy), crown = smoothstep(1.1, 1.7, L.z), op = clamp(uSpill, 0.0, 1.0);
      float dd = sa / (0.025 + 0.06 * op), seam = exp(-dd * dd) * crown; vec3 sc = mix(vec3(1.05, 0.42, 1.6), vec3(1.55, 0.92, 0.28), op);
      a = mix(vec3(0.2, 0.16, 0.24), vec3(0.44, 0.37, 0.48), w1 * 0.6 + 0.2) * (1.0 - bands * 0.35); cvv += bands * 0.3; rg = 0.26 + 0.15 * w2; cc = 0.9; a = mix(a, vec3(0.05, 0.02, 0.06), seam * 0.5);
      emi += sc * seam * (0.35 + 0.35 * gl + 0.9 * op) + sc * crown * op * 0.15; }
    else if (id == 836) { if (sk == 1) { a = vec3(0.8, 0.84, 0.92); mt = 0.2; rg = 0.14 + 0.06 * w2; cc = 0.3; a = mix(a, vec3(0.95), eg * 0.4); } else { a = vec3(0.1, 0.11, 0.14) * (0.8 + 0.3 * w1); mt = 0.9; rg = 0.12 + 0.08 * w2; cc = 1.0; } }
    else if (id == 837) { float s = step(0.5, fract((L.x + L.y * 0.6 + L.z) * 3.2)); a = mix(vec3(0.06, 0.06, 0.07), vec3(0.95, 0.62, 0.15), s) * (0.88 + 0.15 * w1); a = mix(a, a * 0.6, smoothstep(0.85, 0.95, w3)); rg = 0.5; cc = 0.4; }
    else { a = vec3(0.07, 0.075, 0.095) * (0.85 + 0.25 * w2); rg = 0.55; cc = 0.15; mt = 0.2; a = mix(a, vec3(0.3, 0.32, 0.38), eg * 0.25); }
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0), wrap = max(0.0, (ndl0 + 0.4) / 1.4);
    vec3 key = uAmb, ambC = mix(uAmb * 0.16 + vec3(0.05, 0.04, 0.08), uRim * 0.2 + uAmb * 0.18 + vec3(0.05, 0.04, 0.08), 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    float nh = max(0.0, dot(n, hq0)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr2 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr2, uUP);
    vec3 envC = ru > 0.0 ? mix(uAmb * 0.45, uRim * 0.5 + vec3(0.08, 0.06, 0.12), smoothstep(0.0, 0.6, ru)) : mix(uAmb * 0.4, vec3(0.06, 0.05, 0.08), smoothstep(0.0, -0.4, ru));
    envC += uAmb * 1.2 * smoothstep(0.86, 0.97, dot(rr2, uLS)) / (1.0 + rg * 5.0);
    vec3 Fr = mix(mix(vec3(0.04), a, mt), vec3(1.0), frs * (1.0 - rg * 0.6));
    vec3 col = a * (1.0 - mt * 0.82) * (mix(ndl, wrap, 0.5) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (Fr * (0.35 + 0.65 * mt) + 0.65 * (1.0 - mt) * Fr);
    if (cc > 0.0) col += cc * (pow(nh, 200.0) * 3.0 * ndl + 0.3 * frs * envC) * occ;
    col += thru * (0.6 + 0.4 * max(0.0, -ndl0));
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.55 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.4);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * 0.7, dead * 0.75); }
    col += emi * (1.0 - dead * 0.9) + vec3(1.0, 0.98, 0.95) * clamp(uGlow2, 0.0, 1.0) * (0.3 + 0.5 * pow(1.0 - ndv0, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</YM-YUG-MAT>*/
  /*<LM-LIB-MAT ids 910..929 (v474 LM: 20zb5-lib-brood-gl.js, Rift 07's brood baked into sprite frames once). Its passes carry the land's key light in uAmb and its rim in uRim (the Catalogue's candle gold and ink violet, the Silver Bindery's cool silver, the Ascent's white sun and gold). Every pattern from the surface's own coordinates (L, or a strip's own u / v in the edge / occlusion attributes). 910 paper (warm parchment fibres and foxing, light through it; .1 aged parchment, .2 a page block: the leaves' fine lines across L.x, .3 an inked sheet (edge = u along, occlusion = v across: rows of script), .4 a margin worm's strip (edge = u along, occlusion = v across: a burgundy spine down its middle, script either side)), 911 light (emissive only: uKind 0 gold, 1 ink violet, 2 holy white-gold, 3 white, 4 fire amber; uGlow its strength), 912 book leather (burgundy grain, polished, worn lighter at the edges; .1 a dark spine), 913 gilt (polished gold, worn bright edges; .1 pale holy gold, .2 antique gold), 914 ink (glossy black-violet, a violet sheen and slow swirls inside, wet; .1 white enamel: an eye; .2 a black glossy pupil), 915 wood by uKind's theme (0 polished walnut with grain, 1 white lacquer, 2 ivory; .1 the back panel, darker), 916 a row of book spines by uKind's theme (sub-ids .0-.4 its colour, spine divisions along L.y), 917 platinum (polished pale metal; .1 darker), 918 a feather (edge = u along the shaft, occlusion = v across: barbs, the shaft, translucent; .1 silvered), 919 cloth and porcelain (.0 a white robe with soft folds; .1 a pale gold porcelain mask), 920 an eye (a sphere looking along +x: white, iris by uKind (0 sky blue, 1 hot amber, 2 gold, 3 a small ink pupil only), pupil, glint; uGlow lights the iris); uGlow2 a white flash, uFx a death's fade, uWear the part's seed. Per-id branches are separate ifs (SwiftShader mis-shades deep else-if chains)>*/
  else if (id >= 910 && id <= 929) {   // ---- (v474 LM) the Library's brood
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0);
    vec3 EC = uKind < 0.5 ? vec3(1.6, 1.12, 0.42) : uKind < 1.5 ? vec3(0.95, 0.5, 1.65) : uKind < 2.5 ? vec3(1.7, 1.5, 0.95) : uKind < 3.5 ? vec3(1.5, 1.48, 1.42) : vec3(1.75, 0.78, 0.3);
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 23.0 + L.y * 11.0 + sd);
    vec3 hq0 = normalize(uLK + uV);
    if (id == 911) { float fl = 0.9 + 0.2 * vn(L.xy * 9.0 + L.z * 5.0 + vec2(tt * 1.3, -tt));
      vec3 c = mix(EC * 0.85, vec3(1.75, 1.7, 1.6), pow(ndv0, 2.2) * 0.55) * (0.45 + 0.8 * gl) * fl;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.5, cvv = 0.0, cc = 0.0, mt = 0.0, occ = clamp(ao, 0.0, 1.0) * 0.4 + 0.6, eg = clamp(edge, 0.0, 1.0);
    if (id == 910) { vec3 p0 = sk == 1 ? vec3(0.8, 0.67, 0.47) : vec3(0.93, 0.85, 0.69), p1 = sk == 1 ? vec3(0.9, 0.79, 0.6) : vec3(0.99, 0.95, 0.85);
      float fib = vn(vec2(L.x * 40.0 + L.z * 7.0, L.y * 6.0) + sd), fox = smoothstep(0.74, 0.9, vn(L.xy * 5.0 + L.z * 4.0 + sd * 1.3));
      a = mix(p0, p1, w1 * 0.7 + 0.15) * (0.94 + 0.1 * fib); a = mix(a, vec3(0.62, 0.45, 0.26), fox * 0.35); rg = 0.78; thru = vec3(0.42, 0.34, 0.2) * 0.45;
      if (sk == 2) { float lv = smoothstep(0.25, 0.5, abs(fract(L.x * 62.0 + w2 * 0.6) - 0.5)); a = mix(vec3(0.97, 0.93, 0.82), vec3(0.7, 0.6, 0.45), lv * 0.45) * (0.95 + 0.08 * w3); cvv += lv * 0.12; thru = vec3(0.0); }
      if (sk == 3 || sk == 4) { float u = edge, v = clamp(ao, 0.0, 1.0); occ = 1.0; eg = 0.0;
        float rows = sk == 3 ? 7.0 : 2.0, rv = sk == 3 ? v * rows : abs(v - 0.5) * 2.0 * rows, rf = fract(rv), ri = floor(rv);
        float word = step(0.42, vn(vec2(u * (sk == 3 ? 34.0 : 70.0) + ri * 13.0, ri + sd))) * step(0.06, u) * step(u, 0.95), line = smoothstep(0.32, 0.42, rf) * (1.0 - smoothstep(0.55, 0.66, rf));
        if (sk == 4) line *= step(0.32, abs(v - 0.5) * 2.0) * (1.0 - step(0.9, abs(v - 0.5) * 2.0));
        a = mix(a, vec3(0.22, 0.16, 0.24), word * line * 0.62);
        if (sk == 4) { float sp = 1.0 - smoothstep(0.1, 0.14, abs(v - 0.5)); a = mix(a, vec3(0.42, 0.13, 0.26) * (0.85 + 0.2 * w2), sp); rg = mix(rg, 0.42, sp); cc += sp * 0.4; float rim = smoothstep(0.42, 0.5, abs(v - 0.5)); a *= 1.0 - rim * 0.18; } } }
    if (id == 912) { vec3 b0 = sk == 1 ? vec3(0.2, 0.07, 0.11) : vec3(0.42, 0.12, 0.22);
      a = b0 * (0.84 + 0.24 * w1) * (0.9 + 0.12 * smoothstep(0.4, 0.7, w3)); a = mix(a, b0 * 1.7 + vec3(0.06, 0.03, 0.02), eg * 0.45); rg = 0.4 - 0.12 * w2; cc = 0.45; cvv += smoothstep(0.75, 0.95, w3) * 0.12; }
    if (id == 913) { a = (sk == 1 ? vec3(1.0, 0.86, 0.56) : sk == 2 ? vec3(0.72, 0.5, 0.22) : vec3(1.0, 0.75, 0.32)) * (0.84 + 0.22 * w1); mt = 1.0; rg = 0.2 + 0.12 * w2 - eg * 0.08; a = mix(a, vec3(1.0, 0.93, 0.7), eg * 0.35); cvv += smoothstep(0.8, 0.95, w3) * 0.2; emi += EC * gl * 0.06; }
    if (id == 914) { if (sk == 1) { a = vec3(0.93, 0.92, 0.96); rg = 0.1; cc = 1.0; thru = vec3(0.2, 0.18, 0.24) * 0.3; }
      else if (sk == 2) { a = vec3(0.02, 0.015, 0.03); rg = 0.06; cc = 1.0; }
      else { float sw = vn(vec2(L.x * 3.0 + L.z * 2.0 + tt * 0.35, L.y * 3.0 - tt * 0.25) + sd), frs2 = pow(1.0 - ndv0, 2.2);
        a = mix(vec3(0.045, 0.032, 0.075), vec3(0.15, 0.085, 0.25), smoothstep(0.55, 0.85, sw)) * (0.85 + 0.3 * w1); rg = 0.07 + 0.06 * w2; cc = 1.1;
        emi += vec3(0.32, 0.16, 0.55) * frs2 * 0.55 + EC * gl * 0.05; } }
    if (id == 915) { float th = uKind;
      vec3 w0 = th < 0.5 ? vec3(0.34, 0.2, 0.15) : th < 1.5 ? vec3(0.88, 0.9, 0.95) : vec3(0.96, 0.93, 0.84);
      if (sk == 1) w0 = th < 0.5 ? vec3(0.13, 0.075, 0.075) : th < 1.5 ? vec3(0.33, 0.36, 0.46) : vec3(0.84, 0.78, 0.63);
      float grain = smoothstep(0.35, 0.65, vn(vec2(L.x * 2.0 + L.y * 9.0 + w1 * 1.5, L.z * 0.7) + sd)), ring = abs(fract(L.y * 6.0 + L.x * 3.0 + w1 * 1.3) - 0.5);
      a = w0 * (th < 0.5 ? 0.82 + 0.3 * grain - smoothstep(0.42, 0.5, ring) * 0.15 : 0.95 + 0.06 * grain); a = mix(a, th < 0.5 ? vec3(0.55, 0.36, 0.26) : vec3(1.0), eg * 0.3);
      rg = th < 0.5 ? 0.38 - 0.1 * grain : 0.2; cc = th < 0.5 ? 0.45 : 0.9; }
    if (id == 916) { float th = uKind, s0 = floor(L.y * 7.0 + sd), hb = hs(vec2(s0, sd)), dv = smoothstep(0.42, 0.5, abs(fract(L.y * 7.0 + sd) - 0.5));
      vec3 c0 = th < 0.5 ? vec3(0.42, 0.13, 0.24) : th < 1.5 ? vec3(0.24, 0.29, 0.44) : vec3(0.97, 0.96, 0.92), c1 = th < 0.5 ? vec3(0.18, 0.23, 0.36) : th < 1.5 ? vec3(0.92, 0.93, 0.96) : vec3(0.95, 0.86, 0.6);
      vec3 c2 = th < 0.5 ? vec3(0.24, 0.35, 0.27) : th < 1.5 ? vec3(0.56, 0.62, 0.76) : vec3(0.8, 0.86, 1.0), c3 = th < 0.5 ? vec3(0.48, 0.35, 0.16) : th < 1.5 ? vec3(0.36, 0.37, 0.48) : vec3(0.92, 0.85, 1.0), c4 = th < 0.5 ? vec3(0.3, 0.22, 0.42) : th < 1.5 ? vec3(0.72, 0.76, 0.86) : vec3(1.0, 0.92, 0.8);
      a = sk == 1 ? c1 : sk == 2 ? c2 : sk == 3 ? c3 : sk == 4 ? c4 : c0; a *= (0.82 + 0.3 * hb) * (0.9 + 0.12 * w2); cvv += dv * 0.4; rg = 0.48; cc = 0.25; }
    if (id == 917) { a = (sk == 1 ? vec3(0.7, 0.73, 0.8) : vec3(0.93, 0.94, 0.98)) * (0.9 + 0.12 * w1); mt = 0.45; rg = 0.2 + 0.1 * w2 + (sk == 1 ? 0.1 : 0.0); a = mix(a, vec3(1.0), eg * 0.3); cc = 0.6; emi += a * uAmb * 0.08; }
    if (id == 918) { float u = edge, v = clamp(ao, 0.0, 1.0), dv = abs(v - 0.5) * 2.0; occ = 1.0; eg = 0.0;
      float barb = smoothstep(0.3, 0.5, abs(fract(u * 22.0 + dv * 3.2 + vn(vec2(u * 9.0, v * 3.0) + sd) * 0.5) - 0.5)), shaft = 1.0 - smoothstep(0.03, 0.07, dv);
      a = (sk == 1 ? vec3(0.86, 0.88, 0.93) : vec3(0.98, 0.97, 1.0)) * (0.9 + 0.1 * barb); a = mix(a, vec3(0.82, 0.78, 0.88), (1.0 - u) * 0.25 + dv * dv * 0.12); a = mix(a, vec3(0.93, 0.86, 0.66), shaft * 0.6);
      cvv += barb * 0.05 * (1.0 - shaft); rg = 0.62; thru = vec3(0.5, 0.48, 0.55) * 0.45; emi += a * uAmb * 0.2; }
    if (id == 919) { if (sk == 1) { a = vec3(0.97, 0.87, 0.6) * (0.92 + 0.1 * w1); rg = 0.22; cc = 1.0; thru = vec3(0.3, 0.22, 0.1) * 0.25; }
      else { float fold = 0.5 + 0.5 * sin(atan(L.y, L.x) * 7.0 + w1 * 2.0 + L.z * 1.5); a = vec3(0.97, 0.96, 0.93) * (0.9 + 0.08 * w2); cvv += fold * 0.16; rg = 0.7; thru = vec3(0.4, 0.37, 0.3) * 0.35; emi += a * uAmb * 0.16; } }
    if (id == 920) { vec3 d = normalize(L); float c = d.x, iris = smoothstep(0.7, 0.74, c), pup = smoothstep(uKind > 2.5 ? 0.9 : 0.93, uKind > 2.5 ? 0.93 : 0.96, c);
      vec3 ic = uKind < 0.5 ? vec3(0.22, 0.42, 0.95) : uKind < 1.5 ? vec3(1.0, 0.52, 0.16) : vec3(0.95, 0.72, 0.22); float ir = vn(vec2(atan(d.y, d.z) * 3.0, c * 20.0) + sd);
      a = vec3(0.95, 0.94, 0.97); if (uKind < 2.5) { a = mix(a, ic * (0.6 + 0.6 * ir) * (0.7 + 0.5 * smoothstep(0.74, 0.92, c)), iris); emi += ic * iris * (1.0 - pup) * (0.08 + 0.5 * gl); }
      a = mix(a, vec3(0.015, 0.012, 0.02), pup); a *= 1.0 - (1.0 - smoothstep(0.66, 0.7, c)) * smoothstep(0.62, 0.7, c) * 0.25 * step(uKind, 2.5); rg = 0.08; cc = 1.2; }
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0), wrap = max(0.0, (ndl0 + 0.45) / 1.45);
    vec3 key = uAmb, ambC = mix(uAmb * 0.2 + vec3(0.06, 0.05, 0.08), uRim * 0.18 + uAmb * 0.26 + vec3(0.06, 0.05, 0.07), 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    float nh = max(0.0, dot(n, hq0)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr2 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr2, uUP);
    vec3 envC = ru > 0.0 ? mix(uAmb * 0.48, uRim * 0.45 + uAmb * 0.2, smoothstep(0.0, 0.6, ru)) : mix(uAmb * 0.42, uAmb * 0.18 + vec3(0.04, 0.03, 0.05), smoothstep(0.0, -0.4, ru));
    envC += uAmb * 1.2 * smoothstep(0.86, 0.97, dot(rr2, uLS)) / (1.0 + rg * 5.0);
    vec3 Fr = mix(mix(vec3(0.04), a, mt), vec3(1.0), frs * (1.0 - rg * 0.6));
    vec3 col = a * (1.0 - mt * 0.82) * (mix(ndl, wrap, 0.55) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (Fr * (0.35 + 0.65 * mt) + 0.65 * (1.0 - mt) * Fr);
    if (cc > 0.0) col += cc * (pow(nh, 200.0) * 3.0 * ndl + 0.3 * frs * envC) * occ;
    col += thru * (0.6 + 0.4 * max(0.0, -ndl0)) * uAmb;
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.5 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.4);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * 0.7, dead * 0.75); }
    col += emi * (1.0 - dead * 0.9) + vec3(1.0, 0.98, 0.95) * clamp(uGlow2, 0.0, 1.0) * (0.3 + 0.5 * pow(1.0 - ndv0, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</LM-LIB-MAT>*/
  /*<HM-MOON-MAT ids 1050..1069 (v476 HM: 20zi5-moon-brood-gl.js, Rift 08's brood baked into sprite frames once). Its passes carry the land's key light in uAmb and its rim in uRim (the Mare of Ash's cold white sun and Gaia's blue, the Hollow Shafts' moonstone and violet, the Moon Castle's white light and gold). Every pattern from the surface's own coordinates. 1050 moon rock (pitted with small craters from a cellular pattern, fine grit; .0 pale regolith, .1 dark basalt, .2 bleached moonstone-white rock, .3 a mooncalf's hide: pale lilac-grey, warty, soft, light through it, crater blotches, .4 moon dust: grainy grey streaks drifting up it, darker in its hollows, a pale rim), 1051 light (emissive only: uKind 0 moonstone blue-white, 1 black-sun gold, 2 geode violet, 3 white, 4 tide teal; uGlow its strength), 1052 a crater wisp's bell (pale moonlight jelly: canals from its crown, a bright rim, lit from within by uGlow; .1 a glassy tide bubble), 1053 tide shell (teal, growth bands, wet; .1 a claw's or leg's darker shell, .2 a fin's pale membrane: rays, light through it), 1054 an eclipse moth's wing (black-indigo velvet scales, veins, a pale gold ring round a black disc: the eclipse, centred at |L.y| 0.75, L.z 0.12 of a wing; .1 its furred body), 1055 marble (white, grey-blue veins, polished; .1 a face's warmer marble, .2 an onion dome's lobed marble), 1056 gold (antique; .1 bright pale gold), 1057 a crystal (crystal()'s vA.z 1 - its place along: a frosted root, a clearer tip, adularescent blue sheen; .0 moonstone blue, .1 geode violet, .2 pale lilac, .3 the geode's dark violet hollow with glints), 1058 an eye (a sphere looking along +x: white, a small ink pupil (uKind 0) or a gold iris (1), a glint; .1 glossy black: a mouth's seam, a face's hollow), 1059 umbra (black velvet, slow swirls, a gold corona's rim by uGlow), 1060 pink flesh (a mooncalf's feelers: glossy, its tips lit through), 1061 moon steel (polished silver-blue; .1 a rune ring: runes along its angle glowing moonstone by uGlow); uGlow2 a white flash, uFx a death's fade, uWear the part's seed. Per-id branches are separate ifs (SwiftShader mis-shades deep else-if chains)>*/
  else if (id >= 1050 && id <= 1069) {   // ---- (v476 HM) the Hollow Moon's brood
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0);
    vec3 EC = uKind < 0.5 ? vec3(0.78, 0.98, 1.75) : uKind < 1.5 ? vec3(1.75, 1.36, 0.6) : uKind < 2.5 ? vec3(1.15, 0.8, 1.85) : uKind < 3.5 ? vec3(1.6, 1.6, 1.62) : vec3(0.5, 1.55, 1.5);
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 23.0 + L.y * 11.0 + sd);
    vec3 hq0 = normalize(uLK + uV);
    if (id == 1051) { float fl = 0.9 + 0.2 * vn(L.xy * 9.0 + L.z * 5.0 + vec2(tt * 1.3, -tt));
      vec3 c = mix(EC * 0.85, vec3(1.75), pow(ndv0, 2.2) * 0.55) * (0.45 + 0.8 * gl) * fl;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.5, cvv = 0.0, cc = 0.0, mt = 0.0, occ = clamp(ao, 0.0, 1.0) * 0.4 + 0.6, eg = clamp(edge, 0.0, 1.0);
    if (id == 1050) { vec2 cp = lbC(L.xy * 3.4 + L.z * vec2(2.3, -1.7) + sd), cp2 = lbC(L.yz * 7.5 + L.x * vec2(1.3, 2.1) + sd * 1.7);
      float pit = (1.0 - smoothstep(0.1, 0.24, cp.x)) * step(0.55, hs(floor(L.xy * 3.4 + L.z * vec2(2.3, -1.7) + sd + 0.5))), rim0 = smoothstep(0.2, 0.27, cp.x) * (1.0 - smoothstep(0.27, 0.36, cp.x)) * step(0.55, hs(floor(L.xy * 3.4 + L.z * vec2(2.3, -1.7) + sd + 0.5)));
      float pit2 = 1.0 - smoothstep(0.06, 0.16, cp2.x), grit = vn(L.xy * 31.0 + L.z * 17.0 + sd) * 0.6 + w3 * 0.4;
      vec3 b0 = sk == 1 ? vec3(0.32, 0.3, 0.4) : sk == 2 ? vec3(0.82, 0.84, 0.9) : sk == 3 ? vec3(0.86, 0.83, 0.88) : sk == 4 ? vec3(0.7, 0.71, 0.78) : vec3(0.66, 0.67, 0.72);
      a = b0 * (0.86 + 0.2 * w1) * (0.9 + 0.14 * grit); rg = 0.82; cvv += (pit * 0.55 + pit2 * 0.18) * (sk == 4 ? 0.3 : 1.0); a = mix(a, b0 * 1.25 + 0.04, rim0 * 0.5 + eg * 0.25);
      if (sk == 3) { float bl = smoothstep(0.55, 0.75, vn(L.xy * 2.2 + L.z * 1.3 + sd * 0.4)); a = mix(a, vec3(0.6, 0.55, 0.64), bl * 0.45); rg = 0.48; cc = 0.25; thru = vec3(0.55, 0.36, 0.44) * 0.35; cvv *= 0.6; }
      if (sk == 4) { float st = vn(vec2(atan(L.y, L.x) * 3.0 + w1 * 1.5, L.z * 4.0 - tt * 0.9) + sd); a = mix(a, vec3(0.86, 0.87, 0.93), smoothstep(0.55, 0.85, st) * 0.45); a = mix(a, vec3(0.3, 0.3, 0.38), (1.0 - occ) * 1.4); emi += vec3(0.75, 0.8, 1.0) * pow(1.0 - ndv0, 2.5) * 0.16; rg = 0.95; } }
    if (id == 1052) { if (sk == 1) { float frs2 = pow(1.0 - ndv0, 2.4); a = vec3(0.16, 0.42, 0.48); rg = 0.05; cc = 1.2; emi += vec3(0.45, 0.95, 1.0) * frs2 * 0.6 + vec3(0.6, 1.0, 1.0) * gl * 0.15; thru = vec3(0.3, 0.7, 0.75) * 0.4; }
      else { vec3 d = normalize(L); float ang = atan(d.y, d.x), can = smoothstep(0.08, 0.0, abs(fract(ang * 1.9099 + w1 * 0.2) - 0.5) - 0.42), frs2 = pow(1.0 - ndv0, 2.0), crown = smoothstep(0.3, 0.95, d.z);
        a = mix(vec3(0.42, 0.54, 0.76), vec3(0.72, 0.8, 0.94), crown * 0.6 + 0.2 * w1); a = mix(a, vec3(0.92, 0.96, 1.0), can * 0.4); rg = 0.18; cc = 0.9; thru = vec3(0.3, 0.45, 0.8) * 0.3;
        emi += vec3(0.4, 0.55, 0.95) * (0.04 + 0.12 * gl) * (0.4 + 0.6 * can + 0.3 * crown) + vec3(0.7, 0.85, 1.25) * frs2 * (0.25 + 0.2 * gl); } }
    if (id == 1053) { if (sk == 2) { vec2 q = L.xz; float ang = atan(q.y, q.x), ray = smoothstep(0.07, 0.0, abs(fract(ang * 2.6 + length(q) * 0.3) - 0.5) - 0.42);
        a = mix(vec3(0.42, 0.78, 0.82), vec3(0.78, 0.96, 0.97), 0.3 + 0.4 * w1); a = mix(a, vec3(0.25, 0.55, 0.6), ray * 0.5); rg = 0.3; cc = 0.5; thru = vec3(0.4, 0.85, 0.85) * 0.5; emi += vec3(0.35, 0.8, 0.85) * pow(1.0 - ndv0, 2.5) * 0.18; }
      else { float bands = smoothstep(0.32, 0.46, abs(fract(length(L.xy - vec2(-0.3, 0.0)) * 5.5 + L.z * 1.5 + 0.2 * w1) - 0.5)), dk = sk == 1 ? 0.7 : 1.0;
        a = mix(vec3(0.24, 0.45, 0.5), vec3(0.4, 0.62, 0.66), smoothstep(-0.1, 0.8, hm) * 0.7 + 0.15 * w1) * dk; a *= 1.0 - bands * 0.22; cvv += bands * 0.12; a = mix(a, vec3(0.75, 0.9, 0.9), eg * 0.3);
        rg = 0.24 + 0.12 * w2; cc = 0.85; cvv += smoothstep(0.82, 0.95, w3) * 0.15; } }
    if (id == 1054) { if (sk == 1) { float fur = vn(vec2(atan(L.y, L.x) * 8.0, L.z * 30.0) + sd); a = vec3(0.2, 0.18, 0.3) * (0.75 + 0.45 * fur); rg = 0.85; emi += vec3(0.4, 0.36, 0.6) * pow(1.0 - ndv0, 2.0) * 0.25; }
      else { vec2 q = vec2(abs(L.y), L.z); float dr = length((q - vec2(0.75, 0.12)) / vec2(1.0, 0.9)), ring = smoothstep(0.17, 0.19, dr) * (1.0 - smoothstep(0.25, 0.27, dr)), disc = 1.0 - smoothstep(0.16, 0.18, dr);
        float sc = vn(vec2(q.x * 40.0, q.y * 40.0) + sd), vein = smoothstep(0.035, 0.0, abs(fract(atan(q.y + 0.25, q.x) * 2.2) - 0.5) - 0.46) * smoothstep(0.15, 0.5, q.x);
        a = mix(vec3(0.075, 0.065, 0.13), vec3(0.16, 0.13, 0.26), 0.3 + 0.4 * w1 + 0.3 * sc); a = mix(a, vec3(0.28, 0.24, 0.42), vein * 0.5); a = mix(a, vec3(0.012, 0.01, 0.02), disc); a = mix(a, vec3(1.0, 0.9, 0.6), ring);
        rg = mix(0.7, 0.3, ring); cc = 0.15 + ring * 0.5; emi += vec3(1.0, 0.82, 0.42) * ring * (0.18 + 0.4 * gl) + vec3(0.35, 0.3, 0.55) * pow(1.0 - ndv0, 2.5) * 0.2; } }
    if (id == 1055) { float vw = lbF(vec2(L.x * 2.2 + L.z * 1.1, L.y * 2.2 - L.z * 0.7) + sd), vein = smoothstep(0.04, 0.0, abs(fract(vw * 3.0 + L.z * 0.4) - 0.5) - 0.47) * (0.5 + 0.5 * w2);
      a = (sk == 1 ? vec3(0.98, 0.95, 0.91) : vec3(0.94, 0.93, 0.9)) * (0.93 + 0.08 * w1); a = mix(a, vec3(0.6, 0.65, 0.74), vein * 0.45); rg = 0.22; cc = 0.85; thru = vec3(0.4, 0.38, 0.36) * 0.3; emi += a * uAmb * 0.06;
      if (sk == 2) { float lobe = smoothstep(0.3, 0.5, abs(fract(atan(L.y, L.x) * 1.273) - 0.5)); cvv += lobe * 0.18; } }
    if (id == 1056) { a = (sk == 1 ? vec3(1.0, 0.86, 0.52) : vec3(0.74, 0.54, 0.24)) * (0.84 + 0.22 * w1); mt = 1.0; rg = 0.22 + 0.12 * w2 - eg * 0.08; a = mix(a, vec3(1.0, 0.93, 0.7), eg * 0.35); cvv += smoothstep(0.8, 0.95, w3) * 0.2; emi += EC * gl * 0.06; }
    if (id == 1057) { float tp = clamp(1.0 - ao, 0.0, 1.0), egc = smoothstep(0.75, 1.0, edge), frs = pow(1.0 - ndv0, 3.0), adu = pow(max(0.0, dot(reflect(-uV, n), normalize(uLK + vec3(0.0, 0.0, 0.6)))), 6.0);
      occ = 1.0; vec3 c0 = sk == 1 ? vec3(0.55, 0.42, 0.95) : sk == 2 ? vec3(0.86, 0.82, 1.0) : vec3(0.6, 0.74, 0.95), c1 = sk == 1 ? vec3(0.86, 0.78, 1.0) : sk == 2 ? vec3(0.98, 0.97, 1.0) : vec3(0.9, 0.96, 1.0);
      a = mix(c0, c1, tp * 0.7 + 0.15 * w1); rg = 0.1; cc = 1.0; thru = c0 * 0.45; emi += c1 * egc * 0.35 + vec3(0.55, 0.75, 1.3) * adu * 0.5 + c0 * gl * (0.18 + 0.4 * tp) * (0.75 + 0.25 * sin(tt * 2.0 + L.z * 3.0 + sd)) + vec3(0.7, 0.85, 1.2) * frs * 0.2;
      if (sk == 3) { float gli = step(0.92, hs(floor(L.xy * 30.0 + L.z * 13.0) + sd)); a = vec3(0.1, 0.06, 0.2) * (0.8 + 0.4 * w1); rg = 0.3; cc = 0.6; thru = vec3(0.0); emi = vec3(0.7, 0.5, 1.2) * (gli * 0.8 + 0.15 * gl); } }
    if (id == 1058) { if (sk == 1) { a = vec3(0.02, 0.018, 0.03); rg = 0.08; cc = 1.0; }
      else { vec3 d = normalize(L); float c = d.x, iris = smoothstep(0.7, 0.74, c), pup = smoothstep(uKind > 0.5 ? 0.92 : 0.86, uKind > 0.5 ? 0.95 : 0.9, c);
        a = vec3(0.95, 0.95, 0.97); if (uKind > 0.5) { vec3 ic = vec3(0.95, 0.74, 0.25); a = mix(a, ic * (0.7 + 0.5 * vn(vec2(atan(d.y, d.z) * 3.0, c * 20.0) + sd)), iris); emi += ic * iris * (1.0 - pup) * (0.1 + 0.5 * gl); }
        a = mix(a, vec3(0.015, 0.012, 0.02), pup); rg = 0.08; cc = 1.2; } }
    if (id == 1059) { vec3 d = normalize(L); float sw = vn(vec2(atan(d.y, d.x) * 2.0 + tt * 0.6 + d.z * 2.0, d.z * 3.0 - tt * 0.4) + sd), frs2 = pow(1.0 - ndv0, 2.6);
      a = vec3(0.016, 0.014, 0.024) * (0.8 + 0.6 * sw); rg = 0.55; cc = 0.25; emi += vec3(1.0, 0.8, 0.4) * frs2 * (0.2 + 0.55 * gl) + vec3(0.25, 0.18, 0.4) * smoothstep(0.6, 0.9, sw) * 0.08; }
    if (id == 1060) { float tip = sk == 1 ? 1.0 : smoothstep(0.55, 1.0, eg); a = mix(vec3(0.84, 0.46, 0.62), vec3(1.0, 0.72, 0.84), tip * 0.6 + 0.2 * w1); rg = 0.2; cc = 0.9; thru = vec3(0.9, 0.4, 0.55) * 0.5; emi += vec3(1.0, 0.55, 0.75) * tip * 0.15; eg = 0.0; }
    if (id == 1061) { a = vec3(0.84, 0.89, 0.97) * (0.9 + 0.12 * w1); mt = 0.9; rg = 0.14 + 0.08 * w2; a = mix(a, vec3(1.0), eg * 0.4); cc = 0.5; emi += vec3(0.6, 0.75, 1.1) * eg * 0.1;
      if (sk == 1) { float an = atan(L.y, L.x), rn = step(0.5, fract(an * 2.546 + 0.25)) * step(0.3, vn(vec2(floor(an * 2.546 * 4.0), L.z * 9.0 + sd))); emi += vec3(0.6, 0.85, 1.4) * rn * (0.25 + 0.6 * gl); a = mix(a, vec3(0.85, 0.95, 1.0), rn * 0.4); } }
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0), wrap = max(0.0, (ndl0 + 0.45) / 1.45);
    vec3 key = uAmb, ambC = mix(uAmb * 0.2 + vec3(0.05, 0.05, 0.08), uRim * 0.18 + uAmb * 0.26 + vec3(0.05, 0.05, 0.08), 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    float nh = max(0.0, dot(n, hq0)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr2 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr2, uUP);
    vec3 envC = ru > 0.0 ? mix(uAmb * 0.48, uRim * 0.45 + uAmb * 0.2, smoothstep(0.0, 0.6, ru)) : mix(uAmb * 0.42, uAmb * 0.18 + vec3(0.03, 0.03, 0.05), smoothstep(0.0, -0.4, ru));
    envC += uAmb * 1.2 * smoothstep(0.86, 0.97, dot(rr2, uLS)) / (1.0 + rg * 5.0);
    vec3 Fr = mix(mix(vec3(0.04), a, mt), vec3(1.0), frs * (1.0 - rg * 0.6));
    vec3 col = a * (1.0 - mt * 0.82) * (mix(ndl, wrap, 0.55) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (Fr * (0.35 + 0.65 * mt) + 0.65 * (1.0 - mt) * Fr);
    if (cc > 0.0) col += cc * (pow(nh, 200.0) * 3.0 * ndl + 0.3 * frs * envC) * occ;
    col += thru * (0.6 + 0.4 * max(0.0, -ndl0)) * uAmb;
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.5 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.4);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * 0.7, dead * 0.75); }
    col += emi * (1.0 - dead * 0.9) + vec3(1.0, 0.98, 0.95) * clamp(uGlow2, 0.0, 1.0) * (0.3 + 0.5 * pow(1.0 - ndv0, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</HM-MOON-MAT>*/
  /*<AM-AUR-MAT ids 710..729 (v470 AM: 20s6f-aur-brood-gl.js, Rift 05's brood baked into sprite frames once). Its passes carry the land's key light in uAmb and its rim in uRim (the Split Iceberg's cold moonlight and aurora green, the Observatory's pale key and bright green, the Whiteout's white sun and amber). 710 rime shell (faceted frosted ice: bright facet rims by the facet's edge weight, frost, a cold glow through it; .1 ice blue, .2 snow white), 711 navy chitin (glossy deep navy; .1 matte navy hide: a yeti's face and hands), 712 light (emissive only: uKind 0 aurora green, 1 ice white, 2 amber, 3 white; uGlow its strength), 713 a veil ray's membrane (pale blue, see-through, fine veins fanning from its middle, a sheen; .1 a green ribbon, .2 an ice ribbon: lit edges), 714 clear ice (a crystal's vA.z 1 - its place along: frosted root, clear tip, aurora green rising inside by uGlow), 715 a dark core (black glass, green light swirling inside by uGlow), 716 shaggy fur (white strands, blue in the hollows; .1 the back limbs' greyer fur), 718 block ice (bevelled slabs: cracks inside, frosted faces, bright bevels; .1 deep blue, .2 pale; uSpill green cracks of light), 720 snow (bright, glinting), 721 enamel (fangs), 722 an ice horn (ridged along vA.z), 723 glacier rock (blue-grey, snow dust on its tops); uGlow2 a white flash, uWear the part's seed>*/
  else if (id >= 710 && id <= 729) {   // ---- (v470 AM) the Pale Aurora's brood
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, gl = clamp(uGlow, 0.0, 3.0), fa = 1.0, dead = clamp(uFx, 0.0, 1.0);
    vec3 GR = vec3(0.42, 1.25, 0.82), IW = vec3(0.8, 1.05, 1.3), AM = vec3(1.4, 0.82, 0.3);
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 23.0 + L.y * 11.0 + sd);
    vec3 hq0 = normalize(uLK + uV);
    if (id == 712) { vec3 ec = uKind < 0.5 ? GR : uKind < 1.5 ? IW : uKind < 2.5 ? AM : vec3(1.3, 1.28, 1.25); float fl = 0.88 + 0.24 * vn(L.xy * 9.0 + L.z * 5.0 + vec2(tt * 1.3, -tt));
      vec3 c = mix(ec * 0.85, vec3(1.65, 1.7, 1.65), pow(ndv0, 2.2) * 0.65) * (0.5 + 0.75 * gl) * fl;
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.1), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.6, cvv = 0.0, cc = 0.0, occ = clamp(ao, 0.0, 1.0) * 0.4 + 0.6;
    if (id == 714 || id == 713) occ = 1.0;
    if (id == 710) { float eg = smoothstep(0.78, 1.0, edge), fr = vn(L.xy * 17.0 + L.z * 9.0 + sd);
      vec3 base = sk == 1 ? vec3(0.42, 0.64, 0.82) : sk == 2 ? vec3(0.97, 0.98, 1.0) : vec3(0.76, 0.88, 0.96);
      a = base * (0.9 + 0.14 * w1) * (0.94 + 0.1 * fr); a = mix(a, vec3(1.0), eg * 0.55); rg = 0.22 + 0.2 * fr; cc = 0.65; thru = vec3(0.35, 0.6, 0.85) * 0.22;
      cvv += smoothstep(0.86, 0.95, w3) * 0.15; emi += IW * eg * 0.12 + GR * gl * 0.12 * (1.0 - eg); }
    else if (id == 711) { if (sk == 1) { a = vec3(0.07, 0.1, 0.19) * (0.85 + 0.3 * w2) * (0.92 + 0.12 * w3); rg = 0.62; cc = 0.1; }
      else { float bd = smoothstep(0.1, 0.0, abs(fract(L.x * 3.2 + 0.3 * w1) - 0.5) - 0.38); a = vec3(0.06, 0.1, 0.21) * (0.85 + 0.25 * w1); a *= 1.0 - 0.3 * bd; cvv += bd * 0.25; rg = 0.2 + 0.1 * w2; cc = 0.8; a += vec3(0.08, 0.12, 0.2) * clamp(edge, 0.0, 1.0); } }
    else if (id == 713) { vec2 q = L.xy; float ang = atan(q.y, q.x), vein = smoothstep(0.06, 0.0, abs(fract(ang * 2.55 + length(q) * 0.6) - 0.5) - 0.44) * smoothstep(0.08, 0.3, length(q)), frs = pow(1.0 - ndv0, 2.5);
      if (sk == 0) { a = mix(vec3(0.6, 0.78, 0.92), vec3(0.88, 0.95, 1.0), smoothstep(-0.2, 0.7, hm) * 0.6 + 0.2 * w1); a = mix(a, vec3(1.0), vein * 0.4); rg = 0.18; cc = 0.7; thru = vec3(0.4, 0.75, 0.95) * 0.45; emi += IW * frs * 0.18 + GR * gl * 0.06; }
      else { float eg = smoothstep(0.5, 1.0, abs(L.y) / 0.05); vec3 rc = sk == 1 ? vec3(0.62, 0.98, 0.82) : vec3(0.82, 0.93, 1.0); a = rc * (0.85 + 0.2 * w1); rg = 0.3; cc = 0.4; thru = rc * 0.4; emi += (sk == 1 ? GR : IW) * (0.18 + 0.3 * gl) * (0.6 + 0.4 * eg); } }
    else if (id == 714) { float tp = sk == 1 ? 0.8 : clamp(1.0 - ao, 0.0, 1.0), eg = smoothstep(0.75, 1.0, edge), frs = pow(1.0 - ndv0, 3.0);
      a = mix(vec3(0.58, 0.78, 0.92), vec3(0.92, 0.98, 1.0), tp) * (0.86 + 0.18 * w1); rg = 0.08; cc = 1.0; thru = mix(vec3(0.12, 0.36, 0.66), vec3(0.55, 0.88, 1.05), tp) * 0.5;
      emi += vec3(0.8, 0.97, 1.15) * eg * 0.42 + IW * frs * 0.22 + GR * gl * (0.12 + 0.45 * tp) * (0.7 + 0.3 * sin(tt * 2.0 + L.z * 3.0 + sd)); a = mix(a, vec3(1.0), smoothstep(0.7, 0.92, hm + 0.4 * w3) * 0.3); }
    else if (id == 715) { vec3 p = normalize(L); float sw = vn(vec2(atan(p.y, p.x) * 2.0 + tt * 0.8 + p.z * 2.0, p.z * 3.0 - tt * 0.5) + sd), core = pow(ndv0, 3.0);
      a = vec3(0.012, 0.02, 0.04); rg = 0.06; cc = 1.0; emi += GR * (0.12 + 0.9 * gl) * (smoothstep(0.55, 0.9, sw) * 0.7 + core * 0.55) + vec3(0.6, 1.0, 0.85) * pow(core, 4.0) * gl * 0.5; }
    else if (id == 716) { float an = atan(L.y, L.x), str = vn(vec2(an * 9.0 + w1 * 2.0, L.z * 26.0) + sd), str2 = vn(vec2(an * 23.0, L.z * 60.0 + w2 * 3.0) + sd * 1.7), dk = sk == 1 ? 0.88 : 1.0;
      a = mix(vec3(0.7, 0.82, 0.93), vec3(1.0, 1.0, 1.0), 0.45 + 0.4 * str + 0.15 * str2) * dk; a = mix(a, vec3(0.55, 0.72, 0.88), (1.0 - occ) * 1.2); rg = 0.82; cc = 0.0; cvv += smoothstep(0.35, 0.1, str) * 0.16; thru = a * vec3(0.22, 0.26, 0.32);
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 13.0 + sd), vn(L.zx * 13.0 + 3.0), vn(L.xy * 13.0 + 7.0)) - 0.5) * 0.45); emi += vec3(0.6, 0.7, 0.85) * pow(1.0 - ndv0, 3.0) * 0.12; }
    else if (id == 718) { float eg = clamp(edge, 0.0, 1.0), crk = smoothstep(0.035, 0.0, abs(vn(L.xy * 2.6 + L.z * 1.9 + sd) - 0.5)) * (0.4 + 0.6 * w2), crk2 = smoothstep(0.03, 0.0, abs(vn(L.yz * 5.0 + L.x * 2.0 + sd * 1.3) - 0.5)), frs = pow(1.0 - ndv0, 3.0);
      vec3 base = sk == 1 ? vec3(0.32, 0.55, 0.78) : sk == 2 ? vec3(0.7, 0.87, 0.98) : vec3(0.5, 0.74, 0.9);
      a = base * (0.88 + 0.16 * w1); a = mix(a, a * vec3(0.55, 0.72, 0.9), (crk + crk2 * 0.6) * 0.6); a = mix(a, vec3(1.0), eg * 0.35 + smoothstep(0.8, 0.97, hm) * 0.15); rg = 0.16 + 0.15 * w3; cc = 0.85; thru = base * 0.3;
      emi += IW * frs * 0.15 + GR * clamp(uSpill, 0.0, 1.0) * (crk + crk2) * (0.8 + 0.6 * gl) + GR * gl * 0.05; }
    else if (id == 720) { float gl3 = step(0.93, hs(floor(L.xy * 40.0 + L.z * 17.0) + sd)); a = vec3(0.95, 0.97, 1.0) * (0.92 + 0.08 * w2); a = mix(a, vec3(0.7, 0.8, 0.92), (1.0 - occ) * 0.9); rg = 0.75; emi += a * 0.16 + vec3(1.0) * gl3 * pow(max(0.0, dot(n, hq0)), 8.0) * 0.6; }
    else if (id == 721) { a = vec3(0.95, 0.94, 0.9) * (0.92 + 0.1 * w1); rg = 0.25; cc = 0.6; }
    else if (id == 722) { float rib = smoothstep(0.25, 0.5, abs(fract(clamp(ao, 0.0, 1.0) * 9.0) - 0.5)), tp = clamp(ao, 0.0, 1.0);
      a = mix(vec3(0.5, 0.7, 0.83), vec3(0.85, 0.95, 1.0), tp) * (0.78 + 0.28 * rib); rg = 0.18; cc = 0.8; thru = vec3(0.3, 0.55, 0.8) * 0.3; cvv += (1.0 - rib) * 0.2; emi += IW * pow(1.0 - ndv0, 3.0) * 0.18; }
    else { float eg = clamp(edge, 0.0, 1.0), top = smoothstep(0.45, 0.8, hm + 0.25 * w2); a = vec3(0.15, 0.13, 0.25) * (0.75 + 0.45 * w1) * (0.9 + 0.2 * w3); a = mix(a, vec3(0.92, 0.95, 1.0), top * 0.85); a += vec3(0.15, 0.17, 0.2) * eg * (1.0 - top); rg = 0.6 - top * 0.1; cc = 0.1;
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 9.0 + sd), vn(L.zx * 9.0 + 3.0), vn(L.xy * 9.0 + 7.0)) - 0.5) * 0.2); }
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0), wrap = max(0.0, (ndl0 + 0.4) / 1.4);
    vec3 key = uAmb, ambC = mix(uAmb * 0.2 + vec3(0.06, 0.08, 0.12), uRim * 0.16 + uAmb * 0.2 + vec3(0.04, 0.06, 0.1), 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ);
    float nh = max(0.0, dot(n, hq0)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr2 = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr2, uUP);
    vec3 envC = ru > 0.0 ? mix(uAmb * 0.5, uRim * 0.4 + vec3(0.08, 0.1, 0.14), smoothstep(0.0, 0.6, ru)) : mix(uAmb * 0.55, vec3(0.1, 0.12, 0.16), smoothstep(0.0, -0.4, ru));
    envC += uAmb * 1.1 * smoothstep(0.86, 0.97, dot(rr2, uLS)) / (1.0 + rg * 5.0);
    vec3 col = a * (mix(ndl, wrap, 0.5) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (0.04 + 0.96 * frs * (1.0 - rg * 0.6));
    if (cc > 0.0) col += cc * (pow(nh, 200.0) * 3.0 * ndl + 0.3 * frs * envC) * occ;
    col += thru * (0.6 + 0.4 * max(0.0, -ndl0));
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.5 * occ;
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.4);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * 0.7, dead * 0.75); }
    col += emi * (1.0 - dead * 0.9) + vec3(1.0, 0.98, 0.95) * clamp(uGlow2, 0.0, 1.0) * (0.3 + 0.5 * pow(1.0 - ndv0, 2.0));
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha * fa, uAlpha * fa); return; }
  /*</AM-AUR-MAT>*/
  /*<YB-YUG-MAT ids 850..889 (v472 YB: 20z7a-khaal-gl.js, 20z8a-ixvorra-gl.js, 20z9a-nyarzhul-gl.js, the Yuggoth Engine's bosses). Lit by YUG3's passes in their arenas' light (the key's colour in uAmb, the rim's in uRim; 850..859 the Breach: the void's violet above, the grey deck below; 860..869 the Capacitor Hall: dark steel above, the teal coolant's light below; 870..889 the Core Chamber: flesh-lit dark). Every pattern from the surface's own coordinates (vA, or the local position of a still mesh), never the moving position.
     KH'AAL 850 hull plate (.0 the carapace: vA.y its turn / 2pi, vA.z its radius in the dome's unit disc: the 2D's rings of plates (a heptagon, six, eleven), seams with violet current (uGlow), rivets, scratches, heat tint, an oily sheen, the torn panel's glowing pit, the rolled lip; .2 a palm (local), .3 a cuff (local: x along 0..1), .4 the plate it holds (vA.y across, vA.z its height, + 2 its back; uSpill the clang), .8 a hull shard). 851 chitin (.0 a leg or an arm: vA.y round, vA.z along in segments; .2 the belly; .4 knobs, fingers, the mouth's parts; .6 a spur; .8 a palp's flesh). 852 the brain-lobe (vA.y how deep in a fold, vA.z the fissure; uKind its hue 0..3 teal violet amber, uGlow its light, uSpill the stagger's flicker). 853 fungus (.0 the skirt: vA.y down it, vA.z round it (+ 2 inside); .2 a cushion; .4 a wing's membrane: vA.y s along the span, vA.z q along the chord, torn through; .6 a cap; .8 a wing's spar). 854 a shear blade (local: x along, y to its back, the honed edge lit by uGlow). 855 a lens (copies: 0, 1 the stalk eyes (local x the gaze), 2..5 the small eyes, 6 the hinge lamp, 7 the mouth's slag; uKind 1 the stagger's white). 856 a tooth.
     uGlow2 a blow's flash, uFx the death's fade, uWear the part's seed>*/
  else if (id >= 850 && id <= 889) {
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), tt = uTime, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0), fl2 = clamp(uGlow2, 0.0, 1.0), sd = uWear * 17.0, hm = dot(n, uUP);
    float inst = floor((ao + 0.01) * 0.25), loc = ao - inst * 4.0;
    vec3 VIO = vec3(0.6, 0.3, 1.0), VIH = vec3(0.92, 0.74, 1.05), TEA = vec3(0.18, 0.85, 0.78), TEH = vec3(0.72, 1.0, 0.95), AMB = vec3(1.0, 0.66, 0.22), SLG = vec3(1.0, 0.42, 0.12);
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.5, cc = 0.0, cvv = 0.0, occ = 1.0, spk = 0.0, met = 0.0; vec2 tex = L.xy * 6.0;
    float ssk = 0.0, shb = 0.0, chr = 0.0, shd = 1.0;   // (v472c YB: light under the skin, a broad wet sheen, chrome's room reflections, a painted contact shadow on the key)
    // ---- the lights: emissive
    if (id == 855) { vec3 c; float lx = edge * 2.0 - 1.0, ly = loc / 3.8 * 2.0 - 1.0; vec3 lp = vec3(lx, ly, sqrt(max(0.0, 1.0 - lx * lx - ly * ly)));   // (v472b YB: the eye's own direction from its attributes: copies are written in the world)
      if (inst < 1.5) { float st = uKind; float pup = smoothstep(0.62, 0.7, lp.x) * smoothstep(0.2, 0.08, abs(lp.y)), iris = smoothstep(0.35, 0.55, lp.x);
        c = mix(vec3(0.03, 0.12, 0.12), mix(TEA, TEH, pow(max(0.0, lp.x), 3.0)) * 1.3, iris); c = mix(c, vec3(1.6), st * iris * 0.8); c = mix(c, vec3(0.01, 0.02, 0.03), pup * (1.0 - st));
        c += vec3(1.0) * pow(max(0.0, dot(reflect(-uV, n), uLK)), 60.0) * 1.2; }
      else if (inst < 5.5) c = mix(vec3(0.04, 0.2, 0.2), mix(TEA, TEH, pow(ndv0, 2.0)) * 1.4, smoothstep(0.1, 0.6, ndv0)) + (uKind > 0.5 ? vec3(0.8) : vec3(0.0));
      else if (inst < 6.5) c = mix(VIO, VIH * 1.5, pow(ndv0, 1.5)) * (0.8 + 0.3 * sin(tt * 6.0));
      else c = mix(SLG, vec3(1.6, 1.25, 0.7), pow(ndv0, 1.4)) * (0.6 + 0.7 * clamp(uSpill, 0.0, 1.0)) * (0.85 + 0.15 * sin(tt * 17.0));
      c *= 0.55 + 0.45 * gl; c += vec3(1.0) * fl2 * 0.25; c = mix(c, vec3(0.05, 0.04, 0.06), dead * 0.85);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    // ---- KH'AAL's solids
    if (id == 850) { met = 0.78; rg = 0.36; cc = 0.32;
      if (sk == 0) { float th = edge * 6.28318, rho = ao, h7 = 0.32 * cos(0.448799) / cos(mod(th - 0.3, 0.897598) - 0.448799), ring = 0.0, pin = 0.0, d = 0.0, pu = 0.0, pv = 0.5;
        if (rho < h7) { d = (h7 - rho) * 2.1; pu = rho / h7; }
        else { bool two = rho >= 0.66; float nn = two ? 11.0 : 6.0, off = two ? 0.05241 : 0.16951, w = 6.28318 / nn, x = mod(th - off, 6.28318), fi = floor(x / w), f = x / w - fi, r0 = two ? 0.66 : h7, r1 = two ? 1.0 : 0.66;
          ring = two ? 2.0 : 1.0; pin = fi; d = min(min(rho - r0, two ? 9.0 : r1 - rho) * 2.1, min(f, 1.0 - f) * w * rho * 2.1); pu = (rho - r0) / (r1 - r0); pv = f; }
        float pid = ring * 13.0 + pin, h1 = hs(vec2(pid, 3.7)), h2 = hs(vec2(pid, 9.1)), torn = (ring > 1.5 && abs(pin - 2.0) < 0.5) ? 1.0 : 0.0, fung = ((ring > 1.5 && (abs(pin - 5.0) < 0.5 || abs(pin - 9.0) < 0.5)) || (ring > 0.5 && ring < 1.5 && abs(pin - 1.0) < 0.5)) ? 1.0 : 0.0;
        vec3 P0 = vec3(0.4, 0.44, 0.57), P1 = vec3(0.46, 0.5, 0.63), P2 = vec3(0.35, 0.39, 0.51), P3 = vec3(0.43, 0.4, 0.57), P4 = vec3(0.5, 0.54, 0.68);
        float ci = floor(h1 * 5.0); a = ci < 0.5 ? P0 : ci < 1.5 ? P1 : ci < 2.5 ? P2 : ci < 3.5 ? P3 : P4; a *= 0.92 + 0.12 * h2;
        vec2 mm = L.xy; tex = mm * 9.0; float g1 = vn(mm * 3.0 + pid), g2 = vn(mm * 11.0 + 3.0 * pid), scr = pow(vn(vec2(mm.x * 55.0 + mm.y * 13.0 + pid * 7.0, mm.y * 4.0 - mm.x)), 16.0), scr2 = pow(vn(vec2(mm.y * 48.0 - mm.x * 9.0, mm.x * 3.0) + pid), 18.0);
        a *= 0.88 + 0.16 * g1; a = mix(a, a * 1.5 + 0.08, (scr + scr2) * 0.6); rg = mix(0.36, 0.22, scr + scr2) + 0.1 * g2;
        // scorch and rust patches, heat tint round the seams, the oily film
        float sco = smoothstep(0.62, 0.78, vn(mm * 2.2 + pid * 1.3 + 40.0)); a = mix(a, vec3(0.14, 0.1, 0.13), sco * 0.6); rg = mix(rg, 0.6, sco * 0.6);
        float ht = exp(-(d - 0.07) * (d - 0.07) / 0.0025) * (0.5 + 0.5 * h2); vec3 film = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + d * 9.0 + h1)); a = mix(a, a * film * 1.4, ht * 0.35);
        // the seams: dark grooves, violet current running in them; the plates' edges bevelled bright
        float s1 = smoothstep(0.0, 0.05, d), core = exp(-d * d / 0.0005), bev = (1.0 - smoothstep(0.05, 0.11, d)) * s1;
        a *= 0.78; a = mix(a * 0.12, a, s1); cvv += (1.0 - s1) * 0.55; a = mix(a, a * 1.45 + 0.06, bev * 0.55); rg = mix(rg, 0.18, bev * 0.6);
        float run = pow(max(0.0, sin(th * 7.0 - tt * 2.6 + ring * 2.1 + rho * 9.0)), 24.0);
        emi += mix(VIO, VIH, core) * core * gl * (0.75 + 0.35 * sin(tt * 3.0 + th * 5.0 + ring)) * 1.15 + VIH * core * run * 1.6 + VIO * (1.0 - s1) * gl * 0.18;
        // rivets in a band inside each plate's edge
        vec2 rc = mm / 0.21, ri = floor(rc), rf = fract(rc) - 0.5; float band = smoothstep(0.07, 0.085, d) * (1.0 - smoothstep(0.13, 0.15, d)), rv = smoothstep(0.3, 0.2, length(rf)) * band, rh = smoothstep(0.17, 0.05, length(rf - vec2(-0.07, 0.07))) * band;
        a = mix(a, vec3(0.08, 0.09, 0.12), rv * 0.7); a = mix(a, vec3(0.85, 0.88, 0.98), rh * 0.8); if (uLow < 0.5) n = normalize(n + (uM0 * rf.x + uM1 * rf.y) * rv * 1.4);
        // the torn panel: a pit, violet light inside, cables across it, its edge torn bright
        if (torn > 0.5) { float pit = smoothstep(0.03, 0.09, d), lip = exp(-(d - 0.035) * (d - 0.035) / 0.000225), puls = 0.5 + 0.5 * sin(tt * 3.1);
          vec2 cq = vec2(pu, pv); float cab = 0.0; for (int k = 0; k < 3; k++) { float fk = float(k), yy = 0.25 + fk * 0.25 + 0.06 * sin(cq.x * 9.0 + fk * 2.0); cab = max(cab, smoothstep(0.045, 0.02, abs(cq.y - yy))); }
          a = mix(a, vec3(0.05, 0.02, 0.07), pit); emi += VIO * pit * (0.45 + 0.4 * puls) * (0.5 + 0.5 * gl) * (1.0 - cab) + VIH * pit * pow(1.0 - pu, 2.0) * 0.3 * gl; a = mix(a, vec3(0.03, 0.02, 0.04), cab * pit); cvv += pit * 0.2;
          a = mix(a, vec3(0.8, 0.82, 0.92), lip * 0.6); rg = mix(rg, 0.15, lip); }
        if (fung > 0.5) { float fs = smoothstep(0.55, 0.85, vn(mm * 6.0 + 2.0)) * smoothstep(0.05, 0.2, d); a = mix(a, vec3(0.55, 0.28, 0.42), fs * 0.5); rg = mix(rg, 0.6, fs * 0.5); }
        if (rho > 1.0) { float e2 = clamp((rho - 1.0) / 0.06, 0.0, 1.0); a = mix(a, vec3(0.2, 0.2, 0.27), 0.7); a = mix(a, vec3(0.75, 0.78, 0.9), exp(-(e2 - 0.15) * (e2 - 0.15) / 0.0144) * 0.5); }
        spk += 0.25 + bev * 0.6; }
      else if (sk == 2 || sk == 3) { vec3 q = L; float d = 1.0, sm = 0.0; tex = q.xz * 7.0; met = 0.55;
        if (sk == 2) { d = min(abs(q.x + 0.4), abs(q.x - 0.3)) * 1.0; sm = 1.0; } else { d = min(q.x, 1.0 - q.x) * 0.7; }
        a = vec3(0.45, 0.49, 0.62) * (0.88 + 0.16 * vn(q.xy * 5.0 + sd)); float s1 = smoothstep(0.0, 0.03, d), core = exp(-pow(d / 0.012, 2.0));
        a = mix(a * 0.2, a, s1); cvv += (1.0 - s1) * 0.4; emi += mix(VIO, VIH, core) * core * gl * 1.1 * sm + VIO * core * gl * 0.6 * (1.0 - sm);
        float an = atan(q.z, q.y), rc = fract(an / 6.28318 * 10.0) - 0.5, rv = smoothstep(0.22, 0.12, length(vec2(rc, (sk == 2 ? fract(q.x * 3.0) - 0.5 : min(q.x, 1.0 - q.x) - 0.12) * 2.2))); a = mix(a, vec3(0.06, 0.07, 0.1), rv * 0.75);
        a = mix(a, a * 1.5 + 0.06, pow(vn(vec2(q.x * 40.0, an * 3.0) + sd), 14.0)); }
      else if (sk == 4) { float u = edge, hgt = ao, back = step(1.5, hgt), hh = back > 0.5 ? hgt - 2.0 : hgt; vec2 mm = vec2(u * 3.0, hh * 2.4); tex = mm * 3.0; met = 0.4; rg = 0.45;
        a = mix(vec3(0.4, 0.44, 0.56), vec3(0.2, 0.22, 0.29), back) * (0.86 + 0.18 * vn(mm * 4.0 + 5.0)); float scr = pow(vn(vec2(mm.x * 30.0 + mm.y * 4.0, mm.y * 3.0)), 14.0); a = mix(a, a * 1.5 + 0.07, scr * 0.6 * (1.0 - back));
        for (int k = 0; k < 2; k++) { float yy = k == 0 ? 0.18 : 0.8, rf = fract(u * 8.0) - 0.5; float rv = smoothstep(0.24, 0.12, length(vec2(rf, (hh - yy) * 6.0))); a = mix(a, vec3(0.07, 0.08, 0.1), rv * 0.75 * (1.0 - back)); }
        float sl = abs(hh - (0.35 + 0.3 * smoothstep(0.3, 0.55, u) - 0.15 * smoothstep(0.55, 0.75, u))), seam = smoothstep(0.035, 0.0, sl) * step(0.33, u) * step(u, 0.78);
        a = mix(a, vec3(0.05, 0.03, 0.06), seam * 0.8); emi += VIH * smoothstep(0.016, 0.0, sl) * step(0.33, u) * step(u, 0.78) * gl * 1.1 * (1.0 - back);
        float dent = exp(-dot(mm - vec2(0.6, 1.55), mm - vec2(0.6, 1.55)) * 9.0); a *= 1.0 - dent * 0.35; cvv += dent * 0.3;
        float topE = smoothstep(0.9, 1.0, hh); a = mix(a, vec3(0.86, 0.9, 1.0), topE * 0.55); emi += vec3(1.0) * clamp(uSpill, 0.0, 1.0) * 0.35 * (1.0 - back); spk += topE; }
      else { vec3 q = L; a = vec3(0.42, 0.45, 0.58) * (0.82 + 0.22 * vn(q.xy * 7.0 + sd)); rg = 0.42; cc = 0.06; met = 0.6;   /* (v472b YB: the shards: no oily film, which tinted them magenta) */ float e1 = smoothstep(0.5, 0.95, edge); a = mix(a, vec3(0.78, 0.82, 0.95), e1 * 0.5); spk += e1; a = mix(a, vec3(0.12, 0.08, 0.12), smoothstep(0.65, 0.8, vn(q.xy * 4.0 + 9.0)) * 0.5); } }
    if (id == 851) { met = 0.0; vec3 lc = vec3(0.13, 0.1, 0.19), hc = vec3(0.3, 0.24, 0.42);
      if (sk == 0) { float al = ao, f = fract(al), jnt = exp(-f * f / 0.0025) + exp(-(f - 1.0) * (f - 1.0) / 0.0025) + 0.6 * exp(-(f - 0.5) * (f - 0.5) / 0.0009); tex = vec2(edge * 9.0, al * 14.0);
        float pit = smoothstep(0.7, 0.85, vn(tex * 2.6 + sd)), mo = vn(tex * 0.7 + sd); a = mix(lc, hc, mo * 0.5) * (1.0 - pit * 0.3); a = mix(a, vec3(0.05, 0.03, 0.07), jnt * 0.7); cvv += jnt * 0.45 + pit * 0.2;
        rg = 0.28 + pit * 0.2; cc = 0.95 * (1.0 - jnt * 0.6); thru = vec3(0.12, 0.04, 0.16) * jnt; spk += 0.1; }
      else if (sk == 2) { tex = L.xy * 8.0; float bnd = smoothstep(0.08, 0.0, abs(fract(L.x * 3.2) - 0.5) - 0.42); a = vec3(0.09, 0.07, 0.12) * (0.85 + 0.2 * vn(tex)); a *= 1.0 - bnd * 0.5; rg = 0.5; cc = 0.4; cvv += bnd * 0.3; }
      else if (sk == 4) { tex = L.xy * 9.0 + L.z * 3.0; a = mix(lc, hc, vn(tex * 0.8 + sd) * 0.45); rg = 0.26; cc = 1.0; spk += 0.1; }
      else if (sk == 6) { float u = clamp(L.x, 0.0, 1.0); a = mix(lc, vec3(0.62, 0.55, 0.72), smoothstep(0.4, 1.0, u)); rg = 0.3; cc = 0.8; }
      else { tex = L.xy * 10.0; a = vec3(0.36, 0.09, 0.25) * (0.85 + 0.25 * vn(tex + sd)); rg = 0.3; cc = 0.85; thru = vec3(0.4, 0.08, 0.2); } }
    if (id == 852) { float g = clamp(edge, 0.0, 1.0), fis = clamp(ao, 0.0, 1.0), k = mod(uKind, 3.0), ki = floor(k), kf = smoothstep(0.0, 1.0, k - ki);
      vec3 h0 = ki < 0.5 ? TEA : ki < 1.5 ? VIO : AMB, h1c = ki < 0.5 ? VIO : ki < 1.5 ? AMB : TEA, hue = mix(vec3(1.0, 0.4, 0.85), mix(h0, h1c, kf), 0.45); hue = mix(hue, vec3(1.0), clamp(uSpill, 0.0, 1.0) * 0.7);   // (v472b YB: a pink-violet glow from within, tinted by the shifting hue)
      tex = L.xy * 7.0 + L.z * 4.0; float wob = vn(tex * 1.5 + sd), sul = smoothstep(0.3, 0.85, g);   // (v472b YB: vA.y now the sulcus: 1 at the bottom of a fold's groove)
      a = mix(vec3(0.96, 0.5, 0.76), vec3(0.72, 0.26, 0.56), smoothstep(0.0, 0.45, g)); a = mix(a, vec3(0.2, 0.03, 0.18), sul * 0.92 + fis * 0.7); a *= 0.92 + 0.12 * wob;
      emi += hue * (sul * 0.85 + fis * 0.6) * (0.35 + 0.5 * gl) + hue * 0.08 * gl * (1.0 - g) + hue * pow(1.0 - ndv0, 2.5) * 0.25 * gl;
      thru = mix(vec3(0.6, 0.15, 0.4), hue, 0.4) * 0.3; rg = 0.22; cc = 1.0; cvv += sul * 0.6; spk += 0.15; }
    if (id == 853) { met = 0.0;
      if (sk == 0) { float dn = edge, ar = ao, lay = step(1.5, ar), au = ar - lay * 2.0; tex = vec2(au * 90.0, dn * 4.0);
        float gill = smoothstep(0.12, 0.0, abs(fract(au * 210.0 + dn * 0.6) - 0.5) - 0.32) * smoothstep(0.1, 0.4, dn);
        a = mix(vec3(0.5, 0.2, 0.4), vec3(0.88, 0.48, 0.72), lay) * (0.85 + 0.2 * vn(tex * 0.5 + sd)); a = mix(a, a * 0.55, gill * 0.6); a = mix(a, vec3(1.0, 0.78, 0.9), smoothstep(0.8, 1.0, dn) * 0.35);
        float spo = step(0.93, hs(floor(tex * vec2(0.6, 3.0)))) * smoothstep(0.3, 0.6, dn); emi += TEA * spo * 0.6 * (0.6 + 0.4 * sin(tt * 3.0 + au * 40.0));
        thru = vec3(0.7, 0.25, 0.45) * 0.8; rg = 0.55; cc = 0.25; cvv += gill * 0.3; }
      else if (sk == 2) { tex = L.xy * 9.0; float bmp = vn(tex * 1.5 + sd), por = smoothstep(0.75, 0.9, vn(tex * 4.0)); a = mix(vec3(0.78, 0.38, 0.6), vec3(1.0, 0.74, 0.88), bmp * 0.6) * (1.0 - por * 0.4); thru = vec3(0.7, 0.25, 0.45) * 0.6; rg = 0.5; cc = 0.4; cvv += por * 0.3; spk += 0.2; }
      else if (sk == 4) { float s = edge, q = ao; tex = vec2(s * 18.0, q * 14.0);
        for (int k = 0; k < 4; k++) { vec3 H = k == 0 ? vec3(0.62, 0.3, 0.06) : k == 1 ? vec3(0.36, 0.52, 0.07) : k == 2 ? vec3(0.8, 0.2, 0.045) : vec3(0.2, 0.62, 0.05); vec2 dd = vec2(s - H.x, (q - H.y) * 0.8); float rr2 = length(dd) / H.z + 0.35 * (vn(vec2(s, q) * 40.0 + float(k) * 3.0) - 0.5); if (rr2 < 0.9) discard; }
        vec2 rt = vec2(s, q - 0.15); float ang = atan(rt.y, rt.x), rad = length(rt), vein = smoothstep(0.06, 0.0, abs(fract(ang * 2.6 + 0.2 * sin(rad * 9.0)) - 0.5) - 0.42) * smoothstep(0.05, 0.2, rad), root = 1.0 - smoothstep(0.0, 0.6, rad);
        a = mix(vec3(0.9, 0.52, 0.76), vec3(0.48, 0.22, 0.42), root * 0.6) * (0.88 + 0.18 * vn(tex * 0.6 + sd)); a = mix(a, vec3(0.42, 0.14, 0.35), vein * 0.75);
        float spo = 0.0; for (int k = 0; k < 3; k++) { vec2 sp = k == 0 ? vec2(0.45, 0.3) : k == 1 ? vec2(0.7, 0.45) : vec2(0.3, 0.7); spo += exp(-dot(vec2(s, q) - sp, vec2(s, q) - sp) * 900.0); }
        emi += TEH * spo * (0.9 + 0.4 * sin(tt * 3.0)) * (0.5 + 0.5 * gl) + vec3(0.9, 0.4, 0.7) * gl * 0.05; thru = vec3(1.0, 0.42, 0.7) * (1.1 - vein * 0.6) * (0.6 + 0.4 * clamp(uSpill, 0.0, 1.0)); rg = 0.5; cc = 0.3; cvv += vein * 0.2; }
      else if (sk == 6) { a = mix(vec3(0.82, 0.7, 0.8), vec3(0.15, 0.7, 0.66), smoothstep(0.0, 0.05, L.z - 0.2)); emi += TEA * smoothstep(0.0, 0.05, L.z - 0.2) * 0.35 * (0.7 + 0.3 * sin(tt * 2.0 + L.x * 20.0)); thru = TEA * 0.4; rg = 0.4; cc = 0.5; spk += 0.3; }
      else { tex = vec2(edge * 6.0, ao * 20.0); a = vec3(0.36, 0.12, 0.28) * (0.85 + 0.25 * vn(tex + sd)); a = mix(a, vec3(0.62, 0.3, 0.52), smoothstep(0.3, 0.0, abs(edge - 0.25)) * 0.4); rg = 0.32; cc = 0.85; thru = vec3(0.5, 0.15, 0.35); } }
    if (id == 854) { met = 0.9; vec3 q = L; float len = 2.4, yb = -0.16 * (1.0 - pow(clamp(q.x / len, 0.0, 1.0), 2.0)) - 0.02, ed = smoothstep(0.1, 0.0, q.y - yb), tip = smoothstep(0.7, 1.0, q.x / len); tex = vec2(q.x * 30.0, q.y * 3.0);
      float scr = pow(vn(vec2(q.x * 70.0, q.y * 6.0 + q.z * 40.0) + sd), 12.0); a = vec3(0.42, 0.45, 0.58) * (0.86 + 0.16 * vn(q.xy * 6.0 + sd)); a = mix(a, vec3(0.86, 0.9, 1.0), ed * 0.8 + scr * 0.4); rg = mix(0.3, 0.12, ed);
      a = mix(a, vec3(0.2, 0.2, 0.28), smoothstep(0.25, 0.42, q.y) * 0.5); emi += VIH * smoothstep(0.03, 0.0, q.y - yb) * gl * (0.8 + 0.4 * sin(tt * 9.0 + q.x * 6.0)) + VIO * ed * gl * 0.2; cc = 0.3; spk += 0.5 + tip; }
    if (id == 856) { a = vec3(0.88, 0.84, 0.92) * (0.9 + 0.1 * vn(L.xy * 30.0)); rg = 0.35; cc = 0.4; thru = vec3(0.4, 0.35, 0.45); spk += 0.3; }
    // ---- IX-VORRA (v472 YB): 860 a ring segment (vA.y its section: floor(8 x) the face (1 and 5 the flat faces, 7 the outer rim, 3 the inner, the rest chamfers), vA.z its place along + 2 x its index; uWear the split (the odd ones teal), uKind the parting, uSpill the menace), 861 the plasma core (vA.y round, vA.z down; uSpill the parting), 862 an eye (copies, local x the gaze; its iris by its index), 863 a lid (.2 its rim), 864 a copper cable (vA.y round, vA.z along + 2 x its index; uSpill its pulse's place), 865 a lamp (copies: 0..19 violet, 20..39 teal, 40..49 amber running lights, 50..55 the cables' tips)
    if (id == 865) { vec3 c = inst < 19.5 ? mix(VIO, VIH * 1.6, pow(ndv0, 1.4)) : inst < 39.5 ? mix(TEA, TEH * 1.5, pow(ndv0, 1.4)) : mix(AMB, vec3(1.6, 1.4, 1.0), pow(ndv0, 1.3));
      c *= 0.7 + 0.3 * sin(tt * 7.0 + inst * 1.7); c += vec3(1.0) * fl2 * 0.25; gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 860) { met = 0.8; rg = 0.34; cc = 0.35; float face = floor(edge * 8.0 + 0.001), fu = fract(edge * 8.0), seg = floor(ao * 0.5 + 0.001), al = ao - seg * 2.0, flatF = (abs(face - 1.0) < 0.5 || abs(face - 5.0) < 0.5) ? 1.0 : 0.0, rimF = (abs(face - 7.0) < 0.5 || abs(face - 3.0) < 0.5) ? 1.0 : 0.0, chm = 1.0 - max(flatF, rimF);
      float tl = (mod(seg, 2.0) > 0.5 && uWear > 0.5) ? 1.0 : 0.0; vec3 sc = mix(VIO, TEA, tl), sch = mix(VIH, TEH, tl); tex = vec2(al * 22.0, fu * 3.0 + seg * 5.0);
      /* (v472c YB) blackened steel, brushed along and scratched; machined chamfers polished bright with a crisp line at each edge, worn; panel lines with a lit lip; grooves on the outer rim; bolts; the channel's crisp core, its light bleeding onto the steel; electrodes on the inner face, the core's violet mirrored there */
      float hsg = hs(vec2(seg, 2.0)), g1 = vn(vec2(al * 9.0, fu * 40.0) + seg * 3.0), scr = pow(vn(vec2(al * 90.0 + fu * 7.0, fu * 4.0 + seg)), 14.0) + pow(vn(vec2(al * 60.0 - fu * 11.0, fu * 9.0 + seg * 2.0)), 16.0);
      a = mix(vec3(0.07, 0.075, 0.095), vec3(0.16, 0.17, 0.21), g1 * 0.7 + hsg * 0.3); rg = 0.34 + 0.1 * g1; met = 0.85; cc = 0.25;
      float chE = chm * (exp(-fu * fu / 0.004) + exp(-(1.0 - fu) * (1.0 - fu) / 0.004)), wr = chm * smoothstep(0.45, 0.8, vn(vec2(al * 50.0, fu * 4.0) + seg * 7.0));
      a = mix(a, vec3(0.42, 0.44, 0.5), chm * 0.55); a = mix(a, vec3(0.86, 0.89, 0.96), max(chE * 0.8, wr * 0.25)); rg = mix(rg, 0.14, chm * 0.8); a = mix(a, a * 1.6 + 0.06, min(1.0, scr) * 0.3 * (0.4 + 0.6 * chm)); a *= 1.0 - rimF * 0.2;
      float pl = smoothstep(0.012, 0.0, min(abs(al - 0.33), abs(al - 0.66))) * flatF, lipL = (smoothstep(0.024, 0.01, abs(al - 0.348)) + smoothstep(0.024, 0.01, abs(al - 0.678))) * flatF * (1.0 - pl); a *= 1.0 - pl * 0.85; a = mix(a, vec3(0.6, 0.62, 0.7), lipL * 0.45); cvv += pl * 0.5;
      float grv = abs(face - 7.0) < 0.5 ? smoothstep(0.1, 0.0, abs(fract(fu * 3.0) - 0.5) - 0.36) : 0.0; a *= 1.0 - grv * 0.6; cvv += grv * 0.3;
      float topF = flatF, fc = abs(face - 1.0) < 0.5 ? fu - 0.36 : fu - 0.64, chan = exp(-fc * fc / 0.032) * topF, core = exp(-fc * fc / 0.011) * topF, bleed = exp(-fc * fc / 0.06) * topF, run = pow(max(0.0, sin(al * 9.0 - tt * 4.0 + seg * 1.3)), 16.0), k = (0.6 + 0.4 * sin(tt * 3.0 + seg * 1.3)) * (1.0 - clamp(uKind, 0.0, 1.0) * 0.7);   // (v472c YB: the channel along the top, toward its outer edge as the 2D's, crisp and bright)
      a = mix(a, vec3(0.02, 0.02, 0.03), chan * 0.9); cvv += chan * 0.3; emi += sc * chan * 0.7 * k * (0.7 + 0.5 * gl) + sch * core * (k * 1.5 + run * 1.6 + 0.35) * (0.75 + 0.4 * gl) + sc * bleed * (1.0 - chan) * 0.2 * k * (0.7 + 0.4 * gl) + sc * clamp(uSpill, 0.0, 1.0) * 0.06;
      for (int i = 0; i < 2; i++) { float ra = i == 0 ? 0.12 : 0.88; for (int j = 0; j < 2; j++) { float rf = j == 0 ? 0.2 : 0.8; vec2 dd = vec2((al - ra) * 8.0, (fu - rf) * 1.2); float rr0 = length(dd), gm = smoothstep(0.13, 0.09, rr0) * flatF, rv = smoothstep(0.08, 0.06, rr0) * flatF, rh = smoothstep(0.035, 0.0, length(dd - vec2(-0.02, 0.025))) * flatF;
        a = mix(a, vec3(0.025, 0.02, 0.03), gm * (1.0 - rv) * 0.8); a = mix(a, vec3(0.3, 0.31, 0.36), rv); a = mix(a, vec3(0.95, 0.97, 1.0), rh * 0.9); cvv += gm * (1.0 - rv) * 0.3; spk += rv * 0.6; } }
      float inn = abs(face - 3.0) < 0.5 ? 1.0 : 0.0, el = 0.0; for (int i = 0; i < 2; i++) { float ea = i == 0 ? 0.28 : 0.72; vec2 de = vec2((al - ea) * 7.0, (fu - 0.5) * 1.3); el += exp(-dot(de, de) / 0.012); }
      emi += inn * (vec3(0.55, 0.2, 0.9) * 0.2 * (0.7 + 0.3 * gl) * (1.0 - clamp(uKind, 0.0, 1.0) * 0.5) + sch * el * 1.6 * (0.7 + 0.5 * gl) + sc * el * 0.6);
      float endG = exp(-al * al / 0.004) + exp(-(1.0 - al) * (1.0 - al) / 0.004); emi += sc * endG * 0.5 * (0.6 + 0.4 * gl); spk += 0.08 + chm * 0.15; }
    if (id == 861) { float u = edge, v = ao, th = v * 3.14159, ph = u * 6.28318; vec3 d = vec3(sin(th) * cos(ph), sin(th) * sin(ph), cos(th)); float opn = clamp(uSpill, 0.0, 1.0);
      vec2 q1 = vec2(ph * 1.1 + tt * 0.25, th * 1.8 - tt * 0.2); float b1 = vn(q1 * 1.4) * 0.65 + vn(q1 * 3.3 + 5.0) * 0.35;   // (v472b YB: a smooth glossy orb: a slow boil, a swirl of bright plasma round it, a deep inner glow, a bright rim)
      float sw = 0.0; for (int i = 0; i < 2; i++) { float fi = float(i), s = fract(ph / 6.28318 * 2.0 + th * 0.55 + 0.25 * sin(th * 3.0 + tt * 0.6 + fi * 2.0) - tt * 0.06 + fi * 0.5); sw += exp(-(s - 0.5) * (s - 0.5) / 0.006) * smoothstep(0.15, 0.6, th) * (1.0 - smoothstep(2.4, 3.0, th)); }
      /* (v472c YB) a dark violet body lit from within: two deeper layers drifting at their own speeds, each sampled where the view ray meets it under the surface (parallax), a hot magenta heart, the swirl on top, the Fresnel rim, a glossy highlight, a darker terminator */
      vec3 dA = normalize(d - uV * 0.55), dB = normalize(d - uV * 0.3), aw = abs(d) + vec3(1e-3); aw /= aw.x + aw.y + aw.z;
      float lA = vn(dA.xy * 2.2 + vec2(tt * 0.05, 0.0)) * aw.z + vn(dA.yz * 2.2 + vec2(0.0, tt * 0.04)) * aw.x + vn(dA.xz * 2.2 - tt * 0.045) * aw.y, lB = vn(dB.xy * 4.5 - vec2(tt * 0.12, 0.0)) * aw.z + vn(dB.yz * 4.5 + vec2(tt * 0.1, 0.0)) * aw.x + vn(dB.xz * 4.5 + tt * 0.11) * aw.y;
      float lam = clamp(dot(n, uLK) * 0.5 + 0.5, 0.0, 1.0), cen = pow(ndv0, 1.6); vec3 dpC = vec3(0.22, 0.02, 0.48), mdC = vec3(0.62, 0.12, 0.95), htC = vec3(1.05, 0.35, 1.0);
      a = vec3(0.14, 0.025, 0.28); tex = q1 * 3.0; rg = 0.07; cc = 1.5; thru = vec3(0.6, 0.15, 0.95) * 0.3;
      emi += (dpC * (0.45 + 0.8 * smoothstep(0.3, 0.8, lA)) + mdC * smoothstep(0.4, 0.85, lB) * 0.75 * cen + htC * smoothstep(0.5, 0.9, lA * 0.5 + lB * 0.5 + b1 * 0.15) * cen * 0.8) * (0.5 + 0.5 * lam) * (0.75 + 0.25 * gl + opn * 0.5)
        + vec3(1.1, 0.75, 1.3) * sw * 0.45 * (0.7 + 0.3 * gl) * (0.5 + 0.5 * lam) + vec3(0.85, 0.35, 1.25) * pow(1.0 - ndv0, 3.0) * 1.1 + htC * cen * cen * 0.22 * (0.6 + 0.4 * gl); }
    if (id == 862) { float lx = edge * 2.0 - 1.0, ly = loc / 3.8 * 2.0 - 1.0; vec3 lp = vec3(lx, ly, sqrt(max(0.0, 1.0 - lx * lx - ly * ly))); float ix = mod(inst, 6.0), slit = mod(inst, 3.0) < 0.5 ? 1.0 : 0.0, opn = clamp(uSpill, 0.0, 1.0), iR = mix(0.62, 0.7, opn), pR = mix(0.36, 0.22, opn);   // (v472b YB: flush in the plasma: the iris fills the cap that shows)
      vec3 ic = ix < 0.5 ? TEA : ix < 1.5 ? AMB : ix < 2.5 ? VIH : ix < 3.5 ? vec3(0.5, 0.95, 0.88) : ix < 4.5 ? AMB : vec3(1.0, 0.56, 0.82); float ang = acos(clamp(lp.x, -1.0, 1.0)), ir = ang / 1.1;
      float iris = 1.0 - smoothstep(iR - 0.03, iR + 0.02, ir), limb = exp(-(ir - iR) * (ir - iR) / 0.0012), pr = slit > 0.5 ? length(vec2(lp.y / max(0.05, pR * 0.32), lp.z / max(0.05, pR * 1.15))) / 1.1 : ir / pR, pup = 1.0 - smoothstep(0.85, 1.0, pr);
      float fib = 0.75 + 0.25 * sin(atan(lp.z, lp.y) * 24.0 + vn(lp.yz * 9.0) * 3.0), vein = smoothstep(0.06, 0.0, abs(vn(lp.yz * 11.0 + inst) - 0.5)) * smoothstep(0.6, 1.4, ang);
      a = mix(vec3(0.85, 0.78, 0.92), vec3(0.5, 0.2, 0.55), vein * 0.5 + smoothstep(0.55, 1.2, ang)); a = mix(a, ic * fib * 0.75, iris); a = mix(a, vec3(0.015, 0.01, 0.03), max(limb * 0.85 * iris, pup * iris));
      emi += ic * iris * (1.0 - pup) * (0.7 + 0.5 * gl) * fib + ic * limb * 0.2; rg = 0.06; cc = 1.6;
      float sock = smoothstep(0.95, 1.3, ang); a = mix(a, vec3(0.05, 0.0, 0.09), sock * 0.85); emi += vec3(0.22, 0.03, 0.38) * sock * 0.3; vec3 rf2 = reflect(-uV, n);   // (v472c YB: a dark socket ring into the plasma; wet glints)
      emi += vec3(1.0) * (pow(max(0.0, dot(rf2, uLK)), 90.0) * 1.6 + pow(max(0.0, dot(rf2, normalize(uLK + vec3(0.5, 0.0, 0.3)))), 300.0)) * (1.0 - sock); }
    if (id == 863) { tex = L.xy * 6.0; a = mix(vec3(0.22, 0.05, 0.38), vec3(0.4, 0.12, 0.6), vn(tex + sd) * 0.6); if (sk == 2) a = vec3(0.1, 0.02, 0.16); thru = vec3(0.6, 0.2, 0.9) * 0.5; rg = 0.25; cc = 0.9; emi += VIO * (0.1 + 0.08 * gl); }   // (v472b YB: lids of the plasma's own dark violet)
    if (id == 864) { met = 0.85; float al = fract(ao * 0.5) * 2.0, ci = floor(ao * 0.5); tex = vec2(edge * 8.0, al * 40.0 + ci * 9.0); float bnd = smoothstep(0.1, 0.0, abs(fract(al * 4.5 + 0.5) - 0.5) - 0.38);
      a = mix(vec3(0.7, 0.36, 0.17), vec3(0.95, 0.6, 0.34), vn(tex * 0.5 + ci) * 0.6); float tar = smoothstep(0.58, 0.76, vn(tex * 0.8 + 11.0 + ci)), wnd = smoothstep(0.3, 0.5, abs(fract(edge * 8.0 + al * 40.0) - 0.5));   // (v472c YB: copper wound in wire, a metal sheen, verdigris in spots; the pulse crisp, its glow on the copper)
      a *= 1.0 - wnd * 0.35; cvv += wnd * 0.15; rg = 0.2 + 0.08 * wnd; a = mix(a, vec3(0.2, 0.5, 0.4), tar * 0.7); rg = mix(rg, 0.7, tar); met = mix(0.92, 0.1, tar);
      a = mix(a, vec3(0.2, 0.1, 0.05), bnd * 0.7); cvv += bnd * 0.35; float pz = exp(-(al - uSpill) * (al - uSpill) / 0.0012), pw2 = exp(-(al - uSpill) * (al - uSpill) / 0.02); emi += VIH * pz * 2.0 + VIO * pz * 0.8 + VIO * pw2 * 0.35 + VIO * 0.04 * gl; spk += 0.5; }
    // ---- NYAR'ZHUL (v472 YB): 870 flesh (.0 the heart: vA.y its vein + 2 x round(200 x its place across), vA.z its place up (both in its plane, shared with the 2D's layout); uKind the beat, uSpill the heat; .2 an atrium (local), .4 a vessel's root, a hose, a tendon, a sleeve), 871 steel (.0 a strap: vA.y round, vA.z along; .2 a vessel's pipe; .4 housings, collars, the bezel, the clamps; .6 a rivet; .8 a piston's head (local: a box +-1, +-1, +-0.55)), 872 a chrome rod, 873 the lens's amber glass, 874 the iris (.0 its disc: vA.y out from its middle, vA.z round; uKind the aperture; .2 a blade), 875 a lamp (amber; .2 the valve's red wheel), 876 fungus, 877 a vent (.0 its frame, .2 a slat, .4 its light by uGlow), 878 a tentacle's armoured hose (vA.y round, vA.z along x 6; uSpill its nerve's pulse), 879 the wall (.0 plates: vA.y across, vA.z up; .2 a rib)
    if (id == 875 && sk == 0) { vec3 c = mix(AMB, vec3(1.6, 1.35, 0.9), pow(ndv0, 1.3)) * (0.75 + 0.35 * gl); c = mix(c, vec3(1.4, 0.4, 0.15), clamp(uSpill, 0.0, 1.0) * 0.5); c += vec3(1.0) * fl2 * 0.25; c = mix(c, vec3(0.05, 0.04, 0.05), dead * 0.85); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 870) { float heat = clamp(uSpill, 0.0, 1.0), be = clamp(uKind, 0.0, 1.0); vec3 FC = vec3(0.5, 0.2, 0.44), FS = vec3(0.3, 0.09, 0.27), FH = vec3(0.8, 0.42, 0.7); rg = 0.34; cc = 0.85; spk += 0.12;
      vec3 FB = vec3(0.56, 0.17, 0.45), FD = vec3(0.3, 0.05, 0.22), FL = vec3(0.78, 0.38, 0.66), WN = vec3(0.13, 0.015, 0.08); ssk = 0.5; shb = 1.0;   // (v472c YB: three skin tones and the wine of the creases; light under the skin, a wet sheen)
      if (sk == 0) { float vv = clamp((vA.x - 870.0) * 25.0, 0.0, 1.0); vec2 pp = vec2((edge * 2.3 - 1.15) * 9.2, (ao * 2.4 - 1.2) * 8.2); tex = pp * 1.3;   // (v472c YB: the vein's height from the material's fraction, the place from edge and aux)
        // (v472c YB) a height field in the heart's plane, tapped for its slope: pillows swelling between the straps and round the bezel, branching raised veins, fine wrinkles at the straps' edges and under the atria; a tap toward the key for the straps' contact shadow
        float h0 = 0.0, hx = 0.0, hy = 0.0, d0 = 9.0, dsh = 9.0, vn0 = 0.0, wr0 = 0.0;
        for (int i = 0; i < 4; i++) { if (i > 0 && i < 3 && uLow > 0.5) continue; vec2 q = pp + (i == 1 ? vec2(0.14, 0.0) : i == 2 ? vec2(0.0, 0.14) : i == 3 ? vec2(-0.3, 0.55) : vec2(0.0));
          float xx = q.x * q.x / 84.6, d = min(min(abs(q.y - 2.9 + 1.5 * xx), abs(q.y + 5.2 + xx)), abs(abs(q.x) - 5.5 - 1.7 * (1.0 - q.y * q.y / 72.25)) + max(0.0, q.y - 8.5)) - 0.6; d = min(d, length(q - vec2(0.0, -1.4)) - 3.3);
          if (i == 3) { dsh = d; continue; }
          float vein = 0.0;   // (the veins are the mesh's own, raised along the 2D's vein lines: vv)
          float wr = sin(d * 15.0 + vn(q * 1.3) * 3.0) * exp(-max(d, 0.0) * 1.6) + sin(q.x * 4.0 + vn(q * 0.7 + 2.0) * 5.0) * smoothstep(4.8, 7.5, q.y) * 0.8, h = smoothstep(-0.1, 2.4, d) * 0.55 + vn(q * 0.45 + 5.0) * 0.12 + wr * 0.03;
          if (i == 0) { h0 = h; d0 = d; vn0 = vein; wr0 = wr; } if (i == 1) hx = h; if (i == 2) hy = h; }
        if (uLow < 0.5) { vec2 gr = vec2(hx - h0, hy - h0) / 0.14; vec3 tX = normalize(uM0 - n * dot(n, uM0)), tZ = normalize(uM2 - n * dot(n, uM2)); n = normalize(n - (tX * gr.x + tZ * gr.y) * 0.9); }
        float m1 = vn(pp * 0.2 + 3.0), m2 = vn(pp * 0.5 + 9.0), m3 = vn(pp * 1.1 + 1.0); a = mix(FB, FD, smoothstep(0.42, 0.85, m1) * 0.7); a = mix(a, FL, smoothstep(0.5, 0.85, m2) * 0.4); a *= 0.94 + 0.08 * m3;   // (mottled in three tones, broad)
        float vf = vv + vn0 * 0.9; a = mix(a, WN * 1.6, smoothstep(0.06, 0.35, vf) * (1.0 - smoothstep(0.55, 0.85, vf)) * 0.8); cvv += smoothstep(0.06, 0.3, vf) * (1.0 - smoothstep(0.4, 0.7, vf)) * 0.3; a = mix(a, mix(FL, vec3(0.75, 0.45, 0.95), 0.4), smoothstep(0.6, 1.0, vf) * 0.5);   // (the veins: dark flanks, lit crests)
        float cr = 1.0 - smoothstep(-0.05, 1.2, d0); a = mix(a, WN, cr * 0.8); occ *= 1.0 - cr * 0.5; cvv += cr * 0.7; shd = mix(0.3, 1.0, smoothstep(-0.25, 0.7, dsh)); cvv += (1.0 - shd) * 0.35; a = mix(a, WN, smoothstep(0.3, 1.0, -wr0) * 0.25 * exp(-max(d0, 0.0) * 1.2));   // (the creases, the straps' shadows, the wrinkles' valleys)
        rg = 0.2 - vf * 0.05; cc = 1.1; float mo = m1;
        float sm = 0.0; for (int i = 0; i < 3; i++) { vec2 p0 = i == 0 ? vec2(-7.5, 4.5) : i == 1 ? vec2(6.8, 5.0) : vec2(-3.4, -5.6), p1 = i == 0 ? vec2(-4.8, -1.2) : i == 1 ? vec2(5.5, 0.2) : vec2(2.6, -6.6), cpt = (p0 + p1) * 0.5 + vec2(1.0, 0.0);
          for (int j = 0; j < 8; j++) { float u0 = float(j) / 8.0, u1 = float(j + 1) / 8.0; vec2 a0 = mix(mix(p0, cpt, u0), mix(cpt, p1, u0), u0), a1 = mix(mix(p0, cpt, u1), mix(cpt, p1, u1), u1), dd = a1 - a0; float uu = clamp(dot(pp - a0, dd) / dot(dd, dd), 0.0, 1.0); sm = max(sm, exp(-dot(pp - a0 - dd * uu, pp - a0 - dd * uu) / 0.03)); } }
        emi += mix(VIO, mix(VIH, vec3(1.0, 0.55, 0.3), heat), sm) * sm * (0.5 + 0.9 * gl) + VIO * sm * be * 0.5;
        emi += vec3(1.0, 0.3, 0.1) * heat * (0.55 + 0.3 * mo + 0.15 * sin(tt * 9.0 + pp.y)) * (1.0 - cr * 0.4) + vec3(1.2, 0.55, 0.2) * sm * heat * 1.2 + vec3(1.0, 0.25, 0.08) * vf * heat * 0.6 + vec3(1.0, 0.35, 0.12) * cr * heat * 0.6 + vec3(0.55, 0.12, 0.35) * vf * be * 0.35;   // (v472b YB: overheated, red-orange glowing through the flesh, the seams and the veins; v472c: the creases too)
        emi += a * vec3(1.0, 0.45, 0.6) * be * 0.22; thru = vec3(0.45, 0.1, 0.22) + vec3(0.6, 0.2, 0.0) * heat; }   // (v472c YB: the flesh flushing brighter on each beat)
      else if (sk == 2) { vec3 q = L; tex = q.xy * 3.0; float fz = q.z * 2.4 + 0.35 * vn(q.xy * 2.0), fo = sin(fz * 6.28318), m1 = vn(q.xy * 1.6 + sd), m2 = vn(q.xz * 3.0 + sd);   // (v472c YB: an atrium: mottled, folded (its folds bent into the normal), wet, light through it)
        a = mix(FB, FD, smoothstep(0.4, 0.85, m1) * 0.6); a = mix(a, FL, smoothstep(0.55, 0.9, m2) * 0.35); a = mix(a, WN, smoothstep(0.4, 1.0, -fo) * 0.4); occ *= 1.0 - smoothstep(0.5, 1.0, -fo) * 0.3;
        if (uLow < 0.5) { vec3 tZ = normalize(uM2 - n * dot(n, uM2)); n = normalize(n - tZ * cos(fz * 6.28318) * 0.35); }
        rg = 0.22; cc = 1.0; ssk = 1.1; thru = vec3(0.8, 0.2, 0.32) + vec3(0.5, 0.2, 0.0) * heat; emi += vec3(0.9, 0.35, 0.2) * heat * 0.25 + a * vec3(1.0, 0.45, 0.6) * be * 0.15; }
      else { tex = vec2(edge * 6.0, ao * 20.0) + L.xy; float rgv = smoothstep(0.1, 0.0, abs(fract(ao * 8.0) - 0.5) - 0.4); a = mix(FB, FD, 0.3 + 0.45 * vn(tex * 0.6 + sd)); a = mix(a, WN, rgv * 0.6); occ *= 1.0 - rgv * 0.3; rg = 0.24; cc = 1.0; thru = vec3(0.6, 0.15, 0.3); emi += vec3(0.9, 0.35, 0.2) * heat * 0.2; } }   // (v472c YB: the vessels' roots, hoses, tendons, sleeves in the same skin)
    if (id == 871) { met = 0.82; rg = 0.36; cc = 0.25; vec3 ST = vec3(0.33, 0.36, 0.45);
      if (sk == 0) { float th = edge * 6.28318, ce = abs(cos(th)), bvl = exp(-(ce - 0.93) * (ce - 0.93) / 0.003), br = vn(vec2(ao * 5.0, edge * 60.0) + sd), wr = smoothstep(0.45, 0.75, vn(vec2(ao * 70.0, edge * 6.0) + sd)) * smoothstep(0.6, 0.92, ce), gr = smoothstep(0.55, 0.8, vn(vec2(ao * 18.0, edge * 2.0) + sd + 7.0));   // (v472c YB: a strap: dark gunmetal brushed along it, machined edges catching a bright line, worn bright at its edges, grime in patches)
        tex = vec2(ao * 8.0, edge * 50.0); a = vec3(0.3, 0.31, 0.37) * (0.8 + 0.35 * br); a = mix(a, vec3(0.08, 0.06, 0.065), gr * 0.55); a = mix(a, vec3(0.75, 0.77, 0.84), max(bvl * 0.9, wr * 0.6));
        met = 0.85; rg = mix(0.3 + 0.1 * br, 0.12, max(bvl, wr)); rg = mix(rg, 0.62, gr * 0.6); cc = 0.12; spk += 0.05 + bvl * 0.4; emi += VIO * bvl * gl * 0.15; }
      else if (sk == 2) { vec3 q = L, wn = abs(normalize(vNL)) + vec3(1e-3); wn /= wn.x + wn.y + wn.z; tex = q.xz * 2.0;   // (v472c YB: a vessel's pipe: grey-violet paint chipped to bright steel (a dark lip round each chip), rust and soot, its underside dark)
        float t1 = vn(q.yz * 5.0) * wn.x + vn(q.xz * 5.0) * wn.y + vn(q.xy * 5.0) * wn.z, t2 = vn(q.yz * 0.7 + 3.0) * wn.x + vn(q.xz * 0.7 + 3.0) * wn.y + vn(q.xy * 0.7 + 3.0) * wn.z;
        float chip = smoothstep(0.74, 0.77, t1), cl2 = smoothstep(0.68, 0.74, t1) * (1.0 - chip), rust = smoothstep(0.58, 0.8, t2) * (1.0 - chip), und = 1.0 - smoothstep(-0.7, 0.25, hm);
        a = vec3(0.34, 0.35, 0.45) * (0.88 + 0.16 * t2); met = 0.3; rg = 0.32; cc = 0.4; a = mix(a, vec3(0.1, 0.09, 0.11), cl2 * 0.6);
        a = mix(a, vec3(0.4, 0.4, 0.44), chip); met = mix(met, 0.9, chip); rg = mix(rg, 0.42, chip); a = mix(a, vec3(0.24, 0.1, 0.05), rust * 0.7); rg = mix(rg, 0.75, rust); met = mix(met, 0.1, rust); cc *= 1.0 - rust;
        a = mix(a, vec3(0.05, 0.04, 0.05), und * 0.55); occ *= 1.0 - und * 0.35; spk += chip * 0.3 + 0.05; }
      else if (sk == 3) { vec3 q = L; float r = length(q.xy), an = atan(q.y, q.x); met = 0.94; cc = 0.35; tex = vec2(an * 6.0, q.z * 9.0);   // (v472b YB: 871.3 the lens's bronze bezel; v472c: its inner lip polished bright, its body hammered and darker)
        if (r < 0.995) { a = vec3(0.9, 0.62, 0.3) * (0.9 + 0.12 * vn(vec2(an * 40.0, r * 3.0))); rg = 0.12; spk += 0.8; }
        else { float ta = atan(q.z, r - 1.06), hd = 0.0, hdx = 0.0, hdy = 0.0;
          for (int i = 0; i < 3; i++) { if (i > 0 && uLow > 0.5) continue; vec2 c2 = vec2(an * 15.0, ta * 2.2) + (i == 1 ? vec2(0.08, 0.0) : i == 2 ? vec2(0.0, 0.08) : vec2(0.0)), ci = floor(c2), cf = fract(c2) - 0.5 + (vec2(hs(ci), hs(ci + 7.0)) - 0.5) * 0.4; float h = -exp(-dot(cf, cf) * 6.0); if (i == 0) hd = h; if (i == 1) hdx = h; if (i == 2) hdy = h; }
          if (uLow < 0.5) { vec3 tA = normalize(-uM0 * sin(an) + uM1 * cos(an)), tR = normalize(uM0 * cos(an) + uM1 * sin(an)), tT = -tR * sin(ta) + normalize(uM2) * cos(ta); tA = normalize(tA - n * dot(n, tA)); tT = normalize(tT - n * dot(n, tT)); n = normalize(n - (tA * (hdx - hd) + tT * (hdy - hd)) / 0.08 * 0.1); }
          float pat = vn(vec2(an * 3.0, ta) + sd); a = mix(vec3(0.5, 0.29, 0.11), vec3(0.3, 0.16, 0.06), smoothstep(0.3, 0.8, pat) * 0.7) * (0.85 - hd * 0.25); rg = 0.22 + 0.1 * pat; float lip = 1.0 - smoothstep(0.35, 0.6, abs(ta)); a = mix(a, vec3(0.92, 0.66, 0.34), lip * 0.8); rg = mix(rg, 0.12, lip); spk += 0.5 + lip; } }
      else if (sk == 4) { vec3 q = L; tex = q.xy * 4.0 + q.z; float g1 = vn(tex + sd), scr = pow(vn(vec2(q.x * 40.0 + q.z * 9.0, q.y * 3.0)), 12.0), wr = smoothstep(0.5, 1.0, edge) * smoothstep(0.4, 0.7, vn(q.xy * 9.0 + q.z * 5.0));   // (v472c YB: housings, collars, clamps: gunmetal, scratched, worn bright on the edges, grimy in the flats)
        a = vec3(0.19, 0.2, 0.25) * (0.8 + 0.3 * g1); a = mix(a, vec3(0.64, 0.66, 0.74), scr * 0.5 + wr * 0.7); a = mix(a, vec3(0.06, 0.045, 0.05), smoothstep(0.6, 0.85, vn(tex * 0.6 + 4.0)) * 0.5 * (1.0 - edge)); rg = mix(0.36, 0.15, clamp(wr + scr, 0.0, 1.0)); spk += wr * 0.8; occ *= 1.0 - smoothstep(-0.2, -0.8, hm) * 0.3; }
      else if (sk == 6) { a = vec3(0.64, 0.66, 0.74); rg = 0.12; met = 0.95; spk += 1.0; }   /* (v472c YB: rivets polished) */
      else { vec3 q = L; float front = smoothstep(0.85, 0.95, q.y), band = front * smoothstep(-0.05, 0.0, -q.z - 0.05) * smoothstep(-0.55, -0.45, q.z), str = step(0.5, fract((q.x - q.z) * 1.6)); a = mix(vec3(0.38, 0.42, 0.52), vec3(0.2, 0.22, 0.28), front);
        a = mix(a, mix(vec3(0.04, 0.04, 0.04), AMB * 0.9, str), band); rg = mix(0.34, 0.5, band); met = mix(0.82, 0.2, band); spk += 0.2; } }
    if (id == 872) { met = 1.0; a = vec3(0.92, 0.92, 0.97); rg = 0.06; cc = 0.3; float st = smoothstep(0.7, 0.9, vn(vec2(L.y * 30.0, L.x * 2.0) + sd)); a *= 1.0 - st * 0.25; spk += 0.6; chr = 0.85; }   /* (v472c YB: real chrome, the room's lights in it) */
    if (id == 873) { met = 0.0; float heat = clamp(uSpill, 0.0, 1.0); vec3 lp = L; a = mix(vec3(0.5, 0.25, 0.05), vec3(0.75, 0.42, 0.1), smoothstep(0.0, 0.4, lp.z)); rg = 0.05; cc = 1.4; thru = vec3(1.0, 0.55, 0.15) * 0.8;
      a *= 0.45; thru *= 0.4; emi += mix(AMB, vec3(1.0, 0.35, 0.15), heat) * (0.03 + 0.05 * gl) * (1.0 - ndv0 * 0.5); spk += 0.4;   // (v472b YB: dark glass, the iris seen through it)
      vec2 sq2 = vec2(lp.x, -lp.y) / 0.88; float rq = length(sq2), aq = atan(sq2.y, sq2.x), arc = exp(-(rq - 0.76) * (rq - 0.76) / 0.0012) * smoothstep(1.8, 2.05, aq) * (1.0 - smoothstep(2.6, 2.85, aq)), dt2 = exp(-dot(sq2 - vec2(0.4, 0.46), sq2 - vec2(0.4, 0.46)) / 0.003);
      emi += vec3(1.0, 0.96, 0.9) * (arc * 0.85 + dt2 * 1.1); cc = 1.6; }   // (v472c YB: the glass's reflections, as the 2D's: a curved streak upper left, a bright dot)
    if (id == 874) { if (sk == 2) { met = 0.7; a = vec3(0.2, 0.15, 0.12); rg = 0.3; float ed = smoothstep(0.004, 0.0, abs(L.z) - 0.008); a = mix(a, vec3(0.48, 0.38, 0.32), smoothstep(0.7, 1.0, edge) * 0.6); cc = 0.3; }
      else { float R = 0.02 + edge * 1.18, an = ao * 6.28318, ap = clamp(uKind, 0.0, 1.2), heat = clamp(uSpill, 0.0, 1.0), rot = uWear * 6.28318, a7 = 0.8975979;   // (v472c YB: the 2D's iris painted crisp: R in the disc's units: the aperture inside 0.78, the toothed amber ring to 0.95, the dark glass well under the bezel; uWear the blades' turn)
        vec3 HOT = mix(vec3(1.7, 1.15, 0.5), vec3(1.8, 0.6, 0.25), heat), AM2 = mix(AMB, vec3(1.0, 0.38, 0.12), heat); met = 0.55; rg = 0.36; cc = 0.4;
        if (R > 0.95) { a = vec3(0.05, 0.025, 0.015); emi += AM2 * exp(-(R - 0.95) * 30.0) * 0.4 * (0.6 + 0.4 * gl); rg = 0.2; }
        if (R > 0.78 && R <= 0.95) { float tk = smoothstep(0.32, 0.44, abs(fract(an * 32.0 / 6.28318) - 0.5)), lip = exp(-(R - 0.785) * (R - 0.785) / 0.0002) + exp(-(R - 0.945) * (R - 0.945) / 0.0002); a = vec3(0.1, 0.05, 0.02); emi += AM2 * (1.0 - tk * 0.75) * (0.9 + 0.6 * gl) * (0.8 + 0.2 * sin(R * 40.0)) + HOT * lip * 0.4; }
        if (R <= 0.78) { float rb = R / 0.78, ro = mix(0.16, 0.56, clamp(ap / 1.15, 0.0, 1.0)), aa = an - rot, rp = rb * cos(mod(aa, a7) - a7 * 0.5) / cos(a7 * 0.5);
          if (rp < ro) { float k = rp / ro; a = vec3(0.04, 0.02, 0.01); emi += mix(HOT * 1.3, AM2 * 0.9, k * k) * (0.85 + 0.5 * gl); }   // (the opening: a heptagon of hot amber)
          else { float s = fract(aa / a7 - log(rb / ro) * 0.85), ln2 = exp(-min(s, 1.0 - s) * min(s, 1.0 - s) / 0.0016), shade = 0.4 + 0.6 * s;   // (the blades: a spiral, each one shaded across, its edge a pale line)
            a = vec3(0.2, 0.11, 0.06) * shade; a = mix(a, vec3(0.85, 0.62, 0.36), ln2 * 0.85); emi += AM2 * (exp(-(rp - ro) * (rp - ro) / 0.0015) * 1.2 + 0.06 * shade) * (0.7 + 0.4 * gl) + AM2 * ln2 * 0.12; met = 0.7; rg = 0.3; } } } }
    if (id == 875) { float wr = smoothstep(0.55, 0.8, vn(L.xy * 14.0 + L.z * 9.0)); a = mix(vec3(0.62, 0.09, 0.07) * (0.85 + 0.2 * vn(L.xy * 9.0)), vec3(0.58, 0.58, 0.62), wr * 0.8); met = mix(0.15, 0.9, wr); rg = mix(0.38, 0.2, wr); cc = 0.4 * (1.0 - wr); spk += wr; }   /* (v472c YB: the valve's red paint worn to steel) */
    if (id == 876) { vec3 q = L; float top = smoothstep(0.08, 0.14, q.z), spot = step(0.8, hs(floor(q.xy * 5.0))) * top; a = mix(vec3(0.5, 0.2, 0.4), vec3(0.95, 0.55, 0.78), top); a = mix(a, vec3(1.0, 0.92, 0.96), spot * 0.7); thru = vec3(0.9, 0.35, 0.6) * 0.7; rg = 0.45; cc = 0.5; emi += vec3(0.85, 0.35, 0.65) * (0.1 + 0.15 * gl) * top; }
    if (id == 877) { if (sk == 4) { float k = clamp(uGlow, 0.0, 1.0); vec3 c = mix(vec3(0.03, 0.02, 0.03), mix(AMB * 1.4, vec3(1.8, 0.55, 0.18), clamp(uSpill, 0.0, 1.0)), k) * (0.85 + 0.15 * sin(tt * 11.0)); /* (v472b YB: blazing red-orange when it overheats) */ gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
      met = 0.75; rg = 0.36; a = sk == 2 ? vec3(0.29, 0.32, 0.41) : vec3(0.08, 0.05, 0.08); a = mix(a, vec3(0.68, 0.71, 0.8), smoothstep(0.6, 1.0, edge) * 0.4); }
    if (id == 878) { float al = ao, f = fract(al), rgv = smoothstep(0.08, 0.0, abs(f - 0.5) - 0.42); tex = vec2(edge * 8.0, al * 6.0); a = mix(vec3(0.27, 0.11, 0.25), vec3(0.45, 0.2, 0.42), vn(tex + sd) * 0.6); a *= 1.0 - rgv * 0.45; cvv += rgv * 0.3; rg = 0.3; cc = 0.85; thru = vec3(0.5, 0.15, 0.35);
      float nerve = exp(-(edge - 0.25) * (edge - 0.25) / 0.002) + exp(-(edge - 1.25) * (edge - 1.25) / 0.002), pz = exp(-(al / 6.0 - uSpill) * (al / 6.0 - uSpill) / 0.003) * step(0.01, uSpill) * step(uSpill, 0.99); emi += AMB * nerve * (0.15 + 1.4 * pz) * (0.5 + 0.5 * gl) + vec3(0.9, 0.35, 0.2) * clamp(uKind, 0.0, 1.0) * 0.2; }
    if (id == 879) { met = 0.6; rg = 0.45; cc = 0.15;
      if (sk == 2) { vec3 q = L; tex = q.xz; a = vec3(0.2, 0.17, 0.26) * (0.85 + 0.25 * vn(q.xz * 2.0)); float rv = smoothstep(0.1, 0.04, length(vec2(fract(q.z * 0.55) - 0.5, 0.0))) * smoothstep(0.0, 0.3, q.y + 20.2); a = mix(a, vec3(0.05, 0.04, 0.06), rv * 0.6); }
      else { float xu = edge * 56.0 - 28.0, zv = ao * 20.0, pr = floor(zv / 3.6), pc = floor((xu + hs(vec2(pr, 1.0)) * 3.0) / 4.6); vec2 g = vec2(xu, zv); tex = g;
        float sz = abs(fract(zv / 3.6) - 0.5) * 3.6, sx2 = abs(fract((xu + hs(vec2(pr, 1.0)) * 3.0) / 4.6) - 0.5) * 4.6, sd2 = min(1.8 - sz, 2.3 - sx2), h1 = hs(vec2(pr, pc)); a = mix(vec3(0.1, 0.07, 0.13), vec3(0.2, 0.15, 0.25), h1) * (0.8 + 0.3 * vn(g * 0.8));
        float seam = smoothstep(0.09, 0.0, sd2); a *= 1.0 - seam * 0.7; cvv += seam * 0.3; emi += VIO * smoothstep(0.05, 0.0, 1.8 - sz) * (0.25 + 0.75 * gl) * (0.6 + 0.4 * h1) * 0.8;
        a = mix(a, vec3(0.38, 0.33, 0.44), pow(vn(vec2(xu * 6.0, zv * 0.6)), 10.0) * 0.6); float rv = smoothstep(0.1, 0.05, length(vec2(fract(xu * 1.2) - 0.5, (sz - 1.55) * 3.0))); a = mix(a, vec3(0.03, 0.02, 0.04), rv * 0.7); } a *= 0.7; }   /* (v472c YB: the wall darker, so the heart stands out) */
    /*<YB-YUG-MAT-880>*/
    // ---- the shared light: key with soft shadows, the arena's sky above and its floor's bounce below, reflections of both, metal, a clear coat, glints, the rim from behind
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0) * oSH * shd, wrap = max(0.0, (ndl0 + 0.5) / 1.5) * mix(1.0, oSH * shd, 0.7); hm = dot(n, uUP);   /* (v472c YB: shd) */
    vec3 key = uAmb, sky = id < 860 ? vec3(0.1, 0.08, 0.17) : id < 870 ? vec3(0.08, 0.13, 0.2) : vec3(0.15, 0.07, 0.13), gnd = id < 860 ? vec3(0.3, 0.3, 0.38) : id < 870 ? vec3(0.1, 0.34, 0.36) : vec3(0.36, 0.17, 0.22);
    vec3 ambC = mix(gnd, sky, 0.5 + 0.5 * hm) * (0.5 + 0.5 * occ);
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP);
    vec3 envC = mix(gnd * 0.55, sky * 1.5 + uRim * 0.06, smoothstep(-0.3, 0.45, ru)) + uRim * 0.14 * smoothstep(0.15, 0.5, ru) * (1.0 - smoothstep(0.65, 0.92, ru)) / (1.0 + rg * 4.0) + key * 0.9 * smoothstep(0.85, 0.97, dot(rr, uLS)) / (1.0 + rg * 5.0);
    vec3 F0 = mix(vec3(0.04), a, met), Fr = F0 + (1.0 - F0) * frs * (1.0 - rg * 0.6);
    vec3 col = a * (1.0 - met * 0.82) * (mix(ndl, wrap, 0.35) * key + ambC) + envC * Fr * occ * (0.55 + met * 0.95) / (1.0 + rg * 1.2) + spec * key * mix(vec3(0.07), F0 * 1.5, met);
    col += thru * (0.35 * (1.0 - ndl) + 0.3 * max(0.0, -ndl0) + 0.25 * max(0.0, dot(n, uLR))) * key * (0.6 + 0.4 * occ);   // (light through the membranes, the flesh, the glass)
    if (cc > 0.0) { vec3 film = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + ndv0 * 1.4 + vn(tex * 0.3) * 0.8)); col += cc * (pow(nh, 140.0) * 0.8 * ndl * key + (0.04 + 0.96 * frs) * envC * 0.55 * mix(vec3(1.0), film, met * 0.6)) * occ; }   // (the wet coat; on the hull an oily film)
    if (spk > 0.0 && uLow < 0.5) col += vec3(1.0, 0.98, 1.05) * pow(vn(tex * 9.0 + sd), 24.0) * 2.2 * spk * max(0.0, ndl0 + 0.2);
    /* (v472c YB) light under the skin: a red band at the terminator, the thin edges glowing warm; a broad wet sheen and the softbox's stripe; chrome mirroring the room */
    if (ssk > 0.0) col += ssk * a * vec3(1.0, 0.34, 0.42) * (max(0.0, wrap - ndl) * 1.4 * key + pow(1.0 - ndv0, 2.2) * (key * 0.35 + uRim * 0.45)) * (0.5 + 0.5 * occ);
    if (shb > 0.0) { float sbx = dot(rr, uLS); col += shb * key * (pow(nh, 14.0) * 0.16 * ndl + smoothstep(0.82, 0.93, sbx) * (1.0 - smoothstep(0.975, 1.0, sbx)) * 0.32) * occ; }
    if (chr > 0.0) { vec3 cen = mix(vec3(0.05, 0.02, 0.04), vec3(0.75, 0.26, 0.52), smoothstep(-0.25, 0.15, rr.z)) * (1.0 - smoothstep(0.35, 0.9, rr.z) * 0.7) + vec3(1.7, 1.15, 0.55) * exp(-(rr.x - 0.45) * (rr.x - 0.45) / 0.004) + vec3(0.9, 0.6, 1.3) * exp(-(rr.x + 0.6) * (rr.x + 0.6) / 0.01) * 0.6;
      col = mix(col, cen * a + spec * key, chr); }
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * (id == 850 ? 0.3 : 0.65) * occ + a * max(0.0, -hm) * gnd * 0.5 * occ;   // (the rim from behind; the floor's light bounced up under it; v472b YB: the hull's rim light toned down)
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    col += emi * (1.0 - dead * 0.85) + vec3(1.0, 0.98, 0.95) * fl2 * (0.22 + 0.45 * pow(1.0 - ndv0, 2.0));
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.8, 0.78, 0.86) * 0.7, dead * 0.75); }
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</YB-YUG-MAT>*/
  /*<AH-AHU-MAT ids 770..789 (v470b AH: 20z6a-ahuul-gl.js, Ahuul the White Horizon rebuilt from scratch). Lit by its own pass in the Broad Summit's light (AUR3 'summit': the key's colour in uAmb, the aurora's green rim in uRim; the night's navy above, the snow's light below). Every pattern from the surface's own coordinates (vA), never the moving position. 770 the hide (vA.y round it: (a + pi) / 2pi, a the angle from the belly's middle; vA.z its place s from the snout 0 to the tail 1): a navy back mottled, frost freckles, rake scars, the countershaded border, the white belly speckled, the pleats' grooves, the mouth and its lip, the eye bands' sockets and the vents' light under the skin (uKind the eyes' strength, uSpill the vents' flare), the bared throat (uGlow), aurora drift, chin rime; a wet clear coat; 770.2 a tubercle (vA.y its height). 771 a fin (vA.y round its section, 0..0.5 over the top from the leading edge, 0.5..1 back beneath; vA.z along it, 0 the root .. 1 the tips): navy root to pale ice, three bones, membrane with veins and light through it, a white scalloped leading edge; uGlow the lifted fin's edge. 772 the fluke (vA.y as a fin's, vA.z across 0..1): navy above, white with navy marks beneath. 773 ice (a crystal: vA.y its facet edge, vA.z 4 x its copy + 1 - its place along): blue root to clear tip, bright facet rims, light running down the ridge, aurora green rising inside by uGlow; .2 a rime shard. 774 a barnacle (.0 the shell, .2 its rim, .4 inside; vA.y up it, vA.z round). 775 a lens (copies 0..13 the eye lights by uGlow, 14..19 the tendrils' tips by uSpill). 776 a vent (vA.y 0 the slit's core .. 1 its edge; copy 0..9: a wave from head to tail, uGlow its flare). 777 a tendril (vA.z 4 x its index + along it; seen through, light pulses running down). uGlow2 a blow's flash, uFx the death's fade, uWear the part's seed>*/
  else if (id >= 770 && id <= 789) {
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, gl = clamp(uGlow, 0.0, 3.0), dead = clamp(uFx, 0.0, 1.0), fl2 = clamp(uGlow2, 0.0, 1.0), sd = uWear * 17.0;
    vec3 GRN = vec3(0.3, 1.0, 0.68), GRH = vec3(0.72, 1.18, 0.95);
    float inst = floor((ao + 0.01) * 0.25), loc = ao - inst * 4.0;
    // ---- the lights: emissive
    if (id == 775) { float lv; if (inst < 13.5) { float i = mod(inst, 7.0), sg = inst < 6.5 ? 1.0 : -1.0; lv = gl * (0.7 + 0.3 * sin(tt * 3.0 + i * 0.9 + sg)); } else lv = (0.6 + 0.3 * sin(tt * 2.0 + inst - 14.0)) * (1.0 + 0.5 * uSpill);
      vec3 c = mix(GRN * 0.85, vec3(1.4, 1.65, 1.5), pow(ndv0, 2.2)) * (0.3 + 0.95 * lv) + GRH * pow(1.0 - ndv0, 2.0) * 0.35 * lv;
      c += vec3(1.0) * fl2 * 0.25; c = mix(c, vec3(0.06, 0.07, 0.08), dead * 0.85);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    float vlv = 0.0; if (id == 776) vlv = 0.35 + 0.65 * max(0.0, sin(tt * 1.5 - mod(inst, 5.0) * 0.85)) + gl;
    if (id == 776 && edge < 0.56) { float core = 1.0 - smoothstep(0.1, 0.54, edge), hot = exp(-edge * edge * 50.0);
      vec3 c = mix(vec3(0.015, 0.07, 0.08), GRN * (0.45 + 0.9 * vlv), core) + GRH * hot * vlv * 0.85; c += vec3(1.0) * fl2 * 0.2; c = mix(c, vec3(0.05, 0.06, 0.07), dead * 0.85);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    // ---- the solid ones
    vec3 a = vec3(0.5), emi = vec3(0.0), thru = vec3(0.0); float rg = 0.5, cc = 0.0, cvv = 0.0, occ = 1.0, spk = 0.0; vec2 tex = vec2(edge * 13.0, ao * 7.0);
    if (id == 770 && sk == 0) { float s = ao, aa = edge * 6.28318 - 3.14159, ph = aa - 1.5708, q = atan(sin(ph), abs(cos(ph))), rs = 2.1 * sqrt(clamp(s / 0.07, 0.02, 1.0)) * (1.0 - 0.72 * smoothstep(0.55, 1.0, s)); vec2 mm = vec2(s * 20.0, abs(aa) * rs + 0.37); tex = mm;
      float mot = vn(mm * 0.8 + sd), mot2 = vn(mm * 2.6 + 7.0), fine = vn(mm * 13.0 + 3.0);
      float nz2 = smoothstep(0.03, 0.12, s), lim = mix(-0.14, -0.46, smoothstep(0.1, 0.22, s)) - 0.55 * (1.0 - smoothstep(0.012, 0.05, s)) + (0.26 * (vn(mm * vec2(0.5, 1.1) + 11.0) - 0.5) + 0.1 * (mot2 - 0.5)) * nz2;
      float belly = smoothstep(lim + 0.05, lim - 0.05, q) * smoothstep(0.0, 0.01, s);
      float blot = smoothstep(0.7, 0.76, vn(mm * vec2(0.65, 1.4) + 21.0)) * smoothstep(lim + 0.45, lim + 0.12, q) * nz2 * smoothstep(0.25, 0.35, s);
      float isl = smoothstep(0.74, 0.8, vn(mm * vec2(0.9, 1.6) + 33.0)) * smoothstep(lim - 0.1, lim - 0.5, q) * smoothstep(0.42, 0.5, s);
      belly = clamp(max(belly, blot * 0.9) - isl * 0.85, 0.0, 1.0);
      // the navy back: mottled, frost freckles, a few pale rake scars
      vec3 nav = mix(vec3(0.05, 0.11, 0.24), vec3(0.1, 0.2, 0.37), mot) * (0.88 + 0.24 * mot2);
      vec2 cg = mm * 5.0, ci = floor(cg), cf = fract(cg) - 0.5; float h1 = hs(ci + sd);
      float frk = step(0.72, h1) * smoothstep(0.2 + 0.12 * hs(ci + 1.7), 0.04, length(cf - (vec2(hs(ci + 3.1), hs(ci + 5.7)) - 0.5) * 0.5));
      nav = mix(nav, vec3(0.3, 0.44, 0.58), frk * 0.32);
            vec3 wht = vec3(0.86, 0.9, 0.93) * (0.93 + 0.07 * fine); float dk = step(0.9, hs(floor(mm * 7.0) + 9.0)) * smoothstep(0.28, 0.0, length(fract(mm * 7.0) - 0.5)); wht *= 1.0 - dk * 0.35;
      a = mix(nav, wht, belly);
      // the pleats' grooves (the mesh cuts them; the same lattice: 14 across +-1 radian)
      float pe = smoothstep(0.012, 0.042, s) * (1.0 - smoothstep(0.3, 0.42, s)) * (1.0 - smoothstep(0.78, 1.02, abs(aa))), pc = cos(6.28318 * (aa + 1.0) * 7.0);
      float gp = pow(0.5 - 0.5 * pc, 7.0) * pe, rid = pow(0.5 + 0.5 * pc, 3.0) * pe;
      a = mix(a, vec3(0.32, 0.4, 0.5) * (0.85 + 0.15 * fine), gp * 0.75); a *= 1.0 + rid * 0.05; cvv += gp * 0.55;
      // the mouth's line and its lip
      float phm = -0.34 - max(0.0, s - 0.15) * 9.0, me = smoothstep(0.004, 0.02, s) * (1.0 - smoothstep(0.18, 0.205, s)), dq = q - phm;
      float mouth = smoothstep(0.03, 0.008, abs(dq)) * me, lip = smoothstep(0.03, 0.0, abs(dq - 0.05)) * me;
      a = mix(a, vec3(0.008, 0.015, 0.03), mouth); cvv += mouth * 0.6; a = mix(a, vec3(0.4, 0.52, 0.64), lip * 0.18 * smoothstep(0.03, 0.06, s));
      // the eye bands' sockets, their light under the skin
      float eg = 0.0, er = 0.0; if (s > 0.1 && s < 0.22) { float sg = cos(ph) > 0.0 ? 1.0 : -1.0; for (int i = 0; i < 7; i++) { float fi = float(i), es = 0.128 + fi * 0.005 + fi * fi * 0.0014, eq = 0.36 - fi * 0.16, d = length(vec2((s - es) * 20.0, (q - eq) * 1.75)), e1 = (d - 0.15) / 0.035;
          eg += exp(-d * d * 12.0) * (0.7 + 0.3 * sin(tt * 3.0 + fi * 0.9 + sg)); er += exp(-e1 * e1); } }
      a = mix(a, vec3(0.01, 0.03, 0.05), clamp(er, 0.0, 1.0) * 0.7); emi += GRN * eg * 0.5 * uKind; thru += GRN * eg * 0.15 * uKind;
      // the vents' light under the skin, in a wave from head to tail
      float vg = 0.0; if (s > 0.24 && s < 0.62) { for (int i = 0; i < 5; i++) { float fi = float(i), lv = 0.35 + 0.65 * max(0.0, sin(tt * 1.5 - fi * 0.85)) + uSpill; vec2 dd = vec2((s - 0.3 - fi * 0.065) * 20.0 / 0.6, (q - 0.62) * 2.3 / 0.32); vg += exp(-dot(dd, dd) * 0.8) * lv; } }
      emi += GRN * vg * 0.26; thru += GRN * vg * 0.1;
      // the bared throat lit mint from inside, brightest down its grooves
      float te = smoothstep(0.46, 0.1, s) * smoothstep(0.0, 0.03, s);
      a = mix(a, vec3(0.5, 0.86, 0.74), belly * te * min(1.0, gl) * 0.65); emi += GRN * belly * te * gl * 0.55 + GRH * gp * te * gl * 1.6 + GRN * rid * te * gl * 0.25;
      // aurora light drifting along the back; rime on the chin
      float st2 = pow(vn(vec2(aa * 2.0 + tt * 0.05, s * 30.0 - tt * 0.3) + 5.0), 6.0) * (1.0 - belly); emi += GRN * st2 * 0.07;
      float crust = smoothstep(0.62, 0.7, vn(mm * 2.6 + 50.0)) * (1.0 - smoothstep(0.05, 0.11, s)) * smoothstep(-0.15, -0.45, q); a = mix(a, vec3(0.8, 0.86, 0.9) * (0.85 + 0.15 * fine), crust * 0.9);
      rg = mix(0.3, 0.5, belly); rg = mix(rg, 0.8, crust); cc = mix(0.8, 0.25, belly) * (1.0 - crust); thru += vec3(0.22, 0.3, 0.36) * belly; spk += (1.0 - belly) * 0.12 + crust * 1.5;
      if (uLow < 0.5) n = normalize(n + (vec3(vn(mm * 6.0 + sd), vn(mm * 6.0 + 3.3), vn(mm * 6.0 + 7.7)) - 0.5) * 0.05 + (vec3(vn(mm * 21.0), vn(mm * 21.0 + 2.2), vn(mm * 21.0 + 5.1)) - 0.5) * (0.05 + crust * 0.25)); }
    else if (id == 770 || id == 776) { vec2 mt = vec2(loc * 9.0, edge * 3.0 + inst * 1.7); tex = mt; float w = vn(mt * 2.0 + sd);
      a = vec3(0.09, 0.18, 0.34) * (0.85 + 0.3 * w); rg = 0.36; cc = 0.55;
      if (id == 770) { float cap = smoothstep(0.7, 1.0, edge); a = mix(a, vec3(0.62, 0.74, 0.85), cap * 0.3); spk += cap * 0.5; rg = 0.55; cc = 0.15; }   // (a tubercle, a little frost on its top)
      else { float lipL = 1.0 - smoothstep(0.55, 0.85, edge); emi += GRN * lipL * 0.35 * vlv; thru += GRN * lipL * 0.2 * vlv; a = mix(a, vec3(0.02, 0.05, 0.08), lipL * 0.5); } }   // (a vent's lip, its light spilling over)
    else if (id == 771) { float v = edge, t = clamp(ao, 0.0, 1.06), w = 0.5 - 0.5 * cos(6.28318 * v), up = step(v, 0.5); tex = vec2(t * 24.0, w * 9.0);
      float bone = 0.0, sh = 0.0, st = clamp(t, 0.0, 1.0), se = st * st * (3.0 - 2.0 * st); for (int k = 0; k < 3; k++) { float r0 = k == 0 ? 0.17 : k == 1 ? 0.3 : 0.43, r1 = k == 0 ? 0.14 : k == 1 ? 0.488 : 0.835, dw = abs(w - mix(r0, r1, se)), e2 = (dw - 0.055) / 0.02; bone = max(bone, exp(-dw * dw / 0.0009)); sh = max(sh, exp(-e2 * e2)); }
      bone *= smoothstep(0.02, 0.1, t); sh *= smoothstep(0.02, 0.1, t);
      float lead = smoothstep(0.12, 0.0, w), memb = smoothstep(0.5, 0.88, w) * (1.0 - bone), mo = vn(tex * 0.5 + sd), fk = smoothstep(0.66, 0.72, vn(tex + sd * 2.0));
      vec3 top = mix(vec3(0.1, 0.2, 0.37), vec3(0.74, 0.84, 0.91) * (0.94 + 0.08 * mo), smoothstep(0.03, 0.26, t)); top = mix(top, vec3(0.5, 0.64, 0.78), fk * 0.25 * smoothstep(0.1, 0.5, t));
      top = mix(top, vec3(0.8, 0.9, 0.96), bone * 0.4 * smoothstep(0.1, 0.3, t)); vec3 bot = vec3(0.87, 0.91, 0.94) * (0.94 + 0.06 * mo);
      a = mix(bot, top, up); a = mix(a, vec3(0.93, 0.96, 0.98), lead * 0.6); a *= 1.0 - sh * 0.1;
      float vein = smoothstep(0.06, 0.0, abs(fract(t * 16.0 + w * 2.5) - 0.5) - 0.44) * memb; a *= 1.0 - vein * 0.08;
      rg = mix(0.36, 0.28, bone); cc = 0.5 + 0.2 * bone; thru = vec3(0.32, 0.58, 0.72) * (0.15 + 0.85 * memb) * 0.9; cvv += sh * 0.3; spk += lead * 0.6 + 0.15;
      emi += GRH * lead * gl * 0.9 + GRN * bone * gl * 0.4 + GRN * memb * gl * 0.08; }
    else if (id == 772) { float v = edge, xa = ao * 2.0 - 1.0, w = 0.5 - 0.5 * cos(6.28318 * v), up = step(v, 0.5); tex = vec2(xa * 14.0, w * 5.0);
      float mo = vn(tex * 0.45 + sd), mo2 = vn(tex * 1.6 + 3.0);
      vec3 top = mix(vec3(0.04, 0.09, 0.19), vec3(0.085, 0.17, 0.31), mo) * (0.9 + 0.2 * mo2);
      float mk = smoothstep(0.55, 0.6, vn(vec2(xa * 4.5, w * 2.6) + sd * 2.0 + 4.0)) * (1.0 - smoothstep(0.75, 0.95, abs(xa))), edB = smoothstep(0.82, 0.98, w);
      vec3 bot = mix(vec3(0.88, 0.92, 0.94) * (0.94 + 0.06 * mo2), vec3(0.06, 0.12, 0.24), max(mk, edB * 0.9));
      a = mix(bot, top, up); a = mix(a, vec3(0.85, 0.9, 0.94), smoothstep(0.95, 1.0, abs(xa)) * 0.4);
      rg = 0.32; cc = mix(0.4, 0.75, up); thru = vec3(0.2, 0.3, 0.4) * (1.0 - up) * 0.4; spk += 0.2; }
    else if (id == 773) { float tip = clamp(1.0 - loc, 0.0, 1.0), rim = smoothstep(0.7, 1.0, edge); tex = vec2(edge * 5.0 + inst * 3.1, tip * 4.0);
      if (sk == 2) { a = mix(vec3(0.84, 0.93, 1.0), vec3(1.0), rim * 0.6); thru = vec3(0.4, 0.7, 1.0) * 0.5; rg = 0.12; cc = 1.0; spk += 1.5; emi += vec3(0.4, 0.6, 0.8) * 0.05; }
      else { a = mix(vec3(0.16, 0.36, 0.62), vec3(0.82, 0.93, 1.0), pow(tip, 0.75)) * (0.9 + 0.15 * vn(tex * 2.0)); thru = mix(vec3(0.2, 0.45, 0.85), vec3(0.6, 0.85, 1.1), tip) * 0.75; rg = 0.06; cc = 1.3;
        a = mix(a, vec3(0.95, 0.99, 1.0), rim * 0.75);
        float run = pow(max(0.0, sin(tt * 1.2 - inst * 0.55)), 12.0), crk = smoothstep(0.035, 0.0, abs(fract(edge * 2.3 + tip * 3.0 + inst * 0.37) - 0.5) - 0.45) * (1.0 - rim);
        emi += vec3(0.25, 0.55, 0.85) * (0.06 + 0.06 * tip) + vec3(0.9, 1.0, 1.15) * rim * (0.08 + 0.5 * run) + vec3(0.9, 1.0, 1.1) * run * tip * 0.35 + GRN * gl * 0.35 * (1.0 - tip) * (0.7 + 0.3 * sin(tt * 2.0 + inst)) + vec3(0.6, 0.85, 1.1) * crk * 0.25;
        spk += 0.6; } }
    else if (id == 774) { tex = vec2(loc * 12.0, edge * 4.0 + inst); float pl = smoothstep(0.1, 0.0, abs(fract(loc * 6.0 + inst * 0.3) - 0.5) - 0.4), g = vn(tex * 3.0 + sd);
      if (sk == 4) { a = vec3(0.03, 0.045, 0.07); rg = 0.5; cvv += 0.4; }
      else { a = mix(vec3(0.72, 0.75, 0.78), vec3(0.88, 0.9, 0.9), g) * (1.0 - pl * 0.3); if (sk == 2) a = vec3(0.9, 0.92, 0.93); rg = 0.78; cc = 0.1; cvv += pl * 0.2; spk += 0.8; a = mix(a, vec3(0.88, 0.94, 1.0), smoothstep(0.55, 0.9, hm) * 0.4); } }
    else if (id == 777) { float al = clamp(loc, 0.0, 1.0), pul = pow(max(0.0, sin(al * 11.0 - tt * 4.0 + inst * 1.3)), 8.0), pu2 = 0.6 + 0.3 * sin(tt * 2.0 + inst); tex = vec2(edge * 6.0, al * 20.0 + inst * 7.0);
      a = vec3(0.62, 0.86, 0.8); thru = vec3(0.3, 0.75, 0.58) * 0.9; rg = 0.3; cc = 0.7;
      emi += GRN * (0.1 + 0.55 * al * al) * pu2 * gl + GRH * pul * 0.55 * gl + GRH * pow(ndv0, 3.0) * 0.12 * gl; }
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0) * oSH, wrap = max(0.0, (ndl0 + 0.5) / 1.5) * mix(1.0, oSH, 0.7); hm = dot(n, uUP);
    vec3 key = uAmb, sky = vec3(0.12, 0.18, 0.32) + uRim * 0.04, gnd = vec3(0.48, 0.56, 0.67);   // (the night's navy above, the snow's light below)
    vec3 ambC = mix(gnd, sky, 0.5 + 0.5 * hm) * (0.5 + 0.5 * occ);
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, frs = pow(1.0 - max(0.0, dot(n, uV)), 5.0);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP);
    vec3 envC = mix(gnd * 0.42, mix(vec3(0.28, 0.36, 0.48), sky * 1.3, smoothstep(0.04, 0.55, ru)), smoothstep(-0.25, 0.06, ru)) + GRN * 0.16 * smoothstep(0.28, 0.48, ru) * (1.0 - smoothstep(0.6, 0.85, ru)) / (1.0 + rg * 4.0) + key * 0.8 * smoothstep(0.86, 0.97, dot(rr, uLS)) / (1.0 + rg * 5.0);   // (the snow below the horizon, the pale horizon, the night, the aurora's band)
    vec3 col = a * (mix(ndl, wrap, 0.4) * key + ambC) + envC * (0.75 / (1.0 + rg * 2.5)) * occ * (0.05 + 0.95 * frs * (1.0 - rg * 0.6)) + spec * key * 0.07;
    col += thru * (0.35 * (1.0 - ndl) + 0.3 * max(0.0, -ndl0) + 0.2 * max(0.0, dot(n, uLR))) * key * (0.6 + 0.4 * occ);   // (light through the belly, the membranes, the ice; the glow under the skin)
    if (cc > 0.0) col += cc * (pow(nh, 110.0) * 0.7 * ndl * key + (0.04 + 0.96 * frs) * envC * 0.5) * occ;   // (the wet coat)
    if (spk > 0.0 && uLow < 0.5) col += vec3(1.0, 1.0, 1.1) * pow(vn(tex * 9.0 + sd), 24.0) * 2.6 * spk * max(0.0, ndl0 + 0.2);   // (rime glints)
    col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.8 * occ + pow(1.0 - ndv0, 3.0) * max(0.0, hm) * vec3(0.3, 0.45, 0.66) * 0.35 * occ;   // (the aurora's rim from the sky behind; the sky's own above)
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    col += emi * (1.0 - dead * 0.85) + vec3(1.0, 0.98, 0.95) * fl2 * (0.22 + 0.45 * pow(1.0 - ndv0, 2.0));
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.8, 0.84, 0.9) * 0.75, dead * 0.75); }
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha, uAlpha); return; }
  /*</AH-AHU-MAT>*/
  /*<DA-SARRUKH-MAT ids 340..349 (v433 DA: 20y1-sarrukh-gl.js, Sarrukh the Bloom Serpent)>*/
  else if (id >= 340 && id <= 349) {   // ---- (v433 DA) Sarrukh the Bloom Serpent (Rift 03's first boss, 20y1): 340 its scales (a body slice: vA.y its place along the body, 0 the neck .. 1 the tail; its own normal NL.z the back (+) or the belly (-): bone-and-ochre scales in rows, darker saddles, pale belly scutes, cyan veins down the back pulsing toward the tail by uGlow; uSpill sand dusting it), 341 a fin's bone membrane (vA.y root..tip, vA.z across: cyan rays), 342 basalt (dark, glassy, vesicled; its root lit cyan by uGlow: 342 a dorsal plate (its own z its height), 342.1 a sepal and 342.3 the fluke (vA.y along), 342.2 a Resonator Spire's needle (resonance bands; uKind its cracks 0..1)), 343 bone, 344 an outer petal (a thick blade: vA.y along it, vA.z 0..1 across its outer face, 2 + across its inner: bone outside, rose within, a cyan rim; uKind the bloom), 345 an inner petal (amber to rose), 346 the heart (dark wet rose, veins lit by uGlow), 347 the orb (cyan-white light; uKind 1 flickering), 348 steel (a blade: vA.y 1 at its cutting edge, lit cyan (uKind 0) or amber (1) by uGlow), 349 sand (349 a lip round where it goes in, 349.1 the wake's hump and ridges: vA.y 0 at the hole or the crest .. 1 at the rim, where it fades into the floor; uGlow cyan from under it). uGlow2 a blow's flash, uFx dead (ashen), uWear the part's seed. Its light: a low amber dusk sun, the violet sky above, the sand's warm bounce below, a cyan rim
    int sk = int((vA.x - float(id)) * 10.0 + 0.5);
    float ndv0 = max(0.0, dot(n, uV)), hm = dot(n, uUP), tt = uTime, sd = uWear * 17.0, dead = clamp(uFx, 0.0, 1.0), gl = clamp(uGlow, 0.0, 3.0), fa = 1.0;
    vec3 CY = vec3(0.32, 1.0, 1.1);
    float w1 = vn(L.xy * 3.1 + L.z * 1.9 + sd), w2 = vn(L.yz * 8.0 + L.x * 4.0 + sd * 0.7), w3 = vn(L.xz * 23.0 + L.y * 11.0 + sd);
    if (id == 347) { vec3 p = normalize(L); float swl = vn(p.xy * 3.0 + vec2(tt * 0.7, -tt * 0.5) + p.z * 2.0), fl = mix(1.0, 0.55 + 0.45 * abs(sin(tt * 13.0) * sin(tt * 5.3 + 1.0)), clamp(uKind, 0.0, 1.0));
      vec3 hq = normalize(uLK + uV), c = mix(CY * 0.9, vec3(1.5, 1.85, 1.85), pow(ndv0, 1.6) * (0.6 + 0.4 * swl)) * (0.35 + 0.75 * gl) * fl + vec3(1.0) * pow(max(0.0, dot(n, hq)), 90.0) * 1.5;
      c = mix(c, vec3(0.09, 0.11, 0.12) * (0.6 + 0.6 * ndv0) + vec3(0.6) * pow(max(0.0, dot(n, hq)), 60.0), dead);
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    vec3 a = vec3(0.1), emi = vec3(0.0), thru = vec3(0.0), F0m = vec3(0.04); float rg = 0.6, cvv = 0.0, cc = 0.0, occ = 1.0, met = 0.0;
    if (id == 340 && sk == 2) {   // (v433 DA detail) the head's large plates: cells over its own surface, seams dark, each plate domed and edged bright
      vec2 hp = vec2(L.x * 4.2, atan(L.z + 0.2, L.y) * 2.2 + L.x * 0.6); vec2 hi = floor(hp), hf = fract(hp); float d1 = 9.0, d2 = 9.0; vec2 hc = vec2(0.0);
      for (int ii = -1; ii <= 1; ii++) for (int jj = -1; jj <= 1; jj++) { vec2 g = vec2(float(ii), float(jj)), o = vec2(fract(sin(dot(hi + g, vec2(41.3, 289.1))) * 43758.5), fract(sin(dot(hi + g, vec2(127.7, 61.9))) * 24634.6)) * 0.8 + 0.1, dd = g + o - hf; float l = dot(dd, dd); if (l < d1) { d2 = d1; d1 = l; hc = hi + g; } else if (l < d2) d2 = l; }
      float seam = 1.0 - smoothstep(0.02, 0.09, sqrt(d2) - sqrt(d1)), hv = fract(sin(dot(hc, vec2(12.9898, 78.233))) * 43758.5453), dome = 1.0 - sqrt(d1);
      a = mix(vec3(0.3, 0.2, 0.12), vec3(0.78, 0.64, 0.42), 0.25 + 0.5 * hv + 0.25 * smoothstep(0.0, 0.5, L.z)) * (0.75 + 0.35 * dome); a *= 1.0 - 0.75 * seam; cvv += seam * 0.6; rg = 0.4; cc = 0.5 * (1.0 - seam);
      emi += CY * seam * gl * 0.25 * smoothstep(0.2, 0.5, L.z); }
    else if (id == 340) { float s = clamp(edge, 0.0, 1.0), bk = NL.z, an = atan(NL.z, NL.y), adn = abs(an - 1.5708);
      vec3 TA = normalize(uM0), TR = normalize(-sin(an) * uM1 + cos(an) * uM2);   // (along the body toward the head; round it)
      float bel = smoothstep(-0.2, -0.45, bk), dor = 1.0 - smoothstep(0.3, 0.36, adn);
      // flank scales: staggered rows of keeled scales, each overlapping the next like shingles (it rises toward its free edge, toward the tail)
      vec2 q = vec2(s * 82.0, an * 4.456); float row = floor(q.x); q.y += mod(row, 2.0) * 0.5;
      if (dor > 0.5) q = vec2(s * 44.0 + 0.5, (an - 1.5708) / 0.66 + 0.5);   // (a row of large plates down the spine)
      if (bel > 0.5) q = vec2(s * 46.0, 0.5);   // (the belly: broad scutes across it)
      vec2 ci = floor(q), cf = fract(q); float ey = cf.y - 0.5, eg = 0.7 + 0.28 * sqrt(max(0.0, 1.0 - 4.0 * ey * ey)), fu = cf.x;
      if (bel > 0.5) eg = 0.86;
      float ins = 1.0 - smoothstep(eg - 0.03, eg + 0.015, fu), h = ins * fu / eg + (1.0 - ins) * 0.12 * (fu - eg) / max(0.02, 1.0 - eg), gap = exp(-pow((fu - eg) / 0.03, 2.0)), sheen = smoothstep(eg - 0.16, eg - 0.03, fu) * ins;
      float keel = exp(-pow(ey / 0.07, 2.0)) * ins * (1.0 - bel) * smoothstep(0.1, 0.5, fu), hv = fract(sin(dot(ci, vec2(12.9898, 78.233))) * 43758.5453);
      if (uLow < 0.5) n = normalize(n + TA * (0.42 * ins - 0.25 * gap) * (bel > 0.5 ? 0.6 : 1.0) + TR * (-sign(ey) * keel * 0.35 + ey * 0.35 * ins * (1.0 - bel)));
      // colour: ochre and bone scales, diagonal saddles wrapping down the flanks (dark umber, a pale rim), the spine's plates darker, the belly pale
      float dg = sin(s * 6.2832 * 8.0 + an * 1.7 + 0.8 * (w1 - 0.5) + sd), sad = smoothstep(0.15, 0.4, dg) * (1.0 - bel), srm = exp(-pow((dg - 0.08) / 0.09, 2.0)) * (1.0 - bel);
      vec3 sca = mix(vec3(0.58, 0.42, 0.21), vec3(0.88, 0.74, 0.49), 0.35 + 0.45 * hv + 0.2 * (w1 - 0.5));
      sca = mix(sca, vec3(0.27, 0.15, 0.09) * (0.8 + 0.4 * hv), sad * 0.8); sca = mix(sca, vec3(0.95, 0.88, 0.7), srm * 0.55); sca = mix(sca, vec3(0.32, 0.24, 0.18) * (0.85 + 0.3 * hv), dor * 0.65);
      vec3 bc = mix(vec3(0.96, 0.9, 0.74), vec3(0.84, 0.72, 0.5), 0.35 * w2);
      a = mix(sca, bc, bel) * (0.62 + 0.38 * h) * (1.0 - 0.55 * gap); cvv += gap * 0.7 + (1.0 - h) * 0.25;
      a *= 1.0 - 0.45 * exp(-pow((bk + 0.32) / 0.06, 2.0));   // (the seam between the flank and the belly)
      rg = mix(0.38, 0.5, bel) - 0.12 * sheen; cc = (0.35 + 0.5 * sheen) * (1.0 - 0.5 * bel); a += vec3(0.16, 0.13, 0.09) * sheen * (1.0 - sad * 0.6);
      float pul = 0.7 + 0.3 * sin(tt * 5.0 - s * 38.0), wv = 0.06 * sin(s * 55.0 + sd), v1 = exp(-pow((an - 1.93 - wv) / 0.04, 2.0)), v2 = exp(-pow((an - 1.21 + wv) / 0.04, 2.0)), v0 = exp(-pow(fu - eg, 2.0) / 0.0016) * dor * 0.6;
      float vein = (v1 + v2 + v0) * (1.0 - bel) * smoothstep(0.98, 0.85, s);
      emi += CY * vein * (0.12 + 0.85 * gl) * pul; a = mix(a, vec3(0.2, 0.42, 0.45), (v1 + v2) * 0.4 * (1.0 - bel));
      float du = clamp(uSpill, 0.0, 1.5) * smoothstep(0.1, 0.8, hm + 0.35 * (w2 - 0.5)) * 0.5; a = mix(a, vec3(0.86, 0.68, 0.42) * (0.9 + 0.2 * w3), du * (0.4 + 0.6 * (1.0 - h))); cc *= 1.0 - du; }
    else if (id == 341) { float al = clamp(edge, 0.0, 1.0), ac = clamp(ao, 0.0, 1.0), ray = exp(-pow((fract(ac * 5.0) - 0.5) / 0.1, 2.0));
      a = mix(mix(vec3(0.55, 0.38, 0.18), vec3(0.9, 0.78, 0.55), al), vec3(0.97, 0.93, 0.82), smoothstep(0.75, 1.0, al)) * (0.85 + 0.25 * w2) * (1.0 - 0.2 * ray);
      rg = 0.5; cc = 0.2; thru = vec3(1.0, 0.72, 0.4) * (0.25 + 0.2 * al) * (1.0 - 0.6 * ray); emi += CY * ray * (0.08 + 0.55 * gl) * (0.6 + 0.4 * al); }
    else if (id == 342) { float ht = sk == 0 ? L.z : clamp(edge, 0.0, 1.0);
      a = vec3(0.075, 0.068, 0.085) * (0.75 + 0.5 * w1); float ves = smoothstep(0.78, 0.92, w3); a *= 1.0 - 0.6 * ves; cvv += ves * 0.4; rg = 0.24 + 0.2 * w2; cc = 0.65;
      float root = sk == 2 ? 0.0 : 1.0 - smoothstep(0.0, sk == 0 ? 0.22 : 0.3, ht); emi += CY * root * (0.1 + 0.6 * gl) * (0.7 + 0.3 * sin(tt * 4.0 + sd));
      if (sk == 2) { float hz = L.z, band = exp(-pow((fract((hz - L.x * 0.25) * 1.1 + 0.2) - 0.5) / 0.045, 2.0)) * step(0.3, hz) * step(hz, 3.9), ck = clamp(uKind, 0.0, 1.0);
        emi += CY * band * (0.25 + 0.75 * gl) * (0.75 + 0.25 * sin(tt * 6.0 - hz * 2.0)); a = mix(a, vec3(0.18, 0.4, 0.45), band * 0.5);
        float crk = smoothstep(0.045, 0.0, abs(vn(L.xz * 2.6 + L.y * 1.9 + 5.0) - 0.5)) * step(1.0 - ck * 1.1, vn(L.xy * 1.3 + L.z * 0.7 + 2.0)) * step(0.05, ck);
        a = mix(a, vec3(0.01), crk); emi += CY * crk * (0.7 + 0.6 * ck); }
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 9.0 + sd), vn(L.zx * 9.0 + 3.0), vn(L.xy * 9.0 + 7.0)) - 0.5) * 0.22); }
    else if (id == 343) { float gr = abs(fract(L.z * 6.0 + w1 * 1.5) - 0.5); a = vec3(0.9, 0.84, 0.7) * (0.82 + 0.22 * w1) * (1.0 - 0.18 * smoothstep(0.1, 0.0, gr)); a *= 1.0 - 0.3 * smoothstep(0.82, 0.95, w3); rg = 0.55; cc = 0.15;
      emi += CY * gl * 0.25 * smoothstep(5.2, 5.7, L.z); }
    else if (id == 344 || id == 345) { float al = clamp(edge, 0.0, 1.0), inner = step(1.5, ao), ac = clamp(ao - 2.0 * inner, 0.0, 1.0), dm = abs(ac - 0.5) * 2.0, bl = clamp(uKind, 0.0, 1.0);
      float vein = smoothstep(0.1, 0.0, abs(fract((ac - 0.5) * (7.0 - 3.0 * al) + 0.5 + 0.15 * vn(vec2(al * 5.0, ac * 3.0) + sd)) - 0.5)) * (1.0 - 0.6 * al);
      if (id == 344) { if (inner > 0.5) a = mix(mix(vec3(0.85, 0.5, 0.2), vec3(0.62, 0.2, 0.3), smoothstep(0.0, 0.35, al)), vec3(0.86, 0.42, 0.48), smoothstep(0.5, 1.0, al));
        else a = mix(mix(vec3(0.66, 0.53, 0.33), vec3(0.93, 0.87, 0.71), smoothstep(0.0, 0.7, al)), vec3(0.8, 0.45, 0.5), bl * 0.35 * smoothstep(0.3, 1.0, al));
        a *= (0.85 + 0.25 * w1) * (1.0 - 0.42 * vein); rg = 0.45; cc = 0.3; thru = vec3(1.0, 0.55, 0.5) * (0.12 + 0.25 * bl) * (smoothstep(0.6, 1.0, dm) + 0.3 * al); }
      else { a = mix(vec3(0.95, 0.58, 0.18), vec3(0.85, 0.32, 0.42), smoothstep(0.0, 0.55, al)) * (0.85 + 0.25 * w1) * (1.0 - 0.2 * vein); rg = 0.38; cc = 0.4; thru = vec3(1.0, 0.5, 0.45) * (0.25 + 0.4 * bl) * (smoothstep(0.5, 1.0, dm) + 0.4); }
      float rim = smoothstep(0.78, 0.98, dm) + smoothstep(0.86, 1.0, al) * 0.8; emi += CY * rim * (0.2 + 0.7 * gl) * (0.8 + 0.2 * sin(tt * 3.0 + sd));
      if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 10.0 + sd), vn(L.zx * 10.0 + 3.0), vn(L.xy * 10.0 + 7.0)) - 0.5) * 0.1); }
    else if (id == 346) { float rib = clamp(edge, 0.0, 1.0), vv = vn(vec2(atan(L.z, L.y) * 4.0 + sd, L.x * 5.0) + w1 * 0.6), vein = smoothstep(0.06, 0.0, abs(vv - 0.5));
      a = mix(vec3(0.22, 0.06, 0.1), vec3(0.45, 0.16, 0.22), rib) * (0.8 + 0.35 * w1); rg = 0.25; cc = 0.85; cvv += (1.0 - rib) * 0.25; emi += CY * vein * (0.08 + 0.7 * gl) * (0.7 + 0.3 * sin(tt * 3.0 + L.x * 4.0)); }
    else if (id == 348) { met = 1.0; float eg = clamp(edge, 0.0, 1.0), br = vn(vec2(L.x * 2.0 + sd, L.y * 60.0)); F0m = vec3(0.72, 0.76, 0.82) * (0.85 + 0.2 * br); rg = 0.16 + 0.12 * br;
      vec3 ec = uKind > 0.5 ? vec3(1.3, 0.75, 0.22) : CY; emi += ec * eg * (0.15 + 1.2 * gl) + vec3(1.0) * eg * 0.12; }
    else { float rm = clamp(edge, 0.0, 1.0), rip = 0.5 + 0.5 * sin((L.x * 0.8 + L.y * 0.3) * 9.0 + w1 * 3.0);
      a = mix(vec3(0.8, 0.6, 0.34), vec3(0.93, 0.77, 0.5), w1 * 0.7 + 0.15) * (0.9 + 0.15 * w3) * (0.94 + 0.08 * rip);
      if (sk == 0) a = mix(a, vec3(0.42, 0.28, 0.15), smoothstep(0.16, 0.0, rm) * 0.6); else a *= 1.0 + 0.12 * smoothstep(0.3, 0.0, rm);
      rg = 0.92; fa = 1.0 - smoothstep(0.5, 1.0, rm); emi += vec3(1.0, 0.95, 0.8) * step(0.965, vn(L.xy * 70.0 + L.z * 40.0)) * 0.25 + CY * gl * 0.3 * (1.0 - rm); }
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } occ *= oAO;
    float ndl0 = dot(n, uLK), ndl = max(0.0, ndl0) * oSH, wrap = max(0.0, (ndl0 + 0.4) / 1.4) * mix(1.0, oSH, 0.7);
    vec3 key = vec3(1.45, 1.12, 0.78), ambC = mix(vec3(0.34, 0.24, 0.14), vec3(0.3, 0.22, 0.36), 0.5 + 0.5 * hm) * (0.55 + 0.45 * occ) * uAmb;
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rg * rg + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * ndl, frs = pow(1.0 - ndv0, 5.0);
    vec3 rr = 2.0 * dot(n, uV) * n - uV; float ru = dot(rr, uUP);
    vec3 envC = ru > 0.0 ? mix(vec3(0.95, 0.55, 0.32), vec3(0.32, 0.18, 0.32), smoothstep(0.0, 0.6, ru)) : mix(vec3(0.95, 0.55, 0.32), vec3(0.42, 0.3, 0.17), smoothstep(0.0, -0.3, ru));
    envC += vec3(1.0, 0.85, 0.6) * 1.4 * smoothstep(0.86, 0.97, dot(rr, uLS)) / (1.0 + rg * 5.0);
    vec3 col;
    if (met > 0.5) { vec3 Fr = F0m + (1.0 - F0m) * frs; col = Fr * ((envC + vec3(0.35, 0.3, 0.28)) * 1.25 * occ + spec * key * 1.4) + F0m * 0.3 * (wrap * key + ambC); }
    else { col = a * (mix(ndl, wrap, 0.45) * key + ambC) + (envC * (0.9 / (1.0 + rg * 2.5)) * occ + spec * key * 0.9) * (0.04 + 0.96 * frs * (1.0 - rg * 0.6));
      if (cc > 0.0) col += cc * (pow(nh, 200.0) * 3.5 * ndl + 0.3 * frs * envC) * occ;
      col += thru * (0.6 + 0.4 * max(0.0, -ndl0)); }
    if (id != 349) col += pow(1.0 - ndv0, 2.4) * max(0.0, dot(n, uLR) + 0.35) * uRim * 0.4 * occ; else col *= 1.85;   // (the sand lifted to the painted floor's brightness after the tone curve)
    col *= 1.0 - min(0.8, cvv * 0.5 + (1.0 - occ) * 0.45);
    if (dead > 0.0) { float lum = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(lum) * vec3(0.82, 0.78, 0.74) * 0.75, dead * 0.75); }
    col += emi * (1.0 - dead * 0.9) + vec3(1.0, 0.92, 0.8) * clamp(uGlow2, 0.0, 1.0) * (0.22 + 0.45 * pow(1.0 - ndv0, 2.0));   // (a blow's flash)
    gl_FragColor = vec4(vec3(tone(col.r), tone(col.g), tone(col.b)) * uAlpha * fa, uAlpha * fa); return; }
  /*</DA-SARRUKH-MAT>*/
  else if (id >= 38 && id <= 47) {   // ---- Nidhogg (M). uKind 0 a rigid part (detail from its own coordinates), 6 a swept tube (vA.y = along it in armour periods, vA.z = round it, 0 the top, 0.5 the belly), 7 a moving part with a true edge and occlusion; uGlow2 = the trace (Ultima: every seam white-hot)
    float su = edge, sv = ao, trc = clamp(uGlow2, 0.0, 1.0), gK = 0.35 + 0.9 * uGlow + 0.45 * trc, ndv0 = max(0.0, dot(n, uV)); vec3 fireC = vec3(1.0, 0.3, 0.05), hotC = vec3(1.6, 0.9, 0.42);
    if (uKind > 5.5 && uKind < 6.5) { edge = 0.0; ao = 0.72 + 0.28 * smoothstep(0.0, 0.32, abs(sv - 0.5)); }   // (a tube: its underside shaded)
    if (id == 43 || id == 44 || id == 47) { float fl = 0.86 + 0.28 * vn(L.xy * 23.0 + L.z * 9.0 + vec2(uTime * 1.3, -uTime)); vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)); vec3 c;
      if (id == 43) c = mix(vec3(0.85, 0.1, 0.02), hotC, ndv0 * ndv0 * (0.45 + 0.55 * min(1.0, uGlow + trc))) * fl * gK;   // fire: seams, vent slots, the mouth, the hubs' rings
      else if (id == 44) c = mix(vec3(1.1, 0.28, 0.02), vec3(1.8, 1.25, 0.55), pow(ndv0, 3.0)) * (0.7 + 0.4 * uGlow) * fl + pow(nh, 240.0) * 1.4;   // an eye: molten amber, a small wet glint
      else c = vec3(0.36, 0.008, 0.035) * (0.8 + 0.8 * uGlow) + vec3(1.0, 0.3, 0.38) * pow(1.0 - ndv0, 2.0) * 0.7 + pow(nh, 70.0) * 2.4 + vec3(0.9, 0.1, 0.15) * smoothstep(0.7, 1.0, edge) * 0.5;   // the gem: crimson glass, hard facet glints
      gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
    if (id == 38) {   // crimson scales: staggered rows of rounded scales, each tilted its own way (a sparkle of tight highlights), dark in the crevice at its root, a lighter worn edge, a dark line where the next overlaps; a faint fire in the joints
      metal = 0.0; F0 = vec3(0.05); vec2 uv; if (uKind > 5.5 && uKind < 6.5) uv = vec2(su * 3.0, sv * 16.0); else { vec3 an = abs(NL); uv = (an.z >= an.x && an.z >= an.y ? L.xy : an.y >= an.x ? L.xz : L.yz) * 12.0; }
      float row = floor(uv.x); vec2 f = vec2(fract(uv.x), fract(uv.y + 0.5 * mod(row, 2.0))); vec2 cell = vec2(row, floor(uv.y + 0.5 * mod(row, 2.0))); float d = length(vec2(f.x, (f.y - 0.5) * 1.5)), hc = hs(cell), hc2 = hs(cell + 4.1), hc3 = hs(cell + 8.3);
      alb = mix(vec3(0.08, 0.005, 0.012), vec3(0.46, 0.026, 0.045), smoothstep(0.05, 0.8, d)) * (0.8 + 0.4 * hc); alb = mix(alb, vec3(0.62, 0.07, 0.07), smoothstep(0.8, 0.95, d) * (1.0 - smoothstep(0.95, 1.0, d)) * 0.6);   // (deep crimson, a lighter rim)
      if (uLow < 0.5) n = normalize(n + (vec3(hc, hc2, hc3) - 0.5) * 0.55 * smoothstep(0.15, 0.6, d) * smoothstep(1.0, 0.92, d));   // (each scale's own tilt)
      rough = mix(0.5, 0.16, smoothstep(0.3, 0.9, d)) * (0.75 + 0.5 * hc2); coat = 0.08 + 0.18 * hc * smoothstep(0.5, 0.9, d); cav += smoothstep(0.88, 1.0, d) * 1.1 + smoothstep(0.35, 0.0, d) * 0.45;
      em += fireC * smoothstep(0.93, 1.0, d) * 0.12 * uGlow;
      if (uKind > 5.5 && uKind < 6.5) { float top = smoothstep(0.17, 0.1, min(sv, 1.0 - sv)), fs = fract(su), sm = smoothstep(0.08, 0.0, fs) + smoothstep(0.97, 1.0, fs); em += mix(fireC, hotC, sm) * sm * top * gK * 0.7; } }   // (the glowing seam between two lames)
    else if (id == 39) {   // scarlet lacquered armour: a deep coat, panel lines at the plate's rims, chips to bare steel near the edges
      metal = 0.0; alb = vec3(0.5, 0.026, 0.042); F0 = vec3(0.05); rough = 0.3; coat = 0.38; float line = smoothstep(0.82, 0.96, edge); cav += line * 0.85;
      if (uKind < 5.5) { alb *= 0.9 + 0.2 * vn(L.xy * 7.0 + L.z * 3.0); if (uLow < 0.5) n = normalize(n + (vec3(vn(L.yz * 21.0), vn(L.zx * 21.0 + 3.0), vn(L.xy * 21.0 + 7.0)) - 0.5) * 0.12); float chip = smoothstep(0.66, 0.74, vn(L.xy * 27.0 + L.z * 13.0) * 0.55 + smoothstep(0.3, 0.8, edge) * 0.5) * (1.0 - line) * (1.0 - uLow);
        if (chip > 0.0) { metal = chip; alb = mix(alb, vec3(0.12, 0.11, 0.12), chip); F0 = mix(F0, vec3(0.55, 0.53, 0.52), chip); rough = mix(rough, 0.28, chip); coat *= 1.0 - chip; } }
      em += (fireC * 0.6 * uGlow + hotC * 0.9 * trc) * line; }
    else if (id == 40) {   // dark steel / gunmetal: turned machining, a warm bounce from the belly's light below; a moving rail's glowing centre seam
      alb = vec3(0.06, 0.055, 0.062); F0 = vec3(0.42, 0.4, 0.43); rough = 0.34; if (uKind < 5.5) { cav += 0.25 * step(0.62, fract((L.x + L.z * 0.3) * 20.0)) * (1.0 - uLow); rough *= 0.8 + 0.4 * vn(L.xy * 15.0 + L.z * 7.0); }
      em += vec3(0.3, 0.06, 0.012) * uGlow * smoothstep(0.2, -0.7, dot(n, uUP));
      if (uKind > 6.5) { float sm = smoothstep(0.9, 0.98, edge); em += mix(fireC, hotC, sm) * sm * gK; edge = 0.0; } }
    else if (id == 41) {   // horn: gunmetal with growth grooves
      alb = vec3(0.05, 0.048, 0.055); F0 = vec3(0.3, 0.29, 0.32); rough = 0.4; float g = abs(fract(length(L) * 34.0 + vn(L.xy * 6.0) * 0.6) - 0.5); cav += smoothstep(0.12, 0.0, g) * 0.5 * (1.0 - uLow); rough *= 0.85 + 0.3 * vn(L.yz * 20.0); }
    else if (id == 42) {   // the belly: bronze-dark plates lit from within, the seams between them glowing
      metal = 0.0; alb = vec3(0.28, 0.05, 0.03); F0 = vec3(0.05); rough = 0.36; coat = 0.6; float sm;
      if (uKind > 5.5 && uKind < 6.5) { float fs = fract(su * 2.0); sm = max(smoothstep(0.08, 0.0, fs) + smoothstep(0.96, 1.0, fs), smoothstep(0.012, 0.0, abs(sv - 0.5))); alb *= 0.75 + 0.5 * fs; }
      else sm = smoothstep(0.84, 0.97, edge);
      cav += sm * 0.4; em += mix(fireC, hotC, sm * 0.7) * (sm * 1.3 + 0.16 + 0.12 * (1.0 - ndv0)) * gK; }
    else if (id == 45) { metal = 0.0; alb = vec3(0.78, 0.71, 0.6); F0 = vec3(0.06); rough = 0.28; coat = 0.6; em += fireC * 0.05 * uGlow; }   // teeth: old ivory, lit a little by the mouth
    else { metal = 0.0; alb = vec3(0.022, 0.01, 0.013); F0 = vec3(0.06); rough = 0.17; coat = 1.0; } }   // talons, pupils: black-red, glossy
  else if ((id >= 49 && id <= 57) || id == 67 || id == 68) {   // ---- the Beast Machine (M): the core's own 2D shading (20k9i shade()) on the GPU: its palette, mottled rust, pitting, scratches, hex panels with corner rivets (uKind 1), the domes' riveted panels (uKind 2), gold rivets, worn edges, a warm key, cool sky and rim, its tone curve. 49 bronze, 50 plate, 51 gold, 52 steel, 54 leather, 55 cable, 56 eye, 57 dark bronze, 67 vent glow, 68 jewel. uGlow2 = the stored charge (a thin pulse of light along the rims and seams)
    float chg = clamp(uGlow2, 0.0, 1.0), ndv = max(0.001, dot(n, uV));
    if (id == 56) { float k = 0.6 + 0.5 * ndv * ndv, d3 = ndv * ndv * ndv; vec3 hh0 = normalize(uLK + uV); float glint = pow(max(0.0, dot(n, hh0)), 240.0) * 1.4;   // (the 2D's eye: a red iris, a small hot core where it faces you, a tiny glint)
      float hc = pow(max(ndv, 0.0), 1.2); vec3 c = vec3(tone5(2.4 * k * (0.8 + 0.3 * uGlow)), tone5(0.35 + 1.5 * hc), tone5(0.18 + 0.9 * hc * hc)) + glint; gl_FragColor = vec4(c * uAlpha, uAlpha); return; }
    if (id == 67) { float k = 0.6 + 0.5 * ndv * ndv; gl_FragColor = vec4(vec3(tone5(1.5 * k), tone5(0.3 * k), tone5(0.12 * k)) * uAlpha, uAlpha); return; }
    vec3 a, f; float rgh, mt = 1.0, cv = 0.0, wk = 0.0, su = 0.0;
    if (id == 49) { a = vec3(0.23, 0.105, 0.065); f = vec3(0.58, 0.33, 0.23); rgh = 0.46; }
    else if (id == 50) { a = vec3(0.26, 0.12, 0.07); f = vec3(0.68, 0.4, 0.27); rgh = 0.36; }
    else if (id == 51) { a = vec3(0.5, 0.33, 0.08); f = vec3(1.0, 0.76, 0.3); rgh = 0.2; }
    else if (id == 52) { a = vec3(0.12, 0.125, 0.14); f = vec3(0.52, 0.54, 0.6); rgh = 0.26; }
    else if (id == 54) { a = vec3(0.42, 0.05, 0.06); f = vec3(0.05, 0.04, 0.04); rgh = 0.5; mt = 0.0; }
    else if (id == 55) { a = vec3(0.25, 0.1, 0.36); f = vec3(0.06, 0.05, 0.08); rgh = 0.32; mt = 0.0; }
    else if (id == 68) { a = vec3(0.5, 0.02, 0.05); f = vec3(0.09, 0.08, 0.08); rgh = 0.03; mt = 0.0; }
    else { a = vec3(0.17, 0.075, 0.045); f = vec3(0.62, 0.32, 0.2); rgh = 0.33; }
    bool dyn = uKind > 5.5, bronze = id == 49 || id == 50 || id == 57; vec3 q = L, nl = NL;
    if (uKind > 5.5 && uKind < 6.5) { su = edge; edge = 0.0; ao = 1.0; }
    if (!dyn && uLow < 0.5 && (bronze || id == 51 || id == 52)) { float dk = id == 51 ? 0.05 : 0.1; nl += (vec3(vn(vec2(q.y, q.z) * 11.0), vn(vec2(q.z, q.x) * 11.0 + 3.0), vn(vec2(q.x, q.y) * 11.0 + 7.0)) - 0.5) * dk; }   // (dents)
    if (bronze && !dyn) {
      float wn = (vn(vec2(q.x + q.z * 0.7, q.y - q.z * 0.3) * 6.0 + vec2(3.0, 0.0)) + vn(vec2(q.y * 1.3 + 5.0 / 6.0, q.z * 1.3 - q.x * 0.4) * 6.0)) * 0.5, wn2 = vn(vec2(q.x * 23.0 + q.y * 7.0, q.z * 23.0 - q.y * 5.0));
      float k = 0.55 + 0.85 * wn * (0.8 + 0.4 * wn2); a *= vec3(k, k * (0.92 + 0.12 * wn), k * 0.9); f *= vec3(0.85 + 0.25 * wn, 0.8 + 0.3 * wn, 0.8 + 0.25 * wn); rgh = min(0.75, rgh * (0.75 + 0.7 * (1.0 - wn)) + 0.08 * wn2);   // (mottled rust)
      float pit = vn(vec2(q.x * 70.0 + q.z * 31.0, q.y * 70.0 - q.z * 23.0)); if (pit > 0.78) { cv += (pit - 0.78) * 2.2; rgh = min(0.8, rgh + 0.2); }
      if (wn < 0.44) { float v = min(1.0, (0.44 - wn) * 2.4); a = mix(a, vec3(0.33, 0.12, 0.06), v * 0.5); f *= vec3(1.0 - v * 0.45, 1.0 - v * 0.55, 1.0 - v * 0.55); rgh = mix(rgh, 0.7, v); }
      if (uKind > 0.5 && uKind < 1.5 && id != 57 && uLow < 0.5) {   // hex panels: bevelled edges, dark seams, an inner step, rivets at the corners
        vec3 an = abs(nl); vec2 uv; vec3 t1, t2; if (an.z >= an.x && an.z >= an.y) { uv = q.xy; t1 = vec3(1.0, 0.0, 0.0); t2 = vec3(0.0, 1.0, 0.0); } else if (an.y >= an.x) { uv = q.xz; t1 = vec3(1.0, 0.0, 0.0); t2 = vec3(0.0, 0.0, 1.0); } else { uv = q.yz; t1 = vec3(0.0, 1.0, 0.0); t2 = vec3(0.0, 0.0, 1.0); }
        uv = uv / 0.12 + vec2(0.37, 0.21);
        vec2 A2 = vec2(mod(uv.x, 1.0) - 0.5, mod(uv.y, 1.7320508) - 0.8660254), B2 = vec2(mod(uv.x - 0.5, 1.0) - 0.5, mod(uv.y - 0.8660254, 1.7320508) - 0.8660254), g = dot(A2, A2) < dot(B2, B2) ? A2 : B2, ag = abs(g);
        float hr = max(ag.x, ag.x * 0.5 + ag.y * 0.8660254); vec3 td = (t1 * g.x + t2 * g.y) / (length(g) + 1e-4);
        float tilt = hr > 0.4 ? (hr - 0.4) / 0.1 * 0.55 : (hr > 0.28 && hr < 0.32 ? -0.35 * (1.0 - abs(hr - 0.3) / 0.02) : 0.0); nl += td * tilt; if (hr > 0.475) cv += (hr - 0.475) / 0.025 * 0.75;
        float rd1 = length(vec2(ag.x, ag.y - 0.577)), rd2 = length(vec2(ag.x - 0.5, ag.y - 0.2887)); vec2 cc = rd2 < rd1 ? vec2(0.5, 0.2887) : vec2(0.0, 0.577); float rd = min(rd1, rd2);
        if (rd < 0.085) { vec2 s2 = sign(g) * (ag - cc) / 0.085; nl += (t1 * s2.x + t2 * s2.y) * 0.9; f = min(vec3(1.0), f * vec3(1.25, 1.2, 1.15)); rgh *= 0.6; cv = max(0.0, cv - 0.9) + (rd / 0.085 > 0.8 ? 0.5 : 0.0); } }
      if (uKind > 1.5 && uKind < 2.5 && id == 49 && uLow < 0.5) {   // the dome's panels: latitude and longitude seams, bevelled, riveted along the seams
        float px = q.x, py = abs(q.y) - 0.04, pz = q.z + 0.02, rh = length(vec2(px, py)), az = atan(py, px), el = atan(pz, rh), rr = length(vec2(rh, pz)), sy = q.y < 0.0 ? -1.0 : 1.0;
        float fa = fract(az / 0.62 + 0.3), fe = fract(el / 0.5 + 0.25), da = min(fa, 1.0 - fa) * 0.62 * rr, de = min(fe, 1.0 - fe) * 0.5 * rr, dmin = min(da, de);
        if (dmin < 0.04) { float k3 = (1.0 - dmin / 0.04) * 0.5; if (da < de) { float sg = fa < 0.5 ? 1.0 : -1.0; nl += vec3(-sin(az) * sg, cos(az) * sg * sy, 0.0) * k3; } else { float sg = fe < 0.5 ? 1.0 : -1.0; nl += vec3(-sin(el) * cos(az) * sg, -sin(el) * sin(az) * sg * sy, cos(el) * sg) * k3; } if (dmin < 0.008) cv += (1.0 - dmin / 0.008) * 0.85; }
        float ra = da < de ? fract(el * rr / 0.075) : fract(az * rr / 0.075), rd3 = length(vec2(min(ra, 1.0 - ra) * 0.075, dmin - 0.022));
        if (rd3 < 0.016) { f = min(vec3(1.0), f * vec3(1.3, 1.25, 1.2)); rgh *= 0.55; if (rd3 > 0.012) cv += 0.5; else nl.z += 0.4; } }
      float sc1 = abs(fract(q.x * 13.0 + q.y * 8.0 + q.z * 5.0 + vn(q.xz * 4.0) * 2.5) - 0.5), sc2 = abs(fract(-q.x * 7.0 + q.y * 11.0 + q.z * 9.0 + vn(q.yx * 4.0) * 2.5) - 0.5);   // (fine scratches)
      if ((sc1 < 0.018 && hs(vec2(floor(q.x * 13.0 + q.y * 8.0 + q.z * 5.0), floor(q.z * 6.0))) > 0.6) || (sc2 < 0.014 && hs(vec2(floor(q.y * 11.0 - q.x * 7.0), floor(q.x * 5.0))) > 0.7)) { wk += 0.55; rgh *= 0.5; } }
    if (id == 51 && !dyn && uLow < 0.5) { vec3 gq = floor(q / 0.085 + 0.5) * 0.085, dq = q - gq; float rd = length(dq); if (rd < 0.024 && hs(gq.xy * 9.0 + gq.z * 3.7) < 0.75) { nl += dq / 0.024 * 1.3; rgh *= 0.7; if (rd / 0.024 > 0.85) cv += 0.4; }   // (gold: rivets on a fine lattice, worn)
      float wn = vn(vec2(q.x * 18.0, q.y * 18.0 + q.z * 9.0)); rgh *= 0.7 + 0.8 * wn; if (wn < 0.3) f *= vec3(0.82, 0.75, 0.7); }
    if (id == 52 && !dyn) { float s2 = abs(fract((q.x + q.z) * 40.0 + vn(q.yx * 9.0) * 3.0) - 0.5); if (s2 < 0.1) rgh *= 0.6; }
    if (id == 55) { float fr = abs(fract(dyn ? su * 0.8 : (q.x + q.y * 0.3) * 26.0) - 0.5); if (fr < 0.16) cv += 0.6; }
    if (id == 54 && !dyn) { vec2 uv2 = vec2(q.x + q.y, q.x - q.y) * 11.0, dd = fract(uv2) - 0.5; float d = length(dd); if (d < 0.18) { cv += (0.18 - d) * 2.6; nl.xy -= dd * 0.6; if (d < 0.07) a = vec3(0.75, 0.5, 0.18); } else { nl.xy += dd * 0.25; nl.z += 0.2; } }
    { vec3 n2 = normalize(normalize(uM0) * nl.x + normalize(uM1) * nl.y + normalize(uM2) * nl.z); if (dot(n2, n) < 0.0) n2 = -n2; n = n2; ndv = max(0.001, dot(n, uV)); }
    wk += smoothstep(0.3, 0.9, edge) * (id == 52 ? 0.4 : 0.9);   // (edges worn bright)
    if (wk > 0.0) { float v = min(1.0, wk); f = mix(f, vec3(1.0, id == 51 ? 0.92 : 0.72, id == 51 ? 0.6 : 0.5), v * 0.5); rgh *= 1.0 - v * 0.45; }
    float oAO = 1.0, oSH = 1.0; if (uNOcc > 0.5 && uLow < 0.5) { oAO = occAO(vW, n); oSH = occSH(vW, uLK); } ao *= oAO;   // (the other parts: occlusion, the key light's soft shadow)
    float ndl = dot(n, uLK), dif = max(0.0, ndl) * oSH, hm = 0.5 + 0.5 * dot(n, uUP); vec3 am = mix(vec3(0.11, 0.065, 0.045), vec3(0.34, 0.35, 0.43), hm * hm) * ao * ao * 0.66;
    vec3 r = 2.0 * ndv * n - uV; float upr = dot(r, uUP), ev = upr >= 0.0 ? 0.08 + 0.3 * pow(upr, 1.4) : 0.03 + 0.05 * (1.0 + upr), hz = (upr - 0.1) / (0.035 + rgh * 0.3); ev += 0.45 * exp(-hz * hz) / (1.0 + rgh * 2.0);
    float w = 0.05 + rgh * 0.32; ev += 3.4 * smoothstep(1.0 - 2.6 * w, 1.0 - 0.25 * w, dot(r, uLS)) / (1.0 + rgh * 2.5); float ec = smoothstep(0.62 - w * 1.5, 0.97 - w * 0.5, dot(r, uLR)) / (1.0 + rgh * 2.0);
    float fk = pow(1.0 - ndv, 5.0) * (1.0 - rgh * 0.7); vec3 Fr = f + (1.0 - f) * fk;
    vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rgh * rgh + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * dif * 0.9;
    float aoS = min(1.0, ao + 0.1) * (1.0 - cv * 0.6), rimT = pow(1.0 - ndv, 2.6) * max(0.0, dot(n, uLR) + 0.35) * ao; vec3 KEY = vec3(1.25, 1.12, 0.94), RIM = vec3(0.42, 0.8, 1.2), c;
    if (mt > 0.5) c = a * 0.18 * (dif * KEY + am) + Fr * (ev * aoS + spec * KEY) + ec * RIM * Fr * aoS * 0.6 + a * (dif * 0.55 + am * 0.45);
    else c = a * (dif * KEY + am) + Fr * (ev * aoS + spec * KEY * 3.0) + ec * RIM * 0.3;
    c += rimT * RIM * (id == 68 ? 0.15 : 0.75);
    if (id == 68) { float inner = pow(ndv, 1.4), cs = max(0.0, -dot(n.xy, uLK.xy) * 0.8 + n.z * 0.3); c += vec3(0.75, 0.04, 0.08) * inner + vec3(0.5, 0.05, 0.06) * cs * cs; }
    float grime = min(0.85, (1.0 - ao) * 0.35 + cv * 0.55); c *= (1.0 - grime) * 1.14 * vec3(1.0, 1.0 - grime * 0.05, 1.0 - grime * 0.1);
    if (chg > 0.0) { float pl = 0.75 + 0.25 * sin(uTime * 3.2 + dot(q, vec3(2.0, 1.3, 1.7))); c += vec3(0.25, 0.7, 1.25) * chg * pl * (smoothstep(0.75, 1.0, edge) * 0.35 + min(1.0, cv) * 0.18 + (id == 51 ? 0.06 : 0.0)); }   // (the charge: a thin light along the rims and the seams)
    if (id == 55 && dyn && chg > 0.0) c += vec3(0.25, 0.7, 1.25) * smoothstep(0.86, 1.0, fract(su * 1.5 - uTime * 1.7)) * chg * 0.6;
    gl_FragColor = vec4(vec3(tone5(c.r), tone5(c.g), tone5(c.b)) * uAlpha, uAlpha); return; }
  else if (id >= 58 && id <= 66) {   // ---- the Sports Car (M): 58 candy-pink paint (flake, clear coat, a pearl flip; its decals and lamps by the car's own coordinates: x forward, y left, z up), 59 pearl, 60 the cockpit floor, 61 the seat's pearl-pink leather, 62 the dash, 63 the heart headrest, 64 the bonnet's heart emblem, 66 glass. uGlow2 = the lamps (headlights, taillights, the sill strip), uGlow = the car's glow
    float ndv0 = max(0.0, dot(n, uV)), ayc = abs(L.y), lmp = clamp(uGlow2, 0.0, 1.0); vec3 NLc = NL;
    metal = 0.0; F0 = vec3(0.05); rough = 0.22; coat = 0.0;
    if (id == 58) {
      float hf1 = (NLc.z > 0.38 && L.x > 1.14) ? hrt(vec2((ayc - 0.44) / 0.15, (L.x - 1.34) / 0.15)) : 1.0, hf2 = NLc.x < -0.5 ? hrt(vec2((ayc - 0.42) / 0.12, (L.z - 0.37) / 0.12)) : 1.0, hf3 = (NLc.x > 0.55 && L.z < 0.4) ? hrt(vec2(ayc / 0.13, (L.z - 0.26) / 0.1)) : 1.0;
      float dh = (abs(NLc.y) > 0.45 && L.x > -0.52 && L.x < 0.08 && L.z > 0.22) ? hrt(vec2((L.x + 0.22) / 0.15, (L.z - 0.36) / 0.13)) : 1.0;
      if (hf1 < 0.0) { if (hrt(vec2((ayc - 0.44) / 0.108, (L.x - 1.346) / 0.108)) < 0.0) { float hot = hrt(vec2((ayc - 0.44) / 0.06, (L.x - 1.352) / 0.06)) < 0.0 ? 1.0 : 0.0; vec3 c = mix(vec3(1.0, 0.66, 0.84), vec3(1.25, 1.18, 1.22), hot) * (0.45 + 0.75 * lmp) + vec3(0.25) * pow(ndv0, 4.0); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
        metal = 1.0; alb = vec3(0.5, 0.35, 0.1); F0 = vec3(1.0, 0.8, 0.38); rough = 0.2; }   // (the heart headlights in gold bezels)
      else if (hf2 < 0.0) { if (hrt(vec2((ayc - 0.42) / 0.085, (L.z - 0.37) / 0.085)) < 0.0) { vec3 c = vec3(1.1, 0.22, 0.45) * (0.4 + 0.8 * lmp); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }
        metal = 1.0; alb = vec3(0.5, 0.35, 0.1); F0 = vec3(1.0, 0.8, 0.38); rough = 0.2; }   // (the heart taillights)
      else if (hf3 < 0.0) { if (hrt(vec2(ayc / 0.095, (L.z - 0.262) / 0.072)) < 0.0) { alb = vec3(0.3, 0.03, 0.15); rough = 0.25; coat = 0.6; } else { metal = 1.0; alb = vec3(0.5, 0.35, 0.1); F0 = vec3(1.0, 0.8, 0.38); rough = 0.2; } }   // (the heart grille)
      else if (dh < 0.0) { if (hrt(vec2((L.x + 0.22) / 0.15 * 1.25, (L.z - 0.36) / 0.13 * 1.25 + 0.02)) < 0.0) { alb = vec3(0.9, 0.85, 0.9); rough = 0.12; coat = 1.0; } else { metal = 1.0; alb = vec3(0.5, 0.35, 0.1); F0 = vec3(1.0, 0.8, 0.38); rough = 0.2; } }   // (pearl hearts on the doors, gold rims)
      else if (abs(NLc.y) > 0.8 && L.z > 0.19 && L.z < 0.225 && L.x > -1.4 && L.x < 1.22 && abs(L.x - 0.98) > 0.43 && abs(L.x + 0.98) > 0.43) { vec3 c = vec3(1.0, 0.75, 0.93) * (0.55 + 0.6 * lmp); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha); return; }   // (the glowing sill strip)
      else if (abs(NLc.y) > 0.3 && L.z > 0.455 && L.z < 0.475 && L.x > -1.5 && L.x < 1.36) { metal = 1.0; alb = vec3(0.5, 0.35, 0.1); F0 = vec3(1.0, 0.8, 0.38); rough = 0.18; }   // (the gold pin-stripe)
      else if (L.z < 0.235 && abs(NLc.y) > 0.65) { alb = vec3(0.86, 0.8, 0.88); rough = 0.14; coat = 0.9; }   // (the pearl sill)
      else {   // candy pink: a deep base, metallic flake sparkling under the clear coat, a pearl-lavender flip at grazing angles
        alb = vec3(0.78, 0.13, 0.42); F0 = vec3(0.07, 0.04, 0.06); rough = 0.3; coat = 1.15;
        float fl = vn(L.xy * 180.0 + L.z * 90.0), fk = smoothstep(0.82, 0.95, fl) * (1.0 - uLow); vec3 hh = normalize(uLK + uV); em += vec3(1.0, 0.7, 0.85) * fk * pow(max(0.0, dot(n, hh)), 18.0) * 0.9;
        alb = mix(alb, vec3(0.86, 0.66, 0.95), pow(1.0 - ndv0, 2.5) * 0.55); alb = mix(vec3(0.38, 0.03, 0.17), alb, 0.55 + 0.45 * smoothstep(-0.3, 0.6, dot(n, uLK))); }
      em += vec3(0.5, 0.12, 0.3) * uGlow * 0.1; }
    else if (id == 59) { alb = vec3(0.9, 0.86, 0.9); rough = 0.12; coat = 1.0; alb = mix(alb, vec3(0.95, 0.72, 0.95), pow(1.0 - ndv0, 2.0) * 0.6); }   // pearl
    else if (id == 60) { alb = vec3(0.16, 0.03, 0.1); rough = 0.6; }   // the cockpit floor: deep plum
    else if (id == 61) { alb = vec3(0.92, 0.76, 0.86); rough = 0.4; coat = 0.3; float ch = abs(sin(L.y * 19.0)); if (ch < 0.12 && ayc < 0.36) cav += 0.6 * (1.0 - ch / 0.12); alb = mix(alb, vec3(0.96, 0.8, 0.98), pow(1.0 - ndv0, 2.0) * 0.4); }   // pearl-pink leather, channel-stitched
    else if (id == 62) { alb = vec3(0.7, 0.13, 0.38); rough = 0.35; coat = 0.6; }   // the dash
    else if (id == 63) { alb = vec3(0.98, 0.58, 0.8); rough = 0.2; coat = 0.9; }   // the heart headrest
    else if (id == 64) { alb = vec3(1.0, 0.7, 0.88); rough = 0.06; coat = 1.4; em += vec3(0.25, 0.06, 0.14) * (0.3 + uGlow); }   // the heart emblem
    else { float fr = pow(1.0 - ndv0, 3.0); vec3 c = vec3(0.1, 0.04, 0.08) + vec3(1.0, 0.85, 0.95) * (0.08 + 0.8 * fr) + smoothstep(0.3, 0.36, (2.0 * ndv0 * n - uV).z) * (1.0 - smoothstep(0.55, 0.62, (2.0 * ndv0 * n - uV).z)) * vec3(0.5, 0.45, 0.55);   // glass: a pink-tinted pane, a sky reflection
      float a = uAlpha * (0.35 + 0.5 * fr); gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * a, a); return; } }
  else { coat = 1.0; }
  // surface detail, from the part's own coordinates (it stays on the part as it moves)
  if (metal > 0.5 && uLow < 0.5 && !(uKind > 5.5)) { float s1 = abs(fract(L.x * 13.0 + L.y * 8.0 + L.z * 5.0 + vn(L.xz * 4.0) * 2.5) - 0.5);
    if (s1 < 0.014 && hs(vec2(floor(L.x * 13.0 + L.y * 8.0 + L.z * 5.0), floor(L.z * 6.0))) > 0.62) { wear += 0.5; rough *= 0.55; }
    n = normalize(n + (vec3(vn(L.yz * 13.0), vn(L.zx * 13.0 + 3.0), vn(L.xy * 13.0 + 7.0)) - 0.5) * (id == 2 || id == 9 ? 0.04 : 0.07)); }
  if (id == 0) { float wn = vn(L.xy * 6.0 + L.z * 4.0); rough = min(0.5, rough * (0.75 + 0.6 * wn)); F0.b *= 1.0 + 0.12 * wn;
    if (uKind < 0.5) { vec3 an = abs(NL); vec2 uv = an.z >= an.x && an.z >= an.y ? L.xy : an.y >= an.x ? L.xz : L.yz;
      float row = floor(uv.y / 0.23), fu = fract(uv.x / 0.34 + mod(row, 2.0) * 0.5), fv = fract(uv.y / 0.23), du = min(fu, 1.0 - fu) * 0.34, dv = min(fv, 1.0 - fv) * 0.23, dm = min(du, dv);
      float sw = 0.006 + 0.004 * uLow; if (dm < sw) cav += (1.0 - dm / sw) * 0.85; else if (dm < 0.02) wear += (0.02 - dm) / 0.014 * 0.25;
      float rd = length(vec2(du, dv) - 0.03); if (rd < 0.012 && hs(floor(vec2(uv.x / 0.34 * 2.0 + 0.5, uv.y / 0.23 * 2.0 + 0.5))) > 0.45) { F0 = vec3(0.85, 0.85, 0.9); rough = 0.18; wear += 0.3; if (rd > 0.008) cav += 0.4; } }
    float sc = vn(vec2(L.x * 44.0 + L.z * 21.0, L.y * 44.0 - L.z * 13.0)); if (sc > 0.82) wear += (sc - 0.82) * 2.2; }
  if (id == 0 && uKind > 2.5) { vec2 q = vec2(abs(L.y), L.z + 0.3); float sc = abs(sin(q.x * 26.0 + cos(q.y * 18.0) * 1.6) * 0.5 + sin(q.y * 30.0 + q.x * 8.0) * 0.5); if (sc < 0.08 && L.x > 0.03) { alb = vec3(0.55, 0.38, 0.1); F0 = vec3(1.0, 0.78, 0.36); rough = 0.25; coat = 0.0; } }   // (the hatch: gold filigree inlaid in its obsidian field)
  if (id == 1) { float s2 = abs(fract((L.x + L.z * 0.6) * 46.0 + vn(L.yx * 9.0) * 3.0) - 0.5); rough *= s2 < 0.12 ? 0.6 : 1.08; }
  if (id == 3) { vec3 q = L * 26.0; float u = q.x + sin(q.z * 0.5) * 1.2, v = (q.y + q.z) * 0.7, sc = abs(sin(u) * 0.5 + sin(v * 0.8 + cos(u * 0.5) * 1.6) * 0.5);
    if (sc < 0.08) { cav += (0.08 - sc) * 7.0; rough = min(0.6, rough + 0.15); }
    float wn = vn(L.xy * 16.0 + L.z * 9.0); rough *= 0.7 + 0.8 * wn; if (wn < 0.3) F0 *= vec3(0.8, 0.72, 0.66); }
  if (id == 9 && uKind > 0.5 && uKind < 1.5) { float x = L.x, w = x < 0.28 ? 0.0 : x < 1.0 ? mix(0.2, 0.5, sqrt((x - 0.28) / 0.72)) : 0.5 * pow(clamp(2.0 - x, 0.0, 1.0), 0.7);
    float v = L.y - 0.42 * pow(clamp(x / 2.0, 0.0, 1.0), 2.0), vv = (v - w * 0.12) / max(0.02, w * 0.5);
    if (abs(vv) < 0.75 && x > 0.4 && x < 1.75) { float ph = x * 13.0, c1 = abs(vv - 0.45 * sin(ph)), c2 = abs(vv + 0.45 * sin(ph)), cc = length(vec2(fract(x * 13.0 / 3.14159) - 0.5, vv * 0.6));
      if (min(c1, c2) < 0.075 || abs(cc - 0.16) < 0.03) { cav += 0.55; rough = 0.35; F0 *= vec3(0.55, 0.55, 0.6); } }
    if (abs(abs(vv) - 0.85) < 0.04 && x > 0.4) cav += 0.35; }
  else if (id == 9) { float sc = abs(sin(L.x * 22.0) * 0.5 + sin(L.y * 30.0 + cos(L.x * 11.0) * 2.0) * 0.5); if (sc < 0.06) cav += 0.45; }
  if (id == 4) { float a = (L.x * 1.3 + L.y + L.z * 0.7) * 52.0, b = (L.x * 0.7 - L.y * 1.1 + L.z * 1.2) * 52.0, f1 = sin(a), f2 = sin(b);
    n = normalize(n + vec3(f1, f2, f1 - f2) * 0.3); if (abs(f1) < 0.2 || abs(f2) < 0.2) cav += 0.35; alb *= 0.8 + 0.4 * vn(vec2(L.x * 120.0 + L.y * 40.0, L.z * 120.0)); }
  if (id == 13) { float an = atan(L.z, L.y), f1 = fract(L.x * 16.0 + an * 1.3), f2 = fract(L.x * 16.0 - an * 1.3); if (min(f1, 1.0 - f1) < 0.1 || min(f2, 1.0 - f2) < 0.1) cav += 0.6; }
  if (id == 5) alb *= 0.8 + 0.4 * vn(L.xy * 20.0 + L.z * 10.0);
  wear += edge * (id == 0 ? 1.1 * uWear : id == 3 ? 0.9 : 0.5);
  float grime = min(0.85, (1.0 - ao) * 0.5 + cav * 0.5);
  if (wear > 0.0 && metal > 0.5) { float v = min(1.0, wear); if (id == 0) { F0 = mix(F0, vec3(0.9, 0.9, 0.95), v * 0.75); rough = mix(rough, 0.14, v); } else { F0 = mix(F0, id == 3 ? vec3(1.0, 0.92, 0.62) : vec3(1.0, 0.95, 0.98), v * 0.45); } rough *= 1.0 - v * 0.4; }
  float ndl = dot(n, uLK), ndv = max(0.001, dot(n, uV));
  float dif = id == 4 ? max(0.0, (ndl + 0.25) / 1.25) : max(0.0, ndl);
  float hm = 0.5 + 0.5 * dot(n, uUP); vec3 amb = mix(vec3(0.22, 0.16, 0.26), vec3(0.66, 0.64, 0.8), hm) * ao * uAmb;
  vec3 r = 2.0 * ndv * n - uV; float ec; float ev = env(r, rough, ec);
  float fk = pow(1.0 - ndv, 5.0) * (1.0 - rough * 0.7); vec3 Fr = F0 + (1.0 - F0) * fk;
  vec3 hh = normalize(uLK + uV); float nh = max(0.0, dot(n, hh)), pw = 2.0 / (rough * rough + 0.004), spec = pow(nh, pw) * (pw + 2.0) / 8.0 * max(0.0, ndl) * 0.9;
  float aoS = min(1.0, ao * 0.85 + 0.15) * (1.0 - cav * 0.6);
  float rimT = pow(1.0 - ndv, 2.6) * max(0.0, dot(n, uLR) + 0.35) * ao;
  vec3 KEYC = vec3(1.5, 1.42, 1.36), RIMC = uRim, c;
  if (metal > 0.5) c = alb * (dif * KEYC * 0.7 + amb * 0.5) + Fr * (ev * aoS + spec * KEYC) + ec * RIMC * Fr * aoS * 0.7;
  else { float sk = id == 5 ? 5.0 : 2.5; c = alb * (dif * KEYC + amb) + Fr * (ev * aoS * 0.6 + spec * KEYC * sk) + ec * RIMC * 0.15; }
  c += rimT * RIMC * 0.45;
  if (coat > 0.0) { float ccF = 0.04 + 0.96 * pow(1.0 - ndv, 5.0), ec2; float ccE = env(r, 0.03, ec2); float ccS = pow(nh, 900.0) * 120.0 * max(0.0, ndl); float kk = (0.55 * ccF * (ccE + ec2 * 0.8) * aoS + 0.025 * ccS) * coat; c += kk * vec3(0.95, 0.93, 1.05); }
  c *= 1.0 - grime * 0.55; c += em; c = frostFx(c, L);
  gl_FragColor = vec4(vec3(tone(c.r), tone(c.g), tone(c.b)) * uAlpha, uAlpha);
}`;
  /* (v479 TP) ready(): GLM without a stall. Where KHR_parallel_shader_compile exists the program is compiled and linked in the
     background (compile(true) checks nothing; PEND holds it) and ready() is false until COMPLETION_STATUS_KHR says it is done, then
     linked and true; ok() keeps its old contract (a pending program is finished there, blocking as before) */
  let PEND = null, PAR = null, ASYNC = false, HOLD = false;
  /* (v479 TP) hold(true): until the program exists, ok() answers false instead of compiling (the town holds GLM while a new player's
     "Building the town" cover goes up, so no caller compiles the whole shader inside a frame); and while ready()'s background compile
     runs, ok() answers false at once instead of waiting for it (callers draw their 2D for those seconds) */
  function hold(on) { HOLD = !!on; }
  function ready() { ASYNC = true; let r = false; try { r = ok(); } finally { ASYNC = false; } if (!r) return false;
    if (PEND) { if (PAR && !gl.getProgramParameter(PEND, PAR.COMPLETION_STATUS_KHR)) return false; try { compile(false, PEND); } catch (e) { failed = true; gl = null; return false; } } return true; }
  function compile(async, pend) { PEND = null; if (!pend) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!async && !gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('GLM shader: ' + gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(p, 0, 'aP'); gl.bindAttribLocation(p, 1, 'aN'); gl.bindAttribLocation(p, 2, 'aA'); gl.linkProgram(p);
    if (async) { PEND = p; return; } pend = p; }   /* (v479 TP: left compiling in the background; ready() / ok() finish it) */
    const p = pend;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('GLM link: ' + gl.getProgramInfoLog(p));
    prog = p; U = {}; for (const n of ['uR0', 'uR1', 'uR2', 'uT', 'uPX', 'uPY', 'uPD', 'uCl', 'uV', 'uLK', 'uLS', 'uLR', 'uUP', 'uGlow', 'uAlpha', 'uKind', 'uFx', 'uRim', 'uAmb', 'uLow', 'uWear', 'uGlow2', 'uSpill', 'uTime', 'uOutV', 'uOutF', 'uClip', 'uM0', 'uM1', 'uM2', 'uOcc', 'uNOcc']) U[n] = gl.getUniformLocation(p, n);
    ext32 = isGL2 ? true : gl.getExtension('OES_element_index_uint'); gen++;
  }
  /* is WebGL ready (made on first call)? */
  function ok() {
    if (failed) return false;
    if (!ASYNC && ((HOLD && (!prog || PEND)) || (gl && PEND && PAR && !gl.isContextLost() && !gl.getProgramParameter(PEND, PAR.COMPLETION_STATUS_KHR)))) return false;   /* (v479 TP) */
    if (gl && PEND && !ASYNC && !gl.isContextLost()) { try { compile(false, PEND); } catch (e) { failed = true; gl = null; return false; } }   /* (v479 TP: a program left compiling by ready() is finished here: ok()'s old contract) */
    if (gl) { const L = lost || gl.isContextLost(), t = typeof performance !== 'undefined' ? performance.now() : Date.now(); if (!L) { lostT = 0; return true; } if (!lostT) lostT = t; if (t - lostT < 1500) return false;
      gl = null; cv = null; prog = null; lost = false; lostT = 0; PEND = null; }   // (lost and not restored: drop it and make a fresh context; the meshes upload again, their buffers are tagged by gen)
    try {
      if (typeof document === 'undefined') { failed = true; return false; }
      cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
      const opt = { alpha: true, premultipliedAlpha: true, antialias: !(typeof window !== 'undefined' && window.__GLNOAA), depth: true, stencil: false, preserveDrawingBuffer: false, powerPreference: 'default' };
      gl = cv.getContext('webgl2', opt); isGL2 = !!gl; if (!gl) gl = cv.getContext('webgl', opt) || cv.getContext('experimental-webgl', opt);
      if (!gl) { failed = true; return false; }
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }, false);
      cv.addEventListener('webglcontextrestored', () => { try { compile(); lost = false; } catch (e) { failed = true; } }, false);
      try { const di = gl.getExtension('WEBGL_debug_renderer_info'), rn = String(di ? gl.getParameter(di.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); soft = /swiftshader|llvmpipe|software|softpipe/i.test(rn); } catch (e) { soft = false; }   // (a CPU rasteriser: the model then renders at reduced resolution)
      gen++; PAR = ASYNC ? gl.getExtension('KHR_parallel_shader_compile') : null; compile(!!PAR); return true;   /* (v479 TP: in the background when ready() asked and the extension is there) */
    } catch (e) { failed = true; gl = null; return false; }
  }
  function upload(M) {
    if (M.gl && M.gl.gen === gen) return M.gl;
    if (M.idx instanceof Uint32Array && !ext32) return null;
    const mk = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
    M.gl = { gen, p: mk(gl.ARRAY_BUFFER, M.pos), n: mk(gl.ARRAY_BUFFER, M.nrm), a: mk(gl.ARRAY_BUFFER, M.att), i: mk(gl.ELEMENT_ARRAY_BUFFER, M.idx), it: M.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, n3: M.idx.length };
    return M.gl;
  }
  /* refresh a mesh's attributes (occlusion) after it changed */
  /* touchGeo(M): a mesh whose positions and normals were rewritten in place (a tube rebuilt along a moving curve) */
  function touchGeo(M) { if (M.gl && gl && M.gl.gen === gen) { gl.bindBuffer(gl.ARRAY_BUFFER, M.gl.p); gl.bufferData(gl.ARRAY_BUFFER, M.pos, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, M.gl.n); gl.bufferData(gl.ARRAY_BUFFER, M.nrm, gl.DYNAMIC_DRAW); } }
  function touch(M) { if (M.gl && gl && M.gl.gen === gen) { gl.bindBuffer(gl.ARRAY_BUFFER, M.gl.a); gl.bufferData(gl.ARRAY_BUFFER, M.att, gl.STATIC_DRAW); } }
  /* render a frame: W x H pixels; S = { px, py, pd (projection rows), cl ([ax, bx, ay, by]), v, lk, ls, lr, up, low };
     items: [{ mesh, R0, R1, R2, T (part -> world), alpha, glow, kind, wear }] (opaque ones first). Returns the canvas. */
  let calls = 0, tris = 0, LX = null; const RIM0 = [0.8, 0.55, 1.45], AMB0 = [1, 1, 1];   // (the defaults: Susano O's violet rim)
  const KEPT = new Int32Array(16); let KI = 0;   /* v460 R3: the sizes (W, H) of the last 8 kept passes, for the canvas's envelope (render) */
  const OUTC = [0.012, 0.03, 0.1];
  function render(W, H, S, items) {
    if (!ok()) return null;
    if (typeof PERF !== 'undefined' && W * H > 64) PERF.copy();   /* (v439 SP: a model pass, laid on the canvas by its caller: counted for the readout) */
    /* (v434 PO) S.keep: a pass whose size wanders a few pixels every frame (a boss's box following its moving parts) no longer
       reallocates the drawing buffer and its depth buffer every frame: the canvas is kept while it holds W x H and is not much
       larger (sizes rounded up to 32 px when it must change), and the picture is drawn into its top-left W x H, which is what
       every caller copies out (source rectangle 0, 0, W, H). window.__PO_OFF = 1: resized to W x H every time, as v433 */
    /* v460 R3: S.keep 'r3' (the six-star summons' model passes, which all copy out 0, 0, W, H): kept as keep 1. And while kept
       passes of different sizes take turns (a Rift 03 boss's pass and a summon's in the same frame: measured 2 reallocations of the
       canvas and its depth buffer a frame, 0 without the summon) the canvas is sized to the envelope of the last 8 kept passes
       (the widest, the tallest) and shrunk only when it holds 1.35x more than that envelope (4x / 1.5 Mpx for keep 2), instead of
       to each pass in turn. window.__R3_OFF = 1: as v459 (keep 'r3' then not kept, the canvas sized to each pass) */
    const R3 = !(typeof window !== 'undefined' && window.__R3_OFF === 1), K0 = S.keep === 'r3' ? (R3 ? 1 : 0) : S.keep;
    let VY = 0; const keep = K0 && !(typeof window !== 'undefined' && window.__PO_OFF === 1);
    if (keep && R3) { KEPT[KI] = W; KEPT[KI + 1] = H; KI = (KI + 2) % KEPT.length; let eW = W, eH = H; for (let i = 0; i < KEPT.length; i += 2) { if (KEPT[i] > eW) eW = KEPT[i]; if (KEPT[i + 1] > eH) eH = KEPT[i + 1]; }
      if (cv.width < W || cv.height < H || cv.width * cv.height > (K0 === 2 ? Math.max(eW * eH * 4, 1.5e6) : eW * eH * 1.35)) { cv.width = Math.ceil(eW / 32) * 32; cv.height = Math.ceil(eH / 32) * 32; } VY = cv.height - H; }
    else
    /* (v446 AL) S.keep === 2: passes of different sizes taking turns in one frame (a body's pass, then its effect meshes') keep the canvas
       at the larger one instead of trading it back and forth (shrunk only when it holds more than 4x the pass and 1.5 Mpx) */
    if (keep) { if (cv.width < W || cv.height < H || (S.keep === 2 ? cv.width * cv.height > Math.max(W * H * 4, 1.5e6) : cv.width * cv.height > W * H * 1.35)) { cv.width = Math.ceil(Math.max(W, S.keep === 2 ? Math.min(cv.width, W * 2) : 0) / 32) * 32; cv.height = Math.ceil(Math.max(H, S.keep === 2 ? Math.min(cv.height, H * 2) : 0) / 32) * 32; } VY = cv.height - H; }
    else if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    gl.viewport(0, VY, W, H); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog);
    gl.uniform3fv(U.uPX, S.px); gl.uniform3fv(U.uPY, S.py); gl.uniform3fv(U.uPD, S.pd); gl.uniform4fv(U.uCl, S.cl);
    gl.uniform3fv(U.uV, S.v); gl.uniform3fv(U.uLK, S.lk); gl.uniform3fv(U.uLS, S.ls); gl.uniform3fv(U.uLR, S.lr); gl.uniform3fv(U.uUP, S.up); gl.uniform1f(U.uLow, S.low ? 1 : 0); gl.uniform1f(U.uTime, S.t || 0); if (S.clip) gl.uniform3f(U.uClip, 1, S.clip[0], S.clip[1] || 0.05); else gl.uniform3f(U.uClip, 0, 0, 0); if (S.occ && U.uOcc) { gl.uniform4fv(U.uOcc, S.occ); gl.uniform1f(U.uNOcc, S.nocc || 0); } else gl.uniform1f(U.uNOcc, 0); gl.uniform3fv(U.uRim, S.rim || RIM0); gl.uniform3fv(U.uAmb, S.amb || AMB0);
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
    calls = 0; tris = 0; let lastM = null;
    const bindM = g => { if (lastM !== g) { gl.bindBuffer(gl.ARRAY_BUFFER, g.p); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, g.n); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, g.a); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.i); lastM = g; } };
    // the outline (S.outline: its thickness in pixels of this image; off when absent): every opaque item that has not opted out
    // (item.outline === false) is drawn first as a hull pushed out along its normals by that many pixels and set back in
    // depth, in one flat colour (S.outlineCol, a dark blue by default); the items then draw over their own hulls
    if (S.outline > 0) { const oc = S.outlineCol || OUTC; gl.uniform3f(U.uOutV, 2 * S.outline / W, 2 * S.outline / H, S.outlineBias || 0.006); gl.uniform4f(U.uOutF, oc[0], oc[1], oc[2], 1); gl.depthMask(true);
      for (const it of items) { if (it.outline === false || !(it.alpha > 0.6)) continue; const g = upload(it.mesh); if (!g) continue; bindM(g);
        gl.uniform3fv(U.uR0, it.R0); gl.uniform3fv(U.uR1, it.R1); gl.uniform3fv(U.uR2, it.R2); gl.uniform3fv(U.uT, it.T); gl.uniform1f(U.uAlpha, it.alpha > 0.995 ? 1 : it.alpha);
        gl.drawElements(gl.TRIANGLES, it.cnt || g.n3, g.it, (it.first || 0) * (g.it === gl.UNSIGNED_INT ? 4 : 2)); calls++; tris += (it.cnt || g.n3) / 3; } }   /* (v415 TI: it.first, it.cnt draw one stretch of a mesh's indices - one stone of a merged bone) */
    gl.uniform3f(U.uOutV, 0, 0, 0); gl.uniform4f(U.uOutF, 0, 0, 0, 0);
    for (const it of items) { const g = upload(it.mesh); if (!g) continue;
      if (lastM !== g) { gl.bindBuffer(gl.ARRAY_BUFFER, g.p); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, g.n); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, g.a); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.i); lastM = g; }
      gl.uniform3fv(U.uR0, it.R0); gl.uniform3fv(U.uR1, it.R1); gl.uniform3fv(U.uR2, it.R2); gl.uniform3fv(U.uT, it.T); gl.uniform3fv(U.uM0, it.R0); gl.uniform3fv(U.uM1, it.R1); gl.uniform3fv(U.uM2, it.R2);
      gl.uniform1f(U.uAlpha, it.alpha); gl.uniform1f(U.uFx, it.fx || 0); gl.uniform1f(U.uGlow2, it.glow2 || 0); gl.uniform1f(U.uSpill, it.spill || 0); gl.uniform1f(U.uGlow, it.glow); gl.uniform1f(U.uKind, it.kind || 0); gl.uniform1f(U.uWear, it.wear == null ? 1 : it.wear);
      gl.depthMask(it.alpha > 0.995);
      gl.drawElements(gl.TRIANGLES, it.cnt || g.n3, g.it, (it.first || 0) * (g.it === gl.UNSIGNED_INT ? 4 : 2)); calls++; tris += (it.cnt || g.n3) / 3; }   /* (v415 TI) */
    gl.depthMask(true);
    return cv;
  }
  /* halos(c, list): soft feathered light discs composited with 'lighter' over what is drawn (a ring's, a blade edge's, a
     flower's inner glow). list = [{ x, y, r, a, col, sy }] in the canvas's own units: r the radius, a the strength 0..1, col a
     '#RRGGBB' (see HALO for the stock ones), sy an optional vertical squash (an ellipse on the floor plane). */
  const HALO = { mint: '#7CFFC4', pink: '#FF7EB0', pearl: '#FFF1DC', gold: '#FFD98A', ice: '#3FA8FF', engine: '#6A4DFF' }, HSPR = {};
  function haloSprite(col) { let s = HSPR[col]; if (s) return s; if (typeof document === 'undefined') return null; s = document.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, col); gr.addColorStop(0.35, col + '88'); gr.addColorStop(0.7, col + '22'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (HSPR[col] = s); }
  function halos(c, list) { if (!list || !list.length) return; c.save(); c.globalCompositeOperation = 'lighter';
    for (const h of list) { const a = Math.max(0, Math.min(1, h.a == null ? 0.3 : h.a)); if (!(a > 0.004) || !(h.r > 0)) continue; const sp = haloSprite(HALO[h.col] || h.col || HALO.mint); if (!sp) break; const ry = h.r * (h.sy == null ? 1 : h.sy); c.globalAlpha = a; c.drawImage(sp, h.x - h.r, h.y - ry, h.r * 2, ry * 2); }
    c.restore(); }
  /* (v426 BL) free a mesh's GPU buffers (its arrays stay: it uploads again when next drawn) */
  function free(M) { if (M && M.gl && gl && M.gl.gen === gen && !gl.isContextLost()) { try { gl.deleteBuffer(M.gl.p); gl.deleteBuffer(M.gl.n); gl.deleteBuffer(M.gl.a); gl.deleteBuffer(M.gl.i); } catch (e) {} } if (M) M.gl = null; }
  return { builder, ok, render, touch, touchGeo, halos, HALO, free /* v426 BL */, ready, hold /* v479 TP */, get compiled() { return !!prog && !PEND; } /* v479 TP */, get parallel() { return !!PAR; } /* v479 TP */, get stats() { return { calls, tris, gl2: isGL2, lost, failed, soft }; }, get soft() { return soft; }, get canvas() { return cv; }, loseForTest() { LX = gl && gl.getExtension('WEBGL_lose_context'); if (LX) LX.loseContext(); return !!LX; }, restoreForTest() { if (LX) LX.restoreContext(); } };
})();
