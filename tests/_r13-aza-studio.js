// (v573 AZ) Azathoth's model alone (R13_AZA_GL.studio): poses into PNGs, for looking at the model quickly.
// HTML=/tmp/boss.html OUT=/tmp/aza node tests/_r13-aza-studio.js [k]   (k: px a tile, default 40)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/aza'; fs.mkdirSync(OUT, { recursive: true }); const K = +(process.argv[2] || 40);
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 600, height: 600 } }); const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (/Azathoth|GLM|shader/i.test(m.text())) errors.push(m.type() + ': ' + m.text().slice(0, 600)); });
  await page.addInitScript(() => { window.__AZA_GL = 1; window.__AZA_GLHQ = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp && window.R13_AZA_GL, null, { timeout: 180000 });
  const poses = {
    idle: { t: 2.0 }, inhale: { t: 3.1, inhale: 1, open: 1.3, glow: 0.5, yaw: 0.25 }, blast: { t: 4, blast: 1, open: 1.35 }, chaos: { t: 5.5, intens: 2, glow: 1 },
    strike: { t: 2.5, tent: [null, null, null, null, { k: 1, q: [-2, 6, 0.3], mode: 'strike', open: 1.3, glow: 1 }, { k: 0.8, q: [3, 7, 3], mode: 'strike', open: 1.2, glow: 1 }] },
    sweep: { t: 2.5, tent: [null, null, null, null, { k: 1, q: [-4, 8, 0], mode: 'sweep', open: 1.3, glow: 1 }, { k: 1, q: [5, 7, 0], mode: 'wind', glow: 1 }] },
    siphon: { t: 2.5, tent: [null, null, { k: 1, q: [-3, 7, 0], mode: 'hover', open: 1.2, glow: 1, gulp: 0.4 }] },
    shield: { t: 2.2, shield: 1 }, rise: { t: 1, rise: 0.45 }, dead: { t: 1, dead: 0.5 },
  };
  for (const n in poses) {
    const r = await page.evaluate(([P, K]) => { const cv = document.createElement('canvas'); cv.width = 1100; cv.height = 950; const c = cv.getContext('2d');
      const g = c.createLinearGradient(0, 0, 0, 950); g.addColorStop(0, '#120A1C'); g.addColorStop(0.6, '#2A1430'); g.addColorStop(1, '#3A2A26'); c.fillStyle = g; c.fillRect(0, 0, 1100, 950);
      c.fillStyle = '#4A3426'; c.fillRect(0, 700, 1100, 250); c.strokeStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < 1100; x += K) { c.beginPath(); c.moveTo(x, 700); c.lineTo(x, 950); c.stroke(); }
      const t0 = performance.now(); let ok = false, err = null; try { ok = window.R13_AZA_GL.studio(c, 550, 720, K, P); } catch (e) { err = String(e && e.stack || e); } const ms = performance.now() - t0;
      // and its light (the GPU painter)
      try { const F = window.R13_AZA_GL.fg(); if (F) { const Q = F.begin(c, null); window.R13_AZA_GL.light(Q, Object.assign({ t: 2 }, P), 550, 720, K, 'air'); F.flush(c); } } catch (e) { err = (err || '') + ' light: ' + e; }
      return { ok, ms: Math.round(ms), err, png: cv.toDataURL('image/png'), info: window.R13_AZA_GL.info() }; }, [poses[n], K]);
    fs.writeFileSync(`${OUT}/studio-${n}.png`, Buffer.from(r.png.split(',')[1], 'base64')); console.log(n, r.ok, r.ms + 'ms', r.err || '', JSON.stringify(r.info));
  }
  // the 2D picture (no WebGL)
  const r2 = await page.evaluate(K => { const cv = document.createElement('canvas'); cv.width = 1100; cv.height = 950; const c = cv.getContext('2d'); c.fillStyle = '#1A1020'; c.fillRect(0, 0, 1100, 950); window.R13_AZA_GL.draw2D(c, { t: 2 }, 550, 720, K); return cv.toDataURL('image/png'); }, K);
  fs.writeFileSync(`${OUT}/studio-2d.png`, Buffer.from(r2.split(',')[1], 'base64'));
  console.log('errors', errors.length, errors.slice(0, 6)); await b.close();
})();
