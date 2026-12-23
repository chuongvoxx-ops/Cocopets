// (AF-world) Ancient Forest: the world module's rules in node, on the baked ground, with the engine's hop reproduced step for
// step (20b jumpTick: z = z0 (1 - u) + 4 h u (1 - u), the walking branch's move in the mode FR.petMode() gives, FR.air each
// frame, FR.land at touch-down). Node only:   node tests/_forest-world.js
//   hops: across the open air between two shelves of a jump course, both ways, landing at the shelf's own height; onto a perch
//         a metre and more above a pad; stopped by ground too high for the hop;
//   falls: a hop into water returns the pet to its last foothold after one second (events, no heal); a foothold inside an enemy
//         zone gives way to the one before it; a fall beside a lower walkway lands on it (a catch);
//   drops: walking off the overlap patch's side is a drop onto the path below, with no fall;
//   sectors: live and awake rings round the camera, matched in / out events, a district event when the pet crosses a seam.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8');
let n = 0, bad = 0; const ok = (c, msg) => { n++; if (!c) { bad++; console.log('FAIL', msg); } return !!c; };
const ctx = { console, performance, Math, BIOMES: {}, BIOME_ORDER: ['halls'], DARK_COL: {}, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), lerp: (a, b, t) => a + (b - a) * t, reduceMotion: false, st: { lowFx: false, af: { world: { seen: 0 } } } };
const { AF, AF_TERRAIN: Q } = vm.runInNewContext(rd('30a-forest-data.js') + rd('30b-forest-core.js') + rd('30c-forest-terrain.js') + rd('30d-forest-world.js') + ';({ AF, AF_TERRAIN })', ctx);
const T = AF.terrain.get(), { MW, K, H, NOH, WK, pats } = T, QM = T.Q;
const me = { x: 306.5, y: 674.5, r: 0.3, z: 0, hp: 100, inv: 0 }, zones = [], g = { t: 0, zoom: 1, jLand: 0 }, cam = { x: 306.5, y: 674.5 };
const X = { me, g, F: { forest: {} }, M: { start: { x: 306.5, y: 674.5 } }, zones, cam, TS: () => 47, W: () => 390, H: () => 844, SK: () => 1, sx: x => x, sy: y => y, part() {}, shake() {}, sfx: {}, warmView() {} };
require('./_forest-stage-names').strict(X); const FR = AF.game.create(X), W = FR.made.world, ev = []; for (const k of ['af:fall', 'af:recover', 'af:district', 'af:sector:in', 'af:sector:out']) AF.on(k, o => ev.push([k, o]));
const DT = 1 / 60, SP = 4.3;
const tick = () => { g.t += DT; FR.update(DT); };
/* the engine's frame for a pet steered by (ux, uy): the rift module's update first, then the walk, then the hop */
function frame(ux, uy) { tick(); if (!me.ride) FR.move(me, ux * SP * DT, uy * SP * DT, FR.petMode()); const J = me.jump; if (J && !me.ride) { J.t += DT; const u = Math.min(1, J.t / J.dur); J.z = J.z0 + (J.z1 - J.z0) * u + J.h * 4 * u * (1 - u); me.z = J.z; FR.air(J, u); if (u >= 1) { me.jump = null; me.z = J.z1; if (FR.land(J)) return 'fall'; return 'land'; } } return null; }
const hop = () => { me.jump = { kind: 'hop', t: 0, dur: 0.55, h: 1.0, z: 0, z0: 0, z1: 0 }; };
const hop2 = () => { const J0 = me.jump; me.jump = { kind: 'hop', dbl: true, t: 0, dur: 0.62, h: 1.55, z: J0.z, z0: J0.z, z1: 0 }; };
const stand = k => { for (let i = 0; i < (k || 30); i++) frame(0, 0); };
/* ---- hops along a course: AF01-J1 (C > L, level shelves), then every hop of every course both ways (reported, not required: the gaps
   are the skeleton's 1.5 tiles until the measured reach sizes them) ---- */
const courses = Q.courses.map(c => ({ id: c[0], sh: c.slice(1).map(s => ({ x: s[0], y: s[1], z: s[2], ux: s[3], uy: s[4], hl: s[5], hw: s[6], slope: s[7] })) }));
function hopBetween(a, b) {   // from shelf a's lip toward shelf b: walk to the lip, hop at the edge, keep the stick forward
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d; W.place(me, a.x, a.y, a.z); me.z = 0; me.jump = null; stand(12);
  let k = 0, last = -1; while (k++ < 400) { const bx = me.x, by = me.y; frame(ux, uy); if (Math.hypot(me.x - bx, me.y - by) < 0.01) break; if (Math.hypot(me.x - b.x, me.y - b.y) < 0.5) return { res: 'walk' }; }   // walked to the lip (the edge stops a walker); where a course crosses ground at its own height the pet simply walks over
  const lip = [me.x, me.y], z0 = W.zOf(me); hop(); let res = null; k = 0; while (!res && k++ < 120) res = frame(ux, uy);
  if (res === 'fall') { const caught = W._dbg.fall && W._dbg.fall.kind === 'catch'; while (W.falling() && k++ < 400) frame(0, 0); if (!(caught && Math.hypot(me.x - b.x, me.y - b.y) <= Math.max(b.hl, b.hw) + 0.6)) return { res, gap: null, z0 }; res = 'land'; }   /* (a lower shelf that catches the pet is the hop made) */
  return { res, far: Math.hypot(me.x - lip[0], me.y - lip[1]), z0, z1: W.zOf(me), on: K[Math.floor(me.y) * MW + Math.floor(me.x)], toB: Math.hypot(me.x - b.x, me.y - b.y) <= Math.max(b.hl, b.hw) + 0.6 };
}
/* the authored courses (01, 04, 05: tools/forest/courses.json) are played by their author's own driver, pad to pad, both ways: Jump
   half a tile before each trench, at the last moment, and a tile to either side of the lane's middle */
const TL = require('./_forest-trav-lib.js'), authored = new Set(TL.courseData().courses.map(c => c.id));
{ const S = require('../tools/forest/trav-sim.js').open({}), env = { me: S.me, place: S.place, frame: S.frame, jump: S.jump, falls: () => S.world.stats.falls, zq: () => S.me.afq }; let runs = 0, good = 0;
  for (const c of TL.courseData().courses) for (const rev of [false, true]) for (const [lead, off] of [[0.5, 0], [0.1, 0], [0.5, 1], [0.5, -1]]) { const r = TL.runCourse(env, c, S.AF.pad(c.d, c.ab[0]), S.AF.pad(c.d, c.ab[1]), { rev, lead, off }); runs++; if (r.ok) good++; else console.log('FAIL', c.id, rev ? 'back' : 'out', lead, off, r.log.join('; ')); }
  ok(authored.size >= 9 && good === runs, `the ${authored.size} authored courses are crossed pad to pad, both ways, four ways of pressing each: ${good} of ${runs} runs`); }
{ let c = null; for (const q of courses) if (!c && !authored.has(q.id)) for (let i = 0; i + 1 < q.sh.length && !c; i++) if (q.sh[i].z === q.sh[i + 1].z && [q.sh[i], q.sh[i + 1]].every(s => K[Math.floor(s.y) * MW + Math.floor(s.x)] === 6)) { const t = hopBetween(q.sh[i], q.sh[i + 1]); if (t.res !== 'walk') c = { id: q.id, sh: q.sh.slice(i) }; }
  ok(!!c, 'a plain course with two level shelves' + (c ? ': ' + c.id : ''));
  const r = hopBetween(c.sh[0], c.sh[1]); ok(r.res === 'land' && r.toB && r.on === 6 && r.z1 === c.sh[1].z, `a hop crosses the open air between two level plain shelves and lands on the next at its height (${JSON.stringify(r)})`);
  const b = hopBetween(c.sh[1], c.sh[0]); ok(b.res === 'land' && b.toB && b.z1 === c.sh[0].z, 'and back');
  let made = 0, fell = 0, tried = 0, short = 0; const missed = [], walked = []; for (const c2 of courses) if (!authored.has(c2.id)) for (let i = 0; i + 1 < c2.sh.length; i++) for (const [a, bb, dir] of [[c2.sh[i], c2.sh[i + 1], '>'], [c2.sh[i + 1], c2.sh[i], '<']]) { if (K[Math.floor(a.y) * MW + Math.floor(a.x)] !== 6 || K[Math.floor(bb.y) * MW + Math.floor(bb.x)] !== 6) continue; const q = hopBetween(a, bb); if (q.res === 'walk') { walked.push(c2.id.slice(2) + ':' + i + dir); continue; } tried++; if (q.res === 'land' && q.toB) made++; else { missed.push(c2.id.slice(2) + ':' + i + dir + (q.res === 'fall' ? 'fall' : 'short') + '(' + (bb.z - a.z).toFixed(1) + 'm)'); if (q.res === 'fall') fell++; else short++; } }
  console.log('  not made by a single hop: ' + missed.join(' '));
  console.log('  walked, no hop needed (the course crosses ground at its own height): ' + (walked.join(' ') || 'none'));
  console.log(`  single hops between neighbouring shelves of the plain courses, both ways: ${made} of ${tried} land on the next shelf, ${fell} fall, ${short} come down short on their own shelf (a plain shelf course: 1.5 tiles of open air, a step's rise over a metre walked on the two sloped lips; an authored course of tools/forest/courses.json is proved by its author)`);
  ok(made > tried * 0.5, 'most skeleton hops are makeable with a single hop'); }
/* ---- a perch on a pad's rim: up by a hop, a wall to a walker ---- */
{ let found = null; for (const c of courses) { for (const s of c.sh) { const tx = Math.floor(s.x), ty = Math.floor(s.y); if (K[ty * MW + tx] !== 6) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let q = 1; q <= 5; q++) { const j = (ty + dy * q) * MW + tx + dx * q; if (K[j] >= 1 && K[j] <= 3) { const up = (H[(ty + dy * (q - 1)) * MW + tx + dx * (q - 1)] - H[j]) / QM; if (K[(ty + dy * (q - 1)) * MW + tx + dx * (q - 1)] === 6 && up >= 1.25 && up <= 1.9 && W.canStand(tx + 0.5 + dx * (q + 1.5), ty + 0.5 + dy * (q + 1.5), 0, 0.4)) found = { x: tx + 0.5 + dx * (q + 1.5), y: ty + 0.5 + dy * (q + 1.5), ux: -dx, uy: -dy, up, z: H[j] / QM }; break; } if (!WK[K[j]]) break; } if (found) break; } if (found) break; }
  if (ok(!!found, 'a shelf perched 1.25 to 1.9 m over a pad was found')) { W.place(me, found.x, found.y, null); me.z = 0; const z0 = W.zOf(me); for (let i = 0; i < 120; i++) frame(found.ux, found.uy);
    ok(W.zOf(me) < z0 + 1.01, `a walker does not climb the ${found.up} m perch (it stands at ${W.zOf(me)} m)`);
    W.place(me, found.x, found.y, null); stand(5); let k = 0; while (k++ < 200) { const bx = me.x, by = me.y; frame(found.ux, found.uy); if (Math.hypot(me.x - bx, me.y - by) < 0.01) break; } hop(); let res = null; k = 0; while (!res && k++ < 100) res = frame(found.ux, found.uy);
    ok(res === 'land' && W.zOf(me) >= z0 + 1.2 && K[Math.floor(me.y) * MW + Math.floor(me.x)] === 6, `a hop takes it (now at ${W.zOf(me)} m, from ${z0})`); } }
/* ---- too high for a hop: the foot of the tallest ledge near 05 M ---- */
{ let led = null; for (let y = 4; y < T.MH - 4 && !led; y++) for (let x = 4; x < MW - 4 && !led; x++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = y * MW + x, j = (y + dy) * MW + x + dx; if (H[i] === NOH || H[j] === NOH || H[j] - H[i] < 22 || !W.canStand(x + 0.5 - dx * 2, y + 0.5 - dy * 2, 0, 0.5)) continue; led = { x: x + 0.5 - dx * 2, y: y + 0.5 - dy * 2, ux: dx, uy: dy, up: (H[j] - H[i]) / QM }; break; }
  if (ok(!!led, 'a ledge of 5.5 m or more was found')) { W.place(me, led.x, led.y, null); me.z = 0; stand(5); const z0 = W.zOf(me); let k = 0; while (k++ < 200) { const bx = me.x, by = me.y; frame(led.ux, led.uy); if (Math.hypot(me.x - bx, me.y - by) < 0.01) break; }
    hop(); let res = null; k = 0; while (!res && k++ < 100) { res = frame(led.ux, led.uy); if (me.jump && !me.jump.dbl && me.jump.t > 0.27) hop2(); }
    ok(res === 'land' && Math.abs(W.zOf(me) - z0) <= 1, `a double jump does not climb a ${led.up} m ledge (it came down at ${W.zOf(me)} m)`); } }
/* ---- a fall: a hop into water ---- */
{ let spot = null; for (let y = 2; y < T.MH - 6 && !spot; y++) for (let x = 2; x < MW - 6 && !spot; x++) { if (!WK[K[y * MW + x]]) continue; for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { let w = 0; for (let q = 1; q <= 4; q++) if (K[(y + dy * q) * MW + x + dx * q] === 7) w++; if (w === 4 && W.canStand(x + 0.5 - dx * 2.5, y + 0.5 - dy * 2.5, 0, 0.9) && W.canStand(x + 0.5 - dx * 0.4, y + 0.5 - dy * 0.4, 0, 0.3)) { spot = { x: x + 0.5, y: y + 0.5, dx, dy }; break; } } }
  if (ok(!!spot, 'a bank with four tiles of water beyond it')) {
    W.place(me, spot.x - spot.dx * 2.5, spot.y - spot.dy * 2.5, null); me.z = 0; me.hp = 41; stand(30); const f1 = W.foothold();
    ok(f1 && Math.hypot(f1.x - me.x, f1.y - me.y) < 1e-9, 'standing on plain ground records a foothold');
    let k = 0; while (k++ < 200) { const bx = me.x, by = me.y; frame(spot.dx, spot.dy); if (Math.hypot(me.x - bx, me.y - by) < 0.01) break; }
    const edge = W.foothold(); ok(Math.hypot(edge.x - me.x, edge.y - me.y) > 0.3, 'no foothold is recorded at the water\'s edge');
    ev.length = 0; hop(); let res = null; k = 0; while (!res && k++ < 100) res = frame(spot.dx, spot.dy);
    ok(res === 'fall' && W.falling() && me.ride && ev.length === 1 && ev[0][0] === 'af:fall' && ev[0][1].to.kind === 'back', 'a hop over the water ends in the fall rule (af:fall, back to a foothold)');
    const t0 = g.t; k = 0; while (W.falling() && k++ < 300) frame(0, 0); const dt = g.t - t0;
    ok(Math.abs(dt - 1) < 0.03 && !me.ride && me.z === 0 && Math.hypot(me.x - edge.x, me.y - edge.y) < 1e-9 && me.hp === 41 && (g.petK || 1) === 1, `one second later (${dt.toFixed(2)} s) it stands on its last foothold with the health it had`);
    ok(ev.some(e => e[0] === 'af:recover' && e[1].to === 'back'), 'af:recover');
    /* the newest foothold inside an enemy's zone: the one before it */
    W.place(me, f1.x, f1.y, null); stand(30); const a = W.foothold(); for (let i = 0; i < 24; i++) frame(spot.dx, spot.dy); stand(30); const b = W.foothold();   /* (1.7 tiles on, and it stands there: footholds are noted five times a second, so a walk's own notes fall where they fall) */ ok(Math.hypot(a.x - b.x, a.y - b.y) > 1.5, 'a second foothold further on');
    k = 0; while (k++ < 200) { const bx = me.x, by = me.y; frame(spot.dx, spot.dy); if (Math.hypot(me.x - bx, me.y - by) < 0.01) break; } stand(3);
    const newest = W.foothold(); zones.push({ x: newest.x, y: newest.y, r: 1.2, own: 'enemy' }); hop(); res = null; k = 0; while (!res && k++ < 100) res = frame(spot.dx, spot.dy); k = 0; while (W.falling() && k++ < 300) frame(0, 0);
    ok(res === 'fall' && Math.hypot(me.x - newest.x, me.y - newest.y) > 1.2, `the pet is not set down inside an active hitbox (it stands ${Math.hypot(me.x - newest.x, me.y - newest.y).toFixed(1)} tiles from it)`); zones.length = 0; } }
/* ---- the overlap patch: off its side is a drop onto the path below; a fall beside a lower walkway is a catch ---- */
if (ok(pats.length >= 1, 'an overlap patch')) { const p = pats[0]; let cell = null;
  for (let y = 0; y < p.h && !cell; y++) for (let x = 0; x < p.w && !cell; x++) { if (p.hq[y * p.w + x] < 0) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, inP = nx >= 0 && ny >= 0 && nx < p.w && ny < p.h && p.hq[ny * p.w + nx] >= 0; if (!inP && H[(p.y + ny) * MW + p.x + nx] !== NOH && p.hq[y * p.w + x] - H[(p.y + ny) * MW + p.x + nx] > 12) cell = { x: p.x + x + 0.5, y: p.y + y + 0.5, dx, dy, z: p.hq[y * p.w + x] / QM, lo: H[(p.y + ny) * MW + p.x + nx] / QM }; } }
  if (ok(!!cell, 'a deck tile beside open ground far below')) { W.place(me, cell.x, cell.y, cell.z); me.z = 0; stand(3); ok(me.fl === p.fl, 'the pet stands on the patch'); const s0 = Object.assign({}, W.stats); let zmax = 0;
    for (let i = 0; i < 60; i++) { frame(cell.dx, cell.dy); zmax = Math.max(zmax, me.z); } for (let i = 0; i < 120; i++) frame(0, 0);
    ok(me.fl === 0 && W.zOf(me) < cell.z - 3 && W.stats.falls === s0.falls && W.stats.drops > s0.drops && zmax > 2 && me.z === 0, `walking off the deck's side is a drop of ${(cell.z - cell.lo)} m onto the path below (drawn ${zmax.toFixed(1)} tiles up, then down), not a fall`);
    /* a catch: the pet over nothing at deck height, a walkway below within reach */
    W.place(me, cell.x, cell.y, cell.z); stand(3); const hp = me.hp; me.afq = Math.round(cell.z * QM); ev.length = 0; W._dbg.startFall();
    ok(ev[0] && ev[0][1].to.kind === 'catch', 'a fall beside a lower walkway is caught by it'); let k = 0; while (W.falling() && k++ < 200) frame(0, 0);
    ok(!me.ride && me.fl === 0 && Math.abs(W.zOf(me) - cell.lo) <= 1.5 && me.hp === hp && k < 60, `it lands on the lower walkway in ${(k / 60).toFixed(2)} s`); } }
/* ---- sectors ---- */
{ ev.length = 0; W.place(me, 306.5, 674.5, 0); cam.x = 306.5; cam.y = 674.5; W.slow(0.2); const lv = W._dbg.lvl; let live = 0, awake = 0; for (const v of lv) { if (v === 2) live++; else if (v === 1) awake++; }
  ok(W.level(W.sectorOf(306.5, 674.5)) === 'live' && live >= 9 && awake > live && live + awake < 200, `round the camera: ${live} sectors live, ${awake} awake`);
  let before = 0; for (const v of lv) before += v;
  cam.x = 100.5; cam.y = 300.5; W.place(me, 100.5, 300.5, null); ev.length = 0; W.slow(0.2); let after = 0; for (const v of lv) after += v;
  const ins = ev.filter(e => e[0] === 'af:sector:in'), outs = ev.filter(e => e[0] === 'af:sector:out');
  ok(outs.length === before && ins.length === after && ins.length > 20 && outs.filter(e => e[1].level === 'live').length === live && W.level(W.sectorOf(306.5, 674.5)) === 'asleep' && W.level(W.sectorOf(100.5, 300.5)) === 'live', `a jump of the camera: ${outs.length} out events for the sectors left, ${ins.length} in events for the new ones`);
  ok(ev.some(e => e[0] === 'af:district' && e[1].d === 8 && e[1].from === 1), 'af:district { d: 8, from: 1 }');
  const held = W.sectorOf(400.5, 100.5); W.prewarm([{ x: 400.5, y: 100.5 }], 3); W.slow(0.2); ok(W.level(held) === 'live', 'prewarm holds a far sector live'); g.t += 4; W.slow(0.2); ok(W.level(held) === 'asleep', 'and lets it go');
  FR.destroy(); let left = 0; for (const v of lv) left += v; ok(left === 0, 'destroy puts every sector to sleep'); }
/* ---- the anchors' accessors ---- */
{ const X2 = Object.assign({}, X, { me: { x: 306.5, y: 674.5, r: 0.3, z: 0 } }), W2 = AF.game.create(X2).made.world;
  ok(W2.gates().length === 46 && W2.camps().length === 3 && W2.gather().length === 72 && W2.shelves(0).length === 3 && W2.shelves(99) === null, 'gates, camps, gather patches, shelves');
  const s0 = W2.socket(0, 0), s1 = W2.socket(0, 1); ok(s0 && s1 && s0.pad === 'A' && s1.pad === 'L' && Math.abs(s0.ux + s1.ux) < 1e-9 && Math.abs(s0.z - 5) <= 0.5 && Math.abs(s1.z - 10) <= 0.5 && s0.fl === 0, 'a Traverse pair: two sockets facing each other, each on its own ground'); }
console.log(bad ? `${bad} of ${n} checks FAILED` : `ok ${n} checks`);
process.exit(bad ? 1 : 0);
