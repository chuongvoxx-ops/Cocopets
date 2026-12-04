// (v478 BB) The Basilica's bosses in their fights at DPR 3 (390 x 844): the GPU models and their marks (window.__AUR_GL = 1 on a software
// rasteriser) or the 2D ones (GL=0); each boss woken, its acts forced in turn, a shot at each tell, a blow, its stuns, its phases, its death;
// GPU counters in the busiest moments (SwiftShader), and the GPU buffers left after the stage is let go and after a re-entry.
// -> OUT/fight-<gpu|2d>[-low]-<boss>-<n>-<what>.png   usage: HTML=... [GL=0] [LOW=1] [DPR=3] [OUT=dir] [REENTER=1] node tests/_bb-shots.js eshra thessarym gharaal
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT ? path.resolve(process.env.OUT) : path.resolve(__dirname, '../shots/v478-BB'); fs.mkdirSync(OUT, { recursive: true });
const gl = process.env.GL !== '0', low = process.env.LOW === '1', dpr = +(process.env.DPR || 3), tag = (gl ? 'gpu' : '2d') + (low ? '-low' : '');
(async () => { const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr, hasTouch: true }); page.setDefaultTimeout(1800000); const errs = []; page.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (/Eshra|Thessarym|Gharaal|BAS3|GLM|Nidhogg GFX/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
  await page.goto('file://' + path.resolve(process.env.HTML)); await page.waitForFunction(() => window.__pp, null, { timeout: 120000 }); await page.waitForTimeout(300);
  await page.evaluate(([gl, low]) => { const P = window.__pp; window.__AUR_GL = gl ? 1 : 0; if (gl) window.__NG_GL = 1; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 82; P.st.dun.best = 130; for (const id of ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon']) P.riftState().seals[id] = 1;
    setInterval(() => { const g = document.getElementById('giftWrap'); if (g && !g.hidden) g.hidden = true; }, 200); if (low) P.st.lowFx = true; try { P.st.gq = 'high'; } catch (e) { } }, [gl, low]);
  const run = secs => page.evaluate(async secs => { const D = window.__pp.arc.game && window.__pp.arc.game._dbg; const t0 = performance.now(); let n = 0; while (performance.now() - t0 < secs * 1000) { await new Promise(r => requestAnimationFrame(r)); n++; if (D && D.me && !D.me.dead) { D.me.hp = D.ST.hp; D.me.mp = 999; } } return n; }, secs);
  const gtime = secs => page.evaluate(async secs => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, w0 = performance.now(); while (D.g.t - g0 < secs && performance.now() - w0 < secs * 8000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; D.me.mp = 999; } } }, secs);
  let k = 0; const shot = async (id, what) => { await page.evaluate(() => { const G = window.__pp.arc.game; if (G && G._dbg) G._dbg.g.hitStop = 1e4; }).catch(() => {}); try { await shot0(id, what); } finally { await page.evaluate(() => { const G = window.__pp.arc.game; if (G && G._dbg) G._dbg.g.hitStop = 0; }).catch(() => {}); } };   // (round 3: the moment held while it is shot (hitStop), so a slow frame never runs past a wind-up)
  const shot0 = async (id, what) => { if (process.env.CAMLOG === '1') console.log('  cam', what, JSON.stringify(await page.evaluate(() => { const P = window.__pp, cv = P.arc.canvas || document.querySelector('canvas'), D = P.arc.game && P.arc.game._dbg, c = cv.getContext('2d'), m = c.getTransform(); return { dpr: P.arc.dpr, W: P.arc.W, H: P.arc.H, cv: [cv.width, cv.height, cv.style.width, cv.style.height], tf: [m.a, m.d, m.e, m.f], zoom: D && D.g.zoom, gq: P.st.gq, dev: devicePixelRatio, inner: [innerWidth, innerHeight], vv: window.visualViewport ? [visualViewport.width, visualViewport.scale] : null }; }))); const f = path.join(OUT, `fight-${tag}-${id}-${String(k++).padStart(2, '0')}-${what}.png`); await page.screenshot({ path: f, timeout: 900000 }); console.log('  shot', path.basename(f)); };
  // the frame's counters over a few frames: the game's draw ms, FGFX flushes and quads, GL copies, the boss's pass
  const perf = n => page.evaluate(async n => { const P = window.__pp, G = P.arc.game, D = G._dbg, F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX, ctx = P.arc.ctx || document.getElementById('arcCanvas').getContext('2d'), MD = P.FIEND_DEFS[D.F.fiend.id].MODEL;
    let fl = 0; const f0 = F ? F.flush : null; if (F) F.flush = function () { fl++; return f0.apply(this, arguments); };
    const rows = []; for (let i = 0; i < n; i++) { fl = 0; const t0 = performance.now(); G.draw(ctx); const ms = performance.now() - t0; rows.push({ ms, fl, q: F && F.stats ? F.stats.quads : 0 }); await new Promise(r => requestAnimationFrame(r)); }
    if (F) F.flush = f0; const ms = rows.map(r => r.ms).sort((a, b) => a - b), kit = MD && MD.kit ? MD.kit.stats() : null;
    return { frames: n, drawMsMed: +ms[Math.floor(n / 2)].toFixed(1), drawMsMax: +ms[n - 1].toFixed(1), fgfxFlushes: Math.max(...rows.map(r => r.fl)), fgfxQuadsMax: Math.max(...rows.map(r => r.q)), info: MD && MD.info ? MD.info() : null, last: kit && kit.last, perfLine: P.PERF && P.PERF.lines ? null : null }; }, n);
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['eshra'], RIFT = 'basilica', IDLE = { eshra: 'prowl', thessarym: 'slither', gharaal: 'idle' };
  const startStage = async idx => { await page.evaluate(idx => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('basilica', idx); }, idx);
    await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 1800000 }); await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await run(0.3); };
  const buffers = () => page.evaluate(() => { const P = window.__pp, MD = P.FIEND_DEFS.eshra.MODEL; return MD && MD.kit ? { buffers: MD.kit.stats().buffers, pics: MD.kit.stats().pics } : null; });
  const until = (cond, secs) => page.evaluate(async ([cond, secs]) => { const D = window.__pp.arc.game._dbg, b = D.g.boss, M = D.FD.FX.mem, f = new Function('D', 'b', 'M', 'return ' + cond), g0 = D.g.t, w0 = performance.now(); while (D.g.t - g0 < secs && performance.now() - w0 < secs * 8000) { if (f(D, b, M)) return true; await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; } return false; }, [cond, secs]);
  const ev = (fn, arg) => page.evaluate(new Function('arg', 'const P = window.__pp, D = P.arc.game._dbg, b = D.g.boss, M = D.FD.FX.mem, FX = D.FD.FX; ' + fn), arg);
  for (const id of ids) { k = 0; const t0 = Date.now(), P = {};
    const idx = await page.evaluate(([id, R]) => window.__pp.RIFT_BY_ID[R].stages.findIndex(s => s.boss === id), [id, RIFT]); await startStage(idx);
    await page.evaluate(() => { const D = window.__pp.arc.game._dbg, b = D.mons.find(m => m.boss) || D.M.bossAt; D.me.x = b.x + 1; D.me.y = b.y + 7; });
    await run(0.4); await shot(id, 'enter'); await gtime(1.6); await shot(id, 'enter-2'); await gtime(4); await shot(id, 'awake'); if (process.env.STOP === 'awake') { await gtime(4); await shot(id, 'awake-2'); continue; }
    const force = (act, secs) => page.evaluate(async ([act, secs, idle]) => { const D = window.__pp.arc.game._dbg, b = D.g.boss, M = D.FD.FX.mem, t0 = performance.now();
      while (performance.now() - t0 < secs * 1000) { await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; if (b.stunT > 0) b.stunT = 0; if (b.act === act) return { ok: true, act: b.act }; M.nextAct = act; if (b.act === idle) b.actT = 99; if (Math.hypot(D.me.x - b.x, D.me.y - b.y) > 9) { D.me.x = b.x + 2; D.me.y = b.y + 5.5; } }
      return { ok: false, act: b.act }; }, [act, secs, IDLE[id]]);
    const idleNow = () => page.evaluate(async idle => { const D = window.__pp.arc.game._dbg, b = D.g.boss, w0 = performance.now(); while (performance.now() - w0 < 90000 && b.act !== idle) { await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; b.stunT = 0; } }, IDLE[id]);
    let r;
    if (id === 'eshra') {
      r = await force('ray', 120); console.log(' ', id, 'ray', JSON.stringify(r)); await until("M.ry && M.ry.st === 'tether' && M.ry.age - M.ry.t1 > 1.6", 10); await shot(id, 'ray-tether'); P.tether = await perf(5);
      await until("M.ry && M.ry.st === 'fire'", 6); await gtime(0.12); await shot(id, 'ray-fire'); P.ray = await perf(5); await idleNow();
      r = await force('crush', 120); console.log(' ', id, 'crush', JSON.stringify(r)); await until("M.cr && M.cr.st === 'wind' && M.cr.age - M.cr.t0 > 0.5", 8); await shot(id, 'crush-wind'); await until("M.cr && M.cr.st === 'stuck'", 4); await shot(id, 'crush-slam'); P.crush = await perf(5); await idleNow();
      r = await force('scuttle', 120); await gtime(0.3); await shot(id, 'scuttle'); await idleNow();
      await ev('D.hitMon(b, 1000, { flat: true, viaProxy: true });'); await run(0.05); await shot(id, 'hit');
      await ev('b.stunT = 1.5; M.stunKind = "reel"; M.recoil = 1;'); await gtime(0.4); await shot(id, 'reel'); await gtime(1.5);
      await ev('b.hp = b.maxhp * 0.48;'); await gtime(3); await until('M.mk', 10); await gtime(0.6); await shot(id, 'phase2-mark'); await idleNow();
      r = await force('ray', 120); await until("M.ry && M.ry.st === 'fire'", 10); await gtime(0.1); await shot(id, 'phase2-ray-crack'); await idleNow();
      await ev('const st = FX.S.tele; if (!M.fall) { const P = window.__pp.FIEND_DEFS.eshra.RIG.pillars(FX); const i = P.findIndex(q => !q.gone); if (i >= 0) M.mk = { i, st: "doomed" }; }'); await force('scuttle', 60); await until('M.fall', 20); await gtime(0.6); await shot(id, 'pillar-falling'); P.fall = await perf(5); await gtime(2);
      await ev('b.under = false; D.hitMon(b, 1e12, { flat: true });'); await run(0.6); await shot(id, 'death-1'); await gtime(1.6); await shot(id, 'death-2'); await gtime(1.8); await shot(id, 'death-3'); }
    if (id === 'thessarym') {
      r = await force('judge', 120); console.log(' ', id, 'judge', JSON.stringify(r)); await until('M.J && M.J.t > 1.3', 8); await shot(id, 'judge-lanes'); P.judge = await perf(5); await until("M.J && M.J.lanes.some(L => L.st === 'hot')", 6); await shot(id, 'judge-fire'); await idleNow();
      r = await force('unveil', 120); console.log(' ', id, 'unveil', JSON.stringify(r)); await until("M.U && M.U.st === 'lock' && M.U.t > 0.6", 8); await shot(id, 'unveil-lock'); await until("M.U && M.U.st === 'frozen'", 6); await shot(id, 'unveil-frozen'); await until("M.U && M.U.st === 'fire' && M.U.t > 0.4", 6); await shot(id, 'unveil-fire'); P.beam = await perf(5); await idleNow();
      await ev('D.hitMon(b, 1000, { flat: true, viaProxy: true });'); await run(0.05); await shot(id, 'hit');
      await ev('b.hp = b.maxhp * 0.48;'); await gtime(3.5); await shot(id, 'phase2');
      r = await force('unveil', 120); await until('M.SW && M.SW.t < M.SW.show', 10); await shot(id, 'sweep-warn'); await until('M.SW && M.SW.t > M.SW.show + M.SW.dur * 0.45', 6); await shot(id, 'sweep-lash'); P.sweep = await perf(5); await idleNow();
      await ev('b.stunT = 1.5; M.stunKind = "reel"; M.recoil = 1; M.eyeHit = 1; b.act = "recoil"; b.actT = 0;'); await gtime(0.4); await shot(id, 'reel'); await gtime(1.5);
      await ev('b.under = false; D.hitMon(b, 1e12, { flat: true });'); await run(0.6); await shot(id, 'death-1'); await gtime(2); await shot(id, 'death-2'); await gtime(2.2); await shot(id, 'death-3'); }
    if (id === 'gharaal') {
      r = await force('slab', 120); console.log(' ', id, 'slab', JSON.stringify(r)); await until("FX.S.tele.some(s => s.ink === 'slab' && s.age > s.t * 0.6)".replace('FX.', 'D.FD.FX.'), 8); await shot(id, 'slab-tell'); P.slab = await perf(5);
      await until('M.exposed', 6); await gtime(0.3); await shot(id, 'slab-rubble-exposed'); await ev('M.exposed && (M.exposed.t = 99);'); await idleNow();
      r = await force('heave', 120); await gtime(0.45); await shot(id, 'heave'); await idleNow();
      await ev('D.hitMon(b, 1000, { flat: true, viaProxy: true });'); await run(0.05); await shot(id, 'hit');
      await ev('b.hp = b.maxhp * 0.6;'); await gtime(2.5); r = await force('unveil', 120); console.log(' ', id, 'unveil', JSON.stringify(r)); await until("M.G && M.G.state === 'lids' && M.lid[1] > 0.5", 10); await shot(id, 'unveil-lids'); await until("M.G && M.G.state === 'hold'", 8); await gtime(0.6); await shot(id, 'unveil-gaze'); P.gaze = await perf(5); await until('M.drag', 8); await gtime(0.4); await shot(id, 'drag'); await idleNow();
      await ev('b.hp = b.maxhp * 0.3;'); await gtime(2.5); r = await force('witness', 120); console.log(' ', id, 'witness', JSON.stringify(r)); await until('M.W && M.W.t > 3.8', 10); await shot(id, 'witness'); P.witness = await perf(5);
      await ev('const n = M.W && M.W.node; if (n) { n.hp = 0; if (n.onKill) n.onKill(n); n.dead = true; }'); await gtime(0.6); await shot(id, 'eye-shut-stagger'); await gtime(1);
      await ev('b.stunT = 0; b.under = false; D.hitMon(b, 1e12, { flat: true });'); await run(0.6); await shot(id, 'death-1'); await gtime(2); await shot(id, 'death-2'); await gtime(2.5); await shot(id, 'death-3'); }
    console.log(' ', id, 'perf', JSON.stringify(P)); console.log(' ', id, 'model', JSON.stringify(await page.evaluate(id => { const MD = window.__pp.FIEND_DEFS[id].MODEL; return MD && MD.info ? MD.info() : null; }, id)));
    console.log(' ', id, 'time', ((Date.now() - t0) / 1000).toFixed(0) + ' s'); console.log(' ', id, 'buffers in the fight', JSON.stringify(await buffers())); }
  if (process.env.REENTER !== '0') {
    await page.evaluate(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('basilica', 0); }); await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 1800000 }); await run(1);
    console.log('after a new stage', JSON.stringify(await buffers()));
    const idx0 = await page.evaluate(id => window.__pp.RIFT_BY_ID.basilica.stages.findIndex(s => s.boss === id), ids[0]); await startStage(idx0); await gtime(3);
    console.log('re-entered the boss', JSON.stringify(await buffers()));
    await page.evaluate(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('basilica', 0); }); await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 1800000 }); await run(1);
    console.log('left again', JSON.stringify(await buffers())); }
  console.log('errors', errs.length, errs.slice(0, 8)); await b.close();
})();
