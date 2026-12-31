/* v620 MR: Rift 8's rides, the Hollow Moon's isles (ashm = mare, the Mare of Ash; geod = shafts, the Hollow Shafts; marb = innertide,
   the Moon Castle). Thirteen devices, each its own painted model in the rift's art language (the user, 2026-12-21: "I want the
   transitional devices to be fun and interactive, like a ride where player can jump, fly, hop, or double jump higher"):
     the Mare of Ash (grey regolith, black basalt, pale-blue glyphs, silver):
       crbnc   the crater bounce: a little raised crater whose floor is a springy silver-blue membrane lashed to its rim by silver
               pegs; it sinks as the pet lands and ash puffs off the rim (bounce)
       obzip   the obelisk swing: a leaning basalt obelisk with pale-blue glyphs and a crescent hook at each end, a silver chain
               slung between them; the pet hangs from a crescent handle, the chain pulled into a V by its weight (chain)
       ashsled the ash sled: a ribbon of moonbeam light from a moonstone lamp to the far one; the pet rides a curled pumice sled
               on silver runners and hops the ash bubbles in its way (surf)
       geocan  the geode cannon: a split geode lined with violet crystals, a crystal barrel in a silver collar that tracks the aim,
               the crystals kindling as it charges (cannon)
     the Hollow Shafts (violet dark, moonstone, silver rings):
       gbub    the gravity bubble: a translucent sphere girt with two turning silver rings; the pet floats in it, each flap a pulse
               of the rings; the stars are moonstone motes (flap)
       gring   the gravity ring sling: a standing silver ring with a glyph groove and four moonstones on a crystal plinth; the
               double-jump rings are silver gravity rings (djump)
       cstep   the crystal steps: floating moonstone clusters on shards of basalt (stones)
       mlift   the moonstone lift: a vent ringed with crystals that pulses blue and throws the pet up a column of motes (geyser)
     the Moon Castle (white marble, gold, lanterns, still water):
       mspring the moon spring machine (v621 FR, in place of v620's moon boat): a white marble drum inlaid with lapis crescents, a
               brass coil spring in its well under a marble platen with a pietra-dura crescent, two brass columns either side with
               three moonstone lamps each that light as the spring is wound, gilt gears at their feet that whirr as it winds, gold
               crescent finials; the rings in the air are gold hoops set with pietra dura, the third (after a perfect wind) a
               brighter one (bjump: BOUNCE's wind, then JUMP's doubles)
       lantfly the moon lantern: a great brass-and-silk lantern balloon the pet hangs from; each flap flares its flame; the stars
               are little floating lanterns (flap)
       dome    the onion dome: a white marble drum inlaid with gold and pietra dura, a taut silk dome on it that squashes (bounce)
       fjet    the lotus fountain: a marble basin with a pearl lotus whose jet throws the pet; the rings are rings of water (djump)
       minsw   the minaret swing: a slender minaret at each end, a gold chain between, a lantern-ring handle (chain)
   The solid pieces are painted once by the Hollow Moon's own software shading (MOON_PROPS, 20zi3: BELPROPS' kit in each land's light,
   ash / deep / castle) as new pictures in its DEF (as 20zi3b's), warmed with the stage (the rift's preload, chained); the land's own
   obelisk and minaret are reused. What moves (membranes, chains, ribbons of light, jets, rings, tokens) is drawn each frame from
   pictures baked once (mk) and cheap strokes; the lights also ride the GPU through XR.glow. still() (reduceMotion): nothing bobs,
   turns or pulses; lowFx: fewer motes. Hooks into STORM_ISLES_GL's XR registry as 20zzk3i (Rift 7's), and the v619 plays' XR.pl /
   XR.pfx (20zzk3e "v619 PL"). Without the painter (MOON_PROPS off) each end falls back to a plain drawn shape. */
const MOON_RIDES = (() => {
  const G = typeof STORM_ISLES_GL !== 'undefined' ? STORM_ISLES_GL : null; if (!G || !G.XR || !G.kit) return null;
  const XR = G.XR, K0 = G.kit(), { scr, zoomPt, cablePt, ride, cur, tT, still, sideOf, otherEnd, glowA, shadowE, petH, lowFx, onScr, TAU, clamp, lerp, hh } = K0;
  const A = typeof MOON_PROPS !== 'undefined' ? MOON_PROPS : null;
  const HAS_W = typeof window !== 'undefined';
  const MV = () => (still() ? 0 : 1);
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const SPR = new Map();
  const mk = (key, w, h, f) => { let s = SPR.get(key); if (s !== undefined) return s; s = null; try { if (typeof document !== 'undefined') { const R = 80, cv = document.createElement('canvas'); cv.width = Math.ceil(w * R); cv.height = Math.ceil(h * R); const g = cv.getContext('2d'); g.scale(R, R); f(g); s = { cv, w, h }; } } catch (e) { s = null; } SPR.set(key, s); return s; };
  const put = (c, s, x, y, T, ax, ay) => { if (s) c.drawImage(s.cv, x - ax * T, y - ay * T, s.w * T, s.h * T); };
  const putS = (c, s, x, y, sx, sy, ax, ay) => { if (s) c.drawImage(s.cv, x - ax * sx, y - ay * sy, s.w * sx, s.h * sy); };
  const putR = (c, s, x, y, sc, ax, ay, a, fx, fy) => { if (!s) return; c.save(); c.translate(x, y); if (fx || fy) c.scale(fx || 1, fy || 1); if (a) c.rotate(a); c.drawImage(s.cv, -ax * sc, -ay * sc, s.w * sc, s.h * sc); c.restore(); };
  const lit = (c, f) => { c.globalCompositeOperation = 'lighter'; f(); c.globalCompositeOperation = 'source-over'; };
  const rgba = (rgb, a) => `rgba(${rgb},${clamp(a, 0, 1).toFixed(3)})`;
  const riding = (X, dev) => { const R = ride(cur(X)); return R && R.dev === dev ? R : null; };
  const st0 = (E, dev) => { const st = dev.st || {}, side = sideOf(E, dev), here = st.at === side; return { st, here, ch: here && (st.mode === 'brew' || st.mode === 'charge') ? clamp(st.charge || 0, 0, 1) : 0, fl: here && st.mode === 'fly' ? 1 : 0, ld: (st.land || 0) * (st.at !== side ? 1 : 0) }; };
  const poly = (g, P) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
  const path = (c, P, dy) => { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1] + (dy || 0)) : c.moveTo(p[0], p[1] + (dy || 0))); };
  const trackPts = (X, d, n, w) => { const dx = d.b.x - d.a.x, dy = d.b.y - d.a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, C = [], Aa = [], B = []; for (let i = 0; i <= n; i++) { const Z = zoomPt(d, i / n); C.push(scr(X, Z)); if (w) { Aa.push(scr(X, { x: Z.x - nx * w, y: Z.y - ny * w, z: Z.z })); B.push(scr(X, { x: Z.x + nx * w, y: Z.y + ny * w, z: Z.z })); } } return { C, A: Aa, B, nx, ny }; };
  const twinkle = (c, x, y, r, a) => { if (a <= 0.02) return; c.globalAlpha = clamp(a, 0, 1); c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.2, y); c.lineTo(x, y + r); c.lineTo(x - r * 0.2, y); c.closePath(); c.fill(); c.beginPath(); c.moveTo(x - r, y); c.lineTo(x, y + r * 0.2); c.lineTo(x + r, y); c.lineTo(x, y - r * 0.2); c.closePath(); c.fill(); c.globalAlpha = 1; };
  const softSpr = (key, rgb) => mk('ms' + key, 1, 1, g => { const gr = g.createRadialGradient(0.5, 0.5, 0.02, 0.5, 0.5, 0.5); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.4, `rgba(${rgb},.5)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, 1, 1); });
  const puff = (c, x, y, r, a, rgb) => { const s = softSpr(rgb, rgb); if (!s || a <= 0.02) return; const ga = c.globalAlpha; c.globalAlpha = ga * clamp(a, 0, 1); c.drawImage(s.cv, x - r, y - r, r * 2, r * 2); c.globalAlpha = ga; };

  const MOON = new Set(['crbnc', 'obzip', 'ashsled', 'geocan', 'gbub', 'gring', 'cstep', 'mlift', 'mspring', 'lantfly', 'dome', 'fjet', 'minsw']);   // v621 FR: (mspring for mboat)
  const MS = '169,200,240', MSH = '226,238,255', VIO = '185,166,255', VIOH = '236,228,255', GOLD = '232,196,106', GOLDH = '255,240,184', SILV = '217,222,232', SILVH = '246,248,255', TIDE = '127,216,224', WHT = '255,255,255', FLAME = '255,190,96', ASH = '196,198,206';
  const LL = { ashm: 'ash', geod: 'deep', marb: 'castle', mare: 'ash', shafts: 'deep', innertide: 'castle' };
  let LAST = 'ash';   // (the land last drawn: the caps' hook gets no X)
  const landOf = X => { const S = X ? cur(X) : null; const l = S && S.I ? LL[S.I.land] : null; if (l) LAST = l; return LAST; };
  const on = () => !!(A && A.DEF && HAS_W && window.BELPROPS && window.BELPROPS.kit && window.YUG_PROPS && window.YUG_PROPS.kitx && window.LIB_PROPS && window.LIB_PROPS.kitx && window.__MOONP !== 0 && window.__BELP !== 0);
  /* a painted piece at a screen spot (its feet), s its scale; false when it could not be drawn */
  const pc = (c, name, v, x, y, T, L, o) => { if (!on()) return false; try { return A.piece(c, name, v, x, y, T, Object.assign({ L }, o || {})); } catch (e) { return false; } };

  /* ======================= the painted pieces (MOON_PROPS.DEF, the land's own shading) ======================= */
  if (A && A.DEF && A.kitx) {
    const DEF = A.DEF, X2 = A.kitx, XK = () => window.YUG_PROPS.kitx, INK = X2.INK, E_MS = X2.E_MS, E_VIO = X2.E_VIO, E_GOLD = X2.E_GOLD, E_SIL = X2.E_SIL, VIO_T = X2.VIO_T, glowAdd = X2.glowAdd;
    const pumM = (K, u, v, sd, L) => { X2.regM(K, u * 2, v * 2, sd, L, { tone: 1.38 }); const M = K.M, ve = K.vn(u * 26 + sd, v * 26), ve2 = K.vn(u * 61 - sd, v * 61); M.r *= 1.02; M.g *= 1.0; M.b *= 0.95; if (ve > 0.7) M.ao *= 1 - (ve - 0.7) * 2.4; if (ve2 > 0.8) M.ao *= 0.75; M.rg = 0.92; };
    const pearlM = (K, u, v, sd, k) => { const M = K.M, s = K.vn(u * 7 + sd, v * 7), ir = Math.sin((u * 2 + v * 3) * 3 + s * 3); M.r = 0.95 * (0.9 + 0.08 * s) + 0.04 * ir; M.g = 0.92 * (0.9 + 0.08 * s) - 0.02 * ir; M.b = 0.95 * (0.9 + 0.08 * s) + 0.03 * Math.cos(ir * 2); M.rg = 0.22; M.cc = 0.85; if (k) glowAdd(M, [1, 0.85, 0.95], 0.05 * k); };
    const silkM = (K, u, v, sd, k) => { const M = K.M, s = K.vn(u * 9 + sd, v * 3), w = K.vn(u * 40, v * 40 + sd); M.r = 0.96 * (0.92 + 0.08 * s); M.g = 0.9 * (0.92 + 0.08 * s); M.b = 0.8 * (0.92 + 0.06 * s); M.rg = 0.62; M.cc = 0.1; if (w > 0.75) M.ao *= 0.96; if (k) glowAdd(M, [1, 0.72, 0.36], k); };
    const crys = (K, S, x, y, w, h, a, sd, i, k, vio) => XK().prism(K, S, x, y, w, w * 0.8, h * 0.78, h * 0.22, a, (f, q, wt, inTip) => { X2.msM(K, q + i * 3, wt * 4, sd + i, k * (0.55 + 0.45 * wt), vio ? VIO_T : null); if (f === -1) { K.M.r = Math.min(1, K.M.r * 1.12); K.M.g = Math.min(1, K.M.g * 1.1); } else if (f === 1) { K.M.r *= 0.72; K.M.g *= 0.78; K.M.b *= 0.92; } if (inTip) glowAdd(K.M, vio ? E_VIO : E_MS, 0.18 * k); });
    const lumpR = (K, S, x, y, rx, ry, sd, L, tone, o) => XK().lump(K, S, x, y, rx, ry, Object.assign({ amp: 0.2, fr: 2.6, sd, bump: 0.45, leaf: 8, mat: (dx, dy, ao, e, nz, wx, wy) => { X2.regM(K, wx * 2.4, wy * 2.4, sd, L, { tone: tone || 1 }); X2.pits(K, wx * 1.6, wy * 1.6, sd, 5); } }, o || {}));
    Object.assign(DEF, {
      /* the crater bounce's rim: a ring of heaped regolith round a dark hollow (the membrane is drawn live over it), silver pegs
         along the inner lip, three moonstone shards at the back */
      mrCrater: { box: () => [-1.35, -1.0, 1.35, 0.5], paint(K, S, v, L) { const X = XK(), sd = 601 + v * 7, R = K.R1(603 + v), cy = -0.3, rx = 0.86, ry = 0.3;
        K.contact(S, 0.05, 0.08, 1.25, 0.42, 0.62);
        for (const [x, h, a, i] of [[-0.52, 0.34, -0.45, 0], [-0.3, 0.5, -0.15, 1], [0.42, 0.3, 0.4, 2]]) crys(K, S, x, -0.22 - 0.2, 0.065, h, a, sd + i, i, 0.95, i === 1); S.unlock();
        K.rev(S, 0, 0.02, h => { const t = h / 0.22; return lerp(1.12, 0.86, Math.sqrt(clamp(t, 0, 1))); }, 0, 0.22, { bump: 0.45, mat: (u, h) => { X2.regM(K, u * 2.4, h * 2.4, sd, L, { tone: 0.9 + 0.25 * h }); X2.pits(K, u * 2, h * 2, sd, 6); }, top: true, capMat: (x, z, ao, ins, phi, xx, ey) => { const r = Math.hypot(x / 0.86, ey || 0), M = K.M; if (r > 0.8) { X2.regM(K, x * 2.4, (ey || 0) * 2.4, sd + 3, L, { tone: 1.25 - 0.3 * ss(0.92, 1, r) }); X2.pits(K, x * 3, ey * 3, sd, 7); return; } X2.regM(K, x * 2, (ey || 0) * 2, sd + 2, L, { tone: 0.42 }); M.ao *= 0.5 + 0.5 * ss(0.4, 0.8, r); } }); S.unlock();
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.26, x = Math.cos(a) * 0.86 * 0.82, y = -0.22 + 0.02 + Math.sin(a) * 0.86 * 0.34 * 0.82; K.ball(S, x, y - 0.035, 0.05, 0.05, (dx, dy) => { X2.silverM(K, dx * 3 + i, dy * 3, sd, 0.7); glowAdd(K.M, E_SIL, 0.06); }); } S.unlock();
        for (let i = 0; i < 6; i++) { const a = (i + 0.3) / 6 * TAU, rr = 1.02 + 0.1 * hh(i, 4, v), x = Math.cos(a) * rr, y = 0.03 + Math.sin(a) * rr * 0.34, r = 0.08 + 0.06 * hh(i, 5, v); if (Math.sin(a) < -0.2) continue; lumpR(K, S, x, y - r * 0.4, r * 1.2, r * 0.75, sd + i * 7, L, 1.05, { amp: 0.25 }); } S.unlock();
        X2.rubble(K, S, R, 3, 1.3, sd + 40, L); K.ink(S, INK[L], 0.4); } },
      /* the ash sled: a slab of pale pumice, its prow curled up, on two silver runners; a moonstone set in the prow (faces +x) */
      mrSled: { box: () => [-0.9, -0.95, 0.95, 0.3], paint(K, S, v, L) { const sd = 621;
        K.contact(S, 0, 0.06, 0.8, 0.2, 0.4);
        for (const [dy, dk] of [[-0.05, 0.6], [0.05, 1]]) { K.tube(S, [[-0.7, dy - 0.02], [-0.62, dy], [0.42, dy], [0.64, dy - 0.08], [0.8, dy - 0.32], [0.74, dy - 0.42]], 0.032, 0.026, (t, s2) => { X2.silverM(K, t * 6, s2, sd, 0.5); K.M.fr *= dk; K.M.fg *= dk; K.M.fb *= dk; }); S.unlock(); }
        for (const x of [-0.45, 0.0, 0.38]) K.tube(S, [[x, 0.02], [x, -0.16]], 0.024, 0.024, (t, s2) => X2.silverM(K, t, s2, sd, 0.3)); S.unlock();
        K.rbox(S, -0.02, -0.12, 0.62, 0.2, 0.04, 0.3, 0.12, (f, u, vv) => { pumM(K, u * 1.3, vv * 1.3, sd, L); if (f === 't') K.M.ao *= 0.9 + 0.1 * Math.abs(u / 0.62); }); S.unlock();
        K.tube(S, [[0.5, -0.24], [0.66, -0.32], [0.78, -0.5], [0.76, -0.68], [0.64, -0.76], [0.56, -0.68]], 0.15, 0.06, (t, s2) => pumM(K, t * 2, s2, sd + 3, L)); S.unlock();
        K.tube(S, [[-0.62, -0.34], [-0.6, -0.46], [-0.52, -0.5]], 0.08, 0.06, (t, s2) => pumM(K, t * 2, s2, sd + 5, L)); S.unlock();
        K.tube(S, [[-0.56, -0.4], [0.42, -0.4]], 0.02, 0.02, (t, s2) => X2.silverM(K, t * 7, s2, sd, 0.5)); S.unlock();
        K.ball(S, 0.7, -0.6, 0.08, 0.08, (dx, dy) => { X2.msM(K, dx, dy, sd, 1); glowAdd(K.M, E_MS, 0.35); }); S.unlock();
        K.ink(S, INK[L], 0.4); } },
      /* the moonbeam lamp at each end of the ash sled's ribbon: a short basalt post banded in silver, a silver crescent cradling a
         moonstone orb (the beam leaves from it) */
      mrBeam: { box: () => [-0.75, -2.15, 0.75, 0.45], paint(K, S, v, L) { const X = XK(), sd = 631, R = K.R1(633);
        K.contact(S, 0, 0.04, 0.6, 0.2, 0.55);
        K.rbox(S, 0, 0.05, 0.3, 0.22, 0, 0.18, 0.05, (f, u, vv) => { X2.regM(K, u * 3, vv * 3, sd, L, { tone: 0.95 }); X2.pits(K, u * 2, vv * 2, sd, 5); }); S.unlock();
        X.plate(K, S, [[-0.14, -0.17], [0.14, -0.17], [0.1, -1.4], [-0.1, -1.4]], [-0.1, 1, 0.05], 0.03, (x, y, ao, e) => { X2.basaltM(K, x * 2, y * 1.3, sd, L); if (Math.abs(-y - 0.55) < 0.035 || Math.abs(-y - 1.18) < 0.035) X2.silverM(K, x * 4, y, sd, 0.5); else if (Math.abs(x) < 0.05 && Math.abs(-y - 0.86) < 0.11 && Math.abs(Math.abs(-y - 0.86) - 0.06) < 0.025) { X2.msM(K, x, y, sd, 0.9); } }); S.unlock();
        const cr = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * (0.05 + 0.9 * i / 16); cr.push([Math.cos(a) * 0.3, -1.68 + Math.sin(a) * 0.3]); }
        K.tube(S, [[0, -1.38], [0, -1.42]], 0.05, 0.05, (t, s2) => X2.silverM(K, t, s2, sd, 0.3)); K.tube(S, cr, 0.04, 0.04, (t, s2) => { X2.silverM(K, t * 4, s2, sd, 0.6); glowAdd(K.M, E_SIL, 0.1); }); S.unlock();
        K.ball(S, 0, -1.7, 0.19, 0.19, (dx, dy) => { X2.msM(K, dx * 2, dy * 2, sd, 1); glowAdd(K.M, E_MS, 0.55 * (1 - 0.4 * Math.hypot(dx, dy))); }); S.unlock();
        X2.rubble(K, S, R, 3, 0.6, sd + 20, L); K.ink(S, INK[L], 0.4); } },
      /* the geode cannon's shell: a split geode lying open to the sky, its hollow lined with violet crystal, a silver collar at its
         heart where the barrel turns; v 1: only its front lip (laid over the barrel's foot) */
      mrGeode: { box: () => [-1.35, -1.55, 1.35, 0.5], paint(K, S, v, L) { const X = XK(), sd = 641, R = K.R1(643), cy = -0.62, rx = 0.78, ry = 0.3;
        if (!v) { K.contact(S, 0, 0.08, 1.2, 0.4, 0.62);
          X.lump(K, S, 0, -0.5, 0.98, 0.56, { amp: 0.12, fr: 2.2, sd, bump: 0.5, leaf: 7, flat: 0.3, mat: (dx, dy, ao, e, nz, wx, wy) => { X2.regM(K, wx * 1.5, wy * 1.5, sd, L, { tone: 0.78 }); X2.pits(K, wx, wy, sd, 4.5); } }); S.unlock();
          X.disc(K, S, 0, cy, rx, ry, (dx, dy, r) => { const M = K.M, k = 1 - r; if (r > 0.88) { X2.regM(K, dx, dy, sd + 2, L, { tone: 1.2 }); return; } M.r = 0.12 + 0.08 * k; M.g = 0.08 + 0.05 * k; M.b = 0.26 + 0.12 * k; M.rg = 0.3; M.cc = 0.4; glowAdd(M, E_VIO, 0.08 + 0.2 * k * k); M.ao *= 0.55 + 0.45 * r; }, { bv: 0.14, dome: -0.4 }); S.unlock();
          for (let i = 0; i < 9; i++) { const a = -Math.PI + (i + 0.5) / 9 * Math.PI; crys(K, S, Math.cos(a) * rx * 0.78, cy + Math.sin(a) * ry * 0.7 + 0.1, 0.07, 0.26 + 0.18 * R(), Math.cos(a) * 0.45, sd + i, i, 0.85, i % 2 === 0); } S.unlock();
          K.rev(S, 0, cy + 0.02, () => 0.24, 0, 0.1, { mat: (u, h) => X2.silverM(K, u * 4, h * 4, sd, 0.5), top: true, capMat: (x, z, ao, ins, phi, xx, ey) => { const r = Math.hypot(x / 0.24, ey || 0); if (r < 0.62) { const M = K.M; M.r = 0.08; M.g = 0.06; M.b = 0.16; M.rg = 0.3; glowAdd(M, E_VIO, 0.25); } else X2.silverM(K, x * 4, 0, sd, 0.6); } }); S.unlock();
          X2.rubble(K, S, R, 4, 1.2, sd + 30, L); }
        else { const R2 = K.R1(653); for (let i = 0; i < 7; i++) { const a = (i + 0.5) / 7 * Math.PI; crys(K, S, Math.cos(a) * rx * 0.86, cy + Math.sin(a) * ry * 0.82 + 0.02, 0.065, 0.16 + 0.12 * R2(), Math.cos(a) * 0.6, sd + 20 + i, i, 0.8, i % 2 === 1); } S.unlock();
          X.lump(K, S, 0, cy + ry + 0.03, rx * 0.95, 0.09, { amp: 0.25, fr: 4, sd: sd + 9, bump: 0.5, leaf: 9, flat: 0.6, mat: (dx, dy, ao, e, nz, wx, wy) => { X2.regM(K, wx * 2, wy * 2, sd + 9, L, { tone: 1.05 }); X2.pits(K, wx, wy, sd, 5); } }); S.unlock(); }
        K.ink(S, INK[L], 0.4); } },
      /* its barrel: a long hexagonal crystal of violet moonstone, banded in silver, standing from its foot (turned at draw time) */
      mrBarrel: { box: () => [-0.4, -2.0, 0.4, 0.25], paint(K, S, v, L) { const sd = 661;
        XK().prism(K, S, 0, 0.0, 0.2, 0.17, 1.5, 0.26, 0, (f, q, wt, inTip) => { const hgt = wt * 1.5; if (!inTip && (Math.abs(hgt - 0.22) < 0.07 || Math.abs(hgt - 1.32) < 0.06)) { X2.silverM(K, q * 4, hgt * 4, sd, 0.6); if (f === 1) { K.M.fr *= 0.7; K.M.fg *= 0.7; K.M.fb *= 0.75; } return; } X2.msM(K, q * 2, wt * 4, sd, 0.7 + 0.3 * wt, VIO_T); if (f === -1) { K.M.r = Math.min(1, K.M.r * 1.1); } else if (f === 1) { K.M.r *= 0.7; K.M.g *= 0.72; K.M.b *= 0.9; } if (inTip) glowAdd(K.M, E_VIO, 0.3); });
        S.unlock(); K.ink(S, INK[L], 0.35); } },
      /* a crystal perch (the gravity bubble's): a basalt column to its height (v: quarter tiles), moonstone at its foot, a silver
         cradle at its top */
      mrPerch: { box: v => [-0.8, -(v / 4 + 0.75), 0.8, 0.45], paint(K, S, v, L) { const X = XK(), sd = 671 + v, R = K.R1(673 + v), H = v / 4;
        K.contact(S, 0, 0.05, 0.75, 0.25, 0.6);
        X.lump(K, S, 0, -0.1, 0.55, 0.2, { amp: 0.18, fr: 3, sd, bump: 0.5, leaf: 8, flat: 0.4, mat: (dx, dy, ao, e, nz, wx, wy) => X2.basaltM(K, wx * 2, wy * 2, sd, L) }); S.unlock();
        X.prism(K, S, 0, -0.12, 0.2, 0.17, H - 0.1, 0.0, 0, (f, q, wt) => { X2.basaltM(K, q * 3, wt * 3, sd + 2, L); if (f === -1) { K.M.r *= 1.25; K.M.g *= 1.25; K.M.b *= 1.3; } if (Math.abs(wt - 0.5) < 0.03) X2.silverM(K, q * 3, wt, sd, 0.5); }); S.unlock();
        for (const [x, h, a, i] of [[-0.3, 0.55, -0.35, 0], [0.32, 0.45, 0.4, 1], [-0.12, 0.32, -0.1, 2], [0.18, 0.3, 0.2, 3]]) crys(K, S, x, -0.05, 0.08, h, a, sd + i, i, 0.9, i % 2 === 1); S.unlock();
        K.rev(S, 0, -H, h => lerp(0.13, 0.34, ss(0, 0.16, h)), 0, 0.16, { mat: (u, h) => X2.silverM(K, u * 4, h * 4, sd, 0.5), top: true, capMat: (x, z, ao, ins, phi, xx, ey) => { const r = Math.hypot(x / 0.34, ey || 0); if (r < 0.8) { X2.msM(K, x * 3, (ey || 0) * 3, sd, 0.6); K.M.ao *= 0.7; } else X2.silverM(K, x * 4, 0, sd, 0.6); } }); S.unlock();
        X2.rubble(K, S, R, 3, 0.7, sd + 20, L); K.ink(S, INK[L], 0.4); } },
      /* the gravity ring sling: a crystal plinth, on it a standing silver ring with a glyph groove and four moonstones */
      mrGring: { box: () => [-1.2, -2.55, 1.2, 0.45], paint(K, S, v, L) { const X = XK(), sd = 681, R = K.R1(683), cy = -1.45, rr = 0.62;
        K.contact(S, 0, 0.05, 1.0, 0.33, 0.6);
        X.lump(K, S, 0, -0.18, 0.78, 0.26, { amp: 0.16, fr: 3, sd, bump: 0.5, leaf: 8, flat: 0.45, mat: (dx, dy, ao, e, nz, wx, wy) => X2.basaltM(K, wx * 2, wy * 2, sd, L) }); S.unlock();
        for (const [x, h, a, i] of [[-0.55, 0.42, -0.5, 0], [0.56, 0.38, 0.55, 1], [-0.32, 0.6, -0.2, 2], [0.34, 0.55, 0.22, 3], [0, 0.34, 0, 4]]) crys(K, S, x, -0.18, 0.1, h, a, sd + i, i, 0.95, i === 2 || i === 1); S.unlock();
        K.rev(S, 0, -0.38, h => lerp(0.3, 0.22, h / 0.22), 0, 0.22, { mat: (u, h) => X2.basaltM(K, u * 3, h * 3, sd + 4, L), top: true, capMat: (x) => X2.silverM(K, x * 4, 0, sd, 0.5) }); S.unlock();
        K.tube(S, [[0, -0.58], [0, cy + rr - 0.02]], 0.05, 0.045, (t, s2) => X2.silverM(K, t * 3, s2, sd, 0.4)); S.unlock();
        const pts = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU; pts.push([Math.cos(a) * rr * 0.86, cy + Math.sin(a) * rr]); }
        K.tube(S, pts, 0.085, 0.085, (t, s2) => { X2.silverM(K, t * 14, s2, sd, 0.55); const g = Math.abs(s2) < 0.28; if (g) { const M = K.M; M.fr *= 0.45; M.fg *= 0.45; M.fb *= 0.55; M.rg = 0.5; const q = (t * 24) % 1; if (q > 0.35 && q < 0.6) X2.msM(K, t * 9, s2, sd, 0.8); } }); S.unlock();
        for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; K.ball(S, Math.cos(a) * rr * 0.86, cy + Math.sin(a) * rr, 0.085, 0.085, (dx, dy) => { X2.msM(K, dx * 2, dy * 2, sd + i, 1, i % 2 ? VIO_T : null); glowAdd(K.M, i % 2 ? E_VIO : E_MS, 0.25); }); } S.unlock();
        X2.rubble(K, S, R, 3, 0.9, sd + 20, L); K.ink(S, INK[L], 0.4); } },
      /* a crystal step: a shard of basalt adrift, a cluster of moonstone on it (its feet: the top it is landed on) */
      mrCstone: { box: () => [-0.75, -1.05, 0.75, 0.95], paint(K, S, v, L) { const X = XK(), sd = 691 + v * 9, R = K.R1(693 + v), m = v % 2 ? -1 : 1;
        X.lump(K, S, 0, 0.18, 0.6, 0.42, { amp: 0.22, fr: 2.4, sd, bump: 0.55, leaf: 6, mat: (dx, dy, ao, e, nz, wx, wy) => { X2.basaltM(K, wx * 2, wy * 2, sd, L); const M = K.M; M.r *= 1.7; M.g *= 1.7; M.b *= 1.8; if (wy > 0.3) M.ao *= 0.75; if (K.vn(wx * 9 + sd, wy * 9) > 0.78) X2.msM(K, wx, wy, sd, 0.6); } }); S.unlock();
        X.disc(K, S, 0, 0.0, 0.52, 0.19, (dx, dy, r) => { X2.basaltM(K, dx * 2, dy * 2, sd + 1, L); const M = K.M; M.r *= 1.35; M.g *= 1.35; M.b *= 1.4; if (Math.abs(r - 0.6) < 0.05) X2.msM(K, dx, dy, sd, 0.5); }, { bv: 0.25 }); S.unlock();
        for (const [x, h, a, i] of [[-0.24, 0.62, -0.25, 0], [0.02, 0.85, 0.04, 1], [0.26, 0.5, 0.32, 2], [-0.4, 0.32, -0.6, 3], [0.42, 0.26, 0.7, 4]]) crys(K, S, x * m, -0.04 - (i === 1 ? 0.04 : 0), i === 1 ? 0.12 : 0.09, h, a * m, sd + i, i, 1, i === 2 || i === 3); S.unlock();
        K.ink(S, INK[L], 0.4); } },
      /* a crystal step's end: a low dais of basalt, a ring of glyph light on it, a moonstone cluster behind */
      mrCsEnd: { box: () => [-1.15, -1.5, 1.15, 0.45], paint(K, S, v, L) { const X = XK(), sd = 701, R = K.R1(703);
        K.contact(S, 0, 0.05, 1.05, 0.35, 0.6);
        for (const [x, h, a, i] of [[-0.5, 0.95, -0.15, 0], [-0.25, 0.7, 0.08, 1], [-0.72, 0.55, -0.45, 2], [0.62, 0.45, 0.4, 3]]) crys(K, S, x, -0.3, 0.11, h, a, sd + i, i, 1, i === 1 || i === 3); S.unlock();
        K.rev(S, 0, 0.0, h => lerp(0.82, 0.76, h / 0.2), 0, 0.2, { mat: (u, h) => X2.basaltM(K, u * 3, h * 3, sd, L), top: true, capMat: (x, z, ao, ins, phi, xx, ey) => { const r = Math.hypot(x / 0.76, ey || 0); X2.basaltM(K, x * 3, (ey || 0) * 3, sd + 1, L); const M = K.M; M.r *= 1.3; M.g *= 1.3; M.b *= 1.35; if (Math.abs(r - 0.78) < 0.04) X2.silverM(K, x * 4, 0, sd, 0.5); else if (Math.abs(r - 0.5) < 0.03) X2.msM(K, x, ey, sd, 0.7); } }); S.unlock();
        X2.rubble(K, S, R, 3, 1.0, sd + 20, L); K.ink(S, INK[L], 0.4); } },
      /* the moonstone lift's vent: a mound of basalt round a hole of blue light, a ring of crystals leaning out of it */
      mrVent: { box: () => [-1.3, -1.6, 1.3, 0.5], paint(K, S, v, L) { const X = XK(), sd = 711, R = K.R1(713), cy = -0.36, rx = 0.5, ry = 0.18;
        K.contact(S, 0, 0.08, 1.2, 0.4, 0.6);
        const cr = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2; cr.push([Math.cos(a) * 0.72, cy + Math.sin(a) * 0.26 + 0.06, Math.cos(a) * 0.55, i, Math.sin(a)]); }
        for (const q of cr) if (q[4] < 0) crys(K, S, q[0], q[1], 0.09, 0.45 + 0.25 * hh(q[3], 2, 5), q[2], sd + q[3], q[3], 1, q[3] % 2 === 1); S.unlock();
        X.lump(K, S, 0, -0.18, 0.92, 0.3, { amp: 0.14, fr: 2.6, sd, bump: 0.5, leaf: 8, flat: 0.5, mat: (dx, dy, ao, e, nz, wx, wy) => X2.basaltM(K, wx * 2, wy * 2, sd, L) }); S.unlock();
        X.disc(K, S, 0, cy, rx, ry, (dx, dy, r) => { const M = K.M, k = 1 - r; if (r > 0.82) { X2.basaltM(K, dx, dy, sd + 2, L); M.r *= 1.4; M.g *= 1.4; M.b *= 1.5; return; } M.r = 0.1 + 0.5 * k * k; M.g = 0.2 + 0.6 * k * k; M.b = 0.45 + 0.5 * k; M.rg = 0.2; glowAdd(M, [0.5, 0.85, 1.0], 0.15 + 0.7 * k * k); }, { bv: 0.2, dome: -0.6 }); S.unlock();
        for (const q of cr) if (q[4] >= 0) crys(K, S, q[0], q[1], 0.09, 0.36 + 0.2 * hh(q[3], 2, 5), q[2], sd + q[3], q[3], 1, q[3] % 2 === 1); S.unlock();
        X2.rubble(K, S, R, 3, 1.2, sd + 20, L); K.ink(S, INK[L], 0.4); } },
      /* v621 FR: the moon spring machine's plinth: a broad marble step, a drum of white marble with a frieze of lapis crescents
         between gold bands, a dark brass well in its top (the coil stands in it, drawn live); two brass columns behind either side,
         fluted, on marble plinths, gold rings and three gold lamp sockets up each, a gold crescent finial on each (the lamps and the
         gears at their feet are drawn live) */
      mrSpBase: { box: () => [-1.35, -2.9, 1.35, 0.55], paint(K, S, v, L) { const sd = 821, CX = 1.04, CB = -0.08, CH = 2.3;
        K.contact(S, 0, 0.08, 1.2, 0.4, 0.6);
        for (const sx of [-1, 1]) { const cx = sx * CX;
          K.rev(S, cx, CB, h => h < 0.22 ? 0.15 : h < 0.27 ? 0.12 : h > CH - 0.14 ? 0.13 : 0.085, 0.06, CH, { mat: (u, h) => { if (h < 0.27) { X2.marbM(K, u * 3, h * 3, sd + 2); if (Math.abs(h - 0.2) < 0.02) X2.goldM(K, u * 4, h * 4, sd, 0.4); return; }
              K.brass(u * 4, h * 3, K.M.ao, sd, 0.35); if (Math.abs(((u / 0.07) % 1 + 1) % 1 - 0.5) < 0.12) K.M.ao *= 0.82;   // (fluting)
              if ([0.3, 1.02, 1.57, 2.12].some(b => Math.abs(h - b) < 0.022) || h > CH - 0.14) X2.goldM(K, u * 4, h * 4, sd, 0.4); }, top: true, capMat: (x) => X2.goldM(K, x * 4, 0, sd, 0.5) }); S.unlock();
          for (const h of [0.75, 1.3, 1.85]) K.ball(S, cx, CB - h, 0.075, 0.075, (dx, dy) => { X2.goldM(K, dx * 3, dy * 3, sd, 0.5); }); S.unlock();   // (the lamps' gold sockets)
          for (const h of [0.75, 1.3, 1.85]) K.ball(S, cx, CB - h, 0.05, 0.05, (dx, dy) => { pearlM(K, dx * 2, dy * 2, sd, 0); K.M.r *= 0.78; K.M.g *= 0.84; K.M.b *= 1.0; K.M.cc = 0.9; }); S.unlock();
          K.tube(S, [[cx, CB - CH], [cx, CB - CH - 0.12]], 0.03, 0.022, (t, s2) => X2.goldM(K, t * 3, s2, sd, 0.3)); S.unlock();
          const cr = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * 0.12 + i / 14 * Math.PI * 0.76; cr.push([cx + Math.cos(a) * 0.15, CB - CH - 0.3 + Math.sin(a) * 0.15]); } K.tube(S, cr, 0.035, 0.035, (t, s2) => { X2.goldM(K, t * 5, s2, sd, 0.6); glowAdd(K.M, E_GOLD, 0.08); }); S.unlock();
          K.ball(S, cx, CB - CH - 0.32, 0.04, 0.04, () => { X2.goldM(K, 0, 0, sd, 0.6); glowAdd(K.M, E_GOLD, 0.12); }); S.unlock(); }
        K.rev(S, 0, 0.06, h => 1.12, 0, 0.08, { mat: (u, h) => { X2.marbM(K, u * 2, h * 2, sd + 3, 0.96); if (h > 0.06) X2.goldM(K, u * 4, h * 4, sd, 0.4); }, top: true, capMat: (x, z, ao, ins, phi, xx, ey) => { const r = Math.hypot(x / 1.12, ey || 0); if (r > 0.95) X2.goldM(K, x * 4, 0, sd, 0.4); else X2.marbM(K, x * 2, (ey || 0) * 2, sd + 4, 0.96); } }); S.unlock();
        K.rev(S, 0, 0.06, h => h < 0.12 ? 0.9 : h > 0.33 ? 0.88 : 0.84, 0.08, 0.36, { mat: (u, h) => { X2.marbM(K, u * 2, h * 2, sd); if (Math.abs(h - 0.11) < 0.02 || Math.abs(h - 0.34) < 0.018) { X2.goldM(K, u * 4, h * 4, sd, 0.4); return; }
            if (h > 0.15 && h < 0.3) { const q = ((u / 0.34) % 1 + 1) % 1, z = (h - 0.225) / 0.075, d1 = Math.hypot(q - 0.5, z * 0.22), d2 = Math.hypot(q - 0.565, z * 0.22 - 0.02);
              if (d1 < 0.16 && d2 > 0.125) { if (d1 > 0.14 || d2 < 0.14) X2.goldM(K, u * 4, h * 4, sd, 0.4); else X2.inlayM(K, 2); }   // (a lapis crescent edged in gold)
              else if (Math.abs(q - 0.02) < 0.035 && Math.abs(z) < 0.32) X2.inlayM(K, Math.floor(u / 0.34 + 99) % 2); } },   // (a red / green lozenge between)
          top: true, capMat: (x, z, ao, ins, phi, xx, ey) => { const r = Math.hypot(x / 0.88, ey || 0); if (r > 0.9) X2.goldM(K, x * 4, 0, sd, 0.5); else if (r > 0.72) X2.marbM(K, x * 2, (ey || 0) * 2, sd + 1); else if (r > 0.66) X2.goldM(K, x * 4, 0, sd, 0.4); else { const M = K.M, q = K.vn(x * 9 + sd, (ey || 0) * 9); M.r = 0.07 + 0.03 * q; M.g = 0.08 + 0.03 * q; M.b = 0.2 + 0.06 * q; M.rg = 0.3; M.cc = 0.4; M.ao *= 0.35 + 0.65 * r; if (Math.abs(r - 0.4) < 0.025) glowAdd(M, E_GOLD, 0.12); } } }); S.unlock();   // (the well: a deep night-blue hollow, a faint gold ring in it)
        K.ink(S, INK[L], 0.34); } },
      /* v621 FR: its platen: a thick disc of white marble on the spring, a gold band round its edge, on its top a pietra-dura border
         and a great lapis crescent edged in gold, little inlaid stars (its feet: the platen's underside) */
      mrSpTop: { box: () => [-0.95, -0.6, 0.95, 0.4], paint(K, S, v, L) { const sd = 831, R0 = 0.76;
        K.rev(S, 0, 0, h => h < 0.03 ? R0 - 0.05 + h : R0, 0, 0.13, { mat: (u, h) => { X2.marbM(K, u * 2, h * 3, sd); if (h > 0.055 && h < 0.09) X2.goldM(K, u * 4, h * 4, sd, 0.4); else if (h < 0.03) K.M.ao *= 0.7; },
          top: true, capMat: (x, z, ao, ins, phi, xx, ey) => { const cx = x / R0, cy = ey || 0, r = Math.hypot(cx, cy);
            if (r > 0.94) { X2.goldM(K, x * 4, 0, sd, 0.5); return; }
            if (r > 0.82) { const a = Math.atan2(cy, cx), q = ((a / TAU * 16) % 1 + 1) % 1; if (Math.abs(q - 0.5) < 0.3 && r > 0.85 && r < 0.91) X2.inlayM(K, Math.floor((a + Math.PI) / TAU * 16) % 3); else if (r < 0.845 || r > 0.915) X2.goldM(K, x * 4, cy * 4, sd, 0.4); else X2.marbM(K, x * 2, cy * 2, sd + 1); return; }
            const d1 = Math.hypot(cx + 0.05, cy * 0.9), d2 = Math.hypot(cx - 0.16, cy * 0.9 + 0.07);
            if (d1 < 0.56 && d2 > 0.47) { if (d1 > 0.52 || d2 < 0.51) X2.goldM(K, x * 4, cy * 4, sd, 0.4); else { X2.inlayM(K, 2); if (K.vn(x * 30 + sd, cy * 30) > 0.78) glowAdd(K.M, E_GOLD, 0.25); } return; }   // (the crescent, lapis flecked with gold)
            for (const [sx, sy] of [[0.34, -0.32], [0.46, 0.12], [0.22, 0.4]]) if (Math.abs(cx - sx) + Math.abs(cy - sy) < 0.07) { X2.goldM(K, x * 4, cy * 4, sd, 0.5); glowAdd(K.M, E_GOLD, 0.12); return; }
            X2.marbM(K, x * 2, cy * 2, sd + 2); } }); S.unlock();
        K.ink(S, INK[L], 0.3); } },
      /* the moon lantern's perch: a slim marble column to its height (v: quarter tiles), gold rings, a little gilt-domed cap */
      mrLperch: { box: v => [-0.7, -(v / 4 + 0.75), 0.7, 0.45], paint(K, S, v, L) { const sd = 741 + v, H = v / 4;
        K.contact(S, 0, 0.04, 0.55, 0.19, 0.55);
        K.rbox(S, 0, 0.04, 0.3, 0.22, 0, 0.16, 0.03, (f, u, vv) => { X2.marbM(K, u * 3, vv * 3, sd); if (f === 'f' && Math.abs(vv - 0.12) < 0.02) X2.goldM(K, u * 4, vv, sd, 0.4); }); S.unlock();
        K.rev(S, 0, -0.02, h => h > H - 0.12 ? 0.2 : h < 0.3 ? 0.16 : 0.12, 0.16, H, { mat: (u, h) => { X2.marbM(K, u * 3, h * 3, sd + 1); if (Math.abs(h - 0.3) < 0.02 || Math.abs(h - (H - 0.13)) < 0.02 || Math.abs(h - H * 0.62) < 0.02) X2.goldM(K, u * 4, h * 4, sd, 0.4); }, top: true, capMat: (x) => X2.goldM(K, x * 4, 0, sd, 0.5) }); S.unlock();
        K.rev(S, 0, -0.02, h => 0.22 * X2.tab(X2.ONION, h / 0.3), H, H + 0.3, { mat: (u, h) => X2.goldM(K, u * 4, h * 4, sd, 0.4) }); S.unlock();
        K.ink(S, INK[L], 0.35); } },
      /* the moon lantern balloon: a lantern-shaped envelope of warm silk lit from within, gold ribs, a brass crown and mouth ring,
         four cords down to a brass bar (its feet: the bar the pet holds) */
      mrBalloon: { box: () => [-0.8, -2.25, 0.8, 0.2], paint(K, S, v, L) { const sd = 751, B0 = 0.58, B1 = 1.98, prof = h => { const t = (h - B0) / (B1 - B0); return t < 0.12 ? lerp(0.22, 0.4, t / 0.12) : t < 0.6 ? 0.4 + 0.24 * Math.sin((t - 0.12) / 0.48 * Math.PI / 2) : 0.64 * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.6) / 0.4, 2))) + 0.01; };
        for (const s of [-1, 1]) for (const dz of [0, 1]) K.tube(S, [[s * 0.28 * (dz ? 0.6 : 1), -0.03], [s * 0.2 * (dz ? 0.55 : 1), -B0 - 0.03]], 0.012, 0.012, (t, s2) => { const M = K.M; M.r = 0.5; M.g = 0.36; M.b = 0.18; M.rg = 0.7; }); S.unlock();
        K.tube(S, [[-0.36, 0], [0.36, 0]], 0.035, 0.035, (t, s2) => K.brass(t * 5, s2, 1, sd, 0.4)); S.unlock();
        for (const x of [-0.36, 0.36]) K.ball(S, x, 0, 0.05, 0.05, () => K.brass(x, 0, 1, sd, 0.5)); S.unlock();
        K.rev(S, 0, 0, prof, B0, B1, { mat: (u, h) => { const t = (h - B0) / (B1 - B0), rib = Math.abs(((u / 0.22) % 1 + 1) % 1 - 0.5) < 0.05, band = Math.abs(t - 0.6) < 0.018 || Math.abs(t - 0.14) < 0.018; silkM(K, u, h, sd, 0.16 + 0.26 * Math.sin(Math.PI * clamp(t, 0, 1))); if (rib || band) { K.brass(u * 4, h * 4, K.M.ao, sd, 0.5); } } }); S.unlock();
        K.rev(S, 0, 0, h => 0.24 - (h - B0 + 0.06) * 0.3, B0 - 0.06, B0 + 0.04, { mat: (u, h) => K.brass(u * 4, h * 4, 1, sd, 0.4) }); S.unlock();
        K.rev(S, 0, 0, h => 0.16 * X2.tab(X2.ONION, (h - B1 + 0.04) / 0.26), B1 - 0.04, B1 + 0.22, { mat: (u, h) => K.brass(u * 4, h * 4, 1, sd, 0.5) }); S.unlock();
        K.ink(S, INK[L], 0.3); } },
      /* the onion dome's drum: white marble, a frieze of pietra dura between gold bands, its top a gold-edged ring */
      mrDrum: { box: () => [-1.1, -0.95, 1.1, 0.45], paint(K, S, v, L) { const sd = 761;
        K.contact(S, 0, 0.06, 1.05, 0.35, 0.55);
        K.rev(S, 0, 0.04, h => h < 0.08 ? 0.9 : h < 0.12 ? 0.86 : h > 0.4 ? 0.88 : 0.8, 0, 0.46, { mat: (u, h) => { X2.marbM(K, u * 2, h * 2, sd); if (Math.abs(h - 0.1) < 0.025 || Math.abs(h - 0.4) < 0.02) X2.goldM(K, u * 4, h * 4, sd, 0.4); else if (h > 0.17 && h < 0.33) { const q = ((u / 0.3) % 1 + 1) % 1, z = (h - 0.25) / 0.08; if (Math.abs(q - 0.5) + Math.abs(z) * 0.5 < 0.22) X2.inlayM(K, Math.floor(u / 0.3 + 99)); else if (Math.abs(Math.abs(q - 0.5) + Math.abs(z) * 0.5 - 0.27) < 0.025) X2.goldM(K, u * 4, h * 4, sd, 0.4); } }, top: true, capMat: (x, z, ao, ins, phi, xx, ey) => { const r = Math.hypot(x / 0.88, ey || 0); if (r > 0.86) X2.goldM(K, x * 4, 0, sd, 0.5); else X2.marbM(K, x * 2, (ey || 0) * 2, sd + 1); } }); S.unlock();
        K.ink(S, INK[L], 0.35); } },
      /* its silk dome: a squat onion of white silk, gold-stitched seams, a gold finial (its feet: the drum's top) */
      mrSilk: { box: () => [-0.95, -1.85, 0.95, 0.35], paint(K, S, v, L) { const sd = 771, H = 1.45;
        K.rev(S, 0, 0, h => 0.74 * X2.tab([[0, 0.7], [0.1, 0.92], [0.26, 1.0], [0.42, 0.93], [0.57, 0.72], [0.7, 0.45], [0.81, 0.22], [0.91, 0.08], [1, 0.01]], h / H), 0, H, { mat: (u, h) => { const seam = Math.abs(((u / 0.24) % 1 + 1) % 1 - 0.5) > 0.46; silkM(K, u, h * 2, sd, 0.02); const M = K.M; M.r = M.r * 1.02; M.g = M.g * 1.04; M.b = M.b * 1.12; M.cc = 0.35; M.rg = 0.4; if (seam) X2.goldM(K, u * 4, h * 4, sd, 0.5); } }); S.unlock();
        K.rev(S, 0, 0, h => h < 0.05 ? 0.05 : 0.055 * X2.tab(X2.ONION, (h - 0.05) / 0.16), H - 0.02, H + 0.26, { mat: (u, h) => X2.goldM(K, u * 4, h * 4, sd, 0.5) }); S.unlock();
        K.ink(S, INK[L], 0.3); } },
      /* the lotus fountain: a round marble basin of still water, gold-rimmed; a pearl lotus in its middle, two rings of petals */
      mrLotus: { box: () => [-1.25, -1.35, 1.25, 0.55], paint(K, S, v, L) { const X = XK(), sd = 781;
        K.contact(S, 0, 0.1, 1.15, 0.38, 0.55);
        K.rev(S, 0, 0.12, h => h > 0.26 ? 0.98 : 0.94, 0, 0.32, { top: true, mat: (u, h) => { X2.marbM(K, u * 2, h * 2, sd); if (Math.abs(((u / 0.74) % 1 + 1) % 1 - 0.5) < 0.04) K.M.ao *= 0.82; if (h > 0.27) X2.goldM(K, u * 4, h * 4, sd, 0.4); }, capMat: (x, z, ao, ins, phi, xx, ey) => { const r = Math.hypot(x / 0.98, ey || 0); if (r > 0.9) { X2.goldM(K, x * 4, 0, sd, 0.4); return; } X2.waterM(K); if (Math.abs(r - 0.6) < 0.02 || Math.abs(r - 0.36) < 0.015) glowAdd(K.M, E_SIL, 0.12); } }); S.unlock();
        const pet = (a, rr, len, w, tilt, i, inner) => { const cx = Math.cos(a) * rr, cy = -0.2 + Math.sin(a) * rr * 0.34, out = 1 - tilt, ox = Math.cos(a) * len * 0.6 * out, oy = Math.sin(a) * len * 0.2 * out, mx = cx + ox * 0.55, my = cy - len * 0.5 + oy * 0.55, tx = cx + ox, ty = cy - len + oy;
          const pm = (t, s2) => { pearlM(K, t * 2 + i, s2, sd + i, 1); const M = K.M, f = clamp(t, 0, 1); M.r = lerp(M.r, 1.0, f * 0.45); M.g = lerp(M.g, 0.6, f * 0.6); M.b = lerp(M.b, 0.76, f * 0.5); if (Math.abs(s2) < 0.12) M.ao *= 0.88; if (inner) glowAdd(M, [1, 0.8, 0.9], 0.05); };
          K.tube(S, [[cx, cy], [lerp(cx, mx, 0.5), lerp(cy, my, 0.5) + 0.02], [mx, my]], w * 0.55, w, (t, s2) => pm(t * 0.5, s2)); K.tube(S, [[mx, my], [lerp(mx, tx, 0.6), lerp(my, ty, 0.6)], [tx, ty]], w, 0.016, (t, s2) => pm(0.5 + t * 0.5, s2)); };
        for (let i = 0; i < 9; i++) { const a = -Math.PI + (i + 0.5) / 9 * Math.PI; pet(a, 0.2, 0.58, 0.16, 0.15, i, false); } S.unlock();
        for (let i = 0; i < 12; i++) { const a = -Math.PI + (i + 0.5) / 12 * TAU * (i < 6 ? 0.5 : 1); if (i >= 6) continue; pet(a, 0.08, 0.46, 0.13, 0.7, i + 20, true); } S.unlock();
        K.rev(S, 0, -0.2, h => 0.1 * (1 - 0.4 * h / 0.14), 0.0, 0.14, { mat: (u, h) => X2.goldM(K, u * 4, h * 4, sd, 0.4), top: true, capMat: (x) => { X2.goldM(K, x * 6, 0, sd, 0.6); glowAdd(K.M, E_GOLD, 0.1); } }); S.unlock();
        for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * Math.PI; pet(a, 0.07, 0.4, 0.13, 0.75, i + 30, true); } S.unlock();
        for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * Math.PI; pet(a, 0.2, 0.52, 0.16, 0.25, i + 40, false); } S.unlock();
        K.ink(S, INK[L], 0.32); } },
    });
  }
  /* ======================= pictures baked once (2D: what moves, the tokens) ======================= */
  // the crater's membrane: silver-blue skin, rings of tension, a sheen at its upper left
  const memSpr = () => mk('mmem', 1.5, 0.52, g => { const cx = 0.75, cy = 0.26, rx = 0.72, ry = 0.24; g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
    let gr = g.createRadialGradient(-0.12, -0.18, 0.02, 0, 0, rx); gr.addColorStop(0, '#F4F8FF'); gr.addColorStop(0.35, '#C8D8F4'); gr.addColorStop(0.8, '#8296C4'); gr.addColorStop(1, '#4C5A84'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.38)'; g.lineWidth = 0.012; for (const f of [0.28, 0.5, 0.72]) { g.beginPath(); g.arc(0, 0, rx * f, 0, TAU); g.stroke(); }
    g.strokeStyle = 'rgba(60,70,110,.35)'; g.lineWidth = 0.01; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * rx * 0.2, Math.sin(a) * rx * 0.2); g.lineTo(Math.cos(a) * rx * 0.97, Math.sin(a) * rx * 0.97); g.stroke(); }
    g.strokeStyle = 'rgba(30,34,60,.8)'; g.lineWidth = 0.03; g.beginPath(); g.arc(0, 0, rx - 0.012, 0, TAU); g.stroke(); g.restore(); });
  const dipSpr = () => mk('mdip', 1, 1, g => { const gr = g.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5); gr.addColorStop(0, 'rgba(20,24,48,.75)'); gr.addColorStop(0.6, 'rgba(30,36,70,.3)'); gr.addColorStop(1, 'rgba(30,36,70,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1, 1); });
  // a moonstone mote (the gravity bubble's stars): a faceted pale crystal, a white heart
  const moteSpr = lt => mk('mmote' + (lt ? 1 : 0), 1, 1, g => { let gr = g.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5); gr.addColorStop(0, lt ? 'rgba(226,238,255,.75)' : 'rgba(169,200,240,.45)'); gr.addColorStop(1, 'rgba(169,200,240,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1, 1);
    const P = [[0.5, 0.14], [0.7, 0.4], [0.62, 0.8], [0.38, 0.8], [0.3, 0.4]]; g.lineJoin = 'round'; poly(g, P); g.strokeStyle = 'rgba(16,14,40,.75)'; g.lineWidth = 0.07; g.stroke();
    gr = g.createLinearGradient(0.3, 0.14, 0.7, 0.8); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.45, lt ? '#DCEAFF' : '#B4CCF4'); gr.addColorStop(1, lt ? '#9AB8F0' : '#6E86C8'); g.fillStyle = gr; g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; poly(g, [[0.5, 0.14], [0.7, 0.4], [0.5, 0.46], [0.3, 0.4]]); g.fill(); g.fillStyle = 'rgba(120,110,220,.45)'; poly(g, [[0.5, 0.46], [0.62, 0.8], [0.5, 0.8]]); g.fill(); });
  // a little floating lantern (the moon lantern's stars): a warm paper body, a gold cap and foot, its flame showing through
  const lanSpr = lt => mk('mlan' + (lt ? 1 : 0), 1, 1.2, g => { let gr = g.createRadialGradient(0.5, 0.62, 0, 0.5, 0.62, 0.5); gr.addColorStop(0, lt ? 'rgba(255,220,150,.8)' : 'rgba(255,200,120,.45)'); gr.addColorStop(1, 'rgba(255,190,96,0)'); g.fillStyle = gr; g.fillRect(0, 0.1, 1, 1.05);
    g.lineJoin = 'round'; g.beginPath(); g.moveTo(0.36, 0.38); g.quadraticCurveTo(0.24, 0.62, 0.38, 0.86); g.lineTo(0.62, 0.86); g.quadraticCurveTo(0.76, 0.62, 0.64, 0.38); g.closePath(); g.strokeStyle = 'rgba(40,24,10,.75)'; g.lineWidth = 0.06; g.stroke();
    gr = g.createLinearGradient(0.3, 0, 0.7, 0); gr.addColorStop(0, lt ? '#FFB860' : '#E8904A'); gr.addColorStop(0.5, lt ? '#FFF2C8' : '#FFD890'); gr.addColorStop(1, lt ? '#FFB860' : '#C8743A'); g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(160,90,30,.6)'; g.lineWidth = 0.02; for (const x of [0.42, 0.5, 0.58]) { g.beginPath(); g.moveTo(x, 0.4); g.lineTo(x, 0.84); g.stroke(); }
    g.fillStyle = '#E8C46A'; g.fillRect(0.33, 0.32, 0.34, 0.07); g.fillRect(0.36, 0.85, 0.28, 0.06); g.strokeStyle = 'rgba(40,24,10,.8)'; g.lineWidth = 0.025; g.strokeRect(0.33, 0.32, 0.34, 0.07);
    g.beginPath(); g.moveTo(0.5, 0.32); g.lineTo(0.5, 0.18); g.stroke(); g.fillStyle = '#FFF8E0'; g.beginPath(); g.arc(0.5, 0.66, 0.06, 0, TAU); g.fill(); });
  // the double jumps' rings (silver gravity rings; rings of water): a whole ring, or its far / near half (drawn squashed flat)
  const ringSpr = (kind, half, lt) => mk('mring' + kind + half + (lt ? 1 : 0), 2, 2, g => { if (half) { g.beginPath(); if (half === 1) g.rect(0, 0, 2, 1); else g.rect(0, 1, 2, 1); g.clip(); } const R = 0.78;
    if (kind === 's') { for (const [w, col] of [[0.3, 'rgba(14,10,34,.45)'], [0.2, lt ? 'rgba(200,220,255,.5)' : 'rgba(150,160,200,.35)'], [0.15, '#3E4462'], [0.11, lt ? '#F4F8FF' : '#C4CCE0'], [0.04, '#FFFFFF']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(1, 1, R, 0, TAU); g.stroke(); }
      g.strokeStyle = lt ? 'rgba(120,170,255,.9)' : 'rgba(60,70,110,.9)'; g.lineWidth = 0.03; g.beginPath(); g.arc(1, 1, R + 0.035, 0, TAU); g.stroke();
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.fillStyle = k % 3 ? (lt ? '#CFE2FF' : '#9FB8E8') : (lt ? '#FFFFFF' : '#D8CCFF'); g.beginPath(); g.arc(1 + Math.cos(a) * R, 1 + Math.sin(a) * R, k % 3 ? 0.035 : 0.06, 0, TAU); g.fill(); } }
    else if (kind === 'g' || kind === 'G') { const B = kind === 'G';   // v621 FR: the spring machine's rings: gold hoops set with pietra dura (G: the third, after a perfect wind, brighter and heavier)
      for (const [w, col] of [[B ? 0.4 : 0.3, 'rgba(30,18,4,.45)'], [B ? 0.3 : 0.2, lt || B ? 'rgba(255,232,160,.6)' : 'rgba(220,180,90,.35)'], [B ? 0.2 : 0.15, '#5A3C0C'], [B ? 0.15 : 0.11, lt || B ? '#FFF0B8' : '#E8C46A'], [0.04, '#FFFFFF']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(1, 1, R, 0, TAU); g.stroke(); }
      const GEM = ['#B8323C', '#2E8A5A', '#3050B8']; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + 0.13; g.fillStyle = '#FFF0B8'; g.beginPath(); g.arc(1 + Math.cos(a) * R, 1 + Math.sin(a) * R, B ? 0.075 : 0.06, 0, TAU); g.fill(); g.fillStyle = GEM[k % 3]; g.beginPath(); g.arc(1 + Math.cos(a) * R, 1 + Math.sin(a) * R, B ? 0.05 : 0.038, 0, TAU); g.fill(); }
      if (B) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 0.02; g.beginPath(); g.arc(1, 1, R + 0.11, 0, TAU); g.stroke(); g.beginPath(); g.arc(1, 1, R - 0.11, 0, TAU); g.stroke(); } }
    else { for (const [w, col] of [[0.32, 'rgba(10,30,50,.35)'], [0.24, lt ? 'rgba(170,240,255,.55)' : 'rgba(110,200,230,.35)'], [0.15, lt ? 'rgba(200,250,255,.9)' : 'rgba(127,216,224,.75)'], [0.05, 'rgba(255,255,255,.95)']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(1, 1, R, 0, TAU); g.stroke(); }
      g.fillStyle = 'rgba(240,255,255,.95)'; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU + 0.2, rr = R + (hh(k, 1, 9) - 0.5) * 0.2; g.beginPath(); g.arc(1 + Math.cos(a) * rr, 1 + Math.sin(a) * rr, 0.025 + 0.03 * hh(k, 2, 9), 0, TAU); g.fill(); } } });
  // a bubble: thin and clear, a bright rim, a window's glint, a faint sheen of moonstone colours
  const bubSpr = () => mk('mbub', 1, 1, g => { let gr = g.createRadialGradient(0.5, 0.5, 0.3, 0.5, 0.5, 0.5); gr.addColorStop(0, 'rgba(180,200,255,.04)'); gr.addColorStop(0.8, 'rgba(180,200,255,.14)'); gr.addColorStop(0.94, 'rgba(226,238,255,.55)'); gr.addColorStop(1, 'rgba(226,238,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0.5, 0.5, 0.5, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(200,170,255,.35)'; g.lineWidth = 0.02; g.beginPath(); g.arc(0.5, 0.5, 0.45, 0.4, 2.2); g.stroke(); g.strokeStyle = 'rgba(150,240,255,.3)'; g.beginPath(); g.arc(0.5, 0.5, 0.45, 3.5, 5.0); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(0.32, 0.26, 0.11, 0.06, -0.6, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(0.68, 0.72, 0.035, 0, TAU); g.fill(); });
  // an ash bubble (the ash sled's hops): a grey film full of slow ash, a dark rim
  const ashSpr = () => mk('mashb', 1, 1, g => { let gr = g.createRadialGradient(0.4, 0.35, 0.05, 0.5, 0.5, 0.5); gr.addColorStop(0, 'rgba(230,232,240,.7)'); gr.addColorStop(0.6, 'rgba(150,154,170,.5)'); gr.addColorStop(0.92, 'rgba(70,74,92,.8)'); gr.addColorStop(1, 'rgba(40,42,56,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0.5, 0.5, 0.5, 0, TAU); g.fill();
    g.fillStyle = 'rgba(80,82,96,.5)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(0.25 + 0.5 * hh(i, 1, 3), 0.3 + 0.45 * hh(i, 2, 3), 0.02 + 0.03 * hh(i, 3, 3), 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(0.33, 0.27, 0.1, 0.055, -0.6, 0, TAU); g.fill(); g.strokeStyle = 'rgba(20,22,34,.7)'; g.lineWidth = 0.035; g.beginPath(); g.arc(0.5, 0.5, 0.47, 0, TAU); g.stroke(); });
  // a lotus light (the moon boat's hops): a pink lotus floating, a candle's flame in its heart
  // the obelisk swing's crescent handle (horns up; its grip the bottom of the bowl)
  const cresSpr = () => mk('mcres', 0.9, 0.62, g => { const gr = g.createLinearGradient(0, 0, 0.9, 0.6); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.5, '#C8D2EC'); gr.addColorStop(1, '#6E7894'); g.fillStyle = gr; g.beginPath(); g.arc(0.45, 0.1, 0.4, 0.15, Math.PI - 0.15); g.arc(0.45, 0.02, 0.33, Math.PI - 0.32, 0.32, true); g.closePath(); g.fill(); g.strokeStyle = 'rgba(20,22,40,.85)'; g.lineWidth = 0.035; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 0.02; g.beginPath(); g.arc(0.45, 0.1, 0.36, 0.5, 1.4); g.stroke(); g.fillStyle = '#A9C8F0'; g.beginPath(); g.arc(0.45, 0.47, 0.045, 0, TAU); g.fill(); });
  // a column of light rising (the lift's, the fountain's): bright at its foot, gone at its top; tinted
  const colSpr = rgb => mk('mcol' + rgb, 1, 1, g => { const gr = g.createLinearGradient(0, 1, 0, 0); gr.addColorStop(0, `rgba(${rgb},.85)`); gr.addColorStop(0.5, `rgba(${rgb},.4)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.moveTo(0.08, 1); g.quadraticCurveTo(0.3, 0.5, 0.22, 0); g.lineTo(0.78, 0); g.quadraticCurveTo(0.7, 0.5, 0.92, 1); g.closePath(); g.fill();
    const g2 = g.createLinearGradient(0.3, 0, 0.7, 0); g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(0.5, 'rgba(255,255,255,.35)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = g2; g.fillRect(0.3, 0, 0.4, 1); });
  // a shard star of violet crystal (the geode cannon's shot)
  const shardSpr = () => mk('mshard', 1, 1, g => { let gr = g.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5); gr.addColorStop(0, 'rgba(236,228,255,.9)'); gr.addColorStop(0.4, 'rgba(185,166,255,.5)'); gr.addColorStop(1, 'rgba(120,90,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1, 1);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, l = i % 2 ? 0.3 : 0.44; g.save(); g.translate(0.5, 0.5); g.rotate(a); g.fillStyle = i % 2 ? '#D9CCFF' : '#B9A6FF'; g.beginPath(); g.moveTo(0, -0.05); g.lineTo(l, 0); g.lineTo(0, 0.05); g.closePath(); g.fill(); g.strokeStyle = 'rgba(40,20,90,.6)'; g.lineWidth = 0.015; g.stroke(); g.restore(); }
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(0.5, 0.5, 0.07, 0, TAU); g.fill(); });
  const flameS = (c, x, y, s, t, i, mv, k) => { const fl = mv ? 0.85 + 0.15 * Math.sin(t * 13 + i * 2.1) + 0.08 * Math.sin(t * 29 + i) : 1; lit(c, () => { glowA(c, x, y - s * 0.4, s * (2.2 + 1.5 * (k || 0)), FLAME, (0.35 + 0.3 * (k || 0)) * fl); c.fillStyle = rgba('255,236,190', 0.95); c.beginPath(); c.moveTo(x - s * 0.22, y); c.quadraticCurveTo(x - s * 0.25, y - s * 0.6 * fl, x + (mv ? Math.sin(t * 5 + i) * s * 0.12 : 0), y - s * (1.1 + 0.6 * (k || 0)) * fl); c.quadraticCurveTo(x + s * 0.25, y - s * 0.6 * fl, x + s * 0.22, y); c.closePath(); c.fill(); }); };
  // a chain of links between two screen points, sagging by sag px; face-on and edge-on links in turn
  const chainLinks = (c, ax, ay, bx, by, sag, T, dk, lt, hi) => { const L = Math.hypot(bx - ax, by - ay) || 1, m = Math.max(4, Math.min(48, Math.round(L / (T * 0.17)))), ang0 = Math.atan2(by - ay, bx - ax);
    for (let i = 0; i < m; i++) { const f = (i + 0.5) / m, f2 = Math.min(1, f + 0.5 / m), q = 4 * f * (1 - f), q2 = 4 * f2 * (1 - f2), x = lerp(ax, bx, f), y = lerp(ay, by, f) + sag * q, x2 = lerp(ax, bx, f2), y2 = lerp(ay, by, f2) + sag * q2, ang = Math.atan2(y2 - y, x2 - x) || ang0, lw = Math.min(T * 0.16, Math.max(T * 0.07, L / m * 0.62));
      c.save(); c.translate(x, y); c.rotate(ang); c.strokeStyle = dk; c.lineWidth = Math.max(1.5, T * 0.05); c.beginPath(); if (i % 2) c.ellipse(0, 0, lw * 0.95, Math.max(lw * 0.42, T * 0.045), 0, 0, TAU); else { c.moveTo(-lw * 0.95, 0); c.lineTo(lw * 0.95, 0); } c.stroke(); c.strokeStyle = i % 2 ? lt : hi; c.lineWidth = Math.max(1, T * 0.026); c.stroke(); c.restore(); } };

  /* ======================= the ends ======================= */
  const uxOf = (X, E, dev, x) => { const O = otherEnd(E, dev); return Math.sign(X.sx(O.x) - x) || 1; };
  const fallback = (c, x, y, T, rgb) => { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x, y + T * 0.05, T * 0.8, T * 0.28, 0, 0, TAU); c.fill(); c.fillStyle = '#3A3E50'; c.beginPath(); c.ellipse(x, y - T * 0.06, T * 0.75, T * 0.26, 0, 0, TAU); c.fill(); c.strokeStyle = rgba(rgb, 0.9); c.lineWidth = Math.max(1.5, T * 0.05); c.stroke(); };
  /* ---------- crbnc: the crater bounce ---------- */
  XR.ends.crbnc = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), st = dev.st || {}, side = sideOf(E, dev), mine = st.at === side, sq = mine ? clamp(st.sq || 0, 0, 1.4) : 0, ld = !mine ? clamp(st.land || 0, 0, 1) : 0, k = Math.max(sq, ld * 0.8);
    const Z = 1.15; if (!pc(c, 'mrCrater', 0, x, y + T * 0.06, T, 'ash', { s: Z })) fallback(c, x, y, T, MS);
    const my = y + T * 0.06 - T * 0.22 * Z, dip = k * T * 0.12, w = T * 0.7 * Z * (1 - 0.05 * k), h = T * 0.235 * Z;
    lit(c, () => glowA(c, x, my, T * 1.0, MS, 0.12 + (mv ? 0.05 * Math.sin(t * 2 + E.x) : 0)));
    c.save(); c.beginPath(); c.ellipse(x, my, T * 0.7 * Z, T * 0.24 * Z, 0, 0, TAU); c.clip();
    putS(c, memSpr(), x, my + dip, w * 2 / 1.44, h * 2 / 0.48 * (1 + 0.25 * k), 0.75, 0.26);
    if (k > 0.02) { const s = dipSpr(); if (s) { c.globalAlpha = clamp(k, 0, 1); c.drawImage(s.cv, x - w * 0.9, my + dip - h * 0.9, w * 1.8, h * 1.8); c.globalAlpha = 1; } }
    if (mv) lit(c, () => { const ph = (t * 0.35 + E.x * 0.1) % 1; glowA(c, x + Math.cos(ph * TAU) * w * 0.4, my + dip + Math.sin(ph * TAU) * h * 0.35, T * 0.28, MSH, 0.22); });
    if (mv && k > 0.05) { c.strokeStyle = rgba(WHT, 0.5 * k); c.lineWidth = Math.max(1, T * 0.025); for (let i = 0; i < 2; i++) { const f = ((t * 3 + i / 2) % 1); c.beginPath(); c.ellipse(x, my + dip, w * (0.2 + 0.75 * f), h * (0.2 + 0.75 * f), 0, 0, TAU); c.stroke(); } }
    c.restore();
    if (k > 0.03 || mine && st.mode === 'bnc') lit(c, () => glowA(c, x, my, T * (0.9 + 0.5 * k), MS, 0.12 + 0.3 * k)); };
  XR.pfx.crbnc = (c, X, dev, f, a, T) => { if (f.k !== 1) return false; const P = scr(X, { x: f.x, y: f.y, z: 0 }), n = lowFx() ? 5 : 9, e = 1 - (1 - a) * (1 - a), big = f.big ? 1.4 : 1;
    for (let i = 0; i < n; i++) { const an = i / n * TAU + f.t0 * 3, r = T * (0.75 + 0.9 * e * big), px = P[0] + Math.cos(an) * r, py = P[1] - T * 0.14 + Math.sin(an) * r * 0.34 - e * T * 0.35 * (0.6 + 0.4 * hh(i, 3, 7)); puff(c, px, py, T * (0.14 + 0.22 * e) * big, 0.42 * (1 - a), '150,152,164'); }
    return false; };
  /* ---------- dome: the onion dome ---------- */
  XR.ends.dome = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), st = dev.st || {}, side = sideOf(E, dev), mine = st.at === side, sq = mine ? clamp(st.sq || 0, 0, 1.4) : 0, ld = !mine ? clamp(st.land || 0, 0, 1) : 0, k = Math.max(sq, ld * 0.8);
    if (!pc(c, 'mrDrum', 0, x, y + T * 0.05, T, 'castle')) { fallback(c, x, y, T, GOLD); return; }
    const kk = clamp(k, 0, 1), wob = mv && k < 0.05 ? Math.sin(t * 2.2 + E.x) * 0.012 : 0, sx = 0.86 * (1 + 0.28 * kk + wob), sy = 0.8 * (1 - 0.68 * kk - wob * 1.4);
    pc(c, 'mrSilk', 0, x, y - T * 0.37, T, 'castle', { sx, sy });
    if (mv) { c.fillStyle = rgba(GOLDH, 1); twinkle(c, x, y - T * (0.37 + 1.68 * sy), T * 0.09, 0.45 + 0.45 * Math.sin(t * 2.4 + E.x)); }
    if (k > 0.03) lit(c, () => glowA(c, x, y - T * 0.5, T * (1.1 + 0.4 * k), GOLDH, 0.1 + 0.25 * k)); };
  XR.pfx.dome = (c, X, dev, f, a, T) => { if (f.k !== 1) return false; const P = scr(X, { x: f.x, y: f.y, z: 0 }), n = lowFx() ? 4 : 8, e = 1 - (1 - a) * (1 - a); c.fillStyle = rgba(GOLDH, 1);
    for (let i = 0; i < n; i++) { const an = i / n * TAU + f.t0 * 2, r = T * (0.6 + 1.2 * e); twinkle(c, P[0] + Math.cos(an) * r, P[1] - T * 0.6 + Math.sin(an) * r * 0.4 - e * T * 0.6, T * 0.1, 1 - a); } return false; };
  /* ---------- obzip / minsw: the swings' towers (an obelisk, a minaret) ---------- */
  const TW = { obzip: { name: 'obelisk', L: 'ash' }, minsw: { name: 'minaret', L: 'castle' } };
  // where its chain hangs from, on screen (its foot, the scale, the lean)
  const towerOf = (X, dev, E, T) => { const g = dev.g, fx = X.sx(E.tx), fy = X.sy(E.ty), O = otherEnd(E, dev), ux = Math.sign(X.sx(O.tx) - fx) || (E === dev.a ? 1 : -1), z = E.z || 2.6;
    if (g === 'obzip') { const s = (z + 0.15) / 3.8, lean = -ux * 0.075, lx = -0.03 * s, ly = -3.78 * s, ca = Math.cos(lean), sa = Math.sin(lean); return { fx, fy, s, lean, ux, hx: fx + (lx * ca - ly * sa) * T, hy: fy + (lx * sa + ly * ca) * T + T * 0.18 * s }; }
    const b = z < 2.9 ? 3.24 : 4.5, s = z / b; return { fx, fy, s, lean: 0, ux, hx: fx + ux * 0.4 * s * T, hy: fy - b * s * T + T * 0.04 }; };
  const towerEnd = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), W = TW[dev.g], P = towerOf(X, dev, E, T), R = riding(X, dev), hot = R ? (R.pumped ? 1 : 0.5) : 0;
    if (!pc(c, W.name, E === dev.a ? 0 : 1, P.fx, P.fy, T, W.L, { s: P.s, rot: P.lean })) { c.fillStyle = '#2A2E3A'; c.fillRect(P.fx - T * 0.15, P.hy, T * 0.3, P.fy - P.hy); }
    if (dev.g === 'obzip') { const ca = Math.cos(P.lean), sa = Math.sin(P.lean); lit(c, () => { for (let i = 0; i < 5; i++) { const lx = 0.06 * P.s, ly = (-0.7 - i * 0.48) * P.s, gx = P.fx + (lx * ca - ly * sa) * T, gy = P.fy + (lx * sa + ly * ca) * T, pul = mv ? 0.5 + 0.5 * Math.sin(t * 2.2 - i * 0.9 + E.x) : 0.6; glowA(c, gx, gy, T * 0.3 * P.s * (1 + 0.4 * hot), MS, (0.14 + 0.2 * pul) * (1 + 0.5 * hot)); } glowA(c, P.hx, P.hy - T * 0.1, T * 0.45, SILVH, 0.14 + 0.1 * hot); }); }
    else { lit(c, () => glowA(c, P.hx, P.hy, T * 0.6, GOLD, 0.2 + 0.2 * hot)); flameS(c, P.hx, P.hy + T * 0.28, T * 0.08, t, E.x | 0, mv, hot); c.fillStyle = '#E8C46A'; c.fillRect(P.hx - T * 0.05, P.hy + T * 0.18, T * 0.1, T * 0.12); } };
  XR.ends.obzip = towerEnd; XR.ends.minsw = towerEnd;
  const swingZip = (c, X, dev, T, R, me) => { const t = tT(X), mv = MV(), st = dev.st || {}, rd = R && R.dev === dev && R.kind === 'zip' && me, hot = rd && R.pumped ? 1 : 0, gold = dev.g === 'minsw', lo = lowFx();
    const A = towerOf(X, dev, dev.a, T), B = towerOf(X, dev, dev.b, T), u = clamp(st.u ?? 0.5, 0, 1), Cq = scr(X, cablePt(dev, u)), Q = rd ? [X.sx(me.x), X.sy(me.y) - ((me.z || 0) + petH(me) * 0.9) * T] : [lerp(A.hx, B.hx, u), lerp(A.hy, B.hy, u) + (Cq[1] - lerp(scr(X, cablePt(dev, 0))[1], scr(X, cablePt(dev, 1))[1], u)) * 0.85];
    const dk = gold ? '#4A3008' : '#262C44', lt = gold ? '#E8B850' : '#C8D2EC', hi = gold ? '#FFE6A0' : '#F4F7FF', sc = T * 0.8, top = gold ? T * 0.4 : sc * 0.84;
    const gx = Q[0], gy = Q[1], cx = gx, cy = gy - top;
    chainLinks(c, A.hx, A.hy, cx, cy, rd ? T * 0.06 : T * 0.12, T, dk, lt, hi); chainLinks(c, cx, cy, B.hx, B.hy, rd ? T * 0.06 : T * 0.12, T, dk, lt, hi);
    if (hot && mv) lit(c, () => { for (const P of [A, B]) glowA(c, P.hx, P.hy, T * 0.6, gold ? GOLD : MS, 0.35); });
    const sw = rd ? (R.sway || 0) : mv ? Math.sin(t * 1.6 + dev.a.x) * 0.06 : 0;
    if (!gold) { c.save(); c.translate(gx, gy); c.rotate(sw); c.strokeStyle = dk; c.lineWidth = Math.max(2, T * 0.06); c.beginPath(); c.ellipse(0, -top, T * 0.07, T * 0.09, 0, 0, TAU); c.stroke(); c.strokeStyle = lt; c.lineWidth = Math.max(1, T * 0.03); c.stroke();
      for (const sd of [-1, 1]) { c.strokeStyle = dk; c.lineWidth = Math.max(1.5, T * 0.035); c.beginPath(); c.moveTo(0, -top + T * 0.06); c.lineTo(sd * sc * 0.37, -sc * 0.36); c.stroke(); c.strokeStyle = lt; c.lineWidth = Math.max(1, T * 0.016); c.stroke(); }
      const s = cresSpr(); if (s) c.drawImage(s.cv, -0.45 * sc, -0.5 * sc, 0.9 * sc, 0.62 * sc); c.restore(); if (!rd) lit(c, () => glowA(c, gx, gy - sc * 0.25, T * 0.45, MS, 0.25 + 0.12 * Math.sin(t * 2.4))); }   // (a crescent slung from the chain by its horns; the pet holds the bottom of its bowl)
    else { c.save(); c.translate(gx, gy); c.rotate(sw); c.strokeStyle = dk; c.lineWidth = Math.max(1.5, T * 0.035); c.beginPath(); c.moveTo(0, -top); c.lineTo(0, -T * 0.3); c.stroke(); c.lineWidth = Math.max(2, T * 0.08); c.beginPath(); c.ellipse(0, -T * 0.16, T * 0.24, T * 0.16, 0, 0, TAU); c.stroke(); c.strokeStyle = '#F0C860'; c.lineWidth = Math.max(1, T * 0.045); c.stroke();
      for (const sd of [-1, 1]) { const lx = sd * T * 0.24, ly = -T * 0.16; c.strokeStyle = dk; c.lineWidth = Math.max(1, T * 0.02); c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx, ly + T * 0.1); c.stroke(); const s = lanSpr(hot); if (s) c.drawImage(s.cv, lx - T * 0.13, ly + T * 0.02, T * 0.26, T * 0.31); } c.restore();   // (a gold ring to hold, a little lantern hung at each side)
      lit(c, () => glowA(c, gx, gy - T * 0.05, T * (0.5 + 0.3 * hot), FLAME, 0.22 + 0.2 * hot)); }
    if (rd && mv && !lo) { c.fillStyle = rgba(gold ? GOLDH : MSH, 1); for (let i = 0; i < 6; i++) { const k = (t * 1.5 + i / 6) % 1; twinkle(c, Q[0] + (hh(i, 1, 9) - 0.5) * T * 0.6, Q[1] + k * T * 0.6 + (hh(i, 2, 9) - 0.5) * T * 0.3, T * 0.07, (1 - k) * (0.4 + 0.6 * hot)); } }
    return true; };
  XR.zip.obzip = swingZip; XR.zip.minsw = swingZip;
  /* ---------- ashsled: the ribbon of moonbeam ---------- */
  XR.tracks.ashsled = (c, X, d, T, t, mv) => { const n = Math.max(12, Math.round(d.len * 3)), { C, A: Aa, B } = trackPts(X, d, n, 0.36), lo = lowFx(), fl = mv ? t : 0; c.lineCap = 'round'; c.lineJoin = 'round';
    path(c, C, T * 0.34); c.strokeStyle = 'rgba(6,8,20,.22)'; c.lineWidth = T * 0.9; c.stroke();   // (its shadow on the dust far below)
    lit(c, () => { path(c, C, T * 0.06); c.strokeStyle = rgba(MS, 0.1); c.lineWidth = T * 1.0; c.stroke(); c.strokeStyle = rgba(MS, 0.14); c.lineWidth = T * 0.56; c.stroke(); c.strokeStyle = rgba(MSH, 0.2); c.lineWidth = T * 0.24; c.stroke(); c.strokeStyle = rgba(WHT, 0.36); c.lineWidth = Math.max(1, T * 0.07); c.stroke(); });   // (a beam of pale moonlight, white at its heart)
    for (const [Rl, o] of [[Aa, 0], [B, 1]]) { c.beginPath(); for (let i = 0; i <= n; i++) { const p = Rl[i], w = Math.sin(i * 0.9 - fl * 2.2 + o * 2.4) * T * 0.035; if (i) c.lineTo(p[0], p[1] + T * 0.06 + w); else c.moveTo(p[0], p[1] + T * 0.06 + w); } c.strokeStyle = rgba(MSH, 0.55); c.lineWidth = Math.max(1, T * 0.025); c.stroke(); }
    if (mv) lit(c, () => { const m = lo ? 3 : 6; c.lineWidth = Math.max(1, T * 0.09); for (let k = 0; k < m; k++) { const u = (t * 0.32 + k / m) % 1, i = Math.min(n - 1, Math.floor(u * n)), j = Math.min(n, i + 1), al = Math.sin(Math.PI * u); c.strokeStyle = rgba(WHT, 0.5 * al); c.beginPath(); c.moveTo(C[i][0], C[i][1] + T * 0.06); c.lineTo(C[j][0], C[j][1] + T * 0.06); c.stroke(); } });   // (pulses of light running down the beam)
    const m = Math.max(5, Math.round(d.len * (lo ? 0.8 : 1.6))); c.fillStyle = rgba(ASH, 0.8);
    for (let k = 0; k < m; k++) { const u = (k / m + (mv ? t * 0.05 : 0)) % 1, p = scr(X, zoomPt(d, u)), h1 = hh(k, 3, 9), s = Math.sin(Math.PI * u), yy = p[1] - T * (0.12 + 0.4 * h1) - (mv ? ((t * 0.3 + h1) % 1) * T * 0.3 : 0); c.globalAlpha = 0.6 * s; c.beginPath(); c.arc(p[0] + (hh(k, 5, 9) - 0.5) * T * 0.8, yy, Math.max(1, T * 0.025), 0, TAU); c.fill(); } c.globalAlpha = 1; };   // (ash motes drifting up through the light)
  XR.ends.ashsled = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), R = riding(X, dev), side = sideOf(E, dev), away = R && R.from === side, ux = uxOf(X, E, dev, x);
    const lx = x - ux * T * 0.55, ly = y - T * 0.12; if (!pc(c, 'mrBeam', 0, lx, ly, T * 0.8, 'ash')) fallback(c, x, y, T, MS);
    lit(c, () => glowA(c, lx, ly - T * 1.36, T * (0.7 + (away ? 0.4 : 0)), MSH, 0.35 + (mv ? 0.12 * Math.sin(t * 2 + E.x) : 0)));
    if (!away) pc(c, 'mrSled', 0, x + ux * T * 0.1, y + T * 0.05 + (mv ? Math.sin(t * 1.6 + E.x) * T * 0.02 : 0), T * 0.85, 'ash', { flip: ux < 0 }); };
  /* ---------- geocan: the geode cannon ---------- */
  XR.ends.geocan = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), S = st0(E, dev), ch = S.ch, fl = S.fl, ux = uxOf(X, E, dev, x), lo = lowFx();
    const gx = x - ux * T * 0.55, gy = y - T * 0.28; if (!pc(c, 'mrGeode', 0, gx, gy + T * 0.06, T, 'ash')) { fallback(c, x, y, T, VIO); return; }
    const bx = gx, by = gy - T * 0.53, rec = fl ? Math.max(0, 1 - (riding(X, dev) ? riding(X, dev).u || 0 : 1) * 4) : 0, aim = ux * (0.62 - 0.32 * ch + 0.15 * rec) + (mv && !ch ? Math.sin(t * 0.9 + E.x) * 0.04 : 0), sh = mv && ch > 0.3 ? (Math.sin(t * 60) * 0.5) * T * 0.02 * ch : 0;
    if (ch > 0.02) lit(c, () => glowA(c, bx, by, T * (0.8 + 0.6 * ch), VIO, 0.25 + 0.45 * ch));
    pc(c, 'mrBarrel', 0, bx + sh, by + T * 0.04 * rec, T * 0.78, 'ash', { rot: aim });
    const tl = T * 0.78 * 1.7, tx = bx + Math.sin(aim) * tl, ty = by - Math.cos(aim) * tl;
    pc(c, 'mrGeode', 1, gx, gy + T * 0.06, T, 'ash');
    if (ch > 0.02 && mv) { c.fillStyle = rgba(VIOH, 1); for (let i = 0; i < (lo ? 3 : 6); i++) { const f = (t * 1.8 + i / 6) % 1, a = i * 1.05 + t; twinkle(c, tx + Math.cos(a) * T * 0.7 * (1 - f), ty + Math.sin(a) * T * 0.45 * (1 - f), T * 0.08, ch * f); } }   // (moonlight drawn into the barrel's mouth)
    lit(c, () => glowA(c, tx, ty, T * (0.35 + 0.5 * ch + 0.9 * rec), VIOH, 0.2 + 0.4 * ch + 0.6 * rec));
    if (rec > 0.02 && mv) { const e = 1 - rec; c.fillStyle = rgba(VIOH, 1); for (let i = 0; i < (lo ? 5 : 10); i++) { const an = aim - Math.PI / 2 + (hh(i, 3, 11) - 0.5) * 1.6, r = T * (0.3 + 1.6 * e) * (0.6 + 0.6 * hh(i, 4, 11)); twinkle(c, tx + Math.cos(an) * r, ty + Math.sin(an) * r + e * e * T * 0.6, T * 0.09, rec); } }   // (a spray of crystal light off the muzzle as it fires)
  };
  /* ---------- mlift: the moonstone lift ---------- */
  XR.ends.mlift = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), S = st0(E, dev), k = Math.max(S.ch, S.fl), lo = lowFx();
    if (!pc(c, 'mrVent', 0, x, y + T * 0.08, T, 'deep')) fallback(c, x, y, T, MS);
    const vy = y - T * 0.28, pul = mv ? (t * (0.7 + 1.5 * k)) % 1 : 0.5;
    lit(c, () => { glowA(c, x, vy, T * (0.6 + 0.8 * k), '127,200,255', 0.3 + 0.4 * k); c.strokeStyle = rgba(MSH, (1 - pul) * (0.35 + 0.4 * k)); c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); c.ellipse(x, vy, T * (0.3 + 0.6 * pul), T * (0.1 + 0.2 * pul), 0, 0, TAU); c.stroke(); });
    const s = colSpr('127,200,255'); if (s) { const h = T * (0.25 + 1.0 * k) * (mv ? 0.9 + 0.1 * Math.sin(t * 7) : 1); lit(c, () => { c.globalAlpha = 0.5 + 0.4 * k; c.drawImage(s.cv, x - T * 0.32, vy - h, T * 0.64, h); c.globalAlpha = 1; }); }
    if (mv) { c.fillStyle = rgba(MSH, 1); for (let i = 0; i < (lo ? 3 : 6); i++) { const f = (t * (0.5 + k) + i / 6) % 1, a = i * 2.1 + t * 2; twinkle(c, x + Math.cos(a) * T * 0.3 * (1 - f * 0.5), vy - f * T * (0.6 + 1.4 * k), T * 0.06, (1 - f) * (0.5 + 0.5 * k)); } } };
  /* ---------- cstep: the crystal steps ---------- */
  XR.cap.cstep = (c, x, yt, rx, h, k, t, ph, T) => { const mv = MV(), bob = mv ? Math.sin(t * 1.3 + ph) : 0, y = yt + bob * T * 0.05 + k * T * 0.05, s = rx / (0.5 * T);
    c.fillStyle = 'rgba(10,6,30,.22)'; c.beginPath(); c.ellipse(x, yt + h, rx * 0.8, rx * 0.28, 0, 0, TAU); c.fill();
    lit(c, () => glowA(c, x, y - T * 0.25, rx * (1.5 + 1.2 * k), k > 0.05 ? MSH : MS, 0.14 + 0.5 * k));
    if (!pc(c, 'mrCstone', (ph * 7 | 0) % 2, x, y, T, 'deep', { s: s * 1.05, sy: 1 - 0.12 * k, sx: 1 + 0.06 * k })) { c.fillStyle = '#9AB0E8'; c.beginPath(); c.ellipse(x, y, rx, rx * 0.36, 0, 0, TAU); c.fill(); }
    if (k > 0.05) { c.strokeStyle = rgba(MSH, k); c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); c.ellipse(x, y, rx * (1 + (1 - k) * 0.9), rx * 0.4 * (1 + (1 - k) * 0.9), 0, 0, TAU); c.stroke(); }
    if (mv) { const a = t * 1.2 + ph; c.fillStyle = rgba(MSH, 1); twinkle(c, x + Math.cos(a) * rx * 0.9, y - T * 0.5 + Math.sin(a) * rx * 0.3, T * 0.07, 0.35 + 0.45 * Math.sin(a * 2)); } };
  XR.ends.cstep = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), S = st0(E, dev), k = Math.max(S.ch, S.ld);
    if (!pc(c, 'mrCsEnd', 0, x, y + T * 0.06, T * 0.9, 'deep')) fallback(c, x, y, T, VIO);
    lit(c, () => { glowA(c, x, y - T * 0.1, T * (0.7 + 0.6 * k), MS, 0.12 + 0.4 * k); c.strokeStyle = rgba(MSH, 0.25 + 0.6 * k); c.lineWidth = Math.max(1, T * 0.03); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + (mv ? t * 0.4 : 0); c.beginPath(); c.moveTo(x + Math.cos(a) * T * 0.38, y - T * 0.12 + Math.sin(a) * T * 0.13); c.lineTo(x + Math.cos(a + 0.3) * T * 0.38, y - T * 0.12 + Math.sin(a + 0.3) * T * 0.13); c.stroke(); } }); };
  /* ---------- the fliers (gbub, lantfly): their perches ---------- */
  const zv = E => clamp(Math.round((E.z || 0.9) * 4), 2, 10);
  const ringsAt = (c, cx, cy, Rb, t, mv, fp, half, a) => {   // (the gravity bubble's two silver rings: half 1 the far arcs, 2 the near; fp a flap's pulse)
    const k = 1 + 0.32 * fp, rot = mv ? 0.32 * Math.sin(t * 0.8) : 0.2, ry = Rb * k * (0.3 + (mv ? 0.06 * Math.sin(t * 1.3) : 0)), rx = Rb * 1.06 * k, sp = mv ? t * 1.4 : 0.8, rx2 = Rb * 1.04 * k * Math.abs(Math.cos(sp)), fr = Math.sin(sp) > 0;
    const arc = (x, y, ex, ey, r, a0, a1, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, Math.max(0.5, ex), Math.max(0.5, ey), r, a0, a1); c.stroke(); };
    const A0 = half === 1 ? Math.PI : 0, A1 = half === 1 ? TAU : Math.PI, ga = c.globalAlpha; c.globalAlpha = ga * (a == null ? 1 : a);
    for (const [w, col] of [[Math.max(2, Rb * 0.1), 'rgba(20,18,44,.55)'], [Math.max(1.5, Rb * 0.06), fp > 0.05 ? rgba(SILVH, 0.95) : '#C8D2EC'], [Math.max(1, Rb * 0.02), 'rgba(255,255,255,.9)']]) { arc(cx, cy, rx, ry, rot, A0, A1, w, col); if ((half === 2) === fr || !half) arc(cx, cy, rx2, Rb * 1.04 * k, rot * 0.5, -Math.PI / 2, Math.PI / 2, w, col); else arc(cx, cy, rx2, Rb * 1.04 * k, rot * 0.5, Math.PI / 2, Math.PI * 1.5, w, col); }
    if (fp > 0.05) lit(c, () => { c.strokeStyle = rgba(MSH, 0.6 * fp); c.lineWidth = Math.max(1, Rb * 0.08); c.beginPath(); c.ellipse(cx, cy, rx * (1 + 0.4 * (1 - fp)), ry * (1 + 0.4 * (1 - fp)), rot, A0, A1); c.stroke(); });
    c.globalAlpha = ga; };
  XR.ends.gbub = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), st = dev.st || {}, R = riding(X, dev), side = sideOf(E, dev), away = R && R.from === side && R.ph !== 'exit', fl = side === 'a' ? st.flashA || 0 : st.flashB || 0, H = zv(E) / 4, top = y - H * T;
    if (!pc(c, 'mrPerch', zv(E), x, y + T * 0.05, T, 'deep')) fallback(c, x, y, T, MS);
    lit(c, () => glowA(c, x, top, T * (0.6 + 0.6 * fl), MS, 0.25 + 0.5 * fl));
    if (!away) { const b = mv ? Math.sin(t * 1.5 + E.x) * T * 0.05 : 0, cy = top - T * 0.55 + b, Rb = T * 0.46; ringsAt(c, x, cy, Rb, t + E.x, mv, 0, 1); put(c, bubSpr(), x, cy, Rb * 2, 0.5, 0.5); lit(c, () => glowA(c, x, cy, Rb * 1.2, MS, 0.16)); ringsAt(c, x, cy, Rb, t + E.x, mv, 0, 2); } };
  XR.ends.lantfly = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), st = dev.st || {}, R = riding(X, dev), side = sideOf(E, dev), away = R && R.from === side && R.ph !== 'exit', fl = side === 'a' ? st.flashA || 0 : st.flashB || 0, H = zv(E) / 4, top = y - H * T - T * 0.3;
    if (!pc(c, 'mrLperch', zv(E), x, y + T * 0.04, T, 'castle')) fallback(c, x, y, T, GOLD);
    lit(c, () => glowA(c, x, top, T * (0.5 + 0.6 * fl), GOLDH, 0.18 + 0.5 * fl));
    if (!away) { const b = mv ? Math.sin(t * 1.2 + E.x) * T * 0.06 : 0, by = top - T * 0.55 + b, s = 0.62;
      c.strokeStyle = 'rgba(120,80,40,.8)'; c.lineWidth = Math.max(1, T * 0.025); c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + T * 0.12, (top + by) / 2, x, by); c.stroke();
      lit(c, () => glowA(c, x, by - T * 1.25 * s, T * 1.1, FLAME, 0.22 + (mv ? 0.06 * Math.sin(t * 3 + E.x) : 0)));
      pc(c, 'mrBalloon', 0, x, by, T, 'castle', { s, rot: mv ? Math.sin(t * 0.9 + E.x) * 0.04 : 0 }); flameS(c, x, by - T * 0.52 * s, T * 0.1, t, E.x | 0, mv, 0); } };
  /* ---------- the fliers in flight (XR.pl) ---------- */
  const flapStars = (c, X, R, T, t, mv, tok, popRGB) => { let nx = null; for (const s of R.stars) if (!s.st) { nx = s; break; }
    for (let i = 0; i < R.stars.length; i++) { const s = R.stars[i], P = scr(X, { x: s.x, y: s.y, z: s.z });
      if (s.st === 1) { const a = clamp((t - s.t) / 0.4, 0, 1); if (a >= 1) continue; c.strokeStyle = rgba(popRGB, 1 - a); c.lineWidth = Math.max(1, T * 0.06 * (1 - a)); c.beginPath(); c.arc(P[0], P[1], T * (0.3 + 0.9 * a), 0, TAU); c.stroke(); c.globalAlpha = 1 - a; tok(c, P[0], P[1] - a * T * 0.5, T * (0.8 + 0.6 * a), true); c.globalAlpha = 1; continue; }
      if (s.st === 2) { const a = clamp((t - s.t) / 0.5, 0, 1); if (a >= 1) continue; c.globalAlpha = 0.45 * (1 - a); tok(c, P[0], P[1] + a * T * 0.6, T * 0.55, false); c.globalAlpha = 1; continue; }
      const lt = s === nx, k = (lt ? 1.25 : 0.9) * (mv ? 1 + 0.08 * Math.sin(t * 6 + i * 1.7) : 1), bob = mv ? Math.sin(t * 2 + i) * T * 0.05 : 0;
      if (lt) lit(c, () => glowA(c, P[0], P[1] + bob, T * 1.0, popRGB, 0.45)); tok(c, P[0], P[1] + bob, T * k, lt);
      if (lt && mv) { c.strokeStyle = rgba(WHT, 0.7); c.lineWidth = Math.max(1, T * 0.03); const f = (t * 1.6) % 1; c.globalAlpha = 1 - f; c.beginPath(); c.arc(P[0], P[1] + bob, T * (0.35 + 0.35 * f), 0, TAU); c.stroke(); c.globalAlpha = 1; } } };   // (the next one: brighter, a ring breathing out of it)
  const moteTok = (c, x, y, s, lt) => put(c, moteSpr(lt), x, y, s * 0.9, 0.5, 0.5), lanTok = (c, x, y, s, lt) => put(c, lanSpr(lt), x, y, s * 0.85, 0.5, 0.62);
  const bubCtr = (X, me, T) => [X.sx(me.x), X.sy(me.y) - (me.z || 0) * T - petH(me) * 0.5 * T, T * (petH(me) * 0.62 + 0.3)];
  XR.pl.gbub = {
    under(c, X, S, T, R, me, t, mv) { if (!me || R.ph === 'idle') return false; const [cx, cy, Rb] = bubCtr(X, me, T); lit(c, () => glowA(c, cx, cy, Rb * 1.3, MS, 0.18 + 0.25 * (R.fp || 0))); ringsAt(c, cx, cy, Rb, t, mv, R.fp || 0, 1); return false; },
    over(c, X, S, T, R, me, t, mv) { flapStars(c, X, R, T, t, mv, moteTok, MSH); if (!me) return true; const [cx, cy, Rb] = bubCtr(X, me, T); put(c, bubSpr(), cx, cy, Rb * 2 * (1 + 0.06 * (R.fp || 0)), 0.5, 0.5); ringsAt(c, cx, cy, Rb, t, mv, R.fp || 0, 2);
      if (mv && !lowFx()) { c.fillStyle = rgba(MSH, 1); for (let i = 0; i < 4; i++) { const f = (t * 1.2 + i / 4) % 1; twinkle(c, cx + Math.sin(i * 2.1 + t) * Rb * 0.7, cy + Rb * (0.9 + 0.8 * f), T * 0.05, (1 - f) * 0.7); } } return true; },
    token(c, x, y, T, k, lt) { moteTok(c, x, y, T * k, lt); return true; } };
  XR.pl.lantfly = {
    over(c, X, S, T, R, me, t, mv) { flapStars(c, X, R, T, t, mv, lanTok, GOLDH); if (!me || !(R.ph === 'zoom' || R.ph === 'enter' || R.ph === 'exit')) return true; const fp = R.fp || 0, s = 1.0, bx = X.sx(me.x), by = X.sy(me.y) - (me.z || 0) * T - petH(me) * 1.02 * T, tilt = mv ? clamp(-(R.vh || 0) * 0.03, -0.12, 0.12) * (R.dirX || 1) + Math.sin(t * 2.3) * 0.03 : 0;
      lit(c, () => glowA(c, bx, by - T * 1.25 * s, T * (1.2 + 0.5 * fp), FLAME, 0.22 + 0.35 * fp)); pc(c, 'mrBalloon', 0, bx, by, T, 'castle', { s, rot: tilt });
      const mx = bx + Math.sin(tilt) * T * 0.55 * s, my = by - Math.cos(tilt) * T * 0.55 * s; flameS(c, mx, my, T * (0.1 + 0.08 * fp), t, 3, mv, fp);
      if (fp > 0.05 && mv && !lowFx()) { c.fillStyle = rgba(GOLDH, 1); for (let i = 0; i < 5; i++) { const f = (1 - fp) + i * 0.08, a = i * 1.3; twinkle(c, mx + Math.cos(a) * T * 0.4 * f, my + T * 0.2 + f * T * 0.5, T * 0.06, fp * (1 - i * 0.15)); } }   // (sparks shaken from the burner)
      return true; },
    token(c, x, y, T, k, lt) { lanTok(c, x, y, T * k, lt); return true; } };
  /* ---------- the double jumps (gring, fjet): their pads ---------- */
  XR.ends.gring = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), st = dev.st || {}, side = sideOf(E, dev), mine = st.at === side, k = Math.max(mine && st.mode === 'fly' ? 1 : 0, !mine ? st.land || 0 : 0);
    if (!pc(c, 'mrGring', 0, x, y + T * 0.05, T * 0.9, 'deep')) { fallback(c, x, y, T, SILV); return; }
    const cy = y + T * 0.05 - T * 1.45 * 0.9, Rr = T * 0.56 * 0.9, sp = mv ? t * (1.1 + 3 * k) + E.x : 0.6;
    lit(c, () => { glowA(c, x, cy, T * (0.4 + 0.5 * k), MSH, 0.35 + 0.4 * k); });
    c.strokeStyle = rgba(SILVH, 0.85); c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); c.ellipse(x, cy, Math.max(0.5, Rr * 0.62 * Math.abs(Math.cos(sp))), Rr * 0.62, 0, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(x, cy, Rr * 0.5, Math.max(0.5, Rr * 0.5 * Math.abs(Math.sin(sp * 0.7))), 0.3, 0, TAU); c.stroke();
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(x, cy, Math.max(1.5, T * 0.07), 0, TAU); c.fill();
    if (mv) { c.fillStyle = rgba(MSH, 1); for (let i = 0; i < 3; i++) { const a = sp * 1.3 + i * TAU / 3; twinkle(c, x + Math.cos(a) * Rr * 0.85, cy + Math.sin(a) * Rr * 0.85, T * 0.06, 0.6 + 0.3 * k); } } };
  XR.ends.fjet = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), st = dev.st || {}, side = sideOf(E, dev), mine = st.at === side, R = riding(X, dev), lo = lowFx();
    if (!pc(c, 'mrLotus', 0, x, y + T * 0.08, T, 'castle')) { fallback(c, x, y, T, TIDE); return; }
    const jy = y - T * 0.5, burst = mine && st.mode === 'fly' && R ? clamp(1 - (R.u || 0) * 2.2, 0, 1) : 0, ld = !mine ? clamp(st.land || 0, 0, 1) : 0, h = T * (0.4 + 2.6 * burst + 0.4 * ld) * (mv ? 0.92 + 0.08 * Math.sin(t * 9 + E.x) : 1), w = T * (0.22 + 0.25 * burst);
    const s = colSpr('120,214,236'), s2 = colSpr('235,252,255'); if (s) { c.globalAlpha = 0.9; c.drawImage(s.cv, x - w, jy - h, w * 2, h); if (s2) { c.globalAlpha = 0.8; c.drawImage(s2.cv, x - w * 0.45, jy - h * 0.92, w * 0.9, h * 0.92); } c.globalAlpha = 1; }
    lit(c, () => glowA(c, x, jy - h * 0.3, T * (0.5 + 0.6 * burst), TIDE, 0.2 + 0.35 * burst));
    if (mv) { c.fillStyle = 'rgba(235,252,255,.9)'; for (let i = 0; i < (lo ? 4 : 8); i++) { const f = (t * (0.9 + burst) + i / 8) % 1, sg = i % 2 ? 1 : -1, rr = T * (0.2 + 0.4 * burst) * f + T * 0.05; c.beginPath(); c.arc(x + sg * rr * (1 + i % 3 * 0.3), jy - h * (1 - (2 * f - 1) * (2 * f - 1)) * 0.9 - (1 - f) * 0, Math.max(1, T * 0.03), 0, TAU); c.fill(); } }
    if (mv) { c.strokeStyle = rgba(WHT, 0.4); c.lineWidth = Math.max(1, T * 0.02); const f = (t * 0.5 + E.x * 0.1) % 1; c.globalAlpha = 1 - f; c.beginPath(); c.ellipse(x, y - T * 0.17, T * (0.35 + 0.5 * f), T * (0.12 + 0.17 * f), 0, 0, TAU); c.stroke(); c.globalAlpha = 1; } };
  /* ---------- the double jumps in flight (XR.pl): their rings ---------- */
  const djRings = (c, X, R, T, t, mv, kind0, half) => { const lit0 = R.rings[R.k], col = kind0 === 's' ? MSH : kind0 === 'g' ? GOLDH : TIDE;   // v621 FR: ('g': the spring machine's gold rings, its third 'G')
    for (let i = 0; i < R.rings.length; i++) { const rg = R.rings[i], kind = kind0 === 'g' && rg.gold ? 'G' : kind0;
      if (rg.st === 1) { if (half === 1) continue; const a = clamp((t - rg.t) / 0.45, 0, 1); if (a >= 1) continue; const P = scr(X, { x: rg.x, y: rg.y, z: rg.z }), w = T * 2.0 * (1 + 1.2 * a); const rs = ringSpr(kind, 0, 1); if (rs) { c.globalAlpha = 1 - a; c.drawImage(rs.cv, P[0] - w / 2, P[1] - w * 0.21, w, w * 0.42); c.globalAlpha = 1; } lit(c, () => glowA(c, P[0], P[1], T * 1.6 * (1 + a), col, 0.5 * (1 - a)));
        if (mv) { c.fillStyle = kind === 's' ? rgba(MSH, 1) : kind0 === 'g' ? rgba(GOLDH, 1) : 'rgba(235,252,255,1)'; for (let j = 0; j < 8; j++) { const an = j / 8 * TAU, r = w * 0.5 * (0.9 + 0.4 * a); twinkle(c, P[0] + Math.cos(an) * r, P[1] + Math.sin(an) * r * 0.42 + a * T * 0.5 * (kind === 's' ? 0 : 1), T * 0.07, 1 - a); } }   // (motes / spray flung off it)
        continue; }
      const vis = rg.st === 3 ? 1 : rg.st === 0 || rg.st === 2 ? rg.show : 0; if (!(vis > 0.02)) continue; const zz = rg.st === 2 ? rg.z - (t - rg.t) * 2.5 : rg.z, P = scr(X, { x: rg.x, y: rg.y, z: zz }), lt = rg.open || rg.st === 3, w = T * 2.0 * (lt && mv ? 1 + 0.06 * Math.sin(t * 30) : 1), sp = ringSpr(kind, half, lt);
      if (sp) { c.globalAlpha = vis * (rg.st === 2 ? 0.45 : 1); c.drawImage(sp.cv, P[0] - w / 2, P[1] - w * 0.21, w, w * 0.42); c.globalAlpha = 1; }
      if (half === 2 && lt) lit(c, () => glowA(c, P[0], P[1], T * 1.6, col, 0.45 * vis));
      if (half === 2 && rg === lit0 && rg.open && R.me) { const gx = R.me[0], gy = R.me[1]; c.lineCap = 'round'; c.lineJoin = 'round'; for (let k = 0; k < 2; k++) { const f = mv ? (t * 2.5 + k / 2) % 1 : k / 2, xx = lerp(gx, P[0], 0.25 + 0.5 * f), yy = lerp(gy, P[1], 0.25 + 0.5 * f), s2 = T * 0.22; for (const [lw, a] of [[T * 0.1, 0.35], [T * 0.05, 0.95]]) { c.strokeStyle = rgba(WHT, a * (1 - f * 0.6)); c.lineWidth = Math.max(1, lw); c.beginPath(); c.moveTo(xx - s2, yy + s2 * 0.6); c.lineTo(xx, yy - s2 * 0.4); c.lineTo(xx + s2, yy + s2 * 0.6); c.stroke(); } } } } };   // (chevrons up toward the ring to jump through)
  const djTrail = (c, X, R, T, t, rgb) => { if (lowFx() || !R.tr || R.trN < 3 || !R.perf) return; c.fillStyle = rgba(rgb, 1); for (let j = 1; j < R.trN; j++) { const i = ((R.trI - 1 - j) % 16 + 16) % 16, k = 1 - j / R.trN, Q = scr(X, { x: R.tr[i * 3], y: R.tr[i * 3 + 1], z: R.tr[i * 3 + 2] + 0.45 }); twinkle(c, Q[0], Q[1], T * (0.08 + 0.12 * k), 0.7 * k); } };
  const djPl = kind => ({
    under(c, X, S, T, R, me, t, mv) { if (R.pl !== 'djump') return false; djRings(c, X, R, T, t, mv, kind, 1); djTrail(c, X, R, T, t, kind === 's' ? MSH : '200,250,255');
      if (kind === 'w' && me && R.ph === 'fly' && R.u < 0.3 && mv) { const P = scr(X, { x: R.p.x, y: R.p.y, z: 0 }), sx = X.sx(me.x), sy = X.sy(me.y) - (me.z || 0) * T, a = 1 - R.u / 0.3, s = colSpr('200,245,255'); if (s) { c.globalAlpha = 0.8 * a; c.drawImage(s.cv, P[0] - T * 0.3, sy, T * 0.6, Math.max(1, P[1] - sy - T * 0.45)); c.globalAlpha = 1; } void sx; }   // (the jet that threw it, still rising under it)
      return true; },
    over(c, X, S, T, R, me, t, mv) { if (R.pl !== 'djump') return false; R.me = me ? [X.sx(me.x), X.sy(me.y) - (me.z || 0) * T - petH(me) * T] : null; djRings(c, X, R, T, t, mv, kind, 2); return true; } });
  XR.pl.gring = djPl('s'); XR.pl.fjet = djPl('w');
  const djPfx = rgb => (c, X, dev, f, a, T) => { if (f.k !== 4 && !(f.k === 1 && f.big)) return false; const P = scr(X, { x: f.x, y: f.y, z: f.z }), e = 1 - (1 - a) * (1 - a), n = lowFx() ? 5 : 10; c.fillStyle = rgba(rgb, 1); for (let i = 0; i < n; i++) { const an = i / n * TAU + f.t0, r = T * (0.4 + 1.4 * e); twinkle(c, P[0] + Math.cos(an) * r, P[1] + Math.sin(an) * r * 0.6 + e * T * 0.3, T * 0.08, 1 - a); } return false; };
  XR.pfx.gring = djPfx(MSH); XR.pfx.fjet = djPfx('225,250,255'); XR.pfx.gbub = (c, X, dev, f, a, T) => { if (f.k !== 3) return false; const P = scr(X, { x: f.x, y: f.y, z: f.z }); c.fillStyle = rgba(MSH, 1); for (let i = 0; i < 5; i++) twinkle(c, P[0] + (i - 2) * T * 0.18, P[1] + T * (0.3 + 0.6 * a), T * 0.06, 1 - a); return true; };
  XR.pfx.lantfly = (c, X, dev, f, a, T) => { if (f.k !== 3) return false; const P = scr(X, { x: f.x, y: f.y, z: f.z }); for (let i = 0; i < 3; i++) puff(c, P[0] + (i - 1) * T * 0.25, P[1] + T * (0.2 + 0.5 * a), T * (0.15 + 0.2 * a), 0.4 * (1 - a), '255,220,170'); return true; };
  /* ---------- v621 FR: mspring, the moon spring machine (bjump: 20zzk3d "v621 FR") ---------- */
  // its coil: a brass helix of five turns, the far half of each turn darker (stretched to the gap it spans: it squashes as it winds)
  const coilSpr = () => mk('mcoil', 1, 1.2, g => { const n = 5, N = 120, cx = 0.5, rx = 0.4, ry = 0.1, y0 = 1.08, y1 = 0.12, pt = th => [cx + rx * Math.cos(th), y0 + (y1 - y0) * th / (n * TAU) + ry * Math.sin(th)];
    g.lineCap = 'round'; for (const pass of [0, 1]) { for (let i = 0; i < N; i++) { const a0 = i / N * n * TAU, a1 = (i + 1) / N * n * TAU, front = Math.sin((a0 + a1) / 2) > 0; if (front !== !!pass) continue; const p = pt(a0), q = pt(a1), lt = 0.5 + 0.5 * Math.cos((a0 + a1) / 2 + 0.9);
        g.strokeStyle = 'rgba(40,24,6,.9)'; g.lineWidth = 0.11; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
        g.strokeStyle = pass ? `rgb(${Math.round(150 + 100 * lt)},${Math.round(110 + 80 * lt)},${Math.round(40 + 50 * lt)})` : `rgb(${Math.round(90 + 40 * lt)},${Math.round(62 + 30 * lt)},${Math.round(22 + 14 * lt)})`; g.lineWidth = 0.075; g.stroke();
        if (pass && lt > 0.6) { g.strokeStyle = `rgba(255,246,214,${(lt - 0.6) * 1.6})`; g.lineWidth = 0.018; g.beginPath(); g.moveTo(p[0], p[1] - 0.012); g.lineTo(q[0], q[1] - 0.012); g.stroke(); } } } });
  // a gilt gear: ten teeth, a ring of lightening holes, a brass hub
  const gearSpr = () => mk('mgear', 1, 1, g => { const c = 0.5, n = 12, P = []; for (let i = 0; i < n * 4; i++) { const a = (i + 0.5) / (n * 4) * TAU, r = i % 4 === 1 || i % 4 === 2 ? 0.48 : 0.4; P.push([c + Math.cos(a) * r, c + Math.sin(a) * r]); }
    g.lineJoin = 'round'; const gr = g.createLinearGradient(0.1, 0.1, 0.9, 0.9); gr.addColorStop(0, '#FFF2BE'); gr.addColorStop(0.45, '#E2B455'); gr.addColorStop(1, '#8A5A18');
    poly(g, P); g.strokeStyle = 'rgba(40,24,6,.9)'; g.lineWidth = 0.05; g.stroke(); g.fillStyle = gr; g.fill();
    g.save(); g.beginPath(); g.arc(c, c, 0.3, 0, TAU); g.clip(); g.fillStyle = 'rgba(46,28,8,.9)'; g.fillRect(0, 0, 1, 1); g.restore();   // (the open web inside the rim)
    g.strokeStyle = gr; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.lineWidth = 0.075; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a) * 0.31, c + Math.sin(a) * 0.31); g.stroke(); }
    g.strokeStyle = 'rgba(255,248,220,.75)'; g.lineWidth = 0.025; g.beginPath(); g.arc(c, c, 0.36, Math.PI * 1.05, Math.PI * 1.6); g.stroke();
    g.fillStyle = '#6A4412'; g.beginPath(); g.arc(c, c, 0.11, 0, TAU); g.fill(); g.fillStyle = '#F4D27A'; g.beginPath(); g.arc(c - 0.02, c - 0.02, 0.07, 0, TAU); g.fill(); g.fillStyle = '#B8323C'; g.beginPath(); g.arc(c, c, 0.035, 0, TAU); g.fill(); });
  // a moonstone lamp's light (lit: warm gold, the next to light: white, unlit: a cool glint)
  const lampSpr = k => mk('mlamp' + k, 1, 1, g => { const C = k === 2 ? ['255,250,236', '255,226,150'] : k === 1 ? ['255,244,200', '255,196,90'] : ['214,226,255', '120,140,200'], gr = g.createRadialGradient(0.42, 0.4, 0, 0.5, 0.5, 0.5);
    gr.addColorStop(0, `rgba(${C[0]},1)`); gr.addColorStop(0.3, `rgba(${C[1]},${k ? 0.9 : 0.55})`); gr.addColorStop(1, `rgba(${C[1]},0)`); g.fillStyle = gr; g.fillRect(0, 0, 1, 1); });
  const SPV = { u: 1.0, CX: 1.04, CB: -0.08, Hd: 0.36, Hc: 0.48, Hp: 0.13, LH: [0.75, 1.3, 1.85], CH: 2.3 };   // (the machine's measures, tiles at scale 1: the columns' x and foot, the drum's, the coil's and the platen's heights, the lamps', the columns')
  XR.ends.mspring = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), st = dev.st || {}, side = sideOf(E, dev), mine = st.at === side, R = riding(X, dev), rd = R && R.from === side ? R : null, lo = lowFx(), V = SPV, u = V.u * T;
    const yB = y + (V.Hp + V.Hc + V.Hd) * u;   // (its feet: the platen's top sits at the end's own point, where the pet stands)
    if (!pc(c, 'mrSpBase', 0, x, yB, T, 'castle', { s: V.u })) { fallback(c, x, y, T, GOLD); return; }
    // (the platen's give: pressed down under the pet as it lands, springing up as it lets go, shooting up and ringing as it flings, a wobble on the far one as the pet lands)
    const sq = mine ? clamp(st.sq || 0, 0, 1.4) : 0, ld = !mine ? clamp(st.land || 0, 0, 1) : 0; let dip = 0, lvl = 0, win = false;
    if (rd && rd.ph === 'bnc') { dip = rd.c ? Math.max(0, -(rd.z || 0)) * T : -T * 0.06 * Math.min(1, sq); lvl = rd.combo || 0; win = !!rd.win; }
    else if (rd && (rd.ph === 'fly' || rd.ph === 'land')) { lvl = rd.bjC || 0; if (mv && rd.ph === 'fly') { const e = Math.exp(-rd.t * 6); dip = -T * 0.3 * e * Math.cos(rd.t * 24); } }
    if (ld > 0.01) dip += T * 0.14 * ld * (mv ? Math.cos((1 - ld) * 11) : 1);
    if (!rd && mv) dip += Math.sin(t * 2 + E.x) * T * 0.012;
    const y0 = y + dip, yP = yB - V.Hd * u, full = lvl >= 3, wk = clamp(lvl / 3, 0, 1);
    // (the gears at the columns' feet: idle a slow turn, whirring as it winds and as it flings)
    const now = t, gdt = clamp(now - (E.mgT == null ? now : E.mgT), 0, 0.1); E.mgT = now; const gv = mv ? 0.3 + 4 * Math.min(1, sq) + 1.2 * lvl + (rd && rd.ph === 'fly' ? 9 * Math.exp(-rd.t * 2.5) : 0) + 6 * ld : 0; E.mgA = ((E.mgA || 0) + gv * gdt) % TAU;
    const gs = gearSpr(); if (gs) for (const sx of [-1, 1]) { const gx = x + sx * V.CX * u, gy = yB + V.CB * u - 0.34 * u, gr = 0.42 * u; c.save(); c.translate(gx, gy); c.rotate(sx * E.mgA); c.drawImage(gs.cv, -gr / 2, -gr / 2, gr, gr); c.restore(); }
    // (the well's moonlight, brighter as the spring winds)
    lit(c, () => glowA(c, x, yP, u * (0.55 + 0.35 * wk), full ? GOLDH : '255,226,160', 0.14 + 0.3 * wk + 0.2 * Math.min(1, sq)));
    // (the coil, from the well to the platen's underside)
    const cs = coilSpr(), top = y0 + V.Hp * u, hC = Math.max(u * 0.08, yP - top); if (cs) c.drawImage(cs.cv, x - 0.42 * u, top - hC * 0.1, 0.84 * u, hC * 1.2);
    pc(c, 'mrSpTop', 0, x, top, T, 'castle', { s: V.u });
    if (win || full) lit(c, () => glowA(c, x, y0 - u * 0.02, u * (0.8 + (win && mv ? 0.15 * Math.sin(t * 30) : 0)), win ? WHT : GOLDH, win ? 0.32 : 0.22));
    // (the lamps up the columns: one lit for each good press in a row; the next to light glows white while a press is good)
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const lx = x + sx * V.CX * u, ly = yB + V.CB * u - V.LH[i] * u, on = i < lvl, nx = !on && i === lvl && win, k = on ? 1 : nx ? 2 : 0, pul = mv ? 0.85 + 0.15 * Math.sin(t * (nx ? 30 : 3) + i) : 1, ls = lampSpr(k);
      if (ls) { const r = u * (on ? 0.42 : nx ? 0.5 : 0.18) * pul; if (on || nx) lit(c, () => c.drawImage(ls.cv, lx - r, ly - r, r * 2, r * 2)); else c.drawImage(ls.cv, lx - r, ly - r, r * 2, r * 2); } }
    // (the crescent finials: aglow at a full wind; a glint now and then)
    const fy = yB + V.CB * u - (V.CH + 0.3) * u; if (full) lit(c, () => { for (const sx of [-1, 1]) glowA(c, x + sx * V.CX * u, fy, u * 0.6, GOLDH, 0.5 + (mv ? 0.15 * Math.sin(t * 8) : 0)); });
    else if (mv && !lo) { c.fillStyle = rgba(GOLDH, 1); const sx = Math.sin(t * 0.7 + E.x) > 0 ? 1 : -1; twinkle(c, x + sx * V.CX * u + u * 0.1, fy - u * 0.06, T * 0.08, 0.6 * Math.max(0, Math.sin(t * 2.3 + E.y))); }
    if (rd && rd.ph === 'fly' && mv && !lo && rd.t < 0.5) { c.fillStyle = rgba(GOLDH, 1); const e = rd.t / 0.5; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; twinkle(c, x + Math.cos(a) * u * (0.6 + 1.2 * e), y0 - u * 0.1 + Math.sin(a) * u * 0.3 * (0.6 + 1.2 * e) - e * u * 0.3, T * 0.09, 1 - e); } } };   // (gold sparks off the platen as it fires)
  XR.pl.mspring = {
    under(c, X, S, T, R, me, t, mv) { if (R.ph === 'bnc') return false; djRings(c, X, R, T, t, mv, 'g', 1); djTrail(c, X, R, T, t, GOLDH); return true; },   // (on the platen: the plain BOUNCE cue, its ring closing on the pad and the fling's path)
    over(c, X, S, T, R, me, t, mv) { if (R.ph === 'bnc') return false; R.me = me ? [X.sx(me.x), X.sy(me.y) - (me.z || 0) * T - petH(me) * T] : null; djRings(c, X, R, T, t, mv, 'g', 2); return true; } };
  const djPfxG = djPfx(GOLDH);
  XR.pfx.mspring = (c, X, dev, f, a, T) => { if (f.k === 1) { const P = scr(X, { x: f.x, y: f.y, z: 0 }), n = lowFx() ? 5 : 9, e = 1 - (1 - a) * (1 - a), big = f.big ? 1.5 : 1; c.fillStyle = rgba(GOLDH, 1); for (let i = 0; i < n; i++) { const an = i / n * TAU + f.t0 * 3; twinkle(c, P[0] + Math.cos(an) * T * (0.5 + 1.3 * e) * big, P[1] + Math.sin(an) * T * 0.35 * (0.5 + 1.3 * e) * big - e * T * 0.4, T * 0.08, 1 - a); } return false; } return djPfxG(c, X, dev, f, a, T); };
  /* ---------- the rides in flight (under the pet): the sled, the lift's column, the geode's shot ---------- */
  const moonUnder = (c, X, S, T, R, me, t, mv) => { const d = R.dev, g = d.g, lo = lowFx();
    if (R.play === 'surf') { const fromA = R.from === 'a', at = u => { const U = fromA ? u : 1 - u; return { x: lerp(d.a.x, d.b.x, U), y: lerp(d.a.y, d.b.y, U), z: lerp(d.a.z, d.b.z, U) }; };
      if (R.ph === 'zoom' && R.bub) for (const b of R.bub) { if (b.st || b.u < R.u) continue; const Pp = scr(X, at(b.u)), pr = clamp(1 - (b.u - R.u) / 0.3, 0, 1);
        if (g === 'ashsled') { const r = T * (0.34 + 0.16 * pr), by = Pp[1] - T * 0.32 - r * 0.4 - (mv ? Math.sin(t * 3 + b.u * 30) * T * 0.06 : 0); c.fillStyle = 'rgba(10,10,20,.25)'; c.beginPath(); c.ellipse(Pp[0], Pp[1] + T * 0.06, r * 0.9, r * 0.3, 0, 0, TAU); c.fill(); put(c, ashSpr(), Pp[0], by, r * 2, 0.5, 0.5); }   // (a bubble of ash in the beam)
        if (pr > 0.55) { c.strokeStyle = `rgba(255,250,235,${(0.5 + 0.5 * Math.sin(t * 18)).toFixed(3)})`; c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.ellipse(Pp[0], Pp[1], T * 0.45, T * 0.18, 0, 0, TAU); c.stroke(); } }   // (hop!)
      if (R.ph === 'enter' || R.ph === 'zoom' || R.ph === 'exit') { if (!me) return true; let rx, ry; if (R.ph === 'enter') { const Pp = scr(X, at(0)); rx = Pp[0]; ry = Pp[1]; } else if (R.ph === 'exit') { const Pp = scr(X, at(1)); rx = Pp[0]; ry = Pp[1]; } else { const hz = R.hop > 0 ? Math.sin(Math.PI * (1 - R.hop / 0.5)) : 0; rx = X.sx(me.x); ry = X.sy(me.y) - ((me.z || 0) - 0.85 * hz) * T; }
        const ang = (R.dir || 0) + (fromA ? Math.PI : 0), bx = Math.cos(ang), by = Math.sin(ang), fx = bx > 0 ? -1 : 1, zm = R.ph === 'zoom' && mv, tilt = mv ? Math.sin(t * 5) * 0.04 : 0;
        if (g === 'ashsled') { if (zm) for (let k = 0; k < (lo ? 3 : 6); k++) { const f = (t * 2.4 + k / 6) % 1; puff(c, rx + bx * T * (0.4 + 1.3 * f) + (hh(k, 2, 5) - 0.5) * T * 0.3, ry + T * 0.12 + by * T * 0.5 * f - Math.sin(Math.PI * f) * T * 0.3, T * (0.12 + 0.25 * f), 0.6 * (1 - f), ASH); }   // (a plume of ash thrown up behind)
          if (zm) lit(c, () => glowA(c, rx, ry + T * 0.1, T * 0.8, MS, 0.3)); pc(c, 'mrSled', 0, rx, ry + T * 0.16, T * 0.95, 'ash', { flip: fx > 0, rot: tilt }); return true; }
        return true; }
      return true; }
    if (R.play === 'geyser') { if (!(R.ph === 'rise' || (R.ph === 'fly' && R.u < 0.25)) || !R.p) return true; const px = X.sx(R.p.x), py = X.sy(R.p.y) - T * 0.28, top = R.ph === 'rise' ? (me.z || 0) : (R.H0 || 2) * (1 - R.u * 4), h = Math.max(0.2, top) * T, al = R.ph === 'rise' ? 1 : 1 - R.u * 4;
      const s = colSpr('127,200,255'); if (s) lit(c, () => { c.globalAlpha = 0.85 * al; c.drawImage(s.cv, px - T * 0.75, py - h, T * 1.5, h); c.globalAlpha = 1; glowA(c, px, py - h * 0.4, T * 1.2, MS, 0.35 * al); });
      if (mv) { const n = lo ? 9 : 18; for (let i = 0; i < n; i++) { const k = (t * 0.9 + i / n) % 1, a = i * 2.39 + t * 3, r = T * (0.32 + 0.22 * Math.sin(i)), x = px + Math.cos(a) * r, y = py - h * k + Math.sin(a) * r * 0.3; c.fillStyle = Math.sin(a) > 0 ? rgba(MSH, al) : rgba(VIOH, al * 0.8); twinkle(c, x, y, T * (0.05 + 0.04 * (i % 3)), al * (1 - k * 0.6)); } }   // (motes spiralling up the column)
      return true; }
    if (R.play === 'cannon') { if (R.ph !== 'fly' || !R.p || !R.q) return true; const pos = u => { u = clamp(u, 0, 1); return scr(X, { x: lerp(R.p.x, R.q.x, u), y: lerp(R.p.y, R.q.y, u), z: (R.H || 0) * 4 * u * (1 - u) + (R.H0 || 0) * (1 - u) }); }, u = R.u || 0, N = 10;
      c.lineCap = 'round'; lit(c, () => { for (let k = 0; k < N; k++) { const p = pos(u - k * 0.022), q = pos(u - (k + 1) * 0.022), f = 1 - k / N; c.strokeStyle = rgba(VIO, 0.3 * f); c.lineWidth = T * 0.42 * f; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); c.strokeStyle = rgba(VIOH, 0.55 * f * f); c.lineWidth = Math.max(1, T * 0.1 * f); c.stroke(); } });   // (a tail of violet light, thinning behind)
      if (mv) { c.fillStyle = rgba(VIOH, 1); for (let i = 0; i < (lo ? 4 : 8); i++) { const q = (t * 2 + i / 8) % 1, p = pos(u - q * 0.35); twinkle(c, p[0] + (hh(i, 1, 13) - 0.5) * T * 0.5, p[1] + (hh(i, 2, 13) - 0.5) * T * 0.4 + q * T * 0.3, T * 0.09, 1 - q); } }   // (crystal dust shed off it)
      const sx = X.sx(me.x), sy = X.sy(me.y) - (me.z || 0) * T + T * 0.06; lit(c, () => glowA(c, sx, sy, T * 0.9, VIO, 0.45)); c.save(); c.translate(sx, sy); c.rotate(t * 5 * mv); put(c, shardSpr(), 0, 0, T * 1.3, 0.5, 0.5); c.restore();
      return true; }
    return false; };
  const prevU = XR.under; XR.under = (c, X, S, T, R, me, t, mv) => { if (R && R.dev && MOON.has(R.dev.g)) { let r = false; try { r = moonUnder(c, X, S, T, R, me, t, mv); } catch (e) { r = false; } if (r) return true; } return prevU ? prevU(c, X, S, T, R, me, t, mv) : false; };

  /* ---------- the lights, on the GPU (called from the GL over pass) ---------- */
  const GC = { crbnc: ['#A9C8F0', 0.2], obzip: ['#A9C8F0', 1.2], ashsled: ['#E2EEFF', 1.1], geocan: ['#B9A6FF', 0.7], gbub: ['#A9C8F0', 1.4], gring: ['#E2EEFF', 1.3], cstep: ['#A9C8F0', 0.4], mlift: ['#7FC8FF', 0.3], mspring: ['#FFE08A', 0.5], lantfly: ['#FFC27A', 1.6], dome: ['#FFF0B8', 0.6], fjet: ['#7FD8E0', 0.6], minsw: ['#E8C46A', 1.4] };
  const prevG = XR.glow; XR.glow = (Q, X, S, T) => { let n = prevG ? (prevG(Q, X, S, T) || 0) : 0; if (!S || !S.devs || !Q || !Q.glow) return n; if (HAS_W && window.MOON_CROSS && window.MOON_CROSS.on()) return n; /* Rift 8 in HD: (413u lays its own light) */ const t = tT(X), lo = lowFx(), stl = still();
    for (const d of S.devs) { const gc = GC[d.g]; if (!gc) continue; const st = d.st || {};
      for (const E of [d.a, d.b]) { const sx = X.sx(E.x), sy = X.sy(E.y); if (!onScr(X, sx, sy, T * 3)) continue; const here = st.at === sideOf(E, d), ch = here ? clamp(st.charge || st.sq || 0, 0, 1) : 0, br = stl ? 1 : 0.85 + 0.15 * Math.sin(t * 2 + E.x), hz = d.pg === 'flap' ? (E.z || 0.9) : 0;
        Q.glow(sx, sy - T * (gc[1] + hz), T * (0.85 + 0.7 * ch), gc[0], (0.13 + 0.32 * ch) * br); n++;
        if (!lo && Q.star) { const k = stl ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.7 + E.x * 5); Q.star(sx + T * 0.25 * Math.sin(E.y), sy - T * (gc[1] + hz + 0.3), T * 0.09, 0.5 * k, '#EEF4FF'); n++; } }
      if (d.g === 'ashsled' && !lo) { for (let k = 1; k < 4; k++) { const p = scr(X, zoomPt(d, k / 4)); if (onScr(X, p[0], p[1], T * 3)) { Q.glow(p[0], p[1] - T * 0.1, T * 1.2, gc[0], 0.08); n++; } } } }
    const R = ride(S), me = X.me; if (R && R.dev && GC[R.dev.g] && me && (R.ph === 'fly' || R.ph === 'zoom' || R.ph === 'rise' || R.kind === 'zip')) { Q.glow(X.sx(me.x), X.sy(me.y) - ((me.z || 0) + 0.4) * T, T * 0.9, GC[R.dev.g][0], 0.18); n++; }
    return n; };

  /* ---------- warm the pieces with the stage (the rift's preload, chained after 20zi3's: MOON_PROPS.base is set by then) ---------- */
  const NEED = { mare: [['mrCrater', 0], ['mrSled', 0], ['mrBeam', 0], ['mrGeode', 0], ['mrGeode', 1], ['mrBarrel', 0], ['obelisk', 0], ['obelisk', 1]], shafts: [['mrGring', 0], ['mrCstone', 0], ['mrCstone', 1], ['mrCsEnd', 0], ['mrVent', 0]], innertide: [['mrSpBase', 0], ['mrSpTop', 0], ['mrBalloon', 0], ['mrDrum', 0], ['mrSilk', 0], ['mrLotus', 0], ['minaret', 0], ['minaret', 1]] };
  const PERCH = { shafts: 'mrPerch', innertide: 'mrLperch' };
  try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.moon; if (Rf && !Rf.__moonr) { Rf.__moonr = 1; const op = Rf.preload;
    Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) { a = []; } try { const F = P && P.F, S2 = P && P.S, b = F && F.biome, L = LL[b]; if (!L || !on() || (S2 && S2.kind === 'boss') || !A.base) return a;
        const jobs = [], PB = A.base; for (const [nm, v] of NEED[b] || []) jobs.push(() => { try { A.sprite(nm, v, PB, L); } catch (e) {} });
        if (PERCH[b]) for (const v of [4, 6]) jobs.push(() => { try { A.sprite(PERCH[b], v, PB, L); } catch (e) {} });
        return a.concat(jobs); } catch (e) { return a; } }; } } catch (e) {}
  const API = { MOON, mk, SPR, on, pc, landOf };
  if (HAS_W) window.MOON_RIDES = API;
  return API;
})();
