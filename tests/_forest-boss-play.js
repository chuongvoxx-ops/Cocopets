// (AF-boss) Ancient Forest: the mini-bosses on the real stage. usage: /home/claude/work/slot.sh node tests/_forest-boss-play.js
//   env: HTML (the test build), SHOTDIR (captures; default ../shots), PART=moves,dps,solo,hunt (default all), LVL (the pet's level, 12)
// One page session (a forest stage takes minutes to start here). The page's own loop only draws: the game is moved by the
// test, one sixtieth of a second a step, and the forest's clock runs on the same steps, so every second below is exact.
//   moves  each move of each boss with a body, cast on the 01 arena: wind-up, active window and recovery measured in game time;
//          the pet stood inside the drawn telegraph is struck and outside it is not (the game's own hurtPet); the stated
//          counter's place is safe; a pet 10 m above the cast's floor is not struck; a hop clears a low volume
//   dps    what a pet of this level does to a body that stands still (normals, its Strongs and Ult as they come ready):
//          the health of stats(L + 2) divided by it is the uninterrupted hunt the calibration aims at
//   solo   each boss fought to its death by a scripted pet with its own health and attacks that leaves every telegraph on foot (or by
//          the Dodge) and closes in between: the 60-100 s hunt, measured
//   hunt   the brief's reproducible hunt in play on the slice 01-05-04, with the real director
const fs = require('fs'), path = require('path'), os = require('os');
const html = path.resolve(process.env.HTML || path.resolve(__dirname, '..', 'test.html')), src = fs.readFileSync(html, 'utf8'), at = src.lastIndexOf('window.__pp = {');
const tmp = path.join(os.tmpdir(), 'af-boss-' + process.pid + '.html'); fs.writeFileSync(tmp, src.slice(0, at) + 'window.__AF = typeof AF !== "undefined" ? AF : null; window.__AFB = typeof AF_BOSS !== "undefined" ? AF_BOSS : null;\n' + src.slice(at));
process.env.HTML = tmp;
const { open, AF } = require('./_forest-world-lib');
const PART = (process.env.PART || 'moves,dps,solo,hunt').split(','), LVL = +(process.env.LVL || 12), SHOTDIR = process.env.SHOTDIR || path.resolve(__dirname, '../shots');
let fails = 0, n = 0; const ok = (c, s) => { n++; console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) fails++; return !!c; };
(async () => {
  const T = await open({ lvl: LVL, god: false }), page = T.page; fs.mkdirSync(SHOTDIR, { recursive: true });
  const shot = async name => { await T.frames(3); await page.screenshot({ path: path.join(SHOTDIR, `boss-${name}.png`) }); };
  const M1 = AF.pad(1, 'M');
  const t0 = Date.now();
  await T.enter({ x: M1.x - 4, y: M1.y + 4 });      // the forest's own door (AF.game.start), then set down in the arena of 01
  console.log(`  stage ready in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  /* the test's hands: the page's loop paused (it still draws), the forest clock on the steps */
  await page.evaluate(() => { const P = window.__pp, A = window.__AF, G = P.arc.game, D = G._dbg, K = window.__K = { now: 1000, G, D, me: D.me, g: D.g, made: D.RIFT.made };
    P.arc.paused = true; if (A.clock.src) A.clock.src({ wall: () => 1.7e12 + K.now, perf: () => K.now });
    K.W = K.made.world; K.B = K.made.bosses; K.H = K.made.hunt; K.BX = window.__AFB;
    K.step = (nn, each) => { for (let i = 0; i < nn; i++) { K.now += 1000 / 60; if (each) each(i); G.update(1 / 60); } };
    K.put = (x, y) => { const me = K.me; K.W.place(me, x, y); me.vx = me.vy = 0; me.inv = 0; me.dodge = null; me.push = null; D.cam.x = x; D.cam.y = y; };
    K.heal = () => { K.me.hp = D.ST.hp; K.me.inv = 0; };
    K.ev = []; for (const nm of ['af:hunt:flee', 'af:hunt:threshold', 'af:hunt:clash:start', 'af:hunt:clash:cast', 'af:hunt:clash:exchange', 'af:hunt:clash:score', 'af:hunt:clash:end', 'af:hunt:yield', 'af:hunt:cross', 'af:hunt:enter', 'af:hunt:dead', 'af:boss:cast', 'af:boss:hit', 'af:boss:dead', 'af:hunt:arrive']) A.on(nm, p => K.ev.push([nm, JSON.parse(JSON.stringify(p)), K.g.t]));
  });
  let r = await page.evaluate(() => { const K = window.__K; return { mods: Object.keys(K.made), boss: !!K.B, hunt: !!K.H, defs: Object.keys(K.BX.DEFS), L: K.D.F.forest.L, lvl: K.B.level(), at: K.W.where(K.me.x, K.me.y), ref: K.BX.ref(K.D.ST.L), base: K.D.ST.base, stage: K.D.ST.stage, took: window.__AF.game.live().took }; });
  ok(r.boss && r.hunt && r.defs.includes('thornwake') && r.defs.includes('nacrecoil'), `the stage holds the modules ${r.mods.join(', ')}; bosses with a body: ${r.defs.join(', ')}`);
  ok(r.took.boss === 'bosses' && r.took.drawBoss === 'bosses' && r.at.d === 1, `the engine's boss, drawBoss and onKill hooks are the bosses' (${r.took.onKill}); the pet stands in 01 ${r.at.pad || ''}`);
  ok(r.lvl === Math.min(200, r.L + 2) && r.ref.hp === r.base.hp - 25 * (r.stage - 1) && Math.abs(r.ref.atk - 8 - 1.6 * LVL) < 1e-9, `party level ${r.L}: boss level ${r.lvl}; the reference pet is the game's own level table (petCombat's base at level ${LVL}: ${r.base.hp} HP)`);
  /* the director's own three kept out of the way while the moves are measured */
  await page.evaluate(() => { const K = window.__K; K.H.force({ seed: 3, place: [{ sp: 'orivane', d: 11 }, { sp: 'raku', d: 10 }, { sp: 'vesperax', d: 12 }] }); if (K.made.pop && K.made.pop.hold) K.made.pop.hold(1, true); K.step(40); });      // (and 01's packs away: what is measured is the boss alone)

  if (PART.includes('moves')) for (const id of r.defs) {
    const res = await page.evaluate(async ([id, M]) => {
      const K = window.__K, B = K.B, BX = K.BX, W = K.W, me = K.me, g = K.g, S = BX.S, spec = BX.of(id), out = { id, moves: [] }, tid = 'TEST-' + id;
      for (const b of B.bodies()) B.despawn(b.id); K.step(2);
      K.put(M.x - 9, M.y + 9); B.spawn({ id: tid, sp: spec.sp, free: true, hold: true, hp: 1e9, hpMax: 1e9 }, { x: M.x, y: M.y, z: null }); const b = B.info(tid), m = b.m;
      const stand = (x, y) => W.canStand(x, y, 0, 0.36) && Math.abs(W.h(x, y, 0) - W.h(M.x, M.y, 0)) < 0.6;
      /* one cast: the body back on the centre facing south (the long way of a phone), the pet where asked; what was measured */
      const cast = (ix, px, py, o) => { o = o || {}; W.place(m, M.x, M.y); m.a = Math.PI / 2; b.R.c = null; b.R.stun = 0; b.late = true; K.step(1);
        const tgt = { x: M.x, y: M.y + (o.d || 8) * S, r: 0.3 }; K.put(px, py); K.heal(); if (o.up) { me.afq += 40; }
        const dmg0 = g.dmgTaken, t0g = g.t; B.cast(tid, ix, tgt); const c = b.R.c, Md = c.M; let tA = -1, tR = -1, tE = -1, hitT = -1, sw = null, jumped = false, maxMove = 0;
        for (let i = 0; i < 60 * 12 && tE < 0; i++) { if (o.each) o.each(c, i); K.step(1); if (c.committed && !sw) sw = c.subs.map(s => ({ g: s.g, sw: s.sw, gap: !!s.gapMoves, ground: !!s.ground, t0: s.t0, t1: s.t1 }));
          if (c.ph >= 1 && tA < 0) tA = g.t - t0g; if (c.ph >= 2 && tR < 0) tR = g.t - t0g; if (b.R.c !== c && tE < 0) tE = g.t - t0g; if (g.dmgTaken > dmg0 && hitT < 0) hitT = g.t - t0g - Md.w; if (me.jump) jumped = true; }
        if (o.up) me.afq -= 40;
        return { w: tA, a: tR - tA, r: tE - tR, hit: hitT >= 0, hitT, dmg: g.dmgTaken - dmg0, sw, c, jumped, bx: m.x, by: m.y }; };
      for (let ix = 0; ix < 6; ix++) {
        const Md = spec.data.moves[ix], mv = spec.moves[ix], d = Math.min(mv.range[1] - 0.5, Math.max(mv.range[0] + 0.5, 8)), o = { ix, name: Md.name, w: Md.w, a: Md.a, r: Md.r, p: Md.p };
        /* the dry cast: its seconds, its telegraph, the counter's place */
        const far = cast(ix, M.x - 9, M.y + 9, { d }); o.mw = far.w; o.ma = far.a; o.mr = far.r; const c0 = far.c, safe = mv.safe(c0)[0], sp = [c0.px(safe[0], safe[1]), c0.py(safe[0], safe[1])];
        o.safeNote = safe[2]; o.safeStand = stand(sp[0], sp[1]); const sf = cast(ix, sp[0], sp[1], { d }); o.safeHit = sf.hit; o.walled = !!far.c.walled;
        /* points of the arena inside and outside the drawn telegraph */
        const ins = [], outs = [], subs = far.sw, R = 0.3; let seed = 7 + ix; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
        for (let k = 0; k < 4000 && (ins.length < 7 || outs.length < 6); k++) { const x = M.x + (rnd() - 0.5) * 18, y = M.y + (rnd() - 0.5) * 18; if (!stand(x, y) || Math.hypot(x - M.x, y - M.y) < spec.r + 0.6) continue;
          const inS = subs.some(s => !s.gap && BX.inAny(s.sw, x, y, R - 0.14)), near = subs.some(s => BX.inAny(s.sw, x, y, R + 1.6)), wh = far.c.wx == null ? 0 : 8 * S + 0.4, inW = wh > 0 && Math.hypot(x - far.c.px(far.c.wx, far.c.wy), y - far.c.py(far.c.wx, far.c.wy)) < wh, outS = !inW && !subs.some(s => BX.inAny(s.sw, x, y, R + 0.14));   /* (Undertow: whoever stands in its drawn whirl is dragged to the breach, so outside means outside the whirl) */
          if (inS && ins.length < 7) ins.push([x, y]); else if (outS && (near || wh) && outs.length < 6) outs.push([x, y]); }
        o.nIn = ins.length; o.nOut = outs.length; o.inHit = 0; o.outHit = 0; o.dmgs = []; o.late = [];
        for (const p of ins) { const q = cast(ix, p[0], p[1], { d }); if (q.hit) { o.inHit++; o.dmgs.push(q.dmg); if (q.hitT < -0.02 || q.hitT > Md.a + 0.05) o.late.push(q.hitT); } }
        for (const p of outs) { const q = cast(ix, p[0], p[1], { d }); if (q.hit) o.outHit++; }
        /* the same place, 10 m above the cast's floor */
        if (ins.length) { const q = cast(ix, ins[0][0], ins[0][1], { d, up: true }); o.upHit = q.hit; }
        /* a hop over a low volume: the Jump key, pressed just before the volume comes */
        const low = subs.find(s => s.ground); o.low = !!low;
        if (low) { let done = null; for (const p of ins) { if (!BX.inAny(low.sw, p[0], p[1], R - 0.14) || subs.some(s => !s.ground && BX.inAny(s.sw, p[0], p[1], R + 0.2))) continue; const base = cast(ix, p[0], p[1], { d }); if (!base.hit) continue;
            const press = Math.round((Md.w + base.hitT - 0.2) * 60); const q = cast(ix, p[0], p[1], { d, each: (c, i) => { if (i === press) K.G.key('jump', true); if (i === press + 4) K.G.key('jump', false); } }); done = { hit: q.hit, jumped: q.jumped, at: base.hitT }; break; } o.hop = done; }
        out.moves.push(o);
      }
      out.expect = spec.data.moves.map(mm => K.BX.stats(b.lv).dmg * mm.p); out.lv = b.lv; out.def = K.D.ST.def || 0;
      return out; }, [id, M1]);
    for (const o of res.moves) { const tag = `${res.id} ${o.ix + 1} ${o.name}`, e = 0.04;
      ok(Math.abs(o.mw - o.w) < e && (o.walled || Math.abs(o.ma - o.a) < e) && (o.walled || Math.abs(o.mr - o.r) < e), `${tag}: on the stage ${o.mw.toFixed(2)} / ${o.ma.toFixed(2)} / ${o.mr.toFixed(2)} s (table ${o.w} / ${o.a} / ${o.r})${o.walled ? ' [the rush met the arena\'s edge: cut short, +1.2 s]' : ''}`);
      ok(o.nIn >= 3 && o.inHit === o.nIn, `${tag}: a pet standing in the drawn telegraph is struck (${o.inHit} of ${o.nIn} places)`);
      ok(o.nOut >= 3 && o.outHit === 0, `${tag}: a pet just outside it is not (${o.outHit} of ${o.nOut} places)`);
      ok(o.late.length === 0, `${tag}: every blow fell inside the active window`);
      ok(!o.safeHit, `${tag}: the counter's place is safe: ${o.safeNote}${o.safeStand ? '' : ' (off the arena floor here)'}`);
      ok(o.upHit === false, `${tag}: a pet 10 m above the cast's floor is not struck`);
      if (o.low) ok(o.hop && o.hop.jumped && !o.hop.hit, `${tag}: a hop clears the low volume (the Jump key ${o.hop ? 'pressed 0.2 s before it came at ' + o.hop.at.toFixed(2) + ' s' : 'never tried'})`);
      const exp = res.expect[o.ix], top = Math.max(0, ...o.dmgs); if (o.dmgs.length) ok(top <= exp * 1.001 && top > 0, `${tag}: one blow costs the pet at most ${top.toFixed(1)} (the move's whole power is ${exp.toFixed(1)} before defence)`); }
    /* captures: the body, then each move's tell and strike */
    await page.evaluate(([id, M]) => { const K = window.__K, b = K.B.info('TEST-' + id); K.W.place(b.m, M.x, M.y); b.m.a = Math.PI / 2; b.R.c = null; K.put(M.x + 2.2, M.y + 1.2); K.step(2); }, [id, M1]); await shot(id + '-portrait');
    for (let ix = 0; ix < 6; ix++) { for (const ph of ['tell', 'strike']) {
      await page.evaluate(([id, M, ix, ph]) => { const K = window.__K, b = K.B.info('TEST-' + id), m = b.m, S = K.BX.S, mv = b.spec.moves[ix], Md = b.spec.data.moves[ix], d = Math.min(mv.range[1] - 0.5, Math.max(mv.range[0] + 0.5, 8));
        if (ph === 'tell') { K.W.place(m, M.x, M.y - 3); m.a = Math.PI / 2; b.R.c = null; b.late = true; K.step(1); const tgt = { x: m.x, y: m.y + d * S, r: 0.3 }; K.put(m.x + 2.6, m.y + 4); K.heal(); K.B.cast('TEST-' + id, ix, tgt); K.step(Math.round(Md.w * 60 * 0.8)); }
        else K.step(Math.round((Md.w * 0.2 + Math.min(Md.a * 0.45, 0.6)) * 60)); }, [id, M1, ix, ph]);
      await shot(`${id}-${ix + 1}-${ph}`); }
      await page.evaluate(() => { const K = window.__K; K.step(60 * 6); }); }
    await page.evaluate(id => { window.__K.B.despawn('TEST-' + id); window.__K.step(2); }, id);
  }

  if (PART.includes('dps')) {
    r = await page.evaluate(async M => { const K = window.__K, B = K.B, me = K.me, g = K.g, D = K.D, tid = 'TEST-dps'; for (const b of B.bodies()) B.despawn(b.id); K.step(2);
      B.spawn({ id: tid, sp: 0, free: true, hold: true, hp: 1e9, hpMax: 1e9 }, { x: M.x, y: M.y, z: null }); const m = B.body(tid); K.put(M.x - 2.4, M.y); K.heal(); me.mp = D.ST.mp;
      const hp0 = m.hp, t0 = g.t, secs = 60, marks = [];
      for (let i = 0; i < secs * 60; i++) { g.tapBuf = 1; if (i % 30 === 0) { for (const k of ['strong', 'strong2', 'strong3']) { try { D.useStrong(k); } catch (e) {} } try { D.useUlt(); } catch (e) {} } K.step(1); if (i % 600 === 599) marks.push(Math.round(hp0 - m.hp)); }
      const dps = (hp0 - m.hp) / (g.t - t0), st = K.BX.stats(B.level()), atk = D.ST.atk; B.despawn(tid); K.step(2);
      return { dps, atk, baseAtk: D.ST.base.atk, k: dps / D.ST.base.atk, hp: st.hp, ttk: st.hp / dps, lv: B.level(), marks, wamp: D.ST.wamp, stage: D.ST.stage }; }, M1);
    console.log(`  a level ${LVL} pet (stage ${r.stage}, weapon +${(r.wamp * 100).toFixed(0)}%) on a standing body for 60 s: ${r.dps.toFixed(1)} damage a second = ${r.k.toFixed(2)} x its base attack ${r.baseAtk} (by 10 s: ${r.marks.join(' ')})`);
    ok(r.ttk >= 55 && r.ttk <= 80, `health at boss level ${r.lv} is ${r.hp}: ${r.ttk.toFixed(0)} s of that pet's uninterrupted damage (the hunt itself adds its dodges and the two flights' calls; target 60-100 s)`);
  }

  if (PART.includes('solo')) for (const id of ['thornwake', 'nacrecoil']) {
    r = await page.evaluate(async ([id, M]) => { const K = window.__K, B = K.B, BX = K.BX, W = K.W, me = K.me, g = K.g, D = K.D, st = D.stick, S = BX.S, tid = 'SOLO-' + id, sp = BX.of(id).sp, hp = BX.stats(B.level()).hp;
      for (const b of B.bodies()) B.despawn(b.id); K.step(2); K.put(M.x - 4, M.y + 1); K.heal(); me.mp = D.ST.mp; for (const k of ['cdS', 'cdS2', 'cdS3', 'cdU']) g[k] = 0;
      B.spawn({ id: tid, sp, free: true, hp, hpMax: hp }, { x: M.x, y: M.y, z: null }); const b = B.info(tid), m = b.m, t0 = g.t, dmg0 = g.dmgTaken; let faints = 0, dodges = 0, moving = 0, steps = 0; const casts = [];
      let lastC = null; Object.assign(st, { id: 99, ox: 0, oy: 0, x: 0, y: 0, t0: g.t, far: 99 });
      while (B.body(tid) && steps < 60 * 240) { const c = b.R.c; if (c && c !== lastC) { casts.push(c.ix + 1); lastC = c; }
        const ta = c ? c.t - c.M.w : 0, pend = c && c.subs ? c.subs.filter(q => ta <= q.t1 && q.t0 - ta < 1.4) : [], inside = (x, y, r) => pend.some(q => BX.inAny(q.sw, x, y, r)); let ux = 0, uy = 0;
        const whirl = c && c.wx != null && ta < 1.4 ? [c.px(c.wx, c.wy), c.py(c.wx, c.wy)] : null;
        if (inside(me.x, me.y, me.r + 0.15) || (whirl && Math.hypot(me.x - whirl[0], me.y - whirl[1]) < 2.4)) { let best = null, bd = 99; for (let q = 0; q < 24; q++) for (let r = 0.5; r <= 7; r += 0.5) { const x = me.x + Math.cos(q * 0.2618) * r, y = me.y + Math.sin(q * 0.2618) * r; if (r >= bd || inside(x, y, me.r + 0.2) || !W.canStand(x, y, me.fl | 0, 0.36) || (whirl && Math.hypot(x - whirl[0], y - whirl[1]) < 2.6)) continue; bd = r; best = [x, y]; } if (best) { ux = best[0] - me.x; uy = best[1] - me.y; }
          const soon = pend.some(q => { const d = q.t0 - ta; return d < 0.12 && BX.inAny(q.s ? q.s(Math.max(0, Math.min(1, (ta + 0.1 - q.t0) / Math.max(0.01, q.t1 - q.t0)))) : q.sw, me.x, me.y, me.r + 0.3); }); if (soon && !me.dodge) { K.G.key('dodge', true); dodges++; } }
        else { const d = Math.hypot(m.x - me.x, m.y - me.y); if (d > 3.4 && !inside(me.x + (m.x - me.x) / d * 0.5, me.y + (m.y - me.y) / d * 0.5, me.r + 0.3)) { ux = m.x - me.x; uy = m.y - me.y; } }
        const l = Math.hypot(ux, uy); st.x = l > 0.05 ? ux / l * 46 : 0; st.y = l > 0.05 ? uy / l * 46 : 0; if (l > 0.05) moving++;
        g.tapBuf = 1; if (steps % 30 === 0) { for (const k of ['strong', 'strong2', 'strong3']) { try { D.useStrong(k); } catch (e) {} } try { D.useUlt(); } catch (e) {} }
        if (me.hp < D.ST.hp * 0.2) { faints++; me.hp = D.ST.hp; } K.step(1); steps++; }
      st.id = null; st.x = st.y = 0; const alive = !!B.body(tid); if (alive) B.despawn(tid); K.step(60); return { id, hp, secs: g.t - t0, alive, faints, dodges, moving: moving / steps, taken: g.dmgTaken - dmg0, petHP: D.ST.hp, casts: casts.join(' ') }; }, [id, M1]);
    ok(!r.alive && r.secs >= 60 && r.secs <= 100, `${r.id}, ${r.hp} health, fought to its death by a level ${LVL} pet that leaves its telegraphs: ${r.secs.toFixed(0)} s (target 60-100), ${(r.moving * 100).toFixed(0)}% of it on the move, ${r.dodges} dodge rolls, ${r.taken.toFixed(0)} damage taken by a pet of ${r.petHP} (${r.faints} refills)`); console.log('  moves it cast: ' + r.casts); }

  if (PART.includes('hunt')) {
    /* ---- the reproducible hunt, in play ---- */
    r = await page.evaluate(async M => { const K = window.__K, H = K.H, B = K.B; for (const b of B.bodies()) B.despawn(b.id); K.put(M.x - 4, M.y + 3); K.step(2);
      const ids = H.force({ seed: 11, place: [{ sp: 'thornwake', d: 1 }, { sp: 'nacrecoil', d: 5 }, { sp: 'orivane', d: 11 }] }).ids; K.ids = ids; K.ev.length = 0; if (K.made.pop && K.made.pop.hold) K.made.pop.hold(1, false); K.step(60);
      return { ids, body: !!B.body(ids[0]), n: B.bodies().length, roster: H.roster().map(a => a.key + '@' + a.d + ':' + a.state), hp: H.actor(ids[0]).hpMax }; }, M1);
    ok(r.ids.every(Boolean) && r.body && r.n === 1, `Thornwake at 01 (with a body), Nacrecoil at 05 and Orivane at 11 (actors): ${r.roster.join(', ')}`);
    await shot('hunt-1-thornwake-at-01');
    /* the pet fights it with its own attacks down to 64% */
    r = await page.evaluate(async () => { const K = window.__K, H = K.H, B = K.B, me = K.me, g = K.g, D = K.D, tw = K.ids[0], m = B.body(tw); H.force({ clash: true, exit: 4 }); let steps = 0, casts = 0, hurt0 = g.dmgTaken; const t0 = g.t;
      while (!K.ev.some(e => e[0] === 'af:hunt:flee') && steps < 60 * 240) { g.tapBuf = 1; if (steps % 40 === 0) { K.heal(); for (const k of ['strong', 'strong2', 'strong3']) { try { D.useStrong(k); } catch (e) {} } if (Math.hypot(me.x - m.x, me.y - m.y) > 3.2 || Math.hypot(me.x - m.x, me.y - m.y) < 1.2) K.put(m.x - 2.4, m.y + 0.4); } K.step(1); steps++; }
      const fl = K.ev.find(e => e[0] === 'af:hunt:flee'), A = H.actor(tw); casts = K.ev.filter(e => e[0] === 'af:boss:cast').map(e => e[1].name);
      return { secs: g.t - t0, fl: fl && fl[1], frac: A.hp / A.hpMax, state: A.state, route: A.route, casts, took: g.dmgTaken - hurt0, pose: B.info(tw).pose.k, busy: B.busy(tw) }; });
    ok(r.fl && r.fl.th.join() === '65' && r.frac <= 0.65 && r.frac > 0.6 && r.state === 'fleeing', `fought with the pet's own attacks for ${r.secs.toFixed(0)} s: at ${(r.frac * 100).toFixed(1)}% Thornwake turns to flee (the 65% gate)`);
    ok(r.casts.length >= 3 && r.took > 0, `meanwhile it fought back: ${r.casts.join(', ')} (${r.took.toFixed(0)} damage taken by a pet that never dodged)`);
    const rt = r.route || [], iD = rt.indexOf('AF01:D'); ok(r.fl.gate === 'D' && iD > 0 && rt[iD + 1] === 'AF05:H' && rt[rt.length - 1] === 'AF05:M', `its road: ${rt.join(' ')} (01 M to D, Lily Beck into 05 H, up to M)`);
    ok(!r.busy, 'whatever it was casting is gone');
    await page.evaluate(() => window.__K.step(20)); await shot('hunt-2-stagger'); await page.evaluate(() => window.__K.step(50)); await shot('hunt-3-retreat-call');
    /* the pet follows on foot, with the real stick, along the same road */
    r = await page.evaluate(async () => { const K = window.__K, H = K.H, B = K.B, W = K.W, me = K.me, g = K.g, D = K.D, A0 = window.__AF, tw = K.ids[0], nc = K.ids[1], st = D.stick, G0 = A0.graph();
      const keys = H.actor(tw).route, nodes = keys.map(k => G0.nodes.find(nn => nn.key === k)), pts = [];
      for (let i = 1; i < nodes.length; i++) { const u = nodes[i - 1].ix, v = nodes[i].ix; let e = null; for (const q of G0.adj[u]) if ((q.a === u ? q.b : q.a) === v && (q.kind === 'walk' || q.kind === 'passage') && (!e || q.len < e.len)) e = q; const L = W.line(e.ref), rev = e.a !== u; for (const p of (rev ? L.slice().reverse() : L)) pts.push(p); }
      K.step(45); const m = B.body(tw), runPose = B.info(tw).pose.k, hpRun = H.actor(tw).hp; let i = 1, steps = 0, maxGap = 0, joined = -1, lostBody = 0, offMax = 0, hitOnRoad = false, stuck = 0, shotAt = -1;
      Object.assign(st, { id: 99, ox: 0, oy: 0, x: 0, y: 0, t0: g.t, far: 99 });
      while (!K.ev.some(e => e[0] === 'af:hunt:clash:start') && steps < 60 * 200) { while (i < pts.length - 1 && Math.hypot(pts[i][0] - me.x, pts[i][1] - me.y) < 0.6) i++;
        const dx = pts[i][0] - me.x, dy = pts[i][1] - me.y, d = Math.hypot(dx, dy) || 1, bx = me.x, by = me.y; st.x = dx / d * 46; st.y = dy / d * 46; g.tapBuf = 1; K.step(1); steps++; if (Math.hypot(me.x - bx, me.y - by) < 0.02) { if (++stuck > 180) break; } else stuck = 0;
        const bm = B.body(tw); if (!bm) lostBody++; else { const p = H.pos(tw); maxGap = Math.max(maxGap, Math.hypot(bm.x - me.x, bm.y - me.y)); const of2 = Math.hypot(bm.x - p.x, bm.y - p.y); if (joined < 0 && of2 < 0.2) joined = steps / 60; if (joined >= 0) offMax = Math.max(offMax, of2); if (H.actor(tw).hp < hpRun) hitOnRoad = true; }
        if (steps === 240) { st.x = st.y = 0; await new Promise(rr => requestAnimationFrame(() => requestAnimationFrame(rr))); K.shotReady = true; } }
      st.id = null; st.x = st.y = 0; const A = H.actor(tw), cs = K.ev.find(e => e[0] === 'af:hunt:clash:start');
      return { runPose, joined, steps, secs: steps / 60, maxGap, lostBody, offMax, hitOnRoad, healed: A.hp > hpRun, cs: cs && cs[1], cross: K.ev.filter(e => e[0] === 'af:hunt:cross').map(e => e[1].from + '>' + e[1].to), where: W.where(me.x, me.y), stuck, i, np: pts.length, petD: Math.hypot(me.x - A0.pad(5, 'M').x, me.y - A0.pad(5, 'M').y), bodies: B.bodies().map(b => b.spec.id) }; });
    ok(r.runPose === 'run', 'after its 1.5 s call it runs');
    ok(r.cs && r.cs.d === 5 && r.cross.includes('1>5'), `the pet follows on foot along the same road for ${r.secs.toFixed(0)} s (waypoint ${r.i} of ${r.np}); Thornwake crosses 01 > 05 and the contest with Nacrecoil starts at 05 M`);
    ok(r.lostBody === 0 && r.joined >= 0 && r.joined < 4 && r.offMax < 2 && !r.healed, `its body stayed with it all the way (never more than ${r.maxGap.toFixed(0)} tiles ahead of the pet, on the director's line ${r.joined.toFixed(1)} s after it set off, then at most ${r.offMax.toFixed(2)} tiles behind it, where the pet's blows stun it), nothing healed${r.hitOnRoad ? ', and the pet\'s shots struck it on the road' : ''}`);
    await shot('hunt-4-on-the-road');
    /* the pet comes up to the arena: both bodies, both bars, the lane; it tips the score against Nacrecoil */
    r = await page.evaluate(async () => { const K = window.__K, H = K.H, B = K.B, me = K.me, g = K.g, A0 = window.__AF, tw = K.ids[0], nc = K.ids[1], M5 = A0.pad(5, 'M');
      const lane0 = () => B.safeLane(); let L = lane0(); const tC = K.ev.find(e => e[0] === 'af:hunt:clash:start')[2];
      /* (the pet was up to a few seconds behind the bison: it is set down in the safe lane, 6 tiles out, to watch) */
      if (L) K.put(L.x + Math.cos(L.a) * 6.5, L.y + Math.sin(L.a) * 6.5); K.step(40);
      const two = B.bodies().map(b => b.spec.id), poses = B.bodies().map(b => b.pose.k), dmg0 = g.dmgTaken; K.heal(); K.shot1 = true;
      return { two, poses, lane: L, since: g.t - tC, inLane: B.inLane(me.x, me.y), dmg0 }; });
    ok(r.two.length === 2 && r.two.includes('thornwake') && r.two.includes('nacrecoil') && r.lane && r.inLane, `both bodies stand in 05's arena ${r.since.toFixed(1)} s into the contest; the pet is set in the safe lane`);
    await page.evaluate(() => window.__K.step(25)); await shot('hunt-5-clash-threat');
    r = await page.evaluate(() => { const X = window.__AF.game.live().X, out = []; for (const b of window.__K.B.bodies()) out.push([b.spec.id, X.sx(b.m.x), X.sy(b.m.y)]); return { out, W: X.W(), H: X.H(), z: window.__K.g.zoom, me: [X.sx(window.__K.me.x), X.sy(window.__K.me.y)] }; });
    ok(r.out.length === 2 && r.out.every(q => q[1] > 0 && q[1] < r.W && q[2] > 60 && q[2] < r.H) && r.me[0] > 0 && r.me[0] < r.W, `on a phone the view holds both bosses and the pet in the lane (zoom ${r.z.toFixed(2)}: ${r.out.map(q => q[0] + ' at ' + q[1].toFixed(0) + ',' + q[2].toFixed(0)).join('; ')} of ${r.W} x ${r.H})`);
    let snaps = 0;
    for (let k = 0; k < 40; k++) { const q = await page.evaluate(k => { const K = window.__K, H = K.H, B = K.B, g = K.g, nc = K.ids[1]; if (K.ev.some(e => e[0] === 'af:hunt:clash:end')) return { end: true };
        if (k === 8 && !K.tipped) { K.tipped = B.stagger(nc, 0.6, { by: 'player' }); const m = B.body(nc); if (m) K.D.hitMon(m, 30, {}); }
        K.step(24); const cs = B.bodies().filter(b => b.R.c).map(b => b.spec.id + ':' + b.R.c.M.name + ':' + b.R.c.ph); return { end: false, cs }; }, k);
      if (q.end) break; if (q.cs && q.cs.length && snaps < 4) { snaps++; await shot('hunt-6-clash-cast-' + snaps); } }
    r = await page.evaluate(() => { const K = window.__K, H = K.H, B = K.B, g = K.g, tw = K.ids[0], nc = K.ids[1]; let guard = 0; while (!K.ev.some(e => e[0] === 'af:hunt:clash:end') && guard++ < 600) K.step(6);
      const E = nm => K.ev.filter(e => e[0] === nm), ce = E('af:hunt:clash:end')[0], cs = E('af:hunt:clash:start')[0], kc = E('af:hunt:clash:cast').map(e => e[1]), xs = E('af:hunt:clash:exchange').map(e => e[1]), yl = E('af:hunt:yield')[0], An = H.actor(nc), At = H.actor(tw);
      K.step(30); return { dur: ce ? ce[2] - cs[2] : -1, ce: ce && ce[1], casts: kc.length, live: kc.filter(e => e.live).length, xs: xs.map(e => e.key.replace(/^AFC-\d+:/, '') + (e.landed ? '+' : '-') + (e.live ? 'b' : 'd') + e.dmg), bodyCasts: E('af:boss:cast').filter(e => e[1].key).map(e => e[1].name), score: E('af:hunt:clash:score').length, tipped: !!K.tipped,
        dmgInLane: g.dmgTaken, yl: yl && yl[1], routeN: An && An.route, stateN: An && An.state, winnerPose: B.info(ce && ce[1].winner) ? B.info(ce[1].winner).pose.k : null, hpT: At && [At.hp, At.hpMax], hpN: An && [An.hp, An.hpMax], bars: B.bodies().length }; });
    ok(r.ce && r.dur <= 13.6 && r.dur > 3, `the contest ran ${r.dur.toFixed(1)} s (1.5 s of threat, then at most 12 s)`);
    ok(r.casts >= 4 && r.live >= 1 && r.bodyCasts.length >= 1, `real moves were traded on the director's schedule: ${r.bodyCasts.join(', ')} (${r.live} of ${r.casts} casts by the bodies; outcomes ${r.xs.join(' ')})`);
    ok(r.tipped && r.score >= 1, 'the player\'s stagger on Nacrecoil is scored against it');
    ok(r.ce.loser === (await page.evaluate(() => window.__K.ids[1])) , `Nacrecoil loses (${r.ce && r.ce.how}: ${r.ce && r.ce.score.join(' : ')})`);
    ok(r.yl && r.yl.to === 4 && r.routeN && r.routeN.includes('AF05:A') && r.routeN.includes('AF04:F') && r.stateN === 'yielding', `the river dragon leaves by 05 A for 04 F: ${(r.routeN || []).join(' ')}`);
    ok(r.winnerPose === 'exposed', 'the winner stands exposed');
    const laneDmg = await page.evaluate(() => window.__K.g.dmgTaken); ok(laneDmg === r.dmgInLane, 'the pet in the safe lane took no blow from the contest');
    await shot('hunt-7-yield-and-exposed');
    r = await page.evaluate(() => { const K = window.__K, H = K.H, B = K.B, nc = K.ids[1]; K.step(60 * 4); const b = B.info(nc), A = H.actor(nc), p = H.pos(nc); return { pose: b && b.pose.k, state: A && A.state, off: b ? Math.hypot(b.m.x - p.x, b.m.y - p.y) : -1, d: A && A.d, hp: A && A.hp / A.hpMax, ids: H.roster().map(a => a.key + ':' + a.state + '@' + a.d) }; });
    ok(r.state === 'yielding' && r.pose === 'run' && r.off < 0.8, `and runs its road (${r.ids.join(', ')})`);
    await page.evaluate(() => { const K = window.__K, m = K.B.body(K.ids[1]); if (m) K.put(m.x + 2.5, m.y + 1); K.step(3); }); await shot('hunt-8-loser-leaves');
  }
  ok(T.errors.length === 0, 'no page error' + (T.errors.length ? ': ' + T.errors.slice(0, 3).join(' | ') : ''));
  console.log(`${n - fails}/${n} checks passed`);
  await T.browser.close(); try { fs.unlinkSync(tmp); } catch (e) {}
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error('ERROR', e); process.exit(2); });
