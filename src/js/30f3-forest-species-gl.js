/* ---------- Ancient Forest: the seven ordinary species as modelled creatures (FA-mons) ----------
   Brinebuck (and its calves), Saltstilt, Lockclaw, Capback, Reedvolt, Veilwing, Cinderquill: each an original model after the
   user's paintings, posed for every moment of its life and rendered ONCE a picture on the GPU, as Rift 13's broods are
   (20zzm6): a body on screen costs the one drawImage it always cost. Rules, hit areas and timings are 30f2's; nothing here moves
   a body or strikes a blow.
   THE BODIES are skins, not joined balls: `loft` runs a smooth tube of ellipses along a posed spine (rump to skull in one piece;
   legs from hip to pastern through their joints), rebuilt for every picture; what is stiff (heads, antlers, shells, claws, caps,
   feet) is built once. Vertex layout as GLM's builder: aA = (material, e, a). On a loft e runs along it (0..1) and a around it
   (0 and 1 the underside, 0.5 the back); on a sheet e runs from its root to its tip, a across it. Patterns are painted in (e, a),
   so they stay on the skin whatever the pose.
   MATERIALS 120..159: `GLSL` below, one block for the forest's own program (never the shared GLM shader).
   PICTURES: key = species, form, size, coat, facing (8), action, step. Held in this file, not in DunArt.monCache; a cap in bytes, the
   ones unused longest let go; everything freed when the visit ends. A picture not made yet: the nearest one held stands in. */
const AF_SPECIES_GL = (() => {
  const PI = Math.PI, TAU = PI * 2, GY = 0.72, ZK = 0.695, abs = Math.abs, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, hyp = Math.hypot;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => hyp(a[0], a[1], a[2]);
  const nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix3 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  const lerp = (a, b, u) => a + (b - a) * u, cl = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const M3 = (x, y, z) => ({ x, y, z }), I3 = M3([1, 0, 0], [0, 1, 0], [0, 0, 1]), mv = (M, v) => [M.x[0] * v[0] + M.y[0] * v[1] + M.z[0] * v[2], M.x[1] * v[0] + M.y[1] * v[1] + M.z[1] * v[2], M.x[2] * v[0] + M.y[2] * v[1] + M.z[2] * v[2]], mm = (A, B) => M3(mv(A, B.x), mv(A, B.y), mv(A, B.z));
  const rx = a => { const c = cos(a), s = sin(a); return M3([1, 0, 0], [0, c, s], [0, -s, c]); }, ry = a => { const c = cos(a), s = sin(a); return M3([c, 0, -s], [0, 1, 0], [s, 0, c]); }, rz = a => { const c = cos(a), s = sin(a); return M3([c, s, 0], [-s, c, 0], [0, 0, 1]); };   /* (ry > 0: the nose goes down) */
  const fr = (xd, zh) => { const x = nrm(xd); let y = crs(zh || [0, 0, 1], x); if (len(y) < 1e-5) y = crs([1, 0, 0.01], x); y = nrm(y); return M3(x, y, crs(x, y)); };
  const rng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  /* a smooth curve through points (any dimension) */
  const spl = (P, t) => { const n = P.length - 1, x = cl(t, 0, 1) * n, i = min(n - 1, Math.floor(x)), f = x - i, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(n, i + 2)], f2 = f * f, f3 = f2 * f, o = []; for (let k = 0; k < b.length; k++) o.push(0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f3)); return o; };
  /* the skin: ellipses [half width, up, down] along a spine; the up direction carried along it. o: n rings, seg round, up, ez (rounder ends) */
  function loft(B, q, S, R, m, o) { o = o || {}; const n = max(3, Math.round((o.n || 12) * q)), sg = max(5, Math.round((o.seg || 12) * q)), F = []; let U = nrm(o.up || [0, 0, 1]);
    for (let i = 0; i <= n; i++) { let t = i / n; if (o.ez) t = lerp(t, 0.5 - 0.5 * cos(PI * t), o.ez); const p = spl(S, t), d = nrm(sub(spl(S, min(1, t + 0.02)), spl(S, max(0, t - 0.02)))); U = nrm(sub(U, mul(d, dot(U, d)))); const r = spl(R, t); F.push([p, crs(d, U), U, r.map(v => max(0.003, v)), t]); }
    B.surf((u, v) => { const f = F[Math.round(u * n)], a = -PI / 2 + v * TAU, c = cos(a) * f[3][0], s = sin(a), h = s * (s > 0 ? f[3][1] : f[3][2] == null ? f[3][1] : f[3][2]), k = o.bump ? 1 + o.bump(f[4], v) : 1; return [f[0][0] + (f[1][0] * c + f[2][0] * h) * k, f[0][1] + (f[1][1] * c + f[2][1] * h) * k, f[0][2] + (f[1][2] * c + f[2][2] * h) * k]; }, n, sg, () => m, { e: u => F[Math.round(u * n)][4], a: (u, v) => v });
    return B; }
  const limb = (B, q, S, rs, m, o) => loft(B, q, S, rs.map(r => [r, r, r]), m, Object.assign({ n: 7, seg: 8 }, o));
  /* a blade (leaf, feather, petal, lock of fur): x along, y across, z its face; cup, curl (at the tip), keel */
  const SH = { leaf: u => Math.pow(sin(PI * Math.pow(u, 0.75)), 0.9), petal: u => Math.pow(sin(PI * Math.pow(u, 0.5)), 0.6), lock: u => Math.pow(1 - u, 0.8) * (0.55 + 0.45 * min(1, u * 5)), quill: u => Math.pow(1 - u, 0.6) * min(1, 0.35 + u * 4), plume: u => min(1, 0.3 + u * 3.5) * Math.pow(max(0, 1 - u * u * u), 0.6) };
  function sheet(B, q, L, w, m, o) { o = o || {}; const f = SH[o.s || 'leaf'], nu = max(3, Math.round((o.nu || 6) * q)), nv = max(2, 2 * Math.round((o.nv || 4) * q / 2)), cup = o.cup || 0, curl = o.curl || 0, side = o.side || 0, kl = o.keel || 0;
    return B.surf((u, v) => { const s = v * 2 - 1, W = w * max(o.min == null ? 0.03 : o.min, f(u)); return [u * L * (1 - 0.25 * curl * curl * u), s * W + side * u * u * L, cup * s * s * W + curl * u * u * L + kl * (1 - abs(s)) * W]; }, nu, nv, () => m, { e: u => u, a: (u, v) => v }); }
  const inF = (B, o, R, fn) => { B.push(R.x, R.y, R.z, o); fn(B); B.pop(); return B; };
  const lock = (B, q, p, d, up, L, w, m, o) => inF(B, p, fr(d, up), () => sheet(B, q, L, w, m, Object.assign({ s: 'lock', nu: 4, nv: 2, keel: 0.5, curl: 0.15 }, o)));
  /* an eye: a dome that looks along d; e = 0 the pupil .. 1 the rim, a = its colour's number / 8 */
  function eye(B, q, p, d, r, col) { return inF(B, p, fr(d), () => B.surf((u, v) => { const a = u * TAU, t = v * 1.75; return [cos(t) * r * 0.8, sin(t) * cos(a) * r, sin(t) * sin(a) * r]; }, max(8, Math.round(12 * q)), max(4, Math.round(6 * q)), () => 125, { e: (u, v) => v, a: () => col / 8 })); }
  /* the joint between a and f for two bones, bent toward b */
  function joint(a, f, l1, l2, b) { const d = sub(f, a), D = cl(len(d), 1e-3, l1 + l2 - 1e-3), u = nrm(d), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(max(0, l1 * l1 - x * x)); const c = nrm(sub(b, mul(u, dot(b, u)))); return add(a, add(mul(u, x), mul(c, h))); }
  const P = (part, o, R, ex) => Object.assign({ part, o, R: R || I3 }, ex);

  /* ======================= the materials (one block, ids 120..159) ======================= */
  const GLSL = `
/* AF species 120..159. In: fmId, fmE, fmA (the vertex layout above), fmL / fmNL (place and normal in the part), the world normal n.
   Out: albedo, emission, gloss (0 fur .. 1 wet), fuzz (a soft rim), thru (light through it). */
float fmh(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float fmn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fmh(i), fmh(i + vec2(1.0, 0.0)), f.x), mix(fmh(i + vec2(0.0, 1.0)), fmh(i + vec2(1.0, 1.0)), f.x), f.y); }
float fmf(vec2 p){ return fmn(p) * 0.6 + fmn(p * 2.1 + 7.3) * 0.28 + fmn(p * 4.3 + 1.7) * 0.12; }
vec2 fmc(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = vec2(fmh(i + g), fmh(i + g + 17.7)) * 0.8 + 0.1; float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return vec2(a, b - a); }
void fmMat(float idf, float e, float a, vec3 L, vec3 NL, float glow, float var, inout vec3 n, out vec3 al, out vec3 em, out float gl, out float fz, out float th){
  int id = int(floor(idf + 0.001)); float sb = floor(fract(idf + 0.001) * 10.0 + 0.5), h = 1.0 - abs(2.0 * a - 1.0);
  al = vec3(0.6); em = vec3(0.0); gl = 0.15; fz = 0.0; th = 0.0;
  /* strands of a coat: long along e, thin around */
  float st = fmn(vec2(e * 9.0 + fmn(vec2(a * 30.0, e * 6.0)), a * 64.0)), cp = fmn(vec2(e * 7.0 + 3.0, a * 22.0 + e * 5.0));
  if (id == 120) {   /* Brinebuck's coat: salt white, a sea green mantle that breaks up down its sides. .0 body, .1 head, .2 leg, .3 calf's body */
    vec3 wh = mix(vec3(0.60, 0.57, 0.49), vec3(0.90, 0.87, 0.80), st * 0.65 + cp * 0.35), gr = mix(vec3(0.045, 0.27, 0.25), vec3(0.13, 0.50, 0.44), st * 0.65 + cp * 0.35); gr = mix(gr, gr * vec3(0.85, 1.12, 1.25), var);
    float ed = sb == 1.0 ? 0.60 + 0.20 * sin(e * 7.0 - 0.6) + 0.35 * smoothstep(0.62, 0.8, e) : sb == 2.0 ? 1.4 - 1.9 * (1.0 - e) : 0.42 + 0.20 * fmf(vec2(e * 9.0, a * 5.0));
    float k = smoothstep(ed - 0.05, ed + 0.05, h + 0.12 * (st - 0.5));
    float vein = smoothstep(0.05, 0.0, abs(fmf(vec2(e * 11.0 + 5.0, a * 9.0)) - 0.5)) * smoothstep(0.3, 0.7, h);   /* salt cracks through the green */
    if (sb == 3.0) vein = max(vein, smoothstep(0.24, 0.17, fmc(vec2(e * 15.0, a * 13.0)).x) * step(0.45, h));   /* a calf's spots */
    al = mix(wh, gr, k * (1.0 - vein * 0.85)); fz = 0.5; }
  else if (id == 121) {   /* locks of fur: root to tip. .0 white, .1 green to white, .2 dark hide, .3 rust, .4 otter, .5 cream */
    vec3 c0 = vec3(0.58, 0.55, 0.48), c1 = vec3(0.93, 0.91, 0.85); if (sb == 1.0) { c0 = vec3(0.06, 0.33, 0.30); c1 = vec3(0.92, 0.95, 0.88); } else if (sb == 2.0) { c0 = vec3(0.09, 0.075, 0.07); c1 = vec3(0.30, 0.25, 0.22); } else if (sb == 3.0) { c0 = vec3(0.27, 0.065, 0.035); c1 = vec3(0.72, 0.24, 0.10); } else if (sb == 4.0) { c0 = vec3(0.10, 0.055, 0.04); c1 = vec3(0.36, 0.20, 0.13); } else if (sb == 5.0) { c0 = vec3(0.74, 0.62, 0.46); c1 = vec3(0.97, 0.90, 0.76); }
    al = mix(c0, c1, smoothstep(0.15, 0.8, e + 0.25 * (fmn(vec2(e * 4.0, a * 14.0)) - 0.5))) * (0.8 + 0.3 * fmn(vec2(e * 3.0, a * 11.0))); fz = 0.5; th = 0.25; }
  else if (id == 122) {   /* coral: polyps, paler growing tips (e = 1) */
    vec2 c = fmc(vec2(e * 13.0, a * 7.0)); al = mix(vec3(0.62, 0.05, 0.05), vec3(0.93, 0.24, 0.17), smoothstep(0.1, 0.55, c.x) * 0.55 + e * 0.35); al = mix(al, vec3(1.0, 0.72, 0.60), smoothstep(0.17, 0.08, c.x) * 0.75 + smoothstep(0.86, 1.0, e) * 0.35); gl = 0.55; th = 0.35;
    em = vec3(1.0, 0.62, 0.22) * glow * smoothstep(0.45, 1.0, e) * 0.55; }
  else if (id == 123) {   /* mother of pearl */
    float t = dot(n, vec3(0.3, 0.5, 0.8)) * 2.2 + fmf(L.xy * 9.0) * 1.2; al = vec3(0.66, 0.64, 0.64) + 0.17 * cos(6.283 * (t + vec3(0.0, 0.33, 0.62))); al *= 0.86 + 0.14 * smoothstep(0.0, 0.25, abs(fract(length(L.xy) * 16.0) - 0.5)); gl = 0.95; }
  else if (id == 124) { al = mix(vec3(0.05, 0.045, 0.05), vec3(0.20, 0.17, 0.16), fmn(vec2(e * 14.0, a * 6.0)) * 0.6 + smoothstep(0.6, 1.0, e) * 0.3); gl = 0.7; if (sb == 1.0) { al = mix(vec3(0.42, 0.33, 0.25), vec3(0.90, 0.82, 0.68), smoothstep(0.0, 0.7, e)); gl = 0.55; } }   /* hoof and claw; .1 a pale nail */
  else if (id == 125) {   /* an eye. a * 8 = 0 amber, 1 gold on black, 2 copper, 3 olive cat, 4 ember, 5 shut */
    float c = floor(a * 8.0 + 0.5); vec3 ir = c == 0.0 ? vec3(0.95, 0.58, 0.10) : c == 1.0 ? vec3(1.0, 0.78, 0.12) : c == 2.0 ? vec3(0.85, 0.36, 0.10) : c == 3.0 ? vec3(0.72, 0.66, 0.16) : vec3(1.0, 0.42, 0.06);
    float pu = c == 3.0 ? 0.0 : 0.30; al = mix(vec3(0.012, 0.01, 0.014), ir * (0.75 + 0.5 * (1.0 - e)), smoothstep(pu, pu + 0.07, e)); if (c == 3.0) al = mix(ir * (1.1 - 0.4 * e), vec3(0.012), smoothstep(0.11, 0.06, abs(NL.y)));
    al = mix(al, vec3(0.02, 0.016, 0.02), smoothstep(0.62, 0.72, e)); em = ir * 0.30 * smoothstep(pu, pu + 0.1, e) * smoothstep(0.72, 0.6, e); gl = 1.6; }
  else if (id == 126) {   /* Saltstilt's feathers: navy vanes, barbs, a pale shaft, amber tips. .0 flight, .1 body coat, .2 crest, .3 amber throat, .4 white breast */
    float sh = smoothstep(0.10, 0.02, abs(a - 0.5)), bb = fmn(vec2(e * 26.0 + abs(a - 0.5) * 22.0, a * 3.0)); vec3 nv = mix(vec3(0.035, 0.06, 0.17), vec3(0.13, 0.23, 0.50), bb * 0.6 + 0.25 + 0.2 * e), or = mix(vec3(0.80, 0.33, 0.05), vec3(1.0, 0.66, 0.22), bb);
    nv = mix(nv, nv * vec3(0.8, 1.15, 1.15), var);
    if (sb == 1.0) { float r1 = fmc(vec2(e * 17.0, a * 15.0)).x; al = mix(vec3(0.05, 0.085, 0.22), vec3(0.17, 0.28, 0.55), smoothstep(0.55, 0.1, r1)); vec3 wh = mix(vec3(0.72, 0.68, 0.60), vec3(0.96, 0.93, 0.86), smoothstep(0.6, 0.1, r1)); al = mix(wh, al, smoothstep(0.30, 0.42, h + 0.15 * (cp - 0.5))); }
    else if (sb == 3.0) al = mix(or, vec3(0.97, 0.90, 0.76), smoothstep(0.45, 0.25, h)); else if (sb == 4.0) al = mix(vec3(0.74, 0.70, 0.62), vec3(0.97, 0.94, 0.87), bb);
    else { al = mix(nv, or, smoothstep(0.60, 0.92, e + 0.18 * (bb - 0.5) + (sb == 2.0 ? 0.0 : -0.04))); al = mix(al, al * 1.5 + 0.05, sh * 0.6); al *= 0.72 + 0.28 * smoothstep(0.0, 0.16, min(a, 1.0 - a)); }
    fz = 0.35; gl = 0.25; th = 0.2; }
  else if (id == 127) {   /* the blade of a bill: rose to orange, a pale cutting edge. .1 the scaled leg */
    if (sb == 1.0) { float r1 = abs(fract(e * 22.0) - 0.5); al = mix(vec3(0.075, 0.08, 0.12), vec3(0.22, 0.23, 0.32), smoothstep(0.05, 0.3, r1)); gl = 0.45; }
    else { al = mix(vec3(0.93, 0.36, 0.30), vec3(1.0, 0.52, 0.12), smoothstep(0.1, 0.8, e)); al = mix(al, vec3(1.0, 0.86, 0.62), smoothstep(0.30, 0.05, h) * 0.8); al *= 0.8 + 0.2 * fmn(vec2(e * 5.0, a * 30.0)); gl = 0.9; em = vec3(1.0, 0.75, 0.4) * glow * 0.35 * smoothstep(0.3, 1.0, e); } }
  else if (id == 128) {   /* a gem. .0 aqua, .1 amber, .2 gold bolt */
    vec3 c = sb == 0.0 ? vec3(0.16, 0.80, 0.66) : sb == 1.0 ? vec3(1.0, 0.66, 0.20) : vec3(1.0, 0.80, 0.16); float f = pow(1.0 - abs(n.z), 2.0); al = c * (0.45 + 0.5 * (1.0 - a)) + 0.25 * smoothstep(0.75, 1.0, e); em = c * (0.18 + 0.75 * glow) * (0.5 + 0.5 * f + 0.4 * smoothstep(0.7, 1.0, e)); gl = 1.3; }
  else if (id == 129) {   /* Lockclaw's own shell: brick red, cream where it is soft. .0 plate, .1 leg (e along), .2 cream joint */
    float sp = fmc(vec2(e * 9.0, a * 9.0) + L.xy * 5.0).x, m1 = fmf(L.xy * 6.0 + L.z * 4.0); vec3 rd = mix(vec3(0.40, 0.07, 0.045), vec3(0.80, 0.25, 0.13), m1); rd = mix(rd, rd * vec3(0.95, 1.25, 1.2), var); vec3 cr = mix(vec3(0.75, 0.52, 0.36), vec3(0.96, 0.82, 0.62), m1);
    al = mix(rd, cr, smoothstep(0.22, 0.10, sp) * 0.5); if (sb == 1.0) al = mix(mix(cr, al, smoothstep(0.0, 0.22, e)), rd * 0.45, smoothstep(0.72, 1.0, e)); if (sb == 0.0) al = mix(cr, al, smoothstep(-0.6, -0.1, NL.z)); if (sb == 2.0) al = cr; gl = 0.6; }
  else if (id == 130) {   /* basalt: a column's cut faces, worn pale edges (e), hairline cracks, lichen on top; .1 the claw's plates with an aqua seam */
    vec2 q = vec2(L.x * 5.0 + L.y * 5.0, L.z * 4.0); float m1 = fmf(q * 1.3), ck = fmc(q * 0.9 + 3.0).y; al = mix(vec3(0.045, 0.048, 0.062), vec3(0.15, 0.15, 0.17), m1); al = mix(al, vec3(0.42, 0.41, 0.41), smoothstep(0.86, 1.0, e) * (0.25 + 0.6 * fmn(q * 7.0))); al *= 0.85 + 0.35 * abs(NL.x); al *= 0.7 + 0.3 * smoothstep(0.0, 0.07, ck);
    if (sb == 0.0) { float li = smoothstep(0.62, 0.72, fmf(L.xy * 9.0 + 9.0)) * smoothstep(0.5, 0.95, NL.z); al = mix(al, vec3(0.52, 0.50, 0.24), li * 0.75); }
    gl = 0.35; }
  else if (id == 131) {   /* light in a crack */ al = vec3(0.05, 0.30, 0.26); em = mix(vec3(0.10, 0.85, 0.70), vec3(0.75, 1.0, 0.93), smoothstep(0.35, 0.5, h * 0.5)) * (0.55 + 0.9 * glow); gl = 0.6; }
  else if (id == 133) {   /* antennae, mouth parts. .1 a mouth's inside, .2 a nose, .3 a tooth */
    al = mix(vec3(0.55, 0.09, 0.06), vec3(0.95, 0.35, 0.20), e); gl = 0.4; if (sb == 1.0) { al = mix(vec3(0.32, 0.03, 0.05), vec3(0.85, 0.33, 0.33), e); gl = 0.8; } if (sb == 2.0) { al = vec3(0.045, 0.035, 0.04); gl = 1.2; } if (sb == 3.0) { al = vec3(0.96, 0.92, 0.82); gl = 0.8; } }
  /*FM2*/
}`;

  /* ======================= the creatures ======================= */
  /* DEF[id]: k (a model unit in body radii), foot (the ground under it, radii below its centre), build(q, o) -> the stiff parts,
     pose(A, B, o) -> { parts, halos, sh }. A = { act, u } the action and how far into it (0..1); B a fresh builder for the skin */
  const DEF = {}, Bd = q => GLM.builder(q);
  /* one foot of a gait: g its phase (0..1), duty the share on the ground; [fore-aft -1..1, lift 0..1] */
  const gait = (g, duty) => { g = ((g % 1) + 1) % 1; if (g < duty) return [1 - 2 * g / duty, 0]; const s = (g - duty) / (1 - duty); return [-1 + 2 * (s * s * (3 - 2 * s)), sin(PI * s)]; };

  /* ---- Brinebuck: a stag of salt and sea; red coral for antlers, plates of nacre, a breaking wave for a tail ---- */
  DEF.brinebuck = { k: 1.42, foot: 0.78,
    build(q, o) { const out = {}, calf = o.form === 'calf', r = rng(77);
      const head = shut => { const B = Bd(q); loft(B, 1, [[-0.15, 0, 0.0], [-0.02, 0, 0.035], [0.12, 0, 0.015], [0.25, 0, -0.035], [0.36, 0, -0.065], [0.415, 0, -0.075]], [[0.05, 0.05, 0.07], [0.125, 0.10, 0.12], [0.118, 0.085, 0.12], [0.072, 0.052, 0.075], [0.056, 0.042, 0.05], [0.02, 0.018, 0.02]], 120.1, { n: 14 * q, seg: 14 * q, ez: 0.35 });
        B.ell([0.40, 0, -0.055], [0.034, 0.046, 0.03], 133.2, { seg: 8, rings: 5 });
        for (const s of [1, -1]) { if (!shut) { eye(B, q, [0.105, 0.098 * s, 0.035], [0.35, s, 0.18], 0.046, 0); lock(B, 1, [0.06, 0.112 * s, 0.085], [1, 0.15 * s, -0.15], [0, s, 0.6], 0.13, 0.016, 133.2, { curl: -0.1 }); } else lock(B, 1, [0.045, 0.118 * s, 0.03], [1, 0, -0.2], [0, s, 0.3], 0.12, 0.012, 133.2, {});
          /* the ears: deep leaves, pale inside */
          inF(B, [-0.04, 0.085 * s, 0.075], fr([-0.45, s, 0.30], [0.75, 0.1 * s, 0.6]), () => { sheet(B, q, calf ? 0.32 : 0.27, 0.075, 121.1, { cup: 0.75, nu: 7, nv: 4 }); B.push([0.8, 0, 0], [0, 0.6, 0], [0, 0, 0.6], [0.025, 0, 0.012]); sheet(B, q, 0.27, 0.075, 121.5, { cup: 0.75, nu: 6, nv: 4 }); B.pop(); });
          for (let i = 0; i < 3; i++) lock(B, 1, [0.0 - i * 0.03, 0.105 * s, -0.045 - i * 0.02], [-0.8, 0.45 * s, -0.55], [0, s, 0.2], 0.16, 0.035, 121, {}); }
        if (!calf) return B.done();
        for (const s of [1, -1]) limb(B, 1, [[-0.02, 0.055 * s, 0.11], [-0.05, 0.07 * s, 0.20], [-0.07, 0.085 * s, 0.27]], [0.026, 0.024, 0.03], 122, { n: 4, seg: 7 });
        return B.done(); };
      out.head = head(0); out.headS = head(1);
      if (!calf) out.antler = (() => { const B = Bd(q);   /* one side (+y): a beam swept up and back, boughs that fork and end in knobs */
        const bough = (p, d, L, w, dep) => { const e = add(p, mul(d, L)), up = [0, 0, 0.3 * L], m = add(mix3(p, e, 0.5), mul([r() - 0.5, r() - 0.5, r() - 0.2], 0.25 * L)), t = add(e, up); limb(B, 1, [p, m, t], [w, w * 0.82, w * 0.72], 122, { n: 4, seg: 6 }); B.ell(t, [w * 1.18, w * 1.18, w * 1.18], 122, { seg: 7, rings: 5, mf: null }); if (dep > 0) for (const a of [0.75, -0.7]) { const c = cos(a), s = sin(a), dd = nrm([d[0] * c - d[2] * s, d[1] + (r() - 0.4) * 0.6, d[0] * s + d[2] * c + 0.25]); bough(m, dd, L * (0.62 + 0.15 * r()), w * 0.78, dep - 1); } };
        const beam = [[-0.03, 0.05, 0.09], [-0.13, 0.12, 0.27], [-0.32, 0.26, 0.42], [-0.58, 0.40, 0.52], [-0.88, 0.46, 0.66]]; limb(B, 1, beam, [0.052, 0.048, 0.043, 0.036, 0.028], 122, { n: 10, seg: 8 }); B.ell(beam[4], [0.036, 0.036, 0.036], 122, { seg: 7, rings: 5 }); B.tor([-0.035, 0.052, 0.10], 0.045, 0.02, 122, { seg: 9, rseg: 4 });
        bough(spl(beam, 0.16), nrm([0.75, 0.25, 0.65]), 0.27, 0.036, 1); bough(spl(beam, 0.40), nrm([0.1, 0.25, 1]), 0.32, 0.036, 1); bough(spl(beam, 0.66), nrm([-0.15, 0.15, 1]), 0.29, 0.031, 1); bough(spl(beam, 0.52), nrm([-0.35, 1, 0.05]), 0.23, 0.029, 0); bough(spl(beam, 0.84), nrm([-0.6, -0.35, 0.75]), 0.21, 0.026, 0);
        return B.done(); })();
      out.hoof = (() => { const B = Bd(q); for (const s of [1, -1]) loft(B, 1, [[-0.035, 0.018 * s, 0.075], [0.0, 0.02 * s, 0.045], [0.045, 0.022 * s, 0.012], [0.075, 0.02 * s, 0.0]], [[0.024, 0.03, 0.03], [0.026, 0.035, 0.035], [0.022, 0.022, 0.012], [0.008, 0.006, 0.004]], 124, { n: 4, seg: 7 }); for (let i = 0; i < 5; i++) { const a = PI * (0.5 + i / 4); lock(B, 1, [-0.02, 0, 0.14], [cos(a) * 0.5, sin(a) * 0.5, -0.8], [cos(a), sin(a), 0], 0.10, 0.026, 121, {}); } return B.done(); })();
      /* the plates: three overlapped shells in a nest of white locks */
      out.shell = (() => { const B = Bd(q); for (let i = 0; i < 9; i++) { const a = PI + (i - 4) * 0.26; lock(B, 1, [-0.02, (i - 4) * 0.02, 0.0], [cos(a), sin(a) * 0.9, 0.42], [0, 0, 1], 0.24 + 0.07 * r(), 0.045, i % 3 ? 121 : 121.1, { curl: 0.25 }); }
        for (const [x, y, s, a] of [[0.05, 0, 0.17, 0.1], [-0.10, 0.085, 0.115, 0.5], [-0.08, -0.09, 0.10, -0.5], [0.16, 0.06, 0.07, 0.2]]) inF(B, [x, y, 0.02], rz(PI + a), () => B.ell([0, 0, 0], [s, s * 0.55, s * 0.36], 123, { seg: 12, rings: 7, th1: PI * 0.62 })); return B.done(); })();
      return out; },
    pose(A, B, o) { const L = [], calf = o.form === 'calf', q = o.q, act = A.act, u = A.u, g = u * TAU, m0 = calf ? 120.3 : 120;
      /* the numbers of a pose: body height, nose-down pitch, roll; the head's place from the withers and its pitch, yaw */
      let bz = calf ? 0.80 : 0.95, pt = 0, hx = 0.40, hz = 0.60, hp = 0.18, hy = 0, sway = 0.12 * sin(g), shut = 0, dx = 0, roll = 0, lie = 0, ear = 0, glow = o.lit ? 0.6 : 0, tl = 0.35, F = null;
      const st = [[0.42, 1], [0.42, -1], [-0.50, 1], [-0.50, -1]], hipZ = calf ? 0.80 : 0.95, ph = [0.25, 0.75, 0, 0.5];
      const step = (S, H, duty, off) => st.map((p, i) => { const w = gait(u + off[i], duty); return [p[0] + w[0] * S, 0, w[1] * H, w[1]]; });
      if (act === 'walk') { F = step(0.23, 0.15, 0.62, ph); bz += 0.012 * cos(g * 2); hz += 0.03 * sin(g * 2 + 0.6); hx += 0.02 * cos(g * 2); hp += 0.04 * sin(g * 2); roll = 0.03 * sin(g); }
      else if (act === 'run' || act === 'charge') { const c = act === 'charge'; F = step(0.52, 0.30, 0.34, [0.52, 0.64, 0, 0.12]); bz += 0.09 * sin(g + 2.6) + 0.02; pt = 0.16 * sin(g + 0.4); tl = 0.9; if (c) { hx = 0.60; hz = 0.05 + 0.05 * sin(g); hp = 1.0; glow = max(glow, 0.8); } else { hx = 0.50; hz = 0.50 + 0.06 * sin(g + 1); hp = 0.05; ear = 0.6; } }
      else if (act === 'paw') { const i = u < 0.5 ? 0 : 1, v = (u * 2) % 1, k = ss(0, 0.25, u); hx = lerp(0.40, 0.58, k); hz = lerp(0.60, 0.10, k); hp = lerp(0.18, 1.05, k); bz -= 0.07 * k; pt = -0.02 + 0.10 * k; dx = -0.07 * k; tl = 0.35 + 0.6 * k; F = st.map(p => [p[0] + (p[0] > 0 ? 0.10 : -0.14) * k, 0, 0, 0]); const f = i ? 1 : 0; F[f] = [0.42 + (v < 0.45 ? lerp(0.1, 0.46, ss(0, 0.45, v)) : lerp(0.46, -0.16, ss(0.45, 0.85, v))), 0, v < 0.45 ? 0.42 * sin(PI * 0.5 * ss(0, 0.4, v)) : 0.42 * (1 - ss(0.45, 0.66, v)), 1]; glow = max(glow, 0.3 + 0.7 * u); roll = (f ? 1 : -1) * 0.06 * k; }
      else if (act === 'skid') { const k = 1 - ss(0.35, 1, u); hx = 0.40 + 0.06 * k; hz = 0.60 - 0.12 * k + 0.05 * sin(u * 9); hp = 0.18 - 0.35 * k; bz -= 0.17 * k; pt = -0.20 * k; tl = 0.35 + 0.7 * k; F = st.map((p, i) => [p[0] + (p[0] > 0 ? 0.36 : 0.30) * k, 0, 0, 0]); if (u > 0.4) { const w = step(0.10, 0.12, 0.6, ph); F = F.map((f, i) => [f[0] + w[i][0] - st[i][0], 0, w[i][2], w[i][3]]); hz -= 0.1 * sin(PI * ss(0.4, 1, u)); } }
      else if (act === 'graze') { const k = ss(0, 1, u); hx = lerp(0.40, 0.56, k); hz = lerp(0.60, -0.68, k); hp = lerp(0.18, 1.25, k); pt = 0.05 * k; F = st.map((p, i) => [p[0] + (i === 0 ? 0.13 * k : i === 1 ? -0.10 * k : 0), 0, 0, 0]); }
      else if (act === 'chew') { hx = 0.56 + 0.03 * sin(g); hz = -0.68 + 0.025 * sin(g * 2); hp = 1.25 + 0.08 * sin(g * 2); hy = 0.12 * sin(g); pt = 0.05; F = st.map((p, i) => [p[0] + (i === 0 ? 0.13 : i === 1 ? -0.10 : 0), 0, 0, 0]); ear = 0.15 * sin(g * 2); }
      else if (act === 'look') { hy = 0.95 * sin(g); hz = 0.68; hx = 0.33; hp = 0.02; ear = 0.2 * sin(g * 3); }
      else if (act === 'scratch') { const k = ss(0, 0.2, u) * (1 - ss(0.8, 1, u)); hy = 2.0 * k; hz = lerp(0.60, 0.20 + 0.04 * sin(g * 4), k); hx = lerp(0.40, 0.12, k); hp = 0.5 * k; F = st.map(p => [p[0], 0, 0, 0]); F[2] = [lerp(-0.50, 0.18, k) + 0.05 * sin(g * 5) * k, 0, 0.42 * k, k]; roll = -0.08 * k; }
      else if (act === 'sleep') { lie = 1; bz = 0.27 + 0.012 * sin(g); hx = 0.34; hz = 0.12 + 0.015 * sin(g); hp = 0.75; hy = 1.15; shut = 1; }
      else if (act === 'hit') { const k = 1 - ss(0.2, 1, u); hx -= 0.16 * k; hz += 0.10 * k; hp = -0.55 * k; pt = -0.14 * k; dx = -0.12 * k; bz -= 0.05 * k; roll = 0.12 * k; F = st.map(p => [p[0] + 0.07 * k, 0, p[0] > 0 ? 0.10 * k : 0, 0]); tl = 1; }
      else if (act === 'fall') { const k = ss(0, 0.75, u); lie = k; bz = lerp(0.95, 0.25, k) + 0.10 * sin(PI * min(1, u * 1.4)); roll = 1.25 * k; hx = lerp(0.40, 0.62, k); hz = lerp(0.70, -0.06, k); hp = lerp(-0.4, 0.55, k); shut = u > 0.6 ? 1 : 0; tl = 0.9 * (1 - k); }
      else { hz += 0.015 * sin(g); bz += 0.006 * sin(g); hp += 0.03 * sin(g); ear = 0.3 * max(0, sin(g * 2 + 1)); }
      const kc = calf ? 0.80 : 1, Rb = mm(ry(pt), rx(roll)), o0 = [dx, 0, bz], at = (x, y, z) => add(o0, mv(Rb, [x * kc, y, z])), fat = calf ? 0.86 : 1;
      if (calf) { hx *= 0.82; hz *= hz > 0 ? 0.74 : 0.86; }
      /* the trunk and the neck in one skin, rump to skull */
      const wi = at(0.40, 0, 0.13), hd = add(wi, mv(rz(hy * 0.55), [hx, 0, hz])), nk = mix3(wi, hd, 0.5), bend = hz > 0 ? 0.09 : 0.12;
      const sp = [at(-0.66, 0, 0.02), at(-0.58, 0, 0.06), at(-0.36, 0, 0.05), at(-0.05, 0, -0.01), at(0.24, 0, 0.0), at(0.44, 0, 0.07), add(nk, [hz > 0 ? bend * 0.6 : 0, 0, hz > 0 ? -0.03 : bend]), add(hd, mv(rz(hy), mv(ry(hp), [-0.05, 0, -0.03])))];
      loft(B, q, sp, [[0.04, 0.05, 0.05], [0.17, 0.16, 0.20], [0.235, 0.21, 0.27], [0.215, 0.20, 0.27], [0.235, 0.22, 0.31], [0.175, 0.17, 0.26], [0.115, 0.115, 0.145], [0.095, 0.085, 0.10]].map(v => v.map(w => w * fat)), m0, { n: 26, seg: 16, ez: 0.15 });
      /* a white bib of locks down the throat and chest */
      for (let i = 0; i < 9; i++) { const t = 0.70 + i * 0.026, p = spl(sp, t), d = nrm(sub(spl(sp, t + 0.03), spl(sp, t - 0.03))), dn = nrm(sub([0, 0, -1], mul(d, -d[2]))), s = ((i % 3) - 1) * 0.6, w = 0.16 * fat * (1.45 - t * 0.7); lock(B, 1, add(p, add(mul(dn, w * 0.75), [0, s * 0.10, 0])), nrm(add(mul(d, -0.9), add(mul(dn, 0.75), [0, s * 0.4, 0]))), dn, (calf ? 0.13 : 0.21), 0.045, 121, {}); }
      /* legs: shoulder, knee, pastern, hoof; the hind ones over the hock */
      const ft = [];
      for (let i = 0; i < 4; i++) { const front = i < 2, s = st[i][1], x0 = st[i][0]; let f, a, k, h;
        a = at(front ? 0.36 : -0.42, 0.125 * s * fat, front ? -0.06 : 0.0);
        if (lie > 0.5) { const fold = act === 'fall'; if (fold) { f = add(o0, front ? [0.62 + 0.1 * sin(i), 0.42 + 0.12 * s, -0.17 + 0.05 * s] : [-0.72, 0.46 + 0.12 * s, -0.17 + 0.05 * s]); k = add(mix3(a, f, 0.5), [front ? 0.12 : -0.1, 0.02, 0.05]); h = mix3(k, f, 0.6); } else { f = add(o0, front ? [0.30, 0.20 * s, -0.22] : [-0.22, 0.29 * s, -0.22]); k = add(o0, front ? [0.60, 0.20 * s, -0.13] : [-0.05, 0.32 * s, -0.02]); h = add(o0, front ? [0.45, 0.20 * s, -0.20] : [-0.58, 0.31 * s, -0.19]); } }
        else { const w = F ? F[i] : [x0, 0, 0, 0]; f = [w[0] * (calf ? 0.84 : 1) , 0.135 * s, 0.10 + w[2] * (calf ? 0.8 : 1)]; if (front) { k = joint(a, f, (hipZ - 0.10) * 0.50, (hipZ - 0.10) * 0.52, [1, 0, 0.1]); h = mix3(k, f, 0.55); } else { const sw = w[3] || 0; h = add(f, [-0.13 - 0.10 * sw, 0, 0.30 * (calf ? 0.85 : 1) - 0.04 * sw]); k = joint(a, h, (hipZ - 0.10) * 0.45, (hipZ - 0.10) * 0.42, [1, 0, 0]); } }
        const pts = front ? [add(a, [-0.03, -0.02 * s, 0.10]), a, mix3(a, k, 0.55), k, h, f] : [add(a, [0.02, -0.02 * s, 0.10]), add(a, [0, 0, 0.0]), k, mix3(k, h, 0.6), h, f];
        loft(B, q, pts, (front ? [[0.06, 0.10], [0.095, 0.125], [0.068, 0.075], [0.05, 0.05], [0.034, 0.034], [0.036, 0.036]] : [[0.07, 0.14], [0.115, 0.175], [0.092, 0.115], [0.055, 0.058], [0.047, 0.05], [0.036, 0.036]]).map(v => [v[0] * fat, v[1] * fat, v[1] * fat]), 120.2, { n: 13, seg: 9, up: [1, 0, 0] });
        const d = sub(f, h); L.push(P('hoof', sub(f, [0, 0, 0.09]), lie ? fr([-d[2] + 0.2, 0, d[0]], [0, 0, 1]) : ry((F && F[i][3] ? 0.75 : 0) * (front ? 1 : 1)), { s: calf ? 0.82 : 1 })); ft.push(f); }
      /* the tail: a breaking wave of long locks */
      { const b = at(-0.62, 0, 0.11), n = calf ? 7 : 17; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5), r2 = ((i * 7) % 5) / 5, d = nrm([-0.75 - 0.3 * tl + 0.2 * r2, a * 1.1 + sway * 0.8, lerp(-0.25, 0.75, tl) + 0.35 * r2 - abs(a) * 0.5]); lock(B, 1, add(b, [0, a * 0.06, 0]), mv(Rb, d), [0.3, 0, 1], (calf ? 0.24 : 0.58) * (0.72 + 0.4 * r2), calf ? 0.05 : 0.062, i % 3 === 1 ? 121 : 121.1, { nu: 7, curl: lerp(-0.75, 0.45, tl) * (0.7 + 0.5 * r2), side: a * 0.5, keel: 0.4 }); } }
      const HR = mm(rz(hy), ry(hp)); L.push(P(shut ? 'headS' : 'head', hd, HR, { s: calf ? 1.02 : 1 }));
      if (!calf) { L.push(P('antler', hd, HR, { glow }), P('antler', hd, HR, { sc: [1, -1, 1], glow })); for (const [x, y, z, s, a] of [[0.27, 0.10, 0.20, 1, 0.5], [0.27, -0.10, 0.20, 1, -0.5], [-0.43, 0.13, 0.15, 0.9, 0.55], [-0.43, -0.13, 0.15, 0.9, -0.55]]) L.push(P('shell', at(x, y, z), mm(Rb, rx(-a * 1.25)), { s })); }
      const tip = add(hd, mv(HR, [-0.45, 0, 0.62]));
      return { parts: L, halos: calf ? [] : [[tip, 0.75, '#FFB45A', 0.34 * glow]], sh: [0.98 * kc, 0.40, lie ? 0.42 : 0.34], acc: tip }; } };

  /* ---- Lockclaw: a red crab under a hill of basalt; one claw is a gate of stone with a light in its seam ---- */
  DEF.lockclaw = { k: 1.30, foot: 0.72,
    build(q) { const out = {}, r = rng(4021);
      /* the hill: six-sided columns, taller toward the crown, leaning out; crystals, barnacles */
      out.hill = (() => { const B = Bd(q), hex = s => { const a = []; for (let i = 0; i < 6; i++) { const t = i / 6 * TAU + 0.2; a.push([cos(t) * s * (0.92 + 0.14 * r()), sin(t) * s * (0.92 + 0.14 * r())]); } return a; };
        const col = (x, y, s, h, tl) => { const d = nrm([x * tl, y * tl, 1]); inF(B, [x, y, -0.10], fr([1, 0, -d[0] / d[2]], d), () => B.prism(hex(s), 0, h, 130, { b: s * 0.13 })); };
        col(-0.10, 0.02, 0.155, 0.98, 0.1); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; col(-0.08 + cos(a) * 0.275, sin(a) * 0.275, 0.145, 0.68 + 0.16 * r() - 0.10 * cos(a), 0.35); }
        for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, f = max(0, cos(a)); if (f > 0.93) continue; col(-0.10 + cos(a) * 0.50, sin(a) * 0.53, 0.135 + 0.03 * r(), 0.36 + 0.22 * r() - 0.05 * f, 0.55); } for (const [x, y, z] of [[0.33, 0.13, 0.34], [0.33, -0.13, 0.33], [0.24, 0.0, 0.42]]) inF(B, [x, y, z], fr([0.8, 0, -0.6], [0.6, 0, 0.8]), () => B.prism(hex(0.14), -0.05, 0.16, 130, { b: 0.02 }));
        for (const [x, y, z, a, l] of [[-0.42, 0.30, 0.42, 2.4, 0.36], [-0.50, 0.20, 0.36, 2.9, 0.26], [-0.36, 0.42, 0.34, 2.0, 0.22], [-0.20, -0.44, 0.40, -1.9, 0.30], [-0.32, -0.42, 0.34, -2.3, 0.21], [0.20, 0.12, 0.60, 0.3, 0.20]]) B.crystal([x, y, z], [x + cos(a) * l * 0.55, y + sin(a) * l * 0.55, z + l], l * 0.23, 128, { n: 6, belly: 0.62, base: 0.8, seed: l * 9 });
        for (let i = 0; i < 10; i++) { const a = r() * TAU, d = 0.48 + 0.10 * r(), c = [cos(a) * d - 0.06, sin(a) * d, 0.20 + 0.12 * r()]; B.tube(c, add(c, [cos(a) * 0.06, sin(a) * 0.06, 0.035]), 0.05, 0.028, 129.2, { seg: 7, cap1: 'flat' }); }
        return B.done(); })();
      /* the crab itself: a face plate, eyes on stalks, long feelers, mouth fringe */
      out.body = (() => { const B = Bd(q); B.ell([0.02, 0, -0.02], [0.58, 0.55, 0.21], 129, { seg: 22, rings: 10 }); B.ell([0.36, 0, 0.05], [0.25, 0.31, 0.17], 129, { seg: 18, rings: 9 });
        for (const s of [1, -1]) { limb(B, 1, [[0.50, 0.085 * s, 0.11], [0.60, 0.11 * s, 0.21], [0.635, 0.125 * s, 0.28]], [0.038, 0.032, 0.045], 129, { n: 4, seg: 7 }); eye(B, q, [0.645, 0.13 * s, 0.31], [1, 0.35 * s, 0.30], 0.066, 2);
          limb(B, 1, [[0.58, 0.05 * s, 0.07], [0.78, 0.13 * s, 0.32], [1.02, 0.30 * s, 0.50], [1.24, 0.52 * s, 0.47]], [0.017, 0.014, 0.011, 0.005], 133, { n: 10, seg: 5 }); limb(B, 1, [[0.57, 0.10 * s, 0.05], [0.73, 0.24 * s, 0.20], [0.86, 0.40 * s, 0.22]], [0.013, 0.010, 0.005], 133, { n: 6, seg: 5 });
          for (let i = 0; i < 4; i++) limb(B, 1, [[0.555, (0.03 + i * 0.045) * s, 0.02], [0.63, (0.035 + i * 0.05) * s, -0.045], [0.60, (0.03 + i * 0.045) * s, -0.14]], [0.026, 0.024, 0.009], 129.2, { n: 4, seg: 6 }); }
        return B.done(); })();
      /* the great claw (its wrist at the origin, x forward): the fixed jaw with its seam, the moving jaw apart */
      const slab = (B, pts, w, y) => { for (let i = 0; i < pts.length; i++) { const [x, z, s, h] = pts[i]; inF(B, [x, y || 0, z], ry(pts[i][4] || 0), () => B.box([0, 0, 0], [s, w * (pts[i][5] || 1), h], 0.045, 130.1)); } };
      out.jaw = (() => { const B = Bd(q); slab(B, [[0.12, 0.0, 0.17, 0.20, 0.1, 0.85], [0.33, -0.05, 0.19, 0.24, 0.2], [0.56, -0.12, 0.17, 0.17, 0.42, 0.9], [0.75, -0.22, 0.13, 0.115, 0.75, 0.72]], 0.215); B.crystal([0.80, 0, -0.27], [0.93, 0, -0.02], 0.10, 130.1, { n: 5, thin: 1.2, belly: 0.25 });
        for (const s of [1, -1]) B.surf((u, v) => { const x = 0.02 + u * 0.76, z = 0.055 - 0.30 * u * u + 0.05 * sin(u * 23) + (v - 0.5) * 0.085 * sin(PI * min(1, u * 1.1)); return [x, s * (0.226 - 0.02 * u + 0.012 * sin(v * PI)), z]; }, 14, 2, () => 131, { e: u => u, a: (u, v) => v });
        for (let i = 0; i < 5; i++) B.crystal([0.40 + i * 0.085, 0.03 * ((i % 2) * 2 - 1), 0.09 - i * 0.055], [0.43 + i * 0.09, 0, 0.21 - i * 0.045], 0.035, 124.1, { n: 5 }); return B.done(); })();
      out.jawU = (() => { const B = Bd(q); slab(B, [[0.10, 0.03, 0.15, 0.10, -0.25, 0.92], [0.30, 0.055, 0.15, 0.10, 0.05, 0.86], [0.48, 0.02, 0.13, 0.085, 0.42, 0.74]], 0.20); B.crystal([0.53, 0, -0.02], [0.72, 0, -0.20], 0.095, 130.1, { n: 5, thin: 1.1, belly: 0.25 }); for (let i = 0; i < 3; i++) B.crystal([0.26 + i * 0.10, 0, -0.03], [0.28 + i * 0.10, 0, -0.13], 0.033, 124.1, { n: 5 }); return B.done(); })();
      const nip = up => { const B = Bd(q); if (up) loft(B, 1, [[0, 0, 0], [0.12, 0, 0.045], [0.24, 0, 0.01]], [[0.045, 0.045, 0.03], [0.04, 0.035, 0.03], [0.006, 0.006, 0.006]], 129, { n: 6, seg: 8 }); else loft(B, 1, [[-0.16, 0, 0], [-0.08, 0, 0], [0.04, 0, -0.03], [0.16, 0, -0.055], [0.26, 0, -0.02]], [[0.04, 0.04, 0.04], [0.085, 0.085, 0.085], [0.075, 0.06, 0.07], [0.04, 0.03, 0.04], [0.006, 0.006, 0.006]], 129, { n: 10, seg: 10 }); return B.done(); };
      out.nip = nip(0); out.nipU = nip(1);
      return out; },
    pose(A, B, o) { const L = [], q = o.q, act = A.act, u = A.u, g = u * TAU, c = o.form === 'l' ? -1 : 1;   /* c: the great claw's side */
      let bz = 0.40, pt = 0, roll = 0, open = 0.32, glow = o.lit ? 0.5 : 0.05, W = [0.70, 0.62, 0.42], wa = -0.15, wp = 0.35, N = [0.78, -0.50, 0.30 + 0.03 * sin(g)], no = 0.35, mv2 = 0, tuck = 0, yaw = 0, dx = 0, lift = 0, dead = 0;
      if (act === 'walk' || act === 'run') { mv2 = act === 'run' ? 1.45 : 1; bz += 0.025 * abs(sin(g * 2)); roll = 0.045 * sin(g); W[2] += 0.04 * sin(g * 2); if (act === 'run') { W = [0.52, 0.66, 0.66]; wp = -0.25; N[2] = 0.55; bz += 0.05; } }
      else if (act === 'close') { /* it rears its claw high over its far shoulder, jaws wide; they shut, tick by tick, and lock */ const k = ss(0, 0.32, u), sh = ss(0.40, 0.92, u); W = mix3(W, [0.30, 0.74, 1.30 + 0.05 * sin(g * 5) * sh], k); wp = lerp(0.35, -0.95, k); wa = lerp(-0.15, 0.25, k); open = lerp(0.32, 1.15, k) * (1 - sh) + 0.02 * sh; glow = 0.25 + 1.0 * u; roll = -0.20 * k * c; pt = -0.16 * k; bz += 0.07 * k; dx = -0.09 * k; }
      else if (act === 'slam') { /* down in a wide arc, then held fast in the ground, then dragged home */ const d = ss(0, 0.14, u), h = ss(0.55, 1, u); W = mix3([0.30, 0.74, 1.30], [1.02, 0.34, 0.24], d); wp = lerp(-0.95, 0.42, d); wa = lerp(0.25, -0.28, d); W = mix3(W, [0.70, 0.62, 0.42], h); wp = lerp(wp, 0.35, h); wa = lerp(wa, -0.15, h); open = 0.02 + 0.3 * h; glow = lerp(1.6, 0.1, ss(0.05, 0.5, u)); roll = lerp(-0.20, 0.17, d) * (1 - h) * c; pt = lerp(-0.16, 0.20, d) * (1 - h); dx = lerp(-0.09, 0.12, d) * (1 - h); bz += lerp(0.07, -0.10, d) * (1 - h); W[2] += 0.05 * sin(g * 6) * ss(0.2, 0.5, u) * (1 - h); }
      else if (act === 'shelter') { /* drawn in under the hill: only the claw bars the door */ tuck = 1; bz = 0.12 + 0.008 * sin(g); W = [0.62, 0.20, 0.17]; wa = -0.75; wp = 0.1; open = 0.03; N = [0.50, -0.40, 0.10]; glow = 0.05 + 0.05 * sin(g); }
      else if (act === 'peek') { const k = ss(0, 0.35, u) * (1 - ss(0.75, 1, u)); tuck = 1 - k; bz = 0.12 + 0.24 * k; W = [0.64, 0.24 + 0.3 * k, 0.17 + 0.2 * k]; wa = -0.75 + 0.55 * k; wp = 0.1 + 0.2 * k; open = 0.03 + 0.25 * k; N = [0.50 + 0.25 * k, -0.40 - 0.08 * k, 0.10 + 0.18 * k]; yaw = 0.3 * sin(g) * k; }
      else if (act === 'graze' || act === 'chew') { const k = act === 'chew' ? 1 : u, v = act === 'chew' ? sin(g) : 0; N = mix3(N, [0.70, -0.13 - 0.16 * max(0, v), 0.16 + 0.17 * max(0, v)], k); no = 0.35 * (1 - max(0, v)); pt = 0.09 * k; }
      else if (act === 'scratch') { N = [0.45, -0.42, 0.75 + 0.05 * sin(g * 4)]; no = 0.2 + 0.2 * sin(g * 4); }
      else if (act === 'look') { yaw = 0.32 * sin(g); bz += 0.05; }
      else if (act === 'sleep') { tuck = 1; bz = 0.12 + 0.008 * sin(g); W = [0.62, 0.20, 0.17]; wa = -0.75; wp = 0.1; open = 0.03; N = [0.50, -0.40, 0.10]; }
      else if (act === 'hit') { const k = 1 - ss(0.2, 1, u); pt = -0.20 * k; dx = -0.13 * k; W = add(W, [-0.16 * k, 0.05 * k, 0.24 * k]); open = 0.32 + 0.5 * k; N[2] += 0.28 * k; roll = 0.10 * k; }
      else if (act === 'fall') { const k = ss(0, 0.55, u); dead = k; bz = lerp(0.40, 0.10, k) + 0.12 * sin(PI * min(1, u * 1.5)); roll = 0.42 * k * c; pt = 0.10 * k; W = mix3(W, [0.82, 0.70, 0.12], k); wp = 0.35 - 0.2 * k; open = 0.32 + 0.5 * k; N = mix3(N, [0.62, -0.72, 0.10], k); glow = 0.4 * (1 - k); }
      else { W[2] += 0.015 * sin(g); open += 0.05 * sin(g); }
      const Rb = mm(rz(yaw), mm(ry(pt), rx(roll))), o0 = [dx, 0, bz], at = p => add(o0, mv(Rb, p)), S = M3([1, 0, 0], [0, c, 0], [0, 0, 1]), sc = [1, c, 1];
      L.push(P('hill', at([-0.03, 0, 0.14 - 0.10 * tuck]), Rb), P('body', at([-0.10 * tuck, 0, 0.0]), Rb, { s: 1 - 0.06 * tuck }));
      /* walking legs: four a side, kneed high, in two alternating sets */
      if (tuck < 0.8) for (let i = 0; i < 8; i++) { const s = i < 4 ? 1 : -1, j = i % 4; if (j === 0 && s === c) continue; const a = 0.62 - j * 0.52, set = (j + (s > 0 ? 0 : 1)) % 2 * 0.5, w = mv2 ? gait(u * (1) + set, 0.55) : [0, 0], rr = (0.98 - 0.05 * abs(j - 1.5)) * (1 - 0.35 * tuck), hip = at([cos(a) * 0.36 - 0.02, s * 0.38, -0.05]); let f = [sin(a + 0.1) * rr * 0.92 + w[0] * 0.15 * mv2, s * cos(a * 0.9) * rr, w[1] * 0.17 * mv2];
          if (dead) f = add(mul(f, lerp(1, 0.78, dead)), [0, 0, dead * (0.10 + 0.05 * sin(i * 2))]); if (act === 'close') f[0] *= 1.06;
          const kn = joint(hip, f, 0.46, 0.66, [0, s * 0.3, 1]), an = mix3(kn, f, 0.34); limb(B, q, [hip, mix3(hip, kn, 0.55), kn], [0.060, 0.078, 0.058], 129.1, { n: 5, seg: 8 }); B.ell(kn, [0.056, 0.056, 0.056], 129.2, { seg: 8, rings: 5 }); limb(B, q, [kn, an, mix3(an, f, 0.45), f], [0.050, 0.068, 0.045, 0.006], 129.1, { n: 7, seg: 8 }); }
      /* the great claw and its arm */
      { const sh = at([0.30, 0.36 * c, 0.02]), w = add(o0, mv(Rb, mv(S, [W[0], W[1], W[2] - 0.40]))), el = joint(sh, w, 0.40, 0.42, [-0.2, c * 0.8, 0.8]); limb(B, q, [sh, mix3(sh, el, 0.6), el], [0.085, 0.13, 0.10], 129, { n: 6, seg: 10 }); B.ell(el, [0.105, 0.105, 0.105], 129.2, { seg: 9, rings: 6 }); limb(B, q, [el, mix3(el, w, 0.6), w], [0.10, 0.15, 0.13], 129, { n: 6, seg: 10 });
        const R = mm(rz(yaw), mm(S, mm(rz(wa), ry(wp)))), cs = 1.16; L.push(P('jaw', w, R, { s: cs, glow }), P('jawU', add(w, mv(R, mul([0.12, 0, 0.21], cs))), mm(R, ry(-open)), { s: cs, glow })); o.claw = add(w, mv(R, [0.5, 0, 0])); }
      /* the small claw: bare red shell, soft and cream inside */
      { const sh = at([0.32, -0.30 * c, 0.0]), w = add(o0, mv(Rb, mv(S, [N[0], N[1], N[2] - 0.40]))), el = joint(sh, w, 0.28, 0.30, [0, -c, 0.7]); limb(B, q, [sh, el, w], [0.055, 0.06, 0.05], 129.1, { n: 7, seg: 8 }); const R = mm(rz(yaw), mm(S, mm(rz(0.35), ry(0.1)))); L.push(P('nip', w, R, { s: 1.12 }), P('nipU', add(w, mv(R, [0.0, 0, 0.07])), mm(R, ry(-no)), { s: 1.12 })); }
      return { parts: L, halos: [[o.claw, 0.55, '#6FF0D8', 0.42 * min(1, glow)]], sh: [1.05, 0.52, 0.36], acc: at([-0.1, 0, 1.0]) }; } };

  /*MORE*/
  /* ======================= baking one picture ======================= */
  /* the renderer: { ok(), render(W, H, S, items) -> canvas, free(mesh) }: the forest's own program (the art kit's), or a test's */
  let GPU = null; const setGpu = g => { GPU = g; };
  const LT = { lk: nrm([-0.52, 0.42, 0.80]), ls: nrm([0.2, 0.3, 0.93]), lr: nrm([0.62, -0.70, 0.30]), key: [1.62, 1.46, 1.20], rim: [0.62, 0.95, 0.92], up: [0, 0, 1], v: [0, 0.6945, 0.7195], out: [0.05, 0.055, 0.07] };
  const PARTS = {}, ST = { baked: 0, ms: 0, build: 0, tris: 0, maxTris: 0 };
  function parts(id, form, q) { const k = id + '|' + (form === 'calf' ? 'calf' : '') + '|' + q; return PARTS[k] || (PARTS[k] = DEF[id].build(q, { form, q })); }
  /* the detail for a size on the screen (device pixels of the body's radius): the near model, a middle one, a far one */
  const lod = rpx => (rpx >= 26 ? 1 : rpx >= 12 ? 0.7 : 0.5);
  const v3 = a => new Float32Array(a);
  /* a mesh's triangles in two runs: the solid ones (they get the ink outline), then fur, feathers, petals (they do not: it would draw every hair) */
  const SOFT = { 121: 1, 126: 1, 137: 1, 138: 1, 144: 1, 145: 1 }; function split(M) { if (M.n0 != null) return M; const I = M.idx, a = [], b = []; for (let i = 0; i < I.length; i += 3) { const m = M.att[I[i] * 3], k = Math.floor(m + 0.001), t = SOFT[k] && !(k === 126 && abs(m - 126.1) < 0.05) ? b : a; t.push(I[i], I[i + 1], I[i + 2]); } M.idx = new I.constructor(a.concat(b)); M.n0 = a.length; return M; }
  function solve(id, form, A, rpx, head, o) { const D = DEF[id], q = o && o.q || lod(rpx), PT = parts(id, form, q), B = GLM.builder(1), Q = D.pose(A, B, { q, form, lit: o && o.lit }), skin = B.done(), Rh = rz(head), k = rpx * D.k, Y0 = D.foot * rpx, items = [];
    const put = (mesh, R, t, s, c, it) => { const Rw = mm(Rh, R), T = mv(Rh, t); split(mesh); const base = { mesh, R0: v3(mul(Rw.x, s * c[0])), R1: v3(mul(Rw.y, s * c[1])), R2: v3(mul(Rw.z, s * c[2])), T: v3(T), alpha: 1, glow: it.glow || 0, wear: o && o.coat || 0 }; if (mesh.n0) items.push(Object.assign({}, base, { first: 0, cnt: mesh.n0 })); if (mesh.n0 < mesh.idx.length) items.push(Object.assign(base, { first: mesh.n0, cnt: mesh.idx.length - mesh.n0, outline: false })); };
    put(skin, I3, [0, 0, 0], 1, [1, 1, 1], { glow: o && o.lit ? 0.5 : 0 }); for (const it of Q.parts) if (PT[it.part]) put(PT[it.part], it.R, it.o, it.s || 1, it.sc || [1, 1, 1], it);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, tris = 0; for (const g of items) { const p = g.mesh.pos, a = g.R0, b = g.R1, c = g.R2, t = g.T; tris += g.cnt / 3; if (g.first && g.mesh.n0) continue; for (let i = 0; i < p.length; i += 3) { const x = a[0] * p[i] + b[0] * p[i + 1] + c[0] * p[i + 2] + t[0], y = (a[1] * p[i] + b[1] * p[i + 1] + c[1] * p[i + 2] + t[1]) * GY - (a[2] * p[i] + b[2] * p[i + 1] + c[2] * p[i + 2] + t[2]) * ZK; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    const pr = p => { const w = mv(Rh, p); return [w[0] * k, Y0 + (w[1] * GY - w[2] * ZK) * k]; };
    return { D, Q, skin, items, k, Y0, tris, pr, box: [x0 * k - 3, Y0 + y0 * k - 3, x1 * k + 3, Y0 + y1 * k + 3] }; }
  /* one picture: { cv, half, acc } drawn about the body's centre, as DunArt.monSprite's are */
  function bake(id, form, A, rpx, head, o) { const t0 = now(), F = solve(id, form, A, rpx, head, o), [x0, y0, x1, y1] = F.box, D = F.D, sh = F.Q.sh, k = F.k, t1 = now();
    const W = max(2, Math.ceil(x1 - x0)), H = max(2, Math.ceil(y1 - y0)), SS = (o && o.ss) || 1, S = { px: [1, 0, 0], py: [0, GY, -ZK], pd: LT.v, v: LT.v, cl: [2 * k / W, -2 * x0 / W - 1, -2 * k / H, 1 + 2 * (y0 - F.Y0) / H], lk: LT.lk, ls: LT.ls, lr: LT.lr, up: LT.up, rim: LT.rim, amb: LT.key, t: 0, low: false, outline: SS * cl(rpx / 26, 0.8, 1.6), outlineCol: LT.out, keep: 1 };
    const im = GPU && GPU.render(W * SS, H * SS, S, F.items); if (GPU && GPU.free) GPU.free(F.skin); if (!im) return null;
    const ha = Math.ceil(max(-x0, x1, -y0, y1, sh ? sh[0] * k : 0)) + 1, cv = document.createElement('canvas'); cv.width = cv.height = ha * 2; const c = cv.getContext('2d'); c.translate(ha, ha);
    if (sh && !(o && o.noShadow)) { const f = abs(cos(head)), a = sh[0] * k, b = sh[1] * k, w = a * f + b * (1 - f), h = (b * f + a * (1 - f)) * GY; c.save(); c.translate(0, F.Y0); c.scale(w, h); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(10,16,20,' + sh[2] + ')'); g.addColorStop(0.55, 'rgba(10,16,20,' + sh[2] * 0.6 + ')'); g.addColorStop(1, 'rgba(10,16,20,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); }
    c.drawImage(im, 0, 0, W * SS, H * SS, x0, y0, W, H);
    if (F.Q.halos && typeof glowSprite === 'function') { c.globalCompositeOperation = 'lighter'; for (const [p, r, col, al] of F.Q.halos) if (al > 0.02) { const [x, y] = F.pr(p), R = r * k; c.globalAlpha = min(1, al); c.drawImage(glowSprite(col), x - R, y - R, R * 2, R * 2); } }
    ST.baked++; ST.ms += now() - t0; ST.build += t1 - t0; ST.tris = F.tris; ST.maxTris = max(ST.maxTris, F.tris);
    return { cv, half: ha, acc: F.Q.acc ? F.pr(F.Q.acc) : [0, -rpx] }; }
  return { DEF, GLSL, LT, ST, setGpu, bake, solve, lod };
})();
