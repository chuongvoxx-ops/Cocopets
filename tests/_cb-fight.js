// (v481 CB) The Sea of Fallen Colours' bosses in their fights at DPR 3 (390 x 844): the GPU models and their marks (window.__AUR_GL = 1
// on a software rasteriser) or the 2D ones (GL=0); each boss woken, its acts forced in turn, a shot at each tell's wind-up, a blow, its
// stuns, its phases, its death; load-independent counters in the busiest moments (FGFX passes and quads, the model's draw calls and
// triangles; frame ms only as SwiftShader's), and the GPU buffers left after the stage is let go and after a re-entry.
// -> OUT/fight-<gpu|2d>[-low]-<boss>-<n>-<what>.png   usage: HTML=... [GL=0] [LOW=1] [DPR=3] [OUT=dir] [REENTER=0] node tests/_cb-fight.js grisaille xelvara chromatica
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT ? path.resolve(process.env.OUT) : path.resolve(__dirname, '../shots/v481-CB'); fs.mkdirSync(OUT, { recursive: true });
const gl = process.env.GL !== '0', low = process.env.LOW === '1', dpr = +(process.env.DPR || 3), tag = (gl ? 'gpu' : '2d') + (low ? '-low' : '');
(async () => { const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr, hasTouch: true }); page.setDefaultTimeout(2400000); const errs = []; page.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (/Grisaille|Xelvara|Chromatica|COL3|GLM|Nidhogg GFX/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  await page.goto('file://' + path.resolve(process.env.HTML)); await page.waitForFunction(() => window.__pp, null, { timeout: 300000 }); await page.waitForTimeout(300);
  await page.evaluate(([gl, low]) => { const P = window.__pp; window.__AUR_GL = gl ? 1 : 0; if (gl) window.__NG_GL = 1; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 92; P.st.dun.best = 140; for (const id of ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon', 'basilica']) P.riftState().seals[id] = 1;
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
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['grisaille'], RIFT = 'colours', IDLE = { grisaille: 'sit', xelvara: 'drift', chromatica: 'hover' };
  const startStage = async idx => { await page.evaluate(idx => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('colours', idx); }, idx);
    await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 2400000 }); await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await run(0.3); };
  const buffers = () => page.evaluate(() => { const P = window.__pp, MD = P.FIEND_DEFS.grisaille.MODEL; return MD && MD.kit ? { buffers: MD.kit.stats().buffers, pics: MD.kit.stats().pics, glmMeshes: MD.kit.stats().models.filter(q => /Grisaille|Xelvara|Chromatica/.test(q.name)).map(q => q.name + ':' + (q.built ? 'built' : '-')) } : null; });
  const until = (cond, secs) => page.evaluate(async ([cond, secs]) => { const D = window.__pp.arc.game._dbg, b = D.g.boss, M = D.FD.FX.mem, f = new Function('D', 'b', 'M', 'FX', 'return ' + cond), g0 = D.g.t, w0 = performance.now(); while (D.g.t - g0 < secs && performance.now() - w0 < secs * 20000) { if (f(D, b, M, D.FD.FX)) return true; await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; } return false; }, [cond, secs]);
  const ev = (fn, arg) => page.evaluate(new Function('arg', 'const P = window.__pp, D = P.arc.game._dbg, b = D.g.boss, M = D.FD.FX.mem, FX = D.FD.FX; ' + fn), arg);
  const force = (id, act, secs, key) => page.evaluate(async ([act, secs, idle, key]) => { const D = window.__pp.arc.game._dbg, b = D.g.boss, M = D.FD.FX.mem, t0 = performance.now();
      while (performance.now() - t0 < secs * 1000) { await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; if (b.stunT > 0) b.stunT = 0; if (b.act === act) return { ok: true, act: b.act }; M[key] = act; if (b.act === idle) b.actT = 99; if (Math.hypot(D.me.x - b.x, D.me.y - b.y) > 9) { D.me.x = b.x + 2; D.me.y = b.y + 5.5; } }
      return { ok: false, act: b.act }; }, [act, secs, IDLE[id], key || 'nextAct']);
  const idleNow = id => page.evaluate(async idle => { const D = window.__pp.arc.game._dbg, b = D.g.boss, w0 = performance.now(); while (performance.now() - w0 < 240000 && b.act !== idle) { await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; b.stunT = 0; } }, IDLE[id]);
  for (const id of ids) { k = 0; const t0 = Date.now(), PF = {};
    const idx = await page.evaluate(([id, R]) => window.__pp.RIFT_BY_ID[R].stages.findIndex(s => s.boss === id), [id, RIFT]); await startStage(idx);
    await page.evaluate(() => { const D = window.__pp.arc.game._dbg, b = D.mons.find(m => m.boss) || D.M.bossAt; D.me.x = b.x + 1; D.me.y = b.y + 7; });
    await run(0.4); await shot(id, 'enter'); await gtime(1.6); await shot(id, 'enter-2'); await gtime(4); await shot(id, 'awake'); PF.idle = await perf(3);
    let r;
    if (id === 'grisaille') {
      r = await force(id, 'crush', 200); console.log(' ', id, 'crush', JSON.stringify(r)); await until("M.cr && M.cr.state === 'shown' && M.cr.age - M.cr.t0 > M.cr.wait * 0.55", 10); await shot(id, 'crush-tell'); PF.crush = await perf(3);
      await until("M.cr && M.cr.sn && M.cr.sn.state === 'shown'", 8); await gtime(0.25); await shot(id, 'snip-tell'); await until("M.cr && M.cr.state === 'stuck'", 6); await shot(id, 'claw-stuck'); await idleNow(id);
      r = await force(id, 'drain', 200); await until("M.dr && M.dr.state === 'spread'", 8); await gtime(0.5); await shot(id, 'drain-spread'); await until("M.dr && M.dr.state === 'drain'", 6); await gtime(0.6); await shot(id, 'drain'); await idleNow(id);
      r = await force(id, 'beams', 200); await until("M.bm && M.bm.state === 'shown' && M.bm.age - M.bm.t0 > M.bm.show * 0.6", 8); await shot(id, 'beams-tell'); await until("M.bm && M.bm.state === 'fire'", 6); await gtime(0.1); await shot(id, 'beams-fire'); PF.beams = await perf(3); await idleNow(id);
      r = await force(id, 'theft', 200); await until("M.th && M.th.state === 'drink' && M.th.lit >= 3", 12); await shot(id, 'theft-drink');
      await ev("const d = P.FIEND_DEFS.grisaille; for (let i = 0; i < 20 && M.th && !M.th.done; i++) d.onWeakHit(FX, 'shell');"); await gtime(0.5); await shot(id, 'cracked-heart'); await gtime(1); await ev('b.stunT = 0;'); await idleNow(id);
      await ev('D.hitMon(b, 1000, { flat: true, viaProxy: true });'); await run(0.05); await shot(id, 'hit');
      await ev('b.hp = b.maxhp * 0.48;'); await gtime(2.5); await shot(id, 'phase2-brood'); PF.brood = await perf(3);
      await ev('if (M.br) { M.br.killed = M.br.total; for (const q of D.mons) if (!q.boss && !q.dead) D.killMon(q); }'); await gtime(1.2); await shot(id, 'exposed'); await gtime(1); await ev('b.stunT = 0;'); await idleNow(id);
      await ev('b.under = false; D.hitMon(b, 1e12, { flat: true });'); await run(0.3); await gtime(0.4); await shot(id, 'death-1'); await gtime(1.0); await shot(id, 'death-2'); await gtime(1.0); await shot(id, 'death-3'); }
    if (id === 'xelvara') {
      r = await force(id, 'pulse', 200); console.log(' ', id, 'pulse', JSON.stringify(r)); await until("M.rp && M.rp.state === 'draw' && M.rp.t > M.rp.dur * 0.6", 10); await shot(id, 'pulse-tell'); await until('M.waves.length', 6); await gtime(0.4); await shot(id, 'pulse-wave'); PF.pulse = await perf(3); await idleNow(id);
      for (const [col, nm] of [[0, 'amber-comets'], [1, 'cyan-beams'], [2, 'white-orb']]) { await ev('M.nextCol = arg;', col); r = await force(id, 'volley', 200); await until("FX.S.tele.some(s => !s.done && s.kind && s.age > s.t * 0.55) || M.orb", 12); await shot(id, nm + '-tell'); if (col === 0) PF.comets = await perf(3); await until('M.beams.length || (M.orb && M.orb.state === "hunt") || FX.S.tele.some(s => s.kind === "comet" && s.age > s.t * 0.7)', 8); await gtime(0.1); await shot(id, nm + '-fire'); if (col === 1) PF.beams = await perf(3); await idleNow(id); }
      r = await force(id, 'slam', 200); await until("FX.S.tele.some(s => s.kind === 'lane' && !s.done && s.age > s.t * 0.6)", 10); await shot(id, 'slam-tell'); await until('M.cracks.length', 6); await shot(id, 'slam-strike'); await idleNow(id);
      await ev('D.hitMon(b, 1000, { flat: true, viaProxy: true });'); await run(0.05); await shot(id, 'hit');
      await ev("b.stunT = 4; M.stunKind = 'overload'; M.stunWas = 'overload';"); await gtime(1.6); await shot(id, 'overload-rest'); await ev('b.stunT = 0;'); await gtime(1.5);
      await ev('b.hp = b.maxhp * 0.48;'); await gtime(3); await shot(id, 'phase2-brood-sealed'); PF.brood = await perf(3);
      await ev('if (M.bd) { M.bd.killed = M.bd.total; for (const q of D.mons) if (!q.boss && !q.dead) D.killMon(q); }'); await gtime(2); await ev('b.stunT = 0;'); await idleNow(id);
      await ev('b.under = false; D.hitMon(b, 1e12, { flat: true });'); await run(0.3); await gtime(0.4); await shot(id, 'death-1'); await gtime(1.1); await shot(id, 'death-2'); await gtime(1.1); await shot(id, 'death-3'); }
    if (id === 'chromatica') {
      r = await force(id, 'cut', 200, 'nextSig'); console.log(' ', id, 'cut', JSON.stringify(r)); await until("FX.S.tele.some(s => s.kind === 'band' && s.age > s.t * 0.6)", 10); await shot(id, 'cut-band'); PF.cut = await perf(3); await until("M.rs.some(r => r.st === 'strike' || r.st === 'ret')", 6); await gtime(0.15); await shot(id, 'cut-sweep'); await idleNow(id);
      r = await force(id, 'drops', 200, 'nextSig'); await until("FX.S.tele.some(s => s.kind === 'drop' && s.age > s.t * 0.6)", 10); await shot(id, 'drops-falling'); await gtime(1.2); await shot(id, 'pools'); await idleNow(id);
      await ev('D.hitMon(b, 1000, { flat: true, viaProxy: true });'); await run(0.05); await shot(id, 'hit');
      await ev('b.hp = b.maxhp * 0.66;'); await gtime(3); await shot(id, 'phase2'); r = await force(id, 'burden', 200, 'nextSig'); await until('M.bur && M.bur.t > 2', 12); await shot(id, 'burden-mark'); PF.burden = await perf(3); await ev('M.bur = null;'); await idleNow(id);
      await ev("b.stunT = 5; M.why = 'eye'; M.eye = 1;"); await gtime(1); await shot(id, 'eye-bared'); await ev('b.stunT = 0;'); await gtime(1.5);
      await ev('b.hp = b.maxhp * 0.32;'); await gtime(3); r = await force(id, 'conj', 200, 'nextSig'); await until('M.cj && M.cj.t > 3.4', 14); await shot(id, 'conj-ring'); PF.conj = await perf(3); await until('M.cj && M.cj.t > 10.6', 14); await shot(id, 'conj-beam-tell'); await idleNow(id);
      await ev('b.under = false; D.hitMon(b, 1e12, { flat: true });'); await run(0.3); await gtime(0.6); await shot(id, 'death-1'); await gtime(1.4); await shot(id, 'death-2'); await gtime(1.6); await shot(id, 'death-3'); }
    console.log(' ', id, 'perf', JSON.stringify(PF)); console.log(' ', id, 'time', ((Date.now() - t0) / 1000).toFixed(0) + ' s'); console.log(' ', id, 'buffers in the fight', JSON.stringify(await buffers())); }
  if (process.env.REENTER !== '0') {
    await page.evaluate(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('colours', 0); }); await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 2400000 }); await run(1);
    console.log('after a new stage', JSON.stringify(await buffers()));
    const idx0 = await page.evaluate(id => window.__pp.RIFT_BY_ID.colours.stages.findIndex(s => s.boss === id), ids[0]); await startStage(idx0); await gtime(3);
    console.log('re-entered the boss', JSON.stringify(await buffers()));
    await page.evaluate(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('colours', 0); }); await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 2400000 }); await run(1);
    console.log('left again', JSON.stringify(await buffers())); }
  console.log('errors', errs.length, errs.slice(0, 8)); await b.close();
})();
