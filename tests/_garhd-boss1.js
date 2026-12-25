// HD Orrubel and Ambrel (gar-boss1): phone-size pictures of every pose and attack in the real stage.
//   HTML=test.html OUT=/tmp/ob BOSS=orrubel|ambrel [OLD=1] [ONLY=idle,slam] [DPR=2] [LOW=1] /home/claude/work/slot-side.sh node tests/_garhd-boss1.js
// The game is stepped to each moment without drawing, then a few frames are drawn and shot. OLD=1: the look before (GLM model).
const { open } = require('./_bw-lib'); const fs = require('fs'), path = require('path');
const OUT = process.env.OUT || '/tmp/ob', OLD = process.env.OLD === '1', ONLY = (process.env.ONLY || '').split(',').filter(Boolean), BOSS = process.env.BOSS || 'orrubel'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const T = await open({ lvl: 30, dpr: +process.env.DPR || 2, lowFx: process.env.LOW === '1', init: `window.__AF_GL = 1; window.__ORB_GL = 1; window.__GB_GL = 1; window.__LOAD_CAP = 1500; window.__RIFT = 'garden'; ${OLD ? 'window.__HD = 0;' : ''}` }), { page, start, errors } = T; page.setDefaultTimeout(900000);
  page.on('console', m => { if (m.type() !== 'log' && /HD|AF_ART|Orrubel|Ambrel|GLM/.test(m.text())) console.log('page:', m.text().slice(0, 600)); });
  await start(BOSS === 'ambrel' ? 5 : 2);
  const PRE = `const D = window.__pp.arc.game._dbg, U = window.__pp.arc.game, FX = D.FD && D.FD.FX, b = FX && FX.m, M = FX && FX.mem, me = D.me, DEF = window.__pp.FIEND_DEFS['${BOSS}'], frame = () => new Promise(r => requestAnimationFrame(r));
    const pose = () => { me.x = FX.C.x + (arg.px == null ? -1.2 : arg.px); me.y = FX.C.y + (arg.py == null ? 3.6 : arg.py); me.vx = me.vy = 0; me.hp = D.ST.hp; if (arg.bx != null && b && !b.dead) { b.x = FX.C.x + arg.bx; b.y = FX.C.y + arg.by; } }, clear = () => { for (const q of D.mons) if (!q.boss) { q.x = -40; q.y = -40; q.aggro = false; } D.banners.length = 0; D.g.taps = 9; };
    const step = (s, h) => { for (let i = 0; i < s / (h || 0.04); i++) { pose(); U.update(h || 0.04); } }, draw = async n => { clear(); if (window.AF_ART) { let q = 0; while (AF_ART.queued && q++ < 300) AF_ART.pump(60); } for (let i = 0; i < (n || 2); i++) { D.g.hitStop = 30; await frame(); } D.g.hitStop = 0; };
    const cam = z => { if (!DEF.__cf) { DEF.__cf = Object.getOwnPropertyDescriptor(DEF, 'camFocus') || { value: DEF.camFocus }; } const f0 = DEF.__cf.value; DEF.camFocus = z ? (FX, m) => ({ x: m.x, y: m.y - (z.up == null ? 1 : z.up), k: 1, zoom: z.zoom }) : f0; };
    const hold = () => { b.act = 'circle'; b.actT = -99; b.stunT = 0; FX.S.tele.length = 0; FX.S.hz.length = 0; };`;
  const ev = (body, arg) => page.evaluate(([b, arg]) => (new Function('arg', 'return (async () => {' + b + '})()'))(arg), [PRE + body, Object.assign({}, arg)]);
  const shot = async n => { await page.screenshot({ path: path.join(OUT, n + '.png'), timeout: 0 }); console.log('shot', n); };
  /* what the boss costs a frame, all its layers (floor, body, things, over): ms with the picture forced out, copies of a GL canvas onto the game's own and their pixels, GL draws */
  const COST = `const cost = () => { const cv = document.getElementById('arcCanvas') || document.querySelector('canvas'), c = cv.getContext('2d'), T = FX.Tz(), P2 = CanvasRenderingContext2D.prototype, d0 = P2.drawImage, G2 = WebGL2RenderingContext.prototype, e0 = G2.drawElements, a0 = G2.drawArrays, G1 = WebGLRenderingContext.prototype, e1 = G1.drawElements, a1 = G1.drawArrays; let copies = 0, px = 0, img = 0, ipx = 0, gl = 0; const isGL = new WeakSet(), wrap = f => function () { gl++; isGL.add(this.canvas); return f.apply(this, arguments); }; G2.drawElements = wrap(e0); G2.drawArrays = wrap(a0); G1.drawElements = wrap(e1); G1.drawArrays = wrap(a1);
      P2.drawImage = function (im, ...a) { const m = this.getTransform(), w = a.length > 4 ? a[6] : a.length > 2 ? a[2] : im.width, h = a.length > 4 ? a[7] : a.length > 2 ? a[3] : im.height, A = Math.min(Math.abs(w * h * (m.a * m.d - m.b * m.c)), 3 * cv.width * cv.height); if (isGL.has(im)) { copies++; px += A; } else { img++; ipx += A; } return d0.call(this, im, ...a); };
      const one = () => { c.save(); try { if (DEF.overlay) DEF.overlay(c, FX, D.g.t, T); c.save(); if (!b.dead) DEF.draw(c, FX, b, FX.sx(b.x), FX.sy(b.y), T, D.g.t, 0); c.restore(); for (const o of FX.S.objs) if (o.kind !== 'weak' && o.kind !== 'part') { c.save(); DEF.drawObj(c, FX, o, FX.sx(o.x), FX.sy(o.y), T, D.g.t); c.restore(); } for (const p of FX.S.props) { c.save(); DEF.drawProp(c, FX, p, FX.sx(p.x), FX.sy(p.y), T, D.g.t); c.restore(); } c.save(); DEF.drawFx(c, FX, T, D.g.t); c.restore(); } finally { c.restore(); } try { c.getImageData(0, 0, 1, 1); } catch (e) {} }; one(); one(); copies = px = img = ipx = gl = 0; const t0 = performance.now(); for (let i = 0; i < 3; i++) one(); const ms = (performance.now() - t0) / 3, S = cv.width * cv.height; P2.drawImage = d0; G2.drawElements = e0; G2.drawArrays = a0; G1.drawElements = e1; G1.drawArrays = a1; return { ms: +ms.toFixed(0), glCopies: copies / 3, glCopiedScreens: +(px / 3 / S).toFixed(2), glDraws: +(gl / 3).toFixed(1), pics: Math.round(img / 3), picScreens: +(ipx / 3 / S).toFixed(2), light: window.HDGA ? +HDGA.LS.area.toFixed(2) : 0 }; };`;
  const want = n => !ONLY.length || ONLY.includes(n), go = async (n, body, arg) => { if (!want(n)) return; const t0 = Date.now(); await ev(body + ` await draw(${(arg && arg.n) || 2});`, arg); await shot(n); if (process.env.COST !== '0') console.log('cost', n, JSON.stringify(await ev(COST + ' return cost();', arg))); console.log(n, ((Date.now() - t0) / 1000).toFixed(1), 's'); };
  await page.waitForFunction(() => { const D = window.__pp.arc.game._dbg; return D.FD && D.FD.FX && D.FD.S.started; }, null, { timeout: 300000 });
  await go('rise0', `for (let i = 0; i < 200 && !(b.act === 'enter' && (FX.S.enterT || 0) > 0.95); i++) step(0.04);`);
  await go('rise', `for (let i = 0; i < 200 && !(b.act === 'enter' && (FX.S.enterT || 0) > 2.2); i++) step(0.04);`);
  await ev(`for (let i = 0; i < 600 && b.act === 'enter'; i++) step(0.04); hold(); step(2);`);
  const close = { zoom: 1.75, up: 1.4 };
  const home = `hold(); step(0.6);`, P0 = { bx: 0.3, by: -2.6 };
  await go('close', home + `cam({ zoom: 1.75, up: 1.4 }); step(0.3);`, P0);
  await go('closeside', home + `cam({ zoom: 1.75, up: 1.4 }); M.hd = 0.1; step(0.6);`, Object.assign({ px: 6.5, py: -2.4 }, P0));
  await ev(`cam(null); hold(); step(0.4);`, P0);
  await go('idle', home + `step(1);`, P0); await go('walk', `hold(); step(1.3);`, {});
  const force = k => (BOSS === 'orrubel' ? `DEF.force(FX, '${k}');` : `hold(); DEF.GB.act(FX, '${k}');`), until = c => `for (let i = 0; i < 400; i++) { step(0.02, 0.02); if (${c}) break; }`;
  if (BOSS === 'orrubel') {
    await go('breath-wind', home + force('breath') + until(`b.actT > M.bw * 0.9`), P0); await go('breath', until(`M.breath > 0.2 && b.actT > M.bw + 0.25`), P0);
    await go('spears-wind', home + force('spears') + until(`b.actT > 0.9`), P0); await go('spears', until(`b.actT > 1.32`), P0);
    await go('bombs', home + force('bombs') + until(`b.actT > 0.85`), P0); await go('bombs2', until(`b.actT > 1.42`), P0);
    await go('slam-wind', home + force('slam') + until(`b.actT > M.sw * 0.9`), P0); await go('slam', until(`M.slam > 0 && M.slamT > 0.2`), P0);
    await go('open', home + `const p = M.pods[0].obj; D.FD.dmgIn; p.hp = 0; if (p.onKill) p.onKill(p); p.dead = true; step(2.2);`, P0); await go('openclose', `cam({ zoom: 1.75, up: 1.4 }); step(0.3);`, P0); await ev('cam(null); step(0.2);', P0);
    await go('pod', `hold(); FX.S.lv = 1; const q = (M.pods.find(h => h.obj && !h.obj.dead) || {}).obj; if (q) { const dx = q.x - FX.C.x, dy = q.y - FX.C.y, k = 0.86; arg.px = dx * k; arg.py = dy * k + 0.6; console.info('HD pod at', dx.toFixed(1), dy.toFixed(1), 'pet', arg.px.toFixed(1), arg.py.toFixed(1), 'R', FX.C.R); arg.bx = 0; arg.by = 0; } step(1.4);`, {});
  } else {
    await go('veil-wind', home + force('veil') + until(`b.actT > M.vw * 0.85`)); await go('veil', until(`b.actT > M.vw + 0.7`));
    await go('dive-wind', home + force('dive') + until(`b.actT > M.dv.wait * 0.92`)); await go('dive', until(`b.actT > M.dv.wait + M.dv.dur * 0.55`));
    await go('beam-wind', home + force('beam') + until(`b.actT > M.bw * 0.9`)); await go('beam', until(`b.actT > M.bw + 0.9`));
    await go('storm', home + force('storm') + until(`b.actT > 1.45`), P0);
    await go('ground', home + `for (const h of M.lanterns) { const o = h.obj; if (o && !o.dead) { o.dead = true; o.hp = 0; o.onKill(o); } } step(2.0);`, P0); await go('groundclose', `cam({ zoom: 1.75, up: 0.6 }); step(0.3);`, P0); await ev('cam(null); step(0.2);', P0);
    await go('lure', home + `for (const h of M.lanterns) if (!h.obj || h.obj.dead) M.relightT = 0.01; step(0.5); const q = M.lanterns[1].obj; arg.px = q.x - FX.C.x - 1.4; arg.py = q.y - FX.C.y + 1; step(0.4);`, {});
  }
  await ev(home, P0);
  await go('phase2', `D.hitMon(b, b.maxhp * 0.52, { flat: true, pierce: true }); step(0.5);`, P0);
  await ev(`hold(); D.hitMon(b, 1e12, { flat: true, pierce: true }); for (let i = 0; i < 40 && !b.dead; i++) { D.hitMon(b, 1e12, { flat: true, pierce: true }); step(0.05); }`, P0);
  await go('dying', `step(0.9, 0.02);`, {}); await go('fall', `step(0.8, 0.02);`, {}); await go('dead', `step(1.6, 0.02);`, {}); await go('gone', `step(2.2, 0.02);`, {});
  console.log('kit', JSON.stringify(await page.evaluate(() => ({ on: window.HD && HD.on('garden'), light: window.HD && HD.ctx() && HD.ctx().light, mem: window.HD && HD.mem(), rep: window.AF_ART && AF_ART.report(), st: window.HDG1 && HDG1.stats })))); console.log('errors', errors.slice(0, 5)); await T.browser.close();
})().catch(e => { console.error(e); process.exit(2); });
