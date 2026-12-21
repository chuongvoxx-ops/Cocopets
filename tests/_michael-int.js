// (v614 MI) Michael integrated: the real model (MICH_GL) drawn in a real dungeon with GL forced the whole time (as on a real GPU). Three summons
// (forms 0 / 1 / 2): the entrance, a short fight, Heavenly Judgment, the dissolve, the clean-up; frames drawn every few updates. Checks: the model
// draws in the dungeon (MICH_GL.draw true, never the cel stand-in), the spectral beasts on MICH_GL.drawSpectrals in Phase III and V, warm /
// release counts, the GPU buffers freed after each dismissal (gpuCount 0) and rebuilt on the next summon, the anchors finite and on the body
// (inside bounds()), the pet on screen, no page errors.
// usage: HTML=test.html node tests/_michael-int.js   (GPU: --allow-file-access-from-files; SwiftShader / llvmpipe: slow, counts only)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /Michael|GLM|shader|MICH/i.test(m.text()) && !/ReadPixels/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  await page.addInitScript(() => { window.__NG_GL = 1; let sd = 424242; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; });
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html')); await page.waitForFunction(() => window.__pp, null, { timeout: 900000 });
  await page.evaluate(() => { const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.st.energy = 100; P.st.dun.best = 99; P.ANIMA_ORDER.forEach(a => P.st.animas.have[a] = 3); P.st.animas.eq = 'leo'; P.st.animas.res = null; P.dun.startDungeon(3, 5); });
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 900000 }); await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 900000 });
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  const res = await page.evaluate(async () => {
    const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, AN = D.AN, MG = window.MICH_GL || MICH_GL; cancelAnimationFrame(P.arc.raf); P.arc.open = false; P.arc.paused = false; for (let k = 0; k < 30; k++) G.update(1 / 30);
    AN.kit.main.id = 'leo'; AN.kit.res = null; AN.kit.resonance = null; D.SKIP.fog = true; D.g.intro = 0; D.god = true;
    const C = { draw: 0, drawT: 0, spec: 0, specT: 0, warm: 0, rel: 0, stand: 0 };
    const wrap = (o, k, f) => { const f0 = o[k]; o[k] = function () { const r = f0.apply(this, arguments); f(r, arguments); return r; }; };
    wrap(MG, 'draw', r => { C.draw++; if (r) C.drawT++; }); wrap(MG, 'drawSpectrals', r => { C.spec++; if (r) C.specT++; }); wrap(MG, 'warm', () => C.warm++); wrap(MG, 'release', () => C.rel++);
    if (typeof Anima3D !== 'undefined') wrap(Anima3D, 'draw', (r, a) => { if (a[1] === 'leo') C.stand++; });
    const L = D.mons.filter(m => !m.dead && !m.boss).slice(0, 10); D.mons.filter(m => !L.includes(m)).forEach(m => Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300 }));
    L.forEach((m, i) => { const an = i * 2.4, r = 2.6 + (i % 4) * 0.9; Object.assign(m, { x: me.x + Math.cos(an) * r, y: me.y + Math.sin(an) * r * 0.7, hp: 1e9, maxhp: 1e9, atkCd: 99, spd: 0 }); m.hx = m.x; m.hy = m.y; });
    const ctx = P.arc.ctx || document.getElementById('arcCanvas').getContext('2d'), sleep = ms => new Promise(r => setTimeout(r, ms));
    const hold = () => { for (const m of L) { m.x = m.hx; m.y = m.hy; m.atkCd = 99; m.hp = 1e9; } me.hp = D.ST.hp; D.eshots.length = 0; };
    const NMS = ['clawFL', 'clawFR', 'clawBL', 'clawBR', 'hornTipL', 'hornTipR', 'mouth', 'serpentMouth', 'heart', 'crown', 'wing0L', 'wing3R'], o = { x: 0, y: 0, z: 0 };
    const runs = [];
    for (const k of [1, 2, 3]) {
      AN.stop(); AN.kit.main.k = k; Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null }); D.g.zoomP = 1; const c0 = Object.assign({}, C), gpu0 = MG.gpuCount(); AN.summon(); await sleep(600);   // (warm at 300 ms)
      const PQ = k === 3 ? ['charge', 'claw', 'roar', 'storm'] : [], R = { cast: [], k, gpu0, gpuMax: 0, anchorsBad: 0, anchorsOut: 0, ultPhases: {}, petOff: 0, frames: 0, t: 0 }; let t = 0, drawn = 0; const a0 = AN.S.list[0];
      while (t < 110 && AN.S.list.length) { G.update(1 / 30); hold(); t += 1 / 30; if (Math.round(t * 30) % 6 === 0) await sleep(5);   // (timers and idle callbacks run, as between real frames: the summon's warm)
        const a = AN.S.list[0]; if (a && a.mi && a.mi.ready && !a.miUlt && !a.mi.act && PQ.length) { const kd = PQ.shift(); a.life = 20; a.mi.da = 6; a.mi.cor = true; AN.mi.cast(a, kd); R.cast.push(kd); }   // (form 2: each power with the real body, the anchors checked through the charge's run, hop and aerial leap)
        else if (a && a.mi && a.mi.ready && a.life > 3 && !a.miUlt && !PQ.length && !a.mi.act) a.life = 3;   // (a short fight: then the ultimate)
        if ((Math.round(t * 30) % 5) === 0) { G.draw(ctx); drawn++; R.gpuMax = Math.max(R.gpuMax, MG.gpuCount());
          const M = AN.mi; if (a && a.miS && a.miS._mi) { const bb = MG.bounds(a.miSz, a.miS); for (const n of NMS) { if (!M.anW(a, n, o) || !isFinite(o.x + o.y + o.z)) { R.anchorsBad++; continue; } const p = M.FX.W2S(o.x, o.y, o.z), px0 = p[0], py0 = p[1], g0 = M.FX.W2S(a.x, a.y, 0.02 + (a.dropZ || 0)), dx = px0 - g0[0], dy = py0 - g0[1]; if (bb && (dx < bb.x0 - 8 || dx > bb.x1 + 8 || dy < bb.y0 - 8 || dy > bb.y1 + 8)) R.anchorsOut++; } }
          const U = M.ul && M.ul.J; if (U) { const ph = U.t < 2.6 ? 'I' : U.t < 5.4 ? 'II' : U.t < 8.4 ? 'III' : U.t < 11 ? 'IV' : U.t < 12.2 ? 'V' : 'VI'; R.ultPhases[ph] = (R.ultPhases[ph] || 0) + 1; }
          const W = ctx.canvas.width, Hh = ctx.canvas.height, pp = AN.mi.FX.W2S(me.x, me.y, 0), px = pp[0], py = pp[1]; if (px < 0 || px > W || py < 0 || py > Hh) R.petOff++; } }
      for (let i = 0; i < 20; i++) { G.update(1 / 30); hold(); } G.draw(ctx);
      R.t = +t.toFixed(1); R.frames = drawn; R.left = !AN.S.list.length; R.gpuAfter = MG.gpuCount(); for (const kk in C) R[kk] = C[kk] - c0[kk]; R.fx = AN.mi.FX.count(); R.storms = AN.mi.storms.length; void a0; runs.push(R); }
    return { runs, cv: [ctx.canvas.width, ctx.canvas.height] }; });
  console.log(JSON.stringify(res, null, 0));
  for (const R of res.runs) { ok(R.left, 'k' + R.k + ' left'); ok(R.drawT > 20 && R.stand === 0, 'k' + R.k + ' the real model draws in the dungeon (' + R.drawT + ' of ' + R.draw + ', stand-in ' + R.stand + ')'); ok(R.specT > 0, 'k' + R.k + ' spectral beasts on drawSpectrals (' + R.specT + ')');
    ok(R.gpuMax > 0 && R.gpuAfter === 0, 'k' + R.k + ' GPU buffers built (' + R.gpuMax + ') and freed after (' + R.gpuAfter + ')'); ok(R.warm >= 1 && R.rel >= 1, 'k' + R.k + ' warm / release (' + R.warm + ' / ' + R.rel + ')'); ok(R.anchorsBad === 0, 'k' + R.k + ' anchors finite'); ok(R.anchorsOut === 0, 'k' + R.k + ' anchors within bounds (' + R.anchorsOut + ' out)');
    ok(['I', 'II', 'III', 'IV', 'V', 'VI'].every(p => R.ultPhases[p] > 0), 'k' + R.k + ' every phase drawn ' + JSON.stringify(R.ultPhases)); ok(R.fx === 0 && R.storms === 0, 'k' + R.k + ' effects cleaned'); ok(R.petOff === 0, 'k' + R.k + ' the pet on screen'); }
  console.log('errors', errors.length, JSON.stringify(errors.slice(0, 6)));
  ok(!errors.length, 'no page errors');
  console.log(fails.length ? 'FAIL ' + JSON.stringify(fails) : 'PASS'); await browser.close(); process.exit(fails.length ? 1 : 0); })();
