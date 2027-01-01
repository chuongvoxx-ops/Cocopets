/* ---------- (v613 MI) Michael's golden Thunder: the effect engine (MICH_FX.create(H), made by 20ga MICH_MOVES, shared with 20gb) ----------
   Thunder is GOLD in Cocopets: white-hot cores, brilliant golden edges, amber sparks; never purple, blue or pink, never flame.
   Every recurring effect lives in a fixed pool of typed arrays (bolts, shockwaves, fractures, claw blades, flares, pillars, sparks) that is
   aged every frame and never allocates while a fight plays; a full pool replaces its oldest entry. The pictures are drawn by the shared FGFX
   painter (20k6h, kinds 1340..1353, the MI-FX block): one quad per bolt, whose fragment shader builds the whole discharge procedurally on the
   GPU (a jagged main channel from layered noise pinned at both ends, its thickness varying along it, a white-hot core inside a golden sheath
   and halo, a secondary filament twisting round it, up to eight decorative forks each with a sub-fork, a flicker in sharp temporal pulses,
   and a re-seed several times a second so the branching keeps changing). Chain lightning follows its real targets (a bolt's ends can be tied
   to monsters or to Michael's anchors and are re-read every frame); damage is never taken from a picture: the moves resolve their blows on
   their own and only then ask for the bolt. Without the painter (no WebGL, a software rasteriser) each effect has a plain 2D canvas picture
   (jagged layered strokes, rings, arcs). Fewer effects (lowFx) halves the branches, the sparks and the decorative extras; reduced motion
   (which the game also uses for reduced flashing) removes flashes and shakes and slows the flicker. */
const MICH_FX = (() => {
  const { sin, cos, hypot, max, min, abs, floor, PI, sqrt, atan2, exp, pow } = Math, TAU = PI * 2, FSY = 0.55;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u, sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - pow(1 - cl(u), 3);
  const COL = { white: '#FFFFFF', core: '#FFFBEA', gold: '#FFD447', deep: '#E8A81E', amber: '#FFB23A', pale: '#FFF0B0', bronze: '#B7860B', pearl: '#F4F1EA' };
  const K = { BOLT: 1340, WAVE: 1341, FRACT: 1342, BLADE: 1343, CLOUD: 1344, PLASMA: 1345, FIELD: 1346, RING: 1347, PILLAR: 1348, SPEC: 1349, AURA: 1353 };
  function create(H) {
    const T = H.T, sx = H.sx, sy = H.sy, lowFx = H.lowFx, rmo = H.rmo, gpu = H.gpu, g = H.g;
    const LQ = () => (lowFx() ? 0.5 : 1);
    const WS = [0, 0], W2S = (x, y, z) => { WS[0] = sx(x); WS[1] = sy(y) - (z || 0) * T(); return WS; };
    let RS = 1 + ((Math.random() * 2147483640) | 0); const rnd = () => (RS = RS * 16807 % 2147483647) / 2147483647;   // (the visuals' own dice)
    const RA = { x: 0, y: 0, z: 0 };   // (a resolved reference)
    /* a reference: a monster (its body, z from its size), an anchor of Michael ({ a, an: name }), or a plain world point */
    function resolve(r, out) { if (!r) return false; if (r.an) { return H.anchorW ? H.anchorW(r.a, r.an, out) : false; } if (r.dead && !r.keep) return false; out.x = r.x; out.y = r.y; out.z = r.zz != null ? r.zz : (r.r ? r.r * 0.9 : 0.4) + (r.z || 0); return true; }

    /* ===== bolts ===== fields: 0 x0 1 y0 2 z0 3 x1 4 y1 5 z1 6 t 7 life 8 w (core, tiles) 9 seed 10 branches 11 style 12 alpha 13 reseed Hz 14 grow (s) 15 layer (0 air, 1 ground) */
    const NB = 72, BF = 16, BD = new Float32Array(NB * BF), BRA = new Array(NB).fill(null), BRB = new Array(NB).fill(null); let BC = 0;
    function bkill(i) { BC--; if (i !== BC) { BD.copyWithin(i * BF, BC * BF, BC * BF + BF); BRA[i] = BRA[BC]; BRB[i] = BRB[BC]; } BRA[BC] = null; BRB[BC] = null; }
    function bolt(x0, y0, z0, x1, y1, z1, o) { o = o || 0; if (!(x0 === x0 && y0 === y0 && x1 === x1 && y1 === y1)) return -1;
      if (BC >= NB) { let k = 0, best = -1; for (let i = 0; i < BC; i++) { const r = BD[i * BF + 6] / max(1e-3, BD[i * BF + 7]); if (r > best) { best = r; k = i; } } bkill(k); }
      const i = BC++, j = i * BF; BD[j] = x0; BD[j + 1] = y0; BD[j + 2] = z0 || 0; BD[j + 3] = x1; BD[j + 4] = y1; BD[j + 5] = z1 || 0; BD[j + 6] = 0; BD[j + 7] = o.life || 0.28;
      BD[j + 8] = o.w || 0.05; BD[j + 9] = rnd() * 900; BD[j + 10] = max(0, min(8, Math.round((o.br == null ? 4 : o.br) * (lowFx() ? 0.5 : 1)))); BD[j + 11] = o.sty || 0; BD[j + 12] = o.a == null ? 1 : o.a;
      BD[j + 13] = rmo() ? 6 : (o.rate || 22); BD[j + 14] = o.grow || 0; BD[j + 15] = o.ground ? 1 : 0; BRA[i] = o.ra || null; BRB[i] = o.rb || null; return i; }
    /* chain lightning: a bolt from a to b that follows both (references) as long as they stand */
    function chain(ra, rb, o) { const ok1 = resolve(ra, RA); if (!ok1) return -1; const x0 = RA.x, y0 = RA.y, z0 = RA.z; if (!resolve(rb, RA)) return -1; o = o || {}; o.ra = ra; o.rb = rb; return bolt(x0, y0, z0, RA.x, RA.y, RA.z, o); }
    /* a strike from the sky down to a floor point (its top above the view, z in tiles), growing down in `grow` s */
    function strike(x, y, o) { o = o || {}; const top = o.top == null ? 9 : o.top, dx = o.dx == null ? (rnd() - 0.5) * 1.6 : o.dx; o.grow = o.grow == null ? 0.06 : o.grow; o.br = o.br == null ? 6 : o.br; o.w = o.w || 0.09; o.life = o.life || 0.42; const i = bolt(x + dx, y, top, x, y, 0, o); flare(x, y, 0.05, 0.3, (o.R || 1) * 1.1, o.k || 1); return i; }

    /* ===== shockwaves ===== 0 x 1 y 2 z 3 t 4 life 5 R 6 k 7 style (0 floor ring, 1 sphere shell, 2 both) 8 seed */
    const NR = 24, RF = 9, RD = new Float32Array(NR * RF); let RC = 0;
    function ring(x, y, R, o) { o = o || 0; if (RC >= NR) { RD.copyWithin(0, RF, RC * RF); RC--; } const j = RC * RF; RD[j] = x; RD[j + 1] = y; RD[j + 2] = o.z || 0; RD[j + 3] = 0; RD[j + 4] = o.life || 0.6; RD[j + 5] = R; RD[j + 6] = o.k == null ? 1 : o.k; RD[j + 7] = o.sty || 0; RD[j + 8] = rnd() * 40; RC++; }
    /* ===== ground fractures ===== 0 x 1 y 2 t 3 life 4 R 5 seed 6 k 7 grow (s) */
    const NF = 16, FF = 8, FD = new Float32Array(NF * FF); let FC = 0;
    function fract(x, y, R, o) { o = o || 0; if (FC >= NF) { FD.copyWithin(0, FF, FC * FF); FC--; } const j = FC * FF; FD[j] = x; FD[j + 1] = y; FD[j + 2] = 0; FD[j + 3] = o.life || 1.4; FD[j + 4] = R; FD[j + 5] = rnd() * 30; FD[j + 6] = o.k == null ? 1 : o.k; FD[j + 7] = o.grow || 0.25; FC++; }
    /* ===== claw blades (curved blades of lightning) ===== 0 x 1 y 2 z 3 ang (world, the slash's facing) 4 t 5 life 6 R (tiles) 7 span (rad) 8 th 9 dir (+1 / -1: the sweep's turn) 10 seed 11 vx 12 vy 13 k */
    const NL = 20, LF = 14, LD = new Float32Array(NL * LF); let LC = 0;
    function blade(x, y, z, ang, o) { o = o || 0; if (LC >= NL) { LD.copyWithin(0, LF, LC * LF); LC--; } const j = LC * LF; LD[j] = x; LD[j + 1] = y; LD[j + 2] = z || 0.6; LD[j + 3] = ang; LD[j + 4] = 0; LD[j + 5] = o.life || 0.36; LD[j + 6] = o.R || 1.6; LD[j + 7] = o.span || 2.2; LD[j + 8] = o.th || 0.16; LD[j + 9] = o.dir || 1; LD[j + 10] = rnd() * 40; LD[j + 11] = o.vx || 0; LD[j + 12] = o.vy || 0; LD[j + 13] = o.k == null ? 1 : o.k; LC++; }
    /* ===== flares (a white-gold flash at an impact) ===== 0 x 1 y 2 z 3 t 4 life 5 R 6 k */
    const NFL = 32, LFF = 7, FLD = new Float32Array(NFL * LFF); let FLC = 0;
    function flare(x, y, z, life, R, k) { if (FLC >= NFL) { FLD.copyWithin(0, LFF, FLC * LFF); FLC--; } const j = FLC * LFF; FLD[j] = x; FLD[j + 1] = y; FLD[j + 2] = z || 0; FLD[j + 3] = 0; FLD[j + 4] = life || 0.25; FLD[j + 5] = R || 1; FLD[j + 6] = k == null ? 1 : k; FLC++; }
    /* ===== pillars (a column of lightning from the sky) ===== 0 x 1 y 2 t 3 life 4 w (tiles) 5 seed 6 k 7 top (tiles) */
    const NP = 12, PF = 8, PD = new Float32Array(NP * PF); let PC = 0;
    function pillar(x, y, w, o) { o = o || 0; if (PC >= NP) { PD.copyWithin(0, PF, PC * PF); PC--; } const j = PC * PF; PD[j] = x; PD[j + 1] = y; PD[j + 2] = 0; PD[j + 3] = o.life || 0.6; PD[j + 4] = w; PD[j + 5] = rnd() * 40; PD[j + 6] = o.k == null ? 1 : o.k; PD[j + 7] = o.top || 12; PC++; }
    /* ===== sparks ===== 0 x 1 y 2 z 3 vx 4 vy 5 vz 6 t 7 life 8 s 9 kind (0 spark streak, 1 ember glint, 2 pearl feather, 3 bead to a point, 4 golden fragment) 10 r */
    const NS = 300, SF = 11, SD = new Float32Array(NS * SF); let SC = 0;
    const scap = () => (lowFx() ? 110 : NS);
    function spk(kind, x, y, z, vx, vy, vz, life, s) { if (SC >= scap() || !(x === x && y === y)) return; const j = SC * SF; SD[j] = x; SD[j + 1] = y; SD[j + 2] = z; SD[j + 3] = vx; SD[j + 4] = vy; SD[j + 5] = vz; SD[j + 6] = 0; SD[j + 7] = life; SD[j + 8] = s; SD[j + 9] = kind; SD[j + 10] = rnd(); SC++; }
    function skill(i) { SC--; if (i !== SC) SD.copyWithin(i * SF, SC * SF, SC * SF + SF); }
    function sparks(x, y, z, n, sp, up, s, kind) { n = Math.round(n * LQ()); for (let i = 0; i < n; i++) { const an = rnd() * TAU, v = sp * (0.25 + 0.75 * rnd()); spk(kind || 0, x, y, z, cos(an) * v, sin(an) * v * 0.8, up * (0.3 + 0.9 * rnd()), 0.25 + 0.4 * rnd(), (s || 1) * (0.6 + 0.6 * rnd())); } }
    function feathers(x, y, z, n, R, s) { n = Math.round(n * LQ()); for (let i = 0; i < n; i++) { const an = rnd() * TAU, d = R * sqrt(rnd()); spk(2, x + cos(an) * d, y + sin(an) * d * 0.8, z + rnd() * R * 0.8, cos(an) * 0.8, sin(an) * 0.6, 0.6 + rnd() * 1.4, 1.2 + rnd() * 1.1, (s || 1) * (0.7 + 0.6 * rnd())); } }
    function frags(x, y, z, n, R, s) { n = Math.round(n * LQ()); for (let i = 0; i < n; i++) { const an = rnd() * TAU, d = R * sqrt(rnd()); spk(4, x + cos(an) * d, y + sin(an) * d * 0.8, z + rnd() * R, cos(an) * (0.5 + rnd()), sin(an) * 0.5, 1 + rnd() * 2.2, 0.8 + rnd() * 0.9, (s || 1) * (0.6 + 0.8 * rnd())); } }
    function bead(x, y, z, tx, ty, tz, tt, s) { spk(3, x, y, z, (tx - x) / tt, (ty - y) / tt, (tz - z) / tt, tt, s || 1); }

    /* ===== the flash limiter: at most one screen flash a third of a second, never brighter than cap; none with reduced motion ===== */
    let flashT = 0;
    function flash(a, col, cap) { if (rmo()) return; if (flashT > 0) return; flashT = 0.33; try { H.X.flash(min(a, cap == null ? 0.22 : cap), col || '#FFF4C8'); } catch (e) {} }

    /* ===== aging ===== */
    function update(dt) {
      if (flashT > 0) flashT -= dt;
      for (let i = BC - 1; i >= 0; i--) { const j = i * BF; BD[j + 6] += dt; if (BD[j + 6] >= BD[j + 7]) { bkill(i); continue; }
        if (BRA[i]) { if (resolve(BRA[i], RA)) { BD[j] = RA.x; BD[j + 1] = RA.y; BD[j + 2] = RA.z; } else BRA[i] = null; }
        if (BRB[i]) { if (resolve(BRB[i], RA)) { BD[j + 3] = RA.x; BD[j + 4] = RA.y; BD[j + 5] = RA.z; } else BRB[i] = null; } }
      for (let i = RC - 1; i >= 0; i--) { const j = i * RF; RD[j + 3] += dt; if (RD[j + 3] >= RD[j + 4]) { RC--; if (i !== RC) RD.copyWithin(j, RC * RF, RC * RF + RF); } }
      for (let i = FC - 1; i >= 0; i--) { const j = i * FF; FD[j + 2] += dt; if (FD[j + 2] >= FD[j + 3]) { FC--; if (i !== FC) FD.copyWithin(j, FC * FF, FC * FF + FF); } }
      for (let i = LC - 1; i >= 0; i--) { const j = i * LF; LD[j + 4] += dt; LD[j] += LD[j + 11] * dt; LD[j + 1] += LD[j + 12] * dt; if (LD[j + 4] >= LD[j + 5]) { LC--; if (i !== LC) LD.copyWithin(j, LC * LF, LC * LF + LF); } }
      for (let i = FLC - 1; i >= 0; i--) { const j = i * LFF; FLD[j + 3] += dt; if (FLD[j + 3] >= FLD[j + 4]) { FLC--; if (i !== FLC) FLD.copyWithin(j, FLC * LFF, FLC * LFF + LFF); } }
      for (let i = PC - 1; i >= 0; i--) { const j = i * PF; PD[j + 2] += dt; if (PD[j + 2] >= PD[j + 3]) { PC--; if (i !== PC) PD.copyWithin(j, PC * PF, PC * PF + PF); } }
      const dr = exp(-2.2 * dt);
      for (let i = SC - 1; i >= 0; i--) { const j = i * SF, k = SD[j + 9]; SD[j + 6] += dt; if (SD[j + 6] >= SD[j + 7]) { skill(i); continue; }
        if (k === 3) { SD[j] += SD[j + 3] * dt; SD[j + 1] += SD[j + 4] * dt; SD[j + 2] += SD[j + 5] * dt; continue; }
        if (k === 2) { SD[j + 3] *= dr; SD[j + 4] *= dr; SD[j + 5] = SD[j + 5] * dr + 0.35 * dt; SD[j] += (SD[j + 3] + sin(SD[j + 6] * 3 + SD[j + 10] * 9) * 0.4) * dt; SD[j + 1] += SD[j + 4] * dt; SD[j + 2] += SD[j + 5] * dt; continue; }
        if (k === 4) SD[j + 5] -= 5 * dt; else SD[j + 5] -= 9 * dt;
        SD[j + 3] *= dr; SD[j + 4] *= dr; SD[j] += SD[j + 3] * dt; SD[j + 1] += SD[j + 4] * dt; SD[j + 2] += SD[j + 5] * dt; if (SD[j + 2] < 0) { SD[j + 2] = 0; SD[j + 5] *= -0.3; SD[j + 3] *= 0.5; SD[j + 4] *= 0.5; } }
    }
    function clear() { for (let i = 0; i < NB; i++) { BRA[i] = null; BRB[i] = null; } BC = RC = FC = LC = FLC = PC = SC = 0; flashT = 0; }
    const count = () => BC + RC + FC + LC + FLC + PC + SC;
    const PO = { BD, BF, BC: 0, BRA, BRB, RD, RF, RC: 0, FD, FF, FC: 0, LD, LF, LC: 0, FLD, LFF, FLC: 0, PD, PF, PC: 0, SD, SF, SC: 0 }, pools = () => { PO.BC = BC; PO.RC = RC; PO.FC = FC; PO.LC = LC; PO.FLC = FLC; PO.PC = PC; PO.SC = SC; return PO; };   // v721 HD: what is in them now, for 31m4

    /* ===== the painter's pictures (Q an open FGFX batch; screen px) ===== */
    const P = {
      /* a bolt between two screen points: w its core width (px), br forks (0..8), sty 0 a strike, 1 a thin chain arc, 2 a colossal discharge, 3 a filament (fine, fast) */
      bolt(Q, x0, y0, x1, y1, w, a, seed, br, sty) { const dx = x1 - x0, dy = y1 - y0, L = hypot(dx, dy); if (L < 2 || !(a > 0.01)) return; const hw = max(w * 5, L * (sty === 1 ? 0.18 : 0.24), 4), asp = min(30, max(1, L / hw)), wr = min(0.99, max(0.01, w / hw)), ux = dx / L, uy = dy / L;
        Q.quad(K.BOLT, x0 + dx / 2, y0 + dy / 2, dx / 2, dy / 2, -uy * hw, ux * hw, COL.gold, a, seed % 997, floor(asp) + wr, min(8, br | 0) + (sty || 0) / 10); },
      /* an electrical shockwave on the floor (R px; pg its progress 0..1) or a spherical shell in the air (sphere) */
      wave(Q, x, y, R, pg, k, seed, sphere, sy) { if (R > 2 && k > 0.01 && pg < 1) Q.quad(K.WAVE, x, y, R, 0, 0, R * (sphere ? 1 : (sy || FSY)), COL.gold, min(1, k), pg, seed || 0, sphere ? 1 : 0); },
      fract(Q, x, y, R, gr, fade, seed, sy) { if (R > 3 && fade > 0.01) Q.quad(K.FRACT, x, y, R, 0, 0, R * (sy || FSY), COL.gold, min(1, fade), gr, seed || 0, 0); },
      /* a crescent blade of lightning: (x, y) its centre, R px its radius, ang the screen angle of its head, span (rad), th its thickness (0..0.4), dir +1 sweeps clockwise */
      blade(Q, x, y, R, ang, span, th, a, seed, dir, sy) { if (R < 3 || !(a > 0.01)) return; const c = cos(ang), s = sin(ang), d = dir < 0 ? -1 : 1, yy = sy || 0.75; Q.quad(K.BLADE, x, y, c * R, s * R * yy, -s * R * d, c * R * d * yy, COL.gold, min(1, a), span, seed || 0, th); },
      clouds(Q, x, y, W, Hh, dark, flash, swirl, seed) { if (dark > 0.01) Q.quad(K.CLOUD, x, y, W, 0, 0, Hh, '#FFD86A', min(1, dark), flash, swirl, seed || 0); },
      plasma(Q, x, y, r, en, seed, comp) { if (r > 1 && en > 0.01) { Q.quad(K.PLASMA, x, y, r * 1.35, 0, 0, r * 1.35, COL.gold, min(1, en), seed || 0, comp || 0, 0); } },
      field(Q, x, y, R, str, seed, build, sy) { if (R > 3 && str > 0.01) Q.quad(K.FIELD, x, y, R, 0, 0, R * (sy || FSY), COL.gold, min(1, str), seed || 0, build || 0); },
      /* a metallic crown ring (laid over, solid gold): R px, tilt (0 seen edge-on .. 1 face-on), turn (rad), nodes lit 0..1 + 10 x the node count, thick 0..1 */
      cring(Q, x, y, R, tilt, turn, lit, nodes, a, th) { if (R > 2 && a > 0.01) Q.quad(K.RING, x, y, R, 0, 0, R * max(0.08, tilt), COL.gold, min(1, a), turn, min(0.99, lit) + 10 * (nodes | 0), th == null ? 0.5 : th); },
      pillar(Q, x, yb, yt, w, a, seed, pg) { if (w > 1 && a > 0.01) Q.quad(K.PILLAR, x, (yb + yt) / 2, w, 0, 0, (yb - yt) / 2, COL.gold, min(1, a), seed || 0, pg || 0, 0); },
      /* a spectral electrical ellipsoid (a part of a celestial beast or the lion formation): half-axes along (ux, uy) and (vx, vy) */
      spec(Q, x, y, ux, uy, vx, vy, a, seed, hot) { if (a > 0.01) Q.quad(K.SPEC, x, y, ux, uy, vx, vy, COL.gold, min(1, a), seed || 0, hot || 0, 0); },
      aura(Q, x, y, rx, ry, a, seed, k) { if (rx > 2 && a > 0.01) Q.quad(K.AURA, x, y, rx, 0, 0, ry, COL.gold, min(1, a), seed || 0, k || 0, 0); },
    };

    /* ===== drawing the pools ===== */
    const fl = (t, life) => (t < 0.03 ? t / 0.03 : 1) * (1 - sstep(life * 0.55, life, t));
    function boltGPU(Q, i, Tz) { const j = i * BF, t = BD[j + 6], life = BD[j + 7], grow = BD[j + 14]; let x0 = sx(BD[j]), y0 = sy(BD[j + 1]) - BD[j + 2] * Tz, x1 = sx(BD[j + 3]), y1 = sy(BD[j + 4]) - BD[j + 5] * Tz;
      if (grow > 0) { const p = eout(t / grow); x1 = lerp(x0, x1, p); y1 = lerp(y0, y1, p); }
      const a = fl(t, life) * BD[j + 12], sty = BD[j + 11] | 0, w = max(1.2, BD[j + 8] * Tz), seed = BD[j + 9] + floor(t * BD[j + 13]) * 17.3;
      P.bolt(Q, x0, y0, x1, y1, w, a, seed, BD[j + 10], sty);
      if (sty !== 3) { const k = sty === 2 ? 2.2 : sty === 1 ? 0.6 : 1; Q.glow(x1, y1, Tz * 0.5 * k, COL.gold, 0.5 * a); Q.glow(x1, y1, Tz * 0.2 * k, '#FFFFFF', 0.7 * a); if (BD[j + 15] < 0.5 && BD[j + 2] < 0.6) Q.glow(x0, y0, Tz * 0.25 * k, COL.pale, 0.4 * a); } }
    function drawGround(Q) { const Tz = T();
      for (let i = 0; i < RC; i++) { const j = i * RF, u = RD[j + 3] / RD[j + 4], st = RD[j + 7]; if (st === 1) continue; const X0 = sx(RD[j]), Y0 = sy(RD[j + 1]), R = RD[j + 5] * Tz; P.wave(Q, X0, Y0, R, u, RD[j + 6], RD[j + 8], false); Q.glow(X0, Y0, R * 0.6 * eout(u), COL.gold, 0.18 * (1 - u) * RD[j + 6], FSY); }
      for (let i = 0; i < FC; i++) { const j = i * FF, t = FD[j + 2], life = FD[j + 3], X0 = sx(FD[j]), Y0 = sy(FD[j + 1]), R = FD[j + 4] * Tz; P.fract(Q, X0, Y0, R, eout(t / FD[j + 7]), FD[j + 6] * (1 - sstep(life * 0.45, life, t)), FD[j + 5]); }
      for (let i = 0; i < BC; i++) if (BD[i * BF + 15] > 0.5) boltGPU(Q, i, Tz);
      for (let i = 0; i < SC; i++) { const j = i * SF; if (SD[j + 9] !== 2 && SD[j + 9] !== 4) continue; const z = SD[j + 2]; if (z > 2.5) continue; Q.sshadow(sx(SD[j]), sy(SD[j + 1]), Tz * 0.05 * SD[j + 8] + 0.5, Tz * 0.02 * SD[j + 8] + 0.3, 0.12 * cl(1 - z / 2.5), '#1A1206'); } }
    function drawAir(Q) { const Tz = T(), lo = lowFx();
      for (let i = 0; i < PC; i++) { const j = i * PF, t = PD[j + 2], life = PD[j + 3], u = t / life, X0 = sx(PD[j]), Y0 = sy(PD[j + 1]), w = PD[j + 4] * Tz, k = PD[j + 6], a = (t < 0.05 ? t / 0.05 : 1) * (1 - sstep(0.4, 1, u)) * k;
        P.pillar(Q, X0, Y0, Y0 - PD[j + 7] * Tz, w * (1 + 0.3 * u), a, PD[j + 5], u); Q.glow(X0, Y0, w * 2.2, COL.gold, 0.4 * a, FSY); }
      for (let i = 0; i < RC; i++) { const j = i * RF, u = RD[j + 3] / RD[j + 4], st = RD[j + 7]; if (st === 0) continue; const X0 = sx(RD[j]), Y0 = sy(RD[j + 1]) - RD[j + 2] * Tz, R = RD[j + 5] * Tz; P.wave(Q, X0, Y0 - R * 0.25 * eout(u), R * 0.9, u, RD[j + 6] * 0.5, RD[j + 8] + 7, true); }
      for (let i = 0; i < LC; i++) { const j = i * LF, t = LD[j + 4], life = LD[j + 5], u = t / life, [X0, Y0] = W2S(LD[j], LD[j + 1], LD[j + 2]), R = LD[j + 6] * Tz * (0.75 + 0.35 * eout(u)), ang = atan2(sin(LD[j + 3]) * 0.75, cos(LD[j + 3])), dir = LD[j + 9];
        const sweep = eout(cl(u * 2.2)), span = LD[j + 7] * (0.25 + 0.75 * sweep), head = ang + dir * (span * 0.5), a = (1 - sstep(0.45, 1, u)) * LD[j + 13];
        P.blade(Q, X0, Y0, R, head, span, LD[j + 8] * (1 - 0.4 * u), a, LD[j + 10], dir);
        if (!lo && u < 0.4) { const hx = X0 + cos(head) * R * 0.8, hy = Y0 + sin(head) * R * 0.8 * 0.75; Q.glow(hx, hy, Tz * 0.4, '#FFFFFF', 0.6 * (1 - u / 0.4)); } }
      for (let i = 0; i < BC; i++) if (BD[i * BF + 15] < 0.5) boltGPU(Q, i, Tz);
      for (let i = 0; i < FLC; i++) { const j = i * LFF, u = FLD[j + 3] / FLD[j + 4], [X0, Y0] = W2S(FLD[j], FLD[j + 1], FLD[j + 2]), R = FLD[j + 5] * Tz, k = FLD[j + 6], e = 1 - eout(u);
        Q.glow(X0, Y0, R * (0.6 + 0.6 * u), COL.gold, 0.45 * e * k); Q.glow(X0, Y0, R * 0.35, '#FFFFFF', 0.65 * e * k); if (!lo) Q.star(X0, Y0, R * (0.9 + 0.5 * u) * e, 0.8 * e * k, '#FFF6D8'); }
      for (let i = 0; i < SC; i++) { const j = i * SF, k = SD[j + 9], u = SD[j + 6] / SD[j + 7], s = SD[j + 8], X0 = sx(SD[j]), Y0 = sy(SD[j + 1]) - SD[j + 2] * Tz;
        if (k === 0 || k === 3) { const b = k ? 0.05 : 0.035, X1 = sx(SD[j] - SD[j + 3] * b), Y1 = sy(SD[j + 1] - SD[j + 4] * b) - (SD[j + 2] - SD[j + 5] * b) * Tz, a = k ? sstep(0, 0.2, u) : 1 - u * u;
          Q.rbeam(X1, Y1, X0, Y0, Tz * 0.035 * s + 0.6, COL.gold, 0.9 * a, 0.05, 1); Q.glow(X0, Y0, Tz * 0.07 * s + 1, '#FFFFFF', 0.85 * a); }
        else if (k === 1) Q.star(X0, Y0, Tz * 0.16 * s * (0.6 + 0.4 * sin(SD[j + 6] * 30 + SD[j + 10] * 40)), 0.8 * (1 - u), '#FFE9A0');
        else if (k === 2) { const a = sstep(0, 0.12, u) * (1 - sstep(0.7, 1, u)), an = SD[j + 6] * 2.2 + SD[j + 10] * 9, L = Tz * 0.2 * s; Q.rbeam(X0 - cos(an) * L, Y0 - sin(an) * L * 0.5, X0 + cos(an) * L, Y0 + sin(an) * L * 0.5, Tz * 0.05 * s + 0.6, '#F7F2E6', 0.75 * a, 1, 0.4); Q.glow(X0, Y0, L * 0.6, COL.pale, 0.25 * a); }
        else if (k === 4) { const a = 1 - sstep(0.6, 1, u); Q.glow(X0, Y0, Tz * 0.09 * s + 1, COL.gold, 0.8 * a); Q.star(X0, Y0, Tz * 0.12 * s, 0.6 * a, '#FFFFFF'); } } }

    /* ===== the 2D fallback (no painter): the same pools as plain canvas strokes ===== */
    const JX = new Float32Array(16), JY = new Float32Array(16);
    function jag(x0, y0, x1, y1, n, amp, seed) { let s = (seed * 9301 + 49297) % 233280; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; const dx = x1 - x0, dy = y1 - y0, L = hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      for (let i = 0; i <= n; i++) { const u = i / n, e = sin(PI * u), o = (r() - 0.5) * 2 * amp * L * e; JX[i] = x0 + dx * u + nx * o; JY[i] = y0 + dy * u + ny * o; } }
    function strokeJag(c, n, w, col, a) { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(JX[0], JY[0]); for (let i = 1; i <= n; i++) c.lineTo(JX[i], JY[i]); c.stroke(); }
    function bolt2D(c, x0, y0, x1, y1, w, a, seed, br) { const n = 9; jag(x0, y0, x1, y1, n, 0.12, seed); strokeJag(c, n, w * 4, 'rgba(255,190,40,1)', 0.18 * a); strokeJag(c, n, w * 1.8, '#FFD447', 0.6 * a); strokeJag(c, n, max(1, w * 0.7), '#FFFFFF', 0.95 * a);
      const nb = min(3, br | 0); for (let b = 0; b < nb; b++) { const k = 2 + ((seed * (b + 3)) | 0) % 5, bx = JX[k], by = JY[k], an = atan2(y1 - y0, x1 - x0) + ((b % 2) ? 0.7 : -0.7), L = hypot(x1 - x0, y1 - y0) * 0.25; jag(bx, by, bx + cos(an) * L, by + sin(an) * L, 4, 0.2, seed + b * 7); strokeJag(c, 4, w, '#FFD447', 0.5 * a); strokeJag(c, 4, max(0.8, w * 0.4), '#FFFFFF', 0.7 * a); } }
    function draw2D(c, layer) { const Tz = T(); c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
      if (layer === 0) { for (let i = 0; i < RC; i++) { const j = i * RF, u = RD[j + 3] / RD[j + 4]; if (RD[j + 7] === 1) continue; const R = RD[j + 5] * Tz * eout(u); c.globalAlpha = 0.7 * (1 - u) * RD[j + 6]; c.strokeStyle = '#FFD447'; c.lineWidth = max(1, Tz * 0.12 * (1 - u)); c.beginPath(); c.ellipse(sx(RD[j]), sy(RD[j + 1]), R, R * FSY, 0, 0, TAU); c.stroke(); c.globalAlpha *= 0.8; c.strokeStyle = '#FFFFFF'; c.lineWidth = max(1, Tz * 0.04); c.stroke(); }
        for (let i = 0; i < FC; i++) { const j = i * FF, t = FD[j + 2], a = FD[j + 6] * (1 - sstep(FD[j + 3] * 0.45, FD[j + 3], t)), R = FD[j + 4] * Tz * eout(t / FD[j + 7]), X0 = sx(FD[j]), Y0 = sy(FD[j + 1]); for (let b = 0; b < 6; b++) { const an = FD[j + 5] + b * TAU / 6; jag(X0, Y0, X0 + cos(an) * R, Y0 + sin(an) * R * FSY, 5, 0.15, FD[j + 5] + b); strokeJag(c, 5, max(1, Tz * 0.06), '#FFD447', 0.6 * a); strokeJag(c, 5, 1, '#FFFFFF', 0.8 * a); } } }
      else { for (let i = 0; i < PC; i++) { const j = i * PF, t = PD[j + 2], u = t / PD[j + 3], a = (1 - u) * PD[j + 6], X0 = sx(PD[j]), Y0 = sy(PD[j + 1]), w = PD[j + 4] * Tz; c.globalAlpha = 0.5 * a; c.fillStyle = '#FFD447'; c.fillRect(X0 - w, Y0 - PD[j + 7] * Tz, w * 2, PD[j + 7] * Tz); c.globalAlpha = 0.8 * a; c.fillStyle = '#FFFFFF'; c.fillRect(X0 - w * 0.3, Y0 - PD[j + 7] * Tz, w * 0.6, PD[j + 7] * Tz); }
        for (let i = 0; i < RC; i++) { const j = i * RF, u = RD[j + 3] / RD[j + 4]; if (RD[j + 7] === 0) continue; const R = RD[j + 5] * Tz * 0.9 * eout(u); c.globalAlpha = 0.5 * (1 - u) * RD[j + 6]; c.strokeStyle = '#FFE58A'; c.lineWidth = max(1, Tz * 0.08); c.beginPath(); c.arc(sx(RD[j]), sy(RD[j + 1]) - RD[j + 2] * Tz - R * 0.25, R, 0, TAU); c.stroke(); }
        for (let i = 0; i < LC; i++) { const j = i * LF, u = LD[j + 4] / LD[j + 5], [X0, Y0] = W2S(LD[j], LD[j + 1], LD[j + 2]), R = LD[j + 6] * Tz, ang = LD[j + 3], dir = LD[j + 9], span = LD[j + 7] * eout(cl(u * 2.2)), a = 1 - sstep(0.45, 1, u);
          c.save(); c.translate(X0, Y0); c.scale(1, 0.75); c.globalAlpha = 0.5 * a; c.strokeStyle = '#FFD447'; c.lineWidth = Tz * 0.3; c.beginPath(); c.arc(0, 0, R * 0.8, ang - dir * span * 0.5, ang + dir * span * 0.5, dir < 0); c.stroke(); c.globalAlpha = 0.95 * a; c.strokeStyle = '#FFFFFF'; c.lineWidth = max(1, Tz * 0.08); c.stroke(); c.restore(); }
        for (let i = 0; i < BC; i++) { const j = i * BF, t = BD[j + 6], grow = BD[j + 14]; let x0 = sx(BD[j]), y0 = sy(BD[j + 1]) - BD[j + 2] * Tz, x1 = sx(BD[j + 3]), y1 = sy(BD[j + 4]) - BD[j + 5] * Tz; if (grow > 0) { const p = eout(t / grow); x1 = lerp(x0, x1, p); y1 = lerp(y0, y1, p); }
          bolt2D(c, x0, y0, x1, y1, max(1.2, BD[j + 8] * Tz), fl(t, BD[j + 7]) * BD[j + 12], BD[j + 9] + floor(t * BD[j + 13]) * 17.3, BD[j + 10]); }
        for (let i = 0; i < FLC; i++) { const j = i * LFF, u = FLD[j + 3] / FLD[j + 4], [X0, Y0] = W2S(FLD[j], FLD[j + 1], FLD[j + 2]), R = FLD[j + 5] * Tz; c.globalAlpha = 0.7 * (1 - u) * FLD[j + 6]; blitSized(c, glowSprite('#FFD447'), X0 - R, Y0 - R, R * 2, R * 2); }
        for (let i = 0; i < SC; i++) { const j = i * SF, u = SD[j + 6] / SD[j + 7], X0 = sx(SD[j]), Y0 = sy(SD[j + 1]) - SD[j + 2] * Tz, s = Tz * 0.08 * SD[j + 8] + 1; c.globalAlpha = 0.8 * (1 - u); c.fillStyle = SD[j + 9] === 2 ? '#F7F2E6' : '#FFE58A'; c.fillRect(X0 - s / 2, Y0 - s / 2, s, s); } }
      c.restore(); }
    return { bolt, chain, strike, ring, fract, blade, flare, pillar, sparks, feathers, frags, bead, flash, update, clear, count, pools, drawGround, drawAir, draw2D, P, COL, K, resolve, W2S, rnd,
      get bolts() { return BC; }, get sparksN() { return SC; }, get rings() { return RC; }, get maxBranches() { let m = 0; for (let i = 0; i < BC; i++) m = max(m, BD[i * BF + 10]); return m; }, NB, NS, bolt2D };
  }
  return { create, COL, K };
})();
if (typeof self !== 'undefined') self.MICH_FX = MICH_FX;
