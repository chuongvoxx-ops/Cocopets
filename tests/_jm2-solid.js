// (v496 JM) Is the serpent drawn solid in the NORMAL game loop? A real dungeon, a real summon (AN.summon, the button's own call), the
// GPU model forced on SwiftShader at full resolution (__JM_GL / __NG_GL / __JM_GLHQ: what a real GPU gets). Fast-forwards to combat-ready
// (the anima in 'fight', S.enter = 1), then lets the page's own requestAnimationFrame loop run and captures consecutive frames. Per frame:
// a.alpha, S.alpha / enter / dissolve / nucleusAlpha, and every GL image the model composites (GLM.render wrapped): how many of its
// covered pixels are fully opaque vs partly transparent. usage: HTML=x.html ID=aquarius|virgo OUT=dir node tests/_jm2-solid.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const ID = process.env.ID || 'aquarius', OUTD = process.env.OUT || '/tmp/jmsolid', N = +(process.env.N || 3); fs.mkdirSync(OUTD, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.__NG_GL = 1; window.__JM_GL = 1; window.__JM_GLHQ = 1; window.__GB_GLHQ = 1; let sd = 424242; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; });
  await page.goto('file://' + path.resolve(process.env.HTML)); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  await page.evaluate(([id, off]) => { const P = window.__pp; P.quickStart('Bot'); if (off) P.st.retro = false;   /* FLOFF: the old-film look (grey wash, grain, vignette, lens fringe) off, as the setting does */ P.st.unlockAll = true; P.st.energy = 100; P.ANIMA_ORDER.forEach(a => P.st.animas.have[a] = 3); P.st.animas.eq = id; P.st.animas.res = null; P.dun.startDungeon(3, 5); }, [ID, !!process.env.FLOFF]);
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 300000 }); await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 300000 });
  // warm the model, summon, fast-forward the game (its own update) to combat-ready; the pet kept alive
  const st = await page.evaluate(id => { const P = window.__pp, G = P.arc.game, D = G._dbg, AN = D.AN, me = D.me; const keep = () => { me.hp = D.ST.hp; };
    for (const M of [window.JORM_GL, window.GABRIEL_GL]) try { if (M && M.warm) { M.warm(); for (let i = 0; i < 800 && !M.ready(); i++) M.step && M.step(60); } } catch (e) {}
    D.SKIP.fog = true; D.g.intro = 0; AN.kit.main.k = 3; Object.assign(AN.S, { used: false, gauge: 1 }); AN.summon();
    let a = null; for (let i = 0; i < 30 * 12; i++) { keep(); G.update(1 / 30); a = AN.S.list[0]; if (a && a.st === 'fight' && (!a.jmS || a.jmS.enter >= 0.999) && i > 30 * 5) break; }
    window.__keep = setInterval(keep, 50);
    return a ? { st: a.st, id: a.id, enter: a.jmS ? a.jmS.enter : null } : null; }, ID);
  console.log('ready', JSON.stringify(st));
  // wrap the GL renderer: alpha census of each image the model composites this frame
  await page.evaluate(() => { const D0 = CanvasRenderingContext2D.prototype.drawImage; window.__cap = [];
    CanvasRenderingContext2D.prototype.drawImage = function (src) { try { if (window.__capOn && !window.__capIn && src instanceof HTMLCanvasElement && src.width * src.height > 20000 && (src.getContext('webgl2') || src.getContext('webgl'))) { window.__capIn = 1;
      const W = arguments.length >= 9 ? arguments[3] : src.width, H = arguments.length >= 9 ? arguments[4] : src.height, t = document.createElement('canvas'); t.width = W; t.height = H; const g = t.getContext('2d'); g.drawImage(src, 0, 0, W, H, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data; let n = 0, part = 0, full = 0;
      for (let i = 3; i < d.length; i += 4) { if (d[i] > 8) { n++; if (d[i] < 235) part++; else full++; } } window.__capIn = 0;
      window.__cap.push({ W, H, cover: n, opaque: +(full / Math.max(1, n)).toFixed(3), partial: +(part / Math.max(1, n)).toFixed(3), gA: +this.globalAlpha.toFixed(3), op: this.globalCompositeOperation, filt: this.filter }); } } catch (e) { window.__capIn = 0; window.__cap.push({ err: e.message }); }
      return D0.apply(this, arguments); }; });
  for (let f = 0; f < N; f++) {
    await page.evaluate(() => { window.__cap.length = 0; window.__capOn = 1; });
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));   // (two frames of the page's own loop)
    const info = await page.evaluate(() => { window.__capOn = 0; const AN = window.__pp.arc.game._dbg.AN, a = AN.S.list[0], S = a && a.jmS || {};
      return { st: a && a.st, aAlpha: a && +a.alpha.toFixed(3), S_alpha: S.alpha, enter: S.enter, dissolve: S.dissolve, nucleusAlpha: S.nucleusAlpha, wScale: S.wScale, jmGL: !!(window.JORM_GL && window.JORM_GL.ok()), imgs: window.__cap.slice(0, 6) }; });
    const fp = `${OUTD}/${ID}${process.env.FLOFF ? '-floff' : ''}-${f}.png`; await page.screenshot({ path: fp, timeout: 300000 }); console.log('frame', fp, JSON.stringify(info));
  }
  console.log('errors', JSON.stringify(errors.slice(0, 5))); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
