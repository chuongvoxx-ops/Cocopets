/* ---------- (v613 MI) Heavenly Judgment, Michael's ultimate (20ga creates it: MICH_ULT.create(H2)) ----------
   Fires once, the frame its 30 s of active time run out (the powers in progress cut cleanly, the storm fields converging at once); Michael
   stays (a.judg) until its own dissolve is done, then leaves. 14.8 s in real time, six phases, every element anchored in the world at C (the
   judged point between the pet and the enemies' mass, fixed as it begins), so a moving camera never drags it. Michael's whole body plays it
   through its pose (20ga eases the targets set here into S every frame): never a still model under effects.
     I   The Divine Ascension   0 - 2.6    claws planted, the Thunder Heart pulsing violently, the 36 mane blades opening into a circle, the
                                           horns charged, the serpent rising above the back wrapped in lightning, the eight wings unfolding,
                                           the crown ascending; it crouches and roars (a shockwave across the field: a light stagger), the
                                           wings beat together and it launches into the air; the sky darkens and storm clouds gather
     II  The Storm Unleashed    2.6 - 5.4  the crown rises into the eye of the storm and unfolds into a colossal engine of turning rings,
                                           inscriptions and nodes; golden strikes descend across the field; Michael hangs beneath it, all
                                           eight wings out, the turbines driving, the serpent coiled above it streaming lightning into the crown
     III The Host of Thunder    5.4 - 8.4  another roar; eight streams from the crown to the wings; eight spectral lion-beasts (simplified
                                           dimensional geometry: electrical ellipsoids, one per wing) form round it and charge across the field
                                           in formation, trailing branching lightning, each impact an explosion; the serpent's sweeping stream
     IV  The Judgment Descends  8.4 - 11.0 the beasts dissolve into streams that flow into the crown; the clouds wheel round it; a turbulent
                                           plasma sphere (not a cage: roiling noise, crawling lightning, leaping arcs) gathers above; Michael
                                           rises to it, wings at full span, horns unfolded into their conductor formation, the chest open and
                                           the heart streaming into the crown; the Leo constellation opens beneath the field; the crown aligns
                                           over C; a moment of silence (the sound ducked); it turns, half-folds its wings and dives in a
                                           celestial lion of lightning, the serpent leaving a spiralling trail
     V   Heavenly Judgment      11.0 - 12.2 the strike: a bounded white-gold flash, the colossal pillar, spherical shockwaves, hundreds of arcs
                                           (pooled bolts, each a GPU discharge of up to eight forks), eight directional eruptions, a spectral
                                           lion rising from the impact and a spectral serpent coiling round it, crown rings turning on the
                                           floor, fractures racing out, instanced sparks and fragments, successive thunderclaps, then the
                                           last arena-wide detonation. The main damage lands at the visible impact (Divine Authority consumed:
                                           +4% a stack, at most +24%; zero stacks work the same); the allied empowerment through 20ga's buff
     VI  The King's Departure   12.2 - 14.8 the storm subsides, the crown contracts and returns, the wings fold, the mane rests, the serpent
                                           rises beside the head and the two look at each other, one last roar together, the heart brightens,
                                           the body dissolves into pearl feathers and golden fragments, the serpent into a spiral stream; the
                                           crown lasts a moment, contracts into the Leo constellation and is gone.
   A temporary layer only: no terrain, collision, navigation, enemy AI or controls are touched. With a boss awake the player keeps control
   (no freeze, no invulnerability, a gentler zoom, lighter darkening) and the enemy telegraphs are drawn over its ground layers (20b draws the
   enemy zones after the Anima's ground and air passes). No render target is made: every picture is a quad of the shared painter. */
const MICH_ULT = (() => {
  const { sin, cos, hypot, max, min, pow, floor, atan2, abs } = Math, TAU = Math.PI * 2, PI = Math.PI, cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u;
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - pow(1 - cl(u), 3), ein = u => cl(u) * cl(u) * cl(u);
  const bump = (t, a, b, c, d) => sstep(a, b, t) * (1 - sstep(c, d, t)), ex = (r, dt) => 1 - Math.exp(-r * dt), FSY = 0.55;
  const UT = { roar1: 1.6, beat: 2.1, launch: 2.3, p2: 2.6, p3: 5.4, roar2: 5.5, form: 5.6, run: 6.2, runEnd: 7.9, p4: 8.4, sph: 8.6, rise: 9.0, align: 9.6, hush: 10.15, dive: 10.55, imp: 11.0, claps: [11.0, 11.28, 11.62], last: 11.95, p6: 12.2, look: 12.9, roarF: 13.45, diss: 13.8, cc: 14.3, len: 14.8 };
  /* the numbers (x P x formK): the first roar's wave, the storm strikes, a beast's run and its burst, the serpent's stream, the judgment (+core within
     coreR), the last detonation; R the reach (tiles from C) */
  const CFG = { R: 10, roar: 0.6, strike: 0.5, strikeR: 1.0, beast: 1.1, beastR: 1.1, burst: 1.0, burstR: 1.6, stream: 0.8, main: 15, core: 3.2, coreK: 0.3, last: 4, lastR: 12, formK: [1.2, 1.3, 1.0], zoom: 0.72, zoomBoss: 0.86, buff: 8, crownZ: 10.5, hoverZ: 3.2, riseZ: 5.6 };
  function create(H) {
    const X = H.X, me = H.me, g = H.g, T = H.T, FX = H.FX, P = FX.P, SND = H.SND, COL = H.COL, sx = x => X.sx(x), sy = y => X.sy(y);
    const { gpu, rmo, lowFx, LQ } = H; let UL = null, warmT = 0;
    const WS = [0, 0], W = (x, y, z) => { WS[0] = sx(x); WS[1] = sy(y) - (z || 0) * T(); return WS; };
    const BEASTS = []; for (let i = 0; i < 8; i++) BEASTS.push({ x: 0, y: 0, z: 0, sx: 0, sy: 0, ex: 0, ey: 0, dir: 0, ph: 0, on: 0, id: 0, hit: 0, t0: 0, burst: 0, a: 0 });
    const AW = { x: 0, y: 0, z: 0 }, AW2 = { x: 0, y: 0, z: 0 };
    function start(a) {
      if (!a || UL || a.miuOn) return false; a.miuOn = true; a.judg = true; a.jA = 1; a.hold = true;
      const c = H.crowd(me.x, me.y, 10, 3), cx = c ? lerp(me.x, c.x, 0.6) : lerp(me.x, a.x, 0.5) + (a.mi ? a.mi.face : 1) * 1.5, cy = c ? lerp(me.y, c.y, 0.6) : lerp(me.y, a.y, 0.5);
      const boss = !!(g.boss && !g.boss.dead && g.boss.act !== 'sleep') || X.mons.some(m => m.boss && !m.dead && hypot(m.x - me.x, m.y - me.y) < 16);
      UL = { a, t: 0, k: H.kOf(a), cx, cy, ax0: a.x, ay0: a.y, hx: lerp(a.x, cx, 0.45), hy: lerp(a.y, cy, 0.45) - 0.6, seed: Math.random() * 1000, boss, da: a.mi ? a.mi.da : 0, daUsed: -1, dmg: 0, stT: 0, n: 0, bolts: 0, sw: 0, swId: 0, arcT: 0 };
      UL.dir = a.mi && a.mi.face < 0 ? -1 : 1; UL.beasts = BEASTS; UL.hd = !!(H.stage && H.stage.on(UL));   /* v721 HD: Heavenly Judgment's own stage (31m6) shows it all; every rule below stays */
      if (!boss) { g.cineT = max(g.cineT || 0, UT.p6); me.inv = max(me.inv || 0, UT.p6 + 0.5); }
      SND.turbine(1); SND.choir(147, 2.2); if (X.warmView && !UL.hd) try { X.warmView((boss ? CFG.zoomBoss : CFG.zoom) / max(0.3, g.zoomP || 1), null, null, 2.5); } catch (e) {}
      return true;
    }
    const active = () => !!UL;
    const pw = J => H.P(J.a) * CFG.formK[J.k - 1];
    function hitAll(J, x, y, R, k, core, coreK, o) { let n = 0; const P0 = pw(J); for (const m of H.liv()) { const d = hypot(m.x - x, m.y - y); if (d > R + m.r) continue; const r = H.thunder(J.a, m, P0 * k * (1 - 0.35 * cl(d / R)) * (d < core ? 1 + coreK : 1), o); J.dmg += r || 0; n++; } return n; }
    function update(dt, dtReal) {
      warmT -= dtReal; if (warmT <= 0 && UL && !UL.hd && X.warmView) { warmT = 1; try { X.warmView((UL.boss ? CFG.zoomBoss : CFG.zoom) / max(0.3, g.zoomP || 1), null, null, 2.5); } catch (e) {} }
      if (!UL) return; const J = UL, a = J.a;
      if (me.dead || !H.S.list.includes(a) || !a.mi) { end(false); return; }
      const t0 = J.t; J.t += dtReal; const t = J.t, cross = x => t0 < x && t >= x;
      a.judg = true; a.hold = true; a.jA = 1;
      if (!J.boss) { if (t < UT.p6) { g.cineT = max(0.02, UT.p6 - t); me.inv = max(me.inv || 0, 0.4); } else if (t0 < UT.p6) g.cineT = 0; }
      // the camera: back to take in the storm and the crown, a punch at the impact, home
      const zf = J.boss ? CFG.zoomBoss : CFG.zoom, zp = t < UT.p2 ? lerp(1, lerp(1, zf, 0.4), sstep(0.2, UT.p2, t)) : t < UT.p6 ? lerp(lerp(1, zf, 0.4), zf, sstep(UT.p2, UT.p3, t)) - (rmo() ? 0 : 0.04 * bump(t, UT.imp - 0.05, UT.imp, UT.imp + 0.1, UT.imp + 0.6)) : lerp(zf, 1, sstep(UT.p6 + 0.8, UT.len - 0.2, t));
      if (J.hd && !(H.stage && H.stage.live)) J.hd = false; if (J.hd) H.stage.step(t, dtReal, J); /* v721 HD */ g.zoomP = J.hd ? 1 : zp; g.zoomT = t < UT.len - 0.05 && !J.hd ? 0.25 : 0;
      motion(J, a, dtReal, t, cross);
      // events: the sound, the blows (each at the moment it is seen)
      if (cross(0.15)) { SND.crackle(1.5); SND.turbine(0.8); } if (cross(0.9)) SND.brass(110, 1.4); if (cross(1.3)) SND.chime();
      if (cross(UT.roar1)) { if (J.hd) H.stage.hit('roar'); SND.roar(1.2); SND.cry(); SND.clap(0.9); hitAll(J, a.x, a.y, CFG.R * 0.9, CFG.roar, 0, 0, { kb: 1.5, stun: 0.3 }); FX.ring(a.x, a.y, CFG.R * 0.9, { life: 1.1, sty: 2, k: 1.2 }); FX.ring(a.x, a.y, 4, { life: 0.6, sty: 0, k: 1 }); H.shk(9, 0.4); FX.flash(0.12, '#FFF1C2'); }
      if (cross(UT.beat)) { SND.wings(); FX.ring(a.x, a.y, 2.6, { life: 0.5, sty: 0, k: 0.9 }); FX.feathers(a.x, a.y, 1.5, 10, 1.6, 1); }
      if (cross(UT.launch)) { SND.rush(); FX.fract(a.x, a.y, 2.4, { life: 1.4 }); FX.sparks(a.x, a.y, 0.2, 16, 5, 4); H.shk(6, 0.3); }
      if (cross(UT.p2)) { SND.storm(); SND.choir(165, 2.6); try { if (typeof music !== 'undefined' && music.duck) music.duck(0.7, UT.hush - UT.p2); } catch (e) {} }
      // II: strikes across the field (on real enemies where there are any)
      if (t > UT.p2 + 0.3 && t < UT.p4) { J.stT -= dtReal; if (J.stT <= 0) { J.stT = t < UT.p3 ? 0.3 : 0.45; stormStrike(J); } }
      if (cross(4.2)) SND.brass(131, 1.4);
      if (cross(UT.roar2)) { SND.roar(1.1); SND.clap(0.8); SND.choir(196, 2.4); }
      if (cross(UT.form)) { formBeasts(J); SND.wings(); }
      if (cross(UT.run)) { SND.rush(); SND.clap(0.7); }
      if (t > UT.run && t < UT.p4) beastsStep(J, dtReal, t);
      if (t > 6.4 && t < 7.7) serpentStream(J, t, dtReal);
      if (cross(UT.p4)) { SND.chime(); SND.choir(220, 2.0); for (const b of BEASTS) if (b.on) { FX.sparks(b.x, b.y, 0.6, 6, 3, 3); } }
      if (cross(UT.sph)) { SND.storm(); SND.turbine(1); } if (cross(9.4)) SND.brass(147, 0.8); if (cross(9.8)) SND.brass(196, 0.5);
      // the hush: the world goes quiet for a breath before the strike
      if (cross(UT.hush)) { try { if (X.sfx && X.sfx.duck) X.sfx.duck(0.04, UT.imp - UT.hush + 0.1); if (typeof music !== 'undefined' && music.duck) music.duck(0.08, UT.imp - UT.hush + 0.35); } catch (e) {} }
      if (cross(UT.dive)) { SND.rush(); SND.roar(0.7); }
      if (cross(UT.imp)) { judgment(J); if (J.hd) H.stage.hit('imp'); }
      for (let i = 1; i < UT.claps.length; i++) if (cross(UT.claps[i])) { if (J.hd) H.stage.hit('clap'); SND.clap(1 - i * 0.15); H.shk(10 - i * 2, 0.3); FX.ring(J.cx, J.cy, 4 + i * 2.5, { life: 0.8, sty: 2, k: 1.1 }); }
      if (cross(UT.last)) { if (J.hd) H.stage.hit('last'); hitAll(J, J.cx, J.cy, CFG.lastR, CFG.last, 0, 0, { kb: 6, big: true }); FX.ring(J.cx, J.cy, CFG.lastR, { life: 1.1, sty: 0, k: 1.3 }); FX.ring(J.cx, J.cy, CFG.lastR * 0.8, { life: 1.0, sty: 1, k: 0.9 }); SND.impact(1.2); SND.clap(1); H.shk(12, 0.5); if (!gpu()) X.ring(J.cx, J.cy, 0.5, CFG.lastR, 0.8, COL.gold, 0.35); }
      if (t > UT.imp && t < UT.imp + 0.5) { J.arcT -= dtReal; if (J.arcT <= 0) { J.arcT = 0.03; impactArcs(J, 3); } }
      if (cross(UT.p6)) SND.choir(147, 2.0); if (cross(UT.roarF)) { SND.roar(0.9); SND.cry(); } if (cross(UT.diss)) { SND.chime(); SND.choir(262, 1.4); } if (cross(UT.cc)) SND.chime();
      if (t >= UT.len) end(true);
    }
    function stormStrike(J) { const tg = H.liv().filter(m => hypot(m.x - J.cx, m.y - J.cy) < CFG.R + m.r); let x, y, m = null;
      if (tg.length && Math.random() < 0.8) { m = tg[floor(Math.random() * tg.length)]; x = m.x; y = m.y; } else { const an = Math.random() * TAU, d = CFG.R * Math.sqrt(Math.random()) * 0.9; x = J.cx + cos(an) * d; y = J.cy + sin(an) * d * 0.8; }
      if (J.hd) H.stage.hit('strike', x, y); FX.bolt(J.cx + (Math.random() - 0.5) * 3, J.cy, CFG.crownZ, x, y, 0, { life: 0.42, w: 0.11, br: 7, grow: 0.06 }); FX.flare(x, y, 0.1, 0.3, 1.2, 1.1); FX.fract(x, y, 1.2, { life: 0.8, k: 0.8 }); FX.sparks(x, y, 0.1, 6, 4, 3);
      if (m) { for (const q of tg) if (hypot(q.x - x, q.y - y) < CFG.strikeR + q.r) J.dmg += H.thunder(J.a, q, pw(J) * CFG.strike, { kb: 0.5, stun: 0.15 }) || 0; }
      SND.crackle(1); if (J.n++ % 2 === 0) SND.clap(0.4 + 0.3 * Math.random()); }
    /* III: the eight beasts form round Michael (one by each wing) and charge out across the field, through the enemies */
    function formBeasts(J) { const a = J.a, tg = H.liv().filter(m => hypot(m.x - J.cx, m.y - J.cy) < CFG.R + 2);
      for (let i = 0; i < 8; i++) { const b = BEASTS[i], an = i / 8 * TAU + 0.2, r0 = 1.6; b.on = 1; b.id = (J.seed | 0) * 8 + i + 1; b.hit = 0; b.burst = 0; b.t0 = UT.run + (i % 4) * 0.12 + (i >> 2) * 0.35; b.ph = i * 0.7;
        b.sx = a.x + cos(an) * r0; b.sy = a.y + sin(an) * r0 * 0.8; b.x = b.sx; b.y = b.sy; b.z = max(0.3, (a.mi ? a.mi.z : 0) * 0.6);
        const m = tg.length ? tg[i % tg.length] : null, tx = m ? m.x : J.cx + cos(an) * 6, ty = m ? m.y : J.cy + sin(an) * 4.5, d = hypot(tx - b.sx, ty - b.sy) || 1, L = d + 2.2;
        b.ex = b.sx + (tx - b.sx) / d * L; b.ey = b.sy + (ty - b.sy) / d * L; b.dir = atan2(b.ey - b.sy, b.ex - b.sx); b.a = 0; } }
    function beastsStep(J, dt, t) { const P0 = pw(J);
      for (const b of BEASTS) { if (!b.on) continue; const u = cl((t - b.t0) / 1.25), e = u < 0.5 ? 2 * u * u : 1 - pow(-2 * u + 2, 2) / 2; const px = b.x, py = b.y; b.x = lerp(b.sx, b.ex, e); b.y = lerp(b.sy, b.ey, e); b.z = lerp(b.z, 0, ex(4, dt)); b.ph += dt * (6 + 10 * (1 - abs(0.5 - u) * 2)); b.a = sstep(UT.form, UT.run, t) * (1 - sstep(UT.p4 - 0.1, UT.p4 + 0.4, t));
        if (u > 0 && u < 1) { if ((b.ph * 3 | 0) % 2 === 0 && Math.random() < 0.35) FX.bolt(px, py, 0.6, b.x - cos(b.dir) * 1.4, b.y - sin(b.dir) * 1.1, 0.1, { life: 0.3, w: 0.05, br: 4, ground: true });
          for (const m of H.liv()) { if (m.miUB === b.id) continue; if (hypot(m.x - b.x, m.y - b.y) < CFG.beastR + m.r) { m.miUB = b.id; J.dmg += H.thunder(J.a, m, P0 * CFG.beast, { kb: 2 }) || 0; b.hit++; FX.sparks(m.x, m.y, 0.6, 6, 4, 3); } } }
        if (u >= 1 && !b.burst) { b.burst = 1; if (J.hd) H.stage.hit('burst', b.x, b.y); let n = 0; for (const m of H.liv()) if (hypot(m.x - b.x, m.y - b.y) < CFG.burstR + m.r) { J.dmg += H.thunder(J.a, m, P0 * CFG.burst, { kb: 3 }) || 0; n++; }
          FX.ring(b.x, b.y, CFG.burstR * 1.2, { life: 0.5, sty: 2, k: 1 }); FX.flare(b.x, b.y, 0.4, 0.3, 1.4, 1); FX.fract(b.x, b.y, 1.6, { life: 1 }); FX.sparks(b.x, b.y, 0.3, 10, 5, 4); SND.clap(0.45); if (!gpu()) X.ring(b.x, b.y, 0.3, CFG.burstR, 0.4, COL.gold, 0.3); void n; } } }
    /* III: the serpent's sweeping stream of lightning from its jaws across the field (its own line hits, once a monster a sweep) */
    function serpentStream(J, t, dt) { const a = J.a; if (!H.anW(a, 'serpentMouth', AW)) return; const u = sstep(6.4, 7.7, t), an = atan2(J.cy - a.y, J.cx - a.x) + (u - 0.5) * 2.2, L = 7.5, ex2 = AW.x + cos(an) * L, ey2 = AW.y + sin(an) * L * 0.8;
      J.sx2 = ex2; J.sy2 = ey2; if (!J.swId) J.swId = (J.seed | 0) + 77; const P0 = pw(J);
      for (const m of H.liv()) { if (m.miUS === J.swId) continue; const lx = ex2 - AW.x, ly = ey2 - AW.y, LL = lx * lx + ly * ly || 1, q = cl(((m.x - AW.x) * lx + (m.y - AW.y) * ly) / LL), qx = AW.x + lx * q, qy = AW.y + ly * q; if (q > 0.1 && hypot(m.x - qx, m.y - qy) < 0.8 + m.r) { m.miUS = J.swId; J.dmg += H.thunder(a, m, P0 * CFG.stream, { kb: 1 }) || 0; FX.sparks(m.x, m.y, 0.5, 5, 4, 3); } }
      J.sw -= dt; if (J.sw <= 0) { J.sw = 0.05; FX.bolt(AW.x, AW.y, AW.z, ex2, ey2, 0.1, { life: 0.09, w: 0.09, br: 5, sty: 0 }); FX.sparks(ex2, ey2, 0.1, 2, 3, 2); if (Math.random() < 0.3) SND.crackle(1.2); } }
    /* V: the judgment itself (the main damage at the visible impact, the authority consumed, the allied empowerment) */
    function judgment(J) { const a = J.a, n = H.consume(a), k = 1 + min(H.CFG.da.ultCap, H.CFG.da.ult * n); J.daUsed = n; J.daK = k;
      hitAll(J, J.cx, J.cy, CFG.R, CFG.main * k, CFG.core, CFG.coreK, { kb: 6, big: true, noCrit: true });
      if (!me.dead && hypot(me.x - J.cx, me.y - J.cy) < CFG.R + 4) H.setBuff(a, H.CFG.roar.buff.k[J.k - 1] + 0.04, CFG.buff);
      FX.pillar(J.cx, J.cy, 1.25, { life: 1.1, top: 14, k: 1.2 }); FX.ring(J.cx, J.cy, CFG.R * 0.7, { life: 0.8, sty: 2, k: 1.5 }); FX.ring(J.cx, J.cy, CFG.R, { life: 1.1, sty: 0, k: 1.3 }); FX.ring(J.cx, J.cy, CFG.R * 0.45, { life: 0.6, sty: 1, k: 1.2 });
      FX.fract(J.cx, J.cy, CFG.R * 0.75, { life: 2.6, k: 1.4, grow: 0.6 }); FX.fract(J.cx, J.cy, CFG.R * 0.4, { life: 2.0, k: 1.2, grow: 0.3 }); FX.flare(J.cx, J.cy, 0.8, 0.5, 3.4, 1.2);
      for (let i = 0; i < 8; i++) { const an = i / 8 * TAU + 0.39, x1 = J.cx + cos(an) * 5.5, y1 = J.cy + sin(an) * 5.5 * 0.8; FX.bolt(J.cx, J.cy, 0.3, x1, y1, 0, { life: 0.55, w: 0.14, br: 7, sty: 2, ground: true }); FX.pillar(J.cx + cos(an) * 3.2, J.cy + sin(an) * 3.2 * 0.8, 0.32, { life: 0.6, top: 6, k: 0.9 }); }
      FX.sparks(J.cx, J.cy, 0.4, 60, 8, 6); FX.frags(J.cx, J.cy, 0.3, 26, 2.2, 1.3); impactArcs(J, 8);
      SND.impact(1.4); SND.clap(1); H.sfx('crash'); X.after && X.after(0.25, () => H.sfx('fanfare')); H.shk(26, 0.9); g.hitStop = max(g.hitStop || 0, 0.08); FX.flash(0.22, '#FFF6DA', 0.22); X.light && X.light(J.cx, J.cy, 6, 0.6);
      if (!gpu()) { X.boom && X.boom(J.cx, J.cy, 5, '#FFD447', '#FFFFFF', { n: 40, shake: 0, smoke: 0 }); X.ring(J.cx, J.cy, 0.5, CFG.R, 0.8, '#FFF0B0', 0.4); } }
    /* hundreds of branching arcs: pooled bolts thrown out of the impact (each a GPU discharge with its forks; the pool caps them) */
    function impactArcs(J, n) { n = Math.round(n * LQ()); for (let i = 0; i < n; i++) { const an = Math.random() * TAU, d = 2 + Math.random() * 7, x1 = J.cx + cos(an) * d, y1 = J.cy + sin(an) * d * 0.8, up = Math.random() < 0.4;
      FX.bolt(J.cx + cos(an) * 0.4, J.cy + sin(an) * 0.3, up ? 1.5 + Math.random() * 4 : 0.3, x1, y1, up ? 0.5 + Math.random() * 3 : 0, { life: 0.22 + Math.random() * 0.2, w: 0.05 + Math.random() * 0.05, br: 6 + floor(Math.random() * 3), ground: !up }); J.bolts++; } }
    /* Michael's body through it (targets for 20ga's pose; its position, height and heading) */
    function motion(J, a, dt, t, cross) { const ab = a.mi, T2 = ab.T; if (!(dt > 0)) return;
      const heart = 0.6 + 0.4 * Math.abs(sin(t * 14)), I = t < UT.p2, II = t >= UT.p2 && t < UT.p3, III = t >= UT.p3 && t < UT.p4, IV = t >= UT.p4 && t < UT.imp, V = t >= UT.imp && t < UT.p6, VI = t >= UT.p6;
      T2.mane = VI && t > 13.0 ? 'rest' : (II || III || IV) && !bump(t, UT.roar2 - 0.2, UT.roar2, UT.roar2 + 0.5, UT.roar2 + 0.8) && !(t > UT.hush && t < UT.dive) ? 'run' : 'crown';   /* (v623: in the air the mane streams back in the wind: the crown mode's radial blades only for the roars and the wind-up) */ T2.maneK = VI ? (t > 13.0 ? 0 : 1 - sstep(UT.p6, 13.0, t)) : sstep(0.2, 1.4, t); T2.charge = VI ? 0.6 * (1 - sstep(UT.p6, 13.6, t)) + 0.5 * bump(t, 13.6, 13.9, 14.2, 14.6) : 0.4 + 0.6 * sstep(0, 2, t);
      T2.heart = VI ? 0.6 + 0.4 * sstep(13.4, 14.2, t) : heart; T2.hOpen = bump(t, 9.2, 9.8, 11.4, 12.4); T2.horn = VI ? 1 - sstep(12.6, 13.8, t) : 1; T2.hornU = bump(t, 9.0, 9.9, 12.4, 13.4) + 0.3 * bump(t, UT.p2, 3.2, 8.4, 9.0);
      T2.turbine = VI ? 1 - sstep(12.6, 14, t) : sstep(0, 2.2, t); T2.cSpin = VI ? 1 + 2 * (1 - sstep(UT.p6, 13.4, t)) : 1 + 5 * sstep(0.5, 4, t); T2.cExp = VI ? 1 - sstep(12.4, 13.4, t) : sstep(0.4, 2.4, t);
      T2.cLift = I ? 1.6 * sstep(0.6, 2.4, t) : VI ? 1.6 * (1 - sstep(12.4, 13.2, t)) + 0.2 : 1.6; T2.away = I ? sstep(2.0, 2.6, t) : VI ? 1 - sstep(12.2, 13.0, t) : 1; T2.cSplit = bump(t, 2.0, 2.6, 12.2, 12.9);
      // (v623) the wings: raised and spread (the heraldic span that reads from the game's camera), lifted high for the launch's wind-up and driven
      // down in one power stroke; in the air deep beats with weight (each downstroke heaves the body: the model's clock), a flare at the second
      // roar, the widest span rising to the sphere, held high through the hush (the wind-up), tucked for the dive, flared at the strike, settling in VI
      const pre = bump(t, UT.beat - 0.5, UT.beat - 0.15, UT.beat, UT.beat + 0.05), fl2 = bump(t, UT.roar2 - 0.1, UT.roar2 + 0.1, UT.roar2 + 0.5, UT.roar2 + 0.9), fl5 = bump(t, UT.imp, UT.imp + 0.06, UT.imp + 0.3, UT.p6);
      const wA = I ? 0.6 + 0.26 * pre + 0.08 * sstep(UT.launch, UT.p2, t) : II || III ? 0.68 + 0.04 * sin(t * 0.8) + 0.16 * fl2 : IV ? (t < UT.hush ? 0.7 + 0.14 * sstep(UT.rise, UT.hush, t) : t < UT.dive - 0.08 ? 0.8 : 0.16) : V ? 0.58 + 0.3 * fl5 : 0.6 - 0.1 * sstep(12.4, 13.5, t);
      T2.w0 = wA; T2.w1 = wA * 0.97; T2.w2 = wA * 0.93; T2.w3 = wA * 0.95;
      T2.beat = I ? 0.3 + 0.7 * bump(t, UT.launch - 0.05, UT.launch + 0.05, UT.p2 - 0.1, UT.p2 + 0.3) : II || III ? 0.85 : IV ? (t < UT.hush ? 1 : 0) : V ? 0.1 : 0.3 + 0.3 * bump(t, 12.4, 12.8, 13.2, 13.6);
      T2.kick = I ? bump(t, UT.beat - 0.02, UT.beat + 0.06, UT.launch, UT.launch + 0.3) : IV && t >= UT.dive ? 0.35 : V ? bump(t, UT.imp - 0.02, UT.imp, UT.imp + 0.1, UT.imp + 0.5) : III ? 0.5 * bump(t, UT.run - 0.05, UT.run, UT.run + 0.15, UT.run + 0.5) : 0;
      T2.sweep = IV && t >= UT.dive - 0.08 ? -1 : IV && t >= UT.hush ? 0.3 : II || III ? 0.1 : 0;
      // the serpent: rising, coiled above, streaming into the crown, sweeping, coiling round the streams, the final blast, beside the head, dissolving
      T2.sRise = VI ? 0.8 : 1; T2.sCoil = II ? 0.8 : IV ? 1 : I ? 0.4 : 0.2; T2.sJaw = II ? 0.8 : III && t > 6.3 && t < 7.8 ? 1 : V ? bump(t, UT.imp, UT.imp + 0.05, UT.imp + 0.6, UT.imp + 1) : VI ? bump(t, UT.roarF - 0.1, UT.roarF, UT.roarF + 0.4, UT.roarF + 0.7) : 0.4;
      T2.sStrike = III && t > 6.3 && t < 7.8 ? 0.5 : V ? bump(t, UT.imp, UT.imp + 0.05, UT.imp + 0.4, UT.imp + 0.8) : 0;
      ab.sAim.on = 1; ab.hAim.on = 1;
      if (II || (IV && t < UT.dive)) { ab.sAim.x = J.cx; ab.sAim.y = J.cy; ab.sAim.z = CFG.crownZ; } else if (III) { ab.sAim.x = J.sx2 || J.cx; ab.sAim.y = J.sy2 || J.cy; ab.sAim.z = 0.3; } else if (VI && t > UT.look - 0.3) { ab.sAim.x = a.x + ab.face * 1.2; ab.sAim.y = a.y; ab.sAim.z = sizeOfHead(a); } else { ab.sAim.x = J.cx; ab.sAim.y = J.cy; ab.sAim.z = 0.4; }
      if (VI && t > UT.look) { H.anW(a, 'serpentMouth', AW); ab.hAim.x = AW.x; ab.hAim.y = AW.y; ab.hAim.z = AW.z; } else if (III) { const b = BEASTS[floor(t * 2) % 8]; ab.hAim.x = b.x; ab.hAim.y = b.y; ab.hAim.z = 0.3; } else if (t < UT.dive && (II || IV)) { ab.hAim.x = J.cx; ab.hAim.y = J.cy; ab.hAim.z = CFG.crownZ * 0.8; } else { ab.hAim.x = J.cx; ab.hAim.y = J.cy; ab.hAim.z = 0; }
      // the roars, the jaw; the body's own lean, pitch and crouch
      const r1 = bump(t, UT.roar1 - 0.15, UT.roar1, UT.roar1 + 0.5, UT.roar1 + 0.8), r2 = bump(t, UT.roar2 - 0.1, UT.roar2, UT.roar2 + 0.5, UT.roar2 + 0.8), rf = bump(t, UT.roarF - 0.1, UT.roarF, UT.roarF + 0.45, UT.roarF + 0.75), ri = bump(t, UT.imp, UT.imp + 0.06, UT.imp + 0.4, UT.imp + 0.9);
      const rk = max(r1, r2, rf, ri * 0.8); T2.jaw = 0.15 + 0.85 * rk; T2.roar = rk; T2.flash = bump(t, UT.imp - 0.02, UT.imp, UT.imp + 0.1, UT.imp + 0.5);
      if (I) { T2.plant = 1 - sstep(UT.launch - 0.1, UT.launch + 0.1, t); T2.crouch = 0.6 * sstep(0.3, 1.4, t) - 0.2 * r1 + 0.5 * bump(t, UT.beat, UT.beat + 0.1, UT.launch, UT.launch + 0.15); T2.pitch = -0.2 * r1 + 0.25 * sstep(UT.launch, UT.p2, t); }
      else if (IV && t >= UT.hush) { const wu = sstep(UT.hush, UT.hush + 0.22, t) * (1 - sstep(UT.dive - 0.12, UT.dive, t)), dv = sstep(UT.dive - 0.12, UT.dive + 0.1, t);   // (v623: the wind-up: it rears back, legs gathered, wings high; then it pitches over into the dive)
        T2.pitch = 0.35 * wu - 0.5 * dv; T2.lean = 0.65 * sstep(UT.dive, UT.imp, t); T2.crouch = 0.1 + 0.45 * wu; T2.jaw = max(T2.jaw, 0.25 + 0.4 * wu + 0.4 * dv); T2.slashL = T2.slashR = 0.35 * dv; }
      else if (V) { const k2 = 1 - sstep(UT.imp + 0.1, UT.p6, t), sk = bump(t, UT.imp - 0.04, UT.imp, UT.imp + 0.18, UT.imp + 0.5); T2.crouch = 0.9 * k2 + 0.1; T2.plant = k2 * (1 - sk); T2.pitch = -0.1 * k2; T2.slashL = 0.9 * sk; T2.slashR = 0.75 * sk; }   // (v623: the strike pose: both forepaws driven into C)
      else if (VI) { T2.crouch = 0.1 + 0.2 * bump(t, UT.roarF - 0.2, UT.roarF, UT.roarF + 0.3, UT.roarF + 0.6); T2.pitch = -0.15 * rf; T2.plant = 0.3; }
      else { const vs = ab.face * (ab.vy || 0), vf = ab.face * (ab.vx || 0);   // (v623) in the air: banking into its sweeping turns (the lateral speed), nose a little up while it hangs, leaning into its drift; its own sway on top
        T2.pitch = 0.1 + 0.07 * sin(t * 1.3) - 0.06 * max(-2, min(2, vf)); T2.lean = 0.05 * sin(t * 0.9) + 0.08 * max(-2, min(2, vf)); T2.roll = max(-0.38, min(0.38, -0.3 * vs)) + 0.07 * sin(t * 1.1); if (IV) T2.pitch += 0.12 * sstep(UT.rise, UT.hush, t); }
      // its flight: planted (I), launched to hover beneath the crown (II-III, drifting), rising to the sphere (IV), the dive onto C, standing (VI)
      let tx = a.x, ty = a.y, tz = 0; const hz = CFG.hoverZ;
      if (I) { tx = J.ax0; ty = J.ay0; tz = t < UT.launch ? 0 : hz * eout((t - UT.launch) / 1.3); }
      else if (II || III) { const dr = (t - UT.p2) * 0.62; tx = J.hx + sin(dr) * 1.3; ty = J.hy + sin(dr * 2) * 0.7; tz = hz + 0.25 * sin(t * 1.7); }   // (v623: a slow figure-eight under the crown: it banks through each turn)
      else if (IV) { if (t < UT.hush) { tx = lerp(J.hx, J.cx, sstep(UT.p4, UT.align, t)); ty = lerp(J.hy, J.cy - 1.2, sstep(UT.p4, UT.align, t)); tz = lerp(hz, CFG.riseZ, sstep(UT.rise, UT.hush, t)); }
        else if (t < UT.dive) { tx = J.cx; ty = J.cy - 1.2; tz = CFG.riseZ + 0.15 * sstep(UT.hush, UT.dive, t); }
        else { const u = ein((t - UT.dive) / (UT.imp - UT.dive)); tx = J.cx; ty = lerp(J.cy - 1.2, J.cy, u); tz = (CFG.riseZ + 0.15) * (1 - u); } }
      else { tx = J.cx; ty = J.cy; tz = 0; }
      const kz = IV && t >= UT.dive ? 60 : I && t < UT.launch ? 30 : 5, kxy = IV && t >= UT.dive ? 60 : V || VI ? 30 : 3.5;
      const nx = a.x + (tx - a.x) * ex(kxy, dt), ny = a.y + (ty - a.y) * ex(kxy, dt), nz = ab.z + (tz - ab.z) * ex(kz, dt); ab.vx = (nx - a.x) / dt; ab.vy = (ny - a.y) / dt; ab.vz = (nz - ab.z) / dt; a.x = nx; a.y = ny; ab.z = max(0, nz); ab.sp = Math.hypot(ab.vx, ab.vy); if (ab.body) { ab.body.x = a.x; ab.body.y = a.y; }
      if (cross(UT.launch)) ab.land = 0.6; if (cross(UT.imp)) { ab.land = 1; ab.z = 0; }
      flightFx(J, a, ab, t, dt, cross, (t >= UT.launch && t < UT.dive) && ab.z > 0.4);
      // it faces the field: toward C (turning through the hush), then toward the serpent in its last look
      ab.faceAt = ab.fa || (ab.fa = { x: 0, y: 0 }); if (VI && t > UT.look && t < UT.diss) { ab.fa.x = a.x + ab.face * 3; ab.fa.y = a.y; } else { ab.fa.x = J.cx + (I ? 2 * (J.cx >= a.x ? 1 : -1) : 0); ab.fa.y = J.cy; }
      { const want = Math.abs(J.cx - a.x) > 0.4 ? (J.cx > a.x ? 0 : PI) : ab.hd; let d = ((want - ab.hd) % TAU + TAU * 1.5) % TAU - PI; ab.hd += max(-3 * dt, min(3 * dt, d)); const c2 = cos(ab.hd); if (c2 > 0.2) ab.face = 1; else if (c2 < -0.2) ab.face = -1; }
      // VI: the body dissolves (pearl feathers, golden fragments; the serpent into a spiral stream); the glow fades with it
      const ds = sstep(UT.diss, UT.len - 0.35, t); ab.dissolve = ds; a.alpha = 1 - sstep(0.65, 1, ds);
      if (ds > 0.02 && ds < 0.98) { J.fT = (J.fT || 0) - dt; if (J.fT <= 0) { J.fT = 0.06; FX.feathers(a.x, a.y, 1.2, 3, 1.4, 1); FX.frags(a.x, a.y, 1.0, 2, 1.2, 0.8); if (H.anW(a, 'serpentMouth', AW)) { const sp = t * 5; FX.bead(AW.x, AW.y, AW.z, AW.x + cos(sp) * 0.8, AW.y + sin(sp) * 0.4, AW.z + 1.6, 0.7, 1.2); } } }
      // streams of lightning through I: claws, horns, wings and serpent; the heart to the crown in IV; the crown into the wings in III
      J.lnT = (J.lnT || 0) - dt; if (J.lnT <= 0 && t < UT.imp) { J.lnT = I ? 0.09 : 0.12; const n1 = NM[floor(Math.random() * NM.length)], n2 = NM[floor(Math.random() * NM.length)];
        if (n1 !== n2 && H.anW(a, n1, AW) && H.anW(a, n2, AW2)) FX.bolt(AW.x, AW.y, AW.z, AW2.x, AW2.y, AW2.z, { life: 0.13, w: 0.03, br: 2, sty: 3 });
        if (IV && t > 9.2 && t < UT.hush && H.anW(a, 'heart', AW)) FX.bolt(AW.x, AW.y, AW.z, J.cx, J.cy, CFG.crownZ - 1, { life: 0.14, w: 0.09, br: 4 }); } }
    const sizeOfHead = a => H.sizeT(a) * 0.62;
    /* (v623) the wings in flight: each downstroke (the model's own wingbeat clock) pushes a ring of wind across the floor below, sheds pearl
       feathers and gold sparks from the wing roots and sends a thread of lightning out along a wing; the four great wingtips leave short trails
       of light (sampled every frame into fixed buffers: no allocation); the dive draws a streak from where it began */
    const TR = []; for (let i = 0; i < 4; i++) TR.push({ n: 0, P: new Float32Array(3 * 14) }); const TRN = 14, AW3 = { x: 0, y: 0, z: 0 }, AW4 = { x: 0, y: 0, z: 0 };
    function flightFx(J, a, ab, t, dt, cross, air) {
      const G = typeof MICH_GL !== 'undefined' ? MICH_GL : null; let o = null; try { o = G && G.usable() ? G.out(a.miS) : null; } catch (e) { o = null; }
      J.trK = (J.trK || 0) + ((air ? 1 : 0) - (J.trK || 0)) * ex(air ? 6 : 10, dt);
      // the wingtips' trails (world points: the tip's screen offset from the heart, laid back onto the heart's world point)
      if (o && o.turb && o.heartP && H.anW(a, 'heart', AW3) && J.trK > 0.02) { const Tz = T(); J.trT = (J.trT || 0) - dt; const push = J.trT <= 0; if (push) J.trT = 0.045;
        for (let i = 0; i < 4; i++) { const tb = o.turb[i], tp = tb && tb.tip, R = TR[i]; if (!tp) continue; const wx = AW3.x + (tp.x - o.heartP.x) / Tz, wz = max(0, AW3.z - (tp.y - o.heartP.y) / Tz);
          if (push || !R.n) { R.P.copyWithin(3, 0, 3 * (TRN - 1)); R.n = min(TRN, R.n + 1); } R.P[0] = wx; R.P[1] = AW3.y; R.P[2] = wz; } }
      else if (J.trK <= 0.02) for (const R of TR) R.n = 0;
      // the downstroke: its start read off the model's clock (or every 0.9 s on the stand-in)
      const q = o && o.beatQ != null ? o.beatQ : ((t * 1.1) % 1), q0 = J.bq == null ? q : J.bq; J.bq = q;
      if (air && q0 > 0.7 && q < 0.3) { const lo = lowFx(); FX.ring(a.x, a.y, 1.5 + 0.25 * ab.z, { life: 0.5, sty: 0, k: 0.55 }); if (!lo) FX.feathers(a.x, a.y, ab.z + 0.8, 3, 1.4, 1);
        for (const nm of ['wing0L', 'wing0R']) if (H.anW(a, nm, AW4)) FX.sparks(AW4.x, AW4.y, AW4.z, lo ? 1 : 3, 2.2, 1.2);
        if (o && TR[0].n && H.anW(a, (J.nb = (J.nb || 0) + 1) % 2 ? 'wing0L' : 'wing0R', AW4)) { const R = TR[J.nb % 2 ? 0 : 1]; FX.bolt(AW4.x, AW4.y, AW4.z, R.P[0], R.P[1], R.P[2], { life: 0.16, w: 0.028, br: 2, sty: 3 }); }
        SND.wings(); }
      if (cross(UT.dive) && H.anW(a, 'heart', AW4)) { J.dvx = AW4.x; J.dvy = AW4.y; J.dvz = AW4.z; } }
    function flightDraw(Q, J, a, t, Tz) {
      const k = J.trK || 0; if (k > 0.02) for (const R of TR) { if (R.n < 2) continue; let px = 0, py = 0; for (let j = 0; j < R.n; j++) { const p = W(R.P[j * 3], R.P[j * 3 + 1], R.P[j * 3 + 2]), x = p[0], y = p[1];
          if (j) { const v0 = (j - 1) / (R.n - 1), v1 = j / (R.n - 1); Q.rbeam(px, py, x, y, Tz * 0.11 * (1 - 0.6 * v0), COL.gold, 0.55 * k, 1 - v0, 1 - v1); if (j < 6) Q.rbeam(px, py, x, y, Tz * 0.03, '#FFFFFF', 0.75 * k, 1 - v0, 1 - v1); } px = x; py = y; } }
      // the dive's streak: from where it pitched over to the body, a gold sheath and a white core, gone a moment after the strike
      const ds = bump(t, UT.dive, UT.dive + 0.08, UT.imp + 0.05, UT.imp + 0.3); if (ds > 0.01 && J.dvx != null && H.anW(a, 'heart', AW4)) { const p0 = W(J.dvx, J.dvy, J.dvz), x0 = p0[0], y0 = p0[1], p1 = W(AW4.x, AW4.y, AW4.z);
        Q.rbeam(x0, y0, p1[0], p1[1], Tz * 0.42, COL.gold, 0.4 * ds, 0.2, 1); Q.rbeam(x0, y0, p1[0], p1[1], Tz * 0.12, '#FFFFFF', 0.75 * ds, 0.1, 1); } }
    const NM = ['clawFL', 'clawFR', 'hornTipL', 'hornTipR', 'wing0L', 'wing1R', 'wing2L', 'wing3R', 'serpentMouth', 'maneTop'];
    function end(clean) { const J = UL; if (!J) return; if (H.stage) H.stage.off(clean); /* v721 HD */ const a = J.a; UL = null; a.judg = false; a.hold = false; a.jA = 1; a.miuOn = false; g.zoomT = 0; if (!J.boss && g.cineT > 0) g.cineT = 0; for (const b of BEASTS) b.on = 0; void clean; }
    function stop() { if (UL) end(false); }
    function warm() { try { if (typeof MICH_GL !== 'undefined' && MICH_GL.warm && !MICH_GL.hd /* v721 HD */) MICH_GL.warm(); } catch (e) {} try { const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; if (F) F.usable(); } catch (e) {} }
    const CAM = { x: 0, y: 0, k: 0 };
    function cam() { const J = UL; if (!J) return null; const k = (J.boss ? 0.4 : 0.85) * bump(J.t, 0.2, 1.8, UT.p6 + 0.8, UT.len - 0.3); if (k < 0.01) return null; CAM.x = J.cx; CAM.y = J.cy - 1.6 * sstep(0.4, UT.p2, J.t) * (1 - sstep(UT.imp, UT.p6 + 0.5, J.t)); CAM.k = k; return CAM; }

    /* ================= drawing (world-anchored at C) ================= */
    const darkOf = (J, t) => (J.boss ? 0.45 : 1) * sstep(0.4, UT.p2 + 0.4, t) * (1 - sstep(UT.p6 + 0.2, UT.len - 0.5, t));
    /* the floor: the storm's shadow (laid over, under the enemies and their telegraphs), the Leo constellation, the judged point's field, the crown rings on the floor */
    function drawGround(c, Q) { const J = UL; if (!J) return; const t = J.t, Tz = T(), X0 = sx(J.cx), Y0 = sy(J.cy), dk = darkOf(J, t);
      if (!Q) { c.save(); c.fillStyle = `rgba(16,12,6,${0.35 * dk})`; c.fillRect(-1e4, -1e4, 2e4, 2e4); c.restore(); return; }
      if (dk > 0.01) { const Wd = X.W ? X.W() : 800, Hd = X.H ? X.H() : 800, fl2 = 0.3 + 0.9 * flashOf(t) + 0.6 * bump(t, UT.imp - 0.02, UT.imp, UT.imp + 0.1, UT.imp + 0.5);
        // (the storm's shadow over the whole floor, then the cloud bank wheeling round the crown's eye over the upper field; both under the entities and the enemy telegraphs)
        P.clouds(Q, X0, Y0, Tz * 30, Tz * 30, 0.3 * dk, fl2 * 0.5, t * 0.12, J.seed % 50);
        const [cx0, cy0] = W(J.cx, J.cy, CFG.crownZ); P.clouds(Q, cx0, cy0 + Tz * 1.5, Tz * 16, Tz * 7.5, 0.72 * dk, fl2, t * 0.25 + (t > UT.p4 ? (t - UT.p4) * 0.6 : 0), (J.seed + 7) % 50); void Wd; void Hd; }
      const leo = sstep(9.3, 10.0, t) * (1 - sstep(UT.imp + 0.6, UT.p6 + 0.6, t)); if (leo > 0.01) leoGround(Q, X0, Y0, Tz * 6.5, leo, t);
      const fld = bump(t, UT.p4, 9.5, UT.imp + 0.3, UT.p6); if (fld > 0.01) P.field(Q, X0, Y0, Tz * 4.2, 0.6 * fld, 11, sstep(UT.p4, UT.imp, t));
      const cr = bump(t, UT.imp, UT.imp + 0.15, UT.p6, UT.p6 + 0.6); if (cr > 0.01) for (let i = 0; i < 3; i++) P.cring(Q, X0, Y0, Tz * (2.2 + i * 1.6) * eout((t - UT.imp) / 0.8), 0.55, t * (1 + 0.5 * i) * (i % 2 ? -1 : 1), 1, 8 + 4 * i, 0.85 * cr, 0.6 - 0.15 * i);
      if (t > UT.imp && t < UT.p6 + 1) Q.glow(X0, Y0, Tz * 5 * (1 + (t - UT.imp)), COL.gold, 0.35 * (1 - sstep(UT.imp, UT.p6 + 1, t)), FSY);
      { const a = J.a, k = J.trK || 0, z = a.mi ? a.mi.z : 0; if (k > 0.02) { const gx = sx(a.x), gy = sy(a.y); Q.glow(gx, gy, Tz * (1.4 + 0.3 * z), COL.gold, 0.26 * k, FSY); Q.glow(gx, gy, Tz * 0.7, COL.pale, 0.18 * k, FSY); } } }   // (v623: its own light on the floor beneath it while it flies)
    const flashOf = t => { const ph = (t * 1.9) % 1; return t > UT.p2 && t < UT.p6 ? bump(ph, 0, 0.04, 0.08, 0.22) * (t > UT.hush && t < UT.imp ? 0 : 1) : 0; };
    function leoGround(Q, X0, Y0, Rp, k, t) { const CS = typeof CONSTELLATION !== 'undefined' && CONSTELLATION.leo; if (!CS) return; const Tz = T(), draw = sstep(9.3, 10.0, t);
      for (let i = 0; i < CS.e.length; i++) { const u = cl(draw * CS.e.length - i); if (u <= 0) continue; const e = CS.e[i], p0 = CS.p[e[0]], p1 = CS.p[e[1]], ax = X0 + (p0[0] - 0.5) * Rp * 1.8, ay = Y0 + (p0[1] - 0.45) * Rp * 1.8 * FSY, bx = X0 + (p1[0] - 0.5) * Rp * 1.8, by = Y0 + (p1[1] - 0.45) * Rp * 1.8 * FSY;
        Q.rbeam(ax, ay, lerp(ax, bx, u), lerp(ay, by, u), Tz * 0.12, COL.gold, 0.7 * k, 1, 1); Q.rbeam(ax, ay, lerp(ax, bx, u), lerp(ay, by, u), Tz * 0.035, '#FFFFFF', 0.9 * k, 1, 1); }
      for (let i = 0; i < CS.p.length; i++) { const p = CS.p[i], px = X0 + (p[0] - 0.5) * Rp * 1.8, py = Y0 + (p[1] - 0.45) * Rp * 1.8 * FSY, s = Tz * (0.45 + 0.1 * sin(t * 7 + i)); Q.glow(px, py, s * 1.5, COL.gold, 0.6 * k); Q.star(px, py, s * 1.8, 0.9 * k, '#FFF6D8'); } }
    /* the air: the crown engine, its streams, the beasts, the sphere, the dive's lion, the pillar, the spectral lion and serpent, the shafts, the departure's crown */
    function drawFx(c, Q) { const J = UL; if (!J) return; if (!Q) { air2D(c, J); return; }
      try { flightDraw(Q, J, J.a, J.t, T()); } catch (e) {}
      const t = J.t, Tz = T(), a = J.a, X0 = sx(J.cx), Y0 = sy(J.cy), cz = CFG.crownZ, lo = lowFx(), [CX, CY] = W(J.cx, J.cy, cz), cyc = CY;
      // the colossal crown engine: concentric rings, nodes, the golden nucleus; it unfolds in II, compresses in IV, returns in VI
      const eng = sstep(2.2, 3.6, t) * (1 - sstep(UT.p6, 13.0, t)), comp = sstep(UT.sph, UT.hush, t) * (1 - sstep(UT.imp, UT.imp + 0.3, t));
      if (eng > 0.01) { const nR = J.k >= 3 ? 5 : J.k >= 2 ? 4 : 3; for (let i = 0; i < nR; i++) { const R = Tz * (1.1 + i * 1.05) * eout(eng) * (1 - 0.35 * comp) * (1 + 0.04 * sin(t * 2 + i)), tilt = 0.2 + 0.09 * i + 0.05 * sin(t * 0.7 + i);
          P.cring(Q, CX, cyc + Tz * (0.15 * i - 0.2) + Tz * 0.25 * sin(t * 0.9 + i * 1.3), R, tilt, t * (0.6 + 0.25 * i) * (i % 2 ? -1 : 1) * (1 + 1.5 * comp), 0.5 + 0.5 * eng, 6 + 3 * i, eng, 0.28 - 0.03 * i); }
        Q.glow(CX, cyc, Tz * 2.2 * eng, COL.gold, 0.45 * eng); Q.star(CX, cyc, Tz * 3 * eng * (1 + comp), 0.75 * eng, '#FFF6D8');
        if (!lo && eng > 0.5 && t < UT.imp) for (let i = 0; i < 2; i++) { const an = t * 1.3 + i * PI, R = Tz * 3.2 * eng; P.bolt(Q, CX + cos(an) * R, cyc + sin(an) * R * 0.3, CX + cos(an + 2) * R * 0.8, cyc + sin(an + 2) * R * 0.24, Tz * 0.04, 0.7 * eng, floor(t * 14) * 11 + i * 5, 3, 1); } }
      // III: eight streams from the crown to the wings
      const st3 = bump(t, UT.roar2, UT.roar2 + 0.3, UT.run, UT.run + 0.3); if (st3 > 0.01) for (let i = 0; i < 8; i++) { const nm = 'wing' + (i >> 1) + (i % 2 ? 'R' : 'L'); if (!H.anW(a, nm, AW)) continue; const pw2 = W(AW.x, AW.y, AW.z), wx = pw2[0], wy = pw2[1]; P.bolt(Q, CX, cyc, wx, wy, Tz * 0.05, 0.8 * st3, floor(t * 18) * 7 + i * 13, 3, 0); Q.glow(wx, wy, Tz * 0.5, COL.gold, 0.6 * st3); }
      // the beasts (one per wing): electrical ellipsoids in a running lion's shape; IV they dissolve into streams to the crown
      if (!specBeasts(c, Q, J, t, Tz, a)) for (const b of BEASTS) { if (!b.on || !(b.a > 0.01)) continue; const [bx, by] = W(b.x, b.y, b.z); beast(Q, bx, by, Tz * 1.05, b.dir, b.ph, b.a, b.id); }
      const dsl = bump(t, UT.p4 - 0.1, UT.p4 + 0.1, 9.0, 9.4); if (dsl > 0.01) for (const b of BEASTS) { if (!b.on) continue; const [bx, by] = W(b.x, b.y, 0.6); P.bolt(Q, bx, by, CX, cyc, Tz * 0.05, 0.75 * dsl, floor(t * 16) * 5 + b.id, 3, 1); }
      // II: the serpent's stream up into the crown; III: its sweeping stream (the bolts are pooled; a glow at its mouth)
      if (H.anW(a, 'serpentMouth', AW)) { const pm = W(AW.x, AW.y, AW.z), mx = pm[0], my = pm[1]; const s2 = bump(t, UT.p2 + 0.2, UT.p2 + 0.6, UT.p3 - 0.3, UT.p3); if (s2 > 0.01) { P.bolt(Q, mx, my, CX, cyc, Tz * 0.07, 0.85 * s2, floor(t * 20) * 3, 4, 0); Q.glow(mx, my, Tz * 0.5, COL.gold, 0.6 * s2); }
        const s3 = bump(t, 6.3, 6.45, 7.65, 7.8); if (s3 > 0.01) Q.glow(mx, my, Tz * 0.7, '#FFFFFF', 0.6 * s3); }
      // IV: the plasma sphere (turbulent, crawling lightning, leaping arcs), fed by the heart's stream and the beasts' streams
      const sph = sstep(UT.sph, 10.0, t) * (1 - sstep(UT.imp - 0.05, UT.imp + 0.05, t)); if (sph > 0.01) { const r = Tz * (0.5 + 1.4 * sph) * (1 - 0.35 * sstep(UT.hush, UT.dive, t)); P.plasma(Q, CX, cyc + Tz * 0.6, r, sph, J.seed % 40, sstep(UT.hush, UT.dive, t)); Q.glow(CX, cyc + Tz * 0.6, r * 2.2, COL.gold, 0.35 * sph); }
      // IV: the light shafts down from the engine as it compresses
      if (!lo && comp > 0.05 && t < UT.imp) Q.shafts(CX, cyc, X0, Y0, Tz * 4.5 * comp, COL.pale, 0.35 * comp, J.seed % 30);
      // the dive: a celestial lion of lightning round Michael, the serpent's spiral trail behind it
      const dv = bump(t, UT.dive - 0.05, UT.dive + 0.08, UT.imp - 0.02, UT.imp + 0.05); if (dv > 0.01) { const [mx, my] = W(a.x, a.y, a.mi.z + H.sizeT(a) * 0.35); beast(Q, mx, my, Tz * H.sizeT(a) * 0.95, a.mi.face > 0 ? 0.6 : PI - 0.6, t * 8, dv * 0.9, 99, 1.3);
        for (let i = 0; i < 10; i++) { const v = i / 9, an = v * 9 + t * 12, r = Tz * 0.7 * (1 - v * 0.5); Q.glow(mx + cos(an) * r - v * Tz * 0.6 * a.mi.face, my - v * Tz * 3 + sin(an) * r * 0.4, Tz * 0.22 * (1 - v * 0.6), COL.gold, 0.7 * dv * (1 - v)); } }
      // V: the multi-layer impact (the pooled pillar, shockwaves, bolts and sparks draw themselves); here the bounded core flash, the spectral lion
      // rising out of the impact and the spectral serpent coiling round it
      const ik = bump(t, UT.imp - 0.02, UT.imp, UT.imp + 0.08, UT.imp + 0.45); if (ik > 0.01) { Q.glow(X0, Y0 - Tz * 1.2, Tz * 3 * ik, '#FFFFFF', 0.4 * ik); Q.star(X0, Y0 - Tz * 1.4, Tz * 6 * ik, 0.6 * ik, '#FFF6D8'); }   // (a bounded core: the pillar and the waves carry the strike, never a white-out)
      const sl = bump(t, UT.imp + 0.05, UT.imp + 0.4, UT.p6 - 0.1, UT.p6 + 0.5); if (sl > 0.01) { const rise = eout((t - UT.imp) / 1.0); if (!specLion(c, Q, J, t, Tz, X0, Y0 - Tz * (0.6 + 3.2 * rise), 0.75 * sl, a)) beast(Q, X0, Y0 - Tz * (1.5 + 3.5 * rise), Tz * 3.4, -PI / 2 + 0.25, t * 2, 0.65 * sl, 123, 1.2);
        for (let i = 0; i < 16; i++) { const v = i / 15, an = v * TAU * 2.2 + t * 3, r = Tz * (2.6 - 0.9 * v); P.spec(Q, X0 + cos(an) * r, Y0 - Tz * (0.3 + 6 * v * rise) + sin(an) * r * 0.35, Tz * (0.55 - 0.25 * v), 0, 0, Tz * (0.4 - 0.18 * v), 0.6 * sl * (1 - 0.4 * v), i * 3 + 7, 0.3); } }
      // the departure: the crown lasts a moment over the dissolving body, contracts into the Leo constellation and is gone
      const dc = bump(t, UT.diss + 0.2, UT.diss + 0.4, UT.len - 0.3, UT.len); if (dc > 0.01 && H.anW(a, 'crown', AW)) { const [kx, ky] = W(AW.x, AW.y, AW.z), cc = sstep(UT.cc, UT.len - 0.2, t); P.cring(Q, kx, ky, Tz * 0.7 * (1 - 0.7 * cc), 0.35, t * 2, 1, 8, dc * (1 - cc), 0.6); Q.glow(kx, ky, Tz * 0.9, COL.gold, 0.5 * dc);
        const CS = typeof CONSTELLATION !== 'undefined' && CONSTELLATION.leo; if (CS && cc > 0.01) for (let i = 0; i < CS.p.length; i++) { const p = CS.p[i], px = kx + (p[0] - 0.5) * Tz * 2.6 * cc, py = ky + (p[1] - 0.45) * Tz * 2.0 * cc; Q.star(px, py, Tz * 0.4, 0.9 * dc, '#FFF6D8'); Q.glow(px, py, Tz * 0.25, COL.gold, 0.6 * dc); } } }
    /* (v614) the spectral celestial lions on the real model (MICH_GL.drawSpectrals: one GL pass for all of them, additive): each beast its own
       pose (its springs live on its S), running along its line (face / yaw from its heading, a sprint gait, the stride's phase), roaring as it
       bursts; Phase V's lion rising out of the impact, roaring at the sky. False when the GPU model cannot draw (the 2D lightning shapes then) */
    const SPL = [], SPE = []; for (let i = 0; i < 9; i++) SPE.push({ X: 0, Y: 0, size: 0, S: null, alpha: 1 });
    const GLm = () => (typeof MICH_GL !== 'undefined' && MICH_GL.drawSpectrals && MICH_GL.usable && MICH_GL.usable() ? MICH_GL : null);
    function spPose(E, form) { if (!E.S) E.S = typeof MICH_MOVES !== 'undefined' ? MICH_MOVES.newPose() : MICH_GL.idle(form, 0); E.S.form = form; return E.S; }
    function spDraw(c, Q, L) { const G = GLm(); if (!G || !L.length) return false; try { const F = Q && self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; if (F) F.flush(c); return !!G.drawSpectrals(c, L); } catch (e) { return false; } }   // (the painter's batch so far laid first: the order holds)
    function specBeasts(c, Q, J, t, Tz, a) { if (!GLm()) return false; SPL.length = 0; const form = max(0, min(2, (J.k || 1) - 1)), sz = Tz * H.sizeT(a) * 0.6;
      for (let i = 0; i < 8; i++) { const b = BEASTS[i]; if (!b.on || !(b.a > 0.01)) continue; const E = SPE[i], S = spPose(E, form), u = cl((t - b.t0) / 1.25), run = u > 0 && u < 1, [bx, by] = W(b.x, b.y, 0), cd = cos(b.dir), sd = sin(b.dir);
        S.t = t; S.dt = 1 / 60; S.face = cd >= 0 ? 1 : -1; S.yaw = max(-1, min(1, sd * 0.85 + 0.15)); S.speed = run ? 7 : 1.5; S.gait = run ? 3 : 1; S.ph = b.ph / TAU; S.z = b.z; S.vz = 0; S.tile = Tz;
        S.roar = run ? 0.25 + 0.25 * sin(t * 9 + i) : bump(t, b.t0 + 1.2, b.t0 + 1.3, b.t0 + 1.7, b.t0 + 2.0); S.jaw = S.roar; S.mane = run ? 'run' : 'roar'; S.maneK = 1; S.lean = run ? 0.25 : 0; S.crouch = run ? 0.2 : 0; S.charge = 1;
        E.X = bx; E.Y = by; E.size = sz; E.S = S; E.alpha = b.a; SPL.push(E); }
      return spDraw(c, Q, SPL); }
    function specLion(c, Q, J, t, Tz, X1, Y1, al, a) { if (!GLm()) return false; const E = SPE[8], S = spPose(E, max(0, min(2, (J.k || 1) - 1))), rs = bump(t, UT.imp + 0.1, UT.imp + 0.3, UT.p6 - 0.3, UT.p6 + 0.3);
      S.t = t; S.dt = 1 / 60; S.face = 1; S.yaw = 0.75; S.speed = 0; S.gait = 0; S.z = 0; S.tile = Tz; S.roar = rs; S.jaw = rs; S.mane = 'roar'; S.maneK = 1; S.pitch = 0.35 * rs; S.lean = -0.15; S.crouch = 0; S.charge = 1; S.headAim = null;
      E.X = X1; E.Y = Y1; E.size = Tz * H.sizeT(a) * 1.7; E.alpha = al; SPL.length = 0; SPL.push(E); return spDraw(c, Q, SPL); }
    /* a spectral lion of lightning: torso, chest and mane, head, four legs in a running stride, a tail; s px its scale, dir its heading on the floor */
    function beast(Q, x, y, s, dir, ph, a, seed, hot) { const fx = cos(dir) >= 0 ? 1 : -1, dy = sin(dir) * 0.3, h = hot || 0.4;
      P.spec(Q, x, y - s * 0.55, s * 0.5 * fx, s * dy * 0.5, 0, s * 0.26, 0.85 * a, seed, h);
      P.spec(Q, x + s * 0.34 * fx, y - s * 0.66 + s * dy * 0.34, s * 0.3, 0, 0, s * 0.32, 0.9 * a, seed + 1, h + 0.3);
      P.spec(Q, x + s * 0.62 * fx, y - s * 0.82 + s * dy * 0.6, s * 0.18, 0, 0, s * 0.16, a, seed + 2, h + 0.4);
      for (let i = 0; i < 4; i++) { const front = i < 2, sw = sin(ph + (i % 2 ? PI : 0) + (front ? 0 : PI * 0.5)) * 0.55, lx = x + (front ? 0.3 : -0.32) * s * fx + (i % 2 ? 0.05 : -0.05) * s, ly = y - s * 0.4, fx2 = lx + sin(sw) * s * 0.3 * fx, fy2 = y - s * 0.02 * (1 + Math.max(0, cos(ph + i)));
        const mx = (lx + fx2) / 2, my = (ly + fy2) / 2, lx2 = fx2 - lx, ly2 = fy2 - ly, L = Math.hypot(lx2, ly2) || 1; P.spec(Q, mx, my, lx2 / 2, ly2 / 2, -ly2 / L * s * 0.07, lx2 / L * s * 0.07, 0.75 * a, seed + 3 + i, h); }
      P.spec(Q, x - s * 0.62 * fx, y - s * 0.75 + sin(ph * 0.5) * s * 0.08, s * 0.22 * fx, -s * 0.1, s * 0.03, s * 0.05, 0.6 * a, seed + 8, h);
      Q.glow(x + s * 0.34 * fx, y - s * 0.66, s * 0.5, '#FFD447', 0.3 * a); }
    function air2D(c, J) { const t = J.t, Tz = T(), X0 = sx(J.cx), Y0 = sy(J.cy) - CFG.crownZ * Tz, eng = sstep(2.2, 3.6, t) * (1 - sstep(UT.p6, 13.0, t)); c.save(); c.globalCompositeOperation = 'lighter';
      if (eng > 0.01) for (let i = 0; i < 4; i++) { c.globalAlpha = 0.7 * eng; c.strokeStyle = '#FFD447'; c.lineWidth = max(1.5, Tz * 0.12); c.beginPath(); c.ellipse(X0, Y0, Tz * (1.4 + i), Tz * (1.4 + i) * 0.28, 0, 0, TAU); c.stroke(); }
      for (const b of BEASTS) if (b.on && b.a > 0.01) { c.globalAlpha = 0.8 * b.a; blitSized(c, glowSprite('#FFD447'), sx(b.x) - Tz, sy(b.y) - Tz * 1.6, Tz * 2, Tz * 2); }
      const sph = sstep(UT.sph, 10.0, t) * (1 - sstep(UT.imp - 0.05, UT.imp + 0.05, t)); if (sph > 0.01) { const r = Tz * (0.5 + 1.4 * sph); c.globalAlpha = sph; blitSized(c, glowSprite('#FFFFFF'), X0 - r, Y0 + Tz * 0.6 - r, r * 2, r * 2); blitSized(c, glowSprite('#FFD447'), X0 - r * 2, Y0 + Tz * 0.6 - r * 2, r * 4, r * 4); }
      c.restore(); }
    /* screen space: the storm overhead (the upper sky only: the floor and its telegraphs stay readable below), a gentle darkening, the hush */
    function drawCine(c, Wd, Hd) { const J = UL; if (!J) return; const t = J.t, dk = darkOf(J, t); if (dk < 0.01) return;
      // (the clouds themselves lie in the ground pass, under the entities; here only a gentle darkening at the top of the view)
      c.save(); const gr = c.createLinearGradient(0, 0, 0, Hd * 0.45); gr.addColorStop(0, `rgba(10,8,3,${(gpu() ? 0.2 : 0.6) * dk})`); gr.addColorStop(1, 'rgba(10,8,3,0)'); c.fillStyle = gr; c.fillRect(0, 0, Wd, Hd * 0.45); c.restore();
      const hu = bump(t, UT.hush, UT.hush + 0.1, UT.dive, UT.dive + 0.2); if (hu > 0.01 && !J.boss) { c.save(); c.fillStyle = `rgba(6,4,2,${0.22 * hu})`; c.fillRect(0, 0, Wd, Hd); c.restore(); } }
    return { start, active, update, stop, warm, cam, drawGround, drawFx, drawCine, UT, CFG, get J() { return UL; } };
  }
  return { create, UT, CFG };
})();
if (typeof self !== 'undefined') self.MICH_ULT = MICH_ULT;
