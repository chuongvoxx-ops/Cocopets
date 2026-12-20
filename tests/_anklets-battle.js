// (v604 AK) Anklets in a real battle (Tower floor 3; RIFT=3 for a crowded Rift 3 encounter): the played pet carries WP (default AN10),
// its normal attack held on still dummies (GROUP=1 a group; RIFT=3 the rift's own crowd), N normals. Reports the chain log (exactly one
// Anklet step per committed normal, the native attacks' damage beside it), the flight (where it landed, walkable), and (OUT=/abs/prefix)
// frames drawn by the game itself while the game clock is stepped (FPS frames a game second, cropped round the pet; CROP=0 whole screen).
// EL=spark|candy|... sets the pet normal's element (Thunder gold / Light pink: the same weapon). PERF=1: frame time and canvas calls
// over the sequence, against FAM=none (no weapon) and BS02 in the same place.  T=1.2: slow the normal's interval as the kit's video.
// usage: HTML=test.html WP=AN10 [EL=spark] [GROUP=1] [RIFT=3] [N=8] [GL=1] [OUT=/abs/prefix] [FPS=24] [PERF=1] [W=390 H=844] node tests/_anklets-battle.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const WP = process.env.WP || 'AN10', GROUP = process.env.GROUP === '1', N = +(process.env.N || 8), GL = process.env.GL === '1', EL = process.env.EL || '', RIFT = +(process.env.RIFT || 0), FPS = +(process.env.FPS || 24), PERF = process.env.PERF === '1', TI = +(process.env.T || 0);
  const VW = +(process.env.W || 390), VH = +(process.env.H || 844);
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: +(process.env.DPR || 1), hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); page.on('console', m => { if (/weapon|Weapon GL/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.addInitScript(gl => { window.__WP_GL = gl ? 1 : 0; window.__NG_GL = gl ? 1 : 0; if (!gl) window.__DUN_GL = 0; }, GL);
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 }); await page.waitForTimeout(300);
  await page.evaluate(WP => { const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.st.dun.best = 99; P.st.energy = 100; P.st.dun.god = true; P.st.dlv = 100; try { for (const p of P.partyPets()) p.dlv = 100; } catch (e) {} const W = window.WEAPONS; W.RNG.f = null; if (WP !== 'none') { const w = W.newW(W.BY_ID[WP], 'test'); w.m = 'edge'; W.bank([w]); W.equip(P.st, w.u); } P.openMap(); }, WP);
  if (RIFT) { const ok = await page.evaluate(n => { const P = window.__pp, id = ['', 'belfry', 'garden', 'dunes', 'sepulchre', 'aurora'][n] || 'dunes'; try { const RS = P.riftState(); RS.prog[id] = Math.max(RS.prog[id] || 0, +(window.__AK_STAGE || 0)); P.openMap(); P.dun.setMapTab('rift', true); P.startRift(id, +(window.__AK_STAGE || 0)); return 'startRift ' + id; } catch (e) { return null; } }, RIFT); console.log('rift', ok); if (!ok) await page.evaluate(() => window.__pp.dun.startDungeon(3, 5)); }
  else await page.evaluate(() => window.__pp.dun.startDungeon(3, 5));
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 200000 });
  await page.evaluate(() => window.__pp.beginPlay());
  await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 200000 });
  const r = await page.evaluate(({ GROUP, N, EL, RIFT, TI }) => {
    const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, WE = D.WEAP; cancelAnimationFrame(P.arc.raf); P.arc.open = false; P.arc.paused = false;
    for (let k = 0; k < 30; k++) G.update(1 / 30);
    D.SKIP.fog = true; D.g.intro = 0; if (!WE) return { err: 'no weapon runtime' };
    if (EL) D.setKit('normal', Object.assign({}, D.KITR.normal, { el: EL }));
    const W = (x, y) => D.walkAt(Math.floor(x), Math.floor(y)) && !D.blocked(x, y, 0.5, 0); let best = null, seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 8000 && !best; k++) { const sx = me.x + (rnd() - 0.5) * 50, sy = me.y + (rnd() - 0.5) * 50; let ok = true; for (let dx = -6; dx <= 9 && ok; dx++) for (let dy = -4; dy <= 4 && ok; dy++) if (!W(sx + dx, sy + dy)) ok = false; if (ok) best = { x: sx, y: sy }; }
    if (best) { me.x = best.x - 2.5; me.y = best.y; }
    const LAY = RIFT ? null : GROUP ? [[3.2, 0], [3.7, -0.6], [3.6, 0.65], [4.3, 0.1], [2.8, 0.9], [4.9, -0.3]] : [[3.2, 0]];
    let mons;
    if (LAY) { mons = D.mons.filter(m => !m.boss).slice(0, LAY.length); D.mons.filter(m => !mons.includes(m)).forEach(m => Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300 }));
      mons.forEach((m, i) => Object.assign(m, { dead: false, x: me.x + LAY[i][0], y: me.y + LAY[i][1], hp: 1e7, maxhp: 1e7 })); }
    else { // the rift's own crowd: bring up to 14 of its monsters round the pet
      const live = D.mons.filter(m => !m.dead && !m.boss); let bestM = null, bn = -1; for (const m of live) { const n = live.filter(q => Math.hypot(q.x - m.x, q.y - m.y) < 4).length; if (n > bn) { bn = n; bestM = m; } }
      mons = bestM ? live.filter(q => Math.hypot(q.x - bestM.x, q.y - bestM.y) < 6).slice(0, 16) : []; if (bestM) { let px = bestM.x - 3.2, py = bestM.y; for (let k = 0; k < 40 && D.blocked(px, py, 0.4, 0); k++) { px += 0.2; } me.x = px; me.y = py; }
      mons.forEach(m => Object.assign(m, { hp: 1e7, maxhp: 1e7 })); }
    mons.forEach(m => Object.assign(m, { _ax: m.x, _ay: m.y, under: false, still: true, spd: 0, atkCd: 99, aggro: true }));
    WE.S.log = []; const B = window.__WB = { G, D, P, WE, me, mons, n0: WE.S.stats.normals, x0: me.x, y0: me.y, TI }; B.dens = mons.length;
    B.step = (sec, h) => { h = h || 1 / 60; const n = Math.round(sec / h); for (let k = 0; k < n; k++) { D.eshots.length = 0; for (const m of D.mons) m.atkCd = 99; me.hp = D.ST.hp; mons.forEach(m => { if (!m.dead) { m.x = m._ax; m.y = m._ay; m.kbx = m.kby = 0; } });
        if (WE.S.stats.normals - B.n0 < B.N) { D.g.tapBuf = 0.35; D.g.tapAim = null; } if (B.TI && D.g.normalT > 0 && D.g.normalT < 0.3 && !B.slowed) {} G.update(h); } };
    B.N = N; B.dmg = () => mons.reduce((s, m) => s + (1e7 - Math.max(0, m.hp)), 0);
    return { atk: D.ST.atk, place: !!best, wep: WE.S.d && WE.S.d.id, fam: WE.S.F && WE.S.F.id, el: D.KITR.normal.el, nmons: mons.length };
  }, { GROUP, N, EL, RIFT, TI });
  console.log('setup', JSON.stringify(r)); if (!r || r.err) { console.log(errors); await browser.close(); process.exit(1); }
  const shots = [];
  const total = N * 0.45 + 1.6;
  if (process.env.OUT) {
    const crop = process.env.CROP !== '0';
    for (let f = 0; f * (1 / FPS) < total; f++) {
      const box = await page.evaluate(dt => { const B = window.__WB; B.step(dt); const { G, P, D, me } = B, cv = document.getElementById('arcCanvas'), cx = P.arc.ctx || cv.getContext('2d'); P.arc.open = true; G.draw(cx);
        const rc = cv.getBoundingClientRect(), k = rc.width / (P.arc.W || rc.width); return { x: rc.left, y: rc.top, w: rc.width, h: rc.height, k: B.WE.S.k, hits: B.WE.S.log.filter(l => l[0] === 'hit').length }; }, f === 0 ? 0.0001 : 1 / FPS);
      const file = `${process.env.OUT}-${String(f).padStart(4, '0')}.png`;
      const clip = crop ? { x: Math.max(0, box.x + box.w / 2 - 190), y: Math.max(0, box.y + box.h / 2 - 210), width: Math.min(380, box.w), height: 330 } : undefined;
      await page.screenshot({ path: file, clip }); shots.push(file);
    }
  } else await page.evaluate(t => window.__WB.step(t), total);
  let perf = null;
  if (PERF) perf = await page.evaluate(() => { const { G, P } = window.__WB, cv = document.getElementById('arcCanvas'), cx = P.arc.ctx || cv.getContext('2d'); P.arc.open = true;
    const proto = CanvasRenderingContext2D.prototype, names = ['drawImage', 'fill', 'stroke', 'fillRect'], orig = {}, cnt = {}; names.forEach(n => { orig[n] = proto[n]; cnt[n] = 0; proto[n] = function () { cnt[n]++; return orig[n].apply(this, arguments); }; });
    const B = window.__WB; B.N += 8; const ts = []; for (let f = 0; f < 240; f++) { const t0 = performance.now(); B.step(1 / 60); G.draw(cx); ts.push(performance.now() - t0); }
    names.forEach(n => { proto[n] = orig[n]; }); ts.sort((a, b) => a - b); const avg = ts.reduce((s, v) => s + v, 0) / ts.length;
    return { msAvg: +avg.toFixed(2), msP95: +ts[Math.floor(ts.length * 0.95)].toFixed(2), callsPerFrame: Object.fromEntries(names.map(n => [n, +(cnt[n] / 240).toFixed(1)])), fx: B.WE.S.fx.length, evs: B.WE.S.evs.length };
  });
  const out = await page.evaluate(() => { const { WE, D, mons, me, x0, y0 } = window.__WB, log = WE.S.log; const hits = log.filter(l => l[0] === 'hit');
    return { normals: WE.S.stats.normals - window.__WB.n0, contacts: hits.length, steps: hits.map(l => l[1]).join(''), weaponDmg: Math.round(WE.S.stats.wep + WE.S.stats.trait), dummyDmgAll: Math.round(window.__WB.dmg()), lands: log.filter(l => l[0] === 'land'), moved: +Math.hypot(me.x - x0, me.y - y0).toFixed(2), landWalkable: !D.blocked(me.x, me.y, me.r, 0), ank: !!me.ank, resets: log.filter(l => l[0] === 'reset').map(l => l[1]), rings: WE.AK ? WE.AK.A.rings.map(B => !!B.mv) : null, m0: mons[0] && [+mons[0].x.toFixed(2), +mons[0].y.toFixed(2), mons[0].r, mons[0].dead], x0: +x0.toFixed(2), y0: +y0.toFixed(2), fx: WE.S.fx.length, evs: WE.S.evs.length }; });
  console.log(JSON.stringify(out)); if (perf) console.log('perf', JSON.stringify(perf)); console.log('shots', shots.length, shots[0] || '');
  console.log('errors', errors.length, errors.slice(0, 6)); await browser.close(); process.exit(errors.length ? 1 : 0);
})();
