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
  const CFG = { len: 6.0, asc: 0.75, conv: 2.35, rel: 3.45, det: 3.60, R: 16, riseZ: 2.0, rings: [0.3, 0.54, 0.78], beamT: 0.2, cloudH: 9, capR: 6.8, shockR: 30, sq: 0.36, dark: 0.46, darkBoss: 0.28, zoom: 0.6, zoomRm: 0.86, push: 0.01 /* (0.09 with him at twice his size put his horn crest under the top bar through the charge: tests/_bahamut-size.js ult1.6, y 40 of 844; 0.04 did again once the head had grown by 15%: y 45) */, neg: 0.1, beamW: 2.1 };   /* (nuclear in scale: the camera pulls back to 0.6 as the beam fires; the cap then spans a phone's whole width, the column runs the height of the play area, the shock leaves the screen) */
  function create(H) {
    const X = H.X, me = H.me, g = H.g, T = H.T, S = H.S, FX = H.FX, COL = H.COL, SND = H.SND, sx = H.sx, sy = H.sy, rmo = H.rmo, lowFx = H.lowFx, shk = H.shk, note = H.note, hiss = H.hiss;
    const sc = CFG.len / 6, UT = { asc: CFG.asc * sc, conv: CFG.conv * sc, rel: CFG.rel * sc, det: CFG.len * 0.6, len: CFG.len };   // (the detonation at 60% of the cast, whatever its length)
    /* ---------- v675 HD: with the new body the judgement has a stage (31x7) and a film (31x5): what is SEEN. It gets the moment and the place and never gives a rule anything. The rules' clock stays the fight's
       own 6.0 s; the fight is slowed (g.filmTs, 20b) while the film runs, all of it alike, so that the film has its 15.6 s ---------- */
    let STG = null; const SB = () => { try { return H.hx && H.hx() && typeof BAHAMUT_JUDGE !== 'undefined' && BAHAMUT_JUDGE && BAHAMUT_JUDGE.can() ? BAHAMUT_JUDGE : null; } catch (e) { return null; } }, stageOff = () => { if (STG) { try { BAHAMUT_JUDGE.free(STG.X); } catch (e) {} STG = null; } }, stageBad = (n, e) => { try { console.warn('Final Judgement ' + n + ': ' + (e && e.stack || e)); } catch (q) {} stageOff(); };
    const FL = () => (STG ? BAHAMUT_JUDGE.film : null), secs = (a, b) => { const F = FL(); return F ? F.F(b / sc) - F.F(a / sc) : b - a; };   /* (how long a stretch of the fight's clock is on the film's: for the sounds) */
    function stageOn(J) { stageOff(); const G = SB(), a = J.a; if (!G) return false; try { STG = { a, J, t: 0, X: G.begin({ S: a.bhS, size: H.szPx(a), dir: sx(J.ix) < sx(a.x) - T() * 0.5 ? -1 : 1, seed: J.seed, form: J.k - 1, calm: rmo() }) }; return true; } catch (e) { stageBad('begin', e); return false; } }
    function stageStep(dt) { if (!STG) return; const J = STG.J; if (!SB()) { stageOff(); return; } const F = BAHAMUT_JUDGE.film, t0 = STG.t, over = J.ended; if (over && !J.fired) { stageOff(); return; } STG.t = over ? t0 + dt : F.F(J.t / sc); if (!over) g.filmTs = 1 / F.rate(J.t / sc); try { BAHAMUT_JUDGE.step(STG.X, STG.t, STG.t - t0); } catch (e) { stageBad('step', e); return; } if (BAHAMUT_JUDGE.solo && BAHAMUT_JUDGE.solo(STG.X) > 0.02 && !(me.inv > 0.15)) me.inv = 0.15; /* v677 (the user's word): while the film hides the pet nothing can hurt it, as under the other Animas' ultimates */ if (STG.t >= STG.X.end) stageOff(); }
    /* the cloud the player knows, where the film wants it: at a place of the screen, tile px a tile */
    function stageCloud(c, x, y, tile, ga) { const J = STG.J, Jt = { t: STG.t >= BAHAMUT_JUDGE.film.D.len ? UT.len + (STG.t - BAHAMUT_JUDGE.film.D.len) * 0.55 : J.t, ix: J.ix, iy: J.iy, seed: J.seed, lgK: ga, at: [x, y], a: null, hd: 1, fn: STG.X.fn }; return FX && FX.M3 && FX.M3.ok() ? cloudVol(c, Jt, tile) : false; }
    function stageDraw(c, air) { if (!STG) return; const J = STG.J, a = STG.a; try { if (!STG.him) { const o = H.anW(a, 'star', AW) ? [sx(AW.x), sy(AW.y)] : [sx(a.x), sy(a.y) - 3 * T()]; STG.him = o; } BAHAMUT_JUDGE[air ? 'air' : 'ground']({ c, sx, sy, T: T(), W: X.W ? X.W() : 390, H: X.H ? X.H() : 844, me, him: STG.him, cloud: J.fired ? stageCloud : null }, STG.X); } catch (e) { stageBad('draw', e); } }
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
      try { const W = X.W ? X.W() : 0, Hh = X.H ? X.H() : 0, zz = STG && J.zp ? J.zp : 1 /* (v675 HD: its film does not pull the game's camera back; whom it falls on is still chosen as if it did) */, kx = (sx(me.x + 1) - sx(me.x)) * zz; if (W > 0 && Hh > 0 && kx > 1) { const px = W / 2 + (sx(me.x) - W / 2) * zz, py = Hh / 2 + (sy(me.y) - Hh / 2) * zz, wx = p => me.x + (p - px) / kx, wy = p => me.y + (p - py) / kx, m = min(1.7 * kx, W * 0.3);
          bx = max(wx(m), min(wx(W - m), bx)); by = max(wy(Hh * 0.44), min(wy(Hh * 0.72), by)); } } catch (e) {}
      try { const p = X.walkPoint(bx, by, { r: 0.4, mv: 0, x: me.x, y: me.y }); if (p && p.x === p.x) { bx = p.x; by = p.y; } } catch (e) {}
      J.ix = bx; J.iy = by; }
    function start(a) {
      if (!a || UL || a.bhuOn) return false; a.bhuOn = true; a.judg = true; a.jA = 1; a.hold = true;
      const ab = H.stOf(a), boss = !!(g.boss && !g.boss.dead && g.boss.act !== 'sleep');
      UL = { a, t: 0, k: H.kOf(a), plan: H.planOf(a), cast: H.nextCast(), inst: a.bhInst, ix: a.x, iy: a.y, room: -1, locked: 0, fired: 0, cancelled: 0, n: 0, dmg: 0, raw: 0, boss, seed: FX ? FX.rnd() * 40 : 1, x0: a.x, y0: a.y, ev: {}, ended: 0, hx: 0, hy: 0, mx: 0, my: 0 };
      aimPoint(UL); stageOn(UL); void ab; SND.roar(0.7); note(49, secs(0, UT.conv), 'sine', 0.1, 73); if (X.warmView && !STG) try { X.warmView((rmo() ? CFG.zoomRm : CFG.zoom) / max(0.3, g.zoomP || 1), null, null, 2.6); } catch (e) {}
      return true; }
    /* the detonation: the simulation's one event. Each eligible target takes the whole 4 x U once */
    function detonate(J) { if (J.fired || J.cancelled) return; J.fired = 1; HITS.clear(); const L = eligible(J, EL);
      for (const m of L) { const c = canon(m), key = J.inst + ':' + J.cast + ':0:' + H.tid(c); if (HITS.has(key)) continue; HITS.add(key); const r = H.blow(J.a, c, J.plan.ult, 'ult', J.cast, 0, { big: true, kb: 6 }); J.n++; J.dmg += r; J.raw += J.plan.ult; }
      try { if (X.smashPots) X.smashPots({ x: J.ix, y: J.iy, r: 4 }); } catch (e) {}   // (the game's own rule for what breaks)
      J.ev.det = g.t; }
    function update(dt, dtReal) {
      const J = UL; if (!J) { stageStep(dt); return; } const a = J.a;
      // a genuine interrupt: he is gone or going, or the pet has fallen. Before the detonation the pending damage is cancelled; after it nothing changes
      if (!S.list.includes(a) || a.st === 'leave' || a.st === 'fight' || me.dead) { if (!J.fired) J.cancelled = 1; end(); stageStep(dt); return; }
      const t0 = J.t; J.t += dt; const t = J.t, cross = x => t0 < x && t >= x;
      a.judg = true; a.hold = true; a.jA = 1;
      // he holds his place above the fight; the impact point follows the chosen mass until the aim is locked as the beam fires
      if (t < UT.conv) { if (!J.locked) aimPoint(J); } else if (!J.locked) { J.locked = 1; J.room = roomAt(J.ix, J.iy); J.ev.lock = g.t; }
      { const ab = a.bh, tx = J.x0, ty = J.y0; H.drive(a, dt, tx, ty, 3, 0.1); H.faceTo(a, J.ix, J.iy); H.heading(a, dt); ab.aim.on = 1; ab.aim.x = J.ix; ab.aim.y = J.iy; }
      stageStep(dt); const f = STG ? null : fx();
      /* the camera (the game's own zoom control; it stays on the pet, which stays in the player's hands): back a little as he gathers, far back as the
         beam fires and through the cloud's rise, home again as it thins. Reduced motion: a small pull only. */
      { const zf = rmo() ? CFG.zoomRm : CFG.zoom, k = sstep(UT.conv - 0.3, UT.conv + 0.3, t), back = 1 - sstep(UT.len - 0.3, UT.len, t), push = rmo() ? 0 : CFG.push * sstep(0.15, UT.asc + 0.25, t);   /* (a push in on him and the sphere through the convergence: the pull back as the beam fires is the greater for it) */ J.zp = (1 + push * (1 - k)) * (1 - (1 - zf) * k * back); g.zoomP = STG ? 1 : J.zp; g.zoomT = 0.4; }
      if (cross(UT.asc)) { const q = secs(UT.asc, UT.conv); SND.star(); hiss(q, 0.05, 900); note(98, q, 'sawtooth', 0.05, 392); note(147, q, 'sine', 0.05, 587, 0.05); try { if (typeof music !== 'undefined' && music.duck) music.duck(0.6, secs(UT.asc, UT.det)); } catch (e) {} }
      if (cross(UT.conv)) { const q = secs(UT.conv, UT.rel); SND.roar(1.2); note(880, q, 'sawtooth', 0.05, 220); note(55, q, 'sine', 0.2, 41); hiss(q, 0.16, 2400); shk(5, 0.3); if (f) f.flash(0.16, '#FFE1DA', 0.16); }
      for (let i = 0; i < 3; i++) if (cross(UT.conv + CFG.beamT * sc * CFG.rings[i])) { note(1568 - i * 261, 0.5, 'triangle', 0.07, 1568 - i * 261); J.ev['ring' + i] = g.t; }
      if (cross(UT.conv + CFG.beamT * sc)) { shk(4, 0.25); try { if (X.light) X.light(J.ix, J.iy, 5, 0.9); } catch (e) {} }
      if (t > UT.conv && t < UT.rel && !rmo() && floor(t * 14) !== floor(t0 * 14)) shk(1.6, 0.08);
      if (f && t > UT.conv + CFG.beamT * sc && t < UT.rel && floor(t * 30) !== floor(t0 * 30)) { const an = f.rnd() * TAU, v = 3 + f.rnd() * 6; f.part(f.rnd() < 0.5 ? 0 : 6, J.ix, J.iy, 0.1, cos(an) * v, sin(an) * v * 0.6, 0, 0.2 + f.rnd() * 0.25, 0.8 + f.rnd() * 0.6); }   /* (sparks thrown from where the beam burns the floor: a picture) */
      if (cross(UT.rel)) { try { if (X.sfx && X.sfx.duck) X.sfx.duck(0.05, secs(UT.rel, UT.det) + 0.08); if (typeof music !== 'undefined' && music.duck) music.duck(0.1, secs(UT.rel, UT.det) + 0.3); } catch (e) {} }   // (the silence: the sound ducked, combat still running)
      if (cross(UT.det)) { detonate(J);
        if (!J.cancelled) { SND.roar(0.5); note(36, 2.2, 'sine', 0.5, 24); note(55, 1.4, 'sawtooth', 0.12, 27, 0.02); hiss(1.1, 0.34, 240); hiss(0.5, 0.2, 1200, 0.03); try { if (X.sfx && X.sfx.crash) X.sfx.crash(); } catch (e) {}
          shk(26, 1.1); J.negF = 1; if (STG) try { BAHAMUT_JUDGE.blow(STG.X); } catch (e) {}   /* (the picture's negative for a split second: drawCine) */ if (f) { if (f.blast) f.blast(J.ix, J.iy); if (f.aftermath) f.aftermath(J.ix, J.iy, J.seed + 2);   /* (what it leaves in the room, long after: 20gf) */ f.flash(0.34, '#FFF1E6', 0.34); const n = lowFx() ? 26 : 84; for (let i = 0; i < n; i++) { const an = f.rnd() * TAU, v = 4 + f.rnd() * 14, w = i % 4;   /* (thrown from the impact: fragments of light, pebbles, glowing chunks of the floor) */ if (w === 0) f.part(2, J.ix, J.iy, 0.1, cos(an) * v * 0.6, sin(an) * v * 0.5, 3 + f.rnd() * 4, 0.7 + f.rnd() * 0.5, 0.06 + f.rnd() * 0.05); else if (w === 1) f.part(9, J.ix, J.iy, 0.2, cos(an) * v * 0.75, sin(an) * v * 0.55, 4 + f.rnd() * 7, 0.9 + f.rnd() * 0.7, 0.09 + f.rnd() * 0.1); else f.part(3, J.ix, J.iy, 0.2, cos(an) * v, sin(an) * v * 0.6, 3 + f.rnd() * 6, 0.6 + f.rnd() * 0.6, 0.9 + f.rnd()); } }
          try { if (X.light) X.light(J.ix, J.iy, 14, 1.6); } catch (e) {} } }
      // the aftermath's delayed, rolling rumble (on the fight's clock: it waits with a pause)
      if (J.fired) { const RB = [0.35, 0.8, 1.3, 1.9]; for (let i = 0; i < 4; i++) if (cross(UT.det + RB[i] * sc)) { hiss(0.9, 0.2 - 0.04 * i, 170 - 22 * i); note(44 - 4 * i, 1.0, 'sine', 0.22 - 0.045 * i, 30); if (i < 2) shk(7 - 3 * i, 0.4); }
        if (f && t < UT.len - 0.25 && floor(t * 26) !== floor(t0 * 26)) { const an = f.rnd() * TAU, rr = 0.5 + f.rnd() * (3 + 5 * cl((t - UT.det) / 1.2)); f.part(5, J.ix + cos(an) * rr, J.iy + sin(an) * rr * 0.5, 0.3 + f.rnd() * 3, cos(an) * 0.6, sin(an) * 0.3, 1 + f.rnd() * 1.6, 0.8 + f.rnd() * 0.7, 0.8 + f.rnd() * 0.8);
          if (t > UT.det + 0.5 && !lowFx()) { const a2 = f.rnd() * TAU, r2 = 1 + f.rnd() * 7; f.part(8, J.ix + cos(a2) * r2, J.iy + sin(a2) * r2 * 0.5, 3 + f.rnd() * 6, (f.rnd() - 0.5) * 0.8, 0, -0.3, 1.6 + f.rnd() * 1.2, 0.8 + f.rnd() * 0.9); } } }   /* (embers rising, ash sinking: they outlast the cloud) */
      if (t >= UT.len) end();
    }
    /* his body through the judgement (20gd eases these targets into the pose every frame; X2 the exact fields) */
    function pose(a, T2, X2) { const J = UL; if (!J || J.a !== a) return; const t = J.t, cv = sstep(UT.asc, UT.conv - 0.25 * sc, t), fire = sstep(UT.conv - 0.05, UT.conv + 0.08, t) * (1 - sstep(UT.rel, UT.det, t)), aft = sstep(UT.det, UT.det + 0.5, t), out = sstep(UT.len - 0.9, UT.len, t);
      T2.z = H.CFG.hover.z + CFG.riseZ * sstep(0, UT.asc * 1.2, t) * (1 - 0.55 * sstep(UT.det + 0.6, UT.len, t)); T2.s0 = 1; T2.s1 = 1; T2.s2 = 1 - 0.25 * out; T2.beat = 0.75 * bump(t, 0, 0.15, UT.asc * 0.8, UT.asc * 1.3) + 0.06 + 0.25 * aft * (1 - out); T2.brake = 0.7 * fire + 0.4 * bump(t, UT.asc * 0.7, UT.asc, UT.conv, UT.rel);
      T2.pitch = -0.2 * sstep(0, UT.asc, t) * (1 - cv) + 0.3 * cv * (1 - aft) + 0.12 * fire - 0.1 * bump(t, UT.det, UT.det + 0.1, UT.det + 0.5, UT.det + 1.2); T2.star = 1; T2.open = cv * (1 - sstep(UT.det + 0.2, UT.det + 1.4, t)); T2.conv = cv * (1 - sstep(UT.rel - 0.1, UT.det, t));
      T2.tglow = 0.7 + 0.35 * cv + 0.4 * fire * (1 - aft); T2.charge = 0.4 + 0.6 * cv * (1 - aft * 0.7); T2.lock = sstep(UT.asc + 0.2, UT.conv - 0.05, t) * (1 - sstep(UT.det + 0.6, UT.len - 0.4, t)); T2.joint = 0.6 + 0.4 * cv; T2.jaw = 0.15 + 0.4 * cv + 0.45 * fire - 0.5 * aft; T2.roar = fire; T2.look = 0.25 * cv + 0.75 * sstep(UT.conv - 0.25, UT.conv, t) * (1 - sstep(UT.det, UT.det + 0.8, t));
      T2.eye = 1; T2.glow = 0.5 + 0.5 * cv; T2.flash = bump(t, UT.det - 0.02, UT.det, UT.det + 0.1, UT.det + 0.5); T2.settle = 0.9 * bump(t, UT.conv, UT.conv + 0.06, UT.conv + 0.2, UT.rel) + 0.8 * bump(t, UT.det, UT.det + 0.08, UT.det + 0.3, UT.det + 1.1);
      /* (BH-anim) the body through the judgement. Ascent: powerful strokes (the first downstroke timed to the start), rearing as he climbs. Convergence: the wings spread wide as their joints lock one after another, the neck coils back while the sphere gathers, a tremor of the power building. Release: the head drops and fires; the kick of the beam throws him back, and he braces all six wings against it, trembling, until it thins. Silence: still. Detonation: he flinches behind his upper wings, and as the shock front reaches him (its own speed) it blows wings, tail and tendrils back; they settle, and he steadies with a few slow beats */
      { const ab = a.bh, dx = a.x - J.ix, dy = a.y - J.iy, d = hypot(dx, dy) || 1, ta = UT.det + 1.25 * sc * (1 - Math.cbrt(1 - min(0.95, d / CFG.shockR))), hit = J.fired || t < UT.det ? 1 : 0;
        T2.beat = 1.0 * bump(t, 0, 0.1, UT.asc * 0.85, UT.asc * 1.4) + 0.06 + 0.42 * bump(t, UT.det + 1.0, UT.det + 1.35, UT.len - 0.7, UT.len - 0.2); if (ab && t < 0.12) { ab.syT = 0.12 - t; ab.syP = 0; }
        X2.rear = 0.55 * bump(t, 0, 0.25, UT.asc, UT.asc + 0.5); X2.coil = sstep(UT.asc + 0.15, UT.conv - 0.6, t) * (1 - sstep(UT.conv - 0.32, UT.conv - 0.05, t)); X2.flare = 0.7 * sstep(UT.asc * 0.6, UT.asc + 0.4, t) * (1 - sstep(UT.conv - 0.1, UT.conv + 0.05, t));
        X2.brace = sstep(UT.conv - 0.12, UT.conv + 0.04, t) * (1 - sstep(UT.det - 0.01, UT.det + 0.1, t)); X2.recoil = bump(t, UT.conv - 0.01, UT.conv + 0.05, UT.conv + 0.22, UT.conv + 0.6) + 0.25 * sstep(UT.conv - 0.05, UT.conv + 0.08, t) * (1 - sstep(UT.det - 0.01, UT.det + 0.1, t));   /* (BH-body: brace and recoil are held through the silence, not let go inside it: nothing of him moves until the blast) */
        X2.shake = 0.22 * cv * (1 - sstep(UT.conv - 0.05, UT.conv, t)) + 0.9 * sstep(UT.conv, UT.conv + 0.08, t) * (1 - sstep(UT.rel - 0.12, UT.rel, t));
        X2.flinch = hit * bump(t, UT.det - 0.03, UT.det + 0.05, ta + 0.2, ta + 0.65); X2.gust = hit * bump(t, ta, ta + 0.1, ta + 0.45, ta + 1.7); X2.gx = dx / d; X2.gy = dy / d;
        T2.settle = 0.35 * bump(t, UT.conv, UT.conv + 0.06, UT.conv + 0.2, UT.rel) + 0.8 * bump(t, ta + 0.5, ta + 0.7, ta + 1.0, ta + 1.8); }
      X2.tailMode = 'rest'; X2.tailK = 0; X2.sweep = 0; X2.spin = 0; X2.unfold = 1; }
    function end() { const J = UL; if (!J) return; const a = J.a; UL = null; J.ended = 1; LAST = J; a.judg = false; a.hold = false; a.jA = 1; a.bhuOn = false; if (g.zoomT > 0 && !rmo()) g.zoomT = min(g.zoomT, 0.3); }
    let LAST = null;
    function stop() { stageOff(); if (UL) { if (!UL.fired) UL.cancelled = 1; end(); } }
    function warm() { try { if (FX && FX.warm) FX.warm(); } catch (e) {} }
    const holds = a => !!(UL && UL.a === a);

    /* ================= drawing (pictures only) ================= */
    const dark = J => (J.boss ? CFG.darkBoss : CFG.dark) * sstep(UT.asc * 0.5, UT.conv * 0.7, J.t) * (1 - 0.85 * sstep(UT.det - 0.03, UT.det + 0.08, J.t))   /* (the detonation lights the sky: the dark lifts with it, so the cloud keeps its colour) */ * (1 - sstep(UT.len - 1.1, UT.len - 0.2, J.t));
    const hsh = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
    /* the beam's two ends on the screen: the jaws (his real anchor) and the locked ground point; how far its head has travelled (0..1) */
    function beamEnds(J, Tz) { const a = J.a; if (H.anW(a, 'mouth', AW)) { J.mx = sx(AW.x); J.my = sy(AW.y); } else { J.mx = sx(a.x); J.my = sy(a.y) - 4 * Tz; } J.gx = sx(J.ix); J.gy = sy(J.iy) - 0.15 * Tz; }
    /* the cloud's own measures at a moment (tau s after the detonation, at len 6.0): shared by its meshes and the painter's light round them */
    const CL = { tau: 0, Hc: 0, Rc: 0, rl: 0, zc: 0, fade: 0, er: 0 };
    function cloudAt(J) { const tau = (J.t - UT.det) / sc, g2 = eout((tau - 0.12) / 1.35); CL.tau = tau; CL.Hc = CFG.cloudH * eout(tau / 1.5) + 0.6 * tau; CL.Rc = 1.7 + (CFG.capR - 1.7) * g2 + 0.3 * tau; CL.rl = CL.Rc * 0.37; CL.zc = CL.Hc + CL.rl * 0.2; CL.fade = 1 - sstep(1.9, 2.4, tau); CL.fadeM = 1 - sstep(3.5, 4.6, tau); CL.er = 0; return CL; }
    /* the sky darkening: laid on the FLOOR layer (under the Cocopet, the enemies, their warnings and every effect: they keep their light and the effects their white cores), a light veil over the whole picture in drawCine */
    function floorDark(c, J) { if (STG) return; const dk = min(0.52, dark(J) * 1.15); if (dk < 0.01) return; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = dk; c.fillStyle = J.fired ? '#1E0206' : '#080206'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); }
    /* the floor: the mark on legal ground, the scorch of the strike, the shock crossing the floor, the cracks of light it leaves */
    function drawGround(c, Q) { const J = UL; if (!J) return; const t = J.t, Tz = T(), X0 = sx(J.ix), Y0 = sy(J.iy); floorDark(c, J);
      if (!Q) { c.save(); c.globalCompositeOperation = 'lighter'; if (t < UT.det) { c.globalAlpha = 0.7 * sstep(0.1, UT.asc, t); c.strokeStyle = COL.scarlet; c.lineWidth = 2; for (let q = 0; q < 2; q++) { c.beginPath(); c.arc(X0, Y0, Tz * (1.6 - 0.5 * sstep(UT.asc, UT.conv, t)) * (1 + 0.7 * q), 0, TAU); c.stroke(); c.globalAlpha *= 0.5; } }
        else { const tau = (t - UT.det) / sc, u = cl(tau / 1.25), sk = 1 - sstep(1.2, 2.4, tau); c.globalAlpha = 0.35 * sk; c.fillStyle = COL.ember; c.beginPath(); c.ellipse(X0, Y0, Tz * 6, Tz * 6 * (CFG.sq + 0.14), 0, 0, TAU); c.fill();
          for (let q = 0; q < 2; q++) { const uu = cl(u * (1 + 0.25 * q)), R = CFG.shockR * (q ? 0.62 : 1) * Tz * eout(uu); c.globalAlpha = (0.85 - 0.3 * q) * (1 - sstep(0.72, 1, uu)); c.strokeStyle = q ? COL.scarlet : COL.hot; c.lineWidth = max(2, Tz * 0.14); c.beginPath(); c.ellipse(X0, Y0, max(1, R), max(1, R * CFG.sq), 0, 0, TAU); c.stroke(); } } c.restore(); return; }
      if (t < UT.det) { const k = sstep(0.1, UT.asc, t), cv = sstep(UT.asc, UT.conv, t), R = Tz * (1.7 - 0.6 * cv), col = J.locked ? COL.hot : COL.scarlet;   // (the mark: a scarlet reticle over a turning rune circle that tightens, white once the aim is locked)
        if (FX) FX.P.rune(Q, X0, Y0, R * 1.45, t * (J.locked ? 0.25 : 0.9), k, 0.2 * cv + (J.locked ? 0.35 : 0), 0.8 * k);
        Q.ring(X0, Y0, R, col, 0.85 * k, Tz * 0.06); Q.glow(X0, Y0, R * 1.3, COL.scarlet, 0.16 * k + 0.2 * cv);
        for (let i = 0; i < 4; i++) { const an = i * PI / 2 + t * 0.9 * (J.locked ? 0 : 1); Q.rbeam(X0 + cos(an) * R * 0.7, Y0 + sin(an) * R * 0.7, X0 + cos(an) * R * 1.25, Y0 + sin(an) * R * 1.25, Tz * 0.04, col, 0.8 * k, 1, 0.3); }
        if (t > UT.conv) { const hit = sstep(UT.conv + CFG.beamT * sc - 0.02, UT.conv + CFG.beamT * sc + 0.05, t), cp = sstep(UT.rel, UT.det, t); Q.glow(X0, Y0, Tz * (3.4 - 3.0 * cp), COL.scarlet, 0.6 * hit); Q.glow(X0, Y0, Tz * (1.3 - 1.1 * cp), '#FFFFFF', 0.85 * hit); if (FX && hit > 0.05) FX.P.crack(Q, X0, Y0, Tz * 3.2, 0.25 + 0.3 * cl((t - UT.conv) / (UT.rel - UT.conv)), J.seed, 0.8 * hit * (1 - cp)); } }
      else if (FX) { const tau = (t - UT.det) / sc, u = cl(tau / 1.25), Rs = CFG.shockR * Tz, P = FX.P;   // (the shock crossing the floor to the horizon; the floor lit by the fire; the cracks it leaves)
        const sk = 1 - sstep(1.2, 2.4, tau); Q.glow(X0, Y0, Tz * 13, COL.ember, 0.6 * sk, CFG.sq + 0.2); Q.glow(X0, Y0, Tz * 5, COL.gold, 0.65 * sk * (1 - sstep(0, 1.8, tau)), CFG.sq + 0.14);
        P.crack(Q, X0, Y0, Tz * 8.5, cl(tau / 2.2) * 0.9, J.seed + 2, 0.9 * sk, CFG.sq + 0.14);
        P.shock(Q, X0, Y0, Rs, Rs * CFG.sq, eout(u), 0.009, J.seed, 1); P.shock(Q, X0, Y0, Rs * 0.62, Rs * 0.62 * CFG.sq, eout(cl(u * 1.25)), 0.012, J.seed + 3, 0.6); } }
    /* the gold rings across the beam: half -1 their far sides (behind the beam), 1 their near sides, 0 whole */
    const RR = [1.5, 2.0, 2.6];
    function beamRings(Q, J, Tz, half, hd, bk, mode) { Tz *= FX.SKs(); const P = FX.P, bx = J.gx - J.mx, by = J.gy - J.my, bl = hypot(bx, by) || 1, ux = bx / bl, uy = by / bl, t = J.t;
      for (let i = 0; i < 3; i++) { const f = CFG.rings[i], rx = J.mx + bx * f, ry = J.my + by * f, grow = sstep(-0.1, 0.25, (t - (UT.conv - 0.3 + i * 0.07)) / 0.3), turn = t * (i % 2 ? 1.3 : -1.1);
        if (mode === 0) P.ring(Q, rx, ry, Tz * RR[i] * grow, ux, uy, 0.34, 0.2, 0, 0, grow, turn);
        else if (mode === 2) { const dz = sstep(UT.det, UT.det + 0.8, t); P.ring(Q, rx, ry, Tz * RR[i] * (1 + 0.5 * dz), ux, uy, 0.34, 0.3 * (1 - dz), dz, 0, 1 - dz, turn); }
        else { const fl = bump(hd, f - 0.06, f + 0.02, f + 0.1, f + 0.5) * bk + 0.25 * bk; P.ring(Q, rx, ry, Tz * RR[i] * grow * (1 + 0.08 * fl), ux, uy, 0.34, fl, 0, half, bk, turn); if (half > 0 && fl > 0.3) { Q.glow(rx, ry, Tz * RR[i] * 1.1, COL.gold, 0.6 * (fl - 0.3)); P.flare(Q, rx, ry, Tz * RR[i] * 1.6, COL.pale, 0.9 * (fl - 0.3), 0.5); } } } }
    /* the fine rings of light round the cloud: thin condensation rings round the stem at their own heights and rates, the scarlet ring under the brim; half -1 their far sides (laid under the cloud), 1 their near sides (over it) */
    const C2 = [[0.24, 0.05, 1.7, 4.0], [0.46, 0.22, 1.5, 5.4], [0.67, 0.42, 1.4, 4.2]];
    function fineRings(Q, J, Tz, half) { const P = FX.P, C = CL, X0 = sx(J.ix), Y0 = sy(J.iy), tau = C.tau, CPv = FX.M3.CP, SPv = FX.M3.SPv;
      for (let i = 0; i < 3; i++) { const q = C2[i], u = cl((tau - q[1]) / 1.25); if (u <= 0) continue; const r2 = (q[2] + q[3] * eout(u)) * Tz, a = (1 - sstep(0.55, 1, u)) * C.fade; P.halo(Q, X0, Y0 - C.Hc * q[0] * CPv * Tz, r2, r2 * SPv, i === 1 ? '#FFD9D0' : COL.scarlet, 0.95 * a, max(1, Tz * 0.05), half); }
      if (tau > 0.3) { const ur = cl((tau - 0.3) / 1.6), r2 = C.Rc * (1.1 + 0.5 * eout(ur)) * Tz; P.halo(Q, X0, Y0 - (C.zc - C.rl * 0.55) * CPv * Tz, r2, r2 * SPv, COL.scarlet, (1 - sstep(0.65, 1, ur)) * C.fade, max(1, Tz * 0.06), half); } }
    /* the air: the sphere at the muzzle, the beam through its three rings, the collapse, the cloud and the light round it, the starburst */
    /* the cloud outlives the cast (pictures only): the room's aftermath (20gf) keeps its clock; what is left of the cap and the surge darkens and tears into wisps over a few seconds */
    const LG = { on: 0, t: 0, ix: 0, iy: 0, seed: 0, off: 0, lgK: 1, fired: 1 };
    function lingerCloud(c, Q) { if (!LG.on || STG) return; const at = FX && FX.afterT ? FX.afterT() : -1; if (at < 0 || !FX.cloudLeft || FX.cloudLeft() <= 0 || !FX.M3.ok()) { LG.on = 0; return; } LG.t = UT.det + (at + LG.off) * sc; LG.lgK = FX.afterIn ? FX.afterIn() : 1;
      const F = Q && self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; if (F) F.flush(c); cloud(c, LG, T()); if (F) F.begin(c, null); }
    function drawFx(c, Q) { const J = UL; if (!J) { lingerCloud(c, Q); return; }   /* (also where the painter is off and only the volume draws: it was cut off as the cast ended) */ const t = J.t, Tz = T(), a = J.a; beamEnds(J, Tz);
      if (J.fired && FX && FX.afterT) { const at = FX.afterT(); if (at >= 0) { LG.on = 1; LG.ix = J.ix; LG.iy = J.iy; LG.seed = J.seed; LG.off = (J.t - UT.det) / sc - at; } }
      if (J.fired) burnSmoke(J, (t - UT.det) / sc);
      const bx = J.gx - J.mx, by = J.gy - J.my, hd = cl((t - UT.conv) / (CFG.beamT * sc)), bk = t < UT.rel ? 1 : 1 - sstep(UT.rel, UT.det - 0.02, t), on = t >= UT.conv && t < UT.det;
      if (!Q) { air2D(c, J, Tz, hd, bk, on); if (J.fired && FX && FX.M3.ok()) cloud(c, J, Tz); return; }
      const P = FX.P;
      // the sphere: gathering through the convergence (a turbulent ball, arcs of lightning, an accretion swirl), spent as the beam goes
      if (t > UT.asc && t < UT.conv - 0.2 && !J.chgF && FX.charge) { J.chgF = 1; FX.charge(a, UT.conv - t + 0.1); }   /* (motes drawn in to the sphere, behind him: 20gf) */
      if (t > UT.asc && t < UT.conv + 0.25) { let ox = J.mx, oy = J.my; if (H.anW(a, 'muzzle', AW)) { ox = sx(AW.x); oy = sy(AW.y); } const ch = sstep(UT.asc, UT.conv, t), k = (1 - sstep(UT.conv, UT.conv + 0.22, t)); const ks = FX.SKs(); P.orb(Q, ox, oy, Tz * ks * (1.0 - 0.4 * ch) * (0.4 + 0.6 * sstep(UT.asc, UT.asc + 0.3, t)), ch, t * 1.2, J.seed, k); if (ch > 0.5) P.flare(Q, ox, oy, Tz * ks * 1.5 * ch, COL.hot, 0.7 * (ch - 0.5) * 2 * k, t * 0.7); }
      if (on) { beamRings(Q, J, Tz, -1, hd, bk, 1);   // (the rings' far halves, behind the beam)
        const ex2 = J.mx + bx * hd, ey2 = J.my + by * hd; const ks = FX.SKs(); P.beam(Q, J.mx, J.my, ex2, ey2, Tz * CFG.beamW * ks, t, bk, J.seed, 1); Q.glow(J.mx, J.my, Tz * ks, '#FFFFFF', 0.85 * bk); P.flare(Q, J.mx, J.my, Tz * 2.2 * ks, COL.scarlet, 0.9 * bk, 0.4 + t * 0.5);
        if (hd >= 1) { Q.glow(J.gx, J.gy, Tz * 2.6, COL.scarlet, 0.7 * bk); Q.glow(J.gx, J.gy, Tz * 1.0, '#FFFFFF', 0.95 * bk); P.flare(Q, J.gx, J.gy, Tz * (2.6 + 0.5 * sin(t * 37)), COL.hot, 0.9 * bk, t * 1.7); }
        beamRings(Q, J, Tz, 1, hd, bk, 1);
        if (t >= UT.rel) P.coll(Q, J.gx, J.gy, Tz * 2.6, sstep(UT.rel, UT.det, t), J.seed, 1); }
      else if (t >= UT.conv - 0.3 && t < UT.conv) beamRings(Q, J, Tz, 0, 0, 0, 0);
      else if (J.fired && t < UT.det + 0.9) beamRings(Q, J, Tz, 0, 0, 0, 2);   // (the rings disintegrate)
      if (J.fired) { const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX, C = cloudAt(J), tau = C.tau, X0 = sx(J.ix), Y0 = sy(J.iy), CPv = FX.M3.CP, lo = lowFx(); let drawn = false;
        if (FX.M3.ok()) {
          // under the cloud: its light on the air, red lightning about the cap, the far sides of its fine rings
          const capY = Y0 - (C.zc + C.rl * 0.3) * CPv * Tz; P.bloom(Q, X0, capY, C.Rc * 1.9 * Tz, C.Rc * 1.25 * Tz, 1 - sstep(0.2, 1.6, tau), J.seed, tau, 0.5 * C.fade * sstep(0.05, 0.4, tau));
          fineRings(Q, J, Tz, -1);
          if (F) F.flush(c); drawn = cloud(c, J, Tz); if (F) F.begin(c, null);
          // over the cloud: the light of the fire in its head and at its foot (added light: the cloud is luminous), the red lightning about the cap, the near sides of the fine rings
          if (drawn) { const hk = (1 - sstep(1.1, 2.5, tau)) * sstep(0.1, 0.5, tau) * C.fade; if (hk > 0.01) { Q.glow(X0, Y0 - (C.zc - C.rl * 0.7) * CPv * Tz, C.Rc * 1.15 * Tz, '#FFB040', 0.5 * hk); Q.glow(X0, Y0 - (C.zc - C.rl * 0.8) * CPv * Tz, C.Rc * 0.5 * Tz, '#FFF2C8', 0.55 * hk); Q.glow(X0, Y0 - 1.2 * CPv * Tz, 3.4 * Tz, '#FFD070', 0.5 * hk); } }
          if (tau > 0.25) for (let s2 = 0; s2 < (lo ? 1 : 4); s2++) { const k0 = floor(J.t * 6 + s2 * 1.7), h0 = hsh(k0, s2 + J.seed); if (h0 > 0.55) continue; const dir = hsh(k0, 3.1 + s2) > 0.5 ? 1 : -1, h1 = hsh(k0, 5.3 + s2), h2 = hsh(k0, 7.7 + s2), h3 = hsh(k0, 9.1 + s2);
            const x0 = X0 + dir * C.Rc * (0.55 + 0.3 * h1) * Tz, y0 = capY - C.rl * (0.9 * h2 - 0.2) * Tz, x1 = X0 + dir * C.Rc * (1.25 + 0.7 * h3) * Tz, y1 = capY - C.rl * (2.2 * h1 - 0.9) * Tz; P.bolt(Q, x0, y0, x1, y1, Tz * 1.3, floor(J.t * 18), h0 * 40 + s2, 0.95 * C.fade * (0.5 + 0.5 * hsh(floor(J.t * 30), s2))); }
          if (drawn) fineRings(Q, J, Tz, 1); else fineRings(Q, J, Tz, 0) /* (not compiled yet: the rings whole, over the painter's cloud) */; }
        if (!drawn) cloudQuads(Q, J, Tz);
        const u = cl(tau / 0.6); if (u < 1) P.burst(Q, X0, Y0 - 0.8 * Tz, Tz * (7 + 15 * eout(u)), u, J.seed, 1, rmo() ? 0.45 : 1); } }   // (the fireball's flash whites the impact out: light on the picture in one quad, never a long full-screen flash)
    /* the grey smoke of a barrel the judgement breaks (20b boom: laid over the whole effect layer after it) is burnt off where the fireball stands: it read as a smudge on the white. Pictures only: the
       barrel breaks, burns and pays out as it always did */
    function burnSmoke(J, tau) { if (tau > 1.1) return; try { const P = arc.game._dbg.parts, R = 5 + 3.5 * eout(tau / 0.8); for (const p of P) if (p.kind === 'smoke' && p.life > 0.02 && hypot(p.x - J.ix, (p.y - J.iy) * 0.7) < R) p.life = 0.001; } catch (e) {} }
    /* the cloud: resident meshes placed in the world round the impact (x right, y toward the view, z up; tiles), one depth-tested pass (FX.M3).
       What hides goes first (the cap's lobes, the surge at its foot), then what glows through (the column, the fireball, the rings, the dust wall). */
    const VO = { S: [0, 0, 0, 0], G: [0, 0, 0, 0], H: [0, 0, 0, 0], him: [0, 0, 0, 0], seed: 0 };
    /* the ray-marched cloud (20gf FXC): the shock's dust wall first, then the whole cloud in one soft volume; false while its program compiles or where it cannot run (the meshes below then stand in) */
    function cloudVol(c, J, Tz) { const M = FX.M3, C = cloudAt(J), tau = C.tau; if (!M.volume || tau < 0 || !FX.volOk()) return false; const MK = FX.MK, X0 = J.at ? J.at[0] : sx(J.ix), Y0 = J.at ? J.at[1] : sy(J.iy), ga = C.fadeM * (J.lgK == null ? 1 : J.lgK);
      const u = cl(tau / 1.3), R = CFG.shockR * eout(u), a = 1 - sstep(0.72, 1, u); M.stats.calls = 0; if (a > 0.01 && !J.hd /* (31x7 has a front of its own) */ && M.build()) { M.begin(J.t); M.add('dust', MK.dust, 0, 0, 0.3, R * 0.93, R * 0.93, 5 + 7 * u, tau * 0.2, 0.7 * a, 1.1 * (1 - u), 0, J.seed, 0.1 + 0.5 * u, 0, 0.05, 7, 0, tau * 1.3); M.flush(c, X0, Y0, Tz, CFG.shockR + 1, CFG.shockR + 1, CFG.cloudH + CFG.capR * 0.75 + 5, CFG.shockR * CFG.sq + 2, ga); }
      const g = eout(tau / 0.5), ug = cl(tau / 1.9); VO.S[0] = max(0.6, C.Hc); VO.S[1] = 1.4 + (C.Rc - 1.4) * sstep(0.02, 0.5, tau); VO.S[2] = 0.7 + (C.Rc * 0.37 - 0.7) * sstep(0.02, 0.6, tau); VO.S[3] = 0.9 + 0.75 * g + 0.25 * min(tau, 1.6); if (J.hd) { /* v722 (31x7): taller, its stem slender, its crown thick */ VO.S[0] *= 1.36; VO.S[2] *= 1.16; VO.S[3] = 0.62 + 0.36 * g + 0.10 * min(tau, 1.6); }
      VO.G[0] = 1.2 + 6.4 * eout(ug); VO.G[1] = (0.8 + 0.75 * eout(ug)) * (1 - 0.35 * sstep(1.4, 3.2, tau)); VO.G[2] = (1.5 + 3.7 * eout(tau / 0.45)) * (1 - 0.62 * sstep(0.5, 1.5, tau)); VO.G[3] = J.hd ? sstep(0.42, 1.15, tau) : sstep(0.7, 1.9, tau);
      VO.look = !!(J.hd && J.fn); VO.H[0] = (1.28 - 0.34 * sstep(0.4, 2.2, tau)) * (J.hd ? 0.72 : 1); VO.H[1] = J.hd ? sstep(0.85, 2.3, tau) : sstep(1.0, 3.6, tau); VO.H[2] = J.hd ? (VO.look ? sstep(1.40, 2.34, tau) : sstep(1.45, 2.75, tau)) : sstep(2.0, 4.5, tau); /* (31x7: it cools and comes apart before it goes) */ VO.H[3] = tau; VO.seed = J.seed; VO.fine = J.hd && (typeof GQ === 'undefined' || !GQ.ease || GQ.ease() > 0.9);
      if (J.a && H.anW(J.a, 'star', AW)) { VO.him[0] = AW.x - J.ix; VO.him[1] = AW.y - J.iy; VO.him[2] = 3.4; } VO.him[3] = J.hd ? 0 : 1.35 * sstep(1.0, 2.1, tau);   /* (the cloud thins round him first: back in view about half a second sooner) */
      const w = max(C.Rc * 1.12, VO.G[0], VO.G[2]) + 2.2; return M.volume(c, X0, Y0, Tz, w, w, max(((J.hd ? VO.S[0] : C.Hc) + C.Rc * 0.55) * 0.95 + w * 0.36, VO.G[2] * 1.7 + 1.5), w * 0.42 + 1, ga, VO); }
    /* (the meshes: what was drawn before the volume, kept as its stand-in) */
    function cloud(c, J, Tz) { if (cloudVol(c, J, Tz)) return true; const M = FX.M3; if (!M.build()) return false; const C = cloudAt(J), tau = C.tau; if (tau < 0) return false; const sd = J.seed, lo = lowFx(), MK = FX.MK, Hc = C.Hc, Rc = C.Rc, rl = C.rl, zc = C.zc, er = C.er, mph = tau * 1.3;
      M.begin(J.t);
      // the cap: a huge crown of rolling lobes (an outer ring turning outward and under, a second ring above it, a crown on top), dark scarlet, lit orange-gold from beneath, its creases glowing
      if (tau > 0.12) { const hot = 1.55 - 0.67 * sstep(0.5, 2.5, tau), wear = sstep(0.9, 3.0, tau), sp = 0.92 * sstep(1.9, 4.4, tau), roll = -(1.1 * min(tau, 2.4) + 0.25 * max(0, tau - 2.4) + 1.3 * (1 - Math.exp(-tau * 1.6))), n = lo ? 8 : 11, n2 = lo ? 5 : 7, lz = zc - rl * 0.9;   /* (lz: the height of the fire that lights it, in the stem's head; sp: aged, it tears into wisps) */
        for (let i = 0; i < n; i++) { const an = i * TAU / n + sd, wob = 0.1 * sin(tau * 1.7 + i * 2.1); M.add('lobe', MK.cap, cos(an) * Rc * 0.73, sin(an) * Rc * 0.73, zc - 0.25 * rl + wob * rl, rl * (1 + 0.12 * sin(i * 1.3)), rl * (1.06 + 0.12 * cos(i * 1.7)), rl * 0.7, an, 1, lz, hot, sd + i * 1.37, sp, wear, 0.4, 1.0, roll, mph); }
        for (let i = 0; i < n2; i++) { const an = i * TAU / n2 + sd * 2; M.add('lobe', MK.cap, cos(an) * Rc * 0.38, sin(an) * Rc * 0.38, zc + rl * 0.32, rl, rl, rl * 0.76, an, 1, lz, hot * 0.92, sd + 20 + i, sp, wear, 0.4, 1.0, roll * 0.7, mph); }
        for (let i = 0; i < 3; i++) { const an = i * TAU / 3 + sd * 3; M.add('lobe', MK.cap, cos(an) * Rc * 0.14, sin(an) * Rc * 0.14, zc + rl * 0.66, rl * 0.92, rl * 0.92, rl * 0.7, an, 1, lz, hot * 0.82, sd + 40 + i, sp, wear, 0.4, 1.0, roll * 0.4, mph); }
        // the fire inside the cap: a body of white-gold plasma the billows close round; it pours out between them and through their torn edges
        { const fa = 0.99 * (1 - sstep(1.7, 2.9, tau)); if (fa > 0.01) M.add('lobe', MK.plasma, 0, 0, zc - rl * 0.12, Rc * 0.8, Rc * 0.8, rl * 0.86, tau * 0.5, fa, 1.7 - 0.6 * sstep(0.6, 2.4, tau), 0, sd + 8, 0.1 * sstep(1.4, 2.9, tau), 0, 0.1, 2.0, 0, mph); } }
      // the surge at its foot: a low wall of fire-lit dust rolling out along the ground from the fireball (broad flat billows overlapping in a ring, hotter ones inside it): lighter and softer than the cap, tearing into wisps as it thins
      { const u = cl(tau / 1.9), Rs = 1.6 + 5.6 * eout(u), es = 0.07 + 0.88 * sstep(1.3, 3.2, tau), ns = lo ? 6 : 9, ni = lo ? 0 : 5, hz = 0.75 + 0.6 * eout(u), ws = 0.8 * sstep(0.9, 2.8, tau); if (es < 0.93) {
          for (let i = 0; i < ns; i++) { const h = hsh(i, sd), an = i * TAU / ns + sd * 5 + 0.3 * h, rr = Rs * (0.74 + 0.12 * h), sz = Rs * (0.44 + 0.1 * hsh(i, sd + 3)); M.add('ball', MK.cap, cos(an) * rr, sin(an) * rr, hz * 0.35, sz, sz, hz * (0.85 + 0.4 * h), an, 1, 1.4, 1.9 - 0.8 * u, sd + 50 + i * 2.3, es, ws, 0.3, 1.7, -tau * 1.2, mph); }
          for (let i = 0; i < ni; i++) { const h = hsh(i, sd + 9), an = i * TAU / ni + sd * 3, rr = Rs * 0.34, sz = Rs * 0.36; M.add('ball', MK.cap, cos(an) * rr, sin(an) * rr, hz * 0.45, sz, sz, hz * (1.15 + 0.4 * h), an, 1, 1.4, 2.0 - 0.8 * u, sd + 70 + i * 1.9, es, ws * 0.8, 0.3, 1.5, -tau * 0.9, mph * 1.2); } } }
      // the bright column: a white-gold stem streaming upward, broad at its foot and flaring where it opens under the cap; it stays hot, then cools and thins before the smoke does
      { const rw = 1.75 + 0.4 * min(tau, 1.6), fa = 0.99 * (1 - sstep(2.0, 3.1, tau)), ht = 1.75 - 0.8 * sstep(1.4, 2.8, tau), cs = 0.7 * sstep(1.9, 3.0, tau); if (Hc > 0.3 && fa > 0.01) { M.add('column', MK.column, 0, 0, 0, rw, rw, Hc + rl * 0.5, tau * 0.4, fa, ht, 0, sd + 3, cs, 0, 0.06, 4.5, 0, mph); M.add('column', MK.column, 0, 0, 0, rw * 0.5, rw * 0.5, Hc + rl * 0.5, -tau * 0.7, fa, ht + 0.05, 0, sd + 4, cs * 0.8, 0, 0.03, 6, 0, mph); } }
      // the fireball at the foot: white-gold, swelling, cooling to scarlet as it is drawn up into the cap
      { const fb = (1.6 + 3.9 * eout(tau / 0.45)) * (1 - 0.6 * sstep(0.6, 1.6, tau)), fa = (1 - sstep(1.5, 2.6, tau)) * 0.99; M.add('lobe', MK.plasma, 0, 0, fb * 0.55 + 0.7 * sstep(0.3, 1.3, tau), fb, fb, fb * 0.95, tau * 0.7, fa, 1.7 - 0.55 * sstep(0.6, 2.3, tau), 0, sd, 0.12 * sstep(0.8, 1.5, tau), 0, 0.12, 2.0, 0, mph); }
      // the shock's dust wall racing out across the arena and off the screen; the fine scarlet ring under the brim
      { const u = cl(tau / 1.3), R = CFG.shockR * eout(u), a = 1 - sstep(0.72, 1, u); M.add('dust', MK.dust, 0, 0, 0.3, R * 0.93, R * 0.93, 5 + 7 * u, tau * 0.2, 0.85 * a, 1.1 * (1 - u), 0, sd, 0.1 + 0.5 * u, 0, 0.05, 7, 0, mph); }
      if (tau > 0.3) { const ur = cl((tau - 0.3) / 1.6), r2 = Rc * (1.1 + 0.5 * eout(ur)); M.add('ring', MK.ring, 0, 0, zc - rl * 0.55, r2, r2, r2 * 0.6, 0, (1 - sstep(0.65, 1, ur)) * 0.99, 1.4, 0, sd, 0, 0, 0); }
      return M.flush(c, sx(J.ix), sy(J.iy), Tz, CFG.shockR + 1, CFG.shockR + 1, CFG.cloudH + CFG.capR * 0.75 + 5, CFG.shockR * CFG.sq + 2, C.fadeM * (J.lgK == null ? 1 : J.lgK)); }
    /* the cloud without the mesh system (the painter alone): the same three shapes in soft quads: the bright column, the dark rolling cap lit from beneath, the fine rings */
    function cloudQuads(Q, J, Tz) { const P = FX.P, C = cloudAt(J), tau = C.tau, X0 = sx(J.ix), Y0 = sy(J.iy), Hc = C.Hc * 0.93 * Tz, fade = C.fade, Rc = C.Rc * Tz, rl = C.rl * Tz;
      Q.rbeam(X0, Y0, X0, Y0 - Hc, Tz * (1.2 + 0.4 * min(tau, 1.6)), COL.gold, 0.9 * fade, 1, 0.8); Q.rbeam(X0, Y0, X0, Y0 - Hc, Tz * 0.45, '#FFFFFF', 0.9 * fade, 1, 0.7); P.bloom(Q, X0, Y0 - Tz * 0.8, Tz * (1.8 + 3.6 * eout(tau / 0.5)), Tz * (1.5 + 2.8 * eout(tau / 0.5)), 1 - sstep(0.3, 1.4, tau), J.seed, tau, 1 - sstep(0.8, 1.7, tau));
      if (tau > 0.12) { Q.glow(X0, Y0 - Hc + rl * 0.3, Rc * 0.8, COL.gold, 0.6 * fade * (1 - sstep(0.6, 2.2, tau)), 0.4); for (let i = 0; i < 7; i++) { const an = i * TAU / 7 + J.seed, ox = cos(an) * Rc * 0.62, oz = sin(an) * Rc * 0.16; P.bloom(Q, X0 + ox, Y0 - Hc - rl * 0.5 + oz, rl * 1.35, rl * 1.05, 0.3 * (1 - sstep(0.5, 2, tau)), J.seed + i, tau, fade); } P.bloom(Q, X0, Y0 - Hc - rl * 1.1, Rc * 0.6, rl * 1.1, 0.2 * (1 - sstep(0.5, 2, tau)), J.seed + 9, tau, fade); } }
    function air2D(c, J, Tz, hd, bk, on) { c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      if (on) { const ex2 = lerp(J.mx, J.gx, hd), ey2 = lerp(J.my, J.gy, hd); c.globalAlpha = 0.5 * bk; c.strokeStyle = COL.scarlet; c.lineWidth = Tz * 0.9 * (0.2 + 0.8 * bk); c.beginPath(); c.moveTo(J.mx, J.my); c.lineTo(ex2, ey2); c.stroke(); c.globalAlpha = 0.95 * bk; c.strokeStyle = '#FFFFFF'; c.lineWidth = Tz * 0.25 * (0.2 + 0.8 * bk); c.stroke();
        c.strokeStyle = COL.gold; c.lineWidth = 2; for (let i = 0; i < 3; i++) { const f = CFG.rings[i]; c.globalAlpha = 0.8 * bk; c.beginPath(); c.ellipse(lerp(J.mx, J.gx, f), lerp(J.my, J.gy, f), Tz * (0.9 + 0.25 * i), Tz * (0.9 + 0.25 * i) * 0.34, atan2(J.gy - J.my, J.gx - J.mx) + PI / 2, 0, TAU); c.stroke(); } }
      /* no WebGL at all: the three shapes in plain canvas (the column a bright stroke with a white heart, the cap a ring of dark scarlet lobes over an ember-lit underside, a ring of rolling smoke on the ground, the fine scarlet rings) */
      if (J.fired && !(FX && FX.M3.ok())) { const C = cloudAt(J), tau = C.tau, X0 = sx(J.ix), Y0 = sy(J.iy), Hc = C.Hc * 0.93 * Tz, fade = C.fade, Rc = C.Rc * Tz, rl = C.rl * Tz, fb = Tz * (1.6 + 4.4 * eout(tau / 0.45)), fa = 1 - sstep(0.8, 1.7, tau);
        /* laid over, not added: the fire and the smoke hide whoever stands in them, as the volume's do (soft blobs: solid inside, feathered at the rim) */
        c.globalCompositeOperation = 'source-over'; const blob = (x, y, rx, ry, a, c0, c1, c2) => { if (!(a > 0.01)) return; const gr = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${c0},1)`); gr.addColorStop(0.55, `rgba(${c1},1)`); gr.addColorStop(0.8, `rgba(${c2},.85)`); gr.addColorStop(1, `rgba(${c2},0)`); c.save(); c.globalAlpha = min(1, a); c.translate(X0 + x, Y0 + y); c.scale(rx, ry); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); };
        const Rs = (1.2 + 6.4 * eout(tau / 1.9)) * Tz, cool = sstep(0.8, 2.2, tau), ra = 1 - sstep(UT.len - 1.25, UT.len - 0.06, J.t);   /* (gone by the time the cast's own clock ends: nothing draws it after that, and it was cut off at nine tenths) */ blob(0, -Tz * 0.4, Rs, Rs * 0.42 + Tz * 0.7, ra * (1 - sstep(1.5, 2.5, tau)), cool > 0.5 ? '150,30,16' : '255,130,40', '150,22,14', '70,10,12');
        for (let i = 0; i < 10; i++) { const an = i * TAU / 10 + J.seed, ny = sin(an), h = hsh(i, J.seed); blob(cos(an) * Rs * 0.8, ny * Rs * 0.34 - Tz * (0.5 + 0.3 * h), Rs * (0.3 + 0.08 * h), Rs * 0.17 + Tz * 0.55, ra, cool > 0.6 ? '84,34,32' : '190,44,18', cool > 0.6 ? '58,24,26' : '120,18,14', '44,12,16'); }
        blob(0, -fb * 0.5, fb * 1.15, fb * 1.05, fa, '255,255,250', '255,236,180', '255,140,40');
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.8 * fade; c.strokeStyle = COL.gold; c.lineWidth = Tz * 2; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X0, Y0 - Hc); c.stroke(); c.globalAlpha = 0.9 * fade; c.strokeStyle = '#FFFFFF'; c.lineWidth = Tz * 0.7; c.stroke();
        if (tau > 0.12) { c.globalAlpha = 0.55 * fade; c.fillStyle = COL.ember; c.beginPath(); c.ellipse(X0, Y0 - Hc + rl * 0.2, Rc * 0.8, rl * 0.6, 0, 0, TAU); c.fill();
          c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 9; i++) { const an = i * TAU / 9 + J.seed, far = sin(an) < 0; c.globalAlpha = 0.9 * fade; c.fillStyle = far ? '#4A0612' : COL.deep; c.beginPath(); c.ellipse(X0 + cos(an) * Rc * 0.66, Y0 - Hc - rl * 0.5 + sin(an) * Rc * 0.2, rl * 1.05, rl * 0.85, 0, 0, TAU); c.fill(); }
          c.globalAlpha = 0.9 * fade; c.fillStyle = '#5E0A16'; c.beginPath(); c.ellipse(X0, Y0 - Hc - rl * 1.2, Rc * 0.55, rl * 0.9, 0, 0, TAU); c.fill(); c.globalCompositeOperation = 'lighter';
          c.globalAlpha = 0.9 * fade; c.strokeStyle = COL.scarlet; c.lineWidth = 2; c.beginPath(); c.ellipse(X0, Y0 - Hc + rl * 0.5, Rc * 1.3, Rc * 1.3 * CFG.sq, 0, 0, TAU); c.stroke(); for (let i = 0; i < 3; i++) { const q = C2[i], u = cl((tau - q[1]) / 1.25); if (u <= 0) continue; const r2 = (q[2] + q[3] * eout(u)) * Tz; c.globalAlpha = 0.8 * (1 - sstep(0.55, 1, u)) * fade; c.beginPath(); c.ellipse(X0, Y0 - Hc * q[0], r2, r2 * CFG.sq, 0, 0, TAU); c.stroke(); } } }
      c.restore(); }
    /* screen space (under the HUD): the detonation's NEGATIVE, then the light veil of the darkened sky.
       The negative: for CFG.neg s from the detonation the whole game view is its photographic negative (a 'difference' with white), then a very quick
       white-gold veil hands over to the fireball. Timed on the cast's own clock, once a cast; a long frame that jumps the whole window still shows it for
       the one frame drawn next (J.negF, set as the detonation fires). Reduced motion: no inversion and no veil, a soft dim for the same instant. */
    function drawCine(c, W, Hh) { const J = UL; if (!J) return;
      if (J.fired && !J.cancelled) { const dn = J.t - UT.det, N = CFG.neg * sc;
        if (STG) J.negF = 0; /* v722: the film whites out by itself */ else if (dn < N || J.negF) { J.negF = 0; J.negN = (J.negN || 0) + 1; c.save(); if (rmo()) { c.globalAlpha = 0.26; c.fillStyle = '#000000'; } else { c.globalCompositeOperation = 'difference'; c.fillStyle = '#FFFFFF'; } c.fillRect(0, 0, W, Hh); c.restore(); }
        else if (dn < N + 0.09 && !rmo()) { const u = (dn - N) / 0.09; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.34 * (1 - u) * (1 - u); c.fillStyle = '#FFE9C0'; c.fillRect(0, 0, W, Hh); c.restore(); } }
      const dk = STG ? 0 : dark(J) * 0.3; if (dk < 0.01) return; c.save(); const gr = c.createLinearGradient(0, 0, 0, Hh); const rd = J.fired ? 34 : 10; gr.addColorStop(0, `rgba(${rd},2,6,${dk})`); gr.addColorStop(0.55, `rgba(${rd >> 1},2,6,${dk * 0.55})`); gr.addColorStop(1, `rgba(10,2,6,${dk * 0.3})`); c.fillStyle = gr; c.fillRect(0, 0, W, Hh); c.restore(); }
    return { staged: a => !!(STG && STG.a === a), stage: () => STG, stageDraw, covers: () => { try { return STG ? BAHAMUT_JUDGE.covers(STG.X) : 0; } catch (e) { return 0; } }, solo: () => { try { return STG ? BAHAMUT_JUDGE.solo(STG.X) : 0; } catch (e) { return 0; } } /* v677 */, lit: () => { try { return STG ? BAHAMUT_JUDGE.lit(STG.X) : 0; } catch (e) { return 0; } }, start, update, pose, stop, end, warm, holds, drawGround, drawFx, drawCine, eligible: () => (UL ? eligible(UL, []) : []), canon, roomAt, cam: () => null, active: () => !!UL, get state() { return UL; }, get last() { return LAST; }, UT, CFG };
  }
  return { create, CFG };
})();
if (typeof self !== 'undefined') self.BAHA_ULT = BAHA_ULT;
