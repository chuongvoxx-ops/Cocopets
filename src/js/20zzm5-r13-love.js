/* ---------- (v573 R13L) Rift 13's second door: Love · Evermore, the Deathly Paradise ----------
   The brief (docs/RIFT13-BRIEF.md section 6): a fairy rainforest grown round one lagoon, two enormous figs rooted on its floor and on its
   ceiling, their crowns almost meeting across the water; the Heart Orchid hangs in the gap between them, in view from the first root.
   ONE MAP (76 x 60 tiles; about 1,150 walkable: 1.5x a Rift 12 dungeon), surfaces:
     0      the lower fig: the start root (broad as a road, curving out over the lagoon), the low root ringing the whole pool, the vine's
            foot beside the launch orchid; the Heart Orchid's petals in the middle of the lagoon (reached at 200/200 by the paired flowers
            opening along two crossing branches)
     PI     the inverted canopy: the fern shelf (the waterfall carries the pet onto its underside), the two rain-filled leaves the size of
            islands, the forked bough (a stretch of it runs through the hanging amber drop)
     PI/2   the upper fig's trunk; a leaf causeway folds the shelf down onto it, and the spiral vine turns from it to the floor (90 deg)
   Gravity wells (20zzm R13.wells): the blush launch orchid on the low root <-> the fern shelf (the waterfall, a half turn), and the
   second spring orchid on the east root <-> the forked bough's lower tip (across the lagoon between the two crowns).
   THE BROOD (200, packs of 3..5 over every surface; the live cap holds the far ones), every attack shown first:
     Thornwing Fae (flies): four rigid leaf-blade wings and a thorn lance. Folds into an arrow ('aim': a locked lane marked), dashes along
       it ('dash'), then hovers low unfolding its wings ('hover': punish it).
     Orchid Mantis: a white and pink flower that uncurls into a long-legged mantis. Close: its forelegs spread in a V ('aim': a wedge
       marked) and snap together. Further: it casts THE CLOSING FLOWER: a bloom opens under the pet (an inward-moving outline), holds,
       then closes once ('cast').
     Nectar Drake (flies): a small emerald glider with a clear amber-filled throat. Keeps off; THE AMBER RAIN: a drop swells over a marked
       patch under the pet ('aim', its shadow contracting), falls; a sticky amber patch is left that slows (a few seconds); then it lands
       to drink ('drink': punish it).
     Heartvine Stag: a pale rainforest deer, moss on its antlers, paired blossoms; a fine red vine between the antlers. Lowers its head
       ('aim': the charge lane marked, the vine drawn tight), a sweeping charge ('charge'), then stops to untangle its antlers ('tangle').
   Pictures: 2D painters here (baked once into the sprite cache); their GPU models come in their own file (as Fear's 20zzm2).
   (R13 XO) At 200 the guardian Xoth waits on the Heart Orchid's petals (20zzm5x rules, 20zzm5y its GPU model): the first step onto them
   wakes it; its fall makes the orchid's heart the way out. The orchid's disc is its bed, 7.5 tiles across the radius (LOVE.orchidR).
   Built on R13's kit (20zzm: the wells, banners, layout helpers). This file swaps the Love door's placeholder stage for the real one
   and marks the door built. */
const R13_LOVE = (() => {
  if (typeof R13 === 'undefined' || !R13 || !R13.kit) return null;
  const TAU = Math.PI * 2, PI = Math.PI, { wells, say, sfx, calm, ease, cl, lerp, hexA, ell, glowAt, PAL } = R13, { grid, put, fillRect, fillDisc, thick, rows } = R13.kit;
  const LP = { JADE: '#3E8F5A', JADE_HI: '#7FD08A', EMER: '#1E5A3A', MOSS: '#5E9A4A', BARK: '#5A4A36', BARK_HI: '#8A7454', BARK_D: '#2E2418', LAGOON: '#2BC4C0', LAGOON_D: '#0E5A64',
    HONEY: '#FFB84A', HONEY_HI: '#FFE2A0', BLUSH: '#FFB8D2', FUCHSIA: '#FF4FA8', WHITE: '#FFF6F0', VINE: '#D2304A', PETAL: '#FFD6E6' };

  /* ======================= the map ======================= */
  const LOVE = (() => { const W = 76, H = 60, G = grid(W, H, '~'), S = []; for (let y = 0; y < H; y++) S.push(new Array(W).fill(null));
    const surf = (x0, y0, x1, y1, f) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (G[y] && G[y][x] && G[y][x] !== '~' && S[y][x] == null) S[y][x] = f(x, y); };
    const lx = 41, ly = 38;   // the lagoon's centre (the Heart Orchid's)
    // the low root ringing the lagoon, and the start root (a broad road) curving in from the south-west
    fillDisc(G, lx, ly, 17.2, '.', 13.6);
    thick(G, 7, 56, 14, 52, 4, '.'); thick(G, 14, 52, 22, 49, 4, '.'); thick(G, 22, 49, 27, 47, 4, '.');
    // the spiral vine's foot: from the ring's west side out to the trunk (a floor path, then the vine turning onto the trunk)
    thick(G, 24, 38, 14, 36, 3, '.'); thick(G, 14, 36, 6, 33, 3, '.'); thick(G, 6, 33, 5, 27, 3, '=');
    // the upper fig's trunk (a wall) and the leaf causeway folding the fern shelf down onto it
    fillRect(G, 2, 18, 9, 25, '.'); thick(G, 6, 17, 6, 13, 3, '=');
    // the inverted canopy: the fern shelf, two rain-filled leaves, the forked bough (and the amber drop's stretch of it)
    fillRect(G, 3, 3, 24, 12, '.');
    thick(G, 24, 8, 30, 8, 3, '.'); fillDisc(G, 33.5, 8.5, 4.4, '.'); thick(G, 37, 9, 41, 9, 3, '.'); fillDisc(G, 45, 9.5, 4.6, '.');
    thick(G, 49, 9, 61, 9, 3, '.'); thick(G, 61, 9, 71, 3, 3, '.'); thick(G, 61, 9, 71, 16, 3, '.');
    // the Heart Orchid (its petals), and the two crossing branches to it (closed until 200/200: '~' now, opened in play)
    fillDisc(G, lx, ly, 7.5, '.');   // (R13 XO: the guardian's bed of petals, 34 m across)
    // the marks: the start, the wells, the orchid, the branch ends, the amber drop, the companion's bough
    put(G, 9, 55, 'S');
    put(G, 26, 41, 'a'); put(G, 14, 8, 'b');      // the blush launch orchid -> the fern shelf (the waterfall: a half turn)
    put(G, 57, 39, 'c'); put(G, 70, 15, 'd');     // the second spring orchid -> the forked bough's lower tip
    put(G, lx, ly, 'O'); put(G, 55, 9, 'A');
    // the surfaces
    surf(3, 3, 24, 12, () => PI); surf(24, 4, 72, 17, () => PI);                   // the canopy (shelf, leaves, bough)
    surf(4, 13, 8, 17, (x, y) => lerp(PI, PI / 2, cl((y - 12) / 5, 0, 1)));          // the leaf causeway: the shelf folding onto the trunk
    surf(2, 18, 9, 25, () => PI / 2);                                              // the trunk
    surf(3, 26, 8, 33, (x, y) => lerp(PI / 2, 0, cl((y - 25) / 8, 0, 1)));          // the spiral vine (90 deg)
    surf(0, 0, W - 1, H - 1, () => 0);
    const Q = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (S[y][x] != null) Q.push([x, y]);
    for (let qi = 0; qi < Q.length; qi++) { const [x, y] = Q[qi]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H || S[Y][X] != null) continue; S[Y][X] = S[y][x]; Q.push([X, Y]); } }
    const SA = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) SA[y * W + x] = S[y][x] || 0;
    let walk = 0; for (const r of G) for (const ch of r) if (ch !== '~') walk++;
    // the two branches that open at 200 (tile lists, in map coordinates)
    const branch = []; for (const [x0, y0, x1, y1] of [[lx, 21, lx, 33], [lx, 43, lx, 55]]) { const L = []; const n = Math.abs(y1 - y0); for (let i = 0; i <= n; i++) { const y = Math.min(y0, y1) + i; for (const dx of [-1, 0, 1]) if (G[y][x0 + dx] === '~') L.push([x0 + dx, y]); } branch.push(L); }
    return { layout: rows(G), legend: { a: {}, b: {}, c: {}, d: {}, O: {}, A: {} }, W, H, SA, walk, lagoon: { x: lx, y: ly }, orchidR: 7.5, branch }; })();

  /* ======================= the land ======================= */
  const rnd = s => { let x = s | 0 || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 10000) / 10000; }; };
  // living wood: broad moss-grown bark ridges running along the root, moss cushions, small flowers, wet highlights
  function woodFloor(c, X, Y, T, h, h2, x, y) { const R = rnd(x * 4421 + y * 9173 + 5); c.save(); c.beginPath(); c.rect(X, Y, T, T); c.clip();
    for (let i = 0; i < 4; i++) { const yy = Y + (i + R() * 0.4) * T / 4; c.fillStyle = `rgba(${i % 2 ? '0,0,0,.12' : '255,240,200,.06'})`; c.fillRect(X, yy, T, T / 4); c.fillStyle = 'rgba(20,14,8,.28)'; c.fillRect(X, yy, T, Math.max(1, T * 0.02)); }
    if (R() < 0.55) { const mx = X + R() * T, my = Y + R() * T, mr = T * (0.18 + R() * 0.25); const g = c.createRadialGradient(mx, my, 0, mx, my, mr); g.addColorStop(0, 'rgba(126,200,96,.55)'); g.addColorStop(1, 'rgba(70,140,60,0)'); c.fillStyle = g; c.fillRect(mx - mr, my - mr, mr * 2, mr * 2); }
    if (R() < 0.12) { const fx = X + R() * T, fy = Y + R() * T, col = R() < 0.5 ? LP.BLUSH : R() < 0.5 ? LP.WHITE : LP.FUCHSIA; c.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; ell(c, fx + Math.cos(a) * T * 0.05, fy + Math.sin(a) * T * 0.05, T * 0.045, T * 0.03, a); c.fill(); } c.fillStyle = LP.HONEY_HI; ell(c, fx, fy, T * 0.025, T * 0.025); c.fill(); }
    if (R() < 0.3) { c.fillStyle = 'rgba(255,255,255,.10)'; ell(c, X + R() * T, Y + R() * T, T * 0.12, T * 0.025, R() * PI); c.fill(); }
    c.restore(); }
  function barkWall(c, X, Y, T, H2, h, x, lw, B) { const g = c.createLinearGradient(0, Y, 0, Y + H2); g.addColorStop(0, LP.MOSS); g.addColorStop(0.18, LP.BARK_HI); g.addColorStop(1, LP.BARK_D); c.fillStyle = g; c.fillRect(X, Y, T + 0.5, H2);
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = Math.max(1, lw * 0.5); for (let i = 0; i < 3; i++) { const xx = X + T * (0.2 + 0.3 * i); c.beginPath(); c.moveTo(xx, Y); c.bezierCurveTo(xx + T * 0.1, Y + H2 * 0.3, xx - T * 0.1, Y + H2 * 0.6, xx, Y + H2); c.stroke(); } }
  // the branches and vines: a twisted green-gold vine bundle across the gap, leaves along it
  function vineBridge(c, x, y, X, Y, T, isGap) { const horiz = isGap(x, y - 1) || isGap(x, y + 1); c.fillStyle = LP.BARK; c.fillRect(X, Y, T, T);
    c.strokeStyle = LP.JADE_HI; c.lineWidth = Math.max(1, T * 0.08); c.globalAlpha = 0.65; for (let i = 0; i < 3; i++) { c.beginPath(); if (horiz) { const yy = Y + T * (0.25 + i * 0.25); c.moveTo(X, yy); c.quadraticCurveTo(X + T / 2, yy + (i - 1) * T * 0.15, X + T, yy); } else { const xx = X + T * (0.25 + i * 0.25); c.moveTo(xx, Y); c.quadraticCurveTo(xx + (i - 1) * T * 0.15, Y + T / 2, xx, Y + T); } c.stroke(); } c.globalAlpha = 1;
    if ((x + y) % 2 === 0) { c.fillStyle = LP.JADE; ell(c, X + T * 0.5, Y + T * 0.5, T * 0.22, T * 0.1, horiz ? 0.4 : 1.9); c.fill(); } }
  function vineEdge(c, x, y, X, Y, T) { c.fillStyle = LP.BARK_D; c.fillRect(X + T * 0.02, Y, T * 0.96, T * 0.12); c.fillStyle = 'rgba(80,160,90,.45)'; c.fillRect(X + T * 0.1, Y + T * 0.12, T * 0.8, T * 0.06); }
  let LANDS = false;
  function land() { if (LANDS || typeof BIOMES === 'undefined') return; LANDS = true;
    BIOMES.r13love = { rift: true, tile: 'keep', out: true, ambient: 'motes', hazard: 'laser', gap: 'r13lagoon', propN: [0, 1], props: [], darkRGB: '6,20,16', name: 'Evermore', dark: 0.04, bg: '#0E3A3A', fog: '#0E3A3A', accent: LP.BLUSH, light: LP.HONEY_HI,
      bridgeCol: LP.BARK, deco: LP.JADE_HI, bridgeFn: vineBridge, bridgeEdge: vineEdge, wallFn: barkWall, floor: ['#5E4A34', '#57452F', '#645038'], grout: '#2A2014', hi: '#8A7454', top: '#5E9A4A', face: '#4A3A28', faceD: '#22180E', cliff: '#14100A',
      grade: 'rgba(120,255,200,.03)', wallBand: LP.MOSS, floorFn: woodFloor };
    if (typeof BIOME_ORDER !== 'undefined') BIOME_ORDER.push('r13love');
    if (typeof DARK_COL !== 'undefined') DARK_COL.r13love = '6,20,16';
    if (typeof ROOM_SHAPES !== 'undefined') ROOM_SHAPES.r13love = ['oval'];
    // the lagoon under every gap: clear turquoise, sunlit caustics, lily pads, a few petals drifting
    if (typeof window !== 'undefined') { window.GAP_EXT = window.GAP_EXT || {};
      GAP_EXT.r13lagoon = { base: '#1A8A8C',
        paint(c, S, R) { const g = c.createLinearGradient(0, 0, S, S); g.addColorStop(0, '#24A6A4'); g.addColorStop(1, '#147A80'); c.fillStyle = g; c.fillRect(0, 0, S, S);
          c.strokeStyle = 'rgba(200,255,240,.22)'; c.lineWidth = 1.2; for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S, r = 4 + R() * 9; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { c.beginPath(); c.moveTo(x + ox - r, y + oy); c.quadraticCurveTo(x + ox, y + oy - r * 0.6, x + ox + r, y + oy + r * 0.2); c.stroke(); } }
          for (let i = 0; i < 4; i++) { const x = R() * S, y = R() * S, r = 5 + R() * 4; c.fillStyle = 'rgba(60,150,80,.85)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, 0.4, TAU - 0.1); c.closePath(); c.fill(); if (R() < 0.5) { c.fillStyle = LP.BLUSH; ell(c, x + r * 0.2, y - r * 0.2, r * 0.3, r * 0.22); c.fill(); } }
          for (let i = 0; i < 8; i++) { c.fillStyle = `rgba(255,214,230,${0.4 + R() * 0.4})`; ell(c, R() * S, R() * S, 1.6, 1, R() * PI); c.fill(); } },
        back(c, o) { const { pat, pattern, k, W, H, t } = o; pat(pattern('r13lagoon', k), 1, W / 2 + Math.sin(t * 0.2) * 6, H / 2 + t * 2); } }; } }
  land();

  /* ======================= the brood ======================= */
  const LOVE_MONS = ['thornfae', 'orchidmantis', 'nectardrake', 'heartstag'];
  if (typeof MON !== 'undefined') Object.assign(MON, {
    thornfae: { name: 'Thornwing Fae', from: 999, hp: 240, spd: 1.9, r: 0.46, dmg: 22, xp: 21, coin: 1.0, color: '#7FD08A', fly: true, bio: 'r13love', tip: 'A hunting fairy with four rigid leaf-blade wings and a thorn lance. It folds into an arrow and dashes along a locked line: sidestep, then punish the low hover while it unfolds. (The gentle guide fairies have round beating wings and carry nothing.)', kit: [] },
    orchidmantis: { name: 'Orchid Mantis', from: 999, hp: 320, spd: 1.2, r: 0.6, dmg: 23, xp: 24, coin: 1.2, color: '#FFD6E6', bio: 'r13love', tip: 'A white and pink flower that uncurls into a long-legged mantis. Its forelegs spread in a V before they snap together; further off it opens a closing flower under you: leave the outline.', kit: [] },
    nectardrake: { name: 'Nectar Drake', from: 999, hp: 260, spd: 1.5, r: 0.5, dmg: 21, xp: 22, coin: 1.1, color: '#2E9A5E', fly: true, bio: 'r13love', tip: 'A small emerald glider with a clear amber-filled throat. It spits the amber rain: follow the shadow, leave the sticky patch, strike when it lands to drink.', kit: [] },
    heartstag: { name: 'Heartvine Stag', from: 999, hp: 540, spd: 1.3, r: 0.8, dmg: 26, xp: 30, coin: 1.6, color: '#E8E0D2', bio: 'r13love', tip: 'A pale rainforest deer with mossy antlers and paired blossoms. A red vine pulls tight between the antlers before a sweeping charge; after it, the stag stops to untangle.', kit: [] },
  });
  /* the 2D pictures (the fallback; their GPU models wrap these) */
  if (typeof DunArt !== 'undefined') { const { MP, EXT, NF, shade, lwOf, LN } = DunArt;
    const ink = (c, lw) => { c.strokeStyle = LN || '#22302A'; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); };
    const shadow = (c, r, w, y) => { c.fillStyle = 'rgba(4,20,16,.3)'; ell(c, 0, r * (y == null ? 0.62 : y), r * (w || 0.9), r * 0.22); c.fill(); };
    const leaf = (c, x, y, len, wd, a, col) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -wd, len, 0); c.quadraticCurveTo(len * 0.5, wd, 0, 0); c.fillStyle = col; c.fill(); c.strokeStyle = 'rgba(20,50,30,.55)'; c.lineWidth = 0.8; c.stroke(); c.beginPath(); c.moveTo(0, 0); c.lineTo(len * 0.9, 0); c.strokeStyle = 'rgba(255,255,220,.35)'; c.stroke(); c.restore(); };
    const petal = (c, x, y, len, wd, a, col) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.3, -wd, len, -wd * 0.8, len, 0); c.bezierCurveTo(len, wd * 0.8, len * 0.3, wd, 0, 0); c.fillStyle = col; c.fill(); c.strokeStyle = 'rgba(160,60,100,.35)'; c.lineWidth = 0.8; c.stroke(); c.restore(); };
    Object.assign(EXT, { thornfae: 2.0, orchidmantis: 2.0, nectardrake: 2.0, heartstag: 2.0 }); Object.assign(NF, { thornfae: 4, orchidmantis: 4, nectardrake: 4, heartstag: 6 });
    Object.assign(MP, {
      /* a hunting fairy: a slim green body in a petal skirt, four rigid pointed leaf wings, a thorn lance ('aim'/'dash' folded into an arrow) */
      thornfae(c, r, ph, o) { const lw = lwOf(r), md = o.mode, fold = md === 'aim' || md === 'dash' ? 1 : 0, flap = fold ? 0 : Math.sin(ph * TAU * 2) * 0.25, hov = md === 'hover' ? r * 0.35 : 0, by = -r * 0.95 + hov;
        shadow(c, r, 0.6);
        c.save(); c.translate(0, by);
        for (const [s, up] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const base = s > 0 ? (up > 0 ? -0.55 : 0.35) : (up > 0 ? PI + 0.55 : PI - 0.35), a = fold ? PI + (up > 0 ? -0.18 : 0.18) * (s > 0 ? 1 : 0.6) : base + s * flap * (up > 0 ? -1 : 1); leaf(c, 0, -r * 0.05, r * (fold ? 0.85 : up > 0 ? 1.05 : 0.8), r * 0.17, a, hexA(LP.JADE_HI, 0.85)); }
        c.beginPath(); c.moveTo(-r * 0.22, r * 0.05); c.lineTo(r * 0.22, r * 0.05); c.lineTo(0, r * 0.4); c.closePath(); c.fillStyle = LP.BLUSH; c.fill(); ink(c, lw * 0.6);
        ell(c, 0, -r * 0.1, r * 0.12, r * 0.22); c.fillStyle = shade(c, '#5FAE6A', r, -r * 0.05, -r * 0.2, 0.4); c.fill(); ink(c, lw * 0.6);
        ell(c, 0, -r * 0.42, r * 0.12, r * 0.13); c.fillStyle = '#E8F0D8'; c.fill(); ink(c, lw * 0.6); c.fillStyle = '#C8304A'; ell(c, r * 0.04, -r * 0.43, r * 0.03, r * 0.02); c.fill();
        c.strokeStyle = '#7A5A30'; c.lineWidth = Math.max(1, r * 0.05); c.beginPath(); c.moveTo(-r * 0.3, r * 0.15); c.lineTo(r * (fold ? 0.95 : 0.7), -r * (fold ? 0.1 : 0.3)); c.stroke(); c.fillStyle = '#E8E0C8'; c.beginPath(); c.moveTo(r * (fold ? 0.95 : 0.7), -r * (fold ? 0.1 : 0.3)); c.lineTo(r * (fold ? 1.15 : 0.88), -r * (fold ? 0.12 : 0.42)); c.lineTo(r * (fold ? 0.92 : 0.66), -r * (fold ? 0.18 : 0.38)); c.closePath(); c.fill();
        c.restore(); },
      /* a white and pink flower on long green legs, a mantis head and two folded forelegs ('aim' spread in a V; 'cast' head raised, petals open) */
      orchidmantis(c, r, ph, o) { const lw = lwOf(r), md = o.mode, v = md === 'aim' ? 1 : 0, cast = md === 'cast' ? 1 : 0, sway = Math.sin(ph * TAU) * r * 0.04;
        shadow(c, r, 0.8);
        for (const [x, s] of [[-0.4, -1], [-0.1, -1], [0.15, 1], [0.4, 1]]) { c.strokeStyle = '#5A9A4A'; c.lineWidth = Math.max(1, r * 0.05); c.beginPath(); c.moveTo(x * r * 0.5, -r * 0.1); c.lineTo(x * r * 1.1, -r * 0.4); c.lineTo(x * r * 1.4 + s * r * 0.05, r * 0.6); c.stroke(); }
        for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i - 2) * (0.55 + cast * 0.2); petal(c, sway, -r * 0.15, r * (0.55 + cast * 0.15), r * 0.22, a, i % 2 ? LP.PETAL : LP.WHITE); }
        ell(c, sway, -r * 0.18, r * 0.16, r * 0.12); c.fillStyle = LP.FUCHSIA; c.fill(); glowAt(c, sway, -r * 0.18, r * 0.35, LP.FUCHSIA, cast ? 0.5 : 0.15);
        c.save(); c.translate(sway, -r * 0.62 - cast * r * 0.1); c.beginPath(); c.moveTo(-r * 0.14, 0); c.lineTo(r * 0.14, 0); c.lineTo(0, r * 0.2); c.closePath(); c.fillStyle = '#E8F8D8'; c.fill(); ink(c, lw * 0.6);
        for (const s of [-1, 1]) { c.fillStyle = '#3A6A3A'; ell(c, s * r * 0.1, r * 0.02, r * 0.04, r * 0.05); c.fill(); }
        for (const s of [-1, 1]) { const sp = v ? 0.9 : 0.2; c.strokeStyle = '#E8F0D8'; c.lineWidth = Math.max(1.2, r * 0.06); c.beginPath(); c.moveTo(s * r * 0.08, r * 0.18); c.lineTo(s * r * (0.2 + sp * 0.35), r * (0.3 - sp * 0.1)); c.lineTo(s * r * (0.1 + sp * 0.55), -r * (0.05 + sp * 0.25)); c.stroke(); }
        c.restore(); },
      /* a small emerald glider with a clear amber-filled throat ('aim' throat swollen and bright; 'drink' landed, neck down) */
      nectardrake(c, r, ph, o) { const lw = lwOf(r), md = o.mode, aim = md === 'aim' ? 1 : 0, drink = md === 'drink' ? 1 : 0, by = drink ? 0 : -r * 0.9 + Math.sin(ph * TAU) * r * 0.08, fl = drink ? 0.2 : Math.sin(ph * TAU * 2) * 0.35;
        shadow(c, r, drink ? 0.8 : 0.6);
        c.save(); c.translate(0, by);
        for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.beginPath(); c.moveTo(r * 0.05, -r * 0.05); c.quadraticCurveTo(r * 0.6, -r * (0.55 + fl), r * 1.05, -r * (0.1 + fl * 0.5)); c.quadraticCurveTo(r * 0.6, r * 0.05, r * 0.1, r * 0.1); c.closePath(); c.fillStyle = hexA('#7FE0A8', 0.6); c.fill(); c.strokeStyle = 'rgba(20,80,50,.6)'; c.lineWidth = lw * 0.6; c.stroke(); c.restore(); }
        ell(c, 0, 0, r * 0.4, r * 0.22); c.fillStyle = shade(c, '#2E9A5E', r, -r * 0.1, -r * 0.1, 0.45); c.fill(); ink(c, lw);
        c.beginPath(); c.moveTo(-r * 0.35, 0); c.quadraticCurveTo(-r * 0.75, r * 0.05, -r * 0.9, -r * 0.15); c.strokeStyle = '#2E9A5E'; c.lineWidth = Math.max(1, r * 0.08); c.stroke();
        const hx = r * 0.45, hy = drink ? r * 0.15 : -r * 0.12; ell(c, hx * 0.8, hy + r * 0.1, r * 0.16 * (1 + aim * 0.4), r * 0.14 * (1 + aim * 0.4)); c.fillStyle = hexA(LP.HONEY, 0.75); c.fill(); glowAt(c, hx * 0.8, hy + r * 0.1, r * 0.35, LP.HONEY, 0.3 + aim * 0.5);
        ell(c, hx, hy, r * 0.17, r * 0.12, 0.3); c.fillStyle = shade(c, '#3AAE6E', r, 0, -r * 0.1, 0.4); c.fill(); ink(c, lw * 0.8); c.fillStyle = '#1A2A20'; ell(c, hx + r * 0.06, hy - r * 0.03, r * 0.03, r * 0.03); c.fill();
        c.restore(); },
      /* a pale deer with mossy antlers carrying paired blossoms, a red vine between them ('aim' head lowered, the vine tight; 'charge'; 'tangle' head twisted) */
      heartstag(c, r, ph, o) { const lw = lwOf(r), md = o.mode, run = md === 'charge' ? 1 : 0, aim = md === 'aim' ? 1 : 0, tg = md === 'tangle' ? 1 : 0, g = Math.sin(ph * TAU) * (run ? 1 : 0.4);
        shadow(c, r, 1.0);
        for (const [x, k] of [[-0.45, 1], [-0.3, -1], [0.35, 1], [0.5, -1]]) { c.strokeStyle = '#C8BEAE'; c.lineWidth = Math.max(1.2, r * 0.07); c.lineCap = 'round'; c.beginPath(); c.moveTo(x * r, -r * 0.05); c.lineTo(x * r + g * k * r * 0.18, r * 0.6); c.stroke(); }
        ell(c, 0, -r * 0.15, r * 0.6, r * 0.3); c.fillStyle = shade(c, '#E8E0D2', r, -r * 0.2, -r * 0.3, 0.35); c.fill(); ink(c, lw);
        c.fillStyle = 'rgba(120,170,90,.55)'; ell(c, -r * 0.1, -r * 0.38, r * 0.35, r * 0.08); c.fill();
        c.save(); c.translate(r * 0.55, -r * (0.42 - aim * 0.25)); c.rotate(tg ? Math.sin(ph * TAU * 3) * 0.4 : aim * 0.4);
        ell(c, r * 0.12, 0, r * 0.2, r * 0.13, 0.3); c.fillStyle = shade(c, '#F0E8DA', r, 0, -r * 0.1, 0.35); c.fill(); ink(c, lw * 0.8); c.fillStyle = '#2A2018'; ell(c, r * 0.16, -r * 0.03, r * 0.025, r * 0.025); c.fill();
        const tips = []; for (const s of [-1, 1]) { c.strokeStyle = '#8A7A5A'; c.lineWidth = Math.max(1, r * 0.05); c.beginPath(); c.moveTo(r * 0.02, -r * 0.08); c.quadraticCurveTo(s * r * 0.25, -r * 0.5, s * r * 0.35, -r * 0.7); c.moveTo(s * r * 0.15, -r * 0.35); c.lineTo(s * r * 0.4, -r * 0.42); c.stroke();
          c.fillStyle = 'rgba(110,170,80,.8)'; ell(c, s * r * 0.2, -r * 0.4, r * 0.08, r * 0.04); c.fill(); const tx = s * r * 0.35, ty = -r * 0.7; tips.push([tx, ty]); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; c.fillStyle = s > 0 ? LP.BLUSH : LP.WHITE; ell(c, tx + Math.cos(a) * r * 0.05, ty + Math.sin(a) * r * 0.05, r * 0.05, r * 0.035, a); c.fill(); } }
        c.strokeStyle = hexA(LP.VINE, 0.9); c.lineWidth = Math.max(1, r * 0.025); c.beginPath(); c.moveTo(tips[0][0], tips[0][1]); c.quadraticCurveTo(0, tips[0][1] + r * (aim ? 0.02 : 0.15), tips[1][0], tips[1][1]); c.stroke(); if (aim) glowAt(c, 0, tips[0][1], r * 0.4, LP.VINE, 0.4);
        c.restore(); },
    });
  }

  /* ---- their rules (DunAI.mon); every attack shows its area first ---- */
  let CUR = null;   // the Love stage now running (its amber patches)
  const RULE = { fae: { wind: 0.7, len: 5.5, w: 0.9, dash: 0.24, hover: 1.0, rest: 1.4 }, mantis: { wind: 0.6, len: 2.6, spread: 0.55, flower: 1.0, fr: 1.25, rest: 1.6 }, drake: { wind: 1.0, r: 1.15, patch: 3.2, drink: 1.3, rest: 1.6 }, stag: { wind: 1.0, len: 7.5, w: 1.4, speed: 12, tangle: 1.5, rest: 1.4 } };
  const reach = (X, x, y, a, len) => { let d = 0.4; for (; d < len; d += 0.25) { const tx = Math.floor(x + Math.cos(a) * d), ty = Math.floor(y + Math.sin(a) * d); const t = X.tileAt ? X.tileAt(tx, ty) : 1; if (t === T_SOLID || t === T_GAP) break; } return Math.max(0.8, d - 0.3); };
  if (typeof DunAI !== 'undefined' && DunAI.mon) Object.assign(DunAI.mon, {
    thornfae(m, A, X) { const B = RULE.fae, S = m.r13a;
      if (S) { S.t += A.dt; m.face = Math.cos(S.a) >= 0 ? 1 : -1;
        if (S.t < B.wind) { m.mode = 'aim'; return; }
        const u = cl((S.t - B.wind) / B.dash, 0, 1);
        if (u < 1) { m.mode = 'dash'; X.moveEnt(m, Math.cos(S.a) * S.len / B.dash * A.dt, Math.sin(S.a) * S.len / B.dash * A.dt); if (!S.hit && X.inLine(S.x, S.y, S.a, S.len, B.w) && Math.hypot(X.me.x - m.x, X.me.y - m.y) < m.r + X.me.r + 0.3) { S.hit = true; X.hurtPet(m.dmg * 1.2, m); } return; }
        m.mode = 'hover'; if (S.t > B.wind + B.dash + B.hover) { m.r13a = null; m.mode = null; m.cd = B.rest + Math.random(); } return; }
      m.mode = null; if (A.d > 3.5 || !A.los()) A.steer(A.sp); else if (A.d < 2.2) X.moveEnt(m, -A.ux * A.sp * A.dt, -A.uy * A.sp * A.dt);
      if (m.cd <= 0 && A.d < 5 && A.los()) { const a = A.a, len = reach(X, m.x, m.y, a, B.len); m.r13a = { t: 0, a, x: m.x, y: m.y, len }; X.warn({ shape: 'line', x: m.x, y: m.y, a, len, w: B.w, life: B.wind + B.dash * 0.5, max: B.wind + B.dash * 0.5, src: m, color: LP.JADE_HI }); } },
    orchidmantis(m, A, X) { const B = RULE.mantis, S = m.r13a;
      if (S) { S.t += A.dt;
        if (S.kind === 'v') { m.face = Math.cos(S.a) >= 0 ? 1 : -1; m.mode = 'aim'; if (S.t >= B.wind && !S.done) { S.done = true; sfx(X, 'slash'); if (X.inCone(S.x, S.y, S.a, B.len, B.spread)) X.hurtPet(m.dmg * 1.25, m); } if (S.t > B.wind + 0.35) { m.r13a = null; m.mode = null; m.cd = B.rest + Math.random(); } return; }
        m.mode = 'cast'; if (S.t >= B.flower && !S.done) { S.done = true; sfx(X, 'thud'); try { X.ring(S.x, S.y, B.fr, 0.15, 0.35, LP.FUCHSIA); } catch (e) {} if (Math.hypot(X.me.x - S.x, X.me.y - S.y) < B.fr + X.me.r * 0.4) X.hurtPet(m.dmg * 1.2, m); }
        if (S.t > B.flower + 0.4) { m.r13a = null; m.mode = null; m.cd = B.rest + Math.random() * 1.2; } return; }
      m.mode = null; if (A.d > 2 || !A.los()) A.steer(A.sp);
      if (m.cd <= 0 && A.los()) { if (A.d < 2.4) { const a = A.a; m.r13a = { kind: 'v', t: 0, a, x: m.x, y: m.y }; X.warn({ shape: 'cone', x: m.x, y: m.y, a, len: B.len, spread: B.spread, life: B.wind, max: B.wind, src: m, color: LP.FUCHSIA }); }
        else if (A.d < 6.5) { const x = X.me.x, y = X.me.y; m.r13a = { kind: 'f', t: 0, x, y }; X.warn({ x, y, r: B.fr, life: B.flower, max: B.flower, src: m, color: LP.FUCHSIA }); if (CUR) CUR.flowers.push({ x, y, t: 0, dur: B.flower, r: B.fr }); } } },
    nectardrake(m, A, X) { const B = RULE.drake, S = m.r13a;
      if (S) { S.t += A.dt;
        if (S.t < B.wind) { m.mode = 'aim'; return; }
        if (!S.done) { S.done = true; sfx(X, 'splash'); try { X.ring(S.x, S.y, 0.2, B.r, 0.3, LP.HONEY); } catch (e) {} if (Math.hypot(X.me.x - S.x, X.me.y - S.y) < B.r + X.me.r * 0.4) X.hurtPet(m.dmg * 1.15, m); if (CUR) CUR.amber.push({ x: S.x, y: S.y, r: B.r * 0.95, t: 0, life: B.patch }); }
        m.mode = 'drink'; m.z = 0; if (S.t > B.wind + B.drink) { m.r13a = null; m.mode = null; m.cd = B.rest + Math.random(); } return; }
      m.mode = null; if (A.d > 4.5 || !A.los()) A.steer(A.sp); else if (A.d < 3) X.moveEnt(m, -A.ux * A.sp * A.dt, -A.uy * A.sp * A.dt);
      if (m.cd <= 0 && A.d < 6.5) { let x = X.me.x, y = X.me.y; if (CUR && CUR.nearPad(x, y)) { m.cd = 0.5; return; } m.r13a = { t: 0, x, y }; X.warn({ x, y, r: B.r, life: B.wind, max: B.wind, src: m, color: LP.HONEY }); if (CUR) CUR.drops.push({ x, y, t: 0, dur: B.wind, r: B.r }); } },
    heartstag(m, A, X) { const B = RULE.stag, S = m.r13a;
      if (S) { S.t += A.dt; m.face = Math.cos(S.a) >= 0 ? 1 : -1;
        if (S.t < B.wind) { m.mode = 'aim'; return; }
        const run = S.t - B.wind, dur = S.len / B.speed;
        if (run < dur) { m.mode = 'charge'; X.moveEnt(m, Math.cos(S.a) * B.speed * A.dt, Math.sin(S.a) * B.speed * A.dt); if (!S.hit && Math.hypot(X.me.x - m.x, X.me.y - m.y) < m.r + X.me.r + 0.2) { S.hit = true; X.hurtPet(m.dmg * 1.3, m); try { X.push(S.a, 1.4); } catch (e) {} } return; }
        m.mode = 'tangle'; if (run > dur + B.tangle) { m.r13a = null; m.mode = null; m.cd = B.rest + Math.random(); } return; }
      m.mode = null; if (A.d > 2.5 || !A.los()) A.steer(A.sp);
      if (m.cd <= 0 && A.d < 6.5 && A.d > 1.6 && A.los()) { const a = A.a, len = reach(X, m.x, m.y, a, B.len); m.r13a = { t: 0, a, x: m.x, y: m.y, len }; X.warn({ shape: 'line', x: m.x, y: m.y, a, len, w: B.w, life: B.wind + 0.2, max: B.wind + 0.2, src: m, color: LP.VINE }); } },
  });

  /* ======================= the stage ======================= */
  function makeLove(X, self, H) {
    const M = X.M, me = X.me, g = X.g, F = LOVE, W0 = F.W, GOAL = 200;
    const surfAt = (x, y) => { const tx = Math.floor(x) - 1, ty = Math.floor(y) - 1; if (tx < 0 || ty < 0 || tx >= W0 || ty >= F.H) return 0; return F.SA[ty * W0 + tx]; };
    const WL = wells(X, self, H, [['a', 'b', -1], ['c', 'd', 1]], surfAt);
    const orchid = (M.marks.O || [])[0], amberDrop = (M.marks.A || [])[0];
    const pads = []; WL.list.forEach(w => pads.push(w.a, w.b));
    const C = { amber: [], drops: [], flowers: [], nearPad: (x, y) => pads.some(p => Math.hypot(x - p.x, y - p.y) < 2.2) };
    CUR = C;
    // Evermore's scenery painted once (20zzm5b: the lagoon, the forest, the Heart Orchid, the amber; absent or switched off: the flat pictures below)
    const SC = typeof R13_LOVE_SCENE !== 'undefined' && R13_LOVE_SCENE ? R13_LOVE_SCENE.attach(X, { F, surfAt, orchid, amber: amberDrop, pads, start: { x: me.x, y: me.y }, wells: WL.list.map(w => [w.a, w.b]) }) : null;
    const spots = []; for (let ty = 1; ty < M.MH - 1; ty++) for (let tx = 1; tx < M.MW - 1; tx++) { if (!X.tileAt) break; const t = X.tileAt(tx, ty); if (t !== T_FLOOR && t !== T_BRIDGE && t !== T_MUD) continue;
      const x = tx + 0.5, y = ty + 0.5; if (Math.hypot(x - me.x, y - me.y) < 7 || pads.some(p => Math.hypot(x - p.x, y - p.y) < 3) || (orchid && Math.hypot(x - orchid.x, y - orchid.y) < 9)) continue; spots.push({ x, y }); }
    let sd = ((R13.run().run | 0) * 7919 + 29) % 2147483647 || 1; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const MIX = ['thornfae', 'thornfae', 'thornfae', 'thornfae', 'thornfae', 'thornfae', 'orchidmantis', 'orchidmantis', 'orchidmantis', 'orchidmantis', 'orchidmantis', 'nectardrake', 'nectardrake', 'nectardrake', 'nectardrake', 'nectardrake', 'heartstag', 'heartstag', 'heartstag', 'heartstag'];
    const made = [], all = spots.slice();
    // (R13 XO) Xoth's checkpoint: once it has risen this run, a retry starts on the orchid's edge with the two hundred still beaten
    const xoCk = typeof R13_XOTH !== 'undefined' && orchid && R13_XOTH.checkpoint(R13.run()); if (xoCk) { me.x = orchid.x; me.y = orchid.y + 5.6; me.vx = me.vy = 0; }
    for (let n = 0; n < GOAL && !xoCk; ) { const s = spots.length ? spots.splice(Math.floor(R() * spots.length), 1)[0] : all[Math.floor(R() * all.length)]; if (!s) break; const k = Math.min(GOAL - n, 3 + Math.floor(R() * 3)), pk = 150 + made.length;
      for (let j = 0; j < k; j++) { const a = j / k * TAU, q = X.freeSpot(s.x + Math.cos(a) * 0.8, s.y + Math.sin(a) * 0.8, 0.4) || s, t = MIX[Math.floor(R() * MIX.length)], m = X.spawnMon(t, q.x, q.y, { pack: pk, room: 0, flank: a, rift: true });
        if (m) { m.r13 = 'love:' + (n + 1); made.push(m); } n++; }
      for (let i = spots.length - 1; i >= 0; i--) if (Math.hypot(spots[i].x - s.x, spots[i].y - s.y) < 2.4) spots.splice(i, 1); }
    g.total = made.length;
    const left = () => H.monstersLeft(), killed = () => Math.max(0, GOAL - left());
    const S = { t: 0, open: false, openT: 0, intro: false };
    setTimeout(() => { if (!S.intro) { S.intro = true; say(X, 'Love · Evermore', 'The forest opens as you approach', LP.BLUSH, 3.2); } }, 700);
    function openBranches() { for (const L of F.branch) for (const [tx, ty] of L) { try { X.setTile(tx + 1, ty + 1, T_BRIDGE); } catch (e) {} } }
    return {
      surfAt, petSurf: () => { const a = WL.petAng(); return a != null ? a : g.roll.a; }   /* (v580) the pet is drawn turned exactly as far as the camera: always upright on screen */,
      update(dt) { S.t += dt; const riding = WL.update(dt);
        const tgt = riding && WL.petAng() != null ? WL.petAng()   /* (v580) the camera turns with the pet through the whole flight: the pet stays upright on screen and the world spins round it */
          : surfAt(me.x, me.y);
        if (riding) g.roll.a = tgt; else { let d = tgt - g.roll.a; d = Math.atan2(Math.sin(d), Math.cos(d)); g.roll.a += d * Math.min(1, dt * (calm() ? 12 : 5)); if (Math.abs(d) < 1e-3) g.roll.a = tgt; }
        if (Math.abs(g.roll.a) < 1e-4) g.roll.a = 0;
        // the hazards' own marks: the amber patches slow (none on a pad), the drops and closing flowers run out
        for (let i = C.amber.length - 1; i >= 0; i--) { const a = C.amber[i]; a.t += dt; if (a.t > a.life || S.open) { C.amber.splice(i, 1); continue; } if (!me.dodge && Math.hypot(a.x - me.x, a.y - me.y) < a.r + me.r * 0.4) me.chill = Math.max(me.chill || 0, 0.3); }
        for (const L of [C.drops, C.flowers]) for (let i = L.length - 1; i >= 0; i--) { L[i].t += dt; if (L[i].t > L[i].dur + 0.4) L.splice(i, 1); }
        // two hundred down: paired flowers open along the two branches to the Heart Orchid
        if (!S.open && killed() >= GOAL && orchid) { S.open = true; S.openT = S.t; openBranches(); const XO = typeof R13_XOTH !== 'undefined' ? R13_XOTH : null; if (!XO) { self.done = true; H.setExit(orchid.x, orchid.y, 'The Heart Orchid'); }
          say(X, 'Paired flowers open along the branches', 'The Heart Orchid waits in the middle of the lagoon', LP.BLUSH, 3.6); sfx(X, 'fanfare'); }
        // (R13 XO) Xoth wakes on the first step onto the petals (20zzm5x: R13_XOTH); its fall makes the orchid's heart the way out
        if (S.open && !S.xo && orchid && typeof R13_XOTH !== 'undefined' && Math.hypot(me.x - orchid.x, me.y - orchid.y) < F.orchidR - 0.3) { S.xo = true;
          if (!R13_XOTH.begin(X, H, self, { cx: orchid.x, cy: orchid.y, r: F.orchidR, ck: xoCk })) { self.done = true; H.setExit(orchid.x, orchid.y, 'The Heart Orchid'); } } },
      drawGround(c) { if (SC) SC.drawGround(c); WL.draw(c); const T = X.Tz();
        // the Heart Orchid: a giant blush moth orchid on the lagoon, its petals the arena (a plain picture until its GPU model)
        if (orchid && !(typeof R13_XOTH !== 'undefined' && R13_XOTH.active()) && !(SC && SC.drawOrchid(c, S.t, S.open))) {   // (R13 XO: Xoth's own bed of petals while it fights)
          const ox = X.sx(orchid.x), oy = X.sy(orchid.y), R0 = T * F.orchidR, br = 0.5 + 0.5 * Math.sin(S.t * 1.3);
          c.save(); c.translate(ox, oy); for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * TAU / 5, w = i % 2 ? 0.9 : 1.1; c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(R0 * 0.35, -R0 * 0.45 * w, R0 * 1.05, -R0 * 0.42 * w, R0 * 1.05, 0); c.bezierCurveTo(R0 * 1.05, R0 * 0.42 * w, R0 * 0.35, R0 * 0.45 * w, 0, 0); c.fillStyle = hexA(i % 2 ? LP.PETAL : LP.BLUSH, 0.32); c.fill(); c.strokeStyle = hexA(LP.FUCHSIA, 0.35); c.lineWidth = Math.max(1, T * 0.05); c.stroke(); c.restore(); }
          glowAt(c, 0, 0, R0 * 0.7, LP.FUCHSIA, 0.12 + 0.08 * br + (S.open ? 0.15 : 0)); c.fillStyle = hexA('#0A0A14', 0.85); ell(c, 0, 0, T * 0.6, T * 0.5); c.fill(); glowAt(c, 0, 0, T * 1.2, LP.HONEY_HI, S.open ? 0.35 : 0.1); c.restore(); }
        // the amber drop round a stretch of the forked bough: a great honey teardrop seen from below
        if (amberDrop && !(SC && SC.drawAmber(c, S.t))) { const ax = X.sx(amberDrop.x), ay = X.sy(amberDrop.y); c.save(); c.globalAlpha = 0.28; c.fillStyle = LP.HONEY; ell(c, ax, ay, T * 3.4, T * 2.6); c.fill(); c.globalAlpha = 1; c.strokeStyle = hexA(LP.HONEY_HI, 0.6); c.lineWidth = Math.max(1, T * 0.06); ell(c, ax, ay, T * 3.4, T * 2.6); c.stroke(); glowAt(c, ax, ay, T * 3, LP.HONEY, 0.18); c.restore(); }
        // the amber patches (sticky), the falling drops' shadows (contracting rims), the closing flowers (an inward-moving outline)
        for (const a of C.amber) { const k = 1 - a.t / a.life; c.save(); c.globalAlpha = 0.55 * Math.min(1, k * 3); c.fillStyle = LP.HONEY; ell(c, X.sx(a.x), X.sy(a.y), a.r * T, a.r * T * 0.82); c.fill(); c.globalAlpha = 0.7 * Math.min(1, k * 3); c.strokeStyle = LP.HONEY_HI; c.lineWidth = Math.max(1, T * 0.05); c.stroke(); c.restore(); }
        for (const d of C.drops) { const u = cl(d.t / d.dur, 0, 1), xs = X.sx(d.x), ys = X.sy(d.y); c.save(); c.fillStyle = `rgba(40,20,0,${0.15 + 0.3 * u})`; ell(c, xs, ys, d.r * T * (0.4 + 0.6 * u), d.r * T * 0.8 * (0.4 + 0.6 * u)); c.fill();
          c.strokeStyle = hexA(LP.HONEY_HI, 0.85); c.lineWidth = Math.max(1, T * 0.06); ell(c, xs, ys, d.r * T * (1.4 - 0.4 * u), d.r * T * 0.8 * (1.4 - 0.4 * u)); c.stroke(); c.restore(); }
        for (const f of C.flowers) { const u = cl(f.t / f.dur, 0, 1), xs = X.sx(f.x), ys = X.sy(f.y), shut = f.t > f.dur ? cl((f.t - f.dur) / 0.25, 0, 1) : 0; c.save(); c.translate(xs, ys); c.scale(1, 0.82);
          for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + u * 0.4, L = f.r * T * (1 - shut * 0.8); c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.5, -L * 0.32, L, -L * 0.05); c.quadraticCurveTo(L * 0.7, L * 0.12, 0, 0); c.fillStyle = hexA(i % 2 ? LP.WHITE : LP.PETAL, 0.38 + 0.3 * u); c.fill(); c.restore(); }
          c.strokeStyle = hexA(LP.FUCHSIA, 0.9); c.lineWidth = Math.max(1.2, T * 0.06); c.beginPath(); c.arc(0, 0, f.r * T * (1.25 - 0.25 * u), 0, TAU); c.stroke(); c.restore(); } },
      drawOver(c) {},
      goal() { return S.open ? 'Reach the Heart Orchid' : `Monsters ${killed()}/${GOAL}`; },
      hint() { return null; },
    };
  }

  /* ======================= into the rift: the door's stage, the door built ======================= */
  const STAGE = { kind: 'puzzle', trial: true, biome: 'r13love', name: 'Love · Evermore, the Deathly Paradise', goal: 'Defeat all 200 monsters, then face Xoth on the Heart Orchid',
    how: 'A fairy rainforest round one lagoon, a second canopy growing down from above. Gold rings are gravity wells: the blush orchid throws you up the waterfall onto the underside of the fern shelf; the east spring orchid crosses between the two crowns. Two hundred monsters; then flowers open along the branches to the Heart Orchid, where Xoth waits.',
    layout: LOVE.layout, legend: LOVE.legend, make: makeLove };
  if (R13.Rf && Array.isArray(R13.Rf.stages)) { R13.Rf.stages[2] = STAGE; R13.DOORS.love.built = true; if (Array.isArray(R13.Rf.mons)) for (const t of LOVE_MONS) if (R13.Rf.mons.indexOf(t) < 0) R13.Rf.mons.push(t); }
  return { LOVE, LP, LOVE_MONS, RULE, STAGE, makeLove };
})();
if (typeof window !== 'undefined') window.R13_LOVE = R13_LOVE;
