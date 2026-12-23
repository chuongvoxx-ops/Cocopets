// (BH) captures of Bahamut's fight: PNG frames, a contact strip and an MP4 for the arrival, each of the four attacks and the whole of Final
// Judgement. The body is BAHA_GL when the model is in the build (window.BAHA_GL), else the stand-in rig: the output says which.
// GL=1 forces the effect painter on the software rasteriser (the painter's kinds compile and draw; slow here: minutes to compile).
// usage: HTML=test.html GL=1 node tests/_bahamut-moves-shots.js [arrive,cross,bind,sweep,star,ult,pack,boss] [outdir]
const L = require('./_bahamut-lib.js');
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
(async () => {
  const want = process.argv[2] ? process.argv[2].split(',') : ['arrive', 'cross', 'bind', 'sweep', 'star', 'ult'], OUTD = path.resolve(process.argv[3] || '/home/claude/work/baha-moves/shots');
  fs.mkdirSync(OUTD, { recursive: true });
  const T = await L.open({ gl: !!process.env.GL, k: +(process.env.K || 3), dpr: +(process.env.DPR || 1) });
  console.log('setup', JSON.stringify({ atk: T.setup.atk, place: T.setup.place, painter: T.setup.gl, model: T.setup.model ? 'BAHA_GL' : 'stand-in rig' }));
  const page = T.page, PACK = [[3.2, -2.6], [5.0, -1.2], [1.6, 2.6], [5.2, 2.2], [-2.2, 2.4], [3.6, 0.6], [5.2, 0.4], [-0.6, -3.2]];
  const SEQ = {
    hover: { fps: 10, sec: 0.3, lay: [[3.4, 1.2], [-3.0, 2.2]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); a.bh.thinkT = 1e9; B.step(2.4); a.life = 25;` },   /* (a still beside the pet: the last frame) */
    aether: { fps: 15, sec: 5, lay: PACK.slice(0, 6), pre: `B.place(LAY); const a = B.summon(K, { hold: true }); a.bh.thinkT = 1e9; B.step(2.4); a.life = 25;`, at: [2.6, `const a = B.AN.S.list[0]; B.BH.cast(a, 'bind', { chain: true });`] },   /* (the tendrils' light: the hover, then a bind) */
    crossL: { fps: 30, sec: 1.3, lay: [[-3.6, 0.4]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.9); B.BH.cast(a, 'cross');` },
    starL: { fps: 20, sec: 2.1, lay: [[-3.4, 0.4], [-4.2, 1.0], [-3.0, 1.4], [-4.0, -0.2]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.9); B.BH.cast(a, 'star');` },
    packfight: { fps: 15, sec: 9, lay: PACK, pre: `B.place(LAY.map(q => [q[0], q[1], { free: true, spd: 1.2 }])); const a = B.summon(K, { hold: true }); for (const m of B.mons) { m.x = m.hx; m.y = m.hy; } a.life = 25; a.bh.thinkT = 0;` },   /* (the mind left to itself against a pack that walks) */
    bossfight: { fps: 15, sec: 9, lay: [[3.2, -1.6, { boss: true, r: 1.1 }], [2.0, 2.2], [-2.4, 1.4]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); a.life = 25; a.bh.thinkT = 0;` },
    arrive: { fps: 15, sec: 4.2, lay: PACK.slice(0, 3), pre: `B.place(LAY); B.AN.stop(); Object.assign(B.AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null, q: [] }); B.AN.summon();` },
    cross: { fps: 30, sec: 1.3, lay: [[3.6, -0.3]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.6); B.BH.cast(a, 'cross');` },
    bind: { fps: 20, sec: 3.4, lay: PACK, pre: `B.place(LAY); for (const m of B.mons) m.free = true; const a = B.summon(K, { hold: true }); B.step(0.6); B.BH.cast(a, 'bind', { chain: true });` },
    sweep: { fps: 30, sec: 1.6, lay: [[1.8, -0.4], [-1.4, 1.2], [0.6, 2.2], [-2.0, -1.6], [2.4, 1.6]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.4); a.x = B.me.x + 0.3; a.y = B.me.y - 0.3; B.step(0.2); B.BH.cast(a, 'sweep');` },
    star: { fps: 20, sec: 2.1, lay: [[3.4, -0.6, { boss: true, r: 0.9 }]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.6); B.BH.cast(a, 'star');` },
    pack: { fps: 20, sec: 2.1, lay: [[4.0, -0.6], [4.8, 0.1], [4.3, 0.7], [5.2, -0.4], [3.6, 0.2]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.6); B.BH.cast(a, 'star');` },
    ult: { fps: 15, sec: 8.4, lay: PACK.slice(0, 6), pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.5); a.life = 0.02;` },
    boss: { fps: 15, sec: 8.4, lay: [[3.4, -1.4, { boss: true, r: 1.1 }], [2.4, 2.0], [5.0, 1.6]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.5); a.life = 0.02;` },
  };
  for (const name of want) { const Sq = SEQ[name]; if (!Sq) { console.log('unknown', name); continue; } const dir = path.join(OUTD, name); fs.mkdirSync(dir, { recursive: true }); for (const f of fs.readdirSync(dir)) if (/^f\d+\.png$/.test(f)) fs.unlinkSync(path.join(dir, f));
    const t0 = Date.now(), pre = await page.evaluate(({ src, lay, K }) => { const B = window.__BH, LAY = lay; try { new Function('B', 'LAY', 'K', src)(B, LAY, K); } catch (e) { return String(e && e.message); } return 'ok'; }, { src: Sq.pre, lay: Sq.lay, K: +(process.env.K || 3) });
    const n = Math.round(Sq.sec * Sq.fps), files = []; let worst = 0, err = null;
    for (let i = 0; i < n; i++) { if (Sq.at && i === Math.round(Sq.at[0] * Sq.fps)) await page.evaluate(src => { new Function('B', src)(window.__BH); }, Sq.at[1]);
      const r = await page.evaluate(h => { const B = window.__BH; B.step(h, Math.min(h, 1 / 30)); return B.draw(); }, 1 / Sq.fps); if (r.e) { err = r.e; break; } worst = Math.max(worst, r.ms);
      const f = path.join(dir, 'f' + String(i).padStart(3, '0') + '.png'); await page.screenshot({ path: f, timeout: 900000 }); files.push(f); }
    console.log(name, pre, files.length + ' frames', ((Date.now() - t0) / 1000).toFixed(0) + ' s', 'slowest draw ' + worst.toFixed(0) + ' ms', err ? 'DRAW ERROR ' + err : '');
    if (files.length > 2) { try { execSync(`ffmpeg -y -loglevel error -framerate ${Sq.fps} -i ${dir}/f%03d.png -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p" -c:v libx264 -crf 20 ${OUTD}/${name}.mp4`); } catch (e) { console.log('ffmpeg', e.message.slice(0, 200)); }
      try { const pick = [], m = Math.min(8, files.length); for (let j = 0; j < m; j++) pick.push(files[Math.round(j * (files.length - 1) / Math.max(1, m - 1))]); execSync(`montage ${pick.join(' ')} -tile ${m}x1 -geometry 390x844+2+2 -background '#111' ${OUTD}/${name}-strip.png`); } catch (e) { console.log('montage', e.message.slice(0, 200)); }
      console.log('wrote', `${OUTD}/${name}.mp4`, `${OUTD}/${name}-strip.png`); } }
  console.log('errors', JSON.stringify(T.errors.slice(0, 8))); await T.close();
})().catch(e => { console.error(e); process.exit(1); });
