// v651: the load governor GQ.ease() (09c EASE) against simulated phones, in node: falls within ten frames, never on one long frame, comes back slowly without pumping, works in fixed modes, knows a phone held at 30.
// And the proposal of an even 30 for a stacked moment (window.__PACE_BURST, off by default), with numbers.   usage: node tests/_v651-ease.js
const fs = require('fs'), path = require('path'), vm = require('vm'), src = fs.readFileSync(path.resolve(__dirname, '../src/js/09c-perf-quality.js'), 'utf8');
let t = 0, fails = 0; const ctx = { window: {}, st: { gq: 'balanced' }, performance: { now: () => t }, Math, console, self: {}, arc: { open: true, mode: 'dungeon' } }; vm.createContext(ctx); vm.runInContext(src + '\nthis.GQ = GQ; this.EASE = EASE;', ctx);
const G = ctx.GQ, E = ctx.EASE, ok = (c, m) => { if (!c) fails++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const feed = (iv, js, n) => { const L = []; for (let i = 0; i < n; i++) { const x = typeof iv === 'function' ? iv(i) : iv; t += x; G.tick(x, js, true); L.push(G.ease()); } return L; };
G.reset(); ok(feed(16.7, 6, 600).every(v => v === 1), '60 fps: 1 throughout');
G.reset(); feed(16.7, 6, 60); let L = feed(i => i === 0 ? 220 : 16.7, 6, 60); ok(L.every(v => v === 1), 'one frame of 220 ms: nothing');
G.reset(); L = feed(i => i % 30 < 2 ? 50 : 16.7, 6, 600); ok(L.every(v => v === 1), 'two long frames every half second: nothing');
G.reset(); feed(16.7, 6, 60); L = feed(100, 60, 40); let i5 = L.findIndex(v => v <= 0.5); ok(i5 >= 0 && i5 <= 10, `10 fps: at 0.5 after ${i5 + 1} frames`);
G.reset(); feed(16.7, 6, 60); L = feed(i => 25 + (i % 3) * 8, 20, 40); ok(L[L.length - 1] < 0.75, `uneven 25 to 41 ms: ${L[L.length - 1]}`);
G.reset(); feed(100, 60, 20); L = feed(16.7, 6, 400); const st = L.findIndex(v => v > 0.5), en = L.findIndex(v => v >= 1); ok(st > 40 && en - st > 50, `quick again: begins to come back after ${(st / 60).toFixed(1)} s, whole after ${(en / 60).toFixed(1)} s`); let mx = 0; for (let i = 1; i < L.length; i++) mx = Math.max(mx, L[i] - L[i - 1]); ok(mx <= 0.051, `never more than ${mx.toFixed(2)} at once`);
/* a phone whose frame costs a + b x (0.35 + 0.65 ease^2): quick at 0.5, too slow at 1, for a long pile */
const sim = (secs, cost, o) => { o = o || {}; const N = [], V = []; let q = t; while (t < q + secs * 1000) { const e = G.ease(), c = cost(e, (t - q) / 1000); let iv = Math.max(1, Math.ceil(c / 16.7 - 0.02)) * 16.7; if (o.free) iv = c; if (G.pace(t + 16.7, t)) iv = Math.max(iv, 33.4); t += iv; G.tick(iv, o.js || c * 0.6, true); N.push(iv); V.push(e); } return { N, V }; };
const turns = V => { let n = 0, d = 0; for (let i = 1; i < V.length; i++) { const s = Math.sign(V[i] - V[i - 1]); if (s && s !== d) { if (d) n++; d = s; } } return n; };
G.reset(); feed(16.7, 6, 60); let r = sim(20, e => 26 * (0.35 + 0.65 * e * e)); ok(turns(r.V) <= 8, `a pile of 20 s that only fits at a lower ease: turns ${turns(r.V)} times`);
for (const m of ['high', 'balanced', 'perf', 'auto']) { ctx.st.gq = m; G.reset(); feed(60, 40, 14); ok(G.ease() === 0.5, `works in ${m}`); }
ctx.st.gq = 'balanced'; G.reset(); L = feed(i => 33.3 + (i % 2) * 0.4, 7, 700); ok(L[60] < 1 && L[699] === 1, `held at an even 30 by the phone itself (little script time): 1 again after ${(L.findIndex((v, i) => i > 60 && v === 1) / 30).toFixed(1)} s`);
G.reset(); L = feed(33.4, 20, 700); ok(L[699] < 1, 'an even 33 ms with much script time is a slow game: stays eased');
G.reset(); feed(100, 60, 20); L = feed(500, 60, 3); feed(16.7, 5, 5); ok(G.ease() <= 0.55, 'a pause changes nothing'); G.reset(); ok(G.ease() === 1, 'reset'); ctx.window.__EASE = 0.6; ok(G.ease() === 0.6, 'fixed by __EASE'); ctx.window.__EASE = 0; feed(100, 60, 20); ok(G.ease() === 1, '__EASE = 0: off'); delete ctx.window.__EASE; ctx.window.__SP_OFF = 1; ok(G.ease() === 1, '__SP_OFF: 1'); delete ctx.window.__SP_OFF;
/* the proposal: a pile of 6 s whose frames, even eased, jump between 15 and 60 ms */
let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, pile = (lo, hi) => (e, s) => s < 1 || s > 7 ? 11 : (lo + (hi - lo) * rnd() * rnd()) * (0.5 + 0.5 * e);
const stat = r => { const a = r.N.slice().sort((x, y) => x - y), md = a[a.length >> 1]; let j = 0; for (let i = 1; i < r.N.length; i++) j += Math.abs(r.N[i] - r.N[i - 1]); return `${(1000 * r.N.length / r.N.reduce((s, x) => s + x, 0)).toFixed(0)} fps mean, ${(j / r.N.length).toFixed(1)} ms from one frame to the next, ${r.N.filter(x => x > 40).length} frames over 40 ms`; };
for (const [n, lo, hi] of [['light', 14, 50], ['middle', 22, 70], ['heavy', 40, 110]]) for (const on of [0, 1]) { ctx.window.__PACE_BURST = on; sd = 7; G.reset(); feed(16.7, 6, 60); const r = sim(8, pile(lo, hi)); console.log(`     ${n} pile, even 30 ${on ? 'on ' : 'off'}: ${stat(r)}${on ? `, held ${E.state().bursts} times` : ''}`); }
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
