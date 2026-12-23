// (AF-hunt) Ancient Forest: the trail data a fleeing or yielding mini-boss leaves (src/js/30h2-forest-trails.js) and how the
// player finds the boss again. Node only:   node tests/_forest-hunt-trails.js
// A print every 4 m and on both sides of a gate, an arrow at each decision, per floor, kept 150 s (the pinned hunt's until
// its boss is found), the seven species kinds, old-to-new order, rediscovery by sight within 18 m or by the last print.
const { load, rig, invariants } = require('./_forest-hunt-lib.js');
let n = 0, bad = 0; const ok = (c, msg) => { n++; if (!c) { bad++; if (bad <= 60) console.log('FAIL', msg); } };
const L = load(), AF = L.AF, D = L.AF_DATA, HUNT = L.AF_HUNT, TR = L.AF_TRAILS, C = HUNT.C, T = HUNT.topo(), G = AF.graph();
const M = d => (d - 1) * 16 + 12, FAR = 1e12, near = (a, b, e) => Math.abs(a - b) <= (e || 1e-6);
const place = [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 7, calm: FAR }, { sp: 'orivane', d: 11, calm: FAR }];
const scene = (seed, o, pl) => { const R = rig(Object.assign({ L, t0: 5000000 }, o)); R.ids = R.H.force({ seed, place: pl || place }).ids; return R; };
const flee = (R, id, d) => { R.H.force({ dest: { id, d } }); const a = R.H.actor(id); R.H.damage(id, a.hp - Math.round(0.64 * a.hpMax)); return R.events('af:hunt:flee').pop(); };

/* ---- the seven kinds ---- */
{
  ok(TR.STYLE.length === 7 && TR.STYLE.every((s, i) => s.sp === i && s.name === D.bosses[i].trail && s.boss === D.bosses[i].id), 'one kind a species, named as the survey names it');
  ok(new Set(TR.STYLE.map(s => s.print)).size === 7 && new Set(TR.STYLE.map(s => s.col)).size === 7 && new Set(TR.STYLE.map(s => s.key)).size === 7 && TR.STYLE.every(s => s.cue && s.echo && /^#[0-9a-f]{6}$/.test(s.col) && /^#[0-9a-f]{6}$/.test(s.col2)), 'seven print shapes, seven colours, an echo and a text cue each: readable without colour');
  ok(TR.STYLE[0].key === 'hoof' && TR.STYLE[6].key === 'scale' && TR.STYLE[2].sound === 'chime', 'ochre hooves for Thornwake, aqua scale fans for Nacrecoil, chimes for the Cantor');
  ok(TR.C.PRINT === 2 && AF.M(TR.C.PRINT) === 4 && TR.C.KEEP === 150000, 'a print every 4 m; kept 150 s');
}

/* ---- the prints of one flight: 01 M -> O -> E -> D -> Lily Beck -> 05 H -> M ---- */
{
  const R = scene(1), id = R.ids[0], f = flee(R, id, 5), tid = f.trail, rec = R.H.trails.get(tid);
  ok(f.to === 5 && rec && rec.a === id && rec.k === 'flee' && rec.sp === 0 && rec.nodes.map(v => G.nodes[v].key).join('>') === 'AF01:M>AF01:O>AF01:E>AF01:D>AF05:H>AF05:M', 'the trail record is the route: M, O, E, D in 01, Lily Beck, H and M in 05');
  ok(JSON.stringify(rec).length < 220, `a whole trail is ${JSON.stringify(rec).length} bytes in the save, whatever its length`);
  ok(R.H.trails.points(tid, { now: R.now() }).length <= 2 && R.H.trail(id).head.s === 0, 'during the call nothing but the first print where it stands');
  /* laid as it runs: at every moment only what lies behind the boss */
  let laidOk = true, order = true, lastCount = 0;
  R.run(60000, 500, now => { const a = R.H.actor(id); if (!a || a.state !== 'fleeing') return; const pts = R.H.trails.points(tid, { now }); if (pts.some(p => p.s > a.prog + 1e-6 || p.t > now + 1e-6)) laidOk = false; if (pts.length < lastCount) laidOk = false; lastCount = pts.length; for (let i = 1; i < pts.length; i++) if (pts[i].t < pts[i - 1].t || pts[i].u <= pts[i - 1].u) order = false; });
  ok(laidOk, 'no print ahead of the boss, none unlaid'); ok(order, 'points come old to new, u rising from 0 to 1: the pulse order');
  const pts = R.H.trails.points(tid, { now: R.now() }), prints = pts.filter(p => p.k === 0), gates = pts.filter(p => p.k === 1), arrows = pts.filter(p => p.k === 2), pl = HUNT.plan({ n: rec.nodes, off: 0, v: rec.v, w: rec.w });
  ok(R.H.actor(id).state === 'hiding' && rec.endAt > 0, 'arrived: the trail is complete');
  ok(prints.length === Math.ceil(pl.len / 2) && prints.every((p, i) => near(p.s, i * 2)) && prints[0].s === 0, `a print every 4 m of the way: ${prints.length} prints over ${(pl.len * 2).toFixed(0)} m`);
  ok(prints.every((p, i) => !i || Math.hypot(p.x - prints[i - 1].x, p.y - prints[i - 1].y) <= 2.0001), 'never more than 4 m between two prints');
  const sD = pl.nodeS[3], sH = pl.nodeS[4];
  ok(gates.length === 4 && near(gates[0].s, sD - 0.75) && near(gates[1].s, sD + 0.75) && near(gates[2].s, sH - 0.75) && near(gates[3].s, sH + 0.75) && gates.map(g => g.side).join() === '-1,1,-1,1' && G.nodes[gates[0].node].key === 'AF01:D' && G.nodes[gates[3].node].key === 'AF05:H', 'a print on both sides of each gate: 01 D and 05 H');
  const dec = rec.nodes.slice(0, -1).filter(v => T.deg[v] >= 3);
  ok(arrows.length === dec.length && arrows.every((a, i) => a.node === dec[i] && near(a.s, pl.nodeS[rec.nodes.indexOf(dec[i])] + 1)), `an arrow just past each decision (${dec.map(v => G.nodes[v].key).join(', ')})`);
  ok(arrows.every(a => { const i = rec.nodes.indexOf(a.node), p = G.nodes[a.node], q = G.nodes[rec.nodes[i + 1]], want = Math.atan2(q.y - p.y, q.x - p.x); let d = Math.abs(a.a - want); if (d > Math.PI) d = 2 * Math.PI - d; return d < 0.6; }), 'each arrow points down the way taken');
  ok(arrows[0].node === M(1), 'the first arrow is at the arena it left: which exit');
  const p1 = prints[1], p2 = prints[prints.length - 1], a0 = G.nodes[M(1)], b0 = G.nodes[M(5)];
  ok(prints[0].x === a0.x && prints[0].y === a0.y && Math.hypot(p2.x - b0.x, p2.y - b0.y) <= 2 && p1.t > prints[0].t, 'from the Shell Ring to the arena of 05');
  ok(pts.every(p => p.fl === 0) && pts.every(p => typeof p.z === 'number'), 'every sample has a floor and a height');
  /* the queries the world and the maps draw from */
  const li = R.H.trails.list(R.now()); ok(li.length === 1 && li[0].id === tid && li[0].actor === id && li[0].style.key === 'hoof' && li[0].kind === 'flee' && li[0].layer === 1 && li[0].done && li[0].count === pts.length && li[0].head.s === pl.len && li[0].last.i === prints[prints.length - 1].i, 'list(): one summary a trail, with its style, head and last print');
  const box = [a0.x - 30, a0.y - 30, a0.x + 30, a0.y + 30], inBox = R.H.trails.points(tid, { now: R.now(), box }); ok(inBox.length > 5 && inBox.length < pts.length && inBox.every(p => p.x >= box[0] && p.x <= box[2] && p.y >= box[1] && p.y <= box[3]), 'points({ box }): only what is in view');
  const few = R.H.trails.points(tid, { now: R.now(), max: 16 }); ok(few.length === 16 && few[15].i === pts[pts.length - 1].i, 'points({ max }): the newest 16, for a pooled segment');
  const sp = R.H.trails.spline(rec, R.now()); ok(sp.length === rec.nodes.length && sp[0][0] === a0.x && near(sp[sp.length - 1][0], b0.x), 'spline(): the cheap line through the pads, for the big map');
  const t = R.H.trail(id); ok(t.pts.length === pts.length && t.ids.join() === tid && t.style.key === 'hoof' && t.last.i === li[0].last.i, 'hunt.trail(id): { pts, head, last }');
  /* kept 150 s after it stopped being laid */
  const endAt = rec.endAt; R.set(endAt + 149000); R.H.tick(); ok(R.H.trails.get(tid), 'still there 149 s after the arrival'); R.set(endAt + 150001); R.H.tick(); ok(!R.H.trails.get(tid) && R.events('af:hunt:trail:gone').length === 1 && R.H.trail(id).pts.length === 0, 'gone at 150 s');
  ok(!invariants(R).length, 'invariants');
}

/* ---- the pinned hunt: kept until the boss is found again ---- */
{
  const R = scene(2), id = R.ids[0]; R.H.pin(id); const f = flee(R, id, 5), tid = f.trail; R.until('af:hunt:enter', 200000, 200, p => p.id === id);
  R.run(1800000, 2000); const a = R.H.actor(id); ok(R.H.trails.get(tid) && R.H.trails.list(R.now(), id)[0].expires === Infinity, 'pinned: half an hour on, the trail is still there');
  ok(a.state === 'hiding' && a.at === 5 && !a.seen, 'and its boss still hides where the trail ends (a pinned, unfound boss does not wander off)');
  const m = G.nodes[M(5)]; const got = R.H.look({ d: 5, x: m.x + 8, y: m.y, fl: 0 }); ok(got.join() === id && R.H.actor(id).state === 'patrol' && R.H.trails.get(tid).found > 0, 'found by sight: the hold on the trail ends');
  R.run(1000, 500); ok(!R.H.trails.get(tid), 'and, 150 s long past, it goes');
  /* unpinned and unfound: after 150 s the hunt is cold, the boss simply patrols again */
  const R2 = scene(3), i2 = R2.ids[0]; flee(R2, i2, 5); const e = R2.until('af:hunt:enter', 200000, 200, p => p.id === i2); R2.run(149000, 1000); ok(R2.H.actor(i2).state === 'hiding', 'unpinned: hiding for 150 s');
  R2.run(1500, 500); ok(R2.H.actor(i2).state === 'patrol' && R2.events('af:hunt:settle').length === 1 && R2.H.actor(i2).seen && e, 'then it settles');
}

/* ---- floors: a track on a bridge is not a track on the ground under it ---- */
{
  const spine = D.passages.find(p => p.id === 'AFP04').spine, A = spine[0], B = spine[spine.length - 1];
  const geo = (ref, f) => (ref === 'AFP04' && f > 0.4 && f < 0.6 ? { x: A[0] + (B[0] - A[0]) * f, y: A[1] + (B[1] - A[1]) * f, z: 30, fl: 3 } : null);
  const R = scene(4, { geo }), id = R.ids[0], f = flee(R, id, 5), tid = f.trail; R.until('af:hunt:cross', 200000, 100, p => p.id === id); R.run(4000, 100);
  const all = R.H.trails.points(tid, { now: R.now() }), up = all.filter(p => p.fl === 3), ground = R.H.trails.points(tid, { now: R.now(), fl: 0 }), bridge = R.H.trails.points(tid, { now: R.now(), fl: 3 });
  ok(up.length >= 5 && up.every(p => p.z === 30) && ground.length === all.length - up.length && ground.every(p => p.fl === 0) && bridge.length === up.length, `the bridge's ${up.length} prints belong to floor 3; a query for the ground returns none of them`);
  const q = up[2]; ok(R.H.trails.near(q.x, q.y, 0, 1.25, R.now()) === null && R.H.trails.near(q.x, q.y, 3, 1.25, R.now()).sample.i === q.i, 'standing under the bridge print: nothing there on the ground floor; on the bridge, the print');
  ok(R.H.trails.list(R.now())[0].floors.join() === '0,3', 'the summary names the floors a trail touches');
  /* the boss itself on the bridge is not found from below */
  const R2 = scene(4, { geo }), i2 = R2.ids[0]; flee(R2, i2, 5); const r = R2.H.state().act[0].r, pl = HUNT.plan(r), tMid = r.t0 + pl.tAt(pl.legs[3].mid) * 1000; R2.set(tMid); R2.H.tick();
  const p = R2.H.pos(i2); ok(p.fl === 3 && p.ref === 'AFP04', 'on the bridge the boss is on floor 3');
  ok(R2.H.look({ d: 1, x: p.x, y: p.y + 1, fl: 0 }).length === 0 && !R2.H.actor(i2).seen, 'right under it on the ground: not found');
  ok(R2.H.look({ d: 1, x: p.x, y: p.y + 1, fl: 3 }).join() === i2 && R2.H.actor(i2).seen, 'beside it on the bridge: found');
  ok(R2.H.examine({ x: p.x, y: p.y, fl: 0 }) === null, 'and its last print cannot be examined from the wrong floor');
}

/* ---- rediscovery: within 18 m, on the same floor, with sight; or the last print ---- */
{
  const R = scene(5), id = R.ids[0]; flee(R, id, 5); R.until('af:hunt:enter', 200000, 200, p => p.id === id); const m = G.nodes[M(5)];
  ok(R.H.actor(id).state === 'hiding' && !R.H.actor(id).seen && R.H.cards().find(c => c.id === id).exact === false, 'arrived and hidden: the exact perch is not known');
  ok(R.H.look({ d: 5, x: m.x + 9.05, y: m.y, fl: 0 }).length === 0, '18.1 m away: not yet');
  ok(R.H.look({ d: 5, x: m.x + 8.95, y: m.y, fl: 1 }).length === 0, '17.9 m away on another floor: no');
  ok(R.H.look({ d: 5, x: m.x + 8.95, y: m.y, fl: 0, sees: () => false }).length === 0, '17.9 m away behind a trunk: no');
  ok(R.H.look({ d: 5, x: m.x + 8.95, y: m.y, fl: 0, sees: () => true }).join() === id, '17.9 m, same floor, in sight: found');
  const e = R.events('af:hunt:rediscover').pop(); ok(e.how === 'sight' && e.id === id && R.H.actor(id).state === 'patrol' && R.H.actor(id).seen && R.H.cards().find(c => c.id === id).exact === true, 'the perch is revealed and it patrols');
  ok(R.H.look({ d: 5, x: m.x + 5, y: m.y, fl: 0 }).length === 0 && R.events('af:hunt:rediscover').length === 1, 'looking again finds nothing new');
  /* by the last print */
  const R2 = scene(6), i2 = R2.ids[0], f2 = flee(R2, i2, 5); R2.until('af:hunt:enter', 200000, 200, p => p.id === i2);
  const pts = R2.H.trails.points(f2.trail, { now: R2.now() }), lastP = R2.H.trail(i2).last, old = pts.filter(p => p.k === 0)[10];
  ok(R2.H.examine({ x: old.x, y: old.y, fl: 0 }) === null && R2.H.actor(i2).state === 'hiding', 'an old print tells nothing new');
  ok(R2.H.examine({ x: lastP.x + 1.3, y: lastP.y, fl: 0 }) === null, 'the last print from 2.6 m: out of reach');
  const ex = R2.H.examine({ x: lastP.x + 1.2, y: lastP.y, fl: 0 }); ok(ex && ex.id === i2 && ex.trail === f2.trail && R2.H.actor(i2).state === 'patrol' && R2.events('af:hunt:rediscover').pop().how === 'print', 'examining the last print within 2.5 m finds the boss: no tracker needed');
  /* on the run: seen while in sight, lost when not; the last confirmed place is kept for the map */
  const R3 = scene(7), i3 = R3.ids[0]; flee(R3, i3, 5); R3.run(8000, 100); const p = R3.H.pos(i3);
  ok(R3.H.look({ d: 1, x: p.x + 3, y: p.y, fl: 0 }).join() === i3 && R3.H.actor(i3).seen && R3.H.actor(i3).state === 'fleeing', 'catching up with a fleeing boss: seen, still fleeing');
  R3.run(5000, 100); ok(R3.H.look({ d: 1, x: p.x + 3, y: p.y, fl: 0 }).length === 0 && !R3.H.actor(i3).seen && R3.events('af:hunt:lost').length === 1, 'it runs on out of sight: lost again');
  const c = R3.H.cards().find(q => q.id === i3); ok(c.shown === 'trail' && c.head && c.head.moving && c.lastPrint && near(c.confirmed.x, p.x) && c.cross && c.cross.from === 1 && c.cross.to === 5 && c.cross.gate === 'D' && c.cross.passage === 'AFP04' && c.cross.done === false && c.arena === null, 'its card: a moving head, the last print, the last confirmed sighting and the crossing it is making, no arena');
  const lp = R3.H.trail(i3).last, ex3 = R3.H.examine({ x: lp.x, y: lp.y, fl: 0 }); ok(ex3 && ex3.id === i3 && R3.H.actor(i3).state === 'fleeing' && near(R3.H.cards().find(q => q.id === i3).confirmed.x, lp.x), 'examining its newest print on the road confirms where it went');
  R3.until('af:hunt:enter', 200000, 200, q => q.id === i3); const c2 = R3.H.cards().find(q => q.id === i3);
  ok(c2.shown === 'search' && c2.glow && c2.glow.d === 5 && c2.glow.r > 20 && c2.sub.pad === 'M' && c2.exact === false && c2.arena === null && c2.lastPrint, 'arrived: a broad search glow over the sub-area, not the perch');
}

/* ---- a trail cut short, a trail in two stretches, a yield under a flight ---- */
{
  const R = scene(8), id = R.ids[0], f = flee(R, id, 5); R.run(15000, 100); const p = R.H.pos(id), s = R.H.actor(id).prog; R.H.kill(id);
  const rec = R.H.trails.get(f.trail), pts = R.H.trails.points(f.trail, { now: R.now() + 99999 }); ok(rec.endAt === R.now() && near(rec.end, s) && pts.every(q => q.s <= s + 1e-6) && Math.hypot(R.H.trails.head(rec, R.now() + 5000).x - p.x, R.H.trails.head(rec, R.now() + 5000).y - p.y) < 1e-6, 'killed on the road: the trail stops where it fell and grows no more');
  R.run(150500, 500); ok(!R.H.trails.get(f.trail), 'and is dropped 150 s later');
  /* a third arrival turned away at a gate: its trail goes on as a second stretch */
  const R2 = scene(9, {}, [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 5, calm: FAR }, { sp: 'orivane', d: 6, calm: FAR }]), [tw, nc, ov] = R2.ids;
  R2.H.force({ clash: true }); R2.H.damage(tw, 360); R2.until('af:hunt:clash:start', 200000, 100);
  R2.H.force({ send: { id: ov, to: 5, kind: 'flee' } }); const rp = R2.until('af:hunt:repath', 200000, 100, q => q.id === ov); R2.until('af:hunt:enter', 300000, 200, q => q.id === ov);
  const t2 = R2.H.trail(ov), segs = R2.H.trails.of(ov); ok(rp && rp.why && segs.length === 2 && segs[0].endAt > 0 && segs[0].end >= 0 && t2.ids.length === 2 && segs[1].nodes[0] === segs[0].nodes[segs[0].nodes.findIndex(v => v === rp.at)], 'turned away at the gate: one actor, two stretches, the second starting where the first stopped');
  ok(t2.pts.every((q, i) => !i || q.t >= t2.pts[i - 1].t - 1e-6), 'and the joined trail still runs old to new');
  /* draw order: the loser's trail under the flight's */
  const li = R2.H.trails.list(R2.now()), y = li.find(q => q.kind === 'yield'), fl = li.filter(q => q.kind === 'flee');
  ok(y && fl.length >= 1 && li.indexOf(y) < li.indexOf(fl[0]) && y.layer === 0 && fl[0].layer === 1 && y.id !== fl[0].id, 'list() draws a yield first, flights over it');
  ok(new Set(R2.H.state().tr.map(q => q.id)).size === R2.H.state().tr.length, 'trail ids are unique'); ok(!invariants(R2).length, 'invariants');
}

console.log(`${n} checks, ${bad} failed`); if (bad) process.exit(1); console.log('Forest hunt trails passed.');
