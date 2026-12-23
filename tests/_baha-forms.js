// v632 BF: the Thirteenth's form cards and icons are pictures of his own model, and his ascension ceremony shows it (GPU forced here).
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const path = require('path'); const OUT = process.env.SHOTDIR || '/tmp';
let ok = 0, bad = 0; const T = (n, c, x) => { c ? ok++ : bad++; console.log((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : ' ' + JSON.stringify(x))); };
(async () => { const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); p.setDefaultTimeout(200000); const errs = [], fail = []; p.on('pageerror', e => errs.push(e.message)); p.on('requestfailed', r => { if (/anima/.test(r.url())) fail.push(r.url().slice(-60)); });
  await p.addInitScript(() => { window.__BH_GL = 1; });
  await p.goto('file://' + path.resolve(__dirname, '../test.html'), { waitUntil: 'commit' }); await p.waitForFunction(() => window.__pp); await p.waitForTimeout(500);
  await p.evaluate(() => { const P = window.__pp; P.quickStart('Taro'); P.st.dun.best = 120; P.st.crystals = 9999; P.st.gems = { sapphire: 50, starstone: 50, citrine: 50 }; P.st.animas.have = { ophiuchus: 1, leo: 2 }; P.st.animas.eq = 'ophiuchus'; P.openAnimas('ophiuchus'); });
  await p.waitForTimeout(3000);
  const F = () => p.evaluate(() => [...document.querySelectorAll('.an-form img')].map(i => [i.getAttribute('src'), i.naturalWidth, i.naturalHeight]));
  const f = await F(); T('three pictures of the model, loaded', f.length === 3 && f.every((x, i) => x[0].includes('ophiuchus-form' + (i + 1) + '.webp') && x[1] === 416), f);
  await p.evaluate(() => document.querySelector('.an-forms').scrollIntoView({ block: 'center' })); await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/forms-1.png' });
  const other = await p.evaluate(() => { const A = window.__pp.AnimaPortrait; return [A.formURL('leo', 2), A.portrait('leo', 2, 104, 132, { model: 1 }).slice(0, 22), A.icon('leo', 2, 48).slice(0, 14)]; });
  T('the other Animas keep theirs', other[0] === null && other[1].startsWith('data:image/jpeg') && other[2].startsWith('data:image/png'), other);
  const warm = await p.waitForFunction(() => typeof window.BAHA_GL !== 'undefined' && window.BAHA_GL.up, null, { timeout: 180000 }).then(() => true, () => false); T('his model is built while the page is open', warm);
  await p.evaluate(() => document.querySelector('[data-go="an-asc"][data-id="ophiuchus"]').click()); await p.waitForTimeout(1200); await p.screenshot({ path: OUT + '/ceremony-a.png' }); await p.waitForTimeout(6000); await p.screenshot({ path: OUT + '/ceremony-b.png' });
  T('no page error, no missing picture', !errs.length && !fail.length, { errs, fail }); console.log(`${ok}/${ok + bad} checks passed`); await b.close(); process.exit(bad ? 1 : 0); })().catch(e => { console.error(e); process.exit(2); });
