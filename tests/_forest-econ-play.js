// (AF-econ, W6) Ancient Forest: mining and the kill grants ON THE REAL STAGE (one page session, software GL).
//   HTML=/abs/test.html [SHOTS=/dir] /home/claude/work/slot.sh node tests/_forest-econ-play.js
// 1 the economy is a module of the real stage; the slice's 36 seams stand on ground the pet can reach.
// 2 mining with the real keys: G beside a seam, the three strikes on the stage clock, the payload, the timer, the socket.
// 3 the interruptions with the engine's own dodge, its own hurtPet, walking away with the arrow keys, a hop: no cost.
// 4 Jump beside a seam never mines; a spent seam answers and gives nothing; a touch on the HUD's MINE button mines (30j2).
// 5 a rich seam; kills and a boss reward through the bus (the population and the bosses' bodies are other workstreams');
//   base experience by the engine's own gainXP; the field bag at camp and a reward chosen there.
// 6 the recipes read in the page are the ones in the committed report; a reload keeps the bag and the timers.
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const path = require('path'), fs = require('fs'), os = require('os');
let bad = 0, n = 0; const ok = (c, m, x) => { n++; console.log((c ? 'ok   ' : 'FAIL ') + m + (x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 400))); if (!c) bad++; };
const SHOTS = process.env.SHOTS || '';
(async () => {
  const html = path.resolve(process.env.HTML || path.resolve(__dirname, '..', 'test.html')), src = fs.readFileSync(html, 'utf8'), at = src.lastIndexOf('window.__pp = {');
  const tmp = path.join(os.tmpdir(), 'af-econ-' + process.pid + '.html'); fs.writeFileSync(tmp, src.slice(0, at) + 'window.__AF = typeof AF !== "undefined" ? AF : null; window.__AFE = typeof AF_ECON !== "undefined" ? AF_ECON : null;\n' + src.slice(at));
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('crash', () => errs.push('PAGE CRASHED'));
  const warns = []; p.on('console', m => { if (m.type() === 'warning' && /AF/.test(m.text())) warns.push(m.text().slice(0, 300)); });
  await p.goto('file://' + tmp); await p.waitForFunction(() => window.__pp, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  const E = (f, a) => p.evaluate(f, a);
  const until = async (f, a, ms) => { try { await p.waitForFunction(f, a, { timeout: ms || 30000 }); return true; } catch (e) { return false; } };
  const waitState = (s, ms) => until(q => window.__pp.arc.state === q, s, ms || 90000);
  const shot = async name => { if (!SHOTS) return; await p.screenshot({ path: path.join(SHOTS, name + '.png') }); const c = await E(() => { const X = window.__AF.game.live().X; return { x: X.sx(X.me.x), y: X.sy(X.me.y) }; }); const x = Math.max(0, Math.min(390 - 300, Math.round(c.x - 150))), y = Math.max(0, Math.min(844 - 300, Math.round(c.y - 170))); await p.screenshot({ path: path.join(SHOTS, name + '-z.png'), clip: { x, y, width: 300, height: 300 } }); };
  await E(() => { const P = window.__pp; P.quickStart('Scout'); }); await p.waitForTimeout(1500);
  ok(await E(() => !!window.__AF && window.__AF.has('economy') && !!window.__AFE), 'the build carries the economy module');
  const t0 = Date.now(); await E(() => window.__AF.game.start());
  ok(await waitState('ready', 600000), 'the stage is made: ' + Math.round((Date.now() - t0) / 1000) + ' s here (software GL)');
  await E(() => { const b = document.querySelector('#arcReady .btn'); if (b) b.click(); }); ok(await waitState('play', 20000), 'play');
  await p.waitForTimeout(1500);
  /* helpers in the page */
  await E(() => { const P = window.__pp, D = P.arc.game._dbg, AF = window.__AF, W = D.RIFT.made.world, EC = D.RIFT.made.economy, me = D.me;
    const log = window.__ev = []; for (const k of ['af:mine:start', 'af:mine:hit', 'af:mine:done', 'af:mine:cancel', 'af:site:ready', 'af:grant']) AF.on(k, e => log.push([k.slice(3), JSON.parse(JSON.stringify(e)), D.g.t]));
    window.__T = { D, AF, W, EC, me, X: AF.game.live().X, hud: D.RIFT.made.map && D.RIFT.made.map.hud, eco: () => P.st.af.eco,
      /* stand beside a seam, facing it, on ground the walk rule accepts */
      at(ix) { const s = EC.site(ix); let best = null; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, x = s.x + Math.cos(a) * 0.8, y = s.y + Math.sin(a) * 0.8; if (!D.blocked(x, y, me.r, 0) && (!W.canStand || W.canStand(x, y, 0, me.r) !== false)) { best = [x, y]; break; } } if (!best) return false; W.place(me, best[0], best[1], s.z); me.vx = me.vy = 0; const d = Math.hypot(s.x - me.x, s.y - me.y); me.ax = (s.x - me.x) / d; me.ay = (s.y - me.y) / d; me.dodge = null; me.jump = null; D.g.dodgeCd = 0; if (D.cam) { D.cam.x = me.x; D.cam.y = me.y; } return { d, z: W.zOf(me), ore: W.zOf(Object.assign({ x: s.x, y: s.y }, { af: { z: s.z } })) }; },
      n: k => log.filter(e => e[0] === k).length, last: k => log.filter(e => e[0] === k).pop() }; });
  const info = await E(() => { const T = window.__T; return { econ: !!T.EC, sites: T.EC.sites().length, d: T.EC.sites().map(s => s.d).filter((v, i, a) => a.indexOf(v) === i), took: T.D.RIFT.names, here: T.W.where(T.me.x, T.me.y).d }; });
  ok(info.econ && info.took.includes('map') && info.sites >= 144 && info.here === 1, 'the economy is a module of the real stage; every seam in play (vNEXT WAY); the party stands in 01', info);
  /* every seam of the slice can be stood beside on its own surface */
  const reach = await E(() => { const T = window.__T, out = []; for (const s of T.EC.sites()) { const r = T.at(s.ix); out.push(r && T.EC.why(s.ix) === '' ? 1 : 0); if (!(r && T.EC.why(s.ix) === '')) out.why = (out.why || '') + ' ' + s.id + ':' + (r ? T.EC.why(s.ix) : 'no ground'); } return { n: out.reduce((a, b) => a + b, 0), why: out.why || '' }; });
  ok(reach.n === info.sites, 'every seam, the twelve districts and the passages (vNEXT WAY: ' + info.sites + '): ground beside each on its own surface, within 2.25 m, minable', reach);

  /* ---- 2 a real harvest with the real key ---- */
  const ix = await E(() => { const T = window.__T, s = T.EC.sites().find(q => q.d === 1 && !q.rich); T.at(s.ix); return s.ix; });
  await p.waitForTimeout(600); await shot('af-econ-1-ready');
  { const h = await E(i => { const T = window.__T, c = T.hud.current(), b = T.hud.btn(); return { c, b, prov: T.hud.providers(), ix: i }; }, ix);
    ok(h.c && h.c.label === 'MINE' && h.c.ready && h.c.by === 'mine' && h.b.shown, 'beside the seam the HUD\'s own button says MINE', h);
    const f = await E(i => { const T = window.__T, me = T.me; me.ax = -me.ax; me.ay = -me.ay; return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => { const c = T.hud.current(); r(c); }))); }, ix);
    ok(f && !f.ready && /Face the ore/.test(f.note), 'facing away it is dimmed and says why', f); await E(i => { window.__T.at(i); }, ix); await p.waitForTimeout(200); }
  await p.keyboard.press(' '); await p.waitForTimeout(250);
  ok(await E(() => !window.__T.EC.mining() && window.__T.n('mine:start') === 0), 'Jump (Space) beside a seam does not mine');
  await until(() => !window.__T.me.jump && !(window.__T.me.z > 0.05), null, 8000); await E(i => { window.__T.at(i); }, ix); await p.waitForTimeout(300);
  const g0 = await E(() => ({ eco: JSON.stringify(window.__T.eco()), crystals: window.__pp.st.crystals, coins: window.__pp.st.coins }));
  await p.keyboard.press('g');
  ok(await until(() => window.__T.n('mine:start') === 1, null, 5000), 'G starts the mining');
  await until(() => { const m = window.__T.EC.mining(); if (m && m.hit >= 1) { window.__pp.arc.paused = true; return true; } return window.__T.n('mine:done') > 0; }, null, 20000); await shot('af-econ-2-mining'); await E(() => { window.__pp.arc.paused = false; });
  ok(await until(() => window.__T.n('mine:done') === 1, null, 30000), 'the third strike ends it');
  const r1 = await E(i => { const T = window.__T, ev = window.__ev, s = T.AF.sites()[i], st0 = ev.find(e => e[0] === 'mine:start')[2], hits = ev.filter(e => e[0] === 'mine:hit').map(e => Math.round((e[2] - st0) * 100) / 100), e = T.eco(); return { hits, el: s.el, inv: e.inv, due: e.due[i] - T.AF.clock.now(), gen: e.gen[i], ore: e.ore, ready: T.EC.site(i).ready, done: T.last('mine:done')[1] }; }, ix);
  ok(r1.hits.length === 3 && Math.abs(r1.hits[0] - 0.2) < 0.07 && Math.abs(r1.hits[1] - 0.55) < 0.07 && Math.abs(r1.hits[2] - 0.95) < 0.07, 'three strikes at 0.20, 0.55 and 0.95 s of the stage clock (a frame\'s grain)', r1.hits);
  ok(r1.inv['af_gem_' + r1.el] === 2 && r1.inv.af_stone === 1 && r1.ore === 1 && r1.gen === 1 && !r1.ready && r1.due > 170000 && r1.due <= 180000, 'the payload in the save: 2 gems of the seam\'s element and the stone; 180 s on the forest clock', r1);
  ok(await E(g => window.__pp.st.crystals === g.crystals, g0), 'no crystals moved');
  await p.waitForTimeout(500); await shot('af-econ-3-spent');
  /* a spent seam */
  await p.keyboard.press('g'); await p.waitForTimeout(400);
  ok(await E(() => window.__T.n('mine:start') === 1 && !window.__T.EC.mining() && window.__T.D.texts.some(t => /^Spent/.test(t.s))), 'G on the spent seam: it answers "Spent" with its time, and nothing starts');

  /* ---- 3 the interruptions, with the engine's own actions ---- */
  const cancelCase = async (name, act, want) => { const i2 = await E(() => { const T = window.__T, s = T.EC.sites().find(q => q.d === 1 && !q.rich && T.EC.site(q.ix).ready); T.at(s.ix); window.__before = JSON.stringify(T.eco()); window.__c0 = T.n('mine:cancel'); window.__d0 = T.n('mine:done'); return s.ix; });
    await p.waitForTimeout(250); await p.keyboard.press('g'); const st = await until(() => !!window.__T.EC.mining(), null, 5000);
    await until(() => { const m = window.__T.EC.mining(); return !m || m.hit >= 1; }, null, 15000); await act();
    const c = await until(() => window.__T.n('mine:cancel') > window.__c0, null, 15000);
    await p.waitForTimeout(1500);
    const r = await E(i => { const T = window.__T; return { why: (T.last('mine:cancel') || [0, {}])[1].why, same: JSON.stringify(T.eco()) === window.__before, done: T.n('mine:done') - window.__d0, ready: T.EC.site(i).ready }; }, i2);
    ok(st && c && r.why === want && r.same && r.done === 0 && r.ready, name + ': cancelled (' + r.why + '), nothing paid, no timer, the seam live', r);
    await p.keyboard.up('ArrowLeft'); await until(() => !window.__T.me.dodge && !window.__T.me.jump && !(window.__T.me.z > 0.05), null, 8000); await p.waitForTimeout(900); };
  await cancelCase('a dodge (Shift) before the last blow', async () => { await p.keyboard.press('Shift'); }, 'dodge');
  await cancelCase('walking out of reach (arrow key)', async () => { await p.keyboard.down('ArrowLeft'); }, 'reach');
  await cancelCase('a hop (Space) in the middle', async () => { await p.keyboard.press(' '); }, 'air');

  /* ---- 4 the button itself, by touch ---- */
  { await E(() => { const T = window.__T, s = T.EC.sites().find(q => q.d === 1 && !q.rich && T.EC.site(q.ix).ready); T.at(s.ix); window.__d0 = T.n('mine:done'); window.__h0 = T.me.jump ? 1 : 0; });
    await until(() => { const c = window.__T.hud.current(); return c && c.label === 'MINE' && c.ready; }, null, 15000); const q = await E(() => { const cv = document.getElementById('arcCanvas'), r = cv.getBoundingClientRect(), b = window.__T.hud.btn(), X = window.__T.X; return { x: r.left + b.x * r.width / X.W(), y: r.top + b.y * r.height / X.H() }; });
    await p.touchscreen.tap(q.x, q.y); const done = await until(() => window.__T.n('mine:done') > window.__d0, null, 30000);
    ok(done, 'a touch on the MINE button mines the seam', q); }

  /* ---- 5 the rich seam; kills; a boss ---- */
  { const r = await E(async () => { const T = window.__T, s = T.EC.sites().find(q => q.d === 1 && q.rich); T.at(s.ix); const b = JSON.parse(JSON.stringify(T.eco().inv)); T.EC.mine(s.ix); window.__d0 = T.n('mine:done'); return { ix: s.ix, el: s.el, b }; });
    await until(() => window.__T.n('mine:done') > window.__d0, null, 30000); await p.waitForTimeout(400); await shot('af-econ-4-rich-spent');
    const a = await E(q => { const T = window.__T, e = T.eco(); return { gem: (e.inv['af_gem2_' + q.el] || 0) - (q.b['af_gem2_' + q.el] || 0), cat2: e.inv.af_cat2 || 0, due: e.due[q.ix] - T.AF.clock.now() }; }, r);
    ok(a.gem === 4 && a.cat2 === 1 && a.due > 345000 && a.due <= 360000, 'the rich seam of 01: 4 flawless gems, a high-grade catalyst, 360 s', a); }
  { const r = await E(() => { const T = window.__T, P = window.__pp, D = T.D, e = T.eco(), xp0 = D.g.xp, k0 = e.kills, f0 = e.inv.af_fibre || 0;
      for (let i = 0; i < 5; i++) { T.AF.emit('af:pop:dead', { slot: 100 + i, gen: 1, sp: 0, x: T.me.x + 1, y: T.me.y, base: true, xp: 12, coin: 1 }); T.AF.emit('af:kill', { slot: 100 + i, gen: 1, sp: 0, x: T.me.x + 1, y: T.me.y }); }
      T.AF.emit('af:pop:dead', { slot: 200, gen: 1, sp: 1, loot: false });
      return { kills: e.kills - k0, fibre: (e.inv.af_fibre || 0) - f0, part: e.inv.af_part_brinebuck, xp: D.g.xp - xp0, ch: T.EC.choices(), crystals: P.st.crystals }; });
    ok(r.kills === 5 && r.fibre === 5 && r.part >= 5 && r.part <= 10 && r.xp >= 60 && r.ch.length === 1 && r.ch[0].kind === 'ref' && r.ch[0].opts.length === 3, 'five kills told twice each: five parts-and-fibres, the engine\'s own experience (5 x 12), a refined part to choose; an evacuated one pays nothing', r); }
  { const r = await E(() => { const T = window.__T, e = T.eco(); for (let i = 0; i < 3; i++) T.AF.emit('af:hunt:dead', { id: 'tb1', sp: 0, rk: 'afh:tb1', reward: true }); T.AF.emit('af:hunt:dead', { id: 'tb2', sp: 6, rk: 'afh:tb2', reward: false }); return { trophy: e.inv.af_trophy_thornwake, cat: e.inv.af_cat, other: e.inv.af_trophy_nacrecoil || 0, ch: T.EC.choices().length }; });
    ok(r.trophy === 1 && r.other === 0 && r.ch === 2, 'a boss reward told three times: one trophy, one choice of parts; a death without a reward pays nothing', r); }
  /* the field bag at camp */
  { await E(() => { const T = window.__T, c = T.AF.camps.of(1); T.W.place(T.me, c.x, c.y, c.z); if (T.D.cam) { T.D.cam.x = c.x; T.D.cam.y = c.y; } }); await until(() => window.__T.D.RIFT.made.camp.here() === 1, null, 20000);
    await E(() => window.__pp.togglePause(true)); await p.waitForTimeout(500);
    const has = await E(() => !!document.querySelector('#arcPanel [data-af="svc"][data-k="afbag"]')); ok(has, 'at a camp the pause panel lists the Field bag');
    await E(() => document.querySelector('#arcPanel [data-af="svc"][data-k="afbag"]').click()); await p.waitForTimeout(400); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'af-econ-5-bag.png') });
    const bag = await E(() => ({ text: document.getElementById('arcPanel').textContent.replace(/\s+/g, ' ').slice(0, 400), picks: document.querySelectorAll('#arcPanel [data-afe="choose"]').length, imgs: Array.from(document.querySelectorAll('#arcPanel img')).filter(i => i.src.length > 200).length }));
    ok(/Field bag/.test(bag.text) && /Upgrade Stone/.test(bag.text) && /Heartwood plate/.test(bag.text) && bag.picks === 3 + 7 && bag.imgs > 5, 'the bag lists what was gathered, with icons, and the rewards waiting for a choice', bag);
    const c = await E(() => { const T = window.__T, b0 = T.eco().inv.af_ref_reedvolt || 0; document.querySelector('#arcPanel [data-afe="choose"][data-id="af_ref_reedvolt"]').click(); return { got: (T.eco().inv.af_ref_reedvolt || 0) - b0, left: T.EC.choices().length, picks: document.querySelectorAll('#arcPanel [data-afe="choose"]').length }; });
    ok(c.got === 1 && c.left === 1 && c.picks === 7, 'a refined part chosen in the panel: granted once, the choice gone', c);
    await E(() => { const bk = document.querySelector('#arcPanel [data-af="back"]'); if (bk) bk.click(); }); await p.waitForTimeout(200); await E(() => window.__pp.togglePause(false)); await p.waitForTimeout(400); }

  /* every seam of the slice, mined on the stage through the button's own press */
  { const out = await E(async () => { const T = window.__T, E = window.__AFE, raf = () => new Promise(r => requestAnimationFrame(r)), bad = []; let done = 0, spent = 0; const byD = {};
      for (const s of T.EC.sites()) { if (!T.EC.site(s.ix).ready) { spent++; continue; } const b = JSON.parse(JSON.stringify(T.eco().inv)), n0 = T.n('mine:done'), g = E.gemOf(s.el, s.rich ? 2 : 1), want = s.rich ? 4 : 2;
        for (let go = 0; go < 3 && T.n('mine:done') === n0; go++) { /* (a pack in a hurry may shove the pet out of reach: begun again) */ T.at(s.ix); const c0 = T.n('mine:cancel'); for (let i = 0; i < 40; i++) { await raf(); const c = T.hud.current(); if (c && c.label === 'MINE' && c.ready) break; } T.hud.press('api'); const t0 = performance.now(); while (T.n('mine:done') === n0 && T.n('mine:cancel') === c0 && performance.now() - t0 < 12000) await raf(); }
        const e = T.eco(), due = e.due[s.ix] - T.AF.clock.now(), lim = (s.rich ? 360000 : 180000) * (s.way ? 2 : 1) /* (a passage's: twice as long) */; if (T.n('mine:done') === n0 + 1 && (e.inv[g] || 0) - (b[g] || 0) === want && due > lim - 20000 && due <= lim) { done++; byD[s.d] = (byD[s.d] || 0) + 1; } else bad.push(s.id + ':' + T.EC.why(s.ix) + ':' + JSON.stringify(T.last('mine:cancel') || 0)); }
      return { done, spent, byD, bad, ore: T.eco().ore, stones: T.eco().inv.af_stone }; });
    ok(out.done + out.spent === info.sites && out.bad.length === 0 && out.stones === info.sites && Object.keys(out.byD).length === 12, 'every seam mined on the stage (vNEXT WAY: the twelve districts and the passages): its own element, its number, its timer (those already spent above were mined above)', out); }

  /* ---- 6 the recipes in the page are the report's; cost; a reload ---- */
  { const T = require(path.resolve(__dirname, '..', 'tools/forest-recipes.js')), node = T.build();
    const page = await E(() => { const EC = window.__T.EC, R = EC.recipes(), C = EC.coverage(); return { r: JSON.stringify(R.map(q => [q.id, q.item, q.rank, q.ids, q.needs])), problems: C.problems.length, rows: C.rows.length }; });
    ok(page.r === JSON.stringify(node.recipes.map(q => [q.id, q.item, q.rank, q.ids, q.needs])) && page.problems === 0 && page.rows === node.cov.rows.length, 'economy.recipes() in the page (the live tables themselves) is the committed report\'s list, row for row: ' + node.recipes.length + ' recipes, ' + page.rows + ' rows, no gap'); }
  { const cost = await E(() => { const T = window.__T, EC = T.EC, s = EC.sites()[0]; T.at(s.ix); const t0 = performance.now(); for (let i = 0; i < 3000; i++) { EC.update(0); EC.ents(); } const a = (performance.now() - t0) / 3000; const t1 = performance.now(); for (let i = 0; i < 3000; i++) EC.slow(0); return { updateEntsMs: Math.round(a * 1e4) / 1e4, slowMs: Math.round((performance.now() - t1) / 3000 * 1e4) / 1e4, save: JSON.stringify(window.__pp.st.af.eco).length }; });
    ok(cost.updateEntsMs < 0.2, 'the module\'s frame (update + ents beside a seam) on this machine, relative only', cost); }
  { const before = await E(() => { const T = window.__T; window.__pp.saveLocalNow && window.__pp.saveLocalNow(); const srt = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]])); return { inv: srt(T.eco().inv), due: Object.keys(T.eco().due).length, pend: T.eco().pend.length, kills: T.eco().kills, ore: T.eco().ore }; });
    await p.reload(); await p.waitForFunction(() => window.__pp && window.__pp.st, null, { timeout: 60000 }); await p.waitForTimeout(1500);
    const after = await E(() => { const e = window.__pp.st && window.__pp.st.af && window.__pp.st.af.eco; const srt = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]])); return e ? { inv: srt(e.inv), due: Object.keys(e.due).length, pend: e.pend.length, kills: e.kills, ore: e.ore } : null; });
    ok(after && after.inv === before.inv && after.pend === before.pend && after.kills === before.kills && after.ore === before.ore && after.due >= 1, 'after a reload of the page the bag, the choice that waits, the counters and the seams\' timers are as they were', { before, after }); }
  ok(errs.length === 0, 'no page errors', errs.slice(0, 4)); ok(warns.length === 0, 'no forest warnings', warns.slice(0, 4));
  console.log(bad ? `${bad} of ${n} FAILED` : `ok: ${n} checks`);
  await b.close(); try { fs.unlinkSync(tmp); } catch (e) {}
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL the test itself threw: ' + (e && e.stack || e)); process.exit(1); });
