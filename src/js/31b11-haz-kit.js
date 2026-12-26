/* ---------- v654 HD: a rift's room hazards as small spectacles of their own land (HAZ_HD) ----------
   The user (Rift 4, a red line round the light that fell on his pet): "Redo this effect, I think it's one of the beams shooting down from the heaven, like a trap. Remake it with new effects".
   It was the engine's room hazard (20b hazardTick, kinds holy, sandspout, rocks ...): a red circle for a second, then `part({ kind: 'pillar' })` or `boom`. The rules stay there: where, when, who is hurt, how much,
   the area and its second. This file only keeps what is SEEN of each one, from the first moment of its warning until its last trace is gone.
     HAZ_HD.warn(kind, z) -> a record | null      20b, as a warning begins (z: its warnZone); null: no picture of ours here, the engine's own as ever
     HAZ_HD.hit(rec) -> true                      20b, as it strikes
     HAZ_HD.land(rift, land, { W, H, cells, kinds })   a land's sheet and its hazards (373c the Sepulchre's four lands, 343h the Dunes')
        cells  name: [x, y, w, h, make]   make(w, h) -> f(x -1..1, y -1..1, i, j) -> [r, g, b, a] of 0..1: one picture on the land's ONE sheet, painted pixel by pixel behind the loading screen
        kinds  kind: { L, floor(D, q), back(D, q), front(D, q), snd }      q: the record { x, y, r, u: 0..1 of the warning, a: seconds since the strike (-1 before), sd }; D: the pen
           floor  on the ground, over the red area (the red stays in full under it: signs are thin)      back  what stands behind whoever is in the area      front  before them: loose small pieces, a breath of light
   THE PEN  put(cell, x, y, w, h, alpha), turn(cell, x, y, w, h, angle, alpha, flip): in tiles from the area's middle, y up the screen is minus; add() light, lay() stuff.   Only drawImage: no gradient, no path, no
        stroke, no text and no GL picture; the paint of each strike is counted (stats().most, in screens).
   Loose pieces ask few() (fewer effects, GQ.ease()); reduced motion (calm()): the signs light, the light falls and fades, nothing flies.      window.__HAZHD = 0: the engine's old pictures ---------- */
var HAZ_HD = (() => {
  if (typeof HD === 'undefined') return null;
  const W1 = typeof window !== 'undefined' ? window : {}, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, pow = Math.pow, exp = Math.exp, hypot = Math.hypot, floor = Math.floor;
  const cl = (v, a, b) => (v < (a = a || 0) ? a : v > (b = b == null ? 1 : b) ? b : v), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, eo = u => 1 - pow(1 - cl(u), 3), hh = (a, b) => { const v = sin(a * 127.1 + (b || 0) * 311.7) * 43758.5453; return v - floor(v); };
  const n2 = (x, y, s) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => hh(a + (s || 0) * 17.3, b); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); }, fb = (x, y, s) => n2(x, y, s) * 0.5 + n2(x * 2.1 + 5, y * 2.1, s + 1) * 0.3 + n2(x * 4.3, y * 4.3 + 9, s + 2) * 0.2;
  const seg = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = cl(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)); return hypot(x - ax - dx * t, y - ay - dy * t); }, mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const low = () => HD.low(), calm = () => { try { return typeof reduceMotion !== 'undefined' && !!reduceMotion; } catch (e) { return false; } }, ease = () => (typeof GQ !== 'undefined' && GQ.ease ? GQ.ease() : 1), few = n => (calm() ? 0 : Math.ceil(n * (low() ? 0.4 : max(0.5, ease()))));

  /* ================= the painter: a cell at a time ================= */
  /* a field of numbers over a cell, and its slope: what is carved, bevelled or blown takes its light from it */
  const field = (w, h, f) => { const F = new Float32Array(w * h); for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++) F[k++] = f((i + 0.5) / w * 2 - 1, (j + 0.5) / h * 2 - 1); return { F, at: (i, j) => F[cl(j, 0, h - 1) * w + cl(i, 0, w - 1)], gx: (i, j) => (F[cl(j, 0, h - 1) * w + cl(i + 1, 0, w - 1)] - F[cl(j, 0, h - 1) * w + cl(i - 1, 0, w - 1)]) * w / 4, gy: (i, j) => (F[cl(j + 1, 0, h - 1) * w + cl(i, 0, w - 1)] - F[cl(j - 1, 0, h - 1) * w + cl(i, 0, w - 1)]) * h / 4 }; };
  const LAND = new Map(), REC = [], ST = { most: 0, now: 0, warns: 0, hits: 0, ms: 0, max: 0, cells: 0, why: '' }; let CX = null, DEF = null, SH = null, CELL = null, CLK = 0, PX = 0, READY = false;
  function paint(n) { const d = DEF.cells[n], [x0, y0, w, h, make] = d, t0 = performance.now(); if (!SH) { SH = document.createElement('canvas'); SH.width = DEF.W; SH.height = DEF.H; } const g = SH.getContext('2d'), I = g.createImageData(w, h), a = I.data, f = make(w, h); let k = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) { const q = f((i + 0.5) / w * 2 - 1, (j + 0.5) / h * 2 - 1, i, j); if (!q) continue; a[k] = 255 * cl(q[0]); a[k + 1] = 255 * cl(q[1]); a[k + 2] = 255 * cl(q[2]); a[k + 3] = 255 * cl(q[3]); } g.putImageData(I, x0, y0); const ms = performance.now() - t0; ST.ms += ms; ST.max = max(ST.max, ms); ST.cells++; CELL[n] = 1; }
  function free() { if (SH) SH.width = SH.height = 1; SH = null; CELL = null; READY = false; REC.length = 0; DEF = null; }

  /* ================= the pen ================= */
  const D = { c: null, X: 0, Y: 0, T: 47, k: 1, t: 0, few, calm, low,
    put(n, x, y, w, h, al) { if (!(al > 0.008) || !(w > 0.01) || !(h > 0.01)) return; const q = DEF.cells[n], T = D.T, c = D.c; c.globalAlpha = al > 1 ? 1 : al; c.drawImage(SH, q[0], q[1], q[2], q[3], D.X + (x - w / 2) * T, D.Y + (y - h / 2) * T, w * T, h * T); PX += w * h * T * T; },
    turn(n, x, y, w, h, a, al, fx) { if (!(al > 0.008) || !(w > 0.01) || !(h > 0.01)) return; const q = DEF.cells[n], T = D.T, c = D.c; c.save(); c.globalAlpha = al > 1 ? 1 : al; c.translate(D.X + x * T, D.Y + y * T); c.rotate(a); if (fx != null) c.scale(fx, 1); c.drawImage(SH, q[0], q[1], q[2], q[3], -w / 2 * T, -h / 2 * T, w * T, h * T); c.restore(); PX += w * h * T * T * abs(fx == null ? 1 : fx); },
    add() { D.c.globalCompositeOperation = 'lighter'; }, lay() { D.c.globalCompositeOperation = 'source-over'; } };

  /* ================= the records ================= */
  const on = () => !!CX && READY && !!SH && W1.__HAZHD !== 0 && HD.on(CX.id), kindOf = k => (DEF && DEF.kinds[k]) || null;
  function warn(kind, z) { const K = on() ? kindOf(kind) : null; if (!K || !z) return null; if (REC.length > 11) REC.shift(); const q = { K, z, x: z.x, y: z.y, r: z.r, u: 0, a: -1, t: CLK, h: -1, sd: hh(z.x * 3.7, z.y * 5.3) * 100, n: ST.warns++ }; REC.push(q); if (K.snd && K.snd.warn) sound(K, 'warn', q); return q; }
  function hit(q) { if (!q || !on()) return false; q.u = 1; q.a = 0; q.h = CLK; q.z = null; ST.hits++; if (REC.indexOf(q) < 0) REC.push(q); if (q.K.snd && q.K.snd.hit) sound(q.K, 'hit', q); return true; }
  function tick() { for (let i = REC.length - 1; i >= 0; i--) { const q = REC[i]; if (q.h >= 0) { q.a = CLK - q.h; if (q.a > (q.K.L || 3)) REC.splice(i, 1); } else { const z = q.z; q.u = z.max ? cl(1 - z.life / z.max) : 0; if (CLK - q.t > z.max + 1.5 || z.life < -0.2) REC.splice(i, 1); /* (a stage that ended under it) */ } } }
  function pass(c, X, f, q) { const T = X.Tz(), x = X.sx(q.x), y = X.sy(q.y); if (x < -3 * T || y < -3 * T || x > X.W() + 3 * T || y > X.H() + 8 * T) return; D.c = c; D.X = x; D.Y = y; D.T = T; D.k = q.r / 1.05; D.t = CLK; const a0 = c.globalAlpha, g0 = c.globalCompositeOperation; try { q.K[f](D, q); } catch (e) { if (!ST.why) { ST.why = f + ': ' + (e && e.message); try { console.error('HD HAZ', e); } catch (e2) {} } } c.globalAlpha = a0; c.globalCompositeOperation = g0; }
  /* what stands: two entries a record, sorted among bodies by the place of their foot */
  const ent = (q, f, dy) => { const o = q['e' + f] || (q['e' + f] = [0, { x: q.x, y: q.y, draw: c => { if (CX) pass(c, CX.X, f, q); } }]); o[0] = q.y + dy; return o; };

  /* ================= sounds: made once, of the land's own stuffs (05-sfx voice) ================= */
  const SR = 22050, SND = new Map(); function sound(K, w, q) { try { if (typeof sfx === 'undefined' || !sfx.voice || (typeof st !== 'undefined' && st && st.sound === false)) return; const s = SND.get(K.snd[w]); if (!s) return; const me = CX.X.me, d = hypot(q.x - me.x, q.y - me.y); sfx.voice(s, SR, { vol: (K.snd.vol || 0.3) * (w === 'warn' ? 0.55 : 1) * cl(1 - (d - 5) / 12), pan: cl((q.x - me.x) / 8, -0.6, 0.6) }); } catch (e) {} }
  /* synth(seconds, f(t, i) -> -1..1), its end let down */
  const synth = (s, f) => { const n = floor(s * SR), a = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; a[i] = cl(f(t, i), -1, 1) * min(1, t * 400) * min(1, (s - t) * 30); } return a; };

  /* ================= the stage ================= */
  const PART = { start(ctx) { free(); CX = ctx; CLK = 0; ST.most = ST.warns = ST.hits = ST.ms = ST.max = ST.cells = 0; DEF = LAND.get(ctx.id + '|' + ctx.land) || LAND.get(ctx.id + '|*') || null; },
    jobs(ctx) { const L = HD.__parts(ctx.id), i = L.indexOf(PART[ctx.id]); if (i >= 0 && i < L.length - 1) { L.splice(i, 1); L.push(PART[ctx.id]); } /* (last of the ground: the signs lie over the red) */ if (!DEF || !needed(ctx)) { DEF = null; return []; } CELL = {}; const J = Object.keys(DEF.cells).map(n => () => { if (DEF && CELL) paint(n); }); for (const k in DEF.kinds) { const s = DEF.kinds[k].snd; if (s) for (const w of ['warn', 'hit']) if (s[w] && !SND.has(s[w])) J.push(() => { try { SND.set(s[w], s[w](synth)); } catch (e) {} }); } J.push(() => { READY = !!SH; }); return J; },
    update(dt) { CLK += dt; if (REC.length) tick(); },
    ground(c, ctx) { if (PX > 0) { const X = ctx.X; ST.now = PX / (X.W() * X.H()); if (ST.now > ST.most) ST.most = ST.now; PX = 0; } if (!REC.length || !on()) return; for (const q of REC) if (q.K.floor) pass(c, ctx.X, 'floor', q); },
    ents(out) { if (!REC.length || !on()) return; for (const q of REC) { if (q.a > (q.K.up || 1.6)) continue; if (q.K.back) out.push(ent(q, 'back', -(q.K.behind == null ? 0.95 : q.K.behind) * q.r)); if (q.K.front) out.push(ent(q, 'front', q.r * 0.98)); } },
    leave() { free(); CX = null; } };
  /* does this stage have one of them at all? (nothing is painted for a boss or a puzzle without) */
  const needed = ctx => { if (W1.__HAZHD === 2) return true; const L = (ctx.X.M && ctx.X.M.hazards) || []; return L.some(h => DEF.kinds[h.kind]); };
  function land(rift, key, def) { LAND.set(rift + '|' + key, def); if (!PART[rift]) { PART[rift] = {}; for (const k of ['start', 'jobs', 'update', 'ground', 'ents', 'leave']) PART[rift][k] = PART[k]; HD.use(rift, 'hazards', PART[rift]); } }

  return { land, warn, hit, on, D, SR, K: { PI, TAU, sin, cos, abs, min, max, pow, exp, hypot, floor, cl, lerp, ss, eo, hh, n2, fb, seg, mix3, field }, stats: () => Object.assign({ land: CX && CX.land, sheet: SH ? [SH.width, SH.height] : null, bytes: SH ? SH.width * SH.height * 4 : 0, recs: REC.length }, ST), _: { LAND, REC, PART, sheet: () => SH } };
})();
if (typeof window !== 'undefined') window.HAZ_HD = HAZ_HD;
