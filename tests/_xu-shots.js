// (v484 XU) Ulthess on the real stage at the gameplay camera (390 x 844), on the GPU path (a software rasteriser is slow: the fight's
// state is stepped by hand to each moment rather than played): idle at the rim, an overload with its tell and the pet channelling,
// the stagger, the open cage, her death's bridge; then the stage is left and her GPU buffers counted.
// usage: HTML=<a lite build> OUT=dir /home/claude/work/slot.sh node tests/_xu-shots.js   env: LOWFX=1, NOWEBGL=1 (the plain 2D), DPR
const { open } = require('/home/claude/work/xc/enter.js');
const path = require('path'), fs = require('fs');
(async () => { const nogl = process.env.NOWEBGL === '1', T = await open({ html: process.env.HTML, gl: nogl ? false : true, noWebGL: nogl, lowFx: process.env.LOWFX === '1', dpr: +(process.env.DPR || 1) }), { page, errors } = T;
  const OUT = path.resolve(process.env.OUT || 'shots/v484-XU'), tag = (nogl ? '-2d' : '') + (process.env.LOWFX === '1' ? '-low' : ''); fs.mkdirSync(OUT, { recursive: true }); page.setDefaultTimeout(3600000);
  page.on('console', m => { if (/Ulthess|CATH_FEED|CathFeed|shader|Shader/.test(m.text())) console.log('console: ' + m.text().slice(0, 500)); });
  if (!nogl) await T.M(() => { window.__AUR_GL = 1; window.__AUR_GLHQ = 1; });
  const t0 = Date.now(), log = s => console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s  ' + s);
  await T.stage(5) /* v485 YC: Ulthess is stage 5 of the nine (was 3) */; await page.waitForFunction(() => { const D = window.__pp.arc.game._dbg; return D.g.boss && D.FD && D.FD.FX.mem.stat; }, null, { timeout: 3600000 }); log('in the stage');
  const frames = (n, body) => T.M(async ([n, body]) => { const D = window.__pp.arc.game._dbg, b = D.g.boss, FX = D.FD.FX, M = FX.mem, me = D.me, C = M.C, F = M.F, f = body ? new Function('D', 'b', 'FX', 'M', 'me', 'C', 'F', body) : null; let out = null;
    for (let i = 0; i < n; i++) { me.hp = D.ST.hp; if (f) out = f(D, b, FX, M, me, C, F); if (out === 'stop') break; await new Promise(r => requestAnimationFrame(r)); } const MD = window.__pp.FIEND_DEFS.ulthess.MODEL; return { out, n: MD && MD.G ? MD.G.n : 0, info: MD && MD.info ? MD.info() : null, act: b.act, T: Math.round(FX.Tz() * 10) / 10 }; }, [n, body || null]);
  const front = `const dx = C.x - b.x, dy = C.y - b.y, d = Math.hypot(dx, dy) || 1; me.x = b.x + dx / d * 3.2 + 1.2; me.y = b.y + dy / d * 3.2; me.vx = me.vy = 0;`;
  const shot = async n => { await T.shot(path.join(OUT, n + tag + '.png')); log('shot ' + n); };
  // her wake skipped; the pet before her head
  let r = await frames(400, `D.g.bossIntro = Math.min(D.g.bossIntro, 0.02); M.drop = 0; ${front} if (b.act === 'idle' && M.bt > 0.3) return 'stop';`); log('awake ' + JSON.stringify(r));
  if (!nogl) { const w0 = Date.now(); for (;;) { r = await frames(3, front + ' M.wait = 99;'); if (r.n > 0 || Date.now() - w0 > 2400000) break; await page.waitForTimeout(3000); } log('the GPU model draws ' + JSON.stringify(r)); }
  await frames(6, front + ' M.wait = 99;'); await shot('idle');
  // an overload: Cinder flares; the pet channels at Tide
  r = await frames(4, `M.ovN = 0; M.taughtN = 0; M.nextAct = 'overload'; M.wait = 0; b.actT = 1; if (F.ov) return 'stop';`);
  r = await frames(60, `const ov = F.ov; if (!ov) return 'none'; const p = F.pylons[ov.need]; me.x = p.x; me.y = p.y + 0.25; me.vx = me.vy = 0; if (M.ovr) M.ovr.t = Math.min(M.ovr.t, 0.5); if (ov.ch > 0.55) return 'stop';`); log('overload ' + JSON.stringify(r)); await shot('overload-far');
  r = await frames(12, `const ov = F.ov; if (!ov) return 'none'; const p = F.pylons[ov.need]; me.x = p.x; me.y = p.y + 0.25; me.vx = me.vy = 0; ov.ch = Math.min(ov.ch, 0.8); p.ch = ov.ch; if (M.ovr) M.ovr.t = 5;`); await shot('overload');
  r = await frames(40, `const ov = F.ov; if (ov && ov.st === 'charge') { const p = F.pylons[ov.need]; me.x = p.x; me.y = p.y + 0.25; } if (b.stunT > 0 && M.low > 0.93) return 'stop';`); r = await frames(4, front + ' b.stunT = Math.max(b.stunT, 6);'); log('stagger ' + JSON.stringify(r)); await shot('stagger');
  // the Orbital Step
  r = await frames(6, `b.stunT = 0; M.stunKind = null; M.wasStun = false; M.tg.low = 0.55; M.nextAct = 'step'; M.wait = 0; b.actT = 1; ${front} if (M.step) return 'stop';`);
  r = await frames(120, `${front} me.y += 1.5; D.banners.length = 0; const St = M.step; if (St && St.t > 2.25) return 'stop';`); log('step ' + JSON.stringify(r)); await shot('step');
  // half health: the cage open, the worlds over her head
  r = await frames(4, `if (M.step) { M.tells.length = 0; M.step = null; } b.act = 'idle'; b.actT = 0; M.wait = 99; if (FX.S.phase < 2) D.hitMon(b, b.hp - b.maxhp * 0.49, { flat: true, pierce: true });`);
  r = await frames(60, `${front} FX.S.roarT = Math.min(FX.S.roarT, 0.05); M.tg.open = 1; M.open = Math.min(1, M.open + 0.06); M.wait = 99; if (M.open >= 1) return 'stop';`); await frames(4, front + ' D.banners.length = 0;'); log('open ' + JSON.stringify(r)); await shot('open');
  // her death: the bridge and the opening
  r = await frames(3, `${front} me.y += 2; D.hitMon(b, b.hp + 1e9, { flat: true, pierce: true }); if (M.end) return 'stop';`);
  r = await frames(50, `if (!M.end) return null; const E = M.end; if (E.t < 3.4) { E.t = 3.4; M.dead = 0.8; M.open = 1.6; } me.x = E.bc[0] + 1.5; me.y = E.bc[1] + 9.5; D.banners.length = 0; if (E.t > 3.6) return 'stop';`); await shot('fold');
  r = await frames(60, `const E = M.end; if (!E) return null; if (E.t < 7.2) { E.t = 7.2; M.dead = 1; M.rise = [1, 1, 1, 1]; } me.x = E.bc[0] + 1.5; me.y = E.bc[1] + 9.5; D.banners.length = 0; if (E.walk > 2.4) return 'stop';`); log('dead ' + JSON.stringify(r)); await shot('bridge');
  if (!nogl) { const g0 = await T.M(() => window.__pp.FIEND_DEFS.ulthess.MODEL.gpuCount()); await T.M(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); }); await page.waitForTimeout(2500); const g1 = await T.M(() => { const A = window.__pp.FIEND_DEFS.ulthess.MODEL.kit.stats(); return { mine: window.__pp.FIEND_DEFS.ulthess.MODEL.gpuCount(), allModels: A.buffers, pics: A.pics }; }); log('GPU buffers in the fight ' + g0 + ', after leaving ' + JSON.stringify(g1)); }
  console.log('errors', errors.length, JSON.stringify(errors.slice(0, 5))); await T.browser.close();
})();
