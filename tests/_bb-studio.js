// (v478 BB) The Basilica's bosses in the studio: each of the fight's art poses painted by the fight's own draw, once as the 2D drawing
// (window.__AUR_GL = 0) and once as the GPU model (window.__AUR_GL = 1 on a software rasteriser), side by side.
// -> OUT/studio-<boss>-<n>-<d2|gl>.png and OUT/studio-<boss>-sheet.png   usage: HTML=... node tests/_bb-studio.js [eshra thessarym gharaal]
// env: DPR (1), MODE ('both' | '2d' | 'gl'), T (tile px, 30), OUT (folder), LOD (0 | 1), LOW=1 (Fewer effects), POSES=0,2
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT ? path.resolve(process.env.OUT) : path.resolve(__dirname, '../shots/v478-BB'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const p = await b.newPage({ viewport: { width: 600, height: 520 } }); p.setDefaultTimeout(1800000); const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (/Eshra|Thessarym|Gharaal|GLM|BAS3/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  await p.goto('file://' + path.resolve(process.env.HTML)); await p.waitForFunction(() => window.__pp, null, { timeout: 300000 });
  await p.evaluate(() => { window.__pp.quickStart('Bot'); });
  if (process.env.LOW === '1') await p.evaluate(() => { window.__pp.st.lowFx = true; });
  if (process.env.LOD) await p.evaluate(l => { window.__MB_LOD = +l; }, process.env.LOD);
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['eshra'], mode = process.env.MODE || 'both', dpr = +(process.env.DPR || 1), T = +(process.env.T || 30), tag = (process.env.LOW === '1' ? '-low' : '') + (process.env.LOD ? '-lod' + process.env.LOD : '');
  // the box (tiles wide, high), where the fight's point sits (share of the height), the backdrop, the tile's scale, the arena's centre from the fight's point
  const CF = { eshra: [13, 12, 0.66, '#14110E', '#A69B84', 1, [0, -4]], thessarym: [12, 10, 0.6, '#14110E', '#B3AA94', 1, [0, -9.6]], gharaal: [22, 17, 0.5, '#0C0B0E', '#55535C', 0.75, [0, 10.5]] };
  const POSES = process.env.POSES ? process.env.POSES.split(',').map(Number) : null;
  for (const id of ids) { const list = await p.evaluate(id => (window.__pp.FIEND_DEFS[id].artPoses || []).map(q => q.name), id), urls = [];
    for (let i = 0; i < list.length; i++) { if (POSES && !POSES.includes(i)) continue; const t0 = Date.now();
      const r = await p.evaluate(([id, i, mode, dpr, T, CF]) => { const P = window.__pp, D = P.FIEND_DEFS[id], K = P.DunFiend.KIT, q = D.artPoses[i], T2 = Math.round(T * CF[5]), W = T2 * CF[0], H = T2 * CF[1];
        const one = gl => { window.__AUR_GL = gl ? 1 : 0; window.__AUR_GLHQ = 1; window.__NG_GL = gl ? 1 : undefined; const cv = document.createElement('canvas'); cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr);
          const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, CF[3]); g.addColorStop(1, CF[4]); c.fillStyle = g; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,.06)'; for (let y = 0; y < H; y += T2) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
          const mem = JSON.parse(JSON.stringify(q.mem || {})); mem.bt = mem.bt == null ? 1.3 : mem.bt; const m = Object.assign({ x: 0, y: 0, r: 3, t: 1.3, dmg: 10, act: 'prowl', hitSq: 0, flash: 0, stunT: 0 }, q.m || {}); if (mem.dead) m.dead = true;
          const C = { x: CF[6][0], y: CF[6][1], R: 14 };
          const FX = { K, mem, m, S: { phase: 1, lv: 1, fast: 1, m, props: [], tele: [], hz: [], objs: [], weak: {}, started: false, enterT: 9 }, H: { part() {}, sparks() {}, shake() {}, sfx: {} }, me: { x: 1.5, y: 7, r: 0.5 }, C, sx: v => v * T2, sy: v => v * T2, Tz: () => T2 };
          let err = null; try { D.draw(c, FX, m, W / 2, H * CF[2], T2, 1.3); } catch (e) { err = e.message + ' ' + (e.stack || '').split('\n')[1]; }
          c.fillStyle = '#FFE37A'; c.font = '700 15px sans-serif'; c.fillText((gl ? 'GPU: ' : '2D: ') + q.name, 10, 22); return { url: cv.toDataURL('image/png'), err }; };
        const out = {}; if (mode !== 'gl') out.d2 = one(false); if (mode !== '2d') out.gl = one(true); window.__AUR_GL = undefined; return out; }, [id, i, mode, dpr, T, CF[id]]);
      for (const k of ['d2', 'gl']) { if (!r[k]) continue; if (r[k].err) console.log(id, i, k, 'ERROR', r[k].err); const f = path.join(OUT, `studio-${id}-${String(i).padStart(2, '0')}-${k}${tag}.png`); fs.writeFileSync(f, Buffer.from(r[k].url.split(',')[1], 'base64')); urls.push(f + '=' + id + ' ' + i + ' ' + (k === 'gl' ? 'GPU' : '2D')); }
      console.log(id, 'pose', i, ((Date.now() - t0) / 1000).toFixed(1) + ' s'); }
    if (id === 'gharaal' && (!POSES || process.env.NODE === '1')) {   // the calcite eye node (the fight's obj), 2D and GPU
      const r = await p.evaluate(([dpr, T]) => { const P = window.__pp, D = P.FIEND_DEFS.gharaal, K = P.DunFiend.KIT, W = T * 6, H = T * 5, out = {};
        for (const gl of [0, 1]) { window.__AUR_GL = gl; window.__AUR_GLHQ = 1; window.__NG_GL = gl ? 1 : undefined; const cv = document.createElement('canvas'); cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr); c.fillStyle = '#2A2A30'; c.fillRect(0, 0, W, H);
          const m = { x: 0, y: -8, r: 3 }, FX = { K, mem: {}, m, S: { started: false, tele: [], hz: [], weak: {} }, me: { x: 0, y: 2 }, C: { x: 0, y: 0, R: 19 }, sx: v => v * T, sy: v => v * T, Tz: () => T };
          let err = null; try { D.drawObj(c, FX, { kind: 'node', x: 0, y: 0, born: 1, r: 0.8 }, W / 2, H * 0.72, T, 1.3); } catch (e) { err = e.message; } c.fillStyle = '#FFE37A'; c.font = '700 13px sans-serif'; c.fillText((gl ? 'GPU' : '2D') + ': the calcite eye node', 8, 18); out[gl ? 'gl' : 'd2'] = { url: cv.toDataURL('image/png'), err }; }
        window.__AUR_GL = undefined; return out; }, [dpr, T * 2]);
      for (const k of ['d2', 'gl']) { if (r[k].err) console.log('node', k, 'ERROR', r[k].err); const f = path.join(OUT, `studio-${id}-node-${k}${tag}.png`); fs.writeFileSync(f, Buffer.from(r[k].url.split(',')[1], 'base64')); urls.push(f + '=gharaal node ' + (k === 'gl' ? 'GPU' : '2D')); } }
    if (urls.length > 1) require('child_process').execFileSync('python3', [path.join(__dirname, '_db-sheet.py'), path.join(OUT, `studio-${id}-sheet-${mode}${tag}.png`), ...urls], { stdio: 'inherit' });
    const st = await p.evaluate(id => { try { const MD = window.__pp.FIEND_DEFS[id].MODEL; return MD ? { info: MD.info ? MD.info() : null, kit: MD.kit ? MD.kit.stats().models.filter(q => q.built && /Eshra|Thessarym|Gharaal/.test(q.name)) : null } : null; } catch (e) { return String(e); } }, id); console.log(id, 'gl', JSON.stringify(st)); }
  console.log('errors', errs.length, errs.slice(0, 6)); await b.close();
})();
