// (v561 WP) a gallery of the fifty weapons' 3D models (WEAPON_GL.render2), two rows of five per family: a visual check.
// usage: HTML=test.html OUT=/abs/out.png [FAM=bs] [SIZE=180] [OPEN=0] node tests/_wp-gallery.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const S = +(process.env.SIZE || 180), fams = (process.env.FAM || 'bs,cl,dd,sp,sa').split(',');
  const page = await browser.newPage({ viewport: { width: S * 5 + 20, height: (S + 26) * 2 * fams.length + 20 }, deviceScaleFactor: 1 });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (/shader|ERROR|Weapon GL|GLM/i.test(m.text())) errors.push(m.text().slice(0, 500)); });
  await page.addInitScript(() => { window.__WP_GL = 1; window.__NG_GL = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const r = await page.evaluate(([S, fams, open]) => {
    const G = self.WEAPON_GL, W = self.WEAPONS; if (!G.usable()) return 'no gl';
    const cv = document.createElement('canvas'); cv.width = S * 5 + 20; cv.height = (S + 26) * 2 * fams.length + 20; Object.assign(cv.style, { position: 'fixed', left: '0', top: '0', zIndex: 99999 }); document.body.appendChild(cv); const c = cv.getContext('2d');
    c.fillStyle = '#101428'; c.fillRect(0, 0, cv.width, cv.height); const t0 = performance.now(), info = [];
    fams.forEach((f, fi) => W.DEFS.filter(d => d.f === f).forEach((d, i) => { const x = 10 + (i % 5) * S, y = 10 + (fi * 2 + (i / 5 | 0)) * (S + 26);
      const r = G.render2(d, S, S, { open: open, glow: 0 }); if (r) c.drawImage(r, x, y); c.fillStyle = '#E8DCC0'; c.font = '13px serif'; c.textAlign = 'center'; c.fillText(d.s + '★ ' + d.name, x + S / 2, y + S + 16); const M = G.build(d); info.push([d.id, M.tris]); }));
    return { ms: Math.round(performance.now() - t0), stats: G.STATS, tris: info };
  }, [S, fams, +(process.env.OPEN || 0)]);
  console.log(JSON.stringify(r).slice(0, 1500)); if (process.env.OUT) await page.screenshot({ path: process.env.OUT });
  console.log('errors', errors.length, errors.slice(0, 5)); await browser.close(); process.exit(errors.length ? 1 : 0);
})();
