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
    let t = 0; for (const tt of times) { const r = await page.evaluate(({ tt, t }) => { const B = window.__FXS; let n = 0; if (B.UL.state && B.UL.state.t < 0.05) B.__lt = 0; while ((B.UL.state ? B.UL.state.t : B.__lt) < tt - 1e-6 && n++ < 2000) { B.step(1 / 60); B.__lt = B.UL.state ? B.UL.state.t : B.__lt + 1 / 60; }   /* (past the cast's end: the room's leftovers, on the same clock) */ const t0 = performance.now(), e = B.frame({ rig: true }); return { e, ms: performance.now() - t0, t: B.UL.state ? B.UL.state.t : -1, fx: B.FX.count(), m3: B.FX.M3.stats.calls + '/' + B.FX.M3.stats.tris + ' ' + B.FX.M3.stats.W + 'x' + B.FX.M3.stats.H }; }, { tt, t }); if (r.e) console.log(name, tt, 'ERR', r.e); const f = path.join(OUT, name + '-' + tt.toFixed(2) + '.png'); await shot(f); files.push(f); console.log(name, tt, r.ms.toFixed(0) + ' ms', r.m3, 'fx', r.fx); t = tt; }
    sheet(files, path.join(OUT, name + '-sheet.png'), Math.min(files.length, o.cols || 6)); };
  /* an attack on the stand-in fight (the director in the lib tells the engine what the moves would): frames at the given times of the cast */
  const MONS = [[3.0, -0.6], [3.8, 0.6], [1.6, 2.2], [-2.6, 1.6], [4.2, -2.0], [-1.0, 2.8]];
  const atk = async (kind, times, o) => { o = o || {}; const files = []; await page.evaluate(({ kind, o, MONS }) => { const B = window.__FXS; B.reset(); B.S.g.t = 0; B.X.mons.length = 0; for (const q of (o.mons || MONS)) B.X.mons.push({ x: q[0], y: q[1], r: 0.4 }); B.S.me.x = 0; B.S.me.y = 0.8; B.a.x = o.ax == null ? -1.6 : o.ax; B.a.y = o.ay == null ? -0.4 : o.ay; B.play(kind, o.play || {}); B.T = 0; }, { kind, o, MONS });
    for (const tt of times) { const r = await page.evaluate(tt => { const B = window.__FXS; while (B.T < tt - 1e-6) { B.step(1 / 60); B.T += 1 / 60; } const t0 = performance.now(), e = B.frame({ rig: true }); return { e, ms: performance.now() - t0, fx: B.FX.count() }; }, tt); if (r.e) console.log(kind, tt, 'ERR', r.e); const f = path.join(OUT, kind + '-' + tt.toFixed(2) + '.png'); await shot(f); files.push(f); console.log(kind, tt, r.ms.toFixed(0) + ' ms', 'fx', r.fx); }
    sheet(files, path.join(OUT, kind + '-sheet.png'), Math.min(files.length, o.cols || 6)); };
  for (const sc of want) {
    if (sc === 'cross') { await atk('cross', [0.16, 0.24, 0.3, 0.38, 0.46, 0.52, 0.58, 0.64, 0.72, 0.9, 1.3, 1.8], { play: { tx: 2.6, ty: 1.2 } }); continue; }
    if (sc === 'bind') { await atk('bind', [0.25, 0.45, 0.55, 0.7, 0.85, 0.98, 1.02, 1.08, 1.16, 1.3, 1.5, 1.8]); continue; }
    if (sc === 'sweep') { await atk('sweep', [0.28, 0.4, 0.5, 0.6, 0.7, 0.8, 0.88, 0.96, 1.04, 1.15, 1.3, 1.6], { ax: 0.3, ay: 0.5 }); continue; }
    if (sc === 'star') { await atk('star', [0.2, 0.36, 0.5, 0.62, 0.7, 0.76, 0.84, 0.96, 1.1, 1.3, 1.34, 1.5], { play: { tx: 2.6, ty: 1.6 } }); continue; }
    if (sc === 'arrive') { await atk('arrive', [0.4, 0.56, 0.7, 1.0, 1.1, 1.3, 1.5, 1.7, 1.9, 2.44, 2.6, 2.9]); continue; }
    if (sc === 'leave') { await atk('leave', [0.1, 0.3, 0.5, 0.7, 0.9, 1.3], { cols: 6 }); continue; }
    if (sc === 'cloud') await ult('cloud', [3.7, 3.85, 4.05, 4.3, 4.6, 5.0, 5.4, 5.9, 6.4, 6.9, 7.4, 7.9]);
    else if (sc === 'pre') await ult('pre', [0.5, 1.0, 1.5, 2.0, 2.3, 2.42, 2.55, 2.9, 3.3, 3.5, 3.57, 3.6]);
    else if (sc === 'ult') await ult('ult', [0.6, 1.4, 2.2, 2.5, 3.0, 3.55, 3.66, 3.9, 4.3, 4.8, 5.4, 5.9]);
    else if (sc === 'petin') await ult('petin', [3.7, 4.0, 4.5, 5.2], { px: 1.2, py: -0.6, cols: 4 });
    else console.log('unknown scene', sc); }
  console.log('errors', JSON.stringify(T.errors.slice(0, 6))); await T.close();
})().catch(e => { console.error(e); process.exit(1); });
