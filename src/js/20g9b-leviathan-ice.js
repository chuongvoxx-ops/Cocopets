/* ---------- (v554 LA) LEVI_ICE: Leviathan's ice on the GPU (the FGFX painter's kinds 1170..1189, 20k6h LV-FX) ----------
   Pure pictures (Q an open FGFX batch, screen px) and one pooled particle system (typed arrays, no allocation per frame), used by 20g9:
     spire / shard   a faceted ice crystal ray-cast per pixel (true facets: refraction bands, internal fractures, bright bevelled edges, a
                     specular glint, rime at the root), rising out of the floor (sink 1 -> 0), cracking (crack 0..1) and shattering (1..2);
                     a shard is a doubly broken crystal tumbling in the air
     frost           frost spreading over the floor in fern-like dendrites with a glaze of grains, frost stars and glints, its front bright
     breath / mist   the freezing breath (a white core, streaks, frost helices, ice crystals forming and growing along it) in rolling mist
     vortex, ring, dome, tele, charge, column, veil   Polar Vortex's spiral, Winter's Lament's rings and a cold shockwave, the Exodus dome,
                     Permafrost Prison's telegraph (glow only), a cold charge, a column of light, the blizzard's veil (capped: never a white screen)
     particles       snowflakes, ice chips, snow dots, glints and tumbling crystal shards: ballistic (drag, gravity, settling on the floor) or
                     swirling round a centre; capped by quality (lowFx: fewer), never allocated per frame.
   Every picture fades out inside its own quad (no hard cut). Without the painter 20g9 keeps the game's own 2D particles. */
const LEVI_ICE = (() => {
  const { sin, cos, hypot, max, min, abs, floor, exp, PI } = Math, TAU = PI * 2;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), FSY = 0.55, CE = 0.835;
  const wrA = a => ((a % TAU) + TAU) % TAU;
  /* the painter caches every colour string: quantised to 17 levels a channel (a bounded set) */
  const PCS = new Map(), H2 = i => min(255, i * 16).toString(16).padStart(2, '0');
  const pc = (r, g, b) => { const k = Math.round(cl(r) * 16) * 289 + Math.round(cl(g || 0) * 16) * 17 + Math.round(cl(b || 0) * 16); let s = PCS.get(k); if (!s) { s = '#' + H2(Math.round(cl(r) * 16)) + H2(Math.round(cl(g || 0) * 16)) + H2(Math.round(cl(b || 0) * 16)); PCS.set(k, s); } return s; };
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);

  /* ---- pictures ---- */
  /* a crystal standing on the floor at (X, Y), H px tall: o = { seed, rr (radius, of its height), lean (rad), az, sink 0..1, glow, crack 0..2, rime, band } */
  function spire(Q, X, Y, H, o, a) { if (!(H > 2) || !(a > 0.004)) return; const k0 = Q.k || 1, sk = cl(o.sink || 0) * 0.98, Yr = Y + sk * H, sd = (o.seed || 0) % 997;
    const q0 = sd, q1 = floor(H * k0) + min(0.99, max(0.02, o.rr || 0.16)), q2 = wrA(o.az || 0) + 7 * floor(min(1.99, max(0, o.lean || 0)) * 100) + 1400 * floor(sk * 40);
    Q.quad(1170, X, Yr - 0.48 * H, 0.62 * H, 0, 0, 0.66 * H, pc(0, cl((o.crack || 0) / 2), o.rime == null ? 0.6 : o.rime), a, q0, q1, q2);
    Q.quad(1171, X, Yr - 0.48 * H, 0.62 * H, 0, 0, 0.66 * H, pc(o.glow == null ? 0.4 : o.glow, cl((o.crack || 0) / 2), o.band || 0), a, q0, q1, q2); }
  /* a shard in the air at (X, Y), L px long: its axis at screen angle ang, roll; md 2 broken, 1 doubly terminated */
  function shard(Q, X, Y, L, seed, ang, roll, glow, a, md) { if (!(L > 1.5) || !(a > 0.004)) return; const k0 = Q.k || 1, q0 = (md == null ? 2 : md) * 1000 + (seed % 997), q1 = floor(L * k0) + 0.2, q2 = wrA(ang) + 7 * floor(wrA(roll) * 100);
    Q.quad(1170, X, Y, 0.62 * L, 0, 0, 0.62 * L, pc(0, 0, 0), a, q0, q1, q2); if (glow > 0.01) Q.quad(1171, X, Y, 0.62 * L, 0, 0, 0.62 * L, pc(glow, 0, 0), a, q0, q1, q2); }
  const frost = (Q, X, Y, R, grow, a, seed, glaze, sy) => { if (R > 2 && grow > 0.005) Q.quad(1172, X, Y, R, 0, 0, R * (sy || FSY), '#FFFFFF', a, seed || 0, cl(grow), glaze == null ? 0.5 : glaze); };
  /* the breath from the mouth (x0, y0) to (x1, y1), w its half-width (px) at the end; pw its power */
  function breath(Q, x0, y0, x1, y1, w, a, seed, pw, mist) { const dx = x1 - x0, dy = y1 - y0, L = hypot(dx, dy); if (L < 4 || !(a > 0.004) || w < 1) return; const ux = dx / L, uy = dy / L, S = L / w, hl = (S + 2.8) * w / 2, cx = x0 - 1.2 * w * ux + hl * ux, cy = y0 - 1.2 * w * uy + hl * uy;
    if (mist > 0.01) { const w2 = w * 1.25, S2 = L / w2, hl2 = (S2 + 2.8) * w2 / 2; Q.quad(1175, x0 - 1.2 * w2 * ux + hl2 * ux, y0 - 1.2 * w2 * uy + hl2 * uy, ux * hl2, uy * hl2, -uy * 1.6 * w2, ux * 1.6 * w2, '#FFFFFF', a * mist, pw, seed || 0, S2); }
    Q.quad(1174, cx, cy, ux * hl, uy * hl, -uy * 1.6 * w, ux * 1.6 * w, '#FFFFFF', a, pw, seed || 0, S); }
  const mist = (Q, X, Y, r, a, seed, dens) => { if (r > 2) Q.quad(1176, X, Y, r, 0, 0, r, '#FFFFFF', a, seed || 0, 0, dens == null ? 1 : dens); };
  const vortex = (Q, X, Y, R, a, spin, seed, k, sy) => { if (R > 2) { Q.quad(1177, X, Y, R, 0, 0, R * (sy || FSY), '#FFFFFF', a, spin, seed || 0, k); Q.quad(1178, X, Y, R, 0, 0, R * (sy || FSY), '#FFFFFF', a, spin, seed || 0, k); } };
  const ring = (Q, X, Y, R, front, a, seed, mode, k, sy) => { if (R > 2) Q.quad(1179, X, Y, R, 0, 0, R * (sy || FSY), '#FFFFFF', a, cl(front), seed || 0, (mode || 0) * 10 + min(9.9, k == null ? 1 : k)); };
  /* the dome: a hemisphere of radius R (px) on the floor at (X, Y); form 0..1 (from the floor up), crack 0..2 */
  const dome = (Q, X, Y, R, a, seed, form, crack) => { if (R > 4) { Q.quad(1180, X, Y - 0.225 * R, 1.04 * R, 0, 0, 0.81 * R, '#FFFFFF', a, seed || 0, cl(form), crack || 0); Q.quad(1181, X, Y - 0.225 * R, 1.04 * R, 0, 0, 0.81 * R, '#FFFFFF', a, seed || 0, cl(form), crack || 0); } };
  const tele = (Q, X, Y, R, pg, a, seed, n, sy) => { if (R > 2) Q.quad(1182, X, Y, R, 0, 0, R * (sy || FSY), '#FFFFFF', a, cl(pg), seed || 0, n || 6); };
  const charge = (Q, X, Y, r, ch, a, seed) => { if (r > 1) Q.quad(1183, X, Y, r, 0, 0, r, '#FFFFFF', a, cl(ch), seed || 0, 0); };
  const column = (Q, X, Y, w, h, a, k, seed) => { if (w > 1 && h > 2) Q.quad(1184, X, Y - h / 2, w, 0, 0, h / 2, '#FFFFFF', a, k == null ? 1 : k, seed || 0, 0); };
  const veil = (Q, X, Y, rx, ry, a, seed, ang, dens) => { if (rx > 4) Q.quad(1185, X, Y, rx, 0, 0, ry, '#FFFFFF', a, seed || 0, ang || 0, dens == null ? 1 : dens); };
  const shade = (Q, X, Y, R, a, sy) => { if (R > 1) Q.quad(1188, X, Y, R, 0, 0, R * (sy || FSY), '#FFFFFF', a, 0, 0, 0); };

  /* ---- the particles: one pool (x, y in tiles, z its height in tiles) ---- */
  const NP = 480, F = 18, PA = new Float32Array(NP * F); let pn = 0;
  // fields: 0 x, 1 y, 2 z, 3 vx, 4 vy, 5 vz, 6 age, 7 life, 8 size (tiles), 9 spin, 10 spinV, 11 mode (0 flake, 1 chip, 2 dot, 3 glint, 4 shard, 5 a puff of cold mist growing as it fades (v557 LA), 6 a light vent vapour (v559 LA)), 12 drag, 13 grav, 14 cx, 15 cy, 16 w (orbit rad/s, 0 none), 17 seed
  const cap = () => (lowFx() ? 170 : NP);
  /* o: { x, y, z, vx, vy, vz, life, size, spin, spinV, mode, drag, grav, cx, cy, w, seed } */
  function emit(o) { if (pn >= cap()) return -1; const i = pn++ * F;
    PA[i] = o.x; PA[i + 1] = o.y; PA[i + 2] = o.z || 0; PA[i + 3] = o.vx || 0; PA[i + 4] = o.vy || 0; PA[i + 5] = o.vz || 0; PA[i + 6] = 0; PA[i + 7] = o.life || 1; PA[i + 8] = o.size || 0.08;
    PA[i + 9] = o.spin || 0; PA[i + 10] = o.spinV || 0; PA[i + 11] = o.mode || 0; PA[i + 12] = o.drag == null ? 1 : o.drag; PA[i + 13] = o.grav == null ? 2 : o.grav; PA[i + 14] = o.cx || 0; PA[i + 15] = o.cy || 0; PA[i + 16] = o.w || 0; PA[i + 17] = o.seed || 0; return pn - 1; }
  function step(dt) { if (!(dt > 0)) return; for (let n = pn - 1; n >= 0; n--) { const i = n * F; PA[i + 6] += dt; if (PA[i + 6] >= PA[i + 7]) { pn--; if (n !== pn) PA.copyWithin(i, pn * F, pn * F + F); continue; }
      const w = PA[i + 16], dk = exp(-PA[i + 12] * dt);
      if (w !== 0) { const dx = PA[i] - PA[i + 14], dy = PA[i + 1] - PA[i + 15], c = cos(w * dt), s = sin(w * dt); PA[i] = PA[i + 14] + dx * c - dy * s; PA[i + 1] = PA[i + 15] + dx * s + dy * c; }
      PA[i + 3] *= dk; PA[i + 4] *= dk; PA[i + 5] = PA[i + 5] * dk - PA[i + 13] * dt; PA[i] += PA[i + 3] * dt; PA[i + 1] += PA[i + 4] * dt; PA[i + 2] += PA[i + 5] * dt; PA[i + 9] += PA[i + 10] * dt;
      if (PA[i + 2] < 0) { PA[i + 2] = 0; PA[i + 5] = PA[i + 13] > 0 ? -PA[i + 5] * 0.25 : 0; PA[i + 3] *= 0.4; PA[i + 4] *= 0.4; PA[i + 10] *= 0.5; } } }
  /* draw them all (sx, sy the camera; Tz px a tile): solid flakes, glints, shards */
  const rmo = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  /* (v559 LA) depth and motion: a particle high in the air drawn a little larger (nearer the eye), fast ones stretched along their screen
     motion into a streak (motion blur), and the larger airborne ones (shards, flakes) casting a soft shade on the floor below them */
  function drawParts(Q, sx, sy, Tz) { const st1 = rmo() ? 1 : 0, lo = lowFx(); let nsh = 0;
    for (let n = 0; n < pn; n++) { const i = n * F, md = PA[i + 11], z = PA[i + 2], s0 = PA[i + 8] * Tz; if (md >= 5 || z < 0.25 || nsh >= (lo ? 10 : 36) || !(md === 4 || (md === 0 && s0 > 2.5))) continue;
      const u = PA[i + 6] / PA[i + 7], fa = min(1, PA[i + 6] / 0.08) * (1 - (u > 0.7 ? (u - 0.7) / 0.3 : 0)); nsh++;
      Q.quad(1188, sx(PA[i]), sy(PA[i + 1]), s0 * (0.7 + 0.25 * min(z, 3)), 0, 0, s0 * (0.7 + 0.25 * min(z, 3)) * FSY, '#FFFFFF', fa * 0.5 / (1 + z * 0.6), 0, 0, 0); }
    for (let n = 0; n < pn; n++) { const i = n * F, u = PA[i + 6] / PA[i + 7], fa = min(1, PA[i + 6] / 0.08) * (1 - (u > 0.7 ? (u - 0.7) / 0.3 : 0)), z = PA[i + 2], X = sx(PA[i]), Y = sy(PA[i + 1]) - z * CE * Tz, dk = 1 + 0.06 * min(z, 4), s = PA[i + 8] * Tz * dk, md = PA[i + 11], sp = PA[i + 9];
      if (md === 4) { shard(Q, X, Y, s, PA[i + 17] | 0, sp, sp * 1.7 + PA[i + 17], 0.5, fa); continue; }
      if (md === 6) { const r = s * (0.7 + 1.1 * u), k = (1 - u) * (1 - u); if (r > 2) { Q.quad(1176, X, Y, r, 0, 0, r, '#FFFFFF', fa * 0.32 * k, PA[i + 17], 0, 0.6); Q.glow(X, Y, r * 0.8, '#EAF8FF', fa * 0.12 * k); } continue; }   /* (v559 LA) a vent's cold vapour: thin, whitened by an added glow, quick to fade */
      if (md === 5) { const r = s * (0.6 + 1.5 * u); if (r > 2) Q.quad(1176, X, Y, r, 0, 0, r, '#FFFFFF', fa * 0.85 * (1 - u * 0.8), PA[i + 17], 0, 1); continue; }
      if (s < 0.6) continue;
      const vX = PA[i + 3] * Tz, vY = (PA[i + 4] - PA[i + 5] * CE) * Tz, vs = hypot(vX, vY), st = min(3.2, 1 + vs * 0.035 / max(1, s * 0.25));   // (screen px/s; the streak about 1/30 s of travel)
      let ux, uy, wx, wy; if (st > 1.15) { const ax = vX / vs, ay = vY / vs; ux = ax * s * st; uy = ay * s * st; wx = -ay * s * 0.8; wy = ax * s * 0.8; } else { const c = cos(sp) * s, sn = sin(sp) * s; ux = c; uy = sn; wx = -sn; wy = c; }
      const fs = st > 1.15 ? 1 / (0.6 + 0.4 * st) : 1;   // (a streak spreads its light thinner)
      if (md === 3) Q.quad(1186, X, Y, ux, uy, wx, wy, '#FFFFFF', fa * fs, 0, PA[i + 17], st1); else Q.quad(1187, X, Y, ux, uy, wx, wy, '#FFFFFF', fa * 0.95 * fs, st > 1.6 && md === 0 ? 2 : md, PA[i + 17], 0); } }
  const clear = () => { pn = 0; };
  /* (v557 LA) a soft glow (the painter's feathered disc), squashed by sy */
  const glow = (Q, X, Y, r, col, a, sy) => { if (r > 1 && a > 0.004) Q.glow(X, Y, r, col, a, sy || 1); };
  return { glow, spire, shard, frost, breath, mist, vortex, ring, dome, tele, charge, column, veil, shade, emit, step, drawParts, raw: { PA, F } /* vNEXT HD: (35c draws them) */, clear, get count() { return pn; }, pc };
})();
if (typeof self !== 'undefined') self.LEVI_ICE = LEVI_ICE;
