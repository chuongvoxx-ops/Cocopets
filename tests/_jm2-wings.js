// (v496 JM) the model reads JA's wing / lantern / pressure fields (semantics in hooks.md "JM -> JA (v496 close-out"):
// wPhase drives each wing's stroke on its own (moving one wing's clock moves only that wing); the stroke is asymmetric (the downstroke
// is the first 42% of the cycle); wStroke 1 gives the full depth, without it the stroke is phase-locked at 0.4 depth; wBeat scales it;
// lanternSwing swings the lanterns; pressureK speeds the turbines. usage: node tests/_jm2-wings.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const JS = f => path.join(__dirname, '..', 'src/js', f);
let fails = 0; const ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails++; };
const ctx = { console, Math, Float32Array, Float64Array, Uint16Array, Uint32Array, Int32Array, Set, Map, Object, Array, performance: { now: () => 0 } }; vm.createContext(ctx);
vm.runInContext(['20k5uz-gl-mesh.js', '02f7-raziel-model.js', '02f9-jormungandr-model.js'].map(f => fs.readFileSync(JS(f), 'utf8')).join('\n') + '\nthis.J = JORM_GL;', ctx);
const J = ctx.J, TAU = Math.PI * 2, run = S => J.solve(300, 500, 220, S, { tile: 70, still: true });
const base = o => Object.assign(J.idle(7, 1.3), { beat: 1, wBeat: [1, 1, 1, 1, 1, 1, 1, 1], wStroke: 1 }, o);
const ph0 = [0, 0, 1, 1, 2, 2, 3, 3];
// independence: moving wing 0's clock moves wing 0 only
const a = run(base({ wPhase: ph0.slice() })), b = run(base({ wPhase: ph0.map((v, i) => i === 0 ? v + 2 : v) }));
const dTip = i => Math.hypot(a.wTip[i].x - b.wTip[i].x, a.wTip[i].y - b.wTip[i].y);
ok(dTip(0) > 5 && [1, 2, 3, 4, 5, 6, 7].every(i => dTip(i) < 0.01), `wPhase: wing 0's clock moves wing 0 (${dTip(0).toFixed(1)} px), the other seven stay (${Math.max(...[1, 2, 3, 4, 5, 6, 7].map(dTip)).toExponential(1)} px)`);
// the stroke over a cycle: asymmetric, depth by wStroke and wBeat
const sweep = (o, w, key = 'wTip') => { const ys = []; for (let i = 0; i < 48; i++) { const q = i / 48, P = ph0.slice(); P[w] = q * TAU; ys.push(run(base(Object.assign({ wPhase: P }, o)))[key][w].y); } return ys; };
const y1 = sweep({}, 0), rng = ys => Math.max(...ys) - Math.min(...ys), lowAt = y1.indexOf(Math.max(...y1)) / 48;   // (screen y grows downward: the lowest tip = max y)
const dn = ys => { const lo = ys.indexOf(Math.max(...ys)) / 48, hi = ys.indexOf(Math.min(...ys)) / 48; return ((lo - hi) % 1 + 1) % 1; }, yM = sweep({}, 0, 'wMid');
ok(dn(yM) > 0.36 && dn(yM) < 0.46, `stroke asymmetric: the elbow's downstroke takes ${dn(yM).toFixed(2)} of the cycle, the recovery ${(1 - dn(yM)).toFixed(2)} (symmetric would be 0.50; the tip ${dn(y1).toFixed(2)}, its bones lagging)`);
const y0 = sweep({ wStroke: 0 }, 0), yh = sweep({ wBeat: [0.5, 1, 1, 1, 1, 1, 1, 1] }, 0);
ok(rng(y0) < rng(y1) * 0.6 && rng(y0) > rng(y1) * 0.2, `wStroke 0 (JA's own stroke in wLift): phase-locked at reduced depth (${rng(y0).toFixed(1)} vs ${rng(y1).toFixed(1)} px)`);
ok(Math.abs(rng(yh) / rng(y1) - 0.5) < 0.15, `wBeat 0.5 halves the stroke (${(rng(yh) / rng(y1)).toFixed(2)})`);
// the pairs' depths: Celestial deep, Horizon small (stabilising)
const yH = sweep({}, 2); ok(rng(yH) < rng(y1) * 0.5, `Horizon strokes small (${rng(yH).toFixed(1)} px) beside Celestial (${rng(y1).toFixed(1)} px)`);
// time-stepped: lanternSwing and pressureK
const sim = (o, n) => { const S = base(Object.assign({ wPhase: ph0.slice() }, o)); let r; for (let i = 0; i < n; i++) { S.t = 1.3 + i / 30; r = J.solve(300, 500, 220, S, { tile: 70 }); } return r; };
const l0 = sim({}, 25), l1 = sim({ lanternSwing: { x: 1, y: 0 } }, 25), dl = Math.max(...l0.lant.map((p, i) => Math.hypot(p.x - l1.lant[i].x, p.y - l1.lant[i].y)));
ok(dl > 1, `lanternSwing swings the lanterns (${dl.toFixed(1)} px)`);
const p0 = sim({ pressureK: 0 }, 20), p1 = sim({ pressureK: 1 }, 20);
ok(Math.abs(p1.turb[0].ang) > Math.abs(p0.turb[0].ang) * 1.2, `pressureK speeds the turbines (${Math.abs(p0.turb[0].ang).toFixed(2)} -> ${Math.abs(p1.turb[0].ang).toFixed(2)} rad)`);
console.log(fails ? 'FAILED ' + fails : 'all ok'); process.exit(fails ? 1 : 0);
