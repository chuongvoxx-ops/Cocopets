// (v495 JA) Jörmungandr's fight: the 30.0 s rule (the entrance not counted), each power at each form against eight dummies (damage x P, the
// pressure it builds, its length), Abyssal Pressure capped (8, 2 a power), Ocean Sovereignty, one vortex at a time, crowd control on the game's
// rules (a boss / a stationary monster never pulled), the mind by layout, Drowned World once (its length, damage, the stacks consumed, the camera
// restored), the clean-up (effects, the vortex, GPU buffers 0, repeated summons). GL off by default (GL=1: JORM_GL + FGFX forced on SwiftShader).
// usage: HTML=test-ja.html node tests/_ja-moves.js [steps: life,powers,caps,cc,mind,ult,clean,repeat]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const ONLY = process.argv[2] ? process.argv[2].split(',') : null, want = n => !ONLY || ONLY.includes(n), GL = !!process.env.GL;
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: [...(process.env.NOWEBGL ? ['--disable-3d-apis', '--disable-webgl'] : []), '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /Jorm|GFX|GLM|shader/i.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  await page.addInitScript(gl => { window.__NG_GL = gl ? 1 : 0; window.__JM_GL = gl ? 1 : 0; let sd = 424242; window.__seed = v => { sd = v; }; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; }, GL);
  await page.goto('file://' + path.resolve(process.env.HTML || 'test-ja.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 120000 }); await page.waitForTimeout(300);
  await page.evaluate(() => { window.__seed(424242); const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.st.dun.god = false; P.st.energy = 100; P.st.dun.best = 99; P.ANIMA_ORDER.forEach(a => P.st.animas.have[a] = 3); P.st.animas.eq = 'aquarius'; P.st.animas.res = null; });
  await page.evaluate(() => { window.__seed(5151); window.__pp.dun.startDungeon(3, 5); });
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 60000 });
  await page.evaluate(() => { window.__seed(6161); window.__pp.beginPlay(); });
  await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 60000 });
  const setup = await page.evaluate(() => {
    const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, AN = D.AN; cancelAnimationFrame(P.arc.raf); window.__seed(7171); P.arc.open = false; P.arc.paused = false;
    for (let k = 0; k < 60; k++) G.update(1 / 60);
    if (!AN.kit) return 'no kit'; AN.kit.main.id = 'aquarius'; AN.kit.main.k = 3; AN.kit.res = null; AN.kit.resonance = null; if (!AN.jr) return 'no module';
    D.SKIP.fog = true; D.g.intro = 0;
    const W = (x, y) => D.walkAt(Math.floor(x), Math.floor(y)) && !D.blocked(x, y, 0.5, 0); let best = null;
    for (let k = 0; k < 6000 && !best; k++) { const sx = me.x + (Math.random() - 0.5) * 50, sy = me.y + (Math.random() - 0.5) * 50; let ok = true; for (let dx = -6; dx <= 7 && ok; dx++) for (let dy = -4; dy <= 4 && ok; dy++) if (!W(sx + dx, sy + dy)) ok = false; if (ok) best = { x: sx, y: sy }; }
    if (best) { me.x = best.x - 3; me.y = best.y + 1.5; }
    const LAY = [[4.2, -0.4], [4.9, 0.3], [4.4, 0.9], [5.3, -0.6], [3.8, 0.4], [2.2, -2.4], [6.6, 2.0], [1.6, 2.2]];
    const mons = D.mons.filter(m => !m.boss).slice(0, 8); D.mons.filter(m => !mons.includes(m)).forEach(m => Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300 }));
    const place = (L) => mons.forEach((m, i) => { const q = (L || LAY)[i]; Object.assign(m, q ? { dead: false, x: me.x + q[0], y: me.y + q[1], hx: me.x + q[0], hy: me.y + q[1] } : { dead: true, x: me.x + 300, y: me.y + 300, hx: null }, { hp: 1e7, maxhp: 1e7, still: false, spd: 0, atkCd: 99, dmg: 0, aggro: true, boss: false, kbx: 0, kby: 0 }); });
    place(); me.hp = D.ST.hp; Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [] });
    const B = window.__JA = { G, D, P, AN, me, mons, place, LAY, hold: true, keepHp: true };
    B.step = (sec, h) => { h = h || 1 / 60; const n = Math.round(sec / h); for (let k = 0; k < n; k++) { D.eshots.length = 0; for (let i = D.zones.length - 1; i >= 0; i--) if (D.zones[i].own === 'enemy') D.zones.splice(i, 1); for (const m of D.mons) m.atkCd = 99; if (B.keepHp) me.hp = D.ST.hp; D.g.normalT = 99; D.g.cdS = D.g.cdS2 = D.g.cdS3 = D.g.cdU = 99; G.update(h); if (B.hold) for (const m of mons) if (m.hx != null) { m.x = m.hx; m.y = m.hy; m.kbx = m.kby = 0; } } };
    B.dmg = () => mons.reduce((s, m) => s + (1e7 - Math.max(0, m.hp)), 0);
    return { summon: AN.summon(), atk: D.ST.atk, place: !!best };
  });
  console.log('setup', JSON.stringify(setup)); if (!setup || !setup.summon) { console.log(errors); await browser.close(); process.exit(1); }
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
  const fresh = () => page.evaluate(() => { const { AN, D, step, place } = window.__JA; AN.stop(); Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null }); D.g.hitStop = 0; D.g.zoomP = 1; place(); AN.summon(); step(7); });
  if (want('life')) {
    const r = await page.evaluate(() => { const { AN, step, D } = window.__JA, a = AN.S.list[0]; let t = 0; const h = 1 / 60; while (!(a.jr && a.jr.ready) && t < 14) { step(h); t += h; }
      const atReady = +a.life.toFixed(3), entr = +t.toFixed(2); let f = 0, maxPr = 0; while (a.st === 'fight' && f < 40) { step(h); f += h; maxPr = Math.max(maxPr, a.jr.pr); }
      return { entrance: entr, lifeAtReady: atReady, activeSec: +(a.jr.fightT || 0).toFixed(3), st: a.st, casts: a.jr.casts, dealtP: +(a.jr.dealt / (D.ST.atk * 3.6)).toFixed(1), maxPr, sov: a.jr.sov }; });
    console.log('life', JSON.stringify(r)); ok(Math.abs(r.activeSec - 30) <= 1 / 60 + 1e-6, 'active not 30 s: ' + r.activeSec); ok(r.lifeAtReady === 30, 'life at ready'); ok(Object.keys(r.casts).length >= 3, 'variety of powers');
    await fresh();
  } else await fresh();
  const castOne = (kind, k) => page.evaluate(({ kind, k }) => { const { AN, D, me, step, dmg, mons } = window.__JA, a = AN.S.list[0], M = AN.jr; if (!a) return 'no anima';
    a.k = k; a.life = 25; a.x = me.x - 1.2; a.y = me.y - 1.2; a.jr.act = null; a.jr.gap = 1e9; let w = 0; while (M.vortex && w < 20) { step(0.1); w += 0.1; } M.fx.length = 0; a.jr.pr = 0; a.jr.sov = false;
    const P = D.ST.atk * [0, 1.6, 2.5, 3.6][k], d0 = dmg(); M.cast(a, kind); const A = a.jr.act; let t = 0, end = -1, vortT = 0;
    while (t < 16) { step(1 / 60); t += 1 / 60; if (M.vortex) vortT += 1 / 60; if (a.jr.act !== A && end < 0) { end = t; a.jr.gap = 1e9; } if (end >= 0 && t > end + 0.3 && !M.vortex) break; }
    a.jr.gap = 0; return { kind, k, len: +end.toFixed(2), vort: +vortT.toFixed(2), xP: +((dmg() - d0) / P).toFixed(2), pr: a.jr.pr, pg: A.pg || 0 }; }, { kind, k });
  const R = {};
  if (want('powers')) {
    for (const kind of ['lance', 'curr', 'del', 'bind']) { R[kind] = []; for (const k of [1, 2, 3]) R[kind].push(await castOne(kind, k)); console.log(kind, JSON.stringify(R[kind])); }
    ok(Object.values(R).every(L => L.every(r => r.xP > 0)), 'every power hits'); ok(Object.values(R).every(L => L.every(r => r.pr >= 1 && r.pr <= 2)), 'pressure 1..2 a power');
    ok(R.lance[2].xP > R.lance[0].xP && R.del[2].xP > R.del[0].xP && R.bind[2].xP > R.bind[0].xP && R.curr[2].xP > R.curr[0].xP, 'evolutions grow');
    ok(R.curr.every((r, i) => Math.abs(r.vort - [4, 6, 8][i]) < 0.7), 'vortex durations 4/6/8');
  }
  if (want('caps')) { const r = await page.evaluate(() => { const { AN, step, mons } = window.__JA, a = AN.S.list[0], M = AN.jr; a.life = 25; a.jr.pr = 0; a.jr.sov = false; for (let i = 0; i < 20; i++) M.gain(a, null, 1); const pr = a.jr.pr, sov = a.jr.sov;
      // Ocean Sovereignty: +20% Water
      const m = mons[0], h0 = m.hp; M.water(a, m, 100, { noCrit: true }); const d1 = h0 - m.hp; a.jr.sov = false; const h1 = m.hp; M.water(a, m, 100, { noCrit: true }); const d0 = h1 - m.hp;
      // one vortex at a time: a recast collapses the last
      a.jr.sov = true; a.jr.pr = 8; M.cast(a, 'curr'); step(1.0); const v1 = M.vortex; M.cast(a, 'curr'); step(1.0); const v2 = M.vortex; const one = v1 !== v2 && !!v2 && v1.done === 1;
      return { pr, sov, sovK: +(d1 / d0).toFixed(3), one }; });
    console.log('caps', JSON.stringify(r)); ok(r.pr === 8 && r.sov, 'pressure caps at 8 and sovereignty'); ok(Math.abs(r.sovK - 1.2) < 0.02, 'sovereignty +20%'); ok(r.one, 'one vortex at a time'); }
  if (want('cc')) { const r = await page.evaluate(() => { const { AN, D, me, step, mons, place } = window.__JA, a = AN.S.list[0], M = AN.jr; a.life = 25; place(); window.__JA.hold = false;
      const b = mons[0], st = mons[1]; b.boss = true; st.still = true; const p0 = mons.map(m => [m.x, m.y]); M.cast(a, 'curr');
      for (let i = 0; i < 270; i++) AN.update(1 / 60, 1 / 60);   /* (the anima alone: a dummy made a boss must not run the game's boss code) */ const mv = mons.map((m, i) => +Math.hypot(m.x - p0[i][0], m.y - p0[i][1]).toFixed(2));
      b.boss = false; st.still = false; window.__JA.hold = true; place(); return { boss: mv[0], still: mv[1], others: mv.slice(2) }; });
    console.log('cc', JSON.stringify(r)); ok(r.boss < 0.05 && r.still < 0.05, 'boss / stationary never pulled'); ok(r.others.some(d => d > 0.3), 'others pulled'); }
  if (want('mind')) { const r = await page.evaluate(() => { const { AN, step, mons, place, LAY } = window.__JA, a = AN.S.list[0], M = AN.jr; a.life = 25; const pick = (n) => { const c = {}; for (let i = 0; i < n; i++) { a.jr.act = null; a.jr.gap = 0; a.jr.last = a.jr.last2 = null; const q = M.choose(a); c[q ? q.kind : 'none'] = (c[q ? q.kind : 'none'] || 0) + 1; } return c; };
      const out = {}; if (M.vortex) M.vortex.t = 99; step(0.1);
      place([[4, 0]]); mons[0].boss = true; out.boss = pick(20); mons[0].boss = false;
      place([[3.5, 0], [3.9, 0.4], [3.2, 0.5], [4.1, -0.3], [3.6, -0.5], [4.4, 0.2]]); out.pack = pick(30);
      place([[4, -2.5], [4.4, -2.2], [-3.5, 2], [-3.9, 2.3], [0.5, 3.6], [0.2, 3.9]]); out.split = pick(30);
      place(LAY); M.cast(a, 'curr'); step(1.8); out.withVortex = pick(30); return out; });
    console.log('mind', JSON.stringify(r)); ok((r.boss.lance || 0) >= 14, 'lone boss: lance'); ok(((r.pack.bind || 0) + (r.pack.curr || 0)) >= 18, 'tight pack: bind / current'); ok((r.split.del || 0) >= 12, 'split groups: deluge'); ok(!r.withVortex.curr, 'no redundant vortex'); }
  if (want('ult')) { await fresh(); const r = await page.evaluate(() => { const { AN, D, me, step, dmg } = window.__JA, a = AN.S.list[0], M = AN.jr; a.life = 0.5; a.jr.pr = 6;
      let starts = 0; const U = M.ul, s0 = U.start; U.start = x => { starts++; return s0(x); }; const d0 = dmg(); let t = 0, ulT = -1, left = -1, zmin = 1, prAt = -1;
      while (t < 30) { step(1 / 60); t += 1 / 60; if (U.active() && ulT < 0) ulT = t; if (U.active()) zmin = Math.min(zmin, D.g.zoomP); if (U.ul && U.ul.prUsed != null && prAt < 0) prAt = U.ul.prUsed; if (!AN.S.list.includes(a)) { left = t; break; } }
      const P = D.ST.atk * 3.6; return { starts, ultAt: +ulT.toFixed(2), leftAt: +left.toFixed(2), ultLen: +(left - ulT).toFixed(2), xP: +((dmg() - d0) / P).toFixed(1), prUsed: prAt, prAfter: a.jr.pr, cine: D.g.cineT, zoom: D.g.zoomP, zmin: +zmin.toFixed(2) }; });
    console.log('ult', JSON.stringify(r)); ok(r.starts === 1, 'ult once'); ok(r.ultLen > 13.5 && r.ultLen < 16, 'ult length'); ok(r.prUsed >= 6 && r.prAfter === 0, 'stacks consumed'); ok(r.cine === 0 && r.zoom === 1, 'camera restored'); ok(r.xP > 20, 'ult damage'); }
  if (want('clean')) { const r = await page.evaluate(() => { const { AN, step } = window.__JA, M = AN.jr; step(2); const G = window.JORM_GL; return { list: AN.S.list.length, fx: M.fx.length, vortex: !!M.vortex, gpu: G && G.gpuCount ? G.gpuCount() : null }; });
    console.log('clean', JSON.stringify(r)); ok(r.list === 0 && r.fx === 0 && !r.vortex, 'clean-up'); ok(!r.gpu, 'gpu buffers 0'); }
  if (want('repeat')) { const r = []; for (let i = 0; i < 3; i++) { await fresh(); r.push(await page.evaluate(() => { const { AN, step } = window.__JA, a = AN.S.list[0]; a.life = 0.2; step(18, 1 / 30); const G = window.JORM_GL; return { left: AN.S.list.length, gpu: G && G.gpuCount ? G.gpuCount() : null, heap: performance.memory ? +(performance.memory.usedJSHeapSize / 1e6).toFixed(1) : null }; })); }
    console.log('repeat', JSON.stringify(r)); ok(r.every(q => q.left === 0 && !q.gpu), 'repeated summons leave nothing'); }
  console.log('errors', JSON.stringify(errors.slice(0, 6))); ok(!errors.length, 'page errors');
  console.log(fails.length ? 'FAIL ' + JSON.stringify(fails) : 'PASS'); await browser.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
