// (v482 KB) the studio renders (2D | GPU art poses at one tile size) as a function on an open page, so one page (one SwiftShader JIT of
// the GPU program, ~8-15 min under load) serves the studio and the fights. A GPU render that fell back to the 2D (the program not ready,
// the context lost and remade) is detected (the model's pass count did not move) and retried once the GPU path is ready again.
const path = require('path'), fs = require('fs');
const CF = { tammor: [14, 11, 0.7, '#6E5C4C', '#A8957A', 1, [0, -2]], veyra: [15, 13, 0.62, '#2A1626', '#5F4855', 1, [0, 6]], heart: [16, 15, 0.82, '#0B0509', '#2A1626', 1, [0, 0]] };
const EXTRA = {
  tammor: [{ name: 'KB: struck (a blow\'s flash, recoil)', mem: { recoil: 0.6, flinch: 0.5, ripple: 0.35 }, m: { flash: 1 } }, { name: 'KB: the strike frame (slam 1, dent 0: the recoil)', mem: { hd: 1.62, slam: 1, ripple: 1, glow: 1 } }],
  veyra: [{ name: 'KB: the sac half full (drawing breath, no glow yet)', mem: { g: 0, s: 1, inf: 0.5, jaw: 0.4, ear: 1, sing: 1 } }, { name: 'KB: struck (flash)', mem: { g: 0, s: 0.12, recoil: 0.6 }, m: { flash: 1 } }],
  heart: [{ name: 'KB: dissonance echo on the near arc', mem: { shiver: 0.4, hbK: 0.6, arcs: [null, { n: 1, f: 0.3, warn: 1, en: "1'", ef: 0.6 }, { n: 2, f: 0.6 }, { n: 3, f: 0.85 }] } }, { name: 'KB: struck (flash)', mem: { recoil: 1, recoilS: 1 }, m: { flash: 1 } }] };
async function waitGPU(page, id, secs) { return page.evaluate(async ([id, secs]) => { window.__AUR_GL = 1; window.__AUR_GLHQ = 1; window.__NG_GL = 1; const MD = window.__pp.FIEND_DEFS[id].MODEL, t0 = performance.now();
  while (performance.now() - t0 < secs * 1000) { try { if (MD && MD.gpu()) return true; } catch (e) { return 'err ' + e.message; } await new Promise(r => setTimeout(r, 1500)); } return false; }, [id, secs]); }
async function studio(page, ids, o) { o = o || {}; const OUT = o.out, mode = o.mode || 'both', dpr = o.dpr || 1, T = o.T || 24, tag = o.tag || '', log = o.log || console.log; fs.mkdirSync(OUT, { recursive: true });
  for (const id of ids) { const list = (await page.evaluate(id => (window.__pp.FIEND_DEFS[id].artPoses || []).map(q => q.name), id)).concat((EXTRA[id] || []).map(q => q.name)), urls = [];
    if (mode !== '2d') { const w0 = Date.now(), ok = await waitGPU(page, id, 1800); log(id + ' gpu ready ' + ok + ' ' + ((Date.now() - w0) / 1000).toFixed(1) + ' s'); }
    for (let i = 0; i < list.length; i++) { if (o.poses && !o.poses.includes(i)) continue; const t0 = Date.now(); let r = null;
      for (let tries = 0; tries < 3; tries++) {
        r = await page.evaluate(([id, i, mode, dpr, T, CF, EX]) => { const P = window.__pp, D = P.FIEND_DEFS[id], K = P.DunFiend.KIT, nA = (D.artPoses || []).length, q = i < nA ? D.artPoses[i] : EX[i - nA], T2 = Math.round(T * CF[5]), W = T2 * CF[0], H = T2 * CF[1];
          const one = gl => { window.__AUR_GL = gl ? 1 : 0; window.__AUR_GLHQ = 1; window.__NG_GL = gl ? 1 : undefined; const cv = document.createElement('canvas'); cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr);
            const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, CF[3]); g.addColorStop(1, CF[4]); c.fillStyle = g; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < H; y += T2) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
            const mem = JSON.parse(JSON.stringify(q.mem || {})); mem.bt = mem.bt == null ? 1.3 : mem.bt; const m = Object.assign({ x: 0, y: 0, r: 3, t: 1.3, dmg: 10, act: 'prowl', hitSq: 0, flash: 0, stunT: 0 }, q.m || {});
            const C = { x: CF[6][0], y: CF[6][1], R: 14 };
            const FX = { K, mem, m, S: { phase: 1, lv: 1, fast: 1, m, props: [], tele: [], hz: [], objs: [], weak: {}, started: false, enterT: 9 }, H: { part() {}, sparks() {}, shake() {}, sfx: {}, mons: [] }, me: { x: 1.5, y: 7, r: 0.5 }, C, sx: v => W / 2 + v * T2, sy: v => H * CF[2] + v * T2, Tz: () => T2 };
            const MD = D.MODEL, n0 = MD && MD.G ? MD.G.n : 0; let err = null; try { if (!m.dead) D.draw(c, FX, m, W / 2, H * CF[2], T2, 1.3); } catch (e) { err = e.message + ' ' + (e.stack || '').split('\n')[1]; }
            const drewGL = !!(MD && MD.G && MD.G.n > n0);
            c.fillStyle = '#FFE37A'; c.font = '700 13px sans-serif'; c.fillText((gl ? 'GPU: ' : '2D: ') + q.name, 8, 18); return { url: cv.toDataURL('image/png'), err, drewGL }; };
          const out = {}; if (mode !== 'gl') out.d2 = one(false); if (mode !== '2d') out.gl = one(true); window.__AUR_GL = 1; window.__NG_GL = 1; return out; }, [id, i, mode, dpr, T, CF[id], EXTRA[id] || []]);
        if (mode === '2d' || (r.gl && r.gl.drewGL)) break; log(id + ' pose ' + i + ': the GPU draw fell back to 2D; waiting for the GPU path'); await waitGPU(page, id, 1800); }
      for (const k of ['d2', 'gl']) { if (!r[k]) continue; if (r[k].err) log(id + ' ' + i + ' ' + k + ' ERROR ' + r[k].err); const f = path.join(OUT, `studio-${id}-${String(i).padStart(2, '0')}-${k}${tag}.png`); fs.writeFileSync(f, Buffer.from(r[k].url.split(',')[1], 'base64')); urls.push(f + '=' + id + ' ' + i + ' ' + (k === 'gl' ? 'GPU' + (r[k].drewGL ? '' : ' (2D FALLBACK)') : '2D')); }
      log(id + ' pose ' + i + ' ' + list[i] + ' ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s'); }
    if (urls.length > 1) require('child_process').execFileSync('python3', [path.join(__dirname, '_db-sheet.py'), path.join(OUT, `studio-${id}-sheet-${mode}${tag}.png`), ...urls], { stdio: 'inherit' });
    const st = await page.evaluate(id => { try { const MD = window.__pp.FIEND_DEFS[id].MODEL; return MD && MD.info ? MD.info() : null; } catch (e) { return String(e); } }, id); log(id + ' gl ' + JSON.stringify(st)); } }
module.exports = { studio, waitGPU, CF, EXTRA };
