/* ---------- (v574 R13S) Rift 13's third door: Sadness · The Rain That Remembers ----------
   The brief (docs/RIFT13-BRIEF.md section 7): a hill town standing in a lake, its roofs just above the waterline, wrapped round one clock
   tower rising through Mirror Lake; in the reflection the town is whole. Layered indigo, blue-grey stone, silver rain, small amber windows.
   ONE MAP (74 x 62 tiles; about 1,200 walkable: 1.5x a Rift 12 dungeon), surfaces:
     0      the last pier (the start, a half-submerged staircase, the little red boat tied to a chimney), the market street arching over
            it, the roofs (planks between them), the slate ridge to the tower, the tower's terraces (the tower itself solid), the window
            sill's broken walkway, the square stone platform at Mirror Lake and the flight winding round the foundations back to the pier
     PI     the underside of the lake: the same market street's paving, rain rising out of its cracks (a well from the roofs)
     PI/2   the wall opposite the market (a jump across the sill's gap); it curves down into the lakebed (a causeway PI/2 -> PI)
     the broad steps curl from the lakebed up to the platform (a causeway PI -> 0)
   Gravity wells (R13.wells): the roofs <-> the lake's underside (a half turn); the window sill <-> the wall (a quarter turn).
   THE BROOD (200), every attack shown first:
     Rainling: steps out of a puddle; leaves a short-lived impression of the pet where it stood ('aim'), splashes it a beat later.
     Hollow Ferryman: rows a small spectral boat in a straight line; ripples show the lane first ('aim'), then it glides ('row'), then
       drifts a moment ('drift').
     Veiled Heron: spreads translucent wings ('aim': a fan marked) and fires a fan of rain with readable gaps; folds low after ('fold').
     Memory Keeper: opens its lantern (a miniature street inside, 'aim'); the lantern throws an expanding ring ('open') with a pocket of
       safety close to the keeper.
   At 200/200 rings of light draw inward across the water to the platform and Yog-Sothoth rises over it (v576 YG: 20zzm9 R13_YOG, its
   fall opens the platform as the way out; its checkpoint starts a retry at the platform with the two hundred still beaten). */
const R13_SAD = (() => {
  if (typeof R13 === 'undefined' || !R13 || !R13.kit) return null;
  const TAU = Math.PI * 2, PI = Math.PI, { wells, say, sfx, calm, ease, cl, lerp, hexA, ell, glowAt } = R13, { grid, put, fillRect, fillDisc, thick, rows } = R13.kit;
  const SP = { INDIGO: '#2A2C5A', INDIGO_D: '#141632', SLATE: '#5A6478', SLATE_HI: '#8A94A8', SLATE_D: '#2E3444', STONE: '#6E7484', RAIN: '#C8D8F0', AMBER: '#FFB648', AMBER_HI: '#FFE2A0',
    RED: '#C8323A', LAKE: '#1A2450', GOLD: '#FFD86A', GHOST: '#9FD0FF', MIST: '#B8C8E8' };

  /* ======================= the map ======================= */
  const SAD = (() => { const W = 74, H = 62, G = grid(W, H, '~'), S = []; for (let y = 0; y < H; y++) S.push(new Array(W).fill(null));
    const surf = (x0, y0, x1, y1, f) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (G[y] && G[y][x] && G[y][x] !== '~' && S[y][x] == null) S[y][x] = f(x, y); };
    const tx = 58, ty = 24;   // the clock tower
    // the last pier and its half-submerged staircase; the market street arching north-east over it
    fillRect(G, 4, 52, 15, 58, '.'); thick(G, 15, 54, 26, 50, 4, '.'); thick(G, 26, 50, 33, 44, 4, '.');
    // the roofs (water between them, planks across)
    fillRect(G, 30, 38, 38, 44, '.'); fillRect(G, 41, 40, 48, 47, '.'); fillRect(G, 32, 29, 40, 35, '.');
    thick(G, 38, 42, 41, 43, 2, '='); thick(G, 35, 35, 35, 38, 2, '=');
    // the slate ridge to the tower, the tower's terraces (the tower solid in the middle)
    thick(G, 40, 31, 50, 27, 2, '.'); fillDisc(G, tx, ty, 9.4, '.', 5.4); fillDisc(G, tx, ty, 5.4, '#');
    // the window sill's walkway (broken: it ends over the water)
    thick(G, tx, 14, tx, 9, 2, '.');
    // the wall opposite the market, curving down into the lakebed
    fillRect(G, 30, 3, 40, 13, '.'); thick(G, 24, 8, 30, 8, 3, '=');
    // the underside of the lake: the market street's paving
    fillRect(G, 4, 3, 24, 14, '.');
    // the broad steps curling from the lakebed up to the platform; the platform; the flight round the foundations to the pier
    thick(G, 11, 14, 11, 22, 3, '='); fillRect(G, 5, 23, 19, 35, '.'); thick(G, 12, 35, 10, 45, 3, '.'); thick(G, 10, 45, 9, 52, 3, '.');
    // the marks: the start, the wells, the platform's centre, the red boat, the clock
    put(G, 9, 56, 'S');
    put(G, 34, 41, 'a'); put(G, 12, 8, 'b');      // the roofs -> the lake's underside (a half turn)
    put(G, tx, 10, 'c'); put(G, 35, 9, 'd');      // the window sill -> the wall (a quarter turn)
    put(G, 12, 29, 'Y'); put(G, 5, 53, 'B');
    surf(4, 3, 24, 14, () => PI);
    surf(25, 6, 29, 10, x => lerp(PI, PI / 2, cl((x - 24) / 6, 0, 1)));
    surf(30, 3, 40, 13, () => PI / 2);
    surf(9, 15, 13, 22, (x, y) => lerp(PI, 0, cl((y - 14) / 8, 0, 1)));
    surf(0, 0, W - 1, H - 1, () => 0);
    const Q = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (S[y][x] != null) Q.push([x, y]);
    for (let qi = 0; qi < Q.length; qi++) { const [x, y] = Q[qi]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H || S[Y][X] != null) continue; S[Y][X] = S[y][x]; Q.push([X, Y]); } }
    const SA = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) SA[y * W + x] = S[y][x] || 0;
    let walk = 0; for (const r of G) for (const ch of r) if (ch === '.' || ch === '=' || /[a-dSYB]/.test(ch)) walk++;
    return { layout: rows(G), legend: { a: {}, b: {}, c: {}, d: {}, Y: {}, B: {} }, W, H, SA, walk, tower: { x: tx, y: ty } }; })();

  /* ======================= the land ======================= */
  const rnd = s => { let x = s | 0 || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 10000) / 10000; }; };
  // wet blue-grey paving: worn setts, a sheen of standing water, silver rain rings
  function settFloor(c, X, Y, T, h, h2, x, y) { const R = rnd(x * 5113 + y * 7351 + 3); c.save(); c.beginPath(); c.rect(X, Y, T, T); c.clip();
    const n = 2; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j % 2) * 0.5, sx = X + ((i + o) % n) * T / n, sy = Y + j * T / n, sh = (R() - 0.5) * 0.16; c.fillStyle = sh > 0 ? `rgba(200,215,240,${sh})` : `rgba(0,0,10,${-sh})`; c.fillRect(sx + 1, sy + 1, T / n - 2, T / n - 2); c.fillStyle = 'rgba(10,12,28,.35)'; c.fillRect(sx, sy, T / n, Math.max(1, T * 0.025)); c.fillRect(sx, sy, Math.max(1, T * 0.025), T / n); }
    if (R() < 0.35) { c.fillStyle = 'rgba(150,170,220,.13)'; ell(c, X + R() * T, Y + R() * T, T * (0.2 + R() * 0.2), T * 0.08, 0); c.fill(); }
    if (R() < 0.25) { c.strokeStyle = 'rgba(200,216,240,.35)'; c.lineWidth = Math.max(1, T * 0.02); ell(c, X + R() * T, Y + R() * T, T * 0.09, T * 0.05); c.stroke(); }
    if (R() < 0.06) { c.fillStyle = 'rgba(255,182,72,.10)'; c.fillRect(X, Y, T, T); }   // a window's warm light on the stones
    c.restore(); }
  function stoneWall(c, X, Y, T, H2, h, x, lw, B) { const g = c.createLinearGradient(0, Y, 0, Y + H2); g.addColorStop(0, SP.SLATE_HI); g.addColorStop(0.3, SP.SLATE); g.addColorStop(1, SP.SLATE_D); c.fillStyle = g; c.fillRect(X, Y, T + 0.5, H2);
    c.strokeStyle = 'rgba(10,12,28,.35)'; c.lineWidth = Math.max(1, lw * 0.5); for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(X, Y + H2 * k / 4); c.lineTo(X + T, Y + H2 * k / 4); c.stroke(); }
    if ((x * 7) % 5 === 0) { c.fillStyle = SP.AMBER; c.fillRect(X + T * 0.35, Y + H2 * 0.3, T * 0.3, H2 * 0.25); glowAt(c, X + T * 0.5, Y + H2 * 0.42, T * 0.6, SP.AMBER, 0.25); } }
  function plankBridge(c, x, y, X, Y, T, isGap) { const horiz = isGap(x, y - 1) || isGap(x, y + 1); c.fillStyle = '#4A4038'; c.fillRect(X, Y, T, T); c.fillStyle = 'rgba(0,0,0,.35)';
    for (let i = 1; i < 4; i++) { if (horiz) c.fillRect(X + i * T / 4, Y, Math.max(1, T * 0.03), T); else c.fillRect(X, Y + i * T / 4, T, Math.max(1, T * 0.03)); } c.fillStyle = 'rgba(160,180,220,.12)'; c.fillRect(X, Y, T, T); }
  function plankEdge(c, x, y, X, Y, T) { c.fillStyle = '#2A2420'; c.fillRect(X + T * 0.02, Y, T * 0.96, T * 0.12); }
  let LANDS = false;
  function land() { if (LANDS || typeof BIOMES === 'undefined') return; LANDS = true;
    BIOMES.r13sad = { rift: true, tile: 'keep', out: true, ambient: 'motes', hazard: 'laser', gap: 'r13mirror', propN: [0, 1], props: [], darkRGB: '8,10,26', name: 'The Rain That Remembers', dark: 0.16, bg: '#10142C', fog: '#10142C', accent: SP.AMBER, light: SP.AMBER_HI,
      bridgeCol: '#4A4038', deco: SP.RAIN, bridgeFn: plankBridge, bridgeEdge: plankEdge, wallFn: stoneWall, floor: ['#4E5668', '#485062', '#545C70'], grout: '#1A1E2C', hi: '#7A8498', top: '#5A6478', face: '#3A4254', faceD: '#1A1E2C', cliff: '#0C0E1A',
      grade: 'rgba(120,150,255,.035)', wallBand: SP.SLATE_HI, floorFn: settFloor };
    if (typeof BIOME_ORDER !== 'undefined') BIOME_ORDER.push('r13sad');
    if (typeof DARK_COL !== 'undefined') DARK_COL.r13sad = '8,10,26';
    if (typeof ROOM_SHAPES !== 'undefined') ROOM_SHAPES.r13sad = ['oval'];
    // Mirror Lake under every gap: indigo water holding the lit town's reflection (amber windows), silver rain rings
    if (typeof window !== 'undefined') { window.GAP_EXT = window.GAP_EXT || {};
      GAP_EXT.r13mirror = { base: SP.LAKE,
        paint(c, S, R) { const g = c.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#1C2858'); g.addColorStop(1, '#121A40'); c.fillStyle = g; c.fillRect(0, 0, S, S);
          for (let i = 0; i < 9; i++) { const x = R() * S, y = R() * S, w = 3 + R() * 4, h = 4 + R() * 6; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { c.fillStyle = 'rgba(255,182,72,.28)'; c.fillRect(x + ox, y + oy, w, h); c.fillStyle = 'rgba(255,182,72,.08)'; c.fillRect(x + ox - 1, y + oy + h, w + 2, h * 1.6); } }
          c.strokeStyle = 'rgba(200,216,240,.28)'; c.lineWidth = 1; for (let i = 0; i < 18; i++) { const x = R() * S, y = R() * S, r = 2 + R() * 5; ell(c, x, y, r, r * 0.45); c.stroke(); }
          for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(220,230,255,${0.15 + R() * 0.3})`; c.fillRect(R() * S, R() * S, 1, 1); } },
        back(c, o) { const { pat, pattern, k, W, H, t } = o; pat(pattern('r13mirror', k), 1, W / 2, H / 2 + Math.sin(t * 0.15) * 4); } }; } }
  land();

  /* ======================= the brood ======================= */
  const SAD_MONS = ['rainling', 'ferryman', 'veilheron', 'memkeeper'];
  if (typeof MON !== 'undefined') Object.assign(MON, {
    rainling: { name: 'Rainling', from: 999, hp: 230, spd: 1.5, r: 0.45, dmg: 22, xp: 21, coin: 1.0, color: '#8FB8E8', bio: 'r13sad', tip: 'A little figure of rainwater that steps out of a puddle. It leaves an impression of where you stood and splashes it a beat later: keep moving.', kit: [] },
    ferryman: { name: 'Hollow Ferryman', from: 999, hp: 360, spd: 1.0, r: 0.7, dmg: 25, xp: 25, coin: 1.3, color: '#6E88B8', bio: 'r13sad', tip: 'A hooded rower in a small spectral boat. Ripples show its lane before it rows straight along it; it drifts a moment after.', kit: [] },
    veilheron: { name: 'Veiled Heron', from: 999, hp: 300, spd: 1.2, r: 0.62, dmg: 20, xp: 23, coin: 1.2, color: '#AFC0D8', bio: 'r13sad', tip: 'A tall grey heron with translucent wings. It spreads them and fires a fan of rain with readable gaps, then folds low.', kit: [] },
    memkeeper: { name: 'Memory Keeper', from: 999, hp: 480, spd: 0.85, r: 0.72, dmg: 22, xp: 28, coin: 1.5, color: '#3A4268', bio: 'r13sad', tip: 'A cloaked figure with a lantern holding a miniature street. The lantern throws an expanding ring; close to the keeper there is a pocket of safety.', kit: [] },
  });
  if (typeof DunArt !== 'undefined') { const { MP, EXT, NF, shade, lwOf, LN } = DunArt;
    const ink = (c, lw) => { c.strokeStyle = LN || '#1C2034'; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); };
    const shadow = (c, r, w) => { c.fillStyle = 'rgba(4,6,20,.32)'; ell(c, 0, r * 0.62, r * (w || 0.9), r * 0.22); c.fill(); };
    Object.assign(EXT, { rainling: 1.7, ferryman: 2.0, veilheron: 2.2, memkeeper: 2.0 }); Object.assign(NF, { rainling: 4, ferryman: 4, veilheron: 4, memkeeper: 4 });
    Object.assign(MP, {
      /* a small figure of rainwater, a droplet head, a puddle at its feet ('aim' arms raised, wobbling; 'splash' flattened into a burst) */
      rainling(c, r, ph, o) { const lw = lwOf(r), md = o.mode, aim = md === 'aim' ? 1 : 0, sp = md === 'splash' ? 1 : 0, wob = Math.sin(ph * TAU * 2) * r * 0.04;
        c.fillStyle = 'rgba(160,190,240,.35)'; ell(c, 0, r * 0.6, r * 0.8, r * 0.22); c.fill(); c.strokeStyle = 'rgba(220,235,255,.5)'; c.lineWidth = 1; ell(c, 0, r * 0.6, r * 0.6 + wob, r * 0.16); c.stroke();
        if (sp) { for (let i = 0; i < 7; i++) { const a = -PI + i * PI / 6; c.fillStyle = hexA(SP.RAIN, 0.75); ell(c, Math.cos(a) * r * 0.6, r * 0.3 + Math.sin(a) * r * 0.5, r * 0.1, r * 0.16, a); c.fill(); } return; }
        c.beginPath(); c.moveTo(-r * 0.3, r * 0.55); c.quadraticCurveTo(-r * 0.36, -r * 0.1, 0, -r * 0.25); c.quadraticCurveTo(r * 0.36, -r * 0.1, r * 0.3, r * 0.55); c.closePath(); c.fillStyle = hexA('#8FB8E8', 0.75); c.fill(); ink(c, lw * 0.6);
        c.beginPath(); c.moveTo(0, -r * (0.95 + aim * 0.1)); c.quadraticCurveTo(r * 0.3, -r * 0.45, 0, -r * 0.25); c.quadraticCurveTo(-r * 0.3, -r * 0.45, 0, -r * (0.95 + aim * 0.1)); c.fillStyle = hexA('#B8D4F8', 0.85); c.fill(); ink(c, lw * 0.6);
        for (const s of [-1, 1]) { c.strokeStyle = hexA('#8FB8E8', 0.8); c.lineWidth = Math.max(1, r * 0.08); c.beginPath(); c.moveTo(s * r * 0.2, -r * 0.05); c.quadraticCurveTo(s * r * 0.45, -r * (0.1 + aim * 0.4), s * r * 0.45, -r * (0.0 + aim * 0.6)); c.stroke(); }
        c.fillStyle = 'rgba(255,255,255,.55)'; ell(c, -r * 0.08, -r * 0.6, r * 0.05, r * 0.1, -0.3); c.fill(); },
      /* a hooded rower standing in a small spectral boat with a long pole ('aim' poised; 'row' leaning into the stroke) */
      ferryman(c, r, ph, o) { const lw = lwOf(r), md = o.mode, row = md === 'row' ? 1 : 0, aim = md === 'aim' ? 1 : 0, st = Math.sin(ph * TAU) * 0.3;
        c.fillStyle = 'rgba(159,208,255,.22)'; ell(c, 0, r * 0.55, r * 1.2, r * 0.3); c.fill();
        c.beginPath(); c.moveTo(-r * 1.0, r * 0.15); c.quadraticCurveTo(0, r * 0.75, r * 1.05, r * 0.05); c.lineTo(r * 0.85, r * 0.3); c.quadraticCurveTo(0, r * 0.62, -r * 0.8, r * 0.35); c.closePath(); c.fillStyle = hexA(SP.GHOST, 0.55); c.fill(); c.strokeStyle = hexA('#DFF0FF', 0.7); c.lineWidth = lw * 0.6; c.stroke();
        c.save(); c.translate(-r * 0.1, 0); c.rotate(row ? 0.25 + st * 0.3 : aim * -0.08);
        c.beginPath(); c.moveTo(-r * 0.25, r * 0.3); c.quadraticCurveTo(-r * 0.3, -r * 0.5, 0, -r * 0.85); c.quadraticCurveTo(r * 0.3, -r * 0.5, r * 0.25, r * 0.3); c.closePath(); c.fillStyle = shade(c, '#3A4268', r, -r * 0.1, -r * 0.4, 0.4); c.fill(); ink(c, lw);
        c.fillStyle = '#0A0C18'; ell(c, r * 0.04, -r * 0.6, r * 0.13, r * 0.15); c.fill(); for (const s of [-1, 1]) { c.fillStyle = SP.GHOST; ell(c, r * 0.04 + s * r * 0.05, -r * 0.62, r * 0.025, r * 0.02); c.fill(); }
        c.strokeStyle = '#7A6A5A'; c.lineWidth = Math.max(1, r * 0.05); c.beginPath(); c.moveTo(r * 0.2, -r * 0.3); c.lineTo(r * (0.9 + row * 0.2), r * (0.65 + st * 0.1)); c.stroke(); c.restore();
        glowAt(c, 0, r * 0.4, r * 1.1, SP.GHOST, row ? 0.25 : 0.1); },
      /* a tall grey heron, translucent wings ('aim' spread wide; 'fold' crouched low, wings folded) */
      veilheron(c, r, ph, o) { const lw = lwOf(r), md = o.mode, aim = md === 'aim' ? 1 : 0, fold = md === 'fold' ? 1 : 0, low = fold ? r * 0.35 : 0, sw = Math.sin(ph * TAU) * r * 0.03;
        shadow(c, r, 0.7);
        for (const s of [-1, 1]) { c.strokeStyle = '#6A7488'; c.lineWidth = Math.max(1, r * 0.04); c.beginPath(); c.moveTo(s * r * 0.08, -r * 0.1 + low); c.lineTo(s * r * 0.12, r * 0.6); c.stroke(); }
        c.save(); c.translate(sw, low);
        if (aim) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -r * 0.5); c.quadraticCurveTo(s * r * 0.9, -r * 1.2, s * r * 1.35, -r * 0.55); c.quadraticCurveTo(s * r * 0.8, -r * 0.3, 0, -r * 0.2); c.closePath(); c.fillStyle = hexA('#DDE8F8', 0.4); c.fill(); c.strokeStyle = hexA('#FFFFFF', 0.6); c.lineWidth = lw * 0.6; c.stroke(); }
        ell(c, 0, -r * 0.35, r * 0.28, r * 0.38, 0.2); c.fillStyle = shade(c, '#AFC0D8', r, -r * 0.1, -r * 0.5, 0.35); c.fill(); ink(c, lw);
        c.strokeStyle = '#AFC0D8'; c.lineWidth = Math.max(1.2, r * 0.09); c.beginPath(); c.moveTo(r * 0.1, -r * 0.65); c.quadraticCurveTo(r * 0.3, -r * (1.05 - fold * 0.3), r * 0.15, -r * (1.25 - fold * 0.4)); c.stroke();
        c.save(); c.translate(r * 0.15, -r * (1.25 - fold * 0.4)); ell(c, 0, 0, r * 0.1, r * 0.08); c.fillStyle = '#C8D4E8'; c.fill(); ink(c, lw * 0.6); c.fillStyle = '#E8B848'; c.beginPath(); c.moveTo(r * 0.06, 0); c.lineTo(r * 0.42, r * 0.04); c.lineTo(r * 0.06, r * 0.05); c.closePath(); c.fill(); c.fillStyle = '#FFD86A'; ell(c, r * 0.02, -r * 0.02, r * 0.025, r * 0.025); c.fill(); c.restore();
        c.restore(); },
      /* a cloaked figure holding a house-shaped lantern with a tiny lit street inside ('aim' lantern raised, open; 'open' it blazes) */
      memkeeper(c, r, ph, o) { const lw = lwOf(r), md = o.mode, aim = md === 'aim' ? 1 : 0, open = md === 'open' ? 1 : 0, sw = Math.sin(ph * TAU) * r * 0.03;
        shadow(c, r, 0.8);
        c.beginPath(); c.moveTo(-r * 0.5, r * 0.6); c.quadraticCurveTo(-r * 0.45, -r * 0.4, 0, -r * 0.95); c.quadraticCurveTo(r * 0.45, -r * 0.4, r * 0.5, r * 0.6); c.closePath(); c.fillStyle = shade(c, '#3A4268', r, -r * 0.2, -r * 0.5, 0.4); c.fill(); ink(c, lw);
        c.fillStyle = '#080A14'; ell(c, 0, -r * 0.62, r * 0.16, r * 0.18); c.fill(); c.fillStyle = SP.GOLD; ell(c, 0, -r * 0.62, r * 0.05, r * 0.05); c.fill();
        const lx = r * 0.45 + sw, ly = -r * (0.1 + aim * 0.35 + open * 0.35);
        c.strokeStyle = '#2A2A3A'; c.lineWidth = Math.max(1, r * 0.05); c.beginPath(); c.moveTo(r * 0.2, -r * 0.2); c.lineTo(lx, ly - r * 0.25); c.stroke();
        c.fillStyle = '#2A2A3A'; c.beginPath(); c.moveTo(lx - r * 0.2, ly - r * 0.12); c.lineTo(lx, ly - r * 0.3); c.lineTo(lx + r * 0.2, ly - r * 0.12); c.closePath(); c.fill();
        c.fillStyle = hexA(SP.AMBER_HI, 0.9); c.fillRect(lx - r * 0.16, ly - r * 0.12, r * 0.32, r * 0.3); c.fillStyle = '#5A4A3A'; for (let i = 0; i < 3; i++) c.fillRect(lx - r * 0.13 + i * r * 0.1, ly + r * 0.02 - i % 2 * r * 0.06, r * 0.06, r * 0.14 + i % 2 * r * 0.06);
        c.strokeStyle = '#2A2A3A'; c.lineWidth = Math.max(1, r * 0.03); c.strokeRect(lx - r * 0.16, ly - r * 0.12, r * 0.32, r * 0.3);
        glowAt(c, lx, ly, r * (0.5 + aim * 0.3 + open * 0.6), SP.AMBER, 0.35 + aim * 0.3 + open * 0.4); },
    });
  }

  /* ---- their rules ---- */
  let CUR = null;
  const RULE = { rain: { wind: 0.95, r: 1.05, rest: 1.6 }, ferry: { wind: 1.0, len: 8, w: 1.3, speed: 7.5, drift: 0.9, rest: 1.6 }, heron: { wind: 0.85, n: 7, spread: 0.9, v: 6.5, fold: 1.1, rest: 2.0 }, keeper: { wind: 1.0, R: 5.6, safe: 1.4, speed: 4.2, band: 0.55, rest: 2.6 } };
  const reach = (X, x, y, a, len) => { let d = 0.4; for (; d < len; d += 0.25) { const t = X.tileAt ? X.tileAt(Math.floor(x + Math.cos(a) * d), Math.floor(y + Math.sin(a) * d)) : 1; if (t === T_SOLID || t === T_GAP) break; } return Math.max(0.8, d - 0.3); };
  if (typeof DunAI !== 'undefined' && DunAI.mon) Object.assign(DunAI.mon, {
    rainling(m, A, X) { const B = RULE.rain, S = m.r13a;
      if (S) { S.t += A.dt; if (S.t < B.wind) { m.mode = 'aim'; return; }
        if (!S.done) { S.done = true; sfx(X, 'splash'); try { X.ring(S.x, S.y, 0.2, B.r, 0.3, SP.RAIN); } catch (e) {} if (Math.hypot(X.me.x - S.x, X.me.y - S.y) < B.r + X.me.r * 0.4) X.hurtPet(m.dmg * 1.15, m); }
        m.mode = 'splash'; if (S.t > B.wind + 0.45) { m.r13a = null; m.mode = null; m.cd = B.rest + Math.random(); } return; }
      m.mode = null; if (A.d > 2.2 || !A.los()) A.steer(A.sp);
      if (m.cd <= 0 && A.d < 5.5) { const x = X.me.x, y = X.me.y; m.r13a = { t: 0, x, y }; X.warn({ x, y, r: B.r, life: B.wind, max: B.wind, src: m, color: SP.RAIN }); if (CUR) CUR.marks.push({ x, y, t: 0, dur: B.wind, k: 'imp' }); } },
    ferryman(m, A, X) { const B = RULE.ferry, S = m.r13a;
      if (S) { S.t += A.dt; m.face = Math.cos(S.a) >= 0 ? 1 : -1;
        if (S.t < B.wind) { m.mode = 'aim'; return; }
        const run = S.t - B.wind, dur = S.len / B.speed;
        if (run < dur) { m.mode = 'row'; X.moveEnt(m, Math.cos(S.a) * B.speed * A.dt, Math.sin(S.a) * B.speed * A.dt); if (!S.hit && Math.hypot(X.me.x - m.x, X.me.y - m.y) < m.r + X.me.r + 0.15) { S.hit = true; X.hurtPet(m.dmg * 1.2, m); } return; }
        m.mode = 'drift'; if (run > dur + B.drift) { m.r13a = null; m.mode = null; m.cd = B.rest + Math.random(); } return; }
      m.mode = null; if (A.d > 3 || !A.los()) A.steer(A.sp);
      if (m.cd <= 0 && A.d < 7 && A.d > 1.4 && A.los()) { const a = A.a, len = reach(X, m.x, m.y, a, B.len); m.r13a = { t: 0, a, x: m.x, y: m.y, len }; X.warn({ shape: 'line', x: m.x, y: m.y, a, len, w: B.w, life: B.wind + 0.2, max: B.wind + 0.2, src: m, color: SP.GHOST }); } },
    veilheron(m, A, X) { const B = RULE.heron, S = m.r13a;
      if (S) { S.t += A.dt; m.face = Math.cos(S.a) >= 0 ? 1 : -1;
        if (S.t < B.wind) { m.mode = 'aim'; return; }
        if (!S.done) { S.done = true; sfx(X, 'whoosh'); for (let i = 0; i < B.n; i++) { if (i === S.gap || i === S.gap + 1) continue; const a = S.a + (i / (B.n - 1) - 0.5) * B.spread * 2; X.eshot(m.x, m.y, a, B.v, { dmg: m.dmg * 0.9, color: '#C8D8F0', core: '#FFFFFF', r: 0.18 }); } }
        m.mode = 'fold'; if (S.t > B.wind + B.fold) { m.r13a = null; m.mode = null; m.cd = B.rest + Math.random(); } return; }
      m.mode = null; if (A.d > 5 || !A.los()) A.steer(A.sp); else if (A.d < 3) X.moveEnt(m, -A.ux * A.sp * A.dt, -A.uy * A.sp * A.dt);
      if (m.cd <= 0 && A.d < 7 && A.los()) { const a = A.a, gap = 1 + Math.floor(Math.random() * (B.n - 3)); m.r13a = { t: 0, a, gap }; X.warn({ shape: 'cone', x: m.x, y: m.y, a, len: 5.5, spread: B.spread, life: B.wind, max: B.wind, src: m, color: SP.RAIN }); } },
    memkeeper(m, A, X) { const B = RULE.keeper, S = m.r13a;
      if (S) { S.t += A.dt;
        if (S.t < B.wind) { m.mode = 'aim'; return; }
        m.mode = 'open'; const R = (S.t - B.wind) * B.speed; S.R = R;
        if (!S.hit && R > B.safe && R < B.R) { const d = Math.hypot(X.me.x - S.x, X.me.y - S.y); if (Math.abs(d - R) < B.band + X.me.r * 0.5 && !X.me.dodge) { S.hit = true; X.hurtPet(m.dmg * 1.2, m); } }
        if (R > B.R) { m.r13a = null; m.mode = null; m.cd = B.rest + Math.random(); } return; }
      m.mode = null; if (A.d > 3.5 || !A.los()) A.steer(A.sp);
      if (m.cd <= 0 && A.d < B.R - 0.5) { const S2 = { t: 0, x: m.x, y: m.y, R: 0 }; m.r13a = S2; X.warn({ x: m.x, y: m.y, r: B.safe, life: B.wind, max: B.wind, src: m, follow: m, color: SP.AMBER }); if (CUR) CUR.rings.push({ m, S: S2 }); } },
  });

  /* ======================= the stage ======================= */
  function makeSad(X, self, H) {
    const M = X.M, me = X.me, g = X.g, F = SAD, W0 = F.W, GOAL = 200;
    const surfAt = (x, y) => { const tx = Math.floor(x) - 1, ty = Math.floor(y) - 1; if (tx < 0 || ty < 0 || tx >= W0 || ty >= F.H) return 0; return F.SA[ty * W0 + tx]; };
    const WL = wells(X, self, H, [['a', 'b', 1], ['c', 'd', 1]], surfAt);
    const plat = (M.marks.Y || [])[0], boat = (M.marks.B || [])[0];
    const pads = []; WL.list.forEach(w => pads.push(w.a, w.b));
    const C = { marks: [], rings: [] }; CUR = C;
    const spots = []; for (let ty = 1; ty < M.MH - 1; ty++) for (let tx = 1; tx < M.MW - 1; tx++) { if (!X.tileAt) break; const t = X.tileAt(tx, ty); if (t !== T_FLOOR && t !== T_BRIDGE && t !== T_MUD) continue;
      const x = tx + 0.5, y = ty + 0.5; if (Math.hypot(x - me.x, y - me.y) < 7 || pads.some(p => Math.hypot(x - p.x, y - p.y) < 3) || (plat && Math.hypot(x - plat.x, y - plat.y) < 4)) continue; spots.push({ x, y }); }
    let sd = ((R13.run().run | 0) * 7919 + 41) % 2147483647 || 1; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const MIX = ['rainling', 'rainling', 'rainling', 'rainling', 'rainling', 'rainling', 'rainling', 'ferryman', 'ferryman', 'ferryman', 'ferryman', 'veilheron', 'veilheron', 'veilheron', 'veilheron', 'veilheron', 'memkeeper', 'memkeeper', 'memkeeper', 'memkeeper'];
    const made = [], all = spots.slice();
    // (v576 YG) the stone platform (world tiles: the layout's rectangle 5,23..19,35 shifted by the map's border) and Yog-Sothoth's checkpoint:
    // once it has risen this run, a retry starts at the platform with the two hundred still beaten
    // (R13 RM) the two hundred counted by the teleporter (20zzmr R13_ROOMS.porter): at the last kill one ring under the pet carries the
    // party to Yog-Sothoth's room (the stone platform). A transfer still pending (a reload; a save from before the rooms) goes straight on
    const PLAT = { x0: 6, y0: 24, x1: 21, y1: 37 }, yogCk = typeof R13_YOG !== 'undefined' && plat && R13_YOG.checkpoint(R13.run());
    const TP = typeof R13_ROOMS !== 'undefined' && R13_ROOMS ? R13_ROOMS.porter(X, self, H, { door: 'sad', surfAt, riding: () => !!WL.S.ride, legacy: yogCk }) : null;
    for (let n = 0; n < GOAL && !(TP && TP.pend); ) { const s = spots.length ? spots.splice(Math.floor(R() * spots.length), 1)[0] : all[Math.floor(R() * all.length)]; if (!s) break; const k = Math.min(GOAL - n, 3 + Math.floor(R() * 3)), pk = 150 + made.length;
      for (let j = 0; j < k; j++) { const a = j / k * TAU, q = X.freeSpot(s.x + Math.cos(a) * 0.8, s.y + Math.sin(a) * 0.8, 0.4) || s, t = MIX[Math.floor(R() * MIX.length)], m = X.spawnMon(t, q.x, q.y, { pack: pk, room: 0, flank: a, rift: true });
        if (m) { m.r13 = 'sad:' + (n + 1); made.push(m); } n++; }
      for (let i = spots.length - 1; i >= 0; i--) if (Math.hypot(spots[i].x - s.x, spots[i].y - s.y) < 2.4) spots.splice(i, 1); }
    g.total = made.length; if (TP) TP.bind(made);
    const left = () => H.monstersLeft(), killed = () => (TP ? TP.killed() : Math.max(0, GOAL - left()));
    const S = { t: 0, open: false, openT: 0, intro: false };
    // the drowned town's scenery: Mirror Lake, the clock tower, the flooded roofs, the red boat, the lamps, the rain (20zzm7b; absent or switched off: the plain pictures below)
    const SC = typeof R13_SAD_SCENE !== 'undefined' && R13_SAD_SCENE ? R13_SAD_SCENE.attach(X, { surfAt, tower: { x: F.tower.x + 1, y: F.tower.y + 1 }, boat, plat, start: { x: me.x, y: me.y }, pads, obj: H.obj }) : null;
    // (R13 Sadness props) the twenty kinds of breakable glass sculptures and miniature buildings along the walks (20zzm7p; never counted, never blocking)
    if (typeof R13_SAD_PROPS !== 'undefined' && R13_SAD_PROPS) R13_SAD_PROPS.attach(X, { surfAt, tower: { x: F.tower.x + 1, y: F.tower.y + 1 }, PLAT, start: { x: me.x, y: me.y }, pads, obj: H.obj });
    setTimeout(() => { if (!S.intro) { S.intro = true; say(X, 'Sadness · The Rain That Remembers', 'The clock tower rises through Mirror Lake', SP.AMBER_HI, 3.2); } }, 700);
    return {
      surfAt, petSurf: () => { const a = WL.petAng(); return a != null ? a : g.roll.a; }   /* (v580) the pet is drawn turned exactly as far as the camera: always upright on screen */,
      update(dt) { S.t += dt; const riding = WL.update(dt);
        const tgt = riding && WL.petAng() != null ? WL.petAng()   /* (v580) the camera turns with the pet through the whole flight: the pet stays upright on screen and the world spins round it */
          : surfAt(me.x, me.y);
        if (riding) g.roll.a = tgt; else { let d = tgt - g.roll.a; d = Math.atan2(Math.sin(d), Math.cos(d)); g.roll.a += d * Math.min(1, dt * (calm() ? 12 : 5)); if (Math.abs(d) < 1e-3) g.roll.a = tgt; }
        if (Math.abs(g.roll.a) < 1e-4) g.roll.a = 0;
        for (let i = C.marks.length - 1; i >= 0; i--) { C.marks[i].t += dt; if (C.marks[i].t > C.marks[i].dur + 0.3) C.marks.splice(i, 1); }
        for (let i = C.rings.length - 1; i >= 0; i--) { const q = C.rings[i]; if (q.m.r13a !== q.S || q.m.dead) C.rings.splice(i, 1); }
        // two hundred down: (R13 RM) the teleporter opens under the pet (Yog-Sothoth rises in its own room; no guardian here)
        if (TP) { if (TP.update(dt) && !S.open) { S.open = true; S.openT = S.t; } }
        else if (!S.open && killed() >= GOAL && plat) { S.open = true; S.openT = S.t; self.done = true; H.setExit(plat.x, plat.y, 'The stone platform'); } },
      drawGround(c) { WL.draw(c); const T = X.Tz();
        // the little red boat tied to a chimney by the pier
        if (SC) SC.drawGround(c); if (boat && !SC) { const bx = X.sx(boat.x), by = X.sy(boat.y) + Math.sin(S.t * 0.8) * T * 0.05; c.save(); c.translate(bx, by); c.beginPath(); c.moveTo(-T * 0.9, -T * 0.1); c.quadraticCurveTo(0, T * 0.45, T * 0.9, -T * 0.1); c.lineTo(T * 0.7, T * 0.1); c.quadraticCurveTo(0, T * 0.4, -T * 0.7, T * 0.1); c.closePath(); c.fillStyle = SP.RED; c.fill(); c.strokeStyle = '#4A1010'; c.lineWidth = Math.max(1, T * 0.04); c.stroke(); c.restore(); }
        // the stone platform's rings (drawing inward once the town is empty)
        if (plat && !(typeof R13_YOG !== 'undefined' && R13_YOG.active())) { const px = X.sx(plat.x), py = X.sy(plat.y); for (let i = 0; i < 3; i++) { const u = S.open ? (1 - ((S.t - S.openT) * 0.35 + i / 3) % 1) : 0.35 + i * 0.22; c.strokeStyle = hexA(SP.GOLD, S.open ? 0.75 * u : 0.18); c.lineWidth = Math.max(1, T * 0.06); ell(c, px, py, T * 6 * u, T * 4.8 * u); c.stroke(); } if (S.open) glowAt(c, px, py, T * 1.5, SP.GOLD, 0.45); }
        // the rainlings' impressions (a pale copy of where the pet stood, its rim contracting)
        for (const q of C.marks) { const u = cl(q.t / q.dur, 0, 1), xs = X.sx(q.x), ys = X.sy(q.y); c.save(); c.fillStyle = hexA(SP.RAIN, 0.25 * (1 - u * 0.5)); ell(c, xs, ys - T * 0.3, T * 0.3, T * 0.4); c.fill(); c.strokeStyle = hexA('#FFFFFF', 0.7); c.lineWidth = Math.max(1, T * 0.05); ell(c, xs, ys, T * (1.4 - 0.4 * u), T * 0.8 * (1.4 - 0.4 * u)); c.stroke(); c.restore(); }
        // the keepers' rings: an amber band moving outward, the safe pocket by the keeper drawn as a calm disc
        for (const q of C.rings) { const s2 = q.S; if (!(s2.R > 0)) continue; const xs = X.sx(s2.x), ys = X.sy(s2.y), k = 1 - s2.R / RULE.keeper.R; c.save(); c.strokeStyle = hexA(SP.AMBER, 0.85 * k + 0.1); c.lineWidth = Math.max(2, T * RULE.keeper.band); ell(c, xs, ys, s2.R * T, s2.R * T * 0.8); c.stroke();
          c.fillStyle = hexA(SP.AMBER_HI, 0.12); ell(c, xs, ys, RULE.keeper.safe * T, RULE.keeper.safe * T * 0.8); c.fill(); c.restore(); }
        if (TP) TP.drawGround(c); },
      drawOver(c) { if (TP) TP.drawOver(c); },
      goal() { return TP ? TP.goal() : S.open ? 'Reach the stone platform' : `Monsters ${killed()}/${GOAL}`; },
      hint() { return null; },
    };
  }

  const STAGE = { kind: 'puzzle', trial: true, biome: 'r13sad', name: 'Sadness · The Rain That Remembers', goal: 'Defeat all 200 monsters, then reach the stone platform',
    how: 'A drowned hill town round one clock tower in Mirror Lake. Gold rings are gravity wells: stand in one and press TRAVERSE (the Jump button): from the roofs you fall up onto the underside of the lake; from the tower\'s broken window walkway you jump onto the wall opposite the market. Two hundred monsters; then rings of light draw in to the stone platform.',
    layout: SAD.layout, legend: SAD.legend, make: makeSad };
  if (R13.Rf && Array.isArray(R13.Rf.stages)) { R13.Rf.stages[3] = STAGE; R13.DOORS.sad.built = true; if (Array.isArray(R13.Rf.mons)) for (const t of SAD_MONS) if (R13.Rf.mons.indexOf(t) < 0) R13.Rf.mons.push(t); }
  return { SAD, SP, SAD_MONS, RULE, STAGE, makeSad };
})();
if (typeof window !== 'undefined') window.R13_SAD = R13_SAD;
