/* ---------- (BH) Bahamut's effects on the GPU: the effect engine (BAHA_FX.create(H), made by 20gd BAHA_MOVES, shared with 20ge) ----------
   Pictures only: nothing here deals damage or decides a hit. The moves (20gd / 20ge) resolve their blows on the fight's own clock and tell
   this engine what happened; it draws from the same numbers, and from his real joints (H.anW: the model's anchors, picture-plane world units).
   Everything recurring lives in fixed pools of typed arrays (ribbon samples, the tail's swept samples, events, particles) that are aged
   every frame and never allocate while a fight plays; a full pool replaces its oldest entry.
     Scarlet Cross   each blade's cutting edge (bladeRoot .. bladeTip) is recorded as it swings; the crescent it looses carries on as an edge
                     travelling the floor. The GPU forms the ribbon as ONE triangle strip between successive samples of that edge (kind 1380:
                     a white-hot leading line, a scarlet body, a wake fraying into nothing); the X's two strokes stay a moment at the target
                     and fade from their ends (1381); a short fan of gold sparks leaves the crossing along the second cut (1382).
     Aether Bind     the ribbons are the model's own eight tendrils (posed through S.tendrils); here: the pulse that runs down each as it
                     straightens, the loops contracting round each captive (1383), the snap's flash, the ring where they were gathered.
     Eclipse Sweep   the tail's anchors (tail0..11) are recorded through the turn and carried out to the hit radius along the front's own
                     angle: a strip along that swept path with a thin gold pressure front at its newest edge (1384); the floor lit under the
                     passing edge (1385: a true circle, where the hits are); a narrow trailing skirt of grit and pebbles (1390 / 1391, pooled);
                     the flick's sparks at the tail's tip.
     Starfall        a thread of gold from each wing tip lights its sigil; six sigils overhead, engraved rings turning in alternating
                     directions (1386: instanced quads, one batch); the marked circles on the floor (1387); the targeting line sharpening
                     into a descending lance (1388); a compact white impact (1389), fragments, a brief light on what stands near (the game's
                     own light); the last with a broader corona.
   Final Judgement's volumes are M3 below: a small set of resident 3D meshes (a sphere, a column, tori) built once and drawn many times with
   their own transforms through the GL mesh system (20k5uz GLM: its depth buffer, materials 2520..2524, vertex displacement and scrolling
   noise in its shaders); 20ge places them. Without the painter (no WebGL, a software rasteriser) every effect has a plain 2D picture.
   Fewer effects (lowFx) thins the particles and the decorative extras; reduced motion removes flashes and shakes (the moves ask). */
const BAHA_FX = (() => {
  const { sin, cos, hypot, max, min, abs, floor, PI, sqrt, atan2, exp, pow } = Math, TAU = PI * 2;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u, sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - pow(1 - cl(u), 3);
  const K = { RIB: 1380, XM: 1381, FAN: 1382, LOOP: 1383, FRONT: 1384, LIT: 1385, SIG: 1386, MARK: 1387, LANCE: 1388, IMP: 1389, GRIT: 1390, PEB: 1391, ORB: 1392, RING: 1393, BEAM: 1394, BURST: 1395, SHOCK: 1396, COLL: 1397, FRAG: 1398, BLOOM: 1399 };
  const MAT = { fire: 2520, column: 2520.2, cap: 2521, ring: 2522, cond: 2522.2, dust: 2524 };

  /* ===== vertices straight into the painter's batch (its format: x y u v kind r g b a q0 q1 q2), for the strips and the two solid kinds ===== */
  function room(Q, solid, nv) { const ka = solid ? 'smk' : 'lit', n = solid ? Q.ns : Q.nl; let A = Q[ka]; if ((n + nv) * 12 > A.length) { let L = A.length; while (L < (n + nv) * 12) L *= 2; const q = new Float32Array(L); q.set(A); A = q; Q[ka] = q; } return A; }
  function vtx(Q, A, o, x, y, u, v, kind, r, g, b, a, q0, q1, q2) { A[o] = Q.X(x, y); A[o + 1] = Q.Y(x, y); A[o + 2] = u; A[o + 3] = v; A[o + 4] = kind; A[o + 5] = r; A[o + 6] = g; A[o + 7] = b; A[o + 8] = a > 1 ? 1 : a; A[o + 9] = q0; A[o + 10] = q1; A[o + 11] = q2; return o + 12; }
  const QV = [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]];
  /* a solid quad (grit, pebbles: laid over): centre, half axes, colour 0..1 */
  function solidQuad(Q, kind, x, y, ux, uy, vx, vy, r, g, b, a, q0, q1, q2) { if (!(a > 0.004)) return; const A = room(Q, true, 6); let o = Q.ns * 12; for (let j = 0; j < 6; j++) { const su = QV[j][0], sv = QV[j][1]; o = vtx(Q, A, o, x + ux * su + vx * sv, y + uy * su + vy * sv, su, sv, kind, r, g, b, a, q0 || 0, q1 || 0, q2 || 0); } Q.ns += 6; }

  function create(H) {
    const T = H.T, sx = H.sx, sy = H.sy, lowFx = H.lowFx, rmo = H.rmo, g = H.g, X = H.X, COL = H.COL, CFG = H.CFG;
    const LQ = () => (lowFx() ? 0.5 : 1);
    let RS = 1 + ((Math.random() * 2147483640) | 0); const rnd = () => (RS = RS * 16807 % 2147483647) / 2147483647;   // (the pictures' own dice)
    const AW = { x: 0, y: 0, z: 0 }, AW2 = { x: 0, y: 0, z: 0 };

    /* ===== ribbons: per crescent slot, a ring of edge samples (ax ay bx by born), newest first when drawn ===== */
    const NR = 6, NS = 16, RLIFE = 0.26, RB = []; for (let i = 0; i < NR; i++) RB.push({ on: 0, cr: null, a: null, n: 0, h: 0, S: new Float32Array(NS * 5), end: -1, seed: 0, idx: 0, born: 0, t: 0 });
    /* the blades' own trails while they swing (before a crescent leaves): two per Bahamut, kept on the engine (one Bahamut at a time holds them) */
    const BT = [{ n: 0, h: 0, S: new Float32Array(NS * 5) }, { n: 0, h: 0, S: new Float32Array(NS * 5) }]; let clock = 0, bladeA = null;
    function push(R, ax, ay, bx, by) { const j = R.h * 5; R.S[j] = ax; R.S[j + 1] = ay; R.S[j + 2] = bx; R.S[j + 3] = by; R.S[j + 4] = clock; R.h = (R.h + 1) % NS; if (R.n < NS) R.n++; }
    function cut(a) { bladeA = a; BT[0].n = 0; BT[1].n = 0; }
    /* a crescent leaves: its ribbon begins with what its blade just drew in the air */
    function loose(cr, a) { const R = RB[cr.slot % NR], B = BT[cr.idx ? 1 : 0]; R.on = 1; R.cr = cr; R.a = a; R.n = 0; R.h = 0; R.end = -1; R.seed = rnd() * 40; R.idx = cr.idx; R.born = clock; R.cast = cr.cast;
      /* it leaves the REAL blade: the blade's edge of this frame (bladeRoot .. bladeTip of the drawn body) is where the ribbon's edge begins, and over
         its first tiles of flight that edge opens into the crescent's own (edgeOf). One continuous edge: no facet between a swing and a crescent. */
      void B; R.bl = 0; if (H.anW(a, cr.idx ? 'bladeRootR' : 'bladeRootL', AW) && H.anW(a, cr.idx ? 'bladeTipR' : 'bladeTipL', AW2)) { edgeOf0(cr, E4); const d0 = hypot(AW.x - E4[0], AW.y - E4[1]) + hypot(AW2.x - E4[2], AW2.y - E4[3]), d1 = hypot(AW2.x - E4[0], AW2.y - E4[1]) + hypot(AW.x - E4[2], AW.y - E4[3]);
        if (d0 <= d1) { R.b0 = AW.x; R.b1 = AW.y; R.b2 = AW2.x; R.b3 = AW2.y; } else { R.b0 = AW2.x; R.b1 = AW2.y; R.b2 = AW.x; R.b3 = AW.y; } R.bl = 1; } }
    /* the crescent's edge in picture-plane units: its two ends on the floor line it travels, lifted from the blade's height down to the target's */
    function edgeOf0(cr, out) { const cxp = cr.ox + cr.ux * cr.s, cyp = cr.oy + cr.uy * cr.s, z = lerp(CFG.hover.zAtk * 0.75, 0.5, cl(cr.s / 2.6)); out[0] = cxp - cr.ex * cr.half; out[1] = cyp - cr.ey * cr.half - z; out[2] = cxp + cr.ex * cr.half; out[3] = cyp + cr.ey * cr.half - z; }
    function edgeOf(cr, a, out, R) { edgeOf0(cr, out); if (R && R.bl) { const f = sstep(0, 2.4, cr.s), g = 1 - f; out[0] = out[0] * f + R.b0 * g; out[1] = out[1] * f + R.b1 * g; out[2] = out[2] * f + R.b2 * g; out[3] = out[3] * f + R.b3 * g; } }
    const E4 = [0, 0, 0, 0];

    /* ===== the tail's swept samples (Eclipse Sweep): a ring of 13 points a sample (tail0..11, then the hit radius on the front's own angle) ===== */
    const TN = 13, TS = 28, TLIFE = 0.2, TB = { n: 0, h: 0, P: new Float32Array(TS * TN * 2), born: new Float32Array(TS), on: 0, seed: 0, a: null, cx: 0, cy: 0, R: 0, th: 0, dir: 1, swept: 0, lit: 0 };
    const TNAME = []; for (let i = 0; i < 12; i++) TNAME.push('tail' + i);
    const EDG = new Float32Array(TN * 2), EDP = new Float32Array(TN * 2);
    function front(a, A, x, y, th0, th1, R) { const B = TB; if (B.a !== a || B.cast !== A.id) { B.n = 0; B.h = 0; B.a = a; B.cast = A.id; B.seed = rnd() * 40; B.swept = 0; } B.on = 1; B.cx = x; B.cy = y; B.R = R; B.th = th1; B.dir = A.dir; B.swept = abs(th1 - (A.th0 || th1)); B.lit = 1;
      /* this frame's edge (the 12 tail anchors and the hit radius); between the last edge and this one, edges are put in by turning each point round
         the centre (its radius and angle eased), so a long frame still leaves an arc and not a facet */
      for (let i = 0; i < 12; i++) { H.anW(a, TNAME[i], AW); EDG[i * 2] = AW.x; EDG[i * 2 + 1] = AW.y; } EDG[24] = x + cos(th1) * R; EDG[25] = y + sin(th1) * R;
      const prev = B.n ? ((B.h - 1 + TS) % TS) : -1, dA = abs(th1 - th0), sub = prev >= 0 ? max(1, min(6, Math.ceil(dA / 0.1))) : 1, pb = prev >= 0 ? B.born[prev] : clock, po = prev * TN * 2;
      if (sub > 1) for (let i = 0; i < TN; i++) EDP[i * 2] = B.P[po + i * 2], EDP[i * 2 + 1] = B.P[po + i * 2 + 1];
      for (let q = 1; q <= sub; q++) { const f = q / sub, o = B.h * TN * 2;
        for (let i = 0; i < TN; i++) { if (sub === 1) { B.P[o + i * 2] = EDG[i * 2]; B.P[o + i * 2 + 1] = EDG[i * 2 + 1]; continue; }
          const ax = EDP[i * 2] - x, ay = EDP[i * 2 + 1] - y, bx = EDG[i * 2] - x, by = EDG[i * 2 + 1] - y, ra = hypot(ax, ay), rb = hypot(bx, by); let d = Math.atan2(by, bx) - Math.atan2(ay, ax); while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI;
          const an = Math.atan2(ay, ax) + d * f, rr = ra + (rb - ra) * f; B.P[o + i * 2] = x + cos(an) * rr; B.P[o + i * 2 + 1] = y + sin(an) * rr; }
        B.born[B.h] = pb + (clock - pb) * f; B.h = (B.h + 1) % TS; if (B.n < TS) B.n++; }
      // the skirt: grit and pebbles lifted along the edge that just passed, thrown outward and a little along the turn
      const dth = abs(th1 - th0), n = Math.round(dth * 5 * LQ() + rnd() * 0.7); for (let k = 0; k < n; k++) { const an = lerp(th0, th1, rnd()), rr = R * (0.35 + 0.65 * sqrt(rnd())), px = x + cos(an) * rr, py = y + sin(an) * rr, tx = -sin(an) * A.dir, ty = cos(an) * A.dir, v = 1.2 + rnd() * 2.2;
        if (rnd() < 0.6) part(1, px, py, 0.05, cos(an) * v * 0.6 + tx * 0.8, sin(an) * v * 0.6 + ty * 0.8, 0.4 + rnd() * 0.5, 0.45 + rnd() * 0.3, 0.26 + rnd() * 0.24); else part(2, px, py, 0.05, cos(an) * v + tx * 1.4, sin(an) * v + ty * 1.4, 1.6 + rnd() * 2.2, 0.5 + rnd() * 0.35, 0.05 + rnd() * 0.05); } }
    function flick(a) { if (!H.anW(a, 'tailTip', AW)) return; ev(4, AW.x, AW.y, 0.35, 0.55, 0, 0, 0); for (let i = 0; i < 10 * LQ(); i++) { const an = rnd() * TAU, v = 2 + rnd() * 4; part(0, AW.x, AW.y, 0, cos(an) * v, sin(an) * v * 0.6, 0, 0.2 + rnd() * 0.2, 0.8 + rnd() * 0.6); } }
    function sweepHit(x, y, nx, ny) { for (let i = 0; i < 6 * LQ(); i++) { const v = 2 + rnd() * 4; part(0, x, y - 0.4, 0, nx * v + (rnd() - 0.5) * 2, ny * v * 0.7 + (rnd() - 0.5) * 2, 0, 0.18 + rnd() * 0.16, 0.8 + rnd() * 0.5); } ev(4, x, y - 0.4, 0.22, 0.45, 0, 0, 0); }

    /* ===== events (pooled): 0 kind 1 x 2 y 3 t 4 life 5 r 6..9 a b c d 10 seed =====
       kinds: 0 the X's strokes (a, b: the first edge's direction; c, d: the second's) 1 the gold spark fan (a, b its direction) 2 a captive's snap 3 the Bind's ring on the floor
       4 a gold flash 5 a lance's impact (a its index, b 1 the last) 6 the arrival's star-light 7 a soft scarlet flash 8 a white flash 9 a gold ring on the floor */
    const NE = 48, EF = 11, ED = new Float32Array(NE * EF); let EC = 0;
    function ev(kind, x, y, life, r, a, b, c, d) { if (!(x === x && y === y)) return; if (EC >= NE) { ED.copyWithin(0, EF, EC * EF); EC--; } const j = EC * EF; ED[j] = kind; ED[j + 1] = x; ED[j + 2] = y; ED[j + 3] = 0; ED[j + 4] = life; ED[j + 5] = r; ED[j + 6] = a || 0; ED[j + 7] = b || 0; ED[j + 8] = c || 0; ED[j + 9] = d || 0; ED[j + 10] = rnd() * 40; EC++; }
    function xflash(x, y, ux, uy, ex2, ey2) { // (x, y on the floor; the strokes hang at the target's height: the two edges' own directions, the sparks along the second cut's travel)
      const px = -uy, py = ux, c = cos(CFG.cross.ang), s = sin(CFG.cross.ang), e1x = px * c + ux * s, e1y = py * c + uy * s; ev(0, x, y - 0.5, 0.42, CFG.cross.half * 1.15, e1x, e1y, ex2, ey2); ev(1, x, y - 0.5, 0.3, 1.5, ux, uy); ev(8, x, y - 0.5, 0.16, 0.6);
      for (let i = 0; i < 8 * LQ(); i++) { const sp = 0.7 * (rnd() - 0.5), v = 4 + rnd() * 5, cx2 = ux * cos(sp) - uy * sin(sp), cy2 = ux * sin(sp) + uy * cos(sp); part(0, x, y - 0.5, 0, cx2 * v, cy2 * v, 0, 0.16 + rnd() * 0.2, 0.9 + rnd() * 0.6); } }
    function wrapped(a, i, e) { ev(7, e.x, e.y - e.z, 0.2, 0.5); }
    function snap(x, y, r) { ev(2, x, y - r * 0.8, 0.3, r + 0.55); for (let i = 0; i < 6 * LQ(); i++) { const an = rnd() * TAU, v = 1.5 + rnd() * 3; part(4, x, y - r * 0.8, 0, cos(an) * v, sin(an) * v * 0.7, 0, 0.25 + rnd() * 0.2, 0.7 + rnd() * 0.5); } }
    function bindPulse(x, y) { ev(3, x, y, 0.5, 2.3); }
    function marks() {}
    /* where Starfall's sigil i hangs: over its own wing tip of the drawn body (0L 0R 1L 1R 2L 2R), a little outward; without a body, above the target */
    const SG = { x: 0, y: 0 }, WNM = ['wingTip0L', 'wingTip0R', 'wingTip1L', 'wingTip1R', 'wingTip2L', 'wingTip2R'];
    function sigAt(a, i, cx, cy, out) { if (H.anW(a, WNM[i], AW)) { out.x = AW.x + (AW.x - a.x) * (i < 4 ? 0.08 : 0.3); out.y = AW.y - (i < 2 ? 0.8 : i < 4 ? 0.95 : 1.3); } else { const an = i * TAU / 6 + 0.52; out.x = cx + cos(an) * 2.0; out.y = cy + sin(an) * 1.0 - CFG.star.zSig; } return out; }
    function impact(x, y, R, i, last, n) { ev(5, x, y, last ? 0.5 : 0.34, R * (last ? 2.0 : 1.15), i, last ? 1 : 0); try { if (X.light) X.light(x, y, last ? 4.4 : 3, last ? 0.4 : 0.22); } catch (e) {}   // (a brief light on the armour and floor about it: the game's own light)
      const k = (last ? 14 : 7) * LQ(); for (let q = 0; q < k; q++) { const an = rnd() * TAU, v = 2 + rnd() * (last ? 6 : 4); if (q % 3 === 2) part(2, x, y, 0.05, cos(an) * v * 0.7, sin(an) * v * 0.7, 2 + rnd() * 2.5, 0.45 + rnd() * 0.3, 0.045 + rnd() * 0.04); else part(3, x, y, 0.1, cos(an) * v, sin(an) * v, 1.5 + rnd() * 3, 0.3 + rnd() * 0.3, 0.6 + rnd() * 0.7); } void n; }
    function arrive(a, stage) { if (stage === 0) { if (H.anW(a, 'star', AW)) { ev(6, AW.x, AW.y, 0.9, 1.6); } } else { ev(9, a.x, a.y, 0.7, 4.2); ev(7, a.x, a.y - CFG.hover.z, 0.4, 2.4); } }

    /* ===== particles: 0 x 1 y (floor) 2 z 3 vx 4 vy 5 vz 6 t 7 life 8 size 9 kind 10 seed =====
       kinds: 0 a gold spark streak 1 a puff of grit (solid) 2 a pebble (solid) 3 a fragment of light 4 a scarlet mote 5 an ember rising (the ultimate's fallout) */
    const NP = 280, PF = 11, PD = new Float32Array(NP * PF); let PC = 0;
    const pcap = () => (lowFx() ? 110 : NP);
    function part(kind, x, y, z, vx, vy, vz, life, s) { if (PC >= pcap() || !(x === x && y === y)) return; const j = PC * PF; PD[j] = x; PD[j + 1] = y; PD[j + 2] = z; PD[j + 3] = vx; PD[j + 4] = vy; PD[j + 5] = vz; PD[j + 6] = 0; PD[j + 7] = life; PD[j + 8] = s; PD[j + 9] = kind; PD[j + 10] = rnd() * 40; PC++; }

    /* ===== aging: the fight's own time (it pauses, slows and stops with the game) ===== */
    let flashT = 0;
    function flash(a, col, cap) { if (rmo() || flashT > 0) return; flashT = 0.4; try { X.flash(min(a, cap == null ? 0.25 : cap), col || '#FFE9E0'); } catch (e) {} }   // (the flash limiter: one a while, never bright, none with reduced motion)
    function update(dt) { if (!(dt > 0)) return; clock += dt; if (flashT > 0) flashT -= dt;
      // the blades' edges while they swing toward the cut (the ribbon's beginning), then each crescent's edge as it travels
      const a = bladeA; if (a && a.bhS && a.bh && a.bh.act && a.bh.act.kind === 'cross') { for (let q = 0; q < 2; q++) { const ph = q ? a.bhS.slashR : a.bhS.slashL; if (ph > 0.14 && ph <= 0.5) { H.anW(a, q ? 'bladeRootR' : 'bladeRootL', AW); H.anW(a, q ? 'bladeTipR' : 'bladeTipL', AW2); push(BT[q], AW.x, AW.y, AW2.x, AW2.y); } } } else bladeA = null;
      for (const R of RB) { if (!R.on) continue; const cr = R.cr; if (cr && cr.on && cr.cast === R.cast && cr.idx === R.idx) { edgeOf(cr, R.a, E4, R);
          const w = cl((clock - R.born) / 0.07); if (w < 1 && R.n) { const j = ((R.h - 1 + NS) % NS) * 5; E4[0] = lerp(R.S[j], E4[0], w); E4[1] = lerp(R.S[j + 1], E4[1], w); E4[2] = lerp(R.S[j + 2], E4[2], w); E4[3] = lerp(R.S[j + 3], E4[3], w); }   // (the first instants: the edge leaves the blade itself)
          push(R, E4[0], E4[1], E4[2], E4[3]); }
        else { if (R.end < 0) R.end = clock; R.cr = null; if (clock - R.end > RLIFE) { R.on = 0; R.a = null; } } }
      if (TB.on) { TB.lit = max(0, TB.lit - dt * 3.5); let live = 0; for (let k = 0; k < TB.n; k++) { const j = (TB.h - 1 - k + TS * 2) % TS; if (clock - TB.born[j] < TLIFE) live++; } if (!live && TB.lit <= 0) { TB.on = 0; TB.n = 0; TB.a = null; } }
      for (let i = EC - 1; i >= 0; i--) { const j = i * EF; ED[j + 3] += dt; if (ED[j + 3] >= ED[j + 4]) { EC--; if (i !== EC) ED.copyWithin(j, EC * EF, EC * EF + EF); } }
      const dr = exp(-2.4 * dt);
      for (let i = PC - 1; i >= 0; i--) { const j = i * PF, k = PD[j + 9]; PD[j + 6] += dt; if (PD[j + 6] >= PD[j + 7]) { PC--; if (i !== PC) PD.copyWithin(j, PC * PF, PC * PF + PF); continue; }
        if (k === 1) { PD[j + 3] *= dr; PD[j + 4] *= dr; PD[j + 5] *= dr; } else if (k === 5) { PD[j + 3] *= dr; PD[j + 4] *= dr; PD[j + 5] += 0.6 * dt; } else if (k === 2 || k === 3) PD[j + 5] -= 9.5 * dt; else { PD[j + 3] *= dr; PD[j + 4] *= dr; }
        PD[j] += PD[j + 3] * dt; PD[j + 1] += PD[j + 4] * dt; PD[j + 2] += PD[j + 5] * dt; if (PD[j + 2] < 0 && (k === 2 || k === 3)) { PD[j + 2] = 0; PD[j + 5] *= -0.32; PD[j + 3] *= 0.5; PD[j + 4] *= 0.5; } }
      if (M3) M3.age(dt); }
    function clear() { for (const R of RB) { R.on = 0; R.cr = null; R.a = null; R.n = 0; } BT[0].n = BT[1].n = 0; bladeA = null; TB.on = 0; TB.n = 0; TB.a = null; EC = 0; PC = 0; flashT = 0; }
    const count = () => { let n = EC + PC + (TB.on ? 1 : 0); for (const R of RB) if (R.on) n++; return n; };

    /* ===== the strips ===== */
    /* a crescent's ribbon: ONE triangle strip through its edge samples, newest (the leading edge) to oldest */
    function ribbon(Q, R) { let m = 0; const end = R.end >= 0 ? cl((clock - R.end) / RLIFE) : 0; for (let k = 0; k < R.n; k++) { const j = ((R.h - 1 - k + NS * 2) % NS) * 5; if (clock - R.S[j + 4] < RLIFE) m++; else break; } if (m < 2) return;
      const A = room(Q, false, (m - 1) * 6); let o = Q.nl * 12; const bow = R.idx ? -1 : -0.85;   /* (both crescents bow forward: the tips trail the centre; the second a little deeper) */
      for (let k = 0; k < m - 1; k++) { const j0 = ((R.h - 1 - k + NS * 2) % NS) * 5, j1 = ((R.h - 2 - k + NS * 2) % NS) * 5, u0 = (clock - R.S[j0 + 4]) / RLIFE, u1 = (clock - R.S[j1 + 4]) / RLIFE;
        const ax0 = sx(R.S[j0]), ay0 = sy(R.S[j0 + 1]), bx0 = sx(R.S[j0 + 2]), by0 = sy(R.S[j0 + 3]), ax1 = sx(R.S[j1]), ay1 = sy(R.S[j1 + 1]), bx1 = sx(R.S[j1 + 2]), by1 = sy(R.S[j1 + 3]);
        const a0 = min(1, (m - 1 - k) / 2), a1 = min(1, (m - 2 - k) / 2);   // (the strip thins to nothing over its last two samples: its tail has no cut end, however young it is)
        o = vtx(Q, A, o, ax0, ay0, u0, -1, K.RIB, 1, 1, 1, a0, end, R.seed, bow); o = vtx(Q, A, o, bx0, by0, u0, 1, K.RIB, 1, 1, 1, a0, end, R.seed, bow); o = vtx(Q, A, o, ax1, ay1, u1, -1, K.RIB, 1, 1, 1, a1, end, R.seed, bow);
        o = vtx(Q, A, o, ax1, ay1, u1, -1, K.RIB, 1, 1, 1, a1, end, R.seed, bow); o = vtx(Q, A, o, bx0, by0, u0, 1, K.RIB, 1, 1, 1, a0, end, R.seed, bow); o = vtx(Q, A, o, bx1, by1, u1, 1, K.RIB, 1, 1, 1, a1, end, R.seed, bow); }
      Q.nl += (m - 1) * 6; }
    /* the pressure front: a strip over the tail's swept path (12 anchors and the hit radius, a sample a frame), its newest edge the thin gold line */
    function frontStrip(Q) { const B = TB; let m = 0; for (let k = 0; k < B.n; k++) { const j = (B.h - 1 - k + TS * 2) % TS; if (clock - B.born[j] < TLIFE) m++; else break; } if (m < 2) return;
      const nv = (m - 1) * (TN - 1) * 6, A = room(Q, false, nv); let o = Q.nl * 12; const st = 0.55 + 0.45 * B.lit;
      for (let k = 0; k < m - 1; k++) { const s0 = (B.h - 1 - k + TS * 2) % TS, s1 = (B.h - 2 - k + TS * 2) % TS, u0 = (clock - B.born[s0]) / TLIFE, u1 = (clock - B.born[s1]) / TLIFE, p0 = s0 * TN * 2, p1 = s1 * TN * 2;
        for (let i = 0; i < TN - 1; i++) { const v0 = i / (TN - 1) * 2 - 1, v1 = (i + 1) / (TN - 1) * 2 - 1, x00 = sx(B.P[p0 + i * 2]), y00 = sy(B.P[p0 + i * 2 + 1]), x01 = sx(B.P[p0 + i * 2 + 2]), y01 = sy(B.P[p0 + i * 2 + 3]), x10 = sx(B.P[p1 + i * 2]), y10 = sy(B.P[p1 + i * 2 + 1]), x11 = sx(B.P[p1 + i * 2 + 2]), y11 = sy(B.P[p1 + i * 2 + 3]);
          o = vtx(Q, A, o, x00, y00, u0, v0, K.FRONT, 1, 1, 1, 1, st, B.seed, 0); o = vtx(Q, A, o, x01, y01, u0, v1, K.FRONT, 1, 1, 1, 1, st, B.seed, 0); o = vtx(Q, A, o, x10, y10, u1, v0, K.FRONT, 1, 1, 1, 1, st, B.seed, 0);
          o = vtx(Q, A, o, x10, y10, u1, v0, K.FRONT, 1, 1, 1, 1, st, B.seed, 0); o = vtx(Q, A, o, x01, y01, u0, v1, K.FRONT, 1, 1, 1, 1, st, B.seed, 0); o = vtx(Q, A, o, x11, y11, u1, v1, K.FRONT, 1, 1, 1, 1, st, B.seed, 0); } }
      Q.nl += nv; }

    /* ===== the painter's pictures (Q an open FGFX batch; screen px) ===== */
    const P = {
      orb(Q, x, y, r, ch, t, seed, a) { if (r > 1 && a > 0.01) { Q.quad(K.ORB, x, y, r, 0, 0, r, COL.scarlet, min(1, a), ch, seed || 0, t); Q.glow(x, y, r * 1.5, COL.scarlet, 0.3 * a * (0.4 + ch)); } },
      /* a gold ring across the beam at (x, y): its plane faces along (ux, uy) (unit, the beam's screen direction), squashed by sq; half -1 behind the beam, 1 before it */
      ring(Q, x, y, R, ux, uy, sq, flare, dis, half, a) { if (R > 2 && a > 0.01) Q.quad(K.RING, x, y, -uy * R, ux * R, ux * R * sq, uy * R * sq, COL.gold, min(1, a), flare, dis, half); },
      beam(Q, x0, y0, x1, y1, w, t, k, seed, a) { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L = hypot(dx, dy); if (L < 2 || !(a > 0.01)) return; Q.quad(K.BEAM, x0 + dx, y0 + dy, dx, dy, -dy / L * w, dx / L * w, COL.scarlet, min(1, a), t, seed || 0, k); },
      burst(Q, x, y, r, p, seed, a) { if (r > 2 && a > 0.01) Q.quad(K.BURST, x, y, r, 0, 0, r, COL.hot, min(1, a), p, seed || 0, 0); },
      shock(Q, x, y, rx, ry, p, th, seed, a) { if (rx > 2 && a > 0.01) Q.quad(K.SHOCK, x, y, rx, 0, 0, ry, COL.scarlet, min(1, a), p, seed || 0, th); },
      coll(Q, x, y, r, p, seed, a) { if (r > 1 && a > 0.01) Q.quad(K.COLL, x, y, r, 0, 0, r, COL.scarlet, min(1, a), p, seed || 0, 0); },
      bloom(Q, x, y, rx, ry, heat, seed, t, a) { if (rx > 2 && a > 0.01) Q.quad(K.BLOOM, x, y, rx, 0, 0, ry, COL.scarlet, min(1, a), heat, seed || 0, t || 0); },
      sigil(Q, x, y, rx, ry, turn, open, flare, a) { if (rx > 1 && a > 0.01) Q.quad(K.SIG, x, y, rx, 0, 0, ry, COL.gold, min(1, a), turn, cl(open), flare); },
      mark(Q, x, y, R, p, seed, last, a) { if (R > 1 && a > 0.01) Q.quad(K.MARK, x, y, R, 0, 0, R, COL.gold, min(1, a), cl(p), seed || 0, last ? 1 : 0); },
      lance(Q, x0, y0, x1, y1, w, ph, last, a) { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L = hypot(dx, dy); if (L < 2 || !(a > 0.01)) return; Q.quad(K.LANCE, x0 + dx, y0 + dy, dx, dy, -dy / L * w, dx / L * w, COL.gold, min(1, a), ph, 0, last ? 1 : 0); },
    };

    /* ===== drawing ===== */
    function drawGround(Q, L, CR) { const Tz = T();
      // the floor lit under the sweep's passing edge (a true circle: where its hits are)
      if (TB.on && TB.lit > 0.01) { const B = TB; Q.quad(K.LIT, sx(B.cx), sy(B.cy), B.R * Tz, 0, 0, B.R * Tz, COL.gold, min(1, 0.9 * B.lit), B.th, min(1.1, B.swept), B.dir); }
      for (const a of L) { const ab = a.bh, A = ab && ab.act; if (!A) continue;
        if (A.kind === 'star' && A.marked) { const C = CFG.star, P8 = ab.sp8; for (let i = 0; i < 6; i++) { const ti = C.first + i * C.gap; if (A.t > ti + 0.05) continue; P.mark(Q, sx(P8[i * 2]), sy(P8[i * 2 + 1]), C.R * Tz, (A.t - C.mark) / (ti - C.mark), i * 3.1, i === 5, 0.85); } }
        if (A.kind === 'bind' && A.n) { const C = CFG.bind, k = sstep(C.fan, C.wrap, A.t) * (1 - sstep(C.snap, C.snap + 0.3, A.t)); if (k > 0.02) { Q.ring(sx(A.cx), sy(A.cy), Tz * (1.6 - 0.9 * sstep(C.wrap, C.snap, A.t)), COL.scarlet, 0.5 * k, Tz * 0.05); Q.glow(sx(A.cx), sy(A.cy), Tz * 1.2, COL.scarlet, 0.16 * k); } } }
      for (let i = 0; i < EC; i++) { const j = i * EF, kd = ED[j], u = ED[j + 3] / ED[j + 4], x = sx(ED[j + 1]), y = sy(ED[j + 2]), R = ED[j + 5] * Tz;
        if (kd === 3) { Q.ring(x, y, R * (0.3 + 0.7 * eout(u)), COL.scarlet, 0.8 * (1 - u), Tz * 0.07); Q.glow(x, y, R * 0.7, COL.scarlet, 0.3 * (1 - u)); }
        else if (kd === 9) { Q.ring(x, y, R * eout(u), COL.gold, 0.7 * (1 - u), Tz * 0.08); Q.glow(x, y, R * 0.5, COL.pale, 0.2 * (1 - u)); }
        else if (kd === 5) { Q.glow(x, y, R * 1.7, COL.gold, 0.4 * (1 - u) * (1 - u)); } }
      // grit and pebbles lie on the floor layer (laid over, under the bodies)
      for (let i = 0; i < PC; i++) { const j = i * PF, kd = PD[j + 9]; if (kd !== 1 && kd !== 2) continue; const u = PD[j + 6] / PD[j + 7], x = sx(PD[j]), y = sy(PD[j + 1]) - PD[j + 2] * Tz, s = PD[j + 8] * Tz;
        if (kd === 1) solidQuad(Q, K.GRIT, x, y, s * (1 + u), 0, 0, s * (0.7 + 0.6 * u), 0.5, 0.42, 0.36, 0.9, u, PD[j + 10], 0.6); else solidQuad(Q, K.PEB, x, y, s, 0, 0, s, 1, 1, 1, 1 - sstep(0.7, 1, u), PD[j + 6] * 9 + PD[j + 10], PD[j + 10], 0); } }
    function drawAir(Q, L, CR) { const Tz = T(), lo = lowFx();
      if (TB.on) frontStrip(Q);
      for (const R of RB) if (R.on) ribbon(Q, R);
      for (const a of L) { const ab = a.bh, A = ab && ab.act, al = (a.alpha == null ? 1 : a.alpha); if (!ab) continue;
        // Aether Bind: the pulse down each tendril as it straightens, the loops contracting round each captive
        if (A && A.kind === 'bind') { const C = CFG.bind, reel = sstep(C.wrap, C.snap, A.t), fl = sstep(C.snap - 0.04, C.snap, A.t) * (1 - sstep(C.snap, C.snap + 0.25, A.t));
          for (let i = 0; i < 8; i++) { const e = ab.td[i]; if (!e.on || !e.m) continue; const tx = sx(e.x), ty = sy(e.y - e.z);
            if (e.pulse > 0.01 && e.pulse < 0.99 && H.anW(a, 'tendrilRoot' + i, AW)) { const px = lerp(sx(AW.x), tx, e.pulse), py = lerp(sy(AW.y), ty, e.pulse); Q.glow(px, py, Tz * 0.22, COL.hot, 0.9 * al); Q.glow(px, py, Tz * 0.5, COL.scarlet, 0.5 * al); }
            if (e.wrap > 0.05 && !(lo && e.spare)) { const r0 = ((e.m.r || 0.4) + 0.45 + 0.1 * (i % 3)) * Tz; Q.quad(K.LOOP, tx, ty, r0, 0, 0, r0 * (0.5 + 0.12 * (i % 2)), COL.scarlet, min(1, e.wrap) * al, reel, i * 1.7, fl); } } }
        // Starfall: a thread from each wing tip to its sigil, the sigils overhead, the line that sharpens into the lance
        if (A && A.kind === 'star') { const C = CFG.star, P8 = ab.sp8, cx = A.marked ? A.cx : A.tx, cy = A.marked ? A.cy : A.ty, WN = ['wingTip0L', 'wingTip0R', 'wingTip1L', 'wingTip1R', 'wingTip2L', 'wingTip2R'];
          for (let i = 0; i < 6; i++) { const tp = C.open + i * C.openGap, ti = C.first + i * C.gap, op = cl((A.t - tp - 0.16) / 0.22), gone = sstep(ti + 0.12, ti + 0.4, A.t); if (op <= 0 || gone >= 1) continue;
            sigAt(a, i, cx, cy, SG); const X0 = sx(SG.x), Y0 = sy(SG.y), fl = sstep(ti - C.fall - 0.05, ti, A.t) * (1 - sstep(ti, ti + 0.25, A.t)), rr = Tz * (0.74 + 0.1 * (i === 5 ? 1 : 0));
            if (A.t < tp + 0.5 && H.anW(a, WN[i], AW)) Q.rbeam(sx(AW.x), sy(AW.y), X0, Y0, Tz * 0.035, COL.gold, 0.7 * op * (1 - sstep(tp + 0.3, tp + 0.5, A.t)) * al, 1, 0.3);
            P.sigil(Q, X0, Y0, rr, rr * 0.5, A.t * (1.5 + 0.2 * i) * (i % 2 ? 1 : -1), op, fl, (1 - gone));
            if (A.marked && A.t < ti + 0.02) { const gx = sx(P8[i * 2]), gy = sy(P8[i * 2 + 1]), ph = A.t < ti - C.fall ? cl((A.t - C.mark) / max(0.05, ti - C.fall - C.mark)) : 1 + cl((A.t - (ti - C.fall)) / C.fall); P.lance(Q, X0, Y0, gx, gy, Tz * 0.42, ph, i === 5, 1); } } }
        // the blades' light through a cut
        if (A && A.kind === 'cross' && !lo) for (let q = 0; q < 2; q++) { const ph = q ? a.bhS.slashR : a.bhS.slashL; if (ph > 0.2 && ph < 0.8 && H.anW(a, q ? 'bladeTipR' : 'bladeTipL', AW)) Q.glow(sx(AW.x), sy(AW.y), Tz * 0.45, COL.hot, 0.6 * sin(PI * ph) * al); } }
      for (let i = 0; i < EC; i++) { const j = i * EF, kd = ED[j], u = ED[j + 3] / ED[j + 4], x = sx(ED[j + 1]), y = sy(ED[j + 2]), R = ED[j + 5] * Tz, sd = ED[j + 10];
        if (kd === 0) { for (let q = 0; q < 2; q++) { const ex2 = ED[j + 6 + q * 2], ey2 = ED[j + 7 + q * 2]; Q.quad(K.XM, x, y, ex2 * R, ey2 * R, -ey2 * R * 0.28, ex2 * R * 0.28, COL.scarlet, 1, u, sd + q, 0); } Q.glow(x, y, Tz * 0.7 * (1 - u), COL.hot, 0.9 * (1 - u) * (1 - u)); }
        else if (kd === 1) { const ux = ED[j + 6], uy = ED[j + 7]; Q.quad(K.FAN, x, y, ux * R, uy * R, -uy * R, ux * R, COL.gold, 1, u, sd, 0); }
        else if (kd === 2) { Q.glow(x, y, R * (0.5 + 0.5 * u), COL.hot, 0.8 * (1 - u) * (1 - u)); Q.ring(x, y, R * (1.1 - 0.5 * eout(u)), COL.scarlet, 0.9 * (1 - u), Tz * 0.06, 0.6); }
        else if (kd === 4) { Q.glow(x, y, R * (0.6 + 0.6 * u), COL.gold, 0.6 * (1 - u)); Q.glow(x, y, R * 0.3, '#FFFFFF', 0.7 * (1 - u)); if (!lo) Q.star(x, y, R * (1 - u), 0.7 * (1 - u), COL.pale); }
        else if (kd === 5) { Q.quad(K.IMP, x, y, R, 0, 0, R * 0.8, COL.gold, 1, u, sd, ED[j + 7]); }
        else if (kd === 6) { Q.glow(x, y, R * (0.4 + 0.8 * u), COL.star, 0.8 * (1 - u)); Q.star(x, y, R * (0.5 + u), 0.9 * (1 - u), '#EAF4FF'); }
        else if (kd === 7) { Q.glow(x, y, R * (0.6 + 0.6 * u), COL.scarlet, 0.6 * (1 - u)); }
        else if (kd === 8) { Q.glow(x, y, R * (0.5 + u), '#FFFFFF', 0.9 * (1 - u) * (1 - u)); Q.star(x, y, R * 1.6 * (1 - u * 0.5), 0.9 * (1 - u), '#FFFFFF'); } }
      for (let i = 0; i < PC; i++) { const j = i * PF, kd = PD[j + 9]; if (kd === 1 || kd === 2) continue; const u = PD[j + 6] / PD[j + 7], s = PD[j + 8], x = sx(PD[j]), y = sy(PD[j + 1]) - PD[j + 2] * Tz;
        if (kd === 0) { const b = 0.035, x1 = sx(PD[j] - PD[j + 3] * b), y1 = sy(PD[j + 1] - PD[j + 4] * b) - (PD[j + 2] - PD[j + 5] * b) * Tz; Q.rbeam(x1, y1, x, y, Tz * 0.03 * s + 0.6, COL.gold, 0.9 * (1 - u * u), 0.05, 1); Q.glow(x, y, Tz * 0.06 * s + 1, '#FFFFFF', 0.8 * (1 - u)); }
        else if (kd === 3) Q.quad(K.FRAG, x, y, Tz * 0.11 * s, 0, 0, Tz * 0.11 * s, COL.gold, 1 - sstep(0.6, 1, u), PD[j + 6] * 11 + PD[j + 10], 0, 0);
        else if (kd === 4) Q.glow(x, y, Tz * 0.09 * s + 1, COL.scarlet, 0.85 * (1 - u));
        else if (kd === 5) { Q.glow(x, y, Tz * 0.07 * s + 1, COL.ember, 0.8 * sstep(0, 0.1, u) * (1 - u)); } } }
    /* over his body: the wing tips' glints as a pulse arrives, the Star Core's small light */
    function drawBody(Q, a) { const S2 = a.bhS, Tz = T(), al = a.alpha == null ? 1 : a.alpha; if (!S2) return; const WN = ['wingTip0L', 'wingTip0R', 'wingTip1L', 'wingTip1R', 'wingTip2L', 'wingTip2R'];
      for (let i = 0; i < 6; i++) { const w = S2.wingPulse[i]; if (w > 0.6 && H.anW(a, WN[i], AW)) { const k = (w - 0.6) / 0.4; Q.glow(sx(AW.x), sy(AW.y), Tz * 0.3, COL.pale, 0.9 * k * al); Q.star(sx(AW.x), sy(AW.y), Tz * 0.4 * k, 0.8 * k * al, COL.pale); } } }

    /* ===== the 2D pictures (no painter): the same pools and states as plain canvas shapes ===== */
    function draw2D(c, layer, L, CR) { const Tz = T(); c.save(); c.lineCap = 'round';
      if (layer === 0) { c.globalCompositeOperation = 'lighter';
        if (TB.on && TB.lit > 0.01) { const B = TB; c.globalAlpha = 0.5 * B.lit; c.strokeStyle = COL.gold; c.lineWidth = max(1, Tz * 0.1); c.beginPath(); c.moveTo(sx(B.cx), sy(B.cy)); c.lineTo(sx(B.cx + cos(B.th) * B.R), sy(B.cy + sin(B.th) * B.R)); c.stroke(); c.globalAlpha = 0.3 * B.lit; c.beginPath(); c.arc(sx(B.cx), sy(B.cy), B.R * Tz, 0, TAU); c.stroke(); }
        for (const a of L) { const ab = a.bh, A = ab && ab.act; if (!A) continue; if (A.kind === 'star' && A.marked) { const C = CFG.star, P8 = ab.sp8; c.strokeStyle = COL.gold; c.lineWidth = 2; for (let i = 0; i < 6; i++) { if (A.t > C.first + i * C.gap + 0.05) continue; c.globalAlpha = 0.7; c.beginPath(); c.arc(sx(P8[i * 2]), sy(P8[i * 2 + 1]), C.R * Tz, 0, TAU); c.stroke(); } }
          if (A.kind === 'bind' && A.n && A.t < CFG.bind.snap + 0.3) { c.globalAlpha = 0.5; c.strokeStyle = COL.scarlet; c.lineWidth = 2; c.beginPath(); c.arc(sx(A.cx), sy(A.cy), Tz * 1.2, 0, TAU); c.stroke(); } }
        for (let i = 0; i < EC; i++) { const j = i * EF, kd = ED[j], u = ED[j + 3] / ED[j + 4]; if (kd !== 3 && kd !== 9) continue; c.globalAlpha = 0.7 * (1 - u); c.strokeStyle = kd === 3 ? COL.scarlet : COL.gold; c.lineWidth = max(1, Tz * 0.07); c.beginPath(); c.arc(sx(ED[j + 1]), sy(ED[j + 2]), ED[j + 5] * Tz * eout(u), 0, TAU); c.stroke(); }
        c.globalCompositeOperation = 'source-over'; for (let i = 0; i < PC; i++) { const j = i * PF, kd = PD[j + 9]; if (kd !== 1 && kd !== 2) continue; const u = PD[j + 6] / PD[j + 7], s = max(1, PD[j + 8] * Tz * (kd === 1 ? 0.6 : 1)); c.globalAlpha = (kd === 1 ? 0.35 : 0.9) * (1 - u); c.fillStyle = kd === 1 ? '#6A5A50' : '#3A302C'; c.fillRect(sx(PD[j]) - s, sy(PD[j + 1]) - PD[j + 2] * Tz - s, s * 2, s * 2); } }
      else { c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round';
        for (const R of RB) { if (!R.on || R.n < 2) continue; const j0 = ((R.h - 1 + NS) % NS) * 5, k = R.end >= 0 ? 1 - cl((clock - R.end) / RLIFE) : 1; c.globalAlpha = 0.5 * k; c.strokeStyle = COL.scarlet; c.lineWidth = max(2, Tz * 0.3); c.beginPath(); c.moveTo(sx(R.S[j0]), sy(R.S[j0 + 1])); c.lineTo(sx(R.S[j0 + 2]), sy(R.S[j0 + 3])); c.stroke(); c.globalAlpha = 0.95 * k; c.strokeStyle = '#FFFFFF'; c.lineWidth = max(1, Tz * 0.07); c.stroke(); }
        for (const a of L) { const ab = a.bh, A = ab && ab.act; if (!A) continue;
          if (A.kind === 'star') { const C = CFG.star, P8 = ab.sp8, cx = A.marked ? A.cx : A.tx, cy = A.marked ? A.cy : A.ty; for (let i = 0; i < 6; i++) { const tp = C.open + i * C.openGap, ti = C.first + i * C.gap; if (A.t < tp + 0.16 || A.t > ti + 0.3) continue; sigAt(a, i, cx, cy, SG); const X0 = sx(SG.x), Y0 = sy(SG.y);
              c.globalAlpha = 0.8; c.strokeStyle = COL.gold; c.lineWidth = 2; c.beginPath(); c.ellipse(X0, Y0, Tz * 0.74, Tz * 0.37, 0, 0, TAU); c.stroke(); if (A.marked && A.t < ti) { const f = cl((A.t - (ti - C.fall)) / C.fall); c.globalAlpha = 0.25 + 0.7 * f; c.lineWidth = 1 + 3 * f; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(lerp(X0, sx(P8[i * 2]), max(0.15, f)), lerp(Y0, sy(P8[i * 2 + 1]), max(0.15, f))); c.stroke(); } } }
          if (A.kind === 'bind') for (let i = 0; i < 8; i++) { const e = ab.td[i]; if (!e.on || !e.m || e.wrap < 0.05) continue; c.globalAlpha = 0.7 * e.wrap; c.strokeStyle = COL.scarlet; c.lineWidth = 2; c.beginPath(); c.ellipse(sx(e.x), sy(e.y - e.z), Tz * ((e.m.r || 0.4) + 0.4), Tz * ((e.m.r || 0.4) + 0.4) * 0.5, 0, 0, TAU); c.stroke(); } }
        for (let i = 0; i < EC; i++) { const j = i * EF, kd = ED[j], u = ED[j + 3] / ED[j + 4], x = sx(ED[j + 1]), y = sy(ED[j + 2]), R = ED[j + 5] * Tz; if (kd === 3 || kd === 9) continue;
          if (kd === 0) { c.strokeStyle = '#FFFFFF'; c.lineWidth = max(1.5, Tz * 0.09); c.globalAlpha = 1 - u; for (let q = 0; q < 2; q++) { const ex2 = ED[j + 6 + q * 2] * R * (1 - u), ey2 = ED[j + 7 + q * 2] * R * (1 - u); c.beginPath(); c.moveTo(x - ex2, y - ey2); c.lineTo(x + ex2, y + ey2); c.stroke(); } }
          else { c.globalAlpha = 0.6 * (1 - u); c.fillStyle = kd === 2 || kd === 7 ? COL.scarlet : kd === 6 ? COL.star : COL.gold; c.beginPath(); c.arc(x, y, max(1, R * (0.3 + 0.5 * u)), 0, TAU); c.fill(); } }
        for (let i = 0; i < PC; i++) { const j = i * PF, kd = PD[j + 9]; if (kd === 1 || kd === 2) continue; const u = PD[j + 6] / PD[j + 7], s = max(1, Tz * 0.05 * PD[j + 8]); c.globalAlpha = 0.85 * (1 - u); c.fillStyle = kd === 4 ? COL.scarlet : COL.gold; c.fillRect(sx(PD[j]) - s, sy(PD[j + 1]) - PD[j + 2] * Tz - s, s * 2, s * 2); } }
      c.restore(); }

    /* ================= M3: Final Judgement's volumes on the GL mesh system =================
       A small set of meshes built once (a unit sphere, a unit column, unit tori), kept resident on the GPU and drawn many times a frame, each
       with its own transform, heat, erosion, seed and displacement (the vertex shader pushes the surface along its normals; the fragment shader
       scrolls noise through it). One pass, the mesh system's own depth buffer (lobes hide what is behind them), laid on the game canvas where
       it stands. World here: x right, y toward the viewer, z up, in units of `unit` px, round the impact point; the view is the game's own
       oblique one (heights 0.93, depth 0.36). Items are pooled records; nothing is allocated while it plays. */
    const M3 = (() => {
      let MESH = null, failed = false; const ITEMS = [], POOL = []; let N = 0, tt = 0; const ST = { tris: 0, calls: 0, passes: 0, W: 0, H: 0, ms: 0 };
      const CP = 0.93, SPv = 0.36, PX = [1, 0, 0], PY = [0, SPv, -CP], PD = [0, CP * 0.3, SPv * 0.3] /* (depth kept inside the clip range out to the shock ring's 15 units) */, UP = [0, 0, 1], LK = [0.3, 0.45, 0.84], Sv = { px: PX, py: PY, pd: PD, cl: [0, 0, 0, 0], v: [0, CP, SPv], lk: LK, ls: LK, lr: [-0.5, -0.3, 0.6], up: UP, low: false, t: 0, keep: 2 };
      const ok = () => { try { return !failed && !H.noFx() && typeof GLM !== 'undefined' && GLM.ok(); } catch (e) { return false; } };
      function build() { if (MESH || failed) return MESH; try { const q = lowFx() ? 0.7 : 1;
          const mk = (f) => { const B = GLM.builder(q); f(B); return B.done(); };
          MESH = { fire: mk(B => B.ell([0, 0, 0], [1, 1, 1], MAT.fire, { seg: 28, rings: 18 })), cap: mk(B => B.ell([0, 0, 0], [1, 1, 1], MAT.cap, { seg: 30, rings: 20 })),
            column: mk(B => B.tube([0, 0, 0], [0, 0, 6], 1, 0.7, MAT.column, { seg: 24, rings: 12, cap0: false, cap1: false })) /* (six long to one across, open ends: drawn near its true proportions, so its normals stay true and its limb feathers; its foot is in the fireball, its head in the cap) */, ring: mk(B => B.torZ([0, 0, 0], 1, 0.02, MAT.ring, { seg: 56 })),
            cond: mk(B => B.torZ([0, 0, 0], 1, 0.035, MAT.cond, { seg: 48 })), dust: mk(B => B.torZ([0, 0, 0], 1, 0.16, MAT.dust, { seg: 44 })) }; } catch (e) { failed = true; MESH = null; try { console.warn('Bahamut M3: ' + (e && e.message)); } catch (e2) {} }
        return MESH; }
      function begin(t) { N = 0; ITEMS.length = 0; tt = t; }
      /* a mesh at (x, y, z), scaled (sx2, sy2, sz2), turned rot about z; a alpha, heat, glow2, seed, erosion; dsp its displacement amplitude (0 none), df its frequency */
      function add(mesh, x, y, z, sx2, sy2, sz2, rot, a, heat, glow2, seed, spill, dsp, df) { if (!(a > 0.004) || !MESH || !MESH[mesh]) return; const it = POOL[N] || (POOL[N] = { mesh: null, R0: [0, 0, 0], R1: [0, 0, 0], R2: [0, 0, 0], T: [0, 0, 0], alpha: 1, glow: 0, glow2: 0, fx: 0, spill: 0, kind: 0, wear: 0, dsp: null, D: [0, 0, 0], outline: false }); N++;
        const c = cos(rot || 0), s = sin(rot || 0); it.mesh = MESH[mesh]; it.R0[0] = c * sx2; it.R0[1] = s * sx2; it.R0[2] = 0; it.R1[0] = -s * sy2; it.R1[1] = c * sy2; it.R1[2] = 0; it.R2[0] = 0; it.R2[1] = 0; it.R2[2] = sz2; it.T[0] = x; it.T[1] = y; it.T[2] = z;
        it.alpha = a > 1 ? 1 : a; it.glow = heat || 0; it.glow2 = glow2 || 0; it.fx = seed || 0; it.spill = spill || 0; if (dsp > 0) { it.D[0] = dsp; it.D[1] = df || 3; it.D[2] = tt * 1.6 + (seed || 0); it.dsp = it.D; } else it.dsp = null; ITEMS.push(it); }
      /* draw the pass: (X0, Y0) the impact point on the canvas (the 2D path's coordinates), unit px a world unit, the box it may reach (world units left / right / up / down) */
      function flush(c, X0, Y0, unit, bl, br, bu, bd) { if (!N || !ok() || !build()) return false; const M = c.getTransform(), cv0 = c.canvas, k = Math.sqrt(abs(M.a * M.d - M.b * M.c)) || 1;
        // the pass's box on the canvas (device px), cut to the canvas, drawn at a reduced scale (a soft volume: it needs no more), never over 1.1 Mpx
        let x0 = M.a * (X0 - bl * unit) + M.e, x1 = M.a * (X0 + br * unit) + M.e, y0 = M.d * (Y0 - bu * unit) + M.f, y1 = M.d * (Y0 + bd * unit) + M.f; x0 = max(0, floor(x0)); y0 = max(0, floor(y0)); x1 = min(cv0.width, Math.ceil(x1)); y1 = min(cv0.height, Math.ceil(y1)); if (x1 - x0 < 8 || y1 - y0 < 8) return false;
        let sc = (lowFx() ? 0.4 : 0.6) * (GLM.soft ? 0.6 : 1); const area = (x1 - x0) * (y1 - y0) * sc * sc; if (area > 1.1e6) sc *= sqrt(1.1e6 / area); const W = max(8, Math.round((x1 - x0) * sc)), Hh = max(8, Math.round((y1 - y0) * sc));
        const ox = (M.a * X0 + M.e - x0) * sc, oy = (M.d * Y0 + M.f - y0) * sc, ku = unit * k * sc; Sv.cl[0] = 2 * ku / W; Sv.cl[1] = 2 * ox / W - 1; Sv.cl[2] = -2 * ku / Hh; Sv.cl[3] = 1 - 2 * oy / Hh; Sv.t = tt % 1000; Sv.low = lowFx();
        const t0 = typeof performance !== 'undefined' ? performance.now() : 0; let cvs = null; try { cvs = GLM.render(W, Hh, Sv, ITEMS); } catch (e) { failed = true; return false; } if (!cvs) return false;
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = true; c.drawImage(cvs, 0, 0, W, Hh, x0, y0, x1 - x0, y1 - y0); c.restore();
        try { const s2 = GLM.stats; ST.tris = s2.tris; ST.calls = s2.calls; } catch (e) {} ST.passes = 1; ST.W = W; ST.H = Hh; ST.ms = typeof performance !== 'undefined' ? performance.now() - t0 : 0; return true; }
      function release() { if (MESH && typeof GLM !== 'undefined') for (const k2 in MESH) try { GLM.free(MESH[k2]); } catch (e) {} }   // (the GPU buffers go; the arrays stay and upload again at the next summon)
      function warm() { if (!ok()) return false; build(); return !!MESH; }
      return { ok, build, begin, add, flush, release, warm, age() {}, stats: ST, get count() { return N; }, get meshes() { return MESH; } };
    })();

    return { cut, loose, xflash, wrapped, snap, bindPulse, front, flick, sweepHit, marks, impact, arrive, ev, part, flash, update, clear, count, drawGround, drawAir, drawBody, draw2D, P, K, M3, solidQuad, release: () => M3.release(), warm: () => M3.warm(), rnd,
      get events() { return EC; }, get parts() { return PC; }, get ribbons() { let n = 0; for (const R of RB) if (R.on) n++; return n; }, get tail() { return TB.on ? TB.n : 0; }, NP, NE };
  }
  return { create, K, MAT };
})();
if (typeof self !== 'undefined') self.BAHA_FX = BAHA_FX;
