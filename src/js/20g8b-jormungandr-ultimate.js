/* ---------- (v495 JA) Drowned World, Jörmungandr's ultimate (20g8 creates it; JORM_ULT.create(H2)) ----------
   Fires once, the frame its 30 s of active time run out; Jörmungandr stays (a.judg) until the last frame, then leaves. 14.6 s, six phases,
   every element anchored in the world at C (between the pet and the enemies' mass, fixed as it begins), so a moving camera never drags it:
     I   The Abyss Opens    0 - 2.4   it rises upright, the laurel turns, all eight wings to full span, the turbines race, the reactor's
                                      containment unfolds and the sapphire nucleus rises out of it, the lanterns light one by one, eight
                                      streams leave the turbines, the field darkens to deep ocean blue, the Aquarius seal flows beneath
     II  The Waters Rise    2.4 - 4.8 the nucleus leaves the chest and swells into a floating ocean sphere over C, fed by the wings; walls of
                                      water grow from the floor round the arena, the flood creeps in from them, the waterline climbs the
                                      screen; it swims a great circle round the rising sea
     III The World Drowns   4.8 - 7.6 underwater: a luminous surface overhead, caustics on the floor, shafts of light, bubbles, drifting
                                      motes, distant spectral shapes; eight currents circle the arena and merge into one vast vortex;
                                      four Water pulses (eligible smaller enemies drawn toward C); the lanterns stream into the sea
     IV  The Last Current   7.6 - 10  faster; the circle closes into a coil round the sphere as it sinks; the wing pairs set opposing
                                      currents; the surface collapses inward in curving waves; every pressure stack lights its turbine and
                                      feeds the sphere; two pulses; the world goes quiet but for the reactor's resonance
     V   Drowned World      10 - 11.6 the coil tightens, all eight wings spread, the sphere crushes to a blue-white point, a held instant,
                                      and the ocean detonates: flash, an expanding sphere of water, concentric shockwaves, curved water
                                      structures, droplets, foam crowns, eight eruptions, a towering column, the spectral serpent circling,
                                      and a last arena-wide shockwave. The major damage lands at the visible detonation (stacks consumed)
     VI  The Endless Cycle  11.6-14.6 the coil releases, the sea drains (the waterline sinks, the flood recedes to the walls, the walls
                                      sink, caustics fade), the nucleus flies home and the containment closes, the head lifts, one last
                                      wingbeat, the body dissolves into water; the Heart lasts, becomes a droplet, falls, one ripple.
   A temporary render layer only: no terrain, collision, navigation, enemy AI or controls are touched; allied pets keep moving freely. With a
   boss awake it keeps the player in control (no cinematic freeze, no invulnerability, a gentler zoom) and every boss telegraph is drawn
   over its water (the anima's layers lie under the enemy zones). FGFX kinds 1120..1131 (+24, 25, 130), JORM_GL.drawParts / drawSpectral. */
const JORM_ULT = (() => {
  const { sin, cos, hypot, max, min, pow } = Math, TAU = Math.PI * 2, PI = Math.PI, cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u;
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - pow(1 - cl(u), 3);
  const bump = (t, a, b, c, d) => sstep(a, b, t) * (1 - sstep(c, d, t)), ex = (r, dt) => 1 - Math.exp(-r * dt), FSY = 0.55;
  const UT = { p2: 2.4, p3: 4.8, p4: 7.6, p5: 10.0, comp: 10.2, det: 10.75, last: 11.2, p6: 11.6, home: 12.8, diss: 13.0, drop: 14.0, len: 14.6, pulses: [5.3, 6.0, 6.7, 7.4], lc: [8.5, 9.3] };
  /* the numbers (x P x formK): the currents' pulses, the Last Current's, the detonation (+coreK inside core tiles), the last shockwave; each
     pressure stack +ult (20g8 CFG.pr.ult) on the detonation; R the reach (tiles from C) */
  const CFG = { R: 10, RA: 8.5, pulse: 1.4, lc: 1.4, det: 15.5, core: 3.5, coreK: 0.35, last: 4, lastR: 12, formK: [1.2, 1.3, 1.0], zoom: 0.72, zoomBoss: 0.86, pull: 1.3 };
  function create(H) {
    const X = H.X, me = H.me, g = H.g, T = H.T, FXP = H.FXP, COL = H.COL, sx = x => X.sx(x), sy = y => X.sy(y);
    const { gpu, glOn, sfx, SND, shk, fla, rmo, LQ } = H, GLJ = () => (typeof JORM_GL !== 'undefined' ? JORM_GL : null), low = () => LQ() < 1;
    let UL = null, warmT = 0;
    const SPS = { evo: 7, t: 0, face: 1.62, fly: 3, alpha: 1, pathMix: 1, path: [], wingShape: 'ult', wingMix: 1, jaw: 0.3, sway: 0.6, enter: 1, dissolve: 0 }, SPO = { comp: 'lighter', fade: 0, tile: 1 };
    for (let i = 0; i < 28; i++) SPS.path.push([0, 0, 0]);
    const SPH = { x: 0, y: 0, z: 0, r: 0, on: 0 };   // the floating sphere: world tiles, its radius (tiles), shown 0..1
    function start(a) {
      if (!a || UL || a.jruOn) return false; a.jruOn = true; a.judg = true; a.jA = 1; a.hold = true;
      const c = H.crowd(me.x, me.y, 10, 3), cx = c ? lerp(me.x, c.x, 0.55) : lerp(me.x, a.x, 0.5), cy = c ? lerp(me.y, c.y, 0.55) : lerp(me.y, a.y, 0.5);
      const boss = !!(g.boss && !g.boss.dead && g.boss.act !== 'sleep') || X.mons.some(m => m.boss && !m.dead && hypot(m.x - me.x, m.y - me.y) < 16);
      UL = { a, t: 0, k: H.kOf(a), cx, cy, seed: Math.random() * 1000, boss, pr: a.jr ? a.jr.pr : 0, th: Math.atan2(a.y - cy, a.x - cx), rc: hypot(a.x - cx, a.y - cy), dir: Math.random() < 0.5 ? -1 : 1, n: 0, dmg: 0 };
      if (!boss) { g.cineT = max(g.cineT || 0, UT.p6); me.inv = max(me.inv || 0, UT.p6 + 0.5); }
      SND.res(); SND.whale(); if (X.warmView) try { X.warmView((boss ? CFG.zoomBoss : CFG.zoom) / max(0.3, g.zoomP || 1), null, null, 2.5); } catch (e) {}
      return true;
    }
    const active = () => !!UL;
    const pw = J => H.pwr0(J.a) * CFG.formK[J.k - 1];
    function hitAll(J, R, k, core, coreK, o) { let n = 0; const P0 = pw(J); for (const m of H.liv()) { const d = hypot(m.x - J.cx, m.y - J.cy); if (d > R + m.r) continue; const r = H.water(J.a, m, P0 * k * (1 - 0.35 * cl(d / R)) * (d < core ? 1 + coreK : 1), o); J.dmg += r || 0; n++; } return n; }
    function update(dt, dtReal) {
      warmT -= dtReal; if (warmT <= 0 && UL && X.warmView) { warmT = 1; try { X.warmView((UL.boss ? CFG.zoomBoss : CFG.zoom) / max(0.3, g.zoomP || 1), null, null, 2.5); } catch (e) {} }
      if (!UL) return; const J = UL, a = J.a;
      if (me.dead || !H.S.list.includes(a)) { end(false); return; }
      const t0 = J.t; J.t += dtReal; const t = J.t, cross = x => t0 < x && t >= x;
      a.judg = true; a.hold = true; a.jA = 1;
      if (!J.boss) { if (t < UT.p6) { g.cineT = max(0.02, UT.p6 - t); me.inv = max(me.inv || 0, 0.4); } else if (t0 < UT.p6) g.cineT = 0; }
      // the camera: back to show the whole span, widest for the drowned arena, a punch at the detonation, home
      const zf = J.boss ? CFG.zoomBoss : CFG.zoom, zp = t < UT.p2 ? lerp(1, lerp(1, zf, 0.5), sstep(0, UT.p2, t)) : t < UT.p6 ? lerp(lerp(1, zf, 0.5), zf, sstep(UT.p2, UT.p3, t)) - (rmo() ? 0 : 0.035 * bump(t, UT.det - 0.05, UT.det, UT.det + 0.1, UT.det + 0.6)) : lerp(zf, 1, sstep(UT.p6 + 0.6, UT.len - 0.2, t));
      g.zoomP = zp; g.zoomT = t < UT.len - 0.05 ? 0.25 : 0;
      motion(J, a, dtReal, t); sphere(J, a, t);
      // the currents draw eligible smaller enemies toward C (never a boss, a stationary one, a proxy)
      if (t > UT.p3 && t < UT.det) { const v = CFG.pull * (t > UT.p4 ? 1.5 : 1); for (const m of H.liv()) { const d = hypot(m.x - J.cx, m.y - J.cy); if (d < CFG.R + m.r && d > 1) H.pull(m, J.cx, J.cy, v, dt, 0.35 * J.dir); } }
      // events
      if (cross(0.25)) { if (a.jr) a.jr.cry = 1; SND.cry(); }
      if (cross(0.9)) SND.turb(); if (cross(1.5)) { SND.crystal(); shk(4, 0.4); }
      if (cross(UT.p2)) { SND.res(); sfx('whoosh'); } if (cross(UT.p2 + 1)) SND.whale(); if (cross(UT.p3)) { SND.res(); try { if (typeof music !== 'undefined' && music.duck) music.duck(0.6, UT.p5 - UT.p3); } catch (e) {} }
      for (const tp of UT.pulses) if (cross(tp)) { hitAll(J, CFG.R, CFG.pulse, 0, 0, { kb: 0, chill: true }); SND.swirl(); shk(3, 0.2); }
      for (const tp of UT.lc) if (cross(tp)) { hitAll(J, CFG.R * 0.8, CFG.lc, 0, 0, { kb: 0 }); SND.release(); shk(5, 0.3); }
      if (cross(UT.p4)) SND.res(); if (cross(8.0)) note2(110, 0.9); if (cross(8.6)) note2(147, 0.9); if (cross(9.2)) note2(196, 1.0); if (cross(9.7)) note2(262, 0.6);   // (the crescendo)
      if (cross(UT.comp)) { try { if (X.sfx && X.sfx.duck) X.sfx.duck(0.05, UT.det - UT.comp + 0.15); if (typeof music !== 'undefined' && music.duck) music.duck(0.15, UT.det - UT.comp + 0.3); } catch (e) {} note2(41, 1.0); }
      if (cross(UT.det)) det(J);
      if (cross(UT.last)) { hitAll(J, CFG.lastR, CFG.last, 0, 0, { kb: 6, big: true }); SND.impact(); shk(12, 0.5); if (!gpu()) X.ring(J.cx, J.cy, 0.5, CFG.lastR, 0.8, COL.cyan, 0.35); }
      if (cross(UT.home - 0.2)) SND.crystal(); if (cross(UT.diss)) { if (a.jr) a.jr.cry = 0.5; SND.whale(); if (a.jr) a.jr.kick = 1; }
      if (cross(UT.drop + 0.45)) { SND.ripple(); sfx('bubble'); }
      if (t >= UT.len) end(true);
    }
    function note2(f, d) { try { if (X.sfx && X.sfx.note) X.sfx.note(f, d, 'sine', 0.4, f * 0.9); } catch (e) {} }
    /* the detonation: stacks consumed, the major Water damage at the visible blast */
    function det(J) { const a = J.a, n = H.consume(a), k = 1 + H.CFG.pr.ult * min(8, n); J.prUsed = n;
      hitAll(J, CFG.R, CFG.det * k, CFG.core, CFG.coreK, { kb: 6, big: true, noCrit: true }); fla(0.14, '#BFE6FF'); shk(26, 0.9); g.hitStop = max(g.hitStop || 0, 0.08); SND.impact(); SND.release(); sfx('crash'); X.after && X.after(0.2, () => sfx('fanfare'));
      X.light && X.light(J.cx, J.cy, 12, 1.2); if (!gpu()) { X.boom(J.cx, J.cy, 5, '#5FD4FF', '#E6F8FF', { n: 40, shake: 0, smoke: 0 }); X.ring(J.cx, J.cy, 0.5, CFG.R, 0.8, '#BFEFFF', 0.4); X.splash(J.cx, J.cy, 3); } }
    /* the serpent's path through it: rises (I), a great circle round the rising sea (II, III), faster and closing (IV), a coil round the
       sinking sphere (IV, V; tightened, then flung open), released (VI) */
    function motion(J, a, dt, t) { const ab = a.jr; if (!ab) return; const h = H.sizeT(a), P = a.jmS;
      if (t < UT.p2) { H.mode(a, 'rise'); const tx = J.cx + (a.x - J.cx) * 0.6, ty = J.cy - 1.2; H.drive(a, lerp(a.x, tx, ex(1.2, dt)), lerp(a.y, ty, ex(1.2, dt)), lerp(ab.alt, 1.35 * h, ex(1.8, dt)), dt); ab.lk.x = J.cx; ab.lk.y = J.cy + 3; J.th = Math.atan2(a.y - J.cy, a.x - J.cx); J.rc = hypot(a.x - J.cx, a.y - J.cy); return; }
      const w = t < UT.p3 ? 0.9 : t < UT.p4 ? 1.2 : 1.7, coilOn = t > UT.p4 + 1.0 && t < UT.p6 + 0.3;
      if (t < UT.p6) J.th += J.dir * w * dt;
      if (!coilOn && t < UT.p6) { const rT = t < UT.p4 ? (t < UT.p3 ? 5 : 4.2) : lerp(4.2, 2.2, sstep(UT.p4, UT.p4 + 1.0, t)); J.rc += (rT - J.rc) * ex(1.5, dt); H.mode(a, 'trail');
        const z = lerp(1.35, 0.85, sstep(UT.p2, UT.p2 + 1, t)) * h; H.drive(a, J.cx + cos(J.th) * J.rc, J.cy + sin(J.th) * J.rc * 0.8, lerp(ab.alt, z, ex(2, dt)), dt); ab.lk.x = J.cx; ab.lk.y = J.cy; }
      else if (coilOn) { const Rc = SPH.r * 1.05 + 0.5 + (t > UT.det ? 1.4 * eout((t - UT.det) / 0.8) : -0.25 * sstep(UT.p5, UT.det, t)); J.rc += (Rc - J.rc) * ex(4, dt);
        H.coil(a, J.cx, J.cy, J.rc, SPH.z + 0.6, max(0.4, SPH.z - 1.0), J.th, J.dir); H.drive(a, lerp(a.x, J.cx + cos(J.th) * J.rc, ex(6, dt)), lerp(a.y, J.cy + sin(J.th) * J.rc, ex(6, dt)), lerp(ab.alt, SPH.z + 0.6, ex(4, dt)), dt); ab.lk.x = J.cx; ab.lk.y = J.cy; }
      else { H.mode(a, 'rest'); const tx = J.cx, ty = J.cy - 1.4; H.drive(a, lerp(a.x, tx, ex(1.5, dt)), lerp(a.y, ty, ex(1.5, dt)), lerp(ab.alt, H.CFG.body.fly * h * (1 - 0.3 * sstep(UT.diss, UT.len, t)), ex(1.5, dt)), dt); ab.lk.x = J.cx; ab.lk.y = J.cy - 6 * bump(t, UT.home, UT.home + 0.4, UT.len - 0.6, UT.len); }
      P.stretch = 1 + 0.3 * bump(t, UT.p4 + 0.7, UT.p4 + 1.4, UT.p6, UT.p6 + 0.8); }
    /* the floating ocean: born from the nucleus over the chest (I), drifting to C and swelling (II), sinking and shrinking (IV), crushed (V),
       home to the reactor (VI) */
    function sphere(J, a, t) { const ab = a.jr, h = H.sizeT(a), r = H.anchors(a), Tz = T();
      const homeX = a.x, homeY = a.y, homeZ = (ab ? ab.alt : 1) + 0.1; void r; void Tz;
      if (t < UT.p2) { SPH.on = 0; return; }
      if (t < UT.home) { const u = sstep(UT.p2, UT.p2 + 1.4, t); SPH.x = lerp(homeX, J.cx, u); SPH.y = lerp(homeY, J.cy, u); SPH.z = lerp(homeZ + 1.2, 4.2, u) - 2.5 * sstep(UT.p4, UT.p5, t);
        SPH.r = (lerp(0.35, 2.2, eout(sstep(UT.p2, UT.p3, t))) - 0.7 * sstep(UT.p4, UT.p5, t)) * (1 - 0.78 * sstep(UT.p5, UT.det - 0.08, t)); SPH.on = t < UT.det ? 1 : sstep(UT.p6 + 0.2, UT.home - 0.3, t);
        if (t > UT.det) { SPH.x = J.cx; SPH.y = J.cy; SPH.z = 1.7; SPH.r = 0.3 * SPH.on; } }
      else { const u = sstep(UT.home - 0.3, UT.home + 0.2, t); SPH.x = lerp(J.cx, homeX, u); SPH.y = lerp(J.cy, homeY, u); SPH.z = lerp(1.7, homeZ, u); SPH.r = 0.3 * (1 - u); SPH.on = 1 - u; }
      void h; }
    /* the pose (20g8 springs it): before the per-wing springs (wing targets, shape) and after (reactor, nucleus, lanterns, energy, dissolve) */
    function pose(a, P, ab) { const J = UL; if (!J || J.a !== a) return null; const t = J.t, W = ab.wT, Ws = ab.wTw, Wl = ab.wTl; let shape = 'ult', beat = 0.3;
      const sp = t < UT.p2 ? 1 + 7 * sstep(0.2, 2, t) : t < UT.p4 ? 6 : t < UT.p6 ? 8 + 4 * sstep(UT.p5, UT.det, t) : lerp(6, 1, sstep(UT.p6, UT.home, t));
      for (let i = 0; i < 8; i++) { W[i] = 1; Ws[i] = 0; Wl[i] = 0; ab.spinT[i] = sp * (t > UT.p4 && t < UT.p5 && i % 2 ? -1 : 1); }
      if (t >= UT.p2 && t < UT.p4) { shape = 'spread'; beat = 0.45; }
      else if (t >= UT.p4 && t < UT.p5) { shape = 'vortex'; for (let i = 0; i < 8; i++) { const p = i >> 1; W[i] = [0.9, 1, 0.45, 0.7][p]; Ws[i] = (p % 2 ? -0.55 : 0.5); Wl[i] = p === 2 ? -0.3 : 0.1; } beat = 0.2; }
      else if (t >= UT.p5 && t < UT.p6) { shape = t < UT.det - 0.1 ? 'contract' : 'ult'; const sp2 = t < UT.det - 0.15 ? 0.55 : 1; for (let i = 0; i < 8; i++) W[i] = sp2; beat = 0.1; }
      else if (t >= UT.p6) { shape = t < UT.diss + 0.3 ? 'rest' : 'fold'; for (let i = 0; i < 8; i++) W[i] = lerp(0.85, 0.5, sstep(UT.diss + 0.3, UT.len, t)); beat = 0.5 + 0.5 * bump(t, UT.diss - 0.2, UT.diss, UT.diss + 0.2, UT.diss + 0.5); }
      return { shape, beat, scale: 1 + 0.06 * bump(t, 0.4, 1.6, UT.p6, UT.home), enter: 1 }; }
    function pose2(a, P, ab) { const J = UL; if (!J || J.a !== a) return; const t = J.t;
      P.reactorOpen = sstep(0.6, 1.6, t) * (1 - sstep(UT.home, UT.home + 0.5, t));
      P.nucleusRise = t < UT.p2 ? 1.2 * sstep(1.2, 2.4, t) : t < UT.home ? 0 : 0; P.nucleusScale = t < UT.p2 ? 1 + 2 * sstep(1.4, 2.4, t) : t < UT.home ? 0.001 : 1;
      P.lanternSeq = sstep(0.8, 2.2, t); P.lanternGlow = 1 - sstep(UT.diss, UT.len - 0.5, t); P.lanternBeam = bump(t, UT.p3, UT.p3 + 0.5, UT.p5 + 0.3, UT.p6);
      P.reactorGlow = min(2, 1 + 1 * sstep(0, 1.6, t)) * (1 - 0.5 * sstep(UT.home, UT.len, t)); P.flow = 3 * (1 - 0.6 * sstep(UT.p6, UT.len, t)); P.glow = 0.8 * (1 - sstep(UT.p6, UT.len, t)); P.heartPulse = 0.6 + 0.4 * sin(t * 6);
      for (let i = 0; i < 8; i++) P.tGlow[i] = max(ab.lit[i], t < UT.p6 ? sstep(0.4 + i * 0.12, 0.9 + i * 0.12, t) * (t > UT.p4 ? 1 : 0.7) : 0.5 * (1 - sstep(UT.p6, UT.diss, t)));
      P.dissolve = sstep(UT.diss, UT.len - 0.3, t); P.neck.pitch = 0.55 * bump(t, UT.home, UT.home + 0.4, UT.len - 0.8, UT.len) - 0.25 * bump(t, UT.p5, UT.p5 + 0.2, UT.det, UT.det + 0.3);
      P.jaw = max(P.jaw, 0.6 * bump(t, 0.15, 0.35, 0.7, 1.1), 0.4 * bump(t, UT.det - 0.1, UT.det, UT.det + 0.2, UT.det + 0.8)); P.laurelSpin = 0.5 * sstep(0, 2.2, t) * (1 - sstep(UT.p6, UT.home, t)); P.laurelGlow = 1;
      P.sovereign = J.pr >= 8 && t < UT.det ? 1 : 0; P.pressure = t < UT.det ? J.pr : 0; }
    function end(done) { if (!UL) return; const J = UL, a = J.a; UL = null; if (g.cineT > 0 && J.t < UT.p6 && !J.boss) g.cineT = 0; g.zoomP = 1; g.zoomT = 0;
      a.judg = false; a.hold = false; a.jA = 1; const P = a.jmS; if (P) { P.reactorOpen = 0; P.nucleusRise = 0; P.nucleusScale = 1; P.lanternBeam = 0; P.stretch = 1; }
      if (done) { a.st = 'leave'; a.lv = 0.8; a.alpha = 0; a.waved = true; } }
    function stop() { end(false); }
    const CAM = { x: 0, y: 0, k: 0 };
    function cam() { const J = UL; if (!J) return null; const k = (J.boss ? 0.4 : 0.85) * bump(J.t, 0.2, 1.8, UT.p6 + 0.6, UT.len - 0.3); if (k < 0.01) return null; CAM.x = J.cx; CAM.y = J.cy - 1.3 * sstep(0.2, UT.p2, J.t); CAM.k = k; return CAM; }

    /* ================= drawing (world-anchored at C) ================= */
    const WS = [0, 0], W = (x, y, z) => { WS[0] = sx(x); WS[1] = sy(y) - (z || 0) * T(); return WS; };
    const lvOf = t => sstep(3.0, 5.0, t) * 1.12 * (1 - sstep(UT.p6 + 0.3, UT.drop - 0.4, t));
    const darkOf = (J, t) => (J.boss ? 0.55 : 1) * sstep(0.3, UT.p2, t) * (1 - sstep(UT.p6 + 0.3, UT.len - 0.4, t));
    /* the deep-blue atmosphere and the water's body under the waterline: plain fills before the painter (one each, cheap) */
    function tint(c) { const J = UL; if (!J) return; const t = J.t, Wd = X.W ? X.W() : c.canvas.width, Hh = X.H ? X.H() : c.canvas.height, dk = darkOf(J, t), lv = lvOf(t);
      c.save(); if (dk > 0.01) { c.fillStyle = `rgba(2,10,30,${0.3 * dk})`; c.fillRect(-20, -20, Wd + 40, Hh + 40); }
      if (lv > 0.01) { const ys = Hh / 2 + (1 - 2.2 * lv) * 0.56 * Hh; if (ys < Hh) { c.fillStyle = `rgba(4,26,70,${(J.boss ? 0.12 : 0.2) * min(1, lv * 1.5)})`; c.fillRect(-20, max(-20, ys), Wd + 40, Hh + 40 - max(-20, ys)); } }
      c.restore(); }
    function drawGround(c, Q0) { const J = UL; if (!J || !gpu()) return; const t = J.t, Tz = T(), Q = Q0 || H.fgOpen(c), X0 = sx(J.cx), Y0 = sy(J.cy), lq = low() ? 0.5 : 1;
      // I-II: the Aquarius seal flowing beneath; II-VI: the flood (creeping in from the walls, then receding to them), its caustics
      const sg = sstep(0.2, 1.0, t) * (1 - sstep(UT.p3, UT.p4, t) * 0.6) * (1 - sstep(UT.p6, UT.home, t)); if (sg > 0.01) { FXP.sigil(Q, X0, Y0, Tz * 4.6, sstep(0.2, 1.6, t), t * 0.25, 1.2 * sg); Q.glow(X0, Y0, Tz * 5, COL.sap, 0.3 * sg, FSY); }
      const dry = t < UT.p6 ? 1 - sstep(2.8, 4.9, t) : sstep(12.3, 13.9, t), dep = t < UT.p6 ? sstep(2.8, 5.2, t) : 1 - sstep(UT.p6 + 0.3, 13.6, t), fa = 1 - sstep(13.6, 14.3, t);
      if (t > 2.8) FXP.flood(Q, X0, Y0, Tz * (CFG.RA + 1.5), dry, dep * (J.boss ? 0.6 : 0.8), J.seed % 40, t > UT.p6, fa * 0.75);
      // III-IV: the vast vortex the eight currents become (compressing in IV), and the currents themselves circling the arena
      const vk = sstep(UT.p3 + 0.6, UT.p4, t) * (1 - sstep(UT.det - 0.1, UT.det + 0.2, t)), vR = Tz * lerp(8, 3.6, sstep(UT.p4, UT.p5, t));
      if (vk > 0.01) FXP.vortex(Q, X0, Y0, vR, (0.32 + 0.38 * sstep(UT.p4, UT.p5, t)) * vk, 3, 1.4 * J.dir * (1 + sstep(UT.p4, UT.p5, t)), 0.6 * sstep(UT.p5, UT.det, t), vk);
      const cu = bump(t, UT.p3 - 0.4, UT.p3 + 0.4, UT.p4 + 0.4, UT.p4 + 1.2); if (cu > 0.01) { const Rr = lerp(6.8, 4.2, sstep(UT.p3 + 1, UT.p4 + 1, t)) * Tz; for (let j = 0; j < 8; j++) { const n = 12, th0 = j / 8 * TAU + t * 0.9 * J.dir; for (let i = 0; i < n; i++) { const th = th0 + J.dir * i / (n - 1) * 0.75; H.RX[i] = X0 + cos(th) * Rr; H.RY[i] = Y0 + sin(th) * Rr * FSY; H.RW[i] = Tz * 0.32 * sin(PI * i / (n - 1)) + 1; H.RA[i] = 0.75 * cu; } FXP.strip(Q, n, 1, j % 2 ? COL.pale : COL.cyan, 2.6, 0); } }
      // IV: the surface collapsing inward, waves curving toward the centre
      const cw = bump(t, UT.p4 + 0.3, UT.p4 + 0.6, UT.p5 + 0.2, UT.det); if (cw > 0.01) for (let i = 0; i < 3; i++) { const ph = ((t - UT.p4) * 0.55 + i / 3) % 1; FXP.crest(Q, X0, Y0, Tz * lerp(9, 1.5, ph), 0.35, 1.1 * cw * sin(PI * ph), FSY); }
      // V: the shockwaves (concentric), the outward currents, the last arena-wide wave; VI: the droplet's ripple
      for (let i = 0; i < 3; i++) { const u = (t - UT.det - i * 0.14) / 1.3; if (u > 0 && u < 1) { FXP.ring(Q, X0, Y0, Tz * CFG.R * (0.7 + 0.25 * i), eout(u), 1.0 * (1 - sstep(0.55, 1, u)), FSY, i * 5); FXP.crest(Q, X0, Y0, Tz * CFG.R * eout(u) * (0.6 + 0.2 * i), 0.3, 0.8 * (1 - u), FSY); } }
      { const u = (t - UT.det) / 1.4; if (u > 0 && u < 1 && lq > 0.6) for (let j = 0; j < 12; j++) { const n = 10, an = j / 12 * TAU + J.seed; for (let i = 0; i < n; i++) { const v = i / (n - 1), rr = Tz * (1 + 8 * eout(u) * v), th = an + 0.5 * v * J.dir; H.RX[i] = X0 + cos(th) * rr; H.RY[i] = Y0 + sin(th) * rr * FSY; H.RW[i] = Tz * 0.3 * (1 - v) + 1; H.RA[i] = 0.7 * (1 - u) * sin(PI * min(1, v * 1.2)); } FXP.strip(Q, n, 1, COL.pale, 3, 2); } }
      { const u = (t - UT.last) / 1.6; if (u > 0 && u < 1) { FXP.ring(Q, X0, Y0, Tz * CFG.lastR, eout(u), 0.8 * (1 - u), FSY, 9); FXP.crest(Q, X0, Y0, Tz * CFG.lastR * eout(u), 0.2, 1.1 * (1 - u), FSY); } }
      { const u = (t - UT.drop - 0.45) / 0.9; if (u > 0 && u < 1) { const r = H.anchors(J.a), dx = r && r.droplet ? r.droplet.x : X0; FXP.ring(Q, dx, sy(J.a.y), Tz * 1.6, eout(u), 1 - u, FSY, 2); } }
      if (!Q0) H.fgClose(c); }
    function drawFx(c, Q0, P0) { const J = UL; if (!J) return; const t = J.t, a = J.a, Tz = T(), r = H.anchors(a), lq = low() ? 0.5 : 1, G = GLJ();
      if (!gpu()) return; const Q = Q0 || H.fgOpen(c), Wd = X.W ? X.W() : c.canvas.width, Hh = X.H ? X.H() : c.canvas.height, X0 = sx(J.cx), Y0 = sy(J.cy);
      // the underwater light over the field (one screen layer): its surface line climbing then sinking, shafts, bubbles, distant shapes
      const lv = lvOf(t); if (lv > 0.01) FXP.under(Q, Wd, Hh, lv, sstep(4.2, 5.4, t) * (1 - sstep(UT.p6, 13.2, t)) * (J.boss ? 0.6 : 1), bump(t, UT.p3, UT.p3 + 0.8, UT.p4 + 0.5, UT.p5) * (low() ? 0 : 1), J.boss ? 0.7 : 1);
      // the walls of water rising round the arena (II), sinking as it drains (VI)
      const ris = sstep(2.6, 4.6, t) * (1 - sstep(UT.p6 + 0.2, 13.4, t)); if (ris > 0.01) FXP.wall(Q, X0, Y0, Tz * CFG.RA, Tz * 3.2, ris, 0.8 * J.dir, 0.3 + 0.3 * sstep(UT.p4, UT.p5, t), 3, 0.6);
      // I: eight streams out of the turbines; II-IV: the wings feeding the sphere; IV-V: each pressure stack's turbine feeding it brighter
      if (r && r.turb) { const s1 = bump(t, 1.2, 1.8, UT.p2 + 0.2, UT.p2 + 0.8), s2 = bump(t, UT.p2 + 0.2, UT.p2 + 0.8, UT.det - 0.1, UT.det), [hx, hy] = W(SPH.x, SPH.y, SPH.z);
        for (let i = 0; i < 8; i++) { const Tb = r.turb[i], sd = Tb.x >= (r.laurel ? r.laurel.x : Tb.x) ? 1 : -1;
          if (s1 > 0.01) FXP.rib(Q, Tb.x, Tb.y, Tb.x + sd * Tz * 2, Tb.y - Tz * 1.5, Tb.x + sd * Tz * 3.2, Tb.y - Tz * (0.5 + (i >> 1) * 0.6), Tz * 0.22, Tz * 0.06, 0.8 * s1, 2.4, i % 2 ? COL.pale : COL.cyan, 0);
          if (s2 > 0.01 && SPH.on > 0.1) { const pk = i < J.pr && t > UT.p4 ? 1 : 0; FXP.rib(Q, Tb.x, Tb.y, lerp(Tb.x, hx, 0.5) + sd * Tz, min(Tb.y, hy) - Tz * 1.2, hx, hy, Tz * (0.18 + 0.1 * pk), Tz * 0.08, (0.6 + 0.4 * pk) * s2, 2.4 + pk, pk ? '#FFFFFF' : i % 2 ? COL.pale : COL.cyan, 0); } } }
      // III-V: the lanterns' narrow streams into the sea
      if (r && r.lant && a.jmS && a.jmS.lanternBeam > 0.02) { const lb = a.jmS.lanternBeam; for (let i = 0; i < r.lant.length * lq; i++) { const L = r.lant[i], an = i * 2.4 + t * 0.6; FXP.rib(Q, L.x, L.y, L.x + cos(an) * Tz, L.y + Tz * 1.2, L.x + cos(an) * Tz * 2.5, L.y + Tz * (2.4 + sin(an)), Tz * 0.06, Tz * 0.02, 0.7 * lb, 3, COL.pale, 1, 8); } }
      // the floating ocean sphere (II-V): water, the model's nucleus mesh in it, its glow; crushed to a point (V); home (VI)
      if (SPH.on > 0.01 && SPH.r > 0.02) { const [hx, hy] = W(SPH.x, SPH.y, SPH.z), rr = SPH.r * Tz, comp = sstep(UT.p5, UT.det - 0.08, t) * (t < UT.det ? 1 : 0);
        FXP.sphere(Q, hx, hy, rr, 0.75 + 0.25 * comp, J.seed % 50, 2 + 6 * comp, SPH.on); if (!low()) FXP.drops(Q, hx, hy, rr * 1.6, 0.5, 5, 2, 0.5, 0.6 * SPH.on, 1);
        Q.glow(hx, hy, rr * (2 + comp), COL.cyan, 0.4 * SPH.on); if (comp > 0.5) { Q.glow(hx, hy, Tz * (0.6 + 1.5 * comp), '#FFFFFF', comp); Q.star(hx, hy, Tz * 2.5 * comp, comp, '#F4FDFF'); }
        if (glOn() && P0 && G && G.drawParts) H.pp(P0, 'nucleus', hx, hy, rr * 0.45, t * 0.6, 0.2, SPH.on, 1.2 + comp); }
      // III: suspended motes and bubbles through the drowned field
      const sub = bump(t, UT.p3 - 0.3, UT.p3 + 0.5, UT.p6, UT.p6 + 1.2); if (sub > 0.01 && !low()) { FXP.drops(Q, X0, Y0 - Tz * 2, Tz * 8, 0.5, J.seed % 30, 1, 0.35, 0.35 * sub, 0.75); FXP.drops(Q, X0, Y0 - Tz * 3, Tz * 9, 0.5, J.seed % 30 + 7, 2, 0.3, 0.3 * sub, 0.7); }
      // V: the detonation's layers
      const u = (t - UT.det) / 1.6; if (u > -0.02 && u < 1) { const k2 = 1 - sstep(0.55, 1, u), uu = cl(u);
        Q.glow(X0, Y0 - Tz * 1.7, Tz * (1.6 + 1.6 * eout(uu)), '#FFFFFF', (rmo() ? 0.25 : 0.5) * (1 - sstep(0, 0.18, uu))); Q.glow(X0, Y0 - Tz * 1.7, Tz * 5 * eout(uu), COL.sap, 0.18 * k2);   // (a brief bounded core, never a full-screen white)
        FXP.sphere(Q, X0, Y0 - Tz * 1.7 * (1 - uu), Tz * (0.5 + 5.5 * eout(uu * 1.4)), 0.5, 11, 4, 0.22 * (1 - sstep(0.1, 0.5, uu)));
        for (let i = 0; i < 3; i++) FXP.ring(Q, X0, Y0 - Tz * 1.7, Tz * (4 + 3 * i) * eout(cl(uu * 1.3 - i * 0.08)), 0.9, 0.8 * k2 * (1 - 0.25 * i), [0.32, 0.6, 1][i], i + 1);
        FXP.stream(Q, X0, Y0, X0, Y0 - Tz * (3 + 9 * eout(uu * 2)), Tz * (1.3 - 0.5 * uu), 0.9, 3, 5, 0.7 * k2); Q.glow(X0, Y0 - Tz * 5, Tz * 3, COL.pale, 0.5 * k2);
        for (let i = 0; i < 8; i++) { const an = i / 8 * TAU + 0.2, rr = Tz * (2 + 2.5 * eout(uu)), x = X0 + cos(an) * rr, y = Y0 + sin(an) * rr * FSY; FXP.splash(Q, x, y, Tz * 1.6, Tz * (2.2 + 1.6 * sin(PI * cl(uu * 1.5))), uu, i * 7, 0.6 * k2); FXP.stream(Q, x, y, x + cos(an) * Tz * 2.2, y + sin(an) * Tz * 1.2 * FSY - Tz * 3.5 * eout(uu * 2), Tz * 0.55, 0.85, i, 4, 0.9 * k2); }
        if (lq > 0.6) for (let j = 0; j < 8; j++) { const n = 14, an = j / 8 * TAU + J.seed * 0.1; for (let i = 0; i < n; i++) { const v = i / (n - 1), rr = Tz * (1.2 + 6.5 * eout(uu) * v), th = an + J.dir * 1.1 * v; H.RX[i] = X0 + cos(th) * rr; H.RY[i] = Y0 - Tz * 1.2 * (1 - v) + sin(th) * rr * 0.55; H.RW[i] = Tz * 0.5 * (1 - 0.6 * v) + 1; H.RA[i] = 0.45 * k2 * sin(PI * min(1, v * 1.1)); } FXP.strip(Q, n, 1, j % 2 ? COL.pale : COL.cyan, 2.6, 0); }   // (curved water structures: broad spiral arms of water flung out)
        FXP.drops(Q, X0, Y0 - Tz * 1.7, Tz * 9, uu, 31, 0, 0.6, 0.35, 0.75); FXP.drops(Q, X0, Y0 - Tz * 1.2, Tz * 6, cl(uu * 1.2), 47, 0, 0.5 * lq, 0.3, 0.7); }
      // VI: the Heart's last droplet falling into one ripple
      { const fd = bump(t, UT.drop - 0.3, UT.drop - 0.1, UT.drop + 0.4, UT.drop + 0.5); if (fd > 0.01 && r && r.droplet) { const d0 = r.droplet; FXP.sphere(Q, d0.x, d0.y, Tz * 0.16, 0.9, 2, 2, fd); Q.glow(d0.x, d0.y, Tz * 0.5, COL.cyan, 0.7 * fd); } }   // (the model lets the Heart's droplet fall, anchors.droplet)
      if (!Q0) H.fgClose(c);
      if (!P0 && glOn() && G && G.drawParts) drawSpec(c); }
    /* the spectral serpent of water-glass, circling the detonation (after the parts); without the model a ribbon of light does it */
    function drawSpec(c) { const J = UL; if (!J) return; const t = J.t, Tz = T(), G = GLJ(), sp = bump(t, UT.det + 0.02, UT.det + 0.35, UT.p6 + 0.2, UT.home); if (sp < 0.01) return;
      const X0 = sx(J.cx), Y0 = sy(J.cy), an0 = (t - UT.det) * 1.6 * J.dir, R = 5.6;
      for (let i = 0; i < SPS.path.length; i++) { const q = SPS.path[i], th = an0 - J.dir * i * 0.2; q[0] = cos(th) * R - cos(an0) * R; q[1] = sin(th) * R * 0.85 - sin(an0) * R * 0.85; q[2] = 3 + 0.6 * sin(i * 0.4 + t * 2); }
      if (glOn() && G && G.drawSpectral) { SPS.t = t; SPS.face = Math.atan2(-J.dir * cos(an0), J.dir * sin(an0)); SPS.fly = 3; SPO.fade = sstep(UT.p6, UT.home, t); SPO.alpha = 0.32 * sp; SPO.tile = Tz;
        try { G.drawSpectral(c, X0 + cos(an0) * R * Tz, Y0 + sin(an0) * R * 0.85 * Tz, Tz * ANIMA_SIZE[3] * 2.2, SPS, SPO); return; } catch (e) {} }
      if (!gpu()) return; const Q = H.fgOpen(c), n = SPS.path.length; for (let i = 0; i < n; i++) { const q = SPS.path[i]; H.RX[i] = X0 + (q[0] + cos(an0) * R) * Tz; H.RY[i] = Y0 + (q[1] + sin(an0) * R * 0.85) * Tz - q[2] * Tz; H.RW[i] = Tz * 0.55 * (1 - 0.8 * i / n) + 1; H.RA[i] = 0.6 * sp; }
      FXP.strip(Q, n, 1, COL.pale, 2, 0); Q.glow(H.RX[0], H.RY[0], Tz * 1.5, COL.pale, 0.6 * sp); H.fgClose(c); }
    /* screen space: the hush before the detonation (darker, still), the white of it */
    function drawCine(c, Wd, Hh) { const J = UL; if (!J || rmo()) return; const t = J.t, hush = bump(t, UT.comp - 0.2, UT.comp, UT.det - 0.02, UT.det), wh = bump(t, UT.det - 0.02, UT.det, UT.det + 0.05, UT.det + 0.5);
      c.save(); if (hush > 0.01) { c.fillStyle = `rgba(2,8,24,${(J.boss ? 0.15 : 0.35) * hush})`; c.fillRect(0, 0, Wd, Hh); } if (wh > 0.01) { c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(220,246,255,${(J.boss ? 0.04 : 0.08) * wh})`; c.fillRect(0, 0, Wd, Hh); } c.restore(); }
    function warm() { gpu(); }
    return { start, update, pose, pose2, tint, drawGround, drawFx, drawSpec, drawCine, active, stop, warm, cam, UT, CFG, get ul() { return UL; } };
  }
  return { create, UT, CFG };
})();
if (typeof self !== 'undefined') self.JORM_ULT = JORM_ULT;
