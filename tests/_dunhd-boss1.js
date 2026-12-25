// HD Sarrukh and Oneira (dune-boss1): phone-size pictures of every pose and attack in the real stage.
//   HTML=test.html OUT=/tmp/db1 BOSS=sarrukh|oneira [OLD=1] [ONLY=idle,slam] [DPR=2] [LOW=1] /home/claude/work/slot-side.sh node tests/_dunhd-boss1.js
// The game is stepped to each moment without drawing, then a few frames are drawn and shot. OLD=1: the look before (GLM model).
const { open } = require('./_bw-lib'); const fs = require('fs'), path = require('path');
if (process.env.EASE) { const tmp = path.join(require('os').tmpdir(), 'dunpic-' + process.pid + '.html'); fs.writeFileSync(tmp, fs.readFileSync(process.env.HTML, 'utf8').replace('window.__pp = {', 'if (GQ.ease) GQ.ease = () => ' + (+process.env.EASE) + '; window.AF_ART = AF_ART; window.__pp = {')); process.env.HTML = tmp; process.on('exit', () => { try { fs.unlinkSync(tmp); } catch (e) {} }); }
const OUT = process.env.OUT || '/tmp/db1', OLD = process.env.OLD === '1', ONLY = (process.env.ONLY || '').split(',').filter(Boolean), BOSS = process.env.BOSS || 'sarrukh'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const T = await open({ lvl: 30, dpr: +process.env.DPR || 2, lowFx: process.env.LOW === '1', init: `window.__AF_GL = 1; window.__SAR_GL = 1; window.__DB_GL = 1; window.__LOAD_CAP = 1500; window.__RIFT = 'dunes'; ${OLD ? 'window.__HD = 0;' : ''}` }), { page, start, errors } = T; page.setDefaultTimeout(900000);
  page.on('console', m => { if (m.type() !== 'log' && /HD|AF_ART|Sarrukh|Oneira|GLM/.test(m.text())) console.log('page:', m.text().slice(0, 600)); });
  if (process.env.GQ) await page.evaluate(g => { window.__pp.st.gq = g; }, process.env.GQ);   /* (EASE=1 with a page that shows GQ: the governor held still, this machine is always slow) */
  await start(BOSS === 'oneira' ? 5 : 2);
  const PRE = `const D = window.__pp.arc.game._dbg, U = window.__pp.arc.game, FX = D.FD && D.FD.FX, b = FX && FX.m, M = FX && FX.mem, me = D.me, DEF = window.__pp.FIEND_DEFS['${BOSS}'], frame = () => new Promise(r => requestAnimationFrame(r));
    const pose = () => { me.x = FX.C.x + (arg.px == null ? -1.2 : arg.px); me.y = FX.C.y + (arg.py == null ? 3.6 : arg.py); me.vx = me.vy = 0; me.hp = D.ST.hp; if (arg.bx != null && b && !b.dead) { b.x = FX.C.x + arg.bx; b.y = FX.C.y + arg.by; } }, clear = () => { for (const q of D.mons) if (!q.boss) { q.x = -40; q.y = -40; q.aggro = false; } D.banners.length = 0; D.g.taps = 9; };
    const step = (s, h) => { for (let i = 0; i < s / (h || 0.04); i++) { pose(); U.update(h || 0.04); } }, draw = async n => { clear(); if (window.AF_ART) { let q = 0; while (AF_ART.queued && q++ < 300) AF_ART.pump(60); } for (let i = 0; i < (n || 2); i++) { D.g.hitStop = 30; await frame(); } D.g.hitStop = 0; };
    const cam = z => { if (!DEF.__cf) { DEF.__cf = Object.getOwnPropertyDescriptor(DEF, 'camFocus') || { value: DEF.camFocus }; } const f0 = DEF.__cf.value; DEF.camFocus = z ? (FX, m) => ({ x: m.x, y: m.y - (z.up == null ? 1 : z.up), k: 1, zoom: z.zoom }) : f0; };
    const hold = () => { b.act = '${BOSS === 'oneira' ? 'circle' : 'hunt'}'; b.actT = -99; b.stunT = 0; FX.S.tele.length = 0; FX.S.hz.length = 0; };`;
  const ev = (body, arg) => page.evaluate(([b, arg]) => (new Function('arg', 'return (async () => {' + b + '})()'))(arg), [PRE + body, Object.assign({}, arg)]);
  const shot = async n => { await page.screenshot({ path: path.join(OUT, n + '.png'), timeout: 0 }); console.log('shot', n); };
  /* what the boss costs a frame, all its layers (floor, body, things, over): ms with the picture forced out, copies of a GL canvas onto the game's own and their pixels, GL draws */
  const COST = `const cost = () => { const cv = document.getElementById('arcCanvas') || document.querySelector('canvas'), c = cv.getContext('2d'), T = FX.Tz(), P2 = CanvasRenderingContext2D.prototype, d0 = P2.drawImage, G2 = WebGL2RenderingContext.prototype, e0 = G2.drawElements, a0 = G2.drawArrays, G1 = WebGLRenderingContext.prototype, e1 = G1.drawElements, a1 = G1.drawArrays; let copies = 0, px = 0, img = 0, ipx = 0, gl = 0; const isGL = new WeakSet(), wrap = f => function () { gl++; isGL.add(this.canvas); return f.apply(this, arguments); }; G2.drawElements = wrap(e0); G2.drawArrays = wrap(a0); G1.drawElements = wrap(e1); G1.drawArrays = wrap(a1);
      P2.drawImage = function (im, ...a) { const m = this.getTransform(), w = a.length > 4 ? a[6] : a.length > 2 ? a[2] : im.width, h = a.length > 4 ? a[7] : a.length > 2 ? a[3] : im.height, A = Math.min(Math.abs(w * h * (m.a * m.d - m.b * m.c)), 3 * cv.width * cv.height); if (isGL.has(im)) { copies++; px += A; } else { img++; ipx += A; } return d0.call(this, im, ...a); };
      const one = () => { c.save(); try { if (DEF.overlay) DEF.overlay(c, FX, D.g.t, T); c.save(); if (!b.dead) DEF.draw(c, FX, b, FX.sx(b.x), FX.sy(b.y), T, D.g.t, 0); c.restore(); for (const o of FX.S.objs) if (o.kind !== 'weak' && o.kind !== 'part') { c.save(); DEF.drawObj(c, FX, o, FX.sx(o.x), FX.sy(o.y), T, D.g.t); c.restore(); } for (const p of FX.S.props) { c.save(); DEF.drawProp(c, FX, p, FX.sx(p.x), FX.sy(p.y), T, D.g.t); c.restore(); } c.save(); DEF.drawFx(c, FX, T, D.g.t); c.restore(); } finally { c.restore(); } try { c.getImageData(0, 0, 1, 1); } catch (e) {} }; one(); one(); copies = px = img = ipx = gl = 0; const t0 = performance.now(); for (let i = 0; i < 3; i++) one(); const ms = (performance.now() - t0) / 3, S = cv.width * cv.height; P2.drawImage = d0; G2.drawElements = e0; G2.drawArrays = a0; G1.drawElements = e1; G1.drawArrays = a1; return { ms: +ms.toFixed(0), glCopies: copies / 3, glCopiedScreens: +(px / 3 / S).toFixed(2), glDraws: +(gl / 3).toFixed(1), pics: Math.round(img / 3), picScreens: +(ipx / 3 / S).toFixed(2), light: window.DUN1 ? +DUN1.LS.area.toFixed(2) : 0, body: window.DUN1 ? DUN1.stats.box.join('x') : '' }; };`;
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
  const force = k => `DEF.force(FX, '${k}');`, until = c => `for (let i = 0; i < 500; i++) { step(0.02, 0.02); if (${c}) break; }`;
  if (BOSS === 'sarrukh') {
    await go('wake-wind', home + force('wake') + until(`b.act === 'wake' && b.actT > M.wk.wait * 0.85`), P0); await go('wake', until(`M.wk && M.wk.go && M.wk.prog > 3`), {});
    await go('breach-wind', home + force('breach') + until(`b.actT > M.br.wait * 0.9`), {}); await go('breach', until(`M.mode === 'arc' && M.arcProg > 3`), {}); await go('breach2', until(`M.arcProg > 8`), {}); await go('rings', until(`FX.S.tele.some(s => s.sar === 'quake' && s.done && s.r1 > 4)`), {});
    await go('spit-wind', home + force('spit') + until(`b.actT > M.sp.wait * 0.85`), {}); await go('spit', until(`M.mode === 'surf' && M.rise > 0.9 && M.spitT < 0.1`), {}); await go('spit2', `step(0.35, 0.02);`, {});
    await go('forced', home + force('resonate') + `step(0.35, 0.02);`, {}); await go('lying', `step(1.4);`, {}); await go('lyingclose', `cam({ zoom: 1.6, up: 1 }); step(0.3);`, {}); await ev('cam(null); b.stunT = 0.01; step(0.6);', {});
    await go('spire', `hold(); const q = M.spires[0].obj; if (q) { arg.px = (q.x - FX.C.x) * 0.8; arg.py = (q.y - FX.C.y) * 0.8; q.hp = q.maxhp * 0.45; } step(1);`, {});
  } else {
    await go('echo-wind', home + force('echo') + until(`b.actT > 0.8`), P0); await go('echo', until(`b.actT > 1.9`), P0);
    await go('beam-wind', home + force('beam') + until(`b.actT > M.bw * 0.9`), P0); await go('beam', until(`b.actT > M.bw + 0.9`), P0); await go('beam2', `FX.S.lv = 2;` + home + force('beam') + until(`b.actT > M.bw + 0.9`) + `FX.S.lv = 1;`, P0);
    await go('chorus', home + force('chorus') + until(`b.actT > 1.3`), P0); await go('chorus2', until(`b.actT > 1.62`), P0);
    await go('slam-wind', home + force('slam') + until(`b.actT > M.sw * 0.92`), P0); await go('slam', until(`M.slamT < 5 && M.slamT > 0.22`), P0);
    await go('lit', home + `const q = M.stones[1].obj; q.lit = 6; q.invuln = false; q.hp = q.maxhp * 0.5; arg.px = (q.x - FX.C.x) * 0.8; arg.py = (q.y - FX.C.y) * 0.8 + 0.8; step(0.5);`, {});
    await go('deaf', home + `for (const h of M.stones) { const o = h.obj; if (o && !o.dead) { o.dead = true; o.hp = 0; o.onKill(o); } } step(0.6, 0.02);`, P0); await go('deaf2', `step(1.6);`, P0); await go('deafclose', `cam({ zoom: 1.6, up: 0.6 }); step(0.3);`, P0); await ev('cam(null); b.stunT = 0.01; step(1);', P0);
  }
  await ev(home, P0);
  /* (under the sand he cannot be struck: he is forced up first; blows till the phase turns, till he falls) */
  const up1 = BOSS === 'sarrukh' ? `DEF.force(FX, 'resonate'); step(0.8, 0.02);` : '', hit = c => `for (let i = 0; i < 400 && !(${c}); i++) { b.under = false; b.stunT = Math.max(b.stunT, 0.2); D.hitMon(b, b.maxhp * 0.2, { flat: true, pierce: true }); step(0.05); }`;
  await go('phase2', up1 + hit('FX.S.phase >= 2 || b.dead') + ` step(0.35, 0.02);`, P0);
  await ev(`step(2.5);` + up1 + hit('b.dead') + ` console.info('HD end: dead', b.dead, 'hp', b.hp);`, P0);
  const END = t => `for (let i = 0; i < 600 && !(M.g3 && M.g3.end && M.g3.end.t >= ${t}); i++) step(0.02, 0.02);`; await go('dying', END(1.0), {}); await go('fall', END(1.9), {}); await go('dead', END(2.7), {}); await go('gone', END(4.2), {});
  console.log('kit', JSON.stringify(await page.evaluate(() => ({ on: window.HD && HD.on('dunes'), light: window.HD && HD.ctx() && HD.ctx().light, mem: window.HD && HD.mem(), rep: window.AF_ART && AF_ART.report(), st: window.DUN1 && DUN1.stats, bad: [window.DUN_SARRUKH_PLAY && DUN_SARRUKH_PLAY.bad, window.DUN_ONEIRA_PLAY && DUN_ONEIRA_PLAY.bad] })))); console.log('errors', errors.slice(0, 5)); await T.browser.close();
})().catch(e => { console.error(e); process.exit(2); });
