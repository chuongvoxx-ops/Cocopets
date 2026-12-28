/* ---------- (R13 Love scene) R13_LOVE_SCENE: Evermore's lagoon, its living wood, its leaves, the Heart Orchid and the amber, painted once ----------
   The brief (docs/RIFT13-BRIEF.md section 6): a fairy rainforest round one turquoise lagoon; two enormous figs, one rooted on the floor,
   one on the ceiling, their crowns almost meeting across the water; the Heart Orchid hanging in the gap; the start root broad as a road;
   the fern shelf, rain-filled leaves the size of islands, the forked bough through a hanging drop of amber; a waterfall rushing upward;
   fairy light. Sunlit jade, deep emerald shade, turquoise pools, honey gold, white, blush and fuchsia orchids; light through petals and
   the veins of enormous leaves; wet highlights on leaf edges; the middle of each combat surface kept quiet.
   What is here (all of it painted ONCE into cached pictures; a frame only lays them down and adds a few cheap glows):
     THE LAGOON (GAP_EXT.r13evermore, the backdrop seen through every gap, in place of the stage's flat 'r13lagoon'): sunlit turquoise
       water running deeper toward the foot of the view; the lagoon floor far below (sand, sunken roots); the second canopy mirrored in
       the water; caustics shimmering in two drifting nets; lily pads and fallen petals on the surface; shafts of sun. Over the canopy
       (the inverted crown) the view goes the other way, all the way down to the lagoon through the lower fig's crown. Under the rims
       (laid before the floor pictures, so a lip of root covers their tops): hanging vines with flowers and aerial roots; and the
       waterfall, rushing upward from the blush launch orchid to the fern shelf, mist at both ends.
     THE FOREST (drawGround, after the floor): giant waxy leaves leaning out over the water, ferns, bromeliads, sprays of small moth
       orchids, glowing fungi, fairy lanterns (a bell flower with a pollen lamp inside, swaying), the small amber drop by the start with
       two fairies curled inside it, blue butterflies resting on the start root that lift off as the pet passes, pairs of fairies tracing
       loops, petals drifting, a column of sunlight over the Heart Orchid.
     THE HEART ORCHID (drawOrchid, called by makeLove in place of its flat picture): a giant blush moth orchid lying open on the lagoon:
       a back whorl of white petals in layers, two broad blush petals and three sepals with light through them, a fuchsia lip, its
       golden callus and white column; its leaves and lily pads on the water. It is only the flower: the guardian draws over it.
     THE AMBER DROP (drawAmber, in place of the flat ellipse): a hanging teardrop of translucent honey resin round a stretch of the forked
       bough: the bough through it, shelves of sap winding round a magnified flower, a hummingbird held still, the two fairies embracing,
       hovering droplets; a flowering vine wrapped round its outside.
     THE FLOORS (BIOMES.r13love.floorFn / cliffTint / wallFn / bridgeFn): living wood: fig bark in long fibrous courses running along
       each root (round the lagoon they follow the ring), moss on its edges and in its hollows, lichen, small flowers, wet streaks; the
       fern shelf a carpet of fronds; the two island leaves one great leaf each (midrib, veins, a pool of rain in the middle); the Heart
       Orchid's bed blush petal; the trunk and the spiral vine bark running down them; the branches that open at 200 twined living
       wood with paired flowers.
   The models are GLM meshes (materials LS-LOVE-SCENE-MAT 1880..1899, 20k5uz) rendered once a zoom into pictures; without WebGL, on a
   software rasteriser (unless window.__R13_GL = 1, tests), with __R13_GL = 0 or after three failures, each is a plain 2D painting
   instead (the orchid and the drop too; makeLove's own flat pictures only while neither picture exists yet). lowFx: fewer lagoon layers, coarser meshes; lowFx or
   reduced motion: nothing sways or drifts. window.__R13_SCENE = 0: the stage exactly as before (its flat lagoon, its plain painters).
   Pictures and meshes are let go when the dungeon closes. API (global R13_LOVE_SCENE): attach(X, o) -> the stage's painter
   { drawGround(c), drawOrchid(c, t, open), drawAmber(c, t) }, preload(P), release(), stats. */
var R13_LOVE_SCENE = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, HAS_W = typeof window !== 'undefined';
  const win = k => { try { return HAS_W ? window[k] : undefined; } catch (e) { return undefined; } };
  const off = () => win('__R13_SCENE') === 0;
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const calm = () => lowFx() || (typeof reduceMotion !== 'undefined' && !!reduceMotion);
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u, ease = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); };
  const hx = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgba = (h, a) => { const q = hx(h); return `rgba(${q[0]},${q[1]},${q[2]},${cl(a, 0, 1).toFixed(3)})`; };
  const mix = (h1, h2, u) => { const a = hx(h1), b = hx(h2); return `rgb(${Math.round(lerp(a[0], b[0], u))},${Math.round(lerp(a[1], b[1], u))},${Math.round(lerp(a[2], b[2], u))})`; };
  const hash = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const rnd = s => { let q = (s * 9301 + 49297) % 233280 || 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const kOf = c => { const m = c && c.getTransform ? c.getTransform() : null; return (m ? cl(Math.hypot(m.a, m.b), 0.5, 4) : 1) * DRAWK.world /* v680 */; };
  const ellP = (g, x, y, rx, ry, a) => { g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), a || 0, 0, TAU); };
  const STATS = { pics: 0, gl: 0, flat: 0, bakeMs: 0, sky: 0, skyMs: 0, strips: 0, frames: 0, leaves: 0, ferns: 0, vines: 0, lanterns: 0, fungi: 0, brom: 0, sprays: 0, flies: 0, drawn: 0, released: 0, orchid: '', amber: '' };
  const C = { JADE: '#3E8F5A', JADE_HI: '#7FD08A', EMER: '#1E5A3A', MOSS: '#6FA84E', BARK: '#6E5C46', BARK_HI: '#9C8A6C', BARK_D: '#2E2418', LAGOON: '#2BC4C0', HONEY: '#FFB84A', HONEY_HI: '#FFE2A0',
    BLUSH: '#FFB8D2', FUCHSIA: '#FF4FA8', WHITE: '#FFF6F0', PETAL: '#FFD6E6', MINT: '#8AFFD8', POLLEN: '#FFE9A8', SKY: '#BFFFF4', MORPHO: '#3FA8FF' };
  let GS = null;   // (a glow sprite: light laid with 'lighter')
  function glowS(col) { GS = GS || {}; if (GS[col]) return GS[col]; const s = mkc(64, 64), g = s.getContext('2d'), q = hx(col), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32), cs = `${q[0]},${q[1]},${q[2]}`;
    gr.addColorStop(0, `rgba(${cs},1)`); gr.addColorStop(0.25, `rgba(${cs},.55)`); gr.addColorStop(0.6, `rgba(${cs},.14)`); gr.addColorStop(1, `rgba(${cs},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (GS[col] = s); }
  const glow = (c, x, y, r, col, a) => { if (!(a > 0.01) || !(r > 0.5)) return; c.globalAlpha = Math.min(1, a); c.drawImage(glowS(col), x - r, y - r, r * 2, r * 2); };

  /* ======================= the GPU: GLM meshes rendered once into pictures ======================= */
  const GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195];
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vlen = a => Math.sqrt(vdot(a, a)), vnrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const M3 = (x, y, z) => ({ x, y, z }), mv = (M, v) => [M.x[0] * v[0] + M.y[0] * v[1] + M.z[0] * v[2], M.x[1] * v[0] + M.y[1] * v[1] + M.z[1] * v[2], M.x[2] * v[0] + M.y[2] * v[1] + M.z[2] * v[2]];
  const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, s, 0], [-s, c, 0], [0, 0, 1]); };
  /* the light (world: x east, y south toward the viewer, z up): the rainforest's honey sun from the upper left, the lagoon's turquoise
     bounce and rim (as the brood's, 20zzm6) */
  const LT = { lk: vnrm([-0.55, 0.36, 0.78]), ls: vnrm([0.25, 0.3, 0.92]), lr: vnrm([0.6, -0.72, 0.2]), key: [1.72, 1.52, 1.18], rim: [0.42, 1.12, 1.06] };
  const OUTC = [0.03, 0.09, 0.07], UPW = [0, 0, 1], GLCAP = 1600;
  let FAILS = 0, FAILT = 0, NOGL = false;
  function failed() { const t = nowMs(); if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  function glBase() { if (NOGL || win('__R13_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && win('__R13_GL') !== 1) return false; } catch (e) { return false; } return true; }
  // (LS-LOVE-SCENE-MAT: 1880 wood, 1881 foliage, 1882 petals, 1883 amber, 1884 light, 1885 creatures, 1886 fungi, 1887 water)
  const BARK = 1880, VINE = 1880.1, STEM = 1880.2, LEAF = 1881, FROND = 1881.1, MOSS = 1881.2, BROM = 1881.3, PAD = 1881.4,
    BLUSH = 1882, WHITE = 1882.1, LIP = 1882.2, CALLUS = 1882.3, BRACT = 1882.4, SHELL = 1883, SAP = 1883.1, BEAD = 1883.2,
    LAMP = 1884, FUNGLOW = 1884.1, POLLEN = 1884.2, SKIN = 1885, WING = 1885.1, BIRD = 1885.2, DARK = 1885.3, HAIR = 1885.4, CAP = 1886, FSTEM = 1886.1, WATER = 1887;
  const upLathe = (B, prof, m, o) => { B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]); B.lathe(prof, m, o); B.pop(); return B; };
  const N = (q, n, lo) => Math.max(lo || 3, Math.round(n * q));
  /* a thin sheet (a petal, a leaf, a frond, a wing): from p0, its length along the direction ang (in the ground plane) tilted up by
     tilt, rolled by roll round that length; u 0..1 along, s -1..1 across (half width w * hw(u)), lifted by zf(u, s, h); it carries
     |s| (its across) as the edge value and u (its along) as the third, for the shader's veins */
  function sheet(B, p0, ang, tilt, len, w, hw, zf, m, nu, nv, roll) { const ca = Math.cos(ang), sa = Math.sin(ang), ct = Math.cos(tilt), stt = Math.sin(tilt);
    let ux = [ca * ct, sa * ct, stt], uy = [-sa, ca, 0], uz = vcross(ux, uy); if (roll) { const cr = Math.cos(roll), sr = Math.sin(roll), y2 = vadd(vmul(uy, cr), vmul(uz, sr)), z2 = vsub(vmul(uz, cr), vmul(uy, sr)); uy = y2; uz = z2; }
    B.push(ux, uy, uz, p0); B.surf((u, v) => { const s = v * 2 - 1, h = w * hw(u); return [len * u, s * h, zf(u, s, h)]; }, nu, nv, typeof m === 'function' ? m : () => m, { e: (u, v) => Math.abs(v * 2 - 1), a: u => u }); B.pop(); return B; }
  const roundHW = k => u => Math.pow(Math.max(0, Math.sin(PI * (0.04 + 0.92 * u))), k);
  const leafHW = u => Math.pow(Math.max(0, Math.sin(PI * Math.pow(cl(u, 0, 1), 0.82))), 0.78);
  /* a tube along a polyline (a stem, a vine): radii r0 .. r1 */
  function stem(B, pts, r0, r1, m, seg) { const n = pts.length - 1; for (let i = 0; i < n; i++) B.tube(pts[i], pts[i + 1], lerp(r0, r1, i / n), lerp(r0, r1, (i + 1) / n), m, { seg: seg || 6, cap0: i ? false : 'round', cap1: 'round' }); return B; }
  const bez = (a, b, c2, d, n) => { const P = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; P.push([0, 1, 2].map(k => v * v * v * a[k] + 3 * v * v * u * b[k] + 3 * v * u * u * c2[k] + u * u * u * d[k])); } return P; };
  /* a small five-petalled blossom facing up at p (radius r) */
  function blossom(B, p, r, m, ctr, q, a0) { for (let i = 0; i < 5; i++) sheet(B, p, (a0 || 0) + i * TAU / 5, 0.35, r, r * 0.42, roundHW(0.6), (u, s, h) => 0.04 * s * s * r, m, N(q, 5), N(q, 3, 2)); B.sph(vadd(p, [0, 0, r * 0.12]), r * 0.2, ctr || CALLUS, N(q, 6, 4)); return B; }
  /* a tiny fairy (petal skirt, leaf hair, insect wings) at p facing ang; wings into W (a second builder: translucent) */
  function fairy(B, W, p, ang, s, q, curl) { const ca = Math.cos(ang), sa = Math.sin(ang), at = v => vadd(p, [v[0] * ca - v[1] * sa, v[0] * sa + v[1] * ca, v[2]].map(k => k * s));
    B.ell(at([0, 0, 0.55]), [0.13 * s, 0.11 * s, 0.2 * s], SKIN, { seg: N(q, 10), rings: N(q, 6) }); B.sph(at([0.02, 0, 0.86 - curl * 0.12]), 0.12 * s, SKIN, N(q, 10));
    B.ell(at([-0.03, 0, 0.92 - curl * 0.12]), [0.14 * s, 0.13 * s, 0.1 * s], HAIR, { seg: N(q, 10), rings: N(q, 5), th1: PI * 0.62 });
    B.push([s, 0, 0], [0, s, 0], [0, 0, s], at([0, 0, 0])); upLathe(B, [[0.55, 0.09], [0.45, 0.17], [0.32, 0.26], [0.26, 0.28]], BLUSH, { seg: N(q, 12) }); B.pop();
    for (const sd of [-1, 1]) { B.tube(at([0, sd * 0.1, 0.62]), at([0.12, sd * 0.06, 0.5 - curl * 0.1]), 0.03 * s, 0.025 * s, SKIN, { seg: 5 }); B.tube(at([0, sd * 0.05, 0.36]), at([0.05 + curl * 0.15, sd * 0.06, 0.05 + curl * 0.2]), 0.035 * s, 0.03 * s, SKIN, { seg: 5 }); }
    for (const sd of [-1, 1]) for (const up of [0, 1]) sheet(W, at([-0.08, sd * 0.06, 0.66]), ang + PI + sd * (up ? 0.55 : 1.15), up ? 0.55 - curl * 0.3 : 0.1, (up ? 0.42 : 0.32) * s, (up ? 0.16 : 0.12) * s, roundHW(0.7), () => 0, WING, N(q, 6), 2); }

  /* ---- the Heart Orchid (its heart at the origin, lying open on the lagoon): a back whorl of white petals in layers, two broad blush
     petals, three sepals, the fuchsia lip with its callus and the white column; its leaves and two lily pads on the water ---- */
  const OR_R = ((typeof R13_LOVE !== 'undefined' && R13_LOVE && R13_LOVE.LOVE && R13_LOVE.LOVE.orchidR) || 5.6) + 0.5, OR_K = OR_R / 6.1;   // (v579) sized from the walkable disc (7.5 since Xoth)
  function orchidMesh(q) { const B = GLM.builder(q), R = OR_R, nu = N(q, 24, 8), nv = N(q, 11, 5);
    const petalZ = (lift, cup, ruf) => (u, s, h) => lift * u * u + cup * s * s * h * (0.3 + 0.7 * u) + ruf * Math.sin(s * 6.5 + u * 9) * u * u * Math.abs(s * s * s) - 0.12 * (1 - Math.abs(s)) * h * u;
    // the lily pads and the orchid's own leaves on the water (under it all)
    for (const [a, l] of [[PI / 2 + 0.62, 1.38], [PI / 2 - 0.5, 1.28]]) sheet(B, [Math.cos(a) * R * 0.35, Math.sin(a) * R * 0.35, -0.55], a, 0.02, R * l * 0.8, R * 0.2, leafHW, (u, s, h) => 0.15 * s * s * h - 0.1 * u, LEAF, N(q, 14, 6), N(q, 6, 3));
    for (const [x, y, r] of [[-R * 1.02, R * 0.38, 0.9], [R * 0.98, -R * 0.42, 0.75], [R * 0.35, R * 0.95, 0.6]]) { B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [x, y, -0.58]); B.ell([0, 0, 0], [r, r, 0.05], PAD, { seg: N(q, 18), rings: N(q, 4, 2), ph0: 0.35, ph1: TAU - 0.05, cap: false }); B.pop(); }
    // the back whorls: eight broad white petals, then five blush ones between the front ones (the layers the light shines through)
    for (let i = 0; i < 12; i++) { const a = -PI / 2 + i * TAU / 12; sheet(B, [0, 0, -0.42 - (i % 2) * 0.06], a, 0.02, R * (i % 2 ? 1.08 : 1.04), R * 0.34, roundHW(0.5), petalZ(0.4, 0.2, 0.22), WHITE, N(q, 26, 8), N(q, 11, 5)); }
    // the three sepals (the dorsal one up the view, the two laterals down it) and the two broad petals
    sheet(B, [0, 0, -0.16], -PI / 2, 0.04, R * 0.92, R * 0.24, roundHW(0.75), petalZ(0.6, 0.25, 0.08), BLUSH, nu, nv);
    for (const sd of [-1, 1]) sheet(B, [0, 0, -0.18], PI / 2 + sd * 0.62, 0.03, R * 0.9, R * 0.23, roundHW(0.8), petalZ(0.55, 0.25, 0.08), BLUSH, nu, nv);
    for (const sd of [-1, 1]) sheet(B, [0, -R * 0.03, -0.04], sd < 0 ? PI + 0.22 : -0.22, 0.05, R * 1.02, R * 0.46, roundHW(0.42), petalZ(0.6, 0.18, 0.22), BLUSH, nu, N(q, 12, 5));
    // the lip (small and bright, as a moth orchid's): two raised golden side lobes striped red, a broad fuchsia middle lobe with a notched
    // tip and two curled tendrils, the golden callus; the short white column over it, its anther cap
    for (const sd of [-1, 1]) sheet(B, [sd * R * 0.03, R * 0.06, 0.08], PI / 2 + sd * 1.05, 0.22, R * 0.2, R * 0.11, roundHW(0.45), (u, s, h) => 0.22 * s * s * h, LIP, N(q, 7), N(q, 5));
    sheet(B, [0, R * 0.08, 0.1], PI / 2, 0.04, R * 0.15, R * 0.12, u => 0.45 + 0.55 * u, (u, s, h) => 0.14 * s * s * h, LIP, N(q, 6), N(q, 5));
    for (const sd of [-1, 1]) sheet(B, [sd * R * 0.035, R * 0.21, 0.11], PI / 2 + sd * 0.7, 0.02, R * 0.14, R * 0.09, roundHW(0.5), (u, s, h) => 0.12 * s * s * h - 0.03 * u, LIP, N(q, 6), N(q, 4));
    for (const sd of [-1, 1]) { const b = [sd * R * 0.07, R * 0.31, 0.12]; stem(B, bez(b, vadd(b, [sd * 0.2, 0.25, 0.03]), vadd(b, [sd * 0.45, 0.1, 0.06]), vadd(b, [sd * 0.3, -0.06, 0.1]), 6), 0.04, 0.012, LIP, 5); }
    B.ell([0, R * 0.09, 0.16], [0.16, 0.12, 0.05], CALLUS, { seg: N(q, 12), rings: N(q, 4) });
    B.ell([0, -R * 0.02, 0.14], [0.15, 0.3, 0.09], WHITE, { seg: N(q, 14), rings: N(q, 6) }); B.ell([0, R * 0.02, 0.19], [0.07, 0.07, 0.035], WHITE, { seg: N(q, 10), rings: N(q, 4) });
    return { body: B.done() }; }

  /* ---- the amber drop (its middle at the origin; the bough runs through it along x): big, the forked bough's; small, the start's ---- */
  const AM_R = 2.35, AS_R = 0.5;
  const dropProf = R => [[-1.0, 0.0], [-0.96, 0.3], [-0.84, 0.58], [-0.62, 0.82], [-0.32, 0.97], [0.0, 1.0], [0.32, 0.94], [0.62, 0.79], [0.92, 0.58], [1.2, 0.37], [1.45, 0.2], [1.62, 0.08], [1.72, 0.0]].map(([z, r]) => [z * R, r * R]);
  const dropR = (R, z) => { const P = dropProf(R); for (let i = 0; i < P.length - 1; i++) if (z >= P[i][0] && z <= P[i + 1][0]) return lerp(P[i][1], P[i + 1][1], (z - P[i][0]) / (P[i + 1][0] - P[i][0] || 1)); return 0; };
  function amberMesh(q) { const B = GLM.builder(q), W = GLM.builder(q), S = GLM.builder(q), R = AM_R;
    // the bough through it (its ends hidden in the shell's rim)
    B.tube([-R * 1.02, 0, -0.55], [R * 1.02, 0, -0.55], 0.48, 0.45, BARK, { seg: N(q, 14), cap0: false, cap1: false, rings: 4 });
    for (const x of [-0.8, 0.9]) B.ell([x, 0.2, -0.05], [0.4, 0.3, 0.16], MOSS, { seg: N(q, 10), rings: N(q, 4), th1: PI / 2 });
    // the shelves of sap winding round the magnified flower
    const SP = GLM.builder(q); SP.surf((u, v) => { const a = u * TAU * 1.3 + 0.9, z = lerp(-1.45, 1.75, u), rr = dropR(R, z) * 0.6 + (v - 0.5) * 0.36; return [Math.cos(a) * rr, Math.sin(a) * rr, z + (v - 0.5) * 0.1 + Math.sin(u * 40) * 0.02]; }, N(q, 48, 18), 3, () => SAP, { e: (u, v) => Math.abs(v * 2 - 1), a: u => u });
    { const f = [0.2, 0.3, 0.75]; for (let i = 0; i < 6; i++) sheet(B, f, i * TAU / 6 + 0.3, 0.5, 1.05, 0.46, roundHW(0.5), (u, s, h) => 0.08 * s * s, i % 2 ? WHITE : BLUSH, N(q, 8), N(q, 4)); B.ell(vadd(f, [0, 0.06, 0.12]), [0.16, 0.2, 0.12], LIP, { seg: N(q, 8), rings: 4 }); B.sph(vadd(f, [0, -0.08, 0.2]), 0.1, CALLUS, N(q, 8)); stem(B, [vadd(f, [0, 0, -0.1]), [0.4, 0.4, 0.0], [0.3, 0.2, -0.45]], 0.05, 0.05, STEM, 5); }
    // the hummingbird held still (a gleam of emerald, its wings up, its bill to the flower)
    { const h = [-1.0, 0.5, 1.25]; B.push([1.15, -0.4, -0.53], [0.4, 1.27, 0], [0.5, -0.19, 1.23], h); B.ell([0, 0, 0], [0.32, 0.13, 0.13], BIRD, { seg: N(q, 12), rings: N(q, 6) }); B.sph([0.3, 0, 0.06], 0.12, BIRD, N(q, 10)); B.tube([0.4, 0, 0.06], [0.85, 0, -0.02], 0.025, 0.008, DARK, { seg: 5 }); B.sph([0.36, 0.08, 0.1], 0.025, DARK, 5); B.sph([0.36, -0.08, 0.1], 0.025, DARK, 5); B.ell([0.24, 0, -0.04], [0.09, 0.08, 0.07], BRACT, { seg: 8, rings: 4 });
      sheet(B, [-0.28, 0, 0], PI, -0.1, 0.32, 0.1, roundHW(0.5), () => 0, BIRD, N(q, 5), 2); B.pop();
      for (const sd of [-1, 1]) sheet(W, vadd(h, [-0.05, sd * 0.1, 0.1]), PI / 2 * sd - 0.3, 1.05, 0.62, 0.15, roundHW(0.55), () => 0, WING, N(q, 7), 2); }
    // the two fairies from the entrance, still embracing
    fairy(B, W, [1.08, 0.45, -0.98], PI * 0.9, 0.82, q, 0.4); fairy(B, W, [0.78, 0.52, -0.98], -0.1, 0.8, q, 0.4);
    // droplets hovering
    for (let i = 0; i < 7; i++) { const a = i * 2.4, rr = 0.9 + (i % 3) * 0.35, z = -1.3 + i * 0.45; B.sph([Math.cos(a) * rr, Math.sin(a) * rr * 0.7, z], 0.06 + (i % 2) * 0.03, BEAD, N(q, 6)); }
    // the flowering vine wrapped round the outside, and the stem it hangs from
    { const P = []; for (let i = 0; i <= 40; i++) { const u = i / 40, z = lerp(-0.95 * R, 1.55 * R, u), a = u * TAU * 1.35 + 0.6, rr = dropR(R, z) + 0.07; P.push([Math.cos(a) * rr, Math.sin(a) * rr, z]); } stem(B, P, 0.08, 0.06, VINE, 6);
      for (let i = 3; i < 40; i += 4) { const p = P[i], a = Math.atan2(p[1], p[0]); sheet(B, p, a + (i % 8 ? 0.6 : -0.6), 0.2, 0.42, 0.16, leafHW, (u, s, h) => 0.04 * s * s - 0.06 * u * u, LEAF, N(q, 6), 2); if (i % 12 === 7) blossom(B, vadd(p, [Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.04]), 0.2, i % 24 === 7 ? BRACT : WHITE, CALLUS, q, a); }
      stem(B, [[0, 0, 1.7 * R], [0.12, 0.05, 1.7 * R + 0.7], [0.05, -0.05, 1.7 * R + 1.5]], 0.1, 0.09, VINE, 6); }
    // the shell (translucent honey; drawn last)
    upLathe(S, dropProf(R), SHELL, { seg: N(q, 36) });
    return { body: B.done(), sap: SP.done(), wings: W.done(), shell: S.done() }; }
  /* the small drop by the start: two fairies curled inside it, hung from a flowering vine that arches up out of the root */
  function amberSMesh(q) { const B = GLM.builder(q), W = GLM.builder(q), S = GLM.builder(q), R = AS_R, top = [0.95, 0, 2.15];
    const P = bez([0, 0, 0], [-0.1, 0, 1.4], [0.35, 0.05, 2.6], [top[0], 0, top[2] + 0.42], 10); stem(B, P, 0.07, 0.045, VINE, 6);
    for (let i = 2; i < P.length - 1; i += 2) sheet(B, P[i], (i % 4 ? 0.3 : PI - 0.3), 0.25, 0.42, 0.17, leafHW, (u, s, h) => 0.04 * s * s - 0.08 * u * u, LEAF, N(q, 6), 2);
    blossom(B, vadd(P[7], [0.1, 0.12, 0.05]), 0.17, BLUSH, CALLUS, q, 0.4); blossom(B, vadd(P[9], [-0.1, -0.12, 0.02]), 0.14, WHITE, CALLUS, q, 1.1);
    B.tube(vadd(top, [0, 0, 0.42]), vadd(top, [0, 0, R * 1.5]), 0.03, 0.02, VINE, { seg: 5 });
    B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], top); W.push([1, 0, 0], [0, 1, 0], [0, 0, 1], top); fairy(B, W, [0.08, 0.02, -0.33], PI * 0.85, 0.34, q, 1); fairy(B, W, [-0.06, 0.04, -0.33], -0.25, 0.33, q, 1); B.pop(); W.pop();
    B.ell([0.05, 0.25, 0.04], [0.5, 0.4, 0.12], MOSS, { seg: N(q, 12), rings: N(q, 4), th1: PI / 2 });
    S.push([1, 0, 0], [0, 1, 0], [0, 0, 1], top); upLathe(S, dropProf(R), SHELL, { seg: N(q, 24) }); S.pop();
    return { body: B.done(), wings: W.done(), shell: S.done() }; }

  /* ---- a giant waxy leaf leaning out from the rim (its stalk's foot at the origin, the blade out along +y); variant 1 two leaves and a
     curled young one ---- */
  function leafMesh(q, v) { const B = GLM.builder(q), nu = N(q, 14, 6), nv = N(q, 8, 4);
    const blade = (p, a, tilt, L, w, droop) => { sheet(B, p, a, tilt, L, w, leafHW, (u, s, h) => droop * (0.35 * u - u * u * u) + 0.22 * s * s * h - 0.09 * (1 - Math.abs(s)) * h, LEAF, nu, nv);
      for (let i = 0; i < 4; i++) { const u = 0.25 + i * 0.15, s = (i % 2 ? 0.35 : -0.3), ca = Math.cos(a), sa = Math.sin(a), h = w * leafHW(u); B.sph(vadd(p, [ca * L * u - sa * s * h, sa * L * u + ca * s * h, droop * (0.35 * u - u * u * u) + 0.22 * s * s * h + Math.sin(tilt) * L * u + 0.03]), 0.045 + (i % 2) * 0.02, WATER, N(q, 6, 4)); } };
    stem(B, [[0, -0.15, -0.1], [0, 0.05, 0.12], [0, 0.25, 0.22]], 0.07, 0.05, STEM, 6);
    if (v === 0) blade([0, 0.25, 0.22], PI / 2, 0.08, 2.45, 0.78, 0.55);
    else { blade([0, 0.25, 0.22], PI / 2 + 0.42, 0.1, 2.0, 0.66, 0.5); stem(B, [[0, 0, 0], [0.2, 0.1, 0.25]], 0.05, 0.045, STEM, 5); blade([0.2, 0.1, 0.25], PI / 2 - 0.55, 0.12, 1.75, 0.58, 0.45);
      stem(B, bez([0, 0, 0], [0.05, 0.1, 0.5], [-0.1, 0.3, 0.75], [-0.05, 0.45, 0.62], 6), 0.06, 0.03, BROM, 5); }
    return { body: B.done() }; }
  /* ---- a fern: arching fronds round a knot, most of them out over the edge (+y), a fiddlehead ---- */
  function fernMesh(q, v) { const B = GLM.builder(q), n = v ? 7 : 9;
    B.ell([0, 0, 0.05], [0.22, 0.2, 0.14], BARK, { seg: N(q, 10), rings: N(q, 5) });
    for (let i = 0; i < n; i++) { const a = PI / 2 + (i / (n - 1) - 0.5) * (v ? 3.6 : 4.4), L = (1.35 + 0.45 * Math.sin(i * 2.1 + v)) * (Math.abs(Math.sin(a)) * 0.3 + 0.8), arch = 0.9 + 0.3 * (i % 2);
      sheet(B, [0, 0, 0.1], a, 0.55, L, 0.22, u => Math.pow(Math.max(0, Math.sin(PI * Math.min(1, 0.1 + u))), 0.8) * (1 - 0.6 * u), (u, s, h) => -arch * u * u * L * 0.75 - 0.08 * Math.abs(s) * h, FROND, N(q, 14, 6), N(q, 4, 2), (i % 2 ? 0.12 : -0.12)); }
    B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [0.12, 0.05, 0.42]); B.tor([0, 0, 0], 0.08, 0.025, FROND, { seg: N(q, 10), rseg: 4, ph0: 0, ph1: PI * 1.6 }); B.pop(); B.tube([0.12, 0.02, 0.1], [0.12, 0.05, 0.36], 0.025, 0.025, FROND, { seg: 5 });
    return { body: B.done() }; }
  /* ---- a bromeliad: a rosette of stiff striped leaves, rain in its cup, a fuchsia bract ---- */
  function bromMesh(q) { const B = GLM.builder(q);
    for (let i = 0; i < 11; i++) { const a = i * 2.4, L = 0.58 + (i % 3) * 0.1; sheet(B, [0, 0, 0.05], a, 0.75 - (i % 3) * 0.18, L, 0.1, u => 0.55 + 0.45 * Math.sin(PI * (0.3 + 0.7 * u)) * (1 - u * 0.6), (u, s, h) => -0.45 * u * u * L - 0.04 * Math.abs(s), BROM, N(q, 8), 2); }
    B.ell([0, 0, 0.22], [0.12, 0.12, 0.03], WATER, { seg: N(q, 10), rings: 2 });
    B.tube([0, 0, 0.15], [0.02, 0.0, 0.75], 0.07, 0.02, BRACT, { seg: N(q, 8), rings: 3 }); for (let i = 0; i < 6; i++) { const z = 0.28 + i * 0.075, a = i * 2.2; sheet(B, [0, 0, z], a, 0.5, 0.15, 0.06, roundHW(0.7), () => 0, BRACT, 4, 2); }
    return { body: B.done() }; }
  /* ---- a cluster of glowing fungi on a moss mound ---- */
  function fungiMesh(q) { const B = GLM.builder(q);
    B.ell([0, 0, 0], [0.5, 0.38, 0.12], MOSS, { seg: N(q, 14), rings: N(q, 4), th1: PI / 2 });
    for (const [x, y, h, r] of [[-0.15, 0.02, 0.38, 0.17], [0.12, -0.08, 0.26, 0.13], [0.26, 0.12, 0.17, 0.09], [-0.32, 0.18, 0.15, 0.08], [0.0, 0.2, 0.2, 0.1]]) { B.tube([x, y, 0.05], [x + 0.02, y, h], r * 0.28, r * 0.22, FSTEM, { seg: N(q, 6) }); B.ell([x + 0.02, y, h], [r, r, r * 0.55], CAP, { seg: N(q, 12), rings: N(q, 4), th1: PI * 0.55, cap: true, capM: FUNGLOW }); }
    return { body: B.done() }; }
  /* ---- a fairy lantern: a stalk rising from the root, arching over, a blush bell flower hanging from it, a pollen lamp inside ---- */
  const LAN = { top: [0.55, 0, 1.55], bell: [0.62, 0, 1.12] };
  function lanternMesh(q) { const B = GLM.builder(q), P = bez([0, 0, 0], [-0.05, 0, 0.9], [0.1, 0, 1.75], [0.55, 0, 1.62], 8);
    stem(B, P, 0.05, 0.035, VINE, 5); for (const i of [3, 5]) sheet(B, P[i], i === 3 ? PI * 0.85 : 0.2, 0.3, 0.38, 0.14, leafHW, (u, s, h) => -0.06 * u * u, LEAF, N(q, 6), 2);
    B.tube(P[8], vadd(LAN.bell, [0, 0, 0.28]), 0.025, 0.02, VINE, { seg: 4 });
    B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], LAN.bell); upLathe(B, [[0.3, 0.02], [0.24, 0.12], [0.1, 0.17], [-0.06, 0.2], [-0.16, 0.24], [-0.2, 0.27]], BLUSH, { seg: N(q, 14) });
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5; sheet(B, [Math.cos(a) * 0.24, Math.sin(a) * 0.24, -0.18], a, -0.7, 0.16, 0.08, roundHW(0.6), () => 0, BLUSH, 4, 2); }
    B.sph([0, 0, -0.06], 0.1, LAMP, N(q, 8)); B.tube([0, 0, -0.06], [0, 0, -0.3], 0.012, 0.012, POLLEN, { seg: 4 }); B.sph([0, 0, -0.32], 0.035, POLLEN, 6); B.pop();
    return { body: B.done() }; }
  /* ---- a hanging vine (its hook at the origin, hanging down -z): leaves, a blossom or two, aerial roots beside it ---- */
  function vineMesh(q, v) { const B = GLM.builder(q), L = v ? 2.1 : 2.8, n = 14, P = [];
    for (let i = 0; i <= n; i++) { const u = i / n; P.push([Math.sin(u * 5 + v) * 0.12 * u, Math.cos(u * 4 + v * 2) * 0.08 * u, -L * u]); }
    stem(B, P, 0.055, 0.03, VINE, 5);
    for (let i = 1; i < n; i++) { const a = (i % 2 ? 0 : PI) + Math.sin(i * 1.7) * 0.4; sheet(B, P[i], a, -0.55, 0.36 - i * 0.012, 0.15, u => Math.pow(Math.max(0, Math.sin(PI * Math.pow(u, 0.6))), 0.7), (u, s, h) => 0.04 * s * s, LEAF, N(q, 6), 2, 0.2); }
    blossom(B, vadd(P[Math.round(n * 0.45)], [0.16, 0.06, 0]), 0.16, v ? WHITE : BLUSH, CALLUS, q, 0.3); blossom(B, vadd(P[n], [0, 0, -0.05]), 0.14, v ? BRACT : WHITE, CALLUS, q, 1.2);
    for (let k = 0; k < 3; k++) { const x0 = 0.18 + k * 0.1, y0 = -0.08 + k * 0.06, LL = L * (0.5 + 0.18 * k); stem(B, [[x0, y0, 0], [x0 + 0.04, y0, -LL * 0.5], [x0 + 0.02 - k * 0.03, y0 + 0.02, -LL]], 0.025, 0.012, BARK, 4); }
    return { body: B.done() }; }
  /* ---- a spray of small moth orchids on an arching stem from two leaves at the foot ---- */
  function sprayMesh(q, v) { const B = GLM.builder(q), P = bez([0, 0, 0.05], [0.05, 0.1, 0.9], [0.4, 0.35, 1.25], [0.85, 0.6, 0.9], 8);
    for (const a of [PI / 2 + 0.7, PI / 2 - 0.8]) sheet(B, [0, 0, 0.02], a, 0.1, 0.62, 0.2, leafHW, (u, s, h) => 0.06 * s * s - 0.05 * u, LEAF, N(q, 8), 3);
    stem(B, P, 0.03, 0.02, STEM, 5);
    const col = v ? [WHITE, BLUSH, WHITE, BLUSH] : [BLUSH, BRACT, BLUSH, WHITE];
    for (let k = 0; k < 4; k++) { const p = P[4 + k], r = 0.17 - k * 0.015; for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * TAU / 5; sheet(B, p, a, 0.65, r * (i % 2 ? 1 : 0.85), r * (i % 2 ? 0.55 : 0.32), roundHW(0.6), () => 0, col[k], 5, 2); } B.ell(vadd(p, [0, 0.03, 0.03]), [0.04, 0.05, 0.035], LIP, { seg: 6, rings: 3 }); }
    return { body: B.done() }; }

  /* the models: their meshes made on first use; a pose is a list of parts with their light (glow) and an anchor table */
  const MODELS = {};
  function model(name, build) { const G = { name, MESH: null, meshMs: 0, on() { if (!glBase()) return false; if (!G.MESH) { try { const t0 = nowMs(); G.MESH = build(lowFx() ? 0.65 : 1); G.meshMs = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('R13_LOVE_SCENE ' + name + ': meshes', e); return false; } } return true; } }; MODELS[name] = G; return G; }
  const I3 = () => M3([1, 0, 0], [0, 1, 0], [0, 0, 1]);
  /* a model lying on the ground the way the floor is drawn (seen face-on, as the map is): its z turned to the eye (CW), its y down the screen */
  const FACE = M3([1, 0, 0], [0, CW[2], -CW[1]], [0, CW[1], CW[2]]);
  const DEF = {
    orchid: { G: model('orchid', orchidMesh), parts: () => [{ part: 'body', o: [0, 0, 0], R: FACE, glow: 0.4 }], an: { heart: [0, 0, 0] }, halo: () => [[[0, 0.5, 0.2], 2.6, C.FUCHSIA, 0.14], [[0, 0.4, 0.2], 0.9, C.HONEY_HI, 0.22]], ink: 0 },
    amber: { G: model('amber', amberMesh), parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(0.12) }, { part: 'sap', o: [0, 0, 0], R: rotZ(0.12), alpha: 0.55, outline: false }, { part: 'wings', o: [0, 0, 0], R: rotZ(0.12), alpha: 0.7, outline: false }, { part: 'shell', o: [0, 0, 0], R: rotZ(0.12), alpha: 0.62, outline: false, glow: 0.5 }],
      an: { mid: [0, 0, -0.55] }, halo: () => [[[0.2, 0.3, 0.2], 1.6, C.HONEY, 0.22], [[0.8, 0.4, -0.7], 0.5, C.POLLEN, 0.35]] },
    amberS: { G: model('amberS', amberSMesh), parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(0.2) }, { part: 'wings', o: [0, 0, 0], R: rotZ(0.2), alpha: 0.7, outline: false }, { part: 'shell', o: [0, 0, 0], R: rotZ(0.2), alpha: 0.62, outline: false, glow: 0.5 }],
      an: { foot: [0, 0, 0], drop: () => mv(rotZ(0.2), [0.95, 0, 2.15]) }, halo: () => [[[0.95, 0, 2.15], 0.45, C.HONEY, 0.3]] },
    leaf0: { G: model('leaf0', q => leafMesh(q, 0)), parts: () => [{ part: 'body', o: [0, 0, 0], R: I3() }], an: { foot: [0, 0, 0] } },
    leaf1: { G: model('leaf1', q => leafMesh(q, 1)), parts: () => [{ part: 'body', o: [0, 0, 0], R: I3() }], an: { foot: [0, 0, 0] } },
    fern0: { G: model('fern0', q => fernMesh(q, 0)), parts: () => [{ part: 'body', o: [0, 0, 0], R: I3() }], an: { foot: [0, 0, 0] } },
    fern1: { G: model('fern1', q => fernMesh(q, 1)), parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(0.3) }], an: { foot: [0, 0, 0] } },
    brom: { G: model('brom', bromMesh), parts: () => [{ part: 'body', o: [0, 0, 0], R: I3() }], an: { foot: [0, 0, 0] } },
    fungi: { G: model('fungi', fungiMesh), parts: () => [{ part: 'body', o: [0, 0, 0], R: I3(), glow: 1 }], an: { foot: [0, 0, 0] }, halo: () => [[[-0.1, 0.05, 0.3], 0.55, C.MINT, 0.35]] },
    lantern: { G: model('lantern', lanternMesh), parts: () => [{ part: 'body', o: [0, 0, 0], R: I3(), glow: 1 }], an: { foot: [0, 0, 0], light: LAN.bell }, halo: () => [[LAN.bell, 0.35, C.POLLEN, 0.45]] },
    vine0: { G: model('vine0', q => vineMesh(q, 0)), parts: () => [{ part: 'body', o: [0, 0, 0], R: I3() }], an: { hook: [0, 0, 0] } },
    vine1: { G: model('vine1', q => vineMesh(q, 1)), parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(0.4) }], an: { hook: [0, 0, 0] } },
    spray0: { G: model('spray0', q => sprayMesh(q, 0)), parts: () => [{ part: 'body', o: [0, 0, 0], R: I3() }], an: { foot: [0, 0, 0] } },
    spray1: { G: model('spray1', q => sprayMesh(q, 1)), parts: () => [{ part: 'body', o: [0, 0, 0], R: rotZ(-0.5) }], an: { foot: [0, 0, 0] } },
  };
  /* render a model's pose once into a picture: px per model unit s; returns { cv, s, an: { name: [x, y] px } } */
  function glPic(name, s) { const D = typeof name === 'object' ? name : DEF[name], G = D.G; if (!G.on()) return null;   // (a name, or a pose object of the same shape: R13_LOVE_CITY's)
    const list = D.parts(); let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; const P2 = p => [p[0] * s, (p[1] * GY - p[2] * ZK) * s];
    const bnd = {}; for (const it of list) { const M = G.MESH[it.part]; if (!M || !M.nv) continue; let b = bnd[it.part]; if (!b) { let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const p = M.pos; for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); } b = bnd[it.part] = [[x0, y0, z0], [x1, y1, z1]]; }
      for (let q = 0; q < 8; q++) { const lc = [q & 1 ? b[1][0] : b[0][0], q & 2 ? b[1][1] : b[0][1], q & 4 ? b[1][2] : b[0][2]], w = vadd(it.o, mv(it.R, lc)), [x, y] = P2(w); bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); } }
    const pad = 4 + s * 0.05; bx0 = Math.floor(bx0 - pad); by0 = Math.floor(by0 - pad); bx1 = Math.ceil(bx1 + pad); by1 = Math.ceil(by1 + pad);
    let W = bx1 - bx0, H = by1 - by0; if (!(W > 2 && H > 2)) return null;
    if (Math.max(W, H) > GLCAP) return glPic(name, s * GLCAP / Math.max(W, H) * 0.98);
    const S = { px: [1, 0, 0], py: [0, GY, -ZK], pd: CW, cl: [2 * s / W, -2 * bx0 / W - 1, -2 * s / H, 1 + 2 * by0 / H], v: CW, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: UPW, low: lowFx(), rim: LT.rim, amb: LT.key, t: 2.3,
      outline: D.ink === 0 ? 0 : cl(s * 0.014, 1, 3), outlineCol: OUTC, keep: 2 };
    if (D.S) Object.assign(S, D.S);   // (a pose's own light)
    const items = []; for (const it of list) { const mesh = G.MESH[it.part]; if (!mesh || !mesh.nv) continue; const R = it.R;
      items.push({ mesh, R0: new Float32Array(R.x), R1: new Float32Array(R.y), R2: new Float32Array(R.z), T: new Float32Array(it.o), alpha: it.alpha == null ? 1 : it.alpha, glow: it.glow || 0, glow2: 0, spill: 0, kind: 0, wear: it.wear == null ? 0.37 : it.wear, fx: 0, outline: it.outline }); }
    const cvs = GLM.render(W, H, S, items); if (!cvs) return null;
    const cv = mkc(W, H), g = cv.getContext('2d'); g.drawImage(cvs, 0, 0, W, H, 0, 0, W, H);
    const an = {}; for (const k in D.an) { const p = typeof D.an[k] === 'function' ? D.an[k]() : D.an[k], [x, y] = P2(p); an[k] = [x - bx0, y - by0]; }
    if (D.halo) { g.save(); g.globalCompositeOperation = 'lighter'; for (const [p, r, col, a] of D.halo()) { const R0 = list[0].R, w = mv(R0, p), [x, y] = P2(w); glow(g, x - bx0, y - by0, r * s, col, a); } g.restore(); }
    return { cv, s, an, gl: true }; }

  /* ======================= the plain 2D pictures (no WebGL): the same names, units and anchors ======================= */
  function flatPic(w, h, ox, oy, s, fn, an) { const cv = mkc(w * s, h * s), g = cv.getContext('2d'); g.translate(ox * s, oy * s); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round'; try { fn(g); } catch (e) { if (typeof console !== 'undefined') console.warn('R13_LOVE_SCENE flat', e); }
    const A = {}; for (const k in an) A[k] = [(ox + an[k][0]) * s, (oy + an[k][1]) * s]; return { cv, s, an: A, gl: false }; }
  const ink = (g, w) => { g.strokeStyle = 'rgba(10,36,26,.8)'; g.lineWidth = w || 0.03; g.stroke(); };
  const vg = (g, x0, y0, x1, y1, a, b) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
  const flatLeaf2 = (g, x, y, a, L, w, col) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, L * 0.2, w * 1.1, L * 0.7, 0, L); g.bezierCurveTo(-w * 1.1, L * 0.7, -w, L * 0.2, 0, 0); g.fillStyle = vg(g, -w, 0, w, 0, col, mix(col, '#0E3A22', 0.45)); g.fill(); ink(g, 0.025);
    g.strokeStyle = 'rgba(230,255,200,.45)'; g.lineWidth = 0.02; g.beginPath(); g.moveTo(0, 0.05); g.lineTo(0, L * 0.92); for (let i = 1; i < 6; i++) { const yy = L * i / 7; g.moveTo(0, yy); g.lineTo(w * 0.8, yy + L * 0.08); g.moveTo(0, yy); g.lineTo(-w * 0.8, yy + L * 0.08); } g.stroke(); g.restore(); };
  const flatBloom = (g, x, y, r, col) => { g.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i * TAU / 5; ellP(g, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5 * GY, r * 0.5, r * 0.32, a); g.fill(); } g.fillStyle = C.HONEY; ellP(g, x, y, r * 0.18, r * 0.15); g.fill(); };
  const FLAT = {
    leaf0: s => flatPic(2.2, 2.4, 1.1, 0.3, s, g => flatLeaf2(g, 0, 0, 0, 2.0, 0.6, '#4FAE62'), { foot: [0, 0] }),
    leaf1: s => flatPic(3.0, 2.2, 1.5, 0.3, s, g => { flatLeaf2(g, 0, 0, -0.42, 1.65, 0.5, '#4FAE62'); flatLeaf2(g, 0.15, 0.05, 0.5, 1.45, 0.45, '#5EBE6A'); }, { foot: [0, 0] }),
    fern0: s => flatPic(3.2, 2.2, 1.6, 0.6, s, g => { for (let i = 0; i < 9; i++) { const a = PI / 2 + (i / 8 - 0.5) * 3.8; g.save(); g.rotate(a - PI / 2); g.strokeStyle = '#3E8F4A'; g.lineWidth = 0.04; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.2, 0.7, 0, 1.3); g.stroke(); g.strokeStyle = '#6FC870'; g.lineWidth = 0.025; for (let k = 1; k < 9; k++) { const yy = k * 0.14; g.beginPath(); g.moveTo(0, yy); g.lineTo(0.14 * (1 - k / 10), yy + 0.06); g.moveTo(0, yy); g.lineTo(-0.14 * (1 - k / 10), yy + 0.06); g.stroke(); } g.restore(); } }, { foot: [0, 0] }),
    brom: s => flatPic(1.4, 1.4, 0.7, 0.9, s, g => { for (let i = 0; i < 9; i++) { const a = i * TAU / 9; g.save(); g.rotate(a); g.fillStyle = i % 2 ? '#3E8F5A' : '#5EAE6A'; ellP(g, 0.28, 0, 0.3, 0.07); g.fill(); g.restore(); } g.fillStyle = C.FUCHSIA; ellP(g, 0, -0.2, 0.06, 0.24); g.fill(); }, { foot: [0, 0] }),
    fungi: s => flatPic(1.4, 1.0, 0.7, 0.7, s, g => { g.fillStyle = '#4E8A42'; ellP(g, 0, 0, 0.5, 0.18); g.fill(); for (const [x, h, r] of [[-0.15, 0.32, 0.16], [0.12, 0.22, 0.12], [0.28, 0.14, 0.09]]) { g.fillStyle = '#E8F0E0'; g.fillRect(x - r * 0.2, -h, r * 0.4, h); g.fillStyle = '#9AF0D8'; ellP(g, x, -h, r, r * 0.55); g.fill(); g.globalCompositeOperation = 'lighter'; glow(g, x, -h, r * 2.5, C.MINT, 0.5); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }, { foot: [0, 0] }),
    lantern: s => flatPic(1.4, 1.8, 0.4, 1.5, s, g => { g.strokeStyle = '#4A6A30'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-0.05, -0.7, 0.1, -1.3, 0.55, -1.15); g.lineTo(0.62, -0.95); g.stroke(); g.fillStyle = C.BLUSH; g.beginPath(); g.moveTo(0.48, -0.95); g.quadraticCurveTo(0.62, -1.08, 0.76, -0.95); g.lineTo(0.8, -0.72); g.lineTo(0.44, -0.72); g.closePath(); g.fill(); ink(g, 0.02); g.globalCompositeOperation = 'lighter'; glow(g, 0.62, -0.74, 0.3, C.POLLEN, 0.7); }, { foot: [0, 0], light: [0.62, -0.74] }),
    vine0: s => flatPic(1.2, 3.2, 0.6, 0.1, s, g => { g.strokeStyle = '#3E6A2A'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(0.15, 0.8, -0.12, 1.6, 0.05, 2.6); g.stroke(); for (let i = 1; i < 10; i++) flatLeaf2(g, Math.sin(i) * 0.06, i * 0.27, i % 2 ? -1.1 : 1.1, 0.3, 0.12, '#4FAE62'); flatBloom(g, 0.05, 2.62, 0.16, C.WHITE); }, { hook: [0, 0] }),
    spray0: s => flatPic(1.6, 1.4, 0.4, 1.1, s, g => { g.strokeStyle = '#3E7A3A'; g.lineWidth = 0.03; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(0.05, -0.6, 0.4, -0.9, 0.85, -0.6); g.stroke(); for (let k = 0; k < 4; k++) flatBloom(g, 0.2 + k * 0.2, -0.65 - Math.sin(k) * 0.15, 0.17, k % 2 ? C.WHITE : C.BLUSH); }, { foot: [0, 0] }),
    amberS: s => flatPic(1.8, 2.6, 0.5, 2.3, s, g => { g.strokeStyle = '#3E6A2A'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-0.1, -1.0, 0.35, -1.9, 0.95, -1.75); g.stroke(); const y = -2.15 * ZK + 0.1; g.fillStyle = 'rgba(255,184,74,.6)'; ellP(g, 0.95, y, 0.36, 0.42); g.fill(); g.strokeStyle = C.HONEY_HI; g.lineWidth = 0.03; g.stroke(); g.fillStyle = 'rgba(255,240,200,.8)'; ellP(g, 0.85, y - 0.15, 0.08, 0.05, -0.5); g.fill(); g.globalCompositeOperation = 'lighter'; glow(g, 0.95, y, 0.6, C.HONEY, 0.4); }, { foot: [0, 0], drop: [0.95, -2.15 * ZK + 0.1] }),
  };
  /* the Heart Orchid painted (face-on, as the GPU one): twelve white back petals, three blush sepals, two broad blush petals, the heart lip */
  const flatPetal = (g, a, L, w, c0, c1, vein) => { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.25, -w, L * 0.95, -w * 0.95, L, 0); g.bezierCurveTo(L * 0.95, w * 0.95, L * 0.25, w, 0, 0);
    const gr = g.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(190,80,130,.35)'; g.lineWidth = 0.04; g.stroke();
    g.strokeStyle = vein; g.lineWidth = 0.025; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(L * 0.08, 0); g.quadraticCurveTo(L * 0.5, i * w * 0.24, L * 0.9, i * w * 0.16); g.stroke(); } g.restore(); };
  FLAT.orchid = s => flatPic(14.6 * OR_K, 15.6 * OR_K, 7.3 * OR_K, 7.3 * OR_K, Math.min(s, 100), g => { const R = OR_R;
    for (let i = 0; i < 12; i++) flatPetal(g, -PI / 2 + i * TAU / 12, R * (i % 2 ? 1.08 : 1.04), R * 0.33, '#FFE8F0', '#FFF8F4', 'rgba(240,160,190,.25)');
    flatPetal(g, -PI / 2, R * 0.92, R * 0.24, '#F07AAE', '#FFC8DE', 'rgba(220,70,140,.35)'); for (const sd of [-1, 1]) flatPetal(g, PI / 2 + sd * 0.62, R * 0.9, R * 0.23, '#F07AAE', '#FFC8DE', 'rgba(220,70,140,.35)');
    for (const sd of [-1, 1]) flatPetal(g, sd < 0 ? PI + 0.22 : -0.22, R * 1.02, R * 0.46, '#F07AAE', '#FFD0E2', 'rgba(220,70,140,.35)');
    g.fillStyle = '#E8207A'; g.beginPath(); g.moveTo(0, R * 0.36); g.bezierCurveTo(-R * 0.34, R * 0.2, -R * 0.2, -R * 0.06, 0, R * 0.06); g.bezierCurveTo(R * 0.2, -R * 0.06, R * 0.34, R * 0.2, 0, R * 0.36); g.fill(); g.strokeStyle = 'rgba(120,0,50,.5)'; g.lineWidth = 0.05; g.stroke();
    g.fillStyle = '#FFD45A'; ellP(g, 0, R * 0.1, 0.18, 0.12); g.fill(); g.fillStyle = '#FFFFFF'; ellP(g, 0, -R * 0.03, 0.16, 0.3); g.fill();
    g.globalCompositeOperation = 'lighter'; glow(g, 0, 0.4, 2.4, C.FUCHSIA, 0.14); }, { heart: [0, 0] });
  /* the amber drop painted (the bough's stretch through it laid by the floor): a honey teardrop, its rim, a glint, the vine round it */
  FLAT.amber = s => flatPic(6.4, 7.6, 3.2, 4.6, Math.min(s, 120), g => { const R = AM_R, cy = -0.4;
    const top = cy - R * 1.72 * ZK - 0.5; g.beginPath(); g.moveTo(0, top); g.bezierCurveTo(R * 0.3, top + 0.7, R, cy - R * 0.75, R, cy); g.ellipse(0, cy, R, R * 0.9, 0, 0, PI); g.bezierCurveTo(-R, cy - R * 0.75, -R * 0.3, top + 0.7, 0, top); g.closePath();
    const gr = g.createRadialGradient(-R * 0.3, cy - R * 0.3, R * 0.1, 0, cy, R * 1.1); gr.addColorStop(0, 'rgba(255,226,150,.35)'); gr.addColorStop(0.7, 'rgba(255,170,50,.42)'); gr.addColorStop(1, 'rgba(200,100,10,.75)'); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(255,200,90,.9)'; g.lineWidth = 0.07; g.stroke();
    g.fillStyle = 'rgba(255,250,230,.75)'; ellP(g, -R * 0.42, cy - R * 0.45, R * 0.18, R * 0.08, -0.6); g.fill();
    g.strokeStyle = '#4E6A2A'; g.lineWidth = 0.1; g.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30, a = u * TAU * 1.35 + 0.6, x = Math.cos(a) * R * (0.95 - u * 0.4), y = cy + R * 0.7 - u * R * 1.9 + Math.sin(a) * 0.25; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    g.globalCompositeOperation = 'lighter'; glow(g, 0, cy, R * 1.2, C.HONEY, 0.25); }, { mid: [0, 0] });
  FLAT.fern1 = FLAT.fern0; FLAT.vine1 = FLAT.vine0; FLAT.spray1 = FLAT.spray0;

  /* ======================= the picture cache: one per model and zoom (px per tile in 4 px steps) ======================= */
  const PIC = new Map(); const BW = { t: -1e9, n: 0 };
  const playing = () => typeof arc !== 'undefined' && arc && arc.state === 'play';
  function budget() { const t = nowMs(); if (t - BW.t > 16) { BW.t = t; BW.n = 0; } return !playing() || win('__R13_NOBUDGET') === 1 || BW.n < 1; }
  let GLWAIT = 0;
  /* GL not ready yet but likely to be (its program still compiling): wait for it a while rather than paint the 2D picture */
  function glPending() { if (NOGL || win('__R13_GL') === 0 || typeof GLM === 'undefined') return false; try { const S = GLM.stats; if (S.failed || (S.soft && win('__R13_GL') !== 1)) return false; } catch (e) { return false; }
    const t = nowMs(); if (!GLWAIT) GLWAIT = t; return t - GLWAIT < 12000; }
  const WANT = {}, HAVE = {};   // (a picture is kept while the zoom wanders; rebaked once the new size has held for half a second and differs by a fifth)
  function pic(name, px) { let b = Math.max(8, Math.round(px / 4) * 4); const have = HAVE[name];
    if (have && have.b !== b) { const w = WANT[name], t = nowMs(); if (!w || w.b !== b) WANT[name] = { b, t }; if (Math.abs(b / have.b - 1) < 0.2 || t - WANT[name].t < 500) b = have.b; }
    const key = name + '|' + b; let p = PIC.get(key);
    if (p && (p.gl || !DEF[name] || !(nowMs() - p.t > 2000) || !glBase())) return p; if (p === null) return null;
    if (!budget()) { if (p) return p; for (const [k, q] of PIC) if (q && k.startsWith(name + '|')) return q; return null; }
    if (p) p.t = nowMs();
    const gl = DEF[name] && glBase(); if (!gl && !p && DEF[name] && glPending()) return null;
    if (!gl && p) return p;
    BW.n++; const t0 = nowMs(); let q = null;
    try { if (gl) { q = glPic(name, b); if (q) STATS.gl++; } } catch (e) { failed(); q = null; if (typeof console !== 'undefined') console.warn('R13_LOVE_SCENE ' + name, e); }
    if (!q && p) return p;
    if (!q && FLAT[name]) { q = FLAT[name](b); STATS.flat++; }
    for (const k of [...PIC.keys()]) if (k.startsWith(name + '|')) { const o = PIC.get(k); if (o && o.cv && o !== q) o.cv.width = o.cv.height = 1; PIC.delete(k); }
    if (q) { q.t = nowMs(); HAVE[name] = { b }; } PIC.set(key, q || null); STATS.pics++; const ms = nowMs() - t0; STATS.bakeMs += ms; (STATS.log = STATS.log || []).length < 40 && STATS.log.push(name + ':' + b + ':' + Math.round(ms) + (q && q.gl ? 'g' : 'f'));
    if (name === 'orchid' || name === 'amber') STATS[name] = q ? (q.gl ? 'gl' : 'flat') : 'none'; return q || null; }
  /* lay a picture down: its anchor at (X, Y), turned by rot, mirrored by fl, the tile T px wide */
  function lay(c, p, an, X, Y, T, rot, fl, alpha) { if (!p) return; const A = p.an[an] || [0, 0], k = T / p.s; c.save(); c.translate(X, Y); if (rot) c.rotate(rot); if (fl) c.scale(-1, 1); if (alpha != null) c.globalAlpha = alpha;
    c.drawImage(p.cv, -A[0] * k, -A[1] * k, p.cv.width * k, p.cv.height * k); c.restore(); STATS.drawn++; }
  /* where an anchor of a laid picture ends up on the screen */
  function anchorAt(p, from, to, X, Y, T, rot, fl) { const A = p.an[to], F = p.an[from] || [0, 0], k = T / p.s, lx = (A[0] - F[0]) * k * (fl ? -1 : 1), ly = (A[1] - F[1]) * k, ca = Math.cos(rot || 0), sa = Math.sin(rot || 0); return [X + lx * ca - ly * sa, Y + lx * sa + ly * ca]; }

  /* ======================= THE LAGOON: the backdrop seen through the gaps ======================= */
  const SKY = { key: '', deep: null, caus: null, surf: null, crown: null, ray: null };
  const wrapAt = (S, fn, x, y, r) => { for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) { const X = x + ox, Y = y + oy; if (X < -r || Y < -r || X > S + r || Y > S + r) continue; fn(X, Y); } };
  /* the lagoon floor far below: pale sand in light, dark pockets, sunken roots, pebbles (a wrapping tile) */
  function paintFloor(q) { const S = 1024, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(2027); g.scale(q, q);
    for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S, r = 60 + R() * 150, lit = R() < 0.55; wrapAt(S, (X, Y) => { const gr = g.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, lit ? 'rgba(190,255,230,.22)' : 'rgba(4,50,60,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2); }, x, y, r); }
    // sunken roots: long dark sinuous shapes with a pale top edge
    for (let i = 0; i < 7; i++) { let x = R() * S, y = R() * S, a = R() * TAU; const n = 14, w0 = 10 + R() * 14; const pts = []; for (let k = 0; k <= n; k++) { pts.push([x, y]); a += (R() - 0.5) * 0.6; x += Math.cos(a) * 26; y += Math.sin(a) * 26; }
      wrapAt(S, (X, Y) => { const dx = X - pts[0][0], dy = Y - pts[0][1]; g.lineCap = 'round'; g.lineJoin = 'round'; for (const [col, wk] of [['rgba(4,40,48,.42)', 1], ['rgba(120,200,190,.12)', 0.35]]) { g.strokeStyle = col; g.beginPath(); pts.forEach(([px2, py], k) => { g.lineWidth = w0 * wk * (1 - k / n * 0.7); if (k) g.lineTo(px2 + dx, py + dy - (wk < 1 ? w0 * 0.25 : 0)); else g.moveTo(px2 + dx, py + dy); }); g.stroke(); } }, pts[0][0], pts[0][1], 420); }
    for (let i = 0; i < 160; i++) { const x = R() * S, y = R() * S, r = 1 + R() * 3; g.fillStyle = R() < 0.5 ? 'rgba(220,255,240,.16)' : 'rgba(0,40,50,.2)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    return cv; }
  /* the second canopy mirrored in the water: dark emerald crowns, gaps of bright sky between, a blush of orchids */
  function paintRefl(q) { const S = 1024, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(77); g.scale(q, q);
    for (let i = 0; i < 9; i++) { const cx = R() * S, cy = R() * S, rr = 110 + R() * 120; for (let j = 0; j < 14; j++) { const a = R() * TAU, d = R() * rr * 0.8, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8, r = 30 + R() * 60;
      wrapAt(S, (X, Y) => { const gr = g.createRadialGradient(X - r * 0.2, Y - r * 0.2, r * 0.1, X, Y, r); gr.addColorStop(0, 'rgba(40,110,70,.55)'); gr.addColorStop(0.6, 'rgba(14,64,48,.45)'); gr.addColorStop(1, 'rgba(10,50,40,0)'); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2); }, x, y, r);
      if (R() < 0.18) wrapAt(S, (X, Y) => { g.fillStyle = 'rgba(255,184,210,.35)'; g.beginPath(); g.arc(X + 8, Y - 6, 4 + R() * 4, 0, TAU); g.fill(); }, x, y, 20); } }
    for (let i = 0; i < 14; i++) { const x = R() * S, y = R() * S, r = 30 + R() * 50; wrapAt(S, (X, Y) => { const gr = g.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, 'rgba(230,255,250,.38)'); gr.addColorStop(1, 'rgba(230,255,250,0)'); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2); }, x, y, r); }
    return cv; }
  /* caustics: the bright net of a sunlit lagoon (the edges between wrapping cells, worked out per pixel on a small grid, laid large and
     soft; laid twice, drifting apart: the shimmer) */
  function paintCaus(q) { const S = 512, n = 144, pts = [], R = rnd(909); for (let i = 0; i < 46; i++) pts.push([R() * n, R() * n]);
    const sm = mkc(n, n), sg = sm.getContext('2d'), im = sg.createImageData(n, n), D = im.data;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let d1 = 1e9, d2 = 1e9; for (const [px2, py] of pts) { let dx = Math.abs(px2 - x - 0.5), dy = Math.abs(py - y - 0.5); if (dx > n / 2) dx = n - dx; if (dy > n / 2) dy = n - dy; const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
      const e = Math.sqrt(d2) - Math.sqrt(d1), v = Math.exp(-e * e * 0.06) * 0.75 + Math.exp(-e * e * 0.5) * 0.45, k = (y * n + x) * 4; D[k] = 225; D[k + 1] = 255; D[k + 2] = 245; D[k + 3] = Math.min(255, v * 230); }
    sg.putImageData(im, 0, 0); const cv = mkc(S * q, S * q), g = cv.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(sm, 0, 0, S * q, S * q); sm.width = sm.height = 1; return cv; }
  /* the deep layer in one opaque tile: the lagoon's turquoise, its floor far below, the second canopy mirrored over it */
  function paintDeep(q, refl) { const S = 1024, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(3131); g.fillStyle = '#26B4B4'; g.fillRect(0, 0, S * q, S * q); g.save(); g.scale(q, q);
    for (let i = 0; i < 18; i++) { const x = R() * S, y = R() * S, r = 120 + R() * 220, dk = R() < 0.5; wrapAt(S, (X, Y) => { const gr = g.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, dk ? 'rgba(12,110,120,.45)' : 'rgba(110,230,215,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2); }, x, y, r); }
    g.restore(); const fl = paintFloor(q); g.drawImage(fl, 0, 0); fl.width = fl.height = 1;
    if (refl) { const rf = paintRefl(q); g.globalAlpha = 0.55; g.drawImage(rf, 0, 0); g.globalAlpha = 1; rf.width = rf.height = 1; }
    return cv; }
  /* the surface: lily pads (some flowering), fallen petals, ripple rings (a wrapping tile) */
  function paintSurf(q, caus) { const S = 1024, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(4242);
    if (caus) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.2; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) g.drawImage(caus, (i * 512 + 170) * q, (j * 512 + 90) * q, 512 * q, 512 * q); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    g.scale(q, q);
    for (let i = 0; i < 28; i++) { const x = R() * S, y = R() * S, r = 10 + R() * 18, a = R() * TAU, fl = R(); wrapAt(S, (X, Y) => { g.fillStyle = 'rgba(0,40,40,.25)'; g.beginPath(); g.ellipse(X + 3, Y + 4, r, r * 0.8, 0, 0, TAU); g.fill();
        g.beginPath(); g.moveTo(X, Y); g.arc(X, Y, r, a + 0.25, a + TAU - 0.15); g.closePath(); g.save(); g.scale(1, 1); const gr = g.createRadialGradient(X - r * 0.3, Y - r * 0.3, 1, X, Y, r); gr.addColorStop(0, '#8ADA78'); gr.addColorStop(1, '#3E8E4A'); g.fillStyle = gr; g.fill(); g.restore();
        g.strokeStyle = 'rgba(20,70,40,.6)'; g.lineWidth = 0.8; g.stroke(); g.strokeStyle = 'rgba(220,255,200,.3)'; g.lineWidth = 0.6; for (let k = 0; k < 6; k++) { const b = a + 0.5 + k * 0.95; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(b) * r * 0.85, Y + Math.sin(b) * r * 0.85); g.stroke(); }
        if (fl < 0.3) { const col = fl < 0.12 ? '#FF7EB8' : '#FFF2F6'; for (let k = 0; k < 7; k++) { const b = k * TAU / 7; g.fillStyle = col; g.beginPath(); g.ellipse(X + Math.cos(b) * 4, Y + Math.sin(b) * 4, 4.5, 2.4, b, 0, TAU); g.fill(); } g.fillStyle = '#FFD86A'; g.beginPath(); g.arc(X, Y, 2.2, 0, TAU); g.fill(); } }, x, y, r + 6); }
    for (let i = 0; i < 70; i++) { const x = R() * S, y = R() * S, a = R() * PI, col = R() < 0.35 ? '#FF8EC0' : R() < 0.6 ? '#FFFFFF' : '#FFC8DC'; wrapAt(S, (X, Y) => { g.fillStyle = rgba(col, 0.75); g.beginPath(); g.ellipse(X, Y, 3, 1.7, a, 0, TAU); g.fill(); }, x, y, 6); }
    for (let i = 0; i < 30; i++) { const x = R() * S, y = R() * S, r = 6 + R() * 14; wrapAt(S, (X, Y) => { g.strokeStyle = 'rgba(230,255,250,.28)'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(X, Y, r, r * 0.7, 0, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(X, Y, r * 0.55, r * 0.38, 0, 0, TAU); g.stroke(); }, x, y, r + 2); }
    return cv; }
  /* the lower fig's crown, seen from the canopy on the way down to the far lagoon: clusters of big lit leaves */
  function paintCrown(q) { const S = 1024, cv = mkc(S * q, S * q), g = cv.getContext('2d'), R = rnd(555); g.scale(q, q);
    for (let i = 0; i < 8; i++) { const cx = R() * S, cy = R() * S; for (let j = 0; j < 22; j++) { const a = R() * TAU, d = R() * 120, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, L = 34 + R() * 40, w = L * 0.34, la = R() * TAU, lit = 0.3 + R() * 0.7;
      wrapAt(S, (X, Y) => { g.save(); g.translate(X, Y); g.rotate(la); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, L * 0.2, w, L * 0.75, 0, L); g.bezierCurveTo(-w, L * 0.75, -w, L * 0.2, 0, 0);
        g.fillStyle = mix('#0E3A28', '#4FAE62', lit); g.fill(); g.strokeStyle = 'rgba(4,24,16,.6)'; g.lineWidth = 1; g.stroke(); g.strokeStyle = `rgba(210,255,190,${(0.15 + lit * 0.25).toFixed(2)})`; g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, L * 0.9); g.stroke(); g.restore(); }, x, y, L + 4); } }
    return cv; }
  /* a soft shaft of sun (laid with 'lighter') */
  function paintRay() { const cv = mkc(64, 256), g = cv.getContext('2d'); const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(255,250,210,0)'); gr.addColorStop(0.5, 'rgba(255,250,210,1)'); gr.addColorStop(1, 'rgba(255,250,210,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
    g.globalCompositeOperation = 'destination-in'; const v2 = g.createLinearGradient(0, 0, 0, 256); v2.addColorStop(0, 'rgba(0,0,0,1)'); v2.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v2; g.fillRect(0, 0, 64, 256); return cv; }
  function skyPics(kb) { const q = cl(Math.round(kb * 4) / 4, 0.5, 1.5), key = 'q' + q + (lowFx() ? 'l' : '');
    if (SKY.key === key && SKY.surf) return SKY; const t0 = nowMs();
    for (const n of ['deep', 'caus', 'surf', 'crown']) { if (SKY[n]) SKY[n].width = SKY[n].height = 1; SKY[n] = null; }
    SKY.deep = paintDeep(q * 0.5, !lowFx()); SKY.caus = paintCaus(q); SKY.surf = paintSurf(q, SKY.caus); SKY.crown = lowFx() ? null : paintCrown(q * 0.75); SKY.ray = SKY.ray || paintRay(); SKY.key = key;
    STATS.sky++; STATS.skyMs += nowMs() - t0; return SKY; }
  function wrapLay(c, cv, S, ox, oy, x0, y0, w, h) { const sx = ((ox % S) + S) % S - S, sy = ((oy % S) + S) % S - S; for (let y = y0 + ((sy - y0) % S + S) % S - S; y < y0 + h; y += S) for (let x = x0 + ((sx - x0) % S + S) % S - S; x < x0 + w; x += S) c.drawImage(cv, x, y, S, S); }
  /* the lagoon's layers are soft: laid into a buffer at half the screen's sharpness, which is laid on the screen once */
  let SBUF = null;
  function skyBack(c, o) { const W = o.W, H = o.H, t = calm() ? 0 : o.t || 0, k = kOf(c), wx = o.wx || 0, wy = o.wy || 0;
    const rolled = (() => { const m = c.getTransform ? c.getTransform() : null; return !!(m && (Math.abs(m.b) > 1e-4 || Math.abs(m.c) > 1e-4)); })();
    const R = rolled ? Math.hypot(W, H) / 2 + 2 : 0, x0 = rolled ? W / 2 - R : 0, y0 = rolled ? H / 2 - R : 0, w = rolled ? R * 2 : W, h = rolled ? R * 2 : H;
    const kb = win('__R13_SKYFULL') === 1 ? k : Math.max(0.5, k * 0.5), bw = Math.ceil(w * kb), bh = Math.ceil(h * kb), P = skyPics(kb);
    if (!SBUF || SBUF.width < bw || SBUF.height < bh || SBUF.width * SBUF.height > bw * bh * 2.2) { if (SBUF) SBUF.width = SBUF.height = 1; SBUF = mkc(bw, bh); }
    const g = SBUF.getContext('2d'); if (!g) return; g.setTransform(kb, 0, 0, kb, -x0 * kb, -y0 * kb); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true;
    // up in the canopy the lagoon is far: the view goes down through the lower fig's crown (faded in by the camera's place)
    // (R13 Love city) with the folded forest (20zzm5c) the lagoon lies far below its layers: slower, smaller, the same from the canopy
    const CITY = typeof R13_LOVE_CITY !== 'undefined' && R13_LOVE_CITY && R13_LOVE_CITY.on() ? R13_LOVE_CITY : null;
    const up = CITY ? 0 : LIVE && LIVE.X ? cl((LIVE.canopyY - camOf(LIVE.X).y) / 6, 0, 1) : 0, par = lerp(1, 0.55, up), fz = CITY ? CITY.LAGOON : null;
    const pD = fz ? fz.deep : 0.16, pC = fz ? fz.caus : 0.36, pS = fz ? fz.surf : 0.44, zS = fz ? fz.size : 1;
    wrapLay(g, P.deep, 1024 * zS, -wx * pD * par, -wy * pD * par, x0, y0, w, h);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.28 * (1 - up * 0.5) * (fz ? fz.causA : 1); wrapLay(g, P.caus, 512 * zS, -wx * pC * par + t * 6 * zS, -wy * pC * par + t * 3 * zS, x0, y0, w, h);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = (1 - up * 0.7) * (fz ? fz.surfA : 1); if (g.globalAlpha > 0.01) wrapLay(g, P.surf, 1024 * zS, -wx * pS * par - t * 3.5 * zS, -wy * pS * par + t * 2.5 * zS, x0, y0, w, h); g.globalAlpha = 1;
    if (P.crown && up > 0.01) { g.globalAlpha = up; wrapLay(g, P.crown, 1024, -wx * 0.62, -wy * 0.62, x0, y0, w, h); g.globalAlpha = 1; }
    // (R13 AU) the green aurora (20zzm1a): its reflection in the lagoon far below the forest's layers, the emerald silk after them
    const AU = typeof R13_AURORA !== 'undefined' ? R13_AURORA : null, auo = AU ? { W, H, x0, y0, w, h, wx, wy, T: o.T, t, mx: LIVE && LIVE.X ? LIVE.X.M.MW / 2 : null, my: LIVE && LIVE.X ? LIVE.X.M.MH / 2 : null } : null; if (AU) AU.draw(g, Object.assign({ part: 'reflect' }, auo), 'love');
    if (CITY) { const tc = nowMs(); try { CITY.layers(g, { x0, y0, w, h, kb, W, H, T: o.T, cx: o.camX, cy: o.camY, t }); } catch (e) { CITY.fail(e); } g.setTransform(kb, 0, 0, kb, -x0 * kb, -y0 * kb); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; STATS.cityT = (STATS.cityT || 0) * 0.95 + (nowMs() - tc) * 0.05; }
    if (AU) AU.draw(g, Object.assign({ part: 'sky' }, auo), 'love');
    // shafts of sun from the upper left, swaying a little
    if (!lowFx() && P.ray) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 2; i++) { const sx = x0 + w * (0.2 + i * 0.5) + Math.sin(t * 0.13 + i * 1.7) * 14 - (((wx * 0.05) % (w * 0.5)) + w * 0.5) % (w * 0.5), a = 0.08 + 0.035 * Math.sin(t * 0.21 + i * 2.3); g.save(); g.translate(sx, y0 - 10); g.rotate(-0.38); g.globalAlpha = a; g.drawImage(P.ray, -w * 0.08, 0, w * 0.16 + i * 10, h * 1.35); g.restore(); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    c.save(); c.imageSmoothingEnabled = true; c.drawImage(SBUF, 0, 0, bw, bh, x0, y0, w, h); c.restore(); }

  /* ======================= the forest's layout (from the stage's map, once a stage) ======================= */
  let LIVE = null;
  const DIR = [[0, 1], [-1, 0], [0, -1], [1, 0]];   // (a surface's local down for q = 0..3: its angle q * PI/2)
  function layout(X, o) { const M = X.M, G = M.G, MW = M.MW, MH = M.MH, TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TB = typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : 5, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0;
    const gapAt = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || G[y * MW + x] === TG, floorAt = (x, y) => !gapAt(x, y) && G[y * MW + x] !== TS;
    const qOf = (x, y) => ((Math.round((o.surfAt(x + 0.5, y + 0.5) || 0) / (PI / 2)) % 4) + 4) % 4;
    const pads = o.pads || [], OC = o.orchid, AM = o.amber, ST0 = o.start, L = { leaves: [], ferns: [], vines: [], lanterns: [], fungi: [], brom: [], sprays: [], flies: [], butterflies: [], fairies: [] };
    const nearPad = (x, y, r) => pads.some(p => Math.hypot(p.x - x, p.y - y) < r), dO = (x, y) => OC ? Math.hypot(x - OC.x, y - OC.y) : 99, dA = (x, y) => AM ? Math.hypot(x - AM.x, y - AM.y) : 99;
    const rims = []; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { if (!floorAt(x, y) || G[y * MW + x] === TB) continue; const q = qOf(x, y);
      for (let s = 0; s < 4; s++) { const d = DIR[(q + s) % 4]; if (!gapAt(x + d[0], y + d[1])) continue; rims.push({ x, y, q, side: s, d, h: hash(x, y, 11 + s) }); } }   // (side 0 its local down, 1 left, 2 up, 3 right)
    const clear = (x, y, d, n, wide) => { const p = [-d[1], d[0]]; for (let i = 1; i <= n; i++) for (let j = -wide; j <= wide; j++) if (!gapAt(x + d[0] * i + p[0] * j, y + d[1] * i + p[1] * j)) return false; return true; };
    const far = (list, x, y, r) => list.every(it => Math.hypot(it.x - x, it.y - y) >= r);
    const order = rims.slice().sort((a, b) => a.h - b.h), keep = (x, y, r) => dO(x, y) < 7 + (r || 0) || dA(x, y) < 3.6 + (r || 0);
    // hanging vines under the local-down rims (in the backdrop: the lip covers their tops)
    for (const r of order) { if (r.side !== 0) continue; const ex = r.x + 0.5 + r.d[0] * 0.5, ey = r.y + 0.5 + r.d[1] * 0.5; if (keep(ex, ey) || nearPad(ex, ey, 1.6) || !clear(r.x, r.y, r.d, 2, 0) || !far(L.vines, ex, ey, 2.3)) continue;
      L.vines.push({ x: ex + (r.h - 0.5) * 0.6 * r.d[1], y: ey - (r.h - 0.5) * 0.6 * r.d[0], q: r.q, kind: 'vine' + Math.floor(r.h * 97 % 2), rot: r.q * PI / 2, ph: r.h * TAU }); }
    // giant leaves leaning out over the water (every side; turned so they point out)
    for (const r of order) { const ex = r.x + 0.5 + r.d[0] * 0.42, ey = r.y + 0.5 + r.d[1] * 0.42; if (keep(ex, ey) || nearPad(ex, ey, 2.2) || !clear(r.x, r.y, r.d, 2, 1) || !far(L.leaves, ex, ey, 3.4)) continue;
      L.leaves.push({ x: ex, y: ey, q: r.q, kind: 'leaf' + Math.floor(r.h * 991 % 2), rot: (r.q + r.side) * PI / 2, fl: r.h * 7 % 1 < 0.5, ph: r.h * TAU }); }
    // ferns on the rims, between the leaves
    for (const r of order) { const ex = r.x + 0.5 + r.d[0] * 0.3, ey = r.y + 0.5 + r.d[1] * 0.3; if (keep(ex, ey) || nearPad(ex, ey, 2) || !far(L.ferns, ex, ey, 3.6) || !far(L.leaves, ex, ey, 1.6)) continue;
      L.ferns.push({ x: ex, y: ey, q: r.q, kind: 'fern' + Math.floor(r.h * 53 % 2), rot: (r.q + r.side) * PI / 2, fl: r.h * 13 % 1 < 0.5 }); }
    // sprays of small orchids and bromeliads on the rims
    for (const r of order) { const ex = r.x + 0.5 + r.d[0] * 0.28, ey = r.y + 0.5 + r.d[1] * 0.28; if (keep(ex, ey) || nearPad(ex, ey, 2) || !far(L.sprays, ex, ey, 5.5) || !far(L.leaves, ex, ey, 1.3) || !far(L.ferns, ex, ey, 1.3)) continue;
      L.sprays.push({ x: ex, y: ey, q: r.q, kind: 'spray' + Math.floor(r.h * 31 % 2), rot: r.q * PI / 2, fl: r.side === 1 }); }
    for (const r of order) { const ex = r.x + 0.5 + r.d[0] * 0.3, ey = r.y + 0.5 + r.d[1] * 0.3; if (keep(ex, ey) || nearPad(ex, ey, 2) || !far(L.brom, ex, ey, 6.5) || !far(L.sprays, ex, ey, 1.6) || !far(L.leaves, ex, ey, 1.2) || !far(L.ferns, ex, ey, 1.2)) continue;
      L.brom.push({ x: ex, y: ey, q: r.q, rot: r.q * PI / 2 }); }
    // fairy lanterns on the rims (their bell out over the edge), glowing fungi at the root edges
    for (const r of order) { const ex = r.x + 0.5 + r.d[0] * 0.35, ey = r.y + 0.5 + r.d[1] * 0.35; if (keep(ex, ey, -2) || nearPad(ex, ey, 1.8) || !far(L.lanterns, ex, ey, 4.6) || !far(L.leaves, ex, ey, 1.0) || !far(L.ferns, ex, ey, 1.0) || !far(L.sprays, ex, ey, 1.0)) continue;
      L.lanterns.push({ x: ex, y: ey, q: r.q, side: r.side, rot: r.q * PI / 2, fl: r.side === 1, ph: r.h * TAU, sw: 0.7 + r.h * 0.5 }); }
    for (const r of order) { const ex = r.x + 0.5 + r.d[0] * 0.25, ey = r.y + 0.5 + r.d[1] * 0.25; if (keep(ex, ey) || nearPad(ex, ey, 2) || !far(L.fungi, ex, ey, 5.2) || !far(L.lanterns, ex, ey, 1.4) || !far(L.leaves, ex, ey, 1.0) || !far(L.ferns, ex, ey, 1.0) || !far(L.brom, ex, ey, 1.0) || !far(L.sprays, ex, ey, 1.0)) continue;
      L.fungi.push({ x: ex, y: ey, q: r.q, rot: r.q * PI / 2, ph: r.h * TAU }); }
    // blue butterflies resting on the start root (they lift off as the pet passes), a pair of fairies here and there over the water
    if (ST0) { const R = rnd(31); for (let i = 0; i < 9; i++) { for (let k = 0; k < 12; k++) { const x = ST0.x + 2 + R() * 16, y = ST0.y - 1 - R() * 9; if (floorAt(Math.floor(x), Math.floor(y)) && Math.hypot(x - ST0.x, y - ST0.y) > 2.5) { L.butterflies.push({ x, y, ph: R() * TAU, s: 0.8 + R() * 0.4, up: 0, dir: R() < 0.5 ? -1 : 1 }); break; } } } }
    { const R = rnd(77); for (let i = 0; i < 400 && L.fairies.length < 14; i++) { const x = 2 + R() * (MW - 4), y = 2 + R() * (MH - 4); if (!gapAt(Math.floor(x), Math.floor(y)) || keep(x, y, -3) || !far(L.fairies, x, y, 8)) continue; let nearF = false; for (let j = -2; j <= 2 && !nearF; j++) for (let k = -2; k <= 2; k++) if (floorAt(Math.floor(x) + j, Math.floor(y) + k)) { nearF = true; break; } if (!nearF) continue;
      L.fairies.push({ x, y, ph: R() * TAU, r: 0.9 + R() * 0.8, sp: 0.6 + R() * 0.5, col: R() < 0.5 ? C.POLLEN : C.MINT }); } }
    // the small amber drop: beside the start root, toward the lagoon
    if (ST0) { let best = null; for (const r of rims) { if (r.q !== 0) continue; const ex = r.x + 0.5 + r.d[0] * 0.3, ey = r.y + 0.5 + r.d[1] * 0.3, d = Math.hypot(ex - (ST0.x + 4.5), ey - (ST0.y - 3.2)); if (r.side !== 2 && r.side !== 1) continue; if (!best || d < best.d) best = { x: ex, y: ey, d }; } if (best) L.dropS = { x: best.x, y: best.y }; }
    STATS.leaves = L.leaves.length; STATS.ferns = L.ferns.length; STATS.vines = L.vines.length; STATS.lanterns = L.lanterns.length; STATS.fungi = L.fungi.length; STATS.brom = L.brom.length; STATS.sprays = L.sprays.length; STATS.flies = L.fairies.length;
    return L; }

  /* ======================= per frame ======================= */
  const px = (c, T) => T * kOf(c);
  const camOf = X => { const T = X.Tz(); return { x: (X.W() / 2 - X.sx(0)) / T, y: (X.H() / 2 - X.sy(0)) / T }; };
  /* the waterfall: a column of water rushing upward from the launch orchid to the fern shelf (streaks scrolling along it, mist at its ends) */
  let FALL = null;
  function fallPic() { if (FALL) return FALL; const w = 64, h = 256, cv = mkc(w, h), g = cv.getContext('2d'), R = rnd(88);
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(180,255,250,0)'); gr.addColorStop(0.2, 'rgba(170,250,245,.55)'); gr.addColorStop(0.5, 'rgba(225,255,255,.72)'); gr.addColorStop(0.8, 'rgba(170,250,245,.55)'); gr.addColorStop(1, 'rgba(180,255,250,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = 8 + R() * (w - 16), y = R() * h, l = 18 + R() * 50, a = 0.25 + R() * 0.55; for (const oy of [0, -h, h]) { g.strokeStyle = `rgba(255,255,255,${a.toFixed(2)})`; g.lineWidth = 0.8 + R() * 1.8; g.beginPath(); g.moveTo(x, y + oy); g.lineTo(x + (R() - 0.5) * 3, y + oy + l); g.stroke(); } }
    for (let i = 0; i < 30; i++) { const x = 4 + R() * (w - 8), y = R() * h; g.fillStyle = 'rgba(40,150,160,.18)'; g.fillRect(x, y, 2 + R() * 4, 10 + R() * 30); }
    return (FALL = cv); }
  function waterfall(c, X, T, t) { const Lv = LIVE, F = Lv && Lv.fall; if (!F) return; const a = X.sx(F.a.x), b = X.sy(F.a.y), e = X.sx(F.b.x), f = X.sy(F.b.y), L = Math.hypot(e - a, f - b); if (!(L > 4)) return;
    const ang = Math.atan2(f - b, e - a) - PI / 2, w = T * 2.3, P = fallPic(), sc = w / 64, seg = 256 * sc, off = ((calm() ? 0 : t * T * 4.5) % seg + seg) % seg;
    c.save(); c.translate(a, b); c.rotate(ang); c.beginPath(); c.rect(-w / 2, 0, w, L); c.clip();
    c.globalAlpha = 0.95; for (let y = -off; y < L; y += seg) c.drawImage(P, -w / 2, y, w, seg);   // (y downward in this frame runs a -> b: the streaks travel toward the shelf)
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35; for (let y = -((off * 1.7) % seg); y < L; y += seg) c.drawImage(P, -w * 0.3, y, w * 0.6, seg);
    c.restore(); c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i <= 6; i++) { const u = i / 6, x = lerp(a, e, u), y = lerp(b, f, u), ph = calm() ? 0 : Math.sin(t * 0.8 + i * 1.9); glow(c, x, y, T * (1.5 + 0.3 * ph), '#D8FFFA', 0.12 + 0.04 * ph); }
    for (const [x, y, r] of [[a, b, T * 2.2], [e, f, T * 1.8]]) { glow(c, x, y, r, '#E8FFFF', 0.5); glow(c, x, y, r * 0.5, '#FFFFFF', 0.45); }
    c.restore();
    // mist and rings where it leaves the lagoon
    c.save(); c.strokeStyle = 'rgba(230,255,255,.5)'; c.lineWidth = Math.max(1, T * 0.04); for (let i = 0; i < 3; i++) { const u = ((calm() ? 0.3 : t * 0.4) + i / 3) % 1; c.globalAlpha = 0.6 * (1 - u); ellP(c, a, b, T * (0.7 + u * 1.6), T * (0.7 + u * 1.6) * 0.7); c.stroke(); } c.restore(); }
  /* what hangs under the rims (laid in the backdrop, before the floor pictures: their lips cover it), and the waterfall */
  function backForest(c) { const Lv = LIVE; if (!Lv || !Lv.L) return; const X = Lv.X, T = X.Tz(), me = camOf(X), rr = Math.hypot(X.W(), X.H()) / 2 / T + 4, ppt = px(c, T), t = calm() ? 0 : X.g.t;
    waterfall(c, X, T, X.g.t);
    for (const v of Lv.L.vines) { if (Math.abs(v.x - me.x) > rr || Math.abs(v.y - me.y) > rr) continue; const p = pic(v.kind, ppt); if (!p) continue; lay(c, p, 'hook', X.sx(v.x), X.sy(v.y), T, v.rot + (t ? Math.sin(t * 0.7 + v.ph) * 0.06 : 0), false); } }
  /* the forest over the floor */
  const BFLY = {}, FAIRY = {}, PETAL = {};
  function bflyS(open) { if (BFLY[open]) return BFLY[open]; const cv = mkc(40, 32), g = cv.getContext('2d'); g.translate(20, 16); const w = open ? 1 : 0.35;
    for (const s of [-1, 1]) { g.save(); g.scale(s * w, 1); const gr = g.createLinearGradient(0, 0, 16, 0); gr.addColorStop(0, '#2A6AE0'); gr.addColorStop(0.6, '#4FC8FF'); gr.addColorStop(1, '#0E1E50'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(8, -14, 18, -10, 16, -2); g.bezierCurveTo(14, 2, 6, 2, 0, 1); g.fill(); g.beginPath(); g.moveTo(0, 1); g.bezierCurveTo(8, 3, 13, 10, 7, 12); g.bezierCurveTo(3, 12, 1, 6, 0, 2); g.fill(); g.strokeStyle = 'rgba(8,16,40,.8)'; g.lineWidth = 1; g.stroke(); g.restore(); }
    g.fillStyle = '#10182A'; g.fillRect(-1, -6, 2, 12); return (BFLY[open] = cv); }
  function fairyS(fr, col) { const k = fr + col; if (FAIRY[k]) return FAIRY[k]; const cv = mkc(40, 40), g = cv.getContext('2d'); g.translate(20, 20); const w = fr ? 0.45 : 1;
    g.globalCompositeOperation = 'lighter'; glow(g, 0, 0, 18, col, 0.55); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    for (const s of [-1, 1]) { g.save(); g.scale(s * w, 1); g.fillStyle = 'rgba(220,255,250,.55)'; ellP(g, 6, -4, 6, 3.2, -0.5); g.fill(); ellP(g, 5, 3, 4.5, 2.4, 0.5); g.fill(); g.restore(); }
    g.fillStyle = C.BLUSH; g.beginPath(); g.moveTo(-3, 1); g.lineTo(3, 1); g.lineTo(0, 7); g.closePath(); g.fill(); g.fillStyle = '#FFF4E8'; g.beginPath(); g.arc(0, -3, 2.4, 0, TAU); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(0, 2, 1.6, 0, TAU); g.fill(); return (FAIRY[k] = cv); }
  function petalS(i) { if (PETAL[i]) return PETAL[i]; const cv = mkc(16, 10), g = cv.getContext('2d'), col = ['#FFC8DC', '#FFFFFF', '#FF8EC0'][i]; g.fillStyle = col; ellP(g, 8, 5, 6.5, 3.4, 0.2); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; ellP(g, 6.5, 4, 3, 1.2, 0.2); g.fill(); return (PETAL[i] = cv); }
  function drawGround(c) { const Lv = LIVE; if (!Lv || !Lv.L || off()) return; const X = Lv.X, T = X.Tz(), me = camOf(X), pet = X.me, W = X.W(), H = X.H(), rr = Math.hypot(W, H) / 2 / T + 3, ppt = px(c, T), t = X.g.t, still = calm();
    STATS.frames++; const vis = (x, y, m) => Math.abs(x - me.x) < rr + (m || 0) && Math.abs(y - me.y) < rr + (m || 0), L = Lv.L;
    for (const k of L.leaves) { if (!vis(k.x, k.y, 3)) continue; const p = pic(k.kind, ppt); if (p) lay(c, p, 'foot', X.sx(k.x), X.sy(k.y), T, k.rot + (still ? 0 : Math.sin(t * 0.5 + k.ph) * 0.025), k.fl); }
    for (const k of L.ferns) { if (!vis(k.x, k.y, 2)) continue; const p = pic(k.kind, ppt); if (p) lay(c, p, 'foot', X.sx(k.x), X.sy(k.y), T, k.rot, k.fl); }
    { const p = pic('brom', ppt); if (p) for (const k of L.brom) { if (vis(k.x, k.y, 1)) lay(c, p, 'foot', X.sx(k.x), X.sy(k.y), T, k.rot, false); } }
    for (const k of L.sprays) { if (!vis(k.x, k.y, 2)) continue; const p = pic(k.kind, ppt); if (p) lay(c, p, 'foot', X.sx(k.x), X.sy(k.y), T, k.rot, k.fl); }
    const glows = [];
    { const p = pic('fungi', ppt); if (p) for (const k of L.fungi) { if (!vis(k.x, k.y, 1)) continue; const Xs = X.sx(k.x), Ys = X.sy(k.y); lay(c, p, 'foot', Xs, Ys, T, k.rot, false); glows.push(Xs - Math.sin(k.rot) * T * 0.2, Ys - Math.cos(k.rot) * T * 0.2, k.ph, 0); } }
    { const p = pic('lantern', ppt); if (p) for (const k of L.lanterns) { if (!vis(k.x, k.y, 2)) continue; const Xs = X.sx(k.x), Ys = X.sy(k.y), rot = k.rot + (still ? 0 : Math.sin(t * k.sw + k.ph) * 0.05); lay(c, p, 'foot', Xs, Ys, T, rot, k.fl); const g2 = anchorAt(p, 'foot', 'light', Xs, Ys, T, rot, k.fl); glows.push(g2[0], g2[1], k.ph, 1); } }
    if (L.dropS && vis(L.dropS.x, L.dropS.y, 3)) { const p = pic('amberS', ppt); if (p) { const Xs = X.sx(L.dropS.x), Ys = X.sy(L.dropS.y); lay(c, p, 'foot', Xs, Ys, T, 0, false); const g2 = anchorAt(p, 'foot', 'drop', Xs, Ys, T, 0, false); glows.push(g2[0], g2[1], 0, 2); } }
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < glows.length; i += 4) { const kd = glows[i + 3], f = still ? 1 : 0.8 + 0.2 * Math.sin(t * (kd ? 2.1 : 1.3) + glows[i + 2] * 7); if (kd === 1) { glow(c, glows[i], glows[i + 1], T * 1.1, C.POLLEN, 0.38 * f); glow(c, glows[i], glows[i + 1], T * 0.35, '#FFFFFF', 0.4 * f); } else if (kd === 2) glow(c, glows[i], glows[i + 1], T * 1.0, C.HONEY, 0.3 * f); else glow(c, glows[i], glows[i + 1], T * 0.9, C.MINT, 0.3 * f); }
    c.restore();
    // the butterflies on the start root: resting, wings slowly opening; lifting off and away as the pet passes
    c.save(); for (const b of L.butterflies) { if (!vis(b.x, b.y, 2)) continue; const d = Math.hypot(pet.x - b.x, pet.y - b.y); if (!b.up && d < 1.6) b.up = t; if (b.up && t - b.up > 6 && d > 5) b.up = 0;
      const u = b.up ? cl((t - b.up) / 2.8, 0, 1) : 0, fly = still ? 0 : u, fx = b.x + b.dir * fly * 2.2 + (b.up && !still ? Math.sin((t - b.up) * 4) * 0.25 * u : 0), fy = b.y - fly * 3.2, open = b.up && !still ? (Math.sin((t - b.up) * 22) > 0 ? 1 : 0) : (still ? 1 : (Math.sin(t * 0.8 + b.ph) > 0.6 ? 0 : 1));
      if (u >= 1) continue; c.globalAlpha = 1 - u * u; const s = T * 0.42 * b.s / 40; c.save(); c.translate(X.sx(fx), X.sy(fy)); c.rotate(b.ph * 0.3 - 0.15 + (b.up ? b.dir * 0.3 : 0)); c.drawImage(bflyS(open), -20 * s, -16 * s, 40 * s, 32 * s); c.restore(); }
    c.restore();
    // pairs of fairies tracing slow loops over the water (one dips, its partner follows; once in a while they trace a heart)
    if (!lowFx()) { c.save(); for (const f of L.fairies) { if (!vis(f.x, f.y, 3)) continue; const tt = still ? f.ph : t * f.sp + f.ph;
      for (let j = 0; j < 2; j++) { const u = tt - j * 0.55, hrt = Math.sin(u * 0.15) > 0.85, hx2 = hrt ? 16 * Math.pow(Math.sin(u), 3) / 16 : Math.cos(u) * (j ? 0.9 : 1), hy = hrt ? -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) / 16 : Math.sin(u * 2) * 0.45;
        const x = f.x + hx2 * f.r, y = f.y + hy * f.r + Math.sin(t * 3 + j) * 0.05, s = T * 0.5 / 40, fr = still ? 0 : (Math.sin(t * 30 + j * 2 + f.ph) > 0 ? 1 : 0); c.drawImage(fairyS(fr, f.col), X.sx(x) - 20 * s, X.sy(y) - 20 * s, 40 * s, 40 * s); } }
      // the guide fairy at the start: darting ahead of the pet along the root, skimming the water, a row of gold ripples after it
      if (Lv.guide) { const G0 = Lv.guide, d = Math.hypot(pet.x - G0.x0, pet.y - G0.y0); if (d < 14) { const u = (t * 0.22) % 1, x = lerp(G0.x0, G0.x1, ease(u)), y = lerp(G0.y0, G0.y1, ease(u)) + Math.sin(u * PI) * -0.6, s = T * 0.55 / 40;
        c.globalCompositeOperation = 'lighter'; for (let i = 1; i < 6; i++) { const ui = u - i * 0.04; if (ui < 0) continue; const rx = lerp(G0.x0, G0.x1, ease(ui)), ry = lerp(G0.y0, G0.y1, ease(ui)) + 0.4, k = i / 6; c.globalAlpha = 0.5 * (1 - k); c.strokeStyle = C.HONEY_HI; c.lineWidth = Math.max(1, T * 0.03); ellP(c, X.sx(rx), X.sy(ry), T * (0.15 + k * 0.45), T * (0.15 + k * 0.45) * 0.45); c.stroke(); }
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.drawImage(fairyS(still ? 0 : (Math.sin(t * 34) > 0 ? 1 : 0), C.POLLEN), X.sx(x) - 20 * s, X.sy(y) - 20 * s, 40 * s, 40 * s); } }
      c.restore(); }
    // mist spilling over the threshold at the start root (soft white puffs drifting slowly along the root)
    if (Lv.guide && vis(Lv.guide.x0, Lv.guide.y0, 6)) { c.save(); for (let i = 0; i < 6; i++) { const u = ((still ? 0.3 : t * 0.03) + i / 6) % 1, x = lerp(Lv.guide.x0 - 3, Lv.guide.x1 + 2, u), y = lerp(Lv.guide.y0 + 1.5, Lv.guide.y1 + 1, u) + Math.sin(i * 2.3) * 1.2;
      glow(c, X.sx(x), X.sy(y), T * (2.2 + (i % 3) * 0.6), '#F4FFFC', 0.16 * Math.sin(u * PI)); } c.restore(); }
    // petals drifting down through the light (a few in view, from a field fixed to the world)
    if (!still) { c.save(); const cx0 = Math.floor(me.x / 4), cy0 = Math.floor(me.y / 4), span = Math.ceil(rr / 4) + 1; for (let j = -span; j <= span; j++) for (let i = -span; i <= span; i++) { const h = hash(cx0 + i, cy0 + j, 71); if (h > 0.35) continue; const ph = h * 40, x = (cx0 + i) * 4 + hash(cx0 + i, cy0 + j, 72) * 4 + Math.sin(t * 0.6 + ph) * 0.8 + t * 0.25 % 4, y = (cy0 + j) * 4 + ((t * 0.45 + ph) % 4);
        const s = T * 0.24 / 16; c.globalAlpha = 0.85; c.save(); c.translate(X.sx(x), X.sy(y)); c.rotate(t * 1.3 + ph); c.scale(1, 0.6 + 0.4 * Math.sin(t * 2.1 + ph)); c.drawImage(petalS(Math.floor(h * 8.6) % 3), -8 * s, -5 * s, 16 * s, 10 * s); c.restore(); } c.restore(); } }

  /* ---- the Heart Orchid (makeLove's drawGround asks; false: it draws its own flat flower) ---- */
  function drawOrchid(c, t, open) { const Lv = LIVE; if (!Lv || off() || !Lv.orchid) return false; const X = Lv.X, T = X.Tz(), p = pic('orchid', px(c, T)); if (!p) return false;
    const Xs = X.sx(Lv.orchid.x), Ys = X.sy(Lv.orchid.y), br = calm() ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.3);
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, Xs, Ys, T * 8.5, C.FUCHSIA, 0.12); c.restore();
    lay(c, p, 'heart', Xs, Ys, T, 0, false);
    // the column of sunlight it opens under; its heart's glow (brighter once the paired flowers open)
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, Xs, Ys + T * 0.4, T * 2.2, C.HONEY_HI, 0.16 + 0.08 * br + (open ? 0.2 : 0)); glow(c, Xs - T * 1.2, Ys - T * 1.6, T * 6.5, '#FFF6D8', 0.1 + 0.03 * br); c.restore();
    return true; }
  /* ---- the amber drop round the forked bough (false: makeLove's flat ellipse) ---- */
  function drawAmber(c, t) { const Lv = LIVE; if (!Lv || off() || !Lv.amber) return false; const X = Lv.X, T = X.Tz(), p = pic('amber', px(c, T)); if (!p) return false;
    const Xs = X.sx(Lv.amber.x), Ys = X.sy(Lv.amber.y), rot = Lv.amberRot, f = calm() ? 1 : 0.85 + 0.15 * Math.sin(t * 0.9);
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, Xs, Ys, T * 4.2, C.HONEY, 0.22 * f); c.restore();
    lay(c, p, 'mid', Xs, Ys, T, rot, false);
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, Xs + Math.cos(rot) * T * 0.6, Ys + Math.sin(rot) * T * 0.4, T * 1.6, C.HONEY_HI, 0.16 * f); c.restore();
    return true; }

  /* ======================= the floors (the biome's painters, wrapped) ======================= */
  /* bark strips: 16 lanes, each a long course of fig bark 8 tiles long (fibres, ridges, lichen, moss in the hollows), painted once a
     zoom; a floor tile copies four of them. 'h' runs east-west, 'v' north-south */
  const STRIP = { key: 0, h: [], v: [], fern: null, leaf: [], petal: null };
  const TONES = ['#7A6650', '#6E5C46', '#84705A', '#685644', '#75614B', '#8A7860', '#6A5A48', '#7E6A52'];
  function paintBark(g, Lw, Lh, seed) { const R = rnd(seed * 31 + 7); g.fillStyle = TONES[seed & 7]; g.fillRect(0, 0, Lw, Lh);
    // the course is a rounded ridge of bark: lit along its upper flank, a soft crease each side
    const rd = g.createLinearGradient(0, 0, 0, Lh); rd.addColorStop(0, 'rgba(24,16,8,.5)'); rd.addColorStop(0.12, 'rgba(24,16,8,.12)'); rd.addColorStop(0.32, 'rgba(255,240,210,.14)'); rd.addColorStop(0.6, 'rgba(0,0,0,0)'); rd.addColorStop(0.9, 'rgba(24,16,8,.2)'); rd.addColorStop(1, 'rgba(24,16,8,.42)'); g.fillStyle = rd; g.fillRect(0, 0, Lw, Lh);
    // tone drifting along the course
    let x = 0; while (x < Lw) { const l = Lh * (3 + R() * 8); g.fillStyle = R() < 0.5 ? `rgba(255,240,210,${(0.04 + R() * 0.06).toFixed(3)})` : `rgba(30,20,10,${(0.05 + R() * 0.08).toFixed(3)})`; g.fillRect(x, 0, l, Lh); x += l; }
    // the fibres: long strands along the root
    for (let i = 0; i < Lw / Lh * 2.2; i++) { const y = R() * Lh, l = Lh * (2 + R() * 7), x0 = R() * Lw; g.strokeStyle = R() < 0.55 ? `rgba(30,22,12,${(0.18 + R() * 0.25).toFixed(3)})` : `rgba(255,236,200,${(0.08 + R() * 0.12).toFixed(3)})`; g.lineWidth = Math.max(0.5, Lh * (0.025 + R() * 0.05));
      g.beginPath(); g.moveTo(x0, y); g.bezierCurveTo(x0 + l * 0.3, y + (R() - 0.5) * Lh * 0.3, x0 + l * 0.7, y + (R() - 0.5) * Lh * 0.3, x0 + l, y + (R() - 0.5) * Lh * 0.2); g.stroke(); }
    // lenticels, lichen, moss in the hollows, a knot
    for (let i = 0; i < Lw / Lh * 0.6; i++) { const lx = R() * Lw, ly = R() * Lh; g.fillStyle = 'rgba(40,28,16,.4)'; ellP(g, lx, ly, Lh * 0.08, Lh * 0.025); g.fill(); }
    for (let i = 0; i < Lw / Lh * 0.12; i++) { const lx = R() * Lw, ly = R() * Lh, r = Lh * (0.12 + R() * 0.25); g.fillStyle = R() < 0.6 ? 'rgba(190,220,170,.22)' : 'rgba(240,240,210,.18)'; ellP(g, lx, ly, r, r * 0.7, R()); g.fill(); }
    for (let i = 0; i < Lw / Lh * 0.18; i++) { const lx = R() * Lw, ly = R() < 0.5 ? Lh * 0.05 : Lh * 0.95, r = Lh * (0.25 + R() * 0.45); const gr = g.createRadialGradient(lx, ly, 0, lx, ly, r); gr.addColorStop(0, 'rgba(110,170,70,.55)'); gr.addColorStop(1, 'rgba(90,150,60,0)'); g.fillStyle = gr; g.fillRect(lx - r, ly - r, r * 2, r * 2); }
    if (R() < 0.5) { const kx = R() * Lw, ky = Lh * 0.5; g.strokeStyle = 'rgba(40,28,16,.45)'; g.lineWidth = Math.max(0.5, Lh * 0.05); ellP(g, kx, ky, Lh * 0.32, Lh * 0.2); g.stroke(); ellP(g, kx, ky, Lh * 0.14, Lh * 0.08); g.stroke(); }
    // where two ridges fuse: a crease wandering along the course now and then
    for (let i = 0; i < 3; i++) { const x0 = R() * Lw, l = Lh * (3 + R() * 6), y = Lh * (0.35 + R() * 0.4); g.strokeStyle = 'rgba(24,16,8,.38)'; g.lineWidth = Math.max(0.6, Lh * 0.05); g.beginPath(); g.moveTo(x0, y); g.bezierCurveTo(x0 + l * 0.3, y - Lh * 0.15, x0 + l * 0.6, y + Lh * 0.15, x0 + l, y + (R() - 0.5) * Lh * 0.3); g.stroke(); } }
  /* the fern shelf's carpet: a wrapping tile (4 x 4 floor tiles) of overlapping fronds */
  function paintFern(key) { const S = key * 4, cv = mkc(S, S), g = cv.getContext('2d'), R = rnd(1717); g.fillStyle = '#2E6A3A'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 90; i++) { const x = R() * S, y = R() * S, a = R() * TAU, L = key * (0.8 + R() * 1.1), lit = R();
      wrapAt(S, (X, Y) => { g.save(); g.translate(X, Y); g.rotate(a); g.strokeStyle = mix('#1E4A2A', '#5EA85A', lit * 0.8); g.lineWidth = Math.max(0.6, key * 0.025); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.1, L * 0.5, 0, L); g.stroke();
        for (let k = 1; k < 12; k++) { const u = k / 12, yy = L * u, w = key * 0.2 * (1 - u * 0.7); g.fillStyle = mix('#2A6A36', '#8AD07A', lit * (0.5 + 0.5 * (1 - u))); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * w * 0.55 + L * 0.03 * u, yy, w * 0.55, key * 0.035, s * 0.5, 0, TAU); g.fill(); } } g.restore(); }, x, y, L + 4); }
    const sh = g.createRadialGradient(S * 0.3, S * 0.3, 0, S * 0.3, S * 0.3, S); sh.addColorStop(0, 'rgba(255,250,200,.06)'); sh.addColorStop(1, 'rgba(0,20,10,.08)'); g.fillStyle = sh; g.fillRect(0, 0, S, S); return cv; }
  /* an island leaf: one great leaf painted over its disc (midrib along it, veins, a pool of rain in the middle, wet highlights) */
  function paintLeaf(key, r, seed, ang) { const S = Math.ceil((r * 2 + 3) * key), cv = mkc(S, S), g = cv.getContext('2d'), R = rnd(seed), c0 = S / 2, L = (r + 1.4) * key, w = (r + 0.9) * key * 0.82;
    g.translate(c0, c0); g.rotate(ang);
    const outline = () => { g.beginPath(); g.moveTo(-L, 0); g.bezierCurveTo(-L * 0.6, -w * 1.05, L * 0.5, -w * 1.1, L, 0); g.bezierCurveTo(L * 0.5, w * 1.1, -L * 0.6, w * 1.05, -L, 0); };
    outline(); const gr = g.createRadialGradient(-L * 0.25, -w * 0.3, key, 0, 0, L); gr.addColorStop(0, '#7ACF6A'); gr.addColorStop(0.55, '#4A9E52'); gr.addColorStop(1, '#2A6A3C'); g.fillStyle = gr; g.fill();
    g.save(); g.clip();
    // light through the veins: lateral veins, then the tertiary net
    for (let i = -14; i <= 14; i++) { if (!i) continue; const x0 = i * L / 15, s = i > 0 ? 1 : -1; for (const sd of [-1, 1]) { g.strokeStyle = 'rgba(210,255,170,.32)'; g.lineWidth = Math.max(0.8, key * 0.06); g.beginPath(); g.moveTo(x0, 0); g.quadraticCurveTo(x0 + s * key * 0.6 + L * 0.06, sd * w * 0.5, x0 + L * 0.16, sd * w * 1.05); g.stroke(); g.strokeStyle = 'rgba(20,60,30,.3)'; g.lineWidth = Math.max(0.5, key * 0.02); g.stroke(); } }
    for (let i = 0; i < 260; i++) { const x = (R() - 0.5) * 2 * L, y = (R() - 0.5) * 2 * w; g.strokeStyle = 'rgba(200,255,170,.08)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * key * 0.5, y + (R() - 0.5) * key * 0.5); g.stroke(); }
    // the pool of rain in the middle (turquoise, a reflection of the sky, a ring at its rim) and drops along the midrib
    { const px0 = L * 0.05, rx = L * 0.38, ry = w * 0.4; const pg = g.createRadialGradient(px0 - rx * 0.3, -ry * 0.3, 0, px0, 0, rx); pg.addColorStop(0, 'rgba(190,255,245,.75)'); pg.addColorStop(0.6, 'rgba(60,200,190,.6)'); pg.addColorStop(1, 'rgba(40,150,130,.0)'); g.fillStyle = pg; ellP(g, px0, 0, rx, ry); g.fill();
      g.strokeStyle = 'rgba(230,255,250,.45)'; g.lineWidth = Math.max(1, key * 0.04); ellP(g, px0, 0, rx * 0.85, ry * 0.8); g.stroke(); g.fillStyle = 'rgba(255,255,255,.45)'; ellP(g, px0 - rx * 0.4, -ry * 0.35, rx * 0.22, ry * 0.12, -0.3); g.fill(); }
    for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * 1.8 * L, y = (R() - 0.5) * 1.6 * w, rr = key * (0.05 + R() * 0.07); g.fillStyle = 'rgba(10,40,30,.3)'; ellP(g, x + rr * 0.3, y + rr * 0.4, rr, rr * 0.8); g.fill(); g.fillStyle = 'rgba(200,255,250,.55)'; ellP(g, x, y, rr, rr * 0.8); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; ellP(g, x - rr * 0.35, y - rr * 0.35, rr * 0.3, rr * 0.22); g.fill(); }
    g.restore();
    // the midrib (raised, pale), the rim (a wet highlight on the upper edge, a dark lower edge)
    g.strokeStyle = 'rgba(30,70,40,.5)'; g.lineWidth = key * 0.3; g.beginPath(); g.moveTo(-L * 0.98, 0); g.quadraticCurveTo(0, key * 0.15, L * 0.95, 0); g.stroke(); g.strokeStyle = '#B8E89A'; g.lineWidth = key * 0.16; g.stroke(); g.strokeStyle = 'rgba(255,255,230,.5)'; g.lineWidth = key * 0.05; g.stroke();
    outline(); g.strokeStyle = 'rgba(10,40,20,.75)'; g.lineWidth = Math.max(1, key * 0.06); g.stroke(); g.save(); g.clip(); g.strokeStyle = 'rgba(230,255,220,.5)'; g.lineWidth = key * 0.08; g.translate(key * 0.06, key * 0.08); outline(); g.stroke(); g.restore();
    return cv; }
  /* the Heart Orchid's bed: blush petal radiating from its heart (under the GPU flower; between its petals it shows) */
  function paintPetal(key, r) { const S = Math.ceil((r * 2 + 2) * key), cv = mkc(S, S), g = cv.getContext('2d'), c0 = S / 2, R = rnd(99);
    const gr = g.createRadialGradient(c0, c0, 0, c0, c0, r * key); gr.addColorStop(0, '#FFE4EE'); gr.addColorStop(0.5, '#FFC4DA'); gr.addColorStop(1, '#F08AB4'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 140; i++) { const a = R() * TAU, r0 = key * (0.5 + R() * 1.2), r1 = r * key * (0.7 + R() * 0.4); g.strokeStyle = R() < 0.6 ? 'rgba(220,70,140,.18)' : 'rgba(255,255,255,.22)'; g.lineWidth = Math.max(0.5, key * 0.025); g.beginPath(); g.moveTo(c0 + Math.cos(a) * r0, c0 + Math.sin(a) * r0); g.quadraticCurveTo(c0 + Math.cos(a + 0.05) * (r0 + r1) / 2, c0 + Math.sin(a + 0.05) * (r0 + r1) / 2, c0 + Math.cos(a) * r1, c0 + Math.sin(a) * r1); g.stroke(); }
    return cv; }
  function strips(ppt) { const key = Math.max(8, Math.round(ppt)); if (STRIP.key === key) return STRIP; const t0 = nowMs(); dropStrips();
    const Lw = key * 8, Lh = key / 2;
    for (let i = 0; i < 16; i++) { const h = mkc(Lw, Lh), g = h.getContext('2d'); paintBark(g, Lw, Lh, i + 1); STRIP.h.push(h);
      const v = mkc(Lh, Lw), gv = v.getContext('2d'); gv.translate(Lh, 0); gv.rotate(PI / 2); gv.drawImage(h, 0, 0); STRIP.v.push(v); }
    STRIP.fern = paintFern(key); STRIP.key = key; STATS.strips++; STATS.stripMs = (STATS.stripMs || 0) + nowMs() - t0; return STRIP; }
  function dropStrips() { for (const n of ['h', 'v']) { for (const cv of STRIP[n]) cv.width = cv.height = 1; STRIP[n] = []; } for (const cv of STRIP.leaf) if (cv && cv.cv) cv.cv.width = cv.cv.height = 1; STRIP.leaf = []; for (const n of ['fern', 'petal']) { if (STRIP[n]) { if (STRIP[n].cv) STRIP[n].cv.width = STRIP[n].cv.height = 1; else STRIP[n].width = STRIP[n].height = 1; } STRIP[n] = null; } STRIP.key = 0; }
  /* the regions of the map (game tile coordinates): set by attach from the stage's own marks */
  let REG = null;
  const DIRC = new Map();
  function fibreDir(x, y, isGap) { const k = y * 4096 + x; let d = DIRC.get(k); if (d != null) return d;
    if (REG && REG.lag) { const dx = x + 0.5 - REG.lag.x, dy = y + 0.5 - REG.lag.y, r = Math.hypot(dx, dy); if (r > REG.lag.r0 - 1 && r < REG.lag.r1 + 1.5) { d = Math.abs(dx) > Math.abs(dy) ? 1 : 0; DIRC.set(k, d); return d; } }   // (round the lagoon the fibres follow the ring)
    let rh = 1, rv = 1; for (let i = 1; i < 7 && !isGap(x + i, y); i++) rh++; for (let i = 1; i < 7 && !isGap(x - i, y); i++) rh++; for (let i = 1; i < 7 && !isGap(x, y + i); i++) rv++; for (let i = 1; i < 7 && !isGap(x, y - i); i++) rv++;
    d = rv > rh + 1 ? 1 : 0; DIRC.set(k, d); return d; }   // (0: east-west, 1: north-south)
  function regionOf(x, y) { if (!REG) return 'wood'; const cx = x + 0.5, cy = y + 0.5;
    if (REG.orchid && Math.hypot(cx - REG.orchid.x, cy - REG.orchid.y) <= REG.orchid.r) return 'petal';
    for (const L of REG.leaves) if (Math.hypot(cx - L.x, cy - L.y) <= L.r + 0.6) return 'leaf';
    for (const b of REG.boxes) if (cx >= b.x0 && cx <= b.x1 && cy >= b.y0 && cy <= b.y1) return b.k;
    return 'wood'; }
  function floorFn(c, X, Y, T, h, h2, x, y, lw, gN, gS, gW, gE, isWall, isGap) {
    const S = strips(T * kOf(c)), key = S.key, reg = regionOf(x, y), Lh = T / 2; c.save(); c.imageSmoothingEnabled = true;
    // (the island leaves and the petal bed are one picture each, painted at a fraction of the floor's sharpness: they are soft, and
    //  whole they would be large on a 3x screen)
    if (reg === 'leaf') { const L = REG.leaves.find(l => Math.hypot(x + 0.5 - l.x, y + 0.5 - l.y) <= l.r + 0.6), kk = Math.max(8, Math.round(key * 0.6)); let P = STRIP.leaf[L.i]; if (!P) { const cv = paintLeaf(kk, L.r, 300 + L.i * 7, L.ang); P = STRIP.leaf[L.i] = { cv, k: kk, ox: L.x - cv.width / kk / 2, oy: L.y - cv.height / kk / 2 }; }
      c.drawImage(P.cv, (x - P.ox) * P.k, (y - P.oy) * P.k, P.k, P.k, X, Y, T + 0.4, T + 0.4); }
    else if (reg === 'petal') { const O = REG.orchid, kk = Math.max(8, Math.round(key * 0.35)); if (!STRIP.petal) { const cv = paintPetal(kk, O.r); STRIP.petal = { cv, k: kk, ox: O.x - cv.width / kk / 2, oy: O.y - cv.height / kk / 2 }; } const P = STRIP.petal; c.drawImage(P.cv, (x - P.ox) * P.k, (y - P.oy) * P.k, P.k, P.k, X, Y, T + 0.4, T + 0.4); }
    else if (reg === 'fern') { const ax = ((x % 4) + 4) % 4, ay = ((y % 4) + 4) % 4; c.drawImage(S.fern, ax * key, ay * key, key, key, X, Y, T + 0.4, T + 0.4); }
    else { const dir = reg === 'trunk' || reg === 'vine' || reg === 'causeway' ? 1 : reg === 'bough' || reg === 'stalk' ? 0 : fibreDir(x, y, isGap);
      for (let i = 0; i < 2; i++) { if (dir === 0) { const ri = y * 2 + i, lane = (ri * 7 + (ri >> 3) * 3) & 15, sh = Math.floor(hash(ri, 0, 9) * 8), ax = ((x + sh) % 8 + 8) % 8; c.drawImage(S.h[lane], ax * key, 0, key, key / 2, X, Y + i * Lh, T + 0.4, Lh + 0.4); }
        else { const ci = x * 2 + i, lane = (ci * 7 + (ci >> 3) * 3) & 15, sh = Math.floor(hash(ci, 1, 9) * 8), ay = ((y + sh) % 8 + 8) % 8; c.drawImage(S.v[lane], 0, ay * key, key / 2, key, X + i * Lh, Y, Lh + 0.4, T + 0.4); } }
      // the living green: the vine's and the leaf causeway's sap-green, the stalks' green-gold
      if (reg === 'vine' || reg === 'causeway' || reg === 'stalk') { c.fillStyle = reg === 'causeway' ? 'rgba(80,170,80,.55)' : reg === 'stalk' ? 'rgba(110,160,60,.45)' : 'rgba(70,130,60,.4)'; c.fillRect(X, Y, T + 0.4, T + 0.4); }
      // a patch of moss or a small flower now and then, a wet streak (quiet in the middle of the walk)
      const r1 = hash(x, y, 21); if (r1 < 0.2) { const mx = X + T * hash(x, y, 22), my = Y + T * hash(x, y, 23), mr = T * (0.25 + r1); const gr = c.createRadialGradient(mx, my, 0, mx, my, mr); gr.addColorStop(0, 'rgba(120,190,80,.45)'); gr.addColorStop(1, 'rgba(90,160,60,0)'); c.fillStyle = gr; c.fillRect(mx - mr, my - mr, mr * 2, mr * 2); }
      if (r1 > 0.93) { const fx = X + T * (0.2 + hash(x, y, 24) * 0.6), fy = Y + T * (0.2 + hash(x, y, 25) * 0.6), col = r1 > 0.98 ? C.FUCHSIA : r1 > 0.955 ? C.BLUSH : C.WHITE; c.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; ellP(c, fx + Math.cos(a) * T * 0.045, fy + Math.sin(a) * T * 0.045, T * 0.04, T * 0.026, a); c.fill(); } c.fillStyle = C.HONEY_HI; ellP(c, fx, fy, T * 0.02, T * 0.02); c.fill(); }
      if (hash(x, y, 26) < 0.18) { c.fillStyle = 'rgba(230,255,250,.14)'; ellP(c, X + T * hash(x, y, 27), Y + T * hash(x, y, 28), T * 0.18, T * 0.025, dir ? PI / 2 : 0); c.fill(); } }
    // dapples of sun through the crowns (from a field fixed to the world: soft warm pools, never a hard edge across a tile)
    if (reg !== 'petal') for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const gx = Math.floor((x + i * 2.2) / 2.2), gy = Math.floor((y + j * 2.2) / 2.2), hh = hash(gx, gy, 81); if (hh > 0.45) continue;
      const dx = (gx + hash(gx, gy, 82)) * 2.2, dy = (gy + hash(gx, gy, 83)) * 2.2, r = 0.55 + hh * 1.6; if (Math.abs(dx - x - 0.5) > r + 0.6 || Math.abs(dy - y - 0.5) > r + 0.6) continue;
      const cx2 = X + (dx - x) * T, cy2 = Y + (dy - y) * T, gr = c.createRadialGradient(cx2, cy2, 0, cx2, cy2, r * T); gr.addColorStop(0, 'rgba(255,236,170,.2)'); gr.addColorStop(0.5, 'rgba(255,230,160,.1)'); gr.addColorStop(1, 'rgba(255,230,160,0)'); c.fillStyle = gr; c.fillRect(X, Y, T + 0.4, T + 0.4); }
    // the edges: moss cushions along every drop (fern fronds on the shelf, a wet green rim on the leaves)
    if (reg !== 'petal') { const mossEdge = (x0, y0, x1, y1, nx, ny) => { const n = 4, gr = c.createLinearGradient(x0, y0, x0 - nx * T * 0.22, y0 - ny * T * 0.22); gr.addColorStop(0, reg === 'leaf' ? 'rgba(30,90,40,.6)' : 'rgba(80,140,56,.8)'); gr.addColorStop(1, 'rgba(80,140,56,0)'); c.fillStyle = gr;
        c.beginPath(); c.moveTo(x0, y0); for (let i = 0; i <= n; i++) { const u = i / n, bx = lerp(x0, x1, u), by = lerp(y0, y1, u), b = T * (0.12 + 0.1 * hash(x * 7 + i, y * 5, 41)); c.lineTo(bx - nx * b, by - ny * b); } c.lineTo(x1, y1); c.closePath(); c.fill();
        if (reg !== 'leaf') { c.fillStyle = 'rgba(160,220,110,.35)'; for (let i = 0; i < 3; i++) { const u = (i + hash(x, y, 50 + i)) / 3; ellP(c, lerp(x0, x1, u) - nx * T * 0.06, lerp(y0, y1, u) - ny * T * 0.06, T * 0.09, T * 0.05); c.fill(); } } };
      if (gN) mossEdge(X, Y, X + T, Y, 0, -1); if (gS) mossEdge(X, Y + T, X + T, Y + T, 0, 1); if (gW) mossEdge(X, Y, X, Y + T, -1, 0); if (gE) mossEdge(X + T, Y, X + T, Y + T, 1, 0); }
    c.restore(); }
  /* the root's side under a rim: bark ridges running down, a moss lip, moss hanging in beards, roots trailing */
  function cliffTint(c, x, y, X, Y, T) { const H = T * 0.62, reg = regionOf(x, y);
    if (reg === 'petal' || reg === 'leaf') { c.save(); c.beginPath(); c.rect(X - 0.5, Y, T + 1, H * 1.3); c.clip(); c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, Y, 0, Y + H * 1.2);
      if (reg === 'petal') { g.addColorStop(0, '#FFD0E2'); g.addColorStop(0.25, '#F09ABE'); g.addColorStop(1, 'rgba(160,60,110,.2)'); } else { g.addColorStop(0, '#3E8A44'); g.addColorStop(0.2, '#1E5A2E'); g.addColorStop(0.5, 'rgba(10,40,24,.5)'); g.addColorStop(1, 'rgba(10,40,24,0)'); }
      c.fillStyle = g; c.fillRect(X - 0.5, Y, T + 1, H * 1.3); c.restore(); return; }
    c.save(); c.beginPath(); c.rect(X - 0.5, Y, T + 1, H * 1.3); c.clip(); c.globalCompositeOperation = 'source-atop';
    let cx = X; const R = rnd(x * 131 + y * 71 + 3); while (cx < X + T) { const w = T * (0.16 + R() * 0.18), g = c.createLinearGradient(cx, 0, cx + w, 0), top = mix('#8A7458', '#6E5A44', R()); g.addColorStop(0, top); g.addColorStop(0.4, mix(top, '#4A3A2A', 0.35)); g.addColorStop(1, '#2A1E14'); c.fillStyle = g; c.fillRect(cx, Y, w + 0.5, H * 1.3);
      c.fillStyle = 'rgba(20,12,6,.45)'; c.fillRect(cx, Y, Math.max(1, T * 0.02), H * 1.3); cx += w; }
    const vg2 = c.createLinearGradient(0, Y, 0, Y + H * 1.2); vg2.addColorStop(0, 'rgba(110,170,70,.85)'); vg2.addColorStop(0.18, 'rgba(90,150,60,.25)'); vg2.addColorStop(0.3, 'rgba(0,0,0,0)'); vg2.addColorStop(1, 'rgba(4,30,30,.5)'); c.fillStyle = vg2; c.fillRect(X, Y, T, H * 1.3);
    c.globalCompositeOperation = 'source-over'; c.restore();
    // moss beards hanging below the lip
    c.save(); for (let i = 0; i < 3; i++) { if (hash(x, y, 60 + i) > 0.55) continue; const bx = X + T * (0.15 + i * 0.32 + hash(x, y, 63 + i) * 0.1), L = T * (0.35 + hash(x, y, 66 + i) * 0.5); const g = c.createLinearGradient(0, Y, 0, Y + L); g.addColorStop(0, 'rgba(110,170,70,.85)'); g.addColorStop(1, 'rgba(110,170,70,0)'); c.fillStyle = g;
      c.beginPath(); c.moveTo(bx - T * 0.07, Y); c.quadraticCurveTo(bx - T * 0.04, Y + L * 0.6, bx, Y + L); c.quadraticCurveTo(bx + T * 0.04, Y + L * 0.6, bx + T * 0.07, Y); c.closePath(); c.fill(); } c.restore(); }
  function wallFn(c, X, Y, T, H, h, x, lw, B) { const g = c.createLinearGradient(0, Y, 0, Y + H); g.addColorStop(0, '#7AB45A'); g.addColorStop(0.15, '#8A7458'); g.addColorStop(1, '#2A1E14'); c.fillStyle = g; c.fillRect(X, Y, T + 0.5, H);
    const R = rnd(x * 97 + 5); let cx = X; while (cx < X + T) { c.fillStyle = 'rgba(20,12,6,.4)'; c.fillRect(cx, Y, Math.max(1, T * 0.02), H); c.fillStyle = 'rgba(255,240,210,.08)'; c.fillRect(cx + T * 0.03, Y, Math.max(1, T * 0.03), H); cx += T * (0.18 + R() * 0.18); }
    if (h < 0.4) { c.fillStyle = 'rgba(110,170,70,.6)'; ellP(c, X + T * (0.3 + h), Y + H * 0.2, T * 0.18, H * 0.12); c.fill(); } }
  /* the branches that open at 200: twined living wood, paired flowers */
  function bridgeFn(c, x, y, X, Y, T, isGap) { const S = strips(T * kOf(c)), key = S.key, Lh = T / 2, horiz = isGap(x, y - 1) || isGap(x, y + 1); c.save(); c.imageSmoothingEnabled = true;
    for (let i = 0; i < 2; i++) { if (!horiz) { const ci = x * 2 + i, lane = (ci * 5 + 3) & 15, ay = ((y + (ci & 7)) % 8 + 8) % 8; c.drawImage(S.v[lane], 0, ay * key, key / 2, key, X + i * Lh, Y, Lh + 0.4, T + 0.4); } else { const ri = y * 2 + i, lane = (ri * 5 + 3) & 15, ax = ((x + (ri & 7)) % 8 + 8) % 8; c.drawImage(S.h[lane], ax * key, 0, key, key / 2, X, Y + i * Lh, T + 0.4, Lh + 0.4); } }
    c.strokeStyle = 'rgba(90,150,60,.75)'; c.lineWidth = Math.max(1, T * 0.06); c.beginPath(); for (let i = 0; i <= 8; i++) { const u = i / 8, w = Math.sin(u * TAU + (horiz ? x : y)) * T * 0.3; if (horiz) { if (i) c.lineTo(X + u * T, Y + T / 2 + w); else c.moveTo(X, Y + T / 2 + w); } else { if (i) c.lineTo(X + T / 2 + w, Y + u * T); else c.moveTo(X + T / 2 + w, Y); } } c.stroke();
    if ((x + y) % 2 === 0) for (const [k, col] of [[-1, C.BLUSH], [1, C.WHITE]]) { const fx = X + T * (horiz ? 0.5 + k * 0.12 : 0.5 + k * 0.32), fy = Y + T * (horiz ? 0.5 + k * 0.32 : 0.5 + k * 0.12); c.fillStyle = col; for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; ellP(c, fx + Math.cos(a) * T * 0.06, fy + Math.sin(a) * T * 0.06, T * 0.055, T * 0.035, a); c.fill(); } c.fillStyle = C.HONEY_HI; ellP(c, fx, fy, T * 0.025, T * 0.025); c.fill(); }
    c.restore(); }

  /* ======================= the hooks: the land, the stage, the loading screen, the dungeon's close ======================= */
  const OLD = {};
  function install() { if (typeof BIOMES === 'undefined' || !BIOMES.r13love || BIOMES.r13love.__r13ls) return; const B = BIOMES.r13love; B.__r13ls = 1; OLD.gap = B.gap; OLD.floorFn = B.floorFn; OLD.wallFn = B.wallFn; OLD.cliffTint = B.cliffTint; OLD.bridgeFn = B.bridgeFn;
    const def = (k, fn) => { try { Object.defineProperty(B, k, { configurable: true, enumerable: true, get: () => (off() ? OLD[k] : fn), set: v => { OLD[k] = v; } }); } catch (e) { B[k] = fn; } };
    def('gap', 'r13evermore'); def('floorFn', floorFn); def('wallFn', wallFn); def('cliffTint', cliffTint); def('bridgeFn', bridgeFn);
    if (HAS_W) { window.GAP_EXT = window.GAP_EXT || {}; window.GAP_EXT.r13evermore = { base: '#1FA8AE',
      paint(c, S, R) { c.fillStyle = '#24A6A4'; c.fillRect(0, 0, S, S); c.strokeStyle = 'rgba(200,255,240,.22)'; c.lineWidth = 1.2; for (let i = 0; i < 20; i++) { const x = R() * S, y = R() * S, r = 4 + R() * 9; c.beginPath(); c.moveTo(x - r, y); c.quadraticCurveTo(x, y - r * 0.6, x + r, y + r * 0.2); c.stroke(); } },
      back(c, o) { try { const t0 = nowMs(); skyBack(c, o); const t1 = nowMs(); backForest(c); STATS.skyT = (STATS.skyT || 0) * 0.95 + (t1 - t0) * 0.05; STATS.backT = (STATS.backT || 0) * 0.95 + (nowMs() - t1) * 0.05; } catch (e) { if (typeof console !== 'undefined') console.warn('R13_LOVE_SCENE lagoon', e); c.fillStyle = '#1FA8AE'; c.fillRect(0, 0, o.W, o.H); } } }; } }
  install();
  /* the waterfall's two ends: where the line from the launch orchid to the shelf's well first leaves the root and last meets the shelf */
  function fallEnds(X, a, b) { const M = X.M, TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, gap = (x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return tx < 0 || ty < 0 || tx >= M.MW || ty >= M.MH || M.G[ty * M.MW + tx] === TG; };
    const L = Math.hypot(b.x - a.x, b.y - a.y), at = u => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) }); let u0 = 0, u1 = 1;
    for (let d = 0; d < L; d += 0.2) if (gap(at(d / L).x, at(d / L).y)) { u0 = d / L; break; }
    for (let d = 0; d < L; d += 0.2) if (gap(at(1 - d / L).x, at(1 - d / L).y)) { u1 = 1 - d / L; break; }
    return { a: at(Math.max(0, u0 - 0.2 / L)), b: at(Math.min(1, u1 + 0.6 / L)) }; }
  /* a stage of Love begins: its forest laid out from its map; returns the stage's painter. o: { F (the stage's map: LOVE), surfAt, orchid,
     amber, pads, start, wells: [[a, b], ...] } (marks in game coordinates) */
  function attach(X, o) { if (off()) return null; install(); DIRC.clear();
    try { const F = o.F || {}, k = 1, lag = F.lagoon ? { x: F.lagoon.x + k, y: F.lagoon.y + k } : o.orchid;
      REG = { lag: lag ? { x: lag.x, y: lag.y, r0: 13.6, r1: 17.2 } : null, orchid: lag ? { x: lag.x, y: lag.y, r: 5.9 } : null,
        leaves: [{ x: 33.5 + k, y: 8.5 + k, r: 4.4, i: 0, ang: 0.35 }, { x: 45 + k, y: 9.5 + k, r: 4.6, i: 1, ang: -0.5 }],
        boxes: [{ k: 'fern', x0: 3 + k, x1: 25 + k, y0: 3 + k, y1: 13 + k }, { k: 'causeway', x0: 3 + k, x1: 10 + k, y0: 13 + k, y1: 18 + k }, { k: 'trunk', x0: 2 + k, x1: 10 + k, y0: 18 + k, y1: 26 + k }, { k: 'vine', x0: 2 + k, x1: 10 + k, y0: 26 + k, y1: 34 + k },
          { k: 'stalk', x0: 25 + k, x1: 50 + k, y0: 5 + k, y1: 13 + k }, { k: 'bough', x0: 49 + k, x1: 74 + k, y0: 0 + k, y1: 20 + k }] };
      const orchid = lag ? { x: lag.x, y: lag.y } : null, amber = o.amber ? { x: o.amber.x, y: o.amber.y } : null, wa = o.wells && o.wells[0];
      LIVE = { X, orchid, amber, amberRot: amber ? Math.round((o.surfAt(amber.x, amber.y) || 0) / (PI / 2)) * PI / 2 : 0, canopyY: 18, L: null,
        fall: wa ? fallEnds(X, wa[0], wa[1]) : null,
        guide: o.start ? { x0: o.start.x + 1.5, y0: o.start.y - 1.2, x1: o.start.x + 9, y1: o.start.y - 4.8 } : null };
      LIVE.L = layout(X, { surfAt: o.surfAt, pads: o.pads, orchid, amber, start: o.start });
      if (typeof R13_LOVE_CITY !== 'undefined' && R13_LOVE_CITY) { try { R13_LOVE_CITY.attach(X, o); } catch (e) { if (typeof console !== 'undefined') console.warn('R13_LOVE_CITY attach', e); } }   // (R13 Love city: the folded forest's layout)
    } catch (e) { if (typeof console !== 'undefined') console.warn('R13_LOVE_SCENE attach', e); LIVE = null; return null; }
    return { drawGround: c => { try { drawGround(c); } catch (e) { failed(); if (!STATS.err && typeof console !== 'undefined') console.warn('R13_LOVE_SCENE ground', e); STATS.err = String(e); } }, drawOrchid: (c, t, open) => { try { return drawOrchid(c, t, open); } catch (e) { failed(); return false; } }, drawAmber: (c, t) => { try { return drawAmber(c, t); } catch (e) { failed(); return false; } } }; }
  /* the loading screen: the pictures the first minute shows, at the screen's sharpness */
  function preload(Pp) { if (off() || !LIVE) return []; const jobs = []; let ppt = 0; try { ppt = Pp.Tz() * kOf(Pp.c); } catch (e) { ppt = 48; }
    jobs.push(() => { const k = kOf(Pp.c); skyPics(Math.max(0.5, k * 0.5)); }, () => strips(ppt));
    for (const n of ['orchid', 'amberS', 'leaf0', 'leaf1', 'fern0', 'fern1', 'vine0', 'vine1', 'lantern', 'fungi', 'brom', 'spray0', 'spray1', 'amber']) jobs.push(() => { try { pic(n, ppt); } catch (e) {} });
    if (typeof R13_LOVE_CITY !== 'undefined' && R13_LOVE_CITY) { try { for (const j of R13_LOVE_CITY.preload(Pp, Math.max(0.5, kOf(Pp.c) * 0.5))) jobs.push(j); } catch (e) {} }   // (R13 Love city)
    return jobs; }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.rlyeh; if (Rf && !Rf.__r13ls) { Rf.__r13ls = 1; const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { if (Pp && Pp.F && Pp.F.biome === 'r13love') b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ } }
  hookRift();
  function release() { for (const [, p] of PIC) if (p && p.cv) p.cv.width = p.cv.height = 1; PIC.clear(); for (const k in HAVE) delete HAVE[k]; for (const k in WANT) delete WANT[k];
    dropStrips(); for (const n of ['deep', 'caus', 'surf', 'crown']) { if (SKY[n]) SKY[n].width = SKY[n].height = 1; SKY[n] = null; } SKY.key = ''; if (SBUF) { SBUF.width = SBUF.height = 1; SBUF = null; }
    for (const k in MODELS) { const G = MODELS[k]; if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const p in G.MESH) if (G.MESH[p]) GLM.free(G.MESH[p]); G.MESH = null; }
    if (typeof R13_LOVE_CITY !== 'undefined' && R13_LOVE_CITY) { try { R13_LOVE_CITY.release(); } catch (e) {} }   // (R13 Love city: its pictures)
    LIVE = null; REG = null; DIRC.clear(); STATS.released++; }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__r13lsRel) { const c0 = GD.create; GD.__r13lsRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { if (LIVE) release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  /* (tests) one model rendered afresh, timed: { ms, w, h, gl } */
  function timeBake(name, ppt) { const t0 = nowMs(); let p = null; try { p = glBase() && DEF[name] ? glPic(name, ppt) : null; } catch (e) { p = null; } const ms = nowMs() - t0; const r = { ms: +ms.toFixed(1), w: p ? p.cv.width : 0, h: p ? p.cv.height : 0, gl: !!p }; if (p) p.cv.width = p.cv.height = 1; return r; }
  /* (tests) a model's picture as a data URL (a studio sheet) */
  function picURL(name, ppt) { const p = pic(name, ppt); return p ? p.cv.toDataURL('image/png') : null; }
  /* (R13 Love city) the kit the folded forest (20zzm5c) builds with: the sheet and stem makers, the GPU picture, the light, the helpers */
  const kit = { TAU, PI, C, LT, GY, ZK, CW, cl, lerp, ease, hx, rgba, mix, hash, rnd, mkc, kOf, ellP, glow, glowS, win, off, lowFx, calm, nowMs, playing, glBase, glPending, failed,
    vadd, vsub, vmul, vdot, vlen, vnrm, vcross, M3, mv, rotZ, I3, upLathe, N, sheet, roundHW, leafHW, stem, bez, blossom, model, glPic, ids: { BARK, VINE, STEM, LEAF, FROND, MOSS, BLUSH, WHITE, LIP, CALLUS, BRACT, LAMP, POLLEN, WATER } };
  return { attach, preload, release, install, DEF, kit, timeBake, picURL, get stats() { return Object.assign({ live: !!LIVE, gl: glBase(), pics: PIC.size }, STATS); }, get live() { return LIVE; } };
})();
if (typeof window !== 'undefined') window.R13_LOVE_SCENE = R13_LOVE_SCENE;
