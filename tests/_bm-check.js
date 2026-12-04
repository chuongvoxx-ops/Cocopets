// (v478 BM) Rift 09's brood on the GPU, checked in play: each given stage started, a crowd of the brood (leeches spitting droplets,
// scarabs gazing, sentinels locking and charging) made to attack round the pet; then struck and slain (hit poses, death frames and
// crumbles); reports what was baked and painted (BAS_BROOD.stats), the GPU passes / copies / quads per frame and the frame time with
// the crowd on screen (CROWD, default 24), draw calls and triangles of the GPU layer where FGFX reports them, the sprite memory, the
// mini's look (an armed giant evil Cocopet, its numbers as found), page errors, and after leaving the stage that every model's GPU
// buffers and pictures are let go. MODE=nogl: the browser without WebGL (the 2D fallback); MODE=gl2d: WebGL on, the brood's 2D art (the
// same crowd's cost without the GPU brood); LOWFX=1: Fewer effects. SwiftShader only: frame times are a software rasteriser's.
// usage: HTML=<build> [MODE=gl|gl2d|nogl] [LOWFX=1] [CROWD=24] node tests/_bm-check.js [stages 0,4,6]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
let fails = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) fails++; };
(async () => {
  const MODE = process.env.MODE || 'gl', STAGES = (process.argv[2] || '0,4,6').split(',').map(Number);
  const args = MODE === 'nogl' ? ['--disable-3d-apis', '--disable-webgl'] : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +(process.env.DPR || 1), hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' && /BAS_BROOD/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  await page.addInitScript(m => { window.__BAS_GL = m === 'gl' ? 1 : 0; if (m === 'gl' || m === 'gl2d') window.__NG_GL = 1; }, MODE);
  await page.goto('file://' + path.resolve(__dirname, '..', process.env.HTML || 'test-bm.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 }); await page.waitForTimeout(300);
  const has = await page.evaluate(lf => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 62; P.st.unlockAll = true; if (lf) P.st.lowFx = true; for (const id of ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon']) P.riftState().seals[id] = 1; P.st.dun.best = 130; P.st.dlv = 90; return !!window.BAS_BROOD; }, !!process.env.LOWFX);
  ok(has, 'BAS_BROOD loaded');
  for (const S of STAGES) {
    const t0 = Date.now();
    await page.evaluate(S => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.riftState().prog.basilica = S; P.startRift('basilica', S); }, S);
    await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 1500000 }); const load = Date.now() - t0;
    await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 1800000 });
    const r = await page.evaluate(async ([S, CROWD]) => { const P = window.__pp, D = P.arc.game._dbg, me = D.me, AB = window.BAS_BROOD, fr = () => new Promise(r => requestAnimationFrame(r));
      const base = JSON.parse(JSON.stringify(AB.stats)), NG = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX;
      for (const m of D.mons) if (!m.boss && Math.hypot(m.x - me.x, m.y - me.y) < 12) { m.x += 40; m.y += 40; }
      const KB = ['calciteleech', 'witnessscarab', 'brokensentinel', 'calciteleech', 'brokensentinel', 'calciteleech', 'witnessscarab', 'brokensentinel'], kinds = []; for (let i = 0; i < CROWD; i++) kinds.push(KB[i % KB.length]);
      const crowd = []; kinds.forEach((t, i) => { const a = i / kinds.length * 6.283, rr = 2.6 + (i % 3) * 1.4, q = D.X.freeSpot(me.x + Math.cos(a) * rr, me.y + Math.sin(a) * rr * 0.8, 0.5); if (q) { const m = D.X.spawnMon(t, q.x, q.y, { pack: 950, rift: true }); m.aggro = true; crowd.push(m); } });
      const mini = D.mons.find(m => m.boss && m.lesser), mi = mini ? { id: mini.bk.id, name: mini.bname, armed: !!mini.calMini, evil: !!mini.evil, r: +mini.r.toFixed(2), hp: Math.round(mini.maxhp), dmg: +(mini.dmg || 0).toFixed(1) } : null;
      const ft = []; let lastT = performance.now(), frames = 0, maxZ = 0, maxCp = 0, maxQ = 0, maxDrops = 0, maxLocks = 0; const t1 = performance.now(), seen = new Set();
      const C = D.RIFT && D.RIFT.self && D.RIFT.self.amb && D.RIFT.self.amb.C;
      while (performance.now() - t1 < 12000) { me.hp = D.ST.hp; await fr(); }   // (a warm-up: pictures baked in play within the budget, attacks under way)
      // (every attack under way at once, whatever the slow software frames let the AI reach)
      for (const m of D.mons) if (!m.dead && !m.boss) { m.cd = Math.min(m.cd || 0, 0.2); if (m.type === 'brokensentinel') m.lockT = 0.7; }
      for (let i = 0; i < 6; i++) { me.hp = D.ST.hp; await fr(); }
      const bk2 = AB.stats.baked, t2 = performance.now(), cpB = self.PERF ? PERF.cpAcc : 0, flB = NG && NG.stats ? NG.stats.frames : 0, fx0 = JSON.parse(JSON.stringify(AB.stats.fx)), gls0 = typeof GLM !== 'undefined' && GLM.stats ? JSON.parse(JSON.stringify(GLM.stats)) : null; lastT = t2;
      while (performance.now() - t2 < 8000 || (frames < 30 && performance.now() - t2 < 150000)) { me.hp = D.ST.hp; await fr(); const tn = performance.now(); ft.push(tn - lastT); lastT = tn; frames++; if (self.PERF) maxCp = Math.max(maxCp, PERF.cpF); if (NG && NG.stats) maxQ = Math.max(maxQ, NG.stats.quads || 0); maxZ = Math.max(maxZ, D.zones.length);
        if (C) maxDrops = Math.max(maxDrops, C.drops.length); maxLocks = Math.max(maxLocks, D.mons.filter(m => m.type === 'brokensentinel' && m.lock).length);
        for (const z of D.zones) seen.add(z.kind + (z.shape ? ':' + z.shape : '') + (z.drawn ? '*' : '')); for (const m of D.mons) if (typeof m.mode === 'string' && m.mode && !m.boss) seen.add(m.type + ':' + m.mode.replace(/\d$/, '#')); }
      const bakedInWindow = AB.stats.baked - bk2, onScreen = D.mons.filter(m => !m.dead && Math.abs(m.x - me.x) < 6 && Math.abs(m.y - me.y) < 9).length; ft.sort((a, b) => a - b);
      const fxPerFrame = Object.fromEntries(Object.entries(AB.stats.fx).map(([k, v]) => [k, +((v - fx0[k]) / frames).toFixed(2)]));
      // (struck: the hit poses; slain: death frames and crumbles)
      const h0 = AB.stats.hits, d0 = AB.stats.deaths, c0 = AB.stats.fx.corpses; for (const m of crowd.slice(0, 6)) if (!m.dead) D.X.hitMon(m, 1, { flat: true });
      for (let i = 0; i < 3; i++) { me.hp = D.ST.hp; await fr(); }
      const hitModes = crowd.slice(0, 6).filter(m => !m.dead).map(m => m.mode);
      for (const m of crowd.slice(6, 14)) if (!m.dead) D.X.hitMon(m, m.maxhp * 3, { flat: true });
      for (let i = 0; i < 6; i++) { me.hp = D.ST.hp; await fr(); }
      const st = AB.stats;
      const lazyK = AB.stats.lazyK.slice(); AB.stats.lazyK.length = 0; return { frames, bakedInWindow, lazyK, onScreen, frameMs: { med: +ft[ft.length >> 1].toFixed(1), p90: +ft[Math.floor(ft.length * 0.9)].toFixed(1) }, baked: st.baked - base.baked, prov: st.prov, fx: Object.fromEntries(Object.entries(st.fx).map(([k, v]) => [k, +(v - base.fx[k]).toFixed(1)])), fxOn: AB.fxOn(), active: AB.active(), seen: [...seen].sort(), maxZ, maxDrops, maxLocks, mini: mi, mem: AB.mem(),
        hits: st.hits - h0, hitModes, deaths: st.deaths - d0, corpsesDrawn: st.fx.corpses - c0,
        gl: { flushesPerFrame: NG && NG.stats ? +((NG.stats.frames - flB) / frames).toFixed(2) : null, copiesPerFrame: self.PERF ? +((PERF.cpAcc - cpB) / frames).toFixed(2) : null, maxCopies: maxCp, maxQuads: maxQ, glm: typeof GLM !== 'undefined' ? GLM.stats : null, fxPerFrame },
        models: st.models, gpuBuffers: AB.gpuBuffers, miniBake: self.EVIL_MINI && EVIL_MINI.bakeStats ? EVIL_MINI.bakeStats() : null }; }, [S, +(process.env.CROWD || 24)]);
    console.log('stage ' + S + ' load ' + load + 'ms ' + JSON.stringify(r));
    if (MODE === 'gl') { ok(r.active && (r.baked > 0 || r.mem.n > 0), `stage ${S}: the brood baked on the GPU (${r.baked} in play, ${r.mem.n} held, ${r.mem.MB} MB)`); ok((r.fx.passes + (r.fx.folded || 0)) > 0 && (r.fx.drops + r.fx.locks + r.fx.tells) > 0, `stage ${S}: attacks painted on the GPU (${JSON.stringify(r.fx)})`);
      ok(r.hits > 0 && r.hitModes.some(m => m === 'hit' || /^h\d/.test(m || '')), `stage ${S}: struck monsters show their hit pose (${r.hits}: ${JSON.stringify(r.hitModes)})`); ok(r.deaths > 0 && r.corpsesDrawn > 0, `stage ${S}: the slain leave their death frames (${r.deaths} deaths, ${r.corpsesDrawn} corpse pictures drawn)`); }
    else ok(!r.active && r.baked === 0, `stage ${S}: no GPU brood, the 2D art (baked ${r.baked})`);
    ok(r.mini ? r.mini.armed && r.mini.evil : true, `stage ${S}: the mini is a giant evil Cocopet: ${JSON.stringify(r.mini)}`);
    await page.evaluate(() => { const P = window.__pp; P.closeArcade(true); }); await page.waitForTimeout(500);
    const after = await page.evaluate(() => ({ bufs: window.BAS_BROOD.gpuBuffers, mem: window.BAS_BROOD.mem().n, rel: window.BAS_BROOD.stats.released }));
    ok(after.bufs === 0 && after.mem === 0, `stage ${S}: GPU buffers ${after.bufs} and pictures ${after.mem} after leaving (released ${after.rel})`);
  }
  ok(errors.length === 0, 'no page errors ' + JSON.stringify(errors.slice(0, 4)));
  console.log(fails ? fails + ' failed' : 'all passed'); await browser.close(); process.exit(fails ? 1 : 0);
})();
