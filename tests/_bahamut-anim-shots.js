// (BH-anim) captures of Bahamut's ANIMATION in the real dungeon at fight size (the phone's screen, 390 x 844): MP4s, PNG frames and contact strips
// of the hover, travel with turns, each of the four attacks, the arrival, the whole of Final Judgement and the dismissal. The body is BAHA_GL (GL=1
// forces it and the effect painter on this machine's software rasteriser; the OTHER models' shared shader is trimmed as tests/_bahamut-lib.js says).
// usage: HTML=test.html GL=1 [HQ=1 DPR=2] node tests/_bahamut-anim-shots.js [hover,travel,cross,crossL,bind,sweep,star,arrive,ult,leave,warn,fight] [outdir]
//   FPS=n overrides a clip's frame rate; RM=1 turns reduced motion on; each clip also gets <name>-crop.mp4 / <name>-strip.png cut round him.
const L = require('./_bahamut-lib.js');
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
(async () => {
  const want = process.argv[2] ? process.argv[2].split(',') : ['hover', 'travel', 'cross', 'bind', 'sweep', 'star', 'arrive', 'ult', 'leave'], OUTD = path.resolve(process.argv[3] || '/home/claude/work/bh-anim/shots');
  fs.mkdirSync(OUTD, { recursive: true }); const DPR = +(process.env.DPR || 1);
  const T = await L.open({ gl: !!process.env.GL, k: +(process.env.K || 3), dpr: DPR });
  console.log('setup', JSON.stringify({ atk: T.setup.atk, place: T.setup.place, painter: T.setup.gl, model: T.setup.model ? 'BAHA_GL' : 'stand-in rig' }));
  if (process.env.RM === '1') await T.page.evaluate(() => { try { reduceMotion = true; } catch (e) { window.reduceMotion = true; } });
  const page = T.page, PACK = [[3.2, -2.6], [5.0, -1.2], [1.6, 2.6], [5.2, 2.2], [-2.2, 2.4], [3.6, 0.6], [5.2, 0.4], [-0.6, -3.2]], HOLD = `a.life = 25; a.bh.thinkT = 1e9;`;
  /* a clip: pre (once), each (before every simulated step of 1/60 s), at [[t, code]], skip (s simulated before the first captured frame) */
  const SEQ = {
    hover: { fps: 24, sec: 4, lay: [[3.4, 1.2], [-3.0, 2.2]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); a.bh.thinkT = 1e9; B.step(1.2); a.life = 25;`, each: HOLD },
    travel: { fps: 24, sec: 8, lay: [], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); a.bh.thinkT = 1e9; B.step(1.0); a.life = 25; B.home0 = { x: B.home.x, y: B.home.y }; B.wt = 0;`,
      each: HOLD + ` B.wt += H; const w = B.wt, u = Math.min(1, w / 0.6), f = w < 6.2 ? 1 : Math.max(0, 1 - (w - 6.2) / 0.5); B.home.x = B.home0.x + u * f * (2.6 * Math.sin(w * 1.0) + 0.9 * Math.sin(w * 2.3)); B.home.y = B.home0.y + u * f * (1.5 * Math.sin(w * 0.8 + 1) - 1.5 * Math.sin(1));` },
    cross: { fps: 30, sec: 1.9, lay: [[3.6, -0.3]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.6);`, at: [[0.3, `B.BH.cast(a, 'cross');`]], each: HOLD },
    crossL: { fps: 30, sec: 1.9, lay: [[-3.6, 0.4]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.9);`, at: [[0.3, `B.BH.cast(a, 'cross');`]], each: HOLD },
    bind: { fps: 30, sec: 2.6, lay: PACK, pre: `B.place(LAY); for (const m of B.mons) m.free = true; const a = B.summon(K, { hold: true }); B.step(0.6);`, at: [[0.3, `B.BH.cast(a, 'bind', {});`]], each: HOLD },
    sweep: { fps: 30, sec: 2.4, lay: [[1.8, -0.4], [-1.4, 1.2], [0.6, 2.2], [-2.0, -1.6], [2.4, 1.6]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.4); a.x = B.me.x + 0.3; a.y = B.me.y - 0.3; B.step(0.5);`, at: [[0.3, `B.BH.cast(a, 'sweep');`]], each: HOLD },
    star: { fps: 30, sec: 2.9, lay: [[3.4, -0.6, { boss: true, r: 0.9 }]], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.6);`, at: [[0.3, `B.BH.cast(a, 'star');`]], each: HOLD },
    arrive: { fps: 24, sec: 4.8, lay: PACK.slice(0, 3), pre: `B.place(LAY); B.AN.stop(); Object.assign(B.AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null, q: [] }); B.AN.summon();`, each: `if (a) { a.life = Math.max(a.life, 20); if (a.bh) a.bh.thinkT = 1e9; }` },
    ult: { fps: 24, sec: 9.6, lay: PACK.slice(0, 6), pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.5); a.life = 0.02;`, each: `` },
    leave: { fps: 30, sec: 2.2, skip: 7.4, lay: PACK.slice(0, 6), pre: `B.place(LAY); const a = B.summon(K, { hold: true }); B.step(0.5); a.life = 0.02;`, each: `` },
    /* an enemy's warning zone opening under his wings: he rises and draws the lower pair in (20gd's lift) */
    warn: { fps: 24, sec: 4, lay: [], pre: `B.place(LAY); const a = B.summon(K, { hold: true }); a.bh.thinkT = 1e9; B.step(1.2); a.life = 25; B.keepZ = 1;`, at: [[0.8, `B.wz = { kind: 'warn', own: 'enemy', color: '#FF4D6D', x: a.x + 0.4, y: a.y + 0.3, r: 1.5, life: 2.0, max: 2.0, keep: true }; B.D.zones.push(B.wz);`], [3.0, `const i = B.D.zones.indexOf(B.wz); if (i >= 0) B.D.zones.splice(i, 1);`]], each: HOLD + ` if (B.wz && B.wz.life < 0.3 && B.sq.t < 2.9) B.wz.life = 0.3;` },
    fight: { fps: 20, sec: 10, lay: PACK, pre: `B.place(LAY.map(q => [q[0], q[1], { free: true, spd: 1.2 }])); const a = B.summon(K, { hold: true }); for (const m of B.mons) { m.x = m.hx; m.y = m.hy; } a.life = 25; a.bh.thinkT = 0;`, each: `a.life = Math.max(a.life, 12);` },
  };
  for (const name of want) { const Sq = SEQ[name]; if (!Sq) { console.log('unknown', name); continue; } const dir = path.join(OUTD, name); fs.mkdirSync(dir, { recursive: true }); for (const f of fs.readdirSync(dir)) if (/^[fc]\d+\.png$/.test(f)) fs.unlinkSync(path.join(dir, f));
    const fps = +(process.env.FPS || Sq.fps), t0 = Date.now(), K = +(process.env.K || 3);
    const pre = await page.evaluate(({ Sq, K }) => { const B = window.__BH, LAY = Sq.lay; try { new Function('B', 'LAY', 'K', Sq.pre)(B, LAY, K); } catch (e) { return String(e && e.stack); }
      B.sq = { each: Sq.each ? new Function('B', 'a', 'H', Sq.each) : null, at: (Sq.at || []).map(q => [q[0], new Function('B', 'a', q[1]), 0]), t: 0, last: null };
      /* one captured frame: the simulation in 1/60 s steps, then the game's own draw; answers where he is on the screen */
      B.frame = h => { const q = B.sq, n = Math.max(1, Math.round(h * 60)); for (let i = 0; i < n; i++) { const a = B.a(); for (const e of q.at) if (!e[2] && q.t >= e[0]) { e[2] = 1; e[1](B, a); } if (q.each) q.each(B, a, 1 / 60); B.step(1 / 60, 1 / 60); q.t += 1 / 60; }
        const a = B.a() || q.last, r = B.draw(); if (a) { q.last = a; try { r.x = B.D.X.sx(a.x); r.y = B.D.X.sy(a.y); r.z = a.bhS.z * a.bhS.tile; r.st = a.st; r.act = a.bh && a.bh.act ? a.bh.act.kind : ''; } catch (e) {} } return r; };
      if (Sq.skip) { const n = Math.round(Sq.skip * 60); for (let i = 0; i < n; i++) { const a = B.a(); if (B.sq.each) B.sq.each(B, a, 1 / 60); B.step(1 / 60, 1 / 60); } } return 'ok'; }, { Sq, K });
    const n = Math.round(Sq.sec * fps), files = [], crops = [], COST = process.env.COST === '1', msL = [], mdL = []; let worst = 0, err = null, cx = null, cy = null;
    for (let i = 0; i < n; i++) { const r = await page.evaluate(h => window.__BH.frame(h), 1 / fps); if (r.e) { err = r.e; break; } worst = Math.max(worst, r.ms);
      /* (COST=1: no pictures; the game's whole draw and the model's own share of it, a frame) */
      if (COST) { msL.push(r.ms); mdL.push(await page.evaluate(() => { const s = window.BAHA_GL && window.BAHA_GL.STATS; return s ? [s.ms, s.msPose, s.tris, s.calls] : null; })); continue; }
      const f = path.join(dir, 'f' + String(i).padStart(3, '0') + '.png'); await page.screenshot({ path: f, timeout: 900000 }); files.push(f);
      if (r.x != null) { const tx = Math.max(180, Math.min(210, r.x)), ty = Math.max(200, Math.min(640, r.y - r.z * 0.8)); cx = cx == null ? tx : cx + (tx - cx) * 0.12; cy = cy == null ? ty : cy + (ty - cy) * 0.12; } crops.push([Math.round((cx || 195) - 180) * DPR, Math.round((cy || 300) - 190) * DPR]); }
    if (COST) { const med = a => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; }, w = msL.slice(Math.min(8, msL.length >> 1)), m = mdL.filter(Boolean).slice(Math.min(8, mdL.length >> 1)); console.log(name, pre, 'COST over ' + w.length + ' frames: whole draw median ' + med(w).toFixed(1) + ' ms, mean ' + (w.reduce((a, b) => a + b, 0) / w.length).toFixed(1) + ' ms' + (m.length ? '; the model: draw median ' + med(m.map(q => q[0])).toFixed(1) + ' ms, pose ' + med(m.map(q => q[1])).toFixed(2) + ' ms, ' + m[m.length - 1][2] + ' tris in ' + m[m.length - 1][3] + ' draws' : '')); continue; }
    console.log(name, pre, files.length + ' frames', ((Date.now() - t0) / 1000).toFixed(0) + ' s', 'slowest draw ' + worst.toFixed(0) + ' ms', err ? 'DRAW ERROR ' + err : '');
    if (files.length > 2) { try { execSync(`ffmpeg -y -loglevel error -framerate ${fps} -i ${dir}/f%03d.png -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p" -c:v libx264 -crf 18 ${OUTD}/${name}.mp4`);
        files.forEach((f, i) => execSync(`convert ${f} -crop ${360 * DPR}x${360 * DPR}+${Math.max(0, crops[i][0])}+${Math.max(0, crops[i][1])} +repage ${dir}/c${String(i).padStart(3, '0')}.png`));
        execSync(`ffmpeg -y -loglevel error -framerate ${fps} -i ${dir}/c%03d.png -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p" -c:v libx264 -crf 18 ${OUTD}/${name}-crop.mp4`);
        const m = Math.min(+(process.env.STRIP || 16), files.length), pick = []; for (let j = 0; j < m; j++) pick.push(`${dir}/c${String(Math.round(j * (files.length - 1) / Math.max(1, m - 1))).padStart(3, '0')}.png`); execSync(`montage ${pick.join(' ')} -tile 8x -geometry ${300}x${300}+2+2 -background '#111' ${OUTD}/${name}-strip.png`); } catch (e) { console.log('encode', e.message.slice(0, 300)); }
      console.log('wrote', `${OUTD}/${name}.mp4`, `${OUTD}/${name}-crop.mp4`, `${OUTD}/${name}-strip.png`); } }
  console.log('errors', JSON.stringify(T.errors.slice(0, 8))); await T.close();
})().catch(e => { console.error(e); process.exit(1); });
