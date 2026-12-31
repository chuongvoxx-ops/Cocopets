/* ---------- (v612 MM) Michael, The Crown of Heaven: the Leo Anima (Zodiac Anima No. 05) as a real 3D model on GLM ----------
   A biomechanical celestial chimera (Thunder: GOLD lightning) built after the user's concept sheet (kept out of the repo), on the
   architecture of Jörmungandr (02f9) and Raziel (02f7): procedural meshes built once in idle-time slices, posed every frame from the pose
   object S the moves own (POSE_CONTRACT: t, dt, form, face, yaw, speed, gait, z, land, crouch, lean, pitch, bodyRoll, headAim, jaw, roar,
   paw {slashL, slashR, plant}, mane, maneK, horn, hornUnfold, wings[4], wingBeat, wingSweep, wingKick (v623, optional), turbine, crown*, heart, heartOpen, serpent*,
   charge, assemble, dissolve, alpha, lowFx, rm, flash), the parts batched per mesh (one draw per mesh) and rendered into the 2D canvas.
   - the lion first: a three-segment torso on a flexing spine (deep chest and heavily armoured shoulders, a narrowing abdomen, powerful
     hindquarters), a dark titanium core under overlapping pearl ceramic plates (gold-trimmed, engraved) with pistons, gears and gold
     conduits showing in the gaps; articulated shoulder blades carrying circular mechanisms; four legs (two-bone IK forelegs with a pastern,
     digitigrade hind legs with a metatarsus), muscular plated limbs, hydraulic actuators, gear joints, broad paws with individually posed
     gold claws; a lion skull (brow, broad muzzle, nose pad, cheekbones, layered cheek plates, gold frames, golden eyes) on an articulated
     neck, a jaw in two stages with fangs, a throat that charges.
   - two bull horns of interlocking curved segments (titanium core, ceramic shells, gold collars, energy channels) that unfold into
     conductors (S.hornUnfold: the segments part, their shells open, the tips fork).
   - the mane: 36 major feather-blades (thick, curved, gold-framed, engraved, hinged) in three rings plus layered minor blades, each on its
     own spring, in six modes (rest, run, roar, charge, defend, crown).
   - the Sovereign Serpent: a spline-driven chain of articulated vertebrae (core, collar, shingled scales, blades, conduits) with world-space
     lag (delayed secondary motion), travelling waves, rise / coil / strike, and its own head (angular skull, narrow golden eyes, hinged jaw,
     fangs, swept horns) tracking S.serpentAim independently of the lion's head.
   - eight wings in four pairs (Sovereign, Dominion, Judgment, Seraphic: Jörmungandr's wing system): a mount, a root turbine with a
     crystalline gold core, three armoured spars with pistons, rows of thick feather-blades each on its own spring.
   - the Crown of Leo (concentric rings, spikes, inscriptions, six crystal nodes, the Leo emblem, a star nucleus; lift, expand, split) and
     the Thunder Heart (plasma nucleus, independent containment rings, regulators, a turbine, chest plates that unfold).
   Forms (S.form 0 / 1 / 2 = k 1 / 2 / 3): The Golden Sovereign, The Lord of Thunder, The King of Heaven. Materials GLM 2440..2459 (20k5uz
   MICH-MAT). Real-GPU WebGL only (window.__MI_GL = 1 / __NG_GL = 1 force it on a software rasteriser for the tests; __MI_GL = 0 turns it
   off): without it the moves draw the existing 2D Leo art (02f2 MODELS.leo). API: warm, usable, draw, bounds, anchor, release (+ solve,
   census, parts, drawAnima, idle, STATS). */
const MICH_GL = (() => {
  const { sin, cos, max, min, pow, hypot, ceil, floor, abs, round, exp, atan2, sqrt, sign, acos } = Math, TAU = Math.PI * 2, PI = Math.PI, EL = 0.62, SE = sin(EL), CE = cos(EL);
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u, sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const redM = () => { try { return typeof reduceMotion !== 'undefined' && !!reduceMotion; } catch (e) { return false; } };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  const hash = n => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
  const se = (c, p) => sign(c) * pow(abs(c), 2 / p), num = (v, d) => (v == null || !isFinite(v) ? d : +v);
  const angD = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
  const RH = RAZIEL_GL.H, { plate, strip, sweep, latheZ, gem, bring, f1, f2, fa, ik, visBox, hold, bz, axisR, frameZ, colsR, mm, mv, rx, ry, rz, scl3 } = RH;
  const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1], MY = [1, 0, 0, 0, -1, 0, 0, 0, 1], WS = 0.1;
  /* the materials (20k5uz MICH-MAT; a fraction .2 / .3 picks a variant, never .5 or more) */
  const MT = { PRL: 2440, GOLD: 2441, PLAT: 2442, TI: 2443, CH: 2444, EYE: 2445, AMB: 2446, BLD: 2447, PLS: 2448, LIT: 2449, HORN: 2450, RUNE: 2451, MOU: 2452,
    pearl: 2440, pearlUnder: 2440.2, pearlEngraved: 2440.3, gold: 2441, goldEngraved: 2441.2, bronze: 2441.3, platinum: 2442, brushedTitanium: 2442.2, polishedPlatinum: 2442.3, titanium: 2443, machinery: 2443.2,
    conduit: 2444, eye: 2445, amber: 2446, nucleus: 2446.2, amberShell: 2446.3, blade: 2447, crystalBlade: 2447.2, slenderBlade: 2447.3, plasma: 2448, plasmaShell: 2448.2, light: 2449, ivory: 2450, fang: 2450.2, claw: 2450.3, rune: 2451, runeStrip: 2451.2, throat: 2452 };
  MT.SPC = 2453; MT.spectral = 2453;
  const { PRL, GOLD, PLAT, TI, CH, EYE, AMB, BLD, PLS, LIT, HORN, RUNE, MOU, SPC } = MT;

  /* ================= mesh helpers ================= */
  /* a thick armour patch: F(u, v, d) the surface point at u, v (0..1) lifted d along its normal; its top m (edge 1 at the rims: the gold
     trim), the underside m2, four walls (edge 1); aux: the cover (darker at the front edge, which tucks under the plate before) */
  function patch(B, F, nu, nv, th, m, m2, o) {
    o = o || {}; const rimV = o.rimV == null ? 0.8 : o.rimV, rimU = o.rimU == null ? 0.86 : o.rimU;
    B.surf((u, v) => F(u, v, 0), nu, nv, () => m, { e: (u, v) => max(sstep(rimV, 0.985, abs(v * 2 - 1)), sstep(rimU, 1, u), o.rim0 ? sstep(1 - o.rim0, 1, 1 - u) : 0), a: u => (o.cov === false ? 1 : 0.55 + 0.45 * sstep(0, 0.35, u)), flip: !!o.flip });
    B.surf((u, v) => F(u, v, -th), nu, nv, () => (m2 == null ? TI + 0.2 : m2), { flip: !o.flip, a: () => 0.4 });
    for (const v of [0, 1]) B.surf((u, s) => F(u, v, -th * s), nu, 1, () => m, { e: () => 1, flip: (v === 1) !== !!o.flip });
    for (const u of [0, 1]) B.surf((v, s) => F(u, v, -th * s), nv, 1, () => m, { e: () => 1, flip: (u === 0) !== !!o.flip });
  }
  /* a curved shell round the frame's z axis (JORM's shell: radius r0 -> r1 from z0 to z1, angles p0..p1 about +x, narrowing by pt) */
  function shell(B, o) {
    const nu = o.nu || 6, nv = o.nv || 6, th = o.th || 0.08, pm = (o.p0 + o.p1) / 2, ph = (o.p1 - o.p0) / 2, pt = o.pt || 0, fl = o.flare || 0;
    const P = (u, v, d) => { const z = lerp(o.z0, o.z1, u), q = v * 2 - 1, a = pm + ph * q * (1 - pt * u * u), r = lerp(o.r0, o.r1, u) + fl * u * u + d + (o.crown || 0) * (1 - q * q); return [r * cos(a), r * sin(a), z]; };
    B.surf((u, v) => P(u, v, 0), nu, nv, () => o.m, { e: (u, v) => max(sstep(0.72, 0.98, abs(v * 2 - 1)), sstep(0.86, 1, u)), a: u => (o.cov === false ? 1 : 0.5 + 0.5 * sstep(0, 0.32, u)) });
    B.surf((u, v) => P(u, v, -th), nu, nv, () => (o.m2 == null ? TI + 0.2 : o.m2), { flip: true, a: () => 0.45 });
    for (const v of [0, 1]) B.surf((u, s) => P(u, v, -th * s), nu, 1, () => o.m, { e: () => 1, flip: v === 1 });
    B.surf((v, s) => P(1, v, -th * s), nv, 1, () => o.m, { e: () => 1 });
  }
  /* a plate along a cubic (Raziel's plate with this model's materials) */
  const fpl = (B, c, nrm, W, m, o) => { o = o || {}; plate(B, { c, nrm, w: o.w || (u => W * pow(sin(PI * (0.06 + 0.86 * u)), 0.45) * (1 - 0.5 * sstep(0.6, 1, u)) + 0.01), cup: o.cup == null ? -0.35 : o.cup, th: o.th || 0.08, nu: o.nu || 6, nv: 2, mat: m, under: o.under == null ? TI + 0.2 : o.under, rimMat: o.rim == null ? GOLD : o.rim, trim0: o.trim0 || 0.76, endTrim: o.endTrim == null ? 2 : o.endTrim }); };
  /* a gold filigree curl (a spiral swept tube) at p in the plane (e1, e2) */
  const curl = (B, p, e1, e2, r, turns, th, m) => { const pts = []; const n = 14; for (let j = 0; j <= n; j++) { const a = j / n * turns * TAU, rr = r * (1 - j / (n * 1.25)); pts.push(add(p, add(mul(e1, rr * cos(a)), mul(e2, rr * sin(a))))); } sweep(B, pts, u => th * (1 - 0.5 * u), m == null ? GOLD : m, 4, 0.6); };
  /* a polyline from a cubic */
  const bzP = (P, n) => { const o = []; for (let i = 0; i <= n; i++) o.push(bz(P, i / n)); return o; };
  /* a feather-blade (along +z unit long, across y, thin in x; Jörmungandr's machined blade in pearl / gold / amber): shape 0 broad, 1 long
     primary (an amber crystal inlay), 2 slender, 3 the mane's blade (lanceolate, thick, cupped, a hinge at its root) */
  const BWK = 1.45, BW = [u => BWK * 0.5 * pow(sin(PI * min(1, 0.02 + pow(u, 0.82) * 0.98)), 0.62) + 0.008, u => BWK * 0.4 * pow(sin(PI * min(1, 0.03 + pow(u, 0.7) * 0.97)), 0.85) * (1 - 0.2 * u) + 0.006, u => BWK * 0.28 * pow(sin(PI * min(1, 0.03 + pow(u, 0.75) * 0.97)), 0.8) + 0.005,
    u => 0.44 * pow(sin(PI * min(1, 0.04 + pow(u, 0.52) * 0.96)), 0.75) * (1 - 0.3 * u) + 0.01];
  function mblade(B, m, shp, Q, LOQ) {
    const W = BW[shp], mane = shp === 3, bw = u => (mane ? 0.1 * sin(PI * u) : 0.08 * sin(PI * u) + (shp === 1 ? 0.12 * u * u : 0)), TH = u => (mane ? 0.2 : shp === 2 ? 0.12 : 0.15) * (1 - 0.5 * u), X = (q, u) => TH(u) * (0.22 + 0.78 * sqrt(max(0, 1 - q * q))) + (mane ? 0.06 * (1 - q * q) : 0);
    const nu = Q(mane ? 11 : 12), nq = Q(6), em = shp === 1 ? BLD + 0.2 : GOLD;
    B.surf((u, v) => { const q = v * 2 - 1; return [bw(u) + X(q, u), q * W(u), u]; }, nu, nq, () => m, { e: (u, v) => abs(v * 2 - 1), a: u => u });
    B.surf((u, v) => { const q = v * 2 - 1; return [bw(u) - X(q, u) * 0.55, q * W(u) * 1.02, u]; }, nu, nq, () => m, { e: () => 0.25, a: u => u, flip: true }   /* (v614) the underside pearl, not a gold frame (the far wings read yellow) */);
    for (const sg of [1, -1]) B.surf((u, v) => { const x0 = bw(u) - X(sg, u) * 0.55, x1 = bw(u) + X(sg, u); return [lerp(x0, x1, v), sg * (W(u) * (1.02 - 0.03 * sin(PI * v))), u]; }, nu, 2, (u) => (shp === 1 && sg < 0 && u > 0.35 ? em : GOLD), { e: () => 1, a: u => u, flip: sg < 0 });
    sweep(B, [0, 1, 2, 3, 4, 5, 6].map(i => { const u = 0.03 + i / 6 * (mane ? 0.86 : 0.82); return [bw(u) + TH(u) + (mane ? 0.07 : 0.012), 0, u]; }), u => (mane ? 0.035 : 0.03) * (1 - 0.6 * u), GOLD, LOQ ? 3 : 4, 0.6);
    if (shp >= 1 && shp <= 2) { const u0 = shp === 1 ? 0.4 : 0.55, u1 = 0.97, ww = shp === 1 ? 0.46 : 0.34; B.surf((u, v) => { const uu = lerp(u0, u1, u), q = v * 2 - 1; return [bw(uu) + TH(uu) * 1.05, q * W(uu) * ww, uu]; }, Q(7), 2, () => BLD + 0.2, { e: (u, v) => abs(v * 2 - 1), a: u => lerp(u0, u1, u) }); }
    if (mane) {   // the mane blade's conduit groove each side of the spine, and its hinge: a gold barrel across the root on a platinum knuckle
      B.tube([0.02, -0.16, 0.0], [0.02, 0.16, 0.0], 0.075, 0.075, GOLD, { seg: Q(8), cap0: 'flat', cap1: 'flat' }); B.box([-0.06, 0, -0.07], [0.06, 0.09, 0.08], 0.02, PLAT);
    }
    if (!LOQ && !mane) for (const s2 of [1, -1]) B.ell([bw(0.07) + TH(0.07) + 0.01, s2 * 0.12, 0.07], [0.03, 0.035, 0.035], GOLD, { seg: 6, rings: 3 });
  }

  /* ================= the anatomy (model units ~10 cm; x forward, y its left, z up; the floor at z 0) ================= */
  /* the torso: sections along x (x, half width, top, bottom): a broad deep chest and heavily armoured shoulders, the abdomen narrowing to
     the waist, powerful rounded hindquarters, the rump */
  const TB = [[-10.4, 0.6, 10.9, 10.1], [-9.7, 1.75, 11.75, 8.95], [-8.4, 2.6, 12.4, 7.75], [-6.4, 2.75, 12.55, 7.55], [-4.3, 2.3, 12.15, 8.15], [-2.1, 2.25, 12.05, 8.05], [0.3, 2.7, 12.45, 7.05], [2.7, 3.1, 12.95, 6.15], [4.9, 3.3, 13.55, 5.75], [6.9, 3.05, 13.35, 6.05], [8.3, 2.45, 12.95, 7.0], [9.25, 1.35, 12.55, 8.7]];
  for (const T of TB) { const ch = sstep(-3, 6, T[0]); T[1] *= 1.16 + 0.1 * ch; T[2] += 0.25 + 0.35 * ch; T[3] -= 0.2 + 0.45 * ch; }
  function tb(x) { if (x <= TB[0][0]) return TB[0].slice(1); for (let i = 1; i < TB.length; i++) if (x <= TB[i][0]) { const a = TB[i - 1], b = TB[i], u = sstep(a[0], b[0], x); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)]; } return TB[TB.length - 1].slice(1); }
  const bodyPt = (x, ph, o) => { const [w, zt, zb] = tb(x), h = (zt - zb) / 2, zc = (zt + zb) / 2, k = o || 0, c = cos(ph), s = sin(ph); return [x, (w + k) * se(c, 2.5) * (1 - 0.16 * max(0, -s)), zc + (h + k) * se(s, 2.5)]; };
  const BODYC = [0, 0, 10.2], SPJ = [[2.6, 0, 10.4], [-4.6, 0, 10.4]];   // (the spine's two joints: chest / abdomen, abdomen / hindquarters)
  /* the legs: [LF, RF, LH, RH]: the shoulder / hip (body frame), the foot's home, the bones' lengths (front: humerus, forearm, the pastern;
     hind: femur, tibia, metatarsus), the side, front */
  const LEGS = [
    { x: 5.5, y: 2.95, z: 9.0, fx: 6.2, fy: 3.0, L1: 4.7, L2: 4.6, LM: 1.15, s: 1, f: 1 },
    { x: 5.5, y: -2.95, z: 9.0, fx: 6.2, fy: -3.0, L1: 4.7, L2: 4.6, LM: 1.15, s: -1, f: 1 },
    { x: -6.6, y: 2.65, z: 9.8, fx: -6.4, fy: 2.75, L1: 4.9, L2: 4.6, LM: 3.3, s: 1, f: 0 },
    { x: -6.6, y: -2.65, z: 9.8, fx: -6.4, fy: -2.75, L1: 4.9, L2: 4.6, LM: 3.3, s: -1, f: 0 }];
  /* the gaits (S.gait 1 walk, 2 trot, 3 sprint; blended): each leg's phase offset [LF, RF, LH, RH], the duty factor, the stride, the lift */
  const GAITS = [{ off: [0, 0.5, 0.75, 0.25], duty: 0.74, stride: 15, lift: 1.6 }, { off: [0, 0.5, 0.75, 0.25], duty: 0.68, stride: 17, lift: 2.0 }, { off: [0, 0.5, 0.5, 0], duty: 0.52, stride: 21, lift: 2.4 }, { off: [0.06, 0, 0.56, 0.47], duty: 0.36, stride: 30, lift: 2.8 }];   /* (v624 WK: a big cat's strides, about 0.75 / 1 / 1.5 body lengths, so the steps are long and deliberate; were 6.5 / 7.6 / 10.5 / 17) */
  /* the head (its frame: x forward along the skull, z up, the origin at the occipital joint): rest point (body frame) and the neck's root */
  const HREST = [11.9, 0, 15.1], NROOT = [7.9, 0, 12.6], HSC = 1.56;
  /* (v614) the lion's proportions: the skull and jaw are built long (x -0.6 .. 5.95) and then warped in the head frame: the muzzle shortened
     to ~0.45 of the skull (behind HWX unchanged, in front of it compressed by HWK), broadened and deepened toward the nose, the cheeks and
     the zygomatic arches widened; every head point the solver uses (mouth, throat, eyes, the chin's hinge) goes through the same warp */
  const HWX = 1.9, HWK = 0.7, CHK0 = [0.1, 1.68, -0.05];
  function hwarp(p) { const x = p[0], y = p[1], z = p[2], mz = sstep(1.5, 5.4, x), ck = exp(-(x - 1.3) * (x - 1.3) / 2.6);
    return [x > HWX ? HWX + (x - HWX) * HWK : x, y * (1.1 + 0.2 * mz + 0.2 * ck), z + (z > 0 ? (0.2 * mz + 0.22 * sstep(-0.6, 1.4, x)) * z : 0.3 * z * mz) + 0.12 * mz]; }
  /* the horns: the spline in the head frame (+y side), the segments by form */
  const HORNP = [[0.65, 1.35, 1.55], [-1.7, 3.6, 2.2], [-1.5, 5.0, 5.4], [1.7, 4.3, 6.3]], NHS = [0, 8, 9, 10], HORNK = [0, 1.15, 1.32, 1.5];   // (v614: a bull's crescent: out and back from the skull, then up, the tip forward: curved at every view)
  /* the mane: three rings of major blades (count, angle range, root radius, length, rest sweep back, rest outward) = 10 + 12 + 14 = 36 */
  const MANE = [{ n: 12, r: 2.0, L: 4.4, back: 1.25, out: 0.85, a0: -1.2, a1: 1.2, h: 0, drop: 0.1 }, { n: 12, r: 2.3, L: 6.2, back: 2.2, out: 0.55, a0: -1.35, a1: 1.35, h: 0.45, drop: 0.35 }, { n: 12, r: 2.55, L: 7.8, back: 3.0, out: 0.4, a0: -1.5, a1: 1.5, h: 0.9, drop: 0.55 }];
  const NMAJ = 36, NMIN = [0, 18, 24, 30];
  /* the serpent: the tail's root (body frame), vertebrae by form, its length, the rest curve (offsets from the root: back, down near the
     floor, then an S rising behind the body to the head looking forward over the back) */
  const TROOT = [-9.9, 0, 11.0], NSV = [0, 30, 34, 38], SLEN = [0, 36, 38, 40];
  const SREST = [[0, 0, 0], [-3.0, 0.5, -2.2], [-6.2, 1.4, -3.4], [-9.4, 2.2, -2.6], [-11.6, 2.4, 0.2], [-12.0, 1.8, 3.6], [-10.8, 0.8, 6.6], [-9.4, 0.4, 9.2], [-8.8, 0.8, 11.8], [-7.0, 1.4, 13.4]];
  const SCOIL = [[0, 0, 0], [-2.4, 1.6, -2.0], [-4.6, 3.8, -4.4], [-7.2, 4.0, -6.6], [-9.2, 1.4, -7.8], [-8.8, -2.0, -8.0], [-6.2, -3.6, -7.2], [-4.2, -2.0, -5.4], [-4.6, 0.6, -2.6], [-5.6, 1.0, 0.8]];
  const SRISE = [[0, 0, 0], [-3.2, 0.3, -1.2], [-6.2, 0.5, -0.8], [-8.8, 0.4, 1.0], [-10.2, 0.1, 3.8], [-10.2, -0.2, 7.0], [-9.0, -0.3, 9.8], [-6.8, -0.2, 11.8], [-4.0, 0, 12.8], [-1.0, 0.2, 13.0]];
  for (const P of [SREST, SRISE]) for (const q of P) q[0] *= P === SREST ? 0.72 : 0.82;   // (v614: the serpent's loop held closer behind the body: a smaller footprint in the dungeon)
  /* the wing pairs (Jörmungandr's wing system): the mount (body frame), its outward direction, the bones' lengths, the spread and fold shapes
     ([upper arm sweep, elevation, forearm sweep, elevation, hand sweep, elevation, fan]; sweep + backward), the feathers' trailing direction, the beat */
  const PAIR = [
    { n: 'Sovereign', m: [3.1, 1.22], o: [-0.15, 0.5, 0.85], L: [6.4, 8.6, 7.6], rs: [0.15, 1.15, 0.65, 0.9, 1.05, 0.6, 1.0], sp: [-0.15, 1.05, 0.3, 0.88, 0.55, 0.62, 1.0], fd: [1.05, 0.95, 1.4, 0.62, 1.62, 0.38, 0.25], tr: [-0.7, 0.25, -0.68], hz: 0.3, amp: 1.0, tR: 1.75 },
    { n: 'Dominion', m: [1.4, 0.9], o: [-0.2, 0.92, 0.32], L: [6.6, 9.4, 8.2], rs: [0.3, 1.0, 0.8, 0.72, 1.15, 0.45, 1.0], sp: [-0.05, 0.62, 0.28, 0.46, 0.52, 0.3, 1.0], fd: [1.0, 1.25, 1.22, 1.0, 1.4, 0.8, 0.25], tr: [-0.75, 0.25, -0.55], hz: 0.36, amp: 0.35, tR: 1.6 },
    { n: 'Judgment', m: [-0.4, 0.55], o: [-0.25, 0.95, -0.12], L: [4.6, 6.0, 5.2], rs: [0.45, 0.72, 0.95, 0.5, 1.25, 0.25, 1.0], sp: [0.18, 0.12, 0.42, -0.04, 0.66, -0.16, 1.0], fd: [1.05, 1.1, 1.3, 0.9, 1.45, 0.7, 0.25], tr: [-0.7, 0.15, -0.7], hz: 0.7, amp: 0.3, tR: 1.35 },
    { n: 'Seraphic', m: [-4.4, 1.2], o: [-0.55, 0.5, 0.65], L: [4.4, 6.0, 5.4], rs: [0.7, 1.05, 1.0, 0.8, 1.3, 0.55, 0.9], sp: [0.65, 1.2, 0.9, 1.0, 1.1, 0.78, 0.9], fd: [1.3, 1.0, 1.55, 0.75, 1.7, 0.5, 0.25], tr: [-0.85, 0.35, -0.35], hz: 0.45, amp: 0.55, tR: 1.15 }];
  /* the feather rows per pair: [mesh, count by form, from, to (along the three bones 0..1), length(u), fan from, to, layer offset, width] */
  const ROWS = [
    [['fc', [0, 2, 3, 4], 0.68, 1.0, u => 6.4 + 3.4 * u, 0.35, 1.5, -0.3, 2.4], ['fl', [0, 9, 11, 13], 0.5, 1.0, u => 8 + 5 * u, 0.22, 1.45, 0, 3.4], ['fb', [0, 8, 10, 12], 0.14, 0.6, u => 5.6 + 2.0 * u, -0.15, 0.32, 0.18, 3.4], ['fb', [0, 6, 8, 10], 0.05, 0.78, u => 2.9 + 0.8 * sin(PI * u), 0.2, 1.0, 0.36, 2.4],
      ['fc', [0, 0, 3, 5], 0.22, 0.62, u => 5.0 + 2.2 * u, -0.05, 0.55, -0.45, 2.0], ['fl', [0, 0, 0, 10], 0.36, 0.96, u => 6.6 + 4 * u, 0.45, 1.6, -0.18, 2.8]],
    [['fc', [0, 2, 3, 4], 0.68, 1.0, u => 6.6 + 3.4 * u, 0.3, 1.45, -0.3, 2.4], ['fl', [0, 8, 10, 12], 0.48, 1.0, u => 8.8 + 4.5 * u, 0.18, 1.4, 0, 3.6], ['fb', [0, 8, 9, 11], 0.1, 0.56, u => 6.2 + 2.0 * u, -0.15, 0.3, 0.18, 3.6], ['fb', [0, 6, 7, 9], 0.04, 0.72, u => 3.0 + 0.8 * sin(PI * u), 0.2, 1.0, 0.36, 2.4],
      ['fc', [0, 0, 3, 5], 0.2, 0.6, u => 5.2 + 2.2 * u, -0.05, 0.5, -0.45, 2.0], ['fl', [0, 0, 0, 9], 0.34, 0.95, u => 7 + 4 * u, 0.4, 1.55, -0.18, 2.8]],
    [['fc', [0, 2, 3, 4], 0.5, 1.0, u => 5.2 + 2.6 * u, 0.3, 1.3, -0.3, 3.2], ['fl', [0, 6, 7, 9], 0.45, 1.0, u => 6.2 + 2.6 * u, 0.2, 1.3, 0, 3.2], ['fb', [0, 5, 6, 8], 0.08, 0.5, u => 4.6 + 1.4 * u, -0.1, 0.35, 0.18, 3.2],
      ['fc', [0, 0, 2, 3], 0.18, 0.5, u => 4.4 + 1.8 * u, -0.05, 0.5, -0.45, 2.8]],
    [['fc', [0, 2, 3, 3], 0.55, 1.0, u => 5 + 2.4 * u, 0.3, 1.35, -0.3, 2.0], ['fs', [0, 6, 7, 8], 0.4, 1.0, u => 5.6 + 3 * u, 0.2, 1.35, 0, 3.0], ['fs', [0, 4, 5, 6], 0.06, 0.45, u => 3.9 + 1.1 * u, -0.1, 0.35, 0.18, 2.8],
      ['fc', [0, 0, 0, 4], 0.3, 0.65, u => 4.4 + 1.8 * u, -0.05, 0.55, -0.45, 1.6]]];
  /* the heart (the chest's front), the crown's rest (above the head, in the head's frame), the shoulder mechanisms (on the scapulae) */
  const HEARTC = [8.85, 0, 9.0], HEARTR = 1.12, CROWNR = [0, 3.3, 3.6, 3.95], CROWNH = 9.2;
  /* each form's height for its size (model units: the shoulders to the crown), the scale constant (as JORM's: applied here only) */
  const HEIGHT = [0, 25, 25.6, 26.2], SCALE = 1, unitOf = (size, k) => size * SCALE / HEIGHT[k], YAWK = PI / 2;   // (S.yaw 1: facing the camera, -1 away, 0 the side view)

  let D = null, DL = null;
  function* gen(qq, OUT) {
    const q = qq * (lowFx() ? 0.75 : 1), LOQ = qq < 0.6, M = {}, Q = n => max(3, round(n * q));
    const mk = f => { const B = GLM.builder(q); f(B); return B.done(); };
    const K3 = f => [null, mk(B => f(B, 1)), mk(B => f(B, 2)), mk(B => f(B, 3))];
    /* (v614) a built mesh warped in place: positions through W, normals through W's inverse transpose (finite differences); off: the mesh's
       origin in W's frame (a part built about its own pivot) */
    const warpM = (m, W, off) => { const P = m.pos, N = m.nrm, o = off || [0, 0, 0], e = 1e-3;
      for (let i = 0; i < P.length; i += 3) { const p = [P[i] + o[0], P[i + 1] + o[1], P[i + 2] + o[2]], w = W(p), wo = W(o);
        const jx = W([p[0] + e, p[1], p[2]]), jy = W([p[0], p[1] + e, p[2]]), jz = W([p[0], p[1], p[2] + e]), cx = sub(jx, w), cy = sub(jy, w), cz = sub(jz, w);
        const n = [N[i], N[i + 1], N[i + 2]], c1 = cross(cy, cz), c2 = cross(cz, cx), c3 = cross(cx, cy), nn = norm([c1[0] * n[0] + c2[0] * n[1] + c3[0] * n[2], c1[1] * n[0] + c2[1] * n[1] + c3[1] * n[2], c1[2] * n[0] + c2[2] * n[1] + c3[2] * n[2]]);
        P[i] = w[0] - wo[0]; P[i + 1] = w[1] - wo[1]; P[i + 2] = w[2] - wo[2]; N[i] = nn[0]; N[i + 1] = nn[1]; N[i + 2] = nn[2]; } return m; };
    /* ---- the torso: three segments (0 chest x 2.0..9.4, 1 abdomen -5.2..3.2, 2 hindquarters -10.5..-4.0); each a dark titanium core under
       its plates; the segments overlap at the spine's joints ---- */
    const SEGX = [[2.0, 9.4], [-5.25, 3.25], [-10.5, -4.0]];
    const bp = (xa, xb, pa, pb, o0, sh, wx) => (u, v, d) => { const x = lerp(xa, xb, u), ph = lerp(pa, pb, v); return bodyPt(x, ph, o0 + d + sh * u + (wx || 0) * sin(PI * v)); };
    const bplate = (B, xa, xb, pa, pb, m, o) => { o = o || {}; const nu = o.nu || Q(5), nv = o.nv || Q(5), F0 = bp(xb, xa, pa, pb, o.o == null ? 0.06 : o.o, o.sh == null ? 0.1 : o.sh, o.cr == null ? 0.05 : o.cr);   // (u from the front edge back: the shingle rises toward the rear edge)
      const tp = o.tp || 0, F = tp ? (u, v, d) => F0(u, 0.5 + (v - 0.5) * (1 - tp * u * u), d) : F0; patch(B, F, nu, nv, o.th || 0.12, m, o.m2, { rimV: o.rimV, rimU: o.rimU, rim0: o.rim0 }); };
    const torso = (B, sg, k) => {
      const [xa, xb] = SEGX[sg], hi = !LOQ;
      // the core: ribbed dark titanium machinery a little inside the skin
      B.surf((u, v) => bodyPt(lerp(xa, xb, u), v * TAU, -0.32), Q(sg === 0 ? 14 : 12), Q(22), () => TI + 0.2, { a: () => 0.7 });
      for (const s of [1, -1]) {
        const S = p => (s > 0 ? p : -p);
        if (sg === 0) {
          // the ribcage: diagonal rib plates down the flank (gaps between them show the machinery and the conduits), the pectoral plate
          for (let i = 0; i < 4; i++) { const x0 = 2.6 + i * 1.08; bplate(B, x0, x0 + 0.92, S(-1.05 + 0.04 * i), S(0.62), PRL + (i % 2 ? 0.3 : 0), { tp: 0.15, nu: Q(4), nv: Q(7), o: 0.05, sh: 0.06 }); }
          bplate(B, 6.9, 9.15, S(-1.25), S(-0.18), PRL + 0.3, { nu: Q(6), nv: Q(5), o: 0.1, sh: -0.05, cr: 0.12 });
          bplate(B, 7.2, 9.0, S(-0.3), S(0.55), PRL, { nu: Q(5), nv: Q(4), o: 0.12, sh: -0.04, cr: 0.08 });
          // the dorsal plates over the withers (three rows, shingled back)
          for (let i = 0; i < 3; i++) { const x0 = 3.0 + i * 2.0; bplate(B, x0, x0 + 2.3, S(0.78), S(1.48), PRL + (i === 1 ? 0.3 : 0), { nu: Q(5), nv: Q(4), o: 0.1, sh: 0.12 }); }
          // the sternum: platinum scutes under the chest
          for (let i = 0; i < 4; i++) { const x0 = 3.0 + i * 1.35; bplate(B, x0, x0 + 1.25, S(-PI / 2 + 0.02), S(-1.05), PLAT + 0.2, { nu: Q(3), nv: Q(3), o: 0.03, sh: 0.05, th: 0.1 }); }
          // the conduit along the flank (from the heart toward the hindquarters) and pistons in the rib gaps
          strip(B, bzP([bodyPt(8.6, S(-0.6), 0.02), bodyPt(6.5, S(-0.15), -0.05), bodyPt(4.2, S(0.05), -0.08), bodyPt(2.0, S(0.15), -0.12)], 12), i => norm([0, s * 0.9, 0.3]), 0.18, CH, 0.0);
          if (hi) for (let i = 0; i < 3; i++) { const x0 = 3.5 + i * 1.08, a = bodyPt(x0, S(-0.7), -0.12), b = bodyPt(x0 + 0.3, S(0.3), -0.12); B.tube(a, lerp3(a, b, 0.55), 0.09, 0.09, PLAT + 0.2, { seg: 6, cap0: 'flat', cap1: 'flat' }); B.tube(lerp3(a, b, 0.5), b, 0.05, 0.05, GOLD, { seg: 5, cap0: false, cap1: 'flat' }); }
          // gold filigree over the pectoral plate
          if (hi) curl(B, bodyPt(8.2, S(-0.62), 0.24), [0, 0, 1], [1, 0, 0], 0.55, 1.4, 0.045);
        }
        if (sg === 1) {
          // the flank: two rows of plates shingled back, gaps at the waist showing pistons and gears
          for (let i = 0; i < 3; i++) { const x0 = 0.4 - i * 1.9; bplate(B, x0 - 0.15, x0 + 1.75, S(-0.55), S(0.15), PRL + (i === 1 ? 0.3 : 0), { nu: Q(5), nv: Q(4), o: 0.06, sh: 0.1, tp: 0.12 }); bplate(B, x0 - 0.1, x0 + 1.8, S(0.22), S(0.85), PRL, { nu: Q(5), nv: Q(4), o: 0.07, sh: 0.11 }); }
          for (let i = 0; i < 4; i++) { const x0 = 1.6 - i * 1.65; bplate(B, x0, x0 + 1.8, S(0.92), S(1.5), PRL + (i === 2 ? 0.3 : 0), { nu: Q(5), nv: Q(3), o: 0.1, sh: 0.12 }); }
          for (let i = 0; i < 5; i++) { const x0 = 2.3 - i * 1.45; bplate(B, x0, x0 + 1.35, S(-PI / 2 + 0.02), S(-0.85), PLAT + 0.2, { nu: Q(3), nv: Q(3), o: 0.03, sh: 0.05, th: 0.1 }); }
          strip(B, bzP([bodyPt(3.0, S(0.15), -0.12), bodyPt(0.5, S(0.2), -0.13), bodyPt(-2.0, S(0.18), -0.13), bodyPt(-4.9, S(0.12), -0.12)], 12), i => norm([0, s, 0.2]), 0.16, CH, 0.0);
          if (hi) { const a = bodyPt(2.6, S(-0.62), -0.1), b = bodyPt(-4.0, S(-0.5), -0.1); B.tube(a, lerp3(a, b, 0.55), 0.13, 0.13, PLAT + 0.2, { seg: 7, cap0: 'flat', cap1: 'flat' }); B.tube(lerp3(a, b, 0.5), b, 0.07, 0.07, GOLD, { seg: 6, cap0: false, cap1: 'flat' }); }
        }
        if (sg === 2) {
          // the haunch: a great rounded plate over the hip in two layers, the croup plates, the rump around the tail's root
          bplate(B, -8.9, -4.6, S(-0.45), S(0.75), PRL, { nu: Q(7), nv: Q(6), o: 0.1, sh: 0.06, cr: 0.16 });
          bplate(B, -8.2, -5.2, S(-0.15), S(0.55), PRL + 0.3, { nu: Q(6), nv: Q(5), o: 0.26, sh: 0.02, cr: 0.1, th: 0.1 });
          for (let i = 0; i < 3; i++) { const x0 = -5.2 - i * 1.7; bplate(B, x0 - 1.8, x0 + 0.2, S(0.82), S(1.5), PRL + (i === 1 ? 0.3 : 0), { nu: Q(5), nv: Q(3), o: 0.1, sh: 0.12 }); }
          bplate(B, -10.35, -8.6, S(-0.9), S(1.2), PRL, { nu: Q(4), nv: Q(6), o: 0.08, sh: 0.08 });
          for (let i = 0; i < 3; i++) { const x0 = -4.6 - i * 1.5; bplate(B, x0 - 1.4, x0, S(-PI / 2 + 0.02), S(-0.95), PLAT + 0.2, { nu: Q(3), nv: Q(3), o: 0.03, sh: 0.05, th: 0.1 }); }
          if (hi) curl(B, bodyPt(-6.6, S(0.2), 0.42), [1, 0, 0], [0, 0, 1], 0.7, 1.5, 0.05);
          strip(B, bzP([bodyPt(-4.2, S(0.1), -0.12), bodyPt(-6.0, S(-0.55), -0.1), bodyPt(-8.0, S(-0.6), -0.1), bodyPt(-9.6, S(0.1), -0.1)], 10), i => norm([0, s, 0]), 0.15, CH, 0.0);
        }
      }
      if (sg === 0) { // the heart's housing ring set into the chest (the heart's parts are posed on their own)
        B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [HEARTC[0] - 0.25, 0, HEARTC[2]]); bring(B, HEARTR * 1.32, 0.22, 0.3, 0.06, GOLD, Q(36), null, null, PLAT); latheZ(B, [[-0.4, 0.0, TI], [-0.4, HEARTR * 1.12, TI + 0.2]], TI, Q(24)); B.pop();
        if (k >= 2) { B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [HEARTC[0] - 0.1, 0, HEARTC[2]]); bring(B, HEARTR * 1.62, 0.07, 0.1, 0.02, RUNE, Q(40)); B.pop(); }
      }
    };
    M.tor0 = K3((B, k) => torso(B, 0, k)); yield; M.tor1 = K3((B, k) => torso(B, 1, k)); M.tor2 = K3((B, k) => torso(B, 2, k)); yield;
    /* the dorsal vertebra (along +z unit long, +x up / dorsal; radius ~1): a gold collar, a pearl ridge plate, a small blade; batched along the spine */
    M.dv = K3((B, k) => { B.tor([0, 0, 0.1], 0.62, 0.07, GOLD, { seg: Q(12), rseg: 4 }); shell(B, { z0: -0.1, z1: 1.15, r0: 0.72, r1: 0.8, p0: -0.95, p1: 0.95, pt: 0.35, th: 0.1, m: PRL, nu: Q(5), nv: Q(5), crown: 0.05 });
      B.crystal([0.75, 0, 0.25], [1.35 + 0.08 * k, 0, 0.95], 0.12, PRL, { n: 4, thin: 0.3, belly: 0.35, up: [0, 1, 0] }); if (k >= 2) B.crystal([0.82, 0, 0.35], [1.15, 0, 0.8], 0.05, AMB, { n: 4, thin: 0.5, up: [0, 1, 0] }); });
    M.gear = mk(B => { B.tor([0, 0, 0], 0.64, 0.06, GOLD + 0.3, { seg: LOQ ? 16 : 24, rseg: LOQ ? 3 : 4, teeth: LOQ ? 8 : 12, tooth: 0.07 }); B.tor([0, 0, 0], 0.46, 0.035, GOLD, { seg: Q(16), rseg: 4 }); latheZ(B, [[-0.05, 0.0, PLAT], [-0.05, 0.3, PLAT, 1], [0.05, 0.3, PLAT, 1], [0.05, 0.0, PLAT]], PLAT, Q(12)); });
    yield;
    /* ---- the shoulder blade (scapula: its frame z up the blade from the shoulder joint, x forward, +y outward): a broad armoured shield with
       a gold rim, the circular mechanism (a gold toothed ring and an amber core, posed separately as 'sdisc' / 'srot') ---- */
    M.scap = K3((B, k) => {
      fpl(B, [[0.0, 0.25, -0.2], [0.35, 0.55, 1.2], [0.2, 0.5, 2.6], [-0.35, 0.15, 3.7]], [0, 1, 0.1], 1.55, PRL, { th: 0.16, nu: Q(9), cup: -0.45, w: u => 1.55 * pow(sin(PI * (0.08 + 0.84 * u)), 0.5) * (1 - 0.3 * u) + 0.05 });
      fpl(B, [[0.25, 0.42, 0.3], [0.7, 0.75, 1.0], [0.75, 0.8, 1.9], [0.5, 0.62, 2.6]], [0.1, 1, 0.2], 0.62, PRL + 0.3, { th: 0.1, nu: Q(6), cup: -0.3 });
      fpl(B, [[-0.4, 0.45, 0.4], [-0.9, 0.68, 1.1], [-1.05, 0.66, 1.9], [-0.9, 0.5, 2.6]], [-0.1, 1, 0.2], 0.55, PRL, { th: 0.1, nu: Q(6), cup: -0.3 });
      if (!LOQ) for (let i = 0; i < 3; i++) B.crystal([0.15 - i * 0.5, 0.6, 3.0 - i * 0.2], [-0.4 - i * 0.6, 0.75, 4.3 - i * 0.3 + 0.15 * k], 0.16, PRL, { n: 4, thin: 0.35, belly: 0.3, up: [0, 1, 0] });
      B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0.05, 0.78, 1.55]); bring(B, 1.18, 0.16, 0.14, 0.05, GOLD, Q(32), null, null, PLAT); latheZ(B, [[-0.12, 0.0, TI], [-0.12, 1.02, TI + 0.2]], TI, Q(20)); B.pop();
    });
    M.sdisc = K3((B, k) => { B.tor([0, 0, 0], 1.0, 0.06, GOLD + 0.3, { seg: LOQ ? 24 : 40, rseg: 4, teeth: LOQ ? 12 : 20, tooth: 0.06 }); bring(B, 0.82, 0.06, 0.06, 0.015, RUNE, Q(32), null, null, GOLD);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B.box([cos(a) * 0.52, sin(a) * 0.52, 0], [0.26, 0.05, 0.04], 0.015, PLAT, null); }
      if (k >= 2) for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; B.crystal([cos(a) * 1.05, sin(a) * 1.05, 0], [cos(a) * 1.45, sin(a) * 1.45, 0], 0.08, GOLD, { n: 4, thin: 0.4, up: [0, 0, 1] }); } });
    M.srot = mk(B => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.surf((u, v) => { const r = lerp(0.22, 0.7, u), aa = a + (v - 0.5) * 0.4 + u * 0.35; return [r * cos(aa), r * sin(aa), 0.06 + (v - 0.5) * 0.08]; }, 3, 2, () => PLAT + 0.3, { e: (u, v) => (u > 0.9 || v < 0.05 || v > 0.95 ? 1 : 0) }); }
      gem(B, 0.28, AMB + 0.2, 1, 0.1); B.tor([0, 0, 0.02], 0.36, 0.05, GOLD, { seg: Q(16), rseg: 4 }); });
    yield;
    /* ---- the legs (Raziel's construction): a muscular upper limb (true length 1 along +z, its front +x) clad in overlapping plates, a lower
       limb (bone, plates, a conduit, a tendon actuator), a joint (a gear disc), the paws (the ankle's frame: x forward, z up, the sole at z 0) ---- */
    const upper = (B, hind) => {
      const rr = (z, ph) => { const b = (hind ? 0.66 : 0.6) + (hind ? 0.22 : 0.16) * sin(PI * min(1, z * 1.3)) - 0.22 * sstep(0.6, 1, z), c = cos(ph); return b * (1 + 0.16 * max(0, hind ? -c : c) * sin(PI * min(1, z * 1.5)) + 0.06 * sin(ph * 2) * (1 - z)); };
      B.surf((u, v) => { const z = u, ph = v * TAU, r = rr(z, ph) * 0.9; return [cos(ph) * r, sin(ph) * r * 0.9, z]; }, Q(12), Q(16), () => PRL + 0.2, { flip: true, e: () => 0, a: () => 0.7 });
      for (let r = 0; r < 3; r++) for (let j = 0; j < 4; j++) { const ph = -1.35 + j * 0.9 + (hind ? PI : 0) * 0, z0 = 0.04 + r * 0.29, d = [cos(ph), sin(ph) * 0.9, 0], rad = z => rr(z, ph) + 0.05;
        plate(B, { c: [add(mul(d, rad(z0)), [0, 0, z0]), add(mul(d, rad(z0 + 0.11) + 0.04), [0, 0, z0 + 0.11]), add(mul(d, rad(z0 + 0.22) + 0.04), [0, 0, z0 + 0.22]), add(mul(d, rad(z0 + 0.34)), [0, 0, z0 + 0.34])], nrm: d, w: u => 0.34 * pow(sin(PI * (0.05 + 0.9 * u)), 0.3) * (1 - 0.2 * r), cup: -0.45, th: 0.07, nu: Q(6), nv: 2, mat: PRL + ((r + j) % 2 ? 0.3 : 0), under: TI + 0.2, rimMat: GOLD, trim0: 0.74, endTrim: 2 }); }
      latheZ(B, [[0.86, 0.4, TI], [0.9, 0.47, GOLD, 1], [0.95, 0.47, GOLD, 1], [1.0, 0.38, TI]], TI, Q(16));
      { const pts = []; for (let i = 0; i <= 8; i++) { const z = 0.1 + i / 8 * 0.75, ph = PI * 0.62; pts.push([cos(ph) * rr(z, ph) * 0.95, sin(ph) * rr(z, ph) * 0.88, z]); } strip(B, pts, () => [-0.6, 0.8, 0], 0.08, CH, 0.01); }
    };
    const lower = (B, kind) => {   // kind 0 forearm, 1 shin, 2 metatarsus / pastern
      const r0 = kind === 2 ? 0.34 : 0.4;
      latheZ(B, [[0.0, r0, TI], [0.07, r0 + 0.08, TI + 0.2], [0.45, r0 + 0.02, TI + 0.2], [0.52, r0 + 0.06, GOLD, 1], [0.58, r0 + 0.06, GOLD, 1], [0.64, r0, TI + 0.2], [0.93, r0 - 0.08, TI + 0.2], [1.0, r0 - 0.1, TI]], TI, Q(14));
      plate(B, { c: [[r0 - 0.04, 0, 0.04], [r0 + 0.2, 0, 0.32], [r0 + 0.16, 0, 0.66], [r0 + 0.02, 0, 0.98]], nrm: [1, 0, 0], w: u => (r0 + 0.08) * pow(sin(PI * (0.05 + 0.9 * u)), 0.25), cup: -0.6, th: 0.1, nu: Q(8), nv: 3, mat: PRL, under: TI + 0.2, rimMat: GOLD, trim0: 0.72, endTrim: true });
      for (const s of [1, -1]) plate(B, { c: [[0.0, s * r0, 0.08], [0.1, s * (r0 + 0.14), 0.36], [0.06, s * (r0 + 0.12), 0.64], [-0.04, s * r0, 0.88]], nrm: [0.2, s, 0], w: () => 0.24, cup: -0.3, th: 0.08, nu: Q(6), nv: 2, mat: PRL + 0.3, under: TI + 0.2, rimMat: GOLD, trim0: 0.7, endTrim: true });
      for (const s of [1, -1]) { const pts = []; for (let i = 0; i <= 7; i++) pts.push([-0.1, s * (r0 + 0.05) * (1 - 0.15 * i / 7), 0.12 + i / 7 * 0.76]); strip(B, pts, () => [0, s, 0], 0.07, CH, 0.012); }
      if (kind < 2) { B.tube([-r0 - 0.02, 0, 0.12], [-r0 + 0.02, 0, 0.84], 0.08, 0.07, PLAT + 0.2, { seg: 8, cap0: 'flat', cap1: 'flat' }); B.tube([-r0 - 0.04, 0, 0.3], [-r0 - 0.02, 0, 0.6], 0.12, 0.12, TI, { seg: 8, cap0: 'flat', cap1: 'flat' }); }
    };
    M.fup = mk(B => upper(B, 0)); M.hup = mk(B => upper(B, 1)); M.flo = mk(B => lower(B, 0)); M.hlo = mk(B => lower(B, 1)); M.hmt = mk(B => lower(B, 2));
    M.joint = mk(B => { B.sph([0, 0, 0], 0.44, PLAT + 0.2, 14); for (const zs of [1, -1]) { B.push([1, 0, 0], [0, zs, 0], [0, 0, zs], [0, 0, 0.06 * zs]); B.ell([0, 0, 0], [0.58, 0.5, 0.42], PRL, { seg: Q(14), rings: Q(5), th1: PI * 0.48, cap: true, capM: GOLD }); B.tor([0, 0, 0.1], 0.5, 0.04, GOLD, { seg: Q(16), rseg: 3 }); B.pop(); } for (const s of [1, -1]) { B.push([0, 0, 1], [1, 0, 0], [0, s, 0], [0, 0, 0]); B.lathe([[0.0, 0.52, GOLD], [0.1, 0.48, GOLD, 1], [0.18, 0.34, PLAT], [0.22, 0.14, AMB], [0.23, 0.0, AMB]], GOLD, { seg: Q(18), edge: j => (j < 2 ? 1 : 0) }); B.tor([0, 0, 0.06], 0.5, 0.03, GOLD + 0.3, { seg: LOQ ? 12 : 20, rseg: 3, teeth: LOQ ? 6 : 10, tooth: 0.05 }); B.pop(); } });
    /* a paw: a broad metacarpal pad and four toes in an arc (front: a dewclaw), dark titanium pads, pearl knuckle armour; the claws posed alone.
       TOES (paw frame): each toe's base, its tip (the claw's root) and direction */
    const paw = (B, front) => {
      B.ell([0.15, 0, 0.42], [0.92, 0.8, 0.42], PRL + 0.2, { seg: Q(14), rings: Q(8) }); B.ell([0.1, 0, 0.1], [0.84, 0.72, 0.08], TI, { seg: Q(14), rings: Q(4) });
      for (const s3 of [1, -1]) fpl(B, [[-0.6, s3 * 0.55, 0.75], [-0.1, s3 * 0.78, 0.62], [0.4, s3 * 0.74, 0.5], [0.8, s3 * 0.5, 0.42]], [0, s3, 0.6], 0.34, PRL + 0.3, { th: 0.08, nu: Q(5), cup: -0.4 });
      fpl(B, [[-0.55, 0, 0.95], [-0.05, 0, 0.98], [0.45, 0, 0.82], [0.85, 0, 0.55]], [0, 0, 1], 0.62, PRL + 0.3, { th: 0.1, nu: Q(6), cup: -0.6 });
      latheZ(B, [[0.7, 0.42, PLAT], [0.85, 0.5, GOLD, 1], [1.0, 0.5, GOLD, 1], [1.15, 0.4, PLAT]], PLAT, Q(14), [-0.2, 0, 0]);
      for (const T of TOES[front ? 0 : 1]) { const [b0, tp] = T, d = norm(sub(tp, b0)), sd = norm(cross([0, 0, 1], d));
        // (v614) an armoured toe: a dark articulated core under two overlapping gold-rimmed plates, the distal one cupping over the claw's root
        B.ell(lerp3(b0, tp, 0.5), [0.36, 0.2, 0.17], TI + 0.2, { seg: Q(10), rings: Q(5) });
        { const TP = (u, h) => add(lerp3(add(b0, mul(d, -0.16)), add(tp, mul(d, 0.1)), u), [0, 0, h]);
          fpl(B, [TP(0, 0.24), TP(0.2, 0.34), TP(0.4, 0.35), TP(0.58, 0.29)], [0, 0, 1], 0.46, PRL, { th: 0.08, nu: Q(5), cup: -0.8 });
          fpl(B, [TP(0.42, 0.32), TP(0.62, 0.35), TP(0.82, 0.29), TP(1.0, 0.13)], norm(add([0, 0, 1], mul(d, 0.35))), 0.4, PRL + 0.3, { th: 0.08, nu: Q(5), cup: -0.85 }); }
        if (!LOQ) { B.push(d, sd, [0, 0, 1], tp); B.tor([0, 0, 0], 0.15, 0.04, GOLD, { seg: 10, rseg: 4 }); B.pop(); }
        B.ell(add(lerp3(b0, tp, 0.5), [0, 0, -0.16]), [0.24, 0.16, 0.06], TI, { seg: Q(8), rings: 3 }); }
    };
    const TOES = [[[[0.55, 0.5, 0.3], [1.05, 0.62, 0.28]], [[0.7, 0.18, 0.3], [1.28, 0.22, 0.26]], [[0.7, -0.18, 0.3], [1.28, -0.22, 0.26]], [[0.55, -0.5, 0.3], [1.05, -0.62, 0.28]], [[-0.1, 0.78, 0.6], [0.05, 0.98, 0.72]]],
      [[[0.5, 0.45, 0.3], [0.98, 0.56, 0.28]], [[0.62, 0.16, 0.3], [1.18, 0.2, 0.26]], [[0.62, -0.16, 0.3], [1.18, -0.2, 0.26]], [[0.5, -0.45, 0.3], [0.98, -0.56, 0.28]]]];
    M.pawF = mk(B => paw(B, 1)); M.pawH = mk(B => paw(B, 0));
    M.claw = mk(B => { { const pts = []; for (let i = 0; i <= 9; i++) { const g = i / 9 * 1.15; pts.push([0.98 * sin(g), 0, -0.98 * (1 - cos(g)) + 0.06 * sin(PI * i / 9)]); } sweep(B, pts, u => 0.21 * pow(1 - u, 0.75) + 0.01, HORN + 0.3, LOQ ? 5 : 7, 0.5, [0, 1, 0]); }   /* (v614: big hooked gold claws) */ B.tor([0.02, 0, 0], 0.15, 0.03, GOLD + 0.3, { seg: 8, rseg: 3 }); });
    M.pc = mk(B => { B.tube([0, 0, 0.02], [0, 0, 1], 0.13, 0.12, PLAT + 0.2, { seg: Q(8), cap0: 'flat', cap1: 'flat' }); B.tor([0, 0, 0.98], 0.13, 0.025, GOLD, { seg: Q(8), rseg: 3 }); B.ell([0, 0, 0], [0.11, 0.11, 0.11], GOLD + 0.3, { seg: Q(8), rings: 3 }); });   // a piston's cylinder
    M.pr = mk(B => { B.tube([0, 0, 0], [0, 0, 0.98], 0.06, 0.06, GOLD, { seg: Q(6), cap0: false, cap1: false }); B.ell([0, 0, 1], [0.1, 0.1, 0.1], GOLD + 0.3, { seg: Q(8), rings: 3 }); });   // and its rod
    yield;
    /* ---- the neck vertebra (along +z, dorsal +x): a dark drum, a gold collar, a pearl dorsal plate and flank plates (mostly under the mane) ---- */
    M.nk = mk(B => { latheZ(B, [[-0.05, 0.6, TI], [0.05, 0.72, GOLD, 1], [0.15, 0.68, TI + 0.2], [0.85, 0.66, TI + 0.2], [1.0, 0.6, TI]], TI, Q(12));
      shell(B, { z0: -0.05, z1: 1.15, r0: 0.82, r1: 0.9, p0: -1.3, p1: 1.3, pt: 0.3, th: 0.1, m: PRL, nu: Q(5), nv: Q(6) }); for (const s of [1, -1]) shell(B, { z0: 0.05, z1: 1.0, r0: 0.8, r1: 0.86, p0: s > 0 ? 1.5 : -2.6, p1: s > 0 ? 2.6 : -1.5, pt: 0.3, th: 0.08, m: PRL + 0.3, nu: Q(4), nv: Q(4) }); });
    /* ---- the lion's head (x forward along the skull, z up, y its left; the origin the occipital joint): a broad skull, the brow, a broad
       muzzle with a nose pad, wide cheekbones, layered facial armour, gold frames, golden eyes; the jaw and the cheek plates posed alone ---- */
    const hw = u => (u < 0.36 ? lerp(1.45, 2.05, sstep(0, 0.36, u)) : lerp(2.05, 1.22, sstep(0.36, 0.72, u)) - 0.16 * sstep(0.85, 1, u));
    const htop = u => (u < 0.28 ? lerp(1.5, 1.95, sstep(0, 0.28, u)) : u < 0.42 ? lerp(1.95, 1.72, sstep(0.28, 0.42, u)) : lerp(1.72, 1.12, sstep(0.42, 0.9, u)) - 0.5 * sstep(0.92, 1, u));
    const hbot = u => lerp(1.25, 0.62, sstep(0.25, 0.62, u)) - 0.12 * sstep(0.85, 1, u);
    const HZ0 = -0.35, hpt = (u, a) => { const x = lerp(-0.6, 5.95, u), ca = cos(a), sa = sin(a), w = hw(u) * (sa < 0 ? 1 - 0.1 * (-sa) : 1);
      return [x - 0.3 * sstep(0.9, 1, u) * (1 - abs(sa)) - 0.4 * sstep(0, 0.08, 0.08 - u) * (1 - abs(sa)), w * se(ca, 2.6), HZ0 + (sa > 0 ? htop(u) * se(sa, 2.2) : hbot(u) * se(sa, 2.8))]; };
    M.skull = K3((B, k) => {
      B.surf((u, v) => hpt(u, v * TAU), Q(22), Q(20), (u, v) => (sin(v * TAU) < -0.85 && u > 0.4 && u < 0.86 ? MOU : PRL + 0.2), { e: (u, v) => { const a = v * TAU; return sstep(0.92, 1, abs(cos(a))) * 0.5; }, a: u => 0.65 + 0.35 * u });
      // the forehead plate (engraved), the nose bridge: a platinum ridge from the brow's stop down the long muzzle, a gold keel
      fpl(B, [[0.6, 0, 1.75], [1.5, 0, 1.75], [2.4, 0, 1.55], [3.0, 0, 1.42]], [0, 0, 1], 1.0, PRL + 0.3, { th: 0.1, nu: Q(8), cup: -0.55 });
      fpl(B, [[2.6, 0, 1.5], [3.6, 0, 1.32], [4.6, 0, 1.12], [5.35, 0, 0.92]], [0.15, 0, 1], 0.5, PLAT + 0.3, { th: 0.08, nu: Q(9), cup: -0.6, w: u => 0.5 * (1 - 0.35 * u) + 0.02 });
      sweep(B, bzP([[0.8, 0, 1.98], [2.2, 0, 1.78], [3.9, 0, 1.4], [5.3, 0, 1.0]], 12), u => 0.05 * (1 - 0.4 * u), GOLD, 4, 0.6);
      // the nose: a broad leather of dark titanium (a rounded triangle down the muzzle's front) framed in gold, flared nostrils with gold curls
      fpl(B, [[5.15, 0, 1.0], [5.55, 0, 0.92], [5.82, 0, 0.76], [5.95, 0, 0.52]], [0.6, 0, 1], 0.55, GOLD + 0.3, { th: 0.14, nu: Q(7), cup: -0.35, w: u => 0.3 + 0.55 * sin(PI * min(1, 0.15 + u * 0.75)) - 0.2 * u * u, rim: GOLD });   // (v614: a broad bronze nose leather framed in gold)
      for (const s of [1, -1]) {
        B.push(norm([0.6, s * 0.45, -0.1]), norm([-s * 0.45, 0.6, 0.2]), [0, 0, 1], [5.78, s * 0.36, 0.66]); B.ell([0, 0, 0], [0.13, 0.05, 0.075], MOU, { seg: 8, rings: 4 }); B.pop();   // the nostrils: comma slits
        { const pts = []; for (let i = 0; i <= 8; i++) { const a = -0.6 + i / 8 * 2.6; pts.push([5.74 + 0.12 * cos(a), s * (0.36 + 0.18 * sin(a)), 0.7 + 0.1 * sin(a)]); } sweep(B, pts, () => 0.028, GOLD, 4, 0.6); }
        // the brow: a heavy ridge over a deep socket, angled down toward the nose (the scowl), gold-framed
        fpl(B, [[1.1, s * 1.62, 1.78], [1.95, s * 1.5, 1.74], [2.7, s * 1.2, 1.58], [3.3, s * 0.78, 1.42]], [0.25, s * 0.7, 1], 0.4, PRL, { th: 0.14, nu: Q(7), cup: -0.45 });
        sweep(B, bzP([[1.0, s * 1.9, 1.56], [1.9, s * 1.84, 1.5], [2.85, s * 1.5, 1.4], [3.45, s * 1.0, 1.24]], 10), () => 0.07, GOLD, 4, 0.6);
        // the eye: deep-set and narrowed under the brow, a dark socket, an emissive amber iris, a gold bezel
        // (v614) set forward and wide apart (the warp turns them further toward the front), large and lit gold under a lighter brow
        { const en = norm([0.55, s * 0.8, 0.12]), et = norm([-0.6 * 0.8, s * 0.55 * 0.8, 0.22]), eb = norm(cross(et, en)), EC = [2.82, s * 1.66, 1.04], ub = dot(eb, [0, 0, 1]) < 0 ? mul(eb, -1) : eb;
          B.push(et, en, ub, EC); B.ell([0, -0.02, 0], [0.58, 0.1, 0.24], TI, { seg: Q(12), rings: Q(5) }); B.ell([0, 0.07, 0], [0.5, 0.13, 0.19], EYE, { seg: Q(16), rings: Q(6) }); B.pop();
          const ey = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU; ey.push(add(EC, add(add(mul(et, 0.55 * cos(a)), mul(ub, 0.21 * sin(a) + 0.05 * cos(a) - 0.04 * cos(2 * a))), mul(en, 0.06)))); } sweep(B, ey, () => 0.045, GOLD, LOQ ? 3 : 4, 0.8); }
        // the cheekbone frame sweeping back into the mane
        sweep(B, bzP([[3.9, s * 1.32, 0.45], [2.7, s * 2.0, 0.32], [1.2, s * 2.12, 0.55], [-0.4, s * 1.85, 0.95]], 12), u => 0.07 * (1 - 0.3 * u), GOLD, 5, 0.6);
        // the muzzle: whisker pads (rounded, gold studs), the upper lip falling over the jaw, the snarl line from the nose to the lip's corner
        fpl(B, [[5.75, s * 0.45, 0.32], [5.15, s * 1.0, 0.24], [4.3, s * 1.32, 0.12], [3.4, s * 1.5, 0.02]], [0.35, s, 0.2], 0.55, PRL, { th: 0.13, nu: Q(7), cup: -0.5 });
        if (!LOQ) for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) B.ell([5.4 - i * 0.4, s * (0.9 + i * 0.13 + 0.02 * r), 0.44 - r * 0.2], [0.05, 0.05, 0.05], GOLD + 0.3, { seg: 6, rings: 3 });
        fpl(B, [[5.85, s * 0.38, -0.5], [5.1, s * 1.08, -0.7], [4.1, s * 1.38, -0.78], [3.1, s * 1.46, -0.68]], [0.2, s, -0.5], 0.38, PRL + 0.3, { th: 0.1, nu: Q(6), cup: -0.3 });
        sweep(B, bzP([[5.55, s * 0.55, 0.68], [5.1, s * 1.06, 0.48], [4.5, s * 1.4, 0.05], [3.6, s * 1.55, -0.42]], 10), u => 0.045 * (1 - 0.4 * u), GOLD, 4, 0.6);
        // the temple plates sweeping back into the mane, the horn's socket (a heavy gold ring on a platinum boss)
        for (let j = 0; j < 2; j++) fpl(B, [[1.6 - j * 0.3, s * (1.6 + 0.2 * j), 1.42 - 0.45 * j], [0.6 - j * 0.3, s * (1.72 + 0.2 * j), 1.36 - 0.45 * j], [-0.3 - j * 0.3, s * (1.6 + 0.2 * j), 1.1 - 0.45 * j], [-1.0 - j * 0.3, s * (1.35 + 0.2 * j), 0.75 - 0.45 * j]], [-0.2, s, 0.6 - 0.3 * j], 0.45, j ? PRL + 0.3 : PRL, { th: 0.1, nu: Q(6) });
        B.push(norm([0.2, s * 0.85, 0.5]), norm([1, -s * 0.2, 0]), norm(cross(norm([0.2, s * 0.85, 0.5]), norm([1, -s * 0.2, 0]))), [0.75, s * 1.35, 1.5]); latheZ(B, [[-0.35, 0.8, PLAT], [0.0, 0.9, GOLD, 1], [0.24, 0.84, GOLD, 1], [0.38, 0.62, TI]], PLAT, Q(18)); B.pop();
        // the upper fangs: a great canine and three incisors each side, the carnassials behind
        B.crystal([5.35, s * 0.82, -0.55], [5.45, s * 0.76, -1.65 - 0.08 * k], 0.18, HORN + 0.2, { n: 5, thin: 0.75, belly: 0.25, bend: 0.15, up: [1, 0, 0], seed: 1 });
        for (let i = 0; i < 3; i++) B.crystal([5.75 - i * 0.05, s * (0.12 + i * 0.18), -0.55], [5.79 - i * 0.05, s * (0.12 + i * 0.18), -0.85], 0.055, HORN + 0.2, { n: 4, thin: 0.7, up: [1, 0, 0], seed: i + 3 });
        if (!LOQ) for (let i = 0; i < 3; i++) B.crystal([4.7 - i * 0.48, s * (1.18 - 0.02 * i), -0.55], [4.72 - i * 0.48, s * 1.16, -0.88 + 0.04 * i], 0.08, HORN + 0.2, { n: 4, thin: 0.7, up: [1, 0, 0], seed: i + 6 });
        if (!LOQ) curl(B, [1.55, s * 1.82, 0.65], [1, 0, 0], [0, 0, 1], 0.32, 1.3, 0.03);
        strip(B, bzP([[4.6, s * 1.32, 0.62], [3.5, s * 1.66, 0.42], [2.0, s * 2.02, 0.15], [0.4, s * 1.8, 0.1]], 10), () => norm([0, s, 0.3]), 0.12, CH, 0.03);
        if (k >= 2) B.crystal([1.4, s * 1.6, 1.62], [0.3, s * 1.85, 2.3], 0.12, AMB, { n: 4, thin: 0.45, up: [0, s, 0] });
      }
      // the forehead's diadem: a gold band with small spikes, an amber gem at its centre
      sweep(B, bzP([[1.0, 1.6, 1.68], [1.25, 0.6, 2.06], [1.25, -0.6, 2.06], [1.0, -1.6, 1.68]], 14), () => 0.07, GOLD, 5, 0.6);
      for (let i = 0; i < (LOQ ? 3 : 5 + 2 * (k - 1)); i++) { const n = LOQ ? 3 : 5 + 2 * (k - 1), u = (i + 0.5) / n, p = bz([[1.0, 1.6, 1.68], [1.25, 0.6, 2.06], [1.25, -0.6, 2.06], [1.0, -1.6, 1.68]], u), L = 0.35 + 0.35 * sin(PI * u) + 0.08 * k; B.crystal(p, add(p, [0.1, 0, L]), 0.08, GOLD, { n: 4, thin: 0.5, up: [1, 0, 0] }); }
      B.push(norm([1, 0, 0.6]), [0, 1, 0], norm([-0.6, 0, 1]), [1.42, 0, 2.08]); gem(B, 0.2 + 0.02 * k, AMB, 0, 0.1); B.pop();
      B.ell([3.3, 0, -0.78], [1.4, 0.95, 0.32], MOU, { seg: Q(12), rings: Q(5) });
    });
    /* the lower jaw (hinge at JAWP; two stages: the mandible, and the chin plate posed alone): heavy, fangs, the tongue */
    M.jaw = mk(B => {
      const jp = (u, a) => { const x = 1.1 + 4.55 * u, w = lerp(1.38, 1.0, pow(u, 0.9)) - 0.28 * sstep(0.85, 1, u), dz = lerp(0.85, 0.6, u), zt = -0.66, ca = cos(a), sa = sin(a); return [x + 0.1 * sstep(0.8, 1, u) * (sa < 0 ? 1 : 0), w * se(ca, 2.4), sa > 0 ? zt + 0.06 * sa : zt + dz * se(sa, 2.4)]; };
      B.surf((u, v) => jp(u, v * TAU), Q(14), Q(14), (u, v) => (sin(v * TAU) > 0.3 && u < 0.86 && abs(cos(v * TAU)) < 0.8 ? MOU : PRL + 0.2), { e: (u, v) => sstep(0.9, 1, abs(cos(v * TAU))) * 0.6, a: u => 0.7 + 0.3 * u });
      for (const s of [1, -1]) { fpl(B, [[5.35, s * 0.62, -1.08], [4.3, s * 1.08, -1.28], [3.0, s * 1.3, -1.3], [1.6, s * 1.34, -1.18]], [0, s, -0.5], 0.36, PRL + 0.3, { th: 0.1, nu: Q(6) });
        sweep(B, bzP([jp(0.05, s > 0 ? -0.5 : PI + 0.5), jp(0.4, s > 0 ? -0.5 : PI + 0.5), jp(0.7, s > 0 ? -0.5 : PI + 0.5), jp(0.95, s > 0 ? -0.5 : PI + 0.5)].map(p => [p[0], p[1] * 1.04, p[2]]), 10), u => 0.045, GOLD, 4, 0.6);
        B.crystal([5.1, s * 0.74, -0.66], [5.17, s * 0.7, 0.28], 0.14, HORN + 0.2, { n: 5, thin: 0.75, belly: 0.25, bend: -0.12, up: [1, 0, 0], seed: 9 });
        for (let i = 0; i < 2; i++) B.crystal([5.52 - i * 0.05, s * (0.14 + i * 0.2), -0.64], [5.57 - i * 0.05, s * (0.14 + i * 0.2), -0.4], 0.05, HORN + 0.2, { n: 4, thin: 0.7, up: [1, 0, 0], seed: i + 11 });
        if (!LOQ) for (let i = 0; i < 3; i++) B.crystal([4.4 - i * 0.5, s * 1.06, -0.66], [4.42 - i * 0.5, s * 1.04, -0.4], 0.07, HORN + 0.2, { n: 4, thin: 0.7, up: [1, 0, 0], seed: i + 14 }); }
      B.surf((u, v) => { const a = v * PI, x = 1.6 + 3.3 * u, w = 0.62 * (1 - 0.5 * u * u); return [x, w * cos(a), -0.72 + 0.12 * sin(a) * (1 - u)]; }, Q(8), 4, () => MOU, { e: () => 0.2 });   // the tongue
    });
    M.chin = mk(B => { fpl(B, [[4.3, 0, -1.42], [4.95, 0, -1.46], [5.45, 0, -1.32], [5.7, 0, -0.95]], [0.3, 0, -1], 0.78, PRL, { th: 0.12, nu: Q(6), cup: -0.5 }); sweep(B, bzP([[4.1, 0, -1.52], [4.85, 0, -1.58], [5.5, 0, -1.42], [5.78, 0, -0.98]], 8), () => 0.05, GOLD, 4, 0.6); });
    M.cheek = mk(B => { for (let j = 0; j < 3; j++) fpl(B, [[3.9 - j * 0.45, 0.02 * j, 0.2 - 0.36 * j], [2.4 - j * 0.45, 0.2 + 0.05 * j, 0.05 - 0.34 * j], [0.6 - j * 0.4, 0.32 + 0.08 * j, 0.2 - 0.3 * j], [-1.3 - j * 0.35, 0.3 + 0.1 * j, 0.75 - 0.25 * j], ], [0.1, 1, 0.2], 0.44 - 0.05 * j, j === 1 ? PRL + 0.3 : PRL, { th: 0.09, nu: Q(6), under: TI + 0.2 }); });   // three layered cheek plates (+y side)
    for (const m of M.skull) if (m) warpM(m, hwarp); warpM(M.jaw, hwarp); warpM(M.chin, hwarp); warpM(M.cheek, hwarp, CHK0);   // (v614) the lion's proportions
    M.thr = mk(B => { latheZ(B, [[-0.2, 0.18, GOLD], [0, 0.3, GOLD, 1], [0.15, 0.22, GOLD]], GOLD, Q(10)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.surf((u, v) => { const r = lerp(0.25, 0.95, u), aa = a + v * 0.42 + u * 0.3; return [r * cos(aa), r * sin(aa), (v - 0.5) * 0.18]; }, 3, 2, () => PLAT, { e: (u, v) => (u > 0.9 ? 1 : 0) }); } B.tor([0, 0, 0], 1.0, 0.06, GOLD, { seg: Q(18), rseg: 4 }); });
    yield;
    /* ---- the horn: a segment (along +z unit long, radius 1 at its base; the taper applied per copy): a titanium core longer than its shell (the
       gaps of an unfolding horn show it), a pearl shell over the outside (+x), a gold collar, an energy channel on the inside, gold engraving;
       the tip (a pearl-and-gold point) and its prongs (the conductor's fork) ---- */
    M.hseg = K3((B, k) => {
      latheZ(B, [[-0.25, 0.62, TI], [-0.1, 0.7, TI + 0.2], [0.5, 0.66, TI + 0.2], [1.1, 0.6, TI + 0.2], [1.25, 0.5, TI]], TI, Q(12));
      latheZ(B, [[-0.02, 0.96, GOLD], [0.02, 1.0, GOLD, 1], [0.08, 1.0, GOLD, 1], [0.11, 0.96, GOLD]], GOLD, Q(16));
      shell(B, { z0: 0.06, z1: 1.12, r0: 0.97, r1: 0.94, p0: -2.94, p1: 2.94, pt: 0.02, th: 0.1, m: PRL + (k >= 2 ? 0.3 : 0), nu: Q(5), nv: Q(12), crown: 0.03 });
      B.surf((u, v) => { const a = PI + (v - 0.5) * 0.36, r = 0.95; return [r * cos(a), r * sin(a), lerp(0.1, 1.05, u)]; }, Q(4), 2, () => CH, { e: (u, v) => v, a: u => u });
      if (!LOQ) for (const p of [-1.2, 1.2]) B.surf((u, v) => { const a = p + (v - 0.5) * 0.1, r = 0.97; return [r * cos(a), r * sin(a), lerp(0.15, 1.0, u)]; }, 4, 1, () => GOLD + 0.2, { e: () => 0.5 });
    });
    M.htip = mk(B => { latheZ(B, [[-0.1, 0.9, GOLD], [0.05, 1.0, GOLD, 1], [0.2, 0.85, PRL], [1.0, 0.42, PRL], [1.6, 0.14, GOLD, 1], [1.95, 0.0, GOLD]], PRL, Q(14)); B.surf((u, v) => { const a = PI + (v - 0.5) * 0.6, z = lerp(0.2, 1.5, u), r = lerp(0.84, 0.2, u) + 0.02; return [r * cos(a), r * sin(a), z]; }, Q(4), 2, () => CH, { e: (u, v) => v, a: u => u }); });
    M.hprong = mk(B => { B.crystal([0, 0, 0], [0, 0, 1], 0.24, GOLD, { n: 5, thin: 0.6, belly: 0.3, base: 0.9, up: [1, 0, 0] }); B.crystal([0.02, 0, 0.1], [0.02, 0, 0.8], 0.1, AMB + 0.2, { n: 4, thin: 0.6, up: [1, 0, 0] }); });
    /* ---- the mane: major blades (shape 3) and minor ones (slender) ---- */
    M.mb = mk(B => mblade(B, BLD + 0.1, 3, Q, LOQ)); M.mbs = mk(B => mblade(B, BLD + 0.1, 3, Q, LOQ));
    yield;
    /* ---- the Thunder Heart (radius 1 about its centre; +z forward out of the chest): the plasma nucleus, a crystal star, three containment
       rings, four regulators, a turbine, the chest petals that unfold ---- */
    M.hnuc = mk(B => B.ell([0, 0, 0], [1, 1, 1], PLS, { seg: Q(24), rings: Q(14) }));
    M.hshl = mk(B => B.ell([0, 0, 0], [1, 1, 1], PLS + 0.2, { seg: Q(22), rings: Q(12) }));
    M.hstar = mk(B => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, L = i % 2 ? 0.7 : 1.15; B.crystal([0, 0, 0], [cos(a) * L, sin(a) * L, 0], i % 2 ? 0.12 : 0.18, AMB + 0.2, { n: 4, thin: 0.45, belly: 0.25, base: 0.8, up: [0, 0, 1] }); } gem(B, 0.32, AMB + 0.2, 1, 0.08); });
    M.hring = mk(B => { bring(B, 1, 0.06, 0.07, 0.02, GOLD, Q(40), null, null, PLAT); B.tor([0, 0, 0], 1.1, 0.025, GOLD + 0.3, { seg: LOQ ? 24 : 40, rseg: 3, teeth: LOQ ? 12 : 20, tooth: 0.035 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; B.box([cos(a) * 1.0, sin(a) * 1.0, 0], [0.08, 0.08, 0.1], 0.02, AMB); } });
    M.hrrune = mk(B => { bring(B, 1, 0.05, 0.05, 0.015, RUNE, Q(44), null, null, GOLD); });
    M.hreg = mk(B => { B.tube([0, 0, -0.5], [0, 0, 0.5], 0.26, 0.26, PLAT + 0.2, { seg: Q(10), cap0: 'flat', cap1: 'flat' }); B.tube([0, 0, -0.22], [0, 0, 0.22], 0.275, 0.275, CH, { seg: Q(10), cap0: false, cap1: false });
      for (const z of [-0.5, 0.5]) { B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, z]); latheZ(B, [[-0.08, 0.3, GOLD], [0, 0.32, GOLD, 1], [0.08 * sign(z), 0.2, GOLD]], GOLD, Q(10)); B.pop(); } });
    M.hturb = mk(B => { latheZ(B, [[-0.08, 0.16, GOLD], [0, 0.22, GOLD, 1], [0.08, 0.16, GOLD]], GOLD, Q(10)); B.tor([0, 0, 0], 0.8, 0.035, PLAT, { seg: Q(24), rseg: 4 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; B.surf((u, v) => { const r = lerp(0.2, 0.8, u), aa = a + (v - 0.5) * 0.3 + u * 0.45; return [r * cos(aa), r * sin(aa), (v - 0.5) * 0.14 * (1 - 0.5 * u)]; }, 3, 2, () => (i % 2 ? PLAT + 0.3 : TI), { e: (u, v) => (u > 0.9 || v < 0.05 || v > 0.95 ? 1 : 0) }); } });
    M.hpet = mk(B => shell(B, { z0: -0.6, z1: 0.6, r0: 1.0, r1: 1.0, p0: -0.3, p1: 0.3, pt: 0.25, th: 0.12, m: PRL, nu: Q(5), nv: Q(5), crown: 0.06 }));
    yield;
    /* ---- the Crown of Leo (about +z, radius 1 = CROWNR): the outer ring (a bevelled gold band, inscriptions, teeth; the spikes upward), the
       middle rune ring, the inner ring with the Leo emblem's spokes, a crystal node (amber in a gold setting), the star nucleus, a spike
       (posed alone when the crown splits into its storm mechanism) ---- */
    M.crO = K3((B, k) => {
      bring(B, 1, 0.07, 0.09, 0.025, GOLD, Q(56), null, null, PLAT); bring(B, 1, 0.035, 0.1, 0.01, RUNE, Q(56)); B.tor([0, 0, -0.09], 1.08, 0.02, GOLD + 0.3, { seg: LOQ ? 30 : 60, rseg: 3, teeth: LOQ ? 15 : 30, tooth: 0.03 });
      const ns = 12 + 4 * (k - 1); for (let i = 0; i < ns; i++) { const a = i / ns * TAU, big = i % 2 === 0, L = big ? 0.55 + 0.08 * k : 0.3, p = [cos(a), sin(a), 0.08]; B.crystal(p, add(p, [cos(a) * 0.06, sin(a) * 0.06, L]), big ? 0.07 : 0.045, GOLD, { n: 4, thin: 0.45, belly: 0.25, up: [cos(a), sin(a), 0] });
        if (big && !LOQ) { B.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [cos(a) * 1.0, sin(a) * 1.0, 0.1]); curl(B, [0, 0.06, 0.06], [0, 1, 0], [0, 0, 1], 0.1, 1.2, 0.012); curl(B, [0, -0.06, 0.06], [0, -1, 0], [0, 0, 1], 0.1, 1.2, 0.012); B.pop(); } }
      if (k >= 2) bring(B, 1.18, 0.025, 0.04, 0.01, GOLD + 0.3, Q(48));
    });
    M.crM = mk(B => { bring(B, 1, 0.05, 0.05, 0.015, RUNE, Q(48), null, null, GOLD); B.tor([0, 0, 0], 1.08, 0.02, GOLD, { seg: 40, rseg: 3, teeth: 20, tooth: 0.03 }); });
    M.crI = mk(B => { bring(B, 1, 0.06, 0.05, 0.015, GOLD, Q(40), null, null, PLAT); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + PI / 6; B.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1]); B.box([0.6, 0, 0], [0.38, 0.025, 0.02], 0.008, GOLD); B.pop(); }
      // the Leo emblem: the sign drawn as a swept gold line (a loop and a tail curling out)
      { const pts = []; for (let i = 0; i <= 20; i++) { const a = PI * 0.15 + i / 20 * PI * 1.75; pts.push([-0.12 + 0.17 * cos(a), 0.06 + 0.17 * sin(a), 0.02]); } const t2 = bzP([[-0.12 + 0.17 * cos(PI * 1.9), 0.06 + 0.17 * sin(PI * 1.9), 0.02], [0.12, -0.25, 0.02], [0.32, 0.1, 0.02], [0.28, -0.3, 0.02]], 10); sweep(B, pts.concat(t2.slice(1)), () => 0.025, GOLD + 0.3, 5, 0.6); } });
    M.crN = mk(B => { B.crystal([0, 0, -0.12], [0, 0, 0.32], 0.11, AMB + 0.2, { n: 6, thin: 1, belly: 0.4, base: 0.5, up: [1, 0, 0] }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; B.tube([cos(a) * 0.04, sin(a) * 0.04, -0.14], [cos(a) * 0.13, sin(a) * 0.13, 0.1], 0.018, 0.012, GOLD, { seg: 4, cap0: false, cap1: 'round' }); } B.tor([0, 0, -0.12], 0.08, 0.02, GOLD, { seg: 8, rseg: 3 }); });
    M.crS = mk(B => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, L = i % 2 ? 0.28 : 0.5; B.crystal([0, 0, 0], [cos(a) * L, sin(a) * L, 0], i % 2 ? 0.05 : 0.08, AMB + 0.2, { n: 4, thin: 0.5, belly: 0.25, base: 0.9, up: [0, 0, 1] }); } for (const zz of [1, -1]) B.crystal([0, 0, 0], [0, 0, zz * 0.32], 0.07, AMB + 0.2, { n: 4, thin: 1, up: [1, 0, 0] }); });
    M.crC = mk(B => B.ell([0, 0, 0], [1, 1, 1], PLS, { seg: Q(18), rings: Q(10) }));
    M.crP = mk(B => { B.crystal([0, 0, 0], [0, 0, 1], 0.12, GOLD, { n: 4, thin: 0.45, belly: 0.25, base: 0.8, up: [1, 0, 0] }); B.crystal([0, 0, 0.1], [0, 0, 0.75], 0.05, AMB + 0.2, { n: 4, thin: 0.6, up: [1, 0, 0] }); });
    yield;
    /* ---- the serpent: the vertebra in two regions (core and dorsal plate posed apart so the plates slide; Jörmungandr's construction in white,
       gold and titanium with gold conduits), the head (an elegant angular skull, narrow golden eyes, swept horns), its jaw ---- */
    const RG = [{ cr: 0.56, fl: [1.0, 2.2], fl2: 1, gem: 1, act: 1, pl: 1.2, pl2: 1, bl: 0.13 }, { cr: 0.58, fl: [1.15, 2.1], fl2: 0, gem: 0, act: 0, pl: 1.0, pl2: 0, bl: 0.1 }];
    const svcore = (B, k, g, ri) => {
      latheZ(B, [[-0.1, 0.36, TI], [-0.02, 0.5, TI, 1], [0.06, g.cr + 0.06, GOLD, 1], [0.16, g.cr, TI + 0.2], [0.5, g.cr - 0.07, TI + 0.2], [0.82, g.cr, TI + 0.2], [0.93, g.cr + 0.04, TI, 1], [1.04, 0.42, TI]], TI, Q(ri ? 10 : 12));
      B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0.05]); bring(B, g.cr + 0.1, 0.07, 0.06, 0.02, GOLD, LOQ ? 7 : Q(ri ? 14 : 18), null, null, PLAT); B.pop();
      for (const s of [1, -1]) {
        shell(B, { z0: 0.03, z1: 1.1, r0: 0.9, r1: 1.0, p0: s > 0 ? g.fl[0] : -g.fl[1], p1: s > 0 ? g.fl[1] : -g.fl[0], pt: 0.28, th: 0.08, m: PRL + 0.3, nu: Q(5), nv: Q(ri ? 3 : 5) });
        if (g.fl2 && !LOQ) shell(B, { z0: 0.1, z1: 0.92, r0: 1.0, r1: 1.07, p0: s > 0 ? 1.25 : -1.95, p1: s > 0 ? 1.95 : -1.25, pt: 0.4, th: 0.06, m: PRL, nu: Q(4), nv: Q(4), crown: 0.03 });
        const ca = s * (ri ? 2.1 : 2.37); B.surf((u, v) => { const a = ca + s * (v - 0.5) * (ri ? 0.18 : 0.26), r = 0.82 + 0.03 * sin(PI * v); return [r * cos(a), r * sin(a), u]; }, Q(4), 2, () => CH, { e: (u, v) => v, a: u => u });
        if (g.gem || k >= 3) { const a = s * 1.62; B.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [1.02 * cos(a), 1.02 * sin(a), 0.5]); if (LOQ) B.ell([0, 0, 0], [0.12, 0.12 + 0.02 * k, 0.16], AMB, { seg: 6, rings: 3 }); else gem(B, 0.11 + 0.02 * k, AMB, 0, 0.1); B.pop(); }
        if (g.act) { const a = s * 1.25, b0 = [0.62 * cos(a), 0.62 * sin(a), 0.12], b1 = [0.9 * cos(a), 0.9 * sin(a), 0.78]; B.tube(b0, lerp3(b0, b1, 0.55), 0.05, 0.05, PLAT + 0.2, { seg: 5, cap0: false, cap1: 'flat' }); B.tube(lerp3(b0, b1, 0.45), b1, 0.03, 0.03, GOLD, { seg: 4, cap0: false, cap1: false }); }
        if (k >= 2) { const a = s * 0.96; B.tube([1.0 * cos(a), 1.0 * sin(a), 0.14], [1.0 * cos(a), 1.0 * sin(a), 0.94], 0.04, 0.04, GOLD, { seg: 4, cap0: false, cap1: false }); }
        if (ri && k >= 2) fpl(B, [[0.1, s * 0.92, 0.2], [0.05, s * 1.25, 0.45], [-0.02, s * 1.42, 0.75], [-0.06, s * 1.45, 1.0]], [0.2, s, 0], 0.22, PRL, { th: 0.05, nu: 3 });
      }
      shell(B, { z0: 0.02, z1: 1.06, r0: 0.8, r1: 0.86, p0: 2.52, p1: TAU - 2.52, pt: 0.12, th: 0.06, m: PLAT + 0.2, nu: Q(4), nv: Q(ri ? 3 : 5) });
    };
    const svplate = (B, k, g, ri) => {
      shell(B, { z0: -0.06, z1: 1.2, r0: 0.95, r1: 1.08, p0: -g.pl, p1: g.pl, pt: ri ? 0.5 : 0.4, th: 0.1, m: PRL, nu: Q(6), nv: Q(ri ? 5 : 7), flare: 0.07, crown: 0.05 });
      if (g.pl2 || k >= 2) shell(B, { z0: 0.14, z1: 0.98, r0: 1.1, r1: 1.18, p0: -0.52, p1: 0.52, pt: 0.55, th: 0.06, m: PRL + 0.3, nu: Q(4), nv: Q(5), crown: 0.04 });
      if (g.pl2 && k >= 2) shell(B, { z0: 0.3, z1: 0.86, r0: 1.2, r1: 1.24, p0: -0.24, p1: 0.24, pt: 0.6, th: 0.04, m: GOLD, nu: 3, nv: 3, cov: false });
      B.crystal([1.1, 0, 0.3], [1.3 + g.bl * 0.6 + 0.06 * k, 0, 0.92], g.bl, PRL, { n: 4, thin: 0.3, belly: 0.35, up: [0, 1, 0] });
      if (k >= 3 || ri === 0) B.crystal([1.14, 0, 0.42], [1.42, 0, 0.8], 0.06, AMB, { n: 4, thin: 0.5, up: [0, 1, 0] });
    };
    for (const [nm, ri] of [['U', 0], ['T', 1]]) { M['svc' + nm] = K3((B, k) => svcore(B, k, RG[ri], ri)); M['svp' + nm] = K3((B, k) => svplate(B, k, RG[ri], ri)); }
    M.sgear = mk(B => { B.tor([0, 0, 0], 0.64, 0.05, GOLD + 0.3, { seg: LOQ ? 16 : 24, rseg: LOQ ? 3 : 4, teeth: LOQ ? 8 : 12, tooth: 0.06 }); B.tor([0, 0, 0], 0.5, 0.03, GOLD, { seg: Q(16), rseg: 4 }); });
    yield;
    const snout = (u, a) => { const x = 1.2 + 4.0 * u, w = lerp(0.95, 0.24, pow(u, 0.8)), ht = lerp(0.9, 0.22, pow(u, 0.9)) + 0.05 * sin(PI * u), hb = lerp(0.42, 0.16, u), zm = -0.08 - 0.1 * u - 0.18 * sstep(0.82, 1, u), ca = cos(a), sa = sin(a);
      return [x - 0.22 * sstep(0.85, 1, u) * max(0, -sa), w * se(ca, 1.7), zm + (sa > 0 ? ht * se(sa, 1.8) : hb * se(sa, 3.0))]; };
    const snW = u => lerp(0.95, 0.24, pow(u, 0.8)), mouthZ = u => -0.08 - 0.1 * u - 0.18 * sstep(0.82, 1, u) - lerp(0.42, 0.16, u);
    M.shead = K3((B, k) => {
      B.ell([0.6, 0, 0.35], [1.4, 0.95, 0.85], PRL + 0.2, { seg: Q(16), rings: Q(10) });
      B.surf((u, v) => snout(u, v * TAU), Q(16), Q(16), (u, v) => (sin(v * TAU) < -0.55 ? MOU : PRL), { e: (u, v) => { const a = v * TAU; return max(sstep(0.93, 1, sin(a)) * 0.9, sstep(0.9, 1, abs(cos(a))) * 0.6); }, a: u => u });
      fpl(B, [[1.7, 0, 0.95], [2.9, 0, 0.78], [4.1, 0, 0.5], [5.0, 0, 0.28]], [0, 0, 1], 0.32, PRL + 0.3, { th: 0.07, nu: Q(8), cup: -0.5 });
      sweep(B, bzP([[1.8, 0, 1.0], [1.0, 0, 1.2], [0.0, 0, 1.2], [-0.8, 0, 0.92]], 8), () => 0.065, GOLD, 4, 0.6);
      for (const s of [1, -1]) {
        fpl(B, [[4.9, s * 0.28, 0.1], [3.8, s * 0.64, 0.2], [2.8, s * 0.86, 0.2], [2.0, s * 0.95, 0.16]], [0, s, 0.5], 0.22, PRL, { th: 0.06, nu: Q(7) });
        fpl(B, [[3.1, s * 0.62, 0.74], [2.4, s * 0.84, 0.95], [1.6, s * 0.92, 1.06], [0.7, s * 0.84, 1.1]], [0, s * 0.45, 1], 0.3, PRL, { th: 0.07, nu: Q(7) });
        B.push(norm([1, -s * 0.22, -0.18]), norm([s * 0.22, 1, 0]), [0, 0, 1], [2.55, s * 0.8, 0.58]); B.ell([0, 0, 0], [0.6, 0.1, 0.13], TI, { seg: Q(12), rings: Q(5) }); B.ell([0.05, s * 0.09, 0.01], [0.55, 0.08, 0.1], EYE + 0.2, { seg: Q(12), rings: Q(5) }); B.pop();
        { const ey = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU; ey.push([2.55 + 0.68 * cos(a), s * (0.86 + 0.03 * sin(a)), 0.58 + 0.19 * sin(a) - 0.03 * cos(a)]); } sweep(B, ey, () => 0.032, GOLD, LOQ ? 3 : 4, 0.8); }
        B.crystal([3.4, s * 0.8, 0.82], [1.4, s * 1.08, 1.3], 0.11, PRL, { n: 4, thin: 0.35, belly: 0.4, base: 0.12, cap: false, up: [0, 0, 1] });
        for (let j = 0; j < 3; j++) fpl(B, [[0.6 - j * 0.15, s * (0.55 + 0.15 * j), 1.0 - 0.25 * j], [-0.3 - j * 0.2, s * (0.72 + 0.15 * j), 0.9 - 0.28 * j], [-1.1 - j * 0.2, s * (0.82 + 0.12 * j), 0.66 - 0.3 * j], [-1.6 - j * 0.15, s * (0.82 + 0.1 * j), 0.32 - 0.3 * j]], [-0.3, s, 0.8 - 0.3 * j], 0.38 - 0.04 * j, j === 1 ? PRL + 0.3 : PRL, { th: 0.07, nu: Q(6) });
        B.ell([1.0, s * 0.82, -0.36], [0.7, 0.2, 0.34], TI + 0.2, { seg: Q(12), rings: Q(6) });
        B.push([1, 0, 0], [0, 0, s], [0, -s, 0], [0.5, s * 0.95, -0.46]); bring(B, 0.3, 0.07, 0.07, 0.02, GOLD, Q(16), null, null, TI); B.pop();
        { const pts = []; for (let i = 0; i <= 12; i++) { const u = 0.05 + i / 12 * 0.9, p = snout(u, s > 0 ? PI / 2 - 0.9 : -PI / 2 + 0.9); pts.push([p[0], p[1] * 1.03, p[2]]); } sweep(B, pts, u => 0.032 * (1 - 0.5 * u), GOLD, 4, 0.6); }
        { const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([2.3 - 3.0 * u, s * (0.92 + 0.08 * sin(PI * u)), 0.3 + 0.22 * sin(PI * u) - 0.22 * u]); } strip(B, pts, () => norm([0, s, 0.3]), 0.12, CH, 0.03); }
        for (let i = 0; i < 5; i++) { const u = 0.95 - i * 0.14, x = 1.2 + 4.0 * u, w = snW(u) * 0.78, z = mouthZ(u) + 0.02, L = 0.38 - 0.035 * i + (i === 1 ? 0.14 : 0); B.crystal([x, s * w, z], [x + 0.06, s * w * 0.88, z - L], 0.055 + 0.005 * (5 - i), HORN + 0.2, { n: 4, thin: 0.7, belly: 0.25, up: [1, 0, 0], seed: i }); }
      }
      B.ell([1.15, 0, -0.42], [0.5, 0.5, 0.32], MOU, { seg: Q(10), rings: Q(5) });
      B.push(norm([1, 0, 0.5]), [0, 1, 0], norm([-0.5, 0, 1]), [2.2, 0, 1.05]); gem(B, 0.17 + 0.03 * k, AMB, 0, 0.1); B.pop();
    });
    M.sjaw = mk(B => {
      const jp = (u, a) => { const x = 0.5 + 4.4 * u, w = lerp(0.8, 0.18, pow(u, 0.85)), dz = lerp(0.55, 0.14, u), zt = -0.5 - 0.04 * u, ca = cos(a), sa = sin(a); return [x, w * se(ca, 1.8), sa > 0 ? zt + 0.05 * sa : zt + dz * se(sa, 2.2)]; };
      B.surf((u, v) => jp(u, v * TAU), Q(12), Q(12), (u, v) => (sin(v * TAU) > 0.3 ? MOU : PRL), { e: (u, v) => sstep(0.9, 1, abs(cos(v * TAU))) * 0.7, a: u => u });
      for (const s of [1, -1]) { fpl(B, [[4.3, s * 0.24, -0.6], [3.3, s * 0.5, -0.74], [2.2, s * 0.7, -0.8], [1.1, s * 0.8, -0.76]], [0, s, -0.4], 0.26, PRL + 0.3, { th: 0.06, nu: Q(6) });
        for (let i = 0; i < 4; i++) { const u = 0.9 - i * 0.16, p = jp(u, s > 0 ? 0.35 : PI - 0.35); B.crystal([p[0], p[1] * 0.92, p[2]], [p[0] - 0.04, p[1] * 0.86, p[2] + 0.3 - 0.03 * i], 0.05, HORN + 0.2, { n: 4, thin: 0.7, belly: 0.25, up: [1, 0, 0], seed: i + 7 }); } }
      B.surf((u, v) => { const a = v * PI, x = 0.9 + 3.0 * u, w = 0.3 * (1 - 0.6 * u * u); return [x, w * cos(a), -0.56 + 0.08 * sin(a) * (1 - u)]; }, Q(8), 4, () => MOU, { e: () => 0.2 });
    });
    M.shorn = mk(B => { const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push([0.4 * u * u, 0.0, u * (1 - 0.12 * u)]); } sweep(B, pts, u => 0.12 * pow(1 - u, 0.8) + 0.005, HORN, Q(8), 0.1);
      for (const u of [0.06, 0.16, 0.27]) B.tor([0.4 * u * u, 0, u * (1 - 0.12 * u)], 0.12 * pow(1 - u, 0.8) + 0.014, 0.016, GOLD, { seg: Q(10), rseg: 3 }); });
    M.scrb = mk(B => { plate(B, { c: [[0, 0, 0], [0, 0.05, 0.35], [0, 0.04, 0.7], [0, -0.06, 1]], nrm: [1, 0, 0], w: u => 0.22 * pow(sin(PI * min(1, 0.06 + u)), 0.6) * (1 - 0.65 * u) + 0.008, cup: -0.1, th: 0.04, nu: Q(8), nv: 2, mat: BLD, under: BLD, rimMat: GOLD, trim0: 0.7 }); });
    yield;
    /* ---- the wings (Jörmungandr's parts in pearl, gold and amber): the mount, the turbine's housing, rotor and core, a spar, a joint, a piston,
       the blades ---- */
    M.mount = mk(B => { B.tube([0, 0, -0.2], [0, 0, 0.7], 0.5, 0.44, PLAT + 0.3, { seg: Q(12), cap0: 'flat', cap1: 'flat' }); B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0.15]); bring(B, 0.58, 0.08, 0.1, 0.03, GOLD, Q(18), null, null, PLAT); B.pop();
      for (const s of [1, -1]) { B.tube([s * 0.52, 0, -0.3], [s * 0.52, 0, 0.3], 0.11, 0.11, PLAT + 0.2, { seg: 6 }); B.tube([s * 0.52, 0, 0.25], [s * 0.44, 0, 0.95], 0.055, 0.055, GOLD, { seg: 5 }); } });
    M.thouse = K3((B, k) => {
      bring(B, 1, 0.13, 0.17, 0.04, GOLD, Q(32), null, null, PLAT); B.tor([0, 0, -0.06], 1.17, 0.035, GOLD + 0.3, { seg: LOQ ? 24 : 48, rseg: LOQ ? 3 : 4, teeth: LOQ ? 12 : 24, tooth: 0.05 });
      latheZ(B, [[-0.22, 0.0, TI + 0.2], [-0.22, 0.88, TI + 0.2], [-0.12, 0.94, PLAT, 1]], PLAT, Q(24));
      if (!LOQ) { for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; B.push([cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [cos(a) * 0.6, sin(a) * 0.6, -0.19]); B.box([0, 0, 0], [0.16, 0.035, 0.03], 0.01, TI); B.pop(); }
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.ell([cos(a) * 1.0, sin(a) * 1.0, 0.19], [0.04, 0.04, 0.03], GOLD + 0.3, { seg: 6, rings: 3 }); } }
      for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; B.crystal([cos(a) * 1.1, sin(a) * 1.1, 0], [cos(a) * (1.62 + 0.08 * k), sin(a) * (1.62 + 0.08 * k), -0.1], 0.12, PLAT + 0.2, { n: 4, thin: 0.35, up: [0, 0, 1] }); }
      for (let i = 0; i < 3; i++) { const a = PI * 0.15 + i * 0.35; B.tube([cos(a) * 1.08, sin(a) * 1.08, -0.05], [cos(a) * 1.32, sin(a) * 1.32, -0.05], 0.07, 0.06, GOLD, { seg: 6, cap1: 'flat' }); B.ell([cos(a) * 1.33, sin(a) * 1.33, -0.05], [0.05, 0.05, 0.05], TI, { seg: 6, rings: 3 }); }
      bring(B, 0.86, 0.04, 0.05, 0.01, RUNE, Q(32)); if (k >= 2) bring(B, 1.32, 0.03, 0.04, 0.01, GOLD, Q(40));
    });
    M.trotor = mk(B => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; for (const z0 of [0.025, -0.025]) B.surf((u, v) => { const r = lerp(0.3, 0.86, u), aa = a + (v - 0.5) * 0.42 + u * 0.32; return [r * cos(aa), r * sin(aa), z0 + (v - 0.5) * 0.16]; }, 3, 2, () => PLAT + 0.3, { e: (u, v) => (u > 0.9 || v < 0.05 || v > 0.95 ? 1 : 0), flip: z0 < 0 }); }
      latheZ(B, [[-0.1, 0.24, GOLD], [0.0, 0.34, GOLD, 1], [0.1, 0.24, GOLD]], GOLD, Q(14)); });
    M.tcore = mk(B => { gem(B, 0.38, AMB + 0.2, 1, 0.12); B.tor([0, 0, 0], 0.5, 0.06, GOLD, { seg: Q(18), rseg: 5 }); B.tor([0, 0, 0], 0.62, 0.025, AMB, { seg: Q(18), rseg: 4 }); B.ell([0, 0, -0.12], [0.86, 0.86, 0.05], PLS, { seg: Q(24), rings: Q(6) }); });
    M.wbone = K3((B, k) => {
      latheZ(B, [[0, 0.36, GOLD], [0.06, 0.44, GOLD, 1], [0.14, 0.36, PLAT + 0.2], [0.5, 0.33, PLAT + 0.2], [0.53, 0.38, GOLD, 1], [0.56, 0.33, PLAT + 0.2], [0.85, 0.29, PLAT + 0.2], [0.92, 0.36, GOLD, 1], [1.0, 0.28, GOLD]], PLAT + 0.2, Q(12));
      fpl(B, [[0, 0.3, 0.04], [0.05, 0.46, 0.35], [0.03, 0.43, 0.65], [0, 0.3, 0.96]], [0, 1, 0], 0.4, PRL, { nu: Q(6), th: 0.07, cup: -0.8 }); fpl(B, [[0, -0.3, 0.06], [0.04, -0.44, 0.36], [0.02, -0.42, 0.64], [0, -0.3, 0.94]], [0, -1, 0], 0.36, PRL + 0.3, { nu: Q(5), th: 0.06, cup: -0.8 });
      if (k >= 2) fpl(B, [[0.05, 0.42, 0.2], [0.08, 0.55, 0.42], [0.06, 0.52, 0.62], [0.04, 0.42, 0.8]], [0, 1, 0], 0.26, PRL + 0.3, { nu: Q(5), th: 0.05, cup: -0.8 });
      if (!LOQ) for (let i = 0; i < 6; i++) for (const s2 of [1, -1]) B.ell([s2 * 0.28, 0.14, 0.2 + i * 0.12], [0.03, 0.03, 0.03], GOLD, { seg: 6, rings: 3 });
      const pts = []; for (let i = 0; i <= 6; i++) pts.push([0.31, 0, 0.1 + i * 0.13]); strip(B, pts, () => [1, 0, 0], 0.2, CH, 0.03); strip(B, pts.map(p => [0.0, 0.36, p[2]]), () => [0, 1, 0], 0.12, CH, 0.12);
      if (k >= 3) for (let i = 0; i < 2; i++) B.crystal([0, 0.4, 0.3 + i * 0.35], [0, 0.85, 0.1 + i * 0.35], 0.06, AMB, { n: 4, thin: 0.4, up: [1, 0, 0] });
    });
    M.mring = mk(B => { B.tor([0, 0, 0], 0.62, 0.05, GOLD + 0.3, { seg: LOQ ? 16 : 24, rseg: 3, teeth: LOQ ? 8 : 12, tooth: 0.07 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; B.box([cos(a) * 0.62, sin(a) * 0.62, 0], [0.07, 0.07, 0.07], 0, AMB); } });
    M.wjoint = mk(B => { B.ell([0, 0, 0], [0.5, 0.5, 0.5], GOLD, { seg: Q(12), rings: Q(6) }); B.push([1, 0, 0], [0, 0, 1], [0, -1, 0]); bring(B, 0.56, 0.08, 0.18, 0.03, GOLD + 0.3, Q(22), null, null, PLAT); B.pop(); B.ell([0.42, 0, 0], [0.12, 0.12, 0.12], AMB, { seg: 8, rings: 4 }); });
    M.fb = mk(B => mblade(B, BLD, 0, Q, LOQ)); M.fl = mk(B => mblade(B, BLD, 1, Q, LOQ)); M.fs = mk(B => mblade(B, BLD + 0.3, 2, Q, LOQ));
    M.fc = mk(B => { B.crystal([0, 0, 0.05], [0, 0, 1], 0.36, BLD + 0.2, { n: 6, thin: 0.26, belly: 0.42, base: 0.45, jit: 0, rot: 0, up: [1, 0, 0] });
      latheZ(B, [[0, 0.09, GOLD], [0.05, 0.15, GOLD, 1], [0.1, 0.11, GOLD]], GOLD, Q(8)); for (const s2 of [1, -1]) B.crystal([0, s2 * 0.09, 0.08], [0.03, s2 * 0.3, 0.3], 0.03, GOLD, { n: 4, thin: 0.6, up: [1, 0, 0] }); });
    /* ---- effect parts: a charge bead, a dissolve fragment (a small pearl feather), a gold shard ---- */
    M.bead = mk(B => B.ell([0, 0, 0.5], [0.24, 0.24, 0.62], LIT, { seg: 8, rings: 5 }));
    M.frag = mk(B => mblade(B, BLD, 2, n => max(3, round(n * 0.5)), true));
    M.shard = mk(B => B.crystal([0, 0, -0.5], [0, 0, 0.5], 0.28, GOLD, { n: 4, thin: 0.6, belly: 0.5, base: 0.3, up: [1, 0, 0] }));
    /* ---- the spectral beast (the ultimate's celestial lions: drawSpectral): a few simple shells in the electric material, posed by the same solver
       (the body, the head and jaw, the neck, the limbs, the paws, the 36 mane blades, the horns; no wings, serpent or crown) ---- */
    M.spBody = mk(B => B.surf((u, v) => bodyPt(lerp(-10.4, 9.25, u), v * TAU, 0.12), 14, 12, () => SPC, { a: u => u }));
    M.spHead = mk(B => B.surf((u, v) => hpt(u, v * TAU), 10, 10, () => SPC, { a: u => u }));
    M.spJaw = mk(B => B.ell([3.4, 0, -0.95], [2.3, 1.15, 0.5], SPC, { seg: 8, rings: 5 }));
    M.spNeck = mk(B => B.tube([0, 0, 0], [0, 0, 1], 0.85, 0.85, SPC, { seg: 7, cap0: false, cap1: false }));
    M.spUp = mk(B => B.tube([0, 0, 0], [0, 0, 1], 0.72, 0.5, SPC, { seg: 7, cap0: 'flat', cap1: false }));
    M.spLo = mk(B => B.tube([0, 0, 0], [0, 0, 1], 0.44, 0.34, SPC, { seg: 6, cap0: false, cap1: false }));
    M.spPaw = mk(B => B.ell([0.2, 0, 0.4], [1.05, 0.85, 0.42], SPC, { seg: 8, rings: 4 }));
    M.spBlade = mk(B => B.surf((u, v) => [0.08 * sin(PI * u), (v * 2 - 1) * BW[3](u), u], 5, 2, () => SPC, { a: u => u, e: (u, v) => abs(v * 2 - 1) }));
    M.spHorn = mk(B => B.tube([0, 0, 0], [0, 0, 1.05], 1, 0.9, SPC, { seg: 6, cap0: false, cap1: false }));
    M.spTip = mk(B => B.tube([0, 0, 0], [0, 0, 1.9], 0.9, 0.02, SPC, { seg: 6, cap0: false, cap1: false }));
    yield;
    const bsph = m => { if (!m.pos) return; let cx = 0, cy = 0, cz = 0; const n = m.nv; for (let i = 0; i < n; i++) { cx += m.pos[i * 3]; cy += m.pos[i * 3 + 1]; cz += m.pos[i * 3 + 2]; } cx /= n; cy /= n; cz /= n; let r = 0; for (let i = 0; i < n; i++) r = max(r, hypot(m.pos[i * 3] - cx, m.pos[i * 3 + 1] - cy, m.pos[i * 3 + 2] - cz)); m.bs = [cx, cy, cz, r]; };
    eachOf(M, bsph);
    OUT.M = M; let nv = 0, nt = 0; eachOf(M, m => { nv += m.nv; nt += m.ntri; }); OUT.nv = nv; OUT.nt = nt; OUT.ready = true;
  }
  function eachOf(M, f) { for (const k in M) { const v = M[k]; if (Array.isArray(v)) v.forEach(m => { if (m && m.pos) f(m); }); else if (v && v.pos) f(v); } }
  /* ================= data sets, the GPU's state ================= */
  const MID = new Set(['skull', 'jaw', 'shead', 'scap', 'tor0', 'tor1', 'tor2']);
  const LODPX = 560, LODHQ = 720, OUTL = new Set(['tor0', 'tor1', 'tor2', 'skull', 'jaw', 'scap', 'fup', 'hup', 'flo', 'hlo', 'pawF', 'pawH', 'mb', 'svcU', 'svcT', 'shead', 'fl', 'fb', 'wbone']);   // (the fight's ink outline: the silhouette's big volumes only, as Jörmungandr's)
  function data(lo) { if (lo) return DL || (DL = { ready: false, up: false, it: null, q: 0.5 }); return D || (D = { ready: false, up: false, it: null, q: 1 }); }
  function step(ms, lo) { const d = data(lo); if (d.ready) return true; if (typeof GLM === 'undefined') return false; d.it = d.it || gen(d.q, d); const until = nowMs() + ms; while (!d.ready && nowMs() < until) d.it.next(); return d.ready; }
  let NOGL = false, FAIL = 0, RETRY = 0, LASTF = 0; const OWN = new Set();
  const fail = e => { const t = nowMs(); if (t - LASTF > 20000) FAIL = 0; LASTF = t; if (++FAIL >= 3) NOGL = true; else RETRY = t + 1500; try { console.warn('Michael GL: ' + String(e && e.message || e)); } catch (e2) {} };
  const flag = k => { try { return typeof window !== 'undefined' ? window[k] : null; } catch (e) { return null; } };
  /* v721 HD: with the new body (31m1, 31m2) this door shows him; the rules go on asking anchor() and bounds(), which the old solver answers */
  const HDX = () => { const h = typeof MICHAEL_HD !== 'undefined' ? MICHAEL_HD : null; return h && h.on() ? h : null; };
  function usable() { return !!HDX() || usable0(); }
  function usable0() {
    if (NOGL || (RETRY && nowMs() < RETRY) || flag('__MI_GL') === 0 || typeof GLM === 'undefined' || !GLM.ok()) return false;
    return !(GLM.soft && !(flag('__MI_GL') === 1 || flag('__NG_GL') === 1));
  }
  let IDLE = 0;
  /* warm(): build both mesh sets in idle-time slices, upload them and compile the shader paths (one tiny pass with every mesh) */
  function warm(who) { const h = HDX(); if (h) return who ? h.warm(who) : true; /* (with the new body on, the old one, its two sets and its painter are never made for nothing: that was 9 s of a slow GPU behind every loading screen) */ return warm0(); }
  function warm0() {
    if (!usable0()) return false; const a = data(true), b = data(false); if ((a.up && b.up) || IDLE) return true; IDLE = 1;
    const go = () => { const run = ms => { try { const lo = !a.up; if (!step(ms, lo)) return go(); upload(lo); if (!(a.up && b.up)) return go(); } catch (e) { fail(e); } IDLE = 0; };
      if (typeof requestIdleCallback === 'function') requestIdleCallback(dl => run(dl.didTimeout ? 3 : max(1, min(8, dl.timeRemaining() - 1))), { timeout: 200 }); else setTimeout(() => run(3), 30); };
    go(); return true;
  }
  function upload(lo) { const d = data(lo); if (d.up || !d.ready || !GLM.ok()) return; const items = [];
    eachOf(d.M, mesh => { for (const sp of [0, 0.5]) items.push({ mesh, R0: new Float32Array([0.001, 0, 0]), R1: new Float32Array([0, 0.001, 0]), R2: new Float32Array([0, 0, 0.001]), T: new Float32Array(3), alpha: 1, glow: 0, kind: 0, wear: 0, spill: sp, fx: 0 }); });
    GLM.render(4, 4, { px: [1, 0, 0], py: [0, 1, 0], pd: [0, 0, 1], cl: [1, 0, 1, 0], v: [0, 0, 1], lk: [0, 0, 1], ls: [0, 0, 1], lr: [1, 0, 0], up: [0, 0, 1], low: lowFx(), t: 0 }, items); d.up = true; }
  function ensure(lo) { if (!usable()) return false; const d = data(lo); if (!d.ready) { try { step(1e9, lo); } catch (e) { fail(e); return false; } } return d.ready; }
  /* release(): free every GPU buffer (meshes keep their arrays: a later draw or warm uploads them again) */
  function release(who) { if (typeof who === 'string' && typeof MICHAEL_HD !== 'undefined' && MICHAEL_HD) MICHAEL_HD.release(who); return release0(); }
  function release0() { let n = 0; const fr = m => { if (m.gl) { n++; if (typeof GLM !== 'undefined' && GLM.free) GLM.free(m); else m.gl = null; } }; for (const d of [D, DL]) { if (!d || !d.M) continue; eachOf(d.M, fr); d.up = false; } OWN.forEach(fr); OWN.clear(); BM.clear(); BQ.clear(); return n; }
  const gpuCount = () => { let n = 0; for (const d of [D, DL]) if (d && d.M) eachOf(d.M, m => { if (m.gl) n++; }); OWN.forEach(m => { if (m.gl) n++; }); return n; };

  /* ================= the pose ================= */
  const kOf = S => { if (S && S.form != null) { const f = num(S.form, 0); return f >= 1.5 ? 3 : f >= 0.5 ? 2 : 1; } const e = S && S.evo != null ? S.evo : 1; return e >= 7 ? 3 : e >= 4 ? 2 : 1; };
  const WDEF = [0.85, 0.42, 0.3, 0.75], RSP = 0.55, wIn0 = S => (Array.isArray(S.wings) ? S.wings[0] : WDEF[0]);
  function idle(form, t) { return { t: t || 0, dt: 0, form: form || 0, face: 1, yaw: 0.32, turnRate: 0, speed: 0, gait: null, z: 0, vz: 0, land: 0, crouch: 0, lean: 0, pitch: 0, bodyRoll: 0, headAim: null, jaw: 0, roar: 0,
    paw: { slashL: 0, slashR: 0, plant: 0 }, mane: 'rest', maneK: 1, horn: 0, hornUnfold: 0, wings: WDEF.slice(), wingBeat: 0.25, wingSweep: 0, wingKick: 0, turbine: 0.3, crownLift: 0, crownExpand: 0, crownSplit: 0, crownSpin: 1, crownNodes: 0,
    heart: 0.4, heartOpen: 0, serpentAim: null, serpentRise: 0, serpentStrike: 0, serpentJaw: 0, serpentCoil: 0, charge: 0, assemble: 1, dissolve: 0, alpha: 1, lowFx: false, rm: false, flash: 0 }; }
  /* the mane's modes: [extra sweep back, extra outward, angular spread, roll (interlock), orbit] */
  const MANEM = { rest: [0, 0, 1, 0, 0], run: [0.95, -0.4, 0.86, 0.1, 0], roar: [-0.5, 0.5, 1.16, 0, 0], charge: [0.55, -0.55, 0.78, 0.15, 0], defend: [0.12, -0.12, 0.92, 0.95, 0], crown: [-0.62, 0.62, 1.22, 0, 1] };
  /* the assembly's order (brief: the heart, the armour round it, the legs unfold, the claws, the head, the horns, the mane, the serpent, its
     head and eyes, the wings in four successive pairs, the crown, the electricity) */
  const ASM = { heart: [0, 0.08], torso: [0.05, 0.22], legs: [0.17, 0.32], claws: [0.28, 0.36], head: [0.33, 0.44], horns: [0.41, 0.5], mane: [0.47, 0.6], serp: [0.56, 0.68], shead: [0.65, 0.73], crown: [0.88, 0.96] };
  const WASM = p => [0.72 + 0.04 * p, 0.79 + 0.04 * p];
  const LW = norm([-0.42, 0.45, 0.8]), SBW = norm([-0.3, -0.2, 0.92]), RIMW = norm([0.6, -0.65, 0.45]), PXW = [1, 0, 0], PYW = [0, SE, -CE], PDW = [0, CE, SE], UPW = [0, 0, 1];
  const RIMC = [1.25, 1.1, 0.85], AMBC = [1.0, 1.0, 1.0], OUTC = [0.09, 0.07, 0.04], GLCAP = 1600;
  const cumL = P => { const C = [0]; for (let i = 1; i < P.length; i++) C.push(C[i - 1] + len(sub(P[i], P[i - 1]))); return C; };
  function samp(P, CL, s, o) { const n = P.length; if (s <= 0) { const d = norm(sub(P[1], P[0])); return add(P[0], mul(d, s)); } if (s >= CL[n - 1]) { const d = norm(sub(P[n - 1], P[n - 2])); return add(P[n - 1], mul(d, s - CL[n - 1])); }
    let lo = o && o.i != null ? o.i : 0; if (CL[lo] > s) lo = 0; while (lo < n - 2 && CL[lo + 1] < s) lo++; if (o) o.i = lo; const u = (s - CL[lo]) / max(1e-6, CL[lo + 1] - CL[lo]); return lerp3(P[lo], P[lo + 1], u); }
  const crm = (P, u) => { const n = P.length - 1, f = u * n, i = min(n - 1, floor(f)), t = f - i, p0 = P[max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[min(n, i + 2)], t2 = t * t, t3 = t2 * t;
    return [0, 1, 2].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)); };
  const ANCH = ['mouth', 'serpentMouth', 'heart', 'hornL', 'hornR', 'hornTipL', 'hornTipR', 'crown', 'clawFL', 'clawFR', 'clawBL', 'clawBR', 'wing0L', 'wing0R', 'wing1L', 'wing1R', 'wing2L', 'wing2R', 'wing3L', 'wing3R', 'maneTop', 'head', 'serpentHead', 'eyeL', 'eyeR', 'tailMid', 'throat', 'shoulderL', 'shoulderR'];

  /* ================= the solver: every part's place and the anchors (put(mesh, ix, R, T, sc, op, ordW) receives the parts) ================= */
  function solve0(S, X0, Y0, size, opts, put, lod) {
    opts = opts || {}; const SPEC = !!opts.spec, k = kOf(S), K = unitOf(size, k), tile = opts.tile || (S.tile > 0 ? +S.tile : size / 2.6), still = !!opts.still, low = !!(S.lowFx || lowFx() || opts.low), rm = !!(S.rm || redM());
    let st = S._mi || (S._mi = {}); const t = num(S.t, 0); let dt = st.t == null || still ? 0 : t - st.t; if (!(dt >= 0) || dt > 0.5) { if (st.t != null && !still) { S._mi = st = {}; } dt = 0; } dt = min(dt, 0.1);
    const snap = still || st.t == null; st.t = t;
    const out = st.out || (st.out = { turb: [], feet: [{}, {}, {}, {}], parts: {}, bb: [0, 0, 0, 0] }); const AW = st.aw || (st.aw = {}); const PT = out.parts; for (const kk2 in PT) PT[kk2] = 0;
    const zT = tile / (CE * K), xT = tile / K;
    const asm = cl(num(S.assemble, 1)), dis = cl(num(S.dissolve, 0)), lv = (1 - dis * 0.8) * (rm ? 0.3 : 1), aE = w => sstep(w[0], w[1], asm);
    const cnt = nm => { PT[nm] = (PT[nm] || 0) + 1; };
    /* ---- energy ---- */
    const chgA = asm < 1 ? sstep(0.9, 0.97, asm) * (1 - sstep(0.97, 1, asm)) : 0, charge = f1(st, 'chg', cl(max(num(S.charge, 0), chgA)), 10, dt, snap), heartI = f1(st, 'hrt', cl(num(S.heart, 0.4)), 4, dt, snap);
    const hornG = f1(st, 'hrn', cl(num(S.horn, 0)), 6, dt, snap), flash = cl(num(S.flash, 0)), turbI = f1(st, 'tur', cl(num(S.turbine, 0.3)), 2.5, dt, snap);
    /* ---- the heading (face, yaw: turned toward the camera through the camera's side), the turn rate ---- */
    const face = num(S.face, 1) >= 0 ? 1 : -1, yawIn = max(-1, min(1, num(S.yaw, 0.32))), hdT = face > 0 ? yawIn * YAWK : PI - yawIn * YAWK;
    if (st.hd == null || snap) st.hd = hdT; else { let d = angD(hdT, st.hd); if (abs(d) > 2.6) d = abs(d) * (cos(st.hd) >= 0 ? 1 : -1); st.hd += d * (1 - exp(-dt * 4.5)); }
    const hd = st.hd, yr = st.hd0 == null || !dt ? 0 : angD(hd, st.hd0) / dt; st.hd0 = hd; const trn = f2(st, 'trn', max(-3, min(3, S.turnRate != null && abs(num(S.turnRate, 0)) > abs(yr) ? num(S.turnRate, 0) : yr)), 6, 0.7, dt, snap);
    /* ---- the gait: speed (tiles / s), the gait blended (from S.gait or the speed), the stride's clock ---- */
    const gIn = S.gait != null && isFinite(S.gait) ? max(0, min(3, +S.gait)) : null, spdIn = S.speed != null && isFinite(S.speed) ? max(0, +S.speed) : (gIn ? [0, 1.0, 2.4, 4.6][round(gIn)] : 0);
    const spd = f1(st, 'spd', spdIn, 5, dt, snap), gT = gIn != null ? gIn : spd < 0.04 ? 0 : spd < 1.7 ? 1 : spd < 3.7 ? 1 + sstep(1.7, 2.4, spd) : 2 + sstep(3.7, 4.4, spd), gv = f1(st, 'gv', gT, 3, dt, snap);
    const gi = min(2, floor(gv)), gu = gv - gi, GA = GAITS[gi], GB = GAITS[gi + 1], duty = lerp(GA.duty, GB.duty, gu), stride = lerp(GA.stride, GB.stride, gu), liftH = lerp(GA.lift, GB.lift, gu), off = i => lerp(GA.off[i], GB.off[i], gu);
    const mvK = f1(st, 'mvk', sstep(0.02, 0.3, spd) * (gv > 0.3 ? 1 : 0), 6, dt, snap), sprK = sstep(2.2, 3, gv), trotK = sstep(1.3, 2, gv) * (1 - sprK), runK = sstep(1.5, 2.6, gv);
    const zIn = max(0, num(S.z, 0)), zU = f2(st, 'zU', zIn * zT, 9 + 3 * min(6, abs(num(S.vz, 0))), 0.85, dt, snap),   /* (v623: a fast climb or dive is followed closely: the body no longer trails its effects by a tenth of a second) */ air = f1(st, 'air', sstep(0.2, 2.5, zU), 8, dt, snap), vz = num(S.vz, 0);
    st.ph = S.ph != null && isFinite(S.ph) ? +S.ph : (st.ph || 0) + (air > 0.5 ? 0 : spd * xT * dt / stride);   // (S.ph: the moves' gait phase 0..1, so footfalls match their footstep effects)
    /* ---- landing compression (S.land set on touchdown, decayed here), crouch, lean, pitch, roll ---- */
    const lIn = cl(num(S.land, 0)); if (lIn > (st.lp || 0) + 0.01) st.lnd = max(st.lnd || 0, lIn); st.lp = lIn; st.lnd = max(0, (st.lnd || 0) - dt * 2.2); const landC = f2(st, 'lnd2', st.lnd || 0, 13, 0.42, dt, snap);
    const crouch = f2(st, 'cr', cl(num(S.crouch, 0)), 7, 0.8, dt, snap), roar = f2(st, 'roar', cl(num(S.roar, 0)), 7, 0.65, dt, snap), plant = f2(st, 'pl', cl(num(S.paw && S.paw.plant, 0)), 8, 0.75, dt, snap);
    const slL = f2(st, 'sll', cl(num(S.paw && S.paw.slashL, 0)), 16, 0.7, dt, snap), slR = f2(st, 'slr', cl(num(S.paw && S.paw.slashR, 0)), 16, 0.7, dt, snap);
    const leanS = f2(st, 'lean', max(-0.8, min(0.8, num(S.lean, 0))), 6, 0.75, dt, snap), pitS = f2(st, 'pit', max(-1, min(1, num(S.pitch, 0))), 6, 0.75, dt, snap), rollS = f2(st, 'roll', max(-0.8, min(0.8, num(S.bodyRoll, 0) - trn * 0.05 * (0.4 + runK))), 5, 0.75, dt, snap);
    const accl = f2(st, 'acc', max(-1, min(1, dt > 0 && st.sp0 != null ? (spd - st.sp0) / dt / 6 : 0)), 5, 0.7, dt, snap); st.sp0 = spd;
    /* ---- the feet: phase-driven, planted in stance (their sweep matches the travel), lifted in swing; airborne tucked; a slash lifts a foreleg
       forward, a plant digs every claw in ---- */
    const legE = aE(ASM.legs), FP = [], lifts = [0, 0, 0, 0], stanceMid = [0, 0, 0, 0], swingW = [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) { const L = LEGS[i]; let q = st.ph + off(i); q -= floor(q); const inW = q >= duty, w = inW ? (q - duty) / (1 - duty) : 0, Dd = stride * duty * mvK;
      const sl = inW ? -Dd / 2 + Dd * sstep(0.0, 0.92, w) : Dd / 2 - Dd * (q / duty), lift = inW ? sin(PI * pow(w, 0.85)) * liftH * mvK : 0; lifts[i] = lift; swingW[i] = inW ? w : 0; stanceMid[i] = inW ? 0 : cos(PI * (q / duty - 0.5));
      const pq = st.fq || (st.fq = [0, 0, 0, 0]); if (!inW && pq[i] === 1 && dt > 0) out.feet[i].step = t; pq[i] = inW ? 1 : 0;
      let F = [L.fx + sl + leanS * 1.2 * (L.f ? 1 : 0.4), L.fy * (1 + 0.08 * crouch + 0.05 * plant), lift];
      if (L.f) { const sw = L.s > 0 ? slL : slR; if (sw > 0.001) { const ph2 = sw; F = lerp3(F, [L.fx + 4.2 - 2.2 * sstep(0.55, 1, ph2), L.fy * 0.85, 5.2 - 4.4 * sstep(0.6, 1, ph2)], sin(PI * min(1, ph2 * 1.05)) * 0.85 + sstep(0.7, 1, ph2) * 0.15); } }
      // airborne: forelegs reach forward (rising) / down to meet the ground (falling); hind legs trail back
      const reach = cl(vz * 0.25), fall = cl(-vz * 0.3); const AFt = L.f ? [L.fx + 2.8 + 1.5 * reach - 1.0 * fall, L.fy * 0.9, zU + 3.2 + 1.4 * reach - 1.2 * fall] : [L.fx - 3.2 - 1.2 * reach + 1.4 * fall, L.fy * 0.9, zU + 3.6 + 0.8 * reach - 1.4 * fall];
      F = lerp3(F, AFt, air);
      // the assembly: the legs unfold from tucked under the body
      if (legE < 0.999) F = lerp3([L.fx * 0.75 + (L.f ? -1 : 1), L.fy * 0.6, 4.5], F, legE);
      FP.push(F); }
    /* ---- the body: the weight shifting off each lifted foot, the walk's bob, the trot's bounce, the gallop's suspension and spine flex; crouch, landing,
       lean, pitch, roll; breathing ---- */
    /* (v623) the wingbeat's clock (pair 0 leads; a fast powerful downstroke, a slower upstroke) and the heave it gives the body: a little lift on
       each downstroke standing (the feet stay planted, the legs extend), a real rise and sink in flight (the weight of the beat) */
    const wBeat = cl(num(S.wingBeat, 0.25)) * lv, Wph = st.wph || (st.wph = [0, 1.3, 2.1, 0.7]);
    for (let p = 0; p < 4; p++) Wph[p] += dt * TAU * PAIR[p].hz * (0.7 + 0.8 * wBeat + 0.3 * turbI) * (0.5 + 0.5 * wBeat + 0.3 * air) * (1 + 0.9 * air * wBeat);
    Wph[3] = Wph[0] - 0.95;
    const SWq = f => (((f / TAU + 0.21) % 1) + 1) % 1, SW = f => { const q = SWq(f); return q < 0.42 ? cos(PI * q / 0.42) : -cos(PI * (q - 0.42) / 0.58); };
    const hq0 = SWq(Wph[0]), wOpen = cl(min(num(wIn0(S), 0.2), 1) / 0.55), heave = (hq0 < 0.42 ? 0.5 - 0.5 * cos(PI * hq0 / 0.42) : 0.5 + 0.5 * cos(PI * (hq0 - 0.42) / 0.58)) * wBeat * wOpen * (0.55 * (1 - air) * (1 - 0.8 * mvK) + 2.2 * air)   /* (v624 WK: walking, the beat no longer hops the body) */ * (rm ? 0.4 : 1);
    out.heave = heave; out.beatQ = hq0;
    let wr = 0, wp = 0, wy = 0; for (let i = 0; i < 4; i++) { const L = LEGS[i], lf = cl(lifts[i] / max(0.5, liftH)) * (1 - air); wr -= lf * L.s * 0.03; wp += lf * (L.f - 0.5) * 0.035; wy -= lf * L.s * 0.1; }
    const brth = sin(t * 1.15) * lv, gph = st.ph * TAU, bob = (1 - air) * (0.06 * brth + mvK * ((1 - trotK - sprK) * 0.14 * abs(sin(gph * 2)) + trotK * 0.22 * abs(sin(gph * 2)) + sprK * 0.7 * max(0, sin(gph - 0.6))));
    const flex = sprK * mvK * 0.17 * sin(gph + 0.4) * (1 - air), pitchG = sprK * mvK * 0.05 * sin(gph - 0.9) + trotK * mvK * 0.015 * sin(gph * 2);
    const crZ = crouch * 2.6 + landC * 2.0 + plant * 0.6, lift = bob - crZ + zU * (1 - 0) + (1 - legE) * -4.2 + roar * 0.25 + heave;
    const pitch = -pitS * 0.9 + leanS * 0.25 + wp + pitchG + landC * 0.06 - roar * 0.05 + accl * 0.04 + air * (-0.25 * cl(vz * 0.3) + 0.2 * cl(-vz * 0.3)) + crouch * 0.04 - heave * 0.035;
    const Mb = mm(rx(rollS + wr), ry(pitch)), tbo = [leanS * 1.4 - plant * 0.4, wy * (1 - air), lift];
    const BP = p => add(add(mv(Mb, sub(p, BODYC)), BODYC), tbo), BR = R => mm(Mb, R);
    // the spine's joints: the chest and the hindquarters bend about them (gallop flex, the turn's C-curve, the roar's chest lift); the chest breathes
    const yb = max(-0.25, min(0.25, trn * 0.09)), fpit = -flex + roar * 0.06 - crouch * 0.03 + slL * 0.04 + slR * 0.04, hpit = flex * 1.15 + crouch * 0.05;
    const Rf = mm(rz(yb), ry(fpit)), Rh = mm(rz(-yb), ry(hpit));
    const shoulderUp = 0.22 * (stanceMid[0] + stanceMid[1]) * mvK * (1 - sprK * 0.5) + 0.25 * (slL + slR);
    const BPf = p => BP(add(add(SPJ[0], mv(Rf, sub(p, SPJ[0]))), [0, 0, shoulderUp])), BRf = R => BR(mm(Rf, R)), BPh = p => BP(add(SPJ[1], mv(Rh, sub(p, SPJ[1])))), BRh = R => BR(mm(Rh, R));
    const breS = 1 + (0.014 * brth + 0.06 * roar) * (rm ? 0.5 : 1);
    const Rroot = rz(hd), kk = K / WS, W3 = p => { const q2 = mv(Rroot, p); return [q2[0] * WS, q2[1] * WS, q2[2] * WS]; };
    const scr = p => { const w = W3(p); return [X0 + w[0] * kk, Y0 + (w[1] * SE - w[2] * CE) * kk]; }, scrO = (p, o2) => { const s2 = scr(p); o2.x = s2[0]; o2.y = s2[1]; return o2; };
    const setA = (nm, p) => { const q = mv(Rroot, p), a = AW[nm] || (AW[nm] = new Float64Array(3)); a[0] = q[0]; a[1] = q[1]; a[2] = q[2]; };
    const Ry0 = rz(-hd), toModel = (ax, ay) => { const wx = ax / K, wy = ay / (SE * K); return mv(Ry0, [wx, wy, 0]); };   // (a screen point relative to X, Y: a point on the floor, model frame)
    out.unit = K; out.k = k; out.hd = hd; out.tile = tile;
    const torE = aE(ASM.torso), hdE = aE(ASM.head), heE = aE(ASM.heart);
    /* ---- the torso (three segments) and the spine's dorsal plates, the gears in the joints ---- */
    put('tor1', k, BR(I3), BP([0, 0, 0]), 1, { d0: 0.1, g2: charge, glow: 0.12 + charge * 0.3, wear: charge }, ASM.torso);
    put('tor0', k, BRf(scl3(1, breS, breS)), BPf(mul([0, 0, BODYC[2] * (1 - breS)], 1)), 1, { d0: 0.12, g2: charge, glow: 0.15 + charge * 0.3 + heartI * 0.1, wear: charge }, ASM.torso);
    put('tor2', k, BRh(I3), BPh([0, 0, 0]), 1, { d0: 0.08, g2: charge, glow: 0.12 + charge * 0.3, wear: charge }, ASM.torso);
    { const xs = [8.6, 7.5, 6.4, 5.3, 4.2, 3.1, 2.0, 0.9, -0.2, -1.3, -2.4, -3.5, -4.6, -5.7, -6.8, -7.9, -9.0]; const nd = lod ? 2 : 1; let prev = null;
      const topAt = x => { const p = bodyPt(x, PI / 2, -0.25); return x > SPJ[0][0] ? BPf(p) : x < SPJ[1][0] ? BPh(p) : BP(p); };
      for (let i = 0; i < xs.length; i += nd) { const a = topAt(xs[i]), b = topAt(xs[i] - 1.1), T = norm(sub(b, a)), up = norm(sub(mv(Mb, [0, 0, 1]), mul(T, dot(T, mv(Mb, [0, 0, 1]))))), side = cross(T, up), r = 0.95 * (1 - 0.25 * sstep(5, 9, abs(xs[i] + 1)));
        put('dv', k, colsR(mul(up, r), mul(side, r), mul(T, 1.22 * nd)), a, 1, { d0: 0.15, glow: 0.1 + charge * 0.4, wear: charge, kind: 1000 * i + xs.length, g2: charge }, ASM.torso); } }
    const gA = st.gA = (st.gA || 0) + dt * (0.8 + charge * 4 + mvK * 2);
    for (let j = 0; j < 2; j++) for (const s of [1, -1]) { const x = SPJ[j][0], p = bodyPt(x, s * 0.25, -0.08), P2 = j ? BPh(p) : BP(p), side = mv(Mb, [0, s, 0]); put('gear', null, mm(frameZ(side, [1, 0, 0]), mm(rz(gA * s * (j ? -1 : 1) + (j ? hpit : fpit) * 3), scl3(0.95))), P2, 1, { d0: 0.12, glow: 0.3 + charge * 1.2 + 0.6 * pow(max(0, sin(t * 13 + j * 2 + s)), 20) * charge, wear: charge }, ASM.torso); }
    /* ---- the Thunder Heart ---- */
    const hOpen = f2(st, 'hop', cl(num(S.heartOpen, 0)), 3.5, 0.75, dt, snap), hsp = st.hsp = (st.hsp || 0) + dt * (0.6 + 2.5 * heartI + 2.5 * charge + 2 * hOpen);
    const HC = BPf(HEARTC), Rhf = BRf(frameZ(norm([1, 0, -0.18]), [0, 0, 1])), hpul = pow(max(0, sin(t * 2.6)), 6) * 0.6 + 0.15 * sin(t * 7.1);
    { const hz = mv(Rhf, [0, 0, 1]), hO = add(HC, mul(hz, -0.1 + 0.35 * hOpen)), hG = 0.6 + heartI * 1.2 + charge * 0.8 + hOpen * 0.8 + hpul * 0.3, HR = HEARTR * (1 + 0.04 * (k - 1));
      put('hnuc', null, mm(Rhf, mm(rz(hsp * 0.5), scl3(HR * 0.55 * (1 + 0.06 * hpul + 0.25 * hOpen)))), hO, 1, { d0: 0.85, glow: hG, g2: heartI + charge, kind: 0, noInk: 1 }, ASM.heart);
      put('hshl', null, mm(Rhf, mm(rz(-hsp * 0.3), scl3(HR * 0.82 * (1 + 0.15 * hOpen)))), hO, 1, { d0: 0.85, glow: hG * 0.6, alpha: 0.92, kind: 1, noInk: 1 }, ASM.heart);
      put('hstar', null, mm(Rhf, mm(rz(hsp * 0.9), scl3(HR * 0.62))), add(hO, mul(hz, 0.15)), 1, { d0: 0.85, glow: hG * 0.8, noInk: 1 }, ASM.heart);
      put('hturb', null, mm(Rhf, mm(rz(-hsp * 2.6), scl3(HR * 1.02))), add(hO, mul(hz, -0.45)), 1, { d0: 0.84, glow: 0.3 + heartI * 0.5 }, ASM.heart);
      for (let j = 0; j < (lod ? 2 : 3); j++) { const tl = (0.6 + 0.25 * j) * sin(hsp * (0.35 + 0.12 * j) + j * 2.1), Rr = mm(Rhf, mm(rx(tl * (1 - 0.6 * hOpen)), mm(ry(tl * 0.7 * (j % 2 ? 1 : -1)), rz(hsp * (1.2 - 0.25 * j) * (j % 2 ? -1 : 1)))));
        put('hring', null, mm(Rr, scl3(HR * (0.98 + 0.16 * j) * (1 + 0.35 * hOpen))), add(hO, mul(hz, 0.05 * j)), 1, { d0: 0.84, glow: 0.3 + heartI * 0.7 + charge * 0.6, wear: charge, kind: j }, ASM.heart); }
      put('hrrune', null, mm(Rhf, mm(rz(hsp * 0.2), scl3(HR * 1.5))), add(HC, mul(hz, 0.08)), 1, { d0: 0.84, glow: 0.4 + heartI * 0.8, kind: hsp }, ASM.heart);
      for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, d = mv(Rhf, [cos(a), sin(a), 0]); put('hreg', null, mm(Rhf, mm(frameZ([-sin(a), cos(a), 0], [0, 0, 1]), scl3(0.95))), add(HC, add(mul(d, HR * 1.42), mul(hz, -0.25))), 1, { d0: 0.84, glow: 0.3 + 0.6 * pow(0.5 + 0.5 * sin(t * 3 + i * 1.7), 3) * (0.4 + heartI + charge), g2: heartI }, ASM.heart); }
      const NP = lod ? 8 : 12; for (let i = 0; i < NP; i++) { const a = (i + 0.5) / NP * TAU, op = hOpen * (0.85 + 0.3 * hash(i)), dL = [cos(a), sin(a), 0], nA = norm(add(mul(dL, 0.25 + 1.0 * op), [0, 0, 1])), tg = [-sin(a), cos(a), 0], base = add(mul(dL, HR * (1.05 + 0.5 * op)), [0, 0, 0.35 - 0.6 * op]);
        put('hpet', null, mm(Rhf, mm(colsR(nA, cross(tg, nA), tg), scl3(1.05, 1.05, 0.75))), add(HC, mv(Rhf, sub(base, mul(nA, 1.05)))), 1, { d0: 0.2, wear: charge, g2: charge, glow: 0.1 + charge * 0.3 }, ASM.torso); }
      setA('heart', hO); out.heartR = HR; }
    /* ---- the head: its aim (S.headAim, a screen point; idle looks about), the neck, the roar ---- */
    let aimY, aimP; const hA = S.headAim;
    if (hA && isFinite(hA.x) && isFinite(hA.y)) { const tp = toModel(num(hA.x, 0), num(hA.y, 0)), hp0 = st.hpos || BPf(HREST), d = sub(tp, hp0); aimY = atan2(d[1], max(0.5, d[0])); aimP = atan2(d[2] + 3, hypot(d[0], d[1])) * 0.7; }
    else { aimY = 0.32 * hold(t, 3.8, 0.7) * lv + 0.12 * sin(t * 0.37) * lv; aimP = -0.04 + 0.08 * hold(t, 2.9, 2.3) * lv; }
    const hYaw = f2(st, 'hY', max(-1.05, min(1.05, aimY + trn * 0.22)), 5, 0.8, dt, snap), hPit = f2(st, 'hP', max(-0.6, min(0.55, aimP + roar * 0.32 - crouch * 0.12 - runK * mvK * 0.15 + 0.05 * sin(gph * 2) * mvK * (1 - sprK))), 6, 0.75, dt, snap);
    const hyr = dt > 0 && st.hY0 != null ? (hYaw - st.hY0) / dt : 0; st.hY0 = hYaw; const hyrS = f1(st, 'hyr', hyr, 8, dt, snap);
    const nY = hYaw * 0.45, nP = hPit * 0.4, HRP = add(HREST, [runK * mvK * 0.9 + sprK * mvK * 0.5 * sin(gph) - crouch * 1.2 + roar * -0.4, 0, -crouch * 2.0 - runK * mvK * 1.0 + roar * 0.7 + (1 - hdE) * -2.5]);
    const hp = BPf(add(NROOT, mv(mm(rz(nY), ry(-nP)), sub(HRP, NROOT)))); st.hpos = hp;
    const Rhd = BRf(mm(rz(hYaw), ry(-hPit))), hsc = HSC * (1 + 0.04 * (k - 1)) * (0.6 + 0.4 * hdE), HPt = p => add(hp, mv(Rhd, mul(p, hsc))), hx = mv(Rhd, [1, 0, 0]), hz = mv(Rhd, [0, 0, 1]);
    // the neck: vertebrae on a curve from the chest to the occiput
    { const n0 = BPf(NROOT), n1 = BPf(add(NROOT, [1.6, 0, 1.4])), n2 = sub(hp, mul(hx, 1.6)), NC = [n0, n1, n2, hp], nn = lod ? 3 : 5;
      for (let i = 0; i < nn; i++) { const a = bz(NC, i / nn), b = bz(NC, (i + 1) / nn), T = norm(sub(b, a)), up = norm(sub(hz, mul(T, dot(T, hz)))), r = lerp(2.0, 1.45, i / nn);
        put('nk', null, colsR(mul(up, r), mul(cross(T, up), r), mul(T, len(sub(b, a)) * 1.1)), a, 1, { d0: 0.3, wear: charge, g2: charge, glow: 0.1 }, ASM.head); } }
    const jawV = f2(st, 'jaw', cl(max(num(S.jaw, 0), roar * 0.95)), 11, 0.7, dt, snap), thrG = f1(st, 'thr', cl(max(roar, charge * 0.6, jawV * 0.4)), 5, dt, snap);
    { const o0 = { d0: 0.4, glow: 0.3 + charge * 0.4 + roar * 0.6, g2: charge, wear: charge }, hwA = ASM.head;
      put('skull', k, mm(Rhd, scl3(hsc)), hp, 1, o0, hwA); cnt('lionHead');
      const J = [1.25, 0, -0.5], a1 = 0.68 * sstep(0, 0.62, jawV) + 0.22 * sstep(0.62, 1, jawV), Rj = ry(a1); put('jaw', null, mm(Rhd, mm(scl3(hsc), Rj)), HPt(sub(J, mv(Rj, J))), 1, o0, hwA); cnt('lionJaw');
      const jP = p => HPt(add(J, mv(Rj, sub(hwarp(p), J)))), jPw = p => HPt(add(J, mv(Rj, sub(p, J)))), CJ = hwarp([4.2, 0, -1.35]), a2 = 0.32 * sstep(0.45, 1, jawV), Rc = mm(Rj, ry(a2));
      put('chin', null, mm(Rhd, mm(scl3(hsc), Rc)), jPw(sub(CJ, mv(ry(a2), CJ))), 1, o0, hwA);
      for (const s of [1, -1]) { const sep = roar * 0.32 + jawV * 0.08, Rk = mm(axisR([0, 0, 1], -s * sep * 0.45), axisR([1, 0, 0], s * sep * 0.25)), Rm = s > 0 ? I3 : MY;
        put('cheek', null, mm(Rhd, mm(scl3(hsc), mm(Rk, Rm))), HPt(hwarp([CHK0[0], s * (CHK0[1] + sep * 0.6), CHK0[2] - jawV * 0.12])), 1, o0, hwA);
        piston('j' + s, HPt(hwarp([0.3, s * 1.2, -0.2])), jP([2.6, s * 1.1, -0.95]), hz, 0.8 * hsc, o0, hwA); }
      const tA = st.tA = (st.tA || 0) + dt * (0.8 + thrG * 14); put('thr', null, mm(Rhd, mm(frameZ([1, 0, 0], [0, 0, 1]), mm(rz(tA), scl3(0.55 * hsc)))), HPt(hwarp([2.4, 0, -0.76])), 1, { d0: 0.4, glow: 0.3 + thrG * 1.8, g2: thrG }, hwA);
      setA('head', hp); setA('mouth', jP([5.3, 0, -0.85])); setA('throat', HPt(hwarp([2.6, 0, -0.72]))); setA('eyeL', HPt(hwarp([2.9, 1.68, 1.02]))); setA('eyeR', HPt(hwarp([2.9, -1.68, 1.02]))); out.jaw = jawV; }
    /* ---- the horns: interlocking segments along each spline; hornUnfold parts them (the core shows), opens their shells and forks the tips ---- */
    const hnE = aE(ASM.horns), unf = f2(st, 'unf', cl(num(S.hornUnfold, 0)), 3.5, 0.8, dt, snap);
    for (const s of [1, -1]) { const KH = HORNK[k] * (0.3 + 0.7 * hnE) * (SPEC ? 0.55 : 1) /* (v614: the spectral lions carry small horns, never tusks) */, P = HORNP.map(p => [p[0] * KH + 0.85 * (1 - KH), s * (1.25 + (abs(p[1]) - 1.25) * KH * (1 + 0.12 * unf)), 1.55 + (p[2] - 1.55) * KH * (1 + 0.22 * unf)]), nh = NHS[k] - (lod ? 1 : 0);
      { const w0 = hwarp(P[0]), d0 = sub(w0, P[0]); for (const q of P) { q[0] += d0[0]; q[1] += d0[1]; q[2] += d0[2]; } }   // (v614: rooted in the warped skull's socket)
      const PS = [], NS = 32; for (let i = 0; i <= NS; i++) PS.push(bz(P, i / NS)); const C = cumL(PS), Lt = C[NS], seg = Lt / (nh + 0.9) / (1 + 0.35 * unf), so = { i: 0 };
      for (let j = 0; j < nh; j++) { const s0 = j * seg * (1 + 0.35 * unf), u = s0 / Lt, a = samp(PS, C, s0, so), b = samp(PS, C, s0 + seg, so), T = norm(sub(b, a)), b2 = samp(PS, C, s0 + seg * 2, { i: 0 }), cv = sub(sub(b2, b), sub(b, a));
        let xo = norm(sub(cv, mul(T, dot(cv, T)))); xo = len(xo) < 0.01 ? [0, 0, -1] : mul(xo, -1); const yo = cross(T, xo), r0 = lerp(1.08, 0.2, pow(u, 1.25)) * KH * 0.85, r1 = lerp(1.08, 0.2, pow((s0 + seg) / Lt, 1.25)) * KH * 0.85, op = unf * 0.22 * (0.5 + u);
        const R = mm(colsR(xo, yo, T), axisR([0, 1, 0], -op));
        put('hseg', k, mm(Rhd, mm(R, scl3(r0 * hsc, r0 * hsc, seg * 1.05 * hsc))), HPt(a), 1, { d0: 0.45, glow: 0.2 + hornG * 1.3 + charge * 0.5 + unf * 0.6, g2: hornG + unf * 0.5 + charge * 0.5, wear: charge, tp: r1 / r0, kind: 1000 * j + nh }, [hw2(ASM.horns, j / nh)[0], hw2(ASM.horns, j / nh)[1]]); }
      const e = samp(PS, C, nh * seg * (1 + 0.35 * unf), { i: 0 }), e2 = samp(PS, C, nh * seg * (1 + 0.35 * unf) + 0.3, { i: 0 }), Te = norm(sub(e2, e)), rT = 0.2 * KH * 0.85, Rt = frameZ(Te, [0, 0, 1]);
      put('htip', null, mm(Rhd, mm(Rt, scl3(rT * 1.25 * hsc, rT * 1.25 * hsc, (0.55 + 0.15 * k) * hsc * (1 - 0.4 * unf)))), HPt(e), 1, { d0: 0.45, glow: 0.3 + hornG * 1.6 + unf, g2: hornG + unf, wear: charge }, ASM.horns); cnt('horn');
      const tipW = HPt(add(e, mul(Te, (0.55 + 0.15 * k) * 1.95 * (1 - 0.4 * unf))));
      if (unf > 0.02) for (const pr of [1, -1]) { const d = norm(add(Te, mul(mv(Rt, [0, pr, 0]), 0.55 * unf))); put('hprong', null, mm(Rhd, mm(frameZ(d, mv(Rt, [1, 0, 0])), scl3(0.55 * hsc, 0.55 * hsc, (0.6 + 1.6 * unf) * KH * hsc))), HPt(add(e, mul(Te, 0.5))), 1, { d0: 0.45, glow: 0.6 + hornG * 1.5 + unf * 1.2, g2: 1 }, ASM.horns); }
      setA(s > 0 ? 'hornL' : 'hornR', HPt(bz(P, 0.5))); setA(s > 0 ? 'hornTipL' : 'hornTipR', unf > 0.02 ? HPt(add(e, mul(Te, 0.5 + (0.6 + 1.6 * unf) * KH))) : tipW); }
    /* ---- the mane: 36 major blades in three rings (+ minor blades between), each on its own spring; six modes blended by maneK ---- */
    const mnE = aE(ASM.mane), mMode = MANEM[S.mane] ? S.mane : 'rest', mK = S.mane == null ? 1 : cl(num(S.maneK, 1)), autoRun = S.mane == null ? runK * mvK : 0;
    { const MM = MANEM[mMode], tg = st.mtg || (st.mtg = new Float64Array(5)); for (let j = 0; j < 5; j++) { const v = lerp(MANEM.rest[j], MM[j], mK) + (j === 0 ? 0.95 : j === 1 ? -0.4 : j === 2 ? -0.14 : 0) * autoRun; tg[j] = snap ? v : tg[j] + (v - tg[j]) * (1 - exp(-dt * (j === 4 ? 2 : 4.5))); }
      const orb = st.morb = (st.morb || 0) + dt * tg[4] * 0.35 * num(S.crownSpin, 1), mbf = st.mbf || (st.mbf = new Float32Array(170)), mbv = st.mbv || (st.mbv = new Float32Array(170)), drive = -hyrS * 0.06 + accl * 0.18 + roar * 0.1 * sin(t * 30) + mvK * runK * 0.05 * sin(gph * 2);
      const nkR = BRf(mm(rz(hYaw * 0.5), ry(-hPit * 0.4))), nkP = lerp3(BPf(add(NROOT, [1.8, 0, 1.6])), hp, 0.55), mg = 0.12 + charge * 0.6 + (mMode === 'crown' || mMode === 'roar' ? 0.25 * mK : 0);
      const minN = lod ? round(NMIN[k] * 0.5) : NMIN[k]; let bi = 0;
      for (let r = 0; r < 3; r++) { const R0 = MANE[r], nMaj = R0.n, nMin = round(minN * nMaj / NMAJ), hk = 1 - 0.38 * r;   // (how much of the head's turn the ring follows: the inner ring is on the head)
        const Rr = r === 0 ? mm(Rhd, scl3(hsc)) : mm(lerpR(Rhd, nkR, 1 - hk), scl3(hsc)), cO = [0.8 - 0.85 * r, 0, 0.3 + 0.1 * r], Pc = r === 0 ? hp : lerp3(hp, nkP, 1 - hk);
        for (let m = 0; m < 2; m++) { const nn = m ? nMin : nMaj; for (let j = 0; j < nn; j++) {
          const id = r * 40 + j + (m ? 20 : 0), hv = hash(id * 1.37 + 0.3), uA = (j + (m ? 1 : 0.5)) / (nn + (m ? 1 : 0)), a = lerp(R0.a0 - 0.95, R0.a1 + 0.95, uA) * tg[2] + orb * (r % 2 ? -1 : 1);
          const fold = 1 - mnE, back = R0.back + tg[0] + 0.25 * abs(sin(a)) * (1 - tg[4]) + fold * 1.4 + (m ? 0.15 : 0), outK = max(-0.2, R0.out + tg[1] - fold * 0.8 - (m ? 0.1 : 0));
          const rr = R0.r * (1 + 0.1 * hv), root = add(cO, [-(m ? 0.3 : 0), sin(a) * rr * 1.08, cos(a) * rr * 0.95]), radial = [0, sin(a), cos(a)];
          if (id < 120) { if (dt > 0) { mbv[id] += ((drive * (0.6 + r * 0.35) - mbf[id]) * (40 + 25 * hv) - mbv[id] * (5 + 2 * hv)) * dt; mbf[id] += mbv[id] * dt; } else if (snap) { mbf[id] = 0; mbv[id] = 0; } }
          const fl = (id < 120 ? mbf[id] : 0) + 0.04 * sin(t * (1.3 + 0.4 * hv) + id) * lv + charge * 0.03 * sin(t * 37 + id * 3);
          const dir = norm(add(mul(radial, outK + fl * 0.6), [-back - fl, 0, -(R0.drop * (1 - tg[4]) + 0.15) * (0.4 + 0.6 * (1 - abs(cos(a)))) * max(0, 1 + tg[1])])), tgt = norm(sub([0, cos(a), -sin(a)], mul(dir, dot(dir, [0, cos(a), -sin(a)])))), xA = cross(tgt, dir);
          const roll = tg[3] * 0.85 * (j % 2 ? 1 : -1) * 0.5 + tg[3] * 0.4, Rb = mm(colsR(xA, tgt, dir), axisR([0, 0, 1], roll)), Lb = R0.L * (m ? 0.55 : 1) * (0.9 + 0.2 * hv) * (1 + 0.08 * (k - 1)) * (0.35 + 0.65 * mnE) * (1 + 0.15 * tg[4]);
          const wB = m ? 1.7 : 2.0 + 0.25 * r;
          put(m ? 'mbs' : 'mb', null, mm(Rr, mm(Rb, scl3(1.15, wB, Lb))), add(Pc, mv(Rr, root)), 1, { d0: 0.35 + 0.02 * r, glow: mg, g2: charge + 0.2 * mK * (mMode === 'crown' ? 1 : 0), wear: charge, kind: 1000 * bi + 60, bd: (-0.16 - 0.06 * hv + 0.05 * tg[3] + 0.2 * tg[4] + 0.12 * max(0, -tg[0])) * Lb / 1.15, noInk: m ? 1 : 0 }, [ASM.mane[0] + 0.06 * uA * (1 - m * 0.3), ASM.mane[1]]); bi++;
          if (!m) cnt('maneMajor'); else cnt('maneMinor');
          if (r === 2 && !m && j === (nn >> 1)) setA('maneTop', add(Pc, mv(Rr, add(root, mul(dir, Lb))))); } } }
      /* (v614) the ruff: plumes all round the face (the brow, the cheeks, the chin) fanning outward and back, the face framed by the mane as in
         the concept; an outer ring and an inner one between its blades; the same modes (roar flares them, crown opens them into the circle) */
      const RF = lod ? 14 : 20, RFi = lod ? 0 : 14, Rr0 = mm(Rhd, scl3(hsc));
      for (let m = 0; m < 2; m++) { const nn = m ? RFi : RF; for (let j = 0; j < nn; j++) {
        const id = 120 + j + (m ? 22 : 0), hv = hash(id * 1.37 + 0.3), a = (j + (m ? 0.5 : 0)) / nn * TAU + 0.05 * (hv - 0.5), ca = cos(a), sa = sin(a), rr = (m ? 2.05 : 2.4) * (1 + 0.07 * hv);
        const root = [m ? 1.25 : 0.8, sa * rr * 1.15, 0.35 + ca * rr * (ca > 0 ? 1.0 : 0.85)], radial = [0, sa, ca], fold = 1 - mnE;
        if (dt > 0) { mbv[id] += ((drive * 0.8 - mbf[id]) * (40 + 25 * hv) - mbv[id] * (5 + 2 * hv)) * dt; mbf[id] += mbv[id] * dt; } else if (snap) { mbf[id] = 0; mbv[id] = 0; }
        const fl = mbf[id] + 0.04 * sin(t * (1.3 + 0.4 * hv) + id) * lv + charge * 0.03 * sin(t * 37 + id * 3);
        const back = (m ? 0.5 : 0.75) + 0.55 * tg[0] * (1 - tg[4] * 0.6) + fold * 1.4, outK = max(0.1, 1.0 + 0.6 * tg[1] - fold * 0.8);
        const dir = norm(add(mul(radial, outK + fl * 0.6), [-back - fl, 0, -0.3 * (1 - abs(ca)) * (1 - tg[4])])), tgt = norm(sub([0, ca, -sa], mul(dir, dot(dir, [0, ca, -sa])))), xA = cross(tgt, dir);
        const Rb = mm(colsR(xA, tgt, dir), axisR([0, 0, 1], tg[3] * 0.6 * (j % 2 ? 1 : -1))), Lb = (m ? 2.7 : 3.5 + 0.9 * (1 - abs(ca)) + 0.5 * max(0, -ca)) * (0.9 + 0.2 * hv) * (1 + 0.08 * (k - 1)) * (0.35 + 0.65 * mnE) * (1 + 0.15 * tg[4]);
        put('mb', null, mm(Rr0, mm(Rb, scl3(1.15, m ? 1.8 : 2.15, Lb))), add(hp, mv(Rr0, root)), 1, { d0: 0.33, glow: mg, g2: charge + 0.2 * mK * (mMode === 'crown' ? 1 : 0), wear: charge, kind: 1000 * bi + 60, bd: (-0.14 - 0.06 * hv + 0.2 * tg[4]) * Lb / 1.15, noInk: m }, [ASM.mane[0] + 0.04 * (j / nn), ASM.mane[1]]); bi++;
        cnt('maneRuff'); } } }
    /* ---- the shoulder blades (articulated with the forelegs, rising and falling in the stride) and their circular mechanisms; the legs: IK from the
       shoulders / hips to the planted feet; muscular upper limbs, lower limbs, joints, pistons, the paws and their claws ---- */
    const clE = aE(ASM.claws), clawOut = cl(max(plant, slL, slR, charge * 0.4, roar * 0.3, 1 - clE)), sdA = st.sdA = (st.sdA || 0) + dt * (0.8 + charge * 5 + heartI * 1.5);
    for (let i = 0; i < 4; i++) {
      const L = LEGS[i], s = L.s, front = !!L.f, BPx = front ? BPf : BPh, side = mv(Mb, [0, s, 0]), sideY = mv(Mb, [0, 1, 0]), H = BPx([L.x, L.y, L.z]), F = FP[i], sw = swingW[i];
      const ord = [ASM.legs[0] + (front ? 0 : 0.03), ASM.legs[1]], o0 = { d0: 0.18, wear: charge, g2: charge, glow: 0.1 + charge * 0.3 }, slash = front ? (s > 0 ? slL : slR) : 0;
      let K2, A, Ank;
      if (front) { A = add(F, [-0.3 - 0.25 * sw, 0, L.LM * (1 - 0.15 * sw)]); if (slash > 0.01) A = add(F, mul(norm([0.6 + 0.6 * slash, 0, 1 - 0.4 * slash]), L.LM)); const IK = ik(H, A, L.L1, L.L2, [-1, s * 0.15, 0]); K2 = IK.K; A = IK.A; Ank = F; }
      else { const md = norm([-0.42 - 0.5 * sw * mvK - 0.5 * air, 0, 0.9]); const Hk0 = add(F, mul(md, L.LM)), IK = ik(H, Hk0, L.L1, L.L2, [1, s * 0.15, 0]); K2 = IK.K; A = IK.A; Ank = add(A, mul(norm(sub(F, A)), L.LM)); }
      const dU = norm(sub(K2, H)), dL = norm(sub(A, K2)), xU = norm(cross(dU, sideY)), xL = norm(cross(dL, sideY));
      put(front ? 'fup' : 'hup', null, colsR(mul(xU, front ? 3.45 : 3.5), mul(cross(dU, xU), front ? 3.0 : 3.25), mul(dU, L.L1 * 1.04)), H, 1, o0, ord);
      put('joint', null, colsR(dU, sideY, cross(dU, sideY)), K2, front ? 2.05 : 2.15, Object.assign({}, o0, { glow: 0.25 + charge * 1.1 + 0.8 * charge * pow(max(0, sin(t * 11 + i * 1.9)), 16) }), ord);
      put(front ? 'flo' : 'hlo', null, colsR(mul(xL, front ? 3.0 : 2.6), mul(cross(dL, xL), front ? 2.75 : 2.45), mul(dL, L.L2 * 1.03)), K2, 1, o0, ord);
      put('joint', null, colsR(dL, sideY, cross(dL, sideY)), A, front ? 1.75 : 1.65, Object.assign({}, o0, { glow: 0.25 + charge * 1.1 }), ord);
      const dM = norm(sub(Ank, A)), xM = norm(cross(dM, sideY)); put('hmt', null, colsR(mul(xM, front ? 2.55 : 2.1), mul(cross(dM, xM), front ? 2.4 : 2.0), mul(dM, len(sub(Ank, A)) * 1.02)), A, 1, o0, ord);
      // the actuators: across the elbow / knee (behind it) and down the forearm / shin
      piston('l' + i + 'a', add(lerp3(H, K2, 0.3), mul(xU, front ? -0.55 : 0.6)), add(lerp3(K2, A, 0.35), mul(xL, front ? -0.5 : 0.5)), side, 1.0, o0, ord);
      if (!lod) piston('l' + i + 'b', add(lerp3(K2, A, 0.15), mul(xL, front ? -0.45 : 0.45)), add(lerp3(A, Ank, 0.6), mul(xM, front ? -0.3 : 0.35)), side, 0.8, o0, ord);
      // the paw: flat in stance, its toes curling back in swing; airborne pointed; a plant presses it down, a slash spreads it
      const curlA = 0.95 * sin(PI * sw) * mvK + air * 0.7 * (front ? 0.6 : 1) - slash * 0.5, toe = s * 0.1 * (front ? 1 : 0.6), Rp = mm(rz(toe), ry(curlA)), PS2 = (front ? 2.0 : 1.8) * (1 + 0.04 * (k - 1));
      put(front ? 'pawF' : 'pawH', null, mm(Rp, scl3(PS2)), add(Ank, [0, 0, -0.12 * plant]), 1, Object.assign({}, o0, { d0: 0.16 }), ord); cnt('leg');
      // the claws: each on its own (retracted: short, pointing down; out: long, curved forward / down into the floor)
      const TOE = front ? [[1.05, 0.62, 0.28], [1.28, 0.22, 0.26], [1.28, -0.22, 0.26], [1.05, -0.62, 0.28], [0.05, 0.98, 0.72]] : [[0.98, 0.56, 0.28], [1.18, 0.2, 0.26], [1.18, -0.2, 0.26], [0.98, -0.56, 0.28]];
      for (let c2 = 0; c2 < TOE.length; c2++) { const tp = TOE[c2], dew = c2 === 4, ex = cl(clawOut + (front && slash > 0.2 ? 1 : 0)) * clE, dw = [cos(0.35 * tp[1]), tp[1] * 0.25 * (dew ? 3 : 1), -0.25 + 0.3 * ex - 0.45 * plant], dir = norm(mv(Rp, dw));
        put('claw', null, mm(frameZ(dir, mv(Rp, [0, 0, -1])), mm(ry(-PI / 2), scl3(PS2 * (0.72 + 0.6 * ex) * (dew ? 0.7 : 1)))), add(add(Ank, mv(Rp, mul(tp, PS2))), [0, 0, -0.12 * plant]), 1, { d0: 0.16, glow: 0.3 + charge * 0.8 + slash * 0.6, wear: charge }, ASM.claws); }
      { const cp = add(Ank, mv(Rp, [1.3 * PS2, 0, 0.2])); setA(['clawFL', 'clawFR', 'clawBL', 'clawBR'][i], cp); const fo = out.feet[i]; scrO([F[0], F[1], 0], fo); fo.down = lifts[i] < 0.05 && air < 0.2; fo.front = front; fo.side = s > 0 ? 'L' : 'R'; }
      if (front) {   // the shoulder blade: hinged at the withers, swinging with the humerus, rising with the stance; its circular mechanism
        const swing = dot(sub(K2, H), mv(Mb, [1, 0, 0])) / L.L1, O = BPf([5.45, s * 3.55, 9.9]), Tp = BPf([4.55 - swing * 1.1, s * 2.7, 13.9]), up = add(add(O, mul(side, 0.0)), [0, 0, 0.15 * stanceMid[i] * mvK]);
        const zS = norm(sub(Tp, up)), yS = norm(sub(side, mul(zS, dot(side, zS)))), xS = cross(yS, zS), Rsc = colsR(mul(xS, s), yS, zS), scS = 1.32 * (1 + 0.05 * (k - 1));
        put('scap', k, mm(Rsc, scl3(scS)), up, 1, Object.assign({}, o0, { d0: 0.15 }), ASM.torso);
        const dc = add(up, mv(Rsc, mul([0.05, 0.98, 1.55], scS))), Rd = frameZ(yS, zS);
        put('sdisc', k, mm(Rd, mm(rz(-sdA * s), scl3(1.12 * scS))), dc, 1, { d0: 0.15, glow: 0.4 + heartI * 0.6 + charge * 0.9, kind: sdA, wear: charge }, ASM.torso);
        put('srot', null, mm(Rd, mm(rz(sdA * 2.4 * s), scl3(1.12 * scS))), add(dc, mul(yS, 0.05)), 1, { d0: 0.15, glow: 1.0 + heartI * 0.9 + charge * 1.2, g2: 0.5 + heartI + charge }, ASM.torso); setA(s > 0 ? 'shoulderL' : 'shoulderR', dc); }
    }
    /* ---- the Sovereign Serpent: target curve (rest S / coil / rise, travelling waves, trailing when running, a strike toward its aim) resampled at
       fixed segment lengths; each segment's direction chases its target in world space (the tip slowest: delayed secondary motion); its head
       tracks S.serpentAim on its own ---- */
    const srE = aE(ASM.serp), shE = aE(ASM.shead), sRise = f2(st, 'sRi', cl(num(S.serpentRise, 0) + (S.serpentAim ? 0 : 0.35 * sstep(0.55, 0.95, hold(t, 7.3, 4.1) * 0.5 + 0.5) * lv)), 2.6, 0.85, dt, snap);
    const sCoil = f2(st, 'sCo', cl(num(S.serpentCoil, 0)), 2.6, 0.85, dt, snap), sStr = f2(st, 'sSt', cl(num(S.serpentStrike, 0)), 14, 0.6, dt, snap), sJaw = f2(st, 'sJw', cl(max(num(S.serpentJaw, 0), sStr * 0.8)), 12, 0.7, dt, snap);
    const sA = S.serpentAim; let sAimM = null; if (sA && isFinite(sA.x) && isFinite(sA.y)) sAimM = toModel(num(sA.x, 0), num(sA.y, 0));
    if (!SPEC) { const nS = max(12, round(NSV[k] * (lod ? 0.7 : 1))), Ls = SLEN[k] * (0.25 + 0.75 * srE), sl = Ls / nS, root = BPh(TROOT), Rh0 = BRh(I3), swp = st.swp = (st.swp || 0) + dt * (1.1 + 1.6 * mvK * runK);
      const trail = cl(mvK * (0.25 + 0.55 * sprK + 0.2 * runK) * (1 - sRise * 0.6) * (1 - sCoil)), Nn = SREST.length, TN = [], camS = f1(st, 'camS', max(-1, min(1, cos(hd) * 2.5)), 3, dt, snap);
      for (let j = 0; j < Nn; j++) { const u = j / (Nn - 1); let p = lerp3(lerp3(SREST[j], SCOIL[j], sCoil), SRISE[j], sRise * (1 - sCoil * 0.5));
        const tr = [-j * 3.8, 2.6 * sin(u * TAU * 1.1 - swp * 1.4) * sstep(0.1, 0.4, u), -2.8 - 0.6 * sin(PI * u) + 5.5 * sstep(0.55, 1, u)]; p = lerp3(p, tr, trail); p[1] *= camS;
        const A = (0.25 + 1.4 * u) * sstep(0.08, 0.3, u) * (0.6 + 0.6 * mvK) * lv, ph = u * TAU * 1.3 - swp; p = add(p, [0.3 * A * cos(ph * 0.7), A * sin(ph), 0.45 * A * sin(ph * 0.8 + 1.1)]);
        TN.push(add(TROOT, mul(p, 1 + 0.04 * (k - 1)))); }
      // an aim: the last stretch bends toward it (the serpent turns round to watch a threat behind or beside); the strike straightens it at the aim
      if (sAimM) { const P6 = TN[Nn - 4], L3 = len(sub(TN[Nn - 1], P6)), dA = norm(sub(add(sAimM, [0, 0, 4]), P6)), kA = 0.62 * shE; for (let j = Nn - 3; j < Nn; j++) { const u = (j - (Nn - 4)) / 3, tg2 = add(P6, add(mul(dA, u * L3), [0, 0, 1.2 * sin(PI * u)])); TN[j] = lerp3(TN[j], tg2, kA * u); } }
      // the strike: the head's end of the curve straightens toward the aim (model frame)
      if (sStr > 0.01 && sAimM) { const P5 = TN[Nn - 5], aimP3 = add(sAimM, [0, 0, 3.2]), dd = sub(aimP3, P5), dl = len(dd), reachL = min(dl, Ls * 0.42), D2 = mul(norm(dd), reachL); for (let j = Nn - 4; j < Nn; j++) { const u = (j - (Nn - 5)) / 4; TN[j] = lerp3(TN[j], add(P5, mul(D2, u)), sStr); } }
      // target polyline in the hindquarters' frame -> world (model frame, posed)
      const TP = []; for (let i = 0; i <= 40; i++) TP.push(BPh(crm(TN, i / 40)));
      const TC = cumL(TP), tgD = []; const so2 = { i: 0 }; let pp = samp(TP, TC, 0, so2); for (let j = 0; j < nS; j++) { const q2 = samp(TP, TC, (j + 1) / nS * TC[40], so2); tgD.push(norm(sub(q2, pp))); pp = q2; }
      // world-space direction lag (turns: the body swings round, the tail follows late)
      const c = cos(hd), s2 = sin(hd); let A = st.sA; if (!A || A.length !== nS * 3 || snap) { A = st.sA = new Float32Array(nS * 3); for (let j = 0; j < nS; j++) { const q2 = tgD[j]; A[j * 3] = c * q2[0] - s2 * q2[1]; A[j * 3 + 1] = s2 * q2[0] + c * q2[1]; A[j * 3 + 2] = q2[2]; } }
      else if (dt > 0) for (let j = 0; j < nS; j++) { const u = j / (nS - 1), q2 = tgD[j], wx = c * q2[0] - s2 * q2[1], wy2 = s2 * q2[0] + c * q2[1], kf = 1 - exp(-dt * ((sStr > 0.05 ? 30 : 16) - (sStr > 0.05 ? 12 : 10.5) * u)); A[j * 3] += (wx - A[j * 3]) * kf; A[j * 3 + 1] += (wy2 - A[j * 3 + 1]) * kf; A[j * 3 + 2] += (q2[2] - A[j * 3 + 2]) * kf; }
      const SP = st.sP || (st.sP = []), SD = st.sD || (st.sD = []); SP.length = nS + 1; SD.length = nS; let p = root;
      for (let j = 0; j < nS; j++) { let wx = A[j * 3], wy2 = A[j * 3 + 1], wz = A[j * 3 + 2]; const l = hypot(wx, wy2, wz) || 1; wx /= l; wy2 /= l; wz /= l; let d = [c * wx + s2 * wy2, -s2 * wx + c * wy2, wz];
        const rad = srad(j / nS, k), nx = add(p, mul(d, sl)); if (nx[2] < rad * 0.85 + 0.2) { nx[2] = rad * 0.85 + 0.2; d = norm(sub(nx, p)); } SP[j] = p; SD[j] = d; p = add(p, mul(d, sl)); }
      SP[nS] = p;
      // the vertebrae: frames carried smoothly (dorsal up), each core tapered to the next, its dorsal plate sliding by the bend
      let xd = norm(sub(mv(Rh0, [0, 0, 1]), mul(SD[0], dot(SD[0], mv(Rh0, [0, 0, 1]))))); const sgk = st.sgk || (st.sgk = new Float32Array(64));
      for (let j = 0; j < nS; j++) { const T = SD[j], u = j / nS; xd = norm(sub(xd, mul(T, dot(xd, T)))); const upW = [0, 0, 1], xd2 = norm(lerp3(xd, norm(sub(upW, mul(T, dot(upW, T)))), 0.15)); xd = xd2; const yd = cross(T, xd), r = srad(u, k), r1 = srad((j + 1) / nS, k);
        const Tn = j < nS - 1 ? SD[j + 1] : T, kd = dot(sub(Tn, T), xd), rg = u < 0.55 ? 'U' : 'T', ordS = [ASM.serp[0] + 0.1 * u, ASM.serp[1] + 0.02 * u], kind = 1000 * j + nS;
        put('svc' + rg, k, colsR(mul(xd, r), mul(yd, r), mul(T, sl)), SP[j], 1, { d0: 0.3 + 0.25 * u, g2: charge + 0.3, glow: 0.15 + charge * 0.4, wear: charge, kind, tp: r1 / r }, ordS);
        const slide = max(0, -kd) * 0.5 - max(0, kd) * 0.1, lf = 1 + 0.1 * max(0, -kd); put('svp' + rg, k, mm(colsR(mul(xd, r * lf), mul(yd, r), mul(T, sl)), axisR([0, 1, 0], -0.25 * max(0, -kd))), add(SP[j], mul(T, sl * slide)), 1, { d0: 0.3 + 0.25 * u, glow: 0.1 + charge * 0.3, wear: charge, tp: r1 / r }, ordS);
        if (j < 64) sgk[j] += dt * (1 + charge * 4) * (j % 2 ? 1 : -1); if (!lod || j % 3 === 0) put('sgear', null, mm(colsR(xd, yd, T), mm(rz(sgk[min(63, j)] + j), scl3(r * 0.98))), add(SP[j], mul(T, sl * 0.02)), 1, { d0: 0.3 + 0.25 * u, glow: 0.1 + charge * 0.5 }, ordS);
        if (j === (nS >> 1)) setA('tailMid', SP[j]); cnt('vertebra'); }
      st.sxd = xd;
      // the serpent's head: along the last segment, turned toward its aim (or looking about on its own)
      const dEnd = SD[nS - 1], hpS = SP[nS]; let lookD = null;
      if (sAimM) lookD = norm(sub(add(sAimM, [0, 0, 2.5]), hpS)); else { const la = hold(t, 4.3, 9.7) * 1.3 * lv, lp = 0.15 + 0.25 * hold(t, 3.1, 5.3) * lv, base = norm(mv(BRh(I3), [cos(la) * 0.7 + 0.3, sin(la), lp])); lookD = base; }
      const lk2 = lerp3(dEnd, lookD, 0.85 * shE), fwdT = len(lk2) > 0.25 ? norm(lk2) : norm(add(lk2, [0, 0, 0.5])), sF = st.sF ? (st.sF = norm(lerp3(st.sF, fwdT, 1 - exp(-dt * 9)))) : (st.sF = fwdT); if (snap) st.sF = fwdT;
      const sUp = norm(sub([0, 0, 1], mul(st.sF, dot(st.sF, [0, 0, 1])))), Rsh = colsR(st.sF, cross(sUp, st.sF), sUp), ssc = (0.92 + 0.06 * (k - 1)) * (0.4 + 0.6 * shE), SHP = p2 => add(hpS, mv(Rsh, mul(p2, ssc))), sw0 = ASM.shead;
      const so = { d0: 0.55, glow: 0.3 + charge * 0.5 + sStr * 0.5, g2: charge + sJaw * 0.5, wear: charge };
      put('shead', k, mm(Rsh, scl3(ssc)), SHP([0.1, 0, 0]), 1, so, sw0); cnt('serpentHead');
      const SJ = [0.5, 0, -0.45], Rsj = ry(sJaw * 0.85); put('sjaw', null, mm(Rsh, mm(scl3(ssc), Rsj)), SHP(add([0.1, 0, 0], sub(SJ, mv(Rsj, SJ)))), 1, so, sw0); cnt('serpentJaw');
      for (const [p2, d2, L2] of [[[0.25, 0.5, 0.85], [-1, 0.32, 0.42], 2.6 + 0.4 * k], [[-0.05, 0.8, 0.1], [-1, 0.55, -0.1], 1.5 + 0.2 * k]]) for (const sg of [1, -1]) { const dd = norm(mv(Rsh, [d2[0], sg * d2[1], d2[2]])); put('shorn', null, mm(frameZ(dd, sUp), scl3(1.3 * ssc, 1.3 * ssc, L2 * ssc)), SHP([p2[0] + 0.1, sg * p2[1], p2[2]]), 1, so, sw0); }
      const ncr = lod ? 3 : 4 + (k - 1); for (let i = 0; i < ncr; i++) { const u = i / max(1, ncr - 1), dd = norm(mv(Rsh, [-0.8 - 0.3 * u, 0, 0.5 + 0.3 * (1 - u) + sStr * 0.3 + 0.05 * sin(t * 2 - i) * lv])); put('scrb', null, mm(frameZ(dd, mv(Rsh, [0, 1, 0])), scl3(ssc, 1.2 * ssc, (1.0 + 1.3 * sin(PI * min(1, 0.25 + u * 0.8))) * ssc)), SHP([lerp(1.9, -0.8, u), 0, 1.1 - 0.3 * u * u]), 1, { d0: 0.55, glow: 0.3 + charge * 0.5, g2: charge, noInk: 1 }, sw0); }
      setA('serpentHead', hpS); setA('serpentMouth', SHP([4.6 + 0.1, 0, -0.55])); out.sTip = scrO(hpS, out.sTip || {}); }
    /* ---- the wings (Jörmungandr's system): mounts on the back, turbines, three spars with pistons, rows of blades each on its own spring ---- */
    const wIn = Array.isArray(S.wings) ? S.wings : WDEF, wSw = max(-1, min(1, num(S.wingSweep, 0))), kL = 1 + 0.14 * (k - 1);
    const shp = st.wshp || (st.wshp = new Float32Array(8)), upB = mv(Mb, [0, 0, 1]), cF = mv(Mb, [1, 0, 0]);
    const kick = f2(st, 'wkk', cl(num(S.wingKick, 0)) * lv, 13, 0.55, dt, snap);   // (v623 S.wingKick 0..1, optional: a strike's power stroke: the wings drive down and fold back, the primaries flare, then spring back)
    for (let w = 0; w < (SPEC ? 0 : 8); w++) { const p = w >> 1, sg = w & 1 ? -1 : 1, PP = PAIR[p], wE = aE(WASM(p)), BPw = PP.m[0] > SPJ[0][0] ? BPf : BP, BRw = PP.m[0] > SPJ[0][0] ? BRf : BR;
      const spT = cl(num(wIn[p], WDEF[p]) * wE + air * 0.06 * wE);   /* (v623: was +0.35 airborne, which pushed every flight pose to the full sideways span: a spiked star from the game's camera) */ shp[w] = snap ? spT : lerp(shp[w], spT, 1 - exp(-dt * 3.2)); const spr = cl(shp[w] - max(0, accl) * 0.1), opn = cl(spr / RSP), ext = cl((spr - RSP) / (1 - RSP)), ops = opn * opn * (3 - 2 * opn), exs = ext * ext * (3 - 2 * ext);   // (v623: 0..RSP folded -> raised heraldic spread (up and back, fans open: it reads from the game's camera), RSP..1 -> the full span)
      const swS = -wSw * 0.55 + max(0, accl) * 0.25 + runK * mvK * 0.2 + 0.42 * (1 - opn) * (1 - opn) * (1 - air) + 0.18, elS = sg * rollS * 0.1 + 0.03 * sin(t * 0.9 + w) * lv + charge * 0.04 * sin(t * 23 + w);
      const ba = wBeat * PP.amp * (0.3 + 0.7 * spr), ph = Wph[p] + (sg < 0 ? 0.3 : 0) + 0.2 * hold(t, 2.3 + p * 0.4, w * 1.7) * lv, adj = 0.05 * hold(t, 1.7 + p * 0.3, w * 3.1) * lv;
      const fK = 0.4 + 0.6 * spr + 0.9 * ops, flap = SW(ph) * ba * 0.24 * fK, flap2 = SW(ph - 0.7) * ba * 0.3 * fK, flap3 = SW(ph - 1.3) * ba * 0.34 * fK;   // (v623: the raised spread beats deeper)
      const sq = SWq(ph), lagV = (sq < 0.42 ? sin(PI * sq / 0.42) : -sin(PI * (sq - 0.42) / 0.58)) * min(1, ba * 2), upF = (sq > 0.42 ? sin(PI * (sq - 0.42) / 0.58) : 0) * 0.2 * min(1, ba * 2) * spr;
      const Af = j => (spr < RSP ? lerp(PP.fd[j], PP.rs[j], ops) : lerp(PP.rs[j], PP.sp[j], exs)), kS = kick * 0.32, hSw = Af(0) + swS + adj + kS, hEl = Af(1) + elS + flap - kick * 0.42, fSw = Af(2) + swS * 1.1 + kS * 1.2, fEl = Af(3) + elS + flap2 - kick * 0.55, nSw = Af(4) + swS * 1.2 + kS * 1.3, nEl = Af(5) + elS + flap3 + adj - kick * 0.5;
      const dirW = (sw2, el) => mv(Mb, [-sin(sw2) * cos(el), sg * cos(sw2) * cos(el), sin(el)]), o = norm([PP.o[0], sg * PP.o[1], PP.o[2]]);
      const mb0 = bodyPt(PP.m[0], PP.m[1], 0.1), mp0 = [mb0[0], sg * mb0[1], mb0[2]], M0 = BPw(mp0), W0 = BPw(add(mp0, mul(o, 1.45)));
      const Ls = PP.L.map(v => v * kL * 0.88 * (0.35 + 0.65 * wE)), dh = dirW(hSw, hEl), E = add(W0, mul(dh, Ls[0])), df = dirW(fSw, fEl), Wr = add(E, mul(df, Ls[1])), dn = dirW(nSw, nEl), Tp = add(Wr, mul(dn, Ls[2]));
      const rsK = ops * (1 - exs), trl0 = mv(Mb, norm([lerp(PP.tr[0], -0.85, rsK), sg * lerp(PP.tr[1], 0.2, rsK), lerp(PP.tr[2], -0.45, rsK)])), perp = d2 => { let v = sub(trl0, mul(d2, dot(trl0, d2))); if (len(v) < 0.05) v = sub(mul(upB, -1), mul(d2, -dot(upB, d2))); return norm(v); };
      const nOf = d2 => { let nW = norm(cross(d2, perp(d2))); if (dot(nW, cF) < 0) nW = mul(nW, -1); return nW; }, n0 = nOf(dh), wo = WASM(p), wd0 = { d0: 0.62 + 0.02 * p, g2: charge, wear: charge, glow: 0.1 + charge * 0.3 };
      const tl = cl(turbI * 0.6 + charge * 0.8 + heartI * 0.2), tsp = st['ts' + w] = (st['ts' + w] || 0) + dt * (1.0 + 7 * turbI + 5 * charge) * sg * (p % 2 ? -1 : 1) * TAU * 0.5;
      put('mount', null, mm(frameZ(dh, n0), scl3(1.2)), M0, 1, wd0, wo);
      put('mring', null, mm(frameZ(o, [1, 0, 0]), mm(rz(hSw * 2.2 * sg), scl3(1.2))), BPw(add(mp0, mul(o, 0.3))), 1, { d0: 0.62, glow: 0.2 + charge * 0.6 }, wo);
      const Rt = frameZ(n0, dh), tR = PP.tR * (1 + 0.08 * (k - 1)), tw = wo;
      put('thouse', k, mm(Rt, scl3(tR)), W0, 1, { d0: 0.62, glow: 0.2 + tl * 0.5, g2: charge, wear: charge }, tw); cnt('wing');
      put('trotor', null, mm(Rt, mm(rz(tsp), scl3(tR))), add(W0, mul(n0, 0.05 * tR)), 1, { d0: 0.62, glow: tl * 0.3 }, tw);
      put('tcore', null, mm(Rt, mm(rz(-tsp * 0.3), scl3(tR))), add(W0, mul(n0, 0.12 * tR)), 1, { d0: 0.64, glow: 0.6 + 0.15 * k + tl * 1.4 + charge * 0.6, g2: 0.5 + tl, kind: 0, noInk: 1 }, tw);
      setA('wing' + p + (sg > 0 ? 'L' : 'R'), W0); const to2 = out.turb[w] || (out.turb[w] = {}); scrO(W0, to2); to2.r = tR * K; to2.lit = tl;
      const bF = d2 => { const nW = nOf(d2); return [nW, cross(d2, nW)]; };
      const bone = (a, d2, L2) => { const [bx, by] = bF(d2); put('wbone', k, colsR(mul(bx, 1.5), mul(by, 1.5), mul(d2, L2)), a, 1, { d0: 0.62, g2: 0.4 + charge, glow: 0.2 + 0.1 * k + charge * 0.4, wear: charge }, wo); };
      bone(W0, dh, Ls[0]); bone(E, df, Ls[1]); bone(Wr, dn, Ls[2] * 0.72);
      put('wjoint', null, mm(BRw(I3), scl3(1.2)), E, 1, Object.assign({}, wd0, { glow: 0.3 + charge * 1.2 }), wo); put('wjoint', null, mm(BRw(I3), scl3(1.0)), Wr, 1, Object.assign({}, wd0, { glow: 0.3 + charge * 1.2 }), wo);
      const PSw = [[add(W0, mul(dh, Ls[0] * 0.3)), add(E, mul(df, Ls[1] * 0.28))], [add(E, mul(df, Ls[1] * 0.62)), add(Wr, mul(dn, Ls[2] * 0.2))]]; if (!lod && (p === 2 || k >= 3)) PSw.push([add(W0, mul(dh, Ls[0] * 0.55)), add(E, mul(df, Ls[1] * 0.12))]);
      PSw.forEach(([a3, b3], pi) => piston('w' + w + pi, add(a3, mul(n0, 0.6)), add(b3, mul(n0, 0.6)), upB, 1.2, wd0, wo));
      const bfS = st['bf' + w] || (st['bf' + w] = new Float32Array(96)), bvS = st['bv' + w] || (st['bv' + w] = new Float32Array(96)), drive = flap * 1.4 + trn * 0.05 * sg - vz * 0.02 + max(0, accl) * 0.25 - max(0, -accl) * 0.06 + lagV * 0.25 * spr + charge * 0.05 * sin(t * 19 + w) + kick * 0.9;
      const L0 = Ls[0], L1 = Ls[1], L2 = Ls[2], LT = L0 + L1 + L2, onB = s0 => { const d0 = s0 * LT; return d0 < L0 ? [add(W0, mul(dh, d0)), dh] : d0 < L0 + L1 ? [add(E, mul(df, d0 - L0)), df] : [add(Wr, mul(dn, min(L2, d0 - L0 - L1))), dn]; };
      let jj = 0; const fold = min(1, 1 - opn + upF), CURL = [0.05, 0.03, -0.02, 0.06][p];
      for (const [nm, cntF, s0, s1, Lf, fan0, fan1, offL, wd] of ROWS[p]) { if (!cntF[k]) continue; const nC = max(2, round(cntF[k] * (lod ? 0.62 : 1)) - (low && nm === 'fb' ? 1 : 0));
        for (let i = 0; i < nC; i++) { const u = nC > 1 ? i / (nC - 1) : 0, sp0 = lerp(s0, s1, u), [P0, bd] = onB(lerp(sp0, s0 + (sp0 - s0) * 0.7, fold)), trl = perp(bd), nW = nOf(bd);
          const fan = lerp(lerp(fan0, fan1, pow(u, 1.2)), 0.12 + 0.9 * u, fold * 0.85) + kick * 0.3 * u, bdir = norm(add(mul(trl, cos(fan)), mul(bd, sin(fan))));
          const j = jj++; if (j < 96) { if (dt > 0) { bvS[j] += ((drive * (0.5 + u) - bfS[j]) * (50 + 25 * hash(j + w * 9)) - bvS[j] * (6 + 3 * u)) * dt; bfS[j] += bvS[j] * dt; } else if (snap) { bfS[j] = 0; bvS[j] = 0; } }
          const wide = norm(cross(bdir, nW)), Rb = axisR(wide, (j < 96 ? bfS[j] : 0) + 0.03 * sin(t * 1.7 + j + w) * lv), zA = mv(Rb, bdir), hv = hash(j * 1.73 + w * 5.1), Rtw = axisR(zA, (hv - 0.5) * 0.08), xA = mv(Rtw, mv(Rb, nW)), yA = cross(zA, xA);
          const Lb = Lf(u) * kL * 0.9 * (0.4 + 0.6 * wE) * (nm === 'fc' ? (1 + 0.12 * (k - 1)) : 1) * (0.93 + 0.14 * hv), cr = nm === 'fc', bdv = cr ? 0 : max(-0.1, min(0.12, (CURL + (hv - 0.5) * 0.05 + (j < 96 ? bvS[j] : 0) * 0.006) * (0.4 + u)));
          put(nm, null, colsR(mul(xA, cr ? 1.5 : 1.4), mul(yA, wd * (0.85 + 0.15 * sin(PI * u)) * (cr ? 0.5 : 1) * (1 + 0.22 * rsK)), mul(zA, Lb)), add(add(P0, mul(nW, offL)), mul(trl, offL > 0.3 ? 0.9 : 0)), 1, { bd: bdv * Lb / 1.4, d0: 0.64 + 0.002 * j, g2: 0.3 + charge * 1.2, kind: u, glow: cr ? 0.55 + 0.2 * k + tl * 0.4 + charge * 0.8 : 0.12 + charge * 0.4 + 0.06 * (k - 1), wear: charge, noInk: 1, alpha: dis > 0.02 ? 0.985 : 1 }, [wo[0] + 0.03 * u, wo[1]]); } }
      out.turb[w].tip = scrO(Tp, out.turb[w].tip || {}); }
    /* ---- the Crown of Leo: above the head (lagging, bobbing), lifted (tiles), expanded, split into its storm mechanism; its rings each turning,
       six crystal nodes lit one by one (crownNodes), the Leo emblem, the star nucleus ---- */
    if (!SPEC) { const crA = 1 - cl(num(S.crownAway, 0)), crE = aE(ASM.crown) * sstep(0.02, 0.35, crA), cLift = f2(st, 'cLf', max(0, num(S.crownLift, 0)) * zT, 2.4, 0.8, dt, snap), cExp = f2(st, 'cEx', cl(num(S.crownExpand, 0)), 3, 0.75, dt, snap), cSpl = f2(st, 'cSp', cl(num(S.crownSplit, 0)), 2.6, 0.8, dt, snap);
      const cNod = max(0, min(6, num(S.crownNodes, 0))), csp = st.csp = (st.csp || 0) + dt * (0.35 + 0.9 * cExp + 1.2 * cSpl + charge * 0.8) * num(S.crownSpin, 1);
      const tgtC = add(add(hp, mv(BRf(rz(hYaw * 0.5)), [0.6 + 0.4 * roar, 0, CROWNH + 0.2 * (k - 1)])), [0, 0, cLift + 0.25 * sin(t * 1.1) * lv + (1 - crE) * 3 + (1 - crA) * 14]);   // (S.crownAway: it has flown off to a Crown of Storms field: up and away, shrinking)
      const cP = st.cP && !snap ? (st.cP = lerp3(st.cP, tgtC, 1 - exp(-dt * 5))) : (st.cP = tgtC), CR = CROWNR[k] * (1 + 1.1 * cExp) * (0.2 + 0.8 * crE);
      const tlt = mm(rx(0.12 * sin(t * 0.7) * lv + rollS * 0.3), ry(-pitch * 0.4 + hPit * 0.2 + 0.08 * sin(t * 0.53 + 1) * lv)), co = { d0: 0.92, glow: 0.35 + charge * 0.6 + cExp * 0.5 + cNod * 0.08, g2: charge + cNod / 6, wear: charge };
      const R1 = mm(tlt, mm(mm(rx(cSpl * 0.55), ry(cSpl * 0.25)), rz(csp))), R2 = mm(tlt, mm(mm(rx(-cSpl * 0.7), ry(cSpl * 0.4)), rz(-csp * 1.4))), R3 = mm(tlt, mm(mm(ry(cSpl * 0.9), rx(cSpl * 0.2)), rz(csp * 2.1)));
      if (crE > 0.02 || asm < 0.999) { put('crO', k, mm(R1, scl3(CR)), add(cP, [0, 0, cSpl * 0.9]), 1, co, ASM.crown); cnt('crown');
      put('crM', null, mm(R2, scl3(CR * 0.76)), add(cP, [0, 0, -cSpl * 0.4 + cExp * 0.3]), 1, Object.assign({}, co, { kind: csp }), ASM.crown);
      put('crI', null, mm(R3, scl3(CR * 0.48)), add(cP, [0, 0, -cSpl * 1.2 + cExp * 0.6]), 1, co, ASM.crown);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, lit = cl(cNod - i), d = mv(R1, [cos(a), sin(a), 0]), np = add(add(cP, [0, 0, cSpl * 0.9]), mul(d, CR * (1.0 + 0.35 * cSpl)));
        put('crN', null, mm(mm(R1, rz(a)), scl3(CR * 0.55 * (1 + 0.3 * lit))), add(np, mul(mv(R1, [0, 0, 1]), 0.12 * CR)), 1, { d0: 0.92, glow: 0.2 + lit * 2.2 + charge * 0.5, g2: lit, noInk: 1 }, ASM.crown); }
      if (cSpl > 0.02) for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, d = mv(R1, [cos(a), sin(a), -0.15]); put('crP', null, mm(frameZ(d, mv(R1, [0, 0, 1])), scl3(CR * 0.6, CR * 0.6, CR * (0.15 + 0.7 * cSpl))), add(add(cP, [0, 0, cSpl * 0.9]), mul(d, CR * 1.05)), 1, { d0: 0.92, glow: 0.4 + cSpl + charge, g2: cSpl }, ASM.crown); }
      put('crS', null, mm(tlt, mm(rz(-csp * 0.8), scl3(CR * 0.55 * (1 + 0.4 * cExp)))), add(cP, [0, 0, -cSpl * 0.4 + cExp * 0.4]), 1, { d0: 0.93, glow: 0.8 + cNod * 0.15 + charge * 0.8 + cExp, noInk: 1 }, ASM.crown);
      put('crC', null, mm(tlt, scl3(CR * 0.1 * (1 + 0.8 * cExp + 0.15 * sin(t * 6)))), add(cP, [0, 0, -cSpl * 0.4 + cExp * 0.4]), 1, { d0: 0.93, glow: 1.2 + charge + cExp, g2: 1, kind: 0, noInk: 1 }, ASM.crown); }
      setA('crown', add(cP, [0, 0, -cSpl * 0.4 + cExp * 0.4])); out.crownR = CR; }
    { const occ = st.occ || (st.occ = []); occ.length = 0; const oc4 = (p, r) => occ.push([p[0], p[1], p[2], r]); oc4(BPf([5.5, 0, 10.0]), 2.3); oc4(BP([-0.5, 0, 10.0]), 2.0); oc4(BPh([-6.6, 0, 10.2]), 2.2); oc4(add(hp, mv(Rhd, [1.8, 0, 0.3])), 1.3 * hsc); if (st.sP) for (let i = 4; i < st.sP.length && occ.length < 10; i += 8) oc4(st.sP[i], srad(i / st.sP.length, k) * 0.6); }
    /* ---- the charge: beads of gold light running from the heart along the conduits to the horns, the claws, the serpent and the wings ---- */
    if (charge > 0.05 && !low && !SPEC) { const paths = [[HC, hp, HPt([0.9, 1.3, 1.6])], [HC, hp, HPt([0.9, -1.3, 1.6])], [HC, BPf([5.5, 2.4, 9.3]), add(FP[0], [0, 0, 1])], [HC, BPf([5.5, -2.4, 9.3]), add(FP[1], [0, 0, 1])], [HC, BP([0, 0, 12]), BPh(TROOT), st.sP[st.sP.length >> 1]]];
      paths.forEach((P, pi) => { const C = cumL(P), Lt = C[C.length - 1]; for (let j = 0; j < 3; j++) { const f = (t * (1.4 + charge) + j / 3 + pi * 0.17) % 1, q2 = samp(P, C, f * Lt, { i: 0 }), q3 = samp(P, C, min(Lt, f * Lt + 0.3), { i: 0 }), dd = norm(sub(q3, q2));
        put('bead', null, mm(frameZ(dd, upB), scl3(0.7, 0.7, 0.7 + 1.5 * charge)), q2, 1, { d0: 0.9, glow: 0.8 + charge * 1.5, alpha: 0.95, noInk: 1 }, null); } }); }
    /* ---- the dissolve: pearl-white feathers and gold fragments leaving the body (the body first, the serpent in a spiralling stream, the wings,
       the crown last) ---- */
    if (dis > 0.01 && !SPEC) { const nF = low ? 24 : lod ? 40 : 64, sP = st.sP || [];
      for (let i = 0; i < nF; i++) { const h1 = hash(i * 3.17 + 1), h2 = hash(i * 7.31 + 2), h3 = hash(i * 1.91 + 5), grp = i % 4, d0 = [0.15, 0.4, 0.66, 0.9][grp], f = cl((dis - d0 * 0.75 + 0.05) / 0.38); if (f <= 0.001 || f >= 0.999) continue;
        let p0; if (grp === 0) p0 = BP([lerp(-9, 8.5, h1), (h2 - 0.5) * 5, 7 + h3 * 6]); else if (grp === 1) p0 = sP[floor(h1 * (sP.length - 1))] || BP([-12, 0, 8]); else if (grp === 2) p0 = BP([lerp(-3, 4, h1), (h2 > 0.5 ? 1 : -1) * (3 + h3 * 12), 13 + h2 * 9]); else p0 = st.cP || BP([11, 0, 22]);
        const sp2 = grp === 1 ? f * 7 + h1 * 6 : f * 3, rr = (grp === 1 ? 2.5 : 4 + 6 * h2) * f, pos = add(p0, [cos(sp2 + h3 * 6) * rr - f * 4 * h1, sin(sp2 + h3 * 6) * rr, f * (6 + 10 * h3)]), a2 = f * 9 + h1 * 7;
        const R = mm(axisR(norm([h1 - 0.5, h2 - 0.5, 0.6]), a2), scl3(grp === 3 ? 0.8 : 1.2)); put(i % 3 ? 'frag' : 'shard', null, mm(R, scl3(1, 1.6, 2.2 * (1 - f * 0.6))), pos, 1, { d0: 2, glow: 0.4 + (1 - f) * 1.4, g2: 1, alpha: min(0.99, (1 - f) * 1.4), noInk: 1 }, null); } }
    /* ---- the anchors and the extents ---- */
    out.shadow = scrO([0, 0, 0], out.shadow || {}); out.shadow.r = 12 * K;
    { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const pts = [[0, 0, 0]]; for (const nm of ANCH) { const a = AW[nm]; if (a) pts.push(a); } for (let w = 0; w < 8; w++) { const tp = out.turb[w] && out.turb[w].tip; if (tp) pts.push(null); }
      for (const a of pts) { if (!a) continue; const X = a[0] * K, Y = (a[1] * SE - a[2] * CE) * K; x0 = min(x0, X); x1 = max(x1, X); y0 = min(y0, Y); y1 = max(y1, Y); }
      for (let w = 0; w < 8; w++) { const tp = out.turb[w] && out.turb[w].tip; if (tp) { x0 = min(x0, tp.x - X0); x1 = max(x1, tp.x - X0); y0 = min(y0, tp.y - Y0); y1 = max(y1, tp.y - Y0); } }
      const m = 2.5 * K; out.ext = [x0 - m, y0 - m, x1 + m, y1 + m]; }
    for (const nm of ANCH) { const a = AW[nm]; if (!a) continue; const o2 = out[nm + 'P'] || (out[nm + 'P'] = {}); o2.x = X0 + a[0] * K; o2.y = Y0 + (a[1] * SE - a[2] * CE) * K; }
    return out;
    function hw2(w, u) { return [lerp(w[0], w[1], u * 0.6), w[1]]; }
    function piston(key, a, b, upH, rr, op, ord) { const d = sub(b, a), Dd = len(d) || 1e-3, dn = mul(d, 1 / Dd), PR = st.pist || (st.pist = {}); let L0 = PR[key]; if (L0 == null || snap) L0 = PR[key] = Dd;
      const Lc = L0 * 0.58, Lr = L0 * 0.58, R = frameZ(dn, upH); put('pc', null, mm(R, scl3(rr, rr, min(Lc, Dd))), a, 1, op, ord); put('pr', null, mm(frameZ(mul(dn, -1), upH), scl3(rr, rr, min(Lr, Dd))), b, 1, op, ord); }
  }
  /* the serpent's radius along it (0 the root .. 1 the head) */
  const srad = (u, k) => (lerp(1.2, 0.52, pow(u, 0.85)) + 0.22 * sstep(0.86, 1, u)) * (1 + 0.05 * (k - 1));
  /* a blend of two rotations (component-wise, re-orthonormalised: for small angles) */
  function lerpR(A, B, u) { const x = norm([lerp(A[0], B[0], u), lerp(A[3], B[3], u), lerp(A[6], B[6], u)]), z0 = [lerp(A[2], B[2], u), lerp(A[5], B[5], u), lerp(A[8], B[8], u)], y = norm(cross(z0, x)), z = cross(x, y); return colsR(x, y, z); }

  /* ================= drawing ================= */
  const POOL = [], ITEMS = [], TRANS = []; let NP = 0;
  const item = () => { const g = POOL[NP] || (POOL[NP] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); NP++; return g; };
  const STATS = { ms: 0, msPose: 0, n: 0, items: 0, W: 0, H: 0, calls: 0, tris: 0, passes: 0, batches: 0, verts: 0 }, RES = { k: 1 };
  const hq = () => { if (lowFx()) return false; try { return typeof GQ === 'undefined' || !GQ.level || GQ.level() === 0; } catch (e) { return true; } };
  const budget = j => (j === 2 ? 0.7e6 : 1e12), FCAP = 1.75;
  const OCC = new Float32Array(48);
  function blit(c, items, box, Sv0, bud, opts) {
    let [rx0, ry0, rx1, ry1] = box; const vb = visBox(c); if (vb) { rx0 = max(rx0, vb[0]); ry0 = max(ry0, vb[1]); rx1 = min(rx1, vb[2]); ry1 = min(ry1, vb[3]); } if (!(rx1 > rx0 + 1 && ry1 > ry0 + 1) || !items.length) return true;
    let m = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !flag('__MI_GLHQ'), dev = (m ? max(0.25, hypot(m.a, m.b)) : 1) * (soft ? 0.5 : RES.k) * (typeof GQ !== 'undefined' && GQ.animaK ? GQ.animaK() : 1) * (opts.res || 1);
    if (opts.cap > 0 && dev > opts.cap) dev = opts.cap;   // (v623: the fight pass at most 1.75 device px a CSS px: the raised spread's larger box costs no more fill than the folded wings did at 2x)
    const bw = rx1 - rx0, bh = ry1 - ry0; let W = ceil(bw * dev), H = ceil(bh * dev); const scl = min(1, GLCAP / max(W, H)); W = max(2, ceil(W * scl)); H = max(2, ceil(H * scl));
    if (W * H > bud) { const q = sqrt(bud / (W * H)); W = max(2, ceil(W * q)); H = max(2, ceil(H * q)); }
    const x = Sv0.X, y = Sv0.Y, kk = Sv0.kk; const Sv = Object.assign({}, Sv0.base, { cl: [2 * kk / bw, 2 * (x - rx0) / bw - 1, -2 * kk / bh, 1 - 2 * (y - ry0) / bh], outline: Sv0.base.outline ? max(0.6, 0.7 * (W / bw)) : 0 });
    const alp = opts.alpha == null ? 1 : opts.alpha, blA = opts.bloom && alp > 0.004 ? alp * opts.bloom : 0, blB = blA > 0.01 && bloom(c, items, Sv, W, H, rx0, ry0, bw, bh, blA);
    const cvs = GLM.render(W, H, Sv, items); if (!cvs) return false; STATS.passes++; STATS.calls += GLM.stats ? GLM.stats.calls : 0; STATS.tris += GLM.stats ? round(GLM.stats.tris) : 0; STATS.W = W; STATS.H = H;
    if (alp > 0.004) { c.save(); c.globalAlpha = min(1, alp); if (opts.comp) c.globalCompositeOperation = opts.comp; c.drawImage(cvs, 0, 0, W, H, rx0, ry0, bw, bh); c.restore(); if (blB) bloomDraw(c, blB, blA); } return true;
  }
  /* the soft bloom (the heart, the turbines' cores, the crown's star and nodes, the crystal feathers): the bright parts alone rendered small,
     blurred, laid over with 'screen'; never under lowFx; off by default in fights (opts.bloom) */
  let BLC = null, BLX = null, BL2 = null, BL2X = null; const BRI = [], BLP = {};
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
  function bloomDraw(c, P, a) { c.save(); c.imageSmoothingEnabled = true; c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.5 * a; c.drawImage(BLC, 0, 0, P.cw, P.ch, P.x, P.y, P.w, P.h); c.globalAlpha = 0.7 * a; c.drawImage(BL2, 0, 0, P.w2, P.h2, P.x, P.y, P.w, P.h); c.restore(); }
  /* (batching, as Jörmungandr: every part drawn many times a frame is merged per mesh into one dynamic mesh (its vertices posed on the CPU into
     preallocated buffers): one draw call per mesh. A chain's conduit vertices carry their copy's index (aux + i): the current runs along it) */
  const BRT = new Set(['fc', 'tcore', 'hnuc', 'hshl', 'hstar', 'crS', 'crC', 'crN', 'srot', 'bead']);
  const NOB = new Set(['tor0', 'tor1', 'tor2', 'skull', 'jaw', 'shead', 'hnuc', 'hshl', 'hstar', 'crC', 'crS', 'crN', 'hrrune', 'thr', 'crO', 'crM', 'crI']), CHAIN = new Set(['svcU', 'svcT', 'hseg', 'mb', 'dv']), BQ = new Map(), BM = new Map(), BL = [];
  function batchMesh(L) { let q = BM.get(L.src); if (!q) BM.set(L.src, q = [null, null, null, null]); let bm = q[L.slot]; if (bm && bm.cap >= L.n) return bm;
    if (bm) { OWN.delete(bm); if (typeof GLM !== 'undefined' && GLM.free) GLM.free(bm); }
    const s0 = L.src, nv = s0.nv, ni = s0.idx.length, cap = ceil(L.n * 1.25) + 2, tot = nv * cap, idx = tot > 65535 ? new Uint32Array(ni * cap) : new Uint16Array(ni * cap), att = new Float32Array(tot * 3), ins = !!L.ins;
    for (let c = 0; c < cap; c++) { att.set(s0.att, c * nv * 3); if (ins) for (let v = 0; v < nv; v++) { const o = (c * nv + v) * 3; if (round(att[o]) === CH) att[o + 2] += c; } for (let i = 0; i < ni; i++) idx[c * ni + i] = s0.idx[i] + c * nv; }
    bm = q[L.slot] = { pos: new Float32Array(tot * 3), nrm: new Float32Array(tot * 3), att, idx, nv: tot, ntri: ni * cap / 3, gl: null, cap }; OWN.add(bm); return bm; }
  function fillBatch(bm, L) { const s0 = L.src, nv = s0.nv, P = s0.pos, N = s0.nrm, BPo = bm.pos, BNo = bm.nrm; let o = 0;
    for (let e = 0; e < L.n; e++) { const E = L.E[e], R = E.R, T = E.T, tq = E.tp - 1, bd = E.bd; for (let v = 0, i3 = 0; v < nv; v++, i3 += 3) { let x = P[i3], y = P[i3 + 1]; const z = P[i3 + 2], a = N[i3], b = N[i3 + 1], c = N[i3 + 2];
      if (tq) { const f = 1 + tq * (z < 0 ? 0 : z > 1.2 ? 1.2 : z); x *= f; y *= f; } if (bd) x += bd * z * z;
      BPo[o] = R[0] * x + R[1] * y + R[2] * z + T[0]; BPo[o + 1] = R[3] * x + R[4] * y + R[5] * z + T[1]; BPo[o + 2] = R[6] * x + R[7] * y + R[8] * z + T[2];
      BNo[o] = R[0] * a + R[1] * b + R[2] * c; BNo[o + 1] = R[3] * a + R[4] * b + R[5] * c; BNo[o + 2] = R[6] * a + R[7] * b + R[8] * c; o += 3; } }
    STATS.verts += L.n * nv; if (L.n < bm.cap) BPo.fill(0, o);
    if (bm.gl && GLM.touchGeo) GLM.touchGeo(bm); }
  const VIEW = [0, 0, 0];
  function pass(c, S, x, y, size, opts) {
    if (NOGL) return null; opts = opts || {};
    const tf0 = c.getTransform ? c.getTransform() : null, dpx = size * (tf0 ? hypot(tf0.a, tf0.b) : 1), hqN = hq(), st0 = S._mi || null; let lod = opts.lod != null ? !!opts.lod : !opts.full && dpx < (hqN ? LODHQ : LODPX);   // (v614: the fight LOD in fights at every quality: the full set (450k triangles at L7) only for bodies over LODHQ device px)
    if (opts.lod == null && !opts.full && st0) { if (st0.lodSel != null && st0.lodHq === hqN) lod = st0.lodSel; else { st0.lodSel = lod; st0.lodHq = hqN; } }
    if (!ensure(lod) && !(data(!lod).ready)) return null; const DS = data(lod).ready ? data(lod) : data(!lod), lodM = DS === DL;
    try {
      const tP = nowMs(); const M = DS.M, k = kOf(S), K = unitOf(size, k), kk = K / WS, sw = WS, dis = cl(num(S.dissolve, 0)), low = !!(S.lowFx || lowFx() || opts.low), asm = cl(num(S.assemble, 1));
      ITEMS.length = 0; TRANS.length = 0; NP = 0; for (const L of BL) L.n = 0; BL.length = 0; STATS.verts = 0; const BX = [1e9, 1e9, -1e9, -1e9];
      const SPM = opts.spec ? SPMAP : null, HID = opts.hide ? new Set(opts.hide) : null, MIDM = lodM && !low && D && D.ready ? D.M : null; let yawC = 0, HCm = null;
      const put = (nm, ix, R, T, sc, op, ordW) => {
        if (SPM) { const sn = SPM[nm]; if (!sn) return null; nm = sn; ix = null; op = { d0: 0, glow: op.glow || 0, g2: op.g2 || 0, kind: 0, noInk: 1, alpha: 0.99 * (SPA == null ? 1 : SPA), tp: op.tp, bd: op.bd }; }
        if (HID && HID.has(nm)) return null; let mesh = MIDM && MID.has(nm) ? MIDM[nm] || M[nm] : M[nm]; if (!mesh) return null; if (ix != null) mesh = mesh[ix]; if (!mesh) return null;
        sc = sc || 1; let ga = 0; const al = op.alpha == null ? 1 : op.alpha;
        // (the assembly: each part flies in out of the heart at its turn, turning, small, glowing gold)
        if (asm < 0.999 && ordW) { const a = sstep(ordW[0], ordW[1], asm); if (a < 0.02) return null; const from = HCm || T, ax = norm([hash(T[0] * 3.1 + T[2]) - 0.5, hash(T[1] * 5.7 + 1) - 0.5, 0.7]);
          T = add(lerp3(from, T, a), [0, 0, sin(PI * a) * 2.5 * (1 - a)]); R = mm(axisR(ax, (1 - a) * 2.2), R); sc *= 0.3 + 0.7 * a; ga = (1 - a) * 3; }
        const Rm = mm(rz(yawC), R), Tw = mv(rz(yawC), T), z = sw * sc, d0 = op.d0 != null ? op.d0 : 0.4, dd = dis > 0 && d0 < 1.5 ? cl((dis - d0 * 0.75) / 0.3) : 0, spl = dd;
        if (dd >= 0.999) return null;
        if (!NOB.has(nm) && mesh.nv <= 4000 && !opts.noBatch) { const slot = (al < 0.995 ? 1 : 0); let q = BQ.get(mesh); if (!q) BQ.set(mesh, q = [null, null]); const L = q[slot] || (q[slot] = { src: mesh, n: 0, E: [], nm, slot, br: BRT.has(nm), ins: CHAIN.has(nm) });
          if (!L.n) { L.gl = 0; L.g2 = 0; L.sp = 0; L.kind = op.kind || 0; L.al = 1; L.ink = true; L.dz = 0; L.wear = 0; BL.push(L); }
          const e = L.E[L.n] || (L.E[L.n] = { R: new Float64Array(9), T: new Float64Array(3), tp: 1, bd: 0 }); L.n++; for (let i = 0; i < 9; i++) e.R[i] = Rm[i] * sc; e.T[0] = Tw[0]; e.T[1] = Tw[1]; e.T[2] = Tw[2]; e.tp = op.tp == null ? 1 : op.tp; e.bd = op.bd || 0;
          L.gl = max(L.gl, (op.glow || 0) + ga); L.g2 = max(L.g2, op.g2 || 0); L.sp += spl; L.al = min(L.al, al); L.ink = L.ink && !op.noInk; L.dz += Tw[0] * PDW[0] + Tw[1] * PDW[1] + Tw[2] * PDW[2]; L.wear = max(L.wear, op.wear || 0); }
        else { const g = item(); for (let i = 0; i < 3; i++) { g.R0[i] = Rm[i * 3] * z; g.R1[i] = Rm[i * 3 + 1] * z; g.R2[i] = Rm[i * 3 + 2] * z; g.T[i] = Tw[i] * sw; }
          g.mesh = mesh; g.br = BRT.has(nm); g.glow = (op.glow || 0) + ga; g.glow2 = op.g2 || 0; g.spill = spl; g.kind = op.kind || 0; g.wear = op.wear || 0; g.fx = 0; g.first = 0; g.cnt = 0; g.sd = null;
          g.alpha = al; g.outline = !op.noInk && !(g.spill > 0.001) && al > 0.995 && (!lodM || OUTL.has(nm)); (g.alpha < 0.995 ? TRANS : ITEMS).push(g); }
        if (mesh.bs) { const bs = mesh.bs, c3 = add(T, mv(R, mul(bs, sc))), skk = max(hypot(R[0], R[3], R[6]), hypot(R[1], R[4], R[7]), hypot(R[2], R[5], R[8])), w = mv(rz(yawC), c3), rr = (bs[3] * sc * skk * 1.03 + 0.05) * K, X = x + w[0] * K, Y = y + (w[1] * SE - w[2] * CE) * K;
          if (X - rr < BX[0]) BX[0] = X - rr; if (X + rr > BX[2]) BX[2] = X + rr; if (Y - rr < BX[1]) BX[1] = Y - rr; if (Y + rr > BX[3]) BX[3] = Y + rr; }
        return null; };
      let first = true; const put2 = (nm, ix, R, T, sc, op, ordW) => { if (first) { first = false; const s1 = S._mi; yawC = s1 && s1.hd != null ? s1.hd : 0; if (s1 && s1.hpH) HCm = s1.hpH; } return put(nm, ix, R, T, sc, op, ordW); };
      let SPA = null, out;
      if (opts.multi) { yawC = 0; const sOpt = { spec: true, tile: opts.tile, low: true };   // (several spectral beasts in one pass: each posed in its own frame, laid into the first's)
        for (const E of opts.multi) { const Si = E.S; if (!Si) continue; const Ki = unitOf(E.size, kOf(Si)), f = Ki / K, off = [(E.X - x) / K, (E.Y - y) / (SE * K), 0]; SPA = E.alpha == null ? (Si.alpha == null ? 1 : cl(Si.alpha)) : cl(E.alpha);
          const putM = (nm, ix, R, T, sc, op, ordW) => { const Rz = rz(Si._mi && Si._mi.hd != null ? Si._mi.hd : 0); return put(nm, ix, mm(Rz, R), add(mul(mv(Rz, T), f), off), (sc || 1) * f, op, ordW); };
          const o2 = solve0(Si, E.X, E.Y, E.size, sOpt, putM, true); if (!out) out = o2; } if (!out) return null; }
      else out = solve0(S, x, y, size, opts, put2, lodM); out.lod = lodM; if (S._mi) S._mi.hpH = S._mi.aw && S._mi.aw.heart ? mv(rz(-S._mi.hd), S._mi.aw.heart) : null;
      for (const L of BL) { const bm = batchMesh(L); fillBatch(bm, L); const g = item(); g.R0[0] = sw; g.R0[1] = 0; g.R0[2] = 0; g.R1[0] = 0; g.R1[1] = sw; g.R1[2] = 0; g.R2[0] = 0; g.R2[1] = 0; g.R2[2] = sw; g.T[0] = g.T[1] = g.T[2] = 0;
        g.mesh = bm; g.br = L.br; g.cnt = L.n * L.src.idx.length; g.first = 0; g.glow = L.gl; g.glow2 = L.g2; g.spill = L.sp / L.n; g.kind = L.kind; g.wear = L.wear; g.fx = 0; g.alpha = L.al; g.sd = L.dz / L.n * sw;
        g.outline = L.ink && !(g.spill > 0.001) && L.al > 0.995 && (!lodM || OUTL.has(L.nm)); (g.alpha < 0.995 ? TRANS : ITEMS).push(g); L.n = 0; }
      BL.length = 0; STATS.msPose = STATS.msPose * 0.9 + (nowMs() - tP) * 0.1;
      if (!(ITEMS.length + TRANS.length)) return out;
      ITEMS.sort((a, b) => a.mesh.nv - b.mesh.nv); const dzOf = g => (g.sd != null ? g.sd : g.T[0] * PDW[0] + g.T[1] * PDW[1] + g.T[2] * PDW[2]); TRANS.sort((a, b) => dzOf(a) - dzOf(b));
      const ALL = ITEMS.concat(TRANS);
      // the occluders (soft shadows and AO between the parts): the chest, the abdomen, the haunch, the head, the serpent's middle
      let no = 0; const st1 = S._mi, oc = (p, r) => { if (no >= 12 || !p) return; const w = mv(rz(yawC), p); OCC[no * 4] = w[0] * sw; OCC[no * 4 + 1] = w[1] * sw; OCC[no * 4 + 2] = w[2] * sw; OCC[no * 4 + 3] = r * sw; no++; };
      if (!low && !SPM && st1 && st1.occ) for (const s of st1.occ) oc(s, s[3]);
      const fl = cl(num(S.flash, 0)), amb = [AMBC[0] * (1 + 0.9 * fl), AMBC[1] * (1 + 0.75 * fl), AMBC[2] * (1 + 0.45 * fl)];
      const base = { px: PXW, py: PYW, pd: PDW, v: PDW, lk: LW, ls: SBW, lr: RIMW, up: UPW, low, rim: RIMC, amb, t: nowMs() / 1000 % 1000, keep: 2, outline: opts.ink === false || low || SPM ? 0 : 1, outlineCol: OUTC, outlineBias: 0.0025, clip: null, occ: no ? OCC : null, nocc: no };
      const Sv0 = { X: x, Y: y, kk, base }, t0 = nowMs(); STATS.passes = 0; STATS.calls = 0; STATS.tris = 0;
      const blm = low || SPM || opts.bloom === false || flag('__MI_NOBLOOM') ? 0 : num(opts.bloom, 0);
      if (!blit(c, ALL, [floor(BX[0]) - 3, floor(BX[1]) - 3, ceil(BX[2]) + 3, ceil(BX[3]) + 3], Sv0, budget(0), Object.assign({}, opts, { alpha: (opts.alpha == null ? 1 : opts.alpha) * (S.alpha == null ? 1 : cl(S.alpha)), bloom: blm, cap: lodM && !opts.full ? FCAP : 0 }))) return null;
      STATS.ms = STATS.ms * 0.9 + (nowMs() - t0) * 0.1; STATS.n++; if (!GLM.soft && STATS.n > 20) RES.k = STATS.ms > 7 ? max(0.6, RES.k - 0.02) : STATS.ms < 3.5 ? min(1, RES.k + 0.01) : RES.k;
      STATS.items = ALL.length; STATS.batches = ALL.reduce((n, g) => n + (g.cnt ? 1 : 0), 0);
      out.bb[0] = BX[0]; out.bb[1] = BX[1]; out.bb[2] = BX[2]; out.bb[3] = BX[3];
      return out;
    } catch (e) { fail(e); return null; }
  }
  const NOPUT = () => null;
  /* census: the parts a pose puts, per mesh (instances, triangles; no GL) and the model's own part table (wings, horns, legs, mane blades...) */
  function census(S, opts) { opts = opts || {}; const lo = opts.lod !== false; step(1e9, lo); const d = data(lo), M = d.M, by = {}, sig = opts.sig || null; let tris = 0, items = 0;
    const asm = cl(num(S.assemble, 1)), dis = cl(num(S.dissolve, 0));   // (as the pass: parts not yet assembled, or dissolved, are not drawn)
    const put = (nm, ix, R, T, sc, op, ordW) => { if (asm < 0.999 && ordW && sstep(ordW[0], ordW[1], asm) < 0.02) return null; const d0 = op.d0 != null ? op.d0 : 0.4; if (dis > 0 && d0 < 1.5 && cl((dis - d0 * 0.75) / 0.3) >= 0.999) return null;
      let m = M[nm]; if (m && ix != null) m = m[ix]; if (!m || !m.pos) return null; const o = by[nm] || (by[nm] = { n: 0, tris: 0 }); o.n++; o.tris += m.ntri; tris += m.ntri; items++;
      if (sig) sig.push(T[0], T[1], T[2], R[0], R[1], R[2], R[4], R[5], R[8], sc || 1, op.glow || 0, op.g2 || 0, op.wear || 0, op.alpha == null ? 1 : op.alpha, op.bd || 0); return null; };
    const out = solve0(S, 0, 0, opts.size || 146, Object.assign({ tile: 56 }, opts), put, lo); return { tris, items, meshes: Object.keys(by).length, by, parts: Object.assign({}, out.parts) }; }
  function solve(x, y, size, S, opts) { try { return solve0(S, x, y, size, opts || {}, NOPUT, !!(opts && opts.lod)); } catch (e) { return null; } }
  /* the contract: draw(c, X, Y, size, S [, opts]) -> true when drawn, else false (the moves then draw the 2D fallback); the solved anchors object of
     the last pose: out(S) (screen anchors as <name>P, the feet with their step times, the turbines, the extents) */
  function draw(c, X, Y, size, S, opts) { if (!S || !usable()) return false; opts = opts || {}; { const h = HDX(), r = h ? h.draw(c, X, Y, size, S, { alpha: opts.alpha == null ? (S.alpha == null ? 1 : S.alpha) : opts.alpha, tile: opts.tile || S.tile, still: !!opts.still, frozen: !!opts.frozen, shadow: opts.shadow !== false }) : null; if (r) { if (!opts.still) try { solve0(S, X, Y, size, { tile: opts.tile || S.tile }, NOPUT, true); } catch (e) {} return true; } S._mr = null; if (h) { try { solve0(S, X, Y, size, { tile: opts.tile || S.tile }, NOPUT, true); } catch (e) {} return false; } /* (his new body is not there yet: the light stand-in for a moment, never the old painter, whose one great program stops a page at its first use) */ } /* v721 HD */ if (!usable0()) return false; const sh = opts.shadow !== false; if (sh && S._mi && S._mi.out) groundShadow(c, S, X, Y, size);
    const r = pass(c, S, X, Y, size, opts); if (r && opts.glow !== false && size >= 40) glows2D(c, r, S, opts.alpha == null ? 1 : opts.alpha); return !!r; }
  const lastOut = S => (S && S._mi && S._mi.out) || null;
  /* (v612 MM, optional) the ultimate's spectral celestial lions: a low-detail lion silhouette (about 2.5k triangles: body, head, jaw, neck, limbs, paws, the 36
     mane blades, the horns; no wings, serpent or crown) in a translucent golden electric material (fresnel rim, white-hot core lines, flicker), drawn
     additively. drawSpectral(c, X, Y, size, S [, form]) one beast; drawSpectrals(c, [{ X, Y, size, S, alpha }]) any number in ONE pass (eight cost
     about one model's pass). S: the same pose fields (each beast its own S, its springs on S._mi); S.alpha fades it */
  const SPMAP = { tor1: 'spBody', skull: 'spHead', jaw: 'spJaw', nk: 'spNeck', fup: 'spUp', hup: 'spUp', flo: 'spLo', hlo: 'spLo', hmt: 'spLo', pawF: 'spPaw', pawH: 'spPaw', mb: 'spBlade', hseg: 'spHorn', htip: 'spTip' };
  function drawSpectrals(c, list, opts) { if (!usable0() || !list || !list.length) return false; const L = list.filter(E => E && E.S && E.size > 0); if (!L.length) return false; const E0 = L[0];
    if (!ensure(true)) return false; return !!pass(c, E0.S, E0.X, E0.Y, E0.size, Object.assign({ spec: true, multi: L, lod: true, comp: 'lighter', tile: E0.S.tile || E0.size / 2.6 }, opts || {})); }
  function drawSpectral(c, X, Y, size, S, form) { if (!S) return false; if (form != null) S.form = form; return drawSpectrals(c, [{ X, Y, size, S }]); }
  /* anchor(name, size, S, out): a named point's screen offset from X, Y (out.x, out.y px; out.z a depth hint, larger = nearer the camera), from the
     last pose (solved here without the GPU when the model has not been posed yet) */
  const ZA = { x: 0, y: 0, z: 0 };
  function anchor(name, size, S, o) { o = o || {}; if (!S) return null; let st = S._mi; if (!st || !st.aw || !st.aw[name]) { try { solve0(S, 0, 0, size, { tile: size / 2.6 }, NOPUT, true); } catch (e) { return null; } st = S._mi; }
    const a = st && st.aw && st.aw[name]; if (!a) return null; const K = unitOf(size, kOf(S)); o.x = a[0] * K; o.y = (a[1] * SE - a[2] * CE) * K; o.z = (a[1] * CE + a[2] * SE) * K; return o; }
  /* bounds(size, S): the screen extents relative to X, Y ({x0, y0, x1, y1} px) of the last pose (anchors, wing tips, a margin) */
  function bounds(size, S) { if (!S) return null; let st = S._mi; if (!st || !st.out || !st.out.ext) { try { solve0(S, 0, 0, size, { tile: size / 2.6 }, NOPUT, true); } catch (e) { return null; } st = S._mi; }
    const e = st.out.ext, K0 = st.out.unit || 1, f = unitOf(size, kOf(S)) / K0; return { x0: e[0] * f, y0: e[1] * f, x1: e[2] * f, y1: e[3] * f }; }
  /* the soft shadow it casts on the floor: under each paw, the body, the serpent, a broad soft shade under the wings (canvas sprites) */
  function groundShadow(c, S, x, y, size) {
    try { if (typeof glowSprite !== 'function' || typeof blitSized !== 'function') return; const st = S._mi, o = st.out, K = unitOf(size, kOf(S)), spr = glowSprite('#000000'), al = (S.alpha == null ? 1 : cl(S.alpha)) * (1 - cl(num(S.dissolve, 0))) * sstep(0.1, 0.4, cl(num(S.assemble, 1)));
      if (!(al > 0.02)) return; const zU = st.zU || 0, ha = exp(-zU * 0.08); c.save(); c.globalCompositeOperation = 'source-over';
      const g = (wx, wy, rx2, ry2, a) => { const q = mv(rz(o.hd || 0), [wx, wy, 0]), X = x + q[0] * K, Y = y + q[1] * SE * K; c.globalAlpha = min(1, a * al); blitSized(c, spr, X - rx2 * K, Y - ry2 * K, rx2 * 2 * K, ry2 * 2 * K); };
      g(-0.5, 0, 13 * (1 + 0.02 * zU), 5.5, 0.38 * ha); for (const L of LEGS) g(L.fx + 0.4, L.fy, 2.2, 1.2, 0.45 * ha);
      if (st.sP) for (let i = 0; i < st.sP.length; i += 3) { const p = st.sP[i]; const q = mv(rz(-(o.hd || 0)), [0, 0, 0]); void q; const h = p[2]; g(p[0], p[1], 1.6 + h * 0.05, 0.8, 0.22 * exp(-h * 0.1)); }
      c.restore(); } catch (e) {} }
  /* the in-fight glows: soft gold light on the heart, the turbines, the crown's star and lit nodes, the eyes (a few 'lighter' sprites; thinned under lowFx) */
  function glows2D(c, r, S, al) {
    try { if (typeof glowSprite !== 'function' || typeof blitSized !== 'function' || !r || !r.heartP) return false; const u = r.unit || 1, lo = lowFx(), hI = cl(num(S.heart, 0.4)), chg = cl(num(S.charge, 0)), dis = cl(num(S.dissolve, 0)), asm = cl(num(S.assemble, 1)), a0 = al * (1 - dis * 0.7) * sstep(0, 0.1, asm);
      const g = (x, y, rad, col, a) => { if (!(a > 0.01) || !(rad > 0.5)) return; c.globalAlpha = min(1, a * a0); blitSized(c, glowSprite(col), x - rad, y - rad, rad * 2, rad * 2); };
      c.save(); c.globalCompositeOperation = 'lighter';
      // (v614) small accents only (eyes, the heart, the shoulder reactors, the turbines' cores, the crown's star): no haze over the armour
      const hp = r.heartP; g(hp.x, hp.y, u * (1.9 + 0.8 * hI), '#FFB830', 0.16 + 0.18 * hI + 0.12 * chg); g(hp.x, hp.y, u * 0.8, '#FFF2C8', 0.25 + 0.3 * hI);
      for (const sp of [r.shoulderLP, r.shoulderRP]) if (sp) g(sp.x, sp.y, u * 0.9, '#FFE09A', 0.22 + 0.15 * hI);
      if (r.turb) for (const t of r.turb) if (t) g(t.x, t.y, t.r * (0.55 + 0.3 * t.lit), '#FFD27A', 0.14 + 0.22 * t.lit);
      if (r.crownP) g(r.crownP.x, r.crownP.y, u * 0.9, '#FFFBEA', 0.3 + 0.15 * chg);
      for (const e of [r.eyeLP, r.eyeRP]) if (e) { g(e.x, e.y, u * 0.75, '#FFC23A', 0.5); g(e.x, e.y, u * 0.3, '#FFFBEA', 0.55); }
      if (r.serpentHeadP) g(r.serpentHeadP.x, r.serpentHeadP.y, u * 0.6, '#FFD45A', 0.25);
      c.restore(); return true; } catch (e) { return false; }
  }
  /* AnimaArt's entry (02f-anima-art, wired by the moves): o.inst.miS the live pose, else a still per form */
  const STILLS = {};
  function drawAnima(c, k, x, y, size, t, o) {
    o = o || {}; if (!usable()) return false; const ip = o.inst && o.inst.miS; let S = ip; { const h = ip ? null : HDX(); if (h && h.draw(c, x, y, size, h.idle(k, t, o), { alpha: o.alpha == null ? 1 : o.alpha, still: true, frozen: !o.live })) return true; if (!ip && (h || !usable0())) return false; /* (a menu waits for him with its own stand-in; the old model is not built for it) */ } /* v721 HD */
    if (!S) { const key = 'k' + k; S = STILLS[key] || (STILLS[key] = idle(k - 1, 0)); S.t = t || 0; S.face = o.flip ? -1 : 1; }
    const r = draw(c, x, y, size, S, { alpha: o.alpha == null ? 1 : o.alpha, still: !ip && !o.live, tile: o.tile, full: !ip, bloom: ip ? 0 : 0.6, shadow: !!ip });
    if (o.inst && ip) o.inst.miOut = r ? lastOut(S) : null; return r;
  }
  return { get hd() { return !!HDX(); }, jobs(who) { const h = HDX(); return h ? h.jobs(who) : [() => warm0()]; } /* v721 HD: for a loading screen */, API: 1, SCALE, HEIGHT, MT, WS, STATS, RES, LODPX, PAIRS: PAIR.map(p => p.n), NMAJ, ANCH, census, solve, hq, ok: usable, usable, warm, ensure, step, upload, ready: () => !!(D && D.ready) || !!(DL && DL.ready),
    draw, anchor, bounds, release, free: release, gpuCount, out: lastOut, drawSpectral, drawSpectrals, idle, idlePose: idle, drawAnima, kOf, parts: S => census(S || idle(0, 1)).parts,
    get nv() { return D ? D.nv : 0; }, get nt() { return D ? D.nt : 0; }, get ntL() { return DL ? DL.nt : 0; }, get off() { return NOGL; }, get up() { return !!(D && D.up) && !!(DL && DL.up); }, meshes: lo => { const d = lo ? DL : D; return (d && d.M) || null; } };
})();
if (typeof self !== 'undefined') self.MICH_GL = MICH_GL;
