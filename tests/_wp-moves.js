// (v564 WP) the weapon in the pet's moves (the jump SMASH, the DIVE BOMB, its SIDE SPIN, DOUBLE SPIN and FINAL SMASH), in a real battle (from _wp-battle.js): Tower floor 3, a pet with weapon WP (default BS02) equipped, held fire at a dummy (or a group:
// GROUP=1), N normals; reports the weapon's chain log and damage, and (OUT=prefix) frames drawn by the game itself at the given times.
// usage: HTML=test.html WP=BS02 [GL=1] [OUT=/abs/prefix] node tests/_wp-moves.js   (frames: OUT-smash-*.png, OUT-combo-*.png)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const WP = process.env.WP || 'BS02', GROUP = process.env.GROUP !== '0', N = 0, GL = process.env.GL === '1', SHOTS = (process.env.SHOTS || '').split(',').filter(Boolean).map(Number);
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); page.on('console', m => { if (/weapon|Weapon GL/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.addInitScript(gl => { window.__WP_GL = gl ? 1 : 0; window.__NG_GL = gl ? 1 : 0; }, GL);   // (v562: GL=1 also puts the effects on the GPU painter)
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 }); await page.waitForTimeout(300);
  await page.evaluate(WP => { const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.st.dun.best = 99; P.st.energy = 100; const W = window.WEAPONS; W.RNG.f = null; const w = W.newW(W.BY_ID[WP], 'test'); w.m = 'edge'; W.bank([w]); W.equip(P.st, w.u); P.openMap(); }, WP);
  await page.evaluate(() => window.__pp.dun.startDungeon(3, 5));
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 150000 });
  await page.evaluate(() => window.__pp.beginPlay());
  await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 150000 });
  const r = await page.evaluate(({ GROUP, N }) => {
    const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, WE = D.WEAP; cancelAnimationFrame(P.arc.raf); P.arc.open = false; P.arc.paused = false;
    for (let k = 0; k < 30; k++) G.update(1 / 30);
    D.SKIP.fog = true; D.g.intro = 0; if (!WE) return { err: 'no weapon runtime' };
    const W = (x, y) => D.walkAt(Math.floor(x), Math.floor(y)) && !D.blocked(x, y, 0.5, 0); let best = null, seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 6000 && !best; k++) { const sx = me.x + (rnd() - 0.5) * 50, sy = me.y + (rnd() - 0.5) * 50; let ok = true; for (let dx = -6; dx <= 7 && ok; dx++) for (let dy = -4; dy <= 4 && ok; dy++) if (!W(sx + dx, sy + dy)) ok = false; if (ok) best = { x: sx, y: sy }; }
    if (best) { me.x = best.x - 2.5; me.y = best.y; }
    const LAY = GROUP ? [[3.2, 0], [3.7, -0.6], [3.6, 0.65], [4.3, 0.1], [2.8, 0.9]] : [[3.2, 0]];
    const mons = D.mons.filter(m => !m.boss).slice(0, LAY.length); D.mons.filter(m => !mons.includes(m)).forEach(m => Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300 }));
    mons.forEach((m, i) => Object.assign(m, { dead: false, x: me.x + LAY[i][0], y: me.y + LAY[i][1], hx: me.x + LAY[i][0], hy: me.y + LAY[i][1], hp: 1e7, maxhp: 1e7, still: true, spd: 0, atkCd: 99, aggro: true }));
    WE.S.log = []; const B = window.__WB = { G, D, P, WE, me, mons, n0: WE.S.stats.normals };
    B.step = (sec, h) => { h = h || 1 / 60; const n = Math.round(sec / h); for (let k = 0; k < n; k++) { D.eshots.length = 0; for (const m of D.mons) m.atkCd = 99; me.hp = D.ST.hp; mons.forEach(m => { if (!m.dead) { m.x = m.hx; m.y = m.hy; m.kbx = m.kby = 0; } }); if (WE.S.stats.normals - B.n0 < B.N) { D.g.tapBuf = 0.35; D.g.tapAim = null; } G.update(h); } };
    B.N = N; B.dmg = () => mons.reduce((s, m) => s + (1e7 - Math.max(0, m.hp)), 0);
    return { atk: D.ST.atk, place: !!best, wep: WE.S.d && WE.S.d.id, fam: WE.S.F && WE.S.F.id };
  }, { GROUP, N });
  console.log('setup', JSON.stringify(r)); if (!r || r.err) { console.log(errors); await browser.close(); process.exit(1); }
  const shots = [];
  const snap = async name => { if (!process.env.OUT) return; await page.evaluate(() => { const { G, P } = window.__WB, cx = P.arc.ctx || document.getElementById('arcCanvas').getContext('2d'); P.arc.open = true; G.draw(cx); P.arc.open = false; }); const f = `${process.env.OUT}-${name}.png`; await page.screenshot({ path: f }); shots.push(f); };
  const press = k => page.evaluate(k => window.__WB.G.key(k, true), k), step = dt => page.evaluate(dt => window.__WB.step(dt), dt);
  const kinds = () => page.evaluate(() => { const o = {}; window.__WB.WE.S.log.filter(l => l[0] === 'mhit').forEach(l => { o[l[1]] = (o[l[1]] || 0) + 1; }); return o; });
  // the jump SMASH: jump, jump, jump
  await press('jump'); await step(0.18); await press('jump'); await step(0.2); await press('jump'); await step(0.06); await snap('smash-a'); await step(0.1); await snap('smash-b'); await step(0.08); await snap('smash-c'); await step(0.6);
  const k1 = await kinds();
  // the DIVE BOMB and its combo: jump, jump, dodge (dive), dodge (double spin), dodge (final smash)
  await press('jump'); await step(0.18); await press('jump'); await step(0.2); await press('dodge'); await step(0.12); await snap('combo-dive'); await step(0.25); await snap('combo-spin1');
  await press('dodge'); await step(0.3); await snap('combo-spin2'); await step(0.6); await press('dodge'); await step(0.28); await snap('combo-fin-up'); await step(0.14); await snap('combo-fin-land'); await step(0.8);
  const k2 = await kinds();
  const out = await page.evaluate(() => { const { WE } = window.__WB, s = WE.S.stats; return { moves: s.moves || 0, moveDmg: Math.round(s.move || 0), petDmgAll: Math.round(window.__WB.dmg()), mx: WE.S.mx ? [WE.S.mx.kind, +WE.S.mx.end.toFixed(2), +window.__WB.D.g.t.toFixed(2), WE.S.hide, !!WE.S.d] : null }; });
  const ok = (k1.smash > 0) && (k2.dive > 0) && (k2.spin > 0) && (k2.fin > 0);
  console.log(JSON.stringify({ afterSmash: k1, afterCombo: k2, out })); console.log('shots', shots.join(' '));
  console.log(ok ? 'PASS every move struck' : 'FAIL a move did not strike'); console.log('errors', errors.length, errors.slice(0, 6)); await browser.close(); process.exit(errors.length || !ok ? 1 : 0);
})();
