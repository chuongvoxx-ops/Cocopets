// (BH-fx) captures of Bahamut's effects in the real dungeon with the real model (the Bahamut harness, tests/_bahamut-lib.js): PNG frames, a contact
// strip and an MP4 for the arrival, each attack, the dismissal and the whole of Final Judgement; LOW=1 Fewer effects, RM=1 reduced motion, FB=1 the 2D
// fallback (no painter). Full resolution: DPR=2 (HQ=1 the model's full detail). Software rendering here: slow, and frame times are not a device's.
// usage: HTML=test.html GL=1 [DPR=2 HQ=1 LOW=1 RM=1] node tests/_bahamut-fx-shots.js [arrive,cross,bind,sweep,star,pack,ult,boss,leave] [outdir]
const L = require('./_bahamut-lib.js');
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
(async () => {
  const want = process.argv[2] ? process.argv[2].split(',') : ['arrive', 'cross', 'bind', 'sweep', 'star', 'ult', 'leave'], OUTD = path.resolve(process.argv[3] || '/home/claude/work/bh-fx/shots');
  fs.mkdirSync(OUTD, { recursive: true }); const DPR = +(process.env.DPR || 1), W = 390, H = 844;
  const T = await L.open({ gl: !!process.env.GL, k: +(process.env.K || 3), dpr: DPR });
  console.log('setup', JSON.stringify({ atk: T.setup.atk, place: T.setup.place, painter: T.setup.gl, model: T.setup.model ? 'BAHA_GL' : 'stand-in rig', dpr: DPR, low: process.env.LOW === '1', rm: process.env.RM === '1' }));
  const page = T.page, PACK = [[3.2, -2.6], [5.0, -1.2], [1.6, 2.6], [5.2, 2.2], [-2.2, 2.4], [3.6, 0.6], [5.2, 0.4], [-0.6, -3.2]];
  await page.evaluate(({ low, rm }) => { const P = window.__pp; if (low) P.st.lowFx = true; window.__fxInfo = { low: !!P.st.lowFx, rm: matchMedia('(prefers-reduced-motion: reduce)').matches }; }, { low: process.env.LOW === '1', rm: process.env.RM === '1' });
  const SEQ = {
    arrive: { fps: 15, sec: 4.2, lay: PACK.slice(0, 3), pre: `B.place(LAY); B.AN.stop(); Object.assign(B.AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null, q: [] }); B.AN.summon();` },
    cross: { fps: 30, sec: 1.5, lay: [[3.6, -0.3]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.6); B.BH.cast(a, 'cross');` },
    bind: { fps: 20, sec: 3.4, lay: PACK, pre: `B.place(LAY); for (const m of B.mons) m.free = true; const a = B.summon(K, { hold: true }); B.step(0.6); B.BH.cast(a, 'bind', { chain: true });` },
    sweep: { fps: 30, sec: 1.7, lay: [[1.8, -0.4], [-1.4, 1.2], [0.6, 2.2], [-2.0, -1.6], [2.4, 1.6]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.4); a.x = B.me.x + 0.3; a.y = B.me.y - 0.3; B.step(0.2); B.BH.cast(a, 'sweep');` },
    star: { fps: 20, sec: 2.1, lay: [[3.4, -0.6, { boss: true, r: 0.9 }]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.6); B.BH.cast(a, 'star');` },
    pack: { fps: 20, sec: 2.1, lay: [[4.0, -0.6], [4.8, 0.1], [4.3, 0.7], [5.2, -0.4], [3.6, 0.2]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.6); B.BH.cast(a, 'star');` },
    ult: { fps: 15, sec: 8.4, lay: PACK.slice(0, 6), pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.5); a.life = 0.02;` },
    /* the whole judgement and the ten seconds after it (the aftermath it leaves in the room, his leaving in between) */
    ultlong: { fps: 12, sec: 18.5, strip: 12, lay: PACK.slice(0, 6), pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.5); a.life = 0.02;` },
    boss: { fps: 15, sec: 8.4, lay: [[3.4, -1.4, { boss: true, r: 1.1 }], [2.4, 2.0], [5.0, 1.6]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.5); a.life = 0.02;` },
    /* the dismissal: his time run out, the judgement over (stepped unseen), then the leaving frame by frame */
    leave: { fps: 20, sec: 2.4, lay: PACK.slice(0, 2), pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.5); a.life = 0.02; let n = 0; while (n++ < 1200 && a.st !== 'leave' && B.AN.S.list.includes(a)) B.step(1 / 30, 1 / 30);` },
  };
  for (const name of want) { const Sq = SEQ[name]; if (!Sq) { console.log('unknown', name); continue; } const dir = path.join(OUTD, name); fs.mkdirSync(dir, { recursive: true }); for (const f of fs.readdirSync(dir)) if (/^f\d+\.png$/.test(f)) fs.unlinkSync(path.join(dir, f));
    const t0 = Date.now(), pre = await page.evaluate(({ src, lay, K }) => { const B = window.__BH, LAY = lay; try { new Function('B', 'LAY', 'K', src)(B, LAY, K); } catch (e) { return String(e && e.message); } return 'ok'; }, { src: Sq.pre, lay: Sq.lay, K: +(process.env.K || 3) });
    const n = Math.round(Sq.sec * Sq.fps), files = []; let worst = 0, err = null, mq = 0, mv = 0;
    for (let i = 0; i < n; i++) { const r = await page.evaluate(h => { const B = window.__BH, F = window.NIDHOGG_MOVES.FGFX; B.step(h, Math.min(h, 1 / 30)); const d = B.draw(); d.q = F && F.stats ? F.stats.quads : 0; const M = B.BH.FX.M3.stats; d.v = M.passes ? M.calls : 0; M.passes = 0; return d; }, 1 / Sq.fps); if (r.e) { err = r.e; break; } worst = Math.max(worst, r.ms); mq = Math.max(mq, r.q || 0); mv = Math.max(mv, r.v || 0);
      const f = path.join(dir, 'f' + String(i).padStart(3, '0') + '.png'); await page.screenshot({ path: f, timeout: 900000 }); files.push(f); }
    console.log(name, pre, files.length + ' frames', ((Date.now() - t0) / 1000).toFixed(0) + ' s', 'slowest draw ' + worst.toFixed(0) + ' ms', 'painter quads ' + mq, 'volumes ' + mv, err ? 'DRAW ERROR ' + err : '');
    if (files.length > 2) { try { execSync(`ffmpeg -y -loglevel error -framerate ${Sq.fps} -i ${dir}/f%03d.png -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p" -c:v libx264 -crf 18 ${OUTD}/${name}.mp4`); } catch (e) { console.log('ffmpeg', e.message.slice(0, 200)); }
      try { const pick = [], m = Math.min(Sq.strip || 8, files.length); for (let j = 0; j < m; j++) pick.push(files[Math.round(j * (files.length - 1) / Math.max(1, m - 1))]); execSync(`montage ${pick.join(' ')} -tile ${m}x1 -geometry ${W * DPR}x${H * DPR}+2+2 -background '#111' ${OUTD}/${name}-strip.png`); } catch (e) { console.log('montage', e.message.slice(0, 200)); }
      console.log('wrote', `${OUTD}/${name}.mp4`, `${OUTD}/${name}-strip.png`); } }
  console.log('info', JSON.stringify(await page.evaluate(() => ({ fxv: window.GLM_FXV ? window.GLM_FXV.info : null, cut: window.__sharedCut || 0, tiers: window.__fxInfo })))); console.log('errors', JSON.stringify(T.errors.slice(0, 8))); await T.close();
})().catch(e => { console.error(e); process.exit(1); });
