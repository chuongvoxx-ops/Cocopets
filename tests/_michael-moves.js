// (v613 MI) Michael, The Crown of Heaven, in a fight: the 30.0 s rule (the entrance not counted, no cooldowns), each power at each form against
// eight dummies (damage x P, its damage windows against its visuals, its authority, its length), Divine Authority (bounded per cast, capped at 6,
// Coronation's +20%, consumed by the ultimate, a zero-stack ultimate), Heavenly Roar's empowerment (refreshed, never stacked, persisting after
// Michael leaves), the storm instance limit, boss crowd-control resistance, the mind by layout, the ultimate once (its length, damage, the
// stacks consumed, the camera restored), every pose field filled every frame (no NaN, each one exercised), the clean-up (effects, storms, GPU
// buffers, repeated summons). GL off by default (GL=1: FGFX forced on SwiftShader, so the painter's kinds compile and draw).
// usage: HTML=test.html node tests/_michael-moves.js [steps: life,powers,windows,caps,buff,storm,cc,mind,ult,zero,pose,clean,repeat]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const ONLY = process.argv[2] ? process.argv[2].split(',') : null, want = n => !ONLY || ONLY.includes(n), GL = !!process.env.GL;
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /Michael|GFX|GLM|shader|MICH/i.test(m.text())) errors.push('console: ' + m.text().slice(0, 400)); });
  await page.addInitScript(gl => { window.__NG_GL = gl ? 1 : 0; let sd = 424242; window.__seed = v => { sd = v; }; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; }, GL);
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 120000 }); await page.waitForTimeout(300);
  await page.evaluate(() => { window.__seed(424242); const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.st.dun.god = false; P.st.energy = 100; P.st.dun.best = 99; P.ANIMA_ORDER.forEach(a => P.st.animas.have[a] = 3); P.st.animas.eq = 'leo'; P.st.animas.res = null; });
  await page.evaluate(() => { window.__seed(5151); window.__pp.dun.startDungeon(3, 5); });
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 900000 });
  await page.evaluate(() => { window.__seed(6161); window.__pp.beginPlay(); });
  await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 900000 });
  const setup = await page.evaluate(() => {
    const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, AN = D.AN; cancelAnimationFrame(P.arc.raf); window.__seed(7171); P.arc.open = false; P.arc.paused = false;
    for (let k = 0; k < 60; k++) G.update(1 / 60);
    if (!AN.kit) return 'no kit'; AN.kit.main.id = 'leo'; AN.kit.main.k = 3; AN.kit.res = null; AN.kit.resonance = null; if (!AN.mi) return 'no module';
    D.SKIP.fog = true; D.g.intro = 0;
    const W = (x, y) => D.walkAt(Math.floor(x), Math.floor(y)) && !D.blocked(x, y, 0.5, 0); let best = null;
    for (let k = 0; k < 6000 && !best; k++) { const sx = me.x + (Math.random() - 0.5) * 50, sy = me.y + (Math.random() - 0.5) * 50; let ok = true; for (let dx = -7; dx <= 9 && ok; dx++) for (let dy = -5; dy <= 5 && ok; dy++) if (!W(sx + dx, sy + dy)) ok = false; if (ok) best = { x: sx, y: sy }; }
    if (best) { me.x = best.x - 3; me.y = best.y + 1.5; }
    const LAY = [[4.2, -0.4], [4.9, 0.3], [4.4, 0.9], [5.3, -0.6], [3.8, 0.4], [2.2, -2.4], [6.6, 2.0], [1.6, 2.2]];
    const mons = D.mons.filter(m => !m.boss).slice(0, 8); D.mons.filter(m => !mons.includes(m)).forEach(m => Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300 }));
    const place = (L) => mons.forEach((m, i) => { const q = (L || LAY)[i]; Object.assign(m, q ? { dead: false, x: me.x + q[0], y: me.y + q[1], hx: me.x + q[0], hy: me.y + q[1] } : { dead: true, x: me.x + 300, y: me.y + 300, hx: null }, { hp: 1e7, maxhp: 1e7, still: false, spd: 0, atkCd: 99, dmg: 0, aggro: true, boss: false, kbx: 0, kby: 0, stun: 0 }); });
    place(); me.hp = D.ST.hp; Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [] });
    const B = window.__MI = { G, D, P, AN, me, mons, place, LAY, hold: true, keepHp: true, frames: 0 };
    B.step = (sec, h) => { h = h || 1 / 60; const n = Math.round(sec / h); for (let k = 0; k < n; k++) { D.eshots.length = 0; for (let i = D.zones.length - 1; i >= 0; i--) if (D.zones[i].own === 'enemy') D.zones.splice(i, 1); for (const m of D.mons) m.atkCd = 99; if (B.keepHp) me.hp = D.ST.hp; D.g.normalT = 99; D.g.cdS = D.g.cdS2 = D.g.cdS3 = D.g.cdU = 99; G.update(h); B.frames++; if (B.onFrame) B.onFrame(); if (B.hold) for (const m of mons) if (m.hx != null) { m.x = m.hx; m.y = m.hy; m.kbx = m.kby = 0; } } };
    B.dmg = () => mons.reduce((s, m) => s + (1e7 - Math.max(0, m.hp)), 0);
    return { summon: AN.summon(), atk: D.ST.atk, place: !!best };
  });
  console.log('setup', JSON.stringify(setup)); if (!setup || !setup.summon) { console.log(errors); await browser.close(); process.exit(1); }
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  const fresh = (k) => page.evaluate((k) => { const { AN, D, step, place } = window.__MI; AN.stop(); AN.kit.main.k = k || 3; Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null }); D.g.hitStop = 0; D.g.zoomP = 1; place(); AN.summon(); step(8); }, k);
  if (want('life')) {
    const r = await page.evaluate(() => { const { AN, step, D } = window.__MI, a = AN.S.list[0]; let t = 0; const h = 1 / 60; const asm = []; while (!(a.mi && a.mi.ready) && t < 14) { step(h); t += h; if (a.mi && a.mi.en >= 0 && Math.round(t * 60) % 20 === 0) asm.push(+a.miS.assemble.toFixed(2)); }
      const atReady = +a.life.toFixed(3), entr = +t.toFixed(2), enAt = +(a.mi.en || 0).toFixed(2); let f = 0, maxDa = 0; while (a.st === 'fight' && f < 40) { step(h); f += h; maxDa = Math.max(maxDa, a.mi.da); }
      return { entrance: entr, enAtReady: enAt, assembleSeq: asm.slice(0, 30), lifeAtReady: atReady, activeSec: +(a.mi.fightT || 0).toFixed(3), st: a.st, casts: a.mi.casts, dealtP: +(a.mi.dealt / (D.ST.atk * 3.6)).toFixed(1), maxDa, cor: a.mi.cor, gains: a.mi.gains }; });
    console.log('life', JSON.stringify(r)); ok(Math.abs(r.activeSec - 30) <= 1 / 60 + 1e-6, 'active not 30 s: ' + r.activeSec); ok(r.lifeAtReady === 30, 'life at ready'); ok(Object.keys(r.casts).length >= 3, 'variety of powers'); ok(r.enAtReady >= 4.5, 'entrance completes before ready');
    await fresh();
  } else await fresh();
  const castOne = (kind, k) => page.evaluate(({ kind, k }) => { const { AN, D, me, step, dmg, mons } = window.__MI, a = AN.S.list[0], M = AN.mi; if (!a) return 'no anima';
    a.k = k; a.life = 25; a.x = me.x - 1.4; a.y = me.y - 1.0; a.mi.act = null; a.mi.gap = 1e9; let w = 0; while (M.storms.length && w < 20) { step(0.1); w += 0.1; } a.mi.da = 0; a.mi.cor = false;
    const P = D.ST.atk * [0, 1.6, 2.5, 3.6][k], d0 = dmg(); M.cast(a, kind); const A = a.mi.act; let t = 0, end = -1, stT = 0, maxBlades = 0, moved = 0, px = a.x, py = a.y, maxSp = 0;
    while (t < 16) { step(1 / 60); t += 1 / 60; if (M.storms.length) stT += 1 / 60; maxBlades = Math.max(maxBlades, M.blades); moved += Math.hypot(a.x - px, a.y - py); px = a.x; py = a.y; maxSp = Math.max(maxSp, a.mi.sp); if (a.mi.act !== A && end < 0) { end = t; a.mi.gap = 1e9; } if (end >= 0 && t > end + 0.3 && !M.storms.length) break; }
    a.mi.gap = 0; return { kind, k, len: +end.toFixed(2), storm: +stT.toFixed(2), xP: +((dmg() - d0) / P).toFixed(2), da: a.mi.da, pg: A.pg || 0, moved: +moved.toFixed(1), maxSp: +maxSp.toFixed(1), blades: maxBlades }; }, { kind, k });
  const R = {};
  if (want('powers')) {
    for (const kind of ['claw', 'roar', 'charge', 'storm']) { R[kind] = []; for (const k of [1, 2, 3]) R[kind].push(await castOne(kind, k)); console.log(kind, JSON.stringify(R[kind])); }
    ok(Object.values(R).every(L => L.every(r => r.xP > 0)), 'every power hits'); ok(Object.values(R).every(L => L.every(r => r.da >= 1 && r.da <= 2)), 'authority 1..2 a power');
    ok(R.claw[2].xP > R.claw[0].xP && R.roar[2].xP > R.roar[0].xP && R.charge[2].xP > R.charge[0].xP && R.storm[2].xP > R.storm[0].xP, 'evolutions grow');
    ok(R.storm.every((r, i) => Math.abs(r.storm - [4, 6, 8][i]) < 1.4), 'storm durations 4/6/8 (+cast)');
    ok(R.charge.every(r => r.moved > 3 && r.maxSp > 8), 'the charge really moves (accelerates past 8 t/s)');
  }
  /* the damage windows match the visuals: each frame a dummy loses health, what the pose and the effects show at that frame */
  if (want('windows')) {
    const W = {};
    for (const kind of ['claw', 'roar', 'charge', 'storm']) W[kind] = await page.evaluate(kind => { const B = window.__MI, { AN, me, step, mons } = B, a = AN.S.list[0], M = AN.mi; a.k = 3; a.life = 25; a.x = me.x - 1.4; a.y = me.y - 1.0; a.mi.act = null; a.mi.gap = 1e9; let w = 0; while (M.storms.length && w < 20) { step(0.1); w += 0.1; }
      let prev = mons.map(m => m.hp), bolts0 = M.FX.bolts, blades0 = 0; const ev = []; M.cast(a, kind); const A = a.mi.act;
      B.onFrame = () => { const S = a.miS, hit = mons.filter((m, i) => m.hp < prev[i] - 1e-6).length; if (hit) ev.push({ t: +A.t.toFixed(3), ph: A.ph, n: hit, sL: +S.paw.slashL.toFixed(2), sR: +S.paw.slashR.toFixed(2), roar: +S.roar.toFixed(2), land: +S.land.toFixed(2), sp: +a.mi.sp.toFixed(1), bolts: M.FX.bolts, rings: M.FX.rings, blades: M.blades, storms: M.storms.length, dmin: +Math.min(...mons.filter((m, i) => m.hp < prev[i] - 1e-6).map(m => Math.hypot(m.x - a.x, m.y - a.y))).toFixed(2) }); prev = mons.map(m => m.hp); };
      let t = 0; while (t < 12 && (a.mi.act === A || M.storms.length)) { step(1 / 60); t += 1 / 60; if (a.mi.act !== A) a.mi.gap = 1e9; } B.onFrame = null; a.mi.gap = 0; void bolts0; void blades0; return ev; }, kind);
    const claw = W.claw, roar = W.roar, charge = W.charge, storm = W.storm;
    console.log('windows', JSON.stringify({ claw: claw.slice(0, 8), roar: roar.slice(0, 4), charge: charge.slice(0, 6), storm: storm.slice(0, 5) }));
    ok(claw.length && claw.every(e => e.ph === 2 ? (e.sL > 0.45 || e.sR > 0.45 || e.blades > 0 || e.bolts > 0) : true), 'claw: every slash hit lands while a foreleg strikes, its blade flies or its chain bolt is drawn');
    ok(roar.length && roar[0].roar > 0.4 && roar.every(e => e.rings > 0), 'roar: damage only once the roar is out, with a wave on screen');
    ok(charge.length && charge.every(e => e.ph === 'run' ? e.dmin < 1.8 : e.ph === 'wind' || e.land > 0.5 || e.ph === 'leap' || e.ph === 'rec' || e.ph === 'land'), 'charge: path hits only at Michael\'s body while it runs, impacts at the landing');
    ok(storm.length && storm.every(e => e.bolts > 0), 'storm: every strike lands with its bolt drawn');
  }
  /* Divine Authority: bounded per cast, capped at 6, Coronation's +20%, the AI never gains it from ticks */
  if (want('caps')) { const r = await page.evaluate(() => { const { AN, step, mons } = window.__MI, a = AN.S.list[0], M = AN.mi; a.life = 25; a.mi.da = 0; a.mi.cor = false; for (let i = 0; i < 20; i++) M.gain(a, null, 1); const da = a.mi.da, cor = a.mi.cor;
      const m = mons[0], h0 = m.hp; M.thunder(a, m, 100, { noCrit: true }); const d1 = h0 - m.hp; a.mi.cor = false; const h1 = m.hp; M.thunder(a, m, 100, { noCrit: true }); const d0 = h1 - m.hp;
      const A = { pg: 0 }; a.mi.da = 0; for (let i = 0; i < 9; i++) M.gain(a, A, 1); const perCast = a.mi.da; return { da, cor, corK: +(d1 / d0).toFixed(3), perCast }; });
    console.log('caps', JSON.stringify(r)); ok(r.da === 6 && r.cor, 'authority caps at 6 and Coronation'); ok(Math.abs(r.corK - 1.2) < 0.02, 'Coronation +20% Thunder'); ok(r.perCast === 2, 'at most 2 a cast'); }
  /* Heavenly Roar's empowerment: refreshed by a recast, never stacked; it persists after Michael leaves */
  if (want('buff')) { const r = await page.evaluate(() => { const { AN, D, step, me, mons } = window.__MI, a = AN.S.list[0], M = AN.mi; a.k = 3; a.life = 25; a.x = me.x - 1.4; a.y = me.y - 1.0; a.mi.da = 0; a.mi.cor = false;
      M.cast(a, 'roar'); step(1.2); const k1 = M.BUFF.k, t1 = M.BUFF.t - D.g.t, n1 = M.BUFF.n; step(2.0); a.mi.act = null; M.cast(a, 'roar'); step(1.2); const k2 = M.BUFF.k, t2 = M.BUFF.t - D.g.t, n2 = M.BUFF.n;
      const ok1 = M.outK(mons[0]); const m = mons[1], h0 = m.hp; D.hitMon(m, 100, { noCrit: true, src: 'normal' }); const dPet = h0 - m.hp; return { k1, k2, t1: +t1.toFixed(2), t2: +t2.toFixed(2), n1, n2, outK: +ok1.toFixed(3), dPet: +dPet.toFixed(1) }; });
    console.log('buff', JSON.stringify(r)); ok(r.k2 === r.k1 && r.k1 > 0.2, 'not stacked (same strength)'); ok(r.t2 > 5.5 && r.t2 <= 7.01 && r.n2 === r.n1 + 1, 'refreshed to its full 6-8 s'); ok(Math.abs(r.outK - (1 + r.k1)) < 1e-6, 'the pet\'s blows are empowered'); }
  /* the storm instance limit: one field (two at L7); a recast over the limit converges the oldest */
  if (want('storm')) { const r = await page.evaluate(() => { const { AN, step, me } = window.__MI, a = AN.S.list[0], M = AN.mi; const out = {};
      for (const k of [1, 3]) { a.k = k; a.life = 25; let w = 0; while (M.storms.length && w < 20) { step(0.1); w += 0.1; } let mx = 0; for (let i = 0; i < 5; i++) { a.mi.act = null; M.cast(a, 'storm'); for (let j = 0; j < 80; j++) { step(1 / 60); mx = Math.max(mx, M.storms.length); } } out['k' + k] = mx; }
      return out; });
    console.log('storm', JSON.stringify(r)); ok(r.k1 === 1, 'one storm at a time (base)'); ok(r.k3 <= 2 && r.k3 >= 1, 'at most two at L7'); }
  /* boss crowd-control resistance (the game's own rules: a quarter of a stagger, little knockback) */
  if (want('cc')) { const r = await page.evaluate(() => { const { AN, D, step, me, mons, place } = window.__MI, a = AN.S.list[0], M = AN.mi; a.k = 3; a.life = 25; place(); const b = mons[0], n = mons[4]; b.boss = true; b.stun = 0; n.stun = 0;
      M.thunder(a, b, 10, { stun: 0.4, kb: 3 }); M.thunder(a, n, 10, { stun: 0.4, kb: 3 }); const out = { boss: +b.stun.toFixed(3), other: +n.stun.toFixed(3), bossKb: +Math.hypot(b.kbx, b.kby).toFixed(3), otherKb: +Math.hypot(n.kbx, n.kby).toFixed(3) }; b.boss = false; place(); return out; });
    console.log('cc', JSON.stringify(r)); ok(r.boss <= r.other * 0.26 && r.other > 0.3, 'boss stagger resisted'); ok(r.bossKb < 1e-6, 'no knockback on a boss'); }
  /* the mind by layout: close -> claw, a crowd round it -> roar, distant -> charge, a cluster -> storm */
  if (want('mind')) { const r = await page.evaluate(() => { const { AN, D, step, mons, place, me } = window.__MI, a = AN.S.list[0], M = AN.mi; a.life = 25; a.k = 3; let w = 0; while (M.storms.length && w < 20) { step(0.1); w += 0.1; }
      const pick = (n) => { const c = {}; for (let i = 0; i < n; i++) { a.mi.act = null; a.mi.gap = 0; a.mi.last = a.mi.last2 = null; const q = M.choose(a); c[q ? q.kind : 'none'] = (c[q ? q.kind : 'none'] || 0) + 1; } return c; };
      const at = (L) => { a.x = me.x - 1.5; a.y = me.y - 1.2; place(L.map(([x, y]) => [x - 1.5, y - 1.2])); };
      const out = {}; M.BUFF.t = D.g.t + 6;
      at([[1.6, 0.3]]); out.close = pick(30);
      at([[1.4, 0], [-1.4, 0.3], [0.4, 1.4], [0.2, -1.5], [1.2, 1.0], [-1.0, -1.1]]); out.crowd = pick(30);
      at([[8.5, 0.5]]); out.far = pick(30);
      at([[5.5, 2.2], [5.9, 2.6], [5.1, 2.7], [6.2, 1.9], [5.6, 3.1]]); out.cluster = pick(30);
      M.BUFF.t = -1; at([[1.4, 0], [-1.4, 0.3], [0.4, 1.4]]); out.petNoBuff = pick(30); place(); return out; });
    console.log('mind', JSON.stringify(r)); ok((r.close.claw || 0) >= 20, 'close: claw'); ok((r.crowd.roar || 0) >= 15, 'crowd round it: roar'); ok((r.far.charge || 0) >= 20, 'distant: charge'); ok((r.cluster.storm || 0) >= 15, 'cluster: storm'); ok((r.petNoBuff.roar || 0) >= 12, 'the pet without the empowerment: roar'); }
  /* the ultimate: once, at 30 s, its length, its damage at the impact, the stacks consumed, the camera restored, the buff after */
  const ultRun = (da) => page.evaluate((da) => { const B = window.__MI, { AN, D, me, step, dmg, mons } = B, a = AN.S.list[0], M = AN.mi; a.life = 0.5; a.mi.da = da; a.mi.cor = da >= 6; a.mi.act = null;
      B.ulEnd = null; B.lvAt = null; let starts = 0; const U = M.ul, s0 = U.start; U.start = x => { starts++; return s0(x); }; const d0 = dmg(); let t = 0, ulT = -1, left = -1, zmin = 1, daAt = -1, impT = -1, impD = 0, maxSph = 0; const h = 1 / 60;
      let prev = dmg(), bigT = -1, big = 0;
      while (t < 30) { step(h); t += h; if (U.active() && ulT < 0) ulT = t; if (ulT > 0 && !U.active() && B.ulEnd == null) B.ulEnd = t; if (a.st === 'leave' && B.lvAt == null) B.lvAt = t; if (U.J) { daAt = U.J.daUsed; } zmin = Math.min(zmin, D.g.zoomP || 1); const dd = dmg() - prev; prev = dmg(); if (dd > big) { big = dd; bigT = U.J ? U.J.t : -1; } if (!AN.S.list.includes(a)) { left = t; break; } }
      U.start = s0; return { ulEnd: B.ulEnd, lvAt: B.lvAt, starts, ulAt: +ulT.toFixed(2), left: +left.toFixed(2), ultLen: +(left - ulT).toFixed(2), xP: +((dmg() - d0) / (D.ST.atk * 3.6)).toFixed(1), daUsed: daAt, zmin: +zmin.toFixed(2), zEnd: +(D.g.zoomP || 1).toFixed(2), bigAt: +bigT.toFixed(2), bigP: +(big / (D.ST.atk * 3.6)).toFixed(1), buffLeft: +(M.BUFF.t - D.g.t).toFixed(2), storms: M.storms.length, fx: M.FX.count(), cine: D.g.cineT }; }, da);
  if (want('ult')) { await fresh(); const r = await ultRun(6); console.log('ult', JSON.stringify(r), JSON.stringify(errors.slice(0, 5))); ok(r.starts === 1, 'ultimate exactly once'); ok(r.ultLen >= 13 && r.ultLen <= 17, 'ultimate 12-15 s (+leave)'); ok(r.daUsed === 6, 'authority consumed');
    ok(Math.abs(r.bigAt - 11.0) < 0.05, 'the main damage at the visible impact (11.0 s)'); ok(r.zmin < 0.8 && Math.abs(r.zEnd - 1) < 0.02, 'camera pulls back and returns'); ok(r.buffLeft > 0, 'the empowerment outlasts Michael'); ok(r.fx === 0 && r.storms === 0, 'effects cleaned'); R.ult6 = r; }
  if (want('zero')) { await fresh(); const r = await ultRun(0); console.log('zero', JSON.stringify(r)); ok(r.starts === 1 && r.daUsed === 0 && r.bigP > 0, 'a zero-stack ultimate works'); if (R.ult6) ok(R.ult6.bigP > r.bigP * 1.15 && R.ult6.bigP < r.bigP * 1.3, 'authority bonus +24% capped'); }
  /* every pose field, every frame: finite, in range; each one exercised over a summon with its powers and its ultimate */
  if (want('pose')) { await fresh(); const r = await page.evaluate(() => { const B = window.__MI, { AN, step, me } = B, M = AN.mi;
      const NUM = ['t', 'dt', 'form', 'face', 'yaw', 'turnRate', 'speed', 'gait', 'z', 'vz', 'land', 'crouch', 'lean', 'pitch', 'bodyRoll', 'jaw', 'roar', 'maneK', 'horn', 'hornUnfold', 'wingBeat', 'wingSweep', 'turbine', 'crownLift', 'crownExpand', 'crownSplit', 'crownSpin', 'crownNodes', 'heart', 'heartOpen', 'serpentRise', 'serpentStrike', 'serpentJaw', 'serpentCoil', 'charge', 'assemble', 'dissolve', 'alpha', 'flash', 'crownAway'];
      const mn = {}, mx = {}, bad = [], modes = {}; let aimH = 0, aimS = 0, frames = 0;
      const put = (k, v) => { if (typeof v !== 'number' || !isFinite(v)) { if (bad.length < 10) bad.push(k + '=' + v); return; } mn[k] = Math.min(mn[k] == null ? v : mn[k], v); mx[k] = Math.max(mx[k] == null ? v : mx[k], v); };
      const rec = s => { if (!s) return; frames++; for (const k of NUM) put(k, s[k]); for (let i = 0; i < 4; i++) put('wing' + i, s.wings[i]); for (const kk of ['slashL', 'slashR', 'plant']) put(kk, s.paw[kk]); modes[s.mane] = 1;
        if (s.headAim) { if (isFinite(s.headAim.x) && isFinite(s.headAim.y)) aimH++; else bad.push('headAim'); } if (s.serpentAim) { if (isFinite(s.serpentAim.x) && isFinite(s.serpentAim.y)) aimS++; else bad.push('serpentAim'); } };
      // a fresh summon: the entrance, each power cast, then (with full authority) its time runs out: the ultimate and the dismissal
      AN.stop(); Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null }); B.place(); AN.summon(); const a = AN.S.list[0];
      let t = 0; while (t < 8) { step(1 / 60); t += 1 / 60; rec(a.miS); }
      for (const kind of ['claw', 'roar', 'charge', 'storm']) { a.mi.act = null; a.life = 25; a.x = me.x - 1.4; a.y = me.y - 1; M.cast(a, kind); let u = 0; while (u < 7 && a.mi.act) { step(1 / 60); u += 1 / 60; rec(a.miS); } }
      t = 0; while (t < 3) { step(1 / 60); t += 1 / 60; rec(a.miS); }
      a.mi.da = 6; a.mi.cor = true; a.life = 5.5; t = 0; while (AN.S.list.includes(a) && t < 30) { step(1 / 60); t += 1 / 60; if (AN.S.list.includes(a)) rec(a.miS); }
      const flat = []; for (const k of Object.keys(mx)) if (!(mx[k] - mn[k] > 1e-3) && k !== 'form' && k !== 'dt') flat.push(k);
      return { frames, bad, flat, modes: Object.keys(modes), aimH, aimS, range: Object.fromEntries(Object.keys(mx).map(k => [k, [+mn[k].toFixed(2), +mx[k].toFixed(2)]])) }; });
    console.log('pose', JSON.stringify(r)); ok(!r.bad.length, 'no NaN / non-number in the pose'); ok(!r.flat.length, 'every pose field exercised: ' + r.flat.join(',')); ok(r.modes.length >= 5, 'mane modes used: ' + r.modes.join(',')); ok(r.aimH > 100 && r.aimS > 100, 'head and serpent aims'); }
  /* the clean-up: everything gone once Michael has left; repeated summons leave nothing behind */
  if (want('clean') || want('repeat')) { const r = await page.evaluate(() => { const B = window.__MI, { AN, D, step, place } = B, M = AN.mi, out = [];
      let rel = 0; if (typeof MICH_GL !== 'undefined') { const r0 = MICH_GL.release; MICH_GL.release = function () { rel++; return r0.apply(this, arguments); }; }
      for (let i = 0; i < 3; i++) { AN.stop(); Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null }); place(); AN.summon(); step(9); const a = AN.S.list[0]; if (a) { a.life = 4; a.mi.da = 3; } let t = 0; while (AN.S.list.length && t < 40) { step(1 / 30, 1 / 30); t += 1 / 30; }
        out.push({ left: !AN.S.list.length, fx: M.FX.count(), storms: M.storms.length, blades: M.blades, ul: M.ul.active(), buffT: +(M.BUFF.t - D.g.t).toFixed(1) }); }
      return { runs: out, rel }; });
    console.log('clean', JSON.stringify(r)); ok(r.runs.every(x => x.left && x.fx === 0 && x.storms === 0 && x.blades === 0 && !x.ul), 'every summon cleans up'); }
  /* a pair: Michael with its opposite (Thunder Tide resonance) and as the second Anima: both fight, the ultimate plays, both leave */
  if (want('pair')) { const r = await page.evaluate(() => { const B = window.__MI, { AN, D, step, place } = B; AN.stop(); AN.kit.res = { id: 'aquarius', k: 3 }; AN.kit.resonance = window.__pp.pairResonance('leo', 'aquarius'); Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null }); place(); AN.summon();
      step(9); const ids = AN.S.list.map(a => a.id + ':' + a.st); for (const a of AN.S.list) a.life = 1; let t = 0, ul = 0; while (AN.S.list.length && t < 40) { step(1 / 30, 1 / 30); t += 1 / 30; if (AN.mi.ul.active()) ul = 1; }
      const out = { ids, ul, left: !AN.S.list.length, t: +t.toFixed(1), res: AN.kit.resonance && AN.kit.resonance.name, buff: +(AN.mi.BUFF.t - D.g.t).toFixed(1) }; AN.kit.res = null; AN.kit.resonance = null; return out; });
    console.log('pair', JSON.stringify(r)); ok(r.ul && r.left && r.ids.length === 2, 'a pair: both fight, Heavenly Judgment plays, both leave'); }
  console.log('errors', errors.length, JSON.stringify(errors.slice(0, 8)));
  console.log(fails.length ? 'FAIL ' + JSON.stringify(fails) : 'PASS');
  await browser.close(); process.exit(fails.length ? 1 : 0);
})();
