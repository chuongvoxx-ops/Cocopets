/* ---------- (v495 JM) Jörmungandr, The World Serpent: the Aquarius Anima (Zodiac Anima No. 11) as a real 3D model on GLM ----------
   An ancient celestial biomechanical sea serpent after the user's concept sheet (kept out of the repo): a slender pearl-white and platinum
   serpent in a tall S-coil, eight colossal mechanical wings in four pairs fanning from a compact gold laurel round its upper body, the Heart
   of the Endless Ocean (a reactor holding a contained ocean) at the laurel's centre, sapphire lanterns hanging on chains.
   - the spine: 38 / 41 / 45 articulated vertebrae (neck, chest, lower body) laid along one curve each frame: the neck from the head's aim,
     the chest fixed in the laurel, the lower body the blend of its own S-coil (undulating, coiling), the anchor's travelled trail (the head
     leads, the body follows) and the moves' path (S.path). Each vertebra: a dark cobalt core, a gold link collar, a shingled pearl dorsal
     scale (L4+ a second plate), engraved flank scales, ribbed titanium belly scutes, sapphire water conduits whose flow runs from the
     reactor to the head and the tail, a dorsal blade, (L4+) gold struts; a toothed gear at every joint turning with the flow.
   - the head: an elongated mechanical sea-dragon skull (an angular snout, layered facial armour, brow plates over narrow sapphire eyes,
     cobalt cheek machinery, gold engravings and conduits, individually cut fangs), an articulated jaw on a hinge with cheek pistons and
     sliding cheek plates, a throat turbine, swept horns, articulated crest blades.
   - the Eightfold Laurel: two gold arches (a rune band, a platinum inner rail and struts, a water channel), laurel leaves of gold and
     platinum with sapphire nodes, the clasp with the Aquarius waves, crystal finials, eight hydraulic mounts and the eight conduits from
     the reactor to the wing turbines; gears turning at its joints; it tilts and turns a little on its own.
   - the eight wings (pairs: Celestial up, Horizon wide, Abyssal down, Seraphic behind): a rotating hydraulic mount, a turbine (gold
     containment ring, turning blades, a sapphire core with water round it, vents, stabilisers), three armoured bones with joints and
     pistons, rows of thick pearl feather-blades (platinum backing, gold rim and spine) and long sapphire crystal outer feathers, each
     blade on its own spring; each pair its own beat.
   - the Heart of the Endless Ocean: a gold containment cage in two halves that swing open, polar caps, a runed gimbal ring, two counter-
     rotating inner turbines, a swirling liquid core inside a see-through water shell, curved water pathways, the sapphire nucleus (it
     rises and grows into the ultimate's sphere), orbiting crystal fragments, four pressure chambers, the chest plates round it.
   - lanterns: gold frames round sapphire crystals on chains (laurel, wings), swinging on springs.
   Forms (k 1 base, 2 level 4, 3 level 7): The Celestial Serpent, The Abyssal Sovereign, The Endless Ocean. Materials GLM 1660..1689
   (20k5uz JORM-MAT). Procedural geometry built once in idle-time slices; posed every frame from the pose state S that the moves own
   (/home/claude/work/jorm/api.md in the JM notes); the model keeps its springs on S._jm. Real-GPU WebGL only (window.__JM_GL = 1 /
   __NG_GL = 1 force it on a software rasteriser for the tests; __JM_GL = 0 turns it off): without it AnimaArt draws the 2D serpent
   (02f2 MODELS.aquarius). */
const JORM_GL = (() => {
  const { sin, cos, max, min, pow, hypot, ceil, floor, abs, round, exp, atan2, sqrt, sign } = Math, TAU = Math.PI * 2, PI = Math.PI, EL = 0.62, SE = sin(EL), CE = cos(EL);
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u, sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  const hash = n => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
  const se = (c, p) => sign(c) * pow(abs(c), 2 / p), num = (v, d) => (v == null || !isFinite(v) ? d : +v);
  const RH = RAZIEL_GL.H, { plate, strip, sweep, latheZ, gem, bring, f1, f2, fa, ik, visBox, hold, bz, axisR, frameZ, colsR, mm, mv, rx, ry, rz, scl3 } = RH;
  const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1], MY = [1, 0, 0, 0, -1, 0, 0, 0, 1], WS = 0.1;
  /* the materials (20k5uz JORM-MAT; a fraction .2 / .3 picks a variant, never .5 or more) */
  const MT = { PRL: 1660, GOLD: 1661, PLAT: 1662, COB: 1663, CH: 1664, EYE: 1665, SAP: 1666, BLD: 1667, LIQ: 1668, LIT: 1669, HORN: 1670, RUNE: 1671, MOU: 1672,
    pearl: 1660, pearlUnder: 1660.2, pearlEngraved: 1660.3, gold: 1661, goldEngraved: 1661.2, goldDark: 1661.3, platinum: 1662, titanium: 1662.2, recess: 1662.3, cobalt: 1663, machinery: 1663.2,
    conduit: 1664, eye: 1665, sapphire: 1666, nucleus: 1666.2, sapphireShell: 1666.3, blade: 1667, crystalBlade: 1667.2, slenderBlade: 1667.3, liquid: 1668, liquidShell: 1668.2, light: 1669, horn: 1670, fang: 1670.2, rune: 1671, runeStrip: 1671.2, throat: 1672 };
  const { PRL, GOLD, PLAT, COB, CH, EYE, SAP, BLD, LIQ, LIT, HORN, RUNE, MOU } = MT;

  /* ================= mesh helpers of its own ================= */
  /* a thick armour scale: a curved shell round the frame's z axis (radius r0 -> r1 from z0 to z1, angles p0..p1 about +x, narrowing to a
     point by pt toward z1), bevelled rims carrying edge 1 (the trim), its underside m2 */
  function shell(B, o) {
    const nu = o.nu || 6, nv = o.nv || 6, th = o.th || 0.08, pm = (o.p0 + o.p1) / 2, ph = (o.p1 - o.p0) / 2, pt = o.pt || 0, fl = o.flare || 0;
    const P = (u, v, d) => { const z = lerp(o.z0, o.z1, u), q = v * 2 - 1, a = pm + ph * q * (1 - pt * u * u), r = lerp(o.r0, o.r1, u) + fl * u * u + d + (o.crown || 0) * (1 - q * q); return [r * cos(a), r * sin(a), z]; };
    B.surf((u, v) => P(u, v, 0), nu, nv, () => o.m, { e: (u, v) => max(sstep(0.72, 0.98, abs(v * 2 - 1)), sstep(0.86, 1, u)), a: u => (o.cov === false ? 1 : 0.5 + 0.5 * sstep(0, 0.32, u)) });   // (v496 JM: aux = cover: the root under the plate before it is darker)
    B.surf((u, v) => P(u, v, -th), nu, nv, () => (o.m2 == null ? COB + 0.2 : o.m2), { flip: true, a: () => 0.45 });
    for (const v of [0, 1]) B.surf((u, s) => P(u, v, -th * s), nu, 1, () => o.m, { e: () => 1, flip: v === 1 });
    B.surf((v, s) => P(1, v, -th * s), nv, 1, () => o.m, { e: () => 1 });
  }
  /* a pearl plate along a cubic (plate() with this model's materials) */
  const fpl = (B, c, nrm, W, m, o) => { o = o || {}; plate(B, { c, nrm, w: o.w || (u => W * pow(sin(PI * (0.06 + 0.86 * u)), 0.45) * (1 - 0.5 * sstep(0.6, 1, u)) + 0.01), cup: o.cup == null ? -0.35 : o.cup, th: o.th || 0.08, nu: o.nu || 6, nv: 2, mat: m, under: o.under == null ? COB + 0.2 : o.under, rimMat: o.rim == null ? GOLD : o.rim, trim0: o.trim0 || 0.76, endTrim: o.endTrim == null ? 2 : o.endTrim }); };
  /* a bevelled rail (w across in the plane, d deep along the plane's normal nrm) swept along a polyline */
  function rail(B, pts, w, d, m, nrm, o) {
    o = o || {}; const n = pts.length, N0 = nrm || [1, 0, 0], b = min(w, d) * 0.3;
    const pr = [[-d, -w + b], [-d + b, -w], [d - b, -w], [d, -w + b], [d, w - b], [d - b, w], [-d + b, w], [-d, w - b], [-d, -w + b]];
    B.surf((u, v) => { const i = round(u * (n - 1)), p = pts[i], T = norm(sub(pts[min(n - 1, i + 1)], pts[max(0, i - 1)])), S = norm(cross(T, N0)), N = cross(S, T), q = pr[round(v * 8)], ww = o.w ? o.w(u) : 1;
      return add(p, add(mul(N, q[0] * ww), mul(S, q[1] * ww))); }, n - 1, 8, () => m, { e: (u, v) => (round(v * 8) % 2 ? 0.25 : 1), a: u => u });
  }
  /* a machined blade (along +z unit long, across y, thin in x): a platinum backing a little larger than the blade (a dark seam), the
     bevelled blade of material m, a gold spine and rim, two rivets. shape 0 broad, 1 long (pointed, curving back), 2 slender */
  const BWK = 1.45, BW = [u => BWK * 0.5 * pow(sin(PI * min(1, 0.02 + pow(u, 0.82) * 0.98)), 0.62) + 0.008, u => BWK * 0.4 * pow(sin(PI * min(1, 0.03 + pow(u, 0.7) * 0.97)), 0.85) * (1 - 0.2 * u) + 0.006, u => BWK * 0.28 * pow(sin(PI * min(1, 0.03 + pow(u, 0.75) * 0.97)), 0.8) + 0.005];   // (v498 JM: broader blades that overlap into a closed wing surface: no floor showing between the feathers)
  function mblade(B, m, shp, Q, LOQ) {   // (v496 JM: a real thickness, a bevelled edge wall all round, the underside its own pearl; curvature is posed per blade)
    const W = BW[shp], bw = u => 0.08 * sin(PI * u) + (shp === 1 ? 0.12 * u * u : 0), TH = u => (shp === 2 ? 0.12 : 0.15) * (1 - 0.45 * u), X = (q, u) => TH(u) * (0.22 + 0.78 * sqrt(max(0, 1 - q * q)));   // (v498 JM: thicker, a rounded crown across the blade: a volume that shades, not a flat card)
    const nu = Q(12), nq = Q(6), em = shp === 1 ? BLD + 0.2 : GOLD;
    B.surf((u, v) => { const q = v * 2 - 1; return [bw(u) + X(q, u), q * W(u), u]; }, nu, nq, () => m, { e: (u, v) => abs(v * 2 - 1), a: u => u });
    B.surf((u, v) => { const q = v * 2 - 1; return [bw(u) - X(q, u) * 0.55, q * W(u) * 1.02, u]; }, nu, nq, () => PRL + 0.2, { e: () => 0, a: u => u, flip: true });
    for (const sg of [1, -1]) B.surf((u, v) => { const x0 = bw(u) - X(sg, u) * 0.55, x1 = bw(u) + X(sg, u); return [lerp(x0, x1, v), sg * (W(u) * (1.02 - 0.03 * sin(PI * v))), u]; }, nu, 2, (u) => (shp === 1 && sg < 0 && u > 0.35 ? em : shp === 1 ? GOLD : em), { e: () => 1, a: u => u, flip: sg < 0 });
    sweep(B, [0, 1, 2, 3, 4, 5, 6].map(i => { const u = 0.03 + i / 6 * 0.82; return [bw(u) + TH(u) + 0.012, 0, u]; }), u => 0.03 * (1 - 0.6 * u), GOLD, LOQ ? 3 : 4, 0.6);
    // the long sapphire crystal inlay down the primaries (a shorter one on the slender blades)
    if (shp >= 1) { const u0 = shp === 1 ? 0.28 : 0.45, u1 = 0.97, ww = shp === 1 ? 0.66 : 0.5; B.surf((u, v) => { const uu = lerp(u0, u1, u), q = v * 2 - 1; return [bw(uu) + TH(uu) * 1.05, q * W(uu) * ww, uu]; }, Q(7), 2, () => BLD + 0.2, { e: (u, v) => abs(v * 2 - 1), a: u => lerp(u0, u1, u) }); }
    if (!LOQ) for (const s2 of [1, -1]) B.ell([bw(0.07) + TH(0.07) + 0.01, s2 * 0.12, 0.07], [0.03, 0.035, 0.035], GOLD, { seg: 6, rings: 3 });
  }

  /* ================= the anatomy (model units; x forward, y its left, z up; the floor at z 0) ================= */
  const HEIGHT = [0, 48, 49, 50], FACE0 = 1.62, YAWLIM = 0.75, ZL = 30, Q34 = 0.6, BODYK = 1.25, FLYG = 17.1;   // (v498 JM: BODYK: a fuller body, 1.25x the v496 girth, for a solid read at fight size)
  /* (v496 JM) the 20% size increase, applied here and only here: every pose and pass takes its unit from unitOf (the 2D cel model in 02f2
     multiplies its own unit by JORM_GL.SCALE once). Anchors, bounds and emitters follow the unit */
  const SCALE = 1.2, unitOf = (size, k) => size * SCALE / HEIGHT[k];
  const LC = [-0.8, 0, ZL + 0.5], LR = 5.6, LZ = 6.4;          // the laurel's centre and radii (its arches in the y-z plane)
  const RC = [1.75, 0, ZL - 0.3], RR = 2.1;                  // the reactor's centre and radius
  const NB0 = [-0.9, 0, ZL + 3.9], CB0 = [-1.05, 0, ZL - 4.1], HREST = [3.6, 0, ZL + 16.5];
  const NNK = [0, 8, 9, 10], NCH = 3, NLB = [0, 28, 31, 34], LBL = [0, 66, 67, 68], RKS = [1, 1.2, 1];   // vertebrae (neck, chest, lower body) and the lower body's length
  // the laurel's arch: side sg, angle a (-PI/2 the bottom .. PI/2 the top), radial offset o; relative to LC
  const arch = (sg, a, o) => { o = o || 0; return [-0.5 - 0.8 * cos(a), sg * (LR + o) * cos(a), (LZ + o) * sin(a)]; };
  const archN = (sg, a) => norm([0, sg * cos(a) * LZ, sin(a) * LR]);
  const A0 = -1.42, A1 = 1.22;
  /* the wing pairs: the mount's angle on the arch, its push back, the bones' lengths, the spread and fold shapes ([upper arm sweep,
     elevation, forearm sweep, elevation, hand sweep, elevation, fan]; sweep + backward), the feathers' trailing direction, the beat */
  const PAIR = [
    { n: 'Celestial', a: 0.92, bx: 0, L: [7.2, 9.6, 8.4], sp: [0.1, 0.98, 0.2, 0.66, 0.3, 0.34, 1.0], fd: [0.9, 0.45, 1.65, -0.55, 1.75, -1.1, 0.25], tr: [-0.25, 0.3, -1], hz: 0.3, amp: 1.0 },
    { n: 'Horizon', a: 0.3, bx: 0, L: [7.4, 11.0, 9.6], sp: [0.05, 0.3, 0.12, 0.08, 0.22, -0.1, 1.0], fd: [1.0, 0.05, 1.7, -0.6, 1.8, -1.15, 0.25], tr: [-0.25, 0.15, -1], hz: 0.36, amp: 0.3 /* v496 JM: broad, stabilising */ },
    { n: 'Abyssal', a: -0.62, bx: 0, L: [5.6, 7.6, 6.6], sp: [0.12, -0.36, 0.2, -0.66, 0.3, -0.92, 1.0], fd: [0.9, -0.55, 1.6, -0.95, 1.7, -1.25, 0.25], tr: [-0.15, -0.15, -1], hz: 0.8, amp: 0.3 /* v496 JM: small, quick, corrective */ },
    { n: 'Seraphic', a: 0.62, bx: -2.8, L: [5.2, 7.0, 6.4], sp: [0.45, 1.2, 0.55, 1.02, 0.65, 0.78, 0.9], fd: [1.35, 0.25, 1.95, -0.45, 2.05, -0.95, 0.25], tr: [-0.3, 1, -0.55], hz: 0.45, amp: 0.55 }];
  /* the feather rows per pair: [mesh, count by form, from, to (along the three bones 0..1), length(u), fan from, to, layer offset, width] */
  const ROWS = [
    [['fc', [0, 6, 8, 10], 0.55, 1.0, u => 11 + 7 * u, 0.35, 1.5, -0.3, 2.6], ['fl', [0, 9, 11, 13], 0.5, 1.0, u => 9 + 5.5 * u, 0.22, 1.45, 0, 3.6], ['fb', [0, 8, 10, 12], 0.14, 0.6, u => 6.4 + 2.2 * u, -0.15, 0.32, 0.18, 3.6], ['fb', [0, 6, 8, 10], 0.05, 0.78, u => 3.2 + 0.9 * sin(PI * u), 0.2, 1.0, 0.36, 2.6],
      ['fc', [0, 0, 6, 8], 0.22, 0.62, u => 6.5 + 3 * u, -0.05, 0.55, -0.45, 2.2], ['fl', [0, 0, 0, 10], 0.36, 0.96, u => 7.5 + 4.5 * u, 0.45, 1.6, -0.18, 3.0]],
    [['fc', [0, 5, 7, 9], 0.55, 1.0, u => 11.5 + 7 * u, 0.3, 1.45, -0.3, 2.6], ['fl', [0, 8, 10, 12], 0.48, 1.0, u => 10 + 5 * u, 0.18, 1.4, 0, 3.8], ['fb', [0, 8, 9, 11], 0.1, 0.56, u => 7 + 2.2 * u, -0.15, 0.3, 0.18, 3.8], ['fb', [0, 6, 7, 9], 0.04, 0.72, u => 3.4 + 0.9 * sin(PI * u), 0.2, 1.0, 0.36, 2.6],
      ['fc', [0, 0, 6, 8], 0.2, 0.6, u => 7 + 3 * u, -0.05, 0.5, -0.45, 2.2], ['fl', [0, 0, 0, 9], 0.34, 0.95, u => 8 + 4.5 * u, 0.4, 1.55, -0.18, 3.0]],
    [['fc', [0, 4, 5, 7], 0.4, 1.0, u => 8 + 4 * u, 0.3, 1.3, -0.3, 3.6], ['fl', [0, 6, 7, 9], 0.45, 1.0, u => 7 + 3 * u, 0.2, 1.3, 0, 3.4], ['fb', [0, 5, 6, 8], 0.08, 0.5, u => 5.2 + 1.6 * u, -0.1, 0.35, 0.18, 3.4],
      ['fc', [0, 0, 4, 5], 0.18, 0.5, u => 5.5 + 2.5 * u, -0.05, 0.5, -0.45, 3.0]],
    [['fc', [0, 3, 4, 5], 0.5, 1.0, u => 7.5 + 3.5 * u, 0.3, 1.35, -0.3, 2.2], ['fs', [0, 6, 7, 8], 0.4, 1.0, u => 6.4 + 3.4 * u, 0.2, 1.35, 0, 3.2], ['fs', [0, 4, 5, 6], 0.06, 0.45, u => 4.4 + 1.2 * u, -0.1, 0.35, 0.18, 3.0],
      ['fc', [0, 0, 0, 4], 0.3, 0.65, u => 5 + 2 * u, -0.05, 0.55, -0.45, 1.8]]];   // (L4+ an inner row of crystal feathers; L7 a second layer of primaries: the multi-layered wings)
  /* the rest coil below the chest (relative to the chest's foot CB0): the S as the concept's, the tail curling up at the end */
  // (pass 2: a bold S, a wide swing out, back across, a second swing the other way, then the tail curling round under it: two loops)
  const RK = [[0, 0, 0], [1.5, -3.5, -2.0], [3.0, -8.5, -4.2], [2.6, -11.0, -7.2], [0.5, -9.0, -10.0], [-1.5, -3.0, -11.4], [-1.2, 3.5, -12.4], [0.8, 9.0, -14.2], [2.6, 10.6, -17.2], [2.4, 7.0, -20.2], [1.2, 1.0, -21.6], [1.8, -4.5, -22.0], [3.4, -8.0, -20.6], [4.2, -9.0, -17.4]];
  const RKC = RK.map(p => [p[0], p[1] * 0.58, p[2] * 0.74]);
  // (v499 JM) the grounded rest: from under the chest down to the floor at its side, then a spiral lying on the floor round and under it
  // (receding behind, coming round in front of the chest toward the camera, the inner turn inside the outer), the tail at its heart; as RK, offsets from the chest's foot (the floor is set below)
  const RKG = [[0, 0, 0], [-0.8, 3.6, -6.0], [-3.0, 5.83, -10.0], [-8.56, 3.42, -10.0], [-10.06, -1.34, -10.0], [-7.05, -5.21, -10.0], [-1.95, -5.91, -10.0], [1.82, -3.41, -10.0], [2.1, 0.28, -10.0], [-0.75, 2.72, -10.0], [-4.47, 2.59, -10.0], [-6.6, 0.43, -10.0], [-6.14, -2.03, -10.0], [-3.93, -3.21, -10.0]];
  /* the lanterns: on the laurel (side, angle) and on the wings (wing pair, joint 1 the elbow 2 the wrist), by form */
  const LANT = [{ t: 'l', a: -1.05 }, { t: 'w', p: 1, j: 1 }, { t: 'w', p: 2, j: 1 }, { t: 'w', p: 0, j: 2 }, { t: 'w', p: 3, j: 1 }], NLAN = [0, 3, 4, 5];   // (pairs of lanterns: 6 / 8 / 10)

  let D = null, DL = null;
  function* gen(qq, OUT) {
    const q = qq * (lowFx() ? 0.75 : 1), LOQ = qq < 0.6, M = {}, Q = n => max(3, round(n * q));
    const mk = f => { const B = GLM.builder(q); f(B); return B.done(); };
    const K3 = f => [null, mk(B => f(B, 1)), mk(B => f(B, 2)), mk(B => f(B, 3))];
    /* ---- the vertebra (unit long along +z from the head toward the tail; +x its dorsal side; radius 1) and the joint's gear ---- */
    /* (v496 JM) the vertebra in three regions (0 upper: neck, chest and the first stretch; 1 middle; 2 tail), each a core (the dark
       internal vertebra, its gold collar, flank and belly plates, conduits, the region's actuators / inserts / ribs) and a dorsal plate
       posed on its own so it slides over the next (it parts on the outside of a bend, and with S.plates) */
    const RG = [{ cr: 0.56, fl: [1.0, 2.22], fl2: 1, gem: 1, act: 1, rib: 0, fin: 0, pl: 1.2, pl2: 1, bl: 0.13 }, { cr: 0.55, fl: [1.02, 2.2], fl2: 0, gem: 0, act: 0, rib: 0, fin: 0, pl: 1.12, pl2: 0, bl: 0.12 }, { cr: 0.6, fl: [1.2, 2.05], fl2: 0, gem: 0, act: 0, rib: 1, fin: 1, pl: 0.95, pl2: 0, bl: 0.09 }];
    const vcore = (B, k, g, ri) => {
      latheZ(B, [[-0.1, 0.36, COB], [-0.02, 0.5, COB, 1], [0.06, g.cr + 0.06, GOLD, 1], [0.16, g.cr, COB + 0.2], [0.5, g.cr - 0.07, COB + 0.2], [0.82, g.cr, COB + 0.2], [0.93, g.cr + 0.04, COB, 1], [1.04, 0.42, COB]], COB, Q(ri === 2 ? 10 : 12));
      B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0.05]); bring(B, g.cr + 0.1, 0.07, 0.06, 0.02, GOLD, LOQ ? 7 : Q(ri === 2 ? 14 : 18), null, null, PLAT); B.pop();
      for (const s of [1, -1]) {
        shell(B, { z0: 0.03, z1: 1.1, r0: 0.9, r1: 1.0, p0: s > 0 ? g.fl[0] : -g.fl[1], p1: s > 0 ? g.fl[1] : -g.fl[0], pt: 0.28, th: 0.08, m: PRL + 0.3, nu: Q(5), nv: Q(ri === 2 ? 3 : 5) });
        if (g.fl2 && !LOQ) shell(B, { z0: 0.1, z1: 0.92, r0: 1.0, r1: 1.07, p0: s > 0 ? 1.25 : -1.95, p1: s > 0 ? 1.95 : -1.25, pt: 0.4, th: 0.06, m: PRL, nu: Q(4), nv: Q(4), crown: 0.03 });
        const ca = s * (ri === 2 ? 2.1 : 2.37); B.surf((u, v) => { const a = ca + s * (v - 0.5) * (ri === 2 ? 0.18 : 0.26), r = 0.82 + 0.03 * sin(PI * v); return [r * cos(a), r * sin(a), u]; }, Q(4), 2, () => CH, { e: (u, v) => v, a: u => u });
        if (g.gem || k >= 3) { const a = s * 1.62; B.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [1.02 * cos(a), 1.02 * sin(a), 0.5]); if (LOQ) B.ell([0, 0, 0], [0.12, 0.12 + 0.02 * k, 0.16], SAP, { seg: 6, rings: 3 }); else gem(B, 0.11 + 0.02 * k, SAP, 0, 0.1); B.pop(); }
        if (g.act) { const a = s * 1.25, b0 = [0.62 * cos(a), 0.62 * sin(a), 0.12], b1 = [0.9 * cos(a), 0.9 * sin(a), 0.78]; B.tube(b0, lerp3(b0, b1, 0.55), 0.05, 0.05, PLAT + 0.2, { seg: 5, cap0: false, cap1: 'flat' }); B.tube(lerp3(b0, b1, 0.45), b1, 0.03, 0.03, GOLD, { seg: 4, cap0: false, cap1: false }); }
        if ((g.act && k >= 1) || (ri === 1 && k >= 2)) { const a = s * 0.96; B.tube([1.0 * cos(a), 1.0 * sin(a), 0.14], [1.0 * cos(a), 1.0 * sin(a), 0.94], 0.04, 0.04, GOLD, { seg: 4, cap0: false, cap1: false }); }
        if (g.fin && k >= 2) fpl(B, [[0.1, s * 0.92, 0.2], [0.05, s * 1.25, 0.45], [-0.02, s * 1.42, 0.75], [-0.06, s * 1.45, 1.0]], [0.2, s, 0], 0.22, PRL, { th: 0.05, nu: 3 });
      }
      if (g.rib) for (const z of [0.3, 0.68]) B.tor([0, 0, z], g.cr + 0.12, 0.035, GOLD + 0.3, { seg: Q(12), rseg: 3, ph0: PI * 0.62, ph1: PI * 1.38 });
      shell(B, { z0: 0.02, z1: 1.06, r0: 0.8, r1: 0.86, p0: 2.52, p1: TAU - 2.52, pt: 0.12, th: 0.06, m: PRL + 0.2, nu: Q(4), nv: Q(ri === 2 ? 3 : 5) });
      if (ri === 0) { const pts = []; for (let i = 0; i <= 4; i++) pts.push([-0.86, 0, 0.08 + i * 0.22]); strip(B, pts, () => [-1, 0, 0], 0.12, GOLD, 0.01); }
      if (ri < 2) B.box([0.66, 0, 0.5], [0.1, 0.05, 0.3], 0, COB + 0.2);   // (the spinous process under the plate: seen when the plates part)
    };
    const vplate = (B, k, g, ri) => {
      shell(B, { z0: -0.06, z1: 1.2, r0: 0.95, r1: 1.08, p0: -g.pl, p1: g.pl, pt: ri === 2 ? 0.5 : 0.4, th: 0.1, m: PRL, nu: Q(6), nv: Q(ri === 2 ? 5 : 7), flare: 0.07, crown: 0.05 });
      if (g.pl2 || k >= 2) shell(B, { z0: 0.14, z1: 0.98, r0: 1.1, r1: 1.18, p0: -0.52, p1: 0.52, pt: 0.55, th: 0.06, m: PRL + 0.3, nu: Q(4), nv: Q(5), crown: 0.04 });
      if (g.pl2 && k >= 2) shell(B, { z0: 0.3, z1: 0.86, r0: 1.2, r1: 1.24, p0: -0.24, p1: 0.24, pt: 0.6, th: 0.04, m: GOLD, nu: 3, nv: 3, cov: false });
      B.crystal([1.1, 0, 0.3], [1.3 + g.bl * 0.6 + 0.06 * k, 0, 0.92], g.bl, PRL, { n: 4, thin: 0.3, belly: 0.35, up: [0, 1, 0] });
      if (k >= 3 || ri === 0) B.crystal([1.14, 0, 0.42], [1.42, 0, 0.8], 0.06, SAP, { n: 4, thin: 0.5, up: [0, 1, 0] });
    };
    for (const [nm, ri] of [['U', 0], ['M', 1], ['T', 2]]) { M['vc' + nm] = K3((B, k) => vcore(B, k, RG[ri], ri)); M['vp' + nm] = K3((B, k) => vplate(B, k, RG[ri], ri)); }
    M.vgear = mk(B => { B.tor([0, 0, 0], 0.64, 0.05, GOLD + 0.3, { seg: LOQ ? 16 : 24, rseg: LOQ ? 3 : 4, teeth: LOQ ? 8 : 12, tooth: 0.06 }); B.tor([0, 0, 0], 0.5, 0.03, GOLD, { seg: Q(16), rseg: 4 }); });
    // the tail's end: a fan of two curved pearl blades round a long sapphire crystal, on a gold hub (along +z)
    M.ttip = K3((B, k) => {
      latheZ(B, [[-0.1, 0.5, GOLD], [0.0, 0.62, GOLD, 1], [0.35, 0.5, PLAT + 0.2], [0.6, 0.32, GOLD, 1], [0.8, 0.12, GOLD]], GOLD, Q(12));
      B.crystal([0, 0, 0.5], [0.1, 0, 4.2 + 0.4 * k], 0.38, SAP, { n: 6, thin: 0.35, belly: 0.3, base: 0.5, up: [1, 0, 0] });
      for (const s of [1, -1]) { fpl(B, [[0, s * 0.2, 0.3], [0.05, s * 1.0, 1.2], [0.1, s * 1.5, 2.4], [0.15, s * 1.3, 3.6 + 0.3 * k]], [1, 0, 0], 0.42, PRL, { th: 0.07, nu: Q(7) });
        if (k >= 2) fpl(B, [[0, s * 0.15, 0.2], [0, s * 1.4, 0.6], [0, s * 2.3, 1.2], [0, s * 2.6, 2.2]], [1, 0, 0], 0.3, PRL + 0.3, { th: 0.06, nu: Q(6) }); }
    }); yield;
    /* ---- the head (x forward along the snout, z up, y its left; the origin the neck's joint) ---- */
    const snout = (u, a) => { const x = 1.4 + 4.9 * u, w = lerp(1.0, 0.2, pow(u, 0.85)), ht = lerp(0.95, 0.2, pow(u, 0.9)) + 0.06 * sin(PI * u), hb = lerp(0.42, 0.16, u), zm = -0.08 - 0.12 * u - 0.22 * sstep(0.82, 1, u), ca = cos(a), sa = sin(a);
      return [x - 0.25 * sstep(0.85, 1, u) * max(0, -sa), w * se(ca, 1.6), zm + (sa > 0 ? ht * se(sa, 1.7) : hb * se(sa, 3.2))]; };
    const snW = u => lerp(1.0, 0.2, pow(u, 0.85)), mouthZ = u => -0.08 - 0.12 * u - 0.22 * sstep(0.82, 1, u) - lerp(0.42, 0.16, u);
    M.skull = K3((B, k) => {
      B.ell([0.75, 0, 0.4], [1.6, 1.0, 0.92], PRL + 0.2, { seg: Q(16), rings: Q(10) });
      B.surf((u, v) => snout(u, v * TAU), Q(16), Q(16), (u, v) => (sin(v * TAU) < -0.55 ? MOU : PRL), { e: (u, v) => { const a = v * TAU; return max(sstep(0.93, 1, sin(a)) * 0.9, sstep(0.9, 1, abs(cos(a))) * 0.6); }, a: u => u });
      // the nasal ridge plate, the occipital plates over the neck, the crest's gold keel
      fpl(B, [[2.0, 0, 1.0], [3.4, 0, 0.82], [4.8, 0, 0.55], [6.0, 0, 0.28]], [0, 0, 1], 0.34, PRL, { th: 0.07, nu: Q(8), cup: -0.5 });
      sweep(B, [[2.1, 0, 1.05], [1.3, 0, 1.25], [0.4, 0, 1.3], [-0.4, 0, 1.18], [-1.0, 0, 0.95]], () => 0.07, GOLD, 4, 0.6);
      for (const s of [1, -1]) {
        // the facial armour: a plate from the snout's tip back along its side, a brow plate over the eye; the eye; its socket
        fpl(B, [[5.9, s * 0.28, 0.1], [4.5, s * 0.66, 0.2], [3.3, s * 0.9, 0.22], [2.4, s * 0.99, 0.18]], [0, s, 0.5], 0.22, PRL, { th: 0.06, nu: Q(7) });   // (v496 JM: lowered: the eye shows between it and the brow plate)
        fpl(B, [[3.6, s * 0.66, 0.78], [2.8, s * 0.88, 1.0], [1.9, s * 0.95, 1.12], [0.9, s * 0.86, 1.18]], [0, s * 0.45, 1], 0.32, PRL, { th: 0.07, nu: Q(7) });
        B.push(norm([1, -s * 0.18, -0.16]), norm([s * 0.18, 1, 0]), [0, 0, 1], [3.0, s * 0.84, 0.6]); B.ell([0, 0, 0], [0.68, 0.1, 0.16], COB, { seg: Q(12), rings: Q(5) }); B.ell([0.05, s * 0.1, 0.01], [0.62, 0.08, 0.13], EYE, { seg: Q(12), rings: Q(5) }); B.pop();
        for (let j = 0; j < 3; j++) fpl(B, [[0.6 - j * 0.15, s * (0.55 + 0.15 * j), 1.05 - 0.25 * j], [-0.4 - j * 0.2, s * (0.75 + 0.15 * j), 0.95 - 0.28 * j], [-1.2 - j * 0.2, s * (0.85 + 0.12 * j), 0.7 - 0.3 * j], [-1.8 - j * 0.15, s * (0.85 + 0.1 * j), 0.35 - 0.3 * j]], [-0.3, s, 0.8 - 0.3 * j], 0.42 - 0.04 * j, j === 1 ? PRL + 0.3 : PRL, { th: 0.07, nu: Q(6) });
        // the cobalt cheek machinery and the hinge's gold disc
        B.ell([1.1, s * 0.86, -0.38], [0.8, 0.22, 0.38], COB + 0.2, { seg: Q(12), rings: Q(6) });
        B.push([1, 0, 0], [0, 0, s], [0, -s, 0], [0.55, s * 1.0, -0.5]); bring(B, 0.32, 0.08, 0.07, 0.02, GOLD, Q(16), null, null, COB); B.tor([0, 0, 0.06], 0.18, 0.03, GOLD + 0.3, { seg: 12, rseg: 4, teeth: 8, tooth: 0.04 }); B.pop();
        // gold engraving down the snout's side, a filigree curl behind the eye; the water conduit from the eye back
        { const pts = []; for (let i = 0; i <= 12; i++) { const u = 0.05 + i / 12 * 0.9, p = snout(u, s > 0 ? PI / 2 - 0.9 : -PI / 2 + 0.9); pts.push([p[0], p[1] * 1.03, p[2]]); } sweep(B, pts, u => 0.035 * (1 - 0.5 * u), GOLD, 4, 0.6); }
        { const sp = []; for (let j = 0; j <= 12; j++) { const a = j / 12 * 4.6, r = 0.3 * (1 - j / 15); sp.push([2.1 - r * sin(a), s * (0.96 + 0.02 * j), 0.55 + r * (1 - cos(a)) * 0.9]); } sweep(B, sp, () => 0.028, GOLD, 4, 0.6); }
        { const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([2.6 - 3.4 * u, s * (0.95 + 0.08 * sin(PI * u)), 0.32 + 0.25 * sin(PI * u) - 0.25 * u]); } strip(B, pts, () => norm([0, s, 0.3]), 0.13, CH, 0.03); }
        B.box([5.6, s * 0.24, 0.16], [0.18, 0.05, 0.05], 0.02, COB);
        // the upper fangs, individually cut (the front ones longest)
        for (let i = 0; i < 6; i++) { const u = 0.95 - i * 0.12, x = 1.4 + 4.9 * u, w = snW(u) * 0.78, z = mouthZ(u) + 0.02, L = 0.42 - 0.035 * i + (i === 1 ? 0.12 : 0); B.crystal([x, s * w, z], [x + 0.06, s * w * 0.88, z - L], 0.06 + 0.005 * (5 - i), HORN + 0.2, { n: 4, thin: 0.7, belly: 0.25, up: [1, 0, 0], seed: i }); }
        if (k >= 2) B.crystal([1.5, s * 0.95, 0.95], [0.6, s * 1.25, 1.55], 0.1, SAP, { n: 4, thin: 0.45, up: [0, s, 0] });
        // (v496 JM) a gold bezel round the eye socket and a swept brow blade over it; small teeth between the fangs; the palate's ridges
        { const ey = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU; ey.push([3.0 + 0.78 * cos(a), s * (0.9 + 0.03 * sin(a)), 0.6 + 0.24 * sin(a) - 0.03 * cos(a)]); } sweep(B, ey, () => 0.035, GOLD, LOQ ? 3 : 4, 0.8); }
        B.crystal([3.9, s * 0.84, 0.86], [1.8, s * 1.1, 1.36], 0.12, PRL, { n: 4, thin: 0.35, belly: 0.4, base: 0.12, cap: false, up: [0, 0, 1] });
        if (!LOQ) for (let i = 0; i < 7; i++) { const u = 0.89 - i * 0.12, x = 1.4 + 4.9 * u, w = snW(u) * 0.66, z = mouthZ(u) + 0.02; B.crystal([x, s * w, z], [x + 0.03, s * w * 0.95, z - 0.14], 0.035, HORN + 0.2, { n: 3, thin: 0.8, up: [1, 0, 0], seed: i + 3 }); }
      }
      for (let i = 0; i < (LOQ ? 2 : 4); i++) { const u = 0.25 + i * 0.17, pts = []; for (let j = 0; j <= 6; j++) { const a = lerp(-1.1, 1.1, j / 6); pts.push([1.4 + 4.9 * u, snW(u) * 0.6 * sin(a), mouthZ(u) + 0.08 + 0.1 * cos(a)]); } sweep(B, pts, () => 0.03, COB + 0.2, 3, 0.3); }
      // the mouth's back (the throat's dark well) and a sapphire gem in the brow
      B.ell([1.25, 0, -0.45], [0.55, 0.55, 0.35], MOU, { seg: Q(10), rings: Q(5) });
      B.push(norm([1, 0, 0.5]), [0, 1, 0], norm([-0.5, 0, 1]), [2.55, 0, 1.12]); gem(B, 0.2 + 0.03 * k, SAP, 0, 0.1); B.pop();
    });
    M.jaw = mk(B => {
      const jp = (u, a) => { const x = 0.55 + 5.0 * u, w = lerp(0.86, 0.16, pow(u, 0.85)), dz = lerp(0.6, 0.15, u), zt = -0.52 - 0.04 * u, ca = cos(a), sa = sin(a); return [x, w * se(ca, 1.8), sa > 0 ? zt + 0.05 * sa : zt + dz * se(sa, 2.2)]; };
      B.surf((u, v) => jp(u, v * TAU), Q(14), Q(12), (u, v) => (sin(v * TAU) > 0.3 ? MOU : PRL), { e: (u, v) => sstep(0.9, 1, abs(cos(v * TAU))) * 0.7, a: u => u });
      for (const s of [1, -1]) { fpl(B, [[4.9, s * 0.24, -0.62], [3.8, s * 0.52, -0.78], [2.6, s * 0.74, -0.85], [1.3, s * 0.86, -0.8]], [0, s, -0.4], 0.28, PRL + 0.3, { th: 0.06, nu: Q(6) });
        const pts = []; for (let i = 0; i <= 9; i++) { const u = 0.04 + i / 9 * 0.9, p = jp(u, s > 0 ? -0.6 : PI + 0.6); pts.push([p[0], p[1] * 1.03, p[2]]); } sweep(B, pts, u => 0.03 * (1 - 0.5 * u), GOLD, 4, 0.6);
        for (let i = 0; i < 5; i++) { const u = 0.92 - i * 0.15, p = jp(u, s > 0 ? 0.35 : PI - 0.35); B.crystal([p[0], p[1] * 0.92, p[2]], [p[0] - 0.04, p[1] * 0.86, p[2] + 0.3 - 0.03 * i], 0.055, HORN + 0.2, { n: 4, thin: 0.7, belly: 0.25, up: [1, 0, 0], seed: i + 7 }); } }
      B.crystal([5.0, 0, -0.62], [5.9, 0, -0.95], 0.12, PRL, { n: 4, thin: 0.4, up: [0, 1, 0] });
      B.surf((u, v) => { const a = v * PI, x = 1.0 + 3.4 * u, w = 0.32 * (1 - 0.6 * u * u); return [x, w * cos(a), -0.6 + 0.09 * sin(a) * (1 - u)]; }, Q(8), 4, () => MOU, { e: () => 0.2 });   // (v496 JM: the tongue)
    });
    M.fshift = mk(B => fpl(B, [[2.1, 0, 0.0], [1.3, 0.08, -0.02], [0.4, 0.1, -0.08], [-0.5, 0.06, -0.2]], [0.1, 1, 0.6], 0.24, PRL + 0.3, { th: 0.06, nu: Q(6), under: PRL + 0.2 }));   // (v496 JM: a facial plate that slides back with the jaw / S.facePlates)
    M.cheek = mk(B => fpl(B, [[1.3, 0, 0.0], [0.6, 0.12, -0.02], [-0.1, 0.16, -0.1], [-0.7, 0.13, -0.22]], [0.1, 1, 0.15], 0.33, PRL + 0.3, { th: 0.07, nu: Q(6), under: PRL + 0.2 }));   // (v496 JM: smaller: the cheek's gear and pistons show)
    // a horn (along +z, curling toward +x): pearl into gold at the tip, ringed; a crest blade (along +z, broad across y)
    M.horn = mk(B => { const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push([0.42 * u * u, 0.0, u * (1 - 0.12 * u)]); } sweep(B, pts, u => 0.13 * pow(1 - u, 0.8) + 0.005, HORN, Q(9), 0.1);
      for (const u of [0.05, 0.14, 0.24]) B.tor([0.42 * u * u, 0, u * (1 - 0.12 * u)], 0.13 * pow(1 - u, 0.8) + 0.014, 0.016, GOLD, { seg: Q(10), rseg: 3 }); });
    M.crb = mk(B => { plate(B, { c: [[0, 0, 0], [0, 0.05, 0.35], [0, 0.04, 0.7], [0, -0.06, 1]], nrm: [1, 0, 0], w: u => 0.22 * pow(sin(PI * min(1, 0.06 + u)), 0.6) * (1 - 0.65 * u) + 0.008, cup: -0.1, th: 0.04, nu: Q(8), nv: 2, mat: BLD, under: BLD, rimMat: GOLD, trim0: 0.7 });
      B.surf((u, v) => { const q = v * 2 - 1, z = lerp(0.12, 0.9, u), w = (0.22 * pow(sin(PI * min(1, 0.06 + z)), 0.6) * (1 - 0.65 * z) + 0.008) * 0.3; return [0.025, -0.05 + q * w * 0.4 - 0.12 * w, z]; }, Q(6), 2, () => CH, { e: (u, v) => v, a: u => u }); });
    // the throat turbine (radius 1 about +z)
    M.thr = mk(B => { latheZ(B, [[-0.2, 0.18, GOLD], [0, 0.3, GOLD, 1], [0.15, 0.22, GOLD]], GOLD, Q(10)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.surf((u, v) => { const r = lerp(0.25, 0.95, u), aa = a + v * 0.42 + u * 0.3; return [r * cos(aa), r * sin(aa), (v - 0.5) * 0.18]; }, 3, 2, () => PLAT, { e: (u, v) => (u > 0.9 ? 1 : 0) }); }
      B.tor([0, 0, 0], 1.0, 0.06, GOLD, { seg: Q(18), rseg: 4 }); });
    yield;
    /* ---- the Eightfold Laurel (body frame relative to LC) ---- */
    M.laurel = K3((B, k) => {
      const nA = Q(24);
      for (const sg of [1, -1]) {
        const P = [], P2 = [], P3 = []; for (let i = 0; i <= nA; i++) { const a = lerp(A0, A1, i / nA); P.push(arch(sg, a)); P2.push(arch(sg, a, -0.78)); P3.push(arch(sg, a, 0.62)); }
        rail(B, P, 0.3, 0.36, GOLD, [1, 0, 0]); rail(B, P2, 0.12, 0.18, PRL, [1, 0, 0]);
        strip(B, P.map(p => add(p, [0.37, 0, 0])), () => [1, 0, 0], 0.2, RUNE + 0.2, 0.0);
        strip(B, P2.map(p => add(p, [0.19, 0, 0])), () => [1, 0, 0], 0.13, CH, 0.0);
        if (k >= 3) rail(B, P3.slice(2, -2), 0.07, 0.1, GOLD + 0.3, [1, 0, 0]);
        for (let i = 1; i < nA; i += 2) { const a = P[i], b = P2[i], m = lerp3(a, b, 0.5), d = sub(a, b); B.push(norm(d), [1, 0, 0], norm(cross(norm(d), [1, 0, 0])), m); B.box([0, 0, 0], [len(d) * 0.5, 0.07, 0.06], 0.02, GOLD); B.pop(); }
        // the leaves: up and out along the arch, gold and platinum by turns, sapphire nodes at their roots
        const nL = [0, 7, 9, 11][k];
        for (let i = 0; i < nL; i++) { const a = lerp(A0 + 0.35, A1 - 0.1, (i + 0.5) / nL), p = arch(sg, a, 0.25), o = archN(sg, a), tg = norm(sub(arch(sg, a + 0.05), arch(sg, a))), L = 1.5 + 0.35 * sin(PI * (i + 0.5) / nL) + 0.1 * k;
          for (const side of [1, -1]) { const dir = norm(add(mul(tg, 0.85), mul(o, side * 0.55))), b0 = side > 0 ? p : arch(sg, a, -0.95), tip = add(b0, mul(dir, side > 0 ? L : L * 0.6));
            fpl(B, [b0, lerp3(b0, tip, 0.35), add(lerp3(b0, tip, 0.7), mul(o, side * 0.1)), tip], [1, 0, 0], side > 0 ? 0.3 : 0.2, (i + (side > 0 ? 0 : 1)) % 2 ? PLAT : GOLD, { th: 0.06, nu: Q(5), rim: GOLD, under: GOLD + 0.3 }); }
          if (i % 2 === 0) { B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], add(p, [0.25, 0, 0])); gem(B, 0.2 + 0.02 * k, SAP, 0, 0.15); B.pop(); } }
        if (k >= 2) for (let i = 0; i < 5; i++) { const a = lerp(A0 + 0.5, A1 - 0.3, (i + 0.5) / 5), p = arch(sg, a, 0.38), o = archN(sg, a), tg = norm(sub(arch(sg, a + 0.05), arch(sg, a))), sp = []; for (let j = 0; j <= 10; j++) { const t = j / 10 * 4.4, r = 0.38 * (1 - j / 13); sp.push(add(p, add(mul(o, r * (1 - cos(t))), mul(tg, r * sin(t))))); } sweep(B, sp, u => 0.05 * (1 - 0.5 * u), GOLD, 4, 0.6); }
        // the finial at the top end, the small gear housings at the ends
        { const p = arch(sg, A1), tg = norm(sub(arch(sg, A1), arch(sg, A1 - 0.08))); B.crystal(p, add(p, mul(norm(add(tg, [0, -sg * 0.3, 0.4])), 1.3 + 0.3 * k)), 0.2, SAP, { n: 5, thin: 0.6, up: [1, 0, 0] }); }
        // the eight mounts' fixed bases (a platinum socket in a gold collar, outward from the arch)
        for (let p = 0; p < 4; p++) { const P0 = PAIR[p], mp = add(arch(sg, P0.a, 0.35), [P0.bx, 0, 0]), o = P0.bx ? norm([-0.6, sg * 0.5, 0.4]) : archN(sg, P0.a);
          B.tube(sub(mp, mul(o, 0.5)), add(mp, mul(o, 0.55)), 0.58, 0.52, PLAT + 0.2, { seg: Q(12), cap0: 'flat', cap1: 'flat' }); B.push(...(() => { const R = frameZ(o, [1, 0, 0]); return [[R[0], R[3], R[6]], [R[1], R[4], R[7]], [R[2], R[5], R[8]]]; })(), add(mp, mul(o, 0.1))); bring(B, 0.62, 0.1, 0.12, 0.03, GOLD, Q(20), null, null, PLAT); B.pop();
          if (P0.bx) { const root = arch(sg, P0.a, -0.3); rail(B, [root, lerp3(root, mp, 0.5), mp], 0.16, 0.18, GOLD, [0, 0, 1]); }
          // the conduit from the reactor to this mount
          const r0 = sub(RC, LC), o0 = norm(sub(mp, r0)), a0 = add(r0, add(mul(o0, RR * 0.75), [-0.9, 0, 0])), c1 = add(a0, add(mul(o0, 1.6), [-1.4, 0, 0])), c2 = sub(mp, add(mul(o, 1.4), [0.8, 0, 0])), pts = []; for (let i = 0; i <= 12; i++) pts.push(bz([a0, c1, c2, mp], i / 12));
          sweep(B, pts, () => 0.075, CH, Q(6), 0.2); for (const u of [0.3, 0.6]) { const pc = bz([a0, c1, c2, mp], u), pd = norm(sub(bz([a0, c1, c2, mp], u + 0.02), pc)), R = frameZ(pd, [1, 0, 0]); B.push([R[0], R[3], R[6]], [R[1], R[4], R[7]], [R[2], R[5], R[8]], pc); B.tor([0, 0, 0], 0.15, 0.04, GOLD, { seg: 10, rseg: 3 }); B.pop(); } }
      }
      // the clasp at the bottom: a gold medallion with the Aquarius waves and a sapphire
      B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [0.2, 0, -LZ - 0.35]); bring(B, 0.95, 0.16, 0.2, 0.05, GOLD, Q(28), null, null, PLAT); latheZ(B, [[0, 0.0, PLAT], [0, 0.82, PLAT + 0.2]], PLAT, Q(20)); B.pop();
      for (const zz of [0.22, -0.18]) { const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([0.3, lerp(-0.58, 0.58, u), -LZ - 0.35 + zz + 0.14 * ((i % 2) ? 1 : -1)]); } sweep(B, pts, () => 0.06, GOLD, 4, 0.6); }
      B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0.4, 0, -LZ - 0.35]); gem(B, 0.22, SAP, 0, 0.1); B.pop();
    });
    M.lgear = mk(B => { B.tor([0, 0, 0], 0.5, 0.06, GOLD, { seg: 24, rseg: 4, teeth: 12, tooth: 0.08 }); latheZ(B, [[-0.08, 0.0, PLAT], [-0.08, 0.38, PLAT, 1], [0.08, 0.38, PLAT, 1], [0.08, 0.0, PLAT]], PLAT, Q(14)); B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0.1]); gem(B, 0.14, SAP, 0, 0.1); B.pop(); });
    yield;
    /* ---- the Heart of the Endless Ocean (radius 1 about its centre; +x forward) ---- */
    // a half of the containment cage (the +y half): three meridian ribs, a half equator, bolts and studs; it swings open about z at the back
    M.rcage = K3((B, k) => {
      const nr = k >= 3 ? 4 : 3;
      for (let j = 0; j < nr; j++) { const ph = (j + 0.5) / nr * PI, d = [cos(ph), sin(ph), 0], P = []; for (let i = 0; i <= Q(16); i++) { const a = lerp(-PI / 2 + 0.22, PI / 2 - 0.22, i / Q(16)); P.push([cos(a) * d[0] * 1.04, cos(a) * d[1] * 1.04, sin(a) * 1.04]); } rail(B, P, 0.06, 0.07, GOLD, [-d[1], d[0], 0]);
        for (const u of [0.25, 0.5, 0.75]) { const p = P[round(u * (P.length - 1))]; B.ell(mul(p, 1.04), [0.06, 0.06, 0.06], k >= 2 ? SAP : GOLD + 0.3, { seg: 6, rings: 3 }); } }
      const E = []; for (let i = 0; i <= Q(16); i++) { const a = lerp(0, PI, i / Q(16)); E.push([cos(a) * 1.08, sin(a) * 1.08, 0]); } rail(B, E, 0.07, 0.09, PLAT + 0.2, [0, 0, 1]);
      if (k >= 2) for (const zz of [0.55, -0.55]) { const E2 = []; const rr = sqrt(1 - zz * zz) * 1.06; for (let i = 0; i <= Q(14); i++) { const a = lerp(0.1, PI - 0.1, i / Q(14)); E2.push([cos(a) * rr, sin(a) * rr, zz]); } rail(B, E2, 0.035, 0.05, GOLD + 0.3, [0, 0, 1]); }
    });
    M.rcap = mk(B => { latheZ(B, [[0.72, 0.0, GOLD], [0.72, 0.4, GOLD, 1], [0.8, 0.46, GOLD, 1], [0.9, 0.35, PLAT + 0.2], [1.02, 0.18, GOLD, 1], [1.12, 0.06, GOLD]], GOLD, Q(18)); B.crystal([0, 0, 1.1], [0, 0, 1.55], 0.1, SAP, { n: 5, thin: 1, up: [1, 0, 0] }); });
    M.rring = mk(B => { bring(B, 1, 0.05, 0.05, 0.015, RUNE, Q(40), null, null, GOLD); B.tor([0, 0, 0], 1.08, 0.022, GOLD, { seg: 40, rseg: 4, teeth: 20, tooth: 0.03 }); });
    M.rturb = mk(B => { latheZ(B, [[-0.08, 0.16, GOLD], [0, 0.22, GOLD, 1], [0.08, 0.16, GOLD]], GOLD, Q(10)); B.tor([0, 0, 0], 0.8, 0.035, PLAT, { seg: Q(24), rseg: 4 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; B.surf((u, v) => { const r = lerp(0.2, 0.8, u), aa = a + (v - 0.5) * 0.3 + u * 0.45; return [r * cos(aa), r * sin(aa), (v - 0.5) * 0.14 * (1 - 0.5 * u)]; }, 3, 2, () => (i % 2 ? PLAT + 0.2 : COB), { e: (u, v) => (u > 0.9 || v < 0.05 || v > 0.95 ? 1 : 0) }); } });
    M.rcore = mk(B => B.ell([0, 0, 0], [0.74, 0.74, 0.74], LIQ, { seg: Q(22), rings: Q(14) }));
    M.rshell = mk(B => B.ell([0, 0, 0], [0.96, 0.96, 0.96], LIQ + 0.2, { seg: Q(22), rings: Q(14) }));
    M.rpath = mk(B => { for (let j = 0; j < 3; j++) { const pts = []; for (let i = 0; i <= 28; i++) { const u = i / 28, a = u * TAU * 1.25 + j * TAU / 3, z = sin(u * TAU + j) * 0.55, r = sqrt(max(0.05, 0.88 * 0.88 - z * z)); pts.push([r * cos(a), r * sin(a), z]); } sweep(B, pts, () => 0.05, CH, Q(5), 0.3); } });
    M.rnuc = mk(B => B.ell([0, 0, 0], [1, 1, 1], SAP + 0.2, { seg: Q(26), rings: Q(14) }));   // (v496 JM: the nucleus a smooth droplet of light, never faceted)
    M.rfrag = mk(B => B.crystal([0, 0, -0.5], [0, 0, 0.5], 0.28, SAP, { n: 5, thin: 0.7, belly: 0.5, base: 0.2, up: [1, 0, 0] }));
    M.rpress = mk(B => { B.tube([0, 0, -0.5], [0, 0, 0.5], 0.26, 0.26, PLAT + 0.2, { seg: Q(10), cap0: 'flat', cap1: 'flat' }); B.tube([0, 0, -0.22], [0, 0, 0.22], 0.275, 0.275, CH, { seg: Q(10), cap0: false, cap1: false });
      for (const z of [-0.5, 0.5]) { B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, z]); latheZ(B, [[-0.08, 0.3, GOLD], [0, 0.32, GOLD, 1], [0.08 * sign(z), 0.2, GOLD]], GOLD, Q(10)); B.pop(); } });
    M.rplate = mk(B => shell(B, { z0: -0.6, z1: 0.6, r0: 1.0, r1: 1.0, p0: -0.32, p1: 0.32, pt: 0.2, th: 0.12, m: PRL, nu: Q(5), nv: Q(5), crown: 0.06 }));
    yield;
    /* ---- the wings: the hydraulic mount (along +z), the turbine's housing, rotor and core (radius 1 about +z), an armoured bone (unit
       along +z, +y its top), a joint, a piston; the blades (along +z, across y, thin in x) ---- */
    M.mount = mk(B => { B.tube([0, 0, -0.2], [0, 0, 0.7], 0.48, 0.42, PLAT + 0.3, { seg: Q(12), cap0: 'flat', cap1: 'flat' }); B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0.15]); bring(B, 0.55, 0.08, 0.1, 0.03, GOLD, Q(18), null, null, PLAT); B.pop();
      for (const s of [1, -1]) { B.tube([s * 0.5, 0, -0.3], [s * 0.5, 0, 0.3], 0.11, 0.11, PLAT + 0.2, { seg: 6 }); B.tube([s * 0.5, 0, 0.25], [s * 0.42, 0, 0.95], 0.055, 0.055, GOLD, { seg: 5 }); } });
    M.thouse = K3((B, k) => {
      bring(B, 1, 0.13, 0.17, 0.04, GOLD, Q(32), null, null, PLAT); B.tor([0, 0, -0.06], 1.17, 0.035, GOLD + 0.3, { seg: LOQ ? 24 : 48, rseg: LOQ ? 3 : 4, teeth: LOQ ? 12 : 24, tooth: 0.05 });
      latheZ(B, [[-0.22, 0.0, PLAT + 0.2], [-0.22, 0.88, PLAT + 0.2], [-0.12, 0.94, PLAT, 1]], PLAT, Q(24));
      if (!LOQ) { for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; B.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [cos(a) * 0.6, sin(a) * 0.6, -0.19]); B.box([0, 0, 0], [0.16, 0.035, 0.03], 0.01, COB); B.pop(); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.ell([cos(a) * 1.0, sin(a) * 1.0, 0.19], [0.04, 0.04, 0.03], GOLD + 0.3, { seg: 6, rings: 3 }); } }
      for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; B.crystal([cos(a) * 1.1, sin(a) * 1.1, 0], [cos(a) * (1.62 + 0.08 * k), sin(a) * (1.62 + 0.08 * k), -0.1], 0.12, PLAT + 0.2, { n: 4, thin: 0.35, up: [0, 0, 1] }); }
      for (let i = 0; i < 3; i++) { const a = PI * 0.15 + i * 0.35; B.tube([cos(a) * 1.08, sin(a) * 1.08, -0.05], [cos(a) * 1.32, sin(a) * 1.32, -0.05], 0.07, 0.06, GOLD, { seg: 6, cap1: 'flat' }); B.ell([cos(a) * 1.33, sin(a) * 1.33, -0.05], [0.05, 0.05, 0.05], COB, { seg: 6, rings: 3 }); }
      if (k >= 3) bring(B, 0.86, 0.04, 0.05, 0.01, RUNE, Q(32));
    });
    M.trotor = mk(B => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; for (const z0 of [0.025, -0.025]) B.surf((u, v) => { const r = lerp(0.3, 0.86, u), aa = a + (v - 0.5) * 0.42 + u * 0.32; return [r * cos(aa), r * sin(aa), z0 + (v - 0.5) * 0.16]; }, 3, 2, () => PLAT, { e: (u, v) => (u > 0.9 || v < 0.05 || v > 0.95 ? 1 : 0), flip: z0 < 0 }); }
      latheZ(B, [[-0.1, 0.24, GOLD], [0.0, 0.34, GOLD, 1], [0.1, 0.24, GOLD]], GOLD, Q(14)); });
    M.tcore = mk(B => { gem(B, 0.36, SAP + 0.2, 1, 0.12); B.tor([0, 0, 0], 0.5, 0.07, LIQ, { seg: Q(18), rseg: 6 }); B.ell([0, 0, -0.12], [0.86, 0.86, 0.06], LIQ, { seg: Q(24), rings: Q(6) }); });   // (pass 2: a disc of water behind the blades: the turbine reads as a sapphire disc)
    M.wbone = K3((B, k) => {
      latheZ(B, [[0, 0.36, GOLD], [0.06, 0.44, GOLD, 1], [0.14, 0.36, COB + 0.2], [0.5, 0.33, COB + 0.2], [0.53, 0.38, GOLD, 1], [0.56, 0.33, COB + 0.2], [0.85, 0.29, COB + 0.2], [0.92, 0.36, GOLD, 1], [1.0, 0.28, GOLD]], COB + 0.2, Q(12));   // (v498 JM: the spar's core dark cobalt machinery under its pearl plate: contrast, depth)
      fpl(B, [[0, 0.3, 0.04], [0.05, 0.46, 0.35], [0.03, 0.43, 0.65], [0, 0.3, 0.96]], [0, 1, 0], 0.4, PRL, { nu: Q(6), th: 0.07, cup: -0.8 });
      if (k >= 2) fpl(B, [[0.05, 0.42, 0.2], [0.08, 0.55, 0.42], [0.06, 0.52, 0.62], [0.04, 0.42, 0.8]], [0, 1, 0], 0.26, PRL + 0.3, { nu: Q(5), th: 0.05, cup: -0.8 });
      if (!LOQ) for (let i = 0; i < 6; i++) for (const s2 of [1, -1]) B.ell([s2 * 0.28, 0.14, 0.2 + i * 0.12], [0.03, 0.03, 0.03], GOLD, { seg: 6, rings: 3 });
      const pts = []; for (let i = 0; i <= 6; i++) pts.push([0.31, 0, 0.1 + i * 0.13]); strip(B, pts, () => [1, 0, 0], 0.2, CH, 0.03); strip(B, pts.map(p => [0.0, 0.36, p[2]]), () => [0, 1, 0], 0.12, CH, 0.12);
      if (k >= 3) for (let i = 0; i < 2; i++) B.crystal([0, 0.4, 0.3 + i * 0.35], [0, 0.85, 0.1 + i * 0.35], 0.06, SAP, { n: 4, thin: 0.4, up: [1, 0, 0] });
    });
    M.mring = mk(B => { B.tor([0, 0, 0], 0.62, 0.05, GOLD + 0.3, { seg: LOQ ? 16 : 24, rseg: 3, teeth: LOQ ? 8 : 12, tooth: 0.07 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; B.box([cos(a) * 0.62, sin(a) * 0.62, 0], [0.07, 0.07, 0.07], 0, SAP); } });
    M.bead = mk(B => B.ell([0, 0, 0.5], [0.24, 0.24, 0.62], LIT, { seg: 8, rings: 5 }));   // (v496 JM: a pulse of charge running along a conduit)
    M.wjoint = mk(B => { B.ell([0, 0, 0], [0.5, 0.5, 0.5], GOLD, { seg: Q(12), rings: Q(6) }); B.push([1, 0, 0], [0, 0, 1], [0, -1, 0]); bring(B, 0.56, 0.08, 0.18, 0.03, GOLD + 0.3, Q(22), null, null, PLAT); B.pop(); B.ell([0.42, 0, 0], [0.12, 0.12, 0.12], SAP, { seg: 8, rings: 4 }); });
    M.wpc = mk(B => { B.tube([0, 0, 0.02], [0, 0, 1], 0.13, 0.12, PLAT + 0.2, { seg: Q(8), cap0: 'flat', cap1: 'flat' }); B.tor([0, 0, 0.98], 0.13, 0.025, GOLD, { seg: Q(8), rseg: 3 }); B.ell([0, 0, 0], [0.11, 0.11, 0.11], GOLD + 0.3, { seg: Q(8), rings: 3 }); });   // (v496 JM: a piston in two parts: the cylinder and the rod sliding in it)
    M.wpr = mk(B => { B.tube([0, 0, 0], [0, 0, 0.98], 0.06, 0.06, GOLD, { seg: Q(6), cap0: false, cap1: false }); B.ell([0, 0, 1], [0.1, 0.1, 0.1], GOLD + 0.3, { seg: Q(8), rings: 3 }); });
    M.wpist = mk(B => { B.tube([0, 0, 0.04], [0, 0, 0.56], 0.13, 0.13, PLAT + 0.2, { seg: Q(8) }); B.tube([0, 0, 0.5], [0, 0, 0.96], 0.065, 0.065, GOLD, { seg: Q(6) }); for (const z of [0, 1]) B.ell([0, 0, z], [0.11, 0.11, 0.11], GOLD + 0.3, { seg: Q(8), rings: 4 }); });
    M.fb = mk(B => mblade(B, BLD, 0, Q, LOQ)); M.fl = mk(B => mblade(B, BLD, 1, Q, LOQ)); M.fs = mk(B => mblade(B, BLD + 0.3, 2, Q, LOQ));
    M.fc = mk(B => { B.crystal([0, 0, 0.05], [0, 0, 1], 0.36, BLD + 0.2, { n: 6, thin: 0.26, belly: 0.42, base: 0.45, jit: 0, rot: 0, up: [1, 0, 0] });
      latheZ(B, [[0, 0.09, GOLD], [0.05, 0.15, GOLD, 1], [0.1, 0.11, GOLD]], GOLD, Q(8)); for (const s2 of [1, -1]) B.crystal([0, s2 * 0.09, 0.08], [0.03, s2 * 0.3, 0.3], 0.03, GOLD, { n: 4, thin: 0.6, up: [1, 0, 0] }); });
    /* ---- the lanterns (hung from z 0 down: a gold frame round a sapphire crystal) and a chain link ---- */
    M.lfrm = K3((B, k) => {
      B.tor([0, 0, -0.04], 0.1, 0.025, GOLD, { seg: 10, rseg: 4 });
      latheZ(B, [[-0.12, 0.05, GOLD], [-0.2, 0.14, GOLD, 1], [-0.32, 0.36, GOLD], [-0.4, 0.44, GOLD, 1], [-0.44, 0.4, PLAT + 0.2]], GOLD, Q(14));
      latheZ(B, [[-1.3, 0.38, PLAT + 0.2], [-1.34, 0.42, GOLD, 1], [-1.44, 0.3, GOLD], [-1.55, 0.12, GOLD, 1], [-1.6, 0.04, GOLD]], GOLD, Q(14));
      B.crystal([0, 0, -1.58], [0, 0, -1.95 - 0.1 * k], 0.07, GOLD, { n: 4, thin: 1, up: [1, 0, 0] });
      const ns = k >= 3 && !LOQ ? 6 : 4; for (let i = 0; i < ns; i++) { const a = i / ns * TAU + 0.4, pts = []; for (let j = 0; j <= (LOQ ? 4 : 8); j++) { const u = j / (LOQ ? 4 : 8), r = 0.4 + 0.1 * sin(PI * u); pts.push([cos(a) * r, sin(a) * r, lerp(-0.42, -1.32, u)]); } sweep(B, pts, () => 0.035, GOLD, LOQ ? 3 : 4, 0.6); }
      B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -0.87]); B.tor([0, 0, 0], 0.48, 0.025, k >= 2 ? RUNE : GOLD + 0.3, { seg: Q(18), rseg: 4 }); B.pop();
      if (k >= 2 && !LOQ) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU, sp = []; for (let j = 0; j <= 8; j++) { const t = j / 8 * 4.2, r = 0.14 * (1 - j / 11); sp.push([cos(a) * (0.5 + r * (1 - cos(t))), sin(a) * (0.5 + r * (1 - cos(t))), -0.65 - r * sin(t)]); } sweep(B, sp, () => 0.02, GOLD, 4, 0.6); }
      if (k >= 3) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; B.crystal([cos(a) * 0.52, sin(a) * 0.52, -0.9], [cos(a) * 0.8, sin(a) * 0.8, -1.25], 0.05, SAP, { n: 4, thin: 0.6, up: [0, 0, 1] }); }
    });
    M.lcry = mk(B => { B.crystal([0, 0, -0.42], [0, 0, -1.34], 0.28, SAP + 0.2, { n: 6, thin: 1, belly: 0.5, base: 0.15, jit: 0.05, up: [1, 0, 0] }); });
    M.link = mk(B => { B.push([1, 0, 0], [0, 1, 0], [0, 0, 1.5]); B.torX([0, 0, 0], 0.12, 0.04, GOLD, { seg: Q(10), rseg: 4 }); B.pop(); });
    /* ---- effect parts: a pressure ring (radius 1 about z), a vertebra's fragment ---- */
    M.pring = mk(B => { bring(B, 1, 0.08, 0.06, 0.02, PLAT, Q(48), null, null, GOLD); B.tor([0, 0, 0], 1.12, 0.03, GOLD, { seg: 48, rseg: 4, teeth: 24, tooth: 0.04 }); bring(B, 0.86, 0.04, 0.05, 0.01, RUNE, Q(40));
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [cos(a), sin(a), 0.06]); gem(B, 0.07, SAP, 0, 0.1); B.pop(); } });
    M.frag = mk(B => shell(B, { z0: 0, z1: 0.9, r0: 0.9, r1: 1.0, p0: -0.5, p1: 0.5, pt: 0.5, th: 0.12, m: PRL, nu: 3, nv: 3 }));
    yield;
    const bsph = m => { if (!m.pos) return; let cx = 0, cy = 0, cz = 0; const n = m.nv; for (let i = 0; i < n; i++) { cx += m.pos[i * 3]; cy += m.pos[i * 3 + 1]; cz += m.pos[i * 3 + 2]; } cx /= n; cy /= n; cz /= n; let r = 0; for (let i = 0; i < n; i++) r = max(r, hypot(m.pos[i * 3] - cx, m.pos[i * 3 + 1] - cy, m.pos[i * 3 + 2] - cz)); m.bs = [cx, cy, cz, r]; };
    eachOf(M, bsph);
    OUT.M = M; let nv = 0, nt = 0; eachOf(M, m => { nv += m.nv; nt += m.ntri; }); OUT.nv = nv; OUT.nt = nt; OUT.ready = true;
  }
  function eachOf(M, f) { for (const k in M) { const v = M[k]; if (Array.isArray(v)) v.forEach(m => { if (m && m.pos) f(m); }); else if (v && v.pos) f(v); } }
  const MID = new Set(['vpU', 'vpM', 'vpT', 'skull', 'jaw', 'mount']);
  const LODPX = 560, OUTL = new Set(['vcU', 'vcM', 'vcT', 'vpU', 'vpM', 'vpT', 'fl', 'fb', 'skull', 'jaw', 'laurel', 'wbone', 'thouse', 'mount', 'lfrm', 'ttip', 'rcage']);   // (v498 JM: the in-fight ink outline on the body (v496 renamed its meshes vc*/vp* and so had silently lost it) and the feathers, as Belial inks every part: each volume reads against the floor)
  function data(lo) { if (lo) return DL || (DL = { ready: false, up: false, it: null, q: 0.45 }); return D || (D = { ready: false, up: false, it: null, q: 1 }); }
  function step(ms, lo) { const d = data(lo); if (d.ready) return true; if (typeof GLM === 'undefined') return false; d.it = d.it || gen(d.q, d); const until = nowMs() + ms; while (!d.ready && nowMs() < until) d.it.next(); return d.ready; }
  /* ================= the GPU's state ================= */
  let NOGL = false, FAIL = 0, RETRY = 0, LASTF = 0; const OWN = new Set();
  const fail = e => { const t = nowMs(); if (t - LASTF > 20000) FAIL = 0; LASTF = t; if (++FAIL >= 3) NOGL = true; else RETRY = t + 1500; try { console.warn('Jormungandr GL: ' + String(e && e.message || e)); } catch (e2) {} };
  const flag = k => { try { return typeof window !== 'undefined' ? window[k] : null; } catch (e) { return null; } };
  /* v720 HD: the new body (31z2, JORM_HD) stands before this one wherever it can be drawn; null: this model, as ever. The rules go on reading `solve` here */
  const HDX = () => { const h = typeof JORM_HD !== 'undefined' ? JORM_HD : null; return h && h.on() ? h : null; };
  function usable() { return !!HDX() || usable0(); }
  function usable0() {
    if (NOGL || (RETRY && nowMs() < RETRY) || flag('__JM_GL') === 0 || typeof GLM === 'undefined' || !GLM.ok()) return false;
    return !(GLM.soft && !(flag('__JM_GL') === 1 || flag('__NG_GL') === 1));
  }
  let IDLE = 0;
  function warm(who) { const h = who ? HDX() : null; if (h && h.warm(who)) return true; return warm0(); }
  function warm0() {
    if (!usable0()) return false; const a = data(true), b = data(false); if ((a.up && b.up) || IDLE) return true; IDLE = 1;
    const go = () => { const run = ms => { try { const lo = !a.up; if (!step(ms, lo)) return go(); upload(lo); if (!(a.up && b.up)) return go(); } catch (e) { fail(e); } IDLE = 0; };
      if (typeof requestIdleCallback === 'function') requestIdleCallback(dl => run(dl.didTimeout ? 3 : max(1, min(8, dl.timeRemaining() - 1))), { timeout: 200 }); else setTimeout(() => run(3), 30); };
    go(); return true;
  }
  /* (prewarming: one tiny pass with every mesh, in each shader path, uploads the buffers and compiles the program before the summon) */
  function upload(lo) { const d = data(lo); if (d.up || !d.ready || !GLM.ok()) return; const items = [];
    eachOf(d.M, mesh => { for (const fx of [0, 1]) items.push({ mesh, R0: new Float32Array([0.001, 0, 0]), R1: new Float32Array([0, 0.001, 0]), R2: new Float32Array([0, 0, 0.001]), T: new Float32Array(3), alpha: 1, glow: 0, kind: 0, wear: 0, fx }); });
    GLM.render(4, 4, { px: [1, 0, 0], py: [0, 1, 0], pd: [0, 0, 1], cl: [1, 0, 1, 0], v: [0, 0, 1], lk: [0, 0, 1], ls: [0, 0, 1], lr: [1, 0, 0], up: [0, 0, 1], low: lowFx(), t: 0 }, items); d.up = true; }
  function ensure(lo) { if (!usable0()) return false; const d = data(lo); if (!d.ready) { try { step(1e9, lo); } catch (e) { fail(e); return false; } } return d.ready; }
  function release(who) { if (typeof who === 'string' && typeof JORM_HD !== 'undefined' && JORM_HD) JORM_HD.release(who); return release0(); }
  function release0() { let n = 0; const fr = m => { if (m.gl) { n++; if (typeof GLM !== 'undefined' && GLM.free) GLM.free(m); else m.gl = null; } }; for (const d of [D, DL]) { if (!d || !d.M) continue; eachOf(d.M, fr); d.up = false; } OWN.forEach(fr); return n; }
  const gpuCount = () => { let n = 0; for (const d of [D, DL]) if (d && d.M) eachOf(d.M, m => { if (m.gl) n++; }); OWN.forEach(m => { if (m.gl) n++; }); return n; };

  /* ================= the pose ================= */
  const kOf = S => { const e = S && S.evo != null ? S.evo : 1; return e >= 7 ? 3 : e >= 4 ? 2 : 1; };
  function idle(evo, t) {
    return { t: t || 0, evo: evo || 1, lowFx: false, face: FACE0, bank: 0, pitch: 0, fly: null, wx: null, wy: null, path: null, pathMix: 0, stretch: 1, coil: 0, sway: 0.5, swim: 1, tailSwish: 0,
      look: null, head: { yaw: 0, pitch: 0 }, neck: { yaw: 0, pitch: 0, reach: 0 }, jaw: 0, throat: 0, recoil: 0, cry: 0,
      wingShape: 'rest', wingMix: 1, wSpread: null, wSweep: null, wLift: null, wTwist: null, wBeat: null, beat: 1, wingKick: 0, wScale: 1, spin: null, tGlow: null,
      laurelTilt: 0, laurelSpin: 0, laurelGlow: 0, reactorOpen: 0, nucleusRise: 0, nucleusScale: 1, reactorGlow: 0, heartPulse: null,
      lanternGlow: 0.5, lanternSeq: 0, lanternBeam: 0, pressure: 0, flow: null, glow: 0, sovereign: 0, enter: 1, dissolve: 0, alpha: 1 }; }
  /* the wing shapes: [spread, sweep shift, elevation shift, fan] and per-pair overrides */
  const WSH = { rest: [0.86, 0.05, -0.04, 0.95], spread: [1, 0, 0, 1], fold: [0, 0, 0, 1], aero: [0.28, 0.55, -0.12, 0.8], sweep: [0.95, -0.5, -0.12, 1.05], vortex: [1, -0.15, -0.32, 1.15],
    beam: [0.9, 0, 0, 1, [[0, -0.45, 0.2], [0, 0, -0.08], [0, 0.1, -0.12], [0, -0.35, 0.12]]], contract: [0.3, -0.55, -0.1, 0.85], ult: [1, -0.08, 0.1, 1.2] };
  const wingArr = (A, i, d) => (A && A[i] != null && isFinite(A[i]) ? +A[i] : d);

  /* ================= the solver: every part's place and the anchors (put(mesh, ix, R, T, sc, op, ordW) receives the parts) ================= */
  const LW = norm([-0.45, 0.42, 0.8]), SBW = norm([-0.3, -0.2, 0.92]), RIMW = norm([0.65, -0.62, 0.42]), PXW = [1, 0, 0], PYW = [0, SE, -CE], PDW = [0, CE, SE], UPW = [0, 0, 1];
  const RIMC = [0.75, 1.0, 1.35], AMBC = [1.0, 1.02, 1.06], OUTC = [0.1, 0.16, 0.3], GLCAP = 1600;
  /* sample a polyline by arc length (cumulative lengths CL), extrapolating past its ends */
  function samp(P, CL, s, o) { const n = P.length; if (s <= 0) { const d = norm(sub(P[1], P[0])); return add(P[0], mul(d, s)); } if (s >= CL[n - 1]) { const d = norm(sub(P[n - 1], P[n - 2])); return add(P[n - 1], mul(d, s - CL[n - 1])); }
    let lo = o && o.i != null ? o.i : 0; if (CL[lo] > s) lo = 0; while (lo < n - 2 && CL[lo + 1] < s) lo++; if (o) o.i = lo; const u = (s - CL[lo]) / max(1e-6, CL[lo + 1] - CL[lo]); return lerp3(P[lo], P[lo + 1], u); }
  const cumL = P => { const C = [0]; for (let i = 1; i < P.length; i++) C.push(C[i - 1] + len(sub(P[i], P[i - 1]))); return C; };
  /* (v496 JM, api v3) S.pathHead: S.path runs head -> chest -> tail (world tiles from the anchor, z = height in tiles) and S.chestS is
     the arc length (tiles) from path[0] to the chest. splitPath cuts it there: neck = head .. chest, low = chest .. tail (the v495 form,
     from the chest on), C = the arc length at each path point (tiles), ci = the chest's place as a fractional index */
  function splitPath(S) { const P = S.path; if (!S.pathHead || !Array.isArray(P) || P.length < 3) return null; const n = P.length, Q = [];
    for (let i = 0; i < n; i++) { const p = P[i] || []; Q.push([num(p[0], 0), num(p[1], 0), num(p[2], 0)]); }
    const C = cumL(Q), cs = max(0, min(C[n - 1], num(S.chestS, 0))); let j = 0; while (j < n - 2 && C[j + 1] < cs) j++;
    const u = cl((cs - C[j]) / max(1e-6, C[j + 1] - C[j])), ch = lerp3(Q[j], Q[j + 1], u), neck = Q.slice(0, j + 1), low = [ch];
    neck.push(ch); for (let i = j + 1; i < n; i++) if (C[i] > cs + 1e-6) low.push(Q[i]); return { neck, low, C, cs, ci: j + u, Q }; }
  const crm = (P, u) => { const n = P.length - 1, f = u * n, i = min(n - 1, floor(f)), t = f - i, p0 = P[max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[min(n, i + 2)], t2 = t * t, t3 = t2 * t;
    return [0, 1, 2].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)); };
  function solve0(S, X0, Y0, size, opts, put, spec, lod) {
    opts = opts || {}; const k = kOf(S), K = unitOf(size, k), tile = opts.tile || size / 2.6, still = !!opts.still, low = !!(S.lowFx || lowFx() || opts.low);
    let st = S._jm || (S._jm = {}); const t = num(S.t, 0); let dt = st.t == null || still ? 0 : t - st.t; if (!(dt >= 0) || dt > 0.5) { if (st.t != null && !still) { S._jm = st = {}; } dt = 0; } dt = min(dt, 0.1);
    const snap = still || st.t == null; st.t = t;
    const out = st.out || (st.out = { eyes: [[0, 0], [0, 0]], turb: [], wTip: [], wMid: [], wRoot: [], lant: [], body: [] }); const zT = 1 / (CE * K) * tile, yT = tile / (SE * K), xT = tile / K;
    const ent = cl(num(S.enter, 1)), dis = cl(num(S.dissolve, 0)), lv = 1 - dis * 0.8, evE = w => sstep(w[0], w[1], ent);
    /* ---- energy ---- */
    const prs = max(0, min(8, num(S.pressure, 0))), pr8 = prs / 8, glw = cl(num(S.glow, 0)), sov = f1(st, 'sov', cl(max(num(S.sovereign, 0), prs >= 7.99 ? 1 : 0)), 3, dt, snap);
    const flow = f1(st, 'flow', max(0, num(S.flow, 0.8 + 0.15 * k + prs * 0.12 + glw * 0.8)), 3, dt, snap), rGl = num(S.reactorGlow, 0) + 0.25 * (k - 1) + pr8 * 0.8 + glw * 0.8 + sov * 0.5;
    /* ---- the heading, the hover, the lean ---- */
    const face = num(S.face, FACE0); let yawT = atan2(sin(face) / SE, cos(face));
    if (!S.faceFree) yawT = PI / 2 + max(-YAWLIM * 1.07, min(YAWLIM * 1.07, angD(yawT, PI / 2)));
    // (v498 JM) in the world (a fight) it never faces the camera square on: at least a three-quarter turn (as Belial's 0.62), to the side it
    // last turned to, so its depth reads (near wings large, far wings foreshortened and passing behind the body); cards keep their view
    if (!S.faceFree && S.wx != null) { const d = angD(yawT, PI / 2), sd = st.ySd || (st.ySd = d < 0 ? -1 : 1); if (d * sd < -0.25) st.ySd = -sd; yawT = PI / 2 + st.ySd * max(Q34, abs(d)); }   // (pass 2: +-0.8 rad: the eight wings keep facing the camera; the head turns further on its own)
    const yaw = fa(st, 'yaw', yawT, 3, dt, snap), yr = st.yaw0 == null || !dt ? 0 : angD(yaw, st.yaw0) / dt; st.yaw0 = yaw; const yrs = f1(st, 'yr', yr, 8, dt, snap);
    const flyT = S.fly != null ? max(6, num(S.fly, 0) * zT) : ZL, fly = f2(st, 'fly', flyT, 3, 0.85, dt, snap), flyV = f1(st, 'flyV', dt > 0 && st.fly0 != null ? (fly - st.fly0) / dt : 0, 6, dt, snap); st.fly0 = fly;
    // (v496 JM) the motion inputs for secondary motion: speed / accel / turn from the moves, else estimated from the anchor's travel
    let spdE = 0, accE = 0; if (S.wx != null && dt > 0 && st.mx != null) { const v = hypot(num(S.wx, 0) - st.mx, num(S.wy, 0) - st.my) / dt; spdE = cl(v / 6); accE = max(-1, min(1, (v - (st.mv || 0)) / dt / 12)); st.mv = v; } if (S.wx != null) { st.mx = num(S.wx, 0); st.my = num(S.wy, 0); }
    const mSpd = f1(st, 'mSpd', S.speed != null ? cl(num(S.speed, 0)) : spdE, 4, dt, snap), mAcc = f2(st, 'mAcc', S.accel != null ? max(-1, min(1, num(S.accel, 0))) : accE, 6, 0.6, dt, snap), mTrn = f2(st, 'mTrn', S.turn != null ? max(-1, min(1, num(S.turn, 0))) : max(-1, min(1, yrs * 0.6)), 5, 0.65, dt, snap);
    const prK = S.pressureK != null ? cl(num(S.pressureK, 0)) : pr8 * 0.7, mach = f1(st, 'mach', cl(max(num(S.machine, 0), 0.85 * prK)), 3, dt, snap), plt = f2(st, 'plt', cl(num(S.plates, 0)), 4, 0.7, dt, snap);
    const bank = f2(st, 'bank', max(-1, min(1, num(S.bank, 0) * 0.4 - yrs * 0.12)), 3, 0.7, dt, snap), lean = f2(st, 'lean', max(-1, min(1, num(S.pitch, 0))) * 0.35 - flyV * 0.004 + 0.04, 3, 0.8, dt, snap);
    // (v499 JM) grounded (S.ground 0..1; by default, in a fight with the wings in their 'rest' shape (no power's shape), from its speed: slow =
    // coiled on the floor, travelling = stretched along its path; a power's shape (bind, sweep, beam, vortex...) keeps its path): the coils lie on the floor, the chest rises from them like a cobra (its foot at FLYG - 4.1 units), the moves' path / trail fade
    const GRD = f1(st, 'grd', S.ground != null ? cl(num(S.ground, 0)) : S.wx != null && (S.wingShape == null || S.wingShape === 'rest') ? 1 - sstep(0.35, 0.8, mSpd) : 0, 1.6, dt, snap), flyE = lerp(fly, FLYG, GRD);
    const brth = sin(t * 1.1) * lv, lift = flyE - ZL + 0.45 * sin(t * 0.9) * lv + (1 - evE([0.0, 0.5])) * -6;
    const BODYC = [0, 0, ZL], Mb = mm(rx(bank), ry(lean + num(S.viewPitch, 0))), tbo = [0, 0, lift];
    const BP = p => add(add(mv(Mb, sub(p, BODYC)), BODYC), tbo), BR = R => mm(Mb, R);
    const Rroot = rz(yaw), W3 = p => { const q2 = mv(Rroot, p); return [q2[0] * WS, q2[1] * WS, q2[2] * WS]; };
    const kk = K / WS, SX = w => X0 + w[0] * kk, SY = w => Y0 + (w[1] * SE - w[2] * CE) * kk, scr = p => { const w = W3(p); return [SX(w), SY(w)]; };
    const scrO = (p, o2) => { const s2 = scr(p); o2.x = s2[0]; o2.y = s2[1]; return o2; };
    const Ry0 = rz(-yaw), w2b = p => mv(Ry0, p), b2w = p => mv(Rroot, p), tiles = p => { const w = b2w(p); return [w[0] / xT, w[1] / yT, w[2] / zT]; };
    out.shadow = scrO([0.5, 0, 0], out.shadow || {}); out.shadow.r = 9 * K; out.unit = K; out.tile = tile; out.yaw = yaw; out.k = k;
    /* ---- the laurel's frame (its own slow turn and tilt) ---- */
    const lSp = f2(st, 'lsp', num(S.laurelSpin, 0) + 0.035 * sin(t * 0.47) * lv, 3, 0.8, dt, snap), lTl = f2(st, 'ltl', num(S.laurelTilt, 0) + 0.03 * sin(t * 0.61 + 1) * lv - lean * 0.3, 3, 0.8, dt, snap);
    const Ml = mm(rz(lSp), ry(lTl)), LP = p => BP(add(LC, mv(Ml, sub(p, LC)))), LR3 = R => BR(mm(Ml, R));
    if (!spec) {
      put('laurel', k, LR3(I3), LP(LC), 1, { d0: 0.72, glow: 0.2 + num(S.laurelGlow, 0) + rGl * 0.15, g2: flow * 0.3 }, [0.52, 0.68]);
      const gA = st.gA = (st.gA || 0) + dt * (0.6 + flow * 0.8);
      for (const sg of [1, -1]) for (const a of [A0 + 0.08, A1 - 0.06]) { const p = add(LC, arch(sg, a)), o = archN(sg, a); put('lgear', null, LR3(mm(frameZ([1, 0, 0], [0, 0, 1]), mm(rz(gA * sg * (a > 0 ? 1 : -1)), scl3(0.9)))), LP(add(p, [0.45, 0, 0])), 1, { d0: 0.7, glow: 0.4 + rGl * 0.2 }, [0.55, 0.7]); }
    }
    out.laurel = scrO(LP(LC), out.laurel || {}); out.laurel.r = (LR + 0.6) * K;
    /* ---- the Heart of the Endless Ocean ---- */
    const hpul = S.heartPulse == null ? pow(max(0, sin(t * 2.4)), 6) * 0.7 + 0.15 * sin(t * 5.1) : cl(num(S.heartPulse, 0));
    const rOp = f2(st, 'rop', cl(num(S.reactorOpen, 0)), 3.2, 0.75, dt, snap), nRi = f2(st, 'nri', max(0, num(S.nucleusRise, 0)) * zT, 2.2, 0.8, dt, snap), nSc = f2(st, 'nsc', max(0.05, num(S.nucleusScale, 1)), 2.4, 0.85, dt, snap);
    const rsp = st.rsp = (st.rsp || 0) + dt * (0.5 + 1.5 * pr8 + 2.5 * glw + 1.2 * rOp + 0.4 * flow);
    const RCP = BP(RC), RB = BR(I3), nucC = add(RCP, [0, 0, nRi]), big = nSc > 2.2 || nRi > 6;
    if (!spec) {
      for (const sg of [1, -1]) { const R0 = mm(sg > 0 ? I3 : MY, I3), piv = [-1.05, 0, 0], a = sg * rOp * 1.5, Rh = mm(rz(a), R0);
        put('rcage', k, BR(mm(Rh, scl3(RR))), add(RCP, mv(RB, mul(sub(piv, mv(rz(a), piv)), RR))), 1, { d0: 0.96, glow: 0.2 + rGl * 0.25, kind: 0 }, [0.02, 0.2]); }
      for (const sg of [1, -1]) put('rcap', null, BR(mm(sg > 0 ? I3 : rx(PI), scl3(RR))), add(RCP, mv(RB, [0, 0, sg * rOp * 1.5 * RR * 0.6])), 1, { d0: 0.96, glow: 0.2 + rGl * 0.3 }, [0.03, 0.2]);
      put('rring', null, BR(mm(rx(0.35 + 0.2 * sin(rsp * 0.3)), mm(rz(rsp * 0.4), scl3(RR * (1.13 + 0.25 * rOp))))), RCP, 1, { d0: 0.96, glow: 0.5 + rGl * 0.4, kind: rsp }, [0.02, 0.18]);
      put('rturb', null, BR(mm(ry(0.5), mm(rz(rsp * 2.2), scl3(RR * 0.92)))), RCP, 1, { d0: 0.96, glow: 0.3 + rGl * 0.3 }, [0.0, 0.15]); put('rturb', null, BR(mm(ry(-0.6), mm(rz(-rsp * 1.7), scl3(RR * 0.82)))), RCP, 1, { d0: 0.96, glow: 0.3 + rGl * 0.3 }, [0.0, 0.15]);
      put('rpath', null, BR(mm(rz(rsp * 0.6), scl3(RR))), RCP, 1, { d0: 0.97, glow: 0.6 + rGl * 0.6, g2: flow }, [0.0, 0.15]);
      put('rcore', null, BR(mm(rz(-rsp * 0.3), scl3(RR))), RCP, 1, { d0: 0.97, glow: 0.4 + rGl * 0.6 + hpul * 0.3, g2: flow, kind: 0 }, [0.0, 0.12]);
      put('rshell', null, BR(scl3(RR)), RCP, 1, { d0: 0.97, glow: 0.3 + rGl * 0.4, alpha: 0.9, kind: 0 }, [0.0, 0.12]);
      // the pressure chambers round it, the chest's armour plates ringing it (sliding back as it opens)
      for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, p = add(RC, [-0.3, cos(a) * RR * 1.32, sin(a) * RR * 1.32]); put('rpress', null, BR(mm(frameZ([0, -sin(a), cos(a)], [1, 0, 0]), scl3(1.05))), BP(p), 1, { d0: 0.93, glow: 0.4 + 0.5 * pow(0.5 + 0.5 * sin(t * 3 + i * 1.7), 3) * (0.5 + rGl), g2: flow }, [0.05, 0.22]); }
      const NRP = lod ? 8 : 12;
      for (let i = 0; i < NRP; i++) { const a = (i + 0.5) / NRP * TAU, d = [0, cos(a), sin(a)], tg = [0, -sin(a), cos(a)], op = rOp * (0.85 + 0.3 * hash(i)), nA = norm(add(mul(d, 0.3 + 0.9 * op), [1, 0, 0])), base = add(RC, add(mul(d, RR * (1.02 + 0.45 * op)), [-0.5 - 0.7 * op, 0, 0]));
        put('rplate', null, BR(mm(colsR(nA, cross(tg, nA), tg), scl3(1.5, 1.5, 1.05))), BP(sub(base, mul(nA, 1.4))), 1, { d0: 0.9 }, [0.1, 0.25]); }
    }
    // the nucleus (rises out of the opened heart and grows into the ultimate's sphere), the crystal fragments circling it
    // (v496 JM) the nucleus is a droplet of the contained ocean at every size: a swirling liquid ball in a see-through water skin round a small
    // bright heart (all smooth); the crystal fragments circle it only while it is small; S.nucleusAlpha fades it for the Water sphere (WS)
    { const ns = RR * 0.42 * nSc, gN = 0.8 + rGl + hpul * 0.6 + (big ? 0.6 : 0), nA = cl(num(S.nucleusAlpha, 1)), gp = big && nRi > 8 ? 1 : 0;
      if (nA > 0.02) { put('rcore', null, mm(rz(rsp * 0.5), scl3(ns * 1.02)), nucC, 1, { d0: 1, glow: 0.5 + rGl * 0.5 + (big ? 0.3 : 0), g2: flow, kind: 1, grp: gp, alpha: nA < 0.99 ? nA : 1 }, [0.0, 0.1]);
        if (!spec) put('rshell', null, mm(rz(-rsp * 0.2), scl3(ns * 1.22)), nucC, 1, { d0: 1, glow: 0.4 + rGl * 0.4, alpha: 0.85 * nA, kind: 1, grp: gp }, [0.0, 0.1]);
        put('rnuc', null, scl3(ns * 0.42), nucC, 1, { d0: 1, glow: gN, g2: hpul, grp: gp, alpha: nA < 0.99 ? nA : 1 }, [0.0, 0.1]); }
      const nf = (lod ? 5 : [0, 6, 8, 10][k]), fA = (1 - sstep(1.4, 2.0, nSc)) * nA;
      if (fA > 0.02) for (let i = 0; i < nf; i++) { const a = rsp * (0.7 + 0.1 * (i % 3)) + i / nf * TAU, rr = ns * (1.6 + 0.35 * sin(i * 2.1)), z = sin(a * 1.3 + i) * ns * 0.6;
        put('rfrag', null, mm(frameZ(norm([-sin(a), cos(a), 0.3]), [0, 0, 1]), scl3(ns * 0.3 * (0.8 + 0.4 * hash(i)) * fA)), add(nucC, [cos(a) * rr, sin(a) * rr, z]), 1, { d0: 0.98, glow: 0.6 + rGl * 0.5, grp: gp }, [0.0, 0.15]); }
      out.nucleus = scrO(nucC, out.nucleus || {}); out.nucleus.r = ns * K; out.reactor = scrO(RCP, out.reactor || {}); out.reactor.r = RR * K; out.droplet = scrO(lerp3(RCP, add(RCP, [0, 0, -ZL * 0.8]), sstep(0.9, 1, dis)), out.droplet || {}); }
    /* ---- the head: its aim (a world point, or angles), the neck's reach, the recoil ---- */
    const AIM = S.look; let aimY = 0, aimP = 0; const hd = S.head || {}, nk = S.neck || {};
    if (AIM && S.wx != null && S.wy != null) { const dx = (num(AIM.x, 0) - S.wx) * xT, dy = (num(AIM.y, 0) - S.wy) * yT, b = w2b([dx, dy, -(fly + 10)]); aimY = atan2(b[1], max(0.3, b[0])); aimP = atan2(b[2], hypot(b[0], b[1])) * 0.7; }
    else { aimY = 0.62 + 0.3 * hold(t, 3.4, 1.7) * lv; aimP = -0.18 + 0.08 * hold(t, 2.6, 4.1) * lv; }   // (idle: the head turned three-quarters, looking about)
    // (v496 JM, api v3) the head-led path: the skull faces S.headDir (world, unit) or the path's own direction at the head
    const pm0 = cl(num(S.pathMix, 0)) * (1 - GRD), SPL = pm0 > 0.01 ? splitPath(S) : null, toB = p => { const b = w2b([p[0] * xT, p[1] * yT, 0]); b[2] = p[2] * zT; return b; };
    if (SPL) { const hv = Array.isArray(S.headDir) ? S.headDir : null, d = hv ? toB([num(hv[0], 0), num(hv[1], 0), num(hv[2], 0)]) : sub(toB(SPL.Q[0]), toB(SPL.Q[1]));
      if (len(d) > 1e-4) { aimY = lerp(aimY, atan2(d[1], max(0.3, d[0])), pm0); aimP = lerp(aimP, atan2(d[2], hypot(d[0], d[1])), pm0); } }
    const chMouth = (S.chargeTo == null || S.chargeTo === 'mouth' || S.chargeTo === 'all') ? sstep(0.85, 1, num(S.charge, 0)) * cl(num(S.chargeLevel, 1)) : 0, jaw = f2(st, 'jaw', cl(num(S.jaw, 0) + num(S.cry, 0) * 0.6), 9, 0.7, dt, snap), thr = f1(st, 'thr', cl(max(num(S.throat, 0), chMouth)), 4, dt, snap), rec = f2(st, 'rec', cl(num(S.recoil, 0)), 9, 0.35, dt, snap), rch = f2(st, 'rch', cl(num(nk.reach, 0)), 4, 0.75, dt, snap);
    const hYaw = f1(st, 'hY', max(-1.3, min(1.3, aimY + num(hd.yaw, 0))), 4, dt, snap), hPit = f1(st, 'hP', max(-0.9, min(1.0, aimP + num(hd.pitch, 0) + num(S.cry, 0) * 0.5 + rec * 0.45)), 5, dt, snap);
    const nY = num(nk.yaw, 0) + hYaw * 0.4, nP = num(nk.pitch, 0) + rch * 0.25 - rec * 0.2;
    const hT0 = add(NB0, mv(mm(rz(nY), ry(-nP)), sub(add(HREST, [3.2 * rch - 2.2 * rec, 0, -1.8 * rch + 0.6 * rec + 0.25 * (k - 1)]), NB0)));
    let hW = BP(hT0), NKP = null;
    if (SPL) { const nkB = SPL.neck.map(toB), d0 = sub(BP(NB0), nkB[nkB.length - 1]), offR = mv(Mb, [3.2 * rch - 2.2 * rec, 0, -1.8 * rch + 0.6 * rec]), nC = cumL(nkB), nT = nC[nC.length - 1] || 1;   // (v496 JM, api v3: the neck laid along the path, carried onto the chest top; reach / recoil at the head end)
      NKP = nkB.map((p, i) => add(add(p, d0), mul(offR, 1 - nC[i] / nT))); hW = lerp3(hW, NKP[0], pm0); }
    const hlag = st.hl && !snap ? lerp3(st.hl, hW, 1 - exp(-dt * (NKP ? 40 : 10))) : hW; st.hl = hlag;
    const Rhd = BR(mm(rz(hYaw), ry(-hPit))), hx = mv(Rhd, [1, 0, 0]), hz = mv(Rhd, [0, 0, 1]), hsc = 1.85 + 0.06 * (k - 1), HPt = p => add(hlag, mv(Rhd, mul(p, hsc)));
    /* ---- the spine: the neck (head -> chest top), the chest, the lower body ---- */
    const nb = BP(NB0), cb = BP(CB0), up0 = mv(Mb, [0, 0, 1]);
    const NC = [hlag, sub(hlag, add(mul(hx, 5.0), mul(hz, 1.4))), add(nb, add(mul(up0, 8.0), mv(Mb, [-1.6, 0, 0]))), nb], SP = [];   // (a swan's S: back from the chest, then forward to the head)
    if (NKP && NKP.length > 1) { const nC = cumL(NKP), nT = nC[nC.length - 1], dh = sub(hlag, NKP[0]), so = { i: 0 };   // (v496 JM, api v3: the path's neck, easing into the rest S where it enters the chest)
      for (let i = 0; i <= 16; i++) { const u = i / 16, q = add(samp(NKP, nC, u * nT, so), mul(dh, 1 - u)); SP.push(lerp3(bz(NC, u), q, pm0 * (1 - sstep(0.72, 1, u)))); } }
    else for (let i = 0; i <= 16; i++) SP.push(bz(NC, i / 16));
    const neckN = SP.length; SP.push(BP([-1.3, 0, ZL])); SP.push(cb);
    // the lower body: its own coil (undulating), the trail behind the anchor, the moves' path; blended by arc length
    const stretch = max(0.6, min(2, num(S.stretch, 1))), nlb = lod ? round(NLB[k] * 0.62) : NLB[k], LB = LBL[k] * stretch, sway = cl(num(S.sway, 0.5)) * lv, coil = f1(st, 'coil', cl(num(S.coil, 0)), 2.5, dt, snap);
    const swp = st.swp = (st.swp || 0) + dt * TAU * 0.32 * num(S.swim, 1), tsw = f2(st, 'tsw', max(-1, min(1, num(S.tailSwish, 0) - yrs * 0.15)), 3, 0.6, dt, snap);
    const RKp = RK.map((p, i) => lerp3(lerp3(p, RKC[i], coil), RKG[i], GRD).map((v, j) => v * RKS[j])), rest = []; for (let i = 0; i <= 48; i++) { const p = crm(RKp, i / 48); rest.push(BP(add(CB0, p))); }
    const restC = cumL(rest), rs = restC[restC.length - 1] > 1 ? LB / restC[restC.length - 1] : 1;
    // the trail: where the anchor has been (world tiles), followed when it travels
    let trW = 0; const TR = st.trail || (st.trail = []);
    if (S.wx != null && S.wy != null) { const wx = num(S.wx, 0), wy = num(S.wy, 0), wz = fly / zT, L0 = TR[0]; if (snap) TR.length = 0;
      if (!TR.length || hypot(wx - L0[0], wy - L0[1], wz - L0[2]) > 0.05) { TR.unshift([wx, wy, wz]); if (TR.length > 90) TR.length = 90; }
      const sp = dt > 0 && st.wx0 != null ? hypot(wx - st.wx0, wy - st.wy0) / dt : 0; st.wx0 = wx; st.wy0 = wy; trW = f1(st, 'trw', sstep(0.5, 2.4, sp), 1.4, dt, snap); st.trS = f1(st, 'trS', sp, 3, dt, snap); }
    let trP = null, trC = null; if (trW > 0.01 && TR.length > 2) { const wx = TR[0][0], wy = TR[0][1]; trP = [cb]; for (let i = 0; i < TR.length; i++) { const p = TR[i], w = w2b([(p[0] - wx) * xT, (p[1] - wy) * yT, 0]), dd = len(w); if (dd < 2.5) continue; trP.push([w[0] - 0.95, w[1], p[2] * zT - 3.7 - min(8, dd * 0.12)]); } if (trP.length < 3) trP = null; else trC = cumL(trP); }
    let paP = null, paC = null; const pm = pm0, PSRC = SPL ? SPL.low : S.path; if (pm > 0.01 && Array.isArray(PSRC) && PSRC.length > 1) { paP = [cb]; for (let i = 0; i < PSRC.length; i++) { const p = PSRC[i]; if (!p || (i === 0 && hypot(num(p[0], 0), num(p[1], 0)) < 0.35)) continue; paP.push(w2b([num(p[0], 0) * xT, num(p[1], 0) * yT, 0]).map((v, i) => (i === 2 ? num(p[2], 0) * zT : v))); } paC = cumL(paP); }
    const sl = { i: 0 }, sl2 = { i: 0 }, sl3 = { i: 0 }, LOW = [];
    const NS = 64; for (let i = 0; i <= NS; i++) { const s = i / NS * LB * 1.02, u = s / LB; let p = samp(rest, restC, s / rs, sl);
      const A = sway * (0.35 + 1.1 * u) * sstep(0, 0.12, u), ph = u * TAU * 1.6 - swp, side = norm(cross(sub(samp(rest, restC, (s + 0.5) / rs, { i: 0 }), p), up0));
      p = add(p, add(mul(side, A * sin(ph) + tsw * 3 * u * u), [A * 0.4 * cos(ph * 0.7), 0, A * 0.35 * sin(ph + 1)]));
      if (trP) { let q = samp(trP, trC, s, sl2); q = add(q, mul(side, A * 0.8 * sin(ph))); p = lerp3(p, q, trW * (1 - GRD) * sstep(0, 0.08, u)); }
      if (paP) { const q = samp(paP, paC, s, sl3); p = lerp3(p, q, pm * sstep(0, 0.04, u)); }
      if (p[2] < 0.9 + 0.4 * (1 - u)) p[2] = 0.9 + 0.4 * (1 - u) - 0.3 * sstep(-6, 0, p[2] - 0.9);
      if (GRD > 0.01) p[2] = lerp(p[2], BODYK * 2.75 * (1 - 0.78 * pow(u, 0.9)) * 0.92 + 0.15, GRD * sstep(0.1, 0.2, u));   // (v499 JM: grounded: the coils resting on the floor)
      LOW.push(p); }
    for (let i = 1; i < LOW.length; i++) SP.push(LOW[i]);
    const SPC = cumL(SP), neckL = SPC[neckN - 1], chestL = SPC[neckN + 1] - neckL;
    /* the vertebrae: arc lengths, radii, frames (the dorsal side: back on the upright parts, up on the level ones, carried smoothly) */
    const nnk = NNK[k] - (lod ? 2 : 0), VS = [];
    for (let i = 0; i <= nnk; i++) VS.push(i / nnk * neckL);
    for (let i = 1; i <= NCH; i++) VS.push(neckL + i / NCH * chestL);
    const dl = LB / nlb; for (let i = 1; i <= nlb; i++) VS.push(neckL + chestL + i * dl);
    const NV = VS.length - 1, VP = [], VD = [], VR = []; const sv = { i: 0 };
    for (let i = 0; i <= NV; i++) VP.push(samp(SP, SPC, VS[i], sv));
    for (let i = 0; i < NV; i++) { const T = norm(sub(VP[i + 1], VP[i])), az = abs(dot(T, up0)), pref = add(mv(Mb, [-az, 0, 1 - az]), mul(norm(cross(T, up0)), 0.02)); let d = sub(pref, mul(T, dot(T, pref))); if (len(d) < 0.15 && VD.length) d = VD[VD.length - 1]; VD.push(norm(d)); }
    for (let pass = 0; pass < 2; pass++) for (let i = 1; i < NV - 1; i++) VD[i] = norm(add(add(VD[i - 1], mul(VD[i], 2)), VD[i + 1]));
    const nThk = SPL ? lerp(1, max(1, min(1.35, sqrt(SPL.cs / max(0.1, 0.3 * size / tile)))), pm0) : 1;   // (v496 JM: a longer head-led neck is thicker, so it reads strong)
    const rad = i => BODYK * rad0(i), rad0 = i => { const s = VS[i]; if (s < neckL) return lerp(1.55, 2.5, pow(s / neckL, 1.3)) * (1 + 0.04 * (k - 1)) * lerp(nThk, 1, sstep(0.7, 1, s / neckL)); if (s < neckL + chestL) return 2.8 * (1 + 0.04 * (k - 1)); const u = (s - neckL - chestL) / LB; return 2.75 * (1 - 0.78 * pow(u, 0.9)) * (1 + 0.04 * (k - 1));   /* (v499 JM: heavier at the chest, tapering: mass) */ };
    const gR = st.gR = (st.gR || 0) + dt * (1 + flow * 2.5);
    out.nB = NV; const ob = out.body; ob.length = NV;
    // (v496 JM) each vertebra: its region's core (tapered toward the next one's radius: one continuous body) and its dorsal plate, which
    // slides along the body by the local bend (it parts on the outside of a bend, overlaps on the inside) and with S.plates; a gentle
    // roll into turns travels down the body; the joint's gear turns with the flow, the machinery and the bending
    const PR = SPL && Array.isArray(S.pathRoll) && S.pathRoll.length >= SPL.C.length ? S.pathRoll : null, prAt = s => { const C = SPL.C; let j = 0; while (j < C.length - 2 && C[j + 1] < s) j++; return max(-0.8, min(0.8, lerp(num(PR[j], 0), num(PR[j + 1], 0), cl((s - C[j]) / max(1e-6, C[j + 1] - C[j]))))) * pm0; };   // (v496 JM, api v3: S.pathRoll, the plates' twist)
    const upEnd = neckL + chestL + 0.22 * LB, gk =st.gk || (st.gk = new Float32Array(64)), gTot = 0.08 + 0.32;
    for (let i = 0; i < NV; i++) { const a = VP[i], b = VP[i + 1], T = norm(sub(b, a)), L = len(sub(b, a)), r = rad(i), u = VS[i] / (VS[NV] || 1), lowU = cl((VS[i] - neckL - chestL) / LB);
      const roll = (PR ? 0.5 : 1) * (mTrn * 0.32 + bank * 0.2) * sin(PI * min(1, u * 1.4)) * lv + (PR ? prAt(VS[i] < neckL ? VS[i] / (neckL || 1) * SPL.cs : SPL.cs + max(0, VS[i] - neckL - chestL) / xT) : 0); let xd = norm(sub(VD[i], mul(T, dot(T, VD[i])))); if (roll) xd = mv(axisR(T, roll), xd); const yd = cross(T, xd);
      const Tp = i > 0 ? norm(sub(VP[i], VP[i - 1])) : T, Tn = i < NV - 1 ? norm(sub(VP[i + 2], VP[i + 1])) : T, kd = dot(sub(Tn, Tp), xd), kl = dot(sub(Tn, Tp), yd);
      const ri = VS[i] < upEnd ? 0 : lowU < 0.62 ? 1 : 2, rg = ['U', 'M', 'T'][ri], tp = i < NV - 1 ? rad(i + 1) / r : 0.85, d0 = VS[i] < neckL + chestL ? 0.5 : 0.08 + 0.32 * (1 - lowU);
      const ord = VS[i] < neckL ? [0.3, 0.45] : VS[i] < neckL + chestL ? [0.15, 0.3] : [0.18 + 0.32 * lowU, 0.33 + 0.32 * lowU], kind = NV + 1000 * i;
      put('vc' + rg, k, colsR(mul(xd, r), mul(yd, r), mul(T, L)), a, 1, { d0, g2: flow * (0.6 + 0.4 * glw) + mach * 0.6, glow: 0.15 + glw * 0.3 + sov * 0.2, kind, tp }, ord);
      const sl = plt * 0.13 + max(0, -kd) * 0.55 - max(0, kd) * 0.12 + 0.03 * mach * sin(t * 6 - i * 0.7), lift = 1 + 0.07 * plt + 0.12 * max(0, -kd) + 0.015 * mach * sin(t * 5 - i);
      put('vp' + rg, k, mm(colsR(mul(xd, r * lift), mul(yd, r), mul(T, L)), axisR([0, 1, 0], -0.25 * max(0, -kd))), add(a, mul(T, L * sl)), 1, { d0, glow: 0.1 + glw * 0.2, tp }, ord);
      if (i < 64) { gk[i] = (gk[i] || 0) + dt * (1 + flow * 2.5 + mach * 6) * (i % 2 ? 1 : -1) + (abs(kd) + abs(kl)) * 0.6 * (dt > 0 ? 1 : 0) * (i % 2 ? 1 : -1); }
      if (!lod || i % 3 === 0) put('vgear', null, mm(colsR(xd, yd, T), mm(rz((i < 64 ? gk[i] : gR) + i), scl3(r * (ri === 2 ? 1.02 : 0.98)))), add(a, mul(T, L * 0.02)), 1, { d0, glow: 0.1 + mach * 0.3 }, ord);
      const o = ob[i] || (ob[i] = {}); scrO(a, o); const ti = tiles(a); o.tx = ti[0]; o.ty = ti[1]; o.tz = ti[2]; o.r = r * K; }
    { const a = VP[NV - 1], b = VP[NV], T = norm(sub(b, a)), xd = norm(sub(VD[NV - 1], mul(T, dot(T, VD[NV - 1])))), yd = cross(T, xd), r = rad(NV - 1) * 0.95;
      put('ttip', k, mm(colsR(xd, yd, T), mm(rz(PI / 2), scl3(r * 1.25 * (1 + 0.1 * (k - 1))))), b, 1, { d0: 0.06, glow: 0.4 + glw * 0.5 + sov * 0.3, g2: flow }, [0.48, 0.62]); out.tailTip = scrO(add(b, mul(T, r * 5.5)), out.tailTip || {}); }
    out.bodyLenT = VS[NV] / xT;
    // the occluders (spheres: the chest, the reactor, the head, along the lower body) for soft shadows between the parts
    const occ = st.occ || (st.occ = []); occ.length = 0; const oc4 = (p, r) => occ.push([p[0], p[1], p[2], r]);
    oc4(BP([-1.4, 0, ZL]), 1.5); oc4(RCP, RR * 0.6); oc4(add(hlag, mul(hx, 2.4 * hsc)), 0.7 * hsc); for (let i = NNK[k] + 3; i < NV && occ.length < 12; i += 3) oc4(VP[i], rad(i) * 0.5);   // (pass 2: well inside the parts: soft shadows on the wings, no self-darkening of the armour)
    const rT = out.restT || (out.restT = []); rT.length = 0; { const RG = RKG.map(p => p.map((v, j) => v * RKS[j])), dz = FLYG - flyE; for (let i = 0; i <= 48; i += 4) { const q = BP(add(CB0, crm(RG, i / 48))); q[2] += dz; rT.push(tiles(q)); } }   // (v499 JM: restT is always the grounded coil (JA relaxes its hover path toward it), the chest at its grounded height)
    /* ---- the head's parts ---- */
    { const o0 = { d0: 0.55, glow: 0.3 + glw * 0.4 + thr * 0.6, g2: thr }, hw = [0.42, 0.58];
      put('skull', k, mm(Rhd, scl3(hsc)), hlag, 1, o0, hw);
      const J = [0.55, 0, -0.5], Rj = ry(jaw * 0.78); put('jaw', null, mm(Rhd, mm(scl3(hsc), Rj)), add(hlag, mv(Rhd, mul(sub(J, mv(Rj, J)), hsc))), 1, o0, hw);
      const jP = p => add(hlag, mv(Rhd, mul(add(J, mv(Rj, sub(p, J))), hsc)));
      for (const s of [1, -1]) { const O = [0, s * 1.06, -0.32], Rc = s > 0 ? I3 : MY, pv = mv(Rc, [1.6, 0, 0.1]), Rk = mm(axisR([0, 1, 0], jaw * 0.25), axisR([0, 0, 1], -s * jaw * 0.1));   // (the cheek plate lifts at its back as the jaw opens)
        put('cheek', null, mm(Rhd, mm(scl3(hsc), mm(Rk, Rc))), HPt(add(O, sub(pv, mv(Rk, pv)))), 1, o0, hw);
        piston('j' + s, HPt([0.1, s * 1.02, 0.05]), jP([1.8, s * 0.84, -0.82]), hz, 0.9 * hsc, o0, hw); }
      const tA = st.tA = (st.tA || 0) + dt * (0.6 + thr * 14 + jaw * 2); put('thr', null, mm(Rhd, mm(frameZ([1, 0, 0], [0, 0, 1]), mm(rz(tA), scl3(0.42 * hsc)))), HPt([1.05, 0, -0.42]), 1, { d0: 0.55, glow: 0.3 + thr * 1.5, g2: thr }, hw);
      // the horns (two great swept horns, smaller ones below; L4+ a middle pair) and the crest blades (articulated: they flare)
      const HR = [[[0.2, 0.55, 0.9], [-1, 0.3, 0.42], 4.3 + 0.5 * k], [[-0.05, 0.86, 0.1], [-1, 0.55, -0.12], 2.4 + 0.2 * k]]; if (k >= 2) HR.push([[0.35, 0.78, 0.55], [-1, 0.62, 0.15], 2.8 + 0.3 * k]);
      for (const [p, d, L] of HR) for (const s of [1, -1]) { const dd = norm(mv(Rhd, [d[0], s * d[1], d[2]])); put('horn', null, mm(frameZ(dd, hz), scl3(1.4 * hsc, 1.4 * hsc, L * hsc)), HPt([p[0], s * p[1], p[2]]), 1, { d0: 0.55, glow: 0.2 }, hw); }
      const fpS = f2(st, 'fpS', max(cl(num(S.facePlates, 0)), jaw * 0.6), 7, 0.6, dt, snap);
      for (const s of [1, -1]) { const R0 = mm(s > 0 ? I3 : MY, axisR([0, 0, 1], -s * 0.05 * fpS)); put('fshift', null, mm(Rhd, mm(scl3(hsc), R0)), HPt([-0.45 * fpS, s * (0.98 + 0.05 * fpS), 0.72 + 0.12 * fpS]), 1, o0, hw); }
      const crS = f2(st, 'crS', cl(num(S.crest, 0)), 5, 0.6, dt, snap), ncr = (lod ? 3 : 5) + 2 * (k - 1), fl = jaw * 0.3 + num(S.cry, 0) * 0.4 + crS * 0.55 + 0.04 * sin(t * 1.3) * lv;
      for (let i = 0; i < ncr; i++) { const u = ncr > 1 ? i / (ncr - 1) : 0.5, x = lerp(2.2, -0.9, u), z = 1.18 - 0.3 * u * u, L = (1.0 + 1.5 * sin(PI * min(1, 0.25 + u * 0.8))) * (1 + 0.08 * k), wv = (0.05 + 0.06 * mSpd + 0.05 * mach) * sin(t * (2.1 + 2 * mSpd) - i * 0.7) * lv - mAcc * 0.12 * u, fan = (i % 2 ? 1 : -1) * crS * 0.18 * u, dd = norm(mv(Rhd, [-0.75 - 0.3 * u - mAcc * 0.2, fan, 0.5 + 0.25 * (1 - u) + fl * (1 - u * 0.5) + wv]));   // (v496 JM: each blade flutters a beat after the one before, lies back on acceleration, fans with S.crest)
        put('crb', null, mm(frameZ(dd, mv(Rhd, [0, 1, 0])), scl3(hsc, 1.2 * hsc, L * hsc)), HPt([x, 0, z]), 1, { d0: 0.55, glow: 0.3 + thr * 0.5, g2: flow, noInk: 1 }, hw); }
      out.head = scrO(hlag, out.head || {}); const mo = HPt([5.4, 0, -0.62]), mo2 = add(mo, mul(mv(Rhd, mv(ry(jaw * 0.39), [1, 0, 0])), 3)), m0 = scr(mo), m1 = scr(mo2), ml = hypot(m1[0] - m0[0], m1[1] - m0[1]) || 1;
      out.mouth = { x: m0[0], y: m0[1], dx: (m1[0] - m0[0]) / ml, dy: (m1[1] - m0[1]) / ml }; const mt = tiles(mo); out.mouthT = { x: mt[0], y: mt[1], z: mt[2] };
      out.jaw = scrO(jP([3.5, 0, -0.9]), out.jaw || {}); out.throat = scrO(HPt([1.2, 0, -0.4]), out.throat || {});
      for (let s = 0; s < 2; s++) { const e = scr(HPt([3.2, s ? -0.88 : 0.88, 0.62])); out.eyes[s][0] = e[0]; out.eyes[s][1] = e[1]; } }
    /* ---- the wings ---- */
    const shN = WSH[S.wingShape] ? S.wingShape : 'rest', wMix = cl(num(S.wingMix, 1)), wSc = max(0.3, num(S.wScale, 1)), kL = 1 + 0.14 * (k - 1), beatG = cl(num(S.beat, 1)) * lv, kick = f2(st, 'kick', cl(num(S.wingKick, 0)), 9, 0.5, dt, snap);
    const shp = st.wshp || (st.wshp = new Float32Array(8 * 4)), WO = [0, 3, 1, 2, 4, 7, 5, 6];   // (the wings' order of unfolding: Seraphic, Abyssal, Horizon, Celestial)
    const cF = mv(Mb, [1, 0, 0]), upB = mv(Mb, [0, 0, 1]), Wph = st.wph || (st.wph = [0, 1.3, 2.1, 0.7]);
    for (let p = 0; p < 4; p++) Wph[p] += dt * TAU * PAIR[p].hz * (0.7 + 0.6 * flow * 0.4 + 0.5 * glw) * (0.6 + 0.4 * beatG);
    Wph[3] = Wph[0] - 0.95;   // (v496 JM: the Seraphic pair echoes the Celestial stroke a beat late)
    // (v496 JM) JA's stroke clocks (S.wPhase, rad) replace the model's own; the stroke: a fast downstroke (42%) and a slow recovery. With
    // S.wStroke the model draws the whole stroke; without it (JA's own stroke in wLift) the model's is phase-locked to JA's at 0.4 depth
    const hasPh = Array.isArray(S.wPhase), wStk = hasPh && num(S.wStroke, 0) > 0.5, SWq = f => (((f / TAU + 0.21) % 1) + 1) % 1, SW = f => { const q = SWq(f); return q < 0.42 ? cos(PI * q / 0.42) : -cos(PI * (q - 0.42) / 0.58); };   // (top at q 0, bottom at 0.42 = JA's lift trough at 0.21 of wPhase)
    const LSW = S.lanternSwing, lsB = LSW ? w2b([max(-1, min(1, num(LSW.x, 0))), max(-1, min(1, num(LSW.y, 0))), 0]) : null;
    // (v499 JM) in the world: each pair at its own sweep / dihedral (near and far wings differ in depth), and partly folded into solid masses
    // in ordinary poses ('rest'); a big attack's shape (beam, vortex, spread, contract...) opens them fully
    const wldK = S.wx != null ? 1 : 0, wFoldK = wldK * (1 - f1(st, 'wOpen', shN === 'rest' ? 0 : 1, 3, dt, snap));
    const lantAt = [], WP = st.WP || (st.WP = []); out.wTip.length = 8; out.wMid.length = 8; out.wRoot.length = 8; out.turb.length = 8;
    for (let w = 0; w < 8; w++) { const p = w >> 1, sg = w & 1 ? -1 : 1, PP = PAIR[p], sh = WSH[shN], ov = sh[4] && sh[4][p] ? sh[4][p] : null;
      const tg = [lerp(WSH.rest[0], ov && ov[0] ? ov[0] : sh[0], wMix), lerp(WSH.rest[1], sh[1] + (ov ? ov[1] : 0), wMix), lerp(WSH.rest[2], sh[2] + (ov ? ov[2] : 0), wMix), lerp(WSH.rest[3], sh[3], wMix)];
      const oi = [3, 2, 1, 0][p], wo = [0.68 + 0.055 * oi, 0.8 + 0.055 * oi], wE = evE([wo[0] + 0.03, wo[1] + 0.035]);   // (the pairs unfold in turn: Seraphic, Abyssal, Horizon, Celestial)
      const spT = cl(wingArr(S.wSpread, w, tg[0]) * wE), o4 = w * 4; for (let j = 0; j < 4; j++) { const v = j === 0 ? spT : tg[j]; shp[o4 + j] = snap ? v : lerp(shp[o4 + j], v, 1 - exp(-dt * (j ? 4 : 3.2))); }
      const spr = cl(shp[o4] - max(0, mAcc) * 0.12 * (p === 2 ? 0.5 : 1) + max(0, -mAcc) * 0.08) * lerp(1, [0.62, 0.7, 0.5, 0.55][p], wFoldK), swS = shp[o4 + 1] - wingArr(S.wSweep, w, 0) * 0.6 + max(0, mAcc) * 0.3 * [0.8, 1, 0.6, 0.5][p] + wldK * [0.3, 0.12, 0.5, 0.65][p], elS = shp[o4 + 2] + wingArr(S.wLift, w, 0) * 0.5 + wldK * [0.12, -0.04, -0.12, 0.18][p] + sg * bank * [0.1, 0.18, 0.12, 0.06][p] + mach * 0.04 * sin(t * 7 + w * 1.3), fanK = shp[o4 + 3] * (1 - 0.15 * max(0, mAcc));
      // its own beat: each pair its pace and size, each side a little out of step, small independent corrections
      const ba = beatG * wingArr(S.wBeat, w, 1) * PP.amp * (hasPh && !wStk ? 0.4 : 1), ph = hasPh ? num(S.wPhase[w], 0) : Wph[p] + (sg < 0 ? 0.32 : 0) + 0.25 * hold(t, 2.3 + p * 0.4, w * 1.7) * lv, adj = 0.06 * hold(t, 1.7 + p * 0.3, w * 3.1) * lv;
      const flap = SW(ph) * ba * 0.22 * spr, flap2 = SW(ph - 0.7) * ba * 0.3 * spr, flap3 = SW(ph - 1.3) * ba * 0.34 * spr;
      const sq = SWq(ph), sv = sq < 0.42 ? sin(PI * sq / 0.42) * 0.5 / 0.42 * 1.68 : -sin(PI * (sq - 0.42) / 0.58) * 0.5 / 0.58 * 1.68, lagV = Array.isArray(S.wLag) ? max(-1, min(1, num(S.wLag[w], 0))) : max(-1, min(1, sv)) * min(1, ba * (hasPh && !wStk ? 5 : 2)), upF = (sq > 0.42 ? sin(PI * (sq - 0.42) / 0.58) : 0) * 0.22 * min(1, ba * 2) * spr;   // (v496 JM: the stroke's velocity trails the feathers; they part-fold on the recovery)
      const A = j => lerp(PP.fd[j], PP.sp[j], spr);
      const hSw = A(0) + swS - kick * 0.15 + adj, hEl = A(1) + elS + flap + 0.25 * kick * (p === 3 ? 0 : 1), fSw = A(2) + swS * 1.1, fEl = A(3) + elS + flap2 - 0.2 * kick, nSw = A(4) + swS * 1.2, nEl = A(5) + elS + flap3 - 0.3 * kick + adj;
      const dirW = (sw, el) => mv(Mb, mv(Ml, [-sin(sw) * cos(el), sg * cos(sw) * cos(el), sin(el)]));
      const mp0 = add(add(LC, arch(sg, PP.a, 0.35)), [PP.bx, 0, 0]), o = PP.bx ? norm([-0.6, sg * 0.5, 0.4]) : archN(sg, PP.a), M0 = LP(add(mp0, mul(o, 0.55))), W0 = LP(add(mp0, mul(o, 1.55)));
      const Ls = PP.L.map(v => v * kL * wSc * (0.35 + 0.65 * wE)), dh = dirW(hSw, hEl), E = add(W0, mul(dh, Ls[0])), df = dirW(fSw, fEl), Wr = add(E, mul(df, Ls[1])), dn = dirW(nSw, nEl), Tp = add(Wr, mul(dn, Ls[2]));
      const trl0 = mv(Mb, mv(Ml, [PP.tr[0], sg * PP.tr[1], PP.tr[2]])), perp = d2 => { let v = sub(trl0, mul(d2, dot(trl0, d2))); if (len(v) < 0.05) v = sub(mul(upB, -1), mul(d2, -dot(upB, d2))); return norm(v); };
      const nOf = d2 => { let nW = norm(cross(d2, perp(d2))); if (dot(nW, cF) < 0) nW = mul(nW, -1); return nW; }, n0 = nOf(dh), wd0 = { d0: 0.62, g2: flow * 0.5 };
      const tl = cl(wingArr(S.tGlow, w, prs > [0, 2, 4, 6][p] + (sg < 0 ? 1 : 0) ? 1 : 0.0) + glw * 0.6 + sov * 0.4), tsp = st['ts' + w] = (st['ts' + w] || 0) + dt * (1.2 + 3.5 * pr8 + 2 * prK + 5 * glw + 3 * tl + 4 * kick) * wingArr(S.spin, w, 1) * sg * (p % 2 ? -1 : 1) * TAU * 0.5;
      // the mount, the turbine
      put('mount', null, mm(frameZ(dh, n0), scl3(1.25)), M0, 1, wd0, [0.6, 0.72]);
      put('mring', null, mm(frameZ(o, [1, 0, 0]), mm(rz(hSw * 2.2 * sg + (st['mr' + w] = (st['mr' + w] || 0) + dt * mach * 3 * sg)), scl3(1.25))), LP(add(mp0, mul(o, 0.25))), 1, { d0: 0.62, glow: 0.2 + mach * 0.4 }, [0.6, 0.72]);   // (v496 JM: the mount's hydraulic ring turns as the wing sweeps)
      const Rt = frameZ(n0, dh), tR = (2.0 + 0.15 * k) * (p === 3 ? 0.78 : p === 2 ? 0.88 : 1), tw = [0.62, 0.74];
      put('thouse', k, mm(Rt, scl3(tR)), W0, 1, { d0: 0.62, glow: 0.2 + tl * 0.5, g2: flow * 0.5 }, tw);
      put('trotor', null, mm(Rt, mm(rz(tsp), scl3(tR))), add(W0, mul(n0, 0.05 * tR)), 1, { d0: 0.62, glow: tl * 0.3 }, tw);
      put('tcore', null, mm(Rt, mm(rz(-tsp * 0.3), scl3(tR))), add(W0, mul(n0, 0.12 * tR)), 1, { d0: 0.64, glow: 0.7 + 0.15 * k + tl * 1.4 + glw * 0.5, g2: 0.6 + tl, kind: 0 }, tw);
      { const o2 = out.turb[w] || (out.turb[w] = {}); scrO(W0, o2); o2.r = tR * K; o2.ang = tsp; o2.lit = tl; }
      // the bones, the joints, the pistons
      const bF = d2 => { const nW = nOf(d2); return [nW, cross(d2, nW)]; };
      const bone = (a, d2, L2) => { const [bx, by] = bF(d2); put('wbone', k, colsR(mul(bx, 1.6), mul(by, 1.6), mul(d2, L2)), a, 1, { d0: 0.62, g2: 0.5 + flow * 0.7, glow: 0.25 + 0.1 * k + glw * 0.3 }, wo); };
      bone(W0, dh, Ls[0]); bone(E, df, Ls[1]); bone(Wr, dn, Ls[2] * 0.72);
      put('wjoint', null, mm(BR(I3), scl3(1.25)), E, 1, wd0, wo); put('wjoint', null, mm(BR(I3), scl3(1.05)), Wr, 1, wd0, wo);
      const PS = [[add(W0, mul(dh, Ls[0] * 0.3)), add(E, mul(df, Ls[1] * 0.28))], [add(E, mul(df, Ls[1] * 0.62)), add(Wr, mul(dn, Ls[2] * 0.2))]]; if (p === 2 || k >= 3) PS.push([add(W0, mul(dh, Ls[0] * 0.55)), add(E, mul(df, Ls[1] * 0.12))]);
      PS.forEach(([a3, b3], pi) => piston('w' + w + pi, add(a3, mul(n0, 0.65)), add(b3, mul(n0, 0.65)), upB, 1.25, wd0, wo));
      // the feather-blades in rows along the three bones, fanned from the trailing edge toward the tip, each on its spring
      const bfS = st['bf' + w] || (st['bf' + w] = new Float32Array(96)), bvS = st['bv' + w] || (st['bv' + w] = new Float32Array(96)), drive = flap * 1.4 + kick * 0.6 + yrs * 0.04 * sg - flyV * 0.003 + max(0, mAcc) * 0.2 - max(0, -mAcc) * 0.05 + mTrn * 0.06 * sg + mach * 0.06 * sin(t * 9 + w) + lagV * 0.25 * spr, twist = wingArr(S.wTwist, w, 0) * 0.6;
      // (v496 JM) feather articulation: per-wing rotation (fRot), folding together (fFold), curvature (fCurl, plus each blade's own spring), softness (fLag)
      const fR = f1(st, 'fR' + w, wingArr(S.fRot, w, 0), 5, dt, snap), fF = f1(st, 'fF' + w, cl(wingArr(S.fFold, w, 0)), 4, dt, snap), fC = f1(st, 'fC' + w, wingArr(S.fCurl, w, 0) + mAcc * 0.35 + abs(lagV) * 0.4, 4, dt, snap), fLg = max(0.3, wingArr(S.fLag, w, 1)), kS = 1 / (fLg * fLg), kD = 1 / fLg, CURL = [0.05, 0.03, -0.02, 0.06][p];
      const L0 = Ls[0], L1 = Ls[1], L2 = Ls[2], LT = L0 + L1 + L2, onB = s0 => { const d0 = s0 * LT; return d0 < L0 ? [add(W0, mul(dh, d0)), dh] : d0 < L0 + L1 ? [add(E, mul(df, d0 - L0)), df] : [add(Wr, mul(dn, min(L2, d0 - L0 - L1))), dn]; };
      let jj = 0, tipP = Tp; const fold = min(1, max(1 - spr, fF) + upF);
      for (const [nm, cnt, s0, s1, Lf, fan0, fan1, off, wd] of ROWS[p]) { if (!cnt[k]) continue; const nC = max(2, round(cnt[k] * (lod ? 0.62 : 1)) - (low && nm === 'fb' ? 1 : 0));
        for (let i = 0; i < nC; i++) { const u = nC > 1 ? i / (nC - 1) : 0, sp0 = lerp(s0, s1, u), [P0, bd] = onB(lerp(sp0, s0 + (sp0 - s0) * 0.7, fold)), trl = perp(bd), nW = nOf(bd);
          const fan = lerp(lerp(fan0, fan1, pow(u, 1.2)) * fanK, 0.12 + 0.9 * u, fold * 0.85), bdir = norm(add(mul(trl, cos(fan)), mul(bd, sin(fan))));
          const j = jj++; if (j < 96) { if (dt > 0) { bvS[j] += ((drive * (0.5 + u) - bfS[j]) * (50 + 25 * hash(j + w * 9)) * kS - bvS[j] * (6 + 3 * u) * kD) * dt; bfS[j] += bvS[j] * dt; } else if (snap) { bfS[j] = 0; bvS[j] = 0; } }
          const wide = norm(cross(bdir, nW)), Rb = axisR(wide, (j < 96 ? bfS[j] : 0) + 0.03 * sin(t * 1.7 + j + w) * lv), zA0 = mv(Rb, bdir), hv = hash(j * 1.73 + w * 5.1), Rtw = axisR(zA0, (twist + fR * 0.55) * (0.4 + 0.6 * u) + (hv - 0.5) * 0.08), zA = zA0, xA = mv(Rtw, mv(Rb, nW)), yA = cross(zA, xA);
          const Lb = Lf(u) * kL * wSc * (0.4 + 0.6 * wE) * (nm === 'fc' ? (p === 2 ? 1.1 : 1) * (1 + 0.12 * (k - 1)) : 1) * (0.93 + 0.14 * hv), cr = nm === 'fc', bdv = cr ? 0 : max(-0.1, min(0.12, (CURL + (hv - 0.5) * 0.05 + fC * 0.07 + (j < 96 ? bvS[j] : 0) * 0.006) * (0.4 + u)));   // (the tip's sideways deflection as a share of the blade's length: subtle, clamped)
          put(nm, null, colsR(mul(xA, cr ? 1.5 : 1.4), mul(yA, wd * (0.85 + 0.15 * sin(PI * u)) * (cr ? 0.5 : 1)), mul(zA, Lb)), add(add(P0, mul(nW, off)), mul(trl, off > 0.3 ? 0.9 : 0)), 1, { bd: bdv * Lb / 1.4, d0: 0.64 + 0.002 * j, g2: 0.35 + flow * (0.5 + 0.6 * glw) + sov * 0.5 + 0.1 * k, kind: u, glow: cr ? 0.75 + 0.25 * k + glw * 0.6 + tl * 0.3 + sov * 0.4 : 0.15 + glw * 0.25 + 0.08 * (k - 1), noInk: 1, alpha: dis > 0.02 ? 0.985 : 1 }, [wo[0] + 0.04 * u, wo[1]]);
          if (nm === 'fl' && i === nC - 1) tipP = add(P0, mul(zA, Lb)); } }
      out.wTip[w] = scrO(tipP, out.wTip[w] || {}); out.wMid[w] = scrO(E, out.wMid[w] || {}); out.wRoot[w] = scrO(W0, out.wRoot[w] || {});
      lantAt[w] = [add(E, mul(bF(df)[1], -0.5)), add(Wr, mul(bF(dn)[1], -0.5))]; WP[w] = [M0, W0, E, Wr, Tp];
    }
    /* ---- (v496 JM) charge: water pulses run from the reactor along the spine / the wing bones toward the named emitter ---- */
    { const chV = f1(st, 'chV', cl(num(S.charge, 0)), 6, dt, snap), chL = f1(st, 'chL', cl(num(S.chargeLevel, num(S.charge, 0) > 0 ? 1 : 0)), 5, dt, snap), to = S.chargeTo || 'mouth';
      out.chargeFront = out.chargeFront || { x: 0, y: 0 }; out.chargeT = chV * chL;
      if (chL > 0.02 && chV > 0.01 && !spec) { const paths = [], mo = HPt([5.4, 0, -0.62]);
        if (to === 'mouth' || to === 'all') { const P = [RCP]; for (let i = neckN; i >= 0; i -= 2) P.push(SP[i]); P.push(mo); paths.push([P, 6, 1.0]); }
        if (to === 'tail' || to === 'all') { const P = [RCP]; for (let i = neckN + 1; i < SP.length; i += 6) P.push(SP[i]); paths.push([P, 6, 0.8]); }
        if (to === 'wings' || to === 'turbines' || to === 'all') for (let w = 0; w < 8; w++) if (WP[w]) paths.push([to === 'turbines' ? [RCP, WP[w][0], WP[w][1]] : [RCP, WP[w][0], WP[w][1], WP[w][2], WP[w][3], WP[w][4]], to === 'turbines' ? 2 : 3, 0.75]);
        paths.forEach(([P, nb, sc], pi) => { const C = cumL(P), Lt = C[C.length - 1], si = { i: 0 };
          for (let j = 0; j <= nb; j++) { const f = j === nb ? 1 : ((t * 1.7 + j / nb + pi * 0.13) % 1), uu = f * chV, s0 = uu * Lt, q = samp(P, C, s0, { i: 0 }), q2 = samp(P, C, min(Lt, s0 + 0.3), { i: 0 }), dd = norm(sub(q2, q));
            const front = j === nb, g = (front ? 1.6 : 0.6 + 0.8 * f) * chL; put('bead', null, mm(frameZ(dd, upB), scl3(sc * (front ? 1.3 : 1), sc * (front ? 1.3 : 1), sc * (1 + 1.5 * chL))), q, 1, { d0: 0.9, glow: g, alpha: 0.95, noInk: 1 }, null);
            if (front && pi === 0) scrO(q, out.chargeFront); } }); } }
    /* ---- the lanterns: hung on chains from the laurel and the wings, swinging on springs (driven by how their hook moves) ---- */
    const nLp = NLAN[k], lg = cl(num(S.lanternGlow, 0.5)), lsq = num(S.lanternSeq, 0), nL = nLp * 2; let li = 0; out.lant.length = nL;
    for (let pI = 0; pI < nLp; pI++) for (const sg of [1, -1]) { const LD = LANT[pI]; let hook;
      if (LD.t === 'l') hook = LP(add(LC, arch(sg, LD.a, -0.3))); else { const w = LD.p * 2 + (sg > 0 ? 0 : 1); hook = lantAt[w][LD.j - 1]; }
      const ls = st['l' + li] || (st['l' + li] = { x: 0, y: 0, vx: 0, vy: 0, px: null }), chL = (LD.t === 'l' ? 2.8 : 3.8) * (1 + 0.1 * (k - 1));
      if (dt > 0 && ls.px) { const vx = (hook[0] - ls.px[0]) / dt, vy = (hook[1] - ls.px[1]) / dt, ax = ls.pv ? (vx - ls.pv[0]) / dt : 0, ay = ls.pv ? (vy - ls.pv[1]) / dt : 0; ls.pv = [vx, vy];
        ls.vx += (-ls.x * 18 / chL - ax * 0.012 - mAcc * 2.6 * (lsB ? 0.4 : 1) - (lsB ? lsB[0] * 2.6 : 0) - ls.vx * 1.6) * dt; ls.vy += (-ls.y * 18 / chL - ay * 0.012 + mTrn * 2.2 * (lsB ? 0.4 : 1) - (lsB ? lsB[1] * 2.6 : 0) - ls.vy * 1.6) * dt; ls.x = max(-0.9, min(0.9, ls.x + ls.vx * dt)); ls.y = max(-0.9, min(0.9, ls.y + ls.vy * dt)); } else if (snap) { ls.x = ls.y = ls.vx = ls.vy = 0; ls.pv = null; }
      ls.px = hook; const sx2 = ls.x + 0.06 * sin(t * 1.1 + li) * lv, sy2 = ls.y + 0.05 * sin(t * 0.83 + li * 1.7) * lv, dn = norm([sx2, sy2, -1]), bot = add(hook, mul(dn, chL)), Rl = frameZ(mul(dn, -1), [1, 0, 0]);
      const nk = lod ? 2 : 4; for (let i = 0; i < nk; i++) { const pp = add(hook, mul(dn, (i + 0.5) / nk * chL)); put('link', null, mm(frameZ(dn, [1, 0, 0]), mm(rz(i % 2 ? PI / 2 : 0), scl3(1, 1, chL / nk / 0.3 * 0.9))), pp, 1, { d0: 0.76, glow: 0.1 }, [0.88, 1]); }
      const seqG = lsq > 0 ? sstep(li / nL - 0.05, li / nL + 0.15, lsq * 1.1) : 0, g = max(lg, seqG) * (0.85 + 0.15 * sin(t * 2.1 + li * 1.3)) + glw * 0.5 + num(S.lanternBeam, 0) * 0.8;
      put('lfrm', k, mm(Rl, scl3(1.55)), bot, 1, { d0: 0.76, glow: 0.2 + g * 0.3 }, [0.88, 1]);
      put('lcry', null, mm(Rl, mm(rz(t * 0.4 + li), scl3(1.55))), bot, 1, { d0: 0.78, glow: 0.3 + g * 1.4, g2: g, kind: li }, [0.88, 1]);
      const lo2 = out.lant[li] || (out.lant[li] = {}); scrO(add(bot, mul(dn, 1.35)), lo2); lo2.g = g; li++; }
    out.lanterns = out.lant;
    out.bb = out.bb || [0, 0, 0, 0];
    return out;
    /* (v496 JM) a telescoping piston from a to b: the cylinder fixed at a, the rod from b sliding in it (their lengths from the first pose:
       stretching shows more rod, closing hides it) */
    function piston(key, a, b, upH, rr, op, ord) { const d = sub(b, a), D = len(d) || 1e-3, dn = mul(d, 1 / D), PR = st.pist || (st.pist = {}); let L0 = PR[key]; if (L0 == null || snap) L0 = PR[key] = D;
      const Lc = L0 * 0.58, Lr = L0 * 0.58, R = frameZ(dn, upH); put('wpc', null, mm(R, scl3(rr, rr, min(Lc, D))), a, 1, op, ord); put('wpr', null, mm(frameZ(mul(dn, -1), upH), scl3(rr, rr, min(Lr, D))), b, 1, op, ord); }
  }
  const angD = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };

  /* ================= drawing ================= */
  const POOL = [], ITEMS = [], TRANS = []; let NP = 0;
  const item = () => { const g = POOL[NP] || (POOL[NP] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); NP++; return g; };
  const STATS = { ms: 0, n: 0, items: 0, W: 0, H: 0, calls: 0, tris: 0, passes: 0, batches: 0 }, RES = { k: 1 };
  const PXB = [[0.6e6, 0.42e6, 0.3e6, 0.3e6], [0.42e6, 0.3e6, 0.2e6, 0.2e6], [0.35e6, 0.25e6, 0.18e6, 0.18e6]];
  const hq = () => { if (lowFx()) return false; try { return typeof GQ === 'undefined' || !GQ.level || GQ.level() === 0; } catch (e) { return true; } };
  const budget = j => (j === 2 ? 0.7e6 : 1e12);   // (v498 JM: no pixel budget in fights, as Belial: the serpent's image at the same resolution as the screen (GLCAP and the quality's animaK still apply); v496's caps (0.2-0.42 Mpx at Balanced/Performance) rendered it below screen resolution: the pixelation)
  const OCC = new Float32Array(48);
  /* one GL image of a group of items laid on the canvas (box in canvas units) */
  function blit(c, items, box, Sv0, bud, opts, comp) {
    let [rx0, ry0, rx1, ry1] = box; const vb = visBox(c); if (vb) { rx0 = max(rx0, vb[0]); ry0 = max(ry0, vb[1]); rx1 = min(rx1, vb[2]); ry1 = min(ry1, vb[3]); } if (!(rx1 > rx0 + 1 && ry1 > ry0 + 1) || !items.length) return true;
    const m = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !flag('__JM_GLHQ'), dev = (m ? max(0.25, hypot(m.a, m.b)) : 1) * (soft ? 0.5 : RES.k) * (typeof GQ !== 'undefined' && GQ.animaK ? GQ.animaK() : 1) * (opts.res || 1);
    const bw = rx1 - rx0, bh = ry1 - ry0; let W = ceil(bw * dev), H = ceil(bh * dev); const scl = min(1, GLCAP / max(W, H)); W = max(2, ceil(W * scl)); H = max(2, ceil(H * scl));
    if (W * H > bud) { const q = sqrt(bud / (W * H)); W = max(2, ceil(W * q)); H = max(2, ceil(H * q)); }
    const x = Sv0.X, y = Sv0.Y, kk = Sv0.kk; const Sv = Object.assign({}, Sv0.base, { cl: Sv0.cl ? Sv0.cl(bw, bh, rx0, ry0) : [2 * kk / bw, 2 * (x - rx0) / bw - 1, -2 * kk / bh, 1 - 2 * (y - ry0) / bh], outline: Sv0.base.outline ? max(0.6, 0.7 * (W / bw)) : 0 });
    const alp0 = min(1, opts.alpha == null ? 1 : opts.alpha), blA = opts.bloom && alp0 > 0.004 ? alp0 * opts.bloom : 0, blB = blA > 0.01 && bloom(c, items, Sv, W, H, rx0, ry0, bw, bh, blA);
    const cvs = GLM.render(W, H, Sv, items); if (!cvs) return false; STATS.passes++; STATS.calls += GLM.stats ? GLM.stats.calls : 0; STATS.tris += GLM.stats ? round(GLM.stats.tris) : 0; STATS.W = W; STATS.H = H;
    const alp = opts.alpha == null ? 1 : opts.alpha; if (alp > 0.004) { c.save(); c.globalAlpha = min(1, alp); if (comp) c.globalCompositeOperation = comp; c.drawImage(cvs, 0, 0, W, H, rx0, ry0, bw, bh); c.restore(); if (blB) bloomDraw(c, blB, blA); } return true;
  }
  /* the soft bloom: the bright parts alone (the nucleus, the turbines' cores, the lanterns, the crystal feathers, the reactor's water) rendered
     again small (1/6), blurred, laid over the body with 'screen' (a close glow, a wide haze). Not under lowFx or for the spectral form. */
  let BLC = null, BLX = null, BL2 = null, BL2X = null; const BRI = [];
  function bloom(c, items, Sv, W, H, x0, y0, bw, bh, a) {
    try { if (!(a > 0.01) || typeof document === 'undefined') return null; BRI.length = 0; for (const g of items) if (g.br) BRI.push(g); if (!BRI.length) return null;
      if (!BLC) { BLC = document.createElement('canvas'); BLX = BLC.getContext('2d'); BL2 = document.createElement('canvas'); BL2X = BL2.getContext('2d'); if (!BLX || !BL2X) { BLC = null; return null; } }
      const w = max(8, ceil(W / 6)), h = max(8, ceil(H / 6)), cv2 = GLM.render(w, h, Object.assign({}, Sv, { outline: 0 }), BRI); if (!cv2) return null; STATS.calls += GLM.stats ? GLM.stats.calls : 0; STATS.tris += GLM.stats ? round(GLM.stats.tris) : 0;
      const pd = 6, cw = w + pd * 2, ch = h + pd * 2; if (BLC.width !== cw || BLC.height !== ch) { BLC.width = cw; BLC.height = ch; }
      const g = BLX; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, cw, ch); g.imageSmoothingEnabled = true;
      g.filter = 'blur(1.5px)'; g.drawImage(cv2, 0, 0, w, h, pd, pd, w, h); g.filter = 'none';
      const w2 = ceil(cw / 3), h2 = ceil(ch / 3); if (BL2.width !== w2 || BL2.height !== h2) { BL2.width = w2; BL2.height = h2; }
      BL2X.setTransform(1, 0, 0, 1, 0, 0); BL2X.clearRect(0, 0, w2, h2); BL2X.imageSmoothingEnabled = true; BL2X.filter = 'blur(1.2px)'; BL2X.drawImage(BLC, 0, 0, cw, ch, 0, 0, w2, h2); BL2X.filter = 'none';
      const sx = bw / w, sy = bh / h, P = BLP; P.x = x0 - pd * sx; P.y = y0 - pd * sy; P.w = cw * sx; P.h = ch * sy; P.cw = cw; P.ch = ch; P.w2 = w2; P.h2 = h2; return P;
    } catch (e) { return null; }
  }
  const BLP = {};
  function bloomDraw(c, P, a) { c.save(); c.imageSmoothingEnabled = true;
    c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.5 * a; c.drawImage(BLC, 0, 0, P.cw, P.ch, P.x, P.y, P.w, P.h); c.globalAlpha = 0.7 * a; c.drawImage(BL2, 0, 0, P.w2, P.h2, P.x, P.y, P.w, P.h);
    c.restore(); }
  /* (batching: the parts drawn many times a frame (vertebrae, gears, blades, links, bones, pistons, horns, crest blades...) are merged per
     mesh into one dynamic mesh each frame (their vertices posed on the CPU): one draw call per mesh instead of one per copy. A vertebra's
     conduit vertices carry its index (aux + i), so the water's flow runs along the whole body in one draw) */
  const BRT = new Set(['fc', 'tcore', 'rnuc', 'rcore', 'rshell', 'rpath', 'lcry', 'rfrag', 'ttip']);
  const NOB = new Set(['laurel', 'skull', 'jaw', 'rcore', 'rshell', 'rnuc', 'rpath', 'rring', 'tcore', 'lcry', 'thr']), BQ = new Map(), BM = new Map(), BL = [];
  function batchMesh(L) { let q = BM.get(L.src); if (!q) BM.set(L.src, q = [null, null, null, null]); let bm = q[L.slot]; if (bm && bm.cap >= L.n) return bm;
    if (bm) { OWN.delete(bm); if (typeof GLM !== 'undefined' && GLM.free) GLM.free(bm); }
    const s0 = L.src, nv = s0.nv, ni = s0.idx.length, cap = ceil(L.n * 1.25) + 2, tot = nv * cap, idx = tot > 65535 ? new Uint32Array(ni * cap) : new Uint16Array(ni * cap), att = new Float32Array(tot * 3), ins = !!L.ins;
    for (let c = 0; c < cap; c++) { att.set(s0.att, c * nv * 3); if (ins) for (let v = 0; v < nv; v++) { const o = (c * nv + v) * 3; if (round(att[o]) === CH) att[o + 2] += c; } for (let i = 0; i < ni; i++) idx[c * ni + i] = s0.idx[i] + c * nv; }
    bm = q[L.slot] = { pos: new Float32Array(tot * 3), nrm: new Float32Array(tot * 3), att, idx, nv: tot, ntri: ni * cap / 3, gl: null, cap }; OWN.add(bm); return bm; }
  function fillBatch(bm, L) { const s0 = L.src, nv = s0.nv, P = s0.pos, N = s0.nrm, BPo = bm.pos, BNo = bm.nrm; let o = 0;
    for (let e = 0; e < L.n; e++) { const E = L.E[e], R = E.R, T = E.T, tq = E.tp - 1, bd = E.bd; for (let v = 0, i3 = 0; v < nv; v++, i3 += 3) { let x = P[i3], y = P[i3 + 1]; const z = P[i3 + 2], a = N[i3], b = N[i3 + 1], c = N[i3 + 2];
      if (tq) { const f = 1 + tq * (z < 0 ? 0 : z > 1.2 ? 1.2 : z); x *= f; y *= f; } if (bd) x += bd * z * z;   // (v496 JM: taper toward the next part; a blade's curvature)
      BPo[o] = R[0] * x + R[1] * y + R[2] * z + T[0]; BPo[o + 1] = R[3] * x + R[4] * y + R[5] * z + T[1]; BPo[o + 2] = R[6] * x + R[7] * y + R[8] * z + T[2];
      BNo[o] = R[0] * a + R[1] * b + R[2] * c; BNo[o + 1] = R[3] * a + R[4] * b + R[5] * c; BNo[o + 2] = R[6] * a + R[7] * b + R[8] * c; o += 3; } }
    if (L.n < bm.cap) BPo.fill(0, o);   // (unused copies collapse to a point)
    if (bm.gl && GLM.touchGeo) GLM.touchGeo(bm); }
  /* render the posed parts; spec: the spectral water-glass serpent */
  function pass(c, S, x, y, size, opts, spec) {
    if (NOGL) return null; opts = opts || {};
    const tf0 = c.getTransform ? c.getTransform() : null, dpx = size * (tf0 ? hypot(tf0.a, tf0.b) : 1), hqN = hq(), st0 = S._jm || null; let lod = opts.lod != null ? !!opts.lod : spec ? true : !opts.full && !hqN && dpx < LODPX;
    if (opts.lod == null && !spec && !opts.full && st0) { if (st0.lodSel != null && st0.lodHq === hqN) lod = st0.lodSel; else { st0.lodSel = lod; st0.lodHq = hqN; } }
    if (!ensure(lod) && !(data(!lod).ready)) return null; const DS = data(lod).ready ? data(lod) : data(!lod), lodM = DS === DL;
    try {
      const M = DS.M, k = kOf(S), K = unitOf(size, k), kk = K / WS, sw = WS, dis = cl(num(S.dissolve, 0)), low = !!(S.lowFx || lowFx() || opts.low), fxS = spec ? 1 : 0, fadeS = cl(num(opts.fade, 0));
      ITEMS.length = 0; TRANS.length = 0; NP = 0; for (const L of BL) L.n = 0; BL.length = 0; const BX = [[1e9, 1e9, -1e9, -1e9], [1e9, 1e9, -1e9, -1e9]];
      const HID = opts.hide ? new Set(opts.hide) : null, MIDM = lodM && !low && D && D.ready ? D.M : null; let yawC = 0, ent = 1, lifC = 0;   // (v499 JM: MIDM, the fight detail: the full meshes for the parts where detail pays most (dorsal plates, head, wing mounts); lowFx unchanged)
      const put = (nm, ix, R, T, sc, op, ordW) => {
        if (HID && HID.has(nm)) return null; let mesh = MIDM && MID.has(nm) ? MIDM[nm] || M[nm] : M[nm]; if (!mesh) return null; if (ix != null) mesh = mesh[ix]; if (!mesh) return null;
        sc = sc || 1; let ga = 0, al = op.alpha == null ? 1 : op.alpha;
        // (the summoning: each part gathers out of the water column at its turn, turning, small, glowing)
        if (ent < 0.999 && ordW) { const a = sstep(ordW[0], ordW[1], ent); if (a < 0.02) return null; const dir = sub(T, [0, 0, ZL * 0.6 + lifC]), ax = norm([hash(T[0] * 3.1 + T[2]) - 0.5, hash(T[1] * 5.7 + 1) - 0.5, 0.7]);
          T = add(T, add(mul(dir, -(1 - a) * 0.55), [0, 0, (1 - a) * 3])); R = mm(axisR(ax, (1 - a) * 1.6), R); sc *= 0.35 + 0.65 * a; ga = (1 - a) * 2.6; }
        const Rm = mm(rz(yawC), R), Tw = mv(rz(yawC), T), z = sw * sc, d0 = op.d0 != null ? op.d0 : 0.4, dd = dis > 0 ? cl((dis - d0 * 0.75) / 0.3) : 0, grp = op.grp || 0, spl = max(dd, fxS ? fadeS : 0), aF = fxS ? min(al, 0.99) : al;
        if (dd >= 0.999 && !fxS) return null;
        let g = null;
        if (!NOB.has(nm) && mesh.nv <= 4000 && !opts.noBatch) { const slot = grp * 2 + (aF < 0.995 ? 1 : 0); let q = BQ.get(mesh); if (!q) BQ.set(mesh, q = [null, null, null, null]); const L = q[slot] || (q[slot] = { src: mesh, n: 0, E: [], nm, slot, br: BRT.has(nm), ins: nm.slice(0, 2) === 'vc' });
          if (!L.n) { L.gl = 0; L.g2 = 0; L.sp = 0; L.kind = op.kind || 0; L.al = 1; L.ink = true; L.dz = 0; BL.push(L); }
          const e = L.E[L.n] || (L.E[L.n] = { R: new Float64Array(9), T: new Float64Array(3), tp: 1, bd: 0 }); L.n++; for (let i = 0; i < 9; i++) e.R[i] = Rm[i] * sc; e.T[0] = Tw[0]; e.T[1] = Tw[1]; e.T[2] = Tw[2]; e.tp = op.tp == null ? 1 : op.tp; e.bd = op.bd || 0;
          L.gl = max(L.gl, (op.glow || 0) + ga); L.g2 = max(L.g2, op.g2 || 0); L.sp += spl; L.al = min(L.al, aF); L.ink = L.ink && !op.noInk; L.dz += Tw[0] * PDW[0] + Tw[1] * PDW[1] + Tw[2] * PDW[2]; }
        else { g = item(); for (let i = 0; i < 3; i++) { g.R0[i] = Rm[i * 3] * z; g.R1[i] = Rm[i * 3 + 1] * z; g.R2[i] = Rm[i * 3 + 2] * z; g.T[i] = Tw[i] * sw; }
          g.mesh = mesh; g.br = BRT.has(nm); g.glow = (op.glow || 0) + ga; g.glow2 = op.g2 || 0; g.spill = spl; g.kind = op.kind || 0; g.wear = 0; g.fx = fxS; g.first = 0; g.cnt = 0; g.sd = null;
          g.alpha = aF; g.outline = !op.noInk && !(g.spill > 0.001) && !fxS && al > 0.995 && (!lodM || OUTL.has(nm)); g.grp = grp; (g.alpha < 0.995 ? TRANS : ITEMS).push(g); }
        if (mesh.bs) { const bs = mesh.bs, c3 = add(T, mv(R, mul(bs, sc))), skk = max(hypot(R[0], R[3], R[6]), hypot(R[1], R[4], R[7]), hypot(R[2], R[5], R[8])), w = mv(rz(yawC), c3), rr = (bs[3] * sc * skk * 1.03 + 0.05) * K, X = x + w[0] * K, Y = y + (w[1] * SE - w[2] * CE) * K, B2 = BX[grp];
          if (X - rr < B2[0]) B2[0] = X - rr; if (X + rr > B2[2]) B2[2] = X + rr; if (Y - rr < B2[1]) B2[1] = Y - rr; if (Y + rr > B2[3]) B2[3] = Y + rr; }
        return g; };
      const st1 = S._jm; yawC = st1 && st1.yaw != null ? st1.yaw : 0; ent = cl(num(S.enter, 1));
      let first = true; const put2 = (nm, ix, R, T, sc, op, ordW) => { if (first) { first = false; yawC = S._jm && S._jm.yaw != null ? S._jm.yaw : yawC; lifC = S._jm && S._jm.fly != null ? S._jm.fly - ZL : 0; } return put(nm, ix, R, T, sc, op, ordW); };
      const out = solve0(S, x, y, size, opts, put2, spec, lodM); out.lod = lodM;
      for (const L of BL) { const bm = batchMesh(L); fillBatch(bm, L); const g = item(); g.R0[0] = sw; g.R0[1] = 0; g.R0[2] = 0; g.R1[0] = 0; g.R1[1] = sw; g.R1[2] = 0; g.R2[0] = 0; g.R2[1] = 0; g.R2[2] = sw; g.T[0] = g.T[1] = g.T[2] = 0;
        g.mesh = bm; g.br = L.br; g.cnt = L.n * L.src.idx.length; g.first = 0; g.glow = L.gl; g.glow2 = L.g2; g.spill = L.sp / L.n; g.kind = L.kind; g.wear = 0; g.fx = fxS; g.alpha = L.al; g.sd = L.dz / L.n * sw;
        g.outline = L.ink && !(g.spill > 0.001) && !fxS && L.al > 0.995 && (!lodM || OUTL.has(L.nm)); g.grp = L.slot >> 1; (g.alpha < 0.995 ? TRANS : ITEMS).push(g); L.n = 0; }
      BL.length = 0;
      if (!(ITEMS.length + TRANS.length)) return out;
      const B0 = BX[0], ITB = [], ITF = []; let fx0 = 1e9, fy0 = 1e9, fx1 = -1e9, fy1 = -1e9;
      ITEMS.sort((a, b) => a.mesh.nv - b.mesh.nv); const dzOf = g => (g.sd != null ? g.sd : g.T[0] * PDW[0] + g.T[1] * PDW[1] + g.T[2] * PDW[2]); TRANS.sort((a, b) => dzOf(a) - dzOf(b));
      for (const g of ITEMS.concat(TRANS)) (g.grp ? ITF : ITB).push(g);
      if (BX[1][2] > BX[1][0]) { const b1 = BX[1]; if (b1[0] >= B0[0] - 4 && b1[2] <= B0[2] + 4 && b1[1] >= B0[1] - 4 && b1[3] <= B0[3] + 4) { for (const g of ITF) ITB.push(g); ITF.length = 0; } else { fx0 = b1[0]; fy0 = b1[1]; fx1 = b1[2]; fy1 = b1[3]; } }
      // the occluders: the chest, the reactor, the head, spheres along the lower body
      let no = 0; const oc = (p, r) => { if (no >= 12 || !p) return; const w = mv(rz(yawC), p); OCC[no * 4] = w[0] * sw; OCC[no * 4 + 1] = w[1] * sw; OCC[no * 4 + 2] = w[2] * sw; OCC[no * 4 + 3] = r * sw; no++; };
      if (!low && !fxS && st1 && st1.occ) for (const s of st1.occ) oc(s, s[3]);
      const base = { px: PXW, py: PYW, pd: PDW, v: PDW, lk: LW, ls: SBW, lr: RIMW, up: UPW, low, rim: RIMC, amb: AMBC, t: nowMs() / 1000 % 1000, keep: 2, outline: opts.ink === false || low || fxS ? 0 : 1, outlineCol: OUTC, outlineBias: 0.0025, clip: null, occ: no ? OCC : null, nocc: no };
      const Sv0 = { X: x, Y: y, kk, base }, t0 = nowMs(); STATS.passes = 0; STATS.calls = 0; STATS.tris = 0;
      const comp = fxS ? (opts.comp || 'lighter') : null, blm = low || fxS || opts.bloom === false || flag('__JM_NOBLOOM') ? 0 : num(opts.bloom, 1);
      if (ITB.length) { const b = BX[0]; if (!blit(c, ITB, [floor(b[0]) - 3, floor(b[1]) - 3, ceil(b[2]) + 3, ceil(b[3]) + 3], Sv0, budget(fxS ? 2 : 0), Object.assign({}, opts, { alpha: (opts.alpha == null ? 1 : opts.alpha) * (S.alpha == null ? 1 : cl(S.alpha)), bloom: blm }), comp)) return null; }
      if (ITF.length) { Sv0.base = Object.assign({}, base, { occ: null, nocc: 0 }); blit(c, ITF, [floor(fx0) - 3, floor(fy0) - 3, ceil(fx1) + 3, ceil(fy1) + 3], Sv0, budget(1), Object.assign({}, opts, { alpha: (opts.alpha == null ? 1 : opts.alpha) * (S.alpha == null ? 1 : cl(S.alpha)), bloom: blm }), comp); }
      STATS.ms = STATS.ms * 0.9 + (nowMs() - t0) * 0.1; STATS.n++; if (!GLM.soft && STATS.n > 20) RES.k = STATS.ms > 7 ? max(0.6, RES.k - 0.02) : STATS.ms < 3.5 ? min(1, RES.k + 0.01) : RES.k; STATS.items = ITEMS.length + TRANS.length; STATS.batches = ITEMS.reduce((n, g) => n + (g.cnt ? 1 : 0), 0) + TRANS.reduce((n, g) => n + (g.cnt ? 1 : 0), 0);
      out.bb[0] = BX[0][0]; out.bb[1] = BX[0][1]; out.bb[2] = BX[0][2]; out.bb[3] = BX[0][3];
      return out;
    } catch (e) { fail(e); return null; }
  }
  const NOPUT = () => null;
  /* (v496 JM) census: the parts a pose puts, per mesh: instances and triangles (no GL; tests and the budget) */
  function census(S, opts) { opts = opts || {}; const lo = opts.lod !== false; step(1e9, lo); const d = data(lo), M = d.M, out = {}; let tris = 0, items = 0;
    const put = (nm, ix, R, T, sc, op) => { if (opts.rec && (nm === opts.rec)) (opts.recOut || (opts.recOut = [])).push({ R: R.slice(), T: T.slice(), op: Object.assign({}, op) }); let m = M[nm]; if (m && ix != null) m = m[ix]; if (!m || !m.pos) return null; const o = out[nm] || (out[nm] = { n: 0, tris: 0 }); o.n++; o.tris += m.ntri; tris += m.ntri; items++; return null; };
    solve0(S, 0, 0, opts.size || 146, Object.assign({ tile: 47, still: true }, opts), put, null, lo); return { tris, items, meshes: Object.keys(out).length, by: out }; }
  function solve(x, y, size, S, opts) { try { return solve0(S, x, y, size, opts || {}, NOPUT, null, !!(opts && opts.lod)); } catch (e) { return null; } }
  function draw(c, x, y, size, S, opts) { { const h = HDX(), r = h && S ? h.draw(c, x, y, size, S, opts) : null; if (r) return r; } if (!S || !usable0()) return null; return pass(c, S, x, y, size, opts || {}, null); }
  function drawSpectral(c, x, y, size, S, opts) { if (!S || !usable0()) return null; const S2 = S._sp || (S._sp = {}); for (const k2 in S) if (k2 !== '_jm' && k2 !== '_sp') S2[k2] = S[k2]; return pass(c, S2, x, y, size, opts || {}, true); }
  const anchors = S => (S && S._jm && S._jm.out) || null;
  /* the model's own rest coil as last posed (13 points, tiles from the anchor's floor point, chest first): moves can blend their S.path from it */
  function restPath(S, outA) { outA = outA || []; outA.length = 0; const o = anchors(S); if (o && o.restT) for (const p of o.restT) outA.push([p[0], p[1], p[2]]); return outA; }
  const STILLS = {};
  function drawAnima(c, k, x, y, size, t, o) {
    o = o || {}; { const h = HDX(), I = o.inst && o.inst.jmS ? o.inst : null; if (h) { const al = o.alpha == null ? 1 : o.alpha, lv = I && I.st === 'leave' && al < 1 && !(I.jmS.dissolve > 0.01) ? 1 - al : 0; let S1 = I ? I.jmS : h.idle(k, t, o); if (lv) S1 = Object.assign(Object.create(null), S1, { dissolve: lv, _jh: S1._jh || (S1._jh = {}) }); const r = h.draw(c, x, y, size, S1, { alpha: lv ? 1 : al, tile: o.tile, still: !I, frozen: !I && !o.live }); if (r) { if (I) I.jmHD = r; return true; } if (I) I.jmHD = null; } } /* v720 HD (leaving, he goes to water, not to air) */ if (!usable0()) return false;
    const ip = o.inst && o.inst.jmS; let S = ip;
    if (!S) { const key = 'k' + k; S = STILLS[key] || (STILLS[key] = idle(k === 3 ? 7 : k === 2 ? 4 : 1, 0)); S.t = t || 0; S.face = FACE0 + (o.flip ? -0.3 : 0); S.lanternGlow = 0.7; }
    if (ip && o.inst.jmOut && o.tile > 0) groundShadow(c, o.inst.jmOut, x, y, o.tile, o.alpha == null ? 1 : o.alpha);   // (v498 JM: grounded: the body's own soft shadow on the floor, under the model)
    const r = pass(c, S, x, y, size, { alpha: o.alpha == null ? 1 : o.alpha, still: !ip && !o.live, tile: o.tile, full: !ip, bloom: ip ? 0 : 1 /* v498 JM: no bloom haze over it in fights (Belial has none): it washed the wings out into a pale see-through glow */ }, null);
    if (o.inst && ip) o.inst.jmOut = r;
    if (r && o.light !== false && size >= 60) { if (ip) glows2D(c, r, S, o.alpha == null ? 1 : o.alpha); else lights(c, r, S, o.alpha == null ? 1 : o.alpha); }   // (pass 2: in the fight its glows as plain sprites, independent of the FGFX painter's batches)
    return !!r;
  }
  /* (v498 JM) the soft shadow the serpent casts on the floor: under each vertebra (its floor point: the anchor + its tile offset), fainter
     and wider the higher it flies, and a broad soft shade under the wings; from the last frame's anchors (tile offsets, so the camera's
     move does not matter). Plain canvas sprites, under the model */
  function groundShadow(c, r, x, y, T, al) {
    try { if (typeof glowSprite !== 'function' || typeof blitSized !== 'function' || !r.body || !r.body.length) return; const spr = glowSprite('#000000'), n = r.body.length, step = lowFx() ? 3 : 2;
      c.save(); c.globalCompositeOperation = 'source-over';
      for (let i = 0; i < n; i += step) { const b = r.body[i]; if (!b || !isFinite(b.tx)) continue; const h = max(0, b.tz), a = 0.42 * exp(-h * 0.24) * al, rr = (b.r || T * 0.2) * (1.4 + 0.3 * h); if (a < 0.02) continue;
        c.globalAlpha = min(1, a); blitSized(c, spr, x + b.tx * T - rr, y + b.ty * T - rr * 0.45, rr * 2, rr * 0.9); }
      if (r.wTip && r.wTip.length) { let x0 = 1e9, x1 = -1e9; for (const p of r.wTip) if (p) { x0 = min(x0, p.x); x1 = max(x1, p.x); } const b0 = r.body[min(n - 1, 8)], h = b0 ? max(0, b0.tz) : 2, rw = max(T, (x1 - x0) * 0.42);
        c.globalAlpha = min(1, 0.22 * exp(-h * 0.25) * al); blitSized(c, spr, x - rw, y - rw * 0.22, rw * 2, rw * 0.44); }
      c.restore(); } catch (e) {} }
  /* the model's own glows on the shared GPU painter: the reactor's light, the nucleus, the lit turbines, the lanterns, the eyes, the mouth */
  function lights(c, r, S, al) {
    try { const N = typeof self !== 'undefined' && self.NIDHOGG_MOVES, F = N && N.FGFX; if (!F || !F.usable() || !r || !r.reactor) return false; al = al == null ? 1 : al;
      const u = r.unit || 1, lo = lowFx(), tt = nowMs() / 1000, pr8 = cl(num(S && S.pressure, 0) / 8), gl = cl(num(S && S.glow, 0)), thr = cl(num(S && S.throat, 0)), hp = 0.5 + 0.5 * sin(tt * 2.4);
      F.flush(c); const Q = F.begin(c, null);
      Q.glow(r.reactor.x, r.reactor.y, r.reactor.r * 3.2, '#2E8BFF', (0.14 + 0.1 * hp + 0.15 * pr8 + 0.15 * gl) * al); Q.glow(r.reactor.x, r.reactor.y, r.reactor.r * 1.3, '#6FD8FF', (0.22 + 0.12 * hp + 0.2 * pr8) * al);
      if (r.nucleus) { Q.glow(r.nucleus.x, r.nucleus.y, r.nucleus.r * 2.6, '#9FE8FF', (0.3 + 0.2 * gl) * al); Q.glow(r.nucleus.x, r.nucleus.y, r.nucleus.r * 0.9, '#F0FBFF', (0.35 + 0.2 * gl) * al); }
      if (r.turb) for (const g of r.turb) if (g) { Q.glow(g.x, g.y, g.r * (1.8 + 1.4 * g.lit), '#2E8BFF', (0.22 + 0.28 * g.lit) * al); Q.glow(g.x, g.y, g.r * 0.9, '#6FD8FF', (0.22 + 0.3 * g.lit) * al); Q.glow(g.x, g.y, g.r * 0.35, '#E6F8FF', (0.25 + 0.4 * g.lit) * al); }
      if (r.lant) for (const l of r.lant) if (l) { Q.glow(l.x, l.y, u * (3.2 + 1.5 * l.g), '#3FA8FF', (0.12 + 0.25 * l.g) * al); Q.glow(l.x, l.y, u * 0.9, '#E6F8FF', (0.2 + 0.35 * l.g) * al); }
      if (r.eyes) for (const e of r.eyes) { Q.glow(e[0], e[1], u * 1.8, '#4FC3FF', 0.45 * al); Q.glow(e[0], e[1], u * 0.5, '#F0FBFF', 0.6 * al); }
      if (r.mouth && thr > 0.02) { Q.glow(r.mouth.x, r.mouth.y, u * (2 + 5 * thr), '#6FD8FF', 0.5 * thr * al); Q.glow(r.mouth.x, r.mouth.y, u * (0.6 + 1.6 * thr), '#FFFFFF', 0.6 * thr * al); }
      // small motes of water rising off the turbines and drifting into blue light (thinned under lowFx)
      if (!lo && r.turb) for (let i = 0; i < 16; i++) { const g = r.turb[i % 8]; if (!g) continue; const h = hash(i * 7.3), ph = (tt * (0.3 + 0.2 * h) + h * 5) % 1, f = sin(PI * ph);
        Q.star(g.x + (h - 0.5) * u * 8 * ph, g.y - u * 10 * ph, u * (0.4 + 0.5 * f), 0.6 * f * al, i % 3 ? '#BFF0FF' : '#7FD4FF'); }
      F.flush(c); F.begin(c, null); return true; } catch (e) { return false; }
  }
  /* (pass 2) the in-fight glows: soft sapphire light on the turbines (brighter when lit), the reactor, the lanterns, the eyes; a few
     canvas sprites with 'lighter', thinned under lowFx */
  function glows2D(c, r, S, al) {
    try { if (typeof glowSprite !== 'function' || typeof blitSized !== 'function' || !r || !r.reactor) return false; const u = r.unit || 1, lo = lowFx(), pr8 = cl(num(S && S.pressure, 0) / 8), gl = cl(num(S && S.glow, 0)), k = r.k || 1;
      const g = (x, y, rad, col, a) => { if (!(a > 0.01) || !(rad > 0.5)) return; c.globalAlpha = min(1, a * al); blitSized(c, glowSprite(col), x - rad, y - rad, rad * 2, rad * 2); };
      c.save(); c.globalCompositeOperation = 'lighter';
      g(r.reactor.x, r.reactor.y, r.reactor.r * 7, '#2E6BFF', 0.16 + 0.06 * k + 0.1 * gl); g(r.reactor.x, r.reactor.y, r.reactor.r * 2.8, '#2E8BFF', 0.34 + 0.2 * pr8 + 0.12 * k + 0.2 * gl); g(r.reactor.x, r.reactor.y, r.reactor.r * 1.1, '#9FE8FF', 0.35 + 0.2 * pr8);
      if (r.nucleus && r.nucleus.r > r.reactor.r * 0.6) g(r.nucleus.x, r.nucleus.y, r.nucleus.r * 2.4, '#9FE8FF', 0.45 + 0.2 * gl);
      if (r.turb) for (const t of r.turb) if (t) { g(t.x, t.y, t.r * (2.2 + 1.2 * t.lit), '#2E8BFF', 0.4 + 0.3 * t.lit); g(t.x, t.y, t.r * 0.7, '#BFEFFF', 0.3 + 0.35 * t.lit); }
      if (!lo && r.lant) for (const l of r.lant) if (l) g(l.x, l.y, u * (2.6 + 1.4 * l.g), '#3FA8FF', 0.25 + 0.3 * l.g);
      if (r.eyes) for (const e of r.eyes) g(e[0], e[1], u * 1.6, '#4FC3FF', 0.5);
      c.restore(); return true; } catch (e) { return false; }
  }
  /* effect meshes in screen space (one GLM pass) */
  const SV = [0, 0, 1], SUP = [0, -1, 0], SLK = norm([-0.45, -0.7, 0.55]), SLS = norm([-0.2, -0.85, 0.5]), SLR = norm([0.65, 0.45, -0.2]), PX2 = [1, 0, 0], PY2 = [0, 1, 0], PD2 = [0, 0, 1], CAM = [1, 0, 0, 0, SE, -CE, 0, CE, SE];
  function drawParts(c, list, o) {
    if (NOGL || !list || !list.length || !usable0()) return false; o = o || {}; if (!ensure(true) && !data(false).ready) return false; const d = o.full !== false && data(false).ready ? data(false) : data(true).ready ? data(true) : data(false);
    try { ITEMS.length = 0; TRANS.length = 0; NP = 0; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const M = d.M;
      const box = (x, y, r) => { x0 = min(x0, x - r); y0 = min(y0, y - r); x1 = max(x1, x + r); y1 = max(y1, y + r); };
      const putP = (mesh, R, T, e, kind) => { if (!mesh) return; const g = item(), al = e.a == null ? 1 : e.a; for (let i = 0; i < 3; i++) { g.R0[i] = R[i * 3] * 0.01; g.R1[i] = R[i * 3 + 1] * 0.01; g.R2[i] = R[i * 3 + 2] * 0.01; g.T[i] = T[i] * 0.01; }
        g.mesh = mesh; g.alpha = al; g.glow = e.g || 0; g.glow2 = e.g2 || 0; g.spill = e.sp || 0; g.kind = kind == null ? e.kind || 0 : kind; g.wear = 0; g.fx = e.fx || 0; g.first = 0; g.cnt = 0; g.outline = e.ink !== false && al > 0.995 && !g.spill; (al < 0.995 ? TRANS : ITEMS).push(g); };
      const k3 = o.k || 3;
      for (const e of list) {
        const s = e.s, al = e.a == null ? 1 : e.a; if (!(al > 0.01) || !(s > 0.05)) continue;
        const Rb = mm(CAM, e.R || mm(rz(e.yaw || 0), mm(rx(e.tilt == null ? EL - PI / 2 : e.tilt), ry(e.roll || 0)))), zz = e.z == null ? e.Y : e.z, R = sc => Rb.map(v => v * s * sc), T = [e.X, e.Y, zz];
        if (e.m === 'turbine') { putP(M.thouse[k3], R(1), T, e); putP(M.trotor, mm(Rb, rz(e.t || 0)).map(v => v * s), T, e); putP(M.tcore, R(1), T, e); box(e.X, e.Y, s * 1.8); continue; }
        if (e.m === 'lantern') { putP(M.lfrm[k3], R(1), T, e); putP(M.lcry, R(1), T, e); box(e.X, e.Y, s * 2.2); continue; }
        if (e.m === 'nucleus') { putP(M.rnuc, R(1), T, e); box(e.X, e.Y, s * 1.3); continue; }
        if (e.m === 'ring') { putP(M.pring, mm(Rb, rz(e.t || 0)).map(v => v * s), T, e, e.kind || 0); box(e.X, e.Y, s * 1.25); continue; }
        const mesh = { blade: M.fl, crystal: M.fc, frag: M.frag }[e.m]; if (!mesh) continue;
        putP(mesh, e.m === 'frag' ? R(1) : R(1).map((v, i) => v * (i % 3 === 1 ? 1.2 : i % 3 === 0 ? 1.4 : 1)), T, e); box(e.X, e.Y, s * (e.m === 'frag' ? 1.4 : 1.2));
      }
      if (!(x1 > x0) || !(ITEMS.length + TRANS.length)) return false; for (const g of TRANS) ITEMS.push(g);
      const base = { px: PX2, py: PY2, pd: PD2, v: SV, lk: SLK, ls: SLS, lr: SLR, up: SUP, low: lowFx(), rim: RIMC, amb: AMBC, t: nowMs() / 1000 % 1000, outline: lowFx() || o.ink === false ? 0 : 1, outlineCol: OUTC, outlineBias: 0.002, keep: 2 };
      return blit(c, ITEMS.slice(), [floor(x0) - 2, floor(y0) - 2, ceil(x1) + 2, ceil(y1) + 2], { base, cl: (bw, bh, X0, Y0) => [200 / bw, -2 * X0 / bw - 1, -200 / bh, 1 + 2 * Y0 / bh] }, budget(1), { alpha: o.alpha, res: o.res || (lowFx() ? 0.6 : 0.85) }, o.comp);
    } catch (e) { fail(e); return false; }
  }
  const own = m => { if (m) OWN.add(m); return m; };
  return { get hd() { return !!HDX(); }, jobs(who) { const h = HDX(); return h ? h.jobs(who) : [() => warm0()]; } /* v720 HD: for a loading screen */, API: 3 /* v496 JM: api v3 (S.pathHead accepted) */, SCALE, splitPath, census, hq, ok: usable, usable, warm, ensure, step, ready: () => !!(D && D.ready) || !!(DL && DL.ready), LODPX, draw, solve, anchors, drawSpectral, drawParts, drawAnima, lights, free: release, release, gpuCount, own, idle, idlePose: idle, restPath,
    HEIGHT, FACE0, YAWLIM, MT, WS, STATS, RES, PAIRS: PAIR.map(p => p.n), get nv() { return D ? D.nv : 0; }, get nt() { return D ? D.nt : 0; }, get ntL() { return DL ? DL.nt : 0; }, get off() { return NOGL; }, meshes: lo => { const d = lo ? DL : D; return (d && d.M) || null; } };
})();
if (typeof self !== 'undefined') self.JORM_GL = JORM_GL;
