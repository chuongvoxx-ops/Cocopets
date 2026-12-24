// (HD bosses 2) Uldroth's fight on the art kit: every act, by _bel-b5-fx-shots.js's way. HTML=test.html OUT=dir ONLY=01,05 DPR=2 node tests/_belhd-uld-shots.js
// Uldroth's attack and phase effects (worker B5, v398), shot in the game on the GPU (GLM and the FGFX painter forced on the
// software rasteriser): the Jaw's gathering and torrent, the Undertow's whirlpool and burst, the bell's toll, the island
// rising, the flood, the bell breaking, a wave, the drain. The loop is stopped and each frame drawn by hand.
// usage: HTML=test-belB5.html TAG=before|after node tests/_bel-b5-fx-shots.js -> shots/bel-b5-fx-<TAG>-NN-*.png
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const TAG = process.env.TAG || 'after';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +process.env.DPR || 2, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.addInitScript(() => { window.__ULD_GL = 0; window.__NG_GL = 0; window.__AF_GL = 1; });
  if (process.env.HD === '0') await page.addInitScript(() => { window.__HD = 0; });
  await page.goto('file://' + path.resolve(__dirname, '..', process.env.HTML || 'test-belB5.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 120000 }); await page.waitForTimeout(300);
  const out = process.env.OUT || path.resolve(__dirname, '../shots'), ONLY = (process.env.ONLY || '').split(',').filter(Boolean); if (!fs.existsSync(out)) fs.mkdirSync(out);
  const WHO = (process.env.WHO || 'u,n').split(',');
  await page.evaluate(() => { const P = window.__pp; P.quickStart('Bot'); P.st.energy = 100; P.st.dlv = 10; P.st.lv10Eggs = 1; P.st.lv10Owed = 0; P.st.unlockAll = true; P.st.retro = false; });
  if (process.env.LOW) await page.evaluate(() => { window.__pp.st.lowFx = true; });
  const mem = async n => console.log('kit', n, JSON.stringify(await page.evaluate(() => { const r = AF_ART.report(); return { on: !!(window.HD && HD.on('belfry')), total: +(r.total / 1e6).toFixed(1), pictures: r.pictures, meshes: r.meshes, targets: r.targets, shadow: r.shadow, canvas: r.canvas, why: AF_ART.S.why }; }).catch(e => String(e).slice(0, 200))));
  let PRE = '', ev = null; const done = [];
  const shot = async (name, note) => { const t0 = Date.now(); if (ONLY.length && !ONLY.includes(name.slice(0, 2))) return;
    await page.evaluate(() => { window.__ULD_GL = +(window.__GLM || 0); window.__NG_GL = 1; try { AF_ART.jobs().forEach(j => j()); } catch (e) {} const { P } = window.__H; P.arc.game.draw(P.arc.ctx || document.getElementById('arcCanvas').getContext('2d')); window.__ULD_GL = 0; window.__NG_GL = 0; });
    await page.screenshot({ path: path.join(out, `${name}.png`) }); done.push([name, note]); console.log(`shot ${name} (${((Date.now() - t0) / 1000).toFixed(0)} s)`); };
  if (WHO.includes('u')) { await page.evaluate(() => { const P = window.__pp;
    const Rf = P.RIFT_BY_ID.belfry, i = Rf.stages.findIndex(s => s.boss === 'beluldroth'); P.openMap(); P.dun.setMapTab('rift', true); P.startRift('belfry', i); });
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 240000 });
  await page.evaluate(() => window.__pp.beginPlay());
  await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 240000 });
  await page.evaluate(() => { const P = window.__pp; cancelAnimationFrame(P.arc.raf); P.arc.open = false; P.arc.paused = false; window.__H = { P, G: P.arc.game, D: P.arc.game._dbg }; Math.random = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(); });
  PRE = `const { P, G, D } = window.__H, g = D.g, me = D.me, FX = D.FD.FX, S = D.FD.S, M = FX.mem, C = FX.C, UL = P.FIEND_DEFS.beluldroth.ULDROTH, b = g.boss;
    const step = (s, f) => { const t1 = g.t + s; let k = 0; while (g.t < t1 && k++ < 100000) { me.hp = D.ST.hp; me.inv = 0.2; G.update(1 / 60); if (f && f()) return true; } return false; };
    const pin = (x, y) => { me.x = x; me.y = y; me.vx = me.vy = 0; me.push = null; };
    const force = kind => { UL.test.endAct(FX, b); b.stunT = 0; b.act = 'fight'; UL.test.begin(FX, b, kind); };
    const isl = UL.test.islandsOf(FX);`;
  ev = (body, arg) => page.evaluate(([body, arg]) => (new Function('arg', 'return (async () => {' + body + '})()'))(arg), [PRE + body, arg]);
  await page.evaluate(() => { const { G, D } = window.__H; for (let k = 0; k < 600 && !D.g.boss; k++) G.update(1 / 60); });
  await ev(`pin(C.x - 6, C.y - 4); step(60, () => b.act === 'rise' && b.actT > 0.9);`); await shot('00-rise', 'rising from the sea'); await ev(`step(2);`); await shot('00b-rise', 'the call as he rises'); await ev(`pin(C.x, C.y + 4); step(60, () => b.act === 'fight'); M.idleT = 99;`);
  await ev(`pin(b.x + 1, b.y + 5); step(1.2, () => { pin(b.x + 1, b.y + 5); });`); await shot('0a-idle', 'idle');
  await ev(`pin(b.x + 1, b.y + 7); force('jaw'); step(4, () => M.A && M.A.t > 2.2);`); await shot('01-jaw-gather', 'Jaw of the Deep: the water gathers in his jaws, the throat glows');
  await ev(`step(4, () => M.A && M.A.phase === 'fire' && M.A.t > 0.3); pin(b.x + 6, b.y + 2);`); await shot('02-jaw-torrent', 'the torrent: foam, spray, mist');
  await ev(`step(5, () => !M.A); M.idleT = 99; pin(b.x - 1, b.y + 5.5); force('undertow'); step(4, () => M.A && M.A.phase === 'pull' && M.A.t > 1.9);`); await shot('03-undertow-pull', 'Undertow: the whirlpool drags inward');
  await ev(`step(4, () => M.A && M.A.phase === 'gasp' && M.A.t > 0.18); pin(b.x + 7, b.y + 4);`); await shot('04-undertow-burst', 'the point-blank burst: a dome of water');
  await ev(`step(5, () => !M.A); b.hp = b.maxhp * 0.69; step(5, () => S.phase === 2 && !(S.roarT > 0)); M.bellT = 0; M.idleT = 0; step(8, () => M.A && M.A.kind === 'bell' && M.A.i != null && M.A.t > 0.35); const s = isl[M.A.i]; pin(s.vx + 2.5, s.vy + 1.5);`); await shot('05-bell-toll', 'the Drowning Bell: the toll shock, the water starts to rise');
  await ev(`const s = isl[M.A.i]; pin(s.vx, s.vy + 0.6); step(3, () => s.want > 0.5); step(0.55); pin(s.vx + 1.5, s.vy + 2);`); await shot('06-island-rise', 'the island rises, water sheeting off it');
  await ev(`const s = isl[M.A.i]; step(14, () => { pin(s.x, s.y); return M.A && M.A.phase === 'crest' && M.A.t > 0.35; });`); await shot('07-flood', 'the flood crests: foam lines, the island a refuge');
  await ev(`step(10, () => !M.A); b.hp = b.maxhp * 0.34; step(5, () => S.phase === 3 && !(S.roarT > 0)); pin(C.x + 4, C.y - 4); step(14, () => M.A && M.A.kind === 'break' && M.A.phase === 'smash' && M.A.t > 1.75); D.banners.length = 0;`); await shot('08-bell-break', 'the bell breaks and falls: the splash');
  await ev(`step(4, () => !M.A); M.idleT = 99; force('wave'); step(0.05); const sd = M.A.side; pin(C.x + sd * 4.5, C.y + 2); step(6, () => M.waves.length && M.waves[0].d < 8.5); pin(C.x + sd * 4.5, C.y + 2);`); await shot('09-wave', 'a rolling crest over the marked half'); await mem('uldroth');
  await ev(`step(4, () => !M.A && !M.waves.length); pin(b.x + 2, b.y + 6); D.hitMon(b, b.hp * 20 + 1e6, { flat: true, pierce: true }); step(1.9);`); await shot('10-drain', 'the fall: the sea drains off the platform'); await ev(`step(2.6);`); await shot('11-fallen', 'fallen, the sun through');
  }
  if (WHO.includes('n')) {   // ---- Nhalu the Lantern Eel (20t4 / 31b8), stage 5 ----
    await page.evaluate(() => { const P = window.__pp; P.arc.open = true; P.closeArcade(true); P.st.energy = 100; const Rf = P.RIFT_BY_ID.belfry, i = Rf.stages.findIndex(s => s.boss === 'belnhalu'); P.openMap(); P.dun.setMapTab('rift', true); P.startRift('belfry', i); });
    await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 400000 }); await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 400000 });
    await page.evaluate(() => { const P = window.__pp; cancelAnimationFrame(P.arc.raf); P.arc.open = false; P.arc.paused = false; window.__H = { P, G: P.arc.game, D: P.arc.game._dbg }; });
    const PN = `const { P, G, D } = window.__H, g = D.g, me = D.me, FX = D.FD.FX, S = D.FD.S, M = FX.mem, C = FX.C, DEF = P.FIEND_DEFS.belnhalu, L = DEF.LANES, b = g.boss;
      const step = (s, f) => { const t1 = g.t + s; let k = 0; while (g.t < t1 && k++ < 100000) { me.hp = D.ST.hp; me.inv = 0.2; G.update(1 / 60); if (f && f()) return true; } return false; }; const pin = (x, y) => { me.x = x; me.y = y; me.vx = me.vy = 0; me.push = null; }; const calm = () => { if (D.banners) D.banners.length = 0; };`;
    const en = body => page.evaluate(body => (new Function('return (async () => {' + body + '})()'))(), PN + body);
    await page.evaluate(() => { const { G, D } = window.__H; for (let k = 0; k < 600 && !D.g.boss; k++) G.update(1 / 60); });
    await en(`pin(C.x + 3, C.y - 5); step(8, () => b.act !== 'enter' || M.bt > 1.3); calm();`); await shot('n0-enter', 'he comes in out of the deep');
    await en(`step(20, () => b.act !== 'enter'); pin(b.x + 2, b.y + 3); step(1.6); pin(b.x + 2.5, b.y + 2.5); calm();`); await shot('n1-swim', 'swimming');
    await en(`pin(L.laneX(C, 1), b.y + 3); DEF.force(FX, 'hunt', { lane: 1 }); step(1.9); calm();`); await shot('n2-hunt', 'Lantern Hunt');
    await en(`pin(L.laneX(C, 2) - 2, b.y + 3); step(3, () => M.lanes[1].fx > 0); step(0.2); calm();`); await shot('n3-thunder', 'Thunderwater');
    await en(`step(1.5); DEF.force(FX, 'drain', { lane: 2 }); step(16, () => { pin(C.x - 2, C.y + 7); return M.wheels[1].exposed; }); step(1.4, () => M.ac && M.ac.bite); { const f = M.sp.pts, dx = f[0][0] - f[3][0], dy = f[0][1] - f[3][1], l = Math.hypot(dx, dy); pin(b.x + dx / l * 3.6, b.y + dy / l * 3.0); } step(5, () => { me.hp = D.ST.hp; return M.ac && M.ac.bite && M.ac.bite.t > 1.9; }); calm();`); await shot('n4-bite', 'the jaw drops');
    await en(`step(3, () => M.ac && M.ac.bite && M.ac.bite.hit); step(0.12); calm();`); await shot('n5-lunge', 'the bite');
    await en(`pin(M.wheels[1].x - 2.2, M.wheels[1].y - 1.2); DEF.useWheel(FX, 1); step(0.8); calm();`); await shot('n6-drain', 'the lane drains');
    await en(`step(3.2); pin(b.x - 2.5, b.y + 1.5); calm();`); await shot('n7-beached', 'beached');
    await en(`step(9, () => !M.beach); b.hp = b.maxhp * 0.45; step(1.5); calm();`); await shot('n8-half', 'the fifty per cent'); await mem('nhalu');
    await en(`step(2.6); pin(b.x + 2, b.y + 3); for (const q of M.leeches.slice()) D.hitMon(q.m, 1e9, { flat: true }); D.hitMon(b, 1e12, { flat: true }); step(1.55); calm();`); await shot('n9-fall', 'its lanterns burst');
    await en(`step(3.4); calm();`); await shot('na-dead', 'fallen');
  }
  console.log('kit', JSON.stringify(await page.evaluate(() => ({ on: window.HD && HD.on('belfry'), mem: window.HD && HD.mem() }))));
  console.log('page errors', errors.length, errors.slice(0, 6));
  await browser.close();
})();
