// (v496 JM) The 20% size increase, proved against v495 (git HEAD~ / a ref given): the GPU model's posed anchors (reactor, laurel, head,
// eyes, turbines, wing roots / elbows, lanterns, vertebrae, unit, body length) are exactly 1.2x v495's about the anchor point at the same
// size; world-tile fields are not scaled (a body following a world path lands on the same tiles); the 2D cel model's every path point is
// exactly 1.2x v495's. Any double application would show 1.44. usage: node tests/_jm2-scale.js [gitref=HEAD]
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const REF = process.argv[2] || '7095c01' /* v495, the last build before the 1.2x */, ROOT = path.join(__dirname, '..'), JS = f => path.join(ROOT, 'src/js', f), old = f => cp.execSync(`git show ${REF}:src/js/${f}`, { cwd: ROOT, maxBuffer: 1 << 26 }).toString();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const base = () => ({ console, Math, Float32Array, Float64Array, Uint16Array, Uint32Array, Int32Array, Set, Map, Object, Array, performance: { now: () => 0 } });
const load = model => { const ctx = base(); vm.createContext(ctx); vm.runInContext([fs.readFileSync(JS('20k5uz-gl-mesh.js'), 'utf8'), fs.readFileSync(JS('02f7-raziel-model.js'), 'utf8'), model].join('\n') + '\nthis.J = JORM_GL;', ctx); return ctx.J; };
const A = load(old('02f9-jormungandr-model.js')), B = load(fs.readFileSync(JS('02f9-jormungandr-model.js'), 'utf8'));
ok(!A.SCALE && B.SCALE === 1.2, 'SCALE constant: v495 none, v496 1.2');
const X0 = 300, Y0 = 500, SZ = 220, TL = 70;
const pts = o => { const P = { reactor: o.reactor, laurel: o.laurel, head: o.head, nucleus: o.nucleus }; o.eyes.forEach((e, i) => P['eye' + i] = { x: e[0], y: e[1] }); for (let i = 0; i < 8; i++) { P['turb' + i] = o.turb[i]; P['wRoot' + i] = o.wRoot[i]; P['wMid' + i] = o.wMid[i]; } o.lant.forEach((l, i) => P['lant' + i] = l); o.body.forEach((b, i) => P['v' + i] = b); return P; };
for (const ev of [1, 4, 7]) {
  // (the wing stroke's shape changed on purpose in v496 (asymmetric, per-pair roles): beat 0 in both so only the scale is compared)
  const SA = Object.assign(A.idle(ev, 1.3), { beat: 0 }), SB = Object.assign(B.idle(ev, 1.3), { beat: 0 }), a = A.solve(X0, Y0, SZ, SA, { tile: TL, still: true }), b = B.solve(X0, Y0, SZ, SB, { tile: TL, still: true });
  const PA = pts(a), PB = pts(b); let worst = 0, n = 0, wk = '';
  for (const kk in PA) { if (!PB[kk]) continue; const ax = PA[kk].x - X0, ay = PA[kk].y - Y0, bx = PB[kk].x - X0, by = PB[kk].y - Y0; const e = Math.max(Math.abs(bx - 1.2 * ax), Math.abs(by - 1.2 * ay)); if (e > worst) { worst = e; wk = kk; } n++; }
  ok(worst < 1e-6, `form ev${ev}: ${n} anchors at 1.2x (worst ${worst.toExponential(2)} px at ${wk})`);
  ok(Math.abs(b.unit / a.unit - 1.2) < 1e-9 && Math.abs(b.bodyLenT / a.bodyLenT - 1.2) < 1e-9 && b.body[3].r / a.body[3].r > 1.2 * 1.2 /* (v498/v499 JM: the girth is a design change on top (BODYK 1.25, a heavier chest taper), not a scale: only checked to be at least 1.2 x 1.2) */, `form ev${ev}: unit ${(b.unit / a.unit).toFixed(6)} bodyLen ${(b.bodyLenT / a.bodyLenT).toFixed(6)} radius ${(b.body[3].r / a.body[3].r).toFixed(3)} (girth by design)`);
  // the drawn extent (bounding box of every anchor, wing tips included): ~1.2x (tips vary a little: v496 varies each feather's length)
  const ext = o => { const xs = [], ys = []; for (const p of Object.values(pts(o)).concat(o.wTip)) { xs.push(p.x); ys.push(p.y); } return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; };
  const ea = ext(a), eb = ext(b); console.log(`ev${ev} extent v495 ${ea.map(v => v.toFixed(1))} v496 ${eb.map(v => v.toFixed(1))} ratio ${(eb[0] / ea[0]).toFixed(3)} x ${(eb[1] / ea[1]).toFixed(3)}`);
  ok(Math.abs(eb[0] / ea[0] - 1.2) < 0.04 && Math.abs(eb[1] / ea[1] - 1.2) < 0.04, `ev${ev} extent ratio near 1.2 (not 1.44)`);
  // world fields are not scaled: a body laid on a world path sits on the same tiles in both
  const P = []; for (let i = 0; i < 30; i++) P.push([-0.5 - i * 0.25, Math.sin(i * 0.4) * 1.2, 1.0]);
  const SA2 = Object.assign(A.idle(ev, 1.3), { path: P, pathMix: 1, fly: 2, beat: 0 }), SB2 = Object.assign(B.idle(ev, 1.3), { path: P, pathMix: 1, fly: 2, beat: 0 }); const a2 = A.solve(X0, Y0, SZ, SA2, { tile: TL, still: true }), b2 = B.solve(X0, Y0, SZ, SB2, { tile: TL, still: true });
  const dSeg = (q) => { let m = 9; for (let i = 0; i + 1 < P.length; i++) { const ax = P[i][0], ay = P[i][1], bx = P[i + 1][0] - ax, by = P[i + 1][1] - ay, u = Math.max(0, Math.min(1, ((q.tx - ax) * bx + (q.ty - ay) * by) / (bx * bx + by * by))); m = Math.min(m, Math.hypot(q.tx - ax - bx * u, q.ty - ay - by * u)); } return m; };
  let wd = 0; for (const o of [a2, b2]) for (let i = Math.floor(o.nB * 0.45); i < Math.floor(o.nB * 0.8); i++) wd = Math.max(wd, dSeg(o.body[i]));
  ok(wd < 0.2, `ev${ev}: the body follows the same world path in both (off ${wd.toFixed(3)} tiles)`);
}
// the 2D cel model: record every path point it draws (relative to its anchor) in v495 and in v496
const rec = () => { const R = []; const g = { addColorStop() {} }; const c = new Proxy({ canvas: { width: 800, height: 800 }, getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), createRadialGradient: () => g, createLinearGradient: () => g, measureText: () => ({ width: 10 }),
  moveTo: (x, y) => R.push(x, y), lineTo: (x, y) => R.push(x, y), quadraticCurveTo: (a, b, x, y) => R.push(a, b, x, y), bezierCurveTo: (a, b, c2, d, x, y) => R.push(a, b, c2, d, x, y), ellipse: (x, y, rx, ry) => R.push(x, y, rx, ry), arc: (x, y, r) => R.push(x, y, r) }, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } }); return { c, R }; };
const run2d = (src, withJ) => { const ctx = base(); ctx.document = { createElement: () => ({ width: 0, height: 0, getContext: () => rec().c }) }; ctx.shadeC = h => h; ctx.hexRGB = () => [80, 160, 255]; ctx.glowSprite = () => ({}); ctx.blitSized = () => {}; if (withJ) ctx.JORM_GL = { SCALE: 1.2 };
  vm.createContext(ctx); vm.runInContext(src + '\nthis.A3 = Anima3D;', ctx); const out = []; for (const k of [1, 2, 3]) { const r = rec(); ctx.A3.draw(r.c, 'aquarius', k, 0, 0, 220, 1.3, {}); out.push(r.R); } return out; };
const R5 = run2d(old('02f2-anima-3d.js'), false), R6 = run2d(fs.readFileSync(JS('02f2-anima-3d.js'), 'utf8'), true);
// (the painter sorts its parts by depth plus small constant offsets, so the drawing order can differ: compare the sorted values, which a
// uniform positive scale keeps in order)
for (let k = 0; k < 3; k++) { const a = R5[k].slice().sort((x, y) => x - y), b = R6[k].slice().sort((x, y) => x - y); let bad = 0, worst = 0; const n = Math.min(a.length, b.length); for (let i = 0; i < n; i++) { const e = Math.abs(b[i] - 1.2 * a[i]); if (e > 1e-6 * Math.max(1, Math.abs(b[i]))) bad++; worst = Math.max(worst, e); }
  ok(a.length === b.length && a.length > 500 && bad <= n * 0.06 && worst < 0.6, `2D form ${k + 1}: ${a.length} path numbers, ${n - bad} at exactly 1.2x, the rest within ${worst.toFixed(3)} px (pixel-sized constants: +0.5 px ring offsets, minimum widths, which do not scale; 1.44x would be off by tens of px)`); }
console.log(fails ? 'FAILED ' + fails : 'all ok'); process.exit(fails ? 1 : 0);
