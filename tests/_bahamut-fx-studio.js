// (BH-fx) studio captures of Bahamut's effects (tests/_bahamut-fx-lib.js): contact sheets for looking at, no dungeon, no model.
// usage: node tests/_bahamut-fx-studio.js [scenes: ult,cloud,pre,kinds] [outdir]   (GL=0 the 2D fallback, LOW=1 Fewer effects, RM=1 reduced motion, DPR=2)
const L = require('./_bahamut-fx-lib.js'); const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
(async () => {
  const want = (process.argv[2] || 'cloud').split(','), OUT = path.resolve(process.argv[3] || '/home/claude/work/bh-fx/studio'); fs.mkdirSync(OUT, { recursive: true });
  const T = await L.open({ low: process.env.LOW === '1', rm: process.env.RM === '1' }); const page = T.page; console.log('setup', JSON.stringify(T.setup));
  const shot = async f => { await page.screenshot({ path: f, clip: { x: 0, y: 0, width: T.W, height: T.H }, timeout: 600000 }); };
  const sheet = (files, out, cols) => { try { execSync(`montage ${files.join(' ')} -tile ${cols}x -geometry +2+2 -background '#111' ${out}`); console.log('wrote', out); } catch (e) { console.log('montage', e.message.slice(0, 200)); } };
  /* the ultimate, stepped by its own update on a stand-in fight: frames at the given cast times */
  const ult = async (name, times, o) => { o = o || {}; const files = []; await page.evaluate(o2 => { const B = window.__FXS, S = B.S; S.g.t = 0; S.g.zoomP = 1; B.FX.clear(); try { B.UL.stop(); } catch (e) {} B.X.mons.length = 0; for (const q of (o2.mons || [[2.2, -1.6], [3.0, -0.6], [-1.5, 1.5], [1.2, 2.4]])) B.X.mons.push({ x: q[0], y: q[1], r: 0.4 }); S.me.x = o2.px || 0; S.me.y = o2.py || 0; B.a.x = -1.8; B.a.y = -1.6; B.a.st = 'awaken'; B.a.bhuOn = false; B.UL.start(B.a); }, o);
    let t = 0; for (const tt of times) { const r = await page.evaluate(({ tt, t }) => { const B = window.__FXS; let n = 0; while (B.UL.state && B.UL.state.t < tt - 1e-6 && n++ < 2000) B.step(1 / 60); const t0 = performance.now(), e = B.frame({ rig: true }); return { e, ms: performance.now() - t0, t: B.UL.state ? B.UL.state.t : -1, fx: B.FX.count(), m3: B.FX.M3.stats.calls + '/' + B.FX.M3.stats.tris + ' ' + B.FX.M3.stats.W + 'x' + B.FX.M3.stats.H }; }, { tt, t }); if (r.e) console.log(name, tt, 'ERR', r.e); const f = path.join(OUT, name + '-' + tt.toFixed(2) + '.png'); await shot(f); files.push(f); console.log(name, tt, r.ms.toFixed(0) + ' ms', r.m3, 'fx', r.fx); t = tt; }
    sheet(files, path.join(OUT, name + '-sheet.png'), Math.min(files.length, o.cols || 6)); };
  for (const sc of want) {
    if (sc === 'cloud') await ult('cloud', [3.62, 3.7, 3.8, 3.95, 4.15, 4.4, 4.7, 5.0, 5.3, 5.6, 5.8, 5.95]);
    else if (sc === 'pre') await ult('pre', [0.5, 1.0, 1.5, 2.0, 2.3, 2.42, 2.55, 2.9, 3.3, 3.5, 3.57, 3.6]);
    else if (sc === 'ult') await ult('ult', [0.6, 1.4, 2.2, 2.5, 3.0, 3.55, 3.66, 3.9, 4.3, 4.8, 5.4, 5.9]);
    else if (sc === 'petin') await ult('petin', [3.7, 4.0, 4.5, 5.2], { px: 1.2, py: -0.6, cols: 4 });
    else console.log('unknown scene', sc); }
  console.log('errors', JSON.stringify(T.errors.slice(0, 6))); await T.close();
})().catch(e => { console.error(e); process.exit(1); });
