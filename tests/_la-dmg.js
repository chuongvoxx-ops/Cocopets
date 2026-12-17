// (v554 LA) Leviathan's damage, fight and Exodus, over several seeded summons (no drawing: damage never depends on it), per point of the
// pet's attack, eight monsters held round the pet as in _an-all. Compare two builds: HTML=a.html node tests/_la-dmg.js [runs] [layout]
// layout: an (the _an-all ring, default) | right | below
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const RUNS = +(process.argv[2] || 3), LAYOUT = process.argv[3] || 'an';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  await page.evaluate(() => { const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.st.dun.god = false; P.st.energy = 100; P.st.dun.best = 99; P.ANIMA_ORDER.forEach(a => P.st.animas.have[a] = 3); P.st.animas.eq = 'pisces'; P.st.animas.res = null; });
  await page.evaluate(sd => { let q = sd; Math.random = () => ((q = (q * 16807) % 2147483647) - 1) / 2147483646; window.__pp.dun.startDungeon(3, 5); }, +(process.env.SEED || 777));
  for (let i = 0; i < 150; i++) { if (await page.evaluate(() => window.__pp.arc.state) === 'ready') break; await page.waitForTimeout(2000); }
  await page.evaluate(() => window.__pp.beginPlay());
  for (let i = 0; i < 150; i++) { if (await page.evaluate(() => window.__pp.arc.state) === 'play') break; await page.waitForTimeout(2000); }
  const res = await page.evaluate(({ RUNS, LAYOUT }) => {
    const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, AN = D.AN; cancelAnimationFrame(P.arc.raf); P.arc.open = false; P.arc.paused = false;
    for (let k = 0; k < 30; k++) G.update(1 / 60);
    AN.kit.main.id = 'pisces'; AN.kit.main.k = 3; AN.kit.res = null; AN.kit.resonance = null; if (!AN.lv) return 'no module';
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); const W = (x, y) => D.walkAt(Math.floor(x), Math.floor(y)) && !D.blocked(x, y, 0.5, 0);
    for (let k = 0; k < 8000; k++) { const sx = me.x + (rnd() - 0.5) * 50, sy = me.y + (rnd() - 0.5) * 50; let ok = true; for (let dx = -5; dx <= 5 && ok; dx++) for (let dy = -5; dy <= 5 && ok; dy++) if (!W(sx + dx, sy + dy)) ok = false; if (ok) { me.x = sx; me.y = sy; break; } }
    const LAYS = { an: [[2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2], [3.4, 1.5], [-3.4, 1.5], [3.4, -1.5], [-3.4, -1.5]], right: [[3.6, -0.4], [4.3, 0.3], [3.8, 0.9], [4.7, -0.6], [3.2, 0.4], [2.0, -2.2], [5.6, 1.8], [1.6, 2.2]], below: [[2.6, 2.6], [3.3, 3.2], [2.8, 3.8], [3.7, 2.3], [2.2, 3.3], [-1.6, 3.6], [4.2, 4.4], [0.4, 4.6]] };
    const L0 = LAYS[LAYOUT] || LAYS.an, mons = D.mons.filter(m => !m.boss).slice(0, 8); D.mons.filter(m => !mons.includes(m)).forEach(m => Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300 }));
    const px = me.x, py = me.y, atk = D.ST.atk, out = [], monsInfo = [Math.round(px * 10) / 10, Math.round(py * 10) / 10, D.ST.lv || 0].concat(mons.map(m => (m.kind || m.type || m.name || m.id) + ':' + (m.def || 0) + ':' + (m.res ? JSON.stringify(m.res) : '')));
    for (let r = 0; r < RUNS; r++) {
      let ms = 1000 + r * 7919; Math.random = () => ((ms = (ms * 16807) % 2147483647) - 1) / 2147483646;
      AN.stop(); Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null }); me.x = px; me.y = py; me.vx = me.vy = 0; me.hp = D.ST.hp; D.g.zoomP = 1;
      mons.forEach((m, i) => Object.assign(m, { dead: false, x: px + L0[i][0], y: py + L0[i][1], hp: 1e7, maxhp: 1e7, still: false, spd: 0, atkCd: 99, dmg: 0, aggro: true, boss: false, kbx: 0, kby: 0, frozen: 0, chill: 0, _lvImm: 0 }));
      AN.lv.seed(424242 + r * 31); AN.summon(); const dmg = () => mons.reduce((s, m) => s + (1e7 - m.hp), 0); let dsum = 0, dn = 0, by = {}, fight = 0, fin = 0, t = 0, kinds = {}, surgeHits = 0, last = null;
      const hp0 = dmg();
      for (let k = 0; k < 60 * 45 && AN.S.list.length; k++) { D.eshots.length = 0; for (let i = D.zones.length - 1; i >= 0; i--) if (D.zones[i].own === 'enemy') D.zones.splice(i, 1); for (const m of D.mons) m.atkCd = 99; me.hp = D.ST.hp; D.g.normalT = 99; D.g.cdS = D.g.cdS2 = D.g.cdS3 = D.g.cdU = 99;
        const before = dmg(); G.update(1 / 60); t += 1 / 60; mons.forEach((m, i) => { m.x = px + L0[i][0]; m.y = py + L0[i][1]; m.kbx = m.kby = 0; m.hp = Math.max(m.hp, 1e6); });
        const a = AN.S.list.find(x => x.id === 'pisces'), d = dmg() - before; if (a && a.lvS && a.lvS.ult) fin += d; else fight += d;
        if (a && a.lvS && a.lvS.ready && !a.lvS.ult) { dsum += Math.hypot(a.x - px - 1, a.y - py); dn++; } const A = a && a.lvS && a.lvS.act, kk = a && a.lvS && a.lvS.ult ? 'ult' : A ? A.kind : AN.lv.vortex ? 'vortexLive' : 'idle'; by[kk] = (by[kk] || 0) + d; if (A && A !== last) { kinds[A.kind] = (kinds[A.kind] || 0) + 1; last = A; } if (A && A.kind === 'surge' && d > 0) surgeHits++; }
      out.push({ dist: +(dsum / Math.max(1, dn)).toFixed(2), fight: Math.round(fight), fin: Math.round(fin), perAtk: +((fight) / atk).toFixed(1), finAtk: +(fin / atk).toFixed(1), by: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, Math.round(v)])), kinds, surgeHitFrames: surgeHits, t: +t.toFixed(1) });
    }
    return { atk, monsInfo, out }; }, { RUNS, LAYOUT });
  console.log(JSON.stringify(res)); console.log('errors', errors.length, errors.slice(0, 3)); await browser.close();
})();
