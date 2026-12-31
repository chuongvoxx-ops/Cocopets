/* ---------- Ancient Forest: navigation (W7). AF_MAP (the pure parts) and the module `map`: the minimap, the big map and
   the forest's HUD pieces (AF_HUD, 30j2). docs/FOREST.md, Corrections, "W7" says what differs from the plan.
     map.interact.offer(o)   a contextual action for this frame (5.3); map.hud.offer(provider) registers one (30j2 says how)
     map.open() close() back() isOpen()   the big map: a sheet over the stage (made here, in script: nothing in body.html)
     engine.mini(c, box)     the minimap's window, asked by the engine's own HUD (H2)
   ONE SOURCE   The map READS: the baked ground (AF.terrain: the same arrays the pet walks on), the survey (AF_DATA), the
     world, the hunt director's cards (hunt.cards(): what may be shown of each boss is the director's decision, not the
     map's), the economy's and the camps' getters. Nothing is pushed into it and it keeps no copy of any state.
   STATIC AND MOVING   The ground is one picture of the region, a pixel a tile, made once a visit from the decoded terrain
     (it never changes). The big map keeps a second picture, the ground and the names laid out for the view it shows, redrawn
     only when the view changes. What moves (the three bosses, ore states, camps, the pet) is read HZ times a second into a
     snapshot and drawn every frame between the last two readings.
   THE BIG MAP AND THE STAGE   While the sheet is open the stage is held exactly as the Team sheet holds it (arc.paused,
     no pause panel), every key and finger is let go first, and the sheet covers the stage: a touch on it has no way to the
     game's canvas, and the keys it does not use are stopped before the stage's own key handler. Back (Esc, Backspace, the
     Back button, a controller's B) closes one layer: a district's view, then the map; play resumes unless the pause panel
     is up. The forest clock does not stop for a sheet (AF-stage 4), so the open map asks the hunt director to carry out
     what has come due each time it reads it (hunt.tick(): the director gives the same forest however it is ticked, W5 1).
   PASS 1 (this file now): the ground, the pet's heading and height, camps, ore, the three bosses in their states (patrol,
     fight, trail head with its last print, search glow, calm arrival, clash); open / close / pan / zoom / a district's
     view / Back. Filters, height slices, clustering, the route-ordered list, boss cards, pins and guidance: pass 2. ---------- */
const AF_MAP = (() => {
  const D = AF_DATA, hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const HZ = 8, MINI_SPAN = 56, S_MAX = 14;
  const EL = { water: '#5BC8F5', ice: '#BFEFFF', earth: '#C9A45C', fire: '#FF8A3D', wind: '#7FE3A8', thunder: '#FFD447', light: '#FF9ACB', dark: '#B48CFF' };
  /* the ground's colours a band (Shorelines, Lower Forest, High Forest): [forest mass, pad, path] ; the rest are one for all */
  const BANDS = [{ mass: [58, 104, 84], pad: [217, 200, 148], path: [240, 228, 186] }, { mass: [28, 74, 54], pad: [134, 184, 112], path: [200, 226, 160] }, { mass: [44, 72, 94], pad: [222, 180, 116], path: [244, 218, 164] }];
  const AIR = [16, 24, 30], WATER = [79, 179, 217], ARENA = [255, 244, 214], PASSAGE = [232, 232, 220], SHELF = [255, 238, 150];
  /* the region's picture, a pixel a tile, from the decoded terrain: RGBA bytes (the caller puts them on a canvas) */
  function pixels(T) {
    const { MW, MH, K, H, secD, bandOf, SW, NOH } = T, N = MW * MH, px = new Uint8ClampedArray(N * 4), Q = T.Q || 4;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const i = y * MW + x, k = K[i], d = secD[(y >> 4) * SW + (x >> 4)] || 0, B = BANDS[bandOf[d] || 0]; let c, f = 1;
      if (k === 0) { c = B.mass; f = 0.92 + ((((x * 73856093) ^ (y * 19349663)) >>> 3) & 7) * 0.012; }   /* (a little grain, so the mass is not a flat fill) */
      else if (k === 8) c = AIR; else if (k === 7) c = WATER;
      else { c = k === 3 ? ARENA : k === 4 ? B.path : k === 5 ? PASSAGE : k === 6 ? SHELF : B.pad;
        const z = d ? D.districts[d - 1] : null, h = H[i]; if (z && h !== NOH) f = 0.8 + 0.3 * clamp((h / Q - z.altM) / Math.max(4, z.riseM), 0, 1); }
      const o = i * 4; px[o] = c[0] * f; px[o + 1] = c[1] * f; px[o + 2] = c[2] * f; px[o + 3] = 255;
    }
    return px;
  }
  /* what a map draws of one boss, from the director's card (hunt.cards()). The director decides what is known: a patrol or
     a fight shows the confirmed arena; a flight a moving head and the last confirmed sign of it, with the crossing; an arrival
     after a flight a broad glow over the sub-area and never the perch; a calm walk the arena it is making for; a contest
     the arena, joined to its rival */
  function bossMark(c) {
    const B = D.bosses[c.sp] || {}, col = EL[B.el] || '#FFFFFF', M = d => { const p = AF.pad(d, 'M'); return p ? { x: p.x, y: p.y, d } : null; };
    const o = { id: c.id, sp: c.sp, name: c.name || B.name || '', col, state: c.state, kind: 'arena', at: null, head: null, last: null, glow: null, with: c.with || null, cross: c.cross || null, d: c.district || c.d || 0, exact: !!c.exact, pinned: !!c.pinned, hp: c.hpMax > 0 ? c.hp / c.hpMax : 1, text: '' };
    const zn = d => { const z = AF.district(d); return z ? z.name : ''; };
    /* the last CONFIRMED sign: where the party last saw it or examined a print (card.confirmed). Not card.lastPrint, the trail's
       newest print: that one runs a step behind the boss, and once it has gone to ground it lies at the very perch */
    const conf = c.confirmed ? { x: c.confirmed.x, y: c.confirmed.y, fl: c.confirmed.fl | 0, d: c.confirmed.d } : null;
    if (c.shown === 'clash') { o.kind = 'clash'; o.at = c.arena ? { x: c.arena.x, y: c.arena.y, d: c.arena.d } : M(c.at || c.d); o.text = 'Clash at ' + ((c.arena && c.arena.name) || zn(o.at ? o.at.d : 0)); }
    else if (c.shown === 'trail') { o.kind = 'trail'; o.head = c.head ? { x: c.head.x, y: c.head.y, fl: c.head.fl | 0, a: c.head.a } : null; o.last = conf; o.at = o.head || M(c.d);
      o.text = c.cross ? (c.cross.done ? 'Crossed into ' : 'Fleeing to ') + zn(c.cross.to) : 'Fleeing'; }
    else if (c.shown === 'search') { o.kind = 'search'; o.glow = c.glow ? { x: c.glow.x, y: c.glow.y, r: c.glow.r, d: c.glow.d } : null; o.last = conf; o.at = o.glow ? { x: o.glow.x, y: o.glow.y, d: o.glow.d } : M(c.at || c.to || c.d); o.text = 'Somewhere near ' + zn(o.at ? o.at.d : c.d); }
    else if (c.shown === 'incoming') { o.kind = 'incoming'; o.at = M((c.sub && c.sub.d) || c.to || c.at || c.d); o.text = 'Heading for ' + zn(o.at ? o.at.d : 0); }
    else { o.kind = c.state === 'engaged' ? 'fight' : 'arena'; o.at = c.arena ? { x: c.arena.x, y: c.arena.y, d: c.arena.d } : M(c.at || c.d); o.text = (o.kind === 'fight' ? 'Fighting at ' : 'At ') + ((c.arena && c.arena.name) || zn(o.at ? o.at.d : 0)); }
    return o;
  }
  /* ---- the view of the big map: s css px a tile, (cx, cy) the tile at the middle of a vw x vh box ---- */
  const fitS = (vw, vh, w, h, k) => Math.min(vw / w, vh / h) * (k || 0.96);
  const sMin = (vw, vh) => fitS(vw, vh, D.MW, D.MH);
  function clampView(v, vw, vh) {
    v.s = clamp(v.s, sMin(vw, vh), S_MAX);
    const hw = vw / 2 / v.s, hh = vh / 2 / v.s;
    v.cx = D.MW <= hw * 2 ? D.MW / 2 : clamp(v.cx, hw, D.MW - hw); v.cy = D.MH <= hh * 2 ? D.MH / 2 : clamp(v.cy, hh, D.MH - hh);
    return v;
  }
  const whole = (vw, vh) => clampView({ s: sMin(vw, vh), cx: D.MW / 2, cy: D.MH / 2 }, vw, vh);
  const fitRect = (vw, vh, r, k) => clampView({ s: fitS(vw, vh, r[2], r[3], k || 0.9), cx: r[0] + r[2] / 2, cy: r[1] + r[3] / 2 }, vw, vh);
  /* zoom by k keeping the tile under the screen point (px, py) where it is */
  function zoomAt(v, k, px, py, vw, vh) { const tx = v.cx + (px - vw / 2) / v.s, ty = v.cy + (py - vh / 2) / v.s, s = clamp(v.s * k, sMin(vw, vh), S_MAX); v.s = s; v.cx = tx - (px - vw / 2) / s; v.cy = ty - (py - vh / 2) / s; return clampView(v, vw, vh); }
  const toScreen = (v, vw, vh, x, y) => [(x - v.cx) * v.s + vw / 2, (y - v.cy) * v.s + vh / 2];
  const toTile = (v, vw, vh, px, py) => [v.cx + (px - vw / 2) / v.s, v.cy + (py - vh / 2) / v.s];
  /* the district whose plot holds a tile (the plots do not overlap), or 0 */
  function districtAt(x, y) { for (const z of D.districts) { const p = z.plot; if (x >= p[0] && x < p[0] + p[2] && y >= p[1] && y < p[1] + p[3]) return z.id; } return 0; }
  /* a mark outside a box is held on its rim, toward where it is: [x, y, outside] */
  function edge(px, py, x0, y0, w, h, pad) { const cx = x0 + w / 2, cy = y0 + h / 2, dx = px - cx, dy = py - cy, hw = w / 2 - pad, hh = h / 2 - pad; if (Math.abs(dx) <= hw && Math.abs(dy) <= hh) return [px, py, false]; const k = Math.min(hw / (Math.abs(dx) || 1e-9), hh / (Math.abs(dy) || 1e-9)); return [cx + dx * k, cy + dy * k, true]; }
  /* the minimap's cut of the region's picture, kept inside it: source and destination rectangles */
  function miniCut(mx, my, span, mm, x0, y0, w, h) {
    let sx = mx - span / 2, sy = my - span / 2, sw = span, sh = span, dx = x0, dy = y0; const k = mm / span;
    if (sx < 0) { dx -= sx * k; sw += sx; sx = 0; } if (sy < 0) { dy -= sy * k; sh += sy; sy = 0; }
    sw = Math.min(sw, (w || D.MW) - sx); sh = Math.min(sh, (h || D.MH) - sy);
    return sw > 0 && sh > 0 ? { sx, sy, sw, sh, dx, dy, dw: sw * k, dh: sh * k } : null;
  }

  /* ---- the marks (Canvas 2D; a shape each, so none is told by colour alone) ---- */
  const ring = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 6.283); };
  /* a boss's head: a disc with two horns; ringed when it is fighting; hollow and dashed when it is only making for a place */
  function drawBossHead(c, x, y, r, col, o) {
    o = o || {}; c.save(); c.translate(x, y); c.lineJoin = 'round';
    if (o.fight) { c.strokeStyle = '#FFFFFF'; c.lineWidth = Math.max(1.5, r * 0.22); c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + (o.t || 0) * 1.5, r0 = r * 1.5, r1 = r * 1.95; c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); } c.stroke(); }
    const horn = sgn => { c.beginPath(); c.moveTo(sgn * r * 0.35, -r * 0.75); c.lineTo(sgn * r * 1.15, -r * 1.45); c.lineTo(sgn * r * 0.95, -r * 0.3); c.closePath(); };
    c.lineWidth = Math.max(1.5, r * 0.3); c.strokeStyle = '#120E1E';
    if (o.hollow) { c.setLineDash([r * 0.5, r * 0.35]); c.strokeStyle = col; c.lineWidth = Math.max(1.5, r * 0.26); ring(c, 0, 0, r); c.stroke(); c.setLineDash([]); horn(-1); c.stroke(); horn(1); c.stroke(); }
    else { horn(-1); c.stroke(); c.fillStyle = col; c.fill(); horn(1); c.stroke(); c.fill(); ring(c, 0, 0, r); c.stroke(); c.fill(); c.fillStyle = '#120E1E'; ring(c, -r * 0.36, -r * 0.05, r * 0.16); c.fill(); ring(c, r * 0.36, -r * 0.05, r * 0.16); c.fill(); }
    c.restore();
  }
  /* a trail's head: an arrow along the way it runs */
  function drawHead(c, x, y, r, col, a) { c.save(); c.translate(x, y); c.rotate(a || 0); c.beginPath(); c.moveTo(r * 1.5, 0); c.lineTo(-r, -r); c.lineTo(-r * 0.45, 0); c.lineTo(-r, r); c.closePath(); c.lineWidth = Math.max(1.5, r * 0.32); c.strokeStyle = '#120E1E'; c.lineJoin = 'round'; c.stroke(); c.fillStyle = col; c.fill(); c.restore(); }
  /* the last confirmed print: a pad and three toes, hollow */
  function drawPrint(c, x, y, r, col) { c.save(); c.translate(x, y); c.lineWidth = Math.max(1.2, r * 0.3); c.strokeStyle = '#120E1E'; c.fillStyle = col; const dot = (px, py, q) => { ring(c, px, py, q); c.stroke(); c.fill(); }; dot(0, r * 0.35, r * 0.55); dot(-r * 0.7, -r * 0.45, r * 0.3); dot(0, -r * 0.8, r * 0.3); dot(r * 0.7, -r * 0.45, r * 0.3); c.restore(); }
  /* the crown of a clash */
  function drawCrown(c, x, y, r) { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(-r, r * 0.6); c.lineTo(-r, -r * 0.5); c.lineTo(-r * 0.45, 0); c.lineTo(0, -r * 0.8); c.lineTo(r * 0.45, 0); c.lineTo(r, -r * 0.5); c.lineTo(r, r * 0.6); c.closePath(); c.lineWidth = Math.max(1.5, r * 0.3); c.strokeStyle = '#120E1E'; c.lineJoin = 'round'; c.stroke(); c.fillStyle = '#FFE9A0'; c.fill(); c.restore(); }
  /* a camp: a tent */
  function drawCamp(c, x, y, r, seen) { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(-r, r * 0.8); c.lineTo(0, -r); c.lineTo(r, r * 0.8); c.closePath(); c.lineWidth = Math.max(1.5, r * 0.28); c.strokeStyle = '#120E1E'; c.lineJoin = 'round'; c.stroke(); c.fillStyle = seen ? '#FFFDF8' : 'rgba(255,253,248,.35)'; c.fill(); c.beginPath(); c.moveTo(0, r * 0.8); c.lineTo(0, -r * 0.1); c.strokeStyle = '#120E1E'; c.lineWidth = Math.max(1, r * 0.2); c.stroke(); c.restore(); }
  /* an ore seam: a diamond, filled in its element's colour when it can be mined, hollow when it is spent; a rich one has a second rim */
  function drawOre(c, x, y, r, col, ready, rich) { c.save(); c.translate(x, y); const dia = q => { c.beginPath(); c.moveTo(0, -q); c.lineTo(q * 0.8, 0); c.lineTo(0, q); c.lineTo(-q * 0.8, 0); c.closePath(); }; if (rich) { dia(r * 1.55); c.lineWidth = 1; c.strokeStyle = ready ? '#FFFFFF' : 'rgba(255,255,255,.4)'; c.stroke(); } dia(r); c.lineWidth = Math.max(1, r * 0.3); c.strokeStyle = '#120E1E'; c.stroke(); if (ready) { c.fillStyle = col; c.fill(); } else { c.fillStyle = 'rgba(18,14,30,.7)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.stroke(); } c.restore(); }
  /* (v636 WAY) a thing to gather: a drop with its leaf in its own colour, hollow while it grows back; a rare one is a star */
  function drawFind(c, x, y, r, col, ready, rare) { c.save(); c.translate(x, y); c.beginPath(); if (rare) for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r * 1.15; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } else c.arc(0, 0, r, 0, 6.283); c.closePath(); c.lineJoin = 'round'; c.lineWidth = Math.max(1, r * 0.5); c.strokeStyle = '#120E1E'; c.stroke(); c.fillStyle = ready ? col : 'rgba(18,14,30,.7)'; c.fill(); if (!ready) { c.lineWidth = 1; c.strokeStyle = rare ? 'rgba(255,214,107,.8)' : 'rgba(255,255,255,.45)'; c.stroke(); } else if (!rare) { c.strokeStyle = '#7CC46E'; c.lineWidth = Math.max(1, r * 0.45); c.beginPath(); c.moveTo(0, -r * 0.8); c.lineTo(r * 0.7, -r * 1.5); c.stroke(); } c.restore(); }
  /* the pet: an arrow the way it heads, white with a dark rim */
  function drawPet(c, x, y, r, a) { c.save(); c.translate(x, y); c.rotate(a || 0); c.beginPath(); c.moveTo(r * 1.35, 0); c.lineTo(-r * 0.9, -r * 0.85); c.lineTo(-r * 0.4, 0); c.lineTo(-r * 0.9, r * 0.85); c.closePath(); c.lineWidth = Math.max(2, r * 0.45); c.strokeStyle = '#120E1E'; c.lineJoin = 'round'; c.stroke(); c.fillStyle = '#FFFFFF'; c.fill(); c.restore(); }
  /* one boss on a map: x, y where its mark goes (already clamped or interpolated by the caller); r the mark's size */
  function drawBoss(c, m, x, y, r, t, calm) {
    if (m.kind === 'trail') drawHead(c, x, y, r, m.col, m.ang);
    else if (m.kind === 'search') { c.save(); c.fillStyle = 'rgba(18,14,30,.82)'; ring(c, x, y, r * 1.15); c.fill(); c.lineWidth = Math.max(1.5, r * 0.24); c.strokeStyle = m.col; c.stroke(); c.fillStyle = '#FFFFFF'; c.strokeStyle = '#120E1E'; c.lineWidth = 2.5; c.font = `800 ${Math.round(r * 1.7)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('?', x, y + r * 0.1); c.fillText('?', x, y + r * 0.1); c.restore(); }
    else if (m.kind === 'incoming') drawBossHead(c, x, y, r, m.col, { hollow: true });
    else drawBossHead(c, x, y, r, m.col, { fight: m.kind === 'fight' || m.kind === 'clash', t: calm ? 0 : t });
  }
  /* a contest: the two heads side by side, the crown over and between them */
  function drawClash(c, a, b, x, y, r, t, calm) { const o = { fight: true, t: calm ? 0 : t }; drawBossHead(c, x - r * 1.45, y, r, a.col, o); if (b) drawBossHead(c, x + r * 1.45, y, r, b.col, o); drawCrown(c, x, y - r * 1.75, r * 0.85); }
  /* the marks of a contest as one: [first, second] by the pair, the second skipped where it comes up */
  function pairOf(list, m) { if (m.kind !== 'clash') return null; const o = list.find(q => q.id === m.with && q.kind === 'clash') || null; return { a: m, b: o, lead: !o || list.indexOf(m) < list.indexOf(o) }; }
  return { drawClash, pairOf, HZ, MINI_SPAN, S_MAX, EL, BANDS, pixels, bossMark, fitS, sMin, clampView, whole, fitRect, zoomAt, toScreen, toTile, districtAt, edge, miniCut, drawBossHead, drawHead, drawPrint, drawCrown, drawCamp, drawOre, drawFind, drawPet, drawBoss };
})();

AF.mod('map', (X, made) => {
  const D = AF.D, me = X.me, g = X.g, World = made.world || null, hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const M = AF_MAP, ARC = typeof arc !== 'undefined' ? arc : null, DOC = typeof document !== 'undefined' ? document : null;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const coarse = (() => { try { return (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0); } catch (e) { return false; } })();
  const calm = () => !!((typeof reduceMotion !== 'undefined' && reduceMotion) || (typeof st !== 'undefined' && st && st.lowFx));
  const font = () => (typeof arcFont !== 'undefined' ? arcFont : 'sans-serif');
  const stats = { baseMs: 0, basePx: 0, snaps: 0, snapMs: 0, miniDraws: 0, miniMs: 0, patches: 0, staticDraws: 0, staticMs: 0, dynDraws: 0, dynMs: 0, opens: 0, taps: 0 };
  let self = null;

  const hud = AF_HUD.create({ W: X.W, H: X.H, me, vehOn: X.vehOn, sfx: X.sfx, sx: X.sx, sy: X.sy, Tz: X.Tz, calm, keyHint: () => !coarse,
    busy: () => !!(g.over || sheet.open || (AF.game && AF.game.carrying && AF.game.carrying())),
    jump: () => (typeof JUMP !== 'undefined' && JUMP.btn ? JUMP.btn : null),
    say: t => { try { X.text(me.x, me.y - 1.2, t, '#CFE2FF', 12); } catch (e) {} } });

  /* ---------- the region's picture (once a visit; given back on leaving) ---------- */
  let base = null;
  function basePic() {
    if (base || !DOC || !AF.terrain) return base; const t0 = now(), T = AF.terrain.get();
    const cv = DOC.createElement('canvas'); cv.width = T.MW; cv.height = T.MH; const c = cv.getContext('2d'), im = c.createImageData(T.MW, T.MH); im.data.set(M.pixels(T)); c.putImageData(im, 0, 0);
    base = cv; stats.baseMs = now() - t0; stats.basePx = T.MW * T.MH; return base;
  }
  /* the minimap's own patch of it: the window and PAD tiles more each way, cut again only when the pet has walked out of the
     middle. What a frame of play draws from is this small picture, never the region's (a browser may hand the whole source
     over to the GPU at every draw) */
  const PAD = 8, patch = { cv: null, x: 0, y: 0, on: false }, PN = M.MINI_SPAN + PAD * 2;
  function patchPic() {
    const pic = basePic(); if (!pic) return null; const X1 = Math.floor(me.x) - PN / 2, Y1 = Math.floor(me.y) - PN / 2;
    if (patch.on && Math.abs(X1 - patch.x) < PAD && Math.abs(Y1 - patch.y) < PAD) return patch.cv;
    if (!patch.cv) { patch.cv = DOC.createElement('canvas'); patch.cv.width = patch.cv.height = PN; }
    const c = patch.cv.getContext('2d'); c.imageSmoothingEnabled = false; c.fillStyle = '#10181E'; c.fillRect(0, 0, PN, PN); c.drawImage(pic, -X1, -Y1); patch.x = X1; patch.y = Y1; patch.on = true; stats.patches++; return patch.cv;
  }

  /* ---------- what moves: read HZ times a second, drawn between the last two readings ---------- */
  const hunt = () => made.hunt || null, eco = () => made.economy || null;
  let heading = me.face < 0 ? Math.PI : 0, snapT = -1e9, snapAcc = 0;
  const S = { t: 0, bosses: [], ore: null, camps: [], clash: null, h: AF_HUD.height(me, World), where: null };
  const was = new Map();   /* a boss's mark at the reading before, by id */
  function snap(t) {
    const t0 = now(), prev = new Map(); for (const b of S.bosses) prev.set(b.id, b);
    const H = hunt(); let cards = []; if (H && H.cards) { try { cards = H.cards() || []; } catch (e) { cards = []; } }
    was.clear(); const list = [];
    for (const c of cards) { const m = M.bossMark(c), p = prev.get(m.id); if (!m.at) continue;
      m.x = m.at.x; m.y = m.at.y; m.x0 = p && p.kind === m.kind ? p.x : m.x; m.y0 = p && p.kind === m.kind ? p.y : m.y;
      m.ang = m.head && m.head.a != null ? m.head.a : hyp(m.x - m.x0, m.y - m.y0) > 0.05 ? Math.atan2(m.y - m.y0, m.x - m.x0) : p ? p.ang || 0 : 0;
      m.moving = m.kind === 'trail' && hyp(m.x - m.x0, m.y - m.y0) > 1e-3; list.push(m); }
    S.bosses = list; S.clash = null; if (H && H.clash) { try { S.clash = H.clash(); } catch (e) {} }
    /* ore: the 144 seams, where they stand (the survey), whether each can be mined now (the economy's getter; ready until it lands) */
    const E = eco(), sites = typeof AF_ECON !== 'undefined' && AF_ECON.sites ? AF_ECON.sites() : AF.sites(); S.way = made.way && made.way.marks ? made.way.marks() : null; S.trials = made.trials && made.trials.marks ? made.trials.marks() : null; /* (30t3) */ if (!S.ore) S.ore = sites.map(s => ({ ix: s.ix, x: s.x, y: s.y, d: s.d, col: M.EL[s.el] || '#FFFFFF', rich: s.rich, ready: true, dueAt: 0 }));
    if (E && E.site) for (const o of S.ore) { try { const q = E.site(o.ix); if (q) { o.ready = q.ready !== false; o.dueAt = q.dueAt || 0; } } catch (e) {} }
    S.camps = AF.camps ? AF.camps.list.map(cp => ({ d: cp.d, x: cp.x, y: cp.y, name: cp.name, seen: !!AF.camps.seen(cp.d) })) : [];
    S.h = AF_HUD.height(me, World); try { S.where = World && World.where ? World.where(me.x, me.y) : null; } catch (e) { S.where = null; }
    S.t = t; snapT = t; stats.snaps++; stats.snapMs += now() - t0;
  }
  /* where a boss's mark is drawn at wall time t: between the reading before and the last one */
  const lerpK = t => clamp((t - snapT) * M.HZ / 1000, 0, 1);
  const posOf = (m, k) => (m.moving ? [m.x0 + (m.x - m.x0) * k, m.y0 + (m.y - m.y0) * k] : [m.x, m.y]);

  /* ---------- the minimap (the engine's HUD asks: H2). box = { x0, y0, mm, cell, cx, cy, W, H }; the engine has clipped to it ---------- */
  function mini(c, box) {
    const t0 = now(), pic = patchPic(), span = M.MINI_SPAN, k = box.mm / span, x0 = box.x0, y0 = box.y0, mm = box.mm, t = g.t || 0, lk = lerpK(now());
    const X0 = x => x0 + (x - me.x) * k + mm / 2, Y0 = y => y0 + (y - me.y) * k + mm / 2, inside = (x, y) => Math.abs(x - me.x) <= span / 2 + 1 && Math.abs(y - me.y) <= span / 2 + 1;
    c.fillStyle = '#10181E'; c.fillRect(x0, y0, mm, mm);
    if (pic) { const q = M.miniCut(me.x - patch.x, me.y - patch.y, span, mm, x0, y0, PN, PN); if (q) { const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(pic, q.sx, q.sy, q.sw, q.sh, q.dx, q.dy, q.dw, q.dh); c.imageSmoothingEnabled = sm; } }
    if (S.ore) for (const o of S.ore) if (inside(o.x, o.y)) M.drawOre(c, X0(o.x), Y0(o.y), 3.2, o.col, o.ready, o.rich);
    if (S.way) for (const o of S.way) if (inside(o.x, o.y)) M.drawFind(c, X0(o.x), Y0(o.y), o.rare ? 3.8 : 2.5, o.col, o.ready, o.rare);   /* (v636 WAY) */
    if (S.trials) for (const o of S.trials) if (inside(o.x, o.y)) made.trials.mark(c, o, X0(o.x), Y0(o.y), 4.2, t);   /* (30t3: the challenges) */
    for (const cp of S.camps) { const e = M.edge(X0(cp.x), Y0(cp.y), x0, y0, mm, mm - 15, 6); if (!e[2] || cp.seen) { c.globalAlpha = e[2] ? 0.7 : 1; M.drawCamp(c, e[0], e[1], e[2] ? 3.4 : 4.6, cp.seen); c.globalAlpha = 1; } }
    for (const m of S.bosses) {
      if (m.kind === 'search' && m.glow) { c.save(); c.globalAlpha = 0.2 + (calm() ? 0 : 0.08 * Math.sin(t * 3)); c.fillStyle = m.col; c.beginPath(); c.arc(X0(m.glow.x), Y0(m.glow.y), m.glow.r * k, 0, 6.283); c.fill(); c.restore(); }
      if (m.last && inside(m.last.x, m.last.y)) M.drawPrint(c, X0(m.last.x), Y0(m.last.y), 3, m.col);
      const p = posOf(m, lk), e = M.edge(X0(p[0]), Y0(p[1]), x0, y0, mm, mm - 15, 7);   /* (clear of the height chip) */
      const pr = M.pairOf(S.bosses, m); if (pr && !pr.lead) continue;
      c.globalAlpha = e[2] ? 0.85 : 1; if (pr) M.drawClash(c, pr.a, pr.b, clamp(e[0], x0 + 13, x0 + mm - 13), clamp(e[1], y0 + 12, y0 + mm - 22), e[2] ? 3.6 : 4.6, t, calm()); else M.drawBoss(c, m, e[0], e[1], e[2] ? 3.6 : 5, t, calm()); c.globalAlpha = 1; }
    M.drawPet(c, x0 + mm / 2, y0 + mm / 2, 5, heading);
    /* the height chip: metres over the sea, and a chevron where another walk lies over or under the pet */
    { const h = S.h, hh = 15; c.fillStyle = 'rgba(12,9,26,.78)'; c.fillRect(x0, y0 + mm - hh, mm, hh);
      c.font = `800 10px ${font()}`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#FFFFFF'; c.fillText(h.text, x0 + 5, y0 + mm - hh / 2 + 0.5);
      const cx = x0 + mm - 10, cy = y0 + mm - hh / 2; c.strokeStyle = '#FFE9A0'; c.lineWidth = 1.8; c.lineCap = 'round'; c.lineJoin = 'round';
      if (h.above) { c.beginPath(); c.moveTo(cx - 4, cy - 0.5); c.lineTo(cx, cy - 4.5); c.lineTo(cx + 4, cy - 0.5); c.stroke(); }
      if (h.below) { c.beginPath(); c.moveTo(cx - 4, cy + 0.5); c.lineTo(cx, cy + 4.5); c.lineTo(cx + 4, cy + 0.5); c.stroke(); }
      if (h.fl > 0) { c.fillStyle = '#FFE9A0'; c.textAlign = 'right'; c.fillText('UP', cx - 8, cy + 0.5); } }
    /* (it opens: two small corners say so) */
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0 + 4, y0 + 10); c.lineTo(x0 + 4, y0 + 4); c.lineTo(x0 + 10, y0 + 4); c.moveTo(x0 + mm - 10, y0 + 4); c.lineTo(x0 + mm - 4, y0 + 4); c.lineTo(x0 + mm - 4, y0 + 10); c.stroke();
    stats.miniDraws++; stats.miniMs += now() - t0;
    return true;
  }
  /* the minimap's box on the screen, as the engine lays it out (20b drawHUD), a little wider for the thumb */
  const miniBox = () => { const W = X.W(), mm = Math.min(88, W * 0.24); return { x: W - mm - 18, y: 2, w: mm + 16, h: mm + 16, mm }; };

  /* ---------- the big map: a sheet over the stage ---------- */
  const sheet = { open: false, el: null, cv: null, ctx: null, stat: null, statKey: '', vw: 0, vh: 0, dpr: 1, v: null, to: null, layers: [], sel: 0, ptrs: new Map(), pinch: null, tapAt: null, raf: 0, dirty: true, lastSnap: 0, lastMs: 0, pad: null, keyFn: null, crossT: -9, resumed: 0 };
  const CSS = '.af-map{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;background:#0D1512;color:#FFFDF8;touch-action:none;-webkit-user-select:none;user-select:none}.af-map[hidden]{display:none}'
    + '.af-map-bar{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px;padding:calc(6px + var(--sat,env(safe-area-inset-top,0px))) max(10px,env(safe-area-inset-right,0px)) 6px max(10px,env(safe-area-inset-left,0px));background:#141029;border-bottom:2px solid rgba(255,255,255,.14)}'
    + '.af-map-title{min-width:0}.af-map-title b{display:block;font-family:var(--f-display,inherit);font-weight:400;font-size:17px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.af-map-title small{display:block;font-size:11.5px;color:#D9D3F0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.af-map-btn{min-width:44px;min-height:44px;padding:0 14px;border-radius:14px;border:2px solid rgba(255,255,255,.75);background:#1E183A;color:#FFFDF8;font-weight:800;font-size:14px;line-height:1;font-family:inherit;cursor:pointer}.af-map-btn:focus-visible{outline:3px solid #FFE37A;outline-offset:2px}.af-map-btn:active{background:#34295E}.af-map-btn[disabled]{opacity:.45}'
    + '.af-map-chip{position:absolute;left:max(10px,env(safe-area-inset-left,0px));top:10px;min-height:30px;padding:0 12px;border-radius:15px;background:rgba(20,16,41,.9);border:1.5px solid rgba(255,255,255,.55);font-weight:800;font-size:12.5px;line-height:30px;white-space:nowrap;pointer-events:none}'
    + '.af-map-view{position:relative;flex:1;min-height:0;overflow:hidden}.af-map-view canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none;outline:none}.af-map-view canvas:focus-visible{box-shadow:inset 0 0 0 3px #FFE37A}'
    + '.af-map-zoom{position:absolute;right:max(10px,env(safe-area-inset-right,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));display:grid;gap:8px;justify-items:end}.af-map-zoom .af-map-btn{font-size:20px;padding:0 10px}.af-map-zoom .af-map-btn.wide{font-size:13px}'
    + '.af-map-key{position:absolute;left:max(10px,env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));max-width:62%;padding:6px 10px;border-radius:12px;background:rgba(20,16,41,.86);border:1.5px solid rgba(255,255,255,.3);font-size:11.5px;line-height:1.5;pointer-events:none}.af-map-key i{display:inline-block;width:10px;height:10px;margin-right:5px;vertical-align:-1px}';
  function build() {
    if (sheet.el || !DOC) return !!sheet.el; const host = DOC.getElementById('arcade'); if (!host) return false;
    if (!DOC.getElementById('afMapCss')) { const s = DOC.createElement('style'); s.id = 'afMapCss'; s.textContent = CSS; DOC.head.appendChild(s); }
    const el = DOC.createElement('div'); el.className = 'af-map'; el.id = 'afMap'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Map of the Ancient Forest');
    el.innerHTML = '<div class="af-map-bar"><button class="af-map-btn" id="afMapBack" type="button" aria-label="Back">Back</button><div class="af-map-title"><b id="afMapTitle">Ancient Forest</b><small id="afMapSub"></small></div><button class="af-map-btn" id="afMapClose" type="button" aria-label="Close the map">Close</button></div>'
      + '<div class="af-map-view" id="afMapView"><canvas id="afMapCanvas" tabindex="0" role="img" aria-label="The Ancient Forest. Drag to move the map, pinch or scroll to zoom, tap a district to look closer."></canvas>'
      + '<span class="af-map-chip" id="afMapHeight"></span><div class="af-map-key" id="afMapKey" aria-hidden="true"></div>'
      + '<div class="af-map-zoom"><button class="af-map-btn" id="afMapIn" type="button" aria-label="Zoom in">+</button><button class="af-map-btn" id="afMapOut" type="button" aria-label="Zoom out">&minus;</button><button class="af-map-btn wide" id="afMapMe" type="button" aria-label="Centre on your Cocopet">You</button><button class="af-map-btn wide" id="afMapAll" type="button" aria-label="Show the whole region">Whole region</button></div></div>';
    host.appendChild(el); sheet.el = el; sheet.cv = el.querySelector('#afMapCanvas'); sheet.ctx = sheet.cv.getContext('2d');
    const on = (id, fn) => el.querySelector(id).addEventListener('click', e => { e.preventDefault(); fn(); });
    on('#afMapBack', () => self.back()); on('#afMapClose', () => self.close());
    on('#afMapIn', () => zoomBy(1.6)); on('#afMapOut', () => zoomBy(1 / 1.6)); on('#afMapAll', () => wholeRegion()); on('#afMapMe', () => centreOn(me.x, me.y, Math.max(sheet.v.s, 2.4)));
    const cv = sheet.cv, pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {} const p = pt(e); sheet.ptrs.set(e.pointerId, p); sheet.to = null;
      if (sheet.ptrs.size === 1) sheet.tapAt = { x: p[0], y: p[1], t: now(), id: e.pointerId, far: 0 }; else { sheet.tapAt = null; pinchStart(); } });
    cv.addEventListener('pointermove', e => { const q = sheet.ptrs.get(e.pointerId); if (!q) return; if (e.pointerType === 'mouse' && e.buttons === 0) { ptrUp(e); return; } const p = pt(e);
      if (sheet.ptrs.size === 1) { sheet.v.cx -= (p[0] - q[0]) / sheet.v.s; sheet.v.cy -= (p[1] - q[1]) / sheet.v.s; M.clampView(sheet.v, sheet.vw, sheet.vh); if (sheet.tapAt) sheet.tapAt.far = Math.max(sheet.tapAt.far, hyp(p[0] - sheet.tapAt.x, p[1] - sheet.tapAt.y)); sheet.dirty = true; }
      sheet.ptrs.set(e.pointerId, p); if (sheet.ptrs.size >= 2) pinchMove(); });
    const ptrUp = e => { if (!sheet.ptrs.has(e.pointerId)) return; const p = pt(e), tp = sheet.tapAt; sheet.ptrs.delete(e.pointerId); sheet.pinch = null; if (sheet.ptrs.size >= 2) pinchStart();
      if (tp && tp.id === e.pointerId && e.type === 'pointerup' && tp.far < 8 && now() - tp.t < 450) tapMap(p[0], p[1]); sheet.tapAt = null; };
    cv.addEventListener('pointerup', ptrUp); cv.addEventListener('pointercancel', ptrUp); cv.addEventListener('lostpointercapture', ptrUp);
    cv.addEventListener('wheel', e => { e.preventDefault(); const p = pt(e); sheet.to = null; M.zoomAt(sheet.v, Math.exp(-clamp(e.deltaY, -240, 240) * 0.0022), p[0], p[1], sheet.vw, sheet.vh); sheet.dirty = true; }, { passive: false });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('wheel', e => e.preventDefault(), { passive: false });
    /* (nothing that happens on the sheet goes on to the stage or the page) */
    for (const ev of ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'dblclick']) el.addEventListener(ev, e => e.stopPropagation());
    el.querySelector('#afMapKey').innerHTML = '<i style="background:#FFFFFF;clip-path:polygon(100% 50%,0 0,25% 50%,0 100%)"></i>You &nbsp; <i style="background:#FFFDF8;clip-path:polygon(50% 0,100% 100%,0 100%)"></i>Camp &nbsp; <i style="background:#9FD8FF;clip-path:polygon(50% 0,90% 50%,50% 100%,10% 50%)"></i>Ore &nbsp; <i style="background:#FFAA3D;border-radius:50%"></i>Food, herbs &nbsp; <i style="background:#FFD66B;clip-path:polygon(50% 0,64% 34%,100% 38%,72% 62%,82% 100%,50% 78%,18% 100%,28% 62%,0 38%,36% 34%)"></i>Rare food<br><i style="background:#C9A45C;border-radius:50%"></i>Great beast &nbsp; <i style="background:#C9A45C;clip-path:polygon(100% 50%,0 0,30% 50%,0 100%)"></i>Fleeing &nbsp; ? Search';
    return true;
  }
  function pinchStart() { const a = Array.from(sheet.ptrs.values()); if (a.length < 2) { sheet.pinch = null; return; } sheet.pinch = { d: Math.max(8, hyp(a[0][0] - a[1][0], a[0][1] - a[1][1])), mx: (a[0][0] + a[1][0]) / 2, my: (a[0][1] + a[1][1]) / 2 }; }
  function pinchMove() { const a = Array.from(sheet.ptrs.values()), P = sheet.pinch; if (a.length < 2 || !P) return; const d = Math.max(8, hyp(a[0][0] - a[1][0], a[0][1] - a[1][1])), mx = (a[0][0] + a[1][0]) / 2, my = (a[0][1] + a[1][1]) / 2;
    sheet.v.cx -= (mx - P.mx) / sheet.v.s; sheet.v.cy -= (my - P.my) / sheet.v.s; M.zoomAt(sheet.v, d / P.d, mx, my, sheet.vw, sheet.vh); P.d = d; P.mx = mx; P.my = my; sheet.dirty = true; }
  function glide(v) { M.clampView(v, sheet.vw, sheet.vh); if (calm()) { sheet.v = v; sheet.to = null; } else sheet.to = { from: Object.assign({}, sheet.v), v, t0: now(), dur: 260 }; sheet.dirty = true; }
  const zoomBy = k => { const v = Object.assign({}, sheet.to ? sheet.to.v : sheet.v); M.zoomAt(v, k, sheet.vw / 2, sheet.vh / 2, sheet.vw, sheet.vh); glide(v); };
  const centreOn = (x, y, s) => glide({ s: s || sheet.v.s, cx: x, cy: y });
  function title() { if (!sheet.el) return; const top = sheet.layers[sheet.layers.length - 1], z = top && top.d ? AF.district(top.d) : null, here = S.where && S.where.d ? AF.district(S.where.d) : null;
    sheet.el.querySelector('#afMapTitle').textContent = z ? z.name : 'Ancient Forest'; sheet.el.querySelector('#afMapSub').textContent = z ? z.band + ' · ' + z.arena : here ? 'You are in ' + here.name : 'The whole region';
    sheet.el.querySelector('#afMapHeight').textContent = 'You: ' + S.h.text + ' up · ' + S.h.tag + (S.h.above ? ' · a walk above' : '') + (S.h.below ? ' · a walk below' : '');
    sheet.el.querySelector('#afMapBack').setAttribute('aria-label', z ? 'Back to the whole region' : 'Back to the game'); sheet.el.querySelector('#afMapAll').disabled = sheet.layers.length < 2 && Math.abs(sheet.v.s - M.sMin(sheet.vw, sheet.vh)) < 1e-6; }
  /* a district's own view: one layer deeper; Back returns to the view it was opened from */
  function focus(d) { const z = AF.district(d); if (!z) return false; const top = sheet.layers[sheet.layers.length - 1];
    if (top.d) { top.d = d; } else sheet.layers.push({ d, from: Object.assign({}, sheet.to ? sheet.to.v : sheet.v) });
    sheet.sel = d; glide(M.fitRect(sheet.vw, sheet.vh, z.plot, 0.94)); sheet.statKey = ''; title(); return true; }
  /* one action back to the whole region */
  function wholeRegion() { sheet.layers.length = 1; glide(M.whole(sheet.vw, sheet.vh)); sheet.statKey = ''; title(); }
  function tapMap(px, py) { stats.taps++; const t = M.toTile(sheet.v, sheet.vw, sheet.vh, px, py), d = M.districtAt(t[0], t[1]), top = sheet.layers[sheet.layers.length - 1]; if (d && d !== top.d) focus(d); }
  function measure() { const r = sheet.cv.getBoundingClientRect(), vw = Math.max(50, Math.round(r.width)), vh = Math.max(50, Math.round(r.height)), dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    if (vw === sheet.vw && vh === sheet.vh && dpr === sheet.dpr) return false; sheet.vw = vw; sheet.vh = vh; sheet.dpr = dpr; sheet.cv.width = Math.round(vw * dpr); sheet.cv.height = Math.round(vh * dpr);
    if (!sheet.stat) sheet.stat = DOC.createElement('canvas'); sheet.stat.width = sheet.cv.width; sheet.stat.height = sheet.cv.height; sheet.statKey = ''; return true; }
  /* the still layer: the ground and the names for this view. Redrawn only when the view (or the layer) changes */
  function drawStatic() {
    const v = sheet.v, key = v.s.toFixed(4) + '|' + v.cx.toFixed(2) + '|' + v.cy.toFixed(2) + '|' + sheet.vw + 'x' + sheet.vh + '|' + sheet.layers.length + '|' + sheet.sel; if (key === sheet.statKey) return false; sheet.statKey = key;
    const t0 = now(), c = sheet.stat.getContext('2d'), k = sheet.dpr, vw = sheet.vw, vh = sheet.vh, pic = basePic(), top = sheet.layers[sheet.layers.length - 1];
    c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = '#0D1512'; c.fillRect(0, 0, vw, vh);
    const o = M.toScreen(v, vw, vh, 0, 0);
    if (pic) { c.imageSmoothingEnabled = v.s * k < 1.01; c.drawImage(pic, o[0], o[1], D.MW * v.s, D.MH * v.s); c.imageSmoothingEnabled = true; }
    /* the districts: a frame and a name each; the one looked at stands out, the others dim */
    for (const z of D.districts) { const p = z.plot, a = M.toScreen(v, vw, vh, p[0], p[1]), w = p[2] * v.s, h = p[3] * v.s; if (a[0] > vw || a[1] > vh || a[0] + w < 0 || a[1] + h < 0) continue;
      if (top.d && top.d !== z.id) { c.fillStyle = 'rgba(13,21,18,.55)'; c.fillRect(a[0], a[1], w, h); }
      c.lineWidth = z.id === sheet.sel ? 2.5 : 1; c.strokeStyle = z.id === sheet.sel ? '#FFE37A' : 'rgba(255,255,255,.28)'; c.strokeRect(a[0] + 0.5, a[1] + 0.5, w - 1, h - 1);
      const fs = clamp(Math.round(w / 11), 10, 17), name = String(z.id).padStart(2, '0') + ' ' + z.name; c.font = `800 ${fs}px ${font()}`; c.textAlign = 'left'; c.textBaseline = 'top'; c.lineWidth = 3.5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(8,10,14,.9)'; c.fillStyle = '#FFFFFF';
      const tx = clamp(a[0] + 5, 4, Math.max(4, a[0] + w - 60)), ty = clamp(a[1] + 4, 4, Math.max(4, a[1] + h - fs - 4)); c.strokeText(name, tx, ty, Math.max(40, w - 8)); c.fillText(name, tx, ty, Math.max(40, w - 8));
      /* close in: the pads' letters and the arena's name */
      if (v.s >= 2.2) { c.font = `800 ${clamp(Math.round(v.s * 3.2), 10, 15)}px ${font()}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        for (const kk of AF.PADS) { if (kk === z.camp) continue; /* (AF-int: the tent is the mark there) */ const q = z.pads[kk], b = M.toScreen(v, vw, vh, q[0], q[1]); if (b[0] < -20 || b[1] < -20 || b[0] > vw + 20 || b[1] > vh + 20) continue; c.lineWidth = 3; c.strokeStyle = 'rgba(8,10,14,.85)'; c.fillStyle = kk === 'M' ? '#FFE9A0' : '#FFFFFF'; const tx2 = kk === 'M' ? z.arena : kk; c.strokeText(tx2, b[0], b[1] - (kk === 'M' ? z.arenaR * v.s + 9 : 0)); c.fillText(tx2, b[0], b[1] - (kk === 'M' ? z.arenaR * v.s + 9 : 0)); } } }
    stats.staticDraws++; stats.staticMs += now() - t0; return true;
  }
  /* what moves, over the still layer */
  function drawDyn(ms) {
    const t0 = now(), c = sheet.ctx, k = sheet.dpr, v = sheet.v, vw = sheet.vw, vh = sheet.vh, t = ms / 1000, lk = lerpK(ms), cm = calm(), P = (x, y) => M.toScreen(v, vw, vh, x, y), vis = (p, m) => p[0] > -m && p[1] > -m && p[0] < vw + m && p[1] < vh + m;
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(sheet.stat, 0, 0); c.setTransform(k, 0, 0, k, 0, 0);
    if (S.ore && v.s >= 1.5) { const r = clamp(v.s * 1.3, 3, 7); for (const o of S.ore) { const p = P(o.x, o.y); if (vis(p, 10)) M.drawOre(c, p[0], p[1], r, o.col, o.ready, o.rich); } }
    /* (v636 WAY: the finds of the passages; of a rare one the big map tells the place, not whether today it holds anything) */
    if (S.way && v.s >= 1.5) { const r = clamp(v.s * 1.1, 2.6, 6); for (const o of S.way) { const p = P(o.x, o.y); if (vis(p, 10)) M.drawFind(c, p[0], p[1], o.rare ? r * 1.4 : r, o.col, o.rare ? false : o.ready, o.rare); } }
    /* (30t3) the challenges: their marks, and how many of each kind are cleared, at the foot of the page */
    if (S.trials) { const r = clamp(v.s * 2.2, 4.4, 10); for (const o of S.trials) { const p = P(o.x, o.y); if (vis(p, 14)) made.trials.mark(c, o, p[0], p[1], o.kind === 'chest' ? r * 0.8 : r, t); } }
    for (const cp of S.camps) { const p = P(cp.x, cp.y); if (!vis(p, 12)) continue; M.drawCamp(c, p[0], p[1], clamp(v.s * 3, 7, 12), cp.seen); if (cp.seen && v.s >= 1.2) label(c, cp.name, p[0], p[1] + clamp(v.s * 3, 7, 12) + 9, 11); }
    const laid = [];   /* (AF-int: a challenger on its way to an arena that is held stands on the same spot as its holder: its mark goes beside, its words below) */
    for (const m of S.bosses) {
      const q = posOf(m, lk), p = P(q[0], q[1]), r = clamp(v.s * 4, 8, 13);
      if (m.kind === 'search' && m.glow) { const gp = P(m.glow.x, m.glow.y); c.save(); c.globalAlpha = 0.22 + (cm ? 0 : 0.07 * Math.sin(t * 3)); c.fillStyle = m.col; c.beginPath(); c.arc(gp[0], gp[1], Math.max(14, m.glow.r * v.s), 0, 6.283); c.fill(); c.globalAlpha = 0.9; c.setLineDash([6, 5]); c.lineWidth = 2; c.strokeStyle = m.col; c.stroke(); c.restore(); }
      if (m.last) { const lp = P(m.last.x, m.last.y); M.drawPrint(c, lp[0], lp[1], clamp(v.s * 2.4, 5, 8), m.col); }
      const x = p[0], y = p[1], near = v.s >= 0.9 || sheet.layers.length > 1, pr = M.pairOf(S.bosses, m); if (pr && !pr.lead) continue;
      if (pr) { M.drawClash(c, pr.a, pr.b, x, y, r, t, cm); label(c, pr.a.name + (pr.b ? ' v ' + pr.b.name : ''), x, y + r + 12, 12, '#FFE9A0'); if (near) label(c, m.text, x, y + r + 26, 10.5); continue; }
      const nth = laid.filter(q => Math.abs(q[0] - x) < 30 && Math.abs(q[1] - y) < 20).length, dy = nth * (near ? 30 : 15); laid.push([x, y]);
      M.drawBoss(c, m, x + nth * r * 2.1, y, r, t, cm); label(c, m.name, x, y + r + 10 + dy, 12, m.col); if (near) label(c, m.text, x, y + r + 24 + dy, 10.5);
    }
    { const p = P(me.x, me.y), r = clamp(v.s * 3.2, 8, 12); if (!cm) { c.save(); c.globalAlpha = 0.5 * (1 - (t * 0.8) % 1); c.strokeStyle = '#FFFFFF'; c.lineWidth = 2; c.beginPath(); c.arc(p[0], p[1], r + ((t * 0.8) % 1) * 16, 0, 6.283); c.stroke(); c.restore(); }
      M.drawPet(c, p[0], p[1], r, heading); label(c, S.h.text, p[0], p[1] - r - 9, 11); }
    if (S.trials) made.trials.tally(c, 12, 46, vw - 24);   /* (over the names that pass under it) */
    /* a controller's aim: a cross at the middle while its stick is in use */
    if (ms - sheet.crossT < 2500) { c.strokeStyle = '#FFE37A'; c.lineWidth = 2; c.beginPath(); c.moveTo(vw / 2 - 12, vh / 2); c.lineTo(vw / 2 + 12, vh / 2); c.moveTo(vw / 2, vh / 2 - 12); c.lineTo(vw / 2, vh / 2 + 12); c.stroke(); }
    stats.dynDraws++; stats.dynMs += now() - t0;
  }
  function label(c, s, x, y, size, col) { if (!s) return; c.font = `800 ${size}px ${font()}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3.5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(8,10,14,.92)'; c.strokeText(s, x, y); c.fillStyle = col || '#FFFFFF'; c.fillText(s, x, y); }
  /* a controller on the sheet (the stage's own pad reading stops while it is held): the stick or the D-pad moves the map, the
     triggers or the right stick zoom, A looks at the district under the cross, X is the whole region, B is Back, Y closes.
     A button acts when it is let go, and only if it went down while the sheet was open: the press that opened the map
     closes nothing, and nothing is still held when play resumes */
  function padPoll(dt) {
    let p = null; try { if (typeof navigator !== 'undefined' && navigator.getGamepads) for (const q of navigator.getGamepads()) if (q && q.connected !== false && q.buttons) { p = q; break; } } catch (e) { return; }
    if (!p) return; const P = sheet.pad || (sheet.pad = { armed: {}, down: {} }), B = i => !!(p.buttons[i] && p.buttons[i].pressed);
    const rel = i => { const on = B(i); if (!on) { const d = P.down[i]; P.armed[i] = true; P.down[i] = false; return !!d; } if (P.armed[i]) P.down[i] = true; return false; };
    if (rel(1)) { self.back(); return; } if (rel(3)) { self.close(); return; } if (rel(2)) wholeRegion(); if (rel(0)) { const t = M.toTile(sheet.v, sheet.vw, sheet.vh, sheet.vw / 2, sheet.vh / 2), d = M.districtAt(t[0], t[1]); if (d) focus(d); }
    const dz = a => (Math.abs(a) < 0.25 ? 0 : a), ax = dz(+p.axes[0] || 0) + (B(15) ? 1 : 0) - (B(14) ? 1 : 0), ay = dz(+p.axes[1] || 0) + (B(13) ? 1 : 0) - (B(12) ? 1 : 0), zz = (B(7) ? 1 : 0) - (B(6) ? 1 : 0) - dz(+p.axes[3] || 0);
    if (ax || ay || zz) { sheet.to = null; sheet.v.cx += ax * 420 * dt / sheet.v.s; sheet.v.cy += ay * 420 * dt / sheet.v.s; if (zz) M.zoomAt(sheet.v, Math.exp(zz * 1.4 * dt), sheet.vw / 2, sheet.vh / 2, sheet.vw, sheet.vh); else M.clampView(sheet.v, sheet.vw, sheet.vh); sheet.crossT = now(); sheet.dirty = true; }
  }
  function frame(ms) {
    if (!sheet.open) return; sheet.raf = requestAnimationFrame(frame); const dt = Math.min(0.1, Math.max(0, (ms - sheet.lastMs) / 1000)); sheet.lastMs = ms;
    if (ARC && (!ARC.open || ARC.state !== 'play')) { self.close(); return; }      /* (the stage ended under the sheet) */
    if (ARC && !ARC.paused) { self.close(); return; }                               /* (a controller's Start toggled the stage's pause, which the sheet was holding: play is on again, so the sheet goes) */
    padPoll(dt); if (!sheet.open) return;
    if (measure()) { sheet.v = sheet.layers.length > 1 ? M.fitRect(sheet.vw, sheet.vh, AF.district(sheet.layers[sheet.layers.length - 1].d).plot, 0.94) : M.clampView(sheet.v || M.whole(sheet.vw, sheet.vh), sheet.vw, sheet.vh); sheet.dirty = true; }
    if (ms - sheet.lastSnap >= 1000 / M.HZ) { sheet.lastSnap = ms; const H = hunt(); if (H && H.tick) { try { H.tick(); } catch (e) {} } snap(ms); title(); sheet.dirty = true; }
    if (sheet.to) { const q = clamp((ms - sheet.to.t0) / sheet.to.dur, 0, 1), e = q * q * (3 - 2 * q), a = sheet.to.from, b = sheet.to.v; sheet.v = { s: a.s * Math.pow(b.s / a.s, e), cx: a.cx + (b.cx - a.cx) * e, cy: a.cy + (b.cy - a.cy) * e }; if (q >= 1) { sheet.v = b; sheet.to = null; title(); } sheet.dirty = true; }
    const moving = !calm() || S.bosses.some(m => m.moving) || ms - sheet.crossT < 2600;
    const still = drawStatic(); if (still || sheet.dirty || moving) { drawDyn(ms); sheet.dirty = false; }
  }
  /* the keys while the sheet is open: taken before the stage's own handler sees them (a capture listener on the window) */
  function onKey(e) {
    if (!sheet.open) return; const k = e.key, tgt = e.target, onBtn = tgt && tgt.tagName === 'BUTTON';
    e.stopImmediatePropagation();                       /* (no key goes on to the stage: nothing attacks, mines or jumps from here) */
    const pan = (dx, dy) => { sheet.to = null; sheet.v.cx += dx * 60 / sheet.v.s; sheet.v.cy += dy * 60 / sheet.v.s; M.clampView(sheet.v, sheet.vw, sheet.vh); sheet.dirty = true; };
    if (k === 'Escape' || k === 'Backspace') { e.preventDefault(); self.back(); }
    else if (k === 'm' || k === 'M') { e.preventDefault(); self.close(); }
    else if (k === 'ArrowLeft') { e.preventDefault(); pan(-1, 0); } else if (k === 'ArrowRight') { e.preventDefault(); pan(1, 0); } else if (k === 'ArrowUp') { e.preventDefault(); pan(0, -1); } else if (k === 'ArrowDown') { e.preventDefault(); pan(0, 1); }
    else if (k === '+' || k === '=') { e.preventDefault(); zoomBy(1.6); } else if (k === '-' || k === '_') { e.preventDefault(); zoomBy(1 / 1.6); }
    else if (k === '0' || k === 'Home') { e.preventDefault(); wholeRegion(); }
    else if ((k === 'Enter' || k === ' ') && !onBtn) { e.preventDefault(); const t = M.toTile(sheet.v, sheet.vw, sheet.vh, sheet.vw / 2, sheet.vh / 2), d = M.districtAt(t[0], t[1]); if (d) focus(d); }
  }
  const onKeyUp = e => { if (sheet.open && (e.key === 'Escape')) e.stopImmediatePropagation(); };

  self = {
    stats, hud: { offer: p => hud.offer(p), current: () => hud.current(), press: src => hud.press(src || 'api'), btn: () => hud.btn(), stats: hud.stats, providers: () => hud.providers(), height: () => AF_HUD.height(me, World) },
    interact: { offer: o => hud.now(o) },
    /* the big map */
    isOpen: () => sheet.open,
    open() {
      if (sheet.open) return true; if (!DOC || !ARC || !ARC.open || ARC.state !== 'play' || ARC.paused || g.over || me.dead) return false; if (AF.game && AF.game.carrying && AF.game.carrying()) return false; if (!build()) return false;
      try { if (typeof arcReleaseAll === 'function') arcReleaseAll(); } catch (e) {}      /* every finger and key let go: the stick, a held attack */
      ARC.paused = true;                                                                  /* held as the Team sheet holds the stage: no update, no pause panel */
      sheet.open = true; sheet.el.hidden = false; sheet.layers = [{ d: 0 }]; sheet.sel = S.where ? S.where.d || 0 : 0; sheet.ptrs.clear(); sheet.pinch = null; sheet.tapAt = null; sheet.pad = null; sheet.to = null; sheet.vw = sheet.vh = 0; sheet.statKey = '';
      measure(); sheet.v = M.whole(sheet.vw, sheet.vh); sheet.lastMs = now(); sheet.lastSnap = 0; snap(now()); title(); sheet.dirty = true;
      sheet.keyFn = onKey; window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKeyUp, true);
      try { sheet.cv.focus({ preventScroll: true }); } catch (e) {}
      stats.opens++; try { if (X.sfx && X.sfx.boop) X.sfx.boop(); } catch (e) {}
      AF.emit('af:map:open', { target: null }); sheet.raf = requestAnimationFrame(frame); return true;
    },
    close() {
      if (!sheet.open) return false; sheet.open = false; cancelAnimationFrame(sheet.raf); sheet.el.hidden = true; sheet.ptrs.clear(); sheet.layers = [{ d: 0 }];
      window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKeyUp, true); sheet.keyFn = null;
      for (const cv of [sheet.stat, sheet.cv]) if (cv) cv.width = cv.height = 1;   /* (AF-int: the two sheet pictures, 9 to 29 MB, are not held while the map is shut; open() measures again) */
      try { if (DOC.activeElement && sheet.el.contains(DOC.activeElement)) DOC.activeElement.blur(); } catch (e) {}
      /* play resumes as it does after the Team sheet: only if the stage is still in play and the pause panel is not up */
      if (ARC && ARC.open && ARC.state === 'play' && (typeof arcPanel === 'undefined' || arcPanel.hidden)) { ARC.paused = false; ARC.last = now(); sheet.resumed++; }
      snapAcc = 1; AF.emit('af:map:close', { target: null }); return true;
    },
    /* Back: one layer. A district's view returns to the view it was opened from; the map itself closes */
    back() { if (!sheet.open) return false; if (sheet.layers.length > 1) { const top = sheet.layers.pop(); glide(top.from || M.whole(sheet.vw, sheet.vh)); sheet.statKey = ''; title(); try { sheet.cv.focus({ preventScroll: true }); } catch (e) {} return true; } return self.close(); },
    focus: d => (sheet.open ? focus(d) : false), whole: () => { if (sheet.open) wholeRegion(); },
    /* what the maps show now (the tests read it; so can a developer panel) */
    view: () => ({ open: sheet.open, layers: sheet.layers.map(l => l.d), sel: sheet.sel, v: sheet.v ? Object.assign({}, sheet.to ? sheet.to.v : sheet.v) : null, vw: sheet.vw, vh: sheet.vh, dpr: sheet.dpr, gliding: !!sheet.to }),
    marks: () => ({ t: S.t, bosses: S.bosses.map(m => ({ id: m.id, sp: m.sp, name: m.name, kind: m.kind, state: m.state, x: m.x, y: m.y, d: m.d, last: m.last, glow: m.glow, with: m.with, text: m.text })), camps: S.camps.slice(), ore: S.ore ? S.ore.length : 0, height: S.h, heading }),
    miniBox, refresh(t) { snap(t == null ? now() : t); },
    markAt(id, ms) { const m = S.bosses.find(q => q.id === id); return m ? posOf(m, lerpK(ms == null ? now() : ms)) : null; },   /* where a boss's mark is drawn at that moment */
    pictures: () => ({ base: base ? base.width * base.height : 0, still: sheet.stat ? sheet.stat.width * sheet.stat.height : 0, sheet: sheet.cv ? sheet.cv.width * sheet.cv.height : 0 }),
    banner() {}, mark() {},
    engine: { mini },
    start() { snap(now()); },
    update(dt) {
      hud.tick(dt);
      const v = hyp(me.vx || 0, me.vy || 0); if (v > 0.4) heading = Math.atan2(me.vy, me.vx);
      snapAcc += dt; if (snapAcc >= 1 / M.HZ) { snapAcc = 0; snap(now()); }
    },
    drawHud(c) { hud.draw(c); },
    /* a touch on the stage: the interact button and the minimap take their own (before the engine's Jump, Dodge, stick and attack) */
    tap(x, y) {
      if (hud.hit(x, y)) { hud.press('touch'); return true; }
      const b = miniBox(); if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { self.open(); return true; }
      return false;
    },
    /* G / a controller's X: the interact action (never Jump's key, and Jump never this). M / a controller's Y: the map */
    key(k, on) { if (k === 'act') { if (on) hud.press('key'); return true; } if (k === 'map') { if (on) self.open(); return true; } return false; },
    destroy() {
      if (sheet.open) { sheet.open = false; try { cancelAnimationFrame(sheet.raf); window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKeyUp, true); } catch (e) {} }
      if (sheet.el) { try { sheet.el.remove(); } catch (e) {} } for (const cv of [base, patch.cv, sheet.stat, sheet.cv]) if (cv) { try { cv.width = cv.height = 1; } catch (e) {} }   /* (the pictures given back with the visit: WebKit's canvas memory) */
      base = patch.cv = null; patch.on = false; sheet.el = sheet.cv = sheet.ctx = sheet.stat = null; hud.clear();
    },
  };
  return self;
});
