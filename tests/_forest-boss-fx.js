// (boss2) Ancient Forest: the effect records a boss file brings itself (spec.fx, 30g9), run through every move in node on a recording canvas:
// nothing throws, no place or size is NaN, nothing is left in hand after the cast. usage: node tests/_forest-boss-fx.js [boss ..]
const { load, field } = require('./_forest-boss-lib'); let fails = 0, n = 0; const ok = (c, s) => { n++; if (!c) { fails++; console.log('FAIL ' + s); } else if (process.env.V) console.log('ok   ' + s); };
let bad = 0, calls = 0, where = ''; const seen = new Set();
const ctx = () => { const grad = { addColorStop() {} }, m = { globalAlpha: 1 }; return new Proxy(m, { get(o, k) { if (k in o) return o[k]; if (k === 'canvas') return { width: 390, height: 844 }; if (/^create/.test(String(k))) return () => grad; if (k === 'measureText') return () => ({ width: 10 }); return (...a) => { calls++; if (a.some(v => typeof v === 'number' && !Number.isFinite(v))) { bad++; seen.add(where + ':' + String(k)); } if ((k === 'arc' && a[2] < 0) || (k === 'ellipse' && (a[2] < 0 || a[3] < 0))) { bad++; seen.add(where + ':' + String(k) + ' < 0'); } }; }, set(o, k, v) { if (typeof v === 'number' && !Number.isFinite(v)) { bad++; seen.add(where + ':' + String(k)); } o[k] = v; return true; } }); };
const document = { createElement: () => ({ width: 0, height: 0, getContext: ctx }) };
for (const low of [false, true]) {
  const L = load(false, { document, st: { lowFx: low }, reduceMotion: low, Float32Array, Float64Array, Uint8Array }), B = L.AF_BOSS; const vm = require('vm'), fs = require('fs'), path = require('path');
  /* (the bundle keeps its names to itself: the effects are evaluated again beside the registry it gives back) */
  const FX = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/js/30g9-forest-fx.js'), 'utf8') + '\n;AF_FX', { console, document, AF_BOSS: B, AF: L.AF, st: { lowFx: low }, reduceMotion: low });
  const ids = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(B.DEFS).filter(id => B.DEFS[id].fx);
  for (const id of ids) for (let ix = 0; ix < 6; ix++) { const spec = B.of(id), mv = spec.moves[ix], g = { t: 0 }, X = { g, me: { x: 0, y: 0 }, mons: [], zones: [], sx: x => 195 + x * 33, sy: y => 400 + y * 33, Tz: () => 33, W: () => 390, H: () => 844, shake() {} }, I = FX.make(X); FX.cur = I; const F = field(L, id, { d: Math.min(mv.range[1] - 0.5, Math.max(mv.range[0] + 0.5, 7)), late: true }), body = { spec, m: F.b, R: F.R };
    where = `${id} ${ix + 1}`; bad = 0; calls = 0; seen.clear(); let err = '', parts = 0; const fx0 = F.env.fx; F.env.fx = (k, c, s) => { fx0(k, c, s); FX.boss(body, k, c, s); }; const c2 = ctx();
    try { const c = F.R.cast(ix, F.tgt); F.run(c.M.w + c.M.a + c.M.r, 1 / 60, () => { g.t = F.t; I.update(); I.ground(c2); const out = []; I.ents(out); for (const o of out) o[1].draw(c2); parts = Math.max(parts, I.stats.shown || 0); }); } catch (e) { err = e.stack.split('\n').slice(0, 3).join(' '); }
    ok(!err && bad === 0 && calls > 50, `${where} ${spec.data.moves[ix].name}${low ? ' (fewer effects)' : ''}: ${calls} drawing calls, up to ${parts} pieces in the air${bad ? `, ${bad} bad: ${Array.from(seen).slice(0, 4).join(', ')}` : ''} ${err}`); ok(I._dbg.LIVE.size === 0, `${where}: nothing of the cast is still being drawn after it`); I.clear(); }
}
console.log(`${n - fails}/${n} checks passed`); process.exit(fails ? 1 : 0);
