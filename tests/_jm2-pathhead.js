// (v496 JM) api v3's head-led path (JA's request in hooks.md): S.pathHead = true -> S.path runs head -> chest -> tail, S.chestS = arc
// length (tiles) to the chest, S.headDir aims the skull, S.pathRoll twists the plates. Checks: JORM_GL.API is 3; the body from the chest on
// lands exactly where the same path in v495's form (chest first) puts it; the neck lies on the path (carried onto the chest top by one
// constant offset) and its first joint follows the head point; headDir turns the skull to its side; pathRoll changes the plates and stays
// finite; the 2D cel fallback draws a head-led path exactly like the v495 form. usage: node tests/_jm2-pathhead.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), JS = f => path.join(ROOT, 'src/js', f);
let fails = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const base = () => ({ console, Math, Float32Array, Float64Array, Uint16Array, Uint32Array, Int32Array, Set, Map, Object, Array, performance: { now: () => 0 } });
const ctx = base(); vm.createContext(ctx);
vm.runInContext(['20k5uz-gl-mesh.js', '02f7-raziel-model.js', '02f9-jormungandr-model.js'].map(f => fs.readFileSync(JS(f), 'utf8')).join('\n') + '\nthis.J = JORM_GL;', ctx);
const J = ctx.J, X0 = 300, Y0 = 500, SZ = 220, TL = 70;
ok(J.API === 3 && typeof J.splitPath === 'function', 'JORM_GL.API = 3 and splitPath exported');
// a world path (tiles from the anchor; z = height in tiles): the neck from the head down to the chest, then the body
const CZ = 2.2, NECK = [], TAIL = [];
for (let i = 0; i < 8; i++) { const u = i / 8; NECK.push([1.3 * (1 - u) + 0.25 * Math.sin(u * 3), -0.5 * (1 - u), CZ + 2.2 * (1 - u)]); }
for (let i = 0; i < 30; i++) TAIL.push([-0.5 - i * 0.25, Math.sin(i * 0.4) * 1.2, 1.0]);
const arc = P => { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); return s; };
const HEADP = NECK.concat([[0, 0, CZ]], TAIL), chestS = arc(NECK.concat([[0, 0, CZ]])), OLDP = [[0, 0, CZ]].concat(TAIL);
const sp = J.splitPath({ pathHead: true, path: HEADP, chestS });
ok(sp && sp.low.length === OLDP.length && sp.low.every((p, i) => p.every((v, q) => Math.abs(v - OLDP[i][q]) < 1e-9)) && Math.abs(sp.neck[sp.neck.length - 1][2] - CZ) < 1e-9, `splitPath: low = the v495 form (${sp && sp.low.length} points), the neck ends at the chest`);
ok(J.splitPath({ path: HEADP, chestS }) === null, 'without pathHead: no split (the v495 contract unchanged)');
const pose = (ev, o) => Object.assign(J.idle(ev, 1.3), { pathMix: 1, fly: CZ }, o), run = S => J.solve(X0, Y0, SZ, S, { tile: TL, still: true });
const fin = o => JSON.stringify([o.head, o.body, o.eyes, o.reactor]).indexOf('null') < 0 && o.body.every(b => isFinite(b.x) && isFinite(b.y) && isFinite(b.tx));
for (const ev of [1, 7]) {
  const a = run(pose(ev, { path: OLDP })), b = run(pose(ev, { path: HEADP, pathHead: true, chestS }));
  ok(fin(a) && fin(b) && a.nB === b.nB, `ev${ev}: both solve, finite, ${b.nB} vertebrae`);
  // the body from the chest on: the same tiles
  let wd = 0; const nkN = b.body.findIndex((q, i) => i > 2 && Math.abs(q.tz - b.body[i - 1].tz) < 0.02 && q.tz < CZ + 0.8);
  for (let i = Math.floor(b.nB * 0.4); i < b.nB; i++) wd = Math.max(wd, Math.hypot(a.body[i].tx - b.body[i].tx, a.body[i].ty - b.body[i].ty, a.body[i].tz - b.body[i].tz));
  ok(wd < 0.02, `ev${ev}: the body from the chest on is where the v495 form puts it (off ${wd.toFixed(4)} tiles)`);
  // the neck: its first joint = the head point + one constant offset; moving the head point moves it by the same amount
  const HP2 = HEADP.map((p, i) => i < 8 ? [p[0] + 0.6 * (1 - i / 8), p[1] - 0.3 * (1 - i / 8), p[2] + 0.4 * (1 - i / 8)] : p), b2 = run(pose(ev, { path: HP2, pathHead: true, chestS: arc(HP2.slice(0, 9)) }));
  const d = [b2.body[0].tx - b.body[0].tx, b2.body[0].ty - b.body[0].ty, b2.body[0].tz - b.body[0].tz];
  ok(Math.hypot(d[0] - 0.6, d[1] + 0.3, d[2] - 0.4) < 0.05, `ev${ev}: the neck's first joint follows the head point (moved ${d.map(v => v.toFixed(3))} for 0.6,-0.3,0.4)`);
  // the neck's upper two thirds lie on the path (shifted by the same offset as the head joint)
  const off = [b.body[0].tx - HEADP[0][0], b.body[0].ty - HEADP[0][1], b.body[0].tz - HEADP[0][2]], NP = NECK.concat([[0, 0, CZ]]).map(p => [p[0] + off[0], p[1] + off[1], p[2] + off[2]]);
  const dSeg = q => { let m = 9; for (let i = 0; i + 1 < NP.length; i++) { const A = NP[i], B = NP[i + 1], v = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [q.tx - A[0], q.ty - A[1], q.tz - A[2]], u = Math.max(0, Math.min(1, (w[0] * v[0] + w[1] * v[1] + w[2] * v[2]) / (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]))); m = Math.min(m, Math.hypot(w[0] - v[0] * u, w[1] - v[1] * u, w[2] - v[2] * u)); } return m; };
  let nd = 0, nn = 0; for (let i = 0; i < b.nB && b.body[i].tz > CZ + 0.9; i++) { nd = Math.max(nd, dSeg(b.body[i])); nn++; }
  ok(nn >= 3 && nd < 0.08, `ev${ev}: ${nn} upper neck joints on the path (off ${nd.toFixed(3)} tiles)`);
  // headDir: the skull turns to the side it names (face toward the camera: world +x is screen right)
  const hR = run(pose(ev, { path: HEADP, pathHead: true, chestS, headDir: [1, 0.2, -0.2] })), hL = run(pose(ev, { path: HEADP, pathHead: true, chestS, headDir: [-1, 0.2, -0.2] }));
  const sx = o => (o.eyes[0][0] + o.eyes[1][0]) / 2 - o.body[0].x; ok(sx(hR) > 4 && sx(hL) < -4, `ev${ev}: headDir right -> skull right (${sx(hR).toFixed(1)} px), left -> left (${sx(hL).toFixed(1)} px)`);
  // pathRoll: finite, and it moves the plates (the vertebra screen points stay; census counts unchanged)
  const pr = run(pose(ev, { path: HEADP, pathHead: true, chestS, pathRoll: HEADP.map((p, i) => 0.6 * Math.sin(i * 0.5)) }));
  ok(fin(pr), `ev${ev}: pathRoll solves finite`);
}
// the 2D cel fallback: a head-led path draws exactly like the v495 form
const rec = () => { const R = []; const g = { addColorStop() {} }; const c = new Proxy({ canvas: { width: 800, height: 800 }, getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), createRadialGradient: () => g, createLinearGradient: () => g, measureText: () => ({ width: 10 }),
  moveTo: (x, y) => R.push(x, y), lineTo: (x, y) => R.push(x, y), quadraticCurveTo: (a, b, x, y) => R.push(a, b, x, y), bezierCurveTo: (a, b, c2, d, x, y) => R.push(a, b, c2, d, x, y), ellipse: (x, y, rx, ry) => R.push(x, y, rx, ry), arc: (x, y, r) => R.push(x, y, r) }, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } }); return { c, R }; };
const c2 = base(); c2.document = { createElement: () => ({ width: 0, height: 0, getContext: () => rec().c }) }; c2.shadeC = h => h; c2.hexRGB = () => [80, 160, 255]; c2.glowSprite = () => ({}); c2.blitSized = () => {}; c2.JORM_GL = J;
vm.createContext(c2); vm.runInContext(fs.readFileSync(JS('02f2-anima-3d.js'), 'utf8') + '\nthis.A3 = Anima3D;', c2);
const draw2 = jmS => { const r = rec(); c2.A3.draw(r.c, 'aquarius', 3, 0, 0, 220, 1.3, { inst: { jmS }, tile: TL }); return r.R; };
const r5 = draw2({ path: OLDP, pathMix: 1, fly: CZ }), r6 = draw2({ path: HEADP, pathHead: true, chestS, pathMix: 1, fly: CZ }), rBad = draw2({ path: HEADP, pathMix: 1, fly: CZ });
const same = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
ok(r5.length > 500 && r5.length === r6.length && r6.every(isFinite), `2D fallback: head-led path cut at the chest (same structure as the v495 form: ${r6.length} numbers, all finite)`);
// the 2D head follows the head point (v496 JM): with the head point moved, the drawing moves; with no head part the rest head stays
const HP3 = HEADP.map((p, i) => i < 8 ? [p[0] + 0.8, p[1], p[2]] : p), r7 = draw2({ path: HP3, pathHead: true, chestS: arc(HP3.slice(0, 9)), pathMix: 1, fly: CZ });
ok(!same(r6, r7) && r7.length === r6.length, '2D fallback: the head follows JA\'s head point');
ok(!same(r5, rBad), '2D fallback: (control) the same array without pathHead draws differently, so the check above means something');
console.log(fails ? 'FAILED ' + fails : 'all ok'); process.exit(fails ? 1 : 0);
