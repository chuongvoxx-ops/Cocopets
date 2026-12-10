// (v484 XU) Ulthess in the studio: stills of the fight's own art poses (and of its tells and the feed), painted by the fight's own
// overlay / props / draw / drawFx on a plain floor, as the GPU model (window.__AUR_GL = 1 on a software rasteriser) or the plain 2D.
// usage: HTML=... node tests/_xu-studio.js [pose indices]   env: MODE ('gl' | '2d' | 'both'), T (tile px, 18), W / H (px), CX / CY (the
// view's centre from her head's floor point, tiles), DPR (1), OUT, LOW=1, LOD=0|1, XUW=1 (this file's own worlds), TAG
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
const EXTRA = [
  { name: 'XU: Cinder overloads, the pet channelling at Tide (the drain channel)', mem: { th: -Math.PI / 2, low: 0.45, brace: 1, ovDemo: 'cinder', chDemo: 0.6 } },
  { name: 'XU: the Orbital Step (four numbered sectors, two armed)', mem: { th: -Math.PI / 2 + 0.3, low: 0.25, brace: 1, tellDemo: 'step', farDemo: 1 } },
  { name: 'XU: Threads Between Worlds', mem: { th: -Math.PI / 2, low: 0.35, brace: 0.6, tellDemo: 'thread' } },
  { name: 'XU: Borrowed Season: Cinder\'s cone', mem: { th: -Math.PI / 2, low: 0.3, brace: 0.8, tellDemo: 'cinder' } },
  { name: 'XU: Borrowed Season: Tide\'s ring and its gate', mem: { th: -Math.PI / 2, low: 0.3, brace: 0.8, tellDemo: 'tide' } },
  { name: 'XU: Borrowed Season: Prism\'s beam', mem: { th: -Math.PI / 2, low: 0.3, brace: 0.8, tellDemo: 'prism' } },
  { name: 'XU: Borrowed Season: Seed\'s roots', mem: { th: -Math.PI / 2, low: 0.3, brace: 0.8, tellDemo: 'seed' } },
  { name: 'XU: the Echo (cage open, "1" drained, holding for "2")', mem: { th: -Math.PI / 2, low: 0.45, brace: 1, open: 1, ovDemo: 'tide', echoDemo: 1, chDemo: 1 } },
  { name: 'XU: struck (flash)', mem: { th: -Math.PI / 2, low: 0.55, recoil: 0.6 }, m: { flash: 1 } }];
(async () => { const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const p = await b.newPage({ viewport: { width: 600, height: 520 } }); p.setDefaultTimeout(3600000); const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (/Ulthess|CATH_FEED|CathFeed|GLM|shader|Shader|ERROR/.test(m.text())) errs.push('console: ' + m.text().slice(0, 900)); });
  await p.goto('file://' + path.resolve(process.env.HTML)); await p.waitForFunction(() => window.__pp, null, { timeout: 300000 });
  await p.evaluate(() => { window.__pp.quickStart('Bot'); });
  if (process.env.LOW === '1') await p.evaluate(() => { window.__pp.st.lowFx = true; });
  if (process.env.LOD) await p.evaluate(l => { window.__MB_LOD = +l; }, process.env.LOD);
  if (process.env.XUW === '1') await p.evaluate(() => { window.__XU_WORLDS = 1; });
  const OUT = process.env.OUT ? path.resolve(process.env.OUT) : path.resolve(__dirname, '../shots/v484-XU'), mode = process.env.MODE || 'gl', T = +(process.env.T || 18), W = +(process.env.W || 760), H = +(process.env.H || 860), dpr = +(process.env.DPR || 1), CX = +(process.env.CX || 0), CY = +(process.env.CY || -15), tag = process.env.TAG || '';
  fs.mkdirSync(OUT, { recursive: true });
  const names = (await p.evaluate(() => (window.__pp.FIEND_DEFS.ulthess.artPoses || []).map(q => q.name))).concat(EXTRA.map(q => q.name)), want = process.argv.slice(2).map(Number);
  const waitGPU = async secs => p.evaluate(async secs => { window.__AUR_GL = 1; window.__AUR_GLHQ = 1; window.__NG_GL = 1; const MD = window.__pp.FIEND_DEFS.ulthess.MODEL, t0 = performance.now(); while (performance.now() - t0 < secs * 1000) { try { if (MD && MD.gpu()) return true; } catch (e) { return 'err ' + e.message; } await new Promise(r => setTimeout(r, 1500)); } return false; }, secs);
  if (mode !== '2d') { const t0 = Date.now(), ok = await waitGPU(1800); console.log('gpu ready', ok, ((Date.now() - t0) / 1000).toFixed(1) + ' s'); }
  for (let i = 0; i < names.length; i++) { if (want.length && !want.includes(i)) continue;
    for (const gl of (mode === 'both' ? [false, true] : [mode !== '2d'])) { const t0 = Date.now(); let r = null;
      for (let tries = 0; tries < 3; tries++) {
        r = await p.evaluate(([i, gl, dpr, T, W, H, CX, CY, EX]) => { const P = window.__pp, D = P.FIEND_DEFS.ulthess, nA = (D.artPoses || []).length, q = i < nA ? D.artPoses[i] : EX[i - nA];
          window.__AUR_GL = gl ? 1 : 0; window.__AUR_GLHQ = 1; window.__NG_GL = gl ? 1 : 0; const cv = document.createElement('canvas'); cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr);
          const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0B0816'); g.addColorStop(1, '#1B1529'); c.fillStyle = g; c.fillRect(0, 0, W, H);
          const dm = D.RIG.demo(JSON.parse(JSON.stringify(q.mem || {}))), M = dm.M, m = Object.assign(dm.m, q.m || {}), hx = m.x, hy = m.y, t = 1.3;
          const sx = v => W / 2 + (v - hx - CX) * T, sy = v => H / 2 + (v - hy - CY) * T, C = { x: M.C.x - 0.5, y: M.C.y - 0.5, R: 19 };
          const me = { x: M.C.x + 2.5, y: M.C.y + 4, r: 0.45 }; if (M.F.ov && M.chDemo) { const pp = M.F.pylons[M.F.ov.need]; me.x = pp.x; me.y = pp.y + 0.3; }
          const FX = { K: P.DunFiend.KIT, mem: M, m, S: { phase: M.open ? 2 : 1, lv: 1, fast: 1, m, props: [], tele: [], hz: [], objs: [], weak: {}, started: true, enterT: 9, roarT: 0 }, H: { part() {}, sparks() {}, shake() {}, sfx: {}, mons: [], text() {}, banner() {}, ring() {} }, me, C, F: {}, sx, sy, Tz: () => T, rnd: (a, b) => a + Math.random() * (b - a) };
          c.save(); c.translate(sx(M.C.x), sy(M.C.y)); c.scale(T, T); let sd = 7; D.paintGround(c, { R: 19, rnd: () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; } }); c.restore();
          const MD = D.MODEL, n0 = MD && MD.G ? MD.G.n : 0; let err = null;
          try { c.save(); D.overlay(c, FX, t, T); c.restore();
            for (const pr of M.F.props().sort((a, b) => a.y - b.y)) { if (pr.y > m.y) continue; c.save(); D.drawProp(c, FX, pr, sx(pr.x), sy(pr.y), T, t); c.restore(); }
            if (!m.dead) { c.save(); D.draw(c, FX, m, sx(m.x), sy(m.y), T, t); c.restore(); }
            for (const pr of M.F.props().sort((a, b) => a.y - b.y)) { if (pr.y <= m.y) continue; c.save(); D.drawProp(c, FX, pr, sx(pr.x), sy(pr.y), T, t); c.restore(); }
            // (the pet's place: a small marker)
            c.fillStyle = '#FFE9A8'; c.beginPath(); c.ellipse(sx(me.x), sy(me.y) - T * 0.45, T * 0.4, T * 0.5, 0, 0, 6.3); c.fill(); c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(sx(me.x), sy(me.y), T * 0.4, T * 0.16, 0, 0, 6.3); c.fill();
            c.save(); D.drawFx(c, FX, T, t); c.restore(); } catch (e) { err = e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '); }
          const drewGL = !!(MD && MD.G && MD.G.n > n0); c.fillStyle = '#FFE37A'; c.font = '700 12px sans-serif'; c.fillText((gl ? 'GPU: ' : '2D: ') + q.name, 8, 16);
          let info = null; try { info = MD && MD.info ? MD.info() : null; } catch (e) { info = String(e); }
          return { url: cv.toDataURL('image/png'), err, drewGL, info }; }, [i, gl, dpr, T, W, H, CX, CY, EXTRA]);
        if (!gl || r.drewGL) break; console.log('pose ' + i + ': the GPU draw fell back to 2D; waiting'); await waitGPU(1800); }
      if (r.err) console.log('pose ' + i + ' ERROR ' + r.err);
      const f = path.join(OUT, `studio-${String(i).padStart(2, '0')}-${gl ? 'gl' : 'd2'}${tag}.png`); fs.writeFileSync(f, Buffer.from(r.url.split(',')[1], 'base64'));
      console.log('pose ' + i + ' ' + names[i] + ' ' + (gl ? (r.drewGL ? 'GPU' : 'GPU->2D FALLBACK') : '2D') + ' ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s ' + (gl ? JSON.stringify(r.info) : '')); } }
  console.log('errors', errs.length, errs.slice(0, 8)); await b.close();
})();
