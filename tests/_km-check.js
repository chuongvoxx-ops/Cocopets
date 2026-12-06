// (v482 KM) Rift 11's brood on the GPU, checked in play: each given stage started, a crowd of the brood (bell mites widening to pulse,
// pipe eels counting their three lights and firing, hush moths fluttering and firing their notes) made to attack round the pet; then
// struck and slain (hit poses, death frames and bursts); reports what was baked and painted (CHO_BROOD.stats), the GPU passes / flushes /
// copies / quads per frame and the frame time with the crowd on screen (CROWD, default 24), the sprite memory, the mini's look (an
// armed giant evil Cocopet, its numbers as found), page errors, and after leaving the stage that every model's GPU buffers and pictures
// are let go. MODE=nogl: the browser without WebGL (the 2D fallback); MODE=gl2d: WebGL on, the brood's 2D art (the same crowd's cost
// without the GPU brood); LOWFX=1: Fewer effects. SwiftShader only: frame times are a software rasteriser's.
// DPR=3 for the counters at the phone's density; PETFX=0: no Ultimates cast during the window (default: cast every 15 frames).
// Give a stage twice (0,3,6,0) to check re-entering: buffers and pictures 0 again after the second leaving.
// usage: HTML=<build> [MODE=gl|gl2d|nogl] [LOWFX=1] [CROWD=24] [WIN=8000] node tests/_km-check.js [stages 0,3,6]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
let fails = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) fails++; };
(async () => {
  const MODE = process.env.MODE || 'gl', STAGES = (process.argv[2] || '0,3,6').split(',').map(Number), WIN = +(process.env.WIN || 8000);
  const args = MODE === 'nogl' ? ['--disable-3d-apis', '--disable-webgl'] : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +(process.env.DPR || 1), hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' && /CHO_BROOD|GLM|FGFX/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  await page.addInitScript(() => { const C = window.__GLC = { calls: 0, tris: 0, arrVerts: 0, img: 0 };
    for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!P) continue; const p = P.prototype, da = p.drawArrays, de = p.drawElements;
      p.drawArrays = function (m, f, n) { C.calls++; if (m === 4) { C.tris += n / 3; C.arrVerts += n; } return da.apply(this, arguments); };
      p.drawElements = function (m, n) { C.calls++; if (m === 4) C.tris += n / 3; return de.apply(this, arguments); }; }
    const di2 = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function () { if (this.canvas && this.canvas.id === 'arcCanvas') C.img++; return di2.apply(this, arguments); }; });
  await page.addInitScript(m => { window.__CHO_GL = m === 'gl' ? 1 : 0; if (m === 'gl' || m === 'gl2d') { window.__NG_GL = 1; window.__CHOP_GL = 1; window.__GLM_WARM = 1; } }, MODE);
  await page.goto('file://' + path.resolve(__dirname, '..', process.env.HTML || 'test-cm.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 900000 }); await page.waitForTimeout(300);
  const has = await page.evaluate(lf => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.unlockAll = true; if (lf) P.st.lowFx = true; for (const id of ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon', 'basilica', 'colours']) P.riftState().seals[id] = 1; P.st.dun.best = 140; P.st.dlv = 95; return !!window.CHO_BROOD; }, !!process.env.LOWFX);
  ok(has, 'CHO_BROOD loaded');
  // (a software rasteriser on a loaded machine can lose its GPU context after the long first compile: wait until a picture really bakes)
  const MODE_GL = () => (process.env.MODE || 'gl') === 'gl' && !/head/.test(process.env.HTML || '');
  const ensureGL = () => page.evaluate(async () => { const S = window.CHO_BROOD; if (!S || !S.env) return -2; const E = S.env(); for (let i = 0; i < 200; i++) { if (E.GLM && E.GLM.ok()) { const b0 = S.stats.baked, k = 'bellmite|23|0|' + E.MON.bellmite.color + '|'; E.DunArt.monCache.delete(k); E.DunArt.monSprite('bellmite', 23, 0.05, E.MON.bellmite.color, '', false); if (S.stats.baked > b0) return i; } await new Promise(r => setTimeout(r, 15000)); } return -1; });
  for (const S of STAGES) {
    if (MODE_GL()) console.log('gl ready after ' + await ensureGL() + ' waits');
    const t0 = Date.now();
    await page.evaluate(S => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.riftState().prog.choir = S; P.startRift('choir', S); }, S);
    await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 1500000 }); const load = Date.now() - t0;
    await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 1800000 });
    const r = await page.evaluate(async ([S, CROWD, WIN, PETFX]) => { const P = window.__pp, D = P.arc.game._dbg, me = D.me, CB = window.CHO_BROOD, fr = () => new Promise(r => requestAnimationFrame(r));
      const base = JSON.parse(JSON.stringify(CB.stats)), NG = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX, bio = D.F.biome;
      for (const m of D.mons) if (!m.boss && Math.hypot(m.x - me.x, m.y - me.y) < 12) { m.x += 40; m.y += 40; }
      const KB = ['bellmite', 'pipeeel', 'bellmite', 'hushmoth', 'bellmite', 'pipeeel'];
      const kinds = []; for (let i = 0; i < CROWD; i++) kinds.push(KB[i % KB.length]);
      const crowd = []; kinds.forEach((t, i) => { const a = i / kinds.length * 6.283, rr = 2.4 + (i % 3) * 1.3, q = D.X.freeSpot(me.x + Math.cos(a) * rr, me.y + Math.sin(a) * rr * 0.8, 0.5); if (q) { const m = D.X.spawnMon(t, q.x, q.y, { pack: 950, rift: true }); m.aggro = true; crowd.push(m); } });
      const mini = D.mons.find(m => m.boss && m.lesser), mi = mini ? { id: mini.bk.id, name: mini.bname, armed: !!mini.calMini, evil: !!mini.evil, r: +mini.r.toFixed(2), hp: Math.round(mini.maxhp), dmg: +(mini.dmg || 0).toFixed(1) } : null;
      const ft = []; let lastT = performance.now(), frames = 0, maxZ = 0, maxCp = 0, maxQ = 0; const t1 = performance.now(), seen = new Set();
      while (performance.now() - t1 < 10000) { me.hp = D.ST.hp; await fr(); }   // (a warm-up: pictures baked in play within the budget, attacks under way)
      for (const m of D.mons) if (!m.dead && !m.boss) m.cd = Math.min(m.cd || 0, 0.2);
      for (let i = 0; i < 6; i++) { me.hp = D.ST.hp; await fr(); }
      const GC = window.__GLC, gc0 = Object.assign({}, GC), bk2 = CB.stats.baked, t2 = performance.now(), cpB = self.PERF ? PERF.cpAcc : 0, flB = NG && NG.stats ? NG.stats.frames : 0, fx0 = JSON.parse(JSON.stringify(CB.stats.fx)); lastT = t2;
      while (performance.now() - t2 < WIN || (frames < 20 && performance.now() - t2 < 150000)) { me.hp = D.ST.hp; if (PETFX && frames % 15 === 0) { try { D.g.cdU = 0; me.mp = Math.max(me.mp || 0, 9999); D.useUlt(); } catch (e) { /* */ } } await fr(); const tn = performance.now(); ft.push(tn - lastT); lastT = tn; frames++; if (self.PERF) maxCp = Math.max(maxCp, PERF.cpF); if (NG && NG.stats) maxQ = Math.max(maxQ, NG.stats.quads || 0); maxZ = Math.max(maxZ, D.zones.length);
        for (const z of D.zones) seen.add(z.kind + (z.shape ? ':' + z.shape : '') + (z.drawn ? (z.drawn() ? '*' : '-') : '')); for (const m of D.mons) if (typeof m.mode === 'string' && m.mode && !m.boss) seen.add(m.type + ':' + m.mode); }
      const bakedInWindow = CB.stats.baked - bk2, onScreen = D.mons.filter(m => !m.dead && Math.abs(m.x - me.x) < 6 && Math.abs(m.y - me.y) < 9).length; ft.sort((a, b) => a - b);
      const glc = { calls: +((GC.calls - gc0.calls) / frames).toFixed(1), tris: Math.round((GC.tris - gc0.tris) / frames), fgfxQuads: +((GC.arrVerts - gc0.arrVerts) / 6 / frames).toFixed(1), drawImage2D: +((GC.img - gc0.img) / frames).toFixed(1) }, fxPerFrame = Object.fromEntries(Object.entries(CB.stats.fx).map(([k, v]) => [k, +((v - fx0[k]) / frames).toFixed(2)]));
      const h0 = CB.stats.hits, d0 = CB.stats.deaths, c0 = CB.stats.fx.corpses; for (const m of crowd.slice(0, 6)) if (!m.dead) D.X.hitMon(m, 1, { flat: true });
      for (let i = 0; i < 3; i++) { me.hp = D.ST.hp; await fr(); }
      const hitModes = crowd.slice(0, 6).filter(m => !m.dead).map(m => m.mode);
      for (const m of crowd.slice(6, 14)) if (!m.dead) D.X.hitMon(m, m.maxhp * 3, { flat: true });
      for (let i = 0; i < 6; i++) { me.hp = D.ST.hp; await fr(); }
      const st = CB.stats, lazyK = st.lazyK.slice(); st.lazyK.length = 0;
      return { bio, frames, bakedInWindow, lazyK, onScreen, frameMs: { med: +ft[ft.length >> 1].toFixed(1), p90: +ft[Math.floor(ft.length * 0.9)].toFixed(1) }, baked: st.baked - base.baked, prov: st.prov, fx: Object.fromEntries(Object.entries(st.fx).map(([k, v]) => [k, +(v - base.fx[k]).toFixed(1)])), fxOn: CB.fxOn(), active: CB.active(), hooked: st.hooked, seen: [...seen].sort(), maxZ, mini: mi, mem: CB.mem(),
        hits: st.hits - h0, hitModes, deaths: st.deaths - d0, corpsesDrawn: st.fx.corpses - c0,
        glc, gl: { flushesPerFrame: NG && NG.stats ? +((NG.stats.frames - flB) / frames).toFixed(2) : null, copiesPerFrame: self.PERF ? +((PERF.cpAcc - cpB) / frames).toFixed(2) : null, maxCopies: maxCp, maxQuads: maxQ, glm: typeof GLM !== 'undefined' ? GLM.stats : null, fxPerFrame },
        models: st.models, gpuBuffers: CB.gpuBuffers, miniBake: self.EVIL_MINI && EVIL_MINI.bakeStats ? EVIL_MINI.bakeStats() : null }; }, [S, +(process.env.CROWD || 24), WIN, process.env.PETFX !== '0']);
    console.log('stage ' + S + ' load ' + load + 'ms ' + JSON.stringify(r));
    if (MODE === 'gl') { ok(r.active && (r.baked > 0 || r.mem.n > 0), `stage ${S}: the brood baked on the GPU (${r.baked} in play, ${r.mem.n} held, ${r.mem.MB} MB)`); ok((r.fx.passes + (r.fx.folded || 0)) > 0 && (r.fx.tells + r.fx.strikes + r.fx.tethers + r.fx.notes) > 0, `stage ${S}: attacks painted on the GPU (${JSON.stringify(r.fx)})`);
      ok(r.hits > 0 && r.hitModes.some(m => m === 'hit'), `stage ${S}: struck monsters show their hit pose (${r.hits}: ${JSON.stringify(r.hitModes)})`); ok(r.deaths > 0 && r.corpsesDrawn > 0, `stage ${S}: the slain leave their death frames (${r.deaths} deaths, ${r.corpsesDrawn} corpse pictures drawn)`); }
    else ok(!r.active && r.baked === 0, `stage ${S}: no GPU brood, the 2D art (baked ${r.baked})`);
    ok(r.mini ? r.mini.armed && r.mini.evil : true, `stage ${S}: the mini is a giant evil Cocopet: ${JSON.stringify(r.mini)}`);
    await page.evaluate(() => { const P = window.__pp; P.closeArcade(true); }); await page.waitForTimeout(500);
    const after = await page.evaluate(() => ({ bufs: window.CHO_BROOD.gpuBuffers, mem: window.CHO_BROOD.mem().n, rel: window.CHO_BROOD.stats.released }));
    ok(after.bufs === 0 && after.mem === 0, `stage ${S}: GPU buffers ${after.bufs} and pictures ${after.mem} after leaving (released ${after.rel})`);
  }
  ok(errors.length === 0, 'no page errors ' + JSON.stringify(errors.slice(0, 4)));
  console.log(fails ? fails + ' failed' : 'all passed'); await browser.close(); process.exit(fails ? 1 : 0);
})();
