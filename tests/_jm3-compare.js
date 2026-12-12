// (v498 JM) Jörmungandr beside Belial (Taurus) in a real fight, iPhone-like: 390x844 at 3x (the game caps its canvas to the quality's
// ratio), visual quality Balanced (GQ level 1, as the user's 'B'), GPU models forced on (SwiftShader standing in for the GPU) at full
// resolution, the film look on (the default) or off (FLOFF=1). Per anima: its GL pass size against its box on screen (the effective
// resolution), the detail level, calls and triangles; a screenshot and a crop round the model.
// usage: HTML=x.html ID=aquarius|taurus [FLOFF=1] [GQ=balanced|high|perf] OUT=dir TAG=name node tests/_jm3-compare.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const ID = process.env.ID || 'aquarius', OUTD = process.env.OUT || '/tmp/jm3', TAG = process.env.TAG || ''; fs.mkdirSync(OUTD, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  if (process.env.REST) await page.addInitScript(() => { window.__REST = 1; });
  await page.addInitScript(() => { window.__NG_GL = 1; window.__JM_GL = 1; window.__BL_GL = 1; window.__JM_GLHQ = 1; window.__BL_GLHQ = 1; let sd = 424242; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; });
  await page.goto('file://' + path.resolve(process.env.HTML)); await page.waitForFunction(() => window.__pp, null, { timeout: 300000 });
  await page.evaluate(([id, off, gq]) => { const P = window.__pp; P.quickStart('Bot'); if (off) P.st.retro = false; P.st.gq = gq; P.st.unlockAll = true; P.st.energy = 100; P.ANIMA_ORDER.forEach(a => P.st.animas.have[a] = 3); P.st.animas.eq = id; P.st.animas.res = null; P.dun.startDungeon(3, 5); }, [ID, !!process.env.FLOFF, process.env.GQ || 'balanced']);
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 300000 }); await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 300000 });
  const st = await page.evaluate(() => { const P = window.__pp, G = P.arc.game, D = G._dbg, AN = D.AN, me = D.me; const keep = () => { me.hp = D.ST.hp; };
    for (const M of [window.JORM_GL, window.BELIAL_GL]) try { if (M && M.warm) { M.warm(); for (let i = 0; i < 800 && !(M.ready ? M.ready() : M.ensure && M.ensure()); i++) M.step && M.step(60); } } catch (e) {}
    if (window.__REST) D.mons.forEach((m, i) => Object.assign(m, { x: me.x + 200 + i, y: me.y + 200, hx: me.x + 200 + i, hy: me.y + 200, spd: 0, atkCd: 99, dmg: 0, hp: 1e7, maxhp: 1e7 }));   // (REST=1: no quarry near (alive, far away): it settles)
    D.SKIP.fog = true; D.g.intro = 0; AN.kit.main.k = 3; Object.assign(AN.S, { used: false, gauge: 1 }); AN.summon();
    let a = null; for (let i = 0; i < 30 * 12; i++) { keep(); if (window.__REST && a && a.jr) a.jr.gap = 1e9; G.update(1 / 30); a = AN.S.list[0]; if (a && a.st === 'fight' && (!a.jmS || a.jmS.enter >= 0.999) && i > 30 * 6) break; }
    if (window.__REST) { a.life = 40; for (let i = 0; i < 30 * 8; i++) { keep(); if (a.jr) a.jr.gap = 1e9; for (const m of D.mons) m.atkCd = 99; G.update(1 / 30); } window.__gap = setInterval(() => { if (a.jr) a.jr.gap = 1e9; a.life = 40; }, 30); }
    window.__keep = setInterval(keep, 50); return a ? { st: a.st, id: a.id } : null; });
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
  const info = await page.evaluate(id => { const P = window.__pp, D = P.arc.game._dbg, a = D.AN.S.list[0], gnd = a.jmS ? [a.jmS.ground, a.jmS.wingShape, a.jmS.speed] : null, M = id === 'aquarius' ? window.JORM_GL : window.BELIAL_GL, S = M.STATS, cv = document.querySelector('canvas#arcCanvas') || document.querySelector('canvas');
    const bb = id === 'aquarius' ? (a.jmOut && a.jmOut.bb) : (a.blOut && a.blOut.r && a.blOut.r.bb), tf = cv.getContext('2d').getTransform();
    return { id, gq: P.st.gq, retro: P.st.retro !== false, canvasPx: [cv.width, cv.height], cssPx: [cv.clientWidth, cv.clientHeight], tf: tf.a, RESk: M.RES && M.RES.k, W: S.W, H: S.H, calls: S.calls, tris: S.tris, passes: S.passes, items: S.items,
      bb: bb ? bb.map(v => Math.round(v)) : null, lod: id === 'aquarius' && a.jmOut ? a.jmOut.lod : null, effRes: bb ? +(S.W / ((bb[2] - bb[0]) * tf.a)).toFixed(3) : null, unit: id === 'aquarius' && a.jmOut ? +a.jmOut.unit.toFixed(2) : null, x: a.x, y: a.y, gnd }; }, ID);
  console.log('info', JSON.stringify(info));
  const fp = `${OUTD}/${ID}${TAG}.png`; await page.screenshot({ path: fp, timeout: 300000 }); console.log('shot', fp);
  if (info.bb) { const r = await page.evaluate(() => { const cv = document.querySelector('canvas#arcCanvas') || document.querySelector('canvas'), b = cv.getBoundingClientRect(); return { x: b.left, y: b.top, sx: b.width / cv.width }; });
    console.log('crop', JSON.stringify({ x: r.x + info.bb[0] * r.sx, y: r.y + info.bb[1] * r.sx, w: (info.bb[2] - info.bb[0]) * r.sx, h: (info.bb[3] - info.bb[1]) * r.sx })); }
  // STRIP=n: the pet runs a figure of eight (the game's own update), the serpent follows; n normal frames 0.3 s apart
  for (let f = 0; f < +(process.env.STRIP || 0); f++) {
    await page.evaluate(() => { const D = window.__pp.arc.game._dbg, G = window.__pp.arc.game, me = D.me, B = window.__S3 || (window.__S3 = { t: 0, c0: me.x, c1: me.y });
      for (let q = 0; q < 9; q++) { B.t += 1 / 30; me.x = B.c0 + 3.6 * Math.sin(0.85 * B.t); me.y = B.c1 + 1.7 * Math.sin(1.7 * B.t); me.hp = D.ST.hp; G.update(1 / 30); } });
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const sp = `${OUTD}/${ID}${TAG}-strip${f}.png`; await page.screenshot({ path: sp, timeout: 300000 }); console.log('strip', sp); }
  console.log('errors', JSON.stringify(errors.slice(0, 5))); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
