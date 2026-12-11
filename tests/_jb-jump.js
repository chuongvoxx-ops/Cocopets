// v490 JB (test only): the Jump button and the hop, the ground-only rule, the context morph (JUMP.offer / JUMP.leap, 20b4j).
// Stepped by hand (the machine's load does not matter). usage: HTML=test.html node tests/_jb-jump.js [where]
//   where: tower (default: a Tower floor, party of three) | gate (Rift 0's gate) | choir (Rift 11 stage 0) | storm (Rift 12 stage 6,
//   the morph at a real launcher and zip line)   env: NOWEBGL=1 · LOWFX=1 · RM=1 (reduced motion) · LAND=1 (844x390) · SHOT=dir
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const HTML = process.env.HTML || 'test.html', where = process.argv[2] || 'tower', SHOT = process.env.SHOT;
  const args = process.env.NOWEBGL ? ['--disable-webgl', '--disable-3d-apis'] : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args });
  const vw = process.env.LAND ? { width: 844, height: 390 } : { width: 390, height: 844 };
  const page = await browser.newPage({ viewport: vw, deviceScaleFactor: 2, hasTouch: true, reducedMotion: process.env.RM ? 'reduce' : 'no-preference' });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.goto('file://' + path.resolve(HTML));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 }); await page.waitForTimeout(300);
  await page.evaluate(o => {
    const P = window.__pp; P.quickStart('Lead'); P.st.unlockAll = true; P.st.energy = 100; P.st.dun.best = 120; P.st.dlv = 90; P.st.stage = 7; if (o.lowfx) P.st.lowFx = true;
    for (const id of ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon', 'basilica', 'colours', 'choir']) P.riftState().seals[id] = 1;
    const want = new Set([P.petElement(P.st)]); for (let i = 0; i < 400 && P.st.others.length < 2; i++) { const gn = P.makeGenome(P.mulberry32(i * 77 + 5)), f = P.newPetFields('Pet' + i, gn); const el = P.petElement(f); if (!want.has(el)) { want.add(el); f.dlv = 90; P.st.others.push(f); } }
    P.st.party = null; P.partyPets(); P.openMap();
    if (o.where === 'tower') { P.dun.setMapTab('dungeon', true); P.dun.startDungeon(3, 11); }
    else if (o.where === 'gate') { P.dun.setMapTab('rift', true); P.startGate('caldera'); }
    else if (o.where === 'choir') { P.dun.setMapTab('rift', true); P.riftState().prog.choir = 0; P.startRift('choir', 0); }
    else { P.dun.setMapTab('rift', true); P.riftState().prog.threshold = 6; P.startRift('threshold', 6); }
  }, { lowfx: !!process.env.LOWFX, where });
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 3600000 });
  await page.evaluate(() => window.__pp.beginPlay());
  await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 3600000 });
  await page.evaluate(() => { const w = document.getElementById('giftWrap'); if (w) w.hidden = true; });
  const r = await page.evaluate(async o => {
    const P = window.__pp, G = P.arc.game, D = G._dbg, g = D.g, me = D.me, c = document.getElementById('arcCanvas').getContext('2d'), J = self.JUMP, out = { where: o.where };
    cancelAnimationFrame(P.arc.raf); P.arc.open = false; g.intro = 0; g.bossIntro = 0; P.st.dun.god = false;
    const step = (n, dt, fn) => { for (let i = 0; i < n; i++) { me.hp = D.ST.hp; me.mp = D.ST.mp; me.inv = 0; G.update(dt || 1 / 60); if (fn) fn(); } };
    const draw = () => { c.save(); G.draw(c); c.restore(); };
    const tap = (x, y) => { G.down(x, y, 7); G.up(x, y, 7); };
    const W = P.arc.W, H = P.arc.H, mm = Math.min(88, W * 0.24);
    const clear = () => { for (const m of D.mons) if (!m.boss) m.dead = true; D.eshots.length = 0; D.zones.length = 0; D.hazards.length = 0; D.traps.length = 0; };
    clear(); step(20); draw();
    const Dd = D.KIT.strong3 ? { x: W - 34, y: H - 52 - 154, r: 26 } : { x: W - 52, y: H - 52 - 138, r: 27 };
    const Jb = J.btn, U = { x: W - 60, y: H - 52 - 48, r: 38 }, Ss = ['strong', 'strong2', 'strong3'].filter(k => D.KIT[k]), ANG = [[200], [196, 142], [193, 149, 108]][Ss.length - 1], SR = [30, 28, 26][Ss.length - 1];
    const btns = [U, Dd].concat(ANG.map(a => ({ x: U.x + Math.cos(a * Math.PI / 180) * 90, y: U.y - Math.sin(a * Math.PI / 180) * 90, r: SR }))); if (D.party.length > 1) btns.push(D.btnSw());
    out.layout = { W, H, D: Dd, J: Jb, clearOfMinimap: Math.hypot(Math.max(W - mm - 14 - Jb.x, 0), Math.max(Jb.y - mm - 14, 0)) > Jb.r + 4, clearOfButtons: btns.every(q => Math.hypot(Jb.x - q.x, Jb.y - q.y) > Jb.r + q.r + 4), aboveDodge: Jb.x === Dd.x };
    if (o.shot) { out.shotT = g.t; }
    // 1) the hop: a tap on the button
    const x0 = me.x, y0 = me.y; tap(Jb.x, Jb.y); out.tapHops = !!me.jump && me.jump.kind === 'hop'; out.jPressed = SLEEK.pressed('j');
    let zMax = 0, airT = 0, sqMin = 0, sqMax = 0; for (let i = 0; i < 60 && me.jump; i++) { step(1); zMax = Math.max(zMax, me.z); if (me.jump) airT += 1 / 60; sqMin = Math.min(sqMin, me.hopSq || 0); sqMax = Math.max(sqMax, me.hopSq || 0); }
    step(1); out.hop = { zMax: +zMax.toFixed(2), airT: +airT.toFixed(2), landedZ: me.z, stretch: +sqMin.toFixed(2), squash: +sqMax.toFixed(2), landSquash: g.jLand > 0 || (me.hopSq || 0) > 0 };
    tap(Jb.x, Jb.y); out.noCooldown = !!me.jump; step(50);   // v491 JB: a hop again at once after landing
    // v491 JB: the double jump: a second press in the air goes higher, a third does nothing
    { tap(Jb.x, Jb.y); step(12); const j1 = me.jump; tap(Jb.x, Jb.y); const j2 = me.jump; out.dbl = !!(j2 && j2.dbl && j2 !== j1); step(3); G.key('jump', true); out.noThird = me.jump === j2;
      let zM = 0; for (let i = 0; i < 80 && me.jump; i++) { step(1); zM = Math.max(zM, me.z); } out.dblPeak = +zM.toFixed(2); step(20); }
    out.stats0 = Object.assign({}, J.stats);
    // 2) the key (Space)
    G.key('jump', true); out.keyHops = !!me.jump; step(80);
    // 3) steering in the air
    { const xa = me.x; P.arc.keys.right = true; G.key('jump', true); step(30); P.arc.keys.right = false; out.steers = me.x - xa > 0.5; step(60); }
    // 4) the ground-only rule
    { const hp = () => me.hp; const air = () => { g.jumpCd = 0; G.key('jump', true); step(14); return me.jump && me.jump.z > 0.2; };
      out.ground = {};
      out.ground.airborne = air(); me.inv = 0; out.ground.groundSkipped = D.hurtPet(5, null, { ground: true }) === false;
      me.inv = 0; out.ground.plainHits = D.hurtPet(5, null) === true; me.inv = 0; out.ground.airFlagHits = D.hurtPet(5, null, { ground: true, air: true }) === true; step(60);
      // a circle tell's strike right under the pet while it is in the air, then on the ground
      const strike = () => { let hit = null; D.zones.push({ kind: 'warn', own: 'enemy', x: me.x, y: me.y, r: 1.5, life: 0.001, max: 0.3, color: '#FF4D6D', fn: () => { me.inv = 0; hit = D.hurtPet(5, null); } }); me.inv = 0; G.update(1 / 60); return hit; };
      air(); out.ground.circleInAir = strike(); step(60); out.ground.circleOnGround = strike(); step(30);
      const cone = () => { let hit = null; D.zones.push({ kind: 'warn', own: 'enemy', shape: 'cone', x: me.x - 1, y: me.y, a: 0, len: 3, spread: 0.6, life: 0.001, max: 0.3, fn: () => { me.inv = 0; hit = D.hurtPet(5, null); } }); me.inv = 0; G.update(1 / 60); return hit; };
      air(); out.ground.coneInAir = cone(); step(60);
      // a ground wave and a projectile through the pet in the air
      air(); me.inv = 0; const h0 = me.hp; D.zones.push({ kind: 'ring', own: 'enemy', x: me.x, y: me.y, r: 0.4, hitT: 0, off: Math.PI, max: 1, life: 1, speed: 0, w: 1, gaps: 1, dmg: 7 }); G.update(1 / 60); out.ground.waveInAir = me.hp === h0; D.zones.length = 0; step(60);
      air(); me.inv = 0; const h1 = me.hp; D.eshots.push({ x: me.x, y: me.y - 0.1, vx: 0, vy: 0, r: 0.4, dmg: 7, life: 1, t: 0, color: '#FFF', core: '#FFF', style: 'orb' }); G.update(1 / 60); out.ground.shotInAir = me.hp < h1; D.eshots.length = 0; step(60);
      out.ground.cleared = J.stats.cleared; }
    // 5) a Strong pressed in the air is cast on landing; no hop mid-cast or mid-roll
    { g.cdS = 0; G.key('ab1', true); out.strongCasts = g.cdS > 0; step(70); }
    if (out.strongCasts) { g.cdS = 0; g.jumpCd = 0; G.key('jump', true); step(5); G.key('ab1', true); out.strongWaits = g.cdS === 0 && me.jump && me.jump.q === 'strong'; step(40); out.strongOnLanding = g.cdS > 0; step(60);
      g.cdS = 0; g.jumpCd = 0; me.castT = 0; G.key('ab1', true); G.key('jump', true); out.noHopMidCast = !me.jump; step(70);
      g.dodgeCd = 0; g.jumpCd = 0; G.key('dodge', true); G.key('jump', true); out.noHopMidRoll = !me.jump; step(70); }
    // 6) the morph: a device's offer turns the button; its press runs go() and the leap lands where it was told
    { let goN = 0, landed = null; const tx = me.x + 1.2, ty = me.y; let kind = 'launch';
      const offer = () => J.offer({ kind, key: 'k' + kind, d: 0.5, go: () => { goN++; return J.leap(tx, ty, { dur: 0.34, h: 1.2, done: () => { landed = { x: me.x, y: me.y, z: me.z }; } }); } });
      step(3, 1 / 60, offer); draw(); const L1 = J.look(); out.morph = { launch: L1 && L1.label, icon: L1 && L1.icon };
      kind = 'zip'; step(2, 1 / 60, offer); out.morph.zip = J.look() && J.look().label; kind = 'zoom'; step(2, 1 / 60, offer); out.morph.zoom = J.look() && J.look().label; draw();
      kind = 'launch'; step(2, 1 / 60, offer); const hpOk = me.x; tap(Jb.x, Jb.y); out.morph.goCalled = goN === 1; out.morph.leaping = !!me.jump && me.jump.kind === 'leap';
      let zM = 0; for (let i = 0; i < 40 && !landed; i++) { step(1); zM = Math.max(zM, me.z); } out.morph.leapLanded = !!landed && Math.abs(landed.x - tx) < 0.01; out.morph.leapPeak = +zM.toFixed(2);
      step(3); out.morph.backToJump = J.look() === null; out.morph.morphs = J.stats.morphs;
      // a refused go(): nothing happens (no hop either)
      g.jumpCd = 0; step(1, 1 / 60, () => J.offer({ kind: 'zip', go: () => false })); tap(Jb.x, Jb.y); out.morph.refusedNoHop = !me.jump; step(5); }
    // 7) the trial lock hides it, a vehicle has its own
    { g.trialLock = true; g.jumpCd = 0; G.key('jump', true); out.trialNoHop = !me.jump; g.trialLock = false; step(5); }
    out.stats = Object.assign({}, J.stats);
    // v491 JB: no name over a device and no '◀ name' edge pointer: every text drawn on the canvas recorded (by a device, on storm)
    { const S = self.CATH_ISLES && self.CATH_ISLES.cur && self.CATH_ISLES.cur({ M: D.M }); const d = S && S.devs && S.devs.find(q => q.kind !== 'bridge'); if (d) { me.x = d.a.x + 0.6; me.y = d.a.y + 0.6; step(30); }
      const seen = [], f0 = c.fillText, s0 = c.strokeText; c.fillText = function (t) { seen.push(String(t)); return f0.apply(this, arguments); }; c.strokeText = function (t) { seen.push(String(t)); return s0.apply(this, arguments); };
      try { step(2); draw(); if (d) { me.x = d.b.x + 9; me.y = d.b.y; step(2); draw(); } } finally { c.fillText = f0; c.strokeText = s0; }
      out.deviceNear = !!d; out.texts = seen.length; out.noDeviceText = !seen.some(t => /Zip line|Launch pad|Zoom ring|Bridge|◀/.test(t)); }
    return out;
  }, { where, shot: !!SHOT });
  const need = ['tapHops', 'jPressed', 'noCooldown', 'dbl', 'noThird', 'noDeviceText', 'keyHops', 'steers', 'trialNoHop'].concat(r.strongCasts ? ['strongWaits', 'strongOnLanding', 'noHopMidCast', 'noHopMidRoll'] : []);
  const fails = need.filter(k => r[k] !== true);
  const G2 = r.ground || {}; for (const k of ['airborne', 'groundSkipped', 'plainHits', 'airFlagHits', 'waveInAir', 'shotInAir']) if (G2[k] !== true) fails.push('ground.' + k);
  if (G2.circleInAir !== false) fails.push('ground.circleInAir'); if (G2.circleOnGround !== true) fails.push('ground.circleOnGround'); if (G2.coneInAir !== true) fails.push('ground.coneInAir');
  const Mo = r.morph || {}; if (Mo.launch !== 'SUPER JUMP' || Mo.zip !== 'ZIP' || Mo.zoom !== 'ZOOM') fails.push('morph.labels'); for (const k of ['goCalled', 'leaping', 'leapLanded', 'backToJump', 'refusedNoHop']) if (Mo[k] !== true) fails.push('morph.' + k);
  if (!(r.dblPeak > 1.6)) fails.push('dblPeak');
  if (!(r.hop.zMax > 0.85 && r.hop.zMax < 1.15 && r.hop.airT > 0.5 && r.hop.airT < 0.6 && r.hop.landedZ === 0)) fails.push('hop.shape');
  if (!r.layout.clearOfMinimap || !r.layout.clearOfButtons) fails.push('layout');
  console.log(JSON.stringify(r));
  if (SHOT) { await page.evaluate(() => { const p = document.getElementById('arcPanel'); if (p) p.style.display = 'none'; }); await page.screenshot({ path: SHOT + '/jb-' + where + '.png' }); }
  console.log(fails.length ? 'FAIL ' + fails.join(',') : 'ALL OK', 'page errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { console.error(e); process.exit(2); });
