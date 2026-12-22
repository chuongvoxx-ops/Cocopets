// (BH) Bahamut's GPU model in a REAL dungeon at fight size (390 x 844, the iPhone's screen), GL forced on the software rasteriser at full resolution.
// The moves own the dungeon wiring (20g): this test wires a TEMPORARY, test-only draw (AnimaArt.draw patched in the page for 'ophiuchus') so the model
// can be judged where it will live: its footprint beside the pet and the monsters, its bounds() against the screen, and (RES=leo|aquarius) beside
// Michael / Jormungandr summoned in the same fight. Software GL: shapes, sizes and relative cost only.
// usage: HTML=test.html OUT=/dir [BIG=0.62] [Z=2.4] [RES=leo] [FORM=2] node tests/_bahamut-model-dungeon.js
// (TMO=ms: each boot stage's timeout. On a software rasteriser the game's own shared GLM shader takes minutes to compile at boot, whoever is summoned:
// Bahamut draws with his own small program and never asks for it; the final line reports whether another model compiled it.)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/bhdun', BIG = +(process.env.BIG || 0.73), Z = +(process.env.Z || 2.4), RES = process.env.RES || null, TMO = +(process.env.TMO || 900000), FORM = +(process.env.FORM || 2); fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true }); const errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'warning' && /Bahamut/.test(m.text())) errors.push('console: ' + m.text().slice(0, 600)); });
  /* The page is the real test.html and Bahamut's shaders are the production ones, untouched. What this test trims (unless FULL=1) is the OTHER models'
     shared GLM fragment shader, at the WebGL call: 1.2 MB of GLSL that this machine's software rasteriser needs minutes and gigabytes to compile at the
     game's own boot (it has killed the GPU process here). Its main() is cut after the common head, keeping only the Michael / Jormungandr blocks (RES=). */
  const FULL = process.env.FULL === '1';
  if (!FULL) await page.addInitScript(() => { const cut = src => { const m = src.indexOf('void main() {'), k = 'vec3 L = vL, NL = normalize(vNL);', e = m < 0 ? -1 : src.indexOf(k, m); if (e < 0) return src; let keep = '';
      for (const n of ['MICH-MAT', 'JORM-MAT']) { const a = src.indexOf('/*<' + n), b = a < 0 ? -1 : src.indexOf('/*</' + n + '>*/', a); if (b > 0) keep += '\n  ' + src.slice(a, b + n.length + 7); }
      return src.slice(0, e + k.length) + keep + '\n  gl_FragColor = vec4(vec3(1.0, 0.0, 1.0) * uAlpha, uAlpha);\n}'; };
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; const f = C.prototype.shaderSource; C.prototype.shaderSource = function (sh, src) { if (src && src.length > 400000) { window.__sharedCut = (window.__sharedCut || 0) + 1; src = cut(src); } return f.call(this, sh, src); }; } });
  if (process.env.REAL === '1') await page.addInitScript(() => { window.__BH_REAL = 1; });
  await page.addInitScript(() => { window.__NG_GL = 1; window.__BH_GL = 1; window.__BH_GLHQ = 1; window.__JM_GL = 1; window.__MI_GLHQ = 1; window.__JM_GLHQ = 1; let sd = 4242; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; });
  const t0 = Date.now(); await page.goto('file://' + path.resolve(process.env.HTML || 'test.html')); await page.waitForFunction(() => window.__pp, null, { timeout: TMO });
  await page.evaluate(([res]) => { const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.st.energy = 100; P.st.dun.best = 99; P.ANIMA_ORDER.forEach(a => P.st.animas.have[a] = 3); P.st.animas.eq = 'ophiuchus'; P.st.animas.res = res; if (res) { P.st.stage = Math.max(P.st.stage || 1, 6); (P.st.others || []).forEach(o => { o.stage = Math.max(o.stage || 1, 6); }); } P.dun.startDungeon(3, 5); }, [RES]);
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: TMO }); await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: TMO });
  const R = await page.evaluate(async ([BIG, Z, FORM]) => { const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, AN = D.AN, BH = window.BAHA_GL, sleep = ms => new Promise(r => setTimeout(r, ms)); cancelAnimationFrame(P.arc.raf); P.arc.open = false; P.arc.paused = false; for (let k = 0; k < 30; k++) G.update(1 / 30);
    D.SKIP.fog = true; D.g.intro = 0; D.god = true;
    const W = (x, y) => D.walkAt(Math.floor(x), Math.floor(y)) && !D.blocked(x, y, 0.5, 0); let best = null, bs = -1;
    for (let k = 0; k < 9000; k++) { const sx = me.x + (Math.random() - 0.5) * 70, sy = me.y + (Math.random() - 0.5) * 70; let n = 0; for (let dx = -6; dx <= 6; dx++) for (let dy = -5; dy <= 5; dy++) if (W(sx + dx, sy + dy)) n++; if (n > bs) { bs = n; best = { x: sx, y: sy }; } if (n >= 143) break; }
    if (best) { me.x = best.x; me.y = best.y + 1.6; }
    const LS = [[2.6, -1.4], [3.2, 0.4], [-2.8, -0.6], [-2.2, 1.6], [0.8, 2.4], [-0.6, -3.0]], mons = D.mons.filter(m => !m.boss).slice(0, 6); D.mons.filter(m => !mons.includes(m)).forEach(m => Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300 }));
    const place = () => mons.forEach((m, i) => Object.assign(m, { dead: false, x: me.x + LS[i][0], y: me.y + LS[i][1], hx: me.x + LS[i][0], hy: me.y + LS[i][1], hp: 1e9, maxhp: 1e9, spd: 0, atkCd: 99, dmg: 0 }));
    const step = sec => { const n = Math.round(sec * 30); for (let i = 0; i < n; i++) { G.update(1 / 30); for (const m of mons) { m.x = m.hx; m.y = m.hy; m.atkCd = 99; } me.hp = D.ST.hp; D.eshots.length = 0; } };
    /* the temporary test-only wire: 'ophiuchus' drawn by BAHA_GL (the pose from this test), everything else untouched */
    const TS = { S: BH.idle(FORM, 0), size: 0, drawn: 0, fail: 0, pose: {}, tile: 56 }, A0 = P.AnimaArt.draw; window.__BH = TS;
    P.AnimaArt.draw = function (c, id, k, x, y, size, t, o) { if (id !== 'ophiuchus' || window.__BH_REAL || !BH.usable()) return A0.apply(this, arguments);   /* (REAL=1: the game's own wiring draws him, the moves pose him) */ const a = o && o.inst, T = (o && o.tile) || 56, S = TS.S; TS.tile = T;
      Object.assign(S, BH.idle(FORM, 0), { t: t || 0, form: FORM, tile: T, face: a && a.face < 0 ? -1 : 1, z: Z, alpha: o && o.alpha != null ? o.alpha : 1 }, TS.pose); TS.size = size * BIG; TS.X = x; TS.Y = y + T * 0.55;
      const ok = BH.draw(c, x, y + T * 0.55, TS.size, S, { tile: T, bloom: TS.bloom || 0 }); if (ok) TS.drawn++; else { TS.fail++; return A0.apply(this, arguments); } };
    /* his own program compiles in the background (warm): the 2D art stands in until it is ready */
    const w0 = performance.now(); BH.warm(); while (!BH.up && performance.now() - w0 < 600000) { step(0.1); await sleep(50); } TS.warmMs = Math.round(performance.now() - w0); TS.up = BH.up;
    AN.stop(); AN.kit.main.k = 3; if (AN.kit.res) AN.kit.res.k = 3; Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null }); D.g.zoomP = 1; place(); AN.summon();
    for (let i = 0; i < 30; i++) { step(0.3); await sleep(5); } for (const a of AN.S.list) { a.life = 25; const ab = a.mi || a.jr; if (ab) ab.gap = 1e9; }
    const ctx = P.arc.ctx || document.getElementById('arcCanvas').getContext('2d'); const a = AN.S.list.find(q => q.id === 'ophiuchus'), b = AN.S.list.find(q => q.id !== 'ophiuchus'); window.__BHT = { G, D, AN, me, ctx, step, place, a, b, TS, sleep };
    return { list: AN.S.list.map(q => q.id), cw: ctx.canvas.width, ch: ctx.canvas.height, up: TS.up, warmMs: TS.warmMs, stats: BH.stats() }; }, [BIG, Z, FORM]);
  console.log('summoned', JSON.stringify(R), 'boot s', ((Date.now() - t0) / 1000).toFixed(0));
  const shot = async (name, pose, sec, bloom) => { const t1 = Date.now(); const r = await page.evaluate(async ([pose, sec, bloom]) => { const { G, a, b, me, ctx, step, TS, sleep } = window.__BHT, BH = window.BAHA_GL; TS.pose = pose || {}; TS.bloom = bloom || 0; if (a) { a.x = me.x - 0.2; a.y = me.y - 1.9; a.life = 25; } if (b) { b.x = me.x + 2.3; b.y = me.y + 1.2; b.life = 25; }
      let t = 0; while (t < sec) { step(0.1); t += 0.1; if (a) { a.x = me.x - 0.2; a.y = me.y - 1.9; } if (b) { b.x = me.x + 2.3; b.y = me.y + 1.2; } G.draw(ctx); await sleep(1); }
      const bd = BH.bounds(TS.size, TS.S), st = BH.stats(), tf = ctx.getTransform(); return { size: +TS.size.toFixed(1), tile: TS.tile, drawn: TS.drawn, fail: TS.fail, bounds: bd && { w: Math.round(bd.x1 - bd.x0), h: Math.round(bd.y1 - bd.y0), x0: Math.round(bd.x0), x1: Math.round(bd.x1), y0: Math.round(bd.y0), y1: Math.round(bd.y1) }, scale: +Math.hypot(tf.a, tf.b).toFixed(2), tris: st.tris, draws: st.draws, lod: st.lod, W: st.W, H: st.H, ms: +st.ms.toFixed(0), pose: +st.msPose.toFixed(2), renderer: st.renderer }; }, [pose, sec, bloom]);
    await page.screenshot({ path: OUT + '/' + name + '.png' }); console.log(name, JSON.stringify(r), 's', ((Date.now() - t1) / 1000).toFixed(0)); };
  await shot('dun-hover', {}, 1.0, 0);
  await shot('dun-spread', { spread: [1, 1, 1], beat: 0.5 }, 1.0, 0);
  await shot('dun-fold', { spread: [0.25, 0.2, 0.2], beat: 0.2 }, 1.0, 0);
  await shot('dun-hover-bloom', {}, 0.6, 0.6);
  const fin = await page.evaluate(() => { const TS = window.__BH, st = window.BAHA_GL.stats(); return { drawn: TS.drawn, fail: TS.fail, tris: st.tris, program: st.program, programMs: Math.round(st.programMs), sharedCompiled: st.sharedCompiled, maxVertexUniforms: st.maxVertexUniforms, needVertexUniforms: st.needVertexUniforms, residentMB: +(st.bufBytes / 1048576).toFixed(2), fullResident: st.fullResident, renderer: st.renderer }; });
  const bad = errors.length || !R.up || !(fin.drawn > 0 || (process.env.REAL === '1' && fin.tris > 0)) || fin.fail > 0; fin.otherModelsSharedShader = FULL ? 'full (untrimmed)' : 'trimmed by this test at the WebGL call (' + (await page.evaluate(() => window.__sharedCut || 0)) + ' time(s))'; console.log('final', JSON.stringify(fin)); console.log('errors', JSON.stringify(errors.slice(0, 6))); console.log(bad ? 'FAILED' : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0); })();
