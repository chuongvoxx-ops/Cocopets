// (v481 CM) in-game photos of Rift 10's brood and its mini bosses, for the before / after sheets: in each land's dungeon (stage 0 the
// Bleached Strand with Bleach, stage 4 the Glass Shallows with Refract, stage 7 the Starlit Floor with Chroma) a group of the land's kinds
// is set round the pet (some facing left, some in their attack poses), the mini boss brought into view, a few frames stepped, then the
// game's canvas photographed ('idle'); then the group made to attack (wisps swelling, rays aiming, shardbacks charging, wraiths blinking
// and slashing, greylings catching hold, the mini at work) and photographed mid-attack ('atk'); then some struck and some slain and
// photographed at once ('die': hit poses, death frames, bursts). Works on any build (HEAD: the 2D "before").
// usage: HTML=<build> TAG=after|before DPR=1|3 node tests/_cm-shots.js [stages 0,4,7] [out shots/v481-CM]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const DPR = +(process.env.DPR || 3), TAG = process.env.TAG || 'after', STAGES = (process.argv[2] || '0,4,7').split(',').map(Number);
  const OUT = path.resolve(__dirname, '..', process.argv[3] || 'shots/v481-CM', TAG); fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: DPR, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.addInitScript(() => { window.__COL_GL = 1; window.__COL_GLHQ = 1; window.__COL_NOBUDGET = 1; window.__NG_GL = 1; window.__COLP_GL = 1; window.__GLM_WARM = 1; });
  await page.goto('file://' + path.resolve(__dirname, '..', process.env.HTML || 'test-cm.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 900000 }); await page.waitForTimeout(300);
  await page.evaluate(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.unlockAll = true; for (const id of ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon', 'basilica']) P.riftState().seals[id] = 1; P.st.dun.best = 140; P.st.dlv = 95; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (self.PERF) PERF.noLens = true; /* (the film's lens fringe pass draws a half-size ghost in headless runs) */ });
  // (a software rasteriser under load can reset the game's 2D canvas (its size and transform lost, the picture blank): set it right
  // and draw a few frames before the photo, as 20zo3's tests do)
  const heal = () => page.evaluate(async () => { const arc = window.__pp.arc, cv = document.getElementById('arcCanvas'), m = cv.getContext('2d').getTransform(), ok = Math.abs(m.a - arc.dpr) < 0.01 && cv.width === Math.round(arc.W * arc.dpr);
    if (ok) return null; window.dispatchEvent(new Event('resize')); const was = arc.paused; arc.paused = true; for (let i = 0; i < 4; i++) await new Promise(r => requestAnimationFrame(r)); arc.paused = was; return { a: +m.a.toFixed(2), w: cv.width }; });
  const snap = async name => { const hb = await heal(); if (hb) console.log('  (canvas healed before ' + name + ': ' + JSON.stringify(hb) + ')'); await page.waitForTimeout(300); const url = await page.evaluate(() => document.getElementById('arcCanvas').toDataURL('image/png')); fs.writeFileSync(path.join(OUT, name), Buffer.from(url.split(',')[1], 'base64')); };
  const hold = () => page.evaluate(async () => { const P = window.__pp, D = P.arc.game._dbg, fr = () => new Promise(r => requestAnimationFrame(r)); D.banners.length = 0; if (D.texts) D.texts.length = 0; P.arc.paused = true; for (let i = 0; i < 4; i++) await fr(); });
  for (const S of STAGES) {
    const t0 = Date.now();
    await page.evaluate(S => { const P = window.__pp; P.arc.paused = false; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.riftState().prog.colours = S; P.startRift('colours', S); }, S);
    await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 1800000 }); const load = Date.now() - t0; await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 1800000 });
    const info = await page.evaluate(async () => { const P = window.__pp, D = P.arc.game._dbg, me = D.me;
      const bio = D.F.biome, kinds = bio === 'greyshore' ? ['greyling', 'huewisp', 'greyling', 'huewisp', 'greyling', 'huewisp', 'greyling', 'prismray'] : bio === 'prismreef' ? ['prismray', 'shardback', 'huewisp', 'greyling', 'shardback', 'prismray', 'huewisp', 'shardback'] : ['chromawraith', 'prismray', 'huewisp', 'chromawraith', 'greyling', 'shardback', 'chromawraith', 'huewisp'];
      for (const m of D.mons) if (!m.boss && !m.fiend && Math.hypot(m.x - me.x, m.y - me.y) < 10) { m.x += 40; m.y += 40; }
      const spots = [[-1.9, -2.7], [0.1, -3.3], [2.0, -2.6], [-2.3, -0.5], [2.3, -0.3], [-1.8, 2.0], [1.7, 2.1], [0, 3.3]], list = [];
      kinds.forEach((t, i) => { const [dx, dy] = spots[i], q = D.X.freeSpot(me.x + dx, me.y + dy, 0.5); if (!q) return; const m = D.X.spawnMon(t, q.x, q.y, { pack: 950, rift: true }); m.aggro = false; m.face = dx < 0 ? 1 : -1; m.cd = m.atkCd = 99; list.push(m); }); window.__cmList = list;
      const mini = D.mons.find(m => m.boss && m.lesser); if (mini) { const q = D.X.freeSpot(me.x - 3.4, me.y + 6.6, 1.2);   /* (to the side, below: in view, not over the brood) */ if (q) { mini.x = q.x; mini.y = q.y; mini.wx = q.x; mini.wy = q.y; if (mini.calMini && mini.calMini.home) { mini.calMini.home.x = q.x; mini.calMini.home.y = q.y; } } mini.aggro = false; mini.act = 'move'; }
      for (let i = 0; i < 24; i++) { me.hp = D.ST.hp; P.arc.game.update(1 / 60); }
      for (const m of list) { const i = list.indexOf(m); if (i > 4) { if (m.type === 'huewisp') { m.swT = 99; m.mode = 'block'; } if (m.type === 'prismray') { m.aimT = 99; m.mode = 'block'; } if (m.type === 'shardback') { m.wT = 99; m.mode = 'block'; } if (m.type === 'chromawraith') { m.upT = 99; m.mode = 'block'; } } }
      return { n: list.length, mini: mini ? mini.bk.id + ' ' + mini.bname + (mini.calMini ? ' (armed)' : '') : null }; });
    await hold(); await snap(`${TAG}-idle-d${DPR}-s${S}.png`);
    const i2 = await page.evaluate(async () => { const P = window.__pp, D = P.arc.game._dbg, me = D.me, fr = () => new Promise(r => requestAnimationFrame(r)); P.arc.paused = false;
      for (const m of window.__cmList || []) { m.aggro = true; m.cd = Math.random() * 0.4; m.atkCd = 0; m.swT = 0; m.aimT = 0; m.wT = 0; m.upT = 0; m.mode = null; }
      const mini = D.mons.find(m => m.boss && m.lesser); if (mini) { mini.aggro = true; if (mini.calMini) mini.calMini.woke = true; mini.cd = 0; }
      const g0 = D.g.t; let f = 0; while (D.g.t - g0 < 1.6 && f < 400) { me.hp = D.ST.hp; await fr(); f++; }
      return { zones: D.zones.map(z => z.kind + (z.shape ? ':' + z.shape : '') + (z.drawn && z.drawn() ? '*' : '')).join(','), holds: D.mons.filter(m => m.holdT > 0).length, modes: (window.__cmList || []).map(m => m.mode || '-').join(','), fx: window.COL_BROOD ? window.COL_BROOD.stats.fx : null }; });
    await hold(); await snap(`${TAG}-atk-d${DPR}-s${S}.png`);
    const i3 = await page.evaluate(async () => { const P = window.__pp, D = P.arc.game._dbg, me = D.me, fr = () => new Promise(r => requestAnimationFrame(r)); P.arc.paused = false; const L = (window.__cmList || []).filter(m => !m.dead);
      L.forEach((m, i) => { if (i % 2) D.X.hitMon(m, m.maxhp * 3, { flat: true }); else D.X.hitMon(m, 1, { flat: true }); });
      const g0 = D.g.t; let f = 0; while (D.g.t - g0 < 0.12 && f < 60) { me.hp = D.ST.hp; await fr(); f++; } return { struck: L.length }; });
    await hold(); await snap(`${TAG}-die-d${DPR}-s${S}.png`);
    console.log('stage', S, 'load', load + 'ms', JSON.stringify(info), JSON.stringify(i2), JSON.stringify(i3));
  }
  console.log('errors', JSON.stringify(errors.slice(0, 5)));
  await browser.close();
})();
