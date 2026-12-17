// (v561 WP) balance in the real engine: 30 s of held fire by the same pet (seeded) at one tough target and at a group of five, with no
// weapon, with the old Ring's bonus as a legacy minimum (+32%, a Rare ring), and with a 4★ +0 weapon of each family (+32% amplification:
// equal gear). Strong attacks and Ults are not used (held normal fire only). usage: HTML=test.html node tests/_wp-balance.js [SEC=30]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const SEC = +(process.env.SEC || 30);
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.__WP_GL = 0; window.__NG_GL = 0; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 }); await page.waitForTimeout(300);
  const cfgs = [['none', null, 0], ['ring32', null, 0.32], ['bs', 'BS03', 0], ['cl', 'CL03', 0], ['dd', 'DD03', 0], ['sp', 'SP03', 0], ['sa', 'SA03', 0]];
  const rows = [];
  for (const group of [false, true]) for (const [name, wid, leg] of cfgs) {
    await page.evaluate(([wid, leg]) => { const P = window.__pp; if (window.__seed) window.__seed(4242); try { P.closeArcade && P.arc.state !== 'idle' && P.closeArcade(); } catch (e) {} if (!P.st || !P.st.__bal) { P.quickStart('Bot'); P.st.__bal = 1; P.st.dlv = 30; } P.st.unlockAll = true; P.st.dun.best = 99; P.st.energy = 100; P.st.dun.god = true; const W = window.WEAPONS; P.st.weps = []; P.st.wep = null; P.st.wepLeg = leg; if (wid) { const w = W.newW(W.BY_ID[wid], 'test'); w.m = 'hunt'; W.bank([w]); W.equip(P.st, w.u); } P.openMap(); }, [wid, leg]);
    await page.evaluate(() => window.__pp.dun.startDungeon(3, 777));
    await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 90000 });
    await page.evaluate(() => { if (window.__seed) window.__seed(99); window.__pp.beginPlay(); });
    await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 90000 });
    const r = await page.evaluate(([group, SEC]) => {
      const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, WE = D.WEAP; cancelAnimationFrame(P.arc.raf); P.arc.open = false; P.arc.paused = false; if (window.__seed) window.__seed(123);
      for (let k = 0; k < 30; k++) G.update(1 / 30); D.SKIP.fog = true; D.g.intro = 0;
      const LAY = group ? [[3.2, 0], [3.7, -0.6], [3.6, 0.65], [4.3, 0.1], [2.8, 0.9]] : [[3.2, 0]];
      const mons = D.mons.filter(m => !m.boss).slice(0, LAY.length); D.mons.filter(m => !mons.includes(m)).forEach(m => Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300 }));
      const HP = 1e9; mons.forEach((m, i) => Object.assign(m, { dead: false, x: me.x + LAY[i][0], y: me.y + LAY[i][1], hx: me.x + LAY[i][0], hy: me.y + LAY[i][1], hp: HP, maxhp: HP, still: true, spd: 0, atkCd: 99, aggro: true }));
      const h = 1 / 30, n = Math.round(SEC / h); let tot = 0;
      for (let k = 0; k < n; k++) { D.eshots.length = 0; for (const m of D.mons) m.atkCd = 99; me.hp = D.ST.hp; mons.forEach(m => { m.x = m.hx; m.y = m.hy; m.kbx = m.kby = 0; m.dead = false; }); D.g.tapBuf = 0.35; D.g.tapAim = null; G.update(h); }
      tot = mons.reduce((s, m) => s + (HP - m.hp), 0); const s = WE && WE.S.stats || {};
      try { P.closeArcade && P.closeArcade(); } catch (e) {}
      return { atk: D.ST.atk, total: Math.round(tot), wep: Math.round(s.wep || 0), trait: Math.round(s.trait || 0), normals: s.normals || 0 };
    }, [group, SEC]);
    rows.push(Object.assign({ cfg: name, group }, r)); console.log(JSON.stringify(rows[rows.length - 1]));
  }
  const base = g => rows.find(r => r.cfg === 'none' && r.group === g).total;
  console.log('\ncfg      target   total   x none   weapon  signature');
  rows.forEach(r => console.log(`${r.cfg.padEnd(8)} ${r.group ? 'group ' : 'single'}  ${String(r.total).padStart(7)}  ${(r.total / base(r.group)).toFixed(2).padStart(6)}  ${String(r.wep).padStart(7)}  ${String(r.trait).padStart(6)}`));
  console.log('errors', errors.length, errors.slice(0, 4)); await browser.close(); process.exit(errors.length ? 1 : 0);
})();
