// Cocopets Town (the hub core, 24a): the page boots into the town; the player can walk from spawn to every district
// without getting stuck; terraces block except at their ramps; the cottage door opens pet care (v626 HS: the house is
// gone); no mini-game doors; a reload keeps the position; no page errors.
// usage: node tests/hub.js          HTML=test-a.html (a build of your own)     SHOTS=1 (screenshots into shots/hub-*.png)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  let bad = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m, x === undefined ? '' : JSON.stringify(x)); if (!c) bad++; };
  const url = 'file://' + path.resolve(__dirname, '..', process.env.HTML || 'test.html');
  await page.goto(url);
  await page.waitForFunction(() => window.__pp, null, { timeout: 60000 }); await page.waitForTimeout(300);
  // a fresh game boots into the town
  const boot = await page.evaluate(() => { const P = window.__pp; P.quickStart('Hubby'); P.st.unlockAll = true; const HC = window.HubCore; return { on: HC.on, inHub: document.body.classList.contains('in-hub'), hubHidden: document.getElementById('hubWrap').hidden, noRoom: !document.getElementById('stage') && !document.getElementById('room'), bootGone: !!document.getElementById('bootLoad').hidden || document.getElementById('bootLoad').classList.contains('out'), hub: P.st.hub && { x: P.st.hub.x, y: P.st.hub.y, inside: P.st.hub.inside }, kits: { geo: !!window.HubGeo, land: !!window.HubLand, fac: !!window.HubFacilities } }; });
  ok(boot.on && boot.inHub && !boot.hubHidden && boot.noRoom && boot.bootGone, 'a new game opens in the town; the page has no room; the loading view is gone', boot);
  console.log('kits present', JSON.stringify(boot.kits));
  await page.waitForTimeout(600);
  // step game time: the frame loop runs on rAF; walking is driven by setting the goal and waiting for arrival
  const walkTo = async (x, y, maxS) => page.evaluate(async ([x, y, maxS]) => {
    const HC = window.HubCore; if (!HC.on) HC.enterHub(true); const h = HC.hub; HC.goTo(x, y, null);
    const t0 = performance.now(); let last = [h.pet.x, h.pet.y], stillFor = 0, lastT = t0;
    while (performance.now() - t0 < maxS * 1000) {
      await new Promise(r => requestAnimationFrame(r));
      if (!h.goal) break;
      const now = performance.now(); if (Math.hypot(h.pet.x - last[0], h.pet.y - last[1]) < 0.5) stillFor += now - lastT; else stillFor = 0; lastT = now; last = [h.pet.x, h.pet.y];
      if (stillFor > 1500) break;
    }
    return { x: Math.round(h.pet.x), y: Math.round(h.pet.y), lv: h.pet.lv, d: Math.round(Math.hypot(h.pet.x - x, h.pet.y - y)), goalLeft: !!h.goal, secs: +((performance.now() - t0) / 1000).toFixed(1) };
  }, [x, y, maxS]);
  // every district centre, one after another
  const DIST = await page.evaluate(() => { try { return Object.entries(window.HubCore.HUB.districts).map(([id, d]) => [id, d.x, d.y, d.lv]); } catch (e) { return null; } });
  ok(Array.isArray(DIST) && DIST.length >= 8, 'the layout exposes the districts', DIST && DIST.length);
  const route = [];
  if (DIST) for (const [id, x, y, lv] of DIST) { const r = await walkTo(x, y, 60); route.push({ id, ...r, lvOk: r.lv === lv }); if (process.env.SHOTS) await page.screenshot({ path: path.resolve(__dirname, `../shots/hub-${id}.png`) }); }
  route.forEach(r => console.log(`  ${r.id.padEnd(10)} → (${r.x},${r.y}) lv${r.lv} off by ${r.d}px in ${r.secs}s${r.goalLeft ? ' (gave up)' : ''}${r.lvOk ? '' : ' WRONG LEVEL'}`));
  ok(route.every(r => r.d <= 60 && !r.goalLeft), 'the player reaches every district centre (within 60 px) without getting stuck', route.filter(r => r.d > 60 || r.goalLeft).map(r => r.id));
  ok(route.every(r => r.lvOk), 'the player stands at each district\'s level when it arrives', route.filter(r => !r.lvOk).map(r => r.id + ':' + r.lv));
  // v720 PT: the new land: walls, water, bridges, the rim (tests/pt-shape.js and tests/pt-town.js have the whole of it)
  const land = await page.evaluate(() => { const L = window.HubCore.land.L, D = L.lay(), q = D.streets.find(s => s.X.length), m = L.along(q.P, q.s, q.X[0][0]), r = D.river[Math.floor(D.river.length * 0.55)], R = L.RIM; return { bridge: L.walk(m[0], m[1]), overWater: L.get(m[0], m[1], 3) > 0, water: L.why(r.x, r.y), rim: L.why(R.x + R.rx - 4, R.y), house: L.why(D.houses[0].x, D.houses[0].y), area: L.area(20) }; });
  ok(land.bridge && land.overWater && land.water === 2 && land.rim === 1 && land.house >= 4, 'water, the rim and a house stop a walker; a bridge carries one', land);
  ok(land.area.ratio > 2.94 && land.area.ratio < 3.06, 'the reachable ground is three times the old town\'s, within 2 %', land.area);
  // the cottage door opens pet care (bath, brush, nap) and the player stays in town (v626 HS: the house is gone)
  await page.evaluate(() => { const HC = window.HubCore; const p = HC.land.PT.w(28); HC.api.teleport(p.x, p.y + 90); });
  const DOOR = await page.evaluate(() => window.HubCore.land.PT.w(28));
  const house = await walkTo(DOOR.x, DOOR.y, 20);
  await page.waitForTimeout(400);
  const care = await page.evaluate(async () => { const HC = window.HubCore, n = HC.near(), text = document.querySelector('#hubUi').textContent.trim(); if (n) HC.usePlace(n); await new Promise(r => setTimeout(r, 400)); return { on: HC.on, near: n && n.id, text, sheet: window.__pp.sheetKind, nap: !!document.querySelector('#sheet [data-pt="nap"], #sheet [data-hub="care"][data-k="sleep"]') }; });
  ok(care.on && care.sheet && care.nap, 'at Wanderer House a press opens the home, with a nap in it; the player stays in town', { house, care });
  const cared = await page.evaluate(() => { const P = window.__pp, F = window.HubFacilities; P.st.clean = 30; F.care('bath'); const c = P.st.clean; F.care('sleep'); const a = P.st.asleep; F.care('wake'); P.closeSheet(); return { clean: c, slept: a, awake: !P.st.asleep }; });
  ok(cared.clean === 100 && cared.slept && cared.awake, 'a bath cleans, a nap puts the pet to sleep and it wakes', cared);
  // (v480 MG) the mini-game houses are gone: walking to the old observatory's door opens nothing, no stage list anywhere
  const G5 = await page.evaluate(() => window.HubCore.land.PT.w(5)); await page.evaluate(p => window.HubCore.api.teleport(p.x, p.y + 90), G5);
  const game = await walkTo(G5.x, G5.y, 20); await page.waitForTimeout(500);
  const card = await page.evaluate(() => { const P = window.__pp; return { mapOpen: P.mapOpen, stages: document.querySelectorAll('.tstage').length, gamePlaces: window.HubCore.places().filter(p => ['flappy', 'maze', 'shooter', 'blocks', 'sling', 'platform'].includes(p.id) || p.icon === 'game').length }; });
  ok(!card.mapOpen && !card.stages && !card.gamePlaces, 'no mini-game door or stage list in the town', { game, card });
  // the Adventure overlay over the town, then closed
  await page.evaluate(() => window.__pp.openMap()); await page.waitForTimeout(300);
  await page.evaluate(() => window.__pp.closeMap()); await page.waitForTimeout(300);
  const resumed = await page.evaluate(() => window.HubCore.on && !document.getElementById('hubWrap').hidden);
  ok(resumed, 'closing the Adventure overlay resumes the town');
  // the dock's Adventure button and the old town tab both come back to the hub
  await page.evaluate(() => { window.__pp.openMap(); window.__pp.dun.setMapTab('town'); });
  await page.waitForTimeout(200);
  ok(await page.evaluate(() => !window.__pp.mapOpen && window.HubCore.on), 'the retired town tab lands in the hub');
  // the prompt button appears beside a door and E uses it
  await page.evaluate(() => { const p = window.HubCore.land.PT.w(10); window.HubCore.api.teleport(p.x, p.y + 30); });
  await page.waitForTimeout(400);
  const prompt = await page.evaluate(() => { const b = document.querySelector('#hubUi .hub-prompt'); return b ? b.textContent.trim() : null; });
  ok(!!prompt, 'a prompt shows near the dojo door', prompt);
  // save and reload: the position comes back
  const saved = await page.evaluate(() => { const HC = window.HubCore; const p = HC.land.PT.w(19), s = HC.land.L.stand(p.x + 60, p.y + 90); HC.api.teleport(s[0], s[1]); window.__pp.st.hub.x = s[0]; window.__pp.st.hub.y = s[1]; window.__pp.saveLocalNow(); return { x: window.__pp.st.hub.x, y: window.__pp.st.hub.y }; });
  await page.reload(); await page.waitForFunction(() => window.__pp && window.__pp.st && window.HubCore && window.HubCore.hub, null, { timeout: 60000 }); await page.waitForTimeout(600);
  const after = await page.evaluate(() => ({ on: window.HubCore.on, x: Math.round(window.HubCore.hub.pet.x), y: Math.round(window.HubCore.hub.pet.y), saved: { x: window.__pp.st.hub.x, y: window.__pp.st.hub.y } }));
  ok(after.on && Math.abs(after.x - saved.x) < 2 && Math.abs(after.y - saved.y) < 2, 'a reload returns the player to where they stood', { saved, after });
  // v720 PT: a save made in the OLD town (no pt, crops growing) lands on the plaza and keeps its crops
  await page.evaluate(() => { const h = window.__pp.st.hub; delete h.pt; h.x = 2080; h.y = 850; h.lv = 1; h.plots[2] = { crop: 'carrot', g: 0.2, water: true }; h.found.lookout = 1; window.__pp.saveLocalNow(); });
  await page.reload(); await page.waitForFunction(() => window.__pp && window.__pp.st && window.HubCore && window.HubCore.hub, null, { timeout: 60000 }); await page.waitForTimeout(600);
  const oldSave = await page.evaluate(() => { const h = window.__pp.st.hub, H = window.HubCore.HUB, p = window.HubCore.hub.pet; return { d: Math.round(Math.hypot(p.x - H.spawn.x, p.y - H.spawn.y)), pt: h.pt, crop: h.plots[2].crop, found: h.found.lookout, stands: window.HubCore.land.L.walk(p.x, p.y) }; });
  ok(oldSave.d < 40 && oldSave.pt === 1 && oldSave.crop === 'carrot' && oldSave.found === 1 && oldSave.stands, 'an old town\'s save lands on the plaza, its crops and finds kept', oldSave);
  // an older save made indoors (st.hub.inside) reloads in town
  await page.evaluate(() => { window.__pp.st.hub.inside = true; window.__pp.saveLocalNow(); });
  await page.reload(); await page.waitForFunction(() => window.__pp && window.__pp.st && window.HubCore && window.HubCore.hub, null, { timeout: 60000 }); await page.waitForTimeout(500);
  const indoors = await page.evaluate(() => ({ on: window.HubCore.on, inside: !!window.__pp.st.hub.inside }));
  ok(indoors.on && !indoors.inside, 'a save made in the old house reloads in town', indoors);
  // frame cost in town, with everything present on this build
  await page.evaluate(() => { if (!window.HubCore.on) window.HubCore.enterHub(true); window.HubCore.api.teleport(window.HubCore.HUB.spawn.x, window.HubCore.HUB.spawn.y); });
  await page.waitForTimeout(3000); await page.evaluate(() => window.HubCore.resetStats()); await page.waitForTimeout(3000);
  const perf = await page.evaluate(() => window.HubCore.stats());
  console.log('frame ms (headless Chromium, swiftshader):', JSON.stringify({ avg: +perf.avg.toFixed(2), max: +perf.max.toFixed(1), frames: perf.frames, k: perf.k, view: perf.W + 'x' + perf.H }));
  if (process.env.SHOTS) await page.screenshot({ path: path.resolve(__dirname, '../shots/hub-plaza.png') });
  ok(!errors.length, 'no page errors', errors.slice(0, 8));
  console.log(bad ? 'FAILED ' + bad : 'all passed'); await browser.close(); process.exit(bad ? 1 : 0);
})();
