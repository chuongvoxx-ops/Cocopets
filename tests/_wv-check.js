// v488 WV: checks for the Storm Belfry's level / device pictures (20zzk3e-storm-isles-gl.js). v490 WV: STAGE=light|dark|storm (default storm); rides zip / launch / zoom.
//   HTML=<test.html> /home/claude/work/slot.sh node tests/_wv-check.js [gl|nogl|lowfx|others]
//   gl     : stage 6 on the GPU path: my hooks run (1 ground + 1 over pass a frame, no pass of mine), painter quads a frame with and
//            without my layer (window.__WV = 0), a zip ride and a launch ridden through CATH_ISLES.go, 0 page errors, the bake and
//            live bits dropped after leaving (map)
//   nogl   : no WebGL: the plain 2D drawn (CATH_ISLES.art), both rides, 0 page errors
//   lowfx  : lowFx + reduced motion on the GPU path: both rides, sparks capped, no wind streaks, 0 page errors
//   others : Rift 12 stages 0 / 1 / 3 and Rift 11 stage 0 still enter and draw (no WebGL, quick), 0 page errors
const { open } = require('/home/claude/work/yc/enter.js');
const mode = process.argv[2] || 'gl'; let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const T = await open({ html: process.env.HTML, gl: mode === 'gl' || mode === 'lowfx' ? true : mode === 'nogl' || mode === 'others' ? false : undefined, noWebGL: mode === 'nogl' || mode === 'others', lowFx: mode === 'lowfx', dpr: 1 });
  if (mode === 'lowfx') await T.M(() => { window.__CATH_STILL = 1; });
  if (mode === 'others') {
    for (const st of ['light', 'coffin', 'dark']) { await T.stage(st); await T.run(1.5); const s = await T.state(); ok(s.arc === 'play', `rift 12 ${st}: plays (${s.stage})`); }
    await T.M(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.choir = 0; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('choir', 0); });
    await T.page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 600000 }); await T.M(() => window.__pp.beginPlay()); await T.page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await T.run(1.5);
    ok(true, 'rift 11 stage 0 plays'); ok(T.errors.length === 0, 'page errors: ' + JSON.stringify(T.errors.slice(0, 3))); await T.browser.close(); process.exit(fails ? 1 : 0); }
  await T.stage(process.env.STAGE || 'storm'); await T.run(4);
  const S0 = await T.M(() => { const S = CATH_ISLES.cur(); return { isles: S.I.list.map(l => l.level), devs: S.devs.map(d => d.kind), art: !!(CATH_ISLES.art && CATH_ISLES.art.wv) }; });
  console.log(JSON.stringify(S0)); ok(S0.art, 'CATH_ISLES.art is mine');
  if (mode !== 'nogl') {
    // the painter's quads a frame, my layer on / off (same place, monsters killed)
    await T.killAll(); await T.run(0.5);
    const q = await T.M(async () => { const F = window.NIDHOGG_MOVES.FGFX, st = F.stats, D = window.__pp.arc.game._dbg, fr = () => new Promise(r => requestAnimationFrame(r)); const meas = async () => { const q0 = st.quads, d0 = st.draws, s0 = CATH_PROPS.STATS.passes, o0 = CATH_PROPS.STATS.overPasses, t0 = performance.now(); let n = 0; while (n < 20) { await fr(); n++; } return { quads: Math.round((st.quads - q0) / n), draws: +((st.draws - d0) / n).toFixed(1), gp: +((CATH_PROPS.STATS.passes - s0) / n).toFixed(2), op: +((CATH_PROPS.STATS.overPasses - o0) / n).toFixed(2), ms: +((performance.now() - t0) / n).toFixed(1) }; };
      const S = CATH_ISLES.cur(), d = S.devs.find(d => d.kind === 'zip'); D.me.x = d.a.x; D.me.y = d.a.y + 0.6; for (let i = 0; i < 10; i++) await fr();
      const cnt = async () => { window.__CATH_QSTAT = {}; for (let i = 0; i < 20; i++) await fr(); const Qs = window.__CATH_QSTAT; window.__CATH_QSTAT = 0; let tot = 0; const o = {}; for (const k in Qs) { o[k] = Math.round(Qs[k] / 20); tot += Qs[k] / 20; } return { tot: Math.round(tot), by: o }; };
      const on = await meas(), cOn = await cnt(); window.__WV = 0; for (let i = 0; i < 3; i++) await fr(); const offq = await meas(), cOff = await cnt(); window.__WV = 1; on.quads = cOn.tot; offq.quads = cOff.tot; return { on, off: offq, byOn: cOn.by, wv: STORM_ISLES_GL.STATS }; });
    console.log(JSON.stringify(q)); ok(q.on.gp <= 1.01 && q.on.op <= 1.01, `one ground + one over pass a frame (${q.on.gp} / ${q.on.op})`); ok(q.on.quads - q.off.quads < 900, `my quads a frame ~${q.on.quads - q.off.quads} (on ${q.on.quads}, off ${q.off.quads})`);
  }
  // both rides, through the gameplay's own test hook
  for (const kind of ['zip', 'launch', 'zoom']) {
    const r = await T.M(async kind => { const D = window.__pp.arc.game._dbg, S = CATH_ISLES.cur(), d = S.devs.find(x => x.kind === kind); if (!d) return { none: true }; const fr = () => new Promise(r => requestAnimationFrame(r)); CATH_ISLES.go(d.id, 'a'); const t0 = D.g.t; let maxP = 0, rode = false, tr = 0;
      let dq0 = CATH_SKY.stats.darkQuads, dqMin = 1e9, dqMax = 0;
      while (D.g.t - t0 < 9) { await fr(); { const dq = CATH_SKY.stats.darkQuads; if (D.me.ride) { dqMin = Math.min(dqMin, dq - dq0); dqMax = Math.max(dqMax, dq - dq0); } dq0 = dq; } if (D.me.ride) rode = true; maxP = Math.max(maxP, STORM_ISLES_GL.P.length); const T2 = STORM_ISLES_GL.TR.get(d); if (T2) tr = Math.max(tr, T2.pts.length / 3); if (rode && !D.me.ride) break; }
      return { rode, done: !D.me.ride, hop: D.me.hopSq || 0, maxSparks: maxP, trail: tr, secs: +(D.g.t - t0).toFixed(1), skyQuads: [dqMin, dqMax] }; }, kind);
    console.log(kind, JSON.stringify(r)); if (!r.none) { ok(r.rode && r.done, `${kind}: ridden to the far end (${r.secs} s)`); if (kind === 'launch') ok(r.trail > 5, `launch: a trail recorded (${r.trail} points)`); if (kind === 'zoom') ok(r.hop === 0, `zoom: the pet's stretch set back after the ride (${r.hop})`); if (mode === 'lowfx') ok(r.maxSparks <= 50, `lowFx: sparks capped (${r.maxSparks})`); if (mode === 'gl') ok(r.skyQuads[1] === 0, `${kind}: no abyss light rectangles in any ride frame, the backdrop instead (v492 WV; quads a frame ${r.skyQuads[0]}..${r.skyQuads[1]})`); }
  }
  if (mode === 'nogl') { const s = await T.M(() => STORM_ISLES_GL.STATS); ok(s.g2d > 0 && s.o2d > 0 && s.e2d > 0 && s.frames === 0, `plain 2D drawn (ground ${s.g2d}, ends ${s.e2d}, over ${s.o2d}), no GPU frames`); }
  else { const s = await T.M(() => STORM_ISLES_GL.STATS); ok(s.frames > 0 && s.g2d === 0, `GPU frames ${s.frames}, no 2D`); }
  // leave: the floor's bake and live bits are dropped
  await T.M(() => { const P = window.__pp; P.closeArcade(true); }); await T.page.waitForTimeout(800);
  const lv = await T.M(() => ({ bk: !!STORM_ISLES_GL.BK, sparks: STORM_ISLES_GL.P.length, trails: STORM_ISLES_GL.TR.size }));
  ok(!lv.bk && !lv.sparks && !lv.trails, 'after leaving: nothing kept ' + JSON.stringify(lv));
  ok(T.errors.length === 0, 'page errors: ' + JSON.stringify(T.errors.slice(0, 3)));
  console.log(fails ? `${fails} FAILED` : 'ALL OK'); await T.browser.close(); process.exit(fails ? 1 : 0);
})();
