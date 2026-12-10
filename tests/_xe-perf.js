// (v482 KE, from v481 CM's _cm-perf.js: RIFT=choir added, Rift 11's brood and its environment's passes) the cost of a dense brood fight in counters that do not depend on the machine's speed: per frame, the GPU painter's
// passes (FGFX flushes) and its copies onto the game canvas, every WebGL draw call and the triangles they draw (all contexts: FGFX's
// layer, GLM's models, PetGL), FGFX's quads (its drawArrays vertices / 6) and the 2D drawImage calls on the game canvas; plus the
// frame time (SwiftShader, only meaningful on an idle machine). A rift's fight stage is started, a crowd of its brood set round the
// pet attacking, a warm-up, then FRAMES frames counted.
// usage: HTML=<build> RIFT=colours|basilica|moon [STAGE=0] [DPR=3] [CROWD=24] [FRAMES=40] node tests/_cm-perf.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const RIFT = process.env.RIFT || 'threshold', STAGE = +(process.env.STAGE || 0), DPR = +(process.env.DPR || 3), CROWD = +(process.env.CROWD || 24), FRAMES = +(process.env.FRAMES || 40);
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: DPR, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  if (process.env.XEONLY) await page.addInitScript(() => { window.__XEONLY = 1; });
  await page.addInitScript(() => { window.__BAS_GL = 1; window.__MOON_GL = 1; window.__COL_GL = 1; window.__NG_GL = 1; window.__COLP_GL = 1; window.__CHOP_GL = 1; window.__CATHP_GL = 1; window.__GLM_WARM = 1;
    const C = window.__GLC = { calls: 0, tris: 0, arrVerts: 0, img: 0 };
    for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!P) continue; const p = P.prototype, da = p.drawArrays, de = p.drawElements;
      p.drawArrays = function (m, f, n) { C.calls++; if (m === 4) { C.tris += n / 3; C.arrVerts += n; } return da.apply(this, arguments); };
      p.drawElements = function (m, n) { C.calls++; if (m === 4) C.tris += n / 3; return de.apply(this, arguments); };
      if (p.drawElementsInstanced) { const di = p.drawElementsInstanced; p.drawElementsInstanced = function (m, n, t, o, k) { C.calls++; if (m === 4) C.tris += n / 3 * k; return di.apply(this, arguments); }; } }
    const di2 = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function () { if (this.canvas && this.canvas.id === 'arcCanvas') C.img++; return di2.apply(this, arguments); }; });
  await page.goto('file://' + path.resolve(__dirname, '..', process.env.HTML || 'test-cm.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 900000 }); await page.waitForTimeout(300);
  await page.evaluate(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.unlockAll = true; for (const id of ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon', 'basilica', 'colours', 'choir']) P.riftState().seals[id] = 1; P.st.dun.best = 140; P.st.dlv = 95; });
  const t0 = Date.now();
  await page.evaluate(([R, S]) => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.riftState().prog[R] = S; P.startRift(R, S); }, [RIFT, STAGE]);
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 2400000 }); const load = Date.now() - t0;
  await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 2400000 });
  const r = await page.evaluate(async ([R, CROWD, FRAMES]) => { const P = window.__pp, D = P.arc.game._dbg, me = D.me, fr = () => new Promise(r => requestAnimationFrame(r)), NG = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX, G = window.__GLC;
    for (const m of D.mons) if (!m.boss && Math.hypot(m.x - me.x, m.y - me.y) < 12) { m.x += 40; m.y += 40; }
    if (window.__XEONLY && window.CATH_PROPS) { const A = window.CATH_PROPS; window.__XEH = [A.onGround.map(f => f.name), A.onOver.map(f => f.name)]; A.onGround.length = Math.min(A.onGround.length, 3); A.onOver.length = Math.min(A.onOver.length, 2); }
    const bio = D.F.biome, KB = R === 'choir' ? ['bellmite', 'pipeeel', 'hushmoth', 'bellmite', 'bellmite', 'pipeeel', 'hushmoth', 'bellmite'] : R === 'colours' ? (bio === 'greyshore' ? ['greyling', 'huewisp', 'greyling', 'huewisp', 'greyling', 'prismray'] : bio === 'prismreef' ? ['prismray', 'shardback', 'huewisp', 'greyling', 'shardback', 'prismray'] : ['chromawraith', 'prismray', 'huewisp', 'chromawraith', 'greyling', 'shardback']) : R === 'moon' ? ['mooncalf', 'craterwisp', 'dustwraith', 'mooncalf', 'craterwisp', 'dustwraith', 'moonbun', 'mooncalf'] : ['calciteleech', 'witnessscarab', 'brokensentinel', 'calciteleech', 'brokensentinel', 'calciteleech', 'witnessscarab', 'brokensentinel'];
    for (let i = 0; i < CROWD; i++) { const t = KB[i % KB.length], a = i / CROWD * 6.283, rr = 2.6 + (i % 3) * 1.4, q = D.X.freeSpot(me.x + Math.cos(a) * rr, me.y + Math.sin(a) * rr * 0.8, 0.5); if (q) { const m = D.X.spawnMon(t, q.x, q.y, { pack: 950, rift: true }); if (m) m.aggro = true; } }
    let t1 = performance.now(); while (performance.now() - t1 < 15000) { me.hp = D.ST.hp; await fr(); }
    for (const m of D.mons) if (!m.dead && !m.boss) { m.cd = Math.min(m.cd || 0, 0.2); if (m.type === 'brokensentinel') m.lockT = 0.7; }
    for (let i = 0; i < 4; i++) { me.hp = D.ST.hp; await fr(); }
    const e0 = (R === 'threshold' ? window.CATH_PROPS : R === 'choir' ? window.CHO_PROPS : window.COL_PROPS); const es0 = e0 ? e0.stats : null; window.__ES0 = es0; const f0 = NG.stats.frames, c0 = self.PERF ? PERF.cpAcc : 0, g0 = Object.assign({}, G), ft = []; let last = performance.now(), n = 0, onS = 0;
    while (n < FRAMES) { me.hp = D.ST.hp; await fr(); const tn = performance.now(); ft.push(tn - last); last = tn; n++; onS += D.mons.filter(m => !m.dead && !m.boss && Math.abs(m.x - me.x) < 6 && Math.abs(m.y - me.y) < 9).length; }
    ft.sort((a, b) => a - b); const per = v => +(v / n).toFixed(2);
    const EP = R === 'threshold' ? window.CATH_PROPS : R === 'choir' ? window.CHO_PROPS : window.COL_PROPS, B = window.BAS_BROOD, M = window.MOON_BROOD, CB = window.COL_BROOD, CP = window.COL_PROPS || (typeof COL_PROPS !== 'undefined' ? COL_PROPS : null);
    const es = EP ? EP.stats : null; return { hooks: window.__XEH || null, env: es && window.__ES0 ? { passes: per(es.passes - window.__ES0.passes), overPasses: per(es.overPasses - window.__ES0.overPasses), folded: per(es.folded - window.__ES0.folded) } : null, frames: n, onScreen: per(onS), flushes: per(NG.stats.frames - f0), copies: self.PERF ? per(PERF.cpAcc - c0) : null, glCalls: per(G.calls - g0.calls), glTris: Math.round((G.tris - g0.tris) / n), fgfxQuads: per((G.arrVerts - g0.arrVerts) / 6), drawImage2D: per(G.img - g0.img), frameMs: { med: +ft[n >> 1].toFixed(1), p90: +ft[Math.floor(n * 0.9)].toFixed(1) },
      brood: CB && R === 'colours' ? { active: CB.active(), why: CB.why, folded: CB.stats.fx.folded, ownPasses: CB.stats.fx.passes, quads: CB.stats.fx.quads, mem: CB.mem().MB, memN: CB.mem().n, tris: CB.stats.models.map(m => m.name + ':' + m.tris) } : B && R === 'basilica' ? { active: B.active(), why: B.why, folded: B.stats.fx.folded, ownPasses: B.stats.fx.passes, quads: B.stats.fx.quads, mem: B.mem().MB } : M && R === 'moon' ? { active: M.active(), passes: M.stats.fx.passes, mem: M.mem().MB } : null }; }, [RIFT, CROWD, FRAMES]);
  const up = require('child_process').execSync('uptime').toString().trim();
  console.log(JSON.stringify(Object.assign({ rift: RIFT, stage: STAGE, dpr: DPR, html: path.basename(process.env.HTML || ''), load, errors: errors.length, uptime: up }, r)));
  await browser.close();
})();
