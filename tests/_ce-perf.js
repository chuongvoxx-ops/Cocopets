// v481 CE: GPU counters in the Sea of Fallen Colours' busiest environment moments, against Rift 09's (the Basilica) same counters, same build,
// same machine (SwiftShader in headless Chromium: relative numbers only, NOT device timings; frame ms from SwiftShader under the shared
// machine's load). Moments: a dense Prism Reefs wave (every monster of the stage pulled round the pet, prism crystals on screen, a laser
// tell), the Painted Horde (its waves at their cap, the rings), the Colourfall (meteor tells and stains, orbs), and Rift 09's Outer Cloister
// wave as the comparison. Per moment: frames in 4 s, frame ms (mean / max), FGFX flushes and 2D copies a frame, the most quads in one frame,
// the GL draw calls a frame (GLM, the brood's / bosses'), the environment's own passes / over passes / folded quads a frame, monsters alive.
// env HTML, ONLY (comma list of moments), LOWFX
const { open } = require('./_ce-lib');
(async () => {
  const T = await open({ fast: true, lowFx: !!process.env.LOWFX }), M = T.M, only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const measure = () => M(async () => { const D = window.__pp.arc.game._dbg, NG = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX, GL = self.GLM || null, fr = () => new Promise(r => requestAnimationFrame(r)); let frames = 0, maxQ = 0, maxCp = 0, maxMs = 0, last = performance.now();
    const fl0 = NG && NG.stats ? NG.stats.frames : 0, cp0 = self.PERF ? PERF.cpAcc : 0, A = window.COL_PROPS, s0 = A ? A.stats : null, B = window.BAS_PROPS, b0 = B ? B.stats : null, t0 = performance.now();
    while (performance.now() - t0 < 4000) { await fr(); const n = performance.now(); maxMs = Math.max(maxMs, n - last); last = n; frames++; if (D.me && !D.me.dead) D.me.hp = D.ST.hp; if (NG && NG.stats) maxQ = Math.max(maxQ, NG.stats.quads || 0); if (self.PERF) maxCp = Math.max(maxCp, PERF.cpF || 0); }
    const s1 = A ? A.stats : null, b1 = B ? B.stats : null;
    return { frames, msMean: +(4000 / frames).toFixed(1), msMax: +maxMs.toFixed(0), flushesPerFrame: NG && NG.stats ? +((NG.stats.frames - fl0) / frames).toFixed(2) : null, copiesPerFrame: self.PERF ? +((PERF.cpAcc - cp0) / frames).toFixed(2) : null, maxQuads: maxQ, maxCopies: maxCp,
      env: s1 && s0 ? { passes: +((s1.passes - s0.passes) / frames).toFixed(2), overPasses: +((s1.overPasses - s0.overPasses) / frames).toFixed(2), folded: +((s1.folded - s0.folded) / frames).toFixed(1) } : null, mons: D.mons.filter(m => !m.dead).length, biome: D.F.biome }; });
  const wave = async () => { await T.run(1.5, 10); await M(() => { const D = window.__pp.arc.game._dbg, me = D.me; let i = 0; for (const m of D.mons) { if (m.dead || m.boss || m.type === 'prismcrystal') continue; const a = i * 2.4, r = 2.5 + (i % 5); const x = me.x + Math.cos(a) * r, y = me.y + Math.sin(a) * r; if (D.walkAt(Math.floor(x), Math.floor(y))) { m.x = x; m.y = y; } m.aggro = true; i++; } }); await T.run(1.0, 10); };
  const moments = [
    ['reef-wave', 'colours', 4, wave],
    ['horde', 'colours', 1, async () => { await T.run(1.6, 10); await M(() => { const md = window.__pp.arc.game._dbg.RIFT.self.mod; md.S.intro = false; md.S.paint = 'R'; }); await T.run(8, 30); }],
    ['colourfall', 'colours', 6, async () => { await T.run(8, 30); }],
    ['deep-wave', 'colours', 7, wave],
    ['basilica-cloister-wave', 'basilica', 0, wave],
  ];
  for (const [name, rift, si, prep] of moments) { if (only && !only.includes(name)) continue; try { if (rift === 'colours') await T.stage(si); else await T.stageRift(rift, si); await prep(); const r = await measure(); console.log(name, JSON.stringify(r)); } catch (e) { console.log(name, 'ERR', String(e).slice(0, 200)); } }
  console.log('errors', JSON.stringify(T.errors.slice(0, 5))); await T.browser.close();
})();
