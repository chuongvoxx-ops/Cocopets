// (v554 LM) Leviathan studio: LEVI_GL (02fa) drawn on SwiftShader at full resolution (__LV_GLHQ) in the concept sheet's views (side,
// three-quarter front, three-quarter rear, front, rear), the Glacial Oracle close up, and a motion strip (a persistent pose stepped through
// time: a turn, a dive, a rise, the oracle's gestures, so the model's springs and secondary motion show). Also prints the model's numbers
// (triangles, vertices, items, build ms, draw ms at a fight-like size) and checks the GPU buffers go back to 0 after LEVI_GL.free().
// usage: HTML=/abs/build.html node tests/_lm-levi.js [out dir] [tag]   -> <out>/<tag>-views.png, <tag>-oracle.png, <tag>-motion.png
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const OUT = path.resolve(process.argv[2] || '/home/claude/work/levi/lm'), TAG = process.argv[3] || 'after'; fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /Levi|GLM|shader/i.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  await page.addInitScript(() => { window.__LV_GL = 1; window.__LV_GLHQ = 1; });
  await page.goto('file://' + path.resolve(process.env.HTML));
  await page.waitForFunction(() => window.__pp, null, { timeout: 120000 }); await page.waitForTimeout(500);
  const info = await page.evaluate(() => { const L = window.LEVI_GL, t0 = performance.now(); const ok = L.ensure(); const ms = performance.now() - t0, t1 = performance.now(); L.ensure(1); return { ok, ms, msCloseup: performance.now() - t1, i: L.info() }; }); // (v559 LM2: ensure(1) builds the close-up Oracle too)
  console.log('build', JSON.stringify(info));
  // the shader compiles in the background on SwiftShader (minutes): draw until a picture comes back
  const warm = await page.evaluate(async () => { const L = window.LEVI_GL, cv = document.createElement('canvas'); cv.width = 400; cv.height = 300; const c = cv.getContext('2d'), t0 = performance.now();
    for (let i = 0; i < 700; i++) { c.clearRect(0, 0, 400, 300); const P = L.idlePose(3, 1); L.draw(c, { X: 200, Y: 220, K: 10, P, k: 3 }); const d = c.getImageData(0, 0, 400, 300).data; let n = 0; for (let j = 3; j < d.length; j += 16) if (d[j] > 0) n++; if (n > 50) return { ok: true, s: (performance.now() - t0) / 1000 }; await new Promise(r => setTimeout(r, 1500)); }
    return { ok: false, s: (performance.now() - t0) / 1000 }; });
  console.log('warm', JSON.stringify(warm));
  const save = async (name, url) => { fs.writeFileSync(path.join(OUT, name), Buffer.from(url.split(',')[1], 'base64')); console.log('wrote', path.join(OUT, name)); };
  // the views sheet: each view drawn on its own canvas (kept small: SwiftShader), checked for pixels, laid on the sheet
  const views = await page.evaluate(() => {
    const L = window.LEVI_GL, W = 1500, H = 900, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1530'); g.addColorStop(1, '#1d2f55'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const V = [['side', 0, 0, 0, 900, 450, 22], ['3/4 front', 0.7, 900, 0, 600, 450, 18], ['3/4 rear', -2.35, 0, 450, 500, 450, 16], ['front', Math.PI / 2, 500, 450, 500, 450, 17], ['rear', -Math.PI / 2, 1000, 450, 500, 450, 17]];
    const out = [];
    for (const [nm, yaw, x0, y0, w, h, K] of V) { const tc = document.createElement('canvas'); tc.width = w; tc.height = h; const t2 = tc.getContext('2d'); const P = L.idlePose(3, 2.0); P.yaw = yaw; P.live = 0;
      const r = L.draw(t2, { X: w / 2, Y: h * 0.8, K, P, k: 3 }); const d = t2.getImageData(0, 0, w, h).data; let n = 0; for (let j = 3; j < d.length; j += 16) if (d[j] > 0) n++;
      c.drawImage(tc, x0, y0); c.fillStyle = '#cde'; c.font = '18px sans-serif'; c.fillText(nm, x0 + 10, y0 + 24); out.push(nm + ':' + (r ? 'ok' : 'null') + ' px' + n); }
    return { url: cv.toDataURL('image/png'), out };
  });
  console.log('views', views.out.join(' | ')); await save(TAG + '-views.png', views.url);
  // the oracle close up: anchors found small, then drawn large through a window round her (o.view)
  const ora = await page.evaluate(() => {
    const L = window.LEVI_GL, S2 = 700, dst = document.createElement('canvas'); dst.width = S2 * 2; dst.height = S2; const d = dst.getContext('2d'); d.fillStyle = '#0b1530'; d.fillRect(0, 0, dst.width, dst.height);
    const tmp = document.createElement('canvas'); tmp.width = 600; tmp.height = 500; const tc = tmp.getContext('2d');
    [[0.25, 0, 'rest'], [0.6, 1, 'gesture']].forEach(([yaw, g, nm], i) => { const mk = () => { const P = L.idlePose(3, 3.0); P.yaw = yaw; P.live = 0; if (g) { P.ora.arms = [1, 0.4]; P.ora.reach = 0.2; P.ora.open = [1, 0.6]; P.ora.sing = 0.6; P.ora.halo = 1; P.ora.snap = 1; } return P; };
      const r0 = L.draw(tc, { X: 300, Y: 400, K: 10, P: mk(), k: 3 }); if (!r0) return; const K2 = 75, f = K2 / 10, X = 0, Y = 0, hx = X + (r0.oraHead[0] - 300) * f, hy = Y + (r0.oraHead[1] - 400) * f;
      const cv = document.createElement('canvas'); cv.width = S2; cv.height = S2; const c = cv.getContext('2d'); const ox = S2 / 2 - hx, oy = S2 * 0.3 - hy;
      L.draw(c, { X: ox, Y: oy, K: K2, P: mk(), k: 3, view: [0, 0, S2, S2] }); d.drawImage(cv, i * S2, 0); d.fillStyle = '#cde'; d.font = '20px sans-serif'; d.fillText(nm, i * S2 + 12, 28); });
    return dst.toDataURL('image/png');
  });
  await save(TAG + '-oracle.png', ora);
  // (v558 LM) details: the head and mask close up, a hand at rest and a hand open (windows round the anchors, drawn large)
  const det = await page.evaluate(() => { const L = window.LEVI_GL, S2 = 560, dst = document.createElement('canvas'); dst.width = S2 * 3; dst.height = S2; const d = dst.getContext('2d'); d.fillStyle = '#0b1530'; d.fillRect(0, 0, dst.width, dst.height);
    const tmp = document.createElement('canvas'); tmp.width = 600; tmp.height = 500; const tc = tmp.getContext('2d');
    [[0.45, 0, 'head', 190, r => r.oraHead, 0.5], [0.25, 0, 'hand rest', 170, r => r.hands[0], 0.5], [0.6, 1, 'hand open', 170, r => r.hands[0], 0.5]].forEach(([yaw, g, nm, K2, anc, fy], i) => {
      const mk = () => { const P = L.idlePose(3, 3.0); P.yaw = yaw; P.live = 0; if (g) { P.ora.arms = [1, 0.4]; P.ora.reach = 0.2; P.ora.open = [1, 0.6]; P.ora.snap = 1; } else { P.ora.snap = 1; } return P; };
      const r0 = L.draw(tc, { X: 300, Y: 400, K: 10, P: mk(), k: 3 }); if (!r0) return; const f = K2 / 10, a0 = anc(r0), hx = (a0[0] - 300) * f, hy = (a0[1] - 400) * f;
      const cv = document.createElement('canvas'); cv.width = S2; cv.height = S2; const c = cv.getContext('2d');
      L.draw(c, { X: S2 / 2 - hx, Y: S2 * fy - hy, K: K2, P: mk(), k: 3, view: [0, 0, S2, S2] }); d.drawImage(cv, i * S2, 0); d.fillStyle = '#cde'; d.font = '20px sans-serif'; d.fillText(nm, i * S2 + 12, 28); });
    return dst.toDataURL('image/png'); });
  await save(TAG + '-detail.png', det);
  // (v555 LM) the oracle's motion strip: a persistent pose stepped at 30 fps through her idle clock (17 s: a hand to the halo, a palm to
  // the pet, breathing, hair ribbons rippling); 8 close-ups through a window round her
  const oms = await page.evaluate(() => { const L = window.LEVI_GL, FW = 420, N = 8, K2 = 46, cv = document.createElement('canvas'); cv.width = FW * 4; cv.height = FW * 2; const c = cv.getContext('2d'); c.fillStyle = '#0b1530'; c.fillRect(0, 0, cv.width, cv.height);
    const P = L.idlePose(3, 0); P.yaw = 0.35; P.live = 1; const tmp = document.createElement('canvas'); tmp.width = FW; tmp.height = FW; const tc = tmp.getContext('2d');
    const r0 = L.draw(tc, { X: 0, Y: 0, K: K2, P, k: 3, dry: true }); const ox = FW / 2 - r0.oraHead[0], oy = FW * 0.3 - r0.oraHead[1]; let si = 0;
    for (let f = 1; f <= 30 * 16; f++) { const t = f / 30; P.t = t; const shot = si < N && t >= 2 * (si + 1) - 1e-6; if (shot) tc.clearRect(0, 0, FW, FW);
      L.draw(tc, { X: ox, Y: oy, K: K2, P, k: 3, dry: !shot, view: [0, 0, FW, FW] }); if (shot) { c.drawImage(tmp, (si % 4) * FW, ((si / 4) | 0) * FW); c.fillStyle = '#cde'; c.font = '16px sans-serif'; c.fillText('t ' + t.toFixed(0), (si % 4) * FW + 8, ((si / 4) | 0) * FW + 20); si++; } }
    return cv.toDataURL('image/png'); });
  await save(TAG + '-oracle-motion.png', oms);
  // the rear body close up (the exposed spine, the turbines, the flukes' vents) and the fore body (reactor, fin, jaw): windows on a side view
  const rear = await page.evaluate(() => {
    const L = window.LEVI_GL, W = 900, H = 560, K = 62, CE = Math.cos(0.62), dst = document.createElement('canvas'); dst.width = W * 2; dst.height = H; const d = dst.getContext('2d'); d.fillStyle = '#0b1530'; d.fillRect(0, 0, dst.width, dst.height);
    [[-5.6, 0], [3.6, 0]].forEach(([xc, yaw], i) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); const P = L.idlePose(3, 2.0); P.yaw = yaw; P.live = 0; P.turbo = 1;
      L.draw(c, { X: W / 2 - xc * K, Y: H * 0.55 + 3.0 * CE * K, K, P, k: 3, view: [0, 0, W, H] }); d.drawImage(cv, i * W, 0); });
    return dst.toDataURL('image/png');
  });
  await save(TAG + '-rear.png', rear);
  // the motion strip: a persistent pose stepped at 30 fps; 8 frames shown
  const mot = await page.evaluate(() => {
    const L = window.LEVI_GL, FW = 560, FH = 420, N = 8, cv = document.createElement('canvas'); cv.width = FW * 4; cv.height = FH * 2; const c = cv.getContext('2d');
    const tmp = document.createElement('canvas'); tmp.width = 1400; tmp.height = 1000; const tc = tmp.getContext('2d');
    c.fillStyle = '#0b1530'; c.fillRect(0, 0, cv.width, cv.height);
    const DRY = L.draw.length >= 0 && window.__LM_DRY !== 0; const P = L.idlePose(3, 0); P.live = 1; let yaw = 0.5, bob = 0, shotsAt = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0], si = 0;
    for (let f = 0; f <= 120; f++) { const t = f / 30;
      const turn = t < 1.6 ? 1.6 * Math.sin(t / 1.6 * Math.PI) : 0; yaw += turn / 30; const vz = t > 1.6 && t < 3 ? -1.8 * Math.sin((t - 1.6) / 1.4 * Math.PI) : t >= 3 ? 1.5 * Math.sin((t - 3) / 1 * Math.PI) : 0; bob += vz / 30;
      Object.assign(P, { t, yaw, bob, swim: Math.min(1, t), wave: t * 3.5 });
      const g = t > 2.0 ? 1 : 0; P.ora.arms = [g ? (t < 2.4 ? -0.15 : 1) : 0, g ? 0.5 : 0]; P.ora.open = [g, g * 0.5]; P.ora.lean = g ? 0.15 : 0; P.jaw = t > 3 ? 1 : 0.75;
      const shot = si < N && t >= shotsAt[si] - 1e-6; if (shot) tc.clearRect(0, 0, tmp.width, tmp.height); const r = L.draw(tc, { X: 700, Y: 700, K: 34, P, k: 3, dry: !shot && !!L.info && DRY });
      if (shot) { const ix = si % 4, iy = (si / 4) | 0; c.drawImage(tmp, 140, 100, 1120, 840, ix * FW, iy * FH, FW, FH); c.fillStyle = '#cde'; c.font = '16px sans-serif'; c.fillText('t ' + t.toFixed(1) + (r ? '' : ' null'), ix * FW + 8, iy * FH + 20); si++; } }
    return cv.toDataURL('image/png');
  });
  await save(TAG + '-motion.png', mot);
  // the cel fallback (02f2 MODELS.pisces, the no-WebGL path): the three forms through AnimaArt with the GPU model turned off
  const cel = await page.evaluate(() => { const W = 1200, H = 420, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.fillStyle = '#16264a'; c.fillRect(0, 0, W, H);
    window.__LV_GL = 0; try { [1, 2, 3].forEach(k => window.__pp.AnimaArt.draw(c, 'pisces', k, 200 + (k - 1) * 400, 380, 300, 2.0 + k, {})); } finally { window.__LV_GL = 1; } return cv.toDataURL('image/png'); });
  await save(TAG + '-cel.png', cel);
  // timing at a fight-like size (K 12: the whale ~220 px long) and big (K 26)
  const tm = await page.evaluate(() => { const L = window.LEVI_GL, cv = document.createElement('canvas'); cv.width = 900; cv.height = 700; const c = cv.getContext('2d'); const res = {};
    for (const K of [12, 26]) { const P = L.idlePose(3, 0); P.yaw = 0.6; let tot = 0; for (let i = 0; i < 14; i++) { P.t = i / 30; const t0 = performance.now(); L.draw(c, { X: 450, Y: 520, K, P, k: 3 }); const dt = performance.now() - t0; if (i >= 4) tot += dt; } const I = L.info(); res['K' + K] = { msDraw: +(tot / 10).toFixed(1), items: I.items, W: I.W, H: I.H }; }
    return res; });
  console.log('timing (SwiftShader)', JSON.stringify(tm));
  const buf = await page.evaluate(() => { const L = window.LEVI_GL, cnt = () => { let n = 0; const M = L._M; for (const k in M) for (const m of [].concat(M[k])) if (m.gl) n++; return n; }; const before = cnt(); L.free(); return { before, after: cnt() }; });
  console.log('free', JSON.stringify(buf));
  console.log('errors', JSON.stringify(errors));
  await browser.close();
})();
