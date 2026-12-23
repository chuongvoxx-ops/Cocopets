// (AF-world) Ancient Forest: the baked ground (tools/forest-bake.py -> src/js/30c-forest-terrain.js, AF_TERRAIN) and the walk rule
// (src/js/30d-forest-world.js) on it. Node only:   node tests/_forest-terrain.js
//   1. the bake is byte-stable: run twice, the same text, and the same as the committed file (and --check agrees);
//   2. the file decodes to the map it says (counts, sizes) and stays small;
//   3. every anchor of AF_DATA stands on walkable ground at its surveyed height: the 192 pads, every passage's spine points, the
//      130 landings (a few wait for their shaped shelf: listed, on walkable ground), the 72 sockets, 144 seams, 72 traps, the 880
//      home slots, the 72 gather patches, 46 gates, 3 camps and the fixed footholds;
//   4. no walked step is over the rule: neighbours differ by at most STEP, or by a ledge of more than WALL (shelf perches apart);
//   5. every district's walk graph is connected over walkable tiles: each walk link is flooded pad to pad inside its own corridor
//      by the step rule (which reads the same both ways), and the region is one piece from the survey tent;
//   6. all 23 passages, and every walk link, are WALKED both ways by the engine's own mover (the world module's move(), the
//      pet's collider at the pet's speed, 60 steps a second along the centre-line): arrival, time, and no step blocked;
//   7. floors: the overlap patch is entered at its ends only, the ground under it is walked under it, sight and hits do not pass.
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process'), os = require('os');
const ROOT = path.resolve(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8');
let n = 0, bad = 0; const ok = (c, msg) => { n++; if (!c) { bad++; console.log('FAIL', msg); } return !!c; };
/* 1. byte stability */
const committed = rd('30c-forest-terrain.js');
{ const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'afbake-')), a = path.join(tmp, 'a.js'), b = path.join(tmp, 'b.js');
  const run = out => cp.execFileSync('python3', [path.join(ROOT, 'tools/forest-bake.py'), '--out', out], { encoding: 'utf8' });
  const log = run(a); run(b);
  ok(fs.readFileSync(a, 'utf8') === fs.readFileSync(b, 'utf8'), 'two bakes are byte for byte the same');
  ok(fs.readFileSync(a, 'utf8') === committed, 'the committed 30c-forest-terrain.js is what the bake writes');
  let chk = 1; try { cp.execFileSync('python3', [path.join(ROOT, 'tools/forest-bake.py'), '--check'], { encoding: 'utf8' }); chk = 0; } catch (e) { chk = e.status; }
  ok(chk === 0, 'forest-bake --check says up to date');
  console.log('  ' + log.trim().split('\n').filter(l => /^forest-bake:/.test(l)).join('\n  '));
  fs.rmSync(tmp, { recursive: true, force: true }); }
/* the game's own decoder and walk rule, in node */
const ctx = { console, performance, Math, BIOMES: {}, BIOME_ORDER: ['halls'], DARK_COL: {}, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), lerp: (a, b, t) => a + (b - a) * t };
const { AF, AF_TERRAIN: Q } = vm.runInNewContext(rd('30a-forest-data.js') + rd('30b-forest-core.js') + committed + rd('30d-forest-world.js') + ';({ AF, AF_TERRAIN })', ctx);
const T = AF.terrain.get(), { MW, MH, K, H, NOH, WK, pats } = T, STEP = T.STEP, WALL = T.WALL, QM = T.Q, D = AF.D;
/* 2. the file */
const kb = Buffer.byteLength(committed) / 1024;
ok(MW === D.MW && MH === D.MH && Q.data === D.coordSha, 'the terrain is the survey\'s map (size and coordinate fingerprint)');
ok(kb < 200, `the file stays small: ${kb.toFixed(1)} KB`);
{ const c = new Array(9).fill(0); for (let i = 0; i < T.N; i++) c[K[i]]++; const walk = c[1] + c[2] + c[3] + c[4] + c[5] + c[6];
  ok(walk === Q.walk && walk > 60000, `decoded: ${walk} walkable tiles (pads ${c[1]}, junctions ${c[2]}, arenas ${c[3]}, paths ${c[4]}, passages ${c[5]}, shelves ${c[6]}), water ${c[7]}, open air ${c[8]}, ${pats.length} overlap patch(es); ${(T.bytes / 1048576).toFixed(2)} MB of typed arrays`);
  console.log(`  file ${kb.toFixed(1)} KB (tiles ${(Q.tiles.length / 1024).toFixed(1)}, heights ${(Q.h.length / 1024).toFixed(1)}); decoded ${walk} walkable of ${T.N} tiles, ${(T.bytes / 1048576).toFixed(2)} MB`); }
/* a world to ask: the bare composer with a stand-in for the engine's stage API */
const me = { x: 306.5, y: 674.5, r: 0.35, z: 0 }, zones = [];
const X = { me, g: { t: 0, zoom: 1 }, F: { forest: {} }, M: { start: { x: 306.5, y: 674.5 } }, zones, cam: { x: 306.5, y: 674.5 }, TS: () => 47, W: () => 390, H: () => 844, SK: () => 1, sx: x => x, sy: y => y, part() {}, shake() {}, sfx: {}, warmView() {} };
const FR = AF.game.create(X), W = FR.made.world;
/* 3. anchors */
const hq = (x, y, z) => { const s = W.surfaces(x, y); if (!s.length) return null; s.sort((a, b) => Math.abs(a.z - z) - Math.abs(b.z - z)); return s[0].z; };
const at = (name, x, y, z, tol, list) => { const h = hq(x, y, z); if (h == null) return ok(false, `${name} at ${x},${y} is not on walkable ground`); if (Math.abs(h - z) > tol + 1e-9) { if (list) { list.push(`${name}(${(h - z).toFixed(2)})`); return true; } return ok(false, `${name} stands at ${h} m, the survey says ${z}`); } n++; return true; };
const N = AF.graph().nodes; for (const p of N) at(`pad ${p.key}`, p.x, p.y, p.z, 0.25);
for (const e of D.passages) for (const q of e.spine) at(`spine point of ${e.id}`, q[0], q[1], q[2], 0.25);
const waiting = [], loose = [];
for (const c of AF.courses()) for (const q of c.land) at(`landing of ${c.id}`, q[0], q[1], q[2], 0.25, waiting);
for (const d of AF.devices()) for (const e of d.ends) at(`socket of ${d.id}`, e.x, e.y, e.z, 0.5, loose);
for (const s of AF.sites()) at(`seam ${s.id}`, s.x, s.y, s.z, 0.5, loose);
for (const t of AF.traps()) at(`trap ${t.id}`, t.x, t.y, t.z, 0.5, loose);
for (const s of AF.slots()) at(`home slot ${s.id}`, s.x, s.y, s.z, 1.0, loose);
ok(Q.gather.length === 72 && Q.gather.every(q => W.surfaces(q[1], q[2]).length), '72 gather patches on walkable ground');
ok(Q.gates.length === 46 && Q.gates.every(q => W.canStand(q[3], q[4], 0, 0.35) || W.surfaces(q[3], q[4]).length), '46 gate markers on walkable ground');
ok(Q.camps.length === 3 && Q.camps.map(c => c[0] + c[1]).join() === '1P,5O,10N' && Q.camps.every(c => W.canStand(c[3], c[4], 0, 1)), 'the three protected rest points 01 P, 05 O, 10 N');
ok(Q.footholds.length > 400 && Q.footholds.every(q => W.surfaces(q[0], q[1]).length), `${Q.footholds.length} fixed footholds on walkable ground`);
ok(waiting.length <= 14, `landings waiting for their shaped shelf (on a path's ground or a pad's flat middle): ${waiting.length} of ${AF.courses().reduce((s, c) => s + c.land.length, 0)}`);
ok(loose.length <= 4, `anchors more than their tolerance off the surveyed height: ${loose.length} ${loose.join(' ')}`);
console.log(`  anchors: 192 pads, ${D.passages.reduce((s, e) => s + e.spine.length, 0)} spine points within 0.25 m; ${waiting.length} landings wait for their shelf: ${waiting.join(' ')}`);
/* 4. steps and ledges on the ground sheet */
{ let amb = 0, steps = 0, ledges = 0, maxStep = 0, minLedge = 1e9;
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = y * MW + x; if (!WK[K[i]]) continue;
    for (const j of [x + 1 < MW ? i + 1 : -1, y + 1 < MH ? i + MW : -1]) { if (j < 0 || !WK[K[j]]) continue; const d = Math.abs(H[i] - H[j]);
      if (d <= STEP) { steps++; maxStep = Math.max(maxStep, d); } else { ledges++; minLedge = Math.min(minLedge, d); if (d <= WALL && K[i] !== 6 && K[j] !== 6) amb++; } } }
  ok(amb === 0, `no step between the walk rule and a ledge off a shelf (${amb})`);
  console.log(`  neighbours: ${steps} walked steps (the tallest ${maxStep / QM} m, the rule ${STEP / QM} m), ${ledges} ledges (the lowest ${minLedge / QM} m; a wall to a circle above ${(WALL + 1) / QM} m)`); }
/* 5. connectivity by the step rule, over the ground sheet and the patches */
const surfAt = i => { const out = []; if (WK[K[i]]) out.push([0, H[i]]); const x = i % MW, y = (i / MW) | 0; for (const p of pats) { const px = x - p.x, py = y - p.y; if (px >= 0 && py >= 0 && px < p.w && py < p.h && p.hq[py * p.w + px] >= 0) out.push([p.fl, p.hq[py * p.w + px]]); } return out; };
function flood(sx, sy, allow) { const s0 = Math.floor(sy) * MW + Math.floor(sx), seen = new Set(), st = []; for (const [fl, h] of surfAt(s0)) { seen.add(fl * T.N + s0); st.push(fl, s0, h); }
  while (st.length) { const h = st.pop(), i = st.pop(); st.pop(); const x = i % MW;
    for (const j of [x > 0 ? i - 1 : -1, x < MW - 1 ? i + 1 : -1, i - MW, i + MW]) { if (j < 0 || j >= T.N || (allow && !allow(j))) continue; for (const [f2, v] of surfAt(j)) if (Math.abs(v - h) <= STEP && !seen.has(f2 * T.N + j)) { seen.add(f2 * T.N + j); st.push(f2, j, v); } } }
  return seen; }
const reached = (seen, x, y) => { const i = Math.floor(y) * MW + Math.floor(x); for (let fl = 0; fl <= pats.length; fl++) if (seen.has(fl * T.N + i)) return true; return false; };
const PADR = k => k === 'M' ? 10.5 : 'NOP'.includes(k) ? 5 : 9;
const nearLine = (L, r) => { const set = new Set(); for (const p of L) for (let y = Math.floor(p[1] - r); y <= Math.floor(p[1] + r); y++) for (let x = Math.floor(p[0] - r); x <= Math.floor(p[0] + r); x++) if ((x + 0.5 - p[0]) ** 2 + (y + 0.5 - p[1]) ** 2 <= r * r) set.add(y * MW + x); return set; };
const E = AF.graph().edges.filter(e => e.kind === 'walk' || e.kind === 'passage');
{ let cut = 0; const perD = new Array(13).fill(0);
  for (const e of E) { const a = N[e.a], b = N[e.b], L = W.line(e.ref), cor = nearLine(L, 2.2); nearLine([[a.x, a.y]], 2.5).forEach(i => cor.add(i)); nearLine([[b.x, b.y]], 2.5).forEach(i => cor.add(i));
    if (!reached(flood(a.x, a.y, j => cor.has(j)), b.x, b.y)) { cut++; console.log('FAIL', e.ref, 'is not connected inside its own corridor'); } else if (e.kind === 'walk') perD[a.d]++; }
  ok(cut === 0, `every walk link (${E.filter(e => e.kind === 'walk').length}) and passage (23) is connected pad to pad inside 2.2 tiles of its centre-line by the step rule`);
  const all = flood(306.5, 674.5); ok(N.every(p => reached(all, p.x, p.y)), 'the region is one walkable piece: every pad is reached from the survey tent (01 P)');
  for (const z of D.districts) { const links = z.links.filter(l => l.k === 'p'), adj = {}; links.forEach(l => { (adj[l.ab[0]] = adj[l.ab[0]] || []).push(l.ab[1]); (adj[l.ab[1]] = adj[l.ab[1]] || []).push(l.ab[0]); });
    const seen = new Set(['A']), q = ['A']; while (q.length) for (const v of adj[q.pop()] || []) if (!seen.has(v)) { seen.add(v); q.push(v); }
    ok(seen.size === 16 && perD[z.id] === links.length, `district ${z.key}: its 16 pads joined by ${links.length} walk links, each walkable on its own ground`); } }
/* 6. walked by the mover: the pet's collider, the pet's speed, both ways */
function walk(L, rev) { const pts = rev ? L.slice().reverse() : L, sp = 4.3 / 60; W.place(me, pts[0][0], pts[0][1], pts[0][2]); me.z = 0; let i = 1, steps = 0, hits = 0, stuck = 0; const h0 = W.stats.petHits;
  while (i < pts.length && steps < 60 * 400) { const dx = pts[i][0] - me.x, dy = pts[i][1] - me.y, d = Math.hypot(dx, dy) || 1, bx = me.x, by = me.y;
    FR.move(me, dx / d * Math.min(sp, d), dy / d * Math.min(sp, d), 0); steps++; if (Math.hypot(me.x - bx, me.y - by) < sp * 0.5 && d > sp) { if (++stuck > 90) break; } else stuck = 0;
    while (i < pts.length && Math.hypot(pts[i][0] - me.x, pts[i][1] - me.y) < 0.35) i++; }
  hits = W.stats.petHits - h0; return { done: i >= pts.length, secs: steps / 60, hits, at: [me.x, me.y], fl: me.fl, z: me.afq / QM }; }
{ let fail = 0, worst = 0, total = 0, hits = 0; const rows = [];
  for (const e of E) { const L = W.line(e.ref), len = e.len; for (const rev of [false, true]) { const r = walk(L, rev), end = rev ? L[0] : L[L.length - 1];
      const good = r.done && Math.abs(r.z - end[2]) <= 0.26 && r.secs < len / 4.3 * 1.25 + 1; if (!good) { fail++; console.log('FAIL', e.ref, rev ? 'back' : 'out', JSON.stringify(r), 'want', end, 'len', len); }
      hits += r.hits; total += r.secs; worst = Math.max(worst, r.secs / (len / 4.3)); if (e.kind === 'passage' && !rev) rows.push(`${e.ref} ${r.secs.toFixed(0)}s`); } }
  ok(fail === 0, `every walk link and all 23 passages walked both ways by the mover (${E.length * 2} walks)`);
  ok(hits === 0, `no step of those walks was blocked (${hits} blocked moves)`);
  console.log(`  ${E.length * 2} walks, ${total.toFixed(0)} s of walking in all, the slowest ${worst.toFixed(2)} of its straight time; passages: ${rows.join(', ')}`); }
/* 7. floors: the overlap patch */
if (ok(pats.length >= 1, 'the skeleton has an overlap patch (a passage over a district path)')) {
  const p = pats[0]; let cx = 0, cy = 0, m = 0, under = null; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.hq[y * p.w + x] >= 0) { cx += x; cy += y; m++; if (!under && H[(p.y + y) * MW + p.x + x] !== NOH) under = [p.x + x + 0.5, p.y + y + 0.5]; }
  ok(!!under, 'ground is walked under the patch');
  if (under) { const s = W.surfaces(under[0], under[1]); ok(s.length === 2 && s[1].z - s[0].z >= 2.5, `two surfaces at one place: ${JSON.stringify(s)}`);
    const lo = { x: under[0], y: under[1], r: 0.3 }, hi = { x: under[0], y: under[1], r: 0.3 }; W.place(lo, under[0], under[1], s[0].z); W.place(hi, under[0], under[1], s[1].z);
    ok(lo.fl === 0 && hi.fl === p.fl && !W.sameFloor(lo, hi) && !W.los(lo, hi), 'a body under the patch and one on it: different floors, no line of sight');
    W.place(me, under[0], under[1], s[0].z); ok(!FR.canHit(hi, {}) && !FR.sees(hi) && FR.canHit(lo, {}) && !FR.canHurt(Object.assign(hi, { maxhp: 1 }), {}), 'no hit, target or harm through the floor; the body beside the pet is hit');
    ok(W.floorAt(under[0], under[1], s[0].z) === 0 && W.floorAt(under[0], under[1], s[1].z) === p.fl && W.h(under[0], under[1], p.fl) === s[1].z, 'floorAt takes the surface nearest the height asked, never the highest');
    /* walking under it never climbs onto it; walking the passage crosses over it and comes down the other side */
    const e = E.find(q => q.ref === p.ref), r = walk(W.line(p.ref), false); ok(r.done, 'the passage is walked across its patch');
    const lower = E.find(q => q.kind === 'walk' && nearLine(W.line(q.ref), 2.6).has(Math.floor(under[1]) * MW + Math.floor(under[0])));
    if (ok(!!lower, 'a walk link passes under the patch')) { const L = W.line(lower.ref); let top = 0; W.place(me, L[0][0], L[0][1], L[0][2]); const sp = 4.3 / 60; let i = 1, k = 0; while (i < L.length && k++ < 24000) { const dx = L[i][0] - me.x, dy = L[i][1] - me.y, d = Math.hypot(dx, dy) || 1; FR.move(me, dx / d * sp, dy / d * sp, 0); if (me.fl) top++; if (d < 0.6) i++; }
      ok(i >= L.length && top === 0, `${lower.ref} is walked under ${p.ref} without ever standing on the patch`); } } }
/* 8. the shaped slice's pieces, for every district: an underpass, an arena with exits and rim marks, the sea, the tent */
{ const under = new Set(); for (const p of pats) { let d = 0; for (let y = 0; y < p.h && !d; y++) for (let x = 0; x < p.w && !d; x++) if (p.hq[y * p.w + x] >= 0 && H[(p.y + y) * MW + p.x + x] !== NOH) d = W.where(p.x + x + 0.5, p.y + y + 0.5).d || T.secD[((p.y + y) >> 4) * T.SW + ((p.x + x) >> 4)]; if (d) under.add(T.secD[(p.y >> 4) * T.SW + (p.x >> 4)]); }
  const arches = W.arches(); ok(arches.length >= 11 && D.districts.every(z => z.id === 7 || arches.some(a => a.d === z.id)), `an underpass in every district: ${arches.length} arches and the Spiral Gallery over 07 C-D (${pats.length} overlap patches)`);
  /* a walk of tile centres found by the step rule on the ground sheet, then walked by the mover */
  const bfs = (fx, fy, tx, ty, R) => { const s0 = Math.floor(fy) * MW + Math.floor(fx), t0 = Math.floor(ty) * MW + Math.floor(tx), prev = new Map([[s0, -1]]), q = [s0]; for (let h = 0; h < q.length; h++) { const i = q[h]; if (i === t0) break; const x = i % MW, y = (i / MW) | 0; for (const j of [i - 1, i + 1, i - MW, i + MW]) { if (prev.has(j) || !WK[K[j]] || Math.abs(H[j] - H[i]) > STEP || Math.hypot(j % MW - fx, ((j / MW) | 0) - fy) > R) continue; prev.set(j, i); q.push(j); } }
    if (!prev.has(t0)) return null; const out = []; for (let i = t0; i !== -1; i = prev.get(i)) out.unshift([i % MW + 0.5, ((i / MW) | 0) + 0.5]); return out; };
  let over = 0; for (const a of arches) { const nx = -a.uy, ny = a.ux, e = a.hd + a.rl, A0 = [a.x + a.ux * (e + 1.2), a.y + a.uy * (e + 1.2)], A1 = [a.x + nx * (a.hw + 1.8), a.y + ny * (a.hw + 1.8)], B1 = [a.x - nx * (a.hw + 1.8), a.y - ny * (a.hw + 1.8)], B0 = [a.x - a.ux * (e + 1.2), a.y - a.uy * (e + 1.2)];
    const up = bfs(A0[0], A0[1], A1[0], A1[1], 22), down = bfs(B1[0], B1[1], B0[0], B0[1], 22); if (!up || !down) { console.log('FAIL arch of', a.ref, 'no walk', up ? 'down' : 'up', 'its ramps by the step rule'); continue; }
    const pts = up.concat([[a.x, a.y]], down);
    for (const rev of [false, true]) { const P2 = rev ? pts.slice().reverse() : pts; W.place(me, P2[0][0], P2[0][1], a.z - 3); me.z = 0; const z0 = W.zOf(me); let i = 1, k = 0, top = false, maxZ = 0; const sp = 4.3 / 60;
      while (i < P2.length && k++ < 4000) { const dx = P2[i][0] - me.x, dy = P2[i][1] - me.y, d = Math.hypot(dx, dy) || 1; FR.move(me, dx / d * Math.min(sp, d), dy / d * Math.min(sp, d), 0); if (me.fl === a.fl) top = true; maxZ = Math.max(maxZ, W.zOf(me)); if (d < 0.2) i++; }
      const good = i >= P2.length && top && maxZ >= a.z - 0.25 && me.fl === 0; if (good) over++; else console.log('FAIL arch of', a.ref, rev ? 'back' : 'out', 'reached', i, 'of', P2.length, 'top', top, 'maxZ', maxZ, 'deck', a.z, 'ends at', W.zOf(me), 'from', z0); } }
  ok(over === arches.length * 2, `every arch is walked over both ways by the mover (up a ramp, across the deck on its own floor, down the other): ${over} of ${arches.length * 2}; the path under each is walked by the link walks above`);
  const AR = W.arenas(); ok(AR.length === 12 && AR.every(a => E.filter(e => e.kind === 'walk' && (e.a === a.ix || e.b === a.ix)).length >= 2), 'every arena M has two or more walk exits');
  ok(AR.every(a => a.marks.length === 4 && a.marks.every(m => !W.surfaces(m.x, m.y).length && Math.abs(Math.hypot(m.x - a.x, m.y - a.y) - a.r - 0.9) < 0.01)), 'four rim marks stand just outside each arena\'s ring, on no walkable ground');
  ok([0, 1, 2].every(i => { const a = AR[[0, 4, 3][i]]; let n = 0; for (let y = Math.floor(a.y - a.r); y <= a.y + a.r; y++) for (let x = Math.floor(a.x - a.r); x <= a.x + a.r; x++) if (Math.hypot(x + 0.5 - a.x, y + 0.5 - a.y) <= a.r - 0.8 && K[y * MW + x] !== 3) n++; return n === 0; }), 'the Shell Ring, the Stone Lily and Glowreed Island are open rings (nothing stands inside them)');
  { const rim = ix => { const a = AR[ix]; let wet = 0, ground = 0, other = 0; for (let i = 0; i < 180; i++) { const t = i / 180 * 6.2832, k = K[Math.floor(a.y + Math.sin(t) * (a.r + 1.6)) * MW + Math.floor(a.x + Math.cos(t) * (a.r + 1.6))]; if (k === 7) wet++; else if (WK[k]) ground++; else other++; } return { wet, ground, other }; };
    const g4 = rim(3), g5 = rim(4), g1 = rim(0); ok(g4.other === 0 && g4.wet > 90 && g4.ground >= 8 && g5.other === 0 && g5.wet > 90 && g1.wet === 0, `Glowreed Island and the Stone Lily stand in water (round the rim: ${g4.wet} / ${g5.wet} of 180 points wet, ${g4.ground} / ${g5.ground} on the causeways and shelves that reach them, none on anything else); the Shell Ring stands on the beach`); }
  let sea = 0; for (let y = 690; y < 704; y++) for (let x = 240; x < 380; x++) if (K[y * MW + x] === 7) sea++; ok(sea > 1500 && K[676 * MW + 306] === 2 && K[695 * MW + 306] === 7, `the sea lies south of 01's shore (${sea} tiles of it below the tent's beach)`);
  const tent = W.props().find(q => q.kind === 'tent'); ok(tent && K[Math.floor(tent.y) * MW + Math.floor(tent.x)] === 0 && K[Math.floor(tent.y) * MW + Math.floor(tent.x) + 1] === 0 && W.canStand(306.5, 674.5, 0, 0.4) && Math.hypot(tent.x - 306.5, tent.y - 674.5) < 4.5, 'the survey tent stands on 01 P, beside where the pet arrives');
  { const T3 = W.props().filter(q => q.kind === 'tent'); ok(T3.length === 3 && [[1, 'P'], [5, 'O'], [10, 'N']].every(([d, k]) => { const p = AF.pad(d, k); return T3.some(t => Math.hypot(t.x - p.x, t.y - p.y) < 5.5 && K[Math.floor(t.y) * MW + Math.floor(t.x)] === 0) && W.canStand(p.x, p.y, 0, 0.4); }), 'a tent stands at each of the three camps, clear of where the party arrives'); }
  const bowed = Q.strips.filter(q => q[2] !== 0).length; ok(bowed > 150, `${bowed} of the ${Q.strips.length - 23} walk links bend (the rest would cross a neighbour)`); }
/* the flow field and the sector tables */
{ W.place(me, 306.5, 674.5, 0); const F = new Int16Array(T.N); FR.flow(F); let c = 0, far = 0; for (let i = 0; i < T.N; i++) if (F[i] < 9999) { c++; far = Math.max(far, F[i]); } ok(c > 50 && far <= 46 && F[674 * MW + 306] === 0, `the flow field is a window round the pet (${c} tiles, ${far} steps deep)`);
  W.place(me, 100.5, 300.5, 60); FR.flow(F); let stale = 0; for (let y = 620; y < 704; y++) for (let x = 250; x < 360; x++) if (F[y * MW + x] < 9999) stale++; ok(stale === 0, 'the old window is cleared when the pet is elsewhere');
  let pads = 0, slots = 0, strips = 0; for (let s = 0; s < T.SW * T.SH; s++) { const o = W.sector(s); pads += o.pads.length; slots += o.slots.length; strips += o.strips.length; ok(o.d >= 1 && o.d <= 12, 'a sector has a district'); }
  ok(pads === 192 && slots === 880 && strips > 500, `sector tables: ${T.SW} x ${T.SH} sectors hold the 192 pads, 880 slots, ${strips} strip crossings`);
  const w = W.where(321.5, 582); ok(w.d === 1 && w.pad === 'D', 'where(): 01 D'); const mid = W.line('AFP04')[40], w2 = W.where(mid[0], mid[1]); ok(w2.passage === 'AFP04' && w2.pad === null, 'where(): on Lily Beck'); ok(W.band(1) === 'shore' && W.band(5) === 'lower' && W.band(12) === 'high', 'bands'); }
console.log(bad ? `${bad} of ${n} checks FAILED` : `ok ${n} checks`);
process.exit(bad ? 1 : 0);
