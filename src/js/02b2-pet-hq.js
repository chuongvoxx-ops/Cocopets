/* ---------- v477 PP: Cocopets drawn better (a PROTOTYPE on 3 pets, behind a flag) ----------
   The same pets, drawn better on the GPU (PetGL, 02h): their layers come from their own drawing as before, with a few
   parts redrawn here (o.hq in petSVG): a fluffier coat outline (more, smaller tufts that curl down the coat's flow),
   stubby paws with volume (a shoulder and a wrist, a rounded paw with toes and pink beans, fur tufts on them), feet
   planted with weight (a sole, toes, beans peeking at the front, a tuft at the ankle), glossier eyes and a soft blush;
   the flat cel shading of the picture is left out, as the GPU paints the light instead: a height for each layer made
   once from its outline (an inflated, rounded form), and in the fragment shader soft fur (clumps along a flow, strands
   in them, dark gaps between), a warm key light, a cool fill, a bright rim, warmth where light turns to shadow, soft
   occlusion where parts meet and a contact shadow under each foot (PetGL's HQ program).
   OFF in production (PET_HQ_ON) until the user approves it; window.__PET_HQ = 1 turns it on for the 3 prototypes in a
   test build ('all': on every pet, to judge a roll-out). Without WebGL nothing changes: the 2D pictures never use it */
const PET_HQ_ON = false;
// the 3 prototypes (their genes; matched by their seeds): a round fluffy angel with feathered wings and a halo; a
// six-star Legendary with butterfly wings, cat ears and a crown; a grown-up spiky one with fox ears, a crown, crystal
// wings, a fox brush, claws and stompy feet
const PET_HQ_PROTOS = [
  { id: 'hq-halo', form: { v: 3, seed: 365498127, stage: 7, grow: 1.1, body: { h: 80, w: 47, headW: 1.02, top: 0.55, flat: 0.55, waist: 0, fur: 'fluffy', belly: 'oval' }, pal: { id: 'hue', name: 'Mint', r: 0, h: 172, s: 46, l: 70, base: '#8EDCD0', dk: '#5DB5AE', lt: '#B5EDE4', belly: '#E9FBF6', sec: '#7FCFE0', inner: '#F7B8CC', cheek: '#FF9DB4', iris: '#3FAE5C' }, pattern: 'plain', eyes: { t: 'big', size: 1.3, gap: 0.36, iris2: '#3FAE5C' }, mouth: 'smile', nose: 'none', cheeks: 'blush', ears: { t: 'none', size: 1 }, arms: { t: 'nub', size: 1.05 }, legs: { t: 'nub', len: 2, size: 1.05 }, tail: { t: 'puff', size: 1, n: 1 }, x: { gem: 'head', horns: { t: 'crystal', size: 0.9 }, wings: { t: 'feather', size: 1.05, n: 2 }, halo: 'ring' } } },
  { id: 'hq-bloom', form: { v: 3, seed: 323597666, stage: 4, grow: 1, body: { h: 82, w: 45, headW: 1.04, top: 0.5, flat: 0.5, waist: 0, fur: 'fluffy', belly: 'oval' }, pal: { id: 'hue', name: 'Bubblegum', r: 0, h: 335, s: 78, l: 78, base: '#F7A6C9', dk: '#E27AA9', lt: '#FFC9DF', belly: '#FFEFF5', sec: '#C9A3F2', inner: '#FFC2D6', cheek: '#FF7FA6', iris: '#2E9E6E' }, pattern: 'plain', eyes: { t: 'sparkle', size: 1.3, gap: 0.36, iris2: '#2E9E6E' }, mouth: 'cat', nose: 'tri', cheeks: 'blush', ears: { t: 'cat', size: 1.1 }, arms: { t: 'paw', size: 1 }, legs: { t: 'paw', len: 5, size: 1 }, tail: { t: 'none', size: 1, n: 1 }, x: { gem: 'head', leg: { w: 'butterfly', a: '#FFF0FA', b: '#F59FD0', c: '#FF7FC0', n7: 3, v: 0.77, ring: 'light' }, gold: 1, aura: 'gold', wings: { t: 'butterfly', size: 0.8, n: 1 }, lights: 2, halo: 'crown' } } },
  { id: 'hq-blaze', form: { v: 3, seed: 14795375, stage: 7, grow: 1, body: { h: 86, w: 46, headW: 1, top: 0.6, flat: 0.5, waist: 0.1, fur: 'spiky', belly: 'oval' }, pal: { id: 'hue', name: 'Tangerine', r: 0, h: 34, s: 92, l: 66, base: '#FDB04F', dk: '#E68A2A', lt: '#FFCB82', belly: '#FFF1DC', sec: '#F07C3C', inner: '#FFC2B0', cheek: '#FF8B8B', iris: '#3C9E58' }, pattern: 'plain', eyes: { t: 'round', size: 1.22, gap: 0.36, iris2: '#3C9E58' }, mouth: 'fang', nose: 'dot', cheeks: 'blush', ears: { t: 'fox', size: 1 }, arms: { t: 'claw', size: 1 }, legs: { t: 'stump', len: 6, size: 1 }, tail: { t: 'fox', size: 1.1, n: 1 }, x: { gem: 'head', wings: { t: 'crystal', size: 1.1, n: 2 }, halo: 'crown' } } },
];
const PET_HQ_SEEDS = PET_HQ_PROTOS.map(p => p.form.seed);
// (whether a form is drawn the better way: the switch on and the form one of the prototypes)
function petHQ(f) {
  const w = typeof window !== 'undefined' ? window.__PET_HQ : 0;
  if (!f || !(PET_HQ_ON || w)) return false;
  return w === 'all' || PET_HQ_SEEDS.includes(f.seed);
}

/* the coat's outline, fluffier (round 2: plush): soft rounded lobes, each leaning down the way the coat lies, a few
   bigger than the rest (null: the coat keeps its own outline). Its own random numbers, so the pet's markings fall
   where they did */
function hqFurPath(g, fur, f) {
  const spec = { fluffy: [26, 2.6, 0.5], woolly: [38, 2.0, 0.3], shaggy: [24, 3.4, 0.6], spiky: [24, 4.2, 0.8] }[fur];
  if (!spec) return null;
  const R = mulberry32(((f.seed || 1) ^ 0x7A11C3) >>> 0), poly = g.poly, n = poly.length, cum = [0];
  for (let i = 1; i <= n; i++) { const a = poly[i - 1], c = poly[i % n]; cum.push(cum[i - 1] + Math.hypot(c[0] - a[0], c[1] - a[1])); }
  const L = cum[n], at = s => { s = ((s % L) + L) % L; let i = 1; while (i < n && cum[i] < s) i++; const a = poly[i - 1], c = poly[i % n], t = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, c[0] - a[0], c[1] - a[1]]; };
  const cnt = spec[0], amp = spec[1] * g.k, lean = spec[2], s0 = cum[g.N], step = L / cnt;
  let d = '', prev = null;
  for (let kk = 0; kk <= cnt; kk++) {
    const s = s0 + kk * step + (kk && kk < cnt ? (R() - 0.5) * step * 0.25 : 0), p = at(s);
    if (kk === 0) { d = `M${pt(p[0], p[1])}`; prev = p; continue; }
    const m = at(s - step / 2), tl = Math.hypot(m[2], m[3]) || 1, tx = m[2] / tl, ty = m[3] / tl, nx = ty, ny = -tx;
    if (m[1] > g.yb - 5 || (fur === 'spiky' && m[1] > g.Y(0.3))) { d += `L${pt(p[0], p[1])}`; prev = p; continue; }
    const dn = ty >= 0 ? 1 : -1, a = amp * (0.75 + R() * 0.55) * (fur === 'spiky' && m[1] < g.Y(0.55) ? 1.25 : 1);
    if (fur === 'spiky') { const tipX = m[0] + nx * a * 1.9 + tx * dn * a * lean, tipY = m[1] + ny * a * 1.9 + ty * dn * a * lean;
      d += `Q${pt(m[0] + nx * a * 1.1 - tx * dn * a * 0.25, m[1] + ny * a * 1.1 - ty * dn * a * 0.25)} ${pt(tipX, tipY)}Q${pt(m[0] + nx * a * 0.7 + tx * dn * a * 0.8, m[1] + ny * a * 0.7 + ty * dn * a * 0.8)} ${pt(p[0], p[1])}`; }
    // (a rounded lobe whose fullest point lies toward the floor: a soft tuft)
    else d += `C${pt(prev[0] + nx * a * 2.1 - tx * dn * a * 0.15, prev[1] + ny * a * 2.1 - ty * dn * a * 0.15)} ${pt(p[0] + nx * a * 2.3 + tx * dn * a * lean * 1.3, p[1] + ny * a * 2.3 + ty * dn * a * lean * 1.3)} ${pt(p[0], p[1])}`;
    prev = p;
  }
  return d + 'Z';
}

/* pieces drawn as one: every outline first (twice as wide: the fills cover its inner half), then every fill, so where
   they meet there is no line (a limb and its paw, tufts on them) */
const hqUnion = (ds, fill) => ds.map(d => `<path d="${d}" fill="none" stroke="${LINE}" stroke-width="5.6" stroke-linejoin="round"/>`).join('') + ds.map(d => `<path d="${d}" fill="${fill}"/>`).join('');
// a closed outline through points, smooth (Catmull-Rom as cubic curves)
function hqLoop(P) { const n = P.length; let d = `M${pt(P[0][0], P[0][1])}`;
  for (let i = 0; i < n; i++) { const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    d += `C${pt(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)} ${pt(p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)} ${pt(p2[0], p2[1])}`; }
  return d + 'Z'; }
// a rounded paw (an ellipse turned by rot) with toes along its lower edge, from a0 to a1 (degrees, 90 = down)
function hqPawPts(cx, cy, rx, ry, rot, toes, a0, a1, bump) {
  const P = [], N = 48, c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, deg = (a * 180 / Math.PI + 360) % 360; let r = 1;
    if (toes && deg > a0 && deg < a1) { const u = (deg - a0) / (a1 - a0); r = 1 + bump * Math.pow(Math.abs(Math.sin(u * Math.PI * toes)), 0.7) * Math.sin(u * Math.PI); }
    const x = Math.cos(a) * rx * r, y = Math.sin(a) * ry * r; P.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return P; }
// an ellipse (turned by rot) as points, its lower part flattened by flat (a sole on the floor)
function hqOval(cx, cy, rx, ry, rot, flat) {
  const P = [], N = 32, c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; let x = Math.cos(a) * rx, y = Math.sin(a) * ry; if (flat && y > 0) y *= 1 - flat; P.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return P; }
const hqAt = (cx, cy, rx, ry, rot, deg) => { const a = deg * Math.PI / 180, x = Math.cos(a) * rx, y = Math.sin(a) * ry, c = Math.cos(rot), s = Math.sin(rot); return [cx + x * c - y * s, cy + x * s + y * c]; };
// a tuft of fur: a soft rounded point out from (x, y) toward angle a (degrees), w wide at its root, h long
function hqTuft(x, y, a, w, h, bend) { const r = a * Math.PI / 180, ux = Math.cos(r), uy = Math.sin(r), vx = -uy, vy = ux, b = bend || 0.35;
  return `M${pt(x + vx * w, y + vy * w)}C${pt(x + ux * h * 0.5 + vx * w * 1.25, y + uy * h * 0.5 + vy * w * 1.25)} ${pt(x + ux * h * 0.95 + vx * h * b * 0.4, y + uy * h * 0.95 + vy * h * b * 0.4)} ${pt(x + ux * h + vx * h * b, y + uy * h + vy * h * b)}Q${pt(x + ux * h * 0.4 - vx * w * 0.1, y + uy * h * 0.4 - vy * w * 0.1)} ${pt(x - vx * w, y - vy * w)}Z`; }
// (the bean pink: a little deeper than the coat's own inner colour, so the pads read on a pink coat too)
const hqBean = f => mixHex(f.pal.inner || '#FFB3C6', '#FF7FA6', 0.35);
// a pad: soft pink, lighter in its middle and deeper at its edge (the gradient), a fine edge, a glossy dot
function hqPad(id, cx, cy, rx, ry, rot, gloss) {
  return `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" transform="rotate(${r1(rot || 0)} ${r1(cx)} ${r1(cy)})" fill="url(#${id}hqP)" stroke="${LINE}" stroke-width="${r1(Math.max(0.6, rx * 0.16))}" stroke-opacity=".35"/>` +
    (gloss === false ? '' : `<ellipse cx="${r1(cx - rx * 0.3)}" cy="${r1(cy - ry * 0.35)}" rx="${r1(rx * 0.26)}" ry="${r1(ry * 0.2)}" fill="#FFFFFF" opacity=".75"/>`); }
// pieces drawn as one, each its own fill: every outline first (twice as wide), then the fills in order
const hqUnionF = parts => parts.map(([d]) => `<path d="${d}" fill="none" stroke="${LINE}" stroke-width="5.2" stroke-linejoin="round"/>`).join('') + parts.map(([d, c]) => `<path d="${d}" fill="${c}"/>`).join('');
// the grooves between toes (short soft ink lines in from the edge), a lighter tuft over each knuckle, a bean on each toe
function hqToes(id, cx, cy, rx, ry, rot, angs, lt, beans, bs) {
  let o = '';
  for (let i = 0; i < angs.length - 1; i++) { const a = (angs[i] + angs[i + 1]) / 2, q0 = hqAt(cx, cy, rx * 1.02, ry * 1.02, rot, a), q1 = hqAt(cx, cy, rx * 0.74, ry * 0.74, rot, a);
    o += `<path d="M${pt(q0[0], q0[1])}Q${pt((q0[0] + q1[0]) / 2 + 0.3, (q0[1] + q1[1]) / 2)} ${pt(q1[0], q1[1])}" fill="none" stroke="${LINE}" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>`; }
  angs.forEach(a => { const q = hqAt(cx, cy, rx * 0.5, ry * 0.46, rot, a), r = a * Math.PI / 180, tx = -Math.sin(r + rot), ty = Math.cos(r + rot), w = rx * 0.09;
    o += `<path d="M${pt(q[0] - tx * w, q[1] - ty * w)}q${r1(tx * w * 0.6 - Math.cos(r + rot) * w * 0.6)} ${r1(ty * w * 0.6 - Math.sin(r + rot) * w * 0.6)} ${r1(tx * w * 2)} ${r1(ty * w * 2)}" fill="none" stroke="${lt}" stroke-width="${r1(Math.max(0.7, rx * 0.07))}" stroke-linecap="round" opacity=".6"/>`; });
  if (beans) angs.forEach(a => { const q = hqAt(cx, cy, rx * 0.78, ry * 0.72, rot, a); o += hqPad(id, q[0], q[1], rx * bs, rx * bs * 0.8, a - 90 + rot * 57.3); });
  return o; }

/* an arm, drawn from its shoulder (0, 0) on the pet's left side: a short limb from a soft shoulder to a wrist with a
   ruff of fur round it, a round mitt with a little thickness at its edge (all one outline), toes along its lower edge
   with soft grooves between them and a lighter tuft over each knuckle, a palm pad and a bean on each toe, claws on a
   clawed one (null: the arm as it was) */
function hqArm(t, s, F, f, id) {
  const kind = { nub: 'nub', paw: 'paw', claw: 'claw', mitten: 'mitten' }[t]; if (!kind) return null;
  const pal = f.pal, dk = pal.dk, lt = pal.lt || '#FFFFFF', P = (x, y) => [x * s, y * s], nub = kind === 'nub', mit = kind === 'mitten';
  const pc = nub ? P(-3.8, 10.6) : P(-5, 14.4), rx = (nub ? 7.4 : mit ? 9.4 : 8.6) * s, ry = (nub ? 6.6 : mit ? 8.4 : 7.6) * s, rot = 0.3;
  const sh = P(1.2, -1), wr = nub ? P(-2.6, 6) : P(-3.4, 8), w0 = 7 * s, w1 = (nub ? 5.4 : 4.8) * s, dx = wr[0] - sh[0], dy = wr[1] - sh[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const limb = `M${pt(sh[0] + nx * w0, sh[1] + ny * w0)}L${pt(wr[0] + nx * w1, wr[1] + ny * w1)}L${pt(wr[0] - nx * w1, wr[1] - ny * w1)}L${pt(sh[0] - nx * w0, sh[1] - ny * w0)}Z` + `M${pt(sh[0] + w0, sh[1])}A${r1(w0)} ${r1(w0)} 0 1 0 ${pt(sh[0] - w0, sh[1])}A${r1(w0)} ${r1(w0)} 0 1 0 ${pt(sh[0] + w0, sh[1])}Z`;
  // the toes: bumps along its lower outside edge (4 on a paw, 3 on the others), the edge's thickness under them
  const nT = mit ? 0 : kind === 'paw' ? 4 : 3, angs = nT === 4 ? [48, 80, 112, 144] : [60, 100, 140];
  const ex = -Math.sin(rot) * 1.6 * s, ey = Math.cos(rot) * 1.6 * s, mitt = hqLoop(hqPawPts(pc[0], pc[1], rx, ry, rot, nT, nT === 4 ? 32 : 40, 160, 0.075)), edge = hqLoop(hqPawPts(pc[0] + ex, pc[1] + ey, rx, ry, rot, nT, nT === 4 ? 32 : 40, 160, 0.075));
  // the ruff of fur round the wrist (part of the same outline: no line inside)
  const ruff = []; for (let i = 0; i < 4; i++) { const u = -1 + i * 0.667, x = wr[0] + nx * w1 * u * 1.05, y = wr[1] + ny * w1 * u * 1.05, a = Math.atan2(pc[1] - wr[1], pc[0] - wr[0]) * 180 / Math.PI + u * 40; ruff.push([hqTuft(x, y, a, 2 * s, 3.4 * s, 0.2), F]); }
  let out = hqUnionF([[limb, F], [edge, dk], [mitt, F]].concat(ruff));
  if (!mit) { const pp = hqAt(pc[0], pc[1], rx * 0.1, ry * 0.1, rot, 250); out += hqPad(id, pp[0], pp[1], rx * 0.42, ry * 0.34, 17); }
  out += hqToes(id, pc[0], pc[1], rx, ry, rot, angs, lt, !mit, nT === 4 ? 0.17 : 0.2);
  if (mit) out += `<path d="M${pt(pc[0] - rx * 0.9, pc[1] - ry * 0.2)}q${r1(2 * s)} ${r1(-4.5 * s)} ${r1(5.5 * s)} ${r1(-3.6 * s)}" ${STRw(1.6)}/>` + hqPad(id, pc[0], pc[1] + ry * 0.1, rx * 0.4, ry * 0.32, 17);
  if (kind === 'claw') angs.forEach(a => { const q = hqAt(pc[0], pc[1], rx * 1.02, ry * 1.02, rot, a), r = (a + 12) * Math.PI / 180 + rot, ux = Math.cos(r), uy = Math.sin(r), bx = q[0], by = q[1], w = 1.5 * s, L2 = 4.4 * s;
    out += `<path d="M${pt(bx - uy * w, by + ux * w)}Q${pt(bx + ux * L2 * 0.8 - uy * w * 0.5, by + uy * L2 * 0.8 + ux * w * 0.5)} ${pt(bx + ux * L2 + uy * 1 * s, by + uy * L2 - ux * 1 * s)}Q${pt(bx + ux * L2 * 0.4 + uy * w, by + uy * L2 * 0.4 - ux * w)} ${pt(bx + uy * w, by - ux * w)}Z" fill="url(#${id}hqC)" ${OLw(1.1)}/>` +
      `<path d="M${pt(bx + ux * L2 * 0.25 - uy * w * 0.25, by + uy * L2 * 0.25 + ux * w * 0.25)}Q${pt(bx + ux * L2 * 0.55, by + uy * L2 * 0.55)} ${pt(bx + ux * L2 * 0.78 + uy * 0.3 * s, by + uy * L2 * 0.78 - ux * 0.3 * s)}" fill="none" stroke="#FFFFFF" stroke-width="${r1(0.7 * s)}" stroke-linecap="round" opacity=".9"/>`; });
  return out;
}

/* a foot, planted (its sole on the floor, y = 0): a round paw a little flattened by its weight, its toes splayed a
   touch along its front (soft grooves between, a lighter tuft over each knuckle, a bean under each), a little thickness
   at its edge, a ruff of fur over the ankle, all one outline, right under the coat (null: the foot as it was). sole: the same foot seen from below as it lifts (its pad and beans), which the GPU fades in as
   the foot steps */
function hqLeg(f, g, F, footC, sole) {
  const L = f.legs, t = LEG_ALIAS[L.t] || L.t, kind = { nub: 'nub', paw: 'paw', stump: 'stump' }[t];
  if (!kind) return null;
  const s = L.size || 1, x = -g.lx, ub = bodyBottomAt(g.poly, x), top = Math.min(g.yb + 6, (ub == null ? g.yb : ub) - 6), pal = f.pal, dk = pal.dk, lt = pal.lt || '#FFFFFF', id = g.hqCoat ? g.hqCoat[1].slice(0, -2) : 'pp0';
  const st = kind === 'stump', rx = (st ? 13 : 12.4) * s, ry = 7.8, cx = x - (st ? 0 : 1 * s), cy = -8.4, angs = [50, 90, 130];
  let out = '';
  // (no leg shows: the paw sits right under the coat, as a chibi's does; lw: the ruff's width)
  const lw = 9 * s;
  // the paw (flattened under its weight), its edge's thickness, the ruff over the ankle: one outline
  const paw = hqLoop(hqPawPts(cx, cy, rx, ry, 0, 3, 32, 148, 0.1).map(([px, py]) => [px, py > cy ? cy + (py - cy) * 0.84 : py])), edge = hqLoop(hqPawPts(cx, cy + 1.4, rx, ry, 0, 3, 32, 148, 0.1).map(([px, py]) => [px, py > cy + 1.4 ? cy + 1.4 + (py - cy - 1.4) * 0.84 : py]));
  const ruff = []; for (let i = 0; i < 5; i++) { const u = -1 + i * 0.5; ruff.push([hqTuft(cx + u * rx * 0.55, cy - ry * 0.82 + Math.abs(u) * 1.2, -90 + u * 40, 2.1 * s, 3.4 * s, 0.25), F]); }
  out += hqUnionF([[edge, dk], [paw, F]].concat(ruff));
  out += hqToes(id, cx, cy, rx, ry * 0.84, 0, angs, lt, !st, 0.15);
  if (st) angs.forEach(a => { const q = hqAt(cx, cy, rx * 0.86, ry * 0.7, 0, a); out += `<ellipse cx="${r1(q[0])}" cy="${r1(q[1] + 0.6)}" rx="${r1(2.6 * s)}" ry="1.7" fill="#FFFFFF" ${OLw(1.1)}/><ellipse cx="${r1(q[0] - 0.7 * s)}" cy="${r1(q[1] + 0.2)}" rx="${r1(0.9 * s)}" ry=".45" fill="#FFFFFF"/>`; });
  if (!sole) return out;
  // seen from below as it lifts: the sole, its big pad, a bean on each toe
  let so = hqUnionF([[hqLoop(hqPawPts(cx, cy + 0.6, rx, ry * 1.05, 0, 3, 32, 148, 0.07)), F]].concat(ruff));
  so += hqPad(id, cx, cy + 2.4, rx * 0.46, ry * 0.46, 0);
  [[-0.62, 0.1], [0, -0.32], [0.62, 0.1]].forEach(([u, v]) => { so += hqPad(id, cx + u * rx * 0.74, cy + 1 + v * ry * 0.9 - ry * 0.2, rx * 0.17, rx * 0.14, u * 25); });
  return so;
}

/* the eyes (round 3: cute): each its own shape and colours still, the eye nearly all iris and pupil, as the game's own
   eyes are: a dark eye with the iris's colour glowing up from its bottom (as strong as the pet's own eye shows it: a
   black sparkle eye stays black), a big pupil, a soft shade under the upper lid, a big bright catchlight (a star on a
   sparkle eye), a small one low on the other side and a tiny third, a thin rim of light along its lower edge (null: the
   eye as it was, with hqGloss) */
const HQ_EYE = { round: [0.84, 1.06, 0.75], big: [1, 1.2, 0.85], sparkle: [0.86, 1.1, 0.22], star: [0.86, 1.06, 0.3], button: [0.84, 0.84, 0.18], hetero: [0.84, 1.04, 1] };
function hqEye(t, x, y, r, f, idx, id) {
  const sz = HQ_EYE[t]; if (!sz) return null;
  const rx = r * sz[0], ry = r * sz[1], ik = sz[2], two = idx === 1 && t === 'hetero', cid = `${id}hqE${idx}`, E = (cx, cy, a, b, at) => `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(a)}" ry="${r1(b)}" ${at}/>`, I = `url(#${id}hqI${two ? 2 : ''})`;
  let o = `<clipPath id="${cid}">${E(x, y, rx, ry, '')}</clipPath>` + E(x, y, rx, ry, INK) + `<g clip-path="url(#${cid})">`;
  // the iris: nearly the whole eye, its colour strongest at the bottom; the big pupil over it lets a little show through
  o += E(x, y + ry * 0.1, rx * 0.94, ry * 0.94, `fill="${I}" opacity="${ik}"`);
  if (t === 'star') o += `<path fill="${f.pal.iris}" d="${starPath5(x, y + ry * 0.05, r * 0.62)}"/>`;
  else o += E(x, y + ry * 0.02, rx * 0.6, ry * 0.66, `${INK} opacity="${ik > 0.5 ? 0.82 : 0.5}"`);
  o += E(x, y - ry * 1.02, rx * 1.4, ry * 0.62, `fill="url(#${id}hqL)" opacity=".7"`) + E(x, y + ry * 0.62, rx * 0.58, ry * 0.24, `fill="#FFFFFF" opacity="${0.12 + ik * 0.12}"`) + '</g>';
  const a0 = 25 * Math.PI / 180, a1 = 125 * Math.PI / 180, P0 = [x + Math.cos(a0) * rx * 0.9, y + Math.sin(a0) * ry * 0.9], P1 = [x + Math.cos(a1) * rx * 0.9, y + Math.sin(a1) * ry * 0.9];
  o += `<path d="M${pt(P0[0], P0[1])}A${r1(rx * 0.9)} ${r1(ry * 0.9)} 0 0 1 ${pt(P1[0], P1[1])}" fill="none" stroke="#FFFFFF" stroke-width="${r1(Math.max(0.7, r * 0.07))}" stroke-linecap="round" opacity=".45"/>`;
  // the catchlights: big and bright
  o += t === 'sparkle' ? `<path fill="#FFFFFF" d="${starPath(x + rx * 0.26, y - ry * 0.34, r * 0.6)}"/>` : E(x + rx * 0.3, y - ry * 0.38, r * 0.36, r * 0.4, 'fill="#FFFFFF"');
  o += `<circle cx="${r1(x - rx * 0.36)}" cy="${r1(y + ry * 0.4)}" r="${r1(r * 0.17)}" fill="#FFFFFF"/><circle cx="${r1(x + rx * 0.5)}" cy="${r1(y + ry * 0.2)}" r="${r1(r * 0.07)}" fill="#FFFFFF" opacity=".85"/>`;
  return o;
}
/* the gradients: the iris (and the odd eye's), the shadow under the lid, the blush, a pad, a claw */
function hqDefs(id, f) {
  const ink = '#2B2433', ck = f.pal.cheek || '#FF9AB0', bean = hqBean(f), ir = c => { c = c || '#5A9FE0'; let rich = c; try { const [h, s2, l] = hex2hsl(c); rich = hsl2hex(h, Math.min(100, s2 + 15), Math.min(80, l + 22)); } catch (e) {}
    return `<stop offset="0" stop-color="${mixHex(c, ink, 0.75)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${rich}"/>`; };
  return `<linearGradient id="${id}hqI" x1="0" y1="0" x2="0" y2="1">${ir(f.pal.iris)}</linearGradient><linearGradient id="${id}hqI2" x1="0" y1="0" x2="0" y2="1">${ir(f.eyes.iris2 || f.pal.iris)}</linearGradient>` +
    `<radialGradient id="${id}hqL" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="${ink}" stop-opacity=".75"/><stop offset="1" stop-color="${ink}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${id}hqB"><stop offset="0" stop-color="${ck}" stop-opacity=".95"/><stop offset=".55" stop-color="${ck}" stop-opacity=".55"/><stop offset="1" stop-color="${ck}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${id}hqP" cx=".42" cy=".38" r=".65"><stop offset="0" stop-color="${mixHex(bean, '#FFFFFF', 0.45)}"/><stop offset=".6" stop-color="${bean}"/><stop offset="1" stop-color="${mixHex(bean, '#B04A78', 0.3)}"/></radialGradient>` +
    `<linearGradient id="${id}hqG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6C8"/><stop offset=".35" stop-color="#FFD54F"/><stop offset=".75" stop-color="#E0A322"/><stop offset="1" stop-color="#A8680F"/></linearGradient>` +
    `<linearGradient id="${id}hqS" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".4" stop-color="#DCE4F0"/><stop offset=".75" stop-color="#A9B4C8"/><stop offset="1" stop-color="#6F7A92"/></linearGradient>` +
    `<linearGradient id="${id}hqC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFDF6"/><stop offset=".6" stop-color="#EFE6D6"/><stop offset="1" stop-color="#B9AE9E"/></linearGradient>`;
}
// (the round-1 gloss, for eye kinds hqEye leaves as they were)
function hqGloss(f, g, id) {
  const t = f.eyes.t; if (!['oval', 'dot'].includes(t)) return '';
  return g.eyes.map(([x, y, r]) => { const rx = r * (t === 'oval' ? 0.5 : 0.6), ry = r * (t === 'oval' ? 1.05 : 0.6);
    return `<circle cx="${r1(x - rx * 0.42)}" cy="${r1(y - ry * 0.5)}" r="${r1(r * 0.13)}" fill="#FFFFFF" opacity=".9"/><ellipse cx="${r1(x + rx * 0.05)}" cy="${r1(y + ry * 0.72)}" rx="${r1(rx * 0.42)}" ry="${r1(ry * 0.1)}" fill="#FFFFFF" opacity=".35"/>`; }).join('');
}
function hqBlush(f, g, id) {
  const k = g.k, x = g.cx, y = g.cy;
  return `<g class="p-cheeks">${[-x, x].map(cx => `<ellipse cx="${r1(cx)}" cy="${r1(y)}" rx="${r1(10 * k)}" ry="${r1(6.4 * k)}" fill="url(#${id}hqB)"/><ellipse cx="${r1(cx - 2.6 * k)}" cy="${r1(y - 1.8 * k)}" rx="${r1(2.2 * k)}" ry="${r1(1.1 * k)}" fill="#FFFFFF" opacity=".5"/>`).join('')}</g>`;
}
// (round 2: the eyes a little bigger)
function hqBigEyes(g) { g.eyes = g.eyes.map(e => [e[0], e[1], e[2] * 1.12]); g.er *= 1.12; }
// where the gems sit (the brow jewel, the stage's gem), in the picture's units: the GPU makes them twinkle
function hqGems(f, sc) {
  const g = petGeom(f); hqBigEyes(g);
  const X = f.x || {}, k = g.k, LG = X.gold, gemKey = f.stage >= 2 ? STAGE_GEM[f.stage] : null, out = [], head = g.ey - g.er * 1.15 - 9 * k, CL = chestLayout(g);
  if (LG) out.push([0, head, k * 1.15]);
  if (gemKey && X.gem) { if (X.gem === 'head' && !LG && f.eyes.t !== 'triple' && f.eyes.t !== 'quad') out.push([0, head, k]); else if (X.armor) out.push([0, CL.cy - CL.hh * 0.1, Math.min(k, CL.hh * 0.82 / 13.5)]); else out.push([0, CL.gy, CL.gs]); }
  if (X.halo === 'crown') out.push([0, g.top + 3 - 5.5, 0.55]);
  return out.map(([x, y, s]) => [x * sc, y * sc, s * sc]);
}

/* ---------- v477d PP, round 3: jewels, a crown and armour of real gold and metal ---------- */
let HQ_GID = 0;
// a cut jewel in the game's shape (a diamond): a bright table, four facets each its own shade (light from the upper left,
// a deeper hue below as if light bent through it), a crisp sparkle, the ink edge; glow: a soft halo of its light behind it
function hqGemSVG(c, x, y, k, glow) {
  const u = 'hqj' + (++HQ_GID), P = (a, b) => pt(x + a * k, y + b * k), ink = '#2B2433';
  let h2 = c; try { const [h, s2, l] = hex2hsl(c); h2 = hsl2hex(h + 28, Math.min(100, s2 + 10), Math.max(18, l - 18)); } catch (e) {}
  const lt = mixHex(c, '#FFFFFF', 0.6), dk = mixHex(h2, ink, 0.35), md = mixHex(c, h2, 0.5);
  let o = `<defs><linearGradient id="${u}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="${lt}"/><stop offset="1" stop-color="${c}"/></linearGradient>` +
    (glow ? `<radialGradient id="${u}g"><stop offset="0" stop-color="${lt}" stop-opacity=".7"/><stop offset=".45" stop-color="${c}" stop-opacity=".28"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>` : '') + '</defs>';
  if (glow) o += `<circle cx="${r1(x)}" cy="${r1(y - k)}" r="${r1(12 * k)}" fill="url(#${u}g)"/>`;
  // outer points T R B L, the table's points t r b l
  const T = [0, -7], R = [6.5, -1], B = [0, 6.5], L = [-6.5, -1], cx0 = 0, cy0 = -1.6, q = 0.42, tb = [T, R, B, L].map(([a, b]) => [cx0 + (a - cx0) * q, cy0 + (b - cy0) * q]);
  const F = (p1, p2, p3, p4, col) => `<path d="M${P(...p1)}L${P(...p2)}L${P(...p3)}L${P(...p4)}Z" fill="${col}"/>`;
  o += `<path d="M${P(...T)}L${P(...R)}L${P(...B)}L${P(...L)}Z" fill="${c}" ${OL2}/>`;
  o += F(T, tb[0], tb[3], L, lt) + F(T, R, tb[1], tb[0], mixHex(c, '#FFFFFF', 0.25)) + F(L, tb[3], tb[2], B, md) + F(R, B, tb[2], tb[1], dk);
  o += `<path d="M${P(...tb[0])}L${P(...tb[1])}L${P(...tb[2])}L${P(...tb[3])}Z" fill="url(#${u}t)"/>`;
  // the facets' edges, fine and light; the edge round it dark; a sparkle on the table
  o += `<path d="M${P(...T)}L${P(...tb[0])}M${P(...R)}L${P(...tb[1])}M${P(...B)}L${P(...tb[2])}M${P(...L)}L${P(...tb[3])}" stroke="#FFFFFF" stroke-width="${r1(0.5 * k)}" opacity=".55"/>`;
  o += `<path d="M${P(...T)}L${P(...R)}L${P(...B)}L${P(...L)}Z" fill="none" stroke="${ink}" stroke-width="${r1(2.2)}" stroke-linejoin="round"/>`;
  o += `<path d="${starPath(x - 1.6 * k, y - 3.2 * k, 2.2 * k)}" fill="#FFFFFF"/><circle cx="${r1(x + 2.2 * k)}" cy="${r1(y + 1.4 * k)}" r="${r1(0.5 * k)}" fill="#FFFFFF" opacity=".8"/>`;
  return o;
}
// a crown of real gold: a bevelled band (bright along its top, deep along its lip), raised points with round balls on
// their tips, fine engraved scrolls, a cut jewel in its front and little round stones set in its band
function hqCrownSVG(g, LG) {
  const y = g.top + 3, id = g.hqCoat ? g.hqCoat[1].slice(0, -2) : 'pp0', P = (a, b) => pt(a, y + b), G = `url(#${id}hqG)`, dg = '#9A5E0C';
  const body = `M${P(-14, 3)}L${P(-17, -13)}L${P(-7, -6)}L${P(0, -17)}L${P(7, -6)}L${P(17, -13)}L${P(14, 3)}Z`;
  let o = `<g class="p-halo p-hqcrown">`;
  // its thickness: the back of the band, deeper gold, a little below
  o += `<path d="M${P(-14, 1)}Q${P(0, 6.4)} ${P(14, 1)}L${P(14, 3.6)}Q${P(0, 8)} ${P(-14, 3.6)}Z" fill="${dg}" ${OLw(2.2)}/>`;
  o += `<path d="${body}" fill="${G}" ${OLw(2.4)}/>`;
  // the balls on its points
  [[-17, -13, 2.4], [0, -17, 2.8], [17, -13, 2.4]].forEach(([a, b, r]) => { o += `<circle cx="${r1(a)}" cy="${r1(y + b - r * 0.6)}" r="${r1(r)}" fill="${G}" ${OLw(1.6)}/><circle cx="${r1(a - r * 0.35)}" cy="${r1(y + b - r * 0.95)}" r="${r1(r * 0.35)}" fill="#FFFFFF" opacity=".9"/>`; });
  // the points' bevels: a light edge on their upper left, a deep one on their right
  o += `<path d="M${P(-15.6, -10.5)}L${P(-13.6, 0)}M${P(-1, -14.5)}L${P(-5.6, -6)}M${P(15.6, -10.5)}L${P(9, -5.4)}" stroke="#FFF7D0" stroke-width=".9" stroke-linecap="round" opacity=".9"/>`;
  o += `<path d="M${P(1.2, -14.5)}L${P(5.8, -6.4)}M${P(16, -10)}L${P(13.4, 1)}" stroke="${dg}" stroke-width=".9" stroke-linecap="round" opacity=".7"/>`;
  // engraved scrolls over the band
  o += `<path d="M${P(-11.5, -3.2)}q${pt(1.8, -3.4)} ${pt(4, -1.4)}q${pt(1, 1.2)} ${pt(-0.4, 1.8)}M${P(11.5, -3.2)}q${pt(-1.8, -3.4)} ${pt(-4, -1.4)}q${pt(-1, 1.2)} ${pt(0.4, 1.8)}" fill="none" stroke="${dg}" stroke-width=".75" stroke-linecap="round" opacity=".8"/>`;
  // the band: bright along its top, deep along its lip
  o += `<path d="M${P(-14.4, -1.6)}Q${P(0, 1.6)} ${P(14.4, -1.6)}L${P(14, 3)}Q${P(0, 6.2)} ${P(-14, 3)}Z" fill="${G}" ${OLw(1.8)}/>`;
  o += `<path d="M${P(-13.4, -0.6)}Q${P(0, 2.4)} ${P(13.4, -0.6)}" fill="none" stroke="#FFF7D0" stroke-width="1" opacity=".9"/><path d="M${P(-13.4, 2.6)}Q${P(0, 5.6)} ${P(13.4, 2.6)}" fill="none" stroke="${dg}" stroke-width=".9" opacity=".8"/>`;
  // little round stones set in the band, and the cut jewel in its front
  [[-8.6, '#5FB8F0'], [8.6, '#5FB8F0']].forEach(([a, c]) => { const b = 1.6 + Math.abs(a) * 0.0 - (a * a) / 400; o += `<circle cx="${r1(a)}" cy="${r1(y + b + 1.2)}" r="1.5" fill="${c}" ${OLw(1)}/><circle cx="${r1(a - 0.5)}" cy="${r1(y + b + 0.7)}" r=".5" fill="#FFFFFF"/>`; });
  o += hqGemSVG(LG ? LG.c : '#FF5C8A', 0, y - 5.5, 0.55);
  return o + '</g>';
}
// a breastplate of real metal on the chest (below the mouth, chestLayout): its thickness under it, a polished plate, a
// rim of gold trim round it, rivets, engraved scrolls, the chest's gem set in a bezel in its middle
function hqArmorSVG(g, f, c, id, gem, LG) {
  const CL = chestLayout(g), cy = CL.cy, hh = CL.hh, w = g.bellyRX * 1.05, M = `url(#${id}${LG ? 'hqG' : 'hqS'})`, trim = LG ? '#FFF0B0' : '#F2C94C', dkm = LG ? '#8E560C' : '#5E6880';
  const plate = (dy, sc) => { const S = (a, b) => pt(a * sc, cy + (b - cy) * sc + dy); return `M${S(-w, cy - hh * 0.55)}Q${S(0, cy - hh * 0.85)} ${S(w, cy - hh * 0.55)}L${S(w * 0.8, cy + hh * 0.3)}Q${S(0, cy + hh * 0.9)} ${S(-w * 0.8, cy + hh * 0.3)}Z`; };
  let o = `<path d="${plate(1.8, 1)}" fill="${dkm}" ${OL}/><path d="${plate(0, 1)}" fill="${M}" ${OL}/>`;
  o += `<path d="${plate(0, 0.84)}" fill="none" stroke="${trim}" stroke-width="1.8"/><path d="${plate(0, 0.76)}" fill="none" stroke="${dkm}" stroke-width=".7" opacity=".55"/>`;
  // a shine down its upper left
  o += `<path d="M${pt(-w * 0.62, cy - hh * 0.4)}Q${pt(-w * 0.45, cy - hh * 0.05)} ${pt(-w * 0.5, cy + hh * 0.2)}" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`;
  [[-0.8, -0.44], [0.8, -0.44], [-0.62, 0.16], [0.62, 0.16]].forEach(([a, b]) => { const x = a * w, y = cy + b * hh; o += `<circle cx="${r1(x)}" cy="${r1(y)}" r="1.15" fill="${trim}" stroke="${LINE}" stroke-width=".6"/><circle cx="${r1(x - 0.35)}" cy="${r1(y - 0.35)}" r=".4" fill="#FFFFFF"/>`; });
  o += `<path d="M${pt(-w * 0.3, cy + hh * 0.08)}q${pt(-w * 0.12, -hh * 0.3)} ${pt(-w * 0.3, -hh * 0.12)}M${pt(w * 0.3, cy + hh * 0.08)}q${pt(w * 0.12, -hh * 0.3)} ${pt(w * 0.3, -hh * 0.12)}" fill="none" stroke="${dkm}" stroke-width=".75" stroke-linecap="round" opacity=".7"/>`;
  const s2 = Math.min(g.k, hh * 0.82 / 13.5), gy = cy - hh * 0.1;
  o += `<ellipse cx="0" cy="${r1(gy - 0.3 * s2)}" rx="${r1(8 * s2)}" ry="${r1(8.6 * s2)}" fill="${trim}" ${OLw(1.4)}/>`;
  return o + hqGemSVG(gem || c, 0, gy, s2, !!gem);
}
// a shoulder plate of real metal: its thickness, the polished plate, a rim of trim, rivets, a cut jewel
function hqPauldronSVG(g, c, id, heavy, dx, one, LG) {
  const k = g.k, x = g.ax - 3 * k - (dx || 0), y = g.ay - 5 * k, w = (12 + heavy * 2) * k, h = 9 * k, M = `url(#${id}${LG ? 'hqG' : 'hqS'})`, trim = LG ? '#FFF0B0' : '#F2C94C', dkm = LG ? '#8E560C' : '#5E6880';
  const d = (dy, sc) => `M${pt(-w * sc, h * 0.5 * sc + dy)}Q${pt(-w * 1.05 * sc, -h * 0.8 * sc + dy)} ${pt(0, -h * sc + dy)}Q${pt(w * 0.9 * sc, -h * 0.7 * sc + dy)} ${pt(w * 0.75 * sc, h * 0.45 * sc + dy)}Q${pt(0, h * 1.15 * sc + dy)} ${pt(-w * sc, h * 0.5 * sc + dy)}Z`;
  let p = `<path d="${d(1.6, 1)}" fill="${dkm}" ${OL}/><path d="${d(0, 1)}" fill="${M}" ${OL}/><path d="${d(0, 0.8)}" fill="none" stroke="${trim}" stroke-width="1.6"/>`;
  p += `<path d="M${pt(-w * 0.62, h * 0.05)}Q${pt(-w * 0.6, -h * 0.45)} ${pt(-w * 0.05, -h * 0.62)}" fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" opacity=".75"/>`;
  [[-0.7, 0.3], [0.55, 0.28]].forEach(([a, b]) => { p += `<circle cx="${r1(a * w)}" cy="${r1(b * h)}" r="1" fill="${trim}" stroke="${LINE}" stroke-width=".55"/>`; });
  p += hqGemSVG(c, 0, -h * 0.05, k * 0.48);
  const plate = `<g transform="translate(${pt(x, y)})">${p}</g>`;
  return one ? plate : `<g class="p-pauldron">${plate}<g transform="scale(-1 1)">${plate}</g></g>`;
}
