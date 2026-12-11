// v484 XP: Rift 12's three puzzle sections played in the real game with their real controls (the pet standing at each control):
//   COFFIN  the authoring solution on the plinths and the anchor socket, the preview of both changes, an anchored district refusing,
//           Undo / Reset, the stair, the walked route on the map's own tiles (flood fill), the leech's tether on the eye seal, both
//           seals, the return threshold, seals persisting while the model is adjusted, the recall before a district moves, the doors;
//   ORRERY  inspection, lifting / placing / swapping / sending home / recalling, links lit and broken (the missing resource named),
//           small loops, all four rotations of the cycle, the guards before closing, the last defence, a tether pausing a socket;
//   FUNERAL the demonstration, programming at the pads, every wrong order rehearsed harmlessly with its own failure, the gate, real
//           executions failing on each beat in turn and retried (the same two mites, the plan kept, the star back at the source),
//           the delayed blast on the firing position, the safe delivery, success.
// The game is stepped by hand in fixed 1/30 s steps (a real frame drawn every 1.5 s of game time, so the 2D drawing runs too).
// HTML=/home/claude/work/xp/test-xp.html node tests/_xp-stages.js [coffin|orrery|funeral]   (env GL=1: with the GPU painter)
const { open } = require('/home/claude/work/xc/enter.js');
const html = process.env.HTML || 'test.html', only = process.argv[2] || '';
let fails = 0; const ok = (c, s, x) => { console.log((c ? 'ok   ' : 'FAIL ') + s + (x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) fails++; };
(async () => {
  const T = await open({ html, gl: process.env.GL ? true : undefined }); const { page, errors } = T, M = T.M;
  await M(() => { window.__pp.st.dun.god = false; });
  const setup = () => M(() => { const P = window.__pp, DT = 1 / 30, D = () => P.arc.game._dbg, X = { minHp: 1 };
    const step = async (secs, each, until) => { const n = Math.ceil(secs / DT); for (let i = 0; i < n; i++) { const d = D(); if (d.me && !d.me.dead) { d.me.hp = d.ST.hp; d.me.mp = 999; d.me.inv = 0; } if (each) each(i); P.arc.t += DT; P.arc.game.update(DT); { const d2 = D(); if (d2.me) X.minHp = Math.min(X.minHp, d2.me.dead ? 0 : d2.me.hp / d2.ST.hp); } if (until && until()) return true; if (i % 45 === 44) await new Promise(r => requestAnimationFrame(r)); } return false; };
    const at = (x, y) => { const d = D(); d.me.x = x; d.me.y = y; d.me.vx = d.me.vy = 0; d.me.push = null; };
    const stand = (s, secs, until) => step(secs || 3, () => at(s.x + 0.1, s.y + 0.35), until);
    const kill = list => { for (const m of list) if (!m.dead) { m.guardFn = null; D().hitMon(m, 1e9, { flat: true }); } };
    const quiet = () => { for (const m of D().mons) if (!m.dead) { m.cd = 5; m.aggro = false; } };
    // flood fill over the map's own walkable tiles from a world point
    const flood = (x, y) => { const Mm = D().M, G = Mm.G, W = Mm.MW, H = Mm.MH, seen = new Uint8Array(W * H), Q = [Math.floor(y) * W + Math.floor(x)]; const okT = i => G[i] === 1 || G[i] === 5; if (!okT(Q[0])) return { has: () => false, n: 0 }; seen[Q[0]] = 1; let n = 0;
      while (Q.length) { const i = Q.pop(); n++; const cx = i % W, cy = (i - cx) / W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const j = ny * W + nx; if (!seen[j] && okT(j)) { seen[j] = 1; Q.push(j); } } }
      return { has: (px, py) => !!seen[Math.floor(py) * W + Math.floor(px)], n }; };
    const away = () => { const m = D().RIFT.self.mod, c = m.C0 || { x: m.cof.x, y: m.cof.y1 + 0.2 }; return step(0.3, () => at(c.x + 3, c.y + 3)); };
    Object.assign(X, { step, at, stand, kill, quiet, flood, away, D, mod: () => D().RIFT.self.mod, CATH: () => D().RIFT.self.amb.CATH, DT }); window.__xp = X; });
  let r;
  /* ======================= THE CITY INSIDE THE COFFIN ======================= */
  if (!only || only === 'coffin') { await T.stage(1) /* v485 YC: stage 1 of the nine (was 0) */; await setup(); await M(() => window.__xp.step(1.6));
    r = await M(() => { const { D, mod } = window.__xp, m = mod(), S = m.S; return { mons: D().mons.filter(q => !q.dead).map(q => q.type).sort().join(), ends: Object.values(S.st.rot).join(''), anchor: S.st.anchor, where: S.where, stations: m.stations.length, wins: m.wins.map(w => w.d).join(), blds: m.blds.length, goal: D().RIFT.goal() }; });
    ok(r.mons === 'choirlessmouth,paradoxmite,paradoxmite,unbornpilgrim', 'the gallery is guarded by two mites, a mouth and a pilgrim', r.mons);
    ok(r.ends === '0000' && r.anchor === null && r.where === 'gallery' && r.wins === 'NW,NE,SE,SW' && /guards/.test(r.goal), 'all four districts start north-and-east, nothing anchored; four windows (NW, NE, SE, SW); the goal names the guards', r);
    r = await M(async () => { const { stand, quiet, mod } = window.__xp, m = mod(); quiet(); await stand(m.ST.turn.NE, 1.6, null); return { turns: m.S.turns, pv: m.S.pv }; });
    ok(r.turns === 0 && !r.pv, 'the model cannot be worked while the guards live (no preview, no turn)', r);
    await M(() => { const { kill, mod } = window.__xp; kill(mod().guards); }); await M(() => window.__xp.step(0.6));
    // the authoring solution with the real controls
    r = await M(async () => { const { stand, step, at, mod, D } = window.__xp, m = mod(), S = m.S; let pv = null; const out = {};
      await step(4, () => { at(m.ST.turn.NE.x + 0.1, m.ST.turn.NE.y + 0.35); if (S.pv && !pv) pv = { kind: S.pv.kind, d: S.pv.d, also: S.pv.also, ok: S.pv.ok }; }, () => S.turns === 1); out.pv = pv; out.a = Object.assign({}, S.st.rot); out.tgt = Object.assign({}, S.tgt);
      await stand(m.ST.anchor.NE, 3, () => S.st.anchor === 'NE'); out.anchor = S.st.anchor;
      let pv2 = null; await step(2.2, () => { at(m.ST.turn.NE.x + 0.1, m.ST.turn.NE.y + 0.35); if (S.pv) pv2 = { ok: S.pv.ok, why: S.pv.why }; }); out.refused = { turns: S.turns, pv2 };
      await stand(m.ST.turn.NW, 8, () => S.turns === 3); out.b = Object.assign({}, S.st.rot); out.turns = S.turns; out.hist = S.hist.length; await step(1.2, () => at(m.cof.x, m.cof.y1 + 3));
      const C = m.CS.CITY; out.lit = C.lit(S.st); out.solved = C.solved(S.st); out.ang = Object.assign({}, S.ang); out.goal = D().RIFT.goal(); return out; });
    ok(r.pv && r.pv.kind === 'turn' && r.pv.d === 'NE' && r.pv.also === 'SE' && r.pv.ok, 'standing at the NE plinth previews BOTH changes (NE and its next, SE) before anything turns', r.pv);
    ok(r.a.NE === 1 && r.a.SE === 3 && r.a.NW === 0 && r.a.SW === 0 && r.tgt.NE === 1 && r.tgt.SE === -1, 'holding still turns NE clockwise and SE counter-clockwise (the windows\' districts turn the same way)', { rot: r.a, shown: r.tgt });
    ok(r.anchor === 'NE', 'the anchor socket latches the Resonance anchor on NE');
    ok(r.refused.turns === 1 && r.refused.pv2 && r.refused.pv2.ok === false && r.refused.pv2.why === 'anchored', 'an anchored district is not turned from its own plinth (the preview says ANCHORED)', r.refused);
    ok(r.b.NW === 2 && r.b.NE === 1 && r.b.SE === 3 && r.b.SW === 0 && r.turns === 3, 'two turns at the NW plinth (standing on: it repeats) turn NW alone: NE is held', r.b);
    ok(r.solved && r.lit === 5 && /joints lit 5\/5/.test(r.goal), 'the authoring solution on the real controls joins the whole route: five joints lit', { lit: r.lit, goal: r.goal });
    ok(Math.abs(r.ang.NW - 2) < 0.05 && Math.abs(r.ang.NE - 1) < 0.05 && Math.abs(r.ang.SE + 1) < 0.05, 'the model and the windows have finished turning to the same arrangement', r.ang);
    // Undo and Reset
    r = await M(async () => { const { stand, step, at, mod } = window.__xp, m = mod(), S = m.S, C = m.CS.CITY, out = {}; const h0 = S.hist.length;
      await stand(m.ST.undo, 3, () => S.hist.length === h0 - 1); out.undo = C.key(S.st); await step(0.4, () => at(m.cof.x, m.cof.y1 + 3));
      await stand(m.ST.turn.NW, 4, () => C.solved(S.st)); out.redo = C.solved(S.st); await step(0.4, () => at(m.cof.x, m.cof.y1 + 3));
      await stand(m.ST.reset, 3, () => C.key(S.st) === C.key(C.fresh())); out.reset = C.key(S.st); out.afterReset = S.hist.length; await step(0.4, () => at(m.cof.x, m.cof.y1 + 3));
      await stand(m.ST.undo, 3, () => C.solved(S.st)); out.back = C.key(S.st); out.solved = C.solved(S.st); await step(1.0, () => at(m.cof.x, m.cof.y1 + 3)); return out; });
    ok(r.undo === '1130NE' && r.redo, 'Undo takes back one action exactly (NW one turn back, anchor kept); the turn can be made again', r);
    ok(r.reset === '0000-' && r.solved && r.back === '2130NE', 'Reset returns the start state; Undo after Reset restores the arrangement it replaced', r);
    // the stair, the city, the walked route on the map's own tiles
    r = await M(async () => { const { stand, step, flood, mod, D } = window.__xp, m = mod(), S = m.S, out = {}; out.openBefore = S.open;
      await stand(m.ST.stair, 5, () => S.where === 'city'); await step(0.5); out.where = S.where; out.open = S.open; out.me = [+D().me.x.toFixed(1), +D().me.y.toFixed(1)]; out.arrive = [m.arrive.x, m.arrive.y];
      out.sw = m.packSW.map(q => q.type).sort().join(); out.se = m.packSE.map(q => q.type).sort().join();
      const F = flood(m.arrive.x, m.arrive.y); out.reach = { bell: F.has(m.sealBell.x, m.sealBell.y), eye: F.has(m.sealEye.x, m.sealEye.y), doorFront: F.has(m.doorsT[1].x - 1, m.doorsT[1].y), beyondDoors: F.has(m.E.x, m.E.y), back: F.has(m.back.x, m.back.y), gallery: F.has(m.cof.x, m.cof.y1 + 2) };
      return out; });
    ok(!r.openBefore && r.open && r.where === 'city' && Math.hypot(r.me[0] - r.arrive[0], r.me[1] - r.arrive[1]) < 1.5, 'confirming at the coffin\'s foot opens the stair; the party comes out in the city at its entrance', r);
    ok(r.sw === 'coffinrunner,paradoxmite,paradoxmite,paradoxmite' && r.se === 'choirlessmouth,paradoxmite,paradoxmite,worldleech', 'a runner and three mites guard the bell seal; a leech, a mouth and two mites the open-eye seal', { sw: r.sw, se: r.se });
    ok(r.reach.bell && r.reach.eye && r.reach.doorFront && r.reach.back && !r.reach.beyondDoors && !r.reach.gallery, 'the assembled route is walkable on the real tiles: entrance -> bell seal -> eye seal -> the cathedral doors (still shut); the city and the gallery are separate rooms', r.reach);
    // the leech tethers the eye seal: suppressed until it is down; the bell seal is free
    r = await M(async () => { const { stand, step, kill, mod, D } = window.__xp, m = mod(), S = m.S, out = {}; const lee = m.packSE.find(q => q.type === 'worldleech');
      await step(10, () => { window.__xp.at(m.sealEye.x + 2.2, m.sealEye.y + 1.2); for (const q of D().mons) if (!q.dead && q !== lee) q.cd = 5; }, () => lee.tether === m.sealEye); out.tether = lee.tether === m.sealEye; out.supp = window.__xp.CATH().suppressed(m.sealEye);
      await stand(m.sealEye, 2, () => S.seals.eye); out.eyeWhileTethered = S.seals.eye; await stand(m.sealBell, 3, () => S.seals.bell); out.bell = S.seals.bell;
      kill([lee]); await step(0.5); out.suppAfter = window.__xp.CATH().suppressed(m.sealEye); await stand(m.sealEye, 3, () => S.seals.eye); out.eye = S.seals.eye; out.doors = S.doors; return out; });
    ok(r.tether && r.supp && !r.eyeWhileTethered, 'the leech tethers the open-eye seal: it cannot be taken while the tether holds', r);
    ok(r.bell && !r.suppAfter && r.eye && !r.doors, 'the bell seal is taken; with the leech down the open-eye seal too; the doors wait for the districts to be cleared', r);
    // the return threshold; seals persist while the model is adjusted; the route changes with the model; the recall before a district moves
    r = await M(async () => { const { stand, step, flood, at, mod, D } = window.__xp, m = mod(), S = m.S, C = m.CS.CITY, out = {};
      await stand(m.ST.back, 3, () => S.where === 'gallery'); await step(0.3); out.where = S.where; out.near = Math.hypot(D().me.x - m.stairP.x, D().me.y - m.stairP.y) < 2.6;
      await stand(m.ST.turn.SW, 4, () => S.st.rot.SW === 1); await step(0.9, () => at(m.cof.x, m.cof.y1 + 3)); out.rot = C.key(S.st); out.seals = Object.assign({}, S.seals); out.lit = C.lit(S.st);
      let F = flood(m.arrive.x, m.arrive.y); out.broken = { bell: F.has(m.sealBell.x, m.sealBell.y), eye: F.has(m.sealEye.x, m.sealEye.y) };
      const onStreet = D().mons.filter(q => !q.dead && q.cathD).every(q => { const t = D().M.G[Math.floor(q.y) * D().M.MW + Math.floor(q.x)]; return t === 1 || t === 5; }); out.monsOnStreet = onStreet;
      await stand(m.ST.undo, 3, () => C.solved(S.st)); await step(0.9, () => at(m.cof.x, m.cof.y1 + 3)); F = flood(m.arrive.x, m.arrive.y); out.mended = F.has(m.sealEye.x, m.sealEye.y);
      // down again, then a district is turned (as only the gallery's controls can): the party is recalled first
      await stand(m.ST.stair, 5, () => S.where === 'city'); await step(0.4); const rc0 = S.recalls; at(m.DC.SW.x, m.DC.SW.y + 1); const was = S.where; m.turn('SW'); out.recall = { was, now: S.where, recalls: S.recalls - rc0, inGallery: D().me.y > m.cof.y0 - 3 && D().me.x < 45 }; await step(0.9);
      m.undo(); await step(0.9); out.solved = C.solved(S.st); out.seals2 = Object.assign({}, S.seals); return out; });
    ok(r.where === 'gallery' && r.near, 'the return threshold brings the party back beside the stair', r.where);
    ok(r.seals.bell && r.seals.eye && r.rot === '1131NE' && r.lit < 5 && !r.broken.bell && r.monsOnStreet && r.mended, 'adjusting the model keeps the collected seals; a turned district breaks the walked route (and mends it when undone); its monsters stay on its streets', r);
    ok(r.recall.was === 'city' && r.recall.now === 'gallery' && r.recall.recalls === 1 && r.recall.inGallery && r.solved, 'a district never moves under the party: it is recalled to the gallery before the turn', r.recall);
    r = await M(async () => { const { step, kill, mod, D } = window.__xp, m = mod(), S = m.S, out = {}; kill(m.packSW); await step(0.5); out.afterSW = S.doors; kill(m.packSE); await step(1.2); out.doors = S.doors; out.done = D().RIFT.done; out.exit = !!D().RIFT.exit;
      const F = window.__xp.flood(m.arrive.x, m.arrive.y); out.toExit = F.has(m.E.x, m.E.y); out.goal = D().RIFT.goal(); return out; });
    ok(!r.afterSW && r.doors && r.done && r.exit && r.toExit, 'both seals and both districts clear: the cathedral doors open and the street runs on to the exit', r);
    await M(() => new Promise(q => requestAnimationFrame(() => requestAnimationFrame(q)))); }
  /* ======================= THE ORRERY OF STILLBORN WORLDS ======================= */
  if (!only || only === 'orrery') { await T.stage(4) /* v485 YC: stage 4 of the nine (was 2) */; await setup(); await M(() => window.__xp.step(1.6));
    r = await M(() => { const { D, mod } = window.__xp, m = mod(), S = m.S; return { a: m.packA.map(q => q.type).sort().join(), b: m.packB.map(q => q.type).sort().join(), plinths: m.plinths.map(p => p.id).join(), slots: S.slots, sockets: m.sockets.length, known: Object.keys(S.known).length,
      cw: m.sockets.map(s => s.name).join(' > '), sockR: m.sockets.map(s => +Math.hypot(s.x - m.C0.x, s.y - m.C0.y).toFixed(1)).join() }; });
    ok(r.a === 'choirlessmouth,choirlessmouth,worldleech,worldleech' && r.b === 'coffinrunner,paradoxmite,paradoxmite,unbornpilgrim', 'two leeches and two mouths guard the inspection side; a runner, a pilgrim and two mites the storage side', { a: r.a, b: r.b });
    ok(r.plinths === 'cinder,maw,prism,tide,crown,seed' && r.slots.every(s => s === null) && r.sockets === 4 && r.known === 0 && r.cw === 'north-east > south-east > south-west > north-west', 'six worlds on their plinths, four empty sockets in clockwise order, nothing known yet', r);
    // a leech tethers a plinth: that interaction is suppressed (nothing is lost); inspection still works
    r = await M(async () => { const { step, stand, at, mod, D } = window.__xp, m = mod(), S = m.S, out = {}; const lee = m.packA.filter(q => q.type === 'worldleech');
      await step(12, () => { at(m.C0.x - 9, m.C0.y + 6); for (const q of D().mons) if (!q.dead && q.type !== 'worldleech') q.cd = 5; }, () => lee.some(q => q.tether)); const L = lee.find(q => q.tether), o = L && L.tether, p = m.plinths.find(q => q.obj === o); out.tethered = !!p; if (!p) return out; out.id = p.id;
      await stand(p.obj, 2.2, () => S.carry); out.carry = S.carry; out.known = !!S.known[p.id]; out.pos = S.pos[p.id].at; return out; });
    ok(r.tethered && r.carry === null && r.pos === 'plinth', 'a leech\'s tether on a plinth suppresses lifting its world (the world stays where it was)', r);
    ok(r.known, 'standing by that world still plays its demonstration: the fact is recorded');
    // every rotation of the cycle is complete in the live stage (placed with the stage's own functions; the guards still live, so it does not close)
    r = await M(async () => { const { step, mod } = window.__xp, m = mod(), S = m.S, cyc = ['cinder', 'tide', 'prism', 'seed'], out = []; for (let k = 0; k < 4; k++) { m.recallAll(); for (let i = 0; i < 4; i++) { const id = cyc[(i + k) % 4]; m.lift(id, {}); m.place(i); } out.push({ slots: S.slots.join('>'), complete: S.st.complete, lit: S.st.lit, closed: S.closed }); await step(0.2); } m.recallAll(); await step(1.2); return { out, slots: S.slots, at: Object.values(S.pos).map(p => p.at).join() }; });
    ok(r.out.every(o => o.complete && o.lit === 4 && !o.closed) && new Set(r.out.map(o => o.slots)).size === 4, 'all four rotations of Cinder > Tide > Prism > Seed complete the circuit (it does not close while guards live)', r.out);
    ok(r.slots.every(s => s === null) && r.at === 'plinth,plinth,plinth,plinth,plinth,plinth', 'the dais\' recall returns every world to its own plinth');
    await M(() => { const { kill, mod } = window.__xp; kill(mod().packA); kill(mod().packB); }); await M(() => window.__xp.step(0.6));
    r = await M(async () => { const { step, stand, at, mod, D } = window.__xp, m = mod(), S = m.S, out = {}, P = id => m.plinths.find(p => p.id === id).obj, K = i => m.sockets[i].obj;
      // inspection by standing near
      await step(2, () => at(P('cinder').x + 1.4, P('cinder').y + 1.2)); out.insp = !!S.known.cinder;
      await stand(P('cinder'), 3, () => S.carry === 'cinder'); out.lift = S.carry; out.bubble = S.pos.cinder.at;
      await stand(K(0), 3, () => S.slots[0] === 'cinder'); out.placed = S.slots[0];
      await stand(P('prism'), 3, () => S.carry === 'prism'); await stand(K(1), 3, () => S.slots[1] === 'prism'); out.bad = S.st.links.map(l => ({ a: l.a, b: l.b, ok: l.ok, need: l.need })); out.lit0 = S.st.lit; out.goalBad = D().RIFT.goal();
      // swap: carry Tide to the socket Prism stands in: Tide goes in, Prism comes into the bubble; send it on to the next socket
      await stand(P('tide'), 3, () => S.carry === 'tide'); await stand(K(1), 3, () => S.slots[1] === 'tide'); out.swap = { slot: S.slots[1], carry: S.carry }; await stand(K(2), 3, () => S.slots[2] === 'prism'); out.three = { lit: S.st.lit, links: S.st.links.map(l => l.ok) };
      // the tempting Maw: placed fourth it lights nothing new; sent home from any plinth
      await stand(P('maw'), 3, () => S.carry === 'maw'); await stand(K(3), 3, () => S.slots[3] === 'maw'); out.maw = { lit: S.st.lit, complete: S.st.complete, need: S.st.links.filter(l => !l.ok).map(l => l.b + ':' + l.need) };
      await window.__xp.away(); await stand(K(3), 3, () => S.carry === 'maw'); await stand(P('crown'), 3, () => S.carry === null); out.home = { carry: S.carry, maw: S.pos.maw.at, slot3: S.slots[3] };
      await stand(P('seed'), 3, () => S.carry === 'seed'); await stand(K(3), 3, () => S.slots[3] === 'seed'); await step(0.6); out.done = { complete: S.st.complete, closed: S.closed, slots: S.slots.join('>'), known: Object.keys(S.known).sort().join() }; return out; });
    ok(r.insp && r.lift === 'cinder' && r.bubble === 'carry' && r.placed === 'cinder', 'standing by Cinder shows what it consumes and produces; its plinth\'s ring lifts it into the bubble; a socket\'s ring places it', r);
    ok(r.lit0 === 0 && r.bad.some(l => l.a === 'cinder' && l.b === 'prism' && !l.ok && l.need === 'mist') && /Prism needs Mist/.test(r.goalBad), 'Cinder > Prism does not light: the link names the missing resource (Prism needs Mist)', { bad: r.bad, goal: r.goalBad });
    ok(r.swap.slot === 'tide' && r.swap.carry === 'prism' && r.three.lit === 2 && r.three.links.join() === 'true,true,false', 'placing on a filled socket swaps; Cinder > Tide > Prism lights exactly its two working links', r);
    ok(r.maw.lit === 2 && !r.maw.complete && r.maw.need.join() === 'maw:mist,cinder:growth'.split(',').filter(x => r.maw.need.includes(x)).join() && r.home.carry === null && r.home.maw === 'plinth' && r.home.slot3 === null, 'Maw in the fourth socket lights nothing more; lifted again and sent home from another plinth', { maw: r.maw, home: r.home });
    ok(r.done.complete && r.done.closed && r.done.slots === 'cinder>tide>prism>seed', 'the Seed closes the ring: with the guards down the circuit closes', r.done);
    // the last defence: finite, four; a tether pauses its socket's charge only; no rearranging; all four down completes it
    r = await M(async () => { const { step, stand, at, kill, mod, D } = window.__xp, m = mod(), S = m.S, out = {}; out.defs = m.defs.map(q => q.type).sort().join(); out.orbit = window.CATH_SKY && window.CATH_SKY.get ? window.CATH_SKY.get('orbit') : null;
      const lee = m.defs.filter(q => q.type === 'worldleech'); await step(10, () => { at(m.C0.x, m.C0.y + 1.5); for (const q of m.defs) if (q.type !== 'worldleech') q.cd = 5; }, () => lee.every(q => q.tether)); const tied = lee.map(q => m.sockets.findIndex(s => s.obj === q.tether)).sort(); out.tied = tied;
      const c0 = S.charge.slice(); await step(2, () => { at(m.C0.x, m.C0.y + 1.5); for (const q of m.defs) if (q.type !== 'worldleech') q.cd = 5; }); out.dch = S.charge.map((c, i) => +(c - c0[i]).toFixed(2));
      const s0 = S.slots.join(); await stand(m.sockets[1].obj, 1.6, null); out.locked = S.slots.join() === s0 && S.carry === null; out.doneBefore = S.done; out.total = D().mons.filter(q => !q.dead).length;
      kill(m.defs); await step(0.5); out.done = S.done; out.charge = S.charge.join(); await step(4); out.exit = !!D().RIFT.exit; out.bridge = m.bridgeT.every(t => D().M.G[t.ty * D().M.MW + t.tx] === 5); const F = window.__xp.flood(m.C0.x, m.C0.y - 10); out.toExit = F.has(m.E.x, m.E.y); out.moreMons = D().mons.filter(q => !q.dead).length; return out; });
    ok(r.defs === 'paradoxmite,paradoxmite,worldleech,worldleech' && r.total === 4, 'closing calls one finite defence: two leeches and two mites, nothing else', { defs: r.defs, total: r.total, orbit: r.orbit });
    ok(r.tied.length === 2 && (r.tied[1] - r.tied[0]) === 2, 'the two leeches tether OPPOSITE sockets', r.tied);
    ok(r.dch.every((d, i) => (r.tied.includes(i) ? d === 0 : d > 0.1)) && r.locked && !r.doneBefore, 'a tether pauses its own socket\'s charge only; the worlds cannot be rearranged any more', { dch: r.dch, locked: r.locked });
    ok(r.done && r.charge === '1,1,1,1' && r.exit && r.bridge && r.toExit && r.moreMons === 0, 'all four down: the charge completes at once, the bridge forms to the exit, no further wave', r);
    await M(() => new Promise(q => requestAnimationFrame(() => requestAnimationFrame(q)))); }
  /* ======================= THE FUNERAL OF TOMORROW ======================= */
  if (only === 'funeral' && false) { await T.stage(7) /* v487 YC: the FUNERAL is no longer a stage of the rift (dropped by the user); this section is kept for its code but never runs */; await setup(); await M(() => window.__xp.step(1.6));
    r = await M(() => { const { D, mod } = window.__xp, m = mod(), R = m.R, P = R.P, d = (a, b) => +Math.hypot(a.x - b.x, a.y - b.y).toFixed(2); return { hall: m.hall.map(q => q.type).sort().join(), biers: m.biers.length, eyes: m.eyes.length, plan: R.S.plan, gate: R.S.gate, leverToAnchor: d(P.lever, P.anchor), court: m.FN.R * 2, beat: R.BEAT,
      padsClear: ['veil', 'catch', 'ground'].map(k => d(P.pads[k], P.lever)), recv: Object.keys(P.recv).join() }; });
    ok(r.hall === 'coffinrunner,paradoxmite,paradoxmite,paradoxmite' && r.biers === 3 && r.eyes >= 6, 'a runner and three mites guard the hall of closed eyes; three biers', r);
    ok(r.court === 30 && r.beat === 6 && r.leverToAnchor <= 8 && r.plan.length === 0 && r.gate === 'crown' && r.recv === 'crown,root,eye', 'a thirty-tile court; six-second beats; lever to anchor at most eight tiles; three receivers; no order given yet', r);
    r = await M(async () => { const { stand, quiet, mod } = window.__xp, m = mod(); quiet(); await stand(m.R.score, 1.6, null); return { reh: m.R.S.rehearsals }; });
    ok(r.reh === 0, 'no rehearsal while the hall\'s guards live');
    await M(() => { const { kill, mod } = window.__xp; kill(mod().hall); }); await M(() => window.__xp.step(0.5));
    // the demonstration: all three events, harmless; then the pilgrim and two mouths
    r = await M(async () => { const { stand, step, at, mod, D } = window.__xp, m = mod(), R = m.R, S = R.S, out = {}; const seen = new Set();
      await stand(R.score, 3, () => S.mode === 'rehearse'); out.demo = S.demoAll; window.__xp.minHp = 1; await step(12, () => { at(R.P.anchor.x, R.P.anchor.y - 3); if (S.disc && S.disc.fired) seen.add('discharge'); if (S.star.at === 'seal' || S.star.at === 'lost') seen.add('star'); if (S.recoil) seen.add('recoil'); }, () => S.mode === 'idle');
      out.seen = [...seen].sort().join(); out.minHp = window.__xp.minHp; out.stamps = S.stamps.join(); out.mode = S.mode; out.rehearsed = m.S.rehearsed; out.g2before = m.guards2.length; out.cb = R.canBegin();
      await step(9, () => at(R.P.anchor.x + 3, R.P.anchor.y + 3), () => m.guards2.length > 0); out.g2 = m.guards2.map(q => q.type).sort().join();
      R.program('veil'); R.program('catch'); R.program('ground'); out.cb2 = R.canBegin(); R.clearPlan(); window.__xp.kill(m.guards2); await step(0.4); return out; });
    ok(r.demo && r.seen === 'discharge,recoil,star' && r.minHp >= 0.999 && r.mode === 'idle', 'the first rehearsal demonstrates all three events (the discharge, the released star, the recoil) and hurts nothing, even standing in the discharge\'s lane', r);
    ok(r.rehearsed && r.g2 === 'choirlessmouth,choirlessmouth,unbornpilgrim' && typeof r.cb === 'string' && typeof r.cb2 === 'string' && /pilgrim/.test(r.cb2), 'after the rehearsal a pilgrim and two mouths emerge; no execution before an order is given, nor while they live', { g2: r.g2, cb: r.cb, cb2: r.cb2 });
    // programming at the pads; every wrong order rehearsed: its own failure, nothing lost
    const rehearse = (plan, gate) => M(async ([plan, gate]) => { const { stand, step, at, away, mod, D } = window.__xp, m = mod(), R = m.R, S = R.S;
      // (the plan is given at the pads: a pad already chosen is removed with what followed, so walk them afresh)
      await away(); if (S.plan.length) { await stand(R.pads[S.plan[0]], 3, () => S.plan.length === 0); await away(); }
      for (const a of plan) await stand(R.pads[a], 3, () => S.plan.indexOf(a) >= 0);
      for (let i = 0; i < 3 && S.gate !== gate; i++) { const g0 = S.gate; await stand(R.wheel, 3, () => S.gate !== g0); await step(0.2, () => at(R.P.anchor.x + 3, R.P.anchor.y + 3)); }
      const planNow = S.plan.join('>'), gateNow = S.gate; await stand(R.score, 3, () => S.mode === 'rehearse'); let last = null; S.last = null; window.__xp.minHp = 1; await step(14, () => { at(R.P.anchor.x, R.P.anchor.y - 3); if (S.last) last = S.last; }, () => S.mode === 'idle'); last = S.last || last;
      return { plan: planNow, gate: gateNow, res: last && { ok: last.ok, beat: last.beat, why: last.why }, minHp: window.__xp.minHp, mites: S.mites.length, runs: S.runs, starAt: S.star.at }; }, [plan, gate]);
    const J = (plan, gate) => M(([p, g]) => { const j = window.__xp.mod().RIT.judge(p, g); return { ok: j.ok, beat: j.beat, why: j.why }; }, [plan, gate]);
    for (const [plan, gate] of [[['catch', 'veil', 'ground'], 'crown'], [['ground', 'catch', 'veil'], 'eye'], [['veil', 'ground', 'catch'], 'eye'], [['veil', 'catch', 'ground'], 'crown'], [['veil', 'catch', 'ground'], 'root'], [['veil', 'catch', 'ground'], 'eye']]) {
      r = await rehearse(plan, gate); const want = await J(plan, gate);
      ok(r.plan === plan.join('>') && r.gate === gate && r.res && r.res.ok === want.ok && r.res.beat === want.beat && r.res.why === want.why && r.minHp >= 0.999 && r.runs === 0 && r.mites === 0 && r.starAt === 'source',
        `rehearsed ${plan.join(' > ')} to ${gate}: ${want.ok ? 'it holds' : 'fails on beat ' + (want.beat + 1) + ' (' + want.why + ')'}; harmless, no mites, the star at the source`, r); }
    // real executions: one failure on each beat (and each way the player can fail), each retried; then the success
    const run = (o) => M(async (o) => { const { stand, step, at, away, mod, D } = window.__xp, m = mod(), R = m.R, S = R.S, P = R.P, out = { beats: [] }; let blastAt = null, blastT = null, miteN = 0;
      await away(); if (o.plan) { if (S.plan.length) { await stand(R.pads[S.plan[0]], 3, () => S.plan.length === 0); await away(); } for (const a of o.plan) await stand(R.pads[a], 3, () => S.plan.indexOf(a) >= 0); }
      if (o.gate) for (let i = 0; i < 3 && S.gate !== o.gate; i++) { const g0 = S.gate; await stand(R.wheel, 3, () => S.gate !== g0); await step(0.2, () => at(P.anchor.x + 3, P.anchor.y + 3)); }
      await step(0.3, () => at(P.anchor.x + 3, P.anchor.y + 3)); const runs0 = S.runs, plan0 = S.plan.join('>'), gate0 = S.gate;
      await stand(R.lever, 3, () => S.mode === 'run'); out.began = S.mode === 'run' && S.runs === runs0 + 1; const mites = S.mites.slice(); miteN = mites.length; out.miteTypes = mites.map(q => q.type).join(); out.others = D().mons.filter(q => !q.dead && mites.indexOf(q) < 0).length;
      window.__xp.minHp = 1; const track = () => { for (const q of mites) { if (q.hx == null) { q.hx = q.x; q.hy = q.y; } q.x = q.hx; q.y = q.hy; q.cd = 5; } if (S.blast && !blastAt) { blastAt = { x: S.blast.x, y: S.blast.y, r: S.blast.r }; } if (S.blast && S.blast.done && blastT == null) blastT = { beat: S.beat, bt: +S.bt.toFixed(2) }; };
      // beat one: away from the lane, at the wheel's side
      await step(7, () => { at(P.wheel.x + 0.6, P.wheel.y + 1.4); track(); }, () => S.mode !== 'run' || S.beat === 1); out.beats.push({ beat: S.beat, mode: S.mode, stamps: S.stamps.join() });
      if (S.mode === 'run') { // beat two: fire (or not)
        if (o.fire !== false) { let chan = 0; await step(5.5, () => { at(P.lever.x + 0.1, P.lever.y + 0.35); track(); chan = Math.max(chan, R.lever.prog); }, () => S.fired || S.mode !== 'run'); out.fired = S.fired; out.firePos = S.firePos && [+(S.firePos.x - P.lever.x).toFixed(2), +(S.firePos.y - P.lever.y).toFixed(2)]; out.chan = +chan.toFixed(2); }
        await step(7, () => { if (o.stay) at(P.lever.x + 0.1, P.lever.y + 0.35); track(); }, () => S.mode !== 'run' || S.beat === 2); out.beats.push({ beat: S.beat, mode: S.mode, stamps: S.stamps.join(), star: S.star.at }); }
      if (S.mode === 'run' && S.beat === 2) { // beat three: carry the star to the anchor at walking pace (or stay / dawdle)
        const sp = 4.3; await step(7, i => { const me = D().me; if (o.deliver !== false && !o.stay) { const dx = P.anchor.x - me.x, dy = P.anchor.y - me.y, d = Math.hypot(dx, dy); if (d > 0.2) at(me.x + dx / d * Math.min(d, sp / 30), me.y + dy / d * Math.min(d, sp / 30)); else at(me.x, me.y); } else if (o.stay) at(P.lever.x + 0.1, P.lever.y + 0.35); else at(P.lever.x - 4, P.lever.y + 3); track(); }, () => S.mode !== 'run'); }
      out.mode = S.mode; out.res = S.last && { ok: S.last.ok, beat: S.last.beat, why: S.last.why }; out.stamps = S.stamps.join(); out.minHp = +window.__xp.minHp.toFixed(3); out.blastAt = blastAt; out.blastT = blastT; out.miteN = miteN; out.mitesLeft = mites.filter(q => !q.dead).length; out.mitesGone = mites.filter(q => q.cathGone).length;
      await step(3.2, () => at(P.anchor.x + 3, P.anchor.y + 3), () => S.mode === 'idle' || S.mode === 'done'); out.after = { mode: S.mode, star: S.star.at, plan: S.plan.join('>') === plan0, gate: S.gate === gate0, editable: S.mode === 'idle' && R.pads.veil.can() === true, liveMons: D().mons.filter(q => !q.dead).length }; return out; }, o);
    r = await run({ plan: ['catch', 'veil', 'ground'], gate: 'eye' });
    ok(r.began && r.miteN === 2 && r.miteTypes === 'paradoxmite,paradoxmite' && r.others === 0, 'locking the order at the lever begins the execution: exactly two mites on beat one', r.miteTypes);
    ok(r.res && r.res.beat === 0 && r.res.why === 'unveiled' && r.minHp >= 0.999 && r.after.mode === 'idle' && r.after.star === 'source' && r.after.plan && r.after.editable && r.after.liveMons === 0, 'a wrong first beat (no Veil): the discharge strikes its lane (the pet beside the wheel is outside it), the run ends on beat one, the star is back at the source, the plan is kept and editable, the mites are recalled', r);
    r = await run({ plan: ['veil', 'catch', 'ground'], gate: 'crown' });
    ok(r.began && r.miteN === 2 && r.res && r.res.beat === 1 && r.res.why === 'refused' && r.beats[0].stamps === '1,0,0' && r.fired && r.chan > 1.9 && r.after.star === 'source' && r.after.liveMons === 0, 'retry (the same two mites): beat one is stamped; the beam fired to Crown after a two-second channel is refused on beat two', { res: r.res, chan: r.chan, beats: r.beats });
    r = await run({ gate: 'eye', fire: false });
    ok(r.miteN === 2 && r.res && r.res.beat === 1 && r.res.why === 'nofire' && r.after.plan && r.after.gate, 'retry: never firing fails beat two; plan and gate are kept exactly', r.res);
    r = await run({ plan: ['veil', 'ground', 'catch'] });
    ok(r.res && r.res.beat === 1 && r.res.why === 'uncaught' && r.fired, 'retry: Veil > Ground > Catch: the star the seal releases is not caught (beat two)', r.res);
    r = await run({ plan: ['veil', 'catch', 'ground'], deliver: false });
    ok(r.res && r.res.beat === 2 && r.res.why === 'late' && r.beats[1].stamps === '1,1,0' && r.beats[1].star === 'carried' && r.blastT && r.blastT.beat === 2 && Math.abs(r.blastT.bt - 3) < 0.15, 'retry: beats one and two stamped, the star comes to the pet; not carried to the anchor it fails beat three; the delayed blast landed three seconds into beat three', { res: r.res, blastT: r.blastT });
    r = await run({ stay: true });
    ok(r.res && r.res.beat === 2 && r.res.why === 'blasted' && r.minHp < 0.999 && r.blastAt && Math.hypot(r.blastAt.x, r.blastAt.y) > 0 && r.firePos && Math.abs(r.firePos[0]) < 0.6 && Math.abs(r.firePos[1]) < 0.6, 'retry: standing on the firing position with the star: the delayed blast strikes there and the star falls (beat three)', { res: r.res, minHp: r.minHp, firePos: r.firePos });
    r = await M(() => { const m = window.__xp.mod(); return { won: m.S.won, done: m.S.done, runs: m.R.S.runs }; }); ok(!r.won && !r.done && r.runs === 6, 'six failed executions: nothing is won, nothing was consumed', r);
    r = await run({});
    ok(r.res && r.res.ok && r.stamps === '1,1,1' && r.mode === 'done' && r.minHp >= 0.999 && r.blastAt && r.miteN === 2, 'the true order to Eye, fired, the star carried at walking pace from the lever to the anchor: all three beats stamped, the carrier untouched by the delayed blast', { res: r.res, stamps: r.stamps, minHp: r.minHp, blastAt: r.blastAt, blastT: r.blastT });
    r = await M(async () => { const { step, kill, mod, D } = window.__xp, m = mod(), out = {}; out.wonBefore = m.S.won; out.mites = m.R.S.mites.filter(q => !q.dead).length; kill(m.R.S.mites); await step(1); out.won = m.S.won; out.exit = !!D().RIFT.exit; out.done = D().RIFT.done; const F = window.__xp.flood(m.C0.x, m.C0.y); out.toExit = F.has(m.E.x, m.E.y); out.cb = m.R.canBegin(); out.mons = D().mons.filter(q => !q.dead).length; return out; });
    ok(!r.wonBefore && r.mites === 2 && r.won && r.exit && r.done && r.toExit && r.cb !== true && r.mons === 0, 'the last two mites down: the seal opens to the birth chamber; the ritual cannot be run again (no repeatable wave)', r);
    await M(() => new Promise(q => requestAnimationFrame(() => requestAnimationFrame(q)))); }
  console.log('page errors:', JSON.stringify(errors.slice(0, 6))); if (errors.length) fails++;
  console.log(fails ? `${fails} FAILED` : 'ALL OK'); await T.browser.close(); process.exit(fails ? 1 : 0);
})();
