// (v484 XI) Irix in the studio: each of the fight's art poses painted by the fight's own draw at a gameplay tile size over the forecourt's
// floor colour, as the GPU model (window.__AUR_GL = 1 on a software rasteriser) and / or the plain 2D; and the Passage kit's gates and
// pedestals.   usage: HTML=... [MODE=gl|2d|both] [T=56] [POSES=0,2] [OUT=dir] [GATES=1] [LOD=1] [LOW=1] node tests/_xi-studio.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const path = require('path'), fs = require('fs');
const OUT = path.resolve(process.env.OUT || '/home/claude/work/xi/out'); fs.mkdirSync(OUT, { recursive: true });
const mode = process.env.MODE || 'gl', T = +(process.env.T || 56), tag = process.env.TAG || '';
(async () => { const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const p = await b.newPage({ viewport: { width: 600, height: 520 } }); p.setDefaultTimeout(3600000); const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (/Irix|GLM|shader|Shader|CathGates/.test(m.text())) errs.push('console: ' + m.text().slice(0, 900)); });
  await p.goto('file://' + path.resolve(process.env.HTML)); await p.waitForFunction(() => window.__pp, null, { timeout: 300000 });
  await p.evaluate(() => { window.__pp.quickStart('Bot'); });
  if (process.env.LOW === '1') await p.evaluate(() => { window.__pp.st.lowFx = true; });
  if (process.env.LOD) await p.evaluate(l => { window.__MB_LOD = +l; }, process.env.LOD);
  const t0 = Date.now();
  if (mode !== '2d') { const ok = await p.evaluate(async () => { window.__AUR_GL = 1; window.__AUR_GLHQ = 1; window.__NG_GL = 1; const MD = window.__pp.FIEND_DEFS.irix.MODEL, w0 = performance.now(); while (performance.now() - w0 < 1500000) { try { if (MD && MD.gpu()) return true; } catch (e) { return 'err ' + e.message; } await new Promise(r => setTimeout(r, 1500)); } return false; }); console.log('gpu ready', ok, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); }
  const n = await p.evaluate(() => window.__pp.FIEND_DEFS.irix.artPoses.length), want = process.env.POSES ? process.env.POSES.split(',').map(Number) : [...Array(n).keys()];
  for (const i of want) for (const gl of mode === 'both' ? [false, true] : [mode !== '2d']) { const t1 = Date.now();
    const r = await p.evaluate(([i, gl, T]) => { const P = window.__pp, D = P.FIEND_DEFS.irix, q = D.artPoses[i], W = T * 18, H = T * 20; window.__AUR_GL = gl ? 1 : 0; window.__AUR_GLHQ = 1; window.__NG_GL = gl ? 1 : undefined;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#120D1C'); g.addColorStop(1, '#1D1629'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(184,154,96,.12)'; for (let y = 0; y < H; y += T) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } for (let x = 0; x < W; x += T) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
      const mem = JSON.parse(JSON.stringify(q.mem || {})); mem.bt = mem.bt == null ? 2.3 : mem.bt; const m = Object.assign({ x: 0, y: 0, r: 3, t: 1.3, dmg: 10, act: 'prowl', flash: 0, stunT: 0 }, q.m || {});
      const X0 = W / 2, Y0 = H * 0.66, FX = { mem, m, S: { phase: 1, lv: 1, fast: 1, m, props: [], tele: [], hz: [], objs: [], weak: {} }, H: { part() {}, sparks() {}, shake() {}, sfx: {}, mons: [] }, me: { x: 1.5, y: 7, r: 0.5 }, C: { x: 0, y: 0, R: 18 }, sx: v => X0 + v * T, sy: v => Y0 + v * T, Tz: () => T };
      const MD = D.MODEL, n0 = MD && MD.G ? MD.G.n : 0; let err = null; try { D.draw(c, FX, m, X0, Y0, T, 2.3); } catch (e) { err = e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '); }
      // a pet-sized mark for scale (one tile)
      c.fillStyle = '#FFE37A'; c.beginPath(); c.ellipse(X0 + 4.5 * T, Y0 + 5.2 * T, T * 0.45, T * 0.2, 0, 0, 6.283); c.fill(); c.fillRect(X0 + 4.3 * T, Y0 + 4.2 * T, T * 0.4, T);
      c.fillStyle = '#FFE37A'; c.font = '700 14px sans-serif'; c.fillText((gl ? 'GPU: ' : '2D: ') + q.name, 8, 18);
      return { url: cv.toDataURL('image/jpeg', 0.9), err, drewGL: !!(MD && MD.G && MD.G.n > n0), info: MD && MD.info ? MD.info() : null }; }, [i, gl, T]);
    if (r.err) console.log('pose', i, 'ERROR', r.err); const f = path.join(OUT, `studio-${String(i).padStart(2, '0')}-${gl ? 'gl' : 'd2'}${tag}.jpg`); fs.writeFileSync(f, Buffer.from(r.url.split(',')[1], 'base64'));
    console.log('pose', i, gl ? 'gl' : '2d', 'drewGL', r.drewGL, ((Date.now() - t1) / 1000).toFixed(1) + ' s', gl ? JSON.stringify(r.info) : ''); }
  if (process.env.GATES === '1') { const r = await p.evaluate(([T, gl]) => { const P = window.__pp, D = P.FIEND_DEFS.irix; window.__AUR_GL = gl ? 1 : 0; window.__AUR_GLHQ = 1; window.__NG_GL = gl ? 1 : undefined; const props = D.props({ x: 0, y: 0, R: 18 }), Ps = props[0].P, W = T * 26, H = T * 12;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.fillStyle = '#171222'; c.fillRect(0, 0, W, H); let err = null;
      try { Ps.gates.forEach((g, i) => { g.lit = i === 1 ? 1 : 0; g.mark = i === 1 ? 'in' : i === 2 ? 'out' : null; Ps.drawGate(c, g, T * (3.5 + i * 5.5), H * 0.86, T, 1); }); Ps.peds.forEach((q, i) => { q.glow = i; Ps.drawPed(c, q, T * (23 + i * 1.8), H * 0.86, T, 1); }); } catch (e) { err = e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '); }
      return { url: cv.toDataURL('image/jpeg', 0.9), err }; }, [Math.round(T * 0.8), mode !== '2d']); if (r.err) console.log('gates ERROR', r.err); fs.writeFileSync(path.join(OUT, `studio-gates-${mode !== '2d' ? 'gl' : 'd2'}${tag}.jpg`), Buffer.from(r.url.split(',')[1], 'base64')); console.log('gates done'); }
  console.log('errors', errs.length, errs.slice(0, 6)); await b.close();
})();
