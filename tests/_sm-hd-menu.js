// (vNEXT HD) Samael's new body where no fight is: the Animas page (his splash, the three form cards, the round icon), the Ascension, and every way back to the old model
// (window.__HD = 0, fewer effects, a lost context, no WebGL2, a fight that begins before he is made), and that the kit's context is let go afterwards.
// usage: HTML=/abs/test.html OUT=shots/sm-hd node tests/_sm-hd-menu.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), path = require('path'), fs = require('fs');
let bad = 0; const ok = (c, s, x) => { console.log((c ? 'ok   ' : 'FAIL ') + s, x === undefined ? '' : JSON.stringify(x)); if (!c) bad++; };
(async () => {
  const OUT = path.resolve(__dirname, '..', process.env.OUT || 'shots/sm-hd'); fs.mkdirSync(OUT, { recursive: true }); const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  try {
    const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true }), errs = []; page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); page.on('console', m => { if (/warning|error/.test(m.type()) && /Samael|AF_ART|GLM/.test(m.text())) errs.push(m.text().slice(0, 300)); });
    await page.addInitScript(() => { window.__AF_GL = 1; window.__SM_GL = 1; window.__NG_GL = 1; }); await page.goto('file://' + path.resolve(process.env.HTML || 'test.html')); await page.waitForFunction(() => window.__pp, null, { timeout: 240000 });
    await page.evaluate(() => { const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.ANIMA_ORDER.forEach(a => { P.st.animas.have[a] = 3; }); P.st.animas.eq = 'aries'; });
    const t = await page.evaluate(() => { const t0 = performance.now(); window.__pp.openAnimas('aries'); return Math.round(performance.now() - t0); }); await page.waitForTimeout(1200); await page.screenshot({ path: OUT + '/menu-top.png', timeout: 300000 });
    const src = await page.evaluate(() => { const e = document.querySelector('.an-forms, .an-form'); if (e) e.scrollIntoView({ block: 'center' }); return { forms: [...document.querySelectorAll('.an-form img')].map(i => i.src.slice(0, 30)), stats: SAMAEL_HD.stats, wanted: HDSM.wanted, full: HDSM.made(0) }; }); await page.waitForTimeout(400); await page.screenshot({ path: OUT + '/menu-forms.png', timeout: 300000 });
    ok(src.full && src.stats.n >= 3 && src.forms.length === 3, 'the form cards are the new body, full level', { ms: t, n: src.stats.n, wanted: src.wanted });
    const imgs = await page.evaluate(() => [...document.querySelectorAll('.an-form img')].map(i => i.src)); imgs.forEach((s, i) => { const m = /base64,(.*)/.exec(s); if (m) fs.writeFileSync(OUT + '/card' + (i + 1) + '.jpg', Buffer.from(m[1], 'base64')); });
    const draw = f => page.evaluate(f => { const c = document.createElement('canvas'); c.width = c.height = 300; const x = c.getContext('2d'), inst = f.inst ? {} : null, G = SAMAEL_GL; let r = null; const P = Object.assign(G.idlePose(f.k || 2, 1), { yaw: 0.6 }); r = G.draw(x, { X: 150, Y: 260, K: 9, P, k: f.k || 2, inst }); const d = x.getImageData(0, 0, 300, 300).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return { hd: !!(r && r.hd), drawn: n > 2000, pts: !!(r && r.hornTips.length === 2 && r.feet.length === 4 && r.eyes.length === 2 && r.core && r.bb && r.unit > 0) }; }, f);
    let r = await draw({}); ok(r.hd && r.drawn && r.pts, 'a still: the new body and its points', r);
    await page.evaluate(() => { window.__HD = 0; }); r = await draw({}); ok(!r.hd && r.drawn && r.pts, 'window.__HD = 0: the old model', r); await page.evaluate(() => { delete window.__HD; });
    await page.evaluate(() => { window.__pp.st.lowFx = true; }); r = await draw({}); ok(!r.hd && r.drawn, 'fewer effects: the old model', r); await page.evaluate(() => { window.__pp.st.lowFx = false; });
    r = await draw({}); ok(r.hd, 'and back again', r);
    const wh = await page.evaluate(() => { const x = SAMAEL_HD.gl && SAMAEL_HD.gl.getExtension('WEBGL_lose_context'); if (!x) return 'no gl'; x.loseContext(); return SAMAEL_HD.gl.isContextLost(); }); r = await draw({}); ok(wh === true && r.drawn && r.pts, 'the context lost: he is drawn all the same', { lost: wh, r }); await page.waitForTimeout(300); r = await draw({}); ok(r.hd && r.drawn, 'and by the new body again', r);
    r = await draw({ inst: 1 }); ok(r.drawn && r.pts, 'a fight\'s first frame, nothing made ahead for it', r);
    await page.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); window.__pp.ascendCinematic('aries', 3, () => {}); }); for (const [n, s] of [['asc1', 1500], ['asc2', 3500], ['asc3', 3000]]) { await page.waitForTimeout(s); await page.screenshot({ path: OUT + '/' + n + '.png', timeout: 300000 }); }
    await page.evaluate(() => { const o = document.querySelector('.asc-ov'); if (o) o.click(); }); await page.waitForTimeout(12000); const end = await page.evaluate(() => ({ wanted: HDSM.wanted, gl: !!SAMAEL_HD.gl, bytes: HDSM.bytes(), ov: !!document.querySelector('.asc-ov') })); ok(!end.gl && !end.wanted.length && end.bytes === 0, 'the menu shut: the context, meshes and pictures are let go', end);
    ok(!errs.length, 'no errors', errs.slice(0, 4));
  } finally { await b.close(); }
  console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
