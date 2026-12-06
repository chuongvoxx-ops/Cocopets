/* ---------- v482 KE: the Choir Before Creation's pieces (Rift 11): drum pads, beat previews, the trials' pieces, the arenas' standing pieces ----------
   Painted once with BELPROPS.kit in CHO_PROPS's materials (20zy3) and lit by the GPU painter (KE-FX 902..905, glows, rings) in the rift's one
   ground pass and its over pass (CHO_PROPS.onGround / onOver / beforeGround: no pass of their own).
   The running context (CHO.ctx, 20zy2), drawn here while the painter is there (CHO.gl.ground / over: the 2D's draw is skipped):
     the drum pads: a maroon shell with gold studs and lacing, a pale skin with its embossed symbol (painted); its light on the GPU: the
       current step's coral glow and ring, the countdown border running round the rim (no number), the charge ring filling (gold when full),
       the latch trickling, the flash, a hushed pad veiled with its moth's tether, a full shelter pad's dome of light;
     the beat previews: every ring, disc, sector, cone and lane at its true size: an even fill, its true edge lit, a band closing in from the
       rim as the strike nears (no countdown number), the next one brighter, an empty (hush) beat bone-pale, the real Dissonance echo alone
       with its smaller second outline, a flash when it strikes; its order number on a small dark badge whose border runs down;
     the plates' gold ring inlays brightening with the cavern's heartbeat (steady under lowFx); the pipe mouths' breath (20zy3).
   The trials (20zy, CHO_STAGES) through one-line hooks (CHO.gl.*; the old 2D whenever a hook returns false):
     the Silent Score: the horn gate (two great bone horns, a screen of bone pipes sinking into the floor), the hanging tablet (stone in a
       maroon and gold frame, its symbols lit), the way to the next note, the second phrase's rest and shine;
     the Breathworks: the bellows, the bone conduit network on its cradles (one picture), the manifold, the drains' grates, the lever, the
       shutters (their gold plates sliding), the hush-silk blockage, the horn receivers with their gauges; the coral pulses running along
       every live conduit to the horn that receives them, which flares as each arrives;
     the Held Note: the great ring of thirty segments filling, the three bells (painted, swinging), the gold lattice lifting, the rim horns
       glowing as they aim, the bowl beyond.
   The arenas: Tammor's rings (lit, struck, warned: light only), their order numbers; Veyra's lanes, horn mouths, wedges and arch; the Heart's
   quadrants, rings and great horns. The boss models and their own effects are the bosses' files' (KB).
   CHO.horn / bell / gauge / hornMouthArt / glow are replaced while the painter is live in a Rift 11 stage (the 2D's own otherwise). */
(() => {
  const A = typeof CHO_PROPS !== 'undefined' ? CHO_PROPS : null; if (!A || typeof CHO === 'undefined') return;
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined', DEF = A.DEF, X2 = A.kitx, XK = () => window.YUG_PROPS.kitx, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const md = (a, n) => ((a % n) + n) % n;
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const { MAROON, MAROON_HI, MAROON_D, BONE, BONE_HI, BONE_D, GOLD, GOLD_HI, GOLD_D, CORAL, CORAL_HI, WARN, INK } = CHO;
  // (v482 KE, round 2: a hostile beat's light is a hot amber glow, as Rifts 09/10's bosses' harm: never a red circle on the field; the 2D keeps its own)
  const HARM = '#FF9A4A';
  const STATS = { pads: 0, beats: 0, badges: 0, inlays: 0, tethers: 0, gate: 0, tablet: 0, net: 0, pulses: 0, horns: 0, bells: 0, lattice: 0, arena: 0, fallback: 0, glowsQ: 0 };
  const LOF = () => (A.L && A.L.L) || 'sco';
  const live = X => !!(A.L && (!X || A.L.X === X) && A.live(A.L.X));
  const MM = K => K.M;
  const SYMI = s => typeof s === 'number' ? md(s, 6) : Math.max(0, (CHO.SYMS || []).indexOf(s));

  /* ======================= the pictures ======================= */
  /* a drum pad seen from above (R-units: the skin's radius 0.92, the shell's 1.16, its side band below): v its symbol */
  DEF.chodrum = { box: () => [-1.3, -1.3, 1.3, 1.62], el: 'earth', hp: 99, nv: 6,
    paint(K, S, v, L) { const X = XK(), sd = 901 + v * 7, dep = 0.19;
      K.contact(S, 0.05, 0.3, 1.32, 1.1, 0.42);
      const band = []; for (let i = 0; i <= 18; i++) { const a = Math.PI * i / 18; band.push([Math.cos(a) * 1.16, Math.sin(a) * 1.16 + dep]); } for (let i = 18; i >= 0; i--) { const a = Math.PI * i / 18; band.push([Math.cos(a) * 1.16, Math.sin(a) * 1.16 * 0.98]); }
      X.plate(K, S, band, [0, 1, 0.1], 0.03, (x, y, ao) => { const yl = Math.sqrt(Math.max(0, 1.3456 - x * x)) + dep; if (yl - y < 0.045) X2.goldM(x * 4, y * 4, sd + 1, 0.3, ao); else X2.maroonM(x * 2, y * 2, sd, 0.9, 0); }); S.unlock();
      X.disc(K, S, 0, 0, 1.16, 1.16, (dx, dy, r, ao) => { const rr = r * 1.16;
        if (rr > 0.93) { const a = Math.atan2(dy, dx), k = Math.round((a - 0.31) / TAU * 10), sa = 0.31 + k / 10 * TAU, sx = Math.cos(sa) * 1.05, sy = Math.sin(sa) * 1.05; if (Math.hypot(dx * 1.16 - sx, dy * 1.16 - sy) < 0.07) { X2.goldM(dx * 9, dy * 9, sd + 2, 0.6, ao); return; } X2.maroonM(dx * 2, dy * 2, sd + 3, 1.1, rr > 1.12 ? 0.7 : 0); return; }
        if (rr > 0.9) { X2.goldM(dx * 6, dy * 6, sd + 4, 0.2, ao); return; }
        X2.skinM(Math.atan2(dy, dx), rr / 0.9, sd + 5, 1.06); if (Math.abs(rr - 0.64) < 0.012) K.M.ao *= 0.9; }, { bv: 0.06, dome: 0.05 }); S.unlock();
      const c = S.c; c.save(); try { c.strokeStyle = 'rgba(212,185,120,.9)'; c.lineWidth = 0.035; c.beginPath(); for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12, px = Math.cos(a) * 1.16, py = Math.sin(a) * 1.16 + (i % 2 ? dep * 0.85 : dep * 0.15); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); } finally { c.restore(); }
      X2.embossP(S, 0, 0, 1.0, v, 1, 1); X2.inkB(K, S, X2.INK[L], 0.38); } };
  /* the Silent Score's tablet: grey stone in a maroon frame, a gold line inside it, gold studs at its corners (centred) */
  DEF.chotablet = { box: () => [-2.0, -1.05, 2.0, 1.05], el: 'earth', hp: 99, nv: 1,
    paint(K, S, v, L) { const X = XK(), sd = 941, w = 1.8, h = 0.875;
      X.plate(K, S, [[-w, -h], [w, -h], [w, h], [-w, h]], [0, 1, 0.08], 0.05, (x, y, ao, e) => { const dm = Math.min(w - Math.abs(x), h - Math.abs(y)); const M = K.M;
        if (dm < 0.14) { X2.maroonM(x * 3, y * 3, sd, 1.1, e > 0.6 ? 0.7 : 0); return; } if (dm < 0.2 && dm > 0.16) { X2.goldM(x * 5, y * 5, sd + 1, 0.4, ao); return; }
        const n = A.kitx && K.vn ? K.vn(x * 5 + 3, y * 5) : 0.5; M.r = 0.5 * (0.85 + 0.25 * n); M.g = 0.46 * (0.85 + 0.25 * n); M.b = 0.43 * (0.85 + 0.25 * n); M.rg = 0.7; M.cc = 0.06; if (y < -h + 0.3) { M.r *= 1.1; M.g *= 1.1; M.b *= 1.1; } }); S.unlock();
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.ball(S, sx * (w - 0.12), sy * (h - 0.12), 0.07, 0.07, (dx, dy, ao) => X2.goldM(dx * 4, dy * 4, sd + 2, 0.5, ao)); S.unlock();
      X2.inkB(K, S, X2.INK[L], 0.4); } };
  /* the horn gate's screen: five bone organ pipes (3 tiles wide), a gold band, a dark mouth hole each */
  DEF.chopipes = { box: () => [-1.65, -2.85, 1.65, 0.12], el: 'earth', hp: 99, nv: 1,
    paint(K, S, v, L) { const X = XK(), sd = 951;
      for (let i = 0; i < 5; i++) { const x = -1.2 + i * 0.6, ph = (0.82 + 0.18 * Math.sin(i * 1.7 + 1)) * 2.6;
        K.rev(S, x, 0.02, () => 0.27, 0, ph, { mat: (u, hh2, ao) => { if (Math.abs(hh2 - ph * 0.78) < 0.05) X2.goldM(u * 4, hh2 * 4, sd + i, 0.4, ao); else X2.boneM(u * 3, hh2, sd + i, 1.04); }, top: true, capMat: (cx, h2, ao, a, b, c2, ey) => X2.throatM(clamp(1 - Math.hypot(cx / 0.27, ey || 0), 0, 1) * 0.9, sd + 9, 0.1) }); S.unlock();
        X.disc(K, S, x, -ph * 0.5, 0.12, 0.14, (dx, dy, r) => X2.throatM(1 - r, sd + 7, 0.2), { bv: 0.3 }); S.unlock(); }
      X2.inkB(K, S, X2.INK[L], 0.4); } };
  /* a horn receiver / horn mouth (Veyra's platform, the Breathworks): the horn's body coming from behind and opening toward you over a hollow
     throat, a gold band, a maroon plaque for its symbol (drawn live: Stolen Note changes it); s = 3.6 tiles */
  const HM_S = 3.6;
  DEF.chohornrecv = { box: () => [-2.7, -6.0, 2.7, 0.5], el: 'wind', hp: 99, nv: 1,
    paint(K, S, v, L) { const X = XK(), sd = 961, s = HM_S; K.contact(S, 0, 0.1, 2.6, 0.6, 0.5);
      K.tube(S, [[0, -1.6 * s], [0, -0.9 * s], [0, -0.32 * s]], 0.14 * s, 0.6 * s, (t, s2, ao) => { if (Math.abs(t - 0.42) < 0.035) { X2.goldM(t * 6, s2, sd + 1, Math.abs(s2) < 0.3 ? 0.6 : 0.1, ao); return; } X2.boneM(s2 * 0.8, t * 6, sd, 1.02); const M = K.M; if (md(t * 6, 1) < 0.06) M.ao *= 0.84; if (s2 > 0.6) { M.r *= 0.85; M.g *= 0.82; M.b *= 0.8; } }); S.unlock();
      X2.mouthP(K, S, 0, -0.15 * s, 0.62 * s, 0.3 * s, 0, sd + 3, [0, 1, 0.35], 0.24);
      X.disc(K, S, 0, -0.62 * s, 0.48, 0.48, (dx, dy, r, ao) => { if (r > 0.84) X2.goldM(dx * 5, dy * 5, sd + 4, 0.5, ao); else X2.maroonM(dx * 2, dy * 2, sd + 5, 0.7, 0); }, { bv: 0.2, dome: 0.12 }); S.unlock();
      X2.inkB(K, S, X2.INK[L], 0.42); } };
  /* a round pressure gauge (diameter 1): a gold bezel, a bone face with its ticks and symbol (v); the needle and its coral arc are live */
  DEF.chogauge = { box: () => [-0.56, -0.56, 0.56, 0.56], el: 'earth', hp: 99, nv: 6,
    paint(K, S, v, L) { const X = XK(), sd = 971 + v; X.disc(K, S, 0, 0, 0.5, 0.5, (dx, dy, r, ao) => { if (r > 0.8) { X2.goldM(dx * 4, dy * 4, sd, r > 0.93 ? 0.6 : 0.1, ao); return; } X2.boneM(dx * 4, dy * 4, sd + 1, 1.18); K.M.cc = 0.6; }, { bv: 0.22, dome: 0.08 }); S.unlock();
      const c = S.c; c.save(); try { c.strokeStyle = 'rgba(60,40,30,.6)'; c.lineWidth = 0.02; for (let i = 0; i <= 6; i++) { const a = Math.PI * 0.8 + i / 6 * Math.PI * 1.4; c.beginPath(); c.moveTo(Math.cos(a) * 0.36, Math.sin(a) * 0.36); c.lineTo(Math.cos(a) * 0.26, Math.sin(a) * 0.26); c.stroke(); } if (CHO.symbol) CHO.symbol(c, 0, 0.14, 0.24, v, 'rgba(107,85,48,.85)', 0.026); } finally { c.restore(); }
      X2.inkB(K, S, X2.INK[L], 0.36); } };
  /* the waste drain's lever: a lacquered box, a gold band, a bone arm (v 0 open: leaning one way, 1 shut: the other) with its knob */
  DEF.cholever = { box: () => [-0.95, -1.75, 0.95, 0.3], el: 'earth', hp: 99, nv: 2,
    paint(K, S, v, L) { const sd = 981 + v; K.contact(S, 0, 0.03, 0.5, 0.18, 0.4);
      K.rbox(S, 0, 0, 0.28, 0.2, 0, 0.9, 0.04, (f, u, vv, ao) => { if (f === 'f' && vv > 0.6 && vv < 0.7) X2.goldM(u * 4, vv * 4, sd, 0.4, ao); else X2.maroonM(u * 3, vv * 3, sd + 1, 1.1, 0); }); S.unlock();
      const a = v ? -Math.PI / 2 - 0.7 : -Math.PI / 2 + 0.7, px = 0, py = -0.85, ex = px + Math.cos(a) * 0.75, ey = py + Math.sin(a) * 0.75;
      K.tube(S, [[px, py], [ex, ey]], 0.05, 0.04, (t, s2) => X2.boneM(t * 3, s2, sd + 2, 1.05)); S.unlock();
      K.ball(S, ex, ey, 0.13, 0.13, (dx, dy, ao) => { if (v) X2.goldM(dx * 4, dy * 4, sd + 3, 0.5, ao); else { X2.maroonM(dx * 3, dy * 3, sd + 4, 1.6, 0); const M = K.M; M.r = 0.62; M.g = 0.3; M.b = 0.28; } }); S.unlock();
      X2.inkB(K, S, X2.INK[L], 0.4); } };
  /* a sliding shutter's housing (v 0 the west one: its drain port to the west; 1 the east), two dark ports */
  DEF.choshutter = { box: () => [-0.95, -1.62, 0.95, 0.3], el: 'earth', hp: 99, nv: 2,
    paint(K, S, v, L) { const X = XK(), sd = 991 + v, out = v ? 1 : -1, w = 0.85, h = 1.5; K.contact(S, 0, 0.05, 0.9, 0.3, 0.45);
      X.plate(K, S, [[-w, 0], [w, 0], [w, -h], [-w, -h]], [0, 1, 0.12], 0.06, (x, y, ao, e) => { X2.maroonM(x * 2, y * 2, sd, y < -h + 0.18 ? 0.7 : 1.05, e > 0.6 ? 0.7 : 0); }); S.unlock();
      for (const [px, py, rx, ry] of [[0, -h + 0.42, 0.26, 0.2], [out * w * 0.64, -h + h * 0.66, 0.2, 0.24]]) { X.disc(K, S, px, py, rx, ry, (dx, dy, r) => X2.throatM(1 - r, sd + 3, 0.18), { bv: 0.3 }); } S.unlock();
      X2.inkB(K, S, X2.INK[L], 0.4); } };
  DEF.choplate = { box: () => [-0.42, -0.36, 0.42, 0.36], el: 'earth', hp: 99, nv: 1,
    paint(K, S, v, L) { const X = XK(); X.plate(K, S, [[-0.34, -0.3], [0.34, -0.3], [0.34, 0.3], [-0.34, 0.3]], [0.05, 1, 0.2], 0.05, (x, y, ao, e) => X2.goldM(x * 5, y * 5, 1001, e > 0.5 ? 0.7 : 0.25, ao)); S.unlock(); X2.inkB(K, S, X2.INK[L], 0.4); } };
  /* the hush-silk blockage: a black wad of silk round the conduit, a sheen on it */
  DEF.choclog = { box: () => [-1.15, -1.3, 1.15, 0.4], el: 'earth', hp: 99, nv: 1,
    paint(K, S, v, L) { const X = XK(); K.contact(S, 0, 0.03, 1.0, 0.32, 0.5);
      for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4, r = 0.5 + (i % 2) * 0.12; X.lump(K, S, Math.cos(a) * 0.3, -0.55 + Math.sin(a) * 0.18, r, r * 0.7, { amp: 0.16, fr: 3, sd: 1011 + i, bump: 0.7, leaf: 7, mat: (dx, dy, ao, e, nz) => { const M = K.M; M.r = i % 2 ? 0.08 : 0.11; M.g = 0.05; M.b = i % 2 ? 0.08 : 0.1; M.rg = 0.42; M.cc = 0.35; if (nz > 0.6) { M.r += 0.03; M.b += 0.04; } } }); } S.unlock();
      X2.inkB(K, S, X2.INK[L], 0.36); } };
  /* the Held Note's gold lattice (3 tiles wide, 2.8 tall; its foot at 0, centred): crossed bars between two rails */
  DEF.cholattice = { box: () => [-1.75, -3.1, 1.75, 0.2], el: 'earth', hp: 99, nv: 1,
    paint(K, S, v, L) { const sd = 1021, w = 1.5, top = -2.8, clip = (x0, y0, dx, dy) => { let t0 = -9, t1 = 9; const lim = (p, d, lo, hi) => { if (Math.abs(d) < 1e-6) return p >= lo && p <= hi; let a = (lo - p) / d, b = (hi - p) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); return t0 < t1; }; if (!lim(x0, dx, -w, w) || !lim(y0, dy, top, 0)) return null; return [[x0 + dx * t0, y0 + dy * t0], [x0 + dx * t1, y0 + dy * t1]]; };
      for (let i = -6; i <= 6; i++) for (const s of [1, -1]) { const seg = clip(i * 0.5, -1.4, s, -1); if (seg) K.tube(S, seg, 0.045, 0.045, (t, s2, ao) => X2.goldM(t * 6 + i, s2, sd + i, Math.abs(s2) < 0.3 ? 0.55 : 0.1, ao)); } S.unlock();
      for (const y of [top, 0]) K.tube(S, [[-w - 0.06, y], [w + 0.06, y]], 0.09, 0.09, (t, s2, ao) => X2.goldM(t * 8, s2, sd + 20, Math.abs(s2) < 0.3 ? 0.6 : 0.15, ao)); S.unlock();
      X2.inkB(K, S, X2.INK[L], 0.4); } };
  /* a hanging bone bell (2 tiles; its crown loop at 0, hanging down): a gold rim, a dark mouth, a bone clapper */
  DEF.chobell = { box: () => [-1.05, -0.3, 1.05, 2.05], el: 'wind', hp: 99, nv: 1,
    paint(K, S, v, L) { const X = XK(), sd = 1031, s = 2.0, w0 = s * 0.2, w1 = s * 0.46, hb = s * 0.82, by = hb + 0.04;
      const loop = []; for (let i = 0; i <= 12; i++) { const a = Math.PI + i / 12 * Math.PI; loop.push([Math.cos(a) * s * 0.1, s * 0.04 + Math.sin(a) * s * 0.1]); } K.tube(S, loop, 0.035, 0.035, (t, s2, ao) => X2.goldM(t * 4, s2, sd, 0.5, ao)); S.unlock();
      K.rev(S, 0, by, h => lerp(w1, w0, Math.pow(ss(0, 1, h / (hb - 0.1)), 0.7)), 0, hb - 0.1, { mat: (u, h, ao) => { const b = h / hb; if (b < 0.1) { X2.goldM(u * 4, h * 4, sd + 1, b < 0.04 ? 0.6 : 0.2, ao); return; } X2.boneM(u * 2.4, h * 2, sd + 2, 1.06); if (Math.abs(b - 0.32) < 0.03) K.M.ao *= 0.8; }, top: true, capMat: cx => X2.goldM(cx * 3, 0, sd + 3, 0.3, 1) }); S.unlock();
      X.disc(K, S, 0, by, w1 * 0.9, w1 * 0.9 * 0.34, (dx, dy, r) => X2.throatM(clamp(1 - r, 0, 1), sd + 4, 0.14), { bv: 0.1 }); S.unlock();
      K.ball(S, 0, by + 0.16, 0.13, 0.13, (dx, dy) => X2.boneM(dx * 3, dy * 3, sd + 5, 1.15)); S.unlock();
      X2.inkB(K, S, X2.INK[L], 0.42); } };
  /* Veyra's shelter wedge seen from the south (its south foot at 0): a lacquered block, its top a triangle pointing north, a bone ridge */
  DEF.chowedge = { box: () => [-1.75, -3.2, 1.75, 0.45], el: 'earth', hp: 99, nv: 1,
    paint(K, S, v, L) { const X = XK(), sd = 1041, W = 1.5, h = 0.9, tip = -2.05 - h; K.contact(S, 0.2, 0.1, 1.8, 0.42, 0.5);
      X.plate(K, S, [[-W, -h], [W, -h], [0, tip]], [0.05, 0.35, 1], 0.06, (x, y, ao, e) => { X2.maroonM(x * 2, y * 2, sd, x > 0 ? 0.82 : 1.12, e > 0.6 ? 0.6 : 0); }); S.unlock();
      K.tube(S, [[0, -h], [0, tip + 0.1]], 0.08, 0.06, (t, s2) => X2.boneM(t * 4, s2, sd + 1, 1.1)); S.unlock();
      X.plate(K, S, [[-W, 0], [W, 0], [W, -h], [-W, -h]], [0, 1, 0.1], 0.05, (x, y, ao, e) => { if (Math.abs(y + h * 0.62) < 0.055) { X2.goldM(x * 4, y * 4, sd + 2, 0.4, ao); return; } X2.maroonM(x * 2, y * 2, sd + 3, 1.0, e > 0.6 ? 0.7 : 0); }); S.unlock();
      for (const u of [-0.66, 0, 0.66]) K.ball(S, u * W, -h * 0.25, 0.07, 0.07, (dx, dy, ao) => X2.goldM(dx * 4, dy * 4, sd + 4, 0.5, ao)); S.unlock();
      X2.inkB(K, S, X2.INK[L], 0.4); } };
  /* Veyra's low arch (9 tiles across, 3.4 high): a banded bone pipe on two lacquered sockets */
  DEF.choarch = { box: () => [-5.2, -4.3, 5.2, 0.45], el: 'earth', hp: 99, nv: 1,
    paint(K, S, v, L) { const sd = 1051, R0 = 4.5, H0 = 3.4, pts = []; for (let i = 0; i <= 20; i++) { const a = Math.PI - i / 20 * Math.PI; pts.push([Math.cos(a) * R0, -0.3 - Math.sin(a) * H0]); }
      for (const sx of [-1, 1]) X2.socket(K, S, sx * R0, 0.36, sd + (sx > 0 ? 1 : 0), 'maroon');
      X2.bandedTube(K, S, pts, 0.36, 0.36, sd + 2, 'bone', 5, 0.1); X2.inkB(K, S, X2.INK[L], 0.42); } };
  /* a drain's grate (v 0 open over the coral-lit dark, 1 shut under a lacquered lid), radius 1 x 0.6 */
  DEF.chograte = { box: () => [-1.15, -0.72, 1.15, 0.72], el: 'earth', hp: 99, nv: 2,
    paint(K, S, v, L) { const X = XK(), sd = 1061 + v; X.disc(K, S, 0, 0, 1, 0.6, (dx, dy, r, ao) => { if (r > 0.86) { X2.goldM(dx * 4, dy * 4, sd, 0.3, ao); return; } X2.throatM(clamp(1 - r * 1.1, 0, 1) * 0.9 + 0.1, sd + 1, 0.3); }, { bv: 0.12 }); S.unlock();
      for (let i = -2; i <= 2; i++) { const x = i * 0.3, yy = 0.5 * Math.sqrt(Math.max(0, 1 - Math.pow(i * 0.3, 2))); K.tube(S, [[x, -yy], [x, yy]], 0.035, 0.035, (t, s2, ao) => X2.goldM(t * 3, s2, sd + 2 + i, 0.4, ao)); } S.unlock();
      if (v) { X.disc(K, S, 0, -0.02, 0.92, 0.55, (dx, dy, r, ao) => { if (r > 0.9) X2.goldM(dx * 4, dy * 4, sd + 9, 0.5, ao); else X2.maroonM(dx * 2, dy * 2, sd + 8, 1.15, 0); }, { bv: 0.15, dome: 0.15 }); S.unlock(); }
      X2.inkB(K, S, X2.INK[L], 0.36); } };
  /* the Breathworks' manifold: a lacquered box with a gold band */
  DEF.chomanifold = { box: () => [-0.85, -1.05, 0.85, 0.35], el: 'earth', hp: 99, nv: 1,
    paint(K, S, v, L) { K.contact(S, 0, 0.05, 0.85, 0.3, 0.5); K.rbox(S, 0, 0, 0.7, 0.3, 0, 0.72, 0.06, (f, u, vv, ao) => { if (f === 'f' && vv > 0.4 && vv < 0.5) X2.goldM(u * 4, vv * 4, 1071, 0.4, ao); else X2.maroonM(u * 3, vv * 3, 1072, 1.1, 0); }); S.unlock(); X2.inkB(K, S, X2.INK[L], 0.4); } };
  // painted ahead: the pads for every stage of the land; the trials' and arenas' pieces by the stage's name / boss
  for (let v = 0; v < 6; v++) A.EXTRA.push(['chodrum', v]);
  A.PIECES_OF.push([/Silent Score/, [['chotablet', 0], ['chopipes', 0], ['bonehorn', 0], ['bonehorn', 1]]],
    [/Breathworks/, [['chohornrecv', 0], ['cholever', 0], ['cholever', 1], ['choshutter', 0], ['choshutter', 1], ['choplate', 0], ['choclog', 0], ['chograte', 0], ['chograte', 1], ['chomanifold', 0], ['bellows', 0]].concat([0, 1, 2, 3, 4, 5].map(v => ['chogauge', v]))],
    [/Held Note/, [['cholattice', 0], ['chobell', 0], ['bonehorn', 0], ['bonehorn', 1]]],
    [/veyra|Veyra|Pipe Bridge/, [['chohornrecv', 0], ['chowedge', 0], ['choarch', 0]]], [/heart|Heart|Resonating Bowl/, [['greathorn', 0], ['greathorn', 1]]]);

  /* ======================= the GPU helpers ======================= */
  // an arc band (KE-FX 904): radius rad px, half width w px, from the top clockwise over frac, n soft segments
  const arc = (Q, x, y, rad, w, frac, col, a, n) => { const S = rad + w * 2 + 2; Q.quad(904, x, y, S, 0, 0, S, col, a, Math.min(0.9999, Math.max(0, frac)) + 2 * (n | 0), rad / S, w / S); };
  // a soft fill (KE-FX 905): r1 px, r0 / r1, mid angle, half span, mode, strength
  const fill = (Q, x, y, r1, r0f, mid, hs, mode, col, k, a) => { const S = r1 / 0.94, c = Math.cos(mid || 0), s = Math.sin(mid || 0); Q.quad(905, x, y, c * S, s * S, -s * S, c * S, col, a == null ? 1 : a, k, r0f || 0, Math.min(Math.PI, hs == null ? Math.PI : hs) + 10 * mode); };
  const LBL = (s, x, y, size, col) => A.LBL_G.push([s, x, y, Math.max(10, size), col]);
  const LBLO = (s, x, y, size, col) => A.LBL_O.push([s, x, y, Math.max(10, size), col]);
  const FN_G = f => A.LBL_G.push(f), FN_O = f => A.LBL_O.push(f);
  // (a pushed function is a small 2D drawing laid after the pass: CHO_PROPS's words() calls it)

  /* ======================= the pads, beats, inlays, tethers (the running context) ======================= */
  function badgeQ(Q, Xs, Ys, s, frac, col, n, hush) { fill(Q, Xs, Ys, s * 0.5, 0, 0, Math.PI, 2, '#140810', 0.85); arc(Q, Xs, Ys, s * 0.43, Math.max(1.5, s * 0.09), 1, '#FFFFFF', 0.16); if (frac != null) arc(Q, Xs, Ys, s * 0.43, Math.max(1.5, s * 0.1), frac, col, 0.95); STATS.badges++;
    if (hush) FN_G(c => CHO.hushIcon(c, Xs, Ys + s * 0.04, s * 0.7, BONE_HI, Math.max(1.5, s * 0.08))); else if (n != null && n !== '') A.LBL_G.push([String(n), Xs, Ys + s * 0.04, s * 0.58, '#FFFFFF', 900]); }
  function anchorOf(p) { switch (p.shape) { case 'ring': return [p.x, p.y - (p.r0 + p.r1) / 2]; case 'disc': return [p.x, p.y - p.r1 * 0.55];
      case 'lane': return [p.x + Math.cos(p.a) * Math.min(p.len * 0.5, 3), p.y + Math.sin(p.a) * Math.min(p.len * 0.5, 3)]; case 'cone': return [p.x + Math.cos(p.a) * p.len * 0.55, p.y + Math.sin(p.a) * p.len * 0.55];
      case 'sector': { let span = p.a1 - p.a0; while (span <= 0) span += TAU; const am = p.a0 + span / 2, rm = (p.r0 + p.r1) / 2; return [p.x + Math.cos(am) * rm, p.y + Math.sin(am) * rm]; } } return [p.x, p.y]; }
  function beatQ(Q, X, p, next) { const T = X.Tz(), col = p.col || (p.hush ? BONE_HI : HARM), u = clamp(1 - p.t / (p.lead || 1), 0, 1), flags = (p.hush ? 1 : 0) + (next ? 2 : 0) + (p.echo ? 4 : 0) + (p.fired ? 8 : 0), pr = p.fired ? clamp(p.flashT / 0.35, 0, 1) : u, q0 = Math.min(0.999, pr) + 2 * flags, Xs = X.sx(p.x), Ys = X.sy(p.y);
    if (p.fired && p.hush) return; const al = next || p.fired ? 1 : 0.85;
    switch (p.shape) {
      case 'ring': case 'disc': { const r1 = p.r1 * T, S = r1 / 0.94; Q.quad(902, Xs, Ys, S, 0, 0, S, col, al, q0, p.shape === 'ring' ? (p.r0 || 0) / p.r1 : 0, Math.PI); break; }
      case 'sector': { let span = p.a1 - p.a0; while (span <= 0) span += TAU; const mid = p.a0 + span / 2, S = p.r1 * T / 0.94, c = Math.cos(mid), s = Math.sin(mid); Q.quad(902, Xs, Ys, c * S, s * S, -s * S, c * S, col, al, q0, p.r0 / p.r1, Math.min(Math.PI, span / 2)); break; }
      case 'cone': { const S = p.len * T / 0.94, c = Math.cos(p.a), s = Math.sin(p.a); Q.quad(902, Xs, Ys, c * S, s * S, -s * S, c * S, col, al, q0, (p.r0 || 0) / p.len, Math.min(Math.PI, p.spread)); break; }
      case 'lane': { const ca = Math.cos(p.a), sa = Math.sin(p.a), hl = p.len / 2 * T, hw = p.w / 2 * T, cx = Xs + ca * hl, cy = Ys + sa * hl; Q.quad(903, cx, cy, ca * hl / 0.95, sa * hl / 0.95, -sa * hw / 0.9, ca * hw / 0.9, col, al, q0, p.len / Math.max(0.1, p.w), 0); break; } }
    STATS.beats++;
    if (p.fired) return;
    const [ax, ay] = anchorOf(p), bx = X.sx(ax), by = X.sy(ay), s = T * (next ? 0.62 : 0.5);
    badgeQ(Q, bx, by, p.hush ? s * 1.1 : s, p.t / (p.lead || 1), p.hush ? BONE_HI : HARM, p.n != null ? p.n : '', p.hush);
    if (p.hush && p.n != null) LBL(String(p.n), bx + s * 0.62, by - s * 0.4, s * 0.5, BONE_HI);
    if (p.label) LBL(p.label, bx, by - s * 0.78, Math.max(11, T * 0.3), col); }
  function padQ(Q, X, p, t) { const T = X.Tz(), Xs = X.sx(p.x), Ys = X.sy(p.y), R = p.r * T * 0.82, sil = CHO.silenced(p), lf = lowFx();
    const k = sil ? 0 : Math.max(p.hiK || 0, p.flashT > 0 && p.flashOk ? p.flashT / 0.45 : 0, p.full ? 0.5 : 0);
    if (k > 0.01) { Q.glow(Xs, Ys, R * 1.9, CORAL_HI, 0.4 * k); arc(Q, Xs, Ys, R * 1.24, Math.max(2, R * 0.06), 1, CORAL_HI, 0.85 * k); }
    if (p.count && !sil) { const f = clamp(p.count.t / p.count.max, 0, 1), col = f < 0.35 ? HARM : CORAL_HI; arc(Q, Xs, Ys, R * 1.42, Math.max(3, T * 0.1), 1, '#140810', 0.7); arc(Q, Xs, Ys, R * 1.42, Math.max(2.2, T * 0.075), f, col, 1); if (!lf) Q.glow(Xs + Math.sin(f * TAU) * R * 1.42, Ys - Math.cos(f * TAU) * R * 1.42, T * 0.35, col, 0.35); }
    if (p.need > 0) { const f = clamp(p.charge / p.need, 0, 1); arc(Q, Xs, Ys, R * 1.3, Math.max(2.5, T * 0.085), 1, '#140810', 0.6); if (f > 0) arc(Q, Xs, Ys, R * 1.3, Math.max(2, T * 0.065), f, p.full ? GOLD_HI : CORAL, 1);
      if (p.latchT > 0 && !p.on && !p.full) arc(Q, Xs, Ys, R * 1.52, Math.max(1.5, T * 0.035), p.latchT / p.latch, CORAL_HI, 0.9, 16);
      if (p.charging && !p.full && !sil && !lf) Q.glow(Xs, Ys, R * 1.6, CORAL, 0.22 + 0.08 * Math.sin(t * 6)); }
    if (p.flashT > 0) { const u = 1 - p.flashT / 0.45; Q.ring(Xs, Ys, R * (1.2 + u * 0.8), p.flashOk ? GOLD_HI : HARM, 0.8 * (1 - u), Math.max(2, T * 0.1) * (1 - u) + 1); }
    if (sil) { fill(Q, Xs, Ys, R * 0.95, 0, 0, Math.PI, 2, '#0E060C', 0.7); FN_G(c => CHO.hushIcon(c, Xs, Ys, R * 1.1, CORAL_HI, Math.max(2, T * 0.08))); LBL('HUSHED', Xs, Ys - R * 1.35, T * 0.26, CORAL_HI); }
    if (p.shelter && p.full && p.shelterOn !== false) { const Rs = (p.shelterR || 2.8) * T, br = lf ? 0.8 : 0.8 + 0.2 * Math.sin(t * 3); fill(Q, Xs, Ys, Rs, 0, 0, Math.PI, 0, BONE_HI, br, 0.9); Q.glow(Xs, Ys, Rs * 0.9, CORAL_HI, 0.08 * br); LBL('SHELTER', Xs, Ys + Rs + T * 0.3, T * 0.24, BONE_HI); }
    if (p.label && Math.hypot(X.me.x - p.x, X.me.y - p.y) < 5) LBL(typeof p.label === 'function' ? p.label(p) : p.label, Xs, Ys + R * 1.4 + T * 0.35, Math.max(11, T * 0.3), BONE_HI);
    STATS.pads++; }
  function plateRooms(X) { const C = CHO.ctx(X); if (C.__keRooms && C.__keRoomsM === X.M) return C.__keRooms; C.__keRoomsM = X.M; return (C.__keRooms = (X.M.rooms || []).filter(r => !r.arena && (r.shape === 'oval' || r.shape === 'ring' || r.shape === 'islands') && !X.M.FC)); }
  function choirGround(Q, X) { if (!live(X)) return 0; const C = CHO.ctx(X), T = X.Tz(), W = X.W(), Hh = X.H(), t = X.g.t, hb = CHO.heart(X).k; let n = 0;
    for (const r of plateRooms(X)) { const cx = r.x + r.w / 2, cy = r.y + r.h / 2, rx = r.w / 2 * 1.04, ry = r.h / 2 * 1.04, Xs = X.sx(cx), Ys = X.sy(cy); if (Xs + rx * T < 0 || Xs - rx * T > W || Ys + ry * T < 0 || Ys - ry * T > Hh) continue;
      // (an inlay of gold: a dark cut laid over (solid) and the gold's light in it, brighter on the heartbeat; it must read on pale bone as on dark stone)
      for (const f of [0.38, 0.72]) { const R = rx * f * T, k = hb * (f > 0.5 ? 0.7 : 1); Q.quad(904, Xs, Ys, R + 6, 0, 0, (R + 6) * ry / rx, '#2A1408', 0.55, 0.9999, R / (R + 6), Math.max(2.5, T * 0.11) / (R + 6)); Q.quad(904, Xs, Ys, R + 6, 0, 0, (R + 6) * ry / rx, k > 0.5 ? GOLD_HI : GOLD, 0.75 + 0.25 * k, 0.9999, R / (R + 6), Math.max(1.5, T * 0.06) / (R + 6));   /* (round 3: two quads, the light folded into the band's colour) */ n++; STATS.inlays++; } }
    for (const p of C.pads) { const Xs = X.sx(p.x), Ys = X.sy(p.y), R = (p.shelter ? (p.shelterR || 3) : p.r * 1.6) * T; if (Xs < -R || Xs > W + R || Ys < -R || Ys > Hh + R) continue; padQ(Q, X, p, t); n++; }
    // (the hush moth's tether to the pad it silences is the brood's (KM, 20zy5): not drawn here)
    const lv = C.beats.filter(p => !p.done && !p.fired); let nextT = Infinity; for (const p of lv) if (!p.hush) nextT = Math.min(nextT, p.t);
    for (const p of C.beats) if (!p.done) { beatQ(Q, X, p, !p.fired && p.t <= nextT + 0.05); n++; }
    return n; }
  A.onGround.push(choirGround);
  // the pads' pictures under the pass (its light and the beats over them)
  A.beforeGround.push((c, X) => { if (!live(X)) return; const C = CHO.ctx(X), T = X.Tz(), W = X.W(), Hh = X.H(), L = LOF();
    for (const p of C.pads) { const Xs = X.sx(p.x), Ys = X.sy(p.y), R = p.r * T * 1.3; if (Xs < -R || Xs > W + R || Ys < -R || Ys > Hh + R) continue; if (!A.piece(c, 'chodrum', SYMI(p.sym), Xs, Ys, T, { L, s: p.r * 0.82 })) { STATS.fallback++; CHO.__padArt0 ? CHO.__padArt0(c, X, p) : 0; } } });

  /* ======================= CHO's art helpers, live in the painter ======================= */
  // (only in a Rift 11 stage with the painter live, and only at the frame's base transform; the 2D's own otherwise)
  let BASE_M = null; const baseOK = c => { if (!BASE_M) return true; const m = c.getTransform(); return Math.abs(m.a - BASE_M.a) < 1e-3 && Math.abs(m.d - BASE_M.d) < 1e-3 && Math.abs(m.e - BASE_M.e) < 0.5 && Math.abs(m.f - BASE_M.f) < 0.5 && Math.abs(m.b) < 1e-4 && Math.abs(m.c) < 1e-4; };
  let PHASE = 'obj';
  const glow0 = CHO.glow, horn0 = CHO.horn, bell0 = CHO.bell, gauge0 = CHO.gauge, hma0 = CHO.hornMouthArt;
  const liveC = () => !!(A.L && A.live(A.L.X));
  CHO.glow = function (c, x, y, r, col, a) { if (liveC() && baseOK(c)) { if (!(a > 0.004) || !(r > 0)) return; (PHASE === 'ground' ? A.ql : A.qo)('glow', x, y, r, col, Math.min(1, a) * 0.85); STATS.glowsQ++; return; } return glow0.apply(this, arguments); };
  const hornTipW = (s, dir) => [dir * 0.66 * s, -0.6 * s];   // (the bell's centre: the end of the 2D's HORN_P curve)
  CHO.horn = function (c, x, y, s, o) { o = o || {}; const dir = o.dir || 1; if (liveC() && s > 4) { const unit = s / 3.4, k = o.k == null ? 0.4 : o.k;   // (the painted horn is 3.4 tiles tall, its foot 0.25 behind its picture's middle)
      if (A.piece(c, 'bonehorn', dir > 0 ? 0 : 1, x + dir * 0.25 * unit, y, unit, { L: LOF() })) { const tp = hornTipW(s, dir), mx = x + tp[0], my = y + tp[1], mr = s * (0.045 + 0.075 + 0.11) * 1.08;
        if (baseOK(c)) A.qo('glow', mx, my, mr * (1.1 + 0.4 * k), CORAL_HI, 0.1 + 0.35 * k); STATS.horns++; return { mx, my, mr }; } }
    return horn0.apply(this, arguments); };
  CHO.bell = function (c, x, y, s, o) { o = o || {}; if (liveC() && s > 4) { const unit = s / 2.0, sw = o.swing || 0; let done = false; c.save(); try { c.translate(x, y); c.rotate(sw); done = A.piece(c, 'chobell', 0, 0, 0, unit, { L: LOF() }); } catch (e) { done = false; } finally { c.restore(); }   // (one save, one restore, whatever happens)
      if (done) { if (o.k && baseOK(c)) A.qo('glow', x - Math.sin(sw) * s * 0.82, y + Math.cos(sw) * s * 0.82, s * 0.6, CORAL_HI, o.k * 0.5); STATS.bells++; return; } }
    return bell0.apply(this, arguments); };
  CHO.gauge = function (c, x, y, s, k, sym) { if (liveC() && s > 6 && A.piece(c, 'chogauge', SYMI(sym == null ? 0 : sym), x, y, s, { L: LOF() })) { const r = s / 2, a = Math.PI * 0.8 + Math.PI * 1.4 * clamp(k, 0, 1); c.save(); c.lineCap = 'round';
      c.lineWidth = r * 0.16; c.strokeStyle = 'rgba(218,143,134,.9)'; c.beginPath(); c.arc(x, y, r * 0.6, Math.PI * 0.8, a); c.stroke(); c.strokeStyle = MAROON; c.lineWidth = Math.max(1.5, r * 0.1); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66); c.stroke(); c.fillStyle = GOLD_D; c.beginPath(); c.arc(x, y, r * 0.12, 0, TAU); c.fill(); c.restore();
      if (baseOK(c)) A.qo('glow', x, y, r * 1.3, CORAL, 0.08 + 0.2 * k); return; }
    return gauge0.apply(this, arguments); };
  // the horn receivers / horn mouths (Veyra's platform's and the Breathworks'): painted, the symbol live on its plaque, its light on the GPU
  CHO.hornMouthArt = function (c, X, Xs, Ys, T, h) { if (hornMouthGL(c, X, Xs, Ys, T, h)) return; return hma0.apply(this, arguments); };
  // (never calls the 2D's own: 20zy2's hornMouthArt asks this first through CHO.gl.hornMouth)
  function hornMouthGL(c, X, Xs, Ys, T, h) { if (live(X)) { const unit = T, s = HM_S * T; if (A.piece(c, 'chohornrecv', 0, Xs, Ys, unit, { L: LOF() })) {
      const k = clamp(0.25 + 0.25 * CHO.breath(X, h.x, h.y) + (h.lit || 0) * 0.75, 0, 1), my = Ys - s * 0.15;
      if (baseOK(c)) { A.qo('glow', Xs, my, s * 0.75, CORAL_HI, 0.12 + 0.18 * k + 0.35 * (h.lit || 0)); A.qo('glow', Xs, my + s * 0.02, s * 0.3, '#FFE6DC', 0.1 + 0.3 * (h.lit || 0));
        if (h.warn > 0.01) { A.qo('glow', Xs, my, s * 0.9, HARM, 0.3 * h.warn); A.qo('ring', Xs, my, s * 0.72, HARM, 0.55 * h.warn, T * 0.16, 0.5); } }
      CHO.symbol(c, Xs, Ys - s * 0.62, T * 0.62, h.sym, h.lit > 0.3 ? '#FFF2D6' : GOLD_HI, Math.max(1.5, T * 0.07)); STATS.horns++; return true; } }
    return false; }
  if (CHO.MOUTHS) CHO.__padArt0 = CHO.padArt;

  /* ======================= CHO.gl: the hooks of 20zy2 (the running context, the arenas) and 20zy (the trials) ======================= */
  const GL = CHO.gl = CHO.gl || {};
  GL.ground = (c, X) => { if (!live(X)) return false; BASE_M = c.getTransform(); return true; };
  GL.over = (c, X) => live(X);
  GL.hornMouth = (c, X, Xs, Ys, T, h) => hornMouthGL(c, X, Xs, Ys, T, h);
  // the boss stages' make() objects: Veyra's wedges and arch, the Heart's great horns
  GL.wedge = (c, Xs, Ys, T) => { if (!liveC()) return false; STATS.arena++; return A.piece(c, 'chowedge', 0, Xs, Ys, T, { L: LOF() }); };
  GL.arch = (c, Xs, Ys, T, w) => { if (!liveC()) return false; STATS.arena++; return A.piece(c, 'choarch', 0, Xs, Ys, T, { L: LOF(), sx: w / 9 }); };
  GL.greatHorn = (c, X, Xs, Ys, T, h) => { if (!live(X)) return false; const front = Math.sin(h.a + Math.PI) > 0, s = T * (front ? 3.2 : 5.2), dir = Math.cos(h.a) >= 0 ? 1 : -1, unit = s / 5.4, k = h.obscured ? 0.05 : clamp(0.3 + 0.5 * CHO.heart(X).k + (h.k || 0) * 0.3, 0, 1);
    if (!A.piece(c, 'greathorn', dir > 0 ? 0 : 1, Xs - dir * s * 0.2 + dir * 0.45 * unit, Ys, unit, { L: LOF() })) return false; const tx = Xs - dir * s * 0.2 + dir * 0.66 * s, ty = Ys - 0.6 * s;
    if (baseOK(c) && !h.obscured) A.qo('glow', tx, ty, s * 0.32, CORAL_HI, 0.12 + 0.3 * k);
    if (h.obscured) { c.save(); c.globalAlpha = 0.85; c.fillStyle = 'rgba(14,6,12,.7)'; c.beginPath(); c.ellipse(tx, ty, s * 0.22, s * 0.3, 0, 0, TAU); c.fill(); CHO.hushIcon(c, tx, ty, s * 0.22, CORAL_HI); c.restore(); }
    STATS.arena++; return true; };
  // Tammor's drum chamber: the rings' light (lit coral, struck white, warned: a red light along the rim), the heartbeat in the inlays, the order numbers
  GL.tammor = (c, X, C, rings, hush) => { if (!live(X)) return false; const T = X.Tz(), hb = CHO.heart(X).k, Xc = X.sx(C.x), Yc = X.sy(C.y);
    for (const r of rings) { r.struck = Math.max(0, r.struck - 0.03); const k = Math.max(r.lit, r.struck), r1 = r.r1 * T;
      if (k > 0.01) A.ql('quad', 905, Xc, Yc, r1 / 0.94, 0, 0, r1 / 0.94, r.struck > r.lit ? '#FFFFFF' : CORAL, 1, 0.3 * k, r.r0 / r.r1, Math.PI + 10);
      if (r.warn > 0.01) { A.ql('quad', 905, Xc, Yc, r1 / 0.94, 0, 0, r1 / 0.94, HARM, 1, 0.85 * r.warn, Math.max(0, r.r1 - 0.6) / r.r1, Math.PI + 30); }
      if (r.r0 > 0) A.ql('ring', Xc, Yc, r.r0 * T, GOLD_HI, 0.12 + 0.2 * hb, Math.max(2, T * 0.1), 1);
      for (const a of [-Math.PI / 2, Math.PI / 2]) { const rm = (r.r0 + r.r1) / 2, x = Xc + Math.cos(a) * rm * T, y = Yc + Math.sin(a) * rm * T, s = T * 0.62;
        A.ql('quad', 905, x, y, s * 0.6 / 0.94, 0, 0, s * 0.6 / 0.94, MAROON_D, 0.8, 1, 0, Math.PI + 20); A.ql('quad', 904, x, y, s * 0.75, 0, 0, s * 0.75, GOLD_HI, 0.75 + 0.25 * k, 0.9999, 0.78, 0.07); A.LBL_G.push([String(r.n), x, y + s * 0.03, s * 0.7, k > 0.3 ? '#FFF2D6' : BONE_HI, 900]); } }
    if (hush.on) { const Xs = X.sx(hush.x), Ys = X.sy(hush.y) - T * 1.4; A.ql('quad', 905, Xs, Ys, T * 0.64, 0, 0, T * 0.64, '#140810', 0.85, 1, 0, Math.PI + 20); FN_G(c2 => CHO.hushIcon(c2, Xs, Ys, T * 0.8, BONE_HI, Math.max(2, T * 0.09))); }
    STATS.arena++; return true; };
  // Veyra's platform: the lanes (a lit lane a coral wash, a warned lane a red light along its sides), the gold seams between them, the rim, the wedges' shade
  GL.veyra = (c, X, horns, platform, wedges) => { if (!live(X)) return false; const T = X.Tz(), hb = CHO.heart(X).k, y0 = platform.y0, y1 = platform.y1, Tp = X.sy(y0), B = X.sy(y1), ym = (Tp + B) / 2, hh2 = (B - Tp) / 2;
    for (const h of horns) { const L = X.sx(h.lane.x0), R = X.sx(h.lane.x1), xm = (L + R) / 2, hw = (R - L) / 2;
      if (h.lit > 0.01) A.ql('quad', 903, xm, ym, 0, hh2 / 0.95, -hw / 0.9, 0, CORAL, 1, 0.22 * h.lit, (B - Tp) / Math.max(1, R - L), 3);
      if (h.warn > 0.01) A.ql('quad', 903, xm, ym, 0, hh2 / 0.95, -hw / 0.9, 0, HARM, 1, 0.8 * h.warn, (B - Tp) / Math.max(1, R - L), 4); }
    for (const xx of [horns[0].lane.x1, horns[1].lane.x1]) A.ql('beam', X.sx(xx), Tp, X.sx(xx), B, Math.max(2, T * 0.07), GOLD_HI, 0.16 + 0.12 * hb);
    for (const w of wedges) A.ql('quad', 903, X.sx(w.x), X.sy(w.y + 4.5), 0, 3.5 * T / 0.95, -1.45 * T / 0.9, 0, '#140810', 0.9, 0.3, 3.5 / 1.45, 3);
    A.ql('quad', 903, (X.sx(platform.x0) + X.sx(platform.x1)) / 2, ym, (X.sx(platform.x1) - X.sx(platform.x0)) / 2 / 0.95, 0, 0, hh2 / 0.9, GOLD_HI, 1, 0.35, (X.sx(platform.x1) - X.sx(platform.x0)) / Math.max(1, B - Tp), 4);
    STATS.arena++; return true; };
  // the Heart's bowl: the quadrants' light (lit, struck, warned), the rings brightening with the heartbeat
  GL.heart = (c, X, C, quads, rings, R) => { if (!live(X)) return false; const T = X.Tz(), hb = CHO.heart(X).k, Xc = X.sx(C.x), Yc = X.sy(C.y), S = (R - 0.3) * T;
    for (const q of quads) { q.struck = Math.max(0, q.struck - 0.03); const k = Math.max(q.lit, q.struck), mid = (q.a0 + q.a1) / 2, cm = Math.cos(mid), sm = Math.sin(mid);
      if (k > 0.01) A.ql('quad', 905, Xc, Yc, cm * S / 0.94, sm * S / 0.94, -sm * S / 0.94, cm * S / 0.94, q.struck > q.lit ? '#FFFFFF' : CORAL, 1, 0.28 * k, 0, Math.PI / 4 + 10);
      if (q.warn > 0.01) A.ql('quad', 905, Xc, Yc, cm * S / 0.94, sm * S / 0.94, -sm * S / 0.94, cm * S / 0.94, HARM, 1, 0.8 * q.warn, 0, Math.PI / 4 + 30); }
    for (const r of rings) A.ql('ring', Xc, Yc, r * T, GOLD_HI, 0.1 + 0.2 * hb, Math.max(2, T * 0.1), 1);
    STATS.arena++; return true; };

  /* ---- the Silent Score ---- */
  // the horn gate: its screen of pipes sinking as it opens (painted, clipped at the floor), its two horns (CHO.horn, painted), a glow in the pipes' mouths
  GL.horngate = (c, Xs, Ys, T, D, w, label) => { if (!liveC()) return false; const L = Xs - w / 2, sink = 2.6 * T * D.k;
    if (D.k < 0.99) { c.save(); try { c.beginPath(); c.rect(L - T, Ys - T * 5, w + T * 2, T * 5 + 1); c.clip(); A.piece(c, 'chopipes', 0, Xs, Ys + sink, T, { L: LOF(), sx: w / (3 * T) }); } finally { c.restore(); }
      if (D.glow > 0 && baseOK(c)) for (let i = 0; i < 5; i++) A.qo('glow', L + (i + 0.5) * w / 5, Ys + sink - T * 1.15, T * 0.5, CORAL_HI, D.glow * 0.6); }
    CHO.horn(c, L - T * 0.35, Ys, T * 3.4, { dir: 1, k: 0.3 + 0.5 * D.k + D.glow * 0.4 }); CHO.horn(c, L + w + T * 0.35, Ys, T * 3.4, { dir: -1, k: 0.3 + 0.5 * D.k + D.glow * 0.4 });
    if (!D.open && label) LBLO(typeof label === 'function' ? label() : label, Xs, Ys - T * 4.6, T * 0.3, BONE_HI); STATS.gate++; return true; };
  // the Score's floor: the tablet's shade, the way from the last note to the next (a soft gold thread), the second phrase's rest and shine
  GL.score = (c, X, o) => { if (!live(X)) return false; const T = X.Tz(), t = X.g.t, S = o.S, tab = o.tab, tg = o.tg, Xt = X.sx(tab.x), Yt = X.sy(tab.y);
    A.ql('quad', 905, Xt, Yt, T * 1.9 / 0.94, 0, 0, T * 0.55 / 0.94, '#140810', 0.5, 1, 0, Math.PI + 20);
    if (tg && S.last && S.last !== tg) { const ax = X.sx(S.last.x), ay = X.sy(S.last.y), bx = X.sx(tg.x), by = X.sy(tg.y), dx = (bx - ax) / 2, dy = (by - ay) / 2, l = Math.hypot(dx, dy) || 1, w = T * 0.11; A.ql('quad', 903, ax + dx, ay + dy, dx / 0.95, dy / 0.95, -dy / l * w / 0.9, dx / l * w / 0.9, GOLD_HI, 0.85, 0, l / w, 2); }
    if (tg && S.ph === 1 && S.playing && S.mode === 'rest' && !CHO.silenced(tg)) { const Xs = X.sx(tg.x), Ys = X.sy(tg.y), R = tg.r * T * 0.82 * 1.42; A.ql('quad', 904, Xs, Ys, R + 6, 0, 0, R + 6, BONE_HI, 0.75, 0.9999 + 2 * 24, R / (R + 6), Math.max(1.5, T * 0.035) / (R + 6));
      A.ql('quad', 904, Xs, Ys, R * 0.6, 0, 0, R * 0.6, BONE_HI, 0.9, clamp(1 - S.restT / o.SC_REST, 0, 1), 0.92, Math.max(2, T * 0.05) / (R * 0.6)); LBL('WAIT', Xs, Ys - R - T * 0.15, T * 0.3, BONE_HI); }
    if (tg && S.ph === 1 && S.mode === 'bright' && !CHO.silenced(tg)) { const Xs = X.sx(tg.x), Ys = X.sy(tg.y); A.ql('glow', Xs, Ys, tg.r * T * 2.2, '#FFF2D6', 0.4 + 0.12 * Math.sin(t * 10)); LBL('NOW!', Xs, Ys - tg.r * T * 1.32 - T * 0.5, T * 0.36, GOLD_HI); }
    if (S.trail) { const p = S.trail.from, u = S.trail.t / 1.2; A.ql('ring', X.sx(p.x), X.sy(p.y), p.r * T * (1 + u * 0.8), GOLD_HI, 0.8 * (1 - u), T * 0.1, 1); }
    STATS.tablet++; return true; };
  // the hanging tablet: chains, the painted stone, its three symbols (the played gold, the current lit coral, a pointer under it)
  GL.tablet = (c, Xs, Ys, T, X, o) => { if (!live(X)) return false; const S = o.S, pads = o.pads, g = o.g, w = T * 3.6, h = T * 1.75, cx = Xs, cy = Ys - T * 2.3 + (lowFx() ? 0 : Math.sin(g.t * 1.2) * T * 0.05), t = g.t;
    c.save(); try { const fg = c.createLinearGradient(0, cy - h / 2 - T * 2.2, 0, cy - h / 2); fg.addColorStop(0, 'rgba(26,13,23,0)'); fg.addColorStop(0.6, 'rgba(26,13,23,.85)'); c.strokeStyle = fg; c.lineWidth = Math.max(2, T * 0.08); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(cx + sd * w * 0.36, cy - h / 2 - T * 2.2); c.lineTo(cx + sd * w * 0.36, cy - h / 2); c.stroke(); }
      c.strokeStyle = 'rgba(165,138,78,.75)'; c.lineWidth = Math.max(1, T * 0.035); for (const sd of [-1, 1]) for (let y = cy - h / 2; y > cy - h / 2 - T * 1.2; y -= T * 0.22) { c.beginPath(); c.ellipse(cx + sd * w * 0.36, y, T * 0.05, T * 0.09, 0, 0, TAU); c.stroke(); } } finally { c.restore(); }
    if (!A.piece(c, 'chotablet', 0, cx, cy, T, { L: LOF() })) return false;
    const ord = S.orders[S.ph], phLbl = S.done ? 'THE SCORE IS PLAYED' : !S.playing && S.played[0] && !S.played[1] ? 'PHRASE 2 · GUARDED' : `PHRASE ${S.ph + 1} OF 2`;
    LBLO(phLbl, cx, cy - h / 2 - T * 0.25, T * 0.32, S.ph ? CORAL_HI : BONE_HI);
    for (let i = 0; i < 3; i++) { const x = cx + (i - 1) * w * 0.31, y = cy + T * 0.05, s = T * 0.82, played = S.played[S.ph] || i < S.step, cur = S.playing && i === S.step, sym = pads[ord[i]].sym;
      c.save(); c.beginPath(); c.arc(x, y, s * 0.55, 0, TAU); c.fillStyle = played ? 'rgba(165,138,78,.5)' : cur ? 'rgba(92,53,80,.85)' : 'rgba(40,24,34,.5)'; c.fill(); c.restore();
      if (cur) { const k = S.ph === 1 && S.mode === 'bright' ? 1 : lowFx() ? 0.75 : 0.6 + 0.3 * Math.sin(t * 4); A.qo('glow', x, y, s * 1.2, CORAL_HI, 0.45 * k); A.qo('quad', 904, x, y, s * 0.75, 0, 0, s * 0.75, CORAL_HI, 0.95, 0.9999, 0.62 / 0.75, Math.max(2.5, T * 0.09) / (s * 0.75) * 0.5);
        c.save(); c.fillStyle = CORAL_HI; c.beginPath(); c.moveTo(x, y + s * 0.95); c.lineTo(x - s * 0.18, y + s * 0.72); c.lineTo(x + s * 0.18, y + s * 0.72); c.closePath(); c.fill(); c.restore(); }
      if (played) A.qo('glow', x, y, s * 0.8, GOLD_HI, 0.25);
      CHO.symbol(c, x, y, s * 0.72, sym, played || cur ? '#FFF2D6' : 'rgba(217,201,165,.6)', Math.max(1.5, T * 0.06));
      LBLO(String(i + 1), x - s * 0.5, y - s * 0.38, T * 0.24, played ? GOLD_HI : BONE_HI);
      if (played) { c.save(); c.strokeStyle = GOLD_HI; c.lineWidth = Math.max(2, T * 0.07); c.lineCap = 'round'; c.beginPath(); c.moveTo(x + s * 0.25, y + s * 0.3); c.lineTo(x + s * 0.36, y + s * 0.42); c.lineTo(x + s * 0.56, y + s * 0.16); c.stroke(); c.restore(); } }
    if (S.tabFlash > 0) A.qo('glow', cx, cy, w * 0.7, GOLD_HI, S.tabFlash);
    if (!S.playing && !S.done && S.played[0] && !S.played[1]) { c.save(); c.fillStyle = 'rgba(20,8,16,.55)'; c.fillRect(cx - w / 2 + T * 0.18, cy - h / 2 + T * 0.18, w - T * 0.36, h - T * 0.36); c.restore(); LBLO('DEFEAT ITS GUARDS', cx, cy + T * 0.1, T * 0.32, WARN); }
    STATS.tablet++; return true; };

  /* ---- the Breathworks ---- */
  let NETPIC = null;
  function netPic(NET, P) { const key = P; if (NETPIC && NETPIC.NET === NET && NETPIC.P === key) return NETPIC; const B = HAS_W && window.BELPROPS; if (!B || !B.kit) return null;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const k in NET) for (const p of NET[k]) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    const K = B.kit, S = K.surface(x0 - 1, y0 - 1.2, x1 + 1, y1 + 1, P), L = LOF(); X2.setKit(K);
    try { X2.lit(K, L, () => { const tubeK = (k, w) => { const pts = NET[k].map(p => [p.x, p.y - 0.12]); for (let i = 1; i < pts.length; i++) K.contact(S, (pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2 + 0.25, Math.max(0.4, Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / 2 + 0.3), w * 0.6, 0.35);
          X2.bandedTube(K, S, pts, w / 2, w / 2, 1081 + k.length, 'bone', Math.max(1, Math.round(pts.reduce((a, p, i) => i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0) / 2.2)), 0.5); };
        for (const k of ['wv', 'ev', 'drain']) tubeK(k, 0.55); for (const k of ['w0', 'w1', 'c0', 'c1', 'e0', 'e1', 'trunk']) tubeK(k, 0.82); X2.inkB(K, S, X2.INK[L], 0.36); }); }
    catch (e) { if (typeof console !== 'undefined') console.warn('CHO_PIECES net', e); S.cv.width = S.cv.height = 1; return null; }
    const cv = document.createElement('canvas'); cv.width = S.w; cv.height = S.h; cv.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = S.cv.height = 1;
    if (NETPIC && NETPIC.cv) NETPIC.cv.width = NETPIC.cv.height = 1; NETPIC = { NET, P: key, cv, ox: x0 - 1, oy: y0 - 1.2, Pp: P }; return NETPIC; }
  const ARRIVE = [];
  GL.breath = (c, X, o) => { if (!live(X)) return false; const T = X.Tz(), t = X.g.t, S = o.S, R = o.R, NET = o.NET, sp = p => [X.sx(p.x), X.sy(p.y)], L = LOF(), lf = lowFx();
    const live2 = new Set(); for (const r of R) for (const k of r.path) live2.add(k);
    // the drains' grates (painted), their words; a breath of coral over every open one
    const grate = (p, r, open, name) => { const [Xs, Ys] = sp(p); A.piece(c, 'chograte', open ? 0 : 1, Xs, Ys, T * r, { L }); if (open) A.ql('glow', Xs, Ys, r * T * 1.1, CORAL, 0.22, 0.6); LBL(name, Xs, Ys - r * T * 0.6 - T * 0.16, T * 0.26, open ? CORAL_HI : BONE_HI); };
    grate(o.drainP, 1.15, S.drainOpen, S.drainOpen ? 'WASTE DRAIN · OPEN' : 'WASTE DRAIN · SHUT'); grate(o.Vd[0], 0.8, true, 'DRAIN'); grate(o.Vd[1], 0.8, true, 'DRAIN');
    // the conduit network: one painted picture; a live conduit warmed with coral along it
    const P = Math.max(16, Math.min(64, Math.round(T * (c.getTransform ? Math.hypot(c.getTransform().a, c.getTransform().b) : 1)))), np = netPic(NET, Math.round(P / 8) * 8);
    if (np) { const f = T / np.Pp; c.drawImage(np.cv, X.sx(np.ox), X.sy(np.oy), np.cv.width * f, np.cv.height * f); STATS.net++; } else return false;
    for (const k of live2) { const pts = NET[k]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; A.ql('beam', X.sx(a.x), X.sy(a.y) - T * 0.12, X.sx(b.x), X.sy(b.y) - T * 0.12, T * 0.32, CORAL, lf ? 0.12 : 0.1 + 0.05 * S.pumpK); } }
    { const [Xs, Ys] = sp(o.man); A.piece(c, 'chomanifold', 0, Xs, Ys + T * 0.15, T, { L }); }
    // the coral pulses running down every live connection: a bright head and a tail along the conduit behind it, to the horn that takes them
    for (const q of S.packets) { const p = o.ptAt(q.pts, q.d), pb = o.ptAt(q.pts, Math.max(0, q.d - 1.4)), [Xs, Ys] = sp(p), [Xb, Yb] = sp(pb);
      A.ql('rbeam', Xb, Yb - T * 0.15, Xs, Ys - T * 0.15, T * 0.26, CORAL_HI, 0.7, 0, 1); A.ql('glow', Xs, Ys - T * 0.15, T * 0.85, CORAL_HI, 0.75); A.ql('glow', Xs, Ys - T * 0.15, T * 0.24, '#FFF2E8', 0.95); STATS.pulses++;
      if (q.end === 'horn' && q.L - q.d < 0.35 && !q.__ke) { q.__ke = 1; ARRIVE.push({ x: q.at.x, y: q.at.y, t0: X.g.t, h: q.horn }); } }
    for (let i = ARRIVE.length - 1; i >= 0; i--) { const a = ARRIVE[i], at = X.g.t - a.t0; if (at > 0.6 || at < 0) { ARRIVE.splice(i, 1); continue; } const u = at / 0.6, [Xs, Ys] = sp(a); A.ql('ring', Xs, Ys - T * 0.3, T * (0.4 + u * 1.4), CORAL_HI, 0.6 * (1 - u), T * 0.18, 0.55); if (a.h) a.h.__flare = Math.max(a.h.__flare || 0, 1 - u); }
    for (const r of R) if (r.end !== 'horn') { const [Xs, Ys] = sp(r.at); A.ql('glow', Xs, Ys - T * 0.3, T * (0.9 + 0.3 * S.pumpK), r.end === 'stuck' ? '#9A8090' : CORAL, 0.32); LBL(r.end === 'stuck' ? 'BLOCKED' : 'VENTING', Xs, Ys - T * 1.5, T * 0.26, r.end === 'stuck' ? BONE_HI : CORAL_HI); }
    return true; };
  // a horn receiver with its gauge: the painted horn (CHO.hornMouthArt), a bone post, the painted gauge; its flare as a pulse arrives
  GL.hornrecv = (c, X, Xs, Ys, T, h) => { if (!live(X)) return false; const fl = h.__flare || 0; h.__flare = Math.max(0, fl - 0.05); const lit0 = h.lit; h.lit = Math.max(h.lit, fl * 0.9); CHO.hornMouthArt(c, X, Xs, Ys - T * 0.1, T, h); h.lit = lit0;
    const gx = Xs + T * (h.i === 2 ? -2.5 : 2.5), gy = Ys - T * 1.3; c.save(); const g = c.createLinearGradient(gx - T * 0.1, 0, gx + T * 0.1, 0); g.addColorStop(0, BONE_D); g.addColorStop(0.4, BONE_HI); g.addColorStop(1, BONE_D); c.fillStyle = g; c.fillRect(gx - T * 0.1, gy, T * 0.2, T * 1.3); c.restore();
    CHO.gauge(c, gx, gy, T * 1.6, h.fill, h.sym); if (h.full) { if (baseOK(c)) A.qo('glow', gx, gy, T * 0.9, '#FFF2D6', 0.35); LBLO('FULL', gx, gy - T * 1.05, T * 0.34, GOLD_HI); } else LBLO(`${Math.floor(h.fill * 100)}%`, gx, gy - T * 1.05, T * 0.34, h.recv ? CORAL_HI : BONE_HI);
    return true; };
  GL.bellows = (c, Xs, Ys, T, k) => { if (!liveC()) return false; c.save(); try { c.translate(Xs, Ys); c.scale(1 + 0.03 * k, 1 - 0.09 * k); if (!A.piece(c, 'bellows', 0, 0, 0, T * 1.9, { L: LOF() })) return false; } finally { c.restore(); }
    if (baseOK(c)) A.qo('glow', Xs, Ys - T * 2.2, T * (1.4 + 0.6 * k), CORAL_HI, 0.16 + 0.28 * k); LBLO('THE BELLOWS', Xs, Ys + T * 0.55, T * 0.26, BONE_HI); return true; };
  GL.lever = (c, Xs, Ys, T, shut, txt) => { if (!liveC()) return false; if (!A.piece(c, 'cholever', shut ? 1 : 0, Xs, Ys, T, { L: LOF() })) return false; const a = shut ? -Math.PI / 2 - 0.7 : -Math.PI / 2 + 0.7;
    if (baseOK(c)) A.qo('glow', Xs + Math.cos(a) * T * 0.75, Ys - T * 0.85 + Math.sin(a) * T * 0.75, T * 0.4, shut ? GOLD_HI : CORAL_HI, 0.35); LBLO(txt, Xs, Ys + T * 0.45, T * 0.24, shut ? GOLD_HI : CORAL_HI); return true; };
  GL.shutter = (c, Xs, Ys, T, sh, toHorn, i) => { if (!liveC()) return false; const out = i === 0 ? -1 : 1, k = sh.k, w = T * 1.7, h = T * 1.5, top = Ys - h; if (!A.piece(c, 'choshutter', i ? 1 : 0, Xs, Ys, T, { L: LOF() })) return false;
    const px = Xs + out * w * 0.32 * k, py = top + T * 0.42 + (h * 0.66 - T * 0.42) * k; A.piece(c, 'choplate', 0, px, py, T, { L: LOF() });
    const col = toHorn ? GOLD_HI : CORAL_HI, ax = Xs, ay = top - T * 0.35; c.save(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = Math.max(2, T * 0.08); c.lineCap = 'round'; c.beginPath();
    if (toHorn) { c.moveTo(ax, ay + T * 0.2); c.lineTo(ax, ay - T * 0.35); c.stroke(); c.beginPath(); c.moveTo(ax - T * 0.16, ay - T * 0.2); c.lineTo(ax, ay - T * 0.42); c.lineTo(ax + T * 0.16, ay - T * 0.2); c.fill(); } else { c.moveTo(ax, ay); c.lineTo(ax + out * T * 0.5, ay); c.stroke(); c.beginPath(); c.moveTo(ax + out * T * 0.36, ay - T * 0.16); c.lineTo(ax + out * T * 0.58, ay); c.lineTo(ax + out * T * 0.36, ay + T * 0.16); c.fill(); }
    c.restore(); if (baseOK(c)) A.qo('glow', ax, ay - T * 0.1, T * 0.5, col, 0.25); LBLO(toHorn ? 'TO THE HORN' : 'TO THE DRAIN', Xs, Ys + T * 0.45, T * 0.24, col); return true; };
  GL.clog = (c, Xs, Ys, T, nested, t) => { if (!liveC()) return false; if (!A.piece(c, 'choclog', 0, Xs, Ys, T, { L: LOF() })) return false;
    if (baseOK(c)) for (let i = 0; i < (lowFx() ? 3 : 6); i++) { const a = i * 1.05 + (lowFx() ? 0 : t * 0.3); A.qo('beam', Xs + Math.cos(a) * T * 0.7, Ys - T * 0.5 + Math.sin(a) * T * 0.35, Xs - Math.cos(a) * T * 0.6, Ys - T * 0.4 - Math.sin(a) * T * 0.3, T * 0.06, CORAL_HI, 0.35); }
    if (nested) FN_O(c2 => CHO.hushIcon(c2, Xs, Ys - T * 1.7, T * 0.6, CORAL_HI, Math.max(2, T * 0.07))); return true; };

  /* ---- the Held Note ---- */
  GL.held = (c, X, o) => { if (!live(X)) return false; const T = X.Tz(), S = o.S, pad = o.pad, E = o.E, Xs = X.sx(pad.x), Ys = X.sy(pad.y), f = clamp(pad.charge / o.HN_NEED, 0, 1), hb = CHO.heart(X).k;
    // the Resonating Bowl seen beyond the lattice: a dark bowl, its gold rim, coral light pooled in it
    { const bx = X.sx(E.x), by = X.sy(E.y - 0.6); A.ql('quad', 905, bx, by, T * 5.4 / 0.94, 0, 0, T * 1.6 / 0.94, '#0E060C', 1, 1, 0, Math.PI + 20); A.ql('quad', 904, bx, by, T * 5.8, 0, 0, T * 1.72, GOLD, 0.9, 0.9999, 0.93, 0.04); A.ql('glow', bx, by, T * 3.4, CORAL, 0.26 + 0.14 * hb, 0.4); }
    // the great ring: thirty segments of coral filling (gold when full), its head glowing
    const R0 = T * 4.0, R1 = T * 4.7, Rm = (R0 + R1) / 2, w = (R1 - R0) / 2;
    A.ql('quad', 904, Xs, Ys, R1 + 4, 0, 0, R1 + 4, '#140810', 0.55, 0.9999, Rm / (R1 + 4), w / (R1 + 4));
    if (f > 0) A.ql('quad', 904, Xs, Ys, R1 + 4, 0, 0, R1 + 4, pad.full ? GOLD_HI : CORAL_HI, 0.8 + 0.2 * S.ringK, Math.min(0.9999, f) + 2 * o.HN_NEED, Rm / (R1 + 4), w * 0.86 / (R1 + 4));
    A.ql('ring', Xs, Ys, R1, GOLD, 0.35, Math.max(1.5, T * 0.05), 1); A.ql('ring', Xs, Ys, R0, GOLD, 0.35, Math.max(1.5, T * 0.05), 1);
    if (S.ringK > 0.05 && !lowFx()) A.ql('glow', Xs + Math.cos(-Math.PI / 2 + f * TAU) * Rm, Ys + Math.sin(-Math.PI / 2 + f * TAU) * Rm, T * 0.9, CORAL_HI, 0.55 * S.ringK);
    return true; };
  GL.lattice = (c, Xs, Ys, T, w, lat, open) => { if (!liveC()) return false; const lift = lat * T * 3.2, L = Xs - w / 2; c.save(); try { c.beginPath(); c.rect(L - T, Ys - T * 7, w + T * 2, T * 7); c.clip(); if (!A.piece(c, 'cholattice', 0, Xs, Ys - lift, T, { L: LOF(), sx: w / (3 * T) })) return false; } finally { c.restore(); }
    c.save(); const g = c.createLinearGradient(0, Ys - T * 3.4, 0, Ys); g.addColorStop(0, MAROON); g.addColorStop(1, MAROON_D); c.fillStyle = g; c.fillRect(L - T * 0.3, Ys - T * 3.4, T * 0.3, T * 3.4); c.fillRect(L + w, Ys - T * 3.4, T * 0.3, T * 3.4); c.restore();
    if (!open) LBLO('THE GOLD LATTICE', Xs, Ys - T * 3.7, T * 0.28, GOLD_HI); return true; };
  GL.rimhorn = (c, Xs, Ys, T, h) => { if (!liveC()) return false; const m = CHO.horn(c, Xs - h.dir * T * 0.4, Ys, T * 3.0, { dir: h.dir, k: 0.25 + 0.6 * h.warn }); if (!m) return false;
    if (h.warn > 0.05 && baseOK(c)) { A.qo('glow', m.mx, m.my, m.mr * 2.2, HARM, 0.35 * h.warn); A.qo('glow', m.mx, m.my, m.mr * 0.8, '#FFFFFF', 0.25 * h.warn); } return true; };

  /* ======================= the boss arenas' rings of props: drawn in their land's light (CHO_PROPS sets the light while a fight runs) ======================= */
  // (the fights' drawProp calls DunWorld.PROPS[kind](c, P, v) with no land: CHO_PROPS's installed props take the fight's land light then)

  /* ======================= phases: the trials' floor drawing (ground) vs the objects (between the passes) ======================= */
  // (CHO.glow and the pieces queue their light into the ground pass while the stage's own drawGround runs, into the over pass otherwise)
  function hookPhase() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.choir; if (!Rf || Rf.__chopp) return; Rf.__chopp = 1; const oe = Rf.everyStage;
    Rf.everyStage = function (X, self) { const a = oe.apply(this, arguments) || {}; try { const mod = self && self.mod; if (mod && mod.drawGround && !mod.__keph) { const g0 = mod.drawGround; mod.drawGround = function (c) { PHASE = 'ground'; BASE_M = c.getTransform(); try { return g0.apply(this, arguments); } finally { PHASE = 'obj'; } }; mod.__keph = 1; } } catch (e) {}
      if (!a.drawGround) return a; const dg = a.drawGround; return Object.assign({}, a, { drawGround(c) { PHASE = 'ground'; try { return dg.apply(this, arguments); } finally { PHASE = 'obj'; } } }); }; } catch (e) {} }
  hookPhase();
  // (the network's picture given back when the stage closes)
  try { if (typeof DunWorld !== 'undefined' && DunWorld.dropProps && !DunWorld.dropProps.__chopn) { const od = DunWorld.dropProps; const f = function () { try { return od.apply(this, arguments); } finally { if (NETPIC && NETPIC.cv) NETPIC.cv.width = NETPIC.cv.height = 1; NETPIC = null; ARRIVE.length = 0; BASE_M = null; } }; for (const k in od) f[k] = od[k]; f.__chopn = 1; DunWorld.dropProps = f; } } catch (e) {}

  const API = { STATS, beatQ, padQ, choirGround, arc, fill, GL, get net() { return NETPIC; } };
  if (HAS_W) window.CHO_PIECES = API;
})();
