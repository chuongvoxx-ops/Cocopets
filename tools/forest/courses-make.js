#!/usr/bin/env node
// (AF-trav, W2) The Ancient Forest's jump courses, authored as data: tools/forest/courses.json (what tools/forest-bake.py stamps
// into AF_TERRAIN) and the course table of src/js/30e-forest-traverse.js (what the game reads: lips, catch pockets, shares).
//   node tools/forest/courses-make.js [--districts 1,4,5]      then: python3 tools/forest-bake.py
// Deterministic: the survey (AF_DATA), the measured reach (tools/forest/reach.json, written by tests/_forest-trav-reach.js from play)
// and the base ground (a bake with these courses left out) in, the same bytes out.
//
// A COURSE (the survey's jump link: pad, inner landing centres, pad) is a walk along perches with a real jump between each pair of
// landings. The world is tiles, so a gap's width is whole tiles: every gap here is ONE tile (2 m) of trench across a lane four
// tiles wide, its two lips level with each other, crossed along x or y. What sets how hard it is, as a share of the pet's tested
// reliable distance, is what lies under it (measured in play, see reach.json):
//     open air                         the widest reliable distance: one tile is about 52 % of it      -> the 54 % courses
//     a floor 1.25 m under the lips    a hop over lower ground is drawn down toward it: about 67 %      -> the 68 % courses
//     a floor 2.25 m under the lips    about 78 %                                                      -> the 78 % courses
//   Both ways alike (the lips are level; the climb between two landings is walked on the perches, which slope between their lips).
// A PERCH: the landing's own flat (2.3 tiles round its centre, more than three pet diameters deep), tongues to its lips, sloped
//   along the course so each lip is at its hop's level; where a landing lies on ground that is there already (a pad's rim, a path's
//   shoulder) that ground is the perch and only the tongue is added; at a junction end an approach ramp reaches the pad's rim.
// THE CATCH: beside every trench, on one side, a pocket lower than the lips: a gully's own floor runs on into it; under an
//   open-air trench it is where a fall is set down (AF_TERRAIN.catch). The way back is a hop up a step of at most 1.25 m (a
//   permanent step where the floor is deeper): nothing under a course is walked across, either way, without a jump.
// Nothing is laid on ground that exists (a path's, a pad's): the bake refuses such a tile, and the author never asks.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const HERE = __dirname, ROOT = path.resolve(HERE, '..', '..');
const SIM = require('./trav-sim.js');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const DISTRICTS = arg('--districts', '1,4,5').split(',').map(Number);
const QUIET = argv.includes('--quiet');
const log = (...a) => { if (!QUIET) console.log(...a); };
const Q = 4, rq = m => Math.round(m * Q);

// ---- the survey and the measured reach
const AF0 = SIM.core().AF, COURSES = AF0.courses().filter(c => DISTRICTS.includes(c.d));
const REACH = JSON.parse(fs.readFileSync(path.join(HERE, 'reach.json'), 'utf8'));
const flat = REACH.single.find(r => r.dz === 0);
// the choices for a one-tile trench with level lips: [name, depth m (0 = open air), share of the reliable distance]
const OPTIONS = [{ kind: 'air', depth: 0, share: 1 / flat.reliable }].concat(REACH.gully.filter(g => g.dz === 0 && g.reliable > 0 && g.depth >= 1.25).map(g => ({ kind: 'gully', depth: g.depth, share: 1 / g.reliable })));
const pick = target => OPTIONS.slice().sort((a, b) => Math.abs(a.share - target) - Math.abs(b.share - target) || a.depth - b.depth)[0];

// ---- the base ground: a bake with these courses left out
const BASE = path.join(require('os').tmpdir(), 'af-course-base-' + process.pid + '.js');
cp.execFileSync('python3', [path.join(ROOT, 'tools', 'forest-bake.py'), '--out', BASE], { env: Object.assign({}, process.env, { AF_COURSE_SKIP: COURSES.map(c => c.id).join(',') }), stdio: ['ignore', 'pipe', 'inherit'] });
const T = SIM.core(BASE).AF.terrain.get(), { MW, MH, K, H, NOH, WK } = T;
// the walked centre-lines of each district, on the base ground
const LINKS = {}; { const W0 = SIM.open({ terrain: BASE }).world, G = AF0.graph(); for (const d of DISTRICTS) { LINKS[d] = []; for (const e of G.edges) if ((e.kind === 'walk' || e.kind === 'passage') && (G.nodes[e.a].d === d || G.nodes[e.b].d === d)) for (const p of W0.line(e.ref)) LINKS[d].push(p); } }
process.on('exit', () => { try { fs.unlinkSync(BASE); } catch (e) {} });
const idx = (x, y) => y * MW + x, inMap = (x, y) => x >= 2 && y >= 2 && x < MW - 2 && y < MH - 2;
const ground = (x, y) => inMap(x, y) && !!WK[K[idx(x, y)]];      // walkable in the base: never taken
const padKind = (x, y) => { const k = K[idx(x, y)]; return k >= 1 && k <= 3; };

function author(c) {
  const a = AF0.pad(c.d, c.ab[0]), b = AF0.pad(c.d, c.ab[1]), n = c.land.length, opt = pick(c.gap), notes = [];
  const tiles = new Map();       // idx -> { k, h, role, lock }
  const CORE = k => (k === 'M' ? 10.5 : 'NOP'.includes(k) ? 3.0 : 5.5);
  // a pad's own ground may be carved (a landing the survey sets lower or higher than the rim it lies on), never its flat middle, never a path
  const nearLink = (x, y) => LINKS[c.d].some(p => (p[0] - x - 0.5) ** 2 + (p[1] - y - 0.5) ** 2 < 1.7 * 1.7);      // (nor within 1.7 tiles of a walk link's or a passage's centre-line, on the pad as off it)
  const carvable = (x, y) => padKind(x, y) && !nearLink(x, y) && [a, b].every(pd => Math.hypot(x + 0.5 - pd.x, y + 0.5 - pd.y) > CORE(pd.k) + 0.5);
  const put = (x, y, k, h, role, lock, pad) => { if (!inMap(x, y)) return false; const g = ground(x, y); if (g && !(pad && carvable(x, y))) return false; const i = idx(x, y), was = tiles.get(i); if (was && was.lock) return false; tiles.set(i, { x, y, k, h, role, lock: !!lock, pad: g ? 1 : 0 }); return true; };
  const free = (x, y) => inMap(x, y) && !ground(x, y);
  // stations: the landings; one already on ground stands at that ground's height
  const S = c.land.map((p, i) => { const tx = Math.floor(p[0]), ty = Math.floor(p[1]), on = ground(tx, ty); return { i, x: p[0], y: p[1], zs: p[2], on, hq: on ? H[idx(tx, ty)] : rq(p[2]) }; });
  for (const s of S) if (Math.abs(s.hq - s.zs * Q) > 1) { const end = s.i === 0 || s.i === n - 1, tx = Math.floor(s.x), ty = Math.floor(s.y);
    if (end && carvable(tx, ty)) { s.pad = H[idx(tx, ty)]; s.hq = rq(s.zs); s.on = false; s.carve = true; }      // its own shelf at the survey's height, cut into the rim
    else notes.push(`landing ${s.i + 1} stands on existing ground at ${s.hq / Q} m, the survey says ${s.zs}`); }
  // hops: one trench each
  const hops = [];
  for (let i = 0; i < n - 1; i++) {
    const p = S[i], q = S[i + 1], dx = q.x - p.x, dy = q.y - p.y, ax = Math.abs(dx) >= Math.abs(dy) ? 0 : 1, sg = (ax ? dy : dx) > 0 ? 1 : -1;
    const A = s => (ax ? s.y : s.x), C = s => (ax ? s.x : s.y), a0 = Math.floor(A(p)), a1 = Math.floor(A(q)), mid = (A(p) + A(q)) / 2 - 0.5;
    const cell = (t, cc) => (ax ? [cc, t] : [t, cc]);
    let best = null;
    for (let t = a0 + 2 * sg; sg * (a1 - 2 * sg - t) >= 0; t += sg) {
      const cm = C(p) + (C(q) - C(p)) * ((t + 0.5 - A(p)) / (A(q) - A(p)));
      // the lane: four tiles across, slid up to two tiles off the straight line if the ground asks; its three rows (lip, trench, lip) free, one free tile
      // beyond it on one side and the pocket's two (with the flanks beside them) on the other
      for (const sl of [0, -1, 1, -2, 2]) { const c0 = Math.round(cm) - 2 + sl, c1 = c0 + 3; let ok = true;
        for (let cc = c0; cc <= c1 && ok; cc++) for (const tt of [t - 1, t, t + 1]) { const [x, y] = cell(tt, cc); if (!free(x, y)) { ok = false; break; } }
        if (!ok) continue;
        const col = cc => [t - 1, t, t + 1].every(tt => { const [x, y] = cell(tt, cc); return free(x, y); });
        for (const side of [1, -1]) { const e = side > 0 ? c1 : c0; if (!col(e + side) || !col(e + side * 2) || !col(e - side * 4)) continue;
          const score = Math.abs(t - mid) + Math.abs(sl) * 0.6 + (side < 0 ? 0.01 : 0) - (col(e + side * 3) ? 0.2 : 0);
          if (!best || score < best.score) best = { score, t, c0, c1, side }; } }
    }
    if (!best) {      // no room for a trench: if existing ground already joins the two landings, the course crosses it on foot here (a named landing on that ground)
      hops.push({ i, ground: true }); notes.push(`landings ${i + 1} and ${i + 2}: existing ground fills the span; the course crosses it at grade (an overpass is W1's patch to shape)`); continue; }
    const zl = Math.round((p.hq + q.hq) / 2);
    hops.push({ i, ax, sg, t: best.t, c0: best.c0, c1: best.c1, side: best.side, zl, kind: opt.kind, depth: opt.depth, cell });
  }
  // perches
  const inCap = (px, py, x0, y0, x1, y1, r) => { const vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy, u = L2 ? Math.max(0, Math.min(1, ((px - x0) * vx + (py - y0) * vy) / L2)) : 0, dx = px - x0 - vx * u, dy = py - y0 - vy * u; return dx * dx + dy * dy <= r * r; };
  const real = h => (h && !h.ground ? h : null);
  const shelves = [];
  for (const s of S) {
    const prev = s.i > 0 ? real(hops[s.i - 1]) : null, next = s.i < n - 1 ? real(hops[s.i]) : null;
    const pa = s.i > 0 ? S[s.i - 1] : a, pb = s.i < n - 1 ? S[s.i + 1] : b, ud = Math.hypot(pb.x - pa.x, pb.y - pa.y), ux = (pb.x - pa.x) / ud, uy = (pb.y - pa.y) / ud;
    const lipC = (h, far) => { const tt = h.t + (far ? h.sg : -h.sg), cm = (h.c0 + h.c1 + 1) / 2; return h.ax ? [cm, tt + 0.5] : [tt + 0.5, cm]; };
    const cuts = []; if (prev) cuts.push(p => prev.sg * ((prev.ax ? p[1] : p[0]) - prev.t) >= 1); if (next) cuts.push(p => next.sg * ((next.ax ? p[1] : p[0]) - next.t) <= -1);
    const LA = prev ? lipC(prev, true) : null, LB = next ? lipC(next, false) : null;
    const tA = LA ? (LA[0] - s.x) * ux + (LA[1] - s.y) * uy : -1, tB = LB ? (LB[0] - s.x) * ux + (LB[1] - s.y) * uy : 1;
    const zA = prev ? prev.zl : s.hq, zB = next ? next.zl : s.hq;
    const hAt = (x, y) => { const t = (x + 0.5 - s.x) * ux + (y + 0.5 - s.y) * uy; return Math.round(t >= 0 ? s.hq + (zB - s.hq) * Math.min(1, t / Math.max(0.5, tB)) : s.hq + (zA - s.hq) * Math.min(1, t / Math.min(-0.5, tA))); };
    const parts = [], inBody = (x, y) => (x - s.x) ** 2 + (y - s.y) ** 2 <= 2.3 * 2.3;
    if (!s.on) parts.push(inBody);
    if (LA) parts.push((x, y) => inCap(x, y, s.x, s.y, LA[0], LA[1], 2.0)); if (LB) parts.push((x, y) => inCap(x, y, s.x, s.y, LB[0], LB[1], 2.0));
    // a junction end: the landing is off the pad: an approach to the pad's rim
    let rim = null;
    if (!s.on && !s.carve && (s.i === 0 || s.i === n - 1)) { const pd = s.i === 0 ? a : b, d = Math.hypot(pd.x - s.x, pd.y - s.y);
      for (let u = 0.5; u <= d; u += 0.25) { const x = s.x + (pd.x - s.x) * u / d, y = s.y + (pd.y - s.y) * u / d; if (ground(Math.floor(x), Math.floor(y))) { rim = { x, y, hq: H[idx(Math.floor(x), Math.floor(y))], u }; break; } }
      if (rim) parts.push((x, y) => inCap(x, y, s.x, s.y, rim.x, rim.y, 1.75)); else notes.push(`landing ${s.i + 1}: no pad ground found toward ${s.i === 0 ? c.ab[0] : c.ab[1]}`); }
    const x0 = Math.floor(s.x) - 9, x1 = Math.floor(s.x) + 9, y0 = Math.floor(s.y) - 9, y1 = Math.floor(s.y) + 9;
    // (a landing cut into a rim more than 1.5 m off the pad's level keeps a band of the rim, on the pad's side, for a step: the pad is met straight on)
    const pdE = s.i === 0 ? a : b, tall = !!s.carve && Math.abs(s.pad - s.hq) > 6, ringOf = (cx, cy) => Math.hypot(cx - pdE.x, cy - pdE.y);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const p = [x, y]; if (!cuts.every(f => f(p))) continue; const cx = x + 0.5, cy = y + 0.5; if (!parts.some(f => f(cx, cy))) continue;
      let h = hAt(x, y);
      if (rim) { const vx = rim.x - s.x, vy = rim.y - s.y, t = ((cx - s.x) * vx + (cy - s.y) * vy) / (vx * vx + vy * vy); if (t > 0.15 && inCap(cx, cy, s.x, s.y, rim.x, rim.y, 1.75) && !((cx - s.x) ** 2 + (cy - s.y) ** 2 <= 1.3 * 1.3)) h = Math.round(s.hq + (rim.hq - s.hq) * Math.min(1, t)); }
      put(x, y, 6, h, 'perch' + s.i, false, s.carve && inBody(cx, cy) && (!tall || ringOf(cx, cy) >= CORE(pdE.k) + 2.1)); }
    // a landing cut into a pad's rim more than 1.5 m off the pad's level: a permanent step between them (each riser a hop of 1.5 m at the most)
    if (s.carve && Math.abs(s.pad - s.hq) > 6) { if (Math.abs(s.pad - s.hq) > 12) notes.push(`landing ${s.i + 1}: ${Math.abs(s.pad - s.hq) / Q} m off its pad needs more than one step`);
      const th = s.hq + Math.round((s.pad - s.hq) / 2); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const d = Math.hypot(x + 0.5 - s.x, y + 0.5 - s.y); if (d <= 4.2 && ground(x, y) && carvable(x, y) && !tiles.has(idx(x, y)) && (d > 2.3 || ringOf(x + 0.5, y + 0.5) < CORE(pdE.k) + 2.1)) put(x, y, 6, th, 'tread' + s.i, true, true); } }
    // the lip rows: level, the lane's four tiles, two rows deep, locked
    for (const [h, far] of [[prev, true], [next, false]]) { if (!h) continue; for (let r = 1; r <= 2; r++) for (let cc = h.c0; cc <= h.c1; cc++) { const [x, y] = h.cell(h.t + (far ? h.sg : -h.sg) * r, cc); if (r === 1) { tiles.delete(idx(x, y)); put(x, y, 6, h.zl, 'lip' + h.i + (far ? 'b' : 'a'), true); } else if (!tiles.has(idx(x, y))) put(x, y, 6, hAt(x, y), 'perch' + s.i); } }
    if (!s.on) { const i0 = idx(Math.floor(s.x), Math.floor(s.y)), t0 = tiles.get(i0); if (t0) { t0.h = s.hq; t0.lock = true; } else notes.push(`landing ${s.i + 1}: its own tile could not be laid`); }
    shelves.push([s.x, s.y, s.hq / Q, +ux.toFixed(3), +uy.toFixed(3), +((tB - tA) / 2).toFixed(2), 2, +(((zB - zA) / Q) / Math.max(1, tB - tA)).toFixed(3)]);
  }
  // trenches and their catch pockets
  const catches = [];
  for (const h of hops) { if (h.ground) continue;
    const floor = h.kind === 'air' ? null : h.zl - rq(h.depth), e = h.side > 0 ? h.c1 : h.c0;
    for (let cc = h.c0; cc <= h.c1; cc++) { const [x, y] = h.cell(h.t, cc); tiles.delete(idx(x, y)); put(x, y, floor == null ? 8 : 6, floor == null ? 0 : floor, 'trench' + h.i, true); }
    { const [x, y] = h.cell(h.t, e - h.side * 4); tiles.delete(idx(x, y)); put(x, y, 8, 0, 'edge' + h.i, true); }      // the far side of the lane: open air
    // the pocket: two tiles beyond the lane. Beside open air: 1.75 m under the lips. A gully: its own floor. Where that is deeper than 1.25 m the outer tile is a permanent step, a metre up at the most, toward 1.25 m under the lips
    const pf = floor == null ? h.zl - 7 : floor, p1 = h.cell(h.t, e + h.side), p2 = h.cell(h.t, e + h.side * 2), p3 = h.cell(h.t, e + h.side * 3);
    tiles.delete(idx(p1[0], p1[1])); tiles.delete(idx(p2[0], p2[1])); if (free(p3[0], p3[1])) tiles.delete(idx(p3[0], p3[1]));
    put(p1[0], p1[1], 6, pf, 'pocket' + h.i, true); const step = Math.max(pf, Math.min(h.zl - 5, pf + 4)); put(p2[0], p2[1], 6, step, 'pocket' + h.i, true); put(p3[0], p3[1], 8, 0, 'edge' + h.i, true);
    h.pocket = [p1[0] + 0.5, p1[1] + 0.5, pf]; h.step = [p2[0] + 0.5, p2[1] + 0.5, step];
    // beside the pocket, on both perches' flanks: ground at the lips' level to hop back up onto (the lane's own rows, one tile wider)
    for (const r of [-1, 1]) { const [x, y] = h.cell(h.t + r, e + h.side); tiles.delete(idx(x, y)); put(x, y, 6, h.zl, 'flank' + h.i, true);
      const [x2, y2] = h.cell(h.t + r, e + h.side * 2); if (free(x2, y2)) { tiles.delete(idx(x2, y2)); put(x2, y2, 8, 0, 'edge' + h.i, true); } }      // (nothing beside the pocket's outer tile: the way out is the hop up onto a flank)
    if (floor == null) { const lo = h.cell(h.t, Math.min(h.c0, h.c1) - 1), hi = h.cell(h.t, Math.max(h.c0, h.c1) + 1); catches.push([Math.min(lo[0], hi[0]) - (h.ax ? 0 : 0.5), Math.min(lo[1], hi[1]) - (h.ax ? 0.5 : 0), Math.max(lo[0], hi[0]) + 1 + (h.ax ? 0 : 0.5), Math.max(lo[1], hi[1]) + 1 + (h.ax ? 0.5 : 0), h.pocket[0], h.pocket[1]]); }
  }
  // ease the perches: no step over a metre between two of a perch's own tiles (lips, landing centres and pockets stay)
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const perchLike = t => t && t.k === 6 && /^(perch|lip|flank)/.test(t.role);
  for (let pass = 0; pass < 80; pass++) { let moved = 0;
    for (const t of tiles.values()) { if (!perchLike(t) || t.lock) continue; for (const d of N4) { const o = tiles.get(idx(t.x + d[0], t.y + d[1])); if (!perchLike(o) || !o.lock) continue; if (t.h - o.h > 4) { t.h = o.h + 4; moved++; } else if (o.h - t.h > 4) { t.h = o.h - 4; moved++; } } }
    for (const t of tiles.values()) { if (!perchLike(t) || t.lock) continue; for (const d of N4) { const o = tiles.get(idx(t.x + d[0], t.y + d[1])); if (!perchLike(o) || o.lock) continue; if (t.h - o.h > 4) { const m = Math.round((t.h + o.h) / 2); t.h = m + 2; o.h = m - 2; moved++; } } }
    if (!moved) break; if (pass === 79) notes.push('the perches would not ease to the step rule'); }
  // open air round the course where deep forest stood: the far view shows, and a perch reads as a ledge
  for (const t of Array.from(tiles.values())) if (t.k === 6) for (let yy = -2; yy <= 2; yy++) for (let xx = -2; xx <= 2; xx++) { const x = t.x + xx, y = t.y + yy; if (xx * xx + yy * yy > 5 || !inMap(x, y) || tiles.has(idx(x, y)) || K[idx(x, y)] !== 0) continue; tiles.set(idx(x, y), { x, y, k: 8, h: 0, role: 'air' }); }

  // ---- checks on the composite (base + this course)
  const hOf = (x, y) => { const t = tiles.get(idx(x, y)); if (t) return t.k === 6 ? t.h : null; return ground(x, y) ? H[idx(x, y)] : null; };
  const flood = (seeds, up, down, own) => { const seen = new Set(), st = []; for (const s of seeds) { const i = idx(s[0], s[1]); if (hOf(s[0], s[1]) != null && !seen.has(i)) { seen.add(i); st.push(s); } }
    while (st.length) { const [x, y] = st.pop(), h = hOf(x, y); for (const d of N4) { const nx = x + d[0], ny = y + d[1], i = idx(nx, ny); if (seen.has(i) || !inMap(nx, ny) || (own && !tiles.has(i))) continue; const nh = hOf(nx, ny); if (nh == null || nh - h > up || h - nh > down) continue; if (Math.abs(nx - S[0].x) > 80 || Math.abs(ny - S[0].y) > 80) continue; seen.add(i); st.push([nx, ny]); } } return seen; };
  const rowOf = (h, far) => { const out = []; for (let cc = h.c0; cc <= h.c1; cc++) out.push(h.cell(h.t + (far ? h.sg : -h.sg), cc)); return out; };
  const has = (seen, cells) => cells.some(p => seen.has(idx(p[0], p[1])));
  const tileOf = s => [Math.floor(s.x), Math.floor(s.y)];
  for (const h of hops) {
    const sA = S[h.i], sB = S[h.i + 1];
    if (h.ground) { if (!flood([tileOf(sA)], 4, 4).has(idx(...tileOf(sB)))) notes.push(`landings ${h.i + 1} and ${h.i + 2}: not walked between over the existing ground`); continue; }
    const A = rowOf(h, false), B = rowOf(h, true);
    // no way across on foot, either way, even taking drops: only a jump crosses
    if (has(flood(A, 4, 999, true), B) || has(flood(B, 4, 999, true), A)) notes.push(`hop ${h.i + 1}: one lip is reached on foot from the other over the course's own tiles`);
    else if (has(flood(A, 4, 999), B) || has(flood(B, 4, 999), A)) { h.around = 1; if (!notes.some(q => /walked round/.test(q))) notes.push(`hop ${h.i + 1}${''}: the ground that was there already joins both its sides (it can be walked round on the paths beside it: this stretch is flat, at the paths' own level, until W1 shapes it)`); }
    // each lip is walked to from its landing
    if (!has(flood([tileOf(sA)], 4, 4), A)) notes.push(`hop ${h.i + 1}: its near lip is not walked to from landing ${h.i + 1}`);
    if (!has(flood([tileOf(sB)], 4, 4), B)) notes.push(`hop ${h.i + 1}: its far lip is not walked to from landing ${h.i + 2}`);
  }
  // each end landing and its pad reach one another by walking and steps of 1.5 m at the most (a step up is a hop, a step down a drop)
  for (const [pd, s, nm] of [[a, S[0], c.ab[0]], [b, S[n - 1], c.ab[1]]]) {
    if (!flood([tileOf(pd)], 6, 999).has(idx(...tileOf(s)))) notes.push(`landing ${s.i + 1} is not reached from pad ${nm}`);
    if (!flood([tileOf(s)], 6, 999).has(idx(...tileOf(pd)))) notes.push(`pad ${nm} is not reached from landing ${s.i + 1}`); }
  const out = Array.from(tiles.values()).sort((p, q) => p.y - q.y || p.x - q.x).map(t => (t.pad ? [t.x, t.y, t.k, t.k === 6 ? t.h : 0, S.some(q => (t.x + 0.5 - q.x) ** 2 + (t.y + 0.5 - q.y) ** 2 < 1.44) ? 2 : 1] : [t.x, t.y, t.k, t.k === 6 ? t.h : 0]));
  const meta = { id: c.id, ix: c.ix, d: c.d, ab: c.ab, gap: c.gap, kind: opt.kind, depth: opt.depth, share: +opt.share.toFixed(3),
    st: S.map(s => [s.x, s.y, s.hq, s.on ? 1 : 0, s.carve ? s.pad : null]),
    hops: hops.map(h => (h.ground ? { ground: 1 } : { ax: h.ax, sg: h.sg, t: h.t, c0: h.c0, c1: h.c1, side: h.side, zl: h.zl, pocket: h.pocket, step: h.step, around: h.around || 0 })) };
  return { id: c.id, notes, tiles: out, shelves, catch: catches, meta };
}

const outJ = { v: 1, note: 'GENERATED by tools/forest/courses-make.js from AF_DATA, tools/forest/reach.json and the base ground. Do not edit by hand. tiles: [x, y, kind (6 shelf, 8 open air), height in quarter metres].', reach: { r: REACH.r, flatReliable: +flat.reliable.toFixed(3), options: OPTIONS.map(o => [o.kind, o.depth, +o.share.toFixed(3)]) }, courses: {} }, metas = [];
let bad = 0;
for (const c of COURSES) { const r = author(c); if (r.error) { console.log('FAIL', c.id, c.ab, r.error); bad++; continue; }
  log(`${c.id} ${c.ab}: target ${(c.gap * 100).toFixed(0)}% -> ${r.meta.kind}${r.meta.depth ? ' ' + r.meta.depth + ' m' : ''} = ${(r.meta.share * 100).toFixed(0)}% of the reliable distance; ${r.meta.hops.filter(h => !h.ground).length} hops, ${r.tiles.filter(t => t[2] === 6).length} shelf tiles` + (r.notes.length ? '\n   NOTE ' + r.notes.join('\n   NOTE ') : ''));
  if (r.notes.some(s => /reached on foot from the other|not walked|not reached|no free|would not ease|could not be laid|more than one step/.test(s))) bad++;
  outJ.courses[c.id] = { shelves: r.shelves, tiles: r.tiles, catch: r.catch }; metas.push(r.meta); }
// ---- the traps' lanes: where each trap lies across its lane, which side stays dry, and ground added where the lane is too narrow
// Sizes in the brief are taken as "a 3 m plume is 3 m across": W = what a trap covers across the lane, LEN = along it (tiles, 1 tile = 2 m)
const TRAP_W = { T: 1.5, R: 1.6, B: 2.5, G: 2, S: 1.5, V: 1, E: 2, F: 2 }, BYPASS = 1.5, OVER = 0.25 /* how far past the lane's middle it reaches */;
const TELL = {}; for (const k of 'TRBGSVEF') TELL[k] = +AF0.D.trapTypes[k].tell;
const lanes = {}, trapRows = [];
{ const W1 = SIM.open({ terrain: BASE }).world, courseTiles = new Set(); for (const id in outJ.courses) for (const t of outJ.courses[id].tiles) courseTiles.add(idx(t[0], t[1]));
  const lands = [].concat(...AF0.courses().map(c => c.land)), seams = AF0.sites(), gates = W1.gates();
  for (const t of AF0.traps().filter(t => DISTRICTS.includes(t.d))) {
    const L = W1.line('AF' + String(t.d).padStart(2, '0') + ':' + t.on); let bi = 0, bd = 1e9; L.forEach((p, i) => { const d = Math.hypot(p[0] - t.x, p[1] - t.y); if (d < bd) { bd = d; bi = i; } });
    const p = L[Math.max(0, bi - 2)], q = L[Math.min(L.length - 1, bi + 2)], dd = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / dd, uy = (q[1] - p[1]) / dd, nx = -uy, ny = ux, zq = H[idx(Math.floor(t.x), Math.floor(t.y))], w = TRAP_W[t.type], add = new Map();
    const hAt = (x, y) => { const X0 = Math.floor(x), Y0 = Math.floor(y); if (add.has(idx(X0, Y0))) return add.get(idx(X0, Y0))[2]; return ground(X0, Y0) ? H[idx(X0, Y0)] : null; };
    // how far the lane goes to a side: the least over the trap's own length along it
    const ext = s => { let least = 9; for (let al = -1.25; al <= 1.25; al += 0.25) { let d = 0, h0 = hAt(t.x + ux * al, t.y + uy * al); while (d < 6) { const h = hAt(t.x + ux * al + nx * s * (d + 0.125), t.y + uy * al + ny * s * (d + 0.125)); if (h == null || Math.abs(h - h0) > 4) break; h0 = h; d += 0.125; } least = Math.min(least, d); } return least; };
    let eN = ext(-1), eP = ext(1); const need = w + BYPASS + 0.25, was = eN + eP;
    // widened a row at a time, on whichever side is free
    for (let pass = 0; pass < 6 && eN + eP < need; pass++) { let grew = false; for (const s of eN <= eP ? [-1, 1] : [1, -1]) { const e = s < 0 ? eN : eP, cells = []; let ok = true;
        for (let al = -2.75; al <= 2.75; al += 0.25) for (const dn of [0.1, 0.5, 0.9]) { const x = Math.floor(t.x + ux * al + nx * s * (e + dn)), y = Math.floor(t.y + uy * al + ny * s * (e + dn)); if (!inMap(x, y) || courseTiles.has(idx(x, y))) { ok = false; continue; } if (ground(x, y) || add.has(idx(x, y))) continue; const h = hAt(t.x + ux * al, t.y + uy * al); if (h != null) cells.push([x, y, h]); }
        if (!ok || !cells.length) continue; for (const c of cells) add.set(idx(c[0], c[1]), c); grew = true; break; }
      if (!grew) break; eN = ext(-1); eP = ext(1); }
    if (eN + eP < need - 0.26) { console.log('FAIL', t.id, `lane ${(eN + eP) * 2} m cannot hold ${w * 2} m of trap and 3 m of dry ground`); bad++; }
    if (add.size) { lanes[t.id] = Array.from(add.values()).sort((a, b) => a[1] - b[1] || a[0] - b[0]); log(`${t.id} ${t.on} ${t.type}: lane widened ${(was * 2).toFixed(1)} -> ${((eN + eP) * 2).toFixed(1)} m (${add.size} tiles)`); }
    // the dry side: the wider one; under falling shale, the uphill wall (the side whose neighbour ground or rock stands higher)
    let dry = eP >= eN ? 1 : -1;
    if (t.type === 'R') { const up = s => { const e = (s > 0 ? eP : eN) + 0.6, X0 = Math.floor(t.x + nx * s * e), Y0 = Math.floor(t.y + ny * s * e), k = K[idx(X0, Y0)]; return k === 0 ? 1000 : k >= 7 ? -1000 : H[idx(X0, Y0)] - zq; }; const a = up(1), b = up(-1); if (a !== b && Math.min(a, b) < 1000) { const s = a > b ? 1 : -1; if ((s > 0 ? eP : eN) >= BYPASS - OVER) dry = s; } }
    const eD = dry > 0 ? eP : eN, eT = dry > 0 ? eN : eP, over = Math.min(OVER, eD - BYPASS), reach = Math.max(-1, over);
    // the trap's middle across the lane (signed along n): from `over` past the middle on the dry side, back w toward its own side; a whip hangs from its own edge
    const inner = t.type === 'B' ? Math.min(reach, w - eT) : reach, mid = dry * (inner - w / 2), dry0 = eD - inner;
    // the trigger: a circle round the trap; as far as a run covers in the warning, never nearer than 6 m to a landing, a seam or a gate
    const cx = t.x + nx * mid, cy = t.y + ny * mid, far = Math.min(...lands.map(l => Math.hypot(l[0] - cx, l[1] - cy)), ...seams.map(l => Math.hypot(l.x - cx, l.y - cy)), ...gates.map(l => Math.hypot(l.x - cx, l.y - cy)));
    const trig = Math.min(4.3 * TELL[t.type] * 0.85, far - 3.02);
    if (dry0 < BYPASS - 0.01) { console.log('FAIL', t.id, 'dry ground', dry0 * 2, 'm'); bad++; } if (trig < Math.min(w, 2) / 2 + 0.35) { console.log('FAIL', t.id, 'trigger', trig); bad++; }
    trapRows.push([t.ix, +cx.toFixed(3), +cy.toFixed(3), zq, +ux.toFixed(4), +uy.toFixed(4), dry, +eT.toFixed(3), +eD.toFixed(3), +inner.toFixed(3), +dry0.toFixed(3), +trig.toFixed(3)]); } }
if (bad && !argv.includes('--force')) { console.log(`courses-make: ${bad} courses with problems; nothing written`); process.exit(1); }
// compact JSON: a course's tiles on few lines
const body = '{\n "v": 1,\n "note": ' + JSON.stringify(outJ.note) + ',\n "reach": ' + JSON.stringify(outJ.reach) + ',\n "lanes": ' + JSON.stringify(lanes) + ',\n "courses": {\n' + Object.keys(outJ.courses).map(id => '  ' + JSON.stringify(id) + ': {\n   "shelves": ' + JSON.stringify(outJ.courses[id].shelves) + ',\n   "catch": ' + JSON.stringify(outJ.courses[id].catch) + ',\n   "tiles": ' + JSON.stringify(outJ.courses[id].tiles) + '\n  }').join(',\n') + '\n }\n}\n';
fs.writeFileSync(path.join(HERE, 'courses.json'), body);
// the game's table: between the markers of 30e-forest-traverse.js
const J = path.join(ROOT, 'src', 'js', '30e-forest-traverse.js'), A0 = '/*<AF-COURSE-DATA>*/', A1 = '/*</AF-COURSE-DATA>*/';
const table = A0 + ' /* GENERATED by tools/forest/courses-make.js: the authored jump courses (stations [x, y, height in quarter metres, 1 = on ground that was there]; a hop: axis 0 x | 1 y, its way, the trench\'s tile row, the lane c0..c1 across, the pocket\'s side, the lips\' level, pocket and step [x, y, quarter metres]) */\nconst AF_COURSE_DATA = { reach: ' + JSON.stringify(outJ.reach) + ', courses: [\n' + metas.map(m => '  ' + JSON.stringify(m)).join(',\n') + '\n],\n  /* a trap across its lane: [ix, x, y (its middle), height in quarter metres, ux, uy (along the lane), dry side (+1 along (-uy, ux)), the lane\'s reach on its own side, on the dry side, how far past the lane\'s middle it comes, dry ground beside it, trigger radius] (tiles) */\n  traps: [\n' + trapRows.map(r => '  ' + JSON.stringify(r)).join(',\n') + '\n] };\n' + A1;
if (fs.existsSync(J)) { let s = fs.readFileSync(J, 'utf8'); const i = s.indexOf(A0), j = s.indexOf(A1); if (i >= 0 && j > i) { s = s.slice(0, i) + table + s.slice(j + A1.length); fs.writeFileSync(J, s); log('updated the course table in src/js/30e-forest-traverse.js'); } else console.log('courses-make: no course-data markers in 30e-forest-traverse.js'); }
else console.log('courses-make: src/js/30e-forest-traverse.js is not there: the table was not written');
log(`wrote tools/forest/courses.json: ${metas.length} courses, ${metas.reduce((s, m) => s + m.hops.filter(h => !h.ground).length, 0)} hops`);
