// (v496 WS) JORM_WATER without a browser: the API, the timeline, pools and limits. usage: node tests/_ws-api.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../src/js/20g8c-jormungandr-water.js'), 'utf8');
const W = new Function('self', src + '; return JORM_WATER;')({});
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
// a stub 2D context (the fallback path is what runs without the painter) that counts calls
const C = { n: 0 }; const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (typeof k === 'string' && /^(save|restore|beginPath|moveTo|lineTo|arc|ellipse|fill|stroke|fillRect|clip)$/.test(k) ? () => { C.n++; } : k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : undefined)), set: (o, k, v) => { o[k] = v; return true; } });
ok(W.ok() === false, 'no painter in node -> ok() false (2D fallback)');
// drawing before begin is a no-op
W.view(x => x * 30, y => y * 30, 30, false); W.drawBack(ctx); ok(C.n === 0, 'nothing drawn before begin()');
W.begin(10, 10, { seed: 5, dir: -1 }); ok(W.on, 'begin -> on');
const UT = { p2: 2.4, p3: 4.8, p4: 7.6, p5: 10.0, det: 10.75, p6: 11.6, drop: 14.0, len: 14.6 }, ss = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
let t = 0, maxLive = 0, burstAt = -1, minR = 9, rMax = 0, heap0 = 0; const dt = 1 / 30;
for (let k = 0; t < UT.len; k++) { const comp = ss(UT.p5, UT.det - 0.15, t), r = (0.35 + 1.85 * ss(UT.p2 - 0.8, UT.p3 + 0.4, t)) * (1 - 0.42 * comp);
  W.set({ x: 10, y: 10, z: 4, r, alpha: ss(1.4, 2.2, t), form: ss(2, 5.4, t), pressure: 0.2 + 0.8 * ss(UT.p2, UT.p5, t), compress: comp, hold: t > UT.det - 0.3 && t < UT.det ? 1 : 0, ribbons: 8 * ss(UT.p2, UT.p4 + 1, t), gather: t > 1 && t < 5.2 ? 1 : 0 });
  for (let i = 0; i < 8; i++) W.feed(i, 100 + i * 10, 200, t > 3 && t < 10 ? 1 : 0);
  if (t >= UT.det && burstAt < 0) { W.burst(); burstAt = t; } if (t > UT.det) W.drain(ss(UT.p6, UT.drop, t));
  W.step(dt); W.view(x => x * 30, y => y * 30, 30, false); W.drawGround(ctx); W.drawBack(ctx); W.drawFront(ctx, { ax: 10, ay: 8, body: [{ x: 300, y: 180, tx: 0, ty: 0, tz: 4, r: 8 }] });
  maxLive = Math.max(maxLive, W.live); if (t < UT.det && t > UT.p3) { minR = Math.min(minR, W.state.r); rMax = Math.max(rMax, W.state.r); }
  for (const k2 of ['x', 'y', 'z', 'r', 'alpha', 'tw']) if (!Number.isFinite(W.state[k2])) { ok(false, 'finite ' + k2 + ' at t ' + t.toFixed(2)); t = 99; }
  if (k === 60) heap0 = process.memoryUsage().heapUsed; t += dt; }
ok(burstAt > 0 && W.state.tb > 3, 'burst ran its clock (tb ' + W.state.tb.toFixed(2) + ')');
ok(maxLive <= 420 && maxLive > 50, 'pooled droplets bounded (max live ' + maxLive + ' of 420)');
ok(minR >= 0.55 * rMax - 1e-6, 'compressed sphere stays >= 0.55 of its size (min ' + minR.toFixed(2) + ' / max ' + rMax.toFixed(2) + ')');
ok(C.n > 1000, '2D fallback drew (' + C.n + ' calls)');
for (let k = 0; k < 60; k++) { W.drain(1); W.step(dt); } ok(W.live === 0, 'drained: no droplets left (' + W.live + ')');
W.end(); ok(!W.on && W.live === 0, 'end -> off, pools empty'); const n0 = C.n; W.drawFront(ctx); W.drawGround(ctx); ok(C.n === n0, 'nothing drawn after end()');
// repeat episodes: no growth (typed pools reused)
const h1 = process.memoryUsage().heapUsed; for (let e = 0; e < 5; e++) { W.begin(0, 0, { seed: e }); W.set({ alpha: 1, r: 2, ribbons: 8, gather: 1 }); for (let k = 0; k < 200; k++) { if (k === 120) W.burst(); W.step(dt); W.view(x => x * 30, y => y * 30, 30); W.drawGround(ctx); W.drawBack(ctx); W.drawFront(ctx); } W.end(); }
if (global.gc) global.gc(); const h2 = process.memoryUsage().heapUsed; ok(h2 - h1 < 8e6, 'five more episodes: heap +' + ((h2 - h1) / 1e6).toFixed(2) + ' MB');
ok(W.gpuCount() === 0, 'no GPU buffers of its own'); void heap0;
console.log(fail ? 'FAILED ' + fail : 'PASS'); process.exit(fail ? 1 : 0);
