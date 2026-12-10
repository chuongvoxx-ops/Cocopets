// (v486 ZU) Ulthess's direct strikes on the real stage at the gameplay camera (390 x 844), on the GPU path (a lite build: a software
// rasteriser is slow, so each strike is asked for and the frames stepped until its light is up): the Spear (a leg raised, "1" lit),
// Mandible Snap (the wedge), the Pounce (coiled, the landing lit), a World Flung (in flight, its spot lit); then the stage is left and
// her GPU buffers counted.
// usage: HTML=<a lite build> OUT=dir /home/claude/work/slot.sh node tests/_zu-shots.js [jab snap pounce shot]   env: NOWEBGL=1, LOWFX=1
const { open } = require('/home/claude/work/yc/enter.js');
const path = require('path'), fs = require('fs');
(async () => { const nogl = process.env.NOWEBGL === '1', T = await open({ html: process.env.HTML, gl: nogl ? false : true, noWebGL: nogl, lowFx: process.env.LOWFX === '1' }), { page, errors } = T;
  const OUT = path.resolve(process.env.OUT || 'shots/v486-ZU'), tag = (nogl ? '-2d' : '') + (process.env.LOWFX === '1' ? '-low' : ''); fs.mkdirSync(OUT, { recursive: true }); page.setDefaultTimeout(3600000);
  if (!nogl) await T.M(() => { window.__AUR_GL = 1; window.__AUR_GLHQ = 1; });
  const t0 = Date.now(), log = s => console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s  ' + s);
  await T.stage(5); await page.waitForFunction(() => { const D = window.__pp.arc.game._dbg; return D.g.boss && D.FD && D.FD.FX.mem.stat; }, null, { timeout: 3600000 }); log('in the stage');
  const frames = (n, body) => T.M(async ([n, body]) => { const D = window.__pp.arc.game._dbg, b = D.g.boss, FX = D.FD.FX, M = FX.mem, me = D.me, C = M.C, F = M.F, f = body ? new Function('D', 'b', 'FX', 'M', 'me', 'C', 'F', body) : null; let out = null;
    for (let i = 0; i < n; i++) { me.hp = D.ST.hp; me.noAtk = true; if (f) out = f(D, b, FX, M, me, C, F); if (out === 'stop') break; await new Promise(r => requestAnimationFrame(r)); } const MD = window.__pp.FIEND_DEFS.ulthess.MODEL; return { out, n: MD && MD.G ? MD.G.n : 0, act: b.act, dir: M.dir && M.dir.k, adv: +M.adv.toFixed(2) }; }, [n, body || null]);
  const front = d => `const dx = C.x - b.x, dy = C.y - b.y, L = Math.hypot(dx, dy) || 1;`;
  let r = await frames(400, `D.g.bossIntro = Math.min(D.g.bossIntro, 0.02); M.drop = 0; me.x = C.x + 1; me.y = C.y - 3; me.vx = me.vy = 0; if (b.act === 'idle' && M.bt > 0.3) return 'stop';`); log('awake ' + JSON.stringify(r));
  if (!nogl) { const w0 = Date.now(); for (;;) { r = await frames(3, 'M.wait = 99; me.x = C.x + 1; me.y = C.y - 3;'); if (r.n > 0 || Date.now() - w0 > 2400000) break; await page.waitForTimeout(3000); } log('the GPU model draws ' + JSON.stringify(r)); }
  const want = process.argv.slice(2).length ? process.argv.slice(2) : ['jab', 'snap', 'pounce', 'shot'];
  // where the pet stands for each (from her head toward the disc's centre, a little aside), and when the picture is taken
  const SPOT = { jab: [6.2, 1.4], snap: [3.4, 1.2], pounce: [6.5, -0.8], shot: [7.5, 3.5] };
  for (const k of want) { const [d, side] = SPOT[k];
    // settle her back on the rim at the north, the pet in place, then ask for the strike
    r = await frames(240, `M.nextAct = null; M.dirLeft = 0; M.wait = 99; M.wantTh = -Math.PI / 2; D.banners.length = 0; const P0 = [C.x + ${side}, C.y - 19 + 4.4 + ${d}]; me.x = P0[0]; me.y = P0[1]; me.vx = me.vy = 0; if (b.act === 'idle' && M.adv < 0.05 && Math.abs(M.th + Math.PI / 2) < 0.03 && !M.tells.length) return 'stop'; if (Math.abs(M.th + Math.PI / 2) > 0.03) M.th += Math.sign(-Math.PI / 2 - M.th) * 0.02;`);
    r = await frames(300, `const P0 = [C.x + ${side}, C.y - 19 + 4.4 + ${d}]; me.x = P0[0]; me.y = P0[1]; me.vx = me.vy = 0; if (b.act === 'idle' && !M.dir) { M.nextAct = '${k}'; M.wait = 0; b.actT = 1; return null; }
      const Dd = M.dir; if (!Dd) return null; if ('${k}' === 'shot') { const q = M.shots.find(q => q.t > 0); if (q && q.t > 0.6 * q.fly) return 'stop'; return null; } const s = Dd.cur; if (s && !s.done && s.t - s.arm > 0.66 * s.T) return 'stop';`);
    log(k + ' ' + JSON.stringify(r)); await T.shot(path.join(OUT, k + tag + '.png'));
    await frames(200, `me.x = C.x; me.y = C.y + 6; if (b.act === 'idle' && !M.dir && !M.tells.length) return 'stop';`); }
  if (!nogl) { const g0 = await T.M(() => window.__pp.FIEND_DEFS.ulthess.MODEL.gpuCount()); await T.M(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); }); await page.waitForTimeout(2500); const g1 = await T.M(() => window.__pp.FIEND_DEFS.ulthess.MODEL.gpuCount()); log('GPU buffers in the fight ' + g0 + ', after leaving ' + g1); }
  console.log('errors', errors.length, JSON.stringify(errors.slice(0, 5))); await T.browser.close();
})();
