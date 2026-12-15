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
   and a ride's own leaping phases): a short ribbon of the land's light under the leaping pet, a puff of light where it takes off.
   v491 WV: behind the islands an abstract ethereal backdrop per land (backdrop(), asked first by 20zzk4's far views) in place of the
   far architecture and the abyss's light rectangles. v492 WV: the backdrop's veils one repeating pattern (no tile seams); the 2D wash
   smooth (baked, bilinear); every ray feathered (tower tips, motor sparks, prongs and zaps soft fading rays, no jagged bolts; the cable's
   pulse cross-faded link to link; shadow lines feathered at their ends; the zoom rail and its streak fade in at their ends); BRIDGES one
   finished span each (bridgeSpan: shadow, (v493: no underside) bevelled deck with parapets, coping, posts and inlay, a landing slab and
   finials at each end; the land's bridge texture is left off their tiles, ownsBridge); the Crypt's arrow / flame throwers in Dark's look. */
var STORM_ISLES_GL = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const off = () => HAS_W && (window.__WV === 0);
  const CP = () => (typeof CATH_PROPS !== 'undefined' && CATH_PROPS ? CATH_PROPS : null);
  const CI = () => (typeof CATH_ISLES !== 'undefined' && CATH_ISLES ? CATH_ISLES : null);
  const lowFx = () => { const P = CP(); if (P && P.lowFx) return P.lowFx(); try { return !!(typeof st !== 'undefined' && st && st.lowFx); } catch (e) { return false; } };
  const still = () => { const P = CP(); if (P && P.stillFx) return P.stillFx(); try { return !!(typeof reduceMotion !== 'undefined' && reduceMotion); } catch (e) { return false; } };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hh = (a, b, s) => { let n = (a * 374761393 + b * 668265263 + (s | 0) * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const XR = { ends: {}, tracks: {}, zip: {}, cap: {}, under: null, over: null, ring: {} };   // v521 SR: outside ride painters (20zzk3f, Rift 4's rides)
  const TG = () => (typeof T_GAP !== 'undefined' ? T_GAP : 2), TB = () => (typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : 5), TSo = () => (typeof T_SOLID !== 'undefined' ? T_SOLID : 0);
  const STATS = { frames: 0, wash: 0, cliffs: 0, parts: 0, light: 0, sparks: 0, bakes: 0, bakeMs: 0, g2d: 0, o2d: 0, e2d: 0, towersG: 0, towersO: 0 };
  // the levels' cliffs: full depth under the rim's arcade (tiles), the face's top under the edge (XE's arcade is 1.25 tall)
  const DEP = [2.0, 3.6, 5.6], TOP = 0.15;   /* v493 WV: the footing starts right under the cornice (20zzk3 lays only the cornice of its cliff texture now: no arcade of teeth) */
  let HAZE = '#56688A', CLHAZE = '#141C2A', GOLD = '#FFD447', GOLD_HI = '#FFF3B8', SPARK = '#FFE79A'; const WHITE = '#FFFFFF';
  /* (v490 WV) the islands of all three dungeons, each in its land's own matter and light (WV-FX 1111 / 1112 take the land's index):
     storm  the Storm Belfry: slate, copper, brass, gunmetal; electric gold light (v488)
     light  the Radiant Nave: white marble, rose gold, pale gold, pearl; pink-white light, a rose mist over the low islands
     dark   the Eclipsed Crypt: obsidian, violet silver, silver, black lacquer; violet light, an ink-violet mist (and the zooming machine) */
  const PALS = {
    storm: { i: 0, glow: '#FFD447', hi: '#FFF3B8', spark: '#FFE79A', haze: '#56688A', cl: '#141C2A', zoom: '#B48CFF', c2: null },
    light: { i: 1, glow: '#FFB3E0', hi: '#FFF0F8', spark: '#FFD8EE', haze: '#F4D2E4', cl: '#6A4262' /* v491 WV: toward the backdrop's rose-mauve */, zoom: '#FFB3E0',
      c2: { '#3A4250': '#E8E0E4', '#262C36': '#C8B8C2', '#5A6474': '#F6F0F2', '#1E242E': '#B8A6B2', '#C8743E': '#E8A49A', '#2A2E36': '#E6E0EA', '#D8A84E': '#F2D49A', '#E8C060': '#FFE8C0', '#7A4424': '#C88A80', '#36404E': '#F0E8EC', '#232A36': '#D8C8D2' } },
    dark: { i: 2, glow: '#B9A4FF', hi: '#ECE4FF', spark: '#CDBEFF', haze: '#3C2E6E', cl: '#0A0716', zoom: '#B48CFF',
      c2: { '#3A4250': '#1A1428', '#262C36': '#0E0A18', '#5A6474': '#2E2448', '#1E242E': '#08060E', '#C8743E': '#9C90C8', '#2A2E36': '#120E1C', '#D8A84E': '#C8C4DC', '#E8C060': '#E4E0F4', '#7A4424': '#7A6AA8', '#36404E': '#221A36', '#232A36': '#120C20' } },
    garden: { i: 3, glow: '#B8F5C8', hi: '#F2FFE8', spark: '#E8FFC8', haze: '#6A4E86', cl: '#1E0F26', zoom: '#B8F5C8',   // v500 EO: the Egg Orchard: earth, roots, glowing moss
      c2: { '#3A4250': '#5A3A2A', '#262C36': '#3A2418', '#5A6474': '#7A5236', '#1E242E': '#2A180E', '#C8743E': '#6FBF6A', '#2A2E36': '#3A2A1E', '#D8A84E': '#F2D8A1', '#E8C060': '#FFE9B8', '#7A4424': '#4C8A3E', '#36404E': '#4A3020', '#232A36': '#2A1A12' } } };
  PALS.garden2 = Object.assign({}, PALS.garden, { glow: '#A8FFF0', hi: '#EFFFFC', spark: '#E0FFF6', zoom: '#A8FFF0' });   // v502 EO: the Glassless Conservatory; v503 EO: floating rock over the stars again, its mist purple (the user: no water)
  PALS.garden3 = Object.assign({}, PALS.garden, { glow: '#AFC6FF', hi: '#EEF3FF', spark: '#DCE6FF', haze: '#4E5A96', cl: '#0E1430', zoom: '#EAF2FF' });   // v502 EO: the Thorn Walks
  PALS.foundry = Object.assign({}, PALS.garden, { i: 0, glow: '#FFB066', hi: '#FFF0DC', spark: '#FFD8A8', haze: '#1C3A44', cl: '#05121A', zoom: '#7FE0E8' });   // v505 BF: the Bell Foundry Undercroft's bunkers: concrete, riveted iron, molten light
  PALS.gale = Object.assign({}, PALS.garden, { i: 0, glow: '#B9C8FF', hi: '#F0F4FF', spark: '#DCE6FF', haze: '#3A4466', cl: '#0E1222', zoom: '#E4ECFF' });   // v505 BF: the Storm Galleries' platforms: wet slate in the storm
  PALS.ember = Object.assign({}, PALS.garden, { i: 0, glow: '#FFB066', hi: '#FFF0DC', spark: '#FFD08A', haze: '#3A1408', cl: '#140504', zoom: '#FFB066',   // v508 RZ: Rift 0's lava islands: basalt and embers
    c2: { '#3A4250': '#3A2E2A', '#262C36': '#221814', '#5A6474': '#5A4A42', '#1E242E': '#160E0A', '#C8743E': '#FF7A2A', '#2A2E36': '#2A201C', '#D8A84E': '#FFB066', '#E8C060': '#FFD08A', '#7A4424': '#7A3018', '#36404E': '#3A2C26', '#232A36': '#1E1612' } });
  PALS.rime = Object.assign({}, PALS.ember, { glow: '#BFE8FF', hi: '#F0FAFF', spark: '#DFF4FF', haze: '#1C2A3A', cl: '#060C14', zoom: '#BFE8FF' });   // v508 RZ: the Rimebound Forge's frosted iron-blue rock
  PALS.glass = Object.assign({}, PALS.ember, { glow: '#FF8AA8', hi: '#FFE8EE', spark: '#FFC2D2', haze: '#3A0C18', cl: '#120306', zoom: '#FF8AA8' });   // v508 RZ: the Glass Heart's obsidian
  PALS.sand = Object.assign({}, PALS.ember, { glow: '#FFD08A', hi: '#FFF4DC', spark: '#FFE6B0', haze: '#6A3A2A', cl: '#2A1410', zoom: '#62BFC9' });   // v509 DS: Rift 3's Buried Road: dusk sand and violet basalt
  PALS.rust = Object.assign({}, PALS.ember, { glow: '#FF8A5A', hi: '#FFEADC', spark: '#FFC8A8', haze: '#5A2414', cl: '#200A06', zoom: '#FF5FC4' });   // v509 DS: the Rust Flats' red mesas
  PALS.bone = Object.assign({}, PALS.ember, { glow: '#7CFF6A', hi: '#EEFFE8', spark: '#C8FFC0', haze: '#1A2440', cl: '#060A18', zoom: '#7CFF6A' });   // v509 DS: the Moonlit Barrows' night stone and soulfire
  PALS.hour = Object.assign({}, PALS.garden, { i: 0, glow: '#E8CF8E', hi: '#FFF6DC', spark: '#F2E2B0', haze: '#1C2236', cl: '#05070E', zoom: '#E8CF8E' });   // v521 SP: Rift 4's Clockless Hall: blue-black tomb masonry, old gold
  PALS.stair = Object.assign({}, PALS.garden, { i: 0, glow: '#C9B0FF', hi: '#F4ECFF', spark: '#E2D4FF', haze: '#241A44', cl: '#07040C', zoom: '#C9B0FF' });   // v521 SP: the Corner Kennels: violet stone hung in a starless void
  const isGL = l => l === 'hour' || l === 'stair' || l === 'garden' || l === 'garden2' || l === 'garden3' || l === 'foundry' || l === 'gale' || l === 'ember' || l === 'rime' || l === 'glass' || l === 'sand' || l === 'rust' || l === 'bone';   // v502 EO: the garden's three lands; v505 BF: and the Belfry's two (drawn the same way, in their own matter)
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
    const lvOf = new Int8Array(N).fill(-1), isOf = new Int16Array(N).fill(-1), BRT = new Set(); for (const d of S.devs || []) if (d.kind === 'bridge' && d.tiles) for (const k of d.tiles) BRT.add(k);
    if (I.of) for (let k = 0; k < N; k++) { const i = I.of[k]; if (i >= 0 && I.list[i]) { lvOf[k] = I.list[i].level | 0; isOf[k] = i; } }
    for (const L of I.list) for (const k of (L.tiles || [])) if (lvOf[k] < 0) { lvOf[k] = L.level | 0; isOf[k] = L.id; }
    const gap = k => G[k] === tg || (G[k] === tb && BRT.has(k)) /* v492 WV: an island bridge's tiles are open abyss to the cliffs, the mask and the shadow (its span is laid over them whole) */, ground = k => G[k] !== tg && !(G[k] === ts && !(PR && PR.has && PR.has(k)));
    // the cliffs: every island tile with open abyss under it; the face runs down until the first thing that is not abyss
    const edges = [], edgeAt = new Map();
    for (let x = 0; x < MW; x++) for (let y = 0; y < MH - 1; y++) { const k = y * MW + x; if (lvOf[k] < 0 || !ground(k) || (G[k] === tb && BRT.has(k)) || !gap(k + MW)) continue;   /* v492 WV: a stray bridge tile is island floor */
      let c = 0, yy = y + 1; for (; yy < MH && gap(yy * MW + x); yy++) c++; if (yy >= MH) c = 99;
      const lv = clamp(lvOf[k], 0, 2); if (c - TOP - 0.06 < 0.35) continue;
      const e = { x, y, lv, is: isOf[k], c, D: DEP[lv] }; edges.push(e); edgeAt.set(k, e); }
    /* v493 WV: each island's KEEL: its base line (its lowest rim) and its width; every face under it runs down to one smooth rounded
       underside (no face cut short at a step, no gaps between steps), so H is set per edge from the base line */
    const KL = new Map(); for (const e of edges) { let q = KL.get(e.is); if (!q) KL.set(e.is, q = { y: e.y, x0: e.x, x1: e.x }); q.y = Math.max(q.y, e.y); q.x0 = Math.min(q.x0, e.x); q.x1 = Math.max(q.x1, e.x); }
    for (const e of edges) { const q = KL.get(e.is), kb = q.y - e.y, H = Math.min(15.5, kb + 0.35 + e.D + 0.1, e.c - TOP - 0.06); e.H = Math.round(H * 16) / 16; e.kb = kb; e.kcx = (q.x0 + q.x1 + 1) / 2; e.khw = Math.min(30, (q.x1 + 1 - q.x0) / 2 + 0.25); }
    edges.sort((p, q) => p.y - q.y || p.x - q.x);
    const runs = []; let r = null;
    for (const e of edges) { if (r && e.y === r.y && e.x === r.x1 + 1 && e.is === r.is && e.H === r.H && e.x - r.x0 < 60) { r.x1 = e.x; continue; } r = { x0: e.x, x1: e.x, y: e.y, lv: e.lv, is: e.is, H: e.H, D: e.D, kb: e.kb, kcx: e.kcx, khw: e.khw }; runs.push(r); }
    const colHas = new Set(); for (const e of edges) colHas.add(e.is * 4096 + e.x);   /* v493 WV: an end is free only where the island's footing ends (no edge of it in that column in any row): a step's end joins the next row's face under the shared keel */
    for (const q of runs) q.fl = (colHas.has(q.is * 4096 + q.x0 - 1) ? 0 : 1) + (colHas.has(q.is * 4096 + q.x1 + 1) ? 0 : 2);
    // the sky's mask: the abyss tiles behind the faces' upright part (20zzk4 lays no clouds there, so a face reads down to its foot)
    const MASK = new Uint8Array(N); for (const q of runs) for (let x = q.x0; x <= q.x1; x++) { const end = Math.min((q.fl & 1) ? x - q.x0 + 0.5 : 9, (q.fl & 2) ? q.x1 - x + 0.5 : 9), dd = (TOP + q.H * 0.72) * (end < 1.2 ? 0.55 : 1);
      for (let y = q.y + 1; y <= q.y + 1 + Math.floor(dd) && y < MH; y++) { const k = y * MW + x; if (gap(k)) MASK[k] = 1; } }
    // the shadow on the abyss: each island's tiles cast down (by its cliff and a little more) and right, blurred twice; open abyss only
    const F = new Float32Array(N), F2 = new Float32Array(N);
    for (const L of I.list) { const lv = clamp(L.level | 0, 0, 2), D = DEP[lv], ox = Math.round(0.35 * D + 0.6), oy = Math.round(1.0 + 1.25 + D * 0.9 + 0.8), k0 = 0.5 + 0.14 * lv;
      for (const k of (L.tiles || [])) { const x = k % MW + ox, y = ((k / MW) | 0) + oy; if (x < MW && y < MH) { const j = y * MW + x; if (F[j] < k0) F[j] = k0; } } }
    const blur = (A, B) => { for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { let s = 0, n = 0; for (let d = -2; d <= 2; d++) { const xx = x + d; if (xx < 0 || xx >= MW) continue; s += A[y * MW + xx]; n++; } B[y * MW + x] = s / n; }
      for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { let s = 0, n = 0; for (let d = -2; d <= 2; d++) { const yy = y + d; if (yy < 0 || yy >= MH) continue; s += B[yy * MW + x]; n++; } A[y * MW + x] = s / n; } };
    blur(F, F2); blur(F, F2);
    // the corners: a tile's four corners averaged from the four tiles round each (so neighbours join); the haze only where all four
    // tiles round a corner are ground of one level (it feathers out inside each island's rim)
    const CW = MW + 1, CS = new Float32Array(CW * (MH + 1)), CH = new Float32Array(CW * (MH + 1)), HZ = [1, 0.3, 0];
    for (let cy = 0; cy <= MH; cy++) for (let cx = 0; cx <= MW; cx++) { let s = 0, n = 0, hv = 9, ok = true;
      for (let q = 0; q < 4; q++) { const x = cx - 1 + (q & 1), y = cy - 1 + (q >> 1); if (x < 0 || y < 0 || x >= MW || y >= MH) { ok = false; continue; } const k = y * MW + x; s += F[k]; n++;
        if (lvOf[k] < 0 || !ground(k) || (G[k] === tb && BRT.has(k))) ok = false; else hv = Math.min(hv, HZ[clamp(lvOf[k], 0, 2)]); }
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
      const hw = (r.x1 + 1 - r.x0) / 2, mid = r.x0 + hw; Q.quad(1111, (X0 + X1) / 2, (Yt + Yb) / 2, (X1 - X0) / 2, 0, 0, (Yb - Yt) / 2, CLHAZE, 1, Math.round(mid * 2) + 1024 * Math.round(r.khw * 2), Math.round(hw * 4) + 256 * Math.round(r.H * 16) + 65536 * Math.round(clamp(r.kcx - mid, -60, 60) * 2 + 128), Math.round(r.D * 16) + 256 * r.fl + 1024 * r.lv + 4096 * PI + 16384 * Math.round(r.kb * 4)); n++; }   /* v493 WV: the footing's packing (20k6h 1111) */
    STATS.cliffs = n; return n; }

  // ---- a bridge between islands of two levels is a STAIR: treads across it, each a gold nosing over the shadow of its riser ----
  const lvE = (S, E) => E.level != null ? E.level : (S.I.list[E.isle] ? S.I.list[E.isle].level : 0);
  function stairs(Q, X, S, dev, T) { const la = lvE(S, dev.a), lb = lvE(S, dev.b); if (la === lb) return 0; const lo = la < lb ? dev.a : dev.b, hi = la < lb ? dev.b : dev.a;
    const dx = hi.x - lo.x, dy = hi.y - lo.y, L = Math.hypot(dx, dy); if (L < 1) return 0; const ux = dx / L, uy = dy / L, px = -uy, py = ux, m = Math.floor(L / 0.42); let n = 0;
    if (!onScr(X, X.sx((lo.x + hi.x) / 2), X.sy((lo.y + hi.y) / 2), T * (L / 2 + 2))) return 0;
    for (let i = 1; i < m; i++) { const f = i / m, cx = lo.x + dx * f, cy = lo.y + dy * f, a = X.sx(cx - px * BRW * 0.66), b = X.sy(cy - py * BRW * 0.66), c = X.sx(cx + px * BRW * 0.66), d = X.sy(cy + py * BRW * 0.66);   /* v492 WV: inside the parapets */
      const sx2 = -ux * T * 0.06, sy2 = -uy * T * 0.06, LL = Math.hypot(c - a, d - b) || 1, w = T * 0.11;
      Q.quad(1112, (a + c) / 2 + sx2, (b + d) / 2 + sy2, (c - a) / 2, (d - b) / 2, -(d - b) / LL * w, (c - a) / LL * w, '#020306', 0.55, 6, 0, 0);   // (the riser's shadow on the lower side)
      Q.beam(a, b, c, d, Math.max(1, T * 0.03), GOLD, 0.3 + 0.25 * f); n += 2; }
    return n; }
  /* ---- (v492 WV) a bridge between two islands: ONE finished span in place of the tiles' cut texture (the user: "the edges are too sharp,
     looks like it was cropped off"). The cathedral's bridge texture is left off its tiles (20zzk3 asks ownsBridge) and the span is laid
     here, straight from end to end: its soft shadow on the deep (v493 WV: no arched underside), the deck (bevelled plates, a
     parapet down each side with a gold coping and posts, a lit inlay), a rounded landing slab at each end set into the island's rim
     with two finials. GPU: WV-FX 1112 mode 7 (+ mode 6 the shadow), 5 to 9 quads a bridge; 2D: the same shapes, plain. ---- */
  const BRW = 0.78;   // (its half width, tiles: the tiles laid for it are about this wide along a slant)
  function brGeo(dev) { const a = dev.a, b = dev.b, dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1; return { a, b, ux: dx / L, uy: dy / L, L, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, hl: L / 2 + 0.3 }; }
  function bridgeSpan(Q, X, S, dev, T) { const G = brGeo(dev), cx = X.sx(G.cx), cy = X.sy(G.cy); if (!onScr(X, cx, cy, T * (G.hl + 3))) return 0;
    const ux = G.ux, uy = G.uy, an = Math.atan2(uy, ux), hl = G.hl * T, hw = BRW * T, md = 7 + 128 * PI; let n = 0;
    Q.quad(1112, cx + T * 0.3, cy + T * 1.15, ux * hl, uy * hl, -uy * hw * 1.15, ux * hw * 1.15, '#020306', 0.42, 6, 3, 0); n++;   // (its shadow far below)
    /* (v493 WV: no underside / arches under the span: the user, "the bridges doesn't need these weird legs at all": it floats, its soft shadow far below) */
    Q.quad(1112, cx, cy, ux * hl, uy * hl, -uy * hw, ux * hw, WHITE, 1, md, G.hl / BRW, an); n++;
    for (const [E, s] of [[G.a, -1], [G.b, 1]]) { const ox = X.sx(E.x) + ux * s * T * 0.2, oy = X.sy(E.y) + uy * s * T * 0.2, la = T * 0.5, wa = hw * 1.3;   // (the landing slabs and their finials)
      Q.quad(1112, ox, oy, ux * la, uy * la, -uy * wa, ux * wa, WHITE, 1, md, la / wa, an + 10); n++;
      for (const q of [-1, 1]) { const fx = ox - ux * s * T * 0.22 - uy * q * wa * 0.86, fy = oy - uy * s * T * 0.22 + ux * q * wa * 0.86; ball(Q, fx, fy - T * 0.06, T * 0.1, MT.brass, WHITE); n++; } }
    return n; }
  function bridge2D(c, X, dev, T) { const G = brGeo(dev), cx = X.sx(G.cx), cy = X.sy(G.cy); if (!onScr(X, cx, cy, T * (G.hl + 3))) return;
    const ux = G.ux, uy = G.uy, an = Math.atan2(uy, ux), hl = G.hl * T, hw = BRW * T;
    const rr = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    c.save(); c.translate(cx + T * 0.3, cy + T * 1.15); c.rotate(an); c.fillStyle = 'rgba(2,3,6,.26)'; rr(-hl, -hw, hl * 2, hw * 2, hw); c.fill(); c.restore();
    /* (v493 WV: no underside in 2D either) */
    c.save(); c.translate(cx, cy); c.rotate(an);
    { const g = c.createLinearGradient(0, -hw, 0, hw); g.addColorStop(0, K2('#5A6474')); g.addColorStop(0.5, K2('#3A4250')); g.addColorStop(1, K2('#262C36')); c.fillStyle = g; rr(-hl, -hw, hl * 2, hw * 2, hw * 0.34); c.fill(); }
    c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = Math.max(1, T * 0.025); c.beginPath(); for (let x = -hl + hw * 0.9; x < hl; x += hw * 0.9) { c.moveTo(x, -hw * 0.7); c.lineTo(x, hw * 0.7); } c.stroke();
    for (const s of [-1, 1]) { c.fillStyle = K2('#262C36'); c.fillRect(-hl + hw * 0.2, s > 0 ? hw * 0.7 : -hw, hl * 2 - hw * 0.4, hw * 0.3); c.strokeStyle = K2('#D8A84E'); c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); c.moveTo(-hl + hw * 0.2, s * hw * 0.85); c.lineTo(hl - hw * 0.2, s * hw * 0.85); c.stroke();
      c.fillStyle = K2('#E8C060'); for (let x = -hl + hw * 0.7; x < hl - hw * 0.3; x += hw * 1.4) { c.beginPath(); c.arc(x, s * hw * 0.85, T * 0.07, 0, TAU); c.fill(); } }
    c.fillStyle = rgba(GOLD, 0.7); for (let x = -hl + hw * 0.45; x < hl; x += hw * 0.9) { c.beginPath(); c.moveTo(x - hw * 0.15, 0); c.lineTo(x, -hw * 0.1); c.lineTo(x + hw * 0.15, 0); c.lineTo(x, hw * 0.1); c.closePath(); c.fill(); }
    c.restore();
    for (const [E, s] of [[G.a, -1], [G.b, 1]]) { const ox = X.sx(E.x) + ux * s * T * 0.2, oy = X.sy(E.y) + uy * s * T * 0.2, la = T * 0.5, wa = hw * 1.3; c.save(); c.translate(ox, oy); c.rotate(an);
      c.fillStyle = K2('#3A4250'); rr(-la, -wa, la * 2, wa * 2, la * 0.6); c.fill(); c.strokeStyle = K2('#D8A84E'); c.lineWidth = Math.max(1, T * 0.04); rr(-la + T * 0.08, -wa + T * 0.08, la * 2 - T * 0.16, wa * 2 - T * 0.16, la * 0.45); c.stroke();
      c.fillStyle = K2('#E8C060'); for (const q of [-1, 1]) { c.beginPath(); c.arc(-s * T * 0.22, q * wa * 0.86 - T * 0.06, T * 0.1, 0, TAU); c.fill(); } c.restore(); } }
  // (the bridge's tiles are ours to draw: the land's bridge texture leaves them alone, 20zzk3)
  let OWN = null;
  function ownsBridge(x, y) { if (off()) return false; const C = CI(); let S = null; try { S = C && C.cur ? C.cur({}) : null; } catch (e) { S = null; } if (!S || !S.M || !S.devs || !S.M.G) return false;   /* (cur({}): the floor as built, even before its first frame is seen: the chunks are painted then) */
    if (!OWN || OWN.M !== S.M) { const set = new Set(); for (const d of S.devs) if (d.kind === 'bridge' && d.tiles) for (const k of d.tiles) set.add(k); OWN = { M: S.M, set }; }
    const k = y * S.M.MW + x; return OWN.set.has(k) && S.M.G[k] === TB(); }
  // (a bridge tile no device owns: a scrap of the stage's old corridors left inside an island's floor; it is painted as the island's floor, 20zzk3)
  function strayBridge(x, y) { if (off()) return false; ownsBridge(x, y); if (!OWN) return false; const C = CI(); let S = null; try { S = C && C.cur ? C.cur({}) : null; } catch (e) { S = null; } if (!S || !S.M || S.M !== OWN.M || !S.M.G) return false;
    const k = y * S.M.MW + x; return x >= 0 && y >= 0 && x < S.M.MW && y < S.M.MH && S.M.G[k] === TB() && !OWN.set.has(k); }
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
        Q.rbeam(Fx, tip, ex, ey, T * 0.07, GOLD, 0.5, 1, 0); Q.glow(ex, ey, T * 0.12, GOLD, 0.18); n += 2; } }   /* v492 WV: a soft ray fading out from the tip (no jagged bolt: they read as dotted shafts) */
    return n; }

  // ---- the cable and the trolley (over pass) ----
  const CB = [];
  function cable(Q, X, S, dev, T) { const lf = lowFx(), n = lf ? 16 : 26; let vis = false; for (let i = 0; i <= n; i++) { const p = scr(X, cablePt(dev, i / n)); CB[i] = p; if (onScr(X, p[0], p[1], T)) vis = true; } if (!vis) return 0;
    const w = Math.max(1.8, T * 0.075); for (let i = 0; i < n; i++) rod(Q, CB[i][0], CB[i][1], CB[i + 1][0], CB[i + 1][1], w, MT.cable, 0, WHITE);
    // a pulse of live gold running down it now and then
    const t = CABLEP + dev.id * 1.7, per = 4.2, u = (t % per) / 1.3; if (u < 1 && !still()) { const f = u * n, i0 = Math.floor(f); for (let j = -2; j <= 1; j++) { const i = i0 + j; if (i < 0 || i >= n) continue; const k = 1 - Math.abs(i + 0.5 - f) / 2.5; if (k <= 0) continue; const ax = CB[i][0], ay = CB[i][1], bx = CB[i + 1][0], by = CB[i + 1][1], ex = (bx - ax) * 0.125, ey = (by - ay) * 0.125; Q.beam(ax - ex, ay - ey, bx + ex, by + ey, T * 0.07, GOLD, 0.5 * k); } }   /* v492 WV: each link a little longer, so the feathered ends of two links cross-fade (no beads of light down the cable) */
    return n; }
  // (its shadow on the ground far below: a soft dark line, cast down and to the right by its height)
  function cableShadow(Q, X, dev, T) { const n = lowFx() ? 10 : 16; let vis = false; for (let i = 0; i <= n; i++) { const p = cablePt(dev, i / n), q = [X.sx(p.x + p.z * 0.3), X.sy(p.y + p.z * 0.24)]; CB[i] = q; if (onScr(X, q[0], q[1], T)) vis = true; } if (!vis) return 0;
    for (let i = 0; i < n; i++) { const a = CB[i], b = CB[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 0.5) continue; const w = T * 0.16; Q.quad(1112, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, dx / 2, dy / 2, -dy / L * w, dx / L * w, '#04060A', 0.32, 6, (i === 0 ? 1 : 0) + (i === n - 1 ? 2 : 0) /* v492 WV: feathered ends */, 0); } return n; }
  function trolley(Q, X, S, dev, T) { const st = dev.st || {}, R = ride(S), me = X.me, riding = R && R.dev === dev && R.kind === 'zip', ed = Math.min(0.45, 0.45 / Math.max(1, dev.len || 8)) * 1.6, u = clamp(st.u || 0, ed, 1 - ed);   // (docked a little out from the pulley, so both read)
    const p = scr(X, cablePt(dev, u)), pa = scr(X, cablePt(dev, clamp(u - 0.03, 0, 1))), pb = scr(X, cablePt(dev, clamp(u + 0.03, 0, 1))); let tx = pb[0] - pa[0], ty = pb[1] - pa[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    if (!onScr(X, p[0], p[1], T * 3)) return 0; const nx = ty, ny = -tx, up = ny < 0 ? 1 : -1;   // (the normal pointing up the screen)
    const wx = nx * up * T * 0.07, wy = ny * up * T * 0.07, sp = T * 0.15, W1 = [p[0] - tx * sp + wx, p[1] - ty * sp + wy], W2 = [p[0] + tx * sp + wx, p[1] + ty * sp + wy];
    // the hanger: from the frame down to the grip (over the pet's head while it rides; straight down when parked)
    let gx = p[0], gy = p[1] + T * 0.62; if (riding && me) { gx = X.sx(me.x); gy = X.sy(me.y) - ((me.z || 0) + petH(me) * 0.9) * T; }
    const fx = p[0] - nx * up * T * 0.1, fy = p[1] - ny * up * T * 0.1;
    rod(Q, fx, fy, gx, gy, T * 0.05, MT.gun, 2, WHITE);
    const ga = riding && R.sway ? R.sway : 0, cx2 = Math.cos(ga) * T * 0.2, cy2 = Math.sin(ga) * T * 0.2;
    const HB = riding && typeof PET_HANG !== 'undefined' ? PET_HANG.bar(T) : null;   // v492 PH: the pet hangs by its paws: the bar out to them, left out under each paw (they close round it)
    if (HB) { const ux = Math.cos(ga), uy = Math.sin(ga), seg = (a, b) => rod(Q, gx + ux * a, gy + uy * a, gx + ux * b, gy + uy * b, T * 0.065, MT.brass, 3, WHITE); if (HB.gaps) { const [i0, o0] = HB.gaps; seg(-i0, i0); if (HB.half > o0 + T * 0.02) { seg(-HB.half, -o0); seg(o0, HB.half); } } else seg(-HB.half, HB.half); }
    else rod(Q, gx - cx2, gy - cy2, gx + cx2, gy + cy2, T * 0.065, MT.brass, 3, WHITE);
    // the frame, the wheels on the cable, the brass motor
    rod(Q, W1[0] - nx * up * T * 0.1, W1[1] - ny * up * T * 0.1, W2[0] - nx * up * T * 0.1, W2[1] - ny * up * T * 0.1, T * 0.12, MT.gun, 3, WHITE);
    const wr = T * 0.085; for (const Wp of [W1, W2]) { Q.quad(1112, Wp[0], Wp[1], tx * wr, ty * wr, nx * wr * 0.95, ny * wr * 0.95, WHITE, 1, 2 + 16 * MT.brass + 128 * PI, 2, u * 90); STATS.parts++; }
    ball(Q, fx, fy, T * 0.085, MT.brass, WHITE); return 6; }
  function trolleyLight(Q, X, S, dev, T) { const st = dev.st || {}, u = clamp(st.u || 0, 0, 1), t = S.X.g ? S.X.g.t : 0, p = scr(X, cablePt(dev, u)); if (!onScr(X, p[0], p[1], T * 3)) return 0; let n = 0;
    const mo = clamp(st.motor || 0, 0, 1), sk = clamp(st.spark || 0, 0, 1);
    if (mo > 0.02) { Q.glow(p[0], p[1] + T * 0.08, T * 0.5, GOLD, 0.3 * mo * (0.8 + 0.2 * Math.sin(t * 30))); n++; if (!still() && Math.random() < 0.5) { const a = Math.random() * TAU, l = T * 0.25; Q.rbeam(p[0], p[1] + T * 0.08, p[0] + Math.cos(a) * l, p[1] + T * 0.08 + Math.sin(a) * l, T * 0.05, GOLD, 0.5 * mo, 1, 0); n++; } }   /* v492 WV: a soft fading spark */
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
        Q.rbeam(px, py, ex, ey, T * 0.07, GOLD, 0.7 * ch, 1, 0.35); Q.glow(px, py, T * 0.14, GOLD_HI, 0.3 * ch); n += 2; } }   /* v492 WV: soft current from the prongs (no jagged bolt) */
    if (ch > 0) { Q.glow(Cx, Cy - T * 0.15, T * (0.8 + 0.6 * ch), GOLD, 0.25 * ch); n++; }
    // the arc it will fly, faintly, while it charges (so the far pad is known)
    if (mine && st.mode === 'charge') { const from = st.at || 'a', m = 16; let pp = null; for (let i = 0; i <= m; i++) { const q = scr(X, arcPt(dev, i / m, from)); if (pp && i % 2) Q.beam(pp[0], pp[1], q[0], q[1], T * 0.035, GOLD, 0.22 * ch); pp = q; } n += 8; }
    return n; }
  // ---- the launch trail (over pass): a tapering ribbon of electric gold behind the pet, a few bolts along it ----
  // (v494 WV) a trail's head: its last ~0.6 tile thins and fades (no blunt end by the pet), and ends in a bright little glow point
  function tipGlow(Q, Xs, Ys, HW, AL, T, col, a) { const m = Xs.length; if (m < 2) return 0; let d = 0;
    for (let i = m - 1; i >= 0; i--) { if (i < m - 1) d += Math.hypot(Xs[i + 1] - Xs[i], Ys[i + 1] - Ys[i]); const f = ss(0, T * 0.6, d); if (f >= 1) break; AL[i] *= 0.3 + 0.7 * f; HW[i] *= 0.55 + 0.45 * f; }
    const hx = Xs[m - 1], hy = Ys[m - 1]; Q.glow(hx, hy, T * 0.4, col, 0.8 * a); Q.glow(hx, hy, T * 0.14, '#FFFFFF', 1.0 * a); if (!lowFx()) Q.star(hx, hy, T * 0.3, 0.7 * a, '#FFFFFF'); return 3; }
  function trail(Q, X, S, dev, T) { const tr = TR.get(dev); if (!tr || tr.pts.length < 9) return 0; const a0 = clamp(tr.fade, 0, 1), m = tr.pts.length / 3, me = X.me, R = ride(S), live = R && R.dev === dev && R.kind === 'launch' && R.ph === 'fly'; let n = 0;
    const px = me ? X.sx(me.x) : 0, py = me ? X.sy(me.y) - ((me.z || 0) + 0.45) * T : 0, Xs = [], Ys = [], HW = [], AL = [];
    for (let i = 0; i < m; i++) { const x = X.sx(tr.pts[i * 3]), y = X.sy(tr.pts[i * 3 + 1]) - tr.pts[i * 3 + 2] * T, w = i / (m - 1); if (live && i > m - 6 && Math.hypot(x - px, y - py) < T * 0.5) continue;   // (never over the pet itself)
      if (Xs.length && Math.hypot(x - Xs[Xs.length - 1], y - Ys[Ys.length - 1]) < 1.5) continue; Xs.push(x); Ys.push(y); HW.push(T * (0.2 + 0.24 * w)); AL.push(a0 * ss(0, 0.35, w) * (0.35 + 0.65 * w)); }   /* v494 WV: room for the feathered halo; the tail fades to nothing */
    if (Xs.length >= 2) { n += tipGlow(Q, Xs, Ys, HW, AL, T, GOLD, a0); Q.lstrip(1114, Xs.length, Xs, Ys, HW, AL, GOLD, (dev.id * 0.37) % 1, T * 0.55); n++; }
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
    const yb = C[1] + R * T; if (Fy - yb > T * 0.12) { rod(Q, Fx, yb - T * 0.02, Fx, Fy - T * 0.3, T * 0.16, MT.gun, 3, WHITE); ball(Q, Fx, yb + T * 0.01, T * 0.09, MT.brass, WHITE); }   // (a stem under a ring that stands higher; v492 WV: a slender rounded stem with a silver knuckle, not a flat-topped block (it read as a dark notch under the rail's end))
    Q.quad(1112, C[0], C[1], ux, uy, 0, -R * T, WHITE, 1, 2 + 16 * MT.slate + 128 * PI, 4, 0); STATS.parts++;
    ball(Q, C[0] + ux, C[1] + uy, T * 0.09, MT.copper, WHITE); ball(Q, C[0] - ux, C[1] - uy, T * 0.09, MT.copper, WHITE); return 4; }
  function gatePlinth(Q, X, E, T) { const Fx = X.sx(E.x), Fy = X.sy(E.y); if (!onScr(X, Fx, Fy, T * 3)) return 0; Q.sshadow(Fx + T * 0.2, Fy + T * 0.12, T * 1.0, T * 0.36, 0.42, '#020106');
    panel(Q, Fx, Fy + T * 0.16, T * 0.62, T * 0.13, 1, 2, MT.slate, '#B8C0CC'); panel(Q, Fx, Fy - T * 0.16, T * 0.62, T * 0.22, 0, 1, MT.slate, WHITE); return 3; }
  function gateLight(Q, X, S, dev, E, T) { const p = tubePt(dev, E === dev.a ? 0 : 1), C = scr(X, p), st = dev.st || {}, R = RG; if (!onScr(X, C[0], C[1], T * 3)) return 0; const [ux, uy] = ringAxes(X, dev, E, R, T), side = E === dev.a ? 'a' : 'b';
    const rdy = (st.mode === 'ready' && st.at === side) ? 1 : (st.mode === 'zoom' ? 0.6 : 0.2), fla = clamp(side === 'a' ? st.flashA || 0 : st.flashB || 0, 0, 1);
    Q.quad(1115, C[0], C[1], ux, uy, 0, -R * T, PL.zoom, 1, rdy, E.x * 0.13, fla); Q.glow(C[0], C[1], T * (1.5 + 0.6 * fla), PL.zoom, 0.16 + 0.14 * rdy + 0.3 * fla); Q.quad(1113, X.sx(E.x), X.sy(E.y), T * 0.8, 0, 0, T * 0.48, PL.zoom, 0.8, 10 + rdy, E.x * 0.37, fla); return 3; }   // (+ its boarding ring on the floor)
  function zoomShadow(Q, X, dev, T) { const n = 12; let vis = false; for (let i = 0; i <= n; i++) { const p = zoomPt(dev, i / n), q = [X.sx(p.x + p.z * 0.3), X.sy(p.y + p.z * 0.24)]; CB[i] = q; if (onScr(X, q[0], q[1], T)) vis = true; } if (!vis) return 0;
    for (let i = 0; i < n; i++) { const a = CB[i], b = CB[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 0.5) continue; const w = T * 0.3; Q.quad(1112, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, dx / 2, dy / 2, -dy / L * w, dx / L * w, '#030208', 0.22, 6, (i === 0 ? 1 : 0) + (i === n - 1 ? 2 : 0) /* v492 WV: feathered ends */, 0); } return n; }
  // the rail: ONE strip of violet energy (WV-FX 1116), its chevrons running the way it last shot, brighter while it carries the pet
  const ZDIR = new Map();
  function zoomTube(Q, X, S, dev, T) { const n = lowFx() ? 14 : 22, Xs = [], Ys = [], HW = [], AL = [], st = dev.st || {}, busy = st.mode === 'zoom'; let vis = false;
    if (st.v) ZDIR.set(dev, st.v > 0 ? 1 : -1); const dir = ZDIR.get(dev) || 1;
    const Ld = Math.max(2, dev.len || 10); for (let i = 0; i <= n; i++) { const q = scr(X, tubePt(dev, i / n)), fe = ss(0, 0.7, Math.min(i, n - i) * Ld / n); Xs.push(q[0]); Ys.push(q[1]); HW.push(T * (0.3 - 0.08 * (1 - fe))); AL.push((busy ? 1 : 0.7) * (0.15 + 0.85 * fe)); if (onScr(X, q[0], q[1], T)) vis = true; } if (!vis) return 0;   /* v492 WV: the rail fades in at each end inside its ring (no square end) */
    Q.lstrip(1116, n + 1, Xs, Ys, HW, AL, PL.zoom, (dev.id * 3.7) % 40 + (dir < 0 ? 50 : 0), T * 0.5); return 1; }
  // riding it: a streak along the rail behind the pet, afterimages, zaps crackling round it
  function zoomRide(Q, X, S, dev, T) { const R = ride(S), me = X.me; if (!R || R.dev !== dev || R.kind !== 'zoom' || R.ph !== 'zoom' || !me) return 0; const st = dev.st || {}, u = clamp(st.u != null ? st.u : (R.from === 'b' ? 1 - R.u : R.u), 0, 1), sg = R.from === 'b' ? 1 : -1, L = Math.max(4, dev.len || 10), du = Math.min(0.5, 7 / L), lf = lowFx(), stl = still(), t = S.X.g ? S.X.g.t : 0;
    const head = scr(X, { x: me.x, y: me.y, z: (me.z || 0) + 0.45 }), m = 14, Xs = [], Ys = [], HW = [], AL = []; let n = 0;
    for (let i = m; i >= 0; i--) { const w = 1 - i / m, uu = clamp(u + sg * du * (i / m) + sg * 0.25 / L, 0, 1), q = scr(X, zoomPt(dev, uu)); Xs.push(q[0]); Ys.push(q[1] - T * 0.35 * w); HW.push(T * (0.08 + 0.34 * w)); AL.push(0.9 * ss(0, 0.35, w) * w); }
    n += tipGlow(Q, Xs, Ys, HW, AL, T, PL.zoom, 0.8); Q.lstrip(1114, m + 1, Xs, Ys, HW, AL, PL.zoom, 0.71, T * 0.5); n++;   /* v494 WV: tail fading to nothing, the head thinning into a glow point */
    if (!stl) for (let k = 1; k <= 3; k++) { const q = scr(X, zoomPt(dev, clamp(u + sg * du * k * 0.18, 0, 1))); Q.glow(q[0], q[1] - T * 0.45, T * (0.55 - k * 0.08), PL.zoom, 0.3 - k * 0.07); n++; }
    Q.glow(head[0], head[1], T * 0.9, PL.zoom, 0.3); Q.star(head[0], head[1], T * 0.5, 0.6, '#F4EEFF'); n += 2;
    if (!stl) { const fr = Math.floor(t * 20); for (let j = 0; j < (lf ? 1 : 3); j++) { const a = hh(fr, j, 3) * TAU, l = T * (0.5 + 0.5 * hh(fr, j, 5)), ex = head[0] + Math.cos(a) * l, ey = head[1] + Math.sin(a) * l * 0.8; Q.rbeam(head[0], head[1], ex, ey, T * 0.08, PL.zoom, 0.6, 1, 0); n++; } }   /* v492 WV: soft wisps fading out */
    return n; }
  // the leap's arc (WV-FX 1114, thin): a short ribbon of the land's light under the leaping pet, gone a moment after it lands
  function leapArc(Q, X, S, T) { const L = LEAP; if (L.pts.length < 9) return 0; const m = L.pts.length / 3, a0 = clamp(L.fade, 0, 1), me = X.me, live = !!L.R, Xs = [], Ys = [], HW = [], AL = [], col = L.R && L.R.kind === 'zoom' ? PL.zoom : GOLD;
    const px = me ? X.sx(me.x) : 0, py = me ? X.sy(me.y) - ((me.z || 0) + 0.4) * T : 0;
    for (let i = 0; i < m; i++) { const x = X.sx(L.pts[i * 3]), y = X.sy(L.pts[i * 3 + 1]) - L.pts[i * 3 + 2] * T, w = i / (m - 1); if (live && i > m - 4 && Math.hypot(x - px, y - py) < T * 0.4) continue; if (Xs.length && Math.hypot(x - Xs[Xs.length - 1], y - Ys[Ys.length - 1]) < 1.5) continue; Xs.push(x); Ys.push(y); HW.push(T * (0.1 + 0.14 * w)); AL.push(a0 * 0.8 * ss(0, 0.4, w) * w); }
    if (Xs.length < 2) return 0; const tg = tipGlow(Q, Xs, Ys, HW, AL, T, col, a0 * 0.7); Q.lstrip(1114, Xs.length, Xs, Ys, HW, AL, col, 0.33, T * 0.5); return 1 + tg; }   /* v494 WV */

  /* ======================= (v492 WV) THE CRYPT'S THROWERS: WC's arrow and flame throwers on the Dark islands' rims (t.cathX) =======================
     In Dark's look, as the other Dark traps: a rounded obsidian housing with a violet-silver trim (WV-FX 1112 mode 7 piece 1, Dark's
     palette), a gloss-black barrel aimed in over the floor, a silver muzzle ring and fins (the arrow's) or a vent collar (the flame's),
     a violet glow at the muzzle: faint at rest, pulsing on the tell, bright as it fires (the flame's breath a soft feathered violet
     plume; the engine's embers and bolts in violet too, t.cols). The engine's plain launcher picture is left off (CATH_PROPS.trap is
     asked first). GPU: the runtime traps the engine hands to CATH_PROPS.trap are kept (THR) and laid in the NEXT ground pass under the
     pets; 2D: drawn there and then. */
  const THR = new Set(), THC = ['#B9A4FF', '#E4DAFF', '#9C88D6'];
  const thrK = (tr, t, stl) => tr.on > 0 ? 1 : tr.st === 'warn' ? (stl ? 0.8 : 0.55 + 0.45 * Math.sin(t * 20)) : (stl ? 0.3 : 0.24 + 0.08 * Math.sin(t * 2.6 + (tr.ph || 0)));
  function throwers(Q, X, S, T) { if (!THR.size || landOf(S) !== 'dark') return 0; const t = X.g ? X.g.t : 0, stl = still(), md = 7 + 128 * PI; let n = 0;
    for (const tr of THR) { const x = X.sx(tr.x), y = X.sy(tr.y); if (!onScr(X, x, y, T * 2)) continue; let dx = tr.dx || 0, dy = tr.dy || 0; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl; if (!dx && !dy) dx = 1;
      const an = Math.atan2(dy, dx), fl = tr.kind === 'flame', k = thrK(tr, t, stl), h = T * 0.2, bx = x - dx * T * 0.06, by = y - dy * T * 0.06, mx = x + dx * T * 0.3, my = y + dy * T * 0.3 - h;
      Q.sshadow(x + T * 0.1, y + T * 0.12, T * 0.52, T * 0.24, 0.42, '#020106');
      Q.quad(1112, bx, by, dx * T * 0.44, dy * T * 0.44, -dy * T * 0.36, dx * T * 0.36, WHITE, 1, md, 0.44 / 0.36, an + 10);   // (the housing's slab)
      column(Q, x - dx * T * 0.08, y - dy * T * 0.08 - h, y - dy * T * 0.08 + T * 0.02, T * 0.3, 0.75, MT.slate, WHITE);   // (its body, up to the barrel)
      rod(Q, x - dx * T * 0.2, y - dy * T * 0.2 - h, mx, my, T * (fl ? 0.24 : 0.18), MT.gun, 3, WHITE);   // (the barrel)
      if (fl) { const cx2 = x + dx * T * 0.1, cy2 = y + dy * T * 0.1 - h; rod(Q, cx2 - dy * T * 0.15, cy2 + dx * T * 0.15, cx2 + dy * T * 0.15, cy2 - dx * T * 0.15, T * 0.07, MT.brass, 3, WHITE); }   // (the flame's vent collar)
      else for (const q of [-1, 1]) rod(Q, x - dx * T * 0.16, y - dy * T * 0.16 - h, x - dx * T * 0.3 - dy * q * T * 0.14, y - dy * T * 0.3 + dx * q * T * 0.14 - h, T * 0.05, MT.brass, 3, WHITE);   // (the arrow's fins)
      ball(Q, mx, my, T * 0.1, MT.brass, WHITE); ball(Q, mx + dx * T * 0.02, my + dy * T * 0.02, T * 0.055, MT.gun, '#3A3050');   // (the muzzle ring, its bore)
      n += 8; }
    STATS.thr = n; return n; }
  // (their light, in the over pass: the muzzle's glow, a star on the tell and the shot, the flame's breath)
  function throwerLight(Q, X, S, T) { if (!THR.size || landOf(S) !== 'dark') return 0; const t = X.g ? X.g.t : 0, stl = still(); let n = 0;
    for (const tr of THR) { const x = X.sx(tr.x), y = X.sy(tr.y); if (!onScr(X, x, y, T * 4)) continue; let dx = tr.dx || 0, dy = tr.dy || 0; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl; if (!dx && !dy) dx = 1;
      const fl = tr.kind === 'flame', k = thrK(tr, t, stl), mx = x + dx * T * 0.3, my = y + dy * T * 0.3 - T * 0.2;
      Q.glow(x, y - T * 0.08, T * 0.62, THC[2], 0.12); Q.glow(mx, my, T * (0.3 + 0.45 * k), THC[0], 0.18 + 0.4 * k); n += 2;   // (a faint violet halo round the housing, so the obsidian reads on the dark floor)
      if (k > 0.5) { Q.star(mx, my, T * (0.18 + 0.2 * k), 0.5 * k, THC[1]); n++; }
      if (fl && tr.on > 0) { const L = (tr.len || 3) * T * 0.8, a = clamp(tr.on, 0, 1); Q.rbeam(mx, my, mx + dx * L, my + dy * L, T * 0.55, THC[2], 0.3 * a, 1, 0); Q.rbeam(mx, my, mx + dx * L * 0.6, my + dy * L * 0.6, T * 0.22, THC[1], 0.35 * a, 1, 0); n += 2; } }
    return n; }
  function thrower2D(c, tr, sx, sy, T, gt) { const x = sx(tr.x), y = sy(tr.y), stl = still(), k = thrK(tr, gt, stl), fl = tr.kind === 'flame'; let dx = tr.dx || 0, dy = tr.dy || 0; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl; if (!dx && !dy) dx = 1;
    c.save(); try { c.fillStyle = 'rgba(2,1,6,.35)'; c.beginPath(); c.ellipse(x + T * 0.1, y + T * 0.12, T * 0.5, T * 0.22, 0, 0, TAU); c.fill();
      c.translate(x, y - T * 0.1); c.rotate(Math.atan2(dy, dx)); const rr = (X0, Y0, w, h, r) => { c.beginPath(); c.moveTo(X0 + r, Y0); c.arcTo(X0 + w, Y0, X0 + w, Y0 + h, r); c.arcTo(X0 + w, Y0 + h, X0, Y0 + h, r); c.arcTo(X0, Y0 + h, X0, Y0, r); c.arcTo(X0, Y0, X0 + w, Y0, r); c.closePath(); };
      const g = c.createLinearGradient(0, -T * 0.3, 0, T * 0.3); g.addColorStop(0, '#2E2448'); g.addColorStop(1, '#0E0A18'); c.fillStyle = g; rr(-T * 0.38, -T * 0.3, T * 0.7, T * 0.6, T * 0.14); c.fill(); c.strokeStyle = '#C8C4DC'; c.lineWidth = Math.max(1, T * 0.04); c.stroke();
      c.fillStyle = '#120E1C'; rr(-T * 0.18, -T * (fl ? 0.12 : 0.09), T * 0.5, T * (fl ? 0.24 : 0.18), T * 0.08); c.fill(); c.strokeStyle = '#9C90C8'; c.lineWidth = Math.max(1, T * 0.03); c.stroke();
      c.fillStyle = '#C8C4DC'; c.beginPath(); c.arc(T * 0.32, 0, T * 0.1, 0, TAU); c.fill(); c.fillStyle = '#1A1428'; c.beginPath(); c.arc(T * 0.33, 0, T * 0.055, 0, TAU); c.fill();
      c.globalCompositeOperation = 'lighter'; const gr = c.createRadialGradient(T * 0.32, 0, 0, T * 0.32, 0, T * (0.3 + 0.45 * k)); gr.addColorStop(0, `rgba(185,164,255,${(0.25 + 0.5 * k).toFixed(3)})`); gr.addColorStop(1, 'rgba(185,164,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(T * 0.32, 0, T * (0.3 + 0.45 * k), 0, TAU); c.fill();
      if (fl && tr.on > 0) { const L = (tr.len || 3) * T * 0.8, a = clamp(tr.on, 0, 1), pg = c.createLinearGradient(T * 0.32, 0, T * 0.32 + L, 0); pg.addColorStop(0, `rgba(156,136,214,${(0.45 * a).toFixed(3)})`); pg.addColorStop(1, 'rgba(156,136,214,0)'); c.fillStyle = pg; c.beginPath(); c.moveTo(T * 0.32, -T * 0.12); c.lineTo(T * 0.32 + L, -L * 0.3); c.lineTo(T * 0.32 + L, L * 0.3); c.lineTo(T * 0.32, T * 0.12); c.closePath(); c.fill(); }
    } finally { c.restore(); } }
  function hookTrap() { const C = CP(); if (!C || !C.trap) return false; if (C.trap.__wv) return true; const ot = C.trap;
    const f = function (c, t, sx, sy, T, gt) { try { if (t && t.cathX && (t.kind === 'arrow' || t.kind === 'flame') && !off()) { const S = cur(); if (S && landOf(S) === 'dark') { if (!t.cols) t.cols = THC; if (THR.size < 240) THR.add(t); if (!live(S.X)) thrower2D(c, t, sx, sy, T, gt); return true; } } } catch (e) {} return ot.apply(this, arguments); };
    for (const k in ot) f[k] = ot[k]; f.__wv = 1; C.trap = f; return true; }
  /* v500 EO: the Egg Orchard's devices (d.g): glow circles on the ground for the wind pockets, the vines' boarding spots and the exit;
     over the scene, a column of petals and star motes rising from each wind pocket, and each vine hanging from its floating bloom */
  function gardenGlow(Q, X, S, T) { const t = X.g ? X.g.t : 0; let n = 0;
    for (const d of S.devs) { if (!d.g) continue; const st = d.st || {};
      for (const E of [d.a, d.b]) { const sx = X.sx(E.x), sy = X.sy(E.y); if (!onScr(X, sx, sy, T * 3)) continue;
        const w = d.g === 'wind', ch = clamp(w ? (E.ch || 0) / 0.42 + (st.mode === 'fly' && st.at === (E === d.a ? 'a' : 'b') ? 1 : 0) : E === d.a ? st.chA || 0 : st.chB || 0, 0, 1);
        Q.sshadow(sx + T * 0.1, sy + T * 0.14, T * 0.75, T * 0.32, 0.32, '#05070C');
        Q.quad(1113, sx, sy, T * (w ? 0.9 : 0.62), 0, 0, T * (w ? 0.52 : 0.38), w ? '#B8F5C8' : '#9BE38A', w ? 0.8 : 0.85, (w ? 0 : 10) + ch * (w ? 0.5 : 1), E.x * 0.37, 0); n += 2; } }   // (1113 mode 0: the spiral; 10+: the ring)
    const ex = S.I.exitAt; if (ex) { const sx = X.sx(ex.x), sy = X.sy(ex.y); if (onScr(X, sx, sy, T * 3)) { Q.quad(1113, sx, sy, T * 0.95, 0, 0, T * 0.58, '#8FE0A6', 0.8, 10.5 + 0.5 * Math.sin(t * 2), ex.x * 0.37, 0); n++; } }
    return n; }
  function gardenOver(Q, X, S, T) { const t = X.g ? X.g.t : 0, lo = lowFx(), me = X.me, R = ride(S); let n = 0;
    for (const d of S.devs) {
      if (d.g === 'wind') { for (const E of [d.a, d.b]) { const sx = X.sx(E.x), sy = X.sy(E.y); if (!onScr(X, sx, sy - T * 1.5, T * 4)) continue;
          const nP = lo ? 5 : 10; for (let i = 0; i < nP; i++) { const k = (t * 0.5 + i / nP + E.x * 0.13) % 1, an = i * 2.4 + t * 2.4 + k * 6, rr = T * (0.16 + 0.32 * k), px = sx + Math.cos(an) * rr, py = sy - k * T * 2.8 + Math.sin(an) * rr * 0.35, al = Math.sin(k * Math.PI);
            if (i % 3 === 2) Q.star(px, py, T * 0.1, 0.75 * al, '#FFF6D8'); else Q.glow(px, py, T * (0.06 + 0.04 * (i % 2)), i % 2 ? '#F7B8D8' : '#F2D8A1', 0.75 * al); n++; }
          Q.glow(sx, sy - T * 0.8, T * 0.95, '#B8F5C8', 0.1 + 0.05 * Math.sin(t * 2 + E.x)); n++; }
        continue; }
      if (d.g !== 'vine') continue;
      const zA = Math.max(d.a.z, d.b.z) + 1.4 + d.len * 0.22, P = scr(X, { x: (d.a.tx + d.b.tx) / 2, y: (d.a.ty + d.b.ty) / 2, z: zA }); if (!onScr(X, P[0], P[1], T * (d.len * 0.7 + 4))) continue;
      const st = d.st || {}, ri = R && R.dev === d && R.kind === 'zip' && me;
      const Qp = ri ? [X.sx(me.x), X.sy(me.y) - ((me.z || 0) + petH(me) * 0.9) * T] : scr(X, cablePt(d, clamp(st.u == null ? 0.5 : st.u, 0, 1)));
      const dx = Qp[0] - P[0], dy = Qp[1] - P[1], dl = Math.hypot(dx, dy) || 1, nx = -dy / dl, ny = dx / dl, bw = dl * 0.06 * Math.sin(t * 1.3 + d.id), nS = lo ? 6 : 10;
      let px = P[0], py = P[1]; const lw = Math.max(1.6, T * 0.075);
      for (let i = 1; i <= nS; i++) { const k = i / nS, b = Math.sin(k * Math.PI) * bw, qx = P[0] + dx * k + nx * b, qy = P[1] + dy * k + ny * b;   // (the vine: a strand with leaves and buds along it)
        rod(Q, px, py, qx, qy, lw, MT.cable, i === 1 ? 1 : i === nS ? 2 : 0, WHITE); n++;
        if (i < nS && i % 2 === 0) { ball(Q, qx + nx * T * 0.12, qy + ny * T * 0.12, T * 0.11, MT.copper, WHITE); n++; }
        if (i < nS && i % 3 === 1) { ball(Q, qx - nx * T * 0.1, qy - ny * T * 0.1, T * 0.08, MT.brass, WHITE); n++; }
        px = qx; py = qy; }
      Q.glow(P[0], P[1], T * 1.1, '#F7B8D8', 0.16); n++;   // (the bloom: petals round a golden heart)
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * 0.4; ball(Q, P[0] + Math.cos(a) * T * 0.26, P[1] + Math.sin(a) * T * 0.16 - T * 0.04, T * 0.17, MT.brass, WHITE); n++; }
      ball(Q, P[0] - T * 0.42, P[1] + T * 0.08, T * 0.15, MT.copper, WHITE); ball(Q, P[0] + T * 0.42, P[1] + T * 0.08, T * 0.15, MT.copper, WHITE); ball(Q, P[0], P[1] - T * 0.04, T * 0.13, MT.gold, '#FFE9B8'); Q.glow(P[0], P[1] - T * 0.04, T * 0.35, '#FFE9B8', 0.35); n += 4;
      if (!ri) { Q.glow(Qp[0], Qp[1], T * 0.3, '#9BE38A', 0.25); n++; } }
    return n; }
  /* ======================= the two passes ======================= */
  function ground(Q, X) { if (off() || (HAS_W && window.__WV_GL === 0)) return 0; const S = cur(X); if (!S) { BK = null; return 0; } const B = bake(S); if (!B) return 0; setLand(S); tick(S); STATS.frames++;
    const T = X.Tz(); let n = layWash(Q, X, B) + layCliffs(Q, X, B);
    const gd = isGL(S.I.land);   // v500 EO: (the Orchard's bridges are the garden's own, without legs)
    for (const dev of S.devs) if (dev.kind === 'bridge' && !gd) n += bridgeSpan(Q, X, S, dev, T) + stairs(Q, X, S, dev, T);   /* v492 WV: the span, then its treads */
    { const R = ride(S), me = X.me; if (R && R.kind === 'launch' && R.ph === 'fly' && me) { const z = me.z || 0, k = clamp(z / 3, 0, 1); Q.sshadow(X.sx(me.x + z * 0.08), X.sy(me.y + z * 0.05), T * (0.42 + 0.25 * k), T * (0.17 + 0.1 * k), 0.4 - 0.12 * k, '#020306'); n++; } }   // (the pet's shadow far below it in flight)
    for (const dev of S.devs) { if (dev.g) { /* v500 EO: the Orchard's devices: gardenGlow */ } else if (dev.kind === 'zip') { n += cableShadow(Q, X, dev, T); for (const E of [dev.a, dev.b]) { n += plinth(Q, X, E, T); if (towerPass(S, dev, E) === 'g') { n += tower(Q, X, S, dev, E, T); STATS.towersG++; } } }
      else if (dev.kind === 'launch') { n += pad(Q, X, S, dev, dev.a, T) + pad(Q, X, S, dev, dev.b, T); n += padLight(Q, X, S, dev, dev.a, T) + padLight(Q, X, S, dev, dev.b, T); }
      else if (dev.kind === 'zoom' && !dev.g) { n += zoomShadow(Q, X, dev, T); for (const E of [dev.a, dev.b]) { n += gatePlinth(Q, X, E, T); if (towerPass(S, dev, E) === 'g') { n += gateRing(Q, X, S, dev, E, T) + gateLight(Q, X, S, dev, E, T); } } } }
    for (const dev of S.devs) if (dev.kind === 'zip' && !dev.g) for (const E of [dev.a, dev.b]) n += boardRing(Q, X, S, dev, E, T);
    if (gd) n += gardenGlow(Q, X, S, T);
    n += throwers(Q, X, S, T);   /* v492 WV: the Crypt's throwers */
    return n; }
  function boardRing(Q, X, S, dev, E, T) { const st = dev.st || {}, busy = st.mode === 'ride' || st.mode === 'call', ch = clamp(E === dev.a ? st.chA || 0 : st.chB || 0, 0, 1), bx = X.sx(E.x), by = X.sy(E.y); if (!onScr(X, bx, by, T * 2)) return 0; Q.quad(1113, bx, by, T * 0.62, 0, 0, T * 0.38, GOLD, busy ? 0.55 : 0.85, 10 + ch, E.tx * 0.37, 0); return 1; }
  function over(Q, X) { if (off() || (HAS_W && window.__WV_GL === 0)) return 0; const S = cur(X); if (!S || !BK) return 0; setLand(S); const T = X.Tz(); let n = 0;
    for (const dev of S.devs) if (dev.kind === 'zip' && !dev.g) for (const E of [dev.a, dev.b]) if (towerPass(S, dev, E) === 'o') { n += tower(Q, X, S, dev, E, T); STATS.towersO++; }
    for (const dev of S.devs) if (dev.kind === 'zoom' && !dev.g) { for (const E of [dev.a, dev.b]) if (towerPass(S, dev, E) === 'o') n += gateRing(Q, X, S, dev, E, T) + gateLight(Q, X, S, dev, E, T); n += zoomTube(Q, X, S, dev, T) + zoomRide(Q, X, S, dev, T); }
    for (const dev of S.devs) if (dev.kind === 'zip' && !dev.g) { n += cable(Q, X, S, dev, T); n += trolley(Q, X, S, dev, T); }
    for (const dev of S.devs) if (dev.kind === 'zip' && !dev.g) { for (const E of [dev.a, dev.b]) n += towerLight(Q, X, S, dev, E, T); n += trolleyLight(Q, X, S, dev, T); } else if (dev.kind === 'launch') n += trail(Q, X, S, dev, T);
    if (isGL(S.I.land)) n += gardenOver(Q, X, S, T);   // v500 EO
    n += leapArc(Q, X, S, T) + sparksBursts(Q, X, T) + throwerLight(Q, X, S, T) /* v492 WV */; STATS.light = n; return n; }
  let HOOKED = false;
  function hook() { if (HOOKED) return true; const C = CP(); if (!C || !C.onGround || !C.onOver) return false; HOOKED = true; C.onGround.push((Q, X) => ground(Q, X)); C.onOver.push((Q, X) => over(Q, X)); return true; }

  /* ======================= the plain 2D (no painter): CATH_ISLES.art ======================= */
  const live = X => { const C = CP(); try { return !!(C && C.live && C.live(X)) && !(HAS_W && window.__WV_GL === 0); } catch (e) { return false; } };
  const rgba = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${clamp(a, 0, 1).toFixed(3)})`; };
  function wash2D(B) { if (B.W2D !== undefined) return B.W2D; B.W2D = null; if (typeof document === 'undefined') return null; const MW = B.MW, MH = B.MH, N = 4, cv = document.createElement('canvas'); cv.width = MW * N; cv.height = MH * N; const g = cv.getContext('2d'); if (!g) return null;   /* v492 WV */
    const im = g.createImageData(MW * N, MH * N), d = im.data, hz = (n => [n >> 16 & 255, n >> 8 & 255, n & 255])(parseInt(String(HAZE).slice(1, 7), 16) || 0);
    for (let i = 0; i < B.n; i++) { const k = B.WK[i], x = k % MW, y = (k / MW) | 0, o = i * 8; for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) { const fx = (px + 0.5) / N, fy = (py + 0.5) / N, bl = j => lerp(lerp(B.WV[o + j], B.WV[o + j + 1], fx), lerp(B.WV[o + j + 2], B.WV[o + j + 3], fx), fy), s = bl(0), h = bl(4), q = ((y * N + py) * MW * N + x * N + px) * 4;
        if (s > h) { d[q] = 2; d[q + 1] = 3; d[q + 2] = 6; d[q + 3] = Math.round(255 * clamp(s * 0.6, 0, 1)); } else { d[q] = hz[0]; d[q + 1] = hz[1]; d[q + 2] = hz[2]; d[q + 3] = Math.round(255 * clamp(h * 0.28, 0, 1)); } } }
    g.putImageData(im, 0, 0); B.W2D = cv; return cv; }
  /* v501 EO: the Orchard's islands drawn as floating rock (the 2D path, which the garden uses). Each island is baked once a floor into
     its own picture: a jagged underside of earth and rock (facets, strata, cracks, moss, glowing specks, hanging roots) softened by
     green mist, and a wild mossy lip round every edge over the void (no ruler-straight line: its silhouette is world noise, so the
     tiles' square edges are hidden under it). Drawn over the floor, under the props and the pets; soft mist drifts over the keels. */
  const vn2 = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = hh(xi, yi, s), b = hh(xi + 1, yi, s), c = hh(xi, yi + 1, s), d = hh(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fb2 = (x, y, s) => vn2(x, y, s) * 0.55 + vn2(x * 2.07 + 5.3, y * 2.07 + 1.9, s + 1) * 0.3 + vn2(x * 4.31 + 2.1, y * 4.31 + 7.7, s + 2) * 0.15;
  const vn1 = (x, s) => { const xi = Math.floor(x), f = x - xi, u = f * f * (3 - 2 * f), a = hh(xi, 7, s), b = hh(xi + 1, 7, s); return a + (b - a) * u; };
  /* v502 EO: each garden land's matter for the islands: the Orchard's earth and green moss; the Conservatory's wet jade bank, its foot in
     the purple water (water: no keel, no roots, no mist); the Thorn Walks' blue slate, blue-teal moss and pale blue mist */
  const GPAL = {
    garden: { earth: ['#6E4C34', '#523726', '#33221A', '#21160F', '#170F0A'], facet: [255, 214, 170], fdk: [120, 86, 60], moss: [70, 128, 58], drip: [80, 140, 64], speck: [184, 245, 200], speckC: '#D8FFE4', mist: [120, 210, 150], mist2: [140, 228, 170], mist3: [150, 232, 175], cleft: [14, 20, 14], root: [74, 48, 30], lip0: [34, 62, 30], lip1: [92, 150, 70], lipB: [40, 50, 30], hl: [16, 24, 10], rim: [22, 14, 10], spark: [216, 255, 228], light: [255, 224, 180], seam: [255, 220, 180] },
    garden2: { earth: ['#35584C', '#284438', '#1C3029', '#13211C', '#0C1612'], facet: [200, 255, 232], fdk: [60, 104, 88], moss: [40, 122, 100], drip: [52, 140, 116], speck: [168, 255, 240], speckC: '#E0FFF8', mist: [166, 108, 236], mist2: [186, 132, 250], mist3: [204, 160, 255], cleft: [24, 14, 44], root: [30, 52, 44], lip0: [22, 62, 56], lip1: [82, 172, 150], lipB: [30, 50, 44], hl: [10, 24, 20], rim: [10, 22, 20], spark: [222, 255, 246], light: [200, 255, 236], seam: [200, 255, 236] },
    foundry: { bunker: true, sea: { sh: [118, 176, 184], md: [62, 128, 146], dp: [22, 66, 88], fm: [214, 244, 242], gl: '235,255,252' }, earth: ['#6C6E6A', '#565854', '#3E403E', '#2A2C2C', '#1A1C1E'], facet: [235, 230, 215], fdk: [90, 84, 74], moss: [30, 46, 34], drip: [120, 70, 34], speck: [255, 176, 102], speckC: '#FFE2B8', mist: [40, 70, 80], mist2: [50, 84, 96], mist3: [60, 96, 108], cleft: [6, 12, 16], root: [40, 40, 42], lip0: [72, 74, 70], lip1: [128, 124, 114], lipB: [46, 16, -6], hl: [18, 18, 16], rim: [16, 18, 20], spark: [255, 190, 120], light: [255, 214, 170], seam: [255, 220, 190] },   /* v505 BF: (bunker walls, not rock: no keel, no roots, no mist) */
    gale: { earth: ['#5C667C', '#454D62', '#30364A', '#1F2333', '#131621'], facet: [220, 228, 255], fdk: [80, 90, 124], moss: [120, 146, 132], drip: [170, 192, 232], speck: [196, 216, 255], speckC: '#F2F6FF', mist: [128, 140, 180], mist2: [150, 162, 200], mist3: [172, 184, 222], cleft: [8, 10, 22], root: [54, 56, 66], lip0: [58, 64, 80], lip1: [126, 138, 160], lipB: [34, 44, 20], hl: [18, 20, 30], rim: [14, 16, 26], spark: [226, 236, 255], light: [210, 222, 255], seam: [210, 222, 255] },   /* v505 BF: the Storm Galleries' wet slate, lichen and storm cloud */
    /* v508 RZ: the caldera's islands rise straight out of the lava: columnar basalt cliffs (no keel, roots or mist), molten veins, lit
       from below, a molten seam and a ring of cooling crust where each cliff meets the lava; crack: the veins' colour */
    ember: { lava: true, crack: [255, 112, 34], hotC: [255, 214, 120], crust: [34, 14, 10], earth: ['#4E3E38', '#3A2C27', '#281C18', '#1C120F', '#2A120A'], facet: [255, 206, 170], fdk: [110, 60, 40], moss: [0, 0, 0], drip: [0, 0, 0], speck: [255, 150, 60], speckC: '#FFD6A0', mist: [255, 110, 40], mist2: [255, 140, 60], mist3: [255, 170, 90], cleft: [20, 6, 4], root: [40, 28, 24], lip0: [44, 34, 32], lip1: [104, 84, 74], lipB: [30, 6, 0], hl: [26, 16, 12], rim: [16, 10, 8], spark: [255, 172, 82], light: [255, 200, 150], seam: [255, 170, 110] },
    rime: { lava: true, ice: true, crack: [255, 120, 44], hotC: [255, 220, 140], crust: [22, 14, 14], earth: ['#56627A', '#3E4860', '#2C3448', '#1E2434', '#2A1A18'], facet: [214, 236, 255], fdk: [70, 90, 124], moss: [0, 0, 0], drip: [0, 0, 0], speck: [190, 236, 255], speckC: '#EAF8FF', mist: [255, 120, 50], mist2: [255, 150, 70], mist3: [255, 180, 100], cleft: [8, 10, 16], root: [40, 46, 60], lip0: [70, 84, 104], lip1: [166, 190, 214], lipB: [30, 30, 30], hl: [30, 34, 42], rim: [14, 16, 24], spark: [232, 248, 255], light: [200, 226, 255], seam: [200, 230, 255] },
    glass: { lava: true, crystal: true, crack: [255, 84, 64], hotC: [255, 200, 160], crust: [24, 8, 10], earth: ['#2E1C26', '#22141C', '#170C12', '#10080C', '#2A0A0A'], facet: [255, 176, 206], fdk: [90, 30, 50], moss: [0, 0, 0], drip: [0, 0, 0], speck: [255, 96, 146], speckC: '#FFD0DE', mist: [255, 80, 70], mist2: [255, 110, 90], mist3: [255, 150, 120], cleft: [12, 4, 6], root: [30, 16, 22], lip0: [40, 22, 30], lip1: [116, 54, 80], lipB: [84, 10, 30], hl: [30, 10, 18], rim: [12, 6, 8], spark: [255, 146, 184], light: [255, 184, 206], seam: [255, 146, 176] },
    /* v509 DS: Rift 3's desert islands: the low ones keep the desert's own cliffs (sand, basalt or strata, sand pouring off); the high ones
       float on jagged rock (violet basalt, red strata, moonlit night stone with soulfire veins) or stand as tall mesas fading into the dust */
    sand: { desert: true, cols: true, bio: 'dunes', crack: [98, 191, 201], hotC: [200, 240, 245], crust: [0, 0, 0], earth: ['#5E5260', '#463C4A', '#322B38', '#221D28', '#16131B'], facet: [255, 214, 170], fdk: [96, 62, 70], moss: [0, 0, 0], drip: [0, 0, 0], speck: [98, 191, 201], speckC: '#CFF4F8', mist: [214, 160, 104], mist2: [226, 176, 120], mist3: [236, 196, 140], cleft: [20, 12, 14], root: [60, 44, 40], lip0: [176, 112, 62], lip1: [234, 174, 108], lipB: [18, 12, 4], hl: [24, 18, 10], rim: [60, 34, 24], spark: [255, 236, 190], light: [255, 210, 150], seam: [255, 214, 170], band: [226, 166, 100], stream: [236, 190, 128] },
    rust: { desert: true, strata: true, bio: 'mesa', crack: [255, 95, 196], hotC: [255, 210, 236], crust: [0, 0, 0], earth: ['#A24C2A', '#86381E', '#6A2816', '#4E1C10', '#36120A'], facet: [255, 214, 176], fdk: [120, 50, 30], moss: [0, 0, 0], drip: [0, 0, 0], speck: [255, 95, 196], speckC: '#FFD0EE', mist: [220, 130, 80], mist2: [232, 150, 96], mist3: [240, 176, 124], cleft: [30, 10, 6], root: [70, 30, 18], lip0: [152, 72, 40], lip1: [216, 132, 80], lipB: [20, 10, 4], hl: [24, 12, 6], rim: [64, 24, 12], spark: [255, 226, 190], light: [255, 220, 180], seam: [255, 200, 160], band: [214, 130, 80], stream: [226, 150, 96] },
    bone: { desert: true, cols: true, veins: true, bio: 'nightdune', crack: [124, 255, 106], hotC: [214, 255, 200], crust: [0, 0, 0], earth: ['#323A56', '#262D44', '#1C2134', '#131726', '#0A0D18'], facet: [180, 200, 255], fdk: [40, 50, 90], moss: [0, 0, 0], drip: [0, 0, 0], speck: [124, 255, 106], speckC: '#DFFFD8', mist: [110, 230, 140], mist2: [124, 250, 150], mist3: [160, 255, 180], cleft: [4, 8, 14], root: [30, 36, 50], lip0: [74, 82, 110], lip1: [152, 164, 198], lipB: [10, 20, 10], hl: [14, 16, 24], rim: [14, 16, 30], spark: [200, 255, 190], light: [190, 215, 255], seam: [190, 215, 255], band: [142, 154, 192], stream: [150, 170, 210] },
    /* v521 SP: Rift 4's floating tomb islands: cut masonry (courses of dressed blocks, a gilded band under the lip, broken
       courses down the keel), things hung beneath (the Halls: chains, weights and a stopped pendulum; the Kennels: stairs going
       nowhere, upside down) and a mist of gold motes or violet dream-haze below; mas: the masonry, hang: what hangs */
    hour: { mas: true, hang: 'clock', crack: [232, 207, 142], hotC: [255, 240, 200], crust: [0, 0, 0], earth: ['#323C52', '#262E42', '#1C2232', '#131826', '#0B0F18'], facet: [200, 214, 240], fdk: [40, 50, 80], moss: [0, 0, 0], drip: [0, 0, 0], speck: [232, 207, 142], speckC: '#FFF2CC', mist: [120, 132, 180], mist2: [150, 150, 190], mist3: [232, 207, 142], cleft: [6, 8, 14], root: [40, 46, 60], lip0: [44, 52, 72], lip1: [120, 134, 168], lipB: [20, 20, 30], hl: [14, 16, 24], rim: [10, 12, 20], spark: [255, 236, 190], light: [232, 214, 170], seam: [232, 207, 142], gold: [232, 207, 142], gold2: [178, 150, 93], joint: [10, 12, 20] },
    stair: { mas: true, hang: 'stair', crack: [201, 176, 255], hotC: [244, 236, 255], crust: [0, 0, 0], earth: ['#3A2E5E', '#2D2349', '#211A38', '#161128', '#0D0A18'], facet: [210, 196, 255], fdk: [50, 30, 90], moss: [0, 0, 0], drip: [0, 0, 0], speck: [201, 176, 255], speckC: '#F0E8FF', mist: [120, 84, 200], mist2: [150, 110, 230], mist3: [201, 176, 255], cleft: [8, 4, 16], root: [46, 36, 80], lip0: [52, 40, 90], lip1: [134, 112, 200], lipB: [20, 10, 40], hl: [16, 10, 30], rim: [12, 8, 24], spark: [232, 220, 255], light: [226, 212, 255], seam: [201, 176, 255], gold: [201, 176, 255], gold2: [142, 107, 208], joint: [10, 6, 22] },
    garden3: { earth: ['#4E5880', '#384062', '#272D4A', '#191D33', '#101320'], facet: [200, 216, 255], fdk: [72, 82, 124], moss: [52, 94, 152], drip: [64, 110, 172], speck: [175, 198, 255], speckC: '#E6EEFF', mist: [140, 170, 240], mist2: [160, 190, 255], mist3: [170, 196, 255], cleft: [10, 12, 26], root: [36, 42, 72], lip0: [26, 44, 92], lip1: [96, 142, 214], lipB: [40, 50, 90], hl: [12, 18, 30], rim: [12, 14, 28], spark: [226, 236, 255], light: [200, 216, 255], seam: [200, 216, 255] } };
  const rgbS = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${typeof a === 'number' ? a.toFixed(3) : a})`;
  const MIST = {};
  function mistSprite(land) { const P = GPAL[land] || GPAL.garden, key = land in GPAL ? land : 'garden'; if (MIST[key] !== undefined) return MIST[key]; MIST[key] = false; if (typeof document === 'undefined') return false; const N = 64, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); if (!g) return false;
    const gr = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2); gr.addColorStop(0, rgbS(P.mist3, 0.55)); gr.addColorStop(0.45, rgbS(P.mist, 0.26)); gr.addColorStop(1, rgbS(P.mist, 0)); g.fillStyle = gr; g.fillRect(0, 0, N, N); MIST[key] = cv; return cv; }
  function gardenBake(S, B) { if (B.GD !== undefined) return B.GD; B.GD = null; if (typeof document === 'undefined') return null;
    const M = S.M, I = S.I, G = M.G, MW = M.MW, MH = M.MH, tg = TG(), tb = TB(), BRT = new Set(); for (const d of S.devs || []) if (d.kind === 'bridge' && d.tiles) for (const k of d.tiles) BRT.add(k);
    const inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH, gapT = (x, y) => !inb(x, y) || G[y * MW + x] === tg, floorOf = (x, y) => { if (!inb(x, y)) return -1; const k = y * MW + x; if (G[k] === tg || (G[k] === tb && BRT.has(k))) return -1; const i = I.of ? I.of[k] : -1; return i == null ? -1 : i; };
    const out = [], lf = lowFx(), PG = GPAL[I.land] || GPAL.garden, WTR = !!PG.water, BNK = !!PG.bunker, LVA = !!PG.lava, DS = !!PG.desert, now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const BR = !!PG.mas;   /* v524 BR: Rift 4's islands (the cut-masonry lands) built as brutalist concrete: square, straight, stepped */
    const one = i => { const L = I.list[i]; let bx0 = 1e9, bx1 = -1, by0 = 1e9, by1 = -1; const own = new Set();
      for (const k of (L.tiles || [])) { const x = k % MW, y = (k / MW) | 0; if (floorOf(x, y) !== i) continue; own.add(k); bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
      if (bx1 < 0) return; const wd = bx1 + 1 - bx0, lv = clamp(L.level | 0, 0, 2), isl = (x, y) => inb(x, y) && own.has(y * MW + x), sty = DS ? (lv === 0 ? 'low' : hh(i, 7, 977) < 0.5 ? 'tower' : 'float') : '', LOW = sty === 'low', TWR = sty === 'tower', FLT = sty === 'float';   /* v509 DS: (a desert island's style: low on the sand, a tall mesa, or a floating island) */
      // the keel: under each column's southernmost edge over the void, down to one jagged underside
      const top = new Float32Array(wd).fill(-1); let yb = 0; for (let x = bx0; x <= bx1; x++) for (let y = by1; y >= by0; y--) if (isl(x, y)) { if (gapT(x, y + 1)) { top[x - bx0] = y + 1; yb = Math.max(yb, y + 1); } break; }
      const Dk = WTR ? 0.42 : LOW ? 1.25 : TWR ? 3.2 + 1.7 * lv : FLT ? clamp(0.45 * wd, 2.5, 7) * (0.85 + 0.15 * lv) : LVA ? 0.8 + 0.75 * lv : BNK ? 0.75 + 0.6 * lv : clamp(0.45 * wd, 3, 8) * (0.8 + 0.15 * lv), xa = bx0 + (BR ? 0 : Math.min(0.45, wd * 0.2)), xb = bx1 + 1 - (BR ? 0 : Math.min(0.45, wd * 0.2)), kc = (xa + xb) / 2, hw = (xb - xa) / 2 + 0.05, sd0 = i * 131 + 17;   /* (the keel tucked in under the lip's rounded corners) */
      const PTS = [], PHS = [], step = 0.125; let sx = bx0 - 0.15, tooth = null;
      const segs = []; for (let x = bx0 - 0.2, j = 0; x < bx1 + 1.2; j++) { const w = 0.32 + 0.7 * hh(j, i, sd0), h = (0.25 + 1.25 * Math.pow(hh(j, i, sd0 + 1), 1.6)); segs.push({ x0: x, x1: x + w, pk: x + w * (0.3 + 0.4 * hh(j, i, sd0 + 2)), h }); x += w; }
      const toothAt = x => { for (const s of segs) if (x >= s.x0 && x < s.x1) return s.h * (x < s.pk ? (x - s.x0) / (s.pk - s.x0) : (s.x1 - x) / (s.x1 - s.pk)); return 0; };
      const topAt = x => { const c = clamp(Math.floor(x) - bx0, 0, wd - 1); let v = top[c]; if (v < 0) { for (let d = 1; d < wd && v < 0; d++) { if (c - d >= 0 && top[c - d] >= 0) v = top[c - d]; else if (c + d < wd && top[c + d] >= 0) v = top[c + d]; } } return v < 0 ? yb : v; };
      const topS = x => { let t = 0, n = 0; for (let d = -1.5; d <= 1.5; d += 0.5) { t += topAt(clamp(x + d, xa, xb)); n++; } return t / n; };   // (the keel follows the edges smoothed, so it has no steps)
      /* v524 BR: a brutalist keel: an inverted ziggurat of flat concrete tiers, straight walls down, flat soffits; the outermost a
         thin slab cantilevered out to the island's edge, each tier in deeper and longer; BRS the tiers' width (half tiles) */
      const BRS = BR ? Math.max(0.75, Math.round((xb - xa) * 0.16 * 2) / 2) : 1, BRN = BR ? clamp(Math.floor((xb - xa) / 2 / BRS), 1, 4) : 1,
        brTier = x => Math.min(BRN - 1, Math.floor((Math.min(x - xa, xb - x) + 1e-4) / BRS)), brY = t => yb + 0.32 + Dk * (0.12 + 0.88 * Math.pow((t + 1) / BRN, 1.15));
      const botAt = x => { if (BR) { const t = brTier(x); return Math.max(topAt(x) + 0.42 + (t === 0 ? 0 : 0.18), brY(t)); } if (LOW) { const tp = topAt(x); return tp + 2.1 * lerp(0.7, 1, ss(0, 0.35, Math.min(x - xa, xb - x))) + (vn1(x * 2.3, sd0 + 9) - 0.5) * 0.06; }   /* v509 DS: (the desert's own cliff, its height as the game draws it) */
        if (TWR) { const tp = Math.max(topAt(x), topS(x)); return Math.max(tp + 0.4, lerp(tp + 0.4, yb + 0.3 + Dk, ss(0, 0.6, Math.min(x - xa, xb - x)))) + (vn1(x * 2.1, sd0 + 9) - 0.5) * 0.6 + toothAt(x) * 0.4; }   /* v509 DS: (a mesa's wall, straight down to a ragged foot lost in the dust) */
        if (LVA) { const tp = Math.max(topAt(x), topS(x)), e = Math.min(x - xa, xb - x), rw = 1.1 + 1.9 * vn1(x * 0.7, sd0 + 19); return Math.max(tp + 0.12, lerp(tp + 0.12, yb + 0.3 + Dk * (0.7 + 0.6 * vn1(x * 0.45, sd0 + 29)), Math.pow(ss(0, rw, e), 0.8 + 0.8 * vn1(x * 1.3, sd0 + 31)))) + (vn1(x * 2.3, sd0 + 9) - 0.5) * 0.3 + toothAt(x) * 0.5 * ss(0, 0.45, e) + (hh(Math.floor(x * 8 + 0.5), i, sd0 + 11) - 0.5) * 0.16 * ss(0, 0.3, e); }   /* v516 RL: (its sides break away in a slope of splinters, its foot a row of jagged teeth) */   /* v508 RZ: (a cliff straight down to the lava, its foot ragged) */
        if (BNK) { const tp = Math.max(topAt(x), topS(x)); return Math.max(tp + 0.3, lerp(tp + 0.3, yb + 0.3 + Dk, ss(0, 0.3, Math.min(x - xa, xb - x)))) + (hh(Math.floor(x * 3), i, sd0 + 9) - 0.5) * 0.03; }   /* v505 BF: (a bunker's wall: straight down to the water, its foot level) */
        const kx = (x - kc) / hw, prof = Math.pow(Math.max(0, 1 - kx * kx), 0.55), tp = Math.max(topAt(x), topS(x)), base = yb + 0.25 + Dk * prof * (0.75 + 0.5 * vn1(x * 0.7, sd0 + 5)); return Math.max(tp + 0.18, lerp(tp + 0.3, base, ss(0, Math.max(1.2, Math.min(wd * 0.35, Dk * 0.9)), Math.min(x - xa, xb - x))) + toothAt(x) * (WTR ? 0.1 : 0.3 + 0.7 * prof) + (hh(Math.floor(x * 8), i, sd0 + 9) - 0.5) * 0.08); };   /* (the keel tapers to its ends) */
      let ymax = yb; for (let x = xa; x <= xb + 0.0001; x += step) ymax = Math.max(ymax, botAt(x));
      /* v524 BR: the concrete's face: board-formed (the planks' grain in courses, panel joints, tie holes in a grid), each tier's soffit
         and the shadow it throws on the tier under it, a deep reveal under the coping, narrow window slits glowing in the land's own
         light (gold in the Halls, violet in the Kennels), dark stains running down from the joints */
      const brFace = () => { let yT = yb; for (let c = 0; c < wd; c++) if (top[c] >= 0) yT = Math.min(yT, top[c]); const CK = PG.crack, FC = PG.facet, JN = PG.joint || PG.cleft, X0 = xa, X1 = xb, BH = 0.135, PW = 1.2, dk = [], lt = [], seg = (A, x0, y0, x1, y1) => A.push(WX(x0), WY(y0), WX(x1), WY(y1)), strokeS = A => { g.beginPath(); for (let k = 0; k < A.length; k += 4) { g.moveTo(A[k], A[k + 1]); g.lineTo(A[k + 2], A[k + 3]); } g.stroke(); A.length = 0; };
        // (each tier's face, a touch darker the deeper in it stands)
        for (let t = 1; t < BRN; t++) { const xl = X0 + t * BRS, xr = X1 - t * BRS; if (xr <= xl) break; g.fillStyle = `rgba(0,0,0,${(0.08 * t).toFixed(3)})`; g.fillRect(WX(xl), WY(yb - 0.5), U(xr - xl), U(ymax - yb + 1.5)); }
        // (the boards: courses of planks, each its own tone, panel by panel)
        for (let y = yT + 0.3, r = 0; y < ymax + 0.2; y += BH, r++) for (let x = Math.floor(X0 / PW) * PW, p = 0; x < X1; x += PW, p++) { const tn = hh(r * 7 + p, i, sd0 + 401); if (tn < 0.3) { g.fillStyle = rgbS(FC, 0.035 + 0.05 * (0.3 - tn)); g.fillRect(WX(x), WY(y), U(PW), U(BH)); } else if (tn > 0.72) { g.fillStyle = `rgba(0,0,0,${(0.04 + 0.12 * (tn - 0.72)).toFixed(3)})`; g.fillRect(WX(x), WY(y), U(PW), U(BH)); } seg(dk, x, y, x + PW, y); }
        g.lineCap = 'butt'; g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = Math.max(1, PX * 0.02); strokeS(dk);
        // (panel joints, and the tie holes in each panel)
        for (let x = Math.ceil(X0 / PW) * PW; x < X1; x += PW) { seg(dk, x, yT + 0.3, x, ymax + 1); seg(lt, x + 0.025, yT + 0.3, x + 0.025, ymax + 1); }
        g.strokeStyle = rgbS(JN, 0.55); g.lineWidth = Math.max(1, PX * 0.03); strokeS(dk); g.strokeStyle = rgbS(FC, 0.09); g.lineWidth = Math.max(1, PX * 0.02); strokeS(lt);
        g.fillStyle = 'rgba(0,0,0,.42)'; for (let y = yT + 0.52; y < ymax; y += 0.405) for (let x = Math.floor(X0 / PW) * PW + 0.3; x < X1; x += 0.6) { g.beginPath(); g.arc(WX(x), WY(y), Math.max(1, U(0.022)), 0, TAU); g.fill(); }
        // (stains: dark streaks down from the panel joints)
        for (let x = Math.ceil(X0 / PW) * PW, q = 0; x < X1; x += PW, q++) { if (hh(q, i, sd0 + 411) > 0.55) continue; const L2 = 0.6 + 1.6 * hh(q, i, sd0 + 412), gr = g.createLinearGradient(0, WY(yb + 0.35), 0, WY(yb + 0.35 + L2)); gr.addColorStop(0, 'rgba(0,0,0,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(WX(x - 0.05), WY(yb + 0.35), U(0.14), U(L2)); }
        // (the window slits of the deeper tiers, lit from within)
        for (let t = 1; t < BRN; t++) { const xl = X0 + t * BRS + 0.25, xr = X1 - t * BRS - 0.25, y0 = brY(t - 1) + 0.28, y1 = brY(t) - 0.2; if (xr - xl < 0.4 || y1 - y0 < 0.45 || hh(t, i, sd0 + 421) > 0.75) continue; const hS = Math.min(0.42, y1 - y0 - 0.06), nS = Math.floor((xr - xl) / 0.34);
          for (let k = 0; k <= nS; k++) { const x = xl + k * 0.34; if (hh(k, t, sd0 + 423 + i) < 0.18) continue; const on = hh(k, t, sd0 + 425 + i) < 0.55; g.fillStyle = 'rgba(0,0,0,.78)'; g.fillRect(WX(x), WY(y0), U(0.075), U(hS)); if (on) { const gr = g.createLinearGradient(0, WY(y0), 0, WY(y0 + hS)); gr.addColorStop(0, rgbS(CK, 0.85)); gr.addColorStop(1, rgbS(CK, 0.25)); g.fillStyle = gr; g.fillRect(WX(x + 0.012), WY(y0 + 0.02), U(0.05), U(hS - 0.04)); }
            g.fillStyle = rgbS(FC, 0.14); g.fillRect(WX(x), WY(y0 + hS), U(0.075), Math.max(1, U(0.02))); }
          g.globalCompositeOperation = 'lighter'; const gl = g.createLinearGradient(0, WY(y0 - 0.1), 0, WY(y0 + hS + 0.25)); gl.addColorStop(0, rgbS(CK, 0)); gl.addColorStop(0.5, rgbS(CK, 0.07)); gl.addColorStop(1, rgbS(CK, 0)); g.fillStyle = gl; g.fillRect(WX(xl - 0.1), WY(y0 - 0.1), U(xr - xl + 0.3), U(hS + 0.35)); g.globalCompositeOperation = 'source-over'; }
        // (each slab's soffit: a lit underside edge and the hard shadow it throws on the tier set back beneath it; the step's dark return)
        for (let t = 0; t < BRN - 1; t++) { const y = brY(t), xl = X0 + (t + 1) * BRS, xr = X1 - (t + 1) * BRS; if (xr <= xl) break; const gr = g.createLinearGradient(0, WY(y), 0, WY(y + 0.42)); gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(0.35, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(WX(xl), WY(y), U(xr - xl), U(0.42));
          g.fillStyle = rgbS(PG.lip1, 0.35); g.fillRect(WX(X0 + t * BRS), WY(y - 0.05), U(BRS), U(0.05)); g.fillRect(WX(X1 - (t + 1) * BRS), WY(y - 0.05), U(BRS), U(0.05));
          g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(WX(xr), WY(y), U(0.07), U(ymax - y)); g.fillStyle = rgbS(FC, 0.12); g.fillRect(WX(xl - 0.05), WY(y), U(0.05), U(ymax - y)); }
        g.fillStyle = rgbS(PG.lip1, 0.28); g.fillRect(WX(X0), WY(brY(BRN - 1) - 0.05), U(X1 - X0), U(0.05));
        // (the deep reveal under the coping, a thin line of the land's metal in it)
        for (let c = 0; c < wd; c++) { const tp = top[c] >= 0 ? top[c] : topAt(bx0 + c + 0.5), x0c = bx0 + c; g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(WX(x0c), WY(tp + 0.2), PX + 0.5, U(0.08)); g.fillStyle = rgbS(PG.gold || CK, 0.6); g.fillRect(WX(x0c), WY(tp + 0.235), PX + 0.5, Math.max(1, U(0.016))); }
      };
      /* v524 BR: the coping: a straight concrete parapet slab along every edge of the floor over the void, its top lit, its south face a
         hard band, square at the corners; expansion joints every two tiles; a dark line where it meets the void */
      const brCoping = () => { const L0 = PG.lip0, L1 = PG.lip1, CW = 0.24, FH2 = 0.24, ed = [], t1 = Math.max(1, U(0.03)), t2 = Math.max(1, U(0.025));
        for (let y = gy0; y < gy1; y++) for (let x = gx0; x < gx1; x++) { if (!isl(x, y)) continue; for (let d = 0; d < 4; d++) { const nx = [1, -1, 0, 0][d], ny = [0, 0, 1, -1][d]; if (gapT(x + nx, y + ny)) ed.push([x, y, d]); } }
        // (the shadow cast on the void round it)
        g.fillStyle = 'rgba(0,0,0,.35)'; for (const [x, y, d] of ed) { if (d === 0) g.fillRect(WX(x + 1), WY(y), U(0.08), PX); else if (d === 1) g.fillRect(WX(x - 0.08), WY(y), U(0.08), PX); else if (d === 3) g.fillRect(WX(x), WY(y - 0.08), PX, U(0.08)); }
        // (the south faces: the slab's front, a hard band hanging over the keel)
        for (const [x, y, d] of ed) if (d === 2) { const gr = g.createLinearGradient(0, WY(y + 1), 0, WY(y + 1 + FH2)); gr.addColorStop(0, rgbS(L1, 1)); gr.addColorStop(0.18, rgbS(L1.map((v, k) => Math.round(v * 0.82 + L0[k] * 0.18)), 1)); gr.addColorStop(1, rgbS(L1.map((v, k) => Math.round(v * 0.5 + L0[k] * 0.5)), 1)); g.fillStyle = gr; g.fillRect(WX(x), WY(y + 1), PX + 0.5, U(FH2)); g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(WX(x), WY(y + 1 + FH2), PX + 0.5, Math.max(1, U(0.035))); }
        // (the parapet's top, laid along the inside of each edge)
        const LM = L1.map((v, k) => Math.round(v * 0.78 + L0[k] * 0.22));
        for (const [x, y, d] of ed) { const r = d === 0 ? [x + 1 - CW, y, CW, 1] : d === 1 ? [x, y, CW, 1] : d === 2 ? [x, y + 1 - CW, 1, CW] : [x, y, 1, CW], gr = g.createLinearGradient(WX(r[0]), WY(r[1]), WX(r[0] + r[2]), WY(r[1] + r[3])); gr.addColorStop(0, rgbS(L1, 1)); gr.addColorStop(1, rgbS(LM, 1)); g.fillStyle = gr; g.fillRect(WX(r[0]), WY(r[1]), U(r[2]) + 0.5, U(r[3]) + 0.5); }
        // (its edges: a dark line inside where it stands up off the floor, a bright arris on the outside, and the joints)
        for (const [x, y, d] of ed) { const hor = d >= 2, inner = d === 0 ? x + 1 - CW : d === 1 ? x + CW : d === 2 ? y + 1 - CW : y + CW, outer = d === 0 ? x + 1 : d === 1 ? x : d === 2 ? y + 1 : y;
          g.fillStyle = 'rgba(0,0,0,.42)'; if (hor) g.fillRect(WX(x), WY(inner) - (d === 2 ? t1 : 0), PX + 0.5, t1); else g.fillRect(WX(inner) - (d === 0 ? t1 : 0), WY(y), t1, PX + 0.5);
          g.fillStyle = 'rgba(255,255,255,.22)'; if (hor) g.fillRect(WX(x), WY(outer) - (d === 2 ? t2 : 0), PX + 0.5, t2); else g.fillRect(WX(outer) - (d === 0 ? t2 : 0), WY(y), t2, PX + 0.5);
          if (((hor ? x : y) & 1) === 0) { g.fillStyle = 'rgba(0,0,0,.45)'; if (hor) g.fillRect(WX(x), WY(Math.min(inner, outer)), t2, U(CW)); else g.fillRect(WX(Math.min(inner, outer)), WY(y), U(CW), t2); } } };
      const gM = LVA ? 3 : 2, gx0 = bx0 - gM, gy0 = by0 - gM, gx1 = bx1 + 1 + gM, gy1 = Math.ceil(ymax + (PG.mas ? 4.4 : 1.8)), tw = gx1 - gx0, th = gy1 - gy0, PX = clamp(Math.floor(Math.sqrt((LVA ? (lf ? 1.2e6 : 2.2e6) : 1.0e6) / (tw * th)) / 8) * 8, 16, LVA ? (lf ? 32 : 40) : 28);   /* v518 RW: (sharper still, and a multiple of 8 for the lava's eighth-tile fields; kept only where the rock is, in chunks) */   /* v516 RL: (a lava island's jagged rock edge wants sharper pixels) */   /* (a whole number of pixels to each quarter tile) */
      const cv = document.createElement('canvas'); cv.width = tw * PX; cv.height = th * PX; const g = cv.getContext('2d'); if (!g) return;
      const U = v => v * PX, WX = x => (x - gx0) * PX, WY = y => (y - gy0) * PX;
      // the underside's outline (its top runs along the columns' edges, a hair under the lip)
      g.beginPath(); g.moveTo(WX(xa), WY(topAt(xa) - 0.06)); for (let c = 0; c < wd; c++) { const x0c = Math.max(xa, bx0 + c), x1c = Math.min(xb, bx0 + c + 1); if (x1c <= x0c) continue; const tp = Math.min(topAt(bx0 + c + 0.5), topAt(Math.max(xa, bx0 + c - 0.5)), topAt(Math.min(xb, bx0 + c + 1.5))) - 0.06; g.lineTo(WX(x0c), WY(tp)); g.lineTo(WX(x1c), WY(tp)); }   /* (a notch in the edge shows the rock behind it, not the void) */
      const bots = []; let pbB = null; for (let x = xb; x >= xa - 0.0001; x -= step) { const b = botAt(x); if (BR && pbB != null && Math.abs(b - pbB) > 0.02) { g.lineTo(WX(x + step * 0.5), WY(pbB)); g.lineTo(WX(x + step * 0.5), WY(b)); } bots.push([x, b]); g.lineTo(WX(x), WY(b)); pbB = b; } g.closePath();
      const PK = []; for (let c = 1; c < wd - 1; c++) { const x = bx0 + c; for (let y = by0; y < top[c] - 1; y++) if (isl(x, y) && gapT(x, y + 1)) { let y2 = y + 1; while (y2 < top[c] && gapT(x, y2)) y2++; g.rect(WX(x), WY(y + 1 - 0.06), PX, U(y2 - y - 1 + 0.12)); PK.push([x, y + 1, y2]); } }   /* (the rock under an inner edge too: a cleft between two parts of the island) */
      g.save(); g.clip();
      if (LOW) {   /* v509 DS: the low islands keep their bottoms as they were: the desert's own cliff (sand band, basalt or strata, sand falls) */
        const TX = typeof DUNE_PROPS !== 'undefined' && DUNE_PROPS.tex ? DUNE_PROPS.tex('cliff:' + PG.bio, 32) : null, col = (x, ty) => { if (TX) g.drawImage(TX.cv, (((x % 4) + 4) % 4) * TX.P, 0, TX.P, TX.cv.height, WX(x), WY(ty) - PX * 0.02, PX + 0.5, TX.cv.height * PX / TX.P * 1.7);   /* (drawn deeper than on the flat map, so the wild lip leaves it showing) */
          else { const gr = g.createLinearGradient(0, WY(ty), 0, WY(ty + 1.25)); gr.addColorStop(0, rgbS(PG.band, 1)); gr.addColorStop(0.18, PG.earth[1]); gr.addColorStop(1, PG.earth[3]); g.fillStyle = gr; g.fillRect(WX(x), WY(ty) - PX * 0.02, PX + 0.5, U(1.3)); } };
        for (let c = 0; c < wd; c++) col(bx0 + c, top[c] >= 0 ? top[c] : topAt(bx0 + c + 0.5)); for (const [x, y1] of PK) col(x, y1); }
      else {
      { const gr = g.createLinearGradient(0, WY(yb - 0.6), 0, WY(ymax)); gr.addColorStop(0, PG.earth[0]); gr.addColorStop(0.18, PG.earth[1]); gr.addColorStop(0.5, PG.earth[2]); gr.addColorStop(0.8, PG.earth[3]); gr.addColorStop(1, PG.earth[4]); g.fillStyle = gr; g.fillRect(WX(bx0 - 1), WY(by0), U(wd + 2), U(ymax - by0 + 1)); }
      if (LVA) {   /* v518 RW (the user: "I want actual rock lava texture" on the islands' sides and bottoms): the cliff's face shaded per
         pixel as rough lava rock: a craggy height field stretched down the face (blocks, ridges, pits), lit from the upper left, lit
         orange from the lava under it the deeper it goes, dark under the lip; its foot dissolves into the smoke instead of ending */
        const L0c = PG.lip0, L1c = PG.lip1, cw = cv.width, chh = cv.height, yA = clamp(Math.floor(WY(by0)), 0, chh - 1), im0 = g.getImageData(0, yA, cw, chh - yA), Q = im0.data, CC = PG.crack, ice = !!PG.ice;
        const t0c = now(); let NGX = 0, NGY = 0; const vng = (x, y, s2) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), du = 6 * fx * (1 - fx), dv = 6 * fy * (1 - fy), a = hh(xi, yi, s2), b = hh(xi + 1, yi, s2), c = hh(xi, yi + 1, s2), d = hh(xi + 1, yi + 1, s2), k = a - b - c + d; NGX = (b - a + k * v) * du; NGY = (c - a + k * u) * dv; return a + (b - a) * u + (c - a) * v + k * u * v; };
        const PKT = new Map(); for (const [x, y1, y2] of PK) PKT.set(x, (PKT.get(x) || []).concat([[y1, y2]]));   // (a cleft's own face: its top and its foot)
        const TPc = new Float32Array(cw), BTc = new Float32Array(cw); for (let px = 0; px < cw; px++) { const x = clamp(gx0 + (px + 0.5) / PX, xa, xb); TPc[px] = topAt(x); BTc[px] = botAt(x); }
        for (let py = 0; py < chh - yA; py++) { const y = gy0 + (py + yA + 0.5) / PX;
          for (let px = 0; px < cw; px++) { const o4 = (py * cw + px) * 4; if (Q[o4 + 3] === 0) continue; const x = gx0 + (px + 0.5) / PX;
            const n1 = vng(x * 2.2, y * 1.15, 573), g1x = NGX * 2.2, g1y = NGY * 1.15, n2 = vng(x * 3.6, y * 1.9, 575), s2 = n2 > 0.5 ? -2 : 2, g2x = NGX * 3.6 * s2, g2y = NGY * 1.9 * s2, n3 = vng(x * 8.5, y * 5, 577), gx = 0.42 * g1x + 0.38 * g2x + 0.2 * NGX * 8.5, gy = 0.42 * g1y + 0.38 * g2y + 0.2 * NGY * 5;
            let tp = TPc[px], bt = BTc[px]; if (y < tp - 0.02) { const cl = PKT.get(Math.floor(x)); if (cl) for (const [y1, y2] of cl) if (y >= y1 - 0.1 && y <= y2) { tp = y1; bt = Math.min(y2, y1 + 1.6); } }
            const nx = -gx * 0.32, ny = -gy * 0.32, nl = Math.sqrt(nx * nx + ny * ny + 1), vv = clamp((y - tp) / Math.max(0.3, bt - tp), 0, 1);
            const key = clamp((nx * -0.5 + ny * -0.55 + 0.68) / nl, 0, 1), up = clamp((ny * 0.9 + 0.35) / nl, 0, 1) * (0.15 + 0.85 * vv * vv);
            const ao = (0.5 + 0.5 * ss(0, 0.22, vv)) * (1 - 0.45 * ss(0.35, 1, vv)), gr = 0.82 + 0.34 * vn2(x * 14, y * 11, 579), ve = vn2(x * 19 + 1.1, y * 15 + 4.2, 581), lit = Math.pow(key, 1.3) * ao;
            let r = lerp(L0c[0] * 0.42, L1c[0] * 1.05, lit) * gr, gg = lerp(L0c[1] * 0.42, L1c[1] * 1.05, lit) * gr, b = lerp(L0c[2] * 0.42, L1c[2] * 1.05, lit) * gr;
            if (ve < 0.15) { const p = 0.4 + 0.45 * ve / 0.15; r *= p; gg *= p; b *= p; }   // (the gas pits of the rock)
            r += CC[0] * 0.5 * up; gg += CC[1] * 0.36 * up; b += CC[2] * 0.3 * up;
            if (ice && key > 0.7 && vv < 0.6) { const f = (key - 0.7) * 2 * (1 - vv); r = lerp(r, 226, f * 0.5); gg = lerp(gg, 238, f * 0.5); b = lerp(b, 250, f * 0.5); }
            const fade = ss(0.66, 1.04, vv + 0.24 * (vn2(x * 2.6, y * 2.6, 583) - 0.5));
            Q[o4] = r; Q[o4 + 1] = gg; Q[o4 + 2] = b; Q[o4 + 3] = Q[o4 + 3] * (1 - 0.9 * fade); } }
        g.putImageData(im0, 0, yA); STATS.cliffMs = (STATS.cliffMs || 0) + now() - t0c; }
      // the rock: chiselled facets (lit ones up and to the left, shadowed ones down and right)
      const facet = (f, cx, cy) => { const r = 0.18 + 0.5 * hh(f, i, sd0 + 23), n = 3 + Math.floor(hh(f, i, sd0 + 24) * 3), a0 = hh(f, i, sd0 + 25) * TAU;
        g.beginPath(); for (let q = 0; q < n; q++) { const a = a0 + q / n * TAU + (hh(f, q, sd0 + 26) - 0.5) * 0.9, rr = r * (0.6 + 0.6 * hh(f, q, sd0 + 27)); const px = WX(cx + Math.cos(a) * rr), py = WY(cy + Math.sin(a) * rr * 0.8); if (q) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath();
        const lit = hh(f, i, sd0 + 28), dk = (cy - yb) / Math.max(1, ymax - yb); g.fillStyle = lit < 0.4 ? rgbS(PG.facet, 0.1 * (1 - dk * 0.7)) : lit < 0.85 ? `rgba(0,0,0,${(0.16 + 0.12 * dk).toFixed(3)})` : rgbS(PG.fdk, 0.22 * (1 - dk)); g.fill();
        if (lit < 0.4) { g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = Math.max(1, PX * 0.03); g.stroke(); } };
      const area = wd * (ymax - yb + 1), nf = BNK || LVA || PG.mas ? 0 : Math.round(area * (lf ? 3 : 5) * (DS ? 0.5 : 1)); for (let f = 0; f < nf; f++) { const cx = bx0 - 0.3 + hh(f, i, sd0 + 21) * (wd + 0.6), b = botAt(clamp(cx, bx0, bx1 + 1)), tpp = topAt(cx); facet(f, cx, tpp + hh(f, i, sd0 + 22) * (b - tpp)); }
      for (const [x, y1, y2] of PK) for (let f = 0; f < (BNK ? 0 : Math.round((y2 - y1) * (lf ? 3 : 5))); f++) facet(9000 + f * 7 + x * 131 + y1, x + hh(f, x, sd0 + 29), y1 + hh(f, y1, sd0 + 30) * (y2 - y1));   /* (the clefts' rock) */
      // the strata (wavy seams near the top) and the cracks
      g.lineCap = 'round'; for (let s = 0; s < (BNK || LVA || PG.strata || PG.mas ? 0 : 3); s++) { const y0 = yb + 0.25 + s * 0.42 + hh(s, i, sd0 + 31) * 0.15; g.strokeStyle = `rgba(0,0,0,${(0.28 - s * 0.06).toFixed(3)})`; g.lineWidth = Math.max(1, PX * 0.035); g.beginPath();
        for (let x = bx0 - 0.5; x <= bx1 + 1.5; x += 0.25) { const y = y0 + (vn1(x * 1.3, sd0 + 40 + s) - 0.5) * 0.35; if (x === bx0 - 0.5) g.moveTo(WX(x), WY(y)); else g.lineTo(WX(x), WY(y)); } g.stroke();
        g.strokeStyle = rgbS(PG.seam, 0.07); g.beginPath(); for (let x = bx0 - 0.5; x <= bx1 + 1.5; x += 0.25) { const y = y0 - 0.05 + (vn1(x * 1.3, sd0 + 40 + s) - 0.5) * 0.35; if (x === bx0 - 0.5) g.moveTo(WX(x), WY(y)); else g.lineTo(WX(x), WY(y)); } g.stroke(); }
      const ncr = LVA || BR ? 0 : PG.mas ? Math.round(wd * 0.3) : BNK ? Math.round(wd * 0.25) : Math.max(2, Math.round(wd * 0.6)); g.strokeStyle = 'rgba(0,0,0,.4)'; for (let q = 0; q < ncr; q++) { let x = bx0 + hh(q, i, sd0 + 51) * wd, y = topAt(x) + 0.2 + hh(q, i, sd0 + 52) * 0.6; const b = botAt(clamp(x, bx0, bx1 + 1)); g.lineWidth = Math.max(1, PX * 0.04); g.beginPath(); g.moveTo(WX(x), WY(y));
        for (let s = 0; s < 6 && y < b - 0.2; s++) { x += (hh(q, s, sd0 + 53) - 0.5) * 0.5; y += 0.2 + hh(q, s, sd0 + 54) * 0.35; g.lineTo(WX(x), WY(y)); } g.stroke(); }
      if (LVA || PG.cols || PG.veins) {   /* v508 RZ: columnar basalt (vertical joints, each column's lit edge), molten veins seeping up from the lava; frost or crystal */
        g.lineCap = 'butt';
        if (PG.cols && !LVA) for (let x = bx0 - 0.3 + hh(2, i, sd0 + 131) * 0.3, q = 0; x < bx1 + 1.2; q++) { const w = 0.42 + 0.34 * hh(q, i, sd0 + 132), xm = clamp(x + w / 2, xa, xb), tp = topAt(xm), b = botAt(xm) + 0.1, y0 = tp + 0.05; if (b - y0 > 0.25) {
          g.fillStyle = rgbS(PG.facet, 0.06 + 0.05 * hh(q, i, sd0 + 137)); g.fillRect(WX(x), WY(y0), U(w * 0.38), U(b - y0)); g.fillStyle = `rgba(0,0,0,${(0.12 + 0.12 * hh(q, i, sd0 + 138)).toFixed(3)})`; g.fillRect(WX(x + w * 0.66), WY(y0), U(w * 0.34) + 1, U(b - y0));   // (each column's lit face and its shaded face)
          g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(WX(x + w) - Math.max(1, PX * 0.03), WY(y0), Math.max(1.5, PX * 0.06), U(b - y0));   // (the joint between columns)
          const nk = 1 + Math.floor(hh(q, i, sd0 + 135) * 2.2); for (let k = 0; k < nk; k++) { const yk = y0 + (b - y0) * (0.2 + 0.65 * hh(q, k, sd0 + 136)); g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(WX(x), WY(yk), U(w), Math.max(1, PX * 0.035)); g.fillStyle = rgbS(PG.facet, 0.1); g.fillRect(WX(x), WY(yk) + Math.max(1, PX * 0.035), U(w), Math.max(1, PX * 0.02)); } }   // (its cross-joints)
          x += w; }
        const CK = PG.crack, nv = LVA || PG.veins ? Math.max(1, Math.round(wd * 0.35)) : 0; g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
        for (let q = 0; q < nv; q++) { let x = bx0 + 0.3 + hh(q, i, sd0 + 141) * Math.max(0.1, wd - 0.6); const b = botAt(clamp(x, xa, xb)), tp = topAt(x), L = (b - tp) * (0.35 + 0.5 * hh(q, i, sd0 + 142)), pts = [[x, b + 0.05]]; let y = b + 0.05; for (let s = 0; s < 7 && y > b - L; s++) { x += (hh(q, s, sd0 + 143) - 0.5) * 0.35; y -= 0.12 + 0.2 * hh(q, s, sd0 + 144); pts.push([x, y]); }
          for (const [w, a] of [[0.2, 0.14], [0.09, 0.32], [0.035, 0.85]]) { const gr = g.createLinearGradient(0, WY(b), 0, WY(b - L)); gr.addColorStop(0, rgbS(CK, a)); gr.addColorStop(1, rgbS(CK, 0)); g.strokeStyle = gr; g.lineWidth = Math.max(1, PX * w); g.beginPath(); pts.forEach((p2, k) => (k ? g.lineTo(WX(p2[0]), WY(p2[1])) : g.moveTo(WX(p2[0]), WY(p2[1])))); g.stroke(); } }
        g.globalCompositeOperation = 'source-over';
        if (PG.crystal) { const nc = Math.round(wd * 0.45); for (let q = 0; q < nc; q++) { const x = bx0 + 0.3 + hh(q, i, sd0 + 151) * Math.max(0.1, wd - 0.6), tp = topAt(x), b = botAt(clamp(x, xa, xb)); if (b - tp < 0.6) continue; const y = tp + 0.25 + hh(q, i, sd0 + 152) * (b - tp - 0.45), n = 2 + Math.floor(hh(q, i, sd0 + 153) * 3);
          for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + (k - (n - 1) / 2) * 0.45 + (hh(q, k, sd0 + 154) - 0.5) * 0.3, L = 0.18 + 0.22 * hh(q, k, sd0 + 155), w = 0.05 + 0.03 * hh(q, k, sd0 + 156), ca = Math.cos(a), sa = Math.sin(a), ex = x + ca * L, ey = y + sa * L, nx = -sa * w, ny = ca * w;
            const gr = g.createLinearGradient(WX(x), WY(y), WX(ex), WY(ey)); gr.addColorStop(0, '#5A1030'); gr.addColorStop(0.6, '#D8306A'); gr.addColorStop(1, '#FFC0D8'); g.fillStyle = gr; g.beginPath(); g.moveTo(WX(x - nx), WY(y - ny)); g.lineTo(WX(ex - nx * 0.4), WY(ey - ny * 0.4)); g.lineTo(WX(ex + ca * 0.06), WY(ey + sa * 0.06)); g.lineTo(WX(ex + nx * 0.4), WY(ey + ny * 0.4)); g.lineTo(WX(x + nx), WY(y + ny)); g.closePath(); g.fill();
            g.strokeStyle = 'rgba(255,220,235,.45)'; g.lineWidth = Math.max(1, PX * 0.02); g.beginPath(); g.moveTo(WX(x - nx * 0.3), WY(y - ny * 0.3)); g.lineTo(WX(ex), WY(ey)); g.stroke(); }
          g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(WX(x), WY(y - 0.12), 0, WX(x), WY(y - 0.12), U(0.45)); gr.addColorStop(0, 'rgba(255,80,140,.28)'); gr.addColorStop(1, 'rgba(255,80,140,0)'); g.fillStyle = gr; g.fillRect(WX(x - 0.45), WY(y - 0.57), U(0.9), U(0.9)); g.globalCompositeOperation = 'source-over'; } }
        if (PG.ice) { for (let x = bx0 + 0.05; x < bx1 + 0.95; x += 0.25) { const tp = topAt(x), gr = g.createLinearGradient(0, WY(tp), 0, WY(tp + 0.32)); gr.addColorStop(0, 'rgba(220,240,255,.42)'); gr.addColorStop(1, 'rgba(220,240,255,0)'); g.fillStyle = gr; g.fillRect(WX(x), WY(tp), U(0.25) + 1, U(0.32)); }   // (a frosted band under the lip)
          for (let x = bx0 + 0.05; x < bx1 + 0.95; x += 0.16) { const hq = hh(Math.floor(x * 7), i, sd0 + 161); if (hq > 0.55) continue; const tp = topAt(x), L = 0.12 + 0.45 * hh(Math.floor(x * 7), i, sd0 + 162), w = 0.035 + 0.035 * hq, gr = g.createLinearGradient(0, WY(tp), 0, WY(tp + 0.1 + L)); gr.addColorStop(0, 'rgba(236,248,255,.95)'); gr.addColorStop(1, 'rgba(150,200,240,.25)'); g.fillStyle = gr; g.beginPath(); g.moveTo(WX(x - w), WY(tp)); g.lineTo(WX(x + w), WY(tp)); g.lineTo(WX(x + w * 0.1), WY(tp + 0.1 + L)); g.closePath(); g.fill(); } } }   // (icicles)
      if (BNK) {   /* v505 BF: the bunker's wall: concrete panels on an iron frame, bands of rivets weeping rust, round portholes lit from inside */
        g.lineCap = 'butt';
        for (let x = bx0 + 0.6 + hh(0, i, sd0 + 101) * 0.6, q = 0; x < bx1 + 0.6; x += 1.15 + 0.6 * hh(q, i, sd0 + 102), q++) { const tp = topAt(x), b = botAt(clamp(x, xa, xb)); g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(WX(x) - Math.max(1, PX * 0.05), WY(tp), Math.max(2, PX * 0.1), U(b - tp)); g.fillStyle = rgbS(PG.facet, 0.1); g.fillRect(WX(x) + Math.max(1, PX * 0.05), WY(tp), Math.max(1, PX * 0.035), U(b - tp)); }
        for (let s = 0; s < 4; s++) { const yo = 0.2 + s * 0.55;
          for (let x = bx0; x < bx1 + 1; x += 0.25) { const tp = topAt(x), b = botAt(clamp(x, xa, xb)), y = tp + yo; if (y > b - 0.14) continue;
            g.fillStyle = 'rgba(30,24,20,.55)'; g.fillRect(WX(x), WY(y - 0.05), U(0.25) + 1, U(0.1)); g.fillStyle = rgbS(PG.facet, 0.12); g.fillRect(WX(x), WY(y - 0.05), U(0.25) + 1, Math.max(1, PX * 0.02));
            const rx = x + 0.125; g.fillStyle = 'rgba(10,8,6,.6)'; g.beginPath(); g.arc(WX(rx) + 1, WY(y) + 1, U(0.035), 0, TAU); g.fill(); g.fillStyle = 'rgba(206,194,170,.75)'; g.beginPath(); g.arc(WX(rx), WY(y), U(0.032), 0, TAU); g.fill();
            if (hh(Math.floor(x * 4), s, sd0 + 103) < 0.35) { const L = 0.2 + 0.7 * hh(Math.floor(x * 4), s, sd0 + 104), y2 = Math.min(b, y + L), gr = g.createLinearGradient(0, WY(y), 0, WY(y2)); gr.addColorStop(0, rgbS(PG.drip, 0.6)); gr.addColorStop(1, rgbS(PG.drip, 0)); g.fillStyle = gr; g.fillRect(WX(rx) - U(0.03), WY(y), U(0.06) + 1, U(y2 - y)); } } }
        for (let x = bx0 + 1 + hh(1, i, sd0 + 105) * 0.8, q = 0; x < bx1; x += 2.2 + 1.2 * hh(q, i, sd0 + 106), q++) { const tp = topAt(x), b = botAt(clamp(x, xa, xb)); if (b - tp < 0.85) continue; const y = tp + (b - tp) * 0.5, r = 0.17;
          g.fillStyle = '#14100C'; g.beginPath(); g.arc(WX(x), WY(y), U(r + 0.07), 0, TAU); g.fill(); g.strokeStyle = 'rgba(160,148,124,.6)'; g.lineWidth = Math.max(1, PX * 0.03); g.beginPath(); g.arc(WX(x), WY(y), U(r + 0.05), Math.PI * 1.1, Math.PI * 1.9); g.stroke();
          const gr = g.createRadialGradient(WX(x - 0.04), WY(y - 0.04), 0, WX(x), WY(y), U(r)); gr.addColorStop(0, '#FFE6B0'); gr.addColorStop(0.5, '#FF9A3C'); gr.addColorStop(1, '#7A2C0C'); g.fillStyle = gr; g.beginPath(); g.arc(WX(x), WY(y), U(r), 0, TAU); g.fill();
          g.strokeStyle = 'rgba(20,14,10,.75)'; g.lineWidth = Math.max(1, PX * 0.025); g.beginPath(); g.moveTo(WX(x - r), WY(y)); g.lineTo(WX(x + r), WY(y)); g.moveTo(WX(x), WY(y - r)); g.lineTo(WX(x), WY(y + r)); g.stroke(); PHS.push([x, y]); } }
      // the light: lit from the left, the right side and the deep in shadow
      { const gr = g.createLinearGradient(WX(bx0), 0, WX(bx1 + 1), 0); gr.addColorStop(0, rgbS(PG.light, 0.08)); gr.addColorStop(0.45, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = gr; g.fillRect(WX(bx0 - 1), WY(by0), U(wd + 2), U(ymax - by0 + 1)); }
      if (PG.strata) {   /* v509 DS: the mesas' red strata: wavy bands of cream, orange, rust and maroon, a dark seam between each */
        const SC = [[238, 190, 140], [218, 124, 66], [170, 74, 40], [232, 150, 88], [130, 50, 30], [206, 104, 54]];
        for (let s = 0; s < 40; s++) { const y0 = yb - 0.15 + s * 0.38, y1 = y0 + 0.38; if (y0 > ymax) break; const C = SC[(s + i) % 6], wv = x => (vn1(x * 0.9, sd0 + 200 + s) - 0.5) * 0.3 + (vn1(x * 3.1, sd0 + 220 + s) - 0.5) * 0.06;
          g.beginPath(); for (let x = bx0 - 0.5; x <= bx1 + 1.5; x += 0.25) { const y = y0 + wv(x); if (x === bx0 - 0.5) g.moveTo(WX(x), WY(y)); else g.lineTo(WX(x), WY(y)); } for (let x = bx1 + 1.5; x >= bx0 - 0.5; x -= 0.25) g.lineTo(WX(x), WY(y1 + wv(x + 0.37)));
          g.closePath(); g.fillStyle = rgbS(C, 0.62 * (1 - 0.5 * clamp((y0 - yb) / Math.max(1, ymax - yb), 0, 1))); g.fill();
          g.strokeStyle = 'rgba(40,10,4,.35)'; g.lineWidth = Math.max(1, PX * 0.03); g.beginPath(); for (let x = bx0 - 0.5; x <= bx1 + 1.5; x += 0.25) { const y = y0 + wv(x); if (x === bx0 - 0.5) g.moveTo(WX(x), WY(y)); else g.lineTo(WX(x), WY(y)); } g.stroke(); }
        g.strokeStyle = 'rgba(30,8,4,.4)'; g.lineWidth = Math.max(1, PX * 0.035); for (let q = 0; q < Math.round(wd * 0.9); q++) { const x = bx0 + hh(q, i, sd0 + 231) * wd, tp = topAt(x), b = botAt(clamp(x, xa, xb)); g.beginPath(); g.moveTo(WX(x), WY(tp + 0.1)); g.lineTo(WX(x + (hh(q, i, sd0 + 232) - 0.5) * 0.2), WY(lerp(tp, b, 0.4 + 0.5 * hh(q, i, sd0 + 233)))); g.stroke(); } }   // (the weathering's long vertical cracks)
      if (DS && PG.veins) {   /* v509 DS: bones in the night stone: old vertebrae and long bones locked in the rock */
        const nb = Math.round(wd * (ymax - yb) * 0.22); g.lineCap = 'round';
        for (let q = 0; q < nb; q++) { const x = bx0 + 0.2 + hh(q, i, sd0 + 241) * Math.max(0.1, wd - 0.4), tp = topAt(x), b = botAt(clamp(x, xa, xb)); if (b - tp < 0.8) continue; const y = tp + 0.35 + hh(q, i, sd0 + 242) * (b - tp - 0.7), a = hh(q, i, sd0 + 243) * Math.PI, L = 0.18 + 0.3 * hh(q, i, sd0 + 244), ca = Math.cos(a) * L, sa = Math.sin(a) * L * 0.8, w = 0.045 + 0.02 * hh(q, i, sd0 + 245);
          g.strokeStyle = 'rgba(6,8,14,.6)'; g.lineWidth = U(w * 1.9); g.beginPath(); g.moveTo(WX(x - ca), WY(y - sa)); g.lineTo(WX(x + ca), WY(y + sa)); g.stroke();
          g.strokeStyle = 'rgba(206,214,226,.7)'; g.lineWidth = U(w); g.stroke(); g.fillStyle = 'rgba(214,222,232,.75)'; for (const sg of [-1, 1]) for (const o of [-1, 1]) { g.beginPath(); g.arc(WX(x + sg * ca) + o * U(w * 0.5) * Math.sin(a), WY(y + sg * sa) - o * U(w * 0.5) * Math.cos(a), U(w * 0.75), 0, TAU); g.fill(); } } }
      if (DS) { for (let x = bx0 - 0.2; x < bx1 + 1.2; x += 0.2) { const tp = topAt(x), Lb = 0.2 + 0.25 * vn1(x * 1.7, sd0 + 251), gr = g.createLinearGradient(0, WY(tp), 0, WY(tp + Lb)); gr.addColorStop(0, rgbS(PG.band, 0.95)); gr.addColorStop(0.6, rgbS(PG.band, 0.45)); gr.addColorStop(1, rgbS(PG.band, 0)); g.fillStyle = gr; g.fillRect(WX(x), WY(tp - 0.04), U(0.2) + 1, U(Lb + 0.04)); } }   /* v509 DS: (the sand of the top spilling over the rock's lip) */
      if (PG.mas) {   /* v521 SP: Rift 4's islands are cut masonry: courses of dressed blocks (each its own tone, its top edge caught by the
         light, its joints dark), broken and gaping further down the keel; a gilded moulding under the lip; dials (the Halls) or violet
         runes (the Kennels) carved in a few blocks */
        if (BR) brFace(); else {
        const GD = PG.gold, G2 = PG.gold2, JN = PG.joint, CH = 0.34, dkS = [], ltS = [], seg = (A, x0, y0, x1, y1) => A.push(WX(x0), WY(y0), WX(x1), WY(y1)), strokeS = A => { g.beginPath(); for (let k = 0; k < A.length; k += 4) { g.moveTo(A[k], A[k + 1]); g.lineTo(A[k + 2], A[k + 3]); } g.stroke(); }, hole = [], dial = [];
        for (let y = yb + 0.28, r = 0; y < ymax + 0.3; y += CH * (0.85 + 0.3 * hh(r, i, sd0 + 300)), r++) {
          let x = bx0 - 0.7 + hh(r, i, sd0 + 301) * 0.7; const ys = y, ye = y + CH;
          while (x < bx1 + 1.7) { const q = Math.floor(x * 7 + r * 31), w = 0.5 + 0.8 * hh(q, r, sd0 + 302), tone = hh(q, r, sd0 + 303), bm = botAt(clamp(x + w / 2, xa, xb)), deep = (ys - yb) / Math.max(0.6, bm - yb);
            if (deep > 0.5 && tone < 0.16 + 0.2 * deep) hole.push([x, ys, w, CH]);
            else { g.fillStyle = tone < 0.3 ? rgbS(PG.facet, 0.05 + 0.06 * (0.3 - tone) / 0.3) : tone > 0.7 ? `rgba(0,0,0,${(0.06 + 0.16 * (tone - 0.7) / 0.3).toFixed(3)})` : 'rgba(0,0,0,0)'; if (tone < 0.3 || tone > 0.7) g.fillRect(WX(x), WY(ys), U(w), U(CH));
              seg(ltS, x + 0.03, ys + 0.03, x + w - 0.04, ys + 0.03); seg(ltS, x + 0.03, ys + 0.03, x + 0.03, ye - 0.05);
              if (tone > 0.93 && deep < 0.7) dial.push([x + w / 2, ys + CH / 2, Math.min(w, CH) * 0.36, q]); }
            seg(dkS, x, ys, x, ye); x += w; }
          seg(dkS, bx0 - 1, ys, bx1 + 2, ys); }
        g.lineCap = 'butt'; g.strokeStyle = rgbS(PG.facet, 0.16); g.lineWidth = Math.max(1, PX * 0.03); strokeS(ltS);
        g.strokeStyle = rgbS(JN, 0.78); g.lineWidth = Math.max(1, PX * 0.045); strokeS(dkS);
        for (const [x, y, w, h] of hole) { const gr = g.createLinearGradient(0, WY(y), 0, WY(y + h)); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(1, rgbS(PG.cleft, 0.5)); g.fillStyle = gr; g.fillRect(WX(x + 0.02), WY(y + 0.02), U(w - 0.04), U(h - 0.03)); g.fillStyle = rgbS(PG.facet, 0.12); g.fillRect(WX(x + 0.02), WY(y + h - 0.06), U(w - 0.04), U(0.04)); }   // (a block fallen out: its socket, its sill catching the light)
        for (const [x, y, r, q] of dial) { if (PG.hang === 'clock') { g.strokeStyle = rgbS(GD, 0.55); g.lineWidth = Math.max(1, PX * 0.03); g.beginPath(); g.arc(WX(x), WY(y), U(r), 0, TAU); g.stroke(); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, r0 = k % 3 ? 0.8 : 0.66; g.beginPath(); g.moveTo(WX(x + Math.cos(a) * r * r0), WY(y + Math.sin(a) * r * r0)); g.lineTo(WX(x + Math.cos(a) * r * 0.95), WY(y + Math.sin(a) * r * 0.95)); g.stroke(); }
            const a1 = hh(q, 1, sd0 + 311) * TAU, a2 = hh(q, 2, sd0 + 312) * TAU; g.lineWidth = Math.max(1, PX * 0.04); g.beginPath(); g.moveTo(WX(x), WY(y)); g.lineTo(WX(x + Math.cos(a1) * r * 0.55), WY(y + Math.sin(a1) * r * 0.55)); g.moveTo(WX(x), WY(y)); g.lineTo(WX(x + Math.cos(a2) * r * 0.8), WY(y + Math.sin(a2) * r * 0.8)); g.stroke(); }
          else { g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgbS(GD, 0.5); g.lineWidth = Math.max(1, PX * 0.035); g.beginPath(); for (let k = 0; k < 4; k++) { const a = hh(q, k, sd0 + 313) * TAU, b2 = a + 1.4 + hh(q, k, sd0 + 314) * 2; g.moveTo(WX(x + Math.cos(a) * r), WY(y + Math.sin(a) * r)); g.lineTo(WX(x + Math.cos(b2) * r * 0.7), WY(y + Math.sin(b2) * r * 0.7)); } g.stroke();
            const gr = g.createRadialGradient(WX(x), WY(y), 0, WX(x), WY(y), U(r * 1.8)); gr.addColorStop(0, rgbS(GD, 0.22)); gr.addColorStop(1, rgbS(GD, 0)); g.fillStyle = gr; g.fillRect(WX(x - r * 1.8), WY(y - r * 1.8), U(r * 3.6), U(r * 3.6)); g.globalCompositeOperation = 'source-over'; } }   // (a stopped dial; a violet rune)
        { const band = x => Math.max(topAt(x), topS(x)) + 0.13; g.lineCap = 'round'; g.lineJoin = 'round';
          for (const [w, col] of [[0.13, rgbS(JN, 0.85)], [0.09, rgbS(G2, 0.95)], [0.03, rgbS(GD, 0.9)]]) { g.strokeStyle = col; g.lineWidth = Math.max(1, U(w)); g.beginPath(); for (let x = xa; x <= xb + 0.001; x += 0.125) { const y = band(x) + (w === 0.03 ? -0.025 : 0); if (x === xa) g.moveTo(WX(x), WY(y)); else g.lineTo(WX(x), WY(y)); } g.stroke(); }
          g.fillStyle = rgbS(GD, 0.75); for (let x = xa + 0.4; x < xb - 0.2; x += 0.9 + 0.5 * hh(Math.floor(x * 3), i, sd0 + 321)) { const y = band(x); g.beginPath(); g.arc(WX(x), WY(y), Math.max(1, U(0.035)), 0, TAU); g.fill(); } }   // (the gilded moulding and its studs)
        }
      }
      // moss along the top of the face, with drips hanging from it, and glowing specks
      for (let x = bx0; x < (BNK || LVA || DS || PG.mas ? bx0 : bx1 + 1); x += 0.2) { const tp = topAt(x), m = fb2(x * 1.7, i * 3.1, sd0 + 61); if (m < 0.38) continue; const hgt = 0.12 + (m - 0.38) * 1.2; g.fillStyle = rgbS(PG.moss, 0.5 + 0.3 * m); g.beginPath(); g.ellipse(WX(x + 0.1), WY(tp + hgt * 0.4), U(0.17), U(hgt * 0.6), 0, 0, TAU); g.fill();
        if (hh(Math.floor(x * 5), i, sd0 + 62) < 0.32) { const L2 = 0.25 + hh(Math.floor(x * 5), i, sd0 + 63) * 0.8, xx = x + 0.1; g.strokeStyle = rgbS(PG.drip, 0.75); g.lineWidth = Math.max(1, PX * 0.05); g.beginPath(); g.moveTo(WX(xx), WY(tp + 0.1)); g.quadraticCurveTo(WX(xx + 0.06), WY(tp + L2 * 0.6), WX(xx - 0.03), WY(tp + L2)); g.stroke(); } }
      const nsp = BNK || BR ? 0 : Math.round(wd * (LVA || DS ? 0.6 : lf ? 1.2 : 2.4)); for (let q = 0; q < nsp; q++) { const x = bx0 + hh(q, i, sd0 + 71) * wd, b = botAt(x), tp = topAt(x), y = tp + 0.15 + hh(q, i, sd0 + 72) * (b - tp - 0.3) * 0.7, r = 0.03 + 0.04 * hh(q, i, sd0 + 73);
        const gr = g.createRadialGradient(WX(x), WY(y), 0, WX(x), WY(y), U(r * 4)); gr.addColorStop(0, rgbS(PG.speck, 0.5)); gr.addColorStop(1, rgbS(PG.speck, 0)); g.fillStyle = gr; g.fillRect(WX(x) - U(r * 4), WY(y) - U(r * 4), U(r * 8), U(r * 8)); g.fillStyle = PG.speckC; g.beginPath(); g.arc(WX(x), WY(y), U(r), 0, TAU); g.fill(); }
      // the green mist gathering over the lower rock
      if (LVA) { const CK = PG.crack, gr = g.createLinearGradient(0, WY(ymax + 0.1), 0, WY(ymax - 1.7)); gr.addColorStop(0, rgbS(CK, 0.3)); gr.addColorStop(0.35, rgbS(CK, 0.1)); gr.addColorStop(1, rgbS(CK, 0)); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(WX(bx0 - 1), WY(ymax - 1.7), U(wd + 2), U(1.9)); g.globalCompositeOperation = 'source-over'; }   /* v508 RZ: (the cliff lit from the lava below) */
      else if (TWR) { const gr = g.createLinearGradient(0, WY(ymax - 2.6), 0, WY(ymax)); gr.addColorStop(0, rgbS(PG.mist, 0)); gr.addColorStop(0.6, rgbS(PG.mist, 0.35)); gr.addColorStop(1, rgbS(PG.mist2, 0.7)); g.fillStyle = gr; g.fillRect(WX(bx0 - 1), WY(ymax - 2.6), U(wd + 2), U(2.7));
        g.globalCompositeOperation = 'destination-out'; const gf = g.createLinearGradient(0, WY(ymax - 1.8), 0, WY(ymax - 0.1)); gf.addColorStop(0, 'rgba(0,0,0,0)'); gf.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gf; g.fillRect(WX(bx0 - 1), WY(ymax - 1.8), U(wd + 2), U(2)); g.globalCompositeOperation = 'source-over'; }   /* v509 DS: (the mesa's foot lost in the desert's dust, reaching the ground below) */
      else if (BNK) { const yw = yb + 0.3 + Dk, gr = g.createLinearGradient(0, WY(yw - 0.5), 0, WY(yw)); gr.addColorStop(0, 'rgba(20,40,30,0)'); gr.addColorStop(0.6, 'rgba(22,44,32,.45)'); gr.addColorStop(1, 'rgba(8,20,16,.85)'); g.fillStyle = gr; g.fillRect(WX(bx0 - 1), WY(yw - 0.5), U(wd + 2), U(0.6)); }   /* v505 BF: (the slime at the bunker's waterline) */
      else if (WTR) { const gr = g.createLinearGradient(0, WY(yb + 0.05), 0, WY(ymax)); gr.addColorStop(0, rgbS(PG.mist, 0)); gr.addColorStop(0.55, rgbS(PG.mist, 0.35)); gr.addColorStop(1, rgbS(PG.mist2, 0.85)); g.fillStyle = gr; g.fillRect(WX(bx0 - 1), WY(yb), U(wd + 2), U(ymax - yb + 1)); }   /* v502 EO: (the bank's foot sunk in the water) */
      else { const gr = g.createLinearGradient(0, WY(yb + 0.4), 0, WY(ymax)); gr.addColorStop(0, rgbS(PG.mist, 0)); gr.addColorStop(0.6, rgbS(PG.mist, 0.12)); gr.addColorStop(1, rgbS(PG.mist2, 0.3)); g.fillStyle = gr; g.fillRect(WX(bx0 - 1), WY(yb), U(wd + 2), U(ymax - yb + 1)); }
      for (const [x, y1, y2] of PK) { const gr = g.createLinearGradient(0, WY(y1), 0, WY(y1 + 1.8)); gr.addColorStop(0, 'rgba(12,7,5,0)'); gr.addColorStop(0.5, 'rgba(12,7,5,.55)'); gr.addColorStop(1, rgbS(PG.cleft, 0.88)); g.fillStyle = gr; g.fillRect(WX(x), WY(y1), PX, U(y2 - y1));
        const gm = g.createLinearGradient(0, WY(y1 + 0.6), 0, WY(y1 + 2.4)); gm.addColorStop(0, rgbS(PG.mist, 0)); gm.addColorStop(1, rgbS(PG.mist2, WTR ? 0.6 : LVA ? 0.5 : 0.22)); g.fillStyle = gm; g.fillRect(WX(x), WY(y1), PX, U(y2 - y1)); }   /* (a cleft falls away into the dark and the mist) */
      }
      g.restore();
      if (PG.mas) {   /* v521 SP: what hangs under a tomb island: the Halls' chains (iron links, a weight, a stopped clock or an hourglass at
         the end); the Kennels' stairs going nowhere, flights of steps running down into the void, and an empty doorframe; loose
         blocks drifting under the keel */
        const GD = PG.gold, G2 = PG.gold2, JN = PG.joint, stone = (x, y, w, h, k) => { const gr = g.createLinearGradient(WX(x), WY(y), WX(x + w), WY(y + h)); gr.addColorStop(0, PG.earth[0]); gr.addColorStop(1, PG.earth[3]); g.fillStyle = gr; g.fillRect(WX(x), WY(y), U(w), U(h)); g.fillStyle = rgbS(PG.facet, 0.18 * k); g.fillRect(WX(x), WY(y), U(w), Math.max(1, U(0.04))); g.strokeStyle = rgbS(JN, 0.8); g.lineWidth = Math.max(1, PX * 0.03); g.strokeRect(WX(x), WY(y), U(w), U(h)); };
        let last = -9; for (let q = 0; q < bots.length; q++) { const [x, b] = bots[q]; if (x - last < 1.3 && last > -9 || Math.abs(x - last) < 1.3 || hh(q, i, sd0 + 331) > 0.22 || x < xa + 0.4 || x > xb - 0.4) continue; last = x; const kind = hh(q, i, sd0 + 332), L = 0.9 + 2.2 * hh(q, i, sd0 + 333);
          if (PG.hang === 'clock') { const n = Math.max(4, Math.round(L / 0.16)), sw = (hh(q, i, sd0 + 334) - 0.5) * 0.25, P = u => [x + sw * u * u, b - 0.06 + L * u];
            for (let k = 0; k < n; k++) { const [px, py] = P((k + 0.5) / n), vert = k % 2 === 0; g.strokeStyle = 'rgba(8,10,16,.95)'; g.lineWidth = Math.max(1.5, U(0.05)); g.beginPath(); g.ellipse(WX(px), WY(py), U(vert ? 0.045 : 0.075), U(vert ? 0.09 : 0.05), 0, 0, TAU); g.stroke(); g.strokeStyle = rgbS(G2, 0.55); g.lineWidth = Math.max(1, U(0.018)); g.beginPath(); g.ellipse(WX(px) - U(0.01), WY(py) - U(0.01), U(vert ? 0.04 : 0.068), U(vert ? 0.082 : 0.044), 0, Math.PI, Math.PI * 1.7); g.stroke(); }
            const [ex, ey] = P(1);
            if (kind < 0.4) { const r = 0.22 + 0.12 * hh(q, i, sd0 + 335), gr = g.createRadialGradient(WX(ex - r * 0.35), WY(ey + r * 0.6), 0, WX(ex), WY(ey + r), U(r * 1.1)); gr.addColorStop(0, '#FFF2C8'); gr.addColorStop(0.35, rgbS(GD, 1)); gr.addColorStop(0.8, rgbS(G2, 1)); gr.addColorStop(1, '#3A2A10'); g.fillStyle = gr; g.beginPath(); g.arc(WX(ex), WY(ey + r), U(r), 0, TAU); g.fill(); g.strokeStyle = 'rgba(40,28,8,.7)'; g.lineWidth = Math.max(1, U(0.02)); g.beginPath(); g.arc(WX(ex), WY(ey + r), U(r * 0.72), 0, TAU); g.stroke(); }   // (a pendulum's bob)
            else if (kind < 0.7) { const h = 0.5, w = 0.2; g.fillStyle = rgbS(G2, 1); g.fillRect(WX(ex - w - 0.04), WY(ey), U(w * 2 + 0.08), U(0.06)); g.fillRect(WX(ex - w - 0.04), WY(ey + h), U(w * 2 + 0.08), U(0.06)); g.fillStyle = 'rgba(200,220,255,.28)'; g.beginPath(); g.moveTo(WX(ex - w), WY(ey + 0.06)); g.quadraticCurveTo(WX(ex - w * 0.1), WY(ey + h / 2), WX(ex - w), WY(ey + h)); g.lineTo(WX(ex + w), WY(ey + h)); g.quadraticCurveTo(WX(ex + w * 0.1), WY(ey + h / 2), WX(ex + w), WY(ey + 0.06)); g.closePath(); g.fill(); g.fillStyle = rgbS(GD, 0.9); g.beginPath(); g.moveTo(WX(ex - w * 0.8), WY(ey + h)); g.lineTo(WX(ex), WY(ey + h * 0.66)); g.lineTo(WX(ex + w * 0.8), WY(ey + h)); g.closePath(); g.fill(); g.fillRect(WX(ex - 0.012), WY(ey + h * 0.5), U(0.024), U(h * 0.18)); }   // (an hourglass, its sand stopped)
            else { const r = 0.28; g.fillStyle = rgbS(G2, 1); g.beginPath(); g.arc(WX(ex), WY(ey + r), U(r + 0.04), 0, TAU); g.fill(); g.fillStyle = '#EDE3C8'; g.beginPath(); g.arc(WX(ex), WY(ey + r), U(r), 0, TAU); g.fill(); g.strokeStyle = '#2A2418'; g.lineWidth = Math.max(1, U(0.02)); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.beginPath(); g.moveTo(WX(ex + Math.cos(a) * r * 0.78), WY(ey + r + Math.sin(a) * r * 0.78)); g.lineTo(WX(ex + Math.cos(a) * r * 0.92), WY(ey + r + Math.sin(a) * r * 0.92)); g.stroke(); }
              g.lineWidth = Math.max(1, U(0.035)); g.beginPath(); g.moveTo(WX(ex), WY(ey + r)); g.lineTo(WX(ex + r * 0.5), WY(ey + r - r * 0.2)); g.moveTo(WX(ex), WY(ey + r)); g.lineTo(WX(ex - r * 0.12), WY(ey + r - r * 0.7)); g.stroke(); g.strokeStyle = 'rgba(20,16,10,.45)'; g.beginPath(); g.moveTo(WX(ex - r * 0.7), WY(ey + r * 0.6)); g.lineTo(WX(ex + r * 0.2), WY(ey + r * 1.3)); g.lineTo(WX(ex + r * 0.5), WY(ey + r * 1.8)); g.stroke(); } }   // (a stopped clock, cracked)
          else { if (kind < 0.62) { const dir = hh(q, i, sd0 + 336) < 0.5 ? -1 : 1, n = 3 + Math.floor(hh(q, i, sd0 + 337) * 4), sw2 = 0.34, sh = 0.26, dp = 0.32;   // (a flight of steps running down into the void)
              for (let k = 0; k < n; k++) { const sx = x + dir * k * sw2 - (dir < 0 ? sw2 : 0), sy = b - 0.1 + k * sh; g.fillStyle = PG.earth[1]; g.fillRect(WX(sx), WY(sy), U(sw2), U(dp + sh)); g.fillStyle = rgbS(PG.lip1, 0.85); g.fillRect(WX(sx), WY(sy), U(sw2), U(0.07)); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(WX(sx), WY(sy + 0.07), U(sw2), U(sh)); g.strokeStyle = rgbS(JN, 0.85); g.lineWidth = Math.max(1, PX * 0.03); g.strokeRect(WX(sx), WY(sy), U(sw2), U(dp + sh)); }
              const kx = x + dir * n * sw2 - (dir < 0 ? sw2 : 0), ky = b - 0.1 + n * sh; g.fillStyle = rgbS(GD, 0.4); g.fillRect(WX(kx), WY(ky - sh), U(sw2), Math.max(1, U(0.03))); }
            else if (kind < 0.82) { const h = 0.95, w = 0.5, y0 = b + 0.25 + L * 0.25; g.strokeStyle = 'rgba(10,8,20,.95)'; g.lineWidth = Math.max(2, U(0.12)); g.strokeRect(WX(x - w / 2), WY(y0), U(w), U(h)); const gr = g.createLinearGradient(0, WY(y0), 0, WY(y0 + h)); gr.addColorStop(0, rgbS(GD, 0.55)); gr.addColorStop(1, rgbS(PG.mist3, 0.15)); g.fillStyle = gr; g.fillRect(WX(x - w / 2 + 0.05), WY(y0 + 0.05), U(w - 0.1), U(h - 0.08)); g.strokeStyle = rgbS(G2, 0.9); g.lineWidth = Math.max(1, U(0.035)); g.strokeRect(WX(x - w / 2 - 0.04), WY(y0 - 0.04), U(w + 0.08), U(h + 0.06)); }   // (an empty doorframe, light through it from nowhere)
            else stone(x - 0.2, b + 0.3 + L * 0.3, 0.4, 0.3, 1); }
          for (let k = 0; k < 2; k++) if (hh(q, k, sd0 + 338) < 0.5) { const w = 0.16 + 0.22 * hh(q, k, sd0 + 339); stone(x + (k ? 0.6 : -0.75) + hh(q, k, sd0 + 340) * 0.3, b + 0.25 + hh(q, k, sd0 + 341) * 1.4, w, w * 0.8, 1); } }   // (loose blocks drifting below)
      }
      // the roots hanging from the tips, and the mist that softens the jagged underside
      g.lineCap = 'round'; for (let q = 0; q < bots.length; q += 2) { const [x, b] = bots[q]; if (WTR || BNK || LVA || DS || PG.mas || hh(q, i, sd0 + 81) > 0.3) continue; const L2 = 0.3 + 1.0 * hh(q, i, sd0 + 82), sw = (hh(q, i, sd0 + 83) - 0.5) * 0.6; g.strokeStyle = rgbS(PG.root, 0.9); g.lineWidth = Math.max(1, PX * (0.03 + 0.03 * hh(q, i, sd0 + 84)));
        g.beginPath(); g.moveTo(WX(x), WY(b - 0.05)); g.bezierCurveTo(WX(x + sw), WY(b + L2 * 0.35), WX(x - sw), WY(b + L2 * 0.7), WX(x + sw * 0.5), WY(b + L2)); g.stroke(); if (hh(q, i, sd0 + 85) < 0.4) { g.fillStyle = rgbS(PG.speck, 0.75); g.beginPath(); g.arc(WX(x + sw * 0.5), WY(b + L2), U(0.035), 0, TAU); g.fill(); } }
      if (FLT) for (let q = 1; q < bots.length; q += 3) { if (hh(q, i, sd0 + 261) > 0.32) continue; const [x, b] = bots[q], L = 0.8 + 1.8 * hh(q, i, sd0 + 262), w = 0.03 + 0.05 * hh(q, i, sd0 + 263), gr = g.createLinearGradient(0, WY(b - 0.1), 0, WY(b + L)); gr.addColorStop(0, rgbS(PG.stream, 0.85)); gr.addColorStop(0.5, rgbS(PG.stream, 0.4)); gr.addColorStop(1, rgbS(PG.stream, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(WX(x - w), WY(b - 0.1)); g.lineTo(WX(x + w), WY(b - 0.1)); g.lineTo(WX(x + w * 1.8), WY(b + L)); g.lineTo(WX(x - w * 1.8), WY(b + L)); g.closePath(); g.fill(); }   /* v509 DS: (sand pouring off the floating rock's tips) */
      for (let q = 0; q < (WTR || BNK || LVA || LOW || TWR ? 0 : bots.length); q += BR ? 6 : 3) { const [x, b] = bots[q], r = (0.7 + 0.8 * hh(q, i, sd0 + 91)) * (BR ? 0.8 : 1), y = b - 0.25 + (hh(q, i, sd0 + 92) - 0.3) * 0.6; const gr = g.createRadialGradient(WX(x), WY(y), 0, WX(x), WY(y), U(r)); gr.addColorStop(0, rgbS(PG.mist3, 0.24)); gr.addColorStop(0.5, rgbS(PG.mist, 0.1)); gr.addColorStop(1, rgbS(PG.mist, 0)); g.fillStyle = gr; g.fillRect(WX(x - r), WY(y - r), U(r * 2), U(r * 2)); }
      if (BNK) {   /* v505 BF: the bunker's foot in the flooded deep: a dark reflection, the portholes' light trembling in it, a line of foam */
        g.beginPath(); for (let q = 0; q < bots.length; q++) { const [x, b] = bots[q]; if (q) g.lineTo(WX(x), WY(b)); else g.moveTo(WX(x), WY(b)); } for (let q = bots.length - 1; q >= 0; q--) { const [x, b] = bots[q]; g.lineTo(WX(x), WY(b + 0.55 + 0.1 * Math.sin(x * 3))); } g.closePath();
        { const yw = yb + 0.3 + Dk, gr = g.createLinearGradient(0, WY(yw), 0, WY(yw + 0.65)); gr.addColorStop(0, 'rgba(30,34,34,.55)'); gr.addColorStop(1, 'rgba(30,34,34,0)'); g.fillStyle = gr; g.fill(); }
        for (const [x] of PHS) { const b = botAt(clamp(x, xa, xb)); g.strokeStyle = 'rgba(255,170,90,.5)'; g.lineWidth = Math.max(1, PX * 0.05); g.lineCap = 'round'; for (let k = 0; k < 4; k++) { const y = b + 0.1 + k * 0.11, w = 0.16 - k * 0.03; g.beginPath(); g.moveTo(WX(x - w + 0.03 * (k % 2)), WY(y)); g.lineTo(WX(x + w), WY(y)); g.stroke(); } }
        g.lineCap = 'round'; g.strokeStyle = 'rgba(200,236,240,.6)'; g.lineWidth = Math.max(1, PX * 0.05); g.beginPath(); for (let q = 0; q < bots.length; q++) { const [x, b] = bots[q], y = b + 0.03 + 0.03 * Math.sin(x * 9 + i); if (q) g.lineTo(WX(x), WY(y)); else g.moveTo(WX(x), WY(y)); } g.stroke();
        g.strokeStyle = 'rgba(200,236,240,.25)'; g.beginPath(); for (let q = 0; q < bots.length; q += 2) { const [x, b] = bots[q]; if (hh(q, i, sd0 + 111) < 0.5) continue; g.moveTo(WX(x - 0.12), WY(b + 0.16)); g.lineTo(WX(x + 0.12), WY(b + 0.16)); } g.stroke(); }
      if (LVA) {   /* v518 RW (the user: "the bottom part of the island need to look better, blend in better with background ... perhaps a bit of
         steam and smoke around the bottom"): where the cliff meets the lava, smoke (steam off the frozen rock, a violet haze off the
         glass) hangs over its dissolving foot, and the lava's glow under it is soft and broken, never one bright hard line */
        const CK = PG.crack, SM = PG.ice ? [214, 226, 238] : PG.crystal ? [104, 56, 84] : [78, 66, 62], SA = PG.ice ? 0.3 : 0.36;
        g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
        for (const [w, a] of [[0.4, 0.13], [0.14, 0.26]]) { g.strokeStyle = rgbS(CK, a); g.lineWidth = Math.max(1, PX * w); g.beginPath(); let on = false; for (let q = 0; q < bots.length; q++) { const [x, b] = bots[q], k = vn1(x * 1.4, sd0 + 185) > 0.36; if (k) { if (on) g.lineTo(WX(x), WY(b + 0.04)); else g.moveTo(WX(x), WY(b + 0.04)); } on = k; } g.stroke(); }
        g.globalCompositeOperation = 'source-over';
        for (let q = 0; q < bots.length; q += 2) { const [x, b] = bots[q], r = 0.45 + 0.75 * hh(q, i, sd0 + 181), y = b - 0.1 + 0.45 * hh(q, i, sd0 + 182), gr = g.createRadialGradient(WX(x), WY(y), 0, WX(x), WY(y), U(r)); gr.addColorStop(0, rgbS(SM, SA * (0.55 + 0.45 * hh(q, i, sd0 + 183)))); gr.addColorStop(0.55, rgbS(SM, SA * 0.32)); gr.addColorStop(1, rgbS(SM, 0)); g.fillStyle = gr; g.fillRect(WX(x - r), WY(y - r), U(r * 2), U(r * 2)); } }
      // nothing of the underside or its mist over any floor (its own, a nearer island's, a bridge): the abyss only
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (let y = gy0; y < gy1; y++) for (let x = gx0; x < gx1; x++) if (!gapT(x, y)) g.fillRect(WX(x), WY(y), PX, PX); g.globalCompositeOperation = 'source-over';
      // the wild lip: a band of moss whose outer edge is world noise (it overhangs the void by up to half a tile, tufted) and whose
      // inner edge melts into the floor; a dark earth rim under its silhouette
      const LWK = PG.mas ? 0.62 : BNK ? 0.3 : LVA ? 0.6 : LOW ? 0.7 : 1, W = cv.width, H = cv.height, im = g.getImageData(0, 0, W, H), D = im.data, ip = 1 / PX, L0 = PG.lip0, L1 = PG.lip1, LB = PG.lipB, HL = PG.hl;
      // (a smooth field of the island's tiles: its contours round every corner and cut across every staircase, so the lip follows the
      //  island's shape, not its grid)
      // (the tiles round it as a grid: 1 its floor, 2 the void, 0 anything else; and a smooth field of its floor, laid at a quarter
      //  tile: the field's contours round every corner and cut across every staircase, so the lip follows the island's shape, not its grid)
      /* v516 RL (the user: "the edges on most of rift 0 rocks and platforms are very straight, I need them to be jagged, pointy and
         chaotic and organic. Like pointy lava rocks"): a lava island's lip is a crust of broken basalt shards. Its height is ridged
         noise (sharp creases, cubed so each crease is a thin blade), the blades longer where a slow field says so; its silhouette
         is where that height outruns the distance to the island, so each crease that meets the edge juts out as a pointed spike
         up to most of a tile over the lava, and bites into the floor on the inside. Each facet is lit from the north west by the
         height's slope (no hashed squares, no blotches), dark basalt, its tips lit by the lava under it */
      const lvA = (x, y) => 0.25 + 0.75 * ss(0.2, 0.8, vn2(x * 0.55 + 3.3, y * 0.55 + 1.1, 405));
      const lvH = (x, y) => 0.14 * fb2(x * 2.2, y * 2.2, 401) + 0.05 * vn2(x * 6.5, y * 6.5, 403);
      // (the shards: wedges rooted a little inside each edge over the lava, a tip each; at every outer corner a longer one out
      //  along the diagonal; short ones pointing in across the floor's edge. SB: the shards over each tile)
      const SH = [], SB = new Map(), LVSD = sd0 + 600;
      const addSh = (ax, ay, bx, by, cx, cy, tone) => { const o = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), sg = o < 0 ? -1 : 1, E = [];
        for (const [px, py, qx, qy] of [[ax, ay, bx, by], [bx, by, cx, cy], [cx, cy, ax, ay]]) { const ex = qx - px, ey = qy - py, l = Math.hypot(ex, ey) || 1; E.push([px, py, -ey / l * sg, ex / l * sg]); }
        const mx = (ax + bx) / 2, my = (ay + by) / 2, ux = cx - mx, uy = cy - my, ul = Math.hypot(ux, uy) || 1, z = { E, mx, my, ux: ux / ul, uy: uy / ul, L: ul, tone }; SH.push(z);
        for (let yy = Math.floor(Math.min(ay, by, cy)); yy <= Math.floor(Math.max(ay, by, cy)); yy++) for (let xx = Math.floor(Math.min(ax, bx, cx)); xx <= Math.floor(Math.max(ax, bx, cx)); xx++) { const kk = yy * 4096 + xx; let a = SB.get(kk); if (!a) SB.set(kk, a = []); a.push(z); } };
      const shard = (ex, ey, nx, ny, w0, L, ang, q) => { const ca = Math.cos(ang), sa = Math.sin(ang), dx = nx * ca - ny * sa, dy = nx * sa + ny * ca, tx2 = -ny, ty2 = nx;
        addSh(ex + tx2 * w0, ey + ty2 * w0, ex - tx2 * w0, ey - ty2 * w0, ex + dx * L, ey + dy * L, 0.8 + 0.4 * hh(q, 5, LVSD)); };
      /* v518 RW: (the lava's spires are spawned in the lip pass below, few and of every size: no row of teeth) */
      // (at a point: the best-covered shard; its coverage, how far inside it the point lies (negative outside), its facet's light)
      const SHR = { cov: 0, dm: -9, sh: 0, tone: 1, tip: 0 };
      const shardAt = (x, y) => { SHR.cov = 0; SHR.dm = -9; const a = SB.get(Math.floor(y) * 4096 + Math.floor(x)); if (!a) return SHR; let best = null, bd = -9;
        for (const z of a) { let dm = 9; for (const e of z.E) { const d = (x - e[0]) * e[2] + (y - e[1]) * e[3]; if (d < dm) dm = d; } if (dm > bd || (dm > 0 && bd > 0 && dm > bd * 0.6 && z === a[a.length - 1])) { bd = dm; best = z; } }
        SHR.dm = bd; if (!best || bd <= -0.5 * ip) return SHR; SHR.cov = clamp(bd * PX + 0.5, 0, 1); const z = best, px = x - z.mx, py = y - z.my, sd2 = z.ux * py - z.uy * px >= 0 ? 1 : -1, pnx = -z.uy * sd2, pny = z.ux * sd2;
        SHR.sh = pnx * 0.72 * LKx + pny * 0.72 * LKy + 0.69 * LKz; SHR.tone = z.tone; SHR.tip = clamp((px * z.ux + py * z.uy) / z.L, 0, 1); return SHR; };
      const shardCol = (S2, out) => { const lit = Math.pow(clamp(S2.sh, 0, 1), 1.3), CK = PG.crack, t = S2.tone * (0.92 + 0.16 * S2.tip);
        let r = lerp(L0[0] * 0.6, L1[0] * 1.2, lit) * t, g2 = lerp(L0[1] * 0.6, L1[1] * 1.2, lit) * t, b2 = lerp(L0[2] * 0.6, L1[2] * 1.2, lit) * t;
        if (S2.dm < 1.3 * ip) { r *= 0.62; g2 *= 0.62; b2 *= 0.62; }   // (each shard's own dark edge)
        if (out) { const hot = (1 - ss(0, 0.06, S2.dm)) * (0.3 + 0.7 * (1 - lit)); r += CK[0] * 0.5 * hot; g2 += CK[1] * 0.4 * hot; b2 += CK[2] * 0.35 * hot; }
        if (PG.ice && lit > 0.7) { const f = (lit - 0.7) * 2; r = lerp(r, 236, f * 0.45); g2 = lerp(g2, 246, f * 0.45); b2 = lerp(b2, 255, f * 0.45); }
        return [r, g2, b2]; };
      const LKx = -0.48, LKy = -0.58, LKz = 0.66;
      const lvShade = (x, y) => { const e = 0.025, hx = (lvH(x + e, y) - lvH(x - e, y)) / (2 * e), hy = (lvH(x, y + e) - lvH(x, y - e)) / (2 * e), k = 0.32, nx = -hx * k, ny = -hy * k, l = Math.hypot(nx, ny, 1); return (nx * LKx + ny * LKy + LKz) / l; };
      const lvRock = (x, y, q, out) => { const sh = clamp(lvShade(x, y), 0, 1), lit = Math.pow(sh, 1.35), gr = 0.86 + 0.28 * vn2(x * 9.5, y * 9.5, 409), CK = PG.crack;
        let r = lerp(L0[0] * 0.7, L1[0] * 1.12, lit) * gr, g2 = lerp(L0[1] * 0.7, L1[1] * 1.12, lit) * gr, b2 = lerp(L0[2] * 0.7, L1[2] * 1.12, lit) * gr;
        const hot = out ? (1 - ss(0, 0.07, q)) * (0.35 + 0.65 * (1 - sh)) : 0; r += CK[0] * 0.55 * hot; g2 += CK[1] * 0.45 * hot; b2 += CK[2] * 0.4 * hot;
        if (out && PG.ice && sh > 0.72) { const f = (sh - 0.72) * 2.2; r = lerp(r, 236, f * 0.5); g2 = lerp(g2, 246, f * 0.5); b2 = lerp(b2, 255, f * 0.5); }
        return [r, g2, b2]; };
      const OM = 3, OW = tw + OM * 2, OH = th + OM * 2, OCC = new Uint8Array(OW * OH); for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) { const wx = gx0 - OM + x, wy = gy0 - OM + y; OCC[y * OW + x] = isl(wx, wy) ? 1 : gapT(wx, wy) ? 2 : 0; }
      const oc = (x, y) => OCC[(y - gy0 + OM) * OW + x - gx0 + OM], FS = 4, FW = tw * FS + 1, FH = th * FS + 1, FG = new Float32Array(FW * FH), NG = new Float32Array(FW * FH), RG = new Float32Array(FW * FH), TG2 = new Float32Array(FW * FH), KR2 = 1.6 * 1.6;
      for (let j = 0; j < (LVA || BR ? 0 : FH); j++) for (let k = 0; k < FW; k++) { const x = gx0 + k / FS, y = gy0 + j / FS, fx = Math.floor(x), fy = Math.floor(y); let s = 0, w = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const cx = fx + dx + 0.5 - x, cy = fy + dy + 0.5 - y, d2 = (cx * cx + cy * cy) / KR2; if (d2 >= 1) continue; const q = (1 - d2) * (1 - d2); if (oc(fx + dx, fy + dy) === 1) s += q; w += q; }
        const o = j * FW + k; FG[o] = w ? s / w : 0; if (FG[o] > 0.005 && FG[o] < 0.995) { NG[o] = fb2(x * 1.3, y * 1.3, 301) * 0.45 + fb2(x * 0.5 + 9.1, y * 0.5 + 4.3, 331) * 0.55; RG[o] = fb2(x * 2.1 + 40, y * 2.1, 311); TG2[o] = fb2(x * 0.9 + 11, y * 0.9 + 3, 321); } }
      let BO = 0, BU = 0, BV = 0; const bil = A => (A[BO] * (1 - BU) + A[BO + 1] * BU) * (1 - BV) + (A[BO + FW] * (1 - BU) + A[BO + FW + 1] * BU) * BV;
      if (LVA) {   /* v518 RW (the user: "the edges and shapes of these island/platforms are still too uniform and straight, I need them to be
         organic and wild, all shapes and size, mayhem"): a lava island's edge no longer follows its tiles. Fields laid every eighth of a
         tile: the signed distance to the island (DSg), to any other floor (DOg); the rock's reach out over the lava from domain-warped
         noise: wide promontories, mid crags and ridged blades (thin pointed spikes), less on the south where the cliff hangs, held back
         over small holes (CAPT) and short of other floors; and its width in over the floor, likewise wild. Boulders lie loose in the
         lava near the shore. A few spires of every size stand out of the edge (no row of teeth). The rock is shaded from its own height
         (a bevel at each edge, ridged crags, gas pits), lit from the north west, hot where the lava touches it; the floor gets a contact
         shadow under the rock and the lava a glow round it. All the noise is on the grid, so each pixel only blends it */
        const t0l = now(), F8 = 8, NW = tw * F8 + 1, NH = th * F8 + 1, NN = NW * NH, i8 = 1 / F8;
        const BD = new Int16Array(OW * OH).fill(99), Qb = []; for (let o = 0; o < OW * OH; o++) if (OCC[o] !== 2) { BD[o] = 0; Qb.push(o); }
        for (let hq = 0; hq < Qb.length; hq++) { const o = Qb[hq], x = o % OW, y = (o / OW) | 0, nd = BD[o] + 1; if (x > 0 && BD[o - 1] > nd) { BD[o - 1] = nd; Qb.push(o - 1); } if (x < OW - 1 && BD[o + 1] > nd) { BD[o + 1] = nd; Qb.push(o + 1); } if (y > 0 && BD[o - OW] > nd) { BD[o - OW] = nd; Qb.push(o - OW); } if (y < OH - 1 && BD[o + OW] > nd) { BD[o + OW] = nd; Qb.push(o + OW); } }
        const CAPT = new Float32Array(OW * OH).fill(2.3);
        for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) { const o = y * OW + x; if (OCC[o] !== 2) continue; let m = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= OW || yy >= OH) { m = Math.max(m, 4); continue; } const q = yy * OW + xx; if (OCC[q] === 2 && BD[q] > m) m = BD[q]; } CAPT[o] = m <= 1 ? 0.3 : m === 2 ? 0.9 : m === 3 ? 1.6 : 2.5; }
        for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) { const o = y * OW + x; if (OCC[o] === 2) continue; let m = 2.3; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= OW || yy >= OH) continue; const q = yy * OW + xx; if (OCC[q] === 2 && CAPT[q] < m) m = CAPT[q]; } CAPT[o] = m; }
        const capAt = (x, y) => { const fx = x - 0.5 - gx0 + OM, fy = y - 0.5 - gy0 + OM, xi = clamp(Math.floor(fx), 0, OW - 2), yi = clamp(Math.floor(fy), 0, OH - 2), u = clamp(fx - xi, 0, 1), v = clamp(fy - yi, 0, 1), o = yi * OW + xi; return (CAPT[o] * (1 - u) + CAPT[o + 1] * u) * (1 - v) + (CAPT[o + OW] * (1 - u) + CAPT[o + OW + 1] * u) * v; };
        const DSg = new Float32Array(NN), DOg = new Float32Array(NN), RFg = new Float32Array(NN).fill(-9);
        for (let j = 0; j < NH; j++) for (let k = 0; k < NW; k++) { const x = gx0 + k * i8, y = gy0 + j * i8, fx = Math.floor(x - 1e-4), fy = Math.floor(y - 1e-4), o = j * NW + k;
          if (oc(fx, fy) === 1 && oc(fx + 1, fy) === 1 && oc(fx, fy + 1) === 1 && oc(fx - 1, fy) === 1 && oc(fx, fy - 1) === 1 && oc(fx + 1, fy + 1) === 1 && oc(fx - 1, fy - 1) === 1 && oc(fx + 1, fy - 1) === 1 && oc(fx - 1, fy + 1) === 1) { DSg[o] = -2; DOg[o] = 9; continue; }
          let dOwn = 9, dGap = 9, dOth = 9;
          for (let ty = fy - 2; ty <= fy + 3; ty++) for (let tx = fx - 2; tx <= fx + 3; tx++) { const t = oc(tx, ty), ex = x < tx ? tx - x : x > tx + 1 ? x - tx - 1 : 0, ey = y < ty ? ty - y : y > ty + 1 ? y - ty - 1 : 0, d2 = ex * ex + ey * ey;
            if (t === 1) { if (d2 < dOwn) dOwn = d2; } else if (t === 2) { if (d2 < dGap) dGap = d2; } else if (d2 < dOth) dOth = d2; }
          DSg[o] = dOwn > 0 ? Math.sqrt(dOwn) : -Math.sqrt(dGap); DOg[o] = Math.sqrt(dOth); }
        // (the spires: a few out of the edge, of every length, two leaning together now and then; one or two out of an outer corner)
        const dOAt = (x, y) => { const k = clamp(Math.round((x - gx0) * F8), 0, NW - 1), j = clamp(Math.round((y - gy0) * F8), 0, NH - 1); return DOg[j * NW + k]; };
        for (const kq of own) { const x = kq % MW, y = (kq / MW) | 0;
          for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { if (!gapT(x + dx, y + dy)) continue; const sq = (x * 7 + y * 13) * 4 + dx + 2 * dy + 3, cp = CAPT[(y + dy - gy0 + OM) * OW + x + dx - gx0 + OM];
            for (let j = 0; j < 2; j++) { const q = sq * 5 + j; if (hh(q, 1, LVSD) > (dy === 1 ? 0.07 : 0.2) * (j ? 0.6 : 1)) continue;
              let L = (0.35 + 1.15 * Math.pow(hh(q, 3, LVSD), 1.4)) * (0.6 + 0.55 * lvA(x + 0.5, y + 0.5)) * (dy === 1 ? 0.45 : 1); L = Math.min(L, cp * 1.15); if (L < 0.28) continue;
              const ex = x + 0.5 + dx * 0.5, ey = y + 0.5 + dy * 0.5, u = (hh(q, 2, LVSD) - 0.5) * 0.8, w0 = 0.09 + 0.16 * hh(q, 4, LVSD) + 0.1 * L, ang = (hh(q, 6, LVSD) - 0.5) * 1.1;
              if (dOAt(ex + dx * L, ey + dy * L) < 0.2) continue;
              shard(ex - dy * u - dx * 0.2, ey + dx * u - dy * 0.2, dx, dy, w0, L + 0.2, ang, q);
              if (hh(q, 7, LVSD) < 0.55) shard(ex - dy * (u + 0.13) - dx * 0.15, ey + dx * (u + 0.13) - dy * 0.15, dx, dy, w0 * 0.6, L * (0.4 + 0.3 * hh(q, 8, LVSD)) + 0.15, ang + (hh(q, 9, LVSD) < 0.5 ? -0.45 : 0.45), q + 77); } }
          for (const [dx, dy] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) { if (!(gapT(x + dx, y) && gapT(x, y + dy) && gapT(x + dx, y + dy))) continue; const q = (x * 7 + y * 13) * 9 + dx + 3 * dy + 400; if (hh(q, 5, LVSD) > (dy === 1 ? 0.15 : 0.4)) continue;
            const cp = CAPT[(y + dy - gy0 + OM) * OW + x + dx - gx0 + OM], L = Math.min((0.4 + 0.9 * hh(q, 1, LVSD)) * (0.6 + 0.5 * lvA(x, y)) * (dy === 1 ? 0.5 : 1), cp * 1.2); if (L < 0.3) continue;
            const cx = x + 0.5 + dx * 0.36, cy = y + 0.5 + dy * 0.36; if (dOAt(cx + dx * L * 0.7, cy + dy * L * 0.7) < 0.2) continue; shard(cx, cy, dx * 0.7071, dy * 0.7071, 0.12 + 0.12 * hh(q, 2, LVSD), L + 0.14, (hh(q, 3, LVSD) - 0.5) * 0.9, q); } }
        for (let j = 0; j < NH; j++) for (let k = 0; k < NW; k++) { const o = j * NW + k, dS = DSg[o]; if (dS < -1.3 || dS > 2.6) continue; const x = gx0 + k * i8, y = gy0 + j * i8;
          const wx = x + 1.2 * (vn2(x * 0.5, y * 0.5, 531) - 0.5), wy = y + 1.2 * (vn2(x * 0.5 + 4.1, y * 0.5 + 9.3, 533) - 0.5);
          const big = ss(0.34, 0.6, fb2(wx * 0.2 + 7, wy * 0.2 + 3, 529)), lobe = ss(0.3, 0.72, fb2(wx * 0.38, wy * 0.38, 535)), mid = fb2(wx * 1.35, wy * 1.35, 537), rid = 1 - Math.abs(2 * vn2(wx * 2.9, wy * 2.9, 539) - 1), spk = Math.pow(rid, 6) * (0.35 + 0.65 * vn2(wx * 0.8, wy * 0.8, 541));
          const ju = j > 0 ? DSg[o - NW] : dS, jd = j < NH - 1 ? DSg[o + NW] : dS, sgy = dS > 0 ? clamp((jd - ju) * F8 * 0.5, -1, 1) : 0, damp = lerp(1, 0.42, ss(0.3, 0.85, sgy));
          const Rn = (0.14 + 1.45 * Math.pow(lobe, 1.3) + 1.9 * big + 0.85 * ss(0.42, 0.66, fb2(wx * 0.52 + 3, wy * 0.52 + 8, 524)) + 0.45 * Math.pow(mid, 1.5) + 0.9 * spk + 0.06 * vn2(x * 7, y * 7, 543)) * damp, cp = capAt(x, y), R = Math.min(Rn, 0.9 + 1.0 * vn2(wx * 0.9 + 11, wy * 0.9 + 4, 526), cp * (0.62 + 0.5 * fb2(wx * 0.85 + 11, wy * 0.85 + 4, 526)), DOg[o] - 0.12);   /* v519 RD: (the reach's limit wavers) */
          const ri2 = 1 - Math.abs(2 * vn2(wx * 2.3 + 17, wy * 2.3 + 5, 545) - 1), Wn = 0.05 + 0.5 * ss(0.35, 0.8, fb2(wx * 0.6 + 20, wy * 0.6 + 7, 547)) + 0.9 * ss(0.44, 0.74, fb2(wx * 0.27 + 40, wy * 0.27 + 2, 527)) + 0.3 * Math.pow(ri2, 6) + 0.07 * mid;
          let rf = Math.min(R - dS, dS + Wn);
          if (dS > 0.35 && DOg[o] > 0.5) { const bl = vn2(x * 1.7 + 3, y * 1.7 + 11, 549) * 0.7 + vn2(x * 4.2, y * 4.2, 551) * 0.3, rB = Math.min((bl - 0.78) * 1.5, cp - dS * 0.6, DOg[o] - 0.3); if (rB > rf) rf = rB; }   // (a boulder adrift near the shore)
          RFg[o] = rf; }
        // (the rock's slope, each eighth tile, blended per pixel so its shading has no steps)
        const GXg = new Float32Array(NN), GYg = new Float32Array(NN); for (let j = 1; j < NH - 1; j++) for (let k = 1; k < NW - 1; k++) { const o = j * NW + k; if (RFg[o] < -0.5) continue; GXg[o] = (RFg[o + 1] - RFg[o - 1]) * F8 * 0.5; GYg[o] = (RFg[o + NW] - RFg[o - NW]) * F8 * 0.5; }
        let NGX = 0, NGY = 0; const vng = (x, y, s2) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), du = 6 * fx * (1 - fx), dv = 6 * fy * (1 - fy), a = hh(xi, yi, s2), b = hh(xi + 1, yi, s2), c = hh(xi, yi + 1, s2), d = hh(xi + 1, yi + 1, s2), k = a - b - c + d; NGX = (b - a + k * v) * du; NGY = (c - a + k * u) * dv; return a + (b - a) * u + (c - a) * v + k * u * v; };
        const LT = rockLT(), LGX = LT.GX, LGY = LT.GY, LGR = LT.GR, LVE = LT.VE;
        const CK = PG.crack, HT = PG.hotC, ice = !!PG.ice;
        for (let ty = gy0; ty < gy1; ty++) for (let tx = gx0; tx < gx1; tx++) { const ot = oc(tx, ty); if (ot === 0) continue;
          const k0 = (tx - gx0) * F8, j0 = (ty - gy0) * F8; let mx = -9; for (let j = j0; j <= j0 + F8; j++) for (let k = k0; k <= k0 + F8; k++) { const v = RFg[j * NW + k]; if (v > mx) mx = v; }
          const shT = SB.has(ty * 4096 + tx); if (mx < -0.26 && !shT) continue;
          for (let py = 0; py < PX; py++) { const y = ty + (py + 0.5) * ip, fy = (y - gy0) * F8, jj = Math.min(NH - 2, Math.floor(fy)), v = fy - jj;
            for (let px = 0; px < PX; px++) { const x = tx + (px + 0.5) * ip, fx = (x - gx0) * F8, kk = Math.min(NW - 2, Math.floor(fx)), u = fx - kk, o = jj * NW + kk;
              const rf = (RFg[o] * (1 - u) + RFg[o + 1] * u) * (1 - v) + (RFg[o + NW] * (1 - u) + RFg[o + NW + 1] * u) * v, S2 = shT ? shardAt(x, y) : null, scv = S2 ? S2.cov : 0;
              if (rf < -0.26 && scv <= 0.01) continue;
              const dS = (DSg[o] * (1 - u) + DSg[o + 1] * u) * (1 - v) + (DSg[o + NW] * (1 - u) + DSg[o + NW + 1] * u) * v, po = (((ty - gy0) * PX + py) * W + (tx - gx0) * PX + px) * 4, am = clamp(rf * PX + 0.5, 0, 1);
              let r = 0, gg = 0, b = 0, a = 0;
              if (am <= 0.01) {   // (off the rock: the floor's shadow under it, or the lava's glow round it)
                if (dS < 0) { if (rf > -0.15) { const q = 1 + rf / 0.15; r = 8; gg = 4; b = 3; a = 0.42 * q * q; } }
                else if (ot === 2 && D[po + 3] <= 10) { const kq = 1 - ss(0, 0.24, -rf); if (kq > 0.03) { r = lerp(CK[0], HT[0], kq); gg = lerp(CK[1], HT[1], kq); b = lerp(CK[2], HT[2], kq); a = 0.6 * kq * kq; } } }
              else { const rgx = (GXg[o] * (1 - u) + GXg[o + 1] * u) * (1 - v) + (GXg[o + NW] * (1 - u) + GXg[o + NW + 1] * u) * v, rgy = (GYg[o] * (1 - u) + GYg[o + 1] * u) * (1 - v) + (GYg[o + NW] * (1 - u) + GYg[o + NW + 1] * u) * v, tb = clamp(rf / 0.42, 0, 1), db = 6 * tb * (1 - tb) / 0.42 * 0.5, mk = ss(0, 0.12, rf);
                const lo = ((Math.floor(y * 64) & 511) << 9) | (Math.floor(x * 64) & 511), hgx = db * rgx + mk * LGX[lo] * 0.02778, hgy = db * rgy + mk * LGY[lo] * 0.02778;
                const nx = -hgx * 0.4, ny = -hgy * 0.4, nl = Math.sqrt(nx * nx + ny * ny + 1), lam = clamp((nx * LKx + ny * LKy + LKz) / nl, 0, 1), lit = lam * (0.7 + 0.3 * lam), gr = 0.84 + 0.001176 * LGR[lo], ve = LVE[lo] * 0.003922;
                r = lerp(L0[0] * 0.5, L1[0] * 1.15, lit) * gr; gg = lerp(L0[1] * 0.5, L1[1] * 1.15, lit) * gr; b = lerp(L0[2] * 0.5, L1[2] * 1.15, lit) * gr;
                if (ve < 0.17) { const p = 0.45 + 0.4 * ve / 0.17; r *= p; gg *= p; b *= p; }   // (gas pits)
                if (ice && lit > 0.66) { const f = (lit - 0.66) * 2.2; r = lerp(r, 236, f * 0.5); gg = lerp(gg, 246, f * 0.5); b = lerp(b, 255, f * 0.5); }
                if (dS > -0.05) { const hot = (1 - ss(0, 0.09, rf)) * (0.35 + 0.65 * (1 - lit)) * ss(-0.05, 0.08, dS); r += CK[0] * 0.55 * hot; gg += CK[1] * 0.42 * hot; b += CK[2] * 0.36 * hot; }   // (hot where the lava licks it)
                if (rf < 1.5 * ip) { r *= 0.62; gg *= 0.62; b *= 0.62; }   // (its own dark rim)
                a = am * 0.98; }
              if (scv > 0.01) { const sc = shardCol(S2, dS > 0), sgr = 0.86 + 0.001 * LGR[((Math.floor(y * 64 + 97) & 511) << 9) | (Math.floor(x * 64 + 31) & 511)]; sc[0] *= sgr; sc[1] *= sgr; sc[2] *= sgr; const ao2 = scv + a * (1 - scv); r = (sc[0] * scv + r * a * (1 - scv)) / ao2; gg = (sc[1] * scv + gg * a * (1 - scv)) / ao2; b = (sc[2] * scv + b * a * (1 - scv)) / ao2; a = ao2; }
              if (a < 0.02) continue;
              const a0 = D[po + 3] / 255, ao = a + a0 * (1 - a), ka = a0 * (1 - a); D[po] = (r * a + D[po] * ka) / ao; D[po + 1] = (gg * a + D[po + 1] * ka) / ao; D[po + 2] = (b * a + D[po + 2] * ka) / ao; D[po + 3] = ao * 255; } } } STATS.lipMs = (STATS.lipMs || 0) + now() - t0l; }
      else if (!BR) for (let ty = gy0; ty < gy1; ty++) for (let tx = gx0; tx < gx1; tx++) { const ot = oc(tx, ty); if (ot === 0) continue; const me = ot === 1;
        let adj = false; for (let dy = -1; dy <= 1 && !adj; dy++) for (let dx = -1; dx <= 1; dx++) if (oc(tx + dx, ty + dy) === (me ? 2 : 1)) { adj = true; break; }
        if (!adj) { if (me) continue; let mf = 0; const k0 = (tx - gx0) * FS, j0 = (ty - gy0) * FS; for (let j = j0; j <= j0 + FS && j < FH; j++) for (let k = k0; k <= k0 + FS && k < FW; k++) mf = Math.max(mf, FG[j * FW + k]); if (mf < 0.06) continue; }
        const BS = PX / FS, k0 = (tx - gx0) * FS, j0 = (ty - gy0) * FS, NB = []; if (adj) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (oc(tx + dx, ty + dy) === (me ? 2 : 1)) NB.push(tx + dx, ty + dy);   /* (the squares across the edge, to measure to) */
        for (let cj = 0; cj < FS; cj++) for (let ck = 0; ck < FS; ck++) { const o0 = (j0 + cj) * FW + k0 + ck, cm = Math.max(FG[o0], FG[o0 + 1], FG[o0 + FW], FG[o0 + FW + 1]); if (!adj && cm < 0.06) continue;   /* (a block of the void too far out for any moss) */
        BO = o0; for (let py = cj * BS; py < (cj + 1) * BS; py++) { const y = ty + (py + 0.5) * ip; BV = (py - cj * BS + 0.5) / BS; for (let px = ck * BS; px < (ck + 1) * BS; px++) { const x = tx + (px + 0.5) * ip;
          BU = (px - ck * BS + 0.5) / BS; const F = bil(FG); if (!adj && F < 0.06) continue;
          let sd = 9; if (adj) { for (let q = 0; q < NB.length; q += 2) { const nx = NB[q], ny = NB[q + 1], ex = x < nx ? nx - x : x > nx + 1 ? x - nx - 1 : 0, ey = y < ny ? ny - y : y > ny + 1 ? y - ny - 1 : 0, d = ex * ex + ey * ey; if (d < sd) sd = d; } sd = Math.sqrt(sd); }
          if (me) { if (sd > 0.6 && F > 0.9) continue; sd = -sd; } else if (sd > (LVA ? 1.05 : 0.3) && F < 0.03) continue;
          const n1 = me ? 0 : bil(NG), n3 = me ? 0 : vn2(x * 21, y * 21, 309);
          let r, gg, b, a;
          if (!me) { const n2 = vn2(x * 9, y * 9, 307), nO = LVA ? 0.03 + 0.06 * n1 + 0.3 * ss(0.38, 0.78, fb2(x * 0.8 + 13.1, y * 0.8 + 2.7, 415)) : (0.02 + 0.16 * n1 + 0.05 * n3) * LWK, tO = 0.5 - (0.46 * ss(0.28, 0.72, n1) + 0.16 * Math.abs(n2 - 0.5) + 0.06 * n3) * LWK,   /* (wide lobes, crags and tufts) */ eF = 0.9 * ip;
            const S2 = LVA ? shardAt(x, y) : null, bA = Math.max(1 - ss(nO - 0.8 * ip, nO + 0.8 * ip, sd), ss(tO - eF, tO + eF, F)), am = LVA ? Math.max(bA, S2.cov) : bA, rim = Math.max(1 - ss(nO, nO + 0.1, sd), ss(tO - 0.07, tO, F), LVA ? 1 - ss(0, 0.08, -S2.dm) : 0);
            if (am < 0.02) { if (rim < 0.02) { if (!LVA || D[(((ty - gy0) * PX + py) * W + (tx - gx0) * PX + px) * 4 + 3] > 10) continue; const kq = LVA ? (1 - ss(0, 0.24, Math.min(sd - nO, -S2.dm))) * (1 - ss(0.72, 0.99, sd)) : 1 - ss(nO, 0.32, sd); if (kq < 0.03) continue; r = lerp(PG.crack[0], PG.hotC[0], kq); gg = lerp(PG.crack[1], PG.hotC[1], kq); b = lerp(PG.crack[2], PG.hotC[2], kq); a = 0.6 * kq * kq; }   /* v508 RZ: (the lava hot where it laps the island's edge) */
            else { r = PG.rim[0]; gg = PG.rim[1]; b = PG.rim[2]; a = 0.82 * rim * rim; } }
            else { const q = Math.max(nO - sd, (F - tO) * 1.7);
              if (LVA) { [r, gg, b] = S2.cov >= bA ? shardCol(S2, true) : lvRock(x, y, q, true); }   /* v516 RL */
              else { const tx2 = vn2(x * 5.3, y * 5.3, 313), sp = vn2(x * 13, y * 13, 317); r = lerp(L0[0], L1[0], tx2); gg = lerp(L0[1], L1[1], tx2); b = lerp(L0[2], L1[2], tx2); if (sp > 0.78) { r += LB[0]; gg += LB[1]; b += LB[2]; }
              const dk = lerp(0.42, 1, ss(0, 0.08, q)); r *= dk; gg *= dk; b *= dk; if (q > 0.08 && q < 0.15) { r += HL[0]; gg += HL[1]; b += HL[2]; } }
              if (!BNK && !LVA && hh(Math.floor(x * 16), Math.floor(y * 16), 319) > (DS ? 0.996 : 0.985) && q > 0.06) { r = PG.spark[0]; gg = PG.spark[1]; b = PG.spark[2]; }
              a = am + (1 - am) * 0.82 * rim * rim; r = (r * am + PG.rim[0] * (a - am)) / a; gg = (gg * am + PG.rim[1] * (a - am)) / a; b = (b * am + PG.rim[2] * (a - am)) / a; } }
          else { const rI = LVA ? 0.04 + 0.13 * ss(0.3, 0.75, fb2(x * 1.7 + 31.7, y * 1.7 + 7.3, 411)) + 0.03 * vn2(x * 6, y * 6, 413) : (0.05 + 0.3 * ss(0.25, 0.75, bil(RG))) * (BNK ? 0.45 : 1), tI = BNK ? 0.93 : 0.55 + 0.42 * ss(0.25, 0.75, bil(TG2));
            const S3 = LVA ? shardAt(x, y) : null, bA = ss(-rI, -rI + (LVA ? 0.035 : 0.08), sd); a = Math.max(bA, LVA ? S3.cov : 1 - ss(tI - 0.07, tI, F)); if (a < 0.02) continue;
            if (LVA) { [r, gg, b] = S3.cov > bA ? shardCol(S3, false) : lvRock(x * 1.13 + 31.7, y * 1.13 + 7.3, 1, false); const dk = 0.62 + 0.38 * ss(0, 0.12, sd + rI); r *= dk; gg *= dk; b *= dk; }   /* v516 RL: (v516 GR: darker, to sit on the lit floor textures) (the shards' inner edge bites into the floor) */
            else { const tx2 = vn2(x * 5.3, y * 5.3, 313), sp = vn2(x * 13, y * 13, 317); r = lerp(L0[0], L1[0], tx2); gg = lerp(L0[1], L1[1], tx2); b = lerp(L0[2], L1[2], tx2); if (sp > 0.78) { r += LB[0]; gg += LB[1]; b += LB[2]; } }
            if (!BNK && !LVA && hh(Math.floor(x * 16), Math.floor(y * 16), 319) > (DS ? 0.996 : 0.985)) { r = PG.spark[0]; gg = PG.spark[1]; b = PG.spark[2]; } a *= 0.97; }
          const o = ((ty - gy0) * PX + py) * W * 4 + ((tx - gx0) * PX + px) * 4, a0 = D[o + 3] / 255, ao = a + a0 * (1 - a);
          const ka = a0 * (1 - a); D[o] = (r * a + D[o] * ka) / ao; D[o + 1] = (gg * a + D[o + 1] * ka) / ao; D[o + 2] = (b * a + D[o + 2] * ka) / ao; D[o + 3] = ao * 255;   /* (a clamped array rounds) */ } } } }
      g.putImageData(im, 0, 0);
      if (BR) brCoping();
      /* v518 RW: a lava island's picture kept only where it has rock, in chunks of 4 by 4 tiles (its inside is the game's own floor):
         sharper pixels for the same memory */
      let CHK = null; if (LVA) { CHK = []; const CT = 4; for (let cy = 0; cy < th; cy += CT) for (let cx = 0; cx < tw; cx += CT) { const w2 = Math.min(CT, tw - cx) * PX, h2 = Math.min(CT, th - cy) * PX; let any = false;
          for (let yy = cy * PX; yy < cy * PX + h2 && !any; yy++) { const r0 = yy * W * 4; for (let xx = cx * PX; xx < cx * PX + w2; xx++) if (D[r0 + xx * 4 + 3] > 2) { any = true; break; } }
          if (!any) continue; const c2 = document.createElement('canvas'); c2.width = w2; c2.height = h2; const g2 = c2.getContext('2d'); if (!g2) { CHK = null; break; } g2.drawImage(cv, cx * PX, cy * PX, w2, h2, 0, 0, w2, h2); CHK.push({ cv: c2, x: gx0 + cx, y: gy0 + cy, w: w2 / PX, h: h2 / PX }); } }
      // the mist's drifting puffs (anchors under the keel, each kept clear of any floor)
      const MA = []; for (let q = 0; q < (WTR || BNK || LVA || LOW || TWR ? 0 : bots.length); q += Math.max(3, Math.round(bots.length / (lf ? 4 : 8)))) { const [x, b] = bots[q]; const y = b - 0.2, r0 = 1.1 + 0.7 * hh(q, i, sd0 + 95); let r = r0;
        for (let yy = Math.floor(y - r0); yy <= Math.floor(y + r0); yy++) for (let xx = Math.floor(x - r0); xx <= Math.floor(x + r0); xx++) if (!gapT(xx, yy)) { const ex = Math.max(xx - x, 0, x - xx - 1), ey = Math.max(yy - y, 0, y - yy - 1); r = Math.min(r, Math.hypot(ex, ey)); }
        if (r > 0.5) MA.push({ x, y, r, ph: hh(q, i, sd0 + 96) * TAU }); }
      out.push({ i, cv: CHK ? null : cv, CH: CHK, gx0, gy0, tw, th, yb, MA, PH: PHS, FT: LVA ? bots.filter((q, k) => k % 6 === 2).map(q => [q[0], q[1], hh(q[0] * 10 | 0, i, 123) * TAU]) : null, SV: BNK ? bots.filter((q, k) => k % 6 === 3).map(q => [q[0], q[1], hh(q[0] * 10 | 0, i, 121) * TAU]) : null, ST: FLT ? bots.filter((q, k) => k % 5 === 2).map(q => [q[0], q[1], hh(q[0] * 10 | 0, i, 125) * TAU]) : null }); out.sort((p, q) => p.yb - q.yb); };
    // (baked a few at a time: the islands nearest the pet first, the rest over the next frames, each frame's share kept short)
    const me = S.X && S.X.me, cen = i => { const t = I.list[i].tiles || []; let sx = 0, sy = 0; for (const k of t) { sx += k % MW; sy += (k / MW) | 0; } return t.length ? [sx / t.length, sy / t.length] : [0, 0]; },
      pend = I.list.map((L, i) => i).sort((p, q) => { if (!me) return p - q; const a = cen(p), b = cen(q); return Math.hypot(a[0] - me.x, a[1] - me.y) - Math.hypot(b[0] - me.x, b[1] - me.y); });
    const GD = { out, pend, ms: 0, step(budget) { const t1 = now(); let n = 0; while (this.pend.length && (n === 0 || now() - t1 < budget)) { one(this.pend.shift()); n++; } this.ms += now() - t1; STATS.gdMs = Math.round(this.ms * 10) / 10; return this.out; } };
    B.GD = GD; return GD; }
  /* v502 EO: the Glassless Conservatory's purple water round its islands (the user: "make sure that the water isn't too taxing on the
     performance"). Baked once a floor into one picture (6 px a tile, 4 with lowFx; the map and 12 tiles of margin): pale lavender in
     the shallows by the shores, deep violet away from them, soft wind streaks, a shadow under each island's south side, a foam line
     round every shore; the floor's own tiles left clear. Each frame: that picture laid once (only the part on screen), a second
     baked foam ring laid over it at a slowly breathing strength, and a few dozen twinkling glints. Reduced motion: still. */
  const WCOL = { sh: [184, 152, 238], md: [140, 102, 216], dp: [72, 42, 146] }, WCOL0 = WCOL;
  const wcolOf = land => { const P = GPAL[land]; return (P && P.sea) || WCOL; };
  function waterBake(S, B) { if (B.WT !== undefined) return B.WT; B.WT = null; if (typeof document === 'undefined') return null;
    const M = S.M, G = M.G, MW = M.MW, MH = M.MH, tg = TG(), lf = lowFx(), PXW = lf ? 4 : 6, MG = 12, EW = MW + MG * 2, EH = MH + MG * 2, t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const WCOL = wcolOf(S.I.land), SEA = WCOL !== WCOL0, FM = WCOL.fm || [248, 240, 255];
    const DI = new Float32Array(EW * EH).fill(99), FL = new Uint8Array(EW * EH);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (G[y * MW + x] !== tg) { const o = (y + MG) * EW + x + MG; DI[o] = 0; FL[o] = 1; }
    /* v506 BF: the Undercroft's bunkers stand in the sea on their walls: the water meets the wall's foot (1 to 2 tiles under the floor's
       south edge, by the bunker's level), so its shore and foam are worked out from there */
    if (SEA && S.I.of && S.I.list) for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const k = y * MW + x; if (G[k] === tg) continue; const i = S.I.of[k]; if (i == null || i < 0 || !S.I.list[i]) continue; const n = Math.round(1.05 + 0.6 * (S.I.list[i].level || 0)); for (let j = 1; j <= n && y + j < MH; j++) { if (G[(y + j) * MW + x] !== tg) break; DI[(y + j + MG) * EW + x + MG] = 0; } }
    const R2 = Math.SQRT2;
    for (let y = 0; y < EH; y++) for (let x = 0; x < EW; x++) { const o = y * EW + x; let v = DI[o]; if (x > 0) v = Math.min(v, DI[o - 1] + 1); if (y > 0) { v = Math.min(v, DI[o - EW] + 1); if (x > 0) v = Math.min(v, DI[o - EW - 1] + R2); if (x < EW - 1) v = Math.min(v, DI[o - EW + 1] + R2); } DI[o] = v; }
    for (let y = EH - 1; y >= 0; y--) for (let x = EW - 1; x >= 0; x--) { const o = y * EW + x; let v = DI[o]; if (x < EW - 1) v = Math.min(v, DI[o + 1] + 1); if (y < EH - 1) { v = Math.min(v, DI[o + EW] + 1); if (x < EW - 1) v = Math.min(v, DI[o + EW + 1] + R2); if (x > 0) v = Math.min(v, DI[o + EW - 1] + R2); } DI[o] = v; }
    const dAt = (ex, ey) => { const fx = Math.floor(ex), fy = Math.floor(ey), u = ex - fx, v = ey - fy, x0 = clamp(fx, 0, EW - 1), x1 = clamp(fx + 1, 0, EW - 1), y0 = clamp(fy, 0, EH - 1), y1 = clamp(fy + 1, 0, EH - 1);
      return (DI[y0 * EW + x0] * (1 - u) + DI[y0 * EW + x1] * u) * (1 - v) + (DI[y1 * EW + x0] * (1 - u) + DI[y1 * EW + x1] * u) * v; };
    const fl = (ex, ey) => { const x = Math.floor(ex), y = Math.floor(ey); return x >= 0 && y >= 0 && x < EW && y < EH && FL[y * EW + x] === 1; };
    const W = EW * PXW, H = EH * PXW, cv = document.createElement('canvas'), fo = document.createElement('canvas'); cv.width = fo.width = W; cv.height = fo.height = H;
    const g = cv.getContext('2d'), gf = fo.getContext('2d'); if (!g || !gf) return null;
    const im = g.createImageData(W, H), fim = gf.createImageData(W, H), D = im.data, F = fim.data, ip = 1 / PXW, rpc = null; if (rpc) { rpc.width = W; rpc.height = H; } const gr2 = rpc && rpc.getContext('2d'), rim = gr2 ? gr2.createImageData(W, H) : null, RP = rim ? rim.data : new Uint8ClampedArray(4);
    for (let py = 0; py < H; py++) { const ey = (py + 0.5) * ip; for (let px = 0; px < W; px++) { const ex = (px + 0.5) * ip, q = (py * W + px) * 4;
      if (fl(ex, ey)) continue;   // (the floor's own tiles: clear)
      const d0 = Math.max(0, dAt(ex - 0.5, ey - 0.5) - 0.5), d = Math.max(0, d0 + (vn2(ex * 1.4, ey * 1.4, 523) - 0.5) * 0.55 * ss(0, 0.5, d0)), a1 = ss(0.1, 1.25, d), a2 = ss(1.25, 6, d);
      let r = lerp(lerp(WCOL.sh[0], WCOL.md[0], a1), WCOL.dp[0], a2), gg = lerp(lerp(WCOL.sh[1], WCOL.md[1], a1), WCOL.dp[1], a2), b = lerp(lerp(WCOL.sh[2], WCOL.md[2], a1), WCOL.dp[2], a2);
      const st = vn2(ex * 0.5, ey * 1.6, 503), lt = 14 * ss(0.58, 0.8, st) * (0.4 + 0.6 * a1) - 8 * ss(0.38, 0.18, st) + 8 * (1 - ss(0, 1.2, d)) * vn2(ex * 2.1, ey * 2.1, 505); r += lt; gg += lt; b += lt * 0.7;
      const sh = (fl(ex, ey - 0.7) ? 0.5 : 0) + (fl(ex, ey - 1.4) ? 0.3 : 0) + (fl(ex, ey - 2.1) ? 0.2 : 0); if (sh > 0) { const k = 1 - 0.22 * sh * (1 - ss(0, 2.6, d)); r *= k; gg *= k; b *= k; }   // (the island's shadow on the water south of it)
      const br = 0.5 + 0.5 * ss(0.3, 0.62, vn2(ex * 2.7, ey * 2.7, 507)), f1 = Math.max(0, 1 - Math.abs(d - 0.42) / 0.16) * br; if (f1 > 0) { r = lerp(r, FM[0], 0.75 * f1); gg = lerp(gg, FM[1], 0.75 * f1); b = lerp(b, FM[2], 0.75 * f1); }   // (the foam on the shore)
      if (SEA) {   /* v507 BF: the Undercroft's water is see-through: the animated seabed and caustics under it show; pale and clear by the walls, a deepening blue away from them, the foam and the wall's shadow over that */
        const aS = 0.42 * (1 - a1), aD = 0.06 + 0.62 * a2, k2 = aD / Math.max(1e-3, aS + aD); let A = clamp(aS + aD, 0, 0.8), cr = lerp(WCOL.sh[0], WCOL.dp[0], k2), cg = lerp(WCOL.sh[1], WCOL.dp[1], k2), cb = lerp(WCOL.sh[2], WCOL.dp[2], k2);
        if (sh > 0) { const k3 = 0.5 * sh * (1 - ss(0, 2.6, d)); cr *= 1 - k3; cg *= 1 - k3; cb *= 1 - k3; A = A + (1 - A) * k3 * 0.9; }
        if (f1 > 0) { const k4 = 0.8 * f1; cr = lerp(cr, FM[0], k4); cg = lerp(cg, FM[1], k4); cb = lerp(cb, FM[2], k4); A = A + (1 - A) * k4; }
        D[q] = cr; D[q + 1] = cg; D[q + 2] = cb; D[q + 3] = 255 * A; } else { D[q] = r; D[q + 1] = gg; D[q + 2] = b; D[q + 3] = 255; }
      const f2 = Math.max(0, 1 - Math.abs(d - 0.86) / 0.13) * (0.35 + 0.65 * ss(0.35, 0.65, vn2(ex * 2.2 + 9, ey * 2.2, 511))); if (f2 > 0.02) { F[q] = FM[0]; F[q + 1] = FM[1]; F[q + 2] = FM[2]; F[q + 3] = 200 * f2; }
      if (false) { const cv2 = fb2(ex * 0.55 + 3, ey * 1.1, 531), cl = Math.abs(((cv2 * 5) % 1) - 0.5) * 2, a3 = 0.7 * ss(0.45, 0.95, cl) * (0.35 + 0.65 * ss(0.2, 0.8, vn2(ex * 0.4, ey * 0.4, 533))) * (1 - 0.5 * a2); if (a3 > 0.02) { const qq = q; RP[qq] = 200; RP[qq + 1] = 246; RP[qq + 2] = 244; RP[qq + 3] = 255 * a3; } } } }   // v506 BF: (the sea's light ripples, a layer that slides)   // (the outer ring of foam that comes and goes)
    g.putImageData(im, 0, 0); gf.putImageData(fim, 0, 0); if (gr2) gr2.putImageData(rim, 0, 0);
    const GL = []; for (let y = 0; y < EH; y++) for (let x = 0; x < EW; x++) { const dd = DI[y * EW + x]; if (dd < 1.6 || dd > 9 || hh(x, y, 509) > (lf ? 0.1 : 0.2)) continue; GL.push({ x: x - MG + hh(x, y, 513), y: y - MG + hh(x, y, 515), ph: hh(x, y, 517) * TAU, sp: 0.8 + 0.9 * hh(x, y, 519) }); }
    B.WT = { cv, fo, rp: gr2 ? rpc : null, MG, PXW, EW, EH, GL, WCOL }; STATS.wtMs = Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0) * 10) / 10; return B.WT; }
  function water2D(c, X, S, B, T, W, Hh, ox, oy) { const WT = waterBake(S, B); if (!WT) return; const t = X.g ? X.g.t || 0 : 0, mv = still() ? 0 : 1, sx0 = ox - WT.MG * T, sy0 = oy - WT.MG * T, sw = WT.EW * T, sh = WT.EH * T;
    const WC = WT.WCOL || WCOL; c.fillStyle = WC !== WCOL0 ? `rgba(${WC.dp[0]},${WC.dp[1]},${WC.dp[2]},.68)` : `rgb(${WC.dp[0]},${WC.dp[1]},${WC.dp[2]})`; if (sx0 > 0) c.fillRect(0, 0, sx0 + 1, Hh); if (sx0 + sw < W) c.fillRect(sx0 + sw - 1, 0, W - sx0 - sw + 1, Hh); if (sy0 > 0) c.fillRect(0, 0, W, sy0 + 1); if (sy0 + sh < Hh) c.fillRect(0, sy0 + sh - 1, W, Hh - sy0 - sh + 1);   // (past the margin: the deep)
    const vx0 = clamp(Math.floor(-sx0 / T), 0, WT.EW), vy0 = clamp(Math.floor(-sy0 / T), 0, WT.EH), vx1 = clamp(Math.ceil((W - sx0) / T) + 1, 0, WT.EW), vy1 = clamp(Math.ceil((Hh - sy0) / T) + 1, 0, WT.EH); if (vx1 <= vx0 || vy1 <= vy0) return;
    const P = WT.PXW, lay = cv => c.drawImage(cv, vx0 * P, vy0 * P, (vx1 - vx0) * P, (vy1 - vy0) * P, sx0 + vx0 * T, sy0 + vy0 * T, (vx1 - vx0) * T, (vy1 - vy0) * T);
    c.imageSmoothingEnabled = true; lay(WT.cv); if (!lowFx()) { c.globalAlpha = mv ? 0.42 + 0.38 * Math.sin(t * 1.25) : 0.6; lay(WT.fo); c.globalAlpha = 1; }   // (on a slow machine: no second layer)
    if (WT.rp) { const lay2 = (dx, dy, a) => { c.globalAlpha = a; c.drawImage(WT.rp, vx0 * P, vy0 * P, (vx1 - vx0) * P, (vy1 - vy0) * P, sx0 + vx0 * T + dx, sy0 + vy0 * T + dy, (vx1 - vx0) * T, (vy1 - vy0) * T); };   /* v506 BF: the sea's light: two copies of the ripple layer sliding past each other, so the light on the water moves */
      lay2(Math.sin(t * 0.37) * T * 0.3 * mv, Math.cos(t * 0.29) * T * 0.16 * mv, 0.3); if (!lowFx()) lay2(-Math.sin(t * 0.31 + 1.7) * T * 0.28 * mv, Math.sin(t * 0.23) * T * 0.2 * mv, 0.2); c.globalAlpha = 1; }
    const cap = lowFx() ? 14 : 36; let n = 0; c.globalCompositeOperation = 'lighter';
    for (const q of WT.GL) { if (n >= cap) break; const px = ox + q.x * T, py = oy + q.y * T; if (px < -T || py < -T || px > W + T || py > Hh + T) continue; const k = mv ? Math.sin(t * q.sp + q.ph) : 0.4; if (k < 0.55) continue; const a = (k - 0.55) / 0.45, L = T * (0.12 + 0.12 * a), w = Math.max(1, T * 0.025);
      c.fillStyle = `rgba(${WC.gl || '255,246,255'},${(0.75 * a).toFixed(3)})`; c.fillRect(px - L, py - w / 2, L * 2, w); c.fillRect(px - w / 2, py - L * 0.6, w, L * 1.2); n++; }
    c.globalCompositeOperation = 'source-over'; STATS.wglint = n; }
  /* v502 EO: the Thorn Walks' new devices drawn (the 2D path): the dandelion drift's stalk and puff at each end (the puff carried away
     by the rider while it drifts, a big one over the pet), the spore hops' mushroom pad at each end and its caps floating over the void */
  function puff(c, x, y, r, t, al, sd) { const n = 22; c.save(); c.globalAlpha = al;
    const gr = c.createRadialGradient(x, y, 0, x, y, r * 1.25); gr.addColorStop(0, 'rgba(240,246,255,.55)'); gr.addColorStop(0.6, 'rgba(220,232,255,.22)'); gr.addColorStop(1, 'rgba(210,225,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, r * 1.25, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(245,248,255,.85)'; c.lineWidth = Math.max(1, r * 0.04); c.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU + hh(i, sd, 41) * 0.25 + Math.sin(t * 1.3 + i) * 0.03, L = r * (0.8 + 0.2 * hh(i, sd, 43)); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L * 0.92); } c.stroke();
    c.fillStyle = '#FFFFFF'; for (let i = 0; i < n; i++) { const a = i / n * TAU + hh(i, sd, 41) * 0.25 + Math.sin(t * 1.3 + i) * 0.03, L = r * (0.8 + 0.2 * hh(i, sd, 43)); c.beginPath(); c.arc(x + Math.cos(a) * L, y + Math.sin(a) * L * 0.92, Math.max(0.8, r * 0.07), 0, TAU); c.fill(); }
    c.fillStyle = '#C8D4F0'; c.beginPath(); c.arc(x, y, r * 0.16, 0, TAU); c.fill(); c.restore(); }
  function dandelion(c, x, y, T, E, dev, X) { const t = X.g ? X.g.t || 0 : 0, mv = still() ? 0 : 1, R = ride(cur(X)), side = E === dev.a ? 'a' : 'b', away = R && R.dev === dev && R.from === side && (R.ph === 'zoom' || R.ph === 'enter'), bx = x + T * 0.42, sw = Math.sin(t * 1.1 + E.x) * T * 0.08 * mv, hx = bx + sw, hy = y - T * 2.0;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(bx, y + T * 0.04, T * 0.32, T * 0.1, 0, 0, TAU); c.fill();
    c.fillStyle = '#3E7A86'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(bx, y); for (let i = 0; i <= 5; i++) { const k = i / 5; c.lineTo(bx + s * T * (0.15 + 0.45 * k), y - T * (0.04 + 0.12 * Math.sin(k * Math.PI)) - (i % 2) * T * 0.07); } c.lineTo(bx, y - T * 0.05); c.closePath(); c.fill(); }   // (its jagged leaves)
    c.strokeStyle = '#7FB2A4'; c.lineWidth = Math.max(1.5, T * 0.06); c.beginPath(); c.moveTo(bx, y); c.quadraticCurveTo(bx - T * 0.1, y - T * 1.1, hx, hy); c.stroke();
    if (away) { c.fillStyle = '#C8D4F0'; c.beginPath(); c.arc(hx, hy, T * 0.1, 0, TAU); c.fill(); } else puff(c, hx, hy, T * 0.5, t * mv, 1, (E.x * 7 + E.y * 13) | 0); }
  function shroom(c, x, y, rx, ry, k, gl) { const h = ry * (1 - 0.35 * k), w = rx * (1 + 0.18 * k);
    if (gl) { c.globalCompositeOperation = 'lighter'; const g0 = c.createRadialGradient(x, y, 0, x, y, w * 1.6); g0.addColorStop(0, 'rgba(230,184,255,.35)'); g0.addColorStop(1, 'rgba(230,184,255,0)'); c.fillStyle = g0; c.beginPath(); c.arc(x, y, w * 1.6, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; }
    c.fillStyle = '#5E3A7E'; c.beginPath(); c.ellipse(x, y, w, h * 0.36, 0, 0, TAU); c.fill();   // (the gills under the rim)
    const gr = c.createRadialGradient(x - w * 0.3, y - h * 0.8, w * 0.1, x, y - h * 0.3, w * 1.1); gr.addColorStop(0, '#FBE6FF'); gr.addColorStop(0.35, '#E6B8FF'); gr.addColorStop(1, '#8A4FC8'); c.fillStyle = gr;
    c.beginPath(); c.ellipse(x, y - h * 0.05, w, h, 0, Math.PI, TAU); c.ellipse(x, y - h * 0.05, w, h * 0.3, 0, 0, Math.PI); c.fill();
    c.fillStyle = 'rgba(255,250,255,.85)'; for (const [u, v, s] of [[-0.45, -0.45, 0.13], [0.1, -0.75, 0.11], [0.5, -0.4, 0.1], [-0.1, -0.3, 0.08]]) { c.beginPath(); c.ellipse(x + u * w, y + v * h, s * w, s * w * 0.6, 0, 0, TAU); c.fill(); } }
  function shroomPad(c, x, y, T, E, dev, X) { const st = dev.st || {}, side = E === dev.a ? 'a' : 'b', ch = st.at === side ? clamp(st.charge || 0, 0, 1) : 0, ld = (st.land || 0) * (st.at !== side ? 1 : 0);
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(x, y + T * 0.05, T * 0.62, T * 0.2, 0, 0, TAU); c.fill();
    c.fillStyle = '#E8DDF4'; c.fillRect(x - T * 0.12, y - T * 0.32, T * 0.24, T * 0.34);
    shroom(c, x, y - T * 0.3, T * 0.62, T * 0.38, Math.max(ch, ld), true); }
  /* v503 EO: the Conservatory's own two drawn (the 2D path): the puffball cannon's giant puffball at each end (it squeezes as it charges,
     a jet of spores from its vent, and slumps when it catches the pet), and the jelly-cap ferry: a glowing jellyfish mushroom hovering
     at each end, its tendrils trailing; while it is ridden, the cap travels under the pet's feet */
  function puffball(c, x, y, T, E, dev, X) { const st = dev.st || {}, side = E === dev.a ? 'a' : 'b', t = X.g ? X.g.t || 0 : 0, mv = still() ? 0 : 1, ch = st.at === side && st.mode === 'charge' ? clamp(st.charge || 0, 0, 1) : 0, ld = (st.land || 0) * (st.at !== side ? 1 : 0), fl = st.at === side && st.mode === 'fly' ? 1 : 0;
    const sq = Math.max(ch * 0.4, ld * 0.5, fl * 0.25), br = mv ? 0.03 * Math.sin(t * 2 + E.x) : 0, rx = T * 0.78 * (1 + 0.22 * sq + br), ry = T * 0.6 * (1 - 0.38 * sq - br), cy = y - T * 0.12 - ry * 0.55;
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x, y + T * 0.05, rx * 1.05, T * 0.22, 0, 0, TAU); c.fill();
    c.fillStyle = '#5A4A3E'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(x + i * rx * 0.36, y - T * 0.02, T * 0.1, T * 0.05, 0, 0, TAU); c.fill(); }   // (its root nubs)
    const gr = c.createRadialGradient(x - rx * 0.35, cy - ry * 0.45, rx * 0.08, x, cy, rx * 1.05); gr.addColorStop(0, '#FFF8F0'); gr.addColorStop(0.45, '#EADCE8'); gr.addColorStop(0.85, '#B79AC4'); gr.addColorStop(1, '#7E6492'); c.fillStyle = gr;
    c.beginPath(); c.ellipse(x, cy, rx, ry, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(40,20,50,.55)'; c.lineWidth = Math.max(1, T * 0.03); c.stroke();
    c.fillStyle = 'rgba(120,90,110,.5)'; for (let i = 0; i < 9; i++) { const a = hh(i, 3, 61) * TAU, r = 0.25 + 0.6 * hh(i, 5, 63), px = x + Math.cos(a) * rx * r, py = cy + Math.sin(a) * ry * r * 0.8; if (py < cy - ry * 0.75) continue; c.beginPath(); c.arc(px, py, Math.max(0.8, T * (0.03 + 0.02 * hh(i, 7, 65))), 0, TAU); c.fill(); }   // (its warts)
    const vx = x + rx * 0.08, vy = cy - ry * 0.9; c.fillStyle = '#4A2E5E'; c.beginPath(); c.ellipse(vx, vy, rx * 0.14, ry * 0.08, 0, 0, TAU); c.fill();   // (the vent)
    const jet = Math.max(ch, fl * 0.8), al = 0.25 + 0.55 * jet; c.globalCompositeOperation = 'lighter';
    const g0 = c.createRadialGradient(vx, vy, 0, vx, vy, T * (0.4 + 0.5 * jet)); g0.addColorStop(0, `rgba(217,166,255,${al.toFixed(3)})`); g0.addColorStop(1, 'rgba(217,166,255,0)'); c.fillStyle = g0; c.beginPath(); c.arc(vx, vy, T * (0.4 + 0.5 * jet), 0, TAU); c.fill();
    if (mv && !lowFx()) { const nP = 5 + Math.round(jet * 8); for (let i = 0; i < nP; i++) { const k = (t * (0.35 + jet) + i / nP) % 1, px = vx + Math.sin(i * 2.3 + t) * T * 0.25 * k, py = vy - k * T * (0.7 + 1.4 * jet); c.fillStyle = `rgba(232,200,255,${((1 - k) * (0.5 + 0.4 * jet)).toFixed(3)})`; c.beginPath(); c.arc(px, py, T * (0.04 + 0.05 * k), 0, TAU); c.fill(); } }
    c.globalCompositeOperation = 'source-over'; }
  function jellyCap(c, x, y, r, t, mv, sd) { const p = mv ? 0.5 + 0.5 * Math.sin(t * 4.2 + sd) : 0.5, w = r * (1 + 0.08 * p), h = r * 0.62 * (1 - 0.1 * p);
    c.save(); c.lineCap = 'round';
    c.strokeStyle = 'rgba(120,230,255,.55)'; c.lineWidth = Math.max(1, r * 0.06); c.beginPath(); for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6 * 2 - 1, x0 = x + u * w * 0.8, L = r * (0.9 + 0.5 * hh(i, sd, 71)); c.moveTo(x0, y); for (let j = 1; j <= 4; j++) { const k = j / 4; c.lineTo(x0 + Math.sin(t * 2.4 * mv + i + k * 4) * r * 0.12 * k, y + L * k); } } c.stroke();   // (its trailing tendrils)
    c.globalCompositeOperation = 'lighter'; const g0 = c.createRadialGradient(x, y - h * 0.4, 0, x, y - h * 0.4, w * 1.7); g0.addColorStop(0, `rgba(140,240,255,${(0.28 + 0.2 * p).toFixed(3)})`); g0.addColorStop(1, 'rgba(140,240,255,0)'); c.fillStyle = g0; c.beginPath(); c.arc(x, y - h * 0.4, w * 1.7, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
    const gr = c.createRadialGradient(x - w * 0.3, y - h * 0.8, w * 0.05, x, y - h * 0.2, w * 1.1); gr.addColorStop(0, 'rgba(236,255,255,.95)'); gr.addColorStop(0.4, 'rgba(150,236,255,.8)'); gr.addColorStop(1, 'rgba(70,120,220,.7)'); c.fillStyle = gr;
    c.beginPath(); c.ellipse(x, y, w, h, 0, Math.PI, TAU); c.ellipse(x, y, w, h * 0.28, 0, 0, Math.PI); c.fill();
    c.strokeStyle = 'rgba(225,255,255,.85)'; c.lineWidth = Math.max(1, r * 0.05); c.beginPath(); c.ellipse(x, y, w, h * 0.28, 0, 0, Math.PI); c.stroke();   // (the glowing rim)
    c.fillStyle = 'rgba(255,255,255,.9)'; for (const [u, v, q] of [[-0.42, -0.5, 0.09], [0.05, -0.78, 0.08], [0.45, -0.42, 0.07], [-0.08, -0.3, 0.06], [0.25, -0.62, 0.05]]) { c.beginPath(); c.arc(x + u * w, y + v * h, Math.max(0.8, q * w), 0, TAU); c.fill(); }   // (its glowing spots)
    c.restore(); }
  function jellyPad(c, x, y, T, E, dev, X) { const t = X.g ? X.g.t || 0 : 0, mv = still() ? 0 : 1, R = ride(cur(X)); if (R && R.dev === dev) return;   // (while ridden, the cap is under the pet)
    const z = (E.z || 0.6) + (mv ? 0.08 * Math.sin(t * 1.6 + E.x) : 0); c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x, y + T * 0.04, T * 0.5, T * 0.15, 0, 0, TAU); c.fill();
    jellyCap(c, x, y - z * T + T * 0.41, T * 0.66, t, mv, E.x * 3 + E.y); }
  function jellyRide2D(c, X, S, T) { const R = ride(S), me = X.me; if (!R || !R.jelly || !me) return; const t = X.g ? X.g.t || 0 : 0, mv = still() ? 0 : 1, d = R.dev;
    let px, py, pz; if (R.ph === 'enter') { px = R.p.x; py = R.p.y; pz = R.p.z || 0.6; } else if (R.ph === 'exit') { px = R.q.x; py = R.q.y; pz = R.q.z || 0.6; } else { px = me.x; py = me.y; pz = me.z || 0; }
    jellyCap(c, X.sx(px), X.sy(py) - pz * T + T * 0.45, T * 0.72, t, mv, d.id * 5);   // (its dome's top under the pet's feet)
    if (mv && !lowFx() && R.ph === 'zoom') { c.fillStyle = 'rgba(170,245,255,.8)'; for (let i = 0; i < 5; i++) { const k = (t * 0.8 + i / 5) % 1, ax = X.sx(px) - Math.cos(R.dir || 0) * T * 1.6 * k + Math.sin(t * 3 + i) * T * 0.2, ay = X.sy(py) - pz * T + T * (0.4 + 0.6 * k); c.globalAlpha = 1 - k; c.beginPath(); c.arc(ax, ay, T * 0.05, 0, TAU); c.fill(); } c.globalAlpha = 1; } }
  function caps2D(c, X, dev, T, t, mv) { if (dev.g === 'stones' || dev.pg === 'stones') { let j = 0; for (const q of dev.caps || []) { const k = Math.exp(-Math.max(0, t - (q.hit || -9)) * 7), p = scr(X, { x: q.x, y: q.y, z: q.z - 0.06 * k }); j++; if (!onScr(X, p[0], p[1], T * 3)) continue; if (dev.g === 'stones') basalt(c, p[0], p[1], T * q.r, (q.z + 1.0) * T + T * 0.06 * k, k); else if (XR.cap[dev.g]) XR.cap[dev.g](c, p[0], p[1], T * q.r, (q.z + 1.0) * T + T * 0.06 * k, k, t * mv, j * 1.7, T); else pillar(c, dev.g, p[0], p[1], T * q.r, (q.z + 1.0) * T + T * 0.06 * k, k, t * mv, j * 1.7); } return; }   // v508 RZ: the basalt stones
    for (const q of dev.caps || []) { const z = q.z + (mv ? 0.08 * Math.sin(t * 1.5 + q.ph) : 0), p = scr(X, { x: q.x, y: q.y, z }); if (!onScr(X, p[0], p[1], T * 2)) continue; const k = Math.exp(-Math.max(0, t - q.hit) * 7);
      c.strokeStyle = 'rgba(200,170,240,.55)'; c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); for (const s of [-0.18, 0, 0.2]) { c.moveTo(p[0] + s * T, p[1] + T * 0.12); c.quadraticCurveTo(p[0] + s * T * 1.6, p[1] + T * 0.4, p[0] + s * T * 0.8 + Math.sin(t + s * 9) * T * 0.05 * mv, p[1] + T * (0.55 + Math.abs(s))); } c.stroke();   // (its trailing roots)
      shroom(c, p[0], p[1] + T * q.r * 0.62, T * q.r, T * q.r * 0.62, k, true); } }
  function seedRide2D(c, X, S, T) { const R = ride(S), me = X.me; if (!R || !R.seed || !me) return; const t = X.g ? X.g.t || 0 : 0, mv = still() ? 0 : 1, gx = X.sx(me.x), gy = X.sy(me.y) - ((me.z || 0) + petH(me) * 0.9) * T, sw = R.sway || 0, hx = gx + Math.sin(sw) * T * 0.9, hy = gy - Math.cos(sw) * T * 0.9;
    c.strokeStyle = '#7FB2A4'; c.lineWidth = Math.max(1.5, T * 0.06); c.beginPath(); c.moveTo(gx, gy); c.lineTo(hx, hy); c.stroke();
    puff(c, hx, hy - T * 0.3, T * 0.7, t * mv, 1, 7);
    if (mv && !lowFx()) { c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 6; i++) { const k = (t * 0.6 + i / 6) % 1, ax = hx - Math.cos(R.dir || 0) * T * 2.2 * k + Math.sin(t * 2 + i) * T * 0.3, ay = hy - T * 0.3 - Math.sin(R.dir || 0) * T * 1.2 * k - T * 0.5 * k; c.globalAlpha = 1 - k; c.beginPath(); c.arc(ax, ay, T * 0.04, 0, TAU); c.fill(); } c.globalAlpha = 1; } }
  /* v505 BF: the Belfry's eight rides drawn (the 2D path). The Undercroft: the whirlpool (a stone basin churning down into the dark,
     a foam current across the deep, rings of water round the pet as it is dragged across), the steam piston (an iron plate on a rod
     that sinks as it charges and slams up in a burst of steam), the crane hook (an iron A-frame gantry, a chain with a trolley and a
     hook the pet hangs from) and the ore cart (a rail on trestles over the water, a rusty cart at each station, the pet riding in one).
     The Storm Galleries: the lightning arc (copper rods with coils, a jagged arc of light between them that carries the pet), the
     waterspout (a pool that rises into a twisting column of sea), the bell rope (a bronze bell hung in the storm, its rope a swing) and
     the storm kite (a canvas kite moored to a post, flown by the pet across the gap). */
  const BRC = { whirl: '127,224,232', piston: '255,176,102', hook: '224,160,80', cart: '255,194,122', bolt: '207,224,255', spout: '159,216,255', rope: '232,200,138', glide: '228,236,255', geyser: '255,138,60', surf: '255,179,71', chain: '255,106,42', stones: '255,160,96', steam: '191,232,255', slide: '159,224,255', cannon: '255,90,106',
    worm: '232,176,96', rib: '242,226,192', tooth: '255,230,176', fang: '98,191,201', tumble: '217,160,96', prism: '255,95,196', devil: '255,176,138', hoodoo: '255,138,90', wyrm: '124,255,106', hand: '184,255,154', coffin: '159,232,192', soul: '106,255,200', spine: '224,240,208', pend: '232,207,142', hglass: '255,230,168', cog: '216,184,112', dial: '242,226,176', penrose: '201,176,255', door: '255,159,216', fold: '159,208,255', shard: '228,234,255', parade: '255,176,224' };   // v509 DS, v521 SR
  const tT = X => (X.g ? X.g.t || 0 : 0), sideOf = (E, dev) => (E === dev.a ? 'a' : 'b');
  const shadowE = (c, x, y, rx, ry, a) => { c.fillStyle = `rgba(0,0,0,${a || 0.28})`; c.beginPath(); c.ellipse(x, y + ry * 0.2, rx, ry, 0, 0, TAU); c.fill(); };
  function whirlPad(c, x, y, T, E, dev, X) { const t = tT(X), mv = still() ? 0 : 1, R = ride(cur(X)), act = R && R.dev === dev ? 1 : 0, rx = T * 0.62, ry = T * 0.3, sp = (1.6 + 2.6 * act) * mv;
    c.fillStyle = '#262E32'; c.beginPath(); c.ellipse(x, y, rx * 1.2, ry * 1.25, 0, 0, TAU); c.fill();
    c.fillStyle = '#3A4448'; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.beginPath(); c.ellipse(x + Math.cos(a) * rx * 1.1, y + Math.sin(a) * ry * 1.14, T * 0.1, T * 0.05, a, 0, TAU); c.fill(); }   // (the basin's stones)
    const gr = c.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, '#01060A'); gr.addColorStop(0.35, '#08303C'); gr.addColorStop(1, '#2F8C98'); c.fillStyle = gr; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.clip(); c.lineCap = 'round';
    for (let a = 0; a < 4; a++) { c.strokeStyle = `rgba(190,245,250,${(0.6 - 0.1 * a).toFixed(3)})`; c.lineWidth = Math.max(1, T * (0.05 - 0.008 * a)); c.beginPath(); for (let k = 0; k <= 18; k++) { const u = k / 18, ang = a * TAU / 4 - t * sp + u * 4.4, r = (1 - u) * 0.95 + 0.04, px = x + Math.cos(ang) * rx * r, py = y + Math.sin(ang) * ry * r; if (k) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); }
    c.restore(); c.fillStyle = 'rgba(230,252,255,.85)'; for (let i = 0; i < 9; i++) { const ang = i * 0.7 - t * sp * 1.3, r = 0.3 + 0.6 * hh(i, 3, 201); c.beginPath(); c.arc(x + Math.cos(ang) * rx * r, y + Math.sin(ang) * ry * r, Math.max(0.8, T * 0.026), 0, TAU); c.fill(); }
    c.globalCompositeOperation = 'lighter'; const g2 = c.createRadialGradient(x, y, 0, x, y, rx * 1.3); g2.addColorStop(0, `rgba(127,224,232,${(0.12 + 0.15 * act).toFixed(3)})`); g2.addColorStop(1, 'rgba(127,224,232,0)'); c.fillStyle = g2; c.beginPath(); c.ellipse(x, y, rx * 1.3, ry * 1.4, 0, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; }
  function pistonPad(c, x, y, T, E, dev, X) { const st = dev.st || {}, side = sideOf(E, dev), t = tT(X), mv = still() ? 0 : 1, ch = st.at === side && st.mode === 'charge' ? clamp(st.charge || 0, 0, 1) : 0, fl = st.at === side && st.mode === 'fly' ? 1 : 0, ld = (st.land || 0) * (st.at !== side ? 1 : 0);
    const ext = fl ? T * 0.5 : T * 0.1 * ld, dn = ch * T * 0.12, yh = y - T * 0.2;
    shadowE(c, x, y, T * 0.72, T * 0.24, 0.32);
    c.fillStyle = '#2A2422'; c.beginPath(); c.ellipse(x, y, T * 0.62, T * 0.26, 0, 0, Math.PI); c.lineTo(x - T * 0.62, yh); c.ellipse(x, yh, T * 0.62, T * 0.26, 0, Math.PI, 0, true); c.closePath(); c.fill();
    c.fillStyle = '#E8A040'; for (let i = 0; i < 6; i++) { const u = -0.55 + i * 0.22; c.beginPath(); c.moveTo(x + u * T, y - T * 0.02); c.lineTo(x + (u + 0.1) * T, y - T * 0.02); c.lineTo(x + (u + 0.16) * T, yh + T * 0.02); c.lineTo(x + (u + 0.06) * T, yh + T * 0.02); c.closePath(); c.fill(); }   // (the hazard stripes)
    c.fillStyle = '#4A403A'; c.beginPath(); c.ellipse(x, yh, T * 0.62, T * 0.26, 0, 0, TAU); c.fill(); c.fillStyle = '#1A1412'; c.beginPath(); c.ellipse(x, yh, T * 0.3, T * 0.12, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(224,206,176,.7)'; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * T * 0.5, yh + Math.sin(a) * T * 0.2, Math.max(0.8, T * 0.022), 0, TAU); c.fill(); }
    const top = yh - T * 0.14 - ext + dn; c.fillStyle = '#B8B4AC'; c.fillRect(x - T * 0.12, top, T * 0.24, yh - top); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x - T * 0.08, top, T * 0.04, yh - top);
    c.fillStyle = '#3A342E'; c.beginPath(); c.ellipse(x, top + T * 0.04, T * 0.52, T * 0.21, 0, 0, TAU); c.fill(); c.fillStyle = '#7A7066'; c.beginPath(); c.ellipse(x, top - T * 0.02, T * 0.5, T * 0.2, 0, 0, TAU); c.fill();
    const hot = Math.max(ch, fl); c.strokeStyle = `rgba(255,${(140 + 70 * ch) | 0},70,${(0.35 + 0.6 * hot).toFixed(3)})`; c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); c.ellipse(x, top - T * 0.02, T * 0.42, T * 0.16, 0, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(30,26,22,.6)'; c.lineWidth = Math.max(1, T * 0.025); c.beginPath(); for (const u of [-0.25, 0, 0.25]) { c.moveTo(x + u * T - T * 0.1, top - T * 0.02 + u * T * 0.1); c.lineTo(x + u * T + T * 0.1, top - T * 0.02 - u * T * 0.1); } c.stroke();   // (the tread)
    const s2 = Math.max(ch * 0.8, fl, ld * 0.6, 0.12); if (mv) for (let i = 0; i < (lowFx() ? 4 : 9); i++) { const k = (t * (0.45 + s2) + i / 9) % 1, s = i % 2 ? 1 : -1, px = x + s * T * (0.55 + 0.5 * k), py = yh - k * T * (0.4 + 1.1 * s2), r = T * (0.1 + 0.3 * k) * (0.5 + s2); c.fillStyle = `rgba(232,232,236,${(0.5 * s2 * (1 - k)).toFixed(3)})`; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill(); } }
  function hookEnd(c, x, y, T, E, dev, X) { const side = sideOf(E, dev), tp = scr(X, cablePt(dev, side === 'a' ? 0 : 1)), t = tT(X), bx = tp[0];
    shadowE(c, x, y, T * 0.5, T * 0.16); c.lineCap = 'round';
    c.strokeStyle = '#201A16'; c.lineWidth = Math.max(2, T * 0.15); c.beginPath(); c.moveTo(bx - T * 0.38, y); c.lineTo(bx, tp[1]); c.lineTo(bx + T * 0.38, y); c.stroke();
    c.strokeStyle = '#8A6440'; c.lineWidth = Math.max(1, T * 0.07); c.stroke();
    c.strokeStyle = '#3A3028'; c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); for (let k = 0; k < 5; k++) { const f0 = k / 5, f1 = (k + 1) / 5, y0 = y + (tp[1] - y) * f0, y1 = y + (tp[1] - y) * f1, s = k % 2 ? 1 : -1; c.moveTo(bx + s * T * 0.38 * (1 - f0), y0); c.lineTo(bx - s * T * 0.38 * (1 - f1), y1); } c.stroke();   // (the zigzag braces)
    c.fillStyle = '#4A3A2C'; c.beginPath(); c.arc(bx, tp[1], T * 0.17, 0, TAU); c.fill(); c.strokeStyle = '#E0A050'; c.lineWidth = Math.max(1, T * 0.045); c.beginPath(); c.arc(bx, tp[1], T * 0.1, 0, TAU); c.stroke();
    c.fillStyle = still() || Math.sin(t * 4 + E.x) > 0 ? '#FFB066' : '#5A3018'; c.beginPath(); c.arc(bx, tp[1] - T * 0.24, T * 0.06, 0, TAU); c.fill(); }
  function cart(c, x, y, T, full, t, mv) {   // (its rim at y; its wheels under it)
    const w = T * 0.42, h = T * 0.36; c.fillStyle = '#141010'; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * w * 0.62, y + h + T * 0.02, T * 0.1, 0, TAU); c.fill(); }
    c.fillStyle = '#7A4E30'; c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + w, y); c.lineTo(x + w * 0.8, y + h); c.lineTo(x - w * 0.8, y + h); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - w * 0.9, y + h * 0.45, w * 1.8, h * 0.12); c.fillStyle = '#3A2618'; c.fillRect(x - w * 1.04, y - T * 0.04, w * 2.08, T * 0.07);
    c.fillStyle = 'rgba(232,200,150,.7)'; for (const s of [-0.7, -0.25, 0.25, 0.7]) { c.beginPath(); c.arc(x + s * w, y + h * 0.25, Math.max(0.8, T * 0.022), 0, TAU); c.fill(); }
    if (full) { c.fillStyle = '#2A2420'; c.beginPath(); c.ellipse(x, y - T * 0.02, w * 0.9, T * 0.14, 0, Math.PI, TAU); c.fill(); for (let i = 0; i < 6; i++) { const k = 0.6 + 0.4 * (mv ? Math.sin(t * 3 + i * 2) : 0.5); c.fillStyle = `rgba(255,${(140 + 60 * k) | 0},60,${k.toFixed(3)})`; c.beginPath(); c.arc(x + (hh(i, 9, 211) - 0.5) * w * 1.5, y - T * (0.03 + 0.08 * hh(i, 9, 213)), Math.max(0.8, T * 0.035), 0, TAU); c.fill(); } } }
  function cartEnd(c, x, y, T, E, dev, X) { const t = tT(X), mv = still() ? 0 : 1, R = ride(cur(X)), side = sideOf(E, dev), gone = R && R.dev === dev && R.from === side && R.ph !== 'enter', z = E.z || 0.7, ty = y - z * T;
    shadowE(c, x, y, T * 0.5, T * 0.16);
    c.fillStyle = '#4A3424'; c.fillRect(x - T * 0.5, ty + T * 0.32, T * 0.12, y - ty - T * 0.32); c.fillRect(x + T * 0.38, ty + T * 0.32, T * 0.12, y - ty - T * 0.32);   // (the station's posts)
    c.fillStyle = '#6A4A30'; c.fillRect(x - T * 0.55, ty + T * 0.28, T * 1.1, T * 0.1);
    if (!gone) cart(c, x, ty - T * 0.08, T, true, t, mv);
    c.fillStyle = still() || Math.sin(t * 3 + E.y) > -0.3 ? '#FF6040' : '#5A2018'; c.beginPath(); c.arc(x + T * 0.44, ty + T * 0.16, T * 0.055, 0, TAU); c.fill(); }
  function boltEnd(c, x, y, T, E, dev, X) { const side = sideOf(E, dev), tp = scr(X, cablePt(dev, side === 'a' ? 0 : 1)), t = tT(X), mv = still() ? 0 : 1, bx = tp[0];
    shadowE(c, x, y, T * 0.42, T * 0.14);
    c.fillStyle = '#3A3E4A'; c.beginPath(); c.ellipse(x, y, T * 0.34, T * 0.14, 0, 0, TAU); c.fill(); c.lineCap = 'round';
    c.strokeStyle = '#2A1A12'; c.lineWidth = Math.max(2, T * 0.13); c.beginPath(); c.moveTo(x, y); c.lineTo(bx, tp[1]); c.stroke(); c.strokeStyle = '#C8743E'; c.lineWidth = Math.max(1, T * 0.065); c.stroke(); c.strokeStyle = 'rgba(255,214,170,.6)'; c.lineWidth = Math.max(1, T * 0.02); c.stroke();
    c.strokeStyle = '#E8A060'; c.lineWidth = Math.max(1, T * 0.035); for (let k = 0; k < 5; k++) { const f = 0.5 + k * 0.09, px = lerp(x, bx, f), py = lerp(y, tp[1], f); c.beginPath(); c.ellipse(px, py, T * 0.13, T * 0.05, 0, 0, TAU); c.stroke(); }   // (the coil)
    const fl = mv ? 0.6 + 0.4 * hh(Math.floor(t * 16), E.x | 0, 221) : 0.8; c.globalCompositeOperation = 'lighter'; const gr = c.createRadialGradient(bx, tp[1], 0, bx, tp[1], T * 0.6); gr.addColorStop(0, `rgba(207,224,255,${(0.5 * fl).toFixed(3)})`); gr.addColorStop(1, 'rgba(207,224,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(bx, tp[1], T * 0.6, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
    const g2 = c.createRadialGradient(bx - T * 0.05, tp[1] - T * 0.05, 0, bx, tp[1], T * 0.15); g2.addColorStop(0, '#FFE8D0'); g2.addColorStop(0.5, '#D88A50'); g2.addColorStop(1, '#6A3418'); c.fillStyle = g2; c.beginPath(); c.arc(bx, tp[1], T * 0.15, 0, TAU); c.fill();
    if (mv && hh(Math.floor(t * 9), E.y | 0, 223) < 0.35) { c.strokeStyle = 'rgba(230,240,255,.9)'; c.lineWidth = Math.max(1, T * 0.025); c.beginPath(); let px = bx, py = tp[1]; c.moveTo(px, py); const a = hh(Math.floor(t * 9), 5, 225) * TAU; for (let k = 0; k < 4; k++) { px += Math.cos(a) * T * 0.12 + (hh(k, Math.floor(t * 9), 227) - 0.5) * T * 0.15; py += Math.sin(a) * T * 0.12 + (hh(k, Math.floor(t * 9), 229) - 0.5) * T * 0.15; c.lineTo(px, py); } c.stroke(); } }
  function spoutEnd(c, x, y, T, E, dev, X) { const st = dev.st || {}, side = sideOf(E, dev), t = tT(X), mv = still() ? 0 : 1, ch = st.at === side && st.mode === 'charge' ? clamp(st.charge || 0, 0, 1) : 0, fl = st.at === side && st.mode === 'fly' ? 1 : 0, ld = (st.land || 0) * (st.at !== side ? 1 : 0);
    const rx = T * 0.62, ry = T * 0.27; c.fillStyle = '#2A3446'; c.beginPath(); c.ellipse(x, y, rx * 1.15, ry * 1.2, 0, 0, TAU); c.fill();
    const gp = c.createRadialGradient(x, y, 0, x, y, rx); gp.addColorStop(0, '#0C2A48'); gp.addColorStop(1, '#4F9ED0'); c.fillStyle = gp; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(220,240,255,.6)'; c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); c.ellipse(x, y, rx * (0.6 + 0.1 * Math.sin(t * 3 * mv)), ry * (0.6 + 0.1 * Math.sin(t * 3 * mv)), 0, 0, TAU); c.stroke();
    const h = T * (0.4 + 1.3 * ch + 2.6 * fl + 0.6 * ld) + (mv ? Math.sin(t * 5 + E.x) * T * 0.06 : 0), wb = T * (0.3 + 0.1 * ch), wt = T * (0.15 + 0.08 * fl), tw = mv ? Math.sin(t * 3 + E.y) * T * 0.07 : 0;
    c.save(); const gr = c.createLinearGradient(x - wb, 0, x + wb, 0); gr.addColorStop(0, 'rgba(70,150,215,.6)'); gr.addColorStop(0.5, 'rgba(205,238,255,.8)'); gr.addColorStop(1, 'rgba(50,120,195,.6)'); c.fillStyle = gr;
    c.beginPath(); c.moveTo(x - wb, y); c.quadraticCurveTo(x - wt * 1.5 + tw, y - h * 0.5, x - wt + tw * 2, y - h); c.lineTo(x + wt + tw * 2, y - h); c.quadraticCurveTo(x + wt * 1.5 + tw, y - h * 0.5, x + wb, y); c.closePath(); c.fill(); c.clip();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = Math.max(1, T * 0.03); for (let k = 0; k < 7; k++) { const yy = y - ((k / 7 + t * 0.9 * mv) % 1) * h; c.beginPath(); c.moveTo(x - wb, yy + T * 0.08); c.lineTo(x + wb, yy - T * 0.08); c.stroke(); } c.restore();
    c.fillStyle = 'rgba(240,250,255,.85)'; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + t * 2 * mv; c.beginPath(); c.arc(x + tw * 2 + Math.cos(a) * T * 0.16, y - h + Math.sin(a) * T * 0.05, T * (0.07 + 0.03 * hh(i, 1, 231)), 0, TAU); c.fill(); }
    if (mv && !lowFx()) { c.fillStyle = 'rgba(200,232,255,.8)'; for (let i = 0; i < 6; i++) { const k = (t * 0.9 + i / 6) % 1, s = i % 2 ? 1 : -1; c.globalAlpha = 1 - k; c.beginPath(); c.arc(x + tw * 2 + s * T * (0.2 + 0.4 * k), y - h + k * k * h * 0.8, T * 0.035, 0, TAU); c.fill(); } c.globalAlpha = 1; } }
  function ropeEnd(c, x, y, T, E, dev, X) { shadowE(c, x, y, T * 0.55, T * 0.18);
    c.fillStyle = '#5A4028'; c.beginPath(); c.ellipse(x, y, T * 0.55, T * 0.24, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(30,20,10,.6)'; c.lineWidth = Math.max(1, T * 0.025); c.beginPath(); for (const u of [-0.3, 0, 0.3]) { c.moveTo(x + u * T - T * 0.04, y - T * 0.22); c.lineTo(x + u * T + T * 0.04, y + T * 0.22); } c.stroke();
    c.fillStyle = '#3A2818'; c.fillRect(x + T * 0.4, y - T * 0.7, T * 0.1, T * 0.7); c.fillStyle = '#D8A84E'; c.fillRect(x + T * 0.34, y - T * 0.5, T * 0.22, T * 0.06); }
  function kite(c, x, y, s, ang, t, mv) { c.save(); c.translate(x, y); c.rotate(ang); c.lineCap = 'round';
    c.strokeStyle = 'rgba(232,200,140,.85)'; c.lineWidth = Math.max(1, s * 0.05); c.beginPath(); c.moveTo(0, s * 1.3); for (let k = 1; k <= 8; k++) c.lineTo(Math.sin(k * 0.9 + t * 4 * mv) * s * 0.18, s * (1.3 + k * 0.22)); c.stroke();
    c.fillStyle = '#E86A50'; for (let k = 2; k <= 8; k += 3) { const bx = Math.sin(k * 0.9 + t * 4 * mv) * s * 0.18, by = s * (1.3 + k * 0.22); c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - s * 0.12, by - s * 0.06); c.lineTo(bx - s * 0.12, by + s * 0.06); c.closePath(); c.moveTo(bx, by); c.lineTo(bx + s * 0.12, by - s * 0.06); c.lineTo(bx + s * 0.12, by + s * 0.06); c.closePath(); c.fill(); }
    const P = [[0, -1.1], [0.72, 0], [0, 1.3], [-0.72, 0]], Q = (i, j) => { c.beginPath(); c.moveTo(0, 0); c.lineTo(P[i][0] * s, P[i][1] * s); c.lineTo(P[j][0] * s, P[j][1] * s); c.closePath(); c.fill(); };
    c.fillStyle = '#F2EAD8'; Q(0, 1); c.fillStyle = '#4E6CC0'; Q(1, 2); c.fillStyle = '#F2EAD8'; Q(2, 3); c.fillStyle = '#E8C060'; Q(3, 0);
    c.strokeStyle = '#3A2A1A'; c.lineWidth = Math.max(1, s * 0.06); c.beginPath(); c.moveTo(0, -1.1 * s); c.lineTo(0, 1.3 * s); c.moveTo(-0.72 * s, 0); c.lineTo(0.72 * s, 0); c.stroke();
    c.strokeStyle = 'rgba(40,30,20,.7)'; c.lineWidth = Math.max(1, s * 0.035); c.beginPath(); for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4]; if (i) c.lineTo(q[0] * s, q[1] * s); else { c.moveTo(p[0] * s, p[1] * s); c.lineTo(q[0] * s, q[1] * s); } } c.closePath(); c.stroke(); c.restore(); }
  function glideEnd(c, x, y, T, E, dev, X) { const t = tT(X), mv = still() ? 0 : 1, R = ride(cur(X)), side = sideOf(E, dev), away = R && R.dev === dev && R.from === side && R.ph !== 'enter';
    shadowE(c, x, y, T * 0.4, T * 0.14); c.fillStyle = '#4A3420'; c.fillRect(x - T * 0.07, y - T * 0.75, T * 0.14, T * 0.75); c.fillStyle = '#D8A84E'; c.beginPath(); c.arc(x, y - T * 0.78, T * 0.08, 0, TAU); c.fill();
    if (away) return; const kx = x + T * 0.55 + (mv ? Math.sin(t * 1.3 + E.x) * T * 0.18 : 0), ky = y - T * 2.0 + (mv ? Math.sin(t * 1.9 + E.y) * T * 0.12 : 0);
    c.strokeStyle = 'rgba(240,230,210,.7)'; c.lineWidth = Math.max(1, T * 0.02); c.beginPath(); c.moveTo(x, y - T * 0.72); c.quadraticCurveTo(x + T * 0.4, y - T * 1.1, kx, ky + T * 0.45); c.stroke();
    kite(c, kx, ky, T * 0.42, (mv ? Math.sin(t * 1.6 + E.x) * 0.2 : 0) + 0.15, t, mv); }
  /* ---- v508 RZ: the caldera's rides drawn: the geyser's cone, the steam valve, the magma cannon, the lava raft's jetty, the frozen chute,
     the fire chain's post, the basalt stepping stones; and their play on the ride (the pressure gauge, the reticle on the far pad, the
     magma bubbles in the raft's way, the frost rings round the chute) ---- */
  const hexP = (c, x, y, rx, ry) => { c.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + Math.PI / 6, px = x + Math.cos(a) * rx, py = y + Math.sin(a) * ry; if (k) c.lineTo(px, py); else c.moveTo(px, py); } c.closePath(); };
  const GLW = new Map(), glowA = (c, x, y, r, col, a) => { if (!(r > 0.5) || !(a > 0.004)) return; let sp = GLW.get(col); if (sp === undefined) { sp = null; try { if (typeof document !== 'undefined') { sp = document.createElement('canvas'); sp.width = sp.height = 64; const g = sp.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); } } catch (e) { sp = null; } if (GLW.size < 64) GLW.set(col, sp); }   /* v519 RD: (a glow drawn from one picture a colour, not a gradient a frame) */
    if (!sp) { const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${col},${Math.min(1, a).toFixed(3)})`); gr.addColorStop(1, `rgba(${col},0)`); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); return; } const ga = c.globalAlpha; c.globalAlpha = ga * Math.min(1, a); c.drawImage(sp, x - r, y - r, r * 2, r * 2); c.globalAlpha = ga; };
  const otherEnd = (E, dev) => (E === dev.a ? dev.b : dev.a);
  function lavaPool(c, x, y, rx, ry, t, mv, k) { const gr = c.createRadialGradient(x, y - ry * 0.2, 0, x, y, rx); gr.addColorStop(0, '#FFF2B0'); gr.addColorStop(0.35, '#FFB030'); gr.addColorStop(0.75, '#E8501A'); gr.addColorStop(1, '#7A1A08'); c.fillStyle = gr; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(60,16,8,.55)'; for (let i = 0; i < 3; i++) { const a = i * 2.1 + t * 0.4 * mv, px = x + Math.cos(a) * rx * 0.5, py = y + Math.sin(a) * ry * 0.5; c.beginPath(); c.ellipse(px, py, rx * 0.16, ry * 0.22, a, 0, TAU); c.fill(); }   // (crust plates turning on the pool)
    if (mv) for (let i = 0; i < 2; i++) { const kk = (t * (0.8 + 1.5 * k) + i * 0.5) % 1, px = x + (i ? 0.3 : -0.25) * rx, py = y + (i ? -0.1 : 0.15) * ry; c.strokeStyle = `rgba(255,240,180,${(0.7 * (1 - kk)).toFixed(3)})`; c.lineWidth = Math.max(1, rx * 0.05); c.beginPath(); c.ellipse(px, py, rx * 0.12 * (0.4 + kk), ry * 0.12 * (0.4 + kk), 0, 0, TAU); c.stroke(); }   // (bubbles breaking)
    c.globalCompositeOperation = 'lighter'; glowA(c, x, y, rx * (1.3 + 0.8 * k), '255,140,50', 0.28 + 0.4 * k); c.globalCompositeOperation = 'source-over'; }
  /* ---- v519 RD: the caldera's rides as models. Each one's body is a little height field (basalt, iron, ice, crystal) rendered once,
     per pixel (lit from above, warmed by the lava below, its seams glowing), kept as a picture and drawn as one picture a frame; only
     the moving parts (the pool, the flame, the wheel, the needle, the smoke, the glow) are drawn live ---- */
  function rockLT() { if (rockLT.L) return rockLT.L; let NGX = 0, NGY = 0; const N = 512, R = 64, GX = new Int8Array(N * N), GY = new Int8Array(N * N), GR = new Uint8Array(N * N), VE = new Uint8Array(N * N);   /* (one shared rock-detail table, 8 tiles square, wrapping: the per-pixel noise read, not worked out) */
    const vp = (x, y, s2, p) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), du = 6 * fx * (1 - fx), dv = 6 * fy * (1 - fy), x0 = xi % p, y0 = yi % p, x1 = (xi + 1) % p, y1 = (yi + 1) % p, a = hh(x0, y0, s2), b = hh(x1, y0, s2), c = hh(x0, y1, s2), d = hh(x1, y1, s2), k = a - b - c + d; NGX = (b - a + k * v) * du; NGY = (c - a + k * u) * dv; return a + (b - a) * u + (c - a) * v + k * u * v; };
    for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) { const x = k / R, y = j / R, o = j * N + k, n1 = vp(x * 4, y * 4, 553, 32), s1 = n1 > 0.5 ? -2 : 2, g1x = NGX * s1 * 4, g1y = NGY * s1 * 4; vp(x * 10 + 3, y * 10 + 7, 555, 80); const hx = 0.2 * g1x + 0.05 * NGX * 10, hy = 0.2 * g1y + 0.05 * NGY * 10;
      GX[o] = clamp(Math.round(hx * 36), -127, 127); GY[o] = clamp(Math.round(hy * 36), -127, 127); GR[o] = Math.round(vp(x * 13, y * 13, 557, 104) * 255); VE[o] = Math.round(vp(x * 21 + 3, y * 21 + 1, 559, 168) * 255); }
    return (rockLT.L = { GX, GY, GR, VE }); }
  let VID = 0; const vor = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y); let f1 = 9, f2 = 9, id = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = xi + i, cy = yi + j, px = cx + 0.15 + 0.7 * hh(cx, cy, s), py = cy + 0.15 + 0.7 * hh(cx, cy, s + 1), d = (px - x) * (px - x) + (py - y) * (py - y); if (d < f1) { f2 = f1; f1 = d; id = cx * 7919 + cy * 104729; } else if (d < f2) f2 = d; } VID = id; return Math.sqrt(f2) - Math.sqrt(f1); };   // (columnar cells: the gap to the nearest cell wall)
  const hexSd = (x, y, a) => Math.max(Math.abs(x), 0.5 * Math.abs(x) + 0.866 * Math.abs(y)) - a, hexN = (x, y) => Math.abs(x) >= 0.5 * Math.abs(x) + 0.866 * Math.abs(y) ? [Math.sign(x) || 1, 0] : [0.5 * (Math.sign(x) || 1), 0.866 * (Math.sign(y) || 1)];
  let HM = 1;   // (the material of the height last asked: 1 rock, 2 dark rock, 3 iron, 4 ice, 5 glowing seam, 6 crystal, 7 frost, 9 the grate's hot pit)
  const IRON = { ember: [74, 62, 58], rime: [78, 92, 116], glass: [66, 44, 58] };
  /* o: { w, h: the picture in tiles; ax, ay: where the ground under the anchor falls in it; sq: how flat the ground looks; gy0, gy1: the
     ground's depth range; H(gx, gy): its height (tiles; < 0 nothing); sn(gx, gy): a wall's outward normal; PG, land; post(g, x, y, T) } */
  function hfBake(o) { if (typeof document === 'undefined') return null; const R = (lowFx() ? 32 : 48) * 2, W = Math.max(4, Math.ceil(o.w * R / 2) * 2), Hp = Math.max(4, Math.ceil(o.h * R / 2) * 2), cv = document.createElement('canvas'); cv.width = W; cv.height = Hp;
    const g = cv.getContext('2d'), im = g.createImageData(W, Hp), D = im.data, LT = rockLT(), LGR = LT.GR, LVE = LT.VE, LGX = LT.GX, LGY = LT.GY, sq = o.sq, dg = 0.7 / (R * sq), e = 0.6 / R, H = o.H, PG = o.PG;
    const L0 = PG.lip0, L1 = PG.lip1, HC = PG.hotC, CK = PG.crack, lava = !!PG.lava, IR = IRON[o.land] || IRON.ember, Lx = -0.5, Ly = -0.44, Lz = 0.745, Hx = -0.29, Hy = 0.1, Hz = 0.95;
    let r = 0, gg = 0, b = 0;
    const shade = (m, gx, gy, z, nx, ny, nz, side) => { const ti = side ? (((Math.floor(z * 150) & 511) << 9) | (Math.floor((gx + gy * 0.6) * 64) & 511)) : (((Math.floor((gy - z * 1.3) * 64) & 511) << 9) | (Math.floor(gx * 64) & 511));
      if (!side && (m === 1 || m === 2 || m === 7)) { nx -= LGX[ti] * 0.006; ny -= LGY[ti] * 0.006; const l = Math.sqrt(nx * nx + ny * ny + nz * nz); nx /= l; ny /= l; nz /= l; }
      const dif = side ? Math.max(0, -0.62 * nx + 0.5 * ny + 0.6 * nz) * 0.9 : Math.max(0, nx * Lx + ny * Ly + nz * Lz), lit = clamp(0.3 + 0.85 * dif, 0, 1.15), gr = 0.8 + 0.0016 * LGR[ti], warm = lava ? Math.max(0, 0.35 + 0.65 * ny - 0.4 * nz) * (1 - clamp(z / 1.1, 0, 1)) * 0.55 : 0, sp = Math.pow(Math.max(0, nx * Hx + ny * Hy + nz * Hz), 28);
      if (m === 5) { const q = 0.55 + 0.45 * (LGR[ti] / 255); r = lerp(CK[0], HC[0], q); gg = lerp(CK[1], HC[1], q); b = lerp(CK[2], HC[2], q); return; }
      if (m === 3) { const k = 0.32 + 0.85 * lit; r = IR[0] * k * gr + sp * 200; gg = IR[1] * k * gr + sp * 210; b = IR[2] * k * gr + sp * 225; }
      else if (m === 4) { const k = 0.6 + 0.5 * lit; r = 150 * k + sp * 255; gg = 196 * k + sp * 255; b = 228 * k + sp * 255; if (side) { r *= 0.8; gg *= 0.88; } }
      else if (m === 6) { const k = Math.pow(clamp(lit, 0, 1), 1.4); r = lerp(54, 236, k) + sp * 255; gg = lerp(18, 96, k) + sp * 220; b = lerp(34, 150, k) + sp * 235; }
      else { const k = clamp(lit, 0, 1); r = lerp(L0[0] * 0.55, L1[0] * 1.1, k) * gr; gg = lerp(L0[1] * 0.55, L1[1] * 1.1, k) * gr; b = lerp(L0[2] * 0.55, L1[2] * 1.1, k) * gr; r += sp * 40; gg += sp * 36; b += sp * 34;
        if (LVE[ti] < 38) { const p = 0.5 + LVE[ti] / 90; r *= p; gg *= p; b *= p; }   // (gas pits)
        if (m === 2) { r *= 0.42; gg *= 0.4; b *= 0.4; } else if (m === 7) { const f = 0.55 + 0.35 * dif; r = lerp(r, 226, f); gg = lerp(gg, 238, f); b = lerp(b, 250, f); } else if (m === 9) { r = r * 0.35 + CK[0] * 0.5; gg = gg * 0.3 + CK[1] * 0.35; b = b * 0.3 + CK[2] * 0.3; } }
      if (warm > 0 && m !== 4) { r += HC[0] * warm * 0.5; gg += HC[1] * warm * 0.32; b += HC[2] * warm * 0.22; } };
    for (let px = 0; px < W; px++) { const gx = (px + 0.5) / R - o.ax; let yb = Hp;
      for (let gy = o.gy1; gy >= o.gy0; gy -= dg) { const h = H(gx, gy); if (h < 0) continue; const m = HM, base = (o.ay + gy * sq) * R, sy = (o.ay + gy * sq - h) * R, iy = Math.max(0, Math.floor(sy)), lim = Math.min(yb, Math.ceil(base) + 1); if (iy >= lim) continue;
        const h1 = H(gx + e, gy), h0 = H(gx - e, gy), v1 = H(gx, gy + e), v0 = H(gx, gy - e), dx = ((h1 < 0 ? h : h1) - (h0 < 0 ? h : h0)) / (2 * e), dy = ((v1 < 0 ? h : v1) - (v0 < 0 ? h : v0)) / (2 * e), nl = Math.sqrt(dx * dx + dy * dy + 1), nx = -dx / nl, ny = -dy / nl, nz = 1 / nl;
        const tEnd = Math.min(lim, iy + 2); for (let y = iy; y < tEnd; y++) { shade(m, gx, gy, h, nx, ny, nz, false); const p = (y * W + px) * 4; D[p] = r; D[p + 1] = gg; D[p + 2] = b; D[p + 3] = 255; }
        if (lim > tEnd) { const sn = o.sn ? o.sn(gx, gy) : [0, 1]; let sx = sn[0], sy2 = sn[1]; const sl = Math.hypot(sx, sy2) || 1; sx /= sl; sy2 /= sl; const ms = o.sm ? o.sm(gx, gy, m) : m;
          for (let y = tEnd; y < lim; y++) { const z = h - (y + 0.5 - sy) / R, wob = (LGX[(((Math.floor(z * 90) & 511) << 9) | (Math.floor(gx * 40) & 511))]) * 0.004; shade(o.sz ? o.sz(gx, gy, z, ms) : ms, gx, gy, Math.max(0, z), sx + wob, sy2, 0.12, true); const p = (y * W + px) * 4; D[p] = r * 0.92; D[p + 1] = gg * 0.92; D[p + 2] = b * 0.92; D[p + 3] = 255; } }
        yb = iy; } }
    g.putImageData(im, 0, 0); if (o.post) { try { o.post(g, o.ax * R, o.ay * R, R); } catch (e2) {} }
    const out = document.createElement('canvas'); out.width = W / 2; out.height = Hp / 2; const g2 = out.getContext('2d'); g2.imageSmoothingEnabled = true; g2.drawImage(cv, 0, 0, W / 2, Hp / 2);   // (baked at twice the size and halved: smooth edges)
    return { cv: out, ax: o.ax, ay: o.ay, w: W / R, h: Hp / R }; }
  const DSP = new Map(), dspr = (key, mk) => { let s = DSP.get(key); if (s === undefined) { s = null; try { s = mk(); } catch (e) { s = null; } DSP.set(key, s); } return s; };
  const landOfX = X => { const S = cur(X), l = S && S.I ? S.I.land : 'ember'; return GPAL[l] && GPAL[l].lava ? l : 'ember'; };
  const dput = (c, s, x, y, T) => { if (!s) return false; c.drawImage(s.cv, x - s.ax * T, y - s.ay * T, s.w * T, s.h * T); return true; };
  /* a hexagonal slab of columnar basalt (the pads, the cannon's and the post's foot): r its corner radius, top its height */
  const padH = (r, top, s, land, opt) => (gx, gy) => { const a = r * 0.866, d = hexSd(gx, gy, a) + 0.03 * (vn2(gx * 9, gy * 9, s) - 0.5) + 0.02 * (vn2(gx * 23, gy * 23, s + 1) - 0.5); if (d > 0) return -1;
    const v = vor(gx * (opt && opt.cs || 4.2), gy * (opt && opt.cs || 4.2), s + 3), id = VID; let h = top + 0.02 * (hh(id, 0, s) - 0.5) - 0.05 * Math.pow(ss(-0.07, 0, d), 1.6); HM = 1;
    if (v < 0.07) { h -= 0.022 * (1 - v / 0.07); HM = land === 'glass' ? (fb2(gx * 2.3, gy * 2.3, s + 5) > 0.47 ? 6 : 2) : fb2(gx * 2.3, gy * 2.3, s + 5) > (opt && opt.hot ? 0.42 : 0.55) ? 5 : 2; }
    else if (land === 'rime' && fb2(gx * 3 + 4, gy * 3, s + 7) - 0.12 * (gx + gy) > 0.6) HM = 7;
    return h; };
  const padSn = (gx, gy) => hexN(gx, gy);
  function padSpr(land, kind) { return dspr('pad|' + kind + '|' + land, () => { const PG = GPAL[land], r = kind === 'chain' ? 0.42 : kind === 'cannon' ? 0.76 : kind === 'stones' ? 0.6 : 0.6, top = kind === 'chain' ? 0.06 : kind === 'cannon' ? 0.09 : kind === 'stones' ? 0.1 : 0.08, sq = kind === 'chain' ? 0.48 : kind === 'cannon' ? 0.434 : kind === 'stones' ? 0.5 : 0.45, s = { chain: 611, cannon: 613, stones: 617, surf: 619 }[kind] || 611;
    const H0 = padH(r, top, s, land, { hot: kind === 'stones' }), post = kind === 'chain' ? { x: 0, y: -0.06, r: 0.13, h: 0.86 } : null;
    const H = post ? (gx, gy) => { const pd = hexSd(gx - post.x, gy - post.y, post.r) + 0.012 * (vn2(gx * 30, gy * 30, s + 9) - 0.5); if (pd < 0) { HM = 1; return post.h - 0.03 * ss(-0.03, 0, pd); } return H0(gx, gy); } : H0;
    return hfBake({ w: r * 2 + 0.3, h: r * sq + 0.25 + top + (post ? post.h + 0.2 : 0.1), ax: r + 0.15, ay: r * sq + top + (post ? post.h + 0.25 : 0.12), sq, gy0: -r - 0.05, gy1: r + 0.05, H, PG, land, sn: post ? (gx, gy) => (hexSd(gx - post.x, gy - post.y, post.r) < 0.02 ? hexN(gx - post.x, gy - post.y) : hexN(gx, gy)) : padSn,
      sm: post ? (gx, gy, m) => m : null, sz: post ? (gx, gy, z, m) => (z > 0.08 && Math.abs(gx - post.x - 0.02 - 0.035 * Math.sin(z * 11)) < 0.014 && gy > post.y ? 5 : m) : null,   // (the post's glowing seam)
      post: post ? (g, x, y, T) => { const by = y - T * 0.9, gr = g.createLinearGradient(x - T * 0.24, 0, x + T * 0.24, 0); gr.addColorStop(0, '#5E4C44'); gr.addColorStop(0.45, '#2E221E'); gr.addColorStop(1, '#120C0A'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - T * 0.25, by); g.quadraticCurveTo(x - T * 0.2, by + T * 0.13, x, by + T * 0.14); g.quadraticCurveTo(x + T * 0.2, by + T * 0.13, x + T * 0.25, by); g.closePath(); g.fill();   // (the brazier's bowl)
        g.fillStyle = '#1A0E0A'; g.beginPath(); g.ellipse(x, by, T * 0.25, T * 0.08, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,150,60,.85)'; g.beginPath(); g.ellipse(x, by + T * 0.005, T * 0.19, T * 0.055, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,220,180,.35)'; g.lineWidth = Math.max(1, T * 0.02); g.beginPath(); g.ellipse(x, by, T * 0.25, T * 0.08, 0, Math.PI * 1.05, Math.PI * 1.75); g.stroke(); } : null }); }); }
  /* the geyser's cone: black basalt heaped round a crater, lava running down its gullies */
  function geyserSpr(land) { return dspr('geyser|' + land, () => { const PG = GPAL[land], sq = 0.42, GA = [0.45, 1.15, 1.85, 2.6, -0.5, 3.6];
    const H = (gx, gy) => { const r = Math.hypot(gx, gy), an = Math.atan2(gy, gx), rn = r * (1 + 0.14 * (vn2(an * 1.6 + 3, 0.5, 631) - 0.5)) + 0.035 * (vn2(gx * 8, gy * 8, 633) - 0.5); if (rn > 0.86) return -1; HM = 1;
      if (rn < 0.37) { HM = 2; return 0.27; } if (rn < 0.47) { const t = (rn - 0.37) / 0.1; return 0.27 + 0.06 * ss(0, 0.55, t) - 0.02 * ss(0.55, 1, t) + 0.01 * vn2(an * 9, 1, 635); }
      const t = (rn - 0.47) / 0.39; let h = 0.305 * Math.pow(1 - t, 1.25) + 0.045 * (fb2(gx * 5, gy * 5, 637) - 0.5) * (1 - 0.6 * t) + 0.02 * Math.pow(1 - Math.abs(2 * vn2(gx * 11, gy * 11, 639) - 1), 4);
      for (let q = 0; q < GA.length; q++) { let da = an - GA[q] - 0.25 * (vn2(t * 5 + q * 7, q, 638) - 0.5); da = Math.atan2(Math.sin(da), Math.cos(da)); const lat = Math.abs(da) * r, w = (0.012 + 0.03 * t) * (0.6 + 0.8 * vn2(t * 9, q * 3, 636)); if (lat < w && t < 0.97 && (q < 4 || t < 0.5)) { h -= 0.012 * (1 - lat / w); HM = 5; break; } }
      return Math.max(0.004, h); };
    return hfBake({ w: 1.9, h: 1.12, ax: 0.95, ay: 0.72, sq, gy0: -0.9, gy1: 0.9, H, PG, land, sn: (gx, gy) => [gx, gy] }); }); }
  /* the steam valve: an iron grate over a hot pit, a riveted ring, and its pipe standing up */
  function steamSpr(land) { return dspr('steam|' + land, () => { const PG = GPAL[land], sq = 0.44, pX = 0.62, pY = -0.18;
    const H = (gx, gy) => { const rp = Math.hypot(gx - pX, gy - pY); if (rp < 0.075) { HM = 3; return 1.0 - 0.01 * ss(0.06, 0.075, rp); } if (rp < 0.115) { HM = 3; return 0.15; }
      const r = Math.hypot(gx, gy), rj = r + 0.025 * (vn2(Math.atan2(gy, gx) * 3 + 1, 0.3, 641) - 0.5); if (rj > 0.75) return -1;
      if (rj > 0.67) { HM = land === 'rime' && fb2(gx * 4, gy * 4, 643) - 0.2 * (gx + gy) > 0.55 ? 7 : 1; return 0.05 - 0.02 * ss(0.71, 0.75, rj); }
      if (r > 0.5) { const an = Math.atan2(gy, gx), ra = Math.round(an / TAU * 10) * TAU / 10, dr = Math.hypot(gx - Math.cos(ra) * 0.585, gy - Math.sin(ra) * 0.585); HM = land === 'rime' && fb2(gx * 5 + 2, gy * 5, 645) - 0.25 * (gx + gy) > 0.58 ? 4 : 3; if (dr < 0.035) { HM = 3; return 0.085 + 0.02 * Math.sqrt(1 - (dr / 0.035) * (dr / 0.035)); } return 0.08 - 0.012 * ss(0.62, 0.67, r) - 0.01 * ss(0.53, 0.5, r); }
      const bx = gx - Math.round(gx / 0.17) * 0.17; if (Math.abs(bx) < 0.026 && Math.abs(gx) < 0.44) { HM = 3; return 0.07; } if (Math.abs(gy) < 0.022) { HM = 3; return 0.072; } HM = 9; return 0.012; };
    return hfBake({ w: 1.62, h: 1.5, ax: 0.8, ay: 1.16, sq, gy0: -0.78, gy1: 0.78, H, PG, land, sn: (gx, gy) => (Math.hypot(gx - pX, gy - pY) < 0.13 ? [gx - pX, gy - pY] : [gx, gy]) }); }); }
  /* the magma cannon: its crystal-veined foot and its barrel (aimed left or right), baked together */
  function cannonSpr(land, ux) { return dspr('cannon|' + land + '|' + ux, () => { const PG = GPAL[land], r = 0.76, sq = 0.434, H = padH(r, 0.09, 651, land, { cs: 3.6 }), cr = land === 'glass';
    return hfBake({ w: 1.9, h: 1.62, ax: 0.95, ay: 1.24, sq, gy0: -r - 0.05, gy1: r + 0.05, H, PG, land, sn: padSn, post: (g, x, y, T) => {
      const bx = x - ux * T * 0.08, by = y - T * 0.12, mx = x + ux * T * 0.42, my = y - T * 0.95, ax = mx - bx, ay = my - by, L = Math.hypot(ax, ay), nx = -ay / L, ny = ax / L;
      const C = cr ? ['#140810', '#5A2A40', '#2A1220', '#B05A80'] : land === 'rime' ? ['#0E1218', '#56667E', '#262E3C', '#A8BCD4'] : ['#100806', '#5A4036', '#2A1C16', '#B08A70'];
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y - T * 0.02, T * 0.42, T * 0.16, 0, 0, TAU); g.fill();
      g.fillStyle = C[0]; g.beginPath(); g.moveTo(x - T * 0.32, y); g.lineTo(x - T * 0.18, y - T * 0.42); g.lineTo(x + T * 0.18, y - T * 0.42); g.lineTo(x + T * 0.32, y); g.closePath(); g.fill();   // (its carriage)
      const gc = g.createLinearGradient(x - T * 0.3, 0, x + T * 0.3, 0); gc.addColorStop(0, C[3]); gc.addColorStop(0.35, C[1]); gc.addColorStop(1, C[0]); g.fillStyle = gc; g.beginPath(); g.moveTo(x - T * 0.27, y - T * 0.04); g.lineTo(x - T * 0.15, y - T * 0.4); g.lineTo(x + T * 0.15, y - T * 0.4); g.lineTo(x + T * 0.27, y - T * 0.04); g.closePath(); g.fill();
      const w0 = T * 0.27, w1 = T * 0.21, gb = g.createLinearGradient(bx + nx * w0, by + ny * w0, bx - nx * w0, by - ny * w0); gb.addColorStop(0, C[0]); gb.addColorStop(0.22, C[1]); gb.addColorStop(0.38, C[3]); gb.addColorStop(0.55, C[1]); gb.addColorStop(1, C[0]);   // (the barrel: a cast tube, lit along its top)
      g.fillStyle = gb; g.beginPath(); g.moveTo(bx + nx * w0, by + ny * w0); g.lineTo(mx + nx * w1, my + ny * w1); g.lineTo(mx - nx * w1, my - ny * w1); g.lineTo(bx - nx * w0, by - ny * w0); g.closePath(); g.fill();
      g.fillStyle = C[2]; g.beginPath(); g.arc(bx, by, w0 * 1.05, 0, TAU); g.fill(); const gs = g.createRadialGradient(bx - w0 * 0.4, by - w0 * 0.5, 0, bx, by, w0 * 1.05); gs.addColorStop(0, C[3]); gs.addColorStop(0.4, C[1]); gs.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gs; g.beginPath(); g.arc(bx, by, w0 * 1.05, 0, TAU); g.fill();   // (its breech)
      for (const f of [0.28, 0.62, 0.9]) { const qx = lerp(bx, mx, f), qy = lerp(by, my, f), w = lerp(w0, w1, f) * 1.12; g.strokeStyle = C[0]; g.lineWidth = Math.max(1, T * 0.07); g.beginPath(); g.moveTo(qx + nx * w, qy + ny * w); g.lineTo(qx - nx * w, qy - ny * w); g.stroke();
        g.strokeStyle = cr ? 'rgba(255,110,160,.95)' : 'rgba(255,150,80,.85)'; g.lineWidth = Math.max(1, T * 0.025); g.beginPath(); g.moveTo(qx + nx * w * 0.9, qy + ny * w * 0.9); g.lineTo(qx - nx * w * 0.9, qy - ny * w * 0.9); g.stroke(); }   // (its bands, a glowing seam in each)
      g.fillStyle = C[2]; g.beginPath(); g.ellipse(mx, my, w1 * 1.18, w1 * 0.66, ux * 0.5, 0, TAU); g.fill(); g.fillStyle = '#040102'; g.beginPath(); g.ellipse(mx, my, w1 * 0.82, w1 * 0.44, ux * 0.5, 0, TAU); g.fill();
      const gm = g.createRadialGradient(mx, my, 0, mx, my, w1 * 0.8); gm.addColorStop(0, cr ? 'rgba(255,120,150,.9)' : 'rgba(255,160,80,.9)'); gm.addColorStop(1, 'rgba(255,80,60,0)'); g.fillStyle = gm; g.beginPath(); g.ellipse(mx, my, w1 * 0.8, w1 * 0.42, ux * 0.5, 0, TAU); g.fill();   // (the bore, hot)
      g.strokeStyle = 'rgba(255,230,240,.4)'; g.lineWidth = Math.max(1, T * 0.025); g.beginPath(); g.ellipse(mx, my, w1 * 1.18, w1 * 0.66, ux * 0.5, Math.PI * 1.0, Math.PI * 1.7); g.stroke(); } }); }); }
  /* the lava raft: a slab of cooled crust, its plates' seams still glowing (s = 1: drawn at the raft's size) */
  function raftSpr(land) { return dspr('raft|' + land, () => { const PG = GPAL[land], sq = 0.42;
    const H = (gx, gy) => { const r = Math.hypot(gx, gy / 1.0), rn = r + 0.06 * (vn2(Math.atan2(gy, gx) * 2.5, 2, 661) - 0.5) + 0.025 * (vn2(gx * 9, gy * 9, 663) - 0.5); if (rn > 0.95) return -1; const v = vor(gx * 3.4, gy * 3.4, 665), id = VID; HM = 1;
      let h = 0.075 + 0.025 * (hh(id, 0, 667) - 0.5) - 0.04 * Math.pow(ss(0.8, 0.95, rn), 1.5); if (v < 0.09) { h -= 0.02; HM = v < 0.05 ? 5 : 2; } return Math.max(0.005, h); };
    return hfBake({ w: 2.0, h: 0.95, ax: 1.0, ay: 0.52, sq, gy0: -1, gy1: 1, H, PG, land, sn: (gx, gy) => [gx, gy] }); }); }
  /* the frozen chute's platform: a slab of blue ice, its icicles and the chute's mouth (aimed: sixteen ways) */
  function slideSpr(land, q16) { return dspr('slide|' + land + '|' + q16, () => { const PG = GPAL[land], sq = 0.45, ang = q16 / 16 * TAU, ux = Math.cos(ang), uy = Math.sin(ang);
    const H = (gx, gy) => { const r = Math.hypot(gx, gy), rn = r + 0.03 * (vn2(Math.atan2(gy, gx) * 4, 3, 671) - 0.5); if (rn > 0.71) return -1; const v = vor(gx * 3, gy * 3, 673); HM = 4; let h = 0.09 - 0.05 * Math.pow(ss(0.6, 0.71, rn), 1.4) + 0.01 * fb2(gx * 6, gy * 6, 675); if (v < 0.03) h -= 0.012; return h; };
    return hfBake({ w: 2.2, h: 2.0, ax: 1.1, ay: 1.0, sq, gy0: -0.75, gy1: 0.75, H, PG, land, sn: (gx, gy) => [gx, gy], post: (g, x, y, T) => {
      for (let i = 0; i < 7; i++) { const a = Math.PI * (0.08 + 0.84 * i / 6), ix = x + Math.cos(a) * T * 0.66, iy = y + Math.sin(a) * T * 0.29 + T * 0.03, Lc = T * (0.1 + 0.18 * hh(i, 3, 271)), w = T * (0.03 + 0.025 * hh(i, 4, 271)), gi = g.createLinearGradient(0, iy, 0, iy + Lc); gi.addColorStop(0, 'rgba(236,248,255,.95)'); gi.addColorStop(1, 'rgba(160,210,245,.35)'); g.fillStyle = gi; g.beginPath(); g.moveTo(ix - w, iy); g.lineTo(ix + w, iy); g.lineTo(ix + w * 0.15, iy + Lc); g.closePath(); g.fill(); }   // (icicles)
      const mx = x + ux * T * 0.55, my = y + uy * T * 0.25 - T * 0.12, rot = Math.atan2(uy, ux) - Math.PI / 2; g.save(); g.translate(mx, my); g.rotate(rot); const gm = g.createLinearGradient(-T * 0.36, 0, T * 0.36, 0); gm.addColorStop(0, '#5E92BE'); gm.addColorStop(0.35, '#CFEAFF'); gm.addColorStop(0.6, '#9ED0F2'); gm.addColorStop(1, '#3E6E98');
      g.fillStyle = gm; g.beginPath(); g.arc(0, 0, T * 0.36, 0, Math.PI); g.closePath(); g.fill(); g.fillStyle = '#E6F6FF'; g.beginPath(); g.arc(0, 0, T * 0.24, 0, Math.PI); g.closePath(); g.fill(); g.fillStyle = 'rgba(120,170,215,.55)'; g.beginPath(); g.arc(0, T * 0.02, T * 0.16, 0, Math.PI); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = Math.max(1, T * 0.025); g.beginPath(); g.arc(0, 0, T * 0.34, Math.PI * 0.15, Math.PI * 0.6); g.stroke(); g.restore(); } }); }); }
  /* a basalt column of the stepping stones, tall enough for any of them; drawn cut to the height it stands */
  function colSpr(land, r) { return dspr('col|' + land + '|' + r, () => { const PG = GPAL[land], sq = 0.5, Hc = 3.0;
    const H = (gx, gy) => { const a = r * 0.866, d = hexSd(gx, gy, a) + 0.025 * (vn2(gx * 10, gy * 10, 681) - 0.5); if (d > 0) return -1; const v = vor(gx * 2.6, gy * 2.6, 683); HM = 1; let h = Hc - 0.06 * Math.pow(ss(-0.08, 0, d), 1.5) + 0.015 * (hh(VID, 0, 685) - 0.5); if (v < 0.05) { h -= 0.02; HM = 5; } else if (land === 'rime' && fb2(gx * 3, gy * 3, 687) - 0.2 * (gx + gy) > 0.55) HM = 7; return h; };
    return hfBake({ w: r * 2 + 0.2, h: Hc + r * sq * 2 + 0.2, ax: r + 0.1, ay: Hc + r * sq + 0.1, sq, gy0: -r - 0.05, gy1: r + 0.05, H, PG, land, sn: padSn,
      sz: (gx, gy, z, m) => { const jt = Math.abs(((z + 0.13 * hh(Math.floor((gx + 1) * 6), 1, 689)) % 0.62) - 0.31); return jt > 0.3 ? 2 : m === 7 && z < Hc - 0.25 ? 1 : m === 5 ? 1 : m; } }); }); }   // (its sides: horizontal joints every so often)
  const PUF = { cv: undefined }, puffSpr = () => { if (PUF.cv !== undefined) return PUF.cv; PUF.cv = null; if (typeof document === 'undefined') return null; try { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); for (let q = 0; q < 6; q++) { const a = q * 1.05, x = 32 + Math.cos(a) * 9 * (q % 2 ? 1 : 0.6), y = 34 + Math.sin(a) * 7, r = 14 + (q % 3) * 3, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(226,230,236,.45)'); gr.addColorStop(0.6, 'rgba(226,230,236,.17)'); gr.addColorStop(1, 'rgba(226,230,236,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); } PUF.cv = cv; } catch (e) {} return PUF.cv; };   // (a soft puff of steam or smoke, made once)
  function geyserEnd(c, x, y, T, E, dev, X) { const st = dev.st || {}, side = sideOf(E, dev), t = tT(X), mv = still() ? 0 : 1, here = st.at === side, ch = here && st.mode === 'brew' ? clamp(st.charge || 0, 0, 1) : 0, fl = here && st.mode === 'fly' ? 1 : 0, ld = (st.land || 0) * (st.at !== side ? 1 : 0);
    shadowE(c, x, y + T * 0.05, T * 0.92, T * 0.36, 0.35); const rt = T * 0.46, hg = T * 0.3; dput(c, geyserSpr(landOfX(X)), x, y, T);   /* v519 RD: (the cone baked as rock) */
    if (ch > 0.05) { c.globalCompositeOperation = 'lighter'; glowA(c, x, y - T * 0.05, T * 0.9, '255,120,40', 0.3 * ch); c.globalCompositeOperation = 'source-over'; }   // (its gullies run brighter as it builds)
    lavaPool(c, x, y - hg, rt * 0.86, rt * 0.36, t, mv, Math.max(ch, 0.5 * ld));
    if (mv) { const k = (t * 0.25 + E.x * 0.37) % 1; c.globalAlpha = 0.28 * (1 - k) * Math.min(1, k * 5); const sm = puffSpr(); if (sm) c.drawImage(sm, x - T * (0.25 + 0.4 * k) + Math.sin(t + E.y) * T * 0.1, y - hg - T * (0.2 + 1.1 * k) - T * 0.3, T * (0.5 + 0.8 * k), T * (0.45 + 0.7 * k)); c.globalAlpha = 1; }   // (a wisp from the crater, always)
    if (ch > 0 && mv) { c.fillStyle = '#FFC060'; for (let i = 0; i < 6; i++) { const kk = (t * 2.2 + i / 6) % 1, a = i * 1.05 + t, px = x + Math.cos(a) * rt * 0.5, py = y - hg - Math.sin(kk * Math.PI) * T * (0.3 + 0.9 * ch); c.globalAlpha = 0.9 * ch; c.beginPath(); c.arc(px, py, T * 0.05, 0, TAU); c.fill(); } c.globalAlpha = 1; }   // (the pressure building: the pool spits)
    if (ch > 0.78) { c.globalCompositeOperation = 'lighter'; glowA(c, x, y - hg - T * 0.4, T * (0.9 + 0.15 * Math.sin(t * 20)), '255,230,150', 0.45); c.globalCompositeOperation = 'source-over'; }   // (white-hot: the moment)
    if (fl && mv) { c.fillStyle = '#FF9A3C'; for (let i = 0; i < 8; i++) { const kk = (t * 1.6 + i / 8) % 1, sgn = i % 2 ? 1 : -1, px = x + sgn * T * (0.15 + 0.55 * kk), py = y - hg - T * 1.2 * Math.sin(Math.PI * Math.min(1, kk * 1.2)); c.globalAlpha = 1 - kk; c.beginPath(); c.arc(px, py, T * 0.055, 0, TAU); c.fill(); } c.globalAlpha = 1; } }   // (falling spatter after the eruption)
  function steamEnd(c, x, y, T, E, dev, X) { const st = dev.st || {}, side = sideOf(E, dev), t = tT(X), mv = still() ? 0 : 1, here = st.at === side, ch = here && st.mode === 'brew' ? clamp(st.charge || 0, 0, 1) : 0;
    shadowE(c, x, y + T * 0.04, T * 0.8, T * 0.32, 0.35); dput(c, steamSpr(landOfX(X)), x, y, T);   /* v519 RD: (the grate, its ring and its pipe baked as iron) */
    c.globalCompositeOperation = 'lighter'; glowA(c, x, y, T * 0.55, '255,120,50', 0.15 + 0.4 * ch); c.globalCompositeOperation = 'source-over';   // (the heat under the grate)
    const px = x + T * 0.62, py = y - T * 0.08, top = py - T * 1.0;
    { const dy = top + T * 0.34, gd = c.createRadialGradient(px - T * 0.05, dy - T * 0.05, 0, px, dy, T * 0.17); gd.addColorStop(0, '#FFFFFF'); gd.addColorStop(1, '#C8D2DE'); c.fillStyle = '#2A3240'; c.beginPath(); c.arc(px, dy, T * 0.18, 0, TAU); c.fill(); c.fillStyle = gd; c.beginPath(); c.arc(px, dy, T * 0.15, 0, TAU); c.fill();   // (its pressure dial)
      c.strokeStyle = '#E83A2A'; c.lineWidth = Math.max(1, T * 0.025); c.beginPath(); c.arc(px, dy, T * 0.12, -Math.PI * 0.125, Math.PI * 0.25); c.stroke();
      const na = -Math.PI * 0.75 + Math.PI * 1.5 * ch + (mv && ch > 0.6 ? Math.sin(t * 40) * 0.06 : 0); c.strokeStyle = '#1A2030'; c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); c.moveTo(px, dy); c.lineTo(px + Math.sin(na) * T * 0.12, dy - Math.cos(na) * T * 0.12); c.stroke(); }
    c.save(); c.translate(px, top); c.scale(1, 0.45); c.rotate((t * 1.5 + ch * 8 * t) * mv * (ch > 0 ? 1 : 0.1)); c.strokeStyle = '#5A1810'; c.lineWidth = Math.max(2, T * 0.1); c.beginPath(); c.arc(0, 0, T * 0.26, 0, TAU); c.stroke(); c.strokeStyle = '#C8402E'; c.lineWidth = Math.max(1.5, T * 0.065); c.beginPath(); c.arc(0, 0, T * 0.26, 0, TAU); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; c.moveTo(0, 0); c.lineTo(Math.cos(a) * T * 0.26, Math.sin(a) * T * 0.26); } c.stroke(); c.strokeStyle = 'rgba(255,190,170,.6)'; c.lineWidth = Math.max(1, T * 0.022); c.beginPath(); c.arc(0, 0, T * 0.26, Math.PI * 1.1, Math.PI * 1.6); c.stroke(); c.fillStyle = '#3A3E48'; c.beginPath(); c.arc(0, 0, T * 0.06, 0, TAU); c.fill(); c.restore();   // (the valve wheel)
    const sm = puffSpr(); if (mv && sm) for (let j = 0; j < 3; j++) { const k = (t * (0.35 + 0.6 * ch) + j / 3) % 1, r = T * (0.25 + 0.5 * k) * (1 + ch), sx = x + Math.sin(j * 2 + k * 3) * T * 0.2, sy = y - k * T * (0.9 + 1.2 * ch); c.globalAlpha = (0.3 + 0.45 * ch) * (1 - k) * Math.min(1, k * 4); c.drawImage(sm, sx - r, sy - r * 0.85, r * 2, r * 1.7); } c.globalAlpha = 1; }   // (steam)
  function cannonEnd(c, x, y, T, E, dev, X) { const st = dev.st || {}, side = sideOf(E, dev), t = tT(X), mv = still() ? 0 : 1, here = st.at === side, ch = here && st.mode === 'brew' ? clamp(st.charge || 0, 0, 1) : 0, fl = here && st.mode === 'fly' ? 1 : 0, O = otherEnd(E, dev), dx = X.sx(O.x) - x, ux = Math.sign(dx) || 1;
    shadowE(c, x, y + T * 0.05, T * 0.85, T * 0.36, 0.35); dput(c, cannonSpr(landOfX(X), ux), x, y, T);   /* v519 RD: (its foot and its cast barrel baked) */
    const mx = x + ux * T * 0.42, my = y - T * 0.95; c.globalCompositeOperation = 'lighter'; glowA(c, mx, my, T * (0.35 + 0.65 * ch), '255,110,80', 0.25 + 0.55 * ch); if (ch > 0) glowA(c, x, y - T * 0.5, T * 0.7, '255,90,120', 0.25 * ch); c.globalCompositeOperation = 'source-over';
    const sm = puffSpr(); if (fl && mv && sm) for (let j = 0; j < 4; j++) { const k = (t * 0.9 + j / 4) % 1, r = T * (0.25 + 0.45 * k); c.globalAlpha = 0.5 * (1 - k); c.drawImage(sm, mx + ux * k * T * 0.4 - r, my - k * T * 0.9 - r * 0.85, r * 2, r * 1.7); } c.globalAlpha = 1; }   // (smoke after the shot)
  function raft(c, x, y, s, t, mv) { c.fillStyle = 'rgba(40,8,4,.45)'; c.beginPath(); c.ellipse(x, y + s * 0.14, s * 1.05, s * 0.44, 0, 0, TAU); c.fill();   // (a slab of cooled crust riding the lava, its seams still glowing)
    const S = cur(), land = S && S.I && GPAL[S.I.land] && GPAL[S.I.land].lava ? S.I.land : 'ember'; dput(c, raftSpr(land), x, y, s);   /* v519 RD: (baked) */
    c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,200,110,.55)'; c.lineWidth = Math.max(1, s * 0.06); c.beginPath(); c.ellipse(x, y + s * 0.08, s * 0.98, s * 0.42, 0, 0.1, Math.PI - 0.1); c.stroke(); c.globalCompositeOperation = 'source-over'; }   // (the lava's hot lip round it)
  function shoreAt(X, E, dev) { const k = sideOf(E, dev); dev._sh = dev._sh || {}; if (dev._sh[k]) return dev._sh[k]; const O = otherEnd(E, dev), S = cur(X), M = S && S.M, tg = TG(), L = Math.hypot(O.x - E.x, O.y - E.y) || 1, ux = (O.x - E.x) / L, uy = (O.y - E.y) / L; let r = { x: E.x + ux * 0.95, y: E.y + uy * 0.95 };   /* v508 RZ: (where the line to the far jetty first meets the lava: the raft is moored there) */
    if (M && M.G) for (let d = 0.25; d < Math.min(5, L - 0.5); d += 0.25) { const tx = Math.floor(E.x + ux * d), ty = Math.floor(E.y + uy * d); if (tx >= 0 && ty >= 0 && tx < M.MW && ty < M.MH && M.G[ty * M.MW + tx] === tg) { const e = d + 0.55 + (uy > 0.3 ? Math.min(1.4, L - d - 1.5) * uy : 0); r = { x: E.x + ux * e, y: E.y + uy * e }; break; } }
    dev._sh[k] = r; return r; }
  function surfEnd(c, x, y, T, E, dev, X) { const t = tT(X), mv = still() ? 0 : 1, R = ride(cur(X)), side = sideOf(E, dev), away = R && R.dev === dev && R.from === side, O = otherEnd(E, dev), dx = O.x - E.x, dy = O.y - E.y, L = Math.hypot(dx, dy) || 1;
    shadowE(c, x, y + T * 0.04, T * 0.7, T * 0.3, 0.35); dput(c, padSpr(landOfX(X), 'surf'), x, y, T);   /* v519 RD: (the jetty baked as basalt) */
    const bpx = x - dx / L * T * 0.35 + T * 0.3, bpy = y - T * 0.05, gp = c.createLinearGradient(bpx - T * 0.08, 0, bpx + T * 0.08, 0); gp.addColorStop(0, '#6A5244'); gp.addColorStop(0.4, '#3A2A22'); gp.addColorStop(1, '#140C08'); c.fillStyle = gp; c.fillRect(bpx - T * 0.075, bpy - T * 0.55, T * 0.15, T * 0.55); c.fillStyle = '#1A100C'; c.fillRect(bpx - T * 0.09, bpy - T * 0.6, T * 0.18, T * 0.07);   // (the mooring post)
    c.fillStyle = '#FFB347'; c.beginPath(); c.arc(bpx, bpy - T * 0.66, T * 0.07, 0, TAU); c.fill(); c.globalCompositeOperation = 'lighter'; glowA(c, bpx, bpy - T * 0.66, T * 0.3, '255,170,80', 0.4 + (mv ? 0.12 * Math.sin(t * 5 + E.x) : 0)); c.globalCompositeOperation = 'source-over';
    if (!away) { const sh = shoreAt(X, E, dev), rx = X.sx(sh.x), ry = X.sy(sh.y) + (mv ? Math.sin(t * 2 + E.x) * T * 0.03 : 0); raft(c, rx, ry, T * 0.6, t, mv); c.strokeStyle = 'rgba(200,170,130,.6)'; c.lineWidth = Math.max(1, T * 0.025); c.beginPath(); c.moveTo(bpx, bpy - T * 0.5); c.quadraticCurveTo((bpx + rx) / 2, Math.max(bpy, ry) + T * 0.1, rx, ry - T * 0.08); c.stroke(); } }
  function slideEnd(c, x, y, T, E, dev, X) { const t = tT(X), mv = still() ? 0 : 1, O = otherEnd(E, dev), dx = X.sx(O.x) - x, dy = X.sy(O.y) - y, L = Math.hypot(dx, dy) || 1, q16 = ((Math.round(Math.atan2(dy / L, dx / L) / TAU * 16) % 16) + 16) % 16;
    shadowE(c, x, y + T * 0.04, T * 0.72, T * 0.3, 0.35); dput(c, slideSpr(landOfX(X), q16), x, y, T);   /* v519 RD: (the ice, its icicles and the chute's mouth baked) */
    if (mv) { c.fillStyle = '#FFFFFF'; for (let i = 0; i < 4; i++) { const k = Math.max(0, Math.sin(t * 2.2 + i * 1.7)); c.globalAlpha = k * k; const sx = x + (hh(i, 1, 273) - 0.5) * T, sy = y - T * 0.1 + (hh(i, 2, 275) - 0.5) * T * 0.4, s2 = T * 0.05 * k; c.fillRect(sx - s2, sy - 0.5, s2 * 2, 1); c.fillRect(sx - 0.5, sy - s2, 1, s2 * 2); } c.globalAlpha = 1; } }   // (glints)
  function chainEnd(c, x, y, T, E, dev, X) { const t = tT(X), mv = still() ? 0 : 1; shadowE(c, x, y + T * 0.03, T * 0.45, T * 0.18, 0.35); dput(c, padSpr(landOfX(X), 'chain'), x, y, T);   /* v519 RD: (its foot, post and brazier baked) */
    const fk = mv ? Math.sin(t * 13 + E.x) * 0.15 : 0, f2 = mv ? Math.sin(t * 9.3 + E.y * 2) * 0.1 : 0; c.globalCompositeOperation = 'lighter'; glowA(c, x, y - T * 1.05, T * 0.6, '255,130,40', 0.38 + 0.08 * fk); c.fillStyle = 'rgba(255,110,30,.75)'; c.beginPath(); c.moveTo(x - T * 0.2, y - T * 0.92); c.quadraticCurveTo(x - T * 0.2, y - T * (1.25 + fk), x + (fk - f2) * T * 0.25, y - T * (1.5 + fk)); c.quadraticCurveTo(x + T * 0.16, y - T * (1.2 + f2), x + T * 0.2, y - T * 0.92); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,170,60,.85)'; c.beginPath(); c.moveTo(x - T * 0.13, y - T * 0.92); c.quadraticCurveTo(x - T * 0.1, y - T * 1.15, x + fk * T * 0.15, y - T * (1.32 + fk)); c.quadraticCurveTo(x + T * 0.1, y - T * 1.1, x + T * 0.13, y - T * 0.92); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,240,170,.95)'; c.beginPath(); c.moveTo(x - T * 0.06, y - T * 0.93); c.quadraticCurveTo(x - T * 0.04, y - T * 1.08, x, y - T * (1.18 + fk * 0.5)); c.quadraticCurveTo(x + T * 0.05, y - T * 1.04, x + T * 0.06, y - T * 0.93); c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over';
    if (mv && !lowFx()) { c.fillStyle = '#FFC070'; for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3 + E.x * 0.13) % 1; c.globalAlpha = 1 - k; c.fillRect(x + Math.sin(t * 3 + i * 2) * T * 0.15 * k, y - T * (1.2 + 0.9 * k), Math.max(1, T * 0.03), Math.max(1, T * 0.03)); } c.globalAlpha = 1; } }   // (sparks rising off it)
  function stonesEnd(c, x, y, T, E, dev, X) { const st = dev.st || {}, side = sideOf(E, dev), here = st.at === side, ch = here && st.mode === 'charge' ? clamp(st.charge || 0, 0, 1) : 0, ld = (st.land || 0) * (st.at !== side ? 1 : 0);
    shadowE(c, x, y + T * 0.04, T * 0.7, T * 0.3, 0.3); dput(c, padSpr(landOfX(X), 'stones'), x, y, T);   /* v519 RD: (a slab of columnar basalt, its seams glowing, baked) */
    c.globalCompositeOperation = 'lighter'; glowA(c, x, y - T * 0.06, T * 0.8, '255,140,50', 0.1 + 0.4 * Math.max(ch, ld)); c.globalCompositeOperation = 'source-over'; }
  function basalt(c, x, yt, rx, h, k) { const ry = rx * 0.5, yb2 = yt + h;   /* v508 RZ: a hexagonal basalt column standing out of the lava, its top at yt */
    c.globalCompositeOperation = 'lighter'; glowA(c, x, yb2, rx * 1.9, '255,130,40', 0.5); c.globalCompositeOperation = 'source-over';
    const S = cur(), land = S && S.I && GPAL[S.I.land] && GPAL[S.I.land].lava ? S.I.land : 'ember', T = rx / 0.62, rq = 0.62, sp = colSpr(land, rq), HC2 = 3.0;   /* v519 RD: (one column baked, drawn cut to the height it stands) */
    if (sp) { const sc = sp.cv.width / (sp.w * T), top = (sp.ay - HC2 - rq * 0.5) * T, need = Math.min(sp.h * T, (sp.ay - HC2) * T + h + ry * 1.1), sy0 = top * sc; c.drawImage(sp.cv, 0, Math.max(0, sy0), sp.cv.width, Math.max(1, (need - top) * sc), x - sp.ax * T, yt - rq * 0.5 * T, sp.w * T, need - top); }
    const gr = c.createLinearGradient(0, yt, 0, yb2 + ry); gr.addColorStop(0, 'rgba(255,90,30,0)'); gr.addColorStop(0.65, 'rgba(255,90,30,0)'); gr.addColorStop(1, 'rgba(255,110,40,.5)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = gr; c.fillRect(x - rx, yb2 - Math.min(h, T * 0.9), rx * 2, Math.min(h, T * 0.9) + ry); c.globalCompositeOperation = 'source-over';   // (lit from the lava)
    if (k > 0.02) { c.globalCompositeOperation = 'lighter'; glowA(c, x, yt, rx * 2, '255,190,100', 0.6 * k); c.globalCompositeOperation = 'source-over'; }
    c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,210,120,.75)'; c.lineWidth = Math.max(1, rx * 0.07); c.beginPath(); c.ellipse(x, yb2, rx * 1.05, ry * 1.05, 0, 0.05, Math.PI - 0.05); c.stroke(); c.globalCompositeOperation = 'source-over'; }   // (the molten collar where it meets the lava)
  /* (under the pets) the lava raft and the magma bubbles in its way; the geyser's and the steam's column; the cannon's arc and its reticle */
  function calUnder2D(c, X, S, T, R, me, t, mv) { const d = R.dev; if (dsUnder(c, X, S, T, R, me, t, mv)) return; if (XR.under && XR.under(c, X, S, T, R, me, t, mv)) return;   // v509 DS, v521 SR
    if (R.play === 'surf') { const fromA = R.from === 'a', at = (u) => { const U = fromA ? u : 1 - u; return { x: lerp(d.a.x, d.b.x, U), y: lerp(d.a.y, d.b.y, U), z: lerp(d.a.z, d.b.z, U) }; };
      if (R.ph === 'zoom') for (const b of R.bub) { if (b.st || b.u < R.u) continue; const P = scr(X, at(b.u)), pr = clamp(1 - (b.u - R.u) / 0.3, 0, 1), r = T * (0.16 + 0.34 * pr) * (1 + (mv ? 0.08 * Math.sin(t * 12 + b.u * 30) : 0));
        c.globalCompositeOperation = 'lighter'; glowA(c, P[0], P[1], r * 2.2, '255,150,50', 0.35 + 0.3 * pr); c.globalCompositeOperation = 'source-over';
        const gr = c.createRadialGradient(P[0] - r * 0.3, P[1] - r * 0.5, 0, P[0], P[1] - r * 0.2, r); gr.addColorStop(0, '#FFF4C0'); gr.addColorStop(0.4, '#FFA030'); gr.addColorStop(1, '#C8380E'); c.fillStyle = gr; c.beginPath(); c.ellipse(P[0], P[1] - r * 0.25, r, r * 0.75, 0, Math.PI, TAU); c.ellipse(P[0], P[1] - r * 0.25, r, r * 0.3, 0, 0, Math.PI); c.fill();
        if (pr > 0.55) { c.strokeStyle = `rgba(255,240,200,${(0.5 + 0.5 * Math.sin(t * 18)).toFixed(3)})`; c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.ellipse(P[0], P[1], r * 1.5, r * 0.6, 0, 0, TAU); c.stroke(); } }   // (about to burst: hop!)
      if (R.ph === 'enter' || R.ph === 'zoom' || R.ph === 'exit') { let rx, ry; if (R.ph === 'enter') { const P = scr(X, at(0)); rx = P[0]; ry = P[1]; } else if (R.ph === 'exit') { const P = scr(X, at(1)); rx = P[0]; ry = P[1]; } else { const hz = R.hop > 0 ? Math.sin(Math.PI * (1 - R.hop / 0.5)) : 0; rx = X.sx(me.x); ry = X.sy(me.y) - ((me.z || 0) - 0.85 * hz) * T; }
        if (R.ph === 'zoom' && mv) for (let k = 1; k <= 3; k++) { const ang = R.dir + (fromA ? Math.PI : 0), wx = rx + Math.cos(ang) * T * 0.5 * k, wy = ry + Math.sin(ang) * T * 0.25 * k; c.strokeStyle = `rgba(255,200,110,${(0.45 / k).toFixed(3)})`; c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); c.ellipse(wx, wy + T * 0.05, T * (0.3 + 0.15 * k), T * (0.12 + 0.05 * k), 0, 0, TAU); c.stroke(); }   // (its wake)
        raft(c, rx, ry + T * 0.06, T * 0.66, t, mv); } }
    if ((R.play === 'geyser' || R.play === 'steam') && (R.ph === 'rise' || (R.ph === 'fly' && R.u < 0.25))) { const px = X.sx(R.p.x), py = X.sy(R.p.y), top = R.ph === 'rise' ? (me.z || 0) : (R.H0 || 2) * (1 - R.u * 4), h = Math.max(0.2, top) * T, gy = R.play === 'geyser', al = R.ph === 'rise' ? 1 : 1 - R.u * 4;
      const w0 = T * (gy ? 0.46 : 0.36), w1 = T * (gy ? 0.3 : 0.5), gr = c.createLinearGradient(0, py, 0, py - h); if (gy) { gr.addColorStop(0, `rgba(255,236,150,${(0.95 * al).toFixed(3)})`); gr.addColorStop(0.5, `rgba(255,140,40,${(0.9 * al).toFixed(3)})`); gr.addColorStop(1, `rgba(200,50,20,${(0.3 * al).toFixed(3)})`); } else { gr.addColorStop(0, `rgba(250,252,255,${(0.85 * al).toFixed(3)})`); gr.addColorStop(1, `rgba(220,236,250,${(0.1 * al).toFixed(3)})`); }
      const wb = mv ? Math.sin(t * 9) * T * 0.04 : 0; c.fillStyle = gr; c.beginPath(); c.moveTo(px - w0, py); c.quadraticCurveTo(px - w1 + wb, py - h * 0.5, px - w1 - wb, py - h); c.lineTo(px + w1 - wb, py - h); c.quadraticCurveTo(px + w1 + wb, py - h * 0.5, px + w0, py); c.closePath(); c.fill();
      if (mv) { c.fillStyle = gy ? `rgba(255,170,60,${al.toFixed(3)})` : `rgba(240,248,255,${(0.6 * al).toFixed(3)})`; for (let i = 0; i < 8; i++) { const k = (t * 1.8 + i / 8) % 1, sg = i % 2 ? 1 : -1; c.beginPath(); c.arc(px + sg * (w1 + T * 0.5 * k), py - h + k * k * h * 0.6, T * (gy ? 0.05 : 0.09), 0, TAU); c.fill(); } } }   // (spray off the top)
    }
  /* (over the pets) the pressure gauge over the pet in the vent or on the valve; the frost rings round the chute */
  function calOver2D(c, X, S, T, R, me, t, mv) { const d = R.dev; if (XR.over) try { XR.over(c, X, S, T, R, me, t, mv); } catch (e) {}
    if (R.play === 'cannon' && R.ph === 'brew') { const p = R.p, q = R.q, H = R.H1 || 4; c.fillStyle = 'rgba(255,170,200,.75)'; for (let k = 1; k < 12; k++) { const u = k / 12, P = scr(X, { x: lerp(p.x, q.x, u), y: lerp(p.y, q.y, u), z: H * 4 * u * (1 - u) }); c.beginPath(); c.arc(P[0], P[1], Math.max(1, T * 0.05), 0, TAU); c.fill(); }   // (the shot's arc)
      const C = scr(X, { x: q.x, y: q.y, z: 0 }), hot = R.hot, rr = T * 0.8, mx = C[0] + R.aim * rr; c.strokeStyle = hot ? 'rgba(255,255,255,.95)' : 'rgba(255,110,140,.8)'; c.lineWidth = Math.max(1.5, T * 0.06); c.beginPath(); c.ellipse(C[0], C[1], rr, rr * 0.42, 0, 0, TAU); c.stroke();
      c.fillStyle = hot ? 'rgba(255,240,220,.45)' : 'rgba(255,90,120,.22)'; c.beginPath(); c.ellipse(C[0], C[1], rr * 0.32, rr * 0.2, 0, 0, TAU); c.fill(); c.strokeStyle = hot ? '#FFFFFF' : '#FF5A6A'; c.lineWidth = Math.max(1.5, T * 0.07); c.beginPath(); c.moveTo(mx - T * 0.18, C[1]); c.lineTo(mx + T * 0.18, C[1]); c.moveTo(mx, C[1] - T * 0.14); c.lineTo(mx, C[1] + T * 0.14); c.stroke();
      if (hot) { c.globalCompositeOperation = 'lighter'; glowA(c, C[0], C[1], rr * 1.2, '255,200,220', 0.35); c.globalCompositeOperation = 'source-over'; } }
    if ((R.play === 'geyser' || R.play === 'steam') && R.ph === 'brew') { const cx = X.sx(me.x), cy = X.sy(me.y) - ((me.z || 0) + petH(me) + 0.7) * T, rr = T * 0.72, a0 = Math.PI * 1.1, a1 = Math.PI * 1.9, hz = R.play === 'geyser' ? 0.78 : 0.75, pw = clamp(R.pw || 0, 0, 1), A = f => a0 + (a1 - a0) * f;
      c.lineCap = 'round'; c.strokeStyle = 'rgba(20,10,8,.8)'; c.lineWidth = T * 0.26; c.beginPath(); c.arc(cx, cy + rr, rr, a0, a1); c.stroke();
      c.strokeStyle = R.hot ? '#FFFFFF' : 'rgba(255,230,170,.6)'; c.lineWidth = T * 0.16; c.beginPath(); c.arc(cx, cy + rr, rr, A(hz), a1); c.stroke();   // (the sweet spot)
      c.strokeStyle = DGAUGE[d.g] || (R.play === 'geyser' ? '#FF8A3C' : '#9FD8FF'); c.lineWidth = T * 0.12; c.beginPath(); c.arc(cx, cy + rr, rr, a0, A(Math.max(0.02, pw))); c.stroke();
      const na = A(pw); c.fillStyle = R.hot ? '#FFFFFF' : '#FFE0B0'; c.beginPath(); c.arc(cx + Math.cos(na) * rr, cy + rr + Math.sin(na) * rr, T * 0.09 * (R.hot ? 1.4 : 1), 0, TAU); c.fill();
      if (R.hot) { c.globalCompositeOperation = 'lighter'; glowA(c, cx, cy + rr * 0.3, rr * 1.6, R.play === 'geyser' ? '255,200,120' : '200,236,255', 0.35 + 0.15 * Math.sin(t * 25)); c.globalCompositeOperation = 'source-over'; } }
    if (R.play === 'slide' && (R.ph === 'zoom' || R.ph === 'enter')) { const fromA = R.from === 'a', XRC = XR.ring[d.g], RC2 = XRC ? XRC[0] : d.g === 'wyrm' ? '150,255,140' : d.g === 'tumble' ? '255,214,160' : '220,245,255', RC1 = XRC ? XRC[1] : d.g === 'wyrm' ? 'rgba(124,255,106,.85)' : d.g === 'tumble' ? 'rgba(240,190,130,.85)' : 'rgba(190,236,255,.85)'; for (const r of R.rings) { if (r.st) continue; const U = fromA ? r.u : 1 - r.u, P = scr(X, zoomPt(d, U)), on = Math.abs(r.u - R.u) < 0.075 && R.ph === 'zoom', cx = P[0], cy = P[1] - T * 0.4, sp = mv ? t * 3 + r.u * 9 : 0;
      if (on) { c.globalCompositeOperation = 'lighter'; glowA(c, cx, cy, T * 0.9, RC2, 0.55); c.globalCompositeOperation = 'source-over'; }
      c.strokeStyle = on ? '#FFFFFF' : RC1; c.lineWidth = Math.max(1.5, T * (on ? 0.09 : 0.06)); c.beginPath(); c.ellipse(cx, cy, T * 0.3, T * 0.5, 0, 0, TAU); c.stroke();
      c.fillStyle = `rgba(${RC2},.9)`; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + sp; c.beginPath(); c.arc(cx + Math.cos(a) * T * 0.3, cy + Math.sin(a) * T * 0.5, Math.max(1, T * 0.035), 0, TAU); c.fill(); } } } }   // (frost crystals round each ring)
  /* ---- v509 DS: Rift 3's thirteen rides drawn. The Buried Road: the sandworm (a thumper post, a churning pit, a river of sand between
     the islands, the worm breaching under the pet with bone spikes to hop), the rib catapult, the fang swing and the tooth stones. The
     Rust Flats: the tumbleweed gust, the prism cannon, the dust devil and the hoodoo hops. The Barrows of the Risen: the bone wyrm's
     spine track, the grave hand, the coffin on its soul stream, the soul lantern swing and the floating spine steps ---- */
  const BONE = '#E6DCC2', BONE_D = '#8A7C62';
  function boneSeg(c, x1, y1, x2, y2, w, col) { c.lineCap = 'round'; c.strokeStyle = 'rgba(20,14,10,.55)'; c.lineWidth = w * 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.strokeStyle = col || BONE; c.lineWidth = w; c.stroke();
    const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a) * w * 0.45, ny = Math.cos(a) * w * 0.45; c.fillStyle = col || BONE; for (const [px, py] of [[x1, y1], [x2, y2]]) for (const o of [-1, 1]) { c.beginPath(); c.arc(px + nx * o, py + ny * o, w * 0.62, 0, TAU); c.fill(); } }
  function sandPit(c, x, y, rx, ry, t, mv, k, dark, lite) { const gr = c.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, dark); gr.addColorStop(0.6, lite); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.beginPath(); c.ellipse(x, y, rx * 1.15, ry * 1.15, 0, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.clip(); c.lineCap = 'round'; for (let a = 0; a < 3; a++) { c.strokeStyle = `rgba(255,228,180,${(0.4 - 0.1 * a).toFixed(3)})`; c.lineWidth = Math.max(1, rx * 0.06); c.beginPath(); for (let q = 0; q <= 14; q++) { const u = q / 14, ang = a * TAU / 3 - t * (1 + 3 * k) * mv + u * 4, r = (1 - u) * 0.95 + 0.05; if (q) c.lineTo(x + Math.cos(ang) * rx * r, y + Math.sin(ang) * ry * r); else c.moveTo(x + Math.cos(ang) * rx * r, y + Math.sin(ang) * ry * r); } c.stroke(); } c.restore(); }
  function wormEnd(c, x, y, T, E, dev, X) { const t = tT(X), mv = still() ? 0 : 1, R = ride(cur(X)), side = sideOf(E, dev), away = R && R.dev === dev && R.from === side, sh = shoreAt(X, E, dev), rx = X.sx(sh.x), ry = X.sy(sh.y);
    if (!away) { sandPit(c, rx, ry, T * 0.62, T * 0.3, t, mv, 0.3, '#2A1810', 'rgba(200,140,80,.75)'); const k = mv ? Math.max(0, Math.sin(t * 1.3 + E.x)) : 0; if (k > 0.6) { c.fillStyle = '#C8A070'; for (let q = 0; q < 5; q++) { const a = q * 1.26 + t, h = (k - 0.6) * 2.5; c.beginPath(); c.moveTo(rx + Math.cos(a) * T * 0.2 - T * 0.04, ry); c.lineTo(rx + Math.cos(a) * T * 0.24, ry - T * 0.3 * h); c.lineTo(rx + Math.cos(a) * T * 0.2 + T * 0.04, ry); c.fill(); } } }   // (the worm's teeth showing in the pit now and then)
    shadowE(c, x, y + T * 0.04, T * 0.62, T * 0.26, 0.3); c.fillStyle = '#B07A46'; c.beginPath(); c.ellipse(x, y, T * 0.56, T * 0.24, 0, 0, TAU); c.fill();
    const bob = mv ? Math.pow(Math.max(0, Math.sin(t * 3.2 + E.y)), 10) : 0, px = x + T * 0.05, top = y - T * 0.95 - bob * T * 0.16;   // (the thumper: a stake with an iron drum that knocks on the sand to call the worm)
    c.fillStyle = '#4A3020'; c.fillRect(px - T * 0.07, top, T * 0.14, y - top); c.fillStyle = 'rgba(255,220,170,.35)'; c.fillRect(px - T * 0.05, top, T * 0.03, y - top);
    c.fillStyle = '#5A5048'; c.fillRect(px - T * 0.17, top + T * 0.12, T * 0.34, T * 0.28); c.fillStyle = '#8A7C70'; c.fillRect(px - T * 0.17, top + T * 0.12, T * 0.34, T * 0.06); c.fillStyle = '#E8A33A'; c.fillRect(px - T * 0.17, top + T * 0.3, T * 0.34, T * 0.04);
    if (mv) { const k = (t * 3.2 + E.y) / TAU % 1; c.strokeStyle = `rgba(255,220,160,${(0.6 * (1 - k)).toFixed(3)})`; c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); c.ellipse(x, y, T * (0.3 + 0.6 * k), T * (0.13 + 0.26 * k), 0, 0, TAU); c.stroke(); } }   // (each knock's ring in the sand)
  function sarco(c, x, y, s, t, mv, lid) { c.globalCompositeOperation = 'lighter'; glowA(c, x, y + s * 0.1, s * 1.4, '110,255,150', 0.35); c.globalCompositeOperation = 'source-over';   // (a stone coffin riding the soul stream)
    const V = [[-0.95, 0.02], [-0.62, -0.34], [0.72, -0.28], [0.98, 0.0], [0.72, 0.26], [-0.62, 0.32]], path = (dy, k) => { c.beginPath(); V.forEach(([a, b], q) => { const px = x + a * s * k, py = y + dy + b * s * 0.5 * k; if (q) c.lineTo(px, py); else c.moveTo(px, py); }); c.closePath(); };
    path(s * 0.12, 1); c.fillStyle = '#1E2230'; c.fill(); path(0, 1); c.fillStyle = '#4A4E5E'; c.fill(); c.strokeStyle = 'rgba(190,210,230,.5)'; c.lineWidth = Math.max(1, s * 0.04); c.stroke(); path(-s * 0.03, 0.78); c.fillStyle = '#5E6274'; c.fill();
    c.strokeStyle = `rgba(124,255,106,${(0.55 + 0.25 * (mv ? Math.sin(t * 4) : 0)).toFixed(3)})`; c.lineWidth = Math.max(1, s * 0.06); c.beginPath(); c.moveTo(x - s * 0.5, y - s * 0.03); c.lineTo(x + s * 0.55, y - s * 0.03); c.moveTo(x - s * 0.15, y - s * 0.17); c.lineTo(x - s * 0.15, y + s * 0.11); c.stroke(); }
  function coffinEnd(c, x, y, T, E, dev, X) { const t = tT(X), mv = still() ? 0 : 1, R = ride(cur(X)), side = sideOf(E, dev), away = R && R.dev === dev && R.from === side;
    shadowE(c, x, y + T * 0.04, T * 0.7, T * 0.3, 0.35); c.fillStyle = '#141826'; c.beginPath(); c.ellipse(x, y + T * 0.05, T * 0.66, T * 0.3, 0, 0, TAU); c.fill(); c.fillStyle = '#2E3448'; c.beginPath(); c.ellipse(x, y, T * 0.6, T * 0.26, 0, 0, TAU); c.fill();
    for (const s2 of [-1, 1]) { const lx = x + s2 * T * 0.46, ly = y - T * 0.04; c.fillStyle = '#1A1C24'; c.fillRect(lx - T * 0.04, ly - T * 0.7, T * 0.08, T * 0.7); c.fillStyle = '#2A2E38'; c.fillRect(lx - T * 0.1, ly - T * 0.82, T * 0.2, T * 0.14);   // (the dock's soul lanterns)
      const fk = 0.8 + 0.2 * (mv ? Math.sin(t * 5 + s2 * 2) : 0); c.globalCompositeOperation = 'lighter'; glowA(c, lx, ly - T * 0.75, T * 0.5 * fk, '124,255,106', 0.5); c.fillStyle = 'rgba(200,255,190,.95)'; c.beginPath(); c.arc(lx, ly - T * 0.75, T * 0.05, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; }
    if (!away) { const sh = shoreAt(X, E, dev), rx = X.sx(sh.x), ry = X.sy(sh.y) + (mv ? Math.sin(t * 1.6 + E.x) * T * 0.04 : 0) - T * 0.08; sarco(c, rx, ry, T * 0.62, t, mv); } }
  function ribEnd(c, x, y, T, E, dev, X) { const st = dev.st || {}, side = sideOf(E, dev), t = tT(X), here = st.at === side, ch = here && st.mode === 'brew' ? clamp(st.charge || 0, 0, 1) : 0, fl = here && st.mode === 'fly' ? 1 : 0;   // (a fossil rib, bent back like a catapult's arm, in a mound of sand)
    shadowE(c, x, y + T * 0.04, T * 0.8, T * 0.32, 0.3); c.fillStyle = '#B88A56'; c.beginPath(); c.ellipse(x, y, T * 0.74, T * 0.3, 0, 0, TAU); c.fill(); c.fillStyle = '#D8A86C'; c.beginPath(); c.ellipse(x - T * 0.1, y - T * 0.04, T * 0.5, T * 0.18, 0, 0, TAU); c.fill();
    const bend = fl ? -0.3 : ch * 0.9, bx = x - T * 0.25, by = y - T * 0.05, tx = bx + T * (0.55 - 0.6 * bend), ty = by - T * (1.25 - 0.45 * bend), cx = bx + T * (0.9 - 0.3 * bend), cy = by - T * 0.6;
    c.lineCap = 'round'; c.strokeStyle = 'rgba(30,20,12,.6)'; c.lineWidth = T * 0.22; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(cx, cy, tx, ty); c.stroke(); c.strokeStyle = BONE; c.lineWidth = T * 0.15; c.stroke(); c.strokeStyle = 'rgba(255,255,240,.5)'; c.lineWidth = T * 0.04; c.stroke();
    c.fillStyle = '#5A3A22'; c.beginPath(); c.ellipse(tx, ty, T * 0.2, T * 0.1, -0.4, 0, TAU); c.fill(); c.strokeStyle = '#E8B060'; c.lineWidth = Math.max(1, T * 0.03); c.stroke();   // (its sling)
    if (ch > 0.78) { c.globalCompositeOperation = 'lighter'; glowA(c, tx, ty, T * 0.7, '255,230,170', 0.4); c.globalCompositeOperation = 'source-over'; } }
  function handEnd(c, x, y, T, E, dev, X) { const st = dev.st || {}, side = sideOf(E, dev), t = tT(X), mv = still() ? 0 : 1, here = st.at === side, ch = here && st.mode === 'brew' ? clamp(st.charge || 0, 0, 1) : 0;   // (a grave mound, a cracked headstone, bony fingers clawing up out of the earth)
    shadowE(c, x, y + T * 0.04, T * 0.75, T * 0.3, 0.32); c.fillStyle = '#3A3E52'; c.beginPath(); c.ellipse(x, y, T * 0.7, T * 0.3, 0, 0, TAU); c.fill(); c.fillStyle = '#4C5268'; c.beginPath(); c.ellipse(x, y - T * 0.05, T * 0.55, T * 0.2, 0, Math.PI, TAU); c.fill();
    const hx = x + T * 0.46, hy = y - T * 0.08; c.fillStyle = '#5A6074'; c.beginPath(); c.moveTo(hx - T * 0.16, hy); c.lineTo(hx - T * 0.16, hy - T * 0.5); c.quadraticCurveTo(hx, hy - T * 0.68, hx + T * 0.16, hy - T * 0.5); c.lineTo(hx + T * 0.16, hy); c.closePath(); c.fill(); c.strokeStyle = 'rgba(20,24,34,.8)'; c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); c.moveTo(hx - T * 0.04, hy - T * 0.55); c.lineTo(hx + T * 0.02, hy - T * 0.35); c.lineTo(hx - T * 0.03, hy - T * 0.2); c.stroke();
    c.globalCompositeOperation = 'lighter'; glowA(c, x, y - T * 0.1, T * (0.6 + 0.4 * ch), '124,255,106', 0.2 + 0.4 * ch); c.globalCompositeOperation = 'source-over';
    const up = T * (0.18 + 0.32 * ch) + (mv ? Math.sin(t * 3 + E.x) * T * 0.03 : 0); for (let f = 0; f < 5; f++) { const fx = x - T * 0.24 + f * T * 0.11, crl = 0.35 + 0.25 * Math.sin(f * 2.1); boneSeg(c, fx, y - T * 0.02, fx + (f - 2) * T * 0.04, y - up * (f === 0 ? 0.6 : 1), Math.max(1.2, T * 0.045)); boneSeg(c, fx + (f - 2) * T * 0.04, y - up * (f === 0 ? 0.6 : 1), fx + (f - 2) * T * 0.04 + T * 0.06 * crl, y - up * (f === 0 ? 0.6 : 1) - T * 0.1, Math.max(1, T * 0.035)); } }
  function stoneEnd(kind) { return function (c, x, y, T, E, dev, X) { const st = dev.st || {}, side = sideOf(E, dev), here = st.at === side, ch = here && st.mode === 'charge' ? clamp(st.charge || 0, 0, 1) : 0, ld = (st.land || 0) * (st.at !== side ? 1 : 0), k = Math.max(ch, ld);
    shadowE(c, x, y + T * 0.04, T * 0.66, T * 0.28, 0.3);
    if (kind === 'tooth') { c.fillStyle = '#7A3E2A'; c.beginPath(); c.ellipse(x, y + T * 0.04, T * 0.62, T * 0.28, 0, 0, TAU); c.fill(); for (let q = 0; q < 7; q++) { const a = Math.PI * (0.05 + 0.9 * q / 6), tx = x + Math.cos(a) * T * 0.5, ty = y + Math.sin(a) * T * 0.2, h = T * (0.16 + 0.08 * (q % 2)); c.fillStyle = BONE; c.beginPath(); c.moveTo(tx - T * 0.06, ty); c.lineTo(tx, ty - h); c.lineTo(tx + T * 0.06, ty); c.closePath(); c.fill(); } c.fillStyle = '#E8D6B0'; c.beginPath(); c.ellipse(x, y - T * 0.02, T * 0.38, T * 0.15, 0, 0, TAU); c.fill(); }   // (an old jawbone in the sand)
    else if (kind === 'hoodoo') { hexP(c, x, y + T * 0.06, T * 0.64, T * 0.3); c.fillStyle = '#5A1E10'; c.fill(); hexP(c, x, y, T * 0.6, T * 0.27); const gr = c.createLinearGradient(x - T * 0.6, 0, x + T * 0.6, 0); gr.addColorStop(0, '#D8804E'); gr.addColorStop(1, '#8E3A22'); c.fillStyle = gr; c.fill(); c.strokeStyle = 'rgba(255,220,180,.35)'; c.lineWidth = Math.max(1, T * 0.03); c.stroke(); }   // (a slab of red rock)
    else { c.fillStyle = '#1E2436'; c.beginPath(); c.ellipse(x, y + T * 0.04, T * 0.6, T * 0.27, 0, 0, TAU); c.fill(); boneSeg(c, x - T * 0.32, y - T * 0.02, x + T * 0.32, y - T * 0.02, Math.max(1.5, T * 0.09), '#D8DCE4'); for (const s2 of [-0.18, 0.18]) boneSeg(c, x + s2 * T, y - T * 0.14, x + s2 * T * 1.3, y + T * 0.1, Math.max(1, T * 0.05), '#C8CCD6'); }   // (a slab with a vertebra set in it)
    const col = kind === 'tooth' ? '255,220,160' : kind === 'hoodoo' ? '255,138,90' : '124,255,106'; c.globalCompositeOperation = 'lighter'; glowA(c, x, y, T * 0.8, col, 0.12 + 0.4 * k); c.globalCompositeOperation = 'source-over'; }; }
  function fangEnd(c, x, y, T, E, dev, X) { const t = tT(X), mv = still() ? 0 : 1; shadowE(c, x, y + T * 0.03, T * 0.45, T * 0.18, 0.3);   // (a bone post crowned with a cyan crystal)
    c.fillStyle = '#C8A070'; c.beginPath(); c.ellipse(x, y, T * 0.4, T * 0.17, 0, 0, TAU); c.fill(); boneSeg(c, x, y - T * 0.05, x, y - T * 0.8, Math.max(2, T * 0.14));
    const cy = y - T * 0.98, gl = 0.4 + 0.2 * (mv ? Math.sin(t * 3 + E.x) : 0); c.globalCompositeOperation = 'lighter'; glowA(c, x, cy, T * 0.55, '98,191,201', gl); c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#62BFC9'; c.beginPath(); c.moveTo(x, cy - T * 0.26); c.lineTo(x + T * 0.12, cy); c.lineTo(x, cy + T * 0.14); c.lineTo(x - T * 0.12, cy); c.closePath(); c.fill(); c.fillStyle = 'rgba(230,255,255,.8)'; c.beginPath(); c.moveTo(x, cy - T * 0.26); c.lineTo(x + T * 0.04, cy); c.lineTo(x - T * 0.06, cy - T * 0.02); c.closePath(); c.fill(); }
  function soulEnd(c, x, y, T, E, dev, X) { const t = tT(X), mv = still() ? 0 : 1; shadowE(c, x, y + T * 0.03, T * 0.45, T * 0.18, 0.35);   // (a gibbet with a soul lantern swinging from it)
    c.fillStyle = '#20242E'; c.beginPath(); c.ellipse(x, y, T * 0.4, T * 0.17, 0, 0, TAU); c.fill(); c.fillStyle = '#2E2620'; c.fillRect(x - T * 0.06, y - T * 1.05, T * 0.12, T * 1.05); c.fillRect(x - T * 0.06, y - T * 1.05, T * 0.42, T * 0.09);
    const sw = mv ? Math.sin(t * 1.8 + E.x) * 0.25 : 0, lx = x + T * 0.3 + Math.sin(sw) * T * 0.3, ly = y - T * 0.96 + T * 0.3; c.strokeStyle = '#6A7080'; c.lineWidth = Math.max(1, T * 0.025); c.beginPath(); c.moveTo(x + T * 0.3, y - T * 0.96); c.lineTo(lx, ly); c.stroke();
    c.globalCompositeOperation = 'lighter'; glowA(c, lx, ly + T * 0.1, T * 0.5, '124,255,106', 0.5); c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#3A3E48'; c.lineWidth = Math.max(1, T * 0.03); c.strokeRect(lx - T * 0.08, ly, T * 0.16, T * 0.2); c.fillStyle = 'rgba(190,255,180,.9)'; c.beginPath(); c.arc(lx, ly + T * 0.1, T * 0.05, 0, TAU); c.fill(); }
  function tumbleEnd(c, x, y, T, E, dev, X) { const t = tT(X), mv = still() ? 0 : 1, R = ride(cur(X)), side = sideOf(E, dev), away = R && R.dev === dev && R.from === side;   // (a patch of wind-scoured clay where the gusts gather, a tumbleweed waiting)
    shadowE(c, x, y + T * 0.04, T * 0.66, T * 0.28, 0.25); c.fillStyle = '#B86A3E'; c.beginPath(); c.ellipse(x, y, T * 0.62, T * 0.27, 0, 0, TAU); c.fill(); c.lineCap = 'round';
    for (let k = 0; k < 3; k++) { const a0 = -t * (2 + k) * mv + k * 2; c.strokeStyle = `rgba(255,220,170,${(0.55 - 0.12 * k).toFixed(3)})`; c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); c.ellipse(x, y - T * 0.02, T * (0.25 + 0.14 * k), T * (0.1 + 0.06 * k), 0, a0, a0 + 2.2); c.stroke(); }
    if (!away) tumbleweed(c, x + T * 0.05, y - T * 0.28, T * 0.3, t * mv * 0.5); }
  function tumbleweed(c, x, y, r, a) { c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = 'rgba(40,20,10,.45)'; c.lineWidth = Math.max(1, r * 0.16); c.beginPath(); c.arc(0, r * 0.15, r, 0, TAU); c.stroke(); c.lineCap = 'round';
    for (let q = 0; q < 14; q++) { const a1 = q * 2.4, a2 = a1 + 1.7 + 0.6 * Math.sin(q); c.strokeStyle = q % 3 ? '#C8955A' : '#8A5A32'; c.lineWidth = Math.max(1, r * 0.08); c.beginPath(); c.moveTo(Math.cos(a1) * r, Math.sin(a1) * r); c.quadraticCurveTo(Math.cos(a1 + 0.9) * r * 0.2, Math.sin(a1 + 0.9) * r * 0.2, Math.cos(a2) * r, Math.sin(a2) * r); c.stroke(); } c.restore(); }
  function wyrmEnd(c, x, y, T, E, dev, X) { const t = tT(X), mv = still() ? 0 : 1, O = otherEnd(E, dev), dx = X.sx(O.x) - x, dy = X.sy(O.y) - y, ang = Math.atan2(dy, dx);   // (the bone wyrm's skull, its jaws open toward the spine track, soulfire in its eyes)
    shadowE(c, x, y + T * 0.04, T * 0.7, T * 0.3, 0.32); c.fillStyle = '#1E2436'; c.beginPath(); c.ellipse(x, y + T * 0.04, T * 0.62, T * 0.27, 0, 0, TAU); c.fill();
    c.save(); c.translate(x, y - T * 0.1); c.scale(1, 0.62); c.rotate(ang); const s = T * 0.55;
    c.fillStyle = '#B8BCC8'; c.beginPath(); c.moveTo(-s * 0.9, -s * 0.45); c.quadraticCurveTo(-s * 0.2, -s * 0.75, s * 0.45, -s * 0.32); c.lineTo(s * 0.95, -s * 0.12); c.lineTo(s * 0.45, -s * 0.05); c.lineTo(s * 0.45, s * 0.05); c.lineTo(s * 0.95, s * 0.12); c.lineTo(s * 0.45, s * 0.32); c.quadraticCurveTo(-s * 0.2, s * 0.75, -s * 0.9, s * 0.45); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(30,34,48,.7)'; c.lineWidth = Math.max(1, s * 0.05); c.stroke(); c.fillStyle = '#0E1018'; for (const o of [-1, 1]) { c.beginPath(); c.ellipse(-s * 0.1, o * s * 0.3, s * 0.16, s * 0.11, 0, 0, TAU); c.fill(); }
    c.fillStyle = BONE; for (let q = 0; q < 4; q++) for (const o of [-1, 1]) { const px = s * (0.5 + q * 0.12); c.beginPath(); c.moveTo(px, o * s * (0.25 - q * 0.04)); c.lineTo(px + s * 0.05, o * s * 0.08); c.lineTo(px + s * 0.1, o * s * (0.24 - q * 0.04)); c.fill(); }
    const fk = 0.8 + 0.2 * (mv ? Math.sin(t * 6) : 0); c.globalCompositeOperation = 'lighter'; for (const o of [-1, 1]) glowA(c, -s * 0.1, o * s * 0.3, s * 0.35 * fk, '124,255,106', 0.7); c.globalCompositeOperation = 'source-over'; c.restore(); }
  function devilEnd(c, x, y, T, E, dev, X) { const st = dev.st || {}, side = sideOf(E, dev), t = tT(X), mv = still() ? 0 : 1, here = st.at === side, ch = here && st.mode === 'brew' ? clamp(st.charge || 0, 0, 1) : 0;   // (a ring of standing stones where a dust devil spins up)
    shadowE(c, x, y + T * 0.04, T * 0.74, T * 0.3, 0.28); c.fillStyle = '#A85A32'; c.beginPath(); c.ellipse(x, y, T * 0.66, T * 0.28, 0, 0, TAU); c.fill();
    for (let q = 0; q < 6; q++) { const a = q / 6 * TAU + 0.3, sx = x + Math.cos(a) * T * 0.6, sy = y + Math.sin(a) * T * 0.25; if (Math.sin(a) < -0.2) { c.fillStyle = '#6A2A16'; c.fillRect(sx - T * 0.06, sy - T * 0.3, T * 0.12, T * 0.3); c.fillStyle = '#C86A3A'; c.fillRect(sx - T * 0.06, sy - T * 0.34, T * 0.12, T * 0.06); } }
    sandPit(c, x, y, T * 0.5, T * 0.21, t, mv, 0.5 + 2 * ch, '#5A2412', 'rgba(220,150,90,.7)');
    if (mv) for (let j = 0; j < 3; j++) { const k = (t * (0.4 + 0.8 * ch) + j / 3) % 1; glowA(c, x + Math.sin(t * 5 + j * 2) * T * 0.15 * (1 + k), y - k * T * (0.6 + 1.2 * ch), T * (0.15 + 0.35 * k), '230,170,110', (0.25 + 0.3 * ch) * (1 - k)); }
    for (let q = 0; q < 6; q++) { const a = q / 6 * TAU + 0.3, sx = x + Math.cos(a) * T * 0.6, sy = y + Math.sin(a) * T * 0.25; if (Math.sin(a) >= -0.2) { c.fillStyle = '#6A2A16'; c.fillRect(sx - T * 0.06, sy - T * 0.3, T * 0.12, T * 0.3); c.fillStyle = '#C86A3A'; c.fillRect(sx - T * 0.06, sy - T * 0.34, T * 0.12, T * 0.06); } } }
  function prismEnd(c, x, y, T, E, dev, X) { cannonEnd(c, x, y, T, E, dev, X); for (let q = 0; q < 5; q++) { const a = Math.PI * (0.15 + 0.7 * q / 4), px = x + Math.cos(a) * T * 0.7, py = y + Math.sin(a) * T * 0.3, h = T * (0.22 + 0.14 * hh(q, 1, 291)), w = T * 0.06;   // (pink crystals round the cannon's base)
    const gr = c.createLinearGradient(px, py, px, py - h); gr.addColorStop(0, '#6A1040'); gr.addColorStop(0.6, '#FF5FC4'); gr.addColorStop(1, '#FFD8F0'); c.fillStyle = gr; c.beginPath(); c.moveTo(px - w, py); c.lineTo(px - w * 0.5, py - h * 0.8); c.lineTo(px, py - h); c.lineTo(px + w * 0.5, py - h * 0.8); c.lineTo(px + w, py); c.closePath(); c.fill(); } }
  /* the desert rides' tracks: the river of sand the worm swims, the soul stream under the coffin, the gust's dust channel, the wyrm's spine */
  const DTRK = {
    worm(c, X, d, T, t, mv) { river(c, X, d, T, t, mv, ['#6A3E1C', '#B07840', '#E2B47A'], '255,232,190', '226,176,112', 1.1); wormBurrow(c, X, d, T, t, mv); },
    coffin(c, X, d, T, t, mv) { river(c, X, d, T, t, mv, ['#081A14', '#17503A', '#3CB078'], '170,255,190', '110,230,140', 0.85, true); },
    tumble(c, X, d, T, t, mv) { const n = Math.max(10, Math.round(d.len * 3)); c.lineCap = 'round';
      for (const [o, a] of [[-0.18, 0.28], [0.18, 0.28], [0, 0.18]]) { c.strokeStyle = `rgba(232,170,110,${a})`; c.lineWidth = Math.max(1, T * (o ? 0.05 : 0.4)); c.beginPath(); for (let i = 0; i <= n; i++) { const p = scr(X, zoomPt(d, i / n)); const yy = p[1] + T * 0.06 + o * T + Math.sin(i * 0.9 + t * 2 * mv) * T * 0.04; if (i) c.lineTo(p[0], yy); else c.moveTo(p[0], yy); } c.stroke(); }
      if (mv) { c.strokeStyle = 'rgba(255,226,186,.8)'; c.lineWidth = Math.max(1, T * 0.04); for (let k = 0; k < 4; k++) { const u = (t * 0.55 + k / 4) % 1, a = scr(X, zoomPt(d, u)), b = scr(X, zoomPt(d, Math.min(1, u + 0.05))); c.beginPath(); c.moveTo(a[0], a[1] + T * (0.06 + 0.12 * Math.sin(k * 2))); c.lineTo(b[0], b[1] + T * (0.06 + 0.12 * Math.sin(k * 2))); c.stroke(); } } },
    /* (v514 TW) the bone wyrm's spine, drawn real (the user: the white pads on stalks "need to look more realistic"): a floating spinal
       column seen from above like a great fish skeleton, its vertebrae shrinking toward the tail, each a shaded bone barrel with its
       spinous ridge, pale discs of soulfire between them, a pair of long curved ribs sweeping back and down from each; all batched into a
       few paths (no picture, no gradient per bone) */
    wyrm(c, X, d, T, t, mv) { const low = lowFx(), n = Math.max(7, Math.round(d.len * 2.4)), A = scr(X, zoomPt(d, 0)), B = scr(X, zoomPt(d, 1)), L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L;
      let nx = -uy, ny = ux; if (ny > 0) { nx = -nx; ny = -ny; }   // (the normal that points up the screen)
      const V = []; for (let i = 0; i <= n; i++) { const u = i / n, p = scr(X, zoomPt(d, u)), k = 1 - 0.35 * u, bob = mv ? Math.sin(t * 1.6 + u * 6) * T * 0.03 : 0; V.push({ x: p[0], y: p[1] + T * 0.04 + bob, k }); }
      c.lineCap = 'round'; c.lineJoin = 'round';
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(124,255,106,.13)'; c.lineWidth = T * 0.9; c.beginPath(); V.forEach((q, i) => i ? c.lineTo(q.x, q.y + T * 0.12) : c.moveTo(q.x, q.y + T * 0.12)); c.stroke(); c.globalCompositeOperation = 'source-over';
      // the ribs: two per vertebra, sweeping back along the spine and drooping toward the void
      const RB = []; for (let i = 1; i < n; i++) { const q = V[i], k = q.k; if (low && i % 2) continue; for (const sg of [-1, 1]) { const ox = nx * sg, oy = ny * sg * 0.75, r0 = [q.x + ox * T * 0.16 * k, q.y + oy * T * 0.16 * k], cp = [q.x + ox * T * 0.75 * k + ux * T * 0.06 * k, q.y + oy * T * 0.75 * k + uy * T * 0.06 * k - T * 0.12 * k], tip = [q.x + ox * T * 0.82 * k - ux * T * 0.5 * k, q.y + oy * T * 0.82 * k - uy * T * 0.5 * k + T * 0.34 * k]; RB.push([r0, cp, tip, k]); } }
      const ribs = (w, col, dy) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (const [r0, cp, tip, k] of RB) { c.moveTo(r0[0], r0[1] + dy); c.quadraticCurveTo(cp[0], cp[1] + dy, tip[0], tip[1] + dy); } c.stroke(); };
      ribs(Math.max(2, T * 0.12), 'rgba(16,22,30,.55)', T * 0.035); ribs(Math.max(1.5, T * 0.085), '#B8BEC6', 0); ribs(Math.max(1, T * 0.03), 'rgba(246,250,240,.85)', -T * 0.015);
      // the discs of soulfire between the vertebrae
      c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(124,255,106,.55)'; c.beginPath(); for (let i = 0; i < n; i++) { const a2 = V[i], b2 = V[i + 1], mx = (a2.x + b2.x) / 2, my = (a2.y + b2.y) / 2, k = (a2.k + b2.k) / 2; c.moveTo(mx + nx * T * 0.13 * k, my + ny * T * 0.1 * k); c.ellipse(mx, my, T * 0.13 * k, T * 0.05 * k, Math.atan2(ny, nx), 0, TAU); } c.fill(); c.globalCompositeOperation = 'source-over';
      // the vertebrae: a barrel along the spine, shadowed below, lit above, with its spinous ridge
      const ang = Math.atan2(uy, ux), body = (dx, dy, sx, sy) => { c.beginPath(); for (let i = 0; i <= n; i++) { const q = V[i], k = q.k; c.moveTo(q.x + dx + Math.cos(ang) * T * sx * k, q.y + dy + Math.sin(ang) * T * sx * k); c.ellipse(q.x + dx, q.y + dy, T * sx * k, T * sy * k, ang, 0, TAU); } };
      body(0, T * 0.035, 0.25, 0.19); c.fillStyle = '#20262F'; c.fill(); body(0, 0, 0.23, 0.17); c.fillStyle = '#AEB4BE'; c.fill(); body(nx * T * 0.03, ny * T * 0.03, 0.19, 0.11); c.fillStyle = '#D6DAE0'; c.fill(); body(nx * T * 0.06, ny * T * 0.06, 0.13, 0.05); c.fillStyle = 'rgba(250,252,246,.8)'; c.fill();
      c.strokeStyle = 'rgba(40,46,58,.7)'; c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); for (const q of V) { const k = q.k; c.moveTo(q.x - ux * T * 0.12 * k, q.y - uy * T * 0.12 * k); c.lineTo(q.x + nx * T * 0.2 * k, q.y + ny * T * 0.2 * k - T * 0.03); c.lineTo(q.x + ux * T * 0.12 * k, q.y + uy * T * 0.12 * k); } c.stroke();   // (the spinous ridge)
      c.strokeStyle = 'rgba(232,236,228,.9)'; c.lineWidth = Math.max(1, T * 0.035); c.beginPath(); for (const q of V) { const k = q.k; c.moveTo(q.x - ux * T * 0.08 * k + nx * T * 0.06, q.y - uy * T * 0.08 * k + ny * T * 0.06); c.lineTo(q.x + nx * T * 0.19 * k, q.y + ny * T * 0.19 * k - T * 0.03); } c.stroke();
      if (mv) { c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { const u = (t * 0.4 + k / 3) % 1, p = scr(X, zoomPt(d, u)); glowA(c, p[0], p[1], T * 0.55, '124,255,106', 0.4); } c.globalCompositeOperation = 'source-over'; } } };
  function river(c, X, d, T, t, mv, C, rip, fall, wk, ghost) { const low = lowFx(), n = Math.max(16, Math.round(d.len * (low ? 4 : 7))), pt = u => ({ x: lerp(d.a.x, d.b.x, u), y: lerp(d.a.y, d.b.y, u), z: lerp(d.a.z, d.b.z, u) - 0.12 }), A = scr(X, pt(0)), B = scr(X, pt(1)), L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L * 0.8, ph = t * 1.5 * mv, W0 = T * wk * 0.5;
    const P = [], WD = []; for (let i = 0; i <= n; i++) { const u = i / n, tap = Math.min(1, Math.min(u, 1 - u) * 6 + 0.35); P.push(scr(X, pt(u))); WD.push(W0 * tap * (1 + 0.1 * Math.sin(u * 13 - ph) + 0.05 * Math.sin(u * 37 + ph * 1.3))); }
    const poly = wf => { c.beginPath(); for (let i = 0; i <= n; i++) { const w = WD[i] * wf; if (i) c.lineTo(P[i][0] + nx * w, P[i][1] + ny * w); else c.moveTo(P[i][0] + nx * w, P[i][1] + ny * w); } for (let i = n; i >= 0; i--) { const w = WD[i] * wf; c.lineTo(P[i][0] - nx * w, P[i][1] - ny * w); } c.closePath(); };
    // the sand it sheds: thin curtains drifting down from its underside
    for (let i = 1; i < n; i += low ? 5 : 3) { const p = P[i], hg = T * (0.8 + 1.3 * hh(i, 3, 301)), w = T * (0.06 + 0.12 * hh(i, 4, 303)), sw = mv ? Math.sin(t * 1.3 + i) * T * 0.12 : 0, gr = c.createLinearGradient(0, p[1], 0, p[1] + hg); gr.addColorStop(0, `rgba(${fall},.42)`); gr.addColorStop(1, `rgba(${fall},0)`); c.fillStyle = gr; const ox = p[0] + (hh(i, 5, 307) - 0.5) * W0 * 1.1; c.beginPath(); c.moveTo(ox - w / 2, p[1]); c.lineTo(ox + w / 2, p[1]); c.quadraticCurveTo(ox + w + sw * 0.5, p[1] + hg * 0.5, ox + w * 0.4 + sw, p[1] + hg); c.lineTo(ox - w * 0.4 + sw, p[1] + hg); c.quadraticCurveTo(ox - w + sw * 0.5, p[1] + hg * 0.5, ox - w / 2, p[1]); c.closePath(); c.fill(); }
    if (ghost) { c.globalCompositeOperation = 'lighter'; poly(1.7); c.fillStyle = 'rgba(124,255,106,.1)'; c.fill(); c.globalCompositeOperation = 'source-over'; }
    // the dust round it, then the tube shaded across (dark rims, a lit core)
    poly(1.3); c.fillStyle = `rgba(${fall},.16)`; c.fill();
    const M = P[n >> 1], g = c.createLinearGradient(M[0] - nx * W0, M[1] - ny * W0, M[0] + nx * W0, M[1] + ny * W0); g.addColorStop(0, C[0]); g.addColorStop(0.22, C[1]); g.addColorStop(0.5, C[2]); g.addColorStop(0.8, C[1]); g.addColorStop(1, C[0]);
    poly(1); c.globalAlpha = ghost ? 0.66 : 0.95; c.fillStyle = g; c.fill(); c.globalAlpha = 1;
    // the strands wound round it: a helix turning about once a tile and a half, flowing toward b
    const NS = low ? 3 : 6, turns = Math.max(1.5, d.len / 2.6), spin = t * 2.6 * mv, at = (i, j, k) => { const th = i / n * turns * TAU - spin * (1 + 0.15 * (j % 3)) + j / NS * TAU * 1.37 + (k || 0), w = WD[i] * (0.55 + 0.4 * ((j * 0.618) % 1)); return [P[i][0] + nx * Math.sin(th) * w, P[i][1] + ny * Math.sin(th) * w - Math.cos(th) * w * 0.12, Math.cos(th)]; };
    c.lineCap = 'round'; c.lineJoin = 'round'; if (ghost) c.globalCompositeOperation = 'lighter';
    for (const front of [false, true]) for (let j = 0; j < NS; j++) { c.beginPath(); let on = false;
      for (let i = 0; i <= n; i++) { const q = at(i, j), f = front ? q[2] > -0.1 : q[2] < 0.1; if (f) { if (on) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); on = true; } else on = false; }
      const a0 = ghost ? 0.4 : 0.3, wj = 0.6 + 0.6 * ((j * 0.37) % 1);
      if (front) { c.strokeStyle = `rgba(${rip},${(a0 * (0.6 + 0.4 * wj)).toFixed(3)})`; c.lineWidth = Math.max(1, W0 * 0.16 * wj); c.stroke(); c.strokeStyle = `rgba(${rip},${(a0 * 1.2).toFixed(3)})`; c.lineWidth = Math.max(0.8, W0 * 0.045 * wj); c.stroke(); }
      else { c.strokeStyle = ghost ? 'rgba(20,60,40,.22)' : 'rgba(80,46,20,.18)'; c.lineWidth = Math.max(1, W0 * 0.12 * wj); c.stroke(); } }
    // grains riding the spiral, and dust flicked off its rim
    if (mv) { const m = Math.round(d.len * (low ? 3 : 7)); c.fillStyle = `rgba(${rip},.9)`;
      for (let k = 0; k < m; k++) { const u = (hh(k, 2, 311) + t * (0.18 + 0.1 * hh(k, 7, 313))) % 1, i = Math.min(n, Math.round(u * n)), q = at(i, 0, k * 2.4); if (q[2] < 0) continue; const r = Math.max(1, T * 0.03 * (0.6 + q[2])); c.globalAlpha = 0.5 + 0.5 * q[2]; c.fillRect(q[0] - r / 2, q[1] - r / 2, r, r); }
      if (!low) for (let k = 0; k < 6; k++) { const f = (t * 0.9 + k / 6) % 1, i = Math.min(n, Math.round(hh(k, 9, 317) * n)), sg = k % 2 ? 1 : -1, p = P[i], w = WD[i]; c.globalAlpha = 0.5 * (1 - f); c.beginPath(); c.arc(p[0] + nx * w * sg * (1 + f * 0.8), p[1] + ny * w * sg * (1 + f * 0.8) - f * T * 0.2, Math.max(1, T * 0.05 * (1 + f)), 0, TAU); c.fill(); }
      c.globalAlpha = 1; }
    c.globalCompositeOperation = 'source-over'; }
  /* the desert rides' play under the pet: the worm breaching (its body trailing, bone spikes to hop), the coffin on the soul stream (skeletal
     hands reaching up), the rib's burst of sand, the grave hand's arm lifting the pet, the dust devil's funnel */
  /* (v511 SW) the sandworm, drawn real (the user: "the sandworm don't look too good, need to look more realistic"): a long ringed body
     arching out of the sand under the rider and diving back in behind, its skin a baked, shaded slice laid every few pixels (cheap: one
     picture drawn many times), ring grooves between its plates, sand pouring off its back and heaped where it goes under; its head a
     round maw opened into three lips, rings of crystal needle-teeth down a dark throat. Only while it is ridden */
  function sandworm(c, X, d, at, u0, hx0, hy0, T, t, mv, fromA, bk) {
    /* (v515 BW) bk: after the ride, the burrow back down (0 to 1): it rears up as the rider hops off, then dives head first, the
       body following it under one stretch after another, the tail last */
    const BK = bk != null ? clamp(bk, 0, 1) : -1, rear = BK >= 0 ? Math.sin(clamp(BK / 0.28, 0, 1) * Math.PI) : 0, skAt = s => BK < 0 ? 0 : ss(0.14 + s * 0.1, 0.42 + s * 0.11, BK), skH = skAt(0);
    const L = Math.max(2, d.len || 6), du = 1 / L, low = lowFx(), SP = 0.5, PT = s => scr(X, at(clamp(u0 - (s - SP) * du, -0.5, 1.5)));   // (s: tiles back from the head; the rider sits SP back)
    const P0 = PT(0), P1 = PT(0.25), dx = P0[0] - P1[0], dy = P0[1] - P1[1], dl = Math.hypot(dx, dy) || 1, fx = dx / dl, fy = dy / dl, nx = -fy, ny = fx, RB = T * 0.62;
    // the rider sits on its back SP behind the head: the lift (px above the sand) there
    const Pp = PT(SP), lift = Math.max(RB * 0.55, Pp[1] - (hy0 + RB * 0.62)) * (1 + (mv ? 0.07 * Math.sin(t * 2.2) : 0) + 0.3 * rear);   // (v515 BW: its back breathes; it rears as the rider leaves)
    const hump = s => s < 1.0 ? 1 : s > 3.0 ? 0 : 1 - ss(1.0, 3.0, s), sway = (s, k) => mv ? (Math.sin(t * 3.1 - s * 1.7 + k) * T * 0.15 + Math.sin(t * 5.3 - s * 2.9) * T * 0.04) * Math.min(1, s) : 0;   // (v515 BW: a stronger writhe)
    const rad = s => RB * (s < 0.7 ? 1 + 0.1 * Math.sin(s / 0.7 * Math.PI * 0.5) : 1.1 - 0.06 * (s - 0.7)) * (1 + (mv && s > 0.3 ? 0.075 * Math.sin(t * 5.5 - s * 2.4) : 0)), drop = s => Math.max(0, s - 1.4) * T * 0.3 - (mv ? Math.sin(t * 4.2 - s * 2.3) * T * 0.08 : 0);   // (v515 BW: a swallowing ripple runs down it)
    const ST = low ? 0.2 : 0.11, SMAX = 5.2, sl = [];
    for (let s = 0.12; s <= SMAX; s += ST) { const P = PT(s), sw = sway(s, 0), r = rad(s), sk = skAt(s), off = -lift * hump(s) * (1 - sk) + drop(s) + sk * r * 1.9, sand = P[1] + r * 0.05;   // (off: down from the sand line; the slice's centre)
      const cx = P[0] + nx * sw, cy = P[1] + ny * sw + off; if (cy - r * 0.86 > sand) { if (BK >= 0) continue; break; } sl.push({ s, x: cx, y: cy, r, sand, sub: cy + r * 0.86 > sand }); }
    if (!sl.length) return;
    const hr = RB * 1.2, hx = P0[0] + fx * RB * 0.12, hy = P0[1] - lift * (1 - skH) - RB * 0.22 + (mv ? Math.sin(t * 4.2) * T * 0.06 : 0) + skH * hr * 2.6, hsand = P0[1], hUp = hy - hr < hsand; if (hUp) sl.unshift({ s: 0, x: hx, y: hy, r: hr * 0.94, sand: hsand, sub: skH > 0 });   // (the head: the tube's round front end)
    // the shade it casts, then where it goes under: a heaped lip of sand round it
    c.strokeStyle = 'rgba(40,22,10,.24)'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = RB * 0.8; c.beginPath(); sl.forEach((q, i) => i ? c.lineTo(q.x, q.sand + q.r * 0.25) : c.moveTo(q.x, q.sand + q.r * 0.25)); c.stroke();
    const tail = sl[sl.length - 1];
    // the head: a little bigger than the body, its maw opened forward
    function head() { if (!hUp) return; if (skH > 0) { c.save(); c.beginPath(); c.rect(hx - hr * 4, hy - hr * 4, hr * 8, Math.max(0, hsand + hr * 0.08 - (hy - hr * 4))); c.clip(); } head0(); if (skH > 0) c.restore(); }
    function head0() {
    c.fillStyle = 'rgba(40,22,10,.3)'; c.beginPath(); c.ellipse(hx + fx * hr * 0.3, hsand + hr * 0.2, hr * 1.1, hr * 0.38, 0, 0, TAU); c.fill();
    const face = Math.max(0, fy), mx = hx + fx * hr * 0.58, my = hy + fy * hr * 0.3 - hr * 0.1, ang = Math.atan2(fy, fx) + (mv ? 0.13 * Math.sin(t * 1.7) : 0) + skH * 0.6 * (fx < 0 ? -1 : 1), ma = hr * 0.66 * (0.5 + 0.45 * face), mb = hr * 0.74, gape = (mv ? 0.86 + 0.1 * Math.sin(t * 2.6) + 0.24 * Math.pow(Math.max(0, Math.sin(t * 1.15)), 6) : 1) + 0.3 * rear;   // (v515 BW: it looks about, snaps now and then, gapes wide as it rears)
    c.save(); c.translate(mx, my); c.rotate(ang);
    // three lips peeled back round the maw
    for (let p = 0; p < 3; p++) { const th = Math.PI / 2 + p * TAU / 3 + (mv ? Math.sin(t * 3.1 + p * 2.1) * 0.12 : 0), e = (a2, k) => [Math.cos(a2) * ma * k - (k - 1) * hr * 0.45, Math.sin(a2) * mb * k], A = e(th - 0.62, 1), B = e(th + 0.62, 1), C = e(th, 1.62 * gape), M1 = e(th - 0.3, 1.35), M2 = e(th + 0.3, 1.35);
      c.fillStyle = '#7A5A3C'; c.beginPath(); c.moveTo(A[0], A[1]); c.quadraticCurveTo(M1[0], M1[1], C[0], C[1]); c.quadraticCurveTo(M2[0], M2[1], B[0], B[1]); c.closePath(); c.fill();
      c.fillStyle = 'rgba(92,40,28,.85)'; c.beginPath(); const I1 = e(th - 0.4, 1.02), I2 = e(th + 0.4, 1.02), Ci = e(th, 1.42 * gape); c.moveTo(I1[0], I1[1]); c.lineTo(Ci[0], Ci[1]); c.lineTo(I2[0], I2[1]); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(30,16,8,.7)'; c.lineWidth = Math.max(1, hr * 0.05); c.beginPath(); c.moveTo(A[0], A[1]); c.quadraticCurveTo(M1[0], M1[1], C[0], C[1]); c.quadraticCurveTo(M2[0], M2[1], B[0], B[1]); c.stroke();
      c.fillStyle = 'rgba(244,232,206,.9)'; for (let q = 1; q < 6; q++) { const v = q / 6, a2 = lerp(th - 0.5, th + 0.5, v), o = e(a2, 1.04 + 0.32 * (1 - Math.abs(v - 0.5) * 2) * gape); c.beginPath(); c.moveTo(o[0], o[1]); c.lineTo(o[0] * 0.92, o[1] * 0.92); c.lineTo(o[0] * 0.96 + hr * 0.02, o[1] * 0.96); c.fill(); } }
    // the throat: a dark tunnel, a dull ember deep down, ringed with needle teeth
    const tg = c.createRadialGradient(ma * 0.1, 0, 0, 0, 0, Math.max(ma, mb)); tg.addColorStop(0, 'rgba(255,150,70,.95)'); tg.addColorStop(0.12, '#8A2A10'); tg.addColorStop(0.38, '#3A1008'); tg.addColorStop(1, '#140604');
    c.fillStyle = tg; c.beginPath(); c.ellipse(0, 0, ma, mb, 0, 0, TAU); c.fill();
    for (const [k, n, al] of [[0.96, low ? 16 : 26, 0.95], [0.76, low ? 12 : 20, 0.75], [0.56, low ? 0 : 15, 0.5]]) { if (!n) continue; c.fillStyle = `rgba(242,230,206,${al})`; c.beginPath();
      const spin = mv ? t * (k > 0.9 ? 0.45 : k > 0.7 ? -0.38 : 0.6) : 0; for (let q = 0; q < n; q++) { const a2 = q / n * TAU + k * 3 + spin, ca = Math.cos(a2), sa = Math.sin(a2), w = 0.11; c.moveTo(ca * ma * k, sa * mb * k); c.lineTo(Math.cos(a2 + w) * ma * k, Math.sin(a2 + w) * mb * k); c.lineTo(ca * ma * (k - 0.16), sa * mb * (k - 0.16)); }
      c.fill(); }
    c.strokeStyle = '#5E4430'; c.lineWidth = Math.max(1.5, hr * 0.1); c.beginPath(); c.ellipse(0, 0, ma, mb, 0, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(250,226,186,.45)'; c.lineWidth = Math.max(1, hr * 0.04); c.beginPath(); c.ellipse(0, 0, ma * 1.04, mb * 1.04, 0, Math.PI * 1.1, Math.PI * 1.7); c.stroke();
    c.restore(); }
    const lip = (x0, y0, r, rx, ry) => { const gg = c.createLinearGradient(0, y0 - r * 0.25, 0, y0 + ry * 1.25); gg.addColorStop(0, '#F0CC92'); gg.addColorStop(0.45, '#C8935A'); gg.addColorStop(1, 'rgba(120,76,40,.85)'); c.fillStyle = gg; c.beginPath(); c.ellipse(x0, y0 - r * 0.06, rx * 1.38, ry * 1.42, 0, 0, Math.PI); c.ellipse(x0, y0 - r * 0.02, rx * 0.92, ry * 0.86, 0, Math.PI, 0, true); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,238,204,.5)'; c.lineWidth = Math.max(1, r * 0.06); c.beginPath(); c.ellipse(x0, y0 - r * 0.04, rx * 1.12, ry * 1.05, 0, 0.25, Math.PI - 0.25); c.stroke();
      for (let k = 0; k < 4; k++) { const a2 = 0.5 + k * 0.7, lr = r * (0.12 + 0.06 * hh(k, 2, 337)); c.fillStyle = 'rgba(150,98,52,.55)'; c.beginPath(); c.ellipse(x0 + Math.cos(a2) * rx * 1.22, y0 + Math.sin(a2) * ry * 1.2, lr, lr * 0.5, 0, 0, TAU); c.fill(); } };
    /* (v514 TW) its tail end (the user: "the tail end doesn't look too good"): a churned furrow running back from where it dives, its
       tapered, plated tail arching out of the sand behind and flicking, a crater's dark mouth where the body goes under */
    { const q = tail, r = q.r, uo = s2 => u0 - (s2 - SP) * du, okU = s2 => { const u = uo(s2); return u > 0.03 && u < 0.97; };
      const FP = []; for (let k = 0; k <= 10; k++) { const s2 = q.s + 0.25 + k * 0.24; if (!okU(s2)) break; FP.push(PT(s2)); }
      if (FP.length > 1) { c.lineCap = 'round'; c.lineJoin = 'round'; const fl = (w, col, o) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); FP.forEach((p2, i) => { const x2 = p2[0] + nx * o, y2 = p2[1] + ny * o * 0.6 + r * 0.1; if (i) c.lineTo(x2, y2); else c.moveTo(x2, y2); }); c.stroke(); };
        fl(r * 1.3, 'rgba(70,40,16,.22)', 0); fl(r * 0.7, 'rgba(90,52,22,.25)', 0); for (const sg of [-1, 1]) { fl(r * 0.22, 'rgba(214,168,108,.55)', sg * r * 0.55); fl(r * 0.08, 'rgba(255,234,196,.5)', sg * r * 0.5 - r * 0.04); } }
      const sT = q.s + 1.9, BUR = 0.95; if (okU(sT + BUR) && !(BK >= 0 && ss(0.3, 0.8, BK) > 0.96)) { const flick = mv ? Math.sin(t * 3.3) * 0.85 + Math.sin(t * 7.3) * 0.22 : 0, NK = low ? 6 : 10, TP = [], tsk = BK < 0 ? 0 : ss(0.3, 0.8, BK);   // (v515 BW: a livelier lash; it sinks with the rest)
        for (let k = 0; k <= NK; k++) { const v = k / NK, P2 = PT(sT + v * BUR), hgt = (Math.sin(v * Math.PI * 0.82) * T * (0.62 + 0.14 * flick) + v * v * T * 0.22 * flick) * (1 - tsk); TP.push({ x: P2[0] + nx * flick * v * v * T * 0.24, y: P2[1] - hgt, sand: P2[1], r: r * (0.62 * (1 - v) + 0.06) }); }
        const B0 = TP[0]; c.fillStyle = 'rgba(60,34,14,.4)'; c.beginPath(); c.ellipse(B0.x, B0.sand, B0.r * 1.5, B0.r * 0.5, 0, 0, TAU); c.fill();
        const TB = [[2.0, '#3E2A18', 0], [1.7, '#7A5A3A', 0.08], [1.25, 'rgba(196,160,112,.8)', 0.18], [0.7, 'rgba(240,218,176,.55)', 0.3]];
        for (const [w, col, o] of TB) { for (let k = 0; k < NK; k++) { const A2 = TP[k], B2 = TP[k + 1], rr = (A2.r + B2.r) / 2; c.strokeStyle = col; c.lineWidth = Math.max(1, rr * w); c.beginPath(); c.moveTo(A2.x, A2.y - rr * o); c.lineTo(B2.x, B2.y - rr * o); c.stroke(); } }
        c.strokeStyle = 'rgba(46,28,14,.45)'; c.lineWidth = Math.max(1, r * 0.06); for (let k = 2; k < NK; k += 2) { const A2 = TP[k], B2 = TP[k - 1], an = Math.atan2(B2.y - A2.y, B2.x - A2.x); c.beginPath(); c.ellipse(A2.x, A2.y, A2.r * 0.22, A2.r * 0.85, an, -Math.PI / 2, Math.PI / 2); c.stroke(); }
        const TT = TP[NK]; c.fillStyle = '#E8DCC4'; c.beginPath(); c.moveTo(TT.x - r * 0.08, TT.y); c.lineTo(TT.x + (TT.x - TP[NK - 1].x) * 1.6, TT.y + (TT.y - TP[NK - 1].y) * 1.6); c.lineTo(TT.x + r * 0.08, TT.y + r * 0.04); c.closePath(); c.fill();   // (a bone barb at its tip)
        lip(B0.x, B0.sand, B0.r, B0.r * 0.95, B0.r * 0.36);
        if (mv && !low) { c.fillStyle = 'rgba(236,204,150,.7)'; for (let i = 0; i < 5; i++) { const k = (t * 1.3 + i / 5) % 1, ix = Math.min(NK, 2 + i * 2); c.globalAlpha = 0.7 * (1 - k); c.fillRect(TP[ix].x + (i % 2 ? 1 : -1) * TP[ix].r * 0.6, TP[ix].y + k * k * (TP[ix].sand - TP[ix].y), Math.max(1, T * 0.03), Math.max(1.5, T * 0.07)); } c.globalAlpha = 1; } }
      const hg = c.createRadialGradient(q.x, q.sand, 0, q.x, q.sand, r * 1.3); hg.addColorStop(0, '#1E1008'); hg.addColorStop(0.55, '#4A2C14'); hg.addColorStop(0.85, 'rgba(150,100,56,.7)'); hg.addColorStop(1, 'rgba(200,150,92,0)'); c.fillStyle = hg; c.beginPath(); c.ellipse(q.x, q.sand, r * 1.3, r * 0.5, 0, 0, TAU); c.fill(); }
    // the body: slices far to near (by the screen), each cut at the sand line where it is going under
    const up = fy < -0.35, ord = up ? sl : sl.slice().reverse(); if (up) head();   // (heading up the screen its tail is the nearer: the head first)
    /* the body as a shaded tube: its centre line stroked in five bands, dark and wide to light and narrow, each nudged toward the light
       (above, or left on a track up the screen): a smooth round hide with no seams; the stretch going under the sand cut at the sand line */
    { const lx = Math.abs(fx) > 0.5 ? 0 : -1, ly = Math.abs(fx) > 0.5 ? -1 : -0.3, BAND = [[2.0, '#3E2A18', 0], [1.86, '#7A5A3A', 0.05], [1.6, 'rgba(170,134,92,.8)', 0.12], [1.3, 'rgba(206,172,124,.55)', 0.18], [0.95, 'rgba(232,206,160,.5)', 0.25], [0.6, 'rgba(250,232,196,.45)', 0.31], [0.28, 'rgba(255,246,224,.45)', 0.36]];
      c.lineCap = 'round'; c.lineJoin = 'round';
      const seg = (i, w, col, o) => { const a = sl[i], b = sl[i + 1], r = (a.r + b.r) / 2; c.strokeStyle = col; c.lineWidth = r * w; c.beginPath(); c.moveTo(a.x + lx * r * o, a.y + ly * r * o); c.lineTo(b.x + lx * r * o, b.y + ly * r * o); c.stroke(); };
      /* (v515 BW) the stretches clear of the sand stroked whole, in runs; only a segment with an end going under is cut at the sand line
         (diving head first, the cut ones are at the front as well as the back) */
      const cut = []; for (let i = 0; i < sl.length - 1; i++) if (sl[i].sub || sl[i + 1].sub) cut.push(i);
      for (const [w, col, o] of BAND) { if (low && w < 0.5) continue; for (const i of cut) { const q = sl[i + 1]; c.save(); c.beginPath(); c.rect(Math.min(sl[i].x, q.x) - q.r * 2, Math.min(sl[i].y, q.y) - q.r * 2, Math.abs(q.x - sl[i].x) + q.r * 4, Math.max(0, Math.max(sl[i].sand, q.sand) - (Math.min(sl[i].y, q.y) - q.r * 2))); c.clip(); seg(i, w, col, o); c.restore(); } }
      const run = (i0, i1, w, col, o) => { const r = (sl[i0].r + sl[i1].r) / 2; c.strokeStyle = col; c.lineWidth = r * w; c.beginPath(); for (let i = i0; i <= i1; i++) { const q = sl[i]; if (i === i0) c.moveTo(q.x + lx * r * o, q.y + ly * r * o); else c.lineTo(q.x + lx * r * o, q.y + ly * r * o); } c.stroke(); };
      const RN = []; for (let i = 0; i < sl.length - 1; ) { if (sl[i].sub || sl[i + 1].sub) { i++; continue; } let j = i; while (j < sl.length - 1 && !sl[j].sub && !sl[j + 1].sub && j - i < 5) j++; RN.push(i, j); i = j; }
      for (const [w, col, o] of BAND) { if (low && w < 0.5) continue; for (let k = 0; k < RN.length; k += 2) run(RN[k], RN[k + 1], w, col, o); }
      // its hide: weathered pits and pale scars along the top
      if (!low) for (let i = 1; i < sl.length; i += 2) { const q = sl[i]; if (q.sub) continue; const h1 = hh(i, 3, 77), h2 = hh(i, 5, 77), px = q.x + (h1 - 0.5) * q.r * 1.1 * (Math.abs(fx) > 0.5 ? 0.4 : 1), py = q.y + (h2 - 0.6) * q.r * 0.9; c.fillStyle = 'rgba(52,32,16,.3)'; c.beginPath(); c.ellipse(px, py, q.r * (0.06 + 0.06 * h2), q.r * 0.05, h1 * 3, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,240,210,.22)'; c.beginPath(); c.ellipse(px - q.r * 0.03, py - q.r * 0.04, q.r * 0.05, q.r * 0.025, h1 * 3, 0, TAU); c.fill(); } }
    // the ring grooves between its plates (on the side it shows)
    const GS = low ? 3 : 4; c.lineCap = 'round';
    for (let i = GS + 1; i < sl.length; i += GS) { const q = sl[i], qp = sl[i - 1], a = Math.atan2(qp.y - q.y, qp.x - q.x), r = q.r; if (q.sub) { c.save(); c.beginPath(); c.rect(q.x - r * 1.3, q.y - r * 1.3, r * 2.6, Math.max(0, q.sand - (q.y - r * 1.3))); c.clip(); }
      c.strokeStyle = 'rgba(46,28,14,.42)'; c.lineWidth = Math.max(1, r * 0.09); c.beginPath(); c.ellipse(q.x + Math.cos(a) * r * 0.08, q.y + Math.sin(a) * r * 0.08 - r * 0.05, r * 0.24, r * 0.8, a, -Math.PI / 2, Math.PI / 2); c.stroke();
      c.strokeStyle = 'rgba(246,222,180,.38)'; c.lineWidth = Math.max(1, r * 0.06); c.beginPath(); c.ellipse(q.x - Math.cos(a) * r * 0.06, q.y - Math.sin(a) * r * 0.06 - r * 0.05, r * 0.22, r * 0.74, a, -Math.PI / 2 + 0.2, Math.PI / 2 - 0.2); c.stroke();
      if (q.sub) c.restore(); }
    // (v514 TW) where it dives: the front lip of the crater heaped over its body, sand spraying off it
    { const q = tail, r = q.r; lip(q.x, q.sand, r, r * 1.0, r * 0.38);
      if (mv) { c.fillStyle = 'rgba(236,204,150,.75)'; for (let i = 0; i < (low ? 4 : 8); i++) { const k = (t * 1.6 + i / 8) % 1, sg = i % 2 ? 1 : -1; c.globalAlpha = 0.75 * (1 - k); c.beginPath(); c.arc(q.x + sg * r * (0.7 + 0.9 * k), q.sand - r * (0.3 + 0.8 * Math.sin(k * Math.PI)), Math.max(1, r * (0.06 + 0.05 * (1 - k))), 0, TAU); c.fill(); } c.globalAlpha = 1; } }
    // (v515 BW) diving: where its body goes under at the front, a lip of sand heaped over it and grains thrown off
    if (BK >= 0) { const f = sl.find(q => q.s > 0 && q.sub); if (f && f !== tail) { lip(f.x, f.sand, f.r, f.r * 1.05, f.r * 0.4);
      if (mv) { c.fillStyle = 'rgba(236,204,150,.8)'; for (let i = 0; i < (low ? 3 : 6); i++) { const k = (t * 2.4 + i / 6) % 1, sg = i % 2 ? 1 : -1; c.globalAlpha = 0.8 * (1 - k); c.beginPath(); c.arc(f.x + sg * f.r * (0.6 + 0.9 * k), f.sand - f.r * (0.2 + 1.1 * Math.sin(k * Math.PI)), Math.max(1, f.r * (0.07 + 0.05 * (1 - k))), 0, TAU); c.fill(); } c.globalAlpha = 1; } } }
    // sand pouring off its back as it rises
    if (mv && !low) { c.fillStyle = '#E8C690'; for (let i = 0; i < 14; i++) { const s = 0.2 + (i * 0.29) % 1.9, q = sl[Math.min(sl.length - 1, Math.round((s - 0.12) / ST))]; if (!q || q.sub) continue; const k = (t * 1.5 + i * 0.37) % 1, sg = i % 2 ? 1 : -1;
        c.globalAlpha = 0.85 * (1 - k); c.fillRect(q.x + sg * q.r * (0.55 + 0.35 * k) + nx * 0, q.y - q.r * 0.4 + k * k * (q.sand - q.y + q.r * 0.4), Math.max(1, T * 0.035), Math.max(1.5, T * (0.06 + 0.1 * k))); } c.globalAlpha = 1; }
    if (!up) head();
    // the bow wave: sand thrown up ahead of it
    if (mv) { c.fillStyle = 'rgba(236,204,150,.75)'; for (let i = 0; i < (low ? 4 : 9); i++) { const k = (t * 2.2 + i / 9) % 1, sg = i % 2 ? 1 : -1, ox = fx * hr * (0.9 + 0.2 * k) + nx * sg * hr * (0.5 + 0.9 * k), oy = fy * hr * 0.5 + ny * sg * hr * (0.5 + 0.9 * k) * 0.6;
        c.globalAlpha = 0.75 * (1 - k); c.beginPath(); c.arc(hx + ox, hsand + oy * 0.5 - Math.sin(k * Math.PI) * hr * 0.7, Math.max(1, hr * (0.05 + 0.05 * (1 - k))), 0, TAU); c.fill(); } c.globalAlpha = 1; } }
  /* (v515 BW) the user: "Can the sandworm be more animating? And it shouldn't just abruptly disappear it should burrow itself back in
     the sand". After its ride (1.8 s): it rears as the rider hops off, dives head first and sinks back under along its length, the
     tail lashing down last; then the hole it left caves in with a puff of dust. Drawn only while that lasts */
  const WB_DUR = 1.8;
  function wormBurrow(c, X, d, T, t, mv) { const W0 = d.__wb; if (!W0) return; const bk = (t - W0.t0) / WB_DUR; if (!(bk >= 0) || bk > 1.25) { d.__wb = null; return; }
    const fromA = W0.fromA, at = u => { const U = fromA ? u : 1 - u; return { x: lerp(d.a.x, d.b.x, U), y: lerp(d.a.y, d.b.y, U), z: lerp(d.a.z, d.b.z, U) }; }, E = scr(X, at(1)), H0 = scr(X, at(1 + 0.5 / Math.max(2, d.len || 6))), hr = T * 0.62 * 1.2;
    // the hole where the head went in, darkening as it dives, closing over at the end
    const hk = ss(0.12, 0.4, bk) * (1 - ss(0.78, 1.05, bk)); if (hk > 0.02) { c.fillStyle = `rgba(30,16,6,${(0.6 * hk).toFixed(3)})`; c.beginPath(); c.ellipse(H0[0], H0[1], hr * 0.95 * (0.6 + 0.4 * hk), hr * 0.36 * (0.6 + 0.4 * hk), 0, 0, TAU); c.fill(); }
    if (bk <= 1) sandworm(c, X, d, at, 1, E[0], E[1], T, t, mv, fromA, bk);
    // the crater's rim, heaped and caving in, and the dust it throws
    if (hk > 0.02) { c.strokeStyle = `rgba(232,196,140,${(0.75 * hk).toFixed(3)})`; c.lineWidth = Math.max(1.5, hr * 0.16); c.beginPath(); c.ellipse(H0[0], H0[1] - hr * 0.04, hr * 1.05 * (0.6 + 0.4 * hk), hr * 0.42 * (0.6 + 0.4 * hk), 0, 0.15, Math.PI - 0.15); c.stroke(); }
    const sp = Math.sin(clamp((bk - 0.15) / 0.5, 0, 1) * Math.PI); if (mv && sp > 0.02) { c.fillStyle = 'rgba(240,210,160,.85)'; const n = lowFx() ? 5 : 10;
      for (let i = 0; i < n; i++) { const a2 = Math.PI * (1.05 + 0.9 * i / (n - 1)), k = ((bk - 0.15) * 2.2 + hh(i, 4, 515)) % 1, R2 = hr * (0.5 + 1.3 * k); c.globalAlpha = sp * (1 - k); c.beginPath(); c.arc(H0[0] + Math.cos(a2) * R2, H0[1] + Math.sin(a2) * R2 * 0.55 - Math.sin(k * Math.PI) * hr * 0.9, Math.max(1, hr * 0.07 * (1 - k * 0.5)), 0, TAU); c.fill(); } c.globalAlpha = 1; }
    const pf = clamp((bk - 0.72) / 0.5, 0, 1); if (pf > 0 && pf < 1) { for (let i = 0; i < 3; i++) { const k2 = clamp(pf * 1.3 - i * 0.15, 0, 1); if (k2 <= 0) continue; c.fillStyle = `rgba(226,190,136,${(0.34 * (1 - k2)).toFixed(3)})`; c.beginPath(); c.ellipse(H0[0] + (i - 1) * hr * 0.5, H0[1] - hr * (0.15 + 0.5 * k2), hr * (0.5 + 0.8 * k2), hr * (0.3 + 0.45 * k2), 0, 0, TAU); c.fill(); } } }
  function dsUnder(c, X, S, T, R, me, t, mv) { const d = R.dev, g = d.g;
    if (R.play === 'surf' && (g === 'worm' || g === 'coffin')) { const fromA = R.from === 'a', at = u => { const U = fromA ? u : 1 - u; return { x: lerp(d.a.x, d.b.x, U), y: lerp(d.a.y, d.b.y, U), z: lerp(d.a.z, d.b.z, U) }; };
      if (R.ph === 'zoom') for (const b of R.bub) { if (b.st || b.u < R.u) continue; const P = scr(X, at(b.u)), pr = clamp(1 - (b.u - R.u) / 0.3, 0, 1), h = T * (0.15 + 0.55 * pr);
        if (g === 'worm') { for (let q = -2; q <= 2; q++) { const hx = P[0] + q * T * 0.14, hk = h * (1 - Math.abs(q) * 0.22); c.fillStyle = 'rgba(30,18,10,.5)'; c.beginPath(); c.ellipse(hx, P[1], T * 0.08, T * 0.04, 0, 0, TAU); c.fill(); c.fillStyle = BONE; c.beginPath(); c.moveTo(hx - T * 0.06, P[1]); c.quadraticCurveTo(hx - T * 0.02, P[1] - hk * 0.6, hx + q * T * 0.02, P[1] - hk); c.quadraticCurveTo(hx + T * 0.03, P[1] - hk * 0.5, hx + T * 0.06, P[1]); c.closePath(); c.fill(); } }   // (bone spikes out of the sand)
        else { c.globalCompositeOperation = 'lighter'; glowA(c, P[0], P[1], T * 0.6, '124,255,106', 0.3 * pr); c.globalCompositeOperation = 'source-over'; boneSeg(c, P[0], P[1], P[0] + T * 0.05, P[1] - h, Math.max(1.5, T * 0.07), '#C8D0C8'); for (let f = 0; f < 4; f++) boneSeg(c, P[0] + T * 0.05, P[1] - h, P[0] + T * (0.05 + (f - 1.5) * 0.08), P[1] - h - T * (0.12 + 0.04 * (f % 2)), Math.max(1, T * 0.035), '#C8D0C8'); }   // (a skeletal hand reaching up)
        if (pr > 0.55) { c.strokeStyle = `rgba(255,240,200,${(0.5 + 0.5 * Math.sin(t * 18)).toFixed(3)})`; c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.ellipse(P[0], P[1], T * 0.45, T * 0.18, 0, 0, TAU); c.stroke(); } }
      if (R.ph === 'enter' || R.ph === 'zoom' || R.ph === 'exit') { let rx, ry; if (R.ph === 'enter') { const P = scr(X, at(0)); rx = P[0]; ry = P[1]; } else if (R.ph === 'exit') { const P = scr(X, at(1)); rx = P[0]; ry = P[1]; } else { const hz = R.hop > 0 ? Math.sin(Math.PI * (1 - R.hop / 0.5)) : 0; rx = X.sx(me.x); ry = X.sy(me.y) - ((me.z || 0) - 0.85 * hz) * T; }
        if (g === 'worm') { if (R.ph === 'exit') { if (!d.__wb || d.__wb.R !== R) { d.__wb = { R, t0: t, fromA }; sandworm(c, X, d, at, 1, rx, ry, T, t, mv, fromA, 0); } }   /* (v515 BW: from here the track's painter draws it burrowing back under) */
          else { d.__wb = null; sandworm(c, X, d, at, R.ph === 'enter' ? 0 : clamp(R.u || 0, 0, 1), rx, ry, T, t, mv, fromA); } }   /* (v511 SW) */
        else { if (R.ph === 'zoom' && mv) for (let k = 1; k <= 3; k++) { const ang = R.dir + (fromA ? Math.PI : 0), wx = rx + Math.cos(ang) * T * 0.5 * k, wy = ry + Math.sin(ang) * T * 0.25 * k; c.strokeStyle = `rgba(150,255,170,${(0.45 / k).toFixed(3)})`; c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); c.ellipse(wx, wy + T * 0.05, T * (0.3 + 0.15 * k), T * (0.12 + 0.05 * k), 0, 0, TAU); c.stroke(); }
          sarco(c, rx, ry + T * 0.06, T * 0.62, t, mv); } }
      return true; }
    if ((R.play === 'geyser' || R.play === 'steam') && (g === 'rib' || g === 'hand' || g === 'devil') && (R.ph === 'rise' || (R.ph === 'fly' && R.u < 0.25))) { const px = X.sx(R.p.x), py = X.sy(R.p.y), top = R.ph === 'rise' ? (me.z || 0) : (R.H0 || 2) * (1 - R.u * 4), h = Math.max(0.2, top) * T, al = R.ph === 'rise' ? 1 : 1 - R.u * 4;
      if (g === 'hand') { const tx = X.sx(me.x), ty = X.sy(me.y) - (me.z || 0) * T + T * 0.1, n = 4; c.globalCompositeOperation = 'lighter'; glowA(c, px, py, T * 0.9, '124,255,106', 0.4 * al); c.globalCompositeOperation = 'source-over'; c.globalAlpha = al;   // (a skeletal arm out of the grave, the pet in its palm)
        for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n, sw = mv ? Math.sin(t * 4 + k) * T * 0.04 : 0; boneSeg(c, lerp(px, tx, u0) + sw, lerp(py, ty, u0), lerp(px, tx, u1) - sw, lerp(py, ty, u1), Math.max(2, T * (0.13 - 0.015 * k)), '#D6DCD2'); }
        for (let f = 0; f < 5; f++) { const a = Math.PI * (1.1 + 0.2 * f); boneSeg(c, tx, ty, tx + Math.cos(a) * T * 0.38, ty + Math.sin(a) * T * 0.16 - T * 0.1, Math.max(1, T * 0.05), '#D6DCD2'); } c.globalAlpha = 1; return true; }
      const C = g === 'rib' ? ['255,226,170', '226,168,100', '170,110,60'] : ['236,180,120', '200,120,70', '150,80,40'], wb = mv ? Math.sin(t * 9) * T * 0.05 : 0;
      if (g === 'rib') { const gr = c.createLinearGradient(0, py, 0, py - h); gr.addColorStop(0, `rgba(${C[0]},${(0.95 * al).toFixed(3)})`); gr.addColorStop(0.5, `rgba(${C[1]},${(0.8 * al).toFixed(3)})`); gr.addColorStop(1, `rgba(${C[2]},${(0.2 * al).toFixed(3)})`); c.fillStyle = gr; c.beginPath(); c.moveTo(px - T * 0.5, py); c.quadraticCurveTo(px - T * 0.25 + wb, py - h * 0.5, px - T * 0.4 - wb, py - h); c.lineTo(px + T * 0.4 - wb, py - h); c.quadraticCurveTo(px + T * 0.25 + wb, py - h * 0.5, px + T * 0.5, py); c.closePath(); c.fill(); }   // (a fountain of sand)
      else { c.lineCap = 'round'; for (let k = 0; k < 12; k++) { const u = k / 12, yy = py - h * u, w = T * (0.25 + 0.75 * u), ph = t * 9 * mv + k * 0.8; c.strokeStyle = `rgba(${C[k % 2]},${((0.75 - 0.4 * u) * al).toFixed(3)})`; c.lineWidth = Math.max(1, T * 0.1); c.beginPath(); c.ellipse(px + Math.sin(ph * 0.3) * T * 0.1 * u, yy, w, w * 0.32, 0, ph % TAU, ph % TAU + 4); c.stroke(); } }   // (the dust devil's funnel, widening as it climbs)
      if (mv) { c.fillStyle = `rgba(${C[0]},${(0.8 * al).toFixed(3)})`; for (let i = 0; i < 8; i++) { const k = (t * 1.8 + i / 8) % 1, sg = i % 2 ? 1 : -1; c.beginPath(); c.arc(px + sg * (T * 0.4 + T * 0.5 * k), py - h + k * k * h * 0.6, T * 0.05, 0, TAU); c.fill(); } }
      return true; }
    return false; }
  /* over the pet: the tumbleweed it rolls inside, the soulfire trailing the wyrm rider */
  function dsOver(c, X, S, T, R, me, t, mv) { const g = R.dev && R.dev.g; if (R.play !== 'slide' || (R.ph !== 'zoom' && R.ph !== 'enter')) return; const gx = X.sx(me.x), gy = X.sy(me.y) - (me.z || 0) * T;
    if (g === 'tumble') tumbleweed(c, gx, gy - T * 0.35, T * 0.55, t * 9 * mv * (R.from === 'a' ? 1 : -1));
    else if (g === 'wyrm' && mv) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const k = (t * 2.5 + i / 7) % 1, ang = (R.dir || 0) + (R.from === 'a' ? Math.PI : 0); glowA(c, gx + Math.cos(ang) * T * 1.2 * k + Math.sin(i * 3 + t * 9) * T * 0.1, gy - T * 0.2 - k * T * 0.4, T * (0.35 - 0.2 * k), '124,255,106', 0.5 * (1 - k)); } c.globalCompositeOperation = 'source-over'; } }
  /* the floating stones' kinds: an ivory tooth, a red hoodoo with its caprock, a floating vertebra lit green from beneath */
  /* (v511 SV) the floating vertebrae, drawn real (the user: "the death spines too, need to look better and more realistic"): one baked
     picture of an old vertebra (its body's worn end-plate the step, its neural arch round a dark canal, the spinous blade behind, the
     transverse wings with broken rib stubs hanging off them, weathered ivory lit by the moon above and the grave-glow below), drawn
     scaled each frame (one picture: no cost) */
  let VSP;
  function vertebra() { if (VSP !== undefined) return VSP; VSP = null; if (typeof document === 'undefined') return null; const U = 72, W = Math.round(U * 4.4), H = Math.round(U * 4.6), OX = W / 2, OY = U * 1.9, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); if (!g) return null;
    const P = (x, y) => [OX + x * U, OY + y * U], LT = '#F3ECDD', MD = '#CFC4AC', DK = '#7A7480', DD = '#3C3842', CR = '#221E28';
    const lin = (x0, y0, x1, y1, st) => { const a = P(x0, y0), b = P(x1, y1), gr = g.createLinearGradient(a[0], a[1], b[0], b[1]); st.forEach(([k, c]) => gr.addColorStop(k, c)); return gr; };
    const shape = (pts, fill, line) => { g.beginPath(); pts.forEach((p, i) => { const q = P(p[0], p[1]); if (p.length > 2) { const c1 = P(p[2], p[3]); g.quadraticCurveTo(c1[0], c1[1], q[0], q[1]); } else if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = U * 0.035; g.stroke(); } };
    g.lineJoin = 'round'; g.lineCap = 'round';
    // the broken ribs hanging off each wing (behind all)
    for (const sg of [-1, 1]) { g.strokeStyle = DD; g.lineWidth = U * 0.2; g.beginPath(); let a = P(sg * 1.45, 0.02), c1 = P(sg * 2.05, 0.35), b = P(sg * 1.85, 1.55); g.moveTo(a[0], a[1]); g.quadraticCurveTo(c1[0], c1[1], b[0], b[1]); g.stroke();
      g.strokeStyle = lin(sg * 1.4, 0, sg * 2.1, 0, [[0, MD], [0.5, LT], [1, DK]]); g.lineWidth = U * 0.13; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(c1[0], c1[1], b[0], b[1]); g.stroke();
      shape([[sg * 1.76, 1.5], [sg * 1.95, 1.52], [sg * 1.9, 1.64], [sg * 1.84, 1.58], [sg * 1.78, 1.66]], '#E8E0CE', 'rgba(40,34,44,.6)');   // (its snapped end)
      g.strokeStyle = DD; g.lineWidth = U * 0.14; a = P(sg * 1.2, 0.18); c1 = P(sg * 1.55, 0.6); b = P(sg * 1.38, 1.05); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(c1[0], c1[1], b[0], b[1]); g.stroke();
      g.strokeStyle = lin(sg * 1.2, 0, sg * 1.6, 0, [[0, DK], [0.5, MD], [1, DK]]); g.lineWidth = U * 0.08; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(c1[0], c1[1], b[0], b[1]); g.stroke(); }
    // the spinous blade, rising behind the arch, leaning back
    shape([[-0.2, -0.5], [-0.17, -1.0, -0.26, -0.78], [-0.1, -1.5], [0.06, -1.62, -0.08, -1.62], [0.2, -1.4], [0.16, -0.95, 0.2, -1.2], [0.22, -0.5]], lin(-0.25, 0, 0.25, 0, [[0, LT], [0.45, MD], [1, DK]]), DD);
    g.strokeStyle = 'rgba(60,54,64,.45)'; g.lineWidth = U * 0.02; for (let k = 0; k < 4; k++) { const a = P(-0.1 + k * 0.05, -0.6 - k * 0.1), b = P(-0.04 + k * 0.05, -1.2 - k * 0.05); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    // the transverse wings, out to each side from the arch, knobbed at the tips
    for (const sg of [-1, 1]) { shape([[sg * 0.4, -0.55], [sg * 1.0, -0.42, sg * 0.75, -0.6], [sg * 1.45, -0.18], [sg * 1.62, 0.04, sg * 1.62, -0.12], [sg * 1.38, 0.1], [sg * 0.9, -0.08, sg * 1.1, -0.06], [sg * 0.5, -0.18]], lin(0, -0.5, 0, 0.12, [[0, LT], [0.6, MD], [1, DK]]), DD);
      g.fillStyle = 'rgba(255,250,236,.5)'; const k = P(sg * 1.42, -0.12); g.beginPath(); g.ellipse(k[0], k[1], U * 0.1, U * 0.06, 0, 0, TAU); g.fill(); }
    // the neural arch, its canal a dark tunnel; the joint knobs on its shoulders
    shape([[-0.62, -0.18], [-0.56, -0.62, -0.66, -0.5], [0, -0.86, -0.36, -0.86], [0.56, -0.62, 0.36, -0.86], [0.62, -0.18, 0.66, -0.5]], lin(-0.6, 0, 0.6, 0, [[0, LT], [0.5, MD], [1, DK]]), DD);
    { const a = P(0, -0.42), gr = g.createRadialGradient(a[0], a[1] + U * 0.06, 0, a[0], a[1], U * 0.32); gr.addColorStop(0, '#05060A'); gr.addColorStop(0.7, '#1A1820'); gr.addColorStop(1, '#3A3640'); g.fillStyle = gr; g.beginPath(); g.ellipse(a[0], a[1], U * 0.3, U * 0.22, 0, 0, TAU); g.fill(); }
    for (const sg of [-1, 1]) { const a = P(sg * 0.38, -0.74); g.fillStyle = sg < 0 ? LT : MD; g.beginPath(); g.ellipse(a[0], a[1], U * 0.12, U * 0.09, 0, 0, TAU); g.fill(); g.strokeStyle = DD; g.lineWidth = U * 0.03; g.stroke(); }
    // the body: a squat drum, waisted, its lower rim worn; dark pits on its side
    shape([[-0.98, 0], [-0.86, 0.45, -0.84, 0.2], [-0.95, 0.9, -0.86, 0.72], [0.95, 0.9, 0, 1.22], [0.86, 0.45, 0.86, 0.72], [0.98, 0, 0.84, 0.2]], lin(-1, 0, 1, 0, [[0, '#D8D2C6'], [0.25, LT], [0.6, MD], [0.85, '#8A8494'], [1, '#5A5868']]), DD);
    g.fillStyle = lin(0, 0.3, 0, 1.05, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(30,26,40,.45)']]); shape([[-0.98, 0], [-0.86, 0.45, -0.84, 0.2], [-0.95, 0.9, -0.86, 0.72], [0.95, 0.9, 0, 1.22], [0.86, 0.45, 0.86, 0.72], [0.98, 0, 0.84, 0.2]], g.fillStyle);
    g.strokeStyle = 'rgba(90,84,96,.6)'; g.lineWidth = U * 0.04; { const a = P(-0.95, 0.84), b = P(0.95, 0.84), c1 = P(0, 1.14); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(c1[0], c1[1], b[0], b[1]); g.stroke(); }   // (the lower end-plate's rim)
    for (let i = 0; i < 18; i++) { const x = -0.8 + 1.6 * hh(i, 1, 91), y = 0.22 + 0.55 * hh(i, 2, 91), r = 0.018 + 0.03 * hh(i, 3, 91), a = P(x, y); g.fillStyle = `rgba(40,34,48,${(0.35 + 0.3 * hh(i, 4, 91)).toFixed(3)})`; g.beginPath(); g.ellipse(a[0], a[1], U * r, U * r * 1.3, 0, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(40,34,48,.55)'; g.lineWidth = U * 0.025; { const pts = [[0.42, 0.1], [0.36, 0.3], [0.46, 0.46], [0.38, 0.7]]; g.beginPath(); pts.forEach((p, i) => { const a = P(p[0], p[1]); if (i) g.lineTo(a[0], a[1]); else g.moveTo(a[0], a[1]); }); g.stroke(); }   // (a crack down its side)
    // the top: the worn end-plate (where the rider stands): a raised rim, a dished, porous middle
    { const a = P(0, 0); g.fillStyle = '#E9E2D2'; g.beginPath(); g.ellipse(a[0], a[1], U * 0.98, U * 0.5, 0, 0, TAU); g.fill(); g.strokeStyle = DD; g.lineWidth = U * 0.035; g.stroke();
      const gr = g.createRadialGradient(a[0] + U * 0.1, a[1] + U * 0.06, 0, a[0], a[1], U * 0.8); gr.addColorStop(0, '#BDB4A2'); gr.addColorStop(0.7, '#D8D0BE'); gr.addColorStop(1, '#ECE6D8'); g.fillStyle = gr; g.beginPath(); g.ellipse(a[0], a[1] + U * 0.02, U * 0.8, U * 0.38, 0, 0, TAU); g.fill();
      for (let i = 0; i < 70; i++) { const an = hh(i, 1, 93) * TAU, rr = Math.sqrt(hh(i, 2, 93)) * 0.74, x = Math.cos(an) * rr, y = Math.sin(an) * rr * 0.46 + 0.02, s2 = 0.012 + 0.022 * hh(i, 3, 93), b = P(x, y); g.fillStyle = `rgba(110,100,96,${(0.25 + 0.35 * hh(i, 4, 93)).toFixed(3)})`; g.beginPath(); g.ellipse(b[0], b[1], U * s2, U * s2 * 0.6, 0, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(255,252,242,.8)'; g.lineWidth = U * 0.04; g.beginPath(); g.ellipse(a[0], a[1], U * 0.9, U * 0.44, 0, Math.PI * 1.05, Math.PI * 1.75); g.stroke(); }
    return (VSP = { cv, U, OX, OY }); }
  /* (v511 ST) the jaw-tooth stepping stones, baked once: a great worn molar, its crown's four cusps round a dark fissure, enamel with
     a pearly sheen, stained and cracked down to its two roots (drawn scaled: no cost) */
  let TSP;
  function molar() { if (TSP !== undefined) return TSP; TSP = null; if (typeof document === 'undefined') return null; const U = 64, W = Math.round(U * 2.6), H = Math.round(U * 3.3), OX = W / 2, OY = U * 0.7, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); if (!g) return null;
    const P = (x, y) => [OX + x * U, OY + y * U], lin = (x0, y0, x1, y1, st) => { const a = P(x0, y0), b = P(x1, y1), gr = g.createLinearGradient(a[0], a[1], b[0], b[1]); st.forEach(([k, c]) => gr.addColorStop(k, c)); return gr; };
    const path = pts => { g.beginPath(); pts.forEach((p, i) => { const q = P(p[0], p[1]); if (p.length > 2) { const c1 = P(p[2], p[3]); g.quadraticCurveTo(c1[0], c1[1], q[0], q[1]); } else if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); };
    g.lineJoin = 'round'; const OUT = 'rgba(70,52,30,.85)';
    // the two roots, tapering, darker and stained
    for (const sg of [-1, 1]) { path([[sg * 0.12, 1.0], [sg * 0.22, 2.0, sg * 0.1, 1.6], [sg * 0.4, 2.45], [sg * 0.62, 1.9, sg * 0.56, 2.3], [sg * 0.82, 1.0, sg * 0.82, 1.4]]); g.fillStyle = lin(sg * 0.1, 0, sg * 0.85, 0, [[0, '#B8A07A'], [0.45, '#D8C49C'], [1, '#8A7450']]); g.fill(); g.strokeStyle = OUT; g.lineWidth = U * 0.035; g.stroke(); }
    // the crown's side: enamel bulging over the neck
    path([[-0.95, 0], [-0.86, 0.75, -1.02, 0.45], [-0.6, 1.08, -0.82, 1.0], [0.6, 1.08, 0, 1.18], [0.86, 0.75, 0.82, 1.0], [0.95, 0, 1.02, 0.45]]);
    g.fillStyle = lin(-1, 0, 1, 0, [[0, '#EADFC6'], [0.22, '#FFF9EC'], [0.55, '#E8DCC0'], [0.85, '#B8A27A'], [1, '#8E7852']]); g.fill();
    g.fillStyle = lin(0, 0.3, 0, 1.15, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(110,80,40,.35)']]); g.fill(); g.strokeStyle = OUT; g.lineWidth = U * 0.035; g.stroke();
    g.strokeStyle = 'rgba(255,255,248,.55)'; g.lineWidth = U * 0.05; { const a = P(-0.72, 0.15), b = P(-0.7, 0.75), c1 = P(-0.82, 0.45); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(c1[0], c1[1], b[0], b[1]); g.stroke(); }   // (the enamel's sheen)
    g.strokeStyle = 'rgba(90,66,36,.5)'; g.lineWidth = U * 0.022; { const pts = [[0.3, 0.12], [0.36, 0.4], [0.28, 0.62], [0.36, 0.95]]; g.beginPath(); pts.forEach((p, i) => { const a = P(p[0], p[1]); if (i) g.lineTo(a[0], a[1]); else g.moveTo(a[0], a[1]); }); g.stroke(); }   // (a crack)
    for (let i = 0; i < 10; i++) { const a = P(-0.7 + 1.4 * hh(i, 1, 95), 0.3 + 0.7 * hh(i, 2, 95)); g.fillStyle = `rgba(150,110,60,${(0.12 + 0.18 * hh(i, 3, 95)).toFixed(3)})`; g.beginPath(); g.ellipse(a[0], a[1], U * (0.04 + 0.08 * hh(i, 4, 95)), U * 0.04, 0, 0, TAU); g.fill(); }   // (stains)
    // the top: four worn cusps round a cross-shaped fissure (where the rider lands)
    { const a = P(0, 0); g.fillStyle = '#F2E8D2'; g.beginPath(); g.ellipse(a[0], a[1], U * 0.97, U * 0.5, 0, 0, TAU); g.fill(); g.strokeStyle = OUT; g.lineWidth = U * 0.035; g.stroke();
      for (const [ox, oy] of [[-0.42, -0.2], [0.4, -0.22], [-0.4, 0.2], [0.42, 0.18]]) { const b = P(ox, oy), gr = g.createRadialGradient(b[0] - U * 0.08, b[1] - U * 0.06, 0, b[0], b[1], U * 0.42); gr.addColorStop(0, '#FFFDF6'); gr.addColorStop(0.6, '#EDE2CA'); gr.addColorStop(1, '#C9B690'); g.fillStyle = gr; g.beginPath(); g.ellipse(b[0], b[1], U * 0.4, U * 0.2, 0, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(110,84,48,.75)'; g.lineWidth = U * 0.05; g.lineCap = 'round'; { const L1 = P(-0.75, 0.02), R1 = P(0.75, -0.02), T1 = P(0.02, -0.38), B1 = P(-0.02, 0.38), C0 = P(0, 0); g.beginPath(); g.moveTo(L1[0], L1[1]); g.quadraticCurveTo(C0[0], C0[1] + U * 0.04, R1[0], R1[1]); g.moveTo(T1[0], T1[1]); g.quadraticCurveTo(C0[0] + U * 0.05, C0[1], B1[0], B1[1]); g.stroke(); }
      g.fillStyle = 'rgba(80,58,30,.6)'; for (const [ox, oy] of [[-0.12, -0.02], [0.18, 0.04], [0.02, 0.16]]) { const b = P(ox, oy); g.beginPath(); g.arc(b[0], b[1], U * 0.035, 0, TAU); g.fill(); } }
    return (TSP = { cv, U, OX, OY }); }
  function pillar(c, kind, x, yt, rx, h, k, t, ph) { const ry = rx * 0.5, yb2 = yt + h;
    if (kind === 'spine') { const bob = Math.sin(t * 1.8 + ph) * rx * 0.15, V = vertebra(), y = yt + bob; c.globalCompositeOperation = 'lighter'; glowA(c, x, yt + rx * 1.3, rx * 1.7, '124,255,106', 0.32 + 0.4 * k); glowA(c, x, yt + rx * 0.9, rx * 0.8, '190,255,170', 0.18 + 0.3 * k); c.globalCompositeOperation = 'source-over';
      c.fillStyle = 'rgba(10,14,24,.4)'; c.beginPath(); c.ellipse(x, yt + rx * 1.9, rx * 0.9, ry * 0.5, 0, 0, TAU); c.fill();
      if (V) { const sc = rx * 0.82 / (V.U * 0.98); c.drawImage(V.cv, x - V.OX * sc, y - V.OY * sc, V.cv.width * sc, V.cv.height * sc); }   /* (v511 SV) */
      else { boneSeg(c, x - rx * 1.05, y + rx * 0.05, x + rx * 1.05, y + rx * 0.05, rx * 0.32, '#C8CCD6'); c.fillStyle = '#E2E6EE'; c.beginPath(); c.ellipse(x, y, rx * 0.66, ry * 0.95, 0, 0, TAU); c.fill(); }
      if (t > 0 && !lowFx()) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const u = (t * 0.35 + i / 3 + ph * 0.1) % 1; glowA(c, x + Math.sin(t * 1.3 + i * 2.1 + ph) * rx * 0.5, y + rx * (1.0 + 0.9 * u), rx * (0.22 + 0.1 * (1 - u)), '150,255,140', 0.35 * Math.sin(u * Math.PI)); } c.globalCompositeOperation = 'source-over'; }   // (grave-light dripping off it)
      if (k > 0.02) { c.globalCompositeOperation = 'lighter'; glowA(c, x, y, rx * 2, '160,255,150', 0.6 * k); c.globalCompositeOperation = 'source-over'; } return; }
    const C = kind === 'tooth' ? ['#F6ECD4', '#CDBA90', '#8A7650', '#FFF8E8'] : ['#E08A52', '#B0502E', '#6A2616', '#F0A070'], Lb = Math.min(h, rx * 2.6), yb3 = yt + Lb;
    const gr = c.createLinearGradient(x - rx, 0, x + rx, 0); gr.addColorStop(0, C[0]); gr.addColorStop(0.55, C[1]); gr.addColorStop(1, C[2]);
    const tail = (w) => { const gt = c.createLinearGradient(0, yb3, 0, yb3 + rx * 1.6); gt.addColorStop(0, kind === 'tooth' ? 'rgba(160,130,90,.8)' : 'rgba(150,60,30,.8)'); gt.addColorStop(1, 'rgba(150,60,30,0)'); c.fillStyle = gt; c.beginPath(); c.moveTo(x - w, yb3 - 1); c.lineTo(x + w, yb3 - 1); c.lineTo(x + w * 0.5, yb3 + rx * 1.6); c.lineTo(x - w * 0.5, yb3 + rx * 1.6); c.closePath(); c.fill(); };
    if (kind === 'tooth' && molar()) { const M = molar(), sc = rx * 0.97 / (M.U * 0.97); tail(rx * 0.5); c.drawImage(M.cv, x - M.OX * sc, yt - M.OY * sc, M.cv.width * sc, M.cv.height * sc); }   /* (v511 ST) */
    else if (kind === 'tooth') { tail(rx * 0.5); c.fillStyle = gr; c.beginPath(); c.moveTo(x - rx * 0.95, yt); c.bezierCurveTo(x - rx * 0.95, yt + Lb * 0.4, x - rx * 0.55, yt + Lb * 0.6, x - rx * 0.5, yb3); c.lineTo(x - rx * 0.12, yb3); c.lineTo(x, yt + Lb * 0.7); c.lineTo(x + rx * 0.12, yb3); c.lineTo(x + rx * 0.5, yb3); c.bezierCurveTo(x + rx * 0.55, yt + Lb * 0.6, x + rx * 0.95, yt + Lb * 0.4, x + rx * 0.95, yt); c.closePath(); c.fill();   // (a great molar: its crown worn flat, its two roots)
      c.fillStyle = C[3]; c.beginPath(); c.ellipse(x, yt, rx * 0.97, ry, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(150,126,86,.45)'; for (const [ox, oy] of [[-0.38, -0.12], [0.36, -0.14], [-0.34, 0.16], [0.36, 0.14]]) { c.beginPath(); c.ellipse(x + ox * rx, yt + oy * ry * 2, rx * 0.26, ry * 0.32, 0, 0, TAU); c.fill(); } c.strokeStyle = 'rgba(150,126,86,.6)'; c.lineWidth = Math.max(1, rx * 0.05); c.beginPath(); c.moveTo(x - rx * 0.6, yt); c.lineTo(x + rx * 0.6, yt); c.moveTo(x, yt - ry * 0.7); c.lineTo(x, yt + ry * 0.7); c.stroke(); }
    else { const nk = rx * 0.42, bs = rx * 0.82; tail(bs); c.fillStyle = gr; c.beginPath(); c.moveTo(x - nk, yt + ry * 0.6); c.bezierCurveTo(x - nk * 1.3, yt + Lb * 0.35, x - bs * 0.7, yt + Lb * 0.5, x - bs, yb3); c.lineTo(x + bs, yb3); c.bezierCurveTo(x + bs * 0.7, yt + Lb * 0.5, x + nk * 1.3, yt + Lb * 0.35, x + nk, yt + ry * 0.6); c.closePath(); c.fill();   // (a hoodoo: a red pillar pinched at the neck under its wide dark caprock)
      c.strokeStyle = 'rgba(90,24,10,.4)'; c.lineWidth = Math.max(1, rx * 0.06); for (let s = 1; s < 4; s++) { const yy = yt + ry * 0.6 + (Lb - ry * 0.6) * s / 4, w = lerp(nk, bs, s / 4) * 0.98; c.beginPath(); c.moveTo(x - w, yy); c.quadraticCurveTo(x, yy + ry * 0.35, x + w, yy); c.stroke(); }
      c.fillStyle = '#4A1A0C'; c.beginPath(); c.ellipse(x, yt + ry * 0.45, rx * 1.08, ry * 0.95, 0, 0, TAU); c.fill(); c.fillStyle = '#7A3A22'; c.beginPath(); c.ellipse(x, yt, rx * 1.08, ry, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(240,170,120,.35)'; c.beginPath(); c.ellipse(x - rx * 0.2, yt - ry * 0.2, rx * 0.6, ry * 0.45, 0, 0, TAU); c.fill(); }
    if (k > 0.02) { c.globalCompositeOperation = 'lighter'; glowA(c, x, yt, rx * 2, kind === 'tooth' ? '255,230,180' : '255,150,100', 0.6 * k); c.globalCompositeOperation = 'source-over'; } }
  const DGAUGE = { rib: '#E8B060', hand: '#7CFF6A', devil: '#FFB08A', hglass: '#E8CF8E', fold: '#9FD0FF', cog: '#E8CF8E', shard: '#E4EAFF' };
  /* the swings: a giant fossil fang hung in the dusk on a rope of bone beads; a cage of soulfire on a ghostly chain */
  function dsZip(c, X, dev, T, R, me) { const t = tT(X), mv = still() ? 0 : 1, st = dev.st || {}, riding = R && R.dev === dev && R.kind === 'zip' && me, fang = dev.g === 'fang';
    const P = scr(X, { x: (dev.a.tx + dev.b.tx) / 2, y: (dev.a.ty + dev.b.ty) / 2, z: Math.max(dev.a.z, dev.b.z) + 1.4 + dev.len * 0.22 }), Q = riding ? [X.sx(me.x), X.sy(me.y) - ((me.z || 0) + petH(me) * 0.9) * T] : scr(X, cablePt(dev, clamp(st.u ?? 0.5, 0, 1))), hot = riding && R.pumped ? 1 : 0, col = fang ? '98,191,201' : '124,255,106';
    if (fang) { const top = P[1] - T * 3.6, gr = c.createLinearGradient(0, top, 0, P[1]); gr.addColorStop(0, 'rgba(230,220,194,0)'); gr.addColorStop(0.3, '#D8CAA4'); gr.addColorStop(1, '#F6EED8'); c.fillStyle = gr;
      c.beginPath(); c.moveTo(P[0] - T * 0.55, top); c.quadraticCurveTo(P[0] - T * 0.5, P[1] - T * 1.3, P[0] + T * 0.04, P[1] - T * 0.12); c.quadraticCurveTo(P[0] + T * 0.22, P[1] - T * 1.5, P[0] + T * 0.5, top); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(90,70,40,.5)'; c.lineWidth = Math.max(1, T * 0.03); c.stroke(); c.strokeStyle = 'rgba(255,255,245,.6)'; c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); c.moveTo(P[0] - T * 0.3, P[1] - T * 2.4); c.quadraticCurveTo(P[0] - T * 0.25, P[1] - T * 1.1, P[0] - T * 0.02, P[1] - T * 0.35); c.stroke();
      c.strokeStyle = '#62BFC9'; c.lineWidth = Math.max(1.5, T * 0.07); c.beginPath(); c.moveTo(P[0] - T * 0.3, P[1] - T * 0.95); c.lineTo(P[0] + T * 0.22, P[1] - T * 0.95); c.stroke();   // (a band of cyan crystal round it)
      c.globalCompositeOperation = 'lighter'; glowA(c, P[0], P[1] - T * 0.9, T * (0.6 + 0.3 * hot), col, 0.3 + 0.35 * hot); c.globalCompositeOperation = 'source-over';
      const n = Math.max(4, Math.round(Math.hypot(Q[0] - P[0], Q[1] - P[1]) / (T * 0.16))); c.strokeStyle = 'rgba(120,96,60,.7)'; c.lineWidth = Math.max(1, T * 0.025); c.beginPath(); c.moveTo(P[0], P[1] - T * 0.12); c.lineTo(Q[0], Q[1]); c.stroke();
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, lx = lerp(P[0], Q[0], u), ly = lerp(P[1] - T * 0.12, Q[1], u); if (i % 3 === 2) { c.fillStyle = hot ? '#B8F4FA' : '#62BFC9'; c.beginPath(); c.arc(lx, ly, T * 0.055, 0, TAU); c.fill(); } else { c.fillStyle = BONE; c.beginPath(); c.ellipse(lx, ly, T * 0.06, T * 0.045, Math.atan2(Q[1] - P[1], Q[0] - P[0]), 0, TAU); c.fill(); } } }   // (the rope: bone beads, a crystal every third)
    else { c.strokeStyle = 'rgba(124,255,106,.25)'; c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.moveTo(P[0] - T * 0.3, P[1] - T * 0.9); c.lineTo(P[0] - T * 0.3, P[1] - T * 3.6); c.moveTo(P[0] + T * 0.3, P[1] - T * 0.9); c.lineTo(P[0] + T * 0.3, P[1] - T * 3.6); c.stroke();   // (the cage of soulfire hung from chains into the dark)
      c.globalCompositeOperation = 'lighter'; glowA(c, P[0], P[1] - T * 0.55, T * (0.75 + 0.15 * (mv ? Math.sin(t * 5) : 0) + 0.3 * hot), col, 0.45 + 0.35 * hot); c.globalCompositeOperation = 'source-over';
      c.strokeStyle = '#2A2E3A'; c.lineWidth = Math.max(1.5, T * 0.05); for (let k = 0; k < 5; k++) { const bx = P[0] - T * 0.3 + k * T * 0.15; c.beginPath(); c.moveTo(bx, P[1] - T * 0.95); c.lineTo(bx, P[1] - T * 0.15); c.stroke(); } c.beginPath(); c.ellipse(P[0], P[1] - T * 0.95, T * 0.32, T * 0.1, 0, 0, TAU); c.ellipse(P[0], P[1] - T * 0.15, T * 0.32, T * 0.1, 0, 0, TAU); c.stroke();
      c.fillStyle = 'rgba(214,255,200,.95)'; c.beginPath(); c.arc(P[0], P[1] - T * 0.55, T * 0.1, 0, TAU); c.fill(); c.fillStyle = '#0A140E'; for (const o of [-1, 1]) { c.beginPath(); c.arc(P[0] + o * T * 0.04, P[1] - T * 0.57, T * 0.025, 0, TAU); c.fill(); }   // (the soul inside, a little skull of light)
      const n = Math.max(4, Math.round(Math.hypot(Q[0] - P[0], Q[1] - P[1]) / (T * 0.22))), ang = Math.atan2(Q[1] - P[1], Q[0] - P[0]); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, lx = lerp(P[0], Q[0], u), ly = lerp(P[1] - T * 0.15, Q[1], u); c.save(); c.translate(lx, ly); c.rotate(ang); c.strokeStyle = `rgba(124,255,106,${(0.45 + 0.4 * hot).toFixed(3)})`; c.lineWidth = Math.max(1.5, T * 0.06); c.beginPath(); if (i % 2) { c.moveTo(-T * 0.1, 0); c.lineTo(T * 0.1, 0); } else c.ellipse(0, 0, T * 0.13, T * 0.065, 0, 0, TAU); c.stroke(); c.restore(); }
      c.globalCompositeOperation = 'source-over'; }
    if (!riding) { c.strokeStyle = fang ? '#62BFC9' : '#7CFF6A'; c.lineWidth = Math.max(1.5, T * 0.06); c.beginPath(); c.arc(Q[0], Q[1] + T * 0.08, T * 0.1, Math.PI * 0.1, Math.PI * 1.6); c.stroke(); }
    if (riding && hot && mv && !lowFx()) { c.fillStyle = fang ? '#B8F4FA' : '#C8FFC0'; for (let i = 0; i < 6; i++) { const k = (t * 3 + i / 6) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.arc(Q[0] + (hh(i, 5, 281) - 0.5) * T * 0.6, Q[1] + k * T * 0.6, Math.max(1, T * 0.04), 0, TAU); c.fill(); } c.globalAlpha = 1; }
    return true; }
  const BEND = { whirl: whirlPad, piston: pistonPad, hook: hookEnd, cart: cartEnd, bolt: boltEnd, spout: spoutEnd, rope: ropeEnd, glide: glideEnd, geyser: geyserEnd, steam: steamEnd, cannon: cannonEnd, surf: surfEnd, slide: slideEnd, chain: chainEnd, stones: stonesEnd,   // v508 RZ: the caldera's seven
    worm: wormEnd, coffin: coffinEnd, rib: ribEnd, hand: handEnd, tooth: stoneEnd('tooth'), hoodoo: stoneEnd('hoodoo'), spine: stoneEnd('spine'), fang: fangEnd, soul: soulEnd, tumble: tumbleEnd, wyrm: wyrmEnd, prism: prismEnd, devil: devilEnd };   // v509 DS: the desert's thirteen
  /* (under the pets: the whirlpool's current across the deep, the ore cart's rail on its trestles) */
  function belTrack2D(c, X, S, T) { const t = tT(X), mv = still() ? 0 : 1;
    for (const d of S.devs) {
      if (DTRK[d.g]) { try { DTRK[d.g](c, X, d, T, t, mv); } catch (e) {} continue; }   // v509 DS
      if (XR.tracks[d.g]) { try { XR.tracks[d.g](c, X, d, T, t, mv); } catch (e) {} continue; }   // v521 SR
      if (d.g === 'slide') { const n = Math.max(10, Math.round(d.len * 3)), dx = d.b.x - d.a.x, dy = d.b.y - d.a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L * 0.3, ny = dx / L * 0.3 * 0.5;   /* v508 RZ: the frozen chute: icy struts down into the lava, a steel-blue trough of ice, a white sheen sliding along */
        for (let i = 2; i < n - 1; i += 4) { const P = zoomPt(d, i / n), p = scr(X, P), hg = (P.z + 1.4) * T, gr = c.createLinearGradient(0, p[1], 0, p[1] + hg); gr.addColorStop(0, '#5A7090'); gr.addColorStop(1, 'rgba(60,80,110,0)'); c.fillStyle = gr; c.fillRect(p[0] - T * 0.07, p[1], T * 0.14, hg); }
        c.lineCap = 'round'; c.lineJoin = 'round'; const mid = () => { c.beginPath(); for (let i = 0; i <= n; i++) { const p = scr(X, zoomPt(d, i / n)); if (i) c.lineTo(p[0], p[1] + T * 0.06); else c.moveTo(p[0], p[1] + T * 0.06); } };
        mid(); c.strokeStyle = '#26364E'; c.lineWidth = T * 0.62; c.stroke(); c.strokeStyle = '#86C0EA'; c.lineWidth = T * 0.44; c.stroke(); c.strokeStyle = 'rgba(232,246,255,.75)'; c.lineWidth = Math.max(1, T * 0.08); c.stroke();
        for (const s2 of [-1, 1]) { c.beginPath(); for (let i = 0; i <= n; i++) { const P = zoomPt(d, i / n), p = scr(X, { x: P.x + nx * s2, y: P.y + ny * s2, z: P.z }); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.strokeStyle = 'rgba(214,238,255,.9)'; c.lineWidth = Math.max(1, T * 0.05); c.stroke(); }
        if (mv) { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = Math.max(1, T * 0.06); for (let k = 0; k < 3; k++) { const u = (t * 0.45 + k / 3) % 1, a = scr(X, zoomPt(d, u)), b = scr(X, zoomPt(d, Math.min(1, u + 0.04))); c.beginPath(); c.moveTo(a[0], a[1] + T * 0.06); c.lineTo(b[0], b[1] + T * 0.06); c.stroke(); } }
        continue; }
      if (d.g === 'whirl') { const n = Math.max(5, Math.round(d.len * 1.4)); c.lineCap = 'round'; for (let i = 0; i < n; i++) { const u = ((i + t * 0.8 * mv) / n) % 1, u2 = Math.min(1, u + 0.5 / n), p = scr(X, zoomPt(d, u)), q = scr(X, zoomPt(d, u2)), al = 0.55 * Math.sin(u * Math.PI); c.strokeStyle = `rgba(160,236,244,${al.toFixed(3)})`; c.lineWidth = Math.max(1, T * 0.07); c.beginPath(); c.moveTo(p[0], p[1] + T * 0.2); c.lineTo(q[0], q[1] + T * 0.2); c.stroke(); } }
      else if (d.g === 'cart') { const n = Math.max(8, Math.round(d.len * 3)), dx = d.b.x - d.a.x, dy = d.b.y - d.a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L * 0.22, ny = dx / L * 0.22 * 0.5;
        for (let i = 0; i <= n; i += 4) { const P = zoomPt(d, i / n), p = scr(X, P); if (i === 0 || i >= n) continue; const gr = c.createLinearGradient(0, p[1], 0, p[1] + (P.z + 1.2) * T); gr.addColorStop(0, '#4A3424'); gr.addColorStop(1, 'rgba(74,52,36,0)'); c.fillStyle = gr; c.fillRect(p[0] - T * 0.06, p[1], T * 0.12, (P.z + 1.2) * T); }   // (the trestles, down into the dark)
        c.strokeStyle = '#3A2818'; c.lineWidth = Math.max(1, T * 0.07); c.beginPath(); for (let i = 0; i <= n; i++) { const P = zoomPt(d, i / n), p = scr(X, P), a = scr(X, { x: P.x - nx * 1.4, y: P.y - ny * 1.4, z: P.z }), b = scr(X, { x: P.x + nx * 1.4, y: P.y + ny * 1.4, z: P.z }); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.stroke();   // (the sleepers)
        for (const s of [-1, 1]) { c.beginPath(); for (let i = 0; i <= n; i++) { const P = zoomPt(d, i / n), p = scr(X, { x: P.x + nx * s, y: P.y + ny * s, z: P.z }); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.strokeStyle = '#1A1412'; c.lineWidth = Math.max(1.5, T * 0.06); c.stroke(); c.strokeStyle = 'rgba(220,200,170,.55)'; c.lineWidth = Math.max(1, T * 0.022); c.stroke(); } } }
    { const R = ride(S), me = X.me; if (R && me && R.play) try { calUnder2D(c, X, S, T, R, me, t, mv); } catch (e) {} } }   // v508 RZ
  /* (over the pets: the zip lines' own cables, and the riders' kit) */
  function belZip2D(c, X, S, dev, T, R, me) { const g0 = dev.g; if (g0 === 'fang' || g0 === 'soul') return dsZip(c, X, dev, T, R, me); if (XR.zip[g0]) { try { return XR.zip[g0](c, X, dev, T, R, me); } catch (e) { return false; } } if (g0 !== 'hook' && g0 !== 'bolt' && g0 !== 'rope' && g0 !== 'chain') return false; const t = tT(X), mv = still() ? 0 : 1, st = dev.st || {}, riding = R && R.dev === dev && R.kind === 'zip' && me;
    const grip = (p) => (riding ? [X.sx(me.x), X.sy(me.y) - ((me.z || 0) + petH(me) * 0.9) * T] : [p[0], p[1] + T * 0.62]);
    if (g0 === 'rope') { const P = scr(X, { x: (dev.a.tx + dev.b.tx) / 2, y: (dev.a.ty + dev.b.ty) / 2, z: Math.max(dev.a.z, dev.b.z) + 1.4 + dev.len * 0.22 }), Q = riding ? grip() : scr(X, cablePt(dev, clamp(st.u ?? 0.5, 0, 1)));
      c.strokeStyle = 'rgba(200,200,220,.35)'; c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); c.moveTo(P[0] - T * 0.45, P[1] - T * 1.0); c.lineTo(P[0] - T * 0.45, P[1] - T * 3.6); c.moveTo(P[0] + T * 0.45, P[1] - T * 1.0); c.lineTo(P[0] + T * 0.45, P[1] - T * 3.6); c.stroke();   // (the chains up into the storm)
      c.fillStyle = '#3A2818'; c.fillRect(P[0] - T * 0.6, P[1] - T * 1.05, T * 1.2, T * 0.14);
      const ang = clamp(Math.atan2(Q[0] - P[0], Q[1] - P[1]) * 0.35, -0.5, 0.5); c.save(); c.translate(P[0], P[1] - T * 0.95); c.rotate(-ang); const r = T * 0.58;
      const gr = c.createLinearGradient(-r, 0, r, 0); gr.addColorStop(0, '#6A4418'); gr.addColorStop(0.35, '#F2D08A'); gr.addColorStop(0.6, '#C8923E'); gr.addColorStop(1, '#5A3A14'); c.fillStyle = gr;
      c.beginPath(); c.moveTo(-r * 0.3, 0); c.quadraticCurveTo(-r * 0.42, r * 0.2, -r * 0.55, r * 0.6); c.quadraticCurveTo(-r * 0.62, r * 0.85, -r, r * 1.05); c.lineTo(r, r * 1.05); c.quadraticCurveTo(r * 0.62, r * 0.85, r * 0.55, r * 0.6); c.quadraticCurveTo(r * 0.42, r * 0.2, r * 0.3, 0); c.closePath(); c.fill();
      c.fillStyle = '#4A2E10'; c.beginPath(); c.ellipse(0, r * 1.05, r, r * 0.16, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,240,200,.7)'; c.lineWidth = Math.max(1, T * 0.025); c.beginPath(); c.moveTo(-r * 0.7, r * 0.75); c.quadraticCurveTo(0, r * 0.82, r * 0.7, r * 0.75); c.stroke(); c.restore();
      if (riding) { c.globalCompositeOperation = 'lighter'; const k = 0.5 + 0.5 * Math.sin(t * 6); const g2 = c.createRadialGradient(P[0], P[1] - T * 0.4, 0, P[0], P[1] - T * 0.4, T * (0.8 + 0.4 * k)); g2.addColorStop(0, 'rgba(255,230,160,.35)'); g2.addColorStop(1, 'rgba(255,230,160,0)'); c.fillStyle = g2; c.beginPath(); c.arc(P[0], P[1] - T * 0.4, T * (0.8 + 0.4 * k), 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; }
      c.strokeStyle = '#5A3E22'; c.lineWidth = Math.max(1.5, T * 0.08); c.beginPath(); c.moveTo(P[0], P[1] - T * 0.1); c.lineTo(Q[0], Q[1]); c.stroke(); c.setLineDash([T * 0.1, T * 0.07]); c.strokeStyle = '#E8C88A'; c.lineWidth = Math.max(1, T * 0.035); c.stroke(); c.setLineDash([]);
      if (!riding) { c.fillStyle = '#C8402E'; c.beginPath(); c.arc(Q[0], Q[1], T * 0.1, 0, TAU); c.fill(); }   // (the sally: the rope's red grip)
      return true; }
    if (g0 === 'chain') { const P = scr(X, { x: (dev.a.tx + dev.b.tx) / 2, y: (dev.a.ty + dev.b.ty) / 2, z: Math.max(dev.a.z, dev.b.z) + 1.4 + dev.len * 0.22 }), Q = riding ? grip() : scr(X, cablePt(dev, clamp(st.u ?? 0.5, 0, 1))), hot = riding && R.pumped ? 1 : 0;   /* v508 RZ: the fire chain: an iron ring hung from chains up into the smoke, a brazier on it, a chain of glowing links down to the grip */
      c.strokeStyle = 'rgba(70,46,40,.5)'; c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.moveTo(P[0] - T * 0.42, P[1] - T * 0.9); c.lineTo(P[0] - T * 0.42, P[1] - T * 3.6); c.moveTo(P[0] + T * 0.42, P[1] - T * 0.9); c.lineTo(P[0] + T * 0.42, P[1] - T * 3.6); c.stroke();
      c.strokeStyle = '#2A1C18'; c.lineWidth = Math.max(2, T * 0.12); c.beginPath(); c.ellipse(P[0], P[1] - T * 0.85, T * 0.5, T * 0.16, 0, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,120,50,.55)'; c.lineWidth = Math.max(1, T * 0.03); c.stroke();
      c.globalCompositeOperation = 'lighter'; glowA(c, P[0], P[1] - T * 1.05, T * (0.8 + 0.2 * (mv ? Math.sin(t * 9) : 0)), '255,130,40', 0.35 + 0.3 * hot); c.globalCompositeOperation = 'source-over';
      const n = Math.max(4, Math.round(Math.hypot(Q[0] - P[0], Q[1] - P[1]) / (T * 0.22))), ang = Math.atan2(Q[1] - P[1], Q[0] - P[0]); c.lineCap = 'round';
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, lx = P[0] + (Q[0] - P[0]) * u, ly = P[1] - T * 0.8 * (1 - u) + (Q[1] - P[1]) * u; c.save(); c.translate(lx, ly); c.rotate(ang); c.strokeStyle = hot ? (i % 2 ? '#FF7A2A' : '#FFB060') : (i % 2 ? '#3A2A26' : '#5E4840'); c.lineWidth = Math.max(1.5, T * 0.07); c.beginPath(); if (i % 2) { c.moveTo(-T * 0.1, 0); c.lineTo(T * 0.1, 0); } else c.ellipse(0, 0, T * 0.14, T * 0.07, 0, 0, TAU); c.stroke(); c.restore(); }
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,110,40,${(0.22 + 0.4 * hot).toFixed(3)})`; c.lineWidth = Math.max(1, T * 0.26); c.beginPath(); c.moveTo(P[0], P[1] - T * 0.8); c.lineTo(Q[0], Q[1]); c.stroke(); c.globalCompositeOperation = 'source-over';
      if (!riding) { c.strokeStyle = '#FF8A3C'; c.lineWidth = Math.max(1.5, T * 0.06); c.beginPath(); c.arc(Q[0], Q[1] + T * 0.08, T * 0.1, Math.PI * 0.1, Math.PI * 1.6); c.stroke(); }   // (the hook to grab)
      if (riding && hot && mv && !lowFx()) { c.fillStyle = '#FFC060'; for (let i = 0; i < 6; i++) { const k = (t * 3 + i / 6) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.arc(Q[0] + (hh(i, 5, 281) - 0.5) * T * 0.6, Q[1] + k * T * 0.6, Math.max(1, T * 0.04), 0, TAU); c.fill(); } c.globalAlpha = 1; }
      return true; }
    const n = 22, path = () => { c.beginPath(); for (let i = 0; i <= n; i++) { const p = scr(X, cablePt(dev, i / n)); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } }, u = clamp(st.u || 0, 0, 1), p = scr(X, cablePt(dev, u)), G = grip(p);
    if (g0 === 'hook') { path(); c.strokeStyle = '#201A16'; c.lineWidth = Math.max(1.5, T * 0.085); c.stroke(); c.setLineDash([T * 0.11, T * 0.07]); c.strokeStyle = '#9A7A54'; c.lineWidth = Math.max(1, T * 0.045); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#3A2E24'; c.fillRect(p[0] - T * 0.2, p[1] - T * 0.09, T * 0.4, T * 0.19); c.fillStyle = '#E0A050'; c.beginPath(); c.arc(p[0] - T * 0.1, p[1] - T * 0.07, T * 0.06, 0, TAU); c.arc(p[0] + T * 0.1, p[1] - T * 0.07, T * 0.06, 0, TAU); c.fill();
      c.strokeStyle = '#5A4A3A'; c.lineWidth = Math.max(1, T * 0.045); c.setLineDash([T * 0.06, T * 0.04]); c.beginPath(); c.moveTo(p[0], p[1] + T * 0.1); c.lineTo(G[0], G[1] - T * 0.08); c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#D8D0C0'; c.lineWidth = Math.max(1.5, T * 0.075); c.beginPath(); c.moveTo(G[0], G[1] - T * 0.1); c.lineTo(G[0], G[1] + T * 0.06); c.arc(G[0] - T * 0.11, G[1] + T * 0.06, T * 0.11, 0, Math.PI * 0.95); c.stroke();
      if (riding && st.spark > 0.05 && mv) { c.fillStyle = 'rgba(255,190,110,.9)'; for (let i = 0; i < 5; i++) { const k = (t * 3 + i / 5) % 1; c.beginPath(); c.arc(p[0] - Math.cos(R.dir || 0) * T * 0.4 * k, p[1] + k * T * 0.3, T * 0.03, 0, TAU); c.fill(); } }
      return true; }
    // the lightning arc: a new jagged path a few times a second, a blue halo, a white core
    const sd = mv ? Math.floor(t * 14) : 1, J = []; for (let i = 0; i <= n; i++) { const q = scr(X, cablePt(dev, i / n)), e = Math.sin(i / n * Math.PI) * T * 0.32; J.push([q[0] + (hh(i, sd, 241) - 0.5) * e, q[1] + (hh(i, sd, 243) - 0.5) * e]); }
    const lit = riding ? 1 : 0.55 + 0.35 * (mv ? hh(sd, 3, 245) : 0.5); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'miter';
    for (const [wk, ak, col] of [[0.32, 0.16, '120,150,255'], [0.11, 0.45, '180,205,255'], [0.035, 0.95, '255,255,255']]) { c.strokeStyle = `rgba(${col},${(ak * lit).toFixed(3)})`; c.lineWidth = Math.max(1, T * wk); c.beginPath(); J.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.stroke(); }
    if (mv && !lowFx()) { c.strokeStyle = `rgba(200,220,255,${(0.6 * lit).toFixed(3)})`; c.lineWidth = Math.max(1, T * 0.02); for (let b = 0; b < 2; b++) { const i0 = 3 + Math.floor(hh(b, sd, 247) * (n - 6)); let [bx, by] = J[i0]; c.beginPath(); c.moveTo(bx, by); for (let k = 0; k < 3; k++) { bx += (hh(k, sd + b, 249) - 0.5) * T * 0.5; by += hh(k, sd + b, 251) * T * 0.25; c.lineTo(bx, by); } c.stroke(); } }   // (forks off the arc)
    const ball = riding ? G : p; const g2 = c.createRadialGradient(ball[0], ball[1], 0, ball[0], ball[1], T * 0.55); g2.addColorStop(0, 'rgba(230,240,255,.8)'); g2.addColorStop(0.3, 'rgba(160,190,255,.35)'); g2.addColorStop(1, 'rgba(160,190,255,0)'); c.fillStyle = g2; c.beginPath(); c.arc(ball[0], ball[1], T * 0.55, 0, TAU); c.fill();
    if (riding && mv) { c.strokeStyle = 'rgba(235,242,255,.9)'; c.lineWidth = Math.max(1, T * 0.025); for (let b = 0; b < 3; b++) { let bx = G[0], by = G[1]; const a = hh(b, sd, 253) * TAU; c.beginPath(); c.moveTo(bx, by); for (let k = 0; k < 3; k++) { bx += Math.cos(a) * T * 0.16 + (hh(k, sd + b, 255) - 0.5) * T * 0.12; by += Math.sin(a) * T * 0.16 + (hh(k, sd + b, 257) - 0.5) * T * 0.12; c.lineTo(bx, by); } c.stroke(); } }
    c.globalCompositeOperation = 'source-over'; c.lineJoin = 'round'; return true; }
  function belRide2D(c, X, S, T) { const R = ride(S), me = X.me; if (!R || !me) return; const t = tT(X), mv = still() ? 0 : 1, gx = X.sx(me.x), gy = X.sy(me.y) - (me.z || 0) * T;
    if (R.play) { try { c.save(); calOver2D(c, X, S, T, R, me, t, mv); dsOver(c, X, S, T, R, me, t, mv); } catch (e) {} finally { c.restore(); } }   // v508 RZ; v509 DS
    if (R.whirl) { c.save(); c.lineCap = 'round'; for (let k = 0; k < 3; k++) { const rx = T * (0.45 + 0.22 * k), ry = rx * 0.42, a0 = -t * (6 - k) * mv + k; c.strokeStyle = `rgba(170,240,248,${(0.8 - 0.22 * k).toFixed(3)})`; c.lineWidth = Math.max(1, T * (0.075 - 0.015 * k)); c.beginPath(); c.ellipse(gx, gy + T * 0.05, rx, ry, 0, a0, a0 + Math.PI * 1.3); c.stroke(); }
      if (mv && !lowFx()) { c.fillStyle = 'rgba(220,250,255,.85)'; for (let i = 0; i < 8; i++) { const k = (t * 1.4 + i / 8) % 1, a = i * 0.785 + t * 5; c.globalAlpha = 1 - k; c.beginPath(); c.arc(gx + Math.cos(a) * T * (0.5 + 0.4 * k), gy - k * T * 0.8 + Math.sin(a) * T * 0.15, Math.max(0.8, T * 0.04), 0, TAU); c.fill(); } c.globalAlpha = 1; } c.restore(); }
    else if (R.cart && (R.ph === 'zoom' || R.ph === 'glide')) { cart(c, gx, gy - T * 0.16, T * 1.1, false, t, mv); if (mv && !lowFx()) { c.fillStyle = 'rgba(255,190,110,.9)'; for (let i = 0; i < 6; i++) { const k = (t * 4 + i / 6) % 1, s = i % 2 ? 1 : -1; c.globalAlpha = 1 - k; c.beginPath(); c.arc(gx + s * T * 0.28 - Math.cos(R.dir || 0) * T * 0.6 * k, gy + T * 0.26 + k * T * 0.2, T * 0.03, 0, TAU); c.fill(); } c.globalAlpha = 1; } }
    else if (R.cart) { cart(c, gx, gy - T * 0.16, T * 1.1, false, t, mv); }
    else if (R.kite) { const hgx = gx, hgy = gy - petH(me) * 0.9 * T, sw = R.sway || 0, kx = hgx + Math.sin(sw) * T * 1.1 + T * 0.2, ky = hgy - Math.cos(sw) * T * 1.4; c.strokeStyle = 'rgba(240,230,210,.8)'; c.lineWidth = Math.max(1, T * 0.025); c.beginPath(); c.moveTo(hgx, hgy); c.lineTo(kx, ky + T * 0.5); c.stroke(); kite(c, kx, ky, T * 0.6, sw * 0.8 + 0.1, t, mv);
      if (mv && !lowFx()) { c.strokeStyle = 'rgba(220,230,255,.5)'; c.lineWidth = Math.max(1, T * 0.02); for (let i = 0; i < 5; i++) { const k = (t * 1.2 + i / 5) % 1, ax = kx - Math.cos(R.dir || 0) * T * 2.4 * k + (i - 2) * T * 0.2, ay = ky + (i - 2) * T * 0.25; c.globalAlpha = 1 - k; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax - Math.cos(R.dir || 0) * T * 0.6, ay - Math.sin(R.dir || 0) * T * 0.3); c.stroke(); } c.globalAlpha = 1; } } }
  const LSP = {};
  function lavaSprite(land) { if (LSP[land] !== undefined) return LSP[land]; LSP[land] = false; if (typeof document === 'undefined') return false; const P = GPAL[land]; if (!P || !P.lava) return false; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); if (!g) return false;   /* v508 RZ: the lava's glow at a cliff's foot, laid with lighter */
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, rgbS(P.hotC, 0.55)); gr.addColorStop(0.35, rgbS(P.crack, 0.35)); gr.addColorStop(1, rgbS(P.crack, 0)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); LSP[land] = cv; return cv; }
  const SMK = new Map(); function smokeSprite(PG) { if (typeof document === 'undefined') return null; let cv = SMK.get(PG); if (cv !== undefined) return cv; cv = null; try { cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), col = PG.ice ? '228,238,248' : PG.crystal ? '118,70,98' : '92,78,72';   /* v518 RW: (a soft lumpy puff, made once a palette) */
      for (let q = 0; q < 6; q++) { const a = q * 1.05, x = 32 + Math.cos(a) * 9 * (q % 2 ? 1 : 0.6), y = 34 + Math.sin(a) * 7, r = 14 + (q % 3) * 3, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${col},.42)`); gr.addColorStop(0.6, `rgba(${col},.16)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); } } catch (e) { cv = null; } SMK.set(PG, cv); return cv; }
  function garden2D(c, X, S, B, T, W, Hh, ox, oy) { const G0 = gardenBake(S, B); if (!G0) return false; { const P0 = GPAL[S.I.land] || {}; if (P0.water || P0.sea) water2D(c, X, S, B, T, W, Hh, ox, oy); }   /* v506 BF: (the Undercroft's sea too) */ const GD = G0.pend.length ? G0.step(10) : G0.out; c.imageSmoothingEnabled = true;
    for (const d of GD) { if (d.CH) { for (const q of d.CH) { const x0 = Math.floor(ox + q.x * T), y0 = Math.floor(oy + q.y * T), x1 = Math.floor(ox + (q.x + q.w) * T), y1 = Math.floor(oy + (q.y + q.h) * T); if (x0 > W || y0 > Hh || x1 < 0 || y1 < 0) continue; c.drawImage(q.cv, x0, y0, x1 - x0, y1 - y0); } continue; }   /* v518 RW: (a lava island: only its rock's chunks, laid on whole pixels so no seam shows) */
      const x0 = ox + d.gx0 * T, y0 = oy + d.gy0 * T, w = d.tw * T, h = d.th * T; if (x0 > W || y0 > Hh || x0 + w < 0 || y0 + h < 0) continue; c.drawImage(d.cv, x0, y0, w, h); }
    const sp = mistSprite(S.I.land); if (sp) { const t = X.g ? X.g.t || 0 : 0, mv = still() ? 0 : 1;
      for (const d of GD) for (const m of d.MA) { const dx = Math.sin(t * 0.21 + m.ph) * 0.35 * mv, dy = Math.sin(t * 0.13 + m.ph * 1.7) * 0.12 * mv, r = m.r * (0.9 + 0.1 * Math.sin(t * 0.3 + m.ph)) * T, px = ox + (m.x + dx) * T, py = oy + (m.y + dy) * T; if (!onScr(X, px, py, r)) continue;
        c.globalAlpha = 0.55 + 0.25 * Math.sin(t * 0.4 + m.ph * 2) * mv; c.drawImage(sp, px - r, py - r * 0.7, r * 2, r * 1.4); } c.globalAlpha = 1; }
    if ((GPAL[S.I.land] || {}).bunker) { const t = X.g ? X.g.t || 0 : 0, mv = still() ? 0 : 1;   /* v505 BF: the portholes' furnace light flickers; steam curls up off the warm walls at the waterline */
      c.globalCompositeOperation = 'lighter'; for (const d of GD) for (const [x, y] of d.PH || []) { const px = ox + x * T, py = oy + y * T; if (!onScr(X, px, py, T)) continue; const k = 0.75 + 0.25 * mv * Math.sin(t * 7 + x * 3) * Math.sin(t * 2.3 + y), gr = c.createRadialGradient(px, py, 0, px, py, T * 0.65); gr.addColorStop(0, `rgba(255,150,70,${(0.38 * k).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,150,70,0)'); c.fillStyle = gr; c.fillRect(px - T * 0.65, py - T * 0.65, T * 1.3, T * 1.3); }
      c.globalCompositeOperation = 'source-over';
      if (mv && !lowFx()) for (const d of GD) for (const [x, b, ph] of d.SV || []) { const px = ox + x * T, py = oy + b * T; if (!onScr(X, px, py, T * 2)) continue; for (let j = 0; j < 2; j++) { const k = (t * 0.18 + ph / TAU + j / 2) % 1, r = T * (0.25 + 0.5 * k), sx = px + Math.sin(ph + k * 3) * T * 0.25, sy = py - k * T * 1.2, a = 0.22 * (1 - k) * Math.min(1, k * 4), gr = c.createRadialGradient(sx, sy, 0, sx, sy, r); gr.addColorStop(0, `rgba(214,224,228,${a.toFixed(3)})`); gr.addColorStop(1, 'rgba(214,224,228,0)'); c.fillStyle = gr; c.fillRect(sx - r, sy - r, r * 2, r * 2); } } }
    if ((GPAL[S.I.land] || {}).desert && !still() && !lowFx()) { const t = X.g ? X.g.t || 0 : 0, PG = GPAL[S.I.land]; c.fillStyle = rgbS(PG.stream, 0.9);   /* v509 DS: grains of sand falling from the floating islands' tips */
      for (const d of GD) for (const [x, b, ph] of d.ST || []) { const px = ox + x * T, py = oy + b * T; if (!onScr(X, px, py, T * 3)) continue; for (let j = 0; j < 4; j++) { const k = (t * 0.5 + ph / TAU + j / 4) % 1, sz = Math.max(1, T * 0.035); c.globalAlpha = 0.9 * (1 - k); c.fillRect(px + Math.sin(ph * 3 + j * 1.7) * T * 0.12 - sz / 2, py + k * k * T * 2.6, sz, sz * 1.6); } } c.globalAlpha = 1; }
    if ((GPAL[S.I.land] || {}).lava) { const t = X.g ? X.g.t || 0 : 0, mv = still() ? 0 : 1, lo = lowFx(), PG = GPAL[S.I.land], sp = lavaSprite(S.I.land), ice = !!PG.ice, hc = rgbS(PG.hotC, 1), ck = rgbS(PG.crack, 1);   /* v508 RZ: the lava's glow breathes along each cliff's foot; embers rise from it (off the frozen rock, steam) */
      if (sp) { c.globalCompositeOperation = 'lighter'; for (const d of GD) { const F = d.FT || []; for (let q = 0; q < F.length; q += lo ? 2 : 1) { const [x, b, ph] = F[q], px = ox + x * T, py = oy + b * T; if (!onScr(X, px, py, T * 1.5)) continue; c.globalAlpha = 0.5 * (0.6 + 0.4 * Math.sin(t * 1.6 + ph * 3) * mv); c.drawImage(sp, px - T * 0.9, py - T * 0.5, T * 1.8, T * 1.0); } } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      const sm = smokeSprite(PG); if (mv && !lo) for (const d of GD) { const F = d.FT || []; for (let q = 0; q < F.length; q += 2) { const [x, b, ph] = F[q], px = ox + x * T, py = oy + b * T; if (!onScr(X, px, py, T * 2)) continue;
        if (sm) for (let j = 0; j < 2; j++) { const k = (t * (ice ? 0.2 : 0.13) + ph / TAU + j / 2) % 1, r = T * (0.3 + 0.75 * k), sx = px + Math.sin(ph + k * 2.4 + j) * T * 0.35, sy = py + T * 0.15 - k * T * 1.5, a = (ice ? 0.32 : 0.36) * (1 - k) * Math.min(1, k * 4); c.globalAlpha = a; c.drawImage(sm, sx - r, sy - r * 0.8, r * 2, r * 1.6); }   /* v518 RW: (smoke, or the frozen rock's steam, curls up the cliff from its foot: one cached puff, no gradient a frame) */
        c.globalAlpha = 1; if (!ice) for (let j = 0; j < 3; j++) { const k = (t * 0.45 + ph / TAU + j / 3) % 1, ex = px + Math.sin(ph * 5 + j * 2 + k * 4) * T * 0.3, ey = py - k * T * 1.8, sz = Math.max(1, T * 0.05 * (1 - k * 0.5)); c.globalAlpha = (1 - k) * Math.min(1, k * 5); c.fillStyle = k < 0.4 ? hc : ck; c.fillRect(ex - sz / 2, ey - sz / 2, sz, sz); } } }
      c.globalAlpha = 1; }
    return true; }
  function ground2D(c, X) { if (off()) return; const S = cur(X); if (!S) { BK = null; return; } if (live(X)) return; const B = bake(S); if (!B) return; setLand(S); tick(S); STATS.g2d++; const T = X.Tz(), W = X.W(), Hh = X.H(), ox = X.sx(0), oy = X.sy(0), MW = B.MW;
    c.save(); try {
      // the wash: the shadow and the haze (v492 WV: baked once into a small picture, 4 px a tile, bilinear in each tile and laid smoothed:
      // no flat square a tile any more, which read as hard-edged blocks in the void)
      { const WC = (GPAL[S.I.land] || {}).water || (GPAL[S.I.land] || {}).sea || (GPAL[S.I.land] || {}).lava || (GPAL[S.I.land] || {}).desert ? null : wash2D(B); if (WC) {   /* v502 EO: (under the Conservatory's water the wash is never seen) */ const tx0 = Math.max(0, Math.floor(-ox / T)), ty0 = Math.max(0, Math.floor(-oy / T)), tx1 = Math.min(MW, Math.ceil((W - ox) / T) + 1), ty1 = Math.min(B.MH, Math.ceil((Hh - oy) / T) + 1);
        if (tx1 > tx0 && ty1 > ty0) { c.imageSmoothingEnabled = true; c.drawImage(WC, tx0 * 4, ty0 * 4, (tx1 - tx0) * 4, (ty1 - ty0) * 4, ox + tx0 * T, oy + ty0 * T, (tx1 - tx0) * T, (ty1 - ty0) * T); } } }
      // the footing (v493 WV, as the GPU's): stone under the cornice down to the island's base line, then one rounded keel fading into the deep
      if (isGL(S.I.land) && garden2D(c, X, S, B, T, W, Hh, ox, oy)) { /* v501 EO: the Orchard's floating rock */ } else for (const r of B.runs) { const X0 = X.sx(r.x0), X1 = X.sx(r.x1 + 1), Yt = X.sy(r.y + 1 + TOP), full = r.kb + 0.35 + r.D; if (X1 < 0 || X0 > W || Yt > Hh || Yt + full * T < 0) continue;
        const gr = c.createLinearGradient(0, Yt, 0, Yt + full * T), kf = clamp(r.kb / full, 0, 0.9); gr.addColorStop(0, K2('#36404E')); gr.addColorStop(kf, K2('#232A36')); gr.addColorStop(Math.min(0.97, kf + (1 - kf) * 0.45), rgba(CLHAZE, 0.75)); gr.addColorStop(1, rgba(CLHAZE, 0)); c.fillStyle = gr;
        c.beginPath(); c.moveTo(X0, Yt); c.lineTo(X1, Yt); const nn = Math.max(2, Math.round((r.x1 + 1 - r.x0) * 3));
        for (let j = nn; j >= 0; j--) { const wx = r.x0 + (r.x1 + 1 - r.x0) * j / nn, kx = (wx - r.kcx) / r.khw, prof = Math.pow(Math.max(0, 1 - kx * kx), 0.6), e = Math.min((r.fl & 1) ? wx - r.x0 : 9, (r.fl & 2) ? r.x1 + 1 - wx : 9);
          const d = Math.min(r.H, r.kb + (0.35 + r.D * prof) * ss(0, 1.2, e + 0.3)); c.lineTo(X.sx(wx), Yt + d * T); } c.closePath(); c.fill();
        c.fillStyle = rgba(GOLD_HI, 0.16); c.fillRect(X0, Yt + T * 0.04, X1 - X0, Math.max(1, T * 0.06)); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(X0, Yt + T * 0.15, X1 - X0, Math.max(1, T * 0.07)); }   // (the moulding's light and its shadow)
      for (const dev of S.devs) if (dev.kind === 'bridge' && !isGL(S.I.land)) bridge2D(c, X, dev, T);   /* v492 WV: the bridges' spans */
      try { belTrack2D(c, X, S, T); } catch (e) {}   // v505 BF
      // the boarding rings and the pads' light rings
      for (const dev of S.devs) if (dev.kind === 'zip') for (const E of [dev.a, dev.b]) { const st = dev.st || {}, ch = clamp(E === dev.a ? st.chA || 0 : st.chB || 0, 0, 1); c.strokeStyle = rgba(GOLD, 0.45 + 0.5 * ch); c.lineWidth = Math.max(1.5, T * 0.06); c.beginPath(); c.ellipse(X.sx(E.x), X.sy(E.y), T * 0.5, T * 0.3, 0, 0, TAU); c.stroke(); }
    } finally { c.restore(); } }
  function end2D(c, Xs, Ys, T, E, dev, X) { if (dev.g && !(off() || live(X))) { c.save(); c.strokeStyle = { vine: 'rgba(155,227,138,.9)', seed: 'rgba(234,242,255,.9)', spore: 'rgba(230,184,255,.9)', puffb: 'rgba(217,166,255,.9)', jelly: 'rgba(159,240,255,.9)' }[dev.g] || (BRC[dev.g] ? `rgba(${BRC[dev.g]},.9)` : 'rgba(184,245,200,.9)'); c.lineWidth = Math.max(1.5, T * 0.06); c.beginPath(); c.ellipse(Xs, Ys, T * 0.5, T * 0.24, 0, 0, TAU); c.stroke();
      try { if (dev.g === 'seed') dandelion(c, Xs, Ys, T, E, dev, X); else if (dev.g === 'spore') shroomPad(c, Xs, Ys, T, E, dev, X); else if (dev.g === 'puffb') puffball(c, Xs, Ys, T, E, dev, X); else if (dev.g === 'jelly') jellyPad(c, Xs, Ys, T, E, dev, X); else if (BEND[dev.g]) BEND[dev.g](c, Xs, Ys, T, E, dev, X); else if (XR.ends[dev.g]) XR.ends[dev.g](c, Xs, Ys, T, E, dev, X); } catch (e) {} c.restore(); return; }   /* v502 EO: the drift's dandelion, the hops' mushroom */   // v500 EO: (the Orchard's plain glow ring)
    if (off() || live(X)) return; setLand(cur(X)); STATS.e2d++; c.save(); try { c.lineJoin = 'round'; c.lineCap = 'round'; const ink = 'rgba(10,12,18,.85)', lw = Math.max(1, T * 0.04);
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
      for (const dev of S.devs) { if (dev.kind !== 'zip') continue;
        if (dev.g) { let dn = false; try { dn = belZip2D(c, X, S, dev, T, R, me); } catch (e) { dn = false; } if (dn) continue; }   // v505 BF: the crane hook, the lightning arc, the bell rope
        if (dev.g) { const P = scr(X, { x: (dev.a.tx + dev.b.tx) / 2, y: (dev.a.ty + dev.b.ty) / 2, z: Math.max(dev.a.z, dev.b.z) + 1.4 + dev.len * 0.22 }), ri = R && R.dev === dev && me, Q = ri ? [X.sx(me.x), X.sy(me.y) - ((me.z || 0) + petH(me) * 0.9) * T] : scr(X, cablePt(dev, clamp((dev.st || {}).u ?? 0.5, 0, 1)));   // v500 EO: the vine and its bloom
          c.strokeStyle = '#4C8A3E'; c.lineWidth = Math.max(1.5, T * 0.07); c.beginPath(); c.moveTo(P[0], P[1]); c.lineTo(Q[0], Q[1]); c.stroke(); c.fillStyle = '#F7B8D8'; c.beginPath(); c.arc(P[0], P[1], T * 0.28, 0, TAU); c.fill(); c.fillStyle = '#FFE9B8'; c.beginPath(); c.arc(P[0], P[1], T * 0.1, 0, TAU); c.fill(); continue; }
        const n = 20; c.strokeStyle = K2('#7A4424'); c.lineWidth = Math.max(1.5, T * 0.075); c.beginPath(); for (let i = 0; i <= n; i++) { const p = scr(X, cablePt(dev, i / n)); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.stroke();
        c.strokeStyle = rgba(GOLD_HI, 0.5); c.lineWidth = Math.max(1, T * 0.025); c.stroke();
        const st = dev.st || {}, u = clamp(st.u || 0, 0, 1), p = scr(X, cablePt(dev, u)), riding = R && R.dev === dev && R.kind === 'zip'; let gx = p[0], gy = p[1] + T * 0.62; if (riding && me) { gx = X.sx(me.x); gy = X.sy(me.y) - ((me.z || 0) + petH(me) * 0.9) * T; }
        c.strokeStyle = K2('#2A2E36'); c.lineWidth = T * 0.05; c.beginPath(); c.moveTo(p[0], p[1] + T * 0.08); c.lineTo(gx, gy); c.stroke(); c.strokeStyle = K2('#D8A84E'); c.lineWidth = T * 0.065; c.beginPath(); { const HB = riding && typeof PET_HANG !== 'undefined' ? PET_HANG.bar(T) : null, ga = riding && R.sway ? R.sway : 0, ux = Math.cos(ga), uy = Math.sin(ga), seg = (a, b) => { c.moveTo(gx + ux * a, gy + uy * a); c.lineTo(gx + ux * b, gy + uy * b); };   /* v492 PH: (as the GPU's: the bar to the paws, under them left out; it swings with the ride) */
          if (!HB) seg(-T * 0.2, T * 0.2); else if (HB.gaps) { seg(-HB.gaps[0], HB.gaps[0]); if (HB.half > HB.gaps[1] + T * 0.02) { seg(-HB.half, -HB.gaps[1]); seg(HB.gaps[1], HB.half); } } else seg(-HB.half, HB.half); } c.stroke();
        c.fillStyle = K2('#2A2E36'); c.fillRect(p[0] - T * 0.2, p[1] - T * 0.02, T * 0.4, T * 0.14); c.fillStyle = K2('#E8C060'); for (const s of [-1, 1]) { c.beginPath(); c.arc(p[0] + s * T * 0.15, p[1] - T * 0.04, T * 0.08, 0, TAU); c.fill(); } }
      { const t = X.g ? X.g.t || 0 : 0, mv = still() ? 0 : 1; for (const dev of S.devs) if (dev.g === 'spore' || dev.g === 'stones' || dev.pg === 'stones') caps2D(c, X, dev, T, t, mv); seedRide2D(c, X, S, T); try { jellyRide2D(c, X, S, T); } catch (e) {} try { belRide2D(c, X, S, T); } catch (e) {} }   // v502 EO: the floating caps, the drifting puff
      c.globalCompositeOperation = 'lighter';
      for (const dev of S.devs) { if (dev.kind !== 'zoom' || dev.g) continue; const n = 16; c.beginPath(); for (let i = 0; i <= n; i++) { const p = scr(X, tubePt(dev, i / n)); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }   // (v490 WV: the rail, a band of violet light)
        c.strokeStyle = rgba(PL.zoom, 0.22); c.lineWidth = T * 0.5; c.stroke(); c.strokeStyle = rgba(PL.zoom, 0.6); c.lineWidth = Math.max(1, T * 0.06); c.stroke();
        const st = dev.st || {}; if (R && R.dev === dev && R.kind === 'zoom' && R.ph === 'zoom' && me) { const u = clamp(st.u != null ? st.u : R.u, 0, 1), sg = R.from === 'b' ? 1 : -1, du = Math.min(0.5, 7 / Math.max(4, dev.len || 10)); c.lineCap = 'round'; for (let k = 0; k < 6; k++) { const a = scr(X, zoomPt(dev, clamp(u + sg * du * k / 6, 0, 1))), b = scr(X, zoomPt(dev, clamp(u + sg * du * (k + 1) / 6, 0, 1))); for (const [wk, ak, cc] of [[0.3, 0.22, PL.zoom], [0.1, 0.55, PL.zoom], [0.03, 0.8, '#FFFFFF']]) { c.strokeStyle = rgba(cc, ak * (1 - k / 6)); c.lineWidth = Math.max(1, T * wk * (1 - k / 6)); c.beginPath(); c.moveTo(a[0], a[1] - T * 0.35); c.lineTo(b[0], b[1] - T * 0.35); c.stroke(); } } } }   /* v494 WV: halo, tight glow, white core */
      c.lineCap = 'butt'; for (const dev of S.devs) { const tr = TR.get(dev); if (!tr || tr.pts.length < 6) continue; const m = tr.pts.length / 3, a0 = clamp(tr.fade, 0, 1);   /* v494 WV: as the GPU's: a soft halo, a tight glow and a white-hot core, the tail fading out, a glow point at the head */
        const P = i => [X.sx(tr.pts[i * 3]), X.sy(tr.pts[i * 3 + 1]) - tr.pts[i * 3 + 2] * T];
        for (const [wk, ak, col] of [[0.34, 0.12, GOLD], [0.12, 0.4, GOLD], [0.035, 0.75, '#FFFFFF']]) for (let i = 1; i < m; i++) { const w = i / (m - 1), k = a0 * ss(0, 0.35, w) * (0.35 + 0.65 * w); if (k < 0.01) continue; const a = P(i - 1), b = P(i); c.strokeStyle = rgba(col, ak * k); c.lineWidth = Math.max(1, T * wk * (0.5 + 0.5 * w)); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
        if (a0 > 0.05) { const h = P(m - 1), g = c.createRadialGradient(h[0], h[1], 0, h[0], h[1], T * 0.32); g.addColorStop(0, `rgba(255,255,255,${(0.85 * a0).toFixed(3)})`); g.addColorStop(0.35, rgba(GOLD, 0.5 * a0)); g.addColorStop(1, rgba(GOLD, 0)); c.fillStyle = g; c.beginPath(); c.arc(h[0], h[1], T * 0.32, 0, TAU); c.fill(); } }
      c.lineWidth = Math.max(1, T * 0.03); for (const s of P) { const k = (1 - s.t / s.life) * s.k; c.strokeStyle = rgba(SPARK, 0.9 * k); c.beginPath(); c.moveTo(X.sx(s.px), X.sy(s.py) - s.pz * T); c.lineTo(X.sx(s.x), X.sy(s.y) - s.z * T); c.stroke(); }
      for (const b of BURST) { const u = b.t / b.life, x = X.sx(b.x), y = X.sy(b.y) - b.z * T; c.strokeStyle = rgba(GOLD, 0.8 * (1 - u)); c.lineWidth = Math.max(1.5, T * 0.08 * (1 - u)); c.beginPath(); c.ellipse(x, y, T * (0.3 + 1.6 * u), T * (0.18 + 1.0 * u), 0, 0, TAU); c.stroke(); c.fillStyle = rgba(GOLD_HI, 0.5 * (1 - u) * (1 - u)); c.beginPath(); c.arc(x, y - T * 0.3, T * 0.8 * (1 - u * 0.5), 0, TAU); c.fill(); }
    } finally { c.restore(); } }
  const ART = { ground: (c, X) => ground2D(c, X), drawEnd: (c, Xs, Ys, T, E, dev, X) => end2D(c, Xs, Ys, T, E, dev, X), over: (c, X) => over2D(c, X), wv: true };
  // (the stage closes: drop the floor's bake and the live bits; DunWorld.dropProps is called by the engine when a stage is left)
  function release() { BK = null; LAST = null; P.length = 0; EVS.clear(); TR.clear(); BURST.length = 0; LEAP.pts.length = 0; LEAP.R = null; HOPSET = false; THR.clear(); OWN = null; /* v492 WV */ }
  function hookDrop() { try { if (typeof DunWorld === 'undefined' || !DunWorld.dropProps || DunWorld.dropProps.__wv) return; const od = DunWorld.dropProps, f = function () { try { return od.apply(this, arguments); } finally { release(); } }; for (const k in od) f[k] = od[k]; f.__wv = 1; DunWorld.dropProps = f; } catch (e) {} }
  function install() { hook(); hookDrop(); hookTrap();   /* v492 WV */ const C = CI(); if (C && !off() && (!C.art || !C.art.wv)) C.art = ART; return !!(C && C.art === ART); }
  if (!install() && typeof setTimeout === 'function') { let n = 0; const again = () => { if (!install() && ++n < 40) setTimeout(again, 250); }; setTimeout(again, 0); }
  /* ======================= (v491 WV) THE ETHEREAL BACKDROP behind the three island dungeons =======================
     The user (iPhone, v490): "some weird lines in the background ... simplify ... just an abstract nice ethereal background". So behind
     the islands the far views (districts, colonnades, rose windows, ribs, arcade bands, cloud bands, the entrance) and the abyss's GPU
     light rectangles are gone (20zzk4 asks backdrop() first for these lands): instead, per land, soft drifting veils of nebula, slow
     light blooms, a few faint stars, all with no edge anywhere. Painted ONCE per land into three small wrapping textures (value noise,
     ~100 px each, ~5 ms) and a bloom sprite; per frame: one fill, the textures laid tiled and smoothed up at their own slow parallax
     and drift (a handful of drawImage), a few blooms. Thunder keeps its silent sheet lightning as a soft glow in the clouds (FLASH).
     Reduced motion: no drift, no pulse. window.__WV_BG = 0: the old far views. */
  const BGP = {
    light: { base: '#4E2E48', top: '#7A4E70', veil: [[242, 198, 220], [247, 217, 160]], va: [0.42, 0.24], stars: [255, 240, 248], bloom: [['#FFD8EC', 0.34], ['#FFE6B8', 0.22], ['#F4B6D8', 0.26]] },
    dark: { base: '#07050F', top: '#140E26', veil: [[96, 66, 176], [40, 26, 86]], va: [0.46, 0.34], stars: [214, 206, 240], bloom: [['#7A5ACC', 0.3], ['#B9A4FF', 0.16], ['#3B2A78', 0.34]] },
    storm: { base: '#080B12', top: '#161E2E', veil: [[78, 96, 132], [38, 48, 70]], va: [0.56, 0.4], stars: [220, 228, 245], bloom: [['#E8C060', 0.14], ['#5A6E96', 0.24], ['#FFD447', 0.08]] } };
  const BGC = new Map();
  function noiseTex(N, cells, seed, fn) { const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); if (!g) return null; const im = g.createImageData(N, N), d = im.data;
    const lat = (c, i, j, o) => hh(((i % c) + c) % c, ((j % c) + c) % c, seed + o), sm = t => t * t * (3 - 2 * t);
    const vn = (x, y, c, o) => { const fx = x * c, fy = y * c, i = Math.floor(fx), j = Math.floor(fy), u = sm(fx - i), v = sm(fy - j); return lerp(lerp(lat(c, i, j, o), lat(c, i + 1, j, o), u), lerp(lat(c, i, j + 1, o), lat(c, i + 1, j + 1, o), u), v); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N, Y = y / N, n1 = vn(X, Y, cells, 1) * 0.55 + vn(X, Y, cells * 2, 2) * 0.28 + vn(X, Y, cells * 4, 3) * 0.17, n2 = vn(X, Y, cells, 7) * 0.6 + vn(X, Y, cells * 2, 8) * 0.4; const r = fn(n1, n2), k = (y * N + x) * 4; d[k] = r[0]; d[k + 1] = r[1]; d[k + 2] = r[2]; d[k + 3] = r[3]; }
    g.putImageData(im, 0, 0); return cv; }
  function bgSet(land) { let B = BGC.get(land); if (B) return B; const P = BGP[land], t0 = (typeof performance !== 'undefined' ? performance.now() : 0), [c1, c2] = P.veil, [a1, a2] = P.va;
    const veil = (n1, n2, a) => { const k = ss(0.38, 0.82, n1), m = ss(0.3, 0.75, n2); return [lerp(c1[0], c2[0], m), lerp(c1[1], c2[1], m), lerp(c1[2], c2[2], m), Math.round(255 * a * k)]; };
    B = { far: noiseTex(64, 3, 11 + land.length, (n1, n2) => veil(n1, n2, a1)), mid: noiseTex(64, 4, 29 + land.length, (n1, n2) => veil(n1, 1 - n2, a2)),
      stars: noiseTex(64, 16, 53, (n1, n2) => { const v = hh(Math.round(n1 * 977), Math.round(n2 * 613), 5), on = n1 > 0.74 && v > 0.82; return [P.stars[0], P.stars[1], P.stars[2], on ? Math.round(255 * (0.25 + 0.5 * (n1 - 0.74) * 4)) : 0]; }), blooms: [] };
    for (const [col, a] of P.bloom) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); if (!g) continue; const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(0.45, rgba(col, a * 0.45)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); B.blooms.push(cv); }
    B.ms = Math.round(((typeof performance !== 'undefined' ? performance.now() : 0) - t0) * 10) / 10; STATS.bgMs = B.ms; BGC.set(land, B); return B; }
  const BG_LAND = { cathlight: 'light', cathdark: 'dark', cathstorm: 'storm' };
  function tiled(c, cv, W, H, size, ox, oy, a) { if (!cv || !(size > 4)) return; c.globalAlpha = a;   /* v492 WV: one repeating pattern, wrapped by the sampler: no tile seams (the old overlapping 1 px tiles drew faint grid lines where they doubled) */
    let pt = PATS.get(cv); if (!pt || pt.c !== c) { let p = null; try { p = c.createPattern(cv, 'repeat'); } catch (e) {} pt = { c, p }; PATS.set(cv, pt); }
    if (pt.p) { const s = size / cv.width; c.save(); c.translate(ox, oy); c.scale(s, s); c.fillStyle = pt.p; c.fillRect(-ox / s, -oy / s, W / s, H / s); c.restore(); return; }
    const x0 = ((ox % size) + size) % size - size, y0 = ((oy % size) + size) % size - size; for (let x = x0; x < W; x += size) for (let y = y0; y < H; y += size) c.drawImage(cv, x, y, size, size); }
  const PATS = new WeakMap();
  /* v507 BF: the Belfry's two seas, alive and light (the user, on v506: "very low quality ... I need the water in dungeon 2 to be clearer
     and more realistic and beautiful, at the moment it's just a still image, perhaps a loopable animation? I still need it to not be
     taxing on the performance"; "Same with dungeon 3"). Everything is baked once into small tiling pictures and laid each frame as a
     few pattern fills (no per-pixel work a frame):
       the Undercroft (fixed to the world, under the bunkers): a sandy, rocky seabed seen through clear teal water (a little parallax
       for depth), a 16-frame looping caustic net sliding over it (two frames cross-faded, so the light ripples smoothly), and a
       slow surface shimmer above it; water2D lays the shallows, the deepening blue away from the walls and the foam over that.
       the Storm Galleries (far below the platforms): rolling swells in two layers drifting against each other, a 12-frame loop of
       whitecaps breaking and fading, a haze toward the horizon and the lightning thrown back off the water.
     Baking is spread over frames (one picture or a few frames a frame); lowFx lays one layer fewer. */
  const pvn = (x, y, P, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), m = a => ((a % P) + P) % P, a = hh(m(xi), m(yi), s), b = hh(m(xi + 1), m(yi), s), c = hh(m(xi), m(yi + 1), s), d = hh(m(xi + 1), m(yi + 1), s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const pfb = (x, y, P, s) => pvn(x, y, P, s) * 0.55 + pvn(x * 2, y * 2, P * 2, s + 1) * 0.3 + pvn(x * 4, y * 4, P * 4, s + 2) * 0.15;
  function texBake(S, fn) { if (typeof document === 'undefined') return null; const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'); if (!g) return null; const im = g.createImageData(S, S), d = im.data; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) fn(x / S, y / S, d, (y * S + x) * 4); g.putImageData(im, 0, 0); return cv; }
  const SEA = { jobs: [], tex: {}, pats: new WeakMap() };
  function seaTex(key, mk) { if (key in SEA.tex) return SEA.tex[key]; SEA.tex[key] = null; SEA.jobs.push(() => { SEA.tex[key] = mk(); }); return null; }
  function seaWork(budget) { const t0 = Date.now(); while (SEA.jobs.length && Date.now() - t0 < budget) { try { SEA.jobs.shift()(); } catch (e) {} } }
  function seaPat(c, cv) { if (!cv) return null; let m = SEA.pats.get(c); if (!m) SEA.pats.set(c, m = new Map()); let p = m.get(cv); if (!p) { try { p = c.createPattern(cv, 'repeat'); } catch (e) { p = null; } m.set(cv, p); } return p; }
  function layTex(c, cv, sc, ex, ey, W, H, a, op) { const p = seaPat(c, cv); if (!p || !(a > 0.004) || !(sc > 0)) return; const S = cv.width * sc, ox = ((ex % S) + S) % S, oy = ((ey % S) + S) % S; c.save(); c.globalAlpha = Math.min(1, a); if (op) c.globalCompositeOperation = op; c.translate(ox - S, oy - S); c.scale(sc, sc); c.fillStyle = p; c.fillRect(0, 0, (W + S * 2) / sc, (H + S * 2) / sc); c.restore(); }   // (the pattern placed by the context's own transform: no DOMMatrix needed; the offset kept within one picture so the numbers stay small)
  // the frames of a loop: bake one frame at a time; until all are in, the first frame stands for the rest
  function loopTex(key, N, S, fn) { const L = SEA.tex[key] || (SEA.tex[key] = { fr: new Array(N).fill(null), n: 0 }); if (L.n < N && !L.q) { L.q = 1; for (let f = 0; f < N; f++) SEA.jobs.push(() => { L.fr[f] = texBake(S, (u, v, d, q) => fn(f / N, u, v, d, q)); L.n++; }); } return L; }
  function layLoop(c, L, ph, sc, ex, ey, W, H, a, op) { const N = L.fr.length; if (!L.n) return; const fx = (((ph % 1) + 1) % 1) * N, i0 = Math.floor(fx) % N, i1 = (i0 + 1) % N, f = fx - Math.floor(fx), A = L.fr[i0] || L.fr[0], B = L.fr[i1] || A;
    if (!A) return; if (lowFx() || B === A) { layTex(c, cv0(A, B, f), sc, ex, ey, W, H, a, op); return; } layTex(c, A, sc, ex, ey, W, H, a * (1 - f), op); layTex(c, B, sc, ex, ey, W, H, a * f, op); }
  const cv0 = (A, B, f) => (f < 0.5 ? A : B);
  // the Undercroft's seabed (14 tiles across a picture: soft sand, ripples and a few stones, low contrast as seen through water), its caustic net
  // (16 frames, 8 tiles across) and the sun's soft glints (two layers drifting apart)
  const BED = 14, CAU = 9, SHM = 11, DPT = 23;
  const bedTex = () => texBake(lowFx() ? 192 : 256, (u, v, d, q) => { const n = pfb(u * 3, v * 3, 3, 601), n2 = pvn(u * 9, v * 9, 9, 603), rk = pfb(u * 4 + 0.3, v * 4 + 0.7, 4, 607), rock = ss(0.72, 0.78, rk) * 0.7, weed = ss(0.6, 0.7, pfb(u * 3 + 0.5, v * 3, 3, 609)) * (1 - rock) * 0.5;
    const sand = 0.35 + 0.45 * n + 0.2 * n2; let r = lerp(40, 82, sand), g = lerp(116, 168, sand), b = lerp(124, 160, sand);
    const sg = Math.sin((u * 4 + v * 9 + pvn(u * 3, v * 3, 3, 617) * 1.1) * TAU * 2), rip = ss(0.4, 1, sg) - ss(-0.2, -1, sg) * 0.6; r += 9 * rip; g += 11 * rip; b += 9 * rip;   // (sand ripples)
    r = lerp(r, 26, weed); g = lerp(g, 84, weed); b = lerp(b, 82, weed);   // (patches of weed)
    const rs = 0.75 + 0.25 * pvn(u * 24, v * 24, 24, 613), lit = ss(0.73, 0.8, rk) * (1 - ss(0.8, 0.9, rk)); r = lerp(r, 30 * rs + 10 * lit, rock); g = lerp(g, 78 * rs + 22 * lit, rock); b = lerp(b, 88 * rs + 20 * lit, rock);
    const pb = ss(0.88, 0.94, pvn(u * 56, v * 56, 56, 611)) * (1 - rock); r += 22 * pb; g += 24 * pb; b += 20 * pb;   // (pebbles)
    d[q] = r; d[q + 1] = g; d[q + 2] = b; d[q + 3] = 255; });
  const causticFn = (ph, u, v, d, q) => { const G = 5, A = ph * TAU, wu = u + (pvn(u * 3, v * 3, 3, 621) - 0.5) * 0.05, wv = v + (pvn(u * 3 + 5, v * 3, 3, 623) - 0.5) * 0.05, px = wu * G, py = wv * G, ci = Math.floor(px), cj = Math.floor(py); let f1 = 9, f2 = 9;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const i = ci + di, j = cj + dj, mi = ((i % G) + G) % G, mj = ((j % G) + G) % G, a0 = hh(mi, mj, 625) * TAU, k = hh(mi, mj, 627) < 0.5 ? 1 : 2, r0 = 0.16 + 0.1 * hh(mi, mj, 629), cx = i + 0.5 + (hh(mi, mj, 631) - 0.5) * 0.45 + Math.cos(A * k + a0) * r0, cy = j + 0.5 + (hh(mi, mj, 633) - 0.5) * 0.45 + Math.sin(A * k + a0 * 1.3) * r0, dd = Math.hypot(px - cx, py - cy); if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd; }
    const e = f2 - f1, br = Math.pow(1 - ss(0, 0.2, e), 2.6) * (0.5 + 0.5 * ss(0.1, 0.45, f1)) * (0.35 + 0.65 * pvn(u * 3, v * 3, 3, 635)); d[q] = 200; d[q + 1] = 255; d[q + 2] = 240; d[q + 3] = 255 * clamp(br, 0, 1); };
  // the deeps: soft dark hollows on a picture of another size, so the seabed's own repeat never lines up with them
  const deepTex = () => texBake(64, (u, v, d, q) => { const n = pfb(u * 2, v * 2, 2, 691); d[q] = 10; d[q + 1] = 52; d[q + 2] = 70; d[q + 3] = 255 * 0.75 * ss(0.38, 0.72, n); });
  const shimTex = () => texBake(lowFx() ? 96 : 128, (u, v, d, q) => { const w = pfb(u * 2, v * 2, 2, 641), sp = ss(0.72, 0.9, pvn(u * 10, v * 10, 10, 643)), a = ss(0.5, 0.85, w) * (0.55 + 0.45 * sp); d[q] = 224; d[q + 1] = 255; d[q + 2] = 250; d[q + 3] = 255 * 0.5 * a; });
  // the storm's sea: swells (a picture most of a screen across), a fine chop over them, and whitecaps (12 frames)
  const swellTex = () => texBake(lowFx() ? 256 : 384, (u, v, d, q) => { const w = pvn(u * 3, v * 3, 3, 651), w2 = pvn(u * 6 + 2, v * 6, 6, 653), ph = (u * 2 + v * 5 + w * 0.9 + w2 * 0.25) * TAU, s = Math.sin(ph), cr = ss(0.45, 1, s), tr = ss(-0.2, -1, s), n = pvn(u * 16, v * 16, 16, 655);
    let r = 30 + 30 * cr - 12 * tr + 7 * n, g = 40 + 36 * cr - 14 * tr + 7 * n, b = 66 + 50 * cr - 18 * tr + 9 * n; const st = ss(0.62, 0.9, pvn(u * 12, v * 12, 12, 657)) * ss(0.75, 1, s); r += 46 * st; g += 52 * st; b += 64 * st; d[q] = r; d[q + 1] = g; d[q + 2] = b; d[q + 3] = 255; });
  const chopTex = () => texBake(lowFx() ? 96 : 160, (u, v, d, q) => { const w = pvn(u * 4, v * 4, 4, 671), s = Math.sin((u * 3 + v * 8 + w * 1.4) * TAU), m = pvn(u * 6, v * 6, 6, 673), a = ss(0.72, 1, s) * ss(0.45, 0.8, m); d[q] = 170; d[q + 1] = 192; d[q + 2] = 240; d[q + 3] = 255 * 0.6 * a; });
  const capFn = (ph, u, v, d, q) => { let a = 0; for (let i = 0; i < 26; i++) { const x0 = hh(i, 1, 661), y0 = hh(i, 2, 663), p = hh(i, 3, 665), fz = ((ph + p) % 1), k = Math.max(0, Math.sin(fz * TAU)), life = k * k; if (life < 0.02) continue; let dx = u - x0 - 0.05 * fz, dy = v - y0 - 0.012 * Math.sin((u - x0) * 40); dx -= Math.round(dx); dy -= Math.round(dy); const L = 0.035 + 0.05 * hh(i, 4, 667), Wd = 0.007 * (0.5 + life), e = (dx * dx) / (L * L) + (dy * dy) / (Wd * Wd); if (e < 1) { const br = Math.pow(1 - e, 0.6) * life * ss(0.3, 0.65, pvn(u * 64, v * 64, 64, 669 + (i & 3))); a = Math.max(a, br); } }
    d[q] = 236; d[q + 1] = 244; d[q + 2] = 255; d[q + 3] = 255 * clamp(a * 1.4, 0, 1); };
  function seaBack(c, o, kind) { const W = o.W, H = o.H, t = o.t || 0, mv = still() ? 0 : 1; seaWork(lowFx() ? 4 : 7);
    if (kind === 'foundry') { const T = o.T || 32, cx = o.camX != null ? o.camX : (o.wx || 0) / T, cy = o.camY != null ? o.camY : (o.wy || 0) / T, P = GPAL.foundry.sea;
      c.fillStyle = `rgb(${P.dp[0]},${P.dp[1]},${P.dp[2]})`; c.fillRect(0, 0, W, H);
      const dep = 0.94, bx = W / 2 - cx * T * dep, by = H / 2 - cy * T * dep, bed = seaTex('bed', bedTex); if (bed) layTex(c, bed, BED * T * dep / bed.width, bx, by, W, H, 1); const dpt = seaTex('deep', deepTex); if (dpt) layTex(c, dpt, DPT * T * dep / dpt.width, bx + 7 * T, by + 3 * T, W, H, 1);
      const nC = lowFx() ? 96 : 128, CA = loopTex('caus', lowFx() ? 10 : 16, nC, causticFn); layLoop(c, CA, t * mv / 6, CAU * T * dep / nC, bx + Math.sin(t * 0.13) * T * 0.4 * mv, by + Math.cos(t * 0.1) * T * 0.3 * mv, W, H, 0.3, 'lighter');
      const sh = seaTex('shim', shimTex); if (sh) { const s2 = SHM * T / sh.width, ex = W / 2 - cx * T, ey = H / 2 - cy * T; layTex(c, sh, s2, ex + t * T * 0.25 * mv, ey + t * T * 0.08 * mv, W, H, 0.22, 'lighter'); if (!lowFx()) layTex(c, sh, s2 * 1.37, ex - t * T * 0.17 * mv, ey + t * T * 0.14 * mv, W, H, 0.16, 'lighter'); }
      return true; }
    if (kind === 'gale') { const wx = o.wx || 0, wy = o.wy || 0, s = typeof window !== 'undefined' && window.BEL_STRIKE ? window.BEL_STRIKE(t) : { k: 0 }, S0 = Math.max(W, H) * 0.85, T = o.T || 32, par = 0.22;
      const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0B101E'); gr.addColorStop(0.5, '#141D34'); gr.addColorStop(1, '#1A2640'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      const sw = seaTex('swell', swellTex), ox = -wx * par - t * 20 * mv, oy = -wy * par + t * 6 * mv; if (sw) layTex(c, sw, S0 / sw.width, ox, oy, W, H, 0.92);
      const ch = seaTex('chop', chopTex); if (ch) { const k = T * 8 / ch.width; layTex(c, ch, k, -wx * par * 1.1 - t * 34 * mv, -wy * par * 1.1 + t * 12 * mv, W, H, 0.22, 'lighter'); if (!lowFx()) layTex(c, ch, k * 1.7, -wx * par * 1.1 - t * 12 * mv, -wy * par * 1.1 + t * 20 * mv, W, H, 0.14, 'lighter'); }
      const nW = lowFx() ? 128 : 192, WC = loopTex('caps', lowFx() ? 8 : 12, nW, capFn); layLoop(c, WC, t * mv / 6, S0 * 0.7 / nW, ox, oy, W, H, 0.8);
      const hz = c.createLinearGradient(0, 0, 0, H * 0.45); hz.addColorStop(0, 'rgba(18,22,40,.8)'); hz.addColorStop(1, 'rgba(18,22,40,0)'); c.fillStyle = hz; c.fillRect(0, 0, W, H * 0.45);   // (haze toward the horizon)
      if (s.k > 0.03) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(150,140,230,${(0.2 * s.k).toFixed(3)})`; c.fillRect(0, 0, W, H); c.restore(); if (sw) layTex(c, sw, S0 / sw.width, ox, oy, W, H, 0.4 * s.k, 'lighter'); }   // (the lightning off the water)
      return true; }
    return false; }
  function backdrop(c, V, FL) { const land = BG_LAND[V.land]; if (!land || off() || (HAS_W && window.__WV_BG === 0)) return false; const B = bgSet(land), P = BGP[land]; if (!B || !B.far) return false; STATS.bg = (STATS.bg || 0) + 1;
    const W = V.W, H = V.H, T = V.T, stl = still(), t = stl ? 0 : V.t, camX = (W / 2 - V.sx(0)) / T, camY = (H / 2 - V.sy(0)) / T;
    c.save(); try { c.imageSmoothingEnabled = true; c.globalCompositeOperation = 'source-over';
      { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.top); g.addColorStop(1, P.base); c.fillStyle = g; c.fillRect(0, 0, W, H); }   // (a screen-fixed wash: no band in the world)
      tiled(c, B.stars, W, H, T * 11, -camX * T * 0.05, -camY * T * 0.05, stl ? 0.8 : 0.62 + 0.18 * Math.sin(t * 0.7));
      tiled(c, B.far, W, H, T * 26, -camX * T * 0.08 + t * T * 0.06, -camY * T * 0.08 + t * T * 0.02, 1);
      // the blooms: a few great soft lights hanging far off, breathing slowly
      c.globalCompositeOperation = 'lighter'; const per = 34;
      for (let i = 0; i < 6; i++) { const bx = (i * 13.7 + 5) % per, by = (i * 9.3 + 3) % per, wx = bx - camX * 0.12, wy = by - camY * 0.12, R = T * (7 + 3 * ((i * 0.37) % 1)), sxp = ((W / 2 + wx * T) % (per * T) + per * T) % (per * T) - R, syp = ((H / 2 + wy * T) % (per * T) + per * T) % (per * T) - R;
        const cv = B.blooms[i % B.blooms.length]; c.globalAlpha = stl ? 0.85 : 0.7 + 0.3 * Math.sin(t * 0.25 + i * 1.9); for (const ox of [0, per * T]) for (const oy of [0, per * T]) { const X0 = sxp - ox, Y0 = syp - oy; if (X0 > W || Y0 > H || X0 + R * 2 < 0 || Y0 + R * 2 < 0) continue; c.drawImage(cv, X0, Y0, R * 2, R * 2); } }
      c.globalCompositeOperation = 'source-over';
      tiled(c, B.mid, W, H, T * 17, -camX * T * 0.22 - t * T * 0.1, -camY * T * 0.22 + t * T * 0.03, 0.9);
      // the storm's silent sheet lightning: a soft swell of light inside the veils, no bolt
      if (land === 'storm' && FL && FL.k > 0.01) { const X = V.sx(FL.x), Y = V.sy(FL.y), R = T * 9, g = c.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, `rgba(210,222,255,${(FL.k * 0.28).toFixed(3)})`); g.addColorStop(0.5, `rgba(150,170,220,${(FL.k * 0.1).toFixed(3)})`); g.addColorStop(1, 'rgba(150,170,220,0)'); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1; c.fillStyle = g; c.fillRect(X - R, Y - R, R * 2, R * 2); }
    } finally { c.restore(); } return true; }
  // (20zzk4's abyss light asks this: the tiles its clouds leave out, or null)
  function skyMask(X) { if (off() || (HAS_W && window.__WV_GL === 0) || !BK) return null; const S = cur(X); return S && S.M === BK.M ? BK.mk : null; }
  return { seaBack /* v507 BF */, seaWork, gripZ: me => petH(me) * 0.9 /* v492 PH: the grip's height over the rider's ground point (tiles), for PET_HANG (02h2) */, STATS, DEP, TOP, bake, skyMask, release, backdrop, BG_LAND, ownsBridge, strayBridge /* v492 WV */, footing: () => !off() /* v493 WV: 20zzk3 lays only its cliff's cornice */, gardenIsle: () => { if (off()) return false; const S = cur(); return !!(S && S.I && isGL(S.I.land)); } /* v500 EO: for the garden props (20p3) */, ground, over, ground2D, over2D, end2D, install, ART, XR, kit: () => ({ scr, zoomPt, cablePt, arcPt, ride, cur, tT, still, sideOf, shoreAt: typeof shoreAt === 'function' ? shoreAt : null, otherEnd, glowA, shadowE, petH, dspr, dput, lowFx, onScr, TAU, clamp, lerp, hh, puffSpr }), get BK() { return BK; }, P, TR, BURST, cur };
})();
if (typeof window !== 'undefined') window.STORM_ISLES_GL = STORM_ISLES_GL;
