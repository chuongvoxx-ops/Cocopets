// (v613 MI) Michael's cost per drawn frame against Jörmungandr's under the same conditions: the same floor, the same crowd (CROWD monsters
// brought round the pet and held), the same viewport, the FGFX painter forced on (GL=0: the 2D path). SwiftShader: the COUNTS (painter
// flushes = GL draw passes, quads, model passes) are meaningful; GL milliseconds are software-rasterised and only RELATIVE; the update's CPU ms
// is real. Windows: base (no Anima), the entrance, a cruise, each power at L7 (Coronation), the ultimate's phases, after (Michael gone: the
// pools empty, the heap).
// usage (JM=0: Jörmungandr's cel fallback, like Michael's stand-in until MICH_GL merges): HTML=test.html ANIMA=leo|aquarius [CROWD=30] [GL=0] [JM=0] [LOW=1] [F=6] node tests/_michael-moves-perf.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const AID = process.env.ANIMA || 'leo', GL = process.env.GL !== '0', F = +(process.env.F || 6), CROWD = +(process.env.CROWD || 30);
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--js-flags=--expose-gc', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); page.on('console', m => { if (/Michael|Jorm|GLM|GFX/i.test(m.text()) && !/ReadPixels/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  await page.addInitScript(([gl, jm]) => { window.__NG_GL = gl ? 1 : 0; window.__JM_GL = gl && jm ? 1 : 0; window.__SP_OFF = 1; let sd = 4242; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; }, [GL, process.env.JM !== '0']);
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html')); await page.waitForFunction(() => window.__pp, null, { timeout: 900000 });
  await page.evaluate(([id, low]) => { const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.st.energy = 100; P.st.dun.best = 99; P.ANIMA_ORDER.forEach(a => P.st.animas.have[a] = 3); P.st.animas.eq = id; P.st.animas.res = null; if (low) P.st.lowFx = true; P.dun.startDungeon(3, 5); }, [AID, process.env.LOW === '1']);
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 400000 }); await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 400000 });
  const setup = await page.evaluate(([id, crowd]) => { const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, AN = D.AN; cancelAnimationFrame(P.arc.raf); P.arc.open = false; P.arc.paused = false; for (let k = 0; k < 30; k++) G.update(1 / 30);
    const M = id === 'leo' ? AN.mi : AN.jr; if (!AN.kit || !M) return 'no module for ' + id; AN.kit.main.k = 3; D.g.intro = 0; D.god = true;
    // the crowd: monsters brought round the pet in rings and held (the same layout for both)
    let L = D.mons.filter(m => !m.dead); while (L.length < crowd && L.length) { const m0 = L[L.length % L.length]; const c = Object.assign({}, m0); c.id = (m0.id || 0) + 1000 + L.length; D.mons.push(c); L = D.mons.filter(m => !m.dead); } L = L.slice(0, crowd);
    L.forEach((m, i) => { const an = i * 2.4, r = 2.2 + (i % 6) * 0.9; Object.assign(m, { x: me.x + Math.cos(an) * r, y: me.y + Math.sin(an) * r * 0.7, hp: 1e9, maxhp: 1e9, atkCd: 99, spd: 0, boss: false }); m.hx = m.x; m.hy = m.y; });
    const ctx = P.arc.ctx || document.getElementById('arcCanvas').getContext('2d'), C = window.__C = { gl: 0, q: 0, fl: 0, tri: 0, dc: 0 };
    for (const nm of ['MICH_GL', 'JORM_GL']) { const GG = window[nm]; if (GG) for (const k of ['draw', 'drawAnima', 'drawParts', 'drawSpectral']) { const f0 = GG[k]; if (typeof f0 === 'function') GG[k] = function () { const r = f0.apply(this, arguments); if (r) { C.gl++; if (GG.STATS) { C.tri += GG.STATS.tris || 0; C.dc += GG.STATS.calls || 0; } } return r; }; } }
    const FG = window.NIDHOGG_MOVES.FGFX, b0 = FG.begin; FG.begin = function () { C.fl++; const Q = b0.apply(this, arguments); if (Q && !Q.__w) { Q.__w = 1; for (const k of ['quad', 'shape', 'trap', 'smoke', 'satin', 'sshadow', 'lstrip']) { const f1 = Q[k]; if (typeof f1 === 'function') Q[k] = function () { C.q++; return f1.apply(this, arguments); }; } } return Q; };
    const hold = () => { for (const m of L) { m.x = m.hx; m.y = m.hy; m.atkCd = 99; m.hp = 1e9; } me.hp = D.ST.hp; D.eshots.length = 0; for (let i = D.zones.length - 1; i >= 0; i--) if (D.zones[i].own === 'enemy') D.zones.splice(i, 1); };
    const stepN = (sec) => { const n = Math.round(sec * 30); for (let i = 0; i < n; i++) { G.update(1 / 30); hold(); } };
    const med = a => a.slice().sort((p, q) => p - q)[a.length >> 1], mx = a => Math.max(...a);
    window.__PF = { G, D, AN, M, me, ctx, stepN, hold, id, measure: (n) => { const up = [], dr = []; C.gl = 0; C.q = 0; C.fl = 0; C.tri = 0; C.dc = 0;
      for (let i = 0; i < n; i++) { let t = performance.now(); G.update(1 / 30); hold(); up.push(performance.now() - t); t = performance.now(); G.draw(ctx); dr.push(performance.now() - t); }
      const a = AN.S.list[0], ab = a && (a.mi || a.jr), U = M.ul, ut = U ? (U.J ? U.J.t : U.ul ? U.ul.t : null) : null;
      return { st: a ? a.st + (ut != null ? ' ult ' + ut.toFixed(1) : '') + (ab && ab.act ? ' ' + ab.act.kind : '') : 'gone', updMs: +med(up).toFixed(2), updMax: +mx(up).toFixed(2), drawMs: Math.round(med(dr)), drawMax: Math.round(mx(dr)), modelPasses: +(C.gl / n).toFixed(1), modelTris: Math.round(C.tri / n), modelCalls: Math.round(C.dc / n), fgPasses: +(C.fl / n).toFixed(1), fgQuads: Math.round(C.q / n), bolts: id === 'leo' ? M.FX.bolts : null, sparks: id === 'leo' ? M.FX.sparksN : null }; } };
    return { mons: L.length, model: id === 'leo' ? (window.MICH_GL ? 'MICH_GL' : 'cel stand-in') : (window.JORM_GL ? 'JORM_GL' : 'cel') }; }, [AID, CROWD]);
  console.log(AID, 'setup', JSON.stringify(setup)); if (typeof setup === 'string') { await browser.close(); process.exit(1); }
  if (GL) console.log('warm', await page.evaluate(() => { const G = window.JORM_GL || window.MICH_GL; try { if (G && G.warm) G.warm(); for (let i = 0; i < 600 && G && G.ready && !G.ready(); i++) G.step && G.step(60); } catch (e) { return e.message; } const PF = window.__PF; PF.G.draw(PF.ctx); return 'ok'; }));
  const W = async (name, prep) => { const r = await page.evaluate(([prep, n]) => { const PF = window.__PF; (new Function('PF', prep))(PF); return PF.measure(n); }, [prep, F]); console.log(AID, name, JSON.stringify(r)); return r; };
  const L = AID === 'leo';
  await W('base', 'PF.stepN(0.2);');
  await W('enter', 'const AN = PF.AN; Object.assign(AN.S, { gauge: 1, used: false, cine: null }); AN.summon(); PF.stepN(2.8);');
  await W('cruise', 'const a = PF.AN.S.list[0]; PF.stepN(3); a.life = 25; const ab = a.mi || a.jr; ab.gap = 1e9; if (ab.act) PF.M.interrupt(a); for (let i = 0; i < 40; i++) { PF.me.x += Math.cos(i / 6) * 0.06; PF.stepN(1 / 30); } ab.gap = 0;');
  const pw = L ? [['claw7', 'claw', 1.2], ['roar7', 'roar', 1.0], ['charge7', 'charge', 1.0], ['storm7', 'storm', 2.5]] : [['lance7', 'lance', 1.4], ['current', 'curr', 2.6], ['deluge7', 'del', 1.3], ['bind7', 'bind', 2.8]];
  for (const [n, k, t] of pw) await W(n, `const a = PF.AN.S.list[0], ab = a.mi || a.jr; a.life = 25; ${L ? 'ab.da = 6; ab.cor = true;' : 'ab.pr = 8; ab.sov = true;'} PF.M.cast(a, "${k}"); PF.stepN(${t});`);
  const ph = L ? [['ultI', 1.8], ['ultII', 2.2], ['ultIII', 2.6], ['ultIV', 2.4], ['ultV', 1.15], ['ultVI', 1.6]] : [['ultP1', 1.8], ['ultP2', 2.2], ['ultP3', 2.6], ['ultP4', 2.4], ['ultP5', 0.85], ['ultP6', 1.6]];
  let first = true; for (const [n, t] of ph) { await W(n, (first ? 'const a = PF.AN.S.list[0], ab = a.mi || a.jr; ab.gap = 1e9; a.life = 0.05; PF.stepN(0.1); ' : '') + `PF.stepN(${t});`); first = false; }
  const after = await page.evaluate(() => { const PF = window.__PF; PF.stepN(6); if (window.gc) window.gc(); return { list: PF.AN.S.list.length, fx: PF.id === 'leo' ? PF.M.FX.count() : null, storms: PF.id === 'leo' ? PF.M.storms.length : null, heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1e6).toFixed(1) : null }; });
  console.log(AID, 'after', JSON.stringify(after)); console.log('errors', JSON.stringify(errors.slice(0, 5))); await browser.close(); })();
