// (AF-world) Ancient Forest: the region walked in the game. usage: node tests/_forest-walk.js   env: HTML, SHOTS=1, SHOTDIR
// (every headless browser through the shared lock: /home/claude/work/slot.sh node tests/_forest-walk.js)
//   1. the forest is entered at the survey tent (01 P) on a test build (tests/_forest-world-lib.js says how, until 30k lands);
//      the engine holds no fog buffers and no whole-floor minimap picture for the 656 x 704 map (what it allocates is reported);
//   2. the pet is walked from 01 P to 12 N along the graph's ground route (walk links and passages, their final centre-lines) by
//      the game's own update and the real stick: it arrives, in the time its speed gives, and no step is blocked; the ground is
//      painted as it goes (chunks drawn along the way), sectors wake and sleep round the camera;
//   3. a hop into open water: the fall rule returns the pet to its last foothold after one second, nothing healed or reset; a
//      walk off a ledge is a drop onto the lower ground, not a fall;
//   4. the frame cost of the terrain alone (the engine's own 'world' piece, standing and walking) beside a Rift stage's;
//   5. a Rift stage started afterwards is what it is on a page that never saw the forest (the same seed: the same map, the same
//      monsters, the pet moves, fog and the stage module as before).
const { open, AF, routeRefs } = require('./_forest-world-lib');
let fails = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) fails++; return !!c; };
const RIFT = ['belfry', 0], SEED = 424242;
const startRift = async (T, seed) => { await T.page.evaluate(([id, stage, seed]) => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().seals[id] = 1; P.st.dun.best = 120; window.__AF_SEED = seed; P.openMap(); P.dun.setMapTab('rift', true); P.startRift(id, stage); }, [RIFT[0], RIFT[1], seed]);
  await T.page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 400000 }); await T.page.evaluate(() => window.__pp.beginPlay()); await T.page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 60000 }); await T.frames(20); };
const riftSig = T => T.page.evaluate(async () => { const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me; let h = 0; for (let i = 0; i < D.M.G.length; i++) h = (h * 31 + D.M.G[i]) | 0;
  const mons = D.mons.map(m => m.type + (m.elite ? '*' : '')).sort().join(' '), x0 = me.x, y0 = me.y;
  const sig = { MW: D.M.MW, MH: D.M.MH, tiles: h, mons: D.mons.length, monSig: mons, start: D.M.start.x + ',' + D.M.start.y, props: D.propList.length, pots: D.pots.length, rift: !!D.F.rift, forest: !!D.F.forest, mod: !!D.RIFT && !D.RIFT.bare && !D.RIFT.made, blockedWall: D.blocked(0.5, 0.5, 0.3, 0), afq: me.afq };
  const st = D.stick; Object.assign(st, { id: 77, ox: 0, oy: 0, x: 46, y: 0, t0: D.g.t, far: 99 }); for (let i = 0; i < 40; i++) G.update(1 / 60); const dx1 = me.x - x0; st.x = -46; for (let i = 0; i < 80; i++) G.update(1 / 60); st.id = null;
  sig.moved = Math.abs(dx1) > 0.5 || Math.abs(me.x - x0 - dx1) > 0.5; D.g.prof = {}; const n = 40; for (let i = 0; i < n; i++) await new Promise(r => requestAnimationFrame(r)); sig.world = (D.g.prof.world || 0) / n; sig.frame = Object.values(D.g.prof).reduce((a, b) => a + b, 0) / n; D.g.prof = null; return sig; });
(async () => {
  const T = await open({}); const { page, errors } = T;
  /* the create hook of the test library also fixes a floor's seed when asked (the Rift comparison) */
  await page.evaluate(() => { const P = window.__pp, c0 = P.GAMES.dungeon.create; P.GAMES.dungeon.create = api => { if (window.__AF_SEED && !window.__AF_ENTER) api.def.seed = window.__AF_SEED; return c0(api); }; });
  const heap = () => page.evaluate(() => (performance.memory ? performance.memory.usedJSHeapSize : 0));
  const h0 = await heap();
  /* 1. enter */
  const t0 = Date.now(); await T.enter(); const loadMs = Date.now() - t0; await T.frames(30);
  let r = await page.evaluate(() => { const P = window.__pp, D = P.arc.game._dbg, W = D.RIFT.made.world, Tt = W.T; let pix = 0; D.chunks.forEach(cv => { pix += cv.width * cv.height; });
    return { MW: D.M.MW, MH: D.M.MH, forest: !!D.F.forest, bare: !!D.RIFT.bare, at: W.where(D.me.x, D.me.y), z: W.zOf(D.me), terrain: Tt.bytes, decode: Tt.ms, chunks: D.chunks.size, chunkPx: pix, stats: Object.assign({}, W.stats), live: Array.from(W._dbg.lvl).filter(v => v === 2).length, awake: Array.from(W._dbg.lvl).filter(v => v === 1).length, goal: D.RIFT.goal() }; });
  ok(r.MW === 656 && r.MH === 704 && r.forest && r.at.d === 1 && r.at.pad === 'P' && r.z === 0, `the forest is entered at 01 P, sea level, on the 656 x 704 map (stage ready in ${(loadMs / 1000).toFixed(1)} s${r.bare ? ', the bare composer' : ', the composer of 30k'})`);
  const h1 = await heap();
  const cells = 656 * 704, engine = cells /* explored */ + cells * 2 /* flow */, world = r.terrain + 96 * 96 * 6;
  console.log(`  memory: the world's typed arrays ${(r.terrain / 1048576).toFixed(2)} MB (kind, engine tiles, height, land, ${cells} cells; decoded once a page in ${r.decode.toFixed(0)} ms), the engine's explored + flow ${(engine / 1048576).toFixed(2)} MB, the flow window ${(96 * 96 * 6 / 1024).toFixed(0)} KB; no fog canvas, fog pixels or fog arrays (they would be ${(cells * 16 * 4 * 2 / 1048576 + cells * 8 / 1048576).toFixed(0)} MB) and no minimap picture; ground chunks held ${r.chunks} (${(r.chunkPx * 4 / 1048576).toFixed(1)} MB of canvas, the engine's cache of 40); JS heap ${(h0 / 1048576).toFixed(0)} -> ${(h1 / 1048576).toFixed(0)} MB`);
  ok(r.live > 0 && r.awake > 0 && r.live + r.awake < 150, `sectors round the camera: ${r.live} live, ${r.awake} awake of 1,804`);
  if (process.env.SHOTS) await T.shot('walk-tent');
  /* 2. the walk: 01 P -> 12 N */
  const route = routeRefs(AF.pad(1, 'P'), AF.pad(12, 'N')), len = route.reduce((s, e) => s + e.len, 0);
  console.log(`  route 01 P -> 12 N: ${route.length} edges, ${len.toFixed(0)} tiles (${(len * 2).toFixed(0)} m): ${route.map(e => e.ref.replace(/^AF/, '')).join(' ')}`);
  r = await page.evaluate(async route => { const P = window.__pp, G = P.arc.game, D = G._dbg, W = D.RIFT.made.world, me = D.me, st = D.stick, pts = [];
    for (const e of route) { const L = W.line(e.ref), q = e.rev ? L.slice().reverse() : L; for (const p of q) pts.push(p); }
    const hits0 = W.stats.petHits, tg0 = D.g.t, ch0 = W.stats.chunks, wall0 = performance.now(), ds = [], floors = new Set(), secMax = [0, 0]; let i = 1, steps = 0, stuck = 0, far = 0, slow = 0, maxZ = 0, drops0 = W.stats.drops, upd = 0;
    Object.assign(st, { id: 99, ox: 0, oy: 0, x: 0, y: 0, t0: D.g.t, far: 99 });
    while (i < pts.length && steps < 60 * 900) { const dx = pts[i][0] - me.x, dy = pts[i][1] - me.y, d = Math.hypot(dx, dy) || 1, bx = me.x, by = me.y; st.x = dx / d * 46; st.y = dy / d * 46;
      const u0 = performance.now(); G.update(1 / 60); upd += performance.now() - u0; steps++; const mv = Math.hypot(me.x - bx, me.y - by); if (mv < 0.03) { slow++; if (++stuck > 120) break; } else stuck = 0;
      while (i < pts.length && Math.hypot(pts[i][0] - me.x, pts[i][1] - me.y) < 0.4) i++;
      floors.add(me.fl | 0); if (steps % 30 === 0) { const w = W.where(me.x, me.y); if (ds[ds.length - 1] !== w.d) ds.push(w.d); let a = 0, b = 0; for (const v of W._dbg.lvl) { if (v === 2) a++; else if (v === 1) b++; } secMax[0] = Math.max(secMax[0], a); secMax[1] = Math.max(secMax[1], b); }
      if (steps % 240 === 0) { st.x = st.y = 0; await new Promise(r => requestAnimationFrame(r)); await new Promise(r => requestAnimationFrame(r)); } }
    st.id = null; const w = W.where(me.x, me.y);
    return { done: i >= pts.length, i, n: pts.length, steps, secs: D.g.t - tg0, hits: W.stats.petHits - hits0, slow, at: w, z: W.zOf(me), x: me.x, y: me.y, ds, floors: Array.from(floors), chunks: W.stats.chunks - ch0, chunkMs: W.stats.chunkMs, chunkN: W.stats.chunks, wall: performance.now() - wall0, upd: upd / steps, secMax, drops: W.stats.drops - drops0, hp: me.hp, flows: W.stats.flows, flowMs: W.stats.flowMs }; }, route);
  ok(r.done && r.at.d === 12 && r.at.pad === 'N' && r.z === 246, `walked 01 P -> 12 N with the real stick: arrived at ${r.at.d} ${r.at.pad}, ${r.z} m (${r.i} of ${r.n} waypoints)`);
  ok(r.hits === 0, `no step of the walk was blocked (${r.hits} blocked moves, ${r.slow} slow steps of ${r.steps})`);
  const straight = len / 4.3; ok(r.secs > straight * 0.97 && r.secs < straight * 1.06, `time: ${r.secs.toFixed(1)} s of game time for ${len.toFixed(0)} tiles (${straight.toFixed(1)} s at 4.3 tiles/s)`);
  ok(r.ds[0] === 1 && r.ds[r.ds.length - 1] === 12 && r.ds.length >= 4, `districts crossed: ${r.ds.join(' > ')}`);
  ok(r.chunks > 100, `the ground was painted along the way: ${r.chunks} chunks, ${(r.chunkMs / r.chunkN).toFixed(2)} ms a chunk`);
  console.log(`  update ${r.upd.toFixed(3)} ms a step in travel (the whole engine update, the forest's flow window ${(r.flowMs / Math.max(1, r.flows)).toFixed(3)} ms a rebuild, four a second); sectors at most ${r.secMax[0]} live + ${r.secMax[1]} awake; floors stood on: ${r.floors.join(',')}; ${(r.wall / 1000).toFixed(1)} s of wall clock`);
  if (process.env.SHOTS) { await T.frames(30); await T.shot('walk-crown'); }
  /* 3a. a drop: off a ledge onto lower ground is walked, and is no fall. 3b. a hop into open water: the fall rule */
  r = await page.evaluate(async () => { const P = window.__pp, G = P.arc.game, D = G._dbg, W = D.RIFT.made.world, me = D.me, st = D.stick, Tt = W.T, MW = Tt.MW, K = Tt.K, H = Tt.H, out = {};
    const run = n => { for (let i = 0; i < n; i++) G.update(1 / 60); };
    /* a ledge: a walkable tile whose eastern or southern neighbour is walkable ground more than 1.5 m lower, with room on both */
    let led = null; for (let y = 4; y < Tt.MH - 4 && !led; y++) for (let x = 4; x < MW - 4 && !led; x++) for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const i = y * MW + x, j = (y + dy) * MW + x + dx; if (H[i] === Tt.NOH || H[j] === Tt.NOH || H[i] - H[j] < 7 || H[i] - H[j] > 40) continue;
      if (W.canStand(x + 0.5 - dx * 1.2, y + 0.5 - dy * 1.2, 0, 0.4) && W.canStand(x + 0.5 + dx * 1.6, y + 0.5 + dy * 1.6, 0, 0.4) && Math.abs(H[(y - dy) * MW + x - dx] - H[i]) <= 4 && Math.abs(H[(y + 2 * dy) * MW + x + 2 * dx] - H[j]) <= 4) { led = { x: x + 0.5 - dx * 1.2, y: y + 0.5 - dy * 1.2, dx, dy, hi: H[i] / 4, lo: H[j] / 4 }; break; } }
    out.ledge = led;
    if (led) { W.place(me, led.x, led.y, led.hi); me.z = 0; run(20); const f0 = W.stats.falls, d0 = W.stats.drops; Object.assign(st, { id: 98, ox: 0, oy: 0, x: led.dx * 46, y: led.dy * 46, t0: D.g.t, far: 99 }); let zmax = 0; for (let i = 0; i < 70 && W.stats.drops === d0; i++) G.update(1 / 60); for (let i = 0; i < 6; i++) { G.update(1 / 60); zmax = Math.max(zmax, me.z || 0); } st.id = null; for (let i = 0; i < 40; i++) { G.update(1 / 60); zmax = Math.max(zmax, me.z || 0); }
      out.drop = { z: W.zOf(me), zmax, falls: W.stats.falls - f0, drops: W.stats.drops - d0, zEnd: me.z, ride: !!me.ride };
      /* and back: the ledge is a wall from below */
      const bx = me.x, by = me.y; Object.assign(st, { id: 98, ox: 0, oy: 0, x: -led.dx * 46, y: -led.dy * 46, t0: D.g.t, far: 99 }); run(90); st.id = null; out.back = { z: W.zOf(me), moved: Math.hypot(me.x - bx, me.y - by) }; }
    /* water: a standable bank with three tiles of water beyond it */
    let spot = null; for (let y = 2; y < Tt.MH - 6 && !spot; y++) for (let x = 2; x < MW - 6 && !spot; x++) { if (!Tt.WK[K[y * MW + x]]) continue; for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { let w = 0; for (let q = 1; q <= 4; q++) if (K[(y + dy * q) * MW + x + dx * q] === 7) w++; if (w === 4 && W.canStand(x + 0.5 - dx * 1.5, y + 0.5 - dy * 1.5, 0, 0.9) && W.canStand(x + 0.5, y + 0.5, 0, 0.3)) { spot = { x: x + 0.5, y: y + 0.5, dx, dy }; break; } } }
    out.spot = spot; if (!spot) return out;
    W.place(me, spot.x - spot.dx * 1.5, spot.y - spot.dy * 1.5, null); me.z = 0; me.hp = Math.round(D.ST.hp * 0.5); me.mp = 7; D.g.cdS = 3; run(30);
    const hp0 = me.hp, mp0 = me.mp, f0 = W.stats.falls, cd0 = D.g.cdS; out.before = { x: me.x, y: me.y };
    Object.assign(st, { id: 97, ox: 0, oy: 0, x: spot.dx * 46, y: spot.dy * 46, t0: D.g.t, far: 99 }); let k = 0; while (k++ < 60 && Math.hypot(me.x - spot.x, me.y - spot.y) > 0.25) G.update(1 / 60);
    out.foothold = W.foothold(); G.key('jump', true); let air = 0, tFall = -1, tBack = -1, over = null; const t0 = D.g.t;
    for (let i = 0; i < 200; i++) { G.update(1 / 60); if (me.jump) air++; if (W.falling() && tFall < 0) { tFall = D.g.t - t0; over = { x: me.x, y: me.y, kind: K[Math.floor(me.y) * MW + Math.floor(me.x)] }; st.id = null; } if (tFall >= 0 && !W.falling() && tBack < 0) { tBack = D.g.t - t0; break; } }
    st.id = null; out.fall = { falls: W.stats.falls - f0, air, tFall, tBack, over, x: me.x, y: me.y, hp: me.hp, hp0, mp: me.mp, mp0, cd: D.g.cdS, cd0, ride: !!me.ride, z: me.z, dead: me.dead, petK: D.g.petK || 1 };
    await new Promise(r => requestAnimationFrame(r)); return out; });
  if (ok(!!r.ledge, `a ledge to walk off was found (${r.ledge ? r.ledge.hi + ' m over ' + r.ledge.lo + ' m' : 'none'})`)) {
    ok(Math.abs(r.drop.z - r.ledge.lo) <= 1 && r.drop.z < r.ledge.hi - 1 && r.drop.falls === 0 && r.drop.drops >= 1 && r.drop.zmax > 0.3 && r.drop.zEnd === 0 && !r.drop.ride, `walking off it is a drop onto the lower ground, drawn as a fall of ${r.drop.zmax.toFixed(2)} tiles, and not the fall rule`);
    ok(r.back.z < r.ledge.hi - 1 && r.back.moved < 2.5, `from below the ledge is a wall (the pet pushed at it for 1.5 s and stayed at ${r.back.z} m, ${r.back.moved.toFixed(2)} tiles moved)`); }
  if (ok(!!r.spot && !!r.fall, 'a bank with open water beyond it was found')) { const f = r.fall, fh = r.foothold;
    ok(f.falls === 1 && f.over && f.over.kind === 7 && f.air > 20, `a hop from the bank came down over water (${f.air} steps in the air) and the fall rule took the pet`);
    ok(fh && Math.hypot(f.x - fh.x, f.y - fh.y) < 0.01 && !f.ride && f.z === 0 && !f.dead && f.petK === 1, `it is back on its last stable foothold (${fh ? fh.x.toFixed(2) + ',' + fh.y.toFixed(2) : '?'}), on its feet`);
    ok(Math.abs((f.tBack - f.tFall) - 1) < 0.05, `after ${(f.tBack - f.tFall).toFixed(2)} s of recovery`);
    ok(f.hp === f.hp0 && f.mp === f.mp0 && f.cd < f.cd0 && f.cd > f.cd0 - 3, `nothing healed or reset: health ${f.hp}/${f.hp0}, magic ${f.mp}/${f.mp0}, a cooldown still running`); }
  /* 4. the frame cost of the terrain alone: standing, then walking a pad to and fro (new ground every few frames) */
  await T.enter({ x: AF.pad(5, 'M').x, y: AF.pad(5, 'M').y }); await T.frames(60);
  const cost = await page.evaluate(async () => { const P = window.__pp, G = P.arc.game, D = G._dbg, W = D.RIFT.made.world, st = D.stick, raf = () => new Promise(r => requestAnimationFrame(r)), out = {};
    for (const mode of ['stand', 'walk']) { if (mode === 'walk') Object.assign(st, { id: 96, ox: 0, oy: 0, x: 46, y: 0, t0: D.g.t, far: 99 }); await raf(); await raf(); D.g.prof = {}; const n = 90, c0 = W.stats.chunks, m0 = W.stats.chunkMs, t0 = performance.now();
      for (let i = 0; i < n; i++) { if (mode === 'walk' && i % 45 === 44) st.x = -st.x; await raf(); } const Pp = D.g.prof; D.g.prof = null;
      out[mode] = { world: (Pp.world || 0) / n, ground: (Pp.ground || 0) / n, ents: (Pp.ents || 0) / n, overlay: (Pp.overlay || 0) / n, hud: (Pp.hud || 0) / n, frame: Object.values(Pp).reduce((a, b) => a + b, 0) / n, interval: (performance.now() - t0) / n, chunks: W.stats.chunks - c0, chunkMs: W.stats.chunkMs - m0 }; }
    st.id = null; const t1 = performance.now(); for (let i = 0; i < 200; i++) W._dbg.sectorTick(); out.sectorTick = (performance.now() - t1) / 200; return out; });
  console.log(`  terrain alone (software GL here: relative numbers), ms a frame: standing: world ${cost.stand.world.toFixed(2)}, the whole draw ${cost.stand.frame.toFixed(2)}; walking: world ${cost.walk.world.toFixed(2)} (with ${cost.walk.chunks} chunks painted, ${(cost.walk.chunkMs / Math.max(1, cost.walk.chunks)).toFixed(2)} ms each), the whole draw ${cost.walk.frame.toFixed(2)}; a sector pass ${cost.sectorTick.toFixed(3)} ms (five a second)`);
  if (process.env.SHOTS) await T.shot('walk-05M');
  /* 5. a Rift stage afterwards, and the same stage on a page that never entered the forest */
  await T.leave(); await startRift(T, SEED); const after = await riftSig(T); await T.leave();
  const errsA = errors.slice(); await T.browser.close();
  const T2 = await open({}); await T2.page.evaluate(() => { const P = window.__pp, c0 = P.GAMES.dungeon.create; P.GAMES.dungeon.create = api => { if (window.__AF_SEED) api.def.seed = window.__AF_SEED; return c0(api); }; });
  await startRift(T2, SEED); const fresh = await riftSig(T2); await T2.leave(); const errsB = T2.errors.slice(); await T2.browser.close();
  ok(after.rift && !after.forest && after.mod && after.afq === undefined && after.blockedWall === true && after.moved, 'a Rift stage after the forest: its own module, its own collision, the pet moves, nothing of the forest on the pet');
  if (!ok(after.MW === fresh.MW && after.MH === fresh.MH && after.tiles === fresh.tiles && after.start === fresh.start && after.props === fresh.props && after.pots === fresh.pots && after.mons === fresh.mons, `and it is the stage a fresh page makes from the same seed: ${after.MW} x ${after.MH} tiles, the same map, start, ${after.props} props, ${after.pots} pots and ${after.mons} monsters (their kinds are the stage's own roll, outside the seed)`)) console.log('  after', JSON.stringify(after), '\n  fresh', JSON.stringify(fresh));
  console.log(`  the Rift stage's own 'world' piece ${after.world.toFixed(2)} ms a frame after the forest, ${fresh.world.toFixed(2)} on a fresh page (whole draw ${after.frame.toFixed(2)} / ${fresh.frame.toFixed(2)}); the forest's: ${cost.stand.world.toFixed(2)} standing, ${cost.walk.world.toFixed(2)} walking`);
  ok(errsA.length === 0 && errsB.length === 0, `no page errors (${errsA.concat(errsB).slice(0, 3).join(' | ')})`);
  console.log(fails ? `${fails} FAILED` : 'ALL OK'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL (threw)', e.message.split('\n').slice(0, 4).join(' | ')); process.exit(2); });
