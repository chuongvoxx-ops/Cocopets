// v493 SM (test only): the SMASH. In a double jump the Jump button morphs to SMASH; a third tap (or Space) dives the pet into the
// ground for the Strong Slam's blow (s_slam: ST.atk x the Strong's mult x 2.8, 2.6 tiles round) in its own element: a monster
// beside it takes exactly what the Slam deals it; a prop beside it breaks; with no third tap the button goes back to JUMP; a dive
// that ends over the abyss puts the pet back on open ground alive; no smash where Jump is hidden; a device's offer still takes the
// press. Stepped by hand (the machine's load does not matter).
//   usage: HTML=test.html /home/claude/work/slot.sh node tests/_sm493-smash.js [tower|storm]
//   env: NOWEBGL=1 (no WebGL at all) · LOWFX=1 · RM=1 (reduced motion: no shake) · SHOT=prefix (jpgs: prefix-dbl.jpg, prefix-impact.jpg)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const HTML = process.env.HTML || 'test.html', where = process.argv[2] || 'storm', SHOT = process.env.SHOT;
  const args = process.env.NOWEBGL ? ['--disable-webgl', '--disable-3d-apis'] : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: process.env.RM ? 'reduce' : 'no-preference' });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.goto('file://' + path.resolve(HTML));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 }); await page.waitForTimeout(300);
  await page.evaluate(o => {
    const P = window.__pp; P.quickStart('Lead'); P.st.unlockAll = true; P.st.energy = 100; P.st.dun.best = 120; P.st.dlv = 90; P.st.stage = 7; if (o.lowfx) P.st.lowFx = true;
    for (const id of ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon', 'basilica', 'colours', 'choir']) P.riftState().seals[id] = 1;
    P.st.party = null; P.partyPets(); P.openMap();
    if (o.where === 'tower') { P.dun.setMapTab('dungeon', true); P.dun.startDungeon(3, 11); }
    else { P.dun.setMapTab('rift', true); P.riftState().prog.threshold = 6; P.startRift('threshold', 6); }
  }, { lowfx: !!process.env.LOWFX, where });
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 3600000 });
  await page.evaluate(() => window.__pp.beginPlay());
  await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 3600000 });
  await page.evaluate(() => { const w = document.getElementById('giftWrap'); if (w) w.hidden = true; });
  const shot = async name => { if (!SHOT) return; await page.evaluate(() => { const p = document.getElementById('arcPanel'); if (p) p.style.display = 'none'; }); await page.screenshot({ path: SHOT + '-' + name + '.jpg', type: 'jpeg', quality: 82 }); };
  const setup = await page.evaluate(() => {
    const P = window.__pp, G = P.arc.game, D = G._dbg, g = D.g, me = D.me;
    cancelAnimationFrame(P.arc.raf); P.arc.open = false; g.intro = 0; g.bossIntro = 0; P.st.dun.god = false;
    const T = window.__sm = { step: (n, fn) => { for (let i = 0; i < n; i++) { me.hp = D.ST.hp; me.mp = D.ST.mp; G.update(1 / 60); if (fn) fn(); } }, draw: () => { const c = document.getElementById('arcCanvas').getContext('2d'); c.save(); G.draw(c); c.restore(); } };
    // one monster kept (a plain one: no boss, no armour quirks), the rest gone
    const keep = D.mons.find(m => !m.dead && !m.boss && !m.fobj && !m.fiend && !m.under); for (const m of D.mons) if (m !== keep && !m.boss) m.dead = true;
    D.eshots.length = 0; D.zones.length = 0; D.hazards.length = 0; D.traps.length = 0; if (g.reserve) g.reserve.length = 0;
    T.mon = keep || null; if (keep) { keep.hp = keep.maxHp = keep.maxhp = 1e7; keep.x = me.x + 6; keep.y = me.y; } T.step(20); T.draw();
    return { mon: keep ? keep.type : null, strong: D.KITR.strong && D.KITR.strong.key, el: D.AB.el, props: D.propList.filter(p => !p.broken).length };
  });
  const r = await page.evaluate(() => {
    const P = window.__pp, G = P.arc.game, D = G._dbg, g = D.g, me = D.me, J = self.JUMP, T = window.__sm, out = {};
    const tap = () => { const b = J.btn; G.down(b.x, b.y, 7); G.up(b.x, b.y, 7); };
    const land = () => { for (let i = 0; i < 90 && me.jump; i++) T.step(1); T.step(1); };
    // 1) a hop, a double jump (the button turns to SMASH), no third tap: it lands and turns back to JUMP
    T.step(30); T.draw(); out.idle = J.shown;
    tap(); T.step(10); T.draw(); out.hopShows = J.shown;
    tap(); T.step(4); T.draw(); out.dblShows = J.shown; out.inDbl = !!(me.jump && me.jump.dbl);
    const s0 = J.stats.smashes; land(); T.step(20); T.draw(); out.revert = J.shown === 'JUMP' && J.stats.smashes === s0 && !me.jump;
    // 2) the triple tap: a smash that dives straight down and lands
    tap(); T.step(8); tap(); T.step(10); T.draw(); out.morphSmash = J.shown === 'SMASH';
    const x0 = me.x, y0 = me.y, z0 = me.z; P.arc.keys.right = true; tap(); out.smashKind = me.jump && me.jump.kind; let zPrev = 9, down = true, airT = 0;
    for (let i = 0; i < 60 && me.jump; i++) { T.step(1); if (me.jump && me.jump.t > me.jump.hang + 0.02) { if (me.z > zPrev + 1e-6) down = false; zPrev = me.z; } airT += 1 / 60; }
    P.arc.keys.right = false; out.smashT = +airT.toFixed(3); out.straightDown = down && Math.hypot(me.x - x0, me.y - y0) < 0.01; out.fromZ = +z0.toFixed(2);
    out.landed = !me.jump && me.z === 0 && J.stats.smashes === s0 + 1; out.squash = (me.hopSq || 0) > 0.4; out.backToJump = (T.draw(), J.shown === 'JUMP');
    out.shake = D.cam ? D.cam.sm : null; T.step(30);
    // 3) Space does it too
    { const s1 = J.stats.smashes; G.key('jump', true); T.step(8); G.key('jump', true); T.step(8); G.key('jump', true); out.keySmash = !!(me.jump && me.jump.kind === 'smash'); land(); out.keyLanded = J.stats.smashes === s1 + 1; T.step(30); }
    // 4) the blow: a monster beside the pet takes what the Strong Slam deals it (same monster, same place, no crits)
    const m = T.mon; out.dmg = null;
    if (m) { { const sp = [[-1.1, 0], [1.1, 0], [0, 1.1], [0, -1.1], [-0.8, 0.8], [0.8, 0.8]].find(([dx, dy]) => !D.blocked(m.x + dx, m.y + dy, me.r, 0)); if (sp) { me.x = m.x + sp[0]; me.y = m.y + sp[1]; me.vx = me.vy = 0; } T.step(3); }   /* (to the monster's own floor: Rift 12's island monsters keep to their island) */
      const calm = () => { g.counterT = 0; g.stopT = 0; g.bloodT = 0; if (g.buff) g.buff.fury = 0; m.stun = 0; m.stunT = 0; m.burn = 0; m.venom = 0; }, R0 = Math.random, OFF = [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1], [0.8, 0.8], [-0.8, 0.8]].find(([dx, dy]) => !D.blocked(me.x + dx, me.y + dy, m.r, 0)) || [1.1, 0], mx = () => { m.x = me.x + OFF[0]; m.y = me.y + OFF[1]; m.aggro = true; m.vx = m.vy = 0; if (m.trail) { m.trail = null; m.sh = null; } }   /* (Rift 12's paradox mite is struck at its late shadow: kept on it) */; const snap = {}; for (const k in m) if (m[k] == null || typeof m[k] !== 'object') snap[k] = m[k];
      m.hp = m.maxHp = m.maxhp = 1e7; snap.hp = snap.maxHp = snap.maxhp = 1e7; snap.dead = false; mx(); T.step(2, mx);
      const want = D.ST.atk * D.KITR.strong.mult * 2.8 / 3;
      // the smash
      const smashOnce = () => { Object.assign(m, snap); mx(); tap(); T.step(8, mx); tap(); T.step(10, mx); Math.random = () => 0.97; calm(); tap(); let d = 0, cK = 0; for (let i = 0; i < 60 && me.jump; i++) { calm(); const h1 = m.hp; T.step(1, mx); if (!me.jump) { d = h1 - m.hp; cK = g.counterT; } } Math.random = R0; T.step(40, mx); return d; };
      const dSmash = smashOnce(), L = J.stats.lastSmash;
      // the Strong Slam (the pet's own Strong swapped for s_slam, its mult kept)
      const was = D.KITR.strong; D.setKit('strong', Object.assign({}, was, { key: 's_slam', cost: 0, cd: 0 })); Object.assign(m, snap); mx(); g.cdS = 0; me.castT = 0;
      Math.random = () => 0.97; calm(); D.useStrong('strong'); let dSlam = 0; for (let i = 0; i < 60 && me.leap; i++) { calm(); const h1 = m.hp; T.step(1, mx); if (!me.leap) dSlam = h1 - m.hp; } Math.random = R0; D.setKit('strong', was); T.step(40, mx); const dSmash2 = smashOnce();
      out.dmg = { smash2: +dSmash2.toFixed(2), alive: !m.dead, type: m.type, want: +want.toFixed(2), lastSmash: L && +L.dmg.toFixed(2), el: L && L.el, petEl: D.AB.el, hits: L && L.hits, smash: +dSmash.toFixed(2), slam: +dSlam.toFixed(2) };
      out.dmgOk = dSmash > 0 && (Math.abs(dSmash - dSlam) < 1e-6 * Math.max(1, dSlam) || Math.abs(dSmash2 - dSlam) < 1e-6 * Math.max(1, dSlam) /* (the same state as the Slam met: after a first blow) */) && L && Math.abs(L.dmg - want) < 1e-9 && L.el === D.AB.el; }
    // 5) a prop beside the pet breaks
    { const props = D.propList.filter(p => !p.broken); let tried = null, done = false;
      for (const p of props) { const spots = [[1.1, 0], [-1.1, 0], [0, 1.1], [0.8, 0.8], [-0.8, 0.8], [1.6, 0.3], [-1.6, 0.3], [0, 1.6]]; let sp = null;
        for (const [dx, dy] of spots) { const x = p.x + dx, y = p.y - 0.3 + dy; if (D.walkAt(Math.floor(x), Math.floor(y)) && !D.blocked(x, y, me.r, 0)) { sp = [x, y]; break; } }
        if (!sp) continue; me.x = sp[0]; me.y = sp[1]; me.vx = me.vy = 0; T.step(2); if (Math.hypot(me.x - sp[0], me.y - sp[1]) > 0.05) continue;
        tried = { kind: p.kind, hp: p.hp, d: +Math.hypot(p.x - me.x, p.y - me.y).toFixed(2) }; tap(); T.step(8); tap(); T.step(10); tap(); land(); done = !!p.broken; break; }
      out.prop = tried; out.propBroke = tried ? done : null; T.step(30); }
    // 6) a dive that ends over a drop (or a wall): back onto open ground, alive
    { let gap = null; const tx0 = Math.floor(me.x), ty0 = Math.floor(me.y);
      for (let rr = 1; rr < 14 && !gap; rr++) for (let dy = -rr; dy <= rr && !gap; dy++) for (let dx = -rr; dx <= rr && !gap; dx++) { const tx = tx0 + dx, ty = ty0 + dy; if (D.walkAt(tx, ty)) continue; if (D.walkAt(tx + 1, ty) || D.walkAt(tx - 1, ty) || D.walkAt(tx, ty + 1) || D.walkAt(tx, ty - 1)) gap = [tx, ty]; }
      if (gap) { tap(); T.step(8); tap(); T.step(10); tap(); for (let i = 0; i < 60 && me.jump && me.jump.t < me.jump.dur - 2 / 60; i++) T.step(1); me.x = gap[0] + 0.5; me.y = gap[1] + 0.5; land(); T.step(10);
        out.abyss = { tile: gap, at: [+me.x.toFixed(2), +me.y.toFixed(2)], onFloor: D.walkAt(Math.floor(me.x), Math.floor(me.y)), free: !D.blocked(me.x, me.y, me.r, 0), alive: !me.dead }; out.abyssOk = out.abyss.onFloor && out.abyss.alive; T.step(30); } }
    // 7) where Jump is hidden (the trial lock): no smash; a device's offer takes the press instead
    { tap(); T.step(8); tap(); T.step(6); g.trialLock = true; const s2 = J.stats.smashes; tap(); out.lockedNoSmash = !(me.jump && me.jump.kind === 'smash'); g.trialLock = false; land(); out.lockedNoSmash = out.lockedNoSmash && J.stats.smashes === s2; T.step(20);
      let goN = 0; const offer = () => J.offer({ kind: 'zip', key: 'kzip', d: 0.5, go: () => { goN++; return false; } });
      tap(); T.step(8); tap(); T.step(4, offer); T.draw(); out.deviceShown = J.shown; const s3 = J.stats.smashes; tap(); out.deviceTakesPress = goN === 1 && !(me.jump && me.jump.kind === 'smash') && J.stats.smashes === s3; land(); T.step(20); }
    out.stats = { smashes: J.stats.smashes, doubles: J.stats.doubles, hops: J.stats.hops };
    return out;
  });
  // a preview: the SMASH button in a double jump, then the impact
  if (SHOT) {
    await page.evaluate(() => { const P = window.__pp, D = P.arc.game._dbg, me = D.me, J = self.JUMP, T = window.__sm; const tap = () => { const b = J.btn; P.arc.game.down(b.x, b.y, 7); P.arc.game.up(b.x, b.y, 7); }; T.step(30); tap(); T.step(8); tap(); T.step(12); T.draw(); });
    await shot('dbl');
    await page.evaluate(() => { const P = window.__pp, D = P.arc.game._dbg, me = D.me, J = self.JUMP, T = window.__sm; const b = J.btn; P.arc.game.down(b.x, b.y, 7); P.arc.game.up(b.x, b.y, 7); for (let i = 0; i < 60 && me.jump && me.jump.t < me.jump.dur - 1.5 / 60; i++) T.step(1); T.draw(); });
    await shot('dive');
    await page.evaluate(() => { const T = window.__sm; T.step(3); T.draw(); });
    await shot('impact');
    await page.evaluate(() => { const T = window.__sm; T.step(9); T.draw(); });
    await shot('wave');
  }
  const need = ['revert', 'morphSmash', 'straightDown', 'landed', 'squash', 'backToJump', 'keySmash', 'keyLanded', 'lockedNoSmash', 'deviceTakesPress'];
  const fails = need.filter(k => r[k] !== true);
  if (r.idle !== 'JUMP' || r.hopShows !== 'JUMP' || r.dblShows !== 'SMASH' || !r.inDbl) fails.push('labels');
  if (r.smashKind !== 'smash') fails.push('smashKind');
  if (r.dmgOk !== true) fails.push('dmg');
  if (setup.props && r.propBroke !== true) fails.push('propBroke');
  if (r.abyss && r.abyssOk !== true) fails.push('abyss');
  if (r.deviceShown !== 'ZIP') fails.push('deviceShown');
  if (process.env.RM ? r.shake !== 0 : !(r.shake > 0)) fails.push('shake');
  console.log(JSON.stringify({ where, setup, r }));
  console.log(fails.length ? 'FAIL ' + fails.join(',') : 'ALL OK', 'page errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { console.error(e); process.exit(2); });
