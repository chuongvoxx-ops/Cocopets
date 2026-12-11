// v484 XP: the three sections entered and drawn (real frames) in each drawing mode, and what is left on the GPU after leaving.
//   HTML=<test html> MODE=gl|nogl|lowfx|2d node tests/_xp-check.js
//   gl: the GPU painter and CATH_TRIALS_GL forced on SwiftShader (use a lite build: /home/claude/work/xp/scripts/lite.py)
//   nogl: no WebGL at all (the plain 2D drawing of everything) · lowfx: Fewer effects on · 2d: WebGL there, the software rasteriser's default
const { open } = require('/home/claude/work/xc/enter.js');
const html = process.env.HTML || 'test.html', mode = process.env.MODE || '2d';
let fails = 0; const ok = (c, s, x) => { console.log((c ? 'ok   ' : 'FAIL ') + s + (x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) fails++; };
(async () => {
  const T = await open({ html, gl: mode === 'gl' ? true : undefined, noWebGL: mode === 'nogl', lowFx: mode === 'lowfx', dpr: 1 }); const M = T.M;
  if (mode === 'gl') await M(() => { window.__CATHT_GL = 1; });
  const frames = n => M(async n => { for (let i = 0; i < n; i++) await new Promise(r => requestAnimationFrame(r)); }, n);
  for (const st of [0, 2]) { await T.stage([1, 4, 7][st / 2]) /* v485 YC: the sections are stages 1, 4 (st keeps the old section keys 0 / 2 below); v487 YC: the FUNERAL (key 4) is no longer a stage */; await T.run(2.2, 30);
    // put the stage in a state that shows its pieces: the coffin's model turned and the city walked; worlds placed and one carried; the ritual running
    await M(async st => { const D = window.__pp.arc.game._dbg, m = D.RIFT.self.mod, kill = L => { for (const q of L) if (!q.dead) { q.guardFn = null; D.hitMon(q, 1e9, { flat: true }); } }; window.__G = m.CS.GL();
      if (st === 0) { kill(m.guards); m.turn('NE'); m.anchor('NE'); } if (st === 2) { kill(m.packA); kill(m.packB); m.lift('cinder', {}); m.place(0); m.lift('tide', {}); m.place(1); m.lift('seed', {}); }
      if (st === 4) { kill(m.hall); const R = m.R; R.program('veil'); R.program('catch'); R.program('ground'); R.setGate('eye'); m.S.rehearsed = true; m.S.g2Up = true; D.me.x = R.P.lever.x; D.me.y = R.P.lever.y + 0.4; R.begin(); } }, st);
    await T.run(1.5, 40); await frames(4);
    if (st === 0) { await M(() => { const D = window.__pp.arc.game._dbg, m = D.RIFT.self.mod; m.descend(); }); await T.run(2.2, 40); await frames(3); }
    const r = await M(() => { const D = window.__pp.arc.game._dbg, m = D.RIFT.self.mod, G = window.__G, A = window.CATH_PROPS; return { on: G ? G.on() : null, pics: G ? G.pictures : -1, buf: G ? G.gpuBuffers : -1, stats: G ? Object.assign({}, G.STATS) : null, live: !!(A && A.live && A.live(D.RIFT.self.amb.C.X)), goal: D.RIFT.goal().slice(0, 60), where: m.S.where || null }; });
    if (mode === 'gl') ok(r.on && r.pics > 0 && r.buf > 0 && r.stats.fails === 0 && r.stats.lights > 0, `stage ${st}: the pieces are models on the GPU (pictures held, light queued into the environment's passes, no failure)`, r);
    else ok(r.on === false && r.pics === 0 && r.buf === 0, `stage ${st} (${mode}): drawn by the plain 2D (CATH_TRIALS_GL off: nothing rendered, nothing held)`, { on: r.on, pics: r.pics, live: r.live, goal: r.goal });
    // leaving the stage lets everything go
    await M(() => { const P = window.__pp; P.closeArcade(true); }); await T.page.waitForTimeout(400);
    const l = await M(() => { const G = window.__G; return { pics: G.pictures, buf: G.gpuBuffers, released: G.STATS.released }; });
    ok(l.pics === 0 && l.buf === 0, `stage ${st}: after leaving, no picture and no GPU buffer of the trials is held`, l); }
  ok(T.errors.length === 0, 'no page errors', T.errors.slice(0, 4));
  console.log(fails ? `${fails} FAILED` : 'ALL OK'); await T.browser.close(); process.exit(fails ? 1 : 0);
})();
