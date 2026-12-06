// (v482 KB) The Choir Before Creation's bosses in their fights at DPR 3 (390 x 844): the GPU models and their marks (window.__AUR_GL = 1
// on a software rasteriser) or the 2D ones (GL=0); each boss woken, its acts forced in turn, a shot at each signature wind-up and its
// strike, a blow, its stuns, its phases, its death; load-independent counters in the busiest moments (FGFX passes and quads, the model's
// draw calls and triangles; frame ms only as SwiftShader's), and the GPU buffers left after the stage is let go and after a re-entry.
// (adapted from v481 CB's _cb-fight.js)
// -> OUT/fight-<gpu|2d>[-low]-<boss>-<n>-<what>.png   usage: HTML=... [GL=0] [LOW=1] [DPR=3] [OUT=dir] [REENTER=0] node tests/_kb-fight.js tammor veyra heart
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT ? path.resolve(process.env.OUT) : path.resolve(__dirname, '../shots/v482-KB'); fs.mkdirSync(OUT, { recursive: true });
const gl = process.env.GL !== '0', low = process.env.LOW === '1', dpr = +(process.env.DPR || 3), tag = (gl ? 'gpu' : '2d') + (low ? '-low' : '');
(async () => { const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr, hasTouch: true }); page.setDefaultTimeout(2400000); const errs = []; page.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (/Tammor|Veyra|Heart|CHO3|GLM|Nidhogg GFX/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  await page.goto('file://' + path.resolve(process.env.HTML)); await page.waitForFunction(() => window.__pp, null, { timeout: 300000 }); await page.waitForTimeout(300);
  await page.evaluate(([gl, low]) => { const P = window.__pp; window.__AUR_GL = gl ? 1 : 0; if (gl) window.__NG_GL = 1; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 98; P.st.dun.best = 140; for (const id of ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon', 'basilica', 'colours']) P.riftState().seals[id] = 1;
    setInterval(() => { const g = document.getElementById('giftWrap'); if (g && !g.hidden) g.hidden = true; }, 200); if (low) P.st.lowFx = true; try { P.st.gq = 'high'; } catch (e) { } }, [gl, low]);
  const run = secs => page.evaluate(async secs => { const D = window.__pp.arc.game && window.__pp.arc.game._dbg; const t0 = performance.now(); let n = 0; while (performance.now() - t0 < secs * 1000) { await new Promise(r => requestAnimationFrame(r)); n++; if (D && D.me && !D.me.dead) { D.me.hp = D.ST.hp; D.me.mp = 999; } } return n; }, secs);
  const gtime = secs => page.evaluate(async secs => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, w0 = performance.now(); while (D.g.t - g0 < secs && performance.now() - w0 < secs * 20000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; D.me.mp = 999; } } }, secs);
  let k = 0; const shot = async (id, what) => { await page.evaluate(() => { const G = window.__pp.arc.game; if (G && G._dbg) G._dbg.g.hitStop = 1e4; }).catch(() => {}); try { await run(0.05); const f = path.join(OUT, `fight-${tag}-${id}-${String(k++).padStart(2, '0')}-${what}.png`); await page.screenshot({ path: f }); console.log('  shot', path.basename(f)); } finally { await page.evaluate(() => { const G = window.__pp.arc.game; if (G && G._dbg) G._dbg.g.hitStop = 0; }).catch(() => {}); } };
  // the frame's counters over a few frames (load-independent: FGFX passes, quads; the model's draw calls and triangles; SwiftShader's ms)
  const perf = n => page.evaluate(async n => { const P = window.__pp, G = P.arc.game, D = G._dbg, F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX, ctx = P.arc.ctx || document.getElementById('arcCanvas').getContext('2d'), MD = P.FIEND_DEFS[D.F.fiend.id].MODEL;
    let fl = 0, qs = 0; const f0 = F ? F.flush : null; if (F) F.flush = function () { fl++; const q1 = F.stats ? F.stats.frames : 0, r = f0.apply(this, arguments); if (F.stats && F.stats.frames !== q1) qs += F.stats.quads; return r; }; const nPass = () => MD && MD.kit ? MD.kit.stats().models.reduce((a, q) => a + (q.n || 0), 0) : 0;
    const rows = []; for (let i = 0; i < n; i++) { fl = 0; qs = 0; const p0 = nPass(), t0 = performance.now(); G.draw(ctx); const ms = performance.now() - t0; rows.push({ ms, fl, gp: nPass() - p0, q: qs }); await new Promise(r => requestAnimationFrame(r)); }
    if (F) F.flush = f0; const ms = rows.map(r => r.ms).sort((a, b) => a - b);
    return { frames: n, swiftMsMed: +ms[Math.floor(n / 2)].toFixed(0), fgfxFlushes: Math.max(...rows.map(r => r.fl)), fgfxQuads: Math.max(...rows.map(r => r.q)), modelPasses: Math.max(...rows.map(r => r.gp)), info: MD && MD.info ? MD.info() : null }; }, n);
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['tammor'], RIFT = 'choir', IDLE = { tammor: 'prowl', veyra: 'hang', heart: 'idle' };
  const startStage = async idx => { await page.evaluate(idx => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('choir', idx); }, idx);
    await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 2400000 }); await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await run(0.3); };
  const buffers = () => page.evaluate(() => { const P = window.__pp, MD = P.FIEND_DEFS.tammor.MODEL; return MD && MD.kit ? { buffers: MD.kit.stats().buffers, pics: MD.kit.stats().pics, glmMeshes: MD.kit.stats().models.filter(q => /Tammor|Veyra|Heart/.test(q.name)).map(q => q.name + ':' + (q.built ? 'built' : '-')) } : null; });
  const until = (cond, secs) => page.evaluate(async ([cond, secs]) => { const D = window.__pp.arc.game._dbg, b = D.g.boss, M = D.FD.FX.mem, f = new Function('D', 'b', 'M', 'FX', 'return ' + cond), g0 = D.g.t, w0 = performance.now(); while (D.g.t - g0 < secs && performance.now() - w0 < secs * 20000) { if (f(D, b, M, D.FD.FX)) return true; await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; } return false; }, [cond, secs]);
  const ev = (fn, arg) => page.evaluate(new Function('arg', 'const P = window.__pp, D = P.arc.game._dbg, b = D.g.boss, M = D.FD.FX.mem, FX = D.FD.FX; ' + fn), arg);
  const force = (id, act, secs, key) => page.evaluate(async ([act, secs, idle, key]) => { const D = window.__pp.arc.game._dbg, b = D.g.boss, M = D.FD.FX.mem, t0 = performance.now();
      while (performance.now() - t0 < secs * 1000) { await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; if (b.stunT > 0) b.stunT = 0; if (b.act === act) return { ok: true, act: b.act }; M[key] = act; if (b.act === idle) b.actT = 99; if (Math.hypot(D.me.x - b.x, D.me.y - b.y) > 9) { D.me.x = b.x + 2; D.me.y = b.y + 5.5; } }
      return { ok: false, act: b.act }; }, [act, secs, IDLE[id], key || 'nextAct']);
  const idleNow = id => page.evaluate(async idle => { const D = window.__pp.arc.game._dbg, b = D.g.boss, w0 = performance.now(); while (performance.now() - w0 < 240000 && b.act !== idle) { await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; b.stunT = 0; } }, IDLE[id]);
  const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, want = w => !ONLY || ONLY.includes(w);
  // (one page for everything: the GPU program's SwiftShader JIT is paid once) the studio first, at the gameplay tile size (STUDIO=1; STUDIO_T px a metre)
  if (process.env.STUDIO === '1') { const { studio } = require('./_kb-studio-lib'); const T0 = Date.now(); await studio(page, ['tammor', 'veyra', 'heart'], { out: OUT, dpr: 1, T: +(process.env.STUDIO_T || 24), log: s => console.log('  studio', ((Date.now() - T0) / 1000).toFixed(0) + 's', s) });
    if (process.env.STUDIO_LOW === '1') { await page.evaluate(() => { window.__pp.st.lowFx = true; }); await studio(page, ['tammor', 'veyra', 'heart'], { out: OUT, dpr: 1, T: +(process.env.STUDIO_T || 24), mode: 'gl', poses: [1, 2, 3], tag: '-low', log: s => console.log('  studio-low', s) }); await page.evaluate(low => { window.__pp.st.lowFx = low; }, low); } }
  for (const id of ids) { k = 0; const t0 = Date.now(), PF = {};
    const idx = await page.evaluate(([id, R]) => window.__pp.RIFT_BY_ID[R].stages.findIndex(s => s.boss === id), [id, RIFT]); await startStage(idx);
    await page.evaluate(() => { const D = window.__pp.arc.game._dbg, b = D.mons.find(m => m.boss) || D.M.bossAt; D.me.x = b.x + 1; D.me.y = b.y + 7; });
    await run(0.4); console.log(' ', id, 'tile px (FX.Tz) at DPR ' + dpr + ':', await page.evaluate(() => { const FX = window.__pp.arc.game._dbg.FD.FX; return FX && FX.Tz ? +FX.Tz().toFixed(2) : null; })); if (want('enter')) await shot(id, 'enter'); await gtime(1.6); if (want('enter')) await shot(id, 'enter-2'); await gtime(4); await shot(id, 'awake'); if (want('perf')) PF.idle = await perf(3);
    let r;
    if (id === 'tammor') {
      r = await force(id, 'beat', 200); console.log(' ', id, 'beat', JSON.stringify(r)); await until("M.ph && M.ph.slots.some(s => s.p && !s.fired && s.kind === 'ring' && s.p.t < 0.42 && s.p.t > 0.15)", 12); await shot(id, 'windup-planted'); if (want('perf')) PF.beat = await perf(3);
      await until('M.slam > 0.85', 4); await shot(id, 'strike-recoil'); await gtime(0.15); await shot(id, 'strike-after'); await idleNow(id);
      if (want('silence')) { r = await force(id, 'silence', 200); await until('M.exposed && M.hush > 0.85', 14); await shot(id, 'silence-still'); await gtime(0.5); await shot(id, 'silence-still-2'); await idleNow(id); }
      await ev('D.hitMon(b, 1000, { flat: true, viaProxy: true });'); await run(0.05); await shot(id, 'hit');
      if (want('falter')) { await ev("b.stunT = 2.4; M.stunKind = 'falter'; M.wasStun = true;"); await gtime(0.8); await shot(id, 'falter'); await ev('b.stunT = 0;'); await gtime(1.2); }
      if (want('p2')) { await ev('b.hp = b.maxhp * 0.45;'); await gtime(2.5); r = await force(id, 'beat', 200); await until("M.rear > 0.6", 14); await shot(id, 'cone-windup'); if (want('perf')) PF.cone = await perf(3); await idleNow(id); }
      await ev('b.under = false; D.hitMon(b, 1e12, { flat: true });'); await run(0.3); await gtime(0.6); await shot(id, 'death-1'); await gtime(1.4); await shot(id, 'death-2'); await gtime(1.8); await shot(id, 'death-3'); }
    if (id === 'veyra') {
      r = await force(id, 'antiphon', 200); console.log(' ', id, 'antiphon', JSON.stringify(r)); await until('M.inf > 0.25 && M.inf < 0.6', 6); await shot(id, 'sac-filling'); await until('M.P && M.inf > 0.95 && M.P.t > 1.4', 8); await shot(id, 'windup-sac-full'); if (want('perf')) PF.antiphon = await perf(3);
      await until('M.P && M.P.steps[0].done', 8); await gtime(0.15); await shot(id, 'lane-1-sung'); await idleNow(id);
      if (want('drop')) { r = await force(id, 'drop', 200); await until("M.Dr && M.Dr.st === 'fall' && M.Dr.t > 0.3", 10); await shot(id, 'drop-fall'); await until("b.act === 'land'", 4); await run(0.05); await shot(id, 'landing'); await gtime(1.6); await shot(id, 'sprawled-rising'); await idleNow(id); }
      await ev('D.hitMon(b, 1000, { flat: true, viaProxy: true });'); await run(0.05); await shot(id, 'hit');
      if (want('p2')) { await ev('b.hp = b.maxhp * 0.45;'); await gtime(5); await shot(id, 'phase2'); r = await force(id, 'cone', 200); await until("M.Cn && M.Cn.st === 'wind' && M.Cn.t > M.Cn.wind * 0.7", 10); await shot(id, 'cone-windup'); if (want('perf')) PF.cone = await perf(3); await idleNow(id); }
      await ev('b.under = false; D.hitMon(b, 1e12, { flat: true });'); await run(0.3); await gtime(1.0); await shot(id, 'death-1'); await gtime(1.4); await shot(id, 'death-2'); await gtime(2.2); await shot(id, 'death-3'); }
    if (id === 'heart') {
      r = await force(id, 'measure', 200); console.log(' ', id, 'measure', JSON.stringify(r)); await until('M.A && M.A.beats && M.A.beats.some(x => x.p && !x.p.fired && x.p.t < 0.7 && x.p.t > 0.3)', 12); await shot(id, 'windup-measure'); if (want('perf')) PF.measure = await perf(3);
      await until('M.strike > 0.85', 4); await shot(id, 'beat-press'); await idleNow(id);
      await ev('D.hitMon(b, 1000, { flat: true, viaProxy: true });'); await run(0.05); await shot(id, 'hit');
      if (want('p2')) { await ev('b.hp = b.maxhp * 0.6;'); await gtime(3.5); r = await force(id, 'dissonance', 200); await until('M.A && M.A.echo && M.A.echo.p && !M.A.echo.p.fired && M.A.echo.p.t < 0.9', 14); await shot(id, 'dissonance-echo'); if (want('perf')) PF.dissonance = await perf(3); await idleNow(id); }
      if (want('p3')) { await ev('b.hp = b.maxhp * 0.3;'); await gtime(3.5); r = await force(id, 'chord', 200); await until("M.A && M.A.kind === 'chord' && M.A.t > 1.6", 10); await shot(id, 'chord-charge'); await until("M.A && M.A.kind === 'chord' && M.A.t > M.A.step3T + 0.4", 16); await shot(id, 'chord-step4-wait'); await until('M.A && M.A.sus', 8); await gtime(0.3); await shot(id, 'chord-pulse'); if (want('perf')) PF.chord = await perf(3); await until('b.stunT > 0', 6); await gtime(0.8); await shot(id, 'ring-open'); await ev('b.stunT = 0;'); await gtime(1); }
      await ev('b.under = false; D.hitMon(b, 1e12, { flat: true });'); await run(0.3); await gtime(0.4); await shot(id, 'death-1'); await gtime(1.8); await shot(id, 'death-2'); await gtime(2.4); await shot(id, 'death-3'); }
    console.log(' ', id, 'perf', JSON.stringify(PF)); console.log(' ', id, 'time', ((Date.now() - t0) / 1000).toFixed(0) + ' s'); console.log(' ', id, 'buffers in the fight', JSON.stringify(await buffers())); }
  if (process.env.REENTER !== '0') {
    await page.evaluate(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('choir', 0); }); await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 2400000 }); await run(1);
    console.log('after a new stage', JSON.stringify(await buffers()));
    const idx0 = await page.evaluate(id => window.__pp.RIFT_BY_ID.choir.stages.findIndex(s => s.boss === id), ids[0]); await startStage(idx0); await gtime(3);
    console.log('re-entered the boss', JSON.stringify(await buffers()));
    await page.evaluate(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('choir', 0); }); await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 2400000 }); await run(1);
    console.log('left again', JSON.stringify(await buffers())); }
  console.log('errors', errs.length, errs.slice(0, 8)); await b.close();
})();
