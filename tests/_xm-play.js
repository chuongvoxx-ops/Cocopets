// (v484 XM) Rift 12's brood in play: in a stage of the rift (default 0; v485 YM: 0 is now the Light dungeon, its colourway: STAGE=1 the coffin city, 3 / 6 the Dark / Thunder dungeons) a pack of the five species is set round the
// pet (guarded from its blows, so the moments can be waited for), then the game's canvas is photographed at each telling moment:
// idle; a mite's marked lane; the lane held for its late shadow; a mouth holding a projectile, its output lane shown; a pilgrim shut,
// its shields up; its ring pulse; a runner's marked charge; the runner open; a leech's tether; hit poses and deaths. Counters checked:
// pictures baked on the GPU, marks folded into the environment's passes (or this layer's own), stamps, nothing left after leaving.
// usage: HTML=<test page> [STAGE=0] [DPR=1] [MODE=gl|nofx|nogl|nowebgl] [LOWFX=1] [CALM=1] node tests/_xm-play.js [out dir] [moments all]
const { open } = require('/home/claude/work/xc/enter.js');
const path = require('path'), fs = require('fs');
(async () => {
  const OUT = path.resolve(process.argv[2] || path.join(__dirname, '..', 'shots/v484-XM/play')); fs.mkdirSync(OUT, { recursive: true });
  const ONLY = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : null, MODE = process.env.MODE || 'gl', STAGE = process.env.STAGE != null && process.env.STAGE !== '' ? +process.env.STAGE : 1 /* v485 YC: the coffin city is stage 1 of the nine (was 0) */, DPR = +process.env.DPR || 1, TAG = process.env.TAG || MODE;
  const T0 = Date.now(), lg = s => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's ' + s);
  const T = await open({ html: process.env.HTML, gl: MODE === 'gl' || MODE === 'nofx' ? true : MODE === 'nowebgl' ? false : undefined, noWebGL: MODE === 'nowebgl', lowFx: !!process.env.LOWFX, dpr: DPR });
  T.page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /CATH|cath/.test(m.text())) T.errors.push('console: ' + m.text().slice(0, 400)); });
  await T.M(([mode, calm]) => { window.__CATH_NOBUDGET = 1; window.__CATH_GLHQ = 1; if (mode === 'gl' || mode === 'nofx') window.__CATH_GL = 1; if (mode === 'nogl') window.__CATH_GL = 0; if (mode === 'nofx') window.__CATH_FX = 0; if (calm) { try { reduceMotion = true; } catch (e) {} } if (self.PERF) PERF.noLens = true; }, [MODE, !!process.env.CALM]);
  await T.stage(STAGE); await T.run(0.6);
  lg('entered ' + JSON.stringify(await T.state()));
  const heal = () => T.M(async () => { const arc = window.__pp.arc, cv = document.getElementById('arcCanvas'), m = cv.getContext('2d').getTransform(), ok = Math.abs(m.a - arc.dpr) < 0.01 && cv.width === Math.round(arc.W * arc.dpr);
    if (ok) return null; window.dispatchEvent(new Event('resize')); const was = arc.paused; arc.paused = true; for (let i = 0; i < 4; i++) await new Promise(r => requestAnimationFrame(r)); arc.paused = was; return { a: +m.a.toFixed(2), w: cv.width }; });
  const hold = () => T.M(async () => { const P = window.__pp, D = P.arc.game._dbg, fr = () => new Promise(r => requestAnimationFrame(r)); D.banners.length = 0; if (D.texts) D.texts.length = 0; P.arc.paused = true; for (let i = 0; i < 4; i++) await fr(); });
  const go = () => T.M(() => { window.__pp.arc.paused = false; });
  const snap = async name => { if (ONLY && !ONLY.includes(name)) return; await hold(); const hb = await heal(); if (hb) lg('  (canvas healed before ' + name + ')'); await T.page.waitForTimeout(250);
    const url = await T.M(() => document.getElementById('arcCanvas').toDataURL('image/png')); fs.writeFileSync(path.join(OUT, `${TAG}-${name}-d${DPR}-s${STAGE}.png`), Buffer.from(url.split(',')[1], 'base64')); };
  // the scene: the stage's own monsters set aside, a pack of ours round the pet, a socket for the leech
  const info = await T.M(async () => { const P = window.__pp, D = P.arc.game._dbg, me = D.me, amb = D.RIFT.self.amb, CATH = amb.CATH, C = amb.C, X = C.X;
    for (const m of D.mons) if (!m.boss && !m.fiend) { m.x += 60; m.y += 60; m.aggro = false; m.cd = 999; }
    const at = [[-2.6, -2.3], [2.5, -2.6], [-3.1, 1.2], [3.0, 0.9], [0.2, -3.6], [1.2, 3.2], [-1.6, 3.4]].map(([dx, dy]) => { const q = D.X.freeSpot(me.x + dx, me.y + dy, 0.5) || { x: me.x + dx, y: me.y + dy }; return [q.x, q.y]; });
    const Pk = CATH.pack(X, ['paradoxmite', 'choirlessmouth', 'worldleech', 'unbornpilgrim', 'coffinrunner', 'paradoxmite', 'worldleech'], { at, tag: 'xm', max: 7 });
    for (const m of Pk.mons) { m.aggro = false; m.cd = 999; m.guardFn = () => 0; m.face = m.x < me.x ? 1 : -1; }
    const s = CATH.socket(X, { x: at[2][0] - 0.2, y: at[2][1] + 2.6, r: 1, label: 'test socket' }); window.__xm = { Pk, s, C, CATH };
    for (let i = 0; i < 12; i++) { me.hp = D.ST.hp; P.arc.game.update(1 / 60); }
    return { n: Pk.mons.length, types: Pk.mons.map(m => m.type + ':' + m.r), bio: D.F.biome, live: !!(window.CATH_PROPS && window.CATH_PROPS.live && window.CATH_PROPS.live(X)), brood: !!window.CATH_BROOD, active: window.CATH_BROOD ? window.CATH_BROOD.active() : null, fx: window.CATH_BROOD ? window.CATH_BROOD.fxOn() : null }; });
  lg('scene ' + JSON.stringify(info));
  // (a software rasteriser compiles for a while: wait until our pictures really bake before the photos)
  if (MODE === 'gl' || MODE === 'nofx') lg('baked after ' + await T.M(async () => { const S = window.CATH_BROOD; for (let i = 0; i < 300; i++) { if (S.stats.baked > 3 && !S.stats.prov) return i + ' waits, ' + S.stats.baked + ' pictures'; await new Promise(r => setTimeout(r, 2000)); } return 'never: ' + JSON.stringify(S.why); }));
  await T.run(0.4); await snap('idle');
  // wait (game time) until a moment comes; the named ones woken, the rest kept quiet
  const until = (wake, cond, secs) => T.M(async ([wake, cond, secs]) => { const P = window.__pp, D = P.arc.game._dbg, me = D.me, W = window.__xm, fr = () => new Promise(r => requestAnimationFrame(r)); P.arc.paused = false;
    for (const m of W.Pk.mons) { if (m.dead) continue; if (wake.includes(m.type)) { m.aggro = true; if (m.cd > 50) m.cd = 0;
        if (m.type === 'coffinrunner' && !m.ch) { let best = null, bd = 0; for (let i = 0; i < 16; i++) for (const R of [6, 4.6, 3.4]) { const a = i / 16 * 6.2832, q = D.X.freeSpot(me.x + Math.cos(a) * R, me.y + Math.sin(a) * R, 0.9), d = q ? Math.hypot(q.x - me.x, q.y - me.y) : 0; if (q && d > bd && d < 7) { bd = d; best = q; } } if (best) { m.x = best.x; m.y = best.y; } } } else if (!m.pn && !m.sp && !m.gp && !m.cast && !m.ch && !m.tether) m.cd = 999; }
    const f = new Function('W', 'D', 'return ' + cond), g0 = D.g.t, w0 = performance.now(); let ok = false;
    while (D.g.t - g0 < secs && performance.now() - w0 < secs * 12000) { me.hp = D.ST.hp; try { if (f(W, D)) { ok = true; break; } } catch (e) { return 'cond threw ' + e.message; } await fr(); }
    return ok ? +(D.g.t - g0).toFixed(2) : 'not reached (modes ' + W.Pk.mons.map(m => m.type.slice(0, 4) + ':' + (m.mode || '-')).join(',') + ')'; }, [wake, cond, secs]);
  const M1 = "W.Pk.mons.find(m => m.type === 'paradoxmite' && m.pn", moment = async (name, wake, cond, secs) => { if (ONLY && !ONLY.includes(name)) return; const r = await until(wake, cond, secs || 12); lg(name + ': ' + r); await snap(name); await go(); };
  await moment('lane', ['paradoxmite'], M1 + " && m.pn.t > 0.5 && m.mode === 'aim')");
  await moment('shadow', ['paradoxmite'], M1 + " && m.pn.landed && m.pn.t > 0.75 + 0.28 + 0.55)");
  await moment('mouth', ['choirlessmouth'], "W.Pk.mons.find(m => m.type === 'choirlessmouth' && m.sp && m.sp.t > 0.7 && !m.sp.fired)", 14);
  await moment('cast', ['unbornpilgrim'], "W.Pk.mons.find(m => m.type === 'unbornpilgrim' && m.cast && m.cast.t > 1.0 && !m.cast.done)", 12);
  await moment('shut', ['unbornpilgrim'], "W.Pk.mons.find(m => m.type === 'unbornpilgrim' && m.cast && m.cast.done && m.cast.t > 1.6 + 0.3)", 6);
  await moment('pulse', ['unbornpilgrim'], "W.C.waves.find(w => w.t > 0.3)", 4);
  await moment('aim', ['coffinrunner'], "W.Pk.mons.find(m => m.type === 'coffinrunner' && m.ch && m.ch.t > 0.75 && m.mode === 'aim')", 12);
  await moment('open', ['coffinrunner'], "W.Pk.mons.find(m => m.type === 'coffinrunner' && m.mode === 'open' && m.ch && m.ch.struck && m.ch.t > 1.1 + m.ch.dur + 0.5)", 6);
  await moment('tether', ['worldleech'], "W.Pk.mons.find(m => m.type === 'worldleech' && m.tether && m.thT > 1.2)", 16);
  if (!ONLY || ONLY.includes('die')) { lg('die: ' + JSON.stringify(await T.M(async () => { const P = window.__pp, D = P.arc.game._dbg, me = D.me, W = window.__xm, fr = () => new Promise(r => requestAnimationFrame(r)); P.arc.paused = false; const L = W.Pk.mons.filter(m => !m.dead);
      L.forEach((m, i) => { m.guardFn = null; if (i % 2) D.X.hitMon(m, m.maxhp * 30, { flat: true }); else D.X.hitMon(m, 1, { flat: true }); });
      const g0 = D.g.t; let f = 0; while (D.g.t - g0 < 0.14 && f < 60) { me.hp = D.ST.hp; await fr(); f++; } return { struck: L.length, dead: L.filter(m => m.dead).length, modes: L.map(m => m.mode || '-').join(',') }; }))); await snap('die'); await go(); }
  await T.run(1.2);
  const st = await T.M(() => { const S = window.CATH_BROOD, CP = window.CATH_PROPS; if (!S) return null; const s = S.stats; return { baked: s.baked, bakeMs: Math.round(s.ms), prov: s.prov, lazy: s.lazy, over: s.over, hits: s.hits, deaths: s.deaths, fx: s.fx, hooked: s.hooked, wrapped: s.wrapped.length, mem: S.mem(), gpuBuffers: S.gpuBuffers, models: s.models.map(m => m.name + ':' + m.tris + 't/' + m.meshMs + 'ms'), env: CP && CP.STATS ? { passes: CP.STATS.passes, overPasses: CP.STATS.overPasses, hooked: CP.STATS.hooked } : null }; });
  lg('stats ' + JSON.stringify(st));
  // leaving: nothing of ours left on the GPU, no pictures held
  const left = await T.M(async () => { const P = window.__pp; P.arc.paused = false; if (P.arc.open) P.closeArcade(true); await new Promise(r => setTimeout(r, 400)); const S = window.CATH_BROOD; return S ? { gpuBuffers: S.gpuBuffers, mem: S.mem(), released: S.stats.released } : null; });
  lg('after leaving ' + JSON.stringify(left));
  lg('page errors ' + JSON.stringify(T.errors.slice(0, 6)));
  await T.browser.close();
})();
