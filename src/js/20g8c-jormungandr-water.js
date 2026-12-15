/* ---------- (v496 WS) JORM_WATER: the Water of Drowned World (Jörmungandr's ultimate) ----------
   A world-anchored liquid system the ultimate (20g8b, JORM_ULT) drives stage by stage through a small API (see api.md, section WS):
   - the sphere: an analytic sphere on one quad of the FGFX painter (kind 1150): perfectly round at every size (no mesh, no facets), its
     silhouette breathing a little; per pixel a surface normal from flowing 3D noise (large waves, small ripples, differential rotation:
     currents banding round it faster at the equator, a second tilted current), foam lace where the two currents meet, refraction into a
     fake interior (two to three samples along the refracted ray through a slowly turning vortex: dark ocean regions, circulating light),
     suspended bubbles in parallax layers, Fresnel reflection of a sky gradient, a key highlight, a cyan transmitted rim; under pressure it
     boils, foams and its core densifies to blue-white (still round, still liquid); at the rupture its skin tears open.
   - 4-8 major currents + up to 4 secondary ones (kind 1152): 3D water bands on precessing orbit planes (equatorial, diagonal, vertical),
     each a helical arc (never a closed ring) with varying radius, thickness and twist, dipping under the surface and out again; projected
     per frame into one continuous screen strip each, split where they pass behind the sphere (the far halves drawn before it, the near
     halves after it); per pixel: turbulent wavering edges, flow streaks racing along, a glossy highlight, white foam edges, breaking spray.
   - streams: in the gathering, water lifted off the battlefield floor curving in spirals up into the forming mass; from the wing turbines
     (screen points the ultimate feeds) bending into it.
   - droplets and foam flecks: one pooled particle system (typed array, no allocation), every droplet a quad of one draw call; the release
     adds procedural droplet fields (kind 1155: hundreds of droplets each in one quad).
   - the rupture and the ten-layer release (14): spherical water shockwave (1156), the central eruption (sheets of water flung out: 1157),
     floor waves and the arena-wide tsunami (1158), the currents breaking apart and flung outward (1152 broken), white foam (1153 / 1159),
     droplet fields + pooled droplets, underwater pressure ripples (1160), the towering column (1161), residual currents spiralling across
     the floor (1152 floor style); then the drainage (16): the pool recedes, waves shrink, currents slow, foam / droplets / caustics fade.
   Plain 2D fallback (no WebGL): gradients, strokes and dots. lowFx thins cosmetics (secondary currents, droplets, bubbles) only. Reduced
   motion: the bright core is dimmed (no flashes); this module never shakes the screen. */
const JORM_WATER = (() => {
  const { sin, cos, sqrt, abs, min, max, hypot, atan2, floor, exp, PI } = Math, TAU = PI * 2;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u, sst = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const eout = u => 1 - Math.pow(1 - cl(u), 3), bump = (t, a, b, c, d) => sst(a, b, t) * (1 - sst(c, d, t)), ex = (r, dt) => 1 - exp(-r * dt);
  const H1 = s => { const v = sin(s * 12.9898 + 78.233) * 43758.5453; return v - floor(v); };
  const SE = 0.55, CE = 0.835, FSY = 0.55;   // the camera's elevation (sin, cos): the floor's ellipses are FSY high, as 20g8b's
  const K = { SPH: 1150, RIB: 1152, FOAM: 1153, DROP: 1154, BURST: 1155, SHELL: 1156, LOBE: 1157, WAVE: 1158, POOL: 1159, RIPL: 1160, COL: 1161, SHAD: 1162 };
  const FG = () => (typeof NIDHOGG_MOVES !== 'undefined' && NIDHOGG_MOVES.FGFX) || null;
  const RMO = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const LOWG = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const NOW = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const STATS = { ms: 0, quads: 0, drops: 0, passes: 0, veil: 0, gl: 0 };   // ms: its own JS (the painter's flushes excluded: gl)

  /* ================= state ================= */
  const TG = { x: 0, y: 0, z: 3, r: 0.4, alpha: 0, form: 0, pressure: 0, turb: 0.3, compress: 0, hold: 0, ribbons: 0, ribbonSpeed: 1, gather: 0, tilt: 0.35 };
  const S = Object.assign({ on: false, cx: 0, cy: 0, seed: 1, dir: 1, boss: false, tw: 0, tb: -1, bx: 0, by: 0, bz: 0, br: 1, drain: 0, low: false, fr: 0 }, TG);
  const FEED = []; for (let i = 0; i < 8; i++) FEED.push({ x: 0, y: 0, k: 0, kk: 0 });
  const VIEW = { ax: 1, bx: 0, ay: 1, by: 0, T: 32, ok: false };
  function begin(cx, cy, o) { o = o || {}; S.on = true; S.cx = cx; S.cy = cy; S.seed = o.seed == null ? (Math.random() * 1000) % 997 : o.seed; S.dir = o.dir < 0 ? -1 : 1; S.boss = !!o.boss;
    S.tw = 0; S.tb = -1; S.drain = 0; Object.assign(TG, { x: cx, y: cy, z: 3, r: 0.4, alpha: 0, form: 0, pressure: 0, turb: 0.3, compress: 0, hold: 0, ribbons: 0, ribbonSpeed: 1, gather: 0, tilt: 0.35 });
    for (const k in TG) S[k] = TG[k]; for (const f of FEED) { f.k = 0; f.kk = 0; } NP = 0; PH = 0; for (let i = 0; i < MAXP; i++) P[i * PS + 6] = 0; seedRibbons(); seedStreams(); return true; }
  function end() { S.on = false; NP = 0; for (let i = 0; i < MAXP; i++) P[i * PS + 6] = 0; for (const f of FEED) { f.k = f.kk = 0; } }
  function set(o) { if (!o) return; for (const k in o) if (k in TG && typeof o[k] === 'number' && o[k] === o[k]) TG[k] = o[k]; }
  function feed(i, x, y, k) { const f = FEED[i | 0]; if (!f) return; f.x = x; f.y = y; f.k = cl(k); }
  function burst() { if (S.tb >= 0) return; S.tb = 0; S.bx = S.x; S.by = S.y; S.bz = S.z; S.br = max(0.4, S.r); burstParticles(); }
  function drain(k) { S.drain = cl(k); }
  function view(sx, sy, T, low) { VIEW.bx = sx(0); VIEW.ax = sx(1) - VIEW.bx; VIEW.by = sy(0); VIEW.ay = sy(1) - VIEW.by; VIEW.T = T; VIEW.ok = true; S.low = low == null ? LOWG() : !!low; S.fr++; }
  const PX = (x, y) => VIEW.ax * x + VIEW.bx, PY = (y, z) => VIEW.ay * y + VIEW.by - z * VIEW.T;

  /* ================= the currents (ribbons): parameters, then 3D stations each frame ================= */
  const NMAJ = 8, NSEC = 4, NR = NMAJ + NSEC, NS = 34, RS = 10;   // stations per ribbon; 10 floats a station (below)
  const RP = [];   // per ribbon: tilt, azimuth, precession, radius, width, speed, helix, span, phases
  const RB = new Float32Array(NR * NS * RS);   // lx, ly, lz (tiles from the sphere's centre), w (tiles), wx, wy, wz (band's width dir), sub 0..1, theta, alpha
  const RSH = new Float32Array(NR);   // how much each is shown (0..1)
  function seedRibbons() { RP.length = 0; const sd = S.seed;
    const TILT = [0.16, 0.66, 1.36, 0.98, 0.42, 1.16, 0.8, 1.5], SPN = [1.55, 1.35, 1.25, 1.45, 1.7, 1.2, 1.4, 1.3];
    for (let i = 0; i < NR; i++) { const sec = i >= NMAJ, j = sec ? (i - NMAJ) * 2 + 1 : i, h = k => H1(sd * 1.7 + i * 13.1 + k * 7.3);
      RP.push({ sec, tilt: sec ? TILT[j] * 0.9 + 0.2 : TILT[i] + (h(1) - 0.5) * 0.2, az: h(2) * TAU, prec: (0.06 + 0.1 * h(3)) * (h(4) < 0.5 ? -1 : 1), k: sec ? 1.03 + 0.05 * h(5) : 1.09 + 0.12 * h(5),
        w: sec ? 0.08 + 0.05 * h(6) : 0.26 + 0.18 * h(6), sp: (sec ? 1.3 + 0.5 * h(7) : 0.75 + 0.55 * h(7)) * (i === 3 || i === 6 ? -0.8 : 1), hel: 0.08 + 0.26 * h(8), span: PI * (sec ? 0.7 + 0.35 * h(9) : SPN[i % 8] * 0.78 + 0.2 * h(9)),
        th0: h(10) * TAU, ps: [h(11) * TAU, h(12) * TAU, h(13) * TAU, h(14) * TAU, h(15) * TAU, h(16) * TAU], dip: h(17) * TAU, nd: sec ? 1 : 2, th: 0 }); } }
  const E1 = [0, 0, 0], E2 = [0, 0, 0], AX = [0, 0, 0];
  function frame(tilt, az) { AX[0] = sin(tilt) * cos(az); AX[1] = sin(tilt) * sin(az); AX[2] = cos(tilt); let x = -AX[1], y = AX[0], z = 0, l = hypot(x, y); if (l < 1e-3) { x = 1; y = 0; l = 1; } E1[0] = x / l; E1[1] = y / l; E1[2] = z;
    E2[0] = AX[1] * E1[2] - AX[2] * E1[1]; E2[1] = AX[2] * E1[0] - AX[0] * E1[2]; E2[2] = AX[0] * E1[1] - AX[1] * E1[0]; }
  const wrapA = a => a - Math.round(a / TAU) * TAU;
  function buildRibbons(dt) { const R = max(0.05, S.r), tw = S.tw, nshow = S.ribbons, tb = S.tb, brk = tb >= 0 ? eout(tb / 1.3) : 0, low = S.low;
    for (let i = 0; i < NR; i++) { const p = RP[i]; let sh = p.sec ? cl(nshow - 5.5 - (i - NMAJ) * 0.7) * (low ? 0 : 1) : cl(nshow - i); if (tb >= 0) sh *= 1 - sst(0.5, 1.4, tb);
      RSH[i] = RSH[i] + (sh - RSH[i]) * ex(3, dt); const o = i * NS * RS; if (RSH[i] < 0.004) { RB[o + 9] = 0; continue; }
      p.th += dt * p.sp * S.dir * S.ribbonSpeed * (0.55 + 0.6 * S.pressure + 1.5 * S.compress) * (1 - 0.85 * S.hold) * (1 + 1.5 * brk);
      frame(p.tilt + S.tilt * 0.4 * sin(p.ps[5]), p.az + tw * p.prec);
      const th = p.th0 + p.th, boil = S.compress * 0.07, kk = p.k + (p.sec ? 0 : 0.06 * S.compress) + brk * 5.5 * (0.7 + 0.3 * sin(p.ps[0]));
      for (let s = 0; s < NS; s++) { const v = s / (NS - 1), a = th - p.span * v, q = o + s * RS;
        let rho = kk + 0.05 * sin(3 * a + p.ps[0]) + 0.035 * sin(5 * a - 0.8 * tw + p.ps[1]) + boil * sin(7 * a + 3 * tw);
        for (let d = 0; d < p.nd; d++) { const ad = wrapA(a - (p.dip + d * 2.9 + 0.3 * tw * S.dir)); rho -= (p.sec ? 0.12 : 0.3) * exp(-ad * ad / 0.13) * (1 - brk); }
        const hz = p.hel * sin(0.5 * a + p.ps[2]) + 0.08 * sin(2 * a + tw + p.ps[3]), ca = cos(a), sa = sin(a);
        const rx = ca * E1[0] + sa * E2[0], ry = ca * E1[1] + sa * E2[1], rz = ca * E1[2] + sa * E2[2];
        const lx = (rho * rx + hz * AX[0]) * R, ly = (rho * ry + hz * AX[1]) * R, lz = (rho * rz + hz * AX[2]) * R - brk * brk * 1.8;
        const tau = 0.65 * sin(1.3 * a + p.ps[4]), ct = cos(tau), stt = sin(tau);
        const wq = 0.5 + 0.5 * sin(1.7 * a + p.ps[5]), wid = p.w * R * (0.38 + 0.85 * wq * sqrt(wq) + 0.14 * sin(4.3 * a - 0.6 * tw + p.ps[3]) + 0.15 * S.pressure) * Math.pow(sin(PI * (0.04 + 0.92 * v)), 0.55) * (1 + 1.4 * brk);
        RB[q] = lx; RB[q + 1] = ly; RB[q + 2] = lz; RB[q + 3] = wid; RB[q + 4] = AX[0] * ct + rx * stt; RB[q + 5] = AX[1] * ct + ry * stt; RB[q + 6] = AX[2] * ct + rz * stt;
        RB[q + 7] = sst(0.9, 1.1, hypot(lx, ly, lz + brk * brk * 1.8) / R); RB[q + 8] = a; RB[q + 9] = RSH[i]; } } }

  /* ================= the gathering streams (world 3D, from the floor into the sphere) ================= */
  const NST = 10, NSS = 18, SS = 8, SB = new Float32Array(NST * NSS * SS), SPRM = [];   // x, y, z (world tiles), w, alpha, depth (later), s (0..1 along), sub
  function seedStreams() { SPRM.length = 0; for (let i = 0; i < NST; i++) { const h = k => H1(S.seed * 3.1 + i * 5.7 + k * 1.9); SPRM.push({ an: i / NST * TAU + (h(1) - 0.5) * 0.5, R: 7 + 2.6 * h(2), turn: (1.1 + 0.9 * h(3)) * PI, w: 0.11 + 0.07 * h(4), dl: h(5) * 0.6, head: 0, tail: 0, on: false }); } }
  function buildStreams(dt) { const G = S.gather, tw = S.tw, R = S.r;
    for (let i = 0; i < NST; i++) { const p = SPRM[i], o = i * NSS * SS; if (S.low && i % 2) { SB[o + 4] = 0; continue; }
      if (G > 0.25 && S.tb < 0) { if (!p.on && tw > p.dl) { p.on = true; p.head = 0; p.tail = 0; } } if (p.on) { p.head = min(1, p.head + dt * 1.15); if (G < 0.25 || S.tb >= 0) p.tail = min(p.head, p.tail + dt * 1.4); if (p.tail >= 1) p.on = false; }
      if (!p.on && p.tail >= 1) { SB[o + 4] = 0; continue; } if (!p.on && p.head === 0) { SB[o + 4] = 0; continue; }
      const a0 = p.an + tw * 0.05 * S.dir;
      for (let s = 0; s < NSS; s++) { const v = s / (NSS - 1), sv = lerp(p.tail, p.head, v), q = o + s * SS, rr = lerp(p.R, R * 0.55, Math.pow(sv, 0.85)), an = a0 + S.dir * p.turn * sv * sv;
        const z = lerp(0.05, S.z, sst(0, 1, Math.pow(sv, 0.8))) + 1.3 * sin(PI * sv) * (0.6 + 0.4 * sin(p.an * 3));
        SB[q] = S.x + cos(an) * rr; SB[q + 1] = S.y + sin(an) * rr * 0.85; SB[q + 2] = z; SB[q + 3] = p.w * (0.7 + 0.6 * sin(PI * min(1, sv * 1.2))) * (1 - 0.35 * sv) + 0.05;
        SB[q + 4] = 0.8 * cl(G * 1.5 + (p.on ? 0.3 : 0)) * min(1, S.alpha * 2 + 0.4) * (S.tb >= 0 ? 0 : 1); SB[q + 6] = sv; SB[q + 7] = sst(0.9, 1.15, hypot(SB[q] - S.x, (SB[q + 1] - S.y), z - S.z) / max(0.1, R)); }
      if (p.on && p.head < 1 && Math.random() < dt * 22) { const q = o; emit(SB[q], SB[q + 1], 0.05, (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.2, 2.5 + Math.random() * 2, 0.7, 0.07 + Math.random() * 0.06, 0); } } }

  /* ================= particles: one pooled typed array (x, y, z, vx, vy, vz, life, age, size, kind, seed, grav) ================= */
  const MAXP = 420, PS = 12, P = new Float32Array(MAXP * PS); let NP = 0, PH = 0;
  function emit(x, y, z, vx, vy, vz, life, size, kind, g) { const i = PH; PH = (PH + 1) % MAXP; const o = i * PS; P[o] = x; P[o + 1] = y; P[o + 2] = z; P[o + 3] = vx; P[o + 4] = vy; P[o + 5] = vz; P[o + 6] = life; P[o + 7] = 0; P[o + 8] = size; P[o + 9] = kind; P[o + 10] = Math.random(); P[o + 11] = g == null ? 7 : g; }
  function stepParticles(dt) { let n = 0; for (let i = 0; i < MAXP; i++) { const o = i * PS; if (!(P[o + 6] > 0)) continue; P[o + 7] += dt; if (P[o + 7] >= P[o + 6]) { P[o + 6] = 0; continue; } n++;
      P[o + 5] -= P[o + 11] * dt; P[o] += P[o + 3] * dt; P[o + 1] += P[o + 4] * dt; P[o + 2] += P[o + 5] * dt; if (P[o + 2] < 0.02 && P[o + 5] < 0) { P[o + 2] = 0.02; P[o + 5] *= -0.25; P[o + 3] *= 0.5; P[o + 4] *= 0.5; if (P[o + 9] === 0 && P[o + 6] - P[o + 7] > 0.3) P[o + 6] = P[o + 7] + 0.3; } }
    NP = n; STATS.drops = n; }
  function ribbonDroplets(dt) { if (S.alpha < 0.05 || S.tb >= 0) return; const R = S.r, rate = (S.low ? 3 : 7) + (S.low ? 8 : 26) * (S.pressure + S.compress);
    for (let i = 0; i < NMAJ; i++) { if (RSH[i] < 0.3) continue; let m = rate * RSH[i] * dt; while (m > 0) { if (Math.random() > m) break; m -= 1; const s = 3 + floor(Math.random() * (NS - 6)), q = (i * NS + s) * RS, q2 = (i * NS + s + 1) * RS;
        if (RB[q + 7] < 0.5) continue; const tx = RB[q2] - RB[q], ty = RB[q2 + 1] - RB[q + 1], tz = RB[q2 + 2] - RB[q + 2], tl = hypot(tx, ty, tz) || 1, sp = (2.5 + 3 * S.compress) * RP[i].sp * S.dir, side = Math.random() < 0.5 ? -1 : 1, w = RB[q + 3] * side;
        emit(S.x + RB[q] + RB[q + 4] * w, S.y + RB[q + 1] + RB[q + 5] * w, S.z + RB[q + 2] + RB[q + 6] * w, tx / tl * sp + RB[q] / R * 0.8, ty / tl * sp + RB[q + 1] / R * 0.8, tz / tl * sp + 0.6 + Math.random(), 0.5 + Math.random() * 0.6, 0.035 + 0.05 * Math.random() * (0.6 + R * 0.25), 0); } } }
  function burstParticles() { const n = S.low ? 90 : 220, R = S.br; for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * TAU, s = sqrt(1 - u * u), sp = 5 + 9 * Math.random();
      emit(S.bx + s * cos(a) * R, S.by + s * sin(a) * R, S.bz + u * R, s * cos(a) * sp, s * sin(a) * sp, u * sp * 0.8 + 3, 1.0 + Math.random() * 1.2, 0.05 + 0.1 * Math.random(), i % 7 === 0 ? 1 : 0, 8); } }

  /* ================= the clock ================= */
  function step(dt) { if (!S.on) return; const t0 = NOW(); dt = min(0.1, max(0, dt || 0));
    for (const k in TG) { const r = k === 'alpha' || k === 'hold' ? 8 : k === 'x' || k === 'y' || k === 'z' || k === 'r' ? 7 : 3.5; S[k] += (TG[k] - S[k]) * ex(r, dt); }
    for (const f of FEED) f.kk += (f.k - f.kk) * ex(5, dt);
    const ts = (1 + 0.9 * S.pressure + 1.8 * S.compress) * (1 - 0.85 * S.hold); S.tw = (S.tw + dt * ts) % 600; if (S.tb >= 0) S.tb += dt;
    buildRibbons(dt * (1 - 0.85 * S.hold)); buildStreams(dt); ribbonDroplets(dt);
    if (S.tb >= 0 && S.tb < 3 && S.drain < 0.6) { const m = (S.low ? 10 : 30) * (1 - S.drain) * dt * bump(S.tb, 0.1, 0.3, 1.6, 2.6); if (Math.random() < m) { const a = Math.random() * TAU, rr = Math.random() * 0.6; emit(S.bx + cos(a) * rr, S.by + sin(a) * rr, 0.2 + colH() * Math.random(), cos(a) * 2.5, sin(a) * 2.5, 2 + Math.random() * 4, 1.2, 0.06 + Math.random() * 0.06, 0, 8); } }
    stepParticles(dt); STATS.ms += NOW() - t0; }
  const colH = () => (S.tb < 0 ? 0 : 10 * eout(S.tb / 0.8) * (1 - 0.85 * sst(1.0, 2.6, S.tb)));   // the column's height (tiles)

  /* ================= emitting into the painter ================= */
  /* one quad with raw parameters in its colour channels (our kinds read rgb as numbers, not a colour) */
  function vq(Q, solid, kind, x, y, ux, uy, vx, vy, r, g, b, a, q0, q1, q2) { if (!(a > 0.004)) return; const ka = solid ? 'smk' : 'lit', kn = solid ? 'ns' : 'nl'; let A = Q[ka]; const n = Q[kn];
    if ((n + 6) * 12 > A.length) { const q = new Float32Array(A.length * 2); q.set(A); A = q; Q[ka] = q; }
    const cx = Q.X(x, y), cy = Q.Y(x, y), Ux = Q.a * ux + Q.c0 * uy, Uy = Q.b * ux + Q.d * uy, Vx = Q.a * vx + Q.c0 * vy, Vy = Q.b * vx + Q.d * vy; let o = n * 12; const al = a > 1 ? 1 : a;
    for (let j = 0; j < 6; j++) { const su = j === 1 || j === 4 || j === 5 ? 1 : -1, sv = j >= 2 && j !== 4 ? 1 : -1; A[o++] = cx + Ux * su + Vx * sv; A[o++] = cy + Uy * su + Vy * sv; A[o++] = su; A[o++] = sv; A[o++] = kind; A[o++] = r; A[o++] = g; A[o++] = b; A[o++] = al; A[o++] = q0; A[o++] = q1; A[o++] = q2; }
    Q[kn] = n + 6; STATS.quads++; }
  /* a continuous strip: n stations in B from offset off, 9 floats each (X, Y, HW, A, r, g, b, U, share); q0 the flow phase, q2 style */
  let SV = new Float32Array(64 * 6);
  function strip(Q, solid, kind, B, off, n, q0, sty) { if (n < 2) return; const ka = solid ? 'smk' : 'lit', kn = solid ? 'ns' : 'nl', k = Q.k || 1; if (SV.length < n * 6) SV = new Float32Array(n * 12);
    let hm = 0; for (let i = 0; i < n; i++) { const b = off + i * 9; SV[i * 6] = Q.X(B[b], B[b + 1]); SV[i * 6 + 1] = Q.Y(B[b], B[b + 1]); hm += B[b + 2]; } hm = hm / n * k;
    for (let i = 0; i < n; i++) { const p = i * 6, i0 = max(0, i - 1) * 6, i1 = min(n - 1, i + 1) * 6, tx = SV[i1] - SV[i0], ty = SV[i1 + 1] - SV[i0 + 1], tl = hypot(tx, ty) || 1; let h = max(0, B[off + i * 9 + 2]) * k;
      if (i > 0 && i < n - 1) { const ax = SV[p] - SV[i0], ay = SV[p + 1] - SV[i0 + 1], bx = SV[i1] - SV[p], by = SV[i1 + 1] - SV[p + 1], la = hypot(ax, ay), lb = hypot(bx, by), tn = abs(atan2(ax * by - ay * bx, ax * bx + ay * by)); if (tn > 1e-3) h = min(h, 0.95 * (la + lb) / 2 / tn + 0.4 * h); }
      SV[p + 2] = -ty / tl; SV[p + 3] = tx / tl; SV[p + 5] = h; }
    let A = Q[ka]; const nv = Q[kn], need = (nv + (n - 1) * 6) * 12; if (need > A.length) { let L = A.length; while (L < need) L *= 2; const q = new Float32Array(L); q.set(A); A = q; Q[ka] = q; }
    PA_ = A; PO_ = nv * 12; PB_ = B; POff = off; PK_ = kind; PQ0 = q0; PQ2 = sty + 10 * floor(min(400, hm));
    for (let j = 0; j < n - 1; j++) { if (B[off + j * 9 + 3] < 0.004 && B[off + (j + 1) * 9 + 3] < 0.004) continue; put(j, 1); put(j, -1); put(j + 1, 1); put(j + 1, 1); put(j, -1); put(j + 1, -1); STATS.quads++; }
    Q[kn] = PO_ / 12; PA_ = null; PB_ = null; }
  let PA_ = null, PO_ = 0, PB_ = null, POff = 0, PK_ = 0, PQ0 = 0, PQ2 = 0;   /* (the strip being written: no closure a call) */
  function put(i, sd) { const p = i * 6, h = SV[p + 5], b = POff + i * 9, A = PA_, B = PB_; let o = PO_; A[o++] = SV[p] + SV[p + 2] * h * sd; A[o++] = SV[p + 1] + SV[p + 3] * h * sd; A[o++] = B[b + 7]; A[o++] = sd; A[o++] = PK_; A[o++] = B[b + 4]; A[o++] = B[b + 5]; A[o++] = B[b + 6]; A[o++] = min(1, max(0, B[b + 3])); A[o++] = PQ0; A[o++] = B[b + 8]; A[o++] = PQ2; PO_ = o; }

  /* ================= projection of the 3D systems into run lists (once per drawn frame) ================= */
  /* a layer's runs: header (n, kind, q0, sty) then n stations of 9 */
  const RUNB = { b: new Float32Array(9 * 900), n: 0 }, RUNF = { b: new Float32Array(9 * 900), n: 0 }, TMP = new Float32Array(9 * 80);
  let PFR = -1; const SPH = { x: 0, y: 0, r: 0, on: 0 };
  function runPush(L, kind, q0, sty, T, m) { if (m < 2) return; const need = L.n + 4 + m * 9; if (need > L.b.length) { const q = new Float32Array(need * 2); q.set(L.b); L.b = q; } const B = L.b; let o = L.n;
    B[o++] = m; B[o++] = kind; B[o++] = q0; B[o++] = sty; for (let i = 0; i < m * 9; i++) B[o++] = T[i]; L.n = o; }
  /* stations (already in TMP-like records + a depth array) split by depth sign: far (< 0) to RUNB, near to RUNF, a station inserted where it crosses */
  const DEP = new Float32Array(80), ST2 = new Float32Array(9 * 80);
  function splitRuns(n, q0, sty, all) { let m = 0, back = DEP[0] < 0 && !all;
    for (let i = 0; i < n; i++) { const b = DEP[i] < 0 && !all; if (i > 0 && b !== back) { const f = DEP[i - 1] / (DEP[i - 1] - DEP[i]); for (let k = 0; k < 9; k++) ST2[m * 9 + k] = lerp(TMP[(i - 1) * 9 + k], TMP[i * 9 + k], f); m++; const keep = m - 1; runPush(back ? RUNB : RUNF, K.RIB, q0, sty, ST2, m);
        for (let k = 0; k < 9; k++) ST2[k] = ST2[keep * 9 + k]; m = 1; back = b; } for (let k = 0; k < 9; k++) ST2[m * 9 + k] = TMP[i * 9 + k]; m++; }
    runPush(back ? RUNB : RUNF, K.RIB, q0, sty, ST2, m); }
  function project() { if (PFR === S.fr) return; PFR = S.fr; RUNB.n = 0; RUNF.n = 0; RUNG.n = 0; const T = VIEW.T, Xc = PX(S.x), Yc = PY(S.y, S.z), R = S.r, tw = S.tw, all = !(S.alpha > 0.15) || S.tb > 0.05;
    SPH.x = Xc; SPH.y = Yc; SPH.r = R * T; SPH.on = S.alpha;
    // the currents
    for (let i = 0; i < NR; i++) { const o = i * NS * RS, p = RP[i]; if (!(RB[o + 9] > 0.004)) continue; const brk = S.tb >= 0 ? cl(S.tb / 1.1) : 0;
      for (let s = 0; s < NS; s++) { const q = o + s * RS, qa = o + max(0, s - 1) * RS, qb = o + min(NS - 1, s + 1) * RS, lx = RB[q], ly = RB[q + 1], lz = RB[q + 2], t = s * 9;
        const tx = RB[qb] - RB[qa], ty = RB[qb + 1] - RB[qa + 1], tz = RB[qb + 2] - RB[qa + 2], wx = RB[q + 4], wy = RB[q + 5], wz = RB[q + 6];
        let nx = ty * wz - tz * wy, ny = tz * wx - tx * wz, nz = tx * wy - ty * wx; const nl = hypot(nx, ny, nz) || 1; const face = abs((ny * CE + nz * SE) / nl);
        const wsx = wx, wsy = wy * SE - wz * CE, wsl = hypot(wsx, wsy), sub = RB[q + 7];
        TMP[t] = Xc + lx * T; TMP[t + 1] = Yc + (ly * SE - lz * CE) * T; TMP[t + 2] = RB[q + 3] * T * max(0.62, wsl) * 1.38; TMP[t + 3] = RB[q + 9] * (0.04 + 0.96 * sub * sqrt(sub)) * (p.sec ? 0.8 : 1);
        TMP[t + 4] = face; TMP[t + 5] = cl(0.3 + 0.25 * S.pressure + 0.45 * S.compress + (p.sec ? 0.15 : 0) + brk * 0.6); TMP[t + 6] = sub; TMP[t + 7] = RB[q + 8] * (p.k * R / max(0.02, p.w * R)) * 0.55 * S.dir; TMP[t + 8] = s / (NS - 1);
        DEP[s] = ly * CE + lz * SE; }
      splitRuns(NS, tw * (1.6 + 1.2 * S.compress) * abs(p.sp) * 1.6 + i * 3.7, S.tb >= 0 ? 3 : 0, all); }
    // the gathering streams (world points)
    for (let i = 0; i < NST; i++) { const o = i * NSS * SS; if (!(SB[o + 4] > 0.004)) continue; let any = false;
      for (let s = 0; s < NSS; s++) { const q = o + s * SS, t = s * 9, x = SB[q], y = SB[q + 1], z = SB[q + 2]; TMP[t] = PX(x); TMP[t + 1] = PY(y, z); TMP[t + 2] = SB[q + 3] * T * 1.4; TMP[t + 3] = SB[q + 4] * (0.35 + 0.65 * SB[q + 7]) * sst(0, 0.08, s / (NSS - 1) + 0.02);
        TMP[t + 4] = 0.6; TMP[t + 5] = 0.45; TMP[t + 6] = SB[q + 7]; TMP[t + 7] = SB[q + 6] * 9; TMP[t + 8] = s / (NSS - 1); DEP[s] = (y - S.y) * CE + (z - S.z) * SE; if (TMP[t + 3] > 0.01) any = true; }
      if (any) splitRuns(NSS, tw * 3.2 + i, 1, all); }
    // the turbine feeds (screen beziers into the sphere): always near
    if (S.alpha > 0.05 && S.tb < 0) for (let i = 0; i < 8; i++) { const f = FEED[i]; if (f.kk < 0.02) continue; const dx = Xc - f.x, dy = Yc - f.y, L = hypot(dx, dy) || 1; if (L < SPH.r * 1.05) continue;
      const ex2 = Xc - dx / L * SPH.r * 0.8, ey2 = Yc - dy / L * SPH.r * 0.8, sd = (i & 1 ? -1 : 1) * S.dir, mx = (f.x + ex2) / 2 - dy / L * L * 0.28 * sd, my = (f.y + ey2) / 2 + dx / L * L * 0.28 * sd - L * 0.18, n = 14;
      for (let s = 0; s < n; s++) { const v = s / (n - 1), a1 = (1 - v) * (1 - v), b1 = 2 * v * (1 - v), c1 = v * v, t = s * 9; TMP[t] = a1 * f.x + b1 * mx + c1 * ex2; TMP[t + 1] = a1 * f.y + b1 * my + c1 * ey2;
        TMP[t + 2] = T * (0.12 + 0.14 * v + 0.08 * sin(PI * v)) * 1.4; TMP[t + 3] = f.kk * sst(0, 0.12, v) * (1 - 0.6 * sst(0.85, 1, v)); TMP[t + 4] = 0.7; TMP[t + 5] = 0.35 + 0.3 * S.pressure; TMP[t + 6] = 1; TMP[t + 7] = v * L / T * 2.2; TMP[t + 8] = v; }
      runPush(RUNF, K.RIB, tw * 4 + i * 2.1, 1, TMP, n); }
    // residual currents after the release: spiral arms across the floor, slowing and fading with the drain
    if (S.tb > 0.5) { const k = sst(0.5, 1.4, S.tb) * (1 - sst(0.2, 0.95, S.drain)), arms = S.low ? 4 : 7; if (k > 0.01) for (let j = 0; j < arms; j++) { const n = 22, a0 = j / arms * TAU + S.seed + S.tw * 0.03 * S.dir;
      for (let s = 0; s < n; s++) { const v = s / (n - 1), rr = 1.5 + 9.5 * v * (0.6 + 0.4 * sst(0.5, 2.2, S.tb)), an = a0 + S.dir * (0.9 + 0.3 * sin(j)) * v * PI, t = s * 9; TMP[t] = PX(S.bx + cos(an) * rr); TMP[t + 1] = PY(S.by + sin(an) * rr, 0.03);
        TMP[t + 2] = T * (0.55 + 0.5 * sin(PI * v)) * (1 - 0.4 * S.drain); TMP[t + 3] = k * sin(PI * min(1, v * 1.15)) * 0.8; TMP[t + 4] = 0.3; TMP[t + 5] = 0.4 * (1 - S.drain); TMP[t + 6] = 1; TMP[t + 7] = v * 18; TMP[t + 8] = v; }
      runPush(RUNG, K.RIB, S.tw * 1.4 * (1 - 0.8 * S.drain) + j * 1.3, 2, TMP, n); } } }
  const RUNG = { b: new Float32Array(9 * 200), n: 0 };
  function layRuns(Q, L) { const B = L.b; let o = 0; while (o < L.n) { const m = B[o], kind = B[o + 1], q0 = B[o + 2], sty = B[o + 3]; strip(Q, true, kind, B, o + 4, m, q0, sty); o += 4 + m * 9; } }

  /* ================= drawing (GPU: the painter) ================= */
  const ok = () => { const F = FG(); try { return !!(F && F.usable && F.usable()); } catch (e) { return false; } };
  function open(c) { const F = FG(), t0 = NOW(); F.flush(c); const Q = F.begin(c, null); STATS.gl += NOW() - t0; return Q; }
  function close(c) { const F = FG(), t0 = NOW(); F.flush(c); F.begin(c, null); STATS.passes++; STATS.gl += NOW() - t0; }
  const glT = () => STATS.gl;
  const sphA = () => S.alpha * (S.tb < 0 ? 1 : 1 - sst(0.05, 0.32, S.tb));
  function drawSphere(Q, aK) { const a = sphA() * aK; if (a < 0.01 || !(SPH.r > 0.6)) return; const rup = S.tb < 0 ? 0 : cl(S.tb / 0.28), rr = SPH.r * (1 + 0.35 * eout(rup)), sz = rr * 1.32;
    vq(Q, true, K.SPH, SPH.x, SPH.y, sz, 0, 0, sz, cl(S.pressure), cl(S.turb + 0.3 * S.compress), cl(1 - S.form), a, S.tw + (S.seed % 50), rr, floor(rup * 99) + min(0.99, S.compress) + 1000 * (S.low ? 1 : 0)); }
  function drawGround(c, Qx) { if (!S.on || !VIEW.ok) return; const t0 = NOW(), g0 = glT(); project(); if (!ok()) { draw2DGround(c); STATS.ms += NOW() - t0; return; }
    const Q = Qx || open(c), T = VIEW.T, tb = S.tb;   /* (Qx: a pass already open on c (the ultimate's floor pass): the floor layers join it) */
    // the sphere's shadow and its thrown light on the floor (a pool of deep blue with caustics), before the release
    const sh = S.alpha * (tb < 0 ? 1 : 1 - sst(0, 0.3, tb)); if (sh > 0.02) { const r = T * (S.r * 1.5 + 0.6 + 0.12 * S.z); vq(Q, true, K.SHAD, PX(S.x), PY(S.y, 0), r, 0, 0, r * FSY, 0, 0, 0, 0.75 * sh * (S.boss ? 0.6 : 1), S.tw, S.pressure, 0); }
    // the gathering streams' feet: foam rings where the water lifts off the floor
    for (let i = 0; i < NST; i++) { const p = SPRM[i]; if (!p.on || p.tail > 0.05) continue; const o = i * NSS * SS, x = SB[o], y = SB[o + 1], r = T * 0.9; vq(Q, true, K.FOAM, PX(x), PY(y, 0), r, 0, 0, r * FSY, 0, 0, 0, 0.7 * (1 - p.head * 0.5), S.tw + i, 0, 1); }
    if (tb >= 0) { const X0 = PX(S.bx), Y0 = PY(S.by, 0), dr = S.drain;
      // the pool the eruption leaves (its shoreline of foam receding, caustics fading)
      const pk = sst(0.15, 0.7, tb) * (1 - sst(0.75, 1, dr)), pr = T * lerp(7.5, 1.2, sst(0, 1, dr)) * (0.55 + 0.45 * sst(0.1, 1.0, tb)); if (pk > 0.01) vq(Q, true, K.POOL, X0, Y0, pr, 0, 0, pr * FSY, cl(1 - dr * 1.2), cl(1 - dr), 0, pk * (S.boss ? 0.6 : 0.9), S.tw, 0, 0);
      // the outward floor waves (3) and the arena-wide tsunami (synced with the last shockwave: 0.45 s after the detonation)
      for (let i = 0; i < 2; i++) { const u = (tb - 0.06 - i * 0.18) / 1.5; if (u > 0 && u < 1) { const fr = T * (1.2 + 9.5 * eout(u)) , h = T * (1.5 - 0.9 * u) * (1 - 0.3 * i); waveQ(Q, X0, Y0, fr, h, (1 - sst(0.6, 1, u)) * (1 - 0.2 * i), i); } }
      { const u = (tb - 0.42) / 1.9; if (u > 0 && u < 1) waveQ(Q, X0, Y0, T * (2 + 11 * eout(u)), T * (2.3 - 1.6 * u), (1 - sst(0.55, 1, u)) * 0.95, 5); }
      // drainage: small receding ripples over the pool, smaller and rarer as it drains
      if (dr > 0 && dr < 0.95) for (let i = 0; i < 3; i++) { const ph = (S.tw * 0.35 + i / 3) % 1, k2 = (1 - dr) * sin(PI * ph); waveQ(Q, X0, Y0, pr * (0.25 + 0.7 * ph), T * 0.25 * (1 - dr), 0.5 * k2, 7 + i); }
      layRuns(Q, RUNG); }
    layRuns(Q, RUNB); farDrops(Q);   /* (the far halves of the currents / streams and the far droplets: laid before the sphere's own pass, so this pass carries them and the sphere's stays small) */
    if (!Qx) close(c); STATS.ms += NOW() - t0 - (glT() - g0); }
  function waveQ(Q, X0, Y0, fr, h, a, sd) { if (a < 0.01 || fr < 2) return; const ry = fr * FSY, top = Y0 - ry - h * 1.3 - 2, bot = Y0 + ry * 1.12 + 2, Yq = (top + bot) / 2, hh = (bot - top) / 2, hw = fr * 1.06;
    vq(Q, true, K.WAVE, X0, Yq, hw, 0, 0, hh, h / fr, hh / fr, (Yq - Y0) / fr, a, S.tw + sd * 1.7, hw / fr, sd); }
  /* the far layer: the currents' and streams' far halves, the sphere (its glow); draw it before the serpent */
  function drawBack(c) { if (!S.on || !VIEW.ok) return; const t0 = NOW(), g0 = glT(); project(); if (!ok()) { draw2DBack(c); STATS.ms += NOW() - t0; return; } if (!(sphA() > 0.01)) { STATS.ms += NOW() - t0; return; }
    const Q = open(c); backLayer(Q, 1); close(c); STATS.ms += NOW() - t0 - (glT() - g0); }
  function backLayer(Q, aK) { if (aK < 0.99) layRuns(Q, RUNB); drawSphere(Q, aK); const a = sphA() * aK; if (a > 0.02 && aK > 0.99) Q.glow(SPH.x, SPH.y, SPH.r * (1.55 + 0.3 * S.compress), '#3FA8FF', (0.22 + 0.25 * S.pressure) * a * (S.boss ? 0.7 : 1)); }
  /* the near layer (after the serpent): re-veils the vertebrae behind the sphere (occ = { ax, ay, body } from JORM_GL's anchors), then the
     currents' near halves, the feeds, droplets, the release's air layers */
  function drawFront(c, occ, Qx) { if (!S.on || !VIEW.ok) return; const t0 = NOW(), g0 = glT(); project(); if (!ok()) { draw2DFront(c); STATS.ms += NOW() - t0; return; }
    if (occ && occ.body && sphA() > 0.3 && SPH.r > 4) veil(c, occ, Qx);
    const Q = Qx || open(c), T = VIEW.T, tb = S.tb; layRuns(Q, RUNF);   /* (Qx: the ultimate's open air pass: the near layers join it) */
    if (tb >= 0) { const X0 = PX(S.bx), Yc = PY(S.by, S.bz), Yf = PY(S.by, 0), R0 = S.br * T, rm = RMO() ? 0.4 : 1, bk = S.boss ? 0.7 : 1;
      // a brief bounded core of light (never the screen): at most ~3 tiles, half under reduced motion
      { const k = 1 - sst(0, 0.22, tb); if (k > 0.01) { Q.glow(X0, Yc, min(T * 3, R0 * 1.8 + T * 1.5 * tb), '#E6F8FF', 0.35 * k * rm * bk); Q.glow(X0, Yc, T * (3 + 4 * eout(tb)), '#3FA8FF', 0.15 * k * bk); } }
      // 7 underwater pressure ripples racing out
      for (let i = 0; i < 2; i++) { const u = (tb - i * 0.12) / 0.9; if (u > 0 && u < 1) { const r = R0 + T * 8.5 * eout(u); vq(Q, false, K.RIPL, X0, Yc, r * 1.05, 0, 0, r * 1.05, 0, 0, 0, (1 - u) * 0.28 * bk, S.tw, i * 3.1, 0); } }
      // 1 the spherical shockwave of water: a thin shell of liquid tearing open as it grows
      { const u = tb / 1.05; if (u < 1) { const r = R0 * 1.1 + T * 8.5 * eout(u); vq(Q, true, K.SHELL, X0, Yc, r * 1.06, 0, 0, r * 1.06, u, 0, 0, (1 - sst(0.55, 1, u)) * bk, S.tw, S.seed % 30, r); } }
      // 8 the towering column of water, rising from the floor where the sphere was, its crown foaming, then falling back
      const ch = colH(); if (ch > 0.2) { const wd = T * (0.85 + 0.5 * sst(0, 0.5, tb)) * (1 + 0.3 * sst(1.2, 2.4, tb)), hpx = ch * T + wd; vq(Q, true, K.COL, X0, Yf - hpx / 2 + wd * 0.25, wd * 1.6, 0, 0, hpx / 2 + wd * 0.5, cl(tb / 2.6), 0, 0, (1 - sst(1.8, 2.8, tb)) * (1 - 0.7 * S.drain), S.tw, hpx / (wd * 1.6), 0); }
      // 2 the eruption: sheets of water flung outward from the ruptured sphere, curling and falling
      if (tb < 1.6) { const n = S.low ? 6 : 10; for (let i = 0; i < n; i++) { const hs = S.seed + i * 3.3, a = i / n * TAU + H1(hs + 1) * 0.4, el = -0.1 + 0.6 * H1(hs + 2), sp = 6 + 5 * H1(hs + 3), u = tb;
          const dx = cos(a) * cos(el), dy = sin(a) * cos(el), dz = sin(el), dist = R0 / T + sp * (1 - exp(-u * 2.2)) / 2.2, zz = dz * dist - 3.5 * u * u, lx = dx * dist, ly = dy * dist;
          const X = X0 + lx * T, Y = Yc + (ly * SE - zz * CE) * T, sx2 = dx, sy2 = dy * SE - (dz - 2 * 3.5 * u / max(0.5, sp)) * CE, sl = hypot(sx2, sy2) || 1, L = T * (0.8 + 1.7 * eout(u / 0.5)) * (1 - 0.3 * u), W = T * (0.95 + 0.55 * H1(hs + 4)) * (1 - 0.35 * u);
          vq(Q, true, K.LOBE, X - sx2 / sl * L * 0.5, Y - sy2 / sl * L * 0.5, sx2 / sl * L, sy2 / sl * L, -sy2 / sl * W, sx2 / sl * W, 0, 0, 0, (1 - sst(0.9, 1.6, u)) * bk, u / 1.6, H1(hs + 5) * 10, 0); } }
      // 6 thousands of droplets: three fields, flung out and falling (each quad paints hundreds)
      for (let i = 0; i < (S.low ? 1 : 3); i++) { const u = (tb - i * 0.08) / (1.8 + 0.3 * i); if (u > 0 && u < 1) { const r = T * (6 + 3 * i); vq(Q, true, K.BURST, X0, Yc + r * 0.18, r, 0, 0, r, 0, 0, 0, (1 - sst(0.7, 1, u)) * bk, u, S.seed % 20 + i * 7.1, i + 10 * (S.low ? 2 : 5)); } }
      // 5 white foam spreading on the floor round the column's foot
      { const k = bump(tb, 0.1, 0.5, 1.5, 3.2) * (1 - S.drain); if (k > 0.01) { const r = T * (1.6 + 3.4 * eout(tb / 1.2)); vq(Q, true, K.FOAM, X0, Yf, r, 0, 0, r * FSY, 0, 0, 0, 0.8 * k, S.tw, 0, 2); } } }
    drops(Q, false); if (!Qx) close(c); STATS.ms += NOW() - t0 - (glT() - g0); }
  /* the vertebrae behind the sphere: the sphere and its far currents laid again over them, clipped to them (they read through the water) */
  function veil(c, occ, Qx) { const B = occ.body, ax = occ.ax || 0, ay = occ.ay || 0, R = S.r, rp = SPH.r; let n = 0; c.save(); c.beginPath();
    for (let i = 0; i < B.length; i++) { const b = B[i]; if (!b || !(b.r > 0)) continue; const dx = b.x - SPH.x, dy = b.y - SPH.y, d = hypot(dx, dy); if (d > rp * 1.02 + b.r) continue;
      const D = (ay + (b.ty || 0) - S.y) * CE + ((b.tz || 0) - S.z) * SE; if (D > -0.15 * R) continue; const r = b.r * 1.25; c.moveTo(b.x + r, b.y); c.arc(b.x, b.y, r, 0, TAU); n++; }
    STATS.veil = n; if (!n) { c.restore(); return; } if (Qx) { const F = FG(), t0 = NOW(); F.flush(c); F.begin(c, null); STATS.gl += NOW() - t0; }   /* (whatever the open pass holds is laid first, unclipped) */
    c.clip(); const Q = open(c); backLayer(Q, 0.9); close(c); c.restore(); }
  /* droplets: far ones (behind the sphere's middle while it stands) in the far layer, the rest near */
  function farDrops(Q) { drops(Q, true); }
  function drops(Q, far) { if (!NP) return; const T = VIEW.T, sOn = S.alpha > 0.2 && S.tb < 0;
    for (let i = 0; i < MAXP; i++) { const o = i * PS; if (!(P[o + 6] > 0)) continue; const isFar = sOn && ((P[o + 1] - S.y) * CE + (P[o + 2] - S.z) * SE) < 0; if (isFar !== far) continue;
      const u = P[o + 7] / P[o + 6], X = PX(P[o]), Y = PY(P[o + 1], P[o + 2]), s = max(1.2, P[o + 8] * T), vx = P[o + 3] * T, vy = (P[o + 4] - P[o + 5]) * T, vl = hypot(vx, vy) || 1, st2 = 1 + min(2.2, vl / T * 0.06);
      const a = (1 - u * u) * (P[o + 9] === 1 ? 0.7 : 0.95) * (1 - 0.8 * S.drain);
      vq(Q, true, K.DROP, X, Y, vx / vl * s * st2, vy / vl * s * st2, -vy / vl * s, vx / vl * s, P[o + 9], P[o + 10], 0, a, 0, 0, 0); } }

  /* ================= the plain 2D fallback (no WebGL): round gradients, strokes, dots ================= */
  function g2(c, x, y, r, c0, c1, a) { const gr = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r); gr.addColorStop(0, c0); gr.addColorStop(1, c1); c.globalAlpha = a; c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function strokeRuns(c, L) { const B = L.b; let o = 0; c.lineCap = 'round'; c.lineJoin = 'round';   /* (each run one smooth path: its mean width and alpha) */
    while (o < L.n) { const m = B[o], b0 = o + 4; let aw = 0, hw = 0, sb = 0; for (let i = 0; i < m; i++) { aw += B[b0 + i * 9 + 3]; hw += B[b0 + i * 9 + 2]; sb += B[b0 + i * 9 + 6]; } aw /= m; hw /= m; sb /= m;
      if (aw > 0.02) { c.beginPath(); c.moveTo(B[b0], B[b0 + 1]); for (let i = 1; i < m; i++) c.lineTo(B[b0 + i * 9], B[b0 + i * 9 + 1]);
        c.globalAlpha = 0.45 * aw; c.strokeStyle = sb < 0.5 ? '#2E7FD9' : '#3FA4EC'; c.lineWidth = max(1, hw * 1.1); c.stroke(); c.globalAlpha = 0.3 * aw; c.strokeStyle = '#CFF2FF'; c.lineWidth = max(1, hw * 0.16); c.stroke(); }
      o += 4 + m * 9; } }
  function draw2DGround(c) { const T = VIEW.T; c.save(); c.globalCompositeOperation = 'source-over'; if (S.alpha > 0.05 && S.tb < 0) { c.globalAlpha = 0.25 * S.alpha; c.fillStyle = '#04123A'; c.beginPath(); c.ellipse(PX(S.x), PY(S.y, 0), T * (S.r * 1.5 + 0.6), T * (S.r * 1.5 + 0.6) * FSY, 0, 0, TAU); c.fill(); }
    if (S.tb >= 0) { const X0 = PX(S.bx), Y0 = PY(S.by, 0); c.lineWidth = max(2, T * 0.25);
      for (let i = 0; i < 3; i++) { const u = (S.tb - 0.06 - i * 0.2) / 1.6; if (u > 0 && u < 1) { const r = T * (1.2 + 10 * eout(u)); c.globalAlpha = 0.6 * (1 - u); c.strokeStyle = i === 2 ? '#E6F8FF' : '#7FD8FF'; c.beginPath(); c.ellipse(X0, Y0, r, r * FSY, 0, 0, TAU); c.stroke(); } }
      const pk = sst(0.15, 0.7, S.tb) * (1 - sst(0.75, 1, S.drain)); if (pk > 0.01) { const pr = T * lerp(7, 1.2, S.drain); c.globalAlpha = 0.22 * pk; c.fillStyle = '#1E6FD0'; c.beginPath(); c.ellipse(X0, Y0, pr, pr * FSY, 0, 0, TAU); c.fill(); } strokeRuns(c, RUNG); }
    c.restore(); }
  function draw2DBack(c) { c.save(); c.globalCompositeOperation = 'source-over'; strokeRuns(c, RUNB); const a = sphA(); if (a > 0.02 && SPH.r > 1) { const r = SPH.r; g2(c, SPH.x, SPH.y, r, '#3C9CF0', '#06235E', 0.9 * a);
      c.globalAlpha = 0.35 * a; c.strokeStyle = '#8FE3FF'; c.lineWidth = max(1, r * 0.06); for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(SPH.x, SPH.y, r * 0.86, r * (0.25 + 0.2 * i), S.tw * 0.4 * S.dir + i * 1.1, 0, TAU); c.stroke(); }
      c.globalAlpha = 0.6 * a; c.fillStyle = '#E6F8FF'; c.beginPath(); c.ellipse(SPH.x - r * 0.35, SPH.y - r * 0.42, r * 0.22, r * 0.12, -0.6, 0, TAU); c.fill(); }
    c.restore(); }
  function draw2DFront(c) { const T = VIEW.T; c.save(); c.globalCompositeOperation = 'source-over'; strokeRuns(c, RUNF);
    if (S.tb >= 0) { const X0 = PX(S.bx), Yc = PY(S.by, S.bz), u = S.tb / 1.05; if (u < 1) { const r = S.br * T + T * 8.5 * eout(u); c.globalAlpha = 0.5 * (1 - u); c.strokeStyle = '#BFEFFF'; c.lineWidth = max(2, T * 0.3); c.beginPath(); c.arc(X0, Yc, r, 0, TAU); c.stroke(); }
      const ch = colH(); if (ch > 0.2) { const w = T * 0.9, Yf = PY(S.by, 0); const k = 1 - sst(1.8, 2.8, S.tb), Yb = Yf + T * 0.45, gr = c.createLinearGradient(0, Yf - ch * T, 0, Yb); gr.addColorStop(0, 'rgba(207,242,255,0)'); gr.addColorStop(0.15, '#8FD8FF'); gr.addColorStop(0.8, '#2E7FD9'); gr.addColorStop(1, 'rgba(46,127,217,0)'); c.fillStyle = gr; for (let i = 0; i < 3; i++) { c.globalAlpha = 0.22 * k; const ww = w * (1 - 0.3 * i); c.fillRect(X0 - ww, Yf - ch * T, ww * 2, Yb - Yf + ch * T); } }   /* (v534: the foot fades out too) */   /* (three soft layers: feathered sides) */ }
    c.fillStyle = '#CFF2FF'; for (let i = 0; i < MAXP; i++) { const o = i * PS; if (!(P[o + 6] > 0)) continue; const s = max(1, P[o + 8] * T); c.globalAlpha = 0.8 * (1 - P[o + 7] / P[o + 6]); c.fillRect(PX(P[o]) - s / 2, PY(P[o + 1], P[o + 2]) - s / 2, s, s); }
    c.restore(); }

  /* ================= for the ultimate: where things are ================= */
  const ANC = { x: 0, y: 0, r: 0, top: { x: 0, y: 0 }, on: 0 };
  function anchors() { if (VIEW.ok) { ANC.x = PX(S.x); ANC.y = PY(S.y, S.z); ANC.r = S.r * VIEW.T; ANC.top.x = ANC.x; ANC.top.y = ANC.y - ANC.r; } ANC.on = sphA(); return ANC; }
  function warm() { return ok(); }
  return { ok, warm, begin, end, free: end, set, feed, burst, drain, view, step, drawGround, drawBack, drawFront, anchors, STATS, K, get state() { return S; }, get live() { return NP; }, gpuCount: () => 0, get on() { return S.on; } };
})();
if (typeof self !== 'undefined') self.JORM_WATER = JORM_WATER;
