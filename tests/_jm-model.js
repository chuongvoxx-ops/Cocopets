// (v495 JM) Jormungandr's model without a browser: builds both mesh sets (counts, ms), solves poses at every form (anchors finite,
// eight wings, the vertebra count, camera independence, the trail and the path), every pose key at its extremes never throws.
// usage: node tests/_jm-model.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = ['20k5uz-gl-mesh.js', '02f7-raziel-model.js', '02f9-jormungandr-model.js'].map(f => fs.readFileSync(path.join(__dirname, '../src/js', f), 'utf8')).join('\n');
const ctx = { console, Math, Float32Array, Float64Array, Uint16Array, Uint32Array, Int32Array, Set, Map, Object, Array, performance: { now: () => Date.now() } };
vm.createContext(ctx); vm.runInContext(src + '\nthis.J = JORM_GL;', ctx);
const J = ctx.J; let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const t0 = Date.now(); J.step(1e9, true); const tL = Date.now() - t0; J.step(1e9, false); const tF = Date.now() - t0 - tL;
const M = J.meshes(false), ML = J.meshes(true); const cnt = m => { let n = 0, t = 0; for (const k in m) { const v = m[k], f = x => { if (x && x.pos) { n++; t += x.ntri; } }; if (Array.isArray(v)) v.forEach(f); else f(v); } return [n, t]; };
console.log('build ms full', tF, 'lod', tL, 'meshes/tris full', cnt(M), 'lod', cnt(ML), 'nv', J.nv);
const fin = o => { const bad = []; const walk = (v, p) => { if (typeof v === 'number') { if (!isFinite(v)) bad.push(p); } else if (v && typeof v === 'object') for (const k in v) walk(v[k], p + '.' + k); }; walk(o, ''); return bad; };
const big = {}; for (const k in M) { const v = M[k], f = (x, n) => { if (x && x.pos && x.nv > 4000) big[n] = x.nv; }; if (Array.isArray(v)) v.forEach((x, i) => f(x, k + i)); else f(v, k); } console.log('meshes over 4000 verts (not batched)', JSON.stringify(big));
for (const ev of [1, 4, 7]) {
  const S = J.idle(ev, 0); let a = null;
  for (let f = 0; f < 120; f++) { S.t = f / 60; a = J.solve(400, 500, 220, S, { tile: 70 }); }
  ok(a && a.reactor && a.turb.length === 8 && a.wTip.length === 8 && a.lant.length === [0, 6, 8, 10][ev >= 7 ? 3 : ev >= 4 ? 2 : 1], 'anchors ev ' + ev);
  ok(fin(a).length === 0, 'finite ev ' + ev + ' ' + fin(a).slice(0, 5));
  ok(a.nB >= 30 && a.nB <= 48, 'vertebrae ' + a.nB);
  // wingspan vs body height (spec 4.1: 2.5-3x)
  const xs = a.wTip.map(p => p.x), span = Math.max(...xs) - Math.min(...xs), ys = a.body.map(p => p.y).concat([a.head.y]), bh = Math.max(...ys) - Math.min(...ys);
  console.log('ev', ev, 'nB', a.nB, 'span px', span.toFixed(0), 'body h px', bh.toFixed(0), 'ratio', (span / bh).toFixed(2), 'bodyLenT', a.bodyLenT.toFixed(2), 'unit', a.unit.toFixed(2));
  Object.assign(S, { face: 1.0, bank: 1, pitch: -1, fly: 3, coil: 1, sway: 1, swim: 2, tailSwish: 1, head: { yaw: 1, pitch: 1 }, neck: { yaw: 0.3, pitch: 0.3, reach: 1 }, jaw: 1, throat: 1, recoil: 1, cry: 1,
    wingShape: 'vortex', wingMix: 1, wSpread: [0, 1, 0.5, 1, 0, 1, 1, 1], wSweep: [1, -1, 0, 0, 1, 1, -1, -1], wLift: [1, 1, -1, -1, 0, 0, 1, 1], wTwist: [1, -1, 1, -1, 1, -1, 1, -1], wBeat: [1, 0, 1, 0, 1, 0, 1, 0], beat: 1, wingKick: 1, wScale: 0.7,
    spin: [3, -3, 3, -3, 1, 1, 1, 1], tGlow: [1, 1, 1, 1, 0, 0, 1, 1], laurelTilt: 0.2, laurelSpin: 0.3, laurelGlow: 1, reactorOpen: 1, nucleusRise: 4, nucleusScale: 8, reactorGlow: 2, heartPulse: 1,
    lanternGlow: 1, lanternSeq: 0.6, lanternBeam: 1, pressure: 8, flow: 3, glow: 1, sovereign: 1, wx: 5, wy: 5, look: { x: 9, y: 7 } });
  for (const sh of ['rest', 'spread', 'fold', 'aero', 'sweep', 'vortex', 'beam', 'contract', 'ult']) { S.wingShape = sh; for (let f = 0; f < 30; f++) { S.t += 1 / 60; S.wx += 0.06; a = J.solve(400, 500, 220, S, { tile: 70 }); } ok(a && fin(a).length === 0, 'finite all keys ' + sh + ' ev ' + ev + ' ' + (a ? fin(a).slice(0, 5) : 'null')); }
  // the path: the body follows it (pathMix 1)
  // (a ring of radius 1.4 tiles through the anchor, as World Bind's coil: path[0] at the chest)
  S.path = []; for (let i = 0; i < 24; i++) { const an = i / 23 * 6.28; S.path.push([-1.4 + Math.cos(an) * 1.4, Math.sin(an) * 1.4, 0.6]); } S.pathMix = 1; for (let f = 0; f < 60; f++) { S.t += 1 / 60; a = J.solve(400, 500, 220, S, { tile: 70 }); }
  let dm = 0; for (let i = Math.floor(a.nB * 0.4); i < a.nB; i++) { const b = a.body[i]; dm = Math.max(dm, Math.abs(Math.hypot(b.tx + 1.4, b.ty) - 1.4)); } ok(dm < 0.15, 'path followed ' + dm.toFixed(3));
  S.enter = 0.4; S.dissolve = 0.5; a = J.solve(400, 500, 220, S, { tile: 70 }); ok(a && fin(a).length === 0, 'enter/dissolve finite');
  // camera independence: a pan moves every anchor by the pan exactly
  const S3 = J.idle(ev, 0), S4 = J.idle(ev, 0); let d = 0; for (let f = 0; f < 60; f++) { S3.t = S4.t = f / 60; const p = J.solve(200, 300, 220, S3, { tile: 70 }), q = J.solve(260, 340, 220, S4, { tile: 70 }); d = Math.max(d, Math.abs(p.reactor.x + 60 - q.reactor.x), Math.abs(p.wTip[3].y + 40 - q.wTip[3].y), Math.abs(p.mouth.x + 60 - q.mouth.x)); }
  ok(d < 1e-6, 'pan independence ' + d);
  const rp = J.restPath(S3); ok(rp.length === 13 && fin(rp).length === 0, 'restPath');
}
console.log(fails ? 'FAILED ' + fails : 'all ok');
process.exit(fails ? 1 : 0);
