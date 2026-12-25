/* ---------- vNEXT · EXODUS, the parting of the sea: the stage ----------
   20g9 keeps every rule of it (when, where, whom, how hard) and says only: begin, step, draw. Here his film (35d), the sea, the walls and the breakers (35d2) and the water, spray and
   sounds of every moment are put together. All loose things have dice of their own; nothing here is known to the rules.
     I 0 he rears and dives, the floor breaks open under him into black clear ice over a deep of stars   II 1.1 his shadow under it, cracks running after him, the ice bulging
     III 1.95 out in a burst of water and slabs, over the whole field, water falling off him, in again   IV 3 two walls of living water rise, he and she stand in the far end between them
     V 4.6 they lean, fall together and freeze at 4.8 (the blow), all stands still                       VI 5.54 one crack; 5.66 everything bursts to snow light, he is gone through it, the floor closes
     begin(o) -> X    step(X, t, dt, live)    ground(E, X) / air(E, X)   (gathered by LEVI_FX into its two layers)    free(X)
   o: { cx, cy (the middle), a, x, y, z, yaw, f, u, P, calm, boss, note, hiss, chime, shake, flash } ---------- */
var LEVI_EXO = (() => {
  if (typeof LEVI_SEA === 'undefined' || !LEVI_SEA || typeof LEVI_FX === 'undefined' || !LEVI_FX || typeof LEVI_FILM === 'undefined' || !LEVI_FILM) return null;
  const { sin, cos, min, max, abs, hypot, floor, exp, PI } = Math, TAU = PI * 2, CE = 0.815, G = 11, Z = LEVI_SEA, P = LEVI_PEN, I = LEVI_ICEHD, { put, grown, glow, mist, flakeAt, rays, hh } = LEVI_FX.kit, { box, quad, along, hoop, PT } = P;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), mix = (a, b, u) => a + (b - a) * u, { ss, bump } = LEVI_FILM, ease = () => (typeof GQ !== 'undefined' && GQ.ease ? GQ.ease() : 1);
  const can = () => LEVI_FX.can() && Z.ready();
  /* the frozen breakers: x from the middle (each has its fellow across), y, size, which, how high its foot may lie under the pet's sight */
  const WAVES = [[2.55, -4.10, 1.75, 0], [4.10, -3.40, 1.60, 2], [3.70, -1.90, 1.25, 1], [4.30, -0.10, 1.20, 0], [4.10, 2.05, 1.05, 2], [4.30, 4.30, 1.15, 1], [7.2, -2.6, 1.6, 2], [7.4, 1.2, 1.45, 0]];

  function begin(o) { const F = LEVI_FILM.begin({ x: o.x - o.cx, y: o.y - o.cy, z: o.z, yaw: o.yaw, f: o.f, u: o.u, P: o.P, calm: o.calm, rise: o.boss ? { x: 0, y: 0, z: 1.9, yaw: o.yaw } : null }); let s = 4711; const X = { F, o, cx: o.cx, cy: o.cy, f: o.f, calm: !!o.calm, boss: !!o.boss, t: 0, parts: [], spl: [], ev: {}, tr: [], ln: [], lnT: 0, lnP: null, fr: null, r: null, d: () => (s = s * 16807 % 2147483647) / 2147483647, end: o.boss ? 7.2 : 99, frame: 0, em: 0 }; X.fr = F.at(0.0001, 0.0001); return X; }
  const free = X => { if (X) { X.parts.length = X.tr.length = X.spl.length = 0; Z.letGo(); } };

  /* ================= moments ================= */
  const add = (X, k, x, y, z, vx, vy, vz, life, s, o) => { if (X.parts.length < 170) X.parts.push(Object.assign({ k, x, y, z, vx, vy, vz, t: 0, life, s, g: 1, r: X.d() * TAU, w: (X.d() - 0.5) * 9, v: (X.d() * 9) | 0, dl: 0 }, o)); };
  /* he goes through the water: k how hard, slabs torn out of the ice, a crown of water, drops */
  function splash(X, p, k, slabs, dir) { const lo = ease() < 0.75 ? 0.6 : 1; X.spl.push({ x: p[0], y: p[1], t: 0, k, sd: X.d() * 40, dir: dir || 0, n: Math.round((9 + 5 * k) * lo) }); for (let i = 0; i < slabs * lo; i++) { const a = X.d() * TAU, v = (0.9 + 2.4 * X.d()) * k; add(X, 'slab', p[0] + cos(a) * 0.5 * k, p[1] + sin(a) * 0.35 * k, 0.1, cos(a) * v + (dir || 0) * 1.2, sin(a) * v * 0.6, (3.6 + 4.6 * X.d()) * Math.sqrt(k), 1.5, (0.55 + 0.85 * X.d()) * (0.6 + 0.4 * k)); }
    for (let i = 0; i < 16 * k * lo; i++) { const a = X.d() * TAU, v = (0.6 + 3.2 * X.d()) * k; add(X, 'drop', p[0] + cos(a) * 0.4 * k, p[1] + sin(a) * 0.3 * k, 0.1, cos(a) * v, sin(a) * v * 0.6, (4.0 + 6.0 * X.d()) * Math.sqrt(k), 1.2, 0.05 + 0.06 * X.d()); }
    for (let i = 0; i < 4 * k; i++) { const a = X.d() * TAU; add(X, 'mist', p[0] + cos(a) * 0.5 * k, p[1] + sin(a) * 0.3 * k, 0.2 + 0.5 * X.d(), cos(a) * 1.2 * k, sin(a) * 0.6 * k, 0.8 + 0.8 * X.d(), 0.9 + 0.5 * X.d(), (0.9 + 0.7 * X.d()) * k, { g: 0 }); } }
  function moments(X, t) { const o = X.o, F = X.F, c = X.calm, once = (n, at, f) => { if (!X.ev[n] && t >= at) { X.ev[n] = 1; if (t < at + 0.5) f(); } }, hs = o.hiss, nt = o.note, ch = o.chime;
    once('rear', 0, () => { try { if (typeof music !== 'undefined' && music.duck) music.duck(0.28, 5.4); } catch (e) {} nt(55, 1.0, 'sine', 0.24, 41); nt(220, 0.8, 'sine', 0.06, 131); });
    if (!c) { once('dive', 0.44, () => { hs(0.35, 0.10, 900); nt(146, 0.35, 'sine', 0.10, 49); });
      once('h1', F.T.h1, () => { splash(X, F.H1, 1.05, 9, 0); o.shake(5, 0.35); nt(41, 1.3, 'sine', 0.40, 28); hs(0.7, 0.26, 1500); hs(0.25, 0.20, 5200); nt(1046, 0.10, 'square', 0.02, 392); });
      once('deep', 1.05, () => { nt(65, 1.0, 'sine', 0.13, 58); nt(98, 1.0, 'sine', 0.05, 82, 0.1); });
      for (let i = 0; i < 4; i++) once('ck' + i, 1.15 + i * 0.19, () => { hs(0.10, 0.10 + 0.03 * i, 4600 + 500 * i); nt(900 + 210 * i, 0.07, 'square', 0.013, 500); });
      once('h2', F.T.h2, () => { splash(X, F.H2, 1.75, 17, -X.f * 0.8); o.shake(9, 0.5); nt(37, 1.2, 'sine', 0.42, 65); hs(1.1, 0.32, 1300); hs(0.3, 0.2, 6000); nt(196, 1.6, 'sine', 0.10, 131, 0.1); nt(294, 1.3, 'sine', 0.05, 196, 0.2); });
      once('h3', F.T.h3, () => { splash(X, F.H3, 1.45, 10, -X.f * 0.5); o.shake(7, 0.4); nt(44, 1.0, 'sine', 0.36, 30); hs(0.9, 0.26, 1500); }); }
    else once('h1', F.T.h1, () => { splash(X, F.H1, 0.6, 3, 0); nt(41, 1.3, 'sine', 0.26, 28); hs(0.7, 0.14, 1500); });
    once('part', 3.0, () => { nt(49, 1.9, 'sine', 0.26, 98); hs(1.7, 0.17, 1100); nt(98, 1.6, 'triangle', 0.045, 196, 0.1); if (!c) o.shake(3, 1.0); });
    once('n', F.T.n, () => { splash(X, F.N, c ? 0.5 : 0.95, c ? 0 : 5, 0); nt(330, 1.3, 'sine', 0.06, 392, 0.1); nt(494, 1.2, 'sine', 0.035, 587, 0.2); });
    once('fall', 4.58, () => hs(0.24, 0.24, 1700));
    once('blow', 4.8, () => { hs(0.10, 0.34, 7000); nt(41, 0.35, 'sine', 0.44, 34); ch(2349, 0.4); if (!c) { o.shake(9, 0.3); o.flash(0.30, '#EAF8FF'); } });   /* then nothing at all */
    once('crack', 5.54, () => { hs(0.09, 0.30, 5400); nt(1568, 0.09, 'square', 0.03, 523); });
    once('burst', 5.66, () => { hs(0.55, 0.26, 6400); ch(2637, 0.3); ch(1976, 0.22); nt(49, 1.1, 'sine', 0.26, 33); if (!c) o.shake(5, 0.35); shatter(X); }); }
  /* every breaker at once: splinters, blocks, and the light of all that snow */
  function shatter(X) { const lo = ease() < 0.75 ? 0.6 : 1, c = X.calm; for (const w of WAVES) for (const s of [-1, 1]) { if (w[0] > 6 && !X.wide) continue; const n = Math.round((c ? 2 : 5) * lo); for (let i = 0; i < n; i++) { const u = X.d(), x = s * (w[0] - (0.2 + 1.2 * u) * w[2]), z = (0.4 + 2.5 * X.d()) * w[2]; add(X, i % 3 ? 'shard' : 'slab', x, w[1], z, s * (X.d() - 0.7) * 3.4, (X.d() - 0.5) * 2.2, 0.5 + 4.2 * X.d(), 0.9 + 0.5 * X.d(), (i % 3 ? 1.0 : 0.6) * (0.7 + 0.8 * X.d()), { g: 0.85, dl: 0.07 * X.d() }); } add(X, 'mist', s * (w[0] - 0.6 * w[2]), w[1], 1.2 * w[2], -s * 0.8, 0, 0.5, 1.0 + 0.4 * X.d(), 1.3 * w[2], { g: 0 }); }
    for (let i = 0; i < (c ? 16 : 46) * lo; i++) add(X, i % 3 ? 'snow' : 'flake', (X.d() - 0.5) * 8.5, -4.6 + 8.5 * X.d(), 0.3 + 4.8 * X.d(), (X.d() - 0.5) * 1.4, (X.d() - 0.5) * 0.7, 0.4 + 1.1 * X.d(), 1.0 + 0.9 * X.d(), i % 3 ? 0.07 + 0.07 * X.d() : 0.16 + 0.16 * X.d(), { g: 0.02 }); }

  function step(X, t, dt, live) { X.t = t; const F = X.F, o = X.o; X.mx = 0;
    if (X.boss && live && F.o.rise) { const q = F.o.rise; q.x = live.x - X.cx; q.y = live.y - X.cy; q.z = live.z; q.yaw = live.yaw; X.mx = ss(6.82, 7.16, t); }
    const fr = X.fr = F.at(t, dt); if (X.mx > 0 && live.P) blend(fr.P, live.P, X.mx); moments(X, t);
    for (let i = X.parts.length - 1; i >= 0; i--) { const p = X.parts[i]; if (p.dl > 0) { p.dl -= dt; continue; } p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= G * p.g * dt; const dr = exp(-(p.g ? 0.35 : 1.6) * dt); p.vx *= dr; p.vy *= dr; if (!p.g) p.vz *= dr; p.r += p.w * dt; if (p.t >= p.life || (p.z < -0.05 && p.g > 0.3)) { if (p.k === 'slab' && p.t < p.life) { X.spl.push({ x: p.x, y: p.y, t: 0, k: 0.22 * p.s, sd: p.r, dir: 0, n: 3 }); } X.parts[i] = X.parts[X.parts.length - 1]; X.parts.pop(); } }
    for (let i = X.spl.length - 1; i >= 0; i--) if ((X.spl[i].t += dt) > 1.5) X.spl.splice(i, 1);
    for (const T0 of X.tr) for (const q of T0.L) q.a += dt; X.tr.forEach(T0 => { while (T0.L.length && T0.L[0].a > 0.62) T0.L.shift(); });
    /* the crack that runs after him under the ice */
    for (const l of X.ln) l.a += dt; while (X.ln.length && X.ln[0].a > 0.95) X.ln.shift(); if (fr.mode === 'under' && t < 2) { X.lnT -= dt; if (X.lnT <= 0) { X.lnT = 0.045; const p = F.on(0.12), q = [p[0] + (X.d() - 0.5) * 0.5, p[1] + (X.d() - 0.5) * 0.36]; if (X.lnP) { X.ln.push({ x0: X.lnP[0], y0: X.lnP[1], x1: q[0], y1: q[1], a: 0, k: 1 }); if (X.d() < 0.75) { const g = X.d() * TAU, l = 0.3 + 0.7 * X.d(); X.ln.push({ x0: q[0], y0: q[1], x1: q[0] + cos(g) * l, y1: q[1] + sin(g) * l * 0.7, a: 0, k: 0.55 }); } } X.lnP = q; } } else X.lnP = null;
    return X; }
  const FL = ['pitch', 'roll', 'bob', 'yaw', 'jaw', 'swim', 'amp', 'stroke', 'flukeBeat', 'turbo', 'reactor', 'frost', 'glow', 'turn', 'vz', 'live', 'wave', 'breath'];
  function blend(A, B, u) { for (const k of FL) if (isFinite(B[k]) && isFinite(A[k])) { let d = B[k] - A[k]; if (k === 'yaw') d -= TAU * Math.round(d / TAU); if (k === 'wave') { A[k] = B[k]; continue; } A[k] += d * u; } if (B.fin) for (let i = 0; i < 2; i++) { A.fin[i] = mix(A.fin[i], B.fin[i], u); A.head[i] = mix(A.head[i], B.head[i], u); } }

  /* ================= drawing ================= */
  const inGround = X => X.fr.mode !== 'gone' && X.t > 3.24 && X.t < 6.14;
  /* he himself, once a frame, into the sea's texture */
  function paint(E, X) { const fr = X.fr, T = E.T, tx = Z.hold(min(1216, 23.5 * X.o.u * T * dev(E.c) * 1.06)); X.r = null; if (!tx) return; if (fr.mode === 'gone') { tx.on = 0; return; } tx.on = 0; const u = (X.live && X.live.u) || X.o.u; X.r = LEVI_HD.draw(E.c, { X: E.sx(X.cx + fr.x), Y: E.sy(X.cy + fr.y), K: u * T * fr.k, P: fr.P, k: 3, alpha: 1, inst: X, into: tx }); trail(E, X); }
  const dev = c => { const m = c && c.getTransform ? c.getTransform() : null; return m ? max(0.25, hypot(m.a, m.b)) : 1; };
  /* water running off fins, flukes, jaw and belly: each point leaves a ribbon that falls behind him */
  function trail(E, X) { const r = X.r, t = X.t, T = E.T, wet = !X.calm && ((t > 1.96 && t < 3.0) || (t > 3.34 && t < 3.95)) && X.fr.mode === 'cut'; if (!r || !r.finTips) return; const L = [r.finTips[0], r.finTips[1], r.flukes[0], r.flukes[1], r.belly, r.fins[0], r.fins[1], r.jawTip], x0 = E.sx(X.cx), y0 = E.sy(X.cy); L.forEach((p, i) => { const q = X.tr[i] || (X.tr[i] = { L: [], w: [0.26, 0.26, 0.34, 0.34, 0.42, 0.30, 0.30, 0.20][i] }); if (wet && p) q.L.push({ x: (p[0] - x0) / T, y: (p[1] - y0) / T, a: 0 }); });
    if (wet && ease() > 0.6) { X.em += 1; const p = L[(X.d() * L.length) | 0]; if (p) add(X, 'drop', (p[0] - x0) / T, 0, -(p[1] - y0) / T / CE, (X.d() - 0.5) * 1.6, 0, 0.5 + X.d(), 0.7, 0.04 + 0.05 * X.d(), { fl: 1 }); } }
  function trails(E, X) { const T = E.T, x0 = E.sx(X.cx), y0 = E.sy(X.cy); for (const q of X.tr) { const L = q.L, n = L.length; if (n < 4) continue; const old = L[0].a; along('jet', min(18, n - 1), u => { const x = u * (n - 1), i = min(n - 2, floor(x)), k = x - i, a = L[i], b = L[i + 1], ag = mix(a.a, b.a, k); PT[0] = x0 + mix(a.x, b.x, k) * T; PT[1] = y0 + (mix(a.y, b.y, k) + 4.6 * ag * ag) * T; }, u => T * q.w * (0.30 + 1.0 * (1 - u) * min(1, old * 2.2)), 0.92, q.w * 37, 6 + n * 0.4, 0.42 + 0.35 * old, 1); } }

  /* a crown of water: sheets thrown out of the hole, each along its own throw (half -1 behind it, 1 before) */
  function crown(E, X, s, half) { const T = E.T, k = s.k, x0 = E.sx(X.cx + s.x), y0 = E.sy(X.cy + s.y), q = Math.sqrt(k); if (half < 0 && s.t < 0.5 && k > 0.4) glow(x0, y0, T * 2.2 * k, 0.55 * (1 - s.t / 0.5), 0.72); for (let i = 0; i < s.n; i++) { const g = (i + 0.7 * hh(i, floor(s.sd))) / s.n * TAU, y = sin(g); if ((y > 0.05) !== (half > 0)) continue; const h = hh(i, 3 + floor(s.sd)), up = (3.4 + 4.8 * h * (i % 3 ? 0.75 : 1.15)) * q, out = (0.45 + 1.15 * hh(i, 9)) * k, life = 2 * up / G, a = min(s.t, life), b = max(0, s.t - 0.30 - 0.12 * h); if (b >= life * 0.97) continue; const r0 = 0.50 * k; along('jet', 9, u => { const m = mix(b, a, u); PT[0] = x0 + (cos(g) * (r0 + out * m) + s.dir * m * 0.9) * T; PT[1] = y0 + (y * (r0 + out * m) * 0.62) * T - max(0, up * m - G * m * m / 2) * CE * T; }, u => T * q * (0.13 + 0.15 * hh(i, 5)) * (1.25 - 0.75 * u) * (1 + s.t * 1.1), 0.95 * (1 - ss(life * 0.7, life, s.t)), s.sd + i * 1.7, 5, 0.10 + 0.62 * cl(s.t / life), 1); }
    if (half > 0 && k > 0.9 && s.t < 0.45) { rays(x0, y0, T * 3.4 * k, 0.7, s.t / 0.45, s.sd % 9, 0.95); } }
  /* the loose things; low: those behind the pet's feet lie in the layer under the monsters */
  function loose(E, X, low, y1) { const T = E.T; for (const p of X.parts) { if (p.dl > 0) { if (p.dl > 0) continue; } if ((p.y < y1 && p.z < 1.2 && p.k !== 'drop') !== low) continue; const x = E.sx(X.cx + p.x), Y0 = E.sy(X.cy + p.y), y = Y0 - p.z * CE * T, u = p.t / p.life, a = min(1, p.t / 0.05) * (1 - ss(0.72, 1, u)); if (p.k === 'slab') put(low ? Y0 : 1e7, I.floe(p.v % 3), x, y, T * p.s * 0.52, 0, a, 1, 0.55 + 0.6 * abs(cos(p.r * 0.7)), p.r); else if (p.k === 'shard') put(low ? Y0 : 1e7, I.shard(p.v % 3), x, y, T * p.s, floor(p.t * 15 + p.v), a); else if (p.k === 'mist') mist(x, y, T * p.s * (0.7 + 1.1 * u), T * p.s * (0.5 + 0.8 * u), 0.85 * a * (1 - 0.6 * u), p.r * 8, u, 0.45, 0.62); else if (p.k === 'flake') flakeAt(x, y, T * p.s * (1 + 0.5 * u), a, p.v % 3, p.r * 0.4); else if (p.k === 'snow') box('mote', x, y, T * p.s, T * p.s, a * 0.95, 0); else { const vx = p.vx, vy = p.vy - p.vz * CE, v = hypot(vx, vy) || 1, l = T * min(0.42, 0.05 + v * 0.032), w = T * p.s; quad('mote', x, y, vx / v * l, vy / v * l, -vy / v * w, vx / v * w, a * 0.85, 0.9); } } }

  /* the breakers: front true: those before the pet */
  function breakers(E, X, front, y1) { const t = X.t; if (t < 4.785 || t > 5.80) return; const T = E.T, g = 0.90 + 0.10 * (1 - Math.pow(1 - cl((t - 4.785) / 0.10), 3)), k0 = X.calm ? 0.62 : 1; for (let i = 0; i < WAVES.length; i++) for (const s of [-1, 1]) { const w = WAVES[i]; if (w[0] > 6 && !X.wide) continue; if ((w[1] >= y1) !== front) continue; const off = 5.66 + 0.10 * hh(i, s + 3), a = t < off ? 1 : 1 - (t - off) / 0.06; if (a <= 0) continue; const x = E.sx(X.cx + s * w[0]), y = E.sy(X.cy + w[1]), v = (w[3] + (s > 0 ? 1 : 0)) % 3; let al = a; if (front && X.pet) { const dx = abs(X.pet[0] - (w[0] * s - s * 0.6)), dy = X.pet[1] - w[1]; if (dx < 1.5 && dy < 0.6 && dy > -3.4) al *= 0.30; } put(y, Z.breaker(v), x, y, T * w[2] * k0, t > 5.54 ? 1 : 0, al, -s * g, g); } }
  /* the walls' numbers at a time */
  function wallsOf(E, X) { const t = X.t, c = X.calm, rise = c ? 0.62 * ss(3.0, 4.3, t) : 1.02 * ss(2.98, 4.05, t) * (1 + 0.03 * sin(t * 6) * ss(3.8, 4.1, t)), f = cl((t - 4.60) / 0.20); return { x: E.sx(X.cx), y: E.sy(X.cy), T: E.T, t, rise, fall: c ? 0.9 * ss(4.2, 4.8, t) : -0.10 * bump(t, 4.26, 4.52, 4.58, 4.62) + f * f, h: 8.6, ice: ss(4.785, 4.81, t), a: (c ? 0.85 : 1) * (1 - ss(4.79, 4.83, t)), pet: X.petS ? [X.petS[0], X.petS[1], E.T * 1.9, X.boss ? 0.72 : 0.62] : null }; }

  function ground(E, X) { const c = E.c, T = E.T, t = X.t, O = [E.sx(X.cx), E.sy(X.cy)], fr = X.fr, cv = c.canvas, d = dev(c); X.wide = cv.width / d > 9.6 * T; { const m = X.me; X.pet = m ? [m.x - X.cx, m.y - X.cy] : null; X.petS = m ? [E.sx(m.x), E.sy(m.y) - T * 0.35] : null; } const y1 = X.pet ? X.pet[1] : 0;
    /* the fight's light falls away */
    { const k = (X.calm ? 0.28 : 0.46) * ss(0.3, 1.1, t) * (1 - ss(5.66, 6.4, t)); if (k > 0.01) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = k; c.fillStyle = '#030A1C'; c.fillRect(0, 0, cv.width, cv.height); c.restore(); } }
    paint(E, X); const open = X.calm ? cl((t - 0.85) / 1.5) : cl((t - F1) / 1.0), H = X.F, under = fr.mode === 'under' ? 1 : 0, sk = H.on(0.10);
    const holes = X.calm ? [[H.H1[0], H.H1[1], 0.55 * ss(0.8, 1.0, t), 1 - ss(1.5, 2.2, t)], null, null, [H.N[0], H.N[1], 0.85 * ss(3.0, 3.3, t), ss(2.95, 3.05, t) * (1 - ss(6.0, 6.5, t))]]
      : [[H.H1[0], H.H1[1], 0.35 + 0.65 * ss(0.58, 0.85, t), ss(0.56, 0.62, t) * (1 - ss(1.25, 1.85, t))], [H.H2[0], H.H2[1], 0.3 + 1.05 * ss(1.92, 2.15, t), ss(1.88, 1.96, t) * (1 - ss(2.75, 3.4, t))], [H.H3[0], H.H3[1], 0.3 + 0.85 * ss(2.70, 2.95, t), ss(2.68, 2.76, t) * (1 - ss(3.4, 4.0, t))], [H.N[0], H.N[1], 0.3 + 0.85 * ss(3.28, 3.6, t), ss(3.24, 3.34, t) * (1 - ss(6.05, 6.5, t))]];
    const zs = max(0, -sk[2]), bk = under ? 0.25 + 0.75 * ss(2.4, 0.5, zs) : 0;
    Z.sea({ x: O[0], y: O[1], T, f: X.f, t, open, close: ss(5.76, 6.72, t), ice: ss(4.79, 4.86, t) * (1 - ss(5.7, 6.1, t)), light: 0.9 * bump(t, 4.78, 4.80, 4.86, 5.3) + 1.3 * bump(t, 5.5, 5.56, 5.62, 5.95) + 0.35 * ss(3, 4, t), px: O[0] / T - 4, py: O[1] / T - 9, bulge: [sk[0], sk[1], 1.75, bk], holes, under });
    /* the crack behind him, his hearts through the ice */
    for (const l of X.ln) { const ax = O[0] + l.x0 * T, ay = O[1] + l.y0 * T, bx = O[0] + l.x1 * T, by = O[1] + l.y1 * T, dx = (bx - ax) / 2, dy = (by - ay) / 2, L = hypot(dx, dy) || 1, w = T * 0.10 * l.k; quad('line', (ax + bx) / 2, (ay + by) / 2, dx * 1.1, dy * 1.1, -dy / L * w, dx / L * w, (1 - l.a / 0.95) * l.k, 1.1, 1.0); }
    if (under && X.r && X.r.reac) { for (const p of X.r.reac) glow(p[0], p[1], T * 0.95, 0.42, 0.45); glow(O[0] + fr.x * T, O[1] + fr.y * T, T * 2.4, 0.16, 0.3); }
    for (const s of X.spl) crown(E, X, s, -1);
    if (inGround(X)) { halo(E, X); Z.body(1); }
    /* the gate: his heart's place for the rules, wherever he is seen: a soft light in the floor */
    if (X.boss && X.live) { const k = ss(0.7, 1.2, t) * (1 - ss(6.5, 7.0, t)), x = E.sx(X.live.x), y = E.sy(X.live.y), pu = 0.75 + 0.25 * sin(t * 5); if (k > 0.01) { glow(x, y, T * 2.0, 0.55 * k * pu, 0.7); hoop('halo', x, y, T * 1.6, T * 0.22, E.fy, t * 0.6, TAU, 0.9 * k, 3, 24, 1.1, 1); box('column', x, y - T * 1.5, T * 0.9, T * 1.7, 0.40 * k * pu, 0.30, 5, 1); } }
    breakers(E, X, false, y1); loose(E, X, true, y1); }
  const F1 = 0.58;
  /* behind her as she sings and parts it */
  function halo(E, X) { const r = X.r, T = E.T, t = X.t; if (!r || !r.halo) return; const k = ss(3.5, 4.0, t) * (1 - ss(4.62, 4.8, t)); if (k < 0.01) return; glow(r.halo[0], r.halo[1], T * 2.6, 0.45 * k, 0.5); for (let i = 0; i < 3; i++) { const m = (t * 0.7 + i / 3) % 1; hoop('halo', r.halo[0], r.halo[1], T * (0.7 + 2.6 * m), T * (0.12 + 0.12 * m), 0.98, i, TAU, k * ss(0, 0.2, m) * (1 - ss(0.6, 1, m)), i * 3 + 2, 22 + 4 * i, 0.9, 0.9); } }

  function air(E, X) { const T = E.T, t = X.t, O = [E.sx(X.cx), E.sy(X.cy)], fr = X.fr, y1 = X.pet ? X.pet[1] : 0;
    if (!inGround(X) && fr.mode !== 'under' && fr.mode !== 'gone') Z.body(1);
    trails(E, X); for (const s of X.spl) crown(E, X, s, 1);
    if (t > 2.95 && t < 4.84) { const W = wallsOf(E, X); Z.walls(W); spray(E, X, W, O); }
    breakers(E, X, true, y1); loose(E, X, false, y1);
    if (t > 4.785 && t < 5.15) { const k = 1 - (t - 4.785) / 0.365; box('glow', O[0], O[1] - T * 2.2, T * 6.4, T * 7.4, (X.calm ? 0.35 : 1) * k * k, 1, 0); if (!X.calm) box('mote', O[0], O[1] - T * 2.2, T * 5.5, T * 8.0, k * k * k * 0.9, 0); }
    if (t > 5.54 && t < 5.80) crackOf(E, X, O, cl((t - 5.54) / 0.05), 1 - ss(5.66, 5.80, t));
    if (t > 5.66 && t < 6.35) { const u = (t - 5.66) / 0.69; box('glow', O[0], O[1] - T * 1.4, T * 6.0, T * 6.4, (X.calm ? 0.35 : 0.85) * (1 - u) * (1 - u), 1, 0); if (!X.calm) box('mote', O[0], O[1] - T * 2.0, T * 5.2, T * 7.0, 0.62 * Math.pow(1 - u, 3), 0); } }
  /* the one crack: from the lips where they met down to the floor */
  const CK = [[0.15, -7.6], [-0.35, -6.3], [0.30, -5.2], [-0.15, -4.1], [0.42, -3.0], [-0.05, -2.0], [0.28, -1.0], [-0.30, 0.1], [0.12, 1.3]];
  function crackOf(E, X, O, g, a) { const T = E.T, n = CK.length - 1; for (let i = 0; i < n; i++) { const u = cl(g * n - i); if (u <= 0) break; const p = CK[i], q = CK[i + 1], dx = (q[0] - p[0]) * T / 2 * u, dy = (q[1] - p[1]) * T / 2 * u, L = hypot(dx, dy) || 1, w = T * 0.42, x = O[0] + p[0] * T + dx, y = O[1] + p[1] * T + dy; quad('line', x, y, dx * 1.08, dy * 1.08, -dy / L * w, dx / L * w, a, 1.1, 1.4); if (i % 2) for (const s of [-1, 1]) { const l = T * (0.40 + 0.55 * hh(i, s + 2)), gx = s * l * u, gy = (0.45 - hh(i, 7)) * l; const M = hypot(gx, gy) || 1; quad('line', O[0] + q[0] * T + gx, O[1] + q[1] * T + gy, gx, gy, -gy / M * w * 0.6, gx / M * w * 0.6, a * 0.8, u * 1.1, 1.1); } } glow(O[0], O[1] - T * 3, T * 3.2, 0.5 * a, 0.75); }
  /* spray along the lips and at the foot of the walls */
  const W3 = [0, 0, 0]; function spray(E, X, W, O) { const T = E.T, n = ease() < 0.75 ? 3 : 5, a0 = W.a * ss(0.1, 0.5, W.rise); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const m = (X.t * 0.9 + i / n + (s > 0 ? 0.13 : 0)) % 1, u = 0.04 + 0.80 * (i + 0.5 * hh(i, s + 4)) / n; Z.wallAt(s, u, 1, W, W3); let x = O[0] + W3[0] * T, y = O[1] + (W3[1] - W3[2] * CE) * T; mist(x - s * m * T * 0.5, y + m * T * 0.7, T * (0.7 + 0.7 * m), T * (0.45 + 0.6 * m), 0.75 * a0 * (1 - m) * ss(0, 0.2, m), i * 7 + s, m, 0.5, 0.6); Z.wallAt(s, u, 0, W, W3); x = O[0] + W3[0] * T; y = O[1] + W3[1] * T; mist(x - s * m * T * 0.35, y - T * 0.12, T * 0.85, T * 0.36, 0.7 * a0 * (1 - m) * ss(0, 0.2, m), i * 5 + s + 20, m, 0.5, 0.6);
      for (let j = 0; j < 2; j++) { const h = hh(i * 3 + j, s + 9), b = (X.t * (1.1 + 0.4 * h) + h) % 1; Z.wallAt(s, cl(u + 0.12 * h), 1, W, W3); x = O[0] + (W3[0] - s * b * (0.5 + 0.8 * h)) * T; y = O[1] + (W3[1] - (W3[2] - 4.5 * b * b) * CE) * T; quad('mote', x, y, -s * T * 0.06, T * (0.08 + 0.16 * b), T * 0.035, 0, a0 * (1 - b) * 0.9, 0.8); } } }
  return { begin, step, ground, air, free, can, WAVES };
})();
if (typeof window !== 'undefined') window.LEVI_EXO = LEVI_EXO;
