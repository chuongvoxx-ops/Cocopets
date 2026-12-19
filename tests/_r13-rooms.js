// (R13 RM) Rift 13 · the guardians' rooms and the teleporter (docs/RIFT13-BRIEF-2.md sections 1, 2 and 6). One run in the rolled order
// Fear, Love, Sadness (die 1):
//   Fear: 199 of the 200 (and an extra monster that is not one of them: nothing opens), a RANGED final kill far from the pet (the ring
//     under the pet), exactly one ring, the 200/200 and the pending transfer saved at once; the automatic transfer into Azathoth's room
//     (no Start panel, stage 5); a WIPE in the room (Retry: the room again, the dungeon still cleared); the victory: the clear saved,
//     the rewards once, back to the hall by itself beside the die, Love's door open.
//   Love: the last kill while the pet flies a gravity well onto the fern shelf (a CEILING): the ring waits for the landing and lies on the
//     ceiling (its angle PI); Xoth's room (stage 6), its fall, home.
//   Sadness: SIMULTANEOUS final kills (one ring); a RELOAD during the transfer: the save holds the pending encounter, Continue goes into
//     the room (no second ring), the dungeon entered with the transfer pending goes straight on too; Yog-Sothoth's room (stage 7), its
//     fall, home: the third return: the launch ring (Cthulhu's), the die not rolled again. A room won again in the same run pays nothing.
// HTML=/tmp/rooms.html OUT=/tmp/rooms node tests/_r13-rooms.js     (2D pictures; GL=1: the GPU pictures for the screenshots)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/rooms'; fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.addInitScript(gl => { window.__R13_GL = gl ? 1 : 0; window.__AZA_GL = gl ? 1 : 0; window.__R13_NOBUDGET = 1; }, !!process.env.GL);
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  const M = (f, a) => page.evaluate(f, a);
  const boot = async () => { await page.waitForFunction(() => window.__pp, null, { timeout: 180000 }); await M(() => { window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; }); };
  await page.goto('file://' + process.env.HTML); await boot();
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; P.riftState().r13 = { run: 1, die: 1, done: '' }; });
  const snap = async n => { await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); console.log('snap', n); };
  const fail = async (why, extra) => { console.log('FAIL', why, JSON.stringify(extra || null)); console.log('errors', errors.slice(0, 6)); await b.close(); process.exit(1); };
  const res = {}, checks = [];
  const ok = (name, v, info) => { checks.push([name, !!v]); if (!v) console.log('CHECK FAILED', name, JSON.stringify(info === undefined ? null : info)); };
  // a stage begun by hand (the Start panel tapped)
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i);
    await waitState('ready', i); await M(() => window.__pp.beginPlay()); await waitPlay(i); };
  const waitState = async (s, i, secs) => { for (let k = 0; k < (secs || 600); k++) { const q = await M(() => { const P = window.__pp, a = P.arc; return { st: a.state, i: a.api && a.api.def && a.api.def.rift ? a.api.def.rift.stage : -1, open: a.open }; }); if (q.st === s && (i == null || q.i === i)) return q; if (errors.length) await fail('page error'); await page.waitForTimeout(500); } await fail(`no ${s} for stage ${i}`); };
  const waitPlay = async (i, secs) => { await waitState('play', i, secs); await page.waitForTimeout(300); };
  const run = (secs, hold) => M(async ([s, hold]) => { const D = window.__pp.arc.game && window.__pp.arc.game._dbg; if (!D) return; const g0 = D.g.t, t0 = performance.now(); while (window.__pp.arc.game && window.__pp.arc.state === 'play' && D.g.t - g0 < s && performance.now() - t0 < s * 12000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead && !D.g.won) { D.me.hp = D.ST.hp; if (hold) { D.me.x = hold[0]; D.me.y = hold[1]; D.me.vx = D.me.vy = 0; } } } }, [secs, hold || null]);
  const R13s = () => M(() => { const P = window.__pp, R = P.riftState(); return { r13: JSON.parse(JSON.stringify(R.r13)), prog: R.prog.rlyeh, crystals: P.st.crystals, coins: P.st.coins }; });
  const own = door => M(door => { const D = window.__pp.arc.game._dbg; return D.mons.concat(D.g.reserve || []).filter(m => m.r13 && m.r13.indexOf(door + ':') === 0); }, door).then(() => null);
  const kill = (door, n, pick) => M(([door, n, pick]) => { const D = window.__pp.arc.game._dbg, me = D.me; let L = D.mons.concat(D.g.reserve || []).filter(m => !m.dead && m.r13 && m.r13.indexOf(door + ':') === 0);
    if (pick === 'far') L.sort((a, b) => Math.hypot(b.x - me.x, b.y - me.y) - Math.hypot(a.x - me.x, a.y - me.y));
    let k = 0; for (const m of L) { if (n != null && k >= n) break; m.hp = 0; m.dead = true; k++; } return { killed: k, left: L.length - k, far: L[0] ? +Math.hypot(L[0].x - me.x, L[0].y - me.y).toFixed(1) : 0 }; }, [door, n == null ? null : n, pick || null]);
  const TP = () => M(() => { const G = window.__pp.arc.game; if (!G) return null; const D = G._dbg, mod = D.RIFT && D.RIFT.self && D.RIFT.self.mod; return { goal: D.RIFT.goal(), won: !!D.g.won, me: [+D.me.x.toFixed(2), +D.me.y.toFixed(2)], roll: +(D.g.roll ? D.g.roll.a : 0).toFixed(3), ride: !!D.me.ride, z: +(D.me.z || 0).toFixed(2) }; });
  // the teleporter's own state: through the stage module's closure, read from its drawn ring (the porter object is kept on the module's goal)
  const ring = () => M(() => { const G = window.__pp.arc.game; if (!G) return null; const D = G._dbg; const P = window.__R13_LASTPORT; return P ? { phase: P.S.phase, ring: P.S.ring ? { x: +P.S.ring.x.toFixed(2), y: +P.S.ring.y.toFixed(2), a: +P.S.ring.a.toFixed(3) } : null, goal: P.S.goal, killed: P.killed(), n: window.__R13_PORTS } : null; });
  await M(() => { // (test only) keep a handle on the porters made (R13_ROOMS.porter wrapped)
    const R = window.R13_ROOMS, p0 = R.porter; window.__R13_PORTS = 0; R.porter = function () { const p = p0.apply(this, arguments); window.__R13_LASTPORT = p; return p; };
    let rings = 0; const tick = () => { const P = window.__R13_LASTPORT; if (P && P.S.ring && P.S.ring !== window.__R13_RINGSEEN) { window.__R13_RINGSEEN = P.S.ring; window.__R13_PORTS = ++rings; } requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  // patch the module creation so the stage keeps using the wrapped porter (makeFear and the others read R13_ROOMS.porter when they start)

  /* ================= FEAR ================= */
  await stage(1); await run(0.6);
  const f0 = await R13s();
  res.fearStart = Object.assign(await TP(), { port: await ring() });
  ok('fear: 200 counted', /Monsters 0\/200/.test(res.fearStart.goal), res.fearStart.goal);
  // an extra monster that is not one of the two hundred (a summon or a copy): killed, it counts for nothing
  await M(() => { const D = window.__pp.arc.game._dbg; const m = D.X.spawnMon('latchling', D.me.x + 3, D.me.y, { pack: 900 }); if (m) { m.hp = 0; m.dead = true; } });
  await kill('fear', 199); await run(0.5);
  res.f199 = Object.assign(await TP(), { port: await ring(), save: await R13s() });
  ok('fear: 199/200 stays locked', /199\/200/.test(res.f199.goal) && res.f199.port.phase === 'count' && !res.f199.save.r13.pend, res.f199);
  // the ranged final kill: the last one far across the map; the pet stands at the start
  await M(() => { const D = window.__pp.arc.game._dbg, s = D.M.start; D.me.x = s.x; D.me.y = s.y + 0.3; D.me.vx = D.me.vy = 0; }); await run(0.6);
  await M(() => { window.__pp.st.dun.god = false; });   // (the room is made without god mode: the wipe below)
  const far = await kill('fear', 1, 'far'); res.fearFar = far; await run(0.04);
  const s1 = await R13s(); res.fearSaved = s1;
  ok('fear: 200/200 and the pending transfer saved at the kill', s1.r13.pend && s1.r13.pend.d === 'fear' && s1.r13.pend.n === 200 && s1.prog === 5, s1);
  await run(0.25); res.fearRing = Object.assign(await TP(), { port: await ring() }); await snap('r1-fear-ring');
  ok('fear: one ring under the pet (ranged kill)', res.fearRing.port.ring && Math.hypot(res.fearRing.port.ring.x - res.fearRing.me[0], res.fearRing.port.ring.y - res.fearRing.me[1]) < 0.05 && far.far > 6, res.fearRing);
  await run(0.9); await snap('r1-fear-lift');
  await M(() => { const D = window.__pp.arc.game._dbg; const L = D.mons.filter(m => m.r13 && m.dead); L.forEach(m => { m.dead = false; m.hp = 1; }); setTimeout(() => L.forEach(m => { m.dead = true; m.hp = 0; }), 50); });   // (all "alive" again a frame, then dead: the count may never open a second ring)
  await waitPlay(5, 400);
  res.fearRoom = await M(() => { const P = window.__pp, D = P.arc.game._dbg, S = window.R13_AZA.S; return { ready: P.arc.state, stage: P.arc.api.def.rift.stage, mons: D.mons.filter(m => !m.dead && !m.boss && !m.fobj).length, boss: !!S, biome: D.F.biome, me: [+D.me.x.toFixed(1), +D.me.y.toFixed(1)], energy: P.st.energy }; });
  ok('fear: one teleporter', (await M(() => window.__R13_PORTS)) === 1);
  ok('fear: into the room by itself (no monsters of the map)', res.fearRoom.stage === 5 && res.fearRoom.mons === 0 && res.fearRoom.biome === 'r13fear', res.fearRoom);
  await run(0.4); await snap('r2-fear-arrive'); await run(1.6);
  res.fearBegin = await M(() => { const S = window.R13_AZA.S; return S ? { mode: S.mode, C: S.C, phase: S.phase, bosses: window.__pp.arc.game._dbg.mons.filter(m => m.boss && !m.dead).length } : null; });
  ok('fear: Azathoth begins in its room (once)', res.fearBegin && res.fearBegin.bosses === 1, res.fearBegin);
  await run(4.5, [res.fearBegin.C.x + 1.2, res.fearBegin.C.y + 3.6]); await snap('r3-fear-room-azathoth');
  // a wipe: the party falls in the room; Retry: the room again (the dungeon still cleared)
  await M(async () => { const D = window.__pp.arc.game._dbg; for (let k = 0; k < 40 && !D.g.over; k++) { if (!D.me.dead) { D.me.inv = 0; D.me.dodge = null; D.me.dash = null; D.me.leap = null; D.g.shieldT = 0; D.g.phoenixT = 0; D.hurtPet(1e9); } await new Promise(r => setTimeout(r, 150)); } });
  await waitState('end', 5, 60); await page.waitForTimeout(900); await snap('r3-fear-wipe');
  res.wipe = await M(() => ({ panel: document.getElementById('arcPanel').innerText.slice(0, 160), prog: window.__pp.riftState().prog.rlyeh, pend: window.__pp.riftState().r13.pend || null }));
  ok('fear: the wipe keeps the room as the checkpoint', res.wipe.prog === 5 && res.wipe.pend, res.wipe);
  await M(() => { window.__pp.st.dun.god = true; const btn = document.querySelector('#arcPanel [data-arc="retry"]'); btn.click(); });
  await waitState('ready', 5); await M(() => window.__pp.beginPlay()); await waitPlay(5); await run(2.2);
  res.retry = await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S; return { stage: window.__pp.arc.api.def.rift.stage, boss: !!S, mode: S && S.mode, mons: D.mons.filter(m => !m.dead && !m.boss && !m.fobj).length }; });
  ok('fear: retry restarts in the room', res.retry.stage === 5 && res.retry.boss && res.retry.mons === 0, res.retry);
  // victory
  const fc0 = (await R13s()).crystals;
  await M(() => { const D = window.__pp.arc.game._dbg, A = window.R13_AZA; A.test.skipIntro(); }); await run(1.2);
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S; window.R13_AZA.test.setBars(1); D.hitMon(S.m, S.barHP * 3); }); await run(1.5); await snap('r4-fear-falling');
  await run(5.5); res.fearWon = await R13s(); await snap('r4-fear-home-ring');
  ok('fear: the clear saved at the fall', res.fearWon.r13.done.indexOf('f') >= 0, res.fearWon);
  await waitState('end', 5, 60); await page.waitForTimeout(700); await snap('r4-fear-rewards');
  res.fearPanel = await M(() => document.getElementById('arcPanel').innerText.slice(0, 300));
  await waitPlay(0, 60); await run(1.0); await snap('r5-hall-after-fear');
  res.hall1 = await M(() => { const P = window.__pp, D = P.arc.game._dbg, R = P.riftState().r13, dieP = D.M.marks.D[0]; return { stage: P.arc.api.def.rift.stage, done: R.done, paid: R.paid, die: R.die, active: window.R13_ROOMS.activeDoor(), goal: D.RIFT.goal(), dDie: +Math.hypot(D.me.x - dieP.x, D.me.y - dieP.y).toFixed(2), crystals: P.st.crystals }; });
  ok('fear: home to the hall beside the die, Love open', res.hall1.stage === 0 && res.hall1.dDie < 4 && res.hall1.active === 'love' && res.hall1.paid === 'F', res.hall1);
  ok('fear: the guardian reward once', res.hall1.crystals - fc0 > 0, { before: fc0, after: res.hall1.crystals });

  /* ================= LOVE: the last kill in a well's flight onto the ceiling ================= */
  await stage(2); await run(0.6);
  await kill('love', 199); await run(0.3);
  // onto the blush launch orchid (a well: the waterfall to the fern shelf, a ceiling); the last kill while flying
  await M(() => { const D = window.__pp.arc.game._dbg, w = D.M.marks.a[0]; D.me.x = w.x; D.me.y = w.y; D.me.vx = D.me.vy = 0; });
  await run(0.12); for (let k = 0; k < 40; k++) { const q = await TP(); if (q.ride) break; if (k % 4 === 0) await M(() => window.__pp.arc.game.key('jump', true)); await run(0.05); }   // (R13 TV: a fresh Jump press (TRAVERSE) launches, touching does not)
  res.loveFly = await TP(); await kill('love', 1); await run(0.15);
  res.loveAir = Object.assign(await TP(), { port: await ring() }); await snap('r6-love-kill-in-flight');
  ok('love: the ring waits while the pet flies', res.loveFly.ride && res.loveAir.port.phase === 'land' && !res.loveAir.port.ring, res.loveAir);
  for (let k = 0; k < 60; k++) { const q = await ring(); if (q && q.ring) break; await run(0.1); }
  res.loveCeil = Object.assign(await TP(), { port: await ring() }); await snap('r6-love-ceiling-ring');
  ok('love: the ring on the ceiling under the landed pet', res.loveCeil.port.ring && Math.abs(Math.abs(res.loveCeil.port.ring.a) - Math.PI) < 0.01 && Math.abs(Math.abs(res.loveCeil.roll) - Math.PI) < 0.07, res.loveCeil);
  await waitPlay(6, 400); await run(2.0);
  res.loveRoom = await M(() => { const P = window.__pp, D = P.arc.game._dbg, S = window.R13_XOTH.S; return { stage: P.arc.api.def.rift.stage, boss: !!S, mode: S && S.mode, C: S && S.C, mons: D.mons.filter(m => !m.dead && !m.boss && !m.fobj && !m.xothPart).length, bosses: D.mons.filter(m => m.boss && !m.dead).length }; });
  ok('love: Xoth in its room', res.loveRoom.stage === 6 && res.loveRoom.boss && res.loveRoom.mons === 0 && res.loveRoom.bosses === 1, res.loveRoom);
  await run(6.0, res.loveRoom.C ? [res.loveRoom.C.x + 0.5, res.loveRoom.C.y + 5.2] : null); await snap('r7-love-room-xoth');
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_XOTH.S; window.R13_XOTH.test.skipIntro(); }); await run(1.0);
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_XOTH.S; window.R13_XOTH.test.setBars(1); window.R13_XOTH.test.expose(10); D.hitMon(S.m, S.barHP * 5); }); await run(1.0); await M(() => window.R13_XOTH.test.skip()); await run(2.6);
  await waitState('end', 6, 60); res.loveWon = await R13s(); await waitPlay(0, 60); await run(0.8);
  res.hall2 = await M(() => { const P = window.__pp, D = P.arc.game._dbg, R = P.riftState().r13; return { done: R.done, paid: R.paid, active: window.R13_ROOMS.activeDoor() }; });
  ok('love: home, Sadness open', res.hall2.done === 'fl' && res.hall2.active === 'sad' && res.hall2.paid === 'FL', res.hall2);

  /* ================= SADNESS: simultaneous final kills; a reload during the transfer ================= */
  await stage(3); await run(0.6);
  await kill('sad', 197); await run(0.3);
  res.sadSim = await M(() => { const D = window.__pp.arc.game._dbg, L = D.mons.concat(D.g.reserve || []).filter(m => !m.dead && m.r13 && m.r13.indexOf('sad:') === 0); for (const m of L) { m.hp = 0; m.dead = true; } return L.length; });
  await run(0.3); res.sadRing = Object.assign(await TP(), { port: await ring(), n: await M(() => window.__R13_PORTS) }); await snap('r8-sad-ring');
  ok('sad: three at once, one ring', res.sadSim === 3 && res.sadRing.port.ring && res.sadRing.n === 3, res.sadRing);
  // the reload, mid-transfer
  await page.reload(); await boot();
  res.reload = await M(() => { const R = window.__pp.riftState(); return { pend: R.r13.pend || null, prog: R.prog.rlyeh, done: R.r13.done, die: R.r13.die }; });
  ok('sad: the save holds the pending encounter', res.reload.pend && res.reload.pend.d === 'sad' && res.reload.prog === 7, res.reload);
  // the dungeon entered with the transfer pending: straight on, no second ring, no monsters made
  await M(() => { const P = window.__pp; P.st.dun.god = true; window.__R13_PORTS = 0; const R = window.R13_ROOMS, p0 = R.porter; R.porter = function () { const p = p0.apply(this, arguments); window.__R13_LASTPORT = p; return p; }; });
  await stage(3); res.resume = await M(() => { const D = window.__pp.arc.game._dbg, P = window.__R13_LASTPORT; return { pend: P && P.pend, made: D.mons.filter(m => m.r13).length + (D.g.reserve || []).filter(m => m.r13).length, ring: !!(P && P.S.ring) }; });
  await waitPlay(7, 400);
  ok('sad: pending: straight into the room, no second ring', res.resume.pend && res.resume.made === 0 && !res.resume.ring, res.resume);
  // (and Continue from the map with the pending checkpoint: the room itself)
  await M(() => { const P = window.__pp; P.closeArcade(true); P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh'); }); await waitState('ready', 7); await M(() => window.__pp.beginPlay()); await waitPlay(7); await run(2.4);
  res.sadRoom = await M(() => { const P = window.__pp, D = P.arc.game._dbg, S = window.R13_YOG.S; return { stage: P.arc.api.def.rift.stage, boss: !!S, A: S && S.A, posts: S && S.posts.length, tent: S && S.tent.length, mons: D.mons.filter(m => !m.dead && !m.boss && !m.fobj).length }; });
  ok('sad: Yog-Sothoth in its room, four posts, twelve tendrils', res.sadRoom.stage === 7 && res.sadRoom.boss && res.sadRoom.posts === 4 && res.sadRoom.tent === 12 && res.sadRoom.mons === 0, res.sadRoom);
  const A = res.sadRoom.A; await run(5.0, [(A.x0 + A.x1) / 2 + 1, A.y1 - 2]); await snap('r9-sad-room-yog');
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_YOG.S; window.R13_YOG.test.skipIntro(); }); await run(1.0);
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_YOG.S; S.phase = 5; S.m.hp = 1; D.hitMon(S.m, S.m.maxhp); }); await run(7);
  await waitState('end', 7, 60); res.sadWon = await R13s(); await page.waitForTimeout(600); await snap('r10-sad-rewards');
  await waitPlay(0, 60); await run(2.0); await snap('r11-hall-third-return');
  res.hall3 = await M(() => { const P = window.__pp, D = P.arc.game._dbg, R = P.riftState().r13, dieP = D.M.marks.D[0]; return { done: R.done, die: R.die, paid: R.paid, goal: D.RIFT.goal(), dDie: +Math.hypot(D.me.x - dieP.x, D.me.y - dieP.y).toFixed(2), cthu: !!(window.R13_CTHU) }; });
  ok('sad: the third return: the launch ring, the die not rolled again', res.hall3.done === 'fls' && res.hall3.die === 1 && /launch ring/i.test(res.hall3.goal) && res.hall3.dDie < 4, res.hall3);
  // a room won again in the same run: no second reward (it goes straight home)
  const c0 = (await R13s()).crystals;
  await stage(7); await run(2.5); await waitState('end', 7, 60); await page.waitForTimeout(500);
  res.again = await M(() => ({ panel: document.getElementById('arcPanel').innerText.slice(0, 240), crystals: window.__pp.st.crystals, boss: !!window.R13_YOG.S }));
  ok('a room won again pays nothing', res.again.crystals === c0 && /Already cleared/.test(res.again.panel) && !res.again.boss, { c0, again: res.again });
  console.log(JSON.stringify(res, null, 0));
  console.log('checks', checks.filter(c => c[1]).length + '/' + checks.length, JSON.stringify(checks.filter(c => !c[1]).map(c => c[0])));
  console.log('errors', errors.length, errors.slice(0, 8)); await b.close(); process.exit(errors.length || checks.some(c => !c[1]) ? 1 : 0);
})();
