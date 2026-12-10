// (v484 XO) Orryg in the studio: the fight's art poses painted by the fight's own draw (FIEND_DEFS.orryg.draw) outside a fight, as the GPU
// model (window.__AUR_GL = 1 on a software rasteriser) and / or the plain 2D, in two framings: 'full' (the whole of him over the north
// half of the platform: the reveal's view) and 'edge' (the gameplay camera at the north edge, 390 x 844). One page, one JIT.
// usage: HTML=... node tests/_xo-studio.js   env: MODE gl | 2d | both (gl), VIEW full | edge | both (both), POSES=0,2 (all), OUT, DPR (1), LOD, LOW=1, T (px a tile in 'full': 10)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT ? path.resolve(process.env.OUT) : path.resolve(__dirname, '../shots/v484-XO'); fs.mkdirSync(OUT, { recursive: true });
const mode = process.env.MODE || 'gl', view = process.env.VIEW || 'both', dpr = +(process.env.DPR || 1), TF = +(process.env.T || 10);
(async () => { const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const p = await b.newPage({ viewport: { width: 600, height: 520 } }); p.setDefaultTimeout(3600000); const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (/Orryg|GLM|shader|Shader|CHO3/.test(m.text())) errs.push('console: ' + m.text().slice(0, 600)); });
  await p.goto('file://' + path.resolve(process.env.HTML)); await p.waitForFunction(() => window.__pp, null, { timeout: 300000 });
  await p.evaluate(() => { window.__pp.quickStart('Bot'); });
  if (process.env.LOW === '1') await p.evaluate(() => { window.__pp.st.lowFx = true; });
  if (process.env.LOD) await p.evaluate(l => { window.__MB_LOD = +l; }, process.env.LOD);
  const names = await p.evaluate(() => window.__pp.FIEND_DEFS.orryg.artPoses.map(q => q.name)), want = process.env.POSES ? process.env.POSES.split(',').map(Number) : names.map((_, i) => i);
  const waitGPU = secs => p.evaluate(async secs => { window.__AUR_GL = 1; window.__AUR_GLHQ = 1; window.__NG_GL = 1; const MD = window.__pp.FIEND_DEFS.orryg.MODEL, t0 = performance.now(); while (performance.now() - t0 < secs * 1000) { try { if (MD && MD.gpu()) return true; } catch (e) { return 'err ' + e.message; } await new Promise(r => setTimeout(r, 1500)); } return false; }, secs);
  if (mode !== '2d') { const t0 = Date.now(); console.log('gpu ready', await waitGPU(1800), ((Date.now() - t0) / 1000).toFixed(1) + ' s'); }
  const VIEWS = { full: { W: Math.round(TF * 54), H: Math.round(TF * 112), T: TF, mx: 0.5, my: (112 - 14) / 112, tk: 1 }, edge: { W: 390, H: 844, T: +(process.env.ET || 22.5), mx: 0.5, my: +(process.env.EY || 0.36), tk: 0 } };
  for (const vn of view === 'both' ? ['full', 'edge'] : [view]) for (const i of want) for (const gl of mode === 'both' ? [false, true] : [mode !== '2d']) { const t0 = Date.now(); let r = null;
    for (let tries = 0; tries < 3; tries++) {
      r = await p.evaluate(([i, gl, V, dpr]) => { const P = window.__pp, D = P.FIEND_DEFS.orryg, K = P.DunFiend.KIT, q = D.artPoses[i], W = V.W, H = V.H, T = V.T, X = W * V.mx, Y = H * V.my;
        window.__AUR_GL = gl ? 1 : 0; window.__AUR_GLHQ = 1; window.__NG_GL = gl ? 1 : undefined; const cv = document.createElement('canvas'); cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr);
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0D0916'); g.addColorStop(0.55, '#231831'); g.addColorStop(1, '#3A2848'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        // the platform under him (the boss's point is 12.5 tiles north of its centre): the disc, its four alcoves, a few rings
        const cy = Y + 12.5 * T; c.save(); c.translate(X, cy); c.fillStyle = '#1A1428'; c.beginPath(); c.arc(0, 0, 17 * T, 0, 6.2832); c.fill(); for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; c.beginPath(); c.arc(0, 0, 22 * T, a - 0.42, a + 0.42); c.arc(0, 0, 16.5 * T, a + 0.42, a - 0.42, true); c.closePath(); c.fill(); }
        c.strokeStyle = 'rgba(184,154,96,.6)'; c.lineWidth = Math.max(1, T * 0.12); for (const rr of [16.8, 11, 6.2]) { c.beginPath(); c.arc(0, 0, rr * T, 0, 6.2832); c.stroke(); } c.restore();
        const mem = JSON.parse(JSON.stringify(q.mem || {})); mem.bt = mem.bt == null ? 2.4 : mem.bt; if (mem.trueK == null) mem.trueK = V.tk; const m = { x: 0, y: 0, r: 2, t: 1.3, dmg: 10, act: 'idle', hitSq: 0, flash: 0, stunT: 0 };
        const FX = { K, mem, m, S: { phase: 1, lv: 1, fast: 1, m, props: [], tele: [], hz: [], objs: [], weak: {}, started: false, enterT: 9 }, H: { part() {}, sparks() {}, shake() {}, sfx: {}, mons: [] }, me: { x: 1.5, y: 9, r: 0.5 }, C: { x: 0, y: 12.5, R: 22 }, sx: v => X + v * T, sy: v => Y + v * T, Tz: () => T, g: { t: 1.3 } };
        const MD = D.MODEL, n0 = MD && MD.G ? MD.G.n : 0; let err = null; try { D.draw(c, FX, m, X, Y, T, 1.3); } catch (e) { err = e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '); }
        const drewGL = !!(MD && MD.G && MD.G.n > n0);
        c.fillStyle = '#FFE37A'; c.font = '700 12px sans-serif'; c.fillText((gl ? 'GPU: ' : '2D: ') + q.name.slice(0, Math.floor(W / 6.2)), 8, 16); window.__AUR_GL = 1; window.__NG_GL = 1;
        return { url: cv.toDataURL('image/png'), err, drewGL, info: MD && MD.info ? MD.info() : null }; }, [i, gl, VIEWS[vn], dpr]);
      if (!gl || r.drewGL || r.err) break; console.log('pose', i, ': the GPU draw fell back; waiting'); await waitGPU(+(process.env.WAIT || 1800)); }
    if (r.err) console.log('pose', i, 'ERROR', r.err);
    const f = path.join(OUT, `studio-${vn}-${String(i).padStart(2, '0')}-${gl ? 'gl' : '2d'}.png`); fs.writeFileSync(f, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log(vn, i, gl ? (r.drewGL ? 'GPU' : 'GPU->2D FALLBACK') : '2D', names[i].slice(0, 50), ((Date.now() - t0) / 1000).toFixed(1) + ' s', gl ? JSON.stringify(r.info) : ''); }
  console.log('errors', errs.length, errs.slice(0, 8)); await b.close();
})();
