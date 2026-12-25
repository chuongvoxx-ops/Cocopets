/* ---------- Earth, reworked: Crystal Coronation ----------
   Enormous crowns of golden mineral crystals erupt round a monster group in a regal, widening formation.
   Crowns: 1 at level 1 (6 spires), 2 at Adept (12), 3 at Celestial (18); levels between hold (1 1 1 2 2 2 3).
   A six-pointed pattern of amber fissures traces across the area (0.6 s, light only), pebbles trembling along its lines;
   then the first crown's six spires drive upward in a circle, their points leaning outward like a heavy mineral blossom.
   Each further crown follows 0.25 s later, wider and taller (a stepped mineral palace at Celestial). Each crown sends a
   ground shockfront from the centre to its ring: ONE Earth hit per enemy in that crown's footprint, dealt when the drawn
   front reaches it (the six spires are one pulse, never six). The formation holds while a golden highlight climbs each
   spire, crystal dust floats up and chips fall round the roots. Then the finale: the spires charge (golden light floods
   up through them from the root, cracks open white-hot, they tremble, 0.5 s), and the crowns explode inner to outer
   0.07 s apart: each spire bursts into faceted crystal shards and rock chunks flying outward on weighted arcs (cosmetic;
   they tumble, land, glow and fade), with a bright amber core flash, a feathered amber shock ring and dust ring, golden
   dust. The explosion is its own hit: ONE Earth hit per enemy within the outermost crown's footprint (kb 5, stun 0.4),
   dealt as the drawn shock ring reaches it.
   Damage (DK = base x K x evoK), a monster in the inner area the whole time: 13 / 13.7 / 14.3 / 15 (Adept) / 16.3 /
   17.7 / 19 (Celestial) DK in all: the finale takes 30 % (3.9 / 4.5 / 5.7 DK at L1 / Adept / Celestial), the crowns
   share the other 70 % (1 crown: 9.1; 2: 4.41 + 6.09; 3: 3.33 + 4.39 + 5.59 DK), each crown stronger than the last;
   footprints 1.9 / 2.85 / 3.8 x K tiles.
   The spires are ray-cast 3D crystals from the shared kit (EARTHC, 20k2e): a hexagonal prism tapering to an irregular
   pyramid point, tilted outward per spire, cut by the floor; a dark faceted stone root with a gold seam where the crystal
   grows out of it, honey inner planes (the back facets showing through), thickness-driven inner glow, pale gold bevelled
   edges, a hard specular and a soft ink edge. Each is rendered once per size and level into cached sprites (body + an
   emissive layer). The back half of each crown is drawn under the monsters, the front half over them; spires in front
   of the pet dim smoothly. Floor marks are light only; every edge feathered. */
(() => {
  const U = ELEM_IMPL.earth.ult; delete U.kingdom;
  const E = EARTHC, TAU = Math.PI * 2, { cl, lerp, sm, sstep, R1 } = E;
  const AMBER = '#D98A1E', GOLD = '#F2B73A', HONEY = '#FFCF5C', PALE = '#FFE9B8', CORE = '#FFF4D6';
  const evoOf = C => Math.max(1, Math.min(7, Math.round(C.evo || 1)));
  const RK = [1.9, 2.85, 3.8], HTK = [1.7, 2.25, 2.8], RBK = [0.36, 0.42, 0.48];
  // the spires (cached per size and crown count): twelve, one every 30 degrees round the ring (each leaning outward
  // there), rendered at the largest crown's size; crowns 0 and 2 use the even ones, crown 1 the odd ones, drawn scaled
  const SETS = {};
  function spireSet(Spx, ev, ncr, pal) { const key = Spx + ':' + ev + ':' + ncr + (pal ? ':' + pal.key : ''); if (SETS[key]) return SETS[key]; const S = { sp: [], its: [], ready: [false, false] }, sz = 1 + 0.025 * (ev - 1), HT = HTK[ncr - 1] * sz, r = RBK[ncr - 1] * sz;
    for (let j = 0; j < 12; j++) { const az = j / 12 * TAU, ht = HT * (0.9 + 0.2 * R1(j * 3.3 + ev));
      // the spire: a long faceted point from a dark stone root; side crystals off its foot; rock lumps round it
      const parts = [{ md: E.crystalModel(700 + j * 7 + ev, { r, taper: 0.62, hs: ht * 0.5, ht, rootH: ht * 0.11, sides: 6 }), M: E.rotAxis([0, 0, 1], R1(j * 2.7) * TAU), mat: 'crystal' }];
      for (let i = 0; i < 1 + j % 2 + (ev >= 7 ? 1 : 0); i++) { const a = (i - 0.5) * 2.1 + R1(j * 5 + i * 3) * 0.8, h2 = ht * (0.32 + 0.16 * R1(j * 7 + i)); parts.push({ md: E.crystalModel(760 + j * 5 + i, { r: r * 0.55, taper: 0.62, hs: h2 * 0.52, ht: h2, rootH: h2 * 0.12, sides: 6 }), M: E.mmul(E.rotAxis([0, 0, 1], a), E.rotAxis([0, 1, 0], 0.5 + 0.2 * R1(i + j))), off: [Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75, 0], mat: 'crystal' }); }
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + R1(j + i * 2) * 1.2; parts.push({ md: E.rockModel(800 + j * 3 + i, 0, true), M: E.rotAxis([R1(i) - 0.5, 0.5, R1(j) - 0.2], i + j), off: [Math.cos(a) * r, Math.sin(a) * r, 0], sc: r * (0.55 + 0.25 * R1(j * 3 + i)), mat: 'stone' }); }
      const M = E.mmul(E.rotAxis([0, 0, 1], az), E.rotAxis([0, 1, 0], 0.32 + (R1(j * 5.1) - 0.5) * 0.08)), res = { az }; S.sp.push(res); S.its.push({ j, it: E.clusterGen(parts, M, Spx, res, undefined, pal) }); }
    // build the spires of parity p (crowns 0 and 2: even; crown 1: odd) within ms (all of them when ms is null)
    S.build = (p, ms) => { if (S.ready[p]) return true; const t0 = performance.now(); for (const q of S.its) { if (q.done || q.j % 2 !== p) continue; const left = ms == null ? null : ms - (performance.now() - t0); if (left != null && left <= 0) break; if (E.runGen(q.it, left)) q.done = true; else break; }
      S.ready[p] = S.its.every(q => q.done || q.j % 2 !== p); return S.ready[p]; };
    return (SETS[key] = S); }
  // the shards a spire bursts into (cached per size): short faceted crystal pieces, a broken face at one end
  const SHS = {};
  function shardSet(Spx, pal) { const key2 = Spx + (pal ? ':' + pal.key : ''); if (SHS[key2]) return SHS[key2]; const S = { v: [], its: [], ready: false };
    for (let i = 0; i < 8; i++) { const r = 0.13 + 0.05 * R1(i * 3.3), ht = 0.42 + 0.3 * R1(i * 5.7), md = E.crystalModel(900 + i * 13, { r, taper: 0.62, hs: ht * 0.45, ht, sides: 6 });
      md.pl[md.pl.length - 1] = { n: E.nrm([R1(i) - 0.5, R1(i + 9) - 0.5, -1]), d: 0.02 };
      const res = {}; S.v.push(res); S.its.push(E.clusterGen([{ md, M: E.I3, mat: 'crystal' }], E.mmul(E.rotAxis([0, 0, 1], i * 0.9), E.rotAxis([1, 0.3, 0], 0.5 + i * 0.37)), Spx, res, false, pal)); }
    S.step = ms => { const t0 = performance.now(); while (S.its.length) { const left = ms == null ? null : ms - (performance.now() - t0); if (left != null && left <= 0) break; if (E.runGen(S.its[0], left)) S.its.shift(); else break; } S.ready = !S.its.length; return S.ready; };
    return (SHS[key2] = S); }
  // the explosion's core light: warm amber-gold with a long, smooth falloff (no plateau, no rim)
  const warmSpr = () => fxSprite('eCwarm', 128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 'rgba(255,214,120,0.85)'], [0.12, 'rgba(255,196,92,0.62)'], [0.3, 'rgba(242,165,52,0.32)'], [0.52, 'rgba(217,138,30,0.13)'], [0.75, 'rgba(217,138,30,0.04)'], [1, 'rgba(217,138,30,0)']].forEach(q => gr.addColorStop(q[0], q[1])); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  // the six-pointed fissure pattern, jittered polylines in floor units (x, y before the floor squash)
  function hexagram(R, seed) { const L = [], pt = i => [Math.cos(i / 6 * TAU) * R, Math.sin(i / 6 * TAU) * R];
    const jag = (a, b, n, amp, s) => { const out = [a]; for (let j = 1; j < n; j++) { const u = j / n, nx = -(b[1] - a[1]), ny = b[0] - a[0], d = Math.hypot(nx, ny) || 1, o = (R1(s + j * 1.7) - 0.5) * amp * Math.sin(u * Math.PI); out.push([lerp(a[0], b[0], u) + nx / d * o, lerp(a[1], b[1], u) + ny / d * o]); } out.push(b); return out; };
    for (let i = 0; i < 6; i++) L.push({ p: jag(pt(i), pt(i + 2), 9, R * 0.09, seed + i * 11), d0: 0.15 + 0.05 * (i % 2) });   // the two triangles
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU, r0 = R * 0.12, r1 = R * 0.52; L.push({ p: jag([Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a) * r1, Math.sin(a) * r1], 5, R * 0.06, seed + 70 + i), d0: 0 }); }   // spokes from the centre
    for (const l of L) { let s = 0; l.c = [0]; for (let j = 1; j < l.p.length; j++) { s += Math.hypot(l.p[j][0] - l.p[j - 1][0], l.p[j][1] - l.p[j - 1][1]); l.c.push(s); } l.len = s; }
    return L; }

  /* (v415 EA) the GPU picture: the shared painter (20k6h FGFX, kinds 73..79) when it is usable and this is the Earth ult itself (a variant keeps its 2D
     picture); else the 2D picture below, as it was. hx packs three 0..1 numbers as a colour (the painter's per-quad parameters) */
  const gfx = V => { if (V) return null; try { const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  const hx0 = (r, g, b) => '#' + [r, g, b].map(v => { const q = Math.round(Math.max(0, Math.min(1, v)) * 63) * 4; return (q > 255 ? 255 : q).toString(16).padStart(2, '0'); }).join('');
  /* (v628 FE) the same strings, each made once: a value is one of 64 steps, so the three steps name the string (it was an array, three strings and
     a join for every quad, every frame) */
  const HXC = new Array(262144), hq = v => Math.round(Math.max(0, Math.min(1, v)) * 63);
  const hx = (r, g, b) => { const i = hq(r) * 4096 + hq(g) * 64 + hq(b); if (!(i >= 0 && i < 262144)) return hx0(r, g, b); return HXC[i] || (HXC[i] = hx0(r, g, b)); };
  /* (2026-11-12) V: an optional variant, for Susano O's Dark Spikes (20k5x), which reuses this formation, its spires, its
     eruption choreography and its burst. Left out (as the Earth ult always calls it) everything is exactly as above.
     V = { pal (the spires' material palette, see EARTHC.clusterGen), col { AMBER, GOLD, HONEY, PALE, CORE } (the light
     colours), fis [4 rgba] (the fissure strokes), crk [2 rgba] (the charge's crack lines), band () (the light band sprite),
     dust () (the dust band), warm () (the core light), mote (), puff () (sprites), banner (text, or false), timeK (the
     build-up's timings scaled), oneHit (one hit set shared by every crown: one eruption hit per enemy), crownDmg, finDmg,
     hit (m, dmg, opts) (the damage path), alive () (false: drop the damage, fade out) } */
  U.coronation = (C, H, V) => {
    const VC = V && V.col || { AMBER, GOLD, HONEY, PALE, CORE }, vBand = () => (V && V.band ? V.band() : E.amberBand()), vDust = () => (V && V.dust ? V.dust() : E.dustBand()), vWarm = () => (V && V.warm ? V.warm() : warmSpr());
    const vHit = V && V.hit ? V.hit : (m, d, o) => H.X.hitMon(m, d, o), TK = V && V.timeK || 1, FIS = V && V.fis || ['rgba(217,138,30,1)', 'rgba(217,138,30,1)', 'rgba(242,183,58,1)', 'rgba(255,240,205,1)'], CRK = V && V.crk || ['rgba(242,183,58,1)', 'rgba(255,244,214,1)'];
    const me = H.me, ev = evoOf(C), ADE = ev >= 4, CEL = ev >= 7, K = C.K, evoK = 1 + 0.08 * (ev - 1), DK = C.base * K * evoK;
    const NCR = CEL ? 3 : ADE ? 2 : 1, TOT = [13, 13.7, 14.3, 15, 16.3, 17.7, 19][ev - 1] * DK, WGT = NCR === 1 ? [1] : NCR === 2 ? [0.42, 0.58] : [0.25, 0.33, 0.42];
    const TR = 0.6 * TK, GAP = 0.25 * TK, GROW = 0.24, ER = k => TR + k * GAP, LAST = ER(NCR - 1), HOLD = LAST + GROW + 0.85 * TK, CHG = 0.5 * Math.min(1, TK * 1.3), XB = k => HOLD + CHG + k * 0.07, XL = XB(NCR - 1), LIFE = XL + 1.8;
    const FINF = 0.3, FIN = V && V.finDmg != null ? V.finDmg : TOT * FINF, LEANA = 0.32, fin = { hit: new Set(), fired: false, done: false };   // the finale: 30 % of the total, the crowns share the rest
    // the centre: the aimed monster's group (the centroid of the monsters close to it)
    let cx = C.tx, cy = C.ty; { const g = H.near(cx, cy, 2.4); if (g.length > 1) { cx = g.reduce((a, m) => a + m.x, 0) / g.length; cy = g.reduce((a, m) => a + m.y, 0) / g.length; } const p = H.walk(cx, cy); cx = p.x; cy = p.y; }
    const oneSet = V && V.oneHit ? new Set() : null, crowns = []; for (let k = 0; k < NCR; k++) crowns.push({ k, R: RK[k] * K, dmg: V && V.crownDmg != null ? V.crownDmg : TOT * (1 - FINF) * WGT[k], hit: oneSet || new Set(), done: false, fired: false });
    const RMAX = crowns[NCR - 1].R, star = hexagram(RMAX * 1.02, 17 + ev);
    const pebbles = [], chipsL = [], puffs = [], motes = [], shards = [], log = []; let S = null, chipS = null, bigChips = null, SH = null, dead = false;
    // where a point a fraction v up spire i of crown k is (world x, y and height), and its crack lines (for the charge)
    const along = (k, i, v) => { const [x, y, az] = base(k, i), h = HTK[k] * (1 + 0.025 * (ev - 1)) * v; return [x + Math.sin(LEANA) * Math.cos(az) * h, y + Math.sin(LEANA) * Math.sin(az) * h * E.GY, Math.cos(LEANA) * h]; };
    const cracksOf = []; for (let k = 0; k < NCR; k++) for (let i = 0; i < 6; i++) { const L = []; for (let j = 0; j < 3; j++) { const pts = [], v0 = 0.12 + 0.25 * R1(k * 9 + i * 3 + j), v1 = Math.min(0.92, v0 + 0.35 + 0.3 * R1(i + j * 7 + k)); for (let q = 0; q <= 5; q++) pts.push([lerp(v0, v1, q / 5), (R1(k * 31 + i * 7 + j * 3 + q) - 0.5) * 0.5 * (1 - q / 6)]); L.push(pts); } cracksOf.push(L); }
    if (!V || V.banner !== false) H.X.banner(V && V.banner || 'CRYSTAL CORONATION', '', VC.GOLD, 1.4); H.X.sfx.hum();
    for (let i = 0; i < H.n(10 + 3 * ev); i++) { const l = star[i % star.length], j = 1 + Math.floor(R1(i * 3.1) * (l.p.length - 2)), q = l.p[j]; pebbles.push({ x: cx + q[0], y: cy + q[1] * E.GY, z: 0.03, ph: R1(i) * TAU, s: 0.09 + 0.07 * R1(i * 2.3), v: i % 6, t0: TR * (0.2 + 0.7 * l.c[j] / l.len) }); }
    // where spire i of crown k stands (world)
    const base = (k, i) => { const az = (i + k * 0.5) / 6 * TAU, R = crowns[k].R; return [cx + Math.cos(az) * R, cy + Math.sin(az) * R * E.GY, az]; };
    /* (v628 FE) the same three numbers in one reused array, for the per-frame pictures that read them at once (base made a new array per spire, per pass) */
    const BS = [0, 0, 0], baseS = (k, i) => { const az = (i + k * 0.5) / 6 * TAU, R = crowns[k].R; BS[0] = cx + Math.cos(az) * R; BS[1] = cy + Math.sin(az) * R * E.GY; BS[2] = az; return BS; };
    function erupt(cr, t) {
      cr.fired = true; H.X.sfx.crash(); H.X.shake(7 + cr.k * 3 + ev * 0.5, 0.25); H.X.hitstop(0.04 + 0.015 * cr.k); H.X.light(cx, cy, cr.R * 1.3, 0.5); if (cr.k === NCR - 1) H.X.flash(0.1, VC.PALE);
      for (let i = 0; i < 6; i++) { const [x, y] = base(cr.k, i);
        for (let j = 0; j < H.n(2); j++) { const b = Math.random() * TAU, v = 1.5 + Math.random() * 2.5; chipsL.push({ x: x + Math.cos(b) * 0.2, y: y + Math.sin(b) * 0.12, z: 0.2, vx: Math.cos(b) * v, vy: Math.sin(b) * v * 0.6, vz: 3.5 + Math.random() * 3, s: 0.07 + Math.random() * 0.06 + 0.015 * cr.k, v: j % 6, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 10, t: 0, life: 1.0 + Math.random() * 0.4 }); }
        for (let j = 0; j < H.n(3); j++) { const b = Math.random() * TAU, v = 0.8 + Math.random() * 1.2; puffs.push({ x, y, z: 0.1, vx: Math.cos(b) * v, vy: Math.sin(b) * v * 0.5, vz: 0.35, t: -Math.random() * 0.06, life: 0.9 + Math.random() * 0.5, s: 0.45 + 0.12 * cr.k + Math.random() * 0.25 }); } }
      if (cr.k === 0) { for (const p of pebbles) chipsL.push({ x: p.x, y: p.y, z: p.z, vx: (p.x - cx) * 0.8, vy: (p.y - cy) * 0.8, vz: 2.5 + Math.random() * 2, s: p.s, v: p.v, rot: p.ph, vr: (Math.random() - 0.5) * 8, t: 0, life: 0.9 + Math.random() * 0.3 }); pebbles.length = 0; }
      H.burst(cx, cy, 'spark', 8 + 3 * cr.k, { v: 6, up: 2, g: 5, life: 0.4, size: 1.8, color: [VC.GOLD, VC.HONEY, VC.PALE] }); }
    // the burst of crown k: its spires shatter outward into crystal shards and rock chunks (cosmetic)
    function burst(cr, t) {
      cr.burst = true; H.X.sfx.crash(); H.X.shake(9 + 3 * cr.k + ev * 0.6, 0.3); H.X.light(cx, cy, cr.R * 1.6, 0.6);
      if (cr.k === 0) { H.X.flash(0.14, VC.PALE); H.X.hitstop(0.07); H.X.sfx.crack(); }
      const kz = HTK[cr.k] / HTK[NCR - 1];
      for (let i = 0; i < 6; i++) { const az = base(cr.k, i)[2], ox = Math.cos(az), oy = Math.sin(az);
        for (let j = 0, NS = H.n(3); j < NS; j++) { const v = (j + 0.5) / NS, p = along(cr.k, i, v), sp = 3 + 3.5 * Math.random() + 2 * v, b = (Math.random() - 0.5) * 0.9;
          shards.push({ x: p[0], y: p[1], z: p[2], vx: (ox * Math.cos(b) - oy * Math.sin(b)) * sp, vy: (oy * Math.cos(b) + ox * Math.sin(b)) * sp * 0.7, vz: 2.5 + Math.random() * 3.5 - v * 1.5, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 9, s: (0.85 + 0.5 * Math.random()) * (0.75 + 0.35 * kz), v: (i * 5 + j * 3 + cr.k) % 8, t: 0, life: 1.25 + Math.random() * 0.4, rest: 0 }); }
        for (let j = 0; j < H.n(2); j++) { const p = along(cr.k, i, 0.06 + 0.1 * j), sp = 2 + 2.5 * Math.random(), b = (Math.random() - 0.5) * 1.6;
          chipsL.push({ x: p[0], y: p[1], z: 0.2, vx: (ox * Math.cos(b) - oy * Math.sin(b)) * sp, vy: (oy * Math.cos(b) + ox * Math.sin(b)) * sp * 0.7, vz: 3 + Math.random() * 3, s: 0.16 + 0.1 * Math.random() + 0.03 * cr.k, v: (i + j) % 6, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 8, t: 0, life: 1.3 + Math.random() * 0.3, big: true }); }
        for (let j = 0; j < H.n(3); j++) { const p = along(cr.k, i, Math.random()); motes.push({ x: p[0], y: p[1], z: p[2], vx: ox * (1 + Math.random() * 2), vz: 0.5 + Math.random() * 1.2, t: 0, life: 0.7 + Math.random() * 0.6, s: 0.06 + Math.random() * 0.07 }); }
        for (let j = 0; j < H.n(2); j++) { const p = along(cr.k, i, 0.05), b = (Math.random() - 0.5) * 1.2; puffs.push({ x: p[0], y: p[1], z: 0.1, vx: (ox * Math.cos(b) - oy * Math.sin(b)) * 2, vy: (oy * Math.cos(b) + ox * Math.sin(b)) * 1, vz: 0.4, t: -j * 0.05, life: 0.8, s: 0.3 + 0.05 * cr.k, thin: 1 }); } }
      H.burst(cx, cy, 'spark', 10 + 4 * cr.k, { v: 9, up: 3, g: 6, life: 0.5, size: 2, color: [VC.GOLD, VC.HONEY, VC.PALE, VC.CORE] }); }
    /* (v415 EA) the GPU picture, in three passes: the floor (the charred, glowing six-pointed fissures, the crowns' shockfronts rippling out with their
       dust, light pooling at the roots, the explosion's cracks, shock rings and dust), the far half of the crowns, then (over the monsters) the near half,
       the chips, shards, dust and motes. Each spire is ray-cast per pixel (20k6h kind 73 its body, 76 its light): a faceted amber crystal rising out of the
       floor on a dark stone root, its side crystals and root stones (kind 74) round it */
    const G = { RK: RBK[NCR - 1] / HTK[NCR - 1], sz: 1 + 0.025 * (ev - 1) };
    const XRING = [[0, 1.12, 1, 1], [0.06, 1.3, 0.85, 0], [0.14, 1.5, 0.6, 1]];   /* (v628 FE: the explosion's three shock rings, made once) */
    /* vNEXT HD: the new picture (32d, EARTH_HD_CC): what it needs of this cast, in one object used again */
    const HO = { H, me, ev, cx, cy, crowns, star, pebbles, chips: chipsL, puffs, motes, shards, NCR, RMAX, TR, ER, GROW, LAST, HOLD, CHG, XB, XL, LIFE, X: 0, Y: 0, T: 0, t: 0, out: 1 }, hdo = (f, X, Y, T) => { HO.X = X; HO.Y = Y; HO.T = T; HO.t = f.t; HO.out = cl(f.life / 0.5); return HO; }, HDC = f => !V && typeof EARTH_HD_CC !== 'undefined' && EARTH_HD_CC && EARTH_HD.use(f, 'coronation');
    const hFloor = (Q, X, Y, T, t) => { const out = cl(F.life / 0.5), gone = 1 - sstep(XB(0), XB(0) + 0.5, t), ch = sstep(HOLD, HOLD + CHG, t) * gone, GY = E.GY, Rs = RMAX * 1.02 * T * 1.18;
      const tr = cl(t / TR), a = sstep(0, 0.08, t) * (1 + 1.2 * ch) * out * (1 - sstep(XL + 0.2, LIFE - 0.4, t)) * (0.55 + 0.45 * (1 - sstep(XL, XL + 0.4, t))), pulse = t > ER(0) ? Math.exp(-(t - ER(0)) * 3) : 0;
      if (a > 0.01) { const sd = 3 + (ev % 4), heat = cl(0.5 + 0.35 * ch + 0.3 * pulse - 0.45 * sstep(XB(0), XB(0) + 1.2, t));
        Q.quad(78, X, Y, Rs, 0, 0, Rs * GY, '#000000', Math.min(1, a * 0.75), 2, sd, tr); Q.quad(77, X, Y, Rs, 0, 0, Rs * GY, hx(heat, 0.6 * pulse, 0), Math.min(1, a * 0.85), 0, sd, tr); }
      Q.glow(X, Y, RMAX * T * 1.05, VC.AMBER, (0.12 * sm(tr) + 0.15 * pulse + 0.28 * ch) * gone * out, GY); Q.glow(X, Y, RMAX * T * 0.45, VC.HONEY, (0.1 * pulse + 0.2 * ch) * gone * out, GY);
      // the crowns' shockfronts: a crest of light rippling out to the ring, its dust behind; light pooling at each root
      for (const cr of crowns) { const p = t - ER(cr.k); if (p < 0) continue; const RR = cr.R * T, q = cl(p / 0.2), q2 = cl(p / 0.55);
        if (q2 < 1) { const rd = RR * (0.2 + 1.0 * H.ease.out(q2)), rl = RR * (0.12 + 0.95 * H.ease.out(q)); Q.quad(78, X, Y, rd / 0.8, 0, 0, rd / 0.8 * GY, '#8C7A62', (1 - q2) * sstep(0, 0.1, q2) * 0.7 * out, 1, cr.k * 3.1, 0.22);
          Q.quad(79, X, Y, rl / 0.8, 0, 0, rl / 0.8 * GY, VC.GOLD, (1 - q2) * 0.95 * out, 0, cr.k * 2.3, 0.2); }
        const g = Math.exp(-p * 3) * 0.6 + (0.16 + 0.5 * ch) * gone; for (let i = 0; i < 6; i++) { const b = baseS(cr.k, i), x = b[0], y = b[1]; Q.glow(H.sx(x), H.sy(y), T * (0.8 + 0.25 * cr.k), VC.AMBER, g * out * 0.8, GY); } }
      // the explosion: a hot core of light, cracks bursting out of the middle, shock rings and a dust ring, light under the landed shards
      if (t >= XB(0)) { const p = t - XB(0), RR = RMAX * T, rc = RR * 0.95;
        Q.glow(X, Y, RR * 1.0, VC.HONEY, 0.75 * Math.exp(-p * 4) * out, GY); Q.glow(X, Y, RR * 1.5, VC.AMBER, 0.4 * Math.exp(-p * 2) * out, GY);
        const ca = out * (1 - sstep(0.6, 1.6, p)); if (ca > 0.01) { const rq = 11 + 0.99 * sm(p / 0.22); Q.quad(78, X, Y, rc, 0, 0, rc * GY, '#000000', ca * 0.8, 3, 7 + ev, rq); Q.quad(77, X, Y, rc, 0, 0, rc * GY, hx(1 - sstep(0, 1.4, p) * 0.75, 0.3 * Math.exp(-p * 5), 0), ca, 1, 7 + ev, rq); }
        for (let ri = 0; ri < 3; ri++) { const RG = XRING[ri], d = RG[0], sc = RG[1], w = RG[2], lt = RG[3]; const q = cl((p - d) / 0.55); if (q <= 0 || q >= 1) continue; const rr = RR * (0.15 + sc * H.ease.out(q)) + 3;
          if (lt) Q.quad(79, X, Y, rr / 0.8, 0, 0, rr / 0.8 * GY, d ? VC.AMBER : VC.GOLD, (1 - q) * sstep(0, 0.08, q) * w * out, 0, 5 + d * 10, 0.16); else Q.quad(78, X, Y, rr / 0.8, 0, 0, rr / 0.8 * GY, '#8C7A62', (1 - q) * sstep(0, 0.08, q) * w * 0.8 * out, 1, 4.4, 0.3); }
        for (const q of shards) if (q.rest) Q.glow(H.sx(q.x), H.sy(q.y), T * 0.35 * q.s, VC.AMBER, 0.4 * (1 - sstep(q.life - 0.5, q.life, q.t)) * out, GY); } };
    // the crowns' spires (front: the near half, over the monsters): each a list item sorted far to near with its root stones and side crystals
    /* (v628 FE) the spires' draw list as pooled records (it was a closure and an object for each spire, side crystal and stone, every frame), the
       monsters' screen points worked out once a call (they were worked out again for each spire in front), the constant colours made once: the same
       quads with the same numbers in the same order (a stable sort by y of the same list). window.__FE_OFF = 1: as v627 */
    const SPP = [], SPL = [], MXY = [], HX0 = hx(0, 0.3, 0), HX00 = hx(0, 0, 0), byY = (p, q) => p.y - q.y;
    const hSpires = (Q, T, t, front) => { if (typeof window !== 'undefined' && window.__FE_OFF === 1) return hSpires0(Q, T, t, front);
      const out = cl(F.life / 0.5), PX = H.sx(me.x), PY = H.sy(me.y) - T * 0.45, GY = E.GY, k0 = Q.k || 1, L = SPL; let np = 0, nm = 0; L.length = 0;
      const rec = () => { const o = SPP[np] || (SPP[np] = { y: 0, kd: 0, x: 0, cy: 0, h: 0, a: 0, q0: 0, q1: 0, q2: 0, gl: 0, ch: 0, bd: 0, fl: 0, by: 0, ck: 0 }); np++; L.push(o); return o; };
      if (front) for (const m of H.living()) { MXY[nm++] = H.sx(m.x); MXY[nm++] = H.sy(m.y) - T * 0.4; }
      for (const cr of crowns) { const e = ER(cr.k); if (t < e || t >= XB(cr.k)) continue;
        for (let i = 0; i < 6; i++) { const b3 = baseS(cr.k, i), x = b3[0], y = b3[1], az = b3[2]; if ((Math.sin(az) >= 0) !== front) continue; const p = t - (e + i * 0.018); if (p < 0) continue;
          const j = (2 * i + cr.k) % 12, kz = HTK[cr.k] / HTK[NCR - 1], hs = HTK[cr.k] * G.sz * (0.9 + 0.2 * R1(j * 3.3 + ev)), Hp = hs * T, rr = G.RK / (0.9 + 0.2 * R1(j * 3.3 + ev)), ln = 0.32 + (R1(j * 5.1) - 0.5) * 0.08;
          const gu = cl(p / GROW), grow = gu < 1 ? 1 - Math.pow(1 - gu, 3) + Math.sin(gu * Math.PI) * 0.08 : 1, ch = sstep(HOLD, HOLD + CHG, t), trem = ch * ch * T * 0.035;
          const bx = H.sx(x) + Math.sin(t * 71 + i * 2.1) * trem, by = H.sy(y) + Math.sin(t * 59 + i) * trem * 0.4, Hd = Hp * Math.max(1, grow) * (1 + 0.03 * ch), sink = cl(1 - grow);
          let A = out * sstep(0, 0.04, p); if (front) { const inX = Math.abs(PX - bx) / (Hd * 0.3 + T * 0.3), inY = PY < by && PY > by - Hd * 1.05 - T * 0.2 ? 1 : 0; A *= 1 - 0.55 * inY * (1 - sstep(0.6, 1.0, inX));
            let mk = 0; for (let q = 0; q < nm; q += 2) { const mx = MXY[q], my = MXY[q + 1]; if (my < by && my > by - Hd && Math.abs(mx - bx) < Hd * 0.3 + T * 0.25) mk = Math.max(mk, 1 - sstep(0.2, 0.45, Math.abs(mx - bx) / (Hd * 0.6))); } A *= 1 - 0.4 * mk; }
          const flash = Math.exp(-p * 5), gl = (0.32 + 0.1 * Math.sin(t * 3 + i) + flash * 1.1 + 0.25 * ch) * 0.75, hc = (t - (LAST + 0.35 + cr.k * 0.12 + i * 0.03)) / 0.8, bd = hc > -0.1 && hc < 1.15 ? Math.max(0.002, Math.min(1, hc)) : 0;
          { const o = rec(); o.y = by; o.kd = 0; o.x = bx; o.cy = by + sink * Hd - 0.48 * Hd; o.h = Hd; o.a = A; o.q0 = (j * 7 + ev) % 1000; o.q1 = Math.floor(Hd * k0) + Math.min(0.9, rr); o.q2 = (az % TAU + TAU) % TAU + 7 * (Math.floor(ln * 100) + 200 * Math.floor(sink * 40));   // (sunk: the floor cuts it, it rises out of it)
            o.gl = gl; o.ch = ch; o.bd = bd; o.fl = flash; o.by = by; o.ck = cr.k; }
          // its side crystals, leaning further out, and the stones heaped at its root
          const r = RBK[NCR - 1] * G.sz * kz, nsd = 1 + (cr.k === 0 && j % 2 ? 1 : 0);   // (v510 EP: was 1-3 each on every crown: two ray-cast quads apiece, the ult's heaviest fill)
          for (let q = 0; q < nsd; q++) { const a = (q - 0.5) * 2.1 + R1(j * 5 + q * 3) * 0.8, h2 = hs * (0.32 + 0.16 * R1(j * 7 + q)), H2 = h2 * T * Math.max(1, grow), ox = Math.cos(az + a) * r * 0.75 * T, oy = Math.sin(az + a) * r * 0.75 * T * GY, sx2 = bx + ox, sy2 = by + oy, ln2 = Math.min(1.2, 0.62 + 0.2 * R1(q + j)), az2 = ((az + a) % TAU + TAU) % TAU;
            const o = rec(); o.y = sy2; o.kd = 1; o.x = sx2; o.cy = sy2 + sink * H2 - 0.48 * H2; o.h = H2; o.a = A; o.q0 = (j * 5 + q + 61) % 1000; o.q1 = Math.floor(H2 * k0) + Math.min(0.9, r * 0.55 / h2); o.q2 = az2 + 7 * (Math.floor(ln2 * 100) + 200 * Math.floor(sink * 40)); o.gl = gl; o.ch = ch; }
          for (let q = 0; q < 2; q++) { const a = q / 2 * TAU + 0.6 + R1(j + q * 2) * 1.2, rs = r * (0.62 + 0.25 * R1(j * 3 + q)) * T * Math.min(1, gu * 2.2), rx = bx + Math.cos(az + a) * r * T, ry = by + Math.sin(az + a) * r * T * GY;
            if (rs > 0.8) { const o = rec(); o.y = ry + rs * 0.2; o.kd = 2; o.x = rx; o.cy = ry - rs * 0.45; o.h = rs * 1.15; o.a = A; o.q0 = (j * 3 + q + 17) % 1000; o.q1 = Math.floor(rs * k0) + 0.55; o.q2 = (q * 1.7 + j) % TAU + 7 * Math.floor((0.25 + 0.5 * ch) * 100); o.ch = ch; } } } }
      L.sort(byY);
      for (const o of L) { if (o.kd === 0) { const Hd = o.h; Q.quad(73, o.x, o.cy, 0.62 * Hd, 0, 0, 0.66 * Hd, HX0, o.a, o.q0, o.q1, o.q2); Q.quad(76, o.x, o.cy, 0.62 * Hd, 0, 0, 0.66 * Hd, hx(Math.min(1, o.gl), o.ch, o.bd), o.a, o.q0, o.q1, o.q2);
          if (o.fl > 0.05) Q.glow(o.x, o.by - Hd * 0.3, T * (0.6 + 0.2 * o.ck), VC.HONEY, o.fl * 0.5 * o.a); if (o.ch > 0.02) Q.glow(o.x, o.by - Hd * 0.45, T * (0.5 + 0.25 * o.ck) * (0.6 + o.ch), VC.HONEY, o.ch * o.ch * 0.45 * o.a); }
        else if (o.kd === 1) { const H2 = o.h; Q.quad(73, o.x, o.cy, 0.62 * H2, 0, 0, 0.66 * H2, HX00, o.a, o.q0, o.q1, o.q2); Q.quad(76, o.x, o.cy, 0.62 * H2, 0, 0, 0.66 * H2, hx(Math.min(1, o.gl * 0.8), o.ch, 0), o.a, o.q0, o.q1, o.q2); }
        else Q.quad(74, o.x, o.cy, o.h, 0, 0, o.h, hx(0.35 + 0.4 * o.ch, 0, 0), o.a, o.q0, o.q1, o.q2); }
      L.length = 0; };
    const hSpires0 = (Q, T, t, front) => {   /* (v627, kept for window.__FE_OFF) */ const out = cl(F.life / 0.5), PX = H.sx(me.x), PY = H.sy(me.y) - T * 0.45, mons = front ? H.living() : [], L = [], GY = E.GY, k0 = Q.k || 1;
      for (const cr of crowns) { const e = ER(cr.k); if (t < e || t >= XB(cr.k)) continue;
        for (let i = 0; i < 6; i++) { const [x, y, az] = base(cr.k, i); if ((Math.sin(az) >= 0) !== front) continue; const p = t - (e + i * 0.018); if (p < 0) continue;
          const j = (2 * i + cr.k) % 12, kz = HTK[cr.k] / HTK[NCR - 1], hs = HTK[cr.k] * G.sz * (0.9 + 0.2 * R1(j * 3.3 + ev)), Hp = hs * T, rr = G.RK / (0.9 + 0.2 * R1(j * 3.3 + ev)), ln = 0.32 + (R1(j * 5.1) - 0.5) * 0.08;
          const gu = cl(p / GROW), grow = gu < 1 ? 1 - Math.pow(1 - gu, 3) + Math.sin(gu * Math.PI) * 0.08 : 1, ch = sstep(HOLD, HOLD + CHG, t), trem = ch * ch * T * 0.035;
          const bx = H.sx(x) + Math.sin(t * 71 + i * 2.1) * trem, by = H.sy(y) + Math.sin(t * 59 + i) * trem * 0.4, Hd = Hp * Math.max(1, grow) * (1 + 0.03 * ch), sink = cl(1 - grow);
          let A = out * sstep(0, 0.04, p); if (front) { const inX = Math.abs(PX - bx) / (Hd * 0.3 + T * 0.3), inY = PY < by && PY > by - Hd * 1.05 - T * 0.2 ? 1 : 0; A *= 1 - 0.55 * inY * (1 - sstep(0.6, 1.0, inX));
            let mk = 0; for (const m of mons) { const mx = H.sx(m.x), my = H.sy(m.y) - T * 0.4; if (my < by && my > by - Hd && Math.abs(mx - bx) < Hd * 0.3 + T * 0.25) mk = Math.max(mk, 1 - sstep(0.2, 0.45, Math.abs(mx - bx) / (Hd * 0.6))); } A *= 1 - 0.4 * mk; }
          const flash = Math.exp(-p * 5), gl = (0.32 + 0.1 * Math.sin(t * 3 + i) + flash * 1.1 + 0.25 * ch) * 0.75, hc = (t - (LAST + 0.35 + cr.k * 0.12 + i * 0.03)) / 0.8, bd = hc > -0.1 && hc < 1.15 ? Math.max(0.002, Math.min(1, hc)) : 0;
          L.push({ y: by, f: () => { const q0 = (j * 7 + ev) % 1000, q1 = Math.floor(Hd * k0) + Math.min(0.9, rr), q2 = (az % TAU + TAU) % TAU + 7 * (Math.floor(ln * 100) + 200 * Math.floor(sink * 40)), cy0 = by + sink * Hd - 0.48 * Hd;   // (sunk: the floor cuts it, it rises out of it)
            Q.quad(73, bx, cy0, 0.62 * Hd, 0, 0, 0.66 * Hd, hx(0, 0.3, 0), A, q0, q1, q2); Q.quad(76, bx, cy0, 0.62 * Hd, 0, 0, 0.66 * Hd, hx(Math.min(1, gl), ch, bd), A, q0, q1, q2);
            if (flash > 0.05) Q.glow(bx, by - Hd * 0.3, T * (0.6 + 0.2 * cr.k), VC.HONEY, flash * 0.5 * A); if (ch > 0.02) Q.glow(bx, by - Hd * 0.45, T * (0.5 + 0.25 * cr.k) * (0.6 + ch), VC.HONEY, ch * ch * 0.45 * A); } });
          // its side crystals, leaning further out, and the stones heaped at its root
          const r = RBK[NCR - 1] * G.sz * kz, nsd = 1 + (cr.k === 0 && j % 2 ? 1 : 0);   // (v510 EP: was 1-3 each on every crown: two ray-cast quads apiece, the ult's heaviest fill)
          for (let q = 0; q < nsd; q++) { const a = (q - 0.5) * 2.1 + R1(j * 5 + q * 3) * 0.8, h2 = hs * (0.32 + 0.16 * R1(j * 7 + q)), H2 = h2 * T * Math.max(1, grow), ox = Math.cos(az + a) * r * 0.75 * T, oy = Math.sin(az + a) * r * 0.75 * T * GY, sx2 = bx + ox, sy2 = by + oy, ln2 = Math.min(1.2, 0.62 + 0.2 * R1(q + j)), az2 = ((az + a) % TAU + TAU) % TAU;
            L.push({ y: sy2, f: () => { const q0 = (j * 5 + q + 61) % 1000, q1 = Math.floor(H2 * k0) + Math.min(0.9, r * 0.55 / h2), q2 = az2 + 7 * (Math.floor(ln2 * 100) + 200 * Math.floor(sink * 40)), cy0 = sy2 + sink * H2 - 0.48 * H2;
              Q.quad(73, sx2, cy0, 0.62 * H2, 0, 0, 0.66 * H2, hx(0, 0, 0), A, q0, q1, q2); Q.quad(76, sx2, cy0, 0.62 * H2, 0, 0, 0.66 * H2, hx(Math.min(1, gl * 0.8), ch, 0), A, q0, q1, q2); } }); }
          for (let q = 0; q < 2; q++) { const a = q / 2 * TAU + 0.6 + R1(j + q * 2) * 1.2, rs = r * (0.62 + 0.25 * R1(j * 3 + q)) * T * Math.min(1, gu * 2.2), rx = bx + Math.cos(az + a) * r * T, ry = by + Math.sin(az + a) * r * T * GY;
            if (rs > 0.8) L.push({ y: ry + rs * 0.2, f: () => Q.quad(74, rx, ry - rs * 0.45, rs * 1.15, 0, 0, rs * 1.15, hx(0.35 + 0.4 * ch, 0, 0), A, (j * 3 + q + 17) % 1000, Math.floor(rs * k0) + 0.55, (q * 1.7 + j) % TAU + 7 * Math.floor((0.25 + 0.5 * ch) * 100)) }); } } }
      L.sort((p, q) => p.y - q.y); for (const o of L) o.f(); };
    // the debris over the monsters: pebbles and chips (stones), the shards (crystals tumbling, then lying and fading), the explosion's core, dust, motes
    const rot = v => (v % TAU + TAU) % TAU, HXP = hx(0.5, 0, 0), HXC2 = hx(0.5, 0.15, 0);   /* (v628 FE: made once, not per call / per pebble) */
    const hDraw = (Q, X, Y, T, t) => { const out = cl(F.life / 0.5), k0 = Q.k || 1;
      for (const p of pebbles) { if (t < p.t0) continue; const R = p.s * T * 0.55; Q.quad(74, H.sx(p.x + (p.jx || 0)), H.sy(p.y) - p.z * T, R * 1.15, 0, 0, R * 1.15, HXP, out * sstep(0, 0.15, t - p.t0), 30 + p.v * 3, Math.floor(R * k0) + 0.3, rot(p.ph)); }
      for (const q of chipsL) { const R = q.s * T * (q.big ? 0.62 : 0.55); Q.quad(74, H.sx(q.x), H.sy(q.y) - q.z * T, R * 1.15, 0, 0, R * 1.15, HXC2, out * (1 - sstep(q.life - 0.3, q.life, q.t)), 40 + q.v * 3 + (q.big ? 20 : 0), Math.floor(R * k0) + (q.big ? 0.5 : 0.2), rot(q.rot) + 7 * (q.big ? Math.floor(Math.exp(-q.t * 2) * 60) : 0)); }
      for (const q of shards) { const Ls = T * (0.42 + 0.3 * R1(q.v * 5.7)) * q.s * 1.05, sx = H.sx(q.x), sy = H.sy(q.y) - q.z * T, a = out * (1 - sstep(q.life - 0.45, q.life, q.t)), hot = Math.exp(-q.t * 2.5), q0 = 2000 + 20 + q.v * 7, q1 = Math.floor(Ls * k0) + 0.17 + 0.03 * R1(q.v), q2 = rot(q.rot) + 7 * Math.floor(rot(q.t * 6 + q.v) * 100);
        Q.quad(73, sx, sy, 0.62 * Ls, 0, 0, 0.62 * Ls, '#000000', a, q0, q1, q2); Q.quad(76, sx, sy, 0.62 * Ls, 0, 0, 0.62 * Ls, hx(0.12 + hot * 0.5, 0, 0), a, q0, q1, q2); if (hot > 0.05) Q.glow(sx, sy, Ls * 0.7, VC.HONEY, hot * 0.35 * a); }
      if (t >= XB(0)) { const p = t - XB(0), r1 = RMAX * T * 0.75, r2 = RMAX * T * 1.2; Q.glow(X, Y - T * 0.6, r1, VC.HONEY, 0.8 * Math.exp(-p * 6) * out); Q.glow(X, Y - T * 0.5, r2, VC.AMBER, 0.4 * Math.exp(-p * 3.5) * out); if (p < 0.6) Q.quad(79, X, Y - T * 0.55, r1 * 0.9, 0, 0, r1 * 0.9, VC.GOLD, out, 1, 2.7 + ev, p / 0.6); }
      { const PX = H.sx(me.x), PY = H.sy(me.y) - T * 0.45; for (const p of puffs) { if (p.t < 0) continue; const q = p.t / p.life, sx = H.sx(p.x), sy = H.sy(p.y) - p.z * T, r = T * p.s * (0.6 + 0.9 * q); Q.quad(78, sx, sy, r, 0, 0, r * 0.8, '#8C7A62', Math.sin(Math.min(1, q * 4) * Math.PI / 2) * (1 - q) * (p.thin ? 0.5 : 0.85) * out * (0.4 + 0.6 * sstep(0.3 * T, T, Math.hypot(sx - PX, sy - PY))), 0, (p.s * 97) % 13, q); } }
      for (const p of motes) { const q = p.t / p.life, r = T * p.s * (1 + q), tw = 0.6 + 0.4 * Math.sin(p.t * 17 + p.s * 99), x = H.sx(p.x), y = H.sy(p.y) - p.z * T, a = Math.sin(q * Math.PI) * tw * out; Q.glow(x, y, r * 1.4, VC.GOLD, a * 0.5); Q.star(x, y, r * 1.6, a, VC.PALE); } };
    const F = H.add({ life: LIFE, x: cx, y: cy, key: 'coronation', log, NCR,
      update(dt, f) {
        const t = f.t;
        if ((me.dead || (V && V.alive && !V.alive())) && !dead) { dead = true; f.life = Math.min(f.life, 0.6); }
        // the crowns: each erupts on time; its shockfront hits each enemy in its footprint once, as the front reaches it
        for (const cr of crowns) { if (dead || cr.done) continue; const e = ER(cr.k); if (t < e) continue; if (!cr.fired) erupt(cr, t);
          const fr = cr.R * H.ease.out(cl((t - e) / 0.2)); let n = 0;
          for (const m of H.living()) { if (cr.hit.has(m)) continue; if (Math.hypot(m.x - cx, m.y - cy) - m.r < fr) { cr.hit.add(m); vHit(m, cr.dmg, C.dmgO({ kb: 2 + cr.k, stun: 0.25 })); n++; } }
          if (n) log.push({ t, kind: 'crown', k: cr.k, n });
          if (t >= e + 0.2) cr.done = true; }
        // the explosion: inner crown first, then outward in quick succession; its own shock ring hits each enemy within
        // the outermost crown's footprint once, as the drawn ring reaches it
        if (!dead) for (const cr of crowns) if (!cr.burst && t >= XB(cr.k)) burst(cr, t);
        if (!dead && !fin.done && t >= XB(0)) { const fr = RMAX * 1.05 * H.ease.out(cl((t - XB(0)) / 0.22)); let n = 0;
          for (const m of H.living()) { if (fin.hit.has(m)) continue; if (Math.hypot(m.x - cx, m.y - cy) - m.r < fr) { fin.hit.add(m); vHit(m, FIN, C.dmgO({ kb: 5, stun: 0.4 })); n++; } }
          if (n) log.push({ t, kind: 'finale', n }); if (t >= XB(0) + 0.22) fin.done = true; }
        for (let i = shards.length - 1; i >= 0; i--) { const q = shards[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= 14 * dt; q.rot += q.vr * dt; if (q.z < 0.06) { q.z = 0.06; if (q.vz < -2) { q.vz = -q.vz * 0.28; q.vx *= 0.5; q.vy *= 0.5; q.vr *= 0.5; } else { q.vz = 0; q.rest = 1; const d = Math.exp(-dt * 7); q.vx *= d; q.vy *= d; q.vr *= d; } } if (q.t >= q.life) shards.splice(i, 1); }
        for (const p of pebbles) { const u = sm((t - p.t0) / 0.25); p.z = 0.03 + u * (0.04 + 0.05 * Math.abs(Math.sin(t * 31 + p.ph))); p.jx = u * Math.sin(t * 43 + p.ph) * 0.03; }
        // crystal dust floats up from the formation while it holds
        if (t > ER(0) + 0.2 && t < HOLD + 0.2 && Math.random() < dt * (8 + 4 * NCR) * H.Q()) { const k = Math.floor(Math.random() * NCR), i = Math.floor(Math.random() * 6), [x, y] = base(k, i), h = HTK[k] * Math.random() * 0.9; motes.push({ x: x + (Math.random() - 0.5) * 0.4, y: y, z: h, vx: (Math.random() - 0.5) * 0.3, vz: 0.4 + Math.random() * 0.6, t: 0, life: 1.0 + Math.random() * 0.8, s: 0.05 + Math.random() * 0.06 }); }
        // heavier chips falling round the roots
        if (t > ER(0) + 0.3 && t < HOLD && Math.random() < dt * 1.6 * NCR * H.Q()) { const k = Math.floor(Math.random() * NCR), [x, y] = base(k, Math.floor(Math.random() * 6)); chipsL.push({ x: x + (Math.random() - 0.5) * 0.4, y: y + 0.05, z: HTK[k] * (0.2 + 0.3 * Math.random()), vx: (Math.random() - 0.5) * 0.8, vy: 0, vz: 0, s: 0.05 + Math.random() * 0.05, v: Math.floor(Math.random() * 6), rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 6, t: 0, life: 0.9 }); }
        for (let i = chipsL.length - 1; i >= 0; i--) { const q = chipsL[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= 15 * dt; q.rot += q.vr * dt; if (q.z < 0.03) { q.z = 0.03; if (q.vz < -1.5) { q.vz = -q.vz * 0.3; q.vx *= 0.5; q.vy *= 0.5; } else { q.vz = 0; q.vx *= Math.exp(-dt * 8); q.vy *= Math.exp(-dt * 8); q.vr *= Math.exp(-dt * 8); } } if (q.t >= q.life) chipsL.splice(i, 1); }
        for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.t += dt; if (p.t < 0) continue; const d = Math.exp(-2 * dt); p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.t >= p.life) puffs.splice(i, 1); }
        for (let i = motes.length - 1; i >= 0; i--) { const p = motes[i]; p.t += dt; p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= Math.exp(-dt * 1.5); if (p.t >= p.life) motes.splice(i, 1); }
      },
      drawFloor(c, f, X0, Y0, Tz) { if (HDC(f)) { const T = H.X.Tz(); EARTH_HD_CC.floor(c, f, hdo(f, H.sx(cx), H.sy(cy), T)); } },   /* vNEXT HD: the broken stumps, under every warning */
      drawUnder(c, f, X, Y, T) {
        if (HDC(f) && EARTH_HD_CC.under(c, f, hdo(f, X, Y, T))) return;   /* vNEXT HD */
        const t = f.t, out = cl(f.life / 0.5), gone = 1 - sstep(XB(0), XB(0) + 0.5, t), ch = sstep(HOLD, HOLD + CHG, t) * gone;
        { const FG = gfx(V); if (FG) { let Q = FG.begin(c, null); hFloor(Q, X, Y, T, t); FG.flush(c); Q = FG.begin(c, null); hSpires(Q, T, t, false); FG.flush(c); return; } }   /* (v415 EA) */
        prep(c, T, t);
        // the fissures: the six-pointed pattern traced over the area, then held, dimming as the spires retract (light only)
        { const tr = cl(t / TR), a = sstep(0, 0.08, t) * (1 + 1.2 * ch) * out * (1 - sstep(XL + 0.2, LIFE - 0.4, t)) * (0.55 + 0.45 * (1 - sstep(XL, XL + 0.4, t))), pulse = t > ER(0) ? Math.exp(-(t - ER(0)) * 3) : 0;
          if (a > 0.01) { c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
            for (const [lw, col, al] of [[T * 0.32, FIS[0], 0.07], [T * 0.15, FIS[1], 0.2], [T * 0.07, FIS[2], 0.55], [T * 0.028, FIS[3], 0.85]]) { c.strokeStyle = col; c.lineWidth = lw; c.globalAlpha = Math.min(1, al * a * (1 + pulse));
              for (const l of star) { const u = cl((tr - l.d0) / (1 - l.d0)); if (u <= 0) continue; const L = l.len * u; c.beginPath(); c.moveTo(X + l.p[0][0] * T, Y + l.p[0][1] * T * E.GY);
                for (let j = 1; j < l.p.length; j++) { if (l.c[j] <= L) c.lineTo(X + l.p[j][0] * T, Y + l.p[j][1] * T * E.GY); else { const e = (L - l.c[j - 1]) / (l.c[j] - l.c[j - 1]); c.lineTo(X + lerp(l.p[j - 1][0], l.p[j][0], e) * T, Y + lerp(l.p[j - 1][1], l.p[j][1], e) * T * E.GY); break; } } c.stroke(); } }
            c.restore();
            // the tracing heads glow
            if (tr < 1) for (const l of star) { const u = cl((tr - l.d0) / (1 - l.d0)); if (u <= 0 || u >= 1) continue; const L = l.len * u; let j = 1; while (j < l.p.length - 1 && l.c[j] < L) j++; const e = (L - l.c[j - 1]) / (l.c[j] - l.c[j - 1]), hx = lerp(l.p[j - 1][0], l.p[j][0], e), hy = lerp(l.p[j - 1][1], l.p[j][1], e); E.glowAt(c, X + hx * T, Y + hy * T * E.GY, T * 0.45, VC.HONEY, 0.6 * a); } }
          // a soft field of light over the area while it builds
          E.floorSpr(c, glowSprite(VC.AMBER), X, Y, RMAX * T * 1.05, (0.1 * sm(tr) + 0.15 * pulse + 0.25 * ch) * gone * out, true); }
        // the explosion on the floor: a hot core of light, a feathered amber shock ring with a dust ring behind, light
        // under the landed shards (light only, fading)
        if (t >= XB(0)) { const p = t - XB(0), RR = RMAX * T;
          E.floorSpr(c, vWarm(), X, Y, RR * 1.0, 0.8 * Math.exp(-p * 4) * out, true); E.floorSpr(c, vWarm(), X, Y, RR * 1.5, 0.35 * Math.exp(-p * 2) * out, true);
          for (const [d, sc, w, lt] of [[0, 1.12, 1, 1], [0.06, 1.3, 0.85, 0], [0.14, 1.5, 0.5, 1]]) { const q = cl((p - d) / 0.55); if (q > 0 && q < 1) E.floorSpr(c, lt ? vBand() : vDust(), X, Y, RR * (0.15 + sc * H.ease.out(q)) + 3, (1 - q) * sstep(0, 0.08, q) * w * out, !!lt); }
          for (const q of shards) if (q.rest) E.floorSpr(c, glowSprite(VC.AMBER), H.sx(q.x), H.sy(q.y), T * 0.35 * q.s, 0.35 * (1 - sstep(q.life - 0.5, q.life, q.t)) * out, true); }
        // the crowns' shockfronts: a light band and a dust band racing from the centre to the ring; light pools at the roots
        for (const cr of crowns) { const p = t - ER(cr.k); if (p < 0) continue; const RR = cr.R * T, q = cl(p / 0.2), q2 = cl(p / 0.55);
          if (q2 < 1) { E.floorSpr(c, vDust(), X, Y, RR * (0.2 + 1.0 * H.ease.out(q2)), (1 - q2) * sstep(0, 0.1, q2) * 0.75 * out); E.floorSpr(c, vBand(), X, Y, RR * (0.12 + 0.95 * H.ease.out(q)) + 2, (1 - q2) * 0.95 * out, true); }
          const g = Math.exp(-p * 3) * 0.6 + (0.16 + 0.5 * ch) * gone; for (let i = 0; i < 6; i++) { const [x, y] = base(cr.k, i); E.floorSpr(c, glowSprite(VC.AMBER), H.sx(x), H.sy(y), T * (0.8 + 0.25 * cr.k), g * out, true); } }
        // the back half of each crown stands behind the monsters
        spires(c, T, t, false, out);
      },
      draw(c, f, X, Y, T) {
        if (HDC(f) && EARTH_HD_CC.over(c, f, hdo(f, X, Y, T))) return;   /* vNEXT HD */
        const t = f.t, out = cl(f.life / 0.5);
        { const FG = gfx(V); if (FG) { const Q = FG.begin(c, null); hSpires(Q, T, t, true); hDraw(Q, X, Y, T, t); FG.flush(c); return; } }   /* (v415 EA) */
        spires(c, T, t, true, out);
        // pebbles and chips, dust, crystal dust
        const cs = chipS; if (cs) { for (const p of pebbles) { if (t < p.t0) continue; const r2 = cs[p.v], s = p.s * T / r2.S, sx = H.sx(p.x + (p.jx || 0)), sy = H.sy(p.y) - p.z * T; c.save(); c.globalAlpha = out * sstep(0, 0.15, t - p.t0); c.translate(sx, sy); c.rotate(p.ph); c.drawImage(r2.body, -r2.cx * s, -r2.cy * s, r2.W * s, r2.H * s); c.restore(); }
          for (const q of chipsL) { const r2 = (q.big && bigChips ? bigChips : cs)[q.v], s = q.s * T / r2.S, sx = H.sx(q.x), sy = H.sy(q.y) - q.z * T; c.save(); c.globalAlpha = out * (1 - sstep(q.life - 0.3, q.life, q.t)); c.translate(sx, sy); c.rotate(q.rot); c.drawImage(r2.body, -r2.cx * s, -r2.cy * s, r2.W * s, r2.H * s); c.restore(); } }
        // the crystal shards: tumbling, then lying and fading
        if (SH && SH.ready) for (const q of shards) { const r2 = SH.v[q.v], k = T / r2.S * q.s, sx = H.sx(q.x), sy = H.sy(q.y) - q.z * T, a = out * (1 - sstep(q.life - 0.45, q.life, q.t)), hot = Math.exp(-q.t * 2.5);
          c.save(); c.globalAlpha = a; c.translate(sx, sy); c.rotate(q.rot); c.drawImage(r2.body, -r2.cx * k, -r2.cy * k * 0.6, r2.W * k, r2.H * k); c.restore();
          if (hot > 0.03) { c.save(); c.translate(sx, sy); c.rotate(q.rot); E.addLayer(c, r2.glow, -r2.cx * k, -r2.cy * k * 0.6, r2.W * k, r2.H * k, hot * 1.2 * a); c.restore(); } }
        if (t >= XB(0)) { const p = t - XB(0), w = vWarm(), r1 = RMAX * T * 0.75, r2 = RMAX * T * 1.2; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, 0.8 * Math.exp(-p * 6) * out); c.drawImage(w, X - r1, Y - T * 0.6 - r1, r1 * 2, r1 * 2); c.globalAlpha = Math.min(1, 0.4 * Math.exp(-p * 3.5) * out); c.drawImage(w, X - r2, Y - T * 0.5 - r2, r2 * 2, r2 * 2); c.restore(); }
        { const sp = V && V.puff ? V.puff() : E.puff(), PX = H.sx(me.x), PY = H.sy(me.y) - T * 0.45; c.save(); for (const p of puffs) { if (p.t < 0) continue; const q = p.t / p.life, sx = H.sx(p.x), sy = H.sy(p.y) - p.z * T, r = T * p.s * (0.6 + 0.9 * q); c.globalAlpha = Math.sin(Math.min(1, q * 4) * Math.PI / 2) * (1 - q) * (p.thin ? 0.4 : 0.7) * out * (0.4 + 0.6 * sstep(0.3 * T, T, Math.hypot(sx - PX, sy - PY))); c.drawImage(sp, sx - r, sy - r * 0.8, r * 2, r * 1.6); } c.restore(); }
        { const mo = V && V.mote ? V.mote() : E.mote(); c.save(); c.globalCompositeOperation = 'lighter'; for (const p of motes) { const q = p.t / p.life, r = T * p.s * (1 + q), tw = 0.6 + 0.4 * Math.sin(p.t * 17 + p.s * 99); c.globalAlpha = Math.sin(q * Math.PI) * tw * out; c.drawImage(mo, H.sx(p.x) - r, H.sy(p.y) - p.z * T - r, r * 2, r * 2); } c.restore(); }
      } });
    // the cached sprites at this screen's size, and their building (spread over the trace)
    let lastT = -1;
    function prep(c, T, t) { if (t === lastT) return; lastT = t; const k = E.scr(c).k, want = Math.max(16, Math.min(150, Math.round(T * k / 8) * 8)); if (!S || S.px !== want) { S = spireSet(want, ev, NCR, V && V.pal); S.px = want; } if (!chipS) chipS = E.chips(Math.round(T * k * 0.35)); if (!bigChips) bigChips = E.chips(Math.round(T * k * 0.7)); if (!SH) SH = shardSet(want, V && V.pal);
      const t0 = performance.now(); for (let j = 0; j < Math.min(2, NCR); j++) { if (S.ready[j]) continue; if (t >= ER(j) - 0.02) S.build(j, null); else { S.build(j, 8 - (performance.now() - t0)); break; } }
      if (!SH.ready && t > LAST) SH.step(t >= XB(0) - 0.02 ? null : Math.max(1, 6 - (performance.now() - t0))); }
    // the spires: grow (a heavy drive upward with a little overshoot), hold with the climbing highlight, retract
    function spires(c, T, t, front, out) { if (!S) return; const PP = V && V.petAt ? V.petAt() : null, PX = PP ? PP[0] : H.sx(me.x), PY = PP ? PP[1] : H.sy(me.y) - T * 0.45, PDIM = V && V.petDim != null ? V.petDim : 0.55, list = [], mons = front ? H.living() : [];
      for (const cr of crowns) { const e = ER(cr.k); if (t < e || t >= XB(cr.k) || !S.ready[cr.k % 2]) continue; for (let i = 0; i < 6; i++) { const [x, y, az] = base(cr.k, i); if ((Math.sin(az) >= 0) !== front) continue; list.push({ cr, i, x, y, az, d: e + i * 0.018 }); } }
      list.sort((p, q) => p.y - q.y);
      for (const s of list) { const res = S.sp[(2 * s.i + s.cr.k) % 12], p = t - s.d, kz = HTK[s.cr.k] / HTK[NCR - 1]; if (p < 0) continue;
        const gu = cl(p / GROW), grow = gu < 1 ? 1 - Math.pow(1 - gu, 3) + Math.sin(gu * Math.PI) * 0.08 : 1, ch = sstep(HOLD, HOLD + CHG, t), sy2 = Math.max(0.001, grow * (1 + 0.03 * ch)), sx2 = 0.75 + 0.25 * Math.min(1, gu * 2) + 0.03 * ch;
        const trem = ch * ch * T * 0.035, bx = H.sx(s.x) + Math.sin(t * 71 + s.i * 2.1) * trem, by = H.sy(s.y) + Math.sin(t * 59 + s.i) * trem * 0.4, k = T / res.S * kz, w = res.W * k, h = res.H * k, x0 = bx - res.cx * k * sx2, y0 = by - res.cy * k * sy2, ww = w * sx2, hh = h * sy2;
        // a spire in front of the pet dims smoothly
        let A = out * sstep(0, 0.04, p); if (front) { const inX = Math.abs(PX - (x0 + ww / 2)) / (ww / 2 + T * 0.3), inY = PY < by && PY > y0 - T * 0.2 ? 1 : 0; A *= 1 - PDIM * inY * (1 - sstep(0.6, 1.0, inX));   /* (V.petAt / V.petDim: a variant's pet seen elsewhere, e.g. in a cockpit) */
          // and over a monster standing behind it (the gaps keep the enemies readable)
          let mk = 0; for (const m of mons) { const mx = H.sx(m.x), my = H.sy(m.y) - T * 0.4; if (my < by && my > y0 && Math.abs(mx - (x0 + ww / 2)) < ww * 0.35 + T * 0.25) mk = Math.max(mk, 1 - sstep(0.2, 0.45, Math.abs(mx - (x0 + ww / 2)) / ww)); } A *= 1 - 0.4 * mk; }
        c.save(); c.globalAlpha = A; c.drawImage(res.body, x0, y0, ww, hh); c.restore();
        const flash = Math.exp(-p * 5), base2 = 0.32 + 0.1 * Math.sin(t * 3 + s.i), dim = 1, gl = (base2 + flash * 1.1 + 0.25 * ch) * A;
        E.addLayer(c, res.glow, x0, y0, ww, hh, gl);
        // the golden highlight climbing the spire (the glow layer drawn in soft horizontal slices round a moving band)
        const hc = (t - (LAST + 0.35 + s.cr.k * 0.12 + s.i * 0.03)) / 0.8; if (hc > -0.1 && hc < 1.2) { const NS = 14, bandY = 1 - hc; c.save(); c.globalCompositeOperation = 'lighter';
          for (let j = 0; j < NS; j++) { const v0 = j / NS, v1 = (j + 1) / NS, a = Math.exp(-Math.pow(((v0 + v1) / 2 - bandY) / 0.12, 2)) * 1.3 * A * dim; if (a < 0.02) continue; c.globalAlpha = Math.min(1, a); c.drawImage(res.glow, 0, v0 * res.H, res.W, (v1 - v0) * res.H, x0, y0 + v0 * hh, ww, (v1 - v0) * hh); }
          c.restore(); }
        // the charge: golden light floods up through the spire from its root, its cracks open white-hot, it trembles
        if (ch > 0.01) { const NS = 14, lv = ch * 1.15; c.save(); c.globalCompositeOperation = 'lighter';
          for (let j = 0; j < NS; j++) { const v0 = j / NS, v1 = (j + 1) / NS, u = 1 - (v0 + v1) / 2, a = (1 - sstep(lv - 0.18, lv, u)) * (0.3 + 0.55 * ch) * A; if (a < 0.02) continue; c.globalAlpha = Math.min(1, a); c.drawImage(res.glow, 0, v0 * res.H, res.W, (v1 - v0) * res.H, x0, y0 + v0 * hh, ww, (v1 - v0) * hh); }
          const kk = s.cr.k * 6 + s.i, ln = sstep(0.15, 0.85, ch), tip = along(s.cr.k, s.i, 1), root = along(s.cr.k, s.i, 0), ax = H.sx(tip[0]) - H.sx(root[0]), ay = H.sy(tip[1]) - tip[2] * T - H.sy(root[1]), al = Math.hypot(ax, ay) || 1, nx = -ay / al, ny = ax / al, wd = RBK[s.cr.k] * T * 0.8 * kz;
          c.lineCap = 'round'; c.lineJoin = 'round';
          for (const [lw, col, al2] of [[T * 0.12, CRK[0], 0.35], [T * 0.045, CRK[1], 0.95]]) { c.strokeStyle = col; c.lineWidth = lw; c.globalAlpha = Math.min(1, al2 * ch * A);
            for (const pts of cracksOf[kk]) { const n = Math.max(2, Math.round(pts.length * ln)); c.beginPath(); for (let q = 0; q < n; q++) { const v = pts[q][0] * sy2, px = bx + ax * v + nx * pts[q][1] * wd, py = by + ay * v + ny * pts[q][1] * wd; q ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); } }
          c.restore(); E.glowAt(c, bx + ax * 0.45, by + ay * 0.45, T * (0.5 + 0.25 * s.cr.k) * (0.6 + ch), VC.HONEY, ch * ch * 0.45 * A); }
        if (flash > 0.05) E.glowAt(c, bx, by - hh * 0.3, T * (0.6 + 0.2 * s.cr.k), VC.HONEY, flash * 0.5 * A); } }
    return F;
  };
  /* (for the variant's warm-up: the spires and shards baked ahead, a slice at a time; true when ready) */
  U.coronation.prewarm = (Spx, ev, ncr, pal, ms) => { const S = spireSet(Spx, ev, ncr, pal), t0 = performance.now(); for (let j = 0; j < Math.min(2, ncr); j++) if (!S.build(j, ms == null ? null : Math.max(0.5, ms - (performance.now() - t0)))) return false; return shardSet(Spx, pal).step(ms == null ? null : Math.max(0.5, ms - (performance.now() - t0))); };
})();
