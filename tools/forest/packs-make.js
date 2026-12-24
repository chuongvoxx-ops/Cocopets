// (vNEXT P2-crowd) lays the forest's further packs on the baked ground: src/js/30a3-forest-packs.js.   node tools/forest/packs-make.js [--check]
//   The survey's 144 territories stay where they are and grow; new ones stand along the districts' walks, and a small one about every 13 tiles along the 23 passages.
//   Kept clear: camps, arenas, jump courses, Traverse sockets, traps, seams, gate pads, other packs. The same survey and ground give the same file.
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../..'), OUT = path.join(ROOT, 'src/js/30a3-forest-packs.js');
const { world } = require(path.join(ROOT, 'tests/_forest-pop-lib')), E = world({ levels: [36], seed: 3 }), D = E.D, AF = E.L.AF, W = E.W, TR = E.L.AF_TERRAIN, hyp = Math.hypot;
const GROW = 1.45, WANT = 2.5, STEP = 13.2, SP = D.species.map(s => s.id), CQ = SP.indexOf('cinderquill');
/* no rules yet for Cinderquill: its territories are held by the kind of its seam's element, or the district's own commonest other kind */
const EL = { wind: 'saltstilt', earth: 'capback', thunder: 'reedvolt', light: 'veilwing', water: 'lockclaw' }, HIGH = { capback: 'veilwing', lockclaw: 'reedvolt' };
const stand = {}, spOf = h => (h.sp !== CQ ? h.sp : stand[h.ix]);
for (const z of D.districts) for (const h of z.habitats) if (h.sp === CQ) { let k = EL[D.elements[h.el]] || (z.id >= 9 ? 'reedvolt' : 'capback'); if (z.id >= 9 && HIGH[k]) k = HIGH[k]; stand[h.ix] = SP.indexOf(k); }
const sites = AF.sites(), old = sites.map(s => ({ x: s.hab.pack[0], y: s.hab.pack[1], n: s.hab.slots.length, d: s.d, sp: spOf(s.hab), ix: s.ix }));
const more = old.map(o => Math.max(1, Math.round(o.n * (GROW - 1))));
const keep = []; for (const z of D.districts) { if (z.camp) { const p = AF.pad(z.id, z.camp); keep.push([p.x, p.y, 15]); } const M = AF.pad(z.id, 'M'); keep.push([M.x, M.y, 13.5]); }
for (const s of sites) keep.push([s.x, s.y, 3.5]); for (const t of AF.traps()) keep.push([t.x, t.y, 5]); for (const d of AF.devices()) for (const e of d.ends) keep.push([e.x, e.y, 5]);
for (const c of TR.courses) for (const s of c.slice(1)) keep.push([s[0], s[1], 5.5]);
const packs = [], clear = (x, y, gap) => keep.every(k => hyp(k[0] - x, k[1] - y) > k[2]) && old.every(o => hyp(o.x - x, o.y - y) > gap) && packs.every(p => hyp(p.x - x, p.y - y) > gap);
/* room to stand: how many of 16 places round it, at 1.6 and 2.8 tiles, are level ground */
const room = (x, y, z) => { let n = 0; for (const r of [1.6, 2.8]) for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * Math.PI, h = W.h(x + Math.cos(a) * r, y + Math.sin(a) * r, 0); if (h != null && Math.abs(h - z) < 1.6 && W.canStand(x + Math.cos(a) * r, y + Math.sin(a) * r, 0, 0.4)) n++; } return n; };
/* the nearest place across the way (dx, dy: along it) with the most room */
const settle = (x, y, need, gap) => { let b = null, bs = -1; for (let r = 0; r <= 3; r += 0.5) for (let i = 0; i < (r ? 12 : 1); i++) { const a = i / 12 * 2 * Math.PI, px = +(x + Math.cos(a) * r).toFixed(2), py = +(y + Math.sin(a) * r).toFixed(2); if (!W.canStand(px, py, 0, 0.45) || !clear(px, py, gap)) continue; const s = room(px, py, W.h(px, py, 0)) - r * 0.8; if (s > bs) { bs = s; b = [px, py]; } } return b && bs >= need ? b : null; };
const line = pts => { const L = []; let c = 0; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], l = hyp(x1 - x0, y1 - y0); for (let s = 0; s < l; s += 0.5) L.push([x0 + (x1 - x0) * s / l, y0 + (y1 - y0) * s / l, c + s]); c += l; } return { L, len: c }; };
/* the passages first */
const miss = []; for (const p of D.passages) { const { L, len } = line(p.spine), n = Math.max(1, Math.round((len - 14) / STEP)); let made = 0; let last = -99;
  for (const q of L) { if (q[2] < 7 || q[2] > len - 7 || q[2] - last < STEP - 0.4) continue; const s = settle(q[0], q[1], 5, 8.5); if (!s) continue; const near = q[2] < len / 2 ? p.a : p.b, mix = D.districts[near - 1].habitats.map(spOf), sp = mix[(p.ix * 5 + made * 7) % mix.length], prev = packs.length && packs[packs.length - 1].p === p.ix ? packs[packs.length - 1].sp : -1;
    const sp2 = sp !== prev ? sp : mix.find(v => v !== prev) != null ? mix.find(v => v !== prev) : sp; packs.push({ d: near, p: p.ix, sp: sp2, x: s[0], y: s[1], z: W.h(s[0], s[1], 0), n: [4, 3, 5][made % 3], at: q[2] }); last = q[2]; made++; } if (made < n) miss.push(p.id + ' ' + made + '/' + n); }
/* the passages' set pieces (30e3 AF_WAY: rows of traps, an old mine, an orchard) need their ground: these packs, by their number along their passage as laid above, stand elsewhere on it or, where it has
   no other room, not at all; as many bodies as go with them join the packs nearest on the same passage (tests/fixtures/way-moves.json is where the list comes from) */
const MOVE = { 'AFP01-3': 0, 'AFP03-3': 0, 'AFP03-8': 0, 'AFP04-3': 0, 'AFP07-2': 0, 'AFP11-3': 0, 'AFP13-10': 0, 'AFP14-4': [496.07, 260.07], 'AFP14-12': [437.43, 275.81], 'AFP15-9': [568.1, 197.72], 'AFP15-13': 0, 'AFP17-5': [322.91, 268.26], 'AFP17-9': 0, 'AFP22-3': [315.35, 133.55], 'AFP23-3': 0 };
{ const no = {}, gone = []; for (const p of packs) { const w = D.passages[p.p].id; no[w] = (no[w] || 0) + 1; const m = MOVE[w + '-' + no[w]]; if (m) { p.x = m[0]; p.y = m[1]; p.z = W.h(m[0], m[1], 0); if (!W.canStand(p.x, p.y, 0, 0.45)) throw new Error('no ground for ' + w + '-' + no[w]); } else if (m === 0) gone.push(p); }
  for (const p of packs) { let c = 0, b = 1e9; for (const q of line(D.passages[p.p].spine).L) { const d = hyp(q[0] - p.x, q[1] - p.y); if (d < b) { b = d; c = q[2]; } } p.at = c; } packs.sort((a, b) => a.p - b.p || a.at - b.at);
  for (const p of gone) packs.splice(packs.indexOf(p), 1); for (const p of gone) for (let k = 0; k < p.n; k++) { const L = packs.filter(q => q.p === p.p).sort((a, b) => a.n - b.n || hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y)); L[0].n++; } }
/* then the districts, until each has two and a half times what it had */
for (const z of D.districts) { const had = z.pop, want = Math.round(had * WANT); let now = 0; old.forEach((o, i) => { if (o.d === z.id) now += o.n + more[i]; }); const mix = z.habitats.map(spOf); let k = 0;
  const cand = []; for (const l of z.links) if (l.k === 'p') { const a = z.pads[l.ab[0]], b = z.pads[l.ab[1]]; for (const q of line([a, b]).L) cand.push([q[0], q[1]]); }
  for (let y = 0; y < D.MH; y += 2) for (let x = 0; x < D.MW; x += 2) { if (!W.canStand(x + 0.5, y + 0.5, 0, 0.45)) continue; const w = W.where(x + 0.5, y + 0.5); if (w && w.d === z.id && w.passage == null) cand.push([x + 0.5, y + 0.5]); }
  for (const [gap, need] of [[12, 9], [10.5, 8], [9, 6], [8, 5], [7.2, 4]]) for (const c of cand) { if (now >= want) break; const s = settle(c[0], c[1], need, gap); if (!s) continue; const n = Math.max(4, Math.min(9, want - now)); let sp = mix[(k * 7 + 3) % mix.length]; packs.push({ d: z.id, p: -1, sp, x: s[0], y: s[1], z: W.h(s[0], s[1], 0), n }); now += n; k++; } z._now = now; }
let nx = 0; const seq = {}; const rows = packs.map(p => { const k = p.p >= 0 ? 'P' + p.p : 'D' + p.d; seq[k] = (seq[k] || 0) + 1; let par = -1, bd = 1e9; if (p.p < 0) for (const o of old) if (o.d === p.d) { const q = hyp(o.x - p.x, o.y - p.y); if (q < bd) { bd = q; par = o.ix; } } nx += p.n; return [p.d, p.p, par, p.sp, p.x, p.y, +p.z.toFixed(2), p.n]; });
const text = `/* ---------- Ancient Forest: the further packs (vNEXT P2-crowd). GENERATED by tools/forest/packs-make.js: do not edit ----------
   MORE     how many bodies each of the survey's 144 territories has beyond the survey's own;   STAND   territory -> the kind that lives there until Cinderquill has its rules;
   PACKS    [district, passage index or -1, the survey territory whose comings and goings it shares or -1, species, x, y (tiles), height (m), bodies]. 30f puts them behind the survey's own. ---------- */
const AF_PACKS = {
  MORE: ${JSON.stringify(more)},
  STAND: ${JSON.stringify(stand)},
  PACKS: [
${rows.map(r => '    ' + JSON.stringify(r)).join(',\n')}
  ],
};
`;
console.log('district  was  now(own ground)  packs'); for (const z of D.districts) console.log(String(z.id).padStart(5), z.name.padEnd(16), z.pop, z._now, (z._now / z.pop).toFixed(2) + 'x', 12 + packs.filter(p => p.p < 0 && p.d === z.id).length, 'packs; in play before:', [1, 4, 5].includes(z.id) ? z.pop : 0);
const pp = packs.filter(p => p.p >= 0), gaps = []; for (const p of D.passages) { const a = pp.filter(q => q.p === p.ix).map(q => q.at); for (let i = 1; i < a.length; i++) gaps.push(a[i] - a[i - 1]); }
console.log('passages:', pp.length, 'packs,', pp.reduce((s, p) => s + p.n, 0), 'bodies; apart min/median/max', Math.min(...gaps), gaps.sort((a, b) => a - b)[gaps.length >> 1], Math.max(...gaps), '| short of their number:', miss.join(', ') || 'none');
console.log('all bodies:', 880 + more.reduce((a, b) => a + b, 0) + nx, 'territories:', 144 + packs.length, 'bytes', text.length);
if (process.argv.includes('--check')) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text; console.log(same ? 'unchanged' : 'DIFFERS'); process.exit(same ? 0 : 1); } fs.writeFileSync(OUT, text);
