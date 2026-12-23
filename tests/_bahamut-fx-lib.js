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
  /* a watch on every WebGL context (for the prewarm check): shader compiles, program links, and each first use of a (program, blend, depth) state at a draw */
  await page.addInitScript(() => { const T = window.__GLT = { keys: {}, n: 0, compiles: 0, links: 0, log: [] }, ST = new WeakMap(), PID = new WeakMap(); let pid = 0;
    for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!C) continue; const P = C.prototype, w = (name, fn) => { const o = P[name]; if (!o) return; P[name] = function () { fn.apply(this, arguments); return o.apply(this, arguments); }; };
      const st = g => { let q = ST.get(g); if (!q) { q = { p: 0, b: 0, d: 0, f: '1,0' }; ST.set(g, q); } return q; };
      w('compileShader', () => { T.compiles++; }); w('linkProgram', () => { T.links++; }); w('useProgram', function (p) { if (p && !PID.has(p)) PID.set(p, ++pid); st(this).p = p ? PID.get(p) : 0; });
      w('enable', function (c) { if (c === 3042) st(this).b = 1; else if (c === 2929) st(this).d = 1; }); w('disable', function (c) { if (c === 3042) st(this).b = 0; else if (c === 2929) st(this).d = 0; });
      w('blendFunc', function (a, b) { st(this).f = a + ',' + b; }); w('blendFuncSeparate', function (a, b, c, d) { st(this).f = [a, b, c, d].join(','); });
      const dr = function () { const q = st(this), k2 = 'prog' + q.p + ' blend ' + (q.b ? q.f : 'off') + ' depth ' + q.d; if (!T.keys[k2]) { T.keys[k2] = 1; T.n++; T.log.push(k2); } }; w('drawArrays', dr); w('drawElements', dr); } });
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
      { const kB = (window.BAHA_MOVES && window.BAHA_MOVES.BIG || 0.73) / 0.73; x *= kB; y = -z + (y + z) * kB; }   /* (the stand-in grows with his size) */
      o.x = a.x + x; o.y = a.y + y; o.z = 0; return true; }
    const X = { light() { S.lights++; }, flash(a, col) { S.flashes.push([+a.toFixed(3), col]); }, shake() { S.shakes++; }, W: () => W, H: () => H, mons: [], sx, sy, walkPoint: () => null };
    const Hh = { X, g: S.g, T: Tz, sx, sy, me: S.me, lowFx: () => S.low, rmo: () => S.rm, gpu: () => !!(F && F.usable()), noFx: () => S.noFx, COL, CFG, rnd, anW };
    const FX = window.BAHA_FX.create(Hh);
    const mkA = (x, y) => { const td = []; for (let i = 0; i < 8; i++) td.push({ on: 0, m: null, x: 0, y: 0, z: 0, tension: 0, pulse: 0, wrap: 0, spare: 0 }); const a = { id: 'ophiuchus', x, y, st: 'fight', alpha: 1, side: -1, k: 3, life: 20, bhInst: 1, bhS: BM.newPose(), bh: { act: null, en: 99, td, sp8: new Float32Array(12), aim: { x: 0, y: 0, on: 0 }, ready: true, hit: new Set(), X: {} } }; return a; };
    const a = mkA(-1.6, -1.2); S.list.push(a);
    const nop = () => {}, SND = new Proxy({}, { get: () => nop });
    const H2 = Object.assign({}, Hh, { S, FX, SND, stOf: q => q.bh, kOf: () => 3, planOf: () => ({ ult: 1 }), nextCast: () => 1, liv: () => X.mons, strikable: () => true, tid: m => 1, blow: () => 1, drive: nop, faceTo: nop, heading: nop, shk: () => { if (!S.rm && !S.noFx) S.shakes++; } /* (as the moves' own: none with reduced motion) */, note: nop, hiss: nop, list: () => S.list });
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
      try { if (gpu) { const Q = F.begin(c, null); FX.drawGround(Q, L, CR); UL.drawGround(c, Q); F.flush(c); F.begin(c, null); F.flush(c); if (FX.drawGP) FX.drawGP(c, 1); } else { FX.draw2D(c, 0, L, CR); UL.drawGround(c, null); }
        if (!o.noEnts) ents(); if (o.rig) for (const q of L) rig(q);
        if (gpu) { for (const q of L) { const Q = F.begin(c, null); FX.drawBody(Q, q); F.flush(c); } const T = Tz(), Q = F.begin(c, S.me.dead || o.noPet ? null : [sx(S.me.x), sy(S.me.y) - 0.45 * T, T * 0.9]); FX.drawAir(Q, L, CR); UL.drawFx(c, Q); F.flush(c); F.begin(c, null); F.flush(c); if (FX.drawGP) FX.drawGP(c); } else { FX.draw2D(c, 1, L, CR); UL.drawFx(c, null); }
        c.setTransform(dpr, 0, 0, dpr, 0, 0); UL.drawCine(c, W, H); } catch (e) { err = String(e && e.message) + ' ' + String((e && e.stack) || '').split('\n').slice(1, 3).join(' '); }
      c.setTransform(1, 0, 0, 1, 0, 0); return err; }
    /* a director for the stand-in fight: each cast told to the engine as the moves (20gd) tell it, from the same ability data (CFG), so every hook, pool and
       picture runs without the dungeon. play(kind, o) begins one; step(dt) carries it; S.act is null when it is over (its leftovers then age out by themselves) */
    const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), ss = (p, q, x) => { const u = cl((x - p) / (q - p)); return u * u * (3 - 2 * u); }, eo = u => 1 - Math.pow(1 - cl(u), 3), TAU = Math.PI * 2;
    const slashPh = (t, tc) => { const w = CFG.cross.swing * 0.5; return t <= tc - w ? 0 : t < tc ? 0.5 * Math.pow((t - (tc - w)) / w, 1.7) : 0.5 + 0.5 * eo((t - tc) / (w * 1.5)); };
    const CRS = [0, 1].map(i => ({ on: 0, slot: i, idx: i, cast: 0, ox: 0, oy: 0, ux: 0, uy: 0, ex: 0, ey: 0, s: 0, ps: 0, half: 0, D: 0, reach: 0 })); let CAST = 10;
    function play(kind, o) { o = o || {}; const q = o.a || a, ab = q.bh, P = q.bhS; q.st = 'fight'; ab.en = 99; P.unfold = 1; P.z = CFG.hover.z; P.tailMode = 'rest'; P.spin = 0; P.slashL = P.slashR = 0; for (let i = 0; i < 6; i++) P.wingPulse[i] = 0; if (!S.list.includes(q)) S.list.push(q);
      const A = { kind, t: 0, id: CAST++, tx: o.tx == null ? q.x + 4.6 : o.tx, ty: o.ty == null ? q.y + 1.6 : o.ty, done: 0 }; S.act = A; ab.act = null;
      if (kind === 'cross') { ab.act = A; FX.cut(q); }
      else if (kind === 'bind') { ab.act = A; const L = o.mons || X.mons; A.n = L.length; let cx = 0, cy = 0; for (const m of L) { cx += m.x; cy += m.y; } A.cx = cx / (L.length || 1); A.cy = cy / (L.length || 1); A.L = L.map(m => ({ m, x0: m.x, y0: m.y })); for (let i = 0; i < 8; i++) { const e = ab.td[i]; e.on = L.length ? 1 : 0; e.m = L.length ? L[i % L.length] : null; e.spare = i >= L.length ? 1 : 0; e.tension = e.pulse = e.wrap = 0; } }
      else if (kind === 'sweep') { ab.act = A; A.dir = 1; A.th0 = 0.6 + Math.PI; A.pu = 0; }
      else if (kind === 'star') { ab.act = A; A.marked = 0; A.i = 0; A.cx = A.tx; A.cy = A.ty; }
      else if (kind === 'arrive') { q.st = 'enter'; ab.en = 0; P.unfold = 0; A.b0 = A.b1 = 0; }
      else if (kind === 'leave') { q.st = 'leave'; q.lv = 0; }
      return A; }
    function direct(dt) { const A = S.act; if (!A) return; const q = a, ab = q.bh, P = q.bhS, t0 = A.t; A.t += dt; const t = A.t, cross = x => t0 < x && t >= x;
      if (A.kind === 'cross') { const C = CFG.cross; P.slashL = slashPh(t, C.cuts[0]); P.slashR = slashPh(t, C.cuts[1]);
        for (let i = 0; i < 2; i++) if (cross(C.cuts[i])) { const cr = CRS[i], dx = A.tx - q.x, dy = A.ty - q.y, D = Math.hypot(dx, dy) || 1, ux = dx / D, uy = dy / D, an = (i ? -1 : 1) * C.ang, px = -uy, py = ux; Object.assign(cr, { on: 1, cast: A.id, ox: q.x, oy: q.y, ux, uy, ex: px * Math.cos(an) + ux * Math.sin(an), ey: py * Math.cos(an) + uy * Math.sin(an), s: 0, ps: 0, D, half: C.half, reach: Math.max(C.minS, Math.min(C.maxS, D + C.over)) }); FX.loose(cr, q); }
        if (t >= C.end) { A.done = 1; ab.act = null; } }
      else if (A.kind === 'bind') { const C = CFG.bind, reel = ss(C.wrap, C.snap, t);
        for (const r of A.L) { const j = A.L.indexOf(r), an = j * 2.399963 + 0.6, rr = A.n > 1 ? C.ring * Math.sqrt((j + 0.5) / A.n) * 1.6 : 0; r.m.x = r.x0 + (A.cx + Math.cos(an) * rr - r.x0) * reel; r.m.y = r.y0 + (A.cy + Math.sin(an) * rr - r.y0) * reel; }
        for (let i = 0; i < 8; i++) { const e = ab.td[i]; if (!e.on) continue; const m = e.m; e.x = m.x; e.y = m.y; e.z = (m.r || 0.4) * 0.8; const ti = C.fan + i * C.lead; e.tension = t < C.snap ? 0.25 * ss(0, C.fan, t) + 0.75 * ss(ti, C.wrap, t) : 1 - ss(C.snap + 0.04, C.snap + 0.34, t); e.wrap = t < C.snap ? ss(C.wrap - 0.08, C.wrap + 0.06, t) * (0.6 + 0.4 * reel) : 1 - ss(C.snap, C.snap + 0.2, t);
          const pt = t - (C.wrap - 0.05 + i * 0.012); e.pulse = pt > 0 && pt < 0.22 ? pt / 0.22 : (t > C.snap - 0.08 && t < C.snap + 0.1 ? (t - (C.snap - 0.08)) / 0.18 : 0); }
        if (cross(C.wrap)) for (let i = 0; i < 8; i++) if (ab.td[i].on) FX.wrapped(q, i, ab.td[i]);
        if (cross(C.snap)) { for (const r of A.L) FX.snap(r.m.x, r.m.y, r.m.r || 0.4); FX.bindPulse(A.cx, A.cy); }
        if (t >= C.snap + 0.36) for (const e of ab.td) { e.on = 0; e.m = null; } if (t >= C.end) { A.done = 1; ab.act = null; for (const r of A.L) { r.m.x = r.x0; r.m.y = r.y0; } } }
      else if (A.kind === 'sweep') { const C = CFG.sweep, u = cl((t - C.t0) / (C.t1 - C.t0)), ue = u * u * (3 - 2 * u);
        if (t < C.t0) { P.tailMode = 'draw'; P.tailK = ss(0, C.t0 * 0.85, t); P.spin = 0; } else if (t < C.t1 || !A.sw) { P.tailMode = 'sweep'; P.tailK = 1; P.spin = A.dir * TAU * ue; } else if (t < C.flick) { P.tailMode = 'flick'; P.tailK = (t - C.t1) / (C.flick - C.t1); P.spin = 0; } else { P.tailMode = 'rest'; P.tailK = 0; P.spin = 0; }
        if (t > C.t0 && !A.sw) { FX.front(q, A, q.x, q.y, A.th0 + A.dir * A.pu * TAU, A.th0 + A.dir * ue * TAU, C.R); if (Math.floor(ue * 5) !== Math.floor(A.pu * 5)) { const an = A.th0 + A.dir * ue * TAU; FX.sweepHit(q.x + Math.cos(an) * 2, q.y + Math.sin(an) * 2, Math.cos(an), Math.sin(an)); } A.pu = ue; if (ue >= 1) A.sw = 1; }
        if (cross(C.t1 + 0.02)) FX.flick(q); if (t >= C.end) { A.done = 1; ab.act = null; } }
      else if (A.kind === 'star') { const C = CFG.star, P8 = ab.sp8;
        for (let i = 0; i < 6; i++) { const tp = C.open + i * C.openGap, ti = C.first + i * C.gap - 0.1; P.wingPulse[i] = Math.max(t > tp && t < tp + 0.2 ? (t - tp) / 0.2 : 0, t > ti && t < ti + 0.12 ? (t - ti) / 0.12 : 0); }
        if (cross(C.mark)) { A.marked = 1; for (let i = 0; i < 6; i++) { const an = i * TAU / 6 + 0.52, rr = A.pack ? C.ring : 0; P8[i * 2] = A.cx + Math.cos(an) * rr; P8[i * 2 + 1] = A.cy + Math.sin(an) * rr; } }
        for (let i = A.i; i < C.n; i++) { if (t >= C.first + i * C.gap) { FX.impact(P8[i * 2], P8[i * 2 + 1], C.R, i, i === C.n - 1, 1); A.i = i + 1; } else break; } if (t >= C.end) { A.done = 1; ab.act = null; } }
      else if (A.kind === 'arrive') { const E = CFG.enter; ab.en = t; P.unfold = ss(0.12, 0.92, cl(t / E)); P.z = CFG.hover.z + 5.5 * (1 - eo(cl(t / (E * 0.7)))); if (!A.b0 && t >= E * 0.18) { A.b0 = 1; FX.arrive(q, 0); } if (!A.b1 && t >= E * 0.84) { A.b1 = 1; FX.arrive(q, 1); } if (t >= E + 0.4) { A.done = 1; q.st = 'fight'; ab.en = 99; P.z = CFG.hover.z; } }
      else if (A.kind === 'leave') { q.lv = t; P.dissolve = cl(t / 0.7); if (t >= 0.82) { A.done = 1; const i = S.list.indexOf(q); if (i >= 0) S.list.splice(i, 1); } }
      for (const cr of CRS) if (cr.on) { cr.ps = cr.s; cr.s = Math.min(cr.reach, cr.s + CFG.cross.spd * dt); if (cr.idx === 1 && cr.ps < cr.D && cr.s >= cr.D) FX.xflash(cr.ox + cr.ux * cr.D, cr.oy + cr.uy * cr.D, cr.ux, cr.uy, cr.ex, cr.ey); if (cr.s >= cr.reach) cr.on = 0; }
      if (A.done) S.act = null; }
    const step = dt => { S.g.t += dt; direct(dt); UL.update(dt, dt); FX.update(dt, dt); };
    /* the ultimate on the stand-in fight (its own update runs it: the clock, the camera's zoom, its particles) */
    const ult = o => { o = o || {}; S.g.zoomP = 1; try { UL.stop(); } catch (e) {} a.st = 'awaken'; a.bhuOn = false; a.judg = false; if (!S.list.includes(a)) S.list.push(a); return UL.start(a); };
    const reset = () => { try { UL.stop(); } catch (e) {} FX.clearAll(); S.act = null; a.bh.act = null; a.st = 'fight'; a.bhS.z = CFG.hover.z; a.bhS.unfold = 1; a.bhS.dissolve = 0; a.bhS.starOpen = 0; a.bh.en = 99; for (const cr of CRS) cr.on = 0; for (const e of a.bh.td) { e.on = 0; e.m = null; } if (!S.list.includes(a)) S.list.push(a); S.g.zoomP = 1; S.flashes.length = 0; S.shakes = 0; S.lights = 0; };
    window.__FXS = { cv, c, W, H, dpr, S, FX, UL, F, a, mkA, anW, X, bg, ents, frame, step, play, ult, reset, sx, sy, Tz, CFG, COL, K: window.BAHA_FX.K, Hh };
    return { painter: !!(F && F.usable()), info: F ? F.info() : null, fxv: !!window.GLM_FXV, cut: window.__painterCut || 0 };
  }, { W, H, dpr, low: !!o.low, rm: !!o.rm });
  return { browser, page, errors, setup, W, H, dpr, close: () => browser.close() };
}
module.exports = { open, ROOT };
