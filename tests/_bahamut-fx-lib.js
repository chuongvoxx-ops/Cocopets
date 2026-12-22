// (BH-fx) a studio for Bahamut's effects: the test build's own effect engine (BAHA_FX), ultimate (BAHA_ULT), effect painter (NIDHOGG_MOVES.FGFX) and
// volume program (GLM_FXV) on a canvas of their own, with a stand-in for the fight (a camera, a floor, a pet, a jointed stand-in for his anchors).
// No dungeon and no model: seconds a run where the dungeon harness needs minutes, so the look of each effect can be worked on, and every kind drawn in a test.
// On this machine's software rasteriser the painter's whole fragment shader needs minutes to compile; unless FULL=1 it is cut at the WebGL call to its own
// opening and Bahamut's block (BH-FX), the production lines themselves. GL=0 runs the 2D fallback instead.
// In the page: window.__FXS = { cv, c, W, H, FX, UL, S, cam, a, draw(fn), bg(), step(dt), ... }
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
async function open(o) {
  o = o || {}; const GL = o.gl == null ? process.env.GL !== '0' : !!o.gl, W = o.w || 390, H = o.h || 844, dpr = o.dpr || +(process.env.DPR || 2);
  const browser = o.browser || await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dpr, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /Bahamut|BAHA|GFX|GLM|shader|link|ERROR:/i.test(m.text())) errors.push('console: ' + m.text().slice(0, 700)); });
  if (GL && process.env.FULL !== '1') await page.addInitScript(() => { const cut = src => { const i0 = src.indexOf('void main(){'), i1 = src.indexOf('  pk *= v_k > 11.5', i0), j = i1 < 0 ? -1 : src.indexOf('\n', i1), a = src.indexOf('  /*<BH-FX kinds'), b = a < 0 ? -1 : src.indexOf('/*</BH-FX BH>*/', a); if (j < 0 || b < 0) return src;
      return src.slice(0, j) + '\n' + src.slice(a, b + 15) + '\n  gl_FragColor = vec4(0.0);\n}'; };
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; const f = C.prototype.shaderSource; C.prototype.shaderSource = function (sh, src) { if (src && src.length > 200000 && src.indexOf('BH-FX kinds') >= 0) { window.__painterCut = (window.__painterCut || 0) + 1; src = cut(src); } return f.call(this, sh, src); }; } });
  await page.addInitScript(gl => { window.__NG_GL = gl ? 1 : 0; window.__BH_SYNC = 1; let sd = 424242; window.__seed = v => { sd = v; }; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; }, GL);
  await page.goto('file://' + path.resolve(o.html || process.env.HTML || path.join(ROOT, 'test.html')));
  await page.waitForFunction(() => window.__pp && window.BAHA_FX && window.BAHA_ULT, null, { timeout: 300000 }); await page.waitForTimeout(200);
  const setup = await page.evaluate(({ W, H, dpr, low, rm }) => {
    try { cancelAnimationFrame(window.__pp.arc && window.__pp.arc.raf); } catch (e) {}
    const cv = document.createElement('canvas'); cv.width = W * dpr; cv.height = H * dpr; cv.style.cssText = 'position:fixed;left:0;top:0;width:' + W + 'px;height:' + H + 'px;z-index:2147483647;background:#000'; document.body.appendChild(cv);
    const c = cv.getContext('2d'), F = window.NIDHOGG_MOVES && window.NIDHOGG_MOVES.FGFX, BM = window.BAHA_MOVES, CFG = BM.CFG, COL = BM.COL;
    const S = { W, H, dpr, T0: 48.75, low: !!low, rm: !!rm, noFx: false, cam: { x: 0, y: 0 }, g: { t: 0, zoomP: 1, zoomT: 0, boss: null }, me: { x: 0, y: 0, dead: false }, lights: 0, flashes: [], shakes: 0, list: [] };
    const zoom = () => S.g.zoomP || 1, Tz = () => S.T0 * zoom(), sx = x => W / 2 + (x - S.cam.x) * Tz(), sy = y => H * 0.5 + (y - S.cam.y) * Tz();
    let RS = 7; const rnd = () => (RS = RS * 16807 % 2147483647) / 2147483647;
    /* a jointed stand-in for his anchors (tiles from his floor point; he hovers S.z above it): enough for every effect to have its real sockets */
    const hov = a => (a.bhS ? a.bhS.z : CFG.hover.z);
    function anW(a, n, o) { if (!a) return false; const P = a.bhS || {}, z = hov(a), t = S.g.t; let x = 0, y = -z; const side = /L$/.test(n) ? -1 : /R$/.test(n) ? 1 : 0, un = P.unfold == null ? 1 : P.unfold;
      if (n === 'star') { y = -z; } else if (n === 'head' || n === 'hornCrest') { x = 0.45; y = -z - 0.6; } else if (n === 'mouth') { x = 0.7; y = -z - 0.45; } else if (n === 'muzzle') { x = 1.0; y = -z - 0.35; } else if (n === 'throat') { x = 0.3; y = -z - 0.3; }
      else if (/^shoulder/.test(n)) { x = side * 0.5; y = -z - 0.2; }
      else if (/^wingTip/.test(n)) { const p = +n[7], W3 = [[1.7, -2.2], [3.3, -0.5], [2.2, 1.2]][p]; x = side * (0.5 + (W3[0] - 0.5) * un); y = -z - 0.2 + (W3[1] + 0.2) * un; }
      else if (/^blade(Root|Tip)/.test(n)) { const ph = side < 0 ? (P.slashL || 0) : (P.slashR || 0), sw = Math.sin(Math.PI * Math.min(1, ph)) , tip = /Tip/.test(n), an = (side < 0 ? Math.PI : 0) + side * (-0.25 + 1.5 * sw) * (side < 0 ? -1 : 1), L = tip ? 3.3 : 1.2; x = side * 0.5 + Math.cos(an) * L * (side < 0 ? 1 : 1); y = -z - 0.2 + Math.sin(Math.abs(an) > 1.6 ? Math.PI - an : an) * L * 0.5 + sw * 1.2 * (tip ? 1 : 0.4); }
      else if (/^claw/.test(n)) { x = side * 0.4; y = -z + 0.6; }
      else if (/^tail/.test(n)) { const i = n === 'tailRoot' ? 0 : n === 'tailMid' ? 6 : n === 'tailTip' ? 12 : +n.slice(4), u = i / 12, sp = P.spin || 0, sweeping = P.tailMode === 'sweep' || P.tailMode === 'flick';
        if (sweeping) { const an = (a.bh && a.bh.act && a.bh.act.th0 != null ? a.bh.act.th0 : 0) + sp - 0.5 * u * (a.bh && a.bh.act ? a.bh.act.dir : 1) + (P.tailMode === 'flick' ? 0.5 * Math.sin(P.tailK * Math.PI) * u : 0), rr = 0.3 + 2.8 * u; x = Math.cos(an) * rr; y = Math.sin(an) * rr - z * (1 - u) * 0.5; }
        else { x = Math.sin(u * 4 + t) * 0.6 * u; y = -z + 0.4 + u * 2.6; } }
      else if (/^tendrilRoot/.test(n)) { const i = +n.slice(11); x = (i < 4 ? -1 : 1) * 0.3; y = -z - 0.3 + (i % 4) * 0.15; }
      else if (/^tendrilTip/.test(n)) { const i = +n.slice(10); x = (i < 4 ? -1 : 1) * (1.5 + (i % 4) * 0.5); y = -z - 1.2 + (i % 4) * 0.9 + 0.2 * Math.sin(t * 2 + i); }
      o.x = a.x + x; o.y = a.y + y; o.z = 0; return true; }
    const X = { light() { S.lights++; }, flash(a, col) { S.flashes.push([+a.toFixed(3), col]); }, shake() { S.shakes++; }, W: () => W, H: () => H, mons: [], sx, sy, walkPoint: () => null };
    const Hh = { X, g: S.g, T: Tz, sx, sy, me: S.me, lowFx: () => S.low, rmo: () => S.rm, gpu: () => !!(F && F.usable()), noFx: () => S.noFx, COL, CFG, rnd, anW };
    const FX = window.BAHA_FX.create(Hh);
    const mkA = (x, y) => { const td = []; for (let i = 0; i < 8; i++) td.push({ on: 0, m: null, x: 0, y: 0, z: 0, tension: 0, pulse: 0, wrap: 0, spare: 0 }); const a = { id: 'ophiuchus', x, y, st: 'fight', alpha: 1, side: -1, k: 3, life: 20, bhInst: 1, bhS: BM.newPose(), bh: { act: null, en: 99, td, sp8: new Float32Array(12), aim: { x: 0, y: 0, on: 0 }, ready: true, hit: new Set(), X: {} } }; return a; };
    const a = mkA(-1.6, -1.2); S.list.push(a);
    const nop = () => {}, SND = new Proxy({}, { get: () => nop });
    const H2 = Object.assign({}, Hh, { S, FX, SND, stOf: q => q.bh, kOf: () => 3, planOf: () => ({ ult: 1 }), nextCast: () => 1, liv: () => X.mons, strikable: () => true, tid: m => 1, blow: () => 1, drive: nop, faceTo: nop, heading: nop, shk: () => { S.shakes++; }, note: nop, hiss: nop, list: () => S.list });
    const UL = window.BAHA_ULT.create(H2);
    /* a floor to look at: the Tower's dark flagstones, a pet, a few monsters */
    function bg(o) { o = o || {}; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = o.fill || '#1B1622'; c.fillRect(0, 0, W, H); if (o.plain) return; const T = Tz(), x0 = Math.floor(S.cam.x - W / 2 / T) - 1, y0 = Math.floor(S.cam.y - H / 2 / T) - 1;
      for (let ty = y0; ty < y0 + H / T + 3; ty++) for (let tx = x0; tx < x0 + W / T + 3; tx++) { const h = Math.abs(Math.sin(tx * 12.9898 + ty * 78.233) * 43758.5453) % 1; c.fillStyle = h > 0.5 ? '#3A3344' : '#352F3F'; c.fillRect(sx(tx) + 0.5, sy(ty) + 0.5, T - 1, T - 1); } }
    function ents() { const T = Tz(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; for (const m of X.mons) { c.fillStyle = '#5A4A78'; c.beginPath(); c.arc(sx(m.x), sy(m.y) - T * 0.3, T * (m.r || 0.4), 0, 6.3); c.fill(); } c.fillStyle = '#F29BC8'; c.beginPath(); c.arc(sx(S.me.x), sy(S.me.y) - T * 0.35, T * 0.36, 0, 6.3); c.fill(); c.fillStyle = '#FFFFFF'; c.fillRect(sx(S.me.x) - 2, sy(S.me.y) - T * 0.45, 1.5, 3); c.fillRect(sx(S.me.x) + 2, sy(S.me.y) - T * 0.45, 1.5, 3); }
    /* the stand-in's joints, drawn as thin lines (so an effect's sockets can be seen) */
    function rig(q) { const o = { x: 0, y: 0, z: 0 }, p = n => { anW(q, n, o); return [sx(o.x), sy(o.y)]; }; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 0.8; c.strokeStyle = '#6A1420'; c.lineWidth = 2; const L = (a2, b2) => { const A = p(a2), B = p(b2); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke(); };
      for (const s of ['L', 'R']) { for (let i = 0; i < 3; i++) L('shoulder' + s, 'wingTip' + i + s); c.strokeStyle = '#B8902C'; L('bladeRoot' + s, 'bladeTip' + s); c.strokeStyle = '#6A1420'; } c.strokeStyle = '#8A6A20'; for (let i = 0; i < 11; i++) L('tail' + i, 'tail' + (i + 1)); L('star', 'head'); c.globalAlpha = 1; }
    /* one frame of effects through the painter as the game lays them: floor layer, bodies, air layer (the pet's face kept clear), cine */
    function frame(o) { o = o || {}; bg(o); c.setTransform(dpr, 0, 0, dpr, 0, 0); const L = S.list, gpu = Hh.gpu(), CR = []; let err = null;
      try { if (gpu) { const Q = F.begin(c, null); FX.drawGround(Q, L, CR); UL.drawGround(c, Q); F.flush(c); F.begin(c, null); F.flush(c); } else { FX.draw2D(c, 0, L, CR); UL.drawGround(c, null); }
        if (!o.noEnts) ents(); if (o.rig) for (const q of L) rig(q);
        if (gpu) { for (const q of L) { const Q = F.begin(c, null); FX.drawBody(Q, q); F.flush(c); } const T = Tz(), Q = F.begin(c, S.me.dead || o.noPet ? null : [sx(S.me.x), sy(S.me.y) - 0.45 * T, T * 0.9]); FX.drawAir(Q, L, CR); UL.drawFx(c, Q); F.flush(c); F.begin(c, null); F.flush(c); } else { FX.draw2D(c, 1, L, CR); UL.drawFx(c, null); }
        c.setTransform(dpr, 0, 0, dpr, 0, 0); UL.drawCine(c, W, H); } catch (e) { err = String(e && e.message) + ' ' + String((e && e.stack) || '').split('\n').slice(1, 3).join(' '); }
      c.setTransform(1, 0, 0, 1, 0, 0); return err; }
    const step = dt => { S.g.t += dt; UL.update(dt, dt); FX.update(dt, dt); };
    window.__FXS = { cv, c, W, H, dpr, S, FX, UL, F, a, mkA, anW, X, bg, ents, frame, step, sx, sy, Tz, CFG, COL, K: window.BAHA_FX.K, Hh };
    return { painter: !!(F && F.usable()), info: F ? F.info() : null, fxv: !!window.GLM_FXV, cut: window.__painterCut || 0 };
  }, { W, H, dpr, low: !!o.low, rm: !!o.rm });
  return { browser, page, errors, setup, W, H, dpr, close: () => browser.close() };
}
module.exports = { open, ROOT };
