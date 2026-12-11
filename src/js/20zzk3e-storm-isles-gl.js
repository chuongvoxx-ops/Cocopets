/* ---------- v488 WV: STORM_ISLES_GL: the Storm Belfry's islands at their levels and its traversal devices, on the GPU ----------
   Rift 12's Thunder dungeon (stage 6, biome 'cathstorm') is a floor of separate islands over the storm abyss at three LEVELS (low /
   mid / high), joined by zip lines and storm launchers (the gameplay, the islands and the devices' state are CATH_ISLES, 20zzk3d).
   This file is only their LOOK, read from CATH_ISLES.cur() every frame; it changes nothing in the game.
   HEIGHT, the cheap believable way (no island is moved on the screen: everything standing on an island is drawn as before):
     - a CLIFF hangs under every island's southern edge, as deep as its level (low 1.5, mid 3.3, high 5.4 tiles under the rim's own
       arcade): wet slate in strata, buttress columns lit from the left, a copper seam under the lip, the floor's gold circuit traces
       running on down the face, an underside of hanging spires fading into the storm (WV-FX 1111). A face stops where a nearer
       island (or a bridge) stands in front of it, so a high island's cliff goes down BEHIND a low one in front.
     - its SHADOW on the abyss far below: the island's outline, blurred, cast down and to the right by its height (WV-FX 1110, laid
       on open abyss only: never on a floor);
     - HAZE: the storm's mist lies over the low islands (and faintly over the middle ones) in slow drifting wisps (WV-FX 1110 again,
       feathered out before each island's rim).
   THE DEVICES (CATH_ISLES.devs):
     - ZIP LINE: a station at each end on the island's rim: a slate plinth inlaid with live gold, a tapering slate pylon in copper
       bands with a gold seam up its face, a gunmetal head with a brass pulley wheel (turning while the trolley runs), and on top a
       copper LIGHTNING-ROD mast through a coil to a brass ball, small arcs crackling at its tip. The sagging copper cable (twisted
       strands) between the two pulleys; one brass trolley (two wheels on the cable, a gunmetal frame, a brass motor, a hanger and
       a T grip). Riding: the pet hangs from the grip (the engine draws the pet lifted by me.z; the grip swings with the ride's
       sway); downhill, sparks stream off the wheels and fall into the storm; fast, streaks of wind pass; a pulse of light runs
       down the cable with the trolley; a motor run (uphill, or the empty trolley motoring to a caller) glows and crackles.
       A boarding ring of gold at each end, filling with the pet's boarding channel.
     - STORM LAUNCHER: a raised slate pad with a copper coil spiral, a low copper spring under a brass bolt plate, four copper
       prongs: while it charges the coil compresses, a spiral of current winds in faster and brighter, arcs leap from the prongs;
       the launch is a burst of current and a ring; in flight a tall electric arc trail follows the pet (high above its shadow);
       the far pad shows target rings and flashes as it lands. While a pad charges, the arc it will fly is drawn faintly.
   GPU: everything above through CATH_PROPS's queues (ONE onGround + ONE onOver fn; no pass of my own): the wash, the cliffs, the pads,
   the station bases (and a station's tower while the pet is in front of it) in the ground pass; the towers the pet is behind, the
   cables, trolleys, sparks, trails and bursts in the over pass (a tower is drawn in the pass that puts it right against the pet).
   WV-FX 1110..1113 (20k6h) + the painter's own glow / beam / ring / star / sshadow, YE-FX 571 (a bolt), YM-FX 595 (a burst of current).
   PLAIN 2D (no WebGL, a software rasteriser, __CATHP_GL = 0, the Cathedral kit off): CATH_ISLES.art = { ground, drawEnd, over }:
   the same pictures drawn simply (stations and pads in depth order with the pet through drawEnd).
   lowFx: fewer sparks, no wind streaks, fewer cable segments, no trail bolts. Reduced motion: no tip arcs or streaks, few sparks,
   the haze and the coil held still-ish (the rides themselves are WC's and still run).
   Nothing is kept between stages but the last floor's baked cliffs / wash (JS arrays), dropped as soon as a frame finds no islands.
   window.__WV = 0 turns all of it off (nothing of this file is drawn); __WV_GL = 0 the GPU part only (the plain 2D then).
   v490 WV: ALL THREE DUNGEONS are islands now (CATH_ISLES: the Radiant Nave, the Eclipsed Crypt, the Storm Belfry): every piece above
   is drawn in its land's matter and light (PALS: WV-FX 1111 / 1112 take the land's index; the 2D swaps its colours): the Nave's white
   marble, rose gold, pale gold and pearl under pink light and a rose mist; the Crypt's obsidian, violet silver, silver and black lacquer
   under violet light and an ink-violet mist. THE ZOOMING MACHINE (the Crypt): a gate ring standing on its edge at each end (obsidian, two
   violet-silver trims, glowing runes, a membrane of energy that stirs, quickens when the pet stands ready in it, flashes as it shoots and
   lands; a violet boarding ring under it), the rail between them ONE strip of violet energy (WV-FX 1116: two bright walls, chevrons
   running the way it last shot) with its shadow far below; riding it: a streak along the rail behind the pet, afterimages, zaps, and
   the pet drawn stretched along its way (the engine's me.hopSq, set back when the ride ends). THE BOARDING LEAPS (JB's me.jump 'leap',
   and a ride's own leaping phases): a short ribbon of the land's light under the leaping pet, a puff of light where it takes off. */
var STORM_ISLES_GL = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const off = () => HAS_W && (window.__WV === 0);
  const CP = () => (typeof CATH_PROPS !== 'undefined' && CATH_PROPS ? CATH_PROPS : null);
  const CI = () => (typeof CATH_ISLES !== 'undefined' && CATH_ISLES ? CATH_ISLES : null);
  const lowFx = () => { const P = CP(); if (P && P.lowFx) return P.lowFx(); try { return !!(typeof st !== 'undefined' && st && st.lowFx); } catch (e) { return false; } };
  const still = () => { const P = CP(); if (P && P.stillFx) return P.stillFx(); try { return !!(typeof reduceMotion !== 'undefined' && reduceMotion); } catch (e) { return false; } };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hh = (a, b, s) => { let n = (a * 374761393 + b * 668265263 + (s | 0) * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const TG = () => (typeof T_GAP !== 'undefined' ? T_GAP : 2), TB = () => (typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : 5), TSo = () => (typeof T_SOLID !== 'undefined' ? T_SOLID : 0);
  const STATS = { frames: 0, wash: 0, cliffs: 0, parts: 0, light: 0, sparks: 0, bakes: 0, bakeMs: 0, g2d: 0, o2d: 0, e2d: 0, towersG: 0, towersO: 0 };
  // the levels' cliffs: full depth under the rim's arcade (tiles), the face's top under the edge (XE's arcade is 1.25 tall)
  const DEP = [1.5, 3.3, 5.4], TOP = 1.0;
  let HAZE = '#56688A', CLHAZE = '#141C2A', GOLD = '#FFD447', GOLD_HI = '#FFF3B8', SPARK = '#FFE79A'; const WHITE = '#FFFFFF';
  /* (v490 WV) the islands of all three dungeons, each in its land's own matter and light (WV-FX 1111 / 1112 take the land's index):
     storm  the Storm Belfry: slate, copper, brass, gunmetal; electric gold light (v488)
     light  the Radiant Nave: white marble, rose gold, pale gold, pearl; pink-white light, a rose mist over the low islands
     dark   the Eclipsed Crypt: obsidian, violet silver, silver, black lacquer; violet light, an ink-violet mist (and the zooming machine) */
  const PALS = {
    storm: { i: 0, glow: '#FFD447', hi: '#FFF3B8', spark: '#FFE79A', haze: '#56688A', cl: '#141C2A', zoom: '#B48CFF', c2: null },
    light: { i: 1, glow: '#FFB3E0', hi: '#FFF0F8', spark: '#FFD8EE', haze: '#F4D2E4', cl: '#9A6A8C', zoom: '#FFB3E0',
      c2: { '#3A4250': '#E8E0E4', '#262C36': '#C8B8C2', '#5A6474': '#F6F0F2', '#1E242E': '#B8A6B2', '#C8743E': '#E8A49A', '#2A2E36': '#E6E0EA', '#D8A84E': '#F2D49A', '#E8C060': '#FFE8C0', '#7A4424': '#C88A80', '#36404E': '#F0E8EC', '#232A36': '#D8C8D2' } },
    dark: { i: 2, glow: '#B9A4FF', hi: '#ECE4FF', spark: '#CDBEFF', haze: '#3C2E6E', cl: '#0A0716', zoom: '#B48CFF',
      c2: { '#3A4250': '#1A1428', '#262C36': '#0E0A18', '#5A6474': '#2E2448', '#1E242E': '#08060E', '#C8743E': '#9C90C8', '#2A2E36': '#120E1C', '#D8A84E': '#C8C4DC', '#E8C060': '#E4E0F4', '#7A4424': '#7A6AA8', '#36404E': '#221A36', '#232A36': '#120C20' } } };
  let PL = PALS.storm, PI = 0;
  const K2 = h => (PL.c2 && PL.c2[h]) || h;
  const landOf = S => { const I = S && S.I; if (I && I.land && PALS[I.land]) return I.land; const b = S && S.X && S.X.F && S.X.F.biome; return b === 'cathlight' ? 'light' : b === 'cathdark' ? 'dark' : 'storm'; };
  function setLand(S) { const L = PALS[landOf(S)]; if (L === PL) return; PL = L; PI = L.i; HAZE = L.haze; CLHAZE = L.cl; GOLD = L.glow; GOLD_HI = L.hi; SPARK = L.spark; }
  const MT = { slate: 0, copper: 1, brass: 2, gun: 3, cable: 4, gold: 5 };

  /* ======================= the data (CATH_ISLES, WC) ======================= */
  function cur(X) { const C = CI(); if (!C || !C.cur) return null; let S = null; try { S = C.cur(X); } catch (e) { S = null; } if (!S || !S.M || !S.I || !S.devs) return null; if (X && S.X && S.X !== X) return null; return S; }
  const cablePt = (dev, u) => { const C = CI(); if (C && C.cablePt) return C.cablePt(dev, u); const a = dev.a, b = dev.b, z = lerp(a.z, b.z, u) - (dev.sag || 0.8) * 4 * u * (1 - u); return { x: lerp(a.tx, b.tx, u), y: lerp(a.ty, b.ty, u), z }; };
  const arcPt = (dev, u, from) => { const C = CI(); if (C && C.arcPt) return C.arcPt(dev, u, from); const A = from === 'b' ? dev.b : dev.a, B = from === 'b' ? dev.a : dev.b; return { x: lerp(A.x, B.x, u), y: lerp(A.y, B.y, u), z: (dev.arcH || 5) * 4 * u * (1 - u) }; };
  const zoomPt = (dev, u) => { const C = CI(); if (C && C.zoomPt) return C.zoomPt(dev, u); const a = dev.a, b = dev.b; return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: lerp(a.z || 0.9, b.z || 0.9, u) + 0.4 * 4 * u * (1 - u) }; };   // (v490 WV)
  const ride = S => { const me = S && S.X && S.X.me; return (me && me.ride) || (S && S.ride) || null; };
  const petH = me => { const sz = clamp(((me && me.r) || 0.3) - 0.2, 0.04, 0.2) / 0.1; return 1.02 * sz * 1.035; };

  /* ======================= the floor's bake: cliffs, shadow, haze (once a floor) ======================= */
  let BK = null;
  function bake(S) {
    const M = S.M, I = S.I; if (!M || !M.G || !I || !I.list) return null; if (BK && BK.I === I && BK.M === M) return BK;
    const t0 = (typeof performance !== 'undefined' ? performance.now() : 0);
    const MW = M.MW, MH = M.MH, G = M.G, N = MW * MH, tg = TG(), tb = TB(), ts = TSo(), PR = M.props;
    const lvOf = new Int8Array(N).fill(-1), isOf = new Int16Array(N).fill(-1);
    if (I.of) for (let k = 0; k < N; k++) { const i = I.of[k]; if (i >= 0 && I.list[i]) { lvOf[k] = I.list[i].level | 0; isOf[k] = i; } }
    for (const L of I.list) for (const k of (L.tiles || [])) if (lvOf[k] < 0) { lvOf[k] = L.level | 0; isOf[k] = L.id; }
    const gap = k => G[k] === tg, ground = k => G[k] !== tg && !(G[k] === ts && !(PR && PR.has && PR.has(k)));
    // the cliffs: every island tile with open abyss under it; the face runs down until the first thing that is not abyss
    const edges = [], edgeAt = new Map();
    for (let x = 0; x < MW; x++) for (let y = 0; y < MH - 1; y++) { const k = y * MW + x; if (lvOf[k] < 0 || !ground(k) || G[k] === tb || !gap(k + MW)) continue;
      let c = 0, yy = y + 1; for (; yy < MH && gap(yy * MW + x); yy++) c++; if (yy >= MH) c = 99;
      const lv = clamp(lvOf[k], 0, 2), H = Math.min(DEP[lv], c - TOP - 0.06); if (H < 0.35) continue;
      const e = { x, y, lv, is: isOf[k], H: Math.round(H * 16) / 16, D: DEP[lv] }; edges.push(e); edgeAt.set(k, e); }
    const sameNear = (x, y, is) => { if (x < 0 || x >= MW) return false; for (let d = -3; d <= 3; d++) { const yy = y + d; if (yy < 0 || yy >= MH) continue; const e = edgeAt.get(yy * MW + x); if (e && e.is === is) return true; } return false; };
    edges.sort((p, q) => p.y - q.y || p.x - q.x);
    const runs = []; let r = null;
    for (const e of edges) { if (r && e.y === r.y && e.x === r.x1 + 1 && e.is === r.is && e.H === r.H && e.x - r.x0 < 60) { r.x1 = e.x; continue; } r = { x0: e.x, x1: e.x, y: e.y, lv: e.lv, is: e.is, H: e.H, D: e.D }; runs.push(r); }
    for (const q of runs) q.fl = (sameNear(q.x0 - 1, q.y, q.is) ? 0 : 1) + (sameNear(q.x1 + 1, q.y, q.is) ? 0 : 2);
    // the sky's mask: the abyss tiles behind the faces' upright part (20zzk4 lays no clouds there, so a face reads down to its foot)
    const MASK = new Uint8Array(N); for (const q of runs) for (let x = q.x0; x <= q.x1; x++) { const end = Math.min((q.fl & 1) ? x - q.x0 + 0.5 : 9, (q.fl & 2) ? q.x1 - x + 0.5 : 9), dd = (TOP + q.H * 0.72) * (end < 1.2 ? 0.55 : 1);
      for (let y = q.y + 1; y <= q.y + 1 + Math.floor(dd) && y < MH; y++) { const k = y * MW + x; if (gap(k)) MASK[k] = 1; } }
    // the shadow on the abyss: each island's tiles cast down (by its cliff and a little more) and right, blurred twice; open abyss only
    const F = new Float32Array(N), F2 = new Float32Array(N);
    for (const L of I.list) { const lv = clamp(L.level | 0, 0, 2), D = DEP[lv], ox = Math.round(0.35 * D + 0.6), oy = Math.round(TOP + 1.25 + D * 0.9 + 0.8), k0 = 0.5 + 0.14 * lv;
      for (const k of (L.tiles || [])) { const x = k % MW + ox, y = ((k / MW) | 0) + oy; if (x < MW && y < MH) { const j = y * MW + x; if (F[j] < k0) F[j] = k0; } } }
    const blur = (A, B) => { for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { let s = 0, n = 0; for (let d = -2; d <= 2; d++) { const xx = x + d; if (xx < 0 || xx >= MW) continue; s += A[y * MW + xx]; n++; } B[y * MW + x] = s / n; }
      for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { let s = 0, n = 0; for (let d = -2; d <= 2; d++) { const yy = y + d; if (yy < 0 || yy >= MH) continue; s += B[yy * MW + x]; n++; } A[y * MW + x] = s / n; } };
    blur(F, F2); blur(F, F2);
    // the corners: a tile's four corners averaged from the four tiles round each (so neighbours join); the haze only where all four
    // tiles round a corner are ground of one level (it feathers out inside each island's rim)
    const CW = MW + 1, CS = new Float32Array(CW * (MH + 1)), CH = new Float32Array(CW * (MH + 1)), HZ = [1, 0.3, 0];
    for (let cy = 0; cy <= MH; cy++) for (let cx = 0; cx <= MW; cx++) { let s = 0, n = 0, hv = 9, ok = true;
      for (let q = 0; q < 4; q++) { const x = cx - 1 + (q & 1), y = cy - 1 + (q >> 1); if (x < 0 || y < 0 || x >= MW || y >= MH) { ok = false; continue; } const k = y * MW + x; s += F[k]; n++;
        if (lvOf[k] < 0 || !ground(k) || G[k] === tb) ok = false; else hv = Math.min(hv, HZ[clamp(lvOf[k], 0, 2)]); }
      CS[cy * CW + cx] = n ? s / n : 0; CH[cy * CW + cx] = ok && hv < 9 ? hv : 0; }
    const WK = [], WV = [];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const k = y * MW + x, c0 = y * CW + x, c1 = c0 + 1, c2 = c0 + CW, c3 = c2 + 1;
      if (gap(k)) { if (Math.max(CS[c0], CS[c1], CS[c2], CS[c3]) > 0.03) { WK.push(k); WV.push(CS[c0], CS[c1], CS[c2], CS[c3], 0, 0, 0, 0); } continue; }
      if (lvOf[k] >= 0 && ground(k) && Math.max(CH[c0], CH[c1], CH[c2], CH[c3]) > 0.03) { WK.push(k); WV.push(0, 0, 0, 0, CH[c0], CH[c1], CH[c2], CH[c3]); } }
    BK = { I, M, MW, MH, lvOf, runs, WK: Int32Array.from(WK), WV: Float32Array.from(WV), n: WK.length, MASK, mk: (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && MASK[y * MW + x] === 1 };
    STATS.bakes++; STATS.bakeMs = Math.round(((typeof performance !== 'undefined' ? performance.now() : 0) - t0) * 10) / 10; return BK; }

  /* ======================= the live part: events, sparks, trails (ticked from whichever pass runs) ======================= */
  const P = [];   // sparks: { x, y, z, vx, vy, vz, t, life, px, py, pz, k }
  const EVS = new Map(), TR = new Map(), BURST = [];   // (each device's last event seen; launch trails; bursts { x, y, t, life, k, big })
  let LAST = null, LT = 0, CABLEP = 0, HOPSET = false;
  const LEAP = { R: null, ph: null, pts: [], fade: 0 }, LEAPPH = { board: 1, leap: 1, hop: 1, jump: 1, enter: 1, exit: 1, mount: 1 };
  function tick(S) { const X = S.X, g = X && X.g, t = g ? g.t : 0; if (LAST !== S.I) { LAST = S.I; P.length = 0; EVS.clear(); TR.clear(); BURST.length = 0; LT = t; }
    let dt = clamp(t - LT, 0, 0.1); LT = t; if (!(dt > 0) || (g && g.hitStop > 0)) return 0;   /* (a hit stop holds the sparks too) */ const lf = lowFx(), stl = still(), cap = lf ? 50 : 140, R = ride(S), me = X.me;
    for (const dev of S.devs) { const st = dev.st || {}, ev = st.ev;
      if (ev && ev.t != null && EVS.get(dev) !== ev.t) { EVS.set(dev, ev.t); const E = ev.at === 'b' ? dev.b : dev.a;
        if (dev.kind === 'launch' && ev.k === 'launch') { BURST.push({ x: E.x, y: E.y, z: 0, t: 0, life: 0.75, k: 1, big: 1 }); TR.set(dev, { pts: [], fade: 1, from: ev.at, done: false }); spray(E.x, E.y, 0.2, lf ? 8 : 22, 4.5, 3.5, cap); }
        if (dev.kind === 'launch' && ev.k === 'land') { const L = ev.at === 'b' ? dev.b : dev.a; BURST.push({ x: L.x, y: L.y, z: 0, t: 0, life: 0.6, k: 0.7, big: 0 }); spray(L.x, L.y, 0.1, lf ? 5 : 14, 3, 2, cap); const tr = TR.get(dev); if (tr) tr.done = true; }
        if (dev.kind === 'zip' && ev.k === 'depart') { const p = cablePt(dev, st.u || 0); spray(p.x, p.y, p.z, lf ? 4 : 10, 2, 1.5, cap); }
        if (dev.kind === 'zoom' && (ev.k === 'zoom' || ev.k === 'arrive')) { const at = ev.k === 'zoom' ? (ev.at === 'b' ? 1 : 0) : (ev.at === 'b' ? 1 : 0), p = zoomPt(dev, at); BURST.push({ x: p.x, y: p.y, z: p.z, t: 0, life: 0.55, k: 0.9, big: ev.k === 'zoom' ? 1 : 0, col: PL.zoom, noRing: true }); spray(p.x, p.y, p.z, lf ? 5 : 14, 3.5, 1.2, cap); }   // (v490 WV: the zooming machine's rings flash as it shoots and as it lands)
        if (dev.kind === 'zip' && ev.k === 'arrive') { const p = cablePt(dev, st.u || 0); BURST.push({ x: p.x, y: p.y, z: p.z, t: 0, life: 0.45, k: 0.45, big: 0 }); spray(p.x, p.y, p.z, lf ? 4 : 12, 2.5, 1.5, cap); } }
      // downhill sparks off the trolley's wheels
      if (dev.kind === 'zip' && (st.spark || 0) > 0.02) { const u = st.u || 0, p = cablePt(dev, u), q = cablePt(dev, clamp(u + (st.v >= 0 ? -0.02 : 0.02), 0, 1)), dx = p.x - q.x, dy = p.y - q.y, dz = p.z - q.z, l = Math.hypot(dx, dy, dz) || 1;
        const rate = st.spark * (stl ? 10 : lf ? 18 : 80); let n = Math.floor(rate * dt + Math.random()); while (n-- > 0 && P.length < cap) { const sp = 1.5 + Math.random() * 3; P.push({ x: p.x, y: p.y, z: p.z + 0.06, vx: -dx / l * sp + (Math.random() - 0.5) * 1.2, vy: -dy / l * sp + (Math.random() - 0.5) * 0.8, vz: -dz / l * sp + Math.random() * 1.8, t: 0, life: 0.3 + Math.random() * 0.35, px: p.x, py: p.y, pz: p.z, k: 0.7 + Math.random() * 0.3 }); } }
      // the launch trail follows the pet in flight
      if (dev.kind === 'launch') { const tr = TR.get(dev); if (tr) { if (R && R.dev === dev && R.kind === 'launch' && R.ph === 'fly' && me) { tr.pts.push(me.x, me.y, me.z || 0); if (tr.pts.length > 3 * 56) tr.pts.splice(0, 3); } else if (tr.done || !R || R.dev !== dev) { tr.fade -= dt / 0.9; if (tr.fade <= 0) TR.delete(dev); } } } }
    // (v490 WV) the boarding LEAPS (the pet leaps onto a pad, up to a trolley, into a zoom ring, out of it): a short arc of light under it
    const JL = me && me.jump && me.jump.kind === 'leap' ? me.jump : null, LR = JL || (R && LEAPPH[R.ph] ? R : null);   // (JB's boarding leap (me.jump, kind 'leap') or a ride's own leaping phase)
    if (LR && me) { if (LEAP.R !== LR || LEAP.ph !== (JL ? 'leap' : R.ph)) { LEAP.R = LR; LEAP.ph = JL ? 'leap' : R.ph; LEAP.pts = []; LEAP.fade = 1; BURST.push({ x: me.x, y: me.y, z: me.z || 0, t: 0, life: 0.35, k: 0.45, big: 0, col: LR.kind === 'zoom' ? PL.zoom : null, noRing: false }); } LEAP.pts.push(me.x, me.y, me.z || 0); if (LEAP.pts.length > 3 * 24) LEAP.pts.splice(0, 3); }
    else if (LEAP.pts.length) { if (LEAP.R) { LEAP.R = null; LEAP.ph = null; } LEAP.fade -= dt / 0.35; if (LEAP.fade <= 0) LEAP.pts.length = 0; }
    // (v490 WV) shot along the zoom rail the pet is drawn stretched along its way (the engine's own squash / stretch, me.hopSq), set back after
    if (R && R.kind === 'zoom' && R.ph === 'zoom' && me) { const d = R.dir != null ? R.dir : 0, k = clamp(R.stretch != null ? R.stretch : 1, 0, 1) * (stl ? 0.5 : 1); me.hopSq = 1.3 * k * Math.cos(2 * d); HOPSET = true; }
    else if (HOPSET && me) { me.hopSq = 0; HOPSET = false; }
    for (let i = P.length - 1; i >= 0; i--) { const s = P[i]; s.px = s.x; s.py = s.y; s.pz = s.z; s.t += dt; s.vz -= 9 * dt; s.vx *= 1 - dt * 1.2; s.vy *= 1 - dt * 1.2; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.t >= s.life) { P[i] = P[P.length - 1]; P.pop(); } }
    for (let i = BURST.length - 1; i >= 0; i--) { const b = BURST[i]; b.t += dt; if (b.t >= b.life) BURST.splice(i, 1); }
    CABLEP += dt; STATS.sparks = P.length; return dt; }
  function spray(x, y, z, n, sp, up, cap) { for (let i = 0; i < n && P.length < cap; i++) { const a = Math.random() * TAU, v = sp * (0.4 + Math.random() * 0.8); P.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: up * (0.5 + Math.random()), t: 0, life: 0.35 + Math.random() * 0.4, px: x, py: y, pz: z, k: 0.6 + Math.random() * 0.4 }); } }

  /* ======================= the GPU pieces (FGFX through CATH_PROPS's recorder) ======================= */
  const scr = (X, p) => [X.sx(p.x), X.sy(p.y) - p.z * X.Tz()];
  function column(Q, x, yTop, yBot, wBot, taper, mt, col, a) { Q.quad(1112, x, (yTop + yBot) / 2, wBot / 2, 0, 0, (yBot - yTop) / 2, col || WHITE, a == null ? 1 : a, 16 * mt + 128 * PI, 0, taper); STATS.parts++; }
  function rod(Q, x0, y0, x1, y1, w, mt, caps, col, a) { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy); if (L < 0.3) return; const ux = dx / L, uy = dy / L, hw = w / 2 + 0.5; let hl = L / 2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    if (caps & 1) { cx -= ux * hw / 2; cy -= uy * hw / 2; hl += hw / 2; } if (caps & 2) { cx += ux * hw / 2; cy += uy * hw / 2; hl += hw / 2; }
    Q.quad(1112, cx, cy, ux * hl, uy * hl, -uy * hw, ux * hw, col || WHITE, a == null ? 1 : a, 1 + 16 * mt + 128 * PI, Math.round(Math.min(400, Math.max(1, hl / hw)) * 10) * 4 + (caps | 0), Math.atan2(dy, dx)); STATS.parts++; }
  function disc(Q, x, y, rx, ry, face, mt, col, a, z) { Q.quad(1112, x, y, rx, 0, 0, ry, col || WHITE, a == null ? 1 : a, 2 + 16 * mt + 128 * PI, face || 0, z || 0); STATS.parts++; }
  function ball(Q, x, y, r, mt, col, a) { Q.quad(1112, x, y, r, 0, 0, r, col || WHITE, a == null ? 1 : a, 3 + 16 * mt + 128 * PI, 0, 0); STATS.parts++; }
  function panel(Q, x, y, hw, hh2, face, pat, mt, col, a) { Q.quad(1112, x, y, hw, 0, 0, hh2, col || WHITE, a == null ? 1 : a, 4 + 16 * mt + 128 * PI, pat || 0, face || 0); STATS.parts++; }
  function ring(Q, x, y, rx, ry, r0, mt, col, a) { Q.quad(1112, x, y, rx, 0, 0, ry, col || WHITE, a == null ? 1 : a, 5 + 16 * mt + 128 * PI, 0, r0); STATS.parts++; }
  const onScr = (X, x, y, m) => x > -m && x < X.W() + m && y > -m && y < X.H() + m;

  // ---- the wash (shadow on the abyss, haze on the low islands): one quad a tile, kept 8 px inside the screen ----
  const pk5 = (a, b, c, d) => { const q = v => Math.round(clamp(v, 0, 1) * 31); return q(a) + 32 * q(b) + 1024 * q(c) + 32768 * q(d); };
  function layWash(Q, X, B) { const T = X.Tz(), W = X.W(), Hh = X.H(), ox = X.sx(0), oy = X.sy(0), MW = B.MW, WK = B.WK, WV = B.WV; let n = 0;
    const tx0 = Math.floor((8 - ox) / T) - 1, tx1 = Math.floor((W - 8 - ox) / T) + 1, ty0 = Math.floor((8 - oy) / T) - 1, ty1 = Math.floor((Hh - 8 - oy) / T) + 1, k = still() ? 0.85 : 1;
    for (let i = 0; i < B.n; i++) { const kk = WK[i], x = kk % MW, y = (kk / MW) | 0; if (x < tx0 || x > tx1 || y < ty0 || y > ty1) continue;
      let X0 = ox + x * T, Y0 = oy + y * T, X1 = X0 + T, Y1 = Y0 + T; const f0 = clamp((8 - X0) / T, 0, 1), f1 = clamp((W - 8 - X0) / T, 0, 1), g0 = clamp((8 - Y0) / T, 0, 1), g1 = clamp((Hh - 8 - Y0) / T, 0, 1); if (f1 <= f0 || g1 <= g0) continue;
      const o = i * 8, bil = (j, fx, fy) => lerp(lerp(WV[o + j], WV[o + j + 1], fx), lerp(WV[o + j + 2], WV[o + j + 3], fx), fy);
      const s = pk5(bil(0, f0, g0), bil(0, f1, g0), bil(0, f0, g1), bil(0, f1, g1)), h = pk5(bil(4, f0, g0), bil(4, f1, g0), bil(4, f0, g1), bil(4, f1, g1)); if (!s && !h) continue;
      X1 = X0 + T * f1; Y1 = Y0 + T * g1; X0 += T * f0; Y0 += T * g0;
      Q.quad(1110, (X0 + X1) / 2, (Y0 + Y1) / 2, (X1 - X0) / 2, 0, 0, (Y1 - Y0) / 2, HAZE, k, s, h, x + 1024 * y); n++; }
    STATS.wash = n; return n; }
  // ---- the cliffs ----
  function layCliffs(Q, X, B) { const T = X.Tz(), W = X.W(), Hh = X.H(); let n = 0;
    for (const r of B.runs) { const X0 = X.sx(r.x0), X1 = X.sx(r.x1 + 1), Yt = X.sy(r.y + 1 + TOP), Yb = Yt + r.H * T; if (X1 < -4 || X0 > W + 4 || Yb < -4 || Yt > Hh + 4) continue;
      const hw = (r.x1 + 1 - r.x0) / 2; Q.quad(1111, (X0 + X1) / 2, (Yt + Yb) / 2, (X1 - X0) / 2, 0, 0, (Yb - Yt) / 2, CLHAZE, 1, r.x0 + hw, Math.round(hw * 4) + 256 * Math.round(r.H * 16), Math.round(r.D * 16) + 256 * r.fl + 1024 * r.lv + 4096 * PI); n++; }
    STATS.cliffs = n; return n; }

  // ---- a bridge between islands of two levels is a STAIR: treads across it, each a gold nosing over the shadow of its riser ----
  const lvE = (S, E) => E.level != null ? E.level : (S.I.list[E.isle] ? S.I.list[E.isle].level : 0);
  function stairs(Q, X, S, dev, T) { const la = lvE(S, dev.a), lb = lvE(S, dev.b); if (la === lb) return 0; const lo = la < lb ? dev.a : dev.b, hi = la < lb ? dev.b : dev.a;
    const dx = hi.x - lo.x, dy = hi.y - lo.y, L = Math.hypot(dx, dy); if (L < 1) return 0; const ux = dx / L, uy = dy / L, px = -uy, py = ux, m = Math.floor(L / 0.42); let n = 0;
    if (!onScr(X, X.sx((lo.x + hi.x) / 2), X.sy((lo.y + hi.y) / 2), T * (L / 2 + 2))) return 0;
    for (let i = 1; i < m; i++) { const f = i / m, cx = lo.x + dx * f, cy = lo.y + dy * f, a = X.sx(cx - px * 0.85), b = X.sy(cy - py * 0.85), c = X.sx(cx + px * 0.85), d = X.sy(cy + py * 0.85);
      const sx2 = -ux * T * 0.06, sy2 = -uy * T * 0.06, LL = Math.hypot(c - a, d - b) || 1, w = T * 0.11;
      Q.quad(1112, (a + c) / 2 + sx2, (b + d) / 2 + sy2, (c - a) / 2, (d - b) / 2, -(d - b) / LL * w, (c - a) / LL * w, '#020306', 0.55, 6, 0, 0);   // (the riser's shadow on the lower side)
      Q.beam(a, b, c, d, Math.max(1, T * 0.03), GOLD, 0.3 + 0.25 * f); n += 2; }
    return n; }
  // ---- a zip line's station: the plinth (always on the ground), the tower (ground or over: see where), the boarding ring ----
  function towerPass(S, dev, E) { const me = S.X.me, O = E === dev.a ? dev.b : dev.a, fy = O.ty - E.ty, fx = O.tx - E.tx, dl = Math.hypot(fx, fy) || 1;
    if (me && Math.abs(me.x - E.tx) < 2.4 && me.y > E.ty - 5.5 && me.y < E.ty + 3) return me.y >= E.ty - 0.05 ? 'g' : 'o';   // (the pet near: in front -> under it, behind -> over it)
    return fy / dl > 0.35 ? 'o' : 'g'; }   // (else: a cable leaving south has its island behind the tower)
  function plinth(Q, X, E, T) { const Fx = X.sx(E.tx), Fy = X.sy(E.ty); if (!onScr(X, Fx, Fy - T * 2, T * 6)) return 0;
    Q.sshadow(Fx + T * 0.28, Fy + T * 0.12, T * 0.85, T * 0.34, 0.42, '#05070C');
    panel(Q, Fx, Fy + T * 0.2, T * 0.48, T * 0.15, 1, 2, MT.slate, '#B8C0CC');
    panel(Q, Fx, Fy - T * 0.25, T * 0.48, T * 0.3, 0, 1, MT.slate, WHITE); return 3; }
  function tower(Q, X, S, dev, E, T) { const Fx = X.sx(E.tx), Fy = X.sy(E.ty), Z = E.z || 2.6; if (!onScr(X, Fx, Fy - Z * T, T * (Z + 3))) return 0;
    const st = dev.st || {}, y0 = Fy - T * 0.4, yTop = Fy - (Z - 0.28) * T;
    column(Q, Fx, yTop, y0, T * 0.54, 0.68, MT.slate, WHITE);
    rod(Q, Fx, y0 - T * 0.05, Fx, yTop + T * 0.08, T * 0.04, MT.gold, 0, WHITE);   // (a live gold seam up its face)
    for (const f of [0.14, 0.5, 0.86]) { const yb = lerp(y0, yTop, f), w = T * 0.54 * lerp(1, 0.68, f) + T * 0.06; column(Q, Fx, yb - T * 0.055, yb + T * 0.055, w, 0.96, MT.copper, WHITE); }
    // the head: a gunmetal housing with a lit storm lamp, a brass cap, the pulley on its arm toward the cable
    const yH = Fy - (Z - 0.05) * T; panel(Q, Fx, yH + T * 0.06, T * 0.34, T * 0.25, 1, 2, MT.gun, WHITE); panel(Q, Fx, yH + T * 0.08, T * 0.2, T * 0.06, 1, 0, MT.gold, WHITE); panel(Q, Fx, yH - T * 0.22, T * 0.34, T * 0.11, 0, 0, MT.brass, WHITE);
    disc(Q, Fx, yH - T * 0.3, T * 0.2, T * 0.12, 0, MT.brass, WHITE);   // (a brass dome under the mast)
    const A = scr(X, cablePt(dev, E === dev.a ? 0 : 1)), O = E === dev.a ? dev.b : dev.a, gx = O.tx - E.tx, gy = O.ty - E.ty, gl = Math.hypot(gx, gy) || 1, R = T * 0.23;
    let ux = gx / gl * R, uy = gy / gl * R; if (Math.abs(ux) < R * 0.3) ux = (ux < 0 ? -1 : 1) * R * 0.3;
    rod(Q, Fx, yH, A[0], A[1], T * 0.08, MT.gun, 3, WHITE);
    Q.quad(1112, A[0], A[1], ux, uy, 0, -R, WHITE, 1, 2 + 16 * MT.brass + 128 * PI, 2, (st.u || 0) * 38); STATS.parts++;
    ball(Q, A[0], A[1], T * 0.05, MT.gun, WHITE);
    // the lightning-rod mast: copper through a coil to a brass ball, two short prongs
    const yM0 = yH - T * 0.34, yM1 = Fy - (Z + 1.45) * T;
    rod(Q, Fx, yM0, Fx, yM1, T * 0.075, MT.copper, 2, WHITE);
    for (let i = 0; i < 5; i++) ring(Q, Fx, lerp(yM0, yM1, 0.24 + i * 0.065), T * 0.16, T * 0.07, 0.55, MT.copper, WHITE);
    rod(Q, Fx, yM1 + T * 0.18, Fx - T * 0.14, yM1 + T * 0.02, T * 0.028, MT.copper, 2, WHITE); rod(Q, Fx, yM1 + T * 0.18, Fx + T * 0.14, yM1 + T * 0.02, T * 0.028, MT.copper, 2, WHITE);
    ball(Q, Fx, yM1 - T * 0.02, T * 0.075, MT.brass, WHITE); return 14; }
  function towerLight(Q, X, S, dev, E, T) { const Fx = X.sx(E.tx), Fy = X.sy(E.ty), Z = E.z || 2.6, tip = Fy - (Z + 1.47) * T, t = S.X.g ? S.X.g.t : 0, st = dev.st || {}, busy = st.mode === 'ride' || st.mode === 'call', stl = still(); if (!onScr(X, Fx, tip, T * 4)) return 0;
    const k = (busy ? 1 : 0.6) * (stl ? 0.85 : 0.75 + 0.25 * Math.sin(t * 5.3 + E.tx));
    Q.glow(Fx, tip, T * 0.65, GOLD, 0.22 * k); Q.star(Fx, tip, T * 0.2, 0.6 * k, GOLD_HI); let n = 2;
    { const yH = Fy - (Z - 0.05) * T + T * 0.08; Q.glow(Fx, yH, T * 0.42, GOLD, (busy ? 0.3 : 0.18) * (stl ? 1 : 0.85 + 0.15 * Math.sin(t * 3.1 + E.ty))); n++; }   // (the storm lamp on its head)
    if (!stl && !lowFx()) { const fr = Math.floor(t * 9 + E.tx * 3); for (let j = 0; j < 2; j++) { if (hh(fr, j, E.ty * 7) < (busy ? 0.25 : 0.6)) continue; const a = -Math.PI / 2 + (hh(fr, j, 3) - 0.5) * 2.4, l = T * (0.35 + 0.4 * hh(fr, j, 5)), ex = Fx + Math.cos(a) * l, ey = tip + Math.sin(a) * l;
        Q.quad(571, (Fx + ex) / 2, (tip + ey) / 2, (ex - Fx) / 2, (ey - tip) / 2, -(ey - tip) / l * T * 0.12, (ex - Fx) / l * T * 0.12, GOLD, 0.8, hh(fr, j, 9) * 50, 0.2, 0.6); n++; } }
    return n; }

  // ---- the cable and the trolley (over pass) ----
  const CB = [];
  function cable(Q, X, S, dev, T) { const lf = lowFx(), n = lf ? 16 : 26; let vis = false; for (let i = 0; i <= n; i++) { const p = scr(X, cablePt(dev, i / n)); CB[i] = p; if (onScr(X, p[0], p[1], T)) vis = true; } if (!vis) return 0;
    const w = Math.max(1.8, T * 0.075); for (let i = 0; i < n; i++) rod(Q, CB[i][0], CB[i][1], CB[i + 1][0], CB[i + 1][1], w, MT.cable, 0, WHITE);
    // a pulse of live gold running down it now and then
    const t = CABLEP + dev.id * 1.7, per = 4.2, u = (t % per) / 1.3; if (u < 1 && !still()) { const f = u * n, i0 = Math.floor(f); for (let j = -2; j <= 1; j++) { const i = i0 + j; if (i < 0 || i >= n) continue; const k = 1 - Math.abs(i + 0.5 - f) / 2.5; if (k <= 0) continue; Q.beam(CB[i][0], CB[i][1], CB[i + 1][0], CB[i + 1][1], T * 0.07, GOLD, 0.5 * k); } }
    return n; }
  // (its shadow on the ground far below: a soft dark line, cast down and to the right by its height)
  function cableShadow(Q, X, dev, T) { const n = lowFx() ? 10 : 16; let vis = false; for (let i = 0; i <= n; i++) { const p = cablePt(dev, i / n), q = [X.sx(p.x + p.z * 0.3), X.sy(p.y + p.z * 0.24)]; CB[i] = q; if (onScr(X, q[0], q[1], T)) vis = true; } if (!vis) return 0;
    for (let i = 0; i < n; i++) { const a = CB[i], b = CB[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 0.5) continue; const w = T * 0.16; Q.quad(1112, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, dx / 2, dy / 2, -dy / L * w, dx / L * w, '#04060A', 0.32, 6, 0, 0); } return n; }
  function trolley(Q, X, S, dev, T) { const st = dev.st || {}, R = ride(S), me = X.me, riding = R && R.dev === dev && R.kind === 'zip', ed = Math.min(0.45, 0.45 / Math.max(1, dev.len || 8)) * 1.6, u = clamp(st.u || 0, ed, 1 - ed);   // (docked a little out from the pulley, so both read)
    const p = scr(X, cablePt(dev, u)), pa = scr(X, cablePt(dev, clamp(u - 0.03, 0, 1))), pb = scr(X, cablePt(dev, clamp(u + 0.03, 0, 1))); let tx = pb[0] - pa[0], ty = pb[1] - pa[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    if (!onScr(X, p[0], p[1], T * 3)) return 0; const nx = ty, ny = -tx, up = ny < 0 ? 1 : -1;   // (the normal pointing up the screen)
    const wx = nx * up * T * 0.07, wy = ny * up * T * 0.07, sp = T * 0.15, W1 = [p[0] - tx * sp + wx, p[1] - ty * sp + wy], W2 = [p[0] + tx * sp + wx, p[1] + ty * sp + wy];
    // the hanger: from the frame down to the grip (over the pet's head while it rides; straight down when parked)
    let gx = p[0], gy = p[1] + T * 0.62; if (riding && me) { gx = X.sx(me.x); gy = X.sy(me.y) - ((me.z || 0) + petH(me) * 0.9) * T; }
    const fx = p[0] - nx * up * T * 0.1, fy = p[1] - ny * up * T * 0.1;
    rod(Q, fx, fy, gx, gy, T * 0.05, MT.gun, 2, WHITE);
    const ga = riding && R.sway ? R.sway : 0, cx2 = Math.cos(ga) * T * 0.2, cy2 = Math.sin(ga) * T * 0.2; rod(Q, gx - cx2, gy - cy2, gx + cx2, gy + cy2, T * 0.065, MT.brass, 3, WHITE);
    // the frame, the wheels on the cable, the brass motor
    rod(Q, W1[0] - nx * up * T * 0.1, W1[1] - ny * up * T * 0.1, W2[0] - nx * up * T * 0.1, W2[1] - ny * up * T * 0.1, T * 0.12, MT.gun, 3, WHITE);
    const wr = T * 0.085; for (const Wp of [W1, W2]) { Q.quad(1112, Wp[0], Wp[1], tx * wr, ty * wr, nx * wr * 0.95, ny * wr * 0.95, WHITE, 1, 2 + 16 * MT.brass + 128 * PI, 2, u * 90); STATS.parts++; }
    ball(Q, fx, fy, T * 0.085, MT.brass, WHITE); return 6; }
  function trolleyLight(Q, X, S, dev, T) { const st = dev.st || {}, u = clamp(st.u || 0, 0, 1), t = S.X.g ? S.X.g.t : 0, p = scr(X, cablePt(dev, u)); if (!onScr(X, p[0], p[1], T * 3)) return 0; let n = 0;
    const mo = clamp(st.motor || 0, 0, 1), sk = clamp(st.spark || 0, 0, 1);
    if (mo > 0.02) { Q.glow(p[0], p[1] + T * 0.08, T * 0.5, GOLD, 0.3 * mo * (0.8 + 0.2 * Math.sin(t * 30))); n++; if (!still() && Math.random() < 0.5) { const a = Math.random() * TAU, l = T * 0.25; Q.quad(571, p[0] + Math.cos(a) * l / 2, p[1] + T * 0.08 + Math.sin(a) * l / 2, Math.cos(a) * l / 2, Math.sin(a) * l / 2, -Math.sin(a) * T * 0.08, Math.cos(a) * T * 0.08, GOLD, 0.6 * mo, Math.random() * 40, 0.2, 0.5); n++; } }
    if (sk > 0.02) { const fl = still() ? 1 : 0.75 + 0.25 * Math.sin(t * 41); Q.glow(p[0], p[1], T * 0.7, SPARK, 0.5 * sk * fl); Q.glow(p[0], p[1], T * 0.22, GOLD_HI, 0.8 * sk); Q.star(p[0], p[1], T * 0.42, 0.9 * sk * fl, GOLD_HI); n += 3; }
    // wind streaks past a fast rider
    const R = ride(S), me = X.me; if (R && R.dev === dev && R.kind === 'zip' && me && !lowFx() && !still() && (R.spd || 0) > 2.5) { const k = clamp(((R.spd || 0) - 2.5) / 4, 0, 1), px = X.sx(me.x), py = X.sy(me.y) - ((me.z || 0) + 0.5) * T, pa = scr(X, cablePt(dev, clamp(u - 0.05, 0, 1))), pb = scr(X, cablePt(dev, clamp(u + 0.05, 0, 1)));
      let dx = pb[0] - pa[0], dy = pb[1] - pa[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const sg = (st.v || 0) >= 0 ? -1 : 1;
      for (let j = 0; j < 5; j++) { const ph = (t * 3.1 + j * 0.37) % 1, off = (hh(j, Math.floor(t * 3.1 + j * 0.37), 5) - 0.5) * T * 1.6, sx0 = px + dy * off + dx * sg * T * (0.6 + ph * 2.2), sy0 = py - dx * off + dy * sg * T * (0.6 + ph * 2.2); Q.rbeam(sx0, sy0, sx0 + dx * sg * T * 1.1, sy0 + dy * sg * T * 1.1, T * 0.025, '#E8F0FF', 0.4 * k * Math.sin(ph * Math.PI), 1, 0); n++; } }
    return n; }

  // ---- a storm launcher's pad (ground pass) and its light ----
  function pad(Q, X, S, dev, E, T) { const Cx = X.sx(E.x), Cy = X.sy(E.y); if (!onScr(X, Cx, Cy, T * 3)) return 0; const st = dev.st || {}, at = st.at === 'b' ? dev.b : dev.a, mine = at === E, t = S.X.g ? S.X.g.t : 0;
    const ch = mine && st.mode === 'charge' ? clamp(st.charge || 0, 0, 1) : 0, ev = st.ev, since = ev && ev.k === 'launch' && (ev.at === 'b' ? dev.b : dev.a) === E ? t - ev.t : 9, kick = since < 1.2 ? Math.exp(-since * 5) * Math.cos(since * 22) : 0;
    Q.sshadow(Cx + T * 0.14, Cy + T * 0.22, T * 1.25, T * 0.66, 0.45, '#05070C');
    disc(Q, Cx, Cy + T * 0.14, T * 1.02, T * 0.62, 0, MT.slate, '#6E7686'); disc(Q, Cx, Cy, T * 1.0, T * 0.6, 1, MT.slate, WHITE);
    const pr = [0.785, 2.356, 3.927, 5.498], prong = (a, front) => { if ((Math.sin(a) > 0) !== front) return; const px = Cx + Math.cos(a) * T * 0.86, py = Cy + Math.sin(a) * T * 0.53; rod(Q, px, py, px, py - T * 0.46, T * 0.065, MT.copper, 1, WHITE); ball(Q, px, py - T * 0.48, T * 0.065, MT.brass, WHITE); };
    for (const a of pr) prong(a, false);
    const gp = T * (0.06 * (1 - 0.65 * ch) + 0.07 * kick); let y = Cy; for (let i = 0; i < 3; i++) { ring(Q, Cx, y, T * 0.42, T * 0.25, 0.6, MT.copper, WHITE); y -= Math.max(T * 0.015, gp); }
    disc(Q, Cx, y - T * 0.01, T * 0.35, T * 0.21, 3, MT.slate, WHITE);
    for (const a of pr) prong(a, true); return 12; }
  function padLight(Q, X, S, dev, E, T) { const Cx = X.sx(E.x), Cy = X.sy(E.y); if (!onScr(X, Cx, Cy, T * 3)) return 0; const st = dev.st || {}, at = st.at === 'b' ? dev.b : dev.a, mine = at === E, t = S.X.g ? S.X.g.t : 0, stl = still();
    const ch = mine && st.mode === 'charge' ? clamp(st.charge || 0, 0, 1) : 0, flying = st.mode === 'fly', target = !mine && (st.mode === 'charge' || flying), ld = !mine ? clamp(st.land || 0, 0, 1) : 0;
    const ev = st.ev, since = ev && ev.k === 'launch' && (ev.at === 'b' ? dev.b : dev.a) === E ? t - ev.t : 9, bu = since < 0.9 ? since / 0.9 : ld > 0 ? 1 - ld : 0;
    let n = 1; Q.quad(1113, Cx, Cy, T * 1.0, 0, 0, T * 0.6, GOLD, 1, (target ? 20 : 0) + (target ? (flying ? 0.8 : 0.4) : Math.max(ch, stl ? 0.1 : 0.08 + 0.05 * Math.sin(t * 2 + E.x))), E.x * 0.31, bu);
    if (ch > 0.3 && !lowFx()) { const fr = Math.floor(t * (stl ? 3 : 14)); for (let j = 0; j < 4; j++) { if (hh(fr, j, E.y * 5) > ch * 0.9) continue; const a = 0.785 + j * 1.571, px = Cx + Math.cos(a) * T * 0.86, py = Cy + Math.sin(a) * T * 0.53 - T * 0.48, ex = Cx, ey = Cy - T * 0.12, l = Math.hypot(ex - px, ey - py) || 1;
        Q.quad(571, (px + ex) / 2, (py + ey) / 2, (ex - px) / 2, (ey - py) / 2, -(ey - py) / l * T * 0.14, (ex - px) / l * T * 0.14, GOLD, 0.85 * ch, hh(fr, j, 11) * 60, 0.15, 0.7); n++; } }
    if (ch > 0) { Q.glow(Cx, Cy - T * 0.15, T * (0.8 + 0.6 * ch), GOLD, 0.25 * ch); n++; }
    // the arc it will fly, faintly, while it charges (so the far pad is known)
    if (mine && st.mode === 'charge') { const from = st.at || 'a', m = 16; let pp = null; for (let i = 0; i <= m; i++) { const q = scr(X, arcPt(dev, i / m, from)); if (pp && i % 2) Q.beam(pp[0], pp[1], q[0], q[1], T * 0.035, GOLD, 0.22 * ch); pp = q; } n += 8; }
    return n; }
  // ---- the launch trail (over pass): a tapering ribbon of electric gold behind the pet, a few bolts along it ----
  function trail(Q, X, S, dev, T) { const tr = TR.get(dev); if (!tr || tr.pts.length < 9) return 0; const a0 = clamp(tr.fade, 0, 1), m = tr.pts.length / 3, me = X.me, R = ride(S), live = R && R.dev === dev && R.kind === 'launch' && R.ph === 'fly'; let n = 0;
    const px = me ? X.sx(me.x) : 0, py = me ? X.sy(me.y) - ((me.z || 0) + 0.45) * T : 0, Xs = [], Ys = [], HW = [], AL = [];
    for (let i = 0; i < m; i++) { const x = X.sx(tr.pts[i * 3]), y = X.sy(tr.pts[i * 3 + 1]) - tr.pts[i * 3 + 2] * T, w = i / (m - 1); if (live && i > m - 6 && Math.hypot(x - px, y - py) < T * 0.5) continue;   // (never over the pet itself)
      if (Xs.length && Math.hypot(x - Xs[Xs.length - 1], y - Ys[Ys.length - 1]) < 1.5) continue; Xs.push(x); Ys.push(y); HW.push(T * (0.16 + 0.3 * w)); AL.push(a0 * (0.12 + 0.88 * w * w)); }
    if (Xs.length >= 2) { Q.lstrip(1114, Xs.length, Xs, Ys, HW, AL, GOLD, (dev.id * 0.37) % 1, T * 0.55); n++; }
    if (live && me) { Q.glow(px, py, T * 0.9, GOLD, 0.2); n++; }
    return n; }
  function sparksBursts(Q, X, T) { let n = 0; const lf = lowFx(); for (const s of P) { const a = X.sx(s.px), b = X.sy(s.py) - s.pz * T, c = X.sx(s.x), d = X.sy(s.y) - s.z * T, k = (1 - s.t / s.life) * s.k; if (!onScr(X, c, d, T)) continue;
      const ex = c - a, ey = d - b, el = Math.hypot(ex, ey), sl = Math.max(el * 2.2, T * 0.12), sx0 = el > 0.01 ? c - ex / el * sl : c, sy0 = el > 0.01 ? d - ey / el * sl : d;   // (a streak a little longer than its frame's travel)
      Q.beam(sx0, sy0, c, d, Math.max(1.2, T * 0.045), s.t < 0.12 ? GOLD_HI : SPARK, k); if (!lf) Q.glow(c, d, T * 0.14, GOLD, 0.35 * k); n += 2; }
    for (const b of BURST) { const u = b.t / b.life, x = X.sx(b.x), y = X.sy(b.y) - b.z * T, r = T * (b.big ? 1.9 : 1.2); const bc = b.col || GOLD; Q.quad(595, x, y - T * 0.2, r, 0, 0, r, bc, b.k, u, b.x * 0.7, 0); if (u < 0.25) Q.glow(x, y - T * 0.3, r * 1.2, b.col ? '#F4EEFF' : GOLD_HI, 0.4 * (1 - u / 0.25) * b.k); if (!b.noRing) Q.ring(x, y, T * (0.4 + 1.6 * u) * (b.big ? 1.2 : 0.9), bc, 0.6 * (1 - u) * b.k, T * 0.08, 0.6); n += 3; }
    return n; }

  /* ======================= (v490 WV) THE ZOOMING MACHINE (the Eclipsed Crypt): a gate ring at each end, a violet energy rail ======================= */
  // each ring stands on its edge across the rail (its plane square to the way across), on an obsidian plinth; its membrane of energy
  // stirs, quickens when the pet stands in it ready, flashes as it shoots and as it lands
  const RG = 0.95, ringZ = E => Math.max(E.z || 0.9, RG * 0.95);   // (the ring's radius; its middle high enough that it stands on its plinth)
  const tubePt = (dev, u) => { const p = zoomPt(dev, u); p.z += (ringZ(dev.a) - (dev.a.z || 0.9)) * (1 - u) + (ringZ(dev.b) - (dev.b.z || 0.9)) * u; return p; };   // (the rail met at the rings' middles)
  const ringAxes = (X, dev, E, R, T) => { const O = E === dev.a ? dev.b : dev.a, gx = O.x - E.x, gy = O.y - E.y, gl = Math.hypot(gx, gy) || 1; let ux = -gy / gl * R * T, uy = gx / gl * R * T; if (Math.abs(ux) < R * T * 0.62) ux = (ux < 0 ? -1 : 1) * R * T * 0.62; return [ux, uy]; };
  function gateRing(Q, X, S, dev, E, T) { const p = tubePt(dev, E === dev.a ? 0 : 1), C = scr(X, p), Fx = X.sx(E.x), Fy = X.sy(E.y), R = RG; if (!onScr(X, C[0], C[1], T * 3)) return 0; const [ux, uy] = ringAxes(X, dev, E, R, T);
    const yb = C[1] + R * T; if (Fy - yb > T * 0.12) column(Q, Fx, yb - T * 0.05, Fy - T * 0.28, T * 0.32, 0.8, MT.slate, WHITE);   // (a short pillar under a ring that stands higher)
    Q.quad(1112, C[0], C[1], ux, uy, 0, -R * T, WHITE, 1, 2 + 16 * MT.slate + 128 * PI, 4, 0); STATS.parts++;
    ball(Q, C[0] + ux, C[1] + uy, T * 0.09, MT.copper, WHITE); ball(Q, C[0] - ux, C[1] - uy, T * 0.09, MT.copper, WHITE); return 4; }
  function gatePlinth(Q, X, E, T) { const Fx = X.sx(E.x), Fy = X.sy(E.y); if (!onScr(X, Fx, Fy, T * 3)) return 0; Q.sshadow(Fx + T * 0.2, Fy + T * 0.12, T * 1.0, T * 0.36, 0.42, '#020106');
    panel(Q, Fx, Fy + T * 0.16, T * 0.62, T * 0.13, 1, 2, MT.slate, '#B8C0CC'); panel(Q, Fx, Fy - T * 0.16, T * 0.62, T * 0.22, 0, 1, MT.slate, WHITE); return 3; }
  function gateLight(Q, X, S, dev, E, T) { const p = tubePt(dev, E === dev.a ? 0 : 1), C = scr(X, p), st = dev.st || {}, R = RG; if (!onScr(X, C[0], C[1], T * 3)) return 0; const [ux, uy] = ringAxes(X, dev, E, R, T), side = E === dev.a ? 'a' : 'b';
    const rdy = (st.mode === 'ready' && st.at === side) ? 1 : (st.mode === 'zoom' ? 0.6 : 0.2), fla = clamp(side === 'a' ? st.flashA || 0 : st.flashB || 0, 0, 1);
    Q.quad(1115, C[0], C[1], ux, uy, 0, -R * T, PL.zoom, 1, rdy, E.x * 0.13, fla); Q.glow(C[0], C[1], T * (1.5 + 0.6 * fla), PL.zoom, 0.16 + 0.14 * rdy + 0.3 * fla); Q.quad(1113, X.sx(E.x), X.sy(E.y), T * 0.8, 0, 0, T * 0.48, PL.zoom, 0.8, 10 + rdy, E.x * 0.37, fla); return 3; }   // (+ its boarding ring on the floor)
  function zoomShadow(Q, X, dev, T) { const n = 12; let vis = false; for (let i = 0; i <= n; i++) { const p = zoomPt(dev, i / n), q = [X.sx(p.x + p.z * 0.3), X.sy(p.y + p.z * 0.24)]; CB[i] = q; if (onScr(X, q[0], q[1], T)) vis = true; } if (!vis) return 0;
    for (let i = 0; i < n; i++) { const a = CB[i], b = CB[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 0.5) continue; const w = T * 0.3; Q.quad(1112, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, dx / 2, dy / 2, -dy / L * w, dx / L * w, '#030208', 0.22, 6, 0, 0); } return n; }
  // the rail: ONE strip of violet energy (WV-FX 1116), its chevrons running the way it last shot, brighter while it carries the pet
  const ZDIR = new Map();
  function zoomTube(Q, X, S, dev, T) { const n = lowFx() ? 14 : 22, Xs = [], Ys = [], HW = [], AL = [], st = dev.st || {}, busy = st.mode === 'zoom'; let vis = false;
    if (st.v) ZDIR.set(dev, st.v > 0 ? 1 : -1); const dir = ZDIR.get(dev) || 1;
    for (let i = 0; i <= n; i++) { const q = scr(X, tubePt(dev, i / n)); Xs.push(q[0]); Ys.push(q[1]); HW.push(T * 0.3); AL.push(busy ? 1 : 0.7); if (onScr(X, q[0], q[1], T)) vis = true; } if (!vis) return 0;
    Q.lstrip(1116, n + 1, Xs, Ys, HW, AL, PL.zoom, (dev.id * 3.7) % 40 + (dir < 0 ? 50 : 0), T * 0.5); return 1; }
  // riding it: a streak along the rail behind the pet, afterimages, zaps crackling round it
  function zoomRide(Q, X, S, dev, T) { const R = ride(S), me = X.me; if (!R || R.dev !== dev || R.kind !== 'zoom' || R.ph !== 'zoom' || !me) return 0; const st = dev.st || {}, u = clamp(st.u != null ? st.u : (R.from === 'b' ? 1 - R.u : R.u), 0, 1), sg = R.from === 'b' ? 1 : -1, L = Math.max(4, dev.len || 10), du = Math.min(0.5, 7 / L), lf = lowFx(), stl = still(), t = S.X.g ? S.X.g.t : 0;
    const head = scr(X, { x: me.x, y: me.y, z: (me.z || 0) + 0.45 }), m = 14, Xs = [], Ys = [], HW = [], AL = []; let n = 0;
    for (let i = m; i >= 0; i--) { const w = 1 - i / m, uu = clamp(u + sg * du * (i / m) + sg * 0.25 / L, 0, 1), q = scr(X, zoomPt(dev, uu)); Xs.push(q[0]); Ys.push(q[1] - T * 0.35 * w); HW.push(T * (0.08 + 0.34 * w)); AL.push(0.9 * w * w); }
    Q.lstrip(1114, m + 1, Xs, Ys, HW, AL, PL.zoom, 0.71, T * 0.5); n++;
    if (!stl) for (let k = 1; k <= 3; k++) { const q = scr(X, zoomPt(dev, clamp(u + sg * du * k * 0.18, 0, 1))); Q.glow(q[0], q[1] - T * 0.45, T * (0.55 - k * 0.08), PL.zoom, 0.3 - k * 0.07); n++; }
    Q.glow(head[0], head[1], T * 0.9, PL.zoom, 0.3); Q.star(head[0], head[1], T * 0.5, 0.6, '#F4EEFF'); n += 2;
    if (!stl) { const fr = Math.floor(t * 20); for (let j = 0; j < (lf ? 1 : 3); j++) { const a = hh(fr, j, 3) * TAU, l = T * (0.5 + 0.5 * hh(fr, j, 5)), ex = head[0] + Math.cos(a) * l, ey = head[1] + Math.sin(a) * l * 0.8; Q.quad(571, (head[0] + ex) / 2, (head[1] + ey) / 2, (ex - head[0]) / 2, (ey - head[1]) / 2, -(ey - head[1]) / l * T * 0.14, (ex - head[0]) / l * T * 0.14, PL.zoom, 0.85, hh(fr, j, 7) * 50, 0.15, 0.7); n++; } }
    return n; }
  // the leap's arc (WV-FX 1114, thin): a short ribbon of the land's light under the leaping pet, gone a moment after it lands
  function leapArc(Q, X, S, T) { const L = LEAP; if (L.pts.length < 9) return 0; const m = L.pts.length / 3, a0 = clamp(L.fade, 0, 1), me = X.me, live = !!L.R, Xs = [], Ys = [], HW = [], AL = [], col = L.R && L.R.kind === 'zoom' ? PL.zoom : GOLD;
    const px = me ? X.sx(me.x) : 0, py = me ? X.sy(me.y) - ((me.z || 0) + 0.4) * T : 0;
    for (let i = 0; i < m; i++) { const x = X.sx(L.pts[i * 3]), y = X.sy(L.pts[i * 3 + 1]) - L.pts[i * 3 + 2] * T, w = i / (m - 1); if (live && i > m - 4 && Math.hypot(x - px, y - py) < T * 0.4) continue; if (Xs.length && Math.hypot(x - Xs[Xs.length - 1], y - Ys[Ys.length - 1]) < 1.5) continue; Xs.push(x); Ys.push(y); HW.push(T * (0.06 + 0.14 * w)); AL.push(a0 * 0.8 * w); }
    if (Xs.length < 2) return 0; Q.lstrip(1114, Xs.length, Xs, Ys, HW, AL, col, 0.33, T * 0.5); return 1; }

  /* ======================= the two passes ======================= */
  function ground(Q, X) { if (off() || (HAS_W && window.__WV_GL === 0)) return 0; const S = cur(X); if (!S) { BK = null; return 0; } const B = bake(S); if (!B) return 0; setLand(S); tick(S); STATS.frames++;
    const T = X.Tz(); let n = layWash(Q, X, B) + layCliffs(Q, X, B);
    for (const dev of S.devs) if (dev.kind === 'bridge') n += stairs(Q, X, S, dev, T);
    { const R = ride(S), me = X.me; if (R && R.kind === 'launch' && R.ph === 'fly' && me) { const z = me.z || 0, k = clamp(z / 3, 0, 1); Q.sshadow(X.sx(me.x + z * 0.08), X.sy(me.y + z * 0.05), T * (0.42 + 0.25 * k), T * (0.17 + 0.1 * k), 0.4 - 0.12 * k, '#020306'); n++; } }   // (the pet's shadow far below it in flight)
    for (const dev of S.devs) { if (dev.kind === 'zip') { n += cableShadow(Q, X, dev, T); for (const E of [dev.a, dev.b]) { n += plinth(Q, X, E, T); if (towerPass(S, dev, E) === 'g') { n += tower(Q, X, S, dev, E, T); STATS.towersG++; } } }
      else if (dev.kind === 'launch') { n += pad(Q, X, S, dev, dev.a, T) + pad(Q, X, S, dev, dev.b, T); n += padLight(Q, X, S, dev, dev.a, T) + padLight(Q, X, S, dev, dev.b, T); }
      else if (dev.kind === 'zoom') { n += zoomShadow(Q, X, dev, T); for (const E of [dev.a, dev.b]) { n += gatePlinth(Q, X, E, T); if (towerPass(S, dev, E) === 'g') { n += gateRing(Q, X, S, dev, E, T) + gateLight(Q, X, S, dev, E, T); } } } }
    for (const dev of S.devs) if (dev.kind === 'zip') for (const E of [dev.a, dev.b]) n += boardRing(Q, X, S, dev, E, T);
    return n; }
  function boardRing(Q, X, S, dev, E, T) { const st = dev.st || {}, busy = st.mode === 'ride' || st.mode === 'call', ch = clamp(E === dev.a ? st.chA || 0 : st.chB || 0, 0, 1), bx = X.sx(E.x), by = X.sy(E.y); if (!onScr(X, bx, by, T * 2)) return 0; Q.quad(1113, bx, by, T * 0.62, 0, 0, T * 0.38, GOLD, busy ? 0.55 : 0.85, 10 + ch, E.tx * 0.37, 0); return 1; }
  function over(Q, X) { if (off() || (HAS_W && window.__WV_GL === 0)) return 0; const S = cur(X); if (!S || !BK) return 0; setLand(S); const T = X.Tz(); let n = 0;
    for (const dev of S.devs) if (dev.kind === 'zip') for (const E of [dev.a, dev.b]) if (towerPass(S, dev, E) === 'o') { n += tower(Q, X, S, dev, E, T); STATS.towersO++; }
    for (const dev of S.devs) if (dev.kind === 'zoom') { for (const E of [dev.a, dev.b]) if (towerPass(S, dev, E) === 'o') n += gateRing(Q, X, S, dev, E, T) + gateLight(Q, X, S, dev, E, T); n += zoomTube(Q, X, S, dev, T) + zoomRide(Q, X, S, dev, T); }
    for (const dev of S.devs) if (dev.kind === 'zip') { n += cable(Q, X, S, dev, T); n += trolley(Q, X, S, dev, T); }
    for (const dev of S.devs) if (dev.kind === 'zip') { for (const E of [dev.a, dev.b]) n += towerLight(Q, X, S, dev, E, T); n += trolleyLight(Q, X, S, dev, T); } else if (dev.kind === 'launch') n += trail(Q, X, S, dev, T);
    n += leapArc(Q, X, S, T) + sparksBursts(Q, X, T); STATS.light = n; return n; }
  let HOOKED = false;
  function hook() { if (HOOKED) return true; const C = CP(); if (!C || !C.onGround || !C.onOver) return false; HOOKED = true; C.onGround.push((Q, X) => ground(Q, X)); C.onOver.push((Q, X) => over(Q, X)); return true; }

  /* ======================= the plain 2D (no painter): CATH_ISLES.art ======================= */
  const live = X => { const C = CP(); try { return !!(C && C.live && C.live(X)) && !(HAS_W && window.__WV_GL === 0); } catch (e) { return false; } };
  const rgba = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${clamp(a, 0, 1).toFixed(3)})`; };
  function ground2D(c, X) { if (off()) return; const S = cur(X); if (!S) { BK = null; return; } if (live(X)) return; const B = bake(S); if (!B) return; setLand(S); tick(S); STATS.g2d++; const T = X.Tz(), W = X.W(), Hh = X.H(), ox = X.sx(0), oy = X.sy(0), MW = B.MW;
    c.save(); try {
      // the wash: the shadow and the haze, a flat tone a tile (its corners' mean)
      for (let i = 0; i < B.n; i++) { const k = B.WK[i], x = k % MW, y = (k / MW) | 0, X0 = ox + x * T, Y0 = oy + y * T; if (X0 > W || Y0 > Hh || X0 + T < 0 || Y0 + T < 0) continue; const o = i * 8, s = (B.WV[o] + B.WV[o + 1] + B.WV[o + 2] + B.WV[o + 3]) / 4, h = (B.WV[o + 4] + B.WV[o + 5] + B.WV[o + 6] + B.WV[o + 7]) / 4;
        if (s > 0.02) { c.fillStyle = `rgba(2,3,6,${(s * 0.6).toFixed(3)})`; c.fillRect(X0, Y0, T + 0.5, T + 0.5); } if (h > 0.02) { c.fillStyle = rgba(HAZE, h * 0.28); c.fillRect(X0, Y0, T + 0.5, T + 0.5); } }
      // the cliffs: a slate face with a jagged underside, strata, the gold traces, fading into the storm
      for (const r of B.runs) { const X0 = X.sx(r.x0), X1 = X.sx(r.x1 + 1), Yt = X.sy(r.y + 1 + TOP); if (X1 < 0 || X0 > W || Yt > Hh || Yt + r.D * T < 0) continue;
        const gr = c.createLinearGradient(0, Yt, 0, Yt + r.D * T); gr.addColorStop(0, K2('#36404E')); gr.addColorStop(0.45, K2('#232A36')); gr.addColorStop(1, rgba(CLHAZE, 0)); c.fillStyle = gr;
        c.beginPath(); c.moveTo(X0, Yt); c.lineTo(X1, Yt); const nn = Math.max(2, Math.round((r.x1 + 1 - r.x0) * 3)); for (let j = nn; j >= 0; j--) { const wx = r.x0 + (r.x1 + 1 - r.x0) * j / nn, bs = wx / 2.7 + 0.37, bf = bs - Math.floor(bs) - 0.5, bp = Math.exp(-(bf / 0.17) * (bf / 0.17));
          const e = Math.min((r.fl & 1) ? wx - r.x0 : 9, (r.fl & 2) ? r.x1 + 1 - wx : 9), d = Math.min(r.H, r.D * (0.58 + 0.44 * bp) * lerp(0.4, 1, ss(0, 2.4, e))); c.lineTo(X.sx(wx), Yt + d * T); } c.closePath(); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); for (let d = 0.6; d < r.H * 0.5; d += 0.55) { c.moveTo(X0, Yt + d * T); c.lineTo(X1, Yt + (d + 0.05) * T); } c.stroke();
        c.strokeStyle = rgba(K2('#C8743E'), 0.8); c.lineWidth = Math.max(1, T * 0.06); c.beginPath(); c.moveTo(X0, Yt + 0.24 * T); c.lineTo(X1, Yt + 0.24 * T); c.stroke();
        c.strokeStyle = rgba(GOLD, 0.7); c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); for (let gx = Math.ceil((r.x0 - 1.5) / 6) * 6 + 1.5; gx < r.x1 + 1; gx += 6) { if (gx < r.x0) continue; c.moveTo(X.sx(gx), Yt + 0.1 * T); c.lineTo(X.sx(gx), Yt + Math.min(r.H, r.D * 0.5) * T); } c.stroke(); }
      // the boarding rings and the pads' light rings
      for (const dev of S.devs) if (dev.kind === 'zip') for (const E of [dev.a, dev.b]) { const st = dev.st || {}, ch = clamp(E === dev.a ? st.chA || 0 : st.chB || 0, 0, 1); c.strokeStyle = rgba(GOLD, 0.45 + 0.5 * ch); c.lineWidth = Math.max(1.5, T * 0.06); c.beginPath(); c.ellipse(X.sx(E.x), X.sy(E.y), T * 0.5, T * 0.3, 0, 0, TAU); c.stroke(); }
    } finally { c.restore(); } }
  function end2D(c, Xs, Ys, T, E, dev, X) { if (off() || live(X)) return; setLand(cur(X)); STATS.e2d++; c.save(); try { c.lineJoin = 'round'; c.lineCap = 'round'; const ink = 'rgba(10,12,18,.85)', lw = Math.max(1, T * 0.04);
      if (dev.kind === 'zip') { const Fx = X.sx(E.tx), Fy = X.sy(E.ty), Z = E.z || 2.6, yTop = Fy - (Z - 0.28) * T, yH = Fy - (Z - 0.05) * T, yM1 = Fy - (Z + 1.45) * T;
        c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(Fx + T * 0.25, Fy + T * 0.12, T * 0.8, T * 0.3, 0, 0, TAU); c.fill();
        c.fillStyle = K2('#3A4250'); c.fillRect(Fx - T * 0.48, Fy - T * 0.55, T * 0.96, T * 0.6); c.fillStyle = K2('#262C36'); c.fillRect(Fx - T * 0.48, Fy + T * 0.05, T * 0.96, T * 0.3); c.strokeStyle = ink; c.lineWidth = lw; c.strokeRect(Fx - T * 0.48, Fy - T * 0.55, T * 0.96, T * 0.9);
        c.strokeStyle = rgba(GOLD, 0.8); c.beginPath(); c.moveTo(Fx, Fy - T * 0.5); c.lineTo(Fx, Fy); c.moveTo(Fx - T * 0.4, Fy - T * 0.25); c.lineTo(Fx + T * 0.4, Fy - T * 0.25); c.stroke();
        const gr = c.createLinearGradient(Fx - T * 0.21, 0, Fx + T * 0.21, 0); gr.addColorStop(0, K2('#5A6474')); gr.addColorStop(0.45, K2('#3A4250')); gr.addColorStop(1, K2('#1E242E')); c.fillStyle = gr;
        c.beginPath(); c.moveTo(Fx - T * 0.21, Fy - T * 0.4); c.lineTo(Fx - T * 0.15, yTop); c.lineTo(Fx + T * 0.15, yTop); c.lineTo(Fx + T * 0.21, Fy - T * 0.4); c.closePath(); c.fill(); c.strokeStyle = ink; c.stroke();
        c.strokeStyle = K2('#C8743E'); c.lineWidth = T * 0.08; for (const f of [0.18, 0.52, 0.84]) { const yb = lerp(Fy - T * 0.4, yTop, f), w = T * 0.21 * lerp(1, 0.7, f) + T * 0.03; c.beginPath(); c.moveTo(Fx - w, yb); c.lineTo(Fx + w, yb); c.stroke(); }
        c.fillStyle = K2('#2A2E36'); c.fillRect(Fx - T * 0.26, yH - T * 0.14, T * 0.52, T * 0.4); c.fillStyle = K2('#D8A84E'); c.fillRect(Fx - T * 0.26, yH - T * 0.27, T * 0.52, T * 0.14); c.strokeStyle = ink; c.lineWidth = lw; c.strokeRect(Fx - T * 0.26, yH - T * 0.27, T * 0.52, T * 0.53);
        const A = scr(X, cablePt(dev, E === dev.a ? 0 : 1)); c.strokeStyle = K2('#2A2E36'); c.lineWidth = T * 0.08; c.beginPath(); c.moveTo(Fx, yH); c.lineTo(A[0], A[1]); c.stroke(); c.fillStyle = K2('#D8A84E'); c.beginPath(); c.arc(A[0], A[1], T * 0.2, 0, TAU); c.fill(); c.strokeStyle = ink; c.lineWidth = lw; c.stroke();
        c.strokeStyle = K2('#C8743E'); c.lineWidth = T * 0.06; c.beginPath(); c.moveTo(Fx, yH - T * 0.26); c.lineTo(Fx, yM1); c.stroke(); c.lineWidth = T * 0.04; for (let i = 0; i < 4; i++) { const yy = lerp(yH - T * 0.26, yM1, 0.28 + i * 0.07); c.beginPath(); c.ellipse(Fx, yy, T * 0.13, T * 0.05, 0, 0, TAU); c.stroke(); }
        c.fillStyle = K2('#E8C060'); c.beginPath(); c.arc(Fx, yM1, T * 0.075, 0, TAU); c.fill(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(GOLD, 0.3); c.beginPath(); c.arc(Fx, yM1, T * 0.3, 0, TAU); c.fill(); }
      else if (dev.kind === 'zoom') { const p = tubePt(dev, E === dev.a ? 0 : 1), C = scr(X, p), Fx = X.sx(E.x), Fy = X.sy(E.y), R = RG, [ux, uy] = ringAxes(X, dev, E, R, T), st = dev.st || {}, side = E === dev.a ? 'a' : 'b', rdy = st.mode === 'ready' && st.at === side ? 1 : 0.3;   // (v490 WV)
        c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(Fx + T * 0.2, Fy + T * 0.12, T * 0.95, T * 0.34, 0, 0, TAU); c.fill(); c.fillStyle = K2('#3A4250'); c.fillRect(Fx - T * 0.62, Fy - T * 0.38, T * 1.24, T * 0.44); c.fillStyle = K2('#262C36'); c.fillRect(Fx - T * 0.62, Fy + T * 0.06, T * 1.24, T * 0.26);
        c.save(); c.translate(C[0], C[1]); c.transform(ux / (R * T), uy / (R * T), 0, 1, 0, 0); c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(PL.zoom, 0.18 + 0.3 * rdy); c.beginPath(); c.arc(0, 0, R * T * 0.74, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
        c.strokeStyle = K2('#262C36'); c.lineWidth = R * T * 0.26; c.beginPath(); c.arc(0, 0, R * T * 0.86, 0, TAU); c.stroke(); c.strokeStyle = K2('#C8743E'); c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.arc(0, 0, R * T * 0.97, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, R * T * 0.75, 0, TAU); c.stroke(); c.restore(); }
      else if (dev.kind === 'launch') { const Cx = X.sx(E.x), Cy = X.sy(E.y), st = dev.st || {}, at = st.at === 'b' ? dev.b : dev.a, ch = at === E && st.mode === 'charge' ? clamp(st.charge || 0, 0, 1) : 0;
        c.fillStyle = K2('#262C36'); c.beginPath(); c.ellipse(Cx, Cy + T * 0.14, T * 1.02, T * 0.62, 0, 0, TAU); c.fill(); c.fillStyle = K2('#3A4250'); c.beginPath(); c.ellipse(Cx, Cy, T * 1.0, T * 0.6, 0, 0, TAU); c.fill(); c.strokeStyle = K2('#D8A84E'); c.lineWidth = Math.max(1.5, T * 0.06); c.stroke();
        c.strokeStyle = K2('#C8743E'); c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); for (let a = 0; a < TAU * 3; a += 0.2) { const rr = 0.25 + 0.55 * a / (TAU * 3); const px = Cx + Math.cos(a) * T * rr, py = Cy + Math.sin(a) * T * 0.6 * rr; if (a === 0) c.moveTo(px, py); else c.lineTo(px, py); } c.stroke();
        for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(Cx, Cy - i * T * 0.06 * (1 - 0.65 * ch), T * 0.42, T * 0.25, 0, 0, TAU); c.stroke(); }
        c.fillStyle = K2('#D8A84E'); c.beginPath(); c.ellipse(Cx, Cy - T * 0.16, T * 0.34, T * 0.2, 0, 0, TAU); c.fill(); c.strokeStyle = ink; c.lineWidth = lw; c.stroke();
        for (const a of [0.785, 2.356, 3.927, 5.498]) { const px = Cx + Math.cos(a) * T * 0.86, py = Cy + Math.sin(a) * T * 0.53; c.strokeStyle = K2('#C8743E'); c.lineWidth = T * 0.055; c.beginPath(); c.moveTo(px, py); c.lineTo(px, py - T * 0.4); c.stroke(); c.fillStyle = K2('#E8C060'); c.beginPath(); c.arc(px, py - T * 0.42, T * 0.055, 0, TAU); c.fill(); }
        if (ch > 0) { c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba(GOLD, 0.35 * ch); c.beginPath(); c.ellipse(Cx, Cy, T * 1.0, T * 0.6, 0, 0, TAU); c.fill(); } }
    } finally { c.restore(); } }
  function over2D(c, X) { if (off()) return; const S = cur(X); if (!S || live(X)) return; setLand(S); STATS.o2d++; const T = X.Tz(), me = X.me, R = ride(S); c.save(); try { c.lineCap = 'round'; c.lineJoin = 'round';
      for (const dev of S.devs) { if (dev.kind !== 'zip') continue; const n = 20; c.strokeStyle = K2('#7A4424'); c.lineWidth = Math.max(1.5, T * 0.075); c.beginPath(); for (let i = 0; i <= n; i++) { const p = scr(X, cablePt(dev, i / n)); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.stroke();
        c.strokeStyle = rgba(GOLD_HI, 0.5); c.lineWidth = Math.max(1, T * 0.025); c.stroke();
        const st = dev.st || {}, u = clamp(st.u || 0, 0, 1), p = scr(X, cablePt(dev, u)), riding = R && R.dev === dev && R.kind === 'zip'; let gx = p[0], gy = p[1] + T * 0.62; if (riding && me) { gx = X.sx(me.x); gy = X.sy(me.y) - ((me.z || 0) + petH(me) * 0.9) * T; }
        c.strokeStyle = K2('#2A2E36'); c.lineWidth = T * 0.05; c.beginPath(); c.moveTo(p[0], p[1] + T * 0.08); c.lineTo(gx, gy); c.stroke(); c.strokeStyle = K2('#D8A84E'); c.lineWidth = T * 0.065; c.beginPath(); c.moveTo(gx - T * 0.2, gy); c.lineTo(gx + T * 0.2, gy); c.stroke();
        c.fillStyle = K2('#2A2E36'); c.fillRect(p[0] - T * 0.2, p[1] - T * 0.02, T * 0.4, T * 0.14); c.fillStyle = K2('#E8C060'); for (const s of [-1, 1]) { c.beginPath(); c.arc(p[0] + s * T * 0.15, p[1] - T * 0.04, T * 0.08, 0, TAU); c.fill(); } }
      c.globalCompositeOperation = 'lighter';
      for (const dev of S.devs) { if (dev.kind !== 'zoom') continue; const n = 16; c.beginPath(); for (let i = 0; i <= n; i++) { const p = scr(X, tubePt(dev, i / n)); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }   // (v490 WV: the rail, a band of violet light)
        c.strokeStyle = rgba(PL.zoom, 0.22); c.lineWidth = T * 0.5; c.stroke(); c.strokeStyle = rgba(PL.zoom, 0.6); c.lineWidth = Math.max(1, T * 0.06); c.stroke();
        const st = dev.st || {}; if (R && R.dev === dev && R.kind === 'zoom' && R.ph === 'zoom' && me) { const u = clamp(st.u != null ? st.u : R.u, 0, 1), sg = R.from === 'b' ? 1 : -1, du = Math.min(0.5, 7 / Math.max(4, dev.len || 10)); c.lineCap = 'round'; for (let k = 0; k < 6; k++) { const a = scr(X, zoomPt(dev, clamp(u + sg * du * k / 6, 0, 1))), b = scr(X, zoomPt(dev, clamp(u + sg * du * (k + 1) / 6, 0, 1))); c.strokeStyle = rgba(PL.zoom, 0.7 * (1 - k / 6)); c.lineWidth = T * 0.3 * (1 - k / 6); c.beginPath(); c.moveTo(a[0], a[1] - T * 0.35); c.lineTo(b[0], b[1] - T * 0.35); c.stroke(); } } }
      c.lineCap = 'butt'; for (const dev of S.devs) { const tr = TR.get(dev); if (!tr || tr.pts.length < 6) continue; const m = tr.pts.length / 3; for (let i = 1; i < m; i++) { const k = (i / m) * clamp(tr.fade, 0, 1); c.strokeStyle = rgba(GOLD, 0.6 * k); c.lineWidth = Math.max(1, T * 0.14 * (i / m)); c.beginPath(); c.moveTo(X.sx(tr.pts[i * 3 - 3]), X.sy(tr.pts[i * 3 - 2]) - tr.pts[i * 3 - 1] * T); c.lineTo(X.sx(tr.pts[i * 3]), X.sy(tr.pts[i * 3 + 1]) - tr.pts[i * 3 + 2] * T); c.stroke(); } }
      c.lineWidth = Math.max(1, T * 0.03); for (const s of P) { const k = (1 - s.t / s.life) * s.k; c.strokeStyle = rgba(SPARK, 0.9 * k); c.beginPath(); c.moveTo(X.sx(s.px), X.sy(s.py) - s.pz * T); c.lineTo(X.sx(s.x), X.sy(s.y) - s.z * T); c.stroke(); }
      for (const b of BURST) { const u = b.t / b.life, x = X.sx(b.x), y = X.sy(b.y) - b.z * T; c.strokeStyle = rgba(GOLD, 0.8 * (1 - u)); c.lineWidth = Math.max(1.5, T * 0.08 * (1 - u)); c.beginPath(); c.ellipse(x, y, T * (0.3 + 1.6 * u), T * (0.18 + 1.0 * u), 0, 0, TAU); c.stroke(); c.fillStyle = rgba(GOLD_HI, 0.5 * (1 - u) * (1 - u)); c.beginPath(); c.arc(x, y - T * 0.3, T * 0.8 * (1 - u * 0.5), 0, TAU); c.fill(); }
    } finally { c.restore(); } }
  const ART = { ground: (c, X) => ground2D(c, X), drawEnd: (c, Xs, Ys, T, E, dev, X) => end2D(c, Xs, Ys, T, E, dev, X), over: (c, X) => over2D(c, X), wv: true };
  // (the stage closes: drop the floor's bake and the live bits; DunWorld.dropProps is called by the engine when a stage is left)
  function release() { BK = null; LAST = null; P.length = 0; EVS.clear(); TR.clear(); BURST.length = 0; LEAP.pts.length = 0; LEAP.R = null; HOPSET = false; }
  function hookDrop() { try { if (typeof DunWorld === 'undefined' || !DunWorld.dropProps || DunWorld.dropProps.__wv) return; const od = DunWorld.dropProps, f = function () { try { return od.apply(this, arguments); } finally { release(); } }; for (const k in od) f[k] = od[k]; f.__wv = 1; DunWorld.dropProps = f; } catch (e) {} }
  function install() { hook(); hookDrop(); const C = CI(); if (C && !off() && (!C.art || !C.art.wv)) C.art = ART; return !!(C && C.art === ART); }
  if (!install() && typeof setTimeout === 'function') { let n = 0; const again = () => { if (!install() && ++n < 40) setTimeout(again, 250); }; setTimeout(again, 0); }
  // (20zzk4's abyss light asks this: the tiles its clouds leave out, or null)
  function skyMask(X) { if (off() || (HAS_W && window.__WV_GL === 0) || !BK) return null; const S = cur(X); return S && S.M === BK.M ? BK.mk : null; }
  return { STATS, DEP, TOP, bake, skyMask, release, ground, over, ground2D, over2D, end2D, install, ART, get BK() { return BK; }, P, TR, BURST, cur };
})();
if (typeof window !== 'undefined') window.STORM_ISLES_GL = STORM_ISLES_GL;
