/* ---------- HD, the Hollow Moon (Rift 8): MOON8, what its makers share: the lands, their lights and paints, the film, small lights. docs/RIFT8.md ; its parts are the files 41* ----------
   sec 0  mare    the Mare of Ash (stages 0-2): a white sun low on one side, black sky, Gaia's blue in the shadows ; pale gold
   sec 1  shafts  the Moonstone Deep (3-5): moonstone's own light in teal-black rock ; aquamarine, brass
   sec 2  castle  the Moon Castle (6-9, biome 'innertide'): the black sun's ring of gold on white marble by night ; gold, deep rose
   stages  0 the Ash Fields, 1 the Weighing, 2 Regolith ; 3 the Tide Run, 4 the Moonstone Deep, 5 the Selenarch ; 6 the Black Sun Siege, 7 the Marble Gardens, 8 the Hall of Domes, 9 Ylth-Mora ; 'gate' Pisces (35e*: its own maker's, untouched)
   THE GATE   HD knows one rift 'moon' with one list of parts. MOON8.use keeps ours out of the gate; what 35e3 hung there is kept out of our stages (below).
   off: __MOON8HD = 0 (all of Rift 8 as before, the gate stays), __HD = 0. ---------- */
var MOON8 = (() => {
  if (typeof HD === 'undefined' || typeof AF_ART === 'undefined' || typeof RIFT_BY_ID === 'undefined' || !RIFT_BY_ID.moon) return null;
  const W1 = typeof window !== 'undefined' ? window : {}, A = AF_ART, SECS = ['mare', 'shafts', 'innertide'], HALL = { tsukimochi: 'moontitan', selenarch: 'moonbalance', ylthmora: 'moonheart' }, LN = ['moonmare', 'moondeep', 'mooncastle'];
  /* ======================= the lights ======================= l: x to the right, y to the viewer, z up. The sun of the mare stands low: a thing throws a shadow half again as long as it is high */
  const L = (n, l, key, sky, gnd, rim, shade, ink) => HD.light(n, { l, key, sky, gnd, rim, shade, ink });
  L('moonmare', [-0.80, -0.22, 0.56], [1.86, 1.86, 1.94], [0.15, 0.19, 0.36], [0.11, 0.11, 0.14], [1.26, 1.10, 0.80], [0.022, 0.030, 0.070], [0.012, 0.014, 0.030]);
  L('moondeep', [-0.52, -0.18, 0.83], [0.98, 1.38, 1.52], [0.17, 0.33, 0.50], [0.06, 0.24, 0.27], [0.62, 1.36, 1.40], [0.014, 0.060, 0.095], [0.008, 0.022, 0.036]);
  L('mooncastle', [-0.62, -0.18, 0.76], [1.40, 1.30, 1.46], [0.30, 0.28, 0.62], [0.30, 0.17, 0.28], [1.56, 1.02, 0.52], [0.085, 0.055, 0.175], [0.035, 0.022, 0.060]);
  /* the three rooms of the bosses */
  L('moontitan', [-0.78, -0.24, 0.58], [1.80, 1.76, 1.78], [0.16, 0.18, 0.34], [0.30, 0.20, 0.11], [1.40, 1.04, 0.60], [0.026, 0.028, 0.060], [0.014, 0.013, 0.026]);
  L('moonbalance', [-0.50, -0.20, 0.84], [1.14, 1.38, 1.44], [0.18, 0.32, 0.50], [0.16, 0.24, 0.22], [1.20, 1.14, 0.78], [0.016, 0.055, 0.085], [0.008, 0.020, 0.032]);
  L('moonheart', [-0.56, -0.16, 0.81], [1.22, 1.32, 1.56], [0.24, 0.30, 0.62], [0.12, 0.22, 0.32], [1.44, 1.06, 0.62], [0.036, 0.046, 0.130], [0.016, 0.020, 0.048]);
  /* ======================= the paints ======================= */
  const PAL = [
    { stone: '#5A5E6B', dark: '#23252E', pale: '#A9ACB6', white: '#D8D8D6', melt: '#0B0C13', metal: '#D8B878', metalD: '#6B5532', a: '#F2D9A0', b: '#7FA6E8', glow: '#FFE3A6', cloth: '#3A4260', dust: '#8C8F9A', red: '#E05A48' },
    { stone: '#1F4149', dark: '#0A1B22', pale: '#6FA3A8', white: '#CFE9EA', melt: '#06141B', metal: '#C79A4C', metalD: '#5E4320', a: '#7FF0DC', b: '#6C9CFF', glow: '#9FF6EA', cloth: '#1E3F5E', dust: '#4E7C82', red: '#E8604A' },
    { stone: '#C9C4D2', dark: '#3A3048', pale: '#E9E4EA', white: '#F7F2F0', melt: '#0D0A18', metal: '#E8B658', metalD: '#7A4E20', a: '#FFD98A', b: '#C23E6E', glow: '#FFDFA0', cloth: '#7A1F48', dust: '#A79CB4', red: '#D8405A', lapis: '#24429A', jade: '#2E8A68', carnelian: '#C8502E' } ];
  /* how much of the old film (05c) lies over the land: it takes the blue out and lifts the black, and here black is black */
  const FILM = { mare: 0.45, shafts: 0.40, innertide: 0.50, tsukimochi: 0.35, selenarch: 0.35, ylthmora: 0.35 };

  /* ======================= where are we ======================= */
  const isGate = X => !!(X && X.F && X.F.rift && X.F.rift.gate), ours = X => W1.__MOON8HD !== 0 && !isGate(X);
  let CX = null, SEC = 0, STAGE = -1, FIEND = null, LIGHT = LN[0], STU = null, ASK = null; /* (ASK: the stage HD is just making) */
  const on = () => STU != null || (!!CX && HD.on('moon'));
  const landOf = (X, self) => { const S = (self && self.S) || {}; return S.biome || (X && X.F && X.F.biome) || 'mare'; }, secOf = b => max0(SECS.indexOf(b)), max0 = v => (v < 0 ? 0 : v);
  const lightOf = (X, self) => { const F = X && X.F && X.F.fiend; return (F && HALL[F.id]) || LN[secOf(landOf(X, self))]; };
  const low = () => HD.low(), calm = () => { try { return typeof reduceMotion !== 'undefined' && !!reduceMotion; } catch (e) { return false; } };

  /* ======================= parts ======================= HD.use for our stages only. o.stages: [numbers] or (stage, ctx) => true ; else every stage of the ten */
  const HAS = new Set();
  function use(name, o) {
    const w = o.stages, mine = ctx => { if (!ctx || !ours(ctx.X)) return false; if (!w) return true; try { return typeof w === 'function' ? !!w(ctx.stage, ctx) : w.indexOf(ctx.stage) >= 0; } catch (e) { return false; } }, q = {};
    for (const k of Object.keys(o)) { const f = o[k]; if (typeof f !== 'function' || k === 'stages') { q[k] = f; continue; }
      q[k] = k === 'jobs' ? function (ctx) { return mine(ctx) ? f.apply(o, arguments) || [] : []; } : function () { const ctx = arguments[arguments.length - 1]; return mine(ctx) ? f.apply(o, arguments) : undefined; }; }
    HAS.add(name); return HD.use('moon', name, q); }
  /* the gate's own parts sleep in our ten stages */
  for (const p of HD.__parts('moon')) { if (p.__m8) continue; p.__m8 = 1; for (const k of ['jobs', 'start', 'update', 'under', 'ground', 'over', 'ents', 'leave']) { const f = p[k]; if (typeof f !== 'function') continue; p[k] = function () { const a = arguments, ctx = k === 'jobs' ? a[0] : a[a.length - 1]; if (ctx && ctx.X && !isGate(ctx.X)) return k === 'jobs' ? [] : undefined; return f.apply(this, a); }; } }

  /* the old look's loading jobs are left out where all that stands in for them is here */
  const WHOLE = ['ground', 'sky', 'props', 'mech', 'mons'], whole = () => WHOLE.every(n => HAS.has(n));
  HD.rift('moon', {
    when: X => ((ASK = X), isGate(X) ? W1.__PISHD !== 0 && typeof PISGATE_HD !== 'undefined' && !!PISGATE_HD : W1.__MOON8HD !== 0),
    get cap() { return isGate(ASK) ? 20e6 : 24e6; },
    get solo() { const c = HD.ctx(); return !!c && (isGate(c.X) || whole()); },
    ranges: c => (isGate(c.X) ? ['core', 'pisgate'] : ['core', 'moonworld', 'moonprops', 'moonmech', 'moonmons'].concat(c.stage === 2 ? 'moonboss1' : c.stage === 5 ? 'moonboss2' : c.stage === 9 ? 'moonboss3' : [], typeof MOON_GUARDS !== 'undefined' && MOON_GUARDS && MOON_GUARDS.ranges ? MOON_GUARDS.ranges(c.stage) : [])),
    light: (X, self) => (isGate(X) ? 'pisgate' : lightOf(X, self)) });
  /* (first of all parts: whoever starts after it may ask) */
  use('kit', { start(ctx) { CX = ctx; STAGE = ctx.stage; SEC = secOf(ctx.land); FIEND = ctx.F && ctx.F.fiend ? ctx.F.fiend.id : null; LIGHT = ctx.light || lightOf(ctx.X, ctx.self); if (typeof retro !== 'undefined' && retro.ease) retro.ease(FILM[FIEND] || FILM[SECS[SEC]] || 1); },
    leave() { CX = null; STAGE = -1; FIEND = null; if (typeof retro !== 'undefined' && retro.ease) retro.ease(1); } });

  /* ======================= small lights and dust: pictures made once, 64 wide, a handful ======================= */
  const SP = new Map(), rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)), mk = (k, w, f) => { let s = SP.get(k); if (s) return s; if (typeof document === 'undefined') return null; s = document.createElement('canvas'); s.width = s.height = w; const g = s.getContext('2d'), I = g.createImageData(w, w), d = I.data; for (let j = 0, i = 0; j < w; j++) for (let x = 0; x < w; x++, i += 4) { const q = f((x + 0.5) / w * 2 - 1, (j + 0.5) / w * 2 - 1); d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255 * Math.max(0, Math.min(1, q[3])); } g.putImageData(I, 0, 0); if (SP.size > 60) SP.clear(); SP.set(k, s); return s; };
  const glowS = col => mk('g' + col, 64, (x, y) => { const c = rgb(col), r = Math.hypot(x, y), a = Math.pow(Math.max(0, 1 - r), 2.2), w = Math.pow(Math.max(0, 1 - r * 2.2), 2) * 0.7; return [c[0] + (255 - c[0]) * w, c[1] + (255 - c[1]) * w, c[2] + (255 - c[2]) * w, a]; });
  const starS = col => mk('s' + col, 64, (x, y) => { const c = rgb(col), r = Math.hypot(x, y), a = Math.exp(-Math.abs(x) * 26 - Math.abs(y) * 3.4) + Math.exp(-Math.abs(y) * 26 - Math.abs(x) * 3.4) + Math.exp(-r * r * 60); return [c[0] + (255 - c[0]) * 0.6, c[1] + (255 - c[1]) * 0.6, c[2] + (255 - c[2]) * 0.6, a * (1 - r)]; });
  /* a puff of dust lit from the left, as the sun of the mare lights it; i 0..3 */
  const dustS = (col, i) => mk('d' + col + i, 64, (x, y) => { const c = rgb(col), r = Math.hypot(x, y); let n = 0, a = 0.5, f = 2.1; for (let k = 0; k < 4; k++) { n += a * (Math.sin(x * f * 2.3 + i * 5.1 + Math.sin(y * f * 1.7 + i)) * Math.cos(y * f * 2.1 + i * 3.7 + Math.sin(x * f * 1.3)) * 0.5 + 0.5); a *= 0.5; f *= 2; } const e = Math.max(0, 1 - r - 0.45 * (1 - n)), li = 0.52 - x * 0.42 - y * 0.26 + 0.25 * (n - 0.5); return [c[0] * (0.35 + li), c[1] * (0.35 + li), c[2] * (0.38 + li), Math.min(1, e * 2.4) * 0.85]; });
  const put = (c, s, x, y, rx, ry, a, add) => { if (!s || !(a > 0.004) || !(rx > 0.2)) return; const g = c.globalAlpha, o = c.globalCompositeOperation; c.globalAlpha = g * Math.min(1, a); if (add) c.globalCompositeOperation = 'lighter'; c.drawImage(s, x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = g; if (add) c.globalCompositeOperation = o; };
  const glow = (c, x, y, r, col, a, sy) => put(c, glowS(col), x, y, r, r * (sy || 1), a, 1), star = (c, x, y, r, col, a) => put(c, starS(col), x, y, r, r, a, 1), dust = (c, x, y, r, col, a, i) => put(c, dustS(col || PAL[SEC].dust, ((i | 0) % 4 + 4) % 4), x, y, r, r * 0.86, a, 0);

  /* ======================= what the land says of itself ======================= (411 puts its own answers here; until then: plain ones) */
  const G = { surface: () => ['ash', 'rock', 'marble'][SEC], edge: () => 9, light: () => 1, floor: null };
  return { on, isGate, ours, use, HAS, PAL, FILM, SECS, G, W1,
    ctx: () => CX, sec: () => (STU != null ? STU : SEC), stage: () => STAGE, fiend: () => FIEND, biome: () => SECS[STU != null ? STU : SEC], pal: () => PAL[STU != null ? STU : SEC], light: () => (STU != null ? LN[STU] : LIGHT), sun: () => A.LIGHTS[STU != null ? LN[STU] : LIGHT].l,
    surface: (x, y) => G.surface(x, y), edge: (x, y) => G.edge(x, y), lit: (x, y) => G.light(x, y), low, calm, glow, star, dust, secOf, landOf, whole,
    /* tests and studio sheets: stand in land s (0..2; null: the game again) */ studio(s) { STU = s; if (s != null) SEC = s; } };
})();
if (typeof window !== 'undefined') window.MOON8 = MOON8;
