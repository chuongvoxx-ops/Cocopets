// (BH) frame cost of Bahamut in a fight, against no summon and against the previous heaviest Anima (Jörmungandr: v614's table), alone and
// with both bound. The same floor, seed, room, eight durable dummies and pet path for every scenario; each frame = one 30 Hz update + one draw,
// timed with performance.now(). Phases: idle (no summon), arrival, movement (the pet walks, the Anima follows), the four attacks, the
// ultimate, cleanup; per phase the median and 95th percentile frame time, the effect painter's draw calls and quads, the effect volumes'
// pass (draws, triangles), BAHA_GL.stats() when the model is in the build; the JS heap at each phase's end; then four summon / dismiss
// cycles (heap, live effects, GPU buffers held).
// THIS MACHINE RENDERS IN SOFTWARE (SwiftShader, 2 cores): the numbers are RELATIVE (scenario against scenario), never device frame times.
// Real-GPU numbers must be read on a device: the developer menu's Renderer readout (see the NOTES line).
// usage: HTML=test.html GL=1 node tests/_bahamut-moves-perf.js [scenarios: none,heavy,baha,both] [out.json]
const L = require('./_bahamut-lib.js'); const fs = require('fs');
(async () => {
  const want = process.argv[2] ? process.argv[2].split(',') : ['none', 'heavy', 'baha', 'both'], HEAVY = process.env.HEAVY || 'aquarius', out = {}; let browser = null;
  const KITS = { baha: { eq: 'ophiuchus' }, heavy: { eq: HEAVY }, both: { eq: 'ophiuchus', res: HEAVY } };
  for (const sc of want) { const T = await L.open(Object.assign({ gl: !!process.env.GL, browser }, KITS[sc] || KITS.baha)); browser = T.browser; const page = T.page;
    console.log('--- ' + sc + ': ' + JSON.stringify(T.setup.kit) + ' painter ' + T.setup.gl + ' model ' + (T.setup.model ? 'BAHA_GL' : 'stand-in'));
    const r = await page.evaluate(({ sc, HEAVY }) => { const B = window.__BH, AN = B.AN, me = B.me, F = window.NIDHOGG_MOVES && window.NIDHOGG_MOVES.FGFX, res = {}, HK = { aquarius: 'jr', leo: 'mi', virgo: 'gb', gemini: 'rz' }[HEAVY];
      const LAY = [[3.2, -2.6], [4.8, -1.2], [1.6, 2.6], [4.8, 2.2], [-2.2, 2.4], [3.6, 0.6], [4.3, -3.3], [2.4, 3.3]]; B.place(LAY.map(q => [q[0], q[1], { spd: 1 }]));
      const q = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? [+s[s.length >> 1].toFixed(1), +s[Math.min(s.length - 1, Math.floor(s.length * 0.95))].toFixed(1)] : [0, 0]; };
      let walk = false, wt = 0;
      const frame = (rec) => { const f0 = F ? F.stats.frames : 0, r0 = F ? (F.stats.runs || 0) : 0, t0 = performance.now(); if (walk) { wt += 1 / 30; B.home.x = B.home0.x + Math.sin(wt * 1.3) * 1.6; B.home.y = B.home0.y + Math.cos(wt * 0.9) * 1.2; } B.step(1 / 30, 1 / 30); const t1 = performance.now(), d = B.draw(), t2 = performance.now(); if (d.e) throw new Error(d.e);
        rec.f.push(t2 - t0); rec.u.push(t1 - t0); rec.d.push(t2 - t1); if (F) { rec.pass.push(F.stats.frames - f0); rec.copy.push((F.stats.runs || 0) - r0); rec.draws = Math.max(rec.draws, F.stats.draws || 0); rec.quads = Math.max(rec.quads, F.stats.quads || 0); } const M3 = AN.bh && AN.bh.FX && AN.bh.FX.M3.stats; if (M3 && M3.passes) { rec.m3 = [Math.max(rec.m3[0], M3.calls), Math.max(rec.m3[1], M3.tris), M3.W + 'x' + M3.H]; M3.passes = 0; }
        try { if (window.BAHA_GL && window.BAHA_GL.stats) { const s = window.BAHA_GL.stats(); rec.gl = [Math.max(rec.gl[0], s.draws || 0), Math.max(rec.gl[1], s.tris || 0), s.passes || 0]; } } catch (e) {} };
      const phase = (name, run) => { const rec = { f: [], u: [], d: [], pass: [], copy: [], draws: 0, quads: 0, m3: [0, 0, ''], gl: [0, 0, 0] }; run(rec); res[name] = { n: rec.f.length, frame: q(rec.f), update: q(rec.u), draw: q(rec.d), first: +(rec.f[0] || 0).toFixed(0), painter: [rec.draws, rec.quads], passes: q(rec.pass), copies: q(rec.copy), volumes: rec.m3, model: rec.gl, heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null }; };
      B.home0 = { x: B.home.x, y: B.home.y }; const hold = () => { for (const a of AN.S.list) { if (a.bh) a.bh.thinkT = 1e9; if (HK && a[HK]) a[HK].gap = 1e9; } };
      // warm: a few frames first (the first draws compile the shaders: cold start, kept apart)
      phase('cold', rec => { for (let i = 0; i < 4; i++) frame(rec); }); phase('idle', rec => { for (let i = 0; i < 60; i++) frame(rec); });
      AN.stop(); Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null, q: [] }); B.D.g.cineT = 0; const NONE = sc === 'none'; if (!NONE) AN.summon();
      const ready = () => AN.S.list.every(a => a.st === 'fight' && (!a.bh || a.bh.ready) && (!HK || !a[HK] || a[HK].ready !== false) && a.life < 29.9);
      phase('arrival', rec => { let n = 0; while (n < 300 && (NONE ? n < 105 : !ready())) { hold(); frame(rec); n++; } });
      phase('move', rec => { walk = true; for (let i = 0; i < 75; i++) { hold(); for (const a of AN.S.list) a.life = 25; frame(rec); } walk = false; B.home.x = B.home0.x; B.home.y = B.home0.y; });
      phase('attacks', rec => { const ba = B.a(), ha = AN.S.list.find(a => a.id === HEAVY), HM = HK && AN[HK === 'lvS' ? 'lv' : HK]; const bk = ['cross', 'bind', 'sweep', 'star'], hk = { aquarius: ['lance', 'curr', 'del', 'bind'], leo: ['claw', 'roar', 'charge', 'storm'] }[HEAVY] || [];
        for (let i = 0; i < 4; i++) { for (const a of AN.S.list) a.life = 25; hold(); if (ba) { if (bk[i] === 'sweep') { ba.x = me.x + 0.3; ba.y = me.y - 0.3; } AN.bh.cast(ba, bk[i]); } if (ha && HM && HM.cast && hk[i]) { try { HM.cast(ha, hk[i]); } catch (e) {} }
          let n = 0; while (n < 100 && ((ba && (ba.bh.act || AN.bh.crescents)) || (ha && HK && ha[HK] && ha[HK].act) || n < (NONE ? 45 : 20))) { for (const a of AN.S.list) { a.life = 25; if (a.bh) a.bh.thinkT = 1e9; if (HK && a[HK]) a[HK].gap = 1e9; } frame(rec); n++; } } });
      phase('ultimate', rec => { for (const a of AN.S.list) { if (a.bh && a.bh.act) AN.bh.interrupt(a); a.life = 0.02; } let n = 0; while (n < 700 && (NONE ? n < 240 : AN.S.list.length)) { for (const a of AN.S.list) if (a.bh) a.bh.thinkT = 1e9; frame(rec); n++; } });
      phase('cleanup', rec => { for (let i = 0; i < 45; i++) frame(rec); });
      // summon / dismiss cycles: what is still held after each
      res.cycles = []; for (let c = 0; c < (NONE ? 0 : 4); c++) { Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null, q: [] }); AN.summon(); const rec = { f: [], u: [], d: [], pass: [], copy: [], draws: 0, quads: 0, m3: [0, 0, ''], gl: [0, 0, 0] }; for (let i = 0; i < 100; i++) { for (const a of AN.S.list) a.life = Math.max(a.life, 20); frame(rec); } AN.stop(); Object.assign(AN.S, { list: [], fx: [] }); for (let i = 0; i < 20; i++) frame(rec);
        const M = AN.bh && AN.bh.FX && AN.bh.FX.M3.meshes; res.cycles.push({ heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null, fx: AN.bh ? AN.bh.FX.count() : 0, cres: AN.bh ? AN.bh.crescents : 0, volBufs: M ? Object.values(M).filter(m => m && m.gl).length : 0, modelBufs: (() => { try { return window.BAHA_GL && window.BAHA_GL.stats ? window.BAHA_GL.stats().bufs || 0 : 0; } catch (e) { return -1; } })(), frame: q(rec.f) }); }
      res.renderer = F ? F.info() : null; return res; }, { sc, HEAVY });
    out[sc] = r; for (const ph of ['cold', 'idle', 'arrival', 'move', 'attacks', 'ultimate', 'cleanup']) { const p = r[ph]; console.log(ph.padEnd(9) + ' n ' + String(p.n).padStart(3) + '  frame median ' + p.frame[0] + ' p95 ' + p.frame[1] + ' ms  (update ' + p.update[0] + ' / ' + p.update[1] + ', draw ' + p.draw[0] + ' / ' + p.draw[1] + ')  painter ' + p.painter[0] + ' draws ' + p.painter[1] + ' quads, ' + p.passes[0] + '/' + p.passes[1] + ' painter passes a frame (median/p95), ' + p.copies[0] + '/' + p.copies[1] + ' copies  volumes ' + p.volumes[0] + ' draws ' + p.volumes[1] + ' tris ' + p.volumes[2] + '  model ' + p.model.join('/') + '  heap ' + p.heapMB + ' MB'); }
    console.log('cycles ' + JSON.stringify(r.cycles)); console.log('renderer ' + JSON.stringify(r.renderer)); if (T.errors.length) console.log('errors', T.errors.slice(0, 4)); await page.close(); }
  if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1)); if (browser) await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
