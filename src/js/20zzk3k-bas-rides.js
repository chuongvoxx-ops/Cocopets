/* v620 BR: Rift 9's rides, the Basilica of the Veiled Eye (clst = cloister, calc = courtyard, sanc = sanctuary).
   Thirteen devices of the veiled basilica, in its own stones (black basalt #242428, ochre #A18E65, calcite #D8D1BB, muted red #BF675D;
   never the gaze's warning red, which stays the hostile eyes' own):
     The Outer Cloister (calcite under a warm mountain dusk)
       brope   the bell rope: a calcite arch with a bronze bell at each end; a great bronze bell hung between them on two ropes, the pet
               swinging on its bell rope (chain; a pumped swing rings it)
       stairs  the broken stair: floating slabs of a calcite stair, broken off, to hop up (stones)
       banfly  the banner glider: a stone banner on its pole beside each perch; the pet takes it and the stone turns to cloth as it glides
               (flap); the stars are drifting prayer lights
       plift   the eye pylon lift: a dead eye pylon whose stone eye opens (its iris in steps) and lifts the pet (djump); the rings in the
               air are carved stone eyelids
     The Calcite Courtyard (navy stone under a lavender sky)
       bjet    the purification basin: its pure water thrown up in a jet (geyser)
       shbnc   the shard spring: a flat calcite crystal facet on a navy stone base that flexes (bounce)
       veil    the gliding veil: a hanging veil of silk-stone the pet rides like a carpet (flap); the stars are pale motes
       arcr    the arcade rail: a bronze rail along a little arcade of veiled arches (slide); its boost rings ochre
     The Petrified Sanctuary (basalt in the dark, a red rim)
       horn    the horn catapult: a crooked ribbed calcite horn on a basalt block, the throwing arm (cannon)
       beam    the gaze beam: a beam of muted red-ochre light from a sealed eye shrine; the pet surfs it on a basalt slab (surf)
       cens    the horned censer: a censer on chains slung between two horn columns, ember smoke (chain)
       lid     the eyelid: a carved closed eyelid in a basalt frame that blinks open with each bounce (bounce)
       gaze    the gaze stone: an eye stone that opens and throws rings of ochre light upward (djump)
   The heavy pieces are painted ONCE by the rift's own software shading pass (BELPROPS.kit with BAS_PROPS.kitx's calcite, basalt,
   ochre and navy, each land in its own light, the land props' soft ink edge), so the rides are of one make with the props round them;
   a few are the land's props themselves (BAS_PROPS.piece: the stone banner, the veil arch, the horn pillar, the eye shrine). Per frame
   only those pictures, cheap strokes and cached light sprites; no gradient made a frame. still (reduceMotion): nothing sways, beats
   or flickers; lowFx: no motes, sparks or smoke. The ambient lights ride the GPU through XR.glow. Hooks into STORM_ISLES_GL's XR the
   way 20zzk3f..3j do (ends, tracks, zip, cap, ring, a chained under and glow), and the three new plays' XR.pl / XR.pfx (20zzk3e
   "v619 PL"). Without the painter (window.__BASP = 0) the pieces fall back to plain shapes drawn here. */
const BAS_RIDES = (() => {
  const G = typeof STORM_ISLES_GL !== 'undefined' ? STORM_ISLES_GL : null; if (!G || !G.XR || !G.kit) return null;
  const XR = G.XR, K = G.kit(), { scr, ride, cur, tT, still, sideOf, otherEnd, glowA, shadowE, petH, lowFx, onScr, TAU, clamp, lerp, hh } = K;
  const HAS_W = typeof window !== 'undefined';
  const MV = () => (still() ? 0 : 1);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  XR.pl = XR.pl || {}; XR.pfx = XR.pfx || {};

  /* ---------- the canvas sprites (light, rings, smoke: baked once with plain 2D) ---------- */
  const SPR = new Map();
  const mk = (key, w, h, f) => { let s = SPR.get(key); if (s !== undefined) return s; s = null; try { if (typeof document !== 'undefined') { const R = 80, cv = document.createElement('canvas'); cv.width = Math.ceil(w * R); cv.height = Math.ceil(h * R); const g = cv.getContext('2d'); g.scale(R, R); f(g); s = { cv, w, h }; } } catch (e) { s = null; } SPR.set(key, s); return s; };
  const put = (c, s, x, y, T, ax, ay) => { if (s) c.drawImage(s.cv, x - ax * T, y - ay * T, s.w * T, s.h * T); };
  const putA = (c, s, x, y, T, ax, ay, a) => { if (!s || !(a > 0.004)) return; const ga = c.globalAlpha; c.globalAlpha = ga * Math.min(1, a); c.drawImage(s.cv, x - ax * T, y - ay * T, s.w * T, s.h * T); c.globalAlpha = ga; };
  const putWH = (c, s, x, y, w, h, a) => { if (!s || !(a > 0.004)) return; const ga = c.globalAlpha; c.globalAlpha = ga * Math.min(1, a); c.drawImage(s.cv, x - w / 2, y - h / 2, w, h); c.globalAlpha = ga; };
  const lit = (c, f) => { c.globalCompositeOperation = 'lighter'; f(); c.globalCompositeOperation = 'source-over'; };
  const RGBA = new Map(), rgba = (rgb, a) => { const q = Math.round(clamp(a, 0, 1) * 40), k = rgb + q; let v = RGBA.get(k); if (!v) { v = `rgba(${rgb},${(q / 40).toFixed(3)})`; if (RGBA.size < 800) RGBA.set(k, v); } return v; };   // (the alpha quantised to 1/40: one string per tint, no new string a frame)
  const st0 = (E, dev) => { const st = dev.st || {}, side = sideOf(E, dev), here = st.at === side; return { st, here, ch: here && (st.mode === 'brew' || st.mode === 'charge') ? clamp(st.charge || 0, 0, 1) : 0, fl: here && st.mode === 'fly' ? 1 : 0, ld: (st.land || 0) * (st.at !== side ? 1 : 0) }; };
  const riding = (X, dev) => { const R = ride(cur(X)); return R && R.dev === dev ? R : null; };
  const poly = (g, P) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
  const twinkle = (c, x, y, r, a) => { if (a <= 0.02) return; c.globalAlpha = clamp(a, 0, 1); c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.2, y); c.lineTo(x, y + r); c.lineTo(x - r * 0.2, y); c.closePath(); c.fill(); c.beginPath(); c.moveTo(x - r, y); c.lineTo(x, y + r * 0.2); c.lineTo(x + r, y); c.lineTo(x, y - r * 0.2); c.closePath(); c.fill(); c.globalAlpha = 1; };
  const SP = [0, 0], sp = (X, x, y, z) => { SP[0] = X.sx(x); SP[1] = X.sy(y) - z * X.Tz(); return SP; };   // (a screen point into one array: no allocation)
  const ZP = { x: 0, y: 0, z: 0 }, zpt = (d, u) => { ZP.x = lerp(d.a.x, d.b.x, u); ZP.y = lerp(d.a.y, d.b.y, u); ZP.z = lerp(d.a.z || 0.9, d.b.z || 0.9, u) + 1.6 * u * (1 - u); return ZP; };   // (the zoom route's point, as 20zzk3d's zoomPt)
  const CPt = { x: 0, y: 0, z: 0 }, cpt = (d, u) => { const a = d.a, b = d.b; CPt.x = lerp(a.tx, b.tx, u); CPt.y = lerp(a.ty, b.ty, u); CPt.z = lerp(a.z, b.z, u) - (d.sag || 0.8) * 4 * u * (1 - u); return CPt; };   // (the cable's point, as 20zzk3d's cablePt)
  // (a soft puff of smoke or dust, baked once a tint)
  const puffSpr = rgb => mk('bpuf' + rgb, 1, 1, g => { const gr = g.createRadialGradient(0.45, 0.42, 0.02, 0.5, 0.5, 0.5); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.5, `rgba(${rgb},.5)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, 1, 1); });
  const mist = (c, rgb, x, y, r, a) => { const s = puffSpr(rgb); if (!s || a <= 0.02) return; const ga = c.globalAlpha; c.globalAlpha = clamp(a, 0, 1); c.drawImage(s.cv, x - r, y - r, r * 2, r * 2); c.globalAlpha = ga; };

  /* ---------- the palette ---------- */
  const OCH = '161,142,101', OCHH = '238,214,160', CALH = '246,242,228', MRED = '191,103,93', MREDH = '232,150,128', LAV = '210,206,246', EMB = '255,176,112', WAT = '214,240,248', INKS = 'rgba(22,16,20,.85)';
  const LACC = { clo: OCHH, crt: LAV, snc: MREDH };   // (each land's own light)
  const LOF = { clst: 'clo', cloister: 'clo', calc: 'crt', courtyard: 'crt', sanc: 'snc', sanctuary: 'snc' };
  let LAST = 'clo';   // (the stones caps' hook gets no X: they take the land last drawn)
  const GLK = { clo: 0.5, crt: 0.8, snc: 1 }, gla = (c, x, y, r, rgb, a) => glowA(c, x, y, r, rgb, a * GLK[LAST]);   // (additive light is gentler on the pale cloister: it would wash out to white)
  const landOf = X => { const S = X ? cur(X) : null, l = S && S.I ? LOF[S.I.land] : null; if (l) LAST = l; return LAST; };
  const BR = new Set(['brope', 'stairs', 'banfly', 'plift', 'bjet', 'shbnc', 'veil', 'arcr', 'horn', 'beam', 'cens', 'lid', 'gaze']);

  /* ---------- the painter (the rift's own software shading, BELPROPS.kit + BAS_PROPS.kitx): each piece painted once a land ---------- */
  const DBG = { T: 0 }, PP = 80, PNT = new Map(), PST = { n: 0, ms: 0, fail: 0 };
  const PK = () => { try { if (!HAS_W || window.__BASP === 0 || window.__BELP === 0) return null; const B = window.BELPROPS, Y = window.YUG_PROPS, A = window.BAS_PROPS; return B && B.kit && Y && Y.kitx && A && A.kitx && A.kitx.setKit ? { K: B.kit, X: Y.kitx, A: A.kitx } : null; } catch (e) { return null; } };
  /* paint(key, L, box [x0, y0, x1, y1] tiles about the feet, fn(K, S, X, A, L)) -> { cv, ax, ay, P } or null */
  const paint = (key, L, box, fn, P) => { const k = key + '|' + L; let s = PNT.get(k); if (s !== undefined) return s; const Q = PK(); if (!Q || typeof document === 'undefined') return null;
    s = null; const t0 = now(); let S = null; P = P || PP;
    try { Q.A.setKit(Q.K); S = Q.K.surface(box[0], box[1], box[2], box[3], P); Q.A.lit(Q.K, L, () => { fn(Q.K, S, Q.X, Q.A, L); S.unlock(); }); Q.K.ink(S, Q.A.INK[L] || Q.A.INK.clo, 0.42);
      const cv = document.createElement('canvas'); cv.width = S.w; cv.height = S.h; cv.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = S.cv.height = 1; s = { cv, ax: S.ax, ay: S.ay, P }; }
    catch (e) { s = null; PST.fail++; if (S) S.cv.width = S.cv.height = 1; }
    PST.n++; PST.ms += now() - t0; PNT.set(k, s); return s; };
  /* draw a painted piece with its feet at (x, y), sc screen px a painted tile; fx -1 mirrors it; rot about the feet */
  const pput = (c, s, x, y, sc, fx, rot, sy) => { if (!s) return false; const f = sc / s.P, w = s.cv.width * f, h = s.cv.height * f;
    if ((fx || 1) === 1 && !rot && (sy || 1) === 1) { c.drawImage(s.cv, x - s.ax * f, y - s.ay * f, w, h); return true; }
    c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(fx || 1, sy || 1); c.drawImage(s.cv, -s.ax * f, -s.ay * f, w, h); c.restore(); return true; };
  const pputA = (c, s, x, y, sc, a, fx, rot, sy) => { if (!s || !(a > 0.004)) return; const ga = c.globalAlpha; c.globalAlpha = ga * Math.min(1, a); pput(c, s, x, y, sc, fx, rot, sy); c.globalAlpha = ga; };
  // (one of the land's own props, BAS_PROPS.piece, at a small scale; false when it cannot be drawn)
  const prop = (c, name, v, x, y, T, s, L, flip) => { try { return HAS_W && window.BAS_PROPS ? window.BAS_PROPS.piece(c, name, v, x, y, T, { s, L, flip }) : false; } catch (e) { return false; } };
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /* a friendly iris (the rides' eyes are not the hostile red gaze): ochre gold fibres, a dark ring, a round calcite-lit pupil */
  const irisGold = (M, dx, dy, A) => { const r = Math.hypot(dx, dy * 1.1), an = Math.atan2(dy, dx), fib = 0.78 + 0.22 * Math.sin(an * 21 + r * 9);
    M.r = 0.78 * fib; M.g = 0.6 * fib; M.b = 0.3 * fib; M.rg = 0.1; M.cc = 1; M.mt = 0; if (r > 0.7) { const k = ss(0.7, 0.95, r); M.r *= 1 - 0.65 * k; M.g *= 1 - 0.65 * k; M.b *= 1 - 0.6 * k; }
    if (r < 0.3) { M.r = 0.06; M.g = 0.05; M.b = 0.05; } M.er += 0.12 * (1 - r); M.eg += 0.08 * (1 - r); M.eb += 0.03 * (1 - r); };
  /* an eye: the calcite lids (eyeM) parting by o over the gold iris; dx, dy over the almond -1..1 */
  const eyeOpen = (A, K, dx, dy, sd, o, tone) => { if (o > 0.02 && Math.abs(dy) < o * 0.82 * (1 - dx * dx)) { A.eyeM(dx, dy, sd, tone || 1, 0); irisGold(K.M, dx * 0.9, dy / Math.max(0.25, o), A); return; } A.eyeM(dx, dy, sd, tone || 1, 0);
    if (o > 0.02) { const lid = o * 0.82 * (1 - dx * dx), rimL = Math.abs(Math.abs(dy) - lid); if (rimL < 0.09) { K.M.ao *= 0.7 + rimL * 3; } } };
  const almondPts = (cx, cy, w, hg, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n; o.push([cx - w / 2 + w * t, cy - hg * 4 * t * (1 - t)]); } for (let i = n - 1; i > 0; i--) { const t = i / n; o.push([cx - w / 2 + w * t, cy + hg * 4 * t * (1 - t)]); } return o; };

  /* ======================= the daises: every end stands on one, in its land's stone ======================= */
  /* clo: a calcite drum on a basalt foot, an ochre band, a carved closed eye on its top; crt: navy court stone rimmed in calcite;
     snc: worked basalt inlaid with an ochre ring and a muted red seam */
  const daisSpr = L => paint('dais', L, [-0.92, -0.62, 0.92, 0.42], (K, S, X, A) => { const sd = 7 + (L === 'crt' ? 30 : L === 'snc' ? 60 : 0), R0 = 0.72, H0 = 0.06, H1 = 0.17;
    K.contact(S, 0, 0.06, 0.92, 0.34, 0.6);
    K.rev(S, 0, 0, h => R0 + 0.08 - h * 0.4, 0, H0, { mat: (u, h) => A.basM(u * 3, h * 3, sd, 0.9, false) }); S.unlock();   // (a black foot)
    const side = (u, h) => { if (L === 'crt') { A.navyM(u * 2.5, h * 3, sd + 1, 1.1); if (h > H1 - 0.03) A.calcM(u * 3, h * 3, sd + 2, 0.95); }
      else { A.basM(u * 2.5, h * 3, sd + 1, L === 'snc' ? 1.2 : 1.1, true); if (Math.abs(h - 0.115) < 0.014) A.ochM(u * 3, h, sd, 1.1, true); } };   // (the cloister's and the sanctuary's a band of worked basalt, an ochre line)
    const top = (x, h1, ao, a, b, c2, ey) => { const v = (ey || 0) * R0, r = Math.hypot(x, v) / R0, M = K.M;
      if (L === 'clo') A.calcM(x * 2, v * 2, sd + 3, 1.02, { smooth: true }); else if (L === 'crt') A.navyM(x * 2, v * 2, sd + 3, 1.25); else A.basM(x * 2, v * 2, sd + 3, 1.3, true);
      if (r > 0.9) { if (L === 'crt') A.calcM(x * 4, v * 4, sd, 1.0); else A.ochM(x * 4, v * 4, sd, 1.05, true); }   // (a rim of ochre, the court's of calcite)
      else if (Math.abs(r - 0.7) < 0.03) { if (L === 'snc') { M.r = 0.5; M.g = 0.22; M.b = 0.19; } else A.ochM(x * 4, v * 4, sd, 0.9, true); }   // (an inner ring: the sanctuary's muted red)
      else if (r > 0.86) M.ao *= 0.7;
      for (let k = 0; k < 8; k++) { const an = k / 8 * TAU + 0.39, px = Math.cos(an) * R0 * 0.8, py = Math.sin(an) * R0 * 0.8; if (Math.hypot(x - px, v - py) < 0.03) A.ochM(x, v, sd, 1.3, true); } };   // (eight ochre studs)
    K.rev(S, 0, 0, h => R0, H0, H1, { mat: side, top: true, capMat: top }); S.unlock();
    const c = S.c, k2 = K.K || 0.34; c.save(); c.strokeStyle = L === 'clo' ? 'rgba(70,52,34,.75)' : 'rgba(10,8,12,.8)'; c.lineWidth = 0.022; c.lineCap = 'round'; const ty = -H1, ew = 0.34;   // (a closed eye cut in its top)
    c.beginPath(); c.moveTo(-ew, ty); c.quadraticCurveTo(0, ty + ew * 0.42 * k2 * 2, ew, ty); c.stroke(); c.beginPath(); c.moveTo(-ew, ty); c.quadraticCurveTo(0, ty - ew * 0.5 * k2 * 2, ew, ty); c.globalAlpha = 0.45; c.stroke(); c.globalAlpha = 1;
    for (const u of [-0.5, -0.17, 0.17, 0.5]) { const x0 = u * ew * 1.6, y0 = ty + ew * 0.42 * k2 * 2 * (1 - u * u * 0.9) * 0.5 + 0.005; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + u * 0.05, y0 + 0.07); c.stroke(); } c.restore(); });
  const DAIS_TOP = 0.17;   // (its top over the feet, tiles)
  const daisPlain = (c, x, y, T, L) => { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x, y + T * 0.05, T * 0.78, T * 0.28, 0, 0, TAU); c.fill(); c.fillStyle = L === 'crt' ? '#3E4058' : L === 'snc' ? '#26262C' : '#B8B09A'; c.beginPath(); c.ellipse(x, y - T * 0.04, T * 0.62, T * 0.22, 0, 0, TAU); c.fill(); c.fillRect(x - T * 0.62, y - T * 0.17, T * 1.24, T * 0.13);
    c.fillStyle = L === 'crt' ? '#565A78' : L === 'snc' ? '#34343C' : '#D8D1BB'; c.beginPath(); c.ellipse(x, y - T * 0.17, T * 0.62, T * 0.21, 0, 0, TAU); c.fill(); c.strokeStyle = rgba(OCH, 0.9); c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); c.ellipse(x, y - T * 0.17, T * 0.52, T * 0.17, 0, 0, TAU); c.stroke(); };
  const deck = (c, X, x, y, T, k, L) => { L = L || landOf(X); DBG.T = T; if (!pput(c, daisSpr(L), x, y, T)) daisPlain(c, x, y, T, L); const yt = y - T * DAIS_TOP;
    if (k > 0.02) lit(c, () => { c.strokeStyle = rgba(LACC[L], 0.3 + 0.55 * k); c.lineWidth = Math.max(1, T * 0.035); c.beginPath(); c.ellipse(x, yt, T * 0.6, T * 0.2, 0, 0, TAU); c.stroke(); });
    return yt; };

  /* ======================= brope: the bell rope (Outer Cloister, chain) ======================= */
  /* a bronze bell: waist, shoulder, sound bow and lip, a calcite yoke over its crown (rev solid; feet line at its lip) */
  const bellSpr = (L, big) => paint(big ? 'bellB' : 'bell', L, [-0.62, -1.18, 0.62, 0.12], (K, S, X, A) => { const sd = 41 + (big ? 7 : 0);
    const prof = h => { const u = h / 0.92; return u < 0.08 ? 0.5 - u * 0.6 : u < 0.22 ? 0.452 - (u - 0.08) * 0.9 : u < 0.86 ? 0.326 - (u - 0.22) * 0.12 + 0.03 * Math.sin((u - 0.22) * 4.9) : Math.max(0.02, 0.27 * Math.sqrt(Math.max(0, 1 - (u - 0.86) / 0.14))); };
    K.rev(S, 0, 0, prof, 0, 0.92, { mat: (u, h, ao, inside) => { K.bronze(u * 2, h * 2, ao, sd, h < 0.1 ? 0.6 : 0.15, inside, 0); const M = K.M; if (Math.abs(h - 0.16) < 0.014 || Math.abs(h - 0.66) < 0.012) { M.fr *= 1.25; M.fg *= 1.2; M.fb *= 1.1; M.rg *= 0.8; } } }); S.unlock();
    K.rbox(S, 0, -0.9, 0.2, 0.06, 0, 0.1, 0.02, (f, u, vv) => A.calcM(u * 3, vv * 3, sd + 3, 0.95)); S.unlock();   // (the calcite headstock)
    K.tube(S, [[-0.05, -1.02], [-0.03, -1.12], [0.03, -1.12], [0.05, -1.02]], 0.022, 0.022, (t, s2) => K.bronze(t, s2, 0.8, sd + 2, 0.5, false, 0)); S.unlock(); });
  /* a calcite arch: two narrow pillars on basalt feet, a black lintel banded in ochre (its feet at the middle) */
  const archSpr = L => paint('barch', L, [-0.75, -2.15, 0.75, 0.3], (K, S, X, A) => { const sd = 51, H = 1.72;
    K.contact(S, 0, 0.04, 0.78, 0.22, 0.5);
    for (const sx of [-0.52, 0.52]) { K.rbox(S, sx, 0.03, 0.13, 0.11, 0, 0.16, 0.02, (f, u, vv) => A.basM(u * 3, vv * 3, sd, 1, f === 't')); S.unlock();
      K.rbox(S, sx, 0.02, 0.075, 0.065, 0.16, H, 0.015, (f, u, vv) => { A.calcM(u * 2.5, vv * 1.4, sd + sx * 3, 1); if ((vv - 0.16) % 0.42 < 0.016) K.M.ao *= 0.7; if (Math.abs(vv - (H - 0.16)) < 0.02) A.ochM(u * 3, vv, sd, 1, true); }); S.unlock(); }
    K.rbox(S, 0, 0.02, 0.68, 0.1, H, H + 0.2, 0.025, (f, u, vv) => { A.basM(u * 2, vv * 2, sd + 5, 1.1, true); if (f === 'f' && Math.abs(vv - H - 0.1) < 0.025) A.ochM(u * 3, vv, sd, 1.1, true); }); S.unlock();
    A.eyeStone(K, S, 0, -(H + 0.1), 0.26, sd + 7, { tone: 1.05 }); });
  /* the sally: a woolly grip of muted red with ochre bands where the rope is held */
  const sallySpr = () => mk('bsally', 0.3, 0.62, g => { const cx = 0.15;
    let gr = g.createLinearGradient(cx - 0.12, 0, cx + 0.12, 0); gr.addColorStop(0, '#5A2622'); gr.addColorStop(0.45, '#BF675D'); gr.addColorStop(1, '#4A1E1A'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(cx - 0.05, 0.02); g.quadraticCurveTo(cx - 0.13, 0.22, cx - 0.1, 0.44); g.quadraticCurveTo(cx, 0.52, cx + 0.1, 0.44); g.quadraticCurveTo(cx + 0.13, 0.22, cx + 0.05, 0.02); g.closePath(); g.fill(); g.strokeStyle = INKS; g.lineWidth = 0.014; g.stroke();
    g.strokeStyle = '#C8B07A'; g.lineWidth = 0.028; for (const y of [0.12, 0.3]) { g.beginPath(); g.moveTo(cx - 0.11, y); g.quadraticCurveTo(cx, y + 0.03, cx + 0.11, y); g.stroke(); }
    g.strokeStyle = 'rgba(255,230,220,.35)'; g.lineWidth = 0.012; for (let k = 0; k < 6; k++) { const x = cx - 0.07 + k * 0.028; g.beginPath(); g.moveTo(x, 0.05); g.lineTo(x + 0.006, 0.42); g.stroke(); }   // (wool)
    g.strokeStyle = '#7A3A30'; g.lineWidth = 0.016; for (let k = 0; k < 7; k++) { const x = cx - 0.08 + k * 0.027; g.beginPath(); g.moveTo(x, 0.46); g.lineTo(x + (k - 3) * 0.008, 0.6); g.stroke(); } });   // (its tassel)
  const ROPE_D = [1, 1];
  /* a twisted hemp rope from (x0, y0) to (x1, y1): a dark core, a pale twist laid in short dashes */
  const rope = (c, x0, y0, x1, y1, T, k) => { const w = Math.max(1.5, T * 0.065 * (k || 1)); c.lineCap = 'round'; c.strokeStyle = '#3A2A1C'; c.lineWidth = w + Math.max(1, T * 0.025); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = '#A88A5E'; c.lineWidth = w; c.stroke();
    ROPE_D[0] = Math.max(2, T * 0.07); ROPE_D[1] = Math.max(2, T * 0.07); c.setLineDash(ROPE_D); c.strokeStyle = '#D8C08A'; c.lineWidth = w * 0.45; c.stroke(); c.setLineDash([]); };
  const NO_D = []; const noDash = c => c.setLineDash(NO_D);
  XR.ends.brope = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), R = riding(X, dev), side = sideOf(E, dev), O = otherEnd(E, dev), ux = Math.sign(X.sx(O.tx) - X.sx(E.tx)) || 1, yt = deck(c, X, x, y, T, 0, L);
    const ax = x - ux * T * 0.08, ay = yt - T * 0.18, sc = T * 0.78; if (!pput(c, archSpr(L), ax, ay, sc)) { c.fillStyle = '#D8D1BB'; c.fillRect(ax - sc * 0.6, ay - sc * 1.72, sc * 0.14, sc * 1.72); c.fillRect(ax + sc * 0.46, ay - sc * 1.72, sc * 0.14, sc * 1.72); c.fillStyle = '#242428'; c.fillRect(ax - sc * 0.68, ay - sc * 1.92, sc * 1.36, sc * 0.2); }
    const near = R && (R.from === side || (R.kind === 'zip' && (R.u || 0) > 0.85 && R.from !== side)), sw = mv ? Math.sin(t * (near ? 4.2 : 1.3) + E.x) * (near ? 0.22 : 0.05) : 0, hy = ay - sc * 1.72, by = hy + sc * 0.62;
    c.strokeStyle = '#3A2A1C'; c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); c.moveTo(ax, hy); c.lineTo(ax + Math.sin(sw) * sc * 0.4, hy + Math.cos(sw) * sc * 0.4); c.stroke();
    const b = bellSpr(L, false); if (b) pput(c, b, ax + Math.sin(sw) * sc * 0.95, hy + Math.cos(sw) * sc * 0.95 + sc * 0.02, sc * 0.5, 1, -sw);
    if (near && mv) lit(c, () => { for (let i = 0; i < 2; i++) { const f = (t * 1.4 + i / 2) % 1; c.strokeStyle = rgba(OCHH, (1 - f) * 0.6); c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); c.ellipse(ax, by, T * (0.25 + 0.7 * f), T * (0.1 + 0.28 * f), 0, 0, TAU); c.stroke(); } });   // (it rings as the pet goes or comes)
    lit(c, () => gla(c, ax, by, T * 0.6, OCHH, near ? 0.3 : 0.12)); };
  XR.zip.brope = (c, X, dev, T, R, me) => { const t = tT(X), mv = MV(), L = landOf(X), st = dev.st || {}, rd = R && R.dev === dev && R.kind === 'zip' && me, hot = rd && R.pumped ? 1 : 0, sw = rd ? (R.sway || 0) : 0, lo = lowFx();
    const P = sp(X, (dev.a.tx + dev.b.tx) / 2, (dev.a.ty + dev.b.ty) / 2, Math.max(dev.a.z, dev.b.z) + 1.4 + dev.len * 0.22), hx = P[0], hy = P[1];
    let qx, qy; if (rd) { qx = X.sx(me.x); qy = X.sy(me.y) - ((me.z || 0) + petH(me) * 0.9) * T; } else { const Q = cpt(dev, clamp(st.u ?? 0.5, 0, 1)); qx = X.sx(Q.x); qy = X.sy(Q.y) - Q.z * T; }
    const L2 = Math.hypot(qx - hx, qy - hy) || 1, ang = Math.atan2(qx - hx, qy - hy), sc = T * 1.05;
    /* the two ropes it hangs from, up to the arches' lintels at the ends */
    for (const E of [dev.a, dev.b]) { const O = otherEnd(E, dev), ux = Math.sign(X.sx(O.tx) - X.sx(E.tx)) || 1, ex = X.sx(E.x) - ux * T * 0.08, ey = X.sy(E.y) - T * (DAIS_TOP + 0.18) - T * 0.78 * 1.8;
      c.strokeStyle = 'rgba(30,20,14,.85)'; c.lineWidth = Math.max(1.5, T * 0.05); c.beginPath(); c.moveTo(ex, ey); c.quadraticCurveTo((ex + hx) / 2, (ey + hy) / 2 + T * 0.5, hx, hy - sc * 0.98); c.stroke(); c.strokeStyle = '#A88A5E'; c.lineWidth = Math.max(1, T * 0.028); c.stroke(); }
    const rk = clamp(ang * 0.35, -0.5, 0.5) + (mv ? Math.sin(t * 1.1) * 0.03 : 0);   // (the bell rocks with the rope)
    lit(c, () => gla(c, hx, hy - sc * 0.4, T * (1.3 + 0.6 * hot), OCHH, 0.16 + 0.28 * hot));
    const b = bellSpr(L, true); if (!pput(c, b, hx, hy, sc, 1, -rk)) { c.fillStyle = '#8A6A30'; c.beginPath(); c.moveTo(hx - sc * 0.5, hy); c.quadraticCurveTo(hx - sc * 0.3, hy - sc, hx, hy - sc * 0.95); c.quadraticCurveTo(hx + sc * 0.3, hy - sc, hx + sc * 0.5, hy); c.fill(); }
    const lx = hx + Math.sin(-rk) * sc * 0.08, ly = hy - sc * 0.06; c.fillStyle = '#4A3418'; c.beginPath(); c.arc(lx + Math.sin(ang) * T * 0.05, ly + T * 0.04, Math.max(1.5, T * 0.07), 0, TAU); c.fill();   // (the clapper's ball under the lip)
    rope(c, lx, ly, qx, qy, T, 1);
    if (hot && mv) lit(c, () => { for (let i = 0; i < 3; i++) { const f = (t * 1.6 + i / 3) % 1; c.strokeStyle = rgba(OCHH, (1 - f) * (1 - f) * 0.6); c.lineWidth = Math.max(1, T * 0.035 * (1 - f * 0.5)); c.beginPath(); c.ellipse(hx, hy - sc * 0.4, T * (0.8 + 1.8 * f), T * (0.36 + 0.8 * f), 0, 0, TAU); c.stroke(); } });   // (the peal)
    const s = sallySpr(), gy = rd ? qy - T * 0.05 : qy; if (s) { c.save(); c.translate(qx, gy - T * 0.25); c.rotate(-ang * 0.6); c.drawImage(s.cv, -T * 0.15, 0, T * 0.3, T * 0.62); c.restore(); }
    if (!rd) lit(c, () => gla(c, qx, gy, T * 0.45, OCHH, 0.22 + (mv ? 0.1 * Math.sin(t * 2.4) : 0)));
    if (rd && mv && !lo && Math.abs(sw) > 0.2) { c.fillStyle = rgba(CALH, 0.9); for (let i = 0; i < 4; i++) { const k2 = (t * 1.3 + i / 4) % 1; c.globalAlpha = 1 - k2; c.beginPath(); c.arc(hx + (hh(i, 3, 9) - 0.5) * T * 0.8, hy + k2 * T * 0.9, Math.max(1, T * 0.03), 0, TAU); c.fill(); } c.globalAlpha = 1; }   // (dust shaken off the bell)
    return true; };

  /* ======================= stairs: the broken stair (Outer Cloister, stones) ======================= */
  /* a floating slab of a calcite stair: a tread and its riser, the back broken off rough, calcite drips under (three cuts) */
  const slabSpr = (L, v) => paint('slab' + v, L, [-0.66, -0.34, 0.66, 0.7], (K, S, X, A) => { const sd = 61 + v * 13, R = K.R1(63 + v), sx = v === 1 ? -1 : 1;   /* (its tread's top at the feet line: nothing stands above it, so the pet on it is never hidden) */
    X.lump(K, S, 0.04 * sx, 0.3, 0.42, 0.24, { amp: 0.3, fr: 3, sd: sd + 1, bump: 0.6, leaf: 7, flat: 0.8, mat: (dx, dy, ao, e, nz, wx, wy) => { A.calcM(wx * 3, wy * 3, sd + 2, 0.6); const M = K.M; M.r *= 0.92; M.g *= 0.88; M.b *= 0.8; } }); S.unlock();   // (the rough underside it broke from)
    K.rbox(S, -0.04 * sx, 0.2, 0.44, 0.1, -0.36, -0.2, 0.025, (f, u, vv) => { A.calcM(u * 3 + v, vv * 3, sd + 2, f === 't' ? 1.04 : 0.88); if (f === 'f' && Math.abs(vv + 0.27) < 0.01) A.ochM(u * 4, vv, sd, 1, true); }); S.unlock();   // (the step below it, jutting out)
    K.rbox(S, 0, 0.08, 0.5, 0.22, -0.2, 0, 0.03, (f, u, vv) => { A.calcM(u * 3 + v, vv * 3, sd, f === 't' ? 1.12 : 0.94); if (f === 'f' && Math.abs(vv + 0.06) < 0.012) A.ochM(u * 4, vv, sd, 1, true); }); S.unlock();   // (the tread the pet lands on)
    for (const [x, y, r] of [[0.5 * sx, -0.02, 0.09], [0.47 * sx, 0.12, 0.08], [-0.48 * sx, 0.2, 0.06]]) X.lump(K, S, x, y, r, r * 0.8, { amp: 0.45, fr: 4, sd: sd + 9 + x * 10, bump: 0.7, leaf: 10, mat: (dx, dy, ao, e, nz, wx, wy) => A.calcM(wx * 3, wy * 3, sd + 3, 0.82) }); S.unlock();   // (its broken ends)
    for (let i = 0; i < 2; i++) { const x = (i ? 0.18 : -0.14) * sx + (R() - 0.5) * 0.05; X.prism(K, S, x, 0.56, 0.035, 0.02, 0.01, 0.07 + R() * 0.06, Math.PI, (f, q, wt) => A.calcM(q + i, wt, sd + i, 0.8, { smooth: true })); } S.unlock();   // (two drips of calcite)
    const c = S.c; c.save(); c.strokeStyle = 'rgba(70,52,34,.7)'; c.lineWidth = 0.018; c.lineCap = 'round'; const ey = 0.165, ew = 0.13, ex = -0.12 * sx; c.beginPath(); c.moveTo(ex - ew, ey); c.quadraticCurveTo(ex, ey + 0.05, ex + ew, ey); c.stroke(); for (const u of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(ex + u * ew, ey + 0.025); c.lineTo(ex + u * ew * 1.3, ey + 0.06); c.stroke(); } c.restore(); });   // (a closed eye carved in its riser)
  XR.cap.stairs = (c, x, yt, rx, h, k, t, ph, T, X) => { const mv = MV(), L = landOf(X), v = Math.floor(ph * 7) % 3, y = yt + (mv ? Math.sin(t * 1.1 + ph) * T * 0.05 : 0), s = rx / 0.38, tl = mv ? Math.sin(t * 0.8 + ph * 2) * 0.03 : 0;
    c.fillStyle = 'rgba(20,14,18,.2)'; c.beginPath(); c.ellipse(x, yt + h, rx * 0.8, rx * 0.26, 0, 0, TAU); c.fill();   // (its shadow far below)
    lit(c, () => gla(c, x, y, rx * (1.3 + 1.1 * k), OCHH, 0.1 + 0.42 * k));
    if (!pput(c, slabSpr(L, v), x, y - s * 0.08, s, 1, tl)) { c.fillStyle = '#D8D1BB'; c.fillRect(x - rx, y - rx * 0.2, rx * 2, rx * 0.45); }
    if (k > 0.05) { c.strokeStyle = rgba(OCHH, k); c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); c.ellipse(x, y - rx * 0.05, rx * (1 + (1 - k) * 0.7), rx * 0.38 * (1 + (1 - k) * 0.7), 0, 0, TAU); c.stroke(); if (mv) { c.fillStyle = rgba(CALH, k * 0.9); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + ph; c.beginPath(); c.arc(x + Math.cos(a) * rx * (0.9 + (1 - k)), y + rx * 0.2 + (1 - k) * T * 0.4 + Math.sin(a) * rx * 0.2, Math.max(1, T * 0.035 * k), 0, TAU); c.fill(); } } }   // (a ring of light and grit shaken off)
    if (mv && !lowFx()) { c.fillStyle = rgba(CALH, 0.8); for (let i = 0; i < 2; i++) { const f = (t * 0.5 + i / 2 + ph * 0.13) % 1; c.globalAlpha = (1 - f) * 0.8; c.beginPath(); c.arc(x + (i ? 1 : -1) * rx * 0.4, y + rx * 0.45 + f * T * 0.9, Math.max(1, T * 0.025), 0, TAU); c.fill(); } c.globalAlpha = 1; } };   // (grit falling off it)
  /* the end: the foot of the broken stair, two steps going up and broken off, a slab of it laid on the dais */
  const stubSpr = L => paint('stub', L, [-0.8, -0.85, 0.8, 0.35], (K, S, X, A) => { const sd = 71;
    K.contact(S, 0, 0.03, 0.75, 0.25, 0.45);
    for (let i = 0; i < 3; i++) { K.rbox(S, 0.06 * i, -0.05 - i * 0.09, 0.56 - i * 0.12, 0.12, 0, 0.16 + i * 0.16, 0.025, (f, u, vv) => { A.calcM(u * 3 + i, vv * 3, sd + i, f === 't' ? 1.08 : 0.92); if (f === 'f' && Math.abs(vv - 0.08 - i * 0.16) < 0.012) A.ochM(u * 4, vv, sd, 1, true); }); S.unlock(); }
    X.lump(K, S, 0.42, -0.62, 0.12, 0.08, { amp: 0.4, fr: 4, sd: sd + 9, bump: 0.6, leaf: 9, mat: (dx, dy, ao, e, nz, wx, wy) => A.calcM(wx * 3, wy * 3, sd + 3, 0.8) }); S.unlock(); });
  XR.ends.stairs = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), S = st0(E, dev), k = Math.max(S.ch, S.ld), L = landOf(X), O = otherEnd(E, dev), ux = Math.sign(X.sx(O.x) - x) || 1, yt = deck(c, X, x, y, T, k, L);
    pput(c, stubSpr(L), x - ux * T * 0.12, yt - T * 0.06, T * 0.62, -ux);
    if (k > 0.03) lit(c, () => gla(c, x, yt - T * 0.2, T * (0.6 + 0.6 * k), OCHH, 0.2 + 0.4 * k));
    if (mv) { c.fillStyle = rgba(OCHH, 1); twinkle(c, x - ux * T * 0.35, yt - T * 0.55, T * 0.06, 0.4 + 0.4 * Math.sin(t * 2.2 + E.x)); } };

  /* ======================= the perches of the two fliers (banfly, veil): a calcite column up to the perch's height ======================= */
  const colSpr = L => paint('pcol', L, [-0.5, -2.1, 0.5, 0.3], (K, S, X, A) => { const sd = 81, H = 1.7;
    K.contact(S, 0, 0.04, 0.5, 0.18, 0.5);
    K.rbox(S, 0, 0.03, 0.26, 0.2, 0, 0.14, 0.03, (f, u, vv) => A.basM(u * 3, vv * 3, sd, 1, f === 't')); S.unlock();
    K.rev(S, 0, -0.02, h => 0.17 - 0.015 * Math.sin(h * 2.2), 0.14, H, { mat: (u, h) => { if (L === 'crt') A.navyM(u * 3, h * 2, sd + 1, 1.15); else A.calcM(u * 3, h * 1.6, sd + 1, 0.98); const r = (u * 6 + 50) % 1; if (r < 0.1) K.M.ao *= 0.78; if (Math.abs(h - H + 0.14) < 0.015) A.ochM(u * 3, h, sd, 1.05, true); } }); S.unlock();
    K.rev(S, 0, -0.02, h => 0.36 - (h - H) * 0.9, H, H + 0.12, { mat: (u, h) => A.calcM(u * 3, h * 3, sd + 3, 1.02), top: true, capMat: (x, h1, ao, a, b, c2, ey) => { A.calcM(x * 3, (ey || 0) * 3, sd + 4, 1.08, { smooth: true }); const r = Math.hypot(x, (ey || 0) * 0.36) / 0.36; if (Math.abs(r - 0.78) < 0.05) A.ochM(x * 4, ey || 0, sd, 1.1, true); } }); S.unlock(); });
  const COL_H = 1.82;   // (the column's painted height: drawn squashed to the perch's own height)
  const perch = (c, X, x, y, T, z, L) => { const s = colSpr(L), y0 = deck(c, X, x, y, T, 0, L), zt = Math.max(0.3, z) * T - (y - y0); y = y0;
    if (!pput(c, s, x, y, T, 1, 0, zt / (COL_H * T))) { c.fillStyle = '#B8B09A'; c.fillRect(x - T * 0.16, y - zt, T * 0.32, zt); c.fillStyle = '#D8D1BB'; c.beginPath(); c.ellipse(x, y - zt, T * 0.36, T * 0.13, 0, 0, TAU); c.fill(); }
    return y - zt; };
  const flash = (dev, E) => { const st = dev.st || {}; return E === dev.a ? st.flashA || 0 : st.flashB || 0; };

  /* ======================= banfly: the banner glider (Outer Cloister, flap) ======================= */
  /* the banner as cloth: a sheet hung from the crossbar at its pole's head (bx0, by0 the pole's end, bx1 its tip, dir the way back);
     stone, it hangs straight and stiff; cloth, it is blown back and up and ripples, snapping higher with each flap. Strips lit by slope */
  const BNX = new Float32Array(9), BNY = new Float32Array(9), BFX = new Float32Array(9), BFY = new Float32Array(9);
  const cloth = (c, bx0, by0, bx1, by1, len, T, t, beat, stone) => { const n = 8, blow = 1 - stone, ang = blow * (0.62 + 0.4 * beat), dx = bx1 - bx0, back = dx >= 0 ? 1 : -1, ca = Math.cos(ang), sa = Math.sin(ang);
    for (let i = 0; i <= n; i++) { const u = i / n, w = Math.sin(u * 4.6 - t * 10) * blow * T * 0.09 * (0.3 + u), L2 = len * (1 - 0.18 * u) * (1 + 0.05 * Math.sin(u * 6 + t * 5) * blow);
      BNX[i] = lerp(bx0, bx1, u); BNY[i] = lerp(by0, by1, u); BFX[i] = BNX[i] + back * sa * L2 + w * 0.3; BFY[i] = BNY[i] + ca * L2 + w; }
    const col = stone ? [184, 176, 154] : [228, 216, 190], mix = (k) => `rgb(${Math.round(lerp(184, col[0], 1) * k)},${Math.round(col[1] * k)},${Math.round(col[2] * k)})`;
    for (let i = 0; i < n; i++) { const sl = (BFY[i + 1] - BFY[i]) / (T * 0.1), k = clamp(0.84 - sl * 0.2 * back, 0.58, 1.1); c.fillStyle = mix(k); c.beginPath(); c.moveTo(BNX[i], BNY[i]); c.lineTo(BNX[i + 1] + back * 0.6, BNY[i + 1]); c.lineTo(BFX[i + 1] + back * 0.6, BFY[i + 1]); c.lineTo(BFX[i], BFY[i]); c.closePath(); c.fill(); }
    const band = (f0, f1, fill) => { c.fillStyle = fill; c.beginPath(); for (let i = 0; i <= n; i++) { const x = lerp(BNX[i], BFX[i], f0), y = lerp(BNY[i], BFY[i], f0); if (i) c.lineTo(x, y); else c.moveTo(x, y); } for (let i = n; i >= 0; i--) c.lineTo(lerp(BNX[i], BFX[i], f1), lerp(BNY[i], BFY[i], f1)); c.closePath(); c.fill(); };
    band(0.16, 0.23, 'rgba(161,142,101,.95)'); band(0.7, 0.75, 'rgba(161,142,101,.8)');   // (two ochre bands)
    { const mi = 4, ex = lerp(BNX[mi], BFX[mi], 0.46), ey = lerp(BNY[mi], BFY[mi], 0.46), ew = T * 0.2; c.strokeStyle = 'rgba(40,30,28,.8)'; c.lineWidth = Math.max(1, T * 0.025); c.beginPath(); c.moveTo(ex - ew, ey); c.quadraticCurveTo(ex, ey + ew * 0.5, ex + ew, ey); c.stroke(); for (const o of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(ex + o * ew, ey + ew * 0.22); c.lineTo(ex + o * ew * 1.25, ey + ew * 0.5); c.stroke(); } }   // (a closed eye woven in)
    c.fillStyle = 'rgba(191,103,93,.95)'; c.beginPath(); c.moveTo(BFX[0], BFY[0]); for (let i = 0; i <= n; i++) { c.lineTo(BFX[i], BFY[i]); if (i < n) { const mx = (BFX[i] + BFX[i + 1]) / 2, my = (BFY[i] + BFY[i + 1]) / 2; c.lineTo(mx + back * sa * T * 0.13, my + ca * T * 0.13); } } for (let i = n; i >= 0; i--) c.lineTo(lerp(BNX[i], BFX[i], 0.95), lerp(BNY[i], BFY[i], 0.95)); c.closePath(); c.fill();   // (a fringe of muted red points)
    c.strokeStyle = INKS; c.lineWidth = Math.max(1, T * 0.02); c.beginPath(); c.moveTo(BNX[0], BNY[0]); for (let i = 0; i <= n; i++) c.lineTo(BFX[i], BFY[i]); c.lineTo(BNX[n], BNY[n]); c.stroke(); };
  const poleLine = (c, x0, y0, x1, y1, T) => { c.lineCap = 'round'; c.strokeStyle = '#141216'; c.lineWidth = Math.max(2, T * 0.09); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = '#4A4650'; c.lineWidth = Math.max(1, T * 0.045); c.stroke(); c.fillStyle = '#C8A860'; for (const [px, py] of [[x0, y0], [x1, y1]]) { c.beginPath(); c.arc(px, py, Math.max(1.5, T * 0.06), 0, TAU); c.fill(); } };
  XR.ends.banfly = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), st = dev.st || {}, side = sideOf(E, dev), R = riding(X, dev), O = otherEnd(E, dev), ux = Math.sign(X.sx(O.x) - x) || 1, fl = flash(dev, E);
    const away = R && R.from === side && R.ph !== 'exit', back = R && R.from !== side && R.ph === 'exit';
    if (!away && !back) { if (!prop(c, 'stonebanner', 0, x - ux * T * 0.5, y - T * 0.05, T, 0.42, L, ux < 0)) poleLine(c, x - ux * T * 0.5, y, x - ux * T * 0.5, y - T * 1.8, T); }   // (the stone banner on its pole, waiting; taken while it flies)
    else { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x - ux * T * 0.5, y, T * 0.18, T * 0.07, 0, 0, TAU); c.fill(); c.fillStyle = '#242428'; c.fillRect(x - ux * T * 0.5 - T * 0.09, y - T * 0.12, T * 0.18, T * 0.12); }   // (its empty socket)
    const top = perch(c, X, x, y, T, E.z || 0.9, L);
    lit(c, () => gla(c, x, top - T * 0.1, T * 0.9, OCHH, 0.12 + 0.5 * fl + (st.mode === 'ready' && st.at === side ? 0.2 : 0)));
    if (mv && !lowFx()) { c.fillStyle = rgba(OCHH, 1); for (let i = 0; i < 2; i++) { const f = (t * 0.35 + i / 2 + E.x * 0.1) % 1; twinkle(c, x + Math.sin(t + i * 3) * T * 0.4, top - T * (0.3 + 1.1 * f), T * 0.06, (1 - f) * 0.7); } } };
  /* a prayer light: a little calcite cup with an ochre flame, drifting (the flier's stars) */
  const prayerSpr = () => mk('bpray', 0.6, 0.8, g => { const cx = 0.3;
    let gr = g.createRadialGradient(cx, 0.36, 0.01, cx, 0.4, 0.3); gr.addColorStop(0, 'rgba(255,236,190,.75)'); gr.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, 0.6, 0.8);
    gr = g.createRadialGradient(cx - 0.02, 0.32, 0.005, cx, 0.36, 0.13); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.4, '#FFE6A8'); gr.addColorStop(1, 'rgba(232,160,80,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(cx - 0.08, 0.5); g.quadraticCurveTo(cx - 0.1, 0.36, cx, 0.16); g.quadraticCurveTo(cx + 0.1, 0.36, cx + 0.08, 0.5); g.closePath(); g.fill();   // (the flame)
    gr = g.createLinearGradient(cx - 0.14, 0, cx + 0.14, 0); gr.addColorStop(0, '#8A8070'); gr.addColorStop(0.4, '#F4EEDC'); gr.addColorStop(1, '#9A9080'); g.fillStyle = gr; g.beginPath(); g.moveTo(cx - 0.15, 0.5); g.quadraticCurveTo(cx - 0.12, 0.64, cx, 0.66); g.quadraticCurveTo(cx + 0.12, 0.64, cx + 0.15, 0.5); g.closePath(); g.fill(); g.strokeStyle = INKS; g.lineWidth = 0.014; g.stroke();   // (the calcite cup)
    g.fillStyle = '#A18E65'; g.fillRect(cx - 0.15, 0.49, 0.3, 0.025); g.strokeStyle = 'rgba(80,66,40,.8)'; g.lineWidth = 0.01; g.beginPath(); g.moveTo(cx - 0.05, 0.57); g.quadraticCurveTo(cx, 0.6, cx + 0.05, 0.57); g.stroke(); });
  /* the motes of the veil: a pale ball of light, a cross glint */
  const moteSpr = () => mk('bmote', 0.6, 0.6, g => { let gr = g.createRadialGradient(0.3, 0.3, 0.01, 0.3, 0.3, 0.3); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(232,228,255,.9)'); gr.addColorStop(0.55, 'rgba(201,197,236,.35)'); gr.addColorStop(1, 'rgba(201,197,236,0)'); g.fillStyle = gr; g.fillRect(0, 0, 0.6, 0.6);
    g.fillStyle = 'rgba(255,255,255,.95)'; poly(g, [[0.3, 0.02], [0.32, 0.28], [0.58, 0.3], [0.32, 0.32], [0.3, 0.58], [0.28, 0.32], [0.02, 0.3], [0.28, 0.28]]); g.fill(); g.strokeStyle = 'rgba(40,36,80,.5)'; g.lineWidth = 0.01; g.beginPath(); g.arc(0.3, 0.3, 0.08, 0, TAU); g.stroke(); });
  /* the fliers' stars drawn (as 20zzk3e's plain over-layer, in the rides' own tokens): taken ones pop, passed ones fall, the next one lit */
  const ringSpr = rgb => mk('bring' + rgb, 1, 1, g => { g.strokeStyle = `rgba(${rgb},.95)`; g.lineWidth = 0.05; g.beginPath(); g.arc(0.5, 0.5, 0.44, 0, TAU); g.stroke(); g.strokeStyle = `rgba(${rgb},.3)`; g.lineWidth = 0.14; g.stroke(); });
  const flyStars = (c, X, T, R, t, mv, tok, acc) => { let nx = null; for (const s of R.stars) if (!s.st) { nx = s; break; }
    for (let i = 0; i < R.stars.length; i++) { const s = R.stars[i], P = sp(X, s.x, s.y, s.z), px = P[0], py = P[1];
      if (s.st === 1) { const a = clamp((t - s.t) / 0.45, 0, 1); if (a >= 1) continue; putWH(c, ringSpr(acc), px, py, T * (0.6 + 1.8 * a), T * (0.6 + 1.8 * a), 1 - a); putA(c, tok, px, py - a * T * 0.6, T * (1 + 0.5 * a), 0.5, 0.5, 1 - a); continue; }
      if (s.st === 2) { const a = clamp((t - s.t) / 0.6, 0, 1); if (a >= 1) continue; putA(c, tok, px, py + a * T * 0.7, T * 0.7, 0.5, 0.5, 0.45 * (1 - a)); continue; }
      const on = s === nx, k = (on ? 1.25 : 0.9) * (mv ? 1 + 0.08 * Math.sin(t * 6 + i * 1.7) : 1), bob = mv ? Math.sin(t * 2 + i * 2.1) * T * 0.06 : 0;
      if (on) { lit(c, () => gla(c, px, py + bob, T * 1.0, acc, 0.45)); putWH(c, ringSpr(acc), px, py + bob, T * 1.15 * k, T * 1.15 * k, 0.8); }
      putA(c, tok, px, py + bob, T * k, 0.5, 0.5, on ? 1 : 0.78); } };
  /* the banner flown: the pole held over the pet's head, the stone sheet softening into cloth and blown back, snapping up as it flaps */
  XR.pl.banfly = { under(c, X, S, T, R, me, t, mv) { if (!me || !(R.ph === 'zoom' || R.ph === 'enter' || R.ph === 'exit')) return false; const gx = X.sx(me.x), gy = X.sy(me.y) - (me.z || 0) * T, ph = petH(me), dir = R.dirX || 1;
      const soft = R.ph === 'zoom' ? clamp(R.t / 0.35, 0, 1) : R.ph === 'enter' ? 0 : 1 - clamp(R.t / 0.3, 0, 1), fp = R.fp || 0, beat = mv ? 0.5 + 0.5 * Math.sin(R.wp || 0) : 0.3, tilt = 0.28 + 0.1 * fp;
      const hx = gx + dir * T * 0.22, hy = gy - ph * T * 0.62, tx = hx + dir * Math.sin(tilt) * T * 1.9, ty = hy - Math.cos(tilt) * T * 1.9;   // (the pole: held at the pet's paws, leaning forward over its head)
      const bx0 = lerp(hx, tx, 0.93), by0 = lerp(hy, ty, 0.93), bx1 = bx0 - dir * T * 1.05, by1 = by0 + T * 0.05;   // (the crossbar at its head, reaching back)
      cloth(c, bx0, by0, bx1, by1, T * (1.3 + 0.12 * fp), T, mv ? t : 0, beat * (0.4 + 0.6 * fp) + fp * 0.4, 1 - soft);
      poleLine(c, hx - dir * T * 0.08, hy + T * 0.3, tx, ty, T); poleLine(c, bx0 + dir * T * 0.04, by0, bx1, by1, T);
      if (soft > 0.5 && mv && !lowFx()) lit(c, () => { for (let k = 0; k < 3; k++) { const f = (t * 2 + k / 3) % 1; gla(c, bx1 - dir * T * (0.6 + 1.2 * f), by1 + T * (0.7 + 0.3 * Math.sin(k + t * 3)), T * 0.28, OCHH, (1 - f) * 0.4); } });   // (warm light shed off its tail)
      return true; },
    over(c, X, S, T, R, me, t, mv) { const tok = prayerSpr(); flyStars(c, X, T, R, t, mv, tok, OCHH); if (me && (R.ph === 'zoom' || R.ph === 'enter')) { const gx = X.sx(me.x), gy = X.sy(me.y) - (me.z || 0) * T, ph = petH(me), dir = R.dirX || 1, hx = gx + dir * T * 0.22, hy = gy - ph * T * 0.62; c.fillStyle = '#C8A860'; c.beginPath(); c.arc(hx, hy, Math.max(1.5, T * 0.07), 0, TAU); c.fill(); c.strokeStyle = '#141216'; c.lineWidth = Math.max(1, T * 0.03); c.stroke(); } return true; } };   // (the paws' grip on the pole)

  /* ======================= plift: the eye pylon lift (Outer Cloister, djump) ======================= */
  /* a dead eye pylon: a black stepped monolith, ochre and calcite bands, its three spikes broken, a calcite eye in its face (four
     openings, the last wide on a gold iris) */
  const pylonSpr = (L, o) => paint('pyl' + o, L, [-0.62, -2.05, 0.62, 0.3], (K, S, X, A) => { const sd = 91, op = [0, 0.3, 0.62, 1][o];
    K.contact(S, 0, 0.04, 0.62, 0.22, 0.55);
    K.rbox(S, 0, 0.04, 0.48, 0.3, 0, 0.12, 0.03, (f, u, vv) => A.basM(u * 3, vv * 3, sd, 1, f === 't')); S.unlock();
    K.rbox(S, 0, 0.03, 0.38, 0.24, 0.12, 0.24, 0.025, (f, u, vv) => { A.basM(u * 3, vv * 3, sd + 1, 1.05, true); if (f === 'f' && Math.abs(vv - 0.18) < 0.02) A.ochM(u * 3, vv, sd, 1, true); }); S.unlock();
    K.rbox(S, 0, 0.02, 0.27, 0.18, 0.24, 1.62, 0.02, (f, u, vv) => { A.basM(u * 2, vv * 1.5, sd + 2, 1.12, true); const M = K.M; if (f === 'f') { if (Math.abs(vv - 0.42) < 0.03 || Math.abs(vv - 0.52) < 0.016) A.calcM(u * 3, vv, sd, 0.95); if (Math.abs(vv - 1.45) < 0.022) A.ochM(u * 3, vv, sd, 1.05, true); }
      if (f === 't') M.ao *= 0.9; }); S.unlock();
    for (const [x, h] of [[-0.18, 0.2], [0.02, 0.36], [0.2, 0.12]]) { X.prism(K, S, x, -1.6, 0.055, 0.04, h, 0.05, 0, (f, q, wt) => A.basM(q * 3, wt * 3, sd + 5, 1.1, true)); S.unlock(); }   // (its spikes, broken)
    X.plate(K, S, almondPts(0, -1.02, 0.42, 0.13, 14), [0, 1, 0.04], 0.03, (x, y) => eyeOpen(A, K, x / 0.21, (y + 1.02) / 0.13, sd + 7, op, 1.04)); S.unlock(); });
  XR.ends.plift = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), st = dev.st || {}, side = sideOf(E, dev), mine = st.at === side, R = riding(X, dev), O = otherEnd(E, dev), ux = Math.sign(X.sx(O.x) - x) || 1;
    const fly = mine && R && R.ph === 'fly' ? 1 : 0, land = st.land && !mine ? st.land : 0, k = Math.max(fly ? Math.max(0, 1 - (R.t || 0) * 0.8) : 0, land), o = k > 0.75 ? 3 : k > 0.45 ? 2 : k > 0.15 ? 1 : 0;
    const bx = x - ux * T * 0.62, by = y - T * 0.32; if (!pput(c, pylonSpr(L, o), bx, by, T * 0.9)) { c.fillStyle = '#242428'; c.fillRect(bx - T * 0.25, by - T * 1.5, T * 0.5, T * 1.5); }
    const yt = deck(c, X, x, y, T, k, L), ey = by - T * 0.9 * 1.02;
    if (k > 0.05) lit(c, () => { gla(c, bx, ey, T * (0.4 + 0.7 * k), OCHH, 0.3 + 0.5 * k); c.fillStyle = rgba(OCHH, 0.16 * k); c.beginPath(); c.moveTo(x - T * 0.45, yt); c.lineTo(x - T * 0.3, yt - T * 2.4 * k); c.lineTo(x + T * 0.3, yt - T * 2.4 * k); c.lineTo(x + T * 0.45, yt); c.closePath(); c.fill(); });   // (the eye opens; a column of its light lifts)
    else if (mv) lit(c, () => gla(c, bx, ey, T * 0.35, OCHH, 0.06 + 0.05 * Math.sin(t * 1.3 + E.x)));
    if (mv && k > 0.1) { c.fillStyle = rgba(CALH, 1); for (let i = 0; i < 5; i++) { const f = (t * 1.5 + i / 5) % 1; twinkle(c, x + (hh(i, 2, 5) - 0.5) * T * 0.7, yt - f * T * 2.2 * k, T * 0.05, (1 - f) * k); } } };
  /* the carved eyelid ring: an almond hoop of calcite, lash grooves on its lower lid; its far half (under the pet) and near half */
  const lidRingSpr = (half, lit2) => mk('blring' + half + (lit2 ? 1 : 0), 2.0, 0.9, g => { const cx = 1.0, cy = 0.45, w = 0.92, hg = 0.34;
    g.save(); g.beginPath(); if (half === 1) g.rect(0, 0, 2, cy + 0.02); else g.rect(0, cy - 0.02, 2, 1); g.clip();
    const lid = (o, w2, col) => { g.beginPath(); g.moveTo(cx - w, cy); g.quadraticCurveTo(cx, cy - hg * 2 * o, cx + w, cy); g.quadraticCurveTo(cx, cy + hg * 2 * o, cx - w, cy); g.closePath(); g.strokeStyle = col; g.lineWidth = w2; g.stroke(); };
    if (lit2) { lid(1, 0.24, 'rgba(255,214,150,.22)'); }
    lid(1, 0.16, 'rgba(24,18,22,.75)'); lid(1, 0.11, lit2 ? '#FFF2D4' : '#D8D1BB'); lid(1, 0.035, lit2 ? '#FFFFFF' : '#F4EFDE');
    g.strokeStyle = lit2 ? 'rgba(232,170,90,.95)' : 'rgba(161,142,101,.95)'; g.lineWidth = 0.03; lid(0.82, 0.03, g.strokeStyle);   // (an ochre inner line)
    g.strokeStyle = 'rgba(60,44,30,.85)'; g.lineWidth = 0.025; for (let i = -3; i <= 3; i++) { const u = i / 4, x = cx + u * w * 0.9, yb = cy + hg * 2 * (1 - u * u) * 0.5; g.beginPath(); g.moveTo(x, yb + 0.03); g.lineTo(x + u * 0.06, yb + 0.12); g.stroke(); }   // (the lash grooves)
    g.restore(); });
  /* the rings of the double jumps (as 20zzk3e's plain look, in the ride's own: carved eyelids for the pylon, ochre light for the gaze) */
  const jumpRings = (c, X, T, R, t, mv, half, style) => { for (let i = 0; i < R.rings.length; i++) { const rg = R.rings[i];
      if (rg.st === 1) { if (half === 2) { const a = clamp((t - rg.t) / 0.5, 0, 1); if (a >= 1) continue; const P = sp(X, rg.x, rg.y, rg.z), w = T * 2.0 * (1 + 1.1 * a); if (style === 'lid') { putWH(c, lidRingSpr(1, true), P[0], P[1] - w * 0.11, w, w * 0.45, 1 - a); putWH(c, lidRingSpr(2, true), P[0], P[1] - w * 0.11, w, w * 0.45, 1 - a); } else putWH(c, gazeRingSpr(0, true), P[0], P[1], w, w * 0.42, 1 - a); lit(c, () => gla(c, P[0], P[1], T * 2.2 * (1 + a), OCHH, 0.55 * (1 - a))); } continue; }
      const vis = rg.st === 3 ? 1 : rg.st === 0 || rg.st === 2 ? rg.show : 0; if (!(vis > 0.02)) continue; const zz = rg.st === 2 ? rg.z - (t - rg.t) * 2.5 : rg.z, P = sp(X, rg.x, rg.y, zz), on = rg.open || rg.st === 3, w = T * 2.0 * (on && mv ? 1 + 0.06 * Math.sin(t * 30) : 1), al = vis * (rg.st === 2 ? 0.5 : 1);
      if (style === 'lid') putWH(c, lidRingSpr(half, on), P[0], P[1] - w * 0.11, w, w * 0.45, al); else putWH(c, gazeRingSpr(half, on), P[0], P[1], w, w * 0.42, al);
      if (half === 2 && on) lit(c, () => gla(c, P[0], P[1], T * 1.6, OCHH, 0.4 * vis)); } };
  const chev = () => mk('bchev', 0.4, 0.25, g => { g.lineCap = 'round'; g.lineJoin = 'round'; for (const [w, cc] of [[0.1, 'rgba(40,28,20,.6)'], [0.05, 'rgba(255,240,206,.95)']]) { g.strokeStyle = cc; g.lineWidth = w; g.beginPath(); g.moveTo(0.06, 0.2); g.lineTo(0.2, 0.06); g.lineTo(0.34, 0.2); g.stroke(); } });
  const jumpCue = (c, X, T, R, me, t, mv) => { const rg = R.rings[R.k]; if (!rg || !rg.open || !me) return; const gx = X.sx(me.x), gy = X.sy(me.y) - (me.z || 0) * T, ph = petH(me), P = sp(X, rg.x, rg.y, rg.z), px = P[0], py = P[1]; for (let k = 0; k < 2; k++) { const f = mv ? (t * 2.5 + k / 2) % 1 : k / 2; putA(c, chev(), lerp(gx, px, 0.25 + 0.5 * f), lerp(gy - ph * T, py, 0.25 + 0.5 * f), T * 1.2, 0.2, 0.125, 1 - f * 0.6); } };
  XR.pl.plift = { under(c, X, S, T, R, me, t, mv) { if (R.ph !== 'fly') return true; jumpRings(c, X, T, R, t, mv, 1, 'lid'); if (me) lit(c, () => gla(c, X.sx(me.x), X.sy(me.y) - ((me.z || 0) + 0.3) * T, T * 0.9, OCHH, 0.25)); return true; },
    over(c, X, S, T, R, me, t, mv) { if (R.ph !== 'fly') return true; jumpRings(c, X, T, R, t, mv, 2, 'lid'); jumpCue(c, X, T, R, me, t, mv); return true; } };

  /* ======================= bjet: the purification basin (Calcite Courtyard, geyser) ======================= */
  /* a round basin of calcite blocks on the court's stone, pure water in it (the land's purify basin, filled) */
  const basinSpr = L => paint('basin', L, [-0.95, -0.66, 0.95, 0.42], (K, S, X, A) => { const sd = 131, rx = 0.7, ry = 0.25;
    K.contact(S, 0, 0.05, 0.82, 0.3, 0.5);
    K.rev(S, 0, -0.06, h => rx + 0.1 - h * 0.3, 0, 0.06, { mat: (u, h) => A.navyM(u * 3, h * 3, sd + 5, 0.9) }); S.unlock();   // (a navy foot)
    const blocks = []; for (let i = 0; i < 18; i++) { const a = (i + 0.5) / 18 * TAU; blocks.push([Math.cos(a) * rx, -0.06 + Math.sin(a) * ry, i]); } blocks.sort((p, q) => p[1] - q[1]);
    const blk = ([px, py, i]) => { K.rbox(S, px, py, 0.115, 0.07, 0.04, 0.26, 0.025, (f, u, vv) => { A.calcM(u * 3 + i, vv * 3, sd + i, f === 't' ? 1.08 : 0.97); if (f === 'f' && Math.abs(vv - 0.17) < 0.016) A.ochM(u * 3, vv, sd, 1, true); }); S.unlock(); };
    for (const b of blocks) if (b[1] < -0.06) blk(b);
    X.disc(K, S, 0, -0.14, rx * 0.95, ry * 0.92, (dx, dy, r) => { const M = K.M; M.r = 0.56 - 0.12 * r; M.g = 0.7 - 0.1 * r; M.b = 0.78 - 0.06 * r; M.rg = 0.04; M.cc = 1; if (A.carvedEye(dx * 1.1, dy * 0.9, 1.0)) { M.r *= 0.86; M.g *= 0.88; M.b *= 0.9; } }, { bv: 0.05, dome: -0.25 }); S.unlock();   // (the water, the carved eye on the floor seen through it)
    for (const b of blocks) if (b[1] >= -0.06) blk(b); });
  /* the jet: a column of pure water (stretched to its height), white at its root, fading at its crown */
  const jetSpr = () => mk('bjetc', 1, 2, g => { let gr = g.createLinearGradient(0, 2, 0, 0); gr.addColorStop(0, 'rgba(250,255,255,.98)'); gr.addColorStop(0.5, 'rgba(214,240,248,.8)'); gr.addColorStop(0.9, 'rgba(190,226,240,.25)'); gr.addColorStop(1, 'rgba(190,226,240,0)'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(0.1, 2); g.quadraticCurveTo(0.28, 1.0, 0.18, 0.06); g.quadraticCurveTo(0.5, -0.04, 0.82, 0.06); g.quadraticCurveTo(0.72, 1.0, 0.9, 2); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 0.035; for (const x of [0.34, 0.5, 0.64]) { g.beginPath(); g.moveTo(x, 1.95); g.quadraticCurveTo(x + (x - 0.5) * 0.3, 1.0, x + (x - 0.5) * 0.5, 0.2); g.stroke(); }
    gr = g.createLinearGradient(0, 0, 1, 0); gr.addColorStop(0, 'rgba(120,150,200,.25)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(120,150,200,.3)'); g.fillStyle = gr; g.fillRect(0, 0, 1, 2); });
  XR.ends.bjet = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), S = st0(E, dev), k = Math.max(S.ch, S.fl), wy = y - T * 0.14, sh = mv && S.ch > 0.3 ? Math.sin(t * 60) * T * 0.012 * S.ch : 0;
    if (!pput(c, basinSpr(L), x + sh, y, T * 1.0)) { daisPlain(c, x, y, T, L); c.fillStyle = 'rgba(190,226,240,.9)'; c.beginPath(); c.ellipse(x, wy, T * 0.55, T * 0.2, 0, 0, TAU); c.fill(); }
    lit(c, () => { gla(c, x, wy, T * (0.5 + 0.8 * k), WAT, 0.2 + 0.45 * k); if (mv) { c.strokeStyle = rgba(CALH, 0.35 + 0.35 * k); c.lineWidth = Math.max(1, T * 0.02); for (let i = 0; i < 2; i++) { const f = (t * (0.5 + k) + i / 2) % 1; c.globalAlpha = 1 - f; c.beginPath(); c.ellipse(x, wy, T * 0.52 * f, T * 0.19 * f, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; } });   // (ripples, quicker as it is charged)
    const jh = T * (0.15 + 0.7 * k) * (mv ? 0.9 + 0.1 * Math.sin(t * 9) : 1); putWH(c, jetSpr(), x, wy - jh / 2, T * (0.18 + 0.12 * k), jh, 0.9);   // (a little jet bubbling up, rising with the charge)
    if (mv) { c.fillStyle = 'rgba(236,250,255,.9)'; for (let i = 0; i < (lowFx() ? 3 : 6); i++) { const f = (t * (0.8 + k) + i / 6) % 1, sg = i % 2 ? 1 : -1; c.beginPath(); c.arc(x + sg * T * 0.28 * f, wy - jh * (1 - (2 * f - 1) * (2 * f - 1)) * 0.8, Math.max(1, T * 0.028), 0, TAU); c.fill(); } } };

  /* ======================= shbnc: the shard spring (Calcite Courtyard, bounce) ======================= */
  const shbBaseSpr = L => paint('shbb', L, [-0.85, -0.72, 0.85, 0.42], (K, S, X, A) => { const sd = 141, R0 = 0.66;
    K.contact(S, 0, 0.05, 0.84, 0.3, 0.55);
    K.rev(S, 0, 0, h => R0 + 0.03 - h * 0.15, 0, 0.1, { mat: (u, h) => A.basM(u * 3, h * 3, sd, 1, false) }); S.unlock();
    K.rev(S, 0, 0, h => R0 - 0.05, 0.1, 0.2, { mat: (u, h) => { A.navyM(u * 3, h * 3, sd + 1, 1.2); if (Math.abs(h - 0.15) < 0.012) A.calcM(u * 3, h * 3, sd, 1); }, top: true, capMat: (x, h1, ao, a, b, c2, ey) => { A.navyM(x * 3, (ey || 0) * 3, sd + 2, 0.8); K.M.ao *= 0.6; } }); S.unlock();
    const R = K.R1(143); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.92 + 1.16 * i / 8), px = Math.cos(a) * R0 * 0.88, py = -0.18 + Math.sin(a) * R0 * 0.34; if (i % 2) continue; X.prism(K, S, px, py, 0.04 + R() * 0.025, 0.025, 0.05 + R() * 0.1, 0.05, Math.cos(a) * 0.5, (f, q, wt) => A.shardM(f, q * 3, wt * 3, sd + i, wt > 0.7)); } S.unlock(); });   // (crystal shards round its back)
  const shbFrontSpr = L => paint('shbf', L, [-0.85, -0.4, 0.85, 0.2], (K, S, X, A) => { const sd = 147, R0 = 0.66, R = K.R1(149);
    for (let i = 0; i < 7; i++) { const a = Math.PI * (0.1 + 0.8 * i / 6), px = Math.cos(a) * R0 * 0.9, py = -0.12 + Math.sin(a) * R0 * 0.32; if (i % 2) continue; X.prism(K, S, px, py, 0.035 + R() * 0.02, 0.022, 0.03 + R() * 0.05, 0.04, Math.cos(a) * 0.7, (f, q, wt) => A.shardM(f, q * 3, wt * 3, sd + i, wt > 0.7)); } S.unlock(); });   // (and round its front, drawn over the facet)
  /* the facet: a flat hexagonal crystal face (lit, mid and dark facets), faint ochre inclusions */
  const facetSpr = L => paint('facet', L, [-0.62, -0.3, 0.62, 0.3], (K, S, X, A) => { const sd = 151, hx = 0.52, hy = 0.2, P6 = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; P6.push([Math.cos(a) * hx, Math.sin(a) * hy]); }
    X.plate(K, S, P6, [0, 0.5, 1], 0.04, (x, y) => { const M = K.M, face = x < -0.15 ? -1 : x > 0.2 ? 1 : 0; A.shardM(face < 0 ? -1 : 0, x * 3, y * 3, sd, false); M.r *= 1.12; M.g *= 1.12; M.b *= 1.08; M.cc = 0.85; M.rg = 0.12; const ln = Math.abs(y * 2.2 - x * 0.6) < 0.02 || Math.abs(y * 2.2 + x * 0.9) < 0.02; if (ln) { M.r *= 1.15; M.g *= 1.15; M.b *= 1.15; } if (Math.hypot(x - 0.1, y) < 0.06) A.ochM(x * 5, y * 5, sd, 1.2, true); }); S.unlock(); });
  XR.ends.shbnc = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), st = dev.st || {}, side = sideOf(E, dev), mine = st.at === side, sq = mine ? clamp(st.sq || 0, 0, 1.4) : 0, ld = st.land && !mine ? st.land : 0, k = Math.max(sq, ld);
    const S2 = T * 1.22; if (!pput(c, shbBaseSpr(L), x, y, S2)) daisPlain(c, x, y, T, L);
    const fy = y - S2 * (0.22 - 0.07 * sq) + (mv ? Math.sin(t * 2 + E.x) * T * 0.01 : 0), fs = S2 * (1 + 0.1 * sq);
    lit(c, () => gla(c, x, fy, T * (0.7 + 0.8 * k), LAV, 0.12 + 0.45 * k));
    if (!pput(c, facetSpr(L), x, fy, fs, 1, 0, 1 - 0.32 * sq)) { c.fillStyle = '#C9C5EC'; c.beginPath(); c.ellipse(x, fy, T * 0.52, T * 0.2 * (1 - 0.3 * sq), 0, 0, TAU); c.fill(); }
    if (k > 0.05) lit(c, () => { c.strokeStyle = rgba(CALH, 0.8 * k); c.lineWidth = Math.max(1, T * 0.02); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + E.x; c.beginPath(); c.moveTo(x, fy); c.lineTo(x + Math.cos(a) * T * 0.48 * (0.6 + 0.4 * k), fy + Math.sin(a) * T * 0.18 * (0.6 + 0.4 * k)); c.stroke(); } });   // (the facet flashes along its cleavage as it takes the pet)
    const fr = shbFrontSpr(L); if (fr) { const sp2 = 1 + 0.12 * sq; pput(c, fr, x, y, S2 * sp2, 1, 0, 1 - 0.1 * sq); }
    if (mv && !lowFx()) { c.fillStyle = rgba(LAV, 1); twinkle(c, x + T * 0.22, fy - T * 0.08, T * 0.07, 0.35 + 0.35 * Math.sin(t * 2.7 + E.x)); } };

  /* ======================= the bounce plays' cue (the ring closing on the pad, the fling's arc, the three pips), restyled ======================= */
  const pipSpr = (on, rgb) => mk('bpip' + on + rgb, 0.5, 0.5, g => { const gr = g.createRadialGradient(0.25, 0.25, 0.02, 0.25, 0.25, 0.25); gr.addColorStop(0, 'rgba(14,10,20,.7)'); gr.addColorStop(1, 'rgba(14,10,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 0.5, 0.5);
    if (on === 2) { g.fillStyle = `rgb(${rgb})`; poly(g, [[0.25, 0.04], [0.3, 0.2], [0.46, 0.25], [0.3, 0.3], [0.25, 0.46], [0.2, 0.3], [0.04, 0.25], [0.2, 0.2]]); g.fill(); g.strokeStyle = 'rgba(30,20,20,.7)'; g.lineWidth = 0.015; g.stroke(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(0.25, 0.25, 0.04, 0, TAU); g.fill(); }
    else { g.strokeStyle = on === 1 ? '#FFFFFF' : on === 3 ? 'rgba(110,100,110,.95)' : `rgba(${rgb},.85)`; g.lineWidth = 0.04; g.beginPath(); g.ellipse(0.25, 0.25, 0.15, 0.1, 0, 0, TAU); g.stroke(); } });
  const bounceCue = { under(c, X, S, T, R, me, t, mv, rgb) { if (R.ph !== 'bnc') return false; const P = sp(X, R.p.x, R.p.y, 0), px = P[0], py = P[1] - T * 0.12, win = !!R.win, pul = win && mv ? 1 + 0.07 * Math.sin(t * 40) : 1, rx = T * (0.55 + 1.3 * clamp(R.bk || 0, 0, 1)) * pul;
      putWH(c, ringSpr(win ? CALH : rgb), px, py, rx * 2, rx * 0.84, win ? 1 : 0.6); putWH(c, ringSpr(rgb), px, py, T * 1.1, T * 0.46, 0.45); if (win) lit(c, () => gla(c, px, py, T * 1.2, rgb, 0.5));
      const n = lowFx() ? 6 : 10, H = R.Hf || 4, a0 = 0.18 + 0.12 * (R.combo || 0); lit(c, () => { for (let i = 1; i < n; i++) { const u = i / n, Q = sp(X, lerp(R.p.x, R.q.x, u), lerp(R.p.y, R.q.y, u), H * 4 * u * (1 - u)); gla(c, Q[0], Q[1], T * 0.18, rgb, a0 * 1.6); } });   // (where the fling will go)
      return true; },
    over(c, X, S, T, R, me, t, mv, rgb) { if (R.ph !== 'bnc' || !me) return false; const gx = X.sx(me.x), gy = X.sy(me.y) - (me.z || 0) * T, y = gy - (petH(me) + 0.5) * T;
      for (let j = 0; j < 3; j++) { const x = gx + (j - 1) * T * 0.5, ok = R.ok[j] && !R.miss[j], ms = R.miss[j] || (j < R.j && !R.ok[j]); putA(c, pipSpr(ok ? 2 : ms ? 3 : j === R.j ? 1 : 0, rgb), x, y, T * 1.2, 0.25, 0.25, 1); }
      return true; } };

  /* ======================= veil: the gliding veil (Calcite Courtyard, flap) ======================= */
  /* the veil as a carpet: a sheet of silk-stone seen from above and before, rippling down its length; drawn in strips lit by slope */
  const VX = new Float32Array(9), VY = new Float32Array(9), VW = new Float32Array(9);
  const carpet = (c, cx, cy, dir, T, t, beat, fp) => { const n = 8, Lc = T * 2.1, W = T * 0.8;
    for (let i = 0; i <= n; i++) { const u = i / n, wv = Math.sin(u * 6 - t * 7) * T * 0.07 * (0.4 + u) + (fp * T * 0.22) * Math.sin(u * Math.PI) - beat * T * 0.06 * u; VX[i] = cx + dir * (0.5 - u) * Lc; VY[i] = cy + wv + u * T * 0.12; VW[i] = W * (1 - 0.1 * u); }
    for (let i = 0; i < n; i++) { const sl = (VY[i + 1] - VY[i]) / (T * 0.08), k = clamp(0.86 - sl * 0.16 * dir, 0.6, 1.1); c.fillStyle = `rgb(${Math.round(196 * k)},${Math.round(192 * k)},${Math.round(226 * k)})`; c.beginPath(); c.moveTo(VX[i], VY[i] - VW[i] * 0.45); c.lineTo(VX[i + 1] - dir * 0.5, VY[i + 1] - VW[i + 1] * 0.45); c.lineTo(VX[i + 1] - dir * 0.5, VY[i + 1] + VW[i + 1] * 0.3); c.lineTo(VX[i], VY[i] + VW[i] * 0.3); c.closePath(); c.fill(); }
    c.strokeStyle = '#A18E65'; c.lineWidth = Math.max(1, T * 0.035); for (const s of [-0.45, 0.3]) { c.beginPath(); for (let i = 0; i <= n; i++) { const yy = VY[i] + VW[i] * s; if (i) c.lineTo(VX[i], yy); else c.moveTo(VX[i], yy); } c.stroke(); }   // (its ochre hems)
    c.strokeStyle = 'rgba(246,242,228,.75)'; c.lineWidth = Math.max(1, T * 0.015); c.beginPath(); for (let i = 0; i <= n; i++) { const yy = VY[i] - VW[i] * 0.2; if (i) c.lineTo(VX[i], yy); else c.moveTo(VX[i], yy); } c.stroke();   // (a sheen)
    const mx = VX[4], my = VY[4] - VW[4] * 0.07, ew = T * 0.2; c.strokeStyle = 'rgba(50,46,80,.7)'; c.lineWidth = Math.max(1, T * 0.022); c.beginPath(); c.moveTo(mx - ew, my); c.quadraticCurveTo(mx, my + ew * 0.45, mx + ew, my); c.stroke();   // (a closed eye in its weave)
    c.strokeStyle = 'rgba(232,228,250,.8)'; c.lineWidth = Math.max(1, T * 0.012); for (const f of [-0.28, 0.12]) { c.beginPath(); for (let i = 0; i <= n; i++) { const yy = VY[i] + VW[i] * f + (i % 2 ? 1 : -1) * T * 0.04; if (i) c.lineTo(VX[i], yy); else c.moveTo(VX[i], yy); } c.stroke(); }   // (a zigzag woven along it)
    c.strokeStyle = 'rgba(161,142,101,.9)'; c.lineWidth = Math.max(1, T * 0.02); for (let j = 0; j <= 6; j++) { const f = -0.45 + 0.75 * j / 6, x0 = VX[n], y0 = VY[n] + VW[n] * f, sw = Math.sin(t * 8 + j) * T * 0.03; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 - dir * T * 0.12 + sw, y0 + T * 0.05); c.stroke(); }   // (an ochre fringe at its tail)
    c.fillStyle = '#BF675D'; for (const i of [0, n]) for (const s of [-0.45, 0.3]) { const tx = VX[i] + dir * (i ? -1 : 1) * T * 0.04, ty = VY[i] + VW[i] * s; c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx - dir * (i ? -1 : 1) * T * 0.02 + (i ? -dir : dir) * T * 0.12, ty + T * 0.12); c.lineTo(tx + (i ? -dir : dir) * T * 0.02, ty + T * 0.14); c.closePath(); c.fill(); }   // (muted red tassels at its corners)
    c.strokeStyle = 'rgba(30,28,50,.7)'; c.lineWidth = Math.max(1, T * 0.018); c.beginPath(); c.moveTo(VX[0], VY[0] - VW[0] * 0.45); for (let i = 1; i <= n; i++) c.lineTo(VX[i], VY[i] - VW[i] * 0.45); c.lineTo(VX[n], VY[n] + VW[n] * 0.3); for (let i = n - 1; i >= 0; i--) c.lineTo(VX[i], VY[i] + VW[i] * 0.3); c.closePath(); c.stroke(); };
  XR.ends.veil = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), st = dev.st || {}, side = sideOf(E, dev), R = riding(X, dev), O = otherEnd(E, dev), ux = Math.sign(X.sx(O.x) - x) || 1, fl = flash(dev, E), away = R && R.from === side && R.ph !== 'exit';
    prop(c, 'veilarch', 0, x - ux * T * 0.05, y - T * 0.35, T, 0.42, L);   // (the land's own veil arch behind the perch)
    const top = perch(c, X, x, y, T, E.z || 0.9, L);
    if (!away) { const b = mv ? Math.sin(t * 1.5 + E.x) * T * 0.03 : 0; carpet(c, x, top - T * 0.08 + b, ux, T * 0.5, mv ? t * 0.3 : 0, 0, 0); }   // (the veil folded, waiting on the perch)
    lit(c, () => gla(c, x, top - T * 0.1, T * 0.9, LAV, 0.12 + 0.5 * fl + (st.mode === 'ready' && st.at === side ? 0.2 : 0)));
    if (mv && !lowFx()) for (let i = 0; i < 3; i++) { const f = (t * 0.3 + i / 3 + E.x * 0.07) % 1; putA(c, moteSpr(), x + Math.sin(t * 0.8 + i * 2.1) * T * 0.5, top - T * (0.2 + 1.2 * f), T * 0.45, 0.3, 0.3, (1 - f) * 0.8); } };
  XR.pl.veil = { under(c, X, S, T, R, me, t, mv) { if (!me || !(R.ph === 'zoom' || R.ph === 'enter' || R.ph === 'exit')) return false; const gx = X.sx(me.x), gy = X.sy(me.y) - (me.z || 0) * T, dir = -(R.dirX || 1), fp = R.fp || 0, beat = mv ? 0.5 + 0.5 * Math.sin(R.wp || 0) : 0.3;
      if (R.ph === 'zoom' && mv && !lowFx()) for (let k = 0; k < 4; k++) { const f = (t * 1.4 + k / 4) % 1; putA(c, moteSpr(), gx + dir * T * (0.8 + 1.4 * f), gy + T * (0.15 + 0.3 * Math.sin(k * 2 + t * 4)), T * 0.4 * (1 - f * 0.5), 0.3, 0.3, (1 - f) * 0.7); }   // (pale motes shed from its tail)
      carpet(c, gx, gy + T * 0.04, dir, T, mv ? t : 0, beat, fp); return true; },
    over(c, X, S, T, R, me, t, mv) { flyStars(c, X, T, R, t, mv, moteSpr(), LAV); return true; } };

  /* ======================= arcr: the arcade rail (Calcite Courtyard, slide) ======================= */
  /* a pillar of the arcade, standing in the deep under the rail: calcite drums on a navy foot, fading into the dark below */
  const apilSpr = L => paint('apil', L, [-0.3, -0.3, 0.3, 2.6], (K, S, X, A) => { const sd = 161;
    K.rev(S, 0, 2.4, h => 0.13 + 0.02 * Math.sin(h * 3), 0, 2.4, { mat: (u, h) => { A.calcM(u * 3, h * 1.5, sd, 0.96); const M = K.M; if ((h % 0.48) < 0.02) M.ao *= 0.7; const f = clamp(1 - h / 2.4, 0, 1); M.r *= 0.35 + 0.65 * (1 - f * f); M.g *= 0.35 + 0.65 * (1 - f * f); M.b *= 0.4 + 0.6 * (1 - f * f); if (Math.abs(h - 2.24) < 0.03) A.ochM(u * 3, h, sd, 1.05, true); } }); S.unlock();
    K.rbox(S, 0, 0.02, 0.22, 0.12, -0.02, 0.1, 0.02, (f, u, vv) => A.basM(u * 3, vv * 3, sd + 2, 1.1, true)); S.unlock(); });   // (its capital: a black abacus)
  const sledSpr = L => paint('sled', L, [-0.7, -0.5, 0.7, 0.2], (K, S, X, A) => { const sd = 171;
    K.tube(S, [[-0.55, -0.05], [-0.2, 0.02], [0.3, 0.02], [0.55, -0.16]], 0.05, 0.04, (t, s2) => K.brass(t * 4, s2, 0.8, sd, 0.3)); S.unlock();   // (its bronze runner)
    K.rbox(S, 0, -0.04, 0.42, 0.18, 0.04, 0.2, 0.06, (f, u, vv) => { A.calcM(u * 3, vv * 3, sd + 1, f === 't' ? 1.06 : 0.95); if (f === 'f' && Math.abs(vv - 0.12) < 0.018) A.ochM(u * 3, vv, sd, 1.1, true); }); S.unlock();   // (its calcite seat)
    A.eyeStone(K, S, 0, -0.1, 0.26, sd + 3, { tone: 1.02 }); });
  XR.ring.arcr = [OCHH, 'rgba(201,180,128,.95)'];
  /* a pillar of the arcade's arches, standing on the rail's deck: a calcite drum on a black base, an ochre band under its capital */
  const agpSpr = L => paint('agp', L, [-0.22, -1.6, 0.22, 0.12], (K, S, X, A) => { const sd = 165, H = 1.42;
    K.rbox(S, 0, 0.0, 0.1, 0.08, 0, 0.1, 0.015, (f, u, vv) => A.basM(u * 3, vv * 3, sd, 1.1, true)); S.unlock();
    K.rev(S, 0, -0.01, h => 0.085 - 0.012 * Math.sin(h * 2), 0.1, H, { mat: (u, h) => { A.calcM(u * 3, h * 1.6, sd + 1, 0.98); if ((h % 0.36) < 0.016) K.M.ao *= 0.72; if (Math.abs(h - H + 0.1) < 0.02) A.ochM(u * 3, h, sd, 1.05, true); } }); S.unlock();
    K.rbox(S, 0, -0.01, 0.12, 0.09, H, H + 0.08, 0.015, (f, u, vv) => A.calcM(u * 3, vv * 3, sd + 2, 1.05)); S.unlock(); });
  const ARCD = [4, 4], ARC_H = 1.5;
  XR.tracks.arcr = (c, X, d, T, t, mv) => { const L = landOf(X), lo = lowFx(), wx = d.b.x - d.a.x, wy = d.b.y - d.a.y, wl = Math.hypot(wx, wy) || 1, nx = -wy / wl * 0.62, ny = wx / wl * 0.62, nb = Math.max(2, Math.round(d.len / 2.4)), ps = apilSpr(L), gp = agpSpr(L);
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); for (let i = 0; i <= 16; i++) { const Z = zpt(d, i / 16), p = sp(X, Z.x, Z.y, Z.z * 0.35); if (i) c.lineTo(p[0], p[1] + T * 0.6); else c.moveTo(p[0], p[1] + T * 0.6); } c.strokeStyle = 'rgba(10,8,24,.14)'; c.lineWidth = T * 0.9; c.stroke();   // (its shadow on the air under it)
    for (let i = 1; i < nb; i++) { const Z = zpt(d, i / nb), p = sp(X, Z.x, Z.y, Z.z), px = p[0], py = p[1]; if (!onScr(X, px, py, T * 3)) continue; if (!pput(c, ps, px, py + T * 0.12, T * 0.8)) { c.fillStyle = '#B8B09A'; c.fillRect(px - T * 0.1, py, T * 0.2, T * 1.8); } }   // (its piers down into the deep)
    /* the deck: a navy beam with a calcite cornice, the bronze rail on it */
    const corn = (dyy, w, col) => { c.beginPath(); for (let i = 0; i <= 16; i++) { const Z = zpt(d, i / 16), p = sp(X, Z.x, Z.y, Z.z); if (i) c.lineTo(p[0], p[1] + dyy); else c.moveTo(p[0], p[1] + dyy); } c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
    corn(T * 0.2, T * 0.46, '#1E1C2C'); corn(T * 0.17, T * 0.38, '#3E4058'); corn(T * 0.12, T * 0.2, '#C8C2AE'); corn(T * 0.1, T * 0.12, '#D8D1BB');
    corn(-T * 0.02, Math.max(2, T * 0.11), '#3A2A14'); corn(-T * 0.02, Math.max(1.5, T * 0.07), '#B8964E'); ARCD[0] = Math.max(2, T * 0.3); ARCD[1] = Math.max(2, T * 0.5); c.setLineDash(ARCD); corn(-T * 0.04, Math.max(1, T * 0.025), 'rgba(255,240,200,.9)'); noDash(c);
    lit(c, () => { corn(-T * 0.05, T * 0.42, rgba(OCHH, 0.1)); if (mv) { const m = lo ? 2 : 3; for (let k = 0; k < m; k++) { const u = (t * 0.3 + k / m) % 1, Z = zpt(d, u), p = sp(X, Z.x, Z.y, Z.z); gla(c, p[0], p[1] - T * 0.02, T * 0.45, OCHH, 0.45 * Math.sin(Math.PI * u)); } } });   // (a soft lane of light; glints running down the rail)
    /* the arcade: veiled arches standing across the rail, the pet sliding through them (far ones first) */
    for (let i = 1; i < nb; i++) { const j = wy >= 0 ? i : nb - i, Z = zpt(d, j / nb), zx = Z.x, zy = Z.y, zz = Z.z;
      const ax = X.sx(zx - nx), ay = X.sy(zy - ny) - zz * T, bx = X.sx(zx + nx), by = X.sy(zy + ny) - zz * T; if (!onScr(X, (ax + bx) / 2, (ay + by) / 2, T * 3)) continue;
      const far = ay < by ? 0 : 1; for (const q of far ? [1, 0] : [0, 1]) { const px = q ? bx : ax, py = q ? by : ay; if (!pput(c, gp, px, py, T)) { c.fillStyle = '#D8D1BB'; c.fillRect(px - T * 0.07, py - T * ARC_H, T * 0.14, T * ARC_H); } }   // (two pillars)
      const tx0 = ax, ty0 = ay - T * ARC_H, tx1 = bx, ty1 = by - T * ARC_H, mx = (tx0 + tx1) / 2, my = (ty0 + ty1) / 2, hw = Math.abs(tx1 - tx0);
      c.strokeStyle = '#141220'; c.lineWidth = Math.max(2, T * 0.17); c.beginPath(); c.moveTo(tx0, ty0); c.lineTo(tx1, ty1); c.stroke(); c.strokeStyle = '#2E2C3E'; c.lineWidth = Math.max(1.5, T * 0.12); c.stroke(); c.strokeStyle = '#A18E65'; c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); c.moveTo(tx0, ty0 + T * 0.02); c.lineTo(tx1, ty1 + T * 0.02); c.stroke();   // (the black lintel, an ochre band)
      if (hw > T * 0.7) { c.strokeStyle = 'rgba(216,209,187,.95)'; c.lineWidth = Math.max(1.5, T * 0.06); c.beginPath(); c.moveTo(tx0 + (mx - tx0) * 0.12, ty0 + T * 0.08); c.quadraticCurveTo(mx, my - T * 0.45 + T * 0.08 + T * 0.9, tx1 - (tx1 - mx) * 0.12, ty1 + T * 0.08); c.stroke(); }   // (a calcite arch under it)
      const vw = Math.max(T * 0.18, hw * 0.34), vh = T * 0.55, sw = mv ? Math.sin(t * 1.3 + j * 1.7) * T * 0.05 : 0, vy = my + T * 0.08; c.fillStyle = 'rgba(200,196,230,.72)'; c.beginPath(); c.moveTo(mx - vw, vy); c.lineTo(mx + vw, vy); c.lineTo(mx + vw * 0.92 + sw, vy + vh * 0.85); for (let k = 3; k >= 0; k--) { const u = k / 3; c.lineTo(mx - vw * 0.92 + vw * 1.84 * u + sw, vy + vh * (k % 2 ? 0.85 : 1)); } c.closePath(); c.fill(); c.strokeStyle = 'rgba(40,36,70,.55)'; c.lineWidth = Math.max(1, T * 0.015); c.stroke();   // (a veil hung in it)
      c.fillStyle = 'rgba(161,142,101,.95)'; c.fillRect(mx - vw, vy + vh * 0.14, vw * 2, Math.max(1, T * 0.035)); c.strokeStyle = 'rgba(40,30,30,.6)'; c.lineWidth = Math.max(1, T * 0.018); c.beginPath(); c.moveTo(mx - vw * 0.4 + sw * 0.5, vy + vh * 0.5); c.quadraticCurveTo(mx + sw * 0.5, vy + vh * 0.62, mx + vw * 0.4 + sw * 0.5, vy + vh * 0.5); c.stroke(); } };   // (an ochre band, a closed eye on it)
  XR.ends.arcr = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), R = riding(X, dev), side = sideOf(E, dev), away = R && R.from === side, O = otherEnd(E, dev), ux = Math.sign(X.sx(O.x) - x) || 1, yt = deck(c, X, x, y, T, 0, L);
    if (!away) { const b = mv ? Math.sin(t * 1.4 + E.x) * T * 0.02 : 0; pput(c, sledSpr(L), x, yt + T * 0.05 + b, T * 0.82, ux); }
    lit(c, () => gla(c, x, yt - T * 0.3, T * 0.7, OCHH, away ? 0.35 : 0.15)); if (mv) { c.fillStyle = rgba(OCHH, 1); twinkle(c, x + ux * T * 0.3, yt - T * 0.32, T * 0.07, 0.5 + 0.5 * Math.sin(t * 2.6 + E.x)); } };

  /* ======================= horn: the horn catapult (Petrified Sanctuary, cannon) ======================= */
  const hblkSpr = L => paint('hblk', L, [-0.75, -0.75, 0.75, 0.35], (K, S, X, A) => { const sd = 181;
    K.contact(S, 0, 0.05, 0.75, 0.26, 0.55);
    K.rbox(S, 0, 0.04, 0.6, 0.3, 0, 0.42, 0.05, (f, u, vv) => { A.basM(u * 3, vv * 3, sd, f === 't' ? 1.25 : 1.1, true); const M = K.M; if (f === 'f' && (Math.abs(vv - 0.3) < 0.02 || Math.abs(u) < 0.012 && vv < 0.3)) A.ochM(u * 3, vv, sd, 1.1, true);
      if (f === 'f' && Math.abs(vv - 0.14 - 0.05 * Math.sin(u * 14)) < 0.012 && u > 0.1) { M.r = 0.55; M.g = 0.24; M.b = 0.2; M.er += 0.05; } }); S.unlock();   // (an ochre inlay, a seam of muted red)
    K.rbox(S, 0, -0.08, 0.16, 0.1, 0.42, 0.5, 0.02, (f, u, vv) => A.ochM(u * 3, vv * 3, sd + 1, 1, true)); S.unlock(); });   // (the pivot's ochre boss)
  /* the arm: a crooked ribbed calcite horn, its root at the sprite's feet, curling up to a broken tip (the pet rides in its curl) */
  const hornSpr = L => paint('harm', L, [-0.55, -2.05, 0.55, 0.15], (K, S, X, A) => { const sd = 191; const P = []; for (let i = 0; i <= 18; i++) { const u = i / 18; P.push([0.32 * Math.sin(u * 2.4) - 0.1 * u, -1.85 * u]); }
    K.tube(S, P, 0.17, 0.06, (t, s2) => { A.calcM(t * 6, s2 * 0.6, sd, 0.98); const M = K.M, rib = (t * 9 + s2 * 0.12) % 1; if (rib < 0.12) M.ao *= 0.66; else if (rib < 0.22) { M.r *= 1.06; M.g *= 1.05; M.b *= 1.04; } if (Math.abs(t - 0.08) < 0.02) A.ochM(t * 9, s2, sd, 1.1, true); }); S.unlock();
    const tp = P[18]; X.lump(K, S, tp[0], tp[1] + 0.02, 0.08, 0.05, { amp: 0.4, fr: 4, sd: sd + 3, bump: 0.6, leaf: 9, mat: (dx, dy, ao, e, nz, wx, wy) => A.calcM(wx * 3, wy * 3, sd + 3, 0.85) }); S.unlock();
    const ep = P[6]; A.eyeStone(K, S, ep[0], ep[1], 0.2, sd + 5, { tone: 0.98 }); });
  XR.ends.horn = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), S = st0(E, dev), O = otherEnd(E, dev), ux = Math.sign(X.sx(O.x) - x) || 1, ch = S.ch, fl = S.fl;
    const y0 = deck(c, X, x, y, T, ch, L), bx = x - ux * T * 0.12, by = y0 + T * 0.04; if (!pput(c, hblkSpr(L), bx, by, T * 0.82)) { c.fillStyle = '#242428'; c.fillRect(bx - T * 0.5, by - T * 0.4, T, T * 0.4); }   // (the basalt block on the dais, beside the pet)
    const yt = by - T * 0.4, pv = [bx - ux * T * 0.1, yt - T * 0.02], aim = -ux * (0.25 + 0.55 * ch) + (fl ? ux * 0.6 : 0) + (mv ? Math.sin(t * 1.2 + E.x) * 0.02 : 0);   // (drawn back as it charges, swung over as it throws)
    if (ch > 0.02) lit(c, () => gla(c, pv[0] - ux * T * 0.6 * ch, pv[1] - T * 1.4, T * (0.5 + 0.8 * ch), OCHH, 0.25 + 0.5 * ch));
    if (!pput(c, hornSpr(L), pv[0], pv[1], T * 1.02, ux, aim)) { c.strokeStyle = '#D8D1BB'; c.lineWidth = T * 0.2; c.beginPath(); c.moveTo(pv[0], pv[1]); c.lineTo(pv[0] + Math.sin(aim) * T * 1.6, pv[1] - Math.cos(aim) * T * 1.6); c.stroke(); }
    if (ch > 0.02 && mv) { c.fillStyle = rgba(OCHH, 1); for (let i = 0; i < 6; i++) { const f = (t * 1.6 + i / 6) % 1, a = i * 1.05 + t, tx = pv[0] + Math.sin(aim) * T * 1.5, ty = pv[1] - Math.cos(aim) * T * 1.5; twinkle(c, tx + Math.cos(a) * T * 0.6 * (1 - f), ty + Math.sin(a) * T * 0.35 * (1 - f), T * 0.07, ch * f); } }   // (ochre light gathering in its curl)
    if (fl && mv) lit(c, () => gla(c, pv[0] + ux * T * 0.6, pv[1] - T * 1.3, T * 0.6, OCHH, 0.25)); };

  /* ======================= beam: the gaze beam (Petrified Sanctuary, surf) ======================= */
  const BM = [0, 0];
  /* v627 RA (the Ritual Avenue's frame): the beam's five still strokes (its shadow, and its four widths of light) are the same every frame
     but for where the camera is: they are stroked ONCE into two pictures at the screen's own resolution (the beam's own box, world-
     anchored) and each frame only laid down (the shadow plainly, the light added, as the strokes were); the pulse, the wobbling thread
     and the dust motes stay live over them. A beam off the screen is not drawn at all (it was stroked every frame wherever it was).
     Re-stroked when the tile size or the resolution has changed and held for 8 frames (stroked live meanwhile); a camera that turns or scales the canvas otherwise, a picture that would be
     too big, or window.__BEAM_BAKE = 0: the strokes as before. Additive light summed into a picture first adds up the same (it only
     clamps at white either way); the copy is laid at the camera's sub-pixel place (smoothed), so the beam may differ by a sub-pixel. */
  const BMK = new WeakMap(), WANT = new WeakMap();
  const beamPath = (g, X, d, T, n, dyy, ox, oy) => { g.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n, Z = zpt(d, u), p = sp(X, Z.x, Z.y, Z.z); if (i) g.lineTo(p[0] - ox, p[1] + dyy - oy); else g.moveTo(p[0] - ox, p[1] + dyy - oy); } };
  function beamPics(c, X, d, T, n) { if (HAS_W && window.__BEAM_BAKE === 0) return null; const M = c.getTransform(), k = M.a; if (M.b || M.c || M.a !== M.d || !(k > 0)) return null;
    const ox = X.sx(0), oy = X.sy(0); let B = BMK.get(d);
    if (!B || B.T !== T || B.k !== k || B.n !== n) { if (B && B.bad && B.T === T && B.k === k) return null;
      // (a size still changing, a camera zoom under way, is stroked as before: baked once it has held for 8 frames)
      const Wt = WANT.get(d); if (!Wt || Wt.T !== T || Wt.k !== k) { WANT.set(d, { T, k, n: 1 }); return null; } if (++Wt.n < 8) return null;
      // (the box: every point of both paths, widened by the widest stroke's half and a pixel)
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i <= n; i++) { const Z = zpt(d, i / n), p = sp(X, Z.x, Z.y, Z.z), px = p[0] - ox, py = p[1] - oy; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
      const m = T * 0.55 + 2 / k; x0 -= m; x1 += m; y0 += T * 0.06 - m; y1 += T * 0.35 + m; x0 = Math.floor(x0 * k) / k; y0 = Math.floor(y0 * k) / k;
      const w = Math.ceil((x1 - x0) * k) + 1, h = Math.ceil((y1 - y0) * k) + 1; if (w * h > 1.6e6 || typeof document === 'undefined') { BMK.set(d, { T, k, n, bad: 1 }); return null; }
      const mkB = () => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.translate(-x0, -y0); g.lineCap = 'round'; g.lineJoin = 'round'; return [cv, g]; };
      const [cs, gs] = mkB(); beamPath(gs, X, d, T, n, T * 0.35, ox, oy); gs.strokeStyle = 'rgba(8,4,6,.25)'; gs.lineWidth = T * 0.7; gs.stroke();
      const [cl, gl] = mkB(); gl.globalCompositeOperation = 'lighter'; beamPath(gl, X, d, T, n, T * 0.06, ox, oy); gl.strokeStyle = rgba(MRED, 0.2); gl.lineWidth = T * 1.0; gl.stroke(); gl.strokeStyle = rgba(MREDH, 0.26); gl.lineWidth = T * 0.55; gl.stroke(); gl.strokeStyle = rgba(OCHH, 0.4); gl.lineWidth = T * 0.22; gl.stroke(); gl.strokeStyle = rgba(CALH, 0.5); gl.lineWidth = Math.max(1, T * 0.06); gl.stroke();
      if (B && B.sh) { B.sh.width = B.sh.height = 1; B.li.width = B.li.height = 1; }
      B = { T, k, n, sh: cs, li: cl, x0, y0, w: w / k, h: h / k }; BMK.set(d, B); }
    return B.bad ? null : { B, ox, oy }; }
  XR.tracks.beam = (c, X, d, T, t, mv) => { const n = Math.max(10, Math.round(d.len * 2.5)), lo = lowFx(); c.lineCap = 'round'; c.lineJoin = 'round';
    { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i <= n; i++) { const Z = zpt(d, i / n), p = sp(X, Z.x, Z.y, Z.z); if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
      const m = T * 1.5; if (x1 + m < 0 || x0 - m > X.W() || y1 + m < 0 || y0 - m > X.H()) return; }   // (off the screen with all its light, its glows and its motes: nothing to draw)
    const path0 = (dyy, wob) => { c.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n, Z = zpt(d, u), p = sp(X, Z.x, Z.y, Z.z), w = wob ? Math.sin(u * 9 - t * 3) * wob : 0; if (i) c.lineTo(p[0], p[1] + dyy + w); else c.moveTo(p[0], p[1] + dyy + w); } };
    const P = beamPics(c, X, d, T, n);
    if (P) { const B = P.B; c.drawImage(B.sh, P.ox + B.x0, P.oy + B.y0, B.w, B.h); c.globalCompositeOperation = 'lighter'; c.drawImage(B.li, P.ox + B.x0, P.oy + B.y0, B.w, B.h); c.globalCompositeOperation = 'source-over'; }
    else { path0(T * 0.35, 0); c.strokeStyle = 'rgba(8,4,6,.25)'; c.lineWidth = T * 0.7; c.stroke(); }
    lit(c, () => { if (!P) { path0(T * 0.06, 0); c.strokeStyle = rgba(MRED, 0.2); c.lineWidth = T * 1.0; c.stroke(); c.strokeStyle = rgba(MREDH, 0.26); c.lineWidth = T * 0.55; c.stroke(); c.strokeStyle = rgba(OCHH, 0.4); c.lineWidth = T * 0.22; c.stroke(); c.strokeStyle = rgba(CALH, 0.5); c.lineWidth = Math.max(1, T * 0.06); c.stroke(); }   // (a beam of soft red-ochre light, warm white at its core)
      if (mv) { path0(T * 0.06, T * 0.08); c.strokeStyle = rgba(OCHH, 0.2); c.lineWidth = Math.max(1, T * 0.05); c.stroke(); const m = lo ? 2 : 3; for (let k = 0; k < m; k++) { const u = (t * 0.35 + k / m) % 1, Z = zpt(d, u), p = sp(X, Z.x, Z.y, Z.z); gla(c, p[0], p[1] + T * 0.06, T * 0.55, OCHH, 0.4 * Math.sin(Math.PI * u)); } } });   // (a pulse of the gaze running along it)
    if (mv && !lo) { c.fillStyle = rgba(CALH, 0.9); for (let k = 0; k < 6; k++) { const u = (t * 0.15 + k / 6) % 1, Z = zpt(d, u), p = sp(X, Z.x, Z.y, Z.z); c.globalAlpha = Math.sin(Math.PI * u) * 0.8; c.beginPath(); c.arc(p[0] + Math.sin(t + k * 2) * T * 0.25, p[1] - T * (0.1 + 0.25 * Math.abs(Math.sin(t * 0.7 + k))), Math.max(1, T * 0.03), 0, TAU); c.fill(); } c.globalAlpha = 1; } };   // (motes of dust turning in it)
  const slabBSpr = L => paint('bslab', L, [-0.7, -0.4, 0.7, 0.25], (K, S, X, A) => { const sd = 201;
    K.rbox(S, 0, 0.02, 0.56, 0.24, 0, 0.12, 0.04, (f, u, vv) => { A.basM(u * 3, vv * 3, sd, f === 't' ? 1.3 : 1.05, true); const M = K.M; if (f === 't' && Math.abs(Math.abs(u) - 0.44) < 0.02) A.ochM(u * 3, vv * 3, sd, 1.1, true); if (f === 'f' && Math.abs(vv - 0.06) < 0.014) A.ochM(u * 3, vv, sd, 1, true); void M; }); S.unlock();
    A.eyeStone(K, S, 0, -0.22, 0.3, sd + 3, { tone: 0.95, n: [0, 0.4, 1] }); });
  /* what floats in the beam's way: a lump of basalt with a sealed calcite eye set in its face */
  const bobSpr = L => paint('bbob', L, [-0.4, -0.62, 0.4, 0.1], (K, S, X, A) => { const sd = 205;
    X.lump(K, S, 0, -0.27, 0.32, 0.26, { amp: 0.22, fr: 3, sd: sd, bump: 0.5, leaf: 8, mat: (dx, dy, ao, e, nz, wx, wy) => { A.basM(wx * 3, wy * 3, sd + 1, 1.25, true); if (Math.abs(dy - 0.55) < 0.06) A.ochM(wx * 4, wy * 4, sd, 1, true); } }); S.unlock();
    A.eyeStone(K, S, 0, -0.3, 0.36, sd + 3, { tone: 1.05 }); });
  XR.ends.beam = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), R = riding(X, dev), side = sideOf(E, dev), away = R && R.from === side, O = otherEnd(E, dev), ux = Math.sign(X.sx(O.x) - x) || 1;
    if (!prop(c, 'eyeshrine', 0, x - ux * T * 0.55, y - T * 0.25, T, 0.5, L)) { c.fillStyle = '#242428'; c.fillRect(x - ux * T * 0.55 - T * 0.25, y - T * 1.5, T * 0.5, T * 1.25); }   // (the sealed eye shrine the beam comes from)
    const yt = deck(c, X, x, y, T, 0, L), ex = x - ux * T * 0.55, ey = y - T * 0.25 - T * 0.5 * 1.15;
    lit(c, () => { gla(c, ex, ey, T * 0.8, MREDH, 0.3 + (mv ? 0.08 * Math.sin(t * 1.7 + E.x) : 0)); c.fillStyle = rgba(MREDH, 0.12); c.beginPath(); c.moveTo(ex, ey - T * 0.1); c.lineTo(x + ux * T * 0.5, yt - T * 0.2); c.lineTo(x + ux * T * 0.5, yt + T * 0.1); c.lineTo(ex, ey + T * 0.1); c.closePath(); c.fill(); });   // (its light falling onto the dais and out along the beam)
    if (!away) { const b = mv ? Math.sin(t * 1.6 + E.x) * T * 0.03 : 0; pput(c, slabBSpr(L), x, yt + T * 0.02 + b, T * 0.8, ux); } };

  /* ======================= cens: the horned censer (Petrified Sanctuary, chain) ======================= */
  const censSpr = L => paint('cens', L, [-0.5, -0.9, 0.5, 0.15], (K, S, X, A) => { const sd = 211;
    const prof = h => h < 0.04 ? 0.12 : h < 0.32 ? 0.12 + 0.24 * Math.sin((h - 0.04) / 0.28 * Math.PI * 0.5) : h < 0.36 ? 0.37 : h < 0.62 ? 0.34 * Math.cos((h - 0.36) / 0.26 * Math.PI * 0.45) + 0.02 : Math.max(0.02, 0.07 - (h - 0.62) * 0.3);
    K.rev(S, 0, 0, prof, 0, 0.74, { mat: (u, h, ao) => { K.bronze(u * 3, h * 3, ao, sd, 0.35, false, 0.15); const M = K.M; M.r *= 0.7; M.g *= 0.6; M.b *= 0.55; if (Math.abs(h - 0.34) < 0.03) A.ochM(u * 3, h, sd, 1.1, true);
      if (h > 0.38 && h < 0.56) { const q = ((u * 7) % 1 + 1) % 1, z = (h - 0.47) / 0.07; if (Math.abs(q - 0.5) < 0.16 && Math.abs(z) < 0.6) { M.r = 0.1; M.g = 0.04; M.b = 0.03; M.mt = 0; M.er += 0.55; M.eg += 0.24; M.eb += 0.08; } } } }); S.unlock();   // (its pierced lid, the embers glowing through)
    for (const s of [-1, 1]) { K.tube(S, [[s * 0.05, -0.68], [s * 0.16, -0.78], [s * 0.2, -0.86]], 0.03, 0.012, (t, s2) => A.calcM(t * 4, s2, sd + 3, 1)); S.unlock(); } });   // (two little calcite horns on its crown)
  const LINKD = [3, 3];
  const chainLine = (c, x0, y0, x1, y1, T, cx, cy) => { c.lineCap = 'butt'; c.beginPath(); c.moveTo(x0, y0); if (cx != null) c.quadraticCurveTo(cx, cy, x1, y1); else c.lineTo(x1, y1); c.strokeStyle = '#141014'; c.lineWidth = Math.max(2, T * 0.075); c.stroke(); LINKD[0] = Math.max(2, T * 0.13); LINKD[1] = Math.max(1, T * 0.05); c.setLineDash(LINKD); c.strokeStyle = '#8A7448'; c.lineWidth = Math.max(1.2, T * 0.045); c.stroke(); c.strokeStyle = 'rgba(255,230,180,.45)'; c.lineWidth = Math.max(1, T * 0.015); c.stroke(); noDash(c); c.lineCap = 'round'; };
  const HORN_TOP = 4.0 * 0.42;   // (the horn pillar's tip over its feet, tiles, at its scale)
  XR.ends.cens = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), O = otherEnd(E, dev), ux = Math.sign(X.sx(O.tx) - X.sx(E.tx)) || 1, yt = deck(c, X, x, y, T, 0, L);
    if (!prop(c, 'hornpillar', 0, x - ux * T * 0.42, y - T * 0.2, T, 0.42, L, ux < 0)) { c.fillStyle = '#D8D1BB'; c.fillRect(x - ux * T * 0.42 - T * 0.12, y - T * 1.9, T * 0.24, T * 1.7); }
    if (mv && !lowFx()) for (let i = 0; i < 2; i++) { const f = (t * 0.35 + i / 2) % 1; mist(c, '120,108,104', x + Math.sin(t + i) * T * 0.15, yt - T * (0.3 + 0.8 * f), T * (0.1 + 0.18 * f), (1 - f) * 0.4); } };
  XR.zip.cens = (c, X, dev, T, R, me) => { const t = tT(X), mv = MV(), L = landOf(X), st = dev.st || {}, rd = R && R.dev === dev && R.kind === 'zip' && me, hot = rd && R.pumped ? 1 : 0, sw = rd ? (R.sway || 0) : 0, lo = lowFx();
    const P = sp(X, (dev.a.tx + dev.b.tx) / 2, (dev.a.ty + dev.b.ty) / 2, Math.max(dev.a.z, dev.b.z) + 1.4 + dev.len * 0.22), hx = P[0], hy = P[1];
    let qx, qy; if (rd) { qx = X.sx(me.x); qy = X.sy(me.y) - ((me.z || 0) + petH(me) * 0.9) * T; } else { const Q = cpt(dev, clamp(st.u ?? 0.5, 0, 1)); qx = X.sx(Q.x); qy = X.sy(Q.y) - Q.z * T; }
    /* the two chains from the horns' tips up to the ring it hangs from */
    for (const E of [dev.a, dev.b]) { const O = otherEnd(E, dev), ux = Math.sign(X.sx(O.tx) - X.sx(E.tx)) || 1, ex = X.sx(E.x) - ux * T * 0.42 + ux * T * 0.16, ey = X.sy(E.y) - T * 0.2 - T * HORN_TOP; chainLine(c, ex, ey, hx, hy, T, (ex + hx) / 2, Math.max(ey, hy) + T * 0.4); }
    lit(c, () => gla(c, hx, hy, T * (1.0 + 0.5 * hot), EMB, 0.12 + 0.2 * hot));
    c.strokeStyle = '#141014'; c.lineWidth = Math.max(2, T * 0.08); c.beginPath(); c.ellipse(hx, hy, T * 0.16, T * 0.12, 0, 0, TAU); c.stroke(); c.strokeStyle = '#C8A860'; c.lineWidth = Math.max(1, T * 0.04); c.stroke();   // (the ring)
    const L2 = Math.hypot(qx - hx, qy - hy) || 1, ux = (qx - hx) / L2, uy = (qy - hy) / L2, ang = Math.atan2(uy, ux);
    chainLine(c, hx, hy + T * 0.1, qx, qy, T);
    const cx = qx + ux * T * (rd ? 0.05 : 0.12), cy = qy + uy * T * (rd ? 0.05 : 0.12) + (rd ? T * (petH(me) * 0.9 + 0.1) : 0), sa = mv ? Math.sin(t * 2.0) * 0.22 - sw * 0.05 : 0;   // (the censer itself, swinging on its own short chain)
    if (rd) { c.strokeStyle = '#141014'; c.lineWidth = Math.max(2, T * 0.07); c.beginPath(); c.ellipse(qx, qy, T * 0.15, T * 0.11, ang, 0, TAU); c.stroke(); c.strokeStyle = '#C8A860'; c.lineWidth = Math.max(1, T * 0.035); c.stroke(); }   // (the grip ring the pet holds)
    const cs = censSpr(L), csc = T * 1.0, ca = sa + ang - Math.PI / 2; if (cs) { c.save(); c.translate(cx, cy); c.rotate(ca); c.drawImage(cs.cv, -cs.ax * csc / cs.P, -cs.ay * csc / cs.P + csc * 0.86, cs.cv.width * csc / cs.P, cs.cv.height * csc / cs.P); c.restore(); }
    const ox = cx - Math.sin(ca) * csc * 0.86, oy = cy + Math.cos(ca) * csc * 0.86, gx = cx - Math.sin(ca) * csc * 0.46, gy = cy + Math.cos(ca) * csc * 0.46;   // (its foot, its glowing belly)
    lit(c, () => { gla(c, gx, gy, T * (0.5 + 0.3 * hot), EMB, 0.35 + 0.25 * hot); }); void ox; void oy;
    if (mv && (!lo || rd)) { const np = lo ? 3 : 6; for (let i = 0; i < np; i++) { const f = (t * (0.35 + 0.5 * hot) + i / np) % 1; mist(c, i % 2 ? '110,100,98' : '150,134,124', gx - ux * T * f * 0.8 + Math.sin(i * 2 + t) * T * 0.25 * f, gy - T * 0.3 - f * T * (0.8 + 0.5 * hot), T * (0.12 + 0.34 * f), (1 - f) * 0.55); } c.fillStyle = rgba(EMB, 1); for (let i = 0; i < (lo ? 2 : 4); i++) { const f = (t * 0.9 + i / 4) % 1; c.globalAlpha = (1 - f) * 0.9; c.beginPath(); c.arc(gx + Math.sin(i * 3 + t * 2) * T * 0.2, gy - T * 0.2 - f * T * 0.9, Math.max(1, T * 0.03), 0, TAU); c.fill(); } c.globalAlpha = 1; }   // (ember smoke curling off, sparks rising)
    if (!rd) lit(c, () => gla(c, qx, qy, T * 0.4, EMB, 0.2 + (mv ? 0.08 * Math.sin(t * 2.4) : 0)));
    return true; };

  const BLINK = new WeakMap();
  /* ======================= lid: the eyelid (Petrified Sanctuary, bounce) ======================= */
  const lidFrameSpr = L => paint('lidf', L, [-0.95, -0.6, 0.95, 0.42], (K, S, X, A) => { const sd = 221, W = 1.6, Hg = 0.27;
    K.contact(S, 0, 0.06, 0.92, 0.34, 0.6);
    K.rev(S, 0, 0.02, h => 0.8 - h * 0.6, 0, 0.06, { mat: (u, h) => A.basM(u * 3, h * 3, sd + 5, 0.85), top: true, capMat: (x, h1, ao, a, b, c2, ey) => { A.basM(x * 3, (ey || 0) * 3, sd + 6, 0.8); if (Math.abs(Math.hypot(x, (ey || 0) * 0.77) - 0.68) < 0.025) A.ochM(x * 4, ey || 0, sd, 0.9, true); } }); S.unlock();   // (a low basalt plinth under it)
    for (const s2 of [-1, 1]) { K.rbox(S, s2 * 0.5, 0.0, 0.12, 0.08, 0.06, 0.12, 0.02, (f, u, vv) => A.basM(u * 3, vv * 3, sd + 5, 0.9)); } S.unlock();   // (two feet)
    X.plate(K, S, almondPts(0, -0.08, W, Hg, 22), [0, 1, 0.1], 0.03, (x, y) => A.basM(x * 3, y * 3, sd, 0.9, true)); S.unlock();   // (the frame's side, its thickness)
    X.plate(K, S, almondPts(0, -0.16, W, Hg, 22), [0, 0.3, 1], 0.05, (x, y, ao, e) => { A.basM(x * 3, y * 3, sd + 1, 1.3, true); const M = K.M, ex = x / (W / 2), ey = (y + 0.16) / Hg, rr = Math.hypot(ex, ey * 0.8); if (e > 0.4) A.ochM(x * 4, y * 4, sd, 1.1, true); if (Math.abs(rr - 0.78) < 0.03) A.ochM(x * 4, y * 4, sd, 1.0, true); }); S.unlock();   // (its top, rimmed in ochre)
    X.plate(K, S, almondPts(0, -0.16, W * 0.78, Hg * 0.72, 20), [0, 0.3, 1], 0.03, (x, y) => { const M = K.M; M.r = 0.04; M.g = 0.03; M.b = 0.035; M.rg = 0.5; M.ao = 0.4; }); S.unlock();   // (the socket, dark)
    for (const s2 of [-1, 1]) { X.lump(K, S, s2 * W * 0.47, -0.17, 0.07, 0.05, { amp: 0.15, fr: 3, sd: sd + 3 + s2, bump: 0.3, leaf: 8, mat: (dx, dy, ao, e, nz, wx, wy) => A.ochM(wx * 4, wy * 4, sd, 1.2, true) }); } S.unlock(); });   // (ochre bosses at its corners)
  /* the eyelid itself: a calcite membrane over the socket, its seam and lashes cut dark; three openings (closed, half, wide on the gold iris) */
  const eyeSpr = (key, L, o, W, Hg, sd) => paint(key + o, L, [-W * 0.6, -0.12 - Hg * 1.3, W * 0.6, 0.12], (K, S, X, A) => { const op = [0, 0.5, 0.95][o];
    X.plate(K, S, almondPts(0, -0.1, W, Hg, 20), [0, 0.3, 1], 0.035, (x, y) => eyeOpen(A, K, x / (W / 2), (y + 0.1) / Hg, sd, op, 1.08)); S.unlock();
    const c = S.c; c.save(); c.strokeStyle = 'rgba(40,26,22,.85)'; c.lineCap = 'round'; const hw = W / 2, lid = o ? op * 0.82 : 0, f = u => Hg * lid * (1 - u * u), cy = -0.1 + Hg * 0.12;
    c.lineWidth = 0.014; c.globalAlpha = 0.5; c.beginPath(); c.moveTo(-hw * 0.8, cy - Hg * 0.25); c.quadraticCurveTo(0, cy - Hg * 0.25 - Hg * 0.9 - f(0) * 1.2, hw * 0.8, cy - Hg * 0.25); c.stroke(); c.globalAlpha = 1;   // (the lid's crease)
    c.lineWidth = 0.026; c.beginPath(); for (let i = 0; i <= 16; i++) { const u = i / 8 - 1; const yy = cy - f(u) + Hg * 0.35 * (1 - u * u) * (o ? 0 : 1); if (i) c.lineTo(u * hw * 0.95, yy); else c.moveTo(u * hw * 0.95, yy); } c.stroke();   // (the seam, or the upper lid's edge)
    if (o) { c.beginPath(); for (let i = 0; i <= 16; i++) { const u = i / 8 - 1; if (i) c.lineTo(u * hw * 0.95, cy + f(u)); else c.moveTo(u * hw * 0.95, cy + f(u)); } c.stroke(); }
    c.lineWidth = 0.02; for (const u of [-0.55, -0.2, 0.2, 0.55]) { const x0 = u * hw * 0.95, y0 = cy + (o ? f(u) : Hg * 0.35 * (1 - u * u)) + 0.004; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + u * hw * 0.22, y0 + Hg * 0.45); c.stroke(); }   // (four lashes, splayed)
    c.restore(); });
  const lidSpr = (L, o) => eyeSpr('lid', L, o, 1.6 * 0.76, 0.27 * 0.7, 227);
  XR.ends.lid = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), st = dev.st || {}, side = sideOf(E, dev), mine = st.at === side, sq = mine ? clamp(st.sq || 0, 0, 1.4) : 0, ld = st.land && !mine ? st.land : 0, k = Math.max(sq, ld);
    const S2 = T * 1.22; if (!pput(c, lidFrameSpr(L), x, y, S2)) daisPlain(c, x, y, T, L);
    let bo = BLINK.get(dev); if (!bo) { bo = { a: -9, b: -9 }; BLINK.set(dev, bo); } const sd2 = side === 'a' ? 'a' : 'b'; if (sq > 0.25) bo[sd2] = t; const ob = clamp(1 - (t - bo[sd2]) / 0.4, 0, 1), k2 = Math.max(k, ob);   // (it blinks open as the pet lands, and closes again after)
    const o = k2 > 0.5 ? 2 : k2 > 0.12 ? 1 : 0, ly = y - S2 * (0.06 - 0.04 * sq), blink = mv && !mine && Math.sin(t * 0.7 + E.x * 3) > 0.985 ? 1 : 0;   // (now and then it twitches half open in its sleep)
    if (k2 > 0.05) lit(c, () => gla(c, x, ly - T * 0.1, T * (0.6 + 0.8 * k2), OCHH, 0.2 + 0.45 * k2));
    if (!pput(c, lidSpr(L, Math.max(o, blink)), x, ly, S2 * (1 + 0.08 * sq), 1, 0, 1 - 0.25 * sq)) { c.fillStyle = '#D8D1BB'; c.beginPath(); c.ellipse(x, ly - T * 0.1, T * 0.6, T * 0.15 * (1 - 0.25 * sq), 0, 0, TAU); c.fill(); }
    if (mv && !lowFx() && k > 0.3) { c.fillStyle = rgba(OCHH, 1); for (let i = 0; i < 4; i++) { const f = (t * 1.5 + i / 4) % 1; twinkle(c, x + (hh(i, 7, 3) - 0.5) * T * 0.9, ly - T * 0.1 - f * T * 0.8, T * 0.05, (1 - f) * k); } } };

  /* ======================= gaze: the gaze stone (Petrified Sanctuary, djump) ======================= */
  const gazeEye = (L, o) => eyeSpr('gazee', L, o, 0.9, 0.15, 233);
  const gazeSock = L => paint('gazes', L, [-0.65, -0.4, 0.65, 0.1], (K, S, X, A) => { const sd = 231;
    X.plate(K, S, almondPts(0, -0.1, 1.12, 0.2, 18), [0, 0.3, 1], 0.04, (x, y, ao, e) => { A.basM(x * 3, y * 3, sd, 1.3, true); if (e > 0.35) A.ochM(x * 4, y * 4, sd, 1.15, true); }); S.unlock();   // (an ochre-lipped almond of basalt set in the dais)
    X.plate(K, S, almondPts(0, -0.1, 0.98, 0.165, 18), [0, 0.3, 1], 0.02, (x, y) => { const M = K.M; M.r = 0.04; M.g = 0.03; M.b = 0.03; M.rg = 0.5; M.ao = 0.4; }); S.unlock(); });
  const gazeSpr = (L, o) => gazeEye(L, o);
  /* the gaze's rings: ochre light, a dark band under it so it reads on any ground; far half or near half */
  const gazeRingSpr = (half, on) => mk('bgring' + half + (on ? 1 : 0), 2, 0.84, g => { g.save(); g.beginPath(); if (half === 1) g.rect(0, 0, 2, 0.42); else if (half === 2) g.rect(0, 0.42, 2, 0.42); else g.rect(0, 0, 2, 0.84); g.clip();
    const e = (w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(1, 0.42, 0.9, 0.36, 0, 0, TAU); g.stroke(); };
    e(0.22, on ? 'rgba(255,214,150,.25)' : 'rgba(238,214,160,.12)'); e(0.1, 'rgba(26,14,12,.5)'); e(0.09, on ? 'rgba(255,236,196,.6)' : 'rgba(224,170,110,.45)'); e(0.045, on ? '#FFF4DC' : '#E8C890'); e(0.016, '#FFFFFF');
    g.fillStyle = on ? '#FFFFFF' : '#F4DEB0'; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; g.beginPath(); g.arc(1 + Math.cos(a) * 0.9, 0.42 + Math.sin(a) * 0.36, 0.028, 0, TAU); g.fill(); } g.restore(); });
  XR.ends.gaze = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), st = dev.st || {}, side = sideOf(E, dev), mine = st.at === side, R = riding(X, dev);
    const fly = mine && R && R.ph === 'fly' ? Math.max(0, 1 - (R.t || 0) * 0.7) : 0, land = st.land && !mine ? st.land : 0, k = Math.max(fly, land), yt = deck(c, X, x, y, T, k, L);
    const o = k > 0.5 ? 2 : k > 0.1 ? 1 : mv && Math.sin(t * 0.9 + E.x * 2) > 0.9 ? 1 : 0;
    pput(c, gazeSock(L), x, yt + T * 0.08, T); if (!pput(c, gazeSpr(L, o), x, yt + T * 0.08, T)) { c.fillStyle = '#D8D1BB'; c.beginPath(); c.ellipse(x, yt - T * 0.04, T * 0.45, T * 0.12, 0, 0, TAU); c.fill(); }
    lit(c, () => gla(c, x, yt - T * 0.1, T * (0.5 + 0.7 * k), OCHH, 0.12 + 0.5 * k));
    if (mv) { const n = k > 0.05 ? 3 : 1; for (let i = 0; i < n; i++) { const f = (t * (k > 0.05 ? 1.4 : 0.35) + i / n) % 1, w = T * (0.8 + 0.6 * f) * (k > 0.05 ? 1 : 0.7); putWH(c, gazeRingSpr(0, k > 0.3), x, yt - T * 0.12 - f * T * (k > 0.05 ? 2.6 : 0.9), w, w * 0.42, (1 - f) * (k > 0.05 ? 0.9 : 0.35)); } } };   // (rings of its light rising: a slow one at rest, a stream as it throws)
  XR.pl.gaze = { under(c, X, S, T, R, me, t, mv) { if (R.ph !== 'fly') return true; jumpRings(c, X, T, R, t, mv, 1, 'gaze'); if (me) lit(c, () => gla(c, X.sx(me.x), X.sy(me.y) - ((me.z || 0) + 0.3) * T, T * 0.9, OCHH, 0.25)); return true; },
    over(c, X, S, T, R, me, t, mv) { if (R.ph !== 'fly') return true; jumpRings(c, X, T, R, t, mv, 2, 'gaze'); jumpCue(c, X, T, R, me, t, mv); return true; } };
  XR.pl.shbnc = { under(c, X, S, T, R, me, t, mv) { return bounceCue.under(c, X, S, T, R, me, t, mv, LAV); }, over(c, X, S, T, R, me, t, mv) { return bounceCue.over(c, X, S, T, R, me, t, mv, LAV); } };
  XR.pl.lid = { under(c, X, S, T, R, me, t, mv) { return bounceCue.under(c, X, S, T, R, me, t, mv, OCHH); }, over(c, X, S, T, R, me, t, mv) { return bounceCue.over(c, X, S, T, R, me, t, mv, OCHH); } };

  /* ======================= the three plays' bursts (dev.st.pfx), in each ride's own light ======================= */
  const PFC = { banfly: OCHH, plift: OCHH, shbnc: LAV, veil: LAV, lid: OCHH, gaze: OCHH };
  const pfx = (c, X, dev, f, a, T) => { const rgb = PFC[dev.g] || OCHH, P = sp(X, f.x, f.y, f.z), px = P[0], py = P[1], e = 1 - (1 - a) * (1 - a), big = f.big ? 1.5 : 1;
    if (f.k === 1) { const w = T * (0.6 + 2.2 * e) * big; putWH(c, ringSpr(rgb), px, py - T * 0.1, w, w * 0.42, 1 - a); if (!lowFx()) { c.fillStyle = rgba(CALH, (1 - a) * 0.9); for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + dev.id; c.beginPath(); c.arc(px + Math.cos(an) * w * 0.45, py - T * 0.1 + Math.sin(an) * w * 0.19 - e * T * 0.4, Math.max(1, T * 0.035), 0, TAU); c.fill(); } } if (f.big) lit(c, () => gla(c, px, py - T * 0.3, T * 1.8, rgb, 0.5 * (1 - a))); return true; }   // (a ring of light and calcite grit thrown off the pad)
    if (f.k === 2) { const w = T * (0.4 + 1.3 * e) * big; putWH(c, ringSpr(rgb), px, py, w, w, 0.8 * (1 - a)); lit(c, () => gla(c, px, py, T * 0.9 * big, CALH, 0.8 * (1 - a) * (1 - a))); return true; }
    if (f.k === 3) { mist(c, dev.g === 'veil' ? '214,210,240' : '226,218,196', px, py + T * 0.2, T * (0.3 + 0.6 * e), 0.45 * (1 - a)); return true; }   // (a puff of air off the cloth)
    if (f.k === 4) { const w = T * (0.5 + 1.8 * e) * big; putWH(c, dev.g === 'plift' ? lidRingSpr(2, true) : gazeRingSpr(0, true), px, py, w, w * 0.42, 1 - a); lit(c, () => gla(c, px, py, T * 1.5, rgb, 0.7 * (1 - a))); return true; }
    return false; };
  for (const g of Object.keys(PFC)) XR.pfx[g] = pfx;

  /* ---------- the launch, surf and slide rides in flight (under the pet) ---------- */
  const basUnder = (c, X, S, T, R, me, t, mv) => { const d = R.dev, g = d.g, lo = lowFx(), L = landOf(X);
    if (R.play === 'surf' || R.play === 'slide') { const fromA = R.from === 'a', at = u => zpt(d, fromA ? u : 1 - u);
      if (R.play === 'surf' && R.ph === 'zoom' && R.bub) for (const b of R.bub) { if (b.st || b.u < R.u) continue; const Z = at(b.u), Pp = sp(X, Z.x, Z.y, Z.z), px = Pp[0], py = Pp[1], pr = clamp(1 - (b.u - R.u) / 0.3, 0, 1);
          const gy = py - T * (0.2 + 0.35 * pr) - (mv ? Math.abs(Math.sin(t * 3 + b.u * 20)) * T * 0.08 : 0), sc = T * (0.7 + 0.25 * pr);   // (a sealed eye stone floating in the beam, in the way)
          c.fillStyle = 'rgba(8,4,6,.3)'; c.beginPath(); c.ellipse(px, py + T * 0.05, sc * 0.35, sc * 0.1, 0, 0, TAU); c.fill(); lit(c, () => gla(c, px, gy, T * (0.5 + 0.3 * pr), MREDH, 0.25 + 0.25 * pr));
          if (!pput(c, bobSpr(L), px, gy + sc * 0.3, sc, 1, mv ? Math.sin(t * 2 + b.u * 9) * 0.12 : 0)) { c.fillStyle = '#D8D1BB'; c.beginPath(); c.ellipse(px, gy, sc * 0.4, sc * 0.12, 0, 0, TAU); c.fill(); }
          if (pr > 0.55) { c.strokeStyle = rgba(CALH, 0.5 + 0.5 * (mv ? Math.sin(t * 18) : 1)); c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.ellipse(px, py, T * 0.45, T * 0.18, 0, 0, TAU); c.stroke(); } }   // (hop!)
      if (R.ph === 'enter' || R.ph === 'zoom' || R.ph === 'exit') { if (!me) return true; let rx, ry; if (R.ph === 'enter') { const Z = at(0), Pp = sp(X, Z.x, Z.y, Z.z); rx = Pp[0]; ry = Pp[1]; } else if (R.ph === 'exit') { const Z = at(1), Pp = sp(X, Z.x, Z.y, Z.z); rx = Pp[0]; ry = Pp[1]; } else { const hz = R.hop > 0 ? Math.sin(Math.PI * (1 - R.hop / 0.5)) : 0; rx = X.sx(me.x); ry = X.sy(me.y) - ((me.z || 0) - 0.85 * hz) * T; }
        const ang = (R.dir || 0) + (fromA ? Math.PI : 0), bx = Math.cos(ang), by = Math.sin(ang), fx = bx > 0 ? -1 : 1, zm = R.ph === 'zoom' && mv;
        if (g === 'arcr') { if (zm) lit(c, () => { for (let k = 0; k < 5; k++) { const f = (t * 3 + k / 5) % 1; gla(c, rx + bx * T * (0.3 + 1.2 * f), ry + T * 0.12 + by * T * 0.5 * f, T * 0.25 * (1 - f * 0.5), OCHH, (1 - f) * 0.6); } }); pput(c, sledSpr(L), rx, ry + T * 0.16, T * 0.95, -fx, mv ? Math.sin(t * 6) * 0.03 : 0);   // (the sled on its runner, sparks of ochre off the rail)
          if (zm) { c.fillStyle = 'rgba(214,208,236,.85)'; c.beginPath(); c.moveTo(rx - fx * T * 0.3, ry - T * 0.05); c.quadraticCurveTo(rx - fx * T * 0.8, ry - T * 0.25 + Math.sin(t * 9) * T * 0.08, rx - fx * T * 1.2, ry + T * 0.0 + Math.sin(t * 7) * T * 0.1); c.lineTo(rx - fx * T * 0.3, ry + T * 0.1); c.closePath(); c.fill(); }   // (its veil streaming behind)
          return true; }
        if (g === 'beam') { if (zm) lit(c, () => { c.lineCap = 'round'; for (let j = 0; j < 2; j++) { c.strokeStyle = rgba(j ? MREDH : OCHH, 0.5); c.lineWidth = Math.max(1, T * 0.06); c.beginPath(); for (let k = 0; k <= 8; k++) { const f = k / 8, px2 = rx + bx * T * 1.5 * f, py2 = ry + T * 0.12 + by * T * 0.7 * f + Math.sin(f * 7 - t * 8 + j * 2) * T * 0.1 * f; if (k) c.lineTo(px2, py2); else c.moveTo(px2, py2); } c.stroke(); } });   // (streamers of its light off the slab)
          if (!pput(c, slabBSpr(L), rx, ry + T * 0.2, T * 1.15, -fx, mv ? Math.sin(t * 5) * 0.04 : 0)) { c.fillStyle = '#242428'; c.fillRect(rx - T * 0.5, ry, T, T * 0.15); } return true; }
        return true; }
      return true; }
    if (R.play === 'geyser') { if (!(R.ph === 'rise' || (R.ph === 'fly' && R.u < 0.25)) || !R.p) return true; const px = X.sx(R.p.x), py = X.sy(R.p.y) - T * 0.14, top = R.ph === 'rise' ? (me.z || 0) : (R.H0 || 2) * (1 - R.u * 4), h = Math.max(0.2, top) * T, al = R.ph === 'rise' ? 1 : 1 - R.u * 4, wb = mv ? Math.sin(t * 8) * T * 0.04 : 0;
      putWH(c, jetSpr(), px + wb * 0.5, py - h / 2, T * 0.85, h, 0.95 * al);   // (a column of pure water)
      lit(c, () => { gla(c, px, py - h * 0.4, T * 1.1, WAT, 0.35 * al); if (!lo) { c.fillStyle = rgba(CALH, 0.1 * al); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.3 + (mv ? Math.sin(t + i) * 0.05 : 0), L2 = h * 1.1; c.beginPath(); c.moveTo(px, py - h * 0.1); c.lineTo(px + Math.cos(a - 0.05) * L2, py - h * 0.1 + Math.sin(a - 0.05) * L2); c.lineTo(px + Math.cos(a + 0.05) * L2, py - h * 0.1 + Math.sin(a + 0.05) * L2); c.closePath(); c.fill(); } } });   // (soft rays fanning up behind it)
      if (mv) { c.fillStyle = rgba('240,252,255', al); for (let i = 0; i < (lo ? 6 : 12); i++) { const k = (t * 1.6 + i / 12) % 1, sg = i % 2 ? 1 : -1; c.beginPath(); c.arc(px + sg * (T * 0.3 + T * 0.6 * k), py - h + k * k * h * 0.5, Math.max(1, T * 0.045), 0, TAU); c.fill(); } c.fillStyle = rgba(LAV, al); for (let i = 0; i < (lo ? 3 : 5); i++) { const k = (t * 1.2 + i / 5) % 1; twinkle(c, px + Math.sin(i * 2.3 + t * 3) * T * 0.25, py - h * k, T * 0.07, al * (1 - k * 0.5)); } }   // (spray off its crown, glints rising in it)
      return true; }
    if (R.play === 'cannon') { if (R.ph !== 'fly' || !R.p || !R.q || !me) return true; const u = R.u || 0, N = 10, pos = v => { v = clamp(v, 0, 1); return sp(X, lerp(R.p.x, R.q.x, v), lerp(R.p.y, R.q.y, v), (R.H || 0) * 4 * v * (1 - v) + (R.H0 || 0) * (1 - v)); };
      c.lineCap = 'round'; c.lineJoin = 'round'; const trail = (wob) => { c.beginPath(); for (let k = 0; k <= N; k++) { const p = pos(u - k * 0.035), o = wob * Math.sin(k * 0.9 - t * 9) * k / N; if (k) c.lineTo(p[0], p[1] + o); else c.moveTo(p[0], p[1] + o); } };
      trail(0); c.strokeStyle = 'rgba(216,209,187,.22)'; c.lineWidth = T * 0.26; c.stroke();   // (a streak of calcite dust across the dark)
      lit(c, () => { trail(0); c.strokeStyle = rgba(OCHH, 0.2); c.lineWidth = T * 0.7; c.stroke(); trail(T * 0.22); c.strokeStyle = rgba(OCHH, 0.5); c.lineWidth = T * 0.09; c.stroke(); });
      if (mv && !lo) { c.fillStyle = rgba(CALH, 1); for (let i = 0; i < 7; i++) { const q = (t * 2 + i / 7) % 1, p = pos(u - q * N * 0.035); twinkle(c, p[0] + (hh(i, 1, 13) - 0.5) * T * 0.5, p[1] + (hh(i, 2, 13) - 0.5) * T * 0.4 + q * T * 0.3, T * 0.07, 1 - q); } }
      const sx = X.sx(me.x), sy = X.sy(me.y) - (me.z || 0) * T - T * 0.35; lit(c, () => gla(c, sx, sy, T * 0.9, OCHH, 0.4)); c.strokeStyle = rgba(OCHH, 0.8); c.lineWidth = Math.max(1, T * 0.04); const sa = mv ? t * 7 : 0; c.beginPath(); c.ellipse(sx, sy, T * 0.55, T * 0.22, sa * 0.2, sa, sa + 4.2); c.stroke();   // (a whirl of ochre about the pet)
      return true; }
    return false; };
  const prevU = XR.under; XR.under = (c, X, S, T, R, me, t, mv) => { if (R && R.dev && BR.has(R.dev.g)) { let r = false; try { r = basUnder(c, X, S, T, R, me, t, mv); } catch (e) { r = false; } if (r) return true; } return prevU ? prevU(c, X, S, T, R, me, t, mv) : false; };

  /* ---------- the lights, on the GPU (called from the GL over pass) ---------- */
  const GC = { brope: ['#EED6A0', 1.25], stairs: ['#EED6A0', 0.5], banfly: ['#EED6A0', 0.25], plift: ['#EED6A0', 0.7], bjet: ['#D6F0F8', 0.3], shbnc: ['#D2CEF6', 0.3], veil: ['#D2CEF6', 0.25], arcr: ['#EED6A0', 0.45], horn: ['#EED6A0', 1.4], beam: ['#E89680', 0.8], cens: ['#FFB070', 0.5], lid: ['#EED6A0', 0.2], gaze: ['#EED6A0', 0.3] };   // (each end's light: its colour, its height over the end, tiles)
  const prevG = XR.glow; XR.glow = (Q, X, S, T) => { let n = prevG ? (prevG(Q, X, S, T) || 0) : 0; if (!S || !S.devs || !Q || !Q.glow) return n; if (HAS_W && window.BAS_CROSS && window.BAS_CROSS.on()) return n; /* Rift 9 in HD: (423u lays its own light) */ const t = tT(X), lo = lowFx(), stl = still();
    for (const d of S.devs) { const gc = GC[d.g]; if (!gc) continue; const st = d.st || {};
      for (const E of [d.a, d.b]) { const sx = X.sx(E.x), sy = X.sy(E.y) - (d.pg === 'flap' ? (E.z || 0.9) * T : 0); if (!onScr(X, sx, sy, T * 3)) continue; const here = st.at === sideOf(E, d), ch = here ? clamp(Math.max(st.charge || 0, st.sq || 0), 0, 1) : 0, br = stl ? 1 : 0.85 + 0.15 * Math.sin(t * 2 + E.x);
        Q.glow(sx, sy - T * gc[1], T * (0.85 + 0.7 * ch), gc[0], (0.12 + 0.3 * ch) * br); n++;
        if (!lo && Q.star) { const k = stl ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.7 + E.x * 5); Q.star(sx + T * 0.25 * Math.sin(E.y), sy - T * (gc[1] + 0.3), T * 0.08, 0.5 * k, '#FFF4DC'); n++; } }
      if (d.kind === 'zip') { const P = sp(X, (d.a.tx + d.b.tx) / 2, (d.a.ty + d.b.ty) / 2, Math.max(d.a.z, d.b.z) + 1.4 + d.len * 0.22); if (onScr(X, P[0], P[1], T * 4)) { Q.glow(P[0], P[1] - T * 0.4, T * 1.6, gc[0], 0.16); n++; } }
      else if ((d.g === 'beam' || d.g === 'arcr') && !lo) { for (let k = 1; k < 4; k++) { const Z = zpt(d, k / 4), p = sp(X, Z.x, Z.y, Z.z); if (onScr(X, p[0], p[1], T * 3)) { Q.glow(p[0], p[1], T * 1.2, gc[0], d.g === 'beam' ? 0.12 : 0.07); n++; } } } }
    const R = ride(S), me = X.me; if (R && R.dev && GC[R.dev.g] && me && (R.ph === 'fly' || R.ph === 'zoom' || R.ph === 'rise' || R.ph === 'bnc' || R.kind === 'zip')) { Q.glow(X.sx(me.x), X.sy(me.y) - ((me.z || 0) + 0.4) * T, T * 0.9, GC[R.dev.g][0], 0.18); n++; }
    return n; };

  /* ---------- warm the paintings on the loading screen (the land's rides only), chained onto the rift's preload ---------- */
  const WARM = { clo: [() => daisSpr('clo'), () => bellSpr('clo', false), () => bellSpr('clo', true), () => archSpr('clo'), () => slabSpr('clo', 0), () => slabSpr('clo', 1), () => slabSpr('clo', 2), () => stubSpr('clo'), () => colSpr('clo'), () => pylonSpr('clo', 0), () => pylonSpr('clo', 1), () => pylonSpr('clo', 2), () => pylonSpr('clo', 3)],
    crt: [() => daisSpr('crt'), () => basinSpr('crt'), () => shbBaseSpr('crt'), () => shbFrontSpr('crt'), () => facetSpr('crt'), () => colSpr('crt'), () => apilSpr('crt'), () => agpSpr('crt'), () => sledSpr('crt')],
    snc: [() => daisSpr('snc'), () => hblkSpr('snc'), () => hornSpr('snc'), () => slabBSpr('snc'), () => bobSpr('snc'), () => censSpr('snc'), () => lidFrameSpr('snc'), () => lidSpr('snc', 0), () => lidSpr('snc', 1), () => lidSpr('snc', 2), () => gazeSock('snc'), () => gazeSpr('snc', 0), () => gazeSpr('snc', 1), () => gazeSpr('snc', 2)] };
  try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.basilica; if (Rf && !Rf.__basr) { Rf.__basr = 1; const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) { a = []; } const L = P && P.F ? LOF[P.F.biome] : null; if (!L || (P.S && P.S.kind === 'boss')) return a; return a.concat(WARM[L].map(f => () => { try { f(); } catch (e) {} })); }; } } catch (e) {}

  const api = { XR, PST, DBG, WARM, get land() { return LAST; }, set land(v) { if (LACC[v]) LAST = v; }, paints: () => PNT.size };
  if (HAS_W) window.BAS_RIDES = api;
  return api;
})();
