// Lays the Ancient Forest's hundred challenge places on the baked ground: src/js/30t1-forest-trials-data.js.   node tools/forest/trials-make.js [--check] [--table]
//   Ten each of star, ward, dodge, roll, riddle, and fifty chests (docs/FOREST-TRIALS.md). Every place: walked to from the survey tent and back by the walk rule (no ledge, no jump, no device),
//   its ground free as far as its game reaches (no water, no drop, no ledge, no second walk over or under it), clear of camps, the great beasts' arenas, the devices, jump courses, traps, seams and finds.
//   The steps of a kind go from the first shore to the crown (STEPS). The same ground gives the same file; run it again after any change of the ground, the packs, the traps, the seams or the finds,
//   then node tests/_forest-trials.js.
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.resolve(__dirname, '../..'), J = path.join(ROOT, 'src/js/'), OUT = J + '30t1-forest-trials-data.js', rd = f => fs.readFileSync(J + f + '.js', 'utf8'), hyp = Math.hypot;
/* the district of each step, 1..10; the least and the wanted radius of its ground */
const STEPS = { star: [1, 2, 3, 4, 6, 7, 8, 9, 11, 12], ward: [1, 2, 3, 5, 6, 7, 8, 10, 11, 12], dodge: [1, 2, 4, 5, 6, 7, 9, 10, 11, 12], roll: [1, 3, 4, 5, 6, 8, 8, 9, 10, 12], riddle: [1, 2, 3, 4, 5, 7, 9, 10, 11, 12] };
const NEED = { star: [4.5, 5.5], ward: [5.5, 6.5], dodge: [5.5, 6.5], roll: [5, 6], riddle: [4.5, 5.5], chest: [2.4, 3.4] }, KINDS = ['ward', 'dodge', 'roll', 'star', 'riddle'];
const CHESTS = [5, 4, 4, 4, 5, 4, 4, 4, 4, 4, 4, 4];   /* fifty: how many a district (its passages' halves with it) */
function load() { const g2 = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } }), doc = { createElement: () => ({ width: 1, height: 1, getContext: k => (k === '2d' ? g2 : null), addEventListener() {} }) };
  const c = vm.createContext({ console, performance, document: doc, Path2D: function () {}, setTimeout, clearTimeout, saveLocalNow() {}, Store: { touch() {} }, DLV_MAX: 200, TOWER_TOP: 120 });
  let w = rd('30d-forest-world'); w = w.slice(0, w.indexOf("AF.save.reg('world'"));
  vm.runInContext('var clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,reduceMotion=false,st={lowFx:false,af:null,pantry:{},gems:{},wmats:{}},MON={},DunAI={mon:{}},DunArt={MP:{},EXT:{},NF:{}},BIOMES={},BIOME_ORDER=["halls"],DARK_COL={};' + ['30a2-forest-artkit', '30a-forest-data', '30a3-forest-packs', '30b-forest-core', '30c-forest-terrain'].map(rd).join('\n') + '\n' + w + '\n'
    + ['30d3-forest-farview', '30d5-forest-ground', '30e3-forest-way', '30f-forest-pop'].map(rd).join('\n') + '\n;this.AF=AF;this.W=AF_WAY;this.POP=AF_POP;this.PACKS=AF_PACKS;', c, { filename: 'trials-bundle.js' }); return c; }
const C = load(), { AF } = C, D = AF.D, T = AF.terrain.get(), { MW, MH, K, H, WK } = T, LAY = C.W.layout(), raw = T.raw;
/* ---- what stands already: [x, y, how far its rim must stay from a place's ground] ---- */
const fix = []; const put = (x, y, r, what) => fix.push([x, y, r, what]);
for (const c of raw.camps) put(c[3], c[4], c[5] + 5, 'camp'); for (const a of raw.arenas) put(a[2], a[3], a[4] + 1.5, 'arena');
for (const v of AF.devices()) for (const e of v.ends) put(e.x, e.y, 2.2, 'device'); for (const c of raw.courses) for (const s of c.slice(1)) put(s[0], s[1], 2.5, 'landing');
for (const t of AF.traps().concat(LAY.traps)) put(t.x, t.y, 2.6, 'trap'); for (const s of AF.sites().concat(LAY.seams)) put(s.x, s.y, 0.9, 'seam'); for (const q of LAY.finds.concat(LAY.mouths || [])) put(q.x, q.y, 0.8, 'find'); for (const q of raw.gather) put(q[1], q[2], 0.8, 'patch'); for (const g of raw.gates) put(g[3], g[4], 2, 'gate');
const packs = AF.sites().map(s => ({ x: s.hab.pack[0], y: s.hab.pack[1] })).concat(C.PACKS.PACKS.map(p => ({ x: p[4], y: p[5] })));
const cellOf = (x, y) => (Math.floor(y / 16)) * 4096 + Math.floor(x / 16), grid = new Map(); for (const f of fix) { const k = cellOf(f[0], f[1]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(f); }
/* ---- the roads' middles, on a grid of distances ---- */
const road = new Float32Array(MW * MH).fill(99); for (const id in raw.lines) { const q = raw.lines[id]; for (let i = 0; i + 3 < q.length; i += 2) { const x0 = q[i] / 10, y0 = q[i + 1] / 10, x1 = q[i + 2] / 10, y1 = q[i + 3] / 10, l = hyp(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(l * 2)); for (let s = 0; s <= n; s++) { const x = x0 + (x1 - x0) * s / n, y = y0 + (y1 - y0) * s / n; for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { const X = Math.floor(x) + a, Y = Math.floor(y) + b; if (X < 0 || Y < 0 || X >= MW || Y >= MH) continue; const d = hyp(X + 0.5 - x, Y + 0.5 - y), k = Y * MW + X; if (d < road[k]) road[k] = d; } } } }
/* ---- what is walked to from the survey tent, there and back (steps of a metre at most both ways) ---- */
const dist = new Int32Array(MW * MH).fill(-1); { const c = raw.camps[0], s = Math.floor(c[4]) * MW + Math.floor(c[3]); let Q = [s]; dist[s] = 0; while (Q.length) { const N = []; for (const i of Q) for (const d of [1, -1, MW, -MW]) { const j = i + d; if (j < 0 || j >= MW * MH || dist[j] >= 0 || !WK[K[j]] || Math.abs(H[j] - H[i]) > 4) continue; dist[j] = dist[i] + 1; N.push(j); } Q = N; } }
/* ---- how wide the free ground round x, y is: every tile that the round touches is ground, joined to the middle by steps, no more than two and a half metres of height in all, nothing fixed in it ---- */
const RMAX = 7.5, OFF = []; for (let b = -8; b <= 8; b++) for (let a = -8; a <= 8; a++) { const dx = Math.max(0, Math.abs(a) - 0.5), dy = Math.max(0, Math.abs(b) - 0.5); OFF.push([a, b, hyp(dx, dy)]); } OFF.sort((p, q) => p[2] - q[2]);
function wide(tx, ty) { const c = ty * MW + tx; if (dist[c] < 0) return null; const h0 = H[c]; let R = RMAX, lo = h0, hi = h0;
  for (const p of T.pats) { const dx = Math.max(p.x - tx - 1, 0, tx - p.x - p.w), dy = Math.max(p.y - ty - 1, 0, ty - p.y - p.h); R = Math.min(R, hyp(dx, dy)); }
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) for (const f of grid.get(cellOf(tx, ty) + j * 4096 + i) || []) R = Math.min(R, hyp(f[0] - tx - 0.5, f[1] - ty - 0.5) - f[2]);
  if (R < 2) return null; for (const [a, b, d] of OFF) { if (d >= R) break; const j = (ty + b) * MW + tx + a; if (ty + b < 0 || tx + a < 0 || tx + a >= MW || dist[j] < 0) { R = d; break; } const h = H[j]; if (Math.max(hi, h) - Math.min(lo, h) > 8) { R = d; break; } if ((dist[j + 1] >= 0 && Math.abs(H[j + 1] - h) > 4) || (dist[j + MW] >= 0 && Math.abs(H[j + MW] - h) > 4)) { R = d; break; } lo = Math.min(lo, h); hi = Math.max(hi, h); }
  return { r: R, rise: (hi - lo) / 4 }; }
const cand = Array.from({ length: 13 }, () => []); const dOf = (x, y) => T.secD[Math.floor(y / 16) * T.SW + Math.floor(x / 16)];
for (let y = 6; y < MH - 6; y++) for (let x = 6; x < MW - 6; x++) { const i = y * MW + x; if (dist[i] < 0) continue; const w = wide(x, y); if (!w || w.r < 2.4) continue; let pk = 0, pn = 99; for (const p of packs) { const d = hyp(p.x - x - 0.5, p.y - y - 0.5); if (d < pn) pn = d; } cand[dOf(x, y)].push({ x: x + 0.5, y: y + 0.5, r: w.r, rise: w.rise, road: road[i], pack: pn, walk: dist[i], k: K[i] }); }
/* ---- the choice: games first (the widest needs first), then the chests between them ---- */
const P = [], far = (q, gap) => P.reduce((m, p) => Math.min(m, hyp(p.x - q.x, p.y - q.y) - (gap ? 0 : p.r)), 1e9), log = [];
const jit = (x, y, n) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(n, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
for (let n = 1; n <= 10; n++) for (const kind of KINDS) { const d = STEPS[kind][n - 1], [lo, want] = NEED[kind]; let best = null, bs = -1e9;
  for (const q of cand[d]) { if (q.r < lo) continue; const f = far(q); if (f < q.r + 5) continue; const r = Math.min(q.r, want);
    const s = (r - want) * 3 - q.rise * 1.2 + Math.min(q.road, 4) * 0.55 + Math.min(f, 40) * 0.09 + Math.min(q.pack, 9) * 0.32 + jit(q.x, q.y, n * 7 + KINDS.indexOf(kind)) * 0.8 - (n === 1 ? q.walk * 0.03 : 0); if (s > bs) { bs = s; best = q; } }
  if (!best) { log.push(kind + n + ' finds no ground in district ' + d); continue; } P.push({ kind, n, x: best.x, y: best.y, r: Math.floor(Math.min(best.r, want) * 10 - 1e-6) / 10 || 0, q: best, d }); }
{ const L = []; for (let d = 1; d <= 12; d++) for (let i = 0; i < CHESTS[d - 1]; i++) { const [lo, want] = NEED.chest; let best = null, bs = -1e9; for (const q of cand[d]) { if (q.r < lo || q.r > 5.4 && q.road < 2) continue; let f = 1e9; for (const p of P) f = Math.min(f, hyp(p.x - q.x, p.y - q.y) - (p.kind === 'chest' ? 0 : p.r)); if (f < 9) continue; const r = Math.min(q.r, want);
        const s = (r - want) * 1.5 - q.rise * 0.8 + Math.min(q.road, 5) * 0.8 + Math.min(f, 34) * 0.11 + Math.min(q.pack, 6) * 0.2 + jit(q.x, q.y, 500 + i) * 1.2; if (s > bs) { bs = s; best = q; } } if (!best) { log.push('chest: no ground in ' + d); continue; } const o = { kind: 'chest', x: best.x, y: best.y, r: Math.floor(Math.min(best.r, want) * 10 - 1e-6) / 10 || 0, q: best, d }; P.push(o); L.push(o); }
  L.sort((a, b) => a.d - b.d || a.q.walk - b.q.walk); L.forEach((o, i) => { o.n = i + 1; }); }
const ord = ['star', 'ward', 'dodge', 'roll', 'riddle', 'chest']; P.sort((a, b) => ord.indexOf(a.kind) - ord.indexOf(b.kind) || a.n - b.n);
const rows = P.map(p => { const q = H[Math.floor(p.y) * MW + Math.floor(p.x)] / 4; return [p.kind, p.n, p.x, p.y, q, p.d, p.r]; });
const text = `/* ---------- Ancient Forest: the hundred challenge places. GENERATED by tools/forest/trials-make.js: do not edit ----------
   [kind, step, x, y (tiles; the relic's foot, the middle of its ground), height (m), district, radius of its free ground (tiles)]. 30t2 (AF_TRIALS.places) reads it. ---------- */
const AF_TRIAL_DATA = [\n${rows.map(r => '  ' + JSON.stringify(r)).join(',\n')},\n];\n`;
if (process.argv.includes('--table')) for (const p of P) console.log(p.kind.padEnd(7), String(p.n).padStart(2), 'd' + p.d, p.x, p.y, 'r', p.r, 'free', p.q.r.toFixed(1), 'rise', p.q.rise, 'road', p.q.road.toFixed(1), 'pack', p.q.pack.toFixed(1), 'walk', p.q.walk);
if (log.length) console.log(log.join('\n')); console.log(`${P.length} places; least gap between two: ${P.reduce((m, p, i) => Math.min(m, ...P.slice(0, i).map(q => hyp(p.x - q.x, p.y - q.y))), 1e9).toFixed(1)}`);
if (process.argv.includes('--check')) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text; console.log(same ? 'the file is what the tool makes' : 'DIFFERS'); process.exit(same ? 0 : 1); } else if (!log.length) fs.writeFileSync(OUT, text);
