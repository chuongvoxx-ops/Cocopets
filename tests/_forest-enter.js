// (AF-stage) Ancient Forest in play: from Gaia into the forest and out again.
//   HTML=/abs/test.html /home/claude/work/slot.sh node tests/_forest-enter.js [cycles=20]
// 1 Gaia: the destination is on the chart beside Saltreach, its card opens, Enter starts the stage; nothing else on the
//   chart moved (every other spot where it was); no energy asked or spent; open to a brand-new game.
// 2 the stage: the forest's own module is the engine's stage module, the region's frame is the map, the party stands at
//   the survey tent with its kits, weapons, Animas; it walks (keys); a controller's stick and buttons work in the forest.
// 3 pause: Resume / Travel / Leave for Gaia, no Restart; Travel lists the camps; Leave is there in a fight too.
// 4 loot is banked without ending the stage (the sweep), and on leaving; leaving returns to Gaia; re-entering goes
//   straight in; a reload in the middle of a visit loses nothing banked and the next visit says it was resumed.
// 5 20 entries and exits: JS heap, live canvases and their pixels, live WebGL contexts, DOM nodes, listeners, after a
//   collection each time: no growth past the warm-up.
// Needs the engine hooks (AF-hooks, W1). Without them (STUB=1) the shell alone is exercised on a stand-in floor and the
// checks that need the real stage are listed as WAITING.
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const path = require('path'), fs = require('fs'), os = require('os');
let bad = 0, n = 0; const waiting = [], RES = {};
const ok = (c, m, x) => { n++; console.log((c ? 'ok   ' : 'FAIL ') + m + (x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 300))); if (!c) bad++; };
const SHOTS = process.env.SHOTS || '';
(async () => {
  const CYC = +(process.argv[2] || 20), STUB = process.env.STUB === '1';
  /* the build with the forest's namespace reachable from the test (the test hook has no AF yet: a copy with one line added) */
  const html = path.resolve(process.env.HTML || path.resolve(__dirname, '..', 'test.html')), src = fs.readFileSync(html, 'utf8'), at = src.lastIndexOf('window.__pp = {');
  const tmp = path.join(os.tmpdir(), 'af-enter-' + process.pid + '.html'); fs.writeFileSync(tmp, src.slice(0, at) + 'window.__AF = typeof AF !== "undefined" ? AF : null;\n' + src.slice(at));
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +(process.env.DPR || 1), hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('crash', () => errs.push('PAGE CRASHED'));
  const warns = []; p.on('console', m => { if (m.type() === 'warning' && /AF/.test(m.text())) warns.push(m.text().slice(0, 200)); });
  await p.addInitScript(stub => {
    if (stub) window.__AF_STUB = 1;
    const live = window.__canv = [], gls = window.__gls = [], mk = document.createElement.bind(document);
    const from = window.__from = new WeakMap();
    document.createElement = function (t, o) { const e = mk(t, o); if (String(t).toLowerCase() === 'canvas') { live.push(new WeakRef(e)); from.set(e, (new Error().stack || '').split('\n').slice(2, 5).map(l => (l.match(/:(\d+):\d+\)?$/) || [])[1]).join('<')); } return e; };
    window.__by = () => { const out = {}; for (const w of live) { const c = w.deref(); if (c) { const k = from.get(c) || '?'; out[k] = (out[k] || 0) + 1; } } return out; };
    if (window.OffscreenCanvas) { const OC = window.OffscreenCanvas; window.OffscreenCanvas = function (w, h) { const c = new OC(w, h); live.push(new WeakRef(c)); return c; }; window.OffscreenCanvas.prototype = OC.prototype; }
    const gc0 = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, a) { const c = gc0.call(this, k, a); if (c && /webgl/.test(String(k)) && !c.__seen) { c.__seen = 1; gls.push(new WeakRef(c)); } return c; };
    window.__count = () => { if (window.gc) { window.gc(); window.gc(); } let cv = 0, px = 0, gl = 0; for (const w of live) { const c = w.deref(); if (c) { cv++; px += c.width * c.height; } } for (const w of gls) { const g = w.deref(); if (g && !(g.isContextLost && g.isContextLost())) gl++; }
      return { heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e4) / 100 : -1, canvases: cv, mpx: Math.round(px / 1e4) / 100, gl, dom: document.getElementsByTagName('*').length, listeners: window.__AF ? window.__AF.listeners() : -1 }; };
  }, STUB);
  await p.goto('file://' + tmp); await p.waitForFunction(() => window.__pp, null, { timeout: 30000 }); await p.waitForTimeout(1500);
  const E = f => p.evaluate(f), state = () => E(() => { const P = window.__pp, a = P.arc; return { open: a.open, state: a.state, paused: a.paused, map: P.mapOpen, panel: !document.getElementById('arcPanel').hidden, ready: !document.getElementById('arcReady').hidden }; });
  const click = sel => p.evaluate(q => { const e = document.querySelector(q); if (!e) return false; e.click(); return true; }, sel);
  const until = async (f, ms) => { try { await p.waitForFunction(f, null, { timeout: ms || 30000 }); return true; } catch (e) { return false; } };   /* (the test machine draws in software: game time runs slower than the clock, so the test waits on what it wants to see) */
  const waitState = async (s, ms) => { try { await p.waitForFunction(q => window.__pp.arc.state === q, s, { timeout: ms || 90000 }); return true; } catch (e) { return false; } };
  ok(await E(() => !!window.__AF && typeof window.__AF.game.start === 'function'), 'the build carries the forest');
  /* a brand-new game, tired, nothing unlocked: the forest must still be open */
  await E(() => { const P = window.__pp; P.quickStart('Scout'); P.st.energy = 2; });
  await p.waitForTimeout(1500);

  /* ---- 1 Gaia ---- */
  await E(() => window.__pp.openMap()); await p.waitForTimeout(1200);
  const spots = await E(() => Array.from(document.querySelectorAll('#worldPan .wm-spot')).map(e => [e.dataset.wm, e.dataset.id || '', e.style.left, e.style.top].join(':')));
  const forestSpot = spots.find(s => s.startsWith('forest:'));
  ok(!!forestSpot, 'Gaia has the Ancient Forest as a destination of its own', forestSpot);
  { const P = await E(() => { const W = window.__pp.WorldMap.PLACES, sr = W.extras.find(e => e.name === 'Saltreach'); return { f: W.forest, sr, rifts: Object.keys(W.rifts).length, gates: Object.keys(W.gates).length, extras: W.extras.length, town: W.town, tower: W.tower }; });
    ok(P.f && Math.hypot(P.f.x - P.sr.x, P.f.y - P.sr.y) < 110 && P.f.x < 400 && P.f.y > 750, 'on the south-west coast beside Saltreach', { forest: P.f, saltreach: [P.sr.x, P.sr.y] });
    ok(P.rifts === 14 && P.gates === 13 && P.extras === 13 && P.town.x === 400 && P.town.y === 825 && P.tower.x === 868 && P.tower.y === 540, 'every rift, gate, town, tower and place on the roads is where it was', { rifts: P.rifts, gates: P.gates, extras: P.extras });
    ok(spots.length === 2 + (await E(() => window.__pp.RIFT_PLAN.filter(r => !r.final).length + window.__pp.RIFT_PLAN.filter(r => !r.final && r.gate).length)) + 1 + 13 + 1 + (await E(() => (window.__pp.riftOpen('rlyeh') ? 1 : 0))), 'the chart\'s buttons: all the old ones and one more', spots.length); }
  if (SHOTS) { await p.screenshot({ path: path.join(SHOTS, 'af-gaia.png') });   /* (and the chart itself round the new place, at its own resolution) */
    const url = await E(() => { const cv = document.querySelector('#worldCanvas canvas'), K = cv.width / window.__pp.WorldMap.W, o = document.createElement('canvas'); o.width = Math.round(420 * K); o.height = Math.round(420 * K); o.getContext('2d').drawImage(cv, Math.round(20 * K), Math.round(690 * K), o.width, o.height, 0, 0, o.width, o.height); return o.toDataURL('image/png'); });
    fs.writeFileSync(path.join(SHOTS, 'af-gaia-chart.png'), Buffer.from(url.split(',')[1], 'base64')); }
  await E(() => { document.querySelector('#worldPan .wm-forest').click(); }); await p.waitForTimeout(400);
  const card = await E(() => { const c = document.getElementById('mapCard'); return { hidden: c.hidden, text: c.textContent, enter: !!c.querySelector('[data-wcard="forest"]'), label: (c.querySelector('[data-wcard="forest"]') || {}).textContent }; });
  ok(!card.hidden && /Ancient Forest/.test(card.text) && card.enter && card.label === 'Enter' && /no energy/i.test(card.text), 'its card: name, what it is, Enter', card.text.slice(0, 120));
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'af-gaia-card.png') });
  const before = await E(() => { const s = window.__pp.st; return { energy: s.energy, coins: s.coins, crystals: s.crystals, best: s.dun.best, rift: JSON.stringify(s.rift), af: JSON.stringify(s.af) }; });
  await E(() => { document.querySelector('#mapCard [data-wcard="forest"]').click(); });
  const tLoad = Date.now(); ok(await waitState('ready', 480000), 'Enter builds the stage behind the loading picture (a tired pet at 2% energy is not turned away): ' + Math.round((Date.now() - tLoad) / 1000) + ' s here, the first stage of the page (software GL)', await state());
  const rc = await E(() => { const r = document.getElementById('arcReady'); return { shown: !r.hidden, text: r.textContent.slice(0, 80), name: document.getElementById('arcName').textContent, goal: document.getElementById('arcGoal').textContent }; });
  ok(rc.shown && /Ancient Forest/.test(rc.text) && rc.name === 'Ancient Forest', 'a first visit shows the forest\'s own Start card', rc);
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'af-ready.png') });
  await E(() => { document.querySelector('#arcReady .btn').click(); }); ok(await waitState('play', 10000), 'Start: play');
  await p.waitForTimeout(800);

  /* ---- 2 the stage ---- */
  const S = await E(() => { const P = window.__pp, A = window.__AF, d = P.arc.game._dbg, L = A.game.live(), F = d.F, s = P.st; return { forest: !!F.forest, at: F.forest, rift: !!(d.RIFT && d.RIFT.forest), names: d.RIFT && d.RIFT.names, MW: d.M.MW, MH: d.M.MH, standIn: !!d.M.standIn, me: [d.me.x, d.me.y], party: d.party.length, energy: s.energy, visits: A.visit.count, inside: A.visit.inside, stub: !!(L && L.stub), hooked: A.game.hooked, hasLoot: typeof P.arc.game.takeLoot === 'function', mons: d.mons.length, boss: !!d.g.boss, hp: d.me.hp, goal: document.getElementById('arcGoal').textContent, kit: Object.keys(d.KIT || {}), anima: !!(F.pet && 'anima' in F.pet), fiend: !!F.fiend, rules: d.RULES ? 1 : 0 }; });
  const hooked = S.rift && S.hooked;
  console.log('     stage: ' + JSON.stringify(S));
  ok(S.forest && S.energy > before.energy - 1 && S.energy > 0.5, 'in the forest, and no energy was spent (a stage\'s fee is 3; the pet had ' + before.energy + '% and has ' + S.energy.toFixed(2) + '%: only the minutes passing)', { energy: S.energy });
  ok(S.visits === 1 && S.inside, 'the visit is marked in the save');
  ok(S.party >= 1 && S.kit.length >= 2 && S.anima && !S.fiend, 'the party and its kit as in every other stage (attacks, the team\'s Anima slot); no Tower fiend, no floor boss', { kit: S.kit });
  if (hooked) {
    ok(S.rift && S.names && S.names.includes('world') && S.names.includes('camp') && S.names.includes('audio'), 'the forest\'s own module is the engine\'s stage module', S.names);
    if (S.names.includes('hunt')) { const hs = await E(() => { const A = window.__AF, h = A.game.live().made.hunt; return { ref: h.state() === window.__pp.st.af.hunt, on: h.state().on, n: h.roster().length, clock: Math.abs(h.now() - A.clock.now()) < 2000 }; }); ok(hs.ref && hs.on === 1 && hs.clock, 'the hunt director runs in the stage on the forest clock, its state the save\'s own branch', hs); }
    ok(S.MW === 656 && S.MH === 704, 'the region\'s frame is the map', [S.MW, S.MH]);
    ok(Math.abs(S.me[0] - 306.5) < 6 && Math.abs(S.me[1] - 674.5) < 6, 'the party stands at the survey tent (01 P)', S.me);
    ok(S.mons === 0 || S.names.includes('pop'), 'no Tower monsters were rolled onto it', S.mons); ok(!S.boss, 'and no floor boss');
    ok(/Sunward Strand/.test(S.goal), 'the HUD names the district', S.goal);
  } else waiting.push('the forest module as the engine\'s stage module (H1 + RIFT = AF.game.create)', 'the 656 x 704 map', 'the spawn at 01 P', 'no rolled monsters / boss', 'the district on the HUD');
  /* walk with the keys */
  const walk = async (key, ms) => { const a = await E(() => { const m = window.__pp.arc.game._dbg.me; return [m.x, m.y]; }); await p.keyboard.down(key); await p.waitForTimeout(ms); await p.keyboard.up(key); await p.waitForTimeout(150); const c = await E(() => { const m = window.__pp.arc.game._dbg.me; return [m.x, m.y]; }); return [c[0] - a[0], c[1] - a[1]]; };
  await p.waitForTimeout(2600);   /* (the stage's opening seconds) */
  const w1 = await walk('ArrowRight', 1200), w2 = await walk('ArrowUp', 1200);
  ok(w1[0] > 0.5 && Math.abs(w1[1]) < 0.5 && w2[1] < -0.5 && Math.abs(w2[0]) < 0.5, 'the party walks (arrow keys): east ' + w1[0].toFixed(2) + ' tiles, north ' + (-w2[1]).toFixed(2), [w1, w2]);
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'af-walk.png') });
  /* the keys G and M reach the stage; a controller in the forest: stick, B, X, Y, Start */
  const pad = await E(async () => { const P = window.__pp, a = P.arc, seen = []; const k0 = a.game.key; a.game.key = function (k, on) { if (on) seen.push(k); return k0.apply(this, arguments); };
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'g', bubbles: true })); document.dispatchEvent(new KeyboardEvent('keyup', { key: 'g', bubbles: true })); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true })); document.dispatchEvent(new KeyboardEvent('keyup', { key: 'm', bubbles: true }));
    const btn = (on) => ({ pressed: !!on, value: on ? 1 : 0 }); const fake = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => btn(false)) }; const g0 = navigator.getGamepads; navigator.getGamepads = () => [fake]; window.dispatchEvent(new Event('gamepadconnected'));
    const frames = n => new Promise(r => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }); const m = a.game._dbg.me;
    await frames(3); const x0 = m.x; fake.axes[0] = -0.9; await frames(40); const dx = x0 - m.x; fake.axes[0] = 0;   /* (west, back the way the keys walked: open ground) */ await frames(4); const x1 = m.x; await frames(10); const still = Math.abs(m.x - x1) < 0.3;
    fake.buttons[1] = btn(true); await frames(3); fake.buttons[1] = btn(false); fake.buttons[2] = btn(true); await frames(3); fake.buttons[2] = btn(false); fake.buttons[3] = btn(true); await frames(3); fake.buttons[3] = btn(false); await frames(3);
    fake.buttons[9] = btn(true); await frames(3); const paused = a.paused; fake.buttons[9] = btn(false); await frames(2); if (a.paused) P.togglePause(false); await frames(2);
    navigator.getGamepads = g0; a.game.key = k0; return { seen, dx, still, paused, keys: Object.keys(a.keys).filter(k => a.keys[k]) }; });
  ok(pad.seen.includes('act') && pad.seen.includes('map'), 'G and M reach the stage as the interact action and the map', pad.seen); pad.seen = pad.seen.filter(k => k !== 'left');
  ok(pad.dx > 0.5 && pad.still, 'a controller\'s left stick moves the party (' + pad.dx.toFixed(2) + ' tiles) and lets go', pad);
  ok(pad.seen.includes('dodge') && pad.seen.filter(k => k === 'act').length >= 2 && pad.seen.filter(k => k === 'map').length >= 2 && pad.paused && pad.keys.length === 0, 'B dodges, X interacts, Y opens the map, Start pauses; nothing is left held', pad.seen);

  /* (how far the stick, the drift and the dodge took the party depends on this machine's frame rate: where it stands is
     compared with the camp's own answer, then it walks on from the tent, set there by the test) */
  if (hooked) { const w = await E(() => { const A = window.__AF, d = window.__pp.arc.game._dbg, L = A.game.live(), c = A.camps.of(1), at = Math.hypot(d.me.x - c.x, d.me.y - c.y), here = L.made.camp.here(); L.made.world.place(d.me, c.x, c.y, c.z); d.cam.x = c.x; d.cam.y = c.y; return { at: Math.round(at * 100) / 100, r: c.r, here }; });
    ok(Math.abs(w.at - w.r) < 1 || (w.at <= w.r) === (w.here === 1), 'the camp knows whether the party stands in it: ' + w.at + ' tiles from the tent, the camp reaches ' + w.r, w); await until(() => window.__AF.game.live().made.camp.here() === 1, 30000); }

  /* ---- 3 pause ---- */
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  const pz = await E(() => { const el = document.getElementById('arcPanel'); return { shown: !el.hidden, paused: window.__pp.arc.paused, btns: Array.from(el.querySelectorAll('.ar-row .btn')).map(b => b.textContent.trim()), restart: !!el.querySelector('[data-arc="retry"]'), text: el.textContent.slice(0, 60), sizes: Array.from(el.querySelectorAll('.ar-row .btn')).map(b => Math.round(b.getBoundingClientRect().height)) }; });
  ok(pz.shown && pz.paused && JSON.stringify(pz.btns) === '["Resume","Travel","Leave for Gaia"]' && !pz.restart, 'the pause panel: Resume / Travel / Leave for Gaia, no Restart', pz.btns);
  ok(pz.sizes.every(h => h >= 44), 'its buttons are at least 44 px tall', pz.sizes);
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'af-pause.png') });
  await click('#arcPanel [data-af="travel"]'); await p.waitForTimeout(200);
  const tv = await E(() => { const el = document.getElementById('arcPanel'); return { rows: Array.from(el.querySelectorAll('.af-camp')).map(r => r.textContent.replace(/\s+/g, ' ').trim()), go: el.querySelectorAll('[data-af="camp"]').length, leave: !!el.querySelector('[data-arc="quit"]'), back: !!el.querySelector('[data-af="back"]') }; });
  if (hooked) ok(tv.rows.length === 3 && /Survey Tent/.test(tv.rows[0]) && /Here/.test(tv.rows[0]) && /Unknown camp/.test(tv.rows[1]) && /Unknown camp/.test(tv.rows[2]) && tv.go === 0 && tv.leave && tv.back, 'Travel: the three camps; the tent is here, the two not found are unnamed and locked; leaving is on this page too', tv.rows);
  else { ok(tv.leave && tv.back, 'Travel opens, with Back and Leave (no camps without the stage module)', tv.rows); waiting.push('the camp list in play'); }
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'af-travel.png') });
  await click('#arcPanel [data-af="back"]'); await p.waitForTimeout(150);
  await click('#arcPanel [data-arc="resume"]'); await p.waitForTimeout(250);
  ok(!(await state()).paused, 'Resume: play again');

  /* ---- 3b camps in play: discovery, defeat, travel; the bed ---- */
  if (hooked) {
    const au = await E(async () => { const A = window.__AF, P = window.__pp, a = A.game.live().made.audio; await new Promise(r => setTimeout(r, 700)); const on = a.state(); P.st.sound = false; await new Promise(r => setTimeout(r, 500)); const off = a.state(); P.st.sound = true; await new Promise(r => setTimeout(r, 500)); return { on, off, back: a.state(), cue: a.cue('call', { sp: 'brinebuck' }) }; });
    ok(au.on.d === 1 && au.on.beds === 1 && (au.on.ctx !== 'running' || au.on.level > 0), 'the district\'s bed plays (Sunward Strand)', au.on); ok(au.off.level === 0 && (au.back.ctx !== 'running' || au.back.level > 0), 'the game\'s Sound switch silences it and brings it back', [au.off.level, au.back.level]);
    const c1 = await E(async () => { const P = window.__pp, A = window.__AF, d = P.arc.game._dbg, L = A.game.live(), camp = L.made.camp, W = L.made.world, me = d.me, o5 = A.camps.of(5), wait = ms => new Promise(r => setTimeout(r, ms));
      const was = { here: camp.here(), seen5: A.camps.seen(5), can5: camp.canTravel(5).why };
      W.place(me, o5.x + 1, o5.y, o5.z); d.cam.x = me.x; d.cam.y = me.y; await wait(1200);   /* (the test's own way there: set down beside 05 O) */
      const found = { here: camp.here(), seen5: A.camps.seen(5), last: A.camps.last().d, saved: P.st.af.camp };
      W.place(me, o5.x + 9, o5.y, o5.z); await wait(700); const out = { here: camp.here(), can1: camp.canTravel(1) };
      me.inv = 0; me.hurtT = 9; const hp0 = d.ST.hp; d.hurtPet(1e9, null); const hook = { hp: me.hp, dead: me.dead, carrying: A.game.carrying(), can1: camp.canTravel(1).why, state: P.arc.state };
      for (let i = 0; i < 300 && A.game.carrying(); i++) await wait(100); await wait(300); const back = { here: camp.here(), at: [me.x, me.y], hp: me.hp, full: hp0, dead: me.dead, state: P.arc.state, camDx: Math.abs(d.cam.x - me.x) + Math.abs(d.cam.y - me.y), down: d.party.filter(m => m.down).length };
      return { was, found, out, hook, back, o5: [o5.x, o5.y] }; });
    ok(c1.was.here === 1 && !c1.was.seen5 && c1.was.can5 === 'unknown', 'a camp not yet found cannot be travelled to', c1.was);
    ok(c1.found.here === 5 && c1.found.seen5 && c1.found.last === 5 && JSON.stringify(c1.found.saved) === '{"seen":[1,5],"last":5}', 'walking into 05 O finds it: discovered, the last safe camp, in the save', c1.found);
    ok(c1.out.here === 0 && c1.out.can1.ok === true, 'out of it, out of combat: travel to the tent is open', c1.out);
    ok(c1.hook.hp >= 1 && !c1.hook.dead && c1.hook.carrying && c1.hook.state === 'play' && c1.hook.can1 === 'busy', 'the last pet knocked out: the stage does not end; the party is carried', c1.hook);
    ok(c1.back.here === 5 && Math.hypot(c1.back.at[0] - c1.o5[0], c1.back.at[1] - c1.o5[1]) < 2.5 && c1.back.hp === c1.back.full && !c1.back.dead && c1.back.down === 0 && c1.back.state === 'play' && c1.back.camDx < 1.5, 'to the most recent safe camp (05 O), standing and whole, the view with it', c1.back);
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'af-camp05.png') });
    await until(() => window.__AF.game.live().made.camp.canTravel(1).ok, 40000);   /* (the fight's six seconds of game time pass) */
    await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    if (S.names.includes('hunt')) {   /* the camp lure (the hunt director) */
      const hasLure = await click('#arcPanel [data-af="svc"][data-k="lure"]'); await p.waitForTimeout(200);
      const l1 = await E(() => { const el = document.getElementById('arcPanel'); return { rows: el.querySelectorAll('.af-camp').length, call: el.querySelectorAll('[data-af="lure"]').length, text: el.textContent.slice(0, 60) }; });
      const sp = await E(() => { const b = document.querySelector('#arcPanel [data-af="lure"]'); if (!b) return -9; const v = +b.dataset.sp; b.click(); return v; }); await p.waitForTimeout(200);
      const l2 = await E(() => { const A = window.__AF, h = A.game.live().made.hunt, el = document.getElementById('arcPanel'); return { want: h.want(), saved: window.__pp.st.af.hunt.want, called: /Called/.test(el.textContent), ref: h.state() === window.__pp.st.af.hunt }; });
      ok(hasLure && l1.rows === 7 && l1.call >= 3, 'in a camp the pause panel offers the lure: the seven great beasts', l1);
      ok(l2.want.sp === sp && l2.want.by === 'lure' && l2.saved === sp && l2.called && l2.ref, 'Call: the hunt director holds the wish (hunt.lure), and it is in the save', l2);
      if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'af-lure.png') });
      await click('#arcPanel [data-af="back"]'); await p.waitForTimeout(150);
    }
    await click('#arcPanel [data-af="travel"]'); await p.waitForTimeout(200);
    const t2 = await E(() => { const el = document.getElementById('arcPanel'); return { rows: Array.from(el.querySelectorAll('.af-camp')).map(r => r.textContent.replace(/\s+/g, ' ').trim()), go: Array.from(el.querySelectorAll('[data-af="camp"]')).map(b => b.dataset.d) }; });
    ok(t2.rows.length === 3 && /Survey Tent/.test(t2.rows[0]) && /Go/.test(t2.rows[0]) && /Basin Camp/.test(t2.rows[1]) && /Here/.test(t2.rows[1]) && /Unknown camp/.test(t2.rows[2]) && JSON.stringify(t2.go) === '["1"]', 'Travel now offers the survey tent (Go), names the camp found (Here), keeps the third unnamed', t2.rows);
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'af-travel2.png') });
    await click('#arcPanel [data-af="camp"][data-d="1"]'); await p.waitForTimeout(300); await until(() => !window.__AF.game.carrying() && window.__AF.game.live().made.camp.here() === 1, 40000); await p.waitForTimeout(300);
    const t3 = await E(() => { const P = window.__pp, A = window.__AF, d = P.arc.game._dbg, camp = A.game.live().made.camp, t = A.camps.of(1); return { paused: P.arc.paused, here: camp.here(), dist: Math.hypot(d.me.x - t.x, d.me.y - t.y), last: A.camps.last().d, carrying: A.game.carrying(), cam: Math.abs(d.cam.x - d.me.x) + Math.abs(d.cam.y - d.me.y) }; });
    ok(!t3.paused && t3.here === 1 && t3.dist < 2.5 && t3.last === 1 && !t3.carrying && t3.cam < 1.5, 'Go: the party is carried to the survey tent and play goes on there', t3);
    const t4 = await E(() => { const A = window.__AF, d = window.__pp.arc.game._dbg, camp = A.game.live().made.camp; d.me.hurtT = 0; const a = camp.canTravel(5).why; d.me.hurtT = 9; camp.pursuitWhen(() => true); const b = camp.canTravel(5).why; camp.pursuitWhen(null); return { fight: a, pursuit: b, calm: camp.canTravel(5).ok }; });
    ok(t4.fight === 'combat' && t4.pursuit === 'pursuit' && t4.calm === true, 'in play: no field travel in a fight, none during a pursuit, open when calm', t4);
  } else waiting.push('camps in play: discovery, defeat by g.koHook, travel');

  /* ---- 4 loot, leave, re-enter, reload ---- */
  if (hooked && S.hasLoot) {
    const sw = await E(() => { const P = window.__pp, A = window.__AF, g = P.arc.game._dbg.g, c0 = P.st.coins, k0 = P.st.dun.kills; g.coins += 40; g.kills += 2; const got = A.game.sweep('test'), again = A.game.sweep('test'); return { got, again, dc: P.st.coins - c0, dk: P.st.dun.kills - k0, left: g.coins, state: P.arc.state, saved: JSON.parse(localStorage.getItem('pocket-pet-v1')).coins === P.st.coins }; });
    ok(sw.got && sw.dc === sw.got.coins && sw.dc >= 40 && sw.dk === 2 && sw.again === null && sw.state === 'play' && sw.saved, 'a sweep banks what the run holds (coins, kills) and writes it, the stage still playing; a second sweep banks nothing', sw);
    const tm = await E(async () => { const P = window.__pp, g = P.arc.game._dbg.g, c0 = P.st.coins; g.coins += 25; const t0 = performance.now(), g0 = g.t; while (performance.now() - t0 < 90000 && P.st.coins === c0) await new Promise(r => setTimeout(r, 250)); return { dc: P.st.coins - c0, s: Math.round((performance.now() - t0) / 100) / 10, game: Math.round((g.t - g0) * 10) / 10 }; });
    ok(tm.dc >= 25 && tm.game <= 21, 'and by itself within 20 s of play out of combat (' + tm.game + ' s of game time, ' + tm.s + ' s on the clock here)', tm);
  } else waiting.push('the loot sweep in play (H9 takeLoot)');
  const loot = await E(() => { const P = window.__pp, g = P.arc.game._dbg.g; g.coins += 30; return { c0: P.st.coins, has: typeof P.arc.game.takeLoot === 'function' }; });
  /* leave, in the middle of a "fight": always possible */
  await E(() => { const d = window.__pp.arc.game._dbg; d.me.hurtT = 0; }); await p.keyboard.press('Escape'); await p.waitForTimeout(250);
  const lv = await E(() => { const el = document.getElementById('arcPanel'); const b = el.querySelector('[data-arc="quit"]'); return { there: !!b, disabled: b ? b.disabled : null }; });
  ok(lv.there && !lv.disabled, 'Leave for Gaia is offered in a fight too: nothing has to be cleared, killed, found or paid');
  await click('#arcPanel [data-arc="quit"]'); await p.waitForTimeout(600);
  const out = await E(() => { const P = window.__pp, A = window.__AF, s = P.st; return { open: P.arc.open, map: P.mapOpen, tab: P.dun.tab, coins: s.coins, energy: s.energy, inside: A.visit.inside, live: !!A.game.live(), spot: !!document.querySelector('#worldPan .wm-forest'), card: document.getElementById('mapCard').textContent.slice(0, 40), saved: JSON.parse(localStorage.getItem('pocket-pet-v1')).af.core.in }; });
  ok(!out.open && out.map && out.tab === 'world' && out.spot, 'leaving returns to Gaia by the game\'s own way back to the map', out);
  ok(!out.inside && !out.live && out.saved === 0, 'the visit is closed in the save');
  if (loot.has) ok(out.coins >= loot.c0 + 30, 'what the run still held was banked on the way out (+' + (out.coins - loot.c0) + ' coins)'); else waiting.push('banking on leave (H9 takeLoot)');
  ok(out.energy > before.energy - 1 && out.energy > 0.5, 'leaving cost nothing', { energy: out.energy });
  { const u = await E(() => { const s = window.__pp.st; return { crystals: s.crystals, best: s.dun.best, rift: JSON.stringify(s.rift) }; }); ok(u.crystals === before.crystals && u.best === before.best && u.rift === before.rift, 'crystals, the Tower\'s progress and the rifts\' state are untouched by a visit'); }
  /* re-enter: straight in */
  await click('#worldPan .wm-forest'); await p.waitForTimeout(300);
  const card2 = await E(() => (document.querySelector('#mapCard [data-wcard="forest"]') || {}).textContent);
  ok(card2 === 'Return', 'the card now says Return', card2);
  await click('#mapCard [data-wcard="forest"]'); ok(await waitState('play', 120000), 're-entering goes straight into play (no Start card)');
  const v2 = await E(() => ({ n: window.__AF.visit.count, inside: window.__AF.visit.inside, energy: window.__pp.st.energy })); ok(v2.n === 2 && v2.inside && v2.energy > before.energy - 1 && v2.energy > 0.5, 'the second visit, still free', v2);
  await p.waitForTimeout(1500);
  /* a reload in the middle of the visit */
  const mid = await E(() => { const P = window.__pp, A = window.__AF, g = P.arc.game._dbg.g; g.coins += 20; const got = A.game.sweep('test'); P.saveLocalNow(); return { coins: P.st.coins, got, clk: A.clock.now(), tx: P.st.af.core.tx.length }; });
  await p.reload({ timeout: 240000 }); await p.waitForFunction(() => window.__pp && window.__pp.st, null, { timeout: 240000 }); await p.waitForTimeout(3000);
  const rl = await E(() => { const P = window.__pp, A = window.__AF, s = P.st; return { name: s.name, coins: s.coins, in: s.af.core.in, n: s.af.core.n, clk: A.clock.now(), tx: s.af.core.tx.length, open: P.arc.open, camp: s.af.camp }; });
  ok(rl.name === 'Scout' && rl.coins === mid.coins && rl.tx === mid.tx, 'a reload in the middle of a visit: the save is whole, everything banked is still there', rl);
  ok(rl.in === 1 && !rl.open && rl.clk >= mid.clk, 'the game comes back in town as after any stage; the save remembers the visit was cut short; the forest clock went on (' + (rl.clk - mid.clk) + ' ms)', { in: rl.in, clk: [mid.clk, rl.clk] });
  let resumed = null; await E(() => { window.__res = null; window.__AF.on('af:enter', o => { window.__res = o; }); window.__pp.openMap(); }); await p.waitForTimeout(1000);
  await E(() => window.startForestT = window.__AF.game.start()); ok(await waitState('play', 120000), 'entering again after the reload'); resumed = await E(() => window.__res);
  ok(resumed && resumed.resumed === true && resumed.first === false, 'af:enter says the last visit was cut short (resumed)', resumed);
  await p.waitForTimeout(800); await E(() => window.__pp.closeArcade()); await p.waitForTimeout(500);

  /* ---- 5 twenty entries and exits ---- */
  await cycles(false);
  /* the same twenty with a Tower floor (floor 1, the same party, the same walk): what the engine itself leaves behind a stage.
     The forest is judged against it, not against zero: the engine keeps some pictures between stages on purpose */
  if (process.env.BASE !== '0') { await E(() => { const s = window.__pp.st; s.unlockAll = true; s.energy = 100; }); await cycles(true); }
  async function cycles(tower) {
  const rows = []; const base = await E(() => window.__count()), by0 = {}; console.log('     ' + (tower ? 'TOWER floor 1' : 'FOREST') + ', before the cycles: ' + JSON.stringify(base));
  for (let k = 1; k <= CYC; k++) {
    if (tower) { await E(() => window.__pp.dun.startDungeon(1)); if (!(await waitState('ready', 120000))) { ok(false, 'tower cycle ' + k + ' loaded', await state()); break; } await E(() => window.__pp.beginPlay()); }
    else await E(() => window.__AF.game.start());
    if (!(await waitState('play', 120000))) { ok(false, 'cycle ' + k + ' reached play', await state()); break; }
    await p.keyboard.down(k % 2 ? 'ArrowRight' : 'ArrowLeft'); await p.waitForTimeout(700); await p.keyboard.up(k % 2 ? 'ArrowRight' : 'ArrowLeft');
    if (k % 5 === 0) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); await E(() => { const q = document.querySelector('#arcPanel [data-arc="quit"]'); if (q) q.click(); else window.__pp.closeArcade(); }); } else await E(() => window.__pp.closeArcade());
    await p.waitForTimeout(400); const c = await E(() => window.__count()); c.k = k; rows.push(c); console.log('     cycle ' + String(k).padStart(2) + ': ' + JSON.stringify(c));
    if (k === Math.min(5, CYC - 1)) Object.assign(by0, await E(() => window.__by()));
  }
  if (rows.length === CYC && CYC >= 10) { const a = rows[Math.min(4, CYC - 2)], z = rows[CYC - 1], mid2 = rows.slice(4), max = k => Math.max(...mid2.map(r => r[k])), min = k => Math.min(...mid2.map(r => r[k])), per = k => (z[k] - a[k]) / (CYC - 5), who = tower ? 'TOWER  ' : 'FOREST ';
    /* which makers' canvases grew between cycle 5 and the last (line numbers of the build, mapped to source files) */
    const by1 = await E(() => window.__by()), marks = []; { let ln = 1, i = 0; const re = /\/\* ===== (\S+\.js) ===== \*\//g; let m, last = 0, lines = 0; while ((m = re.exec(src))) { for (let j = last; j < m.index; j++) if (src.charCodeAt(j) === 10) lines++; last = m.index; marks.push([lines + 1 + 1, m[1]]); } }
    const fileOf = l => { l = +l; let f = '?'; for (const [n0, name] of marks) { if (n0 <= l) f = name; else break; } return f + ':' + l; }, grew = Object.keys(by1).map(k => [k, (by1[k] || 0) - (by0[k] || 0)]).filter(e => e[1] > 0).sort((x, y) => y[1] - x[1]).slice(0, 6);
    console.log('     ' + who + 'canvases that grew, cycle 5 -> ' + CYC + ': ' + (grew.length ? grew.map(e => '+' + e[1] + ' ' + e[0].split('<').map(fileOf).join(' < ')).join(' | ') : 'none'));
    console.log('     ' + who + 'per cycle (5 -> ' + CYC + '): heap ' + per('heap').toFixed(3) + ' MB, canvases ' + per('canvases').toFixed(2) + ', pixels ' + per('mpx').toFixed(3) + ' Mpx, GL ' + per('gl').toFixed(2) + ', DOM ' + per('dom').toFixed(2));
    if (tower) { RES.tower = { heap: per('heap'), canvases: per('canvases'), mpx: per('mpx') }; const f = RES.forest;
      if (f) { ok(f.heap <= Math.max(0.05, RES.tower.heap * 1.5 + 0.03), 'the heap a visit leaves behind is of the size a Tower floor leaves (within half as much again + 0.03 MB): ' + f.heap.toFixed(3) + ' MB a visit for ' + RES.tower.heap.toFixed(3) + ' MB a floor');
        ok(f.canvases <= Math.max(0.3, RES.tower.canvases * 1.5 + 0.3), 'and the canvases (the same tolerance): ' + f.canvases.toFixed(2) + ' a visit for ' + RES.tower.canvases.toFixed(2) + ' a floor'); }
      return; }
    RES.forest = { heap: per('heap'), canvases: per('canvases'), mpx: per('mpx') };
    ok(z.mpx <= a.mpx + 0.5, 'live canvas pixels do not grow from cycle 5 to ' + CYC + ': ' + a.mpx + ' -> ' + z.mpx + ' Mpx (' + a.canvases + ' -> ' + z.canvases + ' canvases)');
    ok(z.gl <= a.gl, 'live WebGL contexts do not grow: ' + a.gl + ' -> ' + z.gl);
    ok(z.listeners === a.listeners && z.dom <= a.dom + 5, 'forest listeners and DOM nodes are where they were: ' + a.listeners + ' -> ' + z.listeners + ' listeners, ' + a.dom + ' -> ' + z.dom + ' nodes');
    const slope = per('heap'); ok(slope < 0.35, 'the JS heap after a collection: ' + a.heap + ' MB at cycle 5, ' + z.heap + ' MB at cycle ' + CYC + ' (' + slope.toFixed(3) + ' MB a cycle; range ' + min('heap') + '..' + max('heap') + ')');
    const fin = await E(() => { const A = window.__AF, s = window.__pp.st; return { n: A.visit.count, inside: A.visit.inside, live: !!A.game.live(), af: JSON.stringify(s.af).length, tx: s.af.core.tx.length }; }); ok(fin.n === 3 + CYC && !fin.inside && !fin.live && fin.af < 24000, (3 + CYC) + ' visits counted, none open, the sub-tree ' + fin.af + ' bytes', fin); }
  }
  ok(errs.length === 0, 'no page errors', errs.slice(0, 4)); ok(warns.length === 0, 'no forest module complained', warns.slice(0, 4));
  if (waiting.length) console.log('WAITING on the engine hooks (' + waiting.length + '): ' + waiting.join('; '));
  console.log(bad ? `${bad} of ${n} FAILED` : `forest enter: ${n} checks passed` + (waiting.length ? ' (shell only: ' + waiting.length + ' proofs wait for the hooks)' : ''));
  await b.close(); try { fs.unlinkSync(tmp); } catch (e) {} process.exit(bad ? 1 : 0);
})();
