/* ---------- (BH) Final Judgement, Bahamut's ultimate (20gd creates it: BAHA_ULT.create(H2)) ----------
   The highest-damage attack in Cocopets. It fires once, as his 30 s of active time run out (20g's own rule: the banner, then fin), and he
   stays (a.judg) until its last frame is done. 6.0 s on the FIGHT's clock (game time: it pauses, slows and hit-stops with the game); every
   marker below scales with CFG.len, the detonation always at 60% of the cast. The player keeps full control of the Cocopet: nothing is
   frozen, no invulnerability is given, enemy warnings stay drawn over its floor layers.
     0.00 - 0.75  Ascent        he rises above the fight, all six wings spread; the impact point is marked on legal ground (it follows the
                                chosen mass of enemies until the beam fires)
     0.75 - 2.35  Convergence   the Star Core opens; the eight tendrils reverse and spiral into a small dense scarlet sphere at the muzzle,
                                which contracts as the sound rises; the gold joints lock in succession; the sky darkens
     2.35 - 3.45  Release       the aim is LOCKED; a white-hot red beam leaves the mouth through three gold rings, each flaring as the beam
                                passes it, and strikes the marked ground
     3.45 - 3.60  Silence       the beam thins to a thread, the impact collapses to a point, the sound is ducked
     3.60         DETONATION    the whole 4 x U (BAHA_DMG.plan().ult), once, to every eligible living hostile of the active encounter: one
                                starburst, one number a target, one deep impact
     3.60 - 6.00  Aftermath     a white-gold column boils up into a colossal scarlet mushroom cloud (the bright column, the dark rolling cap,
                                the fine scarlet ring: three shapes), condensation rings round the stem, a shockwave and its dust wall
                                crossing the floor to the horizon, a delayed rolling rumble; the rings break up; he settles
   DAMAGE is resolved once, by the simulation: when the fight's clock crosses the marker (t0 < det <= t: a long frame that skips past it
   still fires it), latched for the cast, de-duplicated by summon instance + cast id + hit index + canonical target (a boss of many parts is
   one target: its proxies are never targets, a part that names its body counts as that body). Eligible: living, strikable (not asleep,
   arriving, buried, falling or an invulnerable part), inside the established ultimate radius of the locked impact point, and of the same
   encounter (the impact's room or the pet's; open ground and corridors by line of sight): never another room, a preview or an ally. The
   charge, beam, rings, cloud, debris and shockwave are pictures: they never deal damage. An interrupt before the detonation (the stage
   ends, he is dismissed, the pet falls) cancels the pending damage; after it, nothing is repeated or taken back. Everything is let go on
   despawn, death, a scene change or a cancel, and nothing here touches the other binding slot. */
const BAHA_ULT = (() => {
  const { sin, cos, hypot, max, min, pow, floor, atan2, abs, sqrt, PI } = Math, TAU = PI * 2, cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u;
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - pow(1 - cl(u), 3), bump = (t, a, b, c, d) => sstep(a, b, t) * (1 - sstep(c, d, t));
  /* the timeline (s at len 6.0; fractions of the cast otherwise), the radius, the picture's sizes (tiles) */
  const CFG = { len: 6.0, asc: 0.75, conv: 2.35, rel: 3.45, det: 3.60, R: 16, riseZ: 2.0, rings: [0.3, 0.54, 0.78], beamT: 0.2, cloudH: 10, capR: 6.6, shockR: 27, sq: 0.36, dark: 0.46, darkBoss: 0.28, zoom: 0.6, zoomRm: 0.86, beamW: 2.1 };   /* (nuclear in scale: the camera pulls back to 0.6 as the beam fires; the cap then spans a phone's whole width, the column runs the height of the play area, the shock leaves the screen) */
  function create(H) {
    const X = H.X, me = H.me, g = H.g, T = H.T, S = H.S, FX = H.FX, COL = H.COL, SND = H.SND, sx = H.sx, sy = H.sy, rmo = H.rmo, lowFx = H.lowFx, shk = H.shk, note = H.note, hiss = H.hiss;
    const sc = CFG.len / 6, UT = { asc: CFG.asc * sc, conv: CFG.conv * sc, rel: CFG.rel * sc, det: CFG.len * 0.6, len: CFG.len };   // (the detonation at 60% of the cast, whatever its length)
    let UL = null; const AW = { x: 0, y: 0, z: 0 }, HITS = new Set(), EL = [];
    const fx = () => (FX && !H.noFx() ? FX : null);
    /* ---- who the judgement may fall on ---- */
    const roomAt = (x, y) => { const M = X.M; if (!M || !M.RM || !M.MW) return -2; const tx = floor(x), ty = floor(y); if (tx < 0 || ty < 0 || tx >= M.MW || (M.MH && ty >= M.MH)) return -1; const r = M.RM[ty * M.MW + tx]; return r == null ? -1 : r; };
    const canon = m => { const b = m.partOf || m.owner || m.body || m.parent; return b && typeof b === 'object' && !b.dead && X.mons.indexOf(b) >= 0 ? b : m; };
    function eligible(J, out) { out.length = 0; const R = CFG.R, ri = J.room, rp = roomAt(me.x, me.y);
      for (const m of H.liv()) { if (!H.strikable(m)) continue; if (hypot(m.x - J.ix, m.y - J.iy) > R + (m.r || 0.4)) continue;
        const rm = roomAt(m.x, m.y); let ok = rm === -2 || (rm >= 0 && (rm === ri || rm === rp));
        if (!ok && (rm < 0 || (ri < 0 && rp < 0))) { try { ok = !X.los || X.los(J.ix, J.iy, m.x, m.y) || X.los(me.x, me.y, m.x, m.y); } catch (e) { ok = true; } }   // (open ground, a corridor: by line of sight; a different room: never)
        if (ok) out.push(m); }
      return out; }
    /* the impact point: the boss when one is awake, else the densest mass of the enemies in reach, else ahead of the pet; put on legal ground */
    function aimPoint(J) { let bx = me.x, by = me.y - 2.2, best = -1, boss = null; const L = H.liv();
      for (const m of L) { if (!H.strikable(m) || hypot(m.x - me.x, m.y - me.y) > 12) continue; if (m.boss) { boss = m; break; } let n = 0; for (const q of L) if (H.strikable(q) && hypot(q.x - m.x, q.y - m.y) < 2.6) n++; n -= hypot(m.x - me.x, m.y - me.y) * 0.08; if (n > best) { best = n; bx = m.x; by = m.y; } }
      if (boss) { bx = boss.x; by = boss.y; }
      /* kept where the player can see it (the camera stays on the pet, and a phone's screen is under eight tiles wide): the judgement falls inside
         the view, its cloud under the top of the screen; who it strikes does not depend on this (the whole encounter within its radius) */
      try { const W = X.W ? X.W() : 0, Hh = X.H ? X.H() : 0, kx = sx(me.x + 1) - sx(me.x); if (W > 0 && Hh > 0 && kx > 1) { const wx = p => me.x + (p - sx(me.x)) / kx, wy = p => me.y + (p - sy(me.y)) / kx, m = min(1.7 * kx, W * 0.3);
          bx = max(wx(m), min(wx(W - m), bx)); by = max(wy(Hh * 0.44), min(wy(Hh * 0.72), by)); } } catch (e) {}
      try { const p = X.walkPoint(bx, by, { r: 0.4, mv: 0, x: me.x, y: me.y }); if (p && p.x === p.x) { bx = p.x; by = p.y; } } catch (e) {}
      J.ix = bx; J.iy = by; }
    function start(a) {
      if (!a || UL || a.bhuOn) return false; a.bhuOn = true; a.judg = true; a.jA = 1; a.hold = true;
      const ab = H.stOf(a), boss = !!(g.boss && !g.boss.dead && g.boss.act !== 'sleep');
      UL = { a, t: 0, k: H.kOf(a), plan: H.planOf(a), cast: H.nextCast(), inst: a.bhInst, ix: a.x, iy: a.y, room: -1, locked: 0, fired: 0, cancelled: 0, n: 0, dmg: 0, raw: 0, boss, seed: FX ? FX.rnd() * 40 : 1, x0: a.x, y0: a.y, ev: {}, ended: 0, hx: 0, hy: 0, mx: 0, my: 0 };
      aimPoint(UL); void ab; SND.roar(0.7); note(49, UT.conv, 'sine', 0.1, 73); if (X.warmView) try { X.warmView((rmo() ? CFG.zoomRm : CFG.zoom) / max(0.3, g.zoomP || 1), null, null, 2.6); } catch (e) {}
      return true; }
    /* the detonation: the simulation's one event. Each eligible target takes the whole 4 x U once */
    function detonate(J) { if (J.fired || J.cancelled) return; J.fired = 1; HITS.clear(); const L = eligible(J, EL);
      for (const m of L) { const c = canon(m), key = J.inst + ':' + J.cast + ':0:' + H.tid(c); if (HITS.has(key)) continue; HITS.add(key); const r = H.blow(J.a, c, J.plan.ult, 'ult', J.cast, 0, { big: true, kb: 6 }); J.n++; J.dmg += r; J.raw += J.plan.ult; }
      try { if (X.smashPots) X.smashPots({ x: J.ix, y: J.iy, r: 4 }); } catch (e) {}   // (the game's own rule for what breaks)
      J.ev.det = g.t; }
    function update(dt, dtReal) {
      const J = UL; if (!J) return; const a = J.a;
      // a genuine interrupt: he is gone or going, or the pet has fallen. Before the detonation the pending damage is cancelled; after it nothing changes
      if (!S.list.includes(a) || a.st === 'leave' || a.st === 'fight' || me.dead) { if (!J.fired) J.cancelled = 1; end(); return; }
      const t0 = J.t; J.t += dt; const t = J.t, cross = x => t0 < x && t >= x;
      a.judg = true; a.hold = true; a.jA = 1;
      // he holds his place above the fight; the impact point follows the chosen mass until the aim is locked as the beam fires
      if (t < UT.conv) { if (!J.locked) aimPoint(J); } else if (!J.locked) { J.locked = 1; J.room = roomAt(J.ix, J.iy); J.ev.lock = g.t; }
      { const ab = a.bh, tx = J.x0, ty = J.y0; H.drive(a, dt, tx, ty, 3, 0.1); H.faceTo(a, J.ix, J.iy); H.heading(a, dt); ab.aim.on = 1; ab.aim.x = J.ix; ab.aim.y = J.iy; }
      const f = fx();
      /* the camera (the game's own zoom control; it stays on the pet, which stays in the player's hands): back a little as he gathers, far back as the
         beam fires and through the cloud's rise, home again as it thins. Reduced motion: a small pull only. */
      { const zf = rmo() ? CFG.zoomRm : CFG.zoom, k = 0.3 * sstep(UT.asc, UT.conv, t) + 0.7 * sstep(UT.conv, UT.rel - 0.25, t), back = 1 - sstep(UT.len - 0.3, UT.len, t); g.zoomP = 1 - (1 - zf) * k * back; g.zoomT = 0.4; }
      if (cross(UT.asc)) { SND.star(); hiss(UT.conv - UT.asc, 0.05, 900); note(98, UT.conv - UT.asc, 'sawtooth', 0.05, 392); note(147, UT.conv - UT.asc, 'sine', 0.05, 587, 0.05); try { if (typeof music !== 'undefined' && music.duck) music.duck(0.6, UT.det - UT.asc); } catch (e) {} }
      if (cross(UT.conv)) { SND.roar(1.2); note(880, UT.rel - UT.conv, 'sawtooth', 0.05, 220); note(55, UT.rel - UT.conv, 'sine', 0.2, 41); hiss(UT.rel - UT.conv, 0.16, 2400); shk(5, 0.3); if (f) f.flash(0.16, '#FFE1DA', 0.16); }
      for (let i = 0; i < 3; i++) if (cross(UT.conv + CFG.beamT * sc * CFG.rings[i])) { note(1568 - i * 261, 0.5, 'triangle', 0.07, 1568 - i * 261); J.ev['ring' + i] = g.t; }
      if (cross(UT.conv + CFG.beamT * sc)) { shk(4, 0.25); try { if (X.light) X.light(J.ix, J.iy, 5, 0.9); } catch (e) {} }
      if (t > UT.conv && t < UT.rel && !rmo() && floor(t * 14) !== floor(t0 * 14)) shk(1.6, 0.08);
      if (cross(UT.rel)) { try { if (X.sfx && X.sfx.duck) X.sfx.duck(0.05, UT.det - UT.rel + 0.08); if (typeof music !== 'undefined' && music.duck) music.duck(0.1, UT.det - UT.rel + 0.3); } catch (e) {} }   // (the silence: the sound ducked, combat still running)
      if (cross(UT.det)) { detonate(J);
        if (!J.cancelled) { SND.roar(0.5); note(36, 2.2, 'sine', 0.5, 24); note(55, 1.4, 'sawtooth', 0.12, 27, 0.02); hiss(1.1, 0.34, 240); hiss(0.5, 0.2, 1200, 0.03); try { if (X.sfx && X.sfx.crash) X.sfx.crash(); } catch (e) {}
          shk(26, 1.1); if (f) { f.flash(0.34, '#FFF1E6', 0.34); const n = lowFx() ? 20 : 56; for (let i = 0; i < n; i++) { const an = f.rnd() * TAU, v = 4 + f.rnd() * 14; if (i % 3) f.part(3, J.ix, J.iy, 0.2, cos(an) * v, sin(an) * v * 0.6, 3 + f.rnd() * 6, 0.6 + f.rnd() * 0.6, 0.9 + f.rnd()); else f.part(2, J.ix, J.iy, 0.1, cos(an) * v * 0.6, sin(an) * v * 0.5, 3 + f.rnd() * 4, 0.7 + f.rnd() * 0.5, 0.06 + f.rnd() * 0.05); } }
          try { if (X.light) X.light(J.ix, J.iy, 14, 1.6); } catch (e) {} } }
      // the aftermath's delayed, rolling rumble (on the fight's clock: it waits with a pause)
      if (J.fired) { const RB = [0.35, 0.8, 1.3, 1.9]; for (let i = 0; i < 4; i++) if (cross(UT.det + RB[i] * sc)) { hiss(0.9, 0.2 - 0.04 * i, 170 - 22 * i); note(44 - 4 * i, 1.0, 'sine', 0.22 - 0.045 * i, 30); if (i < 2) shk(7 - 3 * i, 0.4); }
        if (f && t < UT.len - 0.25 && floor(t * 26) !== floor(t0 * 26)) { const an = f.rnd() * TAU, rr = 0.5 + f.rnd() * (3 + 5 * cl((t - UT.det) / 1.2)); f.part(5, J.ix + cos(an) * rr, J.iy + sin(an) * rr * 0.5, 0.3 + f.rnd() * 3, cos(an) * 0.6, sin(an) * 0.3, 1 + f.rnd() * 1.6, 0.8 + f.rnd() * 0.7, 0.8 + f.rnd() * 0.8); } }
      if (t >= UT.len) end();
    }
    /* his body through the judgement (20gd eases these targets into the pose every frame; X2 the exact fields) */
    function pose(a, T2, X2) { const J = UL; if (!J || J.a !== a) return; const t = J.t, cv = sstep(UT.asc, UT.conv - 0.25 * sc, t), fire = sstep(UT.conv - 0.05, UT.conv + 0.08, t) * (1 - sstep(UT.rel, UT.det, t)), aft = sstep(UT.det, UT.det + 0.5, t), out = sstep(UT.len - 0.9, UT.len, t);
      T2.z = H.CFG.hover.z + CFG.riseZ * sstep(0, UT.asc * 1.2, t) * (1 - 0.55 * sstep(UT.det + 0.6, UT.len, t)); T2.s0 = 1; T2.s1 = 1; T2.s2 = 1 - 0.25 * out; T2.beat = 0.75 * bump(t, 0, 0.15, UT.asc * 0.8, UT.asc * 1.3) + 0.06 + 0.25 * aft * (1 - out); T2.brake = 0.7 * fire + 0.4 * bump(t, UT.asc * 0.7, UT.asc, UT.conv, UT.rel);
      T2.pitch = -0.2 * sstep(0, UT.asc, t) * (1 - cv) + 0.3 * cv * (1 - aft) + 0.12 * fire - 0.1 * bump(t, UT.det, UT.det + 0.1, UT.det + 0.5, UT.det + 1.2); T2.star = 1; T2.open = cv * (1 - sstep(UT.det + 0.2, UT.det + 1.4, t)); T2.conv = cv * (1 - sstep(UT.rel - 0.1, UT.det, t));
      T2.tglow = 0.7 + 0.3 * cv; T2.charge = 0.4 + 0.6 * cv * (1 - aft * 0.7); T2.lock = sstep(UT.asc + 0.2, UT.conv - 0.05, t) * (1 - sstep(UT.det + 0.6, UT.len - 0.4, t)); T2.joint = 0.6 + 0.4 * cv; T2.jaw = 0.15 + 0.4 * cv + 0.45 * fire - 0.5 * aft; T2.roar = fire; T2.look = 0.25 * cv + 0.75 * sstep(UT.conv - 0.25, UT.conv, t) * (1 - sstep(UT.det, UT.det + 0.8, t));
      T2.eye = 1; T2.glow = 0.5 + 0.5 * cv; T2.flash = bump(t, UT.det - 0.02, UT.det, UT.det + 0.1, UT.det + 0.5); T2.settle = 0.9 * bump(t, UT.conv, UT.conv + 0.06, UT.conv + 0.2, UT.rel) + 0.8 * bump(t, UT.det, UT.det + 0.08, UT.det + 0.3, UT.det + 1.1);
      /* (BH-anim) the body through the judgement. Ascent: powerful strokes (the first downstroke timed to the start), rearing as he climbs. Convergence: the wings spread wide as their joints lock one after another, the neck coils back while the sphere gathers, a tremor of the power building. Release: the head drops and fires; the kick of the beam throws him back, and he braces all six wings against it, trembling, until it thins. Silence: still. Detonation: he flinches behind his upper wings, and as the shock front reaches him (its own speed) it blows wings, tail and tendrils back; they settle, and he steadies with a few slow beats */
      { const ab = a.bh, dx = a.x - J.ix, dy = a.y - J.iy, d = hypot(dx, dy) || 1, ta = UT.det + 1.25 * sc * (1 - Math.cbrt(1 - min(0.95, d / CFG.shockR))), hit = J.fired || t < UT.det ? 1 : 0;
        T2.beat = 1.0 * bump(t, 0, 0.1, UT.asc * 0.85, UT.asc * 1.4) + 0.06 + 0.42 * bump(t, UT.det + 1.0, UT.det + 1.35, UT.len - 0.7, UT.len - 0.2); if (ab && t < 0.12) { ab.syT = 0.12 - t; ab.syP = 0; }
        X2.rear = 0.55 * bump(t, 0, 0.25, UT.asc, UT.asc + 0.5); X2.coil = sstep(UT.asc + 0.15, UT.conv - 0.6, t) * (1 - sstep(UT.conv - 0.32, UT.conv - 0.05, t)); X2.flare = 0.7 * sstep(UT.asc * 0.6, UT.asc + 0.4, t) * (1 - sstep(UT.conv - 0.1, UT.conv + 0.05, t));
        X2.brace = sstep(UT.conv - 0.12, UT.conv + 0.04, t) * (1 - sstep(UT.rel - 0.05, UT.det - 0.02, t)); X2.recoil = bump(t, UT.conv - 0.01, UT.conv + 0.05, UT.conv + 0.22, UT.conv + 0.6) + 0.25 * fire;
        X2.shake = 0.22 * cv * (1 - sstep(UT.conv - 0.05, UT.conv, t)) + 0.9 * sstep(UT.conv, UT.conv + 0.08, t) * (1 - sstep(UT.rel - 0.12, UT.rel, t));
        X2.flinch = hit * bump(t, UT.det - 0.03, UT.det + 0.05, ta + 0.2, ta + 0.65); X2.gust = hit * bump(t, ta, ta + 0.1, ta + 0.45, ta + 1.7); X2.gx = dx / d; X2.gy = dy / d;
        T2.settle = 0.35 * bump(t, UT.conv, UT.conv + 0.06, UT.conv + 0.2, UT.rel) + 0.8 * bump(t, ta + 0.5, ta + 0.7, ta + 1.0, ta + 1.8); }
      X2.tailMode = 'rest'; X2.tailK = 0; X2.sweep = 0; X2.spin = 0; X2.unfold = 1; }
    function end() { const J = UL; if (!J) return; const a = J.a; UL = null; J.ended = 1; LAST = J; a.judg = false; a.hold = false; a.jA = 1; a.bhuOn = false; if (g.zoomT > 0 && !rmo()) g.zoomT = min(g.zoomT, 0.3); }
    let LAST = null;
    function stop() { if (UL) { if (!UL.fired) UL.cancelled = 1; end(); } }
    function warm() { try { if (FX && FX.warm) FX.warm(); } catch (e) {} }
    const holds = a => !!(UL && UL.a === a);

    /* ================= drawing (pictures only) ================= */
    const dark = J => (J.boss ? CFG.darkBoss : CFG.dark) * sstep(UT.asc * 0.5, UT.conv * 0.7, J.t) * (1 - 0.45 * sstep(UT.det, UT.det + 0.5, J.t)) * (1 - sstep(UT.len - 1.1, UT.len - 0.2, J.t));
    /* the beam's two ends on the screen: the jaws (his real anchor) and the locked ground point; how far its head has travelled (0..1) */
    function beamEnds(J, Tz) { const a = J.a; if (H.anW(a, 'mouth', AW)) { J.mx = sx(AW.x); J.my = sy(AW.y); } else { J.mx = sx(a.x); J.my = sy(a.y) - 4 * Tz; } J.gx = sx(J.ix); J.gy = sy(J.iy) - 0.15 * Tz; }
    /* the floor: the mark on legal ground, the scorch of the strike, the shock crossing the floor */
    function drawGround(c, Q) { const J = UL; if (!J) return; const t = J.t, Tz = T(), X0 = sx(J.ix), Y0 = sy(J.iy);
      if (!Q) { c.save(); c.globalCompositeOperation = 'lighter'; if (t < UT.det) { c.globalAlpha = 0.7 * sstep(0.1, UT.asc, t); c.strokeStyle = COL.scarlet; c.lineWidth = 2; c.beginPath(); c.arc(X0, Y0, Tz * (1.6 - 0.5 * sstep(UT.asc, UT.conv, t)), 0, TAU); c.stroke(); }
        else { const u = cl((t - UT.det) / (1.2 * sc)); c.globalAlpha = 0.8 * (1 - u); c.strokeStyle = COL.scarlet; c.lineWidth = max(2, Tz * 0.12); c.beginPath(); c.ellipse(X0, Y0, CFG.shockR * Tz * eout(u), CFG.shockR * Tz * eout(u) * CFG.sq, 0, 0, TAU); c.stroke(); } c.restore(); return; }
      if (t < UT.det) { const k = sstep(0.1, UT.asc, t), cv = sstep(UT.asc, UT.conv, t), R = Tz * (1.7 - 0.6 * cv), col = J.locked ? COL.hot : COL.scarlet;   // (the mark: a scarlet reticle that tightens, white once the aim is locked)
        Q.ring(X0, Y0, R, col, 0.85 * k, Tz * 0.06); Q.ring(X0, Y0, R * 0.55, COL.scarlet, 0.6 * k, Tz * 0.035); Q.glow(X0, Y0, R * 1.3, COL.scarlet, 0.16 * k + 0.2 * cv);
        for (let i = 0; i < 4; i++) { const an = i * PI / 2 + t * 0.9 * (J.locked ? 0 : 1); Q.rbeam(X0 + cos(an) * R * 0.7, Y0 + sin(an) * R * 0.7, X0 + cos(an) * R * 1.25, Y0 + sin(an) * R * 1.25, Tz * 0.04, col, 0.8 * k, 1, 0.3); }
        if (t > UT.conv) { const hit = sstep(UT.conv + CFG.beamT * sc - 0.02, UT.conv + CFG.beamT * sc + 0.05, t), cp = sstep(UT.rel, UT.det, t); Q.glow(X0, Y0, Tz * (2.6 - 2.2 * cp), COL.scarlet, 0.6 * hit); Q.glow(X0, Y0, Tz * (1.1 - 0.9 * cp), '#FFFFFF', 0.85 * hit); } }
      else if (FX) { const u = cl((t - UT.det) / (1.25 * sc)), Rs = CFG.shockR * Tz;   // (the shock crossing the floor to the horizon, its glow; the scorch it leaves)
        FX.P.shock(Q, X0, Y0, Rs, Rs * CFG.sq, eout(u), 0.022, J.seed, 1); FX.P.shock(Q, X0, Y0, Rs * 0.62, Rs * 0.62 * CFG.sq, eout(cl(u * 1.25)), 0.035, J.seed + 3, 0.7);
        const sk = 1 - sstep(UT.det + 1.2, UT.len, t); Q.glow(X0, Y0, Tz * 7, COL.ember, 0.45 * sk, CFG.sq + 0.1); Q.glow(X0, Y0, Tz * 3.2, COL.gold, 0.55 * sk * (1 - sstep(UT.det, UT.det + 1.8, t)), CFG.sq + 0.1); } }
    /* the air: the sphere at the muzzle, the beam through its three rings, the collapse, the cloud, the starburst */
    function drawFx(c, Q) { const J = UL; if (!J) return; const t = J.t, Tz = T(), a = J.a; beamEnds(J, Tz);
      const bx = J.gx - J.mx, by = J.gy - J.my, bl = hypot(bx, by) || 1, ux = bx / bl, uy = by / bl, hd = cl((t - UT.conv) / (CFG.beamT * sc)), bk = t < UT.rel ? 1 : 1 - sstep(UT.rel, UT.det - 0.02, t), on = t >= UT.conv && t < UT.det;
      if (!Q) { air2D(c, J, Tz, hd, bk, on); if (J.fired && FX && FX.M3.ok()) cloud(c, J, Tz); return; }
      const P = FX.P;
      // the sphere: gathering through the convergence, spent as the beam goes
      if (t > UT.asc && t < UT.conv + 0.25) { let ox = J.mx, oy = J.my; if (H.anW(a, 'muzzle', AW)) { ox = sx(AW.x); oy = sy(AW.y); } const ch = sstep(UT.asc, UT.conv, t), k = (1 - sstep(UT.conv, UT.conv + 0.22, t)); P.orb(Q, ox, oy, Tz * (1.15 - 0.55 * ch) * (0.4 + 0.6 * sstep(UT.asc, UT.asc + 0.3, t)), ch, t * 1.2, J.seed, k); Q.glow(ox, oy, Tz * 0.3, '#FFFFFF', 0.9 * ch * k); }
      if (on) { const sq2 = 0.34, RR = [1.15, 1.5, 1.9];
        for (let i = 0; i < 3; i++) { const f = CFG.rings[i], rx = J.mx + bx * f, ry = J.my + by * f, fl = bump(hd, f - 0.06, f + 0.02, f + 0.1, f + 0.5) * bk + 0.25 * bk, grow = sstep(-0.1, 0.25, (t - (UT.conv - 0.3 + i * 0.07)) / 0.3); P.ring(Q, rx, ry, Tz * RR[i] * grow, ux, uy, sq2, fl, 0, -1, bk); }   // (the rings' far halves, behind the beam)
        const ex2 = J.mx + bx * hd, ey2 = J.my + by * hd; P.beam(Q, J.mx, J.my, ex2, ey2, Tz * CFG.beamW, t, bk, J.seed, 1); Q.rbeam(J.mx, J.my, ex2, ey2, Tz * 0.2 * (0.3 + 0.7 * bk), '#FFFFFF', 0.95 * bk, 1, 0.7); Q.glow(J.mx, J.my, Tz * 1.0, '#FFFFFF', 0.85 * bk); if (hd >= 1) { Q.glow(J.gx, J.gy, Tz * 2.4, COL.scarlet, 0.7 * bk); Q.glow(J.gx, J.gy, Tz * 1.0, '#FFFFFF', 0.95 * bk); }
        for (let i = 0; i < 3; i++) { const f = CFG.rings[i], rx = J.mx + bx * f, ry = J.my + by * f, fl = bump(hd, f - 0.06, f + 0.02, f + 0.1, f + 0.5) * bk + 0.25 * bk, grow = sstep(-0.1, 0.25, (t - (UT.conv - 0.3 + i * 0.07)) / 0.3); P.ring(Q, rx, ry, Tz * RR[i] * grow, ux, uy, sq2, fl, 0, 1, bk); if (fl > 0.3) { Q.glow(rx, ry, Tz * RR[i] * 1.1, COL.gold, 0.6 * (fl - 0.3)); Q.glow(rx, ry, Tz * RR[i] * 0.5, '#FFFFFF', 0.7 * (fl - 0.3)); } }
        if (t >= UT.rel) P.coll(Q, J.gx, J.gy, Tz * 2.2, sstep(UT.rel, UT.det, t), J.seed, 1); }
      else if (t >= UT.conv - 0.3 && t < UT.conv) { for (let i = 0; i < 3; i++) { const f = CFG.rings[i], grow = sstep(-0.1, 0.25, (t - (UT.conv - 0.3 + i * 0.07)) / 0.3); P.ring(Q, J.mx + bx * f, J.my + by * f, Tz * [1.15, 1.5, 1.9][i] * grow, ux, uy, 0.34, 0.2, 0, 0, grow); } }
      else if (J.fired && t < UT.det + 0.9) { const dz = sstep(UT.det, UT.det + 0.8, t); for (let i = 0; i < 3; i++) { const f = CFG.rings[i]; P.ring(Q, J.mx + bx * f, J.my + by * f, Tz * [1.15, 1.5, 1.9][i] * (1 + 0.5 * dz), ux, uy, 0.34, 0.3 * (1 - dz), dz, 0, 1 - dz); } }   // (the rings disintegrate)
      if (J.fired) { const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; let drawn = false;
        if (FX.M3.ok()) { if (F) { F.flush(c); } drawn = cloud(c, J, Tz); if (F) F.begin(c, null); }
        if (!drawn) cloudQuads(Q, J, Tz);
        const u = cl((t - UT.det) / 0.6); if (u < 1) { const X0 = sx(J.ix), Y0 = sy(J.iy) - 0.6 * Tz, w = (1 - u) * (1 - u) * (rmo() ? 0.5 : 1);   // (the fireball's flash whites the impact out: light on the picture, never a full-screen flash)
          Q.glow(X0, Y0, Tz * (7 + 9 * eout(u)), '#FFE9C8', 0.9 * w); Q.glow(X0, Y0, Tz * (4 + 5 * eout(u)), '#FFFFFF', w); Q.glow(X0, Y0, Tz * (2 + 2 * eout(u)), '#FFFFFF', w); P.burst(Q, X0, Y0, Tz * (4 + 16 * eout(u)), u, J.seed, 1); } } }
    /* the cloud: resident meshes placed in the world round the impact (x right, y toward the view, z up; tiles), one depth-tested pass (FX.M3) */
    function cloud(c, J, Tz) { const M = FX.M3; if (!M.build()) return false; const tau = (J.t - UT.det) / sc, sd = J.seed, Hc = CFG.cloudH * eout(tau / 1.35), fade = 1 - sstep(1.75, 2.35, tau), er = sstep(1.45, 2.35, tau) * 0.9, lo = lowFx(); if (tau < 0) return false;
      M.begin(J.t);
      // the ground: the shock ring racing out across the arena and off the screen, its dust wall rolling behind it, a second fainter front
      { const u = cl(tau / 1.3), R = CFG.shockR * eout(u), a = 1 - sstep(0.72, 1, u); M.add('dust', 0, 0, 0.3, R * 0.93, R * 0.93, 3.2 + 4.5 * u, 0, 0.8 * a, 1.0 * (1 - u), 0, sd, 0.12 + 0.5 * u, 0.05, 6); M.add('ring', 0, 0, 0.1, R, R, 4.5, 0, a, 1.5, 0, sd, 0, 0, 0);
        const u2 = cl((tau - 0.18) / 1.5); if (u2 > 0) M.add('ring', 0, 0, 0.1, CFG.shockR * 0.7 * eout(u2), CFG.shockR * 0.7 * eout(u2), 3, 0, 0.6 * (1 - sstep(0.6, 1, u2)), 1.0, 0, sd + 5, 0, 0, 0); }
      // the fireball at the foot (white-gold, swelling, then cooling to scarlet as it is drawn up), its skirt along the ground
      { const fb = 1.8 + 3.9 * eout(tau / 0.5), fa = 1 - sstep(0.95, 1.9, tau); M.add('fire', 0, 0, fb * 0.6, fb, fb, fb * 0.9, tau * 0.7, fa, 1.6 - 0.75 * sstep(0.3, 1.5, tau), 0, sd, 0.1 * sstep(1.0, 1.9, tau), 0.07, 3.2);
        M.add('fire', 0, 0, 0.5, fb * 1.5, fb * 1.5, fb * 0.36, -tau * 0.4, fa * 0.9, 1.3 - 0.7 * sstep(0.2, 1.3, tau), 0, sd + 6, 0.15 * sstep(0.8, 1.9, tau), 0.08, 4); }
      // the bright column: a white-gold stem boiling upward, flaring where it meets the cap
      { const rw = 1.0 + 0.5 * min(tau, 1.6); if (Hc > 0.2) { M.add('column', 0, 0, 0, rw, rw, Hc / 6, tau * 0.5, fade, 1.6 - 0.5 * sstep(0.7, 2.1, tau), 0, sd + 3, er * 0.5, 0.06, 4.5); M.add('column', 0, 0, 0, rw * 0.5, rw * 0.5, Hc / 6, -tau * 0.8, fade, 1.6, 0, sd + 4, er * 0.4, 0.04, 6); } }
      // condensation rings round the stem, each at its own height and rate
      { const C2 = [[0.24, 0.05, 1.6, 3.4], [0.46, 0.22, 1.4, 4.6], [0.66, 0.42, 1.3, 3.6]]; for (let i = 0; i < 3; i++) { const q = C2[i], u = cl((tau - q[1]) / 1.2); if (u <= 0) continue; const r2 = q[2] + q[3] * eout(u); M.add('cond', 0, 0, Hc * q[0], r2, r2, 2.2, 0, (1 - sstep(0.5, 1, u)) * 0.95, 1.0, 0, sd + i, 0, 0, 0); } }
      // the cap: a huge crown of rolling lobes (an outer ring turning outward and under, a second ring above it, a crown on top) over a luminous underside;
      // the fine scarlet ring beneath its brim
      if (tau > 0.2) { const g2 = eout((tau - 0.2) / 1.25), Rc = 1.6 + (CFG.capR - 1.6) * g2, rl = 1.25 + 1.75 * g2, zc = Hc * 0.95 + 0.3, hot = 1.6 - 0.85 * sstep(0.6, 2.1, tau), n = lo ? 8 : 11, n2 = lo ? 5 : 7;
        M.add('fire', 0, 0, zc - 0.5 * rl, Rc * 0.8, Rc * 0.8, rl * 0.62, tau * 0.4, fade * 0.95, 1.5 - 0.55 * sstep(0.6, 2.0, tau), 0, sd + 9, er * 0.6, 0.06, 3);   // (the underside's own light: the stem's fire spreading under the crown)
        for (let i = 0; i < n; i++) { const an = i * TAU / n + sd + tau * 0.2, wob = 0.14 * sin(tau * 1.7 + i * 2.1); M.add('cap', cos(an) * Rc * 0.74, sin(an) * Rc * 0.74, zc + wob * rl - 0.1 * rl, rl * (0.98 + 0.14 * sin(i * 1.3)), rl * (0.98 + 0.14 * cos(i * 1.7)), rl * 0.8, an + tau * 0.5, fade, 0, hot, sd + i * 1.37, er, 0.11, 2.6); }
        for (let i = 0; i < n2; i++) { const an = i * TAU / n2 + sd * 2 - tau * 0.26; M.add('cap', cos(an) * Rc * 0.42, sin(an) * Rc * 0.42, zc + rl * 0.5, rl * 0.98, rl * 0.98, rl * 0.84, an, fade, 0, hot * 0.8, sd + 20 + i, er, 0.11, 2.8); }
        for (let i = 0; i < 3; i++) { const an = i * TAU / 3 + sd * 3 + tau * 0.2; M.add('cap', cos(an) * Rc * 0.14, sin(an) * Rc * 0.14, zc + rl * 0.98, rl * 0.86, rl * 0.86, rl * 0.74, an, fade, 0, hot * 0.6, sd + 40 + i, er, 0.1, 3); }
        const ur = cl((tau - 0.3) / 1.6); M.add('ring', 0, 0, zc - rl * 0.62, Rc * (1.12 + 0.55 * eout(ur)), Rc * (1.12 + 0.55 * eout(ur)), 3.2, 0, (1 - sstep(0.65, 1, ur)), 1.5, 0, sd, 0, 0, 0); }
      return M.flush(c, sx(J.ix), sy(J.iy), Tz, CFG.shockR + 1, CFG.shockR + 1, CFG.cloudH + 5.5, CFG.shockR * CFG.sq + 2); }
    /* the cloud without the mesh system (the painter alone): the same three shapes as soft quads */
    function cloudQuads(Q, J, Tz) { const P = FX.P, tau = (J.t - UT.det) / sc, X0 = sx(J.ix), Y0 = sy(J.iy), Hc = CFG.cloudH * eout(tau / 1.15) * 0.93 * Tz, fade = 1 - sstep(1.75, 2.4, tau), g2 = eout((tau - 0.22) / 1.15), Rc = (1.1 + (CFG.capR - 1.1) * g2) * Tz;
      Q.rbeam(X0, Y0, X0, Y0 - Hc, Tz * (0.7 + 0.3 * min(tau, 1.6)), COL.gold, 0.9 * fade, 1, 0.8); Q.rbeam(X0, Y0, X0, Y0 - Hc, Tz * 0.3, '#FFFFFF', 0.9 * fade, 1, 0.7); P.bloom(Q, X0, Y0 - Tz * 0.8, Tz * (1.4 + 2.4 * eout(tau / 0.5)), Tz * (1.2 + 2 * eout(tau / 0.5)), 1 - sstep(0.3, 1.4, tau), J.seed, tau, 1 - sstep(0.8, 1.7, tau));
      if (tau > 0.22) { for (let i = 0; i < 5; i++) { const ox = (i - 2) * Rc * 0.42; P.bloom(Q, X0 + ox, Y0 - Hc - Rc * 0.12 * (1 - abs(i - 2) * 0.3), Rc * 0.62, Rc * 0.5, 0.25 * (1 - sstep(0.5, 2, tau)), J.seed + i, tau, fade); } Q.ring(X0, Y0 - Hc + Rc * 0.2, Rc * 1.5, COL.scarlet, 0.8 * fade, Tz * 0.06, CFG.sq); } }
    function air2D(c, J, Tz, hd, bk, on) { c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      if (on) { const ex2 = lerp(J.mx, J.gx, hd), ey2 = lerp(J.my, J.gy, hd); c.globalAlpha = 0.5 * bk; c.strokeStyle = COL.scarlet; c.lineWidth = Tz * 0.9 * (0.2 + 0.8 * bk); c.beginPath(); c.moveTo(J.mx, J.my); c.lineTo(ex2, ey2); c.stroke(); c.globalAlpha = 0.95 * bk; c.strokeStyle = '#FFFFFF'; c.lineWidth = Tz * 0.25 * (0.2 + 0.8 * bk); c.stroke();
        c.strokeStyle = COL.gold; c.lineWidth = 2; for (let i = 0; i < 3; i++) { const f = CFG.rings[i]; c.globalAlpha = 0.8 * bk; c.beginPath(); c.ellipse(lerp(J.mx, J.gx, f), lerp(J.my, J.gy, f), Tz * (0.9 + 0.25 * i), Tz * (0.9 + 0.25 * i) * 0.34, atan2(J.gy - J.my, J.gx - J.mx) + PI / 2, 0, TAU); c.stroke(); } }
      if (J.fired && !(FX && FX.M3.ok())) { const tau = (J.t - UT.det) / sc, X0 = sx(J.ix), Y0 = sy(J.iy), Hc = CFG.cloudH * eout(tau / 1.15) * 0.93 * Tz, fade = 1 - sstep(1.75, 2.4, tau), Rc = (1.1 + (CFG.capR - 1.1) * eout((tau - 0.22) / 1.15)) * Tz;
        c.globalAlpha = 0.8 * fade; c.strokeStyle = COL.gold; c.lineWidth = Tz * 0.9; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X0, Y0 - Hc); c.stroke(); c.globalAlpha = 0.7 * fade; c.fillStyle = COL.deep; c.beginPath(); c.ellipse(X0, Y0 - Hc, Rc, Rc * 0.5, 0, 0, TAU); c.fill(); c.globalAlpha = 0.9 * fade; c.strokeStyle = COL.scarlet; c.lineWidth = 2; c.beginPath(); c.ellipse(X0, Y0 - Hc + Rc * 0.2, Rc * 1.5, Rc * 1.5 * CFG.sq, 0, 0, TAU); c.stroke(); }
      c.restore(); }
    /* screen space: the sky darkening while he gathers (lighter with a boss awake: its warnings stay easy to read), gone by the aftermath */
    function drawCine(c, W, Hh) { const J = UL; if (!J) return; const dk = dark(J); if (dk < 0.01) return; c.save(); const gr = c.createLinearGradient(0, 0, 0, Hh); const rd = J.fired ? 34 : 10; gr.addColorStop(0, `rgba(${rd},2,6,${dk})`); gr.addColorStop(0.55, `rgba(${rd >> 1},2,6,${dk * 0.55})`); gr.addColorStop(1, `rgba(10,2,6,${dk * 0.3})`); c.fillStyle = gr; c.fillRect(0, 0, W, Hh); c.restore(); }
    return { start, update, pose, stop, end, warm, holds, drawGround, drawFx, drawCine, eligible: () => (UL ? eligible(UL, []) : []), canon, roomAt, cam: () => null, active: () => !!UL, get state() { return UL; }, get last() { return LAST; }, UT, CFG };
  }
  return { create, CFG };
})();
if (typeof self !== 'undefined') self.BAHA_ULT = BAHA_ULT;
