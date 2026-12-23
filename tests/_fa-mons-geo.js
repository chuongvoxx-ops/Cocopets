// (FA-mons) Node: every species in every action and form builds without a hole: finite vertices, triangle counts, feet at the ground, build time, size of a picture.
// usage: node tests/_fa-mons-geo.js
const fs = require('fs'), path = require('path'), rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const { G, A } = new Function('console', rd('src/js/30a2-forest-artkit.js') + '\n' + rd('src/js/30f3-forest-species-gl.js') + '\nreturn { G: AF_SPECIES_GL, A: AF_ART };')(console);
const STEPS = new Function(rd('tests/_fa-mons-sheet.js').split('SHEET =')[0] + 'return FM_STEPS;')();
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
for (const id in G.DEF) for (const form of id === 'brinebuck' ? ['', 'calf'] : id === 'lockclaw' ? ['', 'l'] : ['']) { let tmax = 0, tmin = 1e9, ms = 0, n = 0, W = 0, H = 0, low = 1e9, floats = [];
  G.solve(id, form, { act: 'idle', u: 0 }, 0.44, 0);
  for (const [act, u] of STEPS[id]) { const t0 = performance.now(); let F; try { F = G.solve(id, form, { act, u }, 0.44, 0.5); } catch (e) { ok(0, id + ' ' + act + ' ' + e.message + (e.stack || '').split('\n')[1]); continue; } ms += performance.now() - t0; n++;
    const t = F.items.reduce((a, i) => a + i.g.tris, 0); tmax = Math.max(tmax, t); tmin = Math.min(tmin, t); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9;
    for (const it of F.items) { const f = new Float32Array(it.g.v), m = it.m; ok(m.every(isFinite), id + ' ' + act + ' matrix'); for (let i = 0; i < it.g.n; i++) { const a = f[i * 10], b = f[i * 10 + 1], c = f[i * 10 + 2], x = m[0] * a + m[4] * b + m[8] * c + m[12], y = m[1] * a + m[5] * b + m[9] * c + m[13], z = m[2] * a + m[6] * b + m[10] * c + m[14], Y = y * .7193 - z * .6947; if (x < x0) x0 = x; if (x > x1) x1 = x; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; if (z < z0) z0 = z; } }
    W = Math.max(W, x1 - x0); H = Math.max(H, y1 - y0); low = Math.min(low, z0); if (z0 < -0.06 || z0 > 0.16) floats.push(act + ' ' + u + ':' + z0.toFixed(2)); }
  console.log((id + (form && '/' + form)).padEnd(17), 'tris', tmin + '..' + tmax, 'build ms', (ms / n).toFixed(1), 'widest', W.toFixed(2) + ' x ' + H.toFixed(2), 'tiles', floats.length ? 'off the ground: ' + floats.join(' ') : ''); }
for (const q of [0.72, 0.5]) console.log('detail', q, Object.keys(G.DEF).map(id => id + ' ' + G.solve(id, '', { act: 'idle', u: 0 }, 0.44, 0, { q }).items.reduce((a, i) => a + i.g.tris, 0)).join(', '));
console.log(bad ? bad + ' FAILED' : 'all built');
