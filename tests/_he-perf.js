// v476 HE: GPU counters in the Hollow Moon's busiest moments (SwiftShader: relative numbers only, not device timings):
// the Black Sun Siege mid-wave (dozens of foes, the lamp, braziers, threads), the Weighing with its calves, an Ash Fields fight
// with a laser tell and props breaking. Per moment: frames in 4 s, frame ms (mean / max), FGFX flushes and 2D copies a frame,
// the most quads in one frame, monsters alive. env HTML, ONLY (comma list of moments)
const { open } = require('./_he-lib');
(async () => {
  const T = await open({ fast: true, lowFx: !!process.env.LOWFX }), M = T.M, only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const measure = () => M(async () => { const D = window.__pp.arc.game._dbg, NG = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX, fr = () => new Promise(r => requestAnimationFrame(r)); let frames = 0, maxQ = 0, maxCp = 0, maxMs = 0, last = performance.now(); const fl0 = NG && NG.stats ? NG.stats.frames : 0, cp0 = self.PERF ? PERF.cpAcc : 0, t0 = performance.now();
    while (performance.now() - t0 < 4000) { await fr(); const n = performance.now(); maxMs = Math.max(maxMs, n - last); last = n; frames++; if (D.me && !D.me.dead) D.me.hp = D.ST.hp; if (NG && NG.stats) maxQ = Math.max(maxQ, NG.stats.quads || 0); if (self.PERF) maxCp = Math.max(maxCp, PERF.cpF || 0); }
    const A = window.MOON_PROPS, s = A.stats; return { frames, msMean: +(4000 / frames).toFixed(1), msMax: +maxMs.toFixed(0), flushesPerFrame: NG && NG.stats ? +((NG.stats.frames - fl0) / frames).toFixed(2) : null, copiesPerFrame: self.PERF ? +((PERF.cpAcc - cp0) / frames).toFixed(2) : null, maxCopies: maxCp, maxQuads: maxQ, alive: D.mons.filter(m => !m.dead).length, cachedPics: s.cached, textures: s.textures, picMP: +(s.px * 4 / 1e6).toFixed(1) }; });
  const moments = [
    ['siege-wave', 6, async () => { await T.run(1.6, 10); await M(() => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; md.S.intro = false; md.S.waveT = 0.05; md.lotus[0].ch = 1; D.me.x = md.lamp.x; D.me.y = md.lamp.y + 2.5; }); await T.run(9, 20); }],
    ['weighing', 1, async () => { await T.run(1.6, 10); await M(() => { const D = window.__pp.arc.game._dbg, md = D.RIFT.self.mod; md.plates[1].w = 3; md.plates[1].lock = true; const p = md.plates[0]; D.me.x = p.x; D.me.y = p.y; }); await T.run(6, 20); }],
    ['ash-fight', 0, async () => { await T.run(1.5, 10); await M(() => { const D = window.__pp.arc.game._dbg, L = (D.hazards || D.HZ || []).filter(h => h.area); for (const h of L) h.t = 0.2; for (const p of (D.propList || []).slice(0, 4)) { let n = 0; while (!p.broken && n++ < 20) D.RES.hitProp(p, 'gold', 1); } }); await T.run(1, 10); }],
  ];
  for (const [name, si, prep] of moments) { if (only && !only.includes(name)) continue; try { await T.stage(si); await prep(); const r = await measure(); console.log(name, JSON.stringify(r)); } catch (e) { console.log(name, 'ERR', String(e).slice(0, 200)); } }
  console.log('errors', JSON.stringify(T.errors.slice(0, 5))); await T.browser.close();
})();
