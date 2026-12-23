// (AF-trav, W2) Ancient Forest: the pet's reliable hop and double-jump reach, MEASURED IN PLAY on the real stage.
// usage: /home/claude/work/slot.sh node tests/_forest-trav-reach.js      env: HTML, WRITE=1 (writes tools/forest/reach.json), NODE_ONLY=1
//   The forest is entered on a test build; the measurement of tools/forest/trav-reach.js (rigs of known shape stamped into a block of
//   deep forest and put back afterwards) is run by the game's own update, the real stick and the real Jump press, for every rise and
//   drop, along both axes and both diagonals: a single hop, a double jump (second press 8..28 frames after the first), a trench
//   with a floor (a gully) at every depth, and the highest ledge climbed. The same measurement is then run in node on the world
//   module with the engine's hop arithmetic (tools/forest/trav-sim.js) and must agree frame for frame: that is what lets the course
//   author and the node tests prove hops without a browser.
//   The table goes to docs/FOREST.md (W2's subsection) and, with WRITE=1, to tools/forest/reach.json, which the course author reads.
const fs = require('fs'), path = require('path');
const { measureReach } = require('../tools/forest/trav-reach.js'), SIM = require('../tools/forest/trav-sim.js');
let fails = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) fails++; return !!c; };
const OPTS = {};
function table(out) {
  const f = v => (v ? v.toFixed(2) : '  - '), L = [];
  L.push(`pet collider r ${out.r.toFixed(3)} tiles, run ${out.v} tiles/s, early-press allowance ${(out.early * 60).toFixed(0)} frames (${(out.early * out.v).toFixed(2)} tiles)`);
  L.push('single hop over open air (tiles lip to lip): rise m | reach (last-moment press) | reliable | diagonal reach | diagonal reliable');
  for (const r of out.single) L.push(`  ${String(r.dz).padStart(5)} | ${f(r.reach)} | ${f(r.reliable)} | ${f(r.reachDiag)} | ${f(r.reliableDiag)}   (frames of lead: axis ${JSON.stringify(r.axis)} diag ${JSON.stringify(r.diag)})`);
  L.push('double jump over open air: rise m | reach with the second press 8 / 16 (the top) / 22 / 28 frames after the first | reliable (any of them, half a tile early)');
  for (const r of out.double) L.push(`  ${String(r.dz).padStart(5)} | ${f(r.at[8])} / ${f(r.at[16])} / ${f(r.at[22])} / ${f(r.at[28])} | ${f(r.reliable)}`);
  L.push('a one-tile trench with a floor (a gully): lip rise m, floor depth m under the lower lip: reliable distance (the trench as a share of it)');
  let line = '', last = null; for (const q of out.gully) { if (last !== null && q.dz !== last) { L.push(line); line = ''; } last = q.dz; if (!line) line = `  rise ${String(q.dz).padStart(5)}:`; line += ` ${q.depth}: ${f(q.reliable)}${q.reliable ? ' (' + (100 / q.reliable).toFixed(0) + '%)' : ''}`; } if (line) L.push(line);
  L.push(`highest ledge climbed with no trench (pressed up to half a tile early): single hop ${out.climb.single} m, double jump ${out.climb.double} m`);
  return L.join('\n');
}
const same = (a, b) => JSON.stringify(a.single.map(r => [r.dz, r.axis, r.diag])) === JSON.stringify(b.single.map(r => [r.dz, r.axis, r.diag])) && JSON.stringify(a.double.map(r => r.at)) === JSON.stringify(b.double.map(r => r.at)) && JSON.stringify(a.gully.map(q => q.k)) === JSON.stringify(b.gully.map(q => q.k)) && JSON.stringify(a.climb) === JSON.stringify(b.climb);
function nodeRun(r) { const S = SIM.open({ r }); return measureReach({ T: S.T, me: S.me, place: S.place, frame: S.frame, jump: S.jump, falls: () => S.world.stats.falls, falling: () => S.world.falling() }, OPTS); }
const writeReach = (out, how) => { const R = { v: 1, measured: how, r: out.r, speed: out.v, earlyFrames: Math.round(out.early * 60), single: out.single, double: out.double, gully: out.gully, climb: out.climb, sizes: {} };
    for (const r of [0.27, 0.35]) { const n = nodeRun(r); R.sizes[r] = { single: n.single.map(q => ({ dz: q.dz, reliable: q.reliable, axis: q.axis })), gully: n.gully.map(q => ({ dz: q.dz, depth: q.depth, k: q.k, reliable: q.reliable })) }; }
    fs.writeFileSync(path.resolve(__dirname, '../tools/forest/reach.json'), JSON.stringify(R, null, 1) + '\n'); console.log('  wrote tools/forest/reach.json (' + how + ')'); };
/* the measurement on the real stage of an open page (T: tests/_forest-world-lib.js open(), the forest entered) */
async function reachInPlay(T) { const page = T.page;
  return page.evaluate(([src, opts]) => { const measure = (0, eval)('(' + src + ')'), P = window.__pp, G = P.arc.game, D = G._dbg, W = D.RIFT.made.world, me = D.me, st = D.stick, g = D.g;
    const home = { x: me.x, y: me.y, z: W.zOf(me) };
    const env = { T: W.T, me,
      place(x, y, z) { me.jump = null; me.ride = null; me.z = 0; me.dodge = null; me.dash = null; me.leap = null; me.push = null; me.castT = 0; me.hopDX = 0; me.hopLean = 0; me.vx = me.vy = 0; g.jLand = 0; W.place(me, x, y, z); D.cam.x = x; D.cam.y = y; },
      frame(mx, my) { if (mx || my) Object.assign(st, { id: 99, ox: 0, oy: 0, x: mx * 46, y: my * 46, t0: g.t, far: 99 }); else st.id = null; (window.__upd || G.update)(1 / 60); },
      jump() { const j0 = me.jump; G.key('jump', true); G.key('jump', false); return !!me.jump && me.jump !== j0; },
      falls: () => W.stats.falls, falling: () => W.falling() };
    const t0 = performance.now(), out = measure(env, opts); out.ms = performance.now() - t0; out.spd = null;
    /* the run speed itself, on the stage's own ground: 60 frames east from the tent */
    env.place(home.x, home.y, home.z); st.id = null; for (let i = 0; i < 30; i++) (window.__upd || G.update)(1 / 60); const x0 = me.x; for (let i = 0; i < 30; i++) env.frame(1, 0); out.spd = (me.x - x0) / 0.5; st.id = null; env.place(home.x, home.y, home.z);
    out.intro = g.intro; return out; }, [measureReach.toString(), OPTS]);
}
function judge(out, write) {
  if (out.error) { ok(false, 'measurement: ' + out.error); }
  else {
    console.log(`  measured in play in ${(out.ms / 1000).toFixed(1)} s (the block of forest at ${out.block.join(',')} was put back); run speed on the tent's ground ${out.spd.toFixed(2)} tiles/s`);
    console.log(table(out));
    ok(Math.abs(out.spd - 4.3) < 0.05, 'the pet runs at the 4.3 tiles/s the reach is quoted for');
    const flat = out.single.find(r => r.dz === 0); ok(flat && flat.reliable > 1.5 && flat.reliable < 2.4, `a flat single hop is reliable over ${flat.reliable.toFixed(2)} tiles (${(flat.reliable * 2).toFixed(1)} m) of open air`);
    const nd = nodeRun(out.r);
    ok(same(out, nd), `the node mover (the world module + the engine's hop arithmetic) gives the same frames of lead for every rig (${out.single.length} rises, ${out.double.length} double-jump rises, ${out.gully.length} gullies) at r ${out.r.toFixed(3)}`);
    if (!same(out, nd)) { console.log('--- node'); console.log(table(nd)); }
    if (write) write(out, 'in play (tests/_forest-trav-reach.js, the real stage and mover)');
  }
  return fails; }
async function main() {
  if (process.env.NODE_ONLY) { const out = nodeRun(+process.env.R || 0.3); console.log(table(out)); if (process.env.WRITE) writeReach(out, 'node (the world module with the engine\'s hop arithmetic; not yet confirmed in play)'); return; }
  const { open } = require('./_forest-world-lib');
  const T = await open({}); const { page, errors } = T;
  const t0 = Date.now(); await T.enter(); console.log(`  stage in play after ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  judge(await reachInPlay(T), process.env.WRITE ? writeReach : null);
  ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await T.browser.close(); console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
}
module.exports = { reachInPlay, judge, writeReach };
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
