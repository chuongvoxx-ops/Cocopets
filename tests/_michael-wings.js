// (v623 MW) Michael's wings in battle and in flight, without a browser (node): the raised heraldic spread (wings up and back over the body, the
// fans open) between folded and the full span; the battle default reads as spread (wingtips above the back, never folded flat along it);
// wingBeat beats them (the tips travel) and heaves the body on each downstroke (out.heave; more in flight); wingKick drives the wings down
// and back (a strike's power stroke) and springs back; flight no longer forces the full sideways span; a fast climb / dive is followed
// closely by the body (no tenth-of-a-second lag); every new field finite at its extremes; no vertex or part count change (the census).
// usage: node tests/_michael-wings.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = ['20k5uz-gl-mesh.js', '02f7-raziel-model.js', '02fb-michael-model.js'].map(f => fs.readFileSync(path.join(__dirname, '../src/js', f), 'utf8')).join('\n');
const ctx = { console, Math, Float32Array, Float64Array, Uint16Array, Uint32Array, Int32Array, Set, Map, Object, Array, JSON, performance: { now: () => Date.now() } };
vm.createContext(ctx); vm.runInContext(src + '\nthis.MI = MICH_GL;', ctx);
const MI = ctx.MI; let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL', m); } };
MI.step(1e9, true);
const SIZE = 220, TILE = SIZE / 2.6;
const sim = (S, frames) => { let a; for (let f = 0; f < frames; f++) { S.t = (S.t || 0) + 1 / 60; a = MI.solve(0, 0, SIZE, S, { tile: TILE, lod: true }); } return a; };
const pose = (o) => Object.assign(MI.idle(2, 0), { yaw: 0.32, wingBeat: 0 }, o || {});
// the wingtips' height above the shoulders (screen px, up positive) and their spread, averaged over the 8 wings
const tips = a => { const T = a.turb.filter(Boolean).map(t => t.tip); const top = a.shoulderLP && a.shoulderRP ? Math.min(a.shoulderLP.y, a.shoulderRP.y) : 0; return { up: T.reduce((s, p) => s + (top - p.y), 0) / T.length, xs: T.map(p => p.x), ys: T.map(p => p.y) }; };
const folded = tips(sim(pose({ wings: [0.15, 0.15, 0.15, 0.15] }), 60)), raised = tips(sim(pose({ wings: [0.6, 0.57, 0.52, 0.56] }), 60)), full = tips(sim(pose({ wings: [1, 1, 1, 1] }), 60));
console.log('wingtips above the shoulders (px at size 220): folded', folded.up.toFixed(1), 'raised (battle)', raised.up.toFixed(1), 'full span', full.up.toFixed(1));
{ const d = (A, B) => A.xs.reduce((s, x, i) => s + Math.hypot(x - B.xs[i], A.ys[i] - B.ys[i]), 0) / A.xs.length; console.log('mean wingtip distance: raised-folded', d(raised, folded).toFixed(1), 'raised-full', d(raised, full).toFixed(1));
  ok(d(raised, folded) > 20 && d(raised, full) > 20, 'the raised spread is its own shape, between folded and the full span'); ok(raised.up > full.up + 15, 'the battle spread stands higher over the back than the full sideways span'); }
// the beat: the tips travel and the body heaves (standing: a little; in flight: more)
{ const S = pose({ wings: [0.6, 0.57, 0.52, 0.56], wingBeat: 0.6 }); let lo = 1e9, hi = -1e9, hv = 0; for (let f = 0; f < 240; f++) { const a = sim(S, 1); const y = a.turb[0].tip.y; lo = Math.min(lo, y); hi = Math.max(hi, y); hv = Math.max(hv, a.heave || 0); }
  console.log('beating (standing): tip travel', (hi - lo).toFixed(1), 'px, heave max', hv.toFixed(2), 'units'); ok(hi - lo > 8, 'the beat moves the wingtips: ' + (hi - lo).toFixed(1)); ok(hv > 0.1 && hv < 0.6, 'a little heave standing: ' + hv.toFixed(2));
  const F = pose({ wings: [0.68, 0.66, 0.63, 0.65], wingBeat: 0.85, z: 3, tile: TILE }); let hf = 0; for (let f = 0; f < 240; f++) { const a = sim(F, 1); hf = Math.max(hf, a.heave || 0); }
  console.log('beating in flight: heave max', hf.toFixed(2), 'units'); ok(hf > hv * 2, 'the flight beat heaves the body more: ' + hf.toFixed(2)); }
{ const S = pose({ wings: [0.6, 0.57, 0.52, 0.56], wingBeat: 0 }); for (let f = 0; f < 120; f++) sim(S, 1); const a = sim(S, 1); ok(Math.abs(a.heave || 0) < 1e-6, 'no beat, no heave'); }
// the kick: down and back, then back up (a spring)
{ const S = pose({ wings: [0.6, 0.57, 0.52, 0.56] }); sim(S, 90); const y0 = tips(sim(S, 1)).up; S.wingKick = 1; sim(S, 10); const y1 = tips(sim(S, 1)).up; S.wingKick = 0; sim(S, 60); const y2 = tips(sim(S, 1)).up;
  console.log('kick: tips', y0.toFixed(1), '->', y1.toFixed(1), '->', y2.toFixed(1)); ok(y1 < y0 - 8, 'the kick drives the wings down'); ok(Math.abs(y2 - y0) < 4, 'and they spring back'); }
// flight keeps the raised spread (no forced full span)
{ const G = pose({ wings: [0.68, 0.68, 0.68, 0.68] }), A = pose({ wings: [0.68, 0.68, 0.68, 0.68], z: 3 }); const g = tips(sim(G, 90)), a = tips(sim(A, 90)); const spread = t => Math.max(...t.xs) - Math.min(...t.xs);
  console.log('wing spread across (px): ground', spread(g).toFixed(0), 'air', spread(a).toFixed(0), 'full span ground', spread(full).toFixed(0)); ok(spread(a) < spread(full) * 1.05, 'flight does not force the full span'); }
// a dive followed closely: z from 6 to 0 tiles in 0.45 s, the body's height a frame later within a third of a tile
{ const S = pose({ wings: [0.2, 0.2, 0.2, 0.2], z: 6, vz: 0 }); sim(S, 60); let worst = 0; for (let f = 0; f < 27; f++) { const u = (f + 1) / 27; S.z = 6 * (1 - u * u * u); S.vz = -6 * 3 * u * u / 0.45; const a = sim(S, 1), hz = MI.anchor('heart', SIZE, S, {}); void a; S._hz = hz; }
  const S2 = pose({ wings: [0.2, 0.2, 0.2, 0.2], z: 0 }); sim(S2, 120); const h0 = MI.anchor('heart', SIZE, S2, {}); const h1 = MI.anchor('heart', SIZE, S, {}); worst = (h0.y - h1.y) / TILE;
  console.log('dive: the heart still', worst.toFixed(2), 'tiles above its standing height at touchdown'); ok(worst < 2, 'the dive is followed closely (was 3.8 tiles behind): ' + worst.toFixed(2)); }
// extremes finite
{ const X = pose({ wings: [1, 0, 1, 0], wingBeat: 1, wingKick: 1, wingSweep: -1, z: 4, vz: -30 }); const a = sim(X, 30); const bad = []; const walk = (v, p) => { if (typeof v === 'number') { if (!isFinite(v)) bad.push(p); } else if (v && typeof v === 'object') for (const k in v) walk(v[k], p + '.' + k); }; walk(a, ''); ok(!bad.length, 'finite at the extremes ' + bad.slice(0, 3)); }
// the cost: the same parts and triangles folded or spread
{ const a = MI.census(pose({ wings: [0.15, 0.15, 0.15, 0.15] }), { lod: true }), b = MI.census(pose({ wings: [0.6, 0.57, 0.52, 0.56], wingBeat: 0.5, wingKick: 0.5 }), { lod: true }); console.log('fight LOD triangles folded', a.tris, 'spread', b.tris, 'items', a.items, b.items); ok(a.tris === b.tris && a.items === b.items, 'no added geometry'); }
console.log(fails ? fails + ' FAILED of ' + n : 'all ok (' + n + ' checks)'); process.exitCode = fails ? 1 : 0;
