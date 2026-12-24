// HD Kharrox (bel-boss1): phone-size pictures of every pose and attack in the real stage, then one sheet.
//   HTML=test.html OUT=/tmp/kx [OLD=1] [ONLY=idle,sweep] [DPR=2] node tests/_belhd-kharrox.js
// The game is stepped to each moment without drawing, then a few frames are drawn and shot. OLD=1: the look before (GLM model).
const { open } = require('./_bw-lib'); const fs = require('fs'), path = require('path');
const OUT = process.env.OUT || '/tmp/kx', OLD = process.env.OLD === '1', ONLY = (process.env.ONLY || '').split(',').filter(Boolean); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const T = await open({ lvl: 30, dpr: +process.env.DPR || 2, init: OLD ? () => { window.__AF_GL = 1; window.__BELK_GL = 1; window.__HD = 0; } : () => { window.__AF_GL = 1; window.__BELK_GL = 1; } }), { page, start, errors } = T; page.setDefaultTimeout(900000);
  page.on('console', m => { if (m.type() !== 'log' && /HD|AF_ART|Kharrox|GLM/.test(m.text())) console.log('page:', m.text().slice(0, 600)); });
  await start(2);
  const PRE = `const D = window.__pp.arc.game._dbg, U = window.__pp.arc.game, FX = D.FD && D.FD.FX, b = FX && FX.m, M = FX && FX.mem, me = D.me, DEF = window.__pp.FIEND_DEFS.belkharrox, frame = () => new Promise(r => requestAnimationFrame(r));
    const pose = () => { me.x = FX.C.x + (arg.px == null ? -1.2 : arg.px); me.y = FX.C.y + (arg.py == null ? 2.6 : arg.py); me.vx = me.vy = 0; me.hp = D.ST.hp; }, clear = () => { for (const q of D.mons) if (!q.boss) { q.x = -40; q.y = -40; q.aggro = false; } D.banners.length = 0; D.g.taps = 9; };
    const step = (s, h) => { for (let i = 0; i < s / (h || 0.04); i++) { pose(); U.update(h || 0.04); } }, draw = async n => { clear(); if (window.AF_ART) { let q = 0; while (AF_ART.queued && q++ < 200) AF_ART.pump(60); } for (let i = 0; i < (n || 2); i++) { D.g.hitStop = 30; await frame(); } D.g.hitStop = 0; };`;
  const ev = (body, arg) => page.evaluate(([b, arg]) => (new Function('arg', 'return (async () => {' + b + '})()'))(arg), [PRE + body, Object.assign({ px: null, py: null }, arg)]);
  const shot = async n => { await page.screenshot({ path: path.join(OUT, n + '.png'), timeout: 0 }); console.log('shot', n); };
  const want = n => !ONLY.length || ONLY.includes(n), go = async (n, body, arg) => { if (!want(n)) return; const t0 = Date.now(); await ev(body + ` await draw(${(arg && arg.n) || 2});`, arg); await shot(n); console.log(n, ((Date.now() - t0) / 1000).toFixed(1), 's'); };
  await page.waitForFunction(() => { const D = window.__pp.arc.game._dbg; return D.FD && D.FD.FX && D.FD.S.started; }, null, { timeout: 300000 });
  await go('rise', `for (let i = 0; i < 200 && !(b.act === 'rise' && b.actT > 1.4); i++) step(0.04);`);
  await ev(`for (let i = 0; i < 600 && b.act !== 'fight'; i++) step(0.04); b.x = FX.C.x + 0.3; b.y = FX.C.y - 2.6; M.loco = null; M.th = Math.PI / 2; DEF.BELK.test.endAct(FX, b); M.idleT = 99; step(1.2);`);
  const home = `DEF.BELK.test.endAct(FX, b, true); for (const z of FX.S.hz) if (z.belk) z.life = 0; b.x = FX.C.x + 0.3; b.y = FX.C.y - 2.6; M.idleT = 99; step(1.4);`;
  await go('close', home + `window.__BELK_CAM = 1.5; window.__BELK_CAMY = 0.6; step(0.4);`); await go('closeside', `window.__BELK_CAM = 1.5; M.idleT = 99; step(3);`, { px: 6.5, py: -2 }); await go('closeback', `window.__BELK_CAM = 1.5; M.idleT = 99; step(5);`, { px: 1.6, py: -7.5 });
  await ev(`window.__BELK_CAM = 0; window.__BELK_CAMY = 0; M.th = Math.PI / 2; M.loco = null; step(0.4);`);
  await go('idle', home); await go('walk', home + `b.y = FX.C.y - 5.5; M.loco = null; M.idleT = 99; step(1.55);`, { py: 6 });
  const sweep = (cond) => home + `DEF.force(FX, 'sweep'); for (let i = 0; i < 400; i++) { step(0.02, 0.02); if (${cond}) break; }`;
  await go('sweep-wind', sweep(`M.A && M.A.phase === 'wind' && M.A.t > 1.7`)); await go('sweep-strike', sweep(`M.A && M.A.phase === 'strike' && M.A.t > 0.2`)); await go('sweep-slam', sweep(`M.A && M.A.phase === 'rec' && M.A.t > 0.1`)); await go('sweep-rec', sweep(`M.A && M.A.phase === 'rec' && M.A.t > 1.1`));
  await go('sweep-close', sweep(`M.A && M.A.phase === 'rec' && M.A.t > 1.0`) + ` window.__BELK_CAM = 1.5; window.__BELK_CAMY = 0.6; step(0.1, 0.02);`); await ev(`window.__BELK_CAM = 0; window.__BELK_CAMY = 0;`);
  const toll = (cond) => home + `DEF.force(FX, 'toll'); for (let i = 0; i < 400; i++) { step(0.02, 0.02); if (${cond}) break; }`;
  await go('toll-wind', toll(`M.A && M.A.phase === 'wind' && M.A.t > 2.1`)); await go('toll-ring', toll(`FX.S.hz.some(z => z.kind === 'belkRing' && z.r > 4.4)`)); await go('toll-rec', toll(`M.A && M.A.phase === 'rec' && M.A.t > 0.9`));
  await go('brood', home + `DEF.force(FX, 'brood'); step(1.1, 0.02);`);
  await ev(home + `for (const q of D.mons) if (!q.boss) q.hp = 0;`);
  await go('dying', `D.hitMon(b, 1e12, { flat: true, pierce: true }); for (let i = 0; i < 300 && !(M.end && M.end.t > 1.0); i++) step(0.02, 0.02);`); await go('shatter', `for (let i = 0; i < 300 && !(M.end && M.end.t > 1.62); i++) step(0.02, 0.02);`); await go('dead', `for (let i = 0; i < 500 && !(M.end && M.end.t > 4.2); i++) step(0.02, 0.02);`);
  if (!OLD) console.log('pose ms', await page.evaluate(() => { const M = HDKX.MODEL, st = {}, B = window.__pp.FIEND_DEFS.belkharrox.BELK.MODEL, P = B.blankPose(); let t0 = performance.now(); for (let i = 0; i < 300; i++) { const t = 1 + i / 60, S = { a: 1 + i * 0.003, t, st, P, R: B.rig(P, t), wx: i * 0.01, wy: 0 }; M.d.pose(S, st); M.d.f(S, st); } return ((performance.now() - t0) / 300).toFixed(3); }));
  if (!ONLY.length && process.env.VK !== '0') await require('./_belhd-varkul.js').shoot(T, OUT);
  console.log('kit', JSON.stringify(await page.evaluate(() => ({ on: window.HD && HD.on('belfry'), light: window.HD && HD.ctx() && HD.ctx().light, mem: window.HD && HD.mem(), kx: window.HDB1 && HDB1.stats })))); console.log('errors', errors.slice(0, 5)); await T.browser.close();
})().catch(e => { console.error(e); process.exit(2); });
