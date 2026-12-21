/* v621 CR: Rift 10's rides, the Sea of Fallen Colours (gshr = greyshore, the Grey Shore; prsm = prismreef, the Prism Reefs;
   hued = huedeep, the Deep of the Fallen Colour). Thirteen devices, each its own painted model in the rift's art language (the user,
   2026-12-21: "I want the transitional devices to be fun and interactive, like a ride where player can jump, fly, hop, or double
   jump higher ... the more interactive the better"): a world whose colours ran out of things and poured down into the sea, so the
   shore's rides are grey and take colour back as they are played well, the reefs' are glass that splits light into rainbows, and the
   deep's are the stellar sea's own creatures and the fallen colour (magenta and its sea-green twin) itself:
     the Grey Shore (grey glass sand, bleached coral, grey driftwood; colour only where it is won back):
       gbuoy   the grey buoy: a striped harbour buoy drained of colour, bobbing in a ring of pale water in a bleached-coral rim; each
               good bounce floods one stripe with its colour again (coral red, sun yellow, sea blue), the three pips over the pet in
               the stripes' colours; the colour drains out of it again slowly after (bounce)
       gull    the paper gull: a giant folded-paper gull asleep on a driftwood mooring post; the pet rides its back, every press a
               beat of its creased wings; the stars are grey feathers drifting in the air that take a colour as they are caught, and
               each caught feather paints a band of its colour along the gull's wing (flap)
       tide    the tide wave: a pale curling wave between two driftwood jetties, its lip breaking in foam along the route; the pet
               surfs it on a silvered driftwood board and hops the clumps of churning foam (surf)
       anchor  the anchor swing: an old anchor, grey iron with the last of its rust, barnacles and grey kelp, on a rusted chain
               slung from the iron davits of two little drained lighthouses; the pet rides its flukes (chain)
     the Prism Reefs (glass sand, glass coral, liquid light; every colour):
       prsmc   the prism cannon: a long glass prism barrel on a reef-stone pedestal ringed with glass coral; white light pours into
               it as it charges and it fires the pet out in a fan of rainbow (cannon)
       refr    the light rail: a beam of white light refracted into its six colours, carried over the shallows by glass prisms on
               crystal piers from a cut-gem emitter at each end; the pet slides it on a glass sled through rainbow rings (slide)
       coral   the coral chimes: heads of glass brain coral in every colour on glass stalks out of the shallows, each ringing a
               chime of light as it is stepped on (stones)
       lens    the great lens: a big glass lens in a pale gold ring on a fork stand, focusing a cone of light upward; the rings in
               the air are lenses to jump through (djump)
     the Deep of the Fallen Colour (indigo stone, starlight, the impossible colour):
       whale   the star whale: a ghostly whale of the stellar sea, indigo and full of stars, called by a great conch; it waits at
               the end, blowing a spout of stars, and swims the route with the pet on its back, who hops the drifts of star motes
               (surf)
       hjelly  the deep jelly: a glowing jellyfish of the fallen colour resting in a star-coral cup; the pet hangs from its arms
               and every press is a pulse of its bell; the stars are lost sparks of every colour (flap)
       fall    the colour fall: a basin of meteor glass where the lost colours fall UP in a column, droplets climbing; charged, it
               swells and throws the pet up in it (geyser)
       lure    the lure line: an anglerfish's lure, a bulb of sea-green light on its stalk, hung on a fine line of beads between two
               spires of star coral; it flares as the swing is pumped (chain)
       drop    the paint drop: a great drop of the fallen colour sitting in its own splash; it splats flat as the pet lands and springs
               back, flinging splashes of every colour that stay on the ground a while (bounce)
   The solid pieces are painted ONCE by the rift's own software shading (BELPROPS.kit + YUG_PROPS.kitx primitives + COL_PROPS.kitx's
   materials and each land's light: gry / ref / dep, the props' ink and contrast), so the rides are of one make with the props round
   them. Per frame only those pictures, pictures baked once in 2D (mk) and cheap strokes; no gradient made a frame. still()
   (reduceMotion): nothing bobs, beats or pulses; lowFx: fewer motes, sparks and foam. The lights also ride the GPU through XR.glow.
   Hooks into STORM_ISLES_GL's XR (ends, tracks, zip, cap, ring, a chained under / over / glow) as 20zzk3i..3k do, and the v619 plays'
   XR.pl / XR.pfx (20zzk3e "v619 PL"). Without the painter (window.__COLP = 0 or __BELP = 0) each piece falls back to a plain shape. */
const COL_RIDES = (() => {
  const G = typeof STORM_ISLES_GL !== 'undefined' ? STORM_ISLES_GL : null; if (!G || !G.XR || !G.kit) return null;
  const XR = G.XR, K0 = G.kit(), { scr, zoomPt, cablePt, ride, cur, tT, still, sideOf, otherEnd, glowA, petH, lowFx, onScr, TAU, clamp, lerp, hh } = K0;
  const HAS_W = typeof window !== 'undefined';
  const MV = () => (still() ? 0 : 1);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  XR.pl = XR.pl || {}; XR.pfx = XR.pfx || {}; XR.ring = XR.ring || {};

  /* ---------- pictures baked once in plain 2D (light, rings, tokens, foam): R px a tile ---------- */
  const SPR = new Map();
  const mk = (key, w, h, f) => { let s = SPR.get(key); if (s !== undefined) return s; s = null; try { if (typeof document !== 'undefined') { const R = 80, cv = document.createElement('canvas'); cv.width = Math.ceil(w * R); cv.height = Math.ceil(h * R); const g = cv.getContext('2d'); g.scale(R, R); f(g); s = { cv, w, h }; } } catch (e) { s = null; } SPR.set(key, s); return s; };
  const put = (c, s, x, y, T, ax, ay) => { if (s) c.drawImage(s.cv, x - ax * T, y - ay * T, s.w * T, s.h * T); };
  const putA = (c, s, x, y, T, ax, ay, a) => { if (!s || !(a > 0.004)) return; const ga = c.globalAlpha; c.globalAlpha = ga * Math.min(1, a); c.drawImage(s.cv, x - ax * T, y - ay * T, s.w * T, s.h * T); c.globalAlpha = ga; };
  const putWH = (c, s, x, y, w, h, a) => { if (!s || !(a > 0.004)) return; const ga = c.globalAlpha; c.globalAlpha = ga * Math.min(1, a); c.drawImage(s.cv, x - w / 2, y - h / 2, w, h); c.globalAlpha = ga; };
  const putR = (c, s, x, y, sc, ax, ay, a, fx, sy, al) => { if (!s || al != null && !(al > 0.004)) return; c.save(); c.translate(x, y); if (a) c.rotate(a); if ((fx || 1) !== 1 || (sy || 1) !== 1) c.scale(fx || 1, sy || 1); if (al != null) c.globalAlpha *= Math.min(1, al); c.drawImage(s.cv, -ax * sc, -ay * sc, s.w * sc, s.h * sc); c.restore(); };
  const lit = (c, f) => { c.globalCompositeOperation = 'lighter'; f(); c.globalCompositeOperation = 'source-over'; };
  const RGBA = new Map(), rgba = (rgb, a) => { const q = Math.round(clamp(a, 0, 1) * 40), k = rgb + q; let v = RGBA.get(k); if (!v) { v = `rgba(${rgb},${(q / 40).toFixed(3)})`; if (RGBA.size < 1200) RGBA.set(k, v); } return v; };   // (the alpha quantised to 1/40: one string a tint, none made a frame)
  const riding = (X, dev) => { const R = ride(cur(X)); return R && R.dev === dev ? R : null; };
  const st0 = (E, dev) => { const st = dev.st || {}, side = sideOf(E, dev), here = st.at === side; return { st, here, ch: here && (st.mode === 'brew' || st.mode === 'charge') ? clamp(st.charge || 0, 0, 1) : 0, fl: here && st.mode === 'fly' ? 1 : 0, ld: (st.land || 0) * (st.at !== side ? 1 : 0) }; };
  const twinkle = (c, x, y, r, a) => { if (a <= 0.02) return; c.globalAlpha = clamp(a, 0, 1); c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.2, y); c.lineTo(x, y + r); c.lineTo(x - r * 0.2, y); c.closePath(); c.fill(); c.beginPath(); c.moveTo(x - r, y); c.lineTo(x, y + r * 0.2); c.lineTo(x + r, y); c.lineTo(x, y - r * 0.2); c.closePath(); c.fill(); c.globalAlpha = 1; };
  const SP = [0, 0], sp = (X, x, y, z) => { SP[0] = X.sx(x); SP[1] = X.sy(y) - z * X.Tz(); return SP; };   // (a screen point into one array: no allocation)
  const ZP = { x: 0, y: 0, z: 0 }, zpt = (d, u) => { ZP.x = lerp(d.a.x, d.b.x, u); ZP.y = lerp(d.a.y, d.b.y, u); ZP.z = lerp(d.a.z || 0, d.b.z || 0, u) + 1.6 * u * (1 - u); return ZP; };   // (the zoom route's point, as 20zzk3d's zoomPt)
  const LP = { x: 0, y: 0, z: 0 }, lpt = (d, u) => { LP.x = lerp(d.a.x, d.b.x, u); LP.y = lerp(d.a.y, d.b.y, u); LP.z = lerp(d.a.z || 0, d.b.z || 0, u); return LP; };   // (the surf's straight line, as the ride's own)
  const uxOf = (X, E, dev, x) => { const O = otherEnd(E, dev); return Math.sign(X.sx(O.x) - x) || 1; };
  const flash = (dev, E) => { const st = dev.st || {}; return E === dev.a ? st.flashA || 0 : st.flashB || 0; };
  const soft = (rgb) => mk('cs' + rgb, 1, 1, g => { const gr = g.createRadialGradient(0.5, 0.5, 0.02, 0.5, 0.5, 0.5); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.4, `rgba(${rgb},.5)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, 1, 1); });
  const puff = (c, x, y, r, a, rgb) => { const s = soft(rgb); if (!s || a <= 0.02) return; const ga = c.globalAlpha; c.globalAlpha = ga * clamp(a, 0, 1); c.drawImage(s.cv, x - r, y - r, r * 2, r * 2); c.globalAlpha = ga; };

  /* ---------- the palette (Rift 10's COL, 20zo) ---------- */
  const HUE = ['255,92,122', '255,159,67', '255,227,122', '95,224,160', '79,184,255', '176,124,255'], HEX = ['#FF5C7A', '#FF9F43', '#FFE37A', '#5FE0A0', '#4FB8FF', '#B07CFF'];
  const UN = '224,76,255', UN2 = '76,255,216', UNH = '255,214,255', STAR = '244,240,255', GLS = '200,238,244', GLSH = '242,255,255', GRY = '200,202,212', GRYH = '238,240,246', FOAM = '244,248,252', WHT = '255,255,255', GOLD = '238,214,150', GOLDH = '255,244,206';
  const LOF = { gshr: 'gry', greyshore: 'gry', prsm: 'ref', prismreef: 'ref', hued: 'dep', huedeep: 'dep' };
  let LAST = 'gry';   // (the stones caps' hook gets no X: they take the land last drawn)
  const GLK = { gry: 0.55, ref: 0.7, dep: 1 }, gla = (c, x, y, r, rgb, a) => glowA(c, x, y, r, rgb, a * GLK[LAST]);   // (additive light is gentler on the pale shore and reefs: it would wash out to white)
  const landOf = X => { const S = X ? cur(X) : null, l = S && S.I ? LOF[S.I.land] : null; if (l) LAST = l; return LAST; };
  const CR = new Set(['gbuoy', 'gull', 'tide', 'anchor', 'prsmc', 'refr', 'coral', 'lens', 'whale', 'hjelly', 'fall', 'lure', 'drop']);

  /* ---------- the painter (the rift's own software shading: BELPROPS.kit, YUG_PROPS.kitx, COL_PROPS.kitx): each piece once a land ---------- */
  const PP = 80, PNT = new Map(), PST = { n: 0, ms: 0, fail: 0 };
  const PK = () => { try { if (!HAS_W || window.__COLP === 0 || window.__BELP === 0) return null; const B = window.BELPROPS, Y = window.YUG_PROPS, A = window.COL_PROPS; return B && B.kit && Y && Y.kitx && A && A.kitx && A.kitx.setKit ? { K: B.kit, X: Y.kitx, A: A.kitx } : null; } catch (e) { return null; } };
  /* paint(key, L, box [x0, y0, x1, y1] tiles about the feet, fn(K, S, X, A, L), o: { ink: false, punch }) -> { cv, ax, ay, P } or null */
  const paint = (key, L, box, fn, o) => { const k = key + '|' + L; let s = PNT.get(k); if (s !== undefined) return s; const Q = PK(); if (!Q || typeof document === 'undefined') return null;
    s = null; const t0 = now(); let S = null; o = o || {};
    try { Q.A.setKit(Q.K); S = Q.K.surface(box[0], box[1], box[2], box[3], o.P || PP); Q.A.lit(Q.K, L, () => { fn(Q.K, S, Q.X, Q.A, L); S.unlock(); }); if (o.ink !== false) Q.A.inkB(Q.K, S, Q.A.INK[L] || Q.A.INK.gry, o.ink || 0.4); Q.A.punch(S, o.punch == null ? 0.14 : o.punch);
      const cv = document.createElement('canvas'); cv.width = S.w; cv.height = S.h; cv.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = S.cv.height = 1; s = { cv, ax: S.ax, ay: S.ay, P: S.P }; }
    catch (e) { s = null; PST.fail++; if (S) S.cv.width = S.cv.height = 1; if (typeof console !== 'undefined' && HAS_W && window.__CRDBG) console.warn('COL_RIDES', key, e); }
    PST.n++; PST.ms += now() - t0; PNT.set(k, s); return s; };
  /* draw a painted piece with its feet at (x, y), sc screen px a painted tile; fx -1 mirrors it; rot about the feet; sy / sx squash */
  const pput = (c, s, x, y, sc, fx, rot, sy, sx) => { if (!s) return false; const f = sc / s.P, w = s.cv.width * f, h = s.cv.height * f;
    if ((fx || 1) === 1 && !rot && (sy || 1) === 1 && (sx || 1) === 1) { c.drawImage(s.cv, x - s.ax * f, y - s.ay * f, w, h); return true; }
    c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale((fx || 1) * (sx || 1), sy || 1); c.drawImage(s.cv, -s.ax * f, -s.ay * f, w, h); c.restore(); return true; };
  const pputA = (c, s, x, y, sc, a, fx, rot, sy, sx) => { if (!s || !(a > 0.004)) return false; const ga = c.globalAlpha; c.globalAlpha = ga * Math.min(1, a); const r = pput(c, s, x, y, sc, fx, rot, sy, sx); c.globalAlpha = ga; return r; };
  const plain = (c, x, y, T, rgb, top) => { c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(x, y + T * 0.05, T * 0.75, T * 0.27, 0, 0, TAU); c.fill(); c.fillStyle = top || '#8E9098'; c.beginPath(); c.ellipse(x, y - T * 0.06, T * 0.68, T * 0.24, 0, 0, TAU); c.fill(); c.strokeStyle = rgba(rgb, 0.9); c.lineWidth = Math.max(1.5, T * 0.05); c.stroke(); };
  const E3 = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
  const HF = HEX.map(E3), F_UN = E3('#E04CFF'), F_UN2 = E3('#4CFFD8'), F_GLS = [0.7, 0.92, 1.0], F_STAR = [0.95, 0.94, 1.0];

  /* ---------- shared baked 2D pieces ---------- */
  // a ring of light (whole), drawn squashed for a flat hoop; a dark band under its light so it reads on a pale land too
  const ringSpr = rgb => mk('cring' + rgb, 1, 1, g => { for (const [w, a, cc] of [[0.12, 0.12, rgb], [0.07, 0.38, '14,10,30'], [0.08, 0.22, rgb], [0.04, 0.95, rgb], [0.014, 0.95, WHT]]) { g.strokeStyle = `rgba(${cc},${a})`; g.lineWidth = w; g.beginPath(); g.arc(0.5, 0.5, 0.4, 0, TAU); g.stroke(); } });
  // a little spark of colour: a four-point star with a soft glow and a white heart
  const sparkSpr = (rgb, lt) => mk('cspk' + rgb + (lt ? 1 : 0), 1, 1, g => { let gr = g.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5); gr.addColorStop(0, `rgba(${rgb},${lt ? 0.8 : 0.5})`); gr.addColorStop(0.45, `rgba(${rgb},${lt ? 0.3 : 0.16})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, 1, 1);
    const st = (r0, r1) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4, r = i % 2 ? r1 : r0; g.lineTo(0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r); } g.closePath(); };
    g.lineJoin = 'round'; st(0.3, 0.09); g.strokeStyle = 'rgba(20,10,30,.55)'; g.lineWidth = 0.05; g.stroke(); g.fillStyle = `rgb(${rgb})`; g.fill(); st(0.15, 0.05); g.fillStyle = 'rgba(255,255,255,.95)'; g.fill(); });
  // a pip of the bounce's three presses: 0 waiting, 1 the press now, 2 a good one (filled), 3 a miss (dark)
  const pipSpr = (k, rgb) => mk('cpip' + k + rgb, 0.5, 0.5, g => { const cx = 0.25;
    g.fillStyle = 'rgba(14,10,24,.55)'; g.beginPath(); g.arc(cx, cx, 0.2, 0, TAU); g.fill();
    if (k === 2) { const gr = g.createRadialGradient(cx - 0.05, cx - 0.06, 0.01, cx, cx, 0.17); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.45, `rgb(${rgb})`); gr.addColorStop(1, `rgba(${rgb},.85)`); g.fillStyle = gr; g.beginPath(); g.arc(cx, cx, 0.16, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 0.025; g.stroke(); return; }
    g.strokeStyle = k === 3 ? 'rgba(90,86,104,.95)' : k === 1 ? '#FFFFFF' : `rgba(${rgb},.75)`; g.lineWidth = k === 1 ? 0.045 : 0.032; g.beginPath(); g.arc(cx, cx, 0.14, 0, TAU); g.stroke(); if (k === 3) { g.beginPath(); g.moveTo(cx - 0.08, cx - 0.08); g.lineTo(cx + 0.08, cx + 0.08); g.stroke(); } });
  // a column of light rising: bright at its foot, gone at its top; tinted
  const colSpr = rgb => mk('ccol' + rgb, 1, 1, g => { const gr = g.createLinearGradient(0, 1, 0, 0); gr.addColorStop(0, `rgba(${rgb},.85)`); gr.addColorStop(0.5, `rgba(${rgb},.4)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.moveTo(0.18, 1); g.lineTo(0.82, 1); g.lineTo(1, 0); g.lineTo(0, 0); g.closePath(); g.fill(); });
  // a chevron (the double jump's: up toward the ring)
  const chevSpr = rgb => mk('cchev' + rgb, 0.4, 0.25, g => { g.lineCap = 'round'; g.lineJoin = 'round'; for (const [w, a] of [[0.09, 0.3], [0.045, 0.95]]) { g.strokeStyle = `rgba(${rgb},${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(0.06, 0.2); g.lineTo(0.2, 0.06); g.lineTo(0.34, 0.2); g.stroke(); } });
  // a chain of links between two screen points, sagging by sag px; face-on and edge-on links in turn (dk, lt, hi: its iron)
  const chainLinks = (c, ax, ay, bx, by, sag, T, dk, lt, hi, sc) => { const L = Math.hypot(bx - ax, by - ay) || 1, z = sc || 1, m = Math.max(4, Math.min(48, Math.round(L / (T * 0.17 * z))));
    c.lineCap = 'round'; for (let i = 0; i < m; i++) { const u0 = i / m, u1 = (i + 1) / m, x0 = lerp(ax, bx, u0), y0 = lerp(ay, by, u0) + sag * 4 * u0 * (1 - u0), x1 = lerp(ax, bx, u1), y1 = lerp(ay, by, u1) + sag * 4 * u1 * (1 - u1), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, an = Math.atan2(y1 - y0, x1 - x0), ll = Math.hypot(x1 - x0, y1 - y0);
      if (i % 2) { c.strokeStyle = dk; c.lineWidth = Math.max(2, T * 0.07 * z); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = lt; c.lineWidth = Math.max(1, T * 0.03 * z); c.stroke(); }
      else { c.save(); c.translate(mx, my); c.rotate(an); c.strokeStyle = dk; c.lineWidth = Math.max(1.5, T * 0.05 * z); c.beginPath(); c.ellipse(0, 0, ll * 0.62, Math.max(1, T * 0.055 * z), 0, 0, TAU); c.stroke(); c.strokeStyle = lt; c.lineWidth = Math.max(1, T * 0.025 * z); c.stroke(); c.strokeStyle = hi; c.lineWidth = Math.max(0.8, T * 0.012 * z); c.beginPath(); c.ellipse(0, -T * 0.01 * z, ll * 0.5, Math.max(0.6, T * 0.03 * z), 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); c.restore(); } } };
  const zv = E => clamp(Math.round((E.z || 0.9) * 4), 2, 10);   // (a perch's height, quarter tiles)
  // the bounce's cue (under: the ring closing on the pad, white while a press is good, and where the fling will go; over: the three
  // pips over the pet, each its own colour when won): ring is a picture drawn squashed, cols the pips' three colours
  const bounceCue = { under(c, X, S, T, R, me, t, mv, ring, rgb, dy) { if (R.ph !== 'bnc') return false; const P = sp(X, R.p.x, R.p.y, 0), px = P[0], py = P[1] - T * (dy || 0.12), win = !!R.win, pul = win && mv ? 1 + 0.07 * Math.sin(t * 40) : 1, rx = T * (0.6 + 1.3 * clamp(R.bk || 0, 0, 1)) * pul;
      putWH(c, win ? ringSpr(WHT) : ring, px, py, rx * 2, rx * 0.84, win ? 1 : 0.75); putWH(c, ring, px, py, T * 1.2, T * 0.5, 0.45); if (win) lit(c, () => gla(c, px, py, T * 1.2, rgb, 0.5));
      const n = lowFx() ? 6 : 10, H = R.Hf || 4, a0 = 0.18 + 0.12 * (R.combo || 0); lit(c, () => { for (let i = 1; i < n; i++) { const u = i / n, Q = sp(X, lerp(R.p.x, R.q.x, u), lerp(R.p.y, R.q.y, u), H * 4 * u * (1 - u)); gla(c, Q[0], Q[1], T * 0.2, rgb, a0 * 1.6); } });   // (where the fling will go)
      return true; },
    over(c, X, S, T, R, me, t, mv, cols) { if (R.ph !== 'bnc' || !me) return false; const gx = X.sx(me.x), gy = X.sy(me.y) - (me.z || 0) * T, y = gy - (petH(me) + 0.5) * T;
      for (let j = 0; j < 3; j++) { const x = gx + (j - 1) * T * 0.5, ok = R.ok[j] && !R.miss[j], ms = R.miss[j] || (j < R.j && !R.ok[j]); putA(c, pipSpr(ok ? 2 : ms ? 3 : j === R.j ? 1 : 0, cols[j]), x, y, T * 1.2, 0.25, 0.25, 1); }
      return true; } };
  // the flier's stars (FLAP): tok(c, x, y, s, lit, i, got) one waiting; popTok the one just caught (i its index); the next one lit
  const flapStars = (c, X, R, T, t, mv, tok, popRGB) => { let nx = null; for (const s of R.stars) if (!s.st) { nx = s; break; }
    for (let i = 0; i < R.stars.length; i++) { const s = R.stars[i], P = sp(X, s.x, s.y, s.z), px = P[0], py = P[1];
      if (s.st === 1) { const a = clamp((t - s.t) / 0.5, 0, 1); if (a >= 1) continue; putWH(c, ringSpr(popRGB(i)), px, py, T * (0.6 + 1.8 * a), T * (0.6 + 1.8 * a), 1 - a); lit(c, () => gla(c, px, py, T * 1.4 * (1 + a), popRGB(i), 0.6 * (1 - a))); c.globalAlpha = 1 - a * a; tok(c, px, py - a * T * 0.6, T * (0.9 + 0.5 * a), true, i, true, t); c.globalAlpha = 1;
        if (mv && !lowFx()) { c.fillStyle = rgba(popRGB(i), 1); for (let j = 0; j < 6; j++) { const an = j / 6 * TAU + i, r = T * (0.3 + 1.1 * a); twinkle(c, px + Math.cos(an) * r, py + Math.sin(an) * r * 0.7 - a * T * 0.3, T * 0.08, 1 - a); } }
        continue; }
      if (s.st === 2) { const a = clamp((t - s.t) / 0.6, 0, 1); if (a >= 1) continue; c.globalAlpha = 0.45 * (1 - a); tok(c, px, py + a * T * 0.7, T * 0.6, false, i, false, t); c.globalAlpha = 1; continue; }
      const lt = s === nx, k = (lt ? 1.25 : 0.9) * (mv ? 1 + 0.06 * Math.sin(t * 5 + i * 1.7) : 1), bob = mv ? Math.sin(t * 1.8 + i) * T * 0.07 : 0;
      if (lt) lit(c, () => gla(c, px, py + bob, T * 1.1, popRGB(i), 0.5)); tok(c, px, py + bob, T * k, lt, i, false, t);
      if (lt && mv) { const f = (t * 1.6) % 1; putWH(c, ringSpr(WHT), px, py + bob, T * (0.7 + 0.7 * f), T * (0.7 + 0.7 * f), 0.7 * (1 - f)); } } };
  const UNDER = {}, OVER = {};   // (each ride's own layer under the pets while it is ridden, and over them: g -> fn(c, X, S, T, R, me, t, mv))
  // the surf's rider: where the board / the whale is on screen this frame (enter, zoom with its hop, exit)
  const surfAt = (X, R, T, me, d) => { const fromA = R.from === 'a'; let rx, ry; if (R.ph === 'enter' || R.ph === 'exit') { const Z = lpt(d, (R.ph === 'enter') === fromA ? 0 : 1), P = sp(X, Z.x, Z.y, Z.z); rx = P[0]; ry = P[1]; } else { const hz = R.hop > 0 ? Math.sin(Math.PI * (1 - R.hop / 0.5)) : 0; rx = X.sx(me.x); ry = X.sy(me.y) - ((me.z || 0) - 0.85 * hz) * T; }
    const ang = (R.dir || 0) + (fromA ? Math.PI : 0); return { rx, ry, bx: Math.cos(ang), by: Math.sin(ang), fx: Math.cos(ang) > 0 ? -1 : 1, hz: R.hop > 0 ? Math.sin(Math.PI * (1 - R.hop / 0.5)) : 0 }; };
  // the surf's hops (R.bub): draw(c, px, py, pr, b) for each still to come; a ring under it when it is time to hop
  const surfHops = (c, X, R, T, t, d, draw) => { if (R.ph !== 'zoom' || !R.bub) return; const fromA = R.from === 'a'; for (const b of R.bub) { if (b.st || b.u < R.u) continue; const Z = lpt(d, fromA ? b.u : 1 - b.u), P = sp(X, Z.x, Z.y, Z.z), px = P[0], py = P[1], pr = clamp(1 - (b.u - R.u) / 0.3, 0, 1);
      draw(c, px, py, pr, b); if (pr > 0.55) { c.strokeStyle = rgba(WHT, 0.5 + 0.5 * (MV() ? Math.sin(t * 18) : 1)); c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.ellipse(px, py, T * 0.5, T * 0.2, 0, 0, TAU); c.stroke(); } } };

  /* ======================= gbuoy: the grey buoy (the Grey Shore, bounce) ======================= */
  const WATER = (K, A, dx, dy, r, sd, tone) => { const M = K.M, rip = Math.sin(r * 22 + K.vn(dx * 3 + sd, dy * 3) * 4), k = (tone || 1) * (0.9 + 0.05 * rip); M.r = 0.6 * k; M.g = 0.64 * k; M.b = 0.71 * k; M.rg = 0.1; M.cc = 0.9; M.fr = 0.06; M.fg = 0.06; M.fb = 0.07; M.ao *= 0.72 + 0.28 * ss(1, 0.6, r); };
  /* the pool: a ring of bleached coral and grey stones round a disc of pale still water; v 0 its back half and the water, v 1 the front
     rim only (laid over the buoy's foot) */
  const poolSpr = (L, v) => paint('bpool' + v, L, [-1.35, -0.75, 1.35, 0.5], (K, S, X, A) => { const sd = 1101, cy = -0.08, R0 = 0.95;
    if (!v) { K.contact(S, 0, 0.06, 1.25, 0.42, 0.55); X.disc(K, S, 0, cy, R0 * 0.88, R0 * 0.88 * 0.34, (dx, dy, r) => WATER(K, A, dx, dy, r, sd, 1.02), { bv: 0.08, dome: -0.15 }); S.unlock(); }
    for (let i = 0; i < 16; i++) { const a = (i + 0.4) / 16 * TAU, front = Math.sin(a) > 0.05; if (front !== !!v) continue; const rr = R0 + 0.05 * hh(i, 3, 11), x = Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.34, r = 0.1 + 0.07 * hh(i, 5, 11), bone = i % 3 !== 1;
      K.contact(S, x, y + 0.03, r * 1.3, r * 0.42, 0.3); X.lump(K, S, x, y - r * 0.35, r * (bone ? 1.15 : 1.0), r * (bone ? 0.7 : 0.8), { amp: bone ? 0.3 : 0.18, fr: bone ? 4 : 2.6, sd: sd + i * 7, bump: bone ? 0.7 : 0.5, leaf: bone ? 14 : 8, mat: (dx, dy, ao, e, nz, wx, wy) => bone ? A.boneM(wx * 3, wy * 3, sd + i, 1.02) : A.rockM(wx * 3, wy * 3, sd + i, 1.1) }); }
    S.unlock(); if (!v) { const R = K.R1(sd); A.rubble(K, S, R, 3, 1.25, sd + 40, (u, vv, s2) => A.rockM(u, vv, s2, 0.95)); } });
  /* the buoy: a fat round mooring float of steel, its deck and its side banded in six wedges, three white and three stripes (v of them in
     their colours: coral red, sun yellow, sea blue; the rest drained grey), a rubbing band round its waist, a mooring ring on its front,
     a short lamp mast on its back edge (the pet lands in the middle of its deck); its feet the waterline */
  const BCOL = [HF[0], HF[2], HF[4]], BH = 0.4;
  const wedge = a => { const q = Math.floor(((a + 0.3) % TAU + TAU) % TAU / (TAU / 6)); return q % 2 ? -1 : q >> 1; };   // (-1 a white wedge; 0..2 a stripe)
  const buoySpr = (L, v) => paint('buoy' + v, L, [-0.85, -1.5, 0.85, 0.3], (K, S, X, A) => { const sd = 1121;
    const prof = h => { const u = h / BH; return u < 0.45 ? 0.5 + 0.13 * Math.sin(u / 0.45 * Math.PI / 2) : 0.63 - 0.05 * Math.pow((u - 0.45) / 0.55, 2) - (u > 0.86 ? 0.06 * Math.pow((u - 0.86) / 0.14, 2) : 0); };
    const steel = (u, h, tone) => { const M = K.M, s1 = K.vn(u * 3 + sd, h * 14), st = K.vn(u * 11, h * 2 + sd), k = tone * (0.9 + 0.12 * s1); M.r = 0.8 * k; M.g = 0.8 * k; M.b = 0.83 * k; M.rg = 0.42; M.cc = 0.25; if (st > 0.72) { const q = (st - 0.72) * 1.6; M.r *= 1 - q * 0.45; M.g *= 1 - q * 0.5; M.b *= 1 - q * 0.52; } };   // (grime streaks run down it)
    const paintW = (a, u, h, tone) => { const j = wedge(a); if (j < 0) { steel(u, h, 1.12 * tone); return; } if (j < v) { const c = BCOL[j], M = K.M; steel(u, h, 1); M.r = c[0] * 0.95 * (M.r / 0.84); M.g = c[1] * 0.95 * (M.g / 0.84); M.b = c[2] * 0.95 * (M.b / 0.87); M.rg = 0.36; M.cc = 0.5; M.er = c[0] * 0.06; M.eg = c[1] * 0.06; M.eb = c[2] * 0.06; } else steel(u, h, 0.62 * tone); };
    K.rev(S, 0, 0, prof, 0, BH, { bump: 0.04, mat: (u, h, ao, ins, phi) => { if (Math.abs(h - BH * 0.45) < 0.035) { const M = K.M; M.r = 0.16; M.g = 0.16; M.b = 0.18; M.rg = 0.8; return; } paintW(phi, u, h, h < 0.05 ? 0.7 : 1); }, top: true,
      capMat: (x, z, ao, ins, phi, xx, ey) => { const e = ey || 0, a = Math.atan2(-e, x), r = Math.hypot(x / 0.52, e); paintW(a, x * 3, e * 3, 1.08); const M = K.M; if (r > 0.9) M.ao *= 0.72; if (r < 0.13) { steel(x, e, 0.7); if (r > 0.1) M.ao *= 0.6; } } }); S.unlock();   // (its rubbing band; a hatch at the deck's middle)
    { const P = []; for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + i / 16 * TAU; P.push([0.06 + Math.cos(a) * 0.06, -0.12 + Math.sin(a) * 0.07]); } K.tube(S, P, 0.016, 0.016, (t, s2) => steel(t * 3, s2, 0.7)); S.unlock(); }   // (a mooring ring on its front)
    const mx = 0.12, my = -BH - 0.12; K.tube(S, [[mx, my + 0.02], [mx, my - 0.5]], 0.03, 0.025, (t, s2) => steel(t * 4, s2, 0.9)); S.unlock();
    for (const s of [-1, 1]) { K.tube(S, [[mx + s * 0.1, my + 0.03], [mx, my - 0.32]], 0.016, 0.014, (t, s2) => steel(t * 3, s2, s < 0 ? 0.7 : 0.95)); } S.unlock();
    K.rev(S, mx, my - 0.5, h => 0.075, 0, 0.13, { mat: (u, h) => { const M = K.M, mul = Math.abs(((u * 13) % 1 + 1) % 1 - 0.5) < 0.09; A.glassM([0.82, 0.84, 0.88], 0.2, u * 3, h * 3, sd, v >= 3 ? 0.35 : 0.04); if (mul) steel(u, h, 0.6); else if (v >= 3) { M.er += 0.55; M.eg += 0.46; M.eb += 0.22; } } }); S.unlock();
    K.rev(S, mx, my - 0.63, h => 0.1 * (1 - h / 0.1) + 0.01, 0, 0.1, { mat: (u, h) => steel(u * 4, h * 4, 0.85) }); S.unlock();
    K.ball(S, mx, my - 0.76, 0.025, 0.025, () => steel(0, 0, 1)); S.unlock(); });
  /* the buoy's water ring: a band of foam (the bounce cue's ring) */
  const foamRing = () => mk('cfoamr', 1, 1, g => { g.strokeStyle = 'rgba(40,44,60,.35)'; g.lineWidth = 0.08; g.beginPath(); g.arc(0.5, 0.5, 0.4, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(230,236,246,.9)'; g.lineWidth = 0.05; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.95)'; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + hh(i, 1, 3) * 0.2, r = 0.4 + (hh(i, 2, 3) - 0.5) * 0.04; g.beginPath(); g.arc(0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r, 0.012 + 0.016 * hh(i, 4, 3), 0, TAU); g.fill(); } });
  /* the colour each buoy holds (0..3 stripes): it floods in with each good press, and drains out again a while after */
  const buoyLev = (X, dev, E) => { const t = tT(X), dt = clamp(t - (E.__ct == null ? t : E.__ct), 0, 0.1), R = riding(X, dev), side = sideOf(E, dev), st = dev.st || {}; E.__ct = t; let tg = -1;
    if (R && R.pl === 'bounce') { if (st.at === side) { let n = 0; for (let j = 0; j < 3; j++) if (R.ok && R.ok[j] && !(R.miss && R.miss[j])) n++; tg = n; } else if (R.perf && (R.ph === 'land' || R.ph === 'fly' && R.u > 0.85)) tg = 3; }
    const L0 = E.__ck || 0, rm = still(); if (tg >= 0) { if (tg > L0) E.__ck = rm ? tg : Math.min(tg, L0 + dt * 4); E.__hold = t + 3.5; }
    else if (t > (E.__hold || 0)) E.__ck = rm ? 0 : Math.max(0, L0 - dt * 0.3);
    return E.__ck || 0; };
  XR.ends.gbuoy = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), st = dev.st || {}, side = sideOf(E, dev), mine = st.at === side, sq = mine ? clamp(st.sq || 0, 0, 1.4) : 0, ld = !mine ? clamp(st.land || 0, 0, 1) : 0, k = Math.max(sq, ld * 0.8), lev = buoyLev(X, dev, E);
    const wy = y - T * 0.08, wa = mv ? 0.5 + 0.5 * Math.sin(t * 1.3 + E.x) : 0.5;
    if (!pput(c, poolSpr(L, 0), x, y, T)) { plain(c, x, y, T, GRY, '#A9AEB8'); }
    lit(c, () => gla(c, x, wy, T * 0.9, GRYH, 0.1 + 0.12 * lev / 3 + 0.2 * k));
    c.lineWidth = Math.max(1, T * 0.025); for (let i = 0; i < 2; i++) { const f = mv ? (t * 0.35 + i / 2 + E.x * 0.1) % 1 : 0.4 + i * 0.3; c.strokeStyle = rgba(FOAM, 0.55 * (1 - f)); c.beginPath(); c.ellipse(x, wy, T * (0.45 + 0.35 * f), T * (0.15 + 0.12 * f), 0, 0, TAU); c.stroke(); }   // (the buoy's own ripples)
    if (k > 0.05) { c.strokeStyle = rgba(WHT, 0.7 * k); c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); c.ellipse(x, wy, T * (0.5 + 0.3 * (1 - k)), T * (0.17 + 0.1 * (1 - k)), 0, 0, TAU); c.stroke(); }
    const dip = T * 0.24 * clamp(k, 0, 1.2), bob = mv ? Math.sin(t * 1.7 + E.x) * T * 0.035 : 0, tilt = mv ? Math.sin(t * 1.1 + E.y) * 0.05 * (1 - clamp(k, 0, 1)) : 0, sy = 1 - 0.12 * clamp(k, 0, 1.2), sx = 1 + 0.06 * clamp(k, 0, 1.2), by = wy + dip + bob;
    c.save(); c.beginPath(); c.rect(x - T * 2, y - T * 4, T * 4, wy - (y - T * 4)); c.ellipse(x, wy, T * 0.64, T * 0.22, 0, 0, TAU); c.clip();   // (what sinks under the waterline is hidden)
    const l0 = Math.floor(lev), fr = lev - l0; if (!pput(c, buoySpr(L, l0), x, by, T, 1, tilt, sy, sx)) { c.fillStyle = '#B8BAC4'; c.fillRect(x - T * 0.4, by - T * 0.8, T * 0.8, T * 0.8); } if (fr > 0.02 && l0 < 3) pputA(c, buoySpr(L, l0 + 1), x, by, T, fr, 1, tilt, sy, sx);
    c.restore();
    c.strokeStyle = rgba(FOAM, 0.85); c.lineWidth = Math.max(1, T * 0.035); c.beginPath(); c.ellipse(x, wy + dip * 0.3, T * 0.6, T * 0.2, 0, 0.1, Math.PI - 0.1); c.stroke();   // (the foam where it meets the water)
    pput(c, poolSpr(L, 1), x, y, T);
    if (lev > 2.5) { const a = (lev - 2.5) * 2, ly = by - T * 1.08 * sy; lit(c, () => gla(c, x, ly, T * (0.7 + (mv ? 0.15 * Math.sin(t * 4) : 0)), GOLDH, 0.6 * a)); }   // (its lamp lit, all three stripes back)
    else if (mv) { c.fillStyle = rgba(GRYH, 1); twinkle(c, x + T * 0.3, wy - T * 0.02, T * 0.06, 0.3 * wa); } };
  const BUOYC = [HUE[0], HUE[2], HUE[4]];
  XR.pl.gbuoy = { under(c, X, S, T, R, me, t, mv) { return bounceCue.under(c, X, S, T, R, me, t, mv, foamRing(), GRYH, 0.08); }, over(c, X, S, T, R, me, t, mv) { return bounceCue.over(c, X, S, T, R, me, t, mv, BUOYC); } };
  XR.pfx.gbuoy = (c, X, dev, f, a, T) => { const P = sp(X, f.x, f.y, f.z), px = P[0], py = P[1] - T * 0.1, e = 1 - (1 - a) * (1 - a), big = f.big ? 1.5 : 1, lo = lowFx();
    if (f.k === 1) { putWH(c, foamRing(), px, py, T * (1 + 2.4 * e) * big, T * (0.42 + 1.0 * e) * big, 1 - a); const n = lo ? 6 : 12;   // (a splash: a ring of foam, droplets thrown up and out, of every colour on a moon jump)
      for (let i = 0; i < n; i++) { const an = i / n * TAU + f.t0 * 3, r = T * (0.4 + 1.1 * e) * big, hz = Math.sin(Math.PI * Math.min(1, a * 1.3)) * T * (0.5 + 0.4 * hh(i, 3, 7)) * big; c.fillStyle = f.big ? rgba(HUE[i % 6], 1 - a) : rgba(FOAM, 0.9 * (1 - a)); c.beginPath(); c.arc(px + Math.cos(an) * r, py + Math.sin(an) * r * 0.36 - hz, Math.max(1, T * 0.045 * (1 - a * 0.5)), 0, TAU); c.fill(); }
      return true; }
    return false; };

  /* ======================= gull: the paper gull (the Grey Shore, flap) ======================= */
  /* its mooring post: grey driftwood to its height (v quarter tiles), a coil of pale rope near its top, an iron ring, barnacles, a strand
     of grey kelp, stones and shells at its foot */
  const gpostSpr = (L, v) => paint('gpost' + v, L, [-0.8, -(v / 4 + 0.4), 0.8, 0.45], (K, S, X, A) => { const sd = 1201 + v, H = v / 4, R = K.R1(sd);
    K.contact(S, 0, 0.05, 0.7, 0.24, 0.55);
    X.lump(K, S, 0, -0.08, 0.5, 0.18, { amp: 0.22, fr: 3, sd, bump: 0.55, leaf: 8, flat: 0.5, mat: (dx, dy, ao, e, nz, wx, wy) => A.rockM(wx * 2.4, wy * 2.4, sd, 1.05) }); S.unlock();
    K.rev(S, 0, -0.1, h => 0.17 - 0.025 * h / H + 0.012 * Math.sin(h * 7), 0, H - 0.08, { bump: 0.25, mat: (u, h) => { A.woodM(h * 2.2, u * 3.2, sd, 1.12); if (h < 0.3) { const M = K.M; M.r *= 0.82; M.g *= 0.84; M.b *= 0.86; } }, top: true, capMat: (x, z, ao, ins, phi, xx, ey) => { const r = Math.hypot(x / 0.15, ey || 0), M = K.M; A.woodM(r * 4, x, sd + 5, 1.2); if (((r * 4.5) % 1) < 0.14) M.ao *= 0.75; } }); S.unlock();
    for (let i = 0; i < 3; i++) { const P = [], y0 = -0.1 - (H - 0.42) + i * 0.075; for (let j = 0; j <= 16; j++) { const a = j / 16 * Math.PI; P.push([Math.cos(a) * 0.205, y0 + Math.sin(a) * 0.205 * 0.34]); } K.tube(S, P, 0.04, 0.04, (t, s2) => { A.woodM(t * 9, s2, sd + 9 + i, 1.45); const M = K.M, tw = ((t * 24 + s2 * 0.8) % 1 + 1) % 1; if (tw < 0.25) M.ao *= 0.78; M.r *= 1.04; M.g *= 1.02; }); S.unlock(); }   // (the rope's coil)
    const iy = -0.1 - (H * 0.5); { const P = []; for (let j = 0; j <= 18; j++) { const a = -Math.PI / 2 + j / 18 * TAU; P.push([0.09 + Math.cos(a) * 0.075, iy + 0.1 + Math.sin(a) * 0.09]); } K.tube(S, P, 0.017, 0.017, (t, s2) => { K.iron(t * 3, s2, 1, sd); const M = K.M, avg = (M.r + M.g + M.b) / 3; M.r = lerp(M.r, avg, 0.55); M.g = lerp(M.g, avg, 0.55); M.b = lerp(M.b, avg, 0.5); }); S.unlock(); }
    for (let i = 0; i < 7; i++) { const x = (R() - 0.5) * 0.3, y = -0.12 - R() * 0.25; K.ball(S, x, y, 0.028 + R() * 0.02, 0.022 + R() * 0.015, (dx, dy) => A.boneM(dx * 3 + i, dy * 3, sd + i, 1.15)); } S.unlock();
    K.tube(S, [[-0.13, -0.1 - H * 0.62], [-0.2, -0.1 - H * 0.42], [-0.17, -0.1 - H * 0.2], [-0.23, -0.06]], 0.022, 0.012, (t, s2) => { const M = K.M; M.r = 0.3; M.g = 0.32; M.b = 0.32; M.rg = 0.5; M.cc = 0.4; }); S.unlock();   // (a strand of grey kelp)
    A.rubble(K, S, R, 4, 0.6, sd + 30, (u, vv, s2, i) => i % 2 ? A.boneM(u, vv, s2, 1.05) : A.rockM(u, vv, s2, 1)); });
  /* the paper gull (2D: flat-folded facets of drained paper, creases, ink): its points in tiles, facing +x, (0, 0) the seat on its back */
  const GP = { beak: [0.95, -0.12], crown: [0.62, -0.32], jaw: [0.58, -0.05], nape: [0.36, -0.16], chest: [0.44, 0.14], seat: [0.0, -0.05], mid: [0.02, 0.09], belly: [0.04, 0.24], tailR: [-0.48, 0.02], tailA: [-1.0, -0.18], tailM: [-0.86, -0.02], tailB: [-0.92, 0.13] };
  const GFAC = [[['beak', 'crown', 'nape'], 0.95], [['beak', 'nape', 'jaw'], 0.8], [['jaw', 'nape', 'chest'], 0.68], [['nape', 'seat', 'tailR', 'mid'], 0.9], [['nape', 'mid', 'tailR', 'belly', 'chest'], 0.64], [['tailR', 'tailA', 'tailM'], 0.86], [['tailR', 'tailM', 'tailB'], 0.6]];
  // (an ink outline that keeps its sharp points: the shape filled dark, nudged round its edge, under the paper)
  const inkFill = (g, P, w) => { g.fillStyle = 'rgba(22,22,32,.9)'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, ox = Math.cos(a) * w, oy = Math.sin(a) * w; g.beginPath(); P.forEach((p, j) => j ? g.lineTo(p[0] + ox, p[1] + oy) : g.moveTo(p[0] + ox, p[1] + oy)); g.closePath(); g.fill(); } };
  const paper = (g, pts, k, lw) => { g.miterLimit = 1.5; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); const v = Math.round(150 + 100 * k), w = Math.round(v * 0.985); g.fillStyle = `rgb(${v},${v},${Math.min(255, v + 6)})`; g.fill(); g.strokeStyle = `rgba(${w - 60},${w - 60},${w - 50},.5)`; g.lineWidth = lw || 0.008; g.lineJoin = 'round'; g.stroke(); };
  const gullBody = (g, ox, oy, folded) => { g.save(); g.translate(ox, oy); g.lineJoin = 'round'; g.miterLimit = 1.5;
    inkFill(g, ['beak', 'crown', 'nape', 'seat', 'tailR', 'tailA', 'tailM', 'tailB', 'tailR', 'belly', 'chest', 'jaw'].map(k => GP[k]), 0.024);   // (the ink round it)
    for (const [ks, k] of GFAC) paper(g, ks.map(n => GP[n]), k);
    g.fillStyle = 'rgba(178,172,150,1)'; g.beginPath(); g.moveTo(0.95, -0.12); g.lineTo(0.76, -0.17); g.lineTo(0.75, -0.08); g.closePath(); g.fill();   // (its beak, a faded straw)
    g.fillStyle = '#1C1A26'; g.beginPath(); g.arc(0.63, -0.19, 0.03, 0, TAU); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(0.64, -0.2, 0.01, 0, TAU); g.fill();
    if (folded) { const W = [[0.32, -0.13], [-0.78, -0.22], [-0.3, 0.06]]; inkFill(g, W, 0.02); paper(g, [W[0], W[1], [-0.24, -0.06]], 0.98); paper(g, [W[0], [-0.24, -0.06], W[1], W[2]], 0.76); }
    g.strokeStyle = 'rgba(90,90,104,.35)'; g.lineWidth = 0.008; for (let i = 0; i < 26; i++) { const x = -0.8 + hh(i, 1, 9) * 1.6, y = -0.2 + hh(i, 2, 9) * 0.38; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.03, y + 0.01); g.stroke(); }   // (the paper's fibre)
    g.restore(); };
  const gullSpr = folded => mk('cgull' + (folded ? 1 : 0), 2.1, 0.8, g => gullBody(g, 1.05, 0.42, folded));   // (its seat at (1.05, 0.42))
  // a wing (its root along the body at (0, 0), reaching up to its tip): two facets and a crease; tone k (the far one darker)
  const WG = { rf: [0.2, 0.02], rb: [-0.26, 0.02], lead: [0.16, -0.58], tip: [-0.4, -1.08], trail: [-0.32, -0.36] };
  const wingSpr = far => mk('cgwing' + (far ? 1 : 0), 0.8, 1.2, g => { g.save(); g.translate(0.45, 1.12); g.lineJoin = 'round'; g.miterLimit = 1.5; const k = far ? 0.72 : 1;
    inkFill(g, ['rf', 'lead', 'tip', 'trail', 'rb'].map(n => WG[n]), 0.024);
    paper(g, [WG.rf, WG.lead, WG.tip], 0.98 * k); paper(g, [WG.rf, WG.tip, WG.trail, WG.rb], 0.74 * k);
    g.strokeStyle = 'rgba(80,80,96,.5)'; g.lineWidth = 0.012; g.beginPath(); g.moveTo(WG.rf[0], WG.rf[1]); g.lineTo(WG.tip[0], WG.tip[1]); g.stroke(); g.restore(); });
  const WGA = [0.45, 1.12];   // (the wing picture's root)
  // the band of colour a caught feather paints along a wing's trailing edge (j its place, rgb its colour), drawn in the wing's own frame
  const wingBands = (c, n, cols, sc) => { for (let j = 0; j < n; j++) { const u0 = 0.12 + j * 0.17, u1 = u0 + 0.14, p0 = [lerp(WG.rb[0], WG.tip[0], u0), lerp(WG.rb[1], WG.tip[1], u0)], p1 = [lerp(WG.rb[0], WG.tip[0], u1), lerp(WG.rb[1], WG.tip[1], u1)], q0 = [lerp(WG.trail[0], WG.tip[0], u0 * 0.6) * 0.2 + p0[0] * 0.8, p0[1] + 0.06], q1 = [p1[0] * 0.8 + WG.trail[0] * 0.2, p1[1] + 0.06];
      c.fillStyle = cols(j); c.beginPath(); c.moveTo(p0[0] * sc, p0[1] * sc); c.lineTo(p1[0] * sc, p1[1] * sc); c.lineTo(q1[0] * sc + 0.08 * sc, q1[1] * sc); c.lineTo(q0[0] * sc + 0.08 * sc, q0[1] * sc); c.closePath(); c.fill(); } };
  // a feather drifting (the paper gull's stars): grey, or (h >= 0) its colour come back; a quill curving, vanes notched
  const featherSpr = h => mk('cfth' + h, 0.5, 1, g => { const col = h >= 0 ? HUE[h] : '196,198,208', dk = h >= 0 ? '40,20,40' : '70,72,86';
    if (h >= 0) { const gr = g.createRadialGradient(0.25, 0.5, 0, 0.25, 0.5, 0.45); gr.addColorStop(0, `rgba(${col},.45)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(0, 0, 0.5, 1); }
    g.save(); g.translate(0.25, 0.5); g.rotate(0.2); const vane = s => { g.beginPath(); g.moveTo(0, 0.38); g.quadraticCurveTo(s * 0.2, 0.15, s * 0.14, -0.22); g.quadraticCurveTo(s * 0.06, -0.4, 0, -0.42); g.lineTo(0, 0.38); g.closePath(); };
    for (const s of [-1, 1]) { vane(s); g.fillStyle = `rgb(${col})`; g.fill(); g.strokeStyle = `rgba(${dk},.8)`; g.lineWidth = 0.02; g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.35)'; vane(-1); g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.008; for (let i = 0; i < 8; i++) { const y = -0.3 + i * 0.08; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, y + 0.05); g.lineTo(s * 0.12 * (1 - Math.abs(y) * 0.8), y - 0.04); g.stroke(); } }
    g.strokeStyle = `rgba(${dk},.9)`; g.lineWidth = 0.035; g.beginPath(); g.moveTo(0, 0.48); g.lineTo(0, -0.42); g.stroke(); g.strokeStyle = 'rgba(250,250,255,.9)'; g.lineWidth = 0.014; g.stroke();
    g.fillStyle = `rgba(${dk},.5)`; for (const [y, s] of [[0.05, 1], [-0.12, -1]]) { g.beginPath(); g.moveTo(0, y); g.lineTo(s * 0.17, y - 0.02); g.lineTo(0, y + 0.03); g.fill(); } g.restore(); });   // (two notches in its vanes)
  /* the gull in the air (dirX its heading, b its wing beat phase, fp a flap's push, n feathers caught): far wing, body, near wing */
  const gullFly = (c, x, y, T, dir, b, fp, n, tilt, a) => { const e = Math.sin(b), sF = (0.55 + 0.45 * e) * (1 + 0.15 * fp), sN = lerp(-0.68, 0.42, (e + 1) / 2) * (1 + 0.1 * fp), sc = T * 1.65;
    c.save(); c.translate(x, y); c.scale(dir, 1); if (tilt) c.rotate(tilt); if (a != null) c.globalAlpha *= a; const ws = wingSpr(true), wn = wingSpr(false), bs = gullSpr(false), cols = j => rgba(HUE[j % 6], 0.95);
    if (ws) { c.save(); c.translate(-0.06 * sc, -0.07 * sc); c.scale(1, sF); c.drawImage(ws.cv, -WGA[0] * sc, -WGA[1] * sc, ws.w * sc, ws.h * sc); if (n) wingBands(c, Math.min(5, n), cols, sc); c.restore(); }
    if (bs) c.drawImage(bs.cv, -1.05 * sc, -0.42 * sc, bs.w * sc, bs.h * sc);
    if (wn) { c.save(); c.translate(0.02 * sc, -0.02 * sc); c.scale(1, sN); c.drawImage(wn.cv, -WGA[0] * sc, -WGA[1] * sc, wn.w * sc, wn.h * sc); if (n) wingBands(c, Math.min(5, n), cols, sc); c.restore(); }
    c.restore(); };
  XR.ends.gull = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), R = riding(X, dev), side = sideOf(E, dev), away = R && R.from === side && R.ph !== 'exit', fl = flash(dev, E), v = zv(E), H = v / 4, top = y - (H + 0.02) * T, ux = uxOf(X, E, dev, x);
    if (!pput(c, gpostSpr(L, v), x, y + T * 0.04, T)) plain(c, x, y, T, GRY);
    if (fl > 0.02) lit(c, () => gla(c, x, top, T * (0.6 + 0.6 * fl), GRYH, 0.5 * fl));
    if (!away) { const bob = mv ? Math.sin(t * 1.2 + E.x) * T * 0.015 : 0, s = gullSpr(true), sc = T * 1.4; if (s) { c.save(); c.translate(x - ux * T * 0.05, top + bob); c.scale(ux, 1); c.drawImage(s.cv, -1.05 * sc, -0.42 * sc - sc * 0.08, s.w * sc, s.h * sc); c.restore(); } }
    else if (mv) { c.fillStyle = rgba(GRYH, 1); for (let i = 0; i < 3; i++) { const f = (t * 0.7 + i / 3) % 1; twinkle(c, x + Math.sin(i * 2 + t) * T * 0.3, top - f * T * 0.8, T * 0.05, (1 - f) * 0.6); } } };
  const fthTok = (c, x, y, s, lt, i, got, t) => { const sw = MV() ? Math.sin(t * 1.6 + i * 2.1) * 0.35 : 0.2; putR(c, featherSpr(got ? i % 6 : -1), x, y, s * 0.95, 0.25, 0.5, sw, 1, 1, lt && !got ? 1 : got ? null : 0.85); if (lt && !got) lit(c, () => gla(c, x, y, s * 0.9, GRYH, 0.35)); };
  XR.pl.gull = {
    under(c, X, S, T, R, me, t, mv) { if (!me || !(R.ph === 'zoom' || R.ph === 'enter' || R.ph === 'exit')) return false; const gx = X.sx(me.x), gy = X.sy(me.y) - (me.z || 0) * T, dir = R.dirX || 1, fp = R.fp || 0, b = mv ? (R.wp != null ? R.wp : t * 6) : 1.2, tilt = mv ? clamp(-(R.vh || 0) * 0.035, -0.18, 0.18) : 0;
      c.fillStyle = 'rgba(20,20,30,.16)'; c.beginPath(); c.ellipse(gx, X.sy(me.y) + T * 0.1, T * 0.9, T * 0.25, 0, 0, TAU); c.fill();   // (its shadow far below)
      gullFly(c, gx, gy + T * 0.14, T, dir, b, fp, R.got || 0, tilt);
      if (fp > 0.05 && mv && !lowFx()) { for (let i = 0; i < 3; i++) puff(c, gx - dir * T * (0.4 + 0.3 * i), gy + T * (0.3 + 0.25 * (1 - fp)), T * (0.18 + 0.12 * (1 - fp)), 0.35 * fp, '230,232,240'); }   // (a gust off its wings)
      return true; },
    over(c, X, S, T, R, me, t, mv) { if (R.stars) flapStars(c, X, R, T, t, mv, fthTok, i => HUE[i % 6]); return true; },
    token(c, x, y, T, k, lt, t, i) { fthTok(c, x, y, T * k, lt, i || 0, false, t || 0); return true; } };
  XR.pfx.gull = (c, X, dev, f, a, T) => { if (f.k !== 3) return false; const P = sp(X, f.x, f.y, f.z); for (let i = 0; i < 3; i++) puff(c, P[0] + (i - 1) * T * 0.3, P[1] + T * (0.25 + 0.5 * a), T * (0.15 + 0.25 * a), 0.4 * (1 - a), '228,230,238'); return true; };

  /* ======================= tide: the tide wave (the Grey Shore, surf) ======================= */
  /* its jetty: grey driftwood planks on two pilings, a mooring post with a coil of rope and a grey lantern on a crook (faces +x) */
  const jettySpr = L => paint('tjetty', L, [-1.25, -1.85, 1.25, 0.45], (K, S, X, A) => { const sd = 1301, R = K.R1(sd);
    K.contact(S, 0, 0.06, 1.15, 0.38, 0.55);
    for (const x of [0.62, -0.12]) { K.rev(S, x, 0.06, h => 0.07, 0, 0.3, { mat: (u, h) => { A.woodM(h * 3, u * 4, sd + x * 9, 0.85); if (h < 0.1) K.M.ao *= 0.7; } }); S.unlock(); }
    for (let i = 0; i < 4; i++) { const y = 0.06 - i * 0.075, dx = (hh(i, 1, 5) - 0.5) * 0.12; K.rbox(S, 0.18 + dx, y, 0.72, 0.035, 0.25, 0.32, 0.012, (f, u, vv) => { A.woodM(u * 2.2 + i * 3, vv * 6, sd + i, f === 't' ? 1.22 : 0.85); if (f === 't' && Math.abs(Math.abs(u - 0.18) - 0.55) < 0.025) K.M.ao *= 0.55; }); S.unlock(); }   // (its planks, a nail head row)
    K.rev(S, -0.62, -0.18, h => 0.11 - 0.012 * h, 0, 1.32, { bump: 0.25, mat: (u, h) => A.woodM(h * 2, u * 3, sd + 7, 1.1), top: true, capMat: (x) => A.woodM(x * 6, 0, sd + 8, 1.25) }); S.unlock();
    for (let i = 0; i < 2; i++) { const P = [], y0 = -0.18 - 0.78 + i * 0.07; for (let j = 0; j <= 14; j++) { const a = j / 14 * Math.PI; P.push([-0.62 + Math.cos(a) * 0.14, y0 + Math.sin(a) * 0.14 * 0.34]); } K.tube(S, P, 0.035, 0.035, (t, s2) => { A.woodM(t * 8, s2, sd + 11 + i, 1.4); if (((t * 20) % 1) < 0.25) K.M.ao *= 0.8; }); S.unlock(); }
    K.tube(S, [[-0.62, -1.42], [-0.6, -1.56], [-0.42, -1.6], [-0.3, -1.52]], 0.028, 0.022, (t, s2) => K.iron(t * 3, s2, 1, sd)); S.unlock();   // (the crook)
    K.rbox(S, -0.3, -1.12, 0.07, 0.07, 0, 0.22, 0.015, (f, u, vv) => { const fr = Math.abs(u) > 0.05 || vv < 0.03 || vv > 0.19; if (fr) K.iron(u * 3, vv * 3, 1, sd + 3); else A.glassM([0.86, 0.86, 0.9], 0.2, u * 4, vv * 4, sd, 0.05); }); S.unlock();   // (its grey lantern, unlit)
    K.rev(S, -0.3, -1.33, h => 0.08 * (1 - h / 0.08), 0, 0.08, { mat: (u, h) => K.iron(u * 3, h * 3, 1, sd + 4) }); S.unlock();
    A.rubble(K, S, R, 3, 1.1, sd + 30, (u, vv, s2, i) => i % 2 ? A.boneM(u, vv, s2, 1.05) : A.rockM(u, vv, s2, 1)); });
  /* the board: a long silvered driftwood board, a faded stripe of grey-blue down it, a little fin (faces +x; its feet its middle) */
  const boardSpr = L => paint('tboard', L, [-1.0, -0.42, 1.05, 0.24], (K, S, X, A) => { const sd = 1321;
    K.contact(S, 0, 0.04, 0.9, 0.14, 0.4);
    X.lump(K, S, 0.02, -0.1, 0.92, 0.16, { amp: 0.02, fr: 2, sd, bump: 0.08, leaf: 6, flat: 0.7, mat: (dx, dy, ao, e, nz, wx, wy) => { const along = wx; A.woodM(along * 1.6, dy * 2.5, sd, 1.25 - 0.4 * e); const M = K.M; if (Math.abs(dy + 0.1) < 0.14 && e < 0.85) { M.r = lerp(M.r, 0.52, 0.5); M.g = lerp(M.g, 0.6, 0.5); M.b = lerp(M.b, 0.68, 0.5); } if (Math.abs(dy + 0.1) < 0.025) M.ao *= 0.8; if (dx > 0.82) M.ao *= 0.9; } }); S.unlock();
    X.plate(K, S, [[-0.62, -0.04], [-0.5, 0.12], [-0.4, -0.02]], [0.1, 1, 0.1], 0.02, (px, py) => A.woodM(px * 6, py * 6, sd + 3, 0.9)); S.unlock(); });
  // a clump of churning foam (the tide's hops)
  const foamSpr = () => mk('cfoam', 1, 0.7, g => { const R = (i, k) => hh(i, k, 17);
    for (let i = 0; i < 11; i++) { const x = 0.2 + R(i, 1) * 0.6, y = 0.32 + R(i, 2) * 0.22, r = 0.08 + R(i, 3) * 0.1, gr = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.6, '#E4E8F0'); gr.addColorStop(1, '#A8AEBC'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(40,44,60,.4)'; g.lineWidth = 0.02; for (let i = 0; i < 11; i++) { const x = 0.2 + R(i, 1) * 0.6, y = 0.32 + R(i, 2) * 0.22, r = 0.08 + R(i, 3) * 0.1; g.beginPath(); g.arc(x, y, r, Math.PI * 0.1, Math.PI * 0.9); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(0.15 + R(i, 5) * 0.7, 0.14 + R(i, 6) * 0.2, 0.015 + R(i, 7) * 0.02, 0, TAU); g.fill(); } });
  /* the tide's water: a ribbon of pale sea from jetty to jetty, swells rolling along it (the way it is ridden), foam at its edges; while it
     is ridden a great wave curls up behind the pet and carries it (UNDER.tide) */
  const TQ = [[], [], [], []];   // (the ribbon's screen points, reused a frame: its two edges, its inner band's two edges)
  const tideW = u => 0.62 * Math.pow(Math.max(0.05, Math.sin(u * Math.PI)), 0.35);
  const tideFrame = d => { const dx = d.b.x - d.a.x, dy = d.b.y - d.a.y, L = Math.hypot(dx, dy) || 1; return { rx: dx / L, ry: dy / L, nx: -dy / L, ny: dx / L, L }; };
  const tpath = (c, A, B) => { c.beginPath(); for (let i = 0; i < A.length; i++) i ? c.lineTo(A[i][0], A[i][1]) : c.moveTo(A[i][0], A[i][1]); if (B) for (let i = B.length - 1; i >= 0; i--) c.lineTo(B[i][0], B[i][1]); };
  XR.tracks.tide = (c, X, d, T, t, mv) => { const n = Math.max(12, Math.round(d.len * 2.5)), lo = lowFx(), F = tideFrame(d), z = d.a.z || 0.12, R = ride(cur(X)), rd = R && R.dev === d, dir = rd && R.from === 'b' ? -1 : 1;
    for (const A of TQ) A.length = n + 1;
    for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(d.a.x, d.b.x, u), y = lerp(d.a.y, d.b.y, u), w = tideW(u), wb = mv ? Math.sin(u * 17 - t * 1.6) * 0.04 : 0;
      const q = (A, o) => { A[i] = A[i] || [0, 0]; A[i][0] = X.sx(x + F.nx * o); A[i][1] = X.sy(y + F.ny * o) - z * T; }; q(TQ[0], -w - wb); q(TQ[1], w + wb); q(TQ[2], -w * 0.55); q(TQ[3], w * 0.55); }
    c.lineCap = 'round'; c.lineJoin = 'round';
    tpath(c, TQ[0], TQ[1]); c.fillStyle = 'rgba(14,16,28,.16)'; c.save(); c.translate(0, T * 0.4); c.fill(); c.restore();   // (its shadow on the sea below)
    tpath(c, TQ[0], TQ[1]); c.fillStyle = 'rgba(170,180,198,.95)'; c.fill();
    for (let k = 0; k < 3; k++) { c.beginPath(); for (let i = 0; i <= n; i++) { const g = 0.25 + k * 0.25, w = mv ? Math.sin(i * 0.9 - t * 1.8 * (rd ? 2 : 1) * dir + k * 2.1) * T * 0.05 : 0, xx = lerp(TQ[0][i][0], TQ[1][i][0], g), yy = lerp(TQ[0][i][1], TQ[1][i][1], g) + w; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.strokeStyle = rgba(k === 1 ? '206,214,226' : '146,156,176', 0.5); c.lineWidth = Math.max(1, T * 0.05); c.stroke(); }   // (the run of the water along it)
    for (const A of [TQ[0], TQ[1]]) { tpath(c, A); c.strokeStyle = rgba(FOAM, 0.6); c.lineWidth = Math.max(1.5, T * 0.05); c.stroke(); c.fillStyle = rgba(FOAM, 0.9); for (let i = 1; i < n; i++) { const r = Math.max(1, T * (0.035 + 0.035 * hh(i, A === TQ[0] ? 1 : 2, 7)) * (mv ? 0.8 + 0.2 * Math.sin(t * 3 + i) : 1)); c.beginPath(); c.arc(A[i][0], A[i][1], r, 0, TAU); c.fill(); } }   // (foam scalloped along its edges)
    const sw = 1.25, m = Math.max(3, Math.floor(d.len / sw)), off = mv ? ((t * (rd ? 0.9 : 0.35)) / sw) % 1 : 0.4;   // (swells rolling along it, each a crest of foam bowed forward)
    for (let k = 0; k < m; k++) { let f = (k + off) / m; if (dir < 0) f = 1 - f; if (f <= 0.03 || f >= 0.97) continue; const x = lerp(d.a.x, d.b.x, f), y = lerp(d.a.y, d.b.y, f), w = tideW(f) * 0.95, al = Math.min(1, Math.sin(f * Math.PI) * 1.6);
      for (let sg = 0; sg < 3; sg++) { const v0 = -0.9 + sg * 0.62 + (hh(k, sg, 11) - 0.5) * 0.2, v1 = v0 + 0.36 + 0.14 * hh(k, sg + 4, 11);   // (each swell a broken line of foam, not a ring across)
        for (const [o, col, lw] of [[-0.12, rgba('96,106,126', 0.3 * al), 0.1], [0, rgba(WHT, 0.9 * al), 0.07]]) { c.beginPath(); for (let q = 0; q <= 4; q++) { const v = lerp(v0, v1, q / 4), b = (0.22 * (1 - v * v) + o) * dir, px = X.sx(x + F.nx * v * w + F.rx * b), py = X.sy(y + F.ny * v * w + F.ry * b) - (z + 0.12 * (1 - v * v)) * T; q ? c.lineTo(px, py) : c.moveTo(px, py); } c.strokeStyle = col; c.lineWidth = Math.max(1.2, T * lw); c.stroke(); } } }
    c.fillStyle = rgba(WHT, 0.85); const m2 = Math.max(8, Math.round(d.len * (lo ? 1.5 : 3)));   // (flecks of foam drifting on it)
    for (let k = 0; k < m2; k++) { const f = ((k / m2) + (mv ? t * 0.05 * dir : 0) + 2) % 1, i = Math.min(n, Math.round(f * n)), sd = hh(k, 3, 5) < 0.5 ? 0 : 1, p = TQ[sd][i], q2 = TQ[sd + 2][i], g = 0.2 + 0.6 * hh(k, 4, 5), r = Math.max(1, T * (0.025 + 0.03 * hh(k, 2, 5))); c.globalAlpha = 0.8 * Math.sin(Math.PI * f); c.beginPath(); c.arc(lerp(p[0], q2[0], g), lerp(p[1], q2[1], g), r, 0, TAU); c.fill(); } c.globalAlpha = 1;
    if (mv && !lo) { for (let k = 0; k < 4; k++) { const f = (hh(k, 9, 3) + t * 0.03) % 1, i = Math.min(n, Math.round(f * n)), p = TQ[2][i], q2 = TQ[3][i], g = hh(k, 6, 3), tw = 0.5 + 0.5 * Math.sin(t * 3 + k * 2); c.fillStyle = rgba(HUE[k * 2 % 6], 1); twinkle(c, lerp(p[0], q2[0], g), lerp(p[1], q2[1], g), T * 0.05, 0.6 * tw * Math.sin(Math.PI * f)); } } };   // (a lost colour glinting as it sinks)
  // the great wave behind the rider: its back face, the crest, the lip curling over toward it, foam falling off the lip
  const CW = [[], [], [], []];
  const curlWave = (c, X, T, t, mv, d, x, y, z, dir, k) => { const F = tideFrame(d), rx = F.rx * dir, ry = F.ry * dir, n = 8, lo = lowFx();
    for (const A of CW) A.length = n + 1;
    for (let i = 0; i <= n; i++) { const v = i / n * 2 - 1, w = 1.15 * Math.sqrt(1 - v * v * 0.9), hg = 1.3 * k * (0.5 + 0.5 * Math.sqrt(1 - v * v)), bx = x + F.nx * v * w, by = y + F.ny * v * w, q = (A, o, zz) => { A[i] = A[i] || [0, 0]; A[i][0] = X.sx(bx + rx * o); A[i][1] = X.sy(by + ry * o) - (z + zz) * T; };
      q(CW[0], -1.15, 0); q(CW[1], -0.45, 1.05 * hg); q(CW[2], -0.08, 0.82 * hg); q(CW[3], 0.04, 0.45 * hg); }
    if (k < 0.45) { tpath(c, CW[0]); c.strokeStyle = rgba(WHT, 0.9); c.lineWidth = Math.max(2, T * 0.12); c.stroke(); c.fillStyle = rgba(FOAM, 0.95); for (let i = 0; i <= n; i++) { const p = CW[0][i]; c.beginPath(); c.arc(p[0], p[1] - T * 0.05, Math.max(1.5, T * (0.07 + 0.05 * hh(i, 3, 9))), 0, TAU); c.fill(); } return; }   // (seen from behind it is a roller of foam)
    tpath(c, CW[0], CW[1]); c.fillStyle = 'rgba(112,124,146,.95)'; c.fill();   // (its back, standing up)
    tpath(c, CW[1], CW[2]); c.fillStyle = 'rgba(222,228,238,1)'; c.fill(); tpath(c, CW[2], CW[3]); c.fillStyle = 'rgba(236,242,250,.85)'; c.fill();   // (the lip pitching over)
    tpath(c, CW[1]); c.strokeStyle = rgba(WHT, 1); c.lineWidth = Math.max(1.5, T * 0.07); c.stroke(); tpath(c, CW[3]); c.strokeStyle = rgba(WHT, 0.95); c.lineWidth = Math.max(2, T * 0.1); c.stroke();
    c.fillStyle = rgba(WHT, 0.9); const m = lo ? 4 : 9; for (let j = 0; j < m; j++) { const f = mv ? (t * 1.8 + j / m) % 1 : j / m, i = Math.round(hh(j, 1, 7) * n), p = CW[3][i]; c.globalAlpha = 1 - f; c.beginPath(); c.arc(p[0] + (hh(j, 2, 7) - 0.5) * T * 0.2, p[1] + f * T * 0.45, Math.max(1, T * 0.04 * (1 - f * 0.5)), 0, TAU); c.fill(); } c.globalAlpha = 1; };
  XR.ends.tide = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), R = riding(X, dev), side = sideOf(E, dev), away = R && R.from === side, ux = uxOf(X, E, dev, x);
    if (!pput(c, jettySpr(L), x - ux * T * 0.35, y + T * 0.02, T * 0.9, ux)) plain(c, x, y, T, GRY);
    if (!away) { const b = mv ? Math.sin(t * 1.5 + E.x) * T * 0.03 : 0; pput(c, boardSpr(L), x + ux * T * 0.35, y + T * 0.02 + b, T * 0.82, ux, mv ? Math.sin(t * 1.2 + E.y) * 0.03 : 0); }
    if (mv) { c.strokeStyle = rgba(FOAM, 0.5); c.lineWidth = Math.max(1, T * 0.025); const f = (t * 0.4 + E.x * 0.13) % 1; c.globalAlpha = 1 - f; c.beginPath(); c.ellipse(x + ux * T * 0.35, y + T * 0.04, T * (0.6 + 0.5 * f), T * (0.14 + 0.1 * f), 0, 0, TAU); c.stroke(); c.globalAlpha = 1; } };

  /* ======================= anchor: the anchor swing (the Grey Shore, chain) ======================= */
  const drained = (K, k) => { const M = K.M, a = (M.r + M.g + M.b) / 3; M.r = lerp(M.r, a, k); M.g = lerp(M.g, a, k); M.b = lerp(M.b, a, k * 0.9); };
  /* a little drained lighthouse (v: its hook's height, quarter tiles): a stone foot, a tapering tower banded pale and faded red, a door,
     a gallery and rail, a lamp room of grey glass (lit: lt 1), a cone cap; an iron davit reaching out (+x) to the hook */
  const lhSpr = (L, v, lt) => paint('apost' + v + (lt ? 'l' : ''), L, [-0.75, -(v / 4 + 0.75), 0.95, 0.45], (K, S, X, A) => { const sd = 1401 + v, H = v / 4, Ht = H - 0.38, R = K.R1(sd);
    K.contact(S, 0, 0.05, 0.75, 0.26, 0.6);
    X.lump(K, S, 0, -0.1, 0.55, 0.2, { amp: 0.2, fr: 3, sd, bump: 0.6, leaf: 6, flat: 0.5, mat: (dx, dy, ao, e, nz, wx, wy) => A.rockM(wx * 2, wy * 2, sd, 1.0) }); S.unlock();
    K.rev(S, 0, -0.08, h => lerp(0.33, 0.19, h / Ht), 0, Ht, { bump: 0.1, mat: (u, h) => { A.rockM(u * 2, h * 1.4, sd + 1, 1.15); const M = K.M, b = Math.floor(h / Ht * 5); M.r = lerp(M.r, 0.86, 0.6); M.g = lerp(M.g, 0.86, 0.6); M.b = lerp(M.b, 0.9, 0.6); if (b % 2) { M.r *= 0.74; M.g *= 0.62; M.b *= 0.62; drained(K, 0.55); }
        if (Math.abs(u) < 0.07 && h < 0.34) { M.r = 0.18; M.g = 0.18; M.b = 0.22; M.ao *= 0.7; if (h > 0.3) K.iron(u, h, 1, sd); } if (Math.abs(u) < 0.045 && Math.abs(h - Ht * 0.62) < 0.07) { M.r = 0.3; M.g = 0.32; M.b = 0.36; M.cc = 0.6; } } }); S.unlock();   // (a door at its foot, a window up it)
    K.rev(S, 0, -0.08, h => 0.3, Ht, Ht + 0.05, { mat: (u, h) => A.rockM(u * 3, h * 3, sd + 2, 1.2), top: true, capMat: (x) => A.rockM(x * 4, 0, sd + 3, 1.3) }); S.unlock();
    K.rev(S, 0, -0.08, h => 0.14, Ht + 0.05, Ht + 0.32, { mat: (u, h) => { const mul = Math.abs(((u * 9) % 1 + 1) % 1 - 0.5) < 0.1; if (mul) { K.iron(u, h, 1, sd); drained(K, 0.6); } else { A.glassM([0.85, 0.86, 0.9], 0.2, u * 3, h * 3, sd, 0.05); if (lt) { const M = K.M; M.er += 0.9; M.eg += 0.72; M.eb += 0.32; } } } }); S.unlock();
    { const P = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI; P.push([Math.cos(a) * 0.3, -0.08 - Ht - 0.2 + Math.sin(a) * 0.3 * 0.34]); } K.tube(S, P, 0.016, 0.016, (t, s2) => { K.iron(t * 4, s2, 1, sd + 5); drained(K, 0.6); }); S.unlock();
      for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * Math.PI, px = Math.cos(a) * 0.3, py = -0.08 - Ht + Math.sin(a) * 0.3 * 0.34; K.tube(S, [[px, py - 0.04], [px, py - 0.2]], 0.012, 0.012, (t, s2) => { K.iron(t, s2, 1, sd + 6); drained(K, 0.6); }); } S.unlock(); }
    K.rev(S, 0, -0.08 - Ht - 0.32, h => 0.19 * (1 - h / 0.24) + 0.015, 0, 0.24, { mat: (u, h) => { K.iron(u * 3, h * 3, 1, sd + 7); drained(K, 0.7); } }); S.unlock();
    K.ball(S, 0, -0.08 - Ht - 0.6, 0.035, 0.035, () => { K.iron(0, 0, 1, sd); drained(K, 0.5); }); S.unlock();
    K.tube(S, [[0.14, -0.08 - Ht - 0.15], [0.32, -0.08 - Ht - 0.28], [0.52, -H - 0.06], [0.66, -H - 0.03]], 0.04, 0.03, (t, s2) => { K.iron(t * 4, s2, 1, sd + 8); drained(K, 0.4); }); S.unlock();   // (the davit)
    K.tube(S, [[0.66, -H - 0.04], [0.66, -H + 0.04]], 0.03, 0.03, (t, s2) => K.iron(t, s2, 1, sd + 9)); S.unlock();
    A.rubble(K, S, R, 3, 0.7, sd + 30, (u, vv, s2) => A.rockM(u, vv, s2, 0.95)); });
  /* the anchor (its ring at the feet, hanging down): ring, stock, shank, crown and arms, flukes; grey iron, the last of its rust,
     barnacles, strands of grey kelp */
  const anchorSpr = L => paint('anchor', L, [-0.85, -0.25, 0.85, 1.85], (K, S, X, A) => { const sd = 1451, R = K.R1(sd), iron = (u, v) => { K.iron(u, v, 1, sd); drained(K, 0.45); };
    { const P = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU; P.push([Math.cos(a) * 0.11, 0.02 + Math.sin(a) * 0.11]); } K.tube(S, P, 0.03, 0.03, (t, s2) => iron(t * 3, s2)); S.unlock(); }
    K.tube(S, [[0, 0.12], [0, 1.3]], 0.055, 0.07, (t, s2) => iron(t * 4, s2 * 0.5)); S.unlock();
    K.tube(S, [[-0.42, 0.28], [0.42, 0.28]], 0.04, 0.04, (t, s2) => iron(t * 3 + 5, s2)); S.unlock(); for (const x of [-0.44, 0.44]) K.ball(S, x, 0.28, 0.055, 0.055, (dx, dy) => iron(dx + x * 3, dy)); S.unlock();
    const arm = []; for (let i = 0; i <= 20; i++) { const a = Math.PI * (-0.06 + 1.12 * i / 20); arm.push([Math.cos(a) * 0.58, 0.9 + Math.sin(a) * 0.52]); } K.tube(S, arm, 0.07, 0.07, (t, s2) => iron(t * 5 + 9, s2)); S.unlock();
    for (const s of [-1, 1]) { const tx = s * 0.58 * Math.cos(Math.PI * 0.06), ty = 0.9 - 0.52 * Math.sin(Math.PI * 0.06); X.plate(K, S, [[tx + s * 0.07, ty - 0.24], [tx - s * 0.13, ty - 0.02], [tx - s * 0.02, ty + 0.17], [tx + s * 0.17, ty + 0.0]], [s * 0.35, 1, 0.25], 0.035, (px, py) => iron(px * 4, py * 4)); } S.unlock();
    K.ball(S, 0, 1.42, 0.1, 0.08, (dx, dy) => iron(dx * 2, dy * 2)); S.unlock();
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.3 + 0.4 * R()), x = Math.cos(a) * 0.6 * (0.9 + R() * 0.2), y = 0.9 + Math.sin(a) * 0.54 - 0.03; K.ball(S, x, y, 0.03 + R() * 0.025, 0.025 + R() * 0.02, (dx, dy) => A.boneM(dx * 3 + i, dy * 3, sd + i, 1.15)); } S.unlock();
    for (const [x0, s] of [[-0.5, -1], [0.18, 1]]) { K.tube(S, [[x0, 1.12], [x0 + s * 0.05, 1.32], [x0 - s * 0.02, 1.52], [x0 + s * 0.04, 1.72]], 0.02, 0.008, (t, s2) => { const M = K.M; M.r = 0.3; M.g = 0.33; M.b = 0.32; M.rg = 0.45; M.cc = 0.5; }); } S.unlock(); });
  const towerOf = (X, dev, E, T) => { const fx = X.sx(E.tx), fy = X.sy(E.ty), O = otherEnd(E, dev), ux = Math.sign(X.sx(O.tx) - fx) || (E === dev.a ? 1 : -1), v = clamp(Math.round(((E.z || 2.3) + 0.35) * 4), 8, 18), H = v / 4; return { fx, fy, ux, v, H, hx: fx + ux * 0.66 * T, hy: fy - (H - 0.02) * T }; };
  XR.ends.anchor = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), P = towerOf(X, dev, E, T), R = riding(X, dev), hot = R ? (R.pumped ? 1 : 0.45) : 0, s = lhSpr(L, P.v, hot > 0);
    if (!pput(c, s, P.fx, P.fy, T, P.ux)) { c.fillStyle = '#9A9CA6'; c.fillRect(P.fx - T * 0.2, P.hy, T * 0.4, P.fy - P.hy); }
    if (hot) { const ly = P.fy - (P.H - 0.25) * T, fk = mv ? 0.85 + 0.15 * Math.sin(t * 9 + E.x) : 1; lit(c, () => gla(c, P.fx, ly, T * (0.8 + 0.5 * hot) * fk, '255,214,140', 0.35 + 0.35 * hot)); } };
  XR.zip.anchor = (c, X, dev, T, R, me) => { const t = tT(X), mv = MV(), L = landOf(X), st = dev.st || {}, rd = R && R.dev === dev && R.kind === 'zip' && me, hot = rd && R.pumped ? 1 : 0, lo = lowFx();
    const A = towerOf(X, dev, dev.a, T), B = towerOf(X, dev, dev.b, T), u = clamp(st.u == null ? 0.5 : st.u, 0, 1), sc = T;
    let rx, ry; if (rd) { const fy = X.sy(me.y) - (me.z || 0) * T; rx = X.sx(me.x); ry = fy + T * 0.12 - 1.42 * sc * 1.08; } else { const C = scr(X, cablePt(dev, u)), C0 = scr(X, cablePt(dev, 0)), C1 = scr(X, cablePt(dev, 1)); rx = lerp(A.hx, B.hx, u); ry = lerp(A.hy, B.hy, u) + (C[1] - lerp(C0[1], C1[1], u)) * 0.85 + T * 0.35; }
    chainLinks(c, A.hx, A.hy, rx, ry, rd ? T * 0.05 : T * 0.1, T, '#24201E', '#7E7268', '#BCB0A4'); chainLinks(c, rx, ry, B.hx, B.hy, rd ? T * 0.05 : T * 0.1, T, '#24201E', '#7E7268', '#BCB0A4');
    const sw = rd ? (R.sway || 0) : mv ? Math.sin(t * 1.4 + dev.a.x) * 0.06 : 0;
    if (!pput(c, anchorSpr(L), rx, ry, sc * 1.08, 1, sw)) { c.strokeStyle = '#5A5A62'; c.lineWidth = Math.max(2, T * 0.1); c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx, ry + T * 1.4); c.stroke(); }
    if (hot && mv && !lo) { c.fillStyle = rgba('255,170,90', 1); for (const P of [A, B]) for (let i = 0; i < 4; i++) { const f = (t * 3 + i / 4) % 1; twinkle(c, P.hx + (hh(i, 1, 7) - 0.5) * T * 0.5 * f, P.hy + f * T * 0.6, T * 0.06, 1 - f); } }   // (sparks of the last rust where the chain grinds on the davits)
    if (rd && mv) { c.fillStyle = rgba(GRYH, 1); for (let i = 0; i < (lo ? 2 : 4); i++) { const k = (t * 1.4 + i / 4) % 1; twinkle(c, rx + (hh(i, 1, 9) - 0.5) * T * 0.9, ry + T * 1.5 + k * T * 0.5, T * 0.05, (1 - k) * 0.6); } }   // (drips off the kelp)
    return true; };
  UNDER.tide = (c, X, S, T, R, me, t, mv) => { if (R.play !== 'surf') return false; const d = R.dev, L = landOf(X), lo = lowFx();
    surfHops(c, X, R, T, t, d, (c, px, py, pr, b) => { const s = T * (0.85 + 0.35 * pr), bob = mv ? Math.sin(t * 4 + b.u * 30) * T * 0.05 : 0; c.fillStyle = 'rgba(14,16,28,.2)'; c.beginPath(); c.ellipse(px, py + T * 0.04, s * 0.42, s * 0.12, 0, 0, TAU); c.fill(); put(c, foamSpr(), px, py - s * 0.25 + bob, s, 0.5, 0.55);
      if (mv && !lo) { c.fillStyle = rgba(WHT, 0.9); for (let i = 0; i < 4; i++) { const f = (t * 1.5 + i / 4 + b.u) % 1; c.globalAlpha = 1 - f; c.beginPath(); c.arc(px + (hh(i, 1, 3) - 0.5) * s * 0.7, py - s * (0.4 + 0.5 * f), Math.max(1, T * 0.03), 0, TAU); c.fill(); } c.globalAlpha = 1; } });   // (a clump of churning foam in the wave, spray off it)
    if (!(R.ph === 'enter' || R.ph === 'zoom' || R.ph === 'exit') || !me) return true; const Q = surfAt(X, R, T, me, d), zm = R.ph === 'zoom' && mv, tilt = mv ? Math.sin(t * 5) * 0.04 : 0;
    if (zm) { for (let k = 0; k < (lo ? 3 : 6); k++) { const f = (t * 2.2 + k / 6) % 1; puff(c, Q.rx + Q.bx * T * (0.4 + 1.2 * f) + (hh(k, 2, 5) - 0.5) * T * 0.3, Q.ry + T * 0.1 + Q.by * T * 0.5 * f - Math.sin(Math.PI * f) * T * 0.35, T * (0.12 + 0.22 * f), 0.7 * (1 - f), FOAM); }   // (spray thrown up behind)
      c.strokeStyle = rgba(WHT, 0.7); c.lineWidth = Math.max(1, T * 0.035); for (let k = 0; k < 3; k++) { const f = (t * 1.7 + k / 3) % 1; c.globalAlpha = 1 - f; c.beginPath(); c.ellipse(Q.rx + Q.bx * T * (0.5 + 0.9 * f), Q.ry + T * 0.12 + Q.by * T * 0.4 * f, T * (0.3 + 0.45 * f), T * (0.1 + 0.12 * f), 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; }   // (its wake)
    if (R.ph === 'zoom') { const u = clamp(R.u || 0, 0, 1), Z = lpt(d, R.from === 'a' ? u : 1 - u), F = tideFrame(d), dr = R.from === 'b' ? -1 : 1, face = clamp(0.55 + 0.6 * F.ry * dr, 0.3, 1); curlWave(c, X, T, t, mv, d, Z.x, Z.y, Z.z, dr, face * Math.min(1, 0.5 + u * 6, (1 - u) * 6 + 0.3)); }   // (the wave that carries it: low where it would hide the pet from the camera)
    c.fillStyle = 'rgba(14,16,28,.22)'; c.beginPath(); c.ellipse(Q.rx, Q.ry + T * (0.12 + 0.85 * Q.hz), T * 0.7, T * 0.16, 0, 0, TAU); c.fill();
    if (!pput(c, boardSpr(L), Q.rx, Q.ry + T * 0.16, T * 0.9, -Q.fx, tilt)) { c.fillStyle = '#A8A49C'; c.fillRect(Q.rx - T * 0.45, Q.ry + T * 0.05, T * 0.9, T * 0.12); } return true; };

  /* ======================= prsmc: the prism cannon (the Prism Reefs, cannon) ======================= */
  const reefStone = (K, A, X, S, x, y, rx, ry, sd, tone) => X.lump(K, S, x, y, rx, ry, { amp: 0.16, fr: 3, sd, bump: 0.45, leaf: 9, flat: 0.5, mat: (dx, dy, ao, e, nz, wx, wy) => { A.sandM(wx * 2.2, wy * 2.2, sd, 'ref', tone || 1.0); const M = K.M; M.cc = 0.55; M.rg = 0.25; } });
  // a sprig of glass coral: a few tinted glass branches from (x, y), tips of crystal
  const sprig = (K, A, X, S, x, y, sc, sd, h0, flip) => { const T = A.tree(sd, sc, 1.2), f = flip ? -1 : 1; for (const s of T.seg) { const col = HF[(h0 + s[6]) % 6]; K.tube(S, [[x + s[0] * f, y + s[1]], [x + s[2] * f, y + s[3]]], s[4] * 1.6, s[5] * 1.6, (t, s2) => A.glassM(col, 0.85, t * 2, s2, sd + s[6], 0.14), { alpha: 0.9 }); S.unlock(); }
    T.tips.forEach((p, i) => { X.prism(K, S, x + p[0] * f, y + p[1] + 0.05 * sc, 0.05 * sc, 0.04 * sc, 0.1 * sc, 0.1 * sc, 0, (fc, q, wt) => A.crystM(HF[(h0 + i + 2) % 6], fc, wt, sd + i, q)); }); S.unlock(); };
  const brassR = (K, u, v, sd) => K.brass(u, v, 1, sd, 0.15);
  /* its pedestal: a drum of fused pale glass sand banded in pale gold, a gold turntable on top (the barrel turns in it), glass coral at
     its foot; v 1: only the turntable's front half (laid over the barrel's foot) */
  const pcBaseSpr = (L, v) => paint('pcbase' + v, L, [-1.3, -1.35, 1.3, 0.5], (K, S, X, A) => { const sd = 2101, R = K.R1(sd), H = 0.46;
    if (!v) { K.contact(S, 0, 0.07, 1.2, 0.4, 0.5);
      sprig(K, A, X, S, -0.74, -0.02, 0.3, 2111, 0, false); sprig(K, A, X, S, 0.8, 0.0, 0.26, 2121, 3, true);
      K.rev(S, 0, 0, h => lerp(0.66, 0.56, h / H) + 0.03 * Math.sin(h * 20), 0, H, { mat: (u, h) => { A.sandM(u * 2.2, h * 2.2, sd, 'ref', 1.06); const M = K.M; M.cc = 0.6; M.rg = 0.2; if (Math.abs(h - H + 0.05) < 0.03 || Math.abs(h - 0.08) < 0.025) brassR(K, u * 4, h * 4, sd); }, top: true,
        capMat: (x, z, ao, ins, phi, xx, ey) => { const r = Math.hypot(x / 0.56, ey || 0); if (r > 0.86) brassR(K, x * 4, ey * 4, sd + 1); else { A.sandM(x * 3, (ey || 0) * 3, sd + 2, 'ref', 1.12); K.M.cc = 0.7; if (r < 0.52) K.M.ao *= 0.8; } } }); S.unlock();
      for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI, x = Math.cos(a) * 0.6, y = -0.04 + Math.sin(a) * 0.6 * 0.34; X.prism(K, S, x, y, 0.05, 0.04, 0.12, 0.1, Math.cos(a) * 0.5, (f, q, wt) => A.crystM(HF[i], f, wt, sd + i, q)); } S.unlock();
      A.rubble(K, S, R, 3, 1.2, sd + 30, (u, vv, s2) => { A.sandM(u, vv, s2, 'ref', 1); K.M.cc = 0.5; }); }
    K.rev(S, 0, -H, h => 0.3 - h * 0.4, 0, 0.1, { part: v ? 'front' : 'all', shell: v ? (phi) => phi < Math.PI : null, mat: (u, h) => brassR(K, u * 4, h * 4, sd + 3), top: !v, capMat: (x, z, ao, ins, phi, xx, ey) => { const r = Math.hypot(x / 0.26, ey || 0); if (r < 0.7) { const M = K.M; M.r = 0.2; M.g = 0.3; M.b = 0.36; M.rg = 0.3; M.er = 0.1; M.eg = 0.14; M.eb = 0.16; } else brassR(K, x * 4, 0, sd + 4); } }); S.unlock(); });
  /* its barrel: a long hexagonal prism of clear glass, faintly rainbowed on its faces, banded in pale gold at its foot, waist and mouth */
  const pcBarrelSpr = L => paint('pcbarrel', L, [-0.42, -2.1, 0.42, 0.25], (K, S, X, A) => { const sd = 2131, Hb = 1.62;
    X.prism(K, S, 0, 0.0, 0.2, 0.17, Hb, 0.0, 0, (f, q, wt) => { const hgt = wt * Hb; if (Math.abs(hgt - 0.12) < 0.08 || Math.abs(hgt - 0.86) < 0.045 || Math.abs(hgt - Hb + 0.07) < 0.07) { brassR(K, q * 4, hgt * 4, sd); if (f === 1) { K.M.fr *= 0.7; K.M.fg *= 0.7; K.M.fb *= 0.72; } return; }
      const col = A.hueAt(0.08 + q * 0.4 + wt * 0.3); A.glassM(col, 0.28, q * 2, wt * 4, sd, 0.06 + 0.08 * wt); const M = K.M; if (f === -1) { M.r += 0.16; M.g += 0.16; M.b += 0.18; } else if (f === 1) { M.r *= 0.75; M.g *= 0.8; M.b *= 0.9; } if (Math.abs(q + 0.52) < 0.05) { M.r += 0.35; M.g += 0.35; M.b += 0.35; } });   // (a glint down its lit edge)
    S.unlock(); K.ball(S, 0, -Hb - 0.02, 0.13, 0.06, () => { const M = K.M; M.r = 0.85; M.g = 0.95; M.b = 1; M.rg = 0.1; M.cc = 1; M.er = 0.4; M.eg = 0.45; M.eb = 0.5; }); S.unlock(); }, { ink: 0.3 });
  const fanAt = (c, x, y, ang, len, w, a) => { lit(c, () => { for (let i = 0; i < 6; i++) { const a0 = ang - w / 2 + w * i / 6, a1 = a0 + w / 6; c.fillStyle = rgba(HUE[i], a); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a0) * len, y - Math.cos(a0) * len); c.lineTo(x + Math.sin(a1) * len, y - Math.cos(a1) * len); c.closePath(); c.fill(); } }); };   // (a fan of the six colours from (x, y), ang its middle from up)
  XR.ends.prsmc = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), S = st0(E, dev), ch = S.ch, fl = S.fl, ux = uxOf(X, E, dev, x), lo = lowFx();
    const gx = x - ux * T * 0.5, gy = y - T * 0.2; if (!pput(c, pcBaseSpr(L, 0), gx, gy + T * 0.06, T)) { plain(c, x, y, T, GLS, '#BFE6EE'); return; }
    const bx = gx, by = gy + T * 0.06 - T * 0.5, R = riding(X, dev), rec = fl ? Math.max(0, 1 - (R ? R.u || 0 : 1) * 4) : 0, aim = ux * (0.6 - 0.3 * ch + 0.12 * rec) + (mv && !ch ? Math.sin(t * 0.8 + E.x) * 0.04 : 0), sh = mv && ch > 0.3 ? Math.sin(t * 60) * T * 0.015 * ch : 0;
    if (ch > 0.02) { lit(c, () => gla(c, bx, by, T * (0.8 + 0.6 * ch), GLSH, 0.3 + 0.4 * ch)); if (mv) { c.strokeStyle = rgba(WHT, 0.8 * ch); c.lineWidth = Math.max(1, T * 0.03); for (let i = 0; i < (lo ? 3 : 6); i++) { const f = (t * 2.2 + i / 6) % 1, an = i * 1.05 + t * 0.7, r0 = T * (1.6 - 1.3 * f); c.globalAlpha = f; c.beginPath(); c.moveTo(bx + Math.cos(an) * r0, by + Math.sin(an) * r0 * 0.5); c.lineTo(bx + Math.cos(an) * (r0 - T * 0.3), by + Math.sin(an) * (r0 - T * 0.3) * 0.5); c.stroke(); } c.globalAlpha = 1; } }   // (white light drawn in to it)
    pput(c, pcBarrelSpr(L), bx + sh, by + T * 0.04 * rec, T * 0.82, 1, aim);
    const tl = T * 0.82 * 1.64, tx = bx + Math.sin(aim) * tl, ty = by - Math.cos(aim) * tl;
    pput(c, pcBaseSpr(L, 1), gx, gy + T * 0.06, T);
    if (ch > 0.02) lit(c, () => { const s = colSpr(GLSH); if (s) { c.save(); c.translate(bx, by); c.rotate(aim); c.globalAlpha = 0.35 + 0.5 * ch; c.drawImage(s.cv, -T * 0.12, -tl, T * 0.24, tl); c.restore(); } });   // (the light running up its glass)
    lit(c, () => gla(c, tx, ty, T * (0.3 + 0.4 * ch + 0.8 * rec), GLSH, 0.25 + 0.35 * ch + 0.6 * rec));
    if (rec > 0.02) fanAt(c, tx, ty, aim, T * (1.0 + 2.2 * (1 - rec)), 0.9, 0.45 * rec);   // (it fires: the light split into a fan of the six colours)
    else if (mv) { c.fillStyle = rgba(WHT, 1); twinkle(c, tx, ty, T * 0.08, 0.5 + 0.4 * Math.sin(t * 3 + E.x)); } };
  const PQ = []; for (let k = 0; k <= 12; k++) PQ.push([0, 0]);
  UNDER.prsmc = (c, X, S, T, R, me, t, mv) => { if (R.play !== 'cannon') return false; if (R.ph !== 'fly' || !R.p || !R.q || !me) return true; const u = R.u || 0, N = 12, lo = lowFx(), pos = (v, o) => { v = clamp(v, 0, 1); o[0] = X.sx(lerp(R.p.x, R.q.x, v)); o[1] = X.sy(lerp(R.p.y, R.q.y, v)) - ((R.H || 0) * 4 * v * (1 - v) + (R.H0 || 0) * (1 - v)) * T; return o; };
    c.lineCap = 'round'; c.lineJoin = 'round'; for (let k = 0; k <= N; k++) pos(u - k * 0.03, PQ[k]);
    for (let j = 0; j < 6; j++) { const o = (j - 2.5) * T * 0.07; c.beginPath(); for (let k = 0; k <= N; k++) { const f = k / N, oo = o * (1 + f * 1.5); k ? c.lineTo(PQ[k][0], PQ[k][1] + oo) : c.moveTo(PQ[k][0], PQ[k][1] + oo); } c.strokeStyle = rgba(HUE[j], 0.75); c.lineWidth = Math.max(1.5, T * 0.075); c.stroke(); }   // (a ribbon of the six colours fanning out behind it)
    lit(c, () => { c.beginPath(); for (let k = 0; k <= N / 2; k++) k ? c.lineTo(PQ[k][0], PQ[k][1]) : c.moveTo(PQ[k][0], PQ[k][1]); c.strokeStyle = rgba(WHT, 0.5); c.lineWidth = Math.max(1, T * 0.08); c.stroke(); });
    if (mv && !lo) { const o = [0, 0]; for (let i = 0; i < 8; i++) { const q = (t * 2 + i / 8) % 1; pos(u - q * 0.36, o); c.fillStyle = rgba(HUE[i % 6], 1); twinkle(c, o[0] + (hh(i, 1, 13) - 0.5) * T * 0.6, o[1] + (hh(i, 2, 13) - 0.5) * T * 0.5 + q * T * 0.3, T * 0.08, 1 - q); } }
    const sx = X.sx(me.x), sy = X.sy(me.y) - (me.z || 0) * T - T * 0.35; puff(c, sx, sy, T * 0.9, 0.5, GLSH); lit(c, () => gla(c, sx, sy, T * 1.0, GLSH, 0.45));
    c.strokeStyle = rgba(WHT, 0.85); c.lineWidth = Math.max(1, T * 0.035); const sa = mv ? t * 7 : 0; c.beginPath(); c.ellipse(sx, sy, T * 0.55, T * 0.22, sa * 0.15, sa, sa + 4.2); c.stroke();
    return true; };

  /* ======================= refr: the light rail (the Prism Reefs, slide) ======================= */
  /* its emitter: a pedestal of fused glass sand, glass coral, a great cut gem held in pale gold prongs (the beam leaves from it) */
  const remitSpr = L => paint('remit', L, [-1.0, -2.0, 1.0, 0.45], (K, S, X, A) => { const sd = 2201, R = K.R1(sd);
    K.contact(S, 0, 0.05, 0.85, 0.3, 0.5);
    sprig(K, A, X, S, -0.52, -0.02, 0.26, 2211, 1, false);
    reefStone(K, A, X, S, 0, -0.14, 0.52, 0.22, sd, 1.04); S.unlock();
    K.rev(S, 0, -0.18, h => lerp(0.2, 0.12, h / 0.6), 0, 0.6, { mat: (u, h) => { A.sandM(u * 3, h * 3, sd + 1, 'ref', 1.1); K.M.cc = 0.6; if (Math.abs(h - 0.56) < 0.04) brassR(K, u * 4, h, sd); } }); S.unlock();
    for (const s of [-1, 1]) { K.tube(S, [[s * 0.09, -0.76], [s * 0.2, -0.95], [s * 0.15, -1.2]], 0.025, 0.018, (t, s2) => brassR(K, t * 3, s2, sd + 2)); } S.unlock();
    X.prism(K, S, 0, -0.78, 0.2, 0.26, 0.3, 0.32, 0, (f, q, wt, inTip) => { const col = A.hueAt(0.55 + q * 0.3 + wt * 0.4); A.glassM(col, 0.35, q * 3, wt * 3, sd, 0.2 + 0.2 * wt); const M = K.M; if (f === -1) { M.r += 0.2; M.g += 0.2; M.b += 0.22; } else if (f === 1) { M.r *= 0.7; M.g *= 0.8; M.b *= 0.9; } if (inTip) { M.er += 0.18; M.eg += 0.2; M.eb += 0.22; } }); S.unlock();
    K.ball(S, 0, -0.78, 0.2, 0.045, () => brassR(K, 0, 0, sd + 3)); S.unlock();
    A.rubble(K, S, R, 3, 0.9, sd + 30, (u, vv, s2) => { A.sandM(u, vv, s2, 'ref', 1); K.M.cc = 0.5; }); A.softIn(S, 0, -1.15, 0.6, [1, 1, 1], 0.25); });
  /* a pier under the rail: a slender column of crystal standing up out of the shallows, a small glass prism on its head */
  const rpierSpr = L => paint('rpier', L, [-0.32, -0.42, 0.32, 2.6], (K, S, X, A) => { const sd = 2231;
    X.prism(K, S, 0, 2.5, 0.09, 0.07, 2.42, 0, 0, (f, q, wt) => { A.glassM(F_GLS, 0.4, q * 2, wt * 3, sd, 0.06); const M = K.M, fd = clamp(1 - wt, 0, 1); M.r *= 0.4 + 0.6 * (1 - fd * fd); M.g *= 0.45 + 0.55 * (1 - fd * fd); M.b *= 0.5 + 0.5 * (1 - fd * fd); if (f === -1) { M.r += 0.12; M.g += 0.14; M.b += 0.14; } }); S.unlock();
    X.prism(K, S, 0, 0.06, 0.11, 0.11, 0.1, 0.18, 0, (f, q, wt) => A.crystM(A.hueAt(0.1 + q * 0.5), f, wt, sd + 3, q)); S.unlock(); }, { ink: 0.3 });
  /* the sled: a slab of clear glass on a pale gold runner, its prow curled (faces +x) */
  const rsledSpr = L => paint('rsled', L, [-0.75, -0.5, 0.8, 0.22], (K, S, X, A) => { const sd = 2241;
    K.tube(S, [[-0.6, -0.04], [-0.2, 0.02], [0.35, 0.02], [0.6, -0.12], [0.66, -0.3]], 0.035, 0.03, (t, s2) => brassR(K, t * 4, s2, sd)); S.unlock();
    K.rbox(S, 0, -0.05, 0.46, 0.17, 0.05, 0.17, 0.05, (f, u, vv) => { A.glassM(A.hueAt(0.4 + u * 0.4), 0.3, u * 3, vv * 3, sd + 1, 0.12); if (f === 't') { K.M.r += 0.12; K.M.g += 0.12; K.M.b += 0.12; } }); S.unlock();
    X.prism(K, S, 0.05, -0.17, 0.08, 0.06, 0.12, 0.08, 0, (f, q, wt) => A.crystM(HF[(q > 0 ? 4 : 0)], f, wt, sd + 2, q)); S.unlock(); }, { ink: 0.32 });
  XR.ring.refr = [WHT, 'rgba(255,255,255,.75)'];   // (20zzk3e draws a white ring over the rainbow one drawn under the pets here)
  const RFQ = [], refrPts = (X, d, n, T) => { RFQ.length = n + 1; for (let i = 0; i <= n; i++) { const Z = zpt(d, i / n); RFQ[i] = RFQ[i] || [0, 0]; RFQ[i][0] = X.sx(Z.x); RFQ[i][1] = X.sy(Z.y) - Z.z * T; } return RFQ; };
  XR.tracks.refr = (c, X, d, T, t, mv) => { const L = landOf(X), lo = lowFx(), n = 20, P = refrPts(X, d, n, T), nb = Math.max(2, Math.round(d.len / 2.6)), ps = rpierSpr(L);
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); for (let i = 0; i <= n; i++) { const Z = zpt(d, i / n), p = sp(X, Z.x, Z.y, Z.z * 0.3); i ? c.lineTo(p[0], p[1] + T * 0.6) : c.moveTo(p[0], p[1] + T * 0.6); } c.strokeStyle = 'rgba(30,80,110,.12)'; c.lineWidth = T * 0.9; c.stroke();   // (its shadow on the shallows below)
    for (let i = 1; i < nb; i++) { const p = P[Math.round(i / nb * n)]; if (!onScr(X, p[0], p[1], T * 3)) continue; if (!pput(c, ps, p[0], p[1] + T * 0.16, T * 0.85)) { c.fillStyle = 'rgba(200,238,244,.7)'; c.fillRect(p[0] - T * 0.06, p[1], T * 0.12, T * 2); } }   // (its piers down into the light)
    const ex = P[n][0] - P[0][0], ey = P[n][1] - P[0][1], el = Math.hypot(ex, ey) || 1; let ox = -ey / el, oy = ex / el; if (oy < 0) { ox = -ox; oy = -oy; }   // (the bands laid side by side across the beam as it shows on screen)
    const band = (dy, w, col) => { c.beginPath(); for (let i = 0; i <= n; i++) i ? c.lineTo(P[i][0] + ox * dy, P[i][1] + oy * dy) : c.moveTo(P[i][0] + ox * dy, P[i][1] + oy * dy); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
    band(T * 0.06, T * 0.62, 'rgba(20,40,70,.22)');   // (a dark bed so the colours read on the pale reef)
    for (let j = 0; j < 6; j++) band(T * (-0.1 + j * 0.06), Math.max(1.5, T * 0.07), rgba(HUE[j], 0.92));
    band(-T * 0.16, Math.max(1.5, T * 0.07), rgba(WHT, 0.95));   // (the white beam over them, before it splits)
    lit(c, () => { band(T * 0.04, T * 0.7, rgba(GLSH, 0.08)); if (mv) { const m = lo ? 2 : 4; for (let k = 0; k < m; k++) { const u = (t * 0.35 + k / m) % 1, p = P[Math.round(u * n)]; gla(c, p[0], p[1] + T * 0.03, T * 0.5, WHT, 0.55 * Math.sin(Math.PI * u)); } } });   // (pulses of light running down it)
    if (mv && !lo) { for (let k = 0; k < 8; k++) { const u = (k / 8 + t * 0.06) % 1, p = P[Math.round(u * n)], f = (t * 0.8 + k * 0.37) % 1; c.fillStyle = rgba(HUE[k % 6], 1); twinkle(c, p[0] + (hh(k, 1, 5) - 0.5) * T * 0.3, p[1] - T * (0.25 + 0.5 * f), T * 0.06, (1 - f) * Math.sin(Math.PI * u) * 0.8); } } };   // (sparks of colour rising off it)
  XR.ends.refr = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), R = riding(X, dev), side = sideOf(E, dev), away = R && R.from === side, ux = uxOf(X, E, dev, x);
    const ex = x - ux * T * 0.55; if (!pput(c, remitSpr(L), ex, y, T * 0.9)) plain(c, x, y, T, GLS, '#BFE6EE');
    lit(c, () => gla(c, ex, y - T * 1.12, T * (0.6 + (away ? 0.4 : 0)), WHT, 0.4 + (mv ? 0.15 * Math.sin(t * 2.4 + E.x) : 0)));
    if (!away) { const b = mv ? Math.sin(t * 1.4 + E.x) * T * 0.02 : 0; pput(c, rsledSpr(L), x + ux * T * 0.15, y + T * 0.04 + b, T * 0.85, ux); }
    if (mv) { c.fillStyle = rgba(HUE[(t * 2 + E.x | 0) % 6], 1); twinkle(c, ex + ux * T * 0.15, y - T * 1.4, T * 0.08, 0.5 + 0.4 * Math.sin(t * 3 + E.x)); } };
  UNDER.refr = (c, X, S, T, R, me, t, mv) => { if (R.play !== 'slide') return false; const d = R.dev, L = landOf(X), fromA = R.from === 'a', lo = lowFx();
    if (R.rings && (R.ph === 'zoom' || R.ph === 'enter')) for (const r of R.rings) { if (r.st) continue; const Z = zpt(d, fromA ? r.u : 1 - r.u), P = sp(X, Z.x, Z.y, Z.z), cx = P[0], cy = P[1] - T * 0.4, on = Math.abs(r.u - R.u) < 0.075 && R.ph === 'zoom', sp0 = mv ? t * 2 + r.u * 9 : 0;   // (a ring of the six colours: the white one 20zzk3e lays over it)
      c.lineWidth = Math.max(2, T * (on ? 0.14 : 0.11)); for (let j = 0; j < 6; j++) { const a0 = sp0 + j / 6 * TAU, a1 = a0 + TAU / 6 + 0.02; c.strokeStyle = rgba(HUE[j], on ? 1 : 0.9); c.beginPath(); c.ellipse(cx, cy, T * 0.31, T * 0.51, 0, a0, a1); c.stroke(); }
      if (on) lit(c, () => gla(c, cx, cy, T * 1.1, WHT, 0.5)); }
    if (!(R.ph === 'enter' || R.ph === 'zoom' || R.ph === 'exit') || !me) return true;
    let rx, ry; if (R.ph === 'enter' || R.ph === 'exit') { const Z = zpt(d, (R.ph === 'enter') === fromA ? 0 : 1), P = sp(X, Z.x, Z.y, Z.z); rx = P[0]; ry = P[1]; } else { rx = X.sx(me.x); ry = X.sy(me.y) - (me.z || 0) * T; }
    const ang = (R.dir || 0) + (fromA ? Math.PI : 0), bx = Math.cos(ang), by = Math.sin(ang), fx = bx > 0 ? -1 : 1, zm = R.ph === 'zoom' && mv;
    if (zm) { c.lineCap = 'round'; for (let j = 0; j < 6; j++) { const f0 = (t * 3 + j / 6) % 1; c.strokeStyle = rgba(HUE[j], 0.8 * (1 - f0)); c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.moveTo(rx + bx * T * 0.3, ry + T * (0.06 + j * 0.03)); c.lineTo(rx + bx * T * (0.6 + 1.0 * f0), ry + T * (0.06 + j * 0.03) + by * T * 0.5 * f0); c.stroke(); } }   // (the colours streaming off behind it)
    pput(c, rsledSpr(L), rx, ry + T * 0.14, T * 0.95, -fx, mv ? Math.sin(t * 6) * 0.03 : 0);
    if (zm && !lo) lit(c, () => gla(c, rx, ry + T * 0.1, T * 0.8, WHT, 0.35)); return true; };

  /* ======================= coral: the coral chimes (the Prism Reefs, stones) ======================= */
  const CH = [0, 2, 3, 4, 5, 1];   // (the heads' colours, in turn)
  /* a head of glass brain coral (v its colour, 0..5) on the top of its stalk: a dome of tinted glass, meandering ridges, a clear rim;
     its feet the middle of its top (where the pet lands) */
  const cheadSpr = (L, v) => paint('chead' + v, L, [-0.72, -0.32, 0.72, 0.72], (K, S, X, A) => { const sd = 2301 + v * 13, col = HF[CH[v]];
    K.tube(S, [[0, 0.26], [0, 0.7]], 0.12, 0.07, (t, s2) => A.glassM(col, 0.6, t * 2, s2, sd, 0.08), { alpha: 0.8 }); S.unlock();
    X.lump(K, S, 0, 0.12, 0.6, 0.36, { amp: 0.08, fr: 2.4, sd, bump: 0.25, leaf: 6, flat: 0.25, mat: (dx, dy, ao, e, nz, wx, wy) => { const g = K.vn(wx * 7 + sd, wy * 9), ridge = Math.abs(Math.sin((wx * 6 + g * 3.2) * 2.2 + Math.cos(wy * 7 + g * 2) * 1.6));
        A.glassM(col, 0.62, wx * 3, wy * 3, sd, 0.2 + 0.14 * (1 - e)); const M = K.M; if (ridge < 0.22) { M.r = M.r * 0.55 + col[0] * 0.12; M.g = M.g * 0.55 + col[1] * 0.12; M.b = M.b * 0.6 + col[2] * 0.12; M.ao *= 0.8; } else if (ridge > 0.8) { M.r += 0.22; M.g += 0.22; M.b += 0.22; } if (e > 0.86) { M.r = lerp(M.r, 0.95, 0.5); M.g = lerp(M.g, 1, 0.5); M.b = lerp(M.b, 1, 0.5); M.er += 0.1; M.eg += 0.12; M.eb += 0.12; } } }); S.unlock();
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + v, x = Math.cos(a) * 0.3, y = 0.0 + Math.sin(a) * 0.12; K.ball(S, x, y, 0.035, 0.03, () => { const M = K.M; M.r = 0.95; M.g = 0.98; M.b = 1; M.cc = 1; M.rg = 0.1; M.er = col[0] * 0.3; M.eg = col[1] * 0.3; M.eb = col[2] * 0.3; }); } S.unlock();
    A.softIn(S, 0, 0.12, 0.5, col, 0.25); }, { ink: 0.32 });
  const stalkSpr = rgb => mk('cstalk' + rgb, 0.4, 1, g => { const gr = g.createLinearGradient(0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},.6)`); gr.addColorStop(0.5, `rgba(${rgb},.25)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.moveTo(0.12, 0); g.lineTo(0.28, 0); g.lineTo(0.24, 1); g.lineTo(0.16, 1); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0.15, 0, 0.03, 0.8); });
  XR.cap.coral = (c, x, yt, rx, h, k, t, ph, T) => { const mv = MV(), L = LAST, v = (Math.round(ph / 1.7) + 6) % 6, rgb = HUE[CH[v]], bob = mv ? Math.sin(t * 1.2 + ph) * T * 0.04 : 0, y = yt + bob + k * T * 0.06, s = rx / (0.55 * T);
    c.fillStyle = 'rgba(20,60,80,.16)'; c.beginPath(); c.ellipse(x, yt + h, rx * 0.7, rx * 0.24, 0, 0, TAU); c.fill();
    putWH(c, stalkSpr(rgb), x, y + T * 0.5 * s + (h - T * 0.5) / 2, T * 0.45 * s, h, 0.9);   // (its stalk down into the shallows)
    lit(c, () => gla(c, x, y + T * 0.1, rx * (1.4 + 1.4 * k), rgb, 0.18 + 0.55 * k));
    if (!pput(c, cheadSpr(L, v), x, y, T * s * 1.3, 1, 0, 1 - 0.1 * k, 1 + 0.05 * k)) { c.fillStyle = rgba(rgb, 0.9); c.beginPath(); c.ellipse(x, y + rx * 0.2, rx, rx * 0.5, 0, 0, TAU); c.fill(); }
    if (k > 0.04) { for (let i = 0; i < 2; i++) { const f = clamp((1 - k) + i * 0.25, 0, 1); putWH(c, ringSpr(rgb), x, y + T * 0.08, rx * (2.2 + 2.6 * f), rx * (0.9 + 1.0 * f), (1 - f) * 0.9); }   // (it rings: chimes of its light going out)
      c.fillStyle = rgba(WHT, 1); for (let i = 0; i < 3; i++) { const f = 1 - k, an = ph + i * 2.1; twinkle(c, x + Math.cos(an) * rx * 0.7, y - T * (0.2 + 0.9 * f) - i * T * 0.12, T * (0.08 + 0.04 * k), k); } }
    else if (mv) { c.fillStyle = rgba(WHT, 1); const a = t * 1.1 + ph; twinkle(c, x + Math.cos(a) * rx * 0.5, y - T * 0.1, T * 0.05, 0.3 + 0.4 * Math.sin(a * 2)); } };
  /* its end: a disc of pale glass sand ringed with small heads of glass coral, each its own colour */
  const cendSpr = L => paint('cend', L, [-1.25, -0.95, 1.25, 0.45], (K, S, X, A) => { const sd = 2351;
    K.contact(S, 0, 0.05, 1.1, 0.36, 0.5);
    X.disc(K, S, 0, -0.06, 0.82, 0.28, (dx, dy, r) => { A.sandM(dx * 3, dy * 3, sd, 'ref', 1.12); const M = K.M; M.cc = 0.6; if (Math.abs(r - 0.62) < 0.03) { M.r *= 0.8; M.g *= 0.9; } }, { bv: 0.2 }); S.unlock();
    for (let i = 0; i < 7; i++) { const a = (i + 0.3) / 7 * TAU, x = Math.cos(a) * 0.86, y = -0.06 + Math.sin(a) * 0.86 * 0.34, col = HF[CH[i % 6]], r = 0.13 + 0.04 * hh(i, 1, 3);
      X.lump(K, S, x, y - r * 0.45, r, r * 0.72, { amp: 0.1, fr: 2.4, sd: sd + i, bump: 0.3, leaf: 9, mat: (dx, dy, ao, e, nz, wx, wy) => { A.glassM(col, 0.85, wx * 4, wy * 4, sd + i, 0.14); const ridge = Math.abs(Math.sin(wx * 30 + K.vn(wx * 9, wy * 9) * 5)); if (ridge < 0.25) { K.M.r *= 0.65; K.M.g *= 0.65; K.M.b *= 0.7; } } }); S.unlock(); } });
  XR.ends.coral = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), S = st0(E, dev), k = Math.max(S.ch, S.ld);
    if (!pput(c, cendSpr(L), x, y + T * 0.04, T * 0.9)) plain(c, x, y, T, GLS, '#DFF4F6');
    lit(c, () => { gla(c, x, y - T * 0.08, T * (0.7 + 0.6 * k), WHT, 0.12 + 0.4 * k); if (mv) for (let i = 0; i < 7; i++) { const a = (i + 0.3) / 7 * TAU, p = 0.5 + 0.5 * Math.sin(t * 2.2 - i * 0.9 + E.x); gla(c, x + Math.cos(a) * T * 0.77, y - T * 0.12 + Math.sin(a) * T * 0.26, T * 0.3, HUE[CH[i % 6]], 0.25 * p + 0.3 * k); } }); };   // (the heads chiming round in turn)

  /* ======================= lens: the great lens (the Prism Reefs, djump) ======================= */
  /* a stand of reef stone, a gold post and fork, a great round lens of clear glass in a pale gold ring, tilted up to the sky */
  const LCY = -1.42;
  const lensSpr = L => paint('lens', L, [-1.15, -2.0, 1.15, 0.45], (K, S, X, A) => { const sd = 2401, R = K.R1(sd);
    K.contact(S, 0, 0.05, 1.0, 0.34, 0.55);
    sprig(K, A, X, S, 0.64, 0.0, 0.26, 2411, 4, true);
    reefStone(K, A, X, S, 0, -0.12, 0.62, 0.22, sd, 1.04); S.unlock();
    K.rev(S, 0, -0.2, h => 0.075 + (h < 0.08 ? 0.05 : 0) + (Math.abs(h - 0.42) < 0.04 ? 0.025 : 0), 0, 0.62, { mat: (u, h) => brassR(K, u * 4, h * 4, sd) }); S.unlock();
    for (const s of [-1, 1]) { K.tube(S, [[0, -0.8], [s * 0.36, -0.86], [s * 0.66, -1.04], [s * 0.7, LCY + 0.02]], 0.04, 0.032, (t, s2) => brassR(K, t * 4, s2, sd + 1)); } S.unlock();
    X.disc(K, S, 0, LCY, 0.64, 0.4, (dx, dy, r) => { const M = K.M, hl = Math.hypot(dx + 0.35, dy + 0.4); A.glassM([0.82, 0.96, 1.0], 0.25, dx * 2, dy * 2, sd, 0.08 + 0.1 * (1 - r)); M.r *= 0.85; M.g *= 0.9; if (hl < 0.25) { M.r += 0.4; M.g += 0.4; M.b += 0.4; } const ring = Math.abs(r - 0.55); if (ring < 0.03) { M.r += 0.08; M.g += 0.1; M.b += 0.12; } }, { bv: 0.3, dome: 0.4 }); S.unlock();
    { const P = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU; P.push([Math.cos(a) * 0.66, LCY + Math.sin(a) * 0.42]); } K.tube(S, P, 0.05, 0.05, (t, s2) => { brassR(K, t * 12, s2, sd + 2); if (((t * 32) % 1) < 0.18) K.M.ao *= 0.8; }); S.unlock(); }
    for (const s of [-1, 1]) K.ball(S, s * 0.7, LCY + 0.02, 0.07, 0.07, (dx, dy) => brassR(K, dx, dy, sd + 3)); S.unlock();
    A.rubble(K, S, R, 3, 1.0, sd + 30, (u, vv, s2) => { A.sandM(u, vv, s2, 'ref', 1); K.M.cc = 0.5; }); A.softIn(S, 0, LCY, 0.6, [1, 1, 0.95], 0.2); });
  // a lens in the air (the double jump's rings): its far half (1) or near half (2) of a gold ring, the glass (0)
  const lensRing = (half, lt) => mk('clensr' + half + (lt ? 1 : 0), 2, 2, g => { if (half === 0) { const gr = g.createRadialGradient(0.75, 0.7, 0.05, 1, 1, 0.78); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.35, 'rgba(220,250,255,.22)'); gr.addColorStop(1, 'rgba(160,220,240,.3)'); g.fillStyle = gr; g.beginPath(); g.arc(1, 1, 0.78, 0, TAU); g.fill(); return; }
    g.beginPath(); if (half === 1) g.rect(0, 0, 2, 1); else g.rect(0, 1, 2, 1); g.clip(); const R = 0.8;
    for (const [w, a, cc] of [[0.2, lt ? 0.25 : 0.14, GOLDH], [0.13, 0.5, '40,30,14'], [0.09, 1, lt ? '255,250,230' : GOLD], [0.03, 0.95, WHT]]) { g.strokeStyle = `rgba(${cc},${a})`; g.lineWidth = w; g.beginPath(); g.arc(1, 1, R, 0, TAU); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.9)'; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.beginPath(); g.arc(1 + Math.cos(a) * R, 1 + Math.sin(a) * R, 0.03, 0, TAU); g.fill(); } });
  const lensBeam = (c, x, y, T, k, t, mv) => { const fz = T * (1.55 + (mv ? 0.06 * Math.sin(t * 1.7) : 0)), w = T * 0.55; lit(c, () => { c.fillStyle = rgba(GOLDH, 0.1 + 0.25 * k); c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + w, y); c.lineTo(x, y - fz); c.closePath(); c.fill(); c.fillStyle = rgba(WHT, 0.08 + 0.2 * k); c.beginPath(); c.moveTo(x - w * 0.4, y - T * 0.1); c.lineTo(x + w * 0.4, y - T * 0.1); c.lineTo(x, y - fz); c.closePath(); c.fill();
      c.fillStyle = rgba(GOLDH, 0.05 + 0.15 * k); c.beginPath(); c.moveTo(x, y - fz); c.lineTo(x + w * 0.5, y - fz - T * 1.2); c.lineTo(x - w * 0.5, y - fz - T * 1.2); c.closePath(); c.fill(); gla(c, x, y - fz, T * (0.35 + 0.5 * k), WHT, 0.5 + 0.5 * k); });   // (a cone of light focused to a point, and opening again past it)
    c.fillStyle = rgba(WHT, 1); twinkle(c, x, y - fz, T * (0.1 + 0.08 * k), 0.8); };
  XR.ends.lens = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), st = dev.st || {}, side = sideOf(E, dev), mine = st.at === side, R = riding(X, dev), k = Math.max(mine && st.mode === 'fly' && R ? clamp(1 - (R.u || 0) * 2.5, 0, 1) : 0, !mine ? clamp(st.land || 0, 0, 1) : 0);
    if (!pput(c, lensSpr(L), x, y + T * 0.05, T * 0.9)) { plain(c, x, y, T, GOLD, '#DFF4F6'); return; }
    lensBeam(c, x, y + T * 0.05 + LCY * T * 0.9, T, k, t, mv); };
  const lensRings = (c, X, R, T, t, mv, half) => { const lit0 = R.rings[R.k];
    for (let i = 0; i < R.rings.length; i++) { const rg = R.rings[i];
      if (rg.st === 1) { if (half === 1) continue; const a = clamp((t - rg.t) / 0.45, 0, 1); if (a >= 1) continue; const P = sp(X, rg.x, rg.y, rg.z), px = P[0], py = P[1], w = T * 2.0 * (1 + 1.2 * a); putWH(c, lensRing(0, true), px, py, w, w * 0.42, 1 - a); putWH(c, lensRing(2, true), px, py, w, w * 0.42, 1 - a); putWH(c, lensRing(1, true), px, py, w, w * 0.42, 1 - a); lit(c, () => gla(c, px, py, T * 1.6 * (1 + a), GOLDH, 0.5 * (1 - a)));
        if (mv) { for (let j = 0; j < 8; j++) { const an = j / 8 * TAU, r = w * 0.5 * (0.9 + 0.4 * a); c.fillStyle = rgba(HUE[j % 6], 1); twinkle(c, px + Math.cos(an) * r, py + Math.sin(an) * r * 0.42, T * 0.08, 1 - a); } }   // (the light it caught, split as it breaks)
        continue; }
      const vis = rg.st === 3 ? 1 : rg.st === 0 || rg.st === 2 ? rg.show : 0; if (!(vis > 0.02)) continue; const zz = rg.st === 2 ? rg.z - (t - rg.t) * 2.5 : rg.z, P = sp(X, rg.x, rg.y, zz), px = P[0], py = P[1], lt = rg.open || rg.st === 3, w = T * 2.0 * (lt && mv ? 1 + 0.06 * Math.sin(t * 30) : 1), al = vis * (rg.st === 2 ? 0.45 : 1);
      if (half === 1) { putWH(c, lensRing(1, lt), px, py, w, w * 0.42, al); putWH(c, lensRing(0, lt), px, py, w, w * 0.42, al * 0.8); }
      else { putWH(c, lensRing(2, lt), px, py, w, w * 0.42, al); if (lt) lit(c, () => gla(c, px, py, T * 1.6, GOLDH, 0.45 * vis));
        if (rg === lit0 && rg.open && R.me) { const gx = R.me[0], gy = R.me[1]; for (let k = 0; k < 2; k++) { const f = mv ? (t * 2.5 + k / 2) % 1 : k / 2; putA(c, chevSpr(WHT), lerp(gx, px, 0.25 + 0.5 * f), lerp(gy, py, 0.25 + 0.5 * f), T * 1.4, 0.2, 0.125, 1 - f * 0.6); } } } } };   // (chevrons up toward the lens to jump through)
  const ljTrail = (c, X, R, T) => { if (lowFx() || !R.tr || R.trN < 3 || !R.perf) return; for (let j = 1; j < R.trN; j++) { const i = ((R.trI - 1 - j) % 16 + 16) % 16, k = 1 - j / R.trN, P = sp(X, R.tr[i * 3], R.tr[i * 3 + 1], R.tr[i * 3 + 2] + 0.45); c.fillStyle = rgba(HUE[j % 6], 1); twinkle(c, P[0], P[1], T * (0.08 + 0.12 * k), 0.7 * k); } };
  XR.pl.lens = {
    under(c, X, S, T, R, me, t, mv) { if (R.pl !== 'djump') return false; lensRings(c, X, R, T, t, mv, 1); ljTrail(c, X, R, T);
      if (me && R.ph === 'fly' && R.u < 0.3) { const P = sp(X, R.p.x, R.p.y, 0), px = P[0], py = P[1], sy = X.sy(me.y) - (me.z || 0) * T, a = 1 - R.u / 0.3, s = colSpr(GOLDH); if (s) lit(c, () => { c.globalAlpha = 0.6 * a; c.drawImage(s.cv, px - T * 0.35, sy, T * 0.7, Math.max(1, py - sy - T * 1.2)); c.globalAlpha = 1; }); }   // (the focused light that threw it, still under it)
      return true; },
    over(c, X, S, T, R, me, t, mv) { if (R.pl !== 'djump') return false; R.me = me ? [X.sx(me.x), X.sy(me.y) - (me.z || 0) * T - petH(me) * T] : null; lensRings(c, X, R, T, t, mv, 2); return true; } };
  XR.pfx.lens = (c, X, dev, f, a, T) => { if (f.k !== 4 && !(f.k === 1 && f.big)) return false; const P = sp(X, f.x, f.y, f.z), px = P[0], py = P[1], e = 1 - (1 - a) * (1 - a), n = lowFx() ? 6 : 12; for (let i = 0; i < n; i++) { const an = i / n * TAU + f.t0, r = T * (0.4 + 1.4 * e); c.fillStyle = rgba(HUE[i % 6], 1); twinkle(c, px + Math.cos(an) * r, py + Math.sin(an) * r * 0.6 + e * T * 0.3, T * 0.08, 1 - a); } return false; };
  const WARM_REF = [() => pcBaseSpr('ref', 0), () => pcBaseSpr('ref', 1), () => pcBarrelSpr('ref'), () => remitSpr('ref'), () => rpierSpr('ref'), () => rsledSpr('ref'), () => cendSpr('ref'), () => cheadSpr('ref', 0), () => cheadSpr('ref', 1), () => cheadSpr('ref', 2), () => cheadSpr('ref', 3), () => cheadSpr('ref', 4), () => cheadSpr('ref', 5), () => lensSpr('ref')];

  /* ======================= the Deep's materials ======================= */
  const starM = (K, A, u, v, sd, tone, k) => { A.deepM(u, v, sd, tone || 1, true); const M = K.M, sp2 = K.vn(u * 40 + sd, v * 40); if (sp2 > 0.86) { const q = (sp2 - 0.86) * 7; M.er += 0.9 * q * (k || 1); M.eg += 0.88 * q * (k || 1); M.eb += 1.0 * q * (k || 1); } };   // (indigo, starlit)
  const meteorRock = (K, A, X, S, x, y, rx, ry, sd) => X.lump(K, S, x, y, rx, ry, { amp: 0.18, fr: 2.6, sd, bump: 0.7, leaf: 5, flat: 0.45, mat: (dx, dy, ao, e, nz, wx, wy) => { A.meteorM(wx * 2.2, wy * 2.2, sd, 0.6); if (nz > 0.5) { const M = K.M; M.r += 0.05; M.g += 0.05; M.b += 0.08; } } });
  // a sprig of star coral: indigo branches, their tips lit with stars of the fallen colour
  const starSprig = (K, A, X, S, x, y, sc, sd, flip) => { const T = A.tree(sd, sc, 1.25), f = flip ? -1 : 1; for (const s of T.seg) { K.tube(S, [[x + s[0] * f, y + s[1]], [x + s[2] * f, y + s[3]]], s[4] * 1.7, s[5] * 1.7, (t, s2) => starM(K, A, t * 2 + s[6], s2, sd + s[6], 1.6)); S.unlock(); }
    T.tips.forEach((p, i) => { const col = i % 2 ? F_UN2 : F_UN; K.ball(S, x + p[0] * f, y + p[1], 0.05 * sc + 0.02, 0.05 * sc + 0.02, () => { const M = K.M; M.r = col[0] * 0.7; M.g = col[1] * 0.7; M.b = col[2] * 0.7; M.cc = 0.9; M.rg = 0.15; M.er = col[0] * 0.5; M.eg = col[1] * 0.5; M.eb = col[2] * 0.5; }); }); S.unlock(); };

  /* ======================= whale: the star whale (the Deep, surf) ======================= */
  /* the conch that calls it: a great spiral shell lying on a rock of meteor glass, its mouth pearled with the fallen colour, star coral */
  const conchSpr = L => paint('wconch', L, [-1.15, -1.45, 1.15, 0.45], (K, S, X, A) => { const sd = 3101, R = K.R1(sd);
    K.contact(S, 0, 0.05, 1.05, 0.36, 0.6);
    starSprig(K, A, X, S, -0.62, -0.04, 0.42, 3111, false);
    meteorRock(K, A, X, S, 0.05, -0.15, 0.66, 0.26, sd); S.unlock();
    for (let i = 0; i < 9; i++) { const u = i / 8, x = lerp(-0.48, 0.42, u), y = -0.5 - Math.sin(u * Math.PI) * 0.08 - u * 0.12, r = lerp(0.07, 0.3, u); K.ball(S, x, y, r * 1.05, r * 0.92, (dx, dy) => { const M = K.M, w = K.vn(dx * 3 + i * 3, dy * 3 + sd); M.r = 0.78 + 0.08 * w; M.g = 0.72 + 0.06 * w; M.b = 0.86 + 0.06 * w; M.rg = 0.28; M.cc = 0.6; if (Math.abs(Math.sin(Math.atan2(dy, dx) * 3 + i)) < 0.12) M.ao *= 0.75; if (dy > 0.55) M.ao *= 0.8; }); } S.unlock();   // (its whorls)
    for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI * 0.9 - 0.3, x = -0.42 + i * 0.13, y = -0.62 - Math.sin(i / 6 * Math.PI) * 0.16; X.prism(K, S, x, y, 0.035, 0.025, 0.1, 0.06, a - 0.6, (f, q, wt) => { const M = K.M; M.r = 0.85; M.g = 0.8; M.b = 0.92; M.rg = 0.3; if (f === 1) { M.r *= 0.7; M.g *= 0.7; M.b *= 0.75; } }); } S.unlock();   // (spines along its whorl)
    X.disc(K, S, 0.5, -0.56, 0.2, 0.28, (dx, dy, r) => { A.unseenM(r * 0.8 + dx * 0.3, sd, 0.22); K.M.ao *= 0.55 + 0.45 * r; }, { bv: 0.3, dome: -0.5 }); S.unlock();   // (its mouth)
    A.rubble(K, S, R, 3, 1.0, sd + 30, (u, vv, s2) => A.meteorM(u, vv, s2, 0.4)); });
  /* the whale (faces +x; its feet under its belly's middle): an indigo body full of stars, a pale grooved belly, a pectoral fin, a
     glowing eye; its flukes are their own picture (they beat) */
  const whaleSpr = L => paint('whale', L, [-1.85, -1.1, 1.75, 0.3], (K, S, X, A) => { const sd = 3151, cy = -0.5;
    const body = (t, s2, x) => { if (s2 > 0.3) { const M = K.M, g = Math.abs(Math.sin((x || t) * 34)) < 0.22; M.r = 0.56; M.g = 0.6; M.b = 0.84; M.rg = 0.4; M.cc = 0.4; if (g) M.ao *= 0.66; M.er += 0.06; M.eg += 0.08; M.eb += 0.16; return; } starM(K, A, t * 3, s2 * 2, sd, 1.9, 1.3); const M = K.M; M.er += 0.05; M.eg += 0.07; M.eb += 0.2; M.cc = 0.5; M.rg = 0.35; };   // (indigo full of stars; the belly pale, its grooves)
    const seg = (x0, x1, r0, r1, sk) => { K.tube(S, [[x0, cy - 0.02 * x0], [x1, cy - 0.02 * x1]], r0, r1, (t, s2) => body(sk + t * 0.3, s2, lerp(x0, x1, t))); S.unlock(); };
    seg(-1.62, -1.05, 0.1, 0.2, 0); seg(-1.05, -0.35, 0.2, 0.36, 0.3); seg(-0.35, 0.45, 0.34, 0.44, 0.6); seg(0.45, 1.0, 0.44, 0.42, 0.9);
    K.ball(S, 1.08, cy - 0.02, 0.5, 0.42, (dx, dy) => { body(1.1 + dx * 0.3, dy * 1.1, dx * 2); const M = K.M; if (Math.abs(dy - 0.22 + dx * 0.2) < 0.035 && dx > -0.3) { M.r = 0.06; M.g = 0.06; M.b = 0.18; M.er = 0; M.eg = 0; M.eb = 0.04; } }); S.unlock();   // (its great blunt head, the line of its mouth)
    X.plate(K, S, [[-0.42, cy - 0.3], [-0.2, cy - 0.5], [-0.08, cy - 0.34]], [0, 1, 0.5], 0.03, (px, py) => body(px, -0.6, px)); S.unlock();   // (a low dorsal hump)
    X.plate(K, S, [[0.42, cy + 0.2], [0.66, cy + 0.26], [0.3, cy + 0.62], [-0.05, cy + 0.86], [0.12, cy + 0.5]], [0.25, 1, -0.2], 0.05, (px, py, ao, e) => { const M = K.M; M.r = 0.62; M.g = 0.66; M.b = 0.9; M.rg = 0.4; M.cc = 0.4; M.er = 0.08; M.eg = 0.1; M.eb = 0.2; if (K.vn(px * 20, py * 20 + sd) > 0.75) { M.er += 0.4; M.eg += 0.4; M.eb += 0.5; } }); S.unlock();   // (its long pectoral fin, pale)
    for (let i = 0; i < 6; i++) { const x = 0.75 + i * 0.07 + (i % 2) * 0.03, y = cy - 0.3 - 0.1 * Math.sin(i); K.ball(S, x, y, 0.025, 0.02, () => { const M = K.M; M.r = 0.85; M.g = 0.85; M.b = 1; M.er = 0.5; M.eg = 0.5; M.eb = 0.7; }); } S.unlock();   // (star knobs on its head)
    K.ball(S, 1.2, cy - 0.06, 0.06, 0.055, (dx, dy) => { const M = K.M; M.r = 0.9; M.g = 1; M.b = 1; M.cc = 1; M.rg = 0.05; M.er = 0.5; M.eg = 0.95; M.eb = 0.9; if (Math.hypot(dx - 0.15, dy) < 0.45) { M.r = 0.05; M.g = 0.05; M.b = 0.1; M.er = 0.12; M.eg = 0.35; M.eb = 0.35; } }); S.unlock();
    A.softIn(S, 0.1, cy, 1.5, [0.5, 0.6, 1], 0.14, 0.35); }, { ink: 0.34 });
  const flukeSpr = L => paint('wfluke', L, [-0.95, -0.62, 0.1, 0.62], (K, S, X, A) => { const sd = 3171;
    for (const s of [-1, 1]) X.plate(K, S, [[0.05, 0], [-0.3, s * 0.12], [-0.82, s * 0.55], [-0.62, s * 0.08], [-0.75, 0]], [0, 1, s * -0.3], 0.05, (px, py) => { starM(K, A, px * 3, py * 3, sd, 1.8, 1.2); const M = K.M; M.er += 0.04; M.eg += 0.06; M.eb += 0.18; }); S.unlock(); }, { ink: 0.34 });
  // a drift of star motes (the whale's hops)
  const motesSpr = () => mk('cmotes', 1, 0.8, g => { for (let i = 0; i < 9; i++) { const x = 0.2 + hh(i, 1, 23) * 0.6, y = 0.2 + hh(i, 2, 23) * 0.45, r = 0.05 + hh(i, 3, 23) * 0.07, col = i % 3 === 0 ? UN : i % 3 === 1 ? UN2 : STAR, gr = g.createRadialGradient(x, y, 0, x, y, r * 2.4); gr.addColorStop(0, `rgba(${col},.9)`); gr.addColorStop(0.3, `rgba(${col},.35)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
      g.fillStyle = '#FFFFFF'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? r * 0.25 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); } });
  /* the whale drawn at (x, y) (the seat on its back), facing fx, beating its flukes (b phase), a its alpha */
  const SEAT = [0.1, -0.92];
  const whaleAt = (c, L, x, y, T, fx, b, a, sc0) => { const sc = T * (sc0 || 1), wx = x - fx * SEAT[0] * sc, wy = y - SEAT[1] * sc, ws = whaleSpr(L), fs = flukeSpr(L); c.save(); c.globalAlpha *= a;
    lit(c, () => { puff(c, wx + fx * 0.2 * sc, wy - 0.5 * sc, sc * 2.1, 0.42, '120,140,255'); puff(c, wx + fx * 0.6 * sc, wy - 0.5 * sc, sc * 1.0, 0.25, UN2); });   // (the ghost light round it)
    if (fs) { c.save(); c.translate(wx - fx * 1.6 * sc, wy - 0.47 * sc); c.scale(fx, 1); c.rotate(Math.sin(b) * 0.22); c.scale(1.35, 1.35 * (0.55 + 0.45 * Math.cos(b * 1.0))); const f = sc / fs.P; c.drawImage(fs.cv, -fs.ax * f, -fs.ay * f, fs.cv.width * f, fs.cv.height * f); c.restore(); }
    if (!pput(c, ws, wx, wy, sc, fx)) { c.fillStyle = 'rgba(80,90,170,.8)'; c.beginPath(); c.ellipse(wx, wy - sc * 0.45, sc * 1.4, sc * 0.4, 0, 0, TAU); c.fill(); }
    c.restore(); };
  XR.tracks.whale = (c, X, d, T, t, mv) => { const n = Math.max(10, Math.round(d.len * 2)), lo = lowFx(); c.lineCap = 'round';   // (its course: a faint current of stars through the deep)
    lit(c, () => { c.beginPath(); for (let i = 0; i <= n; i++) { const Z = lpt(d, i / n), p = sp(X, Z.x, Z.y, Z.z), w = mv ? Math.sin(i * 0.9 - t * 1.4) * T * 0.08 : 0; i ? c.lineTo(p[0], p[1] + w) : c.moveTo(p[0], p[1] + w); } c.strokeStyle = rgba('120,140,255', 0.06); c.lineWidth = T * 0.9; c.stroke(); c.strokeStyle = rgba(UN2, 0.1); c.lineWidth = T * 0.18; c.stroke(); });
    const m = Math.max(8, Math.round(d.len * (lo ? 1.4 : 2.8))), off = mv ? (t * 0.05) % (1 / m) : 0; for (let k = 0; k < m; k++) { const u = k / m + off; if (u > 1) continue; const Z = lpt(d, u), p = sp(X, Z.x, Z.y, Z.z), h1 = hh(k, 7, 3), tw = mv ? 0.5 + 0.5 * Math.sin(t * (2 + h1 * 3) + k * 1.7) : 0.7; c.fillStyle = rgba(k % 3 === 0 ? UN2 : k % 3 === 1 ? STAR : UNH, 1); twinkle(c, p[0] + (h1 - 0.5) * T * 0.9, p[1] + (hh(k, 8, 3) - 0.5) * T * 0.3, T * (0.04 + 0.05 * hh(k, 9, 3)), tw * Math.sin(Math.PI * u)); } };
  XR.ends.whale = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), R = riding(X, dev), st = dev.st || {}, side = sideOf(E, dev), ux = uxOf(X, E, dev, x), lo = lowFx();
    const cx = x - ux * T * 0.75; if (!pput(c, conchSpr(L), cx, y + T * 0.02, T * 0.85, ux)) plain(c, x, y, T, UN, '#2A2850');
    lit(c, () => gla(c, cx + ux * T * 0.4, y - T * 0.5, T * 0.5, UN, 0.3 + (mv ? 0.15 * Math.sin(t * 2 + E.x) : 0)));
    if (!R && (st.at || 'a') === side) { const b = mv ? t * 2.2 + E.x : 0.8, bob = mv ? Math.sin(t * 1.1 + E.x) * T * 0.08 : 0, wx = x + ux * T * 0.1, wy = y + T * 0.1 + bob;   // (it waits at the end the pet stands at, its back at the boarding ring)
      whaleAt(c, L, wx, wy, T, ux, b, 0.92, 0.95);
      if (mv && !lo) { const sx = wx + ux * T * 0.9, sy = wy - T * 0.05; for (let i = 0; i < 6; i++) { const f = (t * 0.9 + i / 6) % 1, sp2 = f < 0.6 ? f / 0.6 : 1; c.fillStyle = rgba(i % 2 ? UN2 : STAR, 1); twinkle(c, sx + (hh(i, 1, 5) - 0.5) * T * 0.6 * sp2, sy - T * 1.3 * Math.sin(Math.PI * 0.5 * sp2) + (f > 0.6 ? (f - 0.6) * T * 1.5 : 0), T * 0.06, (1 - f) * 0.9); } } } };   // (a spout of stars from its blowhole)
  UNDER.whale = (c, X, S, T, R, me, t, mv) => { if (R.play !== 'surf') return false; const d = R.dev, L = landOf(X), lo = lowFx();
    surfHops(c, X, R, T, t, d, (c, px, py, pr, b) => { const s = T * (1.0 + 0.4 * pr), bob = mv ? Math.sin(t * 2.4 + b.u * 20) * T * 0.08 : 0; lit(c, () => { gla(c, px, py - s * 0.4 + bob, s * 1.1, UN2, 0.3 + 0.3 * pr); put(c, motesSpr(), px, py - s * 0.35 + bob, s, 0.5, 0.5); }); });   // (a drift of star motes in its way)
    if (!(R.ph === 'enter' || R.ph === 'zoom' || R.ph === 'exit') || !me) return true; const Q = surfAt(X, R, T, me, d), zm = R.ph === 'zoom';
    if (zm && mv && !lo) { for (let k = 0; k < 6; k++) { const f = (t * 1.2 + k / 6) % 1; c.fillStyle = rgba(k % 2 ? UN2 : STAR, 1); twinkle(c, Q.rx + Q.bx * T * (1.4 + 1.6 * f) + (hh(k, 1, 7) - 0.5) * T * 0.6, Q.ry + T * 0.5 + Q.by * T * 0.6 * f - f * T * 0.3, T * 0.07, (1 - f) * 0.8); } }   // (stars shed in its wake)
    whaleAt(c, L, Q.rx, Q.ry + T * 0.08, T, -Q.fx, mv ? t * 3.2 : 0.8, 0.95, 1.0);
    return true; };

  /* ======================= hjelly: the deep jelly (the Deep, flap) ======================= */
  /* its perch: a spire of star coral to its height (v quarter tiles) on a rock of meteor glass, a cup at its top */
  const jperchSpr = (L, v) => paint('jperch' + v, L, [-0.85, -(v / 4 + 0.45), 0.85, 0.45], (K, S, X, A) => { const sd = 3201 + v, H = v / 4, R = K.R1(sd);
    K.contact(S, 0, 0.05, 0.7, 0.24, 0.6);
    meteorRock(K, A, X, S, 0, -0.1, 0.5, 0.2, sd); S.unlock();
    K.rev(S, 0, -0.12, h => 0.13 - 0.04 * h / H + 0.02 * Math.sin(h * 11), 0, H - 0.16, { bump: 0.35, mat: (u, h) => starM(K, A, u * 3, h * 2, sd + 1, 1.5) }); S.unlock();
    for (const [h, s, l] of [[0.35, -1, 0.32], [0.62, 1, 0.26], [0.85, -1, 0.2]]) { if (h * H > H - 0.3) continue; const y0 = -0.12 - h * H; K.tube(S, [[0, y0], [s * l * 0.6, y0 - 0.1], [s * l, y0 - 0.24]], 0.04, 0.02, (t, s2) => starM(K, A, t * 2, s2, sd + 3, 1.6)); K.ball(S, s * l, y0 - 0.26, 0.04, 0.04, () => { const M = K.M, col = s > 0 ? F_UN2 : F_UN; M.r = col[0] * 0.7; M.g = col[1] * 0.7; M.b = col[2] * 0.7; M.er = col[0] * 0.5; M.eg = col[1] * 0.5; M.eb = col[2] * 0.5; M.cc = 0.9; }); } S.unlock();
    K.rev(S, 0, -0.12 - (H - 0.2), h => 0.1 + 0.2 * Math.pow(h / 0.18, 1.5), 0, 0.18, { mat: (u, h) => starM(K, A, u * 3, h * 3, sd + 4, 1.7), top: true, capMat: (x, z, ao, ins, phi, xx, ey) => { const r = Math.hypot(x / 0.3, ey || 0); if (r > 0.82) starM(K, A, x * 3, 0, sd + 5, 1.9); else { A.unseenM(r + x, sd, 0.3); K.M.ao *= 0.6 + 0.4 * r; } } }); S.unlock();
    A.rubble(K, S, R, 3, 0.6, sd + 30, (u, vv, s2) => A.meteorM(u, vv, s2, 0.4)); });
  /* the jelly's bell (2D, baked once): a dome of the fallen colour, pale at its heart, its four gonads and the canals glowing, a frilled
     margin dotted with light (its feet the margin's middle) */
  const bellSpr = () => mk('cjbell', 1.4, 1.0, g => { const cx = 0.7, my = 0.86, rx = 0.6, ry = 0.7;
    let gr = g.createRadialGradient(cx, my - 0.15, 0.05, cx, my, 0.9); gr.addColorStop(0, 'rgba(120,255,230,.35)'); gr.addColorStop(1, 'rgba(120,255,230,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1.4, 1);
    g.beginPath(); g.moveTo(cx - rx, my); g.bezierCurveTo(cx - rx, my - ry * 1.15, cx + rx, my - ry * 1.15, cx + rx, my); for (let i = 12; i >= 0; i--) { const x = cx - rx + i / 12 * rx * 2, y = my + (i % 2 ? 0.05 : -0.01); g.lineTo(x, y); } g.closePath();
    gr = g.createRadialGradient(cx - 0.12, my - 0.45, 0.02, cx, my - 0.2, 0.72); gr.addColorStop(0, 'rgba(255,240,255,.95)'); gr.addColorStop(0.35, 'rgba(240,140,255,.8)'); gr.addColorStop(0.75, 'rgba(200,70,250,.62)'); gr.addColorStop(1, 'rgba(76,255,216,.7)'); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(40,10,60,.75)'; g.lineWidth = 0.025; g.stroke();
    g.strokeStyle = 'rgba(255,220,255,.55)'; g.lineWidth = 0.012; for (let i = 0; i < 8; i++) { const x = cx - rx * 0.85 + i / 7 * rx * 1.7; g.beginPath(); g.moveTo(cx, my - ry * 0.8); g.quadraticCurveTo((cx + x) / 2, my - ry * 0.55, x, my - 0.01); g.stroke(); }   // (its canals)
    for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + (i - 1.5) * 0.55, x = cx + Math.cos(a) * 0.24, y = my - 0.38 + Math.sin(a) * 0.08 + 0.12; gr = g.createRadialGradient(x, y, 0, x, y, 0.12); gr.addColorStop(0, 'rgba(255,200,255,.95)'); gr.addColorStop(1, 'rgba(255,120,240,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 0.1, 0.065, a + Math.PI / 2, 0, TAU); g.fill(); }   // (its four gonads, glowing)
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(cx - 0.2, my - 0.5, 0.16, 0.06, -0.5, 0, TAU); g.fill();
    g.fillStyle = 'rgba(200,255,240,.95)'; for (let i = 0; i < 9; i++) { const x = cx - rx * 0.92 + i / 8 * rx * 1.84; g.beginPath(); g.arc(x, my + 0.015, 0.02, 0, TAU); g.fill(); } });
  /* its tentacles from the margin (bw the bell's half width, px): long fine ones waving, two frilled arms down to the grip */
  const tentacles = (c, x, y, bw, T, t, mv, len, gx, gy, k) => { c.lineCap = 'round'; const n = lowFx() ? 4 : 7;
    for (let i = 0; i < n; i++) { const f = i / (n - 1), x0 = x - bw * 0.85 + f * bw * 1.7, sw = mv ? Math.sin(t * 2.2 + i * 1.3) * T * 0.18 : 0, sw2 = mv ? Math.sin(t * 1.7 + i * 0.9 + 1) * T * 0.25 : 0; c.strokeStyle = rgba(i % 2 ? UN2 : '240,170,255', 0.55); c.lineWidth = Math.max(1, T * 0.025); c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo(x0 + sw, y + len * 0.5, x0 + sw2 + (f - 0.5) * T * 0.3, y + len * (0.85 + 0.15 * hh(i, 1, 3))); c.stroke(); }
    if (gx != null) { for (const s of [-1, 1]) { const x0 = x + s * bw * 0.22, w = mv ? Math.sin(t * 3 + s) * T * 0.06 : 0; c.strokeStyle = rgba(UN, 0.75); c.lineWidth = Math.max(2, T * 0.08); c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo(x0 + s * T * 0.15 + w, (y + gy) / 2, gx + s * T * 0.08, gy); c.stroke(); c.strokeStyle = rgba(UNH, 0.7); c.lineWidth = Math.max(1, T * 0.03); c.stroke(); } }   // (its two frilled arms, held)
    if (k) lit(c, () => gla(c, x, y + len * 0.3, bw * 1.4, UN, 0.15 * k)); };
  const jellyAt = (c, x, y, T, t, mv, fp, sc, held) => { const s = bellSpr(), pul = mv ? 0.04 * Math.sin(t * 2.4) : 0, sx = (1 - 0.22 * fp + pul) * sc, sy = (1 + 0.16 * fp - pul) * sc, bw = 0.6 * T * sx;
    lit(c, () => gla(c, x, y - T * 0.35 * sy, T * (1.0 + 0.6 * fp) * sc, UN, 0.35 + 0.4 * fp));
    tentacles(c, x, y, bw, T, t, mv, T * (1.1 + 0.4 * (1 - fp)) * sc, held ? held[0] : null, held ? held[1] : null, fp);
    if (s) c.drawImage(s.cv, x - 0.7 * T * sx, y - 0.86 * T * sy, 1.4 * T * sx, 1.0 * T * sy); };
  XR.ends.hjelly = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), R = riding(X, dev), side = sideOf(E, dev), away = R && R.from === side && R.ph !== 'exit', fl = flash(dev, E), v = zv(E), H = v / 4, top = y - (H + 0.02) * T;
    if (!pput(c, jperchSpr(L, v), x, y + T * 0.04, T)) plain(c, x, y, T, UN, '#2A2850');
    lit(c, () => gla(c, x, top, T * (0.5 + 0.6 * fl), UN, 0.3 + 0.5 * fl));
    if (!away) { const bob = mv ? Math.sin(t * 1.3 + E.x) * T * 0.06 : 0; jellyAt(c, x, top - T * 0.12 + bob, T, t + E.x, mv, 0, 0.7, null); }
    else if (mv) { c.fillStyle = rgba(UNH, 1); for (let i = 0; i < 3; i++) { const f = (t * 0.7 + i / 3) % 1; twinkle(c, x + Math.sin(i * 2 + t) * T * 0.3, top - f * T * 0.8, T * 0.05, (1 - f) * 0.6); } } };
  const spkTok = (c, x, y, s, lt, i, got, t) => { const rgb = HUE[i % 6], tw = MV() ? 0.85 + 0.15 * Math.sin(t * 9 + i * 2) : 1; put(c, sparkSpr(rgb, lt || got), x, y, s * 1.1 * tw, 0.5, 0.5); };
  XR.pl.hjelly = {
    under(c, X, S, T, R, me, t, mv) { if (!me || !(R.ph === 'zoom' || R.ph === 'enter' || R.ph === 'exit')) return false; const ph = petH(me), gx = X.sx(me.x), gy = X.sy(me.y) - ((me.z || 0) + ph * 0.92) * T, fp = R.fp || 0;
      jellyAt(c, gx, gy - T * 0.42, T, t, mv, fp, 1.0, [gx, gy]);
      if (fp > 0.05 && mv && !lowFx()) { for (let i = 0; i < 4; i++) { const f = 1 - fp + i * 0.1; c.fillStyle = rgba(i % 2 ? UN2 : UNH, 1); twinkle(c, gx + (i - 1.5) * T * 0.3, gy + T * (0.2 + 0.9 * f), T * 0.06, fp); } }   // (light pushed down out of its bell)
      return true; },
    over(c, X, S, T, R, me, t, mv) { if (R.stars) flapStars(c, X, R, T, t, mv, spkTok, i => HUE[i % 6]); return true; },
    token(c, x, y, T, k, lt, t, i) { spkTok(c, x, y, T * k, lt, i || 0, false, t || 0); return true; } };
  XR.pfx.hjelly = (c, X, dev, f, a, T) => { if (f.k !== 3) return false; const P = sp(X, f.x, f.y, f.z); putWH(c, ringSpr(UN), P[0], P[1] + T * 0.3, T * (0.6 + 1.2 * a), T * (0.25 + 0.5 * a), 0.8 * (1 - a)); return true; };

  /* ======================= fall: the colour fall (the Deep, geyser) ======================= */
  /* its basin: a ring of meteor glass round a pool of the lost colours, swirling, star coral at its side */
  const fpoolSpr = L => paint('fpool', L, [-1.35, -0.95, 1.35, 0.5], (K, S, X, A) => { const sd = 3301, R = K.R1(sd), H = 0.28;
    K.contact(S, 0, 0.07, 1.25, 0.42, 0.6);
    starSprig(K, A, X, S, 0.82, -0.02, 0.36, 3311, true);
    K.rev(S, 0, 0, h => 0.74 - 0.06 * h / H, 0, H, { bump: 0.4, mat: (u, h) => { A.meteorM(u * 2.4, h * 3, sd, 0.6); if (h > H - 0.04) { const M = K.M; M.r += 0.06; M.g += 0.05; M.b += 0.1; } }, top: true,
      capMat: (x, z, ao, ins, phi, xx, ey) => { const e = ey || 0, r = Math.hypot(x / 0.68, e); if (r > 0.82) { A.meteorM(x * 4, e * 4, sd + 1, 0.8); return; } const a = Math.atan2(e, x), col = A.hueAt(a / TAU + r * 0.9), M = K.M; M.r = col[0] * 0.7; M.g = col[1] * 0.7; M.b = col[2] * 0.7; M.rg = 0.1; M.cc = 1; M.er = col[0] * (0.25 + 0.3 * (1 - r)); M.eg = col[1] * (0.25 + 0.3 * (1 - r)); M.eb = col[2] * (0.25 + 0.3 * (1 - r)); M.ao *= 0.6 + 0.4 * ss(0.82, 0.4, r); } }); S.unlock();   // (the pool: the colours swirled into it)
    A.rubble(K, S, R, 3, 1.2, sd + 30, (u, vv, s2) => A.meteorM(u, vv, s2, 0.5)); });
  // the fall's column (2D, baked once): six ribbons of colour side by side, a white heart, fading toward its top
  const fcolSpr = () => mk('cfcol', 1, 2, g => { for (let j = 0; j < 6; j++) { const x0 = 0.1 + j * 0.135, gr = g.createLinearGradient(0, 2, 0, 0); gr.addColorStop(0, `rgba(${HUE[j]},.95)`); gr.addColorStop(0.55, `rgba(${HUE[j]},.6)`); gr.addColorStop(1, `rgba(${HUE[j]},0)`); g.fillStyle = gr; g.fillRect(x0, 0, 0.145, 2); }
    const gr = g.createLinearGradient(0, 2, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0.44, 0, 0.12, 2);
    g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 10; i++) g.fillRect(0.12 + hh(i, 1, 4) * 0.76, hh(i, 2, 4) * 1.8, 0.02, 0.12 + hh(i, 3, 4) * 0.15); });
  const fallCol = (c, x, y, w, h, t, mv, a, lo) => { const s = fcolSpr(); if (!s) return; const wob = mv ? Math.sin(t * 6) * 0.06 : 0; putWH(c, s, x, y - h / 2, w * (1 + wob), h, a); lit(c, () => gla(c, x, y - h * 0.35, w * 1.4, UNH, 0.3 * a));
    if (mv) { const n = lo ? 6 : 12; for (let i = 0; i < n; i++) { const f = (t * (0.6 + 0.2 * hh(i, 1, 9)) + i / n) % 1, ff = f * f, px = x + (hh(i, 2, 9) - 0.5) * w * 1.2 + Math.sin(t * 3 + i) * w * 0.1, py = y - h * ff * 1.05; c.fillStyle = rgba(HUE[i % 6], a * (1 - f * 0.7)); c.beginPath(); c.ellipse(px, py, Math.max(1, w * 0.06), Math.max(1.5, w * 0.06 + h * 0.04 * f), 0, 0, TAU); c.fill(); } } };   // (droplets falling up, faster as they climb)
  XR.ends.fall = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), S = st0(E, dev), k = Math.max(S.ch, S.fl), lo = lowFx();
    if (!pput(c, fpoolSpr(L), x, y + T * 0.06, T)) plain(c, x, y, T, UN, '#2A2850');
    const py = y + T * 0.06 - T * 0.32; lit(c, () => gla(c, x, py, T * (0.8 + 0.6 * k), UNH, 0.25 + 0.4 * k));
    if (mv) { c.strokeStyle = rgba(WHT, 0.35 + 0.3 * k); c.lineWidth = Math.max(1, T * 0.025); for (let i = 0; i < 2; i++) { const a0 = t * (1 + 3 * k) + i * Math.PI; c.beginPath(); c.ellipse(x, py, T * 0.42, T * 0.14, 0, a0, a0 + 1.6); c.stroke(); } }   // (the pool swirling, faster as it charges)
    if (!(S.fl && riding(X, dev))) fallCol(c, x, py, T * (0.6 + 0.4 * k), T * (1.7 + 1.6 * k) * (mv ? 0.94 + 0.06 * Math.sin(t * 5 + E.x) : 1), t + E.x, mv, 0.85, lo); };
  UNDER.fall = (c, X, S, T, R, me, t, mv) => { if (R.play !== 'geyser') return false; if (!(R.ph === 'rise' || (R.ph === 'fly' && R.u < 0.25)) || !R.p || !me) return true; const px = X.sx(R.p.x), py = X.sy(R.p.y) + T * 0.06 - T * 0.32, top = R.ph === 'rise' ? (me.z || 0) : (R.H0 || 2) * (1 - R.u * 4), h = Math.max(0.3, top + 0.3) * T, al = R.ph === 'rise' ? 1 : 1 - R.u * 4;
    fallCol(c, px, py, T * 0.95, h, t, mv, al, lowFx());
    if (mv && !lowFx()) { for (let i = 0; i < 10; i++) { const k = (t * 1.1 + i / 10) % 1, a = i * 2.39 + t * 3, r = T * 0.5, xx = px + Math.cos(a) * r, yy = py - h * k + Math.sin(a) * r * 0.3; c.fillStyle = rgba(HUE[i % 6], al); twinkle(c, xx, yy, T * 0.07, al * (1 - k * 0.5)); } }   // (sparks spiralling up round the pet)
    return true; };

  /* ======================= lure: the lure line (the Deep, chain) ======================= */
  /* a spire of star coral to its hook's height (v quarter tiles), knobbed with polyps, its tip bent over (+x) to a glowing bead */
  const lspireSpr = (L, v) => paint('lspire' + v, L, [-0.75, -(v / 4 + 0.5), 0.95, 0.45], (K, S, X, A) => { const sd = 3401 + v, H = v / 4, R = K.R1(sd);
    K.contact(S, 0, 0.05, 0.75, 0.26, 0.6);
    meteorRock(K, A, X, S, 0, -0.12, 0.55, 0.22, sd); S.unlock();
    const P = []; for (let i = 0; i <= 18; i++) { const u = i / 18, bend = ss(0.7, 1, u); P.push([0.06 * Math.sin(u * 7) + bend * 0.5, -0.12 - u * (H - 0.08) + bend * bend * 0.12]); }
    K.tube(S, P, 0.2, 0.05, (t, s2) => { starM(K, A, t * 5, s2, sd + 1, 1.5); const M = K.M, ve = Math.abs(K.vn(t * 9 + sd, s2 * 2) - 0.5); if (ve < 0.03) { M.r = 0.5; M.g = 0.1; M.b = 0.6; M.er += 0.25; M.eb += 0.3; } }); S.unlock();
    for (let i = 0; i < 9; i++) { const q = P[2 + Math.floor(R() * 11)], s = R() < 0.5 ? -1 : 1, r = 0.03 + R() * 0.03; K.ball(S, q[0] + s * (0.08 + R() * 0.06), q[1] + (R() - 0.5) * 0.1, r, r, () => { const M = K.M, col = R() < 0.5 ? F_UN : F_UN2; M.r = 0.4 * col[0]; M.g = 0.4 * col[1]; M.b = 0.4 * col[2] + 0.1; M.er = col[0] * 0.35; M.eg = col[1] * 0.35; M.eb = col[2] * 0.35; M.cc = 0.8; }); } S.unlock();   // (polyps glowing)
    const tp = P[18]; K.ball(S, tp[0] + 0.05, tp[1] + 0.02, 0.06, 0.06, () => { const M = K.M; M.r = 0.3; M.g = 0.9; M.b = 0.8; M.er = 0.3; M.eg = 1.0; M.eb = 0.85; M.cc = 1; }); S.unlock();
    A.rubble(K, S, R, 3, 0.7, sd + 30, (u, vv, s2) => A.meteorM(u, vv, s2, 0.4)); });
  // the lure's bulb (2D, baked once): a ball of sea-green light, a white heart, fine filaments; lt: flaring
  const bulbSpr = lt => mk('cbulb' + (lt ? 1 : 0), 1, 1, g => { let gr = g.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5); gr.addColorStop(0, `rgba(${UN2},${lt ? 0.75 : 0.5})`); gr.addColorStop(0.35, `rgba(${UN2},${lt ? 0.3 : 0.18})`); gr.addColorStop(1, `rgba(${UN2},0)`); g.fillStyle = gr; g.fillRect(0, 0, 1, 1);
    g.strokeStyle = 'rgba(180,255,240,.6)'; g.lineWidth = 0.012; for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.35; g.beginPath(); g.moveTo(0.5 + Math.cos(a) * 0.12, 0.5 + Math.sin(a) * 0.12); g.quadraticCurveTo(0.5 + Math.cos(a) * 0.22, 0.5 + Math.sin(a) * 0.3, 0.5 + Math.cos(a + 0.2) * 0.3, 0.5 + Math.sin(a + 0.2) * 0.34); g.stroke(); }
    gr = g.createRadialGradient(0.46, 0.44, 0.01, 0.5, 0.5, 0.14); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.45, lt ? '#C8FFF2' : '#9CF6E2'); gr.addColorStop(1, 'rgba(40,200,170,.95)'); g.fillStyle = gr; g.beginPath(); g.arc(0.5, 0.5, 0.13, 0, TAU); g.fill(); g.strokeStyle = 'rgba(6,30,40,.8)'; g.lineWidth = 0.02; g.stroke(); });
  const spireOf = (X, dev, E, T) => { const fx = X.sx(E.tx), fy = X.sy(E.ty), O = otherEnd(E, dev), ux = Math.sign(X.sx(O.tx) - fx) || (E === dev.a ? 1 : -1), v = clamp(Math.round(((E.z || 2.3) + 0.4) * 4), 8, 18), H = v / 4; return { fx, fy, ux, v, H, hx: fx + ux * 0.6 * T, hy: fy - (H - 0.02) * T }; };
  XR.ends.lure = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), P = spireOf(X, dev, E, T), R = riding(X, dev), hot = R ? (R.pumped ? 1 : 0.4) : 0;
    if (!pput(c, lspireSpr(L, P.v), P.fx, P.fy, T, P.ux)) { c.fillStyle = '#2A2850'; c.fillRect(P.fx - T * 0.15, P.hy, T * 0.3, P.fy - P.hy); }
    lit(c, () => gla(c, P.hx, P.hy, T * (0.45 + 0.4 * hot), UN2, 0.35 + 0.35 * hot + (mv ? 0.1 * Math.sin(t * 2.6 + E.x) : 0))); };
  const lline = (c, ax, ay, bx, by, sag, T, t, mv, hot) => { c.lineCap = 'round'; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + sag * 2, bx, by); lit(c, () => { c.strokeStyle = rgba(UN2, 0.18 + 0.2 * hot); c.lineWidth = Math.max(2, T * 0.1); c.stroke(); }); c.strokeStyle = rgba('200,255,240', 0.85); c.lineWidth = Math.max(1, T * 0.018); c.stroke();   // (a fine line, faintly lit)
    const n = Math.max(3, Math.round(Math.hypot(bx - ax, by - ay) / (T * 0.55))); for (let i = 1; i < n; i++) { const u = i / n, px = (1 - u) * (1 - u) * ax + 2 * u * (1 - u) * (ax + bx) / 2 + u * u * bx, py = (1 - u) * (1 - u) * ay + 2 * u * (1 - u) * ((ay + by) / 2 + sag * 2) + u * u * by, k = mv ? 0.5 + 0.5 * Math.sin(t * 3 - i * 0.8) : 0.6; c.fillStyle = rgba(i % 2 ? UN2 : UNH, 0.6 + 0.4 * k); c.beginPath(); c.arc(px, py, Math.max(1, T * (0.03 + 0.015 * k + 0.02 * hot)), 0, TAU); c.fill(); } };   // (beads of light along it, a pulse running down)
  XR.zip.lure = (c, X, dev, T, R, me) => { const t = tT(X), mv = MV(), st = dev.st || {}, rd = R && R.dev === dev && R.kind === 'zip' && me, hot = rd && R.pumped ? 1 : 0, lo = lowFx();
    const A = spireOf(X, dev, dev.a, T), B = spireOf(X, dev, dev.b, T), u = clamp(st.u == null ? 0.5 : st.u, 0, 1);
    let gx, gy; if (rd) { gx = X.sx(me.x); gy = X.sy(me.y) - ((me.z || 0) + petH(me) * 0.9) * T; } else { const C = scr(X, cablePt(dev, u)), C0 = scr(X, cablePt(dev, 0)), C1 = scr(X, cablePt(dev, 1)); gx = lerp(A.hx, B.hx, u); gy = lerp(A.hy, B.hy, u) + (C[1] - lerp(C0[1], C1[1], u)) * 0.85 + T * 0.5; }
    const sw = rd ? (R.sway || 0) : mv ? Math.sin(t * 1.5 + dev.a.x) * 0.08 : 0, bx = gx + Math.sin(sw) * T * 0.75, by = gy - Math.cos(sw) * T * 0.75;   // (the bulb over the grip, the stalk between)
    lline(c, A.hx, A.hy, bx, by - T * 0.12, rd ? T * 0.03 : T * 0.08, T, t, mv, hot); lline(c, bx, by - T * 0.12, B.hx, B.hy, rd ? T * 0.03 : T * 0.08, T, t, mv, hot);
    c.lineCap = 'round'; c.strokeStyle = 'rgba(20,16,40,.9)'; c.lineWidth = Math.max(2.5, T * 0.1); c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(gx + Math.sin(sw) * T * 0.2 + T * 0.12, (by + gy) / 2, gx, gy); c.stroke(); c.strokeStyle = 'rgba(130,110,190,1)'; c.lineWidth = Math.max(1.2, T * 0.05); c.stroke();   // (the stalk, the illicium)
    c.strokeStyle = 'rgba(20,16,40,.9)'; c.lineWidth = Math.max(2, T * 0.06); c.beginPath(); c.moveTo(gx - T * 0.22, gy); c.lineTo(gx + T * 0.22, gy); c.stroke(); c.strokeStyle = 'rgba(160,140,220,1)'; c.lineWidth = Math.max(1, T * 0.035); c.stroke();   // (a little grip bar)
    const fk = mv ? 0.9 + 0.1 * Math.sin(t * 5 + dev.a.x) : 1, bs = T * (1.15 + 0.35 * hot) * fk; lit(c, () => gla(c, bx, by, T * (0.9 + 0.7 * hot) * fk, UN2, 0.4 + 0.35 * hot)); put(c, bulbSpr(hot), bx, by, bs, 0.5, 0.5);
    if (mv && hot && !lo) { putWH(c, ringSpr(UN2), bx, by, T * (0.6 + 1.4 * ((t * 1.8) % 1)), T * (0.6 + 1.4 * ((t * 1.8) % 1)), 1 - (t * 1.8) % 1); }
    if (rd && mv && !lo) { c.fillStyle = rgba(UNH, 1); for (let i = 0; i < 4; i++) { const k = (t * 1.3 + i / 4) % 1; twinkle(c, bx + (hh(i, 1, 9) - 0.5) * T * 0.8, by + k * T * 0.9, T * 0.05, (1 - k) * 0.7); } }
    return true; };

  /* ======================= drop: the paint drop (the Deep, bounce) ======================= */
  /* its splash: a puddle of the fallen colour on the stone, its edge rippled, droplets round it */
  const dpudSpr = L => paint('dpud', L, [-1.35, -0.55, 1.35, 0.45], (K, S, X, A) => { const sd = 3501, R = K.R1(sd);
    K.contact(S, 0, 0.05, 1.2, 0.38, 0.5);
    const P = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, r = 0.86 + 0.14 * Math.sin(a * 5 + 1) + 0.06 * Math.sin(a * 11); P.push([Math.cos(a) * r * 0.95, -0.04 + Math.sin(a) * r * 0.33]); }
    X.plate(K, S, P, [0, 0.35, 1], 0.06, (px, py, ao, e) => { A.unseenM(px * 0.4 + py * 0.8, sd, 0.18); const M = K.M; M.cc = 1; M.rg = 0.05; M.ao *= 0.85 + 0.15 * e; }); S.unlock();
    for (let i = 0; i < 9; i++) { const a = R() * TAU, r = 1.0 + R() * 0.25, s = 0.03 + R() * 0.05; K.ball(S, Math.cos(a) * r, -0.04 + Math.sin(a) * r * 0.34, s, s * 0.6, () => { A.unseenM(a, sd + i, 0.2); K.M.cc = 1; K.M.rg = 0.05; }); } S.unlock(); }, { ink: 0.3 });
  /* the drop: a great glossy drop of the fallen colour, round and heavy at its foot, drawn up to a curled tip; stars caught in it */
  const dropSpr = L => paint('drop', L, [-0.78, -1.5, 0.78, 0.22], (K, S, X, A) => { const sd = 3521;
    const prof = h => { if (h < 0.46) { const q = (h - 0.46) / 0.5; return 0.6 * Math.sqrt(Math.max(0, 1 - q * q)); } const q = (h - 0.46) / 0.82; return 0.6 * Math.pow(Math.max(0, 1 - q), 1.45) * (1 - 0.1 * q) * (1 - 0.06 * Math.sin(q * Math.PI)); };
    K.rev(S, 0, 0, prof, 0, 1.26, { mat: (u, h, ao, ins, phi) => { A.unseenM(phi / Math.PI * 0.7 + h * 0.5, sd, 0.2); const M = K.M; M.cc = 1; M.rg = 0.04; const st2 = K.vn(u * 30 + sd, h * 30); if (st2 > 0.9) { M.er += 0.8; M.eg += 0.8; M.eb += 0.9; } } }); S.unlock();
    K.tube(S, [[0, -1.24], [0.06, -1.34], [0.14, -1.36]], 0.035, 0.015, (t, s2) => { A.unseenM(0.9 + t, sd, 0.25); K.M.cc = 1; K.M.rg = 0.05; }); S.unlock();
    A.softIn(S, -0.2, -0.75, 0.3, [1, 1, 1], 0.35); });
  // its crown as it splats (2D, baked once): a ring of paint flung up in spikes, droplets off their tips
  const crownSpr = () => mk('ccrown', 2, 1, g => { const cx = 1, cy = 0.78; for (let i = 0; i < 11; i++) { const a = Math.PI * (1.05 + 0.9 * i / 10), x = cx + Math.cos(a) * 0.62, y = cy + Math.sin(a) * 0.22, h = 0.28 + 0.18 * hh(i, 1, 3), col = i % 2 ? UN : UN2;
      const gr = g.createLinearGradient(x, y, x, y - h); gr.addColorStop(0, `rgba(${col},.95)`); gr.addColorStop(1, `rgba(${UNH},.95)`); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 0.06, y); g.quadraticCurveTo(x - 0.02, y - h * 0.6, x, y - h); g.quadraticCurveTo(x + 0.02, y - h * 0.6, x + 0.06, y); g.closePath(); g.fill(); g.beginPath(); g.arc(x + (hh(i, 2, 3) - 0.5) * 0.06, y - h - 0.06, 0.035, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(30,6,40,.6)'; g.lineWidth = 0.02; g.beginPath(); g.ellipse(cx, cy, 0.62, 0.22, 0, Math.PI, TAU); g.stroke(); });
  const splatSpr = h => mk('csplat' + h, 1, 0.5, g => { g.fillStyle = `rgba(${HUE[h]},.9)`; g.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = (i % 2 ? 0.28 : 0.42) * (0.85 + 0.3 * hh(i, h, 5)); g.lineTo(0.5 + Math.cos(a) * r, 0.25 + Math.sin(a) * r * 0.45); } g.closePath(); g.fill();
    for (let i = 0; i < 5; i++) { const a = hh(i, 3, h) * TAU; g.beginPath(); g.arc(0.5 + Math.cos(a) * 0.46, 0.25 + Math.sin(a) * 0.2, 0.025, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(0.42, 0.2, 0.1, 0.04, 0, 0, TAU); g.fill(); });
  const splats = dev => dev.__spl || (dev.__spl = []);   // ([x, y, hue, t] the splashes it has flung, each on the ground a while)
  XR.ends.drop = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), L = landOf(X), st = dev.st || {}, side = sideOf(E, dev), mine = st.at === side, sq = mine ? clamp(st.sq || 0, 0, 1.4) : 0, ld = !mine ? clamp(st.land || 0, 0, 1) : 0, k = Math.max(sq, ld * 0.8), kk = clamp(k, 0, 1.2);
    if (!pput(c, dpudSpr(L), x, y + T * 0.02, T)) plain(c, x, y, T, UN, '#2A2850');
    for (const q of splats(dev)) { const a = 1 - (t - q[3]) / 7; if (a <= 0 || a > 1.2) continue; const P = sp(X, q[0], q[1], 0); putA(c, splatSpr(q[2]), P[0], P[1], T * 0.9, 0.5, 0.25, Math.min(1, a * 1.5) * 0.85); }   // (the colours it has splashed about, drying away)
    const wob = mv && k < 0.05 ? Math.sin(t * 2.6 + E.x) : 0, sx = 1 + 0.5 * kk + 0.025 * wob, sy = 1 - 0.55 * kk - 0.025 * wob;
    lit(c, () => gla(c, x, y - T * 0.62 * sy, T * (1.1 + 0.5 * kk), UN, 0.22 + 0.3 * kk));
    if (!pput(c, dropSpr(L), x, y - T * 0.02, T * 1.25, 1, 0, sy, sx)) { c.fillStyle = rgba(UN, 0.9); c.beginPath(); c.ellipse(x, y - T * 0.5 * sy, T * 0.55 * sx, T * 0.55 * sy, 0, 0, TAU); c.fill(); }
    if (kk > 0.25) putWH(c, crownSpr(), x, y - T * 0.25 * kk, T * 2 * (0.7 + 0.4 * kk), T * (0.6 + 0.5 * kk), clamp((kk - 0.25) * 2, 0, 1));   // (it splats: a crown of paint flung up round it)
    if (mv) { c.fillStyle = rgba(WHT, 1); twinkle(c, x - T * 0.2 * sx, y - T * 0.85 * sy, T * 0.07, 0.4 + 0.4 * Math.sin(t * 2 + E.x)); } };
  const DROPC = [UN, UN2, '255,150,230'];
  XR.pl.drop = { under(c, X, S, T, R, me, t, mv) { return bounceCue.under(c, X, S, T, R, me, t, mv, ringSpr(UN), UN, 0.1); }, over(c, X, S, T, R, me, t, mv) { return bounceCue.over(c, X, S, T, R, me, t, mv, DROPC); } };
  XR.pfx.drop = (c, X, dev, f, a, T) => { if (f.k !== 1) return false; const P = sp(X, f.x, f.y, f.z), px = P[0], py = P[1] - T * 0.1, e = 1 - (1 - a) * (1 - a), big = f.big ? 1.5 : 1, n = lowFx() ? 5 : 9;
    if (f.__sp !== f.t0) { f.__sp = f.t0; const L = splats(dev), tt = f.t0 || 0, m = f.big ? 4 : 2; for (let i = 0; i < m; i++) { const an = hh(i, (tt * 100) | 0, 3) * TAU, r = 0.8 + hh(i, 2, (tt * 100) | 0) * 0.6; L.push([f.x + Math.cos(an) * r, f.y + Math.sin(an) * r * 0.6, ((tt * 7 | 0) + i * 2) % 6, tt]); } while (L.length > 10) L.shift(); }   // (it leaves splashes of colour round it)
    for (let i = 0; i < n; i++) { const an = i / n * TAU + f.t0 * 3, r = T * (0.5 + 1.3 * e) * big, hz = Math.sin(Math.PI * Math.min(1, a * 1.2)) * T * (0.6 + 0.5 * hh(i, 3, 7)) * big; c.fillStyle = rgba(HUE[i % 6], 1 - a); c.beginPath(); c.arc(px + Math.cos(an) * r, py + Math.sin(an) * r * 0.36 - hz, Math.max(1.5, T * 0.07 * (1 - a * 0.5)), 0, TAU); c.fill(); }   // (blobs of every colour flung out)
    return true; };
  const WARM_DEP = [() => conchSpr('dep'), () => whaleSpr('dep'), () => flukeSpr('dep'), () => jperchSpr('dep', 4), () => jperchSpr('dep', 6), () => fpoolSpr('dep'), () => lspireSpr('dep', 11), () => lspireSpr('dep', 16), () => dpudSpr('dep'), () => dropSpr('dep')];

  /* ---------- the rides in flight (under the pet): chained before 20zzk3e's own ---------- */
  const prevU = XR.under; XR.under = (c, X, S, T, R, me, t, mv) => { if (R && R.dev && CR.has(R.dev.g) && UNDER[R.dev.g]) { let r = false; try { r = UNDER[R.dev.g](c, X, S, T, R, me, t, mv); } catch (e) { r = false; } if (r) return true; } return prevU ? prevU(c, X, S, T, R, me, t, mv) : false; };
  const prevO = XR.over; XR.over = (c, X, S, T, R, me, t, mv) => { if (prevO) { try { prevO(c, X, S, T, R, me, t, mv); } catch (e) {} } if (R && R.dev && OVER[R.dev.g]) { try { OVER[R.dev.g](c, X, S, T, R, me, t, mv); } catch (e) {} } };

  /* ---------- the lights, on the GPU (called from the GL over pass) ---------- */
  const GC = { gbuoy: ['#E2E6F0', 0.5], gull: ['#E8EAF2', 0.3], tide: ['#EEF2F8', 0.3], anchor: ['#FFD68C', 2.2], prsmc: ['#F2FFFF', 0.9], refr: ['#FFFFFF', 0.4], coral: ['#BFF0FF', 0.4], lens: ['#FFF4CE', 1.6], whale: ['#9FB0FF', 0.6], hjelly: ['#E04CFF', 0.6], fall: ['#FFD447', 0.6], lure: ['#4CFFD8', 2.2], drop: ['#E04CFF', 0.5] };   // (each end's light: its colour, its height over the end, tiles)
  const prevG = XR.glow; XR.glow = (Q, X, S, T) => { let n = prevG ? (prevG(Q, X, S, T) || 0) : 0; if (!S || !S.devs || !Q || !Q.glow) return n; const t = tT(X), lo = lowFx(), stl = still();
    for (const d of S.devs) { const gc = GC[d.g]; if (!gc) continue; const st = d.st || {};
      for (const E of [d.a, d.b]) { const sx = X.sx(E.x), sy = X.sy(E.y) - (d.pg === 'flap' ? (E.z || 0.9) * T : 0); if (!onScr(X, sx, sy, T * 3)) continue; const here = st.at === sideOf(E, d), ch = here ? clamp(Math.max(st.charge || 0, st.sq || 0), 0, 1) : 0, br = stl ? 1 : 0.85 + 0.15 * Math.sin(t * 2 + E.x);
        Q.glow(sx, sy - T * gc[1], T * (0.85 + 0.7 * ch), gc[0], (0.12 + 0.3 * ch) * br); n++;
        if (!lo && Q.star) { const k = stl ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.7 + E.x * 5); Q.star(sx + T * 0.25 * Math.sin(E.y), sy - T * (gc[1] + 0.3), T * 0.08, 0.5 * k, '#F4F0FF'); n++; } }
      if ((d.g === 'refr' || d.g === 'whale' || d.g === 'tide') && !lo) { for (let k = 1; k < 4; k++) { const Z = d.g === 'refr' ? zpt(d, k / 4) : lpt(d, k / 4), p = sp(X, Z.x, Z.y, Z.z); if (onScr(X, p[0], p[1], T * 3)) { Q.glow(p[0], p[1], T * 1.2, gc[0], d.g === 'refr' ? 0.12 : 0.06); n++; } } } }
    const R = ride(S), me = X.me; if (R && R.dev && GC[R.dev.g] && me && (R.ph === 'fly' || R.ph === 'zoom' || R.ph === 'rise' || R.ph === 'bnc' || R.kind === 'zip')) { Q.glow(X.sx(me.x), X.sy(me.y) - ((me.z || 0) + 0.4) * T, T * 0.9, GC[R.dev.g][0], 0.18); n++; }
    return n; };

  /* ---------- warm the paintings on the loading screen (the land's rides only), chained onto the rift's preload ---------- */
  const WARM = { gry: [() => poolSpr('gry', 0), () => poolSpr('gry', 1), () => buoySpr('gry', 0), () => buoySpr('gry', 1), () => buoySpr('gry', 2), () => buoySpr('gry', 3), () => gpostSpr('gry', 4), () => gpostSpr('gry', 6), () => jettySpr('gry'), () => boardSpr('gry'), () => lhSpr('gry', 11, false), () => lhSpr('gry', 11, true), () => lhSpr('gry', 15, false), () => lhSpr('gry', 15, true), () => anchorSpr('gry')],
    ref: WARM_REF, dep: WARM_DEP };
  try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.colours; if (Rf && !Rf.__colr) { Rf.__colr = 1; const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) { a = []; } const L = P && P.F ? LOF[P.F.biome] : null; if (!L || !WARM[L] || (P.S && P.S.kind === 'boss')) return a; return a.concat(WARM[L].map(f => () => { try { f(); } catch (e) {} })); }; } } catch (e) {}

  const api = { XR, PST, WARM, CR, get land() { return LAST; }, set land(v) { if (GLK[v]) LAST = v; }, paints: () => PNT.size, sprites: () => SPR.size };
  if (HAS_W) window.COL_RIDES = api;
  return api;
})();
