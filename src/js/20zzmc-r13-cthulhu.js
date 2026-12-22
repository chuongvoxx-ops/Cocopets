/* ---------- (R13 CT) CTHULHU: the fourth boss of Rift 13, the room you arrived in (the user's brief docs/RIFT13-BRIEF.md 8 and 9) ----------
   THE HALL TURNED OVER. After the third guardian the hall (stage 0) plays the three doors' cues in the order the run met them (a
   breath, the fairies' answering call, the lake's last note), the die's six faces part into a gold launch ring and the dark moon
   overhead blinks. Standing in the ring jumps the pet up through the hanging ocean (the camera follows; a tap skips; reduced motion
   a soft fade); the veil folds space and the pet arrives on the underside of the very same dais (stage 4, this file): seen upside
   down at first, the camera turning with the pet all the way until it lands right side up (v580's Inception roll; reduced motion:
   a soft cut). The chipped edge of the old dais, the three doors beneath its glassy rim, his fingers uncurling from the rim.
   THE ARENA (stage 4: its own map, the boss-entry checkpoint: a wipe, a retry or a reload starts here with the team restored): a
   broad round ocean platform (24 tiles across) of black-green stone with the hall's twelve gold seal lines; around it a baked
   backdrop of violent water swirling into a vortex, colossal ruined arches and a distorted sky (GAP_EXT.r13abyss: two pictures
   painted once, drawImage only per frame). The player starts the fight by standing on the seal at the centre.
   CTHULHU (R13_CTHU_GL, 20zzmc1, draws him in one GPU pass when ready; a plain 2D picture otherwise): 300 bars, three forms, nine
   phases; every threshold a one-way transition with its own trigger, his health floored at each so no blow can skip one:
     I   The Awakening       300 -> 240   form 1; exactly three attacks: Ruinous Claw, Tentacle Judgment, Tide of Oblivion
     II  The Deep Answers    240 -> 180   Call of the Depths, Profane Cross, Drowned Mosaic introduced; then all six, varied
     III DOOM                180 -> 150   a 40 s cast: REDUCE CTHULHU TO 50% BEFORE DOOM COMPLETES; reaching 150 interrupts it;
                                          stagger and crowd control cannot; its completion knocks out every pet (the party wiped)
     IV  Three Voices        hold at 150  invulnerable; the three minibosses (R13_VOICES, 20zzmc2; a plain stand-in without it) and
                                          exactly two traps; he cycles three distinct attacks of I-II, one at a time; when all three
                                          are dead for good the traps clear and he staggers for exactly 6 s (open to blows, to 120)
     V   The Unbound         150 -> 90    form 2; up to two mechanics at once, each pair checked for a safe route (see routeOK)
     VI  Drowned World       90 -> 30     exactly 300 Drowned Thralls; Excalibur at the centre; a 30 s cast while he raises a dark
                                          blade (he is held at 90); each kill one soul flying to the sword; 250 souls: the sword
                                          wakes, the rest disperse, the pet draws it, blocks the blade, one counter-slash takes
                                          exactly 30 bars (90 -> 60), he is stunned; 249 at the end of the cast: the party wiped
     VII Unbound Catastrophe 30 -> 3      up to three mechanics at once; held at 3
     VIII The False Victory  3 -> 90 -> 15  once an attempt: he falls, rises as The End Beyond the Deep (form 3) at exactly 90 bars
     IX  End of Time         15 -> 0      END OF TIME — 13 SECONDS on the same combat clock; his death cancels it; else the party
                                          is wiped
   THE SIX CORE ATTACKS (each prepared, its danger zone painted exactly as it hits, the aim locked, then the impact; damage a share of
   the pet's maximum health per intended hit): Ruinous Claw three broad parallel lanes (25%); Tentacle Judgment circles lock on the
   pet's ground in turn and are struck in sequence (20% each); Tide of Oblivion a wall of water crossing the platform with one gap
   (22.5%); Call of the Depths the outer ground first (move in), then the inner (move out) (25%); Profane Cross straight then
   diagonal beams (or the reverse) through one point (22.5% a strike); Drowned Mosaic rings of sectors erupting in alternating
   groups (20% a pulse). One geometry drives the hit, the painted warning and the route check of each.
   THE COMBAT CLOCK: every telegraph, blow and deadline runs on the stage's own dt (the game's pauses and slow motion), held only by
   another system's cinematic (g.cineT); Time Stop and stuns do not hold it (DOOM and End of Time cannot be delayed).
   THE ENDING (section 9): every damaging effect removed at his death; the clear and the campaign victory recorded and saved at once
   (riftState().seals.rlyeh, .gaia; the first clear's rewards banked then and shown on the end panel: Rf.claim), so a skipped scene
   or a closed app loses nothing and nothing is given twice; the scene (a tap skips): the doors beneath the rim turn upright together,
   rain falls down, the wind moves away, the two fairies sing together, the hanging city sinks out of the sky, the twelve seal lines
   reconnect over Gaia, one ordinary die drops at the pet's feet and stays still. The run is made fresh (the replay rolls again).
   RETRY: everything of the encounter lives in one record made fresh by begin(): health, phase, casts, marks, minions, voices,
   Excalibur, the false victory, the timers. Completed doors and the die are kept (the hall's run record).
   Test hooks: R13_CTHU.test. window.__R13_CTHU_GL = 0 forces the 2D pictures. */
const R13_CTHU = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, ZK = 0.695;
  const cl = (u, a, b) => (u < (a == null ? 0 : a) ? (a == null ? 0 : a) : u > (b == null ? 1 : b) ? (b == null ? 1 : b) : u), lerp = (a, b, u) => a + (b - a) * u;
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - Math.pow(1 - cl(u), 3), eio = u => { u = cl(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  const angW = a => Math.atan2(Math.sin(a), Math.cos(a));
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const calm = () => lowFx() || (typeof reduceMotion !== 'undefined' && !!reduceMotion);
  const still = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const hexA = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${cl(a)})`; };
  const fam = () => (typeof arcFont !== 'undefined' ? arcFont : 'sans-serif');
  const GL = () => (typeof R13_CTHU_GL !== 'undefined' && R13_CTHU_GL && !(typeof window !== 'undefined' && window.__R13_CTHU_GL === 0) ? R13_CTHU_GL : null);
  const VO = () => (typeof R13_VOICES !== 'undefined' && R13_VOICES ? R13_VOICES : null);
  const R13R = () => (typeof R13 !== 'undefined' ? R13 : null);
  const ell = (c, x, y, rx, ry, a) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a || 0, 0, TAU); };
  const glowAt = (c, x, y, r, col, a) => { if (!(a > 0.01) || !(r > 0.5)) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0)); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };
  const rnd = s => { let x = s | 0 || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000; }; };
  const COL = { red: '#FF3A4A', warn: '#FF4D6A', hot: '#FFB0A0', safe: '#7FF0D8', teal: '#1FB8B0', tealHi: '#8FF0E4', gold: '#D9B35F', goldHi: '#FFE2A0', violet: '#A06AF0', doom: '#C83AFF', soul: '#BFF6FF',
    sea: '#0E4A52', foam: '#E8FFF8', skin: '#2E5A4E', skinHi: '#5FA08A', skinD: '#13261F', tent: '#B0708A', tentHi: '#E8B0C0', eye: '#FF8A2A', fissure: '#5FF0F0', blade: '#1A0E26', bladeHi: '#B080FF' };

  /* ================= the tuning ================= */
  const TUNE = {
    bars: 300, barMon: 0.8,          // his health in bars; a bar is this share of an average Fear monster's health (the rift's own measure)
    cut: { p2: 240, p3: 180, p4: 150, stag: 120, p6: 90, p7: 30, p8: 3, fv: 90, p9: 15 },
    doom: 40, stagger: 6, cast: 30, minions: 300, souls: 250, counter: 30, stun: 5, eot: 13, intro: 4.2, death: 4.6,
    dmg: { claw: 0.25, judg: 0.2, tide: 0.225, call: 0.25, cross: 0.225, mosaic: 0.2, orb: 0.1, laser: 0.14 },   // (R13 CT3: an abyssal orb, a death ray's touch (its i-frames between))
    idle: [null, 2.2, 2.0, 2.6, 2.6, 1.8, 1.8, 1.5, 1.5, 1.8],
    tellK: [null, 1.0, 0.95, 0.95, 1.0, 0.92, 0.9, 0.86, 0.86, 0.86],
    speed: 3.0, react: 0.3, margin: 0.45, planMs: 14,   // (R13 CT3: a wave's or a ray's route checks stop after this many ms in one frame: the turn falls to an ordinary attack)   // the route check: a conservative pet speed (tiles/s; the pet walks 4.3), a reaction time, a safety margin
    claw: { w: 2.6, gap: 2.4, tell: 1.7 },
    judg: { n: [null, 4, 4, 5, 4, 5, 5, 6, 6, 5], r: 1.35, first: 0.5, every: 0.52, strike: 0.95 },
    tide: { tell: 1.55, v: 7.0, th: 1.6, gw: 3.4 },
    call: { ro: 4.6, ri: 5.3, t1: 1.9, t2: 1.3 },
    cross: { w: 1.6, first: 1.75, every: 1.25 },
    mosaic: { rings: [3.6, 7.4], sect: [4, 8, 12], first: 1.85, every: 1.4, n: 4 },
    thrall: { hpK: 0.045, dmgK: 0.28, spawn: 2.2 },
    voice: { hpK: 7, dmgK: 1.0 },
  };
  const PH = [null, 'The Awakening', 'The Deep Answers', 'DOOM', 'Three Voices of R\u2019lyeh', 'The Unbound Form', 'Drowned World and Excalibur', 'Unbound Catastrophe', 'The False Victory', 'End of Time'];
  const KINDS = ['claw', 'judg', 'tide', 'call', 'cross', 'mosaic'];
  const NAME = { claw: 'Ruinous Claw', judg: 'Tentacle Judgment', tide: 'Tide of Oblivion', call: 'Call of the Depths', cross: 'Profane Cross', mosaic: 'Drowned Mosaic' };
  const POSE = { claw: 'claw', judg: 'tentacles', tide: 'tide', call: 'call', cross: 'cross', mosaic: 'mosaic' };
  const EOT_TEXT = 'END OF TIME \u2014 13 SECONDS', DOOM_TEXT = 'REDUCE CTHULHU TO 50% BEFORE DOOM COMPLETES';

  /* ================= the arena's map (the underside of the hall's dais, expanded) ================= */
  const AR = (() => { const K = R13R() && R13R().kit; if (!K) return null; const { grid, fillDisc, put, rows } = K;
    const W = 41, H = 41, G = grid(W, H, '~'), cx = 20.5, cy = 22.5, R = 12.3;
    fillDisc(G, cx, cy, R, '.');
    // the chipped edge of the old dais (in the hall its notch faced east; turned over it faces west)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (d > R - 1.7 && Math.abs(angW(a - PI + 0.15)) < 0.1 + (d - R + 1.7) * 0.05) put(G, x, y, '~'); }
    put(G, 20, 32, 'S');
    return { layout: rows(G), legend: {}, cx: cx + 1, cy: cy + 1, R, W, H }; })();

  /* ================= the land: the dais's underside, the abyss around it ================= */
  function deepFloor(c, X, Y, T, h, h2, x, y) { const R = rnd(x * 7919 + y * 104729 + 31); c.save(); c.beginPath(); c.rect(X, Y, T, T); c.clip();
    const g = c.createLinearGradient(X, Y, X + T, Y + T); g.addColorStop(0, 'rgba(120,220,200,.08)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); c.fillStyle = g; c.fillRect(X, Y, T, T);
    if (R() < 0.35) { c.strokeStyle = 'rgba(217,179,95,.16)'; c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); c.arc(X + R() * T, Y + R() * T, T * (0.25 + R() * 0.4), R() * TAU, R() * TAU + 2.2); c.stroke(); }
    if (R() < 0.2) { c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = Math.max(1, T * 0.02); c.beginPath(); const x0 = X + R() * T, y0 = Y + R() * T; c.moveTo(x0, y0); c.lineTo(x0 + (R() - 0.5) * T * 0.6, y0 + (R() - 0.5) * T * 0.6); c.stroke(); }
    if (R() < 0.15) { c.fillStyle = 'rgba(143,240,228,.06)'; c.fillRect(X, Y, T, T); }
    c.restore(); }
  /* the backdrop: two pictures painted once (the ruins, the sky folding round, the sea; the swirling foam) and laid round the arena's
     centre each frame (the foam turning slowly); a few foam rings at the rim (strokes) */
  const BK = { base: null, swirl: null, k: 0 };
  function bakeBack() { const lo = lowFx(), S = lo ? 640 : 1024; if (BK.base && BK.k === S) return; BK.k = S; const mk = n => { const cv = document.createElement('canvas'); cv.width = cv.height = n; return cv; };
    const R = rnd(13013), b = mk(S), g = b.getContext('2d'), c0 = S / 2;
    // the distorted sky at the rim (violet nebula, stars, the dark moon to the north), the sea curving up into it
    let gr = g.createRadialGradient(c0, c0, S * 0.1, c0, c0, S * 0.72); gr.addColorStop(0, '#04161C'); gr.addColorStop(0.32, '#062A30'); gr.addColorStop(0.5, '#0B3A44'); gr.addColorStop(0.62, '#17304E'); gr.addColorStop(0.78, '#2A1A4A'); gr.addColorStop(1, '#0A0618'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 220; i++) { const a = R() * TAU, r = S * (0.6 + R() * 0.4), x = c0 + Math.cos(a) * r, y = c0 + Math.sin(a) * r; g.fillStyle = `rgba(${R() < 0.3 ? '255,210,240' : '230,240,255'},${0.3 + R() * 0.6})`; g.fillRect(x, y, R() < 0.9 ? 1.2 : 2.2, R() < 0.9 ? 1.2 : 2.2); }
    for (let i = 0; i < 9; i++) { const a = R() * TAU, r = S * (0.62 + R() * 0.25), x = c0 + Math.cos(a) * r, y = c0 + Math.sin(a) * r, rr = S * (0.06 + R() * 0.1); const q = g.createRadialGradient(x, y, 0, x, y, rr); q.addColorStop(0, i % 2 ? 'rgba(170,80,220,.35)' : 'rgba(60,200,220,.25)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    { const x = c0, y = S * 0.07, rr = S * 0.07; const q = g.createRadialGradient(x - rr * 0.3, y - rr * 0.3, rr * 0.2, x, y, rr); q.addColorStop(0, '#2A3A44'); q.addColorStop(1, '#0A1014'); g.fillStyle = q; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); g.strokeStyle = 'rgba(143,240,228,.35)'; g.lineWidth = 2; g.stroke(); }
    // the colossal ruins: a broken ring of arches and columns standing in the sea round the platform
    const ring = (r0, h, n, col, rim) => { for (let i = 0; i < n; i++) { if (R() < 0.22) continue; const a0 = i / n * TAU, a1 = (i + 0.78) / n * TAU, rr = S * r0, hh = S * h * (0.7 + R() * 0.5);
        g.fillStyle = col; g.beginPath(); g.arc(c0, c0, rr + hh, a0, a1); g.arc(c0, c0, rr, a1, a0, true); g.closePath(); g.fill();
        g.fillStyle = 'rgba(4,14,18,.95)'; for (let k = 0; k < 3; k++) { const am = lerp(a0, a1, (k + 0.5) / 3), aw = (a1 - a0) / 9; g.beginPath(); g.arc(c0, c0, rr + hh * 0.72, am - aw, am + aw); g.arc(c0, c0, rr + hh * 0.08, am + aw * 0.8, am - aw * 0.8, true); g.closePath(); g.fill(); }
        g.strokeStyle = rim; g.lineWidth = 1.5; g.beginPath(); g.arc(c0, c0, rr + hh, a0, a1); g.stroke();
        if (R() < 0.5) { const am = lerp(a0, a1, R()), cx2 = c0 + Math.cos(am) * (rr + hh * 1.2), cy2 = c0 + Math.sin(am) * (rr + hh * 1.2); g.fillStyle = col; g.beginPath(); g.arc(cx2, cy2, S * 0.012, 0, TAU); g.fill(); } } };
    ring(0.43, 0.05, 22, '#1E2E34', 'rgba(143,240,228,.4)'); ring(0.53, 0.06, 26, '#18262E', 'rgba(217,179,95,.35)');
    // the sea's churn between the ruins (whitecaps)
    for (let i = 0; i < 260; i++) { const a = R() * TAU, r = S * (0.3 + R() * 0.32), x = c0 + Math.cos(a) * r, y = c0 + Math.sin(a) * r, len = S * (0.01 + R() * 0.03); g.strokeStyle = `rgba(220,255,248,${0.08 + R() * 0.22})`; g.lineWidth = 1 + R() * 1.5; g.beginPath(); g.arc(c0, c0, r, a, a + len / r); g.stroke(); }
    // the swirl: spiral foam arms drawn into the vortex under the platform
    const sw = mk(S), h = sw.getContext('2d'), R2 = rnd(4242);
    for (let arm = 0; arm < 7; arm++) { const a0 = arm / 7 * TAU; for (let k = 0; k < 26; k++) { const u = k / 26, r = S * (0.18 + u * 0.3), a = a0 + u * 3.2 + (R2() - 0.5) * 0.2; h.strokeStyle = `rgba(${R2() < 0.5 ? '200,255,245' : '120,220,230'},${(0.06 + 0.22 * Math.sin(PI * u)) * (0.6 + R2() * 0.6)})`; h.lineWidth = 1 + 3 * Math.sin(PI * u); h.beginPath(); h.arc(c0, c0, r, a, a + 0.35 + R2() * 0.3); h.stroke(); } }
    BK.base = b; BK.swirl = sw; }
  // (the two pictures given back when the arena closes: about 8 MB at full size)
  function releaseBack() { for (const k of ['base', 'swirl']) { const cv = BK[k]; if (cv) { cv.width = cv.height = 1; BK[k] = null; } } BK.k = 0; }
  let BK_X = null;   // (the live stage's helpers)
  function backPaint(c, o) { try { bakeBack(); } catch (e) { c.fillStyle = '#04161C'; c.fillRect(0, 0, o.W, o.H); return; }
    c.fillStyle = '#04161C'; c.fillRect(-o.W, -o.H, o.W * 3, o.H * 3);
    const A = AR, T = o.T, X0 = (A.cx - o.camX) * T + o.W / 2, Y0 = (A.cy - o.camY) * T + o.H / 2, span = A.R * 3.4 * T;
    c.drawImage(BK.base, X0 - span, Y0 - span, span * 2, span * 2);
    if (BK.swirl) { c.save(); c.translate(X0, Y0); c.rotate(still() ? 0 : -(o.t || 0) * 0.05); c.globalAlpha = 0.85; c.drawImage(BK.swirl, -span, -span, span * 2, span * 2); c.restore(); }
    // foam breaking at the rim (two dashed rings turning)
    if (!lowFx()) { c.save(); c.lineCap = 'round'; for (let i = 0; i < 2; i++) { const rr = (A.R + 0.5 + i * 0.9) * T; c.strokeStyle = `rgba(230,255,250,${0.32 - i * 0.12})`; c.lineWidth = Math.max(1.5, T * (0.16 - i * 0.05)); c.setLineDash([T * 0.9, T * 0.6 + i * T * 0.4]); c.lineDashOffset = still() ? 0 : (o.t || 0) * T * (1.4 - i * 0.6); c.beginPath(); c.arc(X0, Y0, rr, 0, TAU); c.stroke(); } c.setLineDash([]); c.restore(); } }
  let LANDS = false;
  function land() { if (LANDS || typeof BIOMES === 'undefined') return; LANDS = true; const B0 = BIOMES.r13hall || {};
    BIOMES.r13deep = Object.assign({}, B0, { name: 'The Room You Arrived In', gap: 'r13abyss', dark: 0.06, bg: '#04161C', fog: '#04161C', accent: COL.tealHi, light: COL.goldHi,
      floor: ['#18241F', '#16211D', '#1B2823'], grout: '#090F0D', hi: '#33463E', top: '#2A3A33', face: '#1A2622', faceD: '#090F0D', cliff: '#040807', floorFn: deepFloor });
    if (typeof BIOME_ORDER !== 'undefined') BIOME_ORDER.push('r13deep');
    if (typeof DARK_COL !== 'undefined') DARK_COL.r13deep = '4,12,12';
    if (typeof ROOM_SHAPES !== 'undefined') ROOM_SHAPES.r13deep = ['oval'];
    if (typeof window !== 'undefined') { window.GAP_EXT = window.GAP_EXT || {};
      GAP_EXT.r13abyss = { base: '#04161C',
        paint(c, S, R) { c.fillStyle = '#062A30'; c.fillRect(0, 0, S, S); c.strokeStyle = 'rgba(200,255,245,.2)'; c.lineWidth = 1.2; for (let i = 0; i < 22; i++) { const x = R() * S, y = R() * S, r = 4 + R() * 10; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { c.beginPath(); c.arc(x + ox, y + oy, r, 0, 1.6); c.stroke(); } } },
        back(c, o) { if (!(typeof R13_CTHU_ARENA !== 'undefined' && R13_CTHU_ARENA.back(c, o, AR))) backPaint(c, o); } }; } }   // (R13 CA: the rebuilt ocean, ruins and storm, 20zzmc4)
  land();

  /* ================= the Drowned Thralls (Phase VI's 300: a cheap monster, a plain picture baked once into the sprite cache) ================= */
  if (typeof MON !== 'undefined' && !MON.r13thrall) MON.r13thrall = { name: 'Drowned Thrall', from: 999, hp: 60, spd: 2.1, r: 0.36, dmg: 10, xp: 1, coin: 0.12, color: '#2F6F6A', bio: 'r13deep', tip: 'A drowned servant of the deep with one green eye. Each one slain gives a soul to Excalibur.', kit: [] };
  if (typeof DunArt !== 'undefined' && DunArt.MP && !DunArt.MP.r13thrall) { Object.assign(DunArt.EXT, { r13thrall: 1.5 }); Object.assign(DunArt.NF, { r13thrall: 4 });
    DunArt.MP.r13thrall = (c, r, ph, o) => { const s = Math.sin(ph * TAU), col = (o && o.color) || '#2F6F6A';
      c.fillStyle = 'rgba(2,10,12,.35)'; ell(c, 0, r * 0.62, r * 0.8, r * 0.2); c.fill();
      c.strokeStyle = '#163A36'; c.lineWidth = Math.max(1.2, r * 0.14); c.lineCap = 'round'; c.beginPath(); c.moveTo(-r * 0.25, r * 0.2); c.lineTo(-r * 0.32 - s * r * 0.1, r * 0.6); c.moveTo(r * 0.25, r * 0.2); c.lineTo(r * 0.32 + s * r * 0.1, r * 0.6); c.stroke();
      const g = c.createLinearGradient(0, -r * 0.8, 0, r * 0.4); g.addColorStop(0, '#5FA08A'); g.addColorStop(1, col); c.fillStyle = g; c.beginPath(); c.moveTo(-r * 0.5, r * 0.3); c.quadraticCurveTo(-r * 0.62, -r * 0.5, 0, -r * 0.85); c.quadraticCurveTo(r * 0.62, -r * 0.5, r * 0.5, r * 0.3); c.closePath(); c.fill(); c.strokeStyle = '#0E2420'; c.lineWidth = Math.max(1, r * 0.08); c.stroke();
      c.strokeStyle = '#C890A8'; c.lineWidth = Math.max(1, r * 0.08); for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * r * 0.16, -r * 0.18); c.quadraticCurveTo(i * r * 0.22 + s * r * 0.08, r * 0.05, i * r * 0.14, r * 0.22); c.stroke(); }
      c.fillStyle = '#CFFF6A'; ell(c, 0, -r * 0.42, r * 0.13, r * 0.1); c.fill(); c.fillStyle = '#10200A'; ell(c, 0, -r * 0.42, r * 0.04, r * 0.08); c.fill(); }; }
  if (typeof DunAI !== 'undefined' && DunAI.mon && !DunAI.mon.r13thrall) DunAI.mon.r13thrall = (m, A) => { m.mode = null; A.steer(A.sp); };

  let S = null;     // the encounter
  let ST0 = null;   // the arena stage's own state (arrival, the seal), live while stage 4 runs
  let ARRIVE = 0;   // set by the hall's launch: the next arena stage begins with the arrival
  let CLAIM = null; // the first clear's reward lines, for the end panel (Rf.claim)
  const sfx = (X, k, ...a) => { const s = X && X.sfx; if (s && s[k]) try { s[k](...a); } catch (e) { /* (no sound) */ } };
  const note = (X, f, d, ty, v, f1, dl) => { try { const s = X && X.sfx; if (s && s.note) s.note(f, d, ty || 'sine', v == null ? 0.05 : v, f1, dl); } catch (e) { /* no sound */ } };
  const say = (X, t, sub, col, dur, big) => { try { X.banner(t, sub || '', col || COL.tealHi, dur || 2.4, big !== false); } catch (e) {} };
  const saveNow = () => { try { if (typeof saveLocalNow === 'function') saveLocalNow(); else if (typeof saveSoon === 'function') saveSoon(); } catch (e) {} };

  /* ================= THE HALL TURNED OVER (stage 0, after three clears): the launch ring and the jump ================= */
  function hall(X, self, H, o) {
    const me = X.me, g = X.g, D = o.die, R13x = R13R(), ord = R13x ? R13x.order() || ['fear', 'love', 'sad'] : ['fear', 'love', 'sad'];
    const L = { t: 0, jump: null, cue: 0, moon: 0, said: false };
    // the doors' cues in the order the run met them: a breath (Fear), the fairies' call and answer (Love), the lake's last note (Sadness)
    const cue = id => { if (id === 'fear') { note(X, 92, 1.6, 'sawtooth', 0.04, 60); note(X, 70, 1.4, 'sine', 0.05, 110, 0.9); } else if (id === 'love') { note(X, 880, 0.3, 'sine', 0.05); note(X, 1175, 0.36, 'sine', 0.05, null, 0.42); } else { note(X, 523, 2.2, 'triangle', 0.05, 520); } };
    const ringPt = (i, t) => { const a = i / 6 * TAU + (still() ? 0 : t * 0.4), r = 1.85 + 0.12 * Math.sin(t * 1.3 + i); return { x: D.x + Math.cos(a) * r, y: D.y + 0.2 + Math.sin(a) * r * 0.62, a }; };
    const api = {
      update(dt) { L.t += dt;
        if (L.cue < 3 && L.t > 1.0 + L.cue * 1.5) { const id = ord[L.cue]; cue(id); try { X.text(o.doorP[id].x, o.doorP[id].y - 4.4, id === 'fear' ? 'a breath' : id === 'love' ? 'the fairies answer' : 'the last note', id === 'fear' ? '#FF8A9A' : id === 'love' ? '#FFB4DA' : '#B8D0FF', 12); } catch (e) {} L.cue++; }
        if (!L.said && L.t > 5.4) { L.said = true; say(X, 'The die opens into a launch ring', 'Step into the gold ring', COL.goldHi, 3.2); sfx(X, 'hum'); }
        L.moon = L.t > 5.0 && L.t < 5.9 ? Math.sin((L.t - 5.0) / 0.9 * PI) : 0;
        const J = L.jump;
        if (J) { J.t += dt; const cm = calm(), up = cm ? 0.6 : 1.35, at = cm ? 0.9 : 1.95; me.vx = me.vy = 0; me.inv = Math.max(me.inv || 0, 0.5); g.cineT = Math.max(g.cineT || 0, 0.1);
          if (J.t < 0.22) { me.x = D.x; me.y = D.y; me.z = 0; me.sq = Math.max(me.sq || 0, 0.6); }
          else { const u = cl((J.t - 0.22) / up); me.z = (cm ? 6 : 15) * (u * u * (1.6 - 0.6 * u)); }
          if (!J.done && J.t >= at) { J.done = true; ARRIVE = Date.now(); try { X.finishWin(); } catch (e) {} }
          return; }
        // the ring: stepping into it jumps the pet (not while it dodges or is down)
        if (!me.dead && !g.won && L.t > 1.2 && Math.hypot(me.x - D.x, me.y - D.y) < 1.15 && !me.dodge) { L.jump = { t: 0, done: false }; sfx(X, 'jump'); try { X.ring(D.x, D.y, 0.2, 2.4, 0.5, COL.goldHi); } catch (e) {} }
      },
      drawDie(c, Xs, Ys, T) {   // the six faces parted into a ring round a gold launch ring
        const t = L.t, k = sstep(0.4, 2.6, t);
        c.save(); c.strokeStyle = hexA(COL.goldHi, 0.85); c.lineWidth = Math.max(1.5, T * 0.09); ell(c, Xs, Ys, T * 1.25 * k, T * 0.62 * k); c.stroke(); c.lineWidth = Math.max(1, T * 0.05); ell(c, Xs, Ys, T * 0.92 * k, T * 0.45 * k); c.stroke(); c.restore();
        glowAt(c, Xs, Ys, T * 2.2, COL.goldHi, 0.25 + 0.12 * Math.sin(t * 2.4));
        for (let i = 0; i < (calm() ? 3 : 7); i++) { const u = ((t * 0.55 + i / 7) % 1); glowAt(c, Xs + Math.sin(i * 2.1 + t) * T * 0.5, Ys - u * T * 3.4, T * 0.2, COL.goldHi, 0.7 * (1 - u)); }
        const pips = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
        for (let i = 0; i < 6; i++) { const p = ringPt(i, t), x = lerp(Xs, X.sx(p.x), k), y = lerp(Ys - T * 1.6, X.sy(p.y) - T * 1.1, k), s = T * 0.42;
          c.save(); c.translate(x, y); c.rotate((1 - k) * (i - 2.5) * 0.4); c.fillStyle = '#16211D'; c.strokeStyle = hexA(COL.gold, 0.95); c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.rect(-s, -s, s * 2, s * 2); c.fill(); c.stroke();
          c.fillStyle = COL.goldHi; for (const [u, v] of pips[i + 1]) { c.beginPath(); c.arc(u * s * 0.55, v * s * 0.55, Math.max(1, s * 0.16), 0, TAU); c.fill(); } c.restore(); glowAt(c, x, y, T * 0.6, COL.goldHi, 0.18); }
        return true; },
      drawOver(c) { const W = X.W(), Hh = X.H(), J = L.jump;
        // the dark moon above blinks (an eye of the deep, briefly)
        if (L.moon > 0.01) { const x = W / 2, y = 54, r = 26; c.save(); c.fillStyle = 'rgba(6,10,14,.9)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(143,240,228,.35)'; c.lineWidth = 1.5; c.stroke();
          c.fillStyle = hexA('#FF8A2A', 0.9 * L.moon); ell(c, x, y, r * 0.8, r * 0.16 * L.moon); c.fill(); c.fillStyle = '#100404'; ell(c, x, y, r * 0.08, r * 0.14 * L.moon); c.fill(); glowAt(c, x, y, r * 1.6, '#FF8A2A', 0.3 * L.moon); c.restore(); }
        if (!J) return; const cm = calm(), at = cm ? 0.9 : 1.95, px = X.sx(me.x), py = X.sy(me.y) - (me.z || 0) * X.Tz();
        if (!cm) { // the hanging ocean overhead parting round the landing point
          const u = sstep(0.3, 1.5, J.t), part = sstep(0.95, 1.7, J.t), top = lerp(-Hh * 0.2, Hh * 0.55, u);
          c.save(); c.beginPath(); c.rect(0, 0, W, top); if (part > 0) { c.moveTo(px + part * W * 0.7, Math.min(top, py)); c.arc(px, Math.min(top, py), part * W * 0.7, 0, TAU, true); } c.clip('evenodd');
          const gr = c.createLinearGradient(0, 0, 0, Math.max(1, top)); gr.addColorStop(0, '#04262C'); gr.addColorStop(1, '#2FA0A0'); c.fillStyle = gr; c.fillRect(0, 0, W, top);
          c.strokeStyle = 'rgba(220,255,250,.35)'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { const y = top - i * 22 - ((J.t * 60) % 22); c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= W; x += 24) c.lineTo(x, y + Math.sin(x * 0.05 + i + J.t * 4) * 5); c.stroke(); } c.restore(); }
        // the veil: space folds (a soft fade with reduced motion; no flash)
        const v = sstep(at - (cm ? 0.6 : 0.5), at, J.t); if (v > 0) { c.save(); c.fillStyle = cm ? `rgba(4,22,28,${v})` : `rgba(200,255,245,${v})`; c.fillRect(0, 0, W, Hh); c.restore(); } },
      cam() { const J = L.jump; if (!J) return null; return { x: me.x, y: me.y - (me.z || 0), k: 1, zoom: 0.8 }; },
      tap() { if (L.jump && !L.jump.done) { L.jump.t = Math.max(L.jump.t, calm() ? 0.89 : 1.94); return true; } return false; },
      goal() { return L.jump ? 'Through the hanging ocean' : 'Step into the launch ring'; },
      hint() { return L.jump ? null : { x: D.x, y: D.y }; },
      /* the hall's own module wrapped: its pieces first, the ring's after */
      wrap(mod) { return Object.assign({}, mod, {
        update(dt) { if (mod.update) mod.update(dt); api.update(dt); },
        drawGround(c) { if (mod.drawGround) mod.drawGround(c); },
        drawOver(c) { if (mod.drawOver) mod.drawOver(c); api.drawOver(c); },
        cam: () => api.cam() || (mod.cam ? mod.cam() : null), tap: (x, y) => api.tap() || !!(mod.tap && mod.tap(x, y)),
        goal: () => api.goal(), hint: () => api.hint() }); },
      get L() { return L; },
    };
    return api;
  }

  /* ================= THE ARENA (stage 4) ================= */
  function makeArena(X, self, H) {
    const me = X.me, g = X.g, A = AR, C = { x: A.cx, y: A.cy, r: A.R }, arr = ARRIVE && Date.now() - ARRIVE < 600000; ARRIVE = 0;
    const L = { x: C.x, y: C.y + C.r * 0.5 };
    me.x = L.x; me.y = L.y; me.vx = me.vy = 0;
    const T0 = { t: 0, arr: arr ? { t: 0, landed: false } : null, fade: arr && calm() ? 0 : arr ? 1 : 0, uncurl: 0, said: 0, began: false, won: false, props: null };
    { const F = typeof R13_CTHU_FX !== 'undefined' ? R13_CTHU_FX : null; if (F) T0.props = F.propsFor(C); }   // (R13 CT3: the drowned obelisks round the rim)
    ST0 = T0; BK_X = X;
    if (T0.arr) { me.z = 10; g.roll.a = calm() ? 0 : PI; g.cineT = Math.max(g.cineT || 0, 0.2); me.inv = 3; }
    // the seal at the centre: standing on it a moment begins the fight (the player starts it)
    const seal = H.obj({ x: C.x, y: C.y, r: 1.3, label: 'Face Cthulhu', use() { if (T0.began || T0.arr) return; T0.began = true; seal.label = ''; begin(X, H, self, C); } });
    seal.draw = () => {};
    // his picture before the fight (dormant, the fingers uncurling from the rim) and the sword's stone
    H.obj({ x: C.x, y: C.y - C.r - 1.2, dy: -200, kind: 'cthuIdle', r: 0, label: '', draw: c => { if (!S && !T0.won) safeDraw(c, cc => drawAny(cc, X, { x: C.x, y: C.y - C.r - 1.2, form: 1, pose: 'idle', t: T0.t, u: T0.uncurl, aim: PI / 2, glow: 0.3, hp: 1, hit: 0, lowFx: lowFx(), arena: { cx: C.x, cy: C.y, r: C.r }, dormant: 1 - T0.uncurl })); } });
    try { const api = typeof arc !== 'undefined' && arc && arc.game; if (api && typeof api.destroy === 'function' && !api.__ctw) { const d0 = api.destroy; api.destroy = function () { try { stop(); } catch (e) {} if (ST0 === T0) ST0 = null; releaseBack(); return d0.apply(this, arguments); }; api.__ctw = 1; } } catch (e) { /* (the stage's own stop) */ }
    const intro = () => { say(X, 'THE ROOM YOU ARRIVED IN', 'You stand on the underside of the hall', COL.tealHi, 3.0, true); setTimeout(() => { if (ST0 === T0 && !T0.began) say(X, 'He was holding the room in his hands', 'All the while you rolled the die', COL.goldHi, 3.2, false); }, 3200); };
    if (!arr) setTimeout(() => { if (ST0 === T0) { say(X, 'Cthulhu \u00b7 The Room You Arrived In', 'Stand on the seal at the centre to face him', COL.tealHi, 3.0, true); } }, 700);
    const mod = {
      surfAt: () => 0,
      petSurf: () => g.roll.a,
      update(dt) { T0.t += dt;
        if (T0.arr) arriveTick(dt);
        else { T0.fade = Math.min(1, T0.fade + dt * 2.5); if (Math.abs(g.roll.a) > 1e-4) { g.roll.a = 0; } }
        if (!T0.arr) T0.uncurl = Math.min(1, T0.uncurl + dt * 0.45);
      },
      drawGround(c) { safeDraw(c, cc => drawArenaGround(cc, X, C, T0)); },
      drawOver(c) { if (T0.fade < 1) { c.save(); c.fillStyle = `rgba(4,22,28,${1 - T0.fade})`; c.fillRect(0, 0, X.W(), X.H()); c.restore(); }
        if (T0.arr && !calm()) { const a = T0.arr, k = 1 - sstep(0, 0.5, a.t); if (k > 0) { c.save(); c.fillStyle = `rgba(200,255,245,${k})`; c.fillRect(0, 0, X.W(), X.H()); c.restore(); } } },
      cam() { if (T0.arr) return { x: me.x, y: me.y - (me.z || 0), k: 1, zoom: 0.72 }; return { x: lerp(me.x, C.x, 0.35), y: lerp(me.y, C.y - C.r - 2.5, 0.42), k: 0.9, zoom: 0.56 }; },
      goal() { return T0.arr ? 'Landing' : 'Stand on the seal at the centre to face Cthulhu'; },
      hint() { return T0.arr || T0.began ? null : seal; },
      tap() { if (T0.arr && !T0.arr.landed) { T0.arr.t = Math.max(T0.arr.t, 1.75); return true; } return false; },
      onBossDeath: () => false,
    };
    function arriveTick(dt) { const a = T0.arr, cm = calm(); a.t += dt; g.cineT = Math.max(g.cineT || 0, 0.1); me.vx = me.vy = 0; me.inv = Math.max(me.inv || 0, 0.6);
      const hold = cm ? 0 : 0.55, fall = cm ? 0.7 : 1.25, settle = cm ? 0.25 : 0.65;
      if (cm) T0.fade = Math.min(1, a.t / 0.6);
      const u = cl((a.t - hold) / fall); me.x = L.x; me.y = L.y; me.z = 10 * (1 - u * u);
      // the camera turns with the pet all the way (it stays upright on screen while the old floor overhead swings beneath it)
      if (!cm) g.roll.a = PI + PI * eio(cl((a.t - hold * 0.6) / (fall + hold * 0.4)));
      if (u >= 1 && !a.landed) { a.landed = true; me.z = 0; me.sq = Math.max(me.sq || 0, 0.7); sfx(X, 'land'); try { X.ring(L.x, L.y, 0.2, 2.2, 0.5, COL.goldHi); X.shake(cm ? 0 : 3, 0.15); } catch (e) {} }
      if (a.landed && a.t >= hold + fall + settle) { g.roll.a = 0; T0.arr = null; T0.fade = 1; g.cineT = 0; me.inv = 1.0; intro(); } }
    return mod;
  }
  const safeDraw = (c, f) => { try { c.save(); f(c); } catch (e) { if (typeof console !== 'undefined') console.warn('Cthulhu: draw', e); } finally { c.restore(); } };

  /* the platform's own marks: the twelve gold seal lines and rings of the old dais, its glass rim with the three doors seen beneath it,
     the seal at the centre (lit until the fight begins) */
  function drawArenaGround(c, X, C, T0) { const T = X.Tz(), Xc = X.sx(C.x), Yc = X.sy(C.y), R = C.r * T, t = (T0 && T0.t) || 0;
    const CA = typeof R13_CTHU_ARENA !== 'undefined' && R13_CTHU_ARENA.drawGround(c, X, C, T0);   // (R13 CA: the GPU platform, its glass rim and the doors beneath it, 20zzmc4)
    if (T0 && T0.props && typeof R13_CTHU_FX !== 'undefined') R13_CTHU_FX.drawProps(c, X, T0.props, t);
    if (!CA) { c.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + PI / 12; c.strokeStyle = hexA(COL.gold, 0.6); c.lineWidth = Math.max(1.5, T * 0.09); c.beginPath(); c.moveTo(Xc + Math.cos(a) * T * 3.2, Yc + Math.sin(a) * T * 3.2); c.lineTo(Xc + Math.cos(a) * (R - T * 1.4), Yc + Math.sin(a) * (R - T * 1.4)); c.stroke(); }
    for (const [rr, w] of [[3.0, 0.08], [7.4, 0.05], [C.r - 1.4, 0.1]]) { c.strokeStyle = hexA(COL.gold, 0.55); c.lineWidth = Math.max(1, T * w); c.beginPath(); c.arc(Xc, Yc, T * rr, 0, TAU); c.stroke(); }
    // the glass rim: the three doors of the hall seen beneath it, upside down (the hall's north rim, turned over: south)
    c.save(); c.beginPath(); c.arc(Xc, Yc, R, 0, TAU); c.arc(Xc, Yc, R - T * 1.35, 0, TAU, true); c.clip('evenodd');
    const gr = c.createRadialGradient(Xc, Yc, R - T * 1.4, Xc, Yc, R); gr.addColorStop(0, 'rgba(20,60,60,.25)'); gr.addColorStop(1, 'rgba(120,230,220,.32)'); c.fillStyle = gr; c.fillRect(Xc - R, Yc - R, R * 2, R * 2);
    const R13x = R13R(), doors = [['fear', PI / 2 + 0.72], ['love', PI / 2], ['sad', PI / 2 - 0.72]];
    for (const [id, a] of doors) { const x = Xc + Math.cos(a) * (R - T * 0.65), y = Yc + Math.sin(a) * (R - T * 0.65); c.save(); c.globalAlpha = 0.72; c.translate(x, y); c.rotate(a - PI / 2 + (T0 && T0.doorsUp ? PI * (1 - T0.doorsUp) : PI)); c.translate(-x, -y);
      if (R13x && R13x.drawDoor) R13x.drawDoor(c, x, y + T * 0.7, T * 0.42, id, R13x.isDone(id) ? 'done' : 'shut', t); c.restore(); }
    c.restore();
    c.strokeStyle = hexA(COL.tealHi, 0.35); c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.arc(Xc, Yc, R - T * 1.35, 0, TAU); c.stroke(); }
    // the seal (the way into the fight), and while it waits a soft gold light
    if (T0 && !T0.began) { const p = 0.5 + 0.5 * Math.sin(t * 2.2); c.strokeStyle = hexA(COL.goldHi, 0.6 + 0.3 * p); c.lineWidth = Math.max(1.5, T * 0.1); c.beginPath(); c.arc(Xc, Yc, T * 1.3, 0, TAU); c.stroke(); glowAt(c, Xc, Yc, T * 2.4, COL.goldHi, 0.18 + 0.1 * p); }
    else { const gr2 = c.createRadialGradient(Xc, Yc, 0, Xc, Yc, T * 2.8); gr2.addColorStop(0, 'rgba(143,240,228,.18)'); gr2.addColorStop(1, 'rgba(143,240,228,0)'); c.fillStyle = gr2; c.beginPath(); c.arc(Xc, Yc, T * 2.8, 0, TAU); c.fill(); } }

  /* ================= THE ENCOUNTER ================= */
  function begin(X, H, self, arena) {
    if (S) stop(); if (!X || !X.mons || !X.spawnMon) return false;
    const g = X.g, me = X.me, C = { x: arena.x != null ? arena.x : arena.cx, y: arena.y != null ? arena.y : arena.cy, r: arena.r };
    // his measure: an average Fear monster's health and a latchling's blow, as this rift makes them (a probe, taken straight back out)
    let monHp = 300, monDmg = 30; try { const fk = X.F && X.F.rift && X.F.rift.foeK, hpk = fk ? fk.mon : 1; let tot = 0, n = 0;
      for (const t of ['latchling', 'galehound', 'bellwidow', 'hollowchoir']) { if (typeof MON === 'undefined' || !MON[t]) continue; const pr = X.spawnMon(t, C.x, C.y, { pack: 500 }); if (!pr) continue; const i = X.mons.indexOf(pr); if (i >= 0) X.mons.splice(i, 1); tot += pr.maxhp * hpk * [7, 5, 4, 4][n]; n++; if (t === 'latchling') monDmg = pr.dmg; }
      if (n === 4) monHp = tot / 20; } catch (e) { /* (the defaults) */ }
    const barHP = Math.max(1, monHp * TUNE.barMon), hp = barHP * TUNE.bars;
    const m = { type: 'r13cthu', boss: 'r13cthu', fiend: 'r13cthu', cthuBoss: true, bk: { id: 'r13cthu', name: 'Cthulhu', title: 'The Great Dreamer', ai: 'r13cthu', spd: 0 }, mini: false, lesser: false, bname: 'Cthulhu',
      x: C.x, y: C.y - C.r + 1.0, r: 2.0, maxhp: hp, spd: 0, dmg: monDmg, xp: 900, color: '#1E3A32', glow: COL.tealHi, aggro: true, act: 'enter', actT: 0, phase: 0, cd: 9, z: 0, t: 0, flash: 0, burn: 0, burnD: 0, venom: 0, venomT: 0,
      chill: 0, freeze: 0, stun: 0, kbx: 0, kby: 0, atkCd: 0, mv: 2, hitSq: 0, ph: 0, wob: 0, face: 1, step: 0, flank: 0, still: true, landed: true, noTouch: true, foeK: 1 };
    S = { X, H, self, mod: self && self.mod, g, me, m, C, barHP, monHp, monDmg, phase: 1, form: 1, mode: 'intro', t: 0, ft: 0, bt: 0, introT: 0, deadT: 0, acts: [], pick: 0, idleT: 1.6, cine: true, lastG: null, fx: [], objs: [],
      pose: { name: 'idle', t: 0, u: 0, aim: PI / 2, glow: 0.4 }, doom: null, voices: null, stag: null, trans: null, dw: null, exc: null, fv: null, eot: null, p4set: null, lock: false, recorded: false, scene: null, grid: null,
      stat: { hits: {}, dmgIn: {}, phaseAt: {}, routes: { checked: 0, ok: 0, retried: 0, dropped: 0, fail: 0 }, combos: [], souls: 0, dispersed: 0, wipe: [], fvCount: 0, excCount: 0, counter: null, lastHit: null,
        orb: { casts: 0, patterns: [], tries: 0, thinned: 0, skipped: 0, hits: 0 }, laser: { casts: 0, kinds: [], tries: 0, skipped: 0, combos: 0, shattered: 0 } },
      orbW: null, las: null, specCd: 2, lastSpec: null, orbLast: null, lasLast: null, ilog: [], ipend: [], fg: null, props: [], drawn: {} };
    // his health never passes the current threshold in one blow (each phase's transition is always reached in turn): a floor per state
    // (a blow takes him down to the floor at most; with the floor above him, or while he cannot be hurt, nothing changes; S.setHP is the
    // fight's own hand: the counter-slash, the false victory, his death)
    { let hp0 = hp; Object.defineProperty(m, 'hp', { configurable: true, enumerable: true, get: () => hp0, set: v => { if (!(v < hp0)) { hp0 = v; return; } const f = S && S.m === m ? floorHP() : -Infinity; hp0 = Math.max(v, Math.min(hp0, f)); } }); S.setHP = v => { hp0 = v; }; }
    m.guardFn = () => (S && S.m === m && (S.lock || S.mode !== 'fight') ? 0 : 1);
    X.mons.push(m); g.boss = m; g.bossShow = null; g.shownBoss = true; g.bossIntro = TUNE.intro;
    m.ownBar = (c, W) => { try { drawBar(c, W); } catch (e) { /* (its bar this frame) */ } }; m.goalFn = () => goalText();
    if (H && H.obj) { S.objs.push(H.obj({ x: C.x, y: C.y - C.r - 1.2, dy: -200, kind: 'cthuBody', r: 0, label: '', draw: c => safeDraw(c, drawBody) })); }
    // the route check's sample points (inside the platform, off the rim)
    { const sp = 0.8, n = Math.ceil(C.r * 2 / sp) + 1, idx = new Int32Array(n * n).fill(-1), pts = [];
      for (let iy = 0; iy < n; iy++) for (let ix = 0; ix < n; ix++) { const x = -C.r + ix * sp, y = -C.r + iy * sp, d = Math.hypot(x, y); if (d < C.r - 0.8 && !(y < -C.r + 3.2 && Math.abs(x) < 3)) { idx[iy * n + ix] = pts.length; pts.push({ x: C.x + x, y: C.y + y, ix, iy }); } }
      S.grid = { s: sp, n, idx, pts }; }
    // (R13 CT3) the fine grid of the time-stepped route check, the drowned obelisks round the rim, the pools emptied
    { const F = FXM(); if (F) { S.fg = F.grid(C, 0.5, (x, y) => y < -C.r + 3.2 && Math.abs(x) < 3); S.props = (ST0 && ST0.props) || F.propsFor(C); for (const p of S.props) p.broken = false; F.reset(); } }
    hook(S.mod);
    g.cineT = Math.max(g.cineT || 0, 0.1); sfx(X, 'hum'); try { X.shake(calm() ? 0 : 4, 1.0); } catch (e) {}
    try { const ST = X.ST && X.ST(); if (ST && ST.hp) { me.hp = Math.max(me.hp, ST.hp); } } catch (e) {}
    return true;
  }
  const barsF = () => (S ? Math.max(0, S.m.hp / S.barHP) : 0);
  const bars = () => (S ? Math.max(0, Math.ceil(Math.max(0, S.m.hp) / S.barHP - 1e-9)) : 0);
  const at = k => k * S.barHP;
  /* the floor of his health now (bars x barHP): the threshold of the current phase, or his whole health while he cannot be hurt */
  function floorHP() { if (!S) return -Infinity; const P = S.phase, K = TUNE.cut;
    if (S.mode !== 'fight' || S.lock) return S.m ? Number.POSITIVE_INFINITY : -Infinity;
    if (P === 1) return at(K.p2); if (P === 2) return at(K.p3); if (P === 3) return at(K.p4);
    if (P === 4) return S.stag ? at(K.stag) : Number.POSITIVE_INFINITY;
    if (P === 5) return at(K.p6); if (P === 6) return S.exc && S.exc.done ? at(K.p7) : Number.POSITIVE_INFINITY;
    if (P === 7) return at(K.p8); if (P === 8) return S.fv && S.fv.done ? at(K.p9) : Number.POSITIVE_INFINITY; return -Infinity; }
  // (the setter above: a value below the floor stops at the floor, or stays where it is when the floor is above it: nothing heals)
  const petMax = () => { try { const ST = S.X.ST && S.X.ST(); return (ST && ST.hp) || S.me.maxhp || 100; } catch (e) { return 100; } };
  /* his blow on the pet: share x the pet's maximum health (the brief's damage targets); returns the health the pet lost */
  function hurt(kind, o) { o = o || {}; const me = S.me; if (me.dead || S.mode !== 'fight') return 0; const share = TUNE.dmg[kind] || 0.2, d = petMax() * share, before = me.hp; let ok = false;
    try { ok = S.X.hurtPet(d, S.m, o.ground ? { ground: true } : null); } catch (e) { ok = false; }
    const lost = ok ? Math.max(0, before - me.hp) : 0; S.stat.hits[kind] = (S.stat.hits[kind] || 0) + 1; S.stat.dmgIn[kind] = (S.stat.dmgIn[kind] || 0) + lost; if (ok && lost > 0) S.stat.lastHit = { kind, want: d, share, lost, max: petMax(), ok }; return lost; }

  /* ---- the stage module's hooks, chained for the fight and handed back after ---- */
  function hook(mod) {
    if (!mod) return; const O = S.orig = {};
    const wrap = (k, f) => { O[k] = { had: Object.prototype.hasOwnProperty.call(mod, k), v: mod[k] }; mod[k] = f; };
    const call = (k, ...a) => { const o = O[k]; return o && typeof o.v === 'function' ? o.v.apply(mod, a) : undefined; };
    wrap('update', dt => { const r = call('update', dt); step(dt); return r; });
    wrap('drawGround', c => { call('drawGround', c); if (S) safeDraw(c, drawGround); });
    wrap('drawOver', c => { call('drawOver', c); if (S) safeDraw(c, drawOver); });
    wrap('cam', () => (S && S.mode !== 'over' ? camOf() : call('cam') || null));
    wrap('goal', () => (S && S.mode !== 'over' ? goalText() : call('goal')));
    wrap('hint', () => (S && S.mode !== 'over' ? null : call('hint') || null));
    wrap('tap', (x, y) => { if (S && (S.mode === 'dead' || S.mode === 'scene')) { skipScene(); return true; } return !!call('tap', x, y); });
    wrap('onBossDeath', mm => (S && mm === S.m ? (onDeath(), true) : !!call('onBossDeath', mm)));
    S.modRef = mod; }
  function unhook() { const mod = S && S.modRef, O = S && S.orig; if (!mod || !O) return; for (const k in O) { if (O[k].had) mod[k] = O[k].v; else delete mod[k]; } S.orig = null; S.modRef = null; }

  /* ---- the camera: the platform's north (his body), the pet above the buttons ---- */
  const CAM = { top: 140, bot: 210, z: 0.72, zMin: 0.38 };
  function camOf() { const me = S.me, X = S.X, g = S.g, C = S.C, Hh = X.H(), TS = X.Tz() / Math.max(0.05, g.zoom || 1), room = Math.max(120, Hh - CAM.top - CAM.bot);
    const hgt = [0, 7.5, 10.5, 13][S.form] || 7.5, topY = C.y - C.r - (S.mode === 'intro' ? hgt * 0.9 : hgt * 0.62), botY = S.mode === 'fight' && !me.dead ? Math.max(me.y + 1.2, C.y - C.r + 4) : C.y, span = Math.max(1, botY - topY);
    const z = Math.max(CAM.zMin, Math.min(CAM.z, room / (span * TS)));
    const yTop = topY + (Hh / 2 - CAM.top) / (TS * z), yBot = botY - (Hh / 2 - CAM.bot) / (TS * z), y = Math.max(yBot, Math.min(yTop, (topY + botY) / 2 + 1.5));
    const x = S.mode === 'fight' && !me.dead ? lerp(C.x, me.x, 0.65) : C.x;
    if (S.exc && S.exc.cine) return { x: lerp(C.x, me.x, 0.4), y: lerp(me.y, C.y - C.r, 0.35), k: 1, zoom: 0.62 };
    if (S.mode === 'scene') return { x: me.x, y: me.y - 2, k: 1, zoom: 0.72 };
    return { x, y, k: 0.92, zoom: z }; }
  function goalText() { if (!S) return ''; if (S.mode === 'dead' || S.mode === 'scene') return 'Cthulhu falls'; if (S.mode === 'intro') return 'Cthulhu wakes';
    let s = `Cthulhu \u00b7 ${bars()} bars \u00b7 Phase ${S.phase}/9`;
    if (S.doom && !S.doom.done) s += ` \u00b7 DOOM ${Math.ceil(S.doom.left)}s`;
    if (S.phase === 4 && !S.stag) s += ' \u00b7 the three Voices';
    if (S.dw && !S.dw.done) s += ` \u00b7 souls ${S.dw.souls}/${TUNE.souls}${S.dw.on ? ` \u00b7 ${Math.ceil(S.dw.left)}s` : ''}`;
    if (S.eot && !S.eot.done) s += ` \u00b7 END OF TIME ${Math.ceil(S.eot.left)}s`;
    return s; }

  /* ================= the step ================= */
  function step(dt) {
    if (!S) return; const g = S.g; if (S.lastG === g.t) return; S.lastG = g.t;
    dt = Math.min(0.25, Math.max(0, dt || 0)); S.t += dt; S.bt += dt;
    const held = g.cineT > 0 && !S.cine, da = held || S.mode !== 'fight' ? 0 : dt; S.da = da; S.ft += da;
    S.m.stun = 0; S.m.freeze = 0;   // (ordinary stagger and crowd control do not hold him)
    if (S.wipeP) wipeTry();
    if (S.mode === 'intro') introTick(dt);
    else if (S.mode === 'fight') fightTick(dt, da);
    else if (S.mode === 'dead') deadTick(dt);
    else if (S.mode === 'scene') sceneTick(dt);
    if (!S || S.mode === 'over') return;
    for (let i = S.fx.length - 1; i >= 0; i--) { const f = S.fx[i]; f.t += dt; if (f.t >= f.life) S.fx.splice(i, 1); }
    { const F = FXM(); if (F) F.tick(dt); } ipTick();
    S.pose.t += dt; S.m.r = [0, 2.0, 2.6, 3.2][S.form] || 2.0;
    if (S.cine) g.cineT = Math.max(g.cineT || 0, 0.05);
  }
  function setPose(name, u, aim) { const P = S.pose; if (P.name !== name) { P.name = name; P.t = 0; } P.u = cl(u == null ? 0 : u); if (aim != null) P.aim = aim; }
  function introTick(dt) { const X = S.X, t0 = S.introT; S.introT += dt; const t = S.introT, cross = x => t0 < x && t >= x;
    setPose('call', sstep(0.3, 3.4, t), PI / 2); S.pose.glow = 0.4 + sstep(0.5, 3.5, t);
    if (cross(0.4)) { sfx(X, 'whoosh'); try { X.shake(calm() ? 0 : 5, 1.6); } catch (e) {} }
    if (cross(2.6)) { try { X.flash(still() ? 0.05 : 0.2, '#BFFFF0'); X.ring(S.C.x, S.C.y - S.C.r + 1, 0.4, 10, 1.0, COL.tealHi, 0.3); } catch (e) {} sfx(X, 'crash'); }
    if (cross(2.9)) { try { X.banner('CTHULHU', 'The Great Dreamer wakes', COL.tealHi, 3.0, true, true); } catch (e) {} sfx(X, 'roar'); }
    if (t >= TUNE.intro) { S.mode = 'fight'; S.cine = false; S.g.cineT = 0; S.m.act = 'fight'; S.idleT = 1.2; say(X, `PHASE I \u00b7 ${PH[1].toUpperCase()}`, 'Watch where each attack will land', COL.tealHi, 2.6); } }

  /* ---- the fight ---- */
  function fightTick(dt, da) {
    const m = S.m, me = S.me, X = S.X;
    if (m.dead) return;
    phaseCheck();
    if (!S || S.mode !== 'fight') return;
    if (S.doom) doomTick(da);
    if (S.voices) voicesTick(dt, da);
    if (S.stag) stagTick(da);
    if (S.trans) transTick(da);
    if (S.dw) dwTick(dt, da);
    if (S.exc) excTick(dt, da);
    if (S.fv) fvTick(da);
    if (S.eot) eotTick(da);
    if (!S || S.mode !== 'fight') return;
    if (me.dead) { if (S.acts.length || S.orbW || S.las) abortActs(); S.idleT = Math.max(S.idleT, 1.6); return; }
    for (let i = S.acts.length - 1; i >= 0; i--) { const A = S.acts[i]; A.t += da; if (actTick(A, da)) S.acts.splice(i, 1); }
    { const c0 = nowMs(); if (S.orbW) orbTick(da); if (S.las) lasTick(da); costAdd('upd', nowMs() - c0); }
    // (a shattered obelisk rises again out of the sea after a while, never while a ray burns)
    if (!S.las) for (const p of S.props) { if (p.broken && S.bt - p.brokeT > 20) { p.broken = false; p.rise = 0; } if (p.rise != null && p.rise < 1) p.rise = Math.min(1, p.rise + dt / 1.6); }
    const excBusy = S.exc && (!S.exc.done || S.exc.stun > 0), busy = S.cine || (S.dw && !S.dw.done) || excBusy || S.trans || (S.fv && !S.fv.done) || S.stag || (S.voices && S.voices.allDead) || S.orbW || S.las;
    if (!S.acts.length && !S.noAI && !busy) { S.idleT -= da; if (S.idleT <= 0) nextAttack(); }
    // the pose: the major attack's, else the state's
    if (S.acts.length) { const A = S.acts[0]; setPose(POSE[A.kind], cl(A.t / Math.max(0.1, A.dur)), A.aim != null ? A.aim : PI / 2); }
    else if (S.las) { const L = S.las, f0 = L.gather + L.trace; setPose('cross', L.t < f0 ? 0.6 * L.t / f0 : L.t < f0 + L.fire ? 0.6 + 0.25 * (L.t - f0) / L.fire : 0.85 + 0.15 * cl((L.t - f0 - L.fire) / L.fade), PI / 2); }
    else if (S.orbW) { const W = S.orbW, e = W.p.emitEnd || W.tele + 1; setPose('call', W.t < W.tele ? 0.62 * W.t / W.tele : 0.62 + 0.38 * cl((W.t - W.tele) / Math.max(0.3, e - W.tele + 0.6)), PI / 2); }
    else if (S.doom && !S.doom.done) setPose('doom', 1 - S.doom.left / TUNE.doom);
    else if (S.eot && !S.eot.done) setPose('endtime', 1 - S.eot.left / TUNE.eot);
    else if (!S.trans && !S.stag && !S.dw && !excBusy && !(S.fv && !S.fv.done)) setPose('idle', 0);
    // the pet eased out from under his body
    if (!me.ride) { const dx = me.x - m.x, dy = me.y - m.y, d = Math.hypot(dx, dy), R0 = m.r + 0.3; if (d < R0 && d > 1e-4) X.moveEnt(me, dx / d * (R0 - d) * 0.5, dy / d * (R0 - d) * 0.5, 0); }
  }
  /* the phases: each crossing a one-way transition with its own trigger (and the floors in floorHP make sure each is met in turn) */
  function phaseCheck() { const hp = S.m.hp, K = TUNE.cut, le = k => hp <= at(k) + 1e-6;
    if (S.phase === 1 && le(K.p2)) toPhase(2);
    else if (S.phase === 2 && le(K.p3)) toPhase(3);
    else if (S.phase === 3 && le(K.p4)) toPhase(4);
    else if (S.phase === 5 && le(K.p6)) toPhase(6);
    else if (S.phase === 6 && S.exc && S.exc.done && !S.exc.cine && le(K.p7)) toPhase(7);
    else if (S.phase === 7 && le(K.p8)) toPhase(8);
    else if (S.phase === 8 && S.fv && S.fv.done && le(K.p9)) toPhase(9); }
  function toPhase(p) { const X = S.X, m = S.m; abortActs(); const from = S.phase; S.phase = p; m.phase = p; S.stat.phaseAt[p] = Math.round(S.ft * 10) / 10; S.idleT = 1.6; S.pick = 0; S.specCd = 2;
    try { X.flash(still() ? 0.06 : 0.22, '#BFFFF0'); X.shake(calm() ? 0 : 10, 0.5); } catch (e) {} sfx(X, 'hum');
    for (let i = 0; i < 2; i++) try { X.drop(i % 2 ? 'mp' : 'hp', S.C.x + (Math.random() - 0.5) * 4, S.C.y + 2 + Math.random() * 2); } catch (e) {}
    const ro = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][p];
    if (p === 2) say(X, `PHASE II \u00b7 ${PH[2].toUpperCase()}`, 'Three more mechanics: read the floor', COL.tealHi, 2.6);
    else if (p === 3) { S.doom = { left: TUNE.doom, done: false, t: 0 }; say(X, 'DOOM', DOOM_TEXT, COL.doom, 3.4); sfx(X, 'roar'); }
    else if (p === 4) { if (S.doom && !S.doom.done) { S.doom.done = true; S.doom.cut = true; say(X, 'DOOM IS BROKEN', `PHASE IV \u00b7 ${PH[4].toUpperCase()}`, COL.goldHi, 3.0); doomBurst(false); } startVoices(); }
    else if (p === 5) { S.form = 2; say(X, `PHASE V \u00b7 ${PH[5].toUpperCase()}`, 'He grows: two mechanics at once', COL.fissure, 3.0); }
    else if (p === 6) startDrowned();
    else if (p === 7) say(X, `PHASE VII \u00b7 ${PH[7].toUpperCase()}`, 'Up to three mechanics at once', '#FF8AA0', 2.8);
    else if (p === 8) startFalse();
    else if (p === 9) startEoT();
    else say(X, `PHASE ${ro}`, PH[p], COL.tealHi, 2.2);
    void from; }

  /* ---- what he does next ---- */
  function rpick(arr, n) { const a = arr.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]); return out; }
  function nextAttack() { const p = S.phase; let kinds;
    if (S.specCd <= 0 && S.pick >= (p <= 2 ? 3 : 1) && (ORB_PH[p] || LAS_PH[p]) && specialTurn()) { S.specCd = 2 + (Math.random() < 0.4 ? 1 : 0) - (p >= 7 ? 1 : 0); S.idleT = TUNE.idle[p] || 1.8; return; }
    S.specCd--;
    if (p === 1) kinds = [['claw', 'judg', 'tide'][S.pick % 3]];
    else if (p === 2) kinds = [S.pick < 3 ? ['call', 'cross', 'mosaic'][S.pick] : KINDS[Math.floor(Math.random() * 6)]];
    else if (p === 3) kinds = [KINDS[Math.floor(Math.random() * 6)]];
    else if (p === 4) { if (!S.p4set) S.p4set = rpick(KINDS, 3); kinds = [S.p4set[S.pick % 3]]; }
    else if (p === 5 || p === 6) kinds = rpick(KINDS, Math.random() < 0.25 ? 1 : 2);
    else if (p === 7 || p === 8) kinds = rpick(KINDS, Math.random() < 0.3 ? 2 : 3);
    else kinds = [KINDS[Math.floor(Math.random() * 6)]];
    S.pick++; startCombo(kinds);
    S.idleT = TUNE.idle[p] || 1.8; }
  /* a set of mechanics at once: each generated, the whole checked for a route the pet can take between every impact (routeOK); a set
     with none is drawn again (new aims, gaps and orientations), and after six tries the last mechanic is dropped */
  function startCombo(kinds) { let list = null, tries = 0; const st = S.stat.routes;
    for (let n = kinds.length; n >= 1 && !list; n--) { const ks = kinds.slice(0, n); for (let k = 0; k < 5; k++) { tries++; const L = ks.map((kd, i) => gen(kd, i * 0.6, ks.length > 1)); st.checked++; if (routeOK(L)) { list = L; break; } st.retried++; }
      if (!list && n > 1) st.dropped++; }
    if (!list) { st.fail++; list = [gen(kinds[0], 0, false)]; } else st.ok++;
    S.stat.combos.push(list.map(A => A.kind).join('+'));
    for (const A of list) S.acts.push(A);
    if (list.length > 1) say(S.X, list.map(A => NAME[A.kind]).join(' + '), 'Find the way between them', '#FF9AB0', 1.4, false);
    else if (!S.seen || !S.seen[list[0].kind]) { (S.seen = S.seen || {})[list[0].kind] = 1; say(S.X, NAME[list[0].kind].toUpperCase(), hintOf(list[0].kind), COL.warn, 1.8, false); }
    sfx(S.X, 'whoosh'); return list; }
  const hintOf = k => ({ claw: 'Move into a gap between the lanes', judg: 'Keep moving: the circles lock where you stand', tide: 'Cross through the gap in the wall', call: 'Move in, then move out', cross: 'Stand between the beams', mosaic: 'Step onto the section that just erupted' }[k]);

  /* ================= the six core attacks: one geometry for the hit, the warning and the route ================= */
  const dotN = (x, y, a) => x * Math.cos(a) + y * Math.sin(a);
  function gen(kind, delay, combo) { const C = S.C, me = S.me, k = (TUNE.tellK[S.phase] || 1) + (combo ? 0.08 : 0), rx = me.x - C.x, ry = me.y - C.y, mg = TUNE.margin, pr = (me.r || 0.4) * 0.5;
    const A = { kind, t: -delay, delay, wins: [], hit: {}, aim: PI / 2, dead: false };
    if (kind === 'claw') { const T = TUNE.claw, a = PI / 2 + (Math.random() - 0.5) * 1.0, na = a + PI / 2, pitch = T.w + T.gap, sp = dotN(rx, ry, na), j = Math.floor(Math.random() * 3), s0 = sp - j * pitch + (Math.random() - 0.5) * 1.6;
      Object.assign(A, { a, na, w: T.w, lanes: [s0, s0 + pitch, s0 + pitch * 2], tell: T.tell * k, aim: a });
      A.area = (x, y, m) => { const s = dotN(x - C.x, y - C.y, A.na); return A.lanes.some(q => Math.abs(s - q) < A.w / 2 + (m || 0)); };
      A.dur = A.tell + 0.6; A.wins.push({ t0: A.tell - 0.05, t1: A.tell + 0.12, safe: (x, y) => !A.area(x, y, mg) }); }
    else if (kind === 'judg') { const T = TUNE.judg, n = T.n[S.phase] || 5; A.marks = []; for (let i = 0; i < n; i++) A.marks.push({ lock: (T.first + i * T.every) * k, x: null, y: null, hit: false, r: T.r });
      for (const M of A.marks) M.at = M.lock + T.strike * k; A.dur = A.marks[n - 1].at + 0.6; A.area = (x, y, m) => A.marks.some(M => M.x != null && !M.hit && Math.hypot(x - M.x, y - M.y) < M.r + (m || 0)); }
    else if (kind === 'tide') { const T = TUNE.tide, base = [PI / 2, -PI / 2, 0, PI][Math.floor(Math.random() * 4)], a = base + (Math.random() - 0.5) * 0.5, na = a + PI / 2, sp = dotN(rx, ry, na);
      const gs = cl(sp + (Math.random() - 0.5) * 6, -C.r + 3, C.r - 3), u0 = -C.r - 0.5, u1 = C.r + 0.5;
      Object.assign(A, { a, na, gs, gw: T.gw, th: T.th, v: T.v, u0, u1, tell: T.tell * k, aim: a, front: u0, prevFront: u0 });
      A.inGap = (x, y, m) => Math.abs(dotN(x - C.x, y - C.y, A.na) - A.gs) <= A.gw / 2 - (m || 0);
      A.dur = A.tell + (u1 - u0 + T.th) / T.v + 0.4;
      for (let u = u0; u < u1; u += 2) { const t0 = A.tell + (u - u0) / A.v, t1 = A.tell + (u + 2 + A.th - u0) / A.v; A.wins.push({ t0: t0 - 0.05, t1: t1 + 0.05, safe: (x, y) => { const q = dotN(x - C.x, y - C.y, A.a); return q < u - mg || q > u + 2 + mg || A.inGap(x, y, mg); } }); } }
    else if (kind === 'call') { const T = TUNE.call; Object.assign(A, { fx0: C.x, fy0: C.y, ro: T.ro, ri: T.ri, t1: T.t1 * k, t2: T.t1 * k + T.t2 * k, aim: PI / 2 }); A.dur = A.t2 + 0.6;
      A.wins.push({ t0: A.t1 - 0.05, t1: A.t1 + 0.12, safe: (x, y) => Math.hypot(x - A.fx0, y - A.fy0) <= A.ro - mg });
      A.wins.push({ t0: A.t2 - 0.05, t1: A.t2 + 0.12, safe: (x, y) => Math.hypot(x - A.fx0, y - A.fy0) >= A.ri + mg }); }
    else if (kind === 'cross') { const T = TUNE.cross, n = S.phase >= 5 && !combo ? 3 : 2, ja = Math.random() * TAU, jd = Math.random() * 1.2, qx = me.x + Math.cos(ja) * jd, qy = me.y + Math.sin(ja) * jd, r0 = (Math.random() - 0.5) * 0.5, first = Math.random() < 0.5 ? 0 : 1;
      A.strikes = []; for (let i = 0; i < n; i++) { const diag = (first + i) % 2 === 1, a0 = r0 + (diag ? PI / 4 : 0); A.strikes.push({ x: qx, y: qy, as: [a0, a0 + PI / 2], at: (T.first + i * T.every) * k, hit: false, diag }); }
      A.w = T.w; A.dur = A.strikes[n - 1].at + 0.6; A.aim = Math.atan2(qy - S.m.y, qx - S.m.x);
      A.onBeam = (Sx, x, y, m) => Sx.as.some(a => Math.abs(-(x - Sx.x) * Math.sin(a) + (y - Sx.y) * Math.cos(a)) < A.w / 2 + (m || 0));
      for (const Sx of A.strikes) A.wins.push({ t0: Sx.at - 0.05, t1: Sx.at + 0.12, safe: (x, y) => !A.onBeam(Sx, x, y, mg) }); }
    else if (kind === 'mosaic') { const T = TUNE.mosaic, rot = Math.random() * TAU, g0 = Math.random() < 0.5 ? 0 : 1; Object.assign(A, { rot, rings: [0, T.rings[0], T.rings[1], C.r + 1], sect: T.sect, pulses: [] });
      for (let i = 0; i < T.n; i++) A.pulses.push({ at: (T.first + i * T.every) * k, grp: (g0 + i) % 2, hit: false });
      A.cell = (x, y) => { const dx = x - C.x, dy = y - C.y, d = Math.hypot(dx, dy); let ri = 0; while (ri < 2 && d >= A.rings[ri + 1]) ri++; const ns = A.sect[ri], s = Math.floor((((Math.atan2(dy, dx) - A.rot) % TAU + TAU) % TAU) / (TAU / ns)); return { ri, s, grp: (ri + s) % 2 }; };
      A.grpAt = (x, y) => A.cell(x, y).grp; A.dur = A.pulses[T.n - 1].at + 0.7;
      for (const P of A.pulses) A.wins.push({ t0: P.at - 0.05, t1: P.at + 0.12, safe: (x, y) => A.grpAt(x, y) !== P.grp && A.grpAt(x + mg, y) !== P.grp && A.grpAt(x - mg, y) !== P.grp && A.grpAt(x, y + mg) !== P.grp && A.grpAt(x, y - mg) !== P.grp }); }
    A.dur += delay; A.dur0 = A.dur; A.pr = pr; return A; }
  /* a route exists through every impact window: the windows' starts taken in time order; at each, the sample points safe from every
     window running then, each reached from a point of the step before within the time between (at a conservative speed, after a
     reaction time): either after the windows running at that step have ended, or straight along a way that is safe from them (so the pet
     may walk along a gap while a wave passes) */
  function routeOK(list) { const ws = []; for (const A of list) for (const w of A.wins) ws.push({ t0: w.t0 + A.delay, t1: w.t1 + A.delay, safe: w.safe }); if (!ws.length) return true;
    ws.sort((a, b) => a.t0 - b.t0); const G = S.grid, P = G.pts, N = P.length, sp = TUNE.speed, me = S.me;
    let cur = null, tPrev = TUNE.react, prevAct = [];
    const segOK = (a, b, L) => { for (const u of [0.25, 0.5, 0.75]) { const x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u); for (const w of L) if (!w.safe(x, y)) return false; } return true; };
    for (let k = 0; k < ws.length; k++) { const t = ws[k].t0; if (k + 1 < ws.length && ws[k + 1].t0 - t < 0.04 && ws[k].t1 > ws[k + 1].t0) continue;   // (starts together: one step)
      const act = ws.filter(w => w.t0 <= t + 1e-9 && w.t1 >= t - 1e-9), full = sp * Math.max(0, t - tPrev), endPrev = prevAct.reduce((m, w) => Math.max(m, w.t1), tPrev), late = sp * Math.max(0, t - endPrev), r = Math.ceil(full / G.s) + 1, nx = new Uint8Array(N); let any = false;
      for (let i = 0; i < N; i++) { const p = P[i]; let ok = true; for (const w of act) if (!w.safe(p.x, p.y)) { ok = false; break; } if (!ok) continue;
        if (!cur) { if (Math.hypot(p.x - me.x, p.y - me.y) <= full + 0.01) { nx[i] = 1; any = true; } continue; }
        if (cur[i]) { nx[i] = 1; any = true; continue; }
        let hit = false; for (let dy = -r; dy <= r && !hit; dy++) { const yy = p.iy + dy; if (yy < 0 || yy >= G.n) continue; for (let dx = -r; dx <= r; dx++) { const xx = p.ix + dx; if (xx < 0 || xx >= G.n) continue; const j = G.idx[yy * G.n + xx]; if (j < 0 || !cur[j]) continue;
            const q = P[j], d = Math.hypot(p.x - q.x, p.y - q.y); if (d <= late + 1e-6 || (d <= full + 1e-6 && segOK(q, p, prevAct))) { hit = true; break; } } }
        if (hit) { nx[i] = 1; any = true; } }
      if (!any) return false; cur = nx; tPrev = t; prevAct = act.filter(w => w.t1 > t + 1e-6); }
    return true; }
  // an attack's own clock: true when it is done
  function actTick(A, dt) { const t = A.t, t0 = t - dt, cross = x => t0 < x && t >= x, me = S.me, X = S.X, C = S.C, pr = A.pr;
    if (A.dead) return true; if (t < 0) return false;
    const inPet = (fn) => !me.dead && fn(me.x, me.y);
    if (A.kind === 'claw') { if (cross(A.tell)) { S.fx.push({ kind: 'claw', A, t: 0, life: 0.5 }); sfx(X, 'crash'); try { X.shake(calm() ? 0 : 8, 0.25); } catch (e) {} if (inPet((x, y) => A.area(x, y, pr))) hurt('claw'); impClaw(A); } }
    else if (A.kind === 'judg') { for (const M of A.marks) { if (M.x == null && t >= M.lock) { M.x = me.x + (me.vx || 0) * 0.12; M.y = me.y + (me.vy || 0) * 0.12; const d = Math.hypot(M.x - C.x, M.y - C.y); if (d > C.r - 0.6) { M.x = C.x + (M.x - C.x) * (C.r - 0.6) / d; M.y = C.y + (M.y - C.y) * (C.r - 0.6) / d; } sfx(X, 'blip'); }
        if (!M.hit && M.x != null && t >= M.at) { M.hit = true; S.fx.push({ kind: 'slam', x: M.x, y: M.y, r: M.r, t: 0, life: 0.55 }); sfx(X, 'thud'); try { X.shake(calm() ? 0 : 6, 0.2); } catch (e) {} if (!me.dead && Math.hypot(me.x - M.x, me.y - M.y) < M.r + pr) hurt('judg', { ground: true }); impJudg(A, M); } } }
    else if (A.kind === 'tide') { if (t >= A.tell) { A.prevFront = A.front; A.front = A.u0 + (t - A.tell) * A.v; if (cross(A.tell)) { sfx(X, 'whoosh'); try { X.shake(calm() ? 0 : 5, 0.4); } catch (e) {} }
        // swept: the band [front - th, front] passed over the pet since the last frame, and the pet is not wholly inside the gap
        if (!A.hitDone && !me.dead) { const q = dotN(me.x - C.x, me.y - C.y, A.a); if (q - pr <= A.front && q + pr >= A.prevFront - A.th && !A.inGap(me.x, me.y, pr)) { A.hitDone = true; hurt('tide'); } }
        impTide(A, t0, t); } }
    else if (A.kind === 'call') { if (cross(A.t1)) { S.fx.push({ kind: 'outer', A, t: 0, life: 0.6 }); sfx(X, 'crash'); try { X.shake(calm() ? 0 : 8, 0.3); } catch (e) {} if (inPet((x, y) => Math.hypot(x - A.fx0, y - A.fy0) > A.ro - pr)) hurt('call'); impCall(A, 1); }
      if (cross(A.t2)) { S.fx.push({ kind: 'inner', A, t: 0, life: 0.6 }); sfx(X, 'crash'); try { X.shake(calm() ? 0 : 10, 0.35); } catch (e) {} if (inPet((x, y) => Math.hypot(x - A.fx0, y - A.fy0) < A.ri + pr)) hurt('call'); impCall(A, 2); } }
    else if (A.kind === 'cross') { for (const Sx of A.strikes) if (!Sx.hit && t >= Sx.at) { Sx.hit = true; S.fx.push({ kind: 'beam', Sx, w: A.w, t: 0, life: 0.45 }); sfx(X, 'zap'); try { X.shake(calm() ? 0 : 6, 0.2); } catch (e) {} if (inPet((x, y) => A.onBeam(Sx, x, y, pr))) hurt('cross'); impCross(A, Sx); } }
    else if (A.kind === 'mosaic') { for (const P of A.pulses) if (!P.hit && t >= P.at) { P.hit = true; S.fx.push({ kind: 'erupt', A, grp: P.grp, t: 0, life: 0.55 }); sfx(X, 'thud'); try { X.shake(calm() ? 0 : 6, 0.2); } catch (e) {} if (inPet((x, y) => A.grpAt(x, y) === P.grp)) hurt('mosaic', { ground: true }); impMosaic(A, P); } }
    return t >= A.dur - A.delay; }
  function abortActs() { for (const A of S.acts) A.dead = true; S.acts.length = 0; S.idleT = Math.max(S.idleT, 1.0); clearSpecials(); }

  /* ================= (R13 CT3) abyssal energy and death rays, interleaved with his attacks (docs/RIFT13-BRIEF-3.md 6, 7) =================
     A wave or a ray takes one of his turns (every two or three attacks; not before the phase's first three in I and II, never in IV
     (one major attack at a time), never while he changes, falls or holds a cast); while it runs he starts nothing else. Each is drawn
     up, then checked on the fine grid against every hazard already live (R13_CTHU_FX.routeSim): a draw without a route is drawn again
     (a wave thinned after four tries), and never cast without one. In VII-IX a ray and a wave may run together, only when the route
     through both is proven. Never the same wave pattern (or ray) twice in a row. Every orb and beam is cleared with the phase. */
  const FXM = () => (typeof R13_CTHU_FX !== 'undefined' ? R13_CTHU_FX : null);
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  /* (the module's own cost a frame, smoothed: the tests' frame-time report) */
  function costAdd(k, ms, first) { const Cs = S.cost || (S.cost = { upd: 0, draw: 0, d0: 0 }); if (k === 'draw') { if (first) { Cs.draw = Cs.draw * 0.9 + Cs.d0 * 0.1; Cs.d0 = 0; } Cs.d0 += ms; } else Cs.upd = Cs.upd * 0.9 + ms * 0.1; }
  const ORB_PH = { 1: 1, 2: 1, 3: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1 }, LAS_PH = { 2: 1, 3: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1 };
  const petR = () => (S.me.r || 0.4) * 0.5;
  function ctxOf() { const C = S.C, f = S.form; return { C, me: { x: S.me.x, y: S.me.y }, boss: { x: C.x, z: [0, 4.2, 7.5, 11][f] || 4.2, zEye: [0, 5.4, 9.6, 14][f] || 5.4 }, phase: S.phase }; }
  /* the hazards live now, as the route check takes them */
  function liveHz(skip) { const F = FXM(), hz = []; for (const A of S.acts) if (!A.dead) hz.push(...F.actHz(A)); if (S.orbW && skip !== 'orb') hz.push(...F.waveHz(S.orbW, -S.orbW.t, petR())); if (S.las && skip !== 'las') hz.push(...F.laserHz(S.las, -S.las.t, petR())); return hz; }
  const simOf = (hz, keep) => FXM().routeSim(S.fg, hz, { start: { x: S.me.x, y: S.me.y }, speed: TUNE.speed, react: TUNE.react, keep: !!keep });
  /* a wave drawn up and checked (o.pattern forces one; o.hz extra hazards; o.t0 its start from now) */
  function planOrbs(o) { o = o || {}; const F = FXM(); if (!F || !S.fg) return null; const st = S.stat.orb, pats = F.PATTERNS.filter(p => p !== S.orbLast);
    const tb = nowMs(); for (let tries = 0; tries < 8; tries++) { if (tries && !o.keep && !o.study && nowMs() - tb > TUNE.planMs) break; const pat = o.pattern || pats[Math.floor(Math.random() * pats.length)], W = F.orbWave(ctxOf(), pat, Math.random, o); st.tries++;
      if (tries >= 4) { W.orbs = W.orbs.filter((q, i) => i % 2 === 0); W.thin = true; }
      if (o.aimAtPet) return { W, r: { ok: true } };
      const r = simOf((o.hz || liveHz()).concat(F.waveHz(W, o.t0 || 0, petR())), o.keep); if (r.ok) { if (W.thin) st.thinned++; return { W, r }; } }
    st.skipped++; return null; }
  function startOrbs(P) { const W = P.W; W.t = 0; W.emitted = 0; W.hitN = 0; S.orbW = W; S.orbLast = W.pattern; W.route = P.r; const st = S.stat.orb; st.casts++; st.patterns.push(W.pattern); if (st.patterns.length > 80) st.patterns.shift();
    W.p.emitEnd = W.orbs.reduce((m, q) => Math.max(m, q.tl), 0); S.lastSpec = 'orb';
    if (!S.seen || !S.seen.orb) { (S.seen = S.seen || {}).orb = 1; say(S.X, 'ABYSSAL ENERGY', 'Read where the orbs will fly, then find the gap', COL.fissure, 1.8, false); }
    sfx(S.X, 'hum'); return W; }
  const OQ = [0, 0];
  function orbTick(da) { const W = S.orbW, F = FXM(), me = S.me, pr = petR(), C = S.C; const t0 = W.t; W.t += da; const t = W.t;
    if (t < W.tele && !calm() && Math.floor(t0 * 8) !== Math.floor(t * 8)) for (const s of W.src) F.gather(s.x, s.y, 3, 2.4, '#9AFFEA', 0.5, s.z);
    let launched = false;
    for (const q of W.orbs) { if (q.dead || t < q.tl) continue; if (t0 < q.tl) launched = true; if (t > q.te) { q.dead = true; continue; }
      F.orbAt(q, t, OQ); if (!me.dead && Math.hypot(OQ[0] - me.x, OQ[1] - me.y) < q.r + pr) { q.dead = true; W.hitN++; const lost = hurt('orb'); if (lost > 0) S.stat.orb.hits++; F.debris(OQ[0], OQ[1], 5, { sp: 3, vz: 4, col: '#7FF6E6', s: 0.1, glow: 0.6 }); F.shock({ x: OQ[0], y: OQ[1], r0: 0.2, r1: 1.3, life: 0.35, col: '#9AFFEA', w: 0.18 }); } }
    if (launched) { sfx(S.X, 'blip'); W.emitted++; if (W.emitted === 1) try { S.X.shake(calm() ? 0 : 3, 0.15); } catch (e) {} }
    if (t >= W.end) S.orbW = null; }
  /* a ray drawn up and checked (o.kind forces one) */
  function planLaser(o) { o = o || {}; const F = FXM(); if (!F || !S.fg) return null; const st = S.stat.laser, kinds = ['sweep', 'volley', 'grid'].filter(k => k !== S.lasLast);
    const tb = nowMs(); for (let tries = 0; tries < 8; tries++) { if (tries && !o.keep && !o.study && nowMs() - tb > TUNE.planMs) break; const kind = o.kind || kinds[Math.floor(Math.random() * kinds.length)], L = F.laserGen(ctxOf(), kind, Math.random, o); st.tries++;
      if (o.worst) return { L, r: { ok: true } };
      const r = simOf((o.hz || liveHz()).concat(F.laserHz(L, 0, petR())), o.keep); if (r.ok) return { L, r }; }
    st.skipped++; return null; }
  function startLaser(P) { const L = P.L; L.t = 0; L.stage = 'gather'; L.route = P.r; L.scT = 0; L.dbT = 0; L.hitN = 0; L.seen = { gather: 0, trace: 0, fire: 0 }; L.scorch = 0; L.debris = 0; L.broke = 0; S.las = L; S.lasLast = L.kind;
    const st = S.stat.laser; st.casts++; st.kinds.push(L.kind); if (st.kinds.length > 60) st.kinds.shift(); S.lastSpec = 'las';
    if (!S.seen || !S.seen['las_' + L.kind]) { (S.seen = S.seen || {})['las_' + L.kind] = 1; say(S.X, { sweep: 'DEATH RAYS', volley: 'CROSSING RAYS', grid: 'THE TURNING GRID' }[L.kind], { sweep: 'Get into the wedge they leave', volley: 'Stand between the traced lines', grid: 'Ride a cell, cross at a moving gap' }[L.kind], '#FF8AD8', 1.8, false); }
    sfx(S.X, 'hum'); return L; }
  const LSEG = [];
  function lasTick(da) { const L = S.las, F = FXM(), me = S.me, pr = petR(), C = S.C, X = S.X; const t0 = L.t; L.t += da; const t = L.t, f0 = L.gather + L.trace, cross = x => t0 < x && t >= x;
    L.stage = t < L.gather ? 'gather' : t < f0 ? 'trace' : t < f0 + L.fire ? 'fire' : t < L.total ? 'fade' : 'done';
    if (L.stage === 'gather' && Math.floor(t0 * 10) !== Math.floor(t * 10)) { const n = L.src.length > 6 ? 1 : 3; for (let i = 0; i < L.src.length; i += L.src.length > 12 ? 2 : 1) { const s = L.src[i]; F.gather(s.x, s.y, n, 2.2, '#FF9AE8', 0.55, s.z); } }
    if (cross(f0)) { sfx(X, 'zap'); try { X.shake(calm() ? 0 : 7, 0.3); X.flash(still() ? 0.03 : 0.12, '#FFE0F8'); } catch (e) {} }
    if (L.stage === 'fire') { const tf = t - f0; L.segs(tf, LSEG);
      // the hit: only now, only where a beam is live
      if (!me.dead) for (const G of LSEG) if (F.segD(G, me.x, me.y) < G.w / 2 + pr) { const lost = hurt('laser'); if (lost > 0) L.hitN++; break; }
      // the scorch, the debris thrown up where the beams cut the rim, the obelisks they pass through
      L.scT -= da; L.dbT -= da; const lf = lowFx();
      if (L.scT <= 0) { L.scT = lf ? 0.4 : 0.17; for (const G of LSEG) { const c2 = clipC(G, C.r - 0.1); if (c2) { F.decal({ kind: 'scorch', x0: c2[0], y0: c2[1], x1: c2[2], y1: c2[3], w: G.w * 0.9, life: lf ? 3 : 6, col: '#FF6AD0' }); L.scorch++; } } }
      if (L.dbT <= 0) { L.dbT = lf ? 0.3 : 0.09; for (const G of LSEG) { const c2 = clipC(G, C.r - 0.3); if (!c2) continue; for (const e of [0, 1]) { const x = c2[e * 2], y = c2[e * 2 + 1]; if (Math.hypot(x - C.x, y - C.y) > C.r - 1.0) { F.debris(x, y, 2, { sp: 2.5, vz: 6, col: Math.random() < 0.3 ? '#FF9A4A' : undefined, glow: 0.7, s: 0.14 }); L.debris++; } }
          const u = Math.random(), x = lerp(c2[0], c2[2], u), y = lerp(c2[1], c2[3], u); F.debris(x, y, 1, { sp: 1.5, vz: 4, glow: 0.8, s: 0.1 }); L.debris++; } }
      for (const p of S.props) if (!p.broken) for (const G of LSEG) if (F.segD(G, p.x, p.y) < p.w + G.w / 2) { shatter(p); L.broke++; break; } }
    for (const k in L.seen) if (L.stage === k) L.seen[k] = 1;
    if (L.stage === 'done') { S.las = null; S.idleT = Math.max(S.idleT, 0.6); } }
  /* a beam's segment clipped to the circle of radius r about the platform's centre */
  function clipC(G, r) { const C = S.C, dx = G.x1 - G.x0, dy = G.y1 - G.y0, fx = G.x0 - C.x, fy = G.y0 - C.y, a = dx * dx + dy * dy, b = 2 * (fx * dx + fy * dy), c = fx * fx + fy * fy - r * r, D = b * b - 4 * a * c; if (D <= 0 || a < 1e-9) return null;
    const q = Math.sqrt(D), u0 = Math.max(0, (-b - q) / (2 * a)), u1 = Math.min(1, (-b + q) / (2 * a)); if (u1 <= u0) return null; return [G.x0 + dx * u0, G.y0 + dy * u0, G.x0 + dx * u1, G.y0 + dy * u1]; }
  function shatter(p) { const F = FXM(), X = S.X; p.broken = true; p.brokeT = S.bt; S.stat.laser.shattered++; F.debris(p.x, p.y, 16, { sp: 3.5, vz: 7, z: p.h * 0.5, s: 0.26, col: '#1A2924', jit: 0.6 }); F.debris(p.x, p.y, 6, { sp: 2, vz: 5, z: p.h * 0.7, s: 0.18, col: '#D9B35F', glow: 0.5 });
    F.shock({ x: p.x, y: p.y, r0: 0.3, r1: 2.6, life: 0.6, col: '#C8D8D0', w: 0.4, st: 'd' }); F.shock({ x: p.x, y: p.y, r0: 0.2, r1: 1.6, life: 0.4, col: '#FF9AE8', w: 0.25 }); sfx(X, 'crash'); try { X.shake(calm() ? 0 : 4, 0.2); } catch (e) {} }
  function clearSpecials() { if (!S) return; S.orbW = null; S.las = null; }
  /* his turn for a wave or a ray: which (alternating; in VII-IX sometimes both, proven together), drawn up and checked */
  function specialTurn() { const p = S.phase, wantL = LAS_PH[p] && (S.lastSpec !== 'las' || !ORB_PH[p]), both = p >= 7 && LAS_PH[p] && ORB_PH[p] && Math.random() < 0.4;
    if (both && castBoth()) return true;
    const order = wantL ? ['las', 'orb'] : ['orb', 'las'];
    for (const k of order) { if (k === 'las' && LAS_PH[p]) { const P = planLaser(); if (P) { startLaser(P); return true; } } if (k === 'orb' && ORB_PH[p]) { const P = planOrbs(); if (P) { startOrbs(P); return true; } } }
    return false; }
  /* a ray and a wave together: the wave drawn up against the ray (its orbs leaving as the beams fire), the route proven through both */
  function castBoth(o) { o = o || {}; const F = FXM(), PL = planLaser({ kind: o.kind, study: o.study }); if (!PL) return false; const L = PL.L, hz = liveHz().concat(F.laserHz(L, 0, petR()));
    const PO = planOrbs({ hz, pattern: o.pattern, keep: o.keep, study: o.study, t0: Math.max(0, L.gather + L.trace - 0.9) }); if (!PO) { if (o.need) return false; startLaser(PL); return true; }
    startLaser(PL); const W = startOrbs(PO); W.t = -Math.max(0, L.gather + L.trace - 0.9); S.stat.laser.combos++; S.lastSpec = 'both'; return { ok: true, L, W, route: PO.r }; }

  /* ================= Phase III: DOOM ================= */
  /* (R13 CT3) DOOM's weight: its last seconds draw the sea's light into the sigil; broken, it shatters off him; complete, it falls */
  function doomBurst(fired) { const F = FXM(), C = S.C; if (!F) return; const x = S.m.x, y = S.m.y + 1, sh = F.shock({ x: C.x, y: C.y, r0: fired ? 0.5 : C.r - 0.6, r1: fired ? C.r : 2, life: 0.8, w: 0.6, col: fired ? '#E0A0FF' : '#FFE2A0' });
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; F.debris(C.x + Math.cos(a) * (C.r - 0.8), C.y + Math.sin(a) * (C.r - 0.8), 1, { dir: a + (fired ? 0 : PI), spread: 0.4, sp: 3, vz: 6, col: '#7A3AB0', glow: 0.7, s: 0.14 }); }
    F.debris(x, y, 10, { sp: 4, vz: 7, z: 3, col: '#C83AFF', glow: 0.9, s: 0.16 }); F.shock({ x: C.x, y: C.y, r0: 0.4, r1: fired ? C.r + 1 : 5, life: 1.0, w: 0.8, col: '#C06AFF', st: 'd' }); logImp('doom', { ant: 1, mot: 1 }, true, sh, { fired: !!fired }); }
  function doomTick(da) { const D = S.doom; if (D.done) return; const l0 = D.left; D.t += da; D.left = Math.max(0, TUNE.doom - D.t);
    { const F = FXM(), C = S.C; if (F && D.left < 8 && Math.floor(l0 * 6) !== Math.floor(D.left * 6)) { D.antSeen = 1; const n = calm() ? 1 : 3; for (let i = 0; i < n; i++) { const a = Math.random() * TAU; F.gather(C.x + Math.cos(a) * (C.r - 0.6), C.y + Math.sin(a) * (C.r - 0.6), 1, 3, '#C06AFF', 0.7); } }
      if (F && Math.floor(l0) !== Math.floor(D.left) && D.left < 10) F.shock({ x: C.x, y: C.y, r0: C.r - 0.6, r1: C.r - 2.2, life: 0.5, w: 0.25, col: '#C83AFF' }); }
    if (D.left <= 0) { D.done = true; D.fired = true; doomBurst(true); abortActs(); S.stat.wipe.push('doom'); try { S.X.flash(still() ? 0.1 : 0.8, '#C83AFF'); } catch (e) {} sfx(S.X, 'crash'); wipe('DOOM is complete: every pet is knocked out'); } }
  /* the whole party knocked out (the existing game over); tried again each frame while a pet is changing places (wipeParty refuses then) */
  function wipe(why) { S.wipeP = why; return wipeTry(); }
  function wipeTry() { const X = S.X, g = S.g; if (!S.wipeP) return true; if (g.over) { S.wipeP = null; return true; } let ok = false; try { if (X.wipeParty) ok = X.wipeParty(S.wipeP); } catch (e) { ok = false; }
    if (ok) { S.wipeP = null; S.mode = 'wiped'; } return ok; }

  /* ================= Phase IV: the Three Voices ================= */
  function startVoices() { const X = S.X, C = S.C, V = VO(); S.lock = true;
    const arena = { cx: C.x, cy: C.y, r: C.r, traps: [{ x: C.x - C.r * 0.26, y: C.y + 1.6 }, { x: C.x + C.r * 0.26, y: C.y + 1.6 }]   /* (merge) 6.4 tiles apart: inside the voices' link reach (7.5), so trapped pairs stay linked until released and separated, as the brief intends */ };
    S.voices = { ext: false, arena, allDead: false, list: [], t: 0 };
    let ok = false; if (V && typeof V.begin === 'function') { try { V.begin(X, S.H, arena, { onAllDead: () => { if (S && S.voices) S.voices.allDead = true; } }); ok = typeof V.active === 'function' ? !!V.active() : true; } catch (e) { ok = false; if (typeof console !== 'undefined') console.warn('Cthulhu: voices', e); } }
    S.voices.ext = ok;
    if (!ok) { // the stand-in: three plain monsters that must die (no traps of their own)
      const names = ['Reefbreaker', 'Abyssal Cantor', 'Drowned Ravager'], cols = ['#5A6A7A', '#7A4AA0', '#2A6A8A'];
      for (let i = 0; i < 3; i++) { const a = PI / 2 + (i - 1) * 1.1, x = C.x + Math.cos(a) * C.r * 0.45, y = C.y - 2 + Math.sin(a) * C.r * 0.35; let q = null; try { q = X.spawnMon('r13thrall', x, y, { pack: 500, room: 0, rift: true, aggro: true }); } catch (e) { q = null; }
        if (q) { q.maxhp = q.hp = S.monHp * TUNE.voice.hpK; q.dmg = S.monDmg * TUNE.voice.dmgK; q.r = 0.75; q.color = cols[i]; q.bname = names[i]; q.optional = true; q.r13voice = true; q.foeK = 1; S.voices.list.push(q); } } }
    say(X, `PHASE IV \u00b7 ${PH[4].toUpperCase()}`, 'He cannot be hurt: two traps, three Voices. Kill each alone', COL.violet, 3.4); S.idleT = 2.4; }
  function voicesTick(dt, da) { const Vx = S.voices, V = VO(); Vx.t += da;
    if (Vx.ext && V) { try { V.update(da); } catch (e) { if (typeof console !== 'undefined') console.warn('Cthulhu: voices update', e); } }
    else if (!Vx.allDead && Vx.list.length && Vx.list.every(q => q.dead)) Vx.allDead = true;
    if (Vx.allDead && !S.stag) { // the traps cleared, the stagger: exactly six seconds on the combat clock
      if (Vx.ext && V) { try { V.stop(); } catch (e) {} } Vx.done = true; abortActs(); S.lock = false; S.stag = { left: TUNE.stagger, t: 0, fresh: true }; S.stat.stagStart = S.ft;
      say(S.X, 'THE VOICES ARE SILENT', 'He staggers: six seconds', COL.goldHi, 2.4); sfx(S.X, 'fanfare'); try { S.X.ring(S.m.x, S.m.y, 0.5, 8, 0.9, COL.goldHi, 0.35); } catch (e) {} } }
  function stagTick(da) { const G = S.stag; if (G.fresh) { G.fresh = false; return; } G.t += da; G.left = Math.max(0, TUNE.stagger - G.t); setPose('stagger', G.t / TUNE.stagger);
    if (G.t >= TUNE.stagger - 1e-9) { S.stat.stagDur = +(S.ft - S.stat.stagStart).toFixed(3); S.stat.stagClock = +G.t.toFixed(3); S.stag = null; S.voices = null; S.lock = true; S.trans = { t: 0, form: 2 }; toPhase(5); } }
  function transTick(da) { const R = S.trans; R.t += da; setPose('transform', R.t / 2.2); S.lock = true; if (R.t >= 2.2) { S.trans = null; S.lock = false; S.idleT = 1.0; } }

  /* ================= Phase VI: Drowned World and Excalibur ================= */
  function startDrowned() { const X = S.X; abortActs(); S.lock = false;
    S.dw = { made: 0, list: [], t: 0, on: false, left: TUNE.cast, souls: 0, done: false, motes: [], spawnT: 0 };
    say(X, `PHASE VI \u00b7 DROWNED WORLD`, `Slay his thralls: ${TUNE.souls} souls wake Excalibur`, COL.soul, 3.4); sfx(X, 'roar'); }
  function dwTick(dt, da) { const D = S.dw, X = S.X, C = S.C, T = TUNE.thrall, me = S.me; if (D.done) { moteTick(dt); return; } D.t += da;
    // exactly 300 come up out of the sea round the rim over a couple of seconds; the cast begins once all are there
    const want = Math.min(TUNE.minions, Math.floor(cl(D.t / T.spawn) * TUNE.minions + 1e-9));
    while (D.made < want) { let q = null; for (let tries = 0; tries < 6 && !q; tries++) { const a = Math.random() * TAU, r = C.r * (0.45 + Math.random() * 0.48), x = C.x + Math.cos(a) * r, y = C.y + Math.sin(a) * r; if (Math.hypot(x - me.x, y - me.y) < 2.4 || Math.hypot(x - C.x, y - C.y) < 1.6) continue;
        const p = (X.freeSpot ? X.freeSpot(x, y, 0.3) : null) || { x, y }; try { q = X.spawnMon('r13thrall', p.x, p.y, { pack: 500, room: 0, rift: true, aggro: true }); } catch (e) { q = null; } }
      if (!q) { try { q = X.spawnMon('r13thrall', C.x + (Math.random() - 0.5) * 6, C.y + C.r * 0.6, { pack: 500, room: 0, rift: true, aggro: true }); } catch (e) { q = null; } }
      D.made++; if (!q) { D.souls++; continue; }   // (a thrall that cannot be placed counts as slain: the count still closes)
      q.maxhp = q.hp = Math.max(1, S.monHp * T.hpK); q.dmg = S.monDmg * T.dmgK; q.optional = true; q.r13min = true; q.foeK = 1; q.xp = 1; q.cd = 0.5 + Math.random(); D.list.push(q);
      if (!calm() || D.made % 6 === 0) S.fx.push({ kind: 'emerge', x: q.x, y: q.y, t: 0, life: 0.5 }); }
    if (!D.on && D.made >= TUNE.minions) { D.on = true; D.left = TUNE.cast; D.castT = 0; S.stat.castStart = S.ft; say(X, 'DROWNED WORLD', `${TUNE.cast} seconds: ${TUNE.souls} souls for Excalibur`, COL.doom, 2.2); }
    // each death one soul, once, flying to the sword by itself
    for (const q of D.list) if (q.dead && !q.r13soul && !q.r13gone) { q.r13soul = true; D.souls++; S.stat.souls = D.souls; if (D.motes.length < (calm() ? 16 : 48)) D.motes.push({ x: q.x, y: q.y, t: 0, k: Math.random() }); }
    moteTick(dt);
    if (D.on) { D.castT += da; D.left = Math.max(0, TUNE.cast - D.castT); setPose('sword', D.castT / TUNE.cast); }
    else setPose('sword', 0);
    if (D.souls >= TUNE.souls) { D.done = true; D.won = true; disperse(); startExcalibur(); return; }
    if (D.on && D.left <= 0) { D.done = true; D.failed = true; S.stat.wipe.push('drowned'); try { X.flash(still() ? 0.1 : 0.8, '#5A2A90'); } catch (e) {} sfx(X, 'crash'); wipe(`Drowned World: ${D.souls} of ${TUNE.souls} souls`); } }
  function moteTick(dt) { const D = S.dw; if (!D) return; for (const o of D.motes) o.t += dt / 0.7; D.motes = D.motes.filter(o => o.t < 1); }
  function disperse() { const D = S.dw, X = S.X; let n = 0; for (const q of D.list) if (!q.dead) { q.dead = true; q.r13gone = true; q.hp = 0; n++; if (n % 6 === 0 && !calm()) S.fx.push({ kind: 'emerge', x: q.x, y: q.y, t: 0, life: 0.4 }); const i = X.mons.indexOf(q); if (i >= 0) X.mons.splice(i, 1); } D.dispersed = n; S.stat.dispersed = n; }
  function startExcalibur() { const X = S.X, C = S.C; S.exc = { t: 0, cine: true, done: false, from: { x: S.me.x, y: S.me.y }, hp0: S.m.hp }; S.cine = true; S.lock = true; S.stat.excCount++;
    say(X, 'EXCALIBUR WAKES', `${TUNE.souls} souls: the thralls flee`, COL.goldHi, 2.4); sfx(X, 'fanfare'); void C; }
  function excTick(dt, da) { const E = S.exc, X = S.X, C = S.C, me = S.me, m = S.m; if (!E.cine) { if (E.stun > 0) { E.stun -= da; setPose('stagger', 1 - E.stun / TUNE.stun); if (E.stun <= 0) { E.stun = 0; S.idleT = 0.8; } } return; }
    E.t += dt; const t = E.t, t0 = t - dt, cross = x => t0 < x && t >= x; me.inv = Math.max(me.inv || 0, 0.5); me.vx = me.vy = 0;
    // to the sword (0.9 s), drawn (0.7), the dark blade falls and is blocked (1.3), the counter-slash (0.9), back to the fight
    if (t < 0.9) { const u = eio(t / 0.9); me.x = lerp(E.from.x, C.x, u); me.y = lerp(E.from.y, C.y + 0.6, u); setPose('sword', 1); }
    else if (t < 1.6) { me.x = C.x; me.y = C.y + 0.6; E.state = 'drawn'; setPose('sword', 1); }
    else if (t < 2.9) { E.state = 'clash'; setPose('sword', 1); if (cross(1.6 + 0.45)) { try { X.flash(still() ? 0.08 : 0.45, '#FFE8B0'); X.shake(calm() ? 0 : 14, 0.5); X.ring(C.x, C.y, 0.3, 4, 0.5, COL.goldHi, 0.3); } catch (e) {} sfx(X, 'crash');
        const F = FXM(); if (F) { const sh = F.shock({ x: me.x, y: me.y, r0: 0.4, r1: 4.5, life: 0.6, w: 0.45, col: '#FFE2A0' }); F.debris(me.x, me.y, 14, { sp: 4, vz: 6, jit: 1.2 }); F.decal({ kind: 'crater', x0: me.x, y0: me.y, r: 1.8, life: 3, col: '#FFE2A0' }); logImp('clash', { ant: 1, mot: 1 }, true, sh); } } }
    else if (t < 3.8) { E.state = 'slash'; setPose('stagger', 0); if (cross(3.15)) { // the single counter-slash: exactly thirty bars, 90 -> 60
        const before = bars(); S.setHP(at(TUNE.cut.p6 - TUNE.counter)); { const F = FXM(); if (F) { const sh = F.shock({ x: C.x, y: C.y - C.r + 1.2, r0: 1, r1: 7, life: 0.7, w: 0.5, a: PI * 0.1, a1: PI * 0.9, col: '#FFF4D0' }); F.debris(C.x, C.y - C.r + 1.2, 16, { sp: 4.5, vz: 7, z: 2, col: '#1E3A32', s: 0.22 }); logImp('slash', { ant: 1, mot: 1 }, true, sh); } } S.stat.counter = { before, after: bars() }; m.flash = 0.3; try { X.flash(still() ? 0.08 : 0.5, '#FFFFFF'); X.text(m.x, m.y - 3, '-30 BARS', COL.goldHi, 22); X.shake(calm() ? 0 : 16, 0.6); } catch (e) {} sfx(X, 'crash'); } }
    else { E.cine = false; E.done = true; E.state = null; E.stun = TUNE.stun; S.cine = false; S.lock = false; S.g.cineT = 0; S.dw = null; say(X, 'CTHULHU IS STUNNED', 'Bring him down to thirty bars', COL.goldHi, 2.4); }
    if (S.cine) S.g.cineT = Math.max(S.g.cineT || 0, 0.05); }

  /* ================= Phase VIII: the false victory (once an attempt) ================= */
  function startFalse() { const X = S.X; abortActs(); S.fv = { t: 0, done: false }; S.lock = true; S.cine = true; S.stat.fvCount++;
    try { X.flash(still() ? 0.08 : 0.6, '#FFFFFF'); X.shake(calm() ? 0 : 14, 0.8); } catch (e) {} sfx(X, 'crash'); say(X, 'CTHULHU FALLS\u2026', '', COL.goldHi, 2.4); }
  function fvTick(da) { const F = S.fv; if (F.done) return; const X = S.X, t0 = F.t; F.t += da; const t = F.t, cross = x => t0 < x && t >= x;
    if (t < 2.4) setPose('false', t / 2.4); else setPose('transform', (t - 2.4) / 3.2);
    { const Fx = FXM(), C = S.C; if (Fx && cross(1.1)) { Fx.shock({ x: C.x, y: C.y - C.r + 1, r0: 1, r1: C.r * 1.1, life: 1.1, w: 1.0, col: '#9AB8B0', st: 'd' }); Fx.shock({ x: C.x, y: C.y - C.r + 1, r0: 0.6, r1: 7, life: 0.7, w: 0.5, col: '#E8FFF8', st: 'w' }); Fx.debris(C.x, C.y - C.r + 1.5, 18, { sp: 5, vz: 7, jit: 3, s: 0.24 }); }   // (R13 CTG: his fall strikes the platform)
      if (Fx && cross(2.6)) { Fx.shock({ x: C.x, y: C.y, r0: 0.5, r1: C.r, life: 1.0, w: 0.7, col: '#5FF0F0' }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; Fx.debris(C.x + Math.cos(a) * (C.r - 0.6), C.y + Math.sin(a) * (C.r - 0.6), 1, { dir: a + PI, spread: 0.4, sp: 3, vz: 7, col: '#E8FFF8', s: 0.12 }); } } }   // (and he rises: the sea surges in)
    if (cross(2.6)) { S.form = 3; try { X.shake(calm() ? 0 : 18, 1.2); X.flash(still() ? 0.06 : 0.3, '#5FF0F0'); } catch (e) {} sfx(X, 'roar'); }
    if (cross(3.0)) { try { X.banner('THE END BEYOND THE DEEP', 'He rises again, as large as the sea', COL.fissure, 3.2, true, true); } catch (e) {} }
    if (t >= 5.6) { S.setHP(at(TUNE.cut.fv)); F.done = true; S.lock = false; S.cine = false; S.g.cineT = 0; S.idleT = 1.2; S.stat.fvBars = bars(); say(X, `PHASE VIII \u00b7 ${PH[8].toUpperCase()}`, 'Ninety bars again: bring him to fifteen', COL.fissure, 2.6); } }

  /* ================= Phase IX: End of Time ================= */
  function startEoT() { const X = S.X; S.eot = { left: TUNE.eot, t: 0, done: false }; S.idleT = 1.6; try { X.banner(EOT_TEXT, 'Remove the last fifteen bars', '#FFFFFF', 3.0, true, true); } catch (e) {} sfx(X, 'roar'); }
  function eotTick(da) { const E = S.eot; if (E.done) return; const l0 = E.left; E.t += da; E.left = Math.max(0, TUNE.eot - E.t);
    // (R13 CT3) each second falls like a blow: a ring of light runs out over the platform from the clock's heart
    if (Math.floor(l0) !== Math.floor(E.left) && E.left > 0.05) { const F = FXM(), C = S.C; if (F) { const sh = F.shock({ x: C.x, y: C.y, r0: 0.6, r1: C.r - 0.5, life: 0.8, w: 0.35 + (13 - E.left) * 0.03, col: '#FFE9B0' }); if (E.left < 4) F.debris(C.x, C.y, 6, { sp: 4, vz: 5, col: '#FFE2A0', glow: 0.8, s: 0.12 }); logImp('eot', { ant: 1, mot: 1 }, true, sh, { left: Math.ceil(E.left) }); } sfx(S.X, 'blip'); }
    if (E.t >= TUNE.eot - 1e-9) { E.done = true; E.fired = true; abortActs(); S.stat.wipe.push('eot'); try { S.X.flash(still() ? 0.1 : 1.0, '#FFFFFF'); } catch (e) {} sfx(S.X, 'crash'); wipe('End of Time: the thirteen seconds ran out'); } }

  /* ================= the defeat and the ending ================= */
  function onDeath() {
    if (!S || S.mode === 'dead' || S.mode === 'scene' || S.mode === 'over') return; const X = S.X, g = S.g, m = S.m;
    if (S.eot && !S.eot.done) { S.eot.done = true; S.eot.cancelled = true; S.stat.eotLeft = +S.eot.left.toFixed(2); }
    // every damaging effect removed before the scene
    abortActs(); clearHarm();
    recordClear();
    S.mode = 'dead'; S.deadT = 0; S.cine = true; g.won = true; g.cineT = Math.max(g.cineT || 0, 0.1); g.slowT = 0; try { X.flash(still() ? 0.1 : 0.8, '#FFFFFF'); X.shake(calm() ? 0 : 16, 0.8); } catch (e) {} sfx(X, 'crash');
    S.setHP(0); void m; }
  function clearHarm() { const X = S.X; try { for (const q of X.mons) if (!q.dead && q !== S.m && (q.r13min || q.r13voice || q.optional)) { q.dead = true; q.hp = 0; } } catch (e) {}
    try { const V = VO(); if (V && V.stop) V.stop(); } catch (e) {}
    try { const D = X.F && X.rift; void D; } catch (e) {}
    try { const z = S.X.zones; if (Array.isArray(z)) z.length = 0; } catch (e) {}
    clearSpecials(); S.doom = null; S.dw = null; S.voices = null; S.stag = null; }
  /* the clear and the campaign victory recorded (and saved) at once, exactly once: a skipped scene or a closed app loses nothing; the
     first clear's rewards banked now and their lines kept for the end panel (Rf.claim); a replay records nothing again */
  function recordClear() { if (S.recorded) return; S.recorded = true;
    try { const RS = typeof riftState === 'function' ? riftState() : null; if (!RS) return; const first = !RS.seals.rlyeh, lines = [];
      if (first) { RS.seals.rlyeh = 1; RS.prog.rlyeh = 0; st.crystals = (st.crystals || 0) + 300; st.pearls = (st.pearls || 0) + 30;
        const I = typeof ICON !== 'undefined' ? ICON : {}; lines.push([I.crystal, '+300 crystals for the seal']); lines.push([I.pearl, '+30 pearls']);
        try { if (typeof gemDrops === 'function' && typeof bankGems === 'function') lines.push(...bankGems(gemDrops('seal'))); } catch (e) {}
        try { if (typeof rollAccessory === 'function' && typeof accBank === 'function') { const acc = rollAccessory(100, { bonus: 40, min: 4 }); acc.n = `R\u2019lyeh ${acc.n || ''}`.trim(); const got = accBank([acc]); got.kept.forEach(a => lines.push([typeof accSVG === 'function' ? accSVG(a) : '', `${typeof ACC_R !== 'undefined' && ACC_R[a.r] ? ACC_R[a.r].name : ''} ${typeof accName === 'function' ? accName(a) : ''}`.trim()])); } } catch (e) {}
        lines.push([I.trophy, 'R\u2019lyeh is sealed: Cthulhu is defeated']); }
      if (!RS.gaia) { RS.gaia = 1; lines.push([typeof ICON !== 'undefined' ? ICON.star : '', 'Campaign complete: Gaia is saved']); }
      CLAIM = first ? lines : null; S.stat.recorded = { first, gaia: RS.gaia };
      const R13x = R13R(); if (R13x && R13x.freshRun) R13x.freshRun(); else saveNow(); saveNow(); } catch (e) { if (typeof console !== 'undefined') console.warn('Cthulhu: record', e); } }
  function deadTick(dt) { const X = S.X, t0 = S.deadT; S.deadT += dt; const t = S.deadT, cross = x => t0 < x && t >= x; setPose('die', t / TUNE.death);
    if (cross(1.2)) { try { X.banner('CTHULHU FALLS', S.stat.eotLeft != null ? 'The End of Time is undone' : 'The Great Dreamer sinks', COL.goldHi, 3.0, true, true); } catch (e) {} sfx(X, 'sparkle'); }
    if (t >= TUNE.death) { S.mode = 'scene'; S.sceneT = 0; S.scene = { rain: [], wind: [], die: null }; } }
  /* the scene (a tap skips it): the doors turn upright together, rain falls down, the wind moves away, the fairies sing together, the
     hanging city sinks, the twelve seal lines reconnect over Gaia, one ordinary die drops at the pet's feet and stays still */
  const SCN = { doors: 0.3, rain: 1.2, fairy: 2.4, city: 3.4, die: 6.2, end: 10.0 };
  function sceneTick(dt) { const X = S.X, t0 = S.sceneT; S.sceneT += dt; const t = S.sceneT, cross = x => t0 < x && t >= x, Sc = S.scene, me = S.me;
    if (ST0) ST0.doorsUp = sstep(SCN.doors, SCN.doors + 2.0, t);
    if (cross(SCN.doors + 0.2)) sfx(X, 'hum');
    if (cross(SCN.fairy)) { note(X, 880, 0.9, 'sine', 0.05); note(X, 1175, 0.9, 'sine', 0.05); note(X, 880, 0.9, 'sine', 0.04, null, 1.0); note(X, 1175, 1.2, 'sine', 0.04, null, 1.0); }
    if (cross(SCN.die)) { Sc.die = { x: me.x + 0.9, y: me.y + 0.3, z: 7, vz: 0, t: 0, rest: false }; }
    if (Sc.die && !Sc.die.rest) { const d = Sc.die; d.t += dt; d.vz -= 26 * dt; d.z += d.vz * dt; if (d.z <= 0) { d.z = 0; if (Math.abs(d.vz) > 4 && !still()) { d.vz = -d.vz * 0.3; sfx(X, 'blip'); } else { d.vz = 0; d.rest = true; sfx(X, 'blip'); } } }
    if (cross(SCN.end - 1.2)) { try { X.banner('R\u2019LYEH IS SEALED', 'The die stays still', COL.goldHi, 3.0, true, true); } catch (e) {} sfx(X, 'fanfare'); }
    if (t >= SCN.end) finish(); }
  function skipScene() { if (!S) return; if (S.mode === 'dead' && !S.recorded) recordClear(); finish(); }
  function finish() { if (!S) return; const s = S; cleanup(); s.mode = 'over'; S = null; if (ST0) ST0.won = true; try { s.X.finishWin(); } catch (e) {} }
  function cleanup() { if (!S) return; const g = S.g, m = S.m;
    try { abortActs(); } catch (e) {}
    try { const F = FXM(); if (F) F.reset(); } catch (e) {}
    try { const V = VO(); if (V && V.active && V.active() && V.stop) V.stop(); } catch (e) {}
    try { if (S.dw) for (const q of S.dw.list) if (!q.dead) { q.dead = true; q.hp = 0; } if (S.voices) for (const q of S.voices.list) if (!q.dead) { q.dead = true; q.hp = 0; } } catch (e) {}
    try { if (S.cine) { S.cine = false; if (g.cineT > 0) g.cineT = 0; } } catch (e) {}
    try { const R = S.X && S.X.rift, list = R && R.objs; if (list) for (const o of S.objs) { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); } for (const o of S.objs) o.draw = null; S.objs.length = 0; } catch (e) {}
    try { unhook(); } catch (e) {}
    try { if (m) { m.ownBar = null; m.goalFn = null; m.guardFn = null; } } catch (e) {} }
  function stop() { if (!S) return; const s = S; try { cleanup(); } catch (e) {} try { const g = s.g, m = s.m; if (m && !m.dead) { s.mode = 'over'; m.dead = true; } if (g && g.boss === m) g.boss = null; } catch (e) {} S = null; }
  const active = () => !!(S && S.mode !== 'over');

  /* ================= drawing ================= */
  function poseP() { const m = S.m, C = S.C, P = S.pose, f = S.form, gy = [0, 1.2, 2.6, 3.8][f] || 1.2;
    return { x: C.x, y: C.y - C.r - gy, form: f, pose: P.name, t: P.t, u: P.u, aim: P.aim, glow: cl(P.glow + (S.doom && !S.doom.done ? 0.6 : 0) + (S.eot && !S.eot.done ? 1 : 0), 0, 2), hp: cl(m.hp / m.maxhp), hit: cl((m.flash || 0) * 4), lowFx: lowFx(), arena: { cx: C.x, cy: C.y, r: C.r }, marks: judgMarks(), clk: S.bt, lagKey: 'fight' }; }
  /* (merge) the model's four great tentacles strike the locked Tentacle Judgment circles */
  function judgMarks() { const L = []; for (const A of S.acts) if (A.kind === 'judg' && !A.dead) for (const M of A.marks) if (M.x != null && !M.hit && L.length < 4) L.push({ x: M.x, y: M.y }); return L.length ? L : undefined; }
  function drawBody(c) { if (!S) return; drawAny(c, S.X, poseP()); }
  // the GPU model in one pass when it is ready (R13_CTHU_GL.draw: true), else the plain picture
  function drawAny(c, X, P) { const G = GL(); let ok = false; if (G && typeof G.draw === 'function') { try { ok = !!G.draw(c, { X, sx: X.sx, sy: X.sy, T: X.Tz() }, P); } catch (e) { ok = false; } } if (!ok) drawCthulhu(c, X, P); if (S && P && P.lagKey === 'fight') S.glDrawn = ok; }
  /* Cthulhu in plain 2D (the fallback while the GPU model is not ready): wings, the hunched body with its fissures, the domed head and
     its two burning eyes, the facial tentacles, the arms (form 3: the hands on the platform's edges) */
  function drawCthulhu(c, X, P) { const T = X.Tz(), f = P.form || 1, sc = [0, 1, 1.55, 2.3][f] * T, X0 = X.sx(P.x), Y0 = X.sy(P.y), t = P.t || 0, cm = calm(), sw = cm ? 0 : Math.sin(t * 1.3);
    let dy = 0, al = 1, tilt = 0; const pn = P.pose, u = P.u || 0;
    if (pn === 'die') { dy = sstep(0, 1, u) * sc * 6; al = 1 - sstep(0.6, 1, u); } else if (pn === 'false') { dy = sstep(0, 1, u) * sc * 3; tilt = 0.12 * u; } else if (pn === 'stagger') tilt = (cm ? 0.05 : Math.sin(t * 7) * 0.06) * (1 - u * 0.5); else if (pn === 'transform') dy = -Math.sin(u * PI) * sc * 0.6;
    if (al <= 0.01) return; c.save(); c.globalAlpha *= al; c.translate(X0, Y0 + dy); c.rotate(tilt);
    const ink = '#06100C', glow = P.glow || 0, hit = P.hit || 0, H = sc * 7.2;
    // the wings (behind): ragged membranes on long fingers
    const wing = s => { const sp = (f >= 2 ? 1.25 : 0.95) * (pn === 'transform' ? 1 + 0.3 * Math.sin(u * PI) : 1); c.save(); c.scale(s, 1); c.beginPath(); c.moveTo(sc * 1.2, -H * 0.62); c.quadraticCurveTo(sc * 3.6 * sp, -H * 1.15 - sw * sc * 0.2, sc * 6.2 * sp, -H * 0.98); c.lineTo(sc * 5.2 * sp, -H * 0.62); c.lineTo(sc * 5.6 * sp, -H * 0.44); c.lineTo(sc * 4.1 * sp, -H * 0.4); c.lineTo(sc * 4.3 * sp, -H * 0.22); c.lineTo(sc * 2.6 * sp, -H * 0.3); c.lineTo(sc * 1.3, -H * 0.36); c.closePath();
      const g = c.createLinearGradient(0, -H * 1.1, 0, -H * 0.2); g.addColorStop(0, '#2A2440'); g.addColorStop(1, '#14202A'); c.fillStyle = g; c.fill(); c.strokeStyle = ink; c.lineWidth = Math.max(1, sc * 0.06); c.stroke();
      c.strokeStyle = 'rgba(120,200,190,.25)'; c.lineWidth = Math.max(1, sc * 0.05); for (const [x1, y1] of [[6.2, -0.98], [5.6, -0.44], [4.3, -0.22]]) { c.beginPath(); c.moveTo(sc * 1.3, -H * 0.6); c.lineTo(sc * x1 * sp, H * y1); c.stroke(); } c.restore(); };
    wing(1); wing(-1);
    // the body: hunched shoulders, a heavy torso
    const bw = sc * (f >= 2 ? 2.4 : 2.0); c.beginPath(); c.moveTo(-bw, 0); c.quadraticCurveTo(-bw * 1.25, -H * 0.45, -bw * 0.9, -H * 0.62); c.quadraticCurveTo(0, -H * 0.75, bw * 0.9, -H * 0.62); c.quadraticCurveTo(bw * 1.25, -H * 0.45, bw, 0); c.closePath();
    let g = c.createLinearGradient(-bw, -H * 0.6, bw, 0); g.addColorStop(0, COL.skinHi); g.addColorStop(0.5, COL.skin); g.addColorStop(1, COL.skinD); c.fillStyle = g; c.fill(); c.strokeStyle = ink; c.lineWidth = Math.max(1, sc * 0.08); c.stroke();
    if (f >= 2) { c.strokeStyle = hexA(COL.fissure, 0.55 + 0.3 * glow / 2); c.lineWidth = Math.max(1, sc * 0.06); for (let i = 0; i < 5; i++) { const x0 = (i - 2) * bw * 0.35; c.beginPath(); c.moveTo(x0, -H * 0.15); c.lineTo(x0 + sc * 0.2, -H * 0.3); c.lineTo(x0 - sc * 0.1, -H * 0.45); c.stroke(); } }
    // the arms and hands (form 3: gripping the platform's east and west edges)
    const hand = (hx, hy, s, grip) => { c.save(); c.translate(hx, hy); c.scale(s, 1); c.fillStyle = COL.skin; ell(c, 0, 0, sc * 0.9, sc * 0.55); c.fill(); c.strokeStyle = ink; c.lineWidth = Math.max(1, sc * 0.06); c.stroke();
      for (let i = 0; i < 4; i++) { const a = -0.3 + i * 0.32, L = sc * (1.0 + (grip ? 0.2 : 0)); c.strokeStyle = COL.skinD; c.lineWidth = Math.max(1.5, sc * 0.26); c.lineCap = 'round'; c.beginPath(); c.moveTo(Math.cos(a) * sc * 0.6, Math.sin(a) * sc * 0.3); c.quadraticCurveTo(Math.cos(a) * L * 1.2, Math.sin(a) * L * 0.4 - sc * 0.3, Math.cos(a) * L * 1.3, Math.sin(a) * L * 0.5 + sc * (grip ? 0.5 : 0.2)); c.stroke();
        c.fillStyle = '#E8DCC0'; c.beginPath(); const tx = Math.cos(a) * L * 1.3, ty = Math.sin(a) * L * 0.5 + sc * (grip ? 0.5 : 0.2); c.moveTo(tx - sc * 0.1, ty); c.lineTo(tx + sc * 0.08, ty + sc * 0.45); c.lineTo(tx + sc * 0.14, ty - sc * 0.05); c.closePath(); c.fill(); } c.restore(); };
    if (f >= 3 && P.arena) { const A = P.arena, ex = X.sx(A.cx + A.r * 0.98) - X0, wx = X.sx(A.cx - A.r * 0.98) - X0, hy = X.sy(A.cy - A.r * 0.15) - (Y0 + dy);
      c.strokeStyle = COL.skinD; c.lineWidth = sc * 0.9; c.lineCap = 'round'; c.beginPath(); c.moveTo(-bw * 0.9, -H * 0.5); c.quadraticCurveTo(wx * 0.6, -H * 0.3, wx, hy); c.moveTo(bw * 0.9, -H * 0.5); c.quadraticCurveTo(ex * 0.6, -H * 0.3, ex, hy); c.stroke(); hand(wx, hy, -1, true); hand(ex, hy, 1, true); }
    else { const raise = pn === 'claw' ? Math.sin(cl(u * 1.4) * PI) : pn === 'sword' ? 1 : 0, dorm = P.dormant || 0;
      for (const s of [-1, 1]) { const ax = s * bw * 1.5, ay = -H * 0.05 + (s > 0 ? -raise * H * 0.6 : 0); c.strokeStyle = COL.skinD; c.lineWidth = sc * 0.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(s * bw * 0.9, -H * 0.5); c.quadraticCurveTo(s * bw * 1.6, -H * 0.35, ax, ay + sc * 1.2 * dorm); c.stroke(); hand(ax, ay + sc * 1.2 * dorm, s, dorm > 0.3); } }
    // the dark blade (Drowned World): raised in his right hand, growing with the cast
    if (pn === 'sword') { const k2 = 0.4 + 0.6 * u, bx = bw * 1.5, by = -H * 0.65; c.save(); c.translate(bx, by); c.rotate(-0.5 - 0.3 * u); c.fillStyle = COL.blade; c.beginPath(); c.moveTo(-sc * 0.35, 0); c.lineTo(sc * 0.35, 0); c.lineTo(sc * 0.15, -H * 0.9 * k2); c.lineTo(0, -H * k2); c.lineTo(-sc * 0.15, -H * 0.9 * k2); c.closePath(); c.fill(); c.strokeStyle = hexA(COL.bladeHi, 0.7); c.lineWidth = Math.max(1, sc * 0.06); c.stroke(); glowAt(c, 0, -H * 0.5 * k2, sc * 2, COL.bladeHi, 0.25 * u); c.restore(); }
    // the head: a great dome over the shoulders, ridges, two burning eyes
    const hr = sc * 1.55, hy = -H * 0.8; c.beginPath(); c.moveTo(-hr, hy + hr * 0.3); c.quadraticCurveTo(-hr * 1.1, hy - hr * 1.3, 0, hy - hr * 1.45); c.quadraticCurveTo(hr * 1.1, hy - hr * 1.3, hr, hy + hr * 0.3); c.closePath();
    g = c.createRadialGradient(-hr * 0.3, hy - hr * 0.8, hr * 0.2, 0, hy - hr * 0.4, hr * 1.5); g.addColorStop(0, COL.skinHi); g.addColorStop(1, COL.skinD); c.fillStyle = g; c.fill(); c.strokeStyle = ink; c.lineWidth = Math.max(1, sc * 0.08); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = Math.max(1, sc * 0.05); for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * hr * 0.3, hy - hr * 1.35); c.quadraticCurveTo(i * hr * 0.42, hy - hr * 0.7, i * hr * 0.35, hy - hr * 0.2); c.stroke(); }
    const eg = 0.6 + 0.4 * cl(glow / 2) + (pn === 'doom' || pn === 'endtime' ? 0.3 : 0), eyeY = hy - hr * 0.35, dorm = P.dormant || 0;
    for (const s of [-1, 1]) { c.fillStyle = '#100404'; ell(c, s * hr * 0.42, eyeY, hr * 0.26, hr * 0.15, s * 0.2); c.fill(); c.fillStyle = hexA(COL.eye, eg * (1 - dorm * 0.7)); ell(c, s * hr * 0.42, eyeY, hr * 0.2, hr * 0.11 * (1 - dorm * 0.8), s * 0.2); c.fill(); glowAt(c, s * hr * 0.42, eyeY, hr * 0.6, COL.eye, 0.4 * eg * (1 - dorm)); }
    // the facial tentacles, swaying; a curl in each tip; suckers
    const nT = cm ? 6 : 9; for (let i = 0; i < nT; i++) { const v = i / (nT - 1) - 0.5, x0 = v * hr * 1.4, y0 = hy + hr * 0.1, L = sc * (2.6 + (1 - Math.abs(v) * 2) * 1.6) * (f >= 2 ? 1.25 : 1), ph = t * 1.6 + i * 0.9, wv = cm ? 0 : Math.sin(ph) * sc * 0.5;
      const reach = pn === 'tentacles' || pn === 'mosaic' ? Math.sin(cl(u * 1.2) * PI) * sc * 1.2 : 0;
      c.strokeStyle = COL.tent; c.lineWidth = sc * (0.36 - Math.abs(v) * 0.15); c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(x0 + wv, y0 + L * 0.4, x0 - wv + v * sc, y0 + L * 0.75 + reach, x0 + v * sc * 1.4 + wv * 0.6, y0 + L + reach); c.stroke();
      c.strokeStyle = COL.tentHi; c.lineWidth = Math.max(1, sc * 0.08); c.stroke(); }
    if (hit > 0) { c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,255,255,${0.25 * hit})`; ell(c, 0, -H * 0.55, bw * 1.3, H * 0.6); c.fill(); }
    if (glow > 0.2 && (pn === 'call' || pn === 'doom' || pn === 'endtime')) glowAt(c, 0, -H * 0.4, sc * 3, pn === 'doom' ? COL.doom : pn === 'endtime' ? '#FFFFFF' : COL.tealHi, 0.25 * glow);
    c.restore(); }
  /* Excalibur in plain 2D: a winged gold hilt, a silver blade, its light; stuck in the stone, drawn, crossing the dark blade, slashing */
  function drawSword2D(c, X, o) { const T = X.Tz(), x = X.sx(o.x), y = X.sy(o.y), st2 = o.state || 'stuck', L = T * 2.2, u = o.u || 0;
    c.save(); c.translate(x, y); let rot = 0, lift = 0; if (st2 === 'drawn') { lift = T * 1.2; rot = -0.3; } else if (st2 === 'clash') { lift = T * 1.6; rot = -0.9; } else if (st2 === 'slash') { lift = T * 1.4; rot = lerp(-0.9, 1.6, eout(u)); }
    if (st2 === 'stuck') { c.fillStyle = 'rgba(0,0,0,.4)'; ell(c, 0, 0, T * 0.6, T * 0.2); c.fill(); }
    glowAt(c, 0, -lift - L * 0.4, T * (1.4 + (o.glow || 0)), COL.goldHi, 0.35 + 0.25 * (o.glow || 0));
    c.translate(0, -lift); c.rotate(rot);
    c.fillStyle = '#E8F0F8'; c.beginPath(); c.moveTo(-T * 0.1, -L * 0.25); c.lineTo(T * 0.1, -L * 0.25); c.lineTo(T * 0.06, st2 === 'stuck' ? L * 0.2 : -L * 1.05); c.lineTo(0, st2 === 'stuck' ? L * 0.3 : -L * 1.15); c.lineTo(-T * 0.06, st2 === 'stuck' ? L * 0.2 : -L * 1.05); c.closePath();
    if (st2 === 'stuck') { c.save(); c.beginPath(); c.rect(-T, -L * 2, T * 2, L * 2); c.clip(); c.beginPath(); c.moveTo(-T * 0.1, -L * 0.25); c.lineTo(T * 0.1, -L * 0.25); c.lineTo(T * 0.06, L * 0.2); c.lineTo(-T * 0.06, L * 0.2); c.closePath(); c.fill(); c.restore(); } else c.fill();
    c.fillStyle = '#D9B35F'; c.fillRect(-T * 0.42, -L * 0.3, T * 0.84, T * 0.12); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * T * 0.42, -L * 0.3); c.quadraticCurveTo(s * T * 0.7, -L * 0.45, s * T * 0.5, -L * 0.55); c.quadraticCurveTo(s * T * 0.45, -L * 0.4, s * T * 0.2, -L * 0.3); c.fill(); }
    c.fillStyle = '#6A3A1A'; c.fillRect(-T * 0.06, -L * 0.3 + T * 0.12, T * 0.12, T * 0.5); c.fillStyle = '#FFE2A0'; c.beginPath(); c.arc(0, -L * 0.3 + T * 0.66, T * 0.09, 0, TAU); c.fill();
    c.restore();
    if (st2 === 'clash') { for (let i = 0; i < (calm() ? 6 : 14); i++) { const a = i / 14 * TAU + (still() ? 0 : S ? S.t * 3 : 0), r = T * (0.6 + (i % 3) * 0.5); glowAt(c, x + Math.cos(a) * r, y - T * 2.6 + Math.sin(a) * r, T * 0.25, '#FFD27A', 0.7); } glowAt(c, x, y - T * 2.6, T * 2.2, '#FFFFFF', 0.4); }
    if (st2 === 'slash') { c.save(); c.strokeStyle = hexA('#FFF4D0', 0.85 * (1 - u)); c.lineWidth = T * 0.4 * (1 - u * 0.5); c.lineCap = 'round'; c.beginPath(); c.arc(x, y - T * 1.4, T * 3.2, -PI * 0.95, -PI * 0.95 + PI * 0.9 * eout(u)); c.stroke(); c.restore(); } }
  function drawSword(c) { if (!S) return; const X = S.X, C = S.C, E = S.exc, D = S.dw, G = GL(); if (!(D || (E && !E.done))) return;
    const me = S.me, state = E && E.state ? E.state : 'stuck', o = { x: state === 'stuck' ? C.x : me.x, y: state === 'stuck' ? C.y : me.y, state, u: E ? cl((E.t - (state === 'slash' ? 2.9 : state === 'clash' ? 1.6 : 0.9)) / (state === 'slash' ? 0.9 : 1.3)) : 0, glow: D ? cl(D.souls / TUNE.souls) : 1 };
    let ok = false; if (G && typeof G.drawSword === 'function') { try { ok = !!G.drawSword(c, { X, sx: X.sx, sy: X.sy, T: X.Tz() }, o); } catch (e) { ok = false; } } if (!ok) drawSword2D(c, X, o);
    // the giant dark blade coming down on the pet (the clash), in front of everything
    const Q = S.gq, GP = Q && FXM() ? FXM().GP : null, T = X.Tz();
    if (E && E.state === 'clash') { const u = cl((E.t - 1.6) / 0.45), x1 = X.sx(me.x) + T * 0.4, y1 = X.sy(me.y) - T * 2.6, x0 = X.sx(C.x + 6), y0 = X.sy(C.y - C.r - 6); const bx = lerp(x0, x1, eout(u)), by = lerp(y0, y1, eout(u)), ax = x0 + (bx - x0) * 0.1;
      if (GP) { // (R13 CTG) the dark blade: a body of night with a violet edge burning along it; at the block, a burst of gold and sparks
        GP.charStrip(Q, ax, y0, bx, by, T * 0.6, 0.95, 2.3, COL.blade); Q.beam(ax, y0, bx, by, T * 0.32, COL.bladeHi, 0.55); Q.beam(ax, y0, bx, by, Math.max(1.5, T * 0.07), '#F0E0FF', 0.8); GP.flare(Q, bx, by, T * (1.0 + 1.6 * u), '#FFE2A0', 0.9, 0.6 + 0.6 * u, 3.7);
        const k = cl((E.t - 2.05) / 0.8); if (E.t > 2.05 && k < 1) { GP.burst(Q, x1, y1, T * 4.2, '#FFE2A0', 1, k, 5.1, 0); GP.shock(Q, x1, y1 + T * 2.2, T * (0.8 + 4.5 * eout(k)), '#FFF0C0', 1 - k, T * 0.5, 2.9, 0); } }
      else { c.save(); c.strokeStyle = COL.blade; c.lineWidth = T * 1.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(ax, y0); c.lineTo(bx, by); c.stroke(); c.strokeStyle = hexA(COL.bladeHi, 0.8); c.lineWidth = Math.max(2, T * 0.14); c.stroke(); c.restore(); } }
    if (GP && E && E.state === 'slash') { const u = cl((E.t - 2.9) / 0.9), e = eout(u), x = X.sx(me.x), y = X.sy(me.y) - T * 1.4, a0 = -PI * 0.95, sw = PI * 0.9 * e;   // (R13 CTG) the counter-slash's arc of light
      GP.shock(Q, x, y, T * 3.2, '#FFF4D0', 1 - u * 0.8, T * 0.55, 6.1, 0, a0 + sw / 2, Math.max(0.05, sw / 2)); GP.shock(Q, x, y, T * 2.9, '#FFE2A0', 0.6 * (1 - u), T * 0.25, 7.3, 0, a0 + sw / 2, Math.max(0.05, sw / 2));
      GP.flare(Q, x + Math.cos(a0 + sw) * T * 3.2, y + Math.sin(a0 + sw) * T * 3.2, T * 1.4, '#FFF4D0', 1 - u, 1, 8.1); } }

  /* the floor: every live attack's danger zone painted exactly as it hits, the impacts, the voices' traps (stand-in), the sword, the souls */
  function drawGround(c) { const X = S.X, T = X.Tz(), C = S.C, Xc = X.sx(C.x), Yc = X.sy(C.y), R = C.r * T, t = S.bt, cm = calm(), pulse = cm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 10);
    // (R13 CTG) one GPU pass under the actors (the shared painter, as the strong attacks use it): the floor's marks, the blows' motion and impact
    const F = FXM(), FG = F && F.gfx ? F.gfx() : null; let Q = null; if (FG) { try { Q = FG.begin(c, null); } catch (e) { Q = null; } } S.gq = Q; const GP = Q ? F.GP : null;
    try {
    { const c0 = nowMs(); safeDraw(c, cc => drawSpecGround(cc, Q)); costAdd('draw', nowMs() - c0, true); }
    c.save(); c.beginPath(); c.arc(Xc, Yc, R + T * 0.2, 0, TAU); c.clip();
    for (const A of S.acts) { if (A.t < -0.35) continue; drawAct(c, A, T, Xc, Yc, R, pulse, cm); safeDraw(c, cc => drawAnt(cc, A, T, cm, Q)); }
    for (const f of S.fx) drawFx(c, f, T, Xc, Yc, R, Q);
    c.restore();
    // the voices (theirs, or the stand-in's two plain trap rings)
    if (S.voices && !S.voices.done) { const V = VO(); if (S.voices.ext && V && V.drawGround) { try { V.drawGround(c); } catch (e) {} }
      else for (const p of S.voices.arena.traps) { c.save(); c.strokeStyle = hexA(COL.goldHi, 0.6); c.lineWidth = Math.max(1.5, T * 0.08); c.setLineDash([T * 0.3, T * 0.2]); c.beginPath(); c.arc(X.sx(p.x), X.sy(p.y), T * 1.2, 0, TAU); c.stroke(); c.setLineDash([]); c.restore(); } }
    // DOOM's sigil round him; End of Time's clock face on the platform
    if (S.doom && !S.doom.done) { const k = 1 - S.doom.left / TUNE.doom; c.save(); c.strokeStyle = hexA(COL.doom, 0.35 + 0.4 * k); c.lineWidth = Math.max(2, T * 0.14); c.beginPath(); c.arc(Xc, Yc, R - T * 0.6, -PI / 2, -PI / 2 + TAU * (1 - k)); c.stroke(); c.restore();
      if (GP) { const hw = PI * (1 - k), p2 = cm ? 0.7 : 0.6 + 0.4 * Math.sin(t * (3 + 6 * k)); GP.shock(Q, Xc, Yc, R - T * 0.6, COL.doom, (0.45 + 0.5 * k) * p2, T * (0.35 + 0.3 * k), 3.1, 0, -PI / 2 + hw, hw > PI - 0.02 ? 0 : hw); GP.gather(Q, X.sx(S.m.x), X.sy(S.m.y) - T * 4, T * (2 + 3 * k), '#C06AFF', 0.25 + 0.5 * k, k, 2.2, -1); } }
    if (S.eot && !S.eot.done) { const k = 1 - S.eot.left / TUNE.eot; c.save(); c.strokeStyle = hexA('#FFFFFF', 0.5); c.lineWidth = Math.max(2, T * 0.12); for (let i = 0; i < 13; i++) { const a = -PI / 2 + i / 13 * TAU; c.beginPath(); c.moveTo(Xc + Math.cos(a) * (R - T * 1.2), Yc + Math.sin(a) * (R - T * 1.2)); c.lineTo(Xc + Math.cos(a) * (R - T * 0.4), Yc + Math.sin(a) * (R - T * 0.4)); c.stroke(); }
      c.strokeStyle = hexA('#FFE2A0', 0.85); c.lineWidth = Math.max(3, T * 0.2); c.beginPath(); c.arc(Xc, Yc, R - T * 0.8, -PI / 2, -PI / 2 + TAU * k); c.stroke(); c.restore();
      if (GP && k > 0.01) GP.shock(Q, Xc, Yc, R - T * 0.8, '#FFE2A0', 0.75, T * 0.4, 4.2, 0, -PI / 2 + PI * k, k > 0.995 ? 0 : PI * k); }
    if (S.dw || (S.exc && !S.exc.done)) { drawSword(c); const D = S.dw; if (D) { const sx0 = X.sx(C.x), sy0 = X.sy(C.y) - T * 1.4; for (const o of D.motes) { const u = eio(o.t), x = lerp(X.sx(o.x), sx0, u) + Math.sin(u * PI) * T * (o.k - 0.5) * 3, y = lerp(X.sy(o.y) - T * 0.4, sy0, u) - Math.sin(u * PI) * T * 1.6;
      if (Q) { const u2 = eio(Math.max(0, o.t - 0.1)), x2 = lerp(X.sx(o.x), sx0, u2) + Math.sin(u2 * PI) * T * (o.k - 0.5) * 3, y2 = lerp(X.sy(o.y) - T * 0.4, sy0, u2) - Math.sin(u2 * PI) * T * 1.6; Q.beam(x2, y2, x, y, T * 0.12, COL.soul, 0.6 * (1 - u * 0.4)); Q.glow(x, y, T * 0.5, COL.soul, 0.8 * (1 - u * 0.4)); }
      else glowAt(c, x, y, T * 0.42, COL.soul, 0.8 * (1 - u * 0.4)); } } }
    } finally { if (Q) { try { FG.flush(c); } catch (e) { /* (the pass dropped this frame) */ } } S.gq = null; } }
  function clipArena(c, Xc, Yc, R) { c.beginPath(); c.arc(Xc, Yc, R, 0, TAU); c.clip(); }
  /* one attack's warning (the area its hit test uses, with the same numbers) */
  function drawAct(c, A, T, Xc, Yc, R, pulse, cm) { const X = S.X, C = S.C, t = Math.max(0, A.t), big = T * C.r * 3;
    const strip = (cx, cy, a, w, col, al, out) => { c.save(); c.translate(cx, cy); c.rotate(a); c.fillStyle = hexA(col, al); c.fillRect(-big, -w * T / 2, big * 2, w * T); if (out) { c.strokeStyle = hexA(col, Math.min(1, al + 0.45)); c.lineWidth = Math.max(1.5, T * 0.07); c.beginPath(); c.moveTo(-big, -w * T / 2); c.lineTo(big, -w * T / 2); c.moveTo(-big, w * T / 2); c.lineTo(big, w * T / 2); c.stroke(); } c.restore(); };
    if (A.kind === 'claw') { const u = cl(t / A.tell); if (t > A.tell + 0.05) return;
      for (const s of A.lanes) { const cx = Xc + Math.cos(A.na) * s * T, cy = Yc + Math.sin(A.na) * s * T; strip(cx, cy, A.a, A.w, COL.warn, 0.12 + 0.28 * u, true);
        c.save(); c.translate(cx, cy); c.rotate(A.a); c.strokeStyle = hexA('#FFD0D0', 0.35 + 0.4 * u); c.lineWidth = Math.max(1.5, T * 0.1); c.lineCap = 'round'; for (const k of [-0.28, 0, 0.28]) { c.beginPath(); c.moveTo(-C.r * T, k * A.w * T); c.lineTo(-C.r * T + 2 * C.r * T * u, k * A.w * T); c.stroke(); } c.restore(); } return; }
    if (A.kind === 'judg') { for (const M of A.marks) { if (M.x == null || M.hit) continue; const x = X.sx(M.x), y = X.sy(M.y), u = cl((t - M.lock) / (M.at - M.lock));
        c.save(); c.fillStyle = hexA(COL.warn, 0.16 + 0.3 * u); c.beginPath(); c.arc(x, y, M.r * T, 0, TAU); c.fill(); c.strokeStyle = hexA(COL.warn, 0.85); c.lineWidth = Math.max(2, T * 0.1); c.stroke();
        c.strokeStyle = hexA('#FFE0E0', 0.7); c.lineWidth = Math.max(1.5, T * 0.06); c.beginPath(); c.arc(x, y, M.r * T * (1 - u), 0, TAU); c.stroke(); c.restore(); }
      // the next circle's lock: a faint ring following the pet
      const nx = A.marks.find(M => M.x == null); if (nx) { const me = S.me; c.save(); c.strokeStyle = hexA(COL.warn, 0.35 * pulse + 0.2); c.setLineDash([T * 0.2, T * 0.15]); c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.arc(X.sx(me.x), X.sy(me.y), nx.r * T, 0, TAU); c.stroke(); c.setLineDash([]); c.restore(); } return; }
    if (A.kind === 'tide') { const pre = t < A.tell, u = cl(t / A.tell), gx = Xc + Math.cos(A.na) * A.gs * T, gy = Yc + Math.sin(A.na) * A.gs * T;
      // the whole swept area outside the gap (shaded while the wall rises and travels), the gap corridor (safe)
      c.save(); c.translate(Xc, Yc); c.rotate(A.a); const g0 = (A.gs - A.gw / 2) * T, g1 = (A.gs + A.gw / 2) * T, fu = (A.front) * T, bu = (A.front - A.th) * T, sweptTo = pre ? A.u0 * T : fu;
      c.fillStyle = hexA(COL.warn, pre ? 0.08 + 0.12 * u : 0.14); c.fillRect(sweptTo, -big, big - sweptTo, g0 + big); c.fillRect(sweptTo, g1, big - sweptTo, big);
      c.strokeStyle = hexA(COL.safe, 0.8); c.lineWidth = Math.max(1.5, T * 0.08); c.setLineDash([T * 0.35, T * 0.2]); c.beginPath(); c.moveTo(-big, g0); c.lineTo(big, g0); c.moveTo(-big, g1); c.lineTo(big, g1); c.stroke(); c.setLineDash([]);
      c.fillStyle = hexA(COL.safe, 0.1); c.fillRect(-big, g0, big * 2, g1 - g0);
      // the wall (rising at the far rim, then travelling): water, foam on its leading edge
      if (S.gq) { c.restore(); void gx; void gy; return; }   // (R13 CTG: the wall is the GPU's, drawAnt)
      const wf = pre ? A.u0 * T : fu, wb = pre ? (A.u0 - A.th * u) * T : bu, wg = c.createLinearGradient(wb, 0, wf, 0); wg.addColorStop(0, 'rgba(10,90,110,.75)'); wg.addColorStop(1, 'rgba(160,240,240,.9)'); c.fillStyle = wg;
      c.fillRect(wb, -big, wf - wb, g0 + big); c.fillRect(wb, g1, wf - wb, big); c.fillStyle = 'rgba(240,255,255,.85)'; c.fillRect(wf - T * 0.18, -big, T * 0.18, g0 + big); c.fillRect(wf - T * 0.18, g1, T * 0.18, big); c.restore();
      void gx; void gy; return; }
    if (A.kind === 'call') { const fx = X.sx(A.fx0), fy = X.sy(A.fy0); if (t < A.t1 + 0.02) { const u = cl(t / A.t1); c.save(); c.beginPath(); c.arc(fx, fy, R * 2.2, 0, TAU); c.arc(fx, fy, A.ro * T, 0, TAU, true); c.fillStyle = hexA(COL.warn, 0.12 + 0.3 * u); c.fill('evenodd');
        c.strokeStyle = hexA(COL.safe, 0.9); c.lineWidth = Math.max(2, T * 0.1); c.setLineDash([T * 0.3, T * 0.18]); c.beginPath(); c.arc(fx, fy, A.ro * T, 0, TAU); c.stroke(); c.setLineDash([]);
        if (S.gq) { const GP = FXM().GP; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + (cm ? 0 : t * 0.3), ca = Math.cos(a), sa = Math.sin(a); GP.path(S.gq, fx + ca * (A.ro + 2.6) * T, fy + sa * (A.ro + 2.6) * T, fx + ca * (A.ro + 0.5) * T, fy + sa * (A.ro + 0.5) * T, T * 0.42, '#FFE0E8', 0.95, i * 1.7); } c.restore(); return; }
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + (cm ? 0 : t * 0.3), r0 = (A.ro + 2.2 - (cm ? 0 : (t * 2) % 1.5)) * T; c.fillStyle = hexA('#FFE0E8', 0.6); c.save(); c.translate(fx + Math.cos(a) * r0, fy + Math.sin(a) * r0); c.rotate(a + PI); c.beginPath(); c.moveTo(T * 0.35, 0); c.lineTo(-T * 0.2, -T * 0.22); c.lineTo(-T * 0.2, T * 0.22); c.closePath(); c.fill(); c.restore(); } c.restore(); }
      else if (t < A.t2 + 0.02) { const u = cl((t - A.t1) / (A.t2 - A.t1)); c.save(); c.beginPath(); c.arc(fx, fy, A.ri * T, 0, TAU); c.fillStyle = hexA(COL.warn, 0.14 + 0.32 * u); c.fill(); c.strokeStyle = hexA(COL.warn, 0.9); c.lineWidth = Math.max(2, T * 0.1); c.stroke();
        if (S.gq) { const GP = FXM().GP; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, ca = Math.cos(a), sa = Math.sin(a); GP.path(S.gq, fx + ca * Math.max(0.3, A.ri - 1.2) * T, fy + sa * Math.max(0.3, A.ri - 1.2) * T, fx + ca * (A.ri + 1.0) * T, fy + sa * (A.ri + 1.0) * T, T * 0.42, '#FFE0E8', 0.95, i * 1.7); } c.restore(); return; }
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r0 = (A.ri - 0.6 + (cm ? 0 : (t * 2) % 1.2)) * T; c.fillStyle = hexA('#FFE0E8', 0.7); c.save(); c.translate(fx + Math.cos(a) * r0, fy + Math.sin(a) * r0); c.rotate(a); c.beginPath(); c.moveTo(T * 0.35, 0); c.lineTo(-T * 0.2, -T * 0.22); c.lineTo(-T * 0.2, T * 0.22); c.closePath(); c.fill(); c.restore(); } c.restore(); }
      return; }
    if (A.kind === 'cross') { let first = true; for (const Sx of A.strikes) { if (Sx.hit) continue; const u = cl(t / Sx.at), x = X.sx(Sx.x), y = X.sy(Sx.y);
        for (const a of Sx.as) { if (first) strip(x, y, a, A.w, COL.warn, 0.14 + 0.32 * u, true); else { c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = hexA(COL.warn, 0.4); c.lineWidth = Math.max(1, T * 0.05); c.setLineDash([T * 0.4, T * 0.3]); c.beginPath(); c.moveTo(-big, -A.w * T / 2); c.lineTo(big, -A.w * T / 2); c.moveTo(-big, A.w * T / 2); c.lineTo(big, A.w * T / 2); c.stroke(); c.setLineDash([]); c.restore(); } }
        first = false; } return; }
    if (A.kind === 'mosaic') { const nx = A.pulses.find(P => !P.hit); if (!nx) return; const u = cl((t - (A.pulses[A.pulses.indexOf(nx) - 1] || { at: 0 }).at) / Math.max(0.2, nx.at - (A.pulses[A.pulses.indexOf(nx) - 1] || { at: 0 }).at));
      const fx = Xc, fy = Yc; for (let ri = 0; ri < 3; ri++) { const r0 = A.rings[ri] * T, r1 = Math.min(A.rings[ri + 1], C.r + 0.5) * T, ns = A.sect[ri];
        for (let s = 0; s < ns; s++) { const a0 = A.rot + s / ns * TAU, a1 = A.rot + (s + 1) / ns * TAU, grp = (ri + s) % 2, hot = grp === nx.grp; c.beginPath(); c.arc(fx, fy, r1, a0, a1); if (r0 > 0) c.arc(fx, fy, r0, a1, a0, true); else c.lineTo(fx, fy); c.closePath();
          if (hot) { c.fillStyle = hexA(COL.warn, 0.12 + 0.3 * u + 0.08 * pulse * u); c.fill(); c.strokeStyle = hexA(COL.warn, 0.8); c.lineWidth = Math.max(1.5, T * 0.07); c.stroke(); }
          else { c.fillStyle = hexA(COL.safe, 0.06); c.fill(); c.strokeStyle = hexA(COL.safe, 0.55); c.lineWidth = Math.max(1, T * 0.05); c.stroke(); } } } return; } }
  function drawFx(c, f, T, Xc, Yc, R, Q) { const X = S.X, u = cl(f.t / f.life), a = 1 - u, big = T * S.C.r * 3;
    if (Q) return drawFxG(Q, f, T, u, a);
    if (f.kind === 'claw') { for (const s of f.A.lanes) { const cx = Xc + Math.cos(f.A.na) * s * T, cy = Yc + Math.sin(f.A.na) * s * T; c.save(); c.translate(cx, cy); c.rotate(f.A.a); c.fillStyle = `rgba(255,230,230,${0.55 * a})`; c.fillRect(-big, -f.A.w * T / 2, big * 2, f.A.w * T); c.restore(); } }
    else if (f.kind === 'slam') { c.save(); c.fillStyle = `rgba(255,200,210,${0.6 * a})`; c.beginPath(); c.arc(X.sx(f.x), X.sy(f.y), f.r * T * (1 + 0.4 * u), 0, TAU); c.fill(); c.restore(); glowAt(c, X.sx(f.x), X.sy(f.y), f.r * T * 1.6, COL.tentHi, 0.5 * a); }
    else if (f.kind === 'outer') { c.save(); c.beginPath(); c.arc(X.sx(f.A.fx0), X.sy(f.A.fy0), R * 2.2, 0, TAU); c.arc(X.sx(f.A.fx0), X.sy(f.A.fy0), f.A.ro * T, 0, TAU, true); c.fillStyle = `rgba(160,255,240,${0.45 * a})`; c.fill('evenodd'); c.restore(); }
    else if (f.kind === 'inner') { c.save(); c.fillStyle = `rgba(160,255,240,${0.5 * a})`; c.beginPath(); c.arc(X.sx(f.A.fx0), X.sy(f.A.fy0), f.A.ri * T, 0, TAU); c.fill(); c.restore(); }
    else if (f.kind === 'beam') { for (const ang of f.Sx.as) { c.save(); c.translate(X.sx(f.Sx.x), X.sy(f.Sx.y)); c.rotate(ang); c.fillStyle = `rgba(230,200,255,${0.7 * a})`; c.fillRect(-big, -f.w * T / 2, big * 2, f.w * T); c.restore(); } }
    else if (f.kind === 'erupt') { const A = f.A; for (let ri = 0; ri < 3; ri++) { const r0 = A.rings[ri] * T, r1 = Math.min(A.rings[ri + 1], S.C.r + 0.5) * T, ns = A.sect[ri]; for (let s = 0; s < ns; s++) { if ((ri + s) % 2 !== f.grp) continue; const a0 = A.rot + s / ns * TAU, a1 = A.rot + (s + 1) / ns * TAU; c.beginPath(); c.arc(Xc, Yc, r1, a0, a1); if (r0 > 0) c.arc(Xc, Yc, r0, a1, a0, true); else c.lineTo(Xc, Yc); c.closePath(); c.fillStyle = `rgba(150,240,255,${0.55 * a})`; c.fill(); } } }
    else if (f.kind === 'emerge') glowAt(c, X.sx(f.x), X.sy(f.y), T * 0.9, COL.tealHi, 0.5 * a); }
  /* (R13 CTG) the impacts on the GPU: the talons' three furrows of light raking each lane, a tentacle's blow bursting with spray and dust,
     the outer sea erupting in a ring of splashes, the inner geyser, the cross's beams flashing along their full length, each mosaic slab
     bursting with dust, a thrall coming up out of the water */
  const chordAt = (s, r) => Math.sqrt(Math.max(0, r * r - s * s));
  function drawFxG(Q, f, T, u, a) { const X = S.X, C = S.C, GP = FXM().GP, lf = lowFx();
    if (f.kind === 'claw') { const A = f.A, ca = Math.cos(A.a), sa = Math.sin(A.a), cn = Math.cos(A.na), sn = Math.sin(A.na), e = eout(Math.min(1, u * 3));
      for (const s of A.lanes) { const hl = chordAt(s, C.r - 0.2); if (hl < 0.5) continue; const cx = C.x + cn * s, cy = C.y + sn * s;
        GP.slash(Q, X.sx(cx - ca * hl), X.sy(cy - sa * hl), X.sx(cx + ca * hl), X.sy(cy + sa * hl), A.w * T * 0.6, '#5FE8D0', 0.7 * a * a, 0, s * 2);
        for (const k of [-0.28, 0, 0.28]) { const ox = C.x + cn * (s + k * A.w), oy = C.y + sn * (s + k * A.w); GP.slash(Q, X.sx(ox - ca * hl), X.sy(oy - sa * hl), X.sx(ox + ca * hl), X.sy(oy + sa * hl), Math.max(2.5, T * 0.42), '#BFFFF0', a, a, s + k); }
        for (let i = 0; i < (lf ? 1 : 3); i++) { const q = (i - 1) * hl * 0.55 + Math.sin(s * 3.1 + i) * 0.8, x = X.sx(cx + ca * q), y = X.sy(cy + sa * q); GP.burst(Q, x, y, A.w * T * (0.9 + 0.5 * e), '#DFFFF8', 0.8, u, s + i, 0); if (!lf) GP.puff(Q, x, y - T * 0.4 * (1 + u), A.w * T * (0.6 + 0.6 * u), '#5A6A64', 0.75, u, s * 2 + i); }
        GP.flare(Q, X.sx(cx + ca * hl), X.sy(cy + sa * hl), A.w * T, '#BFFFF0', a, a, s); } }
    else if (f.kind === 'slam') { const x = X.sx(f.x), y = X.sy(f.y); GP.burst(Q, x, y, f.r * T * 1.8, '#FF9AC8', 1, u, f.x * 3.1, 0); GP.burst(Q, x, y, f.r * T * 1.5, '#BFFFF0', 0.8, u, f.y * 2.3, 1); if (!lf) GP.puff(Q, x, y - T * 0.3 * (1 + u), f.r * T * (0.9 + 0.6 * u), '#5A4A56', 0.9, u, f.x); }
    else if (f.kind === 'outer') { const A = f.A, fx = X.sx(A.fx0), fy = X.sy(A.fy0), rm = (A.ro + C.r) / 2, n = lf ? 8 : 14;
      GP.shock(Q, fx, fy, rm * T, '#8FF0E4', 0.55 * a, (C.r - A.ro) * T * 0.5, 1.1, 1);
      for (let i = 0; i < n; i++) { const an = (i + 0.5) / n * TAU + A.fx0, rr = rm + Math.sin(i * 2.7) * (C.r - A.ro) * 0.22; GP.burst(Q, fx + Math.cos(an) * rr * T, fy + Math.sin(an) * rr * T, T * 1.9, '#BFFFF0', 0.95, u, i * 1.3, 1); } }
    else if (f.kind === 'inner') { const A = f.A, fx = X.sx(A.fx0), fy = X.sy(A.fy0); GP.burst(Q, fx, fy, A.ri * T * 1.6, '#E8FFF8', 1, u, 2.2, 1); GP.burst(Q, fx, fy, A.ri * T * 0.9, '#9AFFEA', 0.5, u, 3.4, 0); if (!lf) GP.puff(Q, fx, fy - T * 0.5, A.ri * T, '#B8D8D8', 0.6, u, 4.2); }
    else if (f.kind === 'beam') { const Sx = f.Sx; for (const an of Sx.as) { const G = { x0: Sx.x - Math.cos(an) * 40, y0: Sx.y - Math.sin(an) * 40, x1: Sx.x + Math.cos(an) * 40, y1: Sx.y + Math.sin(an) * 40 }, c2 = clipC(G, C.r - 0.05); if (!c2) continue;
        GP.beam(Q, X.sx(c2[0]), X.sy(c2[1]), X.sx(c2[2]), X.sy(c2[3]), f.w * T, '#C890FF', a, an * 3.1); GP.flare(Q, X.sx(c2[0]), X.sy(c2[1]), T * 1.0, '#E0B0FF', a, a, an); GP.flare(Q, X.sx(c2[2]), X.sy(c2[3]), T * 1.0, '#E0B0FF', a, a, an + 1); }
      GP.flare(Q, X.sx(Sx.x), X.sy(Sx.y), T * 2.4, '#F0D8FF', 1, a * 1.2, Sx.x); }
    else if (f.kind === 'erupt') { const A = f.A; for (let ri = 0; ri < 3; ri++) { const r0 = A.rings[ri], r1 = Math.min(A.rings[ri + 1], C.r - 0.2), ns = A.sect[ri], rm = (r0 + r1) / 2;
        for (let s = 0; s < ns; s++) { if ((ri + s) % 2 !== f.grp) continue; const rc = ri ? rm : r1 * 0.55, am = A.rot + (s + 0.5) / ns * TAU, sz = Math.min(r1 - r0, rc * TAU / ns) * (ri ? 0.6 : 0.5), x = X.sx(C.x + Math.cos(am) * rc), y = X.sy(C.y + Math.sin(am) * rc);
          GP.burst(Q, x, y, sz * T * 1.5, '#9AF0FF', 0.95, u, s + ri * 7, 0); if (!lf) GP.puff(Q, x, y - T * 0.4 * (1 + u), sz * T * (0.8 + 0.5 * u), '#4A5A58', 0.85, u, s * 3 + ri); } } }
    else if (f.kind === 'emerge') GP.burst(Q, X.sx(f.x), X.sy(f.y), T * 1.1, '#7FF6E6', 1, u, f.x * 1.7, 1); }
  /* ================= (R13 CT3) the weight of each blow (docs/RIFT13-BRIEF-3.md 4) =================
     Every ability keeps its warning; on top of it: the anticipation (energy and dust drawn in, shadows darkening on the very shape the
     warning shows), the motion (talons raking along the lanes, a tentacle's tip coming down onto its circle, the wall travelling, the
     ring collapsing then the blast, the beams running out from their crossing, the slabs lifting), the impact (debris thrown up,
     a shockwave travelling over the floor, a mark left: gouges, craters, scorch, wet stone, cracked sectors) and the recovery (the
     marks fading). Every effect is placed from the numbers the hit test uses; each impact is logged with its stages and a check that
     its effects lie inside the hit and leave its safe space clear (the tests read it: test.impactLog). */
  function logImp(kind, vis, onHitbox, dec, extra) { const e = Object.assign({ kind, stages: { ant: vis && vis.ant ? 1 : 0, motion: vis && vis.mot ? 1 : 0, impact: 1, recover: 0 }, onHitbox: !!onHitbox, t: +S.ft.toFixed(2) }, extra || {});
    S.ilog.push(e); if (S.ilog.length > 240) S.ilog.shift(); S.ipend.push({ e, dec, t0: S.bt }); return e; }
  function ipTick() { if (!S || !S.ipend) return; for (let i = S.ipend.length - 1; i >= 0; i--) { const q = S.ipend[i]; if (S.bt - q.t0 >= 0.35) { if (!q.dec || q.dec.on || q.dec.life >= 0.35) q.e.stages.recover = 1; S.ipend.splice(i, 1); } } }
  const visOf = o => o.vis || (o.vis = { ant: 0, mot: 0 });
  const allIn = (pts, f) => pts.every(p => f(p[0], p[1])), noneIn = (pts, f) => !pts.some(p => f(p[0], p[1]));
  function impClaw(A) { const F = FXM(), C = S.C; if (!F) return; const ca = Math.cos(A.a), sa = Math.sin(A.a), cn = Math.cos(A.na), sn = Math.sin(A.na), on = [], off = []; let dec = null;
    for (const s of A.lanes) { const hl = Math.sqrt(Math.max(0, (C.r - 0.4) * (C.r - 0.4) - s * s)); if (hl < 0.5) continue; const cx = C.x + cn * s, cy = C.y + sn * s;
      const d = F.decal({ kind: 'gouge', x0: cx - ca * hl, y0: cy - sa * hl, x1: cx + ca * hl, y1: cy + sa * hl, w: A.w, life: 2.4, col: '#BFFFF0' }); dec = dec || d;
      for (let k = 0; k < 4; k++) { const q = (Math.random() * 2 - 1) * hl, x = cx + ca * q, y = cy + sa * q; on.push([x, y]); F.debris(x, y, 2, { dir: A.na + (k % 2 ? PI : 0), spread: 0.9, sp: 3, vz: 4.5 }); }
      F.shock({ x: cx + ca * hl * 0.85, y: cy + sa * hl * 0.85, r0: 0.3, r1: 1.7, life: 0.42, w: 0.24, st: 'd', col: '#C8D8D0' }); }
    for (let i = 0; i < 2; i++) { const g = (A.lanes[i] + A.lanes[i + 1]) / 2; off.push([C.x + cn * g, C.y + sn * g]); }
    logImp('claw', A.vis, on.length && allIn(on, (x, y) => A.area(x, y, 0)) && noneIn(off, (x, y) => A.area(x, y, 0)), dec); }
  function impJudg(A, M) { const F = FXM(); if (!F) return; F.shock({ x: M.x, y: M.y, r0: M.r * 0.3, r1: M.r * 1.7, life: 0.5, w: 0.32, col: '#FFD8E4' }); F.shock({ x: M.x, y: M.y, r0: M.r * 0.5, r1: M.r * 2.3, life: 0.65, w: 0.5, col: '#B8A0A8', st: 'd' }); F.debris(M.x, M.y, 8, { sp: 3.2, vz: 5.5, jit: M.r });
    const dec = F.decal({ kind: 'crater', x0: M.x, y0: M.y, r: M.r * 0.95, life: 2.4, col: '#FFB0C8' }), hit = (x, y) => Math.hypot(x - M.x, y - M.y) < M.r + A.pr, ring = [];
    for (let i = 0; i < 6; i++) ring.push([M.x + Math.cos(i) * M.r * 0.9, M.y + Math.sin(i) * M.r * 0.9]);
    logImp('judg', M.vis, allIn(ring, hit) && noneIn(ring.map(p => [M.x + (p[0] - M.x) * 2, M.y + (p[1] - M.y) * 2]), hit), dec); }
  function impTide(A, t0, t) { const F = FXM(), C = S.C; if (!F) return; const ca = Math.cos(A.a), sa = Math.sin(A.a), cn = Math.cos(A.na), sn = Math.sin(A.na), q = A.front, hl = Math.sqrt(Math.max(0, (C.r - 0.2) * (C.r - 0.2) - q * q));
    if (hl <= 0.3) return; const k = Math.floor(t0 * 16) !== Math.floor(t * 16), pts = [];
    if (k) for (let i = 0; i < (lowFx() ? 2 : 5); i++) { const v = (Math.random() * 2 - 1) * hl, x = C.x + ca * q + cn * v, y = C.y + sa * q + sn * v; if (A.inGap(x, y, 0)) continue; pts.push([x, y]); F.debris(x, y, 1, { dir: A.a, spread: 0.7, sp: 2.5, vz: 4, col: Math.random() < 0.5 ? '#E8FFF8' : '#8FF0E4', s: 0.12 }); }
    if (Math.floor(t0 * 3) !== Math.floor(t * 3)) { const v = (Math.random() * 2 - 1) * hl, x = C.x + ca * (q - A.th) + cn * v, y = C.y + sa * (q - A.th) + sn * v; A.wet = F.decal({ kind: 'wet', x0: x, y0: y, r: 1.6, life: 2.6 }) || A.wet; }
    if (!A.logged && q > -C.r + 0.6) { A.logged = true; const gc = [C.x + ca * q + cn * A.gs, C.y + sa * q + sn * A.gs], band = (x, y) => { const qq = (x - C.x) * ca + (y - C.y) * sa; return qq - A.pr <= A.front && qq + A.pr >= A.front - A.th && !A.inGap(x, y, A.pr); };
      F.shock({ x: C.x + ca * q, y: C.y + sa * q, r0: 0.5, r1: 2.5, life: 0.5, w: 0.3, col: '#E8FFF8', st: 'w' }); const wet = F.decal({ kind: 'wet', x0: C.x + ca * (q - A.th), y0: C.y + sa * (q - A.th), r: 2.2, life: 2.6 });
      logImp('tide', A.vis, (pts.length ? allIn(pts, band) : true) && !band(gc[0], gc[1]), wet, { pts: pts.length }); } }
  function impCall(A, k) { const F = FXM(), C = S.C; if (!F) return; let ok = true, dec;
    if (k === 1) { F.shock({ x: A.fx0, y: A.fy0, r0: C.r + 0.6, r1: A.ro, life: 0.45, w: 0.55, col: '#BFFFF0', st: 'w' }); dec = F.decal({ kind: 'glyph', x0: A.fx0, y0: A.fy0, r: A.ro + 0.4, life: 2.2, col: '#9AFFEA' });
      const hit = (x, y) => Math.hypot(x - A.fx0, y - A.fy0) > A.ro - A.pr; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + Math.random() * 0.4, r = lerp(A.ro + 0.6, C.r - 0.4, Math.random()), x = A.fx0 + Math.cos(a) * r, y = A.fy0 + Math.sin(a) * r; F.debris(x, y, 1, { dir: a + PI, spread: 0.6, sp: 2.5, vz: 4 }); if (!hit(x, y)) ok = false; }
      if (hit(A.fx0 + A.ro - 1.0, A.fy0)) ok = false; logImp('call', A.vis1, ok, dec, { part: 'outer' }); }
    else { F.shock({ x: A.fx0, y: A.fy0, r0: 0.3, r1: A.ri + 0.3, life: 0.45, w: 0.6, col: '#E8FFF8', st: 'w' }); dec = F.decal({ kind: 'crack', x0: A.fx0, y0: A.fy0, r: A.ri * 0.75, life: 2.4, col: '#9AFFEA' });
      const hit = (x, y) => Math.hypot(x - A.fx0, y - A.fy0) < A.ri + A.pr; for (let i = 0; i < 12; i++) { const a = Math.random() * TAU, r = A.ri * Math.sqrt(Math.random()) * 0.92, x = A.fx0 + Math.cos(a) * r, y = A.fy0 + Math.sin(a) * r; F.debris(x, y, 1, { dir: a, spread: 0.5, sp: 3.5, vz: 6 }); if (!hit(x, y)) ok = false; }
      if (hit(A.fx0 + A.ri + 1.0, A.fy0)) ok = false; logImp('call', A.vis2, ok, dec, { part: 'inner' }); } }
  function impCross(A, Sx) { const F = FXM(), C = S.C; if (!F) return; const on = [], hit = (x, y) => A.onBeam(Sx, x, y, 0); let dec = null;
    for (const a of Sx.as) { const G = { x0: Sx.x - Math.cos(a) * 40, y0: Sx.y - Math.sin(a) * 40, x1: Sx.x + Math.cos(a) * 40, y1: Sx.y + Math.sin(a) * 40 }, c2 = clipC(G, C.r - 0.2); if (!c2) continue;
      dec = F.decal({ kind: 'scorch', x0: c2[0], y0: c2[1], x1: c2[2], y1: c2[3], w: A.w * 0.85, life: 2.6, col: '#D8A8FF' }) || dec;
      for (let i = 0; i < 3; i++) { const u = Math.random(), x = lerp(c2[0], c2[2], u), y = lerp(c2[1], c2[3], u); on.push([x, y]); F.debris(x, y, 2, { sp: 2, vz: 5, glow: 0.6, col: '#3A2A50' }); } }
    F.shock({ x: Sx.x, y: Sx.y, r0: 0.3, r1: 2.4, life: 0.45, w: 0.3, col: '#E8D8FF' });
    const off = [[Sx.x + Math.cos(Sx.as[0] + PI / 4) * 3.2, Sx.y + Math.sin(Sx.as[0] + PI / 4) * 3.2]]; logImp('cross', Sx.vis, on.length && allIn(on, hit) && noneIn(off, hit), dec); }
  function impMosaic(A, P) { const F = FXM(), C = S.C; if (!F) return; const on = [], offP = []; let dec = null;
    for (let ri = 0; ri < 3; ri++) { const r0 = A.rings[ri], r1 = Math.min(A.rings[ri + 1], C.r - 0.2), ns = A.sect[ri];
      for (let s = 0; s < ns; s++) { const a0 = A.rot + s / ns * TAU, a1 = A.rot + (s + 1) / ns * TAU, am = (a0 + a1) / 2, rm = (r0 + r1) / 2, x = C.x + Math.cos(am) * rm, y = C.y + Math.sin(am) * rm;
        if ((ri + s) % 2 !== P.grp) { offP.push([x, y]); continue; } on.push([x, y]); F.debris(x, y, lowFx() ? 1 : 2, { sp: 2, vz: 5.5, jit: (r1 - r0) * 0.5 });
        if (!lowFx() || s % 2 === 0) dec = F.decal({ kind: 'sector', x0: C.x, y0: C.y, r: r1, w: r0, a0, a1, life: 1.8, col: '#9AF0FF' }) || dec; } }
    logImp('mosaic', P.vis, on.length && allIn(on, (x, y) => A.grpAt(x, y) === P.grp) && noneIn(offP, (x, y) => A.grpAt(x, y) === P.grp), dec); }
  /* the anticipation and the motion, drawn on each act's own shapes (after its warning) */
  function drawAnt(c, A, T, cm, Q) { const X = S.X, C = S.C, F = FXM(), GP = Q && F ? F.GP : null, t = A.t, big = T * C.r * 3; if (t < 0) return;
    const line = (x0, y0, x1, y1, w, col, a) => { c.strokeStyle = hexA(col, a); c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
    c.save(); c.lineCap = 'round';
    if (A.kind === 'claw') { const ca = Math.cos(A.a), sa = Math.sin(A.a), cn = Math.cos(A.na), sn = Math.sin(A.na);
      if (t > A.tell * 0.45 && t < A.tell) { const k = sstep(A.tell * 0.45, A.tell, t); visOf(A).ant = 1; for (const s of A.lanes) { const hl = Math.sqrt(Math.max(0, (C.r - 0.4) * (C.r - 0.4) - s * s)); if (hl < 0.5) continue; const cx = C.x + cn * s - ca * hl, cy = C.y + sn * s - sa * hl;
          const g = c.createLinearGradient(X.sx(cx), X.sy(cy), X.sx(cx + ca * hl * 2), X.sy(cy + sa * hl * 2)); g.addColorStop(0, `rgba(0,0,0,${0.45 * k})`); g.addColorStop(Math.min(1, 0.25 + 0.6 * k), `rgba(0,0,0,${0.25 * k})`); g.addColorStop(1, 'rgba(0,0,0,0)');
          c.strokeStyle = g; c.lineWidth = A.w * T * 0.9; c.beginPath(); c.moveTo(X.sx(cx), X.sy(cy)); c.lineTo(X.sx(cx + ca * hl * 2), X.sy(cy + sa * hl * 2)); c.stroke();
          if (F && !cm && Math.random() < 0.25) F.gather(cx + ca * 0.8, cy + sa * 0.8, 1, 2, '#FFD0D0', 0.4);
          if (GP) GP.gather(Q, X.sx(cx), X.sy(cy), A.w * T * (0.6 + 0.5 * k), '#BFFFF0', 0.8 * k, k, s, 1); } }
      const m0 = A.tell - 0.2; if (t >= m0 && t <= A.tell + 0.06) { const u = cl((t - m0) / 0.2); visOf(A).mot = 1; c.globalCompositeOperation = 'lighter';
        for (const s of A.lanes) { const hl = Math.sqrt(Math.max(0, (C.r - 0.4) * (C.r - 0.4) - s * s)); if (hl < 0.5) continue; for (const o2 of [-0.28, 0, 0.28]) { const ox = cn * (s + o2 * A.w), oy = sn * (s + o2 * A.w), q0 = -hl, q1 = -hl + 2 * hl * eout(u), tail = Math.max(q0, q1 - 4);
            if (GP) { const hx = X.sx(C.x + ox + ca * q1), hy = X.sy(C.y + oy + sa * q1); GP.slash(Q, X.sx(C.x + ox + ca * Math.max(q0, q1 - 5)), X.sy(C.y + oy + sa * Math.max(q0, q1 - 5)), hx, hy, Math.max(2, T * 0.24), '#BFFFF0', 1, 1, s + o2); GP.flare(Q, hx, hy, T * 0.9, '#BFFFF0', 0.8, 1, s * 3 + o2); continue; }
            line(X.sx(C.x + ox + ca * tail), X.sy(C.y + oy + sa * tail), X.sx(C.x + ox + ca * q1), X.sy(C.y + oy + sa * q1), Math.max(2, T * 0.16), '#F0FFFA', 0.85);
            if (F) F.glow(c, X.sx(C.x + ox + ca * q1), X.sy(C.y + oy + sa * q1), T * 0.7, '#BFFFF0', 0.8); } } } }
    else if (A.kind === 'judg') { for (const M of A.marks) { if (M.x == null || M.hit) continue; const x = X.sx(M.x), y = X.sy(M.y), k = sstep(M.lock, M.at - 0.15, t);
        if (k > 0) { visOf(M).ant = 1; c.fillStyle = `rgba(10,0,8,${0.35 * k})`; c.beginPath(); c.ellipse(x, y, M.r * T * (1.4 - 0.45 * k), M.r * T * (1.4 - 0.45 * k) * 0.9, 0, 0, TAU); c.fill(); if (F && !cm && Math.random() < 0.12) F.gather(M.x, M.y, 1, M.r * 1.6, '#FFB0C8', 0.45);
          if (GP) GP.gather(Q, x, y, M.r * T * (1.5 - 0.3 * k), '#FF9AC8', 0.35 + 0.5 * k, k, M.lock * 7, -1); }
        const m0 = M.at - 0.24; if (t >= m0 && GP && S.glDrawn) { visOf(M).mot = 1; const u = cl((t - m0) / 0.24); GP.flare(Q, x, y, M.r * T * (0.6 + 0.8 * u), '#FFD0E0', 0.5 + 0.5 * u, u, M.lock * 3); }   // (the GPU model's own tentacles strike the circle)
        else if (t >= m0) { const u = cl((t - m0) / 0.24), z = 6.5 * (1 - u) * (1 - u), top = y - (z + 4) * ZK * T, tip = y - z * ZK * T; visOf(M).mot = 1;
          const g = c.createLinearGradient(x, top, x, tip); g.addColorStop(0, 'rgba(90,40,60,0)'); g.addColorStop(1, 'rgba(150,80,110,.95)'); c.strokeStyle = g; c.lineWidth = M.r * T * 0.7; c.beginPath(); c.moveTo(x + T * 0.6, top); c.quadraticCurveTo(x - T * 0.4, (top + tip) / 2, x, tip); c.stroke();
          c.fillStyle = 'rgba(232,192,168,.7)'; for (let i = 1; i < 5; i++) { const w2 = i / 5; c.beginPath(); c.arc(x + T * 0.6 * (1 - w2) * (1 - w2) - T * 0.4 * 2 * w2 * (1 - w2) + T * 0.12, lerp(top, tip, w2), T * 0.09, 0, TAU); c.fill(); } } } }
    else if (A.kind === 'tide') { if (t > A.tell * 0.35) visOf(A).ant = 1; if (t >= A.tell) visOf(A).mot = 1;
      if (GP) { // (R13 CTG) the wall of water: its body and its breaking crest, in pieces either side of the gap, rising at the far rim, then travelling
        const pre = t < A.tell, u = cl(t / A.tell), wf = pre ? A.u0 : A.front, wb = pre ? A.u0 - A.th * u : A.front - A.th, qm = (wf + wb) / 2, hw = Math.max(0.12, (wf - wb) / 2) + 0.15, ca = Math.cos(A.a), sa = Math.sin(A.a), mx = -sa, my = ca, hl = chordAt(qm, C.r + 0.2);
        if (hl > 0.3) { const pcs = [[-hl, A.gs - A.gw / 2], [A.gs + A.gw / 2, hl]], al = pre ? 0.25 + 0.75 * u : 1;
          for (const [v0, v1] of pcs) { if (v1 - v0 < 0.2) continue; const P0 = [C.x + ca * qm + mx * v1, C.y + sa * qm + my * v1], P1 = [C.x + ca * qm + mx * v0, C.y + sa * qm + my * v0];
            GP.water(Q, X.sx(P0[0]), X.sy(P0[1]), X.sx(P1[0]), X.sy(P1[1]), hw * T, al, v0 + A.gs);
            { const hF = chordAt(wf, C.r + 0.2), f0 = Math.max(v0, -hF), f1 = Math.min(v1, hF); if (f1 - f0 > 0.2) { const F0 = [C.x + ca * wf + mx * f1, C.y + sa * wf + my * f1], F1 = [C.x + ca * wf + mx * f0, C.y + sa * wf + my * f0]; GP.waterFace(Q, X.sx(F0[0]), X.sy(F0[1]), X.sx(F1[0]), X.sy(F1[1]), (pre ? u : 1) * 1.4 * ZK * T, 0.9 * al, v0 + 3.3); } }
            if (!lowFx() && !pre) GP.shock(Q, X.sx((P0[0] + P1[0]) / 2 + ca * hw), X.sy((P0[1] + P1[1]) / 2 + sa * hw), (v1 - v0) * T * 0.5, '#E8FFF8', 0.35, T * 0.3, v0, 1, A.a, 0.5); } }
        if (!pre && !cm) { const gq = [C.x + ca * A.front + mx * A.gs, C.y + sa * A.front + my * A.gs]; GP.flare(Q, X.sx(gq[0] + mx * A.gw / 2), X.sy(gq[1] + my * A.gw / 2), T * 0.9, '#BFFFF0', 0.5, 0.7, 1.1); GP.flare(Q, X.sx(gq[0] - mx * A.gw / 2), X.sy(gq[1] - my * A.gw / 2), T * 0.9, '#BFFFF0', 0.5, 0.7, 2.1); } }
      if (t > A.tell * 0.35 && t < A.tell && F && !cm && Math.random() < 0.3) { const q = A.u0 + 0.6, v = (Math.random() * 2 - 1) * 6, x = C.x + Math.cos(A.a) * q + Math.cos(A.na) * v, y = C.y + Math.sin(A.a) * q + Math.sin(A.na) * v; F.debris(x, y, 1, { dir: A.a, spread: 0.6, sp: 1, vz: 5, col: '#E8FFF8', s: 0.1 }); } }
    else if (A.kind === 'call') { const fx = X.sx(A.fx0), fy = X.sy(A.fy0);
      if (t < A.t1) { if (t > A.t1 * 0.4) { visOf(A); A.vis1 = A.vis1 || { ant: 0, mot: 0 }; A.vis1.ant = 1; if (F && !cm && Math.random() < 0.35) { const a = Math.random() * TAU; F.gather(A.fx0 + Math.cos(a) * A.ro, A.fy0 + Math.sin(a) * A.ro, 1, 2.6, '#9AFFEA', 0.5); } }
        if (GP && t > A.t1 * 0.4) { const k = sstep(A.t1 * 0.4, A.t1, t); GP.shock(Q, fx, fy, (C.r - 0.3) * T, '#8FF0E4', 0.25 + 0.5 * k, T * (0.5 + 1.0 * k), 3.3, 1); }
        if (GP && t > A.t1 - 0.26) { const u = cl((t - A.t1 + 0.26) / 0.26); (A.vis1 = A.vis1 || { ant: 0, mot: 0 }).mot = 1; GP.shock(Q, fx, fy, lerp(C.r + 0.6, A.ro, eout(u)) * T, '#E8FFF8', 1, T * 0.7, 1.3, 1); GP.shock(Q, fx, fy, lerp(C.r + 0.6, A.ro, eout(u)) * T, '#9AFFEA', 0.8, T * 0.25, 2.3, 0); }
        else if (t > A.t1 - 0.26) { const u = cl((t - A.t1 + 0.26) / 0.26); (A.vis1 = A.vis1 || { ant: 0, mot: 0 }).mot = 1; c.globalCompositeOperation = 'lighter'; c.strokeStyle = hexA('#BFFFF0', 0.85); c.lineWidth = Math.max(2, T * 0.3); c.beginPath(); c.arc(fx, fy, lerp(C.r + 0.6, A.ro, eout(u)) * T, 0, TAU); c.stroke(); } }
      else if (t < A.t2) { A.vis2 = A.vis2 || { ant: 0, mot: 0 }; A.vis2.ant = 1; const k = sstep(A.t1, A.t2, t); if (GP) GP.gather(Q, fx, fy, A.ri * T * (0.7 + 0.5 * k), '#5FE8D0', 0.5 + 0.5 * k, k, 2.7, 1); else if (F) F.glow(c, fx, fy, A.ri * T * (0.4 + 0.5 * k), '#9AFFEA', 0.25 + 0.4 * k);
        if (GP && t > A.t2 - 0.3) { const u = cl((t - A.t2 + 0.3) / 0.3); A.vis2.mot = 1; GP.shock(Q, fx, fy, Math.max(2, lerp(A.ri, 0.3, eout(u)) * T), '#E8FFF8', 1, T * 0.55, 4.3, 1); }
        else if (t > A.t2 - 0.3) { const u = cl((t - A.t2 + 0.3) / 0.3); A.vis2.mot = 1; c.globalCompositeOperation = 'lighter'; c.strokeStyle = hexA('#E8FFF8', 0.9); c.lineWidth = Math.max(2, T * 0.22); c.beginPath(); c.arc(fx, fy, Math.max(1, lerp(A.ri, 0.3, eout(u)) * T), 0, TAU); c.stroke(); } } }
    else if (A.kind === 'cross') { for (const Sx of A.strikes) { if (Sx.hit) continue; const x = X.sx(Sx.x), y = X.sy(Sx.y);
        if (t > Sx.at - 0.75 && t < Sx.at - 0.12) { visOf(Sx).ant = 1; const k = sstep(Sx.at - 0.75, Sx.at - 0.12, t); if (GP) GP.gather(Q, x, y, T * (1.2 + 1.6 * k), '#C890FF', 0.9, k, Sx.at * 5, 1); else if (F) F.glow(c, x, y, T * (0.8 + 1.2 * k), '#D8A8FF', 0.5); if (F && !cm && Math.random() < 0.3) F.gather(Sx.x, Sx.y, 1, 3, '#E8D8FF', 0.45); }
        if (t >= Sx.at - 0.14) { const u = cl((t - Sx.at + 0.14) / 0.14); visOf(Sx).mot = 1; c.globalCompositeOperation = 'lighter'; for (const a of Sx.as) for (const sg of [-1, 1]) { const L = C.r * 2 * T * eout(u); if (GP) { GP.beam(Q, x, y, x + Math.cos(a) * L * sg, y + Math.sin(a) * L * sg, A.w * T * 0.8, '#C890FF', 0.55 + 0.45 * u, a + sg); continue; } line(x, y, x + Math.cos(a) * L * sg, y + Math.sin(a) * L * sg, Math.max(2, A.w * T * 0.45), '#F4E8FF', 0.85); } } } }
    else if (A.kind === 'mosaic') { const nx = A.pulses.find(P => !P.hit); if (nx) { const fx = X.sx(C.x), fy = X.sy(C.y), k = sstep(nx.at - 0.6, nx.at - 0.12, t);
        if (k > 0 && GP) for (let ri = 0; ri < 3; ri++) { const r0 = A.rings[ri], r1 = Math.min(A.rings[ri + 1], C.r - 0.2), ns = A.sect[ri], rm = ri ? (r0 + r1) / 2 : r1 * 0.55; for (let s2 = 0; s2 < ns; s2++) { if ((ri + s2) % 2 !== nx.grp) continue; const am = A.rot + (s2 + 0.5) / ns * TAU, sz = Math.min(r1 - r0, rm * TAU / ns) * 0.55;
            GP.mark(Q, fx + Math.cos(am) * rm * T, fy + Math.sin(am) * rm * T, sz * T, '#9AF0FF', 0.6, k * 0.55, s2 + ri * 5, 0); } }
        if (k > 0) { visOf(nx).ant = 1; c.strokeStyle = hexA('#9AF0FF', 0.25 + 0.6 * k); c.lineWidth = Math.max(1, T * 0.06); c.globalCompositeOperation = 'lighter';
          for (let ri = 0; ri < 3; ri++) { const r0 = A.rings[ri], r1 = Math.min(A.rings[ri + 1], C.r - 0.2), ns = A.sect[ri]; for (let s = 0; s < ns; s++) { if ((ri + s) % 2 !== nx.grp) continue; const am = A.rot + (s + 0.5) / ns * TAU, j = (s * 7 + ri * 3) % 5 * 0.06;
            c.beginPath(); c.moveTo(fx + Math.cos(am) * (r0 + 0.3) * T, fy + Math.sin(am) * (r0 + 0.3) * T); c.lineTo(fx + Math.cos(am + j) * lerp(r0, r1, 0.5) * T, fy + Math.sin(am + j) * lerp(r0, r1, 0.5) * T); c.lineTo(fx + Math.cos(am - j) * (r1 - 0.3) * T, fy + Math.sin(am - j) * (r1 - 0.3) * T); c.stroke(); } } }
        if (t > nx.at - 0.16) { const u = cl((t - nx.at + 0.16) / 0.16); visOf(nx).mot = 1; c.globalCompositeOperation = 'source-over';
          for (let ri = 0; ri < 3; ri++) { const r0 = A.rings[ri], r1 = Math.min(A.rings[ri + 1], C.r - 0.2), ns = A.sect[ri]; for (let s = 0; s < ns; s++) { if ((ri + s) % 2 !== nx.grp) continue; const a0 = A.rot + s / ns * TAU, a1 = A.rot + (s + 1) / ns * TAU, lift = u * 0.5 * ZK * T;
            c.beginPath(); c.arc(fx, fy - lift, r1 * T, a0, a1); if (r0 > 0) c.arc(fx, fy - lift, r0 * T, a1, a0, true); else c.lineTo(fx, fy - lift); c.closePath(); c.fillStyle = `rgba(40,60,56,${0.55 * u})`; c.fill(); c.strokeStyle = hexA('#9AF0FF', 0.7 * u); c.lineWidth = Math.max(1, T * 0.06); c.stroke(); } } } } }
    c.restore(); void big; }

  /* ================= (R13 CT3) drawing the waves and the rays ================= */
  const DSEG = [];
  /* the floor: the drowned obelisks, the marks (decals, shockwaves) */
  function drawSpecGround(c, Q) { const F = FXM(); if (!F) return; F.drawGround(c, S.X, Q); if (!(ST0 && ST0.props === S.props)) F.drawProps(c, S.X, S.props, S.bt); }
  /* over everything: the telegraphs and traces, the beams, the orbs, the debris in the air */
  function drawSpecOver(c, Q) { const F = FXM(), X = S.X, T = X.Tz(), C = S.C, t = S.bt, cm = calm(), dn = S.drawn; for (const k in dn) dn[k] = 0; if (!F) return; if (Q) return drawSpecOverG(c, Q);
    const P = (x, y, z) => [X.sx(x), X.sy(y) - (z || 0) * ZK * T];
    const line = (a, b, w, col, al, dash) => { c.strokeStyle = hexA(col, al); c.lineWidth = w; if (dash) c.setLineDash(dash); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); if (dash) c.setLineDash([]); };
    c.save(); c.lineCap = 'round';
    /* ---- a wave's telegraph: its source, then each pattern's firing direction ---- */
    const W = S.orbW; if (W && W.t > -0.5) { const tt = W.t, ta = tt < W.tele + 0.5 ? (tt < W.tele ? 0.55 + 0.4 * (cm ? 1 : 0.5 + 0.5 * Math.sin(t * 12)) : 1 - (tt - W.tele) / 0.5) : 0, p = W.p;
      for (const s of W.src) { const q = P(s.x, s.y, s.z); c.save(); c.globalCompositeOperation = 'lighter'; F.glow(c, q[0], q[1], T * (0.9 + 0.8 * cl(tt / W.tele)), '#7FF6E6', 0.55); F.glow(c, q[0], q[1], T * 0.5, '#B07CFF', 0.7); c.restore();
        if (s.kind === 'vortex') { c.strokeStyle = hexA('#9AFFEA', 0.6); c.lineWidth = Math.max(1, T * 0.06); for (let i = 0; i < 3; i++) { const a0 = (cm ? 0 : t * 3) + i * TAU / 3; c.beginPath(); c.ellipse(X.sx(s.x), X.sy(s.y), T * 1.1, T * 0.8, 0, a0, a0 + 1.5); c.stroke(); } } }
      if (ta > 0.01) { dn.tele++; const s = W.src[0], S0 = [X.sx(s.x), X.sy(s.y)], warn = COL.warn, safe = COL.safe;
        const arrow = (x, y, a, L, col, al) => { const b = [x + Math.cos(a) * L, y + Math.sin(a) * L]; line([x, y], b, Math.max(2, T * 0.12), col, al); c.fillStyle = hexA(col, al); c.beginPath(); c.moveTo(b[0] + Math.cos(a) * T * 0.5, b[1] + Math.sin(a) * T * 0.5); c.lineTo(b[0] + Math.cos(a + 2.5) * T * 0.45, b[1] + Math.sin(a + 2.5) * T * 0.45); c.lineTo(b[0] + Math.cos(a - 2.5) * T * 0.45, b[1] + Math.sin(a - 2.5) * T * 0.45); c.closePath(); c.fill(); };
        if (W.pattern === 'spiral') { for (let j = 0; j < p.arms; j++) arrow(S0[0], S0[1], p.a0 + j * TAU / p.arms, T * 5.5, warn, 0.85 * ta);
          c.strokeStyle = hexA('#FFE0E8', 0.8 * ta); c.lineWidth = Math.max(2, T * 0.1); const r = T * 2.4, a0 = p.a0 + 0.4, a1 = a0 + Math.sign(p.omega) * 1.6; c.beginPath(); c.arc(S0[0], S0[1], r, Math.min(a0, a1), Math.max(a0, a1)); c.stroke(); arrow(S0[0] + Math.cos(a1) * r, S0[1] + Math.sin(a1) * r, a1 + Math.sign(p.omega) * PI / 2, T * 0.3, '#FFE0E8', 0.9 * ta); }
        else if (W.pattern === 'fan') { const da = p.spread / (p.per - 1); for (let j = 0; j < p.per; j++) { const a = p.aim - p.spread / 2 + j * da; line(S0, [S0[0] + Math.cos(a) * T * 7, S0[1] + Math.sin(a) * T * 7], Math.max(1.5, T * 0.08), warn, 0.7 * ta, [T * 0.35, T * 0.22]); } arrow(S0[0], S0[1], p.aim, T * 3, warn, 0.9 * ta); }
        else if (W.pattern === 'ring') { c.strokeStyle = hexA(warn, 0.75 * ta); c.lineWidth = Math.max(2, T * 0.1); c.setLineDash([T * 0.4, T * 0.25]); c.beginPath(); c.arc(S0[0], S0[1], T * 2.6, 0, TAU); c.stroke(); c.setLineDash([]);
          for (let i = 0; i < Math.min(2, p.gaps.length); i++) { const g = p.gaps[i], hw = (p.gapN + 1) / 2 / p.per * TAU; c.fillStyle = hexA(safe, (0.35 - i * 0.15) * ta); c.beginPath(); c.moveTo(S0[0], S0[1]); c.arc(S0[0], S0[1], T * 8, g - hw, g + hw); c.closePath(); c.fill(); arrow(S0[0], S0[1], g, T * (4 + i), safe, (0.9 - i * 0.3) * ta); } }
        else { for (let i = 0; i < Math.min(3, p.gaps.length); i++) { const wv = p.gaps[i], s2 = W.src[wv.s], a = wv.a, nx = -Math.sin(a), ny = Math.cos(a), half = (p.per - 1) / 2 * p.spacing + 0.4, L = (C.r * 2 + 1.2);
            for (const sg of [-1, 1]) { const ox = nx * (wv.off + sg * half), oy = ny * (wv.off + sg * half); line(P(s2.x + ox, s2.y + oy), P(s2.x + ox + Math.cos(a) * L, s2.y + oy + Math.sin(a) * L), Math.max(1.5, T * 0.08), warn, (0.75 - i * 0.2) * ta, [T * 0.4, T * 0.25]); }
            const gq = (wv.gap + 0.5 - (p.per - 1) / 2) * p.spacing + wv.off; line(P(s2.x + nx * gq, s2.y + ny * gq), P(s2.x + nx * gq + Math.cos(a) * L, s2.y + ny * gq + Math.sin(a) * L), Math.max(2, T * 0.5), safe, (0.4 - i * 0.1) * ta); } } } }
    /* ---- a ray: gathering, the traced paths, then the beams ---- */
    const L = S.las; if (L) { const tf = L.t - L.gather - L.trace, st2 = L.stage;
      for (const s of L.src.length > 14 ? L.src.filter((q, i) => i % 2 === 0) : L.src) { const k = st2 === 'gather' ? L.t / L.gather : st2 === 'trace' ? 1 : st2 === 'fire' ? 1 : 1 - (L.t - L.gather - L.trace - L.fire) / L.fade; if (k <= 0.01) continue; const q = P(s.x, s.y, s.z);
        c.save(); c.globalCompositeOperation = 'lighter'; F.glow(c, q[0], q[1], T * (0.5 + 0.9 * k), '#FF8AD8', 0.4 + 0.4 * k); F.glow(c, q[0], q[1], T * 0.3 * (0.5 + k), '#FFFFFF', 0.6 * k); c.restore(); }
      // the traces: the paths the beams will take (the next volley's while one fires; the sweep's wedge and its safe heart)
      const traceA = st2 === 'trace' ? 0.6 + 0.35 * (cm ? 1 : 0.5 + 0.5 * Math.sin(t * 16)) : st2 === 'gather' ? 0.35 * L.t / L.gather : 0;
      if (L.kind === 'sweep') { const S0 = L.src[0], q0 = P(S0.x, S0.y), p = L.p;
        if (traceA > 0.01) { dn.trace++; for (const B of L.beams) { const a1 = B.a1, a0 = B.a0; c.fillStyle = hexA(COL.warn, 0.12 * traceA); c.beginPath(); c.moveTo(q0[0], q0[1]); c.arc(q0[0], q0[1], B.len * T, Math.min(a0, a1), Math.max(a0, a1)); c.closePath(); c.fill(); line(q0, [q0[0] + Math.cos(a1) * B.len * T, q0[1] + Math.sin(a1) * B.len * T], Math.max(1.5, T * 0.08), COL.warn, traceA, [T * 0.45, T * 0.25]); }
          c.fillStyle = hexA(COL.safe, 0.22 * traceA); c.beginPath(); c.moveTo(q0[0], q0[1]); c.arc(q0[0], q0[1], 40 * T, p.wedge - p.half + 0.03, p.wedge + p.half - 0.03); c.closePath(); c.fill(); } }
      else if (L.kind === 'volley') { for (const v of L.volleys) { const pre = st2 === 'trace' && v === L.volleys[0] ? traceA : st2 === 'fire' && tf < v.t0 && tf > v.t0 - 0.75 ? 0.6 + 0.35 * (cm ? 1 : 0.5 + 0.5 * Math.sin(t * 16)) : st2 === 'gather' && v === L.volleys[0] ? traceA : 0;
          if (pre > 0.01) { dn.trace++; for (const l of v.lines) line(P(l[0], l[1]), P(l[2], l[3]), Math.max(1.5, L.w * T * 0.35), COL.warn, pre, [T * 0.45, T * 0.25]); } } }
      else if (traceA > 0.01) { dn.trace++; L.segs(0, DSEG); for (const G of DSEG) line(P(G.x0, G.y0), P(G.x1, G.y1), Math.max(1.5, L.w * T * 0.35), COL.warn, traceA, [T * 0.45, T * 0.25]);
        for (let i = 0; i + 1 < DSEG.length; i += 2) { const g1 = DSEG[i], g2 = DSEG[i + 1]; line(P(g1.x1, g1.y1), P(g2.x0, g2.y0), Math.max(2, L.w * T * 0.6), COL.safe, 0.8 * traceA); } }
      // the beams: live only while firing (an outer bloom, the beam, a white-hot core), their landing light
      if (st2 === 'fire' || st2 === 'fade') { const al = st2 === 'fire' ? 1 : 1 - (L.t - L.gather - L.trace - L.fire) / L.fade; L.segs(Math.min(tf, L.fire), DSEG); if (st2 === 'fade' && L.kind === 'volley') DSEG.length = 0;
        c.save(); c.globalCompositeOperation = 'lighter'; const fl = cm ? 1 : 0.85 + 0.15 * Math.sin(t * 40);
        for (const G of DSEG) { const c2 = clipC(G, C.r + 3.0) || [G.x0, G.y0, G.x1, G.y1], a = P(c2[0], c2[1], 0.15), b = P(c2[2], c2[3], 0.15), w = G.w * T; dn.beam++;
          if (!lowFx()) line(a, b, w * 2.6, '#B04AFF', 0.18 * al); line(a, b, w * 1.15, '#FF6AD0', 0.55 * al * fl); line(a, b, w * 0.42, '#FFF4FC', 0.95 * al);
          F.glow(c, b[0], b[1], T * 1.1, '#FFB0E8', 0.6 * al); }
        if (L.kind === 'sweep') { const S0 = L.src[0], e = P(S0.x, S0.y, S0.z); for (const G of DSEG) { const c2 = clipC(G, C.r + 0.2); if (!c2) continue; const b = P(c2[0], c2[1], 0.15); line(e, b, L.w * T * 0.9, '#FF6AD0', 0.5 * al); line(e, b, L.w * T * 0.3, '#FFFFFF', 0.85 * al); } F.glow(c, e[0], e[1], T * 1.6, '#FFFFFF', 0.6 * al); }
        c.restore(); } }
    /* ---- the orbs: a shadow on the floor, the halo (added), the dark heart ---- */
    if (W && W.t > 0) { const core = F.orbCore(), r = FXM().FAIR.orbR * T * 1.9, tt = W.t, src = W.src;
      c.save(); c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(0,0,0,.28)'; for (const q of W.orbs) { if (q.dead || tt < q.tl) continue; F.orbAt(q, tt, OQ); c.beginPath(); c.ellipse(X.sx(OQ[0]), X.sy(OQ[1]), r * 0.45, r * 0.18, 0, 0, TAU); c.fill(); } c.restore();
      c.save(); c.globalCompositeOperation = 'lighter'; for (const q of W.orbs) { if (q.dead || tt < q.tl) continue; F.orbAt(q, tt, OQ); const z = lerp(src.length === 1 && src[0].kind === 'chest' ? src[0].z : 0.9, 0.9, cl((tt - q.tl) / 0.4)); F.glow(c, X.sx(OQ[0]), X.sy(OQ[1]) - z * ZK * T, r * 1.5, '#5FE8D0', 0.5); } c.restore();
      if (core) { c.save(); for (const q of W.orbs) { if (q.dead || tt < q.tl) continue; F.orbAt(q, tt, OQ); const z = lerp(src.length === 1 && src[0].kind === 'chest' ? src[0].z : 0.9, 0.9, cl((tt - q.tl) / 0.4)); c.drawImage(core, X.sx(OQ[0]) - r * 0.6, X.sy(OQ[1]) - z * ZK * T - r * 0.6, r * 1.2, r * 1.2); dn.orb++; } c.restore(); } }
    c.restore();
    F.drawAir(c, X); }
  /* (R13 CTG) the waves and the rays on the GPU (the same numbers as the 2D pictures above): each source a swirling core of abyssal teal
     drawing motes in; a wave's firing directions as soft light paths (the safe gaps' wedges, the spiral's turn and the ring's circle stay
     crisp 2D lines); a ray's paths traced as thin scanning lines drawn out from the source, then the live beams (white-hot core, violet
     sheath, turbulent teal edge, energy flowing out along them, a heat shimmer), a flare where each meets the floor or the rim; the sweep's
     beams coming down from his eyes; each orb a dark heart in a ring of teal fire with an inner swirl and trailing wisps */
  function drawSpecOverG(c, Q) { const F = FXM(), GP = F.GP, X = S.X, T = X.Tz(), C = S.C, t = S.bt, cm = calm(), dn = S.drawn, lf = lowFx();
    const P = (x, y, z) => [X.sx(x), X.sy(y) - (z || 0) * ZK * T];
    const line = (a, b, w, col, al, dash) => { c.strokeStyle = hexA(col, al); c.lineWidth = w; if (dash) c.setLineDash(dash); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); if (dash) c.setLineDash([]); };
    const PW = 0.32, BEAM = '#C060FF', FLR = '#FF9AE8';
    c.save(); c.lineCap = 'round';
    /* ---- a wave's telegraph ---- */
    const W = S.orbW; if (W && W.t > -0.5) { const tt = W.t, ta = tt < W.tele + 0.5 ? (tt < W.tele ? 0.7 + 0.3 * (cm ? 1 : 0.5 + 0.5 * Math.sin(t * 12)) : 1 - (tt - W.tele) / 0.5) : 0, p = W.p;
      let i0 = 0; for (const s of W.src) { const q = P(s.x, s.y, s.z), k = cl(tt / W.tele), fade = tt < W.tele ? 1 : Math.max(0.35, 1 - (tt - W.tele) * 0.5); GP.gather(Q, q[0], q[1], T * (1.3 + 0.9 * k), '#5FE8D0', fade, 0.25 + 0.75 * k, 1.7 + i0, 1); GP.flare(Q, q[0], q[1], T * 0.8, '#B07CFF', 0.5 * fade, k, i0++);
        if (s.kind === 'vortex') { const fq = P(s.x, s.y); GP.gather(Q, fq[0], fq[1], T * 2.2, '#7FF6E6', 0.55 * fade, 0.3 + 0.4 * k, 4.1, -1); } }
      if (ta > 0.01) { dn.tele++; const s = W.src[0], S0 = [X.sx(s.x), X.sy(s.y)], warn = COL.warn, safe = COL.safe, to = (a, L) => [S0[0] + Math.cos(a) * L, S0[1] + Math.sin(a) * L];
        if (W.pattern === 'spiral') { for (let j = 0; j < p.arms; j++) { const a = p.a0 + j * TAU / p.arms, e = to(a, T * 5.8); GP.path(Q, S0[0], S0[1], e[0], e[1], T * PW, warn, ta, j * 1.3); }
          c.strokeStyle = hexA('#FFE0E8', 0.85 * ta); c.lineWidth = Math.max(2, T * 0.1); const r = T * 2.4, a0 = p.a0 + 0.4, a1 = a0 + Math.sign(p.omega) * 1.6; c.beginPath(); c.arc(S0[0], S0[1], r, Math.min(a0, a1), Math.max(a0, a1)); c.stroke();
          const ah = [S0[0] + Math.cos(a1) * r, S0[1] + Math.sin(a1) * r], ad = a1 + Math.sign(p.omega) * PI / 2; c.fillStyle = hexA('#FFE0E8', 0.9 * ta); c.beginPath(); c.moveTo(ah[0] + Math.cos(ad) * T * 0.4, ah[1] + Math.sin(ad) * T * 0.4); c.lineTo(ah[0] + Math.cos(ad + 2.5) * T * 0.35, ah[1] + Math.sin(ad + 2.5) * T * 0.35); c.lineTo(ah[0] + Math.cos(ad - 2.5) * T * 0.35, ah[1] + Math.sin(ad - 2.5) * T * 0.35); c.closePath(); c.fill(); }
        else if (W.pattern === 'fan') { const da = p.spread / (p.per - 1); for (let j = 0; j < p.per; j++) { const a = p.aim - p.spread / 2 + j * da, e = to(a, T * 7); GP.path(Q, S0[0], S0[1], e[0], e[1], T * 0.18, warn, 0.8 * ta, j); } const e = to(p.aim, T * 3.4); GP.path(Q, S0[0], S0[1], e[0], e[1], T * 0.42, warn, ta, 9.1); }
        else if (W.pattern === 'ring') { c.strokeStyle = hexA(warn, 0.75 * ta); c.lineWidth = Math.max(2, T * 0.1); c.setLineDash([T * 0.4, T * 0.25]); c.beginPath(); c.arc(S0[0], S0[1], T * 2.6, 0, TAU); c.stroke(); c.setLineDash([]); GP.shock(Q, S0[0], S0[1], T * 2.6, warn, 0.6 * ta, T * 0.3, 1.9, 0);
          for (let i = 0; i < Math.min(2, p.gaps.length); i++) { const g = p.gaps[i], hw = (p.gapN + 1) / 2 / p.per * TAU; c.fillStyle = hexA(safe, (0.3 - i * 0.12) * ta); c.beginPath(); c.moveTo(S0[0], S0[1]); c.arc(S0[0], S0[1], T * 8, g - hw, g + hw); c.closePath(); c.fill(); const e = to(g, T * (4 + i)); GP.path(Q, S0[0], S0[1], e[0], e[1], T * 0.45, safe, (0.95 - i * 0.3) * ta, i * 2.3); } }
        else { for (let i = 0; i < Math.min(3, p.gaps.length); i++) { const wv = p.gaps[i], s2 = W.src[wv.s], a = wv.a, nx = -Math.sin(a), ny = Math.cos(a), half = (p.per - 1) / 2 * p.spacing + 0.4, L = (C.r * 2 + 1.2);
            for (const sg of [-1, 1]) { const ox = nx * (wv.off + sg * half), oy = ny * (wv.off + sg * half), A0 = P(s2.x + ox, s2.y + oy), B0 = P(s2.x + ox + Math.cos(a) * L, s2.y + oy + Math.sin(a) * L); GP.path(Q, A0[0], A0[1], B0[0], B0[1], T * 0.2, warn, (0.85 - i * 0.2) * ta, i * 3 + sg); }
            const gq = (wv.gap + 0.5 - (p.per - 1) / 2) * p.spacing + wv.off, A1 = P(s2.x + nx * gq, s2.y + ny * gq), B1 = P(s2.x + nx * gq + Math.cos(a) * L, s2.y + ny * gq + Math.sin(a) * L); GP.path(Q, A1[0], A1[1], B1[0], B1[1], T * 0.5, safe, (0.8 - i * 0.2) * ta, i * 3.7); } } } }
    /* ---- a ray: gathering, the traced paths, then the beams ---- */
    const L = S.las; if (L) { const tf = L.t - L.gather - L.trace, st2 = L.stage, srcs = L.src.length > 14 ? L.src.filter((q, i) => i % 2 === 0) : L.src;
      let si = 0; for (const s of srcs) { const k = st2 === 'gather' ? L.t / L.gather : st2 === 'trace' || st2 === 'fire' ? 1 : 1 - (L.t - L.gather - L.trace - L.fire) / L.fade; si++; if (k <= 0.01) continue; const q = P(s.x, s.y, s.z), big = s.kind === 'eyes' || s.kind === 'centre';
        GP.gather(Q, q[0], q[1], T * (big ? 2.2 : 1.0) * (0.6 + 0.5 * k), '#5FE8D0', st2 === 'fade' ? 0.6 * k : st2 === 'fire' ? 0.6 : 1, Math.min(1, k * 1.1), si * 0.7, si % 2 ? 1 : -1); GP.flare(Q, q[0], q[1], T * (big ? 1.3 : 0.55) * (0.4 + 0.6 * k), FLR, 0.7 * k, k, si); }
      const traceA = st2 === 'trace' ? 0.75 + 0.25 * (cm ? 1 : 0.5 + 0.5 * Math.sin(t * 16)) : st2 === 'gather' ? 0.45 * L.t / L.gather : 0, pr = st2 === 'trace' ? cl((L.t - L.gather) / (L.trace * 0.55)) : st2 === 'gather' ? 0.2 * L.t / L.gather : 1;
      if (L.kind === 'sweep') { const S0 = L.src[0], q0 = P(S0.x, S0.y), p = L.p;
        if (traceA > 0.01) { dn.trace++; for (const B of L.beams) { const a1 = B.a1, a0 = B.a0; c.fillStyle = hexA(COL.warn, 0.1 * traceA); c.beginPath(); c.moveTo(q0[0], q0[1]); c.arc(q0[0], q0[1], B.len * T, Math.min(a0, a1), Math.max(a0, a1)); c.closePath(); c.fill();
            const c2 = clipC({ x0: S0.x, y0: S0.y, x1: S0.x + Math.cos(a1) * B.len, y1: S0.y + Math.sin(a1) * B.len }, C.r + 0.4), e = c2 ? P(c2[2], c2[3]) : P(S0.x + Math.cos(a1) * 6, S0.y + Math.sin(a1) * 6); GP.trace(Q, q0[0], q0[1], e[0], e[1], L.w * T, COL.warn, traceA, pr, a1); }
          c.fillStyle = hexA(COL.safe, 0.22 * traceA); c.beginPath(); c.moveTo(q0[0], q0[1]); c.arc(q0[0], q0[1], 40 * T, p.wedge - p.half + 0.03, p.wedge + p.half - 0.03); c.closePath(); c.fill(); } }
      else if (L.kind === 'volley') { let vi = 0; for (const v of L.volleys) { vi++; const nextOn = st2 === 'fire' && tf < v.t0 && tf > v.t0 - 0.75, pre = st2 === 'trace' && v === L.volleys[0] ? traceA : nextOn ? 0.75 + 0.25 * (cm ? 1 : 0.5 + 0.5 * Math.sin(t * 16)) : st2 === 'gather' && v === L.volleys[0] ? traceA : 0, vp = nextOn ? cl((tf - v.t0 + 0.75) / 0.4) : pr;
          if (pre > 0.01) { dn.trace++; let li = 0; for (const l of v.lines) { const a = P(l[0], l[1]), b = P(l[2], l[3]); GP.trace(Q, a[0], a[1], b[0], b[1], L.w * T, COL.warn, pre, vp, vi * 3 + li++); } } } }
      else if (traceA > 0.01) { dn.trace++; L.segs(0, DSEG); let gi = 0; for (const G of DSEG) { const a = P(G.x0, G.y0), b = P(G.x1, G.y1); GP.trace(Q, a[0], a[1], b[0], b[1], L.w * T, COL.warn, traceA, pr, gi++); }
        for (let i = 0; i + 1 < DSEG.length; i += 2) { const g1 = DSEG[i], g2 = DSEG[i + 1], a = P(g1.x1, g1.y1), b = P(g2.x0, g2.y0); GP.path(Q, a[0], a[1], b[0], b[1], Math.max(3, L.w * T * 0.45), COL.safe, Math.min(1, traceA * 1.5), i * 0.9); } }
      // the beams: live only while firing (the GPU's death ray), a flare where each meets the floor's edge or a gap
      if (st2 === 'fire' || st2 === 'fade') { const al = st2 === 'fire' ? Math.min(1, 0.55 + tf / 0.12) : 1 - (L.t - L.gather - L.trace - L.fire) / L.fade; L.segs(Math.min(tf, L.fire), DSEG); if (st2 === 'fade' && L.kind === 'volley') DSEG.length = 0;
        let bi = 0; for (const G of DSEG) { const c2 = clipC(G, C.r + 3.0) || [G.x0, G.y0, G.x1, G.y1], a = P(c2[0], c2[1], 0.15), b = P(c2[2], c2[3], 0.15); dn.beam++; bi++;
          GP.beam(Q, a[0], a[1], b[0], b[1], G.w * T, BEAM, al, bi * 1.7 + (G.line ? G.line.off : 0));
          const e2 = clipC(G, C.r); if (e2 && !lf) { for (const k of [0, 1]) { const q = P(e2[k * 2], e2[k * 2 + 1], 0.1); GP.flare(Q, q[0], q[1], T * 0.7, FLR, 0.8 * al, al, bi * 2 + k, 0.75); } } else if (e2) { const q = P(e2[2], e2[3], 0.1); GP.flare(Q, q[0], q[1], T * 0.7, FLR, 0.8 * al, al, bi, 0.75); } }
        if (L.kind === 'grid' && st2 === 'fire') for (let i = 0; i + 1 < DSEG.length; i += 2) { const g1 = DSEG[i], g2 = DSEG[i + 1], a = P(g1.x1, g1.y1), b = P(g2.x0, g2.y0); GP.path(Q, a[0], a[1], b[0], b[1], Math.max(3, L.w * T * 0.3), COL.safe, 0.85, i * 0.9); }   // (the moving gaps marked safe while the beams burn)
        if (L.kind === 'sweep') { const S0 = L.src[0], e = P(S0.x, S0.y, S0.z); let k2 = 0; for (const G of DSEG) { const c2 = clipC(G, C.r + 0.2); if (!c2) continue; const b = P(c2[0], c2[1], 0.15); GP.beam(Q, e[0], e[1], b[0], b[1], L.w * T * 0.85, BEAM, al, 9 + k2++); GP.flare(Q, b[0], b[1], T * 1.5, FLR, al, al, 4 + k2); }
          GP.flare(Q, e[0], e[1], T * 1.2, '#FFFFFF', 0.8 * al, 1, 3.3); GP.gather(Q, e[0], e[1], T * 1.6, '#5FE8D0', 0.7 * al, 1, 2.9, 1); } } }
    /* ---- the orbs: a shadow on the floor, trailing wisps, the dark heart in its ring of teal fire ---- */
    if (W && W.t > 0) { const ro = F.FAIR.orbR * T * 1.15, tt = W.t, src = W.src, chest = src.length === 1 && src[0].kind === 'chest'; let oi = 0;
      for (const q of W.orbs) { oi++; if (q.dead || tt < q.tl) continue; F.orbAt(q, tt, OQ); const z = lerp(chest ? src[0].z : 0.9, 0.9, cl((tt - q.tl) / 0.4)), x = X.sx(OQ[0]), yf = X.sy(OQ[1]), y = yf - z * ZK * T, v = Math.hypot(q.vx, q.vy) || 1, tl = Math.min(1.5, (tt - q.tl) * v);
        GP.char(Q, x, yf, ro * 0.9, 0.28, oi, 0.4); if (!lf && tl > 0.1) GP.wisp(Q, x, y, x - q.vx / v * tl * T, y - q.vy / v * tl * T, ro * 1.25, '#5FE8D0', 1, oi * 0.37);
        GP.orb(Q, x, y, ro, '#7FF6E6', 1, oi * 0.37, oi % 2 ? 1 : -1); dn.orb++; } }
    c.restore();
    F.drawAir(c, X, Q); }
  /* over everything: the warnings' outlines again where his body may hide them, the pet's ring, the big countdowns, the voices' layer,
     the ending's scene */
  function drawOver(c) { const X = S.X, T = X.Tz(), W = X.W(), Hh = X.H(), me = S.me, t = S.bt;
    if (S.voices && !S.voices.done && S.voices.ext) { const V = VO(); if (V && V.drawOver) { try { V.drawOver(c); } catch (e) {} } }
    if (S.form >= 2 && S.mode === 'fight' && !me.dead) { c.save(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(X.sx(me.x), X.sy(me.y), T * 0.62, T * 0.3, 0, 0, TAU); c.stroke(); c.restore(); }
    if (S.form >= 2) for (const A of S.acts) if (A.t >= 0) outline(c, A, T);
    { const c0 = nowMs(), F = FXM(), FG = F && F.gfx ? F.gfx() : null; let Q = null; if (FG) { try { Q = FG.begin(c, null); } catch (e) { Q = null; } }   // (R13 CTG) one GPU pass over the actors
      try { safeDraw(c, cc => drawSpecOver(cc, Q)); } finally { if (Q) { try { FG.flush(c); } catch (e) { /* (dropped this frame) */ } } } costAdd('draw', nowMs() - c0); }
    // the big countdowns (DOOM, Drowned World, End of Time) at the top of the play area
    const big = (title, sub, sec, col, k) => { const y = 108, K = hudClear(W / 2 - 120, y - 12, 240, 80); c.save(); c.translate(K.dx, K.dy);   /* v621 FH: clear of the objectives panel (12b) */ c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 15px ${fam()}`; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.75)'; c.lineJoin = 'round'; c.strokeText(title, W / 2, y); c.fillStyle = col; c.fillText(title, W / 2, y);
      c.font = `900 30px ${fam()}`; const s2 = sec; c.strokeText(s2, W / 2, y + 26); c.fillStyle = '#FFFFFF'; c.fillText(s2, W / 2, y + 26);
      if (sub) { c.font = `800 10px ${fam()}`; c.lineWidth = 3; c.strokeText(sub, W / 2, y + 50); c.fillStyle = 'rgba(255,255,255,.92)'; c.fillText(sub, W / 2, y + 50); }
      const bw = Math.min(220, W * 0.55); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(W / 2 - bw / 2, y + 60, bw, 5); c.fillStyle = col; c.fillRect(W / 2 - bw / 2, y + 60, bw * cl(k), 5); c.restore(); };
    if (S.doom && !S.doom.done) big('DOOM', DOOM_TEXT, S.doom.left.toFixed(1), COL.doom, S.doom.left / TUNE.doom);
    else if (S.dw && !S.dw.done) big(S.dw.on ? 'DROWNED WORLD' : 'THE THRALLS RISE', `Souls ${S.dw.souls} / ${TUNE.souls}`, S.dw.on ? S.dw.left.toFixed(1) : `${S.dw.made}/${TUNE.minions}`, COL.soul, S.dw.on ? S.dw.left / TUNE.cast : S.dw.made / TUNE.minions);
    else if (S.eot && !S.eot.done) big(EOT_TEXT, `${bars()} bars left`, S.eot.left.toFixed(1), '#FFE2A0', S.eot.left / TUNE.eot);
    else if (S.stag) big('STAGGERED', 'Strike now', S.stag.left.toFixed(1), COL.goldHi, S.stag.left / TUNE.stagger);
    if (S.mode === 'scene') drawScene(c, W, Hh, T);
    void t; }
  function outline(c, A, T) { const X = S.X, C = S.C, Xc = X.sx(C.x), Yc = X.sy(C.y), big = T * C.r * 3; c.save(); clipArena(c, Xc, Yc, C.r * T); c.strokeStyle = hexA(COL.warn, 0.7); c.lineWidth = 1.5; c.setLineDash([6, 5]);
    const line2 = (cx, cy, a, w) => { c.save(); c.translate(cx, cy); c.rotate(a); c.beginPath(); c.moveTo(-big, -w * T / 2); c.lineTo(big, -w * T / 2); c.moveTo(-big, w * T / 2); c.lineTo(big, w * T / 2); c.stroke(); c.restore(); };
    if (A.kind === 'claw' && A.t <= A.tell) for (const s of A.lanes) line2(Xc + Math.cos(A.na) * s * T, Yc + Math.sin(A.na) * s * T, A.a, A.w);
    else if (A.kind === 'judg') { for (const M of A.marks) if (M.x != null && !M.hit) { c.beginPath(); c.arc(X.sx(M.x), X.sy(M.y), M.r * T, 0, TAU); c.stroke(); } }
    else if (A.kind === 'call') { c.beginPath(); c.arc(X.sx(A.fx0), X.sy(A.fy0), (A.t < A.t1 ? A.ro : A.ri) * T, 0, TAU); c.stroke(); }
    else if (A.kind === 'cross') { const Sx = A.strikes.find(q => !q.hit); if (Sx) for (const a of Sx.as) line2(X.sx(Sx.x), X.sy(Sx.y), a, A.w); }
    else if (A.kind === 'tide') { c.strokeStyle = hexA(COL.safe, 0.8); line2(Xc + Math.cos(A.na) * A.gs * T, Yc + Math.sin(A.na) * A.gs * T, A.a, A.gw); }
    c.setLineDash([]); c.restore(); }
  /* the ending's scene over the arena: rain falling down, wind moving away from the pet, the two fairies, the hanging city sinking out
     of the sky, the twelve seal lines reconnecting over Gaia, the ordinary die at the pet's feet */
  function drawScene(c, W, Hh, T) { const X = S.X, t = S.sceneT, me = S.me, Sc = S.scene, cm = calm(), px = X.sx(me.x), py = X.sy(me.y);
    c.save(); c.fillStyle = `rgba(2,10,14,${0.35 * sstep(0, 0.8, t) * (1 - sstep(SCN.end - 0.6, SCN.end, t))})`; c.fillRect(0, 0, W, Hh); c.restore();
    // the three doorways (seen beneath the rim all fight) turn upright together, each a window onto the place cleared
    const da = sstep(SCN.doors, SCN.doors + 0.5, t) * (1 - sstep(SCN.city + 0.2, SCN.city + 0.9, t)), R13x = R13R(); if (da > 0 && R13x && R13x.drawDoor) { const up = eio(cl((t - SCN.doors) / 2.0)), dT = Math.min(34, W / 13);
      ['fear', 'love', 'sad'].forEach((id, i) => { const x = W * (0.2 + i * 0.3), y = Hh * 0.6; c.save(); c.globalAlpha = da; c.translate(x, y - dT * 2.1); c.rotate(PI * (1 - up)); c.translate(-x, -(y - dT * 2.1)); R13x.drawDoor(c, x, y, dT, id, 'done', t); c.restore(); }); }
    // the rain, falling down at last
    const ra = sstep(SCN.rain - 0.4, SCN.rain + 0.8, t); if (ra > 0) { c.save(); c.strokeStyle = `rgba(200,230,255,${0.45 * ra})`; c.lineWidth = 1.2; const n = cm ? 40 : 110; for (let i = 0; i < n; i++) { const x = ((i * 97.3) % W), y = (((i * 61.7) + t * (cm ? 120 : 520)) % (Hh + 40)) - 20; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 2, y + 14); c.stroke(); } c.restore(); }
    // the wind moving away from the pet
    if (ra > 0 && !cm) { c.save(); c.strokeStyle = `rgba(220,255,250,${0.3 * ra})`; c.lineWidth = 1.5; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = ((t * 90 + i * 37) % 260) + 30; c.beginPath(); c.moveTo(px + Math.cos(a) * r, py + Math.sin(a) * r * 0.6); c.lineTo(px + Math.cos(a) * (r + 22), py + Math.sin(a) * (r + 22) * 0.6); c.stroke(); } c.restore(); }
    // the two fairies singing together, circling over the pet
    const fa = sstep(SCN.fairy - 0.5, SCN.fairy + 0.5, t); if (fa > 0) for (const s of [0, PI]) { const a = (cm ? 0 : t * 1.4) + s, x = px + Math.cos(a) * T * 1.4, y = py - T * 2.2 + Math.sin(a) * T * 0.5; glowAt(c, x, y, T * 0.7, s ? '#FFB4DA' : '#BFFFF0', 0.8 * fa); c.save(); c.fillStyle = `rgba(255,255,255,${fa})`; c.beginPath(); c.arc(x, y, T * 0.1, 0, TAU); c.fill(); c.restore(); }
    // the sky panel: R'lyeh sinking out of the sky, the twelve seal lines reconnecting over Gaia
    const sa = sstep(SCN.city - 0.4, SCN.city + 0.6, t) * (1 - sstep(SCN.end - 0.8, SCN.end, t)); if (sa > 0) { const ph = cl((t - SCN.city) / 3.6), y0 = 70, hgt = Math.min(200, Hh * 0.26); c.save(); c.globalAlpha = sa;
      const gr = c.createLinearGradient(0, y0, 0, y0 + hgt); gr.addColorStop(0, 'rgba(10,8,30,.9)'); gr.addColorStop(1, 'rgba(20,40,60,.0)'); c.fillStyle = gr; c.fillRect(0, y0, W, hgt);
      c.beginPath(); c.rect(0, y0, W, hgt * 0.72); c.clip();
      const cy = y0 + hgt * 0.15 + ph * hgt * 0.7, cx = W / 2; c.fillStyle = `rgba(30,50,48,${1 - ph * 0.6})`; for (let i = -6; i <= 6; i++) { const h2 = (12 + ((i * 37 + 60) % 26)) * (1 + (Math.abs(i) < 2 ? 0.8 : 0)), w2 = 10 + (i % 3) * 3; c.fillRect(cx + i * 16 - w2 / 2, cy - h2, w2, h2 + 10); c.beginPath(); c.moveTo(cx + i * 16 - w2 / 2, cy - h2); c.lineTo(cx + i * 16, cy - h2 - 8); c.lineTo(cx + i * 16 + w2 / 2, cy - h2); c.fill(); }
      c.fillStyle = 'rgba(40,70,64,.9)'; ell(c, cx, cy + 10, 120, 12); c.fill(); c.restore();
      // Gaia's rim and the twelve gold lines drawing back together
      const ga = sstep(SCN.city + 1.2, SCN.city + 3.0, t); if (ga > 0) { const gx = W / 2, gy = y0 + hgt + 90; c.save(); c.globalAlpha = sa; c.strokeStyle = 'rgba(120,200,255,.6)'; c.lineWidth = 2; c.beginPath(); c.arc(gx, gy, 120, PI * 1.15, PI * 1.85); c.stroke();
        for (let i = 0; i < 12; i++) { const a = PI * 1.15 + (i + 0.5) / 12 * PI * 0.7, x0 = gx + Math.cos(a) * 120, y1 = gy + Math.sin(a) * 120, tx = gx, ty = y0 + hgt * 0.55; c.strokeStyle = hexA(COL.goldHi, 0.85); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, y1); c.lineTo(lerp(x0, tx, ga), lerp(y1, ty, ga)); c.stroke(); }
        if (ga >= 1) glowAt(c, gx, y0 + hgt * 0.55, 30, COL.goldHi, 0.6); c.restore(); } }
    // one ordinary die, dropped at the pet's feet, still
    if (Sc && Sc.die) { const d = Sc.die, x = X.sx(d.x), y = X.sy(d.y) - d.z * T * 0.6, s = T * 0.32; c.save(); c.fillStyle = 'rgba(0,0,0,.35)'; ell(c, X.sx(d.x), X.sy(d.y) + s * 0.3, s * 1.1, s * 0.35); c.fill();
      c.fillStyle = '#F4F2EC'; c.strokeStyle = '#2A2A2A'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - s, y - s * 0.6); c.lineTo(x, y - s * 1.1); c.lineTo(x + s, y - s * 0.6); c.lineTo(x + s, y + s * 0.5); c.lineTo(x, y + s); c.lineTo(x - s, y + s * 0.5); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(x - s, y - s * 0.6); c.lineTo(x, y - s * 0.1); c.lineTo(x + s, y - s * 0.6); c.moveTo(x, y - s * 0.1); c.lineTo(x, y + s); c.stroke(); c.fillStyle = '#C8C4B8'; c.beginPath(); c.moveTo(x, y - s * 0.1); c.lineTo(x + s, y - s * 0.6); c.lineTo(x + s, y + s * 0.5); c.lineTo(x, y + s); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#1A1A1A'; c.beginPath(); c.arc(x, y - s * 0.6, s * 0.14, 0, TAU); c.fill(); for (const [dx, dy] of [[-0.55, -0.1], [-0.45, 0.45]]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, s * 0.11, 0, TAU); c.fill(); } c.restore(); }
    // the way out of the scene
    c.save(); c.font = `700 11px ${fam()}`; c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.6)'; c.fillText('Tap to skip', W / 2, Hh - 160); c.restore(); }

  /* ---- the bars (in the HUD's place: m.ownBar): his 300 in one stacked bar, the nine phase pips, the state's line ---- */
  function drawBar(c, W) {
    if (!S || S.mode === 'over' || S.mode === 'intro' || S.mode === 'scene') return; const m = S.m;
    const left = Math.max(0, m.hp), bar = S.barHP, n = Math.max(0, Math.ceil(left / bar - 1e-9)), cur = n ? (left - (n - 1) * bar) / bar : 0;
    S.barShow = S.barShow == null ? n - 1 + cur : S.barShow + ((n - 1 + cur) - S.barShow) * 0.08; if (Math.abs(S.barShow - (n - 1 + cur)) > 1.2) S.barShow = n - 1 + cur;
    const HO = typeof HUD_OBJ !== 'undefined' ? HUD_OBJ : null, hoOn = HO && HO.on && (typeof performance === 'undefined' || performance.now() - HO.t < 500);
    const bw = Math.min(160, W * 0.4), BP = hudBarPos(W, bw), x0 = BP.x, by = BP.y /* v621 FH: 12b, by the objectives panel */, cols = ['#2FB8A8', '#1F8A9A', '#5A4AC8', '#2A6A8A', '#6AD0C0', '#3A3A9A'];
    const lab = (s, x, y, size, col, al) => { c.font = `900 ${size}px ${fam()}`; c.textAlign = al || 'left'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineJoin = 'round'; c.strokeText(s, x, y); c.fillStyle = col || '#FFFFFF'; c.fillText(s, x, y); };
    const rr = (x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
    c.save(); c.globalAlpha = 0.94; lab('CTHULHU', x0, by, 8.5);
    for (let i = 0; i < 9; i++) { const px = x0 + bw - 22 - (8 - i) * 6.5, onP = i < S.phase; c.fillStyle = onP ? (i >= 8 ? '#FFE2A0' : COL.tealHi) : 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(px, by - 3.2); c.lineTo(px + 2.6, by); c.lineTo(px, by + 3.2); c.lineTo(px - 2.6, by); c.closePath(); c.fill(); }
    const bh = 5, yb = by + 7, ci = Math.max(0, n - 1), under = n > 1 ? cols[(ci - 1) % cols.length] : null, colNow = cols[ci % cols.length];
    c.fillStyle = 'rgba(0,0,0,.55)'; rr(x0 - 1, yb - 1, bw + 2, bh + 2, 4); c.fill();
    if (under) { c.fillStyle = hexA(under, 0.6); rr(x0, yb, bw, bh, 3); c.fill(); }
    const showCur = cl(S.barShow - ci); if (showCur > cur) { c.fillStyle = 'rgba(255,255,255,.7)'; rr(x0, yb, Math.max(6, bw * showCur), bh, 3); c.fill(); }
    if (cur > 0) { c.fillStyle = colNow; rr(x0, yb, Math.max(6, bw * cur), bh, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; rr(x0, yb, Math.max(6, bw * cur), bh * 0.4, 2); c.fill(); }
    if (S.lock || S.mode !== 'fight') { c.globalAlpha = 0.55 + 0.3 * Math.sin(S.t * 5); c.strokeStyle = '#C8A0FF'; c.lineWidth = 1.4; rr(x0 - 2, yb - 2, bw + 4, bh + 4, 4); c.stroke(); c.globalAlpha = 0.94; }
    lab(`\u00d7${n}`, x0 + bw, by, 9, '#FFFFFF', 'right');
    let y = yb + bh + 9; const line = (s, col) => { lab(s, x0, y, 7.5, col); y += 11; };
    line(`Phase ${S.phase} \u00b7 ${PH[S.phase]}`, 'rgba(255,255,255,.85)');
    if (S.phase === 4 && S.voices && !S.voices.allDead && !S.voices.ext) line(`Voices ${S.voices.list.filter(q => !q.dead).length} left`, COL.violet);
    c.restore(); }

  /* ================= the stage, the hall's hook, the end panel's claim ================= */
  const STAGE = { kind: 'puzzle', trial: true, biome: 'r13deep', name: 'Cthulhu \u00b7 The Room You Arrived In', goal: 'Face Cthulhu on the underside of the hall',
    how: 'The underside of the Hall of Three Doors, expanded into an ocean platform. Stand on the seal to wake Cthulhu: 300 bars, three forms, nine phases. Every attack shows where it lands first; DOOM, the three Voices, Drowned World and the End of Time each have their own clear objective.',
    layout: AR ? AR.layout : ['S'], legend: {}, make: makeArena,
    preload(P) { const jobs = []; try { const G = GL(); if (G && typeof G.preload === 'function') { const j = G.preload(P); if (Array.isArray(j)) jobs.push(...j); } } catch (e) {}
      try { const V = VO(); if (V && typeof V.preload === 'function') { const j = V.preload(P); if (Array.isArray(j)) jobs.push(...j); } } catch (e) {}
      jobs.push(() => { try { bakeBack(); } catch (e) {} });
      jobs.push(() => { try { const F = FXM(); if (F && F.warm) F.warm(); } catch (e) {} });   // (R13 CT3: the route check compiled before the fight)
      jobs.push(() => { try { if (typeof DunArt !== 'undefined' && DunArt.monSprite) { const rpx = MON.r13thrall.r * P.T * (P.k || 1); for (let f = 0; f < 4; f++) DunArt.monSprite('r13thrall', rpx, (f + 0.5) / 4, MON.r13thrall.color, '', false); } } catch (e) {} });
      return jobs; } };
  { const R13x = R13R(); if (R13x && R13x.Rf && Array.isArray(R13x.Rf.stages) && AR) { R13x.Rf.stages[4] = STAGE; if (Array.isArray(R13x.Rf.mons) && R13x.Rf.mons.indexOf('r13thrall') < 0) R13x.Rf.mons.push('r13thrall');
    R13x.Rf.claim = () => { const L = CLAIM; CLAIM = null; return L; }; } }

  /* ================= tests ================= */
  const test = {
    get S() { return S; }, get T0() { return ST0; }, TUNE, KINDS, AR,
    setBars(n) { if (S) { S.setHP(Math.max(1, n * S.barHP)); } },
    hitBars(n) { if (!S) return null; try { S.X.hitMon(S.m, n * S.barHP, { noCrit: true, noText: true }); } catch (e) { S.m.hp = S.m.hp - n * S.barHP; } return +barsF().toFixed(3); },
    skipIntro() { if (S && S.mode === 'intro') S.introT = TUNE.intro - 0.01; },
    noAI(on) { if (S) S.noAI = !!on; },
    act(kind, delay) { if (!S || S.mode !== 'fight') return null; abortActs(); const A = gen(kind, delay || 0, false); S.acts.push(A); return A; },
    combo(kinds) { if (!S || S.mode !== 'fight') return null; abortActs(); return startCombo(kinds).map(A => A.kind); },
    route(kinds, n) { let ok = 0; for (let i = 0; i < (n || 20); i++) { const L = kinds.map((k, j) => gen(k, j * 0.6, kinds.length > 1)); if (routeOK(L)) ok++; } return ok; },
    voicesDead() { if (S && S.voices) { if (S.voices.ext) S.voices.allDead = true; else for (const q of S.voices.list) { try { S.X.killMon(q); } catch (e) { q.dead = true; } } } },
    killThralls(n) { if (!S || !S.dw) return 0; let k = 0; for (const q of S.dw.list) if (!q.dead && (n == null || k < n)) { try { S.X.killMon(q); } catch (e) { q.dead = true; } k++; } return k; },
    doomLeft(v) { if (S && S.doom) { S.doom.t = TUNE.doom - v; } },
    castLeft(v) { if (S && S.dw && S.dw.on) S.dw.castT = TUNE.cast - v; },
    eotLeft(v) { if (S && S.eot) S.eot.t = TUNE.eot - v; },
    /* (R13 CT3) the polish pass's hooks (tests/_r13-cthu-polish.js) */
    impactLog(all) { return S ? S.ilog.map(e => JSON.parse(JSON.stringify(e))) : []; },
    orbsLive() { const W = S && S.orbW; if (!W) return 0; let n = 0; for (const q of W.orbs) if (!q.dead && W.t >= q.tl) n++; return n; },
    walkAt() { return S && S.walk && S.walk.path ? S.walk.path.at(S.ft - S.walk.ft0 + (S.da || 0)) : null; },   // (where the route has the pet at the next step's clock)
    drawn() { return S ? Object.assign({}, S.drawn) : {}; },
    cost() { return S ? { upd: +(S.cost && S.cost.upd || 0).toFixed(3), draw: +(S.cost && S.cost.draw || 0).toFixed(3) } : null; },
    orbCast(o) { if (!S || S.mode !== 'fight') return null; o = o || {}; abortActs(); const P = planOrbs({ pattern: o.aimAtPet ? 'fan' : o.pattern, exact: !!o.aimAtPet, aimAtPet: !!o.aimAtPet, keep: !!o.walk, study: true }); if (!P) return null; startOrbs(P);
      S.walk = o.walk && P.r.path ? { path: P.r.path, ft0: S.ft } : null; return { pattern: P.W.pattern, n: P.W.orbs.length, tele: P.W.tele, end: P.W.end, p: P.W.p }; },
    orbStudy(n) { if (!S) return null; const F = FXM(), keep = S.orbLast, out = { casts: 0, count: {}, repeats: 0, routeOK: 0, skipped: 0, thinned: 0, vary: { dirs: 0, speeds: 0, rhythms: 0 }, within: true, ms: 0 }, dirs = new Set(), sps = new Set(), rh = new Set(); let last = null;
      const G2 = F.grid(S.C, 0.4, (x, y) => y < -S.C.r + 3.2 && Math.abs(x) < 3);
      for (let i = 0; i < n; i++) { const t0 = performance.now(), P = planOrbs(); out.ms += performance.now() - t0; if (!P) { out.skipped++; continue; } const W = P.W; out.casts++; out.count[W.pattern] = (out.count[W.pattern] || 0) + 1; if (W.pattern === last) out.repeats++; last = W.pattern; S.orbLast = W.pattern; if (W.thin) out.thinned++;
        // an independent check on a finer grid
        const r2 = F.routeSim(G2, liveHz().concat(F.waveHz(W, 0, petR())), { start: { x: S.me.x, y: S.me.y }, speed: TUNE.speed, react: TUNE.react }); if (P.r.ok && r2.ok) out.routeOK++;
        const p = W.p; dirs.add(Math.round(((p.a0 != null ? p.a0 : p.aim != null ? p.aim : p.gaps && p.gaps[0] != null ? (p.gaps[0].a != null ? p.gaps[0].a : p.gaps[0]) : 0) % TAU) * 10)); sps.add(Math.round((p.speed || 0) * 20)); rh.add(Math.round((p.interval || 0) * 100));
        const F2 = F.FAIR; if (!(p.speedOK && W.tele >= F2.tele[0] - 1e-9 && W.tele <= F2.tele[1] + 1e-9 && (p.interval || 1) >= F2.gap && W.orbs.length <= F2.maxOrbs)) out.within = false; }
      S.orbLast = keep; out.vary = { dirs: dirs.size, speeds: sps.size, rhythms: rh.size }; out.ms = +(out.ms / Math.max(1, n)).toFixed(2); return out; },
    laserCast(kind, o) { if (!S || S.mode !== 'fight') return null; o = o || {}; abortActs(); const P = planLaser({ kind, keep: !!o.walk, worst: !!o.worst, study: true }); if (!P) return null; startLaser(P); (S.lasLog = S.lasLog || {})[kind] = P.L;
      S.walk = o.walk && P.r.path ? { path: P.r.path, ft0: S.ft } : null; return { kind, gather: P.L.gather, trace: P.L.trace, fire: P.L.fire, p: P.L.p }; },
    laserSpot() { const L = S && S.las; if (!L) return null; const seg = []; for (let f = 0.35; f < 1; f += 0.05) { L.segs(L.fire * f, seg); for (const G of seg) { const c2 = clipC(G, S.C.r - 1.5); if (c2) return [lerp(c2[0], c2[2], 0.5), lerp(c2[1], c2[3], 0.5)]; } } return [S.C.x, S.C.y]; },
    laserLiveAt(x, y) { const L = S && S.las, F = FXM(); if (!L || L.stage !== 'fire') return false; const seg = []; L.segs(L.t - L.gather - L.trace, seg); return seg.some(G => F.segD(G, x, y) < G.w / 2 + petR() + 0.05); },
    laserLog(kind) { const L = S && S.lasLog && S.lasLog[kind]; return L ? { stages: Object.assign({}, L.seen), scorch: L.scorch, debris: L.debris, broke: L.broke, hits: L.hitN } : null; },
    laserStudy(n) { if (!S) return null; const F = FXM(), out = {}, G2 = F.grid(S.C, 0.4, (x, y) => y < -S.C.r + 3.2 && Math.abs(x) < 3), sim2 = hz => F.routeSim(G2, hz, { start: { x: S.me.x, y: S.me.y }, speed: TUNE.speed, react: TUNE.react });
      for (const k of ['sweep', 'volley', 'grid']) { const o = { n: 0, ok: 0, minReach: 1e9, raw: 0, rawOK: 0, ms: 0 };
        for (let i = 0; i < n; i++) { const L0 = F.laserGen(ctxOf(), k, Math.random); o.raw++; if (simOf(liveHz().concat(F.laserHz(L0, 0, petR()))).ok) o.rawOK++;
          const t0 = performance.now(), P = planLaser({ kind: k }); o.ms += performance.now() - t0; if (!P) continue; o.n++; const r2 = sim2(liveHz().concat(F.laserHz(P.L, 0, petR()))); if (P.r.ok && r2.ok) o.ok++; o.minReach = Math.min(o.minReach, P.r.minReach, r2.minReach || 0); }
        o.ms = +(o.ms / n).toFixed(1); out[k] = o; }
      const cb = { tried: 0, overlapped: 0, provenOK: 0, unproven: 0 }; for (let i = 0; i < Math.ceil(n / 2); i++) { const PL = planLaser(); if (!PL) continue; cb.tried++; const hz = liveHz().concat(F.laserHz(PL.L, 0, petR())), t0w = Math.max(0, PL.L.gather + PL.L.trace - 0.9), PO = planOrbs({ hz, t0: t0w }); if (!PO) continue; cb.overlapped++;
        const both = hz.concat(F.waveHz(PO.W, t0w, petR())); if (PO.r.ok && sim2(both).ok) cb.provenOK++; else cb.unproven++; }
      out.combo = cb; return out; },
    props() { if (!S) return null; const C = S.C; return { n: S.props.length, broken: S.props.filter(p => p.broken).length, shattered: S.stat.laser.shattered, platformIntact: S.props.every(p => Math.hypot(p.x - C.x, p.y - C.y) > C.r + 0.5) && S.C.r === AR.R }; },
    comboCast(o) { if (!S || S.mode !== 'fight') return null; o = o || {}; abortActs(); let acts = [];
      if (o.busiest) { for (let n = 3; n >= 0; n--) { abortActs(); const kinds = rpick(KINDS, n); for (let i = 0; i < kinds.length; i++) S.acts.push(gen(kinds[i], i * 0.6, true)); const r = castBoth({ kind: 'grid', need: true, study: true }); if (r) { acts = kinds; return { ok: true, acts, laser: S.las && S.las.kind, orbs: S.orbW && S.orbW.pattern }; } } return { ok: false }; }
      const r = castBoth({ need: true, keep: !!o.walk, study: true }); if (!r) return { ok: false }; S.walk = o.walk && r.route && r.route.path ? { path: r.route.path, ft0: S.ft } : null; return { ok: true, laser: r.L.kind, orbs: r.W.pattern }; },
    skip: () => skipScene(),
    get claim() { return CLAIM; },
    state() { if (!S) return null; return { mode: S.mode, phase: S.phase, form: S.form, bars: bars(), barsF: +barsF().toFixed(3), lock: !!S.lock, acts: S.acts.map(A => A.kind), doom: S.doom ? { left: +S.doom.left.toFixed(2), done: S.doom.done, cut: !!S.doom.cut, fired: !!S.doom.fired } : null,
      voices: S.voices ? { ext: S.voices.ext, allDead: S.voices.allDead, left: S.voices.list.filter(q => !q.dead).length } : null, stag: S.stag ? +S.stag.left.toFixed(2) : null, dw: S.dw ? { made: S.dw.made, on: S.dw.on, left: +S.dw.left.toFixed(2), souls: S.dw.souls, done: S.dw.done, alive: S.dw.list.filter(q => !q.dead).length } : null,
      exc: S.exc ? { done: S.exc.done, cine: S.exc.cine, state: S.exc.state || null, stun: +(S.exc.stun || 0).toFixed(2) } : null, fv: S.fv ? { done: S.fv.done } : null, eot: S.eot ? { left: +S.eot.left.toFixed(2), done: S.eot.done } : null, pose: S.pose.name, stat: S.stat }; },
  };
  return { begin, stop, active, hall, makeArena, STAGE, TUNE, AR, drawCthulhu, test, get S() { return S; } };
})();
if (typeof window !== 'undefined') window.R13_CTHU = R13_CTHU;
