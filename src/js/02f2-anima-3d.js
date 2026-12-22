/* ---------- Anima 3D: cel-shaded models with real limbs ----------
   Each Anima is built from 3D parts (oriented ellipsoids, capsule limbs, flat fins and decals for eyes) posed by a rig:
   legs swing from the hip and bend at the knee, heads turn and nod, tails and wings follow through. Every part is
   projected by a small orthographic camera pitched down a little, sorted far to near and painted cel-shaded: a flat
   fill, a shadow band, a highlight band, an ink outline and a glossy blob. Turning round is a real turn in 3D.
   Everything is drawn straight onto the target canvas, so nothing is clipped by an offscreen box.
   Model space: f forward, s across, h up; one unit is size / 110 px; the feet stand on h = 0. */
const Anima3D = (() => {
  const TAU = Math.PI * 2, INK = '#1E1428';
  const sh = (h, k) => shadeC(h, k);
  const rgba = (h, a) => { const [r, g, b] = hexRGB(h); return `rgba(${r},${g},${b},${a})`; };
  const lerp = (a, b, u) => a + (b - a) * u, clamp01 = v => Math.max(0, Math.min(1, v));
  const PITCH = 0.38, CP = Math.cos(PITCH), SP = Math.sin(PITCH);
  let R = null;   // the render in progress
  /* ---- the camera ---- */
  const mw = (f, s, h) => [f * R.sy + s * R.cy, -f * R.cy + s * R.sy, h];
  const proj = w => [R.x + w[0] * R.u, R.y - (w[2] * CP + w[1] * SP) * R.u, w[1] * CP - w[2] * SP];
  const P = p => proj(mw(p[0], p[1], p[2]));
  const dirS = v => { const w = mw(v[0], v[1], v[2]); return [w[0] * R.u, -(w[2] * CP + w[1] * SP) * R.u, w[1] * CP - w[2] * SP]; };
  /* ---- vectors ---- */
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mix3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  /* a part's own axes: turned (yaw about up), tipped (pitch about its side) and rolled (about its forward) */
  function basis(yaw, pitch, roll) {
    const cy = Math.cos(yaw || 0), sy = Math.sin(yaw || 0), cp = Math.cos(pitch || 0), sp = Math.sin(pitch || 0), cr = Math.cos(roll || 0), sr = Math.sin(roll || 0);
    let F = [cy, sy, 0], S = [-sy, cy, 0], H = [0, 0, 1];
    const F2 = add(mul(F, cp), mul(H, sp)), H2 = add(mul(F, -sp), mul(H, cp)); F = F2; H = H2;
    const S2 = add(mul(S, cr), mul(H, sr)), H3 = add(mul(S, -sr), mul(H, cr)); return [F, S2, H3];
  }
  // rotate a model point about the vertical axis through o by a, or about a horizontal side axis by p
  const rotH = (p, o, a) => { const c = Math.cos(a), s = Math.sin(a), x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * c - y * s, o[1] + x * s + y * c, p[2]]; };
  const rotS = (p, o, a) => { const c = Math.cos(a), s = Math.sin(a), x = p[0] - o[0], z = p[2] - o[2]; return [o[0] + x * c - z * s, p[1], o[2] + x * s + z * c]; };
  /* ---- the cel shader ---- */
  const LX = -0.55, LY = -0.83;
  function toon(c, path, o) {
    const col = o.col, shade = o.shade || sh(col, -0.3), hi = o.hi === false ? null : (o.hi || sh(col, 0.3)), line = o.line || sh(col, -0.72), r = o.r || 10;
    const d2 = r * (o.d2 == null ? 0.3 : o.d2), d1 = r * (o.d1 == null ? 0.14 : o.d1);
    c.save(); c.globalAlpha = R.alpha * (o.alpha == null ? 1 : o.alpha);
    c.beginPath(); path(c); c.fillStyle = col; c.fill();
    if (!o.flat) {
      c.save(); c.beginPath(); path(c); c.clip();
      c.beginPath(); path(c); c.save(); c.translate(LX * d2, LY * d2); path(c); c.restore(); c.fillStyle = shade; c.fill('evenodd');
      if (o.shade2 !== false) { c.beginPath(); path(c); c.save(); c.translate(LX * d2 * 1.8, LY * d2 * 1.8); path(c); c.restore(); c.fillStyle = o.shade2 || sh(shade, -0.2); c.fill('evenodd'); }
      if (hi) { c.beginPath(); path(c); c.save(); c.translate(-LX * d1, -LY * d1); path(c); c.restore(); c.fillStyle = hi; c.fill('evenodd'); }
      if (o.glowCol) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= o.glowA == null ? 0.5 : o.glowA; c.beginPath(); path(c); c.save(); c.translate(LX * d2 * 1.1, LY * d2 * 1.1); path(c); c.restore(); c.fillStyle = o.glowCol; c.fill('evenodd'); c.restore(); }
      if (o.inner) o.inner(c);
      c.restore();
    }
    if (o.line !== false) { c.beginPath(); path(c); c.lineWidth = o.lw || Math.max(1, R.u * 1.5); c.strokeStyle = line; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
    if (o.spec && o.specAt) { c.save(); c.translate(o.specAt[0], o.specAt[1]); c.rotate(-0.7); c.fillStyle = `rgba(255,255,255,${typeof o.spec === 'number' ? o.spec : 0.8})`; const sr = r * (o.specR || 0.17); c.beginPath(); c.ellipse(0, 0, sr, sr * 0.45, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(sr * 1.5, sr * 0.55, sr * 0.28, 0, TAU); c.fill(); c.restore(); }
    c.restore();
  }
  /* ---- parts ---- */
  const push = it => { R.items.push(it); return it; };
  // an ellipsoid: centre, half-axes along its own forward / side / up, colours and style
  function ell(c3, ax, o) {
    o = o || {}; const B = o.B || basis(o.yaw, o.pitch, o.roll), v = [dirS(mul(B[0], ax[0])), dirS(mul(B[1], ax[1])), dirS(mul(B[2], ax[2]))];
    const sxx = v[0][0] ** 2 + v[1][0] ** 2 + v[2][0] ** 2, sxy = v[0][0] * v[0][1] + v[1][0] * v[1][1] + v[2][0] * v[2][1], syy = v[0][1] ** 2 + v[1][1] ** 2 + v[2][1] ** 2;
    const tr = sxx + syy, det = sxx * syy - sxy * sxy, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det)), rx = Math.sqrt(tr / 2 + disc), ry = Math.sqrt(Math.max(1e-6, tr / 2 - disc)), rot = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    const p = P(c3), r = Math.min(rx, ry);
    if (rx - ry < 0.6 && !o.inner && !o.glowCol && o.sprite !== false) return push({ d: p[2] + (o.z || 0), draw: c => sphereSprite(c, p[0], p[1], (rx + ry) / 2, o), p, rx, ry });
    return push({ d: p[2] + (o.z || 0), draw: c => toon(c, g => g.ellipse(p[0], p[1], Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU), Object.assign({ r, specAt: [p[0] - r * 0.38 - (rx - r) * 0.2, p[1] - r * 0.45] }, o)), p, rx, ry });
  }
  /* round parts look the same from every side, so each is painted once into a sprite and stamped */
  const SPR = new Map();
  function sphereSprite(c, x, y, r, o) {
    const tr = c.getTransform(), sc = Math.max(0.5, Math.hypot(tr.a, tr.b)), rr = Math.max(1, Math.round(r * sc * 2) / 2), lw = (o.lw || Math.max(1, R.u * 1.5)) * sc;
    const key = `${o.col}|${o.shade}|${o.hi}|${o.line}|${rr}|${o.spec || 0}|${Math.round(lw * 2)}|${o.d1}|${o.d2}|${o.flat ? 1 : 0}`;
    let cv = SPR.get(key);
    if (!cv) { const pad = Math.ceil(lw + 2), S = Math.ceil(rr * 2 + pad * 2); cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), a0 = R.alpha; R.alpha = 1;
      try { toon(g, gg => gg.arc(S / 2, S / 2, rr, 0, TAU), Object.assign({}, o, { r: rr, lw, alpha: 1, specAt: [S / 2 - rr * 0.38, S / 2 - rr * 0.45] })); } finally { R.alpha = a0; }
      if (SPR.size > 600) SPR.clear(); SPR.set(key, cv); }
    c.save(); c.globalAlpha = R.alpha * (o.alpha == null ? 1 : o.alpha); c.drawImage(cv, x - cv.width / (2 * sc), y - cv.height / (2 * sc), cv.width / sc, cv.height / sc); c.restore();
  }
  const sphere = (c3, r, o) => ell(c3, [r, r, r], o);
  // a capsule along model points, radius rf(u) (u 0..1 along it)
  function capsulePath(sp, w) {
    const n = sp.length - 1, L = [], Rt = [];
    for (let i = 0; i <= n; i++) { const a = sp[Math.max(0, i - 1)], b = sp[Math.min(n, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy); if (d < 1e-3) { dx = 1; dy = 0; } else { dx /= d; dy /= d; } L.push([sp[i][0] - dy * w[i], sp[i][1] + dx * w[i], dx, dy]); Rt.push([sp[i][0] + dy * w[i], sp[i][1] - dx * w[i]]); }
    const out = L.map(p => [p[0], p[1]]);
    const cap = (i, dir) => { const [dx, dy] = [L[i][2] * dir, L[i][3] * dir], a0 = Math.atan2(dx, -dy); for (let k = 1; k < 8; k++) { const a = a0 - k / 8 * Math.PI; out.push([sp[i][0] + Math.cos(a) * w[i], sp[i][1] + Math.sin(a) * w[i]]); } };
    cap(n, 1); for (let i = n; i >= 0; i--) out.push(Rt[i]); cap(0, -1);
    return c => { c.moveTo((out[0][0] + out[out.length - 1][0]) / 2, (out[0][1] + out[out.length - 1][1]) / 2); for (let i = 0; i < out.length; i++) { const p = out[i], q = out[(i + 1) % out.length]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } c.closePath(); };
  }
  function tube(pts, rf, o) {
    o = o || {}; const sp = pts.map(P), n = pts.length - 1, w = pts.map((p, i) => Math.max(0.4, rf(n ? i / n : 0) * R.u)), d = sp.reduce((a, p) => a + p[2], 0) / sp.length;
    const r = Math.max(...w); return push({ d: d + (o.z || 0), draw: c => toon(c, capsulePath(sp, w), Object.assign({ r, d2: 0.4, d1: 0.2, spec: false }, o)), sp });
  }
  // a flat or shaped polygon through model points (fins, ears, petals), smoothed
  function blob(pts, o) {
    o = o || {}; const sp = pts.map(P), d = sp.reduce((a, p) => a + p[2], 0) / sp.length, xs = sp.map(p => p[0]), ys = sp.map(p => p[1]), r = Math.max(2, Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2);
    const path = o.sharp ? c => { c.moveTo(sp[0][0], sp[0][1]); for (let i = 1; i < sp.length; i++) c.lineTo(sp[i][0], sp[i][1]); c.closePath(); } : c => { const n = sp.length; c.moveTo((sp[0][0] + sp[n - 1][0]) / 2, (sp[0][1] + sp[n - 1][1]) / 2); for (let i = 0; i < n; i++) { const p = sp[i], q = sp[(i + 1) % n]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } c.closePath(); };
    return push({ d: d + (o.z || 0), draw: c => toon(c, path, Object.assign({ r, spec: false }, o)), sp });
  }
  // a custom painter at a depth, given the projected anchor
  function decal(c3, fn, z) { const p = P(c3); return push({ d: p[2] + (z || 0), draw: c => { c.save(); c.globalAlpha = R.alpha; fn(c, p); c.restore(); } }); }
  // a frame on a surface (centre, outward normal): screen vectors of its side and up, and how much it faces us
  function surfFrame(c3, n3, r) {
    n3 = norm(n3); let up = sub([0, 0, 1], mul(n3, n3[2])); if (Math.hypot(...up) < 1e-3) up = [1, 0, 0]; up = norm(up); const side = cross(up, n3);
    let ex = dirS(mul(side, r)), ey = dirS(mul(up, -r)); if (ex[0] < 0) ex = mul(ex, -1);
    const nd = dirS(n3)[2]; return { ex, ey, face: -nd };
  }
  // a big cartoon eye on a surface: white, iris, pupil, two catchlights, lids; it turns with the head
  function eye(c3, n3, r, o) {
    o = o || {}; const F = surfFrame(c3, n3, r); if (F.face < -0.05) return null;
    return decal(c3, (c, p) => {
      c.transform(F.ex[0] / r, F.ex[1] / r, F.ey[0] / r, F.ey[1] / r, p[0], p[1]);
      const ry = r * (o.tall || 1.08), bl = o.blink || 0, look = o.look || [0.15, 0.1], iris = o.iris || '#4A8AE0', lw = Math.max(1, R.u * (o.lw || 1.3)) * r / Math.max(1e-3, Math.hypot(F.ex[0], F.ex[1]));
      if (bl > 0.8) { c.strokeStyle = o.line || INK; c.lineWidth = lw * 1.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-r * 0.95, 0); c.quadraticCurveTo(0, ry * 0.55, r * 0.95, 0); c.stroke(); return; }
      c.save(); c.scale(1, 1 - bl * 0.9);
      c.fillStyle = o.white || '#FFFFFF'; c.beginPath(); c.ellipse(0, 0, r, ry, 0, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.ellipse(0, 0, r, ry, 0, 0, TAU); c.clip();
      const ix = look[0] * r * 0.32, iy = look[1] * ry * 0.3 + ry * 0.06, ir = r * (o.irisR || 0.7);
      c.fillStyle = sh(iris, -0.4); c.beginPath(); c.ellipse(ix, iy, ir, ir * 1.06, 0, 0, TAU); c.fill();
      const g = c.createRadialGradient(ix, iy + ir * 0.35, ir * 0.1, ix, iy, ir); g.addColorStop(0, sh(iris, 0.55)); g.addColorStop(0.6, iris); g.addColorStop(1, sh(iris, -0.25)); c.fillStyle = g; c.beginPath(); c.ellipse(ix, iy + ir * 0.06, ir * 0.9, ir * 0.94, 0, 0, TAU); c.fill();
      c.fillStyle = o.pupil || '#120818'; const pr = ir * (o.pupilR || 0.48); c.beginPath(); c.ellipse(ix, iy, pr * (o.slit ? 0.38 : 1), pr * (o.slit ? 1.3 : 1.05), 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, -ry * 0.82, r * 1.2, ry * 0.42, 0, 0, TAU); c.fill();
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(ix - ir * 0.36, iy - ir * 0.4, ir * 0.3, ir * 0.22, -0.5, 0, TAU); c.fill(); c.beginPath(); c.arc(ix + ir * 0.34, iy + ir * 0.34, ir * 0.12, 0, TAU); c.fill();
      if (o.lid) { c.fillStyle = o.lidCol || '#3A3040'; c.beginPath(); c.moveTo(-r * 1.2, -ry * (1 - o.lid * 1.2)); c.lineTo(r * 1.2, -ry * (1 - o.lid * 2.4)); c.lineTo(r * 1.2, -ry * 1.3); c.lineTo(-r * 1.2, -ry * 1.3); c.closePath(); c.fill(); }
      c.restore();
      c.strokeStyle = o.line || INK; c.lineWidth = lw; c.beginPath(); c.ellipse(0, 0, r, ry, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); c.lineWidth = lw * 0.5; c.beginPath(); c.ellipse(0, 0, r, ry, 0, 0, TAU); c.stroke();
      if (o.lid) { c.lineWidth = lw; c.beginPath(); c.moveTo(-r * 1.02, -ry * (1 - o.lid * 1.2) * 0.96); c.lineTo(r * 1.0, -ry * (1 - o.lid * 2.4) * 0.96); c.stroke(); }
      if (o.lash) { c.lineWidth = lw * 0.9; c.lineCap = 'round'; c.beginPath(); c.moveTo(r * 0.85, -ry * 0.55); c.quadraticCurveTo(r * 1.25, -ry * 0.75, r * 1.35, -ry * 1.05); c.stroke(); }
      c.restore();
    }, (o.z || 0) - 0.5);
  }
  // a flat mark painted on a surface (blush, mouth, nose, star): fn draws in a frame where the surface's side is x and up is -y
  function mark(c3, n3, r, fn, z) { const F = surfFrame(c3, n3, r); if (F.face < 0.02) return null; return decal(c3, (c, p) => { c.transform(F.ex[0] / r, F.ex[1] / r, F.ey[0] / r, F.ey[1] / r, p[0], p[1]); fn(c, r, F.face); }, (z || 0) - 0.4); }
  // glows and flames: drawn after the body ('back' ones before it)
  const fx = (fn, back) => (back ? R.back : R.fx).push(fn);
  function glowAt(c3, r, col, a, back) { fx(c => { const p = P(c3), s = r * R.u; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = R.alpha * (a == null ? 0.6 : a); blitSized(c, glowSprite(col), p[0] - s, p[1] - s, s * 2, s * 2); c.restore(); }, back); }
  // a cartoon flame licking up from a model point: outer, middle and white-hot core, flickering
  function flame(c3, w, h, seed, cols, o) {
    o = o || {}; const p = P(c3), t = R.t, fl = 0.8 + 0.2 * Math.sin(t * 11 + seed * 3.1) + 0.1 * Math.sin(t * 23 + seed), lean = Math.sin(t * 4 + seed) * 0.25 + (o.lean || 0);
    const draw = c => { const W = w * R.u, H = h * R.u * fl; [[1, cols[0]], [0.66, cols[1]], [0.36, cols[2]]].forEach(([k, col], li) => { c.fillStyle = col; c.strokeStyle = li ? 'rgba(0,0,0,0)' : (o.line || '#8A1A1A'); c.lineWidth = Math.max(1, R.u * 1.2); c.beginPath(); c.moveTo(p[0] - W * k, p[1]); c.bezierCurveTo(p[0] - W * k * 1.1, p[1] - H * k * 0.5, p[0] + lean * W - W * k * 0.2, p[1] - H * k * 0.75, p[0] + lean * W * 1.6, p[1] - H * k); c.bezierCurveTo(p[0] + lean * W + W * k * 0.3, p[1] - H * k * 0.7, p[0] + W * k * 1.1, p[1] - H * k * 0.45, p[0] + W * k, p[1]); c.quadraticCurveTo(p[0], p[1] + W * k * 0.7, p[0] - W * k, p[1]); if (!li && o.line !== false) c.stroke(); c.fill(); }); };
    if (o.depth) push({ d: p[2] + (o.z || 0), draw: c => { c.save(); c.globalAlpha = R.alpha * (o.alpha || 1); draw(c); c.restore(); } });
    else fx(c => { c.save(); c.globalAlpha = R.alpha * (o.alpha || 1); if (o.add) c.globalCompositeOperation = 'lighter'; draw(c); c.restore(); }, o.back);
  }
  /* ---- shared limbs ---- */
  // a leg from the hip: it swings by `swing` (radians, forward positive), its foot lifts by `lift`, the knee bends forward
  // (kneeDir +1, front legs) or back (-1, hind legs); planted feet stay on the ground
  function leg(hip, len, swing, lift, kneeDir, rT, rS, o) {
    const foot = [hip[0] + Math.sin(swing) * len * 0.9, hip[1], lift];
    const mid = [lerp(hip[0], foot[0], 0.5) + kneeDir * (1.5 + lift * 0.5) * (o.knee == null ? 1 : o.knee), hip[1], lerp(hip[2], foot[2], 0.52)];
    tube([hip, mid], u => lerp(rT, (rT + rS) / 2, u), o); tube([mid, foot], u => lerp((rT + rS) / 2, rS, u), o);
    return foot;
  }
  /* ---- drawing ---- */
  const MODELS = {};
  function has(id) { return !!MODELS[id]; }
  function draw(c, id, k, x, y, size, t, o) {
    o = o || {}; const fk = o.fk != null ? o.fk : (o.flip ? -1 : 1), yaw = (o.yaw != null ? o.yaw : fk * (MODELS[id].yaw || 0.72)) + (o.yawAdd || 0);
    R = { c, x, y, u: size / 110, cy: Math.cos(yaw), sy: Math.sin(yaw), yaw, t, alpha: o.alpha == null ? 1 : o.alpha, items: [], fx: [], back: [], k };
    try {
      MODELS[id](k, t, o);
      R.back.forEach(f => f(c));
      R.items.sort((a, b) => b.d - a.d); R.items.forEach(it => it.draw(c));
      R.fx.forEach(f => f(c));
    } finally { R = null; }
  }
  /* the helpers a model can use */
  const H = { TAU, INK, sh, rgba, lerp, clamp01, add, sub, mul, dot, cross, norm, mix3, basis, rotH, rotS, ell, sphere, tube, blob, decal, eye, mark, fx, glowAt, flame, leg, P, get R() { return R; } };

  /* ================= the models ================= */

  /* Samael (Aries): a lamb of black wool with ember horns; the wool turns ash-grey, then burns white-hot as it ascends */
  const FIRE3 = ['#FF4A26', '#FFA43A', '#FFF2B0'], FIRE3R = ['#E8283C', '#FF7A3D', '#FFE9A0'];
  // points spread evenly over the upper part of a unit sphere (for wool, scales, feathers)
  const fib = (n, top, seed) => { const out = [], ga = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const z = 1 - (i + 0.5) / n * (1 + top), r = Math.sqrt(Math.max(0, 1 - z * z)), a = i * ga + (seed || 0); out.push([Math.cos(a) * r, Math.sin(a) * r, z]); } return out; };
  H.fib = fib;
  MODELS.aries = (k, t, o) => {
    const mv = clamp01(o.mv || 0), ph = o.ph || 0, atk = o.atk, s = [1.22, 1.36, 1.5][k - 1];
    const wool = ['#5A5064', '#A49CAE', '#FFF6EE'][k - 1], woolSh = ['#362E40', '#686076', '#F2B48E'][k - 1], woolHi = ['#827896', '#D2CADA', '#FFFFFF'][k - 1];
    const face = ['#3A3044', '#3A3044', '#33262E'][k - 1], faceSh = sh(face, -0.38), faceHi = sh(face, 0.4), ember = k === 3 ? '#FF3B2E' : '#FF8A3D', st = { line: INK };
    // the trot: diagonal pairs, the body riding up between strides
    const bob = (1 - Math.abs(Math.cos(ph))) * 2.6 * mv, hb = 27 * s + bob;
    let ff = 0, hp = 0; if (atk != null) { const wind = atk < 0.3 ? atk / 0.3 : atk < 0.42 ? 1 - (atk - 0.3) / 0.12 : 0, hit = atk < 0.3 ? 0 : atk < 0.5 ? (atk - 0.3) / 0.2 : 1 - (atk - 0.5) / 0.5; ff = (-5 * wind + 10 * hit) * (o.atkBig ? 1.5 : 1); hp = -0.22 * wind + 0.4 * hit; }
    const BL = 21 * s, BW = 17 * s, BH = 14 * s, body = [ff * 0.6, 0, hb];
    // legs: short dark legs with glossy hooves; front knees forward, hind knees back
    [[10, 7.5, 0, 1], [10, -7.5, Math.PI, 1], [-10, 7.5, Math.PI, -1], [-10, -7.5, 0, -1]].forEach(([lf, ls, off, kd]) => {
      const sw = Math.sin(ph + off) * 0.68 * mv, lift = Math.max(0, Math.cos(ph + off)) * 7.5 * mv, hip = [lf * s + ff * 0.5, ls * s, hb - BH * 0.45];
      const foot = leg(hip, hip[2], sw, lift, kd, 4.6 * s, 3.6 * s, { col: face, shade: faceSh, hi: faceHi, line: INK });
      ell([foot[0] + 1, foot[1], foot[2] + 1.6 * s], [3.9 * s, 3.3 * s, 2.3 * s], { col: '#1A141F', shade: '#0A070C', hi: '#5A5064', line: INK, spec: 0.55 });
      // only the forelegs burn: flames on the hind legs would be painted over the body
      if (k >= 2 && lf > 0) flame([foot[0] + 1, foot[1], foot[2] + 1.2], 2 + k * 0.5, 5 + k * 2.5, lf + ls, FIRE3R, { alpha: 0.95 });
    });
    // the body: a round core under a cloud of wool puffs spread evenly over it
    ell(body, [BL, BW, BH], { col: woolSh, shade: sh(woolSh, -0.3), hi: false, line: INK });
    fib(24, 0.5, 0.4).forEach((q, i) => { const pr = (7.4 + (i % 4) * 1.1) * s * (1 + 0.035 * Math.sin(t * 2.2 + i)); sphere([body[0] + q[0] * BL * 0.86, q[1] * BW * 0.86, body[2] + q[2] * BH * 0.8], pr, { col: wool, shade: woolSh, hi: woolHi, line: INK, d2: 0.36, d1: 0.16, spec: k === 3 && i % 3 === 0 ? 0.45 : false }); });
    sphere([body[0] - BL * 0.98, Math.sin(t * 7) * 2.4, body[2] + BH * 0.3], 5.4 * s, { col: wool, shade: woolSh, hi: woolHi, line: INK });
    // the head: big for a lamb, nodding with the stride and glancing about
    const hyaw = Math.sin(t * 0.8) * 0.2 * (1 - mv), hpitch = Math.sin(ph * 2) * 0.07 * mv + hp + Math.sin(t * 1.3) * 0.04, hr = 15 * s;
    const hc = [body[0] + BL * 0.9 + ff * 0.4, 0, hb + BH * 0.95 + Math.sin(ph * 2 + 0.6) * 1.3 * mv], HB = basis(hyaw, hpitch, Math.sin(t * 1.1) * 0.06);
    const at = (f, sd, h) => add(hc, add(add(mul(HB[0], f), mul(HB[1], sd)), mul(HB[2], h)));
    ell(hc, [hr * 0.95, hr * 0.94, hr * 0.9], { B: HB, col: face, shade: faceSh, hi: faceHi, line: INK, spec: 0.5 });
    // a crown of wool on the back of the head
    [[-0.35, 0, 0.62, 6.2], [-0.05, -0.42, 0.62, 5.2], [-0.05, 0.42, 0.62, 5.2], [-0.5, -0.45, 0.32, 4.8], [-0.5, 0.45, 0.32, 4.8], [0.2, 0, 0.8, 5]].forEach(([f, sd, h, r]) => sphere(at(f * hr, sd * hr, h * hr), r * s, { col: wool, shade: woolSh, hi: woolHi, line: INK }));
    // muzzle, nose, a small smile
    const mz = at(hr * 0.7, 0, -hr * 0.36); ell(mz, [hr * 0.4, hr * 0.48, hr * 0.32], { B: HB, col: faceHi, shade: face, hi: sh(faceHi, 0.25), line: INK, spec: 0.35 });
    mark(at(hr * 1.06, 0, -hr * 0.28), HB[0], 2.8 * s, (c, r) => { c.fillStyle = '#120C16'; c.beginPath(); c.moveTo(-r, -r * 0.5); c.quadraticCurveTo(0, -r * 0.9, r, -r * 0.5); c.quadraticCurveTo(r * 0.4, r * 0.7, 0, r * 0.7); c.quadraticCurveTo(-r * 0.4, r * 0.7, -r, -r * 0.5); c.fill(); c.strokeStyle = '#120C16'; c.lineWidth = r * 0.35; c.lineCap = 'round'; c.beginPath(); c.moveTo(-r * 0.8, r * 1.6); c.quadraticCurveTo(0, r * 2.3, r * 0.8, r * 1.6); c.stroke(); if (k === 3) { c.fillStyle = '#FFFFFF'; [-1, 1].forEach(q => { c.beginPath(); c.moveTo(q * r * 0.55, r * 1.75); c.lineTo(q * r * 0.35, r * 2.6); c.lineTo(q * r * 0.15, r * 1.9); c.fill(); }); } });
    // floppy ears out to the sides, swinging as it trots
    [-1, 1].forEach(q => { const base = at(hr * 0.12, q * hr * 0.78, hr * 0.22), sw = Math.sin(ph * 2 + q) * 0.3 * mv + Math.sin(t * 1.7 + q) * 0.1, tip = at(hr * 0.05, q * hr * 1.75, -hr * 0.3 - sw * hr * 0.35);
      const mid = mix3(base, tip, 0.5), wv = mul(HB[0], hr * 0.34), wu = mul(HB[2], hr * 0.1);
      blob([base, add(mid, add(wv, wu)), tip, sub(mid, add(wv, wu))], { col: face, shade: faceSh, hi: faceHi, line: INK, z: -2 });
      blob([mix3(base, tip, 0.15), add(mid, mul(wv, 0.5)), mix3(base, tip, 0.82), sub(mid, mul(wv, 0.5))], { col: '#D8667F', shade: '#A84462', hi: false, line: false, z: -2.2 }); });
    // eyes: big and ember-bright, blinking
    [-1, 1].forEach(q => { const ep = at(hr * 0.66, q * hr * 0.4, hr * 0.05); eye(ep, sub(ep, at(-hr * 0.2, q * hr * 0.15, 0)), 5.4 * s, { iris: ember, blink: o.blink, look: [0.2, 0.15], lid: [0, 0.12, 0.26][k - 1], lidCol: face, irisR: 0.72 });
      const bp = at(hr * 0.56, q * hr * 0.68, -hr * 0.3); mark(bp, sub(bp, hc), 4 * s, (c, r) => { c.fillStyle = 'rgba(255,96,120,.55)'; c.beginPath(); c.ellipse(0, 0, r, r * 0.6, 0, 0, TAU); c.fill(); }); });
    // horns: ember nubs on the lamb; then ram horns curling back and down beside the head, veined with fire
    [-1, 1].forEach(q => {
      if (k === 1) { const b = at(hr * 0.22, q * hr * 0.42, hr * 0.78), tp = at(hr * 0.32, q * hr * 0.58, hr * 1.25); tube([b, mix3(b, tp, 0.5), tp], u => (3.6 - u * 2.8) * s, { col: '#FF8A4D', shade: '#D2552C', hi: '#FFD8A8', line: INK }); glowAt(tp, 7 * s, '#FF8A4D', 0.7); return; }
      const n = 22, turns = k === 3 ? 1.3 : 1.05, R0 = (k === 3 ? 0.54 : 0.44) * hr, C = [-0.4 * hr, q * 0.8 * hr, 0.28 * hr], pts = [];
      for (let i = 0; i <= n; i++) { const u = i / n, th = u * turns * TAU, rr = R0 * (1 - u * 0.62); pts.push(at(C[0] - Math.sin(th) * rr + 0.25 * hr * (1 - u), C[1] + q * u * hr * 0.42, C[2] + Math.cos(th) * rr)); }
      const hc2 = k === 2 ? '#8A2A3E' : '#2E2230', w0 = (k === 3 ? 6.4 : 5.2) * s;
      tube(pts, u => w0 * (1 - u * 0.7), { col: hc2, shade: sh(hc2, -0.42), hi: sh(hc2, 0.4), line: INK, glowCol: '#FF5A3C', glowA: k === 3 ? 0.55 : 0.35,
        inner: c => { c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = Math.max(1, R.u * 1.1); const sp = pts.map(P); for (let i = 1; i < n; i += 2) { const p = sp[i], q2 = sp[i + 1], dx = q2[0] - p[0], dy = q2[1] - p[1], d = Math.hypot(dx, dy) || 1, w = w0 * (1 - i / n * 0.7) * R.u; c.beginPath(); c.moveTo(p[0] - dy / d * w, p[1] + dx / d * w); c.lineTo(p[0] + dy / d * w, p[1] - dx / d * w); c.stroke(); } } });
      glowAt(pts[n], 5 * s, '#FF5A3C', 0.55);
    });
    if (k === 3) { const g = at(hr * 0.72, 0, hr * 0.55); sphere(g, 2.8 * s, { col: '#FF3B4E', shade: '#B01A30', hi: '#FFB0B8', line: INK, spec: 0.9, z: -1.5 }); glowAt(g, 11 * s, '#FF3B4E', 0.8); }
    // fire along its back as it grows, and a burning mane on the last form
    if (k >= 2) { const n = k === 3 ? 8 : 5; for (let i = 0; i < n; i++) { const u = (i / (n - 1) - 0.5) * 1.5, p = [body[0] + u * BL * 0.75 - BL * 0.1, Math.sin(i * 2.1) * BW * 0.2, body[2] + BH * 1.1 * (1 - u * u * 0.35)]; flame(p, 3.6 + k * 0.8, (k === 3 ? 20 : 11) * (1 - Math.abs(u) * 0.25), i * 1.9, FIRE3, { depth: true, z: 2 }); } }
    if (k === 3) for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.6; flame(at(-hr * 0.45, Math.sin(a) * hr * 0.95, Math.cos(a) * hr * 0.9 + hr * 0.1), 3.4, 15, 10 + i, FIRE3, { back: true }); }
    glowAt([body[0], 0, body[2] + 6], (k === 3 ? 44 : 30) * s, k === 3 ? '#FF6A2A' : '#FF5A3C', k === 3 ? 0.3 : 0.12, true);
  };

  /* ---- more shared rigging ---- */
  // a head (or any part) with its own turn, nod and tilt: at(f, s, h) gives a point in its frame
  function frame(c3, yaw, pitch, roll) { const B = basis(yaw, pitch, roll); return { c: c3, B, at: (f, sd, h) => add(c3, add(add(mul(B[0], f), mul(B[1], sd)), mul(B[2], h))), dir: (f, sd, h) => add(add(mul(B[0], f), mul(B[1], sd)), mul(B[2], h)) }; }
  H.frame = frame;
  // a cubic curve through 3D control points, n+1 samples
  function bez3(a, b, c, d, n) { const out = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; out.push([0, 1, 2].map(j => v * v * v * a[j] + 3 * v * v * u * b[j] + 3 * v * u * u * c[j] + u * u * u * d[j])); } return out; }
  H.bez3 = bez3;
  // four legs in a walk cycle: trot (diagonal pairs), stomp (slow, heavy), gallop (front pair then hind pair)
  function gait4(ph, mv, kind) {
    const off = kind === 'gallop' ? [0, 0.5, Math.PI, Math.PI + 0.5] : [0, Math.PI, Math.PI, 0], amp = kind === 'stomp' ? 0.45 : kind === 'gallop' ? 0.75 : 0.62, lift = kind === 'stomp' ? 5.5 : kind === 'gallop' ? 9 : 7;
    return off.map(o => ({ sw: Math.sin(ph + o) * amp * mv, lift: Math.max(0, Math.cos(ph + o)) * lift * mv }));
  }
  H.gait4 = gait4;
  // a strike curve: wind 0..1 while it gathers, hit 0..1..0 as it lands and recovers
  function strikeOf(atk, big) { if (atk == null) return { wind: 0, hit: 0 }; const wind = atk < 0.3 ? atk / 0.3 : atk < 0.42 ? 1 - (atk - 0.3) / 0.12 : 0, hit = atk < 0.3 ? 0 : atk < 0.5 ? (atk - 0.3) / 0.2 : 1 - (atk - 0.5) / 0.5; const k = big ? 1.5 : 1; return { wind: wind * k, hit: hit * k }; }
  H.strikeOf = strikeOf;
  // a feathered wing from a shoulder: an arm curving out to the tip with a fan of feathers hung from it. side is +1/-1
  // (which side of the body), span its length, flap rotates the whole wing about the body's long axis, spread opens it
  function wing(root, side, span, flap, spread, cols, o) {
    o = o || {}; const n = o.n || 7, rows = o.rows || 2, line = o.line || INK;
    const rot0 = d => { const c = Math.cos(flap), sn = Math.sin(flap); return [d[0], d[1] * c - d[2] * sn * side, d[1] * sn * side + d[2] * c]; }, rot = p => add(root, rot0(sub(p, root)));
    // the arm: up and out, then sweeping back toward the tip
    const elbow = [root[0] - span * 0.12, root[1] + side * span * 0.42, root[2] + span * (0.25 + spread * 0.2)], tip = [root[0] - span * (0.45 - spread * 0.15), root[1] + side * span * (0.7 + spread * 0.3), root[2] + span * (0.05 + spread * 0.45)];
    const arm = bez3(root, elbow, mix3(elbow, tip, 0.5), tip, 8).map(rot);
    for (let r = rows - 1; r >= 0; r--) for (let i = 0; i < n; i++) {
      const u = 0.2 + i / (n - 1) * 0.8, k2 = u * 8, j = Math.min(7, Math.floor(k2)), base = mix3(arm[j], arm[j + 1], k2 - j), len = span * (0.32 + u * 0.4) * (1 - r * 0.38), dn = [-(0.35 + u * 0.4) * len * 0.6, side * len * 0.12 * u, -len];
      const tipF = rot(add(base, mul(dn, 1))), wv = rot0([-len * 0.1, side * len * (o.fw || 0.17), 0]), b2 = rot(base), mid = mix3(b2, tipF, 0.55);
      const col = cols[Math.min(cols.length - 1, r + (u > 0.75 ? 1 : 0))];
      blob([add(b2, mul(wv, 1)), add(mid, mul(wv, 1.1)), tipF, sub(mid, mul(wv, 0.9)), sub(b2, mul(wv, 1))], { col, shade: sh(col, -0.28), hi: sh(col, 0.25), line, z: (o.z || 0) + r * 0.6 - u * 0.2, alpha: o.alpha /* v613 MI */ });
    }
    tube(arm, u => (o.armW || span * 0.1) * (1 - u * 0.6), { col: cols[0], shade: sh(cols[0], -0.25), hi: sh(cols[0], 0.3), line, z: (o.z || 0) - 1, alpha: o.alpha /* v613 MI */ });
    return { tip: arm[8], arm };
  }
  H.wing = wing;

  /* (v426 BL) Belial, the World Pillar (Taurus), cel-shaded: the same design as its GPU model (02f4) for devices without one: a
     front-heavy fortress-bull of obsidian under big ivory slabs with gold trim, pillar legs on stepped plinths, a wedge skull with amber
     eyes and the sign, crescent gold horns with rings, the Core of Dominion glowing in its chest, a tiered citadel on its back, a tail
     with its floating anchor; monoliths from the second form, a halo at the last. Its pose comes from the fight (o.inst.blP) or rest */
  MODELS.taurus = (k, t, o) => {
    const PZ = (o.inst && o.inst.blP) || {}, LF = typeof BELIAL_GL !== 'undefined' && BELIAL_GL.life ? BELIAL_GL.life({ t: PZ.t != null ? PZ.t : t, live: PZ.live != null ? PZ.live : 1 }) : null;
    const s = [0.8, 0.9, 1][k - 1], mv = clamp01(o.mv != null ? o.mv : PZ.mv || 0), ph = o.ph != null ? o.ph : PZ.ph || 0, G = gait4(ph, mv, 'stomp'), br = LF ? LF.breath : Math.sin(t * 0.9), bob = br * 0.5 * s;
    const OB = { col: '#2E2925', shade: '#16120F', hi: '#625850', line: '#0A0806' }, IV = { col: '#EDE4CE', shade: '#B8A88A', hi: '#FFFAEC', line: '#8A6424' }, GD = { col: '#EBBC52', shade: '#A87420', hi: '#FFF0B0', line: '#5A3A0A' }, RF = { col: '#2E241C', shade: '#16110C', hi: '#6A5440', line: '#0A0806' };
    const W = (st, x) => Object.assign({}, st, x);
    if (PZ.dis > 0) R.alpha *= 1 - Math.min(1, PZ.dis);   // (it fades as its GPU twin dissolves into light)
    const hd = (PZ.head || 0) + (LF ? LF.head : 0), core = PZ.core != null ? PZ.core : 0.85 + (LF ? LF.core : 0), horn = PZ.horn || 0, cit = PZ.cit || 0, crouch = (PZ.crouch || 0) * 3 * s, rear = (PZ.rear || 0) * 6 * s;
    const BZ = 44 * s + bob - crouch, HZ = 38 * s + bob * 0.6 - crouch;
    // the legs: thick ivory pillars banded in gold, standing on stepped plinth hooves (front knees forward, hind knees back)
    [[15, 15.5, 1, 1.75, 1.8], [15, -15.5, 1, 1.75, 1.8], [-17, 14, -1, 1.5, 1.55], [-17, -14, -1, 1.5, 1.55]].forEach(([lf, ly, kd, w, hs], i) => {
      const hip = [lf * s, ly * s, HZ + (lf > 0 ? rear : 0)], r0 = 3.9 * w * s, r1 = 3.3 * w * s, foot = leg(hip, hip[2] - 7 * s, G[i].sw, G[i].lift, kd, r0, r1, W(IV, { knee: 0.35 }));
      const hr = 4.7 * hs * s, fz = foot[2];
      ell([foot[0], foot[1], fz + 1.6 * s], [hr * 1.12, hr * 1.12, 1.7 * s], W(OB, { z: 0.6 }));
      ell([foot[0], foot[1], fz + 4.2 * s], [hr, hr, 2.8 * s], W(IV, { spec: 0.3, z: 0.3 })); ell([foot[0], foot[1], fz + 7.4 * s], [hr * 0.84, hr * 0.84, 2 * s], W(IV, { spec: 0.3, z: 0.1 }));
      ell([foot[0], foot[1], fz + 9.6 * s], [hr * 0.74, hr * 0.74, 0.9 * s], W(GD, { spec: 0.6, z: -0.3 }));
      for (const u of [0.3, 0.62]) ell([lerp(hip[0], foot[0], u), hip[1], lerp(hip[2], fz + 7 * s, u)], [lerp(r0, r1, u) * 1.06, lerp(r0, r1, u) * 1.06, 1 * s], W(GD, { spec: 0.6, z: -0.5 }));
    });
    // the barrel: an obsidian substructure, front-heavy, under big ivory slabs edged in gold
    ell([1 * s, 0, BZ], [28 * s, 18 * s, 15 * s], W(OB, { spec: 0.5, specR: 0.12 }));
    ell([14 * s, 0, BZ + 3 * s + rear * 0.5], [16 * s, 19.5 * s, 16 * s], W(OB, { spec: 0.5, specR: 0.12, z: 0.2 }));
    for (const sd of [1, -1]) [[-20, 9, 7], [-7, 11, 9], [7, 12.5, 11], [20, 13, 12]].forEach(([x0, hh, dn], j) => { const x = x0 * s, y = sd * (16.5 + j * 1.1) * s, z0 = BZ + (j * 1.5 + 2) * s + (j > 1 ? rear * 0.5 : 0);
      blob([[x - 6 * s, y, z0 + hh * 0.7 * s], [x + 6 * s, y, z0 + hh * 0.75 * s], [x + 6.5 * s, y + sd * 1.6 * s, z0 - dn * 0.4 * s], [x, y + sd * 2.6 * s, z0 - dn * s], [x - 6.5 * s, y + sd * 1.6 * s, z0 - dn * 0.4 * s]], W(IV, { line: '#B88A2A', z: -1.2, sharp: true })); });
    [[-22, 52, 10, 13], [-9, 56, 11, 16], [5, 59, 11, 18], [19, 61, 10, 18]].forEach(([x, z, lx, ly]) => ell([x * s, 0, (z - 44) * s + BZ + (x > 0 ? rear * 0.6 : 0)], [lx * s, ly * s, 3.4 * s], W(IV, { spec: 0.35, line: '#B88A2A', z: -1.5 })));
    // the tail and its floating anchor
    const tw = (LF ? LF.tail : 0) * 6 + (PZ.tail || 0) * 8, tp = bez3([-27 * s, 0, BZ + 6 * s], [-37 * s, tw * 0.5, BZ + 3 * s], [-41 * s, tw, BZ - 12 * s], [-39 * s, tw * 1.2, BZ - 21 * s], 8);
    tube(tp, u => (3.6 - u * 1.6) * s, W(OB, { z: 3 }));
    const mc = add(tp[8], [0, 0, -6 * s + Math.sin(t * 1.4) * s]); sphere(mc, 3.6 * s, W(OB, { z: 2.5 })); ell(mc, [5.2 * s, 5.2 * s, 1.1 * s], W(GD, { z: 2 })); glowAt(mc, 5 * s, '#FFB347', 0.4);
    // the shoulder bastions: layered ivory pauldrons with a lit rampart, the highest, widest point of the body
    for (const sd of [1, -1]) { const bp = [16 * s, sd * 18 * s, BZ + 13 * s + rear * 0.6 + (PZ.bast || 0) * 3 * s];
      for (let i = 2; i >= 0; i--) ell(add(bp, [-i * 1.5 * s, sd * i * 2 * s, -i * 4.5 * s]), [12 * s, 6 * s, 4.2 * s], W(IV, { spec: 0.4, line: '#B88A2A', z: -0.6 - i * 0.2 }));
      blob([add(bp, [-9 * s, -sd * 2 * s, 3.5 * s]), add(bp, [9 * s, -sd * 2 * s, 3.5 * s]), add(bp, [9 * s, -sd * 2 * s, 8.5 * s]), add(bp, [-9 * s, -sd * 2 * s, 8.5 * s])], W(IV, { line: '#6A4E22', z: -1, sharp: true, inner: c => { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,170,60,.55)'; for (let w = -2; w <= 2; w++) { const q = P(add(bp, [w * 3.4 * s, -sd * 2 * s, 6 * s])); c.fillRect(q[0] - 0.7 * s * R.u, q[1] - 1.3 * s * R.u, 1.4 * R.u * s, 2.6 * R.u * s); } } })); }
    // the citadel on its back: a rear hall and the keep's tiers over the shoulders (taller toward the front), lit windows, spires
    const CZ = BZ + 17 * s + cit * 2 * s, up = (PZ.citUp || 0) * 6 * s, tiers = k === 3 ? 3 : k === 2 ? 2 : 1;
    const roof = (cx, z, hx, hy, h) => { blob([[cx - hx, -hy, z], [cx + hx, -hy, z], [cx + hx * 0.3, 0, z + h], [cx - hx * 0.3, 0, z + h]], W(RF, { line: '#C8962A', z: -2, sharp: true })); blob([[cx - hx, hy, z], [cx + hx, hy, z], [cx + hx * 0.3, 0, z + h], [cx - hx * 0.3, 0, z + h]], W(RF, { line: '#C8962A', z: -2.1, sharp: true })); };
    const hall = (cx, z, hx, hy, h) => { for (const sd of [1, -1]) blob([[cx - hx, sd * hy, z], [cx + hx, sd * hy, z], [cx + hx, sd * hy, z + h], [cx - hx, sd * hy, z + h]], W(IV, { z: -1.8, sharp: true, inner: c => { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,170,60,.5)'; for (let w = -2; w <= 2; w++) { const q = P([cx + w * hx * 0.36, sd * hy, z + h * 0.5]); c.fillRect(q[0] - 0.8 * R.u * s, q[1] - 1.5 * R.u * s, 1.6 * R.u * s, 3 * R.u * s); } } })); };
    hall(-12 * s, CZ - 5 * s + up * 0.5, 10 * s, 8 * s, 6 * s); roof(-12 * s, CZ + 1 * s + up * 0.5, 12.5 * s, 10 * s, 6 * s);
    for (let i = 0; i < tiers; i++) { const sc = 1 - i * 0.26, z = CZ + i * 10 * s + up * (0.6 + i * 0.3); hall(8 * s, z, 9 * sc * s, 9 * sc * s, 5 * s); roof(8 * s, z + 5 * s, 12 * sc * s, 11.5 * sc * s, 5.5 * s); }
    if (k === 3) tube([[8 * s, 0, CZ + 30 * s + up], [8 * s, 0, CZ + 42 * s + up]], u => (1.5 - u * 1.4) * s, W(GD, { z: -3 }));
    for (let i = 0; i < [2, 4, 6][k - 1]; i++) { const x = (-20 + (i >> 1) * 13) * s, y = (i % 2 ? 1 : -1) * 10 * s; tube([[x, y, CZ - 4 * s], [x, y, CZ + 8 * s]], u => (1.5 - u * 1.3) * s, W(IV, { z: -2.5 })); }
    // the Core of Dominion: an amber planet in gold rings, in the chest under the head
    const cp = [32 * s, 0, BZ - 10 * s]; sphere(cp, 6.4 * s, { col: '#E89A3A', shade: '#8A4A12', hi: '#FFF0C0', line: '#5A3A0A', z: -2 });
    decal(cp, (c, p) => { c.save(); c.strokeStyle = '#F2C65A'; c.lineWidth = Math.max(1, R.u * 1.2); for (let j = 0; j < 3; j++) { c.beginPath(); c.ellipse(p[0], p[1], 9 * s * R.u, (2.6 + j * 2.4) * s * R.u, t * (0.5 + j * 0.4) + j, 0, TAU); c.stroke(); } c.restore(); }, -3);
    glowAt(cp, 15 * s * (0.8 + 0.2 * Math.min(2, core)), '#FFB347', 0.32 + 0.12 * Math.min(3, core)); glowAt(cp, 5.5 * s, '#FFFFFF', 0.5);
    // the head: a heavy armoured wedge on a short neck, low and forward; ivory faceplate, amber eyes, the sign; crescent horns with rings
    const F = frame([31 * s + hd * 3 * s, 0, BZ + 5 * s - hd * 5 * s + rear * 0.8], (PZ.look || 0) * 0.4 + (LF ? LF.look * 0.3 : 0), 0.3 + hd * 0.4, 0), at = F.at;
    tube([[20 * s, 0, BZ + 8 * s + rear * 0.6], F.c], u => (11 - u * 2.5) * s, W(OB, { z: 1 }));
    ell(F.c, [10 * s, 9.5 * s, 8 * s], W({ B: F.B }, OB, { spec: 0.6 }));
    blob([at(-3 * s, -8 * s, 7.5 * s), at(-3 * s, 8 * s, 7.5 * s), at(16 * s, 4.5 * s, -2 * s), at(18 * s, 0, -3.5 * s), at(16 * s, -4.5 * s, -2 * s)], W(IV, { line: '#B88A2A', z: -1, sharp: true }));
    ell(at(15 * s, 0, -5 * s), [5 * s, 5.2 * s, 4.2 * s], W({ B: F.B }, IV, { spec: 0.4 }));
    mark(at(4 * s, 0, 7.8 * s), F.dir(0.4, 0, 1), 3 * s, (c, r) => { c.strokeStyle = '#FFB347'; c.lineWidth = r * 0.18; c.beginPath(); c.arc(0, r * 0.35, r * 0.38, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, -r * 0.3, r * 0.48, 0.25, Math.PI - 0.25); c.stroke(); });
    for (const sd of [1, -1]) { const e = at(5 * s, sd * 8.6 * s, 2 * s); glowAt(e, 3.6 * s, '#FFB347', 0.75); decal(e, (c, p) => { c.fillStyle = '#FFD27A'; c.beginPath(); c.ellipse(p[0], p[1], 1.6 * s * R.u, 0.9 * s * R.u, 0, 0, TAU); c.fill(); }, -2);
      const hs2 = [0.8, 0.9, 1][k - 1] * s * (1 + horn * 0.05), b0 = at(-1 * s, sd * 8.5 * s, 5 * s), pts = bez3(b0, at(2 * s, sd * 24 * hs2, 4 * s), at(5 * s, sd * 28 * hs2, 22 * hs2), at(8 * s, sd * 16 * hs2, 33 * hs2), 10);
      tube(pts, u => (5.2 - u * 4.3) * s, W(GD, { spec: 0.8, z: -1.5 }));
      const rc = pts[5]; for (let j = 0; j < [1, 2, 3][k - 1]; j++) decal(rc, (c, p) => { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,200,100,.85)'; c.lineWidth = Math.max(1, R.u * 1.1); c.beginPath(); c.ellipse(p[0], p[1], (7.5 + j * 2.6) * s * R.u, (3.2 + j) * s * R.u, t * (0.4 + j * 0.3) * (j % 2 ? -1 : 1) + sd * 0.4, 0, TAU); c.stroke(); c.restore(); }, -3); }
    // monoliths from the second form, a halo at the last
    for (let i = 0; i < [0, 3, 6][k - 1]; i++) { const an = i * 2.1 + t * 0.05, r = 40 * s, mp = [Math.cos(an) * r, Math.sin(an) * r * 0.85, 76 * s + Math.sin(t * 0.6 + i) * 2 * s]; blob([add(mp, [0, -3 * s, 8.5 * s]), add(mp, [0, 3 * s, 8.5 * s]), add(mp, [0, 3 * s, -8.5 * s]), add(mp, [0, -3 * s, -8.5 * s])], W(OB, { line: '#C8962A', z: -4, sharp: true })); glowAt(mp, 4 * s, '#FFB347', 0.35); }
    if (k === 3) { const hc = [8 * s, 0, 100 * s]; decal(hc, (c, p) => { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,205,110,.9)'; c.lineWidth = Math.max(1, R.u * 1.5); c.beginPath(); c.ellipse(p[0], p[1], 22 * s * R.u, 7 * s * R.u, 0, 0, TAU); c.stroke(); c.restore(); }, -5); }
  };
  MODELS.taurus.yaw = 0.95;   // (v426 BL) the same three-quarter view as its GPU model

  /* Raphael (Sagittarius): a star-dappled celestial horse. A wobbly foal with a comet mane grows into a courser in a starry
     saddle cloth with a moon-bow over its back, then a prancing steed in a constellation caparison and a crescent diadem */
  MODELS.sagittarius = (k, t, o) => {
    const mv = clamp01(o.mv || 0), ph = o.ph || 0, s = [1.05, 1.2, 1.32][k - 1], S = strikeOf(o.atk, o.atkBig);
    const coat = '#B8A8F0', coatSh = '#7E6CC8', coatHi = '#E8E0FF', mane = '#7A5AE0', maneSh = '#4E36A8', maneHi = '#B8A0FF', gold = '#F2C65A', hoof = '#F2D9A0';
    const rear = Math.max(0, S.wind) * 0.35 - S.hit * 0.1, bob = (1 - Math.abs(Math.cos(ph))) * 3 * mv, hb = 33 * s + bob, BL = 22 * s, BW = 11 * s, BH = 11.5 * s;
    const body = [S.hit * 4, 0, hb + rear * 10], G = gait4(ph, mv, 'gallop'), legL = [33, 36, 38][k - 1] * s;
    [[13, 6.5, 1], [13, -6.5, 1], [-13, 6.5, -1], [-13, -6.5, -1]].forEach(([lf, ls, kd], i) => {
      const front = i < 2, hip = rotS([lf * s + body[0], ls * s, hb - BH * 0.35], body, -rear), sw = G[i].sw + (front ? rear * 1.4 : 0), lift = G[i].lift + (front ? rear * 14 : 0);
      const foot = leg(hip, legL, sw, lift, kd, 3.7 * s, 2.4 * s, { col: coat, shade: coatSh, hi: coatHi, line: INK, knee: 1.4 });
      ell([foot[0] + 0.5, foot[1], foot[2] + 1.8 * s], [3 * s, 2.8 * s, 2 * s], { col: hoof, shade: '#C8A060', hi: '#FFF6D8', line: INK, spec: 0.5 });
    });
    ell(body, [BL, BW, BH], { col: coat, shade: coatSh, hi: coatHi, line: INK, spec: 0.6, pitch: rear, inner: c => { const R0 = mulberry32(4); c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 9; i++) { const q = P([body[0] + (R0() - 0.5) * BL * 1.4, (R0() - 0.5) * BW * 1.6, hb + (R0() - 0.2) * BH * 1.2]); c.beginPath(); c.arc(q[0], q[1], (0.8 + R0() * 1.2) * R.u * s, 0, TAU); c.fill(); } } });
    // the saddle cloth and caparison
    if (k >= 2) { const sc = [body[0] - 1, 0, hb + BH * 0.7]; ell(sc, [BL * 0.5, BW * 1.08, BH * 0.62], { col: '#2A2468', shade: '#18144A', hi: '#4A42A0', line: INK, pitch: rear, z: -1, inner: c => { const q = P(add(sc, [0, -BW * 0.6, -BH * 0.1])); c.fillStyle = '#FFE37A'; [[0, 0], [0.5, -0.3], [1, 0.2], [-0.6, 0.3]].forEach(([dx, dy]) => { c.beginPath(); c.arc(q[0] + dx * 6 * R.u * s, q[1] + dy * 6 * R.u * s, 1.1 * R.u * s, 0, TAU); c.fill(); }); } });
    }
    // the tail: a comet of violet locks streaming back
    const tw = Math.sin(t * 2.2) * 3 + Math.sin(ph) * 2 * mv; for (let j = 0; j < 3; j++) { const tp = bez3([body[0] - BL * 0.9, 0, hb + BH * 0.5], [body[0] - BL * 1.35, (j - 1) * 3 + tw * 0.5, hb + BH * 0.8], [body[0] - BL * 1.65, (j - 1) * 5 + tw, hb - BH * 0.3], [body[0] - BL * 1.75, (j - 1) * 6 + tw * 1.4, hb - BH * 1.4 - j * 3], 8); tube(tp, u => (4.2 - u * 3.4) * s, { col: j === 1 ? maneHi : mane, shade: maneSh, hi: maneHi, line: '#2A1A6A', z: 3 + j * 0.1 }); }
    // the neck and head, held high; it rears to loose an arrow
    const nb = rotS([body[0] + BL * 0.75, 0, hb + BH * 0.5], body, -rear), hc = rotS([body[0] + BL * 1.25, 0, hb + BH * 1.95 + Math.sin(ph * 2) * 1.5 * mv], body, -rear), F = frame(hc, Math.sin(t * 0.7) * 0.15 * (1 - mv), 0.38 + Math.sin(ph * 2) * 0.06 * mv - rear * 0.6, Math.sin(t) * 0.04), at = F.at, hr = 11.5 * s;
    tube([nb, mix3(nb, hc, 0.5), hc], u => (8.6 - u * 3) * s, { col: coat, shade: coatSh, hi: coatHi, line: INK });
    ell(F.c, [hr * 1.05, hr * 0.85, hr * 0.92], { B: F.B, col: coat, shade: coatSh, hi: coatHi, line: INK, spec: 0.5 });
    ell(at(hr * 1.05, 0, -hr * 0.22), [hr * 0.72, hr * 0.62, hr * 0.6], { B: F.B, col: coatHi, shade: coat, hi: '#FFFFFF', line: INK, spec: 0.4 });
    [-1, 1].forEach(q => { mark(at(hr * 1.7, q * hr * 0.3, -hr * 0.2), F.B[0], 1.5 * s, (c, r) => { c.fillStyle = '#4A3A8A'; c.beginPath(); c.ellipse(0, 0, r, r * 0.6, 0, 0, TAU); c.fill(); });
      const eb = at(-hr * 0.3, q * hr * 0.4, hr * 0.7), et = at(-hr * 0.45, q * hr * 0.55, hr * 1.65 + Math.sin(t * 2.3 + q) * 1.2), em = mix3(eb, et, 0.5), wv = F.dir(0.28 * hr, 0, 0);
      blob([eb, add(em, wv), et, sub(em, wv)], { col: coat, shade: coatSh, hi: coatHi, line: INK, z: -1 });
      eye(at(hr * 0.42, q * hr * 0.62, hr * 0.22), F.dir(0.55, q * 0.8, 0.2), 4.3 * s, { iris: '#8A5AE8', blink: o.blink, irisR: 0.8, lash: true, look: [0.3, 0.1] }); });
    mark(at(hr * 0.5, 0, hr * 0.78), F.dir(0.6, 0, 0.8), 3.2 * s, (c, r) => { c.fillStyle = '#FFF3B0'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * TAU, rr = i % 2 ? r * 0.42 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); }); glowAt(at(hr * 0.5, 0, hr * 0.8), 6 * s, '#FFE37A', 0.6);
    if (k === 3) { const d = at(hr * 0.1, 0, hr * 1.0); mark(d, F.dir(0.3, 0, 1), 6 * s, (c, r) => { c.fillStyle = gold; c.strokeStyle = INK; c.lineWidth = r * 0.1; c.beginPath(); c.arc(0, 0, r, Math.PI * 1.1, Math.PI * 1.9); c.arc(0, -r * 0.35, r * 0.7, Math.PI * 1.85, Math.PI * 1.15, true); c.closePath(); c.fill(); c.stroke(); }); }
    // the mane: comet-flame locks down the neck, flowing back with the run
    for (let i = 0; i < 7 + k * 2; i++) { const u = i / (6 + k * 2), b0 = add(mix3(at(-hr * 0.2, 0, hr * 0.7), nb, u * 0.95), [0, 0, 2.5 * s]), fl = Math.sin(t * 3 + i * 1.3) * 2.5 + mv * 5, L = (10 + k * 3 + Math.sin(i * 2.1) * 3) * s;
      tube(bez3(b0, add(b0, [-L * 0.3, (i % 2 ? 1 : -1) * 2, L * 0.45]), add(b0, [-L * 0.75 - fl * 0.5, (i % 2 ? 2 : -2), L * 0.4]), add(b0, [-L - fl, (i % 2 ? 3 : -3), L * 0.1 + Math.sin(t * 4 + i) * 2]), 6), u2 => (4.4 - u2 * 3.6) * s, { col: i % 3 === 0 ? maneHi : mane, shade: maneSh, hi: maneHi, line: '#2A1A6A', z: -1 - u * 0.5 }); }
    if (k >= 2) for (let i = 0; i < 4; i++) glowAt(add(mix3(hc, nb, i / 3), [-6 * s, 0, 9 * s]), 3 * s, '#D8C8FF', 0.4 + 0.3 * Math.sin(t * 3 + i));
    // the moon-bow floating over its back, with a quiver of shooting stars
    if (k >= 2) { const bc = [body[0] - 4, 0, hb + BH * 2.3 + Math.sin(t * 1.6) * 1.5], br2 = (k === 3 ? 15 : 11) * s, bow = []; for (let i = 0; i <= 12; i++) { const a = -1.1 + i / 12 * 2.2; bow.push(add(bc, [Math.sin(a) * br2, 0, Math.cos(a) * br2 * 0.9 - br2 * 0.6])); }
      tube(bow, u => (1.6 + Math.sin(u * Math.PI) * 1.6) * s, { col: '#FFF0C0', shade: '#E8C870', hi: '#FFFFFF', line: '#8A6A20', z: -2, glowCol: '#FFE37A', glowA: 0.4 }); glowAt(bc, br2 * 1.1, '#FFE9A8', 0.25);
      fx(c => { const a2 = P(bow[0]), b2 = P(bow[12]); c.save(); c.globalAlpha = R.alpha * 0.8; c.strokeStyle = '#FFFFFF'; c.lineWidth = Math.max(0.8, R.u); c.beginPath(); c.moveTo(a2[0], a2[1]); c.lineTo(b2[0], b2[1]); c.stroke(); c.restore(); }); }
  };

  /* Raziel (Gemini): twin celestial dragons of the sun and the moon, long serpents coiled round each other in a double
     helix, their heads meeting at the top as in a yin-yang. The light one is white-scaled with gold veins, a golden mane,
     golden eyes and a crown of swept-back golden horns; the dark one is deep navy with electric-blue frills, ice-blue eyes,
     a crown of sharp blue blades and lightning running through its scales. Gold and blue auras breathe round them. Hatchling
     wyrmlings with horn nubs grow into star serpents, then into the great twins with their crowns, manes and long whiskers */
  const GEM_LIGHT = { body: '#FCF9F2', sh: '#E6DCC8', sh2: '#CDBB98', hi: '#FFFFFF', line: '#7A5A2A', fin: '#E4B76A', finSh: '#B6873A', finHi: '#FFF0C4', horn: '#F0C978', hornSh: '#B07E2E', hornHi: '#FFF6D6', iris: '#FFC24D', aura: '#FFB84A', vein: '#E4B76A', scale: 'rgba(190,160,110,.38)', eyeW: '#FFF4D2' };
  const GEM_DARK = { body: '#24336E', sh: '#141D48', sh2: '#0E1530', hi: '#3F5DB0', line: '#060A1C', fin: '#4A90E2', finSh: '#2A5CB4', finHi: '#CFE6FA', horn: '#5DA9F5', hornSh: '#2A5CB4', hornHi: '#E2F2FF', iris: '#8FD3FF', aura: '#3A7AE8', vein: '#8FD3FF', scale: 'rgba(110,150,230,.4)', eyeW: '#D6ECFF' };
  MODELS.gemini = (k, t, o) => {
    const mv = clamp01(o.mv || 0), S = strikeOf(o.atk, o.atkBig), s = [0.86, 0.98, 1.08][k - 1];
    const n = 34, turns = [0.95, 1.25, 1.45][k - 1], H1 = [34, 47, 56][k - 1] * s, Rr = [10.5, 12.5, 14][k - 1] * s, W = [3.9, 4.6, 5.2][k - 1] * s, hr = [7.6, 8.4, 9.2][k - 1] * s;
    const breathe = Math.sin(t * 1.7), swim = 0.5 + mv, LW = Math.max(1, R.u * 1.05);
    const wf = u => (u < 0.24 ? W * (0.16 + 0.84 * Math.sin(u / 0.24 * Math.PI / 2)) : W * (1 - (u - 0.24) * 0.22)) * (1 + breathe * 0.025);
    const tan = (pts, i) => norm(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]));
    const dragon = j => {
      const C = j ? GEM_DARK : GEM_LIGHT, q = j ? 1 : -1, aEnd = j ? 0 : Math.PI, pts = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n, a = aEnd - (1 - u) * turns * TAU + Math.sin(t * 1.25 + u * 4.5 + j * 1.7) * 0.1 * (1 - u * 0.7);
        const r = Rr * (0.62 + 0.46 * Math.sin(Math.PI * Math.min(1, u * 1.08))) * (1 + Math.sin(t * 1.6 + u * 6 + j) * 0.05);
        const h = 6 * s + u * H1 + Math.sin(u * 9 - t * 2.4 + j * Math.PI) * 1.3 * s * swim + breathe * 0.8 * u;
        pts.push([Math.sin(a) * r * 0.82, Math.cos(a) * r, h]);
      }
      // a soft halo along the body: the aura that clings to each twin
      fx(c => { const sp = pts.map(P); c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
        [[2.5, 0.07], [1.7, 0.13]].forEach(([k2, a2]) => { c.globalAlpha = R.alpha * a2 * (j ? 1.9 : 0.6) * (0.85 + 0.15 * Math.sin(t * 2.2 + j * 2)); c.strokeStyle = C.aura; c.lineWidth = W * 2 * k2 * R.u; c.beginPath(); sp.forEach((p2, i) => i ? c.lineTo(p2[0], p2[1]) : c.moveTo(p2[0], p2[1])); c.stroke(); }); c.restore(); }, true);
      glowAt([0, q * Rr * 0.35, H1 * 0.5], 30 * s + k * 4, C.aura, 0.12 + k * 0.04, true);
      // the body, cut where it passes behind the other twin so each run sorts by its own depth
      const dz = pts.map(p => P(p)[2] - P([0, 0, p[2]])[2]), cuts = [0];
      for (let i = 1; i <= n; i++) if (Math.sign(dz[i]) !== Math.sign(dz[i - 1]) && i - cuts[cuts.length - 1] > 1) cuts.push(i);
      cuts.push(n);
      for (let ci = 0; ci < cuts.length - 1; ci++) {
        const a0 = cuts[ci], a1 = Math.min(n, cuts[ci + 1] + 1), seg = pts.slice(a0, a1 + 1), wseg = i => wf((a0 + i) / n);
        tube(seg, u => wf((a0 + u * (a1 - a0)) / n), { col: C.body, shade: C.sh, shade2: C.sh2, hi: C.hi, line: C.line, lw: LW, d2: 0.36, inner: c => {
          const sp = seg.map(P); c.lineCap = 'round';
          // scales: little arcs in rows down the body
          c.strokeStyle = C.scale; c.lineWidth = Math.max(0.6, R.u * 0.7); c.beginPath();
          for (let i = 1; i < sp.length - 1; i++) { const dx = sp[i + 1][0] - sp[i - 1][0], dy = sp[i + 1][1] - sp[i - 1][1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, w = wseg(i) * R.u, an = Math.atan2(dy, dx);
            for (const o2 of [-0.5, 0, 0.5]) { const cx = sp[i][0] + nx * w * o2, cy = sp[i][1] + ny * w * o2, a0 = an + 0.9; c.moveTo(cx + Math.cos(a0) * w * 0.3, cy + Math.sin(a0) * w * 0.3); c.arc(cx, cy, w * 0.3, a0, an + Math.PI * 2 - 0.9, true); } }
          c.stroke();
          // veins: gold filigree down the light one, blue lightning crackling through the dark one
          c.save(); if (j) c.globalCompositeOperation = 'lighter';
          const R0 = mulberry32(((Math.floor(t * (j ? 9 : 0.5)) * 7 + a0 * 13 + j * 101) >>> 0) + 1);
          for (const side of j ? [-0.38, 0.3] : [0.42]) { const path = []; for (let i = 0; i < sp.length; i++) { const dx = sp[Math.min(sp.length - 1, i + 1)][0] - sp[Math.max(0, i - 1)][0], dy = sp[Math.min(sp.length - 1, i + 1)][1] - sp[Math.max(0, i - 1)][1], L = Math.hypot(dx, dy) || 1, w = wseg(i) * R.u, jit = j ? (R0() - 0.5) * 0.5 : Math.sin(i * 1.7 + a0) * 0.12; path.push([sp[i][0] - dy / L * w * (side + jit), sp[i][1] + dx / L * w * (side + jit)]); }
            (j ? [[2.6, 0.35, C.fin], [1.1, 0.95, C.vein], [0.45, 1, '#FFFFFF']] : [[1.3, 0.9, C.vein], [0.5, 0.8, '#FFF6D6']]).forEach(([lw, al, col]) => { c.globalAlpha = R.alpha * al * (j ? 0.75 + 0.25 * Math.sin(t * 13 + side * 9) : 1); c.strokeStyle = col; c.lineWidth = Math.max(0.5, lw * R.u); c.beginPath(); path.forEach((p2, i) => i ? c.lineTo(p2[0], p2[1]) : c.moveTo(p2[0], p2[1])); c.stroke(); }); }
          c.restore();
        } });
      }
      // fin-like frills along the spine, sweeping back toward the tail
      const fin = (p, T, len, ht, sw, z) => { const Rd = norm([p[0], p[1], 0.0001]), D = norm(add(mul(Rd, 0.8), [0, 0, 0.6])), w = wf(0.6), b0 = add(p, add(mul(D, w * 0.55), mul(T, 1.6 * s))), b1 = add(p, add(mul(D, w * 0.55), mul(T, -1.8 * s))), tip = add(p, add(mul(D, w * 0.6 + ht), add(mul(T, -len), [0, 0, sw])));
        blob([b0, add(mix3(b0, tip, 0.5), mul(D, ht * 0.18)), tip, mix3(b1, tip, 0.35), b1], { col: C.fin, shade: C.finSh, hi: C.finHi, line: sh(C.fin, -0.55), lw: LW * 0.8, alpha: j ? 0.9 : 1, glowCol: j ? '#8FD3FF' : null, glowA: 0.45, z: (z || 0) + 0.6 }); };
      const step = k === 1 ? 5 : 3;
      for (let i = Math.round(n * 0.22); i < n - 1; i += step) fin(pts[i], tan(pts, i), (4.5 + k * 1.4) * s, (3 + k * 1.1) * s, Math.sin(t * 3 + i * 0.7) * 0.8 * s);
      // the tail: a flowing, translucent fan
      const T00 = sub(pts[0], pts[3]), T0 = norm([T00[0], T00[1], T00[2] * 0.25]), sway = Math.sin(t * 2.1 + j * 1.4) * 3 * s, tl = (13 + k * 4.5) * s, tb = pts[2];
      [[1, 0.55], [0.25, 0.45]].forEach(([d, a2], li) => blob([tb, add(pts[0], add(mul(T0, tl * 0.55), [0, q * d * 2 * s, d * (3.5 + k * 1.2) * s + sway + tl * 0.12])), add(pts[0], add(mul(T0, tl), [0, 0, sway * 1.3 + (1 - d) * 1.5 * s + tl * 0.3])), add(pts[0], mul(T0, tl * 0.3)), pts[1]], { col: li ? C.finHi : C.fin, shade: C.finSh, hi: C.finHi, line: sh(C.fin, -0.5), lw: LW * 0.8, alpha: a2 + 0.15, glowCol: j ? '#8FD3FF' : '#FFE9A8', glowA: 0.35, z: 0.8 }));
      // the neck, rising from the coil, and the head turned to face its twin
      const top = pts[n], Tn = tan(pts, n), yaw = q * -(Math.PI / 2 - 0.8) + Math.sin(t * 0.9 + j * 2) * 0.1;
      const lunge = S.hit * 3 * s, hc = [3.5 * s + lunge * 0.6, q * Rr * 1.12 - q * lunge, H1 + (15 + k * 2) * s + Math.sin(t * 1.4 + j) * 1.2 * s + S.hit * 2];
      const F = frame(hc, yaw, -0.12 + Math.sin(t * 1.1 + j) * 0.05 + S.hit * 0.25, q * 0.08 + Math.sin(t * 0.8 + j) * 0.04), at = F.at;
      const neck = bez3(top, add(top, add(mul(Tn, 2.5 * s), [-4 * s, 0, 7 * s])), add(hc, add(F.dir(-hr * 1.1, 0, -hr * 0.9), [0, 0, 0])), at(-hr * 0.35, 0, -hr * 0.1), 8);
      tube(neck, u => wf(1) * (1 - u * 0.12), { col: C.body, shade: C.sh, shade2: C.sh2, hi: C.hi, line: C.line, lw: LW, d2: 0.36, z: 2.5, inner: c => { const sp = neck.map(P); c.strokeStyle = C.scale; c.lineWidth = Math.max(0.6, R.u * 0.7); c.beginPath(); for (let i = 1; i < sp.length - 1; i++) { const an = Math.atan2(sp[i + 1][1] - sp[i - 1][1], sp[i + 1][0] - sp[i - 1][0]), w = wf(1) * R.u, a0 = an + 0.9; c.moveTo(sp[i][0] + Math.cos(a0) * w * 0.32, sp[i][1] + Math.sin(a0) * w * 0.32); c.arc(sp[i][0], sp[i][1], w * 0.32, a0, an + TAU - 0.9, true); } c.stroke(); } });
      for (let i = 2; i < 8; i += 2) fin(neck[i], tan(neck, i), (4 + k) * s, (2.4 + k * 0.8) * s, Math.sin(t * 3.4 + i) * 0.8 * s, -0.2);
      // the mane: flowing locks streaming back from the crown and down the neck
      const nl = k === 1 ? 2 : 3 + k;
      for (let i = 0; i < nl; i++) { const u = i / Math.max(1, nl - 1), b = at(-hr * (0.3 + u * 0.7), (i % 2 ? 1 : -1) * hr * 0.3, hr * (0.45 - u * 0.5)), fl = Math.sin(t * 2.6 + i * 1.3 + j) * 2.2 * s, L = (6 + k * 4.5 + (i % 3) * 2) * s;
        const tip = add(b, add(F.dir(-L, (i % 2 ? 1 : -1) * L * 0.25, -L * (0.15 + u * 0.35)), [0, 0, fl])), mid = add(mix3(b, tip, 0.5), F.dir(0, 0, L * 0.22));
        blob([add(b, F.dir(0, 0, 1.6 * s)), mid, tip, add(mix3(b, tip, 0.45), F.dir(0, 0, -L * 0.05)), add(b, F.dir(0, 0, -1.8 * s))], { col: i % 2 ? C.finHi : C.fin, shade: C.finSh, hi: C.finHi, line: sh(C.fin, -0.55), lw: LW * 0.85, alpha: j ? 0.9 : 1, glowCol: j ? '#8FD3FF' : null, glowA: 0.4, z: 1.2 + u * 0.4 }); }
      glowAt(hc, hr * 2.4, C.aura, j ? 0.42 : 0.22, true);
      // the head: a long dragon skull and snout, brows, a jaw that opens as it strikes
      ell(F.c, [hr * 0.95, hr * 0.74, hr * 0.68], { B: F.B, col: C.body, shade: C.sh, hi: C.hi, line: C.line, lw: LW, spec: 0.35 });
      ell(at(hr * 1.05, 0, -hr * 0.14), [hr * 0.9, hr * 0.44, hr * 0.32], { B: F.B, col: C.body, shade: C.sh, hi: C.hi, line: C.line, lw: LW, spec: 0.3, z: -0.3 });
      const jawA = S.hit * 0.35 + (k === 3 ? 0.06 : 0);
      ell(at(hr * 0.95, 0, -hr * (0.44 + jawA * 0.6)), [hr * 0.78, hr * 0.38, hr * 0.17], { B: basis(yaw, -0.12 - jawA, 0), col: C.sh, shade: C.sh2, hi: C.body, line: C.line, lw: LW, z: 0.2 });
      ell(at(hr * 1.82, 0, -hr * 0.1), [hr * 0.28, hr * 0.34, hr * 0.26], { B: F.B, col: C.body, shade: C.sh, hi: C.hi, line: C.line, lw: LW, z: -0.5 });
      if (S.hit > 0.1) glowAt(at(hr * 1.4, 0, -hr * 0.36), (5 + S.hit * 6) * s, j ? '#CFE6FA' : '#FFF0C4', 0.7 * Math.min(1, S.hit));
      [-1, 1].forEach(qq => {
        mark(at(hr * 2.0, qq * hr * 0.16, 0), F.dir(0.6, qq * 0.3, 0.6), hr * 0.06, (c, r) => { c.fillStyle = C.line; c.beginPath(); c.ellipse(0, 0, r, r * 0.55, qq * 0.5, 0, TAU); c.fill(); }, -1.2);
        ell(at(hr * 0.5, qq * hr * 0.43, hr * 0.4), [hr * 0.42, hr * 0.17, hr * 0.13], { B: basis(yaw + qq * 0.25, 0.25, 0), col: C.hi, shade: C.body, hi: '#FFFFFF', line: C.line, lw: LW, z: -0.6 });
        const ep = at(hr * 0.58, qq * hr * 0.5, hr * 0.16), en = F.dir(0.45, qq * 0.85, 0.15);
        if (eye(ep, en, hr * (k === 1 ? 0.3 : 0.24), { iris: C.iris, white: C.eyeW, slit: k > 1, irisR: k === 1 ? 0.8 : 0.9, lid: k === 1 ? 0 : 0.32, lidCol: C.body, line: C.line, blink: o.blink, look: [0.4, 0.05] })) glowAt(ep, 3.4 * s, C.iris, 0.55);
        // whiskers: long and flowing, from the snout down and back
        const wb = at(hr * 1.65, qq * hr * 0.3, -hr * 0.2), wl = (k === 1 ? 6 : 9 + k * 3.5) * s, ws = Math.sin(t * 1.9 + qq + j * 2) * 2 * s, ws2 = Math.cos(t * 1.5 + qq * 2 + j) * 1.6 * s;
        const wp = bez3(wb, add(wb, F.dir(hr * 0.4, qq * hr * 0.35, -hr * 0.2)), add(wb, F.dir(wl * 0.05 + ws * 0.5, qq * wl * 0.3, -wl * 0.5)), add(wb, F.dir(-wl * 0.35 + ws2, qq * wl * 0.2, -wl * 0.95)), 10);
        decal(wb, c => { const sp = wp.map(P); c.lineCap = 'round'; c.lineJoin = 'round'; [[2.4, 0.3, C.aura], [1.1, 1, C.fin], [0.45, 0.9, '#FFFFFF']].forEach(([w, al, col], li) => { c.save(); if (li !== 1) c.globalCompositeOperation = 'lighter'; c.globalAlpha = R.alpha * al; c.strokeStyle = col; c.beginPath(); for (let i = 0; i < sp.length - 1; i++) { c.lineWidth = Math.max(0.5, w * R.u * s * (1 - i / sp.length * 0.7)); c.beginPath(); c.moveTo(sp[i][0], sp[i][1]); c.lineTo(sp[i + 1][0], sp[i + 1][1]); c.stroke(); } c.restore(); }); }, -0.9);
        // cheek frills
        if (k >= 2) blob([at(hr * 0.3, qq * hr * 0.6, -hr * 0.25), at(-hr * 0.3, qq * hr * 1.15, -hr * 0.1 + Math.sin(t * 2 + qq) * 0.6), at(-hr * 0.7, qq * hr * 1.0, -hr * 0.55), at(-hr * 0.1, qq * hr * 0.62, -hr * 0.5)], { col: C.fin, shade: C.finSh, hi: C.finHi, line: sh(C.fin, -0.55), lw: LW * 0.85, alpha: j ? 0.88 : 1, glowCol: j ? '#8FD3FF' : null, glowA: 0.4, z: 0.5 });
      });
      // the crown of horns: two great horns swept back, and a fan of lesser spines (gold flames, or blue blades)
      const horn = (b, d1, d2, d3, w, z, sharp) => { const pts2 = bez3(b, add(b, d1), add(b, d2), add(b, d3), 9); tube(pts2, u => w * (1 - u * (sharp ? 0.92 : 0.85)), { col: C.horn, shade: C.hornSh, hi: C.hornHi, line: sh(C.horn, -0.6), lw: LW * 0.9, z, glowCol: j ? '#8FD3FF' : '#FFE9A8', glowA: j ? 0.55 : 0.3 }); return pts2[9]; };
      const HL = [0.9, 1.7, 2.5][k - 1] * hr;
      [-1, 1].forEach(qq => {
        const b = at(-hr * 0.15, qq * hr * 0.42, hr * 0.48);
        const tipP = horn(b, F.dir(-HL * 0.1, qq * HL * 0.08, HL * 0.42), F.dir(-HL * 0.55, qq * HL * 0.22, HL * (j ? 0.95 : 0.78)), F.dir(-HL * (j ? 0.75 : 1.05), qq * HL * (j ? 0.32 : 0.2), HL * (j ? 1.12 : 0.92)), (k === 1 ? 1.5 : 1.9 + k * 0.25) * s, 0.3, j);
        if (k === 3) glowAt(tipP, 3 * s, C.vein, 0.5 + 0.25 * Math.sin(t * 4 + qq));
        if (k >= 2) for (let i = 0; i < (k === 3 ? 2 : 1); i++) { const a2 = 0.55 + i * 0.45, L2 = HL * (0.6 - i * 0.14), b2 = at(-hr * (0.35 + i * 0.25), qq * hr * 0.55, hr * (0.3 - i * 0.12));
          horn(b2, F.dir(-L2 * 0.2, qq * L2 * 0.3 * a2, L2 * 0.25), F.dir(-L2 * 0.6, qq * L2 * 0.55 * a2, L2 * (j ? 0.7 : 0.5)), F.dir(-L2 * (j ? 0.75 : 1.0), qq * L2 * 0.7 * a2, L2 * (j ? 0.85 : 0.55)), (1.3 + k * 0.15) * s, 0.9 + i * 0.2, j); }
      });
      if (k === 3) horn(at(-hr * 0.05, 0, hr * 0.62), F.dir(-HL * 0.05, 0, HL * 0.3), F.dir(-HL * 0.3, 0, HL * (j ? 0.62 : 0.5)), F.dir(-HL * (j ? 0.35 : 0.6), 0, HL * (j ? 0.78 : 0.6)), 1.7 * s, 0.7, j);
      // a jewel on the brow: a sun for the light twin, a crescent moon for the dark
      if (k >= 2) { const br = at(hr * 0.62, 0, hr * 0.52); mark(br, F.dir(0.7, 0, 0.7), hr * 0.16, (c, r) => { c.fillStyle = j ? '#CFE6FA' : '#FFE9A8'; c.beginPath(); if (j) { c.arc(0, 0, r, 0.6, 5.7); c.arc(r * 0.4, -r * 0.1, r * 0.75, 5.4, 0.9, true); } else { for (let i = 0; i < 12; i++) { const an = i / 12 * TAU, rr = i % 2 ? r * 0.55 : r; c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } } c.closePath(); c.fill(); }, -1.4); glowAt(br, 4 * s, j ? '#8FD3FF' : '#FFD36B', 0.7); }
      // motes of light drifting up round each twin
      for (let i = 0; i < 3 + k * 2; i++) { const ph2 = (t * (0.22 + i * 0.013) + i / (3 + k * 2) + j * 0.37) % 1, an = i * 2.4 + t * 0.6 * (j ? -1 : 1); fx(c => { const p2 = P([Math.sin(an) * Rr * 1.25, q * Rr * 0.4 + Math.cos(an) * Rr * 1.1, 4 * s + ph2 * (H1 + 26 * s)]), sz = (1.4 + (i % 3) * 0.7) * R.u * s, a2 = R.alpha * Math.sin(ph2 * Math.PI) * 0.95; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a2; blitSized(c, glowSprite(C.aura), p2[0] - sz * 3, p2[1] - sz * 3, sz * 6, sz * 6); c.globalAlpha = a2 * 0.9; c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(p2[0], p2[1] - sz * 1.6); c.quadraticCurveTo(p2[0], p2[1], p2[0] + sz * 1.6, p2[1]); c.quadraticCurveTo(p2[0], p2[1], p2[0], p2[1] + sz * 1.6); c.quadraticCurveTo(p2[0], p2[1], p2[0] - sz * 1.6, p2[1]); c.quadraticCurveTo(p2[0], p2[1], p2[0], p2[1] - sz * 1.6); c.fill(); c.restore(); }); }
    };
    // the yin-yang halo behind their heads, half gold and half blue, turning slowly
    if (k >= 2) fx(c => { const cp = P([-6 * s, 0, H1 + 14 * s]), rr = (k === 3 ? 22 : 16) * s * R.u, sp = t * 0.35; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      [[GEM_LIGHT.aura, 0], [GEM_DARK.aura, Math.PI]].forEach(([col, a0]) => [[6, 0.1], [2.2, 0.35], [0.9, 0.8]].forEach(([w, al], li) => { c.globalAlpha = R.alpha * al; c.strokeStyle = li === 2 ? '#FFFFFF' : col; c.lineWidth = Math.max(0.6, w * R.u); c.beginPath(); c.ellipse(cp[0], cp[1], rr, rr * 0.92, 0, sp + a0 + 0.15, sp + a0 + Math.PI - 0.15); c.stroke(); }));
      c.restore(); }, true);
    dragon(1); dragon(0);
  };
  MODELS.gemini.yaw = 0.1;

  /* Mammon (Capricorn): a sea-goat kid with gold coin spots and a fish's tail, whose ridged horns crackle with gold lightning */
  MODELS.capricorn = (k, t, o) => {
    const mv = clamp01(o.mv || 0), ph = o.ph || 0, s = [1.12, 1.24, 1.36][k - 1], S = strikeOf(o.atk, o.atkBig);
    const hide = '#3E5466', hideSh = '#25344A', hideHi = '#6E8AA0', fin = '#3FB8D8', finSh = '#2078A8', finHi = '#A8ECFF', gold = '#F2C65A', goldSh = '#B8862A';
    const hb = 24 * s + Math.sin(t * 1.4) * 1.6, body = [S.hit * 5 - S.wind * 2, 0, hb], BL = 15 * s, BW = 13 * s, BH = 13 * s;
    // the fish tail: from the rump it curls back and up, swishing as it swims, ending in a forked fin
    const sw = Math.sin(ph * 1.2 + t * 2) * (2 + mv * 4), tp = bez3([body[0] - BL * 0.5, 0, hb - BH * 0.1], [body[0] - BL * 1.6, sw * 0.4, hb - BH * 0.9], [body[0] - BL * 2.4, sw, hb - BH * 0.2], [body[0] - BL * 2.2, sw * 1.3, hb + BH * 1.1], 10);
    tube(tp, u => (11 - u * 8) * s, { col: hide, shade: hideSh, hi: hideHi, line: INK, z: 2, inner: c => { const sp = tp.map(P); c.strokeStyle = rgba(fin, 0.7); c.lineWidth = Math.max(1, R.u * 1.2); for (let i = 2; i < 10; i++) { const q = sp[i], q2 = sp[i + 1], dx = q2[0] - q[0], dy = q2[1] - q[1], d = Math.hypot(dx, dy) || 1, w = (11 - i / 10 * 8) * s * R.u * 0.8; c.beginPath(); c.arc(q[0], q[1], w * 0.6, Math.atan2(dy, dx) + 1.9, Math.atan2(dy, dx) + 4.4); c.stroke(); } } });
    const te = tp[10], td = norm(sub(tp[10], tp[8])); [-1, 1].forEach(q => { const a = add(te, add(mul(td, 11 * s), [q * 3 * s, 0, q * 7 * s])); blob([sub(te, mul(td, 2 * s)), add(mix3(te, a, 0.5), [0, q * 4 * s, 0]), a, mix3(te, a, 0.7)], { col: fin, shade: finSh, hi: finHi, line: INK, z: 1.5 }); });
    [0.35, 0.6].forEach((u, i) => { const q = tp[Math.round(u * 10)]; blob([q, add(q, [-5 * s, 0, 7 * s]), add(q, [-1 * s, 0, 8 * s]), add(q, [3 * s, 0, 2 * s])], { col: fin, shade: finSh, hi: finHi, line: INK, z: 2.2 }); });
    // front legs paddling as it swims, small gold hooves
    [-1, 1].forEach((q, i) => { const p2 = ph + i * Math.PI, hip = [body[0] + BL * 0.45, q * 5 * s, hb - BH * 0.4], foot = [hip[0] + 4 * s + Math.sin(p2) * 4 * s * (0.4 + mv), hip[1], hip[2] - 13 * s + Math.max(0, Math.cos(p2)) * 4 * s * (0.4 + mv)], knee = [mix3(hip, foot, 0.5)[0] + 3 * s, hip[1], mix3(hip, foot, 0.5)[2]];
      tube([hip, knee], u => (3.6 - u * 0.6) * s, { col: hide, shade: hideSh, hi: hideHi, line: INK }); tube([knee, foot], u => (3 - u * 0.5) * s, { col: hide, shade: hideSh, hi: hideHi, line: INK }); ell(add(foot, [0.5, 0, -0.5]), [2.6 * s, 2.4 * s, 1.8 * s], { col: gold, shade: goldSh, hi: '#FFF0B0', line: INK, spec: 0.6 }); });
    ell(body, [BL, BW, BH], { col: hide, shade: hideSh, hi: hideHi, line: INK, spec: 0.5, inner: c => { const R0 = mulberry32(7); for (let i = 0; i < 4 + k * 2; i++) { const q = P([body[0] + (R0() - 0.5) * BL * 1.2, (R0() - 0.5) * BW * 1.4, hb + (R0() - 0.3) * BH]); const r = (1.8 + R0()) * R.u * s; c.fillStyle = gold; c.beginPath(); c.arc(q[0], q[1], r, 0, TAU); c.fill(); c.strokeStyle = goldSh; c.lineWidth = Math.max(0.6, R.u * 0.7); c.beginPath(); c.arc(q[0], q[1], r * 0.6, 0, TAU); c.stroke(); } } });
    // a bib of white fluff and a coin on a ribbon
    ell([body[0] + BL * 0.62, 0, hb + BH * 0.15], [5 * s, 8 * s, 6 * s], { col: '#E8EEF4', shade: '#B8C4D0', hi: '#FFFFFF', line: INK });
    if (k >= 2) { const cp = [body[0] + BL * 0.95, 0, hb - BH * 0.05]; sphere(cp, 3 * s, { col: gold, shade: goldSh, hi: '#FFF0B0', line: INK, spec: 0.8, z: -1 }); glowAt(cp, 6 * s, '#FFE37A', 0.5); }
    // the head: a kid's head with drooping pink-lined ears, slit gold eyes, a little beard
    const hr = 13 * s, F = frame([body[0] + BL * 0.7, 0, hb + BH * 1.1 + Math.sin(t * 1.4 + 0.5) * 0.8], Math.sin(t * 0.8) * 0.2, 0.05 + S.hit * 0.25 - S.wind * 0.1 + Math.sin(t * 1.2) * 0.05, Math.sin(t) * 0.05), at = F.at;
    ell(F.c, [hr * 0.9, hr * 0.92, hr * 0.88], { B: F.B, col: hide, shade: hideSh, hi: hideHi, line: INK, spec: 0.5 });
    ell(at(hr * 0.7, 0, -hr * 0.35), [hr * 0.42, hr * 0.48, hr * 0.36], { B: F.B, col: hideHi, shade: hide, hi: sh(hideHi, 0.3), line: INK, spec: 0.3 });
    tube([at(hr * 0.75, 0, -hr * 0.7), at(hr * 0.72, 0, -hr * 1.05), at(hr * 0.62, 0, -hr * 1.3)], u => (2.6 - u * 1.8) * s, { col: '#E8EEF4', shade: '#B8C4D0', hi: '#FFFFFF', line: INK, z: -1 });
    [-1, 1].forEach(q => { const eb = at(-hr * 0.05, q * hr * 0.82, hr * 0.15), et = at(-hr * 0.25, q * hr * 1.6, -hr * 0.2 + Math.sin(t * 2 + q) * 0.8), em = mix3(eb, et, 0.5), wv = F.dir(0, 0, hr * 0.2);
      blob([eb, add(em, wv), et, sub(em, wv)], { col: hide, shade: hideSh, hi: hideHi, line: INK, z: -1.5 }); blob([mix3(eb, et, 0.2), add(em, mul(wv, 0.5)), mix3(eb, et, 0.8), sub(em, mul(wv, 0.5))], { col: '#E07A90', shade: '#B05A70', hi: false, line: false, z: -1.7 });
      eye(at(hr * 0.6, q * hr * 0.42, hr * 0.1), F.dir(0.75, q * 0.6, 0.12), 4.4 * s, { iris: '#FFD447', blink: o.blink, slit: true, irisR: 0.8, look: [0.2, 0.1] });
      // ridged horns curving back, crackling with gold lightning after the first form
      const hl = [0.55, 0.85, 1.1][k - 1] * hr, pts = bez3(at(hr * 0.15, q * hr * 0.4, hr * 0.7), at(-hr * 0.05, q * hr * 0.55, hr * 0.7 + hl * 0.6), at(-hr * 0.45 - hl * 0.3, q * hr * 0.7, hr * 0.7 + hl * 0.7), at(-hr * 0.6 - hl * 0.55, q * hr * 0.8, hr * 0.7 + hl * 0.25), 10);
      tube(pts, u => (3.4 - u * 2.4) * s, { col: '#5A6474', shade: '#3A4250', hi: '#9AA6B8', line: INK, z: -0.8, inner: c => { c.strokeStyle = 'rgba(20,26,36,.6)'; c.lineWidth = Math.max(1, R.u); const sp = pts.map(P); for (let i = 1; i < 9; i++) { const p2 = sp[i], p3 = sp[i + 1], dx = p3[0] - p2[0], dy = p3[1] - p2[1], d = Math.hypot(dx, dy) || 1, w = (3.4 - i / 10 * 2.4) * s * R.u; c.beginPath(); c.moveTo(p2[0] - dy / d * w, p2[1] + dx / d * w); c.lineTo(p2[0] + dy / d * w, p2[1] - dx / d * w); c.stroke(); } } });
      if (k >= 2) fx(c => { const sp = pts.map(P), seed = Math.floor(t * 9) + (q > 0 ? 7 : 0), Rr = mulberry32(seed); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = R.alpha * 0.9; c.strokeStyle = '#FFE37A'; c.lineWidth = Math.max(1, R.u * 1.3); c.lineJoin = 'round'; c.beginPath(); sp.forEach((p2, i) => { const jx = (Rr() - 0.5) * 6 * R.u, jy = (Rr() - 0.5) * 6 * R.u; i ? c.lineTo(p2[0] + jx, p2[1] + jy - 3 * R.u) : c.moveTo(p2[0], p2[1] - 3 * R.u); }); c.stroke(); c.restore(); }); });
    mark(at(hr * 1.08, 0, -hr * 0.3), F.B[0], 2 * s, (c, r) => { c.fillStyle = '#1A2230'; c.beginPath(); c.ellipse(-r * 0.5, 0, r * 0.35, r * 0.5, 0.3, 0, TAU); c.ellipse(r * 0.5, 0, r * 0.35, r * 0.5, -0.3, 0, TAU); c.fill(); c.strokeStyle = '#1A2230'; c.lineWidth = r * 0.3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-r * 0.7, r * 1.3); c.quadraticCurveTo(0, r * 1.9, r * 0.7, r * 1.3); c.stroke(); });
    if (k === 3) { const cr = at(hr * 0.1, 0, hr * 0.95); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.35; sphere(add(cr, F.dir(Math.sin(a) * hr * 0.3, Math.sin(a) * hr * 0.45, Math.cos(a) * 1.5)), 2.2 * s, { col: gold, shade: goldSh, hi: '#FFF0B0', line: INK, spec: 0.8 }); } glowAt(cr, 10 * s, '#FFE37A', 0.5); }
    glowAt([body[0], 0, hb], 30 * s, '#3FB8D8', 0.15, true);
  };

  // a jointed arthropod leg: from the hip it rises to a knee out to the side, then reaches down to a pointed tip
  function bugLeg(hip, out, reach, lift, swing, w, o) {
    const kh = (o && o.kh) || 0.35, dir = norm([Math.sin(swing) * 0.6, out[1], 0]), knee = add(hip, [dir[0] * reach * 0.45 + out[0], dir[1] * reach * 0.5, reach * kh + lift]), tip = add(hip, [dir[0] * reach * 0.9 + out[0] * 1.6, dir[1] * reach * 0.95, -hip[2] + lift * 0.4]);
    tube([hip, knee], u => w * (1 - u * 0.25), o); tube([knee, mix3(knee, tip, 0.5), tip], u => w * 0.75 * (1 - u * 0.8), o);
    return tip;
  }
  H.bugLeg = bugLeg;

  /* v418 AB: Abaddon (Cancer), The Eternal Moonlight, cel-shaded: the same being as its GPU model (02f3), drawn where WebGL is not
     there. Porcelain crescents edged in gold, a pointed mask with a sapphire slit, a halo of thin gold rings, dark arms out to two
     great crescent claws with luminous inner edges, the Lunar Heart, hanging tendrils and the long spine-blade; its sealed shell
     (form 1, and when the fight's pose closes it: o.inst.abP) a ball of porcelain petals */
  MODELS.cancer = (k, t, o) => {
    const PZ = (o.inst && o.inst.abP) || {}, q = [0.8, 0.9, 1][k - 1], C = 8.4 * q, G = (x, y, z) => [y * C, (x + drx) * C, (z + 0.4) * C * 1.08];   // (v420 AP: drx its hover's drift)
    const open = PZ.open != null ? PZ.open : [0.16, 0.62, 1][k - 1], heart = PZ.heart != null ? PZ.heart : 0.8 + 0.15 * Math.sin(t * 2.2), dark = PZ.dark || 0;
    // (v420 AP: the same living motion as its GPU model: ABADDON_GL.life - the arms reaching, the claws opening and closing, the blades swaying, the hover)
    const LF = typeof ABADDON_GL !== 'undefined' && ABADDON_GL.life ? ABADDON_GL.life({ t: PZ.t != null ? PZ.t : t, live: PZ.live != null ? PZ.live : 1 }) : null, lk = Math.max(0, Math.min(1, (open - 0.45) / 0.4)) * (1 - (PZ.fold || 0) * 0.8);
    const bob = Math.sin(t * 1.05) * 0.12 + (LF ? LF.bob * 0.8 : 0), drx = LF ? LF.dx * 0.8 : 0;
    const IV = { col: '#ECE6DA', shade: '#B4B4C8', hi: '#FFFFFF', line: '#8A6A34', lw: Math.max(1, R.u * 1.1) }, TI = { col: '#262A38', shade: '#14161F', hi: '#4A5068', line: '#0A0C14' }, GD = '#D8B068';
    // a crescent plate in the x-z plane (GL units): its outer edge bulging w, its inner a quarter of that
    const crescent = (a, b, c2, d, w, st, z, rot) => { if (rot) { const o2 = rot[0], ca = Math.cos(rot[1]), sa = Math.sin(rot[1]), R2 = q => [o2[0] + (q[0] - o2[0]) * ca - (q[2] - o2[2]) * sa, q[1], o2[2] + (q[0] - o2[0]) * sa + (q[2] - o2[2]) * ca]; a = R2(a); b = R2(b); c2 = R2(c2); d = R2(d); } const bz = u => [0, 1, 2].map(i2 => { const v = 1 - u; return v * v * v * a[i2] + 3 * v * v * u * b[i2] + 3 * v * u * u * c2[i2] + u * u * u * d[i2]; }), n = 10, L1 = [], L2 = [];
      for (let i2 = 0; i2 <= n; i2++) { const u = i2 / n, p = bz(u), pn = bz(Math.min(1, u + 0.02)), pp = bz(Math.max(0, u - 0.02)), tx = pn[0] - pp[0], tz = pn[2] - pp[2], L = Math.hypot(tx, tz) || 1, sn = Math.pow(Math.sin(Math.PI * Math.min(1, 0.02 + u * 0.96)), 0.8);
        L1.push([p[0] + tz / L * w * sn, p[1], p[2] - tx / L * w * sn]); L2.push([p[0] - tz / L * w * 0.25 * sn, p[1], p[2] + tx / L * w * 0.25 * sn]); }
      return blob(L1.concat(L2.reverse()).map(p => G(p[0], p[1], p[2] + bob)), Object.assign({}, st, { z: z || 0 })); };
    // the halo: thin gold rings behind and above the head, the spire through them
    const hc = G(0, -0.4, 11.3 + bob); decal(hc, (c, p) => { c.save(); c.lineWidth = Math.max(1, R.u * 1.1); for (let i = 0; i < [0, 3, 5, 7][k]; i++) { const rr = (0.6 + i * 0.32) * C * R.u, a = t * (i % 2 ? -0.3 : 0.25); c.strokeStyle = i % 3 === 2 ? 'rgba(143,184,255,.85)' : GD; c.globalAlpha = R.alpha * (0.9 - i * 0.06); c.beginPath(); c.ellipse(p[0], p[1], rr, rr * 0.42, 0, a, a + TAU * 0.92); c.stroke(); }
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(160,200,255,.9)'; c.lineWidth = Math.max(1, R.u * 1.4); c.beginPath(); c.moveTo(p[0], p[1] - C * R.u * 1.8); c.lineTo(p[0], p[1] + C * R.u * 1.4); c.stroke(); c.restore(); }, 6);
    const sealed = open < 0.45;
    // the claws (outermost crescents), the arms, the shoulder horns and wing ribs
    for (const sd of [-1, 1]) {
      // (v420 AP: the arm swings, lifts and reaches about the shoulder, the elbow flexes, the claw turns about the wrist)
      const la = LF ? LF.arm[sd > 0 ? 0 : 1] : null, PA = (PZ.arm && PZ.arm[sd > 0 ? 0 : 1]) || {}, sw = la ? ((la.raise + (PA.raise || 0)) * 0.9 - (la.swing + (PA.swing || 0)) * 0.45) * lk : 0, ex = la ? 1 + (la.ext + ((PA.ext || 0.2) - 0.2)) * 0.22 * lk - 0.04 : 1;
      const sx0 = sd * 1.05, sz0 = 7.4, wx0 = sd * (sealed ? 2.6 : 3.7) - sx0, wz0 = (sealed ? 6.6 : 7.4) - sz0, cs = Math.cos(sd * sw), sn = Math.sin(sd * sw), wx = sx0 + (wx0 * cs - wz0 * sn) * ex, wz = sz0 + (wx0 * sn + wz0 * cs) * ex;
      const ebx = (sx0 + wx) / 2 + sd * 0.1, ebz = (sz0 + wz) / 2 - 0.2 + (la ? la.bend * lk * 0.9 : 0);
      tube([G(sx0, 0, sz0 + bob), G(ebx, 0, ebz + bob), G(wx, 0.1, wz + bob)], u => (2.3 - u * 0.5) * q, Object.assign({}, TI, { z: 1 }));
      crescent([wx - sd * 0.75, 0.2, wz + 3.6], [wx + sd * 2.3, 0.2, wz + 1.5], [wx + sd * 2.75, 0.3, wz - 5.3], [wx - sd * 1.7, 0.4, wz - 7.4], (k === 1 ? 0.7 : 0.95), Object.assign({}, IV, { glowCol: '#6FA2FF', glowA: 0.55 + (la ? LF.edge * 0.3 : 0) }), 2, la ? [[wx, 0, wz], sd * (sw * 0.6 + (la.claw + (PA.claw || 0)) * 0.55 * lk)] : null);
      if (!sealed) { const wf = LF ? (LF.wing[sd > 0 ? 0 : 1] * 1.4 + LF.flare * 0.8 + LF.sho * 0.6) * sd : 0; for (let i = 0; i < [0, 1, 2, 3][k]; i++) crescent([sd * 1.0, -0.2, 7.6 + i * 0.12], [sd * (2.1 - i * 0.2), -0.25, 8.0 + i * 0.1], [sd * (3.3 - i * 0.3), -0.35, 9.4], [sd * (3.6 - i * 0.35), -0.4, 10.9 - i * 0.3], (0.72 - i * 0.1) * 0.9, IV, -2 - i, wf ? [[sd * 1.0, 0, 7.6], -wf * (1 + i * 0.2)] : null);
        for (let i = 0; i < [0, 0, 3, 5][k]; i++) crescent([sd * 0.9, -0.4, 7.1 - i * 0.16], [sd * (2.0 + i * 0.1), -0.45, 7.0 - i * 0.3], [sd * (2.6 + i * 0.12), -0.4, 5.2 - i * 0.2], [sd * (1.2 + i * 0.25), -0.25, 3.3 - i * 0.1], 0.36 * 0.9, IV, -6 - i); } }
    // the torso, sternum and heart
    if (!sealed) { ell(G(0, 0, 6.2 + bob), [0.7 * C, 0.85 * C, 1.9 * C], Object.assign({}, TI, { z: -1 })); blob([G(-0.6, 0.6, 8.0 + bob), G(0.6, 0.6, 8.0 + bob), G(0.2, 0.75, 7.0 + bob), G(0, 0.8, 6.55 + bob), G(-0.2, 0.75, 7.0 + bob)], Object.assign({}, IV, { z: 0.5 }));
      blob([G(-0.5, 0, 4.3 + bob), G(0.5, 0, 4.3 + bob), G(0.12, 0.05, 1.5 + bob), G(0, 0.05, -0.6 + bob), G(-0.12, 0.05, 1.5 + bob)], Object.assign({}, IV, { z: 0.2, glowCol: '#6FA2FF', glowA: 0.5 }));
      for (let i = 0; i < [0, 4, 6, 8][k]; i++) { const a = (i / Math.max(1, [0, 4, 6, 8][k] - 1) - 0.5) * 2.6, ox = Math.sin(a) * 0.75, L = (4.6 - Math.abs(a) * 0.6) * (k === 3 ? 1 : 0.85), sw = Math.sin(t * 1.3 + i * 1.7) * 0.25 * (LF ? LF.tenSway : 1);
        tube([G(ox, 0.3, 4.2 + bob), G(ox * 1.6 + sw * 0.4, 0.4, 4.2 - L * 0.4 + bob), G(ox * 1.2 + sw, 0.5, 4.2 - L * 0.8 + bob), G(ox * 0.6 + sw * 1.4, 0.7, 4.2 - L + bob)], u => (1.7 - u * 1.5) * q, Object.assign({}, IV, { z: 0.6 })); } }
    // the sealed shell: a ball of porcelain petals, seams of light
    if (sealed) { const sc = G(0, 0, 5.3 + bob), sr = 2.5 * C; sphere(sc, sr, Object.assign({}, IV, { z: 0, sprite: false, inner: c => { const p0 = P(sc); c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(111,162,255,.75)'; c.lineWidth = Math.max(1, R.u * 1.2); for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(p0[0], p0[1], Math.abs(i) * sr * R.u * 0.33 + 0.5, sr * R.u * 0.98, 0, 0, TAU); c.stroke(); } c.restore(); } })); }
    // the heart: a moon in swirling water, glowing (black in an eclipse)
    const hp = G(0, sealed ? 1.6 : 0.8, 5.62 + bob); sphere(hp, 1.25 * C * (sealed ? 0.6 : 1), { col: dark > 0.5 ? '#0A0E1C' : '#6FA2FF', shade: dark > 0.5 ? '#02040A' : '#2448B8', hi: '#DDE8FF', line: '#8A6A34', spec: 0.9, z: 2, sprite: false });
    { const hb = Math.min(3, heart), ch = Math.max(0, Math.min(1, (hb - 0.95) / 1.6)), pl = 0.5 + 0.5 * Math.sin(t * (2.2 + ch * 2.5)), dk = dark > 0.5;   // (v420 AP: the Lunar Heart's glow: a soft wide bloom, the glow, a white inner core; a gentle pulse; brighter as it charges)
      glowAt(hp, 4.4 * C * (0.75 + 0.25 * ch), dk ? '#2448B8' : '#6FA2FF', (0.28 + 0.2 * ch + 0.06 * pl) * (dk ? 0.5 : 1));
      glowAt(hp, 2.6 * C * (0.6 + 0.3 * Math.min(2, heart)), dk ? '#3A5AC8' : '#8FB8FF', 0.6);
      if (!dk) glowAt(hp, 1.05 * C * (0.85 + 0.2 * pl + 0.3 * ch), '#FFFFFF', 0.5 + 0.2 * pl + 0.25 * ch); }
    // the mask
    const mh = G(0, 0.25, 8.5 + bob); blob([G(-0.62, 0.55, 9.5 + bob), G(-0.75, 0.4, 10.4 + bob), G(0, 0.5, 11.0 + bob), G(0.75, 0.4, 10.4 + bob), G(0.62, 0.55, 9.5 + bob), G(0, 0.85, 7.05 + bob)], Object.assign({}, IV, { z: 3 }));
    mark(G(0, 0.9, 9.6 + bob), [1, 0, 0.1], 2 * C, (c, r) => { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#BFD8FF'; c.lineWidth = r * 0.12; c.beginPath(); c.moveTo(0, -r * 0.8); c.lineTo(0, r * 0.5); c.stroke(); c.restore(); });
    glowAt(G(0, 0.9, 9.6 + bob), 1.5 * C, '#8FB8FF', 0.5 * (PZ.eye || 1));
    void mh;
  };
  MODELS.cancer.yaw = 0.0001;   // (it faces the viewer)

  /* Asmodeus (Scorpio): a round obsidian scorpion veined with embers, trailing red smoke, with a burning stinger */
  MODELS.scorpio = (k, t, o) => {
    const mv = clamp01(o.mv || 0), ph = o.ph || 0, s = [1.08, 1.2, 1.32][k - 1], S = strikeOf(o.atk, o.atkBig), ob = '#2A2230', obSh = '#141018', obHi = '#7A6A86', red = '#FF3B4E';
    const hb = 12 * s + Math.abs(Math.sin(ph * 2)) * mv, body = [0, 0, hb], BL = 13 * s, BW = 13 * s, BH = 9 * s;
    const veins = c => { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = red; c.lineWidth = Math.max(1, R.u * (1 + k * 0.3)); c.lineCap = 'round'; const R0 = mulberry32(13); for (let i = 0; i < 3 + k * 2; i++) { const a0 = R0() * TAU, pts = []; let x = (R0() - 0.5) * BL, y = (R0() - 0.5) * BW; for (let j = 0; j < 4; j++) { pts.push(P([x, y, hb + BH * 0.7])); x += Math.cos(a0 + j) * 4 * s; y += Math.sin(a0 + j) * 4 * s; } c.globalAlpha = R.alpha * (0.5 + 0.4 * Math.sin(t * 3 + i)); c.beginPath(); pts.forEach((p2, j) => j ? c.lineTo(p2[0], p2[1]) : c.moveTo(p2[0], p2[1])); c.stroke(); } c.restore(); };
    if (k >= 2) for (let i = 0; i < (k === 3 ? 7 : 4); i++) { const ph2 = (t * 0.4 + i * 0.19) % 1; glowAt([-BL * 0.5 + Math.sin(i * 9.7) * 10 * s, Math.cos(i * 3.1) * 8 * s, hb + ph2 * 30 * s], (6 + ph2 * 8) * s, '#C8142A', 0.25 * Math.sin(ph2 * Math.PI), true); }
    for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const p2 = ph * 2 + i * 1.6 + (q > 0 ? Math.PI : 0), lift = Math.max(0, Math.sin(p2)) * 3.5 * mv, sw = Math.cos(p2) * 0.5 * mv;
      bugLeg([(4 - i * 3.6) * s, q * BW * 0.62, hb - 1 * s], [(-0.1 - i * 0.18) * 6 * s, q * 0.95], 13 * s, lift, sw, 3.2 * s, { col: ob, shade: obSh, hi: obHi, line: INK, kh: 0.6 }); }
    // the tail: segments arching over the back to a burning stinger; it strikes forward
    const arch = S.hit * 0.9 - S.wind * 0.3, segs = 7, tail = []; for (let i = 0; i <= segs; i++) { const u = i / segs, a = -0.2 + u * (3.1 - arch * 0.8), r = (16 + u * 2) * s; tail.push([-BL * 0.6 - Math.sin(a) * r * 0.85 + u * u * arch * 14 * s, Math.sin(t * 2.6) * 2 * u, hb + 2 + (1 - Math.cos(a)) * r * 0.85]); }
    tail.forEach((p2, i) => { if (i === 0) return; sphere(p2, (6.2 - i * 0.45) * s, { col: ob, shade: obSh, hi: obHi, line: INK, spec: 0.6, z: 1 - i * 0.1 }); if (k === 3 && i % 2) tube([p2, add(p2, [0, 0, 5 * s])], u => 2 * s * (1 - u), { col: red, shade: '#A01428', hi: '#FFB0B8', line: INK }); });
    const st = tail[segs], sd = norm(sub(st, tail[segs - 1])), sp2 = add(st, add(mul(sd, 7 * s), [3 * s, 0, -3 * s])); tube([st, mix3(st, sp2, 0.5), sp2], u => 3.6 * s * (1 - u * 0.85), { col: red, shade: '#A01428', hi: '#FFB0B8', line: INK, glowCol: '#FFD0D8', glowA: 0.5, z: 0.5 }); glowAt(sp2, (8 + k * 2) * s, red, 0.8);
    ell(body, [BL, BW, BH], { col: ob, shade: obSh, hi: obHi, line: INK, spec: 0.8, inner: veins });
    // pincers out front
    [-1, 1].forEach(q => { const sh2 = [BL * 0.6, q * BW * 0.55, hb], el = add(sh2, [7 * s + S.hit * 6, q * 7 * s, 2 * s]), cl = add(el, [8 * s + S.hit * 6, q * 1 * s, 2 * s]), snip = Math.max(0, Math.sin(t * 3.4 + q)) * 0.35;
      tube([sh2, el, cl], u => 3 * s, { col: ob, shade: obSh, hi: obHi, line: INK }); const F2 = frame(cl, q * 0.25, 0, 0), cs = (8 + k) * s;
      ell(F2.at(cs * 0.3, 0, 0), [cs * 0.6, cs * 0.45, cs * 0.42], { B: F2.B, col: ob, shade: obSh, hi: obHi, line: INK, spec: 0.7 });
      ell(F2.at(cs * 0.95, q * cs * 0.15, 0), [cs * 0.5, cs * 0.18, cs * 0.18], { B: frame(cl, q * (0.25 + snip), 0, 0).B, col: ob, shade: obSh, hi: obHi, line: INK });
      ell(F2.at(cs * 0.95, -q * cs * 0.2, 0), [cs * 0.48, cs * 0.18, cs * 0.18], { B: frame(cl, q * (0.25 - snip), 0, 0).B, col: ob, shade: obSh, hi: obHi, line: INK }); });
    // big ember eyes
    [-1, 1].forEach(q => { const ep = [BL * 0.82, q * 4.2 * s, hb + BH * 0.42]; eye(ep, [0.8, q * 0.5, 0.35], 4.2 * s, { iris: red, blink: o.blink, irisR: 0.86, white: '#FFE8EA', lid: k === 3 ? 0.18 : 0, lidCol: ob, look: [0.2, 0.15] }); glowAt(ep, 7 * s, red, 0.35); });
    if (k >= 2) for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.5; tube([[Math.cos(a) * BL * 0.2, Math.sin(a) * BW * 0.4, hb + BH * 0.85], [Math.cos(a) * BL * 0.2 - 1, Math.sin(a) * BW * 0.45, hb + BH * 0.85 + (k === 3 ? 6 : 3.5) * s]], u => 2.2 * s * (1 - u), { col: red, shade: '#A01428', hi: '#FFB0B8', line: INK }); }
  };

  /* (v613 MI) Michael, The Crown of Heaven: the cel stand-in of the biomechanical chimera (the GPU model is MICH_GL, 02fb). A mechanical lion
     of pearl ceramic, royal gold and dark titanium; two great bull horns; a living serpent for a tail; eight wings in four pairs, turbines at
     their roots; a mane of 36 blade-feathers in three layers; the floating Crown of Leo; the Thunder Heart in the chest. Posed entirely by
     the fight's pose object (o.miS, 20ga; an idle pose in menus) through MICH_MOVES.rig, the same joints the effects attach to: the gait,
     slashes, roars, the serpent's aim and strikes, the wings' spread and beat, the crown's lift / split / spin / nodes, assembly and dissolve */
  MODELS.scorpio.yaw = 0.42;
  MODELS.leo = (k, t, o) => {
    if (typeof MICH_MOVES === 'undefined') return;
    const S = o.miS || MICH_MOVES.idlePose(k, t, R.u * 110), RG = MICH_MOVES.rig(S, R.u * 110), fs = 1 + 0.08 * (k - 1), A = S.assemble == null ? 1 : S.assemble, D = S.dissolve || 0;
    const L = '#2A1E0E', pearl = '#F2EEE6', pearlSh = '#B9AE9C', gold = '#F2C24A', goldSh = '#A8761A', goldHi = '#FFF1B8', ti = '#3C3640', tiSh = '#1C1820', amber = '#FFC63F', bolt = '#FFE27A';
    const on = (t0, d0, d1) => clamp01((A - t0) / 0.06) * (1 - clamp01((D - d0) / Math.max(0.05, d1 - d0)));
    const PE = a => ({ col: pearl, shade: pearlSh, hi: '#FFFFFF', line: L, alpha: a, spec: 0.35 }), GO = a => ({ col: gold, shade: goldSh, hi: goldHi, line: L, alpha: a, spec: 0.6 }), TI = a => ({ col: ti, shade: tiSh, hi: '#6A6070', line: L, alpha: a });
    const ch = clamp01(S.charge || 0), hz = S.heart || 0.3;
    // the eight wings (far ones sort behind): pairs 0 Sovereign (largest, upper) .. 3 Seraphic (small, rear)
    const spans = [62, 54, 45, 34], beat = S.wingBeat || 0, sweep = S.wingSweep || 0;
    const kick = clamp01(S.wingKick || 0);   // (v623: a strike's power stroke: the wings drive down and back, then spring up)
    for (let p = 0; p < 4; p++) { const aw = on(0.8 + p * 0.03, 0.0 + p * 0.05, 0.35 + p * 0.05); if (aw < 0.02) continue; const sp = clamp01(S.wings[p] == null ? 0.3 : S.wings[p]);   // (raised over the back, folded along it; spread up and out)
      for (let q = 0; q < 2; q++) { const sd = q ? 1 : -1, r0 = RG.wingR[p * 2 + q]; const root = [r0[0] - sweep * 3 - kick * 2, r0[1], r0[2]];
        // (v623) slow majestic beats (a fast downstroke, a slower upstroke), each side a little out of step; deeper when spread
        const bph = (t * (1.7 + 1.2 * beat + p * 0.25) + p * 0.9 + q * 0.35) % TAU, bw = bph < 2.6 ? Math.cos(bph / 2.6 * Math.PI) : -Math.cos((bph - 2.6) / (TAU - 2.6) * Math.PI);
        const fl = 0.62 + 0.45 * sp - 0.12 * p + bw * (0.06 + 0.36 * beat) * (0.5 + 0.7 * sp) - 0.6 * kick;
        wing(root, sd, spans[p] * fs * (0.62 + 0.42 * sp), fl - sweep * 0.25, clamp01(sp * (1 - 0.3 * Math.max(0, -sweep)) * (1 - 0.35 * kick) + 0.25 * kick * (p < 2 ? 1 : 0)), [pearl, '#E9DFC8', gold], { n: p < 2 ? 8 : 6, rows: p < 2 ? 3 : 2, z: 4 + p * 0.5, line: L, alpha: aw, fw: 0.2 + 0.06 * sp });
        // the turbine at its root: a gold rim, the lit amber core spinning
        const tp = P(root); decal(root, c => { const r = (3.6 - p * 0.4) * R.u * fs; c.globalAlpha = R.alpha * aw; c.fillStyle = gold; c.strokeStyle = L; c.lineWidth = Math.max(1, R.u); c.beginPath(); c.arc(tp[0], tp[1], r, 0, TAU); c.fill(); c.stroke();
          c.fillStyle = amber; c.beginPath(); c.arc(tp[0], tp[1], r * 0.55, 0, TAU); c.fill(); c.strokeStyle = '#7A5410'; c.beginPath(); for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + t * (2 + 10 * (S.turbine || 0)); c.moveTo(tp[0] + Math.cos(an) * r * 0.55, tp[1] + Math.sin(an) * r * 0.55); c.lineTo(tp[0] + Math.cos(an) * r, tp[1] + Math.sin(an) * r); } c.stroke(); }, -1);
        glowAt(root, (5 + 4 * (S.turbine || 0)) * fs, bolt, 0.35 + 0.5 * (S.turbine || 0) * aw); } }
    // four legs: armoured upper legs, titanium shins, golden claws (the front pair strikes)
    const lg = on(0.25, 0.3, 0.9), cw = on(0.35, 0.3, 0.9);
    for (let i = 0; i < 4; i++) { if (lg < 0.02) break; const hip = RG.hip4[i], kn = RG.knee[i], cl3 = RG.claw[i], front = i < 2;
      tube([hip, kn], u => lerp(7.4, 5.2, u) * fs, Object.assign(PE(lg), { z: 1 })); tube([kn, cl3], u => lerp(4.4, 3.2, u) * fs, Object.assign(TI(lg), { z: 1 }));
      ell(add(kn, [0, 0, 0.5]), [2.8 * fs, 2.6 * fs, 2.8 * fs], Object.assign(GO(lg), { z: 0.5 }));
      const paw = add(cl3, [front ? 2 : 1.5, 0, 1.6]); ell(paw, [4.6 * fs, 3.6 * fs, 2.4 * fs], Object.assign(PE(lg), { z: 0.5 }));
      if (cw > 0.02) for (let j = -1; j <= 1; j++) { const b = add(paw, [3.6 * fs, j * 1.5, -0.6]), tip = add(b, [3 * fs, j * 0.6, -1.6]); tube([b, tip], u => (1.1 - u * 0.9) * fs, Object.assign(GO(cw), { z: 0.2 })); }
      if (front && ((i === 0 ? S.paw.slashL : S.paw.slashR) || 0) > 0.3) glowAt(paw, 7 * fs, bolt, 0.6 * lg); }
    // the torso: pearl chest and hindquarters, exposed dark machinery between them, gold trim; shoulder plates
    const ts = on(0.08, 0.35, 0.92);
    if (ts > 0.02) { const mid = mix3(RG.chest, RG.hips, 0.5);
      ell(mid, [12 * fs, 8.6 * fs, 8.8 * fs], Object.assign(TI(ts), { inner: c => { c.strokeStyle = 'rgba(255,214,90,' + (0.25 + 0.6 * ch) + ')'; c.lineWidth = Math.max(1, R.u * 1.1); const p0 = P(mid); for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(p0[0] + i * 5 * R.u, p0[1] - 7 * R.u); c.lineTo(p0[0] + i * 5.5 * R.u, p0[1] + 6 * R.u); c.stroke(); } } }));
      ell(RG.hips, [12 * fs, 10.5 * fs, 10.5 * fs], PE(ts)); ell(RG.chest, [15 * fs, 12.5 * fs, 13 * fs], PE(ts));
      for (const sd of [-1, 1]) ell(add(RG.chest, [2, sd * 9 * fs, 6]), [9 * fs, 2.4 * fs, 7 * fs], Object.assign(GO(ts), { z: -0.5 }));
      ell(add(RG.hips, [0, 0, 6]), [8 * fs, 8 * fs, 3.2 * fs], Object.assign(GO(ts), { z: -0.4 })); }
    // the Thunder Heart in the chest: a golden crystalline nucleus in turning containment rings (they unfold in the ultimate)
    const ha = on(0.0, 0.5, 1.0);
    if (ha > 0.02) { const hc = RG.heart, hp = P(hc); decal(hc, c => { const r = (4.6 + 1.2 * (S.heartOpen || 0)) * R.u * fs; c.globalAlpha = R.alpha * ha; c.fillStyle = '#4A3410'; c.beginPath(); c.arc(hp[0], hp[1], r * 1.25, 0, TAU); c.fill();
        const g = c.createRadialGradient(hp[0], hp[1], 0, hp[0], hp[1], r); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.35, '#FFF0A0'); g.addColorStop(1, '#E0A020'); c.fillStyle = g; c.beginPath(); c.arc(hp[0], hp[1], r * (0.75 + 0.1 * Math.sin(t * 9) * hz), 0, TAU); c.fill();
        c.strokeStyle = gold; c.lineWidth = Math.max(1, R.u * 1.3); for (let i = 0; i < 2; i++) { c.beginPath(); c.ellipse(hp[0], hp[1], r * (1.1 + 0.35 * i + (S.heartOpen || 0) * 0.5), r * (0.45 + 0.2 * i), t * (i ? -1.6 : 1.1), 0, TAU); c.stroke(); } }, -2);
      glowAt(hc, (8 + 12 * hz) * fs, amber, (0.35 + 0.5 * hz) * ha); }
    // the head on its neck: a broad lion skull of pearl and gold, golden eyes, the articulated jaw, fangs
    const hd = on(0.4, 0.4, 0.92), H0 = RG.head, F = frame(H0, RG.hyaw, RG.hpitch, 0), at = F.at, jaw = S.jaw || 0, roar = S.roar || 0;
    if (hd > 0.02) { tube([RG.chest, mix3(RG.chest, H0, 0.55), H0], u => lerp(9, 6.5, u) * fs, Object.assign(PE(hd), { z: 1 }));
      ell(H0, [9.5 * fs, 8 * fs, 8.4 * fs], Object.assign(PE(hd), { B: F.B }));
      ell(at(7 * fs, 0, -2.5 * fs), [5.2 * fs, 5 * fs, 3.8 * fs], Object.assign(PE(hd), { B: F.B, z: -0.5 }));
      const jb = frame(at(2 * fs, 0, -4.5 * fs), RG.hyaw, RG.hpitch + 0.15 + jaw * 0.75, 0); ell(jb.at(5 * fs, 0, -1.4 * fs), [5.6 * fs, 4.4 * fs, 2.2 * fs], Object.assign(PE(hd), { B: jb.B, z: -0.3 }));
      if (jaw > 0.15) { const mo = at(7.5 * fs, 0, -4.4 * fs - jaw * 2); decal(mo, c => { const p0 = P(mo), r = (2.4 + 3 * jaw) * R.u * fs; c.globalAlpha = R.alpha * hd; c.fillStyle = '#3A1A08'; c.beginPath(); c.ellipse(p0[0], p0[1], r * 0.8, r * 0.6, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,220,110,' + (0.35 + 0.65 * Math.max(roar, ch)) + ')'; c.beginPath(); c.arc(p0[0], p0[1], r * 0.4, 0, TAU); c.fill(); c.fillStyle = '#FFFFFF'; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(p0[0] + sd * r * 0.55, p0[1] - r * 0.55); c.lineTo(p0[0] + sd * r * 0.35, p0[1] + r * 0.05); c.lineTo(p0[0] + sd * r * 0.2, p0[1] - r * 0.5); c.fill(); } }, -1.2); }
      mark(at(3 * fs, 0, 5.5 * fs), F.dir(0.5, 0, 0.85), 5 * fs, (c, r) => { c.fillStyle = gold; c.strokeStyle = L; c.lineWidth = r * 0.12; c.beginPath(); c.moveTo(-r, r * 0.2); c.quadraticCurveTo(0, -r * 0.9, r, r * 0.2); c.lineTo(r * 0.5, r * 0.35); c.quadraticCurveTo(0, -r * 0.3, -r * 0.5, r * 0.35); c.closePath(); c.fill(); c.stroke(); });
      for (const sd of [-1, 1]) { const ep = at(6.2 * fs, sd * 3.6 * fs, 1.8 * fs); decal(ep, c => { const p0 = P(ep), r = 1.6 * R.u * fs; c.globalAlpha = R.alpha * hd; c.fillStyle = '#2A1A06'; c.beginPath(); c.ellipse(p0[0], p0[1], r * 1.4, r * 0.8, -0.2 * sd, 0, TAU); c.fill(); c.fillStyle = '#FFE680'; c.beginPath(); c.ellipse(p0[0], p0[1], r * 1.0, r * 0.55, -0.2 * sd, 0, TAU); c.fill(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(p0[0] + r * 0.2, p0[1] - r * 0.1, r * 0.25, 0, TAU); c.fill(); }, -1); glowAt(ep, (3 + 4 * roar) * fs, bolt, 0.4 + 0.5 * roar); } }
    // the two bull horns: interlocking curved segments sweeping out and up; their tips charged (they unfold in the ultimate)
    const hn = on(0.5, 0.4, 0.92);
    if (hn > 0.02) for (let q = 0; q < 2; q++) { const pts = bez3(RG.hornB[q], RG.hornM[q], mix3(RG.hornM[q], RG.hornT[q], 0.6), RG.hornT[q], 9);
      tube(pts, u => (3.8 - u * 3.0) * fs * (1 + 0.1 * (k - 1)), Object.assign(PE(hn), { z: -1, inner: c => { c.strokeStyle = gold; c.lineWidth = Math.max(1, R.u * 1.4); const sp = pts.map(P); for (let i = 1; i < 9; i += 2) { const p0 = sp[i], p1 = sp[i + 1], dx = p1[0] - p0[0], dy = p1[1] - p0[1], d = Math.hypot(dx, dy) || 1, w = (3.4 - i / 9 * 2.6) * fs * R.u; c.beginPath(); c.moveTo(p0[0] - dy / d * w, p0[1] + dx / d * w); c.lineTo(p0[0] + dy / d * w, p0[1] - dx / d * w); c.stroke(); } } }));
      glowAt(RG.hornT[q], (3 + 7 * (S.horn || 0)) * fs, bolt, (0.25 + 0.7 * (S.horn || 0)) * hn); }
    // the mane: 36 blade-feathers in three layers round the head and neck; rest (layered back), run (folded back), roar / crown (a circle), charge (compressed), defend (interlocked)
    const mn = on(0.55, 0.4, 0.9);
    if (mn > 0.02) { const mode = S.mane || 'rest', mk = clamp01(S.maneK || 0), C0 = at(-3 * fs, 0, 1 * fs);
      for (let ly = 2; ly >= 0; ly--) { const n = 12, len = (17 - ly * 2.6) * fs, rad = (6.5 + ly * 1.6) * fs;
        for (let i = 0; i < n; i++) { const a0 = (i + ly * 0.33) / n * TAU, wob = Math.sin(t * 1.7 + i * 1.3 + ly) * 0.05;
          let sp = 0.55, back = 0.5; if (mode === 'roar' || mode === 'crown') { sp = lerp(0.55, 1.0, mk); back = lerp(0.5, 0.0, mk); } else if (mode === 'run') { sp = lerp(0.55, 0.35, mk); back = lerp(0.5, 1.0, mk); } else if (mode === 'charge') { sp = lerp(0.55, 0.3, mk); back = lerp(0.5, 0.75, mk); } else if (mode === 'defend') { sp = lerp(0.55, 0.45, mk); back = lerp(0.5, 0.2, mk); }
          const ca = Math.cos(a0 + wob), sa = Math.sin(a0 + wob), base = F.at(-3 * fs - back * 2, ca * rad * 0.9, sa * rad + 1), dir = norm(F.dir(-back * 1.2 - 0.15, ca * sp * 1.3, sa * sp * 1.3)), tip = add(base, mul(dir, len)), sw = mul(norm(F.dir(0, -sa, ca)), 1.8 * fs);
          const col = ly === 0 ? gold : pearl; blob([add(base, sw), add(mix3(base, tip, 0.5), mul(sw, 1.3)), tip, sub(mix3(base, tip, 0.5), mul(sw, 1.3)), sub(base, sw)], { col, shade: ly === 0 ? goldSh : pearlSh, hi: ly === 0 ? goldHi : '#FFFFFF', line: L, alpha: mn, z: 2 + ly * 0.4 - (sa > 0 ? 0 : 0.2) });
          if (ch > 0.4 && (i + ly) % 4 === 0) glowAt(tip, 2.5 * fs, bolt, (ch - 0.3) * mn); } } void C0; }
    // the serpent: a long segmented body rising from the rear torso, its own head with golden eyes and jaws
    const sv = on(0.65, 0.12, 0.6), sh2 = on(0.75, 0.12, 0.6), sp2 = RG.serp, nS = RG.serpN;
    if (sv > 0.02) { const vis = Math.max(2, Math.round(nS * clamp01((A - 0.65) / 0.1))), pts = sp2.slice(0, vis);
      tube(pts, u => lerp(4.8, 2.4, u) * fs, Object.assign(PE(sv), { z: 2, inner: c => { c.strokeStyle = gold; c.lineWidth = Math.max(1, R.u * 1.2); const sp = pts.map(P); for (let i = 1; i < sp.length - 1; i++) { const p0 = sp[i], p1 = sp[i + 1], dx = p1[0] - p0[0], dy = p1[1] - p0[1], d = Math.hypot(dx, dy) || 1, w = lerp(4.4, 1.9, i / (nS - 1)) * fs * R.u; c.beginPath(); c.moveTo(p0[0] - dy / d * w, p0[1] + dx / d * w); c.lineTo(p0[0] + dy / d * w, p0[1] - dx / d * w); c.stroke(); } } }));
      if (ch > 0.5) for (let i = 2; i < vis; i += 4) glowAt(sp2[i], 2.2 * fs, bolt, 0.4 * sv); }
    if (sh2 > 0.02) { const hp = sp2[nS - 1], pv = sp2[nS - 2], d = norm(sub(hp, pv)), side = norm(cross(d, [0, 0, 1])), up = cross(side, d), sj = S.serpentJaw || 0;
      const B2 = [d, side.map(v => v), up]; ell(add(hp, mul(d, 2.4 * fs)), [6.2 * fs, 3.8 * fs, 3.2 * fs], Object.assign(PE(sh2), { B: B2, z: 1.5 }));
      const jw = add(add(hp, mul(d, 3.2 * fs)), mul(up, -2.2 * fs - sj * 3 * fs)); ell(jw, [5 * fs, 3 * fs, 1.4 * fs], Object.assign(GO(sh2), { B: B2, z: 1.4 }));
      for (const sd of [-1, 1]) { const hb = add(add(hp, mul(up, 2 * fs)), mul(side, sd * 1.6 * fs)), ht = add(add(hb, mul(d, -3.5 * fs)), mul(up, 2.2 * fs)); tube([hb, ht], u => (1.1 - u * 0.8) * fs, Object.assign(GO(sh2), { z: 1.3 }));
        const ep = add(add(add(hp, mul(d, 3.5 * fs)), mul(up, 0.9 * fs)), mul(side, sd * 1.7 * fs)); glowAt(ep, 2.2 * fs, bolt, 0.6 * sh2); }
      if (sj > 0.3) glowAt(add(hp, mul(d, 6 * fs)), (2 + 5 * sj) * fs, bolt, 0.5 * sj * sh2); }
    // the Crown of Leo: concentric golden rings, spikes, a star nucleus, six containment nodes lit by Divine Authority; it lifts, splits and spins
    const cr = on(0.92, 0.6, 1.0) * (1 - 0.75 * clamp01(S.crownAway || 0));
    if (cr > 0.02) { const cc = RG.crown, cp = P(cc), ex = S.crownExpand || 0, spl = S.crownSplit || 0, spin = S.crownSpin == null ? 1 : S.crownSpin, nodes = S.crownNodes || 0;
      fx(c => { const r = (9 + 6 * ex) * R.u * fs, sp = spl * 6 * R.u; c.save(); c.globalAlpha = R.alpha * cr; c.lineCap = 'round';
        for (let i = 0; i < 3; i++) { const rr = r * (1 - i * 0.22), yy = cp[1] + (i - 1) * sp; c.strokeStyle = L; c.lineWidth = Math.max(2, R.u * 2.4); c.beginPath(); c.ellipse(cp[0], yy, rr, rr * 0.28, 0, 0, TAU); c.stroke(); c.strokeStyle = i === 1 ? goldHi : gold; c.lineWidth = Math.max(1.2, R.u * 1.5); c.stroke();
          c.fillStyle = gold; const ns = i === 0 ? 9 : 0; for (let j = 0; j < ns; j++) { const an = j / ns * TAU + t * 0.6 * spin, x = cp[0] + Math.cos(an) * rr, y = yy + Math.sin(an) * rr * 0.28; if (Math.sin(an) < -0.2) continue; c.beginPath(); c.moveTo(x - 1.6 * R.u, y); c.lineTo(x, y - (4 + 2 * ex) * R.u); c.lineTo(x + 1.6 * R.u, y); c.fill(); } }
        for (let j = 0; j < 6; j++) { const an = j / 6 * TAU - t * 0.9 * spin, x = cp[0] + Math.cos(an) * r * 0.78, y = cp[1] + Math.sin(an) * r * 0.78 * 0.28, lit = j < nodes; c.fillStyle = lit ? '#FFFFFF' : '#8A6A2A'; c.beginPath(); c.arc(x, y, (lit ? 1.6 : 1.1) * R.u, 0, TAU); c.fill(); }
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = R.alpha * cr * (0.6 + 0.4 * Math.sin(t * 5)); blitSized(c, glowSprite('#FFE27A'), cp[0] - r * 0.5, cp[1] - r * 0.5, r, r); c.fillStyle = '#FFFFFF'; c.beginPath(); for (let j = 0; j < 8; j++) { const rr = j % 2 ? r * 0.08 : r * 0.24, an = j / 8 * TAU + t; c.lineTo(cp[0] + Math.cos(an) * rr, cp[1] + Math.sin(an) * rr); } c.closePath(); c.fill(); c.restore(); }); }
    // the charge over the armour (light only), the flash at an impact
    if (ch > 0.05) glowAt(RG.chest, 30 * fs, bolt, 0.18 * ch * (1 - D));
    if ((S.flash || 0) > 0.05) glowAt(RG.chest, 40 * fs, '#FFFFFF', 0.5 * S.flash);
  };

  /* Uriel (Libra): a fluffy celestial owl of the balance: one wing of starry night, one of golden day, a sun-gold eye and a
     moon-silver eye, the scales of judgement floating overhead; the great seer opens a third eye on its brow */
  MODELS.libra = (k, t, o) => {
    const s = [1.12, 1.25, 1.4][k - 1], S = strikeOf(o.atk, o.atkBig), fawn = '#E2B074', fawnSh = '#B07A44', fawnHi = '#FFE0B0', cream = '#FFF4DE', gold = '#F2C65A', goldSh = '#B8862A', sun = '#FFB020', moon = '#8FCBFF', sapph = '#3A7AFF';
    const hb = 17 * s, body = [S.hit * 3, 0, hb], br = 15 * s, flap = Math.sin(t * 2.6) * 0.1 + S.hit * 0.4;
    if (k === 3) { glowAt([-4 * s, 0, 44 * s], 46 * s, '#FFE9A8', 0.4, true); fx(c => { const q = P([-6 * s, 0, 44 * s]); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = R.alpha * 0.8; c.strokeStyle = '#FFD36B'; c.lineWidth = Math.max(1.5, R.u * 2.2); c.beginPath(); c.arc(q[0], q[1], 26 * R.u * s, 0, TAU); c.stroke(); c.restore(); }, true); }
    // wings: night on one side, day on the other, opening wider as it grows
    const WS = [14, 24, 36][k - 1] * s, sp = [0.15, 0.6, 0.95][k - 1];
    wing([body[0] - 2 * s, -br * 0.75, hb + 6 * s], -1, WS, flap, sp, ['#2C3A84', '#1C2256', '#5266C8'], { n: 7, rows: 3, line: '#0E1236', z: 4 });
    wing([body[0] - 2 * s, br * 0.75, hb + 6 * s], 1, WS, flap, sp, ['#F6D592', '#FFF4DC', '#E9A84A'], { n: 7, rows: 3, line: '#7A5420', z: 4 });
    fx(c => { const R0 = mulberry32(11); for (let i = 0; i < 4 + k * 4; i++) { const q = P([body[0] - 6 * s - R0() * WS * 0.4, -br * 0.8 - R0() * WS * 0.7, hb + 2 * s + R0() * WS * 0.6]), a = 0.4 + 0.5 * Math.abs(Math.sin(t * 2 + i * 1.7)); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = R.alpha * a; blitSized(c, glowSprite('#BFD8FF'), q[0] - 3 * R.u, q[1] - 3 * R.u, 6 * R.u, 6 * R.u); c.restore(); } });
    // one soft round body, a pale barred chest, little orange feet
    ell(body, [br * 0.92, br, br], { col: fawn, shade: fawnSh, hi: fawnHi, line: '#6A4220', spec: 0.25 });
    ell(add(body, [br * 0.6, 0, -2 * s]), [br * 0.42, br * 0.66, br * 0.72], { col: cream, shade: '#EAD2B0', hi: '#FFFFFF', line: false, z: -1, inner: c => { c.strokeStyle = 'rgba(154,102,52,.5)'; c.lineWidth = Math.max(1, R.u * s); c.lineCap = 'round'; for (let row = 0; row < 4; row++) for (let j = -2; j <= 2; j++) { const q = P(add(body, [br * 0.95, (j * 3.6 + (row % 2) * 1.8) * s, -2 * s + (2 - row) * 3.5 * s])); c.beginPath(); c.moveTo(q[0] - 1.6 * R.u * s, q[1] - R.u * s); c.quadraticCurveTo(q[0], q[1] + 0.8 * R.u * s, q[0] + 1.6 * R.u * s, q[1] - R.u * s); c.stroke(); } } });
    [-1, 1].forEach(q => { for (let i = -1; i <= 1; i++) ell([body[0] + br * 0.55 + Math.abs(i) * -0.8, q * 5.5 * s + i * 1.5 * s, 1.4 * s], [2.6 * s, 1.2 * s, 1.2 * s], { col: '#F2A85A', shade: '#C87830', hi: '#FFD8A0', line: '#8A4A1A', yaw: i * 0.4 }); });
    // the head: tufted ears, the facial disc, the sun eye and the moon eye, a little hooked beak
    const hr = 13.5 * s, F = frame([body[0] + 2 * s, 0, hb + br * 1.08 + Math.sin(t * 1.6) * 0.6], Math.sin(t * 0.6) * 0.35 + Math.sin(t * 2.7) * 0.03, S.hit * 0.15, Math.sin(t * 0.8) * 0.12), at = F.at;
    ell(F.c, [hr * 0.88, hr * 1.02, hr * 0.92], { B: F.B, col: fawn, shade: fawnSh, hi: fawnHi, line: '#6A4220', spec: 0.25 });
    [-1, 1].forEach(q => { [[0, 1], [0.3, 0.78]].forEach(([da, kk]) => { const b = at(-hr * 0.1, q * hr * 0.55, hr * 0.7), tp2 = at(-hr * 0.2 - da * hr * 0.3, q * hr * (0.75 + da * 0.2), hr * (1.25 + (k === 3 ? 0.25 : 0)) * kk + hr * 0.2); blob([at(-hr * 0.1, q * hr * 0.35, hr * 0.75), tp2, at(-hr * 0.15, q * hr * 0.8, hr * 0.55)], { col: da ? fawn : fawnSh, shade: sh(fawnSh, -0.2), hi: fawnHi, line: '#6A4220', z: 1 + da * 0.2 }); }); });
    // the facial disc stands out from the head as a shallow dish, its fine feathers radiating from each eye
    const dc = at(hr * 0.5, 0, -hr * 0.02);
    ell(dc, [hr * 0.44, hr * 0.88, hr * 0.76], { B: F.B, col: '#FFF9EE', shade: '#EAD2B0', hi: '#FFFFFF', line: k === 3 ? '#C8962A' : '#B88A5A', lw: Math.max(1, R.u * (k === 3 ? 2 : 1.4)), d2: 0.22, spec: false });
    mark(at(hr * 0.93, 0, -hr * 0.02), F.B[0], hr * 0.8, (c, r) => { c.strokeStyle = 'rgba(160,110,60,.28)'; c.lineWidth = r * 0.03; [-1, 1].forEach(q => { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; c.beginPath(); c.moveTo(q * r * 0.46 + Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34); c.lineTo(q * r * 0.46 + Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); c.stroke(); } }); }, 0.2);
    [[-1, sun, '#4A2A10'], [1, moon, '#1A2A50']].forEach(([q, col, ln]) => { const ep = at(hr * 0.9, q * hr * 0.38, hr * 0.06); eye(ep, F.dir(0.9, q * 0.4, 0.05), 4.6 * s, { iris: col, blink: o.blink, irisR: 0.88, line: ln, look: [0.15, 0.1] }); if (k >= 2) glowAt(ep, 8 * s, col, 0.25 + k * 0.06); });
    // a cute little beak: a round little base and a short hook curling down
    { const bc = '#F2C26A', bs = '#C8903A', bh = '#FFF0C8', bl = '#6A4A1A';
      ell(at(hr * 0.96, 0, -hr * 0.16), [2.6 * s, 2.5 * s, 2.3 * s], { B: F.B, col: bc, shade: bs, hi: bh, line: bl, spec: 0.6, z: -1.2 });
      tube([at(hr * 1.02, 0, -hr * 0.14), at(hr * 1.16, 0, -hr * 0.2), at(hr * 1.18, 0, -hr * 0.34), at(hr * 1.11, 0, -hr * 0.43)], u => (2.3 - u * 1.7) * s, { col: bc, shade: bs, hi: bh, line: bl, z: -1.4 }); }
    [-1, 1].forEach(q => mark(at(hr * 0.78, q * hr * 0.64, -hr * 0.3), F.dir(0.75, q * 0.65, -0.2), 2.8 * s, (c, r) => { c.fillStyle = 'rgba(255,154,168,.55)'; c.beginPath(); c.ellipse(0, 0, r, r * 0.6, 0, 0, TAU); c.fill(); }));
    if (k >= 2) { const te = at(hr * 0.8, 0, hr * 0.56); eye(te, F.dir(0.8, 0, 0.55), 2.2 * s, { iris: sapph, blink: o.blink, tall: 1.5, irisR: 0.9, line: '#1A2A60' }); glowAt(te, 8 * s, '#7FB0FF', 0.6); }
    // the scales: a pendant on the owlet; floating over its head after, tipping, with the sun and the moon in the pans
    const pan = (c3, r, orb) => { fx(c => { const q = P(c3), rr = r * R.u; c.save(); c.globalAlpha = R.alpha; c.strokeStyle = gold; c.lineWidth = Math.max(0.8, R.u * 0.8); c.setLineDash([2 * R.u, 1.5 * R.u]); c.beginPath(); c.moveTo(q[0], q[1] - rr * 1.6); c.lineTo(q[0] - rr * 0.9, q[1]); c.moveTo(q[0], q[1] - rr * 1.6); c.lineTo(q[0] + rr * 0.9, q[1]); c.stroke(); c.setLineDash([]); c.fillStyle = gold; c.strokeStyle = INK; c.lineWidth = Math.max(1, R.u); c.beginPath(); c.moveTo(q[0] - rr, q[1]); c.quadraticCurveTo(q[0], q[1] + rr, q[0] + rr, q[1]); c.closePath(); c.fill(); c.stroke(); c.fillStyle = orb; c.beginPath(); c.arc(q[0], q[1] - rr * 0.35, rr * 0.42, 0, TAU); c.fill(); c.stroke(); c.restore(); }); glowAt(sub(c3, [0, 0, -r * 0.3]), r * 1.6, orb, 0.6); };
    if (k === 1) { const pc = [body[0] + br * 0.98, 0, hb + 2 * s]; pan(add(pc, [0, -4 * s, -2 * s]), 2.6 * s, sun); pan(add(pc, [0, 4 * s, -2 * s]), 2.6 * s, moon); }
    else { const tilt = Math.sin(t * 1.4) * (k === 3 ? 3 : 2.2) * s, X = (k === 3 ? 26 : 20) * s, top = F.c[2] + hr * 1.35 + (k === 3 ? 10 : 6) * s + Math.sin(t * 1.6) * 1.2, bc = [F.c[0] - 2 * s, 0, top];
      tube([add(bc, [0, -X, -tilt]), add(bc, [0, X, tilt])], u => 0.9 * s, { col: gold, shade: goldSh, hi: '#FFF0B0', line: INK, z: -10 }); sphere(add(bc, [0, 0, 1.5 * s]), 2.2 * s, { col: sapph, shade: '#1A4ACA', hi: '#C8DCFF', line: INK, spec: 0.9, z: -10 }); glowAt(bc, 8 * s, '#7FB0FF', 0.6);
      pan(add(bc, [0, -X, -tilt - 7 * s]), (k === 3 ? 6.5 : 5) * s, sun); pan(add(bc, [0, X, tilt - 7 * s]), (k === 3 ? 6.5 : 5) * s, moon); }
  };

  // an ellipsoid laid along a direction (fish bodies, plumes): a basis whose forward is dir
  function along(dir, up) { const F = norm(dir); let S2 = cross(up || [0, 0, 1], F); if (Math.hypot(...S2) < 1e-3) S2 = [0, 1, 0]; S2 = norm(S2); const U = cross(F, S2); return [F, S2, U]; }
  H.along = along;

  /* (v475 GM) Gabriel, The Sacred Oracle (Virgo), cel-shaded: the same design as its GPU model (02f8) for devices without one: a white and
     gold mechanical phoenix standing tall, its colossal wings raised, the Heart of Eden in its open chest (a gold heart frame round
     rose crystal, the masked Bound Oracle inside with its arms out to the frame, chained at the wrists), a crested head with pink eyes,
     gold talons, long pink ribbons sweeping out from the tail, a halo of twelve petal-feathers behind. Its pose comes from the fight
     (o.inst.gbS: wings, heart, oracle) or rest */
  MODELS.virgo = (k, t, o) => {
    const PZ = (o.inst && o.inst.gbS) || {}, s = [0.92, 0.97, 1.02][k - 1], br = Math.sin(t * 1.2), hv = (PZ.fly ? Math.min(1, PZ.fly) * 6 : 0) + br * 0.6;
    const PE = { col: '#FBF6F8', shade: '#D6C6D2', hi: '#FFFFFF', line: '#5A3A52' }, GD = { col: '#F0C566', shade: '#B9862C', hi: '#FFF1BC', line: '#6A4512' }, RG = { col: '#F2B49A', shade: '#C27E66', hi: '#FFE2D6', line: '#6A3A2A' };
    const PK = { col: '#FF9BD2', shade: '#D4569A', hi: '#FFE0F0', line: '#7A2452' }, QZ = { col: '#F7A6C8', shade: '#C4608E', hi: '#FFE6F2', line: '#8A3462' }, W = (st, x) => Object.assign({}, st, x);
    const hO = clamp01(PZ.heartOpen || 0), wsp = PZ.wing == null ? 0.85 : clamp01(PZ.wing), rise = clamp01(PZ.orRise || 0), hb = 44 * s + hv;
    const heartPath = (cx, cy, r) => g => { for (let i = 0; i <= 40; i++) { const tt = i / 40 * TAU, sn = Math.sin(tt), x = cx + 0.5 * sn * sn * sn * r, y = cy - (13 * Math.cos(tt) - 5 * Math.cos(2 * tt) - 2 * Math.cos(3 * tt) - Math.cos(4 * tt)) / 32 * 1.18 * r; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); };
    // the halo behind: a gold ring, an inner rose-gold ring, twelve petal-feathers each with a pink heart
    const hc = [-12 * s, 0, hb + 40 * s], HR = (k === 3 ? 30 : k === 2 ? 28 : 26) * s, spin = PZ.haloSpin != null ? PZ.haloSpin : t * 0.12;
    decal(hc, (c, p) => { const r = HR * R.u; c.lineWidth = Math.max(1, 2.4 * R.u); c.strokeStyle = '#E8B84E'; c.beginPath(); c.ellipse(p[0], p[1], r, r * 0.96, 0, 0, TAU); c.stroke(); c.lineWidth = Math.max(0.6, R.u); c.strokeStyle = '#FFE6A8'; c.beginPath(); c.ellipse(p[0], p[1], r * 0.9, r * 0.86, 0, 0, TAU); c.stroke(); if (k >= 2) { c.strokeStyle = 'rgba(242,180,154,.8)'; c.beginPath(); c.ellipse(p[0], p[1], r * 1.08, r * 1.04, 0, 0, TAU); c.stroke(); } }, 40);
    for (let i = 0; i < 12; i++) { const pp = PZ.petals && PZ.petals[i]; if (pp && ((pp.free != null && pp.free > 0.5) || (pp.home != null && pp.home < 0.5))) continue; const a = i / 12 * TAU + spin, d = [0, Math.sin(a), Math.cos(a)], b0 = add(hc, mul(d, HR * 1.02)), tp = add(hc, mul(d, HR * 1.02 + 13 * s)), sd = [0, Math.cos(a) * 3.4 * s, -Math.sin(a) * 3.4 * s];
      blob([b0, add(mix3(b0, tp, 0.45), sd), tp, sub(mix3(b0, tp, 0.45), sd)], W(PE, { z: 38, sharp: false, line: '#9A7032' }));
      mark(mix3(b0, tp, 0.33), [1, 0, 0], 2 * s, (c, r) => { c.fillStyle = '#FF6FB5'; c.beginPath(); heartPath(0, 0, r * 2)(c); c.fill(); c.strokeStyle = '#E8B84E'; c.lineWidth = r * 0.25; c.stroke(); }, 37); }
    glowAt(hc, HR * 0.9, '#FFB6DA', 0.18, true);
    // the ribbons: long pink silk sweeping out to both sides from the tail, heart pendants at their ends
    for (let i = 0; i < 2 + k; i++) { const q = i % 2 ? -1 : 1, j = i >> 1, b0 = [-6 * s, q * 3 * s, hb - 16 * s], L = (52 - j * 8) * s, wv = Math.sin(t * 1.4 + i) * 3 * s;
      const pts = []; for (let n = 0; n <= 10; n++) { const u = n / 10; pts.push(add(b0, [-12 * s * u, q * L * (0.6 * Math.sin(u * 2.3) + 0.3 * u), -L * 0.42 * u + L * 0.25 * u * u + Math.sin(u * 5 - t * 1.6 + i) * wv * u])); }
      tube(pts, u => (2.6 - 1.2 * u) * s, W(PK, { z: 6 + j, line: '#9A3A6A' })); if (!j) mark(pts[10], [1, 0, 0], 3 * s, (c, r) => { c.fillStyle = '#FF6FB5'; c.beginPath(); heartPath(0, 0, r * 2.2)(c); c.fill(); c.strokeStyle = '#F0C566'; c.lineWidth = r * 0.3; c.stroke(); }, 2); }
    // the tail feathers fanned down and back
    for (let i = 0; i < 5; i++) { const q = (i - 2) / 2, b0 = [-5 * s, q * 3 * s, hb - 14 * s], tp = add(b0, [-10 * s, q * 9 * s, -22 * s + Math.abs(q) * 5 * s]); blob([add(b0, [0, -2 * s, 0]), add(mix3(b0, tp, 0.5), [0, -2.2 * s, 0]), tp, add(mix3(b0, tp, 0.5), [0, 2.2 * s, 0]), add(b0, [0, 2 * s, 0])], W(PE, { z: 5 })); }
    // the wings: raised in a great V, white feather-blades with rose-crystal ones among them, a heart crystal at the wrist
    const fl = Math.sin(t * 2.2) * 0.08 * (PZ.fly ? 1 : 0.4), span = (k === 3 ? 76 : k === 2 ? 70 : 64) * s;
    [-1, 1].forEach(q => { const root = [-4 * s, q * 12 * s, hb + 16 * s], Wg = wing(root, q, span, fl, 0.35 + 0.65 * wsp, ['#FBF6F8', '#F7C3DC', '#FF9BD2'], { n: 11 + k, rows: k >= 2 ? 4 : 3, line: '#6A4A62', z: 8, armW: 3.4 * s, fw: 0.2 });
      for (const ni of [2, 4, 6]) { const nd = Wg.arm[ni]; mark(nd, [1, 0, 0.2], 3.4 * s, (c, r) => { c.fillStyle = '#FF6FB5'; c.beginPath(); heartPath(0, 0, r * 2)(c); c.fill(); c.strokeStyle = '#F0C566'; c.lineWidth = r * 0.28; c.stroke(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(-r * 0.3, -r * 0.35, r * 0.25, r * 0.15, -0.5, 0, TAU); c.fill(); }, -3);
      glowAt(nd, 6 * s, '#FF9BD2', 0.35); } });
    // the legs: feathered thighs, gold shanks, gold talons
    [-1, 1].forEach(q => { const hip = [0, q * 9 * s, hb - 14 * s]; ell(hip, [8.5 * s, 7.5 * s, 10 * s], W(PE, { z: 1 })); const ft = [2 * s, q * 8 * s, hv * 0.8 + 1];
      tube([add(hip, [0, 0, -6 * s]), [-2 * s, q * 9 * s, hb * 0.35], ft], u => (3.6 - 1.0 * u) * s, W(GD, {}));
      [-0.5, 0, 0.5].forEach(a => tube([ft, add(ft, [Math.cos(a) * 5 * s, q * Math.sin(a) * 4 * s, -1])], u => (1.2 - 0.6 * u) * s, W(GD, { z: -1 }))); });
    // the torso: white plumage round the heart chamber
    ell([-3 * s, 0, hb], [14 * s, 21 * s, 23 * s], W(PE, { spec: 0.5 }));
    [-1, 1].forEach(q => { for (let i = 0; i < 4; i++) { const b0 = [3 * s, q * (9 + i) * s, hb + (12 - i * 8) * s]; blob([b0, add(b0, [0, q * 5 * s, -4 * s]), add(b0, [0, q * 2 * s, -9 * s])], W(PE, { z: -2 })); } });
    // the Heart of Eden: the rose-crystal chamber, the oracle in it, the gold arches over it, the chains
    const HC = [11 * s, 0, hb + 2 * s], HW = 38 * s;
    decal(HC, (c, p) => { const r = HW * R.u, cy = p[1] - 3 * R.u * s; const g = c.createRadialGradient(p[0], cy, r * 0.05, p[0], cy, r * 0.7); g.addColorStop(0, '#FFD6EA'); g.addColorStop(0.45, '#F06AAE'); g.addColorStop(1, '#8A1E58'); c.fillStyle = g; c.beginPath(); heartPath(p[0], cy, r)(c); c.fill(); }, 1.5);
    glowAt(HC, 16 * s, '#FF6FB5', 0.5);
    const OC = [12 * s, 0, hb + rise * 46 * s], oz = 1.25 + rise * 0.3;
    const op = (f, sd, h) => add(OC, [f * oz, sd * oz, h * oz]);
    tube([op(0, 0, -15), op(0, 0, -6)], u => (2.2 + 1.2 * u) * s, W(RG, { z: -3 }));
    ell(op(0, 0, -1), [2 * s * oz, 3.6 * s * oz, 6 * s * oz], W(PE, { z: -3.2 }));
    const arm = [-1, 1].map(q => { const sh2 = op(0, q * 3.4, 3), wr = op(0.5, q * 11, 3.5 + Math.sin(t * 1.3 + q) * 0.4); tube([sh2, op(0.5, q * 7, 4), wr], u => (1.1 - 0.4 * u) * s, W(PE, { z: -3.4 })); tube([op(0.3, q * 9.8, 3.6), op(0.3, q * 10.4, 3.6)], () => 1.3 * s, W(GD, { z: -3.6 })); return wr; });
    ell(op(0, 0, 8.5), [2.4 * s * oz, 2.2 * s * oz, 2.8 * s * oz], W(PE, { z: -3.5, spec: 0.6 }));
    mark(op(2.2, 0, 8.6), [1, 0, 0], 1.6 * s, (c, r) => { c.fillStyle = '#FF5FA8'; c.fillRect(-r * 0.9, -r * 0.12, r * 1.8, r * 0.24); c.fillStyle = '#FF7EC0'; c.beginPath(); heartPath(0, -r * 0.8, r * 0.6)(c); c.fill(); }, -4);
    for (let i = 0; i < 5 + 2 * k; i++) { const a = (i / (4 + 2 * k) - 0.5) * 2.4, b0 = op(0, Math.sin(a) * 2, 10.4), tp = op(0, Math.sin(a) * 3.6, 13.4 - Math.abs(a) * 1.2); tube([b0, tp], u => (0.5 - 0.4 * u) * s, W(GD, { z: -3.6 })); }
    for (let i = 0; i < 2 + k; i++) { const q = i % 2 ? -1 : 1; tube([op(-1, q * 1.2, 9), op(-2, q * (5 + i), 2), op(-2, q * (7 + i * 1.5), -8)], u => (0.8 - 0.4 * u) * s, W(PK, { z: -2.5, line: '#9A3A6A' })); }
    decal(HC, (c, p) => { const r = HW * R.u, cy = p[1] - 3 * R.u * s, sp = hO * 8 * R.u * s; c.save(); c.lineJoin = 'round'; c.strokeStyle = '#6A4512'; c.lineWidth = Math.max(2, 3.6 * R.u); c.beginPath(); heartPath(p[0], cy - sp * 0.2, r * (1 + hO * 0.15))(c); c.stroke(); c.strokeStyle = '#F0C566'; c.lineWidth = Math.max(1.4, 2.4 * R.u); c.stroke(); c.strokeStyle = '#FFF1BC'; c.lineWidth = Math.max(0.5, 0.7 * R.u); c.stroke();
      c.strokeStyle = 'rgba(242,180,154,.9)'; c.lineWidth = Math.max(0.6, R.u); c.beginPath(); heartPath(p[0], cy, r * 0.88)(c); c.stroke(); c.restore(); }, -5);
    if (rise < 0.5) arm.forEach((wr, i) => { const q = i ? 1 : -1, an = [HC[0], q * 14 * s, hb + 6 * s]; const ch = []; for (let n = 0; n <= 6; n++) { const u = n / 6; ch.push(add(mix3(wr, an, u), [0, 0, -Math.sin(Math.PI * u) * 1.5 * s])); } tube(ch, () => 0.5 * s, W(GD, { z: -5.2 })); });
    // the neck and the crested head (white and gold armour, a hooked beak, pink eyes, a forehead heart)
    const nb = [-2 * s, 0, hb + 20 * s], F = frame([5 * s, 0, hb + 47 * s + Math.sin(t * 1.3) * 0.6], -0.6 + Math.sin(t * 0.7) * 0.15, 0.1 + Math.sin(t * 1.1) * 0.04, 0), at = F.at, hr = 10 * s;
    tube([nb, add(nb, [-4 * s, 0, 12 * s]), add(F.c, [-5 * s, 0, -4 * s]), F.c], u => (6.2 - 2.2 * u) * s, W(PE, { z: 0 }));
    for (let i = 0; i < 5 + k; i++) { const a = (i / (4 + k) - 0.5) * 1.3, b0 = at(-hr * 0.2, a * hr * 0.6, hr * 0.6), tp = add(b0, F.dir(-(14 + 4 * Math.cos(a * 2)) * s, a * 5 * s, (8 + 3 * Math.cos(a)) * s)); blob([b0, add(mix3(b0, tp, 0.5), F.dir(0, 0, 1.6 * s)), tp, add(mix3(b0, tp, 0.5), F.dir(0, 0, -1.4 * s))], W(i % 2 ? PE : W(PE, { col: '#FFE6F2' }), { z: 2, sharp: true })); }
    ell(F.c, [hr, hr * 0.8, hr * 0.85], W(PE, { B: F.B, spec: 0.6 }));
    blob([at(hr * 0.6, -hr * 0.35, hr * 0.15), at(hr * 2.2, 0, -hr * 0.1), at(hr * 2.0, 0, -hr * 0.75), at(hr * 0.6, hr * 0.35, -hr * 0.4), at(hr * 0.6, hr * 0.35, hr * 0.15)], W(GD, { B: F.B, z: -1 }));
    [-1, 1].forEach(q => { const ep = at(hr * 0.55, q * hr * 0.6, hr * 0.25); mark(ep, F.dir(0.5, q * 0.8, 0.1), 1.5 * s, (c, r) => { c.fillStyle = '#FF4FA0'; c.beginPath(); c.ellipse(0, 0, r * 1.3, r * 0.6, 0, 0, TAU); c.fill(); c.fillStyle = '#FFE6F3'; c.beginPath(); c.arc(-r * 0.3, -r * 0.15, r * 0.25, 0, TAU); c.fill(); }, -1.5); glowAt(ep, 3 * s, '#FF7EC0', 0.4); });
    mark(at(hr * 0.85, 0, hr * 0.6), F.dir(0.8, 0, 0.6), 1.8 * s, (c, r) => { c.fillStyle = '#FF6FB5'; c.beginPath(); heartPath(0, 0, r * 2)(c); c.fill(); c.strokeStyle = '#F0C566'; c.lineWidth = r * 0.3; c.stroke(); }, -1.6);
  };
  MODELS.virgo.yaw = 0.14;

  /* (v495 JM) Jörmungandr, The World Serpent (Aquarius), cel-shaded: the same design as its GPU model (02f9) for devices without one: a
     pearl serpent in a tall S-coil (gold rings at its vertebrae, a sapphire conduit along its side), the long mechanical skull with swept
     horns, crest blades and narrow sapphire eyes, the gold laurel round the sapphire reactor, eight wings in four pairs (Celestial up,
     Horizon wide, Abyssal down, Seraphic behind) of pearl blades tipped with sapphire, turbines at their roots, lanterns on chains. Its
     pose comes from the fight (o.inst.jmS: path, fly, wings, jaw, reactor, pressure) or rest */
  MODELS.aquarius = (k, t, o) => {
    const PZ = (o.inst && o.inst.jmS) || {}, s = [1, 1.03, 1.06][k - 1], G = 110 / 48 * (typeof JORM_GL !== 'undefined' ? JORM_GL.SCALE : 1.2) /* v496 JM: the 20% size increase, once (the constant lives in 02f9) */, br = Math.sin(t * 0.9), uT = (o.tile || R.u * 110 / 2.6) / R.u, prs = Math.max(0, Math.min(8, PZ.pressure || 0));
    const PE = { col: '#F4F7FC', shade: '#BCC8DA', hi: '#FFFFFF', line: '#26365A' }, GD = { col: '#E8BE62', shade: '#A97E2C', hi: '#FFF0B8', line: '#5A3C10' }, SAP = { col: '#4A9BFF', shade: '#1F4AB0', hi: '#CFEFFF', line: '#0B2050' }, W = (st, x) => Object.assign({}, st, x);
    const zl = (PZ.fly != null ? Math.max(14, PZ.fly * uT) : 30 * G) + br * 0.8 * G * 48 / 110 /* v496 JM: the breath scales with the model */, L0 = [-0.8 * G, 0, zl + 0.5 * G], RC = [1.75 * G, 0, zl - 0.3 * G], CB = [-1.05 * G, 0, zl - 4.1 * G];
    // the lower body: its own S-coil, or the fight's path (world tiles from the anchor -> model units for this view)
    const RK = [[0, 0, 0], [1.5, -3.5, -2], [3, -8.5, -4.2], [2.6, -11, -7.2], [0.5, -9, -10], [-1.5, -3, -11.4], [-1.2, 3.5, -12.4], [0.8, 9, -14.2], [2.6, 10.6, -17.2], [2.4, 7, -20.2], [1.2, 1, -21.6], [1.8, -4.5, -22], [3.4, -8, -20.6], [4.2, -9, -17.4]];   // (v495 JM pass 2: the GPU model's bolder S, two loops)
    const SPL = PZ.pathHead && typeof JORM_GL !== 'undefined' && JORM_GL.splitPath ? JORM_GL.splitPath(PZ) : null, PTH = SPL ? SPL.low : PZ.path;   // (v496 JM: a head-led path (api v3): the body from the chest on)
    const body = [], usePath = Array.isArray(PTH) && PTH.length > 2 && (PZ.pathMix || 0) > 0.5;
    if (usePath) { body.push(CB); for (let i = 1; i < PTH.length; i++) { const p = PTH[i], X = (p[0] || 0) * uT, Y = -(p[1] || 0) * uT * 1.6; body.push([X * R.sy - Y * R.cy, X * R.cy + Y * R.sy, Math.max(1, (p[2] || 0) * uT - 4 * G)]); } }
    else for (let i = 0; i <= 24; i++) { const u = i / 24, f = u * (RK.length - 1), j = Math.min(RK.length - 2, Math.floor(f)), v = f - j, a = RK[j], b = RK[j + 1], wv = Math.sin(u * 10 - t * 2) * 0.9 * u; body.push([CB[0] + (a[0] + (b[0] - a[0]) * v) * G, CB[1] + ((a[1] + (b[1] - a[1]) * v) * 1.2 + wv) * G, Math.max(1.5, CB[2] + (a[2] + (b[2] - a[2]) * v) * G)]); }
    const nb = body.length - 1, bw = u => 2.4 * G * s * (1 - 0.74 * Math.pow(u, 1.1)), bands = (seg, w0) => c => { const sp = seg.map(P); for (let i = 1; i < sp.length; i++) { const a = sp[i - 1], b = sp[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, wd = w0(i) * R.u;
      c.strokeStyle = 'rgba(232,190,98,.95)'; c.lineWidth = Math.max(0.8, R.u * 0.9); c.beginPath(); c.moveTo(b[0] - dy / l * wd, b[1] + dx / l * wd); c.lineTo(b[0] + dy / l * wd, b[1] - dx / l * wd); c.stroke();
      c.strokeStyle = 'rgba(70,170,255,.9)'; c.lineWidth = Math.max(0.8, R.u * 0.7); c.beginPath(); c.moveTo(a[0] + dy / l * wd * 0.55, a[1] - dx / l * wd * 0.55); c.lineTo(b[0] + dy / l * wd * 0.55, b[1] - dx / l * wd * 0.55); c.stroke(); } };
    for (let j = 0; j < 6; j++) { const a0 = Math.floor(j * nb / 6), a1 = Math.min(nb, Math.floor((j + 1) * nb / 6) + 1), seg = body.slice(a0, a1 + 1), w0 = i => bw((a0 + i) / nb); tube(seg, u => w0(u * (seg.length - 1)), W(PE, { d2: 0.35, inner: bands(seg, w0) })); }
    { const tp = body[nb], d = norm(sub(body[nb], body[nb - 1])); blob([add(tp, [0, 0, 1.2 * G]), add(tp, mul(d, 5 * G)), add(tp, [0, 0, -1.2 * G])], W(SAP, { z: -0.5, sharp: true })); }
    // the neck (a swan's S) and the head: the long skull, the jaw, horns, crest blades, narrow sapphire eyes
    const hd = PZ.head || {}, jaw = Math.max(0, Math.min(1, (PZ.jaw || 0) + (PZ.cry || 0) * 0.6)), NB = [-0.9 * G, 0, zl + 3.9 * G];
    const m2 = p => { const X = (p[0] || 0) * uT, Y = -(p[1] || 0) * uT * 1.6; return [X * R.sy - Y * R.cy, X * R.cy + Y * R.sy, (p[2] || 0) * uT - 4 * G]; }, HC0 = [3 * G, 0, zl + 14.5 * G + br * 0.4 * G * 48 / 110];
    const HC = SPL && SPL.neck.length > 1 ? (() => { const h = m2(SPL.neck[0]), c = m2(SPL.low[0]), u = Math.max(0, Math.min(1, PZ.pathMix || 0)); return HC0.map((v, q) => v + (h[q] + NB[q] - c[q] - v) * u); })() : HC0;   // (v496 JM: the head follows JA's head point, carried onto the chest top like the GPU model)
    const F = frame(HC, 0.62 + (hd.yaw || 0) + Math.sin(t * 0.5) * 0.12, -0.18 + (hd.pitch || 0), 0), at = F.at, hk = 1.6 * G * s;
    tube(bez3(NB, add(NB, [-1.4 * G, 0, 7 * G]), sub(F.c, F.dir(4.4 * G, 0, 1.2 * G)), F.c, 10), u => (1.8 - 0.45 * u) * G * s, W(PE, { z: 0.5, inner: bands(bez3(NB, add(NB, [-1.4 * G, 0, 7 * G]), sub(F.c, F.dir(4.4 * G, 0, 1.2 * G)), F.c, 10), i => (1.8 - 0.045 * i) * G * s) }));
    [-1, 1].forEach(q => { tube(bez3(at(0.2 * hk, q * 0.55 * hk, 0.9 * hk), at(-1.6 * hk, q * 0.9 * hk, 1.5 * hk), at(-3.2 * hk, q * 1.2 * hk, 2.4 * hk), at(-3.6 * hk, q * 1.3 * hk, 3.4 * hk), 6), u => (0.2 - 0.18 * u) * hk, W(PE, { z: 1, hi: '#FFFFFF' }));
      tube([at(0, q * 0.86 * hk, 0.1 * hk), at(-1.4 * hk, q * 1.3 * hk, -0.1 * hk), at(-2.3 * hk, q * 1.6 * hk, 0.5 * hk)], u => (0.14 - 0.12 * u) * hk, W(PE, { z: 1 })); });
    for (let i = 0; i < 3 + 2 * k; i++) { const u = i / (2 + 2 * k), b0 = at((2.2 - 3.1 * u) * hk, 0, (1.18 - 0.3 * u * u) * hk), tp = add(b0, F.dir(-(0.8 + 0.3 * u) * hk * (1 + Math.sin(Math.PI * u)), 0, (0.6 + 0.4 * (1 - u)) * hk * (1 + Math.sin(Math.PI * u)))); blob([add(b0, F.dir(0.3 * hk, 0, 0)), tp, add(b0, F.dir(-0.3 * hk, 0, 0))], W(PE, { z: 1.2, sharp: true, line: '#8A6A2A' })); }
    ell(at(0.75 * hk, 0, 0.4 * hk), [1.6 * hk, 1.0 * hk, 0.92 * hk], W(PE, { B: F.B, spec: 0.5 }));
    ell(at(3.9 * hk, 0, 0.2 * hk), [2.6 * hk, 0.72 * hk, 0.55 * hk], W(PE, { B: F.B, spec: 0.6, z: -0.6 }));
    const jb = at(0.6 * hk, 0, -0.5 * hk), jd = F.dir(Math.cos(jaw * 0.78), 0, -Math.sin(jaw * 0.78));
    blob([add(jb, F.dir(0, 0.8 * hk, 0)), add(jb, mul(jd, 5 * hk)), add(jb, F.dir(0, -0.8 * hk, 0)), add(jb, F.dir(0, 0, -0.5 * hk))], W(PE, { B: F.B, z: -0.4 }));
    if (jaw > 0.05) decal(at(3 * hk, 0, -0.45 * hk), (c, p) => { c.fillStyle = `rgba(80,190,255,${0.3 + 0.5 * (PZ.throat || 0)})`; c.beginPath(); c.ellipse(p[0], p[1], 1.6 * hk * R.u, 0.4 * hk * R.u * (0.4 + jaw), 0, 0, TAU); c.fill(); }, -0.5);
    [-1, 1].forEach(q => { const ep = at(3.0 * hk, q * 0.86 * hk, 0.62 * hk); mark(ep, F.dir(0.3, q * 1, 0.2), 0.32 * hk, (c, r) => { c.fillStyle = '#7FE0FF'; c.beginPath(); c.ellipse(0, 0, r * 1.8, r * 0.35, -0.12, 0, TAU); c.fill(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(r * 0.3, 0, r * 0.5, r * 0.15, 0, 0, TAU); c.fill(); }, -1.6); glowAt(ep, 0.8 * hk, '#4FC3FF', 0.45); });
    mark(at(2.55 * hk, 0, 1.12 * hk), F.dir(0.5, 0, 1), 0.22 * hk, (c, r) => { c.fillStyle = '#4A9BFF'; c.beginPath(); c.moveTo(0, -r * 1.3); c.lineTo(r, 0); c.lineTo(0, r * 1.3); c.lineTo(-r, 0); c.closePath(); c.fill(); c.strokeStyle = '#E8BE62'; c.lineWidth = r * 0.3; c.stroke(); }, -1.7);
    // the laurel round the reactor (two gold arches with leaves), the reactor (a sapphire sea in a gold cage), its glow
    const ro = Math.max(0, Math.min(1, PZ.reactorOpen || 0)), rr = 2.1 * G * s;
    decal(L0, (c, p) => { const rx = 5.6 * G * s * R.u, ry = 6.4 * G * s * R.u * 0.93; c.save(); c.lineCap = 'round';
      for (const q of [-1, 1]) { c.strokeStyle = '#5A3C10'; c.lineWidth = Math.max(2, 1.3 * R.u * G); c.beginPath(); c.ellipse(p[0], p[1], rx, ry, 0, Math.PI / 2 + q * 0.17, Math.PI / 2 + q * 2.75, q < 0); c.stroke(); c.strokeStyle = '#E8BE62'; c.lineWidth = Math.max(1.4, 0.9 * R.u * G); c.stroke();
        for (let i = 0; i < 5 + 2 * k; i++) { const a = Math.PI / 2 + q * (0.4 + i / (4 + 2 * k) * 2.2), x = p[0] + Math.cos(a) * rx, y = p[1] + Math.sin(a) * ry, tg = a - q * Math.PI / 2 * 0.8; c.fillStyle = i % 2 ? '#F4F7FC' : '#F0C566'; c.beginPath(); c.ellipse(x + Math.cos(tg) * 1.2 * R.u * G, y + Math.sin(tg) * 1.2 * R.u * G, 1.4 * R.u * G, 0.45 * R.u * G, tg, 0, TAU); c.fill(); } }
      c.restore(); }, 3);
    decal(RC, (c, p) => { const r = rr * R.u, g = c.createRadialGradient(p[0] - r * 0.2, p[1] - r * 0.25, r * 0.08, p[0], p[1], r); g.addColorStop(0, '#E6F8FF'); g.addColorStop(0.35, '#4FB8FF'); g.addColorStop(1, '#0B2A66'); c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1], r, 0, TAU); c.fill();
      c.strokeStyle = '#E8BE62'; c.lineWidth = Math.max(1, 0.5 * R.u * G); for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(p[0] + (i - 1) * r * ro * 0.6, p[1], r * Math.abs(Math.cos(i * 1.05 + t * 0.4)) + 0.5, r, 0, 0, TAU); c.stroke(); } c.beginPath(); c.ellipse(p[0], p[1], r * 1.04, r * 0.3, 0, 0, TAU); c.stroke(); }, -2);
    glowAt(RC, rr * 2.2, '#3FA8FF', 0.4 + prs * 0.04); if (PZ.nucleusRise) glowAt(add(RC, [0, 0, PZ.nucleusRise * uT]), rr * (PZ.nucleusScale || 1), '#BFEFFF', 0.6);
    // the eight wings: per pair its mount on the laurel, its sweep and elevation, its bones; pearl blades fanned from the trailing edge,
    // sapphire crystal blades at the tips; a turbine at the root (lit by the pressure), lanterns hung from the elbows
    const PR = [[0.92, 0, [7.2, 9.6, 8.4], [0.1, 0.98, 0.2, 0.66, 0.3, 0.34], [-0.25, 0.3, -1], 10], [0.3, 0, [7.4, 11, 9.6], [0.05, 0.3, 0.12, 0.08, 0.22, -0.1], [-0.25, 0.15, -1], 10], [-0.62, 0, [5.6, 7.6, 6.6], [0.12, -0.36, 0.2, -0.66, 0.3, -0.92], [-0.15, -0.15, -1], 7], [0.62, -2.8, [5.2, 7, 6.4], [0.45, 1.2, 0.55, 1.02, 0.65, 0.78], [-0.3, 1, -0.55], 6]];
    const sprA = PZ.wSpread, kL = 1 + 0.08 * (k - 1);
    PR.forEach(([a, bx, L, A, tr, nF], p) => [-1, 1].forEach(q => { const w = p * 2 + (q > 0 ? 0 : 1), sp = Math.max(0.15, Math.min(1, sprA && sprA[w] != null ? sprA[w] : 0.86)), fl = Math.sin(t * (1.4 + p * 0.3) + q * 0.3) * 0.06 * (p === 2 ? 0.5 : 1);
      const dirW = (sw, el) => norm([-Math.sin(sw) * Math.cos(el), q * Math.cos(sw) * Math.cos(el), Math.sin(el)]), root = add(L0, [bx * G, q * 6.4 * G * s * Math.cos(a), 7.4 * G * s * Math.sin(a)]);
      const d1 = dirW(A[0] + (1 - sp) * 0.9, A[1] + fl), d2 = dirW(A[2] + (1 - sp) * 1.5, A[3] + fl * 1.4 - (1 - sp) * 1.1), d3 = dirW(A[4] + (1 - sp) * 1.6, A[5] + fl * 1.8 - (1 - sp) * 1.4);
      const E = add(root, mul(d1, L[0] * G * kL)), Wr = add(E, mul(d2, L[1] * G * kL)), Tp = add(Wr, mul(d3, L[2] * G * kL * 0.75)), arm = [root, E, Wr, Tp], zz = (p === 3 ? 9 : 6) - p * 0.4;
      const nfe = nF + (k - 1) * 2, trl = [tr[0], q * tr[1], tr[2]];
      for (let i = 0; i < nfe; i++) { const u = i / (nfe - 1), f = u * 2.999, j = Math.floor(f), b0 = mix3(arm[j], arm[j + 1], f - j), bd = norm(sub(arm[j + 1], arm[j])), fan = (0.15 + 1.25 * Math.pow(u, 1.2)) * sp, dd = norm(add(mul(norm(sub(trl, mul(bd, dot(trl, bd)))), Math.cos(fan)), mul(bd, Math.sin(fan)))), Lf = (p === 2 ? 7 : p === 3 ? 6 : 9) * G * kL * (0.6 + 0.6 * u), tp = add(b0, mul(dd, Lf)), side = norm(cross(dd, [1, 0, 0])), wd = (1.3 + 0.3 * (1 - u)) * G;
        blob([add(b0, mul(side, wd)), add(mix3(b0, tp, 0.55), mul(side, wd * 1.1)), tp, sub(mix3(b0, tp, 0.55), mul(side, wd * 0.9)), sub(b0, mul(side, wd))], W(u > 0.62 ? SAP : PE, { z: zz + 0.3 - u * 0.2, line: u > 0.62 ? '#1F4AB0' : '#7A8AA8', lw: Math.max(0.8, R.u * 0.8) }));
        if (i % 2 === 0) blob([add(b0, mul(side, wd * 0.8)), add(b0, mul(dd, Lf * 0.45)), sub(b0, mul(side, wd * 0.8))], W(PE, { z: zz - 0.2, line: '#8A6A2A' })); }
      tube(arm, u => (0.75 - 0.35 * u) * G, W(PE, { z: zz - 0.6, line: '#5A3C10', inner: c => { const sp2 = arm.map(P); c.fillStyle = '#E8BE62'; for (let i = 1; i < 3; i++) { c.beginPath(); c.arc(sp2[i][0], sp2[i][1], 0.8 * G * R.u, 0, TAU); c.fill(); } } }));
      const lit = prs > p * 2 + (q > 0 ? 0 : 1) ? 1 : 0, ang = t * (1 + prs * 0.4) * q;
      decal(root, (c, pp) => { const r = (p === 3 ? 1.6 : 2.0) * G * s * R.u; c.fillStyle = '#5A3C10'; c.beginPath(); c.arc(pp[0], pp[1], r * 1.18, 0, TAU); c.fill(); c.fillStyle = '#E8BE62'; c.beginPath(); c.arc(pp[0], pp[1], r * 1.05, 0, TAU); c.fill(); c.fillStyle = '#26365A'; c.beginPath(); c.arc(pp[0], pp[1], r * 0.86, 0, TAU); c.fill();
        c.strokeStyle = '#D8E2F0'; c.lineWidth = Math.max(1, r * 0.14); for (let i = 0; i < 6; i++) { const b = ang + i / 6 * TAU; c.beginPath(); c.moveTo(pp[0] + Math.cos(b) * r * 0.3, pp[1] + Math.sin(b) * r * 0.3); c.lineTo(pp[0] + Math.cos(b + 0.5) * r * 0.8, pp[1] + Math.sin(b + 0.5) * r * 0.8); c.stroke(); }
        const g = c.createRadialGradient(pp[0], pp[1], 0, pp[0], pp[1], r * 0.36); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, lit ? '#4FC3FF' : '#2E6BD8'); c.fillStyle = g; c.beginPath(); c.arc(pp[0], pp[1], r * 0.34, 0, TAU); c.fill(); }, zz - 1);
      if (lit) glowAt(root, 3 * G, '#3FA8FF', 0.4);
      if (p === 1 || p === 2 || (k >= 2 && p === 0) || (k >= 3 && p === 3)) { const hk2 = add(E, [0, 0, -0.6 * G]), lb = add(hk2, [Math.sin(t * 1.1 + w) * 0.4 * G, 0, -3.5 * G]); tube([hk2, lb], () => 0.12 * G, W(GD, { z: zz - 1.2 }));
        decal(lb, (c, pp) => { const r = 0.9 * G * R.u; c.fillStyle = '#E8BE62'; c.fillRect(pp[0] - r * 0.6, pp[1], r * 1.2, r * 0.35); c.fillRect(pp[0] - r * 0.6, pp[1] + r * 2.1, r * 1.2, r * 0.35); const g = c.createLinearGradient(0, pp[1], 0, pp[1] + r * 2.4); g.addColorStop(0, '#CFEFFF'); g.addColorStop(1, '#2E6BD8'); c.fillStyle = g; c.fillRect(pp[0] - r * 0.4, pp[1] + r * 0.35, r * 0.8, r * 1.75); }, zz - 1.4);
        glowAt(add(lb, [0, 0, -1.2 * G]), 1.6 * G, '#3FA8FF', 0.35 * (0.5 + (PZ.lanternGlow == null ? 0.5 : PZ.lanternGlow))); } }));
  };
  MODELS.aquarius.yaw = 0.2;

  /* (v554 LM) Leviathan (Pisces), the cel fallback (no WebGL): the GPU model's silhouette in cel parts: a pearl-silver mechanical whale in
     ice-blue armour with gold rims, a big skull with an open jaw of icicle fangs, a glowing reactor on the flank, vertebra rings along the
     rear, crystal pectoral fins and raised V flukes; the Glacial Oracle on its back (a long robe, flowing white hair, arms spread) under a
     gold halo with snowflakes. The body waves (head leading), the fins scull, the jaw opens on a strike */
  MODELS.pisces = (k, t, o) => {
    const s = [0.92, 0.98, 1.04][k - 1], S = strikeOf(o.atk, o.atkBig), H0 = 30 * s, wv = t * 1.6, jaw = 0.18 + 0.1 * Math.sin(t * 0.9) * 0.3 + S.hit * 0.25;
    const PR = '#EEF4FB', PRs = '#AFC0DA', IC = '#BFE6FF', ICs = '#7FB4E6', GD = '#E8BE62', LN = '#33446E', CY = '#4FC3FF';
    const lift = f => (f < -6 ? Math.pow((-6 - f) / 30, 1.6) * 12 * s : 0) + Math.sin(wv + f * 0.09) * (f < 0 ? -f * 0.06 : 0.4) * s;
    const at = (f, sd, h) => [f * s, sd * s, H0 + h * s + lift(f)];
    const st = { col: PR, shade: PRs, hi: '#FFFFFF', line: LN };
    // the body: tail stock to chest, the rear's vertebra rings
    [[-30, 2.6, 2.8], [-24, 3.6, 3.8], [-17, 5.2, 5.6], [-9, 7.4, 7.8], [-1, 9.2, 9.6], [7, 10.2, 10.4]].forEach(([f, w, h], i) => ell(at(f, 0, 0), [5.2 * s, w * s, h * s], Object.assign({}, st, { col: i < 3 ? '#D9E3F0' : PR, spec: 0.5 })));
    for (let f = -27; f <= -11; f += 3.2) { const w = 2.8 + (f + 30) * 0.28; ell(at(f, 0, 0), [0.9 * s, w * 1.08 * s, w * 1.12 * s], { col: '#C9D3E2', shade: '#8D9BB4', line: GD, lw: Math.max(1, R.u * 1.3) }); }
    // the dorsal crystals and the flank's ice plates
    for (let f = -24; f <= 14; f += 3.4) { const hh = f < -10 ? 3.5 : 9.6, b = at(f, 0, hh); blob([add(b, [1.2 * s, 0, 0]), add(b, [-2.6 * s, 0, (f > 0 ? 4.5 : 3) * s]), add(b, [-1.6 * s, 0, 0])], { col: IC, shade: ICs, line: '#3A6AA0', sharp: true }); }
    [1, -1].forEach(q => { for (let f = -6; f <= 12; f += 5) blob([at(f - 2, q * 9.4, 3), at(f + 2.2, q * 9.6, 3.5), at(f + 2.2, q * 9.8, 7), at(f - 2, q * 9.3, 7.2)], { col: IC, shade: ICs, line: GD, lw: Math.max(1, R.u * 1.2) });
      // the glacial reactor
      decal(at(1, q * 10.2, -1), (c, pp) => { const r = 3.4 * s * R.u; c.fillStyle = GD; c.beginPath(); c.arc(pp[0], pp[1], r * 1.15, 0, TAU); c.fill(); c.fillStyle = '#1C2C5A'; c.beginPath(); c.arc(pp[0], pp[1], r * 0.92, 0, TAU); c.fill();
        const g = c.createRadialGradient(pp[0], pp[1], 0, pp[0], pp[1], r * 0.8); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.5, CY); g.addColorStop(1, 'rgba(79,195,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(pp[0], pp[1], r * 0.8, 0, TAU); c.fill(); }, 0.5);
      glowAt(at(1, q * 10.4, -1), 5 * s, CY, 0.3 + 0.15 * Math.sin(t * 3)); });
    // the skull and the jaw, the icicle fangs
    const hd = at(17, 0, 1.5); ell(hd, [9 * s, 9.6 * s, 8.6 * s], Object.assign({}, st, { spec: 0.6 }));
    blob([at(10, 9.4, 4), at(24, 7, 3.5), at(25, 7.2, 7), at(11, 9.8, 8)], { col: IC, shade: ICs, line: GD });
    blob([at(10, -9.4, 4), at(24, -7, 3.5), at(25, -7.2, 7), at(11, -9.8, 8)], { col: IC, shade: ICs, line: GD });
    const jh = at(10, 0, -4), jt = add(jh, [15 * s, 0, -15 * s * jaw]);
    ell(mix3(jh, jt, 0.5), [8.4 * s, 8.2 * s, 2.8 * s], Object.assign({}, st, { pitch: -Math.atan2(15 * jaw, 15) }));
    [1, -1].forEach(q => { for (let f = 12; f <= 25; f += 2.2) { const b = at(f, q * (8.4 - (f - 12) * 0.25), -3.5), L = (f % 4.4 < 2.2 ? 6 : 3.6) * s; blob([add(b, [-0.7 * s, 0, 0]), add(b, [0.7 * s, 0, 0]), add(b, [0, 0, -L])], { col: '#F2FBFF', shade: IC, line: '#5A8AC0', sharp: true }); } });
    [1, -1].forEach(q => decal(at(20, q * 8.2, 3.4), (c, pp) => { const r = 1.3 * s * R.u; c.fillStyle = GD; c.beginPath(); c.arc(pp[0], pp[1], r * 1.3, 0, TAU); c.fill(); c.fillStyle = '#DFFBFF'; c.beginPath(); c.arc(pp[0], pp[1], r, 0, TAU); c.fill(); }, 0.6));
    // the crystal pectoral fins (sculling) and the raised V flukes
    [1, -1].forEach(q => { const sw = Math.sin(t * 1.8 + (q > 0 ? 0 : 0.5)) * 0.25, r0 = at(9, q * 8, -5);
      blob([r0, at(4, q * (18 + sw * 6), -16 + sw * 6), at(-4, q * (21 + sw * 6), -20 + sw * 8), at(-3, q * 12, -10), at(3, q * 8, -6)], { col: IC, shade: ICs, hi: '#FFFFFF', line: '#3A6AA0', alpha: 0.95 });
      const tb = at(-31, 0, 0); blob([tb, at(-38, q * 9, 9), at(-44, q * 12, 12), at(-40, q * 4, 4)], { col: IC, shade: ICs, hi: '#FFFFFF', line: GD, lw: Math.max(1, R.u * 1.2) });
      glowAt(at(-33, q * 2.5, 2), 2.4 * s, CY, 0.35); });
    // the Glacial Oracle on its back: a long robe trailing back, the body, arms spread, head, flowing white hair, the halo and its flakes
    const ob = at(3, 0, 10), sg = Math.sin(t * 1.5) * 0.3, ar = 0.35 + S.wind * 0.4 + 0.08 * Math.sin(t * 0.8);
    blob([add(ob, [3 * s, 3.4 * s, 4 * s]), add(ob, [3.6 * s, 5.2 * s, -0.5 * s]), add(ob, [-11 * s, 4.2 * s, -1.4 * s]), add(ob, [-12 * s, -4.2 * s, -1.4 * s]), add(ob, [3.6 * s, -5.2 * s, -0.5 * s]), add(ob, [3 * s, -3.4 * s, 4 * s])], { col: '#F6FAFF', shade: '#C2D2EA', line: GD, lw: Math.max(1, R.u * 1.2) });
    tube([add(ob, [0, 0, 3 * s]), add(ob, [0.3 * s, 0, 10 * s])], u => (1.6 - 0.4 * u) * s, { col: PR, shade: PRs, line: LN });
    const sh0 = add(ob, [0.3 * s, 0, 9.4 * s]); [1, -1].forEach(q => { const el = add(sh0, [0.8 * s, q * 4.5 * s, (ar * 3 - 0.5) * s]), wr = add(el, [1.2 * s, q * 4 * s, (ar * 4 + sg) * s]);
      tube([add(sh0, [0, q * 1.4 * s, 0]), el, wr], u => (0.55 - 0.2 * u) * s, { col: PR, shade: PRs, line: LN }); glowAt(wr, 1.4 * s, CY, 0.4); });
    tube([add(ob, [-0.6 * s, 0, 12.6 * s]), add(ob, [-2.6 * s, 0, 8 * s]), add(ob, [-4.6 * s, 0, 3 * s + Math.sin(t * 1.7) * 0.5 * s]), add(ob, [-7 * s, 0, 0.5 * s])], u => (1.5 + 0.6 * Math.sin(u * 3)) * s, { col: '#F4F8FF', shade: '#BFCDE4', line: '#7A8AAE', z: -0.6 });
    const hp = add(ob, [0.4 * s, 0, 12.4 * s]); ell(hp, [1.5 * s, 1.4 * s, 1.8 * s], { col: '#F8FBFF', shade: '#C8D4E8', line: LN });
    blob([add(hp, [0.3 * s, -0.4 * s, 1.4 * s]), add(hp, [0.1 * s, 0, 5.4 * s]), add(hp, [0.3 * s, 0.4 * s, 1.4 * s])], { col: IC, shade: ICs, line: '#3A6AA0', sharp: true });
    decal(add(hp, [-1.4 * s, 0, 0.6 * s]), (c, pp) => { const r = 4.6 * s * R.u, a = t * 0.3; c.save(); c.strokeStyle = GD; c.lineWidth = Math.max(1.2, R.u * 1.6); c.beginPath(); c.ellipse(pp[0], pp[1], r * 0.4, r, 0, 0, TAU); c.stroke();
      c.strokeStyle = '#DFF4FF'; c.lineWidth = Math.max(1, R.u); for (let i = 0; i < 4; i++) { const b = a + i / 4 * TAU, x = pp[0] + Math.cos(b) * r * 0.4, y = pp[1] + Math.sin(b) * r, f = r * 0.16; for (let j = 0; j < 3; j++) { const d = j / 3 * Math.PI; c.beginPath(); c.moveTo(x - Math.cos(d) * f, y - Math.sin(d) * f); c.lineTo(x + Math.cos(d) * f, y + Math.sin(d) * f); c.stroke(); } } c.restore(); }, -1);
    glowAt(hp, 6 * s, '#BFE6FF', 0.22, true);
  };
  MODELS.pisces.yaw = 1.2;   // (v554 LM: the whale seen from its side, three-quarter)

  return { has, draw, MODELS, H };
})();
