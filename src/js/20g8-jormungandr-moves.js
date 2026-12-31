/* ---------- (v495 JA) Jörmungandr, The World Serpent, in a fight: Abyssal Pressure, four powers, Drowned World (20g8b) ----------
   Summoned, Jörmungandr (the Aquarius Anima, 02e key 'aquarius'; its model JORM_GL, 02f9, api in the v495 notes) fights through the Anima
   cycle (20g calls tick / fin / update and the draw hooks below). Water (the game's 'bubble'). The summon rules: 30 s of active time from
   combat-ready (the entrance is not counted), no cooldown on any power (only a power's own animation and its effect's duration), autonomous,
   the ultimate once as its time ends, and it leaves only when the ultimate's last frame is done.
   The rig (v496): the HEAD leads along its real flight path; its path is a position history and every vertebra is that history sampled
   by arc length behind it, so the neck, the body and the tail pass through the same curve the head flew, turns travel down the body and the
   tail keeps its old heading a moment; a travelling wave (lateral, a gentle vertical, a roll) rides on top, longer and slower when slow,
   stronger when fast; the body lengthens as it accelerates and gathers as it slows (a spring: the tail's inertia); dives and climbs are the
   head's; coils are the head swimming the circle. Hovering, the body settles into the model's upright S (and the history is rewritten from
   it). The chest (the laurel) is the anchor a.x, a.y; S.path carries the body to the model (api v3: from the head, else from the chest).
   Each wing pair has its own stroke (rate, depth, delay, role), its own response to speed, acceleration, turns and attacks.
   Abyssal Pressure: +1 (at most 2 a power) from a power's meaningful blows (a beam sweep, a sweep window, a contraction, a collapse that
   hit), max 8, one turbine lit each; at 8 Ocean Sovereignty: +20% Water damage, a 40% stronger pull, an extra pressure wave on the finishing
   blow of every power; Drowned World consumes the stacks (+3.5% each).
     Tidal Lance      it coils, the upper wings lift, the reactor pressurises, the jaw opens, rings form at the mouth, streams from the upper
                      turbines converge: a beam from the real mouth sweeps across the target (its collision the beam's own line, where it is
                      low enough to touch); 1 / 2 / 3 sweeps, lv7 an eight-wing convergence blast.
     Aether Current   all eight wings out, the turbines counter-rotating, it rises and circles over the crowd; eight streams feed a vortex
                      on the floor that drags eligible enemies in, slows and wears them, then collapses into a burst (4 / 6 / 8 s; one at
                      a time: a recast collapses the last).
     Coiling Deluge   wings folded back, a burst from the reactor, the serpent itself loops round the group (or through several groups)
                      and reverses; hits only in each sweep window, once a monster a window, from the body points low enough to touch;
                      1 / 2 / 3 sweeps, lv7 a circular wave detonation.
     World Bind       it rises over the group and coils round it; eight streams raise a cylinder of water that rotates, slows, pulls and
                      wears the enemies inside, contracts (0 / 1 / 2 extra pulses), and implodes into a burst. Pets pass freely.
   Crowd control keeps the game's rules: never a pull on a boss, a stationary monster or a proxy; stuns / slows through hitMon (bosses
   resist). Effects: the FGFX painter (kinds 1120..1131, 20k6h; reuses 24, 25, 130) and JORM_GL.drawParts; without them the powers act in
   full with the game's particles. lowFx thins cosmetics only; reduced motion: no shake, no flash. Pooled FX, no allocation per frame. */
const JORM_MOVES = (() => {
  const { sin, cos, hypot, max, min, abs, exp, pow, atan2, sqrt, floor } = Math, TAU = Math.PI * 2, PI = Math.PI;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u;
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - pow(1 - cl(u), 3);
  const bump = (t, a, b, c, d) => sstep(a, b, t) * (1 - sstep(c, d, t)), ex = (r, dt) => 1 - exp(-r * dt);
  const angD = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
  const FSY = 0.55, BIG = 1.0, EVO = [1, 1, 4, 7], FACE0 = 1.62;
  /* the numbers: damage x P (the pet's attack x ANIMA_POWER[form]) x formK; [a, b, c] by form */
  const CFG = {
    life: 30, enter: 4.2, formK: [1.2, 1.15, 1.0], fight: 1.4, k: 1,
    body: { len: 3.0, fly: 0.2, neck: 0.32, head: 0.32, hover: 0.1, floor: 0.16 },   // (v499 JA: chest 0.2 x size up, head 0.32 (+0.1 hovering), the body on the floor)
    move: { fly: 5.2, cruise: 2.4, acc: 2.2, arrive: 1.4, up: 2.0, maxR: 5.2, maxRy: 3.6, keep: 3.0, keepB: 3.0, keepC: 3.0 },   // (v499 JA: keep 3 tiles from the pet; keepB the head path's no-go disc, keepC the chest's)
    pr: { max: 8, perCast: 2, sov: 1.2, pull: 1.4, ult: 0.035 },
    lance: { n: [1, 2, 3], wind: 0.85, sweep: 0.95, gap: 0.22, arc: 0.6, reach: 8.5, w: 0.55, hit: 1.5, tick: 0.12, tickD: 0.16, imp: 0.38, impR: 1.0, impT: 0.24, conv: 3.0, convR: 3.0, shock: 1.6, shockR: 2.6, rec: 0.45 },
    curr: { dur: [4, 6, 8], R: [2.6, 3.1, 3.6], cast: 1.6, spawn: 0.5, form: 0.6, tick: 0.5, dmg: 0.3, pull: [1.5, 2.1, 2.7], burst: [2.2, 2.6, 3.4], burstR: [2.2, 2.6, 3.2], end: 0.45 },
    del: { n: [1, 2, 3], fold: 0.45, sweep: 1.15, R: 2.0, hit: 1.45, w: 0.8, wave: 0.9, waveR: 2.2, det: 3.0, detR: 4.2, wing: 1.2, wingR: 3.4, rec: 0.55 },
    bind: { R: [1.9, 2.2, 2.5], rise: 0.6, form: 0.6, hold: [2.8, 3.4, 4.0], n: [0, 1, 2], tick: 0.5, dmg: 0.34, pull: 0.6, pulse: 1.0, burst: [3.4, 3.8, 4.6], sov: 0.8, imp: 0.35, rec: 0.5 },
  };
  const COL = { sap: '#2F7BE0', cyan: '#5FD4FF', foam: '#E6F8FF', deep: '#0B2A66', gold: '#E8C26A', white: '#FFFFFF', teal: '#46E0E6', pale: '#BFEFFF' };
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx), rmo = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const GLJ = () => (typeof JORM_GL !== 'undefined' ? JORM_GL : null);
  /* ---- the painter's pictures (Q an open FGFX batch, screen px; kinds 1120..1131 in 20k6h, documented there) ---- */
  const RX = new Float32Array(40), RY = new Float32Array(40), RW = new Float32Array(40), RA = new Float32Array(40);
  const FXP = {
    // a water ribbon along a quadratic curve (x0, y0) -> (cx, cy) -> (x1, y1); widths w0 -> w1 px; sty 0 a current, 1 a thin stream, 2 a wake
    rib(Q, x0, y0, cx, cy, x1, y1, w0, w1, a, spd, col, sty, n) { n = n || 12; if (!(a > 0.01)) return; for (let i = 0; i < n; i++) { const u = i / (n - 1), v = 1 - u; RX[i] = v * v * x0 + 2 * u * v * cx + u * u * x1; RY[i] = v * v * y0 + 2 * u * v * cy + u * u * y1; RW[i] = lerp(w0, w1, u); RA[i] = a; }
      Q.lstrip(1120, n, RX, RY, RW, RA, col || COL.cyan, (spd || 1) + 100 * (sty || 0), 30); },
    strip(Q, n, a, col, spd, sty) { if (n > 1) Q.lstrip(1120, n, RX, RY, RW, RA, col || COL.cyan, (spd || 1) + 100 * (sty || 0), 30); void a; },
    beam(Q, x0, y0, x1, y1, w, pw, seed, a) { const Lf = hypot(x1 - x0, y1 - y0); if (Lf < 2 || !(w > 0.5)) return; const ux = (x1 - x0) / Lf, uy = (y1 - y0) / Lf, c0 = 1.2 * w, c1 = 1.6 * w, hl = (Lf + c0 + c1) / 2, hw = 1.6 * w, cx = x0 + ux * (hl - c0), cy = y0 + uy * (hl - c0);   // (v498 JA: margins round the beam so the shader feathers inside the quad)
      Q.quad(1121, cx, cy, ux * hl, uy * hl, -uy * hw, ux * hw, '#FFFFFF', a == null ? 1 : a, pw, seed || 0, Lf / w); },
    vortex(Q, x, y, R, k, lay, spin, coll, a, sy) { if (R > 3 && a > 0.01) { Q.quad(1131, x, y, R, 0, 0, R * (sy || FSY), '#FFFFFF', a, k, spin, 0); Q.shape(1122, x, y, R, 0, 0, R * (sy || FSY), COL.cyan, a, k + 10 * (lay || 1), spin, coll || 0, 0, 1); } },
    wall(Q, x, y, R, Hh, ris, spin, pr, lay, a) { if (R > 3 && a > 0.01 && ris > 0.005) { const hh = Hh / 2 + R * FSY, E = cl(R * FSY / hh); Q.quad(1123, x, y - Hh / 2, R, 0, 0, hh, COL.cyan, a, floor(E * 999) + min(0.998, ris), spin, min(0.99, pr) + 10 * (lay || 1)); } },
    flood(Q, x, y, R, dry, dep, seed, drain, a, sy) { if (R > 4 && a > 0.01 && dry < 0.995) { Q.quad(1124, x, y, R, 0, 0, R * (sy || FSY), '#FFFFFF', a, dry, dep, seed); Q.quad(1125, x, y, R, 0, 0, R * (sy || FSY), COL.cyan, a, dry, dep, (drain ? -1 : 1) * (0.5 + (seed % 40))); } },
    under(Q, W, Hh, lv, sh, sil, a) { if (a > 0.01) Q.quad(1126, W / 2, Hh / 2, W * 0.56, 0, 0, Hh * 0.56, COL.cyan, a, lv, sh, sil); },
    splash(Q, x, y, w, h, ag, seed, a) { if (h > 2 && a > 0.01 && ag < 1) Q.quad(1127, x, y - h / 2, w / 2, 0, 0, h / 2, '#FFFFFF', a, ag, seed || 0, 1); },
    ring(Q, x, y, R, front, k, sy, seed) { if (R > 2 && k > 0.01) Q.shape(1128, x, y, R, 0, 0, R * (sy == null ? FSY : sy), COL.cyan, 1, front, seed || 0, k, max(0, front * 0.5), 1); },
    drops(Q, x, y, R, ag, seed, mode, dens, a, sy) { if (R > 3 && a > 0.01 && ag < 1) Q.shape(1129, x, y, R, 0, 0, R * (sy == null ? 1 : sy), '#FFFFFF', a, ag, seed || 0, (mode || 0) + 10 * floor(cl(dens == null ? 0.6 : dens) * 9), 0, 1); },
    sigil(Q, x, y, R, draw, turn, k, sy) { if (R > 3 && k > 0.01) Q.shape(1130, x, y, R, 0, 0, R * (sy || FSY), COL.cyan, 1, draw, turn || 0, k, 0, 1); },
    sphere(Q, x, y, r, dens, seed, turn, a) { if (r > 1 && a > 0.01) { Q.quad(24, x, y, r, 0, 0, r, COL.sap, a, dens, seed || 0, turn || 1); Q.glow(x, y, r * 1.6, COL.cyan, 0.35 * a); } },
    stream(Q, x0, y0, x1, y1, w, dens, seed, spd, a) { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L = hypot(dx, dy); if (L > 1 && a > 0.01) Q.quad(25, x0 + dx, y0 + dy, dx, dy, -dy / L * w, dx / L * w, COL.sap, a, dens, seed || 0, spd || 2); },
    crest(Q, x, y, R, tr, k, sy) { if (R > 2 && k > 0.01) Q.quad(130, x, y, R / 0.94, 0, 0, R / 0.94 * (sy || FSY), COL.sap, 1, 0.9, tr, k); },
  };

  function create(H) {
    const X = H.X, me = H.me, g = H.g, T = H.T, ST = H.ST, S = H.S;
    const NMv = () => (typeof self !== 'undefined' && self.NIDHOGG_MOVES) || null;
    const gpu = () => { try { const F = NMv(); return !!(F && F.FGFX && F.FGFX.usable()); } catch (e) { return false; } };
    const glOn = () => { const G = GLJ(); try { return !!(G && G.ok()); } catch (e) { return false; } };
    const fgOpen = c => { const F = NMv().FGFX; F.flush(c); return F.begin(c, null); };
    const fgClose = c => { const F = NMv().FGFX; F.flush(c); F.begin(c, null); };
    // (v498 JA) a power / ultimate layer that throws is skipped for that frame, but said once on the console (tests read it; never silent)
    const WARN = new Set(), wn = (w, e) => { const k = w + ':' + (e && e.message); if (WARN.has(k) || WARN.size > 40) return; WARN.add(k); try { console.warn('Jormungandr ' + w + ': ' + (e && e.message)); } catch (e2) {} };
    const sf = X.sfx || {}, sfx = n => { try { if (sf[n]) sf[n](); } catch (e) {} };
    const note = (f, d, ty, v, f1, dl) => { try { if (sf.note) sf.note(f, d, ty, v, f1, dl); } catch (e) {} }, hiss = (d, v, f, dl) => { try { if (sf.hiss) sf.hiss(d, v, f, dl); } catch (e) {} };
    /* the voice: deep oceanic resonance, turbines, whale-like tones, pressurised release, crystal, waves (05-sfx's notes and noise) */
    const SND = { res() { note(55, 1.6, 'sine', 0.3, 46); note(82.4, 1.3, 'sine', 0.11, 73, 0.05); }, turb() { note(98, 0.5, 'sawtooth', 0.03, 150); },
      whale() { note(250, 1.2, 'sine', 0.09, 165); note(375, 0.9, 'sine', 0.035, 240, 0.2); }, cry() { note(196, 0.55, 'triangle', 0.12, 131); note(147, 0.7, 'sine', 0.09, 98, 0.08); hiss(0.4, 0.09, 900); },
      release() { hiss(0.45, 0.28, 650); note(70, 0.45, 'sine', 0.28, 40); }, crystal() { try { if (sf.chime) sf.chime(1318, 0.45); } catch (e) {} }, impact() { sfx('splash'); note(58, 0.55, 'sine', 0.36, 34); },
      charge(d) { note(196, d, 'sine', 0.09, 784); hiss(d, 0.05, 2400); }, beam(d) { hiss(d, 0.2, 1500); note(110, d, 'sawtooth', 0.035, 98); }, swirl() { hiss(0.5, 0.06, 520); note(98, 0.55, 'sine', 0.045, 104); },
      rise(u) { note(70 + 150 * u, 0.5, 'sine', 0.11, 80 + 170 * u); hiss(0.3, 0.05 + 0.07 * u, 400 + 900 * u); }, sweep() { hiss(0.35, 0.18, 1200); note(160, 0.25, 'square', 0.025, 90); },
      ripple() { try { if (sf.chime) sf.chime(1568, 0.35); } catch (e) {} note(880, 1.1, 'sine', 0.05, 1760, 0.1); } };
    const shk = (m, t) => { if (!rmo()) X.shake(m, t); }, fla = (a, c) => { if (!rmo()) X.flash(a, c); };
    let RS = ((Math.random() * 2147483645) | 0) + 1; const rnd = () => (RS = RS * 16807 % 2147483647) / 2147483647;
    const kOf = a => max(1, min(3, a.k | 0)), LQ = () => (lowFx() ? 0.5 : 1);
    const pwr = a => H.P(a) * CFG.formK[kOf(a) - 1] * CFG.fight;   // (the four powers: a Heavy DPS among the Zodiac Animas; Drowned World has its own numbers, 20g8b)
    const list = () => S.list.filter(a => a.id === 'aquarius');
    const sx = x => X.sx(x), sy = y => X.sy(y);
    const sizeT = a => { const aw = a.st === 'awaken' || a.jrUlt; return ANIMA_SIZE[aw ? 3 : kOf(a)] * (aw ? 1.18 : 1) * BIG; };
    const LV = [], liv = () => { LV.length = 0; for (const m of X.mons) if (!m.dead && !m.under && !m.falling && !(m.fobj && m.forward)) LV.push(m); return LV; };
    const pullable = m => !m.boss && !m.still && !m.fobj && !m.under && !m.dead && !m.falling;
    const FX = [], POOL = [];
    let released = true, VORT = null;
    /* (pooled effects: kind, a world point, a life, and a few numbers; never allocated while a frame plays) */
    function fx(kind, x, y, life, R, k, z, d, cine) { const f = POOL.pop() || {}; f.kind = kind; f.x = x; f.y = y; f.t = 0; f.life = life; f.R = R == null ? 1 : R; f.k = k == null ? 1 : k; f.z = z || 0; f.d = d || 0; f.cine = cine ? 1 : 0; f.s = rnd() * 40; f.a = null; FX.push(f); fxSpawn(f); return f; }
    /* ===== (v532) the water's own particles =====
       droplets that arc and fall (a streak with a bright head and now and then a glint), mist that drifts up and swells, bubbles that rise
       and wobble, foam flecks left on the floor where droplets land, and weightless beads that stream to a point. One pooled typed array,
       aged in real time; capped (a lighter cap under lowFx), and the painter only: the 2D fallback keeps its own effects */
    const JPN = 220, JPF = 11, JPD = new Float32Array(JPN * JPF); let JPC = 0;
    const prn = Math.random;   // (the visuals' own dice: the moves' seeded rolls are left exactly as they were)
    const jcap = () => lowFx() ? 80 : JPN, rndr = Math.round;
    function pt(kind, x, y, z, vx, vy, vz, life, s) { if (JPC >= jcap() || !(x === x && y === y)) return; const j = JPC * JPF; JPD[j] = x; JPD[j + 1] = y; JPD[j + 2] = z; JPD[j + 3] = vx; JPD[j + 4] = vy; JPD[j + 5] = vz; JPD[j + 6] = 0; JPD[j + 7] = life; JPD[j + 8] = s; JPD[j + 9] = kind; JPD[j + 10] = prn(); JPC++; }
    function pDrops(x, y, z, n, sp, up, s) { n = rndr(n * LQ()); for (let i = 0; i < n; i++) { const an = prn() * TAU, v = sp * (0.3 + 0.7 * prn()); pt(0, x, y, z, cos(an) * v, sin(an) * v * 0.8, up * (0.45 + 0.75 * prn()), 0.7 + 0.8 * prn(), (s || 1) * (0.6 + 0.7 * prn())); } }
    function pRing(x, y, z, n, R, sp, up, s) { n = rndr(n * LQ()); const o = prn() * TAU; for (let i = 0; i < n; i++) { const an = o + i / n * TAU + prn() * 0.2, v = sp * (0.8 + 0.4 * prn()); pt(0, x + cos(an) * R, y + sin(an) * R * 0.8, z, cos(an) * v, sin(an) * v * 0.8, up * (0.7 + 0.5 * prn()), 0.9 + 0.6 * prn(), (s || 1) * (0.7 + 0.5 * prn())); } }
    function pMist(x, y, z, n, R, s) { n = max(1, rndr(n * LQ())); for (let i = 0; i < n; i++) { const an = prn() * TAU, d = R * sqrt(prn()); pt(1, x + cos(an) * d, y + sin(an) * d, z, cos(an) * 0.5, sin(an) * 0.4, 0.4 + 0.6 * prn(), 1.0 + 1.0 * prn(), (s || 1) * (0.7 + 0.6 * prn())); } }
    function pBubs(x, y, z, n, R, s) { n = rndr(n * LQ()); for (let i = 0; i < n; i++) { const an = prn() * TAU, d = R * sqrt(prn()); pt(2, x + cos(an) * d, y + sin(an) * d, z, 0, 0, 0.8 + 1.2 * prn(), 0.9 + 0.9 * prn(), (s || 1) * (0.6 + 0.8 * prn())); } }
    function pFoam(x, y, n, R, s) { n = rndr(n * LQ()); for (let i = 0; i < n; i++) { const an = prn() * TAU, d = R * sqrt(prn()); pt(3, x + cos(an) * d, y + sin(an) * d, 0, 0, 0, 0, 1.0 + 0.9 * prn(), (s || 1) * (0.7 + 0.6 * prn())); } }
    function pBead(x, y, z, tx, ty, tz, tt, s) { pt(4, x, y, z, (tx - x) / tt, (ty - y) / tt, (tz - z) / tt, tt, s || 1); }
    const jlight = (x, y, r, a) => { if (X.light) try { X.light(x, y, r, a); } catch (e) {} };
    function jkill(i) { JPC--; if (i !== JPC) JPD.copyWithin(i * JPF, JPC * JPF, JPC * JPF + JPF); }
    function ptStep(dt) { if (!JPC) return; const dr = exp(-1.8 * dt), dz = exp(-0.9 * dt);
      for (let i = JPC - 1; i >= 0; i--) { const j = i * JPF, k = JPD[j + 9]; JPD[j + 6] += dt; if (JPD[j + 6] >= JPD[j + 7]) { jkill(i); continue; }
        if (k === 0) { JPD[j + 5] -= 13 * dt; JPD[j] += JPD[j + 3] * dt; JPD[j + 1] += JPD[j + 4] * dt; JPD[j + 2] += JPD[j + 5] * dt;
          if (JPD[j + 2] <= 0) { const x = JPD[j], y = JPD[j + 1], s = JPD[j + 8], r = JPD[j + 10]; jkill(i); if (r < 0.4) pt(3, x, y, 0, 0, 0, 0, 0.6 + 0.6 * r, s * 0.7); } }
        else if (k === 1) { JPD[j + 3] *= dr; JPD[j + 4] *= dr; JPD[j + 5] *= dz; JPD[j] += JPD[j + 3] * dt; JPD[j + 1] += JPD[j + 4] * dt; JPD[j + 2] += JPD[j + 5] * dt; }
        else if (k === 2) { JPD[j + 2] += JPD[j + 5] * dt; JPD[j] += sin(JPD[j + 6] * 9 + JPD[j + 10] * 20) * 0.5 * dt; }
        else if (k === 4) { JPD[j] += JPD[j + 3] * dt; JPD[j + 1] += JPD[j + 4] * dt; JPD[j + 2] += JPD[j + 5] * dt; } } }
    function ptAir(Q, Tz) { if (!JPC) return;
      for (let i = 0; i < JPC; i++) { const j = i * JPF, k = JPD[j + 9]; if (k === 3) continue; const u = JPD[j + 6] / JPD[j + 7], s = JPD[j + 8], X0 = sx(JPD[j]), Y0 = sy(JPD[j + 1]) - JPD[j + 2] * Tz;
        if (k === 0 || k === 4) { const b = k ? 0.06 : 0.04, X1 = sx(JPD[j] - JPD[j + 3] * b), Y1 = sy(JPD[j + 1] - JPD[j + 4] * b) - (JPD[j + 2] - JPD[j + 5] * b) * Tz, a = k ? sstep(0, 0.25, u) : 1 - u * u;
          Q.rbeam(X1, Y1, X0, Y0, Tz * 0.045 * s + 0.6, k ? COL.cyan : COL.pale, 0.8 * a, 0.05, 1); Q.glow(X0, Y0, Tz * 0.085 * s + 1, COL.foam, 0.85 * a);
          if (JPD[j + 10] > 0.78) Q.star(X0, Y0, Tz * 0.17 * s * (0.55 + 0.45 * sin(JPD[j + 6] * 28 + JPD[j + 10] * 40)), 0.75 * a, '#FFFFFF'); }
        else if (k === 1) Q.spray(X0, Y0, s * Tz * (0.45 + 0.9 * u), COL.pale, 0.32 * (1 - u) * sstep(0, 0.12, u), JPD[j + 10] * 40, 0.4 + 0.6 * u, 0.8);
        else if (k === 2) { const a = sstep(0, 0.1, u) * (1 - sstep(0.75, 1, u)), r = Tz * 0.075 * s + 1; Q.ring(X0, Y0, r, COL.pale, 0.75 * a, r * 0.35); Q.glow(X0 - r * 0.35, Y0 - r * 0.35, r * 0.45, '#FFFFFF', 0.65 * a); } } }
    function ptGround(Q, Tz) { if (!JPC) return; const lo = lowFx();
      for (let i = 0; i < JPC; i++) { const j = i * JPF, k = JPD[j + 9]; const u = JPD[j + 6] / JPD[j + 7], s = JPD[j + 8], X0 = sx(JPD[j]), Y0 = sy(JPD[j + 1]);
        if (k === 3) Q.ripple(X0, Y0, Tz * 0.24 * s * (0.45 + 0.8 * eout(u)), COL.foam, 0.6 * (1 - u), JPD[j + 10] * 30, FSY, 0.16);
        else if (k === 0 && !lo && JPD[j + 8] > 0.95 && JPD[j + 2] > 0.05 && JPD[j + 2] < 2.5) Q.sshadow(X0, Y0, Tz * 0.05 * s + 0.8, Tz * 0.025 * s + 0.4, 0.18 * cl(1 - JPD[j + 2] / 3), '#04101F'); } }
    /* (v532) what the powers keep throwing while they run: beads of water drawn into the mouth through the lance's wind-up, spray, mist and
       foam where the beam strikes, the Deluge's body tearing the floor water up as it swims low, water climbing the Bind's wall and bubbles
       inside it, and the vortex's rim flinging droplets round with it (20 times a second, a handful each; lowFx thins all of it) */
    let JE = 0;
    function jEmit(dt, dtR) { if (!gpu() || !(dtR > 0)) return; JE += dtR; if (JE < 0.05) return; JE = 0;
      for (const a of list()) { const ab = a.jr, A = ab && ab.act; if (!A || A.pre > 0) continue;
        if (A.kind === 'lance') { const C = CFG.lance;
          if (A.t > 0.15 && A.t < C.wind - 0.05) for (let i = 0; i < 2; i++) { const an = prn() * TAU, d = 1.3 + prn() * 0.9; pBead(BM.mx + cos(an) * d, BM.my + sin(an) * d * 0.6, max(0.2, BM.mz + (prn() - 0.35) * d), BM.mx, BM.my, BM.mz, 0.3 + 0.15 * prn(), 0.9); }
          if (BM.on && BM.pw > 0.2) { pDrops(BM.ex, BM.ey, 0.2, 2, 2.2, 5, 0.9); pFoam(BM.ex, BM.ey, 1, 0.6, 1.1); if (prn() < 0.45) pMist(BM.ex, BM.ey, 0.3, 1, 0.5, 1.3); } }
        else if (A.kind === 'bind' && A.ris > 0.1) { const an = prn() * TAU, R = A.rr, h = sizeT(a) * MS() * 0.9 * A.ris;
          pBead(A.cx + cos(an) * R, A.cy + sin(an) * R * 0.8, 0.05, A.cx + cos(an + 0.5 * A.dir) * R, A.cy + sin(an + 0.5 * A.dir) * R * 0.8, h, 0.55, 1.1);
          if (prn() < 0.6) pBubs(A.cx, A.cy, 0.3, 1, R * 0.7, 1); if (prn() < 0.3) pMist(A.cx + cos(an) * R, A.cy + sin(an) * R * 0.8, 0.2, 1, 0.3, 1.2); }
        else if (A.kind === 'del' && ab.Q) { const sp = ab.Q; for (let q = 0; q < 2; q++) { const i = floor(prn() * NB), z = sp[i * 3 + 2]; if (z > 1.0 * MS()) continue; pDrops(sp[i * 3], sp[i * 3 + 1], 0.15, 2, 1.8, 4, 0.9); if (prn() < 0.3) pMist(sp[i * 3], sp[i * 3 + 1], 0.2, 1, 0.3, 1.2); } } }
      const V = VORT; if (V) { const an = prn() * TAU, R = V.R * 0.9, tx = -sin(an) * V.dir, ty = cos(an) * V.dir;
        pt(0, V.x + cos(an) * R, V.y + sin(an) * R * 0.8, 0.2, tx * 3.2 + cos(an) * 0.8, (ty * 3.2 + sin(an) * 0.8) * 0.8, 2.8 + 2 * prn(), 0.8, 1);
        if (prn() < 0.7) pBubs(V.x, V.y, 0.2, 1, R * 0.6, 1.1); if (prn() < 0.25) pMist(V.x, V.y, 0.4, 1, R * 0.6, 1.5); } }
    /* what each pooled effect throws into the air when it starts (the anima's moves, its ultimate and the Aquarius boss share these) */
    function fxSpawn(f) { if (!gpu()) return; const x = f.x, y = f.y, k = f.k || 1, R = f.R || 1;
      switch (f.kind) {
        case 'impact': pDrops(x, y, 0.15, 5 * k, 2.8, 4.6, 0.9); if (prn() < 0.5) pMist(x, y, 0.3, 1, 0.4, 1.1); break;
        case 'spray': pDrops(x, y, 0.15, 5 * R, 2.4 * R, 4.4, 1); pMist(x, y, 0.3, 2, 0.6 * R, 1.2); pFoam(x, y, 3, 0.7 * R); break;
        case 'crest': pRing(x, y, 0.1, 16, R * 0.3, R * 1.3, 4.2, 1.1); pMist(x, y, 0.2, 3, R * 0.5, 1.6); break;
        case 'blast': pDrops(x, y, 0.2, 24 * min(1.5, k), 2.4 * R, 7.5, 1.25); pRing(x, y, 0.1, 14, R * 0.5, R * 1.4, 3.2, 1); pMist(x, y, 0.4, 5, R * 0.6, 2.0); pFoam(x, y, 10, R * 0.9, 1.3); jlight(x, y, R * 1.6, 0.35); break;
        case 'shock': pRing(x, y, 0.05, 12, R * 0.25, R * 1.1, 2.6, 0.9); pMist(x, y, 0.2, 3, R * 0.4, 1.5); jlight(x, y, R, 0.2); break;
        case 'burst': pDrops(x, y, f.z || 0, 14, 3.4, 3.2, 1); pBubs(x, y, f.z || 0, 5, 0.8, 1); break;
        case 'column': pDrops(x, y, 0.2, 10, 1.6, 6, 1); pMist(x, y, 0.3, 3, 0.8, 1.6); break;
      } }

    /* ---- the ultimate (20g8b) ---- */
    let UL = null;
    const H2 = Object.assign({}, H, { parts: { drops: pDrops, ring: pRing, mist: pMist, bubs: pBubs, foam: pFoam, bead: pBead, light: jlight }, pwr0: a => H.P(a), liv, body: a => stOf(a), NB: 34, RX, RY, RW, RA, pp: (L, m, X0, Y0, s, yaw, tilt, a, gl, kind) => pp(L, m, X0, Y0, s, yaw, tilt, a, gl, kind), pose: a => a.jmS, rig: a => stOf(a), kOf, sizeT, anchors: a => anc(a), bodyL: a => bodyLen(a), neckL: a => neckL(a), MS: () => MS(), headAlt: a => headAlt(a), restAlt: a => restAlt(a), mouthW: (a, o) => mouthW(a, o), water: (a, m, d, o) => water(a, m, d, o), pwr, pullable, pull: (m, x, y, v, dt, sw) => pull(m, x, y, v, dt, sw),
      headTo: (a, x, y, z, dt) => headTo(a, x, y, z, dt), steer: (a, dt, x, y, z, v, o) => steer(a, dt, x, y, z, v, o), relax: (a, k) => { stOf(a).relaxT = k; }, floor: (a, k) => { stOf(a).floorT = k; }, pulse: a => { const ab = stOf(a); ab.pulseK = 1; ab.pulseS = 0; }, FXP, CFG, COL, fx, fxl: () => FX, gpu, glOn, fgOpen, fgClose, sfx, SND, shk, fla, rmo, LQ, rnd, W2S: (x, y, z) => W2S(x, y, z), crowd: (x, y, r, rr) => crowd(x, y, r, rr), consume: a => consume(a), lowFx });
    try { if (typeof JORM_ULT !== 'undefined') { UL = JORM_ULT.create(H2); if (UL && UL.warm) setTimeout(() => { try { UL.warm(); } catch (e) {} }, 400); } } catch (e) { UL = null; }
    const ulOn = () => { try { return !!(UL && UL.active()); } catch (e) { return false; } };

    /* ---- Water blows, Abyssal Pressure ---- */
    function water(a, m, d, o) { if (!m || m.dead || !(d > 0)) return 0; o = o || {}; const ab = a && a.jr, k = ab && ab.sov ? CFG.pr.sov : 1;
      const r = H.hit(m, d * k * CFG.k, { el: 'bubble', jr: 1, noCrit: o.noCrit, big: o.big, kb: m.boss ? 0 : o.kb, stun: o.stun, chill: o.chill, noText: o.noText, dot: o.tick, noAggro: o.tick, flat: o.flat });
      if (ab) ab.dealt += r || 0; return r; }
    function gain(a, A, n) { const ab = a && a.jr; if (!ab || ab.pr >= CFG.pr.max || !(n > 0)) return; if (A) { const room = CFG.pr.perCast - (A.pg || 0); n = min(n, room); if (n <= 0) return; A.pg = (A.pg || 0) + n; }
      ab.pr = min(CFG.pr.max, ab.pr + n); ab.prT = 1; SND.turb();
      if (ab.pr >= CFG.pr.max && !ab.sov) { ab.sov = true; ab.sovT = 0; X.text(a.x, a.y - sizeT(a) * 0.9, 'Ocean Sovereignty', COL.pale, 15, { life: 1.4, max: 1.4 }); fx('sov', a.x, a.y, 1.6, 1, 1, 0, 0); SND.crystal(); SND.whale(); if (!gpu()) X.ring(a.x, a.y, 0.4, 3, 0.6, COL.cyan, 0.3); } }
    function consume(a) { const ab = a && a.jr; if (!ab) return 0; const n = ab.pr; ab.pr = 0; ab.sov = false; return n; }
    /* a monster drawn toward (x, y) (and round it, sw): the game's own mover, so walls hold; never a boss, a stationary one, a proxy */
    function pull(m, x, y, v, dt, sw) { if (!pullable(m)) return; const dx = x - m.x, dy = y - m.y, d = hypot(dx, dy); if (d < 0.25) return; const s = min(d - 0.2, v * dt) / d, w = (sw || 0) * v * dt / d; X.moveEnt(m, dx * s - dy * w, dy * s + dx * w); }
    function crowd(x, y, reach, rr) { const tg = H.near(x, y, reach); if (!tg.length) return null; let best = null, bn = -1;
      for (const m of tg) { let n = 0; for (const q of tg) if (hypot(q.x - m.x, q.y - m.y) < rr) n += q.boss ? 2.5 : 1; if (n > bn) { bn = n; best = m; } }
      let cx = 0, cy = 0, c = 0, boss = false; for (const q of tg) if (hypot(q.x - best.x, q.y - best.y) < rr) { cx += q.x; cy += q.y; c++; if (q.boss) boss = true; }
      return { x: cx / c, y: cy / c, n: c, m: best, boss, all: tg.length }; }
    /* clusters (greedy, rr): up to three centres, the biggest first (for Coiling Deluge's tour of separated groups) */
    const CLU = [{ x: 0, y: 0, n: 0 }, { x: 0, y: 0, n: 0 }, { x: 0, y: 0, n: 0 }];
    function clusters(tg, rr) { let K = 0; const used = new Set();
      while (K < 3) { let best = null, bn = 0; for (const m of tg) { if (used.has(m)) continue; let n = 0; for (const q of tg) if (!used.has(q) && hypot(q.x - m.x, q.y - m.y) < rr) n++; if (n > bn) { bn = n; best = m; } }
        if (!best) break; const C = CLU[K]; C.x = 0; C.y = 0; C.n = 0; for (const q of tg) if (!used.has(q) && hypot(q.x - best.x, q.y - best.y) < rr) { C.x += q.x; C.y += q.y; C.n++; used.add(q); } C.x /= C.n; C.y /= C.n; K++; }
      return K; }

    /* ---- state ---- */
    /* (v496 JA) the rig is head-led: the HEAD flies (steer() for free flight, headTo() for a path a power scripts), its path is kept as a
       position history, and every body point is that history sampled by arc length behind the head; a travelling wave (lateral, vertical,
       roll) rides on top, its amplitude, wavelength and speed from the speed; the body lengthens as it accelerates and gathers as it slows
       (a spring, so the tail carries on a moment); when it hovers, the body relaxes into its upright S (the model's rest coil) and the
       history is rewritten from it, so it moves on from that shape without a jump. The chest (the laurel) is the history point a neck's
       length behind the head: the anchor a.x, a.y sits under it (the 20g glow, the model's origin) */
    const NB = 34, HN = 720;
    const MS = () => { const G = GLJ(); return (G && G.SCALE) || 1; };   // (v496 JA: the model's own size factor, JM applies 1.2 in one place)
    const bodyLen = a => { const o = a.jmOut; return o && o.bodyLenT > 0.5 ? o.bodyLenT : CFG.body.len * sizeT(a) * MS(); };   // chest -> tail, tiles
    const neckL = a => CFG.body.neck * sizeT(a) * MS();
    function stOf(a) {
      if (!a.jr) { const G = GLJ(); let Sx = null; try { Sx = G && G.idle ? G.idle(EVO[kOf(a)], 0) : null; } catch (e) { Sx = null; } a.jmS = Sx || {}; const P = a.jmS;
        P.path = []; for (let i = 0; i < NB; i++) P.path.push([0, 0, 0]); P.pathC = []; P.pathRoll = new Array(NB).fill(0); P.pathMix = 1; P.stretch = 1;
        P.wSpread = [0.8, 0.8, 0.85, 0.85, 0.7, 0.7, 0.75, 0.75]; P.wSweep = [0, 0, 0, 0, 0, 0, 0, 0]; P.wLift = [0, 0, 0, 0, 0, 0, 0, 0]; P.wTwist = [0, 0, 0, 0, 0, 0, 0, 0]; P.spin = [1, 1, 1, 1, 1, 1, 1, 1]; P.tGlow = [0, 0, 0, 0, 0, 0, 0, 0];
        P.wPhase = [0, 0, 0, 0, 0, 0, 0, 0]; P.wBeat = [1, 1, 1, 1, 1, 1, 1, 1]; P.fRot = [0, 0, 0, 0, 0, 0, 0, 0]; P.fFold = [0, 0, 0, 0, 0, 0, 0, 0]; P.headDir = [0, 0.4, -0.2]; P.lanternSwing = { x: 0, y: 0 }; P.pressureK = 0; P.speed = 0; P.accel = 0; P.turn = 0; P.charge = 0; P.chargeTo = 'mouth'; P.chargeLevel = 0; P.machine = 0; P.crest = 0;
        P.look = { x: a.x, y: a.y + 2 }; P.neck = { yaw: 0, pitch: 0, reach: 0 };
        const ab = a.jr = { act: null, last: null, last2: null, ready: false, en: -1, beats: {}, clock: 0, fightT: 0, gap: 0.4, vx: 0, vy: 0, alt: 1, face: FACE0, bank: 0, trS: 0, hd: null,
          dealt: 0, casts: {}, pr: 0, prT: 0, sov: false, sovT: 0, ph: rnd() * 6,
          hx: a.x, hy: a.y, hz: 0.6, hvx: 0, hvy: 0, hvz: 0, hyaw: PI / 2, hsp: 0, wv: rnd() * 6, ax: 0, ay: 0, az: 0, E: 0, Ev: 0, relaxK: 0, relaxT: 0, floorK: 0, floorT: 1, pulseK: 0, pulseS: 0, turnS: 0,
          hist: new Float32Array(HN * 3), hn: 0, hi: 0, P: new Float32Array(NB * 3), Q: new Float32Array(NB * 3), R: new Float32Array(NB * 3), cx0: a.x, cy0: a.y,
          wS: new Float32Array(8).fill(0.1), wW: new Float32Array(8), wL: new Float32Array(8), wT: new Float32Array(8).fill(0.8), wTw: new Float32Array(8), wTl: new Float32Array(8), spinT: new Float32Array(8).fill(1), lit: new Float32Array(8),
          wph: new Float32Array(8), wst: new Float32Array(8), chg: 0, chgL: 0, chgT: 0, chgTo: 'mouth',
          lk: { x: a.x, y: a.y + 2 }, lkOn: 0, jaw: 0, jawT: 0, thr: 0, thrT: 0, rec: 0, cry: 0, reach: 0, reachT: 0, pitchT: 0, react: 0.5, flow: 1, lseq: 0, lseqT: 0, kick: 0, wsc: 1,
          pl: null, wisp: 1.5, tr: null, E2: null };
        for (let i = 0; i < 8; i++) ab.wph[i] = rnd() * 0.6 + (i >> 1) * 1.3;
        seed(a, 'column'); body(a, 0); }
      return a.jr;
    }
    function histPush(ab, x, y, z, force) { const j = ((ab.hi - 1 + HN) % HN) * 3, H0 = ab.hist; if (!force && ab.hn && hypot(x - H0[j], y - H0[j + 1], z - H0[j + 2]) < 0.05) return; const k = ab.hi * 3; H0[k] = x; H0[k + 1] = y; H0[k + 2] = z; ab.hi = (ab.hi + 1) % HN; ab.hn = min(HN, ab.hn + 1); }
    /* a body shape hung from the head (into out, NB points, head first): 'column' straight down to the floor then a turn of coil on it (the
       entrance), 'rest' the neck down to the chest then the model's own upright S (JORM_GL's restT) or, without it, a turtle-drawn S */
    function restShape(a, out, kind) {
      const ab = a.jr, h = sizeT(a) * MS(), nl = neckL(a), Lt = nl + bodyLen(a), seg = Lt / (NB - 1), f = ab.face; let x = ab.hx, y = ab.hy, z = ab.hz;
      if (kind === 'column') { for (let i = 0; i < NB; i++) { const s = i * seg, zz = ab.hz - s; if (zz > 0.15) { out[i * 3] = ab.hx + 0.08 * sin(s * 3); out[i * 3 + 1] = ab.hy; out[i * 3 + 2] = zz; } else { const r = 0.9, th = (0.15 - zz) / r; out[i * 3] = ab.hx + sin(th) * r; out[i * 3 + 1] = ab.hy + (1 - cos(th)) * r * 0.8; out[i * 3 + 2] = 0.15; } } return; }
      const bx = -cos(f) * 0.28, by = -sin(f) * 0.18, bz = -0.94, bl = hypot(bx, by, bz), ci = Math.round(nl / seg);
      for (let i = 0; i <= ci && i < NB; i++) { const u = ci ? i / ci : 0, k = i * seg; out[i * 3] = ab.hx + bx / bl * k + 0.12 * h * sin(PI * u); out[i * 3 + 1] = ab.hy + by / bl * k; out[i * 3 + 2] = ab.hz + bz / bl * k; }
      x = out[ci * 3]; y = out[ci * 3 + 1]; z = out[ci * 3 + 2];
      const RT = a.jmOut && a.jmOut.restT;
      if (RT && RT.length > 2) { let i = ci + 1, acc = 0, lx = 0, ly = 0, lz = -1, px = RT[0][0], py = RT[0][1], pz = RT[0][2];
        for (let j = 1; j < RT.length && i < NB; j++) { const q = RT[j], d = hypot(q[0] - px, q[1] - py, q[2] - pz); if (d > 1e-6) { lx = (q[0] - px) / d; ly = (q[1] - py) / d; lz = (q[2] - pz) / d; }
          while (i < NB && acc + d >= (i - ci) * seg) { const u = d > 1e-6 ? ((i - ci) * seg - acc) / d : 0; out[i * 3] = x + lerp(px, q[0], u) - RT[0][0]; out[i * 3 + 1] = y + lerp(py, q[1], u) - RT[0][1]; out[i * 3 + 2] = max(0.1, z + lerp(pz, q[2], u) - RT[0][2]); i++; }
          acc += d; px = q[0]; py = q[1]; pz = q[2]; }
        for (; i < NB; i++) { const k = i * 3, e = (i - ci) * seg - acc; out[k] = x + px - RT[0][0] + lx * e; out[k + 1] = y + py - RT[0][1] + ly * e; out[k + 2] = max(0.1, z + pz - RT[0][2] + lz * e); } return; }
      for (let i = ci + 1; i < NB; i++) { const s = (i - ci) / (NB - 1 - ci), th = lerp(0.85, 0.06, sstep(0.04, 0.7, s)), ps = PI / 2 + 1.45 * sin(TAU * 0.95 * s - ab.ph * 0.2) + (s > 0.55 ? (s - 0.55) * 6 : 0);
        let dz = -sin(th) * seg; if (z + dz < 0.1) dz = max(-seg * 0.15, 0.1 - z); const hz = sqrt(max(0, seg * seg - dz * dz)); x += hz * cos(ps); y += hz * sin(ps) * 0.82; z = max(0.08, z + dz); out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z; }
    }
    // the history rewritten from a shape (tail first, the head last): the serpent moves on from exactly that shape
    function seedFrom(ab, A) { ab.hn = 0; ab.hi = 0; for (let i = NB - 1; i >= 0; i--) histPush(ab, A[i * 3], A[i * 3 + 1], A[i * 3 + 2], true); }
    function seed(a, kind) { const ab = a.jr; restShape(a, ab.R, kind); seedFrom(ab, ab.R); }
    // the history sampled by arc length behind the head (spacing seg x (1 + E w), w larger toward the tail), into out
    function sampleHist(ab, seg, E, out) { if (!(seg > 0.02)) seg = 0.1; if (!(E > -0.5 && E < 0.5)) E = 0; const Hh = ab.hist; let px = ab.hx, py = ab.hy, pz = ab.hz, acc = 0, i = 1, j = ab.hi - 1, cnt = 0, lx = 0, ly = 0, lz = -1, si = seg * (1 + E * 0.4);
      out[0] = px; out[1] = py; out[2] = pz;
      while (i < NB && cnt < ab.hn) { const k = ((j % HN) + HN) % HN * 3, qx = Hh[k], qy = Hh[k + 1], qz = Hh[k + 2], d = hypot(qx - px, qy - py, qz - pz);
        while (i < NB && acc + d >= si) { const u = d > 1e-6 ? (si - acc) / d : 0; out[i * 3] = lerp(px, qx, u); out[i * 3 + 1] = lerp(py, qy, u); out[i * 3 + 2] = lerp(pz, qz, u); i++; si += seg * (1 + E * (0.4 + 0.9 * i / NB)); }
        acc += d; if (d > 1e-6) { lx = (qx - px) / d; ly = (qy - py) / d; lz = (qz - pz) / d; } px = qx; py = qy; pz = qz; j--; cnt++; }
      for (; i < NB; i++) { const q = (i - 1) * 3; out[i * 3] = out[q] + lx * seg; out[i * 3 + 1] = out[q + 1] + ly * seg; out[i * 3 + 2] = max(0.1, out[q + 2] + min(lz, -0.1) * seg); } }
    /* the body every frame: the history sampled, the hover relaxation, the travelling wave, the recoil pulse, the roll; the chest and S.path */
    const TG = [0, 0, 0];
    function body(a, dt) {
      const ab = a.jr, h = sizeT(a) * MS(), nl = neckL(a), Lt = nl + bodyLen(a), seg = Lt / (NB - 1), P = ab.P, Q = ab.Q, S2 = a.jmS;
      histPush(ab, ab.hx, ab.hy, ab.hz);
      const sp = ab.hsp, spK = cl(sp / 5), along = sp > 0.3 ? (ab.ax * ab.hvx + ab.ay * ab.hvy) / sp : 0;
      if (dt > 0) { const Et = max(-0.07, min(0.09, along * 0.016)), w = 7.5; ab.Ev += (w * w * (Et - ab.E) - 2 * 0.42 * w * ab.Ev) * min(dt, 0.04); ab.E += ab.Ev * min(dt, 0.04); }
      sampleHist(ab, seg, ab.E, P);
      // (v499 JA) the body lies on the floor plane (its curves recede and come toward the camera), only the neck and chest raised: the
      // neck falls from the head to the chest's height, the body from the chest to the floor within ~a neck's length; floorK 0 keeps the
      // flown heights (the entrance's column, the ultimate's coils), eased so it rises and settles smoothly
      ab.floorK += ((ab.floorT == null ? 1 : ab.floorT) - ab.floorK) * ex(ab.floorT > ab.floorK ? 1.6 : 3, dt);
      if (ab.floorK > 0.005) { const zc = restAlt(a), zf = CFG.body.floor * sizeT(a) * MS() * 0.35 + 0.12, fk = ab.floorK;
        for (let i = 1; i < NB; i++) { const s = i * seg, k = i * 3 + 2, zt = s < nl ? lerp(ab.hz, zc, sstep(0, nl, s)) : lerp(zc, zf, sstep(nl, nl * 1.9 + 0.4, s)); P[k] = lerp(P[k], zt, fk); } }
      // hovering: the body settles into its upright S, and the history follows it
      ab.relaxK += (ab.relaxT - ab.relaxK) * ex(ab.relaxT > ab.relaxK ? 1.2 : 5, dt);
      const ci = nl / seg, cI = floor(ci);
      if (ab.relaxK > 0.01 && dt > 0) { restShape(a, ab.R, 'rest'); const R = ab.R, k = 1 - exp(-1.3 * ab.relaxK * dt); for (let i = 1; i < NB; i++) { const w = 0.3 + 0.7 * sstep(cI - 2, cI + 1, i); for (let q = 0; q < 3; q++) P[i * 3 + q] += (R[i * 3 + q] - P[i * 3 + q]) * k * w; } seedFrom(ab, P); }
      // the travelling wave (lateral in the body's own normal, a gentle vertical, a roll), never written into the history
      ab.ph += dt * (1.1 + 2.6 * spK + (ab.act ? 0.4 : 0)); const lam = lerp(6.2, 3.4, spK) * MS(), kw = TAU / lam, Aw = h * (0.055 + 0.085 * spK) * (ab.waveK == null ? 1 : ab.waveK), Av = h * 0.035;
      ab.pulseS += dt * 9 * MS(); ab.pulseK = max(0, ab.pulseK - dt * 1.1);
      const R2 = S2.pathRoll;
      for (let i = 0; i < NB; i++) { const k = i * 3, i0 = max(0, i - 1) * 3, i1 = min(NB - 1, i + 1) * 3, tx = P[i1] - P[i0], ty = P[i1 + 1] - P[i0 + 1], tz = P[i1 + 2] - P[i0 + 2], tl = hypot(tx, ty, tz) || 1;
        let nx = ty / tl, ny = -tx / tl; const nn = hypot(nx, ny); if (nn < 0.25) { nx = 1; ny = 0; } else { nx /= nn; ny /= nn; }
        const s = i * seg, env = sstep(nl * 0.5, nl + 1, s) * (0.55 + 0.6 * s / Lt), ph = kw * s - ab.ph, pul = ab.pulseK * exp(-(((s - ab.pulseS) / (0.1 * Lt + 0.5)) ** 2)) * 0.4 * h;
        const lat = Aw * env * sin(ph) + pul; Q[k] = P[k] + nx * lat; Q[k + 1] = P[k + 1] + ny * lat * 0.85; Q[k + 2] = max(0.08, P[k + 2] + Av * env * sin(0.5 * kw * s - 0.8 * ab.ph) + 0.15 * pul);
        // the roll: banked into its own curve, and a little with the wave
        const ax2 = i > 0 && i < NB - 1 ? (P[i1] - P[k]) * (P[k + 1] - P[i0 + 1]) - (P[i1 + 1] - P[k + 1]) * (P[k] - P[i0]) : 0; if (R2) R2[i] = max(-0.6, min(0.6, ax2 / (seg * seg + 1e-4) * 0.45)) + 0.12 * env * cos(ph); }
      // the chest (the laurel): the anchor
      const u = ci - cI, c0 = min(NB - 1, cI) * 3, c1 = min(NB - 1, cI + 1) * 3, cx = lerp(Q[c0], Q[c1], u), cy = lerp(Q[c0 + 1], Q[c1 + 1], u), cz = lerp(Q[c0 + 2], Q[c1 + 2], u);
      if (dt > 0) { ab.vx += ((cx - ab.cx0) / dt - ab.vx) * ex(8, dt); ab.vy += ((cy - ab.cy0) / dt - ab.vy) * ex(8, dt); } ab.cx0 = cx; ab.cy0 = cy; a.x = cx; a.y = cy; ab.alt = cz; turn(a, dt);
      // to the model: the whole body from the head (api v3) or, the v495 contract, from the chest on
      const v3 = GLJ() && GLJ().API >= 3; S2.pathHead = !!v3; S2.chestS = nl;
      if (v3) { for (let i = 0; i < NB; i++) { const q = S2.path[i]; q[0] = Q[i * 3] - cx; q[1] = Q[i * 3 + 1] - cy; q[2] = Q[i * 3 + 2]; } S2.path.length = NB; }
      else { const PC = S2.pathC; let n = 0; const qq = PC[n] || (PC[n] = [0, 0, 0]); qq[0] = 0; qq[1] = 0; qq[2] = cz; n++; for (let i = cI + 1; i < NB; i++, n++) { const q = PC[n] || (PC[n] = [0, 0, 0]); q[0] = Q[i * 3] - cx; q[1] = Q[i * 3 + 1] - cy; q[2] = Q[i * 3 + 2]; } PC.length = n; S2.path = PC; }
      if (v3 && S2.path !== S2.pathA) { S2.pathA = S2.path; }
    }
    /* ---- flight: the HEAD leads. steer(): free flight toward a point (an arrive speed, a turn rate limit, a weave that writes the S into its
       path, the height on a spring so dives and climbs are led by the head); headTo(): a point on a path a power flies. Targets are kept near
       the pet (an ellipse), clear of it, and inside the view (counting the serpent's height) ---- */
    function setHead(a, x, y, z, dt, vx, vy, vz) { const ab = a.jr; if (dt > 0) { ab.ax += ((vx - ab.hvx) / dt - ab.ax) * ex(6, dt); ab.ay += ((vy - ab.hvy) / dt - ab.ay) * ex(6, dt); ab.az += ((vz - ab.hvz) / dt - ab.az) * ex(6, dt); }
      const sp = hypot(vx, vy), hd = atan2(vy, vx); if (sp > 0.3 && dt > 0) { ab.turnS += (max(-4, min(4, angD(hd, ab.hyaw0 == null ? hd : ab.hyaw0) / dt)) - ab.turnS) * ex(5, dt); ab.hyaw0 = hd; } else ab.turnS *= 1 - ex(3, dt);
      ab.hvx = vx; ab.hvy = vy; ab.hvz = vz; ab.hx = x; ab.hy = y; ab.hz = max(0.3, z); }
    function headTo(a, x, y, z, dt) { const ab = stOf(a); if (!(dt > 0)) return; const vx = (x - ab.hx) / dt, vy = (y - ab.hy) / dt, vz = (z - ab.hz) / dt; ab.hsp += (hypot(vx, vy) - ab.hsp) * ex(10, dt); if (hypot(vx, vy) > 0.2) ab.hyaw = atan2(vy, vx); setHead(a, x, y, z, dt, vx, vy, vz); }
    function clampT(a, tx, ty, alt) { const M = CFG.move;
      { const ox = tx - me.x, oy = ty - me.y, q = hypot(ox / M.maxR, oy / M.maxRy); if (q > 1) { tx = me.x + ox / q; ty = me.y + oy / q; } }
      try { const W = X.W ? X.W() : 0, Hh = X.H ? X.H() : 0, s0 = sx(me.x), kx = sx(me.x + 1) - s0, y0 = sy(me.y), ky = sy(me.y + 1) - y0;
        if (W > 0 && Hh > 0 && kx > 1 && ky > 1) { const xl = me.x + (W * 0.24 - s0) / kx, xr = me.x + (W * 0.76 - s0) / kx, yt = me.y + (Hh * 0.08 + (alt + sizeT(a) * MS() * 0.45) * kx - y0) / ky, yb = me.y + (Hh * 0.7 - y0) / ky;
          if (xl < xr) tx = max(xl, min(xr, tx)); if (yt < yb) ty = max(yt, min(yb, ty)); } } catch (e) {}
      // (v499 JA: the pet's keep-clear distance last, after the view's bounds: the pet's readability wins over the margin)
      { const ox = (tx - me.x) / 1.15, dy = ty - me.y, oy = dy / 0.8 * (dy > 0 ? 1.35 : 1), d = hypot(ox, oy); if (d < M.keep) { if (d > 0.05) { const k = M.keep / d; tx = me.x + (tx - me.x) * k; ty = me.y + dy * k; } else ty = me.y - M.keep * 0.8; } }   // (beside: 3.45 tiles; behind: 2.4; in front: 1.8 x 1/1.35 scaled)
      TG[0] = tx; TG[1] = ty; return TG; }
    function steer(a, dt, tx, ty, tz, vmax, o) {
      const ab = a.jr, M = CFG.move; if (!(dt > 0)) return 0; if (!(o && o.free)) { clampT(a, tx, ty, tz); tx = TG[0]; ty = TG[1];
        // (v499 JA) never across the pet: when the straight way to the target passes within keepB of the pet (in front of it counts more:
        // the wings rise over whatever is behind them on screen), it swims round by a waypoint on the near side of the disc
        const Rk = M.keepB, pm = dy => dy / 0.8 * (dy > 0 ? 1.35 : 1), px = (ab.hx - me.x) / 1.15, py = pm(ab.hy - me.y), qx = (tx - me.x) / 1.15, qy = pm(ty - me.y), vx = qx - px, vy = qy - py, vl2 = vx * vx + vy * vy;
        if (vl2 > 1e-4 && hypot(qx, qy) >= Rk * 0.98) { const u = cl(-(px * vx + py * vy) / vl2), cx = px + vx * u, cy = py + vy * u, cd = hypot(cx, cy);
          if (cd < Rk && u > 0.02 && u < 0.98) { let nx = cx, ny = cy; if (cd < 0.05) { nx = -vy; ny = vx; if (ny > 0) { nx = -nx; ny = -ny; } } const nl = hypot(nx, ny) || 1; tx = me.x + nx / nl * (Rk + 0.8) * 1.15; ty = me.y + ny / nl * (Rk + 0.8) * 0.8; } } }
      const dx = tx - ab.hx, dy = ty - ab.hy, d = hypot(dx, dy); let want = min(vmax, d * M.arrive); if (o && o.swim) want = max(want, o.swim);
      const turnMax = (o && o.turn) || lerp(3.2, 1.7, cl(ab.hsp / 6));
      ab.wv += dt * TAU * max(0.12, ab.hsp / 4.6); const weave = (o && o.weave != null ? o.weave : 0.3) * cl((ab.hsp - 0.5) / 2.5) * sin(ab.wv);
      if (d > 0.04) { const yT = atan2(dy, dx) + weave, dA = angD(yT, ab.hyaw); ab.hyaw += max(-turnMax * dt, min(turnMax * dt, dA)); if (abs(dA) > 1.6 && d < 3) want *= 0.6; }
      const acc = want > ab.hsp ? (o && o.acc) || M.acc * 2.6 : M.acc * 3.2; ab.hsp += max(-acc * dt, min(acc * dt, want - ab.hsp));
      const vx = cos(ab.hyaw) * ab.hsp, vy = sin(ab.hyaw) * ab.hsp, vz = ab.hvz + (7 * (tz - ab.hz) - 4.6 * ab.hvz) * dt;
      setHead(a, ab.hx + vx * dt, ab.hy + vy * dt, ab.hz + vz * dt, dt, vx, vy, vz); return d; }
    function turn(a, dt) { const ab = a.jr, sp = hypot(ab.vx, ab.vy), hd = atan2(ab.vy, ab.vx);
      const tr = sp > 0.6 && ab.hd != null && dt > 0 ? max(-4, min(4, -angD(hd, ab.hd) / dt)) : 0; ab.trS += (tr - ab.trS) * ex(6, dt); if (sp > 0.3) ab.hd = hd;
      ab.bank += (max(-1, min(1, ab.trS * 0.55 * min(1, sp / 3) - ab.turnS * 0.12)) - ab.bank) * ex(4, dt); }
    const restAlt = a => CFG.body.fly * sizeT(a) * MS();   // (the head's cruising height: the chest hangs below it)
    const headAlt = a => sizeT(a) * MS() * (CFG.body.head + CFG.body.hover * (a.jr ? a.jr.relaxK : 1));   // (v499 JA: cobra-like: the head ~1.2-1.6 tiles up, the chest lower, the body along the floor)   // (v496 JA: travelling, the neck lies along the flight, so the head flies at the chest's height; hovering, it rises above it)
    /* between powers: the head swims back and forth over the fight (behind it, up the screen), turning to watch; calm: it hovers by the pet,
       circling its spot slowly (never motionless), the body settling into the upright S */
    function guard(a, dt) {
      const ab = a.jr, dp = hypot(me.x - a.x, me.y - a.y), side = a.side || -1; ab.gcT = (ab.gcT || 0) - dt; if (ab.gcT <= 0) { ab.gcT = 0.5; ab.gc = crowd(me.x, me.y, 9, 2.8); } const c = ab.gc;
      if (dp > 15) { const p = X.walkPoint(me.x + side * 2.4, me.y - 1.6, { r: 0.6, mv: 0, x: me.x, y: me.y }); ab.hx = p.x; ab.hy = p.y; seed(a, 'rest'); return; }
      ab.waveK = 1;
      let P = ab.pl; if (!P || P.t >= P.dur) { P = ab.pl = ab.pl || {}; P.t = 0; P.dur = 3.5 + rnd() * 3; P.dir = rnd() < 0.5 ? -1 : 1; P.R = 3.4 + rnd() * 0.8; P.k = c && rnd() < 0.6 ? 'sway' : 'hover'; P.ox = (rnd() - 0.5) * 0.8; P.oy = (rnd() - 0.5) * 0.5;
        // (v499 JA) its side of the pet: away from the enemies, and away from the screen's edge when the pet is near one; behind / beside
        let sd = c ? (me.x >= c.x ? 1 : -1) : (a.side || -1); try { const W = X.W ? X.W() : 0, xs = sx(me.x); if (W > 0) { if (xs < W * 0.36) sd = 1; else if (xs > W * 0.64) sd = -1; } } catch (e) {} P.sd = sd; P.th0 = -PI / 2 + sd * (0.3 + rnd() * 0.4); }   /* (behind more than beside: the view is narrow in portrait) */
      // (v496 JA) the pet's speed (from its moves): Jörmungandr keeps up with a running pet, and catches up when it falls behind
      if (dt > 0 && ab.pmx != null) { ab.pvx += ((me.x - ab.pmx) / dt - ab.pvx) * ex(4, dt); ab.pvy += ((me.y - ab.pmy) / dt - ab.pvy) * ex(4, dt); } else { ab.pvx = 0; ab.pvy = 0; } ab.pmx = me.x; ab.pmy = me.y; ab.psp = min(12, hypot(ab.pvx, ab.pvy) || 0);
      const vC = max(1, ab.psp * 1.15 + 0.6 * max(0, dp - 3.5)), run = cl((ab.psp - 0.8) / 2), lx = ab.pvx * 0.7 * run, ly = ab.pvy * 0.7 * run, sw = max(0.3, ab.psp * 0.9 * run);   // (running: it leads the pet a little, never slower than it)
      P.t += dt; let cx = me.x, cy = me.y; if (c) { cx = lerp(me.x, c.x, 0.5); cy = lerp(me.y, c.y, 0.5); }
      const hz = headAlt(a) * (1 + 0.06 * sin(ab.clock * 0.9));
      void cx; void cy; if (P.k === 'sway') { const th = P.th0 + P.dir * 0.5 * sin(P.t / P.dur * PI); steer(a, dt, me.x + cos(th) * P.R + lx, me.y + sin(th) * P.R * 0.75 + ly, hz, max(vC, CFG.move.cruise * (dp > 6 ? 1.8 : 1)), { swim: run > 0 ? sw : 0 }); }
      else { const t = ab.clock, sd = P.sd || side, sx2 = me.x + sd * 1.6 + P.ox + 0.4 * sin(t * 0.33), sy2 = me.y - 2.7 + P.oy + 0.3 * sin(t * 0.47 + 1);
        steer(a, dt, sx2 + lx, sy2 + ly, hz, max(vC, CFG.move.cruise * (dp > 6 ? 1.8 : 0.9)), { swim: sw, turn: run > 0.3 ? 0 : 1.1, weave: run > 0.3 ? 0.3 : 0.12 }); }
      ab.relaxT = ab.hsp < 1.3 && ab.psp < 1 ? 1 : 0;
      // (v499 JA) the pet walked into it: the whole serpent (head, body history) slides away until the chest is keepC from the pet
      { const mt = (dx, dy) => hypot(dx / 1.15, dy / 0.8 * (dy > 0 ? 1.35 : 1)), pf = mt(a.x - me.x - (ab.pvx || 0) * 0.35, a.y - me.y - (ab.pvy || 0) * 0.35) < mt(a.x - me.x, a.y - me.y) ? 0.35 : 0, fx0 = me.x + (ab.pvx || 0) * pf, fy0 = me.y + (ab.pvy || 0) * pf, dy0 = a.y - fy0, py = dy0 / 0.8 * (dy0 > 0 ? 1.35 : 1), px = (a.x - fx0) / 1.15, d = hypot(px, py), Rk = CFG.move.keepC;   /* (the nearer of now and 0.35 s ahead) */ if (d < Rk && dt > 0) { const k = (Rk - d) * min(1, dt * 12),   /* (where the pet is going, 0.35 s ahead) */ nx = d > 0.05 ? px / d : (P.sd || side), ny = d > 0.05 ? py / d : -0.5, mx = nx * k * 1.15, my = ny * k * 0.8, Hh = ab.hist;
        for (let i = 0; i < ab.hn; i++) { const q = (((ab.hi - 1 - i) % HN) + HN) % HN * 3; Hh[q] += mx; Hh[q + 1] += my; } ab.hx += mx; ab.hy += my; } }
      ab.wisp -= dt; if (ab.wisp <= 0) { ab.wisp = 1.6 + rnd() * 2.4; const f = fx('wisp', a.x, a.y, 1.2, 1, 1, 0, floor(rnd() * 8)); f.a = a; }
    }

    /* ---- the mind: no cooldowns; it reads the layout (one strong target, a crowd, scattered groups, a tight pack, its vortex, its pressure) ---- */
    const durOf = (kind, k) => kind === 'lance' ? CFG.lance.wind + CFG.lance.n[k - 1] * (CFG.lance.sweep + CFG.lance.gap) + (k >= 3 ? 0.95 : 0) + CFG.lance.rec + 0.4 : kind === 'curr' ? CFG.curr.cast + 0.2
      : kind === 'del' ? CFG.del.fold + CFG.del.n[k - 1] * CFG.del.sweep + (k >= 3 ? 0.8 : 0) + CFG.del.rec : CFG.bind.rise + CFG.bind.form + CFG.bind.hold[k - 1] + CFG.bind.imp + CFG.bind.rec + 0.3;
    function choose(a) {
      const ab = a.jr, k = kOf(a), life = a.life, foes = H.near(me.x, me.y, 10.5), opts = []; if (!foes.length) return null;
      const fit = kd => life > durOf(kd, k) * 0.55, c = crowd(me.x, me.y, 10.5, 2.6), boss = foes.find(m => m.boss), K = clusters(foes, 2.6), vt = VORT && VORT.t < VORT.dur - 1.5;
      let sx2 = 0, sy2 = 0; for (const m of foes) { sx2 += m.x; sy2 += m.y; } sx2 /= foes.length; sy2 /= foes.length; let spread = 0; for (const m of foes) spread = max(spread, hypot(m.x - sx2, m.y - sy2));
      const n = foes.length, sov = ab.sov;
      if (fit('lance')) opts.push({ kind: 'lance', s: 0.5 + (boss ? 0.55 : 0) + (n <= 2 ? 0.4 : 0) + (sov ? 0.15 : 0) + (vt ? 0.15 : 0) });
      if (n >= 3 && !vt && fit('curr')) opts.push({ kind: 'curr', s: 0.3 + 0.06 * min(6, n - 2) + (K >= 2 ? 0.08 : 0) + (spread > 3 ? 0.1 : 0) - (boss && n < 4 ? 0.3 : 0) });
      if (n >= 2 && fit('del')) opts.push({ kind: 'del', s: 0.36 + (K >= 2 ? 0.32 : 0) + 0.05 * min(4, spread) - (vt ? 0.1 : 0) });
      if (c && c.n >= 3 && fit('bind')) opts.push({ kind: 'bind', s: 0.36 + 0.07 * min(6, c.n) + (vt ? 0.32 : 0) + (sov ? 0.15 : 0) });
      // (never a fixed rotation: the last two picks weigh less, a power not yet shown this summon a little more, a little chance on top)
      for (const q of opts) { if (q.kind === ab.last) q.s *= 0.62; else if (q.kind === ab.last2) q.s *= 0.85; if (!ab.casts[q.kind]) q.s += 0.12; q.s += rnd() * 0.14; }
      if (!opts.length) return null; opts.sort((p, q) => q.s - p.s); ab.opts = opts; return opts[0];
    }

    /* ---- the powers ---- */
    let SWP = 1;   // (a sweep's id: a monster's first contact and its ticks are keyed on it, nothing allocated)
    function start(a, kind) {
      const ab = a.jr, k = kOf(a); ab.act = { kind, t: 0, k, pg: 0, pre: 0 }; const A = ab.act; ab.last2 = ab.last; ab.last = kind; ab.casts[kind] = (ab.casts[kind] || 0) + 1; ab.pl = null;
      const foes = H.near(me.x, me.y, 10.5), c = crowd(me.x, me.y, 10.5, 2.6);
      if (kind === 'lance') { const C = CFG.lance, m = foes.find(q => q.boss) || (c ? c.m : foes[0]); A.m = m; A.tx = m ? m.x : a.x + 2; A.ty = m ? m.y : a.y + 2; A.n = C.n[k - 1]; A.dir = rnd() < 0.5 ? -1 : 1; A.imp = 0; A.hitAny = 0; A.sw = -1; A.dm = 0; A.ex = A.tx; A.ey = A.ty;
        A.end = C.wind + A.n * (C.sweep + C.gap) - C.gap + (k >= 3 ? 0.95 : 0) + C.rec;
        const dx = a.x - A.tx, dy = a.y - A.ty, d = hypot(dx, dy) || 1, R = 3.8; A.px = A.tx + dx / d * R; A.py = A.ty + dy / d * R * 0.8 - 0.6; A.pre = min(0.8, 0.2 + hypot(A.px - a.x, A.py - a.y) * 0.12); SND.charge(C.wind + A.pre); }
      else if (kind === 'curr') { const C = CFG.curr; A.cx = c ? c.x : me.x + 2; A.cy = c ? c.y : me.y; A.th = atan2(lerp(a.y, me.y, 0.6) - A.cy, lerp(a.x, me.x, 0.6) - A.cx); A.dir = rnd() < 0.5 ? -1 : 1; A.end = C.cast + 0.2; A.R = C.R[k - 1]; SND.res(); }
      else if (kind === 'del') { const C = CFG.del, K = clusters(foes, 2.6); A.n = C.n[k - 1]; A.G = []; for (let j = 0; j < A.n; j++) { const q = CLU[K ? (K >= 2 ? j % K : 0) : 0]; A.G.push({ x: K ? q.x : me.x + 2, y: K ? q.y : me.y, th: 0, dir: j % 2 ? -1 : 1 }); }
        A.win = 0; A.rv = 0; A.end = C.fold + A.n * C.sweep + (k >= 3 ? 0.8 : 0) + C.rec; A.sx = ab.hx; A.sy = ab.hy; SND.release(); fx('burst', a.x, a.y, 0.8, 1, 1, restAlt(a)); }
      else if (kind === 'bind') { const C = CFG.bind; A.cx = c ? c.x : me.x + 2; A.cy = c ? c.y : me.y; A.R = C.R[k - 1]; A.hold = C.hold[k - 1]; A.nP = C.n[k - 1]; A.tB = C.rise + C.form + A.hold; A.end = A.tB + C.imp + 0.25 + C.rec; A.th = atan2(lerp(a.y, me.y, 0.6) - A.cy, lerp(a.x, me.x, 0.6) - A.cx); A.dir = rnd() < 0.5 ? -1 : 1; A.tick = 0; A.ris = 0; A.rr = A.R; A.pulseK = 0; SND.res(); }
    }
    function endAct(a, quiet) { const ab = a.jr; if (!ab || !ab.act) return; const A = ab.act; ab.act = null; ab.gap = 0.25 + rnd() * 0.25; if (A.kind === 'bind' && !A.done && !quiet) bindBurst(a, A); ab.stK = 1; ab.waveK = 1; ab.chgT = 0; ab.jawT = 0; ab.thrT = 0; ab.reachT = 0; }
    function interrupt(a, quiet) { const ab = a.jr; if (!ab || !ab.act) return; endAct(a, quiet); ab.gap = 0.2; }
    function act(a, dt) {
      const ab = a.jr, A = ab.act, t0 = A.t;
      if (A.pre > 0) { A.pre -= dt; ab.relaxT = 0; steer(a, dt, A.px, A.py, headAlt(a) * 1.05, CFG.move.fly); return; }
      A.t += dt; const t = A.t, cross = x => t0 < x && t >= x;
      if (A.kind === 'lance') lanceStep(a, A, t0, t, dt, cross);
      else if (A.kind === 'curr') currStep(a, A, t0, t, dt, cross);
      else if (A.kind === 'del') delStep(a, A, t0, t, dt, cross);
      else if (A.kind === 'bind') bindStep(a, A, t0, t, dt, cross);
      if (ab.act === A && t >= A.end) endAct(a);
    }
    /* where the mouth is in the world (tiles): the model's mouthT when it gives one, else an estimate from the chest and the heading */
    function mouthW(a, o) { const r = anc(a), ab = a.jr, h = sizeT(a); if (r && r.mouthT && isFinite(r.mouthT.z)) { o.x = a.x + r.mouthT.x; o.y = a.y + r.mouthT.y; o.z = r.mouthT.z; return o; }
      o.x = ab.hx + (ab.lk.x > ab.hx ? 1 : -1) * 0.12 * h * MS(); o.y = ab.hy; o.z = ab.hz; void h; return o; }   // (v496 JA: no anchors: the mouth at the flying head)
    const MW = { x: 0, y: 0, z: 0 }, BM = { mx: 0, my: 0, mz: 0, ex: 0, ey: 0, on: 0, pw: 0 };
    /* Tidal Lance */
    function lanceStep(a, A, t0, t, dt, cross) {
      const ab = a.jr, C = CFG.lance, P0 = pwr(a), k = A.k;
      if (A.m && !A.m.dead) { A.tx = lerp(A.tx, A.m.x, ex(2, dt)); A.ty = lerp(A.ty, A.m.y, ex(2, dt)); }
      ab.lk.x = A.tx; ab.lk.y = A.ty;
      const sw = t < C.wind ? -1 : floor((t - C.wind) / (C.sweep + C.gap)), su = t < C.wind ? 0 : (t - C.wind - sw * (C.sweep + C.gap)) / C.sweep, live = sw >= 0 && sw < A.n && su <= 1;
      // (v496 JA) the head pulls back and up through the wind-up (the neck curving into the attack), lunges a little at each release and
      // swings with the sweep; the body breathes under it (it is never left standing still)
      if (A.bx == null) { clampT(a, ab.hx, ab.hy, ab.hz); const bx0 = lerp(TG[0], me.x, 0.3), by0 = lerp(TG[1], me.y - 0.6, 0.2); clampT(a, bx0, by0, ab.hz); A.bx = TG[0]; A.by = TG[1]; A.bz = ab.hz; }   // (v499 JA: a little nearer the middle: the low body lies out behind the head)   // (where it fires from: kept in the view, the head eased there)
      { const dx = A.tx - A.bx, dy = A.ty - A.by, dl = hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, hh = sizeT(a) * MS(), pb = bump(t, 0.05, C.wind - 0.05, A.end - C.rec, A.end), ln = live ? 0.35 * exp(-su * 4) : 0, sv = live ? sin(A.dir * (sw % 2 ? -1 : 1) * C.arc * (2 * sstep(0, 1, su) - 1)) : 0, bx = 0.12 * hh * sin(t * 1.7);
        headTo(a, lerp(ab.hx, A.bx - ux * hh * (0.42 * pb - ln) - uy * hh * (0.28 * sv + bx), ex(6, dt)), lerp(ab.hy, A.by - uy * hh * (0.42 * pb - ln) + ux * hh * (0.28 * sv + bx), ex(6, dt)), lerp(ab.hz, A.bz + hh * (0.24 * pb - 0.1 * ln), ex(6, dt)), dt); }
      ab.relaxT = 0.55; ab.waveK = 0.7; ab.chgTo = 'mouth'; ab.chgT = t < C.wind ? sstep(0, C.wind, t) : live ? 0.6 : 0;
      mouthW(a, MW); BM.mx = MW.x; BM.my = MW.y; BM.mz = MW.z; BM.on = 0;
      if (cross(0.25)) ab.jawT = 0.9; if (cross(0.3)) ab.thrT = 1; if (cross(0.05)) { ab.lseqT = 1; ab.lseq = 0; }
      if (A.sw >= 0 && !(A.dm & (1 << A.sw)) && (!live || A.sw !== sw)) lanceEnd(a, A, A.sw);
      if (live) { if (A.sw !== sw) { A.sw = sw; A.id = SWP++; A.hit = 0; A.imp = 0; ab.rec = 1; ab.kick = 1; ab.pulseK = 1; ab.pulseS = 0; SND.beam(C.sweep); shk(4, 0.2); }
        const dir = A.dir * (sw % 2 ? -1 : 1), e = sstep(0, 1, su), phi0 = atan2(A.ty - MW.y, A.tx - MW.x), phi = phi0 + dir * C.arc * (2 * e - 1), dt0 = hypot(A.tx - MW.x, A.ty - MW.y);
        let Lb = max(3, min(C.reach, dt0 + 1.3)); if (X.rayLen && !X.blocked(MW.x, MW.y, 0.1, 0)) Lb = min(Lb, X.rayLen(MW.x, MW.y, phi, Lb) + 0.2);
        const ex2 = MW.x + cos(phi) * Lb, ey2 = MW.y + sin(phi) * Lb; A.ex = ex2; A.ey = ey2; BM.ex = ex2; BM.ey = ey2; BM.on = 1; BM.pw = bump(su, 0, 0.08, 0.9, 1) * (1 + 0.2 * (ab.sov ? 1 : 0));
        // the beam's own line: a monster under it where it has come down low enough to touch (its floor projection, and its height there)
        const fx0 = MW.x, fy0 = MW.y, Lx = ex2 - fx0, Ly = ey2 - fy0, LL = Lx * Lx + Ly * Ly || 1;
        for (const m of liv()) { const u = cl(((m.x - fx0) * Lx + (m.y - fy0) * Ly) / LL), qx = fx0 + Lx * u, qy = fy0 + Ly * u, d = hypot(m.x - qx, m.y - qy), z = MW.z * (1 - u);
          if (d > C.w + m.r || z > 1.25 + m.r * 0.6 || u <= 0.02) continue;
          if (m.jrL !== A.id) { m.jrL = A.id; m.jrLT = g.t + C.tick; water(a, m, P0 * C.hit, { kb: 2, big: true }); A.hit++; A.hitAny = 1; }
          else if (g.t >= m.jrLT) { m.jrLT = g.t + C.tick; water(a, m, P0 * C.tickD, { tick: true, noText: false }); } }
        A.imp -= dt; if (A.imp <= 0) { A.imp = C.impT; for (const m of liv()) if (hypot(m.x - ex2, m.y - ey2) < C.impR + m.r) water(a, m, P0 * C.imp, { kb: 1 }); const f = fx('impact', ex2, ey2, 0.7, 1, 0.8 + 0.2 * k); if (!gpu()) X.splash(ex2, ey2, 0.9); void f; }
        }
      if (!live && sw >= 0) { ab.jawT = sw < A.n ? 0.7 : 0.2; }
      if (live) { ab.thrT = 1; ab.jawT = 1; }
      // lv7: the eight streams converge on the target, then the blast
      if (k >= 3) { const tc = C.wind + A.n * (C.sweep + C.gap) - C.gap; A.tc = tc; if (cross(tc + 0.45)) { for (const m of liv()) { const d = hypot(m.x - A.tx, m.y - A.ty); if (d < C.convR + m.r) water(a, m, P0 * C.conv * (1 - 0.35 * cl(d / C.convR)), { kb: 4, big: true }); }
          fx('blast', A.tx, A.ty, 1.4, C.convR, 1.3); SND.impact(); SND.release(); shk(12, 0.45); fla(0.12, '#DDF6FF'); g.hitStop = max(g.hitStop || 0, 0.05); if (!gpu()) X.ring(A.tx, A.ty, 0.4, C.convR, 0.6, COL.cyan, 0.35); } }
      if (cross(A.end - C.rec)) { ab.jawT = 0; ab.thrT = 0; }
    }
    function lanceEnd(a, A, sw) { A.dm |= 1 << sw; const C = CFG.lance, ab = a.jr, ex2 = A.ex, ey2 = A.ey; if (A.hit) gain(a, A, 1); fx('crest', ex2, ey2, 1.0, 1.6, 1);
      if (sw === A.n - 1 && ab.sov) { for (const m of liv()) if (hypot(m.x - ex2, m.y - ey2) < C.shockR + m.r) water(a, m, pwr(a) * C.shock, { kb: 3 }); fx('shock', ex2, ey2, 1.1, C.shockR, 1.2); SND.impact(); shk(7, 0.3); } }
    /* Aether Current */
    function currStep(a, A, t0, t, dt, cross) {
      const ab = a.jr, C = CFG.curr; A.th += A.dir * 2.6 * dt;
      // (v496 JA) the head swims round the vortex high over it; the body follows its circle (no preset coil)
      const R = 2.1, z = headAlt(a) * lerp(1.05, 1.3, sstep(0, 0.8, t)), kx = sstep(0, 0.45, t);
      headTo(a, lerp(ab.hx, lerp(ab.hx, A.cx + cos(A.th) * R, kx), ex(7, dt)), lerp(ab.hy, lerp(ab.hy, A.cy + sin(A.th) * R * 0.85, kx), ex(7, dt)), lerp(ab.hz, z, ex(3, dt)), dt);
      ab.relaxT = 0; ab.lk.x = A.cx; ab.lk.y = A.cy; ab.chgTo = 'turbines'; ab.chgT = bump(t, 0, 0.3, C.cast - 0.3, C.cast);
      if (cross(C.spawn)) { if (VORT) vortEnd(VORT, true); VORT = { a, x: A.cx, y: A.cy, R: C.R[A.k - 1], k: A.k, t: 0, dur: C.dur[A.k - 1], tick: 0, pg: 0, done: 0, s: rnd() * 40, dir: A.dir }; SND.swirl(); }
      if (cross(0.1)) { ab.lseqT = 1; ab.lseq = 0; }
    }
    function vortEnd(V, early) { if (V.done) return; V.done = 1; const a = V.a, C = CFG.curr, R = C.burstR[V.k - 1] * (early ? 0.8 : 1), P0 = pwr(a); let n = 0;
      for (const m of liv()) { const d = hypot(m.x - V.x, m.y - V.y); if (d < R + m.r) { water(a, m, P0 * C.burst[V.k - 1] * (early ? 0.6 : 1) * (1 - 0.3 * cl(d / R)), { kb: 3, big: true }); n++; } }
      if (n) gain(a, V, 1); fx('blast', V.x, V.y, 1.2, R, V.k >= 3 ? 1.3 : 1); SND.impact(); shk(V.k >= 3 ? 10 : 6, 0.35); fla(0.06, '#DDF6FF'); g.hitStop = max(g.hitStop || 0, 0.04); if (!gpu()) X.ring(V.x, V.y, 0.4, R, 0.5, COL.cyan, 0.3);
      if (a.jr && a.jr.sov && !early) { for (const m of liv()) if (hypot(m.x - V.x, m.y - V.y) < CFG.lance.shockR + m.r) water(a, m, P0 * CFG.lance.shock * 0.8, { kb: 2 }); fx('shock', V.x, V.y, 1.1, CFG.lance.shockR, 1); }
      if (VORT === V) VORT = null; }
    function vortStep(V, dt) {
      const C = CFG.curr, a = V.a; V.t += dt; if (!a || !S.list.includes(a)) { VORT = null; return; }
      const grow = sstep(0, C.form, V.t), coll = sstep(V.dur - C.end, V.dur, V.t), R = V.R * grow * (1 - 0.55 * coll), pv = C.pull[V.k - 1] * (a.jr && a.jr.sov ? CFG.pr.pull : 1) * (0.5 + 0.8 * coll);
      for (const m of liv()) { const d = hypot(m.x - V.x, m.y - V.y); if (d < R + 0.6 + m.r) pull(m, V.x, V.y, pv * (0.45 + 0.55 * cl(d / max(0.5, R))), dt, 0.45 * V.dir); }
      V.tick -= dt; if (V.tick <= 0 && V.t > C.form * 0.5) { V.tick = C.tick; let n = 0; const P0 = pwr(a); for (const m of liv()) if (hypot(m.x - V.x, m.y - V.y) < R + m.r) { water(a, m, P0 * C.dmg, { tick: true, chill: true }); n++; }
        if (n >= 3 && !V.big) { V.big = 1; gain(a, V, 1); } V.sn = (V.sn || 0) + 1; if (V.sn % 2 === 0) SND.swirl(); }
      if (V.t >= V.dur) vortEnd(V, false);
    }
    /* Coiling Deluge: the chest flies loops round each group (the body follows its trail); contacts only inside a window */
    const LP = { x: 0, y: 0 };
    function loopAt(A, j, u, R, o) { const G = A.G[j], th = G.th + G.dir * 1.6 * PI * (u - 0.12 * sin(TAU * u) / TAU), r = R * (1 + 0.22 * sin(PI * u)); o.x = G.x + cos(th) * r; o.y = G.y + sin(th) * r * 0.85; return o; }
    function delStep(a, A, t0, t, dt, cross) {
      const ab = a.jr, C = CFG.del, P0 = pwr(a), k = A.k, h = sizeT(a);
      ab.chgTo = 'tail'; ab.chgT = bump(t, 0, C.fold, C.fold + A.n * C.sweep - 0.2, C.fold + A.n * C.sweep) * 0.8;   // (v496 JA: the charge runs down the spine to the tail)
      if (t < C.fold) { ab.relaxT = 0.9; steer(a, dt, ab.hx, ab.hy - 0.3, headAlt(a) * 0.95, 1); A.sx = ab.hx; A.sy = ab.hy; if (cross(C.fold * 0.4)) { ab.kick = 1; ab.react = 1.6; } return; }
      const tw = t - C.fold, j = min(A.n - 1, floor(tw / C.sweep)), u = cl((tw - j * C.sweep) / C.sweep), done = tw >= A.n * C.sweep;
      if (!done) { ab.relaxT = 0; const G = A.G[j];
        if (A.win !== j + 1) { A.win = j + 1; A.wid = SWP++; A.hitW = 0; G.th = atan2(ab.hy - G.y, ab.hx - G.x); SND.sweep(); ab.kick = 1; }
        loopAt(A, j, u, C.R + 0.25 * j, LP); const bl = sstep(0, 0.28, u), x = lerp(A.sx, LP.x, bl), y = lerp(A.sy, LP.y, bl);
        // (v496 JA) the head slithers the loop low and fast; the whole body follows its path and the tail completes the sweep
        headTo(a, lerp(ab.hx, x, ex(16, dt)), lerp(ab.hy, y, ex(16, dt)), lerp(ab.hz, (0.2 * h + 0.12 * sin(PI * u)) * MS() + 0.15, ex(6, dt)), dt); A.sx = ab.hx; A.sy = ab.hy; ab.lk.x = G.x; ab.lk.y = G.y;
        if (u > 0.1 && u < 0.97) { const sp = ab.Q, wM = C.w * MS(); for (const m of liv()) { if (m.jrD === A.wid) continue; for (let i = 0; i < NB; i += 2) { if (sp[i * 3 + 2] > 0.6 * h * MS()) continue; if (hypot(m.x - sp[i * 3], m.y - sp[i * 3 + 1]) < wM + m.r) { m.jrD = A.wid; water(a, m, P0 * C.hit, { kb: 3, big: true }); A.hitW++; fx('spray', m.x, m.y, 0.5, 0.8, 1); break; } } } }
        if (u > 0.82 && !(A.rv & (1 << j))) { A.rv |= 1 << j; ab.kick = 1; const tx = ab.Q[(NB - 1) * 3], ty = ab.Q[(NB - 1) * 3 + 1]; let n = 0;
          for (const m of liv()) if (hypot(m.x - tx, m.y - ty) < C.waveR + m.r) { water(a, m, P0 * C.wave, { kb: 2 }); n++; } fx('crest', tx, ty, 1.0, C.waveR, 1.1); fx('spray', tx, ty, 0.7, 1.4, 1); if (A.hitW || n) gain(a, A, 1); SND.impact(); shk(5, 0.2);
          if (j === A.n - 1 && ab.sov) { for (const m of liv()) if (hypot(m.x - a.x, m.y - a.y) < C.wingR + m.r) water(a, m, P0 * C.wing, { kb: 3 }); const f = fx('wings', a.x, a.y, 1.1, C.wingR, 1); f.a = a; SND.release(); } } }
      else { ab.relaxT = 0.6; steer(a, dt, ab.hx, ab.hy - 0.4, headAlt(a), 2.5); }
      if (k >= 3) { const tD = C.fold + A.n * C.sweep + 0.35; if (cross(tD)) { const G = A.G[A.n - 1]; for (const m of liv()) { const d = hypot(m.x - G.x, m.y - G.y); if (d < C.detR + m.r) water(a, m, P0 * C.det * (1 - 0.35 * cl(d / C.detR)), { kb: 5, big: true }); }
          fx('blast', G.x, G.y, 1.5, C.detR, 1.4); fx('crest', G.x, G.y, 1.3, C.detR * 1.1, 1.3); SND.impact(); shk(12, 0.5); fla(0.1, '#DDF6FF'); g.hitStop = max(g.hitStop || 0, 0.05); if (!gpu()) X.ring(G.x, G.y, 0.4, C.detR, 0.6, COL.cyan, 0.35); } }
    }
    /* World Bind: up over the pack, the body coiled round it, a cylinder of water raised, turned, squeezed, imploded */
    function bindStep(a, A, t0, t, dt, cross) {
      const ab = a.jr, C = CFG.bind, P0 = pwr(a), h = sizeT(a), tH = C.rise + C.form;
      A.ris = sstep(C.rise, tH, t) * (1 - sstep(A.tB, A.tB + C.imp, t)); const sq = 1 - 0.3 * sstep(tH, A.tB, t) - 0.12 * A.pulseK, imp = sstep(A.tB, A.tB + C.imp, t); A.rr = A.R * sq * (1 - 0.75 * imp);
      A.pulseK = max(0, (A.pulseK || 0) - dt * 3);
      A.th += A.dir * (1.0 + 0.7 * sstep(tH, A.tB, t)) * dt; ab.stK = t < A.tB + C.imp ? 1.25 : 1;
      // (v496 JA) the head swims a spiral that tightens as the pressure climbs (each contraction pulls it in), so the body wraps the prison
      // gradually; at the collapse it recoils outward and up, then it swims back to its hover
      const rc = sstep(A.tB + C.imp, A.tB + C.imp + 0.5, t), Rc = max(0.9, A.rr * 1.05 + 0.25 - 0.2 * ab.pr / 8 * sstep(tH, tH + 1, t)) + 1.4 * (1 - sstep(0, tH + 1.0, t)) + 2.2 * rc, hz = lerp(headAlt(a), 0.42 * h * MS() + 0.3, sstep(0, C.rise, t)) + 0.3 * h * rc;
      if (t < A.tB + C.imp + 0.6) { const kx = sstep(0, C.rise, t); headTo(a, lerp(ab.hx, lerp(ab.hx, A.cx + cos(A.th) * Rc, kx), ex(8, dt)), lerp(ab.hy, lerp(ab.hy, A.cy + sin(A.th) * Rc * 0.9, kx), ex(8, dt)), lerp(ab.hz, hz, ex(4, dt)), dt); ab.relaxT = 0; if (cross(A.tB + C.imp)) { ab.pulseK = 1; ab.pulseS = 0; } }
      else { ab.relaxT = 1; steer(a, dt, ab.hx, ab.hy - 0.5, headAlt(a), 2); }
      ab.chgTo = 'turbines'; ab.chgT = bump(t, 0.1, C.rise, C.rise + C.form, C.rise + C.form + 0.4);
      ab.lk.x = A.cx; ab.lk.y = A.cy;
      if (cross(0.1)) { ab.lseqT = 1; ab.lseq = 0; }
      if (t > tH * 0.7 && t < A.tB) { for (const m of liv()) { const d = hypot(m.x - A.cx, m.y - A.cy); if (d < A.rr + 0.4 + m.r) pull(m, A.cx, A.cy, C.pull * (ab.sov ? CFG.pr.pull : 1) * cl(d / A.rr), dt, 0.25 * A.dir); }
        A.tick -= dt; if (A.tick <= 0) { A.tick = C.tick; for (const m of liv()) if (hypot(m.x - A.cx, m.y - A.cy) < A.rr + m.r) water(a, m, P0 * C.dmg, { tick: true, chill: true }); SND.rise(sstep(tH, A.tB, t)); } }
      for (let i = 0; i < A.nP; i++) { const tp = tH + A.hold * (i + 1) / (A.nP + 1); if (cross(tp)) { let n = 0; for (const m of liv()) if (hypot(m.x - A.cx, m.y - A.cy) < A.rr + 0.3 + m.r) { water(a, m, P0 * C.pulse, { kb: 0, stun: 0.25 }); n++; }
          if (n) gain(a, A, 1); A.pulseK = 1; ab.kick = 1; fx('inward', A.cx, A.cy, 0.6, A.rr * 1.4, 1); SND.release(); shk(4, 0.2); } }
      if (cross(A.tB)) { SND.rise(1); SND.whale(); }
      if (cross(A.tB + C.imp)) bindBurst(a, A);
    }
    function bindBurst(a, A) { if (A.done) return; A.done = 1; const C = CFG.bind, P0 = pwr(a), R = A.R + 0.6 + (A.k >= 3 ? 0.8 : 0); let n = 0;
      for (const m of liv()) { const d = hypot(m.x - A.cx, m.y - A.cy); if (d < R + m.r) { water(a, m, P0 * C.burst[A.k - 1] * (1 - 0.3 * cl(d / R)), { kb: 5, big: true }); n++; } }
      if (a.jr && a.jr.sov) for (const m of liv()) if (hypot(m.x - A.cx, m.y - A.cy) < R + 1 + m.r) water(a, m, P0 * C.sov, { kb: 2 });
      if (n) gain(a, A, 1); fx('blast', A.cx, A.cy, 1.5, R, A.k >= 3 ? 1.5 : 1.15); fx('crest', A.cx, A.cy, 1.3, R * 1.2, 1.3); SND.impact(); SND.release(); shk(A.k >= 3 ? 14 : 9, 0.5); fla(0.12, '#DDF6FF'); g.hitStop = max(g.hitStop || 0, 0.05);
      if (!gpu()) { X.ring(A.cx, A.cy, 0.4, R, 0.6, COL.cyan, 0.35); X.splash(A.cx, A.cy, R * 0.6); } }

    /* ---- the pose every frame: the head, the wings, the turbines, the reactor, the lanterns, the energy ---- */
    // per pair: rest spread, the response (1/s), its stagger
    const PAIR = [[0.82, 3.0], [0.88, 3.6], [0.72, 5.0], [0.78, 4.2]];
    // (v496 JA) each pair's stroke: [rate Hz, depth, depth share while hovering, how far acceleration folds it]
    const WPR = [[0.3, 0.5, 0.6, 0.6], [0.4, 0.28, 0.25, 1.0], [0.85, 0.12, 0.35, 0.8], [0.3, 0.2, 0.4, 0.9]];
    function poseOf(a, dt) {
      const ab = stOf(a), P = a.jmS, A = ab.act, t = a.at || 0, h = sizeT(a), inU = ulOn() && a.jrUlt;
      P.t = t; P.lowFx = lowFx(); P.evo = a.st === 'awaken' || a.jrUlt ? 7 : EVO[kOf(a)]; P.wx = a.x; P.wy = a.y; P.fly = ab.alt; P.pathMix = 1; P.pressure = ab.pr; P.sovereign = ab.sov ? 1 : 0;
      // the facing: toward where it swims (kept to the viewer), toward its quarry when it is slow; the bank by its turn rate
      const sp = hypot(ab.vx, ab.vy); let fT = FACE0;
      { const nx = ab.hx - a.x, ny = ab.hy - a.y, nl2 = hypot(nx, ny); if (nl2 > 0.25) { const d = angD(atan2(ny, nx), PI / 2); fT = PI / 2 + max(-1.0, min(1.0, d * 0.75)); } else { const an = atan2(ab.lk.y - a.y, ab.lk.x - a.x), d = angD(an, PI / 2); fT = PI / 2 + max(-0.9, min(0.9, d * 0.55)); } }   // (v496 JA: the chest turns with the neck)
      ab.face += angD(fT, ab.face) * ex(3, dt); P.face = ab.face; P.bank = ab.bank; P.pitch = max(-1, min(1, sp / 6 - 0.15 * (ab.act && ab.act.kind === 'lance' ? 1 : 0)));
      // the head: a lagged aim (never a snap from one monster to the next), the model holds the joint limits
      ab.nfT = (ab.nfT || 0) - dt; if (ab.nfT <= 0) { ab.nfT = 0.25; ab.nf = H.near(a.x, a.y, 9)[0] || null; } const f0 = ab.nf && !ab.nf.dead ? ab.nf : null; if (!A && !inU && ab.hsp > 1.6) { const hv = ab.hsp; ab.lk.x = lerp(ab.lk.x, ab.hx + ab.hvx / hv * 3, ex(4, dt)); ab.lk.y = lerp(ab.lk.y, ab.hy + ab.hvy / hv * 3, ex(4, dt)); } else if (!A && !inU && f0) { ab.lk.x = lerp(ab.lk.x, f0.x, ex(2, dt)); ab.lk.y = lerp(ab.lk.y, f0.y, ex(2, dt)); } else if (!A && !inU && !f0) { ab.lk.x = lerp(ab.lk.x, a.x + cos(ab.face) * 3, ex(1, dt)); ab.lk.y = lerp(ab.lk.y, a.y + 2.5, ex(1, dt)); }
      if (!ab.lkOn) { P.look.x = ab.lk.x; P.look.y = ab.lk.y; ab.lkOn = 1; } P.look.x += (ab.lk.x - P.look.x) * ex(5, dt); P.look.y += (ab.lk.y - P.look.y) * ex(5, dt);
      // (v496 JA) the skull's direction (api v3): along its flight when it travels, toward its quarry when slow, pitched with its climb / dive
      { const hv = ab.hsp, lx = P.look.x - ab.hx, ly = P.look.y - ab.hy, ll = hypot(lx, ly) || 1, kf = cl((hv - 0.6) / 2.5), dx = lerp(lx / ll, cos(ab.hyaw), kf), dy = lerp(ly / ll, sin(ab.hyaw), kf), dz = lerp(-0.35, max(-0.6, min(0.6, ab.hvz / max(hv, 1))), kf), dl = hypot(dx, dy, dz) || 1, HD = P.headDir, k2 = ex(6, dt);
        HD[0] += (dx / dl - HD[0]) * k2; HD[1] += (dy / dl - HD[1]) * k2; HD[2] += (dz / dl - HD[2]) * k2; const hl = hypot(HD[0], HD[1], HD[2]) || 1; HD[0] /= hl; HD[1] /= hl; HD[2] /= hl; }
      // the jaw, the throat, the recoil, the strike reach, the cry
      ab.jaw += (ab.jawT - ab.jaw) * ex(ab.jawT > ab.jaw ? 7 : 4, dt); ab.thr += (ab.thrT - ab.thr) * ex(3, dt); ab.reach += (ab.reachT - ab.reach) * ex(5, dt);
      if (ab.rec > 0) { ab.recV = 1; ab.rec = 0; } ab.recV = max(0, (ab.recV || 0) - dt * 4); P.jaw = ab.jaw; P.throat = ab.thr; P.recoil = ab.recV; P.cry = ab.cry; ab.cry = max(0, ab.cry - dt * 1.5); P.neck.reach = ab.reach; P.neck.pitch = ab.pitchT; P.neck.yaw = 0;
      // the wings: a shape for the model, per-wing spreads / sweeps / lifts eased each at its own rate (staggered), banking corrections
      const W = ab.wT, Wsw = ab.wTw, Wl = ab.wTl, fin = a.st === 'fight' && ab.ready && a.life < 5 ? 1 - max(0, a.life) / 5 : 0; let shape = 'rest', beat = 0.5, scl = 1, spinK = 1 + 0.12 * ab.pr + 0.8 * fin;
      for (let i = 0; i < 8; i++) { W[i] = PAIR[i >> 1][0] + (ab.sov ? 0.1 : 0) + 0.04 * sin(ab.clock * (0.5 + 0.13 * i) + i * 1.7); Wsw[i] = -0.25 * cl(sp / 5); Wl[i] = 0; ab.spinT[i] = spinK; }
      if (A && A.kind === 'lance' && !(A.pre > 0)) { shape = 'beam'; const up = bump(A.t, 0, 0.4, A.end - 0.5, A.end); for (let i = 0; i < 4; i++) { W[i] = lerp(W[i], 0.95, up); Wsw[i] = 0.45 * up; ab.spinT[i] = spinK + 2.5 * up; } for (let i = 4; i < 8; i++) { W[i] = lerp(W[i], 0.6, up); Wl[i] = -0.2 * up; } beat = 0.25; }
      else if (A && A.kind === 'curr') { shape = 'vortex'; for (let i = 0; i < 8; i++) { W[i] = 1; ab.spinT[i] = (spinK + 2.2) * (i % 2 ? -1 : 1); } beat = 0.35; }
      else if (A && A.kind === 'del') { const C = CFG.del, tw = A.t - C.fold, u = tw < 0 ? 0 : (tw % C.sweep) / C.sweep, rev = tw >= 0 && tw < A.n * C.sweep ? bump(u, 0.74, 0.84, 0.95, 1) : 0, fold = sstep(0, C.fold, A.t) * (1 - sstep(C.fold + A.n * C.sweep, A.end - 0.2, A.t));
        shape = rev > 0.3 ? 'spread' : fold > 0.3 ? 'aero' : 'rest'; for (let i = 0; i < 8; i++) { W[i] = lerp(W[i], lerp(0.3, 1, rev), fold); Wsw[i] = lerp(Wsw[i], lerp(-0.85, 0.2, rev), fold); ab.spinT[i] = spinK + 1.5 * fold; } beat = 0.2 + 0.6 * rev; }
      else if (A && A.kind === 'bind') { const C = CFG.bind, on = bump(A.t, 0.1, C.rise + 0.3, A.tB + C.imp, A.end - 0.2); shape = A.t > A.tB && A.t < A.tB + C.imp + 0.2 ? 'contract' : 'spread'; for (let i = 0; i < 8; i++) { W[i] = lerp(W[i], shape === 'contract' ? 0.55 : 1, on); ab.spinT[i] = spinK + 2 * on; } beat = 0.3; }
      // (v499 JA) a power that brings it near the pet folds the wings (the pet stays readable)
      if (A && !inU) { const dy0 = a.y - me.y, dn = hypot(a.x - me.x, dy0 / 0.8 * (dy0 > 0 ? 1.35 : 1)), fk = 1 - sstep(2.4, 4.2, dn); if (fk > 0.01) for (let i = 0; i < 8; i++) { W[i] *= 1 - 0.5 * fk; Wsw[i] -= 0.35 * fk; } }
      // (v499 JA) resting / hovering: the wings partly folded (a heavy coiled pose), spreading again as it moves or attacks
      if (!A && !inU && ab.relaxK > 0.02) for (let i = 0; i < 8; i++) { W[i] *= 1 - 0.38 * ab.relaxK; Wsw[i] -= 0.25 * ab.relaxK; }
      // the last 5 s: the turbines race, the wings lift a little
      if (fin > 0) for (let i = 0; i < 8; i++) W[i] = min(1, W[i] + 0.08 * fin);
      // banking: the outer wings spread, the inner tuck, to steady the body
      for (let i = 0; i < 8; i++) { const sd = i % 2 ? -1 : 1; W[i] = cl(W[i] + 0.14 * ab.bank * sd); Wl[i] += -0.22 * ab.bank * sd; }
      // the entrance: the four pairs unfold in turn (the model's own assembly runs on S.enter)
      let enter = 1; if (ab.en >= 0 && !ab.ready) { const e = ab.en; enter = sstep(1.0, 3.6, e); for (let i = 0; i < 8; i++) { const p = i >> 1, o = [3, 2, 1, 0][p] * 0.22; W[i] *= sstep(2.4 + o, 2.9 + o, e); } shape = e > 3.3 ? 'spread' : 'fold'; beat = 0.2; }
      if (UL && inU && UL.pose) { try { const o = UL.pose(a, P, ab, dt); if (o) { shape = o.shape || shape; beat = o.beat == null ? beat : o.beat; scl = o.scale || scl; enter = o.enter == null ? enter : o.enter; } } catch (e) { wn('ult pose', e); } }
      // (v496 JA) speed, acceleration, climb, turns. The model keeps its own staggered strokes (each pair its pace, the bones lagging one
      // another); JA sets each pair's role on top: the Celestial pair strokes big and slow when it climbs, attacks or speeds, the Horizon
      // pair holds out broad and steady (it answers the turns and the bank), the Abyssal pair makes small quick corrections, the Seraphic
      // pair echoes the Celestial stroke a beat late. Acceleration folds them back (each by its own share), braking spreads them.
      const spd = ab.hsp, spK2 = cl(spd / 5), along = spd > 0.3 ? (ab.ax * ab.hvx + ab.ay * ab.hvy) / spd : 0, accK = cl(along / 6), decK = cl(-along / 6), climb = cl(ab.hvz / 2), atk = A && !(A.pre > 0) ? 1 : 0, ent = ab.en >= 0 && !ab.ready ? 0.3 : 1;
      for (let i = 0; i < 8; i++) { const p = i >> 1, sd = i % 2 ? -1 : 1; W[i] = cl(W[i] - accK * WPR[p][3] * 0.3 + decK * 0.16); Wsw[i] += -0.5 * accK * WPR[p][3] + 0.22 * decK; if (p === 1) { W[i] = cl(W[i] + 0.06 * ab.turnS * sd); Wl[i] += 0.12 * ab.turnS * sd; } ab.spinT[i] += 1.2 * accK * (ab.spinT[i] < 0 ? -1 : 1); }
      const WB = [lerp(0.65, 1.3, max(spK2, climb, atk * 0.9)), lerp(0.6, 1.0, spK2), 1.0, lerp(0.75, 1.15, max(climb, atk * 0.5))];   // (x the model's own pair depths)
      for (let i = 0; i < 8; i++) { const r = PAIR[i >> 1][1] * (1 + 0.12 * (i % 2)); ab.wS[i] += (W[i] - ab.wS[i]) * ex(r, dt); ab.wW[i] += (Wsw[i] - ab.wW[i]) * ex(r * 0.8, dt); ab.wL[i] += (Wl[i] - ab.wL[i]) * ex(r, dt);
        // JA's own layer (wLift): a fast downstroke / slow recovery for the upper pair when it climbs or attacks, the Seraphic pair's late
        // echo of it, the Abyssal pair's small quick corrections; the feather blades pitch with the stroke's speed (fRot) and fold together
        // on acceleration (fFold)
        const p = i >> 1, Wp = WPR[p], fr = Wp[0] * (1 + 0.6 * climb + 0.35 * spK2 + 0.5 * atk * (p < 2 ? 1 : 0.5)) * (1 + 0.04 * (i % 2));
        if (p === 3) ab.wph[i] = ab.wph[i - 6] - 0.95; else ab.wph[i] += dt * TAU * fr;
        // (v496 JA, with JM's close-out contract) the model draws the stroke itself from wPhase x wBeat (wStroke 1: fast downstroke, slow
        // recovery, forearm / hand lag, feather trail); wLift carries posture only: bank, turn, the Abyssal pair's small quick corrections
        const corr = p === 2 ? 0.07 * sin(ab.clock * 3.3 + i * 1.9) + 0.04 * sin(ab.clock * 5.1 + i) : 0;
        P.wSpread[i] = ab.wS[i]; P.wSweep[i] = ab.wW[i]; P.wLift[i] = max(-1, min(1, ab.wL[i] + corr)); P.wTwist[i] = 0.25 * ab.bank * (i % 2 ? -1 : 1); P.wBeat[i] = min(1.5, WB[p] * ent * max(0.3, min(1.6, beat * 2)));
        P.fRot[i] = max(-1, min(1, p === 1 ? 0.15 * ab.turnS * (i % 2 ? -1 : 1) : 0)); P.fFold[i] = cl(accK * WPR[p][3] * 0.7); P.wPhase[i] = ab.wph[i];
        P.spin[i] += (ab.spinT[i] - P.spin[i]) * ex(2.5, dt); ab.lit[i] += (cl(ab.pr - i) - ab.lit[i]) * ex(6, dt); P.tGlow[i] = max(ab.lit[i], 0.35 * fin, A && A.kind === 'lance' && i < 4 ? 0.8 * cl(A.t / 0.6) : 0); }
      { const dp = hypot((a.x - me.x) * 0.8, (a.y - me.y) * 1.4) / h; ab.wsc += ((dp < 0.9 && !inU ? 0.72 + 0.28 * cl(dp / 0.9) : 1) - ab.wsc) * ex(3, dt); }   // (the wings smaller while it is right over the pet: the pet stays in view)
      P.wingShape = shape; P.wingMix = 1; P.wStroke = 1; P.beat = 1; P.wingKick = ab.kick; ab.kick = max(0, ab.kick - dt * 3); P.wScale = scl * ab.wsc;
      // the reactor, the conduits, the laurel, the lanterns
      ab.react = max(0.5 + 0.9 * ab.pr / 8 + 0.8 * fin, ab.react - dt * 1.2); ab.prT = max(0, ab.prT - dt * 1.5);
      const actK = A ? (A.kind === 'lance' ? bump(A.t, 0.1, 0.8, A.end - 0.5, A.end) : 0.6) : 0;
      P.reactorGlow = min(2, ab.react + 0.5 * actK + 0.4 * ab.prT); P.flow = min(3, 0.6 + ab.pr * 0.1 + 1.2 * actK + 1.4 * fin); P.glow = 0.15 + 0.6 * fin + 0.2 * (ab.sov ? 1 : 0); P.heartPulse = 0.4 + 0.4 * actK + 0.3 * fin;
      ab.lseq = ab.lseqT ? min(1, ab.lseq + dt * 0.9) : max(0, ab.lseq - dt * 0.6); if (ab.lseq >= 1) ab.lseqT = 0; P.lanternSeq = ab.lseq; P.lanternGlow = 0.45 + 0.35 * actK + 0.3 * fin;
      P.laurelTilt = 0.06 * sin(ab.clock * 0.7) - 0.12 * ab.bank * 0; P.laurelSpin = 0.1 * ab.bank + 0.05 * sin(ab.clock * 0.41); P.laurelGlow = 0.3 + 0.5 * ab.pr / 8 + 0.3 * actK;
      if (!inU) { P.reactorOpen = 0; P.nucleusRise = 0; P.nucleusScale = 1; P.lanternBeam = 0; P.dissolve = 0; }
      P.floorK = ab.floorK; P.enter = enter; P.alpha = 1; P.faceFree = false;
      // (v496 JA) inputs for the model's secondary mechanics (api v3): acceleration, speed, turn, the lanterns' sway, the charge travelling to
      // its emitter, the machinery's activity, the body's stretch (its acceleration spring x a power's own)
      P.speed = spK2; P.accel = max(-1, min(1, along / 6)); P.turn = max(-1, min(1, ab.turnS / 2)); P.lanternSwing.x = max(-1, min(1, ab.ax / 6)); P.lanternSwing.y = max(-1, min(1, ab.ay / 6)); P.pressureK = cl(ab.pr / 8 * 0.7 + 0.3 * fin);
      if ((ab.chgT || 0) > 0) ab.chg = min(1, ab.chg + dt / 0.55); else ab.chg = max(0, ab.chg - dt * 2.5); ab.chgL += (cl(ab.chgT || 0) - ab.chgL) * ex(5, dt);
      P.charge = ab.chg; P.chargeTo = ab.chgTo; P.chargeLevel = ab.chgL; P.machine = cl(ab.pr / 8 * 0.4 + 0.6 * actK + 0.4 * ab.chgL + 0.3 * fin); P.crest = cl(0.7 * actK + 0.3 * fin + 0.2 * decK);
      P.stretch = (1 + ab.E) * (ab.stK || 1);
      P.ground = !A && !inU && !(ab.en >= 0 && !ab.ready) ? cl(ab.relaxK * ab.floorK) : 0;   // (v499 JA: JM's grounded coil while it rests; travelling, powers, entrance and ultimate follow the path)
      if (UL && inU && UL.pose2) { try { UL.pose2(a, P, ab, dt); } catch (e) { wn('ult pose2', e); } }
    }

    /* ---- the fighter's loop (20g's tick in 'fight'). Its time counts only from combat-ready (the entrance done) ---- */
    function tick(a, dt) {
      const ab = stOf(a); a.feet = true; ab.clock += dt;
      if (!ab.ready) { a.life += dt; if (ab.en >= 0 && ab.en < CFG.enter) { enterFly(a, dt); return; } ab.ready = true; a.life = CFG.life - 1e-6; ab.fightT = 0; }
      else ab.fightT += dt;
      if (me.dead) { interrupt(a); ab.relaxT = 1; steer(a, dt, ab.hx, ab.hy, headAlt(a), 1); return; }
      if (ab.act) { act(a, dt); return; }
      ab.gap -= dt; const ch = ab.gap <= 0 && a.life > 0.6 ? choose(a) : null;
      if (ch) { start(a, ch.kind); act(a, dt); return; }
      guard(a, dt);
    }
    /* (v496 JA) the entrance's flight: the head rises in the column (the body hanging below it), then swims out in an arc; the body
       follows it out of the column and settles into its upright S */
    function enterFly(a, dt) { const ab = a.jr, e = ab.en, x0 = ab.ex0 == null ? ab.hx : ab.ex0, y0 = ab.ey0 == null ? ab.hy : ab.ey0;
      if (e < 3.0) { headTo(a, lerp(ab.hx, x0, ex(4, dt)), lerp(ab.hy, y0, ex(4, dt)), lerp(ab.hz, lerp(0.6, max(headAlt(a) * 2.2, 2.6), sstep(0.8, 3.0, e)), ex(3, dt)), dt); ab.relaxT = 0; ab.floorT = 0; }   // (v499 JA: it rises out of the floor in a column, then lies down on it)
      else { const th = (e - 3.0) * 2.2, sd = a.side || -1; headTo(a, lerp(ab.hx, x0 + sd * sin(th) * 1.3, ex(5, dt)), lerp(ab.hy, y0 - (1 - cos(th)) * 0.7, ex(5, dt)), lerp(ab.hz, headAlt(a), ex(2.5, dt)), dt); ab.relaxT = sstep(3.5, 4.1, e); ab.floorT = 1; } }
    /* ---- the end of its time: Drowned World (20g8b), once ---- */
    function fin(a) { begin(a); }
    function begin(a) { const ab = stOf(a); if (a.jrUlt) return; a.jrUlt = true; interrupt(a); a.hold = true; ab.vx = ab.vy = 0;
      let ok = false; if (UL) { try { ok = !!UL.start(a); } catch (e) { ok = false; } }
      if (!ok) { for (const m of liv()) if (hypot(m.x - a.x, m.y - a.y) < 9 + m.r) water(a, m, pwr(a) * 8, { big: true, noCrit: true }); a.hold = false; a.st = 'leave'; a.lv = 0; } }   // (the ultimate's module missing: one great wave, then it leaves)
    /* ---- the loop (every frame, from 20g's update) ---- */
    function update(dt, dtReal) { if (STG && STG.tail) H2.stage.step(STG.t + dtReal, dtReal); /* v720 HD */
      const L = list();
      for (const a of L) { const ab = stOf(a); a.feet = true;
        if (a.st === 'enter' && a.en >= 0) { if (ab.en < 0) { ab.en = 0; entranceStart(a); } ab.en += dtReal; a.dropZ = 0; a.scale = 1; a.alpha = 1; entranceBeats(a); if (a.en >= 0) enterFly(a, dtReal); }
        else if (ab.en >= 0 && !ab.ready) { ab.en += dtReal; entranceBeats(a); }
        if (a.st === 'awaken' && !a.jrUlt) begin(a);
        if (a.st === 'awaken' || a.jrUlt) a.hold = true;
        if (a.st !== 'fight' && ab.act) interrupt(a); }
      if (UL) { try { UL.update(dt, dtReal); } catch (e) { try { console.warn('Jormungandr ult: ' + (e && e.message)); } catch (e2) {} UL = null; } }
      for (const a of L) { const ab = a.jr; if ((a.st === 'leave' || a.st === 'awaken' || a.st === 'enter') && !ulOn() && !(ab.en >= 0 && !ab.ready)) { ab.relaxT = 1; steer(a, dtReal, ab.hx, ab.hy, headAlt(a), 1, { swim: 0.3, turn: 1.1, weave: 0.12 }); }
        body(a, dtReal); poseOf(a, dtReal);
        const G = GLJ(); if (G && G.solve && (!glOn() || G.hd /* v720 HD: the new body is drawn; the rules go on measuring by the old one's solver */)) { try { const r = G.solve(sx(a.x), sy(a.y), T() * sizeT(a), a.jmS, { tile: T() }); if (r) a.jmOut = r; } catch (e) {} }
        else if (G && G.anchors) { try { const r = G.anchors(a.jmS); if (r) a.jmOut = r; } catch (e) {} }
        trail(a, dtReal); released = false; if (a.jr.sov) a.jr.sovT += dt; }
      if (VORT) vortStep(VORT, dt);
      ptStep(dtReal); jEmit(dt, dtReal);
      for (let i = FX.length - 1; i >= 0; i--) { const f = FX[i]; f.t += f.cine ? dtReal : dt; if (f.t >= f.life) { FX[i] = FX[FX.length - 1]; FX.pop(); f.a = null; POOL.push(f); } }
      if (!L.length && !ulOn()) { if (!released) { released = true; JPC = 0; for (const f of FX) { f.a = null; POOL.push(f); } FX.length = 0; cleanup(); } }   // (Jörmungandr gone: its effects go with it, and every GPU buffer)
      if (me.dead) for (const a of L) interrupt(a);
    }
    function cleanup() { VORT = null; freeGL(); }
    function freeGL() { const G = GLJ(); if (G) try { (G.free || G.release).call(G); } catch (e) {} }
    function stop() { for (const a of S.list) if (a.id === 'aquarius') { interrupt(a, true); a.hold = false; a.judg = false; a.jA = 1; }
      if (UL) try { UL.stop(); } catch (e) {} for (const f of FX) { f.a = null; POOL.push(f); } FX.length = 0; stageOff(); cleanup(); released = true; try { if (typeof JORM_HD !== 'undefined' && JORM_HD) JORM_HD.release(WHO); } catch (e) {} /* v720 HD */ }
    const outK = () => 1;

    /* ---- the entrance: the Aquarius constellation across the floor, a current turning, a column of water rising, the sapphire nucleus, the
       Heart assembling round it, vertebrae forming along a serpent of water and their plates attaching, the head, the laurel, the turbines,
       the four wing pairs unfolding in turn, the lanterns; it rises out of the column, coils, spreads its wings, and a pressure wave runs out ---- */
    function descent(a) { const ab = stOf(a); ab.en = 0; ab.ready = false; ab.beats = {}; a.feet = true; a.dropZ = 0; a.scale = 1; a.life = CFG.life; ab.ex0 = a.x; ab.ey0 = a.y; ab.hx = a.x; ab.hy = a.y; ab.hz = 0.6; seed(a, 'column');
      entranceStart(a); X.light && X.light(a.x, a.y, 4, 1); SND.res(); }
    function entranceStart(a) { if (a.jr.seal) return; a.jr.seal = 1; fx('sigil', a.x, a.y, 4.4, 3.2, 1, 0, 0, true); fx('ering', a.x, a.y, 3.6, 2.2, 1, 0, 0, true); }
    function entranceBeats(a) { const ab = a.jr, e = ab.en, B = ab.beats, once = (n, at, f) => { if (!B[n] && e >= at) { B[n] = 1; f(); } };
      once('col', 0.7, () => { fx('column', a.x, a.y, 3.0, 1, 1, 0, 0, true).a = a; SND.swirl(); });
      once('nuc', 1.1, () => { fx('nuc', a.x, a.y, 1.6, 1, 1, 0, 0, true).a = a; SND.crystal(); });
      once('body', 1.6, () => { SND.res(); shk(3, 0.3); });
      once('turb', 2.4, () => { SND.turb(); ab.kick = 1; });
      once('wings', 2.6, () => sfx('whoosh'));
      once('rise', 3.3, () => { ab.kick = 1; SND.whale(); });
      once('shock', 3.8, () => { ab.cry = 1; SND.cry(); shk(7, 0.4); g.zoomP = 0.97; g.zoomT = 0.6; fx('shock', a.x, a.y, 1.2, 4.0, 1.3, 0, 0, true); fx('crest', a.x, a.y, 1.2, 4.4, 1.2, 0, 0, true); if (!gpu()) { X.ring(a.x, a.y, 0.4, 4, 0.6, COL.cyan, 0.3); X.splash(a.x, a.y, 2.2); } }); }
    function entrance(a) { stOf(a); }

    /* ================= drawing ================= */
    const WS = [0, 0], W2S = (x, y, z) => { WS[0] = sx(x); WS[1] = sy(y) - (z || 0) * T(); return WS; };
    /* the anchors: the model's (canvas px), else an estimate from the rig (the same shape: mouth, head, reactor, nucleus, laurel, turb, wTip, lant, tailTip) */
    function anc(a) { const r = a.jmOut; if (r && r.mouth && r.turb && r.turb.length === 8) return r; return est(a); }
    const WA = [[0.18, -0.2, -0.95, 1.15], [0.17, -0.08, -0.15, 1.35], [0.15, 0.06, 0.6, 0.85], [0.1, -0.14, -0.55, 0.95]];
    function est(a) { const ab = a.jr; if (!ab) return null; const E = ab.EA || (ab.EA = { /* v496b: not ab.E (the rig's stretch number) */ mouth: { x: 0, y: 0, dx: 1, dy: 0 }, mouthT: { x: 0, y: 0, z: 0 }, head: { x: 0, y: 0 }, reactor: { x: 0, y: 0, r: 1 }, nucleus: { x: 0, y: 0, r: 1 }, laurel: { x: 0, y: 0, r: 1 },
        turb: [], wTip: [], wRoot: [], lant: [], tailTip: { x: 0, y: 0 }, droplet: { x: 0, y: 0 }, unit: 1, est: true });
      if (!E.turb.length) for (let i = 0; i < 8; i++) { E.turb.push({ x: 0, y: 0, ang: 0, r: 1, lit: 0 }); E.wTip.push({ x: 0, y: 0 }); E.wRoot.push({ x: 0, y: 0 }); if (i < 6) E.lant.push({ x: 0, y: 0, g: 0 }); }
      const Tz = T(), h = sizeT(a), u = h * Tz, P = a.jmS || {}, cx = sx(a.x), cy = sy(a.y) - ab.alt * Tz, fs = sin(ab.face) >= 0 ? 1 : -1;
      E.laurel.x = cx; E.laurel.y = cy; E.laurel.r = 0.14 * u; E.reactor.x = cx; E.reactor.y = cy + 0.04 * u; E.reactor.r = 0.08 * u; E.unit = u / 40; E.tile = Tz;
      const nr = P.nucleusRise || 0, ns = P.nucleusScale || 1; E.nucleus.x = cx; E.nucleus.y = E.reactor.y - nr * Tz; E.nucleus.r = 0.05 * u * ns;
      const hx = (ab.lk.x - a.x), hs = hx >= 0 ? 1 : -1; E.head.x = cx + hs * 0.2 * u; E.head.y = cy - 0.5 * u; E.mouth.x = E.head.x + hs * 0.2 * u; E.mouth.y = E.head.y + 0.06 * u;
      const lx = sx(ab.lk.x) - E.mouth.x, ly = sy(ab.lk.y) - E.mouth.y, ll = hypot(lx, ly) || 1; E.mouth.dx = lx / ll; E.mouth.dy = ly / ll;
      E.mouthT.x = (E.mouth.x - sx(a.x)) / Tz; E.mouthT.y = 0.15 * sin(ab.face); E.mouthT.z = (sy(a.y + E.mouthT.y) - E.mouth.y) / Tz;
      for (let i = 0; i < 8; i++) { const p = i >> 1, sd = (i % 2 ? 1 : -1) * fs, w = WA[p], sp = P.wSpread ? P.wSpread[i] : 0.8, R = E.wRoot[i], Tb = E.turb[i], Tp = E.wTip[i];
        R.x = cx + sd * w[0] * u; R.y = cy + w[1] * u; Tb.x = R.x; Tb.y = R.y; Tb.r = 0.06 * u; Tb.lit = P.tGlow ? P.tGlow[i] : 0; Tb.ang = (Tb.ang || 0) + 0.05;
        const an = w[2] - (1 - sp) * 0.9 * (w[2] < 0.3 ? -1 : 1) * 0.5, L = w[3] * u * (0.35 + 0.65 * sp); Tp.x = R.x + sd * cos(an) * L; Tp.y = R.y + sin(an) * L; }
      for (let i = 0; i < E.lant.length; i++) { const w = E.wRoot[i % 8], Tp = E.wTip[i % 8], q = E.lant[i]; q.x = lerp(w.x, Tp.x, 0.45); q.y = lerp(w.y, Tp.y, 0.45) + 0.12 * u; q.g = P.lanternGlow || 0.4; }
      const sp2 = ab.Q; E.tailTip.x = sx(sp2[(NB - 1) * 3]); E.tailTip.y = sy(sp2[(NB - 1) * 3 + 1]) - sp2[(NB - 1) * 3 + 2] * Tz; E.head.x = sx(ab.hx); E.head.y = sy(ab.hy) - ab.hz * Tz; E.droplet.x = E.reactor.x; E.droplet.y = E.reactor.y;
      return E; }
    const s2w = (a, Pt, out) => { const Tz = T(); out.x = a.x + (Pt.x - sx(a.x)) / Tz; out.y = a.y; out.z = max(0, (sy(a.y) - Pt.y) / Tz); return out; };
    /* the water its tail leaves in flight: a short ring of world points, drawn as a tapering ribbon; nothing recorded when it hovers still */
    const TRN = 14;
    function trail(a, dt) { const ab = a.jr, R = ab.tr || (ab.tr = { b: new Float32Array(TRN * 3), n: 0, i: 0, t: 0 }); R.t -= dt; if (R.t > 0) return; R.t = 0.05;
      const sp = hypot(ab.vx, ab.vy), fin = a.st === 'fight' && ab.ready && a.life < 5 ? 1 : 0; if (sp < 0.9 && !fin && !(ab.act && ab.act.kind === 'del')) { R.n = max(0, R.n - 1); return; }
      const s = ab.Q, j = R.i * 3, k = (NB - 1) * 3; R.b[j] = s[k]; R.b[j + 1] = s[k + 1]; R.b[j + 2] = s[k + 2]; R.i = (R.i + 1) % TRN; R.n = min(TRN, R.n + 1); }
    function trailAir(Q, a, Tz) { const R = a.jr && a.jr.tr; if (!R || R.n < 3) return; const al = a.alpha == null ? 1 : a.alpha, n = R.n;
      for (let q = 0; q < n; q++) { const i0 = ((R.i - 1 - q + TRN * 2) % TRN) * 3; RX[q] = sx(R.b[i0]); RY[q] = sy(R.b[i0 + 1]) - R.b[i0 + 2] * Tz; const f = 1 - q / n; RW[q] = Tz * 0.22 * f + 1; RA[q] = 0.7 * f * al; }
      FXP.strip(Q, n, 1, COL.cyan, 1.6, 2); }
    /* the floor layer */
    function groundOne(Q, f, Tz) {
      const X0 = sx(f.x), Y0 = sy(f.y), u = f.t / f.life, lq = LQ();
      if (f.kind === 'sigil') { const k2 = sstep(0, 0.4, f.t) * (1 - sstep(f.life - 0.8, f.life, f.t)); FXP.sigil(Q, X0, Y0, f.R * Tz, sstep(0.05, 1.3, f.t), f.t * 0.3, 1.1 * k2); Q.glow(X0, Y0, f.R * Tz * 1.2, COL.sap, 0.25 * k2, FSY); }
      else if (f.kind === 'ering') { const k2 = sstep(0.2, 0.7, f.t) * (1 - sstep(f.life - 0.6, f.life, f.t)); FXP.vortex(Q, X0, Y0, f.R * Tz * (0.5 + 0.5 * sstep(0.2, 1.4, f.t)), 0.9 * k2, 1, 2.2, 0, k2); }
      else if (f.kind === 'shock') { FXP.ring(Q, X0, Y0, f.R * Tz, eout(u), f.k * (1 - sstep(0.55, 1, u)), FSY, f.s); }
      else if (f.kind === 'crest') { FXP.crest(Q, X0, Y0, f.R * Tz * (0.25 + 0.75 * eout(u)), 0.2, f.k * (1 - u), FSY); }
      else if (f.kind === 'blast') { const R = f.R * Tz; FXP.ring(Q, X0, Y0, R * 1.15, eout(u), 1.2 * f.k * (1 - sstep(0.5, 1, u)), FSY, f.s); FXP.ring(Q, X0, Y0, R * 0.8, eout(cl(u * 1.5)), 0.8 * f.k * (1 - u), FSY, f.s + 3); FXP.crest(Q, X0, Y0, R * (0.3 + 0.8 * eout(u)), 0.25, f.k * (1 - u), FSY); Q.glow(X0, Y0, R, COL.cyan, 0.4 * (1 - u), FSY); }
      else if (f.kind === 'inward') { FXP.ring(Q, X0, Y0, f.R * Tz, 1 - eout(u) * 0.75, 1.1 * (1 - u), FSY, f.s); }
      else if (f.kind === 'impact') { FXP.ring(Q, X0, Y0, Tz * 1.3 * f.k, eout(u), 0.9 * (1 - u), FSY, f.s); Q.glow(X0, Y0, Tz * 0.9, COL.cyan, 0.5 * (1 - u), FSY); }
      else if (f.kind === 'wings') { const a = f.a; if (a && lq > 0.6) for (let i = 0; i < 8; i++) { const an = i / 8 * TAU + f.s, x = X0 + cos(an) * f.R * Tz * eout(u) * 0.8, y = Y0 + sin(an) * f.R * Tz * eout(u) * 0.8 * FSY; FXP.ring(Q, x, y, Tz * 1.1, eout(u), 0.9 * (1 - u), FSY, i); } FXP.ring(Q, X0, Y0, f.R * Tz, eout(u), 1.1 * (1 - u), FSY, f.s); }
    }
    /* (v532) the layers under and over each pooled effect: the struck water's caustic light and foam ripples on the floor; light shafts,
       the white core flash and glints in the air (the hit areas are drawn by the effects above; these only dress them) */
    function groundPlus(Q, f, Tz) { const X0 = sx(f.x), Y0 = sy(f.y), u = f.t / f.life, lo = lowFx(), k = f.k || 1;
      if (f.kind === 'blast') { const R = f.R * Tz; if (!lo) Q.caustic(X0, Y0, R * (0.55 + 0.6 * eout(u)), COL.cyan, 0.4 * (1 - u), f.s, FSY); Q.ripple(X0, Y0, R * (0.35 + 0.9 * eout(u)), COL.foam, 0.75 * (1 - u), f.s, FSY, 0.09); if (u > 0.15 && !lo) { const v = (u - 0.15) / 0.85; Q.ripple(X0, Y0, R * (0.2 + 0.8 * eout(v)), COL.pale, 0.5 * (1 - v), f.s + 5, FSY, 0.07); } }
      else if (f.kind === 'impact') { Q.ripple(X0, Y0, Tz * k * (0.45 + 1.0 * eout(u)), COL.foam, 0.6 * (1 - u), f.s, FSY, 0.12); if (!lo) Q.caustic(X0, Y0, Tz * 1.1 * k, COL.cyan, 0.3 * (1 - u), f.s, FSY); }
      else if (f.kind === 'crest' || f.kind === 'spray') { const R = (f.kind === 'crest' ? f.R : f.R * 1.2) * Tz; Q.ripple(X0, Y0, R * (0.3 + 0.75 * eout(u)), COL.foam, 0.55 * (1 - u), f.s + 2, FSY, 0.1); }
      else if (f.kind === 'shock') { const R = f.R * Tz; if (!lo) Q.caustic(X0, Y0, R * 0.9 * eout(u), COL.sap, 0.3 * (1 - u), f.s, FSY); Q.ripple(X0, Y0, R * (0.2 + 0.85 * eout(u)), COL.foam, 0.55 * (1 - u), f.s, FSY, 0.08); } }
    function airPlus(Q, f, Tz) { const u = f.t / f.life, lo = lowFx(), k = f.k || 1;
      if (f.kind === 'blast') { const [X0, Y0] = W2S(f.x, f.y, 0), R = f.R * Tz, e = u < 0.2 ? 1 - u / 0.2 : 0;
        if (!lo) Q.shafts(X0, Y0, X0, Y0 - R * (1.2 + 2.2 * eout(u)), R * 0.9, COL.pale, 0.55 * (1 - u) * sstep(0, 0.06, u), f.s);
        if (e > 0) { Q.glow(X0, Y0 - R * 0.25, R * (0.5 + 0.4 * e), '#FFFFFF', 0.7 * e); Q.star(X0, Y0 - R * 0.3, R * 1.3 * e, 0.85 * e, '#FFFFFF'); } }
      else if (f.kind === 'impact') { const [X0, Y0] = W2S(f.x, f.y, 0), e = u < 0.25 ? 1 - u / 0.25 : 0; if (e > 0) { Q.glow(X0, Y0 - Tz * 0.25, Tz * 0.7 * k, '#FFFFFF', 0.45 * e); Q.star(X0, Y0 - Tz * 0.3, Tz * 0.9 * k * e, 0.6 * e, '#FFFFFF'); } }
      else if (f.kind === 'shock' && !lo) { const [X0, Y0] = W2S(f.x, f.y, 0), R = f.R * Tz; Q.shafts(X0, Y0, X0, Y0 - R * 1.3 * eout(u), R * 0.7, COL.pale, 0.35 * (1 - u), f.s); }
      else if (f.kind === 'crest' && !lo && u < 0.5) { const [X0, Y0] = W2S(f.x, f.y, 0), R = f.R * Tz, n = 5; for (let i = 0; i < n; i++) { const an = f.s + i / n * TAU, rr = R * (0.3 + 0.7 * eout(u)); Q.star(X0 + cos(an) * rr, Y0 + sin(an) * rr * FSY - Tz * 0.4, Tz * 0.35 * (1 - 2 * u), 0.7 * (1 - 2 * u), '#FFFFFF'); } } }
    /* ---------- v720 HD: with the new body the same records are drawn by JORM_FX (31z4), and Drowned World by its stage (31z6): what is SEEN. They get the moment and the place and never give a rule
       anything; without them the pictures below stand ---------- */
    const WHO = H.who || 'party', HFX = () => { try { return typeof JORM_FX !== 'undefined' && JORM_FX && JORM_FX.on() ? JORM_FX : null; } catch (e) { return null; } }, NONE = [], EH = { list: FX, bodies: NONE, vort: null, bm: BM, P: JPD, pn: 0, pf: JPF, sx, sy, T: 40, t: 0, me, sizeT: a => sizeT(a), CFG, staged: a => staged(a), quiet: false };
    function hdDraw(c, air) { const F = HFX(); if (!F) return false; const L = list(); if (!FX.length && !L.length && !VORT && !JPC && !STG) return true; EH.bodies = L; EH.vort = VORT; EH.list = STG ? NONE : FX; EH.pn = STG ? 0 : JPC; EH.quiet = !!STG; EH.T = T(); EH.t = g.t; try { F[air ? 'air' : 'ground'](c, EH); } catch (e) { try { console.warn('Jormungandr effects: ' + (e && e.stack || e)); } catch (q) {} } return true; }
    let STG = null; const DW = () => { try { return HFX() && typeof JORM_DROWN !== 'undefined' && JORM_DROWN && JORM_DROWN.can() ? JORM_DROWN : null; } catch (e) { return null; } }, staged = a => !!(STG && STG.a === a && JORM_DROWN.shown(STG.X));
    function stageOff() { if (STG) { try { JORM_DROWN.free(STG.X); } catch (e) {} STG = null; } }
    const stageBad = (n, e) => { try { console.warn('Drowned World ' + n + ': ' + (e && e.stack || e)); } catch (q) {} stageOff(); };
    H2.stage = { on(J) { stageOff(); const G = DW(); if (!G) return false; try { STG = { a: J.a, t: 0, X: G.begin({ x: J.cx, y: J.cy, a: J.a, boss: J.boss, seed: J.seed, dir: J.dir, calm: rmo(), sfx, snd: SND, shake: shk, flash: fla, light: (x, y, r, k) => { if (X.light) X.light(x, y, r, k); }, near: () => liv().filter(m => hypot(m.x - J.cx, m.y - J.cy) < 10 + m.r) }) }; return true; } catch (e) { stageBad('begin', e); return false; } },
      step(t, dt) { if (!STG) return; if (!DW()) { stageOff(); return; } STG.t = t; try { JORM_DROWN.step(STG.X, t, dt); } catch (e) { stageBad('step', e); return; } if (t >= STG.X.end) stageOff(); }, hit(n) { if (STG) try { JORM_DROWN.hit(STG.X, n); } catch (e) {} }, off: done => { if (done && STG) STG.tail = true; /* (the last ripple runs out: update) */ else stageOff(); }, get live() { return !!STG; } };
    function stageDraw(c, air) { if (STG) try { JORM_DROWN[air ? 'air' : 'ground']({ c, sx, sy, T: T(), W: X.W ? X.W() : 390, H: X.H ? X.H() : 844, me }, STG.X); } catch (e) { stageBad('draw', e); } return !!STG; }
    /* what of it lies on the floor now, for 20g layers(): add(x, y, how far to each side, how far up the screen), in tiles */
    function floor2(add) { if (!HFX() || STG) return; for (const f of FX) { if (f.x == null || f.t > f.life * 0.94) continue; const R = f.R || 1; if (f.kind === 'blast') add(f.x, f.y, R * 1.2, R * 0.7 + 2.0); else if (f.kind === 'column') add(f.x, f.y, 1.4, 5); else if (f.kind === 'sigil' || f.kind === 'shock' || f.kind === 'crest' || f.kind === 'wings') add(f.x, f.y, R, R * 0.62 + 0.5); else if (f.kind === 'impact' || f.kind === 'spray') add(f.x, f.y, 1.0, 1.4); }
      if (VORT) add(VORT.x, VORT.y, VORT.R * 1.15, VORT.R * 0.7 + 1.6); for (const a of list()) { const A = a.jr && a.jr.act; if (!A || A.pre > 0) continue; if (A.kind === 'bind') add(A.cx, A.cy, A.R * 1.15, sizeT(a) + 0.6); else if (A.kind === 'lance' && BM.on) { add(BM.ex, BM.ey, 1.4, 1.8); add((BM.mx + BM.ex) / 2, (BM.my + BM.ey) / 2, max(0.8, abs(BM.ex - BM.mx) * 0.5), 2.4); } else if (A.kind === 'del' && a.jr.Q) for (let i = 0; i < NB; i += 5) add(a.jr.Q[i * 3], a.jr.Q[i * 3 + 1], 1.3, 1.6); } }
    let laid = false; function drawUnder(c) { if (!HFX()) return; drawGround(c); laid = true; }
    function drawGround(c) { if (laid) { laid = false; return; } if (hdDraw(c, false)) { stageDraw(c, false); return; }   /* v720 HD */
      const L = list(); if (!FX.length && !L.length && !VORT && !ulOn() && !JPC) return;
      if (!gpu()) return; const Tz = T(), Q = fgOpen(c), lq = LQ();
      for (const a of L) { const al = a.alpha == null ? 1 : a.alpha, ab = a.jr; if (!ab || !(al > 0.02)) continue; const sp = ab.Q, h = sizeT(a) * MS();
        for (let i = 2; i < NB; i += 3) { const z = sp[i * 3 + 2], k2 = cl(1 - z / (1.6 * h)); if (k2 < 0.05) continue; Q.sshadow(sx(sp[i * 3]), sy(sp[i * 3 + 1]), Tz * 0.32 * (0.6 + 0.4 * k2), Tz * 0.12 * (0.6 + 0.4 * k2), 0.22 * k2 * al, '#04101F'); }
        Q.glow(sx(a.x), sy(a.y), Tz * h * 0.6, COL.sap, 0.1 * al, FSY);
        const A = ab.act;
        if (A && A.kind === 'bind') { const R = A.rr * Tz, X0 = sx(A.cx), Y0 = sy(A.cy), k2 = A.ris; FXP.vortex(Q, X0, Y0, R * 1.02, 0.8 * k2, 2, -1.6 * A.dir, 0.3 * sstep(A.tB, A.tB + CFG.bind.imp, A.t), k2); Q.glow(X0, Y0, R * 1.1, COL.sap, 0.3 * k2, FSY); }
        if (A && A.kind === 'del' && lq > 0.6) { let n = 0; for (let i = 0; i < NB && n < 40; i += 1) { if (sp[i * 3 + 2] > 1.2 * MS()) continue; RX[n] = sx(sp[i * 3]); RY[n] = sy(sp[i * 3 + 1]); RW[n] = Tz * (0.55 - 0.3 * i / NB); RA[n] = 0.5; n++; } if (n > 2) FXP.strip(Q, n, 1, COL.cyan, 2.2, 2); }
        // the last five seconds: small currents start to circle the battlefield
        const fin = a.st === 'fight' && ab.ready && a.life < 5 ? 1 - max(0, a.life) / 5 : 0;
        if (fin > 0.02 && lq > 0.6) for (let j = 0; j < 4; j++) { const R0 = (3 + j * 1.3) * Tz, th0 = g.t * (0.6 + 0.15 * j) * (j % 2 ? -1 : 1) + j * 1.7, n = 12; for (let i = 0; i < n; i++) { const th = th0 + i / (n - 1) * 1.3; RX[i] = sx(me.x) + cos(th) * R0; RY[i] = sy(me.y) + sin(th) * R0 * FSY; RW[i] = Tz * 0.12 * sin(PI * i / (n - 1)) + 1; RA[i] = 0.55 * fin; } FXP.strip(Q, n, 1, COL.cyan, 2, 0); }
      }
      if (VORT) { const V = VORT, C = CFG.curr, X0 = sx(V.x), Y0 = sy(V.y), grow = sstep(0, C.form, V.t), coll = sstep(V.dur - C.end, V.dur, V.t), R = V.R * Tz * (0.3 + 0.7 * grow) * (1 - 0.55 * coll);
        FXP.vortex(Q, X0, Y0, R, (0.6 + 0.4 * grow) * (1 - 0.3 * coll), V.k, 2.2 * V.dir, coll, 1); Q.glow(X0, Y0, R * 1.1, COL.sap, 0.25, FSY); }
      for (const f of FX) { groundOne(Q, f, Tz); groundPlus(Q, f, Tz); }
      ptGround(Q, Tz);
      if (UL) try { UL.drawGround(c, Q); } catch (e) { wn('ult drawGround', e); }
      fgClose(c);
    }
    /* the air layer */
    function airOne(Q, f, Tz) {
      const u = f.t / f.life, lq = LQ();
      if (f.kind === 'impact') { const [X0, Y0] = W2S(f.x, f.y, 0); FXP.splash(Q, X0, Y0, Tz * 1.3 * f.k, Tz * 1.6 * f.k, u, f.s, 1); FXP.drops(Q, X0, Y0 - Tz * 0.5, Tz * 1.4 * f.k, u, f.s, 0, 0.5 * lq, 1, 0.8); }
      else if (f.kind === 'spray') { const [X0, Y0] = W2S(f.x, f.y, 0); FXP.splash(Q, X0, Y0, Tz * 1.1 * f.R, Tz * 1.2 * f.R, u, f.s, 0.9); }
      else if (f.kind === 'blast') { const [X0, Y0] = W2S(f.x, f.y, 0), R = f.R * Tz; FXP.splash(Q, X0, Y0, R * 1.3, R * 1.5 * f.k, u, f.s, 1); FXP.drops(Q, X0, Y0 - R * 0.4, R * 1.6, u, f.s, 0, 0.8 * lq, 1, 0.8); Q.glow(X0, Y0 - R * 0.3, R * (0.6 + u), COL.pale, 0.6 * (1 - u)); FXP.sphere(Q, X0, Y0 - R * 0.35, R * 0.55 * eout(cl(u * 2)) * (1 - u), 0.7, f.s, 2, 0.8 * (1 - u)); }
      else if (f.kind === 'burst') { const a = f.a, [X0, Y0] = W2S(f.x, f.y, f.z); Q.glow(X0, Y0, Tz * 1.6 * eout(u), COL.cyan, 0.6 * (1 - u)); FXP.drops(Q, X0, Y0, Tz * 2.2, u, f.s, 0, 0.6 * lq, 1, 1); FXP.ring(Q, X0, Y0, Tz * 2, eout(u), 0.8 * (1 - u), 1, f.s); void a; }
      else if (f.kind === 'sov') { const a = f.a; const r = a ? anc(a) : null, X0 = r ? r.reactor.x : sx(f.x), Y0 = r ? r.reactor.y : sy(f.y) - Tz * 2; FXP.ring(Q, X0, Y0, Tz * 3.5, eout(u), 1.2 * (1 - u), 1, f.s); Q.glow(X0, Y0, Tz * 2.5, COL.cyan, 0.8 * (1 - u)); }
      else if (f.kind === 'wisp') { const a = f.a; if (!a || !a.jr) return; const r = anc(a), Tb = r.turb[f.d | 0]; if (!Tb) return; const sd = Tb.x >= r.laurel.x ? 1 : -1, k2 = bump(u, 0, 0.2, 0.6, 1);
        FXP.rib(Q, Tb.x, Tb.y, Tb.x + sd * Tz * 0.9, Tb.y - Tz * 0.2, Tb.x + sd * Tz * 1.2, Tb.y - Tz * (0.6 + 0.9 * u), Tz * 0.12, Tz * 0.03, 0.75 * k2, 1.4, COL.cyan, 1, 9); if (u > 0.5) FXP.drops(Q, Tb.x + sd * Tz * 1.2, Tb.y - Tz * 1.3, Tz * 0.8, (u - 0.5) * 2, f.s, 2, 0.3, 0.8, 1); }
      else if (f.kind === 'column') { const a = f.a, X0 = sx(f.x), Y0 = sy(f.y), k2 = sstep(0, 0.5, f.t) * (1 - sstep(f.life - 0.6, f.life, f.t)), Hc = Tz * (1 + 4 * eout(cl(f.t / 1.0))) * (1 - 0.5 * sstep(f.life - 0.8, f.life, f.t));
        FXP.stream(Q, X0, Y0, X0, Y0 - Hc, Tz * 1.1, 0.95, f.s, 3.5, 0.9 * k2); for (let i = 0; i < 3 * lq; i++) { const n = 12; for (let q = 0; q < n; q++) { const v = q / (n - 1), th = v * 5 + f.t * 4 + i * 2.1; RX[q] = X0 + cos(th) * Tz * (0.7 + 0.2 * i); RY[q] = Y0 - v * Hc + sin(th) * Tz * 0.25; RW[q] = Tz * 0.1 + 1; RA[q] = 0.7 * k2 * sin(PI * v); } FXP.strip(Q, n, 1, i ? COL.pale : COL.cyan, 2.4, 1); }
        Q.glow(X0, Y0 - Hc * 0.5, Tz * 1.6, COL.sap, 0.35 * k2); void a; }
      else if (f.kind === 'nuc') { const a = f.a, ab = a && a.jr; if (!ab) return; const r = anc(a), X0 = r.reactor.x, Y0 = lerp(sy(f.y) - Tz * 0.8, r.reactor.y, sstep(0.3, 1.4, f.t)), k2 = sstep(0, 0.3, f.t) * (1 - sstep(f.life - 0.4, f.life, f.t)), rr = Tz * 0.35 * (0.5 + 0.5 * sstep(0, 0.8, f.t));
        FXP.sphere(Q, X0, Y0, rr, 0.9, f.s, 3, k2); Q.glow(X0, Y0, rr * 3, COL.cyan, 0.7 * k2); Q.star(X0, Y0, rr * 1.4, 0.8 * k2, COL.pale); }
    }
    const SP = { x: 0, y: 0, z: 0 };
    /* the powers in the air: the lance (its rings, the converging streams, the beam and its spiralling layers, the impact), the current's
       streams, the bind's cylinder and its feeding streams, Ocean Sovereignty's spiral currents */
    function actAir(Q, a, Tz, parts) {
      const ab = a.jr, A = ab && ab.act, r = anc(a), lq = LQ(); if (!r) return;
      if (ab.sov && lq > 0.6) { const cx = r.laurel.x, cy = r.laurel.y, h = sizeT(a) * Tz; for (let j = 0; j < 3; j++) { const n = 14; for (let q = 0; q < n; q++) { const v = q / (n - 1), th = v * 4.2 + g.t * (1.6 + 0.3 * j) + j * 2.1; RX[q] = cx + cos(th) * h * (0.45 + 0.1 * j); RY[q] = cy + h * (0.5 - 1.1 * v) + sin(th) * h * 0.12; RW[q] = Tz * 0.08 + 1; RA[q] = 0.55 * sin(PI * v); } FXP.strip(Q, n, 1, j ? COL.pale : COL.cyan, 2.2, 1); } }
      if (!A || A.pre > 0) return;
      const m = r.mouth;
      if (A.kind === 'lance') { const C = CFG.lance, wu = bump(A.t, 0.2, C.wind - 0.1, C.wind + 0.1, C.wind + 0.3), conv = A.tc != null ? bump(A.t, A.tc - 0.05, A.tc + 0.15, A.tc + 0.4, A.tc + 0.5) : 0;
        // the streams from the upper four turbines (all eight for the convergence) to the mouth / the target
        if (wu > 0.01) for (let i = 0; i < 4; i++) { const Tb = r.turb[i]; FXP.rib(Q, Tb.x, Tb.y, lerp(Tb.x, m.x, 0.5), min(Tb.y, m.y) - Tz * 0.8, m.x, m.y, Tz * 0.14, Tz * 0.05, 0.8 * wu, 2.2, COL.cyan, 1); }
        if (conv > 0.01) { const [tx, ty] = W2S(A.tx, A.ty, 0.3); for (let i = 0; i < 8; i++) { const Tb = r.turb[i]; FXP.rib(Q, Tb.x, Tb.y, lerp(Tb.x, tx, 0.4), min(Tb.y, ty) - Tz * 1.5, tx, ty, Tz * 0.2, Tz * 0.08, 0.9 * conv, 2.6, i % 2 ? COL.pale : COL.cyan, 0); } Q.glow(tx, ty, Tz * 1.6 * conv, COL.pale, 0.6 * conv); }
        // the pressure rings forming in front of the mouth (the model's mechanical rings when it can draw them, water rings always)
        const rg = bump(A.t, 0.35, C.wind - 0.05, A.end - C.rec - 0.2, A.end - C.rec + 0.1); if (rg > 0.01) for (let i = 0; i < 3; i++) { const d = Tz * (0.35 + 0.35 * i), x = m.x + m.dx * d, y = m.y + m.dy * d, R = Tz * (0.28 + 0.12 * i) * (0.6 + 0.4 * rg);
          FXP.ring(Q, x, y, R, 0.85, 0.9 * rg, 1.0, i); if (glOn() && parts && !lowFx()) pp(parts, 'ring', x, y, R / 1.0, atan2(m.dy, m.dx), 1.1, rg, 1 + rg, i % 3); }
        if (wu > 0.01) { Q.glow(m.x, m.y, Tz * (0.4 + 0.5 * wu), COL.cyan, 0.7 * wu); FXP.drops(Q, m.x, m.y, Tz * 1.2, 0.3, 7, 2, 0.5, 0.6 * wu, 1); }
        if (BM.on && ab.act === A) { const [ex2, ey2] = W2S(BM.ex, BM.ey, 0), L2 = hypot(ex2 - m.x, ey2 - m.y), w = Tz * (0.55 + 0.25 * BM.pw) * (A.k >= 2 ? 1.1 : 1);
          FXP.beam(Q, m.x, m.y, ex2, ey2, w, BM.pw * 1.1, A.sw * 3.1, 1);
          if (lq > 0.6 && L2 > 4) for (let j = 0; j < 2; j++) { const n = 18, nx = -(ey2 - m.y) / L2, ny = (ex2 - m.x) / L2; for (let q = 0; q < n; q++) { const v = q / (n - 1), sw = sin(v * 9 - g.t * 18 + j * PI) * w * (0.5 + 0.4 * v); RX[q] = lerp(m.x, ex2, v) + nx * sw; RY[q] = lerp(m.y, ey2, v) + ny * sw; RW[q] = w * 0.16 + 1; RA[q] = 0.6 * BM.pw * sstep(0, 0.1, v) * (1 - sstep(0.9, 1, v)); } FXP.strip(Q, n, 1, j ? COL.pale : COL.cyan, 4, 1); }
          Q.glow(ex2, ey2, Tz * 1.2, COL.pale, 0.6 * BM.pw); Q.glow(m.x, m.y, Tz * 0.6, '#FFFFFF', 0.6 * BM.pw); FXP.drops(Q, ex2, ey2 - Tz * 0.3, Tz * 1.3, 0.4 + 0.3 * sin(g.t * 9), A.sw, 0, 0.6 * lq, 0.8 * BM.pw, 0.8); } }
      else if (A.kind === 'curr') { const C = CFG.curr, k2 = bump(A.t, 0.1, 0.5, C.cast - 0.3, C.cast + 0.1), [cx, cy] = W2S(A.cx, A.cy, 0); if (k2 > 0.01) for (let i = 0; i < 8; i++) { const Tb = r.turb[i], an = i / 8 * TAU + A.th, R = A.R * Tz * 0.85, x1 = cx + cos(an) * R, y1 = cy + sin(an) * R * FSY;
          FXP.rib(Q, Tb.x, Tb.y, lerp(Tb.x, x1, 0.5) + (i % 2 ? -1 : 1) * Tz, lerp(Tb.y, y1, 0.3), x1, y1, Tz * 0.16, Tz * 0.1, 0.8 * k2, 2.4, i % 2 ? COL.pale : COL.cyan, 0); } }
      else if (A.kind === 'bind') { const C = CFG.bind, X0 = sx(A.cx), Y0 = sy(A.cy), R = A.rr * Tz, Hh = Tz * sizeT(a) * 0.95, fe = bump(A.t, C.rise - 0.1, C.rise + 0.2, C.rise + C.form + 0.4, C.rise + C.form + 0.9), imp = sstep(A.tB, A.tB + C.imp, A.t);
        FXP.wall(Q, X0, Y0, R, Hh * (1 - 0.5 * imp), A.ris, A.dir * (1.4 + imp * 3), 0.4 + 0.6 * sstep(C.rise + C.form, A.tB, A.t) + 0.5 * (A.pulseK || 0), A.k, 1);
        if (fe > 0.01) for (let i = 0; i < 8; i++) { const Tb = r.turb[i], an = i / 8 * TAU + A.th, x1 = X0 + cos(an) * R, y1 = Y0 + sin(an) * R * FSY - Hh * A.ris; FXP.rib(Q, Tb.x, Tb.y, lerp(Tb.x, x1, 0.5), min(Tb.y, y1) - Tz, x1, y1, Tz * 0.18, Tz * 0.1, 0.85 * fe, 2.4, i % 2 ? COL.pale : COL.cyan, 0); }
        if (A.ris > 0.1) FXP.drops(Q, X0, Y0 - Hh * 0.45 * A.ris, R * 0.9, 0.5, A.k * 7, 1, 0.5 * lq, 0.8 * A.ris, 1.3);
        if (imp > 0.01 && imp < 1) { FXP.sphere(Q, X0, Y0 - Hh * 0.35, R * (1 - 0.8 * imp), 0.9, 3, 4, 0.8); Q.glow(X0, Y0 - Hh * 0.35, R * 0.5, '#FFFFFF', 0.7 * imp); } }
    }
    /* the Aether Current's vortex in the air: rising spiral layers and bubbles */
    function vortAir(Q, Tz) { const V = VORT; if (!V) return; const C = CFG.curr, X0 = sx(V.x), Y0 = sy(V.y), grow = sstep(0, C.form, V.t), coll = sstep(V.dur - C.end, V.dur, V.t), R = V.R * Tz * grow * (1 - 0.55 * coll), lq = LQ();
      for (let j = 0; j < (V.k + 1) * lq; j++) { const n = 16, dirj = j % 2 && V.k >= 3 ? -1 : 1, rr = R * (0.95 - 0.18 * j); for (let q = 0; q < n; q++) { const v = q / (n - 1), th = v * 5.2 * dirj * V.dir + g.t * 2.4 * V.dir * dirj + j * 1.9; RX[q] = X0 + cos(th) * rr * (1 - 0.45 * v); RY[q] = Y0 + sin(th) * rr * (1 - 0.45 * v) * FSY - v * Tz * (1.1 + 0.4 * j) * grow; RW[q] = Tz * (0.16 - 0.08 * v) + 1; RA[q] = 0.55 * grow * (1 - coll * 0.5) * sin(PI * v); } FXP.strip(Q, n, 1, j % 2 ? COL.pale : COL.cyan, 2.6, 0); }
      FXP.drops(Q, X0, Y0 - Tz * 0.6, R * 0.8, 0.5, V.s, 1, 0.4 * lq, 0.7 * grow, 1.2); }
    const PPL = [], PARTS = []; let PPN = 0;
    function pp(L, m, X0, Y0, s, yaw, tilt, a, gl, kind) { const e = PPL[PPN] || (PPL[PPN] = {}); PPN++; e.m = m; e.X = X0; e.Y = Y0; e.s = s; e.yaw = yaw || 0; e.tilt = tilt || 0; e.roll = 0; e.R = null; e.a = a; e.g = gl || 1; e.g2 = 0; e.kind = kind || 0; e.sp = 0; e.z = Y0; L.push(e); }
    function drawFx(c) {
      if (HFX()) { hdDraw(c, true); stageDraw(c, true); return; }   /* v720 HD */
      const Tz = T(), L = list();
      if (UL && UL.tint) try { UL.tint(c); } catch (e) { wn('ult tint', e); }
      if (gpu() && (FX.length || L.length || VORT || ulOn() || JPC)) { PARTS.length = 0; PPN = 0; const Q = fgOpen(c), parts = PARTS;
        vortAir(Q, Tz);
        for (const a of L) { actAir(Q, a, Tz, parts); trailAir(Q, a, Tz); }
        for (const f of FX) { airOne(Q, f, Tz); airPlus(Q, f, Tz); }
        ptAir(Q, Tz);
        if (UL) try { UL.drawFx(c, Q, parts); } catch (e) { wn('ult drawFx', e); }
        fgClose(c);
        const G = GLJ(); if (parts.length && glOn() && G && G.drawParts) { parts.sort((p, q) => p.z - q.z); c.save(); try { G.drawParts(c, parts); } catch (e) { wn('drawParts', e); } c.restore(); }
        if (UL) try { UL.drawSpec(c); } catch (e) { wn('ult drawSpec', e); } }
      else { if (!gpu()) for (const a of L) beam2D(c, a, Tz); if (UL) try { UL.drawFx(c); } catch (e) { wn('ult drawFx 2D', e); } }
    }
    /* (v498 JA) the Tidal Lance without the painter (plain 2D canvas): the same feathered beam from layered round-capped strokes (wide and
       faint to narrow and bright, so the sides and both ends fall off softly) and round glows at the mouth and the impact; never a box */
    function beam2D(c, a, Tz) { const ab = a.jr, A = ab && ab.act; if (!A || A.kind !== 'lance' || !BM.on) return; const r = anc(a), m = r && r.mouth ? r.mouth : null; let mx, my;
      if (m) { mx = m.x; my = m.y; } else { mouthW(a, MW); const P = W2S(MW.x, MW.y, MW.z); mx = P[0]; my = P[1]; } const P2 = W2S(BM.ex, BM.ey, 0), ex2 = P2[0], ey2 = P2[1], pw = BM.pw, w = Tz * (0.55 + 0.25 * pw) * (A.k >= 2 ? 1.1 : 1), lq = LQ();
      if (!(pw > 0.02) || !isFinite(mx + my + ex2 + ey2)) return; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      const LY = lq < 1 ? [[1.6, 0.14, '95,212,255'], [0.55, 0.55, '235,250,255']] : [[2.2, 0.08, '40,120,240'], [1.5, 0.14, '95,212,255'], [0.95, 0.24, '170,236,255'], [0.45, 0.55, '240,252,255']];
      for (const [k, al, col] of LY) { c.strokeStyle = `rgba(${col},${al * min(1, pw)})`; c.lineWidth = max(1, w * k); c.beginPath(); c.moveTo(mx, my); c.lineTo(ex2, ey2); c.stroke(); }
      const glow = (x, y, R, al) => { const g2 = c.createRadialGradient(x, y, 0, x, y, R); g2.addColorStop(0, `rgba(235,250,255,${al})`); g2.addColorStop(0.4, `rgba(95,212,255,${al * 0.45})`); g2.addColorStop(1, 'rgba(40,120,240,0)'); c.fillStyle = g2; c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.fill(); };
      glow(mx, my, w * 1.6, 0.5 * min(1, pw)); glow(ex2, ey2, w * 2.4, 0.45 * min(1, pw)); c.restore(); }
    /* over the body: the throat's pressure, the newest turbine's flare, the mouth's charge (light only, small: the model reads on its own) */
    function drawBodyFx(c, a) { if (HFX()) return; /* v720 HD: (31z4) */ const ab = a.jr; if (!ab || !gpu()) return; const r = anc(a); if (!r) return; const al = a.alpha == null ? 1 : a.alpha, A = ab.act;
      if (!(ab.thr > 0.05) && !(ab.prT > 0.05) && !(A && A.kind === 'lance')) return; const Q = fgOpen(c), Tz = T();
      if (ab.thr > 0.05 && r.mouth) { Q.glow(r.mouth.x, r.mouth.y, Tz * (0.3 + 0.5 * ab.thr), COL.cyan, 0.6 * ab.thr * al); if (r.throat) Q.glow(r.throat.x, r.throat.y, Tz * 0.5, COL.sap, 0.5 * ab.thr * al); }
      if (ab.prT > 0.05) { const Tb = r.turb[max(0, min(7, ab.pr - 1))]; if (Tb) { Q.glow(Tb.x, Tb.y, Tz * 0.9, COL.pale, 0.8 * ab.prT * al); FXP.ring(Q, Tb.x, Tb.y, Tz * (0.4 + 0.8 * (1 - ab.prT)), 0.85, ab.prT * al, 1, 3); } }
      // (v532) the lance's wind-up and release at the mouth: water gathering into a churning sphere with rings closing on it, a glint as it
      // peaks, then each sweep's muzzle burst (a white core, a star, a ring thrown forward along the aim); look only, over the model
      if (A && A.kind === 'lance' && !(A.pre > 0) && r.mouth) { const C = CFG.lance, m = r.mouth, t = A.t, lo = lowFx();
        if (t < C.wind + 0.1) { const k = sstep(0.1, C.wind * 0.8, t) * (1 - sstep(C.wind, C.wind + 0.1, t)), rr = Tz * (0.12 + 0.26 * k);
          if (k > 0.02) { FXP.sphere(Q, m.x, m.y, rr, 0.9, 5, 3, 0.9 * k * al); Q.glow(m.x, m.y, rr * 2.6, COL.cyan, 0.5 * k * al);
            if (!lo) for (let i = 0; i < 2; i++) { const v = (t * 2.2 + i * 0.5) % 1; Q.ring(m.x, m.y, rr * (3.2 - 2.4 * v), COL.pale, 0.5 * k * sin(PI * v) * al, max(1, Tz * 0.03)); }
            if (t > C.wind * 0.75) Q.star(m.x, m.y, rr * 2.2 * k, 0.8 * k * al, '#FFFFFF'); } }
        else { const cyc = C.sweep + C.gap, sw = floor((t - C.wind) / cyc), ts = t - C.wind - sw * cyc, k = sw < (A.n || 1) ? 1 - sstep(0, 0.22, ts) : 0;
          if (k > 0.02) { Q.glow(m.x, m.y, Tz * (0.5 + 0.5 * (1 - k)), '#FFFFFF', 0.75 * k * al); Q.star(m.x, m.y, Tz * (0.9 + 0.6 * (1 - k)), 0.85 * k * al, '#FFFFFF');
            const d = Tz * (0.3 + 1.1 * (1 - k)); FXP.ring(Q, m.x + m.dx * d, m.y + m.dy * d, Tz * (0.35 + 0.5 * (1 - k)), 0.85, k * al, 1.0, sw); } } }
      fgClose(c); }
    /* screen space: the entrance's deep-sea dusk; the ultimate's own */
    function drawCine(c, W, Hh) {
      let dim = 0; for (const a of list()) if (a.jr && a.jr.en >= 0 && !a.jr.ready) dim = max(dim, 0.32 * (1 - sstep(3.4, CFG.enter, max(0, a.jr.en))));
      if (dim > 0.005) { c.save(); const gr = c.createRadialGradient(W / 2, Hh * 0.45, min(W, Hh) * 0.2, W / 2, Hh * 0.45, max(W, Hh) * 0.75); gr.addColorStop(0, `rgba(4,16,40,${dim * 0.1})`); gr.addColorStop(1, `rgba(2,10,30,${min(0.9, dim * 1.1)})`); c.fillStyle = gr; c.fillRect(0, 0, W, Hh); c.restore(); }
      if (UL && !STG) try { UL.drawCine(c, W, Hh); } catch (e) { wn('ult drawCine', e); }
    }
    /* the summon button: the time left (a sapphire arc) and the eight pressure turbines as pips (gold when Ocean Sovereignty) */
    function drawBtn(c, b) {
      const a = list().find(q => q.st === 'fight' || q.st === 'awaken'); if (!a || !a.jr) return; const ab = a.jr, R = b.r + 6, life = ab.ready ? cl(a.life / CFG.life) : 1;
      c.save(); c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(4,16,40,.75)'; c.beginPath(); c.arc(b.x, b.y, R, 0, TAU); c.stroke();
      c.strokeStyle = '#7FD8FF'; c.beginPath(); c.arc(b.x, b.y, R, -PI / 2, -PI / 2 + TAU * life); c.stroke();
      for (let i = 0; i < 8; i++) { const an = -PI / 2 + (i - 3.5) * 0.2, x = b.x + cos(an) * (R + 8), y = b.y + sin(an) * (R + 8); c.fillStyle = i < ab.pr ? (ab.sov ? '#FFE08A' : '#7FE3FF') : 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); }
      c.restore();
    }
    /* the camera (20b camPick): during a power that works the field (the current's cast, the deluge, the bind) it leans a little toward
       the action so the serpent and its water stay in view; never with a boss awake (the boss keeps the framing) */
    const CAMP = { x: 0, y: 0, k: 0 }; let camK = 0;
    function camPow() { const a = list().find(q => q.jr && q.jr.act), A = a && a.jr.act, boss = g.boss && !g.boss.dead && g.boss.act !== 'sleep';
      const want = A && !boss && (A.kind === 'bind' || A.kind === 'del' || A.kind === 'curr') ? 0.3 : 0; camK += (want - camK) * 0.06; if (camK < 0.01) return null;
      if (A && want) { const cx = A.kind === 'del' ? A.G[min(A.n - 1, max(0, (A.win || 1) - 1))].x : A.cx, cy = A.kind === 'del' ? A.G[min(A.n - 1, max(0, (A.win || 1) - 1))].y : A.cy; CAMP.x += (cx - CAMP.x) * (CAMP.k ? 0.08 : 1); CAMP.y += (cy - 0.8 * MS() - CAMP.y) * (CAMP.k ? 0.08 : 1); }
      CAMP.k = camK; return CAMP; }
    // (a power on demand, aimed as the mind would aim it: for showcases and tests)
    function cast(a, kind) { const ab = stOf(a); ab.ready = true; if (ab.act) interrupt(a); if (!H.near(me.x, me.y, 10.5).length) return false; start(a, kind); return true; }
    return { floor: floor2, drawUnder, staged: a => staged(a), covers: () => { if (!STG) return 0; try { return JORM_DROWN.covers(STG.X); } catch (e) { return 0; } }, skyLit: () => { if (!STG) return 0; try { return JORM_DROWN.lit(STG.X); } catch (e) { return 0; } }, warm: () => { const G = GLJ(); if (G) G.warm(WHO); } /* v720 HD */, tick, fin, cast, choose, update, stop, outK, descent, entrance, interrupt, drawGround, drawFx, drawBodyFx, drawCine, drawBtn, gain, consume, water, CFG,
      camFocus: () => { try { if (STG) return JORM_DROWN.focus(STG.X, me); /* v720 HD */ if (UL && UL.active()) return UL.cam ? UL.cam() : null; return camPow(); } catch (e) { return null; } },
      parts: { drops: pDrops, ring: pRing, mist: pMist, bubs: pBubs, foam: pFoam, bead: pBead, light: jlight, fx: (k, x, y, life, R, kk, z) => fx(k, x, y, life, R, kk, z, 0, true), get n() { return JPC; } },
      get ul() { return UL; }, get fx() { return FX; }, get vortex() { return VORT; }, seed: v => { RS = (abs(v | 0) % 2147483646) + 1; } };
  }
  return { create, CFG, BIG, FXP, EVO, COL };
})();
if (typeof self !== 'undefined') self.JORM_MOVES = JORM_MOVES;
