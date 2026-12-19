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
const PET_HQ_ON = false;   // v478c: off again: the user prefers the 2.5D GPU look (the hq 3D shading looked low-res and heavy on the iPhone); window.__PET_HQ = 'all' still shows it
//   // v477h: on for every Cocopet (the user approved the roll-out)
let petHQSlow = false;   // v477h: set by PetGL when the hq drawing is too slow on this device: the plain GPU drawing then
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
  if (!f || w === 0 || !(PET_HQ_ON || w)) return false;   // (window.__PET_HQ = 0: the plain drawing, to compare)
  if (typeof st !== 'undefined' && st && st.lowFx) return false;   // v477g PP (Fewer effects: the plain GPU drawing)
  if (petHQSlow && !w) return false;
  return PET_HQ_ON || w === 'all' || PET_HQ_SEEDS.includes(f.seed);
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
const hqUnion = (ds, fill) => ds.map(d => `<path d="${d}" fill="none" stroke="${LINE}" stroke-width="5.6" stroke-linejoin="round"/>`).join('') + ds.map(d => `<path d="${d}" fill="${fill}"/>`).join('') + hqCelOf(ds.map(d => [d, fill]));
/* v478d PP: the painted 2.5D look (PET_ART_ON: the better-drawn arms, feet, frills, crown, jewels and armour of the prototype
   on every pet, without the GPU's light): their volume painted in, a soft shade along each piece's underside (the light
   from the top front, so a mirrored arm or foot is lit alike): inside the pieces, a soft dark fill, then the pieces again
   a little higher over it, so only a crescent of it shows along their lower edges. HQ_CEL: set by petSVG round the arms
   and the feet it draws so ([colour, its opacity, the shift up]) */
const PET_ART_ON = true;
function petArt() { const w = typeof window !== 'undefined' ? window.__PET_ART : undefined; return w === 0 ? false : PET_ART_ON; }
let HQ_CEL = null, HQ_CID = 0;
function hqCelOf(parts) {
  if (!HQ_CEL || !parts.length) return '';
  const [c, a, dy, dx] = HQ_CEL, u = 'hqcl' + (++HQ_CID);
  return `<clipPath id="${u}">${parts.map(([d]) => `<path d="${d}"/>`).join('')}</clipPath><g clip-path="url(#${u})"><rect x="-300" y="-400" width="600" height="600" fill="${c}" opacity="${a}"/>` +
    `<g transform="translate(${r1(dx || 0)} ${r1(-dy)})">${parts.map(([d, fl]) => `<path d="${d}" fill="${fl}"/>`).join('')}</g></g>`;
}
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
const hqUnionF = parts => parts.map(([d]) => `<path d="${d}" fill="none" stroke="${LINE}" stroke-width="5.2" stroke-linejoin="round"/>`).join('') + parts.map(([d, c]) => `<path d="${d}" fill="${c}"/>`).join('') + hqCelOf(parts);   // v478d PP (hqCelOf)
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
  const kind = { nub: 'nub', paw: 'paw', claw: 'claw', mitten: 'mitten' }[t]; if (!kind) return hqArm2(t, s, F, f, id);   // v477e PP (every other kind: hqArm2)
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
  const L = f.legs, t = LEG_ALIAS[L.t] || L.t, kind = { nub: 'nub', paw: 'paw', stump: 'stump', ribbon: 'paw', spiked: 'paw' }[t];
  if (!kind) return sole ? null : hqLeg2(f, g, F, footC, t);   // v477f PP (every other kind of foot: hqLeg2)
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
  // v477f PP: (ribbon shoes: a bow of ribbon on top; spiked boots: horn spikes over the toes and a studded band)
  // v477g PP: ribbon shoes: a ribbon strapped over the paw and a big bow on top of it, its loops shaded, two tails
  if (t === 'ribbon') { const S2 = pal.sec, sl = mixHex(S2, '#FFFFFF', 0.5), sd2 = mixHex(S2, '#2B2433', 0.3), bx = cx - 0.5 * s, by = cy - ry * 0.7, L2 = 10.5 * s, H2 = 6.4 * s, [gd2, gu2] = hqGrad([[0, sl], [0.55, S2], [1, sd2]], 0, 1);
    out += gd2 + `<path d="M${pt(cx - rx * 0.92, cy - ry * 0.05)}Q${pt(cx, cy - ry * 0.55)} ${pt(cx + rx * 0.92, cy - ry * 0.05)}L${pt(cx + rx * 0.9, cy + ry * 0.1)}Q${pt(cx, cy - ry * 0.4)} ${pt(cx - rx * 0.9, cy + ry * 0.1)}Z" fill="${gu2}" ${OLw(1.2)}/>`;
    out += [-1, 1].map(d => `<path d="M${pt(bx, by)}C${pt(bx + d * L2 * 0.45, by - H2 * 1.05)} ${pt(bx + d * L2 * 1.1, by - H2 * 0.85)} ${pt(bx + d * L2, by + H2 * 0.15)}C${pt(bx + d * L2 * 0.9, by + H2 * 0.85)} ${pt(bx + d * L2 * 0.35, by + H2 * 0.55)} ${pt(bx, by)}Z" fill="${gu2}" ${OLw(1.5)}/>` +
      `<path d="M${pt(bx + d * L2 * 0.25, by - H2 * 0.2)}Q${pt(bx + d * L2 * 0.6, by - H2 * 0.45)} ${pt(bx + d * L2 * 0.78, by + H2 * 0.05)}" fill="none" stroke="${sd2}" stroke-width="${r1(0.8 * s)}" stroke-linecap="round" opacity=".6"/>` +
      `<path d="M${pt(bx + d * L2 * 0.3, by - H2 * 0.62)}Q${pt(bx + d * L2 * 0.62, by - H2 * 0.85)} ${pt(bx + d * L2 * 0.88, by - H2 * 0.45)}" fill="none" stroke="#FFFFFF" stroke-width="${r1(0.9 * s)}" stroke-linecap="round" opacity=".8"/>`).join('');
    out += `<ellipse cx="${r1(bx)}" cy="${r1(by + 0.2 * s)}" rx="${r1(2.2 * s)}" ry="${r1(2.4 * s)}" fill="${gu2}" ${OLw(1.4)}/><ellipse cx="${r1(bx - 0.6 * s)}" cy="${r1(by - 0.6 * s)}" rx="${r1(0.7 * s)}" ry="${r1(0.5 * s)}" fill="#FFFFFF" opacity=".85"/>`; }
  if (t === 'spiked') { const [gd, gu] = hqGrad([[0, '#FFF9EA'], [0.6, '#F3E3C3'], [1, '#B9A27A']], 1, 1);
    out += gd + [[-0.55, -14], [0, 0], [0.55, 14]].map(([u, a]) => { const bx = cx + u * rx * 0.75, by = cy - ry * 0.55 + Math.abs(u) * 2, r = a * Math.PI / 180, ux = Math.sin(r), uy = -Math.cos(r), w = 2.8 * s, h = 6.5 * s;
      return `<path d="M${pt(bx - w, by + 1)}Q${pt(bx - w * 0.4 + ux * h * 0.5, by + uy * h * 0.5)} ${pt(bx + ux * h, by + uy * h)}Q${pt(bx + w * 0.5 + ux * h * 0.4, by + uy * h * 0.4)} ${pt(bx + w, by + 1)}Z" fill="${gu}" ${OLw(1.3)}/><path d="M${pt(bx - w * 0.35, by)}Q${pt(bx - w * 0.2 + ux * h * 0.4, by + uy * h * 0.45)} ${pt(bx + ux * h * 0.85, by + uy * h * 0.85)}" fill="none" stroke="#FFFFFF" stroke-width=".7" opacity=".85"/>`; }).join('') +
      [-0.7, -0.35, 0, 0.35, 0.7].map(u => `<circle cx="${r1(cx + u * rx * 0.8)}" cy="${r1(cy + ry * 0.05 - Math.abs(u) * 0.6)}" r="${r1(0.9 * s)}" fill="#F3E3C3" stroke="${LINE}" stroke-width=".5"/>`).join(''); }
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
  // (v593 HG: no crown's glint: the pets' own crown is no longer drawn, 02b)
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

/* ---------- v477e PP: every other kind of arm drawn better ----------
   One limb for all of them: a round soft shoulder at the root (it sits on the body's edge: the body's outline is left
   out over it), an upper arm, a slight bend at the elbow, a forearm tapering to the wrist, a ruff of fur at the wrist
   where the hand is not fur; then the hand of its kind. The left arm, from its shoulder (0, 0); s its size */
const hqCirc = ([x, y], r) => `M${pt(x + r, y)}A${r1(r)} ${r1(r)} 0 1 0 ${pt(x - r, y)}A${r1(r)} ${r1(r)} 0 1 0 ${pt(x + r, y)}Z`;
function hqTaper(a, b, ra, rb) { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  return `M${pt(a[0] + nx * ra, a[1] + ny * ra)}L${pt(b[0] + nx * rb, b[1] + ny * rb)}L${pt(b[0] - nx * rb, b[1] - ny * rb)}L${pt(a[0] - nx * ra, a[1] - ny * ra)}Z`; }
// the limb from the shoulder to a hand at H (its middle), bent a little outward at the elbow: [its pieces, the wrist, the
// way the forearm points (unit), the wrist's half width]
function hqLimb(s, H, w0, w1, reach) {
  const sh = [1.2 * s, -1 * s], u = reach == null ? 0.62 : reach, wr = [sh[0] + (H[0] - sh[0]) * u, sh[1] + (H[1] - sh[1]) * u], m = [(sh[0] + wr[0]) / 2, (sh[1] + wr[1]) / 2];
  const dx = wr[0] - sh[0], dy = wr[1] - sh[1], l = Math.hypot(dx, dy) || 1, el = [m[0] - 0.8 * s * Math.abs(dy) / l, m[1] - 0.3 * s], we = Math.max(w0, w1) * 0.94;
  const fd = [wr[0] - el[0], wr[1] - el[1]], fl = Math.hypot(fd[0], fd[1]) || 1;
  return { parts: [hqCirc(sh, w0), hqTaper(sh, el, w0, we), hqCirc(el, we), hqTaper(el, wr, we, w1), hqCirc(wr, w1)], wr, dir: [fd[0] / fl, fd[1] / fl], w1, el, sh }; }
// a ruff of fur round the wrist, its tufts pointing down the hand
function hqWristRuff(L, s, n) { const out = [], a0 = Math.atan2(L.dir[1], L.dir[0]) * 180 / Math.PI, nx = -L.dir[1], ny = L.dir[0];
  for (let i = 0; i < (n || 4); i++) { const u = -1 + i * 2 / ((n || 4) - 1); out.push(hqTuft(L.wr[0] + nx * L.w1 * u * 0.95, L.wr[1] + ny * L.w1 * u * 0.95, a0 + u * 40, 1.5 * s, 2.5 * s, 0.2)); } return out; }
// a gradient of its own (inline, with a unique id): [the defs, its url]
function hqGrad(stops, x2, y2, radial) { const u = 'hqa' + (++HQ_GID), st = stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('');
  return [radial ? `<defs><radialGradient id="${u}">${st}</radialGradient></defs>` : `<defs><linearGradient id="${u}" x1="0" y1="0" x2="${x2 == null ? 0 : x2}" y2="${y2 == null ? 1 : y2}">${st}</linearGradient></defs>`, `url(#${u})`]; }
// a paw on the end of a limb (as hqArm's): its mitt with its edge, toes, beans and pads, claws or not
function hqPawEnd(id, pc, rx, ry, rot, nT, F, pal, claws) {
  const dk = pal.dk, lt = pal.lt || '#FFFFFF', angs = nT === 4 ? [48, 80, 112, 144] : [60, 100, 140], ex = -Math.sin(rot) * 1.5, ey = Math.cos(rot) * 1.5;
  const parts = [[hqLoop(hqPawPts(pc[0] + ex, pc[1] + ey, rx, ry, rot, nT, nT === 4 ? 32 : 40, 160, 0.075)), dk], [hqLoop(hqPawPts(pc[0], pc[1], rx, ry, rot, nT, nT === 4 ? 32 : 40, 160, 0.075)), F]];
  const pp = hqAt(pc[0], pc[1], rx * 0.1, ry * 0.1, rot, 250);
  let over = hqPad(id, pp[0], pp[1], rx * 0.42, ry * 0.34, 17) + hqToes(id, pc[0], pc[1], rx, ry, rot, angs, lt, true, nT === 4 ? 0.17 : 0.2);
  if (claws) angs.forEach(a => { const q = hqAt(pc[0], pc[1], rx * 1.02, ry * 1.02, rot, a), r = (a + 12) * Math.PI / 180 + rot, ux = Math.cos(r), uy = Math.sin(r), w = 1.4, L2 = 4.2;
    over += `<path d="M${pt(q[0] - uy * w, q[1] + ux * w)}Q${pt(q[0] + ux * L2 * 0.8 - uy * w * 0.5, q[1] + uy * L2 * 0.8 + ux * w * 0.5)} ${pt(q[0] + ux * L2 + uy, q[1] + uy * L2 - ux)}Q${pt(q[0] + ux * L2 * 0.4 + uy * w, q[1] + uy * L2 * 0.4 - ux * w)} ${pt(q[0] + uy * w, q[1] - ux * w)}Z" fill="url(#${id}hqC)" ${OLw(1.1)}/>`; });
  return { parts, over }; }
function hqArm2(t, s, F, f, id) {
  // (its fist set a little further out than the old drawing's hand: the shoulder now sits on the body's edge)
  const pal = f.pal, dk = pal.dk, lt = pal.lt || '#FFFFFF', H = (ARM_HAND[t] || [-4, 13, 8]).slice(0, 2).map((v, i) => (v - (i ? 0 : 3)) * s), crys = f.x && f.x.gold && f.x.leg ? f.x.leg.b : (f.stage >= 2 ? GEMS[STAGE_GEM[f.stage]].color : pal.sec);
  const P = (x, y) => [x * s, y * s];
  let defs = '', parts, over = '';
  switch (t) {
    case 'long': case 'spike': case 'ribbon': {
      const L = hqLimb(s, t === 'long' ? P(-8, 16.5) : t === 'spike' ? P(-6, 13) : P(-4.5, 13.5), 7.2 * s, 5.4 * s, t === 'long' ? 0.66 : 0.58);
      const pc = [L.wr[0] + L.dir[0] * 6.4 * s, L.wr[1] + L.dir[1] * 6.4 * s], E = hqPawEnd(id, pc, 7.8 * s, 7 * s, 0.3, t === 'long' ? 4 : 3, F, pal, t === 'spike');
      parts = L.parts.map(d => [d, F]).concat(E.parts).concat(hqWristRuff(L, s).map(d => [d, F])); over = E.over;
      if (t === 'spike') { const [gd, gu] = hqGrad([[0, '#FFF9EA'], [0.6, '#F3E3C3'], [1, '#B9A27A']], 1, 1); defs += gd;
        // three horn spikes along its outside, each shaded with a light edge
        [[0.3, 1], [0.62, 0.9], [0.88, 0.75]].forEach(([u, k2], i) => { const a = i < 2 ? [L.sh, L.el] : [L.el, L.wr], uu = i === 0 ? 0.7 : i === 1 ? 0.25 : 0.6, x = a[0][0] + (a[1][0] - a[0][0]) * uu, y = a[0][1] + (a[1][1] - a[0][1]) * uu, dx = a[1][0] - a[0][0], dy = a[1][1] - a[0][1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l, w = 3 * s * k2, h = 8 * s * k2, rr = (i < 2 ? 6 : 5.4) * s;
          const bx = x + nx * rr * 0.8, by = y + ny * rr * 0.8, tx = bx + nx * h - dx / l * h * 0.35, ty = by + ny * h - dy / l * h * 0.35;
          over += `<path d="M${pt(bx - dx / l * w, by - dy / l * w)}Q${pt((bx + tx) / 2 - dx / l * w * 0.5, (by + ty) / 2 - dy / l * w * 0.5)} ${pt(tx, ty)}Q${pt((bx + tx) / 2 + dx / l * w * 0.7, (by + ty) / 2 + dy / l * w * 0.7)} ${pt(bx + dx / l * w, by + dy / l * w)}Z" fill="${gu}" ${OLw(1.4)}/><path d="M${pt(bx - dx / l * w * 0.4, by - dy / l * w * 0.4)}Q${pt((bx + tx) / 2 - dx / l * w * 0.2, (by + ty) / 2 - dy / l * w * 0.2)} ${pt(tx - nx * 1.2, ty - ny * 1.2)}" fill="none" stroke="#FFFFFF" stroke-width=".8" stroke-linecap="round" opacity=".85"/>`; }); }
      if (t === 'ribbon') { const S2 = pal.sec, sd = mixHex(S2, '#2B2433', 0.3), sl = mixHex(S2, '#FFFFFF', 0.45), nx = -L.dir[1], ny = L.dir[0];
        // wraps of ribbon round the forearm, each a band with a light top edge and a deeper lower one, and a loose end
        [0.35, 0.68].forEach(u => { const x = L.el[0] + (L.wr[0] - L.el[0]) * u, y = L.el[1] + (L.wr[1] - L.el[1]) * u, w = (5.6 - u * 0.8) * s, d = 1.5 * s;
          over += `<path d="M${pt(x + nx * w - L.dir[0] * d, y + ny * w - L.dir[1] * d)}L${pt(x - nx * w - L.dir[0] * d + L.dir[0] * 1.2 * s, y - ny * w - L.dir[1] * d + L.dir[1] * 1.2 * s)}L${pt(x - nx * w + L.dir[0] * d + L.dir[0] * 1.2 * s, y - ny * w + L.dir[1] * d + L.dir[1] * 1.2 * s)}L${pt(x + nx * w + L.dir[0] * d, y + ny * w + L.dir[1] * d)}Z" fill="${S2}" ${OLw(1.2)}/><path d="M${pt(x + nx * w * 0.85 - L.dir[0] * d * 0.5, y + ny * w * 0.85 - L.dir[1] * d * 0.5)}L${pt(x - nx * w * 0.5 - L.dir[0] * d * 0.5 + L.dir[0] * s, y - ny * w * 0.5 - L.dir[1] * d * 0.5 + L.dir[1] * s)}" stroke="${sl}" stroke-width="${r1(0.9 * s)}" stroke-linecap="round"/>`; });
        over += rope(`M${pt(L.el[0] - L.dir[1] * 5 * s, L.el[1] + L.dir[0] * 5 * s)}q${pt(4 * s, 3 * s)} ${pt(3 * s, 9 * s)}`, 2.4, S2) + `<path d="M${pt(L.el[0] - L.dir[1] * 5 * s + 1, L.el[1] + L.dir[0] * 5 * s + 1)}q${pt(3 * s, 3 * s)} ${pt(2.4 * s, 7 * s)}" fill="none" stroke="${sd}" stroke-width=".6" opacity=".6"/>`; }
      break; }
    case 'flipper': {
      // a smooth flipper of its darker colour, out of a shoulder of its coat: a sheen down it, a few soft ridges
      const D = dk, [gd, gu] = hqGrad([[0, mixHex(D, '#FFFFFF', 0.25)], [0.55, D], [1, mixHex(D, '#2B2433', 0.18)]], 0.6, 1); defs += gd;
      const blade = `M${pt(4 * s, -3 * s)}C${pt(-6 * s, -3 * s)} ${pt(-14 * s, 8 * s)} ${pt(-15 * s, 20 * s)}C${pt(-15.5 * s, 27 * s)} ${pt(-11 * s, 29 * s)} ${pt(-7 * s, 25 * s)}C${pt(-2 * s, 18 * s)} ${pt(3 * s, 10 * s)} ${pt(4.5 * s, 3 * s)}Z`;
      parts = [[hqCirc(P(2, -0.5), 5.2 * s), F], [blade, gu]];
      over = `<path d="M${pt(-3 * s, 2 * s)}C${pt(-8 * s, 7 * s)} ${pt(-11 * s, 14 * s)} ${pt(-12 * s, 21 * s)}" fill="none" stroke="#FFFFFF" stroke-width="${r1(1.6 * s)}" stroke-linecap="round" opacity=".55"/><path d="M${pt(-6.5 * s, 11 * s)}q${pt(2 * s, 2.5 * s)} ${pt(4.5 * s, 3 * s)}M${pt(-9.5 * s, 17 * s)}q${pt(2 * s, 2.4 * s)} ${pt(4.6 * s, 2.6 * s)}" fill="none" stroke="${mixHex(D, '#2B2433', 0.35)}" stroke-width="1" stroke-linecap="round" opacity=".5"/>`;
      break; }
    case 'wingarm': {
      // a little wing: the arm's coat at the shoulder, then rows of feathers (long ones at its end), each outlined and
      // lighter at its tip
      const [gd, gu] = hqGrad([[0, lt], [1, '#FFFFFF']], 1, 1); defs += gd;
      const fe = (x, y, a, l, w) => { const r = a * Math.PI / 180, ux = Math.cos(r), uy = Math.sin(r), nx = -uy, ny = ux; return `M${pt(x + nx * w, y + ny * w)}Q${pt(x + ux * l * 0.6 + nx * w * 1.1, y + uy * l * 0.6 + ny * w * 1.1)} ${pt(x + ux * l, y + uy * l)}Q${pt(x + ux * l * 0.6 - nx * w * 1.1, y + uy * l * 0.6 - ny * w * 1.1)} ${pt(x - nx * w, y - ny * w)}Z`; };
      const base = `M${pt(3 * s, -5 * s)}Q${pt(-12 * s, -6 * s)} ${pt(-16 * s, 6 * s)}Q${pt(-8 * s, 9 * s)} ${pt(3 * s, 6 * s)}Z`;
      parts = [[hqCirc(P(2, -0.5), 5.2 * s), F], [base, gu]];
      [[-15, 5, 115, 12], [-12, 7.5, 105, 12], [-8.5, 8.5, 98, 10.5], [-5, 8.5, 92, 8.5]].forEach(([x, y, a, l]) => parts.push([fe(x * s, y * s, a, l * s, 2.3 * s), gu]));
      over = [[-13, 0, 130, 7], [-9, 2.5, 118, 6.5], [-5, 4, 105, 5.5]].map(([x, y, a, l]) => `<path d="${fe(x * s, y * s, a, l * s, 2 * s)}" fill="${lt}" ${OLw(1.2)}/>`).join('') + `<path d="M${pt(1 * s, -3 * s)}Q${pt(-8 * s, -4 * s)} ${pt(-12 * s, 1 * s)}" fill="none" stroke="#FFFFFF" stroke-width="${r1(1.2 * s)}" stroke-linecap="round" opacity=".8"/>`;
      break; }
    case 'tentacle': {
      // a soft tapering tentacle curling at its end, glossy along its top, a row of suckers along its underside
      const pts = [], N = 14; for (let i = 0; i <= N; i++) { const u = i / N, x = 1.2 - 9 * u - 3 * Math.sin(u * 3), y = -1 + 18 * u - 4 * u * u * u, r = 7 - 3.3 * u; pts.push([x * s, y * s, r * s]); }
      parts = pts.map(([x, y, r]) => [hqCirc([x, y], r), F]);
      for (let i = 1; i < pts.length; i++) parts.push([hqTaper(pts[i - 1], pts[i], pts[i - 1][2], pts[i][2]), F]);
      const sk = pal.inner || '#FFB3C6'; pts.forEach(([x, y, r], i) => { if (i < 3 || i % 2) return; const a = Math.atan2(pts[Math.min(N, i + 1)][1] - pts[i - 1][1], pts[Math.min(N, i + 1)][0] - pts[i - 1][0]), nx = Math.sin(a), ny = -Math.cos(a), sx = x - nx * r * 0.45, sy = y - ny * r * 0.45, rr = r * 0.42;
        over += `<ellipse cx="${r1(sx)}" cy="${r1(sy)}" rx="${r1(rr)}" ry="${r1(rr * 0.8)}" fill="${sk}" stroke="${mixHex(sk, '#2B2433', 0.35)}" stroke-width=".8"/><circle cx="${r1(sx)}" cy="${r1(sy)}" r="${r1(rr * 0.38)}" fill="${mixHex(sk, '#2B2433', 0.3)}"/><circle cx="${r1(sx - rr * 0.35)}" cy="${r1(sy - rr * 0.35)}" r="${r1(rr * 0.2)}" fill="#FFFFFF" opacity=".85"/>`; });
      over += `<path d="M${pts.slice(1, 11).map(([x, y, r], i) => (i ? 'L' : '') + pt(x + r * 0.35, y - r * 0.35)).join('')}" fill="none" stroke="#FFFFFF" stroke-width="${r1(1.3 * s)}" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`;
      break; }
    default: {
      // a furry limb to a fist of its kind
      const L = hqLimb(s, H, 7 * s, 5.2 * s, t === 'pincer' ? 0.5 : 0.55); parts = L.parts.map(d => [d, F]).concat(hqWristRuff(L, s).map(d => [d, F]));
      const c = [L.wr[0] + L.dir[0] * 6 * s, L.wr[1] + L.dir[1] * 6 * s], R = mulberry32(((f.seed || 1) ^ 0x5A17) >>> 0);
      if (t === 'stone') { const [gd, gu] = hqGrad([[0, '#D2CBC4'], [0.5, '#A69E97'], [1, '#6E6660']], 0.7, 1); defs += gd;
        const pts = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = (8.4 + (R() - 0.5) * 2.2) * s; pts.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * 0.92]); }
        parts.push([hqLoop(pts), gu]);
        // chipped faces catching the light, cracks, a little moss on top
        over += `<path d="M${pt(pts[5][0] * 0.4 + c[0] * 0.6, pts[5][1] * 0.4 + c[1] * 0.6)}L${pt(pts[6][0] * 0.85 + c[0] * 0.15, pts[6][1] * 0.85 + c[1] * 0.15)}L${pt(pts[4][0] * 0.85 + c[0] * 0.15, pts[4][1] * 0.85 + c[1] * 0.15)}Z" fill="#FFFFFF" opacity=".28"/>`;
        over += `<path d="M${pt(c[0] - 2 * s, c[1] - 6 * s)}l${pt(1.6 * s, 3.4 * s)}l${pt(-1.4 * s, 2.6 * s)}l${pt(2 * s, 3 * s)}M${pt(c[0] + 2 * s, c[1] + 1 * s)}l${pt(3 * s, 1.4 * s)}" fill="none" stroke="${LINE}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`;
        over += `<path d="M${pt(c[0] - 6 * s, c[1] - 5.5 * s)}q${pt(3 * s, -3.5 * s)} ${pt(7 * s, -2.6 * s)}q${pt(1 * s, 1.6 * s)} ${pt(-1.4 * s, 2.2 * s)}q${pt(-3 * s, 0.4 * s)} ${pt(-5.6 * s, 0.4 * s)}Z" fill="#6FB062"/><path d="M${pt(c[0] - 4.6 * s, c[1] - 6.4 * s)}q${pt(2 * s, -1.8 * s)} ${pt(4.4 * s, -1.4 * s)}" fill="none" stroke="#9AD67E" stroke-width="1" stroke-linecap="round"/>` + [[-3, -6.2], [0.5, -7], [-5, -5]].map(([x, y]) => `<circle cx="${r1(c[0] + x * s)}" cy="${r1(c[1] + y * s)}" r=".55" fill="#C6E8A0"/>`).join(''); }
      else if (t === 'crystal') { const cl = mixHex(crys, '#FFFFFF', 0.55), cm = crys, cd = mixHex(crys, '#2B2433', 0.35);
        // a fist of crystal: three prisms, each with a light face, a middle and a dark one, bright edges, a sparkle
        [[-0.5, -2, -150, 9], [1.5, 1, -110, 8.5], [-2.5, 2, -190, 7]].forEach(([dx, dy, a, l]) => { const r = (a + Math.atan2(L.dir[1], L.dir[0]) * 180 / Math.PI + 180) * Math.PI / 180, ux = Math.cos(r), uy = Math.sin(r), nx = -uy, ny = ux, bx = c[0] + dx * s, by = c[1] + dy * s, w = 3.4 * s, tx = bx + ux * l * s, ty = by + uy * l * s;
          const A = [bx + nx * w, by + ny * w], B = [bx - nx * w, by - ny * w], T1 = [tx + nx * w * 0.8 - ux * 2 * s, ty + ny * w * 0.8 - uy * 2 * s], T2 = [tx - nx * w * 0.8 - ux * 2 * s, ty - ny * w * 0.8 - uy * 2 * s], T = [tx, ty], M = [bx + ux * l * s * 0.45, by + uy * l * s * 0.45];
          parts.push([`M${pt(...A)}L${pt(...T1)}L${pt(...T)}L${pt(...T2)}L${pt(...B)}Z`, cm]);
          over += `<path d="M${pt(...A)}L${pt(...T1)}L${pt(...T)}L${pt(...M)}Z" fill="${cl}"/><path d="M${pt(...B)}L${pt(...T2)}L${pt(...T)}L${pt(...M)}Z" fill="${cd}" opacity=".55"/><path d="M${pt(...M)}L${pt(...T)}" stroke="#FFFFFF" stroke-width=".9" opacity=".85"/>`; });
        over += `<path d="${starPath(c[0] - 2 * s, c[1] - 3 * s, 2.4 * s)}" fill="#FFFFFF"/>`; }
      else if (t === 'flame') {
        // a fist of fire: a soft glow round it, then flame over flame, red to orange to gold to a white heart
        const [gd, gu] = hqGrad([[0, '#FFD27A', 0.85], [0.5, '#FF8A3D', 0.35], [1, '#FF6A2B', 0]], 0, 0, true); defs += gd;
        const fl = (sc, col, dy) => { const p = (a, b) => pt(c[0] + a * sc, c[1] + dy * s + b * sc); return `M${p(0, 7)}C${p(-8, 6)} ${p(-9.5, -3)} ${p(-5, -9)}C${p(-4.5, -4)} ${p(-1.5, -4)} ${p(-1.5, -8)}C${p(-1, -14)} ${p(3, -17)} ${p(4.5, -21)}C${p(5.5, -13)} ${p(10, -8)} ${p(8.5, -1)}C${p(7.5, 5)} ${p(4, 7)} ${p(0, 7)}Z`; };
        over = `<circle cx="${r1(c[0])}" cy="${r1(c[1] - 2 * s)}" r="${r1(13 * s)}" fill="${gu}"/>`;
        parts.push([fl(s, '#FF6A2B', 0), '#FF6A2B']);
        over += `<path d="${fl(0.74 * s, 0, 0.8)}" fill="#FF9A3D"/><path d="${fl(0.5 * s, 0, 1.6)}" fill="#FFD447"/><path d="${fl(0.27 * s, 0, 2.6)}" fill="#FFF6D0"/>`; }
      else if (t === 'leaf') { const [gd, gu] = hqGrad([[0, '#A8E38C'], [0.55, '#6FBE5E'], [1, '#3F8A3E']], 0.8, 1); defs += gd;
        const a = Math.atan2(L.dir[1], L.dir[0]), ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, b = [L.wr[0] + ux * 1.5 * s, L.wr[1] + uy * 1.5 * s], tp = [b[0] + ux * 17 * s, b[1] + uy * 17 * s];
        parts.push([`M${pt(...b)}C${pt(b[0] + nx * 9 * s + ux * 3 * s, b[1] + ny * 9 * s + uy * 3 * s)} ${pt(tp[0] + nx * 5 * s - ux * 5 * s, tp[1] + ny * 5 * s - uy * 5 * s)} ${pt(...tp)}C${pt(tp[0] - nx * 5 * s - ux * 5 * s, tp[1] - ny * 5 * s - uy * 5 * s)} ${pt(b[0] - nx * 9 * s + ux * 3 * s, b[1] - ny * 9 * s + uy * 3 * s)} ${pt(...b)}Z`, gu]);
        over += `<path d="M${pt(...b)}L${pt(tp[0] - ux * 2 * s, tp[1] - uy * 2 * s)}" stroke="#3E7E3A" stroke-width="1.3" stroke-linecap="round"/>` + [0.3, 0.52, 0.72].map(u => { const x = b[0] + ux * 17 * s * u, y = b[1] + uy * 17 * s * u, w = (1 - u) * 7 * s; return `<path d="M${pt(x, y)}l${pt(nx * w + ux * 3 * s, ny * w + uy * 3 * s)}M${pt(x, y)}l${pt(-nx * w + ux * 3 * s, -ny * w + uy * 3 * s)}" stroke="#3E7E3A" stroke-width=".8" stroke-linecap="round" opacity=".75"/>`; }).join('') +
          `<path d="M${pt(b[0] + nx * 6 * s + ux * 3 * s, b[1] + ny * 6 * s + uy * 3 * s)}Q${pt(b[0] + nx * 5 * s + ux * 10 * s, b[1] + ny * 5 * s + uy * 10 * s)} ${pt(tp[0] + nx * 1.5 * s - ux * 3 * s, tp[1] + ny * 1.5 * s - uy * 3 * s)}" fill="none" stroke="#FFFFFF" stroke-width=".9" stroke-linecap="round" opacity=".55"/>`; }
      else if (t === 'pincer') { const D = dk, [gd, gu] = hqGrad([[0, mixHex(D, '#FFFFFF', 0.3)], [0.6, D], [1, mixHex(D, '#2B2433', 0.25)]], 0.6, 1); defs += gd;
        // a crab's pincer: the hand, a fixed jaw and a moving one with white teeth inside, a shine along its back
        parts.push([`M${pt(c[0] + 4 * s, c[1] - 6 * s)}C${pt(c[0] - 8 * s, c[1] - 7 * s)} ${pt(c[0] - 10 * s, c[1] + 6 * s)} ${pt(c[0] - 5 * s, c[1] + 13 * s)}L${pt(c[0] - 3.4 * s, c[1] + 6.5 * s)}Q${pt(c[0] - 1 * s, c[1] + 3 * s)} ${pt(c[0] + 2 * s, c[1] + 5.4 * s)}L${pt(c[0] + 5 * s, c[1] + 10.5 * s)}C${pt(c[0] + 9 * s, c[1] + 5 * s)} ${pt(c[0] + 9 * s, c[1] - 2 * s)} ${pt(c[0] + 4 * s, c[1] - 6 * s)}Z`, gu]);
        over += [[-3.6, 8], [-2.4, 5.6], [2.6, 6.6], [3.8, 8.8]].map(([x, y], i) => `<path d="M${pt(c[0] + x * s, c[1] + y * s)}l${pt((i < 2 ? 1.6 : -1.6) * s, 0.4 * s)}l${pt((i < 2 ? -1 : 1) * s, 1.2 * s)}Z" fill="#FFFFFF" stroke="${LINE}" stroke-width=".5"/>`).join('') +
          `<path d="M${pt(c[0] - 6 * s, c[1] - 2 * s)}Q${pt(c[0] - 5 * s, c[1] - 5.6 * s)} ${pt(c[0] + 1 * s, c[1] - 5 * s)}" fill="none" stroke="#FFFFFF" stroke-width="${r1(1.3 * s)}" stroke-linecap="round" opacity=".6"/>`; }
      else return null;
    }
  }
  return defs + hqUnionF(parts) + over;
}

/* ---------- v477f PP: every other kind of foot drawn better ----------
   Each its own form and stuff, planted on the floor (y = 0) at the pet's left foot (x = -g.lx), joined to the body as
   the arms are: what reaches up into the coat is cut off at the coat's outline, so it comes out from under the body;
   kinds that are not fur get a ruff of the coat at the ankle. tentacle: glossy tapering legs curling at their tips with
   suckers along their undersides; talon: a bird's foot (scaly shank and toes, three toes ahead and one behind, dark
   claws); webbed: a duck's; hoof; boots; stone; crystal; cloud */
function hqLeg2(f, g, F, footC, t) {
  const L = f.legs, s = L.size || 1, x = -g.lx, ub = bodyBottomAt(g.poly, x), top = (ub == null ? g.yb : ub) - 3, pal = f.pal, dk = pal.dk, id = g.hqCoat ? g.hqCoat[1].slice(0, -2) : 'pp0';
  const crys = f.x && f.x.gold && f.x.leg ? f.x.leg.b : (f.stage >= 2 ? GEMS[STAGE_GEM[f.stage]].color : pal.sec), R = mulberry32(((f.seed || 1) ^ 0x7EE7) >>> 0);
  const under = c => g.hqCoat ? `<clipPath id="${g.hqCoat[1]}F"><path d="M-300 -500H300V200H-300Z${g.hqCoat[0]}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${g.hqCoat[1]}F)">${c}</g>` : c;
  // v478d PP: where the foot comes out from under the body, the body's outline painted out over it (the arms' joint, for the
  // feet): a band of the coat over the outline across the ankle, soft into the body above (petSVG lays it over the body)
  const cw = { tentacle: 9.5, talon: 4.4, webbed: 4.2, hoof: 6.8, boots: 7.1, stone: 6.6, crystal: 5.8, cloud: 5.2 }[t];
  if (cw && ub != null) { const base = f.pattern === 'socks' ? pal.sec : (pal.grad ? pal.grad[pal.grad.length - 1] : pal.base), sh = mixHex(base, dk, 0.32), w = cw * s * 0.86, y0 = ub - 4, y1 = ub + 2, u = 'hqfc' + (++HQ_GID);
    g.hqFootCover = `<defs><linearGradient id="${u}" gradientUnits="userSpaceOnUse" x1="0" y1="${r1(y0)}" x2="0" y2="${r1(y1)}"><stop offset="0" stop-color="${sh}" stop-opacity="0"/><stop offset=".45" stop-color="${sh}"/><stop offset=".7" stop-color="${sh}"/><stop offset="1" stop-color="${base}"/></linearGradient></defs><rect x="${r1(x - w)}" y="${r1(y0)}" width="${r1(w * 2)}" height="${r1(y1 - y0)}" rx="${r1(Math.min(w, 2))}" fill="url(#${u})"/>`; }
  // a ruff of the coat at the ankle (cx, y), w wide
  // v477g PP: an ankle of the coat from up under the body down into the foot (cut at the coat's outline), so a foot of stone,
  // crystal, cloud or a boot hangs from the body rather than sitting apart under it
  const stub = (yJ, w) => [`M${pt(x - w, top - 4)}L${pt(x + w, top - 4)}L${pt(x + w * 0.92, yJ)}Q${pt(x, yJ + w * 0.5)} ${pt(x - w * 0.92, yJ)}Z`, F];
  const ruff = (cx, y, w, n) => { const p = []; for (let i = 0; i < (n || 5); i++) { const u = -1 + i * 2 / ((n || 5) - 1); p.push([hqTuft(cx + u * w, y + Math.abs(u) * 1.4, 90 + u * 50, 2.3 * s, 4 * s, -u * 0.3), F]); } return p; };
  switch (t) {
    case 'tentacle': {
      // two tentacles from under the body, down to the floor and curling, the outer one out, the inner one in
      let o = '', parts = []; const sk = pal.inner || '#FFB3C6', skd = mixHex(sk, '#2B2433', 0.32), over = [];
      [[1, 6.2, 0.8], [-1, 7.2, 1.0]].forEach(([dir, w0, k2]) => { const x0 = x - dir * 3.5 * s, pts = [], N = 18;
        // (down out of the body, then out along the floor, the tip curling up)
        for (let i = 0; i <= N; i++) { const u = i / N, v = Math.max(0, (u - 0.3) / 0.7), px = x0 - dir * Math.pow(v, 0.9) * 15 * s * k2, py = top + (-w0 * 0.55 - top) * Math.min(1, u / 0.42) - (u > 0.78 ? Math.sin((u - 0.78) / 0.22 * Math.PI * 0.9) * 5.5 * s * k2 : 0);
          pts.push([px, py, Math.max(1.6, (w0 - 5 * u) * s)]); }
        pts.forEach(p => parts.push([hqCirc([p[0], p[1]], p[2]), F])); for (let i = 1; i < pts.length; i++) parts.push([hqTaper(pts[i - 1], pts[i], pts[i - 1][2], pts[i][2]), F]);
        // suckers along the side on the floor, and a wet line of light along the top
        pts.forEach(([px, py, r], i) => { if (i < 7 || i % 2) return; const nx = -dir * 0.6, ny = 0.8, sx = px + nx * r * 0.55, sy = py + ny * r * 0.55, rr = r * 0.4;
          over.push(`<ellipse cx="${r1(sx)}" cy="${r1(sy)}" rx="${r1(rr)}" ry="${r1(rr * 0.78)}" fill="${sk}" stroke="${skd}" stroke-width=".7"/><circle cx="${r1(sx)}" cy="${r1(sy)}" r="${r1(rr * 0.36)}" fill="${skd}"/><circle cx="${r1(sx - rr * 0.3)}" cy="${r1(sy - rr * 0.32)}" r="${r1(rr * 0.2)}" fill="#FFFFFF" opacity=".8"/>`); });
        over.push(`<path d="M${pts.slice(2, 13).map(([px, py, r], i) => (i ? 'L' : '') + pt(px + dir * r * 0.3, py - r * 0.45)).join('')}" fill="none" stroke="#FFFFFF" stroke-width="${r1(1.2 * s)}" stroke-linecap="round" stroke-linejoin="round" opacity=".5"/>`); });
      return under(hqUnionF(parts) + over.join('')); }
    case 'talon': return hqTalonFront(f, x, top, s, F, under, ruff);   // v477g PP (seen from the front)
    case 'webbed': {
      // a bird's foot: a ruff of the coat at the ankle, a scaly shank, toes ahead (and one behind for a talon), each in
      // segments with dark claws; a duck's has webs between its toes and no back toe
      const web = t === 'webbed', sk = web ? '#F6A23A' : '#F2B347', skl = mixHex(sk, '#FFFFFF', 0.4), skd = mixHex(sk, '#8A4A10', 0.45), [gd, gu] = hqGrad([[0, skl], [0.55, sk], [1, skd]], 0.4, 1);
      const ay = Math.max(top + 2, -16), sh = 4.2 * s, toe = [], over = [];
      const shank = `M${pt(x - sh, ay)}L${pt(x + sh, ay)}L${pt(x + sh * 0.7, web ? -3.2 : -6)}L${pt(x - sh * 0.7, web ? -3.2 : -6)}Z`;
      const toes = web ? [[-62, 13], [0, 13.5], [62, 13]] : [[-60, 13], [-4, 14.5], [54, 13]], back = web ? null : [180, 7.5];
      let parts = [[shank, gu]];
      if (web) parts.push([`M${pt(x, -3.5)}L${pt(x - 11.5 * s, -1.6)}Q${pt(x - 6 * s, -0.2)} ${pt(x - 1 * s, 0)}L${pt(x + 1 * s, 0)}Q${pt(x + 6 * s, -0.2)} ${pt(x + 11.5 * s, -1.6)}Z`, mixHex(sk, '#FFD9A0', 0.5)]);
      // (seen from the front: the side toes splay out along the floor, the middle one comes toward us, short and broad; the
      // back toe peeks out behind the shank)
      const T3 = web ? [[-12, -1.2, 2.3], [0, -0.6, 2.8], [12, -1.2, 2.3]] : [[-12.5, -1.1, 1.9], [0.5, -0.2, 2.5], [12, -1.1, 1.9]];
      T3.forEach(([dx, dy, w0], i) => { const w = w0 * s, p0 = [x, web ? -3.6 : -6.2], p2 = [x + dx * s, dy - w * 0.4], p1 = [x + dx * s * 0.5, (p0[1] + p2[1]) / 2 - (i === 1 ? 0 : 0.9)];
        // (each toe in segments: a round knuckle at each joint, arching a little off the floor between them)
        const q1 = [x + dx * s * 0.25, (p0[1] + p1[1]) / 2 - (i === 1 ? 0 : 0.5)], q3 = [x + dx * s * 0.76, (p1[1] + p2[1]) / 2 - (i === 1 ? 0 : 0.4)];
        parts.push([hqTaper(p0, q1, w * 1.05, w * 0.85), sk], [hqCirc(q1, w * 1.02), sk], [hqTaper(q1, p1, w * 0.85, w * 0.8), sk], [hqCirc(p1, w * 0.98), sk], [hqTaper(p1, q3, w * 0.8, w * 0.72), sk], [hqCirc(q3, w * 0.9), sk], [hqTaper(q3, p2, w * 0.72, w * 0.62), sk], [hqCirc(p2, w * 0.7), sk]);
        // its knuckles' creases and the claw at its tip
        (i === 1 ? [0.45] : [0.35, 0.68]).forEach(u => { const cx = p0[0] + (p2[0] - p0[0]) * u, cy = p0[1] + (p2[1] - p0[1]) * u; over.push(i === 1 ? `<path d="M${pt(cx - w * 0.8, cy)}q${pt(w * 0.8, w * 0.5)} ${pt(w * 1.6, 0)}" fill="none" stroke="${skd}" stroke-width=".7" opacity=".8"/>` : `<path d="M${pt(cx, cy - w * 0.85)}q${pt(Math.sign(dx) * w * 0.4, w * 0.85)} 0 ${pt(w * 1.7, 0).split(' ')[0] === '0' ? '' : ''}${r1(w * 1.7)}" fill="none" stroke="${skd}" stroke-width=".7" opacity=".8"/>`); });
        const dxs = i === 1 ? 0 : Math.sign(dx), cl = i === 1 ? [p2[0], p2[1] + w * 0.7] : [p2[0] + dxs * w * 0.75, p2[1] + 0.3];
        over.push(i === 1 ? `<path d="M${pt(cl[0] - 1.3 * s, cl[1] - 0.6)}Q${pt(cl[0], cl[1] + 2.6 * s)} ${pt(cl[0] + 1.3 * s, cl[1] - 0.6)}Z" fill="#3A2E2A" stroke="${LINE}" stroke-width=".6"/>` :
          `<path d="M${pt(cl[0] - dxs * 0.6 * s, cl[1] - 1.3 * s)}Q${pt(cl[0] + dxs * 2 * s, cl[1] - 1.1 * s)} ${pt(cl[0] + dxs * 2.8 * s, cl[1] + 1.2 * s)}Q${pt(cl[0] + dxs * 0.8 * s, cl[1] + 0.9 * s)} ${pt(cl[0] - dxs * 0.6 * s, cl[1] + 1)}Z" fill="#3A2E2A" stroke="${LINE}" stroke-width=".6"/><path d="M${pt(cl[0], cl[1] - 0.7 * s)}q${pt(dxs * 1.1 * s, -0.1 * s)} ${pt(dxs * 1.7 * s, 0.8 * s)}" fill="none" stroke="#FFFFFF" stroke-width=".5" opacity=".8"/>`); });
      // scales down the shank: overlapping arcs, each with a light top
      for (let y = ay + 3; y < -5; y += 3) over.push(`<path d="M${pt(x - sh * 0.75, y)}Q${pt(x, y + 1.4)} ${pt(x + sh * 0.75, y)}" fill="none" stroke="${skd}" stroke-width=".7" opacity=".8"/><path d="M${pt(x - sh * 0.55, y - 0.6)}Q${pt(x - 0.4, y + 0.3)} ${pt(x + sh * 0.2, y - 0.4)}" fill="none" stroke="#FFFFFF" stroke-width=".55" opacity=".55"/>`);
      return under(hqUnionF(parts.concat(ruff(x, ay + 0.5, 4.4 * s, 5))) + over.join('')) ; }
    case 'hoof': {
      const [gd, gu] = hqGrad([[0, '#7A655A'], [0.45, '#4A3B33'], [1, '#2E2420']], 0.5, 1), w = 8.5 * s, hy = -10.5;
      const hoof = `M${pt(x - w, -0.5)}C${pt(x - w, hy)} ${pt(x - w * 0.7, hy - 1.5)} ${pt(x, hy - 1.5)}C${pt(x + w * 0.7, hy - 1.5)} ${pt(x + w, hy)} ${pt(x + w, -0.5)}Z`;
      const parts = [[`M${pt(x - w * 0.8, top)}L${pt(x + w * 0.8, top)}L${pt(x + w * 0.85, hy)}L${pt(x - w * 0.85, hy)}Z`, F], [hoof, gu]].concat(ruff(x, hy - 1, w * 0.85, 6));
      return gd + under(hqUnionF(parts)) + `<path d="M${pt(x, hy + 1)}V-1.2" stroke="#1E1714" stroke-width="1.3" stroke-linecap="round"/><path d="M${pt(x - w * 0.72, hy + 2.6)}Q${pt(x - w * 0.6, -3)} ${pt(x - w * 0.45, -1.6)}" fill="none" stroke="#FFFFFF" stroke-width="1.2" stroke-linecap="round" opacity=".5"/><path d="M${pt(x - w * 0.95, -1.6)}H${pt(x + w * 0.95, -1.6).split(' ')[0]}" stroke="#9C8576" stroke-width=".9" opacity=".7"/>`; }
    case 'boots': {
      // a soft boot: the coat's fur puffing out of a cuff, a rounded boot of its socks' colour with a seam, a darker sole
      const bc = footC, [gd, gu] = hqGrad([[0, mixHex(bc, '#FFFFFF', 0.25)], [0.6, bc], [1, mixHex(bc, '#2B2433', 0.25)]], 0.4, 1), w = 9.5 * s;
      const boot = `M${pt(x - w * 0.8, -15)}L${pt(x + w * 0.7, -15)}C${pt(x + w * 0.75, -9)} ${pt(x + w * 1.35, -8)} ${pt(x + w * 1.35, -3)}C${pt(x + w * 1.35, -0.5)} ${pt(x + w, 0)} ${pt(x, 0)}L${pt(x - w * 0.7, 0)}C${pt(x - w * 1.05, 0)} ${pt(x - w * 1.05, -3)} ${pt(x - w * 0.9, -6)}Z`;
      const cuff = []; for (let i = 0; i < 6; i++) { const u = -1 + i * 0.4; cuff.push([hqCirc([x + u * w * 0.85, -15.5 + Math.abs(u)], 2.8 * s), pal.belly]); }
      return gd + under(hqUnionF([stub(-13, w * 0.75), [boot, gu]].concat(cuff))) + `<path d="M${pt(x - w * 1.0, -1.5)}H${pt(x + w * 1.3, 0).split(' ')[0]}" stroke="${mixHex(bc, '#2B2433', 0.45)}" stroke-width="1.6"/><path d="M${pt(x - w * 0.1, -13)}Q${pt(x, -8)} ${pt(x + w * 0.6, -5)}" fill="none" stroke="${mixHex(bc, '#2B2433', 0.35)}" stroke-width=".8" stroke-dasharray="1.2 1.2"/><path d="M${pt(x - w * 0.6, -11.5)}Q${pt(x - w * 0.7, -6)} ${pt(x - w * 0.5, -3)}" fill="none" stroke="#FFFFFF" stroke-width="1.2" stroke-linecap="round" opacity=".55"/>`; }
    case 'stone': {
      const [gd, gu] = hqGrad([[0, '#D2CBC4'], [0.5, '#A69E97'], [1, '#6E6660']], 0.7, 1), pts = [];
      for (let i = 0; i < 10; i++) { const a = Math.PI + i / 9 * Math.PI, r = (12.5 + (R() - 0.5) * 2.5) * s; pts.push([x + Math.cos(a) * r, Math.min(-0.5, Math.sin(a) * r * 0.95)]); }
      pts.push([x + 12 * s, 0], [x - 12 * s, 0]);
      return gd + under(hqUnionF([stub(-8, 6.6 * s), [hqLoop(pts), gu]].concat(ruff(x, Math.min(-11, top + 2), 7 * s, 5)))) + `<path d="M${pt(x - 5 * s, -9)}l${pt(1.5 * s, 3)}l${pt(-1 * s, 2.6)}M${pt(x + 4 * s, -7)}l${pt(2.6 * s, 2)}" fill="none" stroke="${LINE}" stroke-width="1.1" stroke-linecap="round" opacity=".55"/><path d="M${pt(x - 9 * s, -4)}L${pt(x - 6 * s, -9)}L${pt(x - 3 * s, -6)}Z" fill="#FFFFFF" opacity=".25"/><path d="M${pt(x + 3 * s, -10.5)}q${pt(3 * s, -1.5)} ${pt(6 * s, 0.5)}q${pt(-2 * s, 1.4)} ${pt(-6 * s, -0.5)}Z" fill="#6FB062"/>`; }
    case 'crystal': {
      const cl = mixHex(crys, '#FFFFFF', 0.55), cd = mixHex(crys, '#2B2433', 0.35), T = [x, -16], A = [x - 12 * s, -3], B = [x + 12 * s, -3], C = [x, 0.5], M = [x - 1 * s, -5];
      return under(hqUnionF([stub(-11, 5.8 * s), [`M${pt(...A)}L${pt(x - 8 * s, -13)}L${pt(...T)}L${pt(x + 8 * s, -13)}L${pt(...B)}L${pt(...C)}Z`, crys]].concat(ruff(x, Math.min(-14, top + 2), 5.6 * s, 5)))) +
        `<path d="M${pt(...A)}L${pt(x - 8 * s, -13)}L${pt(...T)}L${pt(...M)}Z" fill="${cl}"/><path d="M${pt(...B)}L${pt(x + 8 * s, -13)}L${pt(...T)}L${pt(...M)}Z" fill="${cd}" opacity=".5"/><path d="M${pt(...A)}L${pt(...M)}L${pt(...B)}M${pt(...M)}L${pt(...C)}M${pt(...M)}L${pt(...T)}" fill="none" stroke="#FFFFFF" stroke-width=".9" opacity=".75"/><path d="${starPath(x - 4 * s, -9, 2 * s)}" fill="#FFFFFF"/>`; }
    case 'cloud': {
      const [gd, gu] = hqGrad([[0, '#FFFFFF'], [0.6, '#F2F5FC'], [1, '#C9D2E8']], 0.2, 1), C = [[-8, -4, 6], [0, -8, 7.5], [8, -4, 6], [0, -2.5, 6.2], [-4, -10, 4.5], [5, -10, 4.2]];
      return gd + under(hqUnionF([stub(-10, 5.2 * s)].concat(C.map(([dx, dy, r]) => [hqCirc([x + dx * s, dy], r * s), gu])))) + C.slice(0, 3).map(([dx, dy, r]) => `<path d="M${pt(x + (dx - r * 0.5) * s, dy - r * 0.35)}q${pt(r * 0.3 * s, -r * 0.4)} ${pt(r * 0.75 * s, -r * 0.2)}" fill="none" stroke="#FFFFFF" stroke-width="1.1" stroke-linecap="round"/>`).join(''); }
  }
  return null;
}

/* ---------- v477g PP: the ruff as soft fabric ----------
   The same ruff (where ruffLayout puts it, below the mouth), as a soft frill of cloth: a soft shadow cast on the body
   under its scallops, the cloth lighter at its top and deeper in each scallop's hollow, gentle folds down each
   scallop, a fine running stitch along its band, a light along its top edge */
function hqRuffSVG(g, f, y, q, w, n) {
  const c = f.pal.belly, cl = mixHex(c, '#FFFFFF', 0.55), cd = mixHex(c, f.pal.dk || '#8C7A9A', 0.32), step = (2 * w) / n, u = 'hqr' + (++HQ_GID);
  let d = `M${pt(-w, y - 4 * q)}Q0 ${r1(y - 11 * q)} ${pt(w, y - 4 * q)}L${pt(w, y + 2 * q)}`;
  for (let i = 0; i < n; i++) d += `q${r1(-step / 2)} ${r1(9 * q)} ${r1(-step)} 0`;
  d += 'Z';
  let o = `<defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cl}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${cd}"/></linearGradient></defs>`;
  // its shadow on the body, a little below the scallops
  let sd = `M${pt(w, y + 2 * q)}`; for (let i = 0; i < n; i++) sd += `q${r1(-step / 2)} ${r1(9 * q)} ${r1(-step)} 0`;
  o += `<path d="${sd}" fill="none" stroke="${f.pal.dk || '#6A5A7A'}" stroke-width="${r1(3.2 * q)}" stroke-linecap="round" opacity=".28" transform="translate(0 ${r1(2.2 * q)})"/>`;
  o += `<path d="${d}" fill="url(#${u})" ${OL2}/>`;
  // each scallop: a fold down its middle and two soft ones at its sides, a lighter crown
  for (let i = 0; i < n; i++) { const x0 = w - step * i, xm = x0 - step / 2, yb2 = y + 2 * q + 4.2 * q;
    o += `<path d="M${pt(xm, y - 1 * q)}Q${pt(xm + step * 0.06, y + 3 * q)} ${pt(xm, yb2)}" fill="none" stroke="${cd}" stroke-width="${r1(0.9 * q)}" stroke-linecap="round" opacity=".55"/>`;
    o += `<path d="M${pt(x0 - step * 0.18, y + 0.5 * q)}Q${pt(x0 - step * 0.22, y + 3 * q)} ${pt(x0 - step * 0.28, y + 4.6 * q)}M${pt(x0 - step * 0.82, y + 0.5 * q)}Q${pt(x0 - step * 0.78, y + 3 * q)} ${pt(x0 - step * 0.72, y + 4.6 * q)}" fill="none" stroke="${cd}" stroke-width="${r1(0.6 * q)}" stroke-linecap="round" opacity=".35"/>`;
    o += `<ellipse cx="${r1(xm - step * 0.12)}" cy="${r1(y + 2.6 * q)}" rx="${r1(step * 0.13)}" ry="${r1(1.6 * q)}" fill="#FFFFFF" opacity=".35"/>`; }
  // the running stitch along its band, and the light along its top edge
  o += `<path d="M${pt(-w * 0.9, y - 1.2 * q)}Q0 ${r1(y - 6.6 * q)} ${pt(w * 0.9, y - 1.2 * q)}" fill="none" stroke="${cd}" stroke-width="${r1(0.6 * q)}" stroke-dasharray="${r1(1.3 * q)} ${r1(1.1 * q)}" opacity=".7"/>`;
  o += `<path d="M${pt(-w * 0.78, y - 3.4 * q)}Q0 ${r1(y - 8.9 * q)} ${pt(w * 0.78, y - 3.4 * q)}" fill="none" stroke="#FFFFFF" stroke-width="${r1(0.9 * q)}" stroke-linecap="round" opacity=".7"/>`;
  return o;
}

/* v477g PP: a bird's (chicken) foot as the game sees it, from the front and a little above: a scaly shank out from under
   the coat (no gap), the middle toe coming toward us (short, broad, its claw pointing down at us), the two side toes
   fanning out and forward along the floor, each in segments with a knuckle at each joint and scale bands across it,
   dark claws with a light on them, the back toe peeking out behind the ankle, a ruff of the coat at the top */
function hqTalonFront(f, x, top, s, F, under, ruff) {
  const sk = '#F2B347', skl = mixHex(sk, '#FFFFFF', 0.4), skd = mixHex(sk, '#8A4A10', 0.45), [gd, gu] = hqGrad([[0, skl], [0.5, sk], [1, skd]], 0.4, 1);
  const ay = Math.min(-7, top + 1.5), b = [x, -4.4], parts = [], over = [];
  // the back toe, behind the shank, and the shank itself (from up in the coat: the coat's clip cuts it at the outline)
  parts.push([hqTaper([x + 1 * s, -5.5], [x + 4.2 * s, -9.2], 1.7 * s, 1.1 * s), skd], [hqCirc([x + 4.2 * s, -9.2], 1.1 * s), skd]);
  parts.push([`M${pt(x - 4.4 * s, ay - 6)}L${pt(x + 4.4 * s, ay - 6)}L${pt(x + 3.2 * s, b[1])}L${pt(x - 3.2 * s, b[1])}Z`, gu]);
  // a toe from the ankle through knuckles at P[1], P[2] to its tip P[3]; w: its widths at each
  const toe = (P, W) => { for (let i = 0; i < 3; i++) parts.push([hqTaper(P[i], P[i + 1], W[i], W[i + 1]), sk], [hqCirc(P[i + 1], W[i + 1] * (i < 2 ? 1.08 : 1)), sk]); };
  const side = sd => [b, [x + sd * 3.8 * s, -3.1], [x + sd * 7.2 * s, -1.4], [x + sd * 10.2 * s, 0.4]];
  [-1, 1].forEach(sd => toe(side(sd), [2.6 * s, 2.25 * s, 1.85 * s, 1.45 * s]));
  const mid = [[x, -4.6], [x - 0.2 * s, -2.2], [x - 0.3 * s, 0.1], [x - 0.3 * s, 2.2]];
  toe(mid, [3.2 * s, 3.1 * s, 2.8 * s, 2.4 * s]);
  // scale bands across each toe's segments, light along their tops
  [-1, 1].forEach(sd => { const P = side(sd); [0.5, 1.5, 2.45].forEach(u => { const i = Math.floor(u), t = u - i, cx = P[i][0] + (P[i + 1][0] - P[i][0]) * t, cy = P[i][1] + (P[i + 1][1] - P[i][1]) * t, w = 2.1 * s - u * 0.25 * s;
    over.push(`<path d="M${pt(cx - sd * 0.5 * s, cy - w * 0.85)}q${pt(sd * 0.9 * s, w * 0.85)} 0 ${r1(w * 1.7)}" fill="none" stroke="${skd}" stroke-width=".7" stroke-linecap="round" opacity=".8"/>`); });
    over.push(`<path d="M${pt(P[0][0] + sd * 1.5 * s, P[0][1] - 1.6 * s)}Q${pt(P[2][0], P[2][1] - 1.9 * s)} ${pt(P[3][0] - sd * 0.6 * s, P[3][1] - 1.3 * s)}" fill="none" stroke="#FFF2CC" stroke-width=".7" stroke-linecap="round" opacity=".75"/>`); });
  [-3, -0.8, 1.2].forEach(yy => over.push(`<path d="M${pt(x - 2.5 * s, yy)}q${pt(2.3 * s, 1.1 * s)} ${pt(4.6 * s, 0)}" fill="none" stroke="${skd}" stroke-width=".75" stroke-linecap="round" opacity=".8"/>`));
  over.push(`<ellipse cx="${r1(x - 1 * s)}" cy="${r1(-3.2)}" rx="${r1(0.9 * s)}" ry="${r1(0.5 * s)}" fill="#FFF6DA" opacity=".8"/>`);
  // the claws: the side ones curving out and down, the middle one pointing down at us
  const claw = `fill="#3A2E2A" stroke="${LINE}" stroke-width=".7" stroke-linejoin="round"`;
  [-1, 1].forEach(sd => { const P = side(sd)[3], cx = P[0] + sd * 1.1 * s, cy = P[1];
    over.push(`<path d="M${pt(cx - sd * 0.4 * s, cy - 1.3 * s)}Q${pt(cx + sd * 2.2 * s, cy - 1.2 * s)} ${pt(cx + sd * 3.1 * s, cy + 1.4 * s)}Q${pt(cx + sd * 1 * s, cy + 1 * s)} ${pt(cx - sd * 0.4 * s, cy + 1.1 * s)}Z" ${claw}/><path d="M${pt(cx + sd * 0.2 * s, cy - 0.7 * s)}q${pt(sd * 1.2 * s, -0.1 * s)} ${pt(sd * 1.9 * s, 0.9 * s)}" fill="none" stroke="#FFFFFF" stroke-width=".55" stroke-linecap="round" opacity=".85"/>`); });
  { const m = mid[3]; over.push(`<path d="M${pt(m[0] - 1.6 * s, m[1] + 0.4)}Q${pt(m[0], m[1] + 4.2 * s)} ${pt(m[0] + 1.6 * s, m[1] + 0.4)}Z" ${claw}/><path d="M${pt(m[0] - 0.6 * s, m[1] + 0.9)}q${pt(0.2 * s, 1.2 * s)} ${pt(0.5 * s, 1.6 * s)}" fill="none" stroke="#FFFFFF" stroke-width=".55" stroke-linecap="round" opacity=".85"/>`); }
  // scales down the shank
  for (let y = ay + 2; y < -5.5; y += 2.6) over.push(`<path d="M${pt(x - 3.2 * s, y)}Q${pt(x, y + 1.4)} ${pt(x + 3.2 * s, y)}" fill="none" stroke="${skd}" stroke-width=".7" opacity=".8"/><path d="M${pt(x - 2.3 * s, y - 0.6)}Q${pt(x - 0.4, y + 0.3)} ${pt(x + 0.8 * s, y - 0.4)}" fill="none" stroke="#FFFFFF" stroke-width=".55" opacity=".55"/>`);
  return gd + under(hqUnionF(parts.concat(ruff(x, Math.max(ay, top + 1), 4.6 * s, 5))) + over.join(''));
}
