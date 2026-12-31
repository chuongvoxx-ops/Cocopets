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
      UL = { a, t: 0, k: H.kOf(a), cx, cy, ax0: a.jr ? a.jr.hx : a.x, ay0: a.jr ? a.jr.hy : a.y, az0: a.jr ? a.jr.hz : 2, rel: 0, fx: null, seed: Math.random() * 1000, boss, pr: a.jr ? a.jr.pr : 0, th: Math.atan2(a.y - cy, a.x - cx), rc: hypot(a.x - cx, a.y - cy), dir: Math.random() < 0.5 ? -1 : 1, n: 0, dmg: 0 };
      if (!boss) { g.cineT = max(g.cineT || 0, UT.p6); me.inv = max(me.inv || 0, UT.p6 + 0.5); }
      UL.hd = !!(H.stage && H.stage.on(UL));   /* v720 HD: Drowned World's own stage (31z6) shows it all; every rule below stays */
      { const W = UL.hd ? null : WSo(); if (W) W.begin(cx, cy, { seed: UL.seed % 997, dir: UL.dir, boss }); }   // v496 WS
      SND.res(); SND.whale(); if (X.warmView && !UL.hd) try { X.warmView((boss ? CFG.zoomBoss : CFG.zoom) / max(0.3, g.zoomP || 1), null, null, 2.5); } catch (e) {}
      return true;
    }
    const active = () => !!UL;
    const pw = J => H.pwr0(J.a) * CFG.formK[J.k - 1];
    function hitAll(J, R, k, core, coreK, o) { let n = 0; const P0 = pw(J); for (const m of H.liv()) { const d = hypot(m.x - J.cx, m.y - J.cy); if (d > R + m.r) continue; const r = H.water(J.a, m, P0 * k * (1 - 0.35 * cl(d / R)) * (d < core ? 1 + coreK : 1), o); J.dmg += r || 0; n++; } return n; }
    function update(dt, dtReal) {
      warmT -= dtReal; if (warmT <= 0 && UL && !UL.hd && X.warmView) { warmT = 1; try { X.warmView((UL.boss ? CFG.zoomBoss : CFG.zoom) / max(0.3, g.zoomP || 1), null, null, 2.5); } catch (e) {} }
      if (!UL) return; const J = UL, a = J.a;
      if (me.dead || !H.S.list.includes(a)) { end(false); return; }
      const t0 = J.t; J.t += dtReal; const t = J.t, cross = x => t0 < x && t >= x;
      a.judg = true; a.hold = true; a.jA = 1;
      if (!J.boss) { if (t < UT.p6) { g.cineT = max(0.02, UT.p6 - t); me.inv = max(me.inv || 0, 0.4); } else if (t0 < UT.p6) g.cineT = 0; }
      // the camera: back to show the whole span, widest for the drowned arena, a punch at the detonation, home
      const zf = J.boss ? CFG.zoomBoss : CFG.zoom, zp = t < UT.p2 ? lerp(1, lerp(1, zf, 0.5), sstep(0, UT.p2, t)) : t < UT.p6 ? lerp(lerp(1, zf, 0.5), zf, sstep(UT.p2, UT.p3, t)) - (rmo() ? 0 : 0.035 * bump(t, UT.det - 0.05, UT.det, UT.det + 0.1, UT.det + 0.6)) : lerp(zf, 1, sstep(UT.p6 + 0.6, UT.len - 0.2, t));
      if (J.hd && !(H.stage && H.stage.live)) J.hd = false; if (J.hd) H.stage.step(t, dtReal); /* v720 HD */ g.zoomP = J.hd ? 1 : zp; g.zoomT = t < UT.len - 0.05 && !J.hd ? 0.25 : 0;
      motion(J, a, dtReal, t); sphere(J, a, t); wsDrive(J, a, t, dtReal);   // v496 WS: the water (JORM_WATER) follows the phases
      // the currents draw eligible smaller enemies toward C (never a boss, a stationary one, a proxy)
      if (t > UT.p3 && t < UT.det) { const v = CFG.pull * (t > UT.p4 ? 1.5 : 1); for (const m of H.liv()) { const d = hypot(m.x - J.cx, m.y - J.cy); if (d < CFG.R + m.r && d > 1) H.pull(m, J.cx, J.cy, v, dt, 0.35 * J.dir); } }
      // events
      if (cross(0.25)) { if (a.jr) a.jr.cry = 1; SND.cry(); }
      if (cross(0.9)) SND.turb(); if (cross(1.5)) { SND.crystal(); shk(4, 0.4); }
      if (cross(UT.p2)) { SND.res(); sfx('whoosh'); } if (cross(UT.p2 + 1)) SND.whale(); if (cross(UT.p3)) { SND.res(); try { if (typeof music !== 'undefined' && music.duck) music.duck(0.6, UT.p5 - UT.p3); } catch (e) {} }
      for (const tp of UT.pulses) if (cross(tp)) { hitAll(J, CFG.R, CFG.pulse, 0, 0, { kb: 0, chill: true }); if (J.hd) H.stage.hit('pulse'); SND.swirl(); shk(3, 0.2); pz('pulse', J); }
      for (const tp of UT.lc) if (cross(tp)) { hitAll(J, CFG.R * 0.8, CFG.lc, 0, 0, { kb: 0 }); if (J.hd) H.stage.hit('lc'); SND.release(); shk(5, 0.3); pz('lc', J); }
      if (t > UT.p3 && t < UT.det && gpu()) { J.pzT = (J.pzT || 0) - dtReal; if (J.pzT <= 0) { J.pzT = 0.06; pz('flow', J); } }
      if (cross(UT.p4)) SND.res(); if (cross(8.0)) note2(110, 0.9); if (cross(8.6)) note2(147, 0.9); if (cross(9.2)) note2(196, 1.0); if (cross(9.7)) note2(262, 0.6);   // (the crescendo)
      if (cross(UT.comp)) { try { if (X.sfx && X.sfx.duck) X.sfx.duck(0.05, UT.det - UT.comp + 0.15); if (typeof music !== 'undefined' && music.duck) music.duck(0.15, UT.det - UT.comp + 0.3); } catch (e) {} note2(41, 1.0); }
      if (cross(UT.det)) { det(J); if (J.hd) H.stage.hit('det'); }
      if (cross(UT.last)) { hitAll(J, CFG.lastR, CFG.last, 0, 0, { kb: 6, big: true }); if (J.hd) H.stage.hit('last'); SND.impact(); shk(12, 0.5); if (!gpu()) X.ring(J.cx, J.cy, 0.5, CFG.lastR, 0.8, COL.cyan, 0.35); pz('last', J); }
      if (cross(UT.home - 0.2)) SND.crystal(); if (cross(UT.diss)) { if (a.jr) a.jr.cry = 0.5; SND.whale(); if (a.jr) a.jr.kick = 1; }
      if (cross(UT.drop + 0.45)) { SND.ripple(); sfx('bubble'); pz('drop', J); }
      if (t >= UT.len) end(true);
    }
    /* (v532) the water the ultimate throws (look only: H.parts are 20g8's pooled droplets, mist, bubbles, foam and beads): spray off the
       pulses' wave fronts, droplets flung off the closing currents, the rupture's crown of water, the last wave's ring, the sphere's drop */
    function pz(kind, J) { const P = H.parts; if (!P || !gpu()) return; const x = J.cx, y = J.cy, R = CFG.R, rn = Math.random; try {
      if (kind === 'pulse') { P.ring(x, y, 0.1, 18, R * 0.85, 2.2, 3.6, 1.0); P.mist(x, y, 0.3, 3, R * 0.7, 1.8); }
      else if (kind === 'lc') { P.ring(x, y, 0.2, 16, R * 0.6, -2.4, 4.8, 1.1); P.bubs(x, y, 0.3, 6, R * 0.5, 1.2); }
      else if (kind === 'flow') { const an = rn() * TAU, d = R * (0.55 + 0.35 * rn()), dir = J.dir || 1; P.bead(x + cos(an) * d, y + sin(an) * d * 0.8, 0.2, x + cos(an + 0.7 * dir) * d * 0.6, y + sin(an + 0.7 * dir) * d * 0.48, 1.4 + 1.6 * rn(), 0.7, 1.1); if (rn() < 0.4) P.mist(x + cos(an) * d, y + sin(an) * d * 0.8, 0.3, 1, 0.6, 1.4); }
      else if (kind === 'det') { P.drops(x, y, 0.6, 40, 5.5, 9, 1.5); P.ring(x, y, 0.3, 28, 1.2, 4.5, 7, 1.4); P.mist(x, y, 0.8, 9, 3, 2.8); P.bubs(x, y, 0.6, 12, 2.5, 1.4); P.foam(x, y, 18, R * 0.6, 1.5); }
      else if (kind === 'last') { P.ring(x, y, 0.1, 30, R * 0.5, 4.2, 5.5, 1.3); P.mist(x, y, 0.3, 6, R * 0.7, 2.2); P.light(x, y, CFG.lastR, 0.3); }
      else if (kind === 'drop') { P.drops(x, y, 0.3, 20, 2.4, 6.5, 1.2); P.foam(x, y, 10, 2, 1.3); P.mist(x, y, 0.3, 4, 1.4, 2.0); }
    } catch (e) {} }
    function note2(f, d) { try { if (X.sfx && X.sfx.note) X.sfx.note(f, d, 'sine', 0.4, f * 0.9); } catch (e) {} }
    /* the detonation: stacks consumed, the major Water damage at the visible blast */
    function det(J) { const a = J.a, n = H.consume(a), k = 1 + H.CFG.pr.ult * min(8, n); J.prUsed = n; { const W = WSo(); if (W) W.burst(); }   // v496 WS: the sphere ruptures on the damage frame
      hitAll(J, CFG.R, CFG.det * k, CFG.core, CFG.coreK, { kb: 6, big: true, noCrit: true }); /* v496 JA: no screen flash (WS's rupture carries it; a bounded core in drawFx) */ shk(26, 0.9); g.hitStop = max(g.hitStop || 0, 0.08); SND.impact(); SND.release(); sfx('crash'); X.after && X.after(0.2, () => sfx('fanfare'));
      X.light && X.light(J.cx, J.cy, 5, 0.5); pz('det', J); /* v496 JA: a small light, not the field */ if (!gpu()) { X.boom(J.cx, J.cy, 5, '#5FD4FF', '#E6F8FF', { n: 40, shake: 0, smoke: 0 }); X.ring(J.cx, J.cy, 0.5, CFG.R, 0.8, '#BFEFFF', 0.4); X.splash(J.cx, J.cy, 3); } }
    /* the serpent's path through it: rises (I), a great circle round the rising sea (II, III), faster and closing (IV), a coil round the
       sinking sphere (IV, V; tightened, then flung open), released (VI) */
    /* (v496 JA) the serpent's flight: its HEAD flies and the body follows its path (20g8's rig), so every coil here is the head swimming it:
       I it rises, stretched, its head climbing over the arena; II-III it swims great circles round the gathering sea, the body trailing in
       the circle it swims; IV the circles close into a descending helix round the sinking sphere (the head watches the sphere), the body
       wrapping it turn by turn; V it tightens with the compression, and at the detonation the coil springs open (the head flung outward,
       a recoil wave down the body); VI it unwinds outward as the sea drains, one last serpentine pass over the arena, the head lifts, it
       dissolves. Each step eases the head toward a moving target (never a jump). */
    function motion(J, a, dt, t) { const ab = a.jr; if (!ab || !(dt > 0)) return; const h = H.sizeT(a), ms = H.MS(), hA = H.headAlt(a), P = a.jmS;
      const go = (x, y, z, k) => { const e = ex(k, dt); H.headTo(a, ab.hx + (x - ab.hx) * e, ab.hy + (y - ab.hy) * e, ab.hz + (z - ab.hz) * e, dt); };
      ab.waveK = 1; ab.stK = 1; const hU = 2.6 * ms; H.floor(a, t < UT.p6 + 0.6 ? 0 : 1);   // (v499 JA: it leaves the floor only for its ultimate: risen, coiling in the air; it lies down again as the sea drains)
      if (t < UT.p2) { H.relax(a, t < 0.6 ? 0.6 : 0); const u = sstep(0, UT.p2, t), tx = lerp(J.ax0, J.cx + cos(J.th) * 5, u), ty = lerp(J.ay0, J.cy + sin(J.th) * 5 * 0.8 - 1.0 * bump(t, 0, 1, 1.4, UT.p2), u);
        go(tx, ty, lerp(J.az0, hU * 1.25, sstep(0, 1.6, t)), 2.2); ab.stK = 1 + 0.12 * bump(t, 0.3, 1.2, 1.8, UT.p2); ab.lk.x = J.cx; ab.lk.y = J.cy; J.rc = 5; return; }
      if (t < UT.p4 + 0.3) { H.relax(a, 0); const w = t < UT.p3 ? 0.85 : 1.15; J.th += J.dir * w * dt; J.rc += ((t < UT.p3 ? 5 : 4.3) - J.rc) * ex(1.2, dt);
        const z = lerp(hU * 1.25, hU, sstep(UT.p2, UT.p2 + 1.2, t)) + 0.25 * ms * sin(J.th * 2);
        go(J.cx + cos(J.th) * J.rc, J.cy + sin(J.th) * J.rc * 0.8, z, 4); ab.lk.x = J.cx; ab.lk.y = J.cy; return; }
      if (t < UT.det) { H.relax(a, 0);   // the helix: tighter and lower turn by turn round the sphere, tightest at the compression
        const comp = sstep(UT.p5, UT.det - 0.05, t), Rc = SPH.r * 1.05 + 0.55 * ms - 0.25 * ms * comp; J.rc += (Rc - J.rc) * ex(1.6 + 3 * comp, dt);
        J.th += J.dir * (1.5 + 0.9 * comp) * dt * 4.3 / max(1.5, J.rc);
        const z = SPH.z + 0.5 * ms * (1 - comp) + 0.2 * sin(J.th * 1.5) * (1 - comp); go(J.cx + cos(J.th) * J.rc, J.cy + sin(J.th) * J.rc * 0.8, max(0.6, z), 5 + 4 * comp);
        ab.stK = 1 + 0.15 * sstep(UT.p4, UT.p4 + 1.2, t) - 0.06 * comp; ab.waveK = 0.6 - 0.4 * comp; ab.lk.x = SPH.x; ab.lk.y = SPH.y; return; }
      if (t < UT.p6 + 0.6) { H.relax(a, 0); if (!J.rel) { J.rel = 1; H.pulse(a); }   // the release: the coil springs open, the head thrown out and up
        const u = eout((t - UT.det) / 0.9); J.th += J.dir * lerp(2.2, 0.6, u) * dt; J.rc = lerp(J.rc, 5.2, ex(2.5, dt));
        go(J.cx + cos(J.th) * J.rc, J.cy + sin(J.th) * J.rc * 0.8, lerp(1.7, hU * 1.1, u), 5); ab.stK = 1.08; ab.waveK = 1.4; ab.lk.x = J.cx + cos(J.th) * 9; ab.lk.y = J.cy + sin(J.th) * 9; return; }
      // VI: the drain: one last serpentine pass (an S across the arena behind C), the head lifting, the body settling as it dissolves
      if (J.fx == null) { J.fx = ab.hx; J.fy = ab.hy; J.fs = J.cx - Math.sign(ab.hx - J.cx || 1) * 2.5; }
      const u = sstep(UT.p6 + 0.6, UT.len - 0.4, t), sx2 = lerp(J.fx, J.fs, u), sy2 = lerp(J.fy, J.cy - 2.2, u) + 1.4 * sin(u * TAU) * (1 - u * 0.5);
      H.relax(a, sstep(UT.diss, UT.len, t) * 0.7); go(sx2, sy2, hA * (1 + 0.25 * sstep(UT.home, UT.len, t)), 3); ab.waveK = 1.2;
      ab.lk.x = J.cx; ab.lk.y = J.cy - 6 * bump(t, UT.home, UT.home + 0.4, UT.len - 0.6, UT.len); void P; void h; }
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
    /* (v496 WS) the water of it, JORM_WATER (20g8c): streams lifted off the floor spiral in (I-II) and form a small lumpy mass at C that grows
       round (II), the currents gather round it (II-IV), it densifies and boils (IV), compresses (V, never smaller than ~0.55 of its size),
       hangs for a beat, ruptures on the damage frame (det -> burst) and releases its ten layers; VI drains. SPH follows it (the coil uses it). */
    const WSo = () => (typeof JORM_WATER !== 'undefined' && JORM_WATER.on !== undefined ? JORM_WATER : null), WSF = { ax: 0, ay: 0, body: null };
    function wsDrive(J, a, t, dt) { const W = WSo(); if (!W || !W.on) return;
      const g0 = sstep(UT.p2 - 0.8, UT.p3 + 0.4, t), comp = sstep(UT.p5, UT.det - 0.15, t), r = (lerp(0.35, 2.2, eout(g0)) - 0.45 * sstep(UT.p4, UT.p5, t)) * (1 - 0.42 * comp);
      if (t < UT.det) { SPH.x = J.cx; SPH.y = J.cy; SPH.z = lerp(4.2, 4.2 - 2.0, sstep(UT.p4, UT.p5, t)); SPH.r = r; SPH.on = sstep(UT.p2 - 1.0, UT.p2, t); }
      W.set({ x: J.cx, y: J.cy, z: t < UT.det ? SPH.z : 2.2, r: max(0.3, r), alpha: t < UT.det ? sstep(UT.p2 - 1.0, UT.p2 - 0.2, t) : 1, form: sstep(UT.p2 - 0.4, UT.p3 + 0.6, t),
        pressure: 0.15 + 0.3 * sstep(UT.p2, UT.p3, t) + 0.25 * sstep(UT.p3, UT.p4, t) + 0.3 * sstep(UT.p4, UT.p5, t), turb: 0.3 + 0.3 * sstep(UT.p4, UT.p5, t) + 0.4 * comp, compress: comp,
        hold: bump(t, UT.det - 0.34, UT.det - 0.24, UT.det - 0.03, UT.det), ribbons: 3 * sstep(UT.p2, UT.p3, t) + 3 * sstep(UT.p3, UT.p4, t) + 2 * sstep(UT.p4, UT.p4 + 1, t),
        ribbonSpeed: 1 + 0.5 * sstep(UT.p4, UT.p5, t), gather: t > 1.0 && t < UT.p3 + 0.4 ? 1 : 0 });
      const an = H.anchors(a), fk = bump(t, UT.p2 + 0.2, UT.p2 + 0.8, UT.det - 0.25, UT.det - 0.05);
      for (let i = 0; i < 8; i++) { const Tb = an && an.turb && an.turb[i]; if (Tb && fk > 0.01) W.feed(i, Tb.x, Tb.y, fk * (i < J.pr && t > UT.p4 ? 1 : 0.65)); else W.feed(i, 0, 0, 0); }
      if (t > UT.det) W.drain(sstep(UT.p6, UT.drop, t)); W.step(dt); }
    function wsGround(c, Q) { const W = WSo(); if (!W || !W.on) return; W.view(sx, sy, T(), low()); W.drawGround(c, Q); W.drawBack(c); }   // (Q: this floor pass; the sphere then gets a pass of its own)
    function wsFront(c, Q) { const W = WSo(); if (!W || !W.on || !UL) return; const r = H.anchors(UL.a); WSF.ax = UL.a.x; WSF.ay = UL.a.y; WSF.body = r && r.body ? r.body : null; W.drawFront(c, WSF.body ? WSF : null, Q); }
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
      P.dissolve = sstep(UT.diss, UT.len - 0.3, t); P.hdGone = J.hd && t < 0.6 ? sstep(0.02, 0.42, t) : 0; /* v720 HD: he falls into the well as water (seen only: the solver reads dissolve) */ P.neck.pitch = 0.55 * bump(t, UT.home, UT.home + 0.4, UT.len - 0.8, UT.len) - 0.25 * bump(t, UT.p5, UT.p5 + 0.2, UT.det, UT.det + 0.3);
      P.jaw = max(P.jaw, 0.6 * bump(t, 0.15, 0.35, 0.7, 1.1), 0.4 * bump(t, UT.det - 0.1, UT.det, UT.det + 0.2, UT.det + 0.8)); P.laurelSpin = 0.5 * sstep(0, 2.2, t) * (1 - sstep(UT.p6, UT.home, t)); P.laurelGlow = 1;
      P.sovereign = J.pr >= 8 && t < UT.det ? 1 : 0; P.pressure = t < UT.det ? J.pr : 0;
      // (v496 JA) the nucleus hands over to WS's sphere (JM's nucleusAlpha) as the sphere forms; the charge runs to every emitter while it feeds
      P.nucleusAlpha = WSo() && t < UT.det ? 1 - sstep(UT.p2 - 1.0, UT.p2 - 0.2, t) : 1; P.charge = bump(t, 0.4, 1.6, UT.det - 0.1, UT.det + 0.3); P.chargeTo = 'all'; P.chargeLevel = P.charge; P.machine = max(P.machine || 0, 0.8 * bump(t, 0.3, 1.5, UT.p6, UT.home)); }
    function end(done) { if (!UL) return; const J = UL, a = J.a; UL = null; if (H.stage) H.stage.off(done); /* v720 HD */ { const W = WSo(); if (W) W.end(); }   /* v496 WS */ if (g.cineT > 0 && J.t < UT.p6 && !J.boss) g.cineT = 0; g.zoomP = 1; g.zoomT = 0;   // (v496 JA: the WS tag had commented out the camera / freeze restore)
      a.judg = false; a.hold = false; a.jA = 1; const P = a.jmS; if (P) { P.reactorOpen = 0; P.nucleusRise = 0; P.nucleusScale = 1; P.lanternBeam = 0; P.stretch = 1; } if (a.jr) { a.jr.stK = 1; a.jr.waveK = 1; a.jr.floorT = 1; }
      if (done) { a.st = 'leave'; a.lv = 0.8; a.alpha = 0; a.waved = true; } }
    function stop() { end(false); }
    const CAM = { x: 0, y: 0, k: 0 };
    function cam() { const J = UL; if (!J) return null; const k = (J.boss ? 0.4 : 0.85) * bump(J.t, 0.2, 1.8, UT.p6 + 0.6, UT.len - 0.3); if (k < 0.01) return null; CAM.x = J.cx; CAM.y = J.cy - 1.3 * sstep(0.2, UT.p2, J.t); CAM.k = k; return CAM; }

    /* ================= drawing (world-anchored at C) ================= */
    const WS = [0, 0], W = (x, y, z) => { WS[0] = sx(x); WS[1] = sy(y) - (z || 0) * T(); return WS; };
    const lvOf = t => sstep(3.0, 5.0, t) * 1.12 * (1 - sstep(UT.p6 + 0.3, UT.drop - 0.4, t));
    const darkOf = (J, t) => (J.boss ? 0.55 : 1) * sstep(0.3, UT.p2, t) * (1 - sstep(UT.p6 + 0.3, UT.len - 0.4, t));
    /* the deep-blue atmosphere and the water's body under the waterline: plain fills before the painter (one each, cheap) */
    /* (v496 JA) the deep-blue atmosphere: ONE multiply fill (it darkens and blues the field, never adds light), lighter for a boss fight;
       over the floating sphere the multiply fades out (a feathered hole) so WS's sphere keeps its own deep sapphire and highlights */
    const MUL = k => `rgb(${Math.round(255 - 209 * k)},${Math.round(255 - 169 * k)},${Math.round(255 - 105 * k)})`;
    function tint(c) { const J = UL; if (!J || J.hd) return; const t = J.t, Wd = X.W ? X.W() : c.canvas.width, Hh = X.H ? X.H() : c.canvas.height, dk = darkOf(J, t), lv = lvOf(t);
      const s0 = min(0.58, 0.4 * dk + 0.2 * lv * (J.boss ? 0.5 : 1)); if (s0 < 0.01) return;
      c.save(); c.globalCompositeOperation = 'multiply'; let fs = MUL(s0);
      if (SPH.on > 0.05 && t < UT.det + 0.15) { const P = W(SPH.x, SPH.y, SPH.z), hx = P[0], hy = P[1], rr = max(6, SPH.r * T()), gr = c.createRadialGradient(hx, hy, rr * 0.85, hx, hy, rr * 1.6); gr.addColorStop(0, MUL(s0 * (1 - 0.9 * cl(SPH.on)))); gr.addColorStop(1, fs); fs = gr; }
      c.fillStyle = fs; c.fillRect(-20, -20, Wd + 40, Hh + 40); c.restore(); }
    function drawGround(c, Q0) { const J = UL; if (!J || J.hd) return; if (!gpu()) { wsGround(c); return; } /* v496 WS */ const t = J.t, Tz = T(), Q = Q0 || H.fgOpen(c), X0 = sx(J.cx), Y0 = sy(J.cy), lq = low() ? 0.5 : 1;
      // I-II: the Aquarius seal flowing beneath; II-VI: the flood (creeping in from the walls, then receding to them), its caustics
      const sg = sstep(0.2, 1.0, t) * (1 - sstep(UT.p3, UT.p4, t) * 0.6) * (1 - sstep(UT.p6, UT.home, t)); if (sg > 0.01) { FXP.sigil(Q, X0, Y0, Tz * 4.6, sstep(0.2, 1.6, t), t * 0.25, 1.2 * sg); Q.glow(X0, Y0, Tz * 5, COL.sap, 0.3 * sg, FSY); }
      const dry = t < UT.p6 ? 1 - sstep(2.8, 4.9, t) : sstep(12.3, 13.9, t), dep = t < UT.p6 ? sstep(2.8, 5.2, t) : 1 - sstep(UT.p6 + 0.3, 13.6, t), fa = 1 - sstep(13.6, 14.3, t);
      if (t > 2.8) FXP.flood(Q, X0, Y0, Tz * (CFG.RA + 1.5), dry, dep * (J.boss ? 0.6 : 0.8), J.seed % 40, t > UT.p6, fa * 0.75);
      // III-IV: the vast vortex the eight currents become (compressing in IV), and the currents themselves circling the arena
      const vk = sstep(UT.p3 + 0.6, UT.p4, t) * (1 - sstep(UT.det - 0.1, UT.det + 0.2, t)), vR = Tz * lerp(8, 3.6, sstep(UT.p4, UT.p5, t));
      if (vk > 0.01) FXP.vortex(Q, X0, Y0, vR, (0.32 + 0.38 * sstep(UT.p4, UT.p5, t)) * vk, 3, 1.4 * J.dir * (1 + sstep(UT.p4, UT.p5, t)), 0.6 * sstep(UT.p5, UT.det, t), vk);
      const cu = bump(t, UT.p3 - 0.4, UT.p3 + 0.4, UT.p4 + 0.4, UT.p4 + 1.2); if (cu > 0.01) { const Rr = lerp(6.8, 4.2, sstep(UT.p3 + 1, UT.p4 + 1, t)) * Tz; for (let j = 0; j < 8; j++) { const n = 12, th0 = j / 8 * TAU + t * 0.9 * J.dir; for (let i = 0; i < n; i++) { const th = th0 + J.dir * i / (n - 1) * 0.75; H.RX[i] = X0 + cos(th) * Rr; H.RY[i] = Y0 + sin(th) * Rr * FSY; H.RW[i] = Tz * 0.32 * sin(PI * i / (n - 1)) + 1; H.RA[i] = 0.75 * cu; } FXP.strip(Q, n, 1, j % 2 ? COL.pale : COL.cyan, 2.6, 0); } }
      // IV: the surface collapsing inward, waves curving toward the centre
      const cw = WSo() ? 0 : bump(t, UT.p4 + 0.3, UT.p4 + 0.6, UT.p5 + 0.2, UT.det); /* v496 JA: IV crest rings are WS's (removal list) */ if (cw > 0.01) for (let i = 0; i < 3; i++) { const ph = ((t - UT.p4) * 0.55 + i / 3) % 1; FXP.crest(Q, X0, Y0, Tz * lerp(9, 1.5, ph), 0.35, 1.1 * cw * sin(PI * ph), FSY); }
      // VI: the droplet's ripple (v496 WS: V's floor shockwaves, outward currents and the last arena-wide wave are JORM_WATER's now)
      { const u = (t - UT.drop - 0.45) / 0.9; if (u > 0 && u < 1) { const r = H.anchors(J.a), dx = r && r.droplet ? r.droplet.x : X0; FXP.ring(Q, dx, sy(J.a.y), Tz * 1.6, eout(u), 1 - u, FSY, 2); } }
      // (v496 JA) the underwater light and the walls of water now lie in the floor pass, UNDER the sphere and the entities: no light is added
      // over the sphere, the pet, the enemies or the telegraphs
      { const Wd = X.W ? X.W() : c.canvas.width, Hh = X.H ? X.H() : c.canvas.height, lv = lvOf(t); if (lv > 0.01) FXP.under(Q, Wd, Hh, lv, sstep(4.2, 5.4, t) * (1 - sstep(UT.p6, 13.2, t)) * (J.boss ? 0.6 : 1), bump(t, UT.p3, UT.p3 + 0.8, UT.p4 + 0.5, UT.p5) * (low() ? 0 : 1), (J.boss ? 0.5 : 0.75));
        const ris = sstep(2.6, 4.6, t) * (1 - sstep(UT.p6 + 0.2, 13.4, t)); if (ris > 0.01) FXP.wall(Q, X0, Y0, Tz * CFG.RA, Tz * 3.2, ris, 0.8 * J.dir, 0.3 + 0.3 * sstep(UT.p4, UT.p5, t), 3, 0.5); }
      wsGround(c, Q);   // v496 WS: the water's floor layers, then the sphere and its far currents (under the serpent)
      if (!Q0) H.fgClose(c); }
    function drawFx(c, Q0, P0) { const J = UL; if (!J || J.hd) return; const t = J.t, a = J.a, Tz = T(), r = H.anchors(a), lq = low() ? 0.5 : 1, G = GLJ();
      if (!gpu()) { wsGround(c); wsFront(c); return; } /* v496 WS: without the painter 20g8 never calls drawGround, so the water's plain-2D layers all come here */ const Q = Q0 || H.fgOpen(c), Wd = X.W ? X.W() : c.canvas.width, Hh = X.H ? X.H() : c.canvas.height, X0 = sx(J.cx), Y0 = sy(J.cy);
      // the underwater light over the field (one screen layer): its surface line climbing then sinking, shafts, bubbles, distant shapes
      void Wd; void Hh;   // (v496 JA: the underwater light and the walls moved to the floor pass, under the sphere)
      // the walls of water rising round the arena (II), sinking as it drains (VI)
      // V: one short, bounded bright core where the sphere ruptures (<= 2 tiles, ~0.3 s; none with reduced motion): WS's rupture carries the rest
      { const ck = rmo() ? 0 : bump(t, UT.det - 0.03, UT.det, UT.det + 0.06, UT.det + 0.32); if (ck > 0.01) { const P = W(J.cx, J.cy, 2.2), hx = P[0], hy = P[1]; Q.glow(hx, hy, Tz * 2.0, COL.cyan, 0.45 * ck); Q.glow(hx, hy, Tz * 0.8, '#F2FBFF', 0.75 * ck); } }
      // I: eight streams out of the turbines; II-IV: the wings feeding the sphere; IV-V: each pressure stack's turbine feeding it brighter
      if (r && r.turb) { const s1 = bump(t, 1.2, 1.8, UT.p2 + 0.2, UT.p2 + 0.8), s2 = bump(t, UT.p2 + 0.2, UT.p2 + 0.8, UT.det - 0.1, UT.det), [hx, hy] = W(SPH.x, SPH.y, SPH.z);
        for (let i = 0; i < 8; i++) { const Tb = r.turb[i], sd = Tb.x >= (r.laurel ? r.laurel.x : Tb.x) ? 1 : -1;
          if (s1 > 0.01) FXP.rib(Q, Tb.x, Tb.y, Tb.x + sd * Tz * 2, Tb.y - Tz * 1.5, Tb.x + sd * Tz * 3.2, Tb.y - Tz * (0.5 + (i >> 1) * 0.6), Tz * 0.22, Tz * 0.06, 0.8 * s1, 2.4, i % 2 ? COL.pale : COL.cyan, 0);
          void s2; void hx; void hy; } }   /* (v496 WS: II-V the wings' feeds into the sphere are JORM_WATER's) */
      // III-V: the lanterns' narrow streams into the sea
      if (r && r.lant && a.jmS && a.jmS.lanternBeam > 0.02) { const lb = a.jmS.lanternBeam; for (let i = 0; i < r.lant.length * lq; i++) { const L = r.lant[i], an = i * 2.4 + t * 0.6; FXP.rib(Q, L.x, L.y, L.x + cos(an) * Tz, L.y + Tz * 1.2, L.x + cos(an) * Tz * 2.5, L.y + Tz * (2.4 + sin(an)), Tz * 0.06, Tz * 0.02, 0.7 * lb, 3, COL.pale, 1, 8); } }
      // the floating ocean sphere (II-V): water, the model's nucleus mesh in it, its glow; crushed to a point (V); home (VI)
      if (SPH.on > 0.01 && SPH.r > 0.02 && t > UT.det) { const [hx, hy] = W(SPH.x, SPH.y, SPH.z)   /* (v496 WS: before the detonation the sphere is JORM_WATER's; this is the Heart flying home) */, rr = SPH.r * Tz, comp = sstep(UT.p5, UT.det - 0.08, t) * (t < UT.det ? 1 : 0);
        FXP.sphere(Q, hx, hy, rr, 0.75 + 0.25 * comp, J.seed % 50, 2 + 6 * comp, SPH.on); if (!low()) FXP.drops(Q, hx, hy, rr * 1.6, 0.5, 5, 2, 0.5, 0.6 * SPH.on, 1);
        Q.glow(hx, hy, rr * (2 + comp), COL.cyan, 0.4 * SPH.on); if (comp > 0.5) { Q.glow(hx, hy, Tz * (0.6 + 1.5 * comp), '#FFFFFF', comp); Q.star(hx, hy, Tz * 2.5 * comp, comp, '#F4FDFF'); }
        if (glOn() && P0 && G && G.drawParts) H.pp(P0, 'nucleus', hx, hy, rr * 0.45, t * 0.6, 0.2, SPH.on, 1.2 + comp); }
      // III: suspended motes and bubbles through the drowned field
      const sub = bump(t, UT.p3 - 0.3, UT.p3 + 0.5, UT.p6, UT.p6 + 1.2); if (sub > 0.01 && !low()) { FXP.drops(Q, X0, Y0 - Tz * 2, Tz * 8, 0.5, J.seed % 30, 1, 0.35, 0.35 * sub, 0.75); FXP.drops(Q, X0, Y0 - Tz * 3, Tz * 9, 0.5, J.seed % 30 + 7, 2, 0.3, 0.3 * sub, 0.7); }
      // V: the detonation's layers are JORM_WATER's (v496 WS: wsFront below)
      // VI: the Heart's last droplet falling into one ripple
      { const fd = bump(t, UT.drop - 0.3, UT.drop - 0.1, UT.drop + 0.4, UT.drop + 0.5); if (fd > 0.01 && r && r.droplet) { const d0 = r.droplet; FXP.sphere(Q, d0.x, d0.y, Tz * 0.16, 0.9, 2, 2, fd); Q.glow(d0.x, d0.y, Tz * 0.5, COL.cyan, 0.7 * fd); } }   // (the model lets the Heart's droplet fall, anchors.droplet)
      wsFront(c, Q);   // v496 WS: the near currents, feeds, droplets, the release (the vertebrae behind the sphere re-veiled)
      if (!Q0) H.fgClose(c);
      if (!P0 && glOn() && G && G.drawParts) drawSpec(c); }
    /* the spectral serpent of water-glass, circling the detonation (after the parts); without the model a ribbon of light does it */
    function drawSpec(c) { const J = UL; if (!J) return; const t = J.t, Tz = T(), G = GLJ(), sp = bump(t, UT.det + 0.02, UT.det + 0.35, UT.p6 + 0.2, UT.home); if (sp < 0.01) return;
      const X0 = sx(J.cx), Y0 = sy(J.cy), an0 = (t - UT.det) * 1.6 * J.dir, R = 5.6;
      for (let i = 0; i < SPS.path.length; i++) { const q = SPS.path[i], th = an0 - J.dir * i * 0.2; q[0] = cos(th) * R - cos(an0) * R; q[1] = sin(th) * R * 0.85 - sin(an0) * R * 0.85; q[2] = 3 + 0.6 * sin(i * 0.4 + t * 2); }
      if (glOn() && G && G.drawSpectral) { SPS.t = t; SPS.face = Math.atan2(-J.dir * cos(an0), J.dir * sin(an0)); SPS.fly = 3; SPO.fade = sstep(UT.p6, UT.home, t); SPO.alpha = 0.22 * sp; SPO.tile = Tz;
        try { G.drawSpectral(c, X0 + cos(an0) * R * Tz, Y0 + sin(an0) * R * 0.85 * Tz, Tz * ANIMA_SIZE[3] * 2.2, SPS, SPO); return; } catch (e) {} }
      if (!gpu()) return; const Q = H.fgOpen(c), n = SPS.path.length; for (let i = 0; i < n; i++) { const q = SPS.path[i]; H.RX[i] = X0 + (q[0] + cos(an0) * R) * Tz; H.RY[i] = Y0 + (q[1] + sin(an0) * R * 0.85) * Tz - q[2] * Tz; H.RW[i] = Tz * 0.55 * (1 - 0.8 * i / n) + 1; H.RA[i] = 0.6 * sp; }
      FXP.strip(Q, n, 1, COL.pale, 2, 0); Q.glow(H.RX[0], H.RY[0], Tz * 1.5, COL.pale, 0.6 * sp); H.fgClose(c); }
    /* screen space: the hush before the detonation (darker, still), the white of it */
    function drawCine(c, Wd, Hh) { const J = UL; if (!J || rmo()) return; const t = J.t, hush = bump(t, UT.comp - 0.2, UT.comp, UT.det - 0.02, UT.det), wh = bump(t, UT.det - 0.02, UT.det, UT.det + 0.05, UT.det + 0.5);
      c.save(); if (hush > 0.01) { c.fillStyle = `rgba(2,8,24,${(J.boss ? 0.15 : 0.35) * hush})`; c.fillRect(0, 0, Wd, Hh); } void wh; c.restore(); }   // (v496 JA: no full-screen white at the detonation)
    function warm() { gpu(); }
    return { start, update, pose, pose2, tint, drawGround, drawFx, drawSpec, drawCine, active, stop, warm, cam, UT, CFG, get ul() { return UL; } };
  }
  return { create, UT, CFG };
})();
if (typeof self !== 'undefined') self.JORM_ULT = JORM_ULT;
