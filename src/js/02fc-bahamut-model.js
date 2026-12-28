/* ---------- (BH) Bahamut, The Thirteenth Anima (key 'ophiuchus'): a real-time GPU model on GLM's skinned path ----------
   A biomechanical dragon built after the user's four paintings (kept out of the repo): six wings in three pairs (upper crowns, the main
   pair with the two long gold-edged leading blades and three steel talons a side, the lower knives), eight scarlet aether tendrils, one
   long segmented black-and-gold tail, a horned narrow head with a hinged jaw, a plated neck with sliding throat plates, a broad chest
   holding the four-pointed Star Core in a layered socket, two foreclaws and two digitigrade legs.
   HOW IT IS DRAWN (new with this model, 20k5uz "BH"): every mesh is STATIC on the GPU and carries, per vertex, two bone indices, a blend
   weight and a sail weight; a frame sends each draw its palette of up to 48 rigid bones (a quaternion, a translation and a scale: eight
   floats a bone) and the vertex shader poses the plates (rigid), the membranes (blended between their two spars, billowing only where the
   sail weight frees them) and the tendrils (tubes blended along their knots). Nothing is re-uploaded per frame and the solver allocates
   nothing: frames, palettes, springs, the tail chain and the tendril knots live in typed arrays made once.
   Pose S (POSE_CONTRACT.md): t, dt, form, tile, alpha, lowFx, rm, flash, face, yaw, bank, pitch, z, vx, vy, speed, turnRate, settle,
   spread[3], beat, ph, brake, unfold, wingPulse[6], slashL, slashR, bladeGlow, headAim, jaw, lookDown, roar, eye, star, starOpen, lock,
   jointGlow, tailMode, tailK, sweep, spin, tendrils[8], converge, tendrilGlow, dissolve, charge. All optional.
   Materials: GLM 2500..2519 (20k5uz BAHA-MAT). Real-GPU WebGL only (window.__BH_GL = 1 / __NG_GL = 1 force it on a software rasteriser for
   the tests, __BH_GLHQ = 1 keeps full resolution there; __BH_GL = 0 turns it off): draw() answers false when it cannot draw and the
   moves then draw the old art. API: warm, usable, draw, bounds, anchor, release, stats, drawPreview (+ idle, solve, parts, census, drawAnima). */
const BAHA_GL = (() => {
  const { sin, cos, max, min, pow, ceil, floor, abs, round, exp, atan2, sqrt, sign, acos, PI } = Math, TAU = PI * 2, EL = 0.62, SE = sin(EL), CE = cos(EL);
  const hypot = (x, y, z) => sqrt(x * x + y * y + (z === undefined ? 0 : z * z));   // (Math.hypot is a library call that hands back a boxed number: thousands of them a frame in the solver)
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u, sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const lowFxG = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const redM = () => { try { return typeof reduceMotion !== 'undefined' && !!reduceMotion; } catch (e) { return false; } };
  const num = (v, d) => (v == null || !isFinite(v) ? d : +v), hash = n => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
  const angD = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
  const flag = k => { try { return typeof window !== 'undefined' ? window[k] : null; } catch (e) { return null; } };
  /* build-time vector helpers (they allocate: used by the generator only, never by the solver) */
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  const WS = 0.06;   // model units -> the pass's units (the depth range holds his whole span at any heading)

  /* the materials (20k5uz BAHA-MAT; a fraction .2 / .3 picks a variant, never .5 or more) */
  const MT = { TI: 2500, tiRecess: 2500.2, scale: 2500.3, GOLD: 2501, goldRadial: 2501.2, goldEdge: 2501.3, hub: 2501.4, SIL: 2502, steel: 2502.2, chrome: 2502.3, horn: 2502.4, OBS: 2503, obsInset: 2503.2,
    SAIL: 2504, STAR: 2505, starLens: 2505.2, core: 2505.3, HALO: 2512, haloEye: 2512.2, haloRed: 2512.3, haloMouth: 2512.4, haloStar: 2512.1, SEAM: 2506, ring: 2506.2, tailGlow: 2506.3, EYE: 2507, MOU: 2508, gum: 2508.2, FANG: 2509, claw: 2509.2, AETH: 2510, trail: 2510.4, TIP: 2511 };
  const { TI, GOLD, SIL, OBS, SAIL, STAR, SEAM, EYE, MOU, FANG, AETH, TIP } = MT;

  /* ================= frames: flat, allocation-free (12 numbers a frame: the rotation row-major, then the origin; world = R local + T) ================= */
  const NFR = 640, FR = new Float64Array(NFR * 12), FSC = new Float64Array(NFR).fill(1);
  const SV = new Float64Array(8);   // (scratch: 0..2 the last point / direction a helper returned, 3..5 a second one, 6..7 piston spans; a typed array, so writing it never boxes a number)
  function fI(d) { d *= 12; FR[d] = 1; FR[d + 1] = 0; FR[d + 2] = 0; FR[d + 3] = 0; FR[d + 4] = 1; FR[d + 5] = 0; FR[d + 6] = 0; FR[d + 7] = 0; FR[d + 8] = 1; FR[d + 9] = 0; FR[d + 10] = 0; FR[d + 11] = 0; }
  function fCp(d, s) { d *= 12; s *= 12; for (let i = 0; i < 12; i++) FR[d + i] = FR[s + i]; }
  /* d = p moved by (ox, oy, oz) in p's own axes */
  function fAt(d, p, ox, oy, oz) { const P = p * 12, D = d * 12, a = FR[P], b = FR[P + 1], c = FR[P + 2], e = FR[P + 3], f = FR[P + 4], g = FR[P + 5], h = FR[P + 6], i = FR[P + 7], j = FR[P + 8];
    const tx = FR[P + 9] + a * ox + b * oy + c * oz, ty = FR[P + 10] + e * ox + f * oy + g * oz, tz = FR[P + 11] + h * ox + i * oy + j * oz;
    FR[D] = a; FR[D + 1] = b; FR[D + 2] = c; FR[D + 3] = e; FR[D + 4] = f; FR[D + 5] = g; FR[D + 6] = h; FR[D + 7] = i; FR[D + 8] = j; FR[D + 9] = tx; FR[D + 10] = ty; FR[D + 11] = tz; }
  /* turn a frame about its own x / y / z axis */
  function fRx(d, a) { if (!a) return; const D = d * 12, c = cos(a), s = sin(a); for (let r = 0; r < 9; r += 3) { const y = FR[D + r + 1], z = FR[D + r + 2]; FR[D + r + 1] = y * c + z * s; FR[D + r + 2] = z * c - y * s; } }
  function fRy(d, a) { if (!a) return; const D = d * 12, c = cos(a), s = sin(a); for (let r = 0; r < 9; r += 3) { const x = FR[D + r], z = FR[D + r + 2]; FR[D + r] = x * c - z * s; FR[D + r + 2] = x * s + z * c; } }
  function fRz(d, a) { if (!a) return; const D = d * 12, c = cos(a), s = sin(a); for (let r = 0; r < 9; r += 3) { const x = FR[D + r], y = FR[D + r + 1]; FR[D + r] = x * c + y * s; FR[D + r + 1] = y * c - x * s; } }
  /* a point (l) / a direction of a frame, in the world: into SV[0], SV[1], SV[2] */
  function fP(f, x, y, z) { f *= 12; SV[0] = FR[f + 9] + FR[f] * x + FR[f + 1] * y + FR[f + 2] * z; SV[1] = FR[f + 10] + FR[f + 3] * x + FR[f + 4] * y + FR[f + 5] * z; SV[2] = FR[f + 11] + FR[f + 6] * x + FR[f + 7] * y + FR[f + 8] * z; }
  function fD(f, x, y, z) { f *= 12; SV[0] = FR[f] * x + FR[f + 1] * y + FR[f + 2] * z; SV[1] = FR[f + 3] * x + FR[f + 4] * y + FR[f + 5] * z; SV[2] = FR[f + 6] * x + FR[f + 7] * y + FR[f + 8] * z; }
  /* a frame at a whose z points at b, its x as near the hint h as it can be: LK = a (0..2), b (3..5), h (6..8) */
  const LK = new Float64Array(9);   // (fLook's nine numbers ride here: a call this large is never inlined, and numbers passed to a real call are boxed)
  function fLook(d) { const D = d * 12, ax = LK[0], ay = LK[1], az = LK[2], bx = LK[3], by = LK[4], bz = LK[5], hx = LK[6], hy = LK[7], hz = LK[8]; let zx = bx - ax, zy = by - ay, zz = bz - az, l = hypot(zx, zy, zz); if (l < 1e-9) { zx = 0; zy = 0; zz = 1; l = 1; } zx /= l; zy /= l; zz /= l;
    let k = hx * zx + hy * zy + hz * zz, xx = hx - zx * k, xy = hy - zy * k, xz = hz - zz * k; l = hypot(xx, xy, xz);
    if (l < 1e-5) { if (abs(zx) < 0.9) { xx = 1 - zx * zx; xy = -zy * zx; xz = -zz * zx; } else { xx = -zx * zy; xy = 1 - zy * zy; xz = -zz * zy; } l = hypot(xx, xy, xz); } xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    FR[D] = xx; FR[D + 1] = yx; FR[D + 2] = zx; FR[D + 3] = xy; FR[D + 4] = yy; FR[D + 5] = zy; FR[D + 6] = xz; FR[D + 7] = yz; FR[D + 8] = zz; FR[D + 9] = ax; FR[D + 10] = ay; FR[D + 11] = az; }   /* (it returns nothing: a number handed back from a call this large is boxed) */
  /* the mirror image of frame s in the plane y = 0 of frame w (w's own y): d = w M w^-1 s M (a proper rotation again) */
  function fMirW(d, s, w) { const W = w * 12, S2 = s * 12, D = d * 12, nx = FR[W + 1], ny = FR[W + 4], nz = FR[W + 7], ox = FR[W + 9], oy = FR[W + 10], oz = FR[W + 11];
    for (let c = 0; c < 3; c++) { const vx = FR[S2 + c], vy = FR[S2 + 3 + c], vz = FR[S2 + 6 + c], k = 2 * (vx * nx + vy * ny + vz * nz), sg = c === 1 ? -1 : 1; FR[D + c] = sg * (vx - k * nx); FR[D + 3 + c] = sg * (vy - k * ny); FR[D + 6 + c] = sg * (vz - k * nz); }
    const tx = FR[S2 + 9] - ox, ty = FR[S2 + 10] - oy, tz = FR[S2 + 11] - oz, k = 2 * (tx * nx + ty * ny + tz * nz); FR[D + 9] = ox + tx - k * nx; FR[D + 10] = oy + ty - k * ny; FR[D + 11] = oz + tz - k * nz; FSC[d] = FSC[s]; }
  /* d = a o b (frames) */
  function fMul(d, a, b) { const A = a * 12, B = b * 12, D = d * 12; const b0 = FR[B], b1 = FR[B + 1], b2 = FR[B + 2], b3 = FR[B + 3], b4 = FR[B + 4], b5 = FR[B + 5], b6 = FR[B + 6], b7 = FR[B + 7], b8 = FR[B + 8], bx = FR[B + 9], by = FR[B + 10], bz = FR[B + 11];
    for (let r = 0; r < 3; r++) { const x = FR[A + r * 3], y = FR[A + r * 3 + 1], z = FR[A + r * 3 + 2], t = FR[A + 9 + r]; FR[D + r * 3] = x * b0 + y * b3 + z * b6; FR[D + r * 3 + 1] = x * b1 + y * b4 + z * b7; FR[D + r * 3 + 2] = x * b2 + y * b5 + z * b8; FR[D + 9 + r] = t + x * bx + y * by + z * bz; } }
  /* a frame's rotation as a quaternion, with its origin and scale, into a palette (8 floats at o) */
  function fPal(P, o, f, sc) { const F = f * 12, m00 = FR[F], m01 = FR[F + 1], m02 = FR[F + 2], m10 = FR[F + 3], m11 = FR[F + 4], m12 = FR[F + 5], m20 = FR[F + 6], m21 = FR[F + 7], m22 = FR[F + 8], tr = m00 + m11 + m22; let x, y, z, w;
    if (tr > 0) { const s = sqrt(tr + 1) * 2; w = 0.25 * s; x = (m21 - m12) / s; y = (m02 - m20) / s; z = (m10 - m01) / s; }
    else if (m00 > m11 && m00 > m22) { const s = sqrt(1 + m00 - m11 - m22) * 2; w = (m21 - m12) / s; x = 0.25 * s; y = (m01 + m10) / s; z = (m02 + m20) / s; }
    else if (m11 > m22) { const s = sqrt(1 + m11 - m00 - m22) * 2; w = (m02 - m20) / s; x = (m01 + m10) / s; y = 0.25 * s; z = (m12 + m21) / s; }
    else { const s = sqrt(1 + m22 - m00 - m11) * 2; w = (m10 - m01) / s; x = (m02 + m20) / s; y = (m12 + m21) / s; z = 0.25 * s; }
    P[o] = x; P[o + 1] = y; P[o + 2] = z; P[o + 3] = w; P[o + 4] = FR[F + 9] * WS; P[o + 5] = FR[F + 10] * WS; P[o + 6] = FR[F + 11] * WS; P[o + 7] = sc * WS; }
  /* the palette entry of a bone that moved from its bind frame b to its current frame c (a membrane's spar): c o b^-1, into P at o (scratch frame NFR - 1) */
  function fPalRel(P, o, c, BIND, b) { const C = c * 12, B = b * 12, D = (NFR - 1) * 12;
    for (let r = 0; r < 3; r++) { const x = FR[C + r * 3], y = FR[C + r * 3 + 1], z = FR[C + r * 3 + 2]; FR[D + r * 3] = x * BIND[B] + y * BIND[B + 1] + z * BIND[B + 2]; FR[D + r * 3 + 1] = x * BIND[B + 3] + y * BIND[B + 4] + z * BIND[B + 5]; FR[D + r * 3 + 2] = x * BIND[B + 6] + y * BIND[B + 7] + z * BIND[B + 8]; }
    for (let r = 0; r < 3; r++) FR[D + 9 + r] = FR[C + 9 + r] - (FR[D + r * 3] * BIND[B + 9] + FR[D + r * 3 + 1] * BIND[B + 10] + FR[D + r * 3 + 2] * BIND[B + 11]);
    fPal(P, o, NFR - 1, 1); }
  /* springs on a flat state: a first-order follow and a second-order one (value at k, its speed at k + 1) */
  function s1(A, k, v, rate, dt, snap) { if (snap) A[k] = v; else if (dt > 0) A[k] += (v - A[k]) * (1 - exp(-dt * rate)); return A[k]; }
  function s2(A, k, v, w, z, dt, snap) { if (snap) { A[k] = v; A[k + 1] = 0; return v; } if (dt > 0) { const n = dt > 0.018 ? ceil(dt / 0.018) : 1, h = dt / n; for (let i = 0; i < n; i++) { A[k + 1] += (w * w * (v - A[k]) - 2 * z * w * A[k + 1]) * h; A[k] += A[k + 1] * h; } } return A[k]; }
  function sL(A, k, v, rate, dt, snap) { if (snap) A[k] = v; else if (dt > 0) { const d = v - A[k], m = rate * dt; A[k] += d > m ? m : d < -m ? -m : d; } return A[k]; }   /* (BH-anim: a follow at a limited speed) */
  function sA(A, k, v, rate, dt, snap) { if (snap) A[k] = v; else if (dt > 0) A[k] += angD(v, A[k]) * (1 - exp(-dt * rate)); return A[k]; }

  /* ================= the anatomy (model units: horn crest to claw = 30; body axes x forward (the chest's normal), y his left, z up the spine;
     the chest frame's origin is the Star Core's height on the spine) ================= */
  const HEIGHT = 30, BODYK = 1.28, WK = 1 / BODYK, SCALE = 0.4 * BODYK, unitOf = size => size * SCALE / HEIGHT;   // (size px -> px a unit: the body, horn to claw, is 0.4 size tall, the full span 2.4 size)
  const BASEH = 20.5;                                  // the chest's height over the floor at S.z = 0 (the claws just clear it)
  const BK = 1.16;                                     // the torso's breadth and depth over its first build (its meshes are put that much wider; everything mounted on it moves out with it)
  const HGRW = 1.15;   // (BH-notes, the user: 'enlarge the head by 15% to make his face more imposing') about the occipital joint, the head bone's own origin
  const HEADK = 1.26 * HGRW;                                  // the head, built in its own units, a little larger than the painting's (it is what people look at); (BH-head: 1.3 before: a small noble head on a long neck)
  const TLK = 1.4, TWK = 1.2;   // (BH-tail, the user: 'the tail 20% thicker and 40% longer') the tail's length and thickness over the first one's
  const TRL0 = 30, TRLZ = 44 * TLK;   // the tail's trail: from this segment on, to this far past the tip's joint
  const NKS = 0.8, NKW = 1.15 * 1.1;   // (BH-body, the user: 'neck can be 20% shorter and 15% thicker'; BH-notes: 'slightly thicken it to convey greater strength': a tenth more) the neck's length and thickness over the long neck's: its curve, its pitch and its rest scale together, so the S keeps its shape
  const NKP = 2.4 * NKS;   // (BH-head) a neck vertebra's pitch along the long neck
  const NNK = 8, NTP = 5, NTL = 46, TLSEG = 2.3 * TLK, NTS = 64, NTEN = 8, NKF = 24, NKL = 12, NTR = 6;   // neck vertebrae, throat plates, tail links and their length (as many as one draw's bones allow: 46 and the tip), the armour's segments along them (more of them, not longer ones: BH-tail), tendrils, their knots (full / fight)
  /* the wings (left side; the right is the mirror image): par the bone it is mounted on, m the shoulder there, La / Lf the humerus and forearm,
     hu / fo their in-plane angles [folded, full] from the outboard horizontal (up positive), sw the plane's sweep back [folded, full] (a little
     forward at full spread: the fans cup toward the front), wb / sb the wrist and shoulder bearings' radii, fingers: [chord angle full, chord angle folded, length, root-to-tip bend (the chord's arc: + bows toward the leading side), kind] */
  const WING = [
    { par: 'CH', m: [-2.7, 1.9, 3.3], La: 5.6, Lf: 6.6, hu: [1.3, 0.75], fo: [1.75, 1.2], sw: [1.0, -0.1], wb: 1.55, sb: 1.0,
      f: [[0.7, 1.62, 51.0, 0.3, 'crown'], [0.48, 1.7, 47.0, 0.28, 'crown2'], [0.27, 1.78, 39.0, 0.22, 'rib'], [0.06, 1.85, 29.0, 0.18, 'rib'], [-0.2, 1.93, 17.0, 0.12, 'rib']] },
    { par: 'CH', m: [-1.9, 5.0, 0.4], La: 7.2, Lf: 7.8, hu: [1.05, 0.38], fo: [-0.1, 0.55], sw: [1.15, -0.07], wb: 2.0, sb: 1.45,
      f: [[0.2, -0.3, 72.6, 0.1, 'lead'], [-0.1, -0.42, 61.0, 0.17, 'fork'], [-0.42, -0.54, 57.0, 0.23, 'sabre'], [-0.74, -0.66, 58.0, 0.26, 'sabre2'], [-1.06, -0.78, 44.0, 0.24, 'rib']] },
    { par: 'PV', m: [-1.5, 3.0, -2.2], La: 3.6, Lf: 3.9, hu: [0.5, 0.0], fo: [-0.7, 0.0], sw: [1.0, -0.09], wb: 1.5, sb: 0.95,
      f: [[-0.6, -0.95, 68.8, 0.09, 'knife'], [-0.86, -1.03, 58.0, 0.16, 'rib'], [-1.12, -1.11, 46.0, 0.18, 'rib'], [-1.38, -1.19, 30.0, 0.14, 'rib']] }];
  const F64 = a => Float64Array.from(a);
  for (const W of WING) { for (const F of W.f) F[2] *= WK; W.m = F64([W.m[0] * BK, W.m[1] * BK, W.m[2]]); W.hu = F64(W.hu); W.fo = F64(W.fo); W.sw = F64(W.sw); W.ff = F64([].concat(...W.f.map(F => [F[0], F[1], F[2], F[3]]))); }   /* (typed tables for the solver: plain arrays that mix whole and fractional numbers make the engine box numbers when read) */
  const NFG = WING.map(w => w.f.length);
  /* a finger's centre line in its own frame (z along the chord, -y the leading side): the arc of bend b over its length L */
  const HOOK = 0.4, fingerY = (b, L, u) => { const u2 = u * u; return -b * L * 0.5 * (4 * u * (1 - u)) * (0.75 + 0.5 * u) + HOOK * abs(b) * L * u2 * u2 * u2; };   /* (the arc bows toward the leading side; past it the tip hooks back toward the trailing side: a claw's curve) */
  /* the tail's rest curve (Catmull-Rom control points, from its root, in the heading frame: x forward, y his left, z up): the broad S below him */
  const TREST = ([[0, 0, 0], [-4, 1, -9], [-9, 13, -25], [-14, 30, -36], [-17, 42, -40], [-13, 49, -43], [-5, 46, -45], [0, 28, -44], [-3, 3, -39], [-9, -19, -35], [-16, -33, -33], [-21, -45, -33], [-21, -56, -35]]).map(p => p.map(v => v * 0.8));   /* (BH-motion, the tail 1.4 times as long: one great lazy S, as painted: down to one side, a wide open turn, right across below him, and away at the far side, where the ribbon flows on; its turns lie flat, toward and away from the view, wide enough for the wave to run through them) */
  const TDRAW = ([[0, 0, 0], [-3, 1, -5], [-6, 5, -9], [-5, 10, -13], [2, 11, -15], [8, 4, -16], [6, -6, -17.5], [-3, -10, -19], [-10, -4, -20.5], [-9, 6, -22], [0, 11, -23.5], [8, 5, -25], [7, -6, -26.5], [-2, -10, -28], [-9, -3, -29.5]]).map(p => p.map(v => v * 0.8));
  /* the tendrils: root (bone, point there), idle control points from the root (heading frame; the right side mirrored), width, its own clock */
  /* (BH-anim, the user's note: 'the tendrils ... 2x longer') each resting curve is drawn again for twice the length: the first still rises above the horns, the second
     streams out across the main wings, the third sweeps diagonally down and then out, the fourth drops beside the legs and trails out just over the floor (at the
     doubled size he hovers only some 50 units up: a curve simply stretched downward would lie on the ground). c0: the first build's curve, kept to measure against:
     each new curve is scaled about its root to exactly twice that one's length */
  const TEN = [
    { par: 'CH', r: [-3.0, 1.1, 2.6], c0: [[-2.88, 3.45, 9.24], [-5.17, 8.97, 21.12], [-4.02, 3.2, 35.64], [-5.75, -9.5, 48.84]], c: [[-4.5, 6.5, 20], [-9, 15, 46], [-7, 3, 74], [-11, -19, 100]], w: 1.0, f: 0.31, p: 0.0, lag: 0.34 },
    { par: 'CH', r: [-3.2, 2.6, 0.9], c0: [[2.07, 12.42, 3.3], [8.68, 30.36, -3.96], [10.26, 49.68, -10.56], [12.91, 69.0, -11.88]], c: [[4, 25, 7], [17, 62, -7], [21, 102, -19], [27, 140, -17]], w: 1.1, f: 0.27, p: 1.7, lag: 0.48 },
    { par: 'AB', r: [-2.6, 2.1, -1.2], c0: [[-0.22, 11.04, -7.92], [6.72, 27.6, -23.76], [8.07, 45.54, -40.92], [11.3, 62.1, -54.12]], c: [[-0.5, 22, -15], [11, 56, -33], [15, 96, -41], [22, 134, -36]], w: 1.05, f: 0.23, p: 3.1, lag: 0.6 },
    { par: 'PV', r: [-2.3, 1.4, -1.6], c0: [[-3.45, 5.52, -11.88], [-1.72, 9.66, -29.04], [-4.02, 4.14, -44.88], [-2.3, 12.42, -60.72]], c: [[-4, 11, -17], [-7, 30, -36], [-18, 58, -42], [-38, 88, -38]], w: 0.95, f: 0.36, p: 4.6, lag: 0.42 }];
  { const lenOf = c => { let L = 0, p = [0, 0, 0]; for (const q of c) { L += hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); p = q; } return L; }; for (const T of TEN) { const k = 2 * lenOf(T.c0) / lenOf(T.c); T.c = T.c.map(p => p.map(v => v * k)); } }
  for (const T of TEN) { T.r = Float64Array.from([T.r[0] * BK, T.r[1] * BK, T.r[2]]); T.c = T.c.map(p => p.map(v => v * WK)); }

  /* ---- the bones: every rigid part's frame, by name; the draw groups (each a palette of at most 48) ---- */
  const BONE = {}, BNAME = []; let NB = 0;
  const bone = n => { BONE[n] = NB; BNAME.push(n); return NB++; };
  const GROUPS = [], grp = (name, list, o) => { const g = Object.assign({ name, bones: Int16Array.from(list), pal: new Float32Array(384), idx: GROUPS.length, rel: false, trans: false }, o || {}); if (g.bones.length > 48) throw new Error('BAHA group ' + name + ' has ' + g.bones.length + ' bones'); GROUPS.push(g); return g; };
  const SIDES = ['L', 'R'];
  { const body = ['CH', 'AB', 'PV', 'SP0', 'SP1', 'SP2', 'SP3', 'ST', 'SR', 'CX1', 'CX2'].map(bone);
    for (let i = 0; i < NNK; i++) body.push(bone('NK' + i)); for (let i = 0; i < NTP; i++) body.push(bone('TP' + i)); for (const n of ['HD', 'JW', 'HX1', 'HX2']) body.push(bone(n));
    for (const s of SIDES) for (const n of ['UA', 'FA', 'HN', 'FG0', 'FG1', 'FG2', 'FG3', 'AC', 'AR']) body.push(bone(n + s));
    grp('body', body);
    const legs = []; for (const s of SIDES) for (const n of ['TH', 'SN', 'MT', 'FT', 'TO0', 'TO1', 'TO2', 'HX', 'KC', 'KR', 'HC', 'HR']) legs.push(bone(n + s)); grp('legs', legs);
    const tail = []; for (let i = 0; i < NTL; i++) tail.push(bone('TL' + i)); tail.push(bone('TT'), bone('TG')); grp('tail', tail, { rel: true });
    for (let w = 0; w < 3; w++) { const L = []; for (const s of SIDES) { for (const n of ['SB', 'HU', 'FO', 'WB']) L.push(bone('W' + w + n + s)); for (let j = 0; j < NFG[w]; j++) L.push(bone('W' + w + 'F' + j + s)); for (let p = 0; p < 3; p++) L.push(bone('W' + w + 'C' + p + s), bone('W' + w + 'R' + p + s)); } grp('wing' + w, L, { wing: w }); }
    for (let w = 0; w < 3; w++) { const L = []; for (const s of SIDES) { L.push(BONE[WING[w].par], BONE['W' + w + 'HU' + s], BONE['W' + w + 'FO' + s]); for (let j = 0; j < NFG[w]; j++) L.push(BONE['W' + w + 'F' + j + s]); } grp('sail' + w, L, { rel: true, wing: w, sail: true }); }
    { const L = [BONE.ST, BONE.HD, BONE.TT]; for (let i = TRL0; i < NTL; i++) L.push(BONE['TL' + i]); grp('glow', L, { trans: true, glow: true }); }
    for (let t = 0; t < NTEN; t++) for (let k = 0; k < NKF; k++) bone('TK' + t + '_' + k);
    /* the tendrils' tubes: at full detail two a draw (24 knots each), in fights four a draw (12 knots each: every other knot frame is solved in place) */
    for (let d = 0; d < 4; d++) { const L = []; for (let t = d * 2; t < d * 2 + 2; t++) for (let k = 0; k < NKF; k++) L.push(BONE['TK' + t + '_' + k]); grp('aeth' + d, L, { trans: true, lod: 0, ten: d * 2 }); }
    for (let d = 0; d < 2; d++) { const L = []; for (let t = d * 4; t < d * 4 + 4; t++) for (let k = 0; k < NKL; k++) L.push(BONE['TK' + t + '_' + k]); grp('aethL' + d, L, { trans: true, lod: 1, ten: d * 4 }); }
    /* (BH-anim) the tail's trail past the tip is a chain of its own that follows late: its bones are made LAST (every earlier index stands) and joined to the lights' group (its earlier palette slots stand too) */
    { const g = GROUPS.find(q => q.glow), L = Array.from(g.bones); for (let j = 0; j < NTR; j++) L.push(bone('TR' + j)); g.bones = Int16Array.from(L); }
  }
  const SCR = NB, SCR2 = NB + 1, PLF = NB + 2, ROOT = NB + 12, HDG = NB + 13;   // scratch frames; PLF.. a wing's plane (six of them); the root; the heading
  const B = BONE;

  /* ================= the wing's forward kinematics (pure: the solver and the generator's bind pose both use it) =================
     wingFK(w, si, sp, flap, swA, twist, lag, camber, flex, fan): spread 0..1, the stroke's angle about the plane's normal, extra sweep back, the
     plane's feathering twist, the fingers' in-plane lag (the tips trail the stroke), their out-of-plane camber, extra elbow flex, extra fan.
     Solved as a left wing in its parent's frame; the right wing is that solution mirrored in the parent's own sagittal plane. */
  /* (numeric bone tables: the solver never builds a name) a wing side's bones run SB, HU, FO, WB, its fingers, then three pistons (sleeve, rod) */
  const WB0 = [[B.W0SBL, B.W0SBR], [B.W1SBL, B.W1SBR], [B.W2SBL, B.W2SBR]], ARMB = [B.UAL, B.UAR], LEGB = [B.THL, B.THR], TK0 = B.TK0_0;
  const PIST = [];   // per wing: three pistons (a / b: the bone's offset in the wing's run, -1 the wing's plane; a point there); lengths are set from the scanned range (seated at both ends)
  for (let w = 0; w < 3; w++) { const W = WING[w]; PIST.push([
    { a: -1, ap: [0.85, -0.7, -1.8 - 0.25 * W.sb], b: 1, bp: [0.9, 0.5, W.La * 0.62], L: 1 },
    { a: 1, ap: [1.0, -0.78, W.La * 0.36], b: 2, bp: [1.0, -0.72, W.Lf * 0.5], L: 1 },
    { a: 2, ap: [0.95, 0.8, W.Lf * 0.3], b: 4, bp: [0.9, 1.0, W.wb + 3.4], L: 1 }]); }
  for (const w of PIST) for (const Pp of w) { Pp.ap = F64(Pp.ap); Pp.bp = F64(Pp.bp); }
  const WFA = new Float64Array(6), WFC = new Float64Array(6);   // (BH-anim: a wing's fingers this solve, each one's own extra angle in the plane / out of it: the stroke's wave across the fan; zero for the bind pose)
  const WBE = new Float64Array(1);   // (BH-motion: the forearm's bend out of the wing's plane this solve, + toward the front: the elbow leads the stroke, the wrist trails it; 0 for the bind pose)
  const WOUT = new Float64Array(8), WFS = new Float64Array([1, 1, 1]), WFORM = F64([0.72, 1, 0.84, 0.86, 1, 0.92, 1, 1, 1]);   // (WFS: this solve's finger scale a pair; WFORM: by form)   // (the last wing's elbow and wrist in its plane, its fingers' mean angle, its pistons' spans)
  function wingFK(w, si, sp, flap, swA, twist, lag, camber, flex, fan) {
    const W = WING[w], par = B[W.par], b0 = WB0[w][si], pl = PLF + w * 2 + si, e = sp < 0 ? 0 : sp > 1.15 ? 1.15 : sp, nf = W.f.length;
    fAt(pl, par, W.m[0], W.m[1], W.m[2]); fRz(pl, lerp(W.sw[0], W.sw[1], e) + swA); fRy(pl, twist); fRx(pl, flap);
    const th = lerp(W.hu[0], W.hu[1], e), tf = lerp(W.fo[0], W.fo[1], e) - flex, be = WBE[0], cbe = W.Lf * cos(be), ey = W.La * cos(th), ez = W.La * sin(th), wx = W.Lf * sin(be), wy = ey + cbe * cos(tf), wz = ez + cbe * sin(tf);
    const HU = b0 + 1, FO = b0 + 2, WBf = b0 + 3;
    fAt(b0, pl, 0, 0, 0); fAt(HU, pl, 0, 0, 0); fRx(HU, th - PI / 2); fAt(FO, pl, 0, ey, ez); fRx(FO, tf - PI / 2); fRy(FO, be);
    let am = 0;
    for (let j = 0; j < nf; j++) { const FF = W.ff, f = b0 + 4 + j, kj = nf > 1 ? j / (nf - 1) : 0, a = lerp(FF[j * 4 + 1], FF[j * 4], e) + lag * (0.35 + 0.65 * kj) + fan * (0.5 - kj) + WFA[j]; am += a / nf;
      fAt(f, pl, wx, wy, wz); fRx(f, a - PI / 2); fRy(f, be + camber * (0.4 + 0.6 * kj) + (1 - e) * 0.05 * (j - (nf - 1) / 2) + WFC[j]); FSC[f] = WFS[w]; }
    fAt(WBf, pl, wx, wy, wz); fRx(WBf, am);
    for (let p = 0; p < 3; p++) { const Pp = PIST[w][p], fa = Pp.a < 0 ? pl : b0 + Pp.a, fb = b0 + Pp.b, C = b0 + 4 + nf + p * 2, R = C + 1;
      fP(fa, Pp.ap[0], Pp.ap[1], Pp.ap[2]); const ax = SV[0], ay = SV[1], az = SV[2]; { const sb = Pp.b >= 4 ? WFS[w] : 1; fP(fb, Pp.bp[0] * sb, Pp.bp[1] * sb, Pp.bp[2] * sb); } const bx = SV[0], by = SV[1], bz = SV[2]; fD(pl, 1, 0, 0);
      const hx = SV[0], hy = SV[1], hz = SV[2]; WOUT[5 + p] = hypot(bx - ax, by - ay, bz - az); (LK[0] = ax, LK[1] = ay, LK[2] = az, LK[3] = bx, LK[4] = by, LK[5] = bz, LK[6] = hx, LK[7] = hy, LK[8] = hz, fLook(C)); (LK[0] = bx, LK[1] = by, LK[2] = bz, LK[3] = ax, LK[4] = ay, LK[5] = az, LK[6] = hx, LK[7] = hy, LK[8] = hz, fLook(R)); }
    WOUT[0] = ey; WOUT[1] = ez; WOUT[2] = wy; WOUT[3] = wz; WOUT[4] = am;
    if (si) { const n = 4 + nf + 6; for (let i = 0; i < n; i++) fMirW(b0 + i, b0 + i, par); fMirW(pl, pl, par); }
  }
  /* the pistons' lengths from the range they must cover: each half (sleeve, rod) L long, seated while L <= d <= 2 L - 0.25 */
  function setPistons() { fI(B.CH); fI(B.PV); for (let w = 0; w < 3; w++) { const lo = [1e9, 1e9, 1e9], hi = [0, 0, 0];
    for (let a = 0; a <= 23; a++) for (let f = -1; f <= 4; f++) for (let g = -2; g <= 2; g++) for (let h = -1; h <= 1; h++) { wingFK(w, 0, a / 20, 0, 0, 0, 0.3 * g, 0, 0.2 * f, 0.3 * h);   /* (BH-anim: the range the stroke, the cuts and the set poses drive each joint through: spread 0..1.15, the elbow -0.2..0.8, the hand +-0.6, the fan +-0.3) */ for (let p = 0; p < 3; p++) { lo[p] = min(lo[p], WOUT[5 + p]); hi[p] = max(hi[p], WOUT[5 + p]); } }
    for (let p = 0; p < 3; p++) { const Pp = PIST[w][p]; Pp.L = max(lo[p] * 0.97, (hi[p] + 0.3) / 2); Pp.lo = lo[p]; Pp.hi = hi[p]; Pp.ok = Pp.L <= lo[p] && 2 * Pp.L - 0.25 >= hi[p]; } } }
  setPistons();

  /* ================= mesh building (once, in idle-time slices; never in the frame loop) ================= */
  const RH = typeof RAZIEL_GL !== 'undefined' ? RAZIEL_GL.H : null;
  /* a lofted solid with hard edges: ring(u) a closed polygon of points; faces [[a, b, material, edge at a, edge at b, aux]] one flat strip each */
  function loft(Bd, nu, ring, faces, flip) {
    const cache = new Map(), R = u => { let r = cache.get(u); if (!r) cache.set(u, r = ring(u)); return r; };
    for (const f of faces) { const a = f[0], b = f[1], m = f[2], e0 = f[3] || 0, e1 = f[4] == null ? e0 : f[4], ax = f[5];
      Bd.surf((u, v) => { const r = R(u); return lerp3(r[a], r[b % r.length], v); }, nu, 1, typeof m === 'function' ? m : () => m, { e: (u, v) => lerp(e0, e1, v), a: ax == null ? undefined : typeof ax === 'function' ? ax : () => ax, flip: !!flip }); }
  }
  /* a blade along a finger's arc (its frame: z along the chord, -y the leading side, x the wing's normal): L long, bend b, over u0..u1; hw(u) its half
     width in the plane, th(u) its half thickness; bev the cutting edge's bevel (a share of the half width) in material mE, the faces mF (an inlaid line
     mI between i0 and i1 across), the trailing spine mS; aux carries u (the pulse runs along it) */
  function blade(Bd, L, b, o) {
    const u0 = o.u0 || 0, u1 = o.u1 == null ? 1 : o.u1, nu = o.nu || 14, bev = o.bev == null ? 0.42 : o.bev, dy = o.dy || (() => 0), sk = o.skew || (() => 0);
    const sec = o.sec || null, Cc = u => [0, fingerY(b, L, u) + dy(u), u * L], S = sec ? sec.S : o.dia ? [-1, -0.7, 0, 0.7, 1] : [-1, -1 + bev], EA = o.dia ? [1, 0.3, 0.88, 0.3, 1] : null; if (!o.dia && !sec) { if (o.mI != null) S.push(o.i0, o.i1); S.push(0.62, 1); } if (o.tone !== false) tn(Bd, o.tone);
    const H = s => (o.dia ? max(0, 1 - abs(s)) : s <= -1 + bev ? (s + 1) / bev : s >= 0.62 ? lerp(0.78, 0.3, (s - 0.62) / 0.38) : lerp(1, 0.78, (s + 1 - bev) / (1.62 - bev)));
    const Hh = sec ? sec.H : S.map(H), bk = sec && sec.B != null ? sec.B : 1;
    const ring = u => { const uu = lerp(u0, u1, u), c = Cc(uu), c2 = Cc(min(1, uu + 0.01)), c1 = Cc(max(0, uu - 0.01)), t = norm(sub(c2, c1)), a = [0, t[2], -t[1]], w = max(0.002, o.hw(uu)), tk = max(0.0015, o.th(uu)), cc = add(c, mul(a, sk(uu) * w)), P = [];
      for (let i = 0; i < S.length; i++) P.push(add(add(cc, mul(a, S[i] * w)), [Hh[i] * tk, 0, 0])); for (let i = S.length - 1; i >= 1; i--) P.push(add(add(cc, mul(a, S[i] * w)), [-Hh[i] * tk * bk, 0, 0])); return P; };
    const n = S.length, F = [], au = u => lerp(u0, u1, u), mC = c => (c === 'E' ? o.mE : c === 'S' ? (o.mS == null ? o.mF : o.mS) : c === 'I' ? (o.mI == null ? o.mF : o.mI) : c === 'R' ? MT.tiRecess : o.mF), mOf = i => (sec ? mC(sec.M[i]) : i === 0 ? o.mE : o.mI != null && i === 2 ? o.mI : i === n - 2 ? (o.mS == null ? o.mF : o.mS) : o.mF);
    for (let i = 0; i < n - 1; i++) F.push([i, i + 1, mOf(i), sec ? sec.E[i][0] : EA ? EA[i] : i === 0 ? 1 : 0.25, sec ? sec.E[i][1] : EA ? EA[i + 1] : i === 0 ? 0.85 : i === n - 2 ? 0.9 : 0.25, au]);
    F.push([n - 1, n, o.mS == null ? o.mF : o.mS, 0.9, 0.9, au]);
    for (let i = 0; i < n - 1; i++) { const k = n + i, j = n - 2 - i; F.push([k, (k + 1) % (2 * n - 1), mOf(j), sec ? sec.E[j][1] : EA ? EA[j + 1] : j === 0 ? 0.85 : 0.25, sec ? sec.E[j][0] : EA ? EA[j] : j === 0 ? 1 : 0.25, au]); }
    loft(Bd, nu, ring, F, true);
    if (o.cap0) { const r = ring(0); Bd.facet(r.slice().reverse(), o.mS == null ? o.mF : o.mS); }
  }
  /* a pointed scale plate along +z (its root at the origin), w wide, cupped over +x: the spiny overlapping plates along the limbs */
  function scaleP(Bd, Lp, w, m, o) { o = o || {}; RH.plate(Bd, { c: [[0, 0, -0.1 * Lp], [0.12 * Lp, 0, 0.3 * Lp], [0.2 * Lp, 0, 0.66 * Lp], [(o.lift == null ? 0.34 : o.lift) * Lp, 0, Lp]], nrm: [1, 0, 0], w: u => w * pow(sin(PI * (0.1 + 0.9 * pow(u, 0.7))), 0.6) * (1 - 0.35 * u) + 0.004,
    cup: o.cup == null ? -0.3 : o.cup, th: o.th || 0.09 * w + 0.05, nu: o.nu || 6, nv: 2, mat: m, under: MT.tiRecess, rimMat: o.rim == null ? MT.SIL : o.rim, trim0: 0.7, endTrim: 2 }); }
  /* a nested bearing round the frame's x axis: a titanium housing, a gold ring, a dark recess with the thin lit ring, the brushed face (face: true gives
     only the turning face and its boss; false only the housing) */
  function bearing(Bd, r, o) { o = o || {}; const dp = o.deep || 0; if (dp) Bd.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [dp, 0, 0]); bearing0(Bd, r, o, dp); if (dp) Bd.pop(); }
  function bearing0(Bd, r, o, dp) { const d = o.d || 0.42 * r, RC = MT.tiRecess, CR = MT.chrome, RG = MT.ring, G2 = MT.GOLD, GR = MT.goldRadial, sg = o.seg || 28, ed = P => j => P[j][3] || 0;
    if (o.face !== true) { tn(Bd, 1); const pf = [[-d - dp, r * 0.74, RC, 0], [-d - dp, r * 0.98, TI, 0.3], [-d - dp * 0.9, r * 1.04, TI, 0.9], [-d - dp * 0.9, r * 1.04, MT.GOLD, 0.9], [-d - dp * 0.72, r * 1.06, MT.GOLD, 0.9], [-d - dp * 0.72, r * 1.0, TI, 0.3], [-d, r * 1.0, TI, 0.3], [-d * 0.55, r * 1.1, TI, 0.5], [d * 0.5, r * 1.1, TI, 0.5], [d * 0.8, r * 1.03, TI, 0.95],   /* the titanium housing */
        [d * 0.8, r * 1.03, G2, 0.2], [d * 1.12, r * 1.0, G2, 0.95], [d * 1.24, r * 0.95, G2, 0.95], [d * 1.24, r * 0.9, G2, 0.3],   /* the outer brass ring, stepped */
        [d * 1.24, r * 0.9, RG, 0], [d * 1.14, r * 0.888, RG, 0], [d * 1.14, r * 0.868, RC, 0],   /* a machined groove, lit */
        [d * 1.14, r * 0.868, GR, 0.9], [d * 1.32, r * 0.852, GR, 0.9], [d * 1.32, r * 0.74, GR, 0.9], [d * 1.1, r * 0.72, GR, 0.2],   /* the brushed brass land */
        [d * 1.1, r * 0.72, RC, 0], [d * 0.5, r * 0.7, RC, 0], [d * 0.5, r * 0.69, RC, 0],   /* the dark recess */
        [d * 0.5, r * 0.69, RG, 0], [d * 1.02, r * 0.675, RG, 0], [d * 1.02, r * 0.6, RG, 0], [d * 0.5, r * 0.585, RG, 0],   /* the lit ring */
        [d * 0.5, r * 0.585, RC, 0], [d * 0.5, r * 0.56, RC, 0]]; Bd.lathe(pf, TI, { seg: sg, edge: ed(pf) }); }
    if (o.face !== false) { tn(Bd, 5); const pf = [[d * 0.6, r * 0.56, GR, 0.2], [d * 1.18, r * 0.56, GR, 0.9], [d * 1.3, r * 0.52, GR, 0.9], [d * 1.3, r * 0.41, GR, 0.2],   /* the turning face: a brushed step */
        [d * 1.3, r * 0.41, RC, 0], [d * 1.2, r * 0.4, RC, 0], [d * 1.2, r * 0.375, RC, 0],
        [d * 1.2, r * 0.375, GR, 0.9], [d * 1.52, r * 0.355, GR, 0.9], [d * 1.58, r * 0.31, GR, 0.3], [d * 1.58, r * 0.21, GR, 0.2],   /* the raised hub */
        [d * 1.58, r * 0.21, RC, 0], [d * 1.47, r * 0.2, RC, 0], [d * 1.47, r * 0.18, RC, 0],
        [d * 1.47, r * 0.18, G2, 0.9], [d * 1.8, r * 0.168, G2, 0.9], [d * 1.9, r * 0.1, G2, 0.3], [d * 1.9, 0.001, G2, 0.1]];   /* the boss */
      Bd.lathe(pf, GOLD, { seg: sg, edge: ed(pf) });
      const nb = o.bolts == null ? 8 : o.bolts; for (let i = 0; i < nb; i++) { const a = i / nb * TAU; Bd.ell([d * 1.3, cos(a) * r * 0.465, sin(a) * r * 0.465], [0.045 * r + 0.02, 0.04 * r, 0.04 * r], MT.chrome, { seg: 6, rings: 3 }); } }
    if (o.back) Bd.lathe([[-d, r * 0.72, TI, 0.3], [-d * 1.12, r * 0.7, G2, 0.95], [-d * 1.12, r * 0.6, G2, 0.95], [-d * 0.92, r * 0.58, RC, 0], [-d * 0.92, r * 0.34, RC, 0], [-d * 1.2, r * 0.3, TI, 0.95], [-d * 1.3, r * 0.16, TI, 0.3], [-d * 1.3, r * 0.14, CR, 0], [-d * 1.42, r * 0.1, CR, 0], [-d * 1.42, 0.001, CR, 0]], TI, { seg: sg, edge: j => [0.3, 0.95, 0.95, 0, 0, 0.95, 0.3, 0, 0, 0][j] || 0 });
  }
  /* a piston's half up +z, L long: a sleeve (titanium, a gold collar) or the polished rod, with its clevis at the origin */
  const latZ = (Bd, prof, m, o) => { Bd.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]); Bd.lathe(prof, m, o); Bd.pop(); };
  function pistonHalf(Bd, L, r, rod, Q, twin) { Bd.push([0, 0, 1], [0, 1, 0], [-1, 0, 0], [0, 0, 0]); Bd.tor([0, 0, 0], r * 1.2, r * 0.52, rod ? MT.GOLD : TI, { seg: Q(12), rseg: Q(6) }); Bd.pop(); Bd.tube([-r * 0.85, 0, 0], [r * 0.85, 0, 0], r * 0.62, r * 0.62, MT.chrome, { seg: Q(8), cap0: 'flat', cap1: 'flat' });
    if (twin) { const r2 = r * 0.6; for (const sx of [1, -1]) { Bd.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, sx * r * 0.74, 0]); pistonBody(Bd, L, r2, rod, Q); Bd.pop(); }   /* (a twin piston: two barrels and two rods side by side, yoked by gold bridges) */
      if (!rod) for (const z of [L * 0.33, L * 0.78]) Bd.box([0, 0, z], [r * 0.5, r * 1.5, L * 0.035], r * 0.08, MT.GOLD); else Bd.box([0, 0, r * 2.1], [r * 0.5, r * 1.5, r * 0.3], r * 0.1, MT.GOLD); return; }
    pistonBody(Bd, L, r, rod, Q); }
  function pistonBody(Bd, L, r, rod, Q) {
    const ed = P => j => P[j][3] || 0;
    if (rod) { const pf = [[r * 1.3, r * 0.75, MT.GOLD, 0.3], [r * 2.0, r * 0.82, MT.GOLD, 0.9], [r * 2.3, r * 0.82, MT.GOLD, 0.9], [r * 2.3, r * 0.66, MT.GOLD, 0.3], [r * 2.9, r * 0.66, MT.GOLD, 0.9], [r * 2.9, r * 0.56, MT.chrome, 0], [L, r * 0.56, MT.chrome, 0]]; latZ(Bd, pf, MT.chrome, { seg: Q(12), edge: ed(pf) }); }
    else { const pf = [[r * 1.3, r * 0.85, TI, 0.3], [r * 2.0, r * 1.1, TI, 0.9], [L * 0.3, r * 1.1, TI, 0.2], [L * 0.3, r * 1.24, MT.GOLD, 0.9], [L * 0.36, r * 1.24, MT.GOLD, 0.9], [L * 0.36, r * 1.1, TI, 0.2], [L * 0.56, r * 1.1, TI, 0.2], [L * 0.56, r * 1.2, TI, 0.95], [L * 0.6, r * 1.2, TI, 0.95], [L * 0.6, r * 1.1, TI, 0.2], [L * 0.74, r * 1.1, TI, 0.2],
        [L * 0.74, r * 1.28, MT.GOLD, 0.9], [L * 0.82, r * 1.32, MT.GOLD, 0.9], [L * 0.82, r * 1.06, MT.SEAM, 0], [L * 0.87, r * 1.06, MT.SEAM, 0], [L * 0.87, r * 1.32, MT.GOLD, 0.9], [L * 0.96, r * 1.26, MT.GOLD, 0.9], [L, r * 0.96, MT.GOLD, 0.3], [L, r * 0.62, MT.tiRecess, 0]]; latZ(Bd, pf, TI, { seg: Q(12), edge: ed(pf) }); } }

  /* ---- (showpiece round 2) the sculpting tools ---- */
  /* a builder that also keeps each plate's tone (seal() packs it with the baked occlusion into the fourth bone weight: occlusion 0..1 + 2 x tone) */
  let TONE = 0;
  const mk = q => { const Bd = GLM.builder(q); Bd.tl = []; Bd.q = q; return Bd; }, tn = (Bd, k) => { if (Bd.tl) Bd.tl.push(Bd.nv, k == null ? (TONE = (TONE + 3) & 7) : k & 7); };
  /* BAKED OCCLUSION. A part's triangles are dropped into a coarse grid of its own box, the grid is blurred, and each vertex reads how much of the part
     stands just over it along its normal: layered plates part from each other, recesses go dark, proud rims stay open. Once a part mesh, inside the
     generator's slices; nothing at draw time. 0 open .. 0.98 buried */
  let AOA = null, AOB = null;
  function aoBake(m, lo) { const P = m.pos, N = m.nrm, I = m.idx, nv = m.nv, out = new Float32Array(nv); if (!nv || !I.length) return out;
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < nv * 3; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    let h = max(max(x1 - x0, y1 - y0, z1 - z0) / (lo ? 44 : 84), 0.045), nx, ny, nz; const cap = lo ? 40000 : 150000;
    for (;;) { nx = ceil((x1 - x0) / h) + 7; ny = ceil((y1 - y0) / h) + 7; nz = ceil((z1 - z0) / h) + 7; if (nx * ny * nz <= cap) break; h *= 1.12; }
    const n = nx * ny * nz, sy = nx, sz = nx * ny, inv = 1 / h, ox = x0 - 3 * h, oy = y0 - 3 * h, oz = z0 - 3 * h; if (!AOA || AOA.length < n) { AOA = new Float32Array(n + 64); AOB = new Float32Array(n + 64); } let A = AOA, T = AOB; A.fill(0, 0, n); T.fill(0, 0, n);
    for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], bx = P[b] - ax, by = P[b + 1] - ay, bz = P[b + 2] - az, cx = P[c] - ax, cy = P[c + 1] - ay, cz = P[c + 2] - az;
      const L = max(abs(bx) + abs(by) + abs(bz), abs(cx) + abs(cy) + abs(cz)), k = min(20, max(1, ceil(L * inv * 0.9))), ik = 1 / k;
      for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) { const u = i * ik, v = j * ik; A[((ax + bx * u + cx * v - ox) * inv | 0) + ((ay + by * u + cy * v - oy) * inv | 0) * sy + ((az + bz * u + cz * v - oz) * inv | 0) * sz] = 1; } }
    for (let p = 0; p < 2; p++) for (const s of [1, sy, sz]) { for (let i = s; i < n - s; i++) T[i] = (A[i - s] + A[i] + A[i + s]) * 0.3333333; const w = A; A = T; T = w; }
    const tri = (x, y, z) => { const fx = (x - ox) * inv - 0.5, fy = (y - oy) * inv - 0.5, fz = (z - oz) * inv - 0.5, ix = floor(fx), iy = floor(fy), iz = floor(fz); if (ix < 0 || iy < 0 || iz < 0 || ix >= nx - 1 || iy >= ny - 1 || iz >= nz - 1) return 0;
      const u = fx - ix, v = fy - iy, w = fz - iz, i = ix + iy * sy + iz * sz, a = A[i] + (A[i + 1] - A[i]) * u, b = A[i + sy] + (A[i + sy + 1] - A[i + sy]) * u, c = A[i + sz] + (A[i + sz + 1] - A[i + sz]) * u, d = A[i + sz + sy] + (A[i + sz + sy + 1] - A[i + sz + sy]) * u;
      return a + (b - a) * v + (c + (d - c) * v - a - (b - a) * v) * w; };
    for (let v = 0, i = 0; v < nv; v++, i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], a = N[i], b = N[i + 1], c = N[i + 2], s = 0.5 * tri(x + a * h * 1.7, y + b * h * 1.7, z + c * h * 1.7) + 0.5 * tri(x + a * h * 3.4, y + b * h * 3.4, z + c * h * 3.4);
      out[v] = cl((s - 0.085) * 2.6) * 0.98; }
    return out; }
  function seal(Bd) { const m = Bd.done(), oc = aoBake(m, Bd.q < 0.75), T = Bd.tl; if (T) for (let i = 0; i < T.length; i += 2) { const e = i + 2 < T.length ? T[i + 2] : m.nv, k = 2 * T[i + 1]; for (let v = T[i]; v < e; v++) oc[v] += k; } m.oc = oc; return m; }
  /* knots for a plate: n even cells inside, a bevel cell b wide at each end (and, with g, a narrow cell next to it that carries the engraved line) */
  const kn = (n, b, g) => { const K = [0, b]; if (g) K.push(b + g); const a = b + (g || 0), w = 1 - 2 * a; for (let i = 1; i < n; i++) K.push(a + w * i / n); if (g) K.push(1 - a); K.push(1 - b, 1); return K; };
  /* a parametric surface on explicit knots (Bd.surf through a piecewise warp) */
  function surfK(Bd, F, U, V, m, o) { o = o || {}; const nu = U.length - 1, nv = V.length - 1, ku = u => U[round(u * nu)], kv = v => V[round(v * nv)];
    Bd.surf((u, v) => F(ku(u), kv(v)), nu, nv, typeof m === 'function' ? (u, v) => m(ku(u), kv(v)) : () => m, { e: o.e ? (u, v) => o.e(ku(u), kv(v)) : undefined, a: o.a ? (u, v) => o.a(ku(u), kv(v)) : undefined, flip: !!o.flip }); }
  /* AN ARMOUR PLATE WITH A CUT BEVEL. F(u, v, d): the surface it lies on, d its lift along the normal there; knots U x V (their first and last cells are
     the bevel). Its face (o.h(u, v) a dome or ridge; o.cr a hard crease along v = cr; o.inl an engraved line just inside the bevel: edge -1 .. 0 across
     that ring of cells), a chamfer bv deep cut all round (flat strips of their own: one hard bright line, edge 1, material o.rim), walls down to the
     underside (o.wall), the underside only when o.under is given. Every plate takes its own tone */
  function plateS(Bd, F, U, V, th, m, o) { o = o || {}; const nu = U.length - 1, nv = V.length - 1, bv = o.bv == null ? min(th * 0.5, 0.09) : o.bv, mr = o.rim == null ? m : o.rim, mw = o.wall == null ? m : o.wall, hh = o.h || null, ao = o.ao == null ? 1 : o.ao, A = () => ao;
    const u1 = U[1], u2 = U[nu - 1], v1 = V[1], v2 = V[nv - 1], cu = u => (u < u1 ? u1 : u > u2 ? u2 : u), cv = v => (v < v1 ? v1 : v > v2 ? v2 : v);
    const top = (u, v) => F(u, v, hh ? hh(u, v) : 0), rimP = (u, v) => F(u, v, (hh ? hh(cu(u), cv(v)) : 0) - bv), wal = (u, v, s) => F(u, v, lerp(-th, (hh ? hh(cu(u), cv(v)) : 0) - bv, s));
    const c0 = F(0.5, 0.5, 0), fl = dot(cross(sub(F(0.53, 0.5, 0), F(0.47, 0.5, 0)), sub(F(0.5, 0.53, 0), F(0.5, 0.47, 0))), sub(F(0.5, 0.5, 0.05), c0)) < 0;
    if (o.tone !== false) tn(Bd, o.tone);
    const Ui = U.slice(1, nu), Vi = V.slice(1, nv), eF = o.inl ? (u, v) => (u <= u1 + 1e-6 || u >= u2 - 1e-6 || v <= v1 + 1e-6 || v >= v2 - 1e-6 ? -1 : 0) : o.e || null, fo = { e: eF, a: A, flip: fl };
    if (o.cr != null) { const Va = Vi.filter(v => v < o.cr - 1e-6).concat([o.cr]), Vb = [o.cr].concat(Vi.filter(v => v > o.cr + 1e-6)); surfK(Bd, top, Ui, Va, m, fo); surfK(Bd, top, Ui, Vb, m, fo); } else surfK(Bd, top, Ui, Vi, m, fo);
    const E1 = { e: () => 1, a: A, flip: fl }, T01 = [0, 1];
    surfK(Bd, (u, t) => (t ? top(cu(u), v1) : rimP(u, V[0])), U, T01, mr, E1); surfK(Bd, (u, t) => (t ? rimP(u, V[nv]) : top(cu(u), v2)), U, T01, mr, E1);
    surfK(Bd, (t, v) => (t ? top(u1, cv(v)) : rimP(U[0], v)), T01, V, mr, E1); surfK(Bd, (t, v) => (t ? rimP(U[nu], v) : top(u2, cv(v))), T01, V, mr, E1);
    if (o.walls !== false && !(Bd.q < 0.75 && th < 0.125)) { const W1 = { e: () => 0.3, a: () => ao * 0.8, flip: fl };
      surfK(Bd, (u, s) => wal(u, V[0], s), U, T01, mw, W1); surfK(Bd, (u, s) => wal(u, V[nv], 1 - s), U, T01, mw, W1); surfK(Bd, (v, s) => wal(U[nu], v, s), V, T01, mw, W1); surfK(Bd, (v, s) => wal(U[0], v, 1 - s), V, T01, mw, W1); }
    if (o.under != null) surfK(Bd, (u, v) => F(u, v, -th), U, V, o.under, { a: () => ao * 0.5, flip: !fl }); }
  /* a lofted solid with flat sides whose outward side is found by itself: ring(u) a closed polygon round the centre line; M(i) / E(i) a side's material / edge */
  function loftA(Bd, nu, ring, M, E, ax) { const r0 = ring(0.3), r1 = ring(0.6), n = r0.length; let cx = 0, cy = 0, cz = 0; for (const p of r0) { cx += p[0] / n; cy += p[1] / n; cz += p[2] / n; }
    const fl = dot(cross(sub(r1[0], r0[0]), sub(r0[1], r0[0])), sub(lerp3(r0[0], r0[1], 0.5), [cx, cy, cz])) < 0, F = []; for (let i = 0; i < n; i++) { const e = E ? E(i) : 0; F.push([i, i + 1, typeof M === 'function' ? M(i) : M, e, e, ax]); } loft(Bd, nu, ring, F, fl); }
  /* cross-sections for blade(): S across (-1 the leading rim .. 1 the trailing), H the height there, M the faces' materials (E the cutting edge's, F the
     face's, S the spine's), E their edge values [at a, at b], B the underside's share of the height */
  const FEA = { S: [-1, -0.78, -0.12, 0.88, 1], H: [0.05, 0.58, 1, 0.5, 0.05], M: ['E', 'F', 'F', 'S'], E: [[1, 1], [0.1, 0], [0, 0.1], [1, 1]], B: 0.5 };
  const SCY = { S: [-1, -0.66, -0.5, -0.36, -0.14, 0.3, 0.58, 1], H: [0, 0.94, 1, 1, 0.66, 0.66, 0.96, 0.42], M: ['E', 'F', 'I', 'F', 'R', 'F', 'S'], E: [[1, 0.9], [0.3, 0.1], [0.2, 0.2], [0.1, 0.95], [0, 0], [0.95, 0.1], [0.5, 1]], B: 1 };
  const FEA2 = { S: [-1, -0.8, 0, 0.8, 1], H: [0.05, 0.5, 1, 0.5, 0.05], M: ['E', 'F', 'F', 'E'], E: [[1, 1], [0.1, 0], [0, 0.1], [1, 1]], B: 0.6 };
  /* a curved fang seated at p: flat steel facets round a centre line that leaves along d and turns back along bk (a unit vector) toward its point */
  function fang(Bd, p, d, l, r, bk, bv, lo) { const e1 = norm(cross(d, [0.3, 1, 0.2])), e2 = norm(cross(d, e1)), n = lo ? 4 : 5;
    const ring = u => { const t = u * 0.97, c = [p[0] + d[0] * l * t + bk[0] * bv * l * t * t, p[1] + d[1] * l * t + bk[1] * bv * l * t * t, p[2] + d[2] * l * t + bk[2] * bv * l * t * t], rr = r * (1 - 0.3 * t) * pow(1 - t, 0.75) + 0.004, R = [];
      for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.4; R.push([c[0] + (e1[0] * cos(a) * 0.8 + e2[0] * sin(a)) * rr, c[1] + (e1[1] * cos(a) * 0.8 + e2[1] * sin(a)) * rr, c[2] + (e1[2] * cos(a) * 0.8 + e2[2] * sin(a)) * rr]); } return R; };
    loftA(Bd, lo ? 2 : 4, ring, FANG, () => 0.5); cnt('tooth'); }
  /* ---- a draw group's static mesh under construction: parts are appended in their bone's own frame (bone = the group's palette slot) ---- */
  function GM(g) { return { g, P: [], N: [], A: [], W: [], I: [], nv: 0 }; }
  const slotOf = (g, bn) => { const id = typeof bn === 'number' ? bn : B[bn], i = g.bones.indexOf(id); if (i < 0) throw new Error('BAHA: bone ' + bn + ' not in group ' + g.name); return i; };
  /* put(M, mesh, bone, o): o.mir the mirror image (y -> -y, for the right side), o.R / o.T / o.s a placement inside the bone's frame (rotation rows, offset,
     scale; o.sx a scale across z only), o.aux f(aux, x, y, z) rewrites the third attribute (the wings' own coordinate) */
  function put(M, m, bn, o) { o = o || {}; if (o.part) cnt(o.part); const sl = slotOf(M.g, bn), R = o.R, T = o.T, sc = o.s == null ? 1 : o.s, sx = o.sx == null ? 1 : o.sx, my = o.mir ? -1 : 1, base = M.nv, P = m.pos, N = m.nrm, A = m.att, OC = m.oc || null;
    for (let v = 0, i = 0; v < m.nv; v++, i += 3) { let x = P[i] * sc * sx, y = P[i + 1] * sc * sx, z = P[i + 2] * sc, a = N[i] / sx, b = N[i + 1] / sx, c = N[i + 2];
      if (R) { const x2 = R[0] * x + R[1] * y + R[2] * z, y2 = R[3] * x + R[4] * y + R[5] * z, z2 = R[6] * x + R[7] * y + R[8] * z, a2 = R[0] * a + R[1] * b + R[2] * c, b2 = R[3] * a + R[4] * b + R[5] * c, c2 = R[6] * a + R[7] * b + R[8] * c; x = x2; y = y2; z = z2; a = a2; b = b2; c = c2; }
      if (T) { x += T[0]; y += T[1]; z += T[2]; } const l = hypot(a, b, c) || 1;
      M.P.push(x, y * my, z); M.N.push(a / l, b * my / l, c / l); M.A.push(o.map ? o.map(A[i]) : A[i], A[i + 1], o.aux ? o.aux(A[i + 2], x, y, z) : A[i + 2]); const oc = OC ? -OC[v] : 0; if (o.chain) { const f = max(0, min(o.chain.length - 1.0001, z / TLSEG)), k = floor(f); M.W.push(o.chain[k], o.chain[k + 1], f - k, oc); } else if (o.blend) M.W.push(sl, o.blend[0], cl((z - o.blend[1]) / o.blend[2]), oc); else M.W.push(sl, sl, 0, oc); }
    const I = m.idx; if (o.mir) for (let i = 0; i < I.length; i += 3) M.I.push(base + I[i], base + I[i + 2], base + I[i + 1]); else for (let i = 0; i < I.length; i++) M.I.push(base + I[i]);
    M.nv += m.nv; }
  function doneM(M) { const nv = M.nv, h0 = M.HI ? M.I.length : 0; if (M.HI) for (let i = 0; i < M.HI.length; i++) M.I.push(M.HI[i]); return { h0, pos: new Float32Array(M.P), nrm: new Float32Array(M.N), att: new Float32Array(M.A), bw: new Float32Array(M.W), idx: nv > 65535 ? new Uint32Array(M.I) : new Uint16Array(M.I), nv, ntri: M.I.length / 3, gl: null }; }
  const rotX = a => { const c = cos(a), s = sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, rotY = a => { const c = cos(a), s = sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, rotZ = a => { const c = cos(a), s = sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
  const mm3 = (A, C) => { const R = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) R[r * 3 + c] = A[r * 3] * C[c] + A[r * 3 + 1] * C[3 + c] + A[r * 3 + 2] * C[6 + c]; return R; };

  /* the model's own part table: every part the generator makes counts itself here (the tests read it: six wings, eight tendrils ...) */
  const PARTS = {}, cnt = (n, k) => { PARTS[n] = (PARTS[n] || 0) + (k == null ? 1 : k); };

  /* ---- the wings' parts ---- */
  const WSH = 0.15;   // the wrist's place on a wing's own coordinate (0 the shoulder .. 1 the longest tip): the Starfall pulse runs along it
  const fingerS = (w, j, u) => WSH + (1 - WSH) * u * WING[w].f[j][2] / WING[w].f[0][2];
  /* where a finger's membrane ends (a share of its length) */
  const SAILTO = { lead: 0.95, fork: 0.97, sabre: 0.985, sabre2: 0.985, crown: 0.97, crown2: 0.97, spur: 0.98, knife: 0.95, rib: 0.985 };
  function fingerMesh(q, w, j) { const Bd = mk(q), F = WING[w].f[j], L = F[2], b = F[3], kind = F[4], Q = n => max(4, round(n * q));
    const tp = (u, a, p) => pow(max(0, 1 - pow(u, p || 3)), a || 1);
    if (kind === 'lead') {   // the long leading blade: black titanium, a polished gold cutting edge and a gold line, the forked gold tip
      blade(Bd, L, b, { u0: 0.015, u1: 0.84, nu: Q(26), hw: u => 2.3 * (0.74 + 0.26 * sin(PI * min(1, u * 1.5))) * (1 - 0.5 * sstep(0.25, 0.86, u)), th: u => 0.85 * (1 - 0.4 * u), sec: SCY, mE: MT.goldEdge, mF: TI, mI: MT.GOLD, mS: MT.goldEdge, cap0: true });
      blade(Bd, L, b, { u0: 0.8, u1: 1.0, nu: Q(10), hw: u => 1.45 * pow(max(0, (1 - u) / 0.2), 0.62), th: u => 0.5 * pow(max(0, (1 - u) / 0.2), 0.5) + 0.02, bev: 0.5, mE: MT.goldEdge, mF: MT.GOLD, dy: u => 0.25 + 20 * (u - 0.8) * (u - 0.8) * L * 0.02, skew: () => -0.5 });
      blade(Bd, L, b, { u0: 0.8, u1: 0.925, nu: Q(8), hw: u => 1.05 * pow(max(0, (0.925 - u) / 0.125), 0.7), th: u => 0.36 * pow(max(0, (0.925 - u) / 0.125), 0.5) + 0.02, bev: 0.5, mE: MT.goldEdge, mF: MT.GOLD, dy: u => 0.9 + (u - 0.8) * L * 0.36 + 80 * (u - 0.8) * (u - 0.8) * L * 0.02 });
      for (let i = 0; i < Q(12); i++) { const u = 0.03 + i * 0.04; Bd.push([1, 0, 0], [0, cos(0.5), sin(0.5)], [0, -sin(0.5), cos(0.5)], [0.24, fingerY(b, L, u) + 1.5, u * L]); scaleP(Bd, 6.0 - i * 0.26, 1.1, TI, { rim: i % 3 === 1 ? MT.GOLD : MT.SIL }); Bd.pop(); }
    } else if (kind === 'fork') {
      blade(Bd, L, b, { u0: 0.02, u1: 0.78, nu: Q(18), hw: u => 0.8 * (0.75 + 0.25 * sin(PI * min(1, u * 1.6))) * (1 - 0.38 * sstep(0.4, 0.8, u)), th: u => 0.46 * (1 - 0.3 * u), bev: 0.4, mE: MT.SIL, mF: TI, mI: MT.GOLD, i0: -0.2, i1: 0.06, mS: MT.tiRecess, cap0: true });
      blade(Bd, L, b, { u0: 0.73, u1: 1.0, nu: Q(9), hw: u => 0.95 * pow(max(0, (1 - u) / 0.27), 0.6), th: u => 0.36 * pow(max(0, (1 - u) / 0.27), 0.5) + 0.02, bev: 0.5, mE: MT.goldEdge, mF: MT.GOLD, dy: u => 0.15 - (u - 0.73) * L * 0.12, skew: () => -0.4 });
      blade(Bd, L, b, { u0: 0.73, u1: 0.93, nu: Q(8), hw: u => 0.85 * pow(max(0, (0.93 - u) / 0.2), 0.7), th: u => 0.32 * pow(max(0, (0.93 - u) / 0.2), 0.5) + 0.02, bev: 0.5, mE: MT.goldEdge, mF: MT.GOLD, dy: u => 0.5 + (u - 0.73) * L * 0.42 });
    } else if (kind === 'sabre' || kind === 'sabre2') {
      blade(Bd, L, b, { u0: 0.02, u1: 1, nu: Q(22), hw: u => 0.72 * (0.7 + 0.3 * sin(PI * min(1, u * 1.4))) * tp(u, 0.75, 2.4), th: u => 0.44 * tp(u, 0.5, 2), bev: 0.5, mE: MT.goldEdge, mF: TI, mI: MT.GOLD, i0: -0.38, i1: -0.2, mS: MT.tiRecess, cap0: true });
      for (const sgn of [1, -1]) { Bd.push([1, 0, 0], [0, cos(sgn * 0.3), sin(sgn * 0.3)], [0, -sin(sgn * 0.3), cos(sgn * 0.3)], [0.05, fingerY(b, L, 0.8) + sgn * 0.2, 0.8 * L]); blade(Bd, L * 0.17, 0.2 * sgn, { u0: 0, u1: 1, nu: Q(5), hw: uu => 0.5 * pow(1 - uu, 0.6) + 0.01, th: uu => 0.24 * pow(1 - uu, 0.5) + 0.01, sec: FEA2, mE: MT.goldEdge, mF: MT.GOLD }); Bd.pop(); }   /* (a sabre's forked gold tip) */
    } else if (kind === 'crown' || kind === 'crown2') {   // the upper crowns' crescents: obsidian, silver bevels, a thinner blade inset along the inside of the curve
      const k = kind === 'crown' ? 1 : 0.86;
      blade(Bd, L, b, { u0: 0.02, u1: 1, nu: Q(26), hw: u => 1.05 * k * (0.5 + 0.5 * sin(PI * min(1, u * 1.25 + 0.08))) * tp(u, 0.8, 2.2), th: u => 0.5 * tp(u, 0.55, 2), bev: 0.36, mE: MT.SIL, mF: OBS, mS: MT.tiRecess, cap0: true });
      blade(Bd, L, b, { u0: 0.1, u1: 0.8, nu: Q(18), hw: u => 0.8 * k * sin(PI * min(1, (u - 0.1) / 0.7 * 0.82 + 0.1)) * tp((u - 0.1) / 0.7, 0.7, 2.5), th: u => 0.26 * tp((u - 0.1) / 0.7, 0.5, 2), bev: 0.5, mE: MT.SIL, mF: MT.obsInset, dy: u => 1.6 * k + 1.5 * k * sin(PI * (u - 0.1) / 0.7), skew: () => 0.3 });
    } else if (kind === 'knife') {   // the lower pair's leading blade: a large knife tip swept down and out
      blade(Bd, L, b, { u0: 0.015, u1: 1, nu: Q(26), hw: u => (1.0 + 0.8 * sstep(0.3, 0.74, u)) * tp(u, 0.82, 4.5), th: u => 0.7 * tp(u, 0.5, 2.5), sec: SCY, mE: MT.goldEdge, mF: TI, mI: MT.GOLD, mS: TI, cap0: true, skew: u => 0.35 * sstep(0.3, 0.74, u) });
      for (let i = 0; i < Q(7); i++) { const u = 0.03 + i * 0.05; Bd.push([1, 0, 0], [0, cos(0.45), sin(0.45)], [0, -sin(0.45), cos(0.45)], [0.2, fingerY(b, L, u) + 1.0, u * L]); scaleP(Bd, 4.2 - i * 0.3, 0.75, TI, { rim: i % 2 ? MT.GOLD : MT.SIL }); Bd.pop(); }
    } else {   // spurs and ribs: slim dark spars with gold tips
      const g0 = kind === 'spur' ? 0.62 : 0.86, wk = kind === 'spur' ? 1.1 : 0.6;
      blade(Bd, L, b, { u0: 0.02, u1: g0 + 0.03, nu: Q(12), hw: u => wk * (0.8 + 0.2 * sin(PI * u)) * tp(u, 0.6, 2.2), th: u => 0.3 * tp(u, 0.4, 2), bev: 0.45, mE: MT.goldEdge, mF: TI, mS: MT.tiRecess, cap0: true });
      blade(Bd, L, b, { u0: g0, u1: 1, nu: Q(7), hw: u => wk * (0.8 + 0.2 * sin(PI * u)) * tp(u, 0.6, 2.2), th: u => 0.3 * tp(u, 0.4, 2), bev: 0.5, mE: MT.goldEdge, mF: MT.GOLD });
    }
    if (kind === 'crown' || kind === 'crown2' || kind === 'knife') { const a = 0.7; Bd.push([1, 0, 0], [0, cos(a), sin(a)], [0, -sin(a), cos(a)], [0.04, fingerY(b, L, 0.955) + 0.05, 0.955 * L]); blade(Bd, 2.4, 0.4, { u0: 0, u1: 1, nu: Q(5), hw: uu => 0.3 * pow(1 - uu, 0.6) + 0.01, th: uu => 0.18 * pow(1 - uu, 0.5) + 0.01, dia: true, mE: MT.goldEdge, mF: kind === 'knife' ? MT.GOLD : MT.steel }); Bd.pop(); }   /* (the small hooked point at a blade's tip) */
    /* the knuckle where the finger leaves the wrist bearing: a gold collar, a lit seam */
    latZ(Bd, [[0.2, 0.5, MT.GOLD], [0.5, 0.78, MT.GOLD], [1.5, 0.74, MT.GOLD], [1.5, 0.58, MT.SEAM], [1.75, 0.58, MT.SEAM], [1.75, 0.7, MT.GOLD], [2.3, 0.6, MT.GOLD], [2.6, 0.35, MT.GOLD]], GOLD, { seg: Q(10), edge: i => (i === 1 || i === 2 ? 0.7 : 0.1) });
    if (kind === 'rib' || kind === 'sabre' || kind === 'sabre2' || kind === 'crown2') for (const u of (q < 0.75 ? [0.46] : [0.24, 0.46, 0.68])) { const a = 0.62; Bd.push([1, 0, 0], [0, cos(a), sin(a)], [0, -sin(a), cos(a)], [0.1, fingerY(b, L, u) + 0.25, u * L]); blade(Bd, 2.6 - 1.2 * u, 0.3, { u0: 0, u1: 1, nu: Q(5), hw: uu => 0.34 * pow(1 - uu, 0.6) + 0.01, th: uu => 0.2 * pow(1 - uu, 0.5) + 0.01, dia: true, mE: MT.goldEdge, mF: kind === 'rib' ? MT.GOLD : TI }); Bd.pop(); }
    /* a gold spur bracket partway out (the painting's gold forks inside the fans) */
    if (kind === 'crown') { const u = kind === 'knife' ? 0.36 : 0.4, y0 = fingerY(b, L, u);
      for (const a of [0.55, 1.05]) { Bd.push([1, 0, 0], [0, cos(a), sin(a)], [0, -sin(a), cos(a)], [0.12, y0 + 0.3, u * L]); blade(Bd, a < 0.8 ? 5.2 : 3.6, 0.12, { u0: 0, u1: 1, nu: Q(6), hw: uu => 0.55 * pow(1 - uu, 0.6) + 0.01, th: uu => 0.3 * pow(1 - uu, 0.5) + 0.01, bev: 0.5, mE: MT.goldEdge, mF: MT.GOLD }); Bd.pop(); } }
    return seal(Bd); }
  /* a steel talon hanging from the main wing (its frame: z down the talon, -y its cutting side): the blade and its gold housing */
  function talonMesh(q, L) { const Bd = mk(q), Q = n => max(4, round(n * q));
    blade(Bd, L, 0.3, { u0: 0.04, u1: 1, nu: Q(20), hw: u => 0.95 * (0.62 + 0.38 * sin(PI * min(1, u * 1.3 + 0.1))) * pow(max(0, 1 - pow(u, 2.0)), 0.8), th: u => 0.5 * pow(max(0, 1 - u * u), 0.5), sec: FEA2, mE: MT.chrome, mF: MT.steel, cap0: true });
    /* the knuckle: a dark collar with a gold ring and a lit seam, two swept plates over the root */
    Bd.push([0.55, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]); latZ(Bd, [[-0.6, 0.3, TI], [-0.3, 0.86, TI], [0.4, 0.92, TI], [0.4, 0.8, MT.SEAM], [0.58, 0.8, MT.SEAM], [0.58, 0.94, MT.GOLD], [1.0, 0.9, MT.GOLD], [1.0, 0.82, TI], [2.2, 0.6, TI], [3.0, 0.28, TI]], TI, { seg: Q(10), edge: i => (i === 1 || i === 2 || i === 5 || i === 6 ? 0.85 : 0.2) }); Bd.pop();
    for (const sg of [1, -1]) { Bd.push([1, 0, 0], [0, cos(sg * 0.42), sin(sg * 0.42)], [0, -sin(sg * 0.42), cos(sg * 0.42)], [0.15 * sg, sg * 0.55, 0.2]); blade(Bd, 5.5, 0.16 * sg, { u0: 0, u1: 1, nu: Q(6), hw: u => 0.75 * pow(1 - u, 0.6) + 0.01, th: u => 0.26 * pow(1 - u, 0.5) + 0.01, bev: 0.45, mE: MT.goldEdge, mF: TI }); Bd.pop(); }
    return seal(Bd); }
  /* the talons: [parent bone, root there (y, z in the finger's frame), the angle from the parent's axis (toward the trailing side), length] */
  const TALON = [['HU', 1.1, 6.2, 1.7, 9], ['FO', 1.2, 3.4, 1.84, 12.5], ['FO', 1.1, 7.0, 1.98, 16]];
  /* a wing's arm bone (z along it, x the wing's normal, -y its leading side): a faceted beam with cut bevels and a gold leading edge, swelling toward
     its joints; overlapping pointed scales along its front and back faces; the elbow's gold knuckle, its lit seam and a swept spur; a gold bracket hook
     on the forearm */
  function armMesh(q, w, hum) { const Bd = mk(q), W = WING[w], L = hum ? W.La : W.Lf, Q = n => max(4, round(n * q)), lo = q < 0.75, r = (w === 1 ? 1.0 : 0.82) * (hum ? 1 : 0.9);
    const wx = u => r * 0.8 * (1 + 0.14 * cos(u * TAU)), wy = u => r * (w === 1 ? 1.75 : 1.3) * (1 + 0.16 * cos(u * TAU)), c = 0.3 * r;
    const ring = u => { const z = L * lerp(0.02, 0.98, u), a = wx(u), b = wy(u); return [[a, -(b - c), z], [a, b - c, z], [a - c, b, z], [-(a - c), b, z], [-a, b - c, z], [-a, -(b - c), z], [-(a - c), -b, z], [a - c, -b, z]]; };
    tn(Bd); loftA(Bd, Q(8), ring, i => (i === 6 ? MT.goldEdge : i === 2 ? MT.tiRecess : TI), i => (i & 1 ? 1 : 0.1));
    const ns = lo ? 3 : w === 1 ? 8 : 6; for (let i = 0; i < ns; i++) for (const sx of [1, -1]) { if (sx < 0 && (i & 1)) continue; const z0 = L * (0.02 + i * 0.93 / (ns + 0.9)), Ls = L * 1.75 / (ns + 0.9), u0 = z0 / L, g = (i + (sx < 0 ? 1 : 0)) % 3 === 1;
        plateS(Bd, (u, v, d) => [sx * (wx(u0) + 0.05 + 0.2 * u + d), (v * 2 - 1) * wy(u0) * 0.8 * pow(1 - u, 0.6) * (1 + 0.25 * sin(PI * u)), z0 + Ls * u], [0, 0.1, 0.5, 0.86, 1], [0, 0.16, 0.5, 0.84, 1], 0.1, g ? MT.GOLD : TI, { rim: g ? MT.goldEdge : i & 1 ? MT.goldEdge : TI, cr: 0.5, h: (u, v) => 0.06 * (1 - abs(v * 2 - 1)), bv: 0.05 }); }
    if (hum) { Bd.sph([0, 0, L], r * 1.18, MT.GOLD, Q(10)); Bd.torX([0, 0, L], r * 1.02, 0.1, MT.SEAM, { seg: Q(14), rseg: 5 });
      fin(Bd, [0.1, -r * 0.7, L * 0.96], [0, -0.82, -0.57], 3.4 * r, 0.5 * r, { sec: FEA, mF: TI, mE: MT.goldEdge, mS: TI, nu: Q(6), bend: 0.25, th: 0.2 * r, nrm: [1, 0, 0], lead: [0, 0, 1] });
      plateS(Bd, (u, v, d) => { const a = lerp(-1.2, 1.2, v), b = lerp(-0.9, 1.0, u), rr = r * 1.24 + d; return [rr * cos(a) * cos(b), -rr * sin(b) * 0.9 - 0.1, L + rr * sin(a) * cos(b)]; }, kn(lo ? 2 : 4, 0.08), kn(lo ? 2 : 4, 0.08), 0.12, TI, { rim: MT.goldEdge }); }
    else fin(Bd, [0.2, -r * 0.9, L * 0.42], [0, -0.5, 0.87], 2.6 * r, 0.42 * r, { sec: FEA2, mF: MT.GOLD, mE: MT.goldEdge, nu: Q(6), bend: 0.3, th: 0.22 * r, nrm: [1, 0, 0], lead: [0, -1, 0] });
    return seal(Bd); }
  const SBF = [1.3, 1.7, 1.1];   // how far each pair's shoulder bearing stands forward of its wing's root
  const SBK = 1.5;   // the shoulder bearings' meshes over the anatomy's radii (the big turned discs of the painting)
  /* (crest: the shoulder's housing also carries a crest of dark blades swept out along the wing over the bearing, a gold one among them, and a gold cradle under it;
     the wing's plane there: x its normal, y outboard, z up) */
  const bearingMesh = (q, r, face, crest) => { const Bd = mk(q), Q = n => max(4, round(n * q)); bearing(Bd, r, { face, back: !face && !crest, seg: max(10, round(28 * q)), d: 0.5 * r, deep: crest || 0 });
    if (crest && !face) { for (let i = 0; i < (q < 0.75 ? 3 : 4); i++) { const a = 0.95 - i * 0.3, g = i === 2; fin(Bd, [0.35 - 0.2 * i, -r * 0.5 + i * r * 0.14, r * (1.0 - 0.16 * i)], [0.05, cos(a), sin(a)], r * (4.6 - 0.7 * i), r * (0.6 - 0.05 * i), { sec: FEA, mF: g ? MT.GOLD : TI, mE: g ? MT.goldEdge : TI, mS: MT.goldEdge, nu: Q(8), bend: 0.16, th: 0.16 * r, nrm: [1, 0, 0], lead: [0, 0, -1] }); }
      tn(Bd, 6); Bd.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [crest * 0.55, 0, 0]); Bd.tor([0, 0, 0], r * 1.2, r * 0.14, MT.GOLD, { seg: Q(22), rseg: 6, ph0: 1.15, ph1: 5.2 }); Bd.pop();   /* the cradle: a gold yoke three quarters round the housing, a horn at each end */
      for (const e of [1.15, 5.2]) { const t = e < 3 ? 1 : -1; fin(Bd, [crest * 0.55, cos(e) * r * 1.2, sin(e) * r * 1.2], norm([0.25, 0.5 * cos(e) + 0.85 * t * sin(e), 0.5 * sin(e) - 0.85 * t * cos(e)]), r * 1.5, r * 0.3, { sec: FEA2, mF: MT.GOLD, mE: MT.goldEdge, nu: Q(5), bend: 0.3, th: 0.14 * r, nrm: [1, 0, 0] }); }
      fin(Bd, [0.3, -r * 0.9, -r * 0.5], [0, 0.5, -0.87], r * 2.6, r * 0.42, { sec: FEA2, mF: MT.GOLD, mE: MT.goldEdge, nu: Q(7), bend: 0.3, th: 0.14 * r, nrm: [1, 0, 0], lead: [0, -1, 0] }); }
    return seal(Bd); };
  const pistonMesh = (q, L, r, rod, twin) => { const Bd = mk(q); pistonHalf(Bd, L, r, rod, n => max(4, round(n * q)), twin); return seal(Bd); };

  /* ---- the body's parts (each in its bone's own frame) ---- */
  const se = (c, p) => sign(c) * pow(abs(c), 2 / p);
  const secOf = (T, x) => { if (x <= T[0][0]) return T[0]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const a = T[i - 1], b = T[i], u = sstep(a[0], b[0], x); return a.map((v, k) => lerp(v, b[k], u)); } return T[T.length - 1]; };
  /* a horn / fin blade leaving p along d (its broad face in the vertical plane through d unless o.flat), L long */
  function fin(Bd, p, d, L, w, o) { o = o || {}; const z = norm(d); let x = cross(z, o.up || [0, 0, 1]); if (len(x) < 1e-3) x = [0, 1, 0]; x = norm(x); let y = cross(z, x); if (o.flat) { const t = x; x = y; y = mul(t, -1); }
    if (o.nrm) { x = norm(sub(o.nrm, mul(z, dot(o.nrm, z)))); y = cross(z, x); if (o.lead && dot(y, o.lead) > 0) { y = mul(y, -1); x = mul(x, -1); } }   /* (o.nrm: the broad face's normal; o.lead: the side its cutting edge turns to) */
    Bd.push(x, y, z, p); blade(Bd, L, o.bend == null ? 0.16 : o.bend, { u0: 0, u1: 1, nu: o.nu || 8, sec: o.sec, dy: o.dy, tone: o.tone, hw: o.hw || (u => w * (0.62 + 0.38 * sin(PI * min(1, u * 1.3 + 0.1))) * pow(max(0, 1 - pow(u, 2.4)), 0.75) + 0.004), th: u => (o.th || 0.28 * w) * pow(max(0, 1 - u * u), 0.5) + 0.003, bev: o.bev || 0.4, dia: !!o.dia, mE: o.mE == null ? MT.SIL : o.mE, mF: o.mF == null ? TI : o.mF, mI: o.dia ? null : o.mI, i0: -0.25, i1: 0.05, mS: o.dia ? (o.mE == null ? MT.SIL : o.mE) : o.mS == null ? MT.tiRecess : o.mS, cap0: true }); Bd.pop(); }
  /* ---- THE HEAD (x along the snout, z up, the origin at the occipital joint), sculpted: a skull lofted through blended stations [x, the lip line's
     half width, the lip line's z, the crown's z, roundness (1.3 a wedge .. 3 a box)], with the brow ridges, the eye sockets, the cheekbones, the nasal
     crest and the nostrils pressed into it (skB); every plate, scale and tooth is seated on that surface (skP: th 0 the left lip .. PI / 2 the crown ..
     PI the right lip, k a lift along the normal) ---- */
  const secH = (T, x) => { const n = T.length; if (x <= T[0][0]) return T[0]; if (x >= T[n - 1][0]) return T[n - 1]; let i = 1; while (T[i][0] < x) i++; const a = T[i - 1], b = T[i], p = T[max(0, i - 2)], q = T[min(n - 1, i + 1)], h = b[0] - a[0], u = (x - a[0]) / h, u2 = u * u, u3 = u2 * u;
    return a.map((v, k) => { if (!k) return x; const m0 = (b[k] - p[k]) / (b[0] - p[0]) * h, m1 = (q[k] - a[k]) / (q[0] - a[0]) * h; return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * m1; }); };
  /* (BH-head: a long low wedge of a skull; its stations keep the first build's numbering, and past the eye the snout is drawn in (SNX): a plate, a
     tooth or a spine named at station x sits at SNX(x); the jaw likewise (JNX)) */
  const HSK = [[-1.55, 0.62, -0.1, 0.95, 2.2], [-0.8, 1.16, -0.5, 1.55, 2.3], [0.4, 1.46, -0.66, 1.86, 2.4], [1.5, 1.5, -0.62, 1.78, 2.3], [2.3, 1.34, -0.54, 1.48, 2.1], [3.2, 1.02, -0.45, 1.12, 1.7], [4.4, 0.78, -0.4, 0.92, 1.6], [5.4, 0.62, -0.46, 0.86, 1.6], [6.0, 0.48, -0.6, 0.72, 1.6], [6.45, 0.3, -0.8, 0.44, 1.7]];
  const JSK = [[-0.2, 1.15, 0.2, -0.5, 2.2], [0.8, 1.15, 0.06, -1.05, 2.1], [2.2, 0.98, -0.04, -1.05, 1.9], [3.6, 0.76, -0.01, -0.85, 1.7], [4.6, 0.56, 0.07, -0.66, 1.5], [5.25, 0.34, 0.2, -0.36, 1.4], [5.6, 0.12, 0.4, 0.06, 1.4]];
  const SNX = x => (x < 2.3 ? x : 2.3 + (x - 2.3) * 0.86), JNX = x => (x < 1.6 ? x : 1.6 + (x - 1.6) * 0.84);
  const jag = (u, n) => { const t = u * n; return abs(2 * (t - round(t))); };   // (a saw edge: 0 at whole numbers of teeth, 1 between)
  const JHINGE = F64([0.72, 0, -0.72]), EYEP = F64([2.05, 1.3, 0.66]), MOUTHP = F64([4.4, 0, -0.8]), MUZZLE = F64([8.4, 0, -1.0]), EYET = 0.55;
  const G1 = (x, c, w) => { const d = (x - c) / w; return exp(-d * d); };
  const skB = (x, a) => 0.3 * G1(x, 2.25, 0.8) * G1(a, 1.0, 0.24) - 0.2 * G1(x, 2.08, 0.5) * G1(a, EYET, 0.17) + 0.15 * G1(x, 1.25, 1.0) * G1(a, 0.22, 0.2) + 0.1 * sstep(2.6, 3.4, x) * (1 - sstep(5.8, 6.3, x)) * G1(a, PI / 2, 0.16) + 0.1 * G1(x, 5.7, 0.3) * G1(a, 1.1, 0.2) - 0.1 * G1(x, 0.8, 0.6) * G1(a, 0.82, 0.22);
  const skP = (x, th, k) => { const S = secH(HSK, x), c = cos(th), s = sin(th), a = th > PI / 2 ? PI - th : th, b = (k || 0) + skB(x, a); return [SNX(x), S[1] * se(c, S[4]) + b * c, S[2] + (S[3] - S[2]) * se(s, S[4]) + b * s]; };
  /* the lower jaw (its own frame: the hinge at the origin): th 0 the left rim, PI / 2 the keel, PI the right rim */
  const jw = (x, th, k) => { const S = secH(JSK, x), c = cos(th), s = sin(th), b = k || 0; return [JNX(x), S[1] * se(c, S[4]) + b * c, S[2] - (S[2] - S[3]) * se(s, S[4]) - b * s]; };
  /* (BH-head) THE CROWN, after the painting: slender dark spikes swept BACK in layers of different lengths, each a long needle with one thin gold edge,
     fanned from the brow (short, steep) over the longest pair to the cheek (falling back beside the neck). None stands higher over the skull than the
     head is long. [root x, th on the skull, elevation, splay out, length, half width, form (0 always, 1 from the second form, 2 the third), arch (its back's
     rise), tip (the last third's turn, + up)] (the left side; mirrored) */
  const HORNS = [
    [2.35, 1.36, 0.6, 0.1, 1.6, 0.3, 0, 0.06, 0], [1.75, 1.34, 0.5, 0.1, 2.8, 0.42, 0, 0.07, 0], [1.0, 1.3, 0.39, 0.12, 4.6, 0.54, 0, 0.07, 0], [0.25, 1.2, 0.28, 0.17, 6.4, 0.66, 0, 0.05, 0.02],   /* (BH-body: the crown laid back and its tallest a quarter shorter: from the front the great horns make the silhouette, not a fan of spikes) */
    [-0.45, 1.05, 0.16, 0.24, 7.6, 0.76, 0, 0.05, 0.03], [-0.6, 0.74, 0.08, 0.3, 8.0, 0.72, 0, 0.08, 0.02], [-0.6, 0.42, -0.2, 0.34, 6.2, 0.66, 0, 0.09, -0.02],
    [-0.4, 0.12, -0.5, 0.32, 4.4, 0.56, 1, 0.09, -0.02], [0.75, 0.9, 0.24, 0.36, 4.8, 0.5, 1, 0.07, 0.01],
    [-0.9, 1.36, 0.24, 0.08, 6.4, 0.6, 2, 0.05, 0.02], [0.5, 0.5, -0.02, 0.44, 4.2, 0.46, 2, 0.08, 0]];
  /* (BH-body, the user's last word: 'organic like the horns on his head ... point forward and angled down just slightly') THE TWO GREAT HORNS: grown, of the
     same family as the crown's: out of the side of the skull behind the eye and sideways for a bit under half their length, nearly level (a slight dip as
     they leave it), then one flowing curve FORWARD, the way he faces, and on to a fine point a little ahead of the beak, dropping some twelve degrees.
     HNL the length along the curve (1.7 of the head's, beak to jaw hinge), HNR the radius at the root, HNB where the turn begins and is done and its angle.
     HNT the centre line, laid out once; HN_C / HN_R / HN_W its point, half its depth and half its width at t; HN_P(sg) balls [x, y, z, r] that fill it (the clearance tests) */
  /* (BH-notes, the user: 'the horns should be 1.35x longer horizontally, should bend backward a bit by 15%') HNB2: the horn leans back about its root by 15% of a
     quarter turn, let go along its front part so that the point still looks forward; HNS: its outward part drawn out until it reaches 1.35 times as far to the side
     (6.52 -> 8.80 units). Its thickness and its reach are his own units, not the larger head's (/ HGRW) */
  const HNL = 10.5, HNR = 0.8 / HGRW, HNB = [0.14, 0.66, 1.5], HNN = 80, HNB2 = 0.15 * PI / 2, HNS = 0.2704, HNT = (() => { const T = [[0.1, 0.5, 0.78]]; for (let i = 0; i < HNN; i++) { const t = (i + 0.5) / HNN, th = HNB[2] * sstep(HNB[0], HNB[1], t) - HNB2 * (1 - sstep(0.45, 0.85, t)), ds = HNL / HNN / HGRW * (1 + HNS * (1 - sstep(0.3, 0.62, t))), d = (t - 0.11) / 0.1, ph = -0.11 * exp(-d * d) - 0.22 * sstep(0.34, 0.66, t), c = T[i]; T.push([c[0] + ds * sin(th) * cos(ph), c[1] + ds * cos(th) * cos(ph), c[2] + ds * sin(ph)]); } return T; })();
  const HN_C = (t, sg) => { const f = max(0, min(1, t)) * HNN, i = min(HNN - 1, floor(f)), p = lerp3(HNT[i], HNT[i + 1], f - i); return [p[0], p[1] * (sg || 1), p[2]]; }, HN_R = t => HNR * pow(max(0, 1 - t), 1.12), HN_W = HN_R;
  const HN_P = sg => { const P = []; for (let i = 1; i <= 24; i++) { const c = HN_C(i / 24, sg); P.push([c[0], c[1], c[2], HN_R(i / 24) * 1.05]); } return P; };
  /* its growth folds: [where, how high, how broad, its waviness' phase]: soft, wide apart, uneven, gone before the turn is done */
  const HNG = [[0.05, 0.9, 0.013, 0.4], [0.118, 1, 0.017, 2.1], [0.158, 0.55, 0.011, 4.0], [0.236, 0.8, 0.019, 1.2], [0.318, 0.42, 0.018, 5.3], [0.372, 0.26, 0.015, 3.1]];
  const hornHit = (p, d, L, w, sg) => { for (let i = 1; i <= 14; i++) { const s = i / 14 * L, q = [p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s]; for (let j = 2; j <= 20; j++) { const t = j / 20, c = HN_C(t, sg); if (hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) < HN_R(t) + w * 0.5 + 0.1) return true; } } return false; };
  function hornMesh(Bd, sg, lo) { const T = [0]; for (const g of HNG) for (const f of lo ? [-1.5, 0, 1.2] : [-2.2, -1.2, -0.45, 0.2, 0.8, 1.6]) T.push(max(0.004, g[0] + f * g[2])); for (let i = 1; i <= (lo ? 11 : 26); i++) T.push(lerp(0.4, 0.999, i / (lo ? 11 : 26))); T.sort((x, y) => x - y);
    const V = [], nv = lo ? 10 : 26; for (let i = 0; i <= nv; i++) V.push(i / nv);
    tn(Bd, 2); surfK(Bd, (t, v) => { const a = v * TAU + PI / 2, ca = cos(a), sa = sin(a); let k = 1, w = 0;
        for (const q of HNG) { const e = (t - q[0]) / q[2], u = (t - q[0]) / 0.035; k += 0.16 * q[1] * (e < 0 ? exp(-e * e * 0.55) : exp(-e * e * 1.5)); w += 0.011 * q[1] * exp(-u * u) * (sin(a + q[3]) + 0.6 * sin(2 * a + q[3] * 1.7)); }   /* (each a soft swell, steeper on its far side, and it wanders as it goes round) */
        const tt = min(1, max(0, t + w * min(1, t * 20))), c = HN_C(tt, sg), g = norm(sub(HN_C(min(1, tt + 0.012), sg), HN_C(max(0, tt - 0.012), sg))), y0 = [0, 0, 1], y = norm(sub(y0, mul(g, dot(y0, g)))), x = cross(y, g);
        const r = HN_R(tt) * k * (tt < 0.05 ? 1 + 0.22 * pow(1 - tt / 0.05, 2) : 1), wd = lerp(0.88, 1, tt); return [c[0] + (x[0] * ca * wd + y[0] * sa) * r, c[1] + (x[1] * ca * wd + y[1] * sa) * r, c[2] + (x[2] * ca * wd + y[2] * sa) * r]; },
      T, V, MT.horn, { e: (t, v) => pow(max(0, cos(v * TAU)), lo ? 4 : 7), a: t => t, flip: sg > 0 });
    cnt('greatHorn'); }
  /* the dark red light deep between them: short thin blades of the tail's red, set inside the long ones */
  const HORNR = [[0.5, 1.22, 0.34, 0.1, 4.0, 0.62], [-0.2, 1.1, 0.24, 0.18, 5.4, 0.8], [-0.6, 0.88, 0.2, 0.22, 5.8, 0.86], [-0.7, 0.58, -0.06, 0.26, 5.0, 0.8], [-0.6, 0.26, -0.34, 0.26, 4.0, 0.7]];
  /* the crown's second layer, close on the skull over the roots of the long ones: short broad blades, every other one gold: [root x, th, elevation, splay, length, half width, gold] */
  const HORN2 = [[1.75, 1.14, 0.42, 0.16, 2.4, 0.38, 1], [0.95, 1.08, 0.3, 0.2, 3.3, 0.46, 0], [0.2, 0.96, 0.32, 0.26, 4.6, 0.52, 1], [0.1, 0.62, 0.06, 0.32, 4.2, 0.5, 0], [0.1, 0.3, -0.16, 0.32, 3.8, 0.46, 1], [0.0, 0.02, -0.44, 0.28, 3.2, 0.42, 0]];
  /* a crown or spine needle from p along d: a flattened diamond section, two dark flanks a side parted by a crease, a narrow gold bevel along its
     lower edge; `up` the side its back faces. o: arch, tip (shares of L), th its thickness (share of w), nu, mF, mE, two (both edges gold) */
  function needle(Bd, p, d, up, L, w, o) { const z = norm(d); let y = norm(sub(up, mul(z, dot(up, z)))); const x = cross(z, y), ar = o.arch || 0, tp = o.tip || 0, th = o.th == null ? 0.42 : o.th, mF = o.mF == null ? TI : o.mF, mE = o.mE == null ? MT.goldEdge : o.mE, bv = o.bv == null ? 0.66 : o.bv;
    const C = t => add(p, add(mul(z, L * t), mul(y, L * (ar * sin(PI * t) + tp * t * t * t))));
    const ring = u => { const t = u * 0.992, c = C(t), g = norm(sub(C(t + 0.01), c)), n = norm(sub(y, mul(g, dot(y, g)))), W2 = w * (0.72 + 0.28 * sin(PI * min(1, t * 2.2 + 0.1))) * pow(1 - t, 0.72) + 0.004, T = W2 * th, at = (a, b) => [c[0] + n[0] * a * W2 + x[0] * b * T, c[1] + n[1] * a * W2 + x[1] * b * T, c[2] + n[2] * a * W2 + x[2] * b * T];
      return o.two ? [at(1, 0), at(0.74, 0.5), at(0.1, 1), at(-bv, 0.55), at(-1, 0), at(-bv, -0.55), at(0.1, -1), at(0.74, -0.5)] : [at(1, 0), at(0.1, 1), at(-bv, 0.55), at(-1, 0), at(-bv, -0.55), at(0.1, -1)]; };
    const gE = o.two ? i => i === 0 || i === 7 || i === 3 || i === 4 : i => i === 2 || i === 3; tn(Bd, o.tone); loftA(Bd, o.nu || 6, ring, i => (gE(i) ? mE : mF), i => (gE(i) ? 1 : 0.35)); }
  /* (BH-head) a scale of the neck's and the tail's hide, on a surface F(z, a, lift): root's middle at z0, it runs toward -z over ln, a0 round, hw its half
     width (rad), l0 / l1 the lift at root and point, rg its ridge; shaded by MT.scale like the limbs' (scaleS), but its own function: these two are placed one by one */
  function scaleH(Bd, F, z0, a0, ln, hw, l0, l1, rg, lo) { const nu = lo ? 2 : 4, nv = lo ? 1 : 2, U = lo ? [0, 0.52, 1] : [0, 0.28, 0.56, 0.82, 1], uu = u => U[round(u * nu)], wd = u => (u < 0.5 ? 0.86 + 0.28 * u : pow(max(0, 1 - (u - 0.5) * 2), 0.62));
    tn(Bd); for (const sg of [1, -1]) Bd.surf((u, v) => { const x = uu(u); return F(z0 - ln * x, a0 + sg * v * hw * wd(x), lerp(l0, l1, x) + rg * (1 - v * v) * (1 - 0.7 * x) - 0.03 * v); }, nu, nv, () => MT.scale, { e: (u, v) => { const x = uu(u); return max(x * x * 0.62, v * (0.35 + 0.65 * min(1, x * 1.9)), x > 0.99 ? 1 : 0); }, a: u => lerp(0.42, 1, min(1, uu(u) * 1.7)), flip: sg < 0 }); }
  function headMesh(q, lvl) { const Bd = mk(q), Q = n => max(4, round(n * q)), lo = q < 0.75, K = (n, b, g) => kn(max(2, round(n * (lo ? 0.6 : 1))), b, lo ? 0 : g);
    /* a plate on the skull: xf / tf / lf (u, v) its x, its angle (as on the left side) and its lift */
    const HP = (sg, xf, tf, lf, U, V, th, m, o) => plateS(Bd, (u, v, d) => { const t = tf(u, v); return skP(xf(u, v), sg > 0 ? t : PI - t, lf(u, v) + d); }, U, V, th, m, o);
    if (lvl === 0) {
      /* the skull's dark under-layer, the mouth's ribbed roof (it carries the throat's light), the occiput, the throat's glowing recess */
      Bd.surf((u, v) => skP(lerp(-1.55, 6.45, u), lerp(-0.3, PI + 0.3, v)), Q(34), Q(22), () => MT.tiRecess, { a: () => 0.7 });
      Bd.surf((u, v) => { const x = lerp(0.2, 6.2, u), S = secH(HSK, x); return [SNX(x), (v * 2 - 1) * S[1] * 0.93, S[2] + 0.1 + (0.3 * (1 - pow(v * 2 - 1, 2)) + 0.035 * sin(x * 11)) * (1 - 0.5 * u)]; }, Q(26), 5, () => MT.MOU, { a: u => 0.02 + 0.4 * u });
      Bd.ell([-1.3, 0, 0.3], [0.7, 0.9, 0.72], MT.tiRecess, { seg: Q(12), rings: Q(8) });
      Bd.aux(0.04); Bd.push([-1, 0, 0], [0, 1, 0], [0, 0, -1], [2.2, 0, -0.2]); Bd.ell([-0.5, 0, 0.32], [1.5, 0.92, 0.62], MT.MOU, { seg: Q(12), rings: Q(7) }); Bd.lathe([[0, 0.78, MT.MOU], [1.2, 0.66, MT.MOU], [2.4, 0.42, MT.MOU], [2.9, 0.001, MT.MOU]], MT.MOU, { seg: Q(14) }); Bd.pop(); Bd.aux(1);
      /* the nasal ridge: one smooth creased gold ridge from the brow to the beak, a row of small spines standing along it (taller toward the brow) */
      HP(1, (u, v) => lerp(2.35, 6.3, u), (u, v) => PI / 2 + (v * 2 - 1) * (0.4 - 0.08 * u), (u, v) => 0.08 + 0.08 * (1 - u), K(12, 0.02, 0.02), K(4, 0.1, 0.08), 0.14, TI, { rim: MT.goldEdge, inl: true, cr: 0.5, h: (u, v) => 0.13 * (1 - abs(v * 2 - 1)) });
      for (let i = 0; i < 6; i++) { const x0 = 2.55 + i * 0.56, S = secH(HSK, x0); needle(Bd, [SNX(x0), 0, S[3] + 0.12], [-0.8, 0, 0.6], [0.6, 0, 0.8], 1.25 - 0.13 * i, 0.2, { nu: lo ? 2 : 4, th: 0.5, arch: 0.08 }); }
      for (const sg of [1, -1]) {
        /* the snout's flank: three dark plates slanted back, the engraved line inside their bevels; the gold upper lip over the gum, cut in scallops between the teeth */
        for (let r = 0; r < 2; r++) for (let j = r; j < 4; j++) { const xc = 6.55 - j * 0.98 + r * 0.42, L = 1.75, tc = 0.45 + 0.42 * r;   /* (BH-head: two rows of pointed dark plates lapped back over each other, thin gold edges) */
          HP(sg, (u, v) => xc - L * u, (u, v) => tc + 0.05 * u + (v - 0.5) * 2 * 0.27 * pow(1 - u, 0.5) * (0.8 + 0.5 * u), (u, v) => 0.05 + 0.24 * u, lo ? [0, 0.14, 0.8, 1] : [0, 0.09, 0.35, 0.65, 0.88, 1], lo ? [0, 0.2, 0.5, 0.8, 1] : [0, 0.13, 0.32, 0.5, 0.68, 0.87, 1], 0.12, lo && !r ? MT.GOLD : TI, { rim: MT.goldEdge, cr: 0.5, h: (u, v) => 0.08 * (1 - abs(v * 2 - 1)), bv: 0.075 }); }
        HP(sg, (u, v) => lerp(1.85, 6.42, u), (u, v) => lerp(-0.3 + 0.27 * jag(cl((u - 0.012) / 0.976), lo ? 6 : 10), 0.24, v), (u, v) => 0.07 + 0.06 * sin(PI * v), kn(lo ? 12 : 40, 0.012), K(2, 0.16), 0.12, MT.GOLD, { rim: MT.goldEdge, bv: 0.05 });
        if (!lo) for (let i = 0; i < 6; i++) { const xc = 5.9 - i * 0.58; HP(sg, (u, v) => xc - 0.74 * u, (u, v) => 1.13 + (v - 0.5) * 0.2 * pow(1 - u, 0.6), (u, v) => 0.14 + 0.14 * u, [0, 0.12, 0.55, 0.9, 1], [0, 0.22, 0.5, 0.78, 1], 0.07, TI, { rim: MT.goldEdge, cr: 0.5, h: (u, v) => 0.04 * (1 - abs(v * 2 - 1)), bv: 0.035 }); }   /* (a row of small scutes along the seam under the nasal ridge) */
        /* the nostril: a dark slit under a flared gold lip */
        { const pn = skP(5.66, sg > 0 ? 1.0 : PI - 1.0, 0.09); Bd.ell([pn[0], pn[1], pn[2]], [0.36, 0.1, 0.13], MT.tiRecess, { seg: Q(8), rings: 4 }); HP(sg, (u, v) => lerp(5.15, 6.15, u), (u, v) => lerp(1.08, 1.3, v) - 0.14 * sin(PI * u), (u, v) => 0.12 + 0.2 * sin(PI * u), K(4, 0.1), K(2, 0.25), 0.12, MT.GOLD, { rim: MT.goldEdge, cr: 0.5 }); }
        /* the brow: a heavy gold ridge overhanging the socket, pointed at the front, running back into the crown; spikes along it */
        HP(sg, (u, v) => lerp(0.2, 3.7, u), (u, v) => 1.06 - 0.36 * u + (v - 0.5) * 0.5 * pow(max(0, 1 - u * u), 0.55) * (0.75 + 0.3 * u), (u, v) => 0.14 + 0.36 * sin(PI * min(1, u * 1.15)) + 0.12 * (1 - abs(v * 2 - 1)), K(7, 0.05, 0.05), K(2, 0.2), 0.3, TI, { rim: MT.goldEdge, cr: 0.5, bv: 0.12, h: (u, v) => 0.14 * (1 - abs(v * 2 - 1)) });
        for (let i = 0; i < 2; i++) { const x = 2.2 - i * 0.9, p = skP(x, sg > 0 ? 0.98 : PI - 0.98, 0.26); needle(Bd, p, [-0.86, sg * 0.3, 0.36 - 0.1 * i], [0, sg * 0.4, 1], 1.7 + 0.9 * i, 0.26, { nu: lo ? 3 : 6, arch: 0.08 }); }
        /* the eye: a faceted gem deep in its socket, a dark upper lid under the brow, a lower lid, a gold tear line to the snout */
        { const te = sg > 0 ? EYET : PI - EYET, pe = skP(EYEP[0], te, -0.02), po = skP(EYEP[0], te, 0.15); Bd.ell([pe[0] - 0.05, pe[1] - sg * 0.12, pe[2]], [0.74, 0.24, 0.36], MT.tiRecess, { seg: Q(12), rings: Q(6) }); Bd.ell([po[0] + 0.04, po[1] - sg * 0.04, po[2] + 0.02], [0.58, 0.18, 0.24], MT.EYE, { seg: Q(12), rings: Q(6) });
          HP(sg, (u, v) => lerp(1.5, 2.7, u), (u, v) => lerp(EYET + 0.1, EYET + 0.17, v) + 0.05 * sin(PI * u), (u, v) => 0.12 + 0.05 * sin(PI * u), K(4, 0.05), K(1, 0.3), 0.08, TI, { rim: TI, bv: 0.03 });
          HP(sg, (u, v) => lerp(1.55, 2.85, u), (u, v) => lerp(EYET - 0.18, EYET - 0.11, v) - 0.05 * sin(PI * u), (u, v) => 0.1, K(4, 0.05), K(1, 0.3), 0.08, MT.GOLD, { rim: MT.goldEdge, bv: 0.03 }); }
        /* the cheek: rows of small overlapping scales swept back, the gold cheekbone running to the jaw hinge's bearing */
        for (let r = 0; r < 3; r++) for (let j = 0; j < (lo ? 3 : 5); j++) { const xc = 2.0 - j * (lo ? 0.95 : 0.6) - (r & 1) * 0.3 - r * 0.1, tc = 0.34 + r * 0.2 - 0.02 * j, L = 0.95, wt = 0.11; if (xc - L < -1.5) continue;
          HP(sg, (u, v) => xc - L * u, (u, v) => tc + (v - 0.5) * 2 * wt * pow(1 - u, 0.6) * (1 + 0.3 * sin(PI * u)), (u, v) => 0.06 + 0.17 * u, [0, 0.12, 0.55, 0.9, 1], [0, 0.22, 0.5, 0.78, 1], 0.08, (j + r) % 4 === 1 ? MT.GOLD : TI, { rim: (j + r) % 4 === 1 ? MT.goldEdge : TI, cr: 0.5, h: (u, v) => 0.04 * (1 - abs(v * 2 - 1)), bv: 0.04 }); }
        HP(sg, (u, v) => lerp(0.55, 3.3, u), (u, v) => lerp(0.1, 0.36, u) + (v - 0.5) * 0.2 * (1 - 0.6 * u), (u, v) => 0.14 + 0.06 * sin(PI * u), K(5, 0.06), K(2, 0.22), 0.14, MT.GOLD, { rim: MT.goldEdge, cr: 0.5, h: (u, v) => 0.07 * (1 - abs(v * 2 - 1)) });
        { const ph = skP(JHINGE[0], sg > 0 ? -0.02 : PI + 0.02, 0); Bd.push([0, sg, 0], [0, 0, 1], [sg, 0, 0], [JHINGE[0], ph[1] + sg * 0.02, JHINGE[2]]); bearing(Bd, 0.5, { seg: Q(18), d: 0.18, bolts: lo ? 0 : 6 });
          /* (BH-notes: the horns lean back now and leave the hinge in the open: it sits in a dark flared socket with a gold lip, and three lapped plates run back from the gum to it) */
          Bd.lathe([[-0.3, 0.98, TI], [-0.02, 0.86, TI], [0.1, 0.72, MT.goldEdge], [0.1, 0.64, MT.goldEdge], [-0.02, 0.56, MT.tiRecess]], TI, { seg: Q(20) }); Bd.pop();
          for (let i = 0; i < 3; i++) { const xc = 2.5 - 0.42 * i, L = 1.0, tc = -0.02 - 0.13 * i; HP(sg, (u, v) => xc - L * u, (u, v) => tc + (v - 0.5) * 2 * 0.17 * pow(1 - u, 0.55) * (1 + 0.3 * sin(PI * u)), (u, v) => 0.07 + 0.12 * u, lo ? [0, 0.14, 0.8, 1] : [0, 0.12, 0.55, 0.9, 1], lo ? [0, 0.2, 0.5, 0.8, 1] : [0, 0.22, 0.5, 0.78, 1], 0.09, TI, { rim: MT.goldEdge, cr: 0.5, h: (u, v) => 0.05 * (1 - abs(v * 2 - 1)), bv: 0.045 }); }
          for (const [z, dz, l] of [[-0.3, 0.02, 2.5], [-0.74, -0.2, 2.2], [-1.1, -0.42, 1.8]]) needle(Bd, [JHINGE[0] - 0.25, sg * 1.26, z], [-0.95, sg * 0.22, dz], [0.1, sg * 0.5, 1], l, 0.36, { nu: lo ? 3 : 8, arch: 0.06, two: !lo, bv: 0.68 }); }
        /* the cranium: two dark plates a side, gold rims, pointed back (the crown's blades root between them) */
        HP(sg, (u, v) => lerp(-1.45, 1.3, u) - 0.5 * (1 - u) * abs(v * 2 - 1), (u, v) => lerp(1.12, 1.5, v), (u, v) => 0.08 + 0.1 * sin(PI * u), K(5, 0.06, 0.05), K(3, 0.1, 0.08), 0.14, TI, { rim: MT.goldEdge, inl: true }); if (!lo) HP(sg, (u, v) => lerp(-1.0, 0.9, u), (u, v) => 1.31 + (v - 0.5) * 0.2 * sin(PI * (0.08 + 0.92 * u)), (u, v) => 0.2 + 0.1 * sin(PI * u), K(4, 0.08), K(2, 0.2), 0.05, MT.tiRecess, { rim: MT.tiRecess, bv: 0.03, walls: false });
        HP(sg, (u, v) => lerp(-1.45, 0.45, u) - 0.5 * (1 - u) * abs(v * 2 - 1), (u, v) => lerp(0.12, 0.86, v), (u, v) => 0.06 + 0.08 * sin(PI * u), K(4, 0.07, 0.06), K(4, 0.08, 0.06), 0.12, TI, { rim: TI, inl: true });
        /* the upper teeth, each seated in the gum: curved fangs of varied length, long canines */
        Bd.surf((u, v) => { const x = lerp(1.9, 6.35, u), S = secH(HSK, x); return [SNX(x), sg * (S[1] - 0.05 - 0.2 * v), S[2] + 0.02 - 0.12 * sin(PI * v) + 0.2 * v]; }, Q(16), 2, () => MT.gum, { flip: sg < 0 });
        { const TL = [0.26, 0.44, 0.3, 0.7, 0.36, 0.46, 0.86, 0.4, 0.56, 1.0, 0.5]; for (let i = 0; i < 11; i++) { const x = 2.1 + i * 0.37 + 0.09 * sin(i * 2.3), S = secH(HSK, x), l = TL[i] * (lo && TL[i] < 0.38 ? 0 : 1); if (!l) continue; fang(Bd, [SNX(x), sg * (S[1] - 0.15), S[2] + 0.04], norm([0.14 + 0.1 * sin(i * 1.7), sg * (0.1 + 0.06 * cos(i * 2.9)), -1]), l, 0.13 + 0.08 * l, [-1, 0, 0], 0.3 + 0.16 * l, lo); } }
        fang(Bd, [SNX(5.95), sg * 0.2, -0.5], norm([0.1, sg * 0.06, -1]), 0.7, 0.14, [-1, 0, 0], 0.3, lo); }
      /* the beak: the snout ends in a hooked gold point (flat facets, a polished ridge) */
      { const P0 = [4.95, 0, 0.42], P1 = [7.0, 0, 0.74], P2 = [6.35, 0, -1.4], C = t => [lerp(lerp(P0[0], P1[0], t), lerp(P1[0], P2[0], t), t), 0, lerp(lerp(P0[2], P1[2], t), lerp(P1[2], P2[2], t), t)];
        const ring = u => { const t = u * 0.985, c = C(t), c2 = C(t + 0.01), tg = norm(sub(c2, c)), w = 0.6 * pow(1 - t, 0.75) + 0.004, hh = 0.52 * pow(1 - t, 0.65) + 0.004;
          const ou = [-tg[2], 0, tg[0]]; return [add(c, mul(ou, hh * 0.9)), add(add(c, mul(ou, hh * 0.3)), [0, w * 0.7, 0]), add(add(c, mul(ou, -hh * 0.75)), [0, w, 0]), add(c, mul(ou, -hh)), add(add(c, mul(ou, -hh * 0.75)), [0, -w, 0]), add(add(c, mul(ou, hh * 0.3)), [0, -w * 0.7, 0])]; };
        tn(Bd); loftA(Bd, Q(10), ring, i => (i === 0 || i === 5 ? TI : MT.GOLD), i => (i === 0 || i === 5 ? 1 : 0.2)); }
      /* the crown's keel: a dark plate along the top of the skull, gold-rimmed */
      HP(1, (u, v) => lerp(-1.5, 2.5, u), (u, v) => PI / 2 + (v * 2 - 1) * 0.26 * (1 - 0.5 * u), (u, v) => 0.12 + 0.1 * sin(PI * u), K(6, 0.05, 0.04), K(4, 0.14, 0.1), 0.16, TI, { rim: MT.goldEdge, inl: true, cr: 0.5, h: (u, v) => 0.08 * (1 - abs(v * 2 - 1)) });
      for (const sg of [1, -1]) hornMesh(Bd, sg, lo);
      cnt('head'); }
    /* the crown's needles, rooted in the skull */
    for (const H of HORNS) { if (H[6] !== lvl) continue; for (const sg of [1, -1]) { const p = skP(H[0], sg > 0 ? H[1] : PI - H[1], -0.12), ce = cos(H[2]), d = [-ce * cos(H[3]), sg * ce * sin(H[3]), sin(H[2])], side = H[1] < 0.95 && H[1] > 0.05 ? 0.72 : 1;   /* (BH-body: the side spikes behind the great horns are short: the horns stand in clear space) */ if (hornHit(p, d, H[4] * side, H[5], sg)) continue;
        needle(Bd, p, d, [sin(H[2]), sg * 0.25, cos(H[2])], H[4] * side, H[5], { nu: lo ? 5 : 14, arch: H[7], tip: H[8], two: !lo, bv: lo ? 0.78 : 0.7 }   /* (in the fight set the upper edges stay dark: at a phone's size a gold line on every spike runs together into brown, and the face is lost in it) */); cnt('horn'); } }
    if (lvl === 0) for (const H of HORNR) for (const sg of [1, -1]) { const p = skP(H[0], sg > 0 ? H[1] : PI - H[1], -0.3), ce = cos(H[2]); needle(Bd, p, [-ce * cos(H[3]), sg * ce * sin(H[3]), sin(H[2])], [sin(H[2]), sg * 0.25, cos(H[2])], H[4] * 0.55, H[5] * 0.8, { nu: lo ? 3 : 8, arch: 0.06, th: 0.12, mF: MT.tailGlow, mE: MT.tailGlow, tone: 0 }); }
    if (lvl === 0) for (const H of HORN2) for (const sg of [1, -1]) { const p = skP(H[0], sg > 0 ? H[1] : PI - H[1], 0.02), ce = cos(H[2]); if (hornHit(p, [-ce * cos(H[3]), sg * ce * sin(H[3]), sin(H[2])], H[4], H[5], sg)) continue; needle(Bd, p, [-ce * cos(H[3]), sg * ce * sin(H[3]), sin(H[2])], [sin(H[2]), sg * 0.5, cos(H[2])], H[4], H[5], { nu: lo ? 3 : 10, arch: 0.07, th: 0.5, mF: H[6] && !lo ? MT.GOLD : TI }); }
    return seal(Bd); }
  function jawMesh(q) { const Bd = mk(q), Q = n => max(4, round(n * q)), lo = q < 0.75, K = (n, b, g) => kn(max(2, round(n * (lo ? 0.6 : 1))), b, lo ? 0 : g);
    const JP = (sg, xf, tf, lf, U, V, th, m, o) => plateS(Bd, (u, v, d) => { const t = tf(u, v); return jw(xf(u, v), sg > 0 ? t : PI - t, lf(u, v) + d); }, U, V, th, m, o);
    /* the jaw's dark body, the mouth's floor */
    Bd.surf((u, v) => jw(lerp(-0.2, 5.6, u), lerp(-0.12, PI + 0.12, v)), Q(24), Q(16), () => MT.tiRecess, { a: () => 0.7 });
    Bd.surf((u, v) => { const x = lerp(0, 5.4, u), S = secH(JSK, x); return [JNX(x), (v * 2 - 1) * S[1] * 0.95, S[2] - 0.12 - 0.16 * (1 - pow(v * 2 - 1, 2))]; }, Q(14), 4, () => MT.gum, { flip: true });
    Bd.surf((u, v) => { const x = lerp(0.8, 4.4, u); return [JNX(x), (v * 2 - 1) * 0.36 * (1 - 0.65 * u), -0.08 + 0.12 * sin(PI * u) - 0.08 * pow(v * 2 - 1, 2)]; }, Q(10), 3, () => MT.gum, {});
    for (const sg of [1, -1]) {
      /* gold flank plates with a dark inset each, the polished lip rail, the hinge's cheek */
      for (let j = 0; j < 5; j++) { const xc = 5.35 - j * 0.98, L = 1.7; if (xc - L < -0.3) continue; JP(sg, (u, v) => xc - L * u, (u, v) => 0.56 + (v - 0.5) * 2 * 0.42 * pow(1 - u, 0.5) * (0.8 + 0.5 * u), (u, v) => 0.05 + 0.2 * u, lo ? [0, 0.14, 0.8, 1] : [0, 0.09, 0.35, 0.65, 0.88, 1], lo ? [0, 0.2, 0.5, 0.8, 1] : [0, 0.12, 0.32, 0.5, 0.68, 0.88, 1], 0.12, TI, { rim: MT.goldEdge, cr: 0.5, h: (u, v) => 0.07 * (1 - abs(v * 2 - 1)), bv: 0.07 }); }
      JP(sg, (u, v) => 1.55 - 1.45 * u, (u, v) => 0.5 + (v - 0.5) * 2 * 0.4 * pow(1 - u, 0.5) * (0.8 + 0.5 * u), (u, v) => 0.05 + 0.16 * u, lo ? [0, 0.14, 0.8, 1] : [0, 0.09, 0.35, 0.65, 0.88, 1], lo ? [0, 0.2, 0.5, 0.8, 1] : [0, 0.12, 0.32, 0.5, 0.68, 0.88, 1], 0.12, TI, { rim: MT.goldEdge, cr: 0.5, h: (u, v) => 0.07 * (1 - abs(v * 2 - 1)), bv: 0.07 });   /* (BH-notes: the jaw's angle, bare before; it turns with the jaw) */
      JP(sg, (u, v) => lerp(-0.1, 5.5, u), (u, v) => lerp(-0.2 + 0.18 * jag(cl((u - 0.012) / 0.976), lo ? 5 : 10), 0.2, v), (u, v) => 0.07 + 0.05 * sin(PI * v), kn(lo ? 10 : 40, 0.012), K(2, 0.18), 0.11, MT.GOLD, { rim: MT.goldEdge, bv: 0.05 });
      /* the lower teeth */
      { const TL = [0.24, 0.36, 0.28, 0.6, 0.34, 0.42, 0.74, 0.36, 0.46, 0.84]; for (let i = 0; i < 10; i++) { const x = 1.75 + i * 0.37 + 0.09 * sin(i * 1.9 + 1), S = secH(JSK, x), l = TL[i] * (lo && TL[i] < 0.34 ? 0 : 1); if (!l) continue; fang(Bd, [JNX(x), sg * (S[1] - 0.2), S[2] - 0.08], norm([0.1 + 0.1 * sin(i * 2.1), sg * (0.08 + 0.06 * cos(i * 1.3)), 1]), l, 0.13 + 0.075 * l, [-1, 0, 0], 0.26 + 0.14 * l, lo); } }
      /* the jaw line's spikes */
      for (let i = 0; i < 3; i++) { const x = 0.5 + i * 1.2, p = jw(x, sg > 0 ? 1.0 : PI - 1.0, 0.05); needle(Bd, p, [-0.86, sg * 0.24, -0.45], [0, sg * 0.4, 1], 1.5 - i * 0.3, 0.22, { nu: lo ? 3 : 5 }); } }
    /* the keel: dark chevrons under the jaw, gold rims; the chin's hooked gold spike and a second behind it */
    for (let i = 0; i < 3; i++) { const x0 = 0.3 + i * 1.5; JP(1, (u, v) => lerp(x0, x0 + 1.9, u) + 0.4 * (1 - abs(v * 2 - 1)) * (u - 0.3), (u, v) => PI / 2 + (v * 2 - 1) * 0.5, (u, v) => 0.05 + 0.1 * (1 - u), K(4, 0.1, 0.07), K(4, 0.12, 0.08), 0.11, TI, { rim: MT.goldEdge, cr: 0.5, inl: true, h: (u, v) => 0.06 * (1 - abs(v * 2 - 1)) }); }
    fin(Bd, [JNX(4.95), 0, -0.2], [0.5, 0, -0.86], 0.95, 0.26, { sec: FEA2, mF: MT.GOLD, mE: MT.goldEdge, th: 0.2, nu: Q(8), bend: 0.3, nrm: [0, 1, 0] }); fin(Bd, [JNX(3.5), 0, -0.6], [-0.6, 0, -0.8], 0.9, 0.22, { dia: true, mF: TI, mE: MT.goldEdge, th: 0.14, nu: Q(5), nrm: [0, 1, 0] });
    fin(Bd, [JNX(5.35), 0, 0.2], [0.5, 0, 0.87], 0.7, 0.2, { dia: true, mF: MT.GOLD, mE: MT.goldEdge, th: 0.14, nu: Q(5), bend: 0.3, nrm: [0, 1, 0] });   /* (the jaw's own point, turned up: it meets the beak) */
    cnt('jaw'); return seal(Bd); }
  /* a free-standing pointed plate in its own plane (a breast plate, a pauldron, a hip guard): p0 its root, a the way it runs, b across it toward its
     scalloped side, n its face's normal (unit, square to each other); L long; o.top(u) / o.bot(u) its two edges' distances from the centre line; o.sw the
     scalloped side's sweep toward the tip; o.cv its curl back along -n; a crease along v = o.cr and ridges o.R [[u, height, half width]] out to its points */
  function wingPlate(Bd, p0, a, b, n, L, o) { const sw = o.sw || 0, cv = o.cv || 0, R = o.R || [], cr = o.cr == null ? 0.3 : o.cr, hc = o.hc == null ? 0.2 : o.hc;
    const F = (u, v, d) => { const y = lerp(-o.top(u), o.bot(u), v), s = u * L + sw * max(0, y), k = d - cv * s * s / L; return [p0[0] + a[0] * s + b[0] * y + n[0] * k, p0[1] + a[1] * s + b[1] * y + n[1] * k, p0[2] + a[2] * s + b[2] * y + n[2] * k]; };
    const h = (u, v) => { let x = hc * (1 - min(1, abs(v - cr) / (v < cr ? cr : 1 - cr))) * (1 - u * u); for (const r of R) x += r[1] * max(0, 1 - abs(u - r[0]) / r[2]) * sstep(cr, 0.96, v); return x; };
    plateS(Bd, F, o.U, o.V, o.th, o.m, { rim: o.rim, cr, inl: o.inl, h, bv: o.bv, under: o.under === undefined ? MT.tiRecess : o.under, tone: o.tone, wall: o.wall }); }
  /* knots with extra ones at a plate's points (each [u, .., half width]) so its scallops are cut cleanly */
  const kpt = (n, b, P) => { const K = []; for (let i = 0; i <= n; i++) K.push(b + (1 - 2 * b) * i / n); for (const p of P) for (const f of [-1, -0.6, -0.25, 0, 0.25, 0.6, 1]) K.push(p[0] + f * p[2]); K.sort((x, y) => x - y); const O = [0]; for (const k of K) if (k > O[O.length - 1] + 0.012 && k < 1 - 0.012) O.push(k); O.push(1); return O; };
  /* a scalloped edge: a base depth, drawn out to a sharp point at each of P ([u, depth, half width]) between concave arcs */
  const scal = (u, P, base) => { const b0 = base(u); let d = b0; for (const p of P) { const x = 1 - abs(u - p[0]) / p[2]; if (x > 0) d = max(d, lerp(b0, p[1], pow(x, 2.3))); } return d; };
  /* a neck vertebra (z up the neck, x its front), after the painting: one broad gold chevron across the front, its point down, lapped over the next one
     below like the belly's; round the sides and back rows of dark pointed scales with thin gold edges, lying back; one needle of the mane standing off
     the spine and a pair beside it, short: the neck's own line stays clear. (BH-head: it was three gold shields and nine long blades a vertebra) */
  const NKR = i => lerp(2.05, 1.18, pow(i / (NNK - 1), 0.8)) * NKW + (i ? 0 : 0.2 * NKW);   // (the vertebrae's radii: broad where it leaves the chest, slender under the skull)
  function neckMesh(q, i) { const Bd = mk(q), Q = n => max(4, round(n * q)), lo = q < 0.75, r = NKR(i), r1 = NKR(min(NNK - 1, i + 1)), K = (n, b, g) => kn(max(2, round(n * (lo ? 0.6 : 1))), b, lo ? 0 : g), H = NKP * 1.12 /* (its plates a little taller than its pitch: they lap further, they are not squashed) */, tent = v => 1 - abs(v * 2 - 1);
    const RR = z => lerp(r, r1, cl(z / H * 0.5 + 0.5)), F = (z, a, k) => { const rr = RR(z) + k; return [rr * cos(a), rr * 0.94 * sin(a), z]; };
    Bd.tube([0, 0, -0.72 * H], [0, 0, 0.72 * H], r * 0.96, r1 * 0.96, MT.tiRecess, { seg: Q(14), cap0: 'flat', cap1: 'flat' });
    plateS(Bd, (u, v, d) => { const a = (v * 2 - 1) * 0.98 * (1 - 0.1 * u), z = lerp(0.62, -0.24, u) * H - 0.86 * H * tent(v); return F(z, a, 0.06 + 0.34 * u + d); }, lo ? [0, 0.08, 0.84, 1] : [0, 0.05, 0.3, 0.6, 0.86, 1], lo ? [0, 0.05, 0.5, 0.95, 1] : [0, 0.03, 0.07, 0.28, 0.5, 0.72, 0.93, 0.97, 1], 0.3, MT.goldEdge, { rim: MT.goldEdge, wall: MT.tiRecess, cr: 0.5, bv: 0.13, h: (u, v) => 0.1 * tent(v) });
    { const vs = lo ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]; surfK(Bd, (u, v) => F(lerp(0.98, 0.56, u) * H - 0.86 * H * tent(v), (v * 2 - 1) * 0.95, 0.1), [0, 1], vs, SEAM, { e: () => 1, flip: true }); }   /* (the bright line of the V in the recess between two of them) */
    const nr = 4; for (let row = 0; row < 2; row++) for (const sg of [1, -1]) for (let j = 0; j < nr; j++) { const a = 1.12 + (j + (row ? 0.5 : 0)) * 0.6; if (a > PI + 0.05) continue; if (row === 0 && j === nr - 1 && a > PI - 0.1 && sg < 0) continue;
      scaleH(Bd, F, (row ? -0.06 : 0.44) * H, sg * a, 1.0 * H, 0.42, 0.04, 0.3 + 0.12 * (j > 1 ? 1 : 0), 0.1, lo); }
    { const up = [-0.5, 0, 0.85], L = lerp(2.7, 4.6, i / (NNK - 1)); needle(Bd, [-r * 0.86, 0, 0.1 * H], [-0.66, 0, -0.75], up, L, 0.42, { nu: lo ? 4 : 9, arch: 0.1 });
      for (const sg of [1, -1]) needle(Bd, [-r * 0.6, sg * r * 0.68, -0.15 * H], [-0.56, sg * 0.42, -0.72], [-0.5, sg * 0.3, 0.8], L * 0.86, 0.38, { nu: lo ? 4 : 9, arch: 0.1 }); }
    cnt('vertebra'); return seal(Bd); }
  /* a throat plate (z up the neck, x its front): a slim polished chevron, inlaid down the middle of the gold between two vertebrae's; it slides over the one below */
  function throatMesh(q, i) { const Bd = mk(q), lo = q < 0.75, r = NKR(i + 1.3), K = (n, b, g) => kn(max(2, round(n * (lo ? 0.6 : 1))), b, lo ? 0 : g), tent = v => 1 - abs(v * 2 - 1);
    plateS(Bd, (u, v, d) => { const a = (v * 2 - 1) * 0.42, rr = r + 0.4 + d + 0.1 * u, z = (lerp(0.36, 0.1, u) - 0.4 * tent(v)) * NKP; return [rr * cos(a), rr * 0.94 * sin(a), z]; }, K(3, 0.08, 0), lo ? [0, 0.1, 0.5, 0.9, 1] : [0, 0.08, 0.28, 0.5, 0.72, 0.92, 1], 0.1, MT.goldEdge, { rim: MT.goldEdge, cr: 0.5, h: (u, v) => 0.08 * tent(v), wall: TI });
    cnt('throatPlate'); return seal(Bd); }
  /* the torso's three parts. Chest sections [z, half width, front x, back x] */
  const CSEC = [[-2.9, 3.15, 1.85, -1.95], [-1.6, 3.75, 2.3, -2.4], [0, 4.25, 2.6, -2.75], [1.6, 4.45, 2.4, -2.85], [2.8, 3.4, 1.8, -2.4], [3.9, 1.7, 1.2, -1.6]];
  const ASEC = [[-3.9, 2.45, 1.55, -1.7], [-2.6, 2.6, 1.6, -1.65], [-1.2, 2.85, 1.75, -1.8], [0.3, 3.15, 1.9, -1.95]];   // (BH-body: one long taper from the chest to the hips: it was drawn in at the waist)
  const PSEC = [[-4.4, 0.9, 0.9, -1.5], [-3.2, 1.75, 1.45, -1.9], [-1.6, 2.45, 1.7, -2.0], [0.2, 2.45, 1.6, -1.75]];
  /* (BH-body) THE BELLY'S CHEVRONS: gold, nested, a dark line between each and the next, one long V from under the star down between the thighs. One of
     them: zc its middle's upper edge, h its height, w its half width (across, not round), its arms rising by `rise` to their ends */
  const phOf = (T, z, y) => { const q = min(1, pow(abs(y) / secOf(T, z)[1], 1.35)); return (y < 0 ? -1 : 1) * atan2(q, sqrt(max(0, 1 - q * q))); };
  const vW = (T, z) => (T === CSEC ? lerp(3.1, 3.6, cl((z + 2.9) / 3)) : T === ASEC ? lerp(2.05, 3.0, cl((z + 3.9) / 4.2)) : lerp(0.55, 2.0, cl((z + 4.4) / 4.4)));   // the V's half width at a height of each part
  function chevron(Bd, T, zc, h, w, rise, lift, lo) { const tent = v => 1 - abs(v * 2 - 1);
    plateS(Bd, (u, v, d) => { const s = v * 2 - 1, z = zc + rise * abs(s) - h * u, l = lift + 0.1 * u; return torsoPt(T, z, phOf(T, z, s * w * (1 - 0.1 * u)), l + d); }, lo ? [0, 0.16, 0.84, 1] : kn(3, 0.1, 0.07), lo ? [0, 0.05, 0.27, 0.5, 0.73, 0.95, 1] : kn(10, 0.03, 0.03), 0.17, MT.GOLD, { rim: MT.goldEdge, wall: TI, cr: 0.5, inl: !lo, bv: 0.08, h: (u, v) => 0.13 * tent(v) + 0.06 * sin(PI * u) }); cnt('bellyPlate'); }
  const torsoPt = (T, z, ph, k) => { const S = secOf(T, z), xc = (S[2] + S[3]) / 2, hx = (S[2] - S[3]) / 2, c = cos(ph), s = sin(ph); return [xc + (hx + (k || 0)) * se(c, 2.7), (S[1] + (k || 0)) * se(s, 2.7), z]; };
  const COREX = 0.42, CORER = 0.94;   // the core's place before the star's plane, its radius (the shader has both)
  const STLOW = 0.76;   // (BH-body: the star's lower point and its frame's, drawn up by this much, so the belly's V shows from right under it)
  const STARP = F64([2.25 * BK, 0, 0]), STK = 1.62;   // the Star Core in the chest's frame; its size (the socket, the petals and the ring scale with it)
  const ast = a => pow(pow(abs(cos(a)), 0.62) + pow(abs(sin(a)), 0.62) + 1e-6, -1 / 0.62);   /* (a concave four-pointed star: 1 on the axes, 0.33 on the diagonals) */
  function chestMesh(q) { const Bd = mk(q), Q = n => max(4, round(n * q)), lo = q < 0.75, P = (z, ph, k) => torsoPt(CSEC, z, ph, k), K = (n, b, g) => kn(max(2, round(n * (lo ? 0.6 : 1))), b, lo ? 0 : g), tent = v => 1 - abs(v * 2 - 1);
    const CP = (zf, pf, lf, U, V, th, m, o) => plateS(Bd, (u, v, d) => P(zf(u, v), pf(u, v), lf(u, v) + d), U, V, th, m, o);
    Bd.surf((u, v) => { const p = P(lerp(-2.9, 3.9, u), v * TAU); if (p[0] > 0) p[0] -= 1.5 * exp(-(p[1] * p[1] + p[2] * p[2]) / (2.7 * STK * STK)); return p; }, Q(20), Q(36), () => MT.tiRecess, { a: () => 0.7 });   /* (dented where the Star Core's socket sits) */
    /* THE STAR CORE'S SOCKET: a deep four-pointed gold frame cut in sixteen flat facets (a ridge down each point, a valley on each diagonal): the outer slope,
       the polished inner bevel, a dark wall, the lens at its floor (BH-body: its lower point drawn up: the belly's first chevron starts right under it) */
    { const lay = [[2.62, 1.8, MT.GOLD, 0.3], [3.25, 1.6, MT.GOLD, 0.3], [2.76, 1.37, MT.goldEdge, 1], [2.3, 1.3, MT.tiRecess, 0], [1.9, 1.2, MT.starLens, 0], [1.75, 0.001, MT.starLens, 0]], ns = Q(7);
      const sp = (L, a, o) => { const dn = o ? 1 - 0.16 * max(0, -cos(a)) * pow(abs(cos(a)), 3) : 1, r = L[1] * STK * (0.27 + ast(a) * dn); return [L[0] - 0.14 * (1 - ast(a)) * (o ? 1 : 0.4), 1.02 * r * sin(a), 1.45 * r * cos(a) * (cos(a) < 0 ? STLOW : 1)]; };
      tn(Bd, 2); for (let j = 0; j < lay.length - 1; j++) { const A = lay[j], Bq = lay[j + 1]; for (let k = 0; k < 8; k++) Bd.surf((u, v) => sp(v ? Bq : A, (k + u) * PI / 4, (v ? j + 1 : j) <= 1), ns, 1, () => Bq[2], { e: (u, v) => (j === 0 ? (v ? 0.95 : 0.3) : j === 1 ? 1 : 0.1), a: () => (j > 2 ? 0.5 : 1) }); } }
    for (const sg of [1, -1]) {
      /* (BH-body, after the artwork: no great breast plates, no feather fans) a small swept collar plate a side of the star; the chest's hide; and three short
         rows of swept scales over the shoulder's cap, so the muscle under them reads */
      { const a = norm([-0.2, sg * 0.76, 0.62]), n0 = [1, sg * 0.28, 0.12], k0 = dot(n0, a), n = norm([n0[0] - a[0] * k0, n0[1] - a[1] * k0, n0[2] - a[2] * k0]), b = mul(cross(a, n), sg), p0 = add(P(1.9, sg * 0.42, 0.35), mul(n, 0.1)), PT = [[0.42, 1.3, 0.2]];
        wingPlate(Bd, p0, a, b, n, 4.6, { top: u => (0.5 * pow(sin(PI * min(1, u * 1.15)), 0.7) + 0.25 * (1 - u)) * pow(max(0, 1 - pow(u, 3)), 0.8), bot: u => scal(u, PT, x => 0.6 * pow(1 - x, 0.6) + 0.2) * pow(max(0, 1 - pow(u, 2.6)), 0.8), sw: 0.42, cv: 0.2, cr: 0.3, hc: 0.16, R: [[0.42, 0.08, 0.1]], U: kpt(lo ? 6 : 12, 0.03, PT), V: lo ? [0, 0.1, 0.32, 0.9, 1] : [0, 0.07, 0.15, 0.32, 0.6, 0.86, 0.93, 1], th: 0.24, bv: 0.09, m: MT.GOLD, rim: MT.goldEdge, inl: !lo }); cnt('breastPlate');
        for (let r = 0; r < 3; r++) { const nf = lo ? 3 : 5; for (let j = 0; j < nf; j++) { const f = (j + 0.5 * (r & 1)) / nf, rt = [lerp(1.3, -1.5, f) + 0.1 * r, sg * (3.2 + 0.75 * r + 0.5 * sin(PI * f)), 3.5 - 0.75 * r - 0.5 * f], d = norm([-0.45 - 0.35 * f, sg * (0.8 + 0.1 * r), 0.22 - 0.2 * r]);
            fin(Bd, rt, d, 2.1 - 0.15 * r, 0.6, { sec: FEA, mF: TI, mE: MT.goldEdge, mS: TI, nu: Q(5), bend: 0.22, th: 0.16, nrm: [0.45, sg * 0.25, 0.85], lead: [0.8, 0, 0] }); } } }
      coat(Bd, (z, a, d) => P(z, a, d), 3.5, -2.9, lo ? 4 : 7, lo ? 12 : 20, lo, { lift: 0.26, rg: lo ? 0.07 : 0.14, gap: (z, a) => a * sg < 0 || abs(a) > 2.05 || abs(a) < phOf(CSEC, z, 3.4) - 0.25 });
      if (sg > 0) chevron(Bd, CSEC, -2.0, 1.3, 3.35, 2.45, 0.16, lo);
      /* the shoulder: a pauldron shell over the main wing's mount (gold rim, an engraved line), the upper wing's socket on the back, the collar's chevrons */
      plateS(Bd, (u, v, d) => { const a = lerp(-0.9, 1.5, u), b = lerp(-1.25, 1.25, v), r = 2.2 + d; return [-1.9 + r * sin(b) * 0.85 + 0.5, sg * (5.0 + r * cos(b) * cos(a) * 0.62 - 0.3), 0.4 + r * cos(b) * sin(a) * 0.9 + 0.3]; }, K(7, 0.04, 0.04), K(7, 0.04, 0.04), 0.22, TI, { rim: MT.goldEdge, inl: true, under: MT.tiRecess });
      for (let j = 0; j < (lo ? 2 : 3); j++) fin(Bd, [-1.7 - 0.3 * j, sg * (5.0 + 0.5 * j), 2.0 - 0.45 * j], norm([-0.6, sg * 0.75, 0.3 - 0.22 * j]), 2.3 - 0.3 * j, 0.55, { sec: FEA, mF: TI, mE: j === 1 ? MT.goldEdge : TI, mS: TI, nu: Q(6), bend: 0.2, th: 0.18, nrm: [0.9, sg * 0.3, 0.3], lead: [0, 0, 1] });   /* (blades swept out over the pauldron) */
      Bd.ell([-2.6, sg * 1.9, 3.2], [0.9, 1.0, 1.0], TI, { seg: Q(12), rings: Q(8) });
      for (let i = 0; i < 3; i++) CP((u, v) => lerp(4.3, 3.0, u) - 0.5 * tent(v) * u + 0.2 * i * 0, (u, v) => sg * (0.34 + i * 0.66 + (v * 2 - 1) * 0.36), (u, v) => 0.2 + 0.2 * u, K(3, 0.06, 0.06), K(4, 0.07, 0.07), 0.14, i === 1 ? MT.GOLD : TI, { rim: MT.goldEdge, cr: 0.5, inl: true, h: (u, v) => 0.07 * tent(v) });
      /* the back: the dorsal plates, the tendrils' two upper ports a side (scarlet seams) */
      for (let i = 0; i < 3; i++) CP((u, v) => lerp(3.4 - i * 1.9, 1.1 - i * 1.9, u) - 0.5 * v * u, (u, v) => sg * lerp(PI - 0.1, PI - 1.15, v), (u, v) => 0.12 + 0.14 * u, K(4, 0.05, 0.05), K(4, 0.05, 0.05), 0.15, TI, { rim: i === 1 ? MT.goldEdge : TI, inl: true });
      for (const T of [TEN[0], TEN[1]]) { Bd.push([-1, 0, 0], [0, sg, 0], [0, 0, 1], [T.r[0] / BK + 0.25, sg * T.r[1] / BK, T.r[2]]); Bd.torX([0, 0, 0], 0.55, 0.16, MT.GOLD, { seg: Q(12), rseg: 5 }); Bd.ell([0.02, 0, 0], [0.1, 0.44, 0.44], MT.tailGlow, { seg: Q(10), rings: 4 }); Bd.pop(); } }
    /* the spine's blades */
    for (let i = 0; i < 4; i++) { const z = 3.0 - i * 1.5; fin(Bd, [secOf(CSEC, z)[3] - 0.1, 0, z], [-0.72, 0, -0.69], 3.0 - 0.3 * i, 0.6, { sec: FEA, mF: TI, mE: MT.goldEdge, mS: TI, nu: Q(6), bend: 0.2, th: 0.2, nrm: [0, 1, 0], lead: [0, 0, 1] }); }
    cnt('chest'); return lo ? softN(seal(Bd), 0.5, 0.3) : seal(Bd); }
  function abdomenMesh(q) { const Bd = mk(q), Q = n => max(4, round(n * q)), lo = q < 0.75, P = (z, ph, k) => torsoPt(ASEC, z, ph, k), K = (n, b, g) => kn(max(2, round(n * (lo ? 0.6 : 1))), b, lo ? 0 : g), tent = v => 1 - abs(v * 2 - 1);
    const CP = (zf, pf, lf, U, V, th, m, o) => plateS(Bd, (u, v, d) => P(max(-3.88, zf(u, v)), pf(u, v), lf(u, v) + d), U, V, th, m, o);
    Bd.surf((u, v) => P(lerp(-3.9, 0.3, u), v * TAU), Q(8), Q(22), () => MT.tiRecess, { a: () => 0.7 });
    /* the belly's chevrons, stacked and overlapping (gold, a crease down each, dark between); the spine's blades */
    for (let i = 0; i < 3; i++) { const z = -0.75 - 1.3 * i, w = vW(ASEC, z + 0.6); chevron(Bd, ASEC, z, 1.28, w, 0.74 * w, 0.14, lo); }
    /* the flanks and the back: the hide's scales up to the V's edge */
    coat(Bd, (z, a, d) => P(z, a, d), 0.3, -3.95, lo ? 3 : 5, lo ? 10 : 17, lo, { lift: 0.24, rg: lo ? 0.06 : 0.12, gap: (z, a) => abs(a) < phOf(ASEC, z, vW(ASEC, z)) - 0.12 });
    for (const sg of [1, -1]) {
      { const T = TEN[2]; Bd.push([-1, 0, 0], [0, sg, 0], [0, 0, 1], [T.r[0] / BK + 0.5, sg * T.r[1] / BK, T.r[2]]); Bd.torX([0, 0, 0], 0.5, 0.15, MT.GOLD, { seg: Q(12), rseg: 5 }); Bd.ell([0.02, 0, 0], [0.1, 0.4, 0.4], MT.tailGlow, { seg: Q(10), rings: 4 }); Bd.pop(); } }
    for (let i = 0; i < 3; i++) fin(Bd, [secOf(ASEC, -0.4 - i * 1.2)[3] - 0.05, 0, -0.4 - i * 1.2], [-0.75, 0, -0.66], 2.2, 0.5, { sec: FEA, mF: TI, mE: MT.goldEdge, mS: TI, nu: Q(5), bend: 0.2, th: 0.18, nrm: [0, 1, 0], lead: [0, 0, 1] });
    cnt('abdomen'); return lo ? softN(seal(Bd), 0.55, 0.35) : seal(Bd); }
  /* (BH-body) THE PELVIS: the structure that joins the torso, the legs and the tail. The dark shell closed underneath; a gold girdle round the waist
     (studded at full detail); the belly's narrow dark chevrons (gold edges) carried on down to a hanging groin plate, scaled flanks; a keel plate under the body from
     the loin to the tail; the haunches under two flaring guard lames each side (a dark one, the creased gold one); two sacral plates and the spine's
     blades down the back; the tail's root in a dark ball boot inside a stepped gold collar with a lit seam, a gold strut to it from each flank */
  function pelvisMesh(q) { const Bd = mk(q), Q = n => max(4, round(n * q)), lo = q < 0.75, P = (z, ph, k) => torsoPt(PSEC, z, ph, k), K = (n, b, g) => kn(max(2, round(n * (lo ? 0.6 : 1))), b, lo ? 0 : g), tent = v => 1 - abs(v * 2 - 1);
    const W3 = v => [v[0] / BK, v[1] / BK, v[2]];   // (a point or an axis of the pelvis' own frame, in this mesh's: it is put BK wider across z, and a socket must come out round)
    const CP = (zf, pf, lf, U, V, th, m, o) => plateS(Bd, (u, v, d) => P(max(-4.38, zf(u, v)), pf(u, v), lf(u, v) + d), U, V, th, m, o);
    Bd.surf((u, v) => P(lerp(-4.4, 0.2, u), v * TAU), Q(10), Q(24), () => MT.tiRecess, { a: () => 0.7 });
    Bd.ell([-0.3, 0, -4.38], [1.22, 1.22, 0.62], MT.tiRecess, { seg: Q(16), rings: Q(8), th0: PI / 2, th1: PI });
    /* the belly's V carried on from the abdomen, narrowing to the groin plate that hangs at its point; scales over the flanks and the back */
    for (let i = 0; i < 3; i++) { const z = -1.05 - 1.2 * i, w = vW(PSEC, z + 0.5); chevron(Bd, PSEC, z, 1.19, w, 0.78 * w, 0.16, lo); }
    coat(Bd, (z, a, d) => P(max(-4.38, z), a, d), 0.25, -4.3, lo ? 3 : 5, lo ? 10 : 17, lo, { lift: 0.24, rg: lo ? 0.06 : 0.12, gap: (z, a) => abs(a) < phOf(PSEC, z, vW(PSEC, z)) - 0.12 });
    plateS(Bd, (u, v, d) => { const w = 0.5 * (1 - pow(u, 1.5)) + 0.02, s = v * 2 - 1; return [lerp(1.42, 1.0, u * u) + 0.1 * (1 - s * s) + d, s * w, -3.7 - 2.2 * u + 0.25 * abs(s) * (1 - u)]; }, K(5, 0.05, 0.05), K(4, 0.08, 0.07), 0.15, MT.GOLD, { rim: MT.goldEdge, cr: 0.5, inl: true, h: (u, v) => 0.1 * tent(v) * (1 - u), under: MT.tiRecess });
    /* the keel under the body, from the loin back to the tail's collar */
    plateS(Bd, (u, v, d) => { const s = v * 2 - 1; return [lerp(1.0, -0.75, u), s * (0.74 - 0.2 * u), -4.56 - 0.42 * sin(PI * (0.15 + 0.7 * u)) + 0.22 * s * s - d]; }, K(4, 0.06, 0.05), K(4, 0.08, 0.07), 0.14, TI, { rim: MT.goldEdge, cr: 0.5, inl: true, h: (u, v) => 0.08 * tent(v) });
    for (const sg of [1, -1]) {
      /* the lower pair's mount, the fourth tendril's port */
      Bd.push([1, 0, 0], [0, sg, 0], [0, 0, 1], [WING[2].m[0] / BK, sg * WING[2].m[1] / BK, WING[2].m[2]]); Bd.torX([0, 0, 0], 0.95, 0.3, MT.GOLD, { seg: Q(16), rseg: Q(6) }); Bd.pop();
      { const T = TEN[3]; Bd.push([-1, 0, 0], [0, sg, 0], [0, 0, 1], [T.r[0] / BK + 0.45, sg * T.r[1] / BK, T.r[2]]); Bd.torX([0, 0, 0], 0.46, 0.14, MT.GOLD, { seg: Q(12), rseg: 5 }); Bd.ell([0.02, 0, 0], [0.1, 0.36, 0.36], MT.tailGlow, { seg: Q(10), rings: 4 }); Bd.pop(); }
      /* a gold strut from the flank down to the tail's collar */
      Bd.tube([-1.55, sg * 1.75, -2.5], [-1.75, sg * 1.2, -3.9], 0.2, 0.15, MT.GOLD, { seg: Q(8), cap0: 'round', cap1: 'round' }); }
    /* the back: two sacral plates lapping down to the tail's root, the spine's blades between */
    for (let i = 0; i < 2; i++) CP((u, v) => 0.15 - 1.5 * i - 1.9 * u - 0.5 * tent(v) * u, (u, v) => PI + (v * 2 - 1) * (0.8 - 0.1 * i), (u, v) => 0.12 + 0.1 * u, K(4, 0.05, 0.05), K(4, 0.05, 0.05), 0.15, TI, { rim: MT.goldEdge, cr: 0.5, inl: true, h: (u, v) => 0.07 * tent(v) });
    for (let i = 0; i < 2; i++) fin(Bd, [secOf(PSEC, -0.6 - i * 1.3)[3] - 0.05, 0, -0.6 - i * 1.3], [-0.75, 0, -0.66], 2.0, 0.46, { sec: FEA, mF: TI, mE: MT.goldEdge, mS: TI, nu: Q(5), bend: 0.2, th: 0.18, nrm: [0, 1, 0], lead: [0, 0, 1] });
    /* the tail's root: a dark ball boot the first link turns in, a stepped gold collar round it (its axis the tail's mean way: down and back), a lit seam */
    { const T0 = [-1.3 * BK, 0, -3.66], ax = norm([-0.42, 0, -0.9]), ay = [0, 1, 0], az = cross(ax, ay), G = MT.GOLD;
      Bd.ell(W3(T0), [1.8 / BK, 1.8 / BK, 1.8], MT.tiRecess, { seg: Q(16), rings: Q(10) });
      const pf = lo ? [[-0.9, 1.7, TI, 0.3], [-0.45, 2.22, TI, 0.9], [0, 2.3, TI, 0.9], [0, 2.3, G, 0.9], [0.32, 2.26, G, 0.9], [0.48, 2.04, G, 0.9], [0.48, 2.04, SEAM, 0], [0.2, 1.86, SEAM, 0]]
        : [[-0.9, 1.7, TI, 0.3], [-0.5, 2.2, TI, 0.9], [-0.12, 2.3, TI, 0.9], [-0.12, 2.2, TI, 0.3], [0, 2.2, TI, 0.3], [0, 2.2, G, 0.3], [0, 2.32, G, 0.9], [0.32, 2.28, G, 0.9], [0.48, 2.06, G, 0.9], [0.48, 2.06, SEAM, 0], [0.56, 1.96, SEAM, 0], [0.56, 1.96, MT.tiRecess, 0], [0.15, 1.84, MT.tiRecess, 0]];
      Bd.push(W3(ax), W3(ay), W3(az), W3(add(T0, mul(ax, -0.25)))); tn(Bd, 4); Bd.lathe(pf, TI, { seg: 28, edge: j => pf[j][3] }); Bd.pop(); }
    cnt('pelvis'); return lo ? softN(seal(Bd), 0.55, 0.4) : seal(Bd); }
  /* the Star Core: a faceted four-pointed star (two long points up and down, two across, a raised centre), flat facets with frosted edges */
  function starMesh(q) { const Bd = mk(1), R = [2.2 * STK, 1.42 * STK], r0 = 0.31 * STK, h = 0.56;
    for (let k = 0; k < 4; k++) { const a = k * PI / 2, a1 = a + PI / 4, a0 = a - PI / 4, T = [0, sin(a) * R[k & 1], cos(a) * R[k & 1]], N1 = [0, sin(a1) * r0, cos(a1) * r0], N0 = [0, sin(a0) * r0, cos(a0) * r0], C = [h, 0, 0], Cb = [-h * 0.7, 0, 0], M = [h * 0.42, sin(a) * r0 * 1.25, cos(a) * r0 * 1.25];
      Bd.facet([C, N0, M], STAR); Bd.facet([C, M, N1], STAR); Bd.facet([M, N0, T], STAR); Bd.facet([M, T, N1], STAR); Bd.facet([Cb, T, N0], STAR); Bd.facet([Cb, N1, T], STAR); cnt('starPoint'); }
    void q; cnt('star'); const m = Bd.done(); m.oc = null; return m; }
  /* (BH-body, the user: 'a pulsing, glowing energy source at the centre') THE CORE: a small dense orb of plasma at the star's heart (its depth, its turning
     layers and its pulse are the shader's: MT.core, 2505.3); the crystal star's four points are the light that leaves it */
  function coreMesh(q) { const Bd = mk(1), lo = q < 0.75; Bd.ell([COREX, 0, 0], [CORER, CORER, CORER], MT.core, { seg: lo ? 14 : 28, rings: lo ? 9 : 18 }); cnt('core'); const m = Bd.done(); m.oc = null; return m; }
  /* one of the socket's four petals: a gold-rimmed plate between two of the star's points; it slides out along its diagonal as the socket opens */
  function petalMesh(q) { const Bd = mk(q), Q = n => max(3, round(n * q)), lo = q < 0.75;
    plateS(Bd, (u, v, d) => { const r = lerp(1.18, 2.0, u) * STK, a = PI / 4 + (v * 2 - 1) * lerp(0.6, 0.32, u); return [0.42 + d - 0.16 * u, r * sin(a), r * cos(a)]; }, kn(lo ? 2 : 4, 0.07, lo ? 0 : 0.06), kn(lo ? 2 : 6, 0.05, lo ? 0 : 0.05), 0.18, MT.GOLD, { rim: MT.goldEdge, inl: !lo, cr: 0.5, h: (u, v) => 0.08 * (1 - abs(v * 2 - 1)) });
    fin(Bd, [0.5, 1.25 * STK * 0.707, 1.25 * STK * 0.707], [0.1, 0.707, 0.707], 1.5 * STK, 0.42, { sec: FEA2, mF: TI, mE: MT.goldEdge, nu: Q(5), nrm: [1, 0, 0], th: 0.14 });
    return seal(Bd); }
  function starRingMesh(q) { const Bd = mk(q); Bd.torX([-0.2, 0, 0], 0.5 * STK, 0.05, MT.ring, { seg: max(12, round(40 * q)), rseg: 5 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; Bd.box([-0.2, sin(a) * 0.5 * STK, cos(a) * 0.5 * STK], [0.05, 0.06, 0.06], 0.02, MT.GOLD); } return seal(Bd); }
  /* the form's extra chest blades (gold pauldron fins): lvl 1 a pair, lvl 2 a taller pair */
  function chestExtraMesh(q, lvl) { const Bd = mk(q), Q = n => max(4, round(n * q));
    for (const sg of [1, -1]) { if (lvl === 1) { fin(Bd, [-0.9, sg * 4.3, 2.3], [-0.5, sg * 0.75, 0.4], 2.3, 0.5, { sec: FEA, mF: MT.GOLD, mE: MT.goldEdge, mS: MT.goldEdge, nu: Q(7), th: 0.22, nrm: [1, sg * 0.2, 0], lead: [0, 0, -1] }); fin(Bd, [-1.4, sg * 4.6, 1.5], [-0.5, sg * 0.85, 0.15], 2.0, 0.5, { sec: FEA, mF: TI, mE: MT.goldEdge, mS: TI, nu: Q(6), th: 0.2, nrm: [1, sg * 0.2, 0], lead: [0, 0, -1] }); }
      else { fin(Bd, [-1.1, sg * 3.6, 3.0], [-0.55, sg * 0.55, 0.6], 2.9, 0.55, { sec: FEA, mF: MT.GOLD, mE: MT.goldEdge, mS: MT.goldEdge, nu: Q(8), th: 0.24, nrm: [1, sg * 0.2, 0], lead: [0, 0, -1] }); fin(Bd, [1.5, sg * 2.2, 2.5], [0.35, sg * 0.5, 0.8], 2.4, 0.5, { sec: FEA2, mF: MT.GOLD, mE: MT.goldEdge, nu: Q(6), th: 0.18, nrm: [0.3, sg, 0] }); } cnt('chestFin'); }
    return seal(Bd); }
  /* ---- (BH-body) sculpting tools for the limbs' ends ---- */
  /* ONE POINTED SCALE on a surface F(z, a, lift): its root's middle at z0 (it runs toward -z), a0 round the limb, ln long, hw its half width (rad), l0 / l1
     its lift at the root and the point, rg its ridge. A solid domed plate: two faces that meet in the ridge and fall to the free edges. The material
     (MT.scale) shades it from its dark root through steel to a thin gold rim by the edge value; the shade under the scale above is baked in the third attribute */
  const SCW = u => (u < 0.5 ? 0.86 + 0.28 * u : pow(max(0, 1 - (u - 0.5) * 2), 0.62));
  function scaleS(Bd, F, z0, a0, ln, hw, l0, l1, rg, lo, sk) { sk = sk || 0; const nu = lo ? 2 : 4, nv = lo ? 1 : 2, U = lo ? [0, 0.52, 1] : [0, 0.28, 0.56, 0.82, 1], uu = u => U[round(u * nu)], base = u => lerp(l0, l1, u);
    tn(Bd); for (const sg of [1, -1]) Bd.surf((u, v) => { const x = uu(u); return F(z0 - ln * x, a0 + sg * v * hw * SCW(x) + sk * x, base(x) + rg * (1 - v * v) * (1 - 0.7 * x) - 0.03 * v); }, nu, nv, () => MT.scale, { e: (u, v) => { const x = uu(u); return max(x * x * 0.62, v * (0.35 + 0.65 * min(1, x * 1.9)), x > 0.99 ? 1 : 0); }, a: u => lerp(0.42, 1, min(1, uu(u) * 1.7)), flip: sg < 0 }); }
  /* a coat of them: rows from z0 to z1, nr round (each row turned half a scale), gap(row, a) true where none is to sit */
  function coat(Bd, F, z0, z1, rows, nr, lo, o) { o = o || {}; const pa = TAU / nr, Z = i => lerp(z0, z1, pow(i / (rows + 0.6), o.grow || 1));   /* (o.grow under 1: large scales first, smaller toward the end) */
    for (let i = 0; i < rows; i++) for (let j = 0; j < nr; j++) { const a = (j + (i & 1 ? 0.5 : 0)) * pa, z = Z(i); if (o.gap && o.gap(z, a > PI ? a - TAU : a)) continue; const j1 = hash(i * 7.3 + j * 3.1), j2 = hash(i * 2.7 + j * 9.7 + 4), aw = a > PI ? a - TAU : a, ln = (z - Z(i + 1)) * (1.5 + 0.55 * j1) * (o.len ? o.len(z, aw) : 1); scaleS(Bd, F, z + 0.12 * ln * (j2 - 0.5), a + 0.12 * pa * (j1 - 0.5), ln, pa * (0.54 + 0.12 * j2), 0.03, 0.03 + (o.lift || 0.17) * (0.8 + 0.4 * j2), o.rg || 0.13, lo, pa * 0.42 * (j2 - 0.5)); } }   /* (no two quite alike: length, width, lift, and a little askew) */
  /* the fight set's scales are shaded by the body under them, not each by its own two flat halves (at a phone's size those read as light and dark patches):
     their normals are turned most of the way to the limb's (axis z) or the trunk's */
  function softN(m, kx, ky) { const P = m.pos, N = m.nrm, A = m.att; for (let v = 0, i = 0; v < m.nv; v++, i += 3) { if (abs(A[i] - MT.scale) > 0.05) continue; let x = P[i] * (kx || 1), y = P[i + 1] * (ky || 1); const l = hypot(x, y) || 1; x /= l; y /= l; const k = 0.78, a = N[i] * (1 - k) + x * k, b = N[i + 1] * (1 - k) + y * k, c = N[i + 2] * (1 - 0.45), q = hypot(a, b, c) || 1; N[i] = a / q; N[i + 1] = b / q; N[i + 2] = c / q; } return m; }
  /* a solid round a centre line built of smooth arcs that meet in hard creases: F(u, ph) a point (u along it, ph round its section); cuts the crease
     angles (ascending: the last arc closes on the first); nu cells along, nv cells round each arc (a number or f(k)), m its material (or f(k)) */
  function arcs(Bd, nu, F, cuts, nv, m, e) { const n = cuts.length, cen = [0, 0, 0]; for (let i = 0; i < 8; i++) { const p = F(0.5, i / 8 * TAU); cen[0] += p[0] / 8; cen[1] += p[1] / 8; cen[2] += p[2] / 8; }
    for (let k = 0; k < n; k++) { const a0 = cuts[k], a1 = k + 1 < n ? cuts[k + 1] : cuts[0] + TAU, P = (u, v) => F(u, lerp(a0, a1, v)), mm = typeof m === 'function' ? m(k) : m;
      const fl = dot(cross(sub(P(0.55, 0.5), P(0.45, 0.5)), sub(P(0.5, 0.55), P(0.5, 0.45))), sub(P(0.5, 0.5), cen)) < 0;
      Bd.surf(P, nu, typeof nv === 'function' ? nv(k) : nv, () => mm, { e: e ? (u, v) => e(k, u, v) : undefined, flip: fl }); } }
  /* a talon: from p it leaves along d and hooks toward c (unit vectors, square to each other) through `turn` radians over its length L (a circle's arc);
     r its root's half height. Two smooth cheeks that meet in a ridge along the outer curve and in a cutting edge inside it, tapering to a sharp point */
  function talon(Bd, p, d, c, L, r, turn, nu, nv, m) { const s = cross(d, c), k = L / turn;
    arcs(Bd, nu, (u, ph) => { const t = u * 0.994, a = turn * t, ca = cos(a), sa = sin(a), w = r * pow(1 - t, 0.8) * (1 + 0.16 * sin(PI * min(1, t * 2.4))) + 0.003;
      const cp = cos(ph), sp = sin(ph), nn = -cp * (cp > 0 ? 1 : 0.8) * w, ss = 0.56 * sign(sp) * pow(abs(sp), cp > 0 ? 1.12 : 1.45) * w, nx = c[0] * ca - d[0] * sa, ny = c[1] * ca - d[1] * sa, nz = c[2] * ca - d[2] * sa;
      return [p[0] + (d[0] * sa + c[0] * (1 - ca)) * k + nx * nn + s[0] * ss, p[1] + (d[1] * sa + c[1] * (1 - ca)) * k + ny * nn + s[1] * ss, p[2] + (d[2] * sa + c[2] * (1 - ca)) * k + nz * nn + s[2] * ss]; }, [0, PI], nv, m, (k2, u, v) => (v < 0.02 || v > 0.98 ? 0.6 : 0.05)); }
  /* the cuticle a talon grows from: a stepped gold collar round its root (the talon's own oval) */
  function cuticle(Bd, p, d, c, r, seg) { const s = cross(d, c), pf = [[-0.55 * r, 0.82 * r, MT.GOLD, 0.3], [-0.3 * r, 1.1 * r, MT.GOLD, 0.9], [0.2 * r, 1.2 * r, MT.GOLD, 0.9], [0.46 * r, 1.14 * r, MT.GOLD, 0.9], [0.6 * r, 0.97 * r, MT.goldEdge, 0.9]];
    Bd.push(d, mul(s, 0.7), mul(c, -1), add(p, mul(c, -0.1 * r))); Bd.lathe(pf, MT.GOLD, { seg, edge: j => pf[j][3] }); Bd.pop(); }

  /* (BH-body) the limbs: the foreclaw's parts and the leg's (hanging: each bone runs down its own -z). The arm is ARMK times and the leg twice the
     first build's length (shoulder to the middle talon's point 14.31 -> 17.2 units, hip to the middle toe's 14.59 -> 29.1), the segments themselves
     longer, and MUSCLED (MUS): their lames, spikes and pistons are spaced along the new lengths (nothing is a stretched mesh).
     ARM: the shoulder in the chest's frame, upper arm / forearm / hand lengths, min the nearest the wrist comes to the shoulder, AK how far the hand's
     place is scaled out from the shoulder (the poses were written for the short arm), fg / th a finger's and the thumb's build.
     LEG: the hip in the pelvis' frame, thigh / shin / metatarsus / foot lengths, toe / hx a front toe's and the hallux's build */
  const ARMK = 1.2;   // THE ARM'S LENGTH, shoulder to the middle talon's point, over the first build's 14.309 units (the user: 1.7 was too long; the artwork's arm is a little over half its leg). Everything else about the arm follows from it
  /* (HS: the hand, compact and strong, a little smaller on a shorter arm; the rest of the length is shared between the upper arm and the forearm) */
  const HS = 1 + 0.3 * (ARMK - 1.2), ARML = 14.309 * ARMK - 7.2 * HS, ARMQ = ARML / 16.05;
  const ARM = { sh: F64([0.9 * BK, 4.05 * BK, -0.7]), L1: ARML * 0.486, L2: ARML * 0.514, hand: 2.2, min: ARML * 0.54, AK: 1 + 0.071 * (ARML - 8.3), fg: { p1: 1.35, p2: 1.05, T: 3.9, r: 0.5, turn: 1.55 }, th: { p1: 1.1, p2: 0.9, T: 3.3, r: 0.47, turn: 1.5 } };
  const LEG = { hip: F64([0.7 * BK, 2.25 * BK, -2.7]), L1: 8.3, L2: 7.7, L3: 5.7, foot: 1.9, toe: { p1: 1.35, p2: 1.0, T: 4.9, r: 0.64, turn: 1.6 }, hx: { p1: 1.05, p2: 0.8, T: 3.3, r: 0.5 } };
  /* a limb bone (hanging: it runs down its own -z, x its front): a faceted dark beam with cut bevels, the joint's gold ball and lit seam, and its armour
     seated round it (LP: a the angle round the limb from the front, z down it): a coat of small dark overlapping scales, gold only at their edges
     (coat); the back spikes; the gold knee cap and its spike; the elbow's blade; the hock spur and dewclaw; a stepped gold cuff (a lit seam in it) above the wrist and the ankle */
  /* THE MUSCLES (after the artwork: a heavy rounded thigh, a full calf under a narrower knee, a slim ankle; a round shoulder, a forearm that swells below the
     elbow). A limb's radius at u (0 its joint .. 1 the next; under 0 the haunch / the shoulder's cap over the joint) and at the angle a round it (0 its
     front, PI / 2 outward): a core [[u, radius] ..] and the masses on it [u, a, spread along, spread round, height], front and back unlike */
  const MUS = {
    thigh: { c: [[-0.24, 0.05], [-0.2, 0.95], [-0.12, 1.6], [0, 2.1], [0.16, 2.5], [0.32, 2.55], [0.5, 2.22], [0.7, 1.75], [0.86, 1.48], [1, 1.4]], m: [[0.27, 0.55, 0.22, 0.85, 0.62], [0.66, 1.0, 0.14, 0.6, 0.3], [0.68, -0.7, 0.12, 0.5, 0.26], [0.36, 2.75, 0.22, 0.7, 0.5], [0.1, 1.6, 0.18, 0.8, 0.35]] },
    shin: { c: [[-0.19, 0.05], [-0.165, 0.75], [-0.1, 1.22], [0, 1.45], [0.1, 1.45], [0.28, 1.6], [0.45, 1.4], [0.65, 1.08], [0.85, 0.9], [1, 0.9]], m: [[0.27, PI, 0.16, 0.95, 0.9], [0.24, 1.7, 0.16, 0.7, 0.62], [0.32, -1.7, 0.16, 0.7, 0.6], [0.4, 0, 0.4, 0.3, 0.14]] },
    meta: { c: [[0, 1.02], [0.3, 0.9], [0.7, 0.78], [1, 0.82]], m: [[0.3, PI, 0.3, 0.5, 0.18], [0.3, 0, 0.4, 0.4, 0.1]] },
    upperArm: { c: [[-0.3, 0.05], [-0.25, 0.8], [-0.14, 1.3], [0, 1.6], [0.2, 1.62], [0.5, 1.36], [0.8, 1.12], [1, 1.1]], m: [[0.06, 1.3, 0.24, 1.0, 0.55], [0.5, 0.2, 0.18, 0.7, 0.46], [0.42, 2.95, 0.22, 0.7, 0.42]] },
    fore: { c: [[0, 1.14], [0.12, 1.32], [0.28, 1.4], [0.5, 1.14], [0.75, 0.86], [1, 0.8]], m: [[0.22, 1.3, 0.16, 0.9, 0.46], [0.28, -2.0, 0.17, 0.9, 0.42], [0.2, 0.1, 0.14, 0.5, 0.14]] } };
  const musR = (M, u, a) => { const C = M.c; let r; if (u <= C[0][0]) r = C[0][1]; else if (u >= C[C.length - 1][0]) r = C[C.length - 1][1]; else { let i = 1; while (C[i][0] < u) i++; const p = C[i - 1], q = C[i], o = C[max(0, i - 2)], n = C[min(C.length - 1, i + 1)], h = q[0] - p[0], t = (u - p[0]) / h, t2 = t * t, t3 = t2 * t, m0 = (q[1] - o[1]) / (q[0] - o[0]) * h, m1 = (n[1] - p[1]) / (n[0] - p[0]) * h; r = (2 * t3 - 3 * t2 + 1) * p[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * q[1] + (t3 - t2) * m1; }
    if (r < 0.03) r = 0.03; for (const m of M.m) { const du = (u - m[0]) / m[2]; let da = (a - m[1]) % TAU; if (da > PI) da -= TAU; else if (da < -PI) da += TAU; da /= m[3]; r += m[4] * exp(-du * du - da * da) * min(1, r / 1.2); } return r; };
  function limbMesh(q, L, kind) { const Bd = mk(q), Q = n => max(4, round(n * q)), lo = q < 0.75, K = (n, b, g) => kn(max(2, round(n * (lo ? 0.6 : 1))), b, lo ? 0 : g), tent = v => 1 - abs(v * 2 - 1);
    const MU = MUS[kind], RA = (u, a) => musR(MU, u, a), u00 = MU.c[0][0], r1 = MU.c[MU.c.length - 1][1], r0 = RA(0, 0);
    /* (the flesh under the coat: a smooth dark body) */
    tn(Bd); { const nu = lo ? 7 : 16, nv = lo ? 10 : 22; Bd.surf((u, v) => { const uu = lerp(u00, 1, u), a = -v * TAU, r = RA(uu, a) * 0.92; return [r * cos(a), r * sin(a), -L * uu]; }, nu, nv, () => MT.scale, { a: () => 1, e: () => 0.6 });
      if (kind === 'thigh' || kind === 'upperArm') Bd.ell([0, 0, -L * 0.99], [r1 * 1.02, r1 * 1.02, r1 * 0.7], TI, { seg: Q(12), rings: Q(6) }); }   /* (the bone's end, rounded: a bent knee shows it) */
    if (kind !== 'thigh' && kind !== 'upperArm' && kind !== 'shin') { Bd.sph([0, 0, 0], r0 * 1.03, kind === 'fore' ? MT.GOLD : TI, Q(10)); Bd.torY([0, 0, 0], r0 * 0.98, 0.08, MT.SEAM, { seg: Q(14), rseg: 5 }); }
    const LP = (af, zf, lf, U, V, th, m, o) => plateS(Bd, (u, v, d) => { const z = zf(u, v), a = af(u, v), r = RA(min(1, -z / L), a) + lf(u, v) + d; return [r * cos(a), r * sin(a), z]; }, U, V, th, m, o);
    const spike = (z, l, w, g) => fin(Bd, [-RA(-z / L, PI) * 0.86, 0, z], [-0.62, 0, -0.78], l, w, { sec: FEA, mF: g ? MT.GOLD : TI, mE: MT.goldEdge, mS: TI, nu: Q(5), bend: 0.22, th: 0.36 * w, nrm: [0, 1, 0], lead: [0, 0, 1] });
    /* (the coat: many small dark scales lapping down the whole limb, gold only on their edges) */
    const LF = (z, a, d) => { const r = RA(-z / L, a) * 0.96 + d; return [r * cos(a), r * sin(a), z]; };
    { const C = { thigh: [-0.2, 0.985, 8.5, 9, 0.26, 1], shin: [-0.165, 0.985, 11, 8, 0.2, 0.85], upperArm: [-0.25, 0.97, 1.3 * L, 8, 0.22, 0.9], fore: [0.05, 1 - 1.3 / L, 1.15 * L, 7, 0.17, 0.8], meta: [0.05, 0.8, 6, 6, 0.13, 0.85] }[kind], k = lo ? 0.72 : 1.15; coat(Bd, LF, -L * C[0], -L * C[1], round(C[2] * k), lo ? C[3] - 2 : C[3] + 1, lo, { lift: C[4], grow: C[5], rg: lo ? 0.06 : 0.135, len: kind === 'thigh' ? (z, a) => 1 + 0.5 * exp(-(a - 1.25) * (a - 1.25) / 0.7) : null }); }   /* (fewer, larger, flatter scales in a fight: at a phone's size small ones break into noise) */
    /* a stepped cuff round the limb's end: gold lips, a lit seam between them, a dark flared collar above */
    const cuff = (z0, rc) => { const G = MT.GOLD, pf = lo ? [[z0, rc, G, 0.3], [z0 + 0.08, rc * 1.32, G, 0.9], [z0 + 0.62, rc * 1.38, G, 0.9], [z0 + 0.62, rc * 1.26, G, 0.3], [z0 + 0.62, rc * 1.26, TI, 0.3], [z0 + 1.0, rc * 1.16, TI, 0.9], [z0 + 1.24, rc * 0.94, TI, 0.3]]
      : [[z0, rc, G, 0.3], [z0 + 0.08, rc * 1.3, G, 0.9], [z0 + 0.28, rc * 1.38, G, 0.9], [z0 + 0.28, rc * 1.2, G, 0.2], [z0 + 0.28, rc * 1.2, MT.SEAM, 0], [z0 + 0.4, rc * 1.2, MT.SEAM, 0], [z0 + 0.4, rc * 1.2, G, 0.2], [z0 + 0.4, rc * 1.4, G, 0.9], [z0 + 0.64, rc * 1.34, G, 0.9], [z0 + 0.64, rc * 1.26, G, 0.3], [z0 + 0.64, rc * 1.26, TI, 0.3], [z0 + 1.0, rc * 1.16, TI, 0.9], [z0 + 1.24, rc * 0.94, TI, 0.3]];
      latZ(Bd, pf, TI, { seg: 20, edge: j => pf[j][3] }); };
    if (kind === 'thigh') { for (let i = 0; i < 6; i++) spike(-L * (-0.08 + 0.17 * i), 2.9 - 0.32 * i, 0.55, false); }
    if (kind === 'upperArm') { for (let i = 0; i < 3; i++) spike(-L * (0.12 + 0.24 * i), 1.8 - 0.3 * i, 0.4, false); }
    if (kind === 'fore') { 
      fin(Bd, [-r0 * 0.86, 0, -0.1], [-0.7, 0, 0.71], 2.0, 0.5, { sec: FEA, mF: MT.GOLD, mE: MT.goldEdge, mS: MT.goldEdge, nu: Q(5), bend: 0.22, th: 0.16, nrm: [0, 1, 0], lead: [0, 0, -1] }); for (let i = 0; i < 3; i++) spike(-L * (0.2 + 0.2 * i), 1.5 - 0.25 * i, 0.36, false);
      cuff(-L + 0.28, r1 * 1.02); }
    if (kind === 'shin') { Bd.ell([0, 0, 0.42], [1.42, 1.38, 1.16], TI, { seg: Q(14), rings: Q(8) });   /* (the knee's own cap, under its gold plate: it stands clear of the coat, so nothing dark shows round the plate) */
      LP((u, v) => (v * 2 - 1) * 1.5 * (1 - 0.42 * u), (u, v) => 1.34 - 2.2 * u - 0.6 * tent(v) * u, (u, v) => 0.2 + 0.12 * sin(PI * u), K(4, 0.05, 0.05), K(4, 0.06, 0.06), 0.18, MT.GOLD, { rim: MT.goldEdge, cr: 0.5, inl: true, h: (u, v) => 0.14 * tent(v) });
      fin(Bd, [r0 * 0.95, 0, 0.1], [0.75, 0, 0.66], 1.7, 0.4, { sec: FEA2, mF: MT.GOLD, mE: MT.goldEdge, nu: Q(5), bend: 0.25, th: 0.16, nrm: [0, 1, 0], lead: [0, 0, 1] });
      for (let i = 0; i < 4; i++) spike(-L * (0.1 + 0.19 * i), 1.9 - 0.25 * i, 0.4, false); }
    if (kind === 'meta') { spike(-L * 0.14, 1.3, 0.32, false); spike(-L * 0.7, 0.9, 0.26, false); cuff(-L + 0.3, r1 * 1.04); }
    return lo ? softN(seal(Bd)) : seal(Bd); }
  /* the hand / the foot (the wrist or the ankle at the origin, down its own -z to the knuckles; a hand's back is its -x side, a foot's top its +x): a
     smooth palm widening to the knuckles (the dark pad beneath), two lames over the back (dark, gold-edged: one from the joint, the creased guard pointed over
     the middle knuckle), a gold cap over each knuckle (a short spike on it at full detail), the joint's gold ball, the boss the thumb / hallux turns on */
  function handMesh(q, foot) { const Bd = mk(q), Q = n => max(4, round(n * q)), lo = q < 0.75, L = foot ? LEG.foot : ARM.hand, sd = foot ? 1 : -1, tent = v => 1 - abs(v * 2 - 1), yk = foot ? 0.96 : 0.94;
    const Wd = u => lerp(0.85, foot ? 1.55 : 1.45, pow(cl(u), 0.8)), Th = u => lerp(0.76, foot ? 0.62 : 0.58, cl(u)) * (1 + 0.16 * sin(PI * cl(u))), zc = u => -L * lerp(0.06, 1.0, u);
    tn(Bd); arcs(Bd, lo ? 3 : 6, (u, ph) => { const cp = cos(ph), sp = sin(ph); return [sd * cp * Th(u) * (cp > 0 ? 1.1 : 0.85), sign(sp) * pow(abs(sp), 0.7) * Wd(u), zc(u)]; }, [-PI / 2, PI / 2], lo ? 4 : 8, k => (k ? MT.tiRecess : TI));
    Bd.ell([0, 0, zc(1)], [Th(1) * 0.9, Wd(1) * 0.97, 0.3], MT.tiRecess, { seg: Q(10), rings: Q(4) });
    const GP = (u0, u1, lift, wk, pt) => (u, v, d) => { const uu = lerp(u0, u1, u), s = (v * 2 - 1) * wk * (1 - 0.22 * u); return [sd * (Th(uu) * 1.1 * sqrt(max(0.08, 1 - 0.7 * s * s)) + lift + d), s * (Wd(uu) - 0.03), zc(uu) - pt * tent(v) * u]; };
    plateS(Bd, GP(-0.08, 0.56, 0.05, 0.9, 0.14), kn(lo ? 2 : 3, 0.09, lo ? 0 : 0.07), kn(lo ? 2 : 4, 0.08, lo ? 0 : 0.07), 0.1, TI, { rim: MT.goldEdge, cr: 0.5, h: (u, v) => 0.05 * tent(v) });
    plateS(Bd, GP(0.32, 1.0, 0.13, 0.97, 0.36), kn(lo ? 2 : 4, 0.07, lo ? 0 : 0.06), kn(lo ? 4 : 6, 0.06, lo ? 0 : 0.055), 0.13, TI, { rim: MT.goldEdge, cr: 0.5, inl: !lo, h: (u, v) => 0.09 * tent(v) });
    for (let i = -1; i <= 1; i++) { Bd.ell([sd * (Th(1) * 0.7), i * yk, -L * 0.99], [0.32, 0.31, 0.31], MT.GOLD, { seg: Q(8), rings: Q(5) });
      if (!lo) fin(Bd, [sd * (Th(1) * 0.9), i * yk, -L * 0.93], [sd * 0.82, 0, -0.57], 0.85, 0.24, { sec: FEA2, mF: MT.GOLD, mE: MT.goldEdge, nu: 4, bend: 0.2, th: 0.11, nrm: [0, 1, 0], lead: [0, 0, 1] }); }
    Bd.sph([0, 0, 0], 0.86, MT.GOLD, Q(8));
    if (foot) Bd.ell([-0.55, 0, -0.78], [0.5, 0.46, 0.5], MT.GOLD, { seg: Q(8), rings: Q(5) }); else Bd.ell([0.15, 0.95, -0.8], [0.48, 0.46, 0.48], MT.GOLD, { seg: Q(8), rings: Q(5) });
    return seal(Bd); }
  /* a clawed digit (down its own -z, curling toward +x: the palm's side; y across it), D = { p1, p2 the two phalanges, T the talon's length, r the
     digit's radius }: each phalanx a smooth armoured back over a dark pad, slim in the shaft and swelling at its joints, a pointed scale plate over
     it (dark, gold-edged); gold knuckles (a stud on the middle one); the talon hooked out of its gold cuticle */
  function digitMesh(q, D) { const Bd = mk(q), Q = n => max(4, round(n * q)), lo = q < 0.75, r = D.r, tent = v => 1 - abs(v * 2 - 1);
    const dir = a => [sin(a), 0, -cos(a)], pal = a => [cos(a), 0, sin(a)], a1 = 0.1, a2 = 0.52, a3 = 0.84;
    const k0 = [0, 0, 0], k1 = mul(dir(a1), D.p1), k2 = add(k1, mul(dir(a2), D.p2));
    const phal = (ka, kb, a, ra, rb, gold) => { const pp = pal(a), R = u => lerp(ra, rb, u) * (0.84 + 0.22 * pow(abs(u * 2 - 1), 1.6));
      tn(Bd); arcs(Bd, lo ? 2 : 5, (u, ph) => { const c0 = lerp3(ka, kb, u), w = R(u), cp = cos(ph), sp = sin(ph), h = -cp * (cp > 0 ? 1.06 : 0.8) * w; return [c0[0] + pp[0] * h, sign(sp) * pow(abs(sp), 0.8) * 0.92 * w, c0[2] + pp[2] * h]; }, [-0.6 * PI, 0.6 * PI], k => (k ? (lo ? 2 : 4) : (lo ? 4 : 8)), k => (k ? MT.tiRecess : TI));
      plateS(Bd, (u, v, d) => { const uu = lerp(0.04, 0.8, u) + 0.24 * tent(v) * u, c0 = lerp3(ka, kb, uu), w = R(cl(uu)), ph = (v * 2 - 1) * 0.5 * PI * (1 - 0.3 * u), h = -(1.06 * w + 0.05 + 0.05 * u + d) * cos(ph); return [c0[0] + pp[0] * h, sin(ph) * (0.92 * w + 0.05 + d), c0[2] + pp[2] * h]; },
        kn(lo ? 2 : 3, 0.1, lo ? 0 : 0.08), kn(lo ? 2 : 4, 0.1, lo ? 0 : 0.08), 0.09, gold ? MT.GOLD : TI, { rim: MT.goldEdge, cr: 0.5, h: (u, v) => 0.05 * tent(v) }); };
    phal(k0, k1, a1, r * 1.08, r * 0.96, false); phal(k1, k2, a2, r * 0.94, r * 0.84, false);
    Bd.ell(k0, [r * 1.06, r * 1.02, r * 1.06], MT.GOLD, { seg: Q(8), rings: Q(5) }); Bd.ell(k1, [r * 1.0, r * 0.97, r * 1.0], MT.GOLD, { seg: Q(8), rings: Q(5) });
    if (!lo) { const pp = pal(a2); fin(Bd, add(k1, mul(pp, -r * 0.8)), [-pp[0] * 0.8 + 0.2, 0, -pp[2] * 0.8 - 0.55], r * 2.2, r * 0.7, { sec: FEA2, mF: MT.GOLD, mE: MT.goldEdge, nu: 4, bend: 0.2, th: r * 0.3, nrm: [0, 1, 0], lead: [0, 0, 1] }); }
    { const d3 = dir(a3), c3 = pal(a3); talon(Bd, add(k2, mul(d3, -0.12 * r)), d3, c3, D.T, r * 1.16, D.turn || 1.25, lo ? 6 : 12, lo ? 3 : 6, MT.goldEdge); cuticle(Bd, k2, d3, c3, r * 1.08, lo ? 12 : 16); }
    return seal(Bd); }
  /* a tail segment (z along the tail toward its tip, x its dorsal side), SEGL long at unit radius, after the painting: a dark core, a raised gold ridge
     of long lozenges down its back and its belly (whichever side is seen, the gold line runs through it), dark pointed scales with thin gold edges
     between, and down each flank two rows of backswept dark spines, a long one lapped over a short one. (BH-head: it was four gold plates round a tube) */
  const SEGL = NTL * TLSEG / NTS;   // (one armour segment's length: 2.31, the first tail's was 2.3)
  function tailSegMesh(q, alt) { const Bd = mk(q), lo = q < 0.75, L = SEGL, F = (z, a, k) => { const c = cos(a), sn = sin(a), rr = 0.84 + k; return [rr * c, rr * 0.92 * sn, z]; }, FT = (z, a, k) => F(-z, -a, k);
    Bd.tube([0, 0, -0.1 * L], [0, 0, 1.08 * L], 0.8, 0.76, MT.tiRecess, { seg: lo ? 6 : 12 });
    for (const b of [0, PI]) { const n = lo ? 2 : 6, U = u => u;   /* (the ridge: a lozenge, two gold faces meeting in a bright crease, each lapped over the next) */
      tn(Bd, alt ? 2 : 5); for (const sg of [1, -1]) Bd.surf((u, v) => { const t = U(u), w = 0.36 * (lo ? [0.45, 1, 0.08][round(t * 2)] : pow(sin(PI * (0.12 + 0.86 * t)), 0.7)); return F(L * lerp(-0.06, 1.16, t), b + sg * w * (1 - v), lerp(0.05, 0.2, v) + 0.1 * t); }, n, 1, () => MT.GOLD, { e: (u, v) => 0.2 + 0.8 * v, flip: sg < 0 }); }
    for (const sg of [1, -1]) for (const b of [0, 1]) { const m = b ? PI - 0.68 : 0.68; scaleH(Bd, FT, -0.02 * L, -sg * m, 1.2 * L, 0.42, 0.04, 0.26, 0.12, lo); if (!lo) scaleH(Bd, FT, -0.46 * L, -sg * (b ? PI - 0.98 : 0.98), 1.05 * L, 0.38, 0.06, 0.28, 0.12, lo); }
    for (const sg of [1, -1]) { needle(Bd, [0, sg * 0.42, -0.25 * L], [0, sg * (alt ? 0.44 : 0.5), 0.9], [0, sg, -0.5], (alt ? 1.3 : 1.5) * L, 0.74, { nu: lo ? 3 : 8, arch: 0.04, tip: 0.07, th: 0.5, bv: 0.78 });
      needle(Bd, [alt ? 0.36 : -0.36, sg * 0.42, 0.3 * L], [alt ? 0.16 : -0.16, sg * 0.34, 0.92], [0, sg, -0.4], 1.05 * L, 0.52, { nu: lo ? 2 : 6, th: 0.5, bv: 0.76 }); }
    return seal(Bd); }
  /* the tail's tip: four last dark scales close round the root of a slim red crystal (z along it), which runs on inside the energy ribbon (BH-head: the
     gold collar and its two guards are gone: in the painting the tail turns into the ribbon without a joint) */
  function tailTipMesh(q) { const Bd = mk(q), Q = n => max(4, round(n * q)), lo = q < 0.75;
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; needle(Bd, [0.22 * cos(a), 0.22 * sin(a), -0.6], [0.09 * cos(a), 0.09 * sin(a), 1], [cos(a), sin(a), 0], 4.4 - (i & 1), 0.34, { nu: lo ? 3 : 6, th: 0.7, mE: MT.tailGlow }); }
/* (BH-aether: the solid scarlet blade that ended the tail is gone: past these last four spines it is all plume, material .4 of the lights' group; the tip's anchor stands where it did) */
    return seal(Bd); }

  /* ---- the rest (bind) pose: the chest at the origin, upright, the wings at full spread; the membranes are built in it and their spars' palettes
     are the motion away from it ---- */
  const ABJ = F64([0, 0, -2.6]), PVJ = F64([0, 0, -3.6]);   // the abdomen's joint in the chest, the pelvis' joint in the abdomen
  const BIND = new Float64Array(NFR * 12);
  function bindPose() { fI(B.CH); fAt(B.AB, B.CH, ABJ[0], ABJ[1], ABJ[2]); fAt(B.PV, B.AB, PVJ[0], PVJ[1], PVJ[2]); for (let w = 0; w < 3; w++) for (let si = 0; si < 2; si++) wingFK(w, si, 1, 0, 0, 0, 0, 0, 0, 0);
    for (let i = 0; i <= NTL + 1; i++) { const f = B.TL0 + i; fI(f); FR[f * 12 + 11] = min(i, NTL) * TLSEG; }   /* (the tail's rest: straight up its own z, a joint every TLSEG) */
    BIND.set(FR); }
  bindPose();
  const bP = (b, x, y, z) => { const f = (typeof b === 'number' ? b : B[b]) * 12; return [BIND[f + 9] + BIND[f] * x + BIND[f + 1] * y + BIND[f + 2] * z, BIND[f + 10] + BIND[f + 3] * x + BIND[f + 4] * y + BIND[f + 5] * z, BIND[f + 11] + BIND[f + 6] * x + BIND[f + 7] * y + BIND[f + 8] * z]; };
  /* the inner panels' body-side edge (from the shoulder down the flank), in the parent's frame */
  const INNER = ([[[-3.0, 1.9, 2.5], [-3.0, 1.3, 0.3]], [[-2.3, 4.1, -0.7], [-1.9, 2.7, -7.4]], [[-1.7, 2.6, -2.7], [-1.9, 0.9, -4.3]]]).map(w => w.map(p => [p[0] * BK, p[1] * BK, p[2]]));
  /* a wing's membranes into the sail group: the panels between its fingers and the inner panel to the body (left side built in the bind pose, the right
     mirrored). A vertex: bones = its two spars, weight across, the free-span weight (0 on the spars); material + 0.45 x radial place, edge = how far
     from the ribs (0 on a rib, 1 mid-span), aux = the wing's own coordinate */
  function sailInto(M, w, si, q) { const W = WING[w], sfx = SIDES[si], pre = 'W' + w, nf = W.f.length, nu = max(8, round(26 * q)), nv = max(6, round(8 * q)) * 3, my = si ? -1 : 1, g = M.g;
    for (let j = 0; j < nf; j++) { const inner = j === nf - 1, FA2 = W.f[j], bA = pre + 'F' + j, toA = SAILTO[FA2[4]] * (inner ? 0.78 : 1);
      const A = u => bP(bA + 'L', -0.14, fingerY(FA2[3], FA2[2], u * toA) + 0.2, u * toA * FA2[2]);
      let Bf, bB; if (!inner) { const FB = W.f[j + 1], toB = SAILTO[FB[4]]; bB = pre + 'F' + (j + 1); Bf = u => bP(bB + 'L', -0.14, fingerY(FB[3], FB[2], u * toB) - 0.1, u * toB * FB[2]); }
      else { const I0 = bP(W.par, INNER[w][0][0], INNER[w][0][1], INNER[w][0][2]), I1 = bP(W.par, INNER[w][1][0], INNER[w][1][1], INNER[w][1][2]); bB = null; Bf = u => lerp3(I0, I1, pow(u, 0.85)); }
      const sA = slotOf(g, B[bA + sfx]), sB = bB ? slotOf(g, B[bB + sfx]) : slotOf(g, B[W.par]), base = M.nv, G = [], dsc = inner ? 0.2 : 0.27;
      const sW0 = fingerS(w, j, toA), sW1 = inner ? WSH : fingerS(w, j + 1, SAILTO[W.f[j + 1][4]]);
      /* (the trailing edge: one deep clean concave arc from one spar's hooked point to the next: a bat wing's taut scallop) */
      for (let iv = 0; iv <= nv; iv++) for (let iu = 0; iu <= nu; iu++) { const u = iu / nu, v = iv / nv, bell = pow(4 * v * (1 - v), 0.8), arc = 0, r = u * (1 - u * u * dsc * bell), a = A(r), b = Bf(r), span = len(sub(a, b)), p = lerp3(a, b, v);
        p[0] -= 0.1 * span * sin(PI * v) * pow(u, 1.3) + 0.03 * span * arc * u; G.push(p, span); }
      const at = (iu, iv) => G[(max(0, min(nv, iv)) * (nu + 1) + max(0, min(nu, iu))) * 2];
      for (let iv = 0; iv <= nv; iv++) for (let iu = 0; iu <= nu; iu++) { const u = iu / nu, v = iv / nv, p = at(iu, iv), span = G[(iv * (nu + 1) + iu) * 2 + 1], du = sub(at(iu + 1, iv), at(iu - 1, iv)), dv = sub(at(iu, iv + 1), at(iu, iv - 1)); let n = norm(cross(dv, du)); if (n[0] < 0) n = mul(n, -1);
        M.P.push(p[0], p[1] * my, p[2]); M.N.push(n[0], n[1] * my, n[2]); M.A.push(SAIL + 0.45 * u, v, lerp(WSH, lerp(sW0, sW1, v), u) + 2 * si);
        M.W.push(sA, sB, v, sin(PI * v) * (0.15 + 0.85 * u) * min(span, 14) * 0.075 * WS); }
      for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) { const a = base + iv * (nu + 1) + iu, b = a + 1, c = a + nu + 2, d2 = a + nu + 1; if (si) M.I.push(a, c, b, a, d2, c); else M.I.push(a, b, c, a, c, d2); }
      M.nv += (nu + 1) * (nv + 1); cnt('sailPanel'); } }
  /* a tendril's stream (BH-aether): ONE round tube, rings along it bound to its knots (two neighbours, blended, laid on the smooth curve through them). It is no surface: the material (20k5uz 2510) finds from the
     normal how far a pixel lies from the stream's own axis as seen, and paints a wandering white thread, layers of red aether flowing outward, loose strands and a wide soft halo there, nothing at the rim: no outline
     and no edge from any side. (It was a flat ribbon with a second, fat shell round it: two layers.) edge = the tube's radius in stream widths / 10, aux = along. Wide at the root (the light that pours out of him) */
  const TUBR = s => 5.6 + 2.4 * exp(-s * 11) - 1.0 * s;
  function tubeInto(M, slot0, nk, nr, ns) { const base = M.nv;
    for (let j = 0; j < nr; j++) { const s = j / (nr - 1), f = s * (nk - 1), a = min(nk - 2, floor(f)), wt = f - a, R = TUBR(s);
      for (let i = 0; i <= ns; i++) { const ph = i / ns * TAU, c = cos(ph), sn = sin(ph); M.P.push(c * R, sn * R, 0); M.N.push(c, sn, 0); M.A.push(AETH + 0.1 * (slot0 / nk), R / 10, s); M.W.push(slot0 + a, slot0 + a + 1, wt, -100); } }   /* (BH-body: weight four at -100: the vertex shader lays this ring on the smooth curve through the knots) */
    for (let j = 0; j < nr - 1; j++) for (let i = 0; i < ns; i++) { const a = base + j * (ns + 1) + i; M.I.push(a, a + 1, a + ns + 2, a, a + ns + 2, a + ns + 1); }
    M.nv += nr * (ns + 1); cnt('tendril');
    { const b2 = M.nv, n2 = 10, m2 = 6, RB = 6;   /* the bloom at its root: a soft ball of light round the port (material .47: a fraction must stay under a half, the shader takes the nearest whole number for the material; at .5 it was drawn as the next one, solid), hidden by the armour in front of it */
      for (let j = 0; j <= m2; j++) { const th = j / m2 * PI; for (let i = 0; i <= n2; i++) { const ph = i / n2 * TAU, x = sin(th) * cos(ph), y = sin(th) * sin(ph), z = cos(th); M.P.push(x * RB, y * RB, z * RB); M.N.push(x, y, z); M.A.push(AETH + 0.47, 0, 0); M.W.push(slot0, slot0, 0, 0); } }
      for (let j = 0; j < m2; j++) for (let i = 0; i < n2; i++) { const a = b2 + j * (n2 + 1) + i; M.I.push(a, a + n2 + 2, a + 1, a, a + n2 + 1, a + n2 + 2); }
      M.nv += (m2 + 1) * (n2 + 1); } }
  /* limb pistons (elbows, knees, hocks): the anchors in their two bones' frames; lengths fitted to the range each joint is driven through */
  /* (BH-body: each anchor keeps its distance from its joint, a little more than on the short limbs: a piston twice as long at the same bore would be a wire) */
  const LPIST = { arm: { ap: F64([-0.62, 0, -ARM.L1 * 0.52]), bp: F64([-0.55, 0, -ARM.L2 * 0.38]), L: 2.6 }, knee: { ap: F64([0.9, 0, -(LEG.L1 - 2.9)]), bp: F64([0.6, 0, -2.3]), L: 2.6 }, hock: { ap: F64([-1.25, 0, -(LEG.L2 - 2.6)]), bp: F64([-1.0, 0, -1.9]), L: 2.4 } };

  /* ---- the generator: every group's static mesh, in slices (yield between parts) ---- */
  function* gen(q, d) {
    const lo = q < 0.75, M = {}; for (const g of GROUPS) M[g.name] = GM(g); for (const k in PARTS) delete PARTS[k];
    /* the torso, the star, the neck and head */
    put(M.body, chestMesh(q), 'CH', { sx: BK }); yield; put(M.body, abdomenMesh(q), 'AB', { sx: BK }); yield; put(M.body, pelvisMesh(q), 'PV', { sx: BK }); yield;
    { const sm = starMesh(q); for (let i = 2; i < sm.nv * 3; i += 3) if (sm.pos[i] < 0) sm.pos[i] *= STLOW; put(M.body, sm, 'ST'); } put(M.body, coreMesh(q), 'ST'); { const pm = petalMesh(q); for (let k = 0; k < 4; k++) put(M.body, pm, 'SP' + k, { R: rotX(k * PI / 2), part: 'starPetal' }); } put(M.body, starRingMesh(q), 'SR');
    put(M.body, chestExtraMesh(q, 1), 'CX1', { sx: BK }); put(M.body, chestExtraMesh(q, 2), 'CX2', { sx: BK }); yield;
    for (let i = 0; i < NNK; i++) { put(M.body, neckMesh(q, i), 'NK' + i); if (i & 1) yield; } for (let i = 0; i < NTP; i++) put(M.body, throatMesh(q, i), 'TP' + i); yield;
    put(M.body, headMesh(q, 0), 'HD', { s: HEADK }); yield; put(M.body, headMesh(q, 1), 'HX1', { s: HEADK }); put(M.body, headMesh(q, 2), 'HX2', { s: HEADK }); yield; put(M.body, jawMesh(q), 'JW', { s: HEADK }); yield;
    { const ua = limbMesh(q, ARM.L1, 'upperArm'), fa = limbMesh(q, ARM.L2, 'fore'), hn = handMesh(q, false), dg = digitMesh(q, ARM.fg), dt = digitMesh(q, ARM.th);
      for (let si = 0; si < 2; si++) { const s = SIDES[si], o = { mir: si === 1 }; put(M.body, ua, 'UA' + s, o); put(M.body, fa, 'FA' + s, o); put(M.body, hn, 'HN' + s, { mir: si === 1, s: HS }); for (let f = 0; f < 3; f++) put(M.body, dg, 'FG' + f + s, { mir: si === 1, s: (f === 1 ? 1.08 : 1) * HS, part: 'claw' }); put(M.body, dt, 'FG3' + s, { mir: si === 1, s: HS, part: 'claw' }); cnt('foreclaw');   /* (BH-body: the elbow's piston would lie inside the muscle: its two bones stay, solved, with nothing on them; the knee's too) */ } } yield;
    /* the legs */
    { const th = limbMesh(q, LEG.L1, 'thigh'), sn = limbMesh(q, LEG.L2, 'shin'), mt = limbMesh(q, LEG.L3, 'meta'), ft = handMesh(q, true), dg = digitMesh(q, LEG.toe), dh = digitMesh(q, LEG.hx), TURN = rotZ(PI);   /* (a front toe's talon hooks toward the sole: the digit turned half round on its own axis) */
      const hc = pistonMesh(q, LPIST.hock.L, 0.18, false), hr = pistonMesh(q, LPIST.hock.L, 0.18, true);
      for (let si = 0; si < 2; si++) { const s = SIDES[si], o = { mir: si === 1 }; put(M.legs, th, 'TH' + s, o); put(M.legs, sn, 'SN' + s, o); put(M.legs, mt, 'MT' + s, o); put(M.legs, ft, 'FT' + s, o); for (let f = 0; f < 3; f++) put(M.legs, dg, 'TO' + f + s, { mir: si === 1, R: TURN, s: f === 1 ? 1.06 : 1, part: 'claw' }); put(M.legs, dh, 'HX' + s, { mir: si === 1, part: 'claw' });
        put(M.legs, hc, 'HC' + s, { mir: si === 1, part: 'piston' }); put(M.legs, hr, 'HR' + s, o); cnt('leg'); } } yield;
    /* the tail: NTS segments of one mesh (a second alternates) along the links, tapering; every vertex rides the two links it lies between, so the armour
       bends smoothly whatever its own spacing; the last ones carry red seams; the tip's blade, longer and broader by the same measures */
    { const sg = [tailSegMesh(q, false), tailSegMesh(q, true)], TS = []; for (let i = 0; i < NTL; i++) TS.push(slotOf(M.tail.g, 'TL' + i)); TS.push(slotOf(M.tail.g, 'TT'));
      for (let i = 0; i < NTS; i++) { put(M.tail, sg[i & 1], 'TL0', { sx: tailR((i + 0.5) / NTS * NTL - 0.5) * TSLIM, map: i >= NTS - 10 ? RED : null, T: [0, 0, i * SEGL], chain: TS, part: 'tailSegment' }); if (!(i % 12)) yield; }
      put(M.tail, tailTipMesh(q), 'TT', { T: [0, 0, NTL * TLSEG], s: TLK, sx: TWK / TLK, part: 'tailTip' }); cnt('tail'); } yield;
    /* the wings */
    for (let w = 0; w < 3; w++) { const HUBM = w < 2 ? a => (floor(a + 0.01) === 2501 ? MT.hub : a) : null;   /* (BH-body: the upper two pairs' hubs stand round his head: old dark bronze, so the face is the brightest gold there) */
      const W = WING[w], Mw = M['wing' + w], hu = armMesh(q, w, true); yield; const fo = armMesh(q, w, false); yield; const sbH = bearingMesh(q, W.sb * SBK, false, SBF[w]), sbF = bearingMesh(q, W.sb * SBK, true, SBF[w]); yield; const wbH = bearingMesh(q, W.wb, false), wbF = bearingMesh(q, W.wb, true); yield;
      const fm = []; for (let j = 0; j < W.f.length; j++) { fm.push(fingerMesh(q, w, j)); yield; } const pm = PIST[w].map((Pp, pi) => [pistonMesh(q, Pp.L, w === 1 ? 0.5 : 0.4, false, pi === 0), pistonMesh(q, Pp.L, w === 1 ? 0.5 : 0.4, true, pi === 0)]), tl = w === 1 ? TALON.map(T => talonMesh(q, T[4])) : null; yield;
      for (let si = 0; si < 2; si++) { const s = SIDES[si], pre = 'W' + w, mir = si === 1, r2 = 2 * si, cA = v => () => v + r2;
        put(Mw, sbH, pre + 'SB' + s, { mir, aux: cA(0), part: 'bearing', map: HUBM }); put(Mw, sbF, pre + 'HU' + s, { mir, aux: cA(0), map: HUBM }); put(Mw, hu, pre + 'HU' + s, { mir, aux: (a, x, y, z) => 0.07 * cl(z / W.La) + r2 }); put(Mw, fo, pre + 'FO' + s, { mir, aux: (a, x, y, z) => lerp(0.07, WSH, cl(z / W.Lf)) + r2 });
        put(Mw, wbH, pre + 'FO' + s, { mir, T: [0, 0, W.Lf], aux: cA(WSH), part: 'bearing', map: HUBM }); put(Mw, wbF, pre + 'WB' + s, { mir, aux: cA(WSH), map: HUBM });
        for (let j = 0; j < W.f.length; j++) { const kd = W.f[j][4]; put(Mw, fm[j], pre + 'F' + j + s, { mir, aux: (a, x, y, z) => fingerS(w, j, cl(z / W.f[j][2])) + r2, part: 'finger' }); if (kd === 'lead') cnt('blade'); if (kd === 'crown' || kd === 'crown2') cnt('crownTip'); if (kd === 'knife') cnt('knife'); }
        for (let p = 0; p < 3; p++) { put(Mw, pm[p][0], pre + 'C' + p + s, { mir, aux: cA(p * 0.07), part: 'piston' }); put(Mw, pm[p][1], pre + 'R' + p + s, { mir, aux: cA(p * 0.07) }); }
        if (tl) TALON.forEach((T, k) => put(Mw, tl[k], pre + T[0] + s, { mir, R: rotX(-T[3]), T: [0.95, T[1], T[2]], aux: cA(WSH + 0.03), part: 'talon' }));
        yield; sailInto(M['sail' + w], w, si, q); cnt('wing'); yield; }
      cnt('wingPair'); yield; }
    /* the small soft lights: shells round the Star Core, the eyes, the tail's tip (true volumes, a few hundred triangles) */
    { const sh = (r, m, c2) => { const Bd = mk(q); Bd.ell(c2 || [0, 0, 0], r, m, { seg: max(8, round(18 * q)), rings: max(5, round(10 * q)) }); return seal(Bd); };
      put(M.glow, sh([1.5, 2.4 * STK, 2.8 * STK], MT.HALO), 'ST'); { const Bd = mk(q); Bd.ell([0, 0, 0], [3.4, 8.0, 8.8], MT.haloStar, { seg: lo ? 16 : 26, rings: lo ? 10 : 16 }); put(M.glow, seal(Bd), 'ST'); }   /* (BH-body: the star's ethereal light, a wide thin veil with slow wisps) */ for (const sg of [1, -1]) put(M.glow, sh([1.2, 0.6, 0.9], MT.haloEye, [EYEP[0] + 0.1, sg * (EYEP[1] + 0.02), EYEP[2]]), 'HD', { s: HEADK }); put(M.glow, sh([0.9, 1.5, 9.5], MT.haloRed, [0, 0, 10.5]), 'TT'); put(M.glow, sh([0.95, 0.6, 0.5], MT.haloMouth, [0.75, 0, -0.62])   /* (BH-notes: deep in the gullet, behind the cheeks) */, 'HD', { s: HEADK }); cnt('softLight', 6);
      { /* (BH-aether) the tail's end: its metal gives way to a plume of the same aether as the tendrils (material .4): one round tube on the smooth curve through the last links, the tip and the trail's chain, so
           there is no segment in it. s runs by length: PLM of it lies over the last links (the light gathers there), the rest streams free. W the stream's width there, R the tube's radius in such widths */
        const Mg = M.glow, ns = lo ? 8 : 12, base = Mg.nv, KN = [], KL = [], n0 = 8, per = lo ? 3 : 6, sR = TRLZ / NTR; for (let i = NTL - n0; i < NTL; i++) { KN.push(slotOf(Mg.g, 'TL' + i)); KL.push(TLSEG); } KN.push(slotOf(Mg.g, 'TT')); for (let i = 0; i < NTR; i++) { KN.push(slotOf(Mg.g, 'TR' + i)); KL.push(sR); }
        const Lt = n0 * TLSEG + TRLZ, nr = KL.length * per + 1; let acc = 0;
        for (let j = 0; j < nr; j++) { const a = min(KL.length - 1, floor(j / per)), wt = j / per - a; acc = 0; for (let i = 0; i < a; i++) acc += KL[i]; const s = (acc + wt * KL[a]) / Lt, R = 5.0, w = TWK * (0.75 + 0.75 * sin(PI * pow(s, 0.8))) * (1 - 0.45 * s);
          for (let i = 0; i <= ns; i++) { const ph = i / ns * TAU, c = cos(ph), sn = sin(ph); Mg.P.push(c * R * w, sn * R * w, 0); Mg.N.push(c, sn, 0); Mg.A.push(MT.trail, R / 10, s); Mg.W.push(KN[a], KN[a + 1], wt, -100); } }
        for (let j = 0; j < nr - 1; j++) for (let i = 0; i < ns; i++) { const a = base + j * (ns + 1) + i; Mg.I.push(a, a + 1, a + ns + 2, a, a + ns + 2, a + ns + 1); }
        Mg.nv += nr * (ns + 1); cnt('tailTrail'); } }
    /* the tendrils */
    for (const g of GROUPS) { if (!g.trans || g.glow || g.lod !== (lo ? 1 : 0)) continue; const nk = lo ? NKL : NKF, per = lo ? 4 : 2; for (let k = 0; k < per; k++) tubeInto(M[g.name], k * nk, nk, lo ? 45 : 93, lo ? 8 : 10); }   /* (whole numbers of rings a link: four) */
    d.G = {}; d.nt = 0; d.nv = 0; d.bytes = 0;
    for (const g of GROUPS) { const m = M[g.name]; if (!m.nv) continue; const mesh = doneM(m); d.G[g.name] = mesh; d.nt += mesh.ntri; d.nv += mesh.nv; d.bytes += mesh.pos.byteLength + mesh.nrm.byteLength + mesh.att.byteLength + mesh.bw.byteLength + mesh.idx.byteLength; yield; }
    d.parts = Object.assign({}, PARTS); d.ready = true; AOA = AOB = null; }
  const TSLIM = 0.64;   // the tail's links against the chain's own radius (the solver keeps tailR for its floor clearance)
  const tailR = i => lerp(2.7, 0.72, pow(cl(i / (NTL - 1)), 0.85)) * TWK;
  const RED = m => (floor(m + 0.001) === GOLD ? MT.tailGlow : m);   /* (BH-head: over the last links the gold ridge turns into the red of the ribbon) */

  /* ================= the pose solver (allocation-free: typed arrays made once per pose state) ================= */
  const ANCH = ['head', 'mouth', 'muzzle', 'throat', 'star', 'hornCrest', 'shoulderL', 'shoulderR', 'wingTip0L', 'wingTip0R', 'wingTip1L', 'wingTip1R', 'wingTip2L', 'wingTip2R', 'bladeRootL', 'bladeRootR', 'bladeTipL', 'bladeTipR', 'clawL', 'clawR', 'tailRoot', 'tailMid', 'tailTip'];
  for (let i = 0; i < 12; i++) ANCH.push('tail' + i); for (let i = 0; i < NTEN; i++) ANCH.push('tendrilRoot' + i); for (let i = 0; i < NTEN; i++) ANCH.push('tendrilTip' + i); for (let i = 0; i < NTEN; i++) ANCH.push('tendrilMid' + i); for (let i = 0; i < NTEN; i++) ANCH.push('tendrilOut' + i);   /* (BH-aether: 0.4 and 0.72 of the way along: the motes that peel off, the arcs between neighbours) */
  ANCH.push('eyeL', 'eyeR', 'wrist1L', 'wrist1R', 'footL', 'footR', 'chest', 'pelvis', 'trailEnd', 'hornTipL', 'hornTipR');
  const AI = {}; ANCH.forEach((n, i) => { AI[n] = i; });
  /* the springs' slots */
  const SK = {}; let NSK = 0; const sk = (n, sz) => { SK[n] = NSK; NSK += sz || 1; };
  for (const n of ['hd', 'hdM', 'hdT', 'bank', 'pitch', 'sag', 'vf', 'vl', 'vwx', 'vwy', 'spd', 'trn', 'jaw', 'look', 'roar', 'open', 'conv', 'brake', 'beat', 'lock', 'hax', 'hay', 'haz', 'tk', 'unf', 'chg',
    'zu', 'rear', 'flare', 'twist', 'tuckL', 'tuckR', 'tfan', 'brace', 'rec', 'flinch', 'gust', 'gwx', 'gwy', 'coil', 'bow', 'acx', 'acy', 'legL', 'legR', 'swS', 'windL', 'windR', 'lead', 'cyaw']) sk(n, 2);
  sk('sp', 12); sk('wl', 12); sk('ten', NTEN * 6); sk('tenT', NTEN * 2); sk('slash', 4); sk('pt', 12); sk('shd', 2); sk('tlen', NTEN); sk('lg', 4); sk('snk', NTEN); sk('core', 2); sk('hdV', 1); sk('vig', 1); sk('sK', 1); sk('sV', 1); sk('brP', 1); sk('srP', 1); sk('cvP', 1); sk('wvP', 1); sk('aS', 6); sk('ccE', 2); sk('ccH', 2); sk('hipT', 2); sk('lun', 2); sk('lunH', 2); sk('armg', 2); sk('qb', 1);   /* (BH-body: the lower legs' late swing, left and right, appended) */
  const TMODES = { rest: 0, draw: 1, sweep: 2, flick: 3 };
  const SPREAD0 = [0.55, 0.4, 0.34];
  /* ---- (BH-motion) the flight cycle: the wings sweep BACK TO FRONT, as a pair of arms gathers air. One stroke is one turn of the phase (S.ph, else the
     model's own clock), read from tables made once (so it is the same at any frame rate, and the phase may run at any speed):
       0.02 .. 0.27  the POWER stroke: from drawn back behind the shoulders round to the front, slow to start, fastest at 0.6 of its way, then the follow-through
       0.28 .. 0.93  the RECOVERY: one long, even draw back, the wing turned edge-on and half folded through its middle, wide open again before its end
       0.92 .. 1.02  the HANG: a quarter of a second quite still, before the push
     CY_E where the wing is (-1 drawn back .. +1 reaching forward), CY_P the power (0..1: its speed on the way forward), CY_F how far it is feathered and folded,
     CY_H the body's height in answer (each power stroke's push against a thick air: heaved up late, sinking slowly through the whole recovery; -1..1),
     CY_C how far the wing is cupped round to the front (the forearm and the fingers curl in as it reaches forward: two arms gathering the air).
     CY_L the same as CY_H, later and softer (the tail, the legs). A joint further out reads the same curve a little later (the elbow leads, then the wrist,
     then each finger in turn): the stroke runs out along the wing and the tips trail, then whip through.
     WROLE, per pair (upper, main, lower): the sweep's share, its place in the cycle after the main pair's, the fold on the recovery, the elbow's flex, the tilt of
     its path (how much higher it is drawn back than it reaches forward), how far its outer joints trail. The main pair drives; the others support it, smaller and later ---- */
  const PW0 = 0.02, PW1 = 0.27;
  const CYN = 512, CYT = () => new Float64Array(CYN + 1), CY_E = CYT(), CY_P = CYT(), CY_F = CYT(), CY_H = CYT(), CY_L = CYT(), CY_C = CYT();
  (function cycle() { const bump = (u, a, b, k) => { const x = (u - a) / (b - a); if (x <= 0 || x >= 1) return 0; const s = sin(PI * pow(x, k)); return s * s; }, N = CYN;
    let ip = 0, i1 = 0, mp = 0; for (let i = 0; i < N; i++) { const u = (i + 0.5) / N; ip += bump(u, PW0, PW1, 1.45); i1 += bump(u, 0.28, 0.93, 0.92); }
    let e = -1; for (let i = 0; i <= N; i++) { const u = i / N, m = (i + 0.5) / N; CY_E[i] = e; CY_P[i] = bump(u, PW0, PW1, 1.45); mp += i < N ? CY_P[i] / N : 0; CY_F[i] = bump(u, 0.27, 0.9, 0.85); e += 2 * bump(m, PW0, PW1, 1.45) / ip - 2 * bump(m, 0.28, 0.93, 0.92) / i1; } CY_E[N] = CY_E[0]; for (let i = 0; i <= N; i++) CY_C[i] = sstep(-0.15, 1, CY_E[i]);
    /* (the push, its mean taken off, against drag: the speed follows it late (0.07 of a cycle); a few cycles until it repeats, then centred and set to -1..1) */
    let v = 0, y = 0, l = 0, l2 = 0; for (let c = 0; c < 40; c++) for (let i = 0; i < N; i++) { if (i === 0) y = 0; v += (CY_P[i] - mp - v) / (0.07 * N); y += v; if (c > 30) CY_H[i] = y; }
    const unit = T => { let lo = 1e9, hi = -1e9; for (let i = 0; i < N; i++) { lo = min(lo, T[i]); hi = max(hi, T[i]); } for (let i = 0; i < N; i++) T[i] = (T[i] - lo) / (hi - lo) * 2 - 1; T[N] = T[0]; }; unit(CY_H);
    for (let c = 0; c < 20; c++) for (let i = 0; i < N; i++) { l += (CY_H[i] - l) / (0.09 * N); l2 += (l - l2) / (0.06 * N); CY_L[i] = l2; } unit(CY_L); })();
  const cyc = (T, u) => { u = (u - floor(u)) * CYN; const i = u | 0; if (!(i < CYN)) return T[0];   /* (a phase a hair under a whole turn rounds up to it) */ const a = T[i]; return a + (T[i + 1] - a) * (u - i); };
  const strokeQ = a => 0.98 * (1 - exp(-pow(a > 0 ? a / 0.36 : 0, 1.6)));   // (the sweep's half angle, rad, by the stroke's strength: 0.84 in the hover, 0.97 at full beat, dying away under it: a hard beat is stronger and quicker, it does not wrap round him)
  const HQ = 1 / strokeQ(0.545);                // (the body's own share of a stroke, 1 in the hover)
  const CUPE = e => sstep(-0.3, 1, e);
  const CUPK = F64([0.08, 1, 0.45]);
  const WLAG = F64([0.028, 0.055, 0.03, 0.085]);   // (BH-motion: how late, in cycles, the forearm, the hand, the leading blade after the hand and the last rib after the hand read the stroke: the shoulder leads and each joint takes the motion over from the one before)
  let FEATH = -0.55;   // (the feathering turn on the recovery, rad: the trailing edge follows)
  const WROLE = F64([0.36, 0.17, 0.08, 0.16, 0.1, 0.7, 1, 0, 0.2, 0.42, -0.15, 1, 0.44, 0.26, 0.12, 0.28, -0.1, 0.8]);
  /* the wings' set poses, per pair (upper, main, lower): the lift of a flare, of a pointing wing, of a tucked one, of the brace against the beam;
     the shielding flinch (spread, sweep, lift); the lift of a wing the shock front blows back */
  const FLARE_F = F64([0.3, 0.16, -0.26]), POINT_F = F64([0.36, 0.4, 0.55]), TUCK_F = F64([-0.1, -0.12, 0.06]), BRACE_F = F64([0.12, 0.2, -0.06]), FLIN_SP = F64([0.5, 0.82, 0.6]), FLIN_SW = F64([-0.45, -0.3, -0.2]), FLIN_F = F64([-0.55, -0.8, 0.45])   /* (the flinch: the upper pair comes down beside the head, the main pair is drawn down and cupped across the body, the lower pair up to it; the fans stay open and face-on to the view) */, GUST_F = F64([0.12, 0.22, 0.1]);
  /* scratch the solver's parts share (typed, so nothing is boxed on the way): the eased choreography and this solve's stroke */
  const AV = new Float64Array(48), V = { rear: 0, flare: 1, twist: 2, tuckL: 3, tuckR: 4, tfan: 5, brace: 6, rec: 7, shake: 8, flinch: 9, gust: 10, gwx: 11, gwy: 12, coil: 13, bow: 14, heave: 15, amp: 16, wph: 17, breath: 18, climb: 19, af: 20, al: 21, shx: 22, shy: 23, rm: 24, brake: 25, swS: 26, lead: 27, blink: 28, drawK: 29, qb: 30, vig: 31, surge: 32, mig: 33, lunge: 34, lunL: 35, cut: 36 };
  const bumpS = (x, c) => { const d = (x - c) / 0.09; return exp(-d * d); };
  /* (a soft floor for the chains' targets: above h a height is itself; below, it eases onto zf and never passes it, so a tail or a tendril that reaches the ground lies down in a curve, not a corner) */
  const softFloor = (z, zf, h) => (z >= h ? z : zf + (h - zf) * exp((z - h) / (h - zf)));
  /* Catmull-Rom through flat control points C (n of them, 3 each) at u in 0..1: into SV[0], SV[1], SV[2] */
  function crm(C, n, u) { const f = (u < 0 ? 0 : u > 1 ? 1 : u) * (n - 1), i = min(n - 2, floor(f)), t = f - i, t2 = t * t, t3 = t2 * t, i0 = max(0, i - 1) * 3, i1 = i * 3, i2 = (i + 1) * 3, i3 = min(n - 1, i + 2) * 3;
    const a = -0.5 * t3 + t2 - 0.5 * t, b = 1.5 * t3 - 2.5 * t2 + 1, c = -1.5 * t3 + 2 * t2 + 0.5 * t, d = 0.5 * t3 - 0.5 * t2;
    SV[0] = a * C[i0] + b * C[i1] + c * C[i2] + d * C[i3]; SV[1] = a * C[i0 + 1] + b * C[i1 + 1] + c * C[i2 + 1] + d * C[i3 + 1]; SV[2] = a * C[i0 + 2] + b * C[i1 + 2] + c * C[i2 + 2] + d * C[i3 + 2]; }
  /* the tail's shapes as flat control points, scaled so each curve is as long as the chain */
  const NTC = 18, TLEN = NTL * TLSEG;
  /* flat control points; with L: the curve resampled to NTC points evenly spaced along it and scaled to the length L (the chain then follows it evenly) */
  const flatC = (P, L) => { const C = new Float64Array(P.length * 3); P.forEach((p, i) => { C[i * 3] = p[0]; C[i * 3 + 1] = p[1]; C[i * 3 + 2] = p[2]; }); if (!L) return C;
    const N = 600, Q = [], CL = [0]; for (let i = 0; i <= N; i++) { crm(C, P.length, i / N); Q.push([SV[0], SV[1], SV[2]]); if (i) CL.push(CL[i - 1] + hypot(SV[0] - Q[i - 1][0], SV[1] - Q[i - 1][1], SV[2] - Q[i - 1][2])); }
    const O = new Float64Array(NTC * 3), k = L / CL[N]; let j = 0; for (let i = 0; i < NTC; i++) { const s = CL[N] * i / (NTC - 1); while (j < N - 1 && CL[j + 1] < s) j++; const u = (s - CL[j]) / max(1e-9, CL[j + 1] - CL[j]); for (let a = 0; a < 3; a++) O[i * 3 + a] = lerp(Q[j][a], Q[j + 1][a], u) * k; } return O; };
  const TC_REST = flatC(TREST, TLEN), TC_DRAW = flatC(TDRAW, TLEN), TCW = new Float64Array(NTC * 3), TQ = new Float64Array((NTL + 1) * 3);
  const TENC = TEN.map(T => flatC([[0, 0, 0]].concat(T.c))), TCC = new Float64Array(5 * 3), TKP = new Float64Array(NKF * 3);
  /* a two-bone reach: from the joint (ax..) toward the target, bones L1 and L2, bending toward the pole: the middle joint into SV[0], SV[1], SV[2]; the reached end into SV[3].. */
  function ik2(ax, ay, az, tx, ty, tz, L1, L2, px, py, pz) { let dx = tx - ax, dy = ty - ay, dz = tz - az, d = hypot(dx, dy, dz) || 1e-6; const dl = min(L1 + L2 - 0.01, max(abs(L1 - L2) + 0.05, d)); dx /= d; dy /= d; dz /= d;
    const ca = (L1 * L1 + dl * dl - L2 * L2) / (2 * L1 * dl), a = acos(ca < -1 ? -1 : ca > 1 ? 1 : ca), k = px * dx + py * dy + pz * dz; let qx = px - dx * k, qy = py - dy * k, qz = pz - dz * k, ql = hypot(qx, qy, qz);
    if (ql < 1e-5) { qx = -dz; qy = 0; qz = dx; ql = hypot(qx, qy, qz) || 1; } qx /= ql; qy /= ql; qz /= ql;
    SV[0] = ax + dx * cos(a) * L1 + qx * sin(a) * L1; SV[1] = ay + dy * cos(a) * L1 + qy * sin(a) * L1; SV[2] = az + dz * cos(a) * L1 + qz * sin(a) * L1; SV[3] = ax + dx * dl; SV[4] = ay + dy * dl; SV[5] = az + dz * dl; }
  /* a hanging bone: its origin at a, its -z toward b, its x (front) as near h as it can be */
  function fHang(d, ax, ay, az, bx, by, bz, hx, hy, hz) { (LK[0] = ax, LK[1] = ay, LK[2] = az, LK[3] = 2 * ax - bx, LK[4] = 2 * ay - by, LK[5] = 2 * az - bz, LK[6] = hx, LK[7] = hy, LK[8] = hz, fLook(d)); }
  /* a frame at o whose x runs along (xx, xy, xz), its z as near the hint as it can be */
  function fLookX(d, ox, oy, oz, xx, xy, xz, hx, hy, hz) { const D = d * 12; let l = hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l; const k = hx * xx + hy * xy + hz * xz; let zx = hx - xx * k, zy = hy - xy * k, zz = hz - xz * k; l = hypot(zx, zy, zz);
    if (l < 1e-5) { zx = -xx * xz; zy = -xy * xz; zz = 1 - xz * xz; l = hypot(zx, zy, zz) || 1; } zx /= l; zy /= l; zz /= l; const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    FR[D] = xx; FR[D + 1] = yx; FR[D + 2] = zx; FR[D + 3] = xy; FR[D + 4] = yy; FR[D + 5] = zy; FR[D + 6] = xz; FR[D + 7] = yz; FR[D + 8] = zz; FR[D + 9] = ox; FR[D + 10] = oy; FR[D + 11] = oz; }
  /* the arm (solved as the left one in the chest's frame, the hand reaching (tx, ty, tz) there; curl the claws' grip) and the leg (in the pelvis' frame) */
  /* (BH-body) (tx, ty, tz) is the hand's place as the poses were written for the short arm: it is scaled out from the shoulder by ARM.AK, and with iw
     (how idle the arm is) held wider and a little higher, as in the paintings. The hand hangs past the wrist back upward, palm (+x) in and back, the
     talons hooking down; cv (the convergence) turns the palms to each other and the fingers forward and up, round the sphere */
  const ARMG = new Float64Array(1);   // (BH-motion: how far this arm is drawn in, inside the main wing as it comes round: its elbow turns down and in, clear of the membrane)
  function armFK(si, tx, ty, tz, curl, splay, iw, cv) { const CH = B.CH, UA = ARMB[si], FA = UA + 1, HN = UA + 2;
    tx = ARM.sh[0] + ARM.AK * (tx - ARM.sh[0]); ty = ARM.sh[1] + ARM.AK * (ty - ARM.sh[1]) + 7.8 * ARMQ * iw; tz = ARM.sh[2] + ARM.AK * (tz - ARM.sh[2]) + 2.3 * ARMQ * iw; tx += 3.8 * ARMQ * iw;
    fP(CH, ARM.sh[0], ARM.sh[1], ARM.sh[2]); const sx = SV[0], sy = SV[1], sz = SV[2]; fP(CH, tx, ty, tz); const wx = SV[0], wy = SV[1], wz = SV[2]; const ag = ARMG[0]; fD(CH, lerp(-0.75 + 0.2 * iw, -0.35, ag), lerp(0.55 - 0.45 * iw, -0.45, ag), lerp(-0.1 - 0.8 * iw, -0.75, ag)); const qx = SV[0], qy = SV[1], qz = SV[2]; fD(CH, 1, 0, 0); const fx = SV[0], fy = SV[1], fz = SV[2];
    { const d = hypot(wx - sx, wy - sy, wz - sz); if (d < ARM.min) { const f = ARM.min / max(1e-6, d); ik2(sx, sy, sz, sx + (wx - sx) * f, sy + (wy - sy) * f, sz + (wz - sz) * f, ARM.L1, ARM.L2, qx, qy, qz); } else ik2(sx, sy, sz, wx, wy, wz, ARM.L1, ARM.L2, qx, qy, qz); } const ex = SV[0], ey = SV[1], ez = SV[2], hx = SV[3], hy = SV[4], hz = SV[5];
    fHang(UA, sx, sy, sz, ex, ey, ez, fx, fy, fz); fHang(FA, ex, ey, ez, hx, hy, hz, fx, fy, fz);
    fD(CH, 0.3 + 0.5 * cv + 0.35 * iw, 0.45 - 0.55 * cv + 0.1 * iw, -0.84 + 1.14 * cv + 0.6 * iw); const gx = SV[0], gy = SV[1], gz = SV[2], fk = 0.9 / ARM.L2; fD(CH, -0.75 + 0.9 * cv + 1.35 * iw, -0.5 - 0.45 * cv + 0.25 * iw, -0.45 + 0.55 * cv - 0.25 * iw);
    fHang(HN, hx, hy, hz, hx + (hx - ex) * fk + gx, hy + (hy - ey) * fk + gy, hz + (hz - ez) * fk + gz, SV[0], SV[1], SV[2]);
    for (let f = 0; f < 3; f++) { const F = UA + 3 + f; fAt(F, HN, 0.05 * HS, (f - 1) * 0.94 * HS, -ARM.hand * HS); fRx(F, (f - 1) * (0.3 + splay)); fRy(F, -curl + 0.12); }
    { const F = UA + 6; fAt(F, HN, 0.15 * HS, 0.95 * HS, -0.8 * HS); fRx(F, 0.62 + splay); fRy(F, -curl * 0.8 - 0.3); }   /* (the thumb, on the hand's inner side) */
    fP(UA, LPIST.arm.ap[0], LPIST.arm.ap[1], LPIST.arm.ap[2]); const ax = SV[0], ay = SV[1], az = SV[2]; fP(FA, LPIST.arm.bp[0], LPIST.arm.bp[1], LPIST.arm.bp[2]); SV[6] = hypot(SV[0] - ax, SV[1] - ay, SV[2] - az);
    (LK[0] = ax, LK[1] = ay, LK[2] = az, LK[3] = SV[0], LK[4] = SV[1], LK[5] = SV[2], LK[6] = fx, LK[7] = fy, LK[8] = fz, fLook(UA + 7)); (LK[0] = SV[0], LK[1] = SV[1], LK[2] = SV[2], LK[3] = ax, LK[4] = ay, LK[5] = az, LK[6] = fx, LK[7] = fy, LK[8] = fz, fLook(UA + 8));
    if (si) { const b0 = UA; for (let i = 0; i < 9; i++) fMirW(b0 + i, b0 + i, CH); } }
  const LEGR = F64([-2.5, -0.25, 0.3, 2.1]);   // the knee's and the hock's range (the pistons are fitted to it)
  function legFK(si, a1, a2, a3, a4, toe, splay, out) { const PV = B.PV, TH = LEGB[si], SN = TH + 1, MTb = TH + 2, FT = TH + 3;
    a2 = a2 < LEGR[0] ? LEGR[0] : a2 > LEGR[1] ? LEGR[1] : a2; a3 = a3 < LEGR[2] ? LEGR[2] : a3 > LEGR[3] ? LEGR[3] : a3;
    fAt(TH, PV, LEG.hip[0], LEG.hip[1], LEG.hip[2]); fRx(TH, splay); fRz(TH, out || 0); fRy(TH, -a1); fAt(SN, TH, 0, 0, -LEG.L1); fRx(SN, -0.95 * splay); fRy(SN, -a2);   /* (BH-body: the thigh stands out from the hip and the shin comes back in under it: the knees apart, the feet a hip's width apart, not crossing under him) */ fAt(MTb, SN, 0, 0, -LEG.L2); fRy(MTb, -a3); fAt(FT, MTb, 0, 0, -LEG.L3); fRy(FT, -a4);
    /* (BH-body: the three front toes hang forward of the foot and close toward the sole as `toe` rises (their talons hook back and down); the hallux
       points back from the heel and closes forward to meet them) */
    for (let f = 0; f < 3; f++) { const F = TH + 4 + f; fAt(F, FT, 0.12, (f - 1) * 0.96, -LEG.foot); fRx(F, (f - 1) * 0.42); fRy(F, -1.6 + 0.9 * toe); }
    { const F = TH + 7; fAt(F, FT, -0.55, 0, -0.78); fRy(F, 1.75 - toe * 0.5); }
    fP(TH, LPIST.knee.ap[0], LPIST.knee.ap[1], LPIST.knee.ap[2]); let ax = SV[0], ay = SV[1], az = SV[2]; fP(SN, LPIST.knee.bp[0], LPIST.knee.bp[1], LPIST.knee.bp[2]); SV[6] = hypot(SV[0] - ax, SV[1] - ay, SV[2] - az); fD(PV, 0, 1, 0); const hx = SV[0], hy = SV[1], hz = SV[2];
    fP(SN, LPIST.knee.bp[0], LPIST.knee.bp[1], LPIST.knee.bp[2]); (LK[0] = ax, LK[1] = ay, LK[2] = az, LK[3] = SV[0], LK[4] = SV[1], LK[5] = SV[2], LK[6] = hx, LK[7] = hy, LK[8] = hz, fLook(TH + 8)); (LK[0] = SV[0], LK[1] = SV[1], LK[2] = SV[2], LK[3] = ax, LK[4] = ay, LK[5] = az, LK[6] = hx, LK[7] = hy, LK[8] = hz, fLook(TH + 9));
    fP(SN, LPIST.hock.ap[0], LPIST.hock.ap[1], LPIST.hock.ap[2]); ax = SV[0]; ay = SV[1]; az = SV[2]; fP(MTb, LPIST.hock.bp[0], LPIST.hock.bp[1], LPIST.hock.bp[2]); SV[7] = hypot(SV[0] - ax, SV[1] - ay, SV[2] - az);
    (LK[0] = ax, LK[1] = ay, LK[2] = az, LK[3] = SV[0], LK[4] = SV[1], LK[5] = SV[2], LK[6] = hx, LK[7] = hy, LK[8] = hz, fLook(TH + 10)); (LK[0] = SV[0], LK[1] = SV[1], LK[2] = SV[2], LK[3] = ax, LK[4] = ay, LK[5] = az, LK[6] = hx, LK[7] = hy, LK[8] = hz, fLook(TH + 11));
    if (si) { const b0 = TH; for (let i = 0; i < 12; i++) fMirW(b0 + i, b0 + i, PV); } }
  /* the limb pistons' lengths, fitted to the range the solver drives each joint through (as the wings') */
  (function fitLimbs() { fI(B.CH); fI(B.PV); let lo = 1e9, hi = 0;
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) for (let k = 0; k <= 4; k++) for (let w = 0; w < 2; w++) { armFK(0, 1.5 + i * 0.6, 4.2 + j * 0.75, -7 + k * 1.5, 0.3, 0, w, 0); lo = min(lo, SV[6]); hi = max(hi, SV[6]); }
    LPIST.arm.L = max(lo * 0.97, (hi + 0.3) / 2); LPIST.arm.ok = LPIST.arm.L <= lo && 2 * LPIST.arm.L - 0.25 >= hi; LPIST.arm.lo = lo; LPIST.arm.hi = hi; lo = 1e9; hi = 0; let lo2 = 1e9, hi2 = 0;
    for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) { legFK(0, 0.2, lerp(LEGR[0], LEGR[1], i / 10), lerp(LEGR[2], LEGR[3], j / 10), 0, 0, 0); lo = min(lo, SV[6]); hi = max(hi, SV[6]); lo2 = min(lo2, SV[7]); hi2 = max(hi2, SV[7]); }
    LPIST.knee.L = max(lo * 0.97, (hi + 0.3) / 2); LPIST.knee.ok = LPIST.knee.L <= lo && 2 * LPIST.knee.L - 0.25 >= hi; LPIST.knee.lo = lo; LPIST.knee.hi = hi;
    LPIST.hock.L = max(lo2 * 0.97, (hi2 + 0.3) / 2); LPIST.hock.ok = LPIST.hock.L <= lo2 && 2 * LPIST.hock.L - 0.25 >= hi2; LPIST.hock.lo = lo2; LPIST.hock.hi = hi2; })();

  /* a blade's cut by its phase: the wind-up, the cut itself (easing in: the blade accelerates through it), the shoulder that leads it */
  const cutW = p => sstep(0, 0.2, p) * (1 - sstep(0.22, 0.36, p)), cutC = p => { const x = cl((p - 0.22) / 0.3); return x * x * (1.6 - 0.6 * x) * (1 - sstep(0.62, 1, p)); }, cutS = p => sstep(0.06, 0.26, p) * (1 - sstep(0.6, 0.95, p));
  let AWC = null; const setP = i => { i *= 3; AWC[i] = SV[0]; AWC[i + 1] = SV[1]; AWC[i + 2] = SV[2]; };   // (an anchor from the last point a helper returned)
  let OCC_ = null, NOC = 0; const occ1 = (f, x, y, z, r) => { fP(f, x, y, z); OCC_[NOC * 4] = SV[0] * WS; OCC_[NOC * 4 + 1] = SV[1] * WS; OCC_[NOC * 4 + 2] = SV[2] * WS; OCC_[NOC * 4 + 3] = r * WS; NOC++; };
  const kOf = S => { const f = num(S && S.form, 0); return f >= 1.5 ? 3 : f >= 0.5 ? 2 : 1; };
  const arr = (A, i, d) => (A && A[i] != null && isFinite(A[i]) ? +A[i] : d);
  function newState() { return { t: 0.5, IN: new Float64Array(IN_N).fill(NaN), lod: -1, A: new Float64Array(NSK), aw: new Float64Array(ANCH.length * 3), ext: new Float64Array(4), tp: new Float64Array((NTL + 2) * 3), wph: 0, hd: 0, spin0: 0, K: 1, k: 1, zU: 0, xp: new Float32Array(16), wp: new Float32Array(6), occ: new Float32Array(48), nocc: 0, sail: new Float32Array(9), lockG: new Float32Array(8), tpu: new Float32Array(NTEN), first: true, out: null,
    tl: new Float64Array((NTL + NTR) * 6), tn: new Float64Array(NTEN * NKF * 6), cd: new Float64Array((NTL + NTR + NTEN * NKF) * 3), nk: 0, pvx: 0, pvy: 0, blink: 1, swDir: 1, wv: new Float32Array(4) }; }
  let LAST = null; const NOOPT = { lod: false, tile: 0, el: null, still: false, force: false };
  /* the pose's fields, read ONCE a solve into a flat array (ingest: the only code that looks at S, so pose objects of any shape cost the solver nothing);
     the array is also the pose's signature: an identical one means the frame already solved is still right (an anchor() after draw() solves nothing) */
  const IX = 56 + NTEN * 6, IN_N = IX + 29, I = { t: 0, k: 1, face: 2, yaw: 3, bank: 4, pitch: 5, z: 6, vx: 7, vy: 8, speed: 9, turn: 10, settle: 11, spread: 12, beat: 15, ph: 16, brake: 17, unfold: 18, pulse: 19, slashL: 25, slashR: 26, bladeGlow: 27, aim: 28, aimX: 29, aimY: 30,
    jaw: 31, look: 32, roar: 33, eye: 34, star: 35, open: 36, lock: 37, joint: 38, tmode: 39, tailK: 40, sweep: 41, spin: 42, conv: 43, tenGlow: 44, dis: 45, charge: 46, rm: 47, size: 48, lod: 49, tile: 50, el: 51, ten: 56,
    rear: IX, flare: IX + 1, twist: IX + 2, tuckL: IX + 3, tuckR: IX + 4, tfan: IX + 5, brace: IX + 6, recoil: IX + 7, shake: IX + 8, flinch: IX + 9, gust: IX + 10, gustX: IX + 11, gustY: IX + 12, coil: IX + 13, bow: IX + 14, windL: IX + 15, windR: IX + 16, point: IX + 17, gnd: IX + 23, vig: IX + 24, sK: IX + 25, sV: IX + 26, cph: IX + 27, lun: IX + 28 };
  const INB = new Float64Array(IN_N), NONE = -1e9;
  function ingest(S, size, lod, tile, el) { const N = INB; N[I.t] = num(S.t, 0); N[I.k] = kOf(S); N[I.face] = num(S.face, 1) >= 0 ? 1 : -1; N[I.yaw] = max(-1, min(1, num(S.yaw, 0.88))); N[I.bank] = num(S.bank, 0); N[I.pitch] = num(S.pitch, 0); N[I.z] = max(0, num(S.z, 0)); N[I.vx] = num(S.vx, 0); N[I.vy] = num(S.vy, 0);
    N[I.speed] = S.speed != null && isFinite(S.speed) ? max(0, +S.speed) : hypot(N[I.vx], N[I.vy]); N[I.turn] = max(-4, min(4, num(S.turnRate, 0))); N[I.settle] = cl(num(S.settle, 0)); const sp = S.spread; for (let i = 0; i < 3; i++) N[I.spread + i] = cl(arr(sp, i, SPREAD0[i]));
    N[I.beat] = S.beat != null && isFinite(S.beat) ? cl(+S.beat) : NONE; N[I.ph] = S.ph != null && isFinite(S.ph) ? +S.ph : NONE; N[I.brake] = cl(num(S.brake, 0)); N[I.unfold] = cl(num(S.unfold, 1)); const wp = S.wingPulse; for (let i = 0; i < 6; i++) N[I.pulse + i] = cl(arr(wp, i, 0));
    N[I.slashL] = cl(num(S.slashL, 0)); N[I.slashR] = cl(num(S.slashR, 0)); N[I.bladeGlow] = cl(num(S.bladeGlow, 0)); const hA = S.headAim; if (hA && isFinite(hA.x) && isFinite(hA.y)) { N[I.aim] = 1; N[I.aimX] = +hA.x; N[I.aimY] = +hA.y; } else { N[I.aim] = 0; N[I.aimX] = 0; N[I.aimY] = 0; }
    N[I.jaw] = cl(num(S.jaw, 0)); N[I.look] = cl(num(S.lookDown, 0)); N[I.roar] = cl(num(S.roar, 0)); N[I.eye] = cl(num(S.eye, 0.7)); N[I.star] = max(0, min(2, num(S.star, 0.6))); N[I.open] = cl(num(S.starOpen, 0)); N[I.lock] = cl(num(S.lock, 0)); N[I.joint] = max(0, min(2, num(S.jointGlow, 0.5)));
    const tm = TMODES[S.tailMode] || 0; N[I.tmode] = tm; N[I.tailK] = cl(num(S.tailK, tm ? 1 : 0)); N[I.sweep] = cl(num(S.sweep, 0)); N[I.spin] = num(S.spin, 0); N[I.conv] = cl(num(S.converge, 0)); N[I.tenGlow] = max(0, min(2, num(S.tendrilGlow, 0.6))); N[I.dis] = cl(num(S.dissolve, 0)); N[I.charge] = cl(num(S.charge, 0));
    N[I.rm] = S.rm || redM() ? 1 : 0; N[I.size] = size; N[I.lod] = lod; N[I.tile] = tile; N[I.el] = el;
    /* (BH-anim) the choreography's own fields (all optional, 0 when absent) */
    N[I.gnd] = cl(num(S.ground, 1)); N[I.cph] = S.corePh != null && isFinite(S.corePh) ? +S.corePh - floor(+S.corePh) : NONE; N[I.vig] = cl(num(S.vigor, 0)); N[I.sK] = cl(num(S.strokeK, 0)); N[I.lun] = max(-1, min(1, num(S.lunge, 0))); N[I.sV] = max(-1, min(1, num(S.stroke, 0))); N[I.rear] = cl(num(S.rear, 0)); N[I.flare] = cl(num(S.flare, 0)); N[I.twist] = max(-1, min(1, num(S.twist, 0))); N[I.tuckL] = cl(num(S.tuckL, 0)); N[I.tuckR] = cl(num(S.tuckR, 0)); N[I.tfan] = cl(num(S.tendrilFan, 0)); N[I.brace] = cl(num(S.brace, 0)); N[I.recoil] = cl(num(S.recoil, 0)); N[I.shake] = cl(num(S.shake, 0));
    N[I.flinch] = cl(num(S.flinch, 0)); N[I.gust] = cl(num(S.gust, 0)); N[I.gustX] = max(-1, min(1, num(S.gustX, 0))); N[I.gustY] = max(-1, min(1, num(S.gustY, 0))); N[I.coil] = cl(num(S.neckCoil, 0)); N[I.bow] = cl(num(S.bow, 0)); N[I.windL] = cl(num(S.windL, 0)); N[I.windR] = cl(num(S.windR, 0)); const wq = S.wingPoint; for (let i = 0; i < 6; i++) N[I.point + i] = cl(arr(wq, i, 0));
    const T = S.tendrils; for (let i = 0; i < NTEN; i++) { const o = I.ten + i * 6, E = T ? T[i] : null; if (E) { const has = E.x != null && isFinite(E.x) && isFinite(E.y); N[o] = has ? 1 : 0.5; N[o + 1] = has ? +E.x : 0; N[o + 2] = has ? +E.y : 0; N[o + 3] = has ? cl(num(E.tension, 1)) : 0; N[o + 4] = max(-1, min(1, num(E.pulse, -1))); N[o + 5] = has ? cl(num(E.wrap, 0)) : 0; } else { N[o] = 0; N[o + 1] = 0; N[o + 2] = 0; N[o + 3] = 0; N[o + 4] = -1; N[o + 5] = 0; } } }
  function solve0(S, size, opts) {
    opts = opts || NOOPT; const st = S._bh || (S._bh = newState()), lod = opts.lod ? 1 : 0, el = opts.el == null ? EL : opts.el, tile = opts.tile || (S.tile > 0 ? +S.tile : size / 3); ingest(S, size, lod, tile, el);
    const N = st.IN; let same = LAST === st && !opts.force; if (same) for (let i = 0; i < IN_N; i++) if (N[i] !== INB[i]) { same = false; break; } if (same) return st; N.set(INB);
    return solveA(st, size, lod, !!opts.still, el, tile);
  }
  /* (BH-anim) a chain's points follow their targets late: each a damped spring to its target (stiff at the root, loose at the tip), stepped in slices no
     longer than the stiffest spring allows (so 15, 30 and 60 frames a second trace nearly the same path). The points are held in the WORLD: his own
     travel this frame (shx, shy) is taken off them first, so a chain streams behind him as he flies and swings wide as he turns, and catches up with
     an overshoot when he stops. P: x, y, z and their speeds a point (from o); TG: the targets; lim: a guard only (root, tip): no point is ever
     further than that from its target, and a number gone wrong is put back on it */
  function follow(P, o, n, TG, w0, w1, z, dt, snap, shx, shy, lim0, lim1) {
    if (snap) { for (let i = 0; i < n; i++) { const a = o + i * 6, b = i * 3; P[a] = TG[b]; P[a + 1] = TG[b + 1]; P[a + 2] = TG[b + 2]; P[a + 3] = 0; P[a + 4] = 0; P[a + 5] = 0; } return; }
    if (!(dt > 0)) return;
    const ns = max(1, ceil(dt * max(w0, w1) * 1.25)), h = dt / ns, n1 = n > 1 ? 1 / (n - 1) : 0;
    for (let i = 0; i < n; i++) { const a = o + i * 6, b = i * 3, u = i * n1, w = w0 + (w1 - w0) * u, ww = w * w, dd = 2 * z * w, tx = TG[b], ty = TG[b + 1], tz = TG[b + 2];
      let x = P[a] + shx, y = P[a + 1] + shy, zz = P[a + 2], vx = P[a + 3], vy = P[a + 4], vz = P[a + 5];
      for (let s = 0; s < ns; s++) { vx += (ww * (tx - x) - dd * vx) * h; vy += (ww * (ty - y) - dd * vy) * h; vz += (ww * (tz - zz) - dd * vz) * h; x += vx * h; y += vy * h; zz += vz * h; }
      const ex = x - tx, ey = y - ty, ez = zz - tz, e2 = ex * ex + ey * ey + ez * ez, lim = lim0 + (lim1 - lim0) * u;
      if (!(e2 < lim * lim)) { if (e2 === e2) { const f = lim / sqrt(e2); x = tx + ex * f; y = ty + ey * f; zz = tz + ez * f; vx *= f; vy *= f; vz *= f; } else { x = tx; y = ty; zz = tz; vx = 0; vy = 0; vz = 0; } }   /* (never further than lim; a number gone wrong is put back on its target) */
      P[a] = x; P[a + 1] = y; P[a + 2] = zz; P[a + 3] = vx; P[a + 4] = vy; P[a + 5] = vz; } }
  /* (BH-anim) a path's points set evenly along it: the n points of T (from o, three numbers each) after its root (rx, ry, rz) are moved to equal
     steps of the path's own length. A curve drawn through a few control points crowds its points where the controls are close: a chain of equal
     links following them would be pushed past the next point there, and fold */
  function evenPath(T, o, n, rx, ry, rz) {
    const E = EVP; E[0] = rx; E[1] = ry; E[2] = rz; let tot = 0; for (let i = 0; i < n; i++) { const a = o + i * 3, b = i * 3 + 3; E[b] = T[a]; E[b + 1] = T[a + 1]; E[b + 2] = T[a + 2]; const l = sqrt((E[b] - E[b - 3]) * (E[b] - E[b - 3]) + (E[b + 1] - E[b - 2]) * (E[b + 1] - E[b - 2]) + (E[b + 2] - E[b - 1]) * (E[b + 2] - E[b - 1])); EVL[i] = l; tot += l; }
    if (!(tot > 1e-9)) return; const step = tot / n; let s = 0, acc = 0;
    for (let i = 0; i < n - 1; i++) { const d = (i + 1) * step; while (s < n - 1 && acc + EVL[s] < d) { acc += EVL[s]; s++; } const sl = EVL[s], f = sl > 1e-12 ? (d - acc) / sl : 0, a = o + i * 3, b = s * 3; T[a] = E[b] + (E[b + 3] - E[b]) * f; T[a + 1] = E[b + 1] + (E[b + 4] - E[b + 1]) * f; T[a + 2] = E[b + 2] + (E[b + 5] - E[b + 2]) * f; } }
  const EVP = new Float64Array(66 * 3), EVL = new Float64Array(66);
  /* (BH-anim) the chain itself: n links, each exactly L long, from (rx, ry, rz). The followed points (P, six numbers each from o: follow) are
     only ever springs after their targets; the chain takes each link's DIRECTION from one followed point to the next and lays the link at its
     full length along it, never under zmin (a link that would dip under is laid along the floor at its full length). So the chain is a plain
     function of the followed points: continuous in time (nothing is put back, nothing winds up against a correction), the same on a first frame
     or a still as in motion, and it cannot fold: a link turns back only if the followed points themselves do (two of them nearly on one another
     give no direction: there the link before is carried on). And a joint only bends so far (cb: the cosine of the most one link may turn from the
     link before): where the followed points do turn back on themselves (two shapes crossing as one gives way to the other, a curve pressed
     flat on the floor) the chain goes round in a loop of several links, bulging up rather than down, instead of folding at one joint. The
     joints go to OUT from oo (three numbers each). Last, no link swings round faster than a whip can (ma: the most it may turn this frame from
     where it lay the frame before, D from od: a loop pressed on the floor that must give way to one side or the other does so in a tenth of
     a second, it does not jump; ma < 0, a first frame or a still: as it falls). */
  function chainLay(P, o, n, rx, ry, rz, L, zmin, cb, OUT, oo, D, od, ma) {
    let px = rx, py = ry, pz = rz, qx = rx, qy = ry, qz = rz, lx = 0, ly = 0, lz = -1, has = false; const sh = 0.35 * L, sb = sqrt(max(0, 1 - cb * cb));
    for (let i = 0; i < n; i++) { const a = o + i * 6, bx = P[a], by = P[a + 1], bz = P[a + 2]; let vx = bx - qx, vy = by - qy, vz = bz - qz; const l = sqrt(vx * vx + vy * vy + vz * vz);
      if (l > 1e-9) { vx /= l; vy /= l; vz /= l; if (has && l < sh) { const w = l / sh; vx = lx + (vx - lx) * w; vy = ly + (vy - ly) * w; vz = lz + (vz - lz) * w; const d = sqrt(vx * vx + vy * vy + vz * vz); if (d > 1e-6) { vx /= d; vy /= d; vz /= d; } else { vx = lx; vy = ly; vz = lz; } } }
      else { vx = lx; vy = ly; vz = lz; }
      /* (the floor: from this joint a link may point no lower than vzm. The followed direction is first raised to it, keeping its heading) */
      const vzm = min(0.98, (zmin - pz) / L);
      if (vz < vzm) { const r = sqrt(1 - vzm * vzm); let hl = sqrt(vx * vx + vy * vy); if (hl > 1e-6) { vx *= r / hl; vy *= r / hl; } else { hl = sqrt(lx * lx + ly * ly); if (hl > 1e-6) { vx = lx * r / hl; vy = ly * r / hl; } else { vx = r; vy = 0; } } vz = vzm; }
      const ux = vx, uy = vy;
      /* (the joint's limit: the link turns no further from the one before it; a turn right back goes round over the top) */
      if (has) { const d = vx * lx + vy * ly + vz * lz; if (d < cb) { const bw = 0.25 * (cb - d) / (cb + 1); let ex = vx - d * lx - bw * lz * lx, ey = vy - d * ly - bw * lz * ly, ez = vz - d * lz + bw * (1 - lz * lz); const el = sqrt(ex * ex + ey * ey + ez * ez);
          if (el > 1e-6) { const f = sb / el; vx = lx * cb + ex * f; vy = ly * cb + ey * f; vz = lz * cb + ez * f; } else { vx = lx; vy = ly; vz = lz; }
          /* (and where the limit would take the link under the floor, it is raised to it on its own heading; a link the limit has left pointing
             straight down has no heading of its own: it takes the followed direction's) */
          if (vz < vzm) { const r = sqrt(1 - vzm * vzm), hl = sqrt(vx * vx + vy * vy), w = sstep(0.05, 0.35, hl), ul = sqrt(ux * ux + uy * uy); let hx = hl > 1e-6 ? vx / hl * w : 0, hy = hl > 1e-6 ? vy / hl * w : 0;
            if (ul > 1e-6) { hx += ux / ul * (1 - w); hy += uy / ul * (1 - w); } const h2 = sqrt(hx * hx + hy * hy); if (h2 > 1e-6) { vx = hx / h2 * r; vy = hy / h2 * r; } else if (ul > 1e-6) { vx = ux / ul * r; vy = uy / ul * r; } else { vx = r; vy = 0; } vz = vzm; } } }
      { const e = od + i * 3; if (ma >= 0) { const dx = D[e], dy = D[e + 1], dz = D[e + 2], c = vx * dx + vy * dy + vz * dz, cm = cos(ma);
          if (c < cm) { let ex = vx - c * dx, ey = vy - c * dy, ez = vz - c * dz, el = sqrt(ex * ex + ey * ey + ez * ez); if (el < 1e-5) { ex = -dz * dx; ey = -dz * dy; ez = 1 - dz * dz; el = sqrt(ex * ex + ey * ey + ez * ez); if (el < 1e-5) { ex = 1; ey = 0; ez = 0; el = 1; } }
            const f = sin(ma) / el; vx = dx * cm + ex * f; vy = dy * cm + ey * f; vz = dz * cm + ez * f;
            if (vz < vzm) { const r = sqrt(1 - vzm * vzm), hl = sqrt(vx * vx + vy * vy); if (hl > 1e-6) { vx *= r / hl; vy *= r / hl; vz = vzm; } } } }
        D[e] = vx; D[e + 1] = vy; D[e + 2] = vz; }
      const nx = px + vx * L, ny = py + vy * L, nz = pz + vz * L, c = oo + i * 3; OUT[c] = nx; OUT[c + 1] = ny; OUT[c + 2] = nz;
      lx = vx; ly = vy; lz = vz; has = true; px = nx; py = ny; pz = nz; qx = bx; qy = by; qz = bz; } }
  function solveA(st, size, lod, still, el, tile) { const N = st.IN, K = unitOf(size);
    const k = N[I.k], t = N[I.t]; let dt = st.first || still ? 0 : t - st.t; if (!(dt >= 0) || dt > 0.5) { st.first = true; dt = 0; } if (dt > 0.1) dt = 0.1; const snap = still || st.first; st.first = false; st.t = t; st.lod = lod; st.K = K; st.k = k; LAST = st;
    const A = st.A, rm = N[I.rm] > 0.5, live = rm ? 0.3 : 1, zq = rm ? 1 : 0, xT = tile / K, zT = tile / (CE * K), yT = tile / (SE * K);
    /* ---- inputs, eased ---- */
    const dis = N[I.dis], unf = s1(A, SK.unf, N[I.unfold], 14, dt, snap), chg = s1(A, SK.chg, N[I.charge], 8, dt, snap);
    /* (BH-motion) his weight: every ease below is slow and heavy while he flies and quick while he fights (S.vigor 1: a cast's own snap; it comes at once and leaves slowly) */
    const vig = s1(A, SK.vig, N[I.vig], N[I.vig] > A[SK.vig] ? 24 : 2.4, dt, snap), hv = (a, b) => a + (b - a) * vig;
    const face = N[I.face], hdT = face > 0 ? N[I.yaw] * PI / 2 : PI - N[I.yaw] * PI / 2;
    /* (the Sweep's spin is followed at up to 26 rad/s: the turn itself peaks near 17 and is followed exactly; a spin cut short swings home, it never snaps. A whole turn more or less is the same heading) */
    let spinV = 0; if (snap) st.spin0 = N[I.spin]; else if (dt > 0) { const d = angD(N[I.spin], st.spin0), m = 26 * dt, e = d > m ? m : d < -m ? -m : d; st.spin0 += e; spinV = e / dt; if (st.spin0 > 50 || st.spin0 < -50) st.spin0 = angD(st.spin0, 0); } const spin = st.spin0;
    if (snap) { st.hd = hdT; A[SK.hdV] = 0; } else if (dt > 0) { const n = ceil(dt / 0.018), h = dt / n, w = hv(2.7, 5.5); for (let i = 0; i < n; i++) { let d = angD(hdT, st.hd); if (abs(d) > 2.6) d = abs(d) * (abs(A[SK.hdV]) > 0.05 ? sign(A[SK.hdV]) : cos(st.hd) >= 0 ? 1 : -1); let ac = w * w * d - 2 * 0.92 * w * A[SK.hdV]; const am = hv(5, 30); ac = ac > am ? am : ac < -am ? -am : ac; A[SK.hdV] += ac * h; st.hd += A[SK.hdV] * h; } }   /* (BH-motion: he turns like a ship: into it slowly, round, and out of it with a hair of overshoot) */
    const hd = st.hd, hdS = hd + spin;
    const tk = N[I.tailK], tmode = N[I.tmode], swK = tmode === 2 ? tk : 0;
    const vwx = s1(A, SK.vwx, N[I.vx] * xT, 5, dt, snap), vwy = s1(A, SK.vwy, N[I.vy] * yT, 5, dt, snap), ch = cos(hd), sh = sin(hd), vfT = (vwx * ch + vwy * sh) / xT, vlT = (-vwx * sh + vwy * ch) / xT;
    const spd = s1(A, SK.spd, N[I.speed], 5, dt, snap), trn = s2(A, SK.trn, N[I.turn], 7, 0.75, dt, snap);
    /* (his travel this frame, off the chains that are held in the world; how hard he speeds up or slows, in the heading's frame) */
    let shx = 0, shy = 0, axr = 0, ayr = 0; if (!snap && dt > 0) { shx = -N[I.vx] * xT * dt; shy = -N[I.vy] * yT * dt; axr = max(-40, min(40, (N[I.vx] - st.pvx) / dt)); ayr = max(-40, min(40, (N[I.vy] - st.pvy) / dt)); } st.pvx = N[I.vx]; st.pvy = N[I.vy];
    const acx = s1(A, SK.acx, axr, 7, dt, snap), acy = s1(A, SK.acy, ayr, 7, dt, snap), af = acx * ch + acy * sh, al = -acx * sh + acy * ch;
    const bankT = N[I.bank] - trn * 0.11 - max(-0.35, min(0.35, vlT * 0.05 + al * 0.026)), bank = s2(A, SK.bank, max(-0.9, min(0.9, bankT)), hv(3.1, 5.2), 0.62, dt, snap), bankLead = bankT - bank;
    const pitchT = N[I.pitch] + 0.06 + 0.3 * sstep(0.2, 4.5, spd) * (vfT >= -0.2 ? 1 : -0.4) + 0.018 * max(-10, min(8, af)), pitch = s2(A, SK.pitch, max(-0.6, min(1.25, pitchT)), hv(2.8, 4.6), 0.72, dt, snap);   /* (BH-motion: he leans into a start and rears back against a stop) */
    const sag = s2(A, SK.sag, N[I.settle], 8, 0.42, dt, snap), jawI = s1(A, SK.jaw, N[I.jaw], 22, dt, snap), look = s2(A, SK.look, N[I.look], 9, 0.8, dt, snap), roar = s1(A, SK.roar, N[I.roar], 12, dt, snap);
    const open = s2(A, SK.open, N[I.open], 9, 0.6, dt, snap), conv = s1(A, SK.conv, N[I.conv], 10, dt, snap), brake = s2(A, SK.brake, N[I.brake], hv(4.5, 8), 0.7, dt, snap), lock = s1(A, SK.lock, N[I.lock], 16, dt, snap);
    /* the choreography's channels: the eased value of each (some spring past their mark and settle: a flare, a recoil, the shock front) */
    const rear = s2(A, SK.rear, N[I.rear], 11, 0.7 + 0.3 * zq, dt, snap), flare = s2(A, SK.flare, N[I.flare], 13, 0.5 + 0.5 * zq, dt, snap), twist = s2(A, SK.twist, N[I.twist], 15, 0.6 + 0.4 * zq, dt, snap), hipT = s2(A, SK.hipT, N[I.twist], 24, 0.62 + 0.38 * zq, dt, snap),
      /* (BH-motion: S.lunge -1..1: the whole body gathered back and down / thrown forward into a blow. The hips take it first, the chest after them, the wings and the tail last; each runs a little past and settles) */
      lunH = s2(A, SK.lunH, N[I.lun], 19, 0.55 + 0.45 * zq, dt, snap), lunge = s2(A, SK.lun, N[I.lun], 13, 0.5 + 0.5 * zq, dt, snap), lunL = lunH - lunge;
    const tuckL = s1(A, SK.tuckL, N[I.tuckL], 12, dt, snap), tuckR = s1(A, SK.tuckR, N[I.tuckR], 12, dt, snap), tfan = s2(A, SK.tfan, N[I.tfan], 14, 0.62, dt, snap), brace = s1(A, SK.brace, N[I.brace], 16, dt, snap);
    const rec = s2(A, SK.rec, N[I.recoil], 12, 0.38 + 0.6 * zq, dt, snap), flinch = cl(s2(A, SK.flinch, N[I.flinch], 20, 0.8, dt, snap)), gust = s2(A, SK.gust, N[I.gust] * (rm ? 0.5 : 1), 9, 0.4 + 0.6 * zq, dt, snap);
    const coil = s2(A, SK.coil, N[I.coil], 8, 0.85, dt, snap), bow = s1(A, SK.bow, N[I.bow], 7, dt, snap), shake = rm ? 0 : N[I.shake], windL = s1(A, SK.windL, N[I.windL], 26, dt, snap), windR = s1(A, SK.windR, N[I.windR], 26, dt, snap);
    /* (where the shock front blows to, in the world: the pose's own direction, else straight back along his heading) */
    { let gx = N[I.gustX], gy = N[I.gustY]; const gl = hypot(gx, gy); if (gl > 0.05) { gx /= gl; gy /= gl; } else { gx = -cos(hdS); gy = -sin(hdS); } s1(A, SK.gwx, gx, 6, dt, snap || N[I.gust] > 0 && abs(A[SK.gust]) < 0.02); s1(A, SK.gwy, gy, 6, dt, snap || N[I.gust] > 0 && abs(A[SK.gust]) < 0.02); }
    const gwx = A[SK.gwx], gwy = A[SK.gwy], gf = gwx * cos(hdS) + gwy * sin(hdS), gl2 = -gwx * sin(hdS) + gwy * cos(hdS);   // (the same in his own frame: along his nose, to his left)
    /* ---- the stroke: its strength from the beat (a soft beat still shows: the curve lifts the low end), a climb beats harder ---- */
    const zU = s2(A, SK.zu, N[I.z] * zT, hv(4.2, 9), 0.74, dt, snap), climb = max(-1, min(1, A[SK.zu + 1] / (2.2 * zT))); st.zU = zU;
    const beatIn = N[I.beat] > NONE ? N[I.beat] : 0.35 + 0.4 * sstep(0.2, 4, spd), beat = s1(A, SK.beat, beatIn, hv(6, 24), dt, snap) * (1 - 0.85 * sstep(0.2, 0.9, lock));
    const amp = min(1.15, pow(max(0, beat), 0.7) * (1 + 0.25 * max(0, climb))), sK = s1(A, SK.sK, N[I.sK], 40, dt, snap), mig = vig * sstep(0.8, 1, beat), sV = s1(A, SK.sV, N[I.sV], 40, dt, snap || sK < 0.01), rmQ = rm ? 0.42 : 1;
    if (N[I.ph] > NONE) st.wph = N[I.ph]; else if (dt > 0) st.wph += dt * (lerp(0.4, 0.56, sstep(0.2, 4.5, spd)) + 0.1 * max(0, climb)) * (rm ? 0.7 : 1); const wph = st.wph;
    const uf = sstep(0.2, 0.9, unf), ampM = amp * (1 - sstep(0.32, 0.62, lock)) * (1 - 0.7 * brace) * uf * rmQ, qbT = strokeQ(amp * (1 - sstep(0.32, 0.62, lock)) * (1 - 0.7 * brace)) * HQ * uf * rmQ, qb = s1(A, SK.qb, qbT, qbT > A[SK.qb] ? hv(3.5, 12) : 10, dt, snap) * (1 - sK);   // (qb: the body's share of the stroke, 1 in the hover)
    /* ---- the root: the heading, the hover height (each downstroke lifts him: lowest as it begins, highest a little after it ends), the lean into
       travel, the bank; a recoil throws him back and up, the shock front carries him with it, the brace against the beam trembles ---- */
    /* (BH-motion: heaved up, and a little forward, by each power stroke, late; then he sinks slowly until the next) */
    const heave = 4.7 * (1 + 0.45 * mig) * qb * cyc(CY_H, wph) + 0.4 * sin(t * 0.61) * live * uf, surge = 2 * qb * cyc(CY_H, wph - 0.05) + 0.4 * sin(t * 0.37) * live * uf;
    /* (a clock that runs at a changing speed is added up, never t times that speed: late in a long fight the smallest change of speed would throw it whole turns) */
    if (snap) { A[SK.brP] = t * 1.02; A[SK.srP] = t * 0.5; A[SK.cvP] = 0; A[SK.wvP] = t; } else if (dt > 0) { A[SK.brP] += dt * (1.02 + 0.9 * chg); A[SK.srP] += dt * (0.5 + 2.2 * open); A[SK.cvP] += dt * 5 * conv; A[SK.wvP] += dt * (0.9 + 0.1 * sin(t * 0.21)); }
    const breath = sin(A[SK.brP] + 0.4 * sin(t * 0.23)) * (rm ? 0.5 : 1) * uf;
    const shx2 = shake * (sin(t * 83.1) + 0.6 * sin(t * 131.7 + 1.3)) * 0.1, shz2 = shake * (sin(t * 97.3 + 2) + 0.6 * sin(t * 149.1)) * 0.1;
    fI(HDG); fRz(HDG, hdS);
    fAt(ROOT, HDG, -3.8 * rec - 1.2 * rear + shx2 + surge + 7.5 * lunge, 0, BASEH + zU + heave - 2.2 * lunge * lunge - 1.4 * max(0, -lunge) - 2.6 * sag + 1.3 * rec + 0.9 * rear - 0.9 * flinch - 1.2 * bow + shz2);
    FR[ROOT * 12 + 9] += gwx * 3.2 * gust; FR[ROOT * 12 + 10] += gwy * 3.2 * gust; FR[ROOT * 12 + 11] += 1.1 * gust;
    fRz(ROOT, 0.24 * hipT); fRy(ROOT, pitch + 0.22 * lunge + 0.1 * sag - 0.36 * rear - 0.2 * rec + 0.2 * gf * gust + 0.22 * flinch + 0.3 * bow + 0.085 * qb * cyc(CY_E, wph - 0.05)); fRx(ROOT, bank + 0.2 * gl2 * gust);
    const CH = B.CH, AB = B.AB, PV = B.PV, slL = N[I.slashL], slR = N[I.slashR];
    const shL = sL(A, SK.shd, cutS(slL), 14, dt, snap), shR = sL(A, SK.shd + 1, cutS(slR), 14, dt, snap), dropS = sstep(0.05, 0.3, N[I.sweep]) * (1 - sstep(0.8, 1, N[I.sweep])) * swK;
    /* (the body follows the head: the chest turns a sixth of the way to where he looks, late, the hips less: he faces what he fights, and his wings stay presented) */
    const cyaw = s2(A, SK.cyaw, (N[I.aim] > 0.5 ? 0.18 : 0.05) * max(-1.2, min(1.2, A[SK.hax])) * (1 - swK) * (1 - 0.7 * conv) * (1 - bow), 5, 0.8, dt, snap);
    fCp(CH, ROOT); fRz(CH, -0.36 * (shL - shR) + 0.2 * (windL - windR) + 0.55 * twist - 0.24 * hipT + cyaw); fRx(CH, -0.3 * dropS); fRy(CH, 0.12 * (shL + shR) + 0.1 * look - 0.12 * roar - 0.1 * rear - 0.12 * lunL - 0.026 * breath + 0.05 * qb * (cyc(CY_E, wph) - cyc(CY_E, wph - 0.05))); FSC[CH] = 1 + 0.026 * breath;
    fAt(AB, CH, ABJ[0], ABJ[1], ABJ[2]); fRy(AB, -0.05 - 0.3 * pitch + 0.1 * look + 0.14 * sag + 0.2 * rear + 0.14 * lunL + 0.11 * qb * (cyc(CY_E, wph - 0.13) - cyc(CY_E, wph - 0.05)) + 0.015 * breath); fRx(AB, -0.3 * bank + 0.22 * dropS); fRz(AB, 0.2 * (shL - shR) - 0.05 * trn - 0.27 * twist + 0.12 * hipT - 0.45 * cyaw); FSC[AB] = 1 - 0.01 * breath;
    fAt(PV, AB, PVJ[0], PVJ[1], PVJ[2]); fRy(PV, 0.07 - 0.26 * pitch + 0.16 * sag + 0.18 * rear + 0.16 * lunL - 0.1 * lunge + 0.13 * qb * (cyc(CY_E, wph - 0.23) - cyc(CY_E, wph - 0.13))); fRx(PV, -0.22 * bank + 0.12 * dropS); fRz(PV, -0.1 * trn - 0.28 * twist + 0.12 * hipT - 0.25 * cyaw);
    FSC[B.CX1] = k >= 2 ? 1 : 0; FSC[B.CX2] = k >= 3 ? 1 : 0; fCp(B.CX1, CH); fCp(B.CX2, CH);
    AV[V.rear] = rear; AV[V.flare] = flare; AV[V.twist] = twist; AV[V.tuckL] = tuckL; AV[V.tuckR] = tuckR; AV[V.tfan] = tfan; AV[V.brace] = brace; AV[V.rec] = rec; AV[V.shake] = shake; AV[V.flinch] = flinch; AV[V.gust] = gust; AV[V.gwx] = gwx; AV[V.gwy] = gwy;
    AV[V.coil] = coil; AV[V.bow] = bow; AV[V.heave] = heave; AV[V.amp] = ampM; AV[V.wph] = wph; AV[V.breath] = breath; AV[V.climb] = climb; AV[V.af] = af; AV[V.al] = al; AV[V.shx] = shx; AV[V.shy] = shy; AV[V.rm] = zq; AV[V.brake] = brake; AV[V.qb] = qb; AV[V.vig] = vig; AV[V.surge] = surge; AV[V.mig] = mig; AV[V.lunge] = lunge; AV[V.lunL] = lunL; AV[V.cut] = shL - shR;
    { const u = wph - PW0, wv = st.wv; wv[0] = u - floor(u); wv[1] = cyc(CY_P, wph) * (1 - sK); wv[2] = cyc(CY_H, wph) * (1 - sK); wv[3] = qb; }   /* (BH-motion: the stroke, for whatever should beat in step with his wings: stroke(S)) */
    /* ---- the wings. Arrival unfurls the pairs in turn (main, upper, lower; the left a moment before the right) from a cloak wrapped forward round
       him. In flight each pair has its part of the stroke (WROLE) and each wing its own small lateness; the wing folds and its elbow flexes on the
       recovery, the fingers spread on the downstroke and close on the way up, the hand and then each finger follow the arm late. Over that: the
       blades' cuts, the lower pair's brake, the set poses (flare, point, tuck, brace, flinch), the shock front, the joints locking in turn ---- */
    const dph = 0.011 + 0.006 * sin(t * 0.31) * live,   /* (the left wing leads the right by a twentieth of a second or so, never by quite the same) */
      turnK = max(-1, min(1, 0.35 * trn + 1.2 * bank));
    for (let w = 0; w < 3; w++) { const u0 = w === 1 ? 0.16 : w === 0 ? 0.38 : 0.58, lk = sstep(0.12 + 0.2 * w, 0.42 + 0.2 * w, lock), lk1 = sstep(0, 0.4, lk), lk2 = sstep(0.3, 0.7, lk), lk3 = sstep(0.6, 1, lk), click = (bumpS(lk, 0.2) + bumpS(lk, 0.5) + bumpS(lk, 0.8)) * (1 - zq);
      const spIn = N[I.spread + w], RA = WROLE[w * 6], off = WROLE[w * 6 + 1], foldK = WROLE[w * 6 + 2], flexK = WROLE[w * 6 + 3], tilt = WROLE[w * 6 + 4], trl = WROLE[w * 6 + 5], aMod = 1 + (0.09 * sin(t * 0.53 + w * 2.1) + 0.05 * sin(t * 0.91 + w * 1.3)) * live, nf = NFG[w];
      st.lockG[w] = lk; let vaS = 0, upS = 0;
      for (let si = 0; si < 2; si++) { const sgn = si ? -1 : 1, wi = w * 2 + si, uk = sstep(u0 + 0.04 * si, u0 + 0.04 * si + 0.34, unf);
        const sl = w === 1 ? (si ? slR : slL) : 0, osl = w === 1 ? (si ? slL : slR) : 0; let cwv = 0, cc = 0, ccE = 0, ccH = 0;
        if (w === 1) { cwv = sL(A, SK.slash + si * 2, max(cutW(sl), (si ? windR : windL) * (1 - sstep(0.2, 0.34, sl))), 20, dt, snap); cc = sL(A, SK.slash + si * 2 + 1, cutC(sl), 24, dt, snap); ccE = s1(A, SK.ccE + si, cc, 26, dt, snap); ccH = s1(A, SK.ccH + si, ccE, 22, dt, snap); }   /* (the cut's curves are followed at the blade's own top speed, never jumped to: a cast cut short lets the blade swing home) */
        const cut = max(cwv, sstep(0, 0.3, cc));
        const pt = s2(A, SK.pt + wi * 2, N[I.point + wi], 24, 0.45 + 0.5 * zq, dt, snap), ptc = cl(pt), tuck = si ? tuckR : tuckL;
        /* the stroke of this wing: its strength (a locked, pointing, braced, shielding or cutting wing holds still), its own place in the cycle */
        const aT = amp * aMod * (1 - lk) * (1 - 0.85 * ptc) * (1 - 0.7 * brace) * (1 - 0.85 * flinch) * (1 - cut) * (1 - 0.5 * cl(gust)) * uk * (1 + 0.14 * sgn * turnK), aS = s1(A, SK.aS + wi, aT, aT > A[SK.aS + wi] ? hv(3.5, 15) : 13, dt, snap);   /* (a wing let go of a held pose comes back into the stroke by its weight; it never snaps into it) */
        /* (BH-motion: E where the wing is, sweeping back to front; e1, e2 the forearm's and the hand's own places, later; pw the power, fe the feathering. S.stroke / S.strokeK hold it at a set place: a cast's gathering) */
        const phs = wph - off - sgn * dph, fK = 1 - sK, qr = strokeQ(aS) * (1 - 0.35 * brake) * rmQ * (1 + 0.22 * mig), q = RA * qr * (w === 2 ? (1 - 0.6 * sstep(1.5, 5, spd)) * (1 - 0.6 * mig) : w === 1 ? 1 - 0.08 * sstep(1.5, 5, spd) : 1), qn = qr * HQ, E = cyc(CY_E, phs) * fK + sV * sK, Ee = cyc(CY_E, phs - WLAG[0]), Ew = cyc(CY_E, phs - WLAG[1]), e1 = (Ee - cyc(CY_E, phs)) * fK, e2 = (Ew - Ee) * fK, cu = (cyc(CY_C, phs - 0.03) * fK + max(0, sV) * sK) * min(1.06, qn) * CUPK[w], pw = cyc(CY_P, phs - 0.02) * fK, fe = cyc(CY_F, phs) * fK * min(1.2, qn);
        vaS += cyc(CY_P, phs - 0.075) * fK * qn * 0.5; upS += fe * 0.5;
        let sp = lerp(spIn, 1, lk1) * uk * (1 + 0.1 * sin(PI * uk) * (1 - uk)) + 0.06 * sag * (w === 1 ? 1 : 0.5);
        if (w === 2) sp = max(sp, 0.92 * brake * uk); if (w === 1) sp = lerp(sp, 1.0, cut * uk) * (1 - 0.3 * (si ? shL : shR) * (1 - cc));
        sp = lerp(sp, 1.1, ptc * uk); sp += 0.13 * flare * uk; sp *= (1 - 0.55 * tuck) * (1 - 0.45 * bow); sp = lerp(sp, FLIN_SP[w], flinch); sp = lerp(sp, 1.08, brace * uk);
        sp = s2(A, SK.sp + wi * 2, sp, 12, 0.72 + 0.2 * zq, dt, snap); sp *= 1 - foldK * fe;
        const tr = shake * (sin(t * 71.3 + wi * 2.3) + 0.6 * sin(t * 113.9 + wi)), fl2 = gust * 0.03 * sin(t * 23 + wi * 1.9) * (1 - zq);
        const flap = (w === 0 ? 0.17 - 0.09 * cl(gust) : w === 1 ? 0.1 + 0.1 * min(1, qn) + 0.3 * (1 - spIn) : -0.08) - tilt * qr * E * ((1 - 0.9 * cl(flare)) * (1 - mig) - 1.3 * mig * sstep(-0.7, 0.5, E)) - 0.22 * sag * (w === 1 ? 1 : 0.6) + (w === 0 ? -0.45 : w === 2 ? 0.25 : 0.05) * bank * sgn + 0.1 * bankLead * sgn + (w === 2 ? 0.3 : 0.08) * brake + 0.6 * cwv - 1.02 * cc + 0.2 * roar * (w === 0 ? 1 : 0.4) + (1 - uk) * (w === 0 ? 0.3 : -0.2)
          + FLARE_F[w] * flare + POINT_F[w] * pt + TUCK_F[w] * tuck + BRACE_F[w] * brace + FLIN_F[w] * flinch + GUST_F[w] * gust + 0.16 * rear * (w === 2 ? -0.6 : 1) + 0.02 * tr + fl2 + 0.03 * click - 0.05 * lk3;
        const swA = -(w === 0 ? q * (E - 0.42 * (E + sqrt(E * E + 0.06))) : (q - max(0, q - 0.7) * sstep(-0.6, 0.6, E)) * E + 0.1 * mig * (1 - sK) * CUPE(E)) - 1.2 * spIn * foldK * fe * (w === 1 ? 0.8 : 1) + (w === 1 ? 0.02 + 0.13 * cu : w === 0 ? 0.25 + 0.3 * max(shL, shR) : 0) + (w === 2 ? -0.55 : w === 1 ? -0.3 : -0.12) * brake + 0.5 * cwv - 1.72 * cc + 0.25 * pitch * (w === 1 ? 0.6 : 1) - (w === 0 ? -0.06 : 0.12) * roar - 0.22 * conv * (w === 1 ? 0.2 : 0.5)
          - (w === 0 ? -0.12 : w === 1 ? -0.06 : 0.1) * flare - (w === 1 ? 0.3 : w === 0 ? 0.02 : 0.16) * pt + 0.55 * tuck - (w === 0 ? -0.1 : w === 1 ? 0.03 : 0.26) * brace + (w === 1 ? 0.3 * (si ? shL : shR) * (1 - cut) : w === 2 ? 0.22 * (shL + shR) : 0) + 0.3 * lunL * (w === 0 ? 0.6 : 1) * (1 - cut) - 0.3 * rec * (w === 0 ? -0.3 : 1) * (1 - brace) + FLIN_SW[w] * flinch + 0.75 * gf * gust * -1 + 0.2 * bow + 0.12 * sstep(1, 5, spd) * (w === 2 ? 0 : w === 1 ? 0.2 : 1) - (w === 0 ? -0.14 : w === 1 ? -0.04 : 0.12) * rear + (w === 0 ? 0.16 * dropS : 0);   /* (the upper pair gives way backward, clear of the horns, where the others come forward) */
        const twistW = (w === 1 ? 0.16 : 0.08) * pw * qn + (w === 1 ? FEATH : 0.5 * FEATH) * fe + (w === 2 ? 0.5 : 0.1) * brake - 0.45 * cc + 0.2 * cwv + 0.18 * brace - 0.25 * flinch + 0.25 * gf * gust + 0.03 * tr;
        const lagW = 0.34 * cwv - 0.22 * cc + 0.2 * gust, camW = 0.1 * cc + 0.3 * gust * -gf;
        WBE[0] = max(-0.42, min(0.42, 0.85 * trl * q * e1 + 0.12 * cu + 0.75 * (ccE - cc))); const flexW = max(-0.2, min(0.76, flexK * fe + (w === 1 ? 0.38 * cu : 0) + 0.3 * sag + 0.3 * cwv + 0.35 * flinch - 0.08 * ptc - 0.06 * lk2 + 0.2 * tuck)), fanW = -0.16 * cc + 0.09 * pw * qn - 0.1 * fe + 0.12 * flare - 0.14 * ptc + 0.08 * lk3 + 0.08 * brace;
        /* (each finger reads the stroke a little later than the hand, the trailing ones last: the fan ripples and the tips whip) */
        for (let j = 0; j < nf; j++) { const kj = nf > 1 ? j / (nf - 1) : 0, lj = WLAG[1] + lerp(WLAG[2], WLAG[3], kj), e3 = (cyc(CY_E, phs - lj) - Ew) * fK, cl0 = cyc(CY_F, phs - 0.05 * kj) * fK * min(1.2, qn); WFC[j] = (trl * q * (e2 * (0.75 + 0.2 * kj) + e3 * 0.8) + 0.8 * (ccH - ccE) * (0.8 + 0.4 * kj) + (0.28 + 0.2 * mig) * cu * (1 - 0.95 * kj)) * (1 - lk3); WFA[j] = ((w === 1 ? (0.2 + 0.24 * kj) * cu : 0) + 0.12 * (cl0 - fe) * (kj - 0.3)) * (1 - lk3); }   /* (the cupping lifts the trailing ribs, so the wing's lower edge is drawn up clear of his arms, his legs and the star; the forearm is held low and out there, so the hub passes outside and under the great horns, while the blades keep their height; and curls the leading blades in most, the trailing ribs hardly: the wing closes round the front like a hand, and its lower edge stays clear of his arms) */
        WFS[w] = WFORM[(k - 1) * 3 + w]; wingFK(w, si, sp, flap, swA, twistW, lagW, camW, flexW, fanW); }
      /* the membranes: they belly with the stroke (the air's push on the way down, slack on the way up), flutter in travel and in the shock front */
      const sl = st.sail; sl[w * 3] = t % 1000; sl[w * 3 + 1] = (0.1 + 0.3 * cl(spd / 5) + 0.35 * upS + 1.2 * cl(gust) + 0.5 * shake) * (rm ? 0.5 : 1); sl[w * 3 + 2] = max(-3.4, min(2.2, -3.1 * vaS * (0.35 + 0.65 * RA) + 0.7 * upS - 1.4 * brake - 1.8 * gust * gf + 0.5 * flare)); }
    for (let j = 0; j < 6; j++) { WFA[j] = 0; WFC[j] = 0; } WBE[0] = 0;
    return solveB(st, dt, snap, K, k, t, live, xT, yT, zT, hd, hdS, spinV, tmode, tk, swK, vwx, vwy, spd, trn, bank, bankLead, pitch, sag, jawI, look, roar, open, conv, lock, unf, chg, dis, lod, el, face);
  }
  /* the solver's second half: the neck and head, the foreclaws and legs, the star, the tail, the tendrils, the anchors and extents */
  const NB0 = F64([0.35, 0, 3.9]), HJ0 = F64([NB0[0] + (5.0 - NB0[0]) * NKS + 2.6, 0, NB0[2] + (17.2 - NB0[2]) * NKS - 0.95]), NKC = new Float64Array(12);   /* (BH-anim: the head is carried high over the chest on a proud S of a neck, as in the paintings: it was at 3.3 forward, 10.6 up, low enough to hide the neck behind the jaw and the breast plates) */
  const clr = (v, a, b) => (v < a ? a : v > b ? b : v);
  const GAZE = 0.78;   // (BH-motion: how far his resting look is turned from his own side toward the viewer: 0.78 to 1, about 38 degrees: both sides of his face show, and the two level horns do not hide one another as in profile; his slow looks move round this)
  /* (BH-body) the legs against the floor: HANG = [the hip's height (units) at which they start to draw up, the range over which they fold], CROUCH the
     folded pose (thigh, knee, hock, foot, toes) they come to at the floor */
  const LG = new Float64Array(12);
  const HANG = F64([31, 19.7]), CROUCH = F64([1.7, -2.5, 2.08, -1.1, -0.7]);
  function solveB(st, dt, snap, K, k, t, live, xT, yT, zT, hd, hdS, spinV, tmode, tk, swK, vwx, vwy, spd, trn, bank, bankLead, pitch, sag, jawI, look, roar, open, conv, lock, unf, chg, dis, lod, el, face) {
    const A = st.A, N = st.IN, CH = B.CH, AB = B.AB, PV = B.PV, HD = B.HD, JW = B.JW; AWC = st.aw;
    const rear = AV[V.rear], coil = AV[V.coil], bow = AV[V.bow], flinch = AV[V.flinch], rec = AV[V.rec], gust = AV[V.gust], brace = AV[V.brace], heave = AV[V.heave], amp = AV[V.amp], wph = AV[V.wph], qb = AV[V.qb], breath = AV[V.breath], shake = AV[V.shake], af = AV[V.af], zq = AV[V.rm], twist = AV[V.twist];
    /* ---- the head: where it looks (headAim: a point on the floor; else the facing side, scanning slowly, with a quick glance now and then), the
       neck's curve to it. The head is steadier than the body (the neck takes up most of each stroke's heave); the neck coils back before the head
       drops to fire; a bow tucks it to the chest, a flinch ducks it ---- */
    fP(CH, HJ0[0] + 2.4 * look - 0.5 * roar + 0.5 * conv - 2.5 * coil * (1 - 0.6 * look) + 0.9 * rear - 0.8 * bow - 1.2 * flinch - 0.9 * rec, HJ0[1], HJ0[2] - 1.9 * look + 0.9 * roar - 0.4 * sag - 0.5 * conv + 1.0 * coil - 2.6 * bow - 1.6 * flinch + 0.4 * rear + 0.22 * breath); let jx = SV[0], jy = SV[1], jz = SV[2] + 0.7 - 0.14 * heave;   /* (BH-motion: the neck gives a little to each stroke; more than this would stretch and crush it: his head is steady because its AIM is; 0.7: so the length, 0.80 of the long neck, is the mean of a stroke) */
    /* (the skull's base is never nearer the neck's root than the neck can fold: every channel at once must not crush it) */
    { fP(CH, NB0[0], NB0[1], NB0[2]); const ex = jx - SV[0], ey = jy - SV[1], ez = jz - SV[2], el2 = hypot(ex, ey, ez); if (el2 < 9.4 * NKS) { const f = el2 > 1e-6 ? 9.4 * NKS / el2 : 1; if (el2 > 1e-6) { jx = SV[0] + ex * f; jy = SV[1] + ey * f; jz = SV[2] + ez * f; } else jz = SV[2] + 9.4 * NKS; } }   /* (BH-head: the longer neck folds no nearer than this) */
    let ax, ay, az; const hA = N[I.aim] > 0.5, chd = cos(hdS), shd = sin(hdS);
    if (hA) { ax = N[I.aimX] / K - jx; ay = (N[I.aimY] / K + 1.5 * CE) / SE - jy; az = 1.5 - jz; ay += 0.5 * (1 - AV[V.vig]) * hypot(ax, ay); }   /* (only watching, he keeps his face a little to the viewer; a cast looks straight at its mark) */
    else { /* (BH-motion: he looks slowly from one place to another: a turn of a second and a half, eased in and out, then he holds it; each look seven seconds or so) */
      const gT = t * 0.145, gi = floor(gT), gu = cl((gT - gi) / 0.24), ge = gu * gu * gu * (gu * (gu * 6 - 15) + 10), g0 = hash(gi - 1), g1 = hash(gi), sc = ((g0 + (g1 - g0) * ge) - 0.5) * 0.9 * live, sv = (hash(gi + 40.5) - hash(gi + 39.5)) * ge + hash(gi + 39.5) - 0.5;
      ax = face * 1.0 + sc * 0.7; ay = GAZE + 0.3 * sv; az = -0.04 - 0.03 * st.zU / max(1, zT) + 0.05 * sv * live; }
    let al = hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
    /* (the aim is held within reach of the neck: never more than about 100 degrees off the chest's facing; looking down and the ultimate's convergence pull it onto the chest's axis) */
    fD(CH, 1, 0, 0); const cfx = SV[0], cfy = SV[1], cfz = SV[2]; fD(CH, 0, 0, 1); const cux = SV[0], cuy = SV[1], cuz = SV[2]; { const d = ax * cfx + ay * cfy + az * cfz; if (d < -0.15) { const f = -0.15 - d; ax += cfx * f * 1.4; ay += cfy * f * 1.4; az += cfz * f * 1.4; } }
    { const lk = max(look, conv * 0.85), dx2 = cfx * 0.62 - cux * 0.78 * (look > conv * 0.85 ? 1 : 0.35), dy2 = cfy * 0.62 - cuy * 0.78 * (look > conv * 0.85 ? 1 : 0.35), dz2 = cfz * 0.62 - cuz * 0.78 * (look > conv * 0.85 ? 1 : 0.35); if (!hA || conv > 0) { ax = lerp(ax, dx2, lk * 0.85); ay = lerp(ay, dy2, lk * 0.85); az = lerp(az, dz2, lk * 0.85); } else az -= 0.25 * look; }
    az += 0.3 * roar + 0.35 * rear * (1 - look) - 0.16 * coil * (1 - look) - 0.07 * (1 - roar);   /* (the chin a little tucked at rest, more as the neck coils) */ al = hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
    /* the look is eased in HIS frame (so a turn of the body never drags the head behind it), and it leads: into a turn before the body follows, round
       the Eclipse Sweep's full circle ahead of the shoulders, and over the dropped shoulder while the tail is still being drawn in */
    { let lx = ax * chd + ay * shd, ly = -ax * shd + ay * chd, lz = az; const drawK = tmode === 1 ? tk : 0, spn = sstep(1.5, 6, abs(spinV)) * (spinV > 0 ? 1 : -1);
      const lead = s2(A, SK.lead, clr(0.2 * (N[I.turn] - trn) + 0.1 * trn - 1.5 * twist * drawK, -1.2, 1.2), 5 + 6 * AV[V.vig], 0.8, dt, snap), ov = max(abs(spn), cl(abs(twist) * drawK * 2.2));
      if (ov > 0.001) { const la = abs(spn) > 0.001 ? spn * 0.7 : lead, tx2 = cos(la), ty2 = sin(la); lx = lerp(lx, tx2, ov); ly = lerp(ly, ty2, ov); lz = lerp(lz, -0.3, ov); }
      else if (lead !== 0) { const cl2 = cos(lead), sl2 = sin(lead), x2 = lx * cl2 - ly * sl2; ly = lx * sl2 + ly * cl2; lx = x2; }
      /* (a flinch turns the face from the blast and down; a bow looks at his own chest) */
      if (flinch > 0.001) { lx = lerp(lx, 0.45, flinch); ly = lerp(ly, ly >= 0 ? 0.75 : -0.75, flinch); lz = lerp(lz, -0.55, flinch); }
      if (bow > 0.001) { lx = lerp(lx, 0.55, bow); ly = lerp(ly, 0, bow); lz = lerp(lz, -0.85, bow); }
      /* (eased as two angles, to the side and up or down, so the look swings ROUND and never passes over his own head or under his feet, where the
         head's roll is lost and the neck would flip; never further round than the neck reaches, never steeper than about 55 degrees; (BH-head: 24 unless he looks down to fire, converges, flinches or bows: carried on the long neck a level head keeps its profile and its crown swept back, seen from above)) */
      { const l3 = hypot(lx, ly, lz) || 1, ywM = (1 - 0.35 * AV[V.mig]) * (1.04 - 0.24 * cl(max(AV[V.flare], brace, 1.4 * rec, roar, coil, 1.5 * abs(bank)))), wl = 2.5 + 7.5 * max(AV[V.vig], min(1, look * 1.5), conv, flinch, abs(spn)), yw = s2(A, SK.hax, hypot(lx, ly) > 1e-4 ? clr(atan2(ly, lx), -ywM, ywM) : A[SK.hax], wl, 0.82, dt, snap), pt2 = s2(A, SK.hay, clr(Math.asin(clr(lz / l3, -1, 1)), -0.42 - 0.54 * max(look, conv, flinch, bow), 0.9), wl, 0.9, dt, snap), cp = cos(pt2); lx = cp * cos(yw); ly = cp * sin(yw); lz = sin(pt2); }
      ax = lx * chd - ly * shd; ay = lx * shd + ly * chd; az = lz; }
    /* (BH-head: looking to a side, the skull's base moves a little that way over the bowed neck, as in the painting: the face stands clear of the neck, and under the upper wings' hubs) */
    { const fw = ax * cfx + ay * cfy, lean = 0.6 * (1 - max(look, conv, bow, 0.7 * flinch)); jx += (ax - cfx * fw) * lean; jy += (ay - cfy * fw) * lean; }
    fLookX(HD, jx, jy, jz, ax, ay, az, cux * 0.4, cuy * 0.4, 0.6 + cuz * 0.4); fRx(HD, clr(-0.3 * bankLead - 0.1 * bank, -0.12, 0.12) + 0.03 * sin(t * 0.31) * live + 0.25 * flinch + 0.012 * shake * sin(t * 91.7)); fRy(HD, 0.02 * breath + 0.02 * shake * sin(t * 77.3 + 1)); FSC[HD] = 1;
    fCp(B.HX1, HD); fCp(B.HX2, HD); FSC[B.HX1] = k >= 2 ? 1 : 0; FSC[B.HX2] = k >= 3 ? 1 : 0;
    /* the jaw: its opening, a breath's parting, a slow parting of the teeth now and then, the tremble of the brace */
    const sT = t * 0.093, si0 = floor(sT), sp0 = (sT - si0) / 0.17, snp = sp0 < 1 && hash(si0 + 7.3) > 0.35 ? sin(PI * sp0) * live : 0;
    const jawA = 0.02 + 0.66 * jawI + 0.3 * roar + (0.05 * (0.5 + 0.5 * breath) + 0.1 * snp) * live * (1 - jawI) + 0.02 * shake * sin(t * 103.1); fAt(JW, HD, JHINGE[0] * HEADK, 0, JHINGE[2] * HEADK); fRy(JW, jawA);
    /* the neck: a cubic from the chest to the skull's base; eight vertebrae and five throat plates ride it (the plates close up as he looks down) */
    fP(CH, NB0[0], NB0[1], NB0[2]); const nbx = SV[0], nby = SV[1], nbz = SV[2]; fD(HD, 1, 0, 0); const hx = SV[0], hy = SV[1], hz = SV[2]; fD(HD, 0, 0, 1); const ux = SV[0], uy = SV[1], uz = SV[2];
    const nb = (-4.4 - 0.2 * look + 4.6 * coil + 1.6 * rear) * NKS, nu = (6.0 + 0.8 * coil) * NKS;   /* (BH-head: the painted S: it leaves the chest up and a little forward, swings back, and arches over into the head) */
    NKC[0] = nbx; NKC[1] = nby; NKC[2] = nbz; NKC[3] = nbx + cux * nu - cfx * nb; NKC[4] = nby + cuy * nu - cfy * nb; NKC[5] = nbz + cuz * nu - cfz * nb;
    NKC[9] = jx - hx * 0.9 - ux * 0.5; NKC[10] = jy - hy * 0.9 - uy * 0.5; NKC[11] = jz - hz * 0.9 - uz * 0.5; { const hb = (5.6 - 1.4 * look) * NKS, ub = 0.5 * NKS, cb = 4.0 * (1 - look) * NKS; NKC[6] = NKC[9] - hx * hb + ux * ub - cfx * cb; NKC[7] = NKC[10] - hy * hb + uy * ub - cfy * cb; NKC[8] = NKC[11] - hz * hb + uz * ub - cfz * cb; }
    for (let i = 0; i < NNK + NTP; i++) { const thr = i >= NNK, j = thr ? i - NNK : i, u0 = thr ? (j + 1.5) / NNK : (j + 0.5) / NNK, u = thr ? lerp(u0, 0.34 + 0.1 * j, 0.6 * look) : u0, v = 1 - u;
      const b0 = v * v * v, b1 = 3 * v * v * u, b2 = 3 * v * u * u, b3 = u * u * u, d0 = 3 * v * v, d1 = 6 * v * u, d2 = 3 * u * u;
      const px = b0 * NKC[0] + b1 * NKC[3] + b2 * NKC[6] + b3 * NKC[9], py = b0 * NKC[1] + b1 * NKC[4] + b2 * NKC[7] + b3 * NKC[10], pz = b0 * NKC[2] + b1 * NKC[5] + b2 * NKC[8] + b3 * NKC[11];
      const tx = d0 * (NKC[3] - NKC[0]) + d1 * (NKC[6] - NKC[3]) + d2 * (NKC[9] - NKC[6]), ty = d0 * (NKC[4] - NKC[1]) + d1 * (NKC[7] - NKC[4]) + d2 * (NKC[10] - NKC[7]), tz = d0 * (NKC[5] - NKC[2]) + d1 * (NKC[8] - NKC[5]) + d2 * (NKC[11] - NKC[8]);
      const b = thr ? B.TP0 + j : B.NK0 + j; (LK[0] = px, LK[1] = py, LK[2] = pz, LK[3] = px + tx, LK[4] = py + ty, LK[5] = pz + tz, LK[6] = lerp(cfx, hx, u), LK[7] = lerp(cfy, hy, u), LK[8] = lerp(cfz, hz, u), fLook(b)); if (thr) { fRy(b, 0.1 + 0.22 * look * (1 - j / NTP) + 0.035 * breath * (1 - j / NTP)); FSC[b] = 1 - 0.04 * j; } else FSC[b] = 1 + 0.012 * breath * (1 - j / NNK); }
    /* ---- the foreclaws (the hand's place in the chest's frame, kept inside the reach its piston was fitted to) and the legs: both hang with their
       own weight (they swing back as he speeds up, forward as he brakes, and bob late with each stroke), tuck up in fast flight, reach as he rears,
       fold on a landing ---- */
    const tuckF = sstep(1.4, 5.2, spd), legSw = clr(-0.03 * af, -0.5, 0.5);
    for (let si = 0; si < 2; si++) { const sl = N[si ? I.slashR : I.slashL], cs = sstep(0.1, 0.4, sl) * (1 - sstep(0.6, 1, sl)), ph = t * 0.46 + si * 1.9, idl = live * (1 - conv), gt0 = (0.75 + 0.35 * AV[V.mig]) * min(1.2, qb) * max(cyc(CY_C, wph + 0.03 - 0.02 * si), cyc(CY_C, wph - 0.06)), gth = gt0 * (1 - conv), bob = 2.4 * qb * (cyc(CY_H, wph - 0.1 - 0.05 * si) - cyc(CY_H, wph)), fx = hash(floor(t * 0.2 + si * 0.37) + si * 3.1) > 0.6 ? sin(PI * ((t * 0.2 + si * 0.37) % 1)) * live : 0;
      ARMG[0] = s1(A, SK.armg + si, max(cl(gt0 * (1 + 0.6 * tuckF)) * (1 - flinch) * (1 - cl(bow)) * (1 - cs), cl(brace)), 9.5, dt, snap); armFK(si, clr(3.0 + 0.3 * sin(ph) * idl + 1.6 * conv + 1.0 * look + 0.9 * cs - 0.5 * roar - 0.9 * pitch - 0.5 * tuckF + 0.6 * rear + 1.3 * brace + 1.5 * flinch + 0.3 * bow - 0.04 * af + (si ? 0.45 : -0.3) * idl + (0.9 + 1.4 * tuckF) * gth, 1.5, 5.1),
        clr(6.9 + 0.25 * cos(ph * 0.8) * idl - 1.6 * conv - 0.8 * look - 1.7 * cs + 1.5 * roar - 1.3 * tuckF + 1.2 * rear * (1 - conv) - 1.6 * flinch - 2.2 * bow + 0.5 * brace - (2.4 + 1.2 * rear * (1 - conv)) * gth, 4.2, 8.7),
        clr(-5.0 + 0.3 * sin(ph * 1.3) * idl + 2.2 * conv + 0.9 * look + 0.6 * cs + 1.1 * roar - 0.9 * sag + 1.5 * tuckF + 1.4 * rear - 0.5 * brace + 3.0 * flinch + 1.5 * bow + 0.3 * bob + 0.2 * breath + (si ? -0.35 : 0.75) * idl, -7, -1),
        0.3 + 0.25 * idl * (1 - 0.7 * cl(roar + rear)) + 0.35 * cs + 0.25 * sin(ph * 0.9) * idl - 0.25 * roar + 0.3 * chg + 0.35 * tuckF - 0.3 * rear + 0.4 * bow + 0.5 * fx + 0.3 * brace, 0.08 * idl + 0.14 * roar + 0.1 * conv + 0.16 * rear + 0.12 * brace,
        (1 - conv) * (1 - flinch) * (1 - cl(bow)) * (1 - tuckF) * (1 - 0.6 * cs) * (1 - 0.5 * cl(brace)) * (1 - 0.4 * cl(gth)), conv);   /* (BH-motion: gth: the arms are drawn in as the main wings come round in front of him: they gather with the wings, inside them, and open again after) */
      /* (BH-body) the legs. Twice as long, they hang in a long relaxed zigzag (the thigh forward, the shin back, the metatarsus forward again, the toes
         drooping), not folded up under him. The thigh swings with his acceleration and each stroke (sw); the shin, the foot and the toes follow that
         swing late (sw2: the follow-through, a whip down the leg). In fast flight they trail back along the tail, the toes clenched; rearing, they
         reach down. And they draw up as the floor nears (gn, from the hip's own height over it): at the floor he crouches, the toes spread flat */
      const lp = t * 0.42 + si * 2.6, tr = 0.9 * pitch + 0.07 * sstep(0.5, 4, spd), sw = s2(A, si ? SK.legR : SK.legL, legSw + 0.13 * qb * (cyc(CY_E, wph - 0.26 - 0.05 * si) - cyc(CY_E, wph - 0.08)) + 0.45 * gust * (AV[V.gwx] * chd + AV[V.gwy] * shd), 4.6 - si * 0.4 + 2 * AV[V.vig], 0.5 + 0.4 * zq, dt, snap), kb = 0.11 * qb * cyc(CY_L, wph - 0.05 * si);
      const sw2 = s2(A, SK.lg + si * 2, sw, 3.4 - si * 0.3 + 2 * AV[V.vig], 0.5 + 0.4 * zq, dt, snap), wh = sw - sw2;
      fP(PV, LEG.hip[0], si ? -LEG.hip[1] : LEG.hip[1], LEG.hip[2]); const gn0 = cl((HANG[0] - SV[2]) / HANG[1]) * N[I.gnd], gn = gn0 * (2 - gn0), g1 = 1 - gn;
      /* (the stance, a dragon's: the bend's plane turned outward (out), so the knee stands forward and out and the hock back and in, whichever way he is
         seen; one leg reaches down, the other is drawn up at the knee; both keep a part of it in flight) */
      const up = si ? 1 : 0, rs = 1 - 0.65 * tuckF, hg = 1 - cl(max(sstep(0.4, 3, spd), abs(sag), 2.6 * pitch - 0.2));   /* (hg: the hanging leg is only this straight while he hovers level: leaning, it bends, or its toes would reach the tail) */
      legFK(si, g1 * (0.62 + (up ? 0.72 : 0.12 - 0.32 * hg) * rs - tr + 0.08 * sin(lp) * live + 0.2 * sag + sw - 0.5 * tuckF + 0.3 * rear + 0.3 * flinch + 0.25 * bow - 0.2 * rec) + gn * CROUCH[0],
        g1 * (-1.15 - (up ? 1.05 : 0.3 - 0.72 * hg) * rs + 0.5 * tr - 0.1 * sin(lp + 0.6) * live - 0.3 * sag - 0.3 * sw - 0.5 * sw2 + 0.25 * tuckF + 0.45 * rear - 0.4 * flinch - 0.45 * bow + kb) + gn * CROUCH[1],
        g1 * (0.95 + (up ? 0.5 : 0.1 - 0.5 * hg) * rs - 0.25 * tr + 0.08 * sin(lp + 1.3) * live + 0.25 * sag + 0.45 * sw2 - 0.4 * tuckF - 0.35 * rear + 0.3 * flinch + 0.4 * bow - 0.8 * kb) + gn * CROUCH[2],
        g1 * (-0.25 - 0.12 * rs * up + 0.2 * sag + 0.2 * rear - 0.1 * tuckF + 0.3 * wh) + gn * CROUCH[3], g1 * (0.42 + 0.2 * up * rs + 0.16 * sin(lp * 1.3) * live - 0.25 * sag + 0.5 * tuckF - 0.3 * rear + 0.35 * bow + 0.3 * fx + 0.5 * wh) + gn * CROUCH[4],
        0.14 + 0.1 * sag + 0.08 * rear + 0.14 * gn + 0.1 * tuckF + 0.22 * cl(tr) + 0.16 * max(AV[V.bow], N[I.tmode] === 1 ? N[I.tailK] : 0), (up ? 0.5 : 0.3) * (1 - 1.3 * tuckF) * g1 + 0.2 * gn); }
    /* ---- the Star Core: the star swells and comes forward as its socket opens (the four petals slide out along their diagonals), the lit ring turns ---- */
    /* (BH-body) the core's heartbeat: a phase 0..1, a strong beat at 0 and a weaker one a quarter later, then rest. At peace it keeps step with the wings (one a
       stroke, brightest at the push's height: stroke(S), st.wv); while a cast holds the wings it runs on its own slow clock; it runs ahead as he charges,
       up to nearly three times as fast; and it dims for a moment after a great release */
    { const cg = max(chg, conv, 0.7 * open), k0 = SK.core, wv = st.wv; if (N[I.cph] > NONE) A[k0] = N[I.cph]; else if (snap || !(dt > 0)) { const c0 = wv[0] - 0.09; if (snap) A[k0] = c0 - floor(c0); }
      else { let c0 = A[k0] + dt * 0.4 * (1 + 1.8 * cg), er = wv[0] - 0.09 - c0; er -= floor(er + 0.5); c0 += er * min(1, dt * 1.6) * cl(wv[3]) * (1 - min(1, 3 * cg)); A[k0] = c0 - floor(c0); }
      const rl = max(conv, open); if (snap || rl > A[k0 + 1]) A[k0 + 1] = rl; else A[k0 + 1] = max(rl, A[k0 + 1] - 0.45 * max(0, dt)); st.cdim = cl(1.3 * (A[k0 + 1] - rl)); st.cph = A[k0]; }
    { const pu = 0.03 * sin(t * 1.5) * live + 0.02 * breath; fAt(B.ST, CH, STARP[0] + 0.32 * open, 0, 0); FSC[B.ST] = (1 + 0.16 * open + pu) * sstep(0.02, 0.16, unf); fAt(B.SR, CH, STARP[0], 0, 0); fRx(B.SR, A[SK.srP]); FSC[B.SR] = 1 + 0.3 * open;
      for (let q = 0; q < 4; q++) { const a = PI / 4 - q * PI / 2, o = 0.85 * STK * open; fAt(B.SP0 + q, CH, STARP[0] + 0.1 * open, sin(a) * o, cos(a) * o); } }
    /* the blink: the eyes' light dips for an instant every few seconds (twice in a row now and then); they narrow in a flinch */
    { const bT = t * 0.29, bi = floor(bT), bp = (bT - bi) / 0.045, b2 = (bT - bi - 0.075) / 0.045, dbl = hash(bi + 1.7) > 0.7; let bl = 1; if (bp >= 0 && bp < 1) bl = 1 - 0.9 * sin(PI * bp); else if (dbl && b2 >= 0 && b2 < 1) bl = 1 - 0.9 * sin(PI * b2); st.blink = (zq ? 1 : bl) * (1 - 0.6 * flinch); }
    return solveC(st, dt, snap, K, k, t, live, xT, yT, zT, hd, hdS, spinV, tmode, tk, swK, vwx, vwy, spd, trn, sag, conv, unf, dis, lod, el, jawA, roar);
  }
  /* the solver's third part: the tail (a chain of fixed-length segments following a travelling curve), the tendrils, the anchors, the extents */
  const TROOT = F64([-1.3 * BK, 0, -3.7]), TIPL = 21 * TLK, TENP = TEN.map(T => B[T.par]);
  /* (BH-anim) the tendrils' free length (the length of each one's resting curve: a free tendril keeps it), the fan's rays (from straight up, outward) */
  const TENL = F64(TENC.map(C => { let L = 0, px = 0, py = 0, pz = 0; for (let i = 0; i <= 200; i++) { crm(C, 5, i / 200); if (i) L += hypot(SV[0] - px, SV[1] - py, SV[2] - pz); px = SV[0]; py = SV[1]; pz = SV[2]; } return L; })), FANA = F64([0.3, 1.0, 1.55, 1.98]);
  /* (BH-body: the direction square to each tendril's own way, in the plane across his heading: y, z) */
  const TWY = F64(TENC.map(C => -C[14] / (hypot(C[13], C[14]) || 1))), TWZ = F64(TENC.map(C => C[13] / (hypot(C[13], C[14]) || 1)));
  /* (BH-motion) each of the eight (0..3 the left side top to bottom, 4..7 the right) has a rhythm of its own (TI_F, strokes of its wave a second before the 0.8 below: no two alike,
     none a simple multiple of another), its own number of waves and their width, its own way out (turned a little up or down, forward or back) and its own weight in the air */
  const TI_F = F64([0.3, 0.253, 0.211, 0.361, 0.237, 0.327, 0.281, 0.193]), TI_W = F64([1.6, 1.32, 1.78, 1.5, 1.42, 1.86, 1.25, 1.66]), TI_A = F64([1, 0.9, 1.12, 0.95, 0.86, 1.1, 0.98, 1.14]), TI_R = F64([0, 0.06, -0.07, 0.09, 0.13, -0.09, 0.1, -0.07]), TI_X = F64([0.1, -0.09, 0.05, 0.02, -0.12, 0.12, -0.07, 0.11]), TI_L = F64([1, 1.16, 0.9, 1.1, 1.22, 0.88, 1.08, 0.95]), TI_S = F64([0, 0.13, 0.27, 0.4, 0.07, 0.21, 0.35, 0.52]);
  const TQ2 = new Float64Array(NTR * 3), TKT = new Float64Array(NKF * 3), TRB = B.TR0;
  function solveC(st, dt, snap, K, k, t, live, xT, yT, zT, hd, hdS, spinV, tmode, tk, swK, vwx, vwy, spd, trn, sag, conv, unf, dis, lod, el, jawA, roar) {
    const A = st.A, N = st.IN, CH = B.CH, PV = B.PV, HD = B.HD, tp = st.tp; AWC = st.aw;
    const amp = AV[V.amp], wph = AV[V.wph], qb = AV[V.qb], tw = A[SK.wvP], gust = AV[V.gust], gwx = AV[V.gwx], gwy = AV[V.gwy], shx = AV[V.shx], shy = AV[V.shy], twist = AV[V.twist], rear = AV[V.rear], bow = AV[V.bow], zq = AV[V.rm], tfan = AV[V.tfan], rec = AV[V.rec], flinch = AV[V.flinch];
    /* ---- the tail. Its curve's control points: the rest S with a wave travelling down it (wider toward the tip), a second wave each wing stroke
       sends, a flick of the tip now and then; drawn inward; the sweep's reach; the flick's whip. Each joint then FOLLOWS its place on that curve as a
       spring held in the world (follow: stiff at the root, loose at the tip), so the tail trails his travel, swings wide and late through a turn
       and overshoots as it stops; then the chain, each segment exactly TLSEG long, kept off the floor ---- */
    fP(PV, TROOT[0], TROOT[1], TROOT[2]); const rx = SV[0], ry = SV[1], rz = SV[2]; tp[0] = rx; tp[1] = ry; tp[2] = rz;
    const drawK = max(tmode === 1 ? tk : 0, 0.9 * bow), flickK = tmode === 3 ? tk : 0, run = sstep(0.4, 5, spd), chd = cos(hdS), shd = sin(hdS);
    const lean = cl(max(sstep(0.4, 3, spd), abs(sag), 2.6 * A[SK.pitch] - 0.2));   // (how far the hanging legs and the tail's root lie in each other's way: leaning into travel, sagging)
    const TL1 = TLEN / TLK, reach = sqrt(max(100, TL1 * TL1 * 0.86 - rz * rz));   /* (the Sweep's reach is the first tail's still: hits, wake and tip where they were; the extra length goes into the curve it trails) */
    const iT = t * 0.11, ii = floor(iT), ip = (iT - ii) / 0.24, iFl = ip < 1 && !tmode && hash(ii + 3.3) > 0.3 ? ip : 0, iSg = hash(ii + 9.1) > 0.5 ? 1 : -1;   // (the idle flick: every nine seconds or so, a slow heavy curl, two seconds long, to one side)
    /* (the Sweep's reach: the tail's last joint passes SWK of the old straight reach from him, and the slack of the chain is taken up by the curve it
       trails behind the turn (the bend is solved so the curve is exactly the chain's length: the tip's radius is then the planned one, 2.5 to 3.4
       tiles at his fight size, whatever the height)) */
    let swB = 0; const swR = reach * 0.73 * (1.02 + 0.045 * N[I.sweep]); if (N[I.spin] > 0.0005) st.swDir = 1; else if (N[I.spin] < -0.0005) st.swDir = -1; const swD = st.swDir || 1;
    if (swK > 0) { let lo = 0, hi = 5.2; for (let it = 0; it < 12; it++) { const Bm = (lo + hi) * 0.5; let len = 0, qx = 0, qy = 0, qz = 0; for (let i = 1; i < NTC; i++) { const u = i / (NTC - 1), r = swR * pow(u, 0.92), b = Bm * u * u, x = -r * cos(b) - 2 * u, y = r * sin(b), z = -(rz - 1.6) * sstep(0, 0.55, u) + 1.2 * sin(PI * u); len += hypot(x - qx, y - qy, z - qz); qx = x; qy = y; qz = z; } if (len < TLEN * 0.99) lo = Bm; else hi = Bm; } swB = (lo + hi) * 0.5; }
    const swS = s1(A, SK.swS, swK, swK > A[SK.swS] ? 26 : 30, dt, snap), fr = (1 - swK) * live;   /* (the tail stiffens INTO the sweep: it lashes out as the turn begins, it is not there at once) */
    for (let i = 0; i < NTC; i++) { const u = i / (NTC - 1), j = i * 3; let x = lerp(TC_REST[j], TC_DRAW[j], drawK), y = lerp(TC_REST[j + 1], TC_DRAW[j + 1], drawK) * (1 - 0.3 * run * (1 - drawK)), z = lerp(TC_REST[j + 2], TC_DRAW[j + 2], drawK);
      /* (BH-motion: serpentine: one wave after another sets out from the hips and runs to the tip, a wave and a half on its length, some five seconds each, small at the hips and widest at the end. It
         swings square to the plane the coil lies in (toward and away from the view) and, a quarter of a wave behind, up and down on the long runs: so it never doubles the coil's turns back on themselves) */
      { const j0 = i ? j - 3 : 0, j1 = i < NTC - 1 ? j + 3 : j, ty = lerp(TC_REST[j1 + 1] - TC_REST[j0 + 1], TC_DRAW[j1 + 1] - TC_DRAW[j0 + 1], drawK), tz = lerp(TC_REST[j1 + 2] - TC_REST[j0 + 2], TC_DRAW[j1 + 2] - TC_DRAW[j0 + 2], drawK), run2 = ty * ty / (ty * ty + tz * tz + 0.2), wa = (1 + 9 * pow(u, 1.1)) * sstep(0, 0.18, u) * fr * (1 - 0.7 * drawK), a1 = tw * 1.25 - u * 9.4;
        x += wa * (sin(a1) + 0.2 * sin(tw * 0.83 - u * 6.1 + 1)); z += 0.62 * wa * run2 * sin(a1 - 1.5); y += (0.4 * wa + 1.5 * (1 - run2)) * sin(tw * 0.61 - u * 4.6 + 0.7) * u; }
      z += 2.4 * qb * pow(u, 0.6) * cyc(CY_L, wph - 0.8 * u) * (1 - swK) * (1 - 0.5 * drawK);
      y *= lerp(0.2 + 0.45 * (1 - lean) * (1 - drawK), 1, sstep(0.08 + 0.12 * lean, 0.3 + 0.18 * lean, u));   /* (BH-body: it leaves him between the long legs before it swings out to a side; drawn in, it coils behind them) */
      x -= 9 * drawK * sstep(0.08, 0.34, u) * (1 - swK);
      if (flickK > 0) { const c = flickK * 1.55 - 0.3, g = exp(-(u - c) * (u - c) / 0.035) * sin(PI * min(1, flickK * 1.15)); y += 16 * g * (0.4 + u) * (u > c ? 1 : -0.6); x -= 5 * g * u; z += 5 * g * u; }
      if (iFl > 0) { const c = iFl * 1.5 - 0.25, g = exp(-(u - c) * (u - c) / 0.03) * sin(PI * iFl) * live; y += iSg * 8 * g * (0.3 + u); z += 2.5 * g * u; }
      if (swK > 0) { const r = swR * pow(u, 0.92), bend = swB * u * u; x = lerp(x, -r * cos(bend) - 2 * u, swK); y = lerp(y, swD * r * sin(bend), swK); z = lerp(z, -(rz - 1.6) * sstep(0, 0.55, u) + 1.2 * sin(PI * u), swK); }
      /* (it swings against a turn, a bank and a blow, late and widest at the tip: the counterweight) */
      y -= (16 * twist + 13 * AV[V.cut] + 5 * clr(trn, -1.6, 1.6) - 16 * A[SK.bank]) * u * sqrt(u) * (1 - swK); z += (5 * max(0, AV[V.lunge]) - 3 * max(0, -AV[V.lunge])) * u * u * (1 - swK); x -= 6 * AV[V.lunge] * u * (1 - swK); x += (5 * rear * sin(PI * u) - 7 * rec * u) * (1 - swK); z += (-3 * rear * u + 4 * rec * u * u) * (1 - swK);
      TCW[j] = rx + x * chd - y * shd + gwx * 26 * gust * u * sqrt(u); TCW[j + 1] = ry + x * shd + y * chd + gwy * 26 * gust * u * sqrt(u); TCW[j + 2] = rz + z - 1.5 * sag * u + 7 * gust * u * u; }
    { const TL = st.tl, stf = 1 + 5 * swS + 1.6 * drawK + 2 * sin(PI * flickK) + (zq ? 1 : 0);
      { let qx = rx, qy = ry, qz = rz, len = 0; for (let i = 0; i < NTL; i++) { crm(TCW, NTC, (i + 1) / NTL); TQ[i * 3] = SV[0]; TQ[i * 3 + 1] = SV[1]; TQ[i * 3 + 2] = SV[2]; len += hypot(SV[0] - qx, SV[1] - qy, SV[2] - qz); qx = SV[0]; qy = SV[1]; qz = SV[2]; } evenPath(TQ, 0, NTL, rx, ry, rz);
        /* (the curve is drawn to the chain's own length, about its root: a shape that the travel, a twist or a recoil has squeezed or stretched would leave the chain's end over or short; the Sweep keeps its measured reach) */
        const f = lerp(max(0.7, min(1.4, TLEN / max(1, len))), 1, swK), zf = tailR(NTL - 1) * 0.9 + 0.8; for (let i = 0; i < NTL; i++) { TQ[i * 3] = rx + (TQ[i * 3] - rx) * f; TQ[i * 3 + 1] = ry + (TQ[i * 3 + 1] - ry) * f; TQ[i * 3 + 2] = softFloor(rz + (TQ[i * 3 + 2] - rz) * f, zf, zf + 5); } }   /* (and never under the floor: the joints then come down ON it with their springs; a joint driven through it would be stopped dead and the tip's blade would slap) */
      /* (BH-body: the long legs hang into the tail's S: where its curve would pass through a shin, a metatarsus or a foot it is led round behind it) */
      { const wK = 1 - swK; if (wK > 0.01) for (let si = 0; si < 2; si++) { const T = LEGB[si]; for (let j = 0; j < 4; j++) { if (j < 3) fP(T + 1 + j, 0, 0, 0); else fP(T + 3, 0.8, 0, -LEG.foot - 3.6); LG[j * 3] = SV[0]; LG[j * 3 + 1] = SV[1]; LG[j * 3 + 2] = SV[2]; }
        for (let i = 1; i < NTL; i++) { const o = i * 3; for (let j = 0; j < 3; j++) { const a = j * 3, ux = LG[a + 3] - LG[a], uy = LG[a + 4] - LG[a + 1], uz = LG[a + 5] - LG[a + 2], l2 = ux * ux + uy * uy + uz * uz || 1, f = cl(((TQ[o] - LG[a]) * ux + (TQ[o + 1] - LG[a + 1]) * uy + (TQ[o + 2] - LG[a + 2]) * uz) / l2);
          const ex = TQ[o] - LG[a] - ux * f, ey = TQ[o + 1] - LG[a + 1] - uy * f, ez = TQ[o + 2] - LG[a + 2] - uz * f, d = hypot(ex, ey, ez), R = tailR(i) * TSLIM + lerp(3.6, j === 2 ? 5.8 : 5.0, sstep(4, 11, i)); if (d >= R) continue;
          /* (away from the leg; near its root toward the gap between the legs, further on behind them; never along the leg) */
          const w2 = 1.2 * sstep(4, 11, i), w1 = (si ? 1 : -1) * (1.2 - w2), di = 1 / (d + 0.5); let bx = ex * di - w2 * chd - w1 * shd, by = ey * di - w2 * shd + w1 * chd, bz = ez * di; const al2 = (bx * ux + by * uy + bz * uz) / l2; bx -= al2 * ux; by -= al2 * uy; bz -= al2 * uz;
          const k = (R - d) * 1.35 * wK, bl = hypot(bx, by, bz) || 1; TQ[o] += bx / bl * k; TQ[o + 1] += by / bl * k; TQ[o + 2] += bz / bl * k; } } } }
      const fr2 = max(swS, drawK, sin(PI * flickK), min(1, 1.5 * abs(twist)), min(1, abs(gust)), 0.6 * AV[V.vig]); follow(TL, 0, NTL, TQ, lerp(15, 30, fr2) * stf, lerp(3.6, 7.5, fr2) * stf, lerp(0.74, 0.5, fr2) + 0.25 * zq, dt, snap, shx, shy, 200, 300);
      /* (the chain: no joint lower than the tail is thick; each bone looks down its link, its front carried on from the bone before) */
      chainLay(TL, 0, NTL, rx, ry, rz, TLSEG, tailR(NTL - 1) * 0.9 + 0.4, 0.766, tp, 3, st.cd, 0, snap ? -1 : 30 * dt);   /* (a tail joint bends 40 degrees at most) */
      let px = rx, py = ry, pz = rz; fD(PV, -1, 0, 0); let dx = SV[0], dy = SV[1], dz = SV[2]; const b0 = B.TL0;
      for (let i = 0; i < NTL; i++) { (LK[0] = px, LK[1] = py, LK[2] = pz, LK[3] = tp[i * 3 + 3], LK[4] = tp[i * 3 + 4], LK[5] = tp[i * 3 + 5], LK[6] = dx, LK[7] = dy, LK[8] = dz, fLook(b0 + i)); fD(b0 + i, 1, 0, 0); dx = SV[0]; dy = SV[1]; dz = SV[2]; px = tp[i * 3 + 3]; py = tp[i * 3 + 4]; pz = tp[i * 3 + 5]; FSC[b0 + i] = 1; }
      const e = NTL * 3; fD(B.TL0 + NTL - 1, 0, 0, 1); let ex = SV[0], ey = SV[1], ez = SV[2]; { const a = (NTL - 6) * 3, ux = px - tp[a], uy = py - tp[a + 1], uz = pz - tp[a + 2], ul = sqrt(ux * ux + uy * uy + uz * uz), w = 0.7 * (1 - swS) * (1 - sin(PI * flickK)); if (ul > 6) { ex = lerp(ex, ux / ul, w); ey = lerp(ey, uy / ul, w); ez = lerp(ez, uz / ul, w); } }   /* (BH-motion: the long blade at the end lies along the last six links, not the last one alone: it swings with the tail's weight, it does not twitch) */ (LK[0] = px, LK[1] = py, LK[2] = pz, LK[3] = px + ex, LK[4] = py + ey, LK[5] = pz + ez, LK[6] = dx, LK[7] = dy, LK[8] = dz, fLook(B.TT)); fRx(B.TT, 0.35 * flickK * sin(PI * flickK) + 0.2 * iFl * sin(PI * iFl) * iSg); FSC[B.TT] = 0.9 + 0.1 * k; fCp(B.TG, B.TT);
      /* the scarlet trail past the tip: a chain of its own, looser still (it flows after the tip and curls as the tip turns) */
      { const sc = FSC[B.TT], sg = TRLZ * sc / NTR; fD(B.TT, 0, 0, 1); const tx = SV[0], ty = SV[1], tz = SV[2]; fD(B.TT, 0, 1, 0); const wx2 = SV[0], wy2 = SV[1], wz2 = SV[2];
        for (let j = 0; j < NTR; j++) { const d = (j + 1) * sg, wv2 = 1.6 * sc * sin(t * 1.15 - j * 0.9) * (j + 1) / NTR * live; TQ2[j * 3] = px + tx * d + wx2 * wv2 + gwx * 10 * gust; TQ2[j * 3 + 1] = py + ty * d + wy2 * wv2 + gwy * 10 * gust; TQ2[j * 3 + 2] = max(0.4, pz + tz * d + wz2 * wv2); }
        follow(TL, NTL * 6, NTR, TQ2, lerp(5.5, 9, fr2) + 20 * swS, lerp(2.7, 4.5, fr2) + 10 * swS, lerp(0.7, 0.5, fr2) + 0.25 * zq, dt, snap, shx, shy, 150, 150);
        chainLay(TL, NTL * 6, NTR, px, py, pz, sg, 0.4, 0.5, TQ2, 0, st.cd, NTL * 3, snap ? -1 : 30 * dt); let qx0 = px, qy0 = py, qz0 = pz, hx2 = dx, hy2 = dy, hz2 = dz;
        for (let j = 0; j < NTR; j++) { const nx = TQ2[j * 3], ny = TQ2[j * 3 + 1], nz = TQ2[j * 3 + 2]; (LK[0] = nx, LK[1] = ny, LK[2] = nz, LK[3] = 2 * nx - qx0, LK[4] = 2 * ny - qy0, LK[5] = 2 * nz - qz0, LK[6] = hx2, LK[7] = hy2, LK[8] = hz2, fLook(TRB + j)); fD(TRB + j, 1, 0, 0); hx2 = SV[0]; hy2 = SV[1]; hz2 = SV[2]; FSC[TRB + j] = sc; qx0 = nx; qy0 = ny; qz0 = nz; }
        fP(TRB + NTR - 1, 0, 0, 0); setP(AI.trailEnd); }
      fP(B.TT, 0, fingerY(0.2, TIPL, 0.84) * FSC[B.TT], TIPL * 0.84 * FSC[B.TT]);   /* (on the blade's arc where it still has width: the last sixth is a hair-thin hooked point) */ tp[e + 3] = SV[0]; tp[e + 4] = SV[1]; tp[e + 5] = SV[2];
      (AWC[(AI.tailRoot) * 3] = rx, AWC[(AI.tailRoot) * 3 + 1] = ry, AWC[(AI.tailRoot) * 3 + 2] = rz); (AWC[(AI.tailMid) * 3] = tp[(NTL >> 1) * 3], AWC[(AI.tailMid) * 3 + 1] = tp[(NTL >> 1) * 3 + 1], AWC[(AI.tailMid) * 3 + 2] = tp[(NTL >> 1) * 3 + 2]); setP(AI.tailTip);
      for (let i = 0; i < 12; i++) { const f = i / 11 * (NTL + 1), j = min(NTL, floor(f)), w = f - j, a = j * 3, b = min(NTL + 1, j + 1) * 3; (AWC[(AI.tail0 + i) * 3] = lerp(tp[a], tp[b], w), AWC[(AI.tail0 + i) * 3 + 1] = lerp(tp[a + 1], tp[b + 1], w), AWC[(AI.tail0 + i) * 3 + 2] = lerp(tp[a + 2], tp[b + 2], w)); } }
    /* ---- anchors on the body (the tendrils need the muzzle) ---- */
    fP(HD, 2.0 * HEADK, 0, 0.2 * HEADK); setP(AI.head); fP(HD, 4.7 * HEADK, 0, -0.35 * HEADK); const m1x = SV[0], m1y = SV[1], m1z = SV[2]; fP(B.JW, 4.0 * HEADK, 0, 0.1 * HEADK); (AWC[(AI.mouth) * 3] = (m1x + SV[0]) / 2, AWC[(AI.mouth) * 3 + 1] = (m1y + SV[1]) / 2, AWC[(AI.mouth) * 3 + 2] = (m1z + SV[2]) / 2);
    fP(HD, MUZZLE[0] * HEADK, 0, (MUZZLE[2] - 1.6 * sin(jawA * 0.5)) * HEADK); const mzx = SV[0], mzy = SV[1], mzz = SV[2]; (AWC[(AI.muzzle) * 3] = mzx, AWC[(AI.muzzle) * 3 + 1] = mzy, AWC[(AI.muzzle) * 3 + 2] = mzz); fP(HD, 0.4 * HEADK, 0, -0.6 * HEADK); setP(AI.throat);
    fP(CH, STARP[0] + 0.45, 0, 0); setP(AI.star); fP(HD, -5.0 * HEADK, 0, 4.2 * HEADK); setP(AI.hornCrest); fP(CH, 0, 0, 0); setP(AI.chest); fP(PV, 0, 0, -2); setP(AI.pelvis);
    for (let si = 0; si < 2; si++) { const sg = si ? -1 : 1; fP(PLF + 2 + si, 0, 0, 0); setP(AI.shoulderL + si);
      for (let w = 0; w < 3; w++) { fP(WB0[w][si] + 4, 0, (fingerY(WING[w].ff[3], WING[w].ff[2], 1) + (w === 1 ? 0.3 : 0)) * sg * WFS[w], WING[w].ff[2] * WFS[w]); setP(AI.wingTip0L + w * 2 + si); }
      { const FF = WING[1].ff, f = WB0[1][si] + 4; fP(f, 0, (fingerY(FF[3], FF[2], 0.1) - 1.6) * sg, 0.1 * FF[2]); setP(AI.bladeRootL + si); fP(f, 0, (fingerY(FF[3], FF[2], 1) + 0.3) * sg, FF[2]); setP(AI.bladeTipL + si); fP(WB0[1][si] + 3, 0, 0, 0); setP(AI.wrist1L + si); }
      fP(ARMB[si] + 2, 0.9 * HS, 0, (-ARM.hand - 2.8) * HS); setP(AI.clawL + si); fP(LEGB[si] + 3, 0.8, 0, -LEG.foot - 3.6); setP(AI.footL + si);   /* (BH-body: among the talons of the longer hand, the longer foot) */ fP(HD, EYEP[0] * HEADK, sg * EYEP[1] * HEADK, EYEP[2] * HEADK); setP(AI.eyeL + si); }
    /* ---- the eight tendrils. Each one's curve leaves its port on the back: an idle S with waves running out along it on its own clock, a ripple
       every wing stroke sends down it, the fan before a bind (eight rays), the shock front's streaming; a target pulls it taut (tension), loops it
       round the point (wrap); convergence spirals all eight into the muzzle. Its knots FOLLOW that curve as springs held in the world (follow), so
       a free tendril trails and whips after every move of his, each with its own delay; then it is laid out as a chain of equal links: a free
       tendril keeps its length, a bound one is as long as its line. The knots carry the tube: a twisting, tapering ribbon ---- */
    const nk = lod ? NKL : NKF, ue = sstep(0.68, 1, unf) * (1 - 0.6 * sstep(0.5, 1, dis)), wK = 0.62 + 0.19 * k, rch = 0.5 + 0.5 * cl((A[SK.sp + 4] + A[SK.sp + 6]) * 0.5), snapT = snap || st.nk !== nk; st.nk = nk; const TN = st.tn;
    for (let ti = 0; ti < NTEN; ti++) { const si = ti < 4 ? 0 : 1, sg = si ? -1 : 1, tq = ti & 3, T = TEN[tq], C0 = TENC[tq], b0 = TK0 + ti * NKF, eo = I.ten + ti * 6;
      fP(TENP[tq], T.r[0], sg * T.r[1], T.r[2]); const ox = SV[0], oy = SV[1], oz = SV[2]; (AWC[(AI.tendrilRoot0 + ti) * 3] = ox, AWC[(AI.tendrilRoot0 + ti) * 3 + 1] = oy, AWC[(AI.tendrilRoot0 + ti) * 3 + 2] = oz);
      const ph = t * TI_F[ti] * 0.8 * TAU + T.p + ti * 2.3, sph = TAU * (wph - TI_S[ti]), tcr = cos(TI_R[ti]), tsr = sin(TI_R[ti]), fa = FANA[tq], fL = TENL[tq] * 0.92;
      for (let j = 0; j < 5; j++) { const u = j / 4, am = (1.0 + 8.0 * u) * live; const c1 = C0[j * 3 + 1] * tcr - C0[j * 3 + 2] * tsr, c2 = C0[j * 3 + 1] * tsr + C0[j * 3 + 2] * tcr; let x = C0[j * 3] + TI_X[ti] * TENL[tq] * u + am * 0.7 * sin(ph * 0.8 - j * 1.3), y = sg * (c1 * rch + am * sin(ph - j * 1.1 + 0.5)), z = c2 + am * 0.8 * cos(ph * 0.9 - j * 0.9);
        z += 2.6 * amp * u * sin(sph - TAU * 0.9 * u); y += sg * 1.6 * amp * u * cos(sph - TAU * 0.9 * u);
        if (tfan > 0.001) { x = lerp(x, -1.5 - 4 * u * u, tfan); y = lerp(y, sg * sin(fa) * fL * u, tfan); z = lerp(z, cos(fa) * fL * u + 2 * sin(PI * u), tfan); }
        const g = gust * u * sqrt(u);
        TCC[j * 3] = ox + x * chd - y * shd + gwx * 24 * g; TCC[j * 3 + 1] = oy + x * shd + y * chd + gwy * 24 * g; TCC[j * 3 + 2] = softFloor(oz + z - 2 * sag * u + 6 * g, 0.8, 7); }
      let ten = 0, wr = 0, tx = 0, ty = 0, tz = 0; const pul = N[eo + 4]; if (N[eo] > 0.75) { ten = N[eo + 3]; wr = N[eo + 5]; tz = 1.4; tx = N[eo + 1] / K; ty = (N[eo + 2] / K + tz * CE) / SE; }
      ten = s2(A, SK.tenT + ti * 2, ten, 16, 0.85, dt, snap || N[eo] < 0.25); if (ten < 0) ten = 0; st.tpu[ti] = pul;
      const dxr = tx - ox, dyr = ty - oy, a0 = atan2(-dyr, -dxr), rW = 0.4 * xT, cx = mzx - ox, cy = mzy - oy, cz = mzz - oz, cl2 = hypot(cx, cy, cz) || 1;
      /* (two directions square to the root -> muzzle line, for the convergence's spiral) */
      let e1x = cy * 1 - cz * 0, e1y = cz * 0 - cx * 1, e1z = 0, l1 = hypot(e1x, e1y, e1z) || 1; e1x /= l1; e1y /= l1; const e2x = (cy * e1z - cz * e1y) / cl2, e2y = (cz * e1x - cx * e1z) / cl2, e2z = (cx * e1y - cy * e1x) / cl2;
      const snT = (1 - cl(ten * 1.4)) * (1 - conv) * (1 - 0.85 * cl(tfan)) * (1 - 0.4 * sstep(1, 5, spd)), snk = min(snT, s1(A, SK.snk + ti, snT, snT < A[SK.snk + ti] ? 40 : 2.5, dt, snap));   /* (it stills at once when he binds, and wakes slowly when let go) */
      for (let q = 0; q < nk; q++) { const u = q / (nk - 1), ul = u * ue; crm(TCC, 5, ul); let x = SV[0], y = SV[1], z = SV[2];
        if (ten > 0.001) { const sg2 = sin(PI * ul); let lx2 = ox + dxr * ul, ly2 = oy + dyr * ul, lz2 = oz + (tz - oz) * ul + (1 - ten) * (2.5 * sg2 - 5 * sg2 * u);
          if (wr > 0.001 && ul > 0.7) { const g = (ul - 0.7) / 0.3, al2 = a0 + g * TAU * 1.12, wk = wr * sstep(0, 0.4, g); lx2 = lerp(lx2, tx + rW * cos(al2), wk); ly2 = lerp(ly2, ty + rW * sin(al2), wk); lz2 = lerp(lz2, tz + 0.5 * xT * (0.5 - g) * 0.6, wk); }
          x = lerp(x, lx2, ten); y = lerp(y, ly2, ten); z = lerp(z, lz2, ten); }
        if (conv > 0.001) { const be = ul * TAU * 1.6 + ti * TAU / 8 - A[SK.cvP], R = (5.5 - 2.5 * conv) * sin(PI * ul) * (1 + 0.5 * sin(ul * 9 + ti)), bow2 = 5 * sin(PI * ul) * (ti & 3) / 3;
          x = lerp(x, ox + cx * ul + (e1x * cos(be) + e2x * sin(be)) * R + e2x * bow2, conv); y = lerp(y, oy + cy * ul + (e1y * cos(be) + e2y * sin(be)) * R + e2y * bow2, conv); z = lerp(z, oz + cz * ul + (e1z * cos(be) + e2z * sin(be)) * R + e2z * bow2, conv); }
        /* (BH-body, after the painting: silk, not bands) a free tendril snakes: a wave runs out along it, across its own way and (less) toward and away from
           the view, widest past its middle, and its last fifth curls over; the length is kept below, so the more it waves the nearer it stays to him */
        if (snk > 0.001) { const A2 = 13.5 * TI_A[ti] * snk * pow(ul, 0.7) * (1 - 0.35 * ul), fw = TAU * TI_W[ti] * ul - ph * 0.72 + ti * 1.9, cu = sstep(0.55, 1, ul) * 6 * snk, w1 = A2 * sin(fw) + cu * sin(ph * 0.4 + ti * 2.3), w2 = 0.5 * A2 * cos(fw * 0.85 + ti);
          x += -shd * sg * TWY[tq] * w1 + chd * w2; y += chd * sg * TWY[tq] * w1 + shd * w2; z += TWZ[tq] * w1 - cu * 0.8; }
        TKT[q * 3] = x; TKT[q * 3 + 1] = y; TKT[q * 3 + 2] = z; }
      evenPath(TKT, 3, nk - 1, TKT[0], TKT[1], TKT[2]);
      /* (a free tendril's curve is drawn to its own length, about its root) */
      { const bn0 = max(cl(ten * 1.4), conv); if (bn0 < 0.999) { let len = 0; for (let q = 1; q < nk; q++) len += hypot(TKT[q * 3] - TKT[q * 3 - 3], TKT[q * 3 + 1] - TKT[q * 3 - 2], TKT[q * 3 + 2] - TKT[q * 3 - 1]); const f = lerp(max(0.6, min(1.6, TENL[tq] * ue * 0.97 / max(0.5, len))), 1, bn0); for (let q = 1; q < nk; q++) { TKT[q * 3] = ox + (TKT[q * 3] - ox) * f; TKT[q * 3 + 1] = oy + (TKT[q * 3 + 1] - oy) * f; TKT[q * 3 + 2] = softFloor(oz + (TKT[q * 3 + 2] - oz) * f, 0.8, 7); } } }
      /* the knots follow (the root is pinned); the chain of equal links along them */
      { const o6 = ti * NKF * 6, bnd = max(cl(ten * 1.4), conv), stf = 1 + 2.2 * bnd + 1.2 * tfan + zq, lg = T.lag * TI_L[ti] / 0.45; const fq = max(cl(bnd * 2), cl(tfan * 2), min(1, abs(gust)), 0.5 * AV[V.vig], 0.7 * sstep(0.8, 4, spd)); follow(TN, o6, nk, TKT, lerp(19, 34, fq) * stf, lerp(2.7, 5.0, fq) * (stf + 3.6 * bnd) / lg, lerp(0.7, 0.46, fq) + 0.25 * zq, dt, snapT, shx, shy, 300, 400);
        TN[o6] = ox; TN[o6 + 1] = oy; TN[o6 + 2] = oz; let pl = 0; for (let q = 1; q < nk; q++) { const a = o6 + q * 6; pl += hypot(TN[a] - TN[a - 6], TN[a + 1] - TN[a - 5], TN[a + 2] - TN[a - 4]); }
        const Lw = lerp(TENL[tq] * ue * 0.97, pl, bnd), seg = max(1e-4, s1(A, SK.tlen + ti, Lw, Lw > A[SK.tlen + ti] ? 9 + 51 * sstep(0.1, 0.5, bnd) : 9, dt, snapT) / (nk - 1));   /* (its length follows: a tendril let go draws back, it does not vanish from its captive) */ TKP[0] = ox; TKP[1] = oy; TKP[2] = oz; { const a = o6 + (nk - 1) * 6; SV[3] = TN[a]; SV[4] = TN[a + 1]; SV[5] = TN[a + 2]; }   /* (where the last knot's own spring has it: a bound tendril's end) */
        chainLay(TN, o6 + 6, nk - 1, ox, oy, oz, seg, 0.6, lod ? lerp(0.342, -0.342, bnd) : lerp(0.788, 0.5, bnd), TKP, 3, st.cd, (NTL + NTR + ti * NKF) * 3, snapT ? -1 : 30 * dt);   /* (a free tendril's knot bends 38 degrees at most, one wound round its captive 60; with half the knots, 70 and 110) */ const px = TKP[(nk - 1) * 3], py = TKP[(nk - 1) * 3 + 1], pz = TKP[(nk - 1) * 3 + 2];
        /* (a bound tendril ends ON its target: what is left of the gap is shared out along it) */
        const onT = sstep(0.7, 1, bnd); if (onT > 0.001) { const ex = (SV[3] - px) * onT, ey = (SV[4] - py) * onT, ez = (SV[5] - pz) * onT; for (let q = 1; q < nk; q++) { const f = q / (nk - 1); TKP[q * 3] += ex * f; TKP[q * 3 + 1] += ey * f; TKP[q * 3 + 2] += ez * f; } } }
      for (let h = 0; h < 2; h++) { const q3 = floor((nk - 1) * (h ? 0.72 : 0.4)) * 3, o = ((h ? AI.tendrilOut0 : AI.tendrilMid0) + ti) * 3; AWC[o] = TKP[q3]; AWC[o + 1] = TKP[q3 + 1]; AWC[o + 2] = TKP[q3 + 2]; }
      (AWC[(AI.tendrilTip0 + ti) * 3] = TKP[(nk - 1) * 3], AWC[(AI.tendrilTip0 + ti) * 3 + 1] = TKP[(nk - 1) * 3 + 1], AWC[(AI.tendrilTip0 + ti) * 3 + 2] = TKP[(nk - 1) * 3 + 2]);
      fD(TENP[tq], 0, sg, 0); let hx = SV[0], hy = SV[1], hz = SV[2];
      for (let q = 0; q < nk; q++) { const u = q / (nk - 1), a = max(0, q - 1) * 3, b = min(nk - 1, q + 1) * 3, f = b0 + q; (LK[0] = TKP[q * 3], LK[1] = TKP[q * 3 + 1], LK[2] = TKP[q * 3 + 2], LK[3] = TKP[q * 3] + TKP[b] - TKP[a], LK[4] = TKP[q * 3 + 1] + TKP[b + 1] - TKP[a + 1], LK[5] = TKP[q * 3 + 2] + TKP[b + 2] - TKP[a + 2], LK[6] = hx, LK[7] = hy, LK[8] = hz, fLook(f));
        fD(f, 1, 0, 0); hx = SV[0]; hy = SV[1]; hz = SV[2]; fRz(f, u * 2.2 + 0.35 * sin(t * 0.5 + ti * 1.7 + u * 3));
        /* (slender ribbons, as painted: slim at the port, swelling through the middle, a long fine taper to a wisp: its end is still a pixel wide at fight size, so the tip's anchor sits on something drawn) */
        let w = 3.7 * T.w * wK * (0.13 + 0.22 * pow(sin(PI * min(1, u * 1.08 + 0.02)), 1.2)) * (1 - 0.72 * pow(u, 5)) * (0.3 + 0.7 * ue) * (1 + 0.25 * ten) * (1 - 0.35 * conv * u); if (pul >= 0) { const d = (u - pul) / 0.075; w *= 1 + 0.7 * exp(-d * d); }
        FSC[f] = max(0.0005, w); } }
    return solveD(st, K, k, t, el, lod, unf, dis, conv);
  }
  /* the solver's last part: the extents on the screen (relative to X, Y), the shading's parameters, the occluders */
  function solveD(st, K, k, t, el, lod, unf, dis, conv) {
    const N = st.IN, aw = st.aw, ext = st.ext, se2 = sin(el), ce2 = cos(el), nk = lod ? NKL : NKF; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const m = 6.2 * K + 2; AWC = aw; for (let si = 0; si < 2; si++) { const p = HNT[HNN]; fP(B.HD, p[0] * HEADK, p[1] * HEADK * (si ? -1 : 1), p[2] * HEADK); setP(AI.hornTipL + si); }   /* (BH-body: the great horns' points count in his extents) */
    for (let i = 0, n = ANCH.length * 3; i < n; i += 3) { const x = aw[i] * K, y = (aw[i + 1] * se2 - aw[i + 2] * ce2) * K; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    for (let w = 0; w < 3; w++) for (let si = 0; si < 2; si++) { const W = WING[w]; for (let j = 0; j < W.f.length; j++) { const FF = W.ff, f = WB0[w][si] + 4 + j;
      for (let q = 1; q <= 2; q++) { fP(f, 0, fingerY(FF[j * 4 + 3], FF[j * 4 + 2], q * 0.5) * (si ? -1 : 1) * FSC[f], FF[j * 4 + 2] * q * 0.5 * FSC[f]); const x = SV[0] * K, y = (SV[1] * se2 - SV[2] * ce2) * K; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } }
    for (let i = 0, tp = st.tp; i <= NTL; i += 3) { const x = tp[i * 3] * K, y = (tp[i * 3 + 1] * se2 - tp[i * 3 + 2] * ce2) * K; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const mt = 9 * TWK * K; for (let j = 0; j < NTR; j++) { const f = (TRB + j) * 12, x = FR[f + 9] * K, y = (FR[f + 10] * se2 - FR[f + 11] * ce2) * K; if (x - mt < x0) x0 = x - mt; if (x + mt > x1) x1 = x + mt; if (y - mt < y0) y0 = y - mt; if (y + mt > y1) y1 = y + mt; }   /* (BH-body: every knot, and room for the ribbon's breadth and glow: it was cut off straight at the drawing's edge) */
    for (let ti = 0; ti < NTEN; ti++) { const b0 = TK0 + ti * NKF; for (let q = 0; q < nk; q += 2) { const f = (b0 + q) * 12, x = FR[f + 9] * K, y = (FR[f + 10] * se2 - FR[f + 11] * ce2) * K; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    ext[0] = x0 - m; ext[1] = y0 - m; ext[2] = x1 + m; ext[3] = y1 + m;   /* (BH-aether: the streams' light reaches further than their knots: the margin above holds it) */
    /* the shading: star, joints, eyes (they blink), charge; blades, tendrils, throat, convergence; the six wing pulses */
    const xp = st.xp, chg = st.A[SK.chg], open = st.A[SK.open], jaw = st.A[SK.jaw], roar = st.A[SK.roar], look = st.A[SK.look];
    xp[0] = min(2, N[I.star] * sstep(0, 0.16, unf) * (1 + 0.6 * open + 0.4 * chg)) * (1 - 0.62 * (st.cdim || 0)); xp[1] = min(2, N[I.joint] * (1 + 0.6 * chg)) * sstep(0.1, 0.5, unf); xp[2] = N[I.eye] * (1 + 0.5 * chg) * sstep(0.05, 0.3, unf) * st.blink; xp[3] = chg;
    xp[4] = N[I.bladeGlow]; xp[5] = min(2, N[I.tenGlow] * (1 + 0.5 * conv + 0.3 * chg)); xp[6] = N[I.lock]; xp[7] = cl(max(0.12, jaw * 0.95, roar, conv) * (0.7 + 0.3 * max(chg, conv, roar, look * 0.6)) + 0.1);
    for (let i = 0; i < 6; i++) st.wp[i] = N[I.pulse + i];
    /* the occluders (soft shadows and occlusion between the parts): the chest, the abdomen, the pelvis, the head, the thighs */
    OCC_ = st.occ; NOC = 0; occ1(B.CH, -0.2, 0, 0.3, 3.6); occ1(B.AB, 0, 0, -1.8, 2.3); occ1(B.PV, 0, 0, -1.8, 2.7); occ1(B.HD, 1.4 * HEADK, 0, 0.2 * HEADK, 1.5 * HEADK); occ1(B.THL, 0, 0, -LEG.L1 * 0.3, 2.3); occ1(B.THR, 0, 0, -LEG.L1 * 0.3, 2.3); st.nocc = NOC;
    OCC_[44] = aw[AI.star * 3] * WS; OCC_[45] = aw[AI.star * 3 + 1] * WS; OCC_[46] = aw[AI.star * 3 + 2] * WS; OCC_[47] = 1;   /* (the Star Core's place rides in the last occluder slot, which the occlusion loop never reaches) */
    st.dis = dis; st.unf = unf; st.conv = conv; return st;
  }

  /* ================= data sets (full / fight detail), the GPU's state ================= */
  let D = null, DL = null;
  function data(lo) { if (lo) return DL || (DL = { ready: false, up: false, it: null, q: 0.5, G: null }); return D || (D = { ready: false, up: false, it: null, q: 1, G: null }); }
  function step(ms, lo) { const d = data(lo); if (d.ready) return true; if (typeof GLM === 'undefined' || !RH) return false; d.it = d.it || gen(d.q, d); const until = nowMs() + ms; try { while (!d.ready && nowMs() < until) if (d.it.next().done && !d.ready) throw new Error('his meshes ended unfinished'); } catch (e) { d.it = d.G = null; throw e; }   /* (BH-body: a build that throws, for want of memory say, starts afresh the next time; its generator is spent, and asking it again went round for ever: a frozen page) */ return d.ready; }
  /* THE DETAIL TEXTURE (generated when his program first draws, and again after a release or a lost context; never kept in memory): 256 x 256, tiling,
     mipmapped by the GPU (about 350 KB there). R brushed streaks along u, G a soft mottle (patina, the hammer's work), B fine grain, A sparse scratches */
  function detailTex() { const N = 256, D = new Uint8Array(N * N * 4); let sd = 1234567; const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
    const lat = (px, py) => { const A = new Float32Array(px * py); for (let i = 0; i < A.length; i++) A[i] = rnd(); A.px = px; A.py = py; return A; };
    const vnP = (A, x, y) => { const px = A.px, py = A.py, xi = floor(x), yi = floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), x0 = xi % px, x1 = (x0 + 1) % px, y0 = yi % py, y1 = (y0 + 1) % py; return lerp(lerp(A[y0 * px + x0], A[y0 * px + x1], ux), lerp(A[y1 * px + x0], A[y1 * px + x1], ux), uy); };
    const S1 = lat(5, 128), S2 = lat(11, 256), S3 = lat(3, 64), M1 = lat(6, 6), M2 = lat(13, 13), M3 = lat(29, 29), M4 = lat(64, 64), G1 = lat(128, 128), F = new Float32Array(N * N);
    for (let k = 0; k < 90; k++) { let x = rnd() * N, y = rnd() * N; const a = (rnd() - 0.5) * (k % 7 === 0 ? 2.6 : 0.5), dx = cos(a), dy = sin(a), n = 14 + rnd() * rnd() * 150, w = 0.35 + 0.65 * rnd();
      for (let i = 0; i < n; i++) { const t = i / n, v = w * sin(PI * t), xi = floor(x), yi = floor(y), fy = y - yi; F[((yi % N + N) % N) * N + ((xi % N + N) % N)] += v * (1 - fy); F[(((yi + 1) % N + N) % N) * N + ((xi % N + N) % N)] += v * fy; x += dx; y += dy; } }
    for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const u = x / N, v = y / N;
      D[i * 4] = 255 * cl(0.45 * vnP(S1, u * 5, v * 128) + 0.35 * vnP(S2, u * 11, v * 256) + 0.2 * vnP(S3, u * 3, v * 64)); D[i * 4 + 1] = 255 * cl(0.5 + 1.5 * (0.42 * vnP(M1, u * 6, v * 6) + 0.28 * vnP(M2, u * 13, v * 13) + 0.18 * vnP(M3, u * 29, v * 29) + 0.12 * vnP(M4, u * 64, v * 64) - 0.5));
      D[i * 4 + 2] = 255 * (0.5 * rnd() + 0.5 * vnP(G1, u * 128, v * 128)); D[i * 4 + 3] = 255 * cl(F[i]); }
    return { size: N, data: D }; }
  let DTS = false; const dtSet = () => { if (!DTS && typeof GLM !== 'undefined' && GLM.skinDetail) { GLM.skinDetail(detailTex); DTS = true; } };
  let NOGL = false, FAIL = 0, RETRY = 0, LASTF = 0;
  const fail = e => { const t = nowMs(); if (t - LASTF > 20000) FAIL = 0; LASTF = t; if (++FAIL >= 3) NOGL = true; else RETRY = t + 1500; try { console.warn('Bahamut GL: ' + String(e && e.stack || e)); } catch (e2) {} };
  /* v672 HD: the new body (31x2, BAHAMUT_HD) stands before this one wherever it can be drawn; null: this model, as ever. The rules (20gd: where he hangs) go on reading THIS model's crest and
     extents (anchor0, covers0), so his places in a fight are what they were; what is seen (every effect's joint, the veil) reads the body that is drawn */
  const HDX = () => { const h = typeof BAHAMUT_HD !== 'undefined' ? BAHAMUT_HD : null; return h && h.on() ? h : null; }, hdUp = () => { const h = HDX(); return h && (h.ready(1) || h.ready(0)) ? h : null; };
  const drawV = (c, X, Y, size, S, o) => { const h = HDX(); if (h && S) { o = o || {}; if (o.shadow !== false && S._bh && !S._bh.first) groundShadow(c, S, X, Y, size); const r = h.draw(c, X, Y, size, S, o); if (r) return true; if (!usable0()) return !!h.ready || false; } return draw(c, X, Y, size, S, o); };
  const anchorV = (name, size, S, o, el) => { const h = hdUp(); if (h && S && AI[name] != null) try { const r = h.anchor(name, size, S, o, el); if (r) return r; } catch (e) {} return anchor(name, size, S, o, el); };
  const boundsV = (size, S, o, el) => { const h = hdUp(); if (h && S) try { const r = h.bounds(size, S, o, el); if (r) return r; } catch (e) {} return bounds(size, S, o, el); };
  const coversV = (size, S, x, y, r) => { const h = hdUp(); if (h && S) try { return h.covers(size, S, x, y, r); } catch (e) {} return covers(size, S, x, y, r); };
  const previewV = (c, w, h2, S, o) => { const h = HDX(); if (h && h.preview(c, w, h2, S || PVS || (PVS = idle(2, 0)), o)) return true; return usable0() ? drawPreview(c, w, h2, S, o) : false; };
  const warmV = who => { const h = HDX(); if (h && h.warm(typeof who === 'string' ? who : 'party')) return true; return warm(who); }, releaseV = who => { if (typeof who === 'string' && typeof BAHAMUT_HD !== 'undefined' && BAHAMUT_HD) BAHAMUT_HD.release(who); return release(); };
  function usable() { return !!HDX() || usable0(); }
  function usable0() {
    if (NOGL || (RETRY && nowMs() < RETRY) || flag('__BH_GL') === 0 || typeof GLM === 'undefined' || !RH || !GLM.skinOk || !(GLM.BONES >= 48) || !GLM.skinOk(flag('__BH_SYNC') === 1, flag('__BH_GL') === 1 || flag('__NG_GL') === 1 /* (BH-final: on a software rasteriser only where a test forces him: nothing is compiled there otherwise) */)) return false;   /* (his own program in GLM: compiled on the first ask, in the background where the driver can; false while it compiles and on a device that cannot take it) */
    return !(GLM.soft && !(flag('__BH_GL') === 1 || flag('__NG_GL') === 1));
  }
  let IDLE = 0, WANTF = false, FULLT = 0, FULLTM = 0; const FULLKEEP = 4000;
  /* THE FULL SET IS A GUEST. A fight keeps only the fight set resident (about 6 MB of buffers). The full-detail set (10 MB) is built and uploaded when
     something first draws at full detail (the roster's preview, a close-up; warm(true) starts it ahead), and both its GPU buffers and its arrays are
     dropped once nothing has drawn it for FULLKEEP ms (a timer: the preview closing ends the draws, so no draw could notice) */
  function dropFull() { if (D && D.G) for (const k in D.G) { const m = D.G[k]; if (m.gl) { if (GLM.free) GLM.free(m); else m.gl = null; } } D = null; }
  function fullSweep() { FULLTM = 0; if (!D || flag('__BH_KEEPFULL')) return; if (nowMs() - FULLT > FULLKEEP) dropFull(); else armFull(); }
  function armFull() { if (!FULLTM && typeof setTimeout === 'function') { FULLTM = setTimeout(fullSweep, 1500); if (FULLTM && FULLTM.unref) FULLTM.unref(); } }
  function useFull() { FULLT = nowMs(); armFull(); }
  /* warm([full]): build the fight set in idle-time slices, upload it and run his program once (one tiny pass with every group); warm(true) goes on to
     build the full set too (a preview about to open) */
  function warm(full) {
    if (!usable0()) { if (typeof GLM !== 'undefined' && ((GLM.info && GLM.info.skinFailed) || (GLM.stats && GLM.stats.failed))) return false; if (NOGL || flag('__BH_GL') === 0 || typeof GLM === 'undefined' || !RH || !GLM.skinOk || (GLM.soft && !(flag('__BH_GL') === 1 || flag('__NG_GL') === 1))) return false; }   /* (his program still compiling in the background: the meshes are built meanwhile) */
    const a = data(true); if (full) { WANTF = true; useFull(); } if ((a.up && !(WANTF && !(D && D.ready))) || IDLE) return true; IDLE = 1;
    const go = () => { const run = ms => { try { if (NOGL || (GLM.info && GLM.info.skinFailed) || (GLM.stats && GLM.stats.failed)) { IDLE = 0; WANTF = false; return; } const lo = !a.ready || !WANTF; if (!step(ms, lo)) return go(); if (!a.up) { upload(true); if (!a.up) return go(); } if (WANTF && !(D && D.ready)) { data(false); return go(); } } catch (e) { fail(e); } IDLE = 0; WANTF = false; };
      if (typeof requestIdleCallback === 'function') requestIdleCallback(dl => run(dl.didTimeout ? 3 : max(1, min(8, dl.timeRemaining() - 1))), { timeout: 200 }); else setTimeout(() => run(3), 30); };
    go(); return true;
  }
  const UPB = new Float32Array(384), UPX = new Float32Array(12), UPI = [];
  function upload(lo) { const d = data(lo); dtSet(); if (d.up || !d.ready || !GLM.skinOk()) return; UPI.length = 0; for (let i = 3; i < 384; i += 8) UPB[i] = 1;
    for (const n in d.G) UPI.push({ mesh: d.G[n], R0: [1, 0, 0], R1: [0, 1, 0], R2: [0, 0, 1], T: [0, 0, 0], alpha: n.indexOf('aeth') === 0 ? 0.99 : 1, glow: 0, kind: 0, wear: 0, spill: 0, fx: 0, bones: UPB, xp: UPX });
    GLM.renderSkin(4, 4, { px: [1, 0, 0], py: [0, 1, 0], pd: [0, 0, 1], cl: [1, 0, 1, 0], v: [0, 0, 1], lk: [0, 0, 1], ls: [0, 0, 1], lr: [1, 0, 0], up: [0, 0, 1], low: lowFxG(), t: 0 }, UPI); d.up = true; }
  function ensure(lo) { if (!usable0()) return false; dtSet(); const d = data(lo); if (!d.ready) { try { step(1e9, lo); } catch (e) { fail(e); return false; } } return d.ready; }
  /* release(): free every GPU buffer (the meshes keep their arrays: a later draw or warm uploads them again) */
  function release() { let n = 0; if (typeof GLM !== 'undefined' && GLM.skinDetailFree) GLM.skinDetailFree(); for (const d of [D, DL]) { if (!d || !d.G) continue; for (const k in d.G) { const m = d.G[k]; if (m.gl) { n += m.gl.b ? 5 : 4; if (GLM.free) GLM.free(m); else m.gl = null; } } d.up = false; } return n; }
  const gpuCount = () => { let n = 0; for (const d of [D, DL]) if (d && d.G) for (const k in d.G) { const m = d.G[k]; if (m.gl) n += m.gl.b ? 5 : 4; } return n; };
  const gpuBytes = () => { let n = 0; for (const d of [D, DL]) if (d && d.G) for (const k in d.G) { const m = d.G[k]; if (m.gl) n += m.pos.byteLength + m.nrm.byteLength + m.att.byteLength + m.bw.byteLength + m.idx.byteLength; } return n; };

  /* ================= drawing: one static mesh and one palette a group; nothing is uploaded but uniforms ================= */
  const STATS = { ms: 0, msPose: 0, n: 0, W: 0, H: 0, calls: 0, tris: 0, passes: 0, bones: 0, lod: 0 }, RES = { k: 1 };
  const ITEM = GROUPS.map(g => ({ g, mesh: null, R0: new Float32Array([1, 0, 0]), R1: new Float32Array([0, 1, 0]), R2: new Float32Array([0, 0, 1]), T: new Float32Array(3), alpha: 1, glow: 0, glow2: 0, kind: 0, wear: 0, spill: 0, fx: 0, bones: g.pal, xp: new Float32Array(12), sailT: 0, sailR: 0, sailP: 0, outline: false }));
  const HITEM = GROUPS.map(g => (g.trans && !g.glow ? { g, mesh: null, R0: new Float32Array([1, 0, 0]), R1: new Float32Array([0, 1, 0]), R2: new Float32Array([0, 0, 1]), T: new Float32Array(3), alpha: 0.99, glow: 0, glow2: 0, kind: 0, wear: 0, spill: 0, fx: 0, bones: g.pal, xp: null, first: 0, cnt: 0, outline: false } : null)), HL = [];   /* (the tendrils' glow shells: the same mesh and palette, the stretch of its triangles after the ribbons') */
  const LIST = [], SVB = { px: new Float32Array([1, 0, 0]), py: new Float32Array(3), pd: new Float32Array(3), v: new Float32Array(3), cl: new Float32Array(4), lk: new Float32Array(3), ls: new Float32Array(3), lr: new Float32Array(3), up: new Float32Array([0, 0, 1]), low: false, rim: new Float32Array(3), amb: new Float32Array(3), t: 0, keep: 2, outline: 0, clip: null, occ: null, nocc: 0 };
  /* the lights (the pass's space: x right, y toward the camera, z up): 0 the dungeon's (a broad cool key from the upper left front, a warm rim from behind
     above: the crown's edge), 1 a low warm key from the right with a cold rim (the second light of the close-ups) */
  const LIGHTS = [{ lk: [-0.42, 0.45, 0.8], ls: [-0.3, 0.25, 0.92], lr: [0.55, -0.7, 0.46], rim: [1.45, 1.0, 0.56], amb: [1, 1, 1] }, { lk: [0.72, 0.5, 0.35], ls: [0.5, 0.6, 0.6], lr: [-0.7, -0.5, 0.5], rim: [0.55, 0.8, 1.5], amb: [1.05, 0.92, 0.82] }];
  for (const L of LIGHTS) for (const n of ['lk', 'ls', 'lr']) { const v = L[n], l = hypot(v[0], v[1], v[2]); v[0] /= l; v[1] /= l; v[2] /= l; }
  const hq = () => { if (lowFxG()) return false; try { return typeof GQ === 'undefined' || !GQ.level || GQ.level() === 0; } catch (e) { return true; } };
  const GLCAP = 2048, FCAP = 1.75, LODK = 12.5;   // the pass's largest side; a fight's device px a CSS px; the px a model unit above which the full set draws
  let BLC = null, BLX = null, BL2 = null, BL2X = null; const POPT = { lod: false, tile: 0, el: null, still: false, force: false };
  function pass(c, S, X, Y, size, opts) {
    if (NOGL) return null; opts = opts || {}; dtSet();
    const tf = c.getTransform ? c.getTransform() : null, devT = tf ? max(0.25, hypot(tf.a, tf.b)) : 1, K = unitOf(size), st0 = S._bh;
    let lod = opts.lod != null ? !!opts.lod : !opts.full && K * devT < LODK; if (opts.lod == null && !opts.full && st0 && st0.lodSel != null) lod = st0.lodSel;
    let DS = null; if (!lod) { const f = data(false); useFull(); if (!f.ready && usable0()) { try { step(opts.wait || opts.still || flag('__BH_SYNC') ? 1e9 : 5, false); } catch (e) { fail(e); } } if (f.ready) DS = f; }   /* (the full set, not built yet: in 5 ms slices a frame, the fight set drawn meanwhile; a still waits for it) */
    if (!DS) { if (!ensure(true)) return null; DS = DL; } const lodM = DS === DL;
    try {
      const tP = nowMs(), el = opts.el == null ? EL : opts.el; POPT.tile = opts.tile; POPT.still = !!opts.still; POPT.lod = lodM; POPT.el = el; const st = solve0(S, size, POPT); if (opts.lod == null && !opts.full) st.lodSel = lod;
      const low = !!(S.lowFx || lowFxG() || opts.low), dis = st.dis, alp = (opts.alpha == null ? 1 : opts.alpha) * (S.alpha == null ? 1 : cl(S.alpha)) * sstep(0, 0.1, st.unf);
      /* the palettes, the items */
      LIST.length = 0; HL.length = 0; let nb = 0; const soft = GLM.soft && !flag('__BH_GLHQ'), dev = devT * (soft ? 0.5 : RES.k) * (typeof GQ !== 'undefined' && GQ.animaK ? GQ.animaK() : 1) * (opts.res || 1), devC = lodM && !opts.full && dev > FCAP ? FCAP : dev, tS = opts.shaderT != null ? opts.shaderT : opts.still ? st.IN[I.t] % 1000 : nowMs() / 1000 % 1000;   /* (the shader's clock: wall time; a still, or opts.shaderT, pins it: the same pose then draws the same picture) */
      for (let gi = 0; gi < GROUPS.length; gi++) { const g = GROUPS[gi], mesh = DS.G[g.name]; if (!mesh || (opts.hide && opts.hide.indexOf(g.name) >= 0)) continue; const it = ITEM[gi], P = g.pal, bn = g.bones, n = bn.length, xp = it.xp, sx = st.xp;
        if (g.rel) for (let i = 0; i < n; i++) fPalRel(P, i * 8, bn[i], BIND, bn[i]); else for (let i = 0; i < n; i++) fPal(P, i * 8, bn[i], FSC[bn[i]]); nb += n;
        it.mesh = mesh; it.spill = g.trans ? 0 : cl((dis - (g.wing != null ? 0 : g.name === 'tail' ? 0.1 : 0.25)) / 0.75); it.alpha = g.trans ? 0.99 * (1 - sstep(0.3, 0.9, dis)) : 1;   /* (the lights never write depth: they add) */
        for (let i = 0; i < 8; i++) xp[i] = sx[i]; xp[8] = g.trans && !g.glow ? 0 : st.IN[I.rm]; /* (reduced motion: the star's light does not breathe) */ xp[9] = g.trans && !g.glow ? 0 : st.cph || 0;   /* (the core's heartbeat) */ xp[10] = K * devC; xp[11] = g.wing != null ? 2 : 0;
        if (g.trans) { xp[1] = st.wv[0]; xp[4] = st.wv[3] * (st.wv[3] > 0 ? 1 : 0); }   /* (BH-aether: the wing stroke's phase and strength, in the slots of the joints and the blades, which no light uses: each push sends a surge out from the roots) */
        if (g.wing != null) { xp[6] = st.lockG[g.wing]; xp[8] = st.wp[g.wing * 2]; xp[9] = st.wp[g.wing * 2 + 1]; }
        else if (g.glow) { /* (the lights' strengths ride in the pose's own slots) */ }
        else if (g.trans) { const per = lodM ? 4 : 2; for (let i = 0; i < 4; i++) xp[8 + i] = i < per ? st.tpu[g.ten + i] : -1; xp[0] = g.ten; xp[6] = st.conv; xp[7] = K * devC;   /* (their four pulses ride where the px a unit does elsewhere: it moves to the throat's slot) */ it.first = 0; it.cnt = mesh.h0 || 0;
          if (mesh.h0 && !low && dis < 0.6) { const ht = HITEM[gi]; ht.mesh = mesh; ht.first = mesh.h0; ht.cnt = mesh.idx.length - mesh.h0; ht.xp = xp; ht.spill = dis; HL.push(ht); } }
        else xp[6] = g.name === 'body' ? sstep(0, 0.3, sx[6]) : g.name === 'legs' ? sstep(0.5, 0.8, sx[6]) : sstep(0.65, 1, sx[6]);
        if (g.sail) { const w = g.wing, sl = st.sail; it.sailT = sl[w * 3]; it.sailR = sl[w * 3 + 1] * (opts.still ? 0.4 : 1); it.sailP = sl[w * 3 + 2]; }   /* (BH-anim: the membranes' clock, flutter and belly come from the solver's stroke) */ LIST.push(it); }
      for (let i = 0; i < HL.length; i++) LIST.push(HL[i]);
      STATS.msPose = STATS.msPose * 0.9 + (nowMs() - tP) * 0.1; STATS.bones = nb; STATS.lod = lodM ? 1 : 0; if (!LIST.length) return st;
      /* the view, the lights, the box */
      const se2 = sin(el), ce2 = cos(el), Lg = LIGHTS[opts.light || 0], fl = cl(num(S.flash, 0)), Sv = SVB; Sv.py[0] = 0; Sv.py[1] = se2; Sv.py[2] = -ce2; Sv.pd[0] = 0; Sv.pd[1] = ce2; Sv.pd[2] = se2; Sv.v[0] = 0; Sv.v[1] = ce2; Sv.v[2] = se2;
      for (let i = 0; i < 3; i++) { Sv.lk[i] = Lg.lk[i]; Sv.ls[i] = Lg.ls[i]; Sv.lr[i] = Lg.lr[i]; Sv.rim[i] = Lg.rim[i]; Sv.amb[i] = Lg.amb[i] * (1 + (i === 0 ? 0.9 : i === 1 ? 0.7 : 0.6) * fl); }
      Sv.low = low; Sv.t = tS; Sv.occ = st.occ; Sv.nocc = low ? 0 : st.nocc;
      let rx0 = floor(X + st.ext[0]), ry0 = floor(Y + st.ext[1]), rx1 = ceil(X + st.ext[2]), ry1 = ceil(Y + st.ext[3]); const vb = RH.visBox(c); if (vb) { rx0 = max(rx0, vb[0]); ry0 = max(ry0, vb[1]); rx1 = min(rx1, vb[2]); ry1 = min(ry1, vb[3]); }
      if (!(rx1 > rx0 + 1 && ry1 > ry0 + 1)) return st;
      const bw = rx1 - rx0, bh = ry1 - ry0; let W = ceil(bw * devC), H = ceil(bh * devC); const scl = min(1, GLCAP / max(W, H)); W = max(2, ceil(W * scl)); H = max(2, ceil(H * scl));
      const kk = K * WS > 0 ? K / WS : 1; Sv.cl[0] = 2 * kk / bw; Sv.cl[1] = 2 * (X - rx0) / bw - 1; Sv.cl[2] = -2 * kk / bh; Sv.cl[3] = 1 - 2 * (Y - ry0) / bh;
      const t0 = nowMs(); STATS.passes = 0; STATS.calls = 0; STATS.tris = 0;
      const blm = low || opts.bloom === false || flag('__BH_NOBLOOM') ? 0 : num(opts.bloom, 0) * alp; let blOK = false, bw2 = 0, bh2 = 0;
      if (blm > 0.01 && typeof document !== 'undefined') { /* the bloom: the lit parts alone (the same meshes, the shader's emissive terms only, so the armour still hides what is behind it), small, blurred */
        try { if (!BLC) { BLC = document.createElement('canvas'); BLX = BLC.getContext('2d'); BL2 = document.createElement('canvas'); BL2X = BL2.getContext('2d'); }
          bw2 = max(8, ceil(W / 5)); bh2 = max(8, ceil(H / 5)); for (const it of LIST) if (!it.g.trans) it.xp[11] += 1; const cv2 = GLM.renderSkin(bw2, bh2, Sv, LIST); for (const it of LIST) if (!it.g.trans) it.xp[11] -= 1;
          if (cv2 && BLX && BL2X) { STATS.passes++; STATS.calls += GLM.stats.calls; STATS.tris += round(GLM.stats.tris); const pd = 8, cw = bw2 + pd * 2, chh = bh2 + pd * 2; if (BLC.width !== cw || BLC.height !== chh) { BLC.width = cw; BLC.height = chh; }
            BLX.setTransform(1, 0, 0, 1, 0, 0); BLX.globalCompositeOperation = 'source-over'; BLX.clearRect(0, 0, cw, chh); BLX.filter = 'blur(1.6px)'; BLX.drawImage(cv2, 0, 0, bw2, bh2, pd, pd, bw2, bh2); BLX.filter = 'none';
            const w3 = ceil(cw / 3), h3 = ceil(chh / 3); if (BL2.width !== w3 || BL2.height !== h3) { BL2.width = w3; BL2.height = h3; } BL2X.setTransform(1, 0, 0, 1, 0, 0); BL2X.clearRect(0, 0, w3, h3); BL2X.filter = 'blur(1.3px)'; BL2X.drawImage(BLC, 0, 0, cw, chh, 0, 0, w3, h3); BL2X.filter = 'none'; blOK = true; } } catch (e) { blOK = false; } }
      const cvs = GLM.renderSkin(W, H, Sv, LIST); if (!cvs) return null; STATS.passes++; STATS.calls += GLM.stats.calls; STATS.tris += round(GLM.stats.tris); STATS.W = W; STATS.H = H;
      if (alp > 0.004) { c.save(); c.globalAlpha = min(1, alp); if (opts.comp) c.globalCompositeOperation = opts.comp; c.imageSmoothingEnabled = true; c.drawImage(cvs, 0, 0, W, H, rx0, ry0, bw, bh);
        if (blOK) { const pd = 8, sx = bw / bw2, sy = bh / bh2; c.globalCompositeOperation = 'screen'; c.globalAlpha = min(1, 0.55 * blm); c.drawImage(BLC, 0, 0, BLC.width, BLC.height, rx0 - pd * sx, ry0 - pd * sy, BLC.width * sx, BLC.height * sy); c.globalAlpha = min(1, 0.75 * blm); c.drawImage(BL2, 0, 0, BL2.width, BL2.height, rx0 - pd * sx, ry0 - pd * sy, BLC.width * sx, BLC.height * sy); }
        c.restore(); }
      STATS.ms = STATS.ms * 0.9 + (nowMs() - t0) * 0.1; STATS.n++; if (!GLM.soft && STATS.n > 20) RES.k = STATS.ms > 7 ? max(0.6, RES.k - 0.02) : STATS.ms < 3.5 ? min(1, RES.k + 0.01) : RES.k;
      return st;
    } catch (e) { fail(e); return null; }
  }

  /* ================= the contract ================= */
  /* a pose with every field at its default (the idle hover) */
  function idle(form, t) { return { t: t || 0, dt: 0, form: form || 0, tile: 0, alpha: 1, lowFx: false, rm: false, flash: 0, face: 1, yaw: 0.88, bank: 0, pitch: 0, z: 0, vx: 0, vy: 0, speed: 0, turnRate: 0, settle: 0,
    spread: SPREAD0.slice(), beat: 0.3, ph: null, brake: 0, unfold: 1, wingPulse: [0, 0, 0, 0, 0, 0], slashL: 0, slashR: 0, bladeGlow: 0, headAim: null, jaw: 0, lookDown: 0, roar: 0, eye: 0.7, star: 0.6, starOpen: 0, lock: 0, jointGlow: 0.5,
    tailMode: 'rest', tailK: 0, sweep: 0, spin: 0, tendrils: null, converge: 0, tendrilGlow: 0.6, dissolve: 0, charge: 0 }; }
  /* draw(c, X, Y, size, S [, opts]): X, Y the floor point under his body's centre; true when drawn (false: the caller draws the old art).
     opts: tile, bloom (0..1, off by default), lod / full, light (0 / 1), el (the view's elevation), hide [group names], still, shadow (false: none) */
  function draw(c, X, Y, size, S, opts) { if (!S || !usable0()) return false; opts = opts || {}; if (opts.shadow !== false && S._bh && !S._bh.first) groundShadow(c, S, X, Y, size); return !!pass(c, S, X, Y, size, opts); }
  function solve(size, S, opts) { try { return solve0(S, size, opts || {}); } catch (e) { return null; } }
  /* anchor(name, size, S, out): a named point's offset from X, Y in px (out.x, out.y) and a depth hint (out.z: larger is nearer the camera); the pose is
     solved here when S has moved on since the last solve, so it always matches the frame drawn from the same S */
  const AOPT = { lod: false, tile: 0, el: null, still: false, force: false };
  function anchor(name, size, S, o, el) { o = o || { x: 0, y: 0, z: 0 }; if (!S) return null; const i = AI[name]; if (i == null) return null; let st; AOPT.lod = !!(S._bh && S._bh.lod > 0); AOPT.tile = S.tile; AOPT.el = el == null ? null : el; try { st = solve0(S, size, AOPT); } catch (e) { return null; }
    const a = st.aw, K = st.K, se2 = el == null ? SE : sin(el), ce2 = el == null ? CE : cos(el); o.x = a[i * 3] * K; o.y = (a[i * 3 + 1] * se2 - a[i * 3 + 2] * ce2) * K; o.z = (a[i * 3 + 1] * ce2 + a[i * 3 + 2] * se2) * K; return o; }
  /* bounds(size, S): the screen extents relative to X, Y ({ x0, y0, x1, y1 } px) of this pose: wings, horns, tail, tendrils */
  function bounds(size, S, o, el) { if (!S) return null; let st; AOPT.lod = !!(S._bh && S._bh.lod > 0); AOPT.tile = S.tile; AOPT.el = el == null ? null : el; try { st = solve0(S, size, AOPT); } catch (e) { return null; } o = o || {}; o.x0 = st.ext[0]; o.y0 = st.ext[1]; o.x1 = st.ext[2]; o.y1 = st.ext[3]; return o; }
  /* (BH-anim) covers(size, S, x, y [, r]): is the screen point (px from X, Y; r px round it) under his BODY (answers 2) or under a wing's MEMBRANE (1) in this
     pose, or clear (0)? At his size his extents say nothing about what he hides: the moves ask this for the pet and for an enemy's warning. A wing is the fan
     shoulder - elbow - wrist - its finger tips; the body the chest-to-pelvis capsule, the head and the neck between; (BH-body) an arm or a leg answers 1 too. */
  const HCV = [[...HNT[0], 0], [...HN_C(0.33, 1), HNR], [...HN_C(0.64, 1), HNR * 0.7], [...HNT[HNN], HNR * 0.35]];   // (the horns for covers(): where each piece ends, and its breadth)
  const CVP = new Float64Array(24), LIMBR = F64([0, 2.8, 1.8, 1.0, 1.8, 0, 1.8, 1.5, 1.6]);   // (LIMBR: the limb capsules' radii, units: thigh, shin, metatarsus, foot; upper arm, forearm, hand)
  function covers(size, S, x, y, r) { if (!S) return 0; let st; AOPT.lod = !!(S._bh && S._bh.lod > 0); AOPT.tile = S.tile; AOPT.el = null; try { st = solve0(S, size, AOPT); } catch (e) { return 0; } const K = st.K; r = r || 0;
    const seg = (ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, u = l2 > 1e-9 ? cl(((x - ax) * dx + (y - ay) * dy) / l2) : 0; return hypot(x - ax - dx * u, y - ay - dy * u); };
    fP(B.CH, 0, 0, 4); const c0x = SV[0] * K, c0y = (SV[1] * SE - SV[2] * CE) * K; fP(B.PV, 0, 0, -5); const p0x = SV[0] * K, p0y = (SV[1] * SE - SV[2] * CE) * K; fP(B.HD, 1.5 * HEADK, 0, 0); const hx = SV[0] * K, hy = (SV[1] * SE - SV[2] * CE) * K;
    fP(B.NK0 + 4, 0, 0, 0); const nx = SV[0] * K, ny = (SV[1] * SE - SV[2] * CE) * K; fP(B.HD, 6.5 * HEADK, 0, -0.4 * HEADK); const mx = SV[0] * K, my = (SV[1] * SE - SV[2] * CE) * K;   /* (BH-head: the long neck in two pieces, slimmer than the old one, and the head to its beak; the crown's needles hide nothing) */
    if (seg(c0x, c0y, p0x, p0y) < 4.6 * K + r || seg(c0x, c0y, nx, ny) < 2.3 * K + r || seg(nx, ny, hx, hy) < 1.9 * K + r || seg(hx, hy, mx, my) < 1.5 * K + r) return 2;
    /* (BH-body) the great horns, each in three pieces; thin: they answer 1 */
    for (let si = 0; si < 2; si++) { let ax = 0, ay = 0; for (let j = 0; j < 4; j++) { const q = HCV[j]; fP(B.HD, q[0] * HEADK, q[1] * HEADK * (si ? -1 : 1), q[2] * HEADK); const bx = SV[0] * K, by = (SV[1] * SE - SV[2] * CE) * K; if (j && seg(ax, ay, bx, by) < HCV[j][3] * HEADK * K + r) return 1; ax = bx; ay = by; } }
    /* (BH-body) the limbs: twice and 1.7 times as long, the legs hang far below the capsule and the arms stand out from it. Each is a chain of thin
       capsules (hip - knee - hock - ankle - the talons; shoulder - elbow - wrist - the talons): what one crosses is thinly covered, like a membrane (1) */
    for (let si = 0; si < 2; si++) { const T = LEGB[si], U = ARMB[si]; let ax = 0, ay = 0, bx, by;
      for (let j = 0; j < 9; j++) { if (j < 4) fP(T + j, 0, 0, 0); else if (j === 4) fP(T + 3, 0.8, 0, -LEG.foot - 3.6); else if (j < 8) fP(U + j - 5, 0, 0, 0); else fP(U + 2, 0.9 * HS, 0, (-ARM.hand - 2.8) * HS);
        bx = SV[0] * K; by = (SV[1] * SE - SV[2] * CE) * K; if (j !== 0 && j !== 5 && seg(ax, ay, bx, by) < LIMBR[j] * K + r) return 1; ax = bx; ay = by; } }
    for (let w = 0; w < 3; w++) for (let si = 0; si < 2; si++) { const b0 = WB0[w][si], nf = NFG[w], FF = WING[w].ff, sg = si ? -1 : 1; let n = 0; const put = () => { CVP[n * 2] = SV[0] * K; CVP[n * 2 + 1] = (SV[1] * SE - SV[2] * CE) * K; n++; };
      fP(b0 + 1, 0, 0, 0); put(); fP(b0 + 2, 0, 0, 0); put(); fP(b0 + 3, 0, 0, 0); put(); for (let j = 0; j < nf; j++) { const f = b0 + 4 + j; fP(f, 0, fingerY(FF[j * 4 + 3], FF[j * 4 + 2], 1) * sg * FSC[f], FF[j * 4 + 2] * FSC[f]); put(); }
      /* (the point, and four more a radius off it: any inside the fan) */
      for (let q = 0; q < (r > 0 ? 5 : 1); q++) { const qx = x + (q === 1 ? r : q === 2 ? -r : 0) * 0.8, qy = y + (q === 3 ? r : q === 4 ? -r : 0) * 0.8; let ins = false; for (let i = 0, j = n - 1; i < n; j = i++) { const yi = CVP[i * 2 + 1], yj = CVP[j * 2 + 1]; if ((yi > qy) !== (yj > qy) && qx < (CVP[j * 2] - CVP[i * 2]) * (qy - yi) / (yj - yi) + CVP[i * 2]) ins = !ins; } if (ins) return 1; } }
    return 0; }
  /* the soft shadow on the floor under him (canvas sprites): fainter and wider the higher he flies */
  function groundShadow(c, S, x, y, size) {
    try { if (typeof glowSprite !== 'function' || typeof blitSized !== 'function') return; const st = S._bh, K = unitOf(size), al = (S.alpha == null ? 1 : cl(S.alpha)) * (1 - st.dis) * sstep(0.1, 0.5, st.unf); if (!(al > 0.02)) return;
      const hgt = st.zU, ha = exp(-hgt * 0.012), spr = glowSprite('#000000'), sp = (st.A[SK.sp + 4] + st.A[SK.sp + 6]) * 0.5, rw = (9 + 34 * sp) * K * (1 + hgt * 0.002), rh = 5.5 * K * (1 + hgt * 0.004);
      c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = min(1, 0.34 * ha * al); blitSized(c, spr, x - rw, y - rh, rw * 2, rh * 2); c.globalAlpha = min(1, 0.3 * ha * al); blitSized(c, spr, x - 6 * K, y - 3 * K, 12 * K, 6 * K); c.restore(); } catch (e) {} }
  /* drawPreview(c, w, h, S [, opts]): the same master asset fitted whole into a w x h box at the full detail, bloom on (the roster, the menu) */
  const PVB = { x0: 0, y0: 0, x1: 0, y1: 0 };
  function drawPreview(c, w, h, S, opts) { if (!usable0()) return false; S = S || PVS || (PVS = idle(2, 0)); if (S.ground == null) S.ground = 0; opts = opts || {}; const b = bounds(100, S, PVB); if (!b) return false; const bw = b.x1 - b.x0, bh = b.y1 - b.y0, f = min(w * 0.96 / bw, h * 0.96 / bh), size = 100 * f;
    return draw(c, (opts.x || 0) + w / 2 - (b.x0 + b.x1) / 2 * f, (opts.y || 0) + h / 2 - (b.y0 + b.y1) / 2 * f, size, S, Object.assign({ full: true, bloom: 0.7, shadow: false }, opts)); }
  let PVS = null;
  /* the proof report: the last frame's triangles, draw calls, passes, the buffers and their bytes, the backend and the renderer string */
  function stats() { const inf = typeof GLM !== 'undefined' && GLM.info ? GLM.info : { renderer: '', backend: 'none', soft: false, skin: false };
    return { tris: STATS.tris, draws: STATS.calls, passes: STATS.passes, bufs: gpuCount(), bufBytes: gpuBytes(), texBytes: inf.skinTexBytes || 0, backend: inf.backend, renderer: inf.renderer, software: !!inf.soft, skinning: inf.skin ? 'GPU bone palette (48 x 8 floats a draw)' : 'none', program: inf.skin ? 'own (GLM skin program; the shared GLM program ' + (inf.shared ? 'is also compiled, by another model' : 'is not compiled') + ')' : 'none', programMs: inf.skinMs || 0, sharedCompiled: !!inf.shared, maxVertexUniforms: inf.maxVertexUniforms || 0, needVertexUniforms: inf.needVertexUniforms || 0, fullResident: !!(D && D.G), bones: STATS.bones, lod: STATS.lod ? 'fight' : 'full', W: STATS.W, H: STATS.H, msPose: STATS.msPose, ms: STATS.ms,
      trisFull: D && D.ready ? D.nt : 0, trisFight: DL && DL.ready ? DL.nt : 0, vertsFull: D && D.ready ? D.nv : 0, vertsFight: DL && DL.ready ? DL.nv : 0, meshBytesFull: D && D.ready ? D.bytes : 0, meshBytesFight: DL && DL.ready ? DL.bytes : 0 }; }
  /* the model's own part table (from the generator's counts) and a census of a data set's groups */
  function parts(lo) { const d = data(!!lo); if (!d.ready) { if (typeof GLM === 'undefined' || !RH) return null; step(1e9, !!lo); } return Object.assign({}, d.parts, { wingBones: WING.map(w => 4 + w.f.length + 6), tailSegLen: TLSEG, tendrilKnots: lo ? NKL : NKF }); }
  function census(lo) { const d = data(!!lo); if (!d.ready) step(1e9, !!lo); const by = {}; let tris = 0; for (const n in d.G) { by[n] = { tris: d.G[n].ntri, verts: d.G[n].nv, bones: GROUPS.find(g => g.name === n).bones.length }; tris += d.G[n].ntri; } return { tris, verts: d.nv, bytes: d.bytes, groups: Object.keys(d.G).length, by }; }
  /* (BH-motion) stroke(S): the last solve's wing beat: [0] its phase, 0 as the push begins .. 1; [1] the push itself, 0..1; [2] his body's height in answer, -1..1; [3] the stroke's strength, 1 in the hover (null before a solve) */
  function stroke(S) { const st = S && S._bh; return st ? st.wv : null; }
  /* the tail's joints of the last solve (for the tests: the segment lengths must not change) */
  function tailPoints(S) { const st = S && S._bh; return st ? st.tp : null; }
  /* AnimaArt's entry (wired by the moves): o.inst.bhS the live pose, else a still per form */
  const STILLS = {};
  function drawAnima(c, k, x, y, size, t, o) { o = o || {}; if (!usable()) return false; const ip = o.inst && o.inst.bhS; let S = ip; if (!S) { S = STILLS[k] || (STILLS[k] = Object.assign(idle(k - 1, 0), { ground: 0 })); S.t = t || 0; S.face = o.flip ? -1 : 1; }
    return drawV(c, x, y, size, S, { alpha: o.alpha == null ? 1 : o.alpha, tile: o.tile, full: !ip, bloom: ip ? 0 : 0.6, shadow: !!ip }); }
  return { API: 1, SCALE, HEIGHT, MT, WS, STATS, RES, ANCH, GROUPS, BONE, WING, PIST, LPIST, NTL, NTS, TLSEG, TRLZ, tailR: i => tailR(i) * TSLIM, NTEN, HEADK, BODYK, ARMK, NKS, NKW, usable, ok: usable, warm: warmV, ensure, step, upload, draw: drawV, drawPreview: previewV, anchor: anchorV, bounds: boundsV, covers: coversV, anchor0: anchor, covers0: covers, get hd() { return HDX(); }, release: releaseV, free: releaseV, stats, gpuCount, gpuBytes,
    idle, idlePose: idle, solve, parts, census, tailPoints, stroke, drawAnima, kOf, unitOf, lights: LIGHTS, get off() { return NOGL; }, get up() { return !!(DL && DL.up); }, get fullUp() { if (!D || !D.G) return false; for (const k in D.G) if (D.G[k].gl) return true; return false; }, dropFull, ready: () => !!(D && D.ready) || !!(DL && DL.ready), meshes: lo => { const d = lo ? DL : D; return (d && d.G) || null; },
    _dbg: { HN_C, HN_R, HN_W, HN_P, FR, FSC, BIND, wingFK, solve0, data } };
})();
if (typeof self !== 'undefined') self.BAHA_GL = BAHA_GL;
