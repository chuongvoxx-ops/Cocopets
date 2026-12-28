/* ---------- v539 AT: the Last Shelter's traps (Rift 05, the Pale Aurora: its third dungeon, the whiteout, on its ice islands) ----------
   The user, 2026-12-15: "More unique traps ... here in dungeon 3". Four traps of the blizzard's own, laid on the islands' floors
   (never on the start island, by a device's end, at the way on, on a bridge or by a shrine, stone, pack or the floor's own traps).
   Each TELLS by its own glow and motion only (no red circles, no countdowns):
     yeti   FROST-BREATH IDOLS  a yeti's head carved in old blue ice on a block: come near and its eyes kindle as frost winds into
                                its jaws, then it breathes a cone of freezing wind along the floor (a blow, and a chill): keep out
                                of its line, or roll through
     vent   FROST GEYSERS       a vent in the ice ringed with heaved-up chunks: cold mist creeps from it and its cracks light from
                                below as it rumbles, then it throws up a column of freezing spray (it keeps its own beat)
     thin   CREAKING BLACK ICE  a pane of dark glassy ice in the snow: step on it and white cracks race out from under you with a
                                groan, then it bursts in a puff of freezing mist that chills you (slow) and stings: keep moving
     flake  SNOWFLAKE SIGILS    a six-armed frost sigil inlaid in the ice: its arms light from the middle outward, then spears of
                                ice burst up along all six arms (the wedges between the arms are safe at its rim): step between
                                the arms, step off it, or roll
   Damage is the floor's own (as the Sepulchre's traps, 20s6): 12 x the floor's dmgMul x each kind's share, held to 4..12% of the
   pet's health, through hurtPet with no source (traps are not foes). A dodge roll passes through every one. Monsters caught take
   twice it; bosses, mini bosses and the fiend never. The chill: the engine's walking-speed mods (g.mvMods.aurchill), a monster's
   own chill. Only traps within 13 tiles run; the first of each kind the pet meets in a session plays once, harmlessly ("Safe to
   watch"), with a banner naming its tell.
   Art: each picture is painted ONCE per sharpness into a canvas (2D gradients and facets, in the blizzard's cold light) and only
   laid with drawImage each frame; its glow is a second picture laid additively. The live light is the shared GPU painter's
   (NIDHOGG_MOVES.FGFX: glow, star, rbeam, smoke) laid into the dungeon's own pass (20b's DQ, AUR_TRAPS.lay), else one pass of its
   own; nothing is painted per frame. st.lowFx drops the calm traps' breathing light and thins the mist and the spray.
   Memory: the field and the pictures are let go when a stage is made or closed; the pictures are warmed on the loading screen.
   window.__AURT = 0 turns all of it off (the floor as before). API (global AUR_TRAPS): place(X, H, o) -> field; clear(); release();
   lay(c, Q); KINDS; fields(); stats; warm(P) */
var AUR_TRAPS = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot, lerp = (a, b, u) => a + (b - a) * u, ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const W_ = () => typeof window !== 'undefined' ? window : {};
  const off = () => W_().__AURT === 0;
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const fgx = () => { try { if (W_().__AURT_GL === 0) return null; const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  const hh = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const R1 = s => { let x = (s >>> 0) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const STATS = { painted: 0, paintMs: 0, draws: 0, fields: 0, gpu: 0, laid: 0, released: 0 };
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const FR = 0.7;   // (a round thing on the floor: its depth over its width)

  /* ======================= the kinds ======================= (times in s, sizes in tiles) */
  const KINDS = {
    yeti: { name: 'FROST-BREATH IDOLS', tell: 'Come near the ice idol and its eyes kindle as frost winds into its jaws, then it breathes a freezing gale along the floor: keep out of its line, or roll through', col: '#8FE3FF', hi: '#F2FCFF', dmgK: 1.0, trig: 3.2, side: 1.5, warn: 1.05, burst: 1.0, hitA: 0.12, hitB: 0.85, rest: 2.6, L: 3.1, half: 0.42, chill: 1.8, shove: 0.9 },
    vent: { name: 'FROST GEYSERS', tell: 'Cold mist creeps from the vent and its cracks light from below as it rumbles, then it throws up a column of freezing spray: step back from it', col: '#9BE9FF', hi: '#FFFFFF', dmgK: 1.0, r: 0.9, warn: 1.25, burst: 0.65, hitW: 0.38, per: [4.4, 6.0], shove: 1.2 },
    thin: { name: 'CREAKING BLACK ICE', tell: 'Step on the dark ice and white cracks race out from under you with a groan, then it bursts in freezing mist that chills you: keep moving off it', col: '#B8EEFF', hi: '#FFFFFF', dmgK: 0.55, r: 0.78, warn: 0.75, burst: 0.45, hitW: 0.3, rest: 3.0, chill: 2.2 },
    flake: { name: 'SNOWFLAKE SIGILS', tell: 'The sigil\'s six arms light from the middle outward, then spears of ice burst up along every arm: stand in a wedge between the arms, step off it, or roll', col: '#A6E6FF', hi: '#FFFFFF', dmgK: 1.1, R: 1.25, warn: 1.35, burst: 0.75, hitW: 0.42, band: 0.24, per: [4.8, 6.4], shove: 1.0 },
  };
  const MIX = { yeti: 3, vent: 4, thin: 4, flake: 3 }, COUNT = 14, GAP = 2.5;
  const NEED = { yeti: 0.8, vent: 0.85, thin: 0.85, flake: 1.15 }, EDGE = 0.85;
  const CHILL_K = 0.55, YS = 1.22;   // (the idol drawn a fifth larger than its picture's tiles)

  /* ======================= the pictures (painted once per sharpness) ======================= */
  const CACHE = new Map(); let BASE = 0, budT = 0, budMs = 0;
  const mk = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  function poly(c, pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); }
  function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); }
  // (a faceted crystal standing from (x, y) up to height h, half width w, leaning lean: its lit face, its shade face, an edge of light)
  function crystal(c, x, y, w, h, lean, P, tone) { const tx = x + lean * h, ty = y - h, sh = tone || 0;
    c.fillStyle = rgba([150 - sh * 30, 205 - sh * 20, 236], 0.96); poly(c, [[x - w, y], [tx, ty], [x + w * 0.1, y + w * 0.25]]); c.fill();
    const g = c.createLinearGradient(x, ty, x + w, y); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.45, '#DDF4FF'); g.addColorStop(1, '#8CC7E6'); c.fillStyle = g; poly(c, [[x + w * 0.1, y + w * 0.25], [tx, ty], [x + w, y]]); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = Math.max(1, P * 0.012); c.beginPath(); c.moveTo(x + w * 0.1, y + w * 0.25); c.lineTo(tx, ty); c.stroke();
    c.strokeStyle = 'rgba(40,90,140,0.35)'; c.lineWidth = Math.max(1, P * 0.008); poly(c, [[x - w, y], [tx, ty], [x + w, y]]); c.stroke(); }
  function snowPile(c, x, y, rx, ry, P) { const g = c.createRadialGradient(x - rx * 0.3, y - ry * 0.6, ry * 0.1, x, y, rx); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.6, '#EAF4FB'); g.addColorStop(1, 'rgba(196,216,232,0)'); c.fillStyle = g; ell(c, x, y, rx, ry); c.fill(); }

  const DEFS = {
    // ---- the frost geyser: its vent, ringed with heaved-up ice; 'ventg' its light from below ----
    vent: { box: [-1.25, -1.15, 1.25, 0.9], paint(c, P, ax, ay, glow) { const rx = 0.56 * P, ry = rx * FR, R = R1(31);
        if (glow) { const g = c.createRadialGradient(ax, ay, 0, ax, ay, rx * 1.05); g.addColorStop(0, 'rgba(210,250,255,1)'); g.addColorStop(0.5, 'rgba(110,220,255,0.75)'); g.addColorStop(1, 'rgba(60,160,255,0)'); c.fillStyle = g; c.save(); c.translate(ax, ay); c.scale(1, FR); c.translate(-ax, -ay); ell(c, ax, ay, rx * 1.05, rx * 1.05); c.fill(); c.restore();
          c.strokeStyle = 'rgba(150,235,255,0.95)'; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, L = (0.62 + 0.35 * hh(i, 4)) * P; c.lineWidth = Math.max(1, P * (0.03 - 0.012 * hh(i, 9))); c.beginPath(); let x = ax + Math.cos(a) * rx * 0.9, y = ay + Math.sin(a) * ry * 0.9; c.moveTo(x, y); for (let s = 1; s <= 4; s++) { const aa = a + (hh(i, s) - 0.5) * 0.6, d = rx * 0.9 + L * s / 4; x = ax + Math.cos(aa) * d; y = ay + Math.sin(aa) * d * FR; c.lineTo(x, y); } c.stroke(); } return; }
        // contact shadow, the snow round it
        { const g = c.createRadialGradient(ax, ay + ry * 0.2, rx * 0.4, ax, ay + ry * 0.2, rx * 2.0); g.addColorStop(0, 'rgba(30,60,100,0.35)'); g.addColorStop(1, 'rgba(30,60,100,0)'); c.fillStyle = g; ell(c, ax, ay + ry * 0.2, rx * 2.0, ry * 2.0); c.fill(); }
        snowPile(c, ax, ay + ry * 0.15, rx * 1.95, ry * 1.85, P);
        // the cracks through the ice round it (dark; their light is 'ventg')
        c.strokeStyle = 'rgba(38,84,130,0.75)'; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, L = (0.62 + 0.35 * hh(i, 4)) * P; c.lineWidth = Math.max(1, P * (0.032 - 0.012 * hh(i, 9))); c.beginPath(); let x = ax + Math.cos(a) * rx * 0.9, y = ay + Math.sin(a) * ry * 0.9; c.moveTo(x, y); for (let s = 1; s <= 4; s++) { const aa = a + (hh(i, s) - 0.5) * 0.6, d = rx * 0.9 + L * s / 4; x = ax + Math.cos(aa) * d; y = ay + Math.sin(aa) * d * FR; c.lineTo(x, y); } c.stroke(); }
        // the hole: deep blue, a rim of clear ice
        { const g = c.createRadialGradient(ax, ay - ry * 0.25, rx * 0.05, ax, ay, rx); g.addColorStop(0, '#061430'); g.addColorStop(0.55, '#123B6A'); g.addColorStop(0.85, '#3E86B8'); g.addColorStop(1, '#A8DDF5'); c.fillStyle = g; ell(c, ax, ay, rx, ry); c.fill();
          c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = Math.max(1, P * 0.02); c.beginPath(); c.ellipse(ax, ay, rx * 0.98, ry * 0.98, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }
        // the throat's teeth: icicles round its lip, leaning in over the dark
        for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.1, x0 = ax + Math.cos(a) * rx * 0.97, y0 = ay + Math.sin(a) * ry * 0.97, L = rx * (0.2 + 0.18 * hh(i, 6)), x1 = ax + Math.cos(a) * (rx * 0.97 - L), y1 = ay + Math.sin(a) * (ry * 0.97 - L * FR) + (Math.sin(a) < 0 ? L * 0.35 : 0), w = rx * 0.07, nx = -Math.sin(a) * w, ny = Math.cos(a) * w * FR;
          c.fillStyle = Math.sin(a) < 0 ? 'rgba(236,248,255,0.95)' : 'rgba(150,200,232,0.9)'; poly(c, [[x0 + nx, y0 + ny], [x0 - nx, y0 - ny], [x1, y1]]); c.fill(); }
        // the heaved-up chunks round it, back ones first
        const ch = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + R() * 0.3, d = rx * (1.1 + 0.2 * R()), big = i % 4 === 1 ? 1.6 : 1; ch.push([a, ax + Math.cos(a) * d, ay + Math.sin(a) * d * FR, (0.08 + 0.08 * R()) * P * big, (0.16 + 0.3 * R() * (Math.sin(a) < 0 ? 1 : 0.55)) * P * big, (R() - 0.5) * 0.5 + Math.cos(a) * 0.4]); }
        ch.sort((a, b) => a[2] - b[2]); for (const q of ch) crystal(c, q[1], q[2], q[3], q[4], q[5], P, hh(q[1] | 0, 3));
        for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 1.1; snowPile(c, ax + Math.cos(a) * rx * 1.35, ay + Math.sin(a) * ry * 1.35 + P * 0.03, P * 0.16, P * 0.07, P); } } },
    // ---- the black ice: a dark glassy pane in the snow; 'thinc' its cracks (white; laid as they spread) ----
    thin: { box: [-1.0, -0.8, 1.0, 0.8], paint(c, P, ax, ay, glow) { const rx = 0.8 * P, ry = rx * FR, R = R1(77);
        if (glow) { c.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + (hh(i, 2) - 0.5) * 0.5; let x = ax, y = ay; c.beginPath(); c.moveTo(x, y); for (let s = 1; s <= 6; s++) { const aa = a + (hh(i, s + 3) - 0.5) * 0.7, d = rx * s / 6 * (0.86 + 0.12 * hh(i, 1)); x = ax + Math.cos(aa) * d; y = ay + Math.sin(aa) * d * FR; c.lineTo(x, y);
              if (s === 3 || s === 5) { const ba = aa + (hh(i, s) < 0.5 ? 0.7 : -0.7), bl = rx * 0.22; c.moveTo(x, y); c.lineTo(x + Math.cos(ba) * bl, y + Math.sin(ba) * bl * FR); c.moveTo(x, y); } }
            c.strokeStyle = 'rgba(140,220,255,0.55)'; c.lineWidth = Math.max(2, P * 0.06); c.stroke(); c.strokeStyle = 'rgba(255,255,255,1)'; c.lineWidth = Math.max(1, P * 0.022); c.stroke(); }
          for (const f of [0.38, 0.7]) { c.strokeStyle = 'rgba(230,248,255,0.85)'; c.lineWidth = Math.max(1, P * 0.014); c.beginPath(); for (let j = 0; j < 14; j++) { const a0 = j / 14 * TAU + hh(j, 7), a1 = a0 + 0.25 + 0.2 * hh(j, 5); c.moveTo(ax + Math.cos(a0) * rx * f, ay + Math.sin(a0) * ry * f); c.lineTo(ax + Math.cos(a1) * rx * f * 1.04, ay + Math.sin(a1) * ry * f * 1.04); } c.stroke(); } return; }
        snowPile(c, ax, ay, rx * 1.28, ry * 1.32, P);
        const g = c.createRadialGradient(ax - rx * 0.2, ay - ry * 0.3, rx * 0.05, ax, ay, rx); g.addColorStop(0, '#0D2742'); g.addColorStop(0.6, '#1C4A6E'); g.addColorStop(0.92, '#3F7FA8'); g.addColorStop(1, 'rgba(160,214,240,0.9)'); c.fillStyle = g;
        // (a ragged rim: the snow drifted over its edge)
        const rim = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, k = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * (hh(i, 3) - 0.5); rim.push([ax + Math.cos(a) * rx * k, ay + Math.sin(a) * ry * k]); } poly(c, rim); c.fill();
        c.save(); poly(c, rim); c.clip();
        // frozen bubbles, a long sheen, the sky in it
        for (let i = 0; i < 18; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 0.85, x = ax + Math.cos(a) * rx * d, y = ay + Math.sin(a) * ry * d, r = P * (0.012 + 0.03 * R()); c.fillStyle = 'rgba(200,236,255,0.32)'; ell(c, x, y, r, r * 0.8); c.fill(); c.fillStyle = 'rgba(255,255,255,0.6)'; ell(c, x - r * 0.3, y - r * 0.3, r * 0.3, r * 0.25); c.fill(); }
        const s = c.createLinearGradient(ax - rx, ay - ry, ax + rx, ay + ry); s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(0.42, 'rgba(255,255,255,0)'); s.addColorStop(0.5, 'rgba(255,255,255,0.32)'); s.addColorStop(0.56, 'rgba(255,255,255,0)'); s.addColorStop(0.66, 'rgba(255,255,255,0.14)'); s.addColorStop(0.7, 'rgba(255,255,255,0)'); c.fillStyle = s; c.fillRect(ax - rx, ay - ry, rx * 2, ry * 2);
        c.strokeStyle = 'rgba(120,180,220,0.3)'; c.lineWidth = Math.max(1, P * 0.01); for (let i = 0; i < 5; i++) { const a = R() * TAU, d = rx * (0.2 + 0.5 * R()); c.beginPath(); c.moveTo(ax + Math.cos(a) * d, ay + Math.sin(a) * d * FR); c.lineTo(ax + Math.cos(a + 0.6) * d * 1.3, ay + Math.sin(a + 0.6) * d * FR * 1.3); c.stroke(); }
        c.restore();
        c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = Math.max(1, P * 0.018); c.beginPath(); for (let i = 15; i <= 26; i++) { const p = rim[i % 28]; i === 15 ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]); } c.stroke();
        for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.4; snowPile(c, ax + Math.cos(a) * rx * 1.02, ay + Math.sin(a) * ry * 1.02, P * (0.12 + 0.08 * hh(i, 1)), P * 0.06, P); } } },
    // ---- the snowflake sigil inlaid in the ice; 'flakeg' its arms' light ----
    flake: { box: [-1.45, -1.05, 1.45, 1.05], paint(c, P, ax, ay, glow) { const R0 = KINDS.flake.R * P;
        const arms = (lw, col) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6, ex = Math.cos(a), ey = Math.sin(a) * FR; c.moveTo(ax + ex * R0 * 0.16, ay + ey * R0 * 0.16); c.lineTo(ax + ex * R0 * 0.95, ay + ey * R0 * 0.95);
            for (const [f, bl] of [[0.42, 0.22], [0.66, 0.2], [0.84, 0.12]]) for (const s of [-1, 1]) { const ba = a + s * 0.85, bx = ax + ex * R0 * f, by = ay + ey * R0 * f; c.moveTo(bx, by); c.lineTo(bx + Math.cos(ba) * R0 * bl, by + Math.sin(ba) * R0 * bl * FR); } }
          c.stroke(); };
        if (glow) { arms(Math.max(3, P * 0.11), 'rgba(110,210,255,0.55)'); arms(Math.max(1.5, P * 0.04), 'rgba(235,252,255,1)'); const g = c.createRadialGradient(ax, ay, 0, ax, ay, R0 * 0.3); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(140,220,255,0)'); c.fillStyle = g; ell(c, ax, ay, R0 * 0.3, R0 * 0.3 * FR); c.fill(); return; }
        snowPile(c, ax, ay, R0 * 1.12, R0 * FR * 1.12, P);
        { const g = c.createRadialGradient(ax, ay - R0 * 0.2, R0 * 0.1, ax, ay, R0); g.addColorStop(0, '#D9F1FB'); g.addColorStop(0.75, '#A9D4EA'); g.addColorStop(1, '#88BCD8'); c.fillStyle = g; ell(c, ax, ay, R0, R0 * FR); c.fill(); }
        c.strokeStyle = 'rgba(60,110,160,0.55)'; c.lineWidth = Math.max(1, P * 0.025); ell(c, ax, ay, R0 * 0.98, R0 * FR * 0.98); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = Math.max(1, P * 0.012); ell(c, ax, ay, R0 * 0.9, R0 * FR * 0.9); c.stroke();
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = ax + Math.cos(a) * R0 * 0.94, y = ay + Math.sin(a) * R0 * FR * 0.94; c.fillStyle = i % 2 ? 'rgba(255,255,255,0.9)' : 'rgba(70,130,180,0.6)'; ell(c, x, y, P * 0.028, P * 0.02); c.fill(); }
        arms(Math.max(2, P * 0.07), 'rgba(40,86,130,0.6)'); arms(Math.max(1, P * 0.03), 'rgba(120,180,220,0.9)');
        c.fillStyle = '#3B78A8'; poly(c, [0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * TAU; return [ax + Math.cos(a) * R0 * 0.14, ay + Math.sin(a) * R0 * 0.14 * FR]; })); c.fill(); c.strokeStyle = '#FFFFFF'; c.lineWidth = Math.max(1, P * 0.012); c.stroke(); } },
    // ---- an ice spear (feet at the floor; drawn many along the sigil's arms) ----
    spk: { box: [-0.22, -1.1, 0.22, 0.08], paint(c, P, ax, ay, glow) { if (glow) { const g = c.createLinearGradient(ax, ay, ax, ay - P); g.addColorStop(0, 'rgba(150,230,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; poly(c, [[ax - P * 0.16, ay], [ax, ay - P * 1.05], [ax + P * 0.16, ay]]); c.fill(); return; }
        c.fillStyle = 'rgba(30,70,110,0.35)'; ell(c, ax, ay + P * 0.02, P * 0.17, P * 0.06); c.fill(); crystal(c, ax, ay, P * 0.13, P * 1.02, 0.02, P, 0);
        c.fillStyle = 'rgba(255,255,255,0.9)'; ell(c, ax + P * 0.02, ay - P * 0.98, P * 0.02, P * 0.04); c.fill(); } },
    // ---- the yeti idol: a yeti's head carved in old blue ice on a block (it faces right; flipped to face left); 'yetig' eyes and jaws ----
    yeti: { box: [-1.1, -2.15, 1.1, 0.45], paint(c, P, ax, ay, glow) { const u = P, hx = ax + u * 0.02, hy = ay - u * 1.16;
        if (glow) { { const ry = ay - u * 0.52; c.strokeStyle = 'rgba(150,235,255,0.95)'; c.lineWidth = Math.max(1, u * 0.03); c.lineCap = 'round'; for (let i = 0; i < 5; i++) { const x = ax + u * (-0.36 + 0.18 * i); c.beginPath(); if (i % 2) { c.moveTo(x - u * 0.05, ry - u * 0.07); c.lineTo(x, ry + u * 0.07); c.lineTo(x + u * 0.05, ry - u * 0.07); } else { c.moveTo(x, ry - u * 0.08); c.lineTo(x, ry + u * 0.08); c.moveTo(x - u * 0.05, ry); c.lineTo(x + u * 0.05, ry); } c.stroke(); } c.lineCap = 'butt'; }
          for (const [ex, ey] of [[0.2, -0.2], [0.5, -0.2]]) { const g = c.createRadialGradient(hx + ex * u, hy + ey * u, 0, hx + ex * u, hy + ey * u, u * 0.16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(120,230,255,0.9)'); g.addColorStop(1, 'rgba(60,170,255,0)'); c.fillStyle = g; ell(c, hx + ex * u, hy + ey * u, u * 0.16, u * 0.12); c.fill(); }
          const g = c.createRadialGradient(hx + u * 0.56, hy + u * 0.2, 0, hx + u * 0.56, hy + u * 0.2, u * 0.34); g.addColorStop(0, 'rgba(235,252,255,1)'); g.addColorStop(0.5, 'rgba(120,220,255,0.7)'); g.addColorStop(1, 'rgba(60,160,255,0)'); c.fillStyle = g; ell(c, hx + u * 0.56, hy + u * 0.2, u * 0.34, u * 0.24); c.fill(); return; }
        // the shadow, the snow at its foot
        { const g = c.createRadialGradient(ax, ay, u * 0.1, ax, ay, u * 0.95); g.addColorStop(0, 'rgba(25,55,95,0.42)'); g.addColorStop(1, 'rgba(25,55,95,0)'); c.fillStyle = g; ell(c, ax, ay, u * 0.95, u * 0.42); c.fill(); }
        // the plinth: two tiers of old dark ice, wide at the foot, its top in the light, a band of carved runes, frost on its corners
        { const tier = (w0, w1, y0, y1, cTop, cA, cB) => { const L0 = ax - u * w0, R0 = ax + u * w0, L1 = ax - u * w1, R1 = ax + u * w1, cap = u * 0.13;
            let g = c.createLinearGradient(0, y1, 0, y0); g.addColorStop(0, cA); g.addColorStop(1, cB); c.fillStyle = g; poly(c, [[L1, y1], [R1, y1], [R0, y0], [L0, y0]]); c.fill();
            g = c.createLinearGradient(L1, 0, ax, 0); g.addColorStop(0, 'rgba(10,30,60,0.38)'); g.addColorStop(1, 'rgba(10,30,60,0)'); c.fillStyle = g; poly(c, [[L1, y1], [ax - u * w1 * 0.3, y1], [ax - u * w0 * 0.3, y0], [L0, y0]]); c.fill();
            g = c.createLinearGradient(L1, 0, R1, 0); g.addColorStop(0, '#BFE0F2'); g.addColorStop(1, cTop); c.fillStyle = g; poly(c, [[L1, y1], [L1 + cap, y1 - cap], [R1 - cap, y1 - cap], [R1, y1]]); c.fill();
            c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = Math.max(1, u * 0.016); c.beginPath(); c.moveTo(L1, y1); c.lineTo(R1, y1); c.stroke();
            c.strokeStyle = 'rgba(230,248,255,0.35)'; c.beginPath(); c.moveTo(R1, y1); c.lineTo(R0, y0); c.stroke(); };
          tier(0.74, 0.68, ay, ay - u * 0.3, '#EAF6FD', '#4F86B0', '#24496F');
          tier(0.56, 0.5, ay - u * 0.34, ay - u * 0.7, '#F4FBFF', '#6AA2C9', '#2E5E87');
          // the rune band (dark grooves here, lit in the glow layer)
          c.strokeStyle = 'rgba(12,36,70,0.55)'; c.lineWidth = Math.max(1, u * 0.022); const ry = ay - u * 0.52;
          for (let i = 0; i < 5; i++) { const x = ax + u * (-0.36 + 0.18 * i); c.beginPath(); if (i % 2) { c.moveTo(x - u * 0.05, ry - u * 0.07); c.lineTo(x, ry + u * 0.07); c.lineTo(x + u * 0.05, ry - u * 0.07); } else { c.moveTo(x, ry - u * 0.08); c.lineTo(x, ry + u * 0.08); c.moveTo(x - u * 0.05, ry); c.lineTo(x + u * 0.05, ry); } c.stroke(); }
          // a crack down the lower tier, rime drips under each cap
          c.strokeStyle = 'rgba(12,36,70,0.45)'; c.lineWidth = Math.max(1, u * 0.012); c.beginPath(); c.moveTo(ax + u * 0.22, ay - u * 0.3); c.lineTo(ax + u * 0.3, ay - u * 0.18); c.lineTo(ax + u * 0.26, ay - u * 0.05); c.stroke();
          c.fillStyle = 'rgba(225,246,255,0.75)'; for (const [w, yy] of [[0.68, ay - u * 0.3], [0.5, ay - u * 0.7]]) for (let i = 0; i < 4; i++) { const x = ax + u * w * (-0.8 + 0.53 * i) + (hh(i, w * 9) - 0.5) * u * 0.06, L = u * (0.06 + 0.06 * hh(i, w * 5)); poly(c, [[x - u * 0.035, yy + u * 0.01], [x + u * 0.035, yy + u * 0.01], [x, yy + L]]); c.fill(); }
          // drifts banked against its foot
          snowPile(c, ax - u * 0.66, ay + u * 0.03, u * 0.36, u * 0.1, P); snowPile(c, ax + u * 0.7, ay + u * 0.05, u * 0.28, u * 0.09, P); snowPile(c, ax + u * 0.05, ay + u * 0.06, u * 0.5, u * 0.07, P); }
        // the head: a shaggy mass of carved ice (its back in shade), a snout to the right, the brow overhanging
        const head = []; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, rr = u * (0.62 + 0.05 * Math.sin(a * 5 + 1) + (Math.sin(a) > 0.2 ? 0.02 : 0.06) * hh(i, 7)); head.push([hx - u * 0.08 + Math.cos(a) * rr, hy - u * 0.05 + Math.sin(a) * rr * 0.86]); }
        { const g = c.createRadialGradient(hx + u * 0.15, hy - u * 0.35, u * 0.08, hx - u * 0.05, hy, u * 0.8); g.addColorStop(0, '#F6FCFF'); g.addColorStop(0.45, '#C3E4F5'); g.addColorStop(0.8, '#7FB2D3'); g.addColorStop(1, '#4C7FA8'); c.fillStyle = g; poly(c, head); c.fill(); }
        // the fur: carved ice locks hanging round the jaw and the cheeks
        for (let i = 0; i < 13; i++) { const a = Math.PI * (0.05 + 0.9 * i / 12), x = hx - u * 0.08 + Math.cos(a) * u * 0.6, y = hy - u * 0.05 + Math.sin(a) * u * 0.5, L = u * (0.14 + 0.1 * hh(i, 2)); const g = c.createLinearGradient(x, y - L * 0.3, x, y + L); g.addColorStop(0, '#9CCAE4'); g.addColorStop(1, '#E8F6FD'); c.fillStyle = g; poly(c, [[x - u * 0.07, y - L * 0.2], [x + u * 0.07, y - L * 0.2], [x + u * 0.01, y + L]]); c.fill(); }
        for (let i = 0; i < 7; i++) { const a = Math.PI * (1.15 + 0.7 * i / 6), x = hx - u * 0.08 + Math.cos(a) * u * 0.58, y = hy - u * 0.05 + Math.sin(a) * u * 0.5; c.fillStyle = i % 2 ? '#EAF7FE' : '#B7DBEE'; poly(c, [[x - u * 0.08, y + u * 0.06], [x + u * 0.08, y + u * 0.06], [x + Math.cos(a) * u * 0.16, y + Math.sin(a) * u * 0.18]]); c.fill(); }
        // the snout and the open jaws
        { const sx = hx + u * 0.4, sy = hy + u * 0.08; const g = c.createLinearGradient(sx - u * 0.2, sy - u * 0.2, sx + u * 0.35, sy + u * 0.25); g.addColorStop(0, '#E9F6FD'); g.addColorStop(1, '#8EBEDB'); c.fillStyle = g; poly(c, [[sx - u * 0.25, sy - u * 0.24], [sx + u * 0.26, sy - u * 0.16], [sx + u * 0.36, sy + u * 0.02], [sx + u * 0.3, sy + u * 0.34], [sx - u * 0.18, sy + u * 0.36]]); c.fill();
          const g2 = c.createRadialGradient(sx + u * 0.16, sy + u * 0.14, u * 0.02, sx + u * 0.14, sy + u * 0.14, u * 0.24); g2.addColorStop(0, '#04122A'); g2.addColorStop(1, '#1E4C78'); c.fillStyle = g2; poly(c, [[sx - u * 0.06, sy + u * 0.02], [sx + u * 0.33, sy - u * 0.0], [sx + u * 0.34, sy + u * 0.28], [sx - u * 0.04, sy + u * 0.3]]); c.fill();
          c.fillStyle = '#FFFFFF'; for (const [fx, fy, d] of [[0.0, 0.03, 1], [0.13, 0.02, 1], [0.26, 0.01, 1], [0.04, 0.29, -1], [0.2, 0.28, -1]]) { const x = sx + fx * u, y = sy + fy * u; poly(c, [[x - u * 0.035, y], [x + u * 0.035, y], [x, y + d * u * 0.11]]); c.fill(); }
          c.fillStyle = '#20476C'; ell(c, sx + u * 0.3, sy - u * 0.14, u * 0.05, u * 0.035); c.fill(); }
        // the brow: a heavy ridge of ice over two deep sockets
        { c.fillStyle = '#0E2A4C'; for (const ex of [0.2, 0.5]) { ell(c, hx + ex * u, hy - u * 0.2, u * 0.1, u * 0.075); c.fill(); }
          const g = c.createLinearGradient(hx, hy - u * 0.48, hx, hy - u * 0.25); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#A9D2EA'); c.fillStyle = g; poly(c, [[hx - u * 0.12, hy - u * 0.34], [hx + u * 0.14, hy - u * 0.44], [hx + u * 0.42, hy - u * 0.42], [hx + u * 0.68, hy - u * 0.32], [hx + u * 0.62, hy - u * 0.26], [hx + u * 0.36, hy - u * 0.3], [hx + u * 0.08, hy - u * 0.26]]); c.fill(); }
        // facets: lines of light along the carving, a few cracks
        c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = Math.max(1, u * 0.014); c.beginPath(); c.moveTo(hx - u * 0.45, hy - u * 0.45); c.lineTo(hx - u * 0.05, hy - u * 0.56); c.lineTo(hx + u * 0.3, hy - u * 0.5); c.moveTo(hx - u * 0.55, hy - u * 0.1); c.lineTo(hx - u * 0.38, hy - u * 0.32); c.stroke();
        c.strokeStyle = 'rgba(30,70,110,0.4)'; c.lineWidth = Math.max(1, u * 0.012); c.beginPath(); c.moveTo(hx - u * 0.3, hy + u * 0.1); c.lineTo(hx - u * 0.12, hy - u * 0.02); c.lineTo(hx - u * 0.18, hy + u * 0.22); c.moveTo(hx - u * 0.5, hy + u * 0.05); c.lineTo(hx - u * 0.36, hy + u * 0.2); c.stroke();
        // a crest of rime on its crown, snow on its head
        for (let i = 0; i < 5; i++) { const x = hx - u * (0.42 - 0.17 * i), y = hy - u * (0.52 + 0.05 * Math.sin(i)); crystal(c, x, y, u * 0.05, u * (0.14 + 0.1 * hh(i, 3)), -0.25 + 0.12 * i, P, 0); }
        snowPile(c, hx - u * 0.1, hy - u * 0.55, u * 0.32, u * 0.08, P); } },
    // ---- the gale it breathes: a cone of freezing wind (laid additively, stretched along its length) ----
    gale: { box: [0, -0.55, 3.2, 0.55], paint(c, P, ax, ay) { const L = 3.1 * P, H2 = 0.52 * P;
        const g = c.createLinearGradient(ax, 0, ax + L, 0); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.25, 'rgba(190,240,255,0.75)'); g.addColorStop(0.7, 'rgba(120,210,255,0.35)'); g.addColorStop(1, 'rgba(90,180,255,0)'); c.fillStyle = g;
        c.beginPath(); c.moveTo(ax, ay - P * 0.07); c.quadraticCurveTo(ax + L * 0.5, ay - H2 * 1.05, ax + L, ay - H2); c.lineTo(ax + L, ay + H2); c.quadraticCurveTo(ax + L * 0.5, ay + H2 * 1.05, ax, ay + P * 0.07); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const y0 = (hh(i, 3) - 0.5) * 0.9, x0 = 0.1 + 0.5 * hh(i, 5), x1 = x0 + 0.8 + 1.2 * hh(i, 7); c.lineWidth = Math.max(1, P * 0.02); c.beginPath(); c.moveTo(ax + x0 * P, ay + y0 * (x0 / 3.1 + 0.15) * H2 * 2); c.quadraticCurveTo(ax + (x0 + x1) / 2 * P, ay + y0 * H2 * 1.4 * ((x0 + x1) / 6.2 + 0.15) + P * 0.05, ax + x1 * P, ay + y0 * (x1 / 3.1 + 0.15) * H2 * 2); c.stroke(); } } },
  };
  const GLOWS = { vent: 1, thin: 1, flake: 1, spk: 1, yeti: 1 };
  function paint(name, glow, P) { const D = DEFS[name], b = D.box, t0 = now(), cv = mk((b[2] - b[0]) * P, (b[3] - b[1]) * P), ax = -b[0] * P, ay = -b[1] * P;
    try { D.paint(cv.getContext('2d'), P, ax, ay, glow); } catch (e) { if (typeof console !== 'undefined') console.warn('AUR_TRAPS', name, e); cv.width = cv.height = 1; return null; }
    const ms = now() - t0; STATS.painted++; STATS.paintMs += ms; budMs += ms; return { cv, ax, ay, P }; }
  const keyOf = (name, glow, P) => name + (glow ? 'g' : '') + '|' + P;
  function sprite(name, glow, P, force) { P = Math.max(8, Math.round(P || BASE || 48)); const key = keyOf(name, glow, P); let s = CACHE.get(key); if (s) return s;
    const t = now(); if (t - budT > 30) { budT = t; budMs = 0; } if (!force && budMs > 10) return null;   // (a painting budget: what does not fit waits a frame)
    s = paint(name, glow, P); if (s) CACHE.set(key, s); return s; }
  /* o: sx, sy (scale), rot, flip (mirror), add, alpha */
  function draw(c, name, glow, Xs, Ys, T, o) { if (!BASE) return false; const s = CACHE.get(keyOf(name, glow, BASE)) || sprite(name, glow, BASE); if (!s) return false; o = o || {}; const f = T / s.P; STATS.draws++;
    c.save(); if (o.add) c.globalCompositeOperation = 'lighter'; if (o.alpha != null) c.globalAlpha *= clamp(o.alpha, 0, 1); c.translate(Xs, Ys); if (o.rot) c.rotate(o.rot); if (o.flip) c.scale(-1, 1); if (o.sx != null || o.sy != null) c.scale(o.sx == null ? 1 : o.sx, o.sy == null ? 1 : o.sy); c.drawImage(s.cv, -s.ax * f, -s.ay * f, s.cv.width * f, s.cv.height * f); c.restore(); return true; }
  const PICS = [['vent', 0], ['vent', 1], ['thin', 0], ['thin', 1], ['flake', 0], ['flake', 1], ['spk', 0], ['spk', 1], ['yeti', 0], ['yeti', 1], ['gale', 0]];
  const HD5 = () => { const h = W_().AUR_PROPS_HD2; return h && h.mine() ? h : null; };   /* v654 HD: the traps as models and soft pictures, no GPU pass (383b4, 383b5); rules, areas and seconds stay here */
  function warm(P) { if (!P || !(P.T > 0) || off() || HD5()) return []; BASE = Math.round(P.T * (P.k || 1) * DRAWK.world); return PICS.map(([n, g]) => () => { sprite(n, g, BASE, true); }); }
  function releasePics() { CACHE.forEach(s => { if (s && s.cv) s.cv.width = s.cv.height = 1; }); STATS.released += CACHE.size; CACHE.clear(); BASE = 0; }
  const picBytes = () => { let b = 0; CACHE.forEach(s => { if (s && s.cv) b += s.cv.width * s.cv.height * 4; }); return b; };

  /* ======================= the placing ======================= */
  const dist = (x, y) => Math.sqrt(x * x + y * y), EPS = 1e-6;
  const segD = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1e-9; let t = ((px - ax) * dx + (py - ay) * dy) / l; t = clamp(t, 0, 1); return dist(px - ax - dx * t, py - ay - dy * t); };
  function hashLayout(M) { let h = 2166136261 >>> 0; const G = M.G; for (let i = 0; i < G.length; i++) h = Math.imul(h ^ G[i], 16777619) >>> 0; return Math.imul(h ^ (M.MW * 131 + M.MH), 16777619) >>> 0; }
  function place(X, H, o) { o = o || {}; const M = X.M, MW = M.MW, MH = M.MH, G = M.G, props = M.props, I = M.isles || null, seed = o.seed != null ? o.seed >>> 0 : (hashLayout(M) ^ 0x5bd1e995) >>> 0, rnd = R1(seed);
    const start = M.start || { x: X.me.x, y: X.me.y }, exitAt = I && I.exitAt ? I.exitAt : null;
    const flo = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && (G[y * MW + x] === T_FLOOR || (typeof T_MUD !== 'undefined' && G[y * MW + x] === T_MUD)) && !(props && props.has(y * MW + x));
    const isleOf = (x, y) => I ? I.of[y * MW + x] : 1;
    // (the ground under it and round it: floor with or without a prop on it; the islands' rims are laid over their outer tiles, so a trap keeps EDGE tiles in from any edge)
    const ground = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && (G[y * MW + x] === T_FLOOR || (typeof T_MUD !== 'undefined' && G[y * MW + x] === T_MUD) || G[y * MW + x] === T_ICE || (props && props.has(y * MW + x) && G[y * MW + x] !== T_GAP && G[y * MW + x] !== T_BRIDGE));
    // (every tile under its footprint plain floor of the same island, no prop on it: never near an island's edge or a bridge)
    const areaOk = (cx, cy, r, eg) => { const is = isleOf(Math.floor(cx), Math.floor(cy)); if (I && !(is > 0) || (I && is === I.start)) return false; const RE = r + (eg == null ? EDGE : eg); for (let y = Math.floor(cy - RE - 0.5); y <= Math.floor(cy + RE + 0.5); y++) for (let x = Math.floor(cx - RE - 0.5); x <= Math.floor(cx + RE + 0.5); x++) { const d = dist(x + 0.5 - cx, (y + 0.5 - cy)); if (d > RE) continue; if (d <= r + 0.3 ? !flo(x, y) : !ground(x, y)) return false; if (isleOf(x, y) !== is) return false; } return true; };
    const PX = typeof PROP_EXT !== 'undefined' ? PROP_EXT : {}, hidden = (x, y) => { if (!props) return false; for (let dy = 1; dy <= 3; dy++) for (let dx = -1; dx <= 1; dx++) { const kp = props.get((y + dy) * MW + x + dx); if (kp == null) continue; const Ee = PX[kp] || [2.4, 2.9]; if (Ee[1] >= dy + 1.3 && (dx === 0 ? true : Ee[0] >= 2.6 && dy <= 2)) return true; } return false; };
    // what is kept clear: the start, the way on, every device's end (and where it sets the pet down), the packs, shrines, stones, pots,
    // nests, the gremlin, the floor's own hazards and traps (their tracks), standing monsters
    const keep = [{ x: start.x, y: start.y, r: 5.0 }], segs = []; if (exitAt) keep.push({ x: exitAt.x, y: exitAt.y, r: 3.4 });
    if (I) for (const d of I.devs || []) { if (d.kind === 'bridge') { if (d.a && d.b) segs.push([d.a.x, d.a.y, d.b.x, d.b.y, 1.6]); continue; } for (const e of [d.a, d.b]) { keep.push({ x: e.x, y: e.y, r: 3.4 }); if (e.tx != null) keep.push({ x: e.tx, y: e.ty, r: 2.8 }); } }
    for (const p of M.packs || []) keep.push({ x: p.x, y: p.y, r: 1.3 }); for (const p of M.shrines || []) keep.push({ x: p.x, y: p.y, r: 2.2 }); for (const p of M.stones || []) keep.push({ x: p.x, y: p.y, r: 1.8 }); for (const p of M.pots || []) keep.push({ x: p.x, y: p.y, r: 1.1 });
    for (const p of M.nests || []) keep.push({ x: p.x, y: p.y, r: 2.0 }); if (M.gremlin) keep.push({ x: M.gremlin.x, y: M.gremlin.y, r: 2.0 }); for (const h of M.hazards || []) if (!h.area && h.x != null) keep.push({ x: h.x, y: h.y, r: 1.6 });
    for (const t of M.traps || []) { if (t.x0 != null) segs.push([t.x0, t.y0, t.x1, t.y1, 1.6]); else if (t.x1 != null) segs.push([t.x, t.y, t.x1, t.y1, 1.6]); else if (t.len) segs.push([t.x, t.y, t.x + t.dx * t.len, t.y + t.dy * t.len, 1.6]); else keep.push({ x: t.x, y: t.y, r: 1.9 }); }
    for (const m of X.mons || []) if (!m.dead && (m.boss || m.calMini || (typeof MON !== 'undefined' && MON[m.type] && MON[m.type].still))) keep.push({ x: m.x, y: m.y, r: 2.2 });
    const clearPt = (x, y, r0) => keep.every(k => dist(x - k.x, y - k.y) >= k.r + (r0 || 0) - EPS) && segs.every(s => segD(x, y, s[0], s[1], s[2], s[3]) >= s[4] + (r0 || 0) - EPS);
    const out = [], farFrom = (x, y, g) => out.every(q => dist(x - q.x, y - q.y) >= g - EPS && (q.gx == null || segD(x, y, q.x, q.y, q.gx, q.gy) >= g * 0.6));
    // the kinds wanted, dealt over a seeded shuffle
    const want = []; { const n = o.count || COUNT, names = Object.keys(MIX), ws = names.reduce((s, k) => s + MIX[k], 0); const raw = names.map(k => n * MIX[k] / ws), base = raw.map(Math.floor); let left = n - base.reduce((s, v) => s + v, 0); const ord = raw.map((v, i) => [v - base[i], i]).sort((a, b) => b[0] - a[0]); for (let j = 0; j < left; j++) base[ord[j % ord.length][1]]++; names.forEach((k, i) => { for (let j = 0; j < base[i]; j++) want.push(k); }); }
    for (let i = want.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const q = want[i]; want[i] = want[j]; want[j] = q; }
    want.sort((a, b) => (NEED[b] > 1 || b === 'yeti' ? 1 : 0) - (NEED[a] > 1 || a === 'yeti' ? 1 : 0));   // (the big ones first: the idols and the sigils need the most room)
    // the candidate tiles: island by island (each island its share, the big ones more), shuffled
    const cand = []; for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) { if (!flo(x, y) || hidden(x, y)) continue; const cx = x + 0.5, cy = y + 0.5; if (!clearPt(cx, cy, 0)) continue; cand.push([cx, cy, rnd(), isleOf(x, y)]); }
    cand.sort((a, b) => a[2] - b[2]); const perIsle = {};
    const fits = (kd, x, y, eg) => { if (!areaOk(x, y, NEED[kd], eg) || !clearPt(x, y, NEED[kd] - 0.6)) return null;
      if (kd === 'yeti') { for (const d of rnd() < 0.5 ? [1, -1] : [-1, 1]) { let ok = true; for (let s = 1; s <= 3.2 && ok; s += 0.5) { const qx = Math.floor(x + d * s), qy = Math.floor(y); if (!flo(qx, qy) && s < 2.2) ok = false; } if (!ok) continue; const gx = x + d * KINDS.yeti.L, gy = y; if (!keep.every(k => segD(k.x, k.y, x, y, gx, gy) >= Math.min(k.r, 2.4) - EPS)) continue; return { x, y, dir: d, gx, gy }; } return null; }
      return { x, y }; };
    for (let pass = 0; pass < 4 && want.length; pass++) { const cap = pass === 0 ? 3 : pass === 1 ? 4 : 99, gk = pass === 3 ? 0.84 : 1;   // (the last pass: a little closer, so a small map still gets its share)
      for (let i = 0; i < cand.length && want.length; i++) { const [x, y, , is] = cand[i]; if (!cand[i]) continue; if ((perIsle[is] || 0) >= cap) continue;
        for (let j = 0; j < want.length; j++) { const kd = want[j]; if (!farFrom(x, y, GAP * gk + (kd === 'flake' ? 0.5 : 0))) break; const f = fits(kd, x, y, pass === 3 && (kd === 'thin' || kd === 'vent') ? 0.5 : null); if (!f) continue; out.push(Object.assign({ kind: kd }, f)); want.splice(j, 1); perIsle[is] = (perIsle[is] || 0) + 1; break; } } }
    const F = field(X, H, out, { seed }); F.diag = { cand: cand.length, short: want.slice() }; return F; }

  /* ======================= the field ======================= */
  const FIELDS = [], TAUGHT = {};
  const say = (X, k, ...a) => { try { if (X.sfx && X.sfx[k]) X.sfx[k](...a); } catch (e) {} };
  function field(X, H, list, info) { const F = { X, traps: [], stat: { hits: 0, dodged: 0, bursts: 0, demos: 0, monHits: 0, chills: 0, byKind: {} }, taught: {}, live: true, info, LG: [], LL: [], chill: 0, laidT: -1 };
    list.forEach((p, i) => { const K = KINDS[p.kind], h = hh(i + 3, info.seed | 0), per = K.per ? K.per[0] + (K.per[1] - K.per[0]) * h : 0;
      const tp = Object.assign({ K, period: per, st: 'idle', t: K.per ? (i * 0.618 % 1) * per : 0, n: 0, on: false, demo: false, hit: false, hm: null, sd: i * 1.37 + (info.seed % 97), rot: hh(i, 11) * 0.5 }, p); F.traps.push(tp); });
    // the idols and the sigils' spears stand among the floor's things (sorted by depth)
    if (H && H.obj) for (const tp of F.traps) { if (tp.kind !== 'yeti' && tp.kind !== 'flake') continue; tp.obj = H.obj({ x: tp.x, y: tp.y + (tp.kind === 'flake' ? 0.3 : 0.05), kind: 'aurtrap', r: 0, label: '', draw(c) { if (F.live) drawStand(F, tp, c); } }); }
    F.tick = dt => tick(F, dt); F.stop = () => stop(F); F.drawGround = c => { if (F.live) drawGround(F, c); }; F.drawOver = c => { if (F.live) { drawOver2D(F, c); if (F.laidT !== F.X.g.t) { buildOver(F); gpu(c, F.LL); } } };
    FIELDS.push(F); STATS.fields++; return F; }
  function stop(F) { F.live = false; try { const g = F.X.g; if (g && g.mvMods) delete g.mvMods.aurchill; } catch (e) {} for (const tp of F.traps) tp.obj = null; F.LG.length = F.LL.length = 0; }
  function clear() { for (const F of FIELDS) stop(F); FIELDS.length = 0; }
  function release() { clear(); releasePics(); }
  function dmgOf(F, kind) { const K = KINDS[kind], X = F.X, hp = X.ST().hp, base = 12 * ((X.F && X.F.dmgMul) || 1) * (K.dmgK || 0); return clamp(base, hp * 0.04 * Math.min(1, K.dmgK * 1.5), hp * 0.12); }

  /* ---------------- the cycle ---------------- */
  const groundMon = m => !m.dead && !m.boss && !m.fiend && !m.lesser && !m.fobj && !m.calMini && !(typeof MON !== 'undefined' && MON[m.type] && (MON[m.type].fly || MON[m.type].still));
  const inEll = (tp, x, y, r) => hyp(x - tp.x, (y - tp.y) / FR) < r;
  const byOf = (F, kd) => F.stat.byKind[kd] || (F.stat.byKind[kd] = { hits: 0, dodged: 0, lost: 0 });
  function tick(F, dt) { const X = F.X, me = X.me, g = X.g;
    for (const tp of F.traps) tp.on = hyp(me.x - tp.x, me.y - tp.y) < 13;
    teach(F); for (const tp of F.traps) step(F, tp, dt);
    if (F.chill > 0) F.chill -= dt; g.mvMods = g.mvMods || {}; if (F.chill > 0 && !me.dead) g.mvMods.aurchill = CHILL_K; else delete g.mvMods.aurchill; }
  function teach(F) { const X = F.X, me = X.me; if (X.g.t < 5) return;
    for (const kd in KINDS) { if (TAUGHT[kd] || F.taught[kd]) continue; const cand = F.traps.filter(tp => tp.kind === kd); if (!cand.length) continue;
      const dm = cand.find(tp => tp.demo); if (dm) { if (dm.st === 'warn' && !dm.said) { dm.said = true; X.banner(KINDS[kd].name, KINDS[kd].tell, KINDS[kd].hi, 3.4, true, false, 'hazard'); X.text(dm.x, dm.y - 1.8, 'Safe to watch…', KINDS[kd].hi, 14); }
        if (dm.n > dm.n0 && (dm.st === 'idle' || dm.st === 'rest')) { dm.demo = false; F.taught[kd] = TAUGHT[kd] = true; } continue; }
      if (F.stat.demoAt && X.g.t - F.stat.demoAt < 4.5) continue;   // (one banner at a time)
      let b = null, bd = 7.5; for (const tp of cand) { const d = hyp(me.x - tp.x, me.y - tp.y); if (d < bd && d > 2.8 && tp.st === 'idle') { bd = d; b = tp; } }
      if (b) { b.demo = true; b.n0 = b.n; F.stat.demos++; F.stat.demoAt = X.g.t; if (KINDS[kd].per) b.t = Math.max(0, b.period - KINDS[kd].warn - KINDS[kd].burst - 0.6); else { b.st = 'warn'; b.t = -0.6; } } } }
  const idleSpan = tp => tp.period - tp.K.warn - tp.K.burst;
  function step(F, tp, dt) { const X = F.X, K = tp.K; if (!tp.on && (tp.st === 'idle' || tp.st === 'rest' && tp.t >= K.rest)) return; tp.t += dt;
    if (tp.st === 'idle') { if (K.per) { if (tp.t >= idleSpan(tp)) arm(F, tp); } else if (tp.on && trig(F, tp)) arm(F, tp); return; }
    if (tp.st === 'warn') { if (tp.t >= K.warn) { tp.st = 'burst'; tp.t = 0; tp.hit = false; tp.hm = new Set(); tp.n++; F.stat.bursts++; burstFx(F, tp); } return; }
    if (tp.st === 'burst') { strike(F, tp); if (tp.t >= K.burst) { tp.t = 0; tp.st = K.rest ? 'rest' : 'idle'; tp.hm = null; } return; }
    if (tp.st === 'rest') { if (tp.t >= K.rest) { tp.st = 'idle'; tp.t = 0; } } }
  function arm(F, tp) { const X = F.X, K = tp.K; tp.st = 'warn'; tp.t = 0; if (!tp.on) return;
    if (tp.kind === 'yeti') say(X, 'note', 110, K.warn, 'sawtooth', 0.04, 82); else if (tp.kind === 'vent') say(X, 'hiss', K.warn, 0.05, 420); else if (tp.kind === 'thin') say(X, 'note', 1480, K.warn, 'sine', 0.05, 990); else if (tp.kind === 'flake') say(X, 'note', 1568, K.warn, 'sine', 0.05, 2349); }
  // the idol wakes for the pet before it or close at its side; the black ice for what stands on it
  function trig(F, tp) { const X = F.X, me = X.me, K = tp.K;
    if (tp.kind === 'yeti') { if (me.dead) return false; const dx = (me.x - tp.x) * tp.dir, dy = me.y - tp.y; if (dx > -0.3 && dx < K.trig && Math.abs(dy) < 1.4) return true; return hyp(dx, dy) < K.side; }
    if (tp.kind === 'thin') { if (!me.dead && inEll(tp, me.x, me.y, K.r)) return true; for (const m of X.mons) if (groundMon(m) && inEll(tp, m.x, m.y, K.r * 0.8)) return true; } return false; }
  const ARMA = [0, 1, 2, 3, 4, 5].map(i => i / 6 * TAU + Math.PI / 6);
  function inArea(tp, x, y, r, t) { const K = tp.K;
    if (tp.kind === 'yeti') { if (t < K.hitA || t > K.hitB) return false; const dx = (x - tp.x) * tp.dir - 0.55, dy = y - tp.y; if (dx < -0.1 || dx > K.L) return false; return Math.abs(Math.atan2(dy, Math.max(0.05, dx + 0.6))) < K.half + r * 0.3; }
    if (t > (K.hitW || 0)) return false;
    if (tp.kind === 'flake') { const dx = x - tp.x, dy = (y - tp.y) / FR, d = hyp(dx, dy); if (d > K.R + r * 0.4) return false; if (d < 0.38 + r * 0.5) return true; for (const a of ARMA) { const ex = Math.cos(a), ey = Math.sin(a), al = dx * ex + dy * ey, ac = Math.abs(dx * ey - dy * ex); if (al > 0 && al < K.R && ac < K.band + r * 0.5) return true; } return false; }
    return inEll(tp, x, y, K.r + r * 0.5); }
  function strike(F, tp) { const X = F.X, me = X.me, K = tp.K, t = tp.t;
    if (!tp.hit && !tp.demo && !me.dead && inArea(tp, me.x, me.y, me.r || 0.3, t)) { tp.hit = true; const by = byOf(F, tp.kind);
      if (me.dodge) { F.stat.dodged++; by.dodged++; }
      else { const hp0 = me.hp, ok = X.hurtPet(dmgOf(F, tp.kind), null); if (ok) { F.stat.hits++; by.hits++; by.lost += hp0 - me.hp;
          if (K.chill) { F.chill = Math.max(F.chill, K.chill); F.stat.chills++; try { X.text(me.x, me.y - 1.2, 'Chilled!', '#BFF1FF', 13); } catch (e) {} }
          const a = tp.kind === 'yeti' ? (tp.dir > 0 ? 0 : Math.PI) : Math.atan2(me.y - tp.y, me.x - tp.x); if (K.shove) X.push(isFinite(a) ? a : Math.random() * TAU, K.shove); X.sparks && X.sparks(me.x, me.y, K.hi, lowFx() ? 3 : 6, 3); }
        else { F.stat.dodged++; by.dodged++; } } }
    if (tp.demo || !tp.on || !tp.hm) return;
    for (const m of X.mons) { if (tp.hm.has(m) || !groundMon(m)) continue; if (!inArea(tp, m.x, m.y, m.r || 0.4, t)) continue; tp.hm.add(m); F.stat.monHits++; try { X.hitMon(m, dmgOf(F, tp.kind) * 2, { src: 'hazard', noCrit: true }); if (K.chill) m.chill = Math.max(m.chill || 0, K.chill); } catch (e) {} } }
  function burstFx(F, tp) { const X = F.X, K = tp.K, low = lowFx(); if (!tp.on) return; const n = low ? 5 : 10;
    if (tp.kind === 'yeti') { say(X, 'whoosh'); say(X, 'hiss', K.burst, 0.07, 1800); X.shake && X.shake(1.4, 0.12); }
    else if (tp.kind === 'vent') { if (!HD5()) for (let i = 0; i < n; i++) X.part({ kind: 'sand', x: tp.x + (Math.random() - 0.5) * 0.6, y: tp.y + (Math.random() - 0.5) * 0.4, vx: (Math.random() - 0.5) * 2.4, vy: -2.5 - Math.random() * 3, g: 6, life: 0.8, max: 0.8, size: 2 + Math.random() * 2.5, color: Math.random() < 0.6 ? '#FFFFFF' : '#BFEFFF' }); say(X, 'hiss', 0.6, 0.08, 2200); say(X, 'thud'); X.shake && X.shake(2.0, 0.14); }
    else if (tp.kind === 'thin') { if (!HD5()) for (let i = 0; i < n; i++) { const a = Math.random() * TAU; X.part({ kind: 'sand', x: tp.x + Math.cos(a) * 0.5, y: tp.y + Math.sin(a) * 0.35, vx: Math.cos(a) * 1.6, vy: -1.4 - Math.random() * 1.6, g: 5, life: 0.6, max: 0.6, size: 2 + Math.random() * 2, color: i % 2 ? '#E8F8FF' : '#9FD9F5' }); } say(X, 'crack'); say(X, 'sparkle'); X.shake && X.shake(1.6, 0.1); }
    else if (tp.kind === 'flake') { say(X, 'crash'); say(X, 'note', 2093, 0.5, 'sine', 0.06); X.shake && X.shake(2.4, 0.16); if (!HD5()) X.sparks && X.sparks(tp.x, tp.y, K.hi, low ? 5 : 10, 4); } }

  /* ---------------- drawing ---------------- */
  const lvl = tp => tp.st === 'warn' ? ease(tp.t / tp.K.warn) : tp.st === 'burst' ? 1 : 0;
  const onScr = (X, Xs, Ys, T, m) => Xs > -T * m && Xs < X.W() + T * m && Ys > -T * m && Ys < X.H() + T * (m + 2);
  function gpu(c, L) { if (!L.length) return; const F = fgx(); if (F) { try { const Q = F.begin(c, null); for (const f of L) f(Q); F.flush(c); STATS.gpu++; } catch (e) {} } L.length = 0; }
  // the black ice's cracks: how far out they have run (0 .. 1) and how bright
  const crackOf = tp => tp.st === 'warn' ? [ease(tp.t / tp.K.warn), 0.7 + 0.3 * Math.sin(tp.t * 40)] : tp.st === 'burst' ? [1, 1 - tp.t / tp.K.burst * 0.4] : tp.st === 'rest' ? [1, Math.max(0, 0.6 * (1 - tp.t / 1.6))] : [0, 0];
  function drawGround(F, c) { { const h = HD5(); if (h && h.ground(F, c)) return; } /* v654 HD */ const X = F.X, T = X.Tz(), t = X.g.t, lo = lowFx(), L = F.LG;
    for (const tp of F.traps) { const Xs = X.sx(tp.x), Ys = X.sy(tp.y); if (!onScr(X, Xs, Ys, T, 4)) continue; const K = tp.K, k = lvl(tp), calm = 0.5 + 0.5 * Math.sin(t * 1.3 + tp.sd), u = tp.st === 'burst' ? tp.t / K.burst : 0;
      if (tp.kind === 'vent') { const shk = tp.st === 'warn' ? Math.sin(t * 50 + tp.sd) * T * 0.012 * k : 0; draw(c, 'vent', 0, Xs + shk, Ys, T); const ga = tp.st === 'warn' ? 0.25 + 0.75 * k : tp.st === 'burst' ? 1 - u * 0.5 : 0.14 + 0.08 * calm; draw(c, 'vent', 1, Xs + shk, Ys, T, { add: true, alpha: ga });
        if (!(lo && tp.st === 'idle')) L.push(Q => { Q.glow(Xs, Ys, T * (0.7 + 0.5 * k), K.col, 0.12 + 0.3 * k, FR); }); }
      else if (tp.kind === 'thin') { draw(c, 'thin', 0, Xs, Ys, T); const [f, a] = crackOf(tp); if (f > 0.01 && a > 0.01) { c.save(); c.beginPath(); c.ellipse(Xs, Ys, Math.max(1, T * 0.85 * f), Math.max(1, T * 0.85 * f * FR), 0, 0, TAU); c.clip(); draw(c, 'thin', 1, Xs, Ys, T, { alpha: a }); c.restore(); }
        else if (!lo) { const sh = 0.5 + 0.5 * Math.sin(t * 0.7 + tp.sd); draw(c, 'thin', 1, Xs, Ys, T, { alpha: 0.05 + 0.05 * sh, add: true }); }
        if (f > 0.01) L.push(Q => { Q.glow(Xs, Ys, T * (0.5 + 0.6 * f), K.col, 0.2 * a, FR); }); }
      else if (tp.kind === 'flake') { draw(c, 'flake', 0, Xs, Ys, T); const ga = tp.st === 'warn' ? 0.2 + 0.8 * k : tp.st === 'burst' ? 1 - u * 0.6 : 0.1 + 0.08 * calm; draw(c, 'flake', 1, Xs, Ys, T, { add: true, alpha: ga });
        if (tp.st === 'warn') { const R0 = K.R * T, run = k; L.push(Q => { for (const a of ARMA) { const ex = Math.cos(a), ey = Math.sin(a) * FR; Q.star(Xs + ex * R0 * run, Ys + ey * R0 * run, T * 0.12, 0.6 + 0.4 * k, K.hi); if (!lo) Q.rbeam(Xs, Ys, Xs + ex * R0 * run, Ys + ey * R0 * run, T * 0.12, K.col, 0.25 * k, 1, 1); } Q.glow(Xs, Ys, T * 0.6, K.col, 0.3 * k, FR); }); }
        else if (!lo && tp.st === 'idle') L.push(Q => { Q.glow(Xs, Ys, T * 0.5, K.col, 0.06 + 0.05 * calm, FR); }); }
      else if (tp.kind === 'yeti') { // the breath's shadow of frost along the floor, as it gathers
        if (tp.st === 'warn' && !lo) { const gx = X.sx(tp.x + tp.dir * 2.0); L.push(Q => { Q.glow(gx, Ys, T * 1.6 * k, '#BFEFFF', 0.1 * k, 0.4); }); } } }
    gpu(c, L); }
  // the standing things: the idol (its glow by its state) and the sigil's spears
  function drawStand(F, tp, c) { { const h = HD5(); if (h && h.stand(F, tp, c)) return; } /* v654 HD */ const X = F.X, T = X.Tz(), t = X.g.t, K = tp.K, k = lvl(tp), Xs = X.sx(tp.x), Ys = X.sy(tp.y); if (!onScr(X, Xs, Ys, T, 4)) return;
    if (tp.kind === 'yeti') { const shk = tp.st === 'warn' ? Math.sin(t * 45 + tp.sd) * T * 0.01 * k : 0, fl = tp.dir < 0; draw(c, 'yeti', 0, Xs + shk, Ys, T, { flip: fl, sx: YS, sy: YS }); const ga = tp.st === 'warn' ? 0.25 + 0.75 * k : tp.st === 'burst' ? 1 : tp.st === 'rest' ? 0.6 * (1 - Math.min(1, tp.t / 0.8)) + 0.08 : 0.08 + 0.05 * Math.sin(t * 1.1 + tp.sd); draw(c, 'yeti', 1, Xs + shk, Ys, T, { flip: fl, sx: YS, sy: YS, add: true, alpha: ga }); return; }
    if (tp.kind === 'flake') { if (tp.st !== 'burst') return; const u = tp.t / K.burst, R0 = K.R, lo = lowFx(), sp = [];
      for (let ai = 0; ai < 6; ai++) { const a = ARMA[ai], ex = Math.cos(a), ey = Math.sin(a) * FR; for (let j = 0; j < (lo ? 3 : 4); j++) { const f = 0.25 + 0.72 * j / (lo ? 2 : 3), d0 = f * 0.14, rise = clamp((u - d0) / 0.14, 0, 1), sink = clamp((u - 0.62) / 0.38, 0, 1), h = ease(rise) * (1 - ease(sink)); if (h < 0.02) continue; sp.push([Xs + ex * R0 * f * T, Ys + ey * R0 * f * T, h * (0.75 + 0.35 * hh(ai, j) - 0.25 * f), (hh(j, ai + 3) - 0.5) * 0.35 + ex * 0.18]); } }
      sp.push([Xs, Ys, ease(clamp(u / 0.12, 0, 1)) * (1 - ease(clamp((u - 0.62) / 0.38, 0, 1))) * 1.15, 0]);
      sp.sort((a, b) => a[1] - b[1]); for (const s of sp) { draw(c, 'spk', 0, s[0], s[1], T, { sy: s[2], sx: 0.8 + 0.3 * s[2], rot: s[3] }); draw(c, 'spk', 1, s[0], s[1], T, { sy: s[2], sx: 0.8 + 0.3 * s[2], rot: s[3], add: true, alpha: 0.5 * (1 - u) }); } } }
  // the idols' gales (a picture laid additively, so it reads with or without the GPU)
  function drawOver2D(F, c) { { const h = HD5(); if (h && h.over(F, c)) return; } /* v654 HD */ const X = F.X, T = X.Tz(), t = X.g.t;
    for (const tp of F.traps) { if (tp.kind !== 'yeti' || tp.st !== 'burst') continue; const K = tp.K, u = tp.t / K.burst, Xs = X.sx(tp.x + tp.dir * 0.58 * YS), Ys = X.sy(tp.y) - T * 0.98 * YS; if (!onScr(X, Xs, Ys, T, 5)) continue;
      const grow = ease(clamp(u / 0.18, 0, 1)), fade = 1 - ease(clamp((u - 0.75) / 0.25, 0, 1)), fl = tp.dir < 0;
      c.save(); c.translate(Xs, Ys); if (fl) c.scale(-1, 1); c.rotate(0.16); draw(c, 'gale', 0, 0, 0, T, { sx: grow, sy: 0.8 + 0.25 * Math.sin(t * 22), add: true, alpha: 0.85 * fade }); c.restore(); } }
  // the light in the air: laid into the dungeon's shared GPU pass when it runs (lay), else a pass of its own (drawOver)
  function buildOver(F) { const X = F.X, T = X.Tz(), t = X.g.t, L = F.LL, lo = lowFx(); L.length = 0; if (HD5()) return; /* v654 HD: (drawOver2D has laid it all) */
    for (const tp of F.traps) { const K = tp.K, k = lvl(tp), Xs = X.sx(tp.x), Ys = X.sy(tp.y), u = tp.st === 'burst' ? tp.t / K.burst : 0; if (!onScr(X, Xs, Ys, T, 4)) continue;
      if (tp.kind === 'vent') {
        if (tp.st === 'warn') L.push(Q => { const n = lo ? 2 : 4; for (let i = 0; i < n; i++) { const ph = (t * (0.5 + 0.8 * k) + i / n) % 1; Q.smoke(Xs + (hh(i, 3) - 0.5) * T * 0.5, Ys - T * (0.1 + 0.7 * ph), T * (0.35 + 0.3 * ph), 0.25 * k * Math.sin(ph * Math.PI), tp.sd + i, '#DDF6FF', 0.6); } if (!lo) for (let i = 0; i < 4; i++) { const ph = (t * 1.6 + i / 4) % 1; Q.star(Xs + (hh(i, 8) - 0.5) * T * 0.7, Ys - T * ph * 0.6, T * 0.05, k * Math.sin(ph * Math.PI), K.hi); } });
        else if (tp.st === 'burst') L.push(Q => { const f = 1 - u, top = Ys - T * (1.5 + 2.4 * ease(Math.min(1, u * 3))); Q.rbeam(Xs, Ys, Xs, top, T * 1.1, K.col, 0.35 * f, 0, 1); Q.rbeam(Xs, Ys, Xs, top, T * 0.45, '#FFFFFF', 0.75 * f, 0, 1); Q.glow(Xs, Ys - T * 0.3, T * 1.2, '#E8FBFF', 0.4 * f, FR);
          const n = lo ? 3 : 6; for (let i = 0; i < n; i++) { const s = (i + 0.5) / n; Q.smoke(Xs + (hh(i, 5) - 0.5) * T * 0.9 * s, top + (Ys - top) * (1 - s) * 0.6, T * (0.45 + 0.5 * u), 0.4 * f, tp.sd + i, '#F4FCFF', 0.6); } });
        else if (!lo && tp.st === 'idle' && tp.t > idleSpan(tp) * 0.6) L.push(Q => { const ph = (t * 0.4 + tp.sd) % 1; Q.smoke(Xs, Ys - T * 0.3 * ph, T * 0.4, 0.1 * Math.sin(ph * Math.PI), tp.sd, '#DDF6FF', 0.6); });
        continue; }
      if (tp.kind === 'thin') { if (tp.st === 'burst') L.push(Q => { const f = 1 - u, n = lo ? 3 : 6; for (let i = 0; i < n; i++) { const a = i / n * TAU + tp.sd, d = T * (0.2 + 0.7 * u); Q.smoke(Xs + Math.cos(a) * d, Ys - T * (0.15 + 0.3 * u) + Math.sin(a) * d * 0.5, T * (0.4 + 0.4 * u), 0.42 * f, tp.sd + i, '#E6F8FF', 0.6); } Q.glow(Xs, Ys, T * 1.1, K.col, 0.35 * f, FR); });
        else if (tp.st === 'warn' && !lo) L.push(Q => { for (let i = 0; i < 3; i++) { const ph = (t * 2.4 + i / 3) % 1; Q.star(Xs + (hh(i, 2) - 0.5) * T * 1.1, Ys + (hh(i, 5) - 0.5) * T * 0.7, T * 0.07, k * Math.sin(ph * Math.PI), K.hi); } }); continue; }
      if (tp.kind === 'flake') { if (tp.st === 'burst') L.push(Q => { const f = 1 - u; Q.glow(Xs, Ys - T * 0.4, T * 1.6, K.col, 0.35 * f, 1); Q.star(Xs, Ys - T * 0.5, T * (0.8 - 0.5 * u), f, '#FFFFFF'); if (!lo) for (const a of ARMA) Q.star(Xs + Math.cos(a) * K.R * T, Ys + Math.sin(a) * K.R * T * FR - T * 0.5, T * 0.18, 0.7 * f, K.hi); }); continue; }
      if (tp.kind === 'yeti') { const mx = X.sx(tp.x + tp.dir * 0.58 * YS), my = Ys - T * 0.98 * YS;
        if (tp.st === 'warn') L.push(Q => { Q.glow(mx, my, T * (0.4 + 0.5 * k), K.col, 0.2 + 0.45 * k); const n = lo ? 3 : 7; for (let i = 0; i < n; i++) { const ph = (t * (0.9 + 1.4 * k) + i / n) % 1, a = i / n * TAU + t * 2.5, d = T * 1.3 * (1 - ph); Q.star(mx + Math.cos(a) * d, my + Math.sin(a) * d * 0.7, T * 0.06, k * Math.sin(ph * Math.PI), K.hi); } });
        else if (tp.st === 'burst') L.push(Q => { const f = 1 - ease(clamp((u - 0.75) / 0.25, 0, 1)), grow = ease(clamp(u / 0.18, 0, 1)), ex = X.sx(tp.x + tp.dir * (0.55 + K.L * grow)); Q.rbeam(mx, my, ex, Ys - T * 0.2, T * 0.9, K.col, 0.28 * f, 0, 1); Q.rbeam(mx, my, ex, Ys - T * 0.3, T * 0.35, '#FFFFFF', 0.5 * f, 0, 1); Q.glow(mx, my, T * 0.7, '#FFFFFF', 0.5 * f);
          const n = lo ? 3 : 6; for (let i = 0; i < n; i++) { const s = ((t * 2.2 + i / n) % 1) * grow, px = X.sx(tp.x + tp.dir * (0.6 + K.L * s)), py = lerp(my, Ys - T * 0.15, s) + (hh(i, 9) - 0.5) * T * 0.8 * s; Q.smoke(px, py, T * (0.25 + 0.45 * s), 0.35 * f * (1 - s * 0.6), tp.sd + i, '#F0FBFF', 0.6); } });
        else if (tp.st === 'idle' && !lo) L.push(Q => { Q.glow(mx, my - T * 0.25, T * 0.35, K.col, 0.05 + 0.04 * Math.sin(t * 1.1 + tp.sd)); }); } } }
  function lay(c, Q) { if (!Q) return; for (const F of FIELDS) { if (!F.live) continue; buildOver(F); for (const f of F.LL) { try { f(Q); } catch (e) {} } F.LL.length = 0; F.laidT = F.X.g.t; STATS.laid++; } }

  /* ======================= the stage ======================= */
  function ensureBase(X) { if (!BASE) { try { BASE = Math.round(X.Tz() * Math.min(2, (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1) * DRAWK.world); } catch (e) { BASE = 48; } } }
  function stageTraps(X, self, H) { if (off()) return null; ensureBase(X); clear(); const F = place(X, H, {}); self.aurtraps = F;
    return { update(dt) { if (F.live) F.tick(Math.min(dt, 0.1)); }, drawGround(c) { F.drawGround(c); }, drawOver(c) { F.drawOver(c); } }; }
  function merge(a, b) { if (!b) return a; const o = Object.assign({}, a);
    o.update = dt => { if (a.update) a.update(dt); b.update(dt); }; o.drawGround = c => { if (a.drawGround) a.drawGround(c); b.drawGround(c); }; o.drawOver = c => { if (a.drawOver) a.drawOver(c); b.drawOver(c); }; return o; }
  function hook() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.aurora; if (!Rf || Rf.__aurt) return; Rf.__aurt = 1;
      Rf.stages.forEach(S => { if (S.kind !== 'fight' || (S.biome || Rf.biome) !== 'whiteout') return;
        const ex = S.extra; S.extra = function (X, self, H) { const a = ex ? ex.call(this, X, self, H) || {} : {}; let b = null; try { b = stageTraps(X, self, H); } catch (e) { b = null; if (typeof console !== 'undefined') console.warn('AUR_TRAPS', e); } return merge(a, b); };
        const pre = S.preload; S.preload = function (P2) { let a = []; try { a = pre ? pre.apply(this, arguments) || [] : []; } catch (e) {} return (Array.isArray(a) ? a : []).concat(warm(P2)); }; }); } catch (e) {} }
  hook();
  // the dead stage let go: when any stage is made or closed (its field, the chill it set, every picture)
  try { if (typeof BEL !== 'undefined' && BEL && Array.isArray(BEL.onRelease)) BEL.onRelease.push(release); } catch (e) {}
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__aurtRel) { const c0 = GD.create; GD.__aurtRel = 1; GD.create = function () { release(); const gm = c0.apply(this, arguments); try { if (gm && typeof gm.destroy === 'function') { const d0 = gm.destroy; gm.destroy = function () { release(); return d0.apply(this, arguments); }; } } catch (e) {} return gm; }; } } catch (e) {}
  const API = { place, clear, release, lay, KINDS, MIX, TAUGHT, fields: () => FIELDS, dmg: dmgOf, draw, sprite: (n, g, P) => sprite(n, g, P, true), warm, hook, DEFS, PICS, get base() { return BASE; }, set base(v) { BASE = v | 0; }, get stats() { return Object.assign({ cached: CACHE.size, live: FIELDS.length, bytes: picBytes() }, STATS); } };
  try { self.AUR_TRAPS = API; } catch (e) {}
  return API;
})();
